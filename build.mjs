// node build.mjs            -> builds dist/ from src/content.json
// node build.mjs --pull     -> first pulls the latest published content from the dashboard backend
import fs from 'node:fs'; import path from 'node:path';
import { renderBody, renderHead } from './src/page.mjs';
import { themeCSS, sprite, jsonLd, pick, money } from './public/js/render.js';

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

for (const lang of ['ar', 'en']) {
  const pre = lang === 'en' ? '../' : '', url = lang === 'en' ? site + 'en/' : site;
  write(lang === 'en' ? 'en/index.html' : 'index.html', `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>${renderHead(c, lang, { site, url, pre })}
<style id="theme">${themeCSS(c, lang)}</style><style>${css.replaceAll('../fonts/', pre + 'fonts/')}</style>
<script type="application/ld+json">${jsonLd(c, lang, site)}</script></head>
<body>${sprite()}<div id="app">${renderBody(c, lang, { pre })}</div>
<script type="application/json" id="cfg">${j({ backend: cfg.backend })}</script><script type="application/json" id="content">${j(c)}</script>
<script type="module" src="${pre}js/site.js?v=${v}"></script></body></html>`);
}
write('dash/config.js', `export default ${j({ backend: cfg.backend, site })};`);
write('content.json', JSON.stringify(c));
const day = new Date().toISOString().slice(0, 10), alt = `<xhtml:link rel="alternate" hreflang="ar" href="${site}"/><xhtml:link rel="alternate" hreflang="en" href="${site}en/"/><xhtml:link rel="alternate" hreflang="x-default" href="${site}"/>`;
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>${site}</loc><lastmod>${day}</lastmod>${alt}</url><url><loc>${site}en/</loc><lastmod>${day}</lastmod>${alt}</url></urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /dash/\n\nSitemap: ${site}sitemap.xml\n`);
const L = l => { const P = x => String(pick(x, l)).replace(/\*/g, '').replace(/\n/g, ' '), secs = c.sections.filter(s => s.visible !== false); return `${P(c.seo.llmsSummary)}\n\n${secs.filter(s => s.type === 'teacher').map(s => P(s.text)).join('\n')}\n\n### ${l === 'ar' ? 'الأسعار' : 'Prices'}\n${c.courses.filter(p => p.visible !== false).map(p => `- ${P(p.name)}: ${money(p.price)} EGP ${l === 'ar' ? 'للطالب' : 'per student'}. ${p.points.map(P).join('. ')}.`).join('\n')}\n\n### ${l === 'ar' ? 'أسئلة' : 'Questions'}\n${secs.filter(s => s.type === 'faq').flatMap(s => s.items).map(x => `**${P(x.q)}** ${P(x.a)}`).join('\n\n')}`; };
write('llms.txt', `# ${pick(c.settings.name, 'en')}\n\n> ${pick(c.seo.llmsSummary, 'en')}\n\n- [العربية](${site})\n- [English](${site}en/)\n- WhatsApp: +${c.settings.whatsapp}\n\n## English\n${L('en')}\n\n## العربية\n${L('ar')}\n`);
write('404.html', `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Volcano</title><style>${themeCSS(c, 'ar')}body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;background:var(--wine);color:var(--paper);font-family:system-ui;text-align:center;padding:24px}a{color:inherit;font-size:1.2rem}</style><h1>الصفحة دي مش موجودة</h1><a href="${site}">ارجع للرئيسية</a>`);
write('.nojekyll', '');
console.log('built', out, 'rev', c.rev, cfg.backend ? 'with backend' : 'DEMO (no backend)');
