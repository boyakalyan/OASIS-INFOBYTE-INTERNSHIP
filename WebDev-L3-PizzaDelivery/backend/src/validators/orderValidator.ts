import { z } from 'zod';

export const cartAddSchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  size_id: z.string().uuid().optional().nullable(),
  crust_id: z.string().uuid().optional().nullable(),
  cheese_burst: z.boolean().optional().default(false),
  extra_cheese: z.boolean().optional().default(false),
  extra_toppings: z.array(z.string().max(40)).max(6).optional().default([]),
  quantity: z.number().int().min(1).max(20).optional().default(1),
  special_instructions: z.string().trim().max(240).optional().nullable(),
});

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(20).optional(),
  size_id: z.string().uuid().optional().nullable(),
  crust_id: z.string().uuid().optional().nullable(),
  cheese_burst: z.boolean().optional(),
  extra_cheese: z.boolean().optional(),
  extra_toppings: z.array(z.string().max(40)).max(6).optional(),
  special_instructions: z.string().trim().max(240).optional().nullable(),
});

export const couponApplySchema = z.object({
  code: z.string().trim().min(2).max(32),
});

export const createOrderSchema = z.object({
  address_id: z.string().uuid('Please select a delivery address'),
  payment_method: z.enum(['cod', 'upi', 'card']),
  special_instructions: z.string().trim().max(300).optional().nullable(),
  coupon_code: z.string().trim().max(32).optional().nullable(),
  idempotency_key: z.string().trim().min(8).max(80).optional(),
  demo_payment_ref: z.string().trim().max(80).optional(),
});

export const adminOrderStatusSchema = z.object({
  status: z.enum([
    'confirmed',
    'preparing',
    'baking',
    'ready',
    'out_for_delivery',
    'delivered',
    'rejected',
  ]),
  note: z.string().trim().max(300).optional(),
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(5).max(500),
  category_id: z.string().uuid(),
  is_veg: z.boolean().default(true),
  base_price: z.number().int().min(1000).max(1000000),
  image_url: z.string().trim().min(1).max(500),
  tags: z.array(z.string()).optional().default([]),
  is_available: z.boolean().optional().default(true),
  is_featured: z.boolean().optional().default(false),
  is_bestseller: z.boolean().optional().default(false),
  sort_order: z.number().int().optional().default(0),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().trim().min(3).max(200),
  discount_type: z.enum(['flat', 'percent']),
  discount_value: z.number().int().min(1),
  min_order_value: z.number().int().min(0).default(0),
  max_discount: z.number().int().min(1).optional().nullable(),
  usage_limit: z.number().int().min(1).optional().nullable(),
  is_active: z.boolean().optional().default(true),
  expires_at: z.string().optional().nullable(),
});
