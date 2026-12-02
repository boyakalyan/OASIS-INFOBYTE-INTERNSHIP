import { Link } from 'react-router-dom';
import { Flame, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer
      style={{
        background: '#242424',
        color: '#F6F3ED',
        marginTop: '4rem',
        paddingBlock: '3.25rem 2rem',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '2.25rem',
            paddingBottom: '2.5rem',
            borderBottom: '1px solid rgba(255, 253, 248, 0.12)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <img src="/images/brand/icon.svg" alt="" width={34} height={34} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
                ZAAP <span style={{ color: 'var(--color-saffron)' }}>PIZZA</span>
              </span>
            </div>
            <p style={{ color: '#C8C1B8', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Hand-stretched sourdough bases meeting bold Indian masala craftsmanship — baked fresh to order.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--color-saffron)' }}>
              <Flame size={15} />
              <span>OASIS INFOBYTE Level 3 Flagship Project</span>
            </div>
          </div>

          <div>
            <h3 style={{ color: '#FFFFFF', fontSize: '0.95rem', marginBottom: '0.9rem' }}>Explore</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.9rem', color: '#C8C1B8' }}>
              <li><Link to="/menu">Full Pizza Menu</Link></li>
              <li><Link to="/menu?category=indian-specials">Indian Specials</Link></li>
              <li><Link to="/offers">Offers & Coupons</Link></li>
              <li><Link to="/story">Our Story</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ color: '#FFFFFF', fontSize: '0.95rem', marginBottom: '0.9rem' }}>Account & Orders</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.9rem', color: '#C8C1B8' }}>
              <li><Link to="/orders">Track Active Orders</Link></li>
              <li><Link to="/account">Saved Addresses</Link></li>
              <li><Link to="/login">Customer Sign In</Link></li>
              <li><Link to="/admin">Kitchen Admin Console</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ color: '#FFFFFF', fontSize: '0.95rem', marginBottom: '0.9rem' }}>Demo Kitchen Desk</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.88rem', color: '#C8C1B8' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={15} color="#F4B942" /> Koramangala 4th Block, Bengaluru
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Phone size={15} color="#F4B942" /> +91 80 4123 0000 (Demo)
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Mail size={15} color="#F4B942" /> hello@zaappizza.demo
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.25rem', color: '#A5D6A7' }}>
                <ShieldCheck size={15} /> Demo payment & delivery simulation only
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            paddingTop: '1.5rem',
            fontSize: '0.82rem',
            color: '#9E968D',
          }}
        >
          <span>© {new Date().getFullYear()} ZAAP PIZZA. Built for OASIS INFOBYTE Internship Level 3.</span>
          <span>Stock food photos used with Unsplash attribution; no real payment credentials processed.</span>
        </div>
      </div>
    </footer>
  );
}
