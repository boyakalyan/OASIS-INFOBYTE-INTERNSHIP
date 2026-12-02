import { Link } from 'react-router-dom';
import { Plus, SlidersHorizontal, Star } from 'lucide-react';
import { formatINR } from '../../api/client';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  onQuickAdd: (product: Product) => void;
  onCustomize: (product: Product) => void;
}

export function ProductCard({ product, onQuickAdd, onCustomize }: ProductCardProps) {
  const hasCustomization = product.sizes.length > 0 || product.crusts.length > 0;
  const defaultSize = product.sizes.find((s) => s.is_default) || product.sizes[0];
  const displayPrice = product.base_price + (defaultSize?.price_addition ?? 0);

  return (
    <article
      className="surface-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'transform 180ms ease, box-shadow 180ms ease',
      }}
    >
      <Link
        to={`/product/${product.slug}`}
        style={{ position: 'relative', display: 'block', aspectRatio: '4 / 3', background: 'var(--color-surface)' }}
      >
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          style={{
            inlineSize: '100%',
            blockSize: '100%',
            objectFit: 'cover',
          }}
        />
        <div
          style={{
            position: 'absolute',
            insetBlockStart: '0.65rem',
            insetInlineStart: '0.65rem',
            display: 'flex',
            gap: '0.4rem',
            flexWrap: 'wrap',
          }}
        >
          {product.is_bestseller && (
            <span className="badge badge-saffron" style={{ boxShadow: 'var(--shadow-sm)' }}>
              Bestseller
            </span>
          )}
          {product.category.slug === 'indian-specials' && (
            <span className="badge badge-red" style={{ boxShadow: 'var(--shadow-sm)' }}>
              Indian Special
            </span>
          )}
        </div>
        {!product.is_available && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(255, 253, 248, 0.78)',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-ui)',
              fontWeight: 800,
              color: 'var(--color-red-deep)',
            }}
          >
            Currently Unavailable
          </div>
        )}
      </Link>

      <div style={{ padding: '1rem 1.1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minInlineSize: 0 }}>
            <span
              className={`diet-mark ${product.is_veg ? '' : 'non-veg'}`}
              title={product.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
              aria-label={product.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
            />
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-text-muted)', fontFamily: 'var(--font-ui)' }}>
              {product.category.name}
            </span>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              fontFamily: 'var(--font-ui)',
              color: 'var(--color-text)',
            }}
          >
            <Star size={13} fill="#F4B942" color="#F4B942" />
            <span>{product.rating.toFixed(1)}</span>
          </div>
        </div>

        <Link to={`/product/${product.slug}`}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{product.name}</h3>
        </Link>

        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--color-text-muted)',
            lineHeight: 1.5,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'clip',
            flex: 1,
          }}
        >
          {product.description}
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            paddingTop: '0.6rem',
            borderTop: '1px solid var(--border-subtle)',
            marginTop: 'auto',
          }}
        >
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.08rem' }}>
              {formatINR(displayPrice)}
            </div>
            {defaultSize && (
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {defaultSize.size_name}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {hasCustomization && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onCustomize(product)}
                disabled={!product.is_available}
                aria-label={`Customize ${product.name}`}
                title="Customize size, crust & toppings"
              >
                <SlidersHorizontal size={14} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => (hasCustomization ? onCustomize(product) : onQuickAdd(product))}
              disabled={!product.is_available}
            >
              <Plus size={15} />
              Add
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
