(() => {
  const COMPONENTS = {
    head: () => `
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <link rel="stylesheet" href="styles.css" />
    `,

    header: ({ subtitle = 'Grace in Every Detail', showNavigation = true, action = '' } = {}) => `
      <header class="topbar">
        <a class="brand-lockup" href="/UI/pages/index.html" aria-label="Maa Fashions home">
          <div class="brand-mark" aria-hidden="true">M</div>
          <div>
            <p class="eyebrow">Maa FASHIONS</p>
            <p class="brand-subtitle">${subtitle}</p>
          </div>
        </a>
        ${showNavigation ? `
          <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Toggle navigation menu">Menu</button>
          <nav id="primary-nav" class="nav-links" aria-label="Primary">
            <a href="/UI/pages/index.html">Home</a>
            <a href="/UI/pages/catalogue.html">Catalogue</a>
            <a href="/UI/pages/index.html#contact">Contact</a>
            <a class="cart-nav-link" href="/UI/pages/cart.html">Cart (<span data-cart-count>0</span>)</a>
          </nav>
        ` : action}
      </header>
    `,

    adminHeader: () => `
      <header class="topbar">
        <a class="brand-lockup" href="/UI/pages/index.html" aria-label="Maa Fashions home">
          <div class="brand-mark" aria-hidden="true">M</div>
          <div>
            <p class="eyebrow">Maa FASHIONS</p>
            <p class="brand-subtitle">Product Dashboard</p>
          </div>
        </a>
        <a class="button button-secondary button-small" href="/UI/pages/catalogue.html">View catalogue</a>
      </header>
    `,

    footer: () => `
      <footer class="footer">
        <p>© ${new Date().getFullYear()} Fashions by Maa World. All rights reserved.</p>
        <p>fashions.maaworld.in</p>
      </footer>
    `,

    whatsappFloat: () => `
      <a class="whatsapp-float" href="https://wa.me/919059810708?text=Hi%20Maa%20Fashions%2C%20I%20would%20like%20to%20see%20your%20catalogue." target="_blank" rel="noreferrer" aria-label="Chat with Maa Fashions on WhatsApp">
        <span aria-hidden="true">●</span> WhatsApp
      </a>
    `,

    quickView: () => `
      <div id="product-quickview" class="quickview" hidden>
        <div class="quickview-backdrop" data-quickview-close></div>
        <section class="quickview-dialog" role="dialog" aria-modal="true" aria-labelledby="quickview-title">
          <button class="quickview-close" type="button" aria-label="Close product view" data-quickview-close>×</button>
          <div class="quickview-media-shell">
            <button class="quickview-nav quickview-nav-prev" type="button" aria-label="Previous image" data-quickview-prev>‹</button>
            <img id="quickview-image" class="quickview-image" src="" alt="" />
            <button class="quickview-nav quickview-nav-next" type="button" aria-label="Next image" data-quickview-next>›</button>
          </div>
          <div class="quickview-content">
            <div class="quickview-meta-row">
              <span id="quickview-category" class="collection-tag"></span>
              <span id="quickview-availability" class="availability"></span>
            </div>
            <h3 id="quickview-title"></h3>
            <p id="quickview-description"></p>
            <strong id="quickview-price" class="quickview-price"></strong>
            <div id="quickview-actions" class="quickview-actions"></div>
            <div id="quickview-thumbs" class="quickview-thumbs" aria-label="Product images"></div>
          </div>
        </section>
      </div>
    `,

    button: ({ text, href = '', variant = 'primary', size = '', attrs = '' }) => href
      ? `<a class="button ${variant === 'primary' ? 'button-primary' : 'button-secondary'} ${size}" href="${href}" ${attrs}>${text}</a>`
      : `<button class="button ${variant === 'primary' ? 'button-primary' : 'button-secondary'} ${size}" type="button" ${attrs}>${text}</button>`,
  };

  window.MaaComponents = COMPONENTS;

  document.querySelectorAll('[data-component]').forEach((placeholder) => {
    const name = placeholder.dataset.component;
    const component = COMPONENTS[name];
    if (!component) return;

    let options = {};
    try {
      options = JSON.parse(placeholder.dataset.options || '{}');
    } catch (_) {
      options = {};
    }

    placeholder.outerHTML = component(options);
  });
})();
