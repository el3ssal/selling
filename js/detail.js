(function () {
  const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#EFEDE8"/><text x="400" y="405" font-family="Inter, Arial, sans-serif" font-size="22" fill="#A8A49C" text-anchor="middle">No image</text></svg>'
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
    price: document.getElementById('product-price'),
    availability: document.getElementById('product-availability'),
    description: document.getElementById('product-description'),
    breadcrumbCategory: document.getElementById('breadcrumb-category'),
    breadcrumbTitle: document.getElementById('breadcrumb-title'),
  };

  const title = new URLSearchParams(location.search).get('title');

  init();

  async function init() {
    els.retryBtn.addEventListener('click', loadProduct);

    if (!title) {
      setView('not-found');
      return;
    }

    await loadProduct();
  }

  async function loadProduct() {
    setView('loading');
    try {
      const product = await getProductByTitle(title);
      if (!product) {
        setView('not-found');
        return;
      }
      render(product);
    } catch (error) {
      setView('error');
    }
  }

  function render(product) {
    setView('content');
    document.title = product.title + ' — MY STORE';

    els.image.src = product.image_url || PLACEHOLDER_IMG;
    els.image.onerror = () => {
      els.image.onerror = null;
      els.image.src = PLACEHOLDER_IMG;
    };
    els.image.alt = product.title;

    els.category.textContent = product.category || 'Uncategorized';
    els.title.textContent = product.title;
    els.price.textContent = product.price || '—';

    els.availability.textContent = product.is_available ? 'Available' : 'Out of stock';
    els.availability.classList.toggle('badge-in', product.is_available);
    els.availability.classList.toggle('badge-out', !product.is_available);

    els.description.textContent = product.full_description || 'No description provided.';

    els.breadcrumbCategory.textContent = product.category || 'Category';
    els.breadcrumbCategory.href = 'index.html?category=' + encodeURIComponent(product.category || '');
    els.breadcrumbTitle.textContent = product.title;
  }

  function setView(view) {
    els.skeleton.hidden = view !== 'loading';
    els.content.hidden = view !== 'content';
    els.notFound.hidden = view !== 'not-found';
    els.errorBanner.hidden = view !== 'error';
  }
})();
