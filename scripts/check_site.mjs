// Link/meta/security checks for the static catalog. No dependencies.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
let failures = 0;
const fail = (m) => {
  console.error('FAIL', m);
  failures++;
};
const read = (p) => readFileSync(join(root, p), 'utf8');

for (const p of [
  'docs/index.html',
  'docs/product.html',
  'docs/css/styles.css',
  'docs/js/i18n.js',
  'docs/js/api.js',
  'docs/js/app.js',
  'docs/js/detail.js',
  'docs/manifest.webmanifest',
  'docs/icon.png',
  'docs/sw.js',
  'docs/fonts/cairo-400-arabic.woff2',
  'docs/fonts/cairo-400-latin.woff2',
  'docs/.nojekyll',
  'docs/robots.txt',
  'docs/sitemap.xml',
  'README.md',
  'LICENSE-MIT',
  'LICENSE-APACHE',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'CODE_OF_CONDUCT.md',
  'SUPPORT.md',
  'CHANGELOG.md',
  '.github/dependabot.yml',
  '.github/workflows/ci.yml',
  'documentation/sheet-contract.md',
  'documentation/demo-rows.tsv',
  'google-script.gs',
])
  if (!existsSync(join(root, p))) fail('missing ' + p);
if (existsSync(join(docs, 'products.json')) || existsSync(join(root, 'products.json')))
  fail('products.json must not exist (F-01: empty file blocks Apps Script)');

for (const page of ['docs/index.html', 'docs/product.html']) {
  const html = read(page);
  for (const needle of [
    'rel="canonical"',
    'property="og:title"',
    'property="og:description"',
    'name="twitter:card"',
    'name="description"',
    'hreflang="ar"',
    'hreflang="en"',
    'Content-Security-Policy',
    'id="lang-toggle"',
    '<noscript>',
    'css/styles.css',
    'js/i18n.js',
    'js/api.js',
  ])
    if (!html.includes(needle)) fail(page + ' missing ' + needle);
  for (const banned of [
    'tailwindcss',
    'fonts.googleapis.com',
    'onerror=',
    'onclick=',
    'donate',
    'FUNDING',
  ])
    if (html.toLowerCase().includes(banned.toLowerCase()))
      fail(page + ' contains banned ' + banned);
  // every relative href/src resolves inside docs/
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const ref = m[1].split('?')[0];
    if (/^(https?:|tel:|mailto:|data:)/.test(ref)) continue;
    if (!existsSync(join(docs, ref))) fail(page + ' broken relative ref ' + m[1]);
  }
}
// Demo-number guard: the only phone literal allowed anywhere in the site is
// the clearly-fake placeholder; a real number must never ship in the demo.
for (const p of ['docs/index.html', 'docs/product.html', 'docs/js/api.js']) {
  for (const m of read(p).matchAll(/(?<!\d)(?:201\d{9}|01\d{9})(?!\d)/g))
    if (m[0] !== '201000000000' && m[0] !== '01000000000')
      fail(p + ' contains a non-placeholder phone number (demo must use 201000000000)');
}
// SEL-54: shared head/footer fragments must not drift between the two pages.
const pages = ['docs/index.html', 'docs/product.html'].map(read);
for (const needle of ['Content-Security-Policy', 'theme-color', 'manifest.webmanifest', 'icon.png'])
  if (pages.some((h) => !h.includes(needle))) fail('head fragment drift: ' + needle);
const footerOf = (h) =>
  (h.match(/<footer[\s\S]*?<\/footer>/) || [''])[0]
    .replace(/wrap(-narrow)?/g, 'wrap')
    .replace(/\s+/g, ' ');
if (footerOf(pages[0]) !== footerOf(pages[1]))
  fail('footer drift between index.html and product.html');
const api = read('docs/js/api.js');
for (const needle of [
  'AbortController',
  'safeImageUrl',
  "parsed.protocol === 'https:'",
  'escapeHtml',
  'whatsappOrderUrl',
  'CACHE_TTL',
  'normalizeProducts',
  'findProduct',
  'getProductById',
  "'product.html?' + query",
])
  if (!api.includes(needle)) fail('api.js missing ' + needle);
// Stable-id links: cards link by id, detail reads id (title only as legacy).
const app = read('docs/js/app.js');
if (!app.includes("'product.html?id=' + encodeURIComponent(product.id)"))
  fail('app.js product links must use the stable id');
if (app.includes('product.html?title=')) fail('app.js still links by title');
const detail = read('docs/js/detail.js');
if (!detail.includes("params.get('id')") || !detail.includes('getProduct({ id, title }'))
  fail('detail.js must look up by id first, then legacy title');
if (/fetch\([^)]*products\.json|DATA_FILE/.test(api)) fail('api.js still fetches products.json');
const gs = read('google-script.gs');
if (gs.includes('getSheets()[0]')) fail('google-script.gs falls back to first sheet');
if (!gs.includes("id: field('id')")) fail('google-script.gs must whitelist the stable id field');
if (/error:\s*String\(err\)/.test(gs)) fail('google-script.gs leaks internal errors');
const ci = read('.github/workflows/ci.yml');
if (!/actions\/checkout@[0-9a-f]{40}/.test(ci) || !/actions\/setup-node@[0-9a-f]{40}/.test(ci))
  fail('CI actions must be SHA-pinned');
if (!ci.includes('contents: read')) fail('CI must be read-only');
try {
  JSON.parse(read('docs/manifest.webmanifest'));
} catch {
  fail('manifest is not valid JSON');
}
const readme = read('README.md');
for (const needle of [
  'template/demo',
  'قالب',
  'Google Sheet',
  'MIT',
  'Apache-2.0',
  'not a live store',
  '`id`',
  'demo-rows.tsv',
])
  if (!readme.includes(needle)) fail('README missing ' + needle);
const contract = read('documentation/sheet-contract.md');
for (const needle of ['`id`', 'demo-001', 'legacy'])
  if (!contract.includes(needle)) fail('sheet-contract.md missing ' + needle);
// Demo rows: id is the first column, demo-001..demo-008, all unique.
const demoRows = read('documentation/demo-rows.tsv')
  .trimEnd()
  .split('\n')
  .map((line) => line.split('\t'));
if (demoRows[0][0] !== 'id' || demoRows[0][1] !== 'title')
  fail('demo-rows.tsv header must start with id, title');
const demoIds = demoRows.slice(1).map((row) => row[0]);
const expectedIds = Array.from({ length: 8 }, (_, i) => 'demo-00' + (i + 1));
if (demoIds.join(',') !== expectedIds.join(','))
  fail('demo-rows.tsv ids must be demo-001..demo-008 in order, got ' + demoIds.join(','));
if (failures) {
  console.error(failures + ' check(s) failed');
  process.exit(1);
}
console.log('check_site: all checks passed');
