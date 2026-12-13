/* sw.js — demo catalog service worker (SEL-29).
 * Stale-while-revalidate app shell: cached shell paints immediately and
 * is refreshed in the background, so a shell change without a
 * CACHE_VERSION bump still reaches visitors on the next load. Only
 * successful same-origin GET responses are cached. The Apps Script
 * endpoint is cross-origin and never cached here (api.js owns its
 * 15-minute data cache).
 */
const CACHE_VERSION = 'v2-2026-12-13';
const CACHE_NAME = 'selling-demo-' + CACHE_VERSION;
const SHELL_FILES = [
  './',
  './index.html',
  './product.html',
  './css/styles.css',
  './js/i18n.js',
  './js/api.js',
  './js/app.js',
  './js/detail.js',
  './manifest.webmanifest',
  './icon.png',
  './fonts/cairo-400-arabic.woff2',
  './fonts/cairo-400-latin.woff2',
];
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((c) => c.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // endpoint/images: network
  const cacheKey = request.mode === 'navigate' ? url.origin + url.pathname : request;
  event.respondWith(
    caches.match(cacheKey).then((cached) => {
      const network = fetch(request).then(async (response) => {
        if (response && response.ok && (response.type === 'basic' || response.type === 'default')) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(cacheKey, response.clone());
        }
        return response;
      });
      event.waitUntil(network.catch(() => {}));
      return cached || network;
    }),
  );
});
