// Depth tests: bilingual string parity, language selection precedence,
// order-message wording, and catalog cache TTL/corruption handling.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

function loadI18n({ search = '', stored = null } = {}) {
  const ctx = vm.createContext({
    console,
    URLSearchParams,
    location: { search },
    localStorage: { getItem: () => stored, setItem: () => {} },
    navigator: {},
    window: { addEventListener: () => {} },
  });
  vm.runInContext(read('docs/js/i18n.js') + ';globalThis.__x = { I18N, t };', ctx);
  return ctx.__x;
}

// AR/EN parity: same keys, non-empty strings, correct directions.
const { I18N } = loadI18n();
assert.deepStrictEqual(Object.keys(I18N.ar).sort(), Object.keys(I18N.en).sort());
assert.strictEqual(I18N.ar.dir, 'rtl');
assert.strictEqual(I18N.en.dir, 'ltr');
for (const lang of ['ar', 'en'])
  for (const [key, value] of Object.entries(I18N[lang]))
    if (typeof value === 'string') assert.ok(value.trim(), `${lang}.${key} empty`);

// Order message includes title, price (only when present) and URL.
assert.ok(I18N.en.orderMsg('Widget', '5', 'https://x.test/p').includes('Widget'));
assert.ok(I18N.en.orderMsg('Widget', '5', 'https://x.test/p').includes('Price: 5 EGP'));
assert.ok(!I18N.en.orderMsg('Widget', '', 'https://x.test/p').includes('Price:'));
assert.ok(I18N.ar.orderMsg('منتج', '', 'https://x.test/p').includes('منتج'));

// Language precedence: ?lang= beats stored choice beats Arabic default;
// invalid values fall through instead of breaking the UI.
assert.strictEqual(loadI18n({ search: '?lang=en', stored: 'ar' }).t('dir'), 'ltr');
assert.strictEqual(loadI18n({ search: '', stored: 'en' }).t('dir'), 'ltr');
assert.strictEqual(loadI18n({ search: '?lang=fr', stored: 'xx' }).t('dir'), 'rtl');
assert.strictEqual(loadI18n().t('dir'), 'rtl');

// Catalog cache: fresh entry served without network; expired, corrupt,
// or shape-mismatched entries are ignored (refetch path).
const store = new Map();
const ctx = vm.createContext({
  console,
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  location: { href: 'https://el3ssal.github.io/selling/index.html', search: '' },
  localStorage: {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  },
  I18N,
  currentLang: 'en',
  fetch: async () => {
    throw new Error('network must not be called for a fresh cache');
  },
});
vm.runInContext(read('docs/js/api.js'), ctx);
const KEY = 'catalog_cache_v6';
store.set(KEY, JSON.stringify({ data: [{ id: 'a', title: 'Cached' }], timestamp: Date.now() }));
assert.strictEqual((await ctx.fetchProducts())[0].title, 'Cached');
store.set(
  KEY,
  JSON.stringify({ data: [{ id: 'a', title: 'Stale' }], timestamp: Date.now() - 16 * 60 * 1000 }),
);
await assert.rejects(() => ctx.fetchProducts(), /network must not be called/);
store.set(KEY, '{corrupt json');
await assert.rejects(() => ctx.fetchProducts(), /network must not be called/);
store.set(KEY, JSON.stringify({ data: [{ title: '' }], timestamp: Date.now() }));
await assert.rejects(() => ctx.fetchProducts(), /network must not be called/);

// HTTP and payload-shape errors surface as typed failures, not empty catalogs.
ctx.fetch = async () => ({ ok: false, status: 503, json: async () => [] });
await assert.rejects(() => ctx.fetchProducts({ force: true }), /api_http_503/);
ctx.fetch = async () => ({ ok: true, status: 200, json: async () => ({ nope: true }) });
await assert.rejects(() => ctx.fetchProducts({ force: true }), /api_bad_format/);

console.log('i18n/cache tests OK');
