function doGet(e) {
  try {
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    if (values.length < 2) {
      return jsonResponse_([]);
    }

    const headers = values[0].map((h) => String(h).trim().toLowerCase());
    const products = values
      .slice(1)
      .filter((row) => row.some((cell) => String(cell).trim() !== ''))
      .map((row) => {
        const product = {};
        headers.forEach((header, index) => {
          product[header] = row[index];
        });
        return normalizeProduct_(product);
      });

    const idFilter = e && e.parameter && e.parameter.id;
    const result = idFilter
      ? products.filter((p) => String(p.id) === String(idFilter))
      : products;

    return jsonResponse_(result);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const named = spreadsheet.getSheetByName('products');
  return named || spreadsheet.getSheets()[0];
}

function normalizeProduct_(raw) {
  return {
    id: String(raw.id !== undefined ? raw.id : '').trim(),
    title: String(raw.title !== undefined ? raw.title : '').trim(),
    category: String(raw.category !== undefined ? raw.category : '').trim(),
    short_description: String(raw.short_description !== undefined ? raw.short_description : '').trim(),
    full_description: String(raw.full_description !== undefined ? raw.full_description : '').trim(),
    price: String(raw.price !== undefined ? raw.price : '').trim(),
    image_url: String(raw.image_url !== undefined ? raw.image_url : '').trim(),
    is_available: toBoolean_(raw.is_available),
  };
}

function toBoolean_(value) {
  if (value === true || value === 1 || value === '1') return true;
  if (value === false || value === 0 || value === '0') return false;
  return String(value === undefined ? '' : value).trim().toUpperCase() === 'TRUE';
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
