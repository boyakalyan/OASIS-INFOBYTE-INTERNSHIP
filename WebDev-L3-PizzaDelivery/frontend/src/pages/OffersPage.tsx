import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, Tag } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import type { Coupon } from '../types';

export function OffersPage() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: coupons = [], isLoading } = useQuery<Coupon[]>({
    queryKey: ['public-coupons'],
    queryFn: () => apiRequest<Coupon[]>('/coupons/public'),
  });

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(code);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '2.25rem 3.5rem' }}>
      <span className="badge badge-saffron">Verified Server Coupons</span>
      <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.4vw, 2.5rem)', marginTop: '0.45rem' }}>
        Offers & Promo Codes
      </h1>
      <p style={{ color: 'var(--color-text-muted)', marginTop: '0.4rem', maxInlineSize: '58ch', marginBottom: '2rem' }}>
        Copy any active coupon code below and apply it inside your cart before checkout. Eligibility and discount caps are strictly verified on our server.
      </p>

      {isLoading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Loading active coupons…</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.15rem' }}>
          {coupons.map((c) => (
            <article key={c.id} className="surface-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-red">
                  <Tag size={13} />
                  {c.discount_type === 'flat'
                    ? `${formatINR(c.discount_value)} OFF`
                    : `${c.discount_value}% OFF`}
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  Min. order {formatINR(c.min_order_value)}
                </span>
              </div>

              <h2 style={{ fontSize: '1.15rem' }}>{c.description}</h2>

              {c.max_discount && (
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  Maximum discount up to {formatINR(c.max_discount)}
                </p>
              )}

              <div
                style={{
                  marginTop: 'auto',
                  padding: '0.65rem 0.85rem',
                  background: 'var(--color-surface)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px dashed var(--border-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <code style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', letterSpacing: '0.04em' }}>
                  {c.code}
                </code>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleCopy(c.code)}>
                  {copiedCode === c.code ? <><Check size={14} color="var(--color-green)" /> Copied</> : <><Copy size={14} /> Copy</>}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div style={{ marginTop: '2.25rem' }}>
        <Link to="/menu" className="btn btn-primary">Order Now & Apply Code</Link>
      </div>
    </div>
  );
}
