import { esc, pick } from '../public/js/render.js';
export { renderBody } from '../public/js/render.js';
export function renderHead(c, lang, { site, url, pre }) {
  const T = v => esc(pick(v, lang)), font = lang === 'ar' ? ({ 'Readex Pro': 'readex-pro-arabic-wght-normal', Cairo: 'cairo-arabic-wght-normal' }[c.theme.fontAr] || 'alexandria-arabic-wght-normal') : ({ Figtree: 'figtree-latin-wght-normal', Alexandria: 'alexandria-latin-wght-normal', 'Readex Pro': 'readex-pro-latin-wght-normal', Cairo: 'cairo-latin-wght-normal' }[c.theme.fontEn] || 'poppins-latin-600-normal');
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${T(c.seo.title)}</title><meta name="description" content="${T(c.seo.description)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="ar" href="${site}"><link rel="alternate" hreflang="en" href="${site}en/"><link rel="alternate" hreflang="x-default" href="${site}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta name="theme-color" content="${esc(c.theme.primary)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${T(c.settings.name)}"><meta property="og:title" content="${T(c.seo.title)}"><meta property="og:description" content="${T(c.seo.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}assets/og-${lang}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${pre}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${pre}assets/icon-180.png">
<link rel="preload" href="${pre}fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`;
}
