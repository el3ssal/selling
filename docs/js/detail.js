'use strict';
(function () {
  const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#EFEDE8"/></svg>',
    );
  const els = {
    skeleton: document.getElementById('detail-skeleton'),
    content: document.getElementById('detail-content'),
    notFound: document.getElementById('not-found'),
    errorBanner: document.getElementById('error-banner'),
    retryBtn: document.getElementById('retry-btn'),
    image: document.getElementById('product-image'),
    category: document.getElementById('product-category'),
    title: document.getElementById('product-title'),
    priceAmount: document.getElementById('product-price-amount'),
    priceCurrency: document.getElementById('product-price-currency'),
    description: document.getElementById('product-description'),
    orderBtn: document.getElementById('order-btn'),
    breadcrumbCategory: document.getElementById('breadcrumb-category'),
    breadcrumbTitle: document.getElementById('breadcrumb-title'),
  };
  const params = new URLSearchParams(location.search);
  const id = params.get('id'); // stable id (or legacy ?id=<index>)
  const title = params.get('title'); // legacy links only
  let product = null;

  initLangToggle(() => {
    if (product) render(product);
  });
  els.retryBtn.addEventListener('click', () => loadProduct(true)); // retry bypasses cache
  if (!id && !title) setView('not-found');
  else loadProduct(false);

  async function loadProduct(force) {
    setView('loading');
    try {
      product = await getProduct({ id, title }, { force });
      if (!product) {
        setView('not-found');
        return;
      }
      render(product);
    } catch {
      setView('error');
    }
  }

  function render(p) {
    setView('content');
    document.title = p.title + ' — MY STORE';
    els.image.src = p.image_url || PLACEHOLDER_IMG;
    els.image.onerror = () => {
      els.image.onerror = null;
      els.image.src = PLACEHOLDER_IMG;
    };
    els.image.alt = p.title;
    els.category.textContent = p.category || t('uncategorized');
    els.title.textContent = p.title;
    els.priceAmount.textContent = p.price || '—';
    els.priceCurrency.textContent = t('currency');
    els.priceCurrency.hidden = !p.price;
    els.description.textContent = p.full_description || t('noDesc');
    els.orderBtn.href = whatsappOrderUrl(p);
    els.orderBtn.textContent = t('order');
    els.breadcrumbCategory.textContent = p.category || t('uncategorized');
    els.breadcrumbCategory.href = 'index.html?category=' + encodeURIComponent(p.category || '');
    els.breadcrumbTitle.textContent = p.title;
  }

  function setView(view) {
    els.skeleton.hidden = view !== 'loading';
    els.content.hidden = view !== 'content';
    els.notFound.hidden = view !== 'not-found';
    els.errorBanner.hidden = view !== 'error';
  }
})();
