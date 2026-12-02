import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Percent,
  Quote,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useCart } from '../store/CartContext';
import { useSocket } from '../store/SocketContext';
import type { Category, Coupon, Product } from '../types';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductModal } from '../components/ui/ProductModal';
import { LocationModal } from '../components/ui/LocationModal';

const DEMO_TESTIMONIALS = [
  {
    name: 'Rohan Kulkarni',
    city: 'Bengaluru · Sample Review',
    quote: 'The Butter Chicken Pizza nails the balance between smoky makhani gravy and crisp sourdough crust.',
  },
  {
    name: 'Ananya Nair',
    city: 'Mumbai · Sample Review',
    quote: 'Paneer Tikka with Cheese Stuffed Crust arrived piping hot in 25 minutes. Ordering flow feels effortless.',
  },
  {
    name: 'Vikramaditya Joshi',
    city: 'Delhi · Sample Review',
    quote: 'Achari Paneer and Garlic Bread are our Friday staple. Love the live kitchen baking tracker.',
  },
];

export function HomePage() {
  const { addToCart, location } = useCart();
  const { pushToast } = useSocket();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest<Category[]>('/categories'),
  });

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ['products', 'home'],
    queryFn: () => apiRequest<Product[]>('/products?limit=40'),
  });

  const { data: coupons = [] } = useQuery<Coupon[]>({
    queryKey: ['public-coupons'],
    queryFn: () => apiRequest<Coupon[]>('/coupons/public'),
  });

  const bestsellers = products.filter((p) => p.is_bestseller).slice(0, 4);
  const indianSpecials = products.filter((p) => p.category.slug === 'indian-specials').slice(0, 4);
  const combos = products.filter((p) => p.category.slug === 'combos').slice(0, 2);

  const handleQuickAdd = async (product: Product) => {
    try {
      await addToCart({ product, quantity: 1 });
      pushToast('Added to Cart', `${product.name} added to your cart.`, 'success');
    } catch (err) {
      pushToast('Error', err instanceof Error ? err.message : 'Unable to add item', 'warning');
    }
  };

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    setNewsletterMsg(null);
    try {
      const res = await apiRequest<{ message: string }>('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterMsg({ tone: 'success', text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg({ tone: 'error', text: err instanceof Error ? err.message : 'Subscription failed' });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* Editorial Hero */}
      <section
        style={{
          background: 'linear-gradient(180deg, #FFFDF8 0%, #F6F3ED 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          paddingBlock: 'clamp(2.25rem, 5vw, 4.25rem)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: 'clamp(2rem, 4vw, 3.5rem)',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span className="badge badge-red">
                <Flame size={13} /> Freshly Baked Indian Craft Pizzas
              </span>
              <button
                type="button"
                onClick={() => setLocationOpen(true)}
                className="badge badge-neutral"
                style={{ border: '1px solid var(--border-subtle)', cursor: 'pointer' }}
              >
                <MapPin size={13} color="var(--color-red)" />
                Delivering to {location.area}, {location.city} (~{location.estimated_minutes}m)
              </button>
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.25rem, 1.4rem + 2.8vw, 3.75rem)',
                fontWeight: 800,
                lineHeight: 1.07,
                letterSpacing: '-0.03em',
              }}
            >
              Big Flavours. <span style={{ color: 'var(--color-red)' }}>Bigger Cravings.</span>
            </h1>

            <p
              style={{
                fontSize: 'clamp(1rem, 0.92rem + 0.35vw, 1.18rem)',
                color: 'var(--color-text-muted)',
                maxInlineSize: '50ch',
                lineHeight: 1.6,
              }}
            >
              Your favourite Indian-style pizzas, freshly prepared and delivered to your doorstep. Hand-tossed crust, authentic tandoori masalas, and molten mozzarella.
            </p>

            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
              <Link to="/menu" className="btn btn-primary" style={{ paddingInline: '1.5rem' }}>
                Order Now <ArrowRight size={17} />
              </Link>
              <Link to="/menu?category=indian-specials" className="btn btn-secondary">
                Explore Indian Specials
              </Link>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '1.75rem',
                flexWrap: 'wrap',
                paddingTop: '0.9rem',
                borderTop: '1px solid var(--border-subtle)',
                inlineSize: '100%',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem' }}>25–30 mins</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={13} /> Demo target delivery window
                </div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem' }}>₹499+ Free</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Percent size={13} /> Zero delivery fee above ₹499
                </div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem' }}>Live Kitchen</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <ShieldCheck size={13} /> Real-time Socket.IO tracking
                </div>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-lg)',
                border: '1px solid var(--border-subtle)',
                aspectRatio: '4 / 3',
                background: '#242424',
              }}
            >
              <img
                src="/images/banners/hero-pizza.jpg"
                alt="Fresh wood-fired pizza baking with melted mozzarella and spiced tomato sauce"
                fetchPriority="high"
                width={900}
                height={675}
                style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }}
              />
            </div>

            <div
              className="surface-card"
              style={{
                position: 'absolute',
                insetBlockEnd: '1rem',
                insetInlineStart: '1rem',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                boxShadow: 'var(--shadow-md)',
                maxInlineSize: 'calc(100% - 2rem)',
              }}
            >
              <span
                style={{
                  inlineSize: 38,
                  blockSize: 38,
                  borderRadius: '10px',
                  background: 'var(--color-saffron-tint)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Sparkles size={18} color="#B88200" />
              </span>
              <div>
                <div style={{ fontFamily: 'var(--font-ui)', fontWeight: 800, fontSize: '0.88rem' }}>
                  Use Code WELCOME50
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  Flat ₹50 off on orders above ₹249
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="container" style={{ paddingBlock: '3.25rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-saffron">Curated Categories</span>
            <h2 style={{ fontSize: 'clamp(1.5rem, 1.2rem + 1vw, 2rem)', marginTop: '0.45rem' }}>
              What are you craving tonight?
            </h2>
          </div>
          <Link to="/menu" className="btn btn-secondary btn-sm">
            View Full Menu <ArrowRight size={15} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.9rem' }}>
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              to={`/menu?category=${cat.slug}`}
              className="surface-card"
              style={{
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 150ms ease',
              }}
            >
              <div style={{ aspectRatio: '16 / 10', background: 'var(--color-surface)' }}>
                <img
                  src={cat.image_url || '/images/categories/cat-veg.jpg'}
                  alt={cat.name}
                  loading="lazy"
                  style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: '0.7rem 0.85rem', fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.9rem' }}>
                {cat.name}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bestsellers */}
      <section className="container" style={{ paddingBlock: '2.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-red">Most Ordered</span>
            <h2 style={{ fontSize: 'clamp(1.5rem, 1.2rem + 1vw, 2rem)', marginTop: '0.45rem' }}>
              ZAAP Bestsellers
            </h2>
          </div>
          <Link to="/menu?sort=popular" className="btn btn-outline btn-sm">
            See All Bestsellers
          </Link>
        </div>

        {isLoading ? (
          <p style={{ color: 'var(--color-text-muted)' }}>Loading fresh oven menu…</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: '1.25rem' }}>
            {bestsellers.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onQuickAdd={(prod) => void handleQuickAdd(prod)}
                onCustomize={(prod) => setSelectedProduct(prod)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Indian Specials Editorial Band */}
      <section style={{ background: 'var(--color-surface)', borderBlock: '1px solid var(--border-subtle)', paddingBlock: '3.25rem', marginBlock: '1.5rem' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '2rem', alignItems: 'center', marginBottom: '2rem' }}>
            <div>
              <span className="badge badge-saffron">Signature Masala Craft</span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 1.2rem + 1.2vw, 2.25rem)', marginTop: '0.5rem' }}>
                Indian Specials, straight from our spice bar.
              </h2>
              <p style={{ color: 'var(--color-text-muted)', marginTop: '0.65rem', maxInlineSize: '52ch' }}>
                From velvety Old-Delhi makhani gravy to smoky tandoori paneer and tangy North-Indian achari marinades — crafted for Indian palates, never an afterthought.
              </p>
            </div>
            <div style={{ justifySelf: 'end' }}>
              <Link to="/menu?category=indian-specials" className="btn btn-primary">
                Explore All Indian Specials <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: '1.25rem' }}>
            {indianSpecials.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onQuickAdd={(prod) => void handleQuickAdd(prod)}
                onCustomize={(prod) => setSelectedProduct(prod)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Combos & Exclusive Offers */}
      <section className="container" style={{ paddingBlock: '2.5rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '1.5rem',
            alignItems: 'stretch',
          }}
        >
          {/* Combos Spotlight */}
          <div className="surface-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-green">Save on Value Boxes</span>
              <Link to="/menu?category=combos" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-red)' }}>
                View Combos →
              </Link>
            </div>
            <h2 style={{ fontSize: '1.45rem' }}>Party & Meal Combos</h2>
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {combos.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '88px 1fr auto',
                    gap: '0.85rem',
                    alignItems: 'center',
                    padding: '0.7rem',
                    background: 'var(--color-surface)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <img
                    src={c.image_url}
                    alt={c.name}
                    loading="lazy"
                    style={{ inlineSize: 88, blockSize: 66, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{c.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{formatINR(c.base_price)}</div>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleQuickAdd(c)}>
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Offers Strip */}
          <div
            className="surface-card"
            style={{
              padding: '1.5rem',
              background: '#242424',
              color: '#FFFDF8',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div>
              <span className="badge badge-saffron">Exclusive Promo Codes</span>
              <h2 style={{ color: '#FFFFFF', fontSize: '1.45rem', marginTop: '0.6rem' }}>
                Hot deals on every order
              </h2>
              <p style={{ color: '#C8C1B8', fontSize: '0.9rem', marginTop: '0.35rem' }}>
                Apply these verified codes in your cart — discounts are validated directly on the server.
              </p>
            </div>

            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {coupons.slice(0, 3).map((coupon) => (
                <div
                  key={coupon.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.7rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 253, 248, 0.08)',
                    border: '1px dashed rgba(244, 185, 66, 0.5)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, color: 'var(--color-saffron)' }}>
                      <Tag size={14} /> {coupon.code}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#D6CFC7' }}>{coupon.description}</div>
                  </div>
                  <Link to="/offers" className="btn btn-secondary btn-sm">
                    Details
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sample Testimonials (Clearly marked as Demo Data) */}
      <section className="container" style={{ paddingBlock: '2.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div>
            <span className="badge badge-neutral">Sample / Demo Feedback Data</span>
            <h2 style={{ fontSize: '1.6rem', marginTop: '0.4rem' }}>What pizza lovers say</h2>
          </div>
          <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            Sample testimonials shown for internship demo presentation
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.1rem' }}>
          {DEMO_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="surface-card"
              style={{ margin: 0, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
            >
              <Quote size={20} color="var(--color-saffron)" />
              <p style={{ fontSize: '0.94rem', lineHeight: 1.6, flex: 1 }}>“{t.quote}”</p>
              <footer style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem' }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.9rem' }}>{t.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{t.city}</div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="container" style={{ paddingBlock: '1.5rem 0' }}>
        <div
          className="surface-card"
          style={{
            padding: 'clamp(1.5rem, 3vw, 2.5rem)',
            background: 'var(--color-surface)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '1.5rem',
            alignItems: 'center',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.5rem' }}>Get fresh drops & weekend coupon alerts</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
              Saved locally in our database for demo newsletter signups — zero spam.
            </p>
          </div>
          <div>
            <form onSubmit={(e) => void handleNewsletter(e)} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                type="email"
                aria-label="Email address for newsletter"
                autoComplete="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                style={{ flex: '1 1 210px' }}
              />
              <button type="submit" className="btn btn-primary" disabled={submittingNews}>
                {submittingNews ? 'Subscribing…' : 'Subscribe'}
              </button>
            </form>
            {newsletterMsg && (
              <p
                style={{
                  marginTop: '0.5rem',
                  fontSize: '0.85rem',
                  color: newsletterMsg.tone === 'success' ? 'var(--color-green)' : 'var(--color-red-deep)',
                  fontWeight: 600,
                }}
              >
                {newsletterMsg.text}
              </p>
            )}
          </div>
        </div>
      </section>

      <ProductModal
        product={selectedProduct}
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
      />
      <LocationModal open={locationOpen} onClose={() => setLocationOpen(false)} />
    </div>
  );
}
