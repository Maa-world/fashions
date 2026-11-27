const CART_KEY = 'maa-fashions-cart';
const WHATSAPP_NUMBER = '919059810708';
const PAYMENT_QR_URL = '/UI/assets/payment-qr.svg';

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch (_) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(product, quantity = 1) {
  const code = product.product_code || product.id;
  if (!code) return;

  const cart = getCart();
  const existing = cart.find((item) => item.productCode === code);
  if (existing) {
    existing.quantity += Math.max(1, Number(quantity) || 1);
  } else {
    cart.push({
      productCode: code,
      name: product.product_name,
      price: Number(product.selling_price ?? (product.price || 0)),
      quantity: Math.max(1, Number(quantity) || 1),
      image: getCartProductImage(product),
      availability: product.availability || 'In Stock',
    });
  }
  saveCart(cart);
}

function getCartProductImage(product) {
  const keys = ['image_url_1', 'image_url_2', 'image_url_3', 'image_url_4'];
  const image = keys.map((key) => product[key]).find((url) => typeof url === 'string' && url.trim());
  return image || '';
}

function removeFromCart(productCode) {
  saveCart(getCart().filter((item) => item.productCode !== productCode));
  renderCart();
}

function updateCartQuantity(productCode, quantity) {
  const cart = getCart();
  const item = cart.find((entry) => entry.productCode === productCode);
  if (!item) return;

  item.quantity = Math.max(1, Number(quantity) || 1);
  saveCart(cart);
  renderCart();
}

function getCartCount() {
  return getCart().reduce((total, item) => total + Number(item.quantity || 0), 0);
}

function getCartTotal() {
  return getCart().reduce((total, item) => total + Number(item.price || 0) * Number(item.quantity || 0), 0);
}

function formatCartPrice(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function updateCartCount() {
  document.querySelectorAll('[data-cart-count]').forEach((element) => {
    element.textContent = String(getCartCount());
  });
}

function escapeCartHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character]);
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const summary = document.getElementById('cart-summary');
  if (!container || !summary) return;

  const cart = getCart();
  if (!cart.length) {
    container.innerHTML = '<div class="cart-empty"><h2>Your cart is empty</h2><p>Browse the catalogue and add a piece.</p><a class="button button-primary" href="/UI/pages/catalogue.html">View catalogue</a></div>';
    summary.hidden = true;
    return;
  }

  summary.hidden = false;
  container.innerHTML = cart.map((item) => `
    <article class="cart-item">
      ${item.image ? `<img class="cart-item-image" src="${escapeCartHtml(item.image)}" alt="${escapeCartHtml(item.name)}" />` : '<div class="cart-item-placeholder">M</div>'}
      <div class="cart-item-details">
        <span class="cart-item-code">${escapeCartHtml(item.productCode)}</span>
        <h3>${escapeCartHtml(item.name)}</h3>
        <strong>${formatCartPrice(item.price)}</strong>
      </div>
      <div class="cart-item-actions">
        <label>Quantity
          <input type="number" min="1" value="${Number(item.quantity)}" data-cart-quantity="${escapeCartHtml(item.productCode)}" />
        </label>
        <button class="table-button table-button-danger" type="button" data-remove-cart="${escapeCartHtml(item.productCode)}">Remove</button>
      </div>
    </article>
  `).join('');

  document.getElementById('cart-total').textContent = formatCartPrice(getCartTotal());
}

function createOrderReference() {
  const date = new Date();
  const stamp = date.toISOString().slice(2, 10).replace(/-/g, '').toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `MW-${stamp}-${random}`;
}

function buildWhatsAppOrderMessage() {
  const cart = getCart();
  if (!cart.length) return '';

  const name = document.getElementById('customer-name')?.value.trim() || '';
  const phone = document.getElementById('customer-phone')?.value.trim() || '';
  const flat = document.getElementById('delivery-flat')?.value.trim() || '';
  const street = document.getElementById('delivery-street')?.value.trim() || '';
  const city = document.getElementById('delivery-city')?.value.trim() || '';
  const state = document.getElementById('delivery-state')?.value.trim() || '';
  const country = document.getElementById('delivery-country')?.value.trim() || 'India';
  const pincode = document.getElementById('delivery-pincode')?.value.trim() || '';
  const address = [flat, street, city, `${state} ${pincode}`.trim(), country].filter(Boolean).join(', ');
  const notes = document.getElementById('customer-notes')?.value.trim() || '';
  const orderReference = createOrderReference();

  const lines = [
    'Hi Maa Fashions,',
    'I would like to place an order.',
    `Order reference: ${orderReference}`,
    '',
    'Items:',
  ];

  cart.forEach((item) => {
    lines.push(`${item.productCode} — ${item.name}`);
    lines.push(`Quantity: ${item.quantity} × ${formatCartPrice(item.price)} = ${formatCartPrice(item.quantity * item.price)}`);
  });

  lines.push('', `Order total: ${formatCartPrice(getCartTotal())}`);
  lines.push('', 'Customer details:', `Name: ${name || 'N/A'}`, `Phone: ${phone || 'N/A'}`, `Address: ${address || 'N/A'}`);
  if (notes) lines.push(`Order notes: ${notes}`);
  lines.push('', 'Payment and delivery will be handled manually after confirmation.', 'Please confirm the order, payment method, and delivery details.');

  return { message: lines.join('\n'), orderReference };
}

async function submitOrderToSheet(order) {
  const apiBaseUrl = window.MAA_ORDER_CONFIG?.apiBaseUrl;
  if (!apiBaseUrl) return { ok: false, recorded: false };

  const response = await fetch(`${apiBaseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  return response.json();
}

async function placeOrder() {
  const name = document.getElementById('customer-name')?.value.trim();
  const phone = document.getElementById('customer-phone')?.value.trim();
  const flat = document.getElementById('delivery-flat')?.value.trim() || '';
  const street = document.getElementById('delivery-street')?.value.trim() || '';
  const city = document.getElementById('delivery-city')?.value.trim() || '';
  const state = document.getElementById('delivery-state')?.value.trim() || '';
  const country = document.getElementById('delivery-country')?.value.trim() || 'India';
  const pincode = document.getElementById('delivery-pincode')?.value.trim() || '';

  const address = [flat, street, city, `${state || ''} ${pincode || ''}`.trim(), country].filter(Boolean).join(', ');

  if (!name || !phone || !flat || !street || !city || !state || !country || !/^\d{6}$/.test(pincode || '')) {
    document.getElementById('cart-status').textContent = 'Please enter name, phone number, and all delivery address fields, including a 6-digit PIN code.';
    document.getElementById('cart-status').className = 'cart-status error';
    return;
  }

  const cart = getCart();
  if (!cart.length) return;

  const built = buildWhatsAppOrderMessage();
  const order = {
    order_reference: built.orderReference,
    customer_name: name,
    customer_phone: phone,
    delivery_address: address,
    order_notes: document.getElementById('customer-notes')?.value.trim() || '',
    items: JSON.stringify(cart),
    order_total: getCartTotal(),
    status: 'New Order',
    payment_status: 'Payment Pending',
    payment_method: '',
    payment_reference: '',
    payment_date: '',
    delivery_status: 'Pending',
    delivery_note: '',
    payment_note: '',
    created_at: new Date().toISOString(),
    delivery_flat: document.getElementById('delivery-flat')?.value.trim() || '',
    delivery_street: document.getElementById('delivery-street')?.value.trim() || '',
    delivery_city: document.getElementById('delivery-city')?.value.trim() || '',
    delivery_state: document.getElementById('delivery-state')?.value.trim() || '',
    delivery_country: document.getElementById('delivery-country')?.value.trim() || 'India',
    delivery_pincode: document.getElementById('delivery-pincode')?.value.trim() || '',
  };

  const status = document.getElementById('cart-status');
  status.textContent = 'Preparing your WhatsApp order…';
  status.className = 'cart-status';

  try {
    await submitOrderToSheet(order);
  } catch (error) {
    console.warn('Order could not be recorded in the sheet.', error);
  }

  status.textContent = 'Order prepared. Opening WhatsApp…';
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(built.message)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}

window.MaaCart = {
  getCart,
  addToCart,
  getCartCount,
  getCartTotal,
  updateCartCount,
  renderCart,
  placeOrder,
};

window.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  renderCart();

  document.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-remove-cart]');
    if (removeButton) removeFromCart(removeButton.dataset.removeCart);

    const placeButton = event.target.closest('[data-place-order]');
    if (placeButton) placeOrder();
  });

  document.addEventListener('input', (event) => {
    const quantityInput = event.target.closest('[data-cart-quantity]');
    if (quantityInput) updateCartQuantity(quantityInput.dataset.cartQuantity, quantityInput.value);
  });

  const qrImage = document.getElementById('payment-qr-image');
  if (qrImage) qrImage.src = PAYMENT_QR_URL;
});
