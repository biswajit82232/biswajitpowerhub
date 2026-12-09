/* Public storefront: one offline document only. No app/preload or data caching. */
const CACHE_PREFIX = 'bph-public-offline-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const OFFLINE_PATH = '/offline.html';
const WORKER_PATH = '/showroom-offline-sw.js';
const PRIVATE_OR_ASSET_PATH = /^\/(?:admin|api|crm|assets|\.well-known)(?:\/|$)/i;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.add(new Request(OFFLINE_PATH, { cache: 'reload' }));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Encoded path separators and private/pseudo-public endpoints are never intercepted.
  const { pathname } = url;
  if (/%(?:2e|2f|5c)/i.test(pathname) || PRIVATE_OR_ASSET_PATH.test(pathname)
    || pathname === OFFLINE_PATH || pathname === WORKER_PATH || /\.[a-z0-9]{1,12}$/i.test(pathname)) return;

  // Return the original HTTP response unchanged (including 4xx/5xx).
  event.respondWith(fetch(request).catch(async (error) => {
    const offline = await caches.match(OFFLINE_PATH, { cacheName: CACHE_NAME });
    if (offline) return offline;
    throw error;
  }));
});
