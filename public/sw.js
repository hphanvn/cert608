const CACHE_VERSION = 'cert608-v4';

const PRECACHE_ROUTES = [
  '/',
  '/study',
  '/drills',
  '/exam',
  '/reference',
  '/offline',
  '/data/free-bank.json',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

const NEXT_STATIC_ASSET_RE = /\/_next\/static\/[^"'\s<>()\\]+/g;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const discoveredAssets = new Set();

      await Promise.allSettled(
        PRECACHE_ROUTES.map(async (route) => {
          const response = await fetch(route, { cache: 'reload' });
          if (!response || !response.ok) return;

          await cache.put(route, response.clone());

          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('text/html')) {
            const html = await response.text();
            const matches = html.match(NEXT_STATIC_ASSET_RE) || [];
            for (const assetPath of matches) {
              discoveredAssets.add(assetPath);
            }
          }
        }),
      );

      if (discoveredAssets.size > 0) {
        await Promise.allSettled(
          [...discoveredAssets].map(async (assetUrl) => {
            const res = await fetch(assetUrl, { cache: 'reload' });
            if (res && res.ok) {
              await cache.put(assetUrl, res);
            }
          }),
        );
      }

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((oldKey) => caches.delete(oldKey)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Strictly bypass API routes, checkout routes, team/report dynamic pages, and Next.js RSC flight requests
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_vercel/') ||
    url.pathname.startsWith('/checkout/') ||
    url.pathname.startsWith('/team') ||
    url.pathname.startsWith('/reports') ||
    request.headers.get('RSC') === '1' ||
    url.searchParams.has('_rsc')
  ) {
    return;
  }

  // Free bank: stale-while-revalidate
  if (url.pathname === '/data/free-bank.json') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const net = await networkPromise;
        return net || new Response('Offline', { status: 503 });
      })(),
    );
    return;
  }

  // Static hashed assets, icons, and fonts: cache-first
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    request.destination === 'font'
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        const cached = await cache.match(request);
        if (cached) return cached;

        const res = await fetch(request);
        if (res && res.ok) {
          cache.put(request, res.clone());
        }
        return res;
      })(),
    );
    return;
  }

  // HTML page navigations: network-first, fallback to cached route, then /offline
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok) {
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch {
          const cachedPage = await cache.match(url.pathname);
          if (cachedPage) return cachedPage;
          const offlineFallback = await cache.match('/offline');
          return (
            offlineFallback ||
            new Response('Offline — please reconnect to load this page.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })(),
    );
  }
});
