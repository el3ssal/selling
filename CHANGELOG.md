# Changelog

All notable changes to this template are documented here, following
[Keep a Changelog](https://keepachangelog.com/). No releases have been
published yet, so there are no invented version entries.

## [Unreleased]

- Formatter adopted for JS/CSS: pinned Prettier 3.10.2 config
  (`.prettierrc.json` + `.prettierignore`, code-only scope) checked
  in CI; existing JS/CSS reformatted mechanically, no behavior change.
- Test depth: I18N parity/language precedence and catalog cache
  TTL/corruption + API error handling (`tests/i18n-cache.test.mjs`).

### Added
- Stable product `id` column: product links are now `product.html?id=…`
  and survive renames/reordering. Old sheets without `id`, missing or
  duplicate ids, and legacy `?id=<index>` / `?title=` links keep working
  via an index fallback (see `documentation/sheet-contract.md`); demo
  rows with ids `demo-001`…`demo-008` in `documentation/demo-rows.tsv`.
### Fixed
- F-01: removed the empty `products.json` that was treated as a successful
  empty catalog and permanently blocked the Apps Script fallback; products
  now load live from the Google Sheet endpoint.
### Added
- Bilingual Arabic (RTL) / English UI with a language toggle.
- Per-product WhatsApp order buttons (card and detail page).
- Static CSS (Tailwind browser CDN and Google Fonts removed), CSP meta,
  OG/Twitter/canonical/hreflang meta, robots.txt and sitemap.xml.
- Fetch timeout, 15-minute validated cache, https-only `image_url`,
  hardened `google-script.gs` (generic errors, no first-sheet fallback,
  60 s cache), accessibility labels/focus/live regions.
- Bilingual README, dual MIT OR Apache-2.0 licensing, SECURITY/CONTRIBUTING/
  CODE_OF_CONDUCT/SUPPORT, issue/PR templates, Dependabot, and CI with
  link/meta checks and smoke tests.
- Site moved to `docs/` for GitHub Pages (`main:/docs`).
