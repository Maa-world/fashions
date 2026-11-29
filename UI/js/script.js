const revealTargets = document.querySelectorAll('.reveal');
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

const SHEET_CONFIG = {
  spreadsheetId: '1rQs3BoTHhP0UYIXpnrLGL0yvtr8QgI-9IMaUJO7Oa2U',
  gid: '0',
};

function setMobileNavState(isOpen) {
  if (!navToggle || !navLinks) {
    return;
  }

  navToggle.setAttribute('aria-expanded', String(isOpen));
  navLinks.classList.toggle('is-open', isOpen);
}

function initialiseMobileNav() {
  if (!navToggle || !navLinks) {
    return;
  }

  navToggle.addEventListener('click', () => {
    const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
    setMobileNavState(!isOpen);
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setMobileNavState(false);
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) {
      setMobileNavState(false);
    }
  });
}

let renderedJewels = [];

const quickViewState = {
  productIndex: -1,
  imageIndex: 0,
};

const quickViewElements = {
  shell: document.getElementById('product-quickview'),
  image: document.getElementById('quickview-image'),
  category: document.getElementById('quickview-category'),
  availability: document.getElementById('quickview-availability'),
  title: document.getElementById('quickview-title'),
  description: document.getElementById('quickview-description'),
  price: document.getElementById('quickview-price'),
  actions: document.getElementById('quickview-actions'),
  thumbs: document.getElementById('quickview-thumbs'),
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function safeMediaUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  try {
    const url = new URL(raw, window.location.href);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (window.location.protocol === 'https:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch (_) {
    return '';
  }
}

function safeClassToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function createFallbackImage(product) {
  const lines = [product.subcategory || product.category, product.product_name];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 520">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#fff6ee" />
          <stop offset="52%" stop-color="#f6d4e1" />
          <stop offset="100%" stop-color="#e9bf6f" />
        </linearGradient>
      </defs>
      <rect width="720" height="520" rx="36" fill="url(#bg)" />
      <circle cx="590" cy="120" r="88" fill="rgba(162,37,83,0.12)" />
      <circle cx="130" cy="390" r="120" fill="rgba(201,154,58,0.14)" />
      <text x="48" y="96" fill="#8f2450" font-size="28" font-family="Arial, sans-serif">${escapeHtml(lines[0])}</text>
      <text x="48" y="180" fill="#5a183e" font-size="46" font-weight="700" font-family="Arial, sans-serif">${escapeHtml(lines[1])}</text>
      <text x="48" y="248" fill="#7d5f6d" font-size="24" font-family="Arial, sans-serif">Add product photo URL in Google Sheets</text>
    </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function groupProductsBySubcategory(products) {
  return products.reduce((groups, product) => {
    const key = product.product_type || product.subcategory || 'General';
    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(product);
    return groups;
  }, {});
}

function getProductImages(product) {
  const imageKeys = ['image_url_1', 'image_url_2', 'image_url_3', 'image_url_4'];
  return imageKeys.map((key) => safeMediaUrl(product[key])).filter(Boolean);
}

function getProductVideos(product) {
  const videoKeys = ['video_url_1', 'video_url_2'];
  return videoKeys.map((key) => safeMediaUrl(product[key])).filter(Boolean);
}

function getQuickViewImages(product) {
  const images = getProductImages(product);
  return images.length ? images : [createFallbackImage(product)];
}

function formatPrice(product) {
  const sellingPrice = Number(product.selling_price ?? product.price);
  const currency = /^[A-Z]{3}$/.test(String(product.currency || '')) ? product.currency : 'INR';
  if (!Number.isFinite(sellingPrice)) return '—';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(sellingPrice));
}

function buildProductEnquiryMessage(product, primaryImageUrl, primaryVideoUrl) {
  const pageUrl = window.location.protocol === 'file:'
    ? 'https://fashions.maaworld.in/#catalogue'
    : `${window.location.href.split('#')[0]}#catalogue`;
  const categoryLabel = product.subcategory ? `${product.category} / ${product.subcategory}` : product.category;
  const customNote = String(product.whatsapp_message || '').trim();

  const lines = [
    'Hi Maa World team,',
    'I would like to enquire about this product:',
    `Product ID: ${product.id || 'N/A'}`,
    `Name: ${product.product_name || 'N/A'}`,
    `Category: ${categoryLabel || 'N/A'}`,
    `Price: ${formatPrice(product)}`,
    `Product link: ${pageUrl}`,
  ];

  if (primaryImageUrl) {
    lines.push(`Image reference: ${primaryImageUrl}`);
  }

  if (primaryVideoUrl) {
    lines.push(`Video reference: ${primaryVideoUrl}`);
  }

  if (customNote && !customNote.toLowerCase().includes('i want details')) {
    lines.push(`Additional note: ${customNote}`);
  }

  lines.push(`Product code: ${product.product_code || product.id || 'N/A'}`);

  return lines.join('\n');
}

function renderQuickView() {
  const product = renderedJewels[quickViewState.productIndex];
  if (!product || !quickViewElements.shell) {
    return;
  }

  const images = getQuickViewImages(product);
  const imageCount = images.length;
  const boundedImageIndex = ((quickViewState.imageIndex % imageCount) + imageCount) % imageCount;
  quickViewState.imageIndex = boundedImageIndex;

  quickViewElements.image.src = images[boundedImageIndex];
  quickViewElements.image.alt = `${product.product_name} image ${boundedImageIndex + 1}`;
  quickViewElements.category.textContent = getProductType(product);

  const availabilityClass = `availability-${safeClassToken(product.availability || 'in-stock')}`;
  quickViewElements.availability.className = `availability ${availabilityClass}`;
  quickViewElements.availability.textContent = product.availability || 'In Stock';

  quickViewElements.title.textContent = product.product_name || 'Product details';
  quickViewElements.description.textContent = product.short_description || 'No description available yet.';
  quickViewElements.price.textContent = formatPrice(product);

  const videos = getProductVideos(product);
  quickViewElements.actions.innerHTML = videos[0]
    ? `<a class="button button-small button-video" href="${escapeHtml(videos[0])}" target="_blank" rel="noopener noreferrer">Watch product video</a>`
    : '';

  quickViewElements.thumbs.innerHTML = images
    .map((url, index) => {
      const activeClass = index === boundedImageIndex ? ' is-active' : '';
      return `
        <button class="quickview-thumb${activeClass}" type="button" data-quickview-thumb-index="${index}" aria-label="Show image ${index + 1}">
          <img src="${escapeHtml(url)}" alt="${escapeHtml(product.product_name)} thumbnail ${index + 1}" loading="lazy" />
        </button>
      `;
    })
    .join('');
}

function openQuickView(productIndex, imageIndex = 0) {
  if (!quickViewElements.shell || !renderedJewels[productIndex]) {
    return;
  }

  quickViewState.productIndex = productIndex;
  quickViewState.imageIndex = imageIndex;
  quickViewElements.shell.hidden = false;
  document.body.style.overflow = 'hidden';
  renderQuickView();
}

function closeQuickView() {
  if (!quickViewElements.shell) {
    return;
  }

  quickViewElements.shell.hidden = true;
  document.body.style.overflow = '';
}

function shiftQuickViewImage(direction) {
  const product = renderedJewels[quickViewState.productIndex];
  if (!product) {
    return;
  }

  const images = getQuickViewImages(product);
  quickViewState.imageIndex = (quickViewState.imageIndex + direction + images.length) % images.length;
  renderQuickView();
}

function initialiseQuickViewInteractions() {
  if (!quickViewElements.shell) {
    return;
  }

  document.addEventListener('click', (event) => {
    const closeTrigger = event.target.closest('[data-quickview-close]');
    if (closeTrigger) {
      closeQuickView();
      return;
    }

    const nextTrigger = event.target.closest('[data-quickview-next]');
    if (nextTrigger) {
      shiftQuickViewImage(1);
      return;
    }

    const prevTrigger = event.target.closest('[data-quickview-prev]');
    if (prevTrigger) {
      shiftQuickViewImage(-1);
      return;
    }

    const thumbTrigger = event.target.closest('[data-quickview-thumb-index]');
    if (thumbTrigger) {
      quickViewState.imageIndex = Number(thumbTrigger.dataset.quickviewThumbIndex || 0);
      renderQuickView();
      return;
    }

    const openTrigger = event.target.closest('[data-open-quickview]');
    if (openTrigger) {
      const productIndex = Number(openTrigger.dataset.productIndex);
      const imageIndex = Number(openTrigger.dataset.imageIndex || 0);
      openQuickView(productIndex, imageIndex);
    }

    const cartTrigger = event.target.closest('[data-add-to-cart]');
    if (cartTrigger) {
      if (window.MaaCart) {
        window.MaaCart.addToCart({
          product_code: cartTrigger.dataset.productCode,
          product_name: cartTrigger.dataset.productName,
          selling_price: cartTrigger.dataset.productPrice,
          image_url_1: cartTrigger.dataset.productImage,
        });
        cartTrigger.textContent = 'Added';
        setTimeout(() => { cartTrigger.textContent = 'Add to cart'; }, 1200);
      }
      return;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (quickViewElements.shell.hidden) {
      return;
    }

    if (event.key === 'Escape') {
      closeQuickView();
      return;
    }

    if (event.key === 'ArrowRight') {
      shiftQuickViewImage(1);
      return;
    }

    if (event.key === 'ArrowLeft') {
      shiftQuickViewImage(-1);
    }
  });
}

function normaliseColumnKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseGvizResponse(rawText) {
  const match = rawText.match(/google\.visualization\.Query\.setResponse\((.*)\);?$/s);
  if (!match) {
    throw new Error('Unable to parse Google Sheets response payload.');
  }

  const payload = JSON.parse(match[1]);
  const table = payload.table || {};
  const columns = (table.cols || []).map((col) => normaliseColumnKey(col.label || col.id));
  const rows = table.rows || [];

  return rows.map((row) => {
    const record = {};
    columns.forEach((column, index) => {
      const cell = row.c?.[index];
      record[column] = cell && cell.v !== null && cell.v !== undefined ? String(cell.v).trim() : '';
    });
    return record;
  });
}

async function loadProductsFromSheet() {
  const { spreadsheetId, gid } = SHEET_CONFIG;
  const cacheBuster = Date.now();
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&gid=${gid}&cacheBust=${cacheBuster}`;
  const response = await fetch(url, { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(`Google Sheets request failed with status ${response.status}.`);
  }

  const body = await response.text();
  return parseGvizResponse(body);
}

let activeProductType = 'All';

function initialiseCatalogueSearch() {
  const searchInput = document.getElementById('catalogue-search');
  if (!searchInput) {
    return;
  }

  searchInput.addEventListener('input', () => {
    renderCatalogue(renderedCatalogueSource);
  });
}

let renderedCatalogueSource = [];

function renderCatalogue(products) {
  renderedCatalogueSource = products;
  const container = document.getElementById('product-groups');

  if (!container || !Array.isArray(products)) {
    return;
  }

  const searchInput = document.getElementById('catalogue-search');
  const query = String(searchInput?.value || '').trim().toLowerCase();

  const jewelProducts = products
    .filter((product) => product.category === 'Jewels')
    .filter((product) => !isDiscontinuedProduct(product))
    .filter((product) => activeProductType === 'All' || getProductType(product) === activeProductType)
    .filter((product) => {
      if (!query) return true;
      return [product.product_name, product.product_type, product.subcategory, product.category, product.short_description]
        .join(' ')
        .toLowerCase()
        .includes(query);
    })
    .sort((left, right) => {
      const availabilityDifference = getAvailabilityRank(left.availability) - getAvailabilityRank(right.availability);
      if (availabilityDifference !== 0) return availabilityDifference;
      return Number(left.sort_order || 0) - Number(right.sort_order || 0);
    })
    .map((product, index) => ({ ...product, _catalogueIndex: index }));

  renderedJewels = jewelProducts;

  const filters = document.getElementById('catalogue-filters');
  if (filters) {
    const productTypes = [...new Set(products
      .filter((product) => product.category === 'Jewels')
      .map((product) => getProductType(product)))];
    filters.innerHTML = ['All', ...productTypes].map((name) => `
      <button class="catalogue-filter${activeProductType === name ? ' is-active' : ''}" type="button" data-catalogue-filter="${escapeHtml(name)}">${escapeHtml(name)}</button>
    `).join('');

    filters.querySelectorAll('[data-catalogue-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        activeProductType = button.dataset.catalogueFilter;
        renderCatalogue(renderedCatalogueSource);
      });
    });
  }

  const availableProducts = jewelProducts.filter((product) => getAvailabilityRank(product.availability) < 2);
  const outOfStockProducts = jewelProducts.filter((product) => getAvailabilityRank(product.availability) === 2);

  function renderProductGroups(groupedProducts) {
    const grouped = groupProductsBySubcategory(groupedProducts);

    return Object.entries(grouped)
      .map(([subcategory, items]) => {
        const cards = items
          .map((product) => {
            const images = getProductImages(product);
            const imageSrc = images[0] || createFallbackImage(product);
            const price = formatPrice(product);
            const thumbs = images.slice(1).map((url, index) => `
              <button class="product-thumb-trigger" type="button" data-open-quickview data-product-index="${product._catalogueIndex}" data-image-index="${index + 1}" aria-label="Open ${escapeHtml(product.product_name)} image ${index + 2}">
                <img class="product-thumb" src="${escapeHtml(url)}" alt="${escapeHtml(product.product_name)} view ${index + 2}" loading="lazy" />
              </button>
            `).join('');
            const videos = getProductVideos(product);
            const message = encodeURIComponent(buildProductEnquiryMessage(product, imageSrc, videos[0]));
            const videoCta = videos[0]
              ? `<a class="button button-outline button-small" href="${escapeHtml(videos[0])}" target="_blank" rel="noopener noreferrer">Watch video</a>`
              : '';
            const outOfStock = getAvailabilityRank(product.availability) === 2;
            const productPrice = Number(product.selling_price ?? product.price ?? 0);
            const enquireAction = outOfStock
              ? ''
              : `<button class="button button-secondary button-small" type="button" data-add-to-cart data-product-code="${escapeHtml(product.product_code || product.id || '')}" data-product-name="${escapeHtml(product.product_name || '')}" data-product-price="${Number.isFinite(productPrice) ? productPrice : 0}" data-product-image="${escapeHtml(imageSrc)}">Add to cart</button>`;

            return `
              <article class="product-card${outOfStock ? ' is-out-of-stock' : ''}">
                <button class="product-image-trigger" type="button" data-open-quickview data-product-index="${product._catalogueIndex}" data-image-index="0" aria-label="Open ${escapeHtml(product.product_name)}">
                  <img class="product-image" src="${escapeHtml(imageSrc)}" alt="${escapeHtml(product.product_name)}" loading="lazy" />
                </button>
                <div class="product-card-body">
                  <div class="product-meta-row">
                    <span class="availability availability-${safeClassToken(product.availability || 'In Stock')}">${escapeHtml(product.availability || 'In Stock')}</span>
                  </div>
                  <h3>${escapeHtml(product.product_name)}</h3>
                  <p class="product-code">Code: ${escapeHtml(product.product_code || product.id || 'N/A')}</p>
                  <p>${escapeHtml(product.short_description)}</p>
                  ${thumbs ? `<div class="product-thumb-row">${thumbs}</div>` : ''}
                  <div class="product-footer-row">
                    <strong>${price}</strong>
                    <div class="product-actions">
                      <button class="button button-small button-quickview" type="button" data-open-quickview data-product-index="${product._catalogueIndex}" data-image-index="0">Quick view</button>
                      ${videoCta}
                      ${enquireAction}
                    </div>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');

        return `
          <section class="product-group">
            <div class="product-group-heading"><h3>${escapeHtml(subcategory)}</h3></div>
            <div class="product-grid">${cards}</div>
          </section>
        `;
      })
      .join('');
  }

  const outOfStockSection = outOfStockProducts.length
    ? `<section class="out-of-stock-section"><div class="product-group-heading"><h3>Out of stock</h3></div>${renderProductGroups(outOfStockProducts)}</section>`
    : '';

  container.innerHTML = renderProductGroups(availableProducts) + outOfStockSection;
}

initialiseQuickViewInteractions();
initialiseMobileNav();
initialiseCatalogueSearch();

async function initialiseCatalogue() {
  const container = document.getElementById('product-groups');

  try {
    const sheetProducts = await loadProductsFromSheet();
    if (Array.isArray(sheetProducts) && sheetProducts.length > 0) {
      renderCatalogue(sheetProducts);
      return;
    }

    if (container) {
      container.innerHTML = '<p class="catalogue-status">No products are currently available. Please add products to the Google Sheets catalogue.</p>';
    }
  } catch (error) {
    console.error('Unable to load the Google Sheets catalogue.', error);
    if (container) {
      const permissionError = /\b(401|403)\b/.test(error.message || '');
      container.innerHTML = permissionError
        ? '<p class="catalogue-status">Google Sheets denied access to the catalogue. In the sheet, open Share and set General access to “Anyone with the link” with the Viewer Role, then reload this page.</p>'
        : '<p class="catalogue-status">The catalogue could not be loaded. Please try again shortly.</p>';
    }
  }
}

initialiseCatalogue();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries, instance) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.animationPlayState = 'running';
          instance.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((element) => {
    element.style.animationPlayState = 'paused';
    observer.observe(element);
  });
}

function getProductType(product) {
  return String(product.product_type || product.subcategory || 'General').trim();
}

function normaliseAvailability(value) {
  return String(value || '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

function isDiscontinuedProduct(product) {
  const status = normaliseAvailability(product.availability);
  return status.includes('discontinu') || status.includes('discountinu') || status === 'inactive' || status === 'unavailable permanently';
}

function getAvailabilityRank(value) {
  const status = normaliseAvailability(value);
  if (status === 'in stock') return 0;
  if (status === 'made to order') return 1;
  if (status === 'out of stock' || status === 'sold out') return 2;
  return 1;
}
