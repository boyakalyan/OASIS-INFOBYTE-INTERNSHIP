import { Link } from 'react-router-dom';
import { Flame, ShieldCheck, Sparkles, Utensils } from 'lucide-react';

export function StoryPage() {
  return (
    <div className="container" style={{ paddingBlock: '2.25rem 3.5rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '2.25rem',
          alignItems: 'center',
          marginBottom: '3rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <span className="badge badge-red">Our Story · OASIS INFOBYTE Level 3</span>
          <h1 style={{ fontSize: 'clamp(1.85rem, 1.4rem + 1.5vw, 2.75rem)' }}>
            Crafted for India’s love of bold spices and molten cheese.
          </h1>
          <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.7, fontSize: '1rem' }}>
            ZAAP PIZZA was conceived to bridge artisan stone-baked pizza craftsmanship with authentic Indian spice profiles — slow-simmered makhani, charcoal-kissed paneer tikka, tangy achari masala, and crisp Indo-Chinese schezwan heat.
          </p>
          <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.7, fontSize: '0.95rem' }}>
            Built as the Level 3 flagship full-stack application for the OASIS INFOBYTE Web Development & Designing Internship, every layer from HTTP-only session cookies and server-computed pricing to Socket.IO live kitchen updates and offline PWA support is engineered cleanly without shortcuts.
          </p>
          <div>
            <Link to="/menu" className="btn btn-primary">Explore the Menu</Link>
          </div>
        </div>

        <div className="surface-card" style={{ overflow: 'hidden', aspectRatio: '4 / 3' }}>
          <img
            src="/images/banners/indian-specials-banner.jpg"
            alt="Preparing pizzas with fresh spices and ingredients"
            style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        {[
          {
            icon: <Utensils size={20} color="var(--color-red)" />,
            title: '24-Hour Fermented Dough',
            desc: 'Light, airy crust with crisp blisters designed to hold generous Indian toppings without turning soggy.',
          },
          {
            icon: <Flame size={20} color="var(--color-red)" />,
            title: 'Real-Time Kitchen Telemetry',
            desc: 'Powered by Socket.IO rooms so every oven stage from Confirmed to Baking to Out for Delivery updates live.',
          },
          {
            icon: <ShieldCheck size={20} color="var(--color-green)" />,
            title: 'Server-Verified Pricing & Auth',
            desc: 'Zero client-trusted prices, bcrypt password hashing, HTTP-only cookies, CSRF protection, and RBAC admin endpoints.',
          },
          {
            icon: <Sparkles size={20} color="#B88200" />,
            title: 'Installable Offline-Ready PWA',
            desc: 'Installable on desktop and mobile with offline menu caching while keeping private account and order endpoints uncached.',
          },
        ].map((card) => (
          <div key={card.title} className="surface-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ inlineSize: 40, blockSize: 40, borderRadius: '10px', background: 'var(--color-surface)', display: 'grid', placeItems: 'center' }}>
              {card.icon}
            </div>
            <h2 style={{ fontSize: '1.08rem' }}>{card.title}</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', lineHeight: 1.55 }}>{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="alert alert-info">
        <strong>Transparency Note:</strong> Photography displayed across ZAAP PIZZA comes from verified Unsplash stock photographers (documented in <code>docs/IMAGE_ATTRIBUTION.md</code>) and does not depict an actual commercial kitchen. Payments, delivery zones, and ETAs operate in safe demonstration mode.
      </div>
    </div>
  );
}
