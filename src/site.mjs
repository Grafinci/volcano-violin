// Every page of the site as { path: () => text }. Used by the Worker (live content) and by build.mjs (local copy).
import { renderBody, renderHead } from './page.mjs';
import { modeOf, themeCSS, sprite, jsonLd, pick, money, esc, articlePage, cards, slugOf, articlesOf, picsOf } from '../public/js/render.js';

export function pages(c, { site, backend = '', ssr = false }, rawCss) {
  const out = {}, write = (p, f) => { out[p] = f; }, cfg = { backend, ssr };
  const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '');
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');

const lite = { ...c, articles: (c.articles || []).map(({ body, ...a }) => a) };   // the home page does not carry article bodies
const arts = articlesOf(c), urls = [['', 'en/']], pics = {};   // pics: page -> its pictures, for the image sitemap
const abs = u => !u ? undefined : /^(assets|img)\//.test(u) ? site + u : u.startsWith('http') ? u : undefined;
function page(file, lang, depth, p, main, ld) {
  const pre = '../'.repeat(depth), home = lang === 'en' ? '../'.repeat(depth - 1) : pre, url = lang === 'en' ? p.en : p.ar, other = (lang === 'en' ? p.ar : p.en).replace(site, pre);
  write(file, () => `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" data-mode="${modeOf(c)}" data-default="${modeOf(c)}"><head>${renderHead(c, lang, { site, url, pre, p })}
<style>${themeCSS(c, lang)}${css.replaceAll('../fonts/', pre + 'fonts/')}</style>
<script type="application/ld+json">${j({ '@context': 'https://schema.org', '@graph': ld(url) })}</script></head>
<body>${sprite()}${renderBody(c, lang, { pre, home, main: main(home, pre), otherHref: other })}</body></html>`);
}
if (arts.length) {
  const S = c.sections.find(s => s.type === 'articles') || { title: { ar: 'مقالات', en: 'Articles' }, text: { ar: '', en: '' } };
  for (const lang of ['ar', 'en']) {
    const T = v => esc(pick(v, lang)), root = lang === 'en' ? 'en/' : '', d0 = lang === 'en' ? 2 : 1, U = k => T(c.ui[k]), base = { ar: site + 'blog/', en: site + 'en/blog/' };
    const crumbs = (url, name) => ({ '@type': 'BreadcrumbList', itemListElement: [[pick(c.settings.name, lang), site + root], [pick(S.title, lang), base[lang]], ...(name ? [[name, url]] : [])].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) });
    page(root + 'blog/index.html', lang, d0, { ...base, title: { ar: 'مقالات عن تعليم الكمان والكمانجا للمبتدئين | Volcano', en: 'Violin Guides for Beginners in Egypt | Volcano' }, desc: { ar: 'كل اللي محتاج تعرفه قبل ما تبدأ الكمان: أماكن التعليم في مصر، الأسعار، المقاسات، المسكة، الدوزان، السلالم، وأول لحن بأرقام الصوابع.', en: 'What to know before you start the violin: where to learn in Egypt, prices, sizes, the hold, tuning, scales, and a first tune with finger numbers.' } },
      (home, pre) => `<section class="s a-top"><div class="wrap"><h1>${T(S.title)}</h1><p>${T(S.text)}</p></div></section><section class="s"><div class="wrap">${cards(c, lang, arts, pre, '')}</div></section>`,
      url => [{ '@type': 'CollectionPage', '@id': url, url, name: pick(S.title, lang), inLanguage: lang }, crumbs(url)]);
    for (const a of arts) {
      const g = slugOf(a), p = { ar: base.ar + g + '/', en: base.en + g + '/', title: pick(a.seoTitle, lang) ? a.seoTitle : a.title, desc: a.excerpt, image: abs(a.image), type: 'article' };
      const date = /^\d{4}-\d\d-\d\d$/.test(a.date) ? a.date : new Date().toISOString().slice(0, 10);
      const own = picsOf(pick(a.body, lang)).map(x => abs(x.src)); pics[`${root}blog/${g}/`] = [...own, abs(a.image)].filter(Boolean);
      page(`${root}blog/${g}/index.html`, lang, d0 + 1, p, (home, pre) => articlePage(c, lang, a, { home, pre }),
        url => [{ '@type': 'Article', '@id': url + '#article', headline: pick(a.title, lang), description: pick(a.excerpt, lang), image: [...own, abs(a.image)].filter(Boolean), datePublished: date, dateModified: date, inLanguage: lang === 'ar' ? 'ar-EG' : 'en', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Volcano', url: site }, publisher: { '@type': 'EducationalOrganization', '@id': site + '#org', name: 'Volcano', logo: site + 'assets/icon-512.png' } }, crumbs(url, pick(a.title, lang))]);
    }
  }
  urls.push(['blog/', 'en/blog/'], ...arts.map(a => [`blog/${slugOf(a)}/`, `en/blog/${slugOf(a)}/`]));
}

for (const lang of ['ar', 'en']) {
  const pre = lang === 'en' ? '../' : '', url = lang === 'en' ? site + 'en/' : site;
  write(lang === 'en' ? 'en/index.html' : 'index.html', () => `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" data-mode="${modeOf(c)}" data-default="${modeOf(c)}">
<head>${renderHead(c, lang, { site, url, pre })}
<style id="theme">${themeCSS(c, lang)}</style><style>${css.replaceAll('../fonts/', pre + 'fonts/')}</style>
<script type="application/ld+json">${jsonLd(c, lang, site)}</script></head>
<body>${sprite()}<div id="app">${renderBody(c, lang, { pre })}</div>
<script type="application/json" id="cfg">${j(cfg)}</script><script type="application/json" id="content">${j(lite)}</script>
<script type="module" src="${pre}js/site.js"></script></body></html>`);
}
write('dash/config.js', () => `export default ${j({ backend, site })};`);
write('content.json', () => JSON.stringify(c));
const shown = c.sections.filter(s => s.visible !== false).flatMap(s => [s, ...(s.items || [])]).map(s => abs(s.image)).filter(Boolean); pics[''] = pics['en/'] = [...new Set(shown)];
const day = new Date().toISOString().slice(0, 10);
write('sitemap.xml', () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.flatMap(([a, e]) => [a, e].map(u => `<url><loc>${site + u}</loc><lastmod>${day}</lastmod><xhtml:link rel="alternate" hreflang="ar" href="${site + a}"/><xhtml:link rel="alternate" hreflang="en" href="${site + e}"/><xhtml:link rel="alternate" hreflang="x-default" href="${site + a}"/>${(pics[u] || []).map(x => `<image:image><image:loc>${esc(x)}</image:loc></image:image>`).join('')}</url>`)).join('')}</urlset>`);
write('robots.txt', () => `User-agent: *\nAllow: /\nDisallow: /dash/\n\nSitemap: ${site}sitemap.xml\n`);
const L = l => { const P = x => String(pick(x, l)).replace(/\*/g, '').replace(/\n/g, ' '), secs = c.sections.filter(s => s.visible !== false); return `${P(c.seo.llmsSummary)}\n\n${secs.filter(s => s.type === 'teacher').map(s => P(s.text)).join('\n')}\n\n### ${l === 'ar' ? 'الأسعار' : 'Prices'}\n${c.courses.filter(p => p.visible !== false).map(p => `- ${P(p.name)}: ${money(p.price)} EGP ${l === 'ar' ? 'للطالب' : 'per student'}. ${p.points.map(P).join('. ')}.`).join('\n')}\n\n### ${l === 'ar' ? 'أسئلة' : 'Questions'}\n${secs.filter(s => s.type === 'faq').flatMap(s => s.items).map(x => `**${P(x.q)}** ${P(x.a)}`).join('\n\n')}\n\n### ${l === 'ar' ? 'مقالات' : 'Articles'}\n${arts.map(a => `- [${P(a.title)}](${site}${l === 'en' ? 'en/' : ''}blog/${slugOf(a)}/): ${P(a.excerpt)}`).join('\n')}`; };
write('llms.txt', () => `# ${pick(c.settings.name, 'en')}\n\n> ${pick(c.seo.llmsSummary, 'en')}\n\n- [العربية](${site})\n- [English](${site}en/)\n- WhatsApp: +${c.settings.whatsapp}\n\n## English\n${L('en')}\n\n## العربية\n${L('ar')}\n`);
write('404.html', () => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Volcano</title><style>${themeCSS(c, 'ar')}body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;background:var(--wine);color:var(--paper);font-family:system-ui;text-align:center;padding:24px}a{color:inherit;font-size:1.2rem}</style><h1>الصفحة دي مش موجودة</h1><a href="${site}">ارجع للرئيسية</a>`);
  return out;
}
