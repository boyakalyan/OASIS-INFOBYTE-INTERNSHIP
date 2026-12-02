import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Edit3, Minus, Plus, ShoppingBag, Tag, Trash2, WifiOff } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest, formatINR } from '../../api/client';
import { useAuth } from '../../store/AuthContext';
import { useCart } from '../../store/CartContext';
import { useSocket } from '../../store/SocketContext';
import { usePwa } from '../../hooks/usePwa';
import type { CartItem, Coupon, Product } from '../../types';
import { NativeDialog } from './NativeDialog';
import { ProductModal } from './ProductModal';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, appliedCoupon, updateItem, removeItem, applyCoupon, clearCoupon } = useCart();
  const { pushToast } = useSocket();
  const { isOnline } = usePwa();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [editingItem, setEditingItem] = useState<CartItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { data: publicCoupons = [] } = useQuery<Coupon[]>({
    queryKey: ['public-coupons'],
    queryFn: () => apiRequest<Coupon[]>('/coupons/public'),
    enabled: open,
  });

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setCouponError('Please sign in first to validate and apply promo coupons.');
      return;
    }
    setCouponError('');
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
      pushToast('Coupon Applied', 'Discount applied to your order summary.', 'success');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Unable to apply coupon');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleEditCustomization = async (item: CartItem) => {
    try {
      const slug = item.product_slug || item.product_id;
      const product = await apiRequest<Product>(`/products/${slug}`);
      setEditingProduct(product);
      setEditingItem(item);
    } catch {
      pushToast('Unavailable Offline', 'Product details could not be loaded for editing.', 'warning');
    }
  };

  const discount = appliedCoupon?.discount_amount ?? 0;
  const finalTotal = Math.max(0, cart.total_amount - discount);
  const freeDeliveryRemaining = Math.max(0, (cart.free_delivery_threshold || 49900) - cart.subtotal);

  return (
    <>
      <NativeDialog
        open={open}
        onClose={onClose}
        title={`Your Cart (${cart.item_count})`}
        subtitle={
          cart.items.length === 0
            ? 'Add freshly baked Indian pizzas to get started'
            : freeDeliveryRemaining > 0
              ? `Add ${formatINR(freeDeliveryRemaining)} more for free delivery`
              : 'Unlocked free doorstep delivery!'
        }
        maxWidth={560}
      >
        {cart.items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <ShoppingBag size={42} color="var(--color-text-muted)" style={{ marginInline: 'auto', marginBottom: '0.85rem' }} />
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.4rem' }}>Your pizza box is empty</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.92rem', marginBottom: '1.35rem' }}>
              Explore our Tandoori Paneer, Butter Chicken, and classic oven-baked favourites.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onClose();
                navigate('/menu');
              }}
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {!isOnline && (
              <div className="alert alert-info" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <WifiOff size={18} />
                <span>You are offline. Your cart is saved locally, but checkout requires an internet connection.</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '72px 1fr',
                    gap: '0.85rem',
                    padding: '0.85rem',
                    background: 'var(--color-white)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    style={{ inlineSize: 72, blockSize: 72, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', minInlineSize: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className={`diet-mark ${item.product_is_veg ? '' : 'non-veg'}`} />
                        <strong style={{ fontSize: '0.95rem' }}>{item.product_name}</strong>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.product_name}`}
                        onClick={() => void removeItem(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-text-muted)',
                          cursor: 'pointer',
                          padding: '0.2rem',
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', lineHeight: 1.4 }}>
                      {[
                        item.size?.name,
                        item.crust?.name,
                        item.cheese_burst ? 'Cheese Burst' : null,
                        item.extra_cheese ? 'Extra Cheese' : null,
                        ...(item.extra_toppings || []),
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Standard'}
                    </div>

                    {item.special_instructions && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-red-deep)' }}>
                        Note: {item.special_instructions}
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.35rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid var(--border-strong)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => void updateItem(item.id, { quantity: item.quantity - 1 })}
                            style={{ padding: '0.3rem 0.55rem', background: 'none', border: 'none', cursor: 'pointer' }}
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ minInlineSize: '1.6rem', textAlign: 'center', fontWeight: 700, fontSize: '0.88rem' }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => void updateItem(item.id, { quantity: item.quantity + 1 })}
                            style={{ padding: '0.3rem 0.55rem', background: 'none', border: 'none', cursor: 'pointer' }}
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        {user && (item.size || item.crust) && (
                          <button
                            type="button"
                            onClick={() => void handleEditCustomization(item)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-red)',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                        )}
                      </div>

                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem' }}>
                        {formatINR(item.line_total)}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupons */}
            <div style={{ padding: '0.9rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-md)' }}>
              {appliedCoupon ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Tag size={16} color="var(--color-green)" />
                    <div>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--color-green)' }}>
                        {appliedCoupon.coupon_code} applied
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        You save {formatINR(appliedCoupon.discount_amount)}
                      </div>
                    </div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={clearCoupon}>
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <form onSubmit={(e) => void handleApplyCoupon(e)} style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      aria-label="Promo coupon code"
                      placeholder="Enter coupon code (e.g. WELCOME50)"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError('');
                      }}
                      style={{ flex: 1, minBlockSize: '40px' }}
                    />
                    <button
                      type="submit"
                      className="btn btn-secondary btn-sm"
                      disabled={applyingCoupon || couponInput.trim().length < 2}
                    >
                      {applyingCoupon ? 'Applying…' : 'Apply'}
                    </button>
                  </form>
                  {couponError && <p className="field-error" style={{ marginTop: '0.4rem' }}>{couponError}</p>}
                  {publicCoupons.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.6rem' }}>
                      {publicCoupons.slice(0, 3).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCouponInput(c.code)}
                          style={{
                            border: '1px dashed var(--border-strong)',
                            background: 'var(--color-white)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.25rem 0.55rem',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            color: 'var(--color-red-deep)',
                          }}
                        >
                          {c.code}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Bill Breakdown */}
            <div
              style={{
                padding: '1rem',
                background: 'var(--color-white)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                fontSize: '0.9rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Item Subtotal</span>
                <span>{formatINR(cart.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Delivery Fee</span>
                <span>{cart.delivery_fee === 0 ? <strong style={{ color: 'var(--color-green)' }}>FREE</strong> : formatINR(cart.delivery_fee)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Taxes (5% GST)</span>
                <span>{formatINR(cart.tax_amount)}</span>
              </div>
              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-green)', fontWeight: 700 }}>
                  <span>Coupon Discount ({appliedCoupon?.coupon_code})</span>
                  <span>- {formatINR(discount)}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: '0.6rem',
                  marginTop: '0.25rem',
                  borderTop: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                }}
              >
                <span>To Pay</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!isOnline}
              onClick={() => {
                onClose();
                navigate(user ? '/checkout' : '/login?redirect=/checkout');
              }}
              style={{ inlineSize: '100%' }}
            >
              {user ? 'Proceed to Checkout' : 'Sign in to Checkout'}
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </NativeDialog>

      <ProductModal
        product={editingProduct}
        open={Boolean(editingItem && editingProduct)}
        onClose={() => {
          setEditingItem(null);
          setEditingProduct(null);
        }}
        editingCartItemId={editingItem?.id}
        initialSizeId={editingItem?.size?.id ?? null}
        initialCrustId={editingItem?.crust?.id ?? null}
        initialCheeseBurst={editingItem?.cheese_burst ?? false}
        initialExtraCheese={editingItem?.extra_cheese ?? false}
        initialToppings={editingItem?.extra_toppings ?? []}
        initialQuantity={editingItem?.quantity ?? 1}
        initialInstructions={editingItem?.special_instructions ?? ''}
      />
    </>
  );
}
