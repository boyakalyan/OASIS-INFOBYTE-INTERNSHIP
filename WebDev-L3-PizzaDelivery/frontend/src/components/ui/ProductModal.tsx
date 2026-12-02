import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest, formatINR } from '../../api/client';
import type { Product, ToppingOption } from '../../types';
import { useCart } from '../../store/CartContext';
import { useSocket } from '../../store/SocketContext';
import { NativeDialog } from './NativeDialog';

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
  editingCartItemId?: string;
  initialSizeId?: string | null;
  initialCrustId?: string | null;
  initialCheeseBurst?: boolean;
  initialExtraCheese?: boolean;
  initialToppings?: string[];
  initialQuantity?: number;
  initialInstructions?: string | null;
}

export function ProductModal({
  product,
  open,
  onClose,
  editingCartItemId,
  initialSizeId,
  initialCrustId,
  initialCheeseBurst = false,
  initialExtraCheese = false,
  initialToppings = [],
  initialQuantity = 1,
  initialInstructions = '',
}: ProductModalProps) {
  const { addToCart, updateItem } = useCart();
  const { pushToast } = useSocket();
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [crustId, setCrustId] = useState<string | null>(null);
  const [cheeseBurst, setCheeseBurst] = useState(false);
  const [extraCheese, setExtraCheese] = useState(false);
  const [toppings, setToppings] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: availableToppings = [] } = useQuery<ToppingOption[]>({
    queryKey: ['toppings'],
    queryFn: () => apiRequest<ToppingOption[]>('/toppings'),
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!product || !open) return;
    const defaultSize = product.sizes.find((s) => s.is_default) || product.sizes[0] || null;
    const defaultCrust = product.crusts[0] || null;
    setSizeId(initialSizeId !== undefined ? initialSizeId : defaultSize?.id ?? null);
    setCrustId(initialCrustId !== undefined ? initialCrustId : defaultCrust?.id ?? null);
    setCheeseBurst(initialCheeseBurst);
    setExtraCheese(initialExtraCheese);
    setToppings(initialToppings);
    setQuantity(initialQuantity);
    setInstructions(initialInstructions || '');
  }, [
    product,
    open,
    initialSizeId,
    initialCrustId,
    initialCheeseBurst,
    initialExtraCheese,
    initialToppings,
    initialQuantity,
    initialInstructions,
  ]);

  if (!product) return null;

  const selectedSize = product.sizes.find((s) => s.id === sizeId) || null;
  const selectedCrust = product.crusts.find((c) => c.id === crustId) || null;

  let unitPrice = product.base_price;
  if (selectedSize) unitPrice += selectedSize.price_addition;
  if (selectedCrust) unitPrice += selectedCrust.price_addition;
  if (cheeseBurst) unitPrice += 5000;
  if (extraCheese) unitPrice += 3000;
  for (const tName of toppings) {
    const found = availableToppings.find((t) => t.name === tName || t.id === tName);
    if (found) unitPrice += found.price;
  }
  const totalPrice = unitPrice * quantity;

  const toggleTopping = (name: string) => {
    setToppings((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : prev.length < 6 ? [...prev, name] : prev
    );
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      if (editingCartItemId) {
        await updateItem(editingCartItemId, {
          size_id: sizeId,
          crust_id: crustId,
          cheese_burst: cheeseBurst,
          extra_cheese: extraCheese,
          extra_toppings: toppings,
          quantity,
          special_instructions: instructions.trim() || null,
        });
        pushToast('Cart Updated', `${product.name} customization updated.`, 'success');
      } else {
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
        pushToast('Added to Cart', `${quantity} × ${product.name} added to your cart.`, 'success');
      }
      onClose();
    } catch (err) {
      pushToast('Unable to update cart', err instanceof Error ? err.message : 'Try again', 'warning');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={product.name}
      subtitle={`${product.is_veg ? 'Vegetarian' : 'Non-Vegetarian'} · ${product.category.name}`}
      maxWidth={640}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(110px, 160px) 1fr',
            gap: '1rem',
            alignItems: 'center',
            background: 'var(--color-surface)',
            padding: '0.85rem',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <img
            src={product.image_url}
            alt={product.name}
            style={{
              inlineSize: '100%',
              aspectRatio: '4 / 3',
              objectFit: 'cover',
              borderRadius: 'var(--radius-sm)',
            }}
          />
          <div>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
              {product.description}
            </p>
          </div>
        </div>

        {product.sizes.length > 0 && (
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Choose Size
            </legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.6rem' }}>
              {product.sizes.map((s) => {
                const active = sizeId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSizeId(s.id)}
                    style={{
                      textAlign: 'left',
                      padding: '0.7rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${active ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                      background: active ? 'var(--color-red-tint)' : 'var(--color-white)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.size_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {s.price_addition === 0 ? 'Base price' : `+ ${formatINR(s.price_addition)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {product.crusts.length > 0 && (
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Choose Crust
            </legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
              {product.crusts.map((c) => {
                const active = crustId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCrustId(c.id)}
                    style={{
                      textAlign: 'left',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${active ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                      background: active ? 'var(--color-red-tint)' : 'var(--color-white)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{c.crust_name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      {c.price_addition === 0 ? 'Included' : `+ ${formatINR(c.price_addition)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {product.sizes.length > 0 && (
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Cheese Upgrades
            </legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.6rem' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.7rem 0.9rem',
                  border: `1.5px solid ${cheeseBurst ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                  borderRadius: 'var(--radius-sm)',
                  background: cheeseBurst ? 'var(--color-red-tint)' : 'var(--color-white)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={cheeseBurst}
                    onChange={(e) => setCheeseBurst(e.target.checked)}
                  />
                  Cheese Burst Core
                </span>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>+ ₹50</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.7rem 0.9rem',
                  border: `1.5px solid ${extraCheese ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                  borderRadius: 'var(--radius-sm)',
                  background: extraCheese ? 'var(--color-red-tint)' : 'var(--color-white)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={extraCheese}
                    onChange={(e) => setExtraCheese(e.target.checked)}
                  />
                  Extra Mozzarella
                </span>
                <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>+ ₹30</span>
              </label>
            </div>
          </fieldset>
        )}

        {product.sizes.length > 0 && availableToppings.length > 0 && (
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.6rem' }}>
              Additional Toppings (optional, up to 6)
            </legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {availableToppings.map((t) => {
                const selected = toppings.includes(t.name);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopping(t.name)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.45rem 0.75rem',
                      borderRadius: 'var(--radius-pill)',
                      border: `1.5px solid ${selected ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                      background: selected ? 'var(--color-red-tint)' : 'var(--color-white)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <span className={`diet-mark ${t.is_veg ? '' : 'non-veg'}`} style={{ inlineSize: 12, blockSize: 12 }} />
                    <span>{t.name}</span>
                    <span style={{ color: 'var(--color-text-muted)' }}>+{formatINR(t.price)}</span>
                    {selected && <Check size={13} color="var(--color-red)" />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="form-field">
          <label htmlFor="modal-special-instructions">Special Kitchen Instructions (optional)</label>
          <input
            id="modal-special-instructions"
            type="text"
            maxLength={240}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g. Well done crust, extra oregano sachets, no olives"
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border-subtle)',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-white)',
            }}
          >
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              style={{
                padding: '0.55rem 0.8rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Minus size={16} />
            </button>
            <span style={{ minInlineSize: '2.2rem', textAlign: 'center', fontWeight: 700 }}>{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              style={{
                padding: '0.55rem 0.8rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            style={{ flex: '1 1 220px' }}
          >
            <Sparkles size={16} />
            {editingCartItemId ? 'Update Item' : 'Add to Cart'} · {formatINR(totalPrice)}
          </button>
        </div>
      </div>
    </NativeDialog>
  );
}
