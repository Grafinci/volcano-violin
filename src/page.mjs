import { esc, pick, seasonOf } from '../public/js/render.js';
export { renderBody } from '../public/js/render.js';
// p: { title, desc, ar, en, image, type } for pages other than the home page
export function renderHead(c, lang, { site, url, pre, p }) {
  const ar = p ? p.ar : site, en = p ? p.en : site + 'en/', img = p?.image || `${site}assets/og-${lang}.jpg`, own = !!p?.image, title = p?.title || c.seo.title, desc = p?.desc || c.seo.description;
  const T = v => esc(pick(v, lang)), F = lang === 'ar' ? c.theme.fontAr : c.theme.fontEn, font = { 'Readex Pro': `readex-pro-${lang === 'ar' ? 'arabic' : 'latin'}-wght-normal`, Cairo: `cairo-${lang === 'ar' ? 'arabic' : 'latin'}-wght-normal`, Figtree: 'figtree-latin-wght-normal', Poppins: 'poppins-latin-400-normal' }[F] || `alexandria-${lang === 'ar' ? 'arabic' : 'latin'}-wght-normal`;
  const s = seasonOf(c), on = s.ribbon || s.snow, season = JSON.stringify({ ribbon: !p && s.ribbon, snow: s.snow, until: s.until, title: pick(s.openTitle, lang), btn: pick(s.openBtn, lang), skip: pick(s.openSkip, lang) });
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${T(title)}</title><meta name="description" content="${T(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="ar" href="${ar}"><link rel="alternate" hreflang="en" href="${en}"><link rel="alternate" hreflang="x-default" href="${ar}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta name="theme-color" content="${esc(c.theme.primary)}">
<meta property="og:type" content="${p?.type || 'website'}"><meta property="og:site_name" content="${T(c.settings.name)}"><meta property="og:title" content="${T(title)}"><meta property="og:description" content="${T(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(img)}">${own ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}"><meta name="twitter:card" content="summary_large_image">
${on ? `<meta name="vlc-season" content="${esc(season)}">` : ''}<script src="${pre}js/mode.js"></script>${on ? `<script type="module" src="${pre}js/season.js"></script>` : ''}<link rel="icon" href="${pre}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${pre}assets/icon-180.png">
<link rel="preload" href="${pre}fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`;
}
