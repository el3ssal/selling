'use strict';
/* Bilingual UI (AR default, EN toggle). Product data comes from the Sheet as-is. */
const I18N = {
  ar: {
    dir: 'rtl',
    brandSub: 'قالب كتالوج تجريبي',
    catalog: 'الكتالوج',
    demoNote:
      'ده قالب/تجربة لكتالوج منتجات: البيانات المعروضة تجريبية وبتتقرأ من Google Sheet عن طريق Apps Script، ومش متجر شغال للبيع.',
    search: 'ابحث عن منتج',
    all: 'الكل',
    product: 'منتج',
    products: 'منتج',
    emptyTitle: 'الكتالوج فاضي دلوقتي',
    emptyText: 'مفيش منتجات معروضة حاليًا، جرّب تاني بعدين.',
    noMatchTitle: 'مفيش نتائج مطابقة',
    noMatchText: 'جرّب كلمة بحث أو فئة مختلفة.',
    errorTitle: 'معرفناش نحمّل الكتالوج',
    errorText: 'اتأكد من الاتصال وجرّب تاني.',
    retry: 'حاول تاني',
    order: 'اطلب واتساب',
    currency: 'جنيه',
    uncategorized: 'بدون فئة',
    noImage: 'مفيش صورة',
    call: 'اتصال (رقم تجريبي)',
    whatsapp: 'واتساب (رقم تجريبي)',
    home: 'الرئيسية',
    details: 'التفاصيل',
    noDesc: 'مفيش وصف متاح.',
    notFoundTitle: 'المنتج مش موجود',
    notFoundText: 'المنتج اللي بتدور عليه مش موجود أو اللينك مش صحيح.',
    browse: 'تصفح الكتالوج',
    productErrorTitle: 'معرفناش نحمّل المنتج',
    orderMsg: (t, p, u) =>
      'أهلًا، عايز أطلب المنتج ده من القالب التجريبي:\n' +
      t +
      (p ? '\nالسعر: ' + p + ' جنيه' : '') +
      '\n' +
      u,
    noscript: 'الكتالوج محتاج JavaScript عشان يعرض المنتجات من الشيت.',
  },
  en: {
    dir: 'ltr',
    brandSub: 'Demo catalog template',
    catalog: 'Catalog',
    demoNote:
      'This is a product-catalog template/demo: the products shown are demo data read from a Google Sheet via Apps Script, not a live store.',
    search: 'Search products',
    all: 'All',
    product: 'product',
    products: 'products',
    emptyTitle: 'The catalog is empty right now',
    emptyText: 'No products are listed at the moment; please check back later.',
    noMatchTitle: 'No matches',
    noMatchText: 'Try a different search term or category.',
    errorTitle: "Couldn't load the catalog",
    errorText: 'Check your connection, then try again.',
    retry: 'Try again',
    order: 'Order on WhatsApp',
    currency: 'EGP',
    uncategorized: 'Uncategorized',
    noImage: 'No image',
    call: 'Call (demo number)',
    whatsapp: 'WhatsApp (demo number)',
    home: 'Home',
    details: 'Details',
    noDesc: 'No description provided.',
    notFoundTitle: 'Product not found',
    notFoundText: "The product you're looking for doesn't exist or the link is invalid.",
    browse: 'Browse the catalog',
    productErrorTitle: "Couldn't load this product",
    orderMsg: (t, p, u) =>
      'Hello, I would like to order this product from the demo template:\n' +
      t +
      (p ? '\nPrice: ' + p + ' EGP' : '') +
      '\n' +
      u,
    noscript: 'This catalog needs JavaScript to load products from the sheet.',
  },
};
let currentLang = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ar' || q === 'en') return q;
  try {
    const s = localStorage.getItem('catalog_lang');
    if (s === 'ar' || s === 'en') return s;
  } catch {}
  return 'ar';
})();
function t(key) {
  return I18N[currentLang][key];
}
function applyLang() {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = t('dir');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
    el.setAttribute('aria-label', t(el.dataset.i18nPlaceholder));
  });
  const btn = document.getElementById('lang-toggle');
  if (btn) {
    btn.textContent = currentLang === 'ar' ? 'English' : 'العربية';
    btn.setAttribute('aria-label', currentLang === 'ar' ? 'Switch to English' : 'التبديل للعربية');
  }
}
function initLangToggle(onChange) {
  applyLang();
  const btn = document.getElementById('lang-toggle');
  if (btn)
    btn.addEventListener('click', () => {
      currentLang = currentLang === 'ar' ? 'en' : 'ar';
      try {
        localStorage.setItem('catalog_lang', currentLang);
      } catch {}
      applyLang();
      if (onChange) onChange();
    });
}

// SEL-29: register the service worker on both pages (i18n.js loads on both).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
