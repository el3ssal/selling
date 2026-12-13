<p align="center"><img src="docs/icon.svg" alt="Selling template icon" width="96" height="96"></p>

# MY STORE — Demo Catalog Template / قالب كتالوج تجريبي

[![CI](https://github.com/el3ssal/selling/actions/workflows/ci.yml/badge.svg)](https://github.com/el3ssal/selling/actions/workflows/ci.yml)
[![License: MIT OR Apache-2.0](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue.svg)](#license--الترخيص)

**English** — A static Arabic/English (RTL/LTR) product-catalog **template/demo**. Products live in a Google Sheet and are served read-only by a Google Apps Script `doGet` endpoint; the site is plain HTML/CSS/JS on GitHub Pages (`main:/docs`), with search, category filtering, a product page, and a per-product WhatsApp order button. It is **not a live store**: shown products and phone numbers are demo data.

**العربية** — قالب/تجربة كتالوج منتجات ثابت بالعربي والإنجليزي (RTL/LTR). المنتجات موجودة في Google Sheet وبتتقدم للقراءة بس عن طريق Apps Script `doGet`، والموقع HTML/CSS/JS بسيط على GitHub Pages (`main:/docs`)، فيه بحث وفلترة بالفئات وصفحة منتج وزر طلب واتساب لكل منتج. ده **مش متجر شغال**: المنتجات وأرقام التواصل المعروضة بيانات تجريبية.

Live demo / التجربة الحية: https://el3ssal.github.io/selling/

![Screenshot of the live demo catalog with labelled demo products — لقطة من الكتالوج التجريبي الحي بمنتجات تجريبية مُعلَّمة](assets/screenshot.png)

## Features / المميزات

- Bilingual UI with a language toggle (Arabic RTL default, English LTR) / واجهة ثنائية اللغة بمفتاح تبديل (العربي RTL افتراضيًا)
- Products from a Google Sheet — edit the sheet, no redeploy / المنتجات من الشيت مباشرة من غير إعادة نشر
- Search + category filter, product detail page with stable `?id=` links / بحث وفلترة وصفحة تفاصيل بروابط ثابتة
- Per-product WhatsApp order link with name, price, and product URL prefilled / زر طلب واتساب لكل منتج بالنص جاهز
- No build step, no runtime CDN, system fonts / من غير build ولا CDN وقت التشغيل، خطوط نظام
- XSS-escaped rendering, https-only product images, fetch timeout, 15-minute cache / حماية XSS وصور https بس ومهلة جلب وكاش 15 دقيقة

## Sheet contract / عقد الشيت

Create a sheet tab named exactly `products` with this header row (order can vary; extra columns are ignored — only these seven fields are ever returned). Ready-to-paste demo rows: [`documentation/demo-rows.tsv`](documentation/demo-rows.tsv):

| Column | Meaning |
|---|---|
| `id` | Stable product id — the product-page key (`product.html?id=…`); unique, never change or reuse it (see below) |
| `title` | Product name (required) |
| `category` | Category label |
| `short_description` | Card text |
| `full_description` | Detail-page text |
| `price` | Price as text, shown with EGP/جنيه |
| `image_url` | `https://` image URL (other schemes are dropped) |

## Setup / الإعداد

1. Copy the sheet structure above into your own Google Sheet.
2. Extensions → Apps Script: paste [`google-script.gs`](google-script.gs), deploy as a Web App (execute as: you; access: anyone), copy the `/exec` URL. **Redeploy a new version after every script edit.**
3. Put that URL in `API_ENDPOINT` in [`docs/js/api.js`](docs/js/api.js), and replace the demo placeholder number `201000000000` with your own number: `WHATSAPP_NUMBER` in `docs/js/api.js` plus the footer call/WhatsApp links in `docs/index.html` and `docs/product.html` (shown as `01000000000`). The placeholder is not a real number — orders will not reach anyone until you replace it.
4. Publish `docs/` (GitHub Pages: branch `main`, folder `/docs`) or serve it with any static host: `python3 -m http.server -d docs`.
5. More detail: [`documentation/sheet-contract.md`](documentation/sheet-contract.md).

## Limits / الحدود

- Products are client-rendered, so search engines do not index individual products; `robots.txt`/`sitemap.xml` cover only the two static pages.
- Product images are hotlinked from the sheet URLs: the image host sees visitor IPs, and broken/changed links show a placeholder.
- The Apps Script endpoint is public and read-only; anyone with the URL can read the whitelisted product fields. Do not put private data in the sheet.
- The `id` column is the product key: keep it unique and stable — renaming a
  product is safe, but changing or reusing an `id` breaks/misdirects old
  links. Avoid purely numeric ids (they shadow legacy index links). Old
  sheets without an `id` column still work: products fall back to their
  row index, duplicate/missing ids fall back the same way, and old
  `?id=<index>` and `?title=` links still open the product.

## Contributing / المساهمة

See [CONTRIBUTING.md](CONTRIBUTING.md). Never commit real product/customer data. / متدخلش بيانات منتجات أو عملاء حقيقية في الريبو.

## License / الترخيص

The template **code** is dual-licensed under [MIT](LICENSE-MIT) OR [Apache-2.0](LICENSE-APACHE), at your option. Demo product data and images in the sheet are not covered by this license.
كود القالب مرخّص ترخيص مزدوج MIT أو Apache-2.0 حسب اختيارك، وبيانات/صور الشيت التجريبية مش مشمولة بالترخيص.
