# Sheet & Apps Script contract

## Sheet
- Tab name: exactly `products` (the script never falls back to another tab).
- Header row, lower-case names: `id`, `title`, `category`,
  `short_description`, `full_description`, `price`, `image_url`. Extra
  columns are ignored. Demo rows with ids `demo-001`…`demo-008`:
  [`demo-rows.tsv`](demo-rows.tsv) (paste at `A1`).
- `id` is the stable product key used in links (`product.html?id=…`):
  a trimmed string, unique per product, never changed or reused once
  shared. Avoid purely numeric ids — lookup tries the stable id before
  the legacy index, so a numeric id shadows that legacy index link.
- Rows with an empty `title` are skipped. `image_url` must start with
  `https://` or it is dropped server- and client-side.

## Endpoint
- `google-script.gs` exposes a read-only `doGet` returning a JSON array of
  objects with only the seven whitelisted fields (`id` included, passed
  through as a trimmed string), cached 60 s in CacheService.
- Errors return a generic `{"error":"unavailable"}` — no internal details.
- Deploy: Web App, execute as owner, access "anyone". After **every** script
  edit, deploy a **new version**; editing alone does not update the live URL.
- Verify from a signed-out browser that the `/exec` URL returns the demo rows.

## Client
- `docs/js/api.js`: `API_ENDPOINT` (the `/exec` URL), `WHATSAPP_NUMBER`
  (demo placeholder `201000000000` — replace it, and the matching footer
  call/WhatsApp links in `docs/index.html`/`docs/product.html`, with your
  own number), 12 s fetch timeout, 15-minute localStorage cache (retry
  bypasses it).
- There is deliberately no static `products.json`: an empty file once masked
  the live endpoint (F-01) and left the catalog empty.

## Product links & backward compatibility
- Cards and WhatsApp order messages link to `product.html?id=<id>` using
  the stable id.
- Detail lookup order (`findProduct` in `docs/js/api.js`): stable `id`
  first, then legacy `?id=<index>` (position in the served list), then
  legacy `?title=` links.
- Missing `id` column / empty `id` cells (old sheets): the client falls
  back to the product's index as its id, so the catalog and old index
  links keep working. Duplicate ids: the first product keeps the id,
  later duplicates fall back to their index (`legacy-<index>` if that
  would collide with a stable id). Fix duplicates in the sheet — links
  to a duplicated id open the first match.
- Adding the `id` column to an existing sheet is safe in either order:
  the old script ignores the extra column, and the new script returns an
  empty `id` until the column exists. Redeploy a new Apps Script version
  after updating `google-script.gs`, or the live endpoint keeps stripping
  `id` (the old whitelist) and links stay index-based.
