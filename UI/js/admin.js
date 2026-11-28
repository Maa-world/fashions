const SHEET_CONFIG = {
  spreadsheetId: '1t8CTk9tdC0oOmhiBqREZkb-4aUApHhuuj-Z2g8wMaTw',
  gid: '234732728',
};

const DASHBOARD_CONFIG = {
  apiBaseUrl: 'http://localhost:8000',
};

let products = [];
let editingProduct = null;

const statusElement = document.getElementById('admin-status');
const tableBody = document.getElementById('product-table-body');
const modal = document.getElementById('product-modal');
const form = document.getElementById('product-form');
const searchInput = document.getElementById('admin-search');
const adminKeyInput = document.getElementById('admin-key-input');

// The key stays in this tab's memory/session only; it must never be committed or served as a static file.
adminKeyInput.value = sessionStorage.getItem('maa_admin_key') || '';
adminKeyInput.addEventListener('input', () => sessionStorage.setItem('maa_admin_key', adminKeyInput.value.trim()));

function getAdminKey() {
  return adminKeyInput.value.trim();
}

function setStatus(message, type = '') {
  statusElement.textContent = message;
  statusElement.className = `admin-status${type ? ` ${type}` : ''}`;
}

async function readProductsFromSheet() {
  if (!DASHBOARD_CONFIG.apiBaseUrl) {
    throw new Error('Dashboard backend is not configured. Contact the administrator.');
  }
  if (!getAdminKey()) throw new Error('Enter the admin key, then press Refresh.');

  const response = await fetch(`${DASHBOARD_CONFIG.apiBaseUrl}/api/admin/products`, {
    method: 'GET',
    headers: { 'x-admin-key': getAdminKey() },
    cache: 'no-store',
  });
  if (response.status === 401) throw new Error('Admin key rejected. Check the key and press Refresh.');
  if (!response.ok) throw new Error(`Dashboard backend returned status ${response.status}`);

  const result = await response.json();
  if (!result.ok) throw new Error(result.error || 'Access denied');
  if (!Array.isArray(result.products)) throw new Error('Invalid dashboard response');
  return result.products;
}

function normaliseKey(value) {
  return String(value || '').trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function formatPrice(product) {
  const value = Number(product.selling_price ?? product.price);
  return Number.isFinite(value)
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: product.currency || 'INR', maximumFractionDigits: 0 }).format(value)
    : '—';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character]);
}

function renderTable() {
  const query = String(searchInput.value || '').trim().toLowerCase();
  const visible = products.filter((product) => [product.product_code, product.id, product.product_name, product.product_type, product.category]
    .join(' ').toLowerCase().includes(query));

  tableBody.innerHTML = visible.length ? visible.map((product) => {
    const code = product.product_code || product.id || 'No code';
    return `
    <tr>
      <td>
        <div class="admin-product-name">${escapeHtml(product.product_name || 'Untitled product')}</div>
        <div class="admin-product-id">${escapeHtml(code)}</div>
      </td>
      <td>${escapeHtml(product.product_type || 'General')}</td>
      <td>${formatPrice(product)}</td>
      <td><span class="availability">${escapeHtml(product.availability || 'In Stock')}</span></td>
      <td>
        <div class="table-actions">
          <button class="table-button" type="button" data-edit-id="${escapeHtml(code)}">Edit</button>
          <button class="table-button table-button-danger" type="button" data-delete-id="${escapeHtml(code)}">Delete</button>
        </div>
      </td>
    </tr>
  `;
  }).join('') : '<tr><td colspan="5"><div class="admin-empty">No products found.</div></td></tr>';
}

async function refreshProducts() {
  setStatus('Loading products…');
  try {
    products = await readProductsFromSheet();
    renderTable();
    setStatus(`${products.length} products found.`, 'success');
  } catch (error) {
    console.error(error);
    setStatus(error.message, 'error');
  }
}

function openProductModal(product = null) {
  editingProduct = product;
  document.getElementById('product-modal-title').textContent = product ? 'Edit product' : 'Add product';
  form.reset();
  document.getElementById('product-row').value = '';

  if (product) {
    for (const [name, value] of Object.entries(product)) {
      const field = form.elements.namedItem(name);
      if (field) field.value = value;
    }
  }

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  form.elements.namedItem('product_name').focus();
}

function closeProductModal() {
  modal.hidden = true;
  document.body.style.overflow = '';
  editingProduct = null;
}

async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function saveProduct(event) {
  event.preventDefault();
  if (!DASHBOARD_CONFIG.apiBaseUrl || !getAdminKey()) {
    setStatus('Set the API URL in admin.js and enter the admin key before saving.', 'error');
    openProductModal(editingProduct);
    return;
  }

  const formData = new FormData(form);
  const product = Object.fromEntries(formData.entries());
  delete product.image_file_1;
  delete product.image_file_2;

  for (const number of [1, 2]) {
    const file = form.elements.namedItem(`image_file_${number}`).files[0];
    if (file) {
      product[`image_file_${number}`] = {
        name: file.name,
        mimeType: file.type,
        data: await fileToBase64(file),
      };
    }
  }

  setStatus('Saving product…');
  try {
    const response = await fetch(`${DASHBOARD_CONFIG.apiBaseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': getAdminKey(),
      },
      body: JSON.stringify(product),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Could not save product');

    products = result.products || [];
    renderTable();
    closeProductModal();
    setStatus('Product saved successfully.', 'success');
  } catch (error) {
    console.error(error);
    setStatus(error.message, 'error');
  }
}

async function deleteProduct(id) {
  if (!id || !window.confirm(`Delete product ${id}?`)) return;
  if (!DASHBOARD_CONFIG.apiBaseUrl || !getAdminKey()) {
    setStatus('Set the API URL in admin.js and enter the admin key before deleting.', 'error');
    return;
  }

  setStatus('Deleting product…');
  try {
    const response = await fetch(`${DASHBOARD_CONFIG.apiBaseUrl}/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': getAdminKey() },
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Could not delete product');

    products = result.products || [];
    renderTable();
    setStatus('Product deleted.', 'success');
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    const next = text[index + 1];

    if (character === '"' && quoted && next === '"') {
      value += '"';
      index++;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      row.push(value.trim());
      value = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && next === '\n') index++;
      row.push(value.trim());
      if (row.some((cell) => cell)) rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  if (value || row.length) {
    row.push(value.trim());
    if (row.some((cell) => cell)) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows.shift().map(normaliseKey);
  return rows.map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] || ''])));
}

async function importCsv(file) {
  if (!DASHBOARD_CONFIG.apiBaseUrl || !getAdminKey()) {
    setStatus('Set the API URL in admin.js and enter the admin key before importing.', 'error');
    return;
  }

  const text = await file.text();
  const imported = parseCsv(text);
  if (!imported.length) {
    setStatus('The CSV contains no product rows.', 'error');
    return;
  }

  setStatus(`Importing ${imported.length} products…`);
  const response = await fetch(`${DASHBOARD_CONFIG.apiBaseUrl}/api/products/import`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': getAdminKey(),
    },
    body: JSON.stringify({ products: imported }),
  });
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || 'Could not import products');

  products = result.products || [];
  renderTable();
  setStatus(`${imported.length} products imported.`, 'success');
}

document.getElementById('new-product-btn').addEventListener('click', () => openProductModal());
document.getElementById('refresh-btn').addEventListener('click', refreshProducts);
document.getElementById('import-csv-btn').addEventListener('click', () => document.getElementById('csv-file-input').click());
document.getElementById('csv-file-input').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) importCsv(file).catch((error) => setStatus(error.message, 'error'));
  event.target.value = '';
});
searchInput.addEventListener('input', renderTable);
form.addEventListener('submit', saveProduct);

tableBody.addEventListener('click', (event) => {
  const editButton = event.target.closest('[data-edit-id]');
  if (editButton) {
    const product = products.find((item) => (item.product_code || item.id) === editButton.dataset.editId);
    openProductModal(product);
    return;
  }

  const deleteButton = event.target.closest('[data-delete-id]');
  if (deleteButton) deleteProduct(deleteButton.dataset.deleteId);
});

modal.addEventListener('click', (event) => {
  if (event.target.closest('[data-close-modal]')) closeProductModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.hidden) closeProductModal();
});

refreshProducts();
