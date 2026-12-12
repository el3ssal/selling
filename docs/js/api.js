'use strict';
/* Products come live from a Google Sheet through an Apps Script doGet endpoint.
   F-01 fix: the old empty products.json ([]) was treated as success and blocked
   this fallback forever, so the static file is gone and the endpoint is primary. */
const API_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbxdqtsSPOlFSCEsfJPWNHqkxN9sTCkiK3E2qsFdZcVHqfzAdsiZcneLtcAC1HuaxlDB7g/exec';
const WHATSAPP_NUMBER = '201000000000'; // DEMO placeholder only — replace with your own number (international format, no +) when using this template
const CACHE_KEY = 'catalog_cache_v5';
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
    return data.map(normalizeProduct).filter((p) => p.title);
  } finally {
    clearTimeout(timer);
  }
}

async function getProductByTitle(title, { force = false } = {}) {
  const products = await fetchProducts({ force });
  return products.find((product) => product.title === String(title)) || null;
}

function safeImageUrl(value) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch { return ''; }
}

function normalizeProduct(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    title: String(r.title ?? '').trim(),
    category: String(r.category ?? '').trim(),
    short_description: String(r.short_description ?? '').trim(),
    full_description: String(r.full_description ?? '').trim(),
    price: String(r.price ?? '').trim(),
    image_url: safeImageUrl(r.image_url),
  };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function productUrl(title) {
  return new URL('product.html?title=' + encodeURIComponent(title), location.href).href;
}

function whatsappOrderUrl(product, lang) {
  const msg = I18N[lang || currentLang].orderMsg(product.title, product.price, productUrl(product.title));
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
}

function loadCache() {
  try {
    const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!entry || !Array.isArray(entry.data) || typeof entry.timestamp !== 'number') return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) return null;
    const clean = entry.data.map(normalizeProduct).filter((p) => p.title);
    return clean.length === entry.data.length ? clean : null; // corrupt shape: refetch
  } catch { return null; }
}

function saveCache(products) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data: products, timestamp: Date.now() }));
  } catch {}
}
