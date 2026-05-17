/**
 * SW.JS – Service Worker (Offline-first PWA) v8
 * Cache versioned to bust stale v5/v6/v7 caches
 */
const CACHE_NAME = 'rubikpro-v8.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './css/mobile.css',
  './js/core/parser.js',
  './js/core/trainer.js',
  './js/cube/cube-state.js',
  './js/cube/cube3d.js',
  './js/ui/fingertricks.js',
  './js/data/data.js',
  './js/data/data-patch.js',
  './js/app.js',
  './manifest.webmanifest',
];

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS).catch(err => {
        console.warn('[SW] Failed to cache some assets:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => {
        console.log('[SW] Deleting old cache:', k);
        return caches.delete(k);
      }))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Fonts: stale-while-revalidate
  if (FONT_HOSTS.some(h => url.hostname.includes(h))) {
    e.respondWith(staleWhileRevalidate(e.request));
    return;
  }

  // Navigation: serve index.html from cache
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html').then(r => r || fetch(e.request)).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Static assets: cache-first with network fallback
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        if (e.request.destination === 'document') return caches.match('./index.html');
      });
    })
  );
});

async function staleWhileRevalidate(request) {
  const cache  = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const fresh  = fetch(request).then(r => {
    if (r && r.status === 200) cache.put(request, r.clone());
    return r;
  }).catch(() => null);
  return cached || (await fresh);
}
