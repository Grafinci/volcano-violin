// node build.mjs          -> .static/ : the files Cloudflare serves as they are (pages come from the Worker)
// node build.mjs --full   -> dist/    : a complete static copy from src/content.json, for a quick local look
import fs from 'node:fs'; import path from 'node:path'; import { pages } from './src/site.mjs';
const full = process.argv.includes('--full'), out = full ? 'dist' : '.static';
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync('public', out, { recursive: true });
if (full) {
  const cfg = JSON.parse(fs.readFileSync('src/config.json', 'utf8')), c = JSON.parse(fs.readFileSync('src/content.json', 'utf8'));
  for (const [p, f] of Object.entries(pages(c, { site: cfg.siteUrl }, fs.readFileSync('public/css/site.css', 'utf8')))) { fs.mkdirSync(path.dirname(path.join(out, p)), { recursive: true }); fs.writeFileSync(path.join(out, p), f()); }
}
console.log('built', out);
