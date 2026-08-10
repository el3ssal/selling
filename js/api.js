const API_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbxdqtsSPOlFSCEsfJPWNHqkxN9sTCkiK3E2qsFdZcVHqfzAdsiZcneLtcAC1HuaxlDB7g/exec';

const DATA_FILE = 'products.json';

const CACHE_KEY = 'catalog_cache_v4';
const CACHE_TTL = 4 * 60 * 60 * 1000;

async function fetchProducts({ force = false } = {}) {
  const cached = loadCache();
  if (cached && !force) return cached;

  const products = await loadProducts();
  saveCache(products);
  return products;
}

async function loadProducts() {
  try {
    const response = await fetch(DATA_FILE, { cache: 'no-store' });
    if (!response.ok) throw new Error('data_http_' + response.status);
    const data = await response.json();
    if (Array.isArray(data)) return data.map(normalizeProduct);
  } catch {}

  const response = await fetch(API_ENDPOINT);
  if (!response.ok) {
    throw new Error('api_http_' + response.status);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('api_bad_format');
  }

  return data.map(normalizeProduct);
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
  };
}

function loadCache() {
  try {
    const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!entry || !Array.isArray(entry.data)) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) return null;
    return entry.data;
  } catch {}
  return null;
}

function saveCache(products) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ data: products, timestamp: Date.now() })
    );
  } catch {}
}
