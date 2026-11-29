const SHEET_ID = '1t8CTk9tdC0oOmhiBqREZkb-4aUApHhuuj-Z2g8wMaTw';
const SHEET_NAME = 'Products';
const ORDERS_SHEET_NAME = 'Orders';
// Orders hold customer PII: use a private spreadsheet that is never shared by link.
const ORDERS_SPREADSHEET_ID = '1nlYw9FrdpOrWNvXOOEc0JxIIA25YSr7S-08KJfgN62I';
const DRIVE_FOLDER_ID = '';
const ALLOWED_EMAILS = ['maacollections2025@gmail.com'];

const HEADERS = [
  'id','category','subcategory','product_type','product_name','price','currency','short_description',
  'image_url_1','image_url_2','image_url_3','image_url_4','video_url_1','video_url_2',
  'availability','featured','whatsapp_message','sort_order'
];

const ORDER_HEADERS = [
  'order_reference','customer_name','customer_phone','delivery_flat','delivery_street','delivery_city','delivery_state','delivery_country','delivery_pincode','delivery_address','order_notes',
  'items','order_total','status','created_at','payment_status','payment_method','payment_reference','payment_date','delivery_status','delivery_note','payment_note'
];

function isAuthorized() {
  const email = Session.getActiveUser().getEmail();
  return !!email && (ALLOWED_EMAILS.includes(email) || ALLOWED_EMAILS.includes('*'));
}

function doGet() {
  if (!isAuthorized()) return jsonResponse({ ok: false, error: 'Access denied' });
  return jsonResponse({ ok: true, products: getProducts() });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    if (!isAuthorized()) return jsonResponse({ ok: false, error: 'Access denied' });

    if (body.action === 'saveOrder') return jsonResponse(saveOrder(body.order));
    if (body.action === 'save') return jsonResponse(saveProduct(body.product));
    if (body.action === 'delete') return jsonResponse(deleteProduct(body.id));
    if (body.action === 'import') return jsonResponse(importProducts(body.products));

    return jsonResponse({ ok: false, error: 'Unknown action' });
  } catch (error) {
    return jsonResponse({ ok: false, error: error.message });
  }
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (firstRow.every(value => !String(value).trim())) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  return sheet;
}

function getProducts() {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values.shift().map(normaliseHeader);
  return values.filter(row => row.some(value => String(value).trim())).map(row => {
    const product = {};
    headers.forEach((header, index) => product[header] = row[index]);
    return product;
  });
}

function saveProduct(product) {
  if (!product.product_code && product.id) product.product_code = product.id;
  if (!product.id) product.id = product.product_code;
  if (!product.selling_price && product.price) product.selling_price = product.price;
  if (!product.price && product.selling_price) product.price = product.selling_price;
  if (!product.product_code || !product.product_name) {
    throw new Error('Product code and name are required');
  }

  if (product.image_file_1) {
    product.image_url_1 = uploadImage(product.image_file_1);
  }
  if (product.image_file_2) {
    product.image_url_2 = uploadImage(product.image_file_2);
  }

  const sheet = getSheet();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(normaliseHeader);
  const values = sheet.getDataRange().getValues();
  const codeIndex = headers.indexOf('product_code');
  const idIndex = headers.indexOf('id');
  let rowIndex = -1;

  for (let row = 1; row < values.length; row++) {
    const existingCode = codeIndex >= 0 ? String(values[row][codeIndex]).trim() : '';
    const existingId = idIndex >= 0 ? String(values[row][idIndex]).trim() : '';
    if (existingCode === String(product.product_code).trim() || existingId === String(product.id).trim()) {
      rowIndex = row + 1;
      break;
    }
  }

  const rowValues = headers.map(header => {
    const value = product[header];
    return value === undefined || value === null ? '' : value;
  });

  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return { ok: true, products: getProducts() };
}

function deleteProduct(code) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(normaliseHeader);
  const codeIndex = headers.indexOf('product_code');
  const idIndex = headers.indexOf('id');

  for (let row = values.length - 1; row >= 1; row--) {
    const existingCode = codeIndex >= 0 ? String(values[row][codeIndex]).trim() : '';
    const existingId = idIndex >= 0 ? String(values[row][idIndex]).trim() : '';
    if (existingCode === String(code).trim() || existingId === String(code).trim()) {
      sheet.deleteRow(row + 1);
    }
  }

  return { ok: true, products: getProducts() };
}

function importProducts(products) {
  if (!Array.isArray(products)) throw new Error('No products received');
  products.forEach(saveProduct);
  return { ok: true, products: getProducts() };
}

function uploadImage(file) {
  if (!file || !file.data || !file.name) return '';
  const bytes = Utilities.base64Decode(file.data);
  const blob = Utilities.newBlob(bytes, file.mimeType || 'image/jpeg', file.name);
  const folder = DRIVE_FOLDER_ID
    ? DriveApp.getFolderById(DRIVE_FOLDER_ID)
    : DriveApp.getRootFolder();
  const created = folder.createFile(blob);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + created.getId() + '=w1200';
}

function getOrdersSheet() {
  if (!ORDERS_SPREADSHEET_ID) throw new Error('ORDERS_SPREADSHEET_ID is not configured');
  const spreadsheet = SpreadsheetApp.openById(ORDERS_SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(ORDERS_SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(ORDERS_SHEET_NAME);

  const firstRow = sheet.getRange(1, 1, 1, ORDER_HEADERS.length).getValues()[0];
  if (firstRow.every(value => !String(value).trim())) {
    sheet.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS]);
  }
  return sheet;
}

function saveOrder(order) {
  if (!order || !order.order_reference || !order.customer_name || !order.customer_phone || !order.delivery_address) {
    throw new Error('Customer and delivery details are required');
  }

  const fieldLimits = {
    order_reference: 80,
    customer_name: 120,
    customer_phone: 30,
    delivery_address: 1000,
    order_notes: 2000,
    items: 30000,
  };
  Object.keys(fieldLimits).forEach((header) => {
    const value = order[header];
    if (value !== undefined && value !== null && (typeof value !== 'string' || value.length > fieldLimits[header])) {
      throw new Error('Invalid or oversized order field: ' + header);
    }
  });

  const trustedOrder = Object.assign({}, order, {
    status: 'New Order',
    payment_status: 'Payment Pending',
    delivery_status: 'Pending',
    created_at: new Date().toISOString(),
    payment_method: '',
    payment_reference: '',
    payment_date: '',
    delivery_note: '',
    payment_note: '',
  });
  const sheet = getOrdersSheet();
  const values = ORDER_HEADERS.map((header) => {
    const value = trustedOrder[header];
    if (value === undefined || value === null) return '';
    return typeof value === 'string' && /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  });
  sheet.appendRow(values);
  return { ok: true, recorded: true, order_reference: order.order_reference };
}

function normaliseHeader(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
