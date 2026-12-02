export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'customer' | 'admin';
  created_at?: string;
}

export interface ProductSize {
  id: string;
  size_name: string;
  size_code: string;
  price_addition: number;
  is_default: boolean;
}

export interface ProductCrust {
  id: string;
  crust_name: string;
  price_addition: number;
}

export interface ToppingOption {
  id: string;
  name: string;
  price: number;
  is_veg: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  is_veg: boolean;
  base_price: number;
  image_url: string;
  tags: string[];
  is_available: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  rating: number;
  rating_count: number;
  sizes: ProductSize[];
  crusts: ProductCrust[];
  available_toppings?: ToppingOption[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url?: string;
  display_order: number;
}

export interface CartItem {
  id: string;
  product_id: string;
  product_slug?: string;
  product_name: string;
  product_image: string;
  product_is_veg: boolean;
  product_is_available: boolean;
  size: { id: string; name: string; code: string } | null;
  crust: { id: string; name: string } | null;
  cheese_burst: boolean;
  extra_cheese: boolean;
  extra_toppings: string[];
  quantity: number;
  unit_price: number;
  line_total: number;
  special_instructions: string | null;
}

export interface Cart {
  cart_id: string;
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  free_delivery_threshold: number;
  tax_amount: number;
  total_amount: number;
  item_count: number;
}

export interface Address {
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
  landmark?: string | null;
  delivery_instructions?: string | null;
  is_default: number | boolean;
}

export interface DeliveryZone {
  id: string;
  city: string;
  area: string;
  pincode: string;
  estimated_minutes: number;
  delivery_fee: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'flat' | 'percent';
  discount_value: number;
  min_order_value: number;
  max_discount?: number | null;
  usage_limit?: number | null;
  used_count?: number;
  is_active?: number | boolean;
  expires_at?: string | null;
}

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'preparing'
  | 'baking'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  size_name: string | null;
  crust_name: string | null;
  cheese_burst: boolean;
  extra_cheese: boolean;
  extra_toppings: string[];
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions: string | null;
}

export interface OrderStatusHistoryEntry {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  status: OrderStatus;
  payment_method: 'cod' | 'upi' | 'card';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  coupon_code: string | null;
  special_instructions: string | null;
  estimated_delivery_time: number;
  rejection_reason: string | null;
  delivery_address: Partial<Address>;
  items?: OrderItem[];
  item_count?: number;
  status_history?: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: number;
  reference_id: string | null;
  created_at: string;
}
