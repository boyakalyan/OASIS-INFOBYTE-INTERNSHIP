import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Plus,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../store/AuthContext';
import { useCart } from '../store/CartContext';
import { useSocket } from '../store/SocketContext';
import type { Address, Order } from '../types';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, appliedCoupon, refreshCart, clearCoupon } = useCart();
  const { pushToast } = useSocket();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi' | 'card'>('cod');
  const [demoUpiApp, setDemoUpiApp] = useState('Demo GPay');
  const [demoCardNetwork, setDemoCardNetwork] = useState('Demo Visa •••• 4242');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Quick inline address creation
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    full_name: user?.name || '',
    phone: user?.phone || '',
    flat_no: '',
    street: '',
    area: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    landmark: '',
  });

  // Stable idempotency key per checkout attempt to prevent duplicate order submissions
  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return `zp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const { data: addresses = [], isLoading: loadingAddresses } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: () => apiRequest<Address[]>('/addresses'),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => Boolean(a.is_default)) || addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  if (!user) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', textAlign: 'center' }}>
        <h1>Sign in to complete checkout</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.5rem 1.25rem' }}>
          Your cart items are preserved and will merge automatically when you sign in.
        </p>
        <Link to="/login?redirect=/checkout" className="btn btn-primary">Sign In to Checkout</Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', textAlign: 'center' }}>
        <h1>Your cart is empty</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.5rem 1.25rem' }}>
          Add some hot Indian-crafted pizzas before heading to checkout.
        </p>
        <Link to="/menu" className="btn btn-primary">Explore Menu</Link>
      </div>
    );
  }

  const discount = appliedCoupon?.discount_amount ?? 0;
  const finalTotal = Math.max(0, cart.total_amount - discount);
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || null;

  const handleSaveInlineAddress = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await apiRequest<Address>('/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddr, is_default: addresses.length === 0 }),
      });
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setSelectedAddressId(created.id);
      setShowNewAddress(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      setStep(2);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const demoRef =
        paymentMethod === 'upi' ? demoUpiApp : paymentMethod === 'card' ? demoCardNetwork : undefined;
      const order = await apiRequest<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          address_id: selectedAddressId,
          payment_method: paymentMethod,
          special_instructions: specialInstructions.trim() || null,
          coupon_code: appliedCoupon?.coupon_code || null,
          idempotency_key: idempotencyKey,
          demo_payment_ref: demoRef,
        }),
      });
      clearCoupon();
      await refreshCart();
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      pushToast('Order Placed!', `Order #${order.order_number} sent to the kitchen.`, 'success');
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: 'Customer Details' },
    { num: 2, label: 'Delivery Address' },
    { num: 3, label: 'Order Summary' },
    { num: 4, label: 'Demo Payment' },
  ] as const;

  return (
    <div className="container" style={{ paddingBlock: '2rem 3.5rem' }}>
      <h1 style={{ fontSize: 'clamp(1.65rem, 1.3rem + 1.2vw, 2.25rem)', marginBottom: '1.25rem' }}>
        Checkout
      </h1>

      {/* Progress Stepper */}
      <nav aria-label="Checkout progress" style={{ marginBottom: '1.75rem' }}>
        <ol
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '0.65rem',
          }}
        >
          {steps.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <li
                key={s.num}
                aria-current={active ? 'step' : undefined}
                style={{
                  padding: '0.7rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1.5px solid ${active ? 'var(--color-red)' : done ? 'var(--color-green)' : 'var(--border-subtle)'}`,
                  background: active ? 'var(--color-red-tint)' : done ? 'var(--color-green-tint)' : 'var(--color-white)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontFamily: 'var(--font-ui)',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                }}
              >
                <span
                  style={{
                    inlineSize: 22,
                    blockSize: 22,
                    borderRadius: '999px',
                    background: active ? 'var(--color-red)' : done ? 'var(--color-green)' : 'var(--color-surface)',
                    color: active || done ? '#FFFFFF' : 'var(--color-text)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '0.75rem',
                    flexShrink: 0,
                  }}
                >
                  {done ? '✓' : s.num}
                </span>
                <span>{s.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {error && <div role="alert" className="alert alert-error" style={{ marginBottom: '1.25rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Main Step Card */}
        <section className="surface-card" style={{ padding: '1.5rem' }}>
          {step === 1 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStep(2);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <h2 style={{ fontSize: '1.25rem' }}>Step 1: Customer Details</h2>
              <div className="form-field">
                <label htmlFor="chk-name">Customer Name</label>
                <input
                  id="chk-name"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="chk-phone">Contact Mobile Number (10 digits)</label>
                <input
                  id="chk-phone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[6-9]\d{9}"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                />
              </div>
              <div className="form-field">
                <label htmlFor="chk-email">Account Email</label>
                <input id="chk-email" type="email" value={user.email} disabled style={{ background: 'var(--color-surface)' }} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end' }}>
                Continue to Address <ArrowRight size={16} />
              </button>
            </form>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.25rem' }}>Step 2: Select Delivery Address</h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNewAddress((v) => !v)}>
                  <Plus size={14} /> {showNewAddress ? 'Cancel New' : 'Add New Address'}
                </button>
              </div>

              {showNewAddress && (
                <form
                  onSubmit={(e) => void handleSaveInlineAddress(e)}
                  style={{ padding: '1rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-sm)', display: 'grid', gap: '0.75rem' }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
                    <div className="form-field">
                      <label htmlFor="na-name">Full Name</label>
                      <input id="na-name" required value={newAddr.full_name} onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="na-phone">Mobile</label>
                      <input id="na-phone" required pattern="[6-9]\d{9}" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem' }}>
                    <div className="form-field">
                      <label htmlFor="na-flat">Flat / House No.</label>
                      <input id="na-flat" required value={newAddr.flat_no} onChange={(e) => setNewAddr({ ...newAddr, flat_no: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="na-street">Street</label>
                      <input id="na-street" required value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
                    <div className="form-field">
                      <label htmlFor="na-area">Area</label>
                      <input id="na-area" required value={newAddr.area} onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="na-city">City</label>
                      <input id="na-city" required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="na-pin">Pincode</label>
                      <input id="na-pin" required pattern="\d{6}" maxLength={6} value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>Save & Use Address</button>
                </form>
              )}

              {loadingAddresses ? (
                <p style={{ color: 'var(--color-text-muted)' }}>Loading saved addresses…</p>
              ) : addresses.length === 0 ? (
                <div className="alert alert-info">Please add a delivery address above to continue.</div>
              ) : (
                <div style={{ display: 'grid', gap: '0.65rem' }}>
                  {addresses.map((addr) => {
                    const selected = selectedAddressId === addr.id;
                    return (
                      <label
                        key={addr.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.75rem',
                          padding: '0.9rem',
                          borderRadius: 'var(--radius-sm)',
                          border: `1.5px solid ${selected ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                          background: selected ? 'var(--color-red-tint)' : 'var(--color-white)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="delivery_address"
                          checked={selected}
                          onChange={() => setSelectedAddressId(addr.id)}
                          style={{ marginTop: 4 }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span className="badge badge-neutral">{addr.label}</span>
                            <strong>{addr.full_name} · {addr.phone}</strong>
                          </div>
                          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                            {addr.flat_no}, {addr.street}, {addr.area}, {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button type="button" className="btn btn-primary" disabled={!selectedAddressId} onClick={() => setStep(3)}>
                  Review Order <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Step 3: Order Summary</h2>
              {selectedAddress && (
                <div style={{ padding: '0.85rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <MapPin size={15} color="var(--color-red)" /> Delivering to {selectedAddress.label} ({selectedAddress.pincode})
                  </div>
                  <p style={{ color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                    {selectedAddress.full_name}, {selectedAddress.flat_no}, {selectedAddress.street}, {selectedAddress.area}, {selectedAddress.city}
                  </p>
                </div>
              )}

              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {cart.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div>
                      <strong>{item.quantity} × {item.product_name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {[item.size?.name, item.crust?.name, item.cheese_burst ? 'Cheese Burst' : null, item.extra_cheese ? 'Extra Cheese' : null, ...item.extra_toppings].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <strong style={{ whiteSpace: 'nowrap' }}>{formatINR(item.line_total)}</strong>
                  </div>
                ))}
              </div>

              <div className="form-field">
                <label htmlFor="chk-notes">Order Delivery / Kitchen Note (optional)</label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  maxLength={300}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Extra chilli flakes & oregano sachets, call on arrival..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setStep(4)}>
                  Select Payment <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Step 4: Demo Payment Selection</h2>

              <div className="alert alert-info" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong>Internship Demo Mode:</strong> No real payment gateway or bank transaction is connected. Do not enter real card or UPI credentials.
                </span>
              </div>

              <div style={{ display: 'grid', gap: '0.65rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${paymentMethod === 'cod' ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: paymentMethod === 'cod' ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                  }}
                >
                  <input type="radio" name="payment_method" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  <Banknote size={20} color="var(--color-green)" />
                  <div>
                    <div style={{ fontWeight: 700 }}>Cash on Delivery (COD)</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Pay at your doorstep when your order arrives</div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                    padding: '0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${paymentMethod === 'upi' ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: paymentMethod === 'upi' ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <input type="radio" name="payment_method" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} />
                    <Smartphone size={20} color="var(--color-red)" />
                    <div>
                      <div style={{ fontWeight: 700 }}>Demo UPI Selection</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Select a simulated UPI app (no real debit)</div>
                    </div>
                  </div>
                  {paymentMethod === 'upi' && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', paddingLeft: '1.75rem' }}>
                      {['Demo GPay', 'Demo PhonePe', 'Demo Paytm'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          className={`btn btn-sm ${demoUpiApp === app ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setDemoUpiApp(app)}
                        >
                          {app}
                        </button>
                      ))}
                    </div>
                  )}
                </label>

                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                    padding: '0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${paymentMethod === 'card' ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: paymentMethod === 'card' ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <input type="radio" name="payment_method" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                    <CreditCard size={20} color="#B88200" />
                    <div>
                      <div style={{ fontWeight: 700 }}>Demo Card Selection</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Choose a preset test card token (zero real card input)</div>
                    </div>
                  </div>
                  {paymentMethod === 'card' && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', paddingLeft: '1.75rem' }}>
                      {['Demo Visa •••• 4242', 'Demo RuPay •••• 8810'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`btn btn-sm ${demoCardNetwork === c ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setDemoCardNetwork(c)}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={() => void handlePlaceOrder()}
                >
                  <CheckCircle2 size={17} />
                  {submitting ? 'Placing Order…' : `Place Demo Order · ${formatINR(finalTotal)}`}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Sticky Bill Summary */}
        <aside className="surface-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.25rem' }}>Bill Details</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Items ({cart.item_count})</span>
            <span>{formatINR(cart.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Delivery Fee</span>
            <span>{cart.delivery_fee === 0 ? <strong style={{ color: 'var(--color-green)' }}>FREE</strong> : formatINR(cart.delivery_fee)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Taxes (5% GST)</span>
            <span>{formatINR(cart.tax_amount)}</span>
          </div>
          {discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', color: 'var(--color-green)', fontWeight: 700 }}>
              <span>Coupon ({appliedCoupon?.coupon_code})</span>
              <span>- {formatINR(discount)}</span>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: '0.7rem',
              borderTop: '1px solid var(--border-subtle)',
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '1.15rem',
            }}
          >
            <span>Server Total</span>
            <span>{formatINR(finalTotal)}</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            Final pricing is computed and verified on the server during order creation.
          </p>
        </aside>
      </div>
    </div>
  );
}
