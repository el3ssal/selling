const API_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbxdqtsSPOlFSCEsfJPWNHqkxN9sTCkiK3E2qsFdZcVHqfzAdsiZcneLtcAC1HuaxlDB7g/exec';

const CACHE_KEY = 'catalog_cache_v2';
const CACHE_TTL = 10 * 60 * 1000;

async function fetchProducts({ force = false } = {}) {
  const cached = loadCache();
  if (cached && !force) return cached;

  const response = await fetch(API_ENDPOINT);
  if (!response.ok) {
    throw new Error('api_http_' + response.status);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('api_bad_format');
  }

  const products = data.map(normalizeProduct).filter((product) => product.is_available);
  saveCache(products);
  return products;
}

async function getProductByTitle(title) {
  const products = await fetchProducts();
  return products.find((product) => product.title === String(title)) || null;
}

function normalizeProduct(raw) {
  return {
    title: String(raw.title ?? '').trim(),
    category: String(raw.category ?? '').trim(),
    short_description: String(raw.short_description ?? '').trim(),
    full_description: String(raw.full_description ?? '').trim(),
    price: String(raw.price ?? '').trim(),
    image_url: String(raw.image_url ?? '').trim(),
    is_available: toBoolean(raw.is_available),
  };
}

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  return String(value ?? '').trim().toUpperCase() === 'TRUE';
}

function loadCache() {
  try {
    const entry = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    if (!entry || !Array.isArray(entry.data)) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) return null;
    return entry.data;
  } catch {}
  return null;
}

function saveCache(products) {
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ data: products, timestamp: Date.now() })
    );
  } catch {}
}
