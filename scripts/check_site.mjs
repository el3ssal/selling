// Link/meta/security checks for the static catalog. No dependencies.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
let failures = 0;
const fail = (m) => { console.error('FAIL', m); failures++; };
const read = (p) => readFileSync(join(root, p), 'utf8');

for (const p of ['docs/index.html','docs/product.html','docs/css/styles.css','docs/js/i18n.js',
  'docs/js/api.js','docs/js/app.js','docs/js/detail.js','docs/manifest.webmanifest','docs/icon.png',
  'docs/.nojekyll','docs/robots.txt','docs/sitemap.xml','README.md','LICENSE-MIT','LICENSE-APACHE',
  'SECURITY.md','CONTRIBUTING.md','CODE_OF_CONDUCT.md','SUPPORT.md','CHANGELOG.md',
  '.github/dependabot.yml','.github/workflows/ci.yml','documentation/sheet-contract.md','google-script.gs'])
  if (!existsSync(join(root, p))) fail('missing ' + p);
if (existsSync(join(docs, 'products.json')) || existsSync(join(root, 'products.json')))
  fail('products.json must not exist (F-01: empty file blocks Apps Script)');

for (const page of ['docs/index.html', 'docs/product.html']) {
  const html = read(page);
  for (const needle of ['rel="canonical"','property="og:title"','property="og:description"',
    'name="twitter:card"','name="description"','hreflang="ar"','hreflang="en"',
    'Content-Security-Policy','id="lang-toggle"','<noscript>','css/styles.css','js/i18n.js','js/api.js'])
    if (!html.includes(needle)) fail(page + ' missing ' + needle);
  for (const banned of ['tailwindcss','fonts.googleapis.com','onerror=','onclick=','donate','FUNDING'])
    if (html.toLowerCase().includes(banned.toLowerCase())) fail(page + ' contains banned ' + banned);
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
const api = read('docs/js/api.js');
for (const needle of ['AbortController','safeImageUrl',"parsed.protocol === 'https:'",'escapeHtml','whatsappOrderUrl','CACHE_TTL'])
  if (!api.includes(needle)) fail('api.js missing ' + needle);
if (/fetch\([^)]*products\.json|DATA_FILE/.test(api)) fail('api.js still fetches products.json');
const gs = read('google-script.gs');
if (gs.includes('getSheets()[0]')) fail('google-script.gs falls back to first sheet');
if (/error:\s*String\(err\)/.test(gs)) fail('google-script.gs leaks internal errors');
const ci = read('.github/workflows/ci.yml');
if (!/actions\/checkout@[0-9a-f]{40}/.test(ci) || !/actions\/setup-node@[0-9a-f]{40}/.test(ci))
  fail('CI actions must be SHA-pinned');
if (!ci.includes('contents: read')) fail('CI must be read-only');
try { JSON.parse(read('docs/manifest.webmanifest')); } catch { fail('manifest is not valid JSON'); }
const readme = read('README.md');
for (const needle of ['template/demo','قالب','Google Sheet','MIT','Apache-2.0','not a live store'])
  if (!readme.includes(needle)) fail('README missing ' + needle);
if (failures) { console.error(failures + ' check(s) failed'); process.exit(1); }
console.log('check_site: all checks passed');
