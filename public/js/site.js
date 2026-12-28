import { renderBody, themeCSS, pick, waLink, money, paths, articlePage, slugOf, seasonOf, STOP } from './render.js';

const root = document.documentElement, app = document.getElementById('app');
const cfg = JSON.parse(document.getElementById('cfg').textContent);
let content = JSON.parse(document.getElementById('content').textContent);
const lang = root.lang === 'en' ? 'en' : 'ar', pre = lang === 'en' ? '../' : '';
const preview = new URLSearchParams(location.search).has('preview') && window.parent !== window;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- sound: a bowed violin note (sawtooth, late vibrato, body resonances, a small room) ---------- */
let ac, out; const voices = new Set();
function build() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    const n = Math.floor(ac.sampleRate * 1.6), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
    const v = ac.createConvolver(), g = ac.createGain(); v.buffer = ir; g.gain.value = .22; out.connect(v); v.connect(g).connect(ac.destination);
  }
}
function audio() { build(); if (ac.state !== 'running') ac.resume(); return ac; }
function bow(hz, dur, vol, when) {
  const t = audio().currentTime + when, o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = hz; l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz * .006, t + .28); l.connect(lg).connect(o.frequency); lp.type = 'lowpass'; lp.frequency.value = 4200;
  let x = o; for (const [f, q, db] of [[480, 1.6, 6], [1150, 2, 5], [2900, 1.8, 7]]) { const b = ac.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = db; x.connect(b); x = b; }
  x.connect(lp).connect(g).connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .07); g.gain.setValueAtTime(vol, t + dur - .09); g.gain.linearRampToValueAtTime(0, t + dur + .06); o.start(t); l.start(t); o.stop(t + dur + .1); l.stop(t + dur + .1);
  const v = () => { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, .035); for (const s of [o, l]) try { s.stop(n + .25); } catch (e) { } }; voices.add(v); o.onended = () => voices.delete(v);
}
// Twinkle in A: A A E E F# F# E, D D C# C# B B A
const TUNE = [[440], [440], [659.25], [659.25], [740], [740], [659.25, 2], [587.33], [587.33], [554.37], [554.37], [493.88], [493.88], [440, 2]];

// The ribbon is cut: two snips of the blades, then two open strings.
if (root.matches('.shut,.gated')) setTimeout(() => { try { build(); } catch (e) { } }, 350); // ready while the door is still closed, so the cut itself never stutters
addEventListener('vlc-open', () => {
  try {
    const t = audio().currentTime + .15; for (const [d, v] of [[0, .3], [.035, .5]]) { const n = Math.floor(ac.sampleRate * .05), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0), s = ac.createBufferSource(), h = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); s.buffer = b; h.type = 'highpass'; h.frequency.value = 3200; g.gain.value = v; s.connect(h).connect(g).connect(out); s.start(t + d); }
    bow(440, .7, .12, .5); bow(659.25, 1.5, .12, 1.15);
  } catch (e) { }
});

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), all = (s, r = app) => [...r.querySelectorAll(s)];
let ctl, pulse = 0, busy = false, quiet = () => { };
function init() {
  ctl?.abort(); ctl = new AbortController();
  const bye = fn => ctl.signal.addEventListener('abort', fn, { once: true }), on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, { signal: ctl.signal, ...o });

  // The light comes up on its own, then follows the pointer (or drifts, on a phone).
  const pic = app.querySelector('[data-light]');
  if (pic && !still) {
    let x = .2, y = -.1, tx = .46, ty = .3, o = 0, run = false; const drift = matchMedia('(hover:none)').matches;
    const step = t => { if (!run) return; if (drift) { tx = .46 + .16 * Math.sin(t / 2600); ty = .34 + .2 * Math.cos(t / 3400); } x += (tx - x) * .045; y += (ty - y) * .045; o += (.86 - o) * .03; pulse *= .93; const s = pic.style; s.setProperty('--x', x * 100 + '%'); s.setProperty('--y', y * 100 + '%'); s.setProperty('--o', Math.min(1, o + pulse)); s.setProperty('--p', pulse * .7); requestAnimationFrame(step); };
    on(pic.parentElement, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const r = pic.getBoundingClientRect(); tx = clamp((e.clientX - r.left) / r.width); ty = clamp((e.clientY - r.top) / r.height); });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !run) { run = true; requestAnimationFrame(step); } else if (!e.isIntersecting) run = false; }); io.observe(pic); bye(() => { run = false; io.disconnect(); });
  }
  // Words light up as you read.
  if (!still) all('[data-say]').forEach(p => {
    const w = p.textContent.split(' '); p.textContent = ''; const I = w.map((a, i) => { const e = document.createElement('i'); e.textContent = a; if (i) p.append(' '); p.append(e); return e; });
    const rd = () => { const r = p.getBoundingClientRect(), k = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .34)); I.forEach((a, i) => a.style.setProperty('--a', clamp(k * I.length * 1.06 - i, .22, 1))); }; on(window, 'scroll', rd, { passive: true }); rd();
  });
  // The photo follows the step.
  all('.six').forEach(s => { const li = all('.steps li', s), sets = ['.dy.st', '.nt.st'].map(q => all(q, s)), io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { const i = li.indexOf(e.target); sets.forEach(a => a.forEach((m, k) => m.classList.toggle('on', k === i))); } }), { rootMargin: '-45% 0px -50% 0px' }); li.forEach(l => io.observe(l)); bye(() => io.disconnect()); });
  // The tune: every note is a breath of light.
  all('[data-play]').forEach(b => on(b, 'click', () => {
    if (busy) return quiet(); busy = true; let t = 0; const M = all('.is-moment'), timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
    const label = b.innerHTML; b.style.minWidth = b.offsetWidth + 'px'; b.textContent = pick(content.ui.stop || STOP, lang); // the same button now stops it
    quiet = () => { timers.forEach(clearTimeout); voices.forEach(v => v()); voices.clear(); b.innerHTML = label; b.style.minWidth = ''; M.forEach(m => m.removeAttribute('style')); busy = false; quiet = () => { }; };
    TUNE.forEach(([hz, n = 1]) => { const d = .5 * n; bow(hz, d * .94, .26, t); later(() => { pulse = .4; M.forEach(m => { m.style.setProperty('--b', 1.15); m.style.setProperty('--b2', 1.09); later(() => { m.style.setProperty('--b', .5); m.style.setProperty('--b2', .97); }, d * 520); }); }, t * 1000); t += d; });
    later(() => { voices.clear(); quiet(); }, t * 1000 + 300);
  }));
  on(document, 'visibilitychange', () => document.hidden && quiet()); bye(() => quiet());
  on(app, 'click', e => { if (e.target.closest('a[href^="https://wa.me"]')) count('whatsapp'); const m = app.querySelector('.menu[open]'); if (m && (!m.contains(e.target) || e.target.closest('a'))) m.open = false; });
  const f = app.querySelector('[data-form]'); if (f) form(f, on);
}

/* ---------- booking ---------- */
const digits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
export function normPhone(v) {
  let d = digits(v).replace(/[^\d+]/g, ''); const intl = /^(\+|00)/.test(d); d = d.replace(/^\+|^00/, '').replace(/\D/g, '');
  if (/^01[0125]\d{8}$/.test(d)) return '2' + d;
  if (/^1[0125]\d{8}$/.test(d)) return '20' + d;
  if (/^201[0125]\d{8}$/.test(d)) return d;
  return intl && !d.startsWith('20') && d.length >= 9 && d.length <= 15 ? d : '';
}
const post = b => fetch(cfg.backend, { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'application/json' }, keepalive: true }).then(r => r.json());
function count(name) { if (!preview && cfg.backend) post({ a: 'event', name }).catch(() => { }); }

function form(f, on) {
  const ui = k => pick(content.ui[k], lang), blank = f.innerHTML;
  const bad = (n, msg) => { const el = f.elements[n]; el.setAttribute('aria-invalid', !!msg); document.getElementById('e-' + n).textContent = msg || ''; return !msg; };
  const vName = () => bad('name', f.elements.name.value.trim().length > 1 ? '' : ui('errName'));
  const vPhone = () => bad('phone', normPhone(f.elements.phone.value) ? '' : ui('errPhone'));
  on(f, 'input', e => { if (e.target.getAttribute('aria-invalid') === 'true') (e.target.name === 'name' ? vName : vPhone)(); });
  on(f, 'submit', e => {
    e.preventDefault(); if (f.classList.contains('done')) return;
    const a = vName(), b = vPhone(); if (!a || !b) { f.elements[a ? 'phone' : 'name'].focus(); return; }
    const fd = new FormData(f), course = (content.courses || []).find(c => c.id === fd.get('course'));
    const lead = {
      name: fd.get('name').trim(), phone: normPhone(fd.get('phone')), course: course ? course.id : '', 
      level: fd.get('level') || '', days: fd.getAll('days').join('، '), times: fd.getAll('times').join('، '), note: fd.get('note').trim()
    };
    const L = (k, v) => v ? `\n${ui(k).replace(/\s*\(.*\)/, '')}: ${v}` : '';
    const msg = (lang === 'ar' ? 'أهلًا Volcano، عايز أحجز حصص كمانجا.' : "Hi Volcano, I'd like to book violin lessons.") + L('name', lead.name) + (course ? L('course', `${pick(course.name, lang)} (${money(course.price)} ${pick(content.settings.currency, lang)})`) : '') + L('level', lead.level) + L('days', lead.days) + L('times', lead.times) + L('note', lead.note);
    // WhatsApp only: nothing is stored. Opened inside the click so the browser does not block it.
    const href = waLink(content, msg);
    if (!preview) { count('whatsapp'); window.open(href, '_blank', 'noopener'); }
    const d = document.createElement('div'); d.className = 'form done'; d.tabIndex = -1;
    d.innerHTML = `<h3></h3><p></p><a class="cta" target="_blank" rel="noopener"></a><button type="button" class="lk"></button>`;
    d.children[0].textContent = ui('waTitle'); d.children[1].textContent = ui('waText');
    d.children[2].textContent = ui('waButton'); d.children[2].href = href; d.children[3].textContent = ui('again');
    f.replaceWith(d); d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' });
    d.children[3].onclick = () => { f.innerHTML = blank; d.replaceWith(f); f.elements.name.focus(); };
  });
}

/* ---------- fresh content from the dashboard, without waiting for a rebuild ---------- */
let edit = null, open = '';
function apply(c) {
  const y = scrollY; content = c; document.getElementById('theme').textContent = themeCSS(c, lang); document.title = pick(c.seo.title, lang);
  const P = edit && paths(c), a = open && (c.articles || []).find(x => slugOf(x) === open);
  app.classList.add('calm'); app.innerHTML = renderBody(c, lang, { pre, edit: P, main: a ? articlePage(c, lang, a, { pre, P }) : '' }); if (edit) edit.decorate(app); dispatchEvent(new CustomEvent('vlc-snow', { detail: seasonOf(c).snow })); init(); scrollTo({ top: y, behavior: 'instant' });
}
if (preview) {
  import('./edit.js').then(m => {
    edit = m; m.start({ lang, app, content: () => content });
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data) return; const d = e.data;
      if ('article' in d && d.article !== open) { open = d.article || ''; scrollTo({ top: 0, behavior: 'instant' }); }
      if (d.content) apply(d.content); if (d.focus) document.getElementById(d.focus)?.scrollIntoView({ behavior: 'smooth' });
    });
    parent.postMessage({ ready: true }, location.origin);
  });
} else if (cfg.backend) {
  let touched = false; const t = () => touched = true;
  app.addEventListener('input', t, { once: true });
  if (!cfg.ssr) fetch(`${cfg.backend}?a=content&rev=${content.rev || 0}`).then(r => r.json()).then(r => { if (r.content && r.content.rev > (content.rev || 0) && !touched) apply(r.content); }).catch(() => { });
  if (!sessionStorage.vlc_v) { sessionStorage.vlc_v = 1; count('visit'); }
}
init();
