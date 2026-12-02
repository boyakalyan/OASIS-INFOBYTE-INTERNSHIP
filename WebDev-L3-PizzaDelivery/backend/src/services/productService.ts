import { DbAdapter } from '../config/database';
import { generateUuid } from '../utils/crypto';
import { NotFoundError } from '../utils/errors';

export class ProductService {
  constructor(private db: DbAdapter) {}

  async getCategories() {
    const { rows } = await this.db.query(
      'SELECT * FROM product_categories WHERE is_active = 1 ORDER BY display_order'
    );
    return rows;
  }

  async getProducts(filters: {
    category?: string;
    is_veg?: boolean;
    search?: string;
    featured?: boolean;
    bestseller?: boolean;
    page?: number;
    limit?: number;
    sort?: string;
  } = {}) {
    const conditions: string[] = ['p.is_available = 1'];
    const params: unknown[] = [];

    if (filters.category && filters.category !== 'all') {
      params.push(filters.category);
      conditions.push(`pc.slug = $${params.length}`);
    }
    if (filters.is_veg !== undefined) {
      params.push(filters.is_veg ? 1 : 0);
      conditions.push(`p.is_veg = $${params.length}`);
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(`(p.name LIKE $${params.length} OR p.description LIKE $${params.length} OR p.tags LIKE $${params.length})`);
    }
    if (filters.featured) conditions.push('p.is_featured = 1');
    if (filters.bestseller) conditions.push('p.is_bestseller = 1');

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderBy = 'p.sort_order ASC, p.name ASC';
    if (filters.sort === 'price_asc') orderBy = 'p.base_price ASC';
    else if (filters.sort === 'price_desc') orderBy = 'p.base_price DESC';
    else if (filters.sort === 'rating') orderBy = 'p.rating DESC';
    else if (filters.sort === 'popular') orderBy = 'p.rating_count DESC';

    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 50, 100);
    const offset = (page - 1) * limit;

    const sql = `
      SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
      FROM products p
      JOIN product_categories pc ON p.category_id = pc.id
      ${where}
      GROUP BY p.id
      ORDER BY ${orderBy}
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;
    params.push(limit, offset);

    const { rows } = await this.db.query<Record<string, unknown>>(sql, params);

    // For each product, fetch sizes and crusts
    const enriched = await Promise.all(rows.map(async (r) => {
      const { rows: sizes } = await this.db.query(
        'SELECT id, size_name, size_code, price_addition, is_default FROM product_sizes WHERE product_id = $1 ORDER BY price_addition',
        [r.id]
      );
      const { rows: crusts } = await this.db.query(
        'SELECT id, crust_name, price_addition FROM product_crusts WHERE product_id = $1',
        [r.id]
      );
      return this.mapProduct(r, sizes, crusts);
    }));

    return enriched;
  }

  async getProduct(slugOrId: string) {
    const row = await this.db.queryOne<Record<string, unknown>>(`
      SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
      FROM products p
      JOIN product_categories pc ON p.category_id = pc.id
      WHERE p.slug = $1 OR p.id = $1
    `, [slugOrId]);
    if (!row) return null;

    const { rows: sizes } = await this.db.query(
      'SELECT id, size_name, size_code, price_addition, is_default FROM product_sizes WHERE product_id = $1 ORDER BY price_addition',
      [row.id]
    );
    const { rows: crusts } = await this.db.query(
      'SELECT id, crust_name, price_addition FROM product_crusts WHERE product_id = $1',
      [row.id]
    );
    return this.mapProduct(row, sizes, crusts);
  }

  private mapProduct(r: Record<string, unknown>, sizes: unknown[], crusts: unknown[]) {
    const tags = (() => { try { return JSON.parse(r.tags as string); } catch { return []; } })();
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      category: { id: r.category_id, name: r.category_name, slug: r.category_slug },
      is_veg: r.is_veg === 1 || r.is_veg === true,
      base_price: r.base_price,
      image_url: r.image_url,
      tags,
      is_available: r.is_available === 1,
      is_featured: r.is_featured === 1,
      is_bestseller: r.is_bestseller === 1,
      rating: r.rating,
      rating_count: r.rating_count,
      sizes: (sizes as Record<string,unknown>[]).map(s => ({ ...s, is_default: s.is_default === 1 })),
      crusts,
    };
  }

  async adminGetAllProducts() {
    const { rows } = await this.db.query(`
      SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
      FROM products p
      JOIN product_categories pc ON p.category_id = pc.id
      ORDER BY pc.display_order, p.sort_order
    `);
    return rows;
  }

  async adminCreateProduct(data: Record<string, unknown>) {
    const id = generateUuid();
    await this.db.execute(
      `INSERT INTO products (id, name, slug, description, category_id, is_veg, base_price, image_url, tags, is_available, is_featured, is_bestseller, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [id, data.name, data.slug, data.description, data.category_id, data.is_veg ? 1 : 0,
       data.base_price, data.image_url, JSON.stringify(data.tags ?? []),
       data.is_available !== false ? 1 : 0, data.is_featured ? 1 : 0, data.is_bestseller ? 1 : 0, data.sort_order ?? 0]
    );
    return this.getProduct(id);
  }

  async adminUpdateProduct(id: string, data: Record<string, unknown>) {
    const fields = ['name', 'slug', 'description', 'category_id', 'base_price', 'image_url', 'is_available', 'is_featured', 'is_bestseller', 'sort_order'];
    const assignments: string[] = [];
    const params: unknown[] = [];
    for (const f of fields) {
      if (data[f] !== undefined) {
        let val = data[f];
        if (['is_veg', 'is_available', 'is_featured', 'is_bestseller'].includes(f)) val = val ? 1 : 0;
        params.push(val); assignments.push(`${f} = $${params.length}`);
      }
    }
    if (data.is_veg !== undefined) { params.push(data.is_veg ? 1 : 0); assignments.push(`is_veg = $${params.length}`); }
    if (data.tags !== undefined) { params.push(JSON.stringify(data.tags)); assignments.push(`tags = $${params.length}`); }
    if (assignments.length) {
      params.push(new Date().toISOString()); assignments.push(`updated_at = $${params.length}`);
      params.push(id);
      await this.db.execute(`UPDATE products SET ${assignments.join(', ')} WHERE id = $${params.length}`, params);
    }
    return this.getProduct(id);
  }

  async adminToggleAvailability(id: string, available: boolean) {
    const existing = await this.db.queryOne('SELECT id FROM products WHERE id = $1', [id]);
    if (!existing) throw new NotFoundError('Product not found');
    await this.db.execute('UPDATE products SET is_available = $1, updated_at = $2 WHERE id = $3', [available ? 1 : 0, new Date().toISOString(), id]);
    return this.getProduct(id);
  }
}
