# Sheet & Apps Script contract

## Sheet
- Tab name: exactly `products` (the script never falls back to another tab).
- Header row, lower-case names: `title`, `category`, `short_description`,
  `full_description`, `price`, `image_url`. Extra columns are ignored.
- Rows with an empty `title` are skipped. `image_url` must start with
  `https://` or it is dropped server- and client-side.

## Endpoint
- `google-script.gs` exposes a read-only `doGet` returning a JSON array of
  objects with only the six whitelisted fields, cached 60 s in CacheService.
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
