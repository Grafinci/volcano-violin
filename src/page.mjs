import { esc, pick } from '../public/js/render.js';
export { renderBody } from '../public/js/render.js';
// p: { title, desc, ar, en, image, type } for pages other than the home page
export function renderHead(c, lang, { site, url, pre, p }) {
  const ar = p ? p.ar : site, en = p ? p.en : site + 'en/', img = p?.image || `${site}assets/og-${lang}.jpg`, own = !!p?.image, title = p?.title || c.seo.title, desc = p?.desc || c.seo.description;
  const T = v => esc(pick(v, lang)), font = lang === 'ar' ? ({ 'Readex Pro': 'readex-pro-arabic-wght-normal', Cairo: 'cairo-arabic-wght-normal' }[c.theme.fontAr] || 'alexandria-arabic-wght-normal') : ({ Figtree: 'figtree-latin-wght-normal', Alexandria: 'alexandria-latin-wght-normal', 'Readex Pro': 'readex-pro-latin-wght-normal', Cairo: 'cairo-latin-wght-normal' }[c.theme.fontEn] || 'poppins-latin-600-normal');
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${T(title)}</title><meta name="description" content="${T(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="ar" href="${ar}"><link rel="alternate" hreflang="en" href="${en}"><link rel="alternate" hreflang="x-default" href="${ar}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta name="theme-color" content="${esc(c.theme.primary)}">
<meta property="og:type" content="${p?.type || 'website'}"><meta property="og:site_name" content="${T(c.settings.name)}"><meta property="og:title" content="${T(title)}"><meta property="og:description" content="${T(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(img)}">${own ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${pre}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${pre}assets/icon-180.png">
<link rel="preload" href="${pre}fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`;
}
