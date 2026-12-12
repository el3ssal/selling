// Smoke tests for escaping / normalization / image-url validation.
// Loads docs/js/api.js in a vm with browser stubs.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const store = new Map();
const ctx = vm.createContext({
  console, URL, AbortController, setTimeout, clearTimeout,
  location: { href: 'https://el3ssal.github.io/selling/index.html', search: '' },
  localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  I18N: { ar: { orderMsg: (t,p,u) => t+'|'+p+'|'+u }, en: { orderMsg: (t,p,u) => t+'|'+p+'|'+u } },
  currentLang: 'en',
});
vm.runInContext(readFileSync(join(root, 'docs/js/api.js'), 'utf8'), ctx);

assert.strictEqual(ctx.escapeHtml('<a href="x">\'&</a>'),
  '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;');
assert.strictEqual(ctx.safeImageUrl('https://example.com/a.png'), 'https://example.com/a.png');
assert.strictEqual(ctx.safeImageUrl('http://example.com/a.png'), '');
assert.strictEqual(ctx.safeImageUrl('javascript:alert(1)'), '');
assert.strictEqual(ctx.safeImageUrl('data:image/png;base64,xx'), '');
assert.strictEqual(ctx.safeImageUrl('not a url'), '');
const p = ctx.normalizeProduct({ title: '  <b>X</b> ', price: 10, image_url: 'javascript:alert(1)', extra: 'drop' });
assert.strictEqual(p.title, '<b>X</b>');           // kept as text, escaped at render
assert.strictEqual(p.image_url, '');
assert.strictEqual('extra' in p, false);            // whitelist only
assert.deepStrictEqual(ctx.normalizeProduct(null).title, '');
const wa = ctx.whatsappOrderUrl({ title: 'A & B', price: '5' }, 'en');
assert.ok(wa.startsWith('https://wa.me/201000000000?text='));
assert.ok(decodeURIComponent(wa).includes('A & B|5|https://el3ssal.github.io/selling/product.html?title=A%20%26%20B'));
const waId = ctx.whatsappOrderUrl({ id: 'demo-001', title: 'A & B', price: '5' }, 'en');
assert.ok(waId.startsWith('https://wa.me/201000000000?text='));
assert.ok(decodeURIComponent(waId).includes('A & B|5|https://el3ssal.github.io/selling/product.html?id=demo-001'));
// --- Stable id: normalization, fallback, duplicates, lookup order ---
assert.strictEqual(ctx.normalizeProduct({ id: '  demo-001 ', title: 'X' }).id, 'demo-001');
assert.strictEqual(ctx.normalizeProduct({ id: 7, title: 'X' }).id, '7'); // sheet numbers
assert.strictEqual(ctx.normalizeProduct({ title: 'X' }).id, '');          // old sheet/API
const idsOf = (rows) => Array.from(ctx.normalizeProducts(rows), (p) => p.id).join(',');
assert.strictEqual(idsOf([{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }]), 'a,b');
assert.strictEqual(idsOf([{ title: 'A' }, { title: 'B' }]), '0,1');        // legacy index fallback
assert.strictEqual(idsOf([{ id: 'x', title: 'A' }, { id: 'x', title: 'B' }, { id: ' ', title: 'C' }]),
  'x,1,2');                                                                 // duplicate/blank fall back
assert.strictEqual(idsOf([{ id: '1', title: 'A' }, { title: 'B' }]),
  '1,legacy-1');                                                            // numeric id collision avoided
assert.strictEqual(idsOf([{ id: 'a', title: '' }, { title: 'B' }]), '0');   // title-less rows dropped first
const catalog = ctx.normalizeProducts([
  { id: 'demo-001', title: 'First' }, { id: 'demo-002', title: 'Second' }, { title: 'Third' }]);
assert.strictEqual(ctx.findProduct(catalog, { id: 'demo-002' }).title, 'Second'); // stable id
assert.strictEqual(ctx.findProduct(catalog, { id: ' demo-001 ' }).title, 'First'); // trimmed
assert.strictEqual(ctx.findProduct(catalog, { id: '2' }).title, 'Third');   // legacy ?id=<index>
assert.strictEqual(ctx.findProduct(catalog, { id: '0' }).title, 'First');   // legacy index, no stable '0'
assert.strictEqual(ctx.findProduct(catalog, { title: 'Second' }).id, 'demo-002'); // legacy ?title=
assert.strictEqual(ctx.findProduct(catalog, { id: 'nope', title: 'First' }).id, 'demo-001');
assert.strictEqual(ctx.findProduct(catalog, { id: '99' }), null);
assert.strictEqual(ctx.findProduct(catalog, {}), null);
// A numeric stable id wins over the legacy index for that position.
const numeric = ctx.normalizeProducts([{ title: 'A' }, { id: '0', title: 'B' }]);
assert.strictEqual(ctx.findProduct(numeric, { id: '0' }).title, 'B');
// End to end through fetchProducts/getProductById with a stubbed endpoint.
ctx.fetch = async () => ({ ok: true, json: async () => [
  { id: 'demo-001', title: 'First' }, { title: 'Second' }] });
assert.strictEqual((await ctx.getProductById('demo-001', { force: true })).title, 'First');
assert.strictEqual((await ctx.getProductById('1', { force: true })).title, 'Second');
assert.strictEqual((await ctx.getProduct({ title: 'Second' }, { force: true })).id, '1');
console.log('smoke: all tests passed');
