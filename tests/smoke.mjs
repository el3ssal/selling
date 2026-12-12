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
console.log('smoke: all tests passed');
