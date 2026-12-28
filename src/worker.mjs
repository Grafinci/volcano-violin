import css from '../public/css/site.css?raw'; import seed from './content.json'; import cfg from './config.json'; import { pages } from './site.mjs';

const SITE = cfg.siteUrl, INDEXNOW = '7c1f0e5ab2d9463c8e10f4a6b3d27915', KEEP = 30, enc = new TextEncoder();
const LEADS = ['id', 'created', 'status', 'name', 'phone', 'course', 'price', 'paid', 'group', 'level', 'days', 'times', 'note', 'memo', 'lang', 'source'];
const SESSIONS = ['id', 'date', 'time', 'minutes', 'title', 'leadId', 'group', 'course', 'status', 'memo'];
const TYPES = { html: 'text/html; charset=utf-8', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8' };
const SAFE = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Strict-Transport-Security': 'max-age=31536000', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; frame-src 'self' https://www.youtube-nocookie.com; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': TYPES.json, 'Cache-Control': 'no-store', ...SAFE } });

/* ---------- pages, rendered from the latest published content ---------- */
let memo = { rev: -1, map: null };
async function site(env) {
  let rev = 0;
  try { rev = (await env.DB.prepare('SELECT MAX(rev) r FROM versions').first())?.r || 0; } catch (e) { if (memo.map) return memo; console.error('db', e.message); }
  if (memo.map && memo.rev === rev) return memo;
  let c = seed; if (rev) c = JSON.parse((await env.DB.prepare('SELECT json FROM versions WHERE rev = ?').bind(rev).first()).json);
  return memo = { rev, map: pages(c, { site: SITE, backend: '/api', ssr: true }, css) };
}

/* ---------- login ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function derive(pw, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 20000 }, k, 256)); }
const get = async (env, k) => (await env.DB.prepare('SELECT v FROM kv WHERE k = ? AND (exp IS NULL OR exp > ?)').bind(k, Date.now()).first())?.v;
const put = (env, k, v, ttl) => env.DB.prepare('INSERT INTO kv (k, v, exp) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, exp = excluded.exp').bind(k, String(v), ttl ? Date.now() + ttl : null).run();
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function session(env) {
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('DELETE FROM kv WHERE exp IS NOT NULL AND exp < ?').bind(Date.now()).run(); await put(env, 's:' + await sha(t), 1, 12 * 3600e3); return { ok: true, token: t };
}
async function login(env, pw, ip) {
  const k = 'bad:' + (await sha('ip' + ip)).slice(0, 24), bad = Number(await get(env, k) || 0); if (bad >= 10) return { ok: false, error: 'locked' };
  const saved = await get(env, 'pw'); if (!saved) return { ok: false, error: 'setup' };
  const [salt, h] = saved.split(':'); if (!same(await derive(String(pw || '').slice(0, 200), salt), h)) { await put(env, k, bad + 1, 15 * 60e3); return { ok: false, error: 'password' }; }
  return session(env);
}
async function setPw(env, pw) { const salt = crypto.randomUUID(); await env.DB.batch([env.DB.prepare("DELETE FROM kv WHERE k LIKE 's:%'")]); await put(env, 'pw', salt + ':' + await derive(pw, salt)); return session(env); }

/* ---------- dashboard data ---------- */
const val = v => String(v ?? '').slice(0, 1000);
const q = c => `"${c}"`;
const insert = (env, t, cols, o) => env.DB.prepare(`INSERT INTO ${t} (${cols.map(q)}) VALUES (${cols.map(() => '?')})`).bind(...cols.map(c => val(o[c])));
async function patch(env, t, cols, id, p) {
  const ks = Object.keys(p || {}).filter(k => cols.includes(k) && k !== 'id' && k !== 'created'); if (!ks.length) return { ok: true };
  const r = await env.DB.prepare(`UPDATE ${t} SET ${ks.map(k => q(k) + ' = ?')} WHERE id = ?`).bind(...ks.map(k => val(p[k])), String(id)).run(); return r.meta.changes ? { ok: true } : { ok: false, error: 'not_found' };
}
const del = async (env, t, id) => (await env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(String(id)).run()).meta.changes ? { ok: true } : { ok: false, error: 'not_found' };
const cairo = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());

async function ping(c) {
  const urls = Object.keys(pages(c, { site: SITE, backend: '/api', ssr: true }, css)).filter(p => p.endsWith('index.html')).map(p => SITE + p.slice(0, -10));
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).hostname, key: INDEXNOW, urlList: urls }) }); console.log('indexnow', r.status, urls.length);
}

async function api(b, env, ip, later) {
  if (b.a === 'event') {
    if (!['visit', 'whatsapp'].includes(b.name)) return { ok: false };
    await env.DB.prepare('INSERT INTO events (date, event, count) VALUES (?, ?, 1) ON CONFLICT(date, event) DO UPDATE SET count = count + 1').bind(cairo(), b.name).run(); return { ok: true };
  }
  if (b.a === 'login') return login(env, b.pw, ip);
  const key = b.token && 's:' + await sha(String(b.token)); if (!key || !await get(env, key)) return { ok: false, error: 'auth' };
  const last = async () => (await env.DB.prepare('SELECT MAX(rev) r FROM versions').first())?.r || 0;
  switch (b.a) {
    case 'all': {
      const [l, s, e, v] = await env.DB.batch(['SELECT * FROM leads ORDER BY created DESC', 'SELECT * FROM sessions', 'SELECT * FROM events ORDER BY date DESC LIMIT 120', 'SELECT json FROM versions ORDER BY rev DESC LIMIT 1'].map(x => env.DB.prepare(x)));
      return { ok: true, leads: l.results, sessions: s.results, events: e.results, content: v.results[0] ? JSON.parse(v.results[0].json) : null };
    }
    case 'addLead': { const item = { ...b.item, id: crypto.randomUUID(), created: new Date().toISOString() }; await insert(env, 'leads', LEADS, item).run(); return { ok: true, item }; }
    case 'patchLead': return patch(env, 'leads', LEADS, b.id, b.patch);
    case 'delLead': return del(env, 'leads', b.id);
    case 'addSessions': { const items = (b.items || []).slice(0, 60).map(s => ({ ...s, id: crypto.randomUUID() })); if (items.length) await env.DB.batch(items.map(s => insert(env, 'sessions', SESSIONS, s))); return { ok: true, items }; }
    case 'patchSession': return patch(env, 'sessions', SESSIONS, b.id, b.patch);
    case 'delSession': return del(env, 'sessions', b.id);
    case 'save': {
      const c = b.content, r = await last(); if (!c || !Array.isArray(c.sections) || !Array.isArray(c.courses) || !c.settings || !c.theme || !c.seo || !c.ui) return { ok: false, error: 'bad_content' };
      if (r && Number(b.base) !== r) return { ok: false, error: 'conflict' };
      c.rev = r + 1; const s = JSON.stringify(c); if (enc.encode(s).length > 1.8e6) return { ok: false, error: 'too_big' };
      try { for (const f of Object.values(pages(c, { site: SITE, backend: '/api', ssr: true }, css))) f(); } catch (e) { console.error('render', e.message); return { ok: false, error: 'bad_content' }; } // never publish content that cannot be drawn
      await env.DB.batch([env.DB.prepare('INSERT INTO versions (rev, date, json) VALUES (?, ?, ?)').bind(c.rev, new Date().toISOString(), s), env.DB.prepare('DELETE FROM versions WHERE rev <= ?').bind(c.rev - KEEP)]); later(c); return { ok: true, rev: c.rev };
    }
    case 'versions': return { ok: true, versions: (await env.DB.prepare('SELECT rev, date FROM versions ORDER BY rev DESC').all()).results };
    case 'version': { const v = await env.DB.prepare('SELECT json FROM versions WHERE rev = ?').bind(Number(b.rev)).first(); return v ? { ok: true, content: JSON.parse(v.json) } : { ok: false, error: 'not_found' }; }
    case 'upload': {
      const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(b.data || ''); if (!m || m[2].length > 2.4e6) return { ok: false, error: 'image' };
      const id = hex(crypto.getRandomValues(new Uint8Array(12))); await env.DB.prepare('INSERT INTO images (id, type, data, created) VALUES (?, ?, ?, ?)').bind(id, m[1], Uint8Array.from(atob(m[2]), x => x.charCodeAt(0)), new Date().toISOString()).run(); return { ok: true, url: 'img/' + id };
    }
    case 'password': return String(b.pw || '').length < 8 ? { ok: false, error: 'short' } : setPw(env, String(b.pw).slice(0, 200));
    case 'logout': await env.DB.prepare('DELETE FROM kv WHERE k = ?').bind(key).run(); return { ok: true };
  }
  return { ok: false, error: 'unknown' };
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (u.protocol === 'http:' && u.hostname.endsWith(new URL(SITE).hostname)) return Response.redirect(SITE.slice(0, -1) + p + u.search, 301);
    if (u.hostname === 'www.' + new URL(SITE).hostname) return Response.redirect(SITE.slice(0, -1) + p + u.search, 301);
    try {
      if (p === '/api') {
        if (req.method !== 'POST') return json({ ok: true });
        if (req.headers.get('Origin') !== u.origin) return json({ ok: false, error: 'origin' }, 403);
        if (Number(req.headers.get('Content-Length') || 0) > 3e6) return json({ ok: false, error: 'too_big' }, 413);
        let b; try { b = await req.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
        return json(await api(b, env, req.headers.get('CF-Connecting-IP') || '', c => { if (u.origin + '/' === SITE) ctx.waitUntil(ping(c).catch(e => console.error('indexnow', e.message))); }));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
      if (p === `/${INDEXNOW}.txt`) return new Response(INDEXNOW, { headers: { 'Content-Type': 'text/plain' } });
      const im = /^\/img\/([a-f0-9]{24})$/.exec(p);
      if (im) { const r = await env.DB.prepare('SELECT type, data FROM images WHERE id = ?').bind(im[1]).first(); return r ? new Response(new Uint8Array(r.data), { headers: { 'Content-Type': r.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } }) : new Response('Not found', { status: 404 }); }
      if (p.startsWith('/dash/') && p !== '/dash/config.js') return env.ASSETS.fetch(req);
      const { map } = await site(env), f = p.slice(1), k = f === '' || f.endsWith('/') ? f + 'index.html' : f;
      if (Object.hasOwn(map, k) && !f.endsWith('index.html')) return new Response(map[k](), { headers: { 'Content-Type': TYPES[k.split('.').pop()], 'Cache-Control': 'public, max-age=0, must-revalidate', ...SAFE } });
      if (Object.hasOwn(map, f + '/index.html')) return Response.redirect(u.origin + p + '/' + u.search, 301);
      return new Response(map['404.html'](), { status: 404, headers: { 'Content-Type': TYPES.html, ...SAFE } });
    } catch (e) { console.error(p, e.stack || e.message); return p === '/api' ? json({ ok: false, error: 'server' }, 500) : new Response('حصلت مشكلة. جرّب تاني بعد دقيقة.', { status: 500, headers: { 'Content-Type': TYPES.html } }); }
  }
};
