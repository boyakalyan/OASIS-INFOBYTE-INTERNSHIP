import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  MapPin,
  PackageCheck,
  Radio,
  Truck,
  XCircle,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../store/AuthContext';
import { useSocket } from '../store/SocketContext';
import type { Order, OrderStatus } from '../types';

const LIFECYCLE_STEPS: { status: OrderStatus; label: string; icon: ReactNode }[] = [
  { status: 'placed', label: 'Order Placed', icon: <Clock size={17} /> },
  { status: 'confirmed', label: 'Confirmed', icon: <CheckCircle2 size={17} /> },
  { status: 'preparing', label: 'Preparing', icon: <ChefHat size={17} /> },
  { status: 'baking', label: 'Baking', icon: <Flame size={17} /> },
  { status: 'ready', label: 'Ready for Pickup', icon: <PackageCheck size={17} /> },
  { status: 'out_for_delivery', label: 'Out for Delivery', icon: <Truck size={17} /> },
  { status: 'delivered', label: 'Delivered', icon: <CheckCircle2 size={17} /> },
];

export function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { connectionState, pushToast } = useSocket();
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState(false);

  const { data: order, isLoading, isError } = useQuery<Order>({
    queryKey: ['order', id],
    queryFn: () => apiRequest<Order>(`/orders/${id}`),
    enabled: Boolean(user && id),
    // Fallback polling when Socket.IO is reconnecting or disconnected
    refetchInterval: connectionState === 'connected' ? false : 8000,
  });

  if (!user) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', textAlign: 'center' }}>
        <h1>Sign in to track your order</h1>
        <Link to={`/login?redirect=/orders/${id}`} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Sign In
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
        Connecting to live order status…
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}>
        <h1>Order not found</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.5rem 1.25rem' }}>
          You may not have access to this order or it does not exist.
        </p>
        <Link to="/orders" className="btn btn-primary">Back to My Orders</Link>
      </div>
    );
  }

  const isTerminated = order.status === 'cancelled' || order.status === 'rejected';
  const currentStepIdx = LIFECYCLE_STEPS.findIndex((s) => s.status === order.status);
  const canCancel = ['placed', 'confirmed'].includes(order.status);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await apiRequest(`/orders/${order.id}/cancel`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['order', id] });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      pushToast('Order Cancelled', `Order #${order.order_number} has been cancelled.`, 'info');
    } catch (err) {
      pushToast('Cannot Cancel', err instanceof Error ? err.message : 'Unable to cancel order', 'warning');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '2rem 3.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <Link to="/orders" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> All Orders
        </Link>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.35rem 0.75rem',
            borderRadius: 'var(--radius-pill)',
            background: connectionState === 'connected' ? 'var(--color-green-tint)' : 'var(--color-saffron-tint)',
            fontSize: '0.8rem',
            fontWeight: 700,
          }}
        >
          <Radio size={14} color={connectionState === 'connected' ? 'var(--color-green)' : '#8A5E00'} />
          <span>
            {connectionState === 'connected'
              ? 'Live Kitchen Socket Connected'
              : 'Reconnecting (Auto Polling Fallback Active)'}
          </span>
        </div>
      </div>

      <div className="surface-card" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="badge badge-saffron">Order #{order.order_number}</span>
            <h1 style={{ fontSize: 'clamp(1.5rem, 1.2rem + 1vw, 2rem)', marginTop: '0.45rem', textTransform: 'capitalize' }}>
              {order.status.replace(/_/g, ' ')}
            </h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              Placed on {new Date(order.created_at).toLocaleString('en-IN')} · Est. prep/delivery ~{order.estimated_delivery_time} mins (demo ETA)
            </p>
          </div>

          {canCancel && (
            <button type="button" className="btn btn-outline btn-sm" disabled={cancelling} onClick={() => void handleCancel()}>
              {cancelling ? 'Cancelling…' : 'Cancel Order'}
            </button>
          )}
        </div>

        {isTerminated ? (
          <div className="alert alert-error" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <XCircle size={20} />
            <div>
              <strong style={{ textTransform: 'capitalize' }}>Order {order.status}</strong>
              {order.rejection_reason && <div>Reason: {order.rejection_reason}</div>}
            </div>
          </div>
        ) : (
          <ol
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
              gap: '0.65rem',
            }}
          >
            {LIFECYCLE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const current = idx === currentStepIdx;
              const historyEntry = order.status_history?.find((h) => h.status === step.status);

              return (
                <li
                  key={step.status}
                  style={{
                    padding: '0.85rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${current ? 'var(--color-red)' : reached ? 'var(--color-green)' : 'var(--border-subtle)'}`,
                    background: current ? 'var(--color-red-tint)' : reached ? 'var(--color-green-tint)' : 'var(--color-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <div style={{ color: current ? 'var(--color-red)' : reached ? 'var(--color-green)' : 'var(--color-text-muted)' }}>
                    {step.icon}
                  </div>
                  <strong style={{ fontSize: '0.84rem' }}>{step.label}</strong>
                  <span style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                    {historyEntry ? new Date(historyEntry.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Pending'}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.5rem' }}>
        {/* Order Items */}
        <section className="surface-card" style={{ padding: '1.35rem' }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Items Ordered</h2>
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {order.items?.map((item) => (
              <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '56px 1fr auto', gap: '0.75rem', alignItems: 'center' }}>
                <img
                  src={item.product_image}
                  alt={item.product_name}
                  style={{ inlineSize: 56, blockSize: 56, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                />
                <div>
                  <strong>{item.quantity} × {item.product_name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {[item.size_name, item.crust_name, item.cheese_burst ? 'Cheese Burst' : null, item.extra_cheese ? 'Extra Cheese' : null, ...(item.extra_toppings || [])].filter(Boolean).join(' · ') || 'Standard'}
                  </div>
                </div>
                <strong>{formatINR(item.total_price)}</strong>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)', display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Delivery Fee</span>
              <span>{order.delivery_fee === 0 ? 'FREE' : formatINR(order.delivery_fee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>GST (5%)</span>
              <span>{formatINR(order.tax_amount)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-green)', fontWeight: 700 }}>
                <span>Discount ({order.coupon_code})</span>
                <span>- {formatINR(order.discount_amount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.08rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-subtle)' }}>
              <span>Total Paid / Payable ({order.payment_method.toUpperCase()})</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </section>

        {/* Delivery & Status History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="surface-card" style={{ padding: '1.35rem' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={17} color="var(--color-red)" /> Delivery Address
            </h2>
            <p style={{ fontWeight: 700 }}>{order.delivery_address?.full_name} · {order.delivery_address?.phone}</p>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
              {order.delivery_address?.flat_no}, {order.delivery_address?.street}, {order.delivery_address?.area},{' '}
              {order.delivery_address?.city}, {order.delivery_address?.state} - {order.delivery_address?.pincode}
            </p>
            {order.special_instructions && (
              <p style={{ fontSize: '0.84rem', color: 'var(--color-red-deep)', marginTop: '0.45rem' }}>
                Order Note: {order.special_instructions}
              </p>
            )}
          </section>

          <section className="surface-card" style={{ padding: '1.35rem' }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Live Event Timeline</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.65rem' }}>
              {order.status_history?.map((h) => (
                <li key={h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.88rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                  <div>
                    <strong style={{ textTransform: 'capitalize' }}>{h.status.replace(/_/g, ' ')}</strong>
                    {h.note && <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{h.note}</div>}
                  </div>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                    {new Date(h.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
