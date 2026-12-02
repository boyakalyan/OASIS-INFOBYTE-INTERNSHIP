import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { apiRequest } from '../api/client';
import type { Cart, CartItem, Product } from '../types';
import { useAuth } from './AuthContext';

export interface AddToCartPayload {
  product: Product;
  size_id?: string | null;
  crust_id?: string | null;
  cheese_burst?: boolean;
  extra_cheese?: boolean;
  extra_toppings?: string[];
  quantity?: number;
  special_instructions?: string | null;
}

export interface AppliedCouponState {
  coupon_code: string;
  description: string;
  discount_amount: number;
}

export interface DeliveryLocation {
  city: string;
  area: string;
  pincode: string;
  estimated_minutes: number;
}

const GUEST_CART_KEY = 'zaap.guestCart.v1';
const LOCATION_KEY = 'zaap.deliveryLocation.v1';

const DEFAULT_LOCATION: DeliveryLocation = {
  city: 'Bengaluru',
  area: 'Koramangala',
  pincode: '560034',
  estimated_minutes: 25,
};

function computeGuestCart(items: CartItem[]): Cart {
  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const delivery_fee = subtotal === 0 ? 0 : subtotal >= 49900 ? 0 : 4900;
  const tax_amount = Math.round(subtotal * 0.05);
  return {
    cart_id: 'guest',
    items,
    subtotal,
    delivery_fee,
    free_delivery_threshold: 49900,
    tax_amount,
    total_amount: subtotal + delivery_fee + tax_amount,
    item_count: items.reduce((s, i) => s + i.quantity, 0),
  };
}

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  appliedCoupon: AppliedCouponState | null;
  location: DeliveryLocation;
  setLocation: (loc: DeliveryLocation) => void;
  refreshCart: () => Promise<void>;
  addToCart: (payload: AddToCartPayload) => Promise<void>;
  updateItem: (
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
  ) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<AppliedCouponState>;
  clearCoupon: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [guestItems, setGuestItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [serverCart, setServerCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponState | null>(null);
  const [location, setLocationState] = useState<DeliveryLocation>(() => {
    try {
      const saved = localStorage.getItem(LOCATION_KEY);
      return saved ? (JSON.parse(saved) as DeliveryLocation) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const setLocation = useCallback((loc: DeliveryLocation) => {
    setLocationState(loc);
    try {
      localStorage.setItem(LOCATION_KEY, JSON.stringify(loc));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guestItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestItems]);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setServerCart(null);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<Cart>('/cart');
      setServerCart(data);
    } catch {
      // Keep previous cart state if offline
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Merge guest items on sign-in, then load server cart
  useEffect(() => {
    if (!user) {
      setServerCart(null);
      setAppliedCoupon(null);
      return;
    }

    let active = true;
    (async () => {
      if (guestItems.length > 0) {
        const itemsToMerge = [...guestItems];
        setGuestItems([]);
        for (const item of itemsToMerge) {
          try {
            await apiRequest('/cart/items', {
              method: 'POST',
              body: JSON.stringify({
                product_id: item.product_id,
                size_id: item.size?.id ?? null,
                crust_id: item.crust?.id ?? null,
                cheese_burst: item.cheese_burst,
                extra_cheese: item.extra_cheese,
                extra_toppings: item.extra_toppings ?? [],
                quantity: item.quantity,
                special_instructions: item.special_instructions ?? null,
              }),
            });
          } catch {
            // Skip invalid/unavailable guest items
          }
        }
      }
      if (active) await refreshCart();
    })();

    return () => {
      active = false;
    };
  }, [user, refreshCart]);

  const addToCart = useCallback(
    async (payload: AddToCartPayload) => {
      if (user) {
        const updated = await apiRequest<Cart>('/cart/items', {
          method: 'POST',
          body: JSON.stringify({
            product_id: payload.product.id,
            size_id: payload.size_id ?? null,
            crust_id: payload.crust_id ?? null,
            cheese_burst: Boolean(payload.cheese_burst),
            extra_cheese: Boolean(payload.extra_cheese),
            extra_toppings: payload.extra_toppings ?? [],
            quantity: payload.quantity ?? 1,
            special_instructions: payload.special_instructions ?? null,
          }),
        });
        setServerCart(updated);
        return;
      }

      // Guest local cart preview (recomputed & validated server-side on login/checkout)
      const sizeObj = payload.product.sizes.find((s) => s.id === payload.size_id) || null;
      const crustObj = payload.product.crusts.find((c) => c.id === payload.crust_id) || null;
      const toppingPrices: Record<string, number> = {
        'Spiced Paneer Cubes': 4500,
        'Grilled Mushrooms': 3500,
        'Black Olives': 3000,
        Jalapeños: 2500,
        'Masala Sweet Corn': 2500,
        'Crisp Capsicum': 2500,
        'Red Onions': 2000,
        'Roasted Chicken Tikka': 5500,
      };
      let unitPrice = payload.product.base_price;
      if (sizeObj) unitPrice += sizeObj.price_addition;
      if (crustObj) unitPrice += crustObj.price_addition;
      if (payload.cheese_burst) unitPrice += 5000;
      if (payload.extra_cheese) unitPrice += 3000;
      const toppings = payload.extra_toppings ?? [];
      for (const t of toppings) unitPrice += toppingPrices[t] ?? 0;

      const qty = payload.quantity ?? 1;
      setGuestItems((prev) => {
        const key = `${payload.product.id}|${sizeObj?.id ?? ''}|${crustObj?.id ?? ''}|${Boolean(payload.cheese_burst)}|${Boolean(payload.extra_cheese)}|${[...toppings].sort().join(',')}`;
        const existingIdx = prev.findIndex(
          (i) =>
            `${i.product_id}|${i.size?.id ?? ''}|${i.crust?.id ?? ''}|${i.cheese_burst}|${i.extra_cheese}|${[...i.extra_toppings].sort().join(',')}` ===
            key
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(20, next[existingIdx].quantity + qty);
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: updatedQty,
            line_total: next[existingIdx].unit_price * updatedQty,
          };
          return next;
        }
        return [
          ...prev,
          {
            id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            product_id: payload.product.id,
            product_slug: payload.product.slug,
            product_name: payload.product.name,
            product_image: payload.product.image_url,
            product_is_veg: payload.product.is_veg,
            product_is_available: payload.product.is_available,
            size: sizeObj ? { id: sizeObj.id, name: sizeObj.size_name, code: sizeObj.size_code } : null,
            crust: crustObj ? { id: crustObj.id, name: crustObj.crust_name } : null,
            cheese_burst: Boolean(payload.cheese_burst),
            extra_cheese: Boolean(payload.extra_cheese),
            extra_toppings: toppings,
            quantity: qty,
            unit_price: unitPrice,
            line_total: unitPrice * qty,
            special_instructions: payload.special_instructions ?? null,
          },
        ];
      });
    },
    [user]
  );

  const updateItem = useCallback(
    async (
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
    ) => {
      if (user) {
        const updated = await apiRequest<Cart>(`/cart/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        setServerCart(updated);
        if (appliedCoupon) {
          try {
            const c = await apiRequest<AppliedCouponState & { total_amount: number }>('/cart/apply-coupon', {
              method: 'POST',
              body: JSON.stringify({ code: appliedCoupon.coupon_code }),
            });
            setAppliedCoupon({
              coupon_code: c.coupon_code,
              description: c.description,
              discount_amount: c.discount_amount,
            });
          } catch {
            setAppliedCoupon(null);
          }
        }
        return;
      }

      setGuestItems((prev) => {
        if (patch.quantity === 0) return prev.filter((i) => i.id !== itemId);
        return prev.map((i) => {
          if (i.id !== itemId) return i;
          const qty = patch.quantity ?? i.quantity;
          return { ...i, quantity: qty, line_total: i.unit_price * qty };
        });
      });
    },
    [user, appliedCoupon]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (user) {
        const updated = await apiRequest<Cart>(`/cart/items/${itemId}`, { method: 'DELETE' });
        setServerCart(updated);
        if (updated.items.length === 0) setAppliedCoupon(null);
        return;
      }
      setGuestItems((prev) => prev.filter((i) => i.id !== itemId));
    },
    [user]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      const updated = await apiRequest<Cart>('/cart', { method: 'DELETE' });
      setServerCart(updated);
      setAppliedCoupon(null);
      return;
    }
    setGuestItems([]);
    setAppliedCoupon(null);
  }, [user]);

  const applyCoupon = useCallback(async (code: string) => {
    const res = await apiRequest<AppliedCouponState>('/cart/apply-coupon', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    const couponState = {
      coupon_code: res.coupon_code,
      description: res.description,
      discount_amount: res.discount_amount,
    };
    setAppliedCoupon(couponState);
    return couponState;
  }, []);

  const clearCoupon = useCallback(() => setAppliedCoupon(null), []);

  const cart = user && serverCart ? serverCart : computeGuestCart(guestItems);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        appliedCoupon,
        location,
        setLocation,
        refreshCart,
        addToCart,
        updateItem,
        removeItem,
        clearCart,
        applyCoupon,
        clearCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
