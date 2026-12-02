import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useCart } from '../store/CartContext';
import { useSocket } from '../store/SocketContext';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart } = useCart();
  const { pushToast } = useSocket();

  const { data: product, isLoading, isError } = useQuery<Product>({
    queryKey: ['product', slug],
    queryFn: () => apiRequest<Product>(`/products/${slug}`),
    enabled: Boolean(slug),
  });

  const [sizeId, setSizeId] = useState<string | null>(null);
  const [crustId, setCrustId] = useState<string | null>(null);
  const [cheeseBurst, setCheeseBurst] = useState(false);
  const [extraCheese, setExtraCheese] = useState(false);
  const [toppings, setToppings] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product) return;
    const defSize = product.sizes.find((s) => s.is_default) || product.sizes[0] || null;
    const defCrust = product.crusts[0] || null;
    setSizeId(defSize?.id ?? null);
    setCrustId(defCrust?.id ?? null);
  }, [product]);

  if (isLoading) {
    return (
      <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
        Loading dish details…
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="container" style={{ paddingBlock: '3rem', textAlign: 'center' }}>
        <h1>Dish not found</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.6rem 1.2rem' }}>
          This menu item may have been removed or is unavailable.
        </p>
        <Link to="/menu" className="btn btn-primary">Back to Menu</Link>
      </div>
    );
  }

  const availableToppings = product.available_toppings || [];
  const selectedSize = product.sizes.find((s) => s.id === sizeId) || null;
  const selectedCrust = product.crusts.find((c) => c.id === crustId) || null;

  let unitPrice = product.base_price;
  if (selectedSize) unitPrice += selectedSize.price_addition;
  if (selectedCrust) unitPrice += selectedCrust.price_addition;
  if (cheeseBurst) unitPrice += 5000;
  if (extraCheese) unitPrice += 3000;
  for (const tName of toppings) {
    const found = availableToppings.find((t) => t.name === tName);
    if (found) unitPrice += found.price;
  }

  const toggleTopping = (name: string) => {
    setToppings((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : prev.length < 6 ? [...prev, name] : prev
    );
  };

  const handleAdd = async () => {
    setSubmitting(true);
    try {
      await addToCart({
        product,
        size_id: sizeId,
        crust_id: crustId,
        cheese_burst: cheeseBurst,
        extra_cheese: extraCheese,
        extra_toppings: toppings,
        quantity,
        special_instructions: instructions.trim() || null,
      });
      pushToast('Added to Cart', `${quantity} × ${product.name} added.`, 'success');
    } catch (err) {
      pushToast('Error', err instanceof Error ? err.message : 'Unable to add item', 'warning');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '2rem 3.5rem' }}>
      <Link to="/menu" className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={15} /> Back to Menu
      </Link>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: 'clamp(1.75rem, 4vw, 3rem)',
          alignItems: 'start',
        }}
      >
        {/* Image & Tags */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            className="surface-card"
            style={{ overflow: 'hidden', aspectRatio: '4 / 3', background: 'var(--color-surface)' }}
          >
            <img
              src={product.image_url}
              alt={product.name}
              style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }}
            />
          </div>

          {product.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {product.tags.map((tag) => (
                <span key={tag} className="badge badge-neutral">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Configuration Panel */}
        <div className="surface-card" style={{ padding: 'clamp(1.25rem, 3vw, 1.85rem)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
              <span className={`diet-mark ${product.is_veg ? '' : 'non-veg'}`} />
              <span className="badge badge-saffron">{product.category.name}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700, fontSize: '0.88rem' }}>
                <Star size={14} fill="#F4B942" color="#F4B942" /> {product.rating.toFixed(1)} ({product.rating_count})
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 1.2rem + 1vw, 2.2rem)' }}>{product.name}</h1>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem', lineHeight: 1.6 }}>
              {product.description}
            </p>
          </div>

          {product.sizes.length > 0 && (
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, marginBottom: '0.55rem' }}>Select Size</legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.55rem' }}>
                {product.sizes.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSizeId(s.id)}
                    style={{
                      textAlign: 'left',
                      padding: '0.7rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${sizeId === s.id ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                      background: sizeId === s.id ? 'var(--color-red-tint)' : 'var(--color-white)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.size_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {s.price_addition === 0 ? 'Base' : `+ ${formatINR(s.price_addition)}`}
                    </div>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.crusts.length > 0 && (
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, marginBottom: '0.55rem' }}>Select Crust</legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.55rem' }}>
                {product.crusts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCrustId(c.id)}
                    style={{
                      textAlign: 'left',
                      padding: '0.65rem 0.8rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${crustId === c.id ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                      background: crustId === c.id ? 'var(--color-red-tint)' : 'var(--color-white)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{c.crust_name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      {c.price_addition === 0 ? 'Included' : `+ ${formatINR(c.price_addition)}`}
                    </div>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.sizes.length > 0 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
                <label
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.7rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${cheeseBurst ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: cheeseBurst ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', fontWeight: 600 }}>
                    <input type="checkbox" checked={cheeseBurst} onChange={(e) => setCheeseBurst(e.target.checked)} />
                    Cheese Burst
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>+₹50</span>
                </label>

                <label
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.7rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${extraCheese ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: extraCheese ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', fontWeight: 600 }}>
                    <input type="checkbox" checked={extraCheese} onChange={(e) => setExtraCheese(e.target.checked)} />
                    Extra Cheese
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>+₹30</span>
                </label>
              </div>

              {availableToppings.length > 0 && (
                <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, marginBottom: '0.55rem' }}>
                    Additional Toppings
                  </legend>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {availableToppings.map((t) => {
                      const active = toppings.includes(t.name);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTopping(t.name)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.4rem 0.7rem',
                            borderRadius: 'var(--radius-pill)',
                            border: `1.5px solid ${active ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                            background: active ? 'var(--color-red-tint)' : 'var(--color-white)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <span className={`diet-mark ${t.is_veg ? '' : 'non-veg'}`} style={{ inlineSize: 11, blockSize: 11 }} />
                          {t.name} (+{formatINR(t.price)})
                          {active && <Check size={12} color="var(--color-red)" />}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            </>
          )}

          <div className="form-field">
            <label htmlFor="detail-instructions">Special Instructions</label>
            <input
              id="detail-instructions"
              type="text"
              maxLength={240}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Any kitchen request (e.g. light sauce, cut in 8 slices)"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid var(--border-strong)', borderRadius: 'var(--radius-sm)' }}>
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                style={{ padding: '0.6rem 0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <Minus size={16} />
              </button>
              <span style={{ minInlineSize: '2.2rem', textAlign: 'center', fontWeight: 700 }}>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                style={{ padding: '0.6rem 0.85rem', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={!product.is_available || submitting}
              onClick={() => void handleAdd()}
              style={{ flex: '1 1 220px' }}
            >
              <ShoppingBag size={17} />
              {product.is_available ? `Add to Cart · ${formatINR(unitPrice * quantity)}` : 'Currently Unavailable'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
