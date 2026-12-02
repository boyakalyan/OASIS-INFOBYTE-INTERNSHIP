import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Download,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  User as UserIcon,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { useCart } from '../../store/CartContext';
import { usePwa } from '../../hooks/usePwa';
import { LocationModal } from '../ui/LocationModal';
import { CartDrawer } from '../ui/CartDrawer';
import { NativeDialog } from '../ui/NativeDialog';

export function Navbar() {
  const { user, logout } = useAuth();
  const { cart, location } = useCart();
  const { canNativeInstall, isInstalled, isIos, isOnline, hasUpdate, promptInstall, applyUpdate } = usePwa();
  const navigate = useNavigate();

  const [locationOpen, setLocationOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/menu?search=${encodeURIComponent(q)}` : '/menu');
    setMobileMenuOpen(false);
  };

  const handleInstallClick = async () => {
    if (canNativeInstall) {
      await promptInstall();
    } else {
      setInstallHelpOpen(true);
    }
  };

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    fontFamily: 'var(--font-ui)',
    fontWeight: isActive ? 700 : 600,
    fontSize: '0.92rem',
    color: isActive ? 'var(--color-red)' : 'var(--color-text)',
    padding: '0.35rem 0.25rem',
    borderBottom: isActive ? '2px solid var(--color-red)' : '2px solid transparent',
  });

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          style={{
            background: '#242424',
            color: '#FFFDF8',
            fontSize: '0.82rem',
            padding: '0.45rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <WifiOff size={14} />
          <span>Offline mode: Cached menu and your local cart remain available. Ordering & live tracking resume online.</span>
        </div>
      )}

      {hasUpdate && (
        <div
          role="status"
          style={{
            background: 'var(--color-saffron-tint)',
            borderBottom: '1px solid #EED089',
            padding: '0.45rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.8rem',
            fontSize: '0.85rem',
          }}
        >
          <span>A newer version of ZAAP PIZZA is ready.</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={applyUpdate}>
            Update Now
          </button>
        </div>
      )}

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'rgba(255, 253, 248, 0.94)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            minBlockSize: 'var(--header-height)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minInlineSize: 0 }}>
            <Link to="/" aria-label="ZAAP PIZZA Home" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <img src="/images/brand/logo.svg" alt="ZAAP PIZZA" width={168} height={38} style={{ height: 38, width: 'auto' }} />
            </Link>

            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              aria-label="Change delivery location"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.42rem 0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-pill)',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontFamily: 'var(--font-ui)',
                fontWeight: 600,
                maxInlineSize: '210px',
              }}
            >
              <MapPin size={15} color="var(--color-red)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {location.area}, {location.city}
              </span>
              <ChevronDown size={14} style={{ flexShrink: 0 }} />
            </button>
          </div>

          <nav aria-label="Primary" className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: '1.35rem' }}>
            <NavLink to="/" style={navLinkStyle} end>Home</NavLink>
            <NavLink to="/menu" style={navLinkStyle}>Menu</NavLink>
            <NavLink to="/offers" style={navLinkStyle}>Offers</NavLink>
            <NavLink to="/story" style={navLinkStyle}>Our Story</NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" style={navLinkStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Shield size={14} /> Admin
                </span>
              </NavLink>
            )}
          </nav>

          <div className="desktop-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <search>
              <form onSubmit={handleSearch} style={{ position: 'relative' }}>
                <Search
                  size={15}
                  color="var(--color-text-muted)"
                  style={{ position: 'absolute', insetInlineStart: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                />
                <input
                  type="search"
                  aria-label="Search pizzas and ingredients"
                  placeholder="Search paneer, tikka…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    minBlockSize: '38px',
                    paddingBlock: '0.35rem',
                    paddingInlineStart: '2.1rem',
                    paddingInlineEnd: '0.75rem',
                    inlineSize: '185px',
                    fontSize: '0.88rem',
                    borderRadius: 'var(--radius-pill)',
                  }}
                />
              </form>
            </search>

            {!isInstalled && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleInstallClick()}
                title="Install ZAAP PIZZA App"
              >
                <Download size={15} />
                <span className="hide-sm">App</span>
              </button>
            )}

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Link to="/orders" className="btn btn-secondary btn-sm" title="My Orders">
                  <Package size={15} />
                  <span>Orders</span>
                </Link>
                <Link to="/account" className="btn btn-secondary btn-sm" title="Account & Addresses">
                  <UserIcon size={15} />
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-label="Sign out"
                  onClick={() => void logout()}
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn btn-outline btn-sm">
                Sign In
              </Link>
            )}

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart with ${cart.item_count} items`}
            >
              <ShoppingBag size={16} />
              <span>Cart</span>
              {cart.item_count > 0 && (
                <span
                  style={{
                    background: 'var(--color-white)',
                    color: 'var(--color-red)',
                    borderRadius: '999px',
                    padding: '0.05rem 0.45rem',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                  }}
                >
                  {cart.item_count}
                </span>
              )}
            </button>
          </div>

          <div className="mobile-triggers" style={{ display: 'none', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart with ${cart.item_count} items`}
            >
              <ShoppingBag size={16} />
              <span>{cart.item_count}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <NativeDialog
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="ZAAP PIZZA"
        subtitle={`${location.area}, ${location.city} · ${location.pincode}`}
        maxWidth={420}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="search"
              aria-label="Search menu"
              placeholder="Search pizzas, paneer, chicken…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary btn-sm">Go</button>
          </form>

          <nav aria-label="Mobile Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {[
              { to: '/', label: 'Home' },
              { to: '/menu', label: 'Full Menu' },
              { to: '/offers', label: 'Offers & Coupons' },
              { to: '/story', label: 'Our Story' },
              ...(user ? [{ to: '/orders', label: 'My Orders & Live Tracking' }, { to: '/account', label: 'Account & Saved Addresses' }] : [{ to: '/login', label: 'Sign In / Register' }]),
              ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Kitchen Console' }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-surface)',
                  fontFamily: 'var(--font-ui)',
                  fontWeight: 700,
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {!isInstalled && (
            <button type="button" className="btn btn-outline" onClick={() => void handleInstallClick()}>
              <Download size={16} /> Install ZAAP PIZZA App
            </button>
          )}

          {user && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                void logout();
                setMobileMenuOpen(false);
              }}
            >
              <LogOut size={16} /> Sign Out
            </button>
          )}
        </div>
      </NativeDialog>

      {/* Install Instructions Dialog */}
      <NativeDialog
        open={installHelpOpen}
        onClose={() => setInstallHelpOpen(false)}
        title="Install ZAAP PIZZA App"
        subtitle="Enjoy instant home-screen launch and offline menu browsing"
        maxWidth={460}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.92rem' }}>
          {isIos ? (
            <div className="alert alert-info">
              <strong>On iPhone / iPad Safari:</strong>
              <ol style={{ margin: '0.5rem 0 0 1.2rem', padding: 0 }}>
                <li>Tap the <strong>Share</strong> icon in Safari’s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to install ZAAP PIZZA.</li>
              </ol>
            </div>
          ) : (
            <div className="alert alert-info">
              <strong>On Desktop Chrome / Edge or Android:</strong>
              <ol style={{ margin: '0.5rem 0 0 1.2rem', padding: 0 }}>
                <li>Open your browser menu or look for the <strong>Install app</strong> icon in the address bar.</li>
                <li>Confirm <strong>Install</strong> to run ZAAP PIZZA in standalone app mode.</li>
              </ol>
            </div>
          )}
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            Note: In local development (`vite dev`), service worker installation is enabled on the production build (`npm run build && npm run preview`).
          </p>
        </div>
      </NativeDialog>

      <LocationModal open={locationOpen} onClose={() => setLocationOpen(false)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      <style>{`
        @media (max-width: 980px) {
          .desktop-nav, .desktop-actions { display: none !important; }
          .mobile-triggers { display: flex !important; }
        }
      `}</style>
    </>
  );
}
