import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock, Package } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../store/AuthContext';
import type { Order } from '../types';

const STATUS_BADGE: Record<string, string> = {
  placed: 'badge-saffron',
  confirmed: 'badge-saffron',
  preparing: 'badge-saffron',
  baking: 'badge-red',
  ready: 'badge-green',
  out_for_delivery: 'badge-green',
  delivered: 'badge-green',
  cancelled: 'badge-neutral',
  rejected: 'badge-red',
};

export function OrdersPage() {
  const { user } = useAuth();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => apiRequest<Order[]>('/orders'),
    enabled: Boolean(user),
    refetchInterval: 15000,
  });

  if (!user) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', textAlign: 'center' }}>
        <h1>Sign in to view your orders</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.5rem 1.25rem' }}>
          Track your live kitchen preparation and inspect past orders.
        </p>
        <Link to="/login?redirect=/orders" className="btn btn-primary">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBlock: '2.25rem 3.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.2vw, 2.3rem)' }}>My Orders</h1>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            Real-time order tracking and complete order history
          </p>
        </div>
        <Link to="/menu" className="btn btn-primary btn-sm">Order More Pizzas</Link>
      </div>

      {isLoading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Loading your orders…</p>
      ) : orders.length === 0 ? (
        <div className="surface-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <Package size={42} color="var(--color-text-muted)" style={{ marginInline: 'auto', marginBottom: '0.75rem' }} />
          <h2 style={{ fontSize: '1.2rem' }}>No orders placed yet</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.4rem 1.25rem' }}>
            Place your first demo order and watch the live kitchen status updates roll in.
          </p>
          <Link to="/menu" className="btn btn-primary">Browse Menu</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {orders.map((order) => (
            <article
              key={order.id}
              className="surface-card"
              style={{
                padding: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
                    #{order.order_number}
                  </strong>
                  <span className={`badge ${STATUS_BADGE[order.status] || 'badge-neutral'}`} style={{ textTransform: 'capitalize' }}>
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Clock size={14} /> {new Date(order.created_at).toLocaleString('en-IN')}
                  </span>
                  <span>{order.item_count ?? 1} item(s)</span>
                  <span>Payment: {order.payment_method.toUpperCase()}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                  {formatINR(order.total_amount)}
                </strong>
                <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm">
                  Track Order <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
