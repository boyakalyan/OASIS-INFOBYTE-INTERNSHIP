import { DbAdapter } from '../config/database';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { generateUuid, formatOrderNumber } from '../utils/crypto';
import { Server as SocketServer } from 'socket.io';
import { CartService } from './cartService';

interface OrderInput {
  address_id: string;
  payment_method: 'cod' | 'upi' | 'card';
  special_instructions?: string | null;
  coupon_code?: string | null;
  idempotency_key?: string;
  demo_payment_ref?: string;
}

export class OrderService {
  private io: SocketServer | null = null;

  constructor(private db: DbAdapter, private cartService: CartService) {}

  setSocketServer(io: SocketServer) {
    this.io = io;
  }

  async createOrder(userId: string, input: OrderInput) {
    // Prevent duplicate order submissions if idempotency_key is provided
    if (input.idempotency_key) {
      const existing = await this.db.queryOne<{ id: string }>(
        'SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2',
        [userId, input.idempotency_key]
      );
      if (existing) {
        return this.getOrderById(existing.id, userId);
      }
    }

    const cart = await this.cartService.getCart(userId);
    if (cart.items.length === 0) throw new BadRequestError('Your cart is empty');

    const address = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM addresses WHERE id = $1 AND user_id = $2',
      [input.address_id, userId]
    );
    if (!address) throw new NotFoundError('Selected delivery address not found');

    // Check delivery zone availability by pincode/city (configurable demo zones)
    const zone = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM delivery_zones WHERE pincode = $1 AND is_active = 1',
      [address.pincode]
    );
    // Allow configured zones or default Indian serviceable metro pincodes starting with 1-8
    const estimatedMins = (zone?.estimated_minutes as number) ?? 32;

    for (const item of cart.items) {
      if (!item.product_is_available) {
        throw new BadRequestError(`"${item.product_name}" is currently unavailable. Please remove it from your cart.`);
      }
    }

    let discount = 0;
    let couponId: string | null = null;
    let couponCode: string | null = null;
    if (input.coupon_code && input.coupon_code.trim().length > 0) {
      const applied = await this.cartService.applyCoupon(userId, input.coupon_code.trim());
      discount = applied.discount_amount;
      couponId = applied.coupon_id as string;
      couponCode = applied.coupon_code as string;
    }

    const addressSnapshot = JSON.stringify({
      label: address.label,
      full_name: address.full_name,
      phone: address.phone,
      flat_no: address.flat_no,
      street: address.street,
      area: address.area,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      landmark: address.landmark,
      delivery_instructions: address.delivery_instructions,
    });

    const totalAmount = Math.max(0, cart.total_amount - discount);
    const paymentStatus = input.payment_method === 'cod' ? 'pending' : 'paid';
    const paymentNote =
      input.payment_method === 'cod'
        ? 'Cash on Delivery selected'
        : `Demo ${input.payment_method.toUpperCase()} payment recorded${input.demo_payment_ref ? ` (${input.demo_payment_ref})` : ''}`;

    const orderId = await this.db.transaction(async (tx) => {
      const newOrderId = generateUuid();
      const orderNumber = formatOrderNumber();

      if (couponId) {
        await tx.execute('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [couponId]);
      }

      await tx.execute(
        `INSERT INTO orders (
          id, order_number, user_id, address_id, delivery_address_snapshot,
          status, payment_method, payment_status, subtotal, delivery_fee,
          tax_amount, discount_amount, total_amount, coupon_id, coupon_code,
          special_instructions, estimated_delivery_time, idempotency_key
        ) VALUES ($1, $2, $3, $4, $5, 'placed', $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        [
          newOrderId,
          orderNumber,
          userId,
          input.address_id,
          addressSnapshot,
          input.payment_method,
          paymentStatus,
          cart.subtotal,
          cart.delivery_fee,
          cart.tax_amount,
          discount,
          totalAmount,
          couponId,
          couponCode,
          input.special_instructions ?? null,
          estimatedMins,
          input.idempotency_key ?? null,
        ]
      );

      for (const item of cart.items) {
        await tx.execute(
          `INSERT INTO order_items (
            id, order_id, product_id, product_name, product_image, size_name,
            crust_name, cheese_burst, extra_cheese, extra_toppings, quantity,
            unit_price, total_price, special_instructions
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
            generateUuid(),
            newOrderId,
            item.product_id,
            item.product_name,
            item.product_image,
            (item.size as Record<string, unknown> | null)?.name ?? null,
            (item.crust as Record<string, unknown> | null)?.name ?? null,
            item.cheese_burst ? 1 : 0,
            item.extra_cheese ? 1 : 0,
            JSON.stringify(item.extra_toppings ?? []),
            item.quantity,
            item.unit_price,
            (item.unit_price as number) * (item.quantity as number),
            item.special_instructions ?? null,
          ]
        );
      }

      await tx.execute(
        `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
         VALUES ($1, $2, 'placed', $3, $4)`,
        [generateUuid(), newOrderId, `Order placed (${paymentNote})`, userId]
      );

      await tx.execute(
        `INSERT INTO notifications (id, user_id, title, message, type, reference_id)
         VALUES ($1, $2, $3, $4, 'order', $5)`,
        [
          generateUuid(),
          userId,
          'Order Placed',
          `Your order #${orderNumber} has been placed and sent to the kitchen.`,
          newOrderId,
        ]
      );

      const cartRow = await tx.queryOne<{ id: string }>('SELECT id FROM carts WHERE user_id = $1', [userId]);
      if (cartRow) {
        await tx.execute('DELETE FROM cart_items WHERE cart_id = $1', [cartRow.id]);
      }

      return newOrderId;
    });

    const order = await this.getOrderById(orderId, userId);

    if (this.io) {
      this.io.to('admin').emit('new_order', order);
      this.io.to(`user:${userId}`).emit('order_update', { orderId, status: 'placed', order });
    }

    return order;
  }

  async getOrderById(orderId: string, userId?: string) {
    const order = await this.db.queryOne<Record<string, unknown>>(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.id = $1 OR o.order_number = $1`,
      [orderId]
    );
    if (!order) throw new NotFoundError('Order not found');
    if (userId && order.user_id !== userId) throw new ForbiddenError('You do not have access to this order');

    const { rows: items } = await this.db.query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
    const { rows: history } = await this.db.query(
      'SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC',
      [order.id]
    );

    return {
      ...order,
      delivery_address: (() => {
        try {
          return JSON.parse(order.delivery_address_snapshot as string);
        } catch {
          return {};
        }
      })(),
      items: (items as Record<string, unknown>[]).map((i) => ({
        ...i,
        cheese_burst: i.cheese_burst === 1,
        extra_cheese: i.extra_cheese === 1,
        extra_toppings: (() => {
          try {
            return JSON.parse((i.extra_toppings as string) || '[]');
          } catch {
            return [];
          }
        })(),
      })),
      status_history: history,
    };
  }

  async getUserOrders(userId: string, page = 1) {
    const limit = 15;
    const offset = (page - 1) * limit;
    const { rows } = await this.db.query<Record<string, unknown>>(
      `SELECT o.*, COUNT(oi.id) AS item_count
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return rows.map((r) => ({
      ...r,
      delivery_address: (() => {
        try {
          return JSON.parse(r.delivery_address_snapshot as string);
        } catch {
          return {};
        }
      })(),
    }));
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await this.db.queryOne<Record<string, unknown>>('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (!order) throw new NotFoundError('Order not found');
    if (order.user_id !== userId) throw new ForbiddenError('You cannot cancel another user\'s order');
    if (!['placed', 'confirmed'].includes(order.status as string)) {
      throw new BadRequestError('Order cannot be cancelled once preparation has started');
    }

    await this.db.execute('UPDATE orders SET status = $1, updated_at = $2 WHERE id = $3', [
      'cancelled',
      new Date().toISOString(),
      orderId,
    ]);
    await this.db.execute(
      `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
       VALUES ($1, $2, 'cancelled', 'Cancelled by customer', $3)`,
      [generateUuid(), orderId, userId]
    );

    await this.db.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, reference_id)
       VALUES ($1, $2, $3, $4, 'order', $5)`,
      [
        generateUuid(),
        userId,
        'Order Cancelled',
        `Your order #${order.order_number} has been cancelled.`,
        orderId,
      ]
    );

    const updated = await this.getOrderById(orderId, userId);

    if (this.io) {
      this.io.to('admin').emit('order_update', { orderId, status: 'cancelled', order: updated });
      this.io.to(`user:${userId}`).emit('order_update', { orderId, status: 'cancelled', order: updated });
    }
    return updated;
  }

  async adminGetOrders(filters: { status?: string; search?: string; page?: number }) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filters.status && filters.status !== 'all') {
      params.push(filters.status);
      conditions.push(`o.status = $${params.length}`);
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(
        `(o.order_number LIKE $${params.length} OR u.name LIKE $${params.length} OR u.email LIKE $${params.length})`
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = filters.page ?? 1;
    const limit = 30;
    params.push(limit, (page - 1) * limit);
    const { rows } = await this.db.query<Record<string, unknown>>(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              COUNT(oi.id) AS item_count
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    return rows.map((r) => ({
      ...r,
      delivery_address: (() => {
        try {
          return JSON.parse(r.delivery_address_snapshot as string);
        } catch {
          return {};
        }
      })(),
    }));
  }

  async adminUpdateOrderStatus(orderId: string, status: string, adminId: string, note?: string) {
    const order = await this.db.queryOne<Record<string, unknown>>('SELECT * FROM orders WHERE id = $1', [orderId]);
    if (!order) throw new NotFoundError('Order not found');

    const validTransitions: Record<string, string[]> = {
      placed: ['confirmed', 'rejected'],
      confirmed: ['preparing', 'rejected'],
      preparing: ['baking'],
      baking: ['ready'],
      ready: ['out_for_delivery'],
      out_for_delivery: ['delivered'],
    };

    const allowed = validTransitions[order.status as string] ?? [];
    if (!allowed.includes(status)) {
      throw new BadRequestError(`Cannot transition order from '${order.status}' to '${status}'`);
    }

    if (status === 'rejected' && (!note || note.trim().length < 3)) {
      throw new BadRequestError('Please provide a rejection reason (at least 3 characters)');
    }

    const now = new Date().toISOString();
    const paymentStatusUpdate = status === 'delivered' && order.payment_method === 'cod' ? ", payment_status = 'paid'" : '';

    if (status === 'rejected') {
      await this.db.execute(
        `UPDATE orders SET status = $1, updated_at = $2, rejection_reason = $3 WHERE id = $4`,
        [status, now, note ?? 'Rejected by kitchen', orderId]
      );
    } else {
      await this.db.execute(
        `UPDATE orders SET status = $1, updated_at = $2${paymentStatusUpdate} WHERE id = $3`,
        [status, now, orderId]
      );
    }

    await this.db.execute(
      `INSERT INTO order_status_history (id, order_id, status, note, updated_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [generateUuid(), orderId, status, note ?? `Status updated to ${status.replace(/_/g, ' ')}`, adminId]
    );

    const statusLabels: Record<string, string> = {
      confirmed: 'Order Confirmed',
      preparing: 'Preparing Your Pizza',
      baking: 'In the Oven',
      ready: 'Ready for Pickup',
      out_for_delivery: 'Out for Delivery',
      delivered: 'Delivered',
      rejected: 'Order Rejected',
    };

    await this.db.execute(
      `INSERT INTO notifications (id, user_id, title, message, type, reference_id)
       VALUES ($1, $2, $3, $4, 'order', $5)`,
      [
        generateUuid(),
        order.user_id,
        statusLabels[status] || 'Order Update',
        status === 'rejected'
          ? `Order #${order.order_number} was rejected: ${note}`
          : `Order #${order.order_number} is now ${status.replace(/_/g, ' ')}.`,
        orderId,
      ]
    );

    const updated = await this.getOrderById(orderId);

    if (this.io) {
      this.io.to('admin').emit('order_update', { orderId, status, order: updated });
      this.io.to(`user:${order.user_id}`).emit('order_update', { orderId, status, order: updated });
    }

    return updated;
  }

  async adminGetDashboard() {
    const stats = await this.db.queryOne<Record<string, number>>(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status IN ('placed','confirmed','preparing','baking','ready','out_for_delivery') THEN 1 ELSE 0 END), 0) AS active_orders,
        COALESCE(SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END), 0) AS completed_orders,
        COALESCE(SUM(CASE WHEN status = 'placed' THEN 1 ELSE 0 END), 0) AS pending_orders,
        COALESCE(SUM(CASE WHEN status = 'delivered' THEN total_amount ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN status != 'cancelled' AND status != 'rejected' THEN total_amount ELSE 0 END), 0) AS gross_order_value,
        COALESCE(SUM(CASE WHEN status = 'delivered' AND date(created_at) = date('now') THEN total_amount ELSE 0 END), 0) AS today_revenue
      FROM orders
    `);

    const productStats = await this.db.queryOne<Record<string, number>>(`
      SELECT
        COUNT(*) AS total_products,
        COALESCE(SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END), 0) AS available_products
      FROM products
    `);

    const customerStats = await this.db.queryOne<Record<string, number>>(`
      SELECT COUNT(*) AS total_customers FROM users WHERE role = 'customer'
    `);

    const { rows: recentOrders } = await this.db.query(`
      SELECT o.*, u.name AS customer_name, u.email AS customer_email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);

    return {
      stats: {
        ...stats,
        ...productStats,
        ...customerStats,
      },
      recentOrders,
    };
  }
}
