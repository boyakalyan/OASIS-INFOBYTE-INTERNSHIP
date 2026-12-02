import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../store/AuthContext';
import { CartProvider } from '../store/CartContext';
import { SocketProvider } from '../store/SocketContext';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductModal } from '../components/ui/ProductModal';
import { LoginPage } from '../pages/LoginPage';
import { formatINR } from '../api/client';
import type { Product } from '../types';

const SAMPLE_PRODUCT: Product = {
  id: 'prod-1',
  name: 'Paneer Tikka',
  slug: 'paneer-tikka',
  description: 'Char-grilled paneer cubes marinated in spiced curd and Kashmiri chilli.',
  category: { id: 'cat-1', name: 'Indian Specials', slug: 'indian-specials' },
  is_veg: true,
  base_price: 33900,
  image_url: '/images/products/paneer-tikka.jpg',
  tags: ['indian', 'paneer'],
  is_available: true,
  is_featured: true,
  is_bestseller: true,
  rating: 4.8,
  rating_count: 4512,
  sizes: [
    { id: 's-1', size_name: 'Regular (7")', size_code: 'S', price_addition: 0, is_default: false },
    { id: 's-2', size_name: 'Medium (10")', size_code: 'M', price_addition: 10000, is_default: true },
  ],
  crusts: [
    { id: 'c-1', crust_name: 'Classic Hand Tossed', price_addition: 0 },
    { id: 'c-2', crust_name: 'Cheese Stuffed Crust', price_addition: 6000 },
  ],
};

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <CartProvider>
          <SocketProvider>
            <MemoryRouter>{ui}</MemoryRouter>
          </SocketProvider>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('ZAAP PIZZA Frontend & PWA Tests', () => {
  it('formats INR currency properly', () => {
    expect(formatINR(33900)).toBe('₹339');
    expect(formatINR(49900)).toBe('₹499');
  });

  it('renders ProductCard with veg mark, rating, and triggers customization', async () => {
    const user = userEvent.setup();
    let customized: Product | null = null;
    renderWithProviders(
      <ProductCard
        product={SAMPLE_PRODUCT}
        onQuickAdd={() => {}}
        onCustomize={(p) => {
          customized = p;
        }}
      />
    );

    expect(screen.getByText('Paneer Tikka')).toBeTruthy();
    expect(screen.getByLabelText('Vegetarian')).toBeTruthy();
    expect(screen.getByText('₹439')).toBeTruthy(); // 33900 + default Medium 10000

    await user.click(screen.getByRole('button', { name: /add/i }));
    expect(customized?.id).toBe('prod-1');
  });

  it('calculates dynamic customization prices in ProductModal', async () => {
    const user = userEvent.setup();
    // JSDOM does not implement HTMLDialogElement.showModal natively
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
    };

    renderWithProviders(<ProductModal product={SAMPLE_PRODUCT} open={true} onClose={() => {}} />);

    expect(screen.getByText(/Add to Cart · ₹439/)).toBeTruthy();
    await user.click(screen.getByText('Cheese Burst Core'));
    expect(screen.getByText(/Add to Cart · ₹489/)).toBeTruthy();
    await user.click(screen.getByText('Extra Mozzarella'));
    expect(screen.getByText(/Add to Cart · ₹519/)).toBeTruthy();
  });

  it('switches LoginPage between Sign In and Create Account forms', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />);

    expect(screen.getByText('Welcome back')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByLabelText('Full Name')).toBeTruthy();
  });

  it('validates PWA manifest.webmanifest and Service Worker security exclusions', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf8'));

    expect(manifest.name).toContain('ZAAP PIZZA');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#E53935');
    expect(manifest.background_color).toBe('#FFFDF8');
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);

    const sw = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
    expect(sw).toContain('/api/auth');
    expect(sw).toContain('/api/admin');
    expect(sw).toContain('/api/orders');
    expect(sw).toContain('/api/cart');
    expect(sw).toContain('/offline.html');
  });
});
