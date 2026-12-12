/**
 * Read-only product feed for the demo catalog template.
 * Reads the "products" sheet and returns a whitelisted JSON array.
 * Deploy as a Web App (execute as owner, access: anyone) and put the
 * /exec URL in docs/js/api.js (API_ENDPOINT). Redeploy a NEW version
 * after every edit here, or the live endpoint keeps serving old code.
 */
var CACHE_SECONDS = 60;

function doGet(e) {
  try {
    var cache = CacheService.getScriptCache();
    var cached = cache.get('products_json');
    if (cached) return jsonResponse_(cached);

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('products');
    if (!sheet) return jsonResponse_(JSON.stringify([])); // never fall back to another sheet

    var values = sheet.getDataRange().getValues();
    if (values.length < 2) return jsonResponse_(JSON.stringify([]));

    var headers = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var products = values.slice(1)
      .filter(function (row) { return row.some(function (c) { return String(c).trim() !== ''; }); })
      .map(function (row) {
        var raw = {};
        headers.forEach(function (header, i) { raw[header] = row[i]; });
        return normalizeProduct_(raw);
      })
      .filter(function (p) { return p.title !== ''; });

    var body = JSON.stringify(products);
    try { cache.put('products_json', body, CACHE_SECONDS); } catch (err) {}
    return jsonResponse_(body);
  } catch (err) {
    // Generic error only: never leak internal messages to visitors.
    return jsonResponse_(JSON.stringify({ error: 'unavailable' }));
  }
}

function normalizeProduct_(raw) {
  function field(name) { return String(raw[name] !== undefined ? raw[name] : '').trim(); }
  var image = field('image_url');
  if (image && image.indexOf('https://') !== 0) image = ''; // https images only
  return {
    // Stable product id from the sheet's `id` column (trimmed string; may be
    // empty on old sheets). Uniqueness/missing-id fallback is handled by the
    // client (docs/js/api.js normalizeProducts), so this stays a pass-through.
    id: field('id'),
    title: field('title'),
    category: field('category'),
    short_description: field('short_description'),
    full_description: field('full_description'),
    price: field('price'),
    image_url: image
  };
}

function jsonResponse_(body) {
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
