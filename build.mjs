// node build.mjs            -> builds dist/ from src/content.json
// node build.mjs --pull     -> first pulls the latest published content from the dashboard backend
import fs from 'node:fs'; import path from 'node:path';
import { renderBody, renderHead } from './src/page.mjs';
import { themeCSS, sprite, jsonLd, pick, money, esc, article, cards, slugOf, articlesOf } from './public/js/render.js';

const cfg = JSON.parse(fs.readFileSync('src/config.json', 'utf8'));
if (process.env.BACKEND) cfg.backend = process.env.BACKEND;
if (process.env.SITE_URL) cfg.siteUrl = process.env.SITE_URL;
let c = JSON.parse(fs.readFileSync('src/content.json', 'utf8'));
if (process.argv.includes('--pull') && cfg.backend) {
  try {
    const r = await (await fetch(`${cfg.backend}?a=content&rev=0`, { signal: AbortSignal.timeout(30000) })).json();
    if (r.content && Array.isArray(r.content.sections) && r.content.rev > (c.rev || 0)) { c = r.content; fs.writeFileSync('src/content.json', JSON.stringify(c, null, 2) + '\n'); console.log('pulled rev', c.rev); }
    else console.log('content already up to date');
  } catch (e) { console.log('pull failed, building the committed content:', e.message); }
}
const site = cfg.siteUrl.replace(/\/?$/, '/'), out = process.env.OUT || 'dist', v = Date.now().toString(36);
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync('public', out, { recursive: true });
const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(out, p)), { recursive: true }); fs.writeFileSync(path.join(out, p), s); };
const css = fs.readFileSync('public/css/site.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '');
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');

const lite = { ...c, articles: (c.articles || []).map(({ body, ...a }) => a) };   // the home page does not carry article bodies
const arts = articlesOf(c), urls = [['', 'en/']];
const abs = u => !u ? undefined : u.startsWith('assets/') ? site + u : u.startsWith('http') ? u : undefined;
function page(file, lang, depth, p, main, ld) {
  const pre = '../'.repeat(depth), home = lang === 'en' ? '../'.repeat(depth - 1) : pre, url = lang === 'en' ? p.en : p.ar, other = (lang === 'en' ? p.ar : p.en).replace(site, pre);
  write(file, `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head>${renderHead(c, lang, { site, url, pre, p })}
<style>${themeCSS(c, lang)}${css.replaceAll('../fonts/', pre + 'fonts/')}</style>
<script type="application/ld+json">${j({ '@context': 'https://schema.org', '@graph': ld(url) })}</script></head>
<body>${sprite()}${renderBody(c, lang, { pre, home, main: main(home, pre), otherHref: other })}</body></html>`);
}
if (arts.length) {
  const S = c.sections.find(s => s.type === 'articles') || { title: { ar: 'مقالات', en: 'Articles' }, text: { ar: '', en: '' } };
  for (const lang of ['ar', 'en']) {
    const T = v => esc(pick(v, lang)), root = lang === 'en' ? 'en/' : '', d0 = lang === 'en' ? 2 : 1, U = k => T(c.ui[k]), base = { ar: site + 'blog/', en: site + 'en/blog/' };
    const crumbs = (url, name) => ({ '@type': 'BreadcrumbList', itemListElement: [[pick(c.settings.name, lang), site + root], [pick(S.title, lang), base[lang]], ...(name ? [[name, url]] : [])].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) });
    page(root + 'blog/index.html', lang, d0, { ...base, title: { ar: 'مقالات عن تعلّم الكمانجا | Volcano', en: 'Articles on Learning the Violin | Volcano' }, desc: S.text },
      (home, pre) => `<section class="s dark a-top"><div class="wrap"><h1>${T(S.title)}</h1><p>${T(S.text)}</p></div></section><section class="s"><div class="wrap">${cards(c, lang, arts, pre, '')}</div></section>`,
      url => [{ '@type': 'CollectionPage', '@id': url, url, name: pick(S.title, lang), inLanguage: lang }, crumbs(url)]);
    for (const a of arts) {
      const g = slugOf(a), p = { ar: base.ar + g + '/', en: base.en + g + '/', title: pick(a.seoTitle, lang) ? a.seoTitle : a.title, desc: a.excerpt, image: abs(a.image), type: 'article' };
      const date = /^\d{4}-\d\d-\d\d$/.test(a.date) ? a.date : new Date().toISOString().slice(0, 10), rest = arts.filter(x => x !== a), at = arts.indexOf(a), next = [...rest.slice(at), ...rest.slice(0, at)].slice(0, 3);
      const booking = c.sections.find(s => s.type === 'booking' && s.visible !== false), shown = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'long' }).format(new Date(date + 'T12:00:00Z'));
      page(`${root}blog/${g}/index.html`, lang, d0 + 1, p, (home, pre) => `<article><header class="s dark a-top"><div class="wrap"><nav class="crumb"><a href="${home}">${U('home')}</a><a href="../">${T(S.title)}</a></nav><h1>${T(a.title)}</h1><p>${T(a.excerpt)}</p><p class="meta"><time datetime="${date}">${shown}</time></p></div></header>
<div class="s a-body"><div class="wrap">${a.image ? `<img src="${esc(a.image.startsWith('assets/') ? pre + a.image : a.image)}" alt="${T(a.imageAlt)}" width="1000" height="1000" decoding="async">` : ''}<div class="prose">${article(pick(a.body, lang), home || './')}
<aside class="plan inv a-cta"><h2>${U('articleCta')}</h2><p>${U('articleCtaText')}</p><a class="btn" href="${booking ? home + '#' + esc(booking.id) : esc('https://wa.me/' + c.settings.whatsapp)}">${T(c.settings.headerCta)}</a></aside></div></div></div></article>
${next.length ? `<section class="s"><div class="wrap"><div class="head"><h2>${U('more')}</h2></div>${cards(c, lang, next, pre, '../')}</div></section>` : ''}`,
        url => [{ '@type': 'Article', '@id': url + '#article', headline: pick(a.title, lang), description: pick(a.excerpt, lang), image: abs(a.image), datePublished: date, dateModified: date, inLanguage: lang === 'ar' ? 'ar-EG' : 'en', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Volcano', url: site }, publisher: { '@type': 'EducationalOrganization', '@id': site + '#org', name: 'Volcano', logo: site + 'assets/icon-512.png' } }, crumbs(url, pick(a.title, lang))]);
    }
  }
  urls.push(['blog/', 'en/blog/'], ...arts.map(a => [`blog/${slugOf(a)}/`, `en/blog/${slugOf(a)}/`]));
}

for (const lang of ['ar', 'en']) {
  const pre = lang === 'en' ? '../' : '', url = lang === 'en' ? site + 'en/' : site;
  write(lang === 'en' ? 'en/index.html' : 'index.html', `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>${renderHead(c, lang, { site, url, pre })}
<style id="theme">${themeCSS(c, lang)}</style><style>${css.replaceAll('../fonts/', pre + 'fonts/')}</style>
<script type="application/ld+json">${jsonLd(c, lang, site)}</script></head>
<body>${sprite()}<div id="app">${renderBody(c, lang, { pre })}</div>
<script type="application/json" id="cfg">${j({ backend: cfg.backend })}</script><script type="application/json" id="content">${j(lite)}</script>
<script type="module" src="${pre}js/site.js?v=${v}"></script></body></html>`);
}
write('dash/config.js', `export default ${j({ backend: cfg.backend, site })};`);
write('content.json', JSON.stringify(c));
const day = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.flatMap(([a, e]) => [a, e].map(u => `<url><loc>${site + u}</loc><lastmod>${day}</lastmod><xhtml:link rel="alternate" hreflang="ar" href="${site + a}"/><xhtml:link rel="alternate" hreflang="en" href="${site + e}"/><xhtml:link rel="alternate" hreflang="x-default" href="${site + a}"/></url>`)).join('')}</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /dash/\n\nSitemap: ${site}sitemap.xml\n`);
const L = l => { const P = x => String(pick(x, l)).replace(/\*/g, '').replace(/\n/g, ' '), secs = c.sections.filter(s => s.visible !== false); return `${P(c.seo.llmsSummary)}\n\n${secs.filter(s => s.type === 'teacher').map(s => P(s.text)).join('\n')}\n\n### ${l === 'ar' ? 'الأسعار' : 'Prices'}\n${c.courses.filter(p => p.visible !== false).map(p => `- ${P(p.name)}: ${money(p.price)} EGP ${l === 'ar' ? 'للطالب' : 'per student'}. ${p.points.map(P).join('. ')}.`).join('\n')}\n\n### ${l === 'ar' ? 'أسئلة' : 'Questions'}\n${secs.filter(s => s.type === 'faq').flatMap(s => s.items).map(x => `**${P(x.q)}** ${P(x.a)}`).join('\n\n')}\n\n### ${l === 'ar' ? 'مقالات' : 'Articles'}\n${arts.map(a => `- [${P(a.title)}](${site}${l === 'en' ? 'en/' : ''}blog/${slugOf(a)}/): ${P(a.excerpt)}`).join('\n')}`; };
write('llms.txt', `# ${pick(c.settings.name, 'en')}\n\n> ${pick(c.seo.llmsSummary, 'en')}\n\n- [العربية](${site})\n- [English](${site}en/)\n- WhatsApp: +${c.settings.whatsapp}\n\n## English\n${L('en')}\n\n## العربية\n${L('ar')}\n`);
write('404.html', `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Volcano</title><style>${themeCSS(c, 'ar')}body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;background:var(--wine);color:var(--paper);font-family:system-ui;text-align:center;padding:24px}a{color:inherit;font-size:1.2rem}</style><h1>الصفحة دي مش موجودة</h1><a href="${site}">ارجع للرئيسية</a>`);
write('.nojekyll', '');
console.log('built', out, 'rev', c.rev, cfg.backend ? 'with backend' : 'DEMO (no backend)');
