import { DbAdapter } from '../config/database';
import { NotFoundError, BadRequestError, ConflictError } from '../utils/errors';
import { generateUuid } from '../utils/crypto';

export class AdminService {
  constructor(private db: DbAdapter) {}

  async listCoupons() {
    const { rows } = await this.db.query('SELECT * FROM coupons ORDER BY created_at DESC');
    return rows;
  }

  async createCoupon(data: {
    code: string;
    description: string;
    discount_type: 'flat' | 'percent';
    discount_value: number;
    min_order_value: number;
    max_discount?: number | null;
    usage_limit?: number | null;
    is_active?: boolean;
    expires_at?: string | null;
  }) {
    const upper = data.code.toUpperCase();
    const existing = await this.db.queryOne('SELECT id FROM coupons WHERE code = $1', [upper]);
    if (existing) throw new ConflictError('A coupon with this code already exists');
    if (data.discount_type === 'percent' && data.discount_value > 90) {
      throw new BadRequestError('Percentage discount cannot exceed 90%');
    }

    const id = generateUuid();
    await this.db.execute(
      `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_value, max_discount, usage_limit, is_active, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        upper,
        data.description,
        data.discount_type,
        data.discount_value,
        data.min_order_value,
        data.max_discount ?? null,
        data.usage_limit ?? null,
        data.is_active !== false ? 1 : 0,
        data.expires_at ?? null,
      ]
    );
    return this.db.queryOne('SELECT * FROM coupons WHERE id = $1', [id]);
  }

  async updateCoupon(id: string, patch: Record<string, unknown>) {
    const existing = await this.db.queryOne('SELECT * FROM coupons WHERE id = $1', [id]);
    if (!existing) throw new NotFoundError('Coupon not found');

    const fields = ['description', 'discount_type', 'discount_value', 'min_order_value', 'max_discount', 'usage_limit', 'is_active', 'expires_at'];
    const assignments: string[] = [];
    const params: unknown[] = [];
    for (const f of fields) {
      if (patch[f] !== undefined) {
        let val = patch[f];
        if (f === 'is_active') val = val ? 1 : 0;
        params.push(val);
        assignments.push(`${f} = $${params.length}`);
      }
    }
    if (assignments.length) {
      params.push(id);
      await this.db.execute(`UPDATE coupons SET ${assignments.join(', ')} WHERE id = $${params.length}`, params);
    }
    return this.db.queryOne('SELECT * FROM coupons WHERE id = $1', [id]);
  }

  async listCustomers() {
    const { rows } = await this.db.query(
      `SELECT u.id, u.email, u.name, u.phone, u.is_active, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(CASE WHEN o.status != 'cancelled' AND o.status != 'rejected' THEN o.total_amount ELSE 0 END), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    return rows;
  }

  async setCustomerStatus(customerId: string, isActive: boolean) {
    const user = await this.db.queryOne<{ id: string; role: string }>(
      'SELECT id, role FROM users WHERE id = $1',
      [customerId]
    );
    if (!user || user.role !== 'customer') throw new NotFoundError('Customer not found');
    await this.db.execute('UPDATE users SET is_active = $1, updated_at = $2 WHERE id = $3', [
      isActive ? 1 : 0,
      new Date().toISOString(),
      customerId,
    ]);
    return { id: customerId, is_active: isActive };
  }

  async getCustomerOrders(customerId: string) {
    const { rows } = await this.db.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [customerId]
    );
    return rows;
  }
}
