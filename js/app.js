(function () {
  const state = {
    products: [],
    category: 'all',
    query: '',
  };

  const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#EFEDE8"/><text x="400" y="305" font-family="Inter, Arial, sans-serif" font-size="22" fill="#A8A49C" text-anchor="middle">No image</text></svg>'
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

  init();

  async function init() {
    els.searchInput.addEventListener('input', (event) => {
      state.query = event.target.value.trim().toLowerCase();
      render();
    });

    els.retryBtn.addEventListener('click', loadProducts);

    const category = new URLSearchParams(location.search).get('category');
    if (category) state.category = category;

    await loadProducts();
  }

  async function loadProducts() {
    setView('loading');
    try {
      const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
      state.products = await fetchProducts({ force: isReload });
      renderCategories();
      render();
    } catch (error) {
      setView('error');
    }
  }

  function renderCategories() {
    const categories = [...new Set(state.products.map((p) => p.category).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b)
    );
    els.categoryBar.innerHTML = [chip('all', 'All'), ...categories.map((c) => chip(c, c))].join('');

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
      '<button type="button" data-category="' + escapeHtml(value) + '" class="chip">' + escapeHtml(label) + '</button>'
    );
  }

  function markActiveCategory() {
    els.categoryBar.querySelectorAll('[data-category]').forEach((button) => {
      button.classList.toggle('chip-active', button.dataset.category === state.category);
    });
  }

  function filteredProducts() {
    return state.products.filter((product) => {
      const matchesCategory = state.category === 'all' || product.category === state.category;
      const matchesQuery =
        !state.query ||
        product.title.toLowerCase().includes(state.query) ||
        product.short_description.toLowerCase().includes(state.query) ||
        product.full_description.toLowerCase().includes(state.query);
      return matchesCategory && matchesQuery;
    });
  }

  function render() {
    els.skeleton.hidden = true;
    markActiveCategory();

    const items = filteredProducts();
    const hasAny = state.products.length > 0;

    els.grid.hidden = items.length === 0;
    els.emptyState.hidden = items.length !== 0;
    els.count.textContent = items.length + (items.length === 1 ? ' product' : ' products');

    if (items.length === 0) {
      els.emptyTitle.textContent = hasAny ? 'No matches' : 'The catalog is empty';
      els.emptyText.textContent = hasAny
        ? 'Try a different search term or category.'
        : 'Add product rows to the sheet, then reload this page.';
    }

    els.grid.innerHTML = items.map(productCard).join('');
  }

  function productCard(product) {
    const imageSrc = product.image_url ? escapeHtml(product.image_url) : PLACEHOLDER_IMG;
    const price = product.price ? product.price + ' جنيه' : '—';
    const href = 'product.html?title=' + encodeURIComponent(product.title);

    return (
      '<a href="' +
      href +
      '" class="card-hover group block overflow-hidden rounded-2xl border border-line bg-surface">' +
      '<div class="aspect-[4/3] overflow-hidden bg-wash">' +
      '<img src="' +
      imageSrc +
      '" alt="' +
      escapeHtml(product.title) +
      '" loading="lazy" onerror="this.onerror=null;this.src=\'' +
      PLACEHOLDER_IMG +
      '\'" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />' +
      '</div>' +
      '<div class="p-5">' +
      '<span class="chip pointer-events-none">' +
      escapeHtml(product.category || 'Uncategorized') +
      '</span>' +
      '<h2 class="text-rtl mt-3 font-display text-lg font-semibold leading-snug">' +
      escapeHtml(product.title) +
      '</h2>' +
      '<p class="text-rtl mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">' +
      escapeHtml(product.short_description) +
      '</p>' +
      '<div class="mt-4 flex items-center justify-between">' +
      '<span class="font-display text-xl font-semibold">' +
      escapeHtml(price) +
      '</span>' +
      '<span class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-all duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-cream">' +
      '<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
      '</span>' +
      '</div>' +
      '</div>' +
      '</a>'
    );
  }

  function setView(view) {
    els.skeleton.hidden = view !== 'loading';
    els.grid.hidden = true;
    els.emptyState.hidden = true;
    els.errorBanner.hidden = view !== 'error';
    els.count.textContent = '';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])
    );
  }
})();
