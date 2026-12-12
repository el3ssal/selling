/* sw.js — demo catalog service worker (SEL-29).
 * Cache-first app shell; only successful same-origin GET responses are
 * cached. The Apps Script endpoint is cross-origin and never cached here
 * (api.js owns its 15-minute data cache). Bump CACHE_VERSION on shell
 * changes; scripts/check_site.mjs requires this file to exist.
 */
const CACHE_VERSION = "v1-2026-12-13";
const CACHE_NAME = "selling-demo-" + CACHE_VERSION;
const SHELL_FILES = [
  "./", "./index.html", "./product.html", "./css/styles.css",
  "./js/i18n.js", "./js/api.js", "./js/app.js", "./js/detail.js",
  "./manifest.webmanifest", "./icon.png",
  "./fonts/cairo-400-arabic.woff2", "./fonts/cairo-400-latin.woff2",
];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // endpoint/images: network
  event.respondWith(caches.match(request, { ignoreSearch: request.mode === "navigate" }).then(async (cached) => {
    if (cached) return cached;
    const response = await fetch(request);
    if (response && response.ok && (response.type === "basic" || response.type === "default")) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  }));
});
