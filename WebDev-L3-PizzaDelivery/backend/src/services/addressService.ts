import { DbAdapter } from '../config/database';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { generateUuid } from '../utils/crypto';

interface AddressRow {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  flat_no: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
  delivery_instructions: string | null;
  is_default: number;
  created_at: string;
}

export class AddressService {
  constructor(private db: DbAdapter) {}

  async list(userId: string) {
    const { rows } = await this.db.query<AddressRow>(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );
    return rows;
  }

  async create(userId: string, data: Omit<AddressRow, 'id' | 'user_id' | 'created_at' | 'is_default'> & { is_default?: boolean }) {
    const id = generateUuid();
    if (data.is_default) {
      await this.db.execute('UPDATE addresses SET is_default = 0 WHERE user_id = $1', [userId]);
    }
    // If first address, make it default
    const { rows } = await this.db.query('SELECT id FROM addresses WHERE user_id = $1', [userId]);
    const isDefault = data.is_default || rows.length === 0 ? 1 : 0;

    await this.db.execute(
      `INSERT INTO addresses (id, user_id, label, full_name, phone, flat_no, street, area, city, state, pincode, landmark, delivery_instructions, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [id, userId, data.label, data.full_name, data.phone, data.flat_no, data.street, data.area,
       data.city, data.state, data.pincode, data.landmark ?? null, data.delivery_instructions ?? null, isDefault]
    );
    return this.db.queryOne<AddressRow>('SELECT * FROM addresses WHERE id = $1', [id]);
  }

  async update(userId: string, addressId: string, data: Partial<Omit<AddressRow, 'id' | 'user_id' | 'created_at'>>) {
    const address = await this.db.queryOne<AddressRow>('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);
    if (!address) throw new NotFoundError('Address not found');

    if (data.is_default) {
      await this.db.execute('UPDATE addresses SET is_default = 0 WHERE user_id = $1', [userId]);
    }

    const fields = ['label', 'full_name', 'phone', 'flat_no', 'street', 'area', 'city', 'state', 'pincode', 'landmark', 'delivery_instructions', 'is_default'];
    const assignments: string[] = [];
    const params: unknown[] = [];
    for (const f of fields) {
      if ((data as Record<string, unknown>)[f] !== undefined) {
        params.push((data as Record<string, unknown>)[f]);
        assignments.push(`${f} = $${params.length}`);
      }
    }
    if (assignments.length) {
      params.push(addressId);
      await this.db.execute(`UPDATE addresses SET ${assignments.join(', ')} WHERE id = $${params.length}`, params);
    }
    return this.db.queryOne<AddressRow>('SELECT * FROM addresses WHERE id = $1', [addressId]);
  }

  async delete(userId: string, addressId: string) {
    const address = await this.db.queryOne<AddressRow>('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);
    if (!address) throw new NotFoundError('Address not found');
    await this.db.execute('DELETE FROM addresses WHERE id = $1', [addressId]);
    // If deleted was default, set next one as default
    if (address.is_default) {
      const { rows } = await this.db.query<AddressRow>('SELECT id FROM addresses WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [userId]);
      if (rows[0]) {
        await this.db.execute('UPDATE addresses SET is_default = 1 WHERE id = $1', [rows[0].id]);
      }
    }
  }

  async setDefault(userId: string, addressId: string) {
    const address = await this.db.queryOne<AddressRow>('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);
    if (!address) throw new NotFoundError('Address not found');
    await this.db.execute('UPDATE addresses SET is_default = 0 WHERE user_id = $1', [userId]);
    await this.db.execute('UPDATE addresses SET is_default = 1 WHERE id = $1', [addressId]);
  }
}
