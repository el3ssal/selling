# Changelog

All notable changes to this template are documented here, following
[Keep a Changelog](https://keepachangelog.com/). No releases have been
published yet, so there are no invented version entries.

## [Unreleased]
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
