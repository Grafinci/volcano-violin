// node tools/redirects.mjs -> dist/ : small pages for the old GitHub address that send people and Google to volcano-academy.com
import fs from 'node:fs'; import path from 'node:path'; import { pages } from '../src/site.mjs';
const { siteUrl } = JSON.parse(fs.readFileSync('src/config.json', 'utf8')), c = JSON.parse(fs.readFileSync('src/content.json', 'utf8'));
fs.rmSync('dist', { recursive: true, force: true });
const put = (p, to) => { fs.mkdirSync(path.dirname('dist/' + p), { recursive: true }); fs.writeFileSync('dist/' + p, `<!doctype html><html><head><meta charset="utf-8"><title>Volcano</title><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0;url=${to}"></head><body><a href="${to}">volcano-academy.com</a></body></html>`); };
for (const p of Object.keys(pages(c, { site: siteUrl }, '')).filter(p => p.endsWith('index.html'))) put(p, siteUrl + p.replace('index.html', ''));
put('dash/index.html', siteUrl + 'dash/'); put('404.html', siteUrl);
