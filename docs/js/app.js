'use strict';
(function () {
  const state = { products: [], category: 'all', query: '' };
  const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#EFEDE8"/></svg>',
    );
  const els = {
    grid: document.getElementById('product-grid'),
    skeleton: document.getElementById('skeleton-grid'),
    categoryBar: document.getElementById('category-bar'),
    searchInput: document.getElementById('search-input'),
    errorBanner: document.getElementById('error-banner'),
    retryBtn: document.getElementById('retry-btn'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyText: document.getElementById('empty-text'),
    count: document.getElementById('product-count'),
  };

  els.skeleton.innerHTML = Array.from(
    { length: 8 },
    () =>
      '<div class="skel-card" aria-hidden="true"><div class="skeleton"></div><div class="skel-lines">' +
      '<div class="skeleton" style="width:5rem"></div><div class="skeleton" style="width:75%"></div>' +
      '<div class="skeleton"></div></div></div>',
  ).join('');

  initLangToggle(() => {
    renderCategories();
    render();
  });
  els.searchInput.addEventListener('input', (e) => {
    state.query = e.target.value.trim().toLowerCase();
    render();
  });
  els.retryBtn.addEventListener('click', () => loadProducts(true));
  const category = new URLSearchParams(location.search).get('category');
  if (category) state.category = category;
  loadProducts(false);

  async function loadProducts(force) {
    setView('loading');
    try {
      const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
      state.products = await fetchProducts({ force: force || isReload });
      renderCategories();
      render();
    } catch {
      setView('error');
    }
  }

  function renderCategories() {
    const categories = [...new Set(state.products.map((p) => p.category).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b, currentLang),
    );
    els.categoryBar.innerHTML = [chip('all', t('all')), ...categories.map((c) => chip(c, c))].join(
      '',
    );
    els.categoryBar.querySelectorAll('[data-category]').forEach((button) => {
      button.addEventListener('click', () => {
        state.category = button.dataset.category;
        const params = new URLSearchParams(location.search);
        params.set('category', state.category);
        history.replaceState(null, '', '?' + params.toString());
        render();
      });
    });
    markActiveCategory();
  }

  function chip(value, label) {
    return (
      '<button type="button" data-category="' +
      escapeHtml(value) +
      '" class="chip" aria-pressed="false">' +
      escapeHtml(label) +
      '</button>'
    );
  }

  function markActiveCategory() {
    els.categoryBar.querySelectorAll('[data-category]').forEach((button) => {
      const active = button.dataset.category === state.category;
      button.classList.toggle('chip-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function filteredProducts() {
    return state.products.filter(
      (p) =>
        (state.category === 'all' || p.category === state.category) &&
        (!state.query ||
          p.title.toLowerCase().includes(state.query) ||
          p.short_description.toLowerCase().includes(state.query) ||
          p.full_description.toLowerCase().includes(state.query)),
    );
  }

  function render() {
    els.skeleton.hidden = true;
    els.errorBanner.hidden = true;
    markActiveCategory();
    const items = filteredProducts();
    const hasAny = state.products.length > 0;
    els.grid.hidden = items.length === 0;
    els.emptyState.hidden = items.length !== 0;
    els.count.textContent =
      items.length + ' ' + (items.length === 1 ? t('product') : t('products'));
    if (items.length === 0) {
      els.emptyTitle.textContent = hasAny ? t('noMatchTitle') : t('emptyTitle');
      els.emptyText.textContent = hasAny ? t('noMatchText') : t('emptyText');
    }
    els.grid.innerHTML = items.map(productCard).join('');
    els.grid.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          img.src = PLACEHOLDER_IMG;
        },
        { once: true },
      );
    });
  }

  function productCard(product) {
    const href = 'product.html?id=' + encodeURIComponent(product.id);
    const price = product.price ? escapeHtml(product.price) + ' ' + escapeHtml(t('currency')) : '—';
    return (
      '<article class="card">' +
      '<a class="card-img" href="' +
      href +
      '" tabindex="-1" aria-hidden="true">' +
      '<img src="' +
      escapeHtml(product.image_url || PLACEHOLDER_IMG) +
      '" alt="' +
      escapeHtml(product.title) +
      '" loading="lazy" referrerpolicy="no-referrer" data-fallback="1"></a>' +
      '<div class="card-body">' +
      '<span class="chip cat-tag" dir="auto">' +
      escapeHtml(product.category || t('uncategorized')) +
      '</span>' +
      '<h2 dir="auto"><a href="' +
      href +
      '">' +
      escapeHtml(product.title) +
      '</a></h2>' +
      '<p dir="auto">' +
      escapeHtml(product.short_description) +
      '</p>' +
      '<div class="card-foot"><span class="price">' +
      price +
      '</span>' +
      '<a class="btn btn-wa" href="' +
      escapeHtml(whatsappOrderUrl(product)) +
      '" target="_blank" rel="noopener">' +
      escapeHtml(t('order')) +
      '</a></div></div></article>'
    );
  }

  function setView(view) {
    els.skeleton.hidden = view !== 'loading';
    els.grid.hidden = true;
    els.emptyState.hidden = true;
    els.errorBanner.hidden = view !== 'error';
    els.count.textContent = '';
  }
})();
