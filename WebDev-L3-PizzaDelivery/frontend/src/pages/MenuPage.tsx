import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FilterX, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useCart } from '../store/CartContext';
import { useSocket } from '../store/SocketContext';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductModal } from '../components/ui/ProductModal';

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();
  const { pushToast } = useSocket();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'default';

  const [category, setCategory] = useState(initialCategory);
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [sort, setSort] = useState(initialSort);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== searchInput) {
      setSearchInput(urlSearch);
      setDebouncedSearch(urlSearch);
    }
    if (searchParams.get('sort')) setSort(searchParams.get('sort') || 'default');
  }, [searchParams]);

  // Debounce search input by 280ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest<Category[]>('/categories'),
  });

  const queryString = (() => {
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (dietFilter === 'veg') params.set('is_veg', 'true');
    if (dietFilter === 'nonveg') params.set('is_veg', 'false');
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (sort !== 'default') params.set('sort', sort);
    return params.toString();
  })();

  const { data: products = [], isLoading, isError } = useQuery<Product[]>({
    queryKey: ['products', queryString],
    queryFn: () => apiRequest<Product[]>(`/products${queryString ? `?${queryString}` : ''}`),
  });

  const handleCategoryChange = (slug: string) => {
    setCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setCategory('all');
    setDietFilter('all');
    setSort('default');
    setSearchInput('');
    setDebouncedSearch('');
    setSearchParams({}, { replace: true });
  };

  const handleQuickAdd = async (product: Product) => {
    try {
      await addToCart({ product, quantity: 1 });
      pushToast('Added to Cart', `${product.name} added to your cart.`, 'success');
    } catch (err) {
      pushToast('Unable to add item', err instanceof Error ? err.message : 'Try again', 'warning');
    }
  };

  const hasActiveFilters = category !== 'all' || dietFilter !== 'all' || sort !== 'default' || debouncedSearch.length > 0;

  return (
    <div className="container" style={{ paddingBlock: '2rem 3rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge badge-red">Freshly Handcrafted</span>
        <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.5vw, 2.5rem)', marginTop: '0.45rem' }}>
          Explore the ZAAP Menu
        </h1>
        <p style={{ color: 'var(--color-text-muted)', marginTop: '0.35rem', maxInlineSize: '60ch' }}>
          Search by pizza name or ingredients (e.g. paneer, tandoori, jalapeno, makhani, cheese). Customize sizes, crusts, and toppings on every pizza.
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div
        className="surface-card"
        style={{
          padding: '1rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <search style={{ flex: '1 1 250px' }}>
          <form onSubmit={(e) => e.preventDefault()} style={{ position: 'relative' }}>
            <Search
              size={16}
              color="var(--color-text-muted)"
              style={{ position: 'absolute', insetInlineStart: '0.85rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="search"
              aria-label="Search menu by name or ingredient"
              placeholder="Search pizzas, paneer, tikka, corn, cheese…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{ inlineSize: '100%', paddingInlineStart: '2.35rem' }}
            />
          </form>
        </search>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <div role="group" aria-label="Dietary filter" style={{ display: 'inline-flex', background: 'var(--color-surface)', padding: '0.2rem', borderRadius: 'var(--radius-sm)' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Pure Veg' },
              { id: 'nonveg', label: 'Non-Veg' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDietFilter(d.id as 'all' | 'veg' | 'nonveg')}
                style={{
                  padding: '0.45rem 0.75rem',
                  border: 'none',
                  borderRadius: '6px',
                  fontFamily: 'var(--font-ui)',
                  fontWeight: 700,
                  fontSize: '0.83rem',
                  cursor: 'pointer',
                  background: dietFilter === d.id ? 'var(--color-white)' : 'transparent',
                  color: dietFilter === d.id ? 'var(--color-red)' : 'var(--color-text-muted)',
                  boxShadow: dietFilter === d.id ? 'var(--shadow-sm)' : 'none',
                }}
              >
                {d.label}
              </button>
            ))}
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 600 }}>
            <SlidersHorizontal size={15} color="var(--color-text-muted)" />
            <span className="visually-hidden">Sort by</span>
            <select
              aria-label="Sort menu"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{ minBlockSize: '40px', paddingBlock: '0.35rem' }}
            >
              <option value="default">Recommended</option>
              <option value="popular">Popularity</option>
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </label>

          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
              <FilterX size={15} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div
        role="tablist"
        aria-label="Menu categories"
        style={{
          display: 'flex',
          gap: '0.5rem',
          flexWrap: 'wrap',
          marginBottom: '1.75rem',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          onClick={() => handleCategoryChange('all')}
          className={`btn btn-sm ${category === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ borderRadius: 'var(--radius-pill)' }}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.slug}
            onClick={() => handleCategoryChange(cat.slug)}
            className={`btn btn-sm ${category === cat.slug ? 'btn-primary' : 'btn-secondary'}`}
            style={{ borderRadius: 'var(--radius-pill)' }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Results */}
      {isLoading ? (
        <div style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Loading menu items…
        </div>
      ) : isError ? (
        <div className="alert alert-error">
          Unable to load the menu right now. Please check your connection or retry.
        </div>
      ) : products.length === 0 ? (
        <div className="surface-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.25rem' }}>No matching dishes found</h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '0.4rem', marginBottom: '1.15rem' }}>
            Try adjusting your search keywords or clearing category filters.
          </p>
          <button type="button" className="btn btn-primary" onClick={clearFilters}>
            Clear All Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onQuickAdd={(prod) => void handleQuickAdd(prod)}
              onCustomize={(prod) => setSelectedProduct(prod)}
            />
          ))}
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
