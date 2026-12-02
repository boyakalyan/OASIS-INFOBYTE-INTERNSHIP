import { DbAdapter } from '../config/database';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { generateUuid } from '../utils/crypto';

export const AVAILABLE_TOPPINGS = [
  { id: 'paneer', name: 'Spiced Paneer Cubes', price: 4500, is_veg: true },
  { id: 'mushroom', name: 'Grilled Mushrooms', price: 3500, is_veg: true },
  { id: 'olives', name: 'Black Olives', price: 3000, is_veg: true },
  { id: 'jalapeno', name: 'Jalapeños', price: 2500, is_veg: true },
  { id: 'corn', name: 'Masala Sweet Corn', price: 2500, is_veg: true },
  { id: 'capsicum', name: 'Crisp Capsicum', price: 2500, is_veg: true },
  { id: 'red_onion', name: 'Red Onions', price: 2000, is_veg: true },
  { id: 'chicken_tikka', name: 'Roasted Chicken Tikka', price: 5500, is_veg: false },
];

interface CartItemInput {
  product_id: string;
  size_id?: string | null;
  crust_id?: string | null;
  cheese_burst?: boolean;
  extra_cheese?: boolean;
  extra_toppings?: string[];
  quantity?: number;
  special_instructions?: string | null;
}

export class CartService {
  constructor(private db: DbAdapter) {}

  private async getOrCreateCart(userId: string): Promise<string> {
    let cart = await this.db.queryOne<{ id: string }>('SELECT id FROM carts WHERE user_id = $1', [userId]);
    if (!cart) {
      const id = generateUuid();
      await this.db.execute('INSERT INTO carts (id, user_id) VALUES ($1, $2)', [id, userId]);
      cart = { id };
    }
    return cart.id;
  }

  private async calculateUnitPrice(
    productId: string,
    sizeId?: string | null,
    crustId?: string | null,
    cheeseBurst?: boolean,
    extraCheese?: boolean,
    extraToppings?: string[]
  ): Promise<{ unitPrice: number; normalizedToppings: string[] }> {
    const product = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM products WHERE id = $1 AND is_available = 1',
      [productId]
    );
    if (!product) throw new NotFoundError('Product not found or currently unavailable');

    let unitPrice = product.base_price as number;

    if (sizeId) {
      const size = await this.db.queryOne<{ price_addition: number }>(
        'SELECT price_addition FROM product_sizes WHERE id = $1 AND product_id = $2',
        [sizeId, productId]
      );
      if (!size) throw new BadRequestError('Invalid size selection');
      unitPrice += size.price_addition;
    }

    if (crustId) {
      const crust = await this.db.queryOne<{ price_addition: number }>(
        'SELECT price_addition FROM product_crusts WHERE id = $1 AND product_id = $2',
        [crustId, productId]
      );
      if (!crust) throw new BadRequestError('Invalid crust selection');
      unitPrice += crust.price_addition;
    }

    if (cheeseBurst) unitPrice += 5000;
    if (extraCheese) unitPrice += 3000;

    const normalizedToppings: string[] = [];
    if (extraToppings && extraToppings.length > 0) {
      const unique = Array.from(new Set(extraToppings));
      for (const toppingId of unique) {
        const topping = AVAILABLE_TOPPINGS.find((t) => t.id === toppingId || t.name === toppingId);
        if (!topping) throw new BadRequestError(`Invalid topping: ${toppingId}`);
        unitPrice += topping.price;
        normalizedToppings.push(topping.name);
      }
    }

    return { unitPrice, normalizedToppings };
  }

  async getCart(userId: string) {
    const cartId = await this.getOrCreateCart(userId);
    const { rows: items } = await this.db.query<Record<string, unknown>>(
      `SELECT ci.*, p.name AS product_name, p.slug AS product_slug, p.image_url AS product_image,
        p.base_price AS product_base_price, p.is_veg AS product_is_veg,
        p.is_available AS product_is_available,
        ps.size_name, ps.size_code, ps.price_addition AS size_price,
        pc.crust_name, pc.price_addition AS crust_price
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      LEFT JOIN product_sizes ps ON ci.size_id = ps.id
      LEFT JOIN product_crusts pc ON ci.crust_id = pc.id
      WHERE ci.cart_id = $1
      ORDER BY ci.created_at`,
      [cartId]
    );

    const mappedItems = items.map((i) => ({
      id: i.id,
      product_id: i.product_id,
      product_slug: i.product_slug,
      product_name: i.product_name,
      product_image: i.product_image,
      product_is_veg: i.product_is_veg === 1,
      product_is_available: i.product_is_available === 1,
      size: i.size_id ? { id: i.size_id, name: i.size_name, code: i.size_code } : null,
      crust: i.crust_id ? { id: i.crust_id, name: i.crust_name } : null,
      cheese_burst: i.cheese_burst === 1,
      extra_cheese: i.extra_cheese === 1,
      extra_toppings: (() => {
        try {
          return JSON.parse((i.extra_toppings as string) || '[]');
        } catch {
          return [];
        }
      })(),
      quantity: i.quantity as number,
      unit_price: i.unit_price as number,
      line_total: (i.unit_price as number) * (i.quantity as number),
      special_instructions: i.special_instructions,
    }));

    const subtotal = mappedItems.reduce((sum, i) => sum + i.line_total, 0);
    const deliveryFee = subtotal === 0 ? 0 : subtotal >= 49900 ? 0 : 4900;
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + deliveryFee + tax;

    return {
      cart_id: cartId,
      items: mappedItems,
      subtotal,
      delivery_fee: deliveryFee,
      free_delivery_threshold: 49900,
      tax_amount: tax,
      total_amount: total,
      item_count: mappedItems.reduce((s, i) => s + i.quantity, 0),
    };
  }

  async addItem(userId: string, input: CartItemInput) {
    const cartId = await this.getOrCreateCart(userId);
    const { unitPrice, normalizedToppings } = await this.calculateUnitPrice(
      input.product_id,
      input.size_id,
      input.crust_id,
      input.cheese_burst,
      input.extra_cheese,
      input.extra_toppings
    );

    const toppingsJson = JSON.stringify(normalizedToppings.sort());
    const instr = input.special_instructions?.trim() || null;

    const existingItem = await this.db.queryOne<{ id: string; quantity: number }>(
      `SELECT id, quantity FROM cart_items
       WHERE cart_id = $1 AND product_id = $2
         AND (size_id = $3 OR (size_id IS NULL AND $3 IS NULL))
         AND (crust_id = $4 OR (crust_id IS NULL AND $4 IS NULL))
         AND cheese_burst = $5 AND extra_cheese = $6
         AND extra_toppings = $7
         AND (special_instructions = $8 OR (special_instructions IS NULL AND $8 IS NULL))`,
      [
        cartId,
        input.product_id,
        input.size_id ?? null,
        input.crust_id ?? null,
        input.cheese_burst ? 1 : 0,
        input.extra_cheese ? 1 : 0,
        toppingsJson,
        instr,
      ]
    );

    if (existingItem) {
      const newQty = existingItem.quantity + (input.quantity ?? 1);
      if (newQty > 20) throw new BadRequestError('Maximum 20 of the same item allowed');
      await this.db.execute('UPDATE cart_items SET quantity = $1, unit_price = $2 WHERE id = $3', [
        newQty,
        unitPrice,
        existingItem.id,
      ]);
    } else {
      await this.db.execute(
        `INSERT INTO cart_items (id, cart_id, product_id, size_id, crust_id, cheese_burst, extra_cheese, extra_toppings, quantity, special_instructions, unit_price)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          generateUuid(),
          cartId,
          input.product_id,
          input.size_id ?? null,
          input.crust_id ?? null,
          input.cheese_burst ? 1 : 0,
          input.extra_cheese ? 1 : 0,
          toppingsJson,
          input.quantity ?? 1,
          instr,
          unitPrice,
        ]
      );
    }

    await this.db.execute('UPDATE carts SET updated_at = $1 WHERE id = $2', [new Date().toISOString(), cartId]);
    return this.getCart(userId);
  }

  async updateItem(
    userId: string,
    itemId: string,
    patch: {
      quantity?: number;
      size_id?: string | null;
      crust_id?: string | null;
      cheese_burst?: boolean;
      extra_cheese?: boolean;
      extra_toppings?: string[];
      special_instructions?: string | null;
    }
  ) {
    const cartId = await this.getOrCreateCart(userId);
    const item = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM cart_items WHERE id = $1 AND cart_id = $2',
      [itemId, cartId]
    );
    if (!item) throw new NotFoundError('Cart item not found');

    if (patch.quantity !== undefined) {
      if (patch.quantity < 0) throw new BadRequestError('Quantity cannot be negative');
      if (patch.quantity > 20) throw new BadRequestError('Maximum 20 of the same item allowed');
      if (patch.quantity === 0) {
        await this.db.execute('DELETE FROM cart_items WHERE id = $1', [itemId]);
        await this.db.execute('UPDATE carts SET updated_at = $1 WHERE id = $2', [new Date().toISOString(), cartId]);
        return this.getCart(userId);
      }
    }

    const nextSizeId = patch.size_id !== undefined ? patch.size_id : (item.size_id as string | null);
    const nextCrustId = patch.crust_id !== undefined ? patch.crust_id : (item.crust_id as string | null);
    const nextCheeseBurst = patch.cheese_burst !== undefined ? patch.cheese_burst : item.cheese_burst === 1;
    const nextExtraCheese = patch.extra_cheese !== undefined ? patch.extra_cheese : item.extra_cheese === 1;
    const nextToppings =
      patch.extra_toppings !== undefined
        ? patch.extra_toppings
        : (() => {
            try {
              return JSON.parse((item.extra_toppings as string) || '[]') as string[];
            } catch {
              return [];
            }
          })();

    const { unitPrice, normalizedToppings } = await this.calculateUnitPrice(
      item.product_id as string,
      nextSizeId,
      nextCrustId,
      nextCheeseBurst,
      nextExtraCheese,
      nextToppings
    );

    await this.db.execute(
      `UPDATE cart_items
       SET quantity = $1, size_id = $2, crust_id = $3, cheese_burst = $4, extra_cheese = $5,
           extra_toppings = $6, special_instructions = $7, unit_price = $8
       WHERE id = $9`,
      [
        patch.quantity ?? (item.quantity as number),
        nextSizeId,
        nextCrustId,
        nextCheeseBurst ? 1 : 0,
        nextExtraCheese ? 1 : 0,
        JSON.stringify(normalizedToppings),
        patch.special_instructions !== undefined ? patch.special_instructions : item.special_instructions,
        unitPrice,
        itemId,
      ]
    );

    await this.db.execute('UPDATE carts SET updated_at = $1 WHERE id = $2', [new Date().toISOString(), cartId]);
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cartId = await this.getOrCreateCart(userId);
    const item = await this.db.queryOne<{ id: string; cart_id: string }>(
      'SELECT id, cart_id FROM cart_items WHERE id = $1',
      [itemId]
    );
    if (!item || item.cart_id !== cartId) throw new NotFoundError('Cart item not found');
    await this.db.execute('DELETE FROM cart_items WHERE id = $1', [itemId]);
    await this.db.execute('UPDATE carts SET updated_at = $1 WHERE id = $2', [new Date().toISOString(), cartId]);
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cartId = await this.getOrCreateCart(userId);
    await this.db.execute('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
    await this.db.execute('UPDATE carts SET updated_at = $1 WHERE id = $2', [new Date().toISOString(), cartId]);
  }

  async applyCoupon(userId: string, code: string) {
    const cart = await this.getCart(userId);
    if (cart.items.length === 0) throw new BadRequestError('Cart is empty');

    const coupon = await this.db.queryOne<Record<string, unknown>>(
      `SELECT * FROM coupons WHERE code = $1 AND is_active = 1
       AND (expires_at IS NULL OR expires_at > datetime('now'))
       AND (usage_limit IS NULL OR used_count < usage_limit)`,
      [code.trim().toUpperCase()]
    );
    if (!coupon) throw new BadRequestError('Invalid, expired, or usage-exhausted coupon code');

    const minOrder = coupon.min_order_value as number;
    if (cart.subtotal < minOrder) {
      throw new BadRequestError(`Minimum order value of ₹${(minOrder / 100).toFixed(0)} required for this coupon`);
    }

    let discount = 0;
    if (coupon.discount_type === 'flat') {
      discount = coupon.discount_value as number;
    } else {
      discount = Math.round(cart.subtotal * ((coupon.discount_value as number) / 100));
      if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount as number);
    }

    discount = Math.min(discount, cart.subtotal);

    return {
      coupon_id: coupon.id,
      coupon_code: (coupon.code as string).toUpperCase(),
      description: coupon.description,
      discount_amount: discount,
      subtotal: cart.subtotal,
      delivery_fee: cart.delivery_fee,
      tax_amount: cart.tax_amount,
      total_amount: Math.max(0, cart.total_amount - discount),
    };
  }
}
