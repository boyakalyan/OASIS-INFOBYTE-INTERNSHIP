import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Eye,
  LayoutDashboard,
  Package,
  Pizza,
  Plus,
  Radio,
  Search,
  Shield,
  Tag,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../store/AuthContext';
import { useSocket } from '../store/SocketContext';
import type { Category, Coupon, Order, OrderStatus } from '../types';
import { NativeDialog } from '../components/ui/NativeDialog';

type AdminTab = 'dashboard' | 'orders' | 'products' | 'coupons' | 'customers';

interface AdminDashboardData {
  stats: {
    total_orders: number;
    active_orders: number;
    completed_orders: number;
    pending_orders: number;
    total_revenue: number;
    gross_order_value: number;
    today_revenue: number;
    total_products: number;
    available_products: number;
    total_customers: number;
  };
  recentOrders: Order[];
}

interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string;
  category_name: string;
  is_veg: number;
  base_price: number;
  image_url: string;
  is_available: number;
  is_featured: number;
  is_bestseller: number;
}

interface AdminCustomerRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  is_active: number;
  created_at: string;
  order_count: number;
  total_spent: number;
}

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  placed: { next: 'confirmed', label: 'Accept & Confirm' },
  confirmed: { next: 'preparing', label: 'Start Preparing' },
  preparing: { next: 'baking', label: 'Move to Oven (Baking)' },
  baking: { next: 'ready', label: 'Mark Ready for Pickup' },
  ready: { next: 'out_for_delivery', label: 'Dispatch for Delivery' },
  out_for_delivery: { next: 'delivered', label: 'Mark Delivered' },
};

export function AdminPage() {
  const { user, login } = useAuth();
  const { connectionState, pushToast } = useSocket();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Order filters & modals
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [rejectOrderId, setRejectOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductRow | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    slug: '',
    description: '',
    category_id: '',
    is_veg: true,
    base_price_rupees: '299',
    image_url: '/images/products/paneer-tikka.jpg',
    is_featured: false,
    is_bestseller: false,
  });

  // Coupon modal
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'flat' as 'flat' | 'percent',
    discount_value: '50',
    min_order_rupees: '249',
    max_discount_rupees: '',
    usage_limit: '',
  });

  // Customer history modal
  const [inspectCustomer, setInspectCustomer] = useState<AdminCustomerRow | null>(null);

  const isAdmin = user?.role === 'admin';

  const { data: dashboard } = useQuery<AdminDashboardData>({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiRequest<AdminDashboardData>('/admin/dashboard'),
    enabled: isAdmin,
  });

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['admin-orders', orderStatusFilter, orderSearch],
    queryFn: () => {
      const p = new URLSearchParams();
      if (orderStatusFilter !== 'all') p.set('status', orderStatusFilter);
      if (orderSearch.trim()) p.set('search', orderSearch.trim());
      return apiRequest<Order[]>(`/admin/orders?${p.toString()}`);
    },
    enabled: isAdmin && (tab === 'orders' || tab === 'dashboard'),
  });

  const { data: selectedOrder } = useQuery<Order>({
    queryKey: ['admin-order-detail', selectedOrderId],
    queryFn: () => apiRequest<Order>(`/admin/orders/${selectedOrderId}`),
    enabled: isAdmin && Boolean(selectedOrderId),
  });

  const { data: adminProducts = [] } = useQuery<AdminProductRow[]>({
    queryKey: ['admin-products'],
    queryFn: () => apiRequest<AdminProductRow[]>('/admin/products'),
    enabled: isAdmin && tab === 'products',
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest<Category[]>('/categories'),
    enabled: isAdmin,
  });

  const { data: coupons = [] } = useQuery<Coupon[]>({
    queryKey: ['admin-coupons'],
    queryFn: () => apiRequest<Coupon[]>('/admin/coupons'),
    enabled: isAdmin && tab === 'coupons',
  });

  const { data: customers = [] } = useQuery<AdminCustomerRow[]>({
    queryKey: ['admin-customers'],
    queryFn: () => apiRequest<AdminCustomerRow[]>('/admin/customers'),
    enabled: isAdmin && tab === 'customers',
  });

  const { data: customerOrders = [] } = useQuery<Order[]>({
    queryKey: ['admin-customer-orders', inspectCustomer?.id],
    queryFn: () => apiRequest<Order[]>(`/admin/customers/${inspectCustomer?.id}/orders`),
    enabled: isAdmin && Boolean(inspectCustomer?.id),
  });

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await login(adminEmail, adminPassword, true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin authentication failed');
    } finally {
      setLoggingIn(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="container" style={{ paddingBlock: '3rem 4rem' }}>
        <div className="surface-card" style={{ maxInlineSize: 460, marginInline: 'auto', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.5rem' }}>
            <Shield size={20} color="var(--color-red)" />
            <span className="badge badge-red">Protected Admin Route</span>
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.35rem' }}>Kitchen & Admin Console</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Sign in with an administrator account. All admin endpoints enforce server-side RBAC.
          </p>

          {user && user.role !== 'admin' && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              You are signed in as a customer ({user.email}). Administrator credentials are required.
            </div>
          )}
          {loginError && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{loginError}</div>}

          <form onSubmit={(e) => void handleAdminLogin(e)} style={{ display: 'grid', gap: '0.95rem' }}>
            <div className="form-field">
              <label htmlFor="adm-email">Admin Email</label>
              <input
                id="adm-email"
                type="email"
                autoComplete="username"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@zaappizza.com"
              />
            </div>
            <div className="form-field">
              <label htmlFor="adm-pass">Admin Password</label>
              <input
                id="adm-pass"
                type="password"
                autoComplete="current-password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter administrator password"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loggingIn}>
              {loggingIn ? 'Verifying…' : 'Enter Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const updateOrderStatus = async (orderId: string, status: OrderStatus, note?: string) => {
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-order-detail', orderId] });
      pushToast('Order Updated', `Status moved to ${status.replace(/_/g, ' ')}.`, 'success');
    } catch (err) {
      pushToast('Action Failed', err instanceof Error ? err.message : 'Unable to update order', 'warning');
    }
  };

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectOrderId) return;
    await updateOrderStatus(rejectOrderId, 'rejected', rejectReason);
    setRejectOrderId(null);
    setRejectReason('');
  };

  const handleToggleProductAvail = async (p: AdminProductRow) => {
    await apiRequest(`/admin/products/${p.id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ is_available: p.is_available !== 1 }),
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    pushToast('Availability Updated', `${p.name} marked ${p.is_available === 1 ? 'unavailable' : 'available'}.`, 'info');
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdForm({
      name: '',
      slug: '',
      description: '',
      category_id: categories[0]?.id || '',
      is_veg: true,
      base_price_rupees: '299',
      image_url: '/images/products/paneer-tikka.jpg',
      is_featured: false,
      is_bestseller: false,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: AdminProductRow) => {
    setEditingProduct(p);
    setProdForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      category_id: p.category_id,
      is_veg: p.is_veg === 1,
      base_price_rupees: String(Math.round(p.base_price / 100)),
      image_url: p.image_url,
      is_featured: p.is_featured === 1,
      is_bestseller: p.is_bestseller === 1,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: prodForm.name,
      slug: prodForm.slug || prodForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: prodForm.description,
      category_id: prodForm.category_id,
      is_veg: prodForm.is_veg,
      base_price: Math.round(Number(prodForm.base_price_rupees) * 100),
      image_url: prodForm.image_url,
      is_featured: prodForm.is_featured,
      is_bestseller: prodForm.is_bestseller,
    };
    if (editingProduct) {
      await apiRequest(`/admin/products/${editingProduct.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      pushToast('Product Updated', `${payload.name} updated.`, 'success');
    } else {
      await apiRequest('/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      pushToast('Product Created', `${payload.name} added to menu.`, 'success');
    }
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    setProductModalOpen(false);
  };

  const handleDeleteProduct = async (p: AdminProductRow) => {
    await apiRequest(`/admin/products/${p.id}`, { method: 'DELETE' });
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    pushToast('Product Updated', `${p.name} removed or archived.`, 'info');
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const discountValue =
      couponForm.discount_type === 'flat'
        ? Math.round(Number(couponForm.discount_value) * 100)
        : Math.round(Number(couponForm.discount_value));
    await apiRequest('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: couponForm.code.toUpperCase(),
        description: couponForm.description,
        discount_type: couponForm.discount_type,
        discount_value: discountValue,
        min_order_value: Math.round(Number(couponForm.min_order_rupees || 0) * 100),
        max_discount: couponForm.max_discount_rupees ? Math.round(Number(couponForm.max_discount_rupees) * 100) : null,
        usage_limit: couponForm.usage_limit ? Number(couponForm.usage_limit) : null,
      }),
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    setCouponModalOpen(false);
    setCouponForm({
      code: '',
      description: '',
      discount_type: 'flat',
      discount_value: '50',
      min_order_rupees: '249',
      max_discount_rupees: '',
      usage_limit: '',
    });
    pushToast('Coupon Created', 'New coupon is now live.', 'success');
  };

  const handleToggleCoupon = async (c: Coupon) => {
    await apiRequest(`/admin/coupons/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !(c.is_active === 1 || c.is_active === true) }),
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
  };

  const handleToggleCustomer = async (c: AdminCustomerRow) => {
    await apiRequest(`/admin/customers/${c.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: c.is_active !== 1 }),
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
  };

  return (
    <div className="container" style={{ paddingBlock: '2rem 4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <span className="badge badge-red">ZAAP Kitchen Operations</span>
          <h1 style={{ fontSize: 'clamp(1.65rem, 1.3rem + 1.2vw, 2.25rem)', marginTop: '0.4rem' }}>
            Admin Dashboard
          </h1>
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.4rem 0.85rem',
            borderRadius: 'var(--radius-pill)',
            background: connectionState === 'connected' ? 'var(--color-green-tint)' : 'var(--color-saffron-tint)',
            fontSize: '0.82rem',
            fontWeight: 700,
          }}
        >
          <Radio size={14} color={connectionState === 'connected' ? 'var(--color-green)' : '#8A5E00'} />
          <span>{connectionState === 'connected' ? 'Live Admin Stream Active' : 'Connecting Live Stream…'}</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
        {[
          { id: 'dashboard', label: 'Overview', icon: <LayoutDashboard size={16} /> },
          { id: 'orders', label: 'Orders', icon: <Package size={16} /> },
          { id: 'products', label: 'Menu & Availability', icon: <Pizza size={16} /> },
          { id: 'coupons', label: 'Coupons', icon: <Tag size={16} /> },
          { id: 'customers', label: 'Customers', icon: <Users size={16} /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn btn-sm ${tab === item.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab(item.id as AdminTab)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: DASHBOARD */}
      {tab === 'dashboard' && dashboard && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Total Orders', value: dashboard.stats.total_orders, sub: `${dashboard.stats.active_orders} active now` },
              { label: 'Pending Acceptance', value: dashboard.stats.pending_orders, sub: 'Awaiting kitchen confirm' },
              { label: 'Delivered Orders', value: dashboard.stats.completed_orders, sub: `${dashboard.stats.total_customers} customers` },
              { label: 'Gross Order Value', value: formatINR(dashboard.stats.gross_order_value), sub: `Delivered: ${formatINR(dashboard.stats.total_revenue)}` },
              { label: 'Menu Availability', value: `${dashboard.stats.available_products}/${dashboard.stats.total_products}`, sub: 'Items currently live' },
            ].map((kpi) => (
              <div key={kpi.label} className="surface-card" style={{ padding: '1.2rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>{kpi.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.65rem', marginTop: '0.25rem' }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>{kpi.sub}</div>
              </div>
            ))}
          </div>

          <section className="surface-card" style={{ padding: '1.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.15rem' }}>Recent Incoming Orders</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTab('orders')}>
                Manage All Orders
              </button>
            </div>
            {dashboard.recentOrders.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)' }}>No orders received yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.7rem' }}>
                {dashboard.recentOrders.map((o) => (
                  <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.75rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <strong>#{o.order_number}</strong> · {o.customer_name}
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {new Date(o.created_at).toLocaleString('en-IN')} · {formatINR(o.total_amount)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="badge badge-saffron" style={{ textTransform: 'capitalize' }}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                      {NEXT_STATUS[o.status] && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void updateOrderStatus(o.id, NEXT_STATUS[o.status]!.next)}
                        >
                          {NEXT_STATUS[o.status]!.label}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="surface-card" style={{ padding: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={15} color="var(--color-text-muted)" style={{ position: 'absolute', insetInlineStart: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                aria-label="Search orders by order number or customer"
                placeholder="Search #ZP... or customer name/email"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                style={{ inlineSize: '100%', paddingInlineStart: '2.2rem' }}
              />
            </div>
            <select aria-label="Filter by order status" value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="placed">Placed (New)</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="baking">Baking</option>
              <option value="ready">Ready for Pickup</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {orders.map((o) => {
              const next = NEXT_STATUS[o.status];
              return (
                <article key={o.id} className="surface-card" style={{ padding: '1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.02rem' }}>#{o.order_number}</strong>
                      <span className="badge badge-saffron" style={{ textTransform: 'capitalize' }}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                      <span className="badge badge-neutral">{o.payment_method.toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                      {o.customer_name} ({o.customer_email}) · {o.item_count ?? 1} item(s) · <strong>{formatINR(o.total_amount)}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrderId(o.id)}>
                      <Eye size={14} /> Details
                    </button>
                    {next && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void updateOrderStatus(o.id, next.next)}>
                        <CheckCircle2 size={14} /> {next.label}
                      </button>
                    )}
                    {(o.status === 'placed' || o.status === 'confirmed') && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setRejectOrderId(o.id);
                          setRejectReason('');
                        }}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Menu Catalog ({adminProducts.length})</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProduct}>
              <Plus size={15} /> Add Product
            </button>
          </div>

          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {adminProducts.map((p) => (
              <div key={p.id} className="surface-card" style={{ padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <img src={p.image_url} alt={p.name} style={{ inlineSize: 56, blockSize: 44, objectFit: 'cover', borderRadius: '6px' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span className={`diet-mark ${p.is_veg === 1 ? '' : 'non-veg'}`} />
                      <strong>{p.name}</strong>
                      <span className="badge badge-neutral">{p.category_name}</span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                      Base: {formatINR(p.base_price)} · {p.is_available === 1 ? 'In Stock' : 'Marked Unavailable'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${p.is_available === 1 ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => void handleToggleProductAvail(p)}
                  >
                    {p.is_available === 1 ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditProduct(p)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" aria-label={`Delete ${p.name}`} onClick={() => void handleDeleteProduct(p)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: COUPONS */}
      {tab === 'coupons' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.25rem' }}>Coupons ({coupons.length})</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setCouponModalOpen(true)}>
              <Plus size={15} /> New Coupon
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '1rem' }}>
            {coupons.map((c) => {
              const active = c.is_active === 1 || c.is_active === true;
              return (
                <div key={c.id} className="surface-card" style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <code style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-red)' }}>{c.code}</code>
                    <span className={`badge ${active ? 'badge-green' : 'badge-neutral'}`}>
                      {active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>{c.description}</p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    Min order: {formatINR(c.min_order_value)} · Used: {c.used_count ?? 0}
                    {c.usage_limit ? ` / ${c.usage_limit}` : ''}
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleToggleCoupon(c)}>
                    {active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {tab === 'customers' && (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.25rem' }}>Registered Customers ({customers.length})</h2>
          {customers.map((c) => (
            <div key={c.id} className="surface-card" style={{ padding: '1rem 1.15rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <strong>{c.name}</strong>
                  <span className={`badge ${c.is_active === 1 ? 'badge-green' : 'badge-red'}`}>
                    {c.is_active === 1 ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  {c.email} · {c.phone || 'No phone'} · {c.order_count} order(s) · Total {formatINR(c.total_spent)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInspectCustomer(c)}>
                  Order History
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleToggleCustomer(c)}>
                  {c.is_active === 1 ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Detail Dialog */}
      <NativeDialog
        open={Boolean(selectedOrderId)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Order #${selectedOrder.order_number}` : 'Order Details'}
        maxWidth={600}
      >
        {selectedOrder && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_email})
              <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                Deliver to: {selectedOrder.delivery_address?.flat_no}, {selectedOrder.delivery_address?.street},{' '}
                {selectedOrder.delivery_address?.area}, {selectedOrder.delivery_address?.city} - {selectedOrder.delivery_address?.pincode}
              </div>
            </div>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {selectedOrder.items?.map((i) => (
                <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span>
                    {i.quantity} × {i.product_name} ({[i.size_name, i.crust_name, i.cheese_burst ? 'Cheese Burst' : null].filter(Boolean).join(', ') || 'Standard'})
                  </span>
                  <strong>{formatINR(i.total_price)}</strong>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem' }}>
              <span>Total ({selectedOrder.payment_method.toUpperCase()})</span>
              <span>{formatINR(selectedOrder.total_amount)}</span>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* Reject Reason Dialog */}
      <NativeDialog
        open={Boolean(rejectOrderId)}
        onClose={() => setRejectOrderId(null)}
        title="Reject Order"
        subtitle="Provide a clear reason visible to the customer"
        maxWidth={440}
      >
        <form onSubmit={(e) => void handleRejectSubmit(e)} style={{ display: 'grid', gap: '0.9rem' }}>
          <div className="form-field">
            <label htmlFor="reject-reason">Rejection Reason</label>
            <textarea
              id="reject-reason"
              required
              minLength={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Kitchen closed for maintenance / key ingredient out of stock"
            />
          </div>
          <button type="submit" className="btn btn-primary">Confirm Rejection</button>
        </form>
      </NativeDialog>

      {/* Create/Edit Product Dialog */}
      <NativeDialog
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Create Menu Product'}
        maxWidth={560}
      >
        <form onSubmit={(e) => void handleSaveProduct(e)} style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="ap-name">Product Name</label>
              <input id="ap-name" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="ap-cat">Category</label>
              <select id="ap-cat" required value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="ap-desc">Description</label>
            <textarea id="ap-desc" required value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="ap-price">Base Price (INR ₹)</label>
              <input id="ap-price" type="number" min={20} required value={prodForm.base_price_rupees} onChange={(e) => setProdForm({ ...prodForm, base_price_rupees: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="ap-img">Image Path / URL</label>
              <input id="ap-img" required value={prodForm.image_url} onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <input type="checkbox" checked={prodForm.is_veg} onChange={(e) => setProdForm({ ...prodForm, is_veg: e.target.checked })} />
              Vegetarian
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <input type="checkbox" checked={prodForm.is_featured} onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })} />
              Featured
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <input type="checkbox" checked={prodForm.is_bestseller} onChange={(e) => setProdForm({ ...prodForm, is_bestseller: e.target.checked })} />
              Bestseller
            </label>
          </div>
          <button type="submit" className="btn btn-primary">{editingProduct ? 'Save Changes' : 'Create Product'}</button>
        </form>
      </NativeDialog>

      {/* Create Coupon Dialog */}
      <NativeDialog
        open={couponModalOpen}
        onClose={() => setCouponModalOpen(false)}
        title="Create Promo Coupon"
        maxWidth={480}
      >
        <form onSubmit={(e) => void handleCreateCoupon(e)} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="form-field">
            <label htmlFor="ac-code">Coupon Code</label>
            <input id="ac-code" required value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} placeholder="WEEKEND75" />
          </div>
          <div className="form-field">
            <label htmlFor="ac-desc">Description</label>
            <input id="ac-desc" required value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} placeholder="Flat ₹75 off on orders above ₹399" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="ac-type">Type</label>
              <select id="ac-type" value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value as 'flat' | 'percent' })}>
                <option value="flat">Flat (₹)</option>
                <option value="percent">Percentage (%)</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="ac-val">{couponForm.discount_type === 'flat' ? 'Amount (₹)' : 'Percent (%)'}</label>
              <input id="ac-val" type="number" min={1} max={couponForm.discount_type === 'percent' ? 90 : 5000} required value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="ac-min">Min Order (₹)</label>
              <input id="ac-min" type="number" min={0} required value={couponForm.min_order_rupees} onChange={(e) => setCouponForm({ ...couponForm, min_order_rupees: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="ac-limit">Usage Limit (optional)</label>
              <input id="ac-limit" type="number" min={1} value={couponForm.usage_limit} onChange={(e) => setCouponForm({ ...couponForm, usage_limit: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Create Coupon</button>
        </form>
      </NativeDialog>

      {/* Customer Orders Dialog */}
      <NativeDialog
        open={Boolean(inspectCustomer)}
        onClose={() => setInspectCustomer(null)}
        title={inspectCustomer ? `Orders by ${inspectCustomer.name}` : 'Customer Orders'}
        maxWidth={540}
      >
        {customerOrders.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)' }}>No orders placed by this customer yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {customerOrders.map((o) => (
              <div key={o.id} style={{ padding: '0.75rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <strong>#{o.order_number}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{new Date(o.created_at).toLocaleString('en-IN')}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700 }}>{formatINR(o.total_amount)}</div>
                  <span className="badge badge-neutral">{o.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </NativeDialog>
    </div>
  );
}
