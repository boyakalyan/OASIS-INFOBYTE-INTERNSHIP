const CACHE_VERSION = 'v1';
const SHELL_CACHE = `zaap-shell-${CACHE_VERSION}`;
const MENU_CACHE = `zaap-menu-${CACHE_VERSION}`;
const IMAGE_CACHE = `zaap-images-${CACHE_VERSION}`;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/images/brand/logo.svg',
  '/images/brand/icon.svg',
];

const PUBLIC_MENU_ENDPOINTS = ['/api/categories', '/api/products', '/api/coupons/public', '/api/toppings'];

// Never cache private, auth, admin, cart, or order endpoints
function isSensitiveApi(pathname) {
  return (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/api/orders') ||
    pathname.startsWith('/api/cart') ||
    pathname.startsWith('/api/addresses') ||
    pathname.startsWith('/api/notifications') ||
    pathname.startsWith('/socket.io')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([SHELL_CACHE, MENU_CACHE, IMAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !allowed.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Sensitive APIs: always network-only, never cache
  if (isSensitiveApi(url.pathname)) {
    return;
  }

  // 2. Public menu APIs: Network-first, falling back to cached menu for offline browsing
  if (PUBLIC_MENU_ENDPOINTS.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(MENU_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ error: { code: 'OFFLINE', message: 'Offline and no cached menu data available' } }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        })
    );
    return;
  }

  // Other APIs (like delivery-zones check): network-only
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 3. Images: Cache-first with background refresh
  if (url.pathname.startsWith('/images/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(IMAGE_CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // 4. App navigation: Network-first -> cached index.html -> offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          const appShell = await caches.match('/index.html');
          return appShell || (await caches.match('/offline.html'));
        })
    );
    return;
  }

  // 5. Static JS/CSS bundles: Stale-while-revalidate
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        });
        return cached || fetchPromise;
      })
    );
  }
});
