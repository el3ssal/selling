'use strict';
/* Products come live from a Google Sheet through an Apps Script doGet endpoint.
   F-01 fix: the old empty products.json ([]) was treated as success and blocked
   this fallback forever, so the static file is gone and the endpoint is primary. */
const API_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbxdqtsSPOlFSCEsfJPWNHqkxN9sTCkiK3E2qsFdZcVHqfzAdsiZcneLtcAC1HuaxlDB7g/exec';
const WHATSAPP_NUMBER = '201000000000'; // DEMO placeholder only — replace with your own number (international format, no +) when using this template
const CACHE_KEY = 'catalog_cache_v6'; // v6: products carry a stable `id`
const CACHE_TTL = 15 * 60 * 1000; // sheet edits show within 15 minutes (was 4h)
const FETCH_TIMEOUT_MS = 12000;

async function fetchProducts({ force = false } = {}) {
  if (!force) {
    const cached = loadCache();
    if (cached) return cached;
  }
  const products = await loadProducts();
  saveCache(products);
  return products;
}

async function loadProducts() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(API_ENDPOINT, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error('api_http_' + response.status);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('api_bad_format');
    return normalizeProducts(data);
  } finally {
    clearTimeout(timer);
  }
}

async function getProductByTitle(title, { force = false } = {}) {
  const products = await fetchProducts({ force });
  return findProduct(products, { title });
}

async function getProductById(id, { force = false } = {}) {
  const products = await fetchProducts({ force });
  return findProduct(products, { id });
}

// Detail-page lookup. Order: stable `id` first, then the legacy
// index-based `?id=<index>` link, then the legacy `?title=` link.
// A purely numeric stable id therefore shadows the legacy index link for
// that position — sheet ids should not be plain numbers (see
// documentation/sheet-contract.md).
function findProduct(products, { id = '', title = '' } = {}) {
  const wantedId = String(id ?? '').trim();
  if (wantedId) {
    const byStableId = products.find((product) => product.id === wantedId);
    if (byStableId) return byStableId;
    if (/^\d+$/.test(wantedId)) {
      const byLegacyIndex = products[Number(wantedId)];
      if (byLegacyIndex) return byLegacyIndex;
    }
  }
  const wantedTitle = String(title ?? '');
  if (wantedTitle) {
    return products.find((product) => product.title === wantedTitle) || null;
  }
  return null;
}

async function getProduct({ id = '', title = '' } = {}, { force = false } = {}) {
  const products = await fetchProducts({ force });
  return findProduct(products, { id, title });
}

function safeImageUrl(value) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function normalizeProduct(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    // Stable id from the sheet/API when present (numbers become strings).
    // Empty here means "no stable id"; normalizeProducts assigns the
    // index-based legacy fallback so every product still has a linkable id.
    id: String(r.id ?? '').trim(),
    title: String(r.title ?? '').trim(),
    category: String(r.category ?? '').trim(),
    short_description: String(r.short_description ?? '').trim(),
    full_description: String(r.full_description ?? '').trim(),
    price: String(r.price ?? '').trim(),
    image_url: safeImageUrl(r.image_url),
  };
}

// Normalize a raw product list and give every product a unique id:
// - the first product with a given stable id keeps it;
// - missing ids and later duplicates fall back to their index in the list
//   (the legacy id), so old sheets and old ?id=<index> links keep working;
// - a fallback that would collide with a stable id (e.g. a numeric stable
//   id) becomes `legacy-<index>` instead, so ids stay unique either way.
function normalizeProducts(data) {
  const products = (Array.isArray(data) ? data : []).map(normalizeProduct).filter((p) => p.title);
  const used = new Set();
  for (const product of products) {
    if (!product.id) continue;
    if (used.has(product.id))
      product.id = ''; // duplicate: fall back below
    else used.add(product.id);
  }
  products.forEach((product, index) => {
    if (product.id) return;
    let fallback = String(index);
    if (used.has(fallback)) fallback = 'legacy-' + index;
    let suffix = 2;
    while (used.has(fallback)) fallback = 'legacy-' + index + '-' + suffix++;
    product.id = fallback;
    used.add(fallback);
  });
  return products;
}

function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

function productUrl(product) {
  const id = String(product?.id ?? '').trim();
  const query = id
    ? 'id=' + encodeURIComponent(id)
    : 'title=' + encodeURIComponent(product?.title ?? ''); // unnormalized input
  return new URL('product.html?' + query, location.href).href;
}

function whatsappOrderUrl(product, lang) {
  const msg = I18N[lang || currentLang].orderMsg(product.title, product.price, productUrl(product));
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
}

function loadCache() {
  try {
    const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!entry || !Array.isArray(entry.data) || typeof entry.timestamp !== 'number') return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) return null;
    const clean = normalizeProducts(entry.data);
    return clean.length === entry.data.length ? clean : null; // corrupt shape: refetch
  } catch {
    return null;
  }
}

function saveCache(products) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data: products, timestamp: Date.now() }));
  } catch {}
}
