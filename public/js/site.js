import { renderBody, themeCSS, pick, waLink, money } from './render.js';

const root = document.documentElement, app = document.getElementById('app');
const cfg = JSON.parse(document.getElementById('cfg').textContent);
let content = JSON.parse(document.getElementById('content').textContent);
const lang = root.lang === 'en' ? 'en' : 'ar', pre = lang === 'en' ? '../' : '';
const preview = new URLSearchParams(location.search).has('preview') && window.parent !== window;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';

/* ---------- sound: Karplus-Strong plucked string, open violin strings G D A E ---------- */
const HZ = [196, 293.66, 440, 659.25], buffers = [];
let ac;
function sound(i, vol = .5) {
  if (!ac) return;
  if (!buffers[i]) {
    const sr = ac.sampleRate, n = Math.floor(sr * 1.8), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    const N = Math.round(sr / HZ[i]), ring = Float32Array.from({ length: N }, () => Math.random() * 2 - 1);
    for (let k = 0; k < 3; k++) for (let j = 1; j < N; j++) ring[j] = (ring[j] + ring[j - 1]) / 2;
    for (let j = 0, p = 0; j < n; j++) { const q = (p + 1) % N; d[j] = ring[p] * Math.min(1, (n - j) / 4000); ring[p] = (ring[p] + ring[q]) * .4975; p = q; }
    let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let j = 0; j < n; j++) d[j] /= m || 1;
    buffers[i] = b;
  }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffers[i]; g.gain.value = Math.min(.6, vol); s.connect(g).connect(ac.destination); s.start();
}
const unlock = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } };

/* ---------- string motion ---------- */
const live = new Set(); let raf = 0;
function tick(t) {
  for (const s of live) {
    const k = (t - s.t0) / 1000, a = s.amp * Math.exp(-k * 2.6);
    if (a < .15) { live.delete(s); s.draw(0); } else s.draw(a * Math.cos(k * s.w));
  }
  raf = live.size ? requestAnimationFrame(tick) : 0;
}
function pluck(s, amp) { if (!still) { s.amp = amp; s.t0 = performance.now(); live.add(s); raf ||= requestAnimationFrame(tick); } }
function makeString(svg, i, width) {
  const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', 1); p.style.setProperty('--i', i); p.setAttribute('stroke-width', width); svg.append(p);
  const s = { i, w: 46 + i * 9, amp: 0, t0: 0, x1: 0, y1: 0, x2: 0, y2: 0 };
  s.draw = a => { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1; p.setAttribute('d', `M${s.x1} ${s.y1}Q${(s.x1 + s.x2) / 2 - dy / L * a * 2} ${(s.y1 + s.y2) / 2 + dx / L * a * 2} ${s.x2} ${s.y2}`); };
  return s;
}

let ctl;
function init(first) {
  ctl?.abort(); ctl = new AbortController(); live.clear();
  const bye = fn => ctl.signal.addEventListener('abort', fn, { once: true });
  const on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, { signal: ctl.signal, ...o });

  const stage = app.querySelector('[data-stage]');
  if (stage) {
    const svg = stage.querySelector('.strings'), pegs = [...stage.querySelectorAll('.peg')];
    const strs = [5, 3.6, 2.5, 1.6].map((w, i) => makeString(svg, i, w));
    const place = () => {
      const cs = getComputedStyle(stage), v = n => parseFloat(cs.getPropertyValue(n)), W = stage.clientWidth, H = stage.clientHeight;
      strs.forEach((s, i) => { s.x1 = W * (v('--kx') + v('--kg') * (i + 1)); s.y1 = -4; s.x2 = s.x1 - H * v('--ks'); s.y2 = H + 4; s.draw(0); pegs[i].style.left = s.x2 + (H * v('--ks')) * (34 / H) + 'px'; });
    };
    place(); const ro = new ResizeObserver(place); ro.observe(stage); bye(() => ro.disconnect());
    const hit = (i, amp, vol) => { pluck(strs[i], amp); sound(i, vol); pegs[i].classList.add('on'); setTimeout(() => pegs[i].classList.remove('on'), 260); };
    let last = null;
    on(stage, 'pointermove', e => {
      const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const side = strs.map(s => Math.sign(x - (s.x1 + (s.x2 - s.x1) * (y - s.y1) / (s.y2 - s.y1))));
      if (last) side.forEach((v, i) => { if (v !== last.side[i]) { const sp = Math.min(26, 5 + Math.abs(x - last.x) * .6); hit(i, sp, sp / 50); } });
      last = { side, x };
    });
    on(stage, 'pointerleave', () => last = null);
    on(stage, 'pointerdown', e => {
      unlock(); if (e.target.closest('.peg')) return;
      const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const d = strs.map(s => Math.abs(x - (s.x1 + (s.x2 - s.x1) * (y - s.y1) / (s.y2 - s.y1)))), m = Math.min(...d);
      if (m < 30) hit(d.indexOf(m), 18, .45);
    });
    pegs.forEach((b, i) => on(b, 'click', () => { unlock(); hit(i, 20, .5); }));
    if (first) strs.forEach((s, i) => setTimeout(() => pluck(s, 14), 900 + i * 130));
  }

  app.querySelectorAll('.lessons li').forEach(li => {
    const i = +li.dataset.row, svg = li.querySelector('.line'), s = makeString(svg, 0, [5, 3.6, 2.5, 1.6][i]); s.w = 46 + i * 9;
    const place = () => { s.x2 = li.clientWidth; s.y1 = s.y2 = 1; s.draw(0); }; place();
    const ro = new ResizeObserver(place); ro.observe(li); bye(() => ro.disconnect());
    on(li, 'pointerenter', e => { if (e.pointerType === 'mouse') pluck(s, 7); });
    on(li.querySelector('.note'), 'click', () => { unlock(); pluck(s, 12); sound(i, .5); });
  });

  // Hide the floating button while the form is on screen, so it never covers a field.
  const wa = app.querySelector('.wa'), bk = app.querySelector('.is-booking');
  if (wa && bk) { const io = new IntersectionObserver(([e]) => wa.classList.toggle('away', e.isIntersecting), { rootMargin: '-25% 0px -25% 0px' }); io.observe(bk); bye(() => io.disconnect()); }
  on(app, 'click', e => {
    const c = e.target.closest('[data-course]'); if (c) { const r = [...app.querySelectorAll('[name=course]')].find(x => x.value === c.dataset.course); if (r) r.checked = true; }
    if (e.target.closest('a[href^="https://wa.me"]')) count('whatsapp');
    const m = app.querySelector('.menu[open]'); if (m && (!m.contains(e.target) || e.target.closest('a'))) m.open = false;
  });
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
const post = b => fetch(cfg.backend, { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, keepalive: true }).then(r => r.json());
function count(name) { if (!preview && cfg.backend) post({ a: 'event', name }).catch(() => { }); }

function form(f, on) {
  const ui = k => pick(content.ui[k], lang), t0 = Date.now(), blank = f.innerHTML;
  const bad = (n, msg) => { const el = f.elements[n]; el.setAttribute('aria-invalid', !!msg); document.getElementById('e-' + n).textContent = msg || ''; return !msg; };
  const vName = () => bad('name', f.elements.name.value.trim().length > 1 ? '' : ui('errName'));
  const vPhone = () => bad('phone', normPhone(f.elements.phone.value) ? '' : ui('errPhone'));
  on(f, 'input', e => { if (e.target.getAttribute('aria-invalid') === 'true') (e.target.name === 'name' ? vName : vPhone)(); });
  on(f, 'submit', async e => {
    e.preventDefault(); if (f.classList.contains('done')) return;
    const a = vName(), b = vPhone(); if (!a || !b) { f.elements[a ? 'phone' : 'name'].focus(); return; }
    const fd = new FormData(f), course = (content.courses || []).find(c => c.id === fd.get('course'));
    const lead = {
      name: fd.get('name').trim(), phone: normPhone(fd.get('phone')), course: course ? course.id : '', price: course ? course.price : 0,
      level: fd.get('level') || '', days: fd.getAll('days').join('، '), times: fd.getAll('times').join('، '), note: fd.get('note').trim(),
      lang, source: new URLSearchParams(location.search).get('utm_source') || (document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : ''), website: fd.get('website'), ms: Date.now() - t0
    };
    const L = (k, v) => v ? `\n${ui(k).replace(/\s*\(.*\)/, '')}: ${v}` : '';
    const msg = (lang === 'ar' ? 'أهلًا Volcano، عايز أحجز حصص كمانجا.' : "Hi Volcano, I'd like to book violin lessons.") + L('name', lead.name) + (course ? L('course', `${pick(course.name, lang)} (${money(course.price)} ${pick(content.settings.currency, lang)})`) : '') + L('level', lead.level) + L('days', lead.days) + L('times', lead.times) + L('note', lead.note);
    const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = ui('sending');
    let saved = false;
    if (!preview && cfg.backend) { try { saved = (await post({ a: 'lead', lead })).ok === true; } catch { } }
    if (!cfg.backend) { // demo: the dashboard opened in this same browser can read it
      try { const k = 'vlc_demo_leads', l = JSON.parse(localStorage.getItem(k) || '[]'); l.unshift({ ...lead, id: crypto.randomUUID(), created: new Date().toISOString(), status: 'new', paid: 0, group: '', memo: '' }); localStorage.setItem(k, JSON.stringify(l)); } catch { }
    }
    const d = document.createElement('div'); d.className = 'form done'; d.tabIndex = -1;
    d.innerHTML = `<h3></h3><p></p><a class="btn" target="_blank" rel="noopener"></a><button type="button" class="again"></button>`;
    d.children[0].textContent = ui(saved ? 'doneTitle' : 'waTitle'); d.children[1].textContent = ui(saved ? 'doneText' : 'waText');
    d.children[2].textContent = ui('waButton'); d.children[2].href = waLink(content, msg); d.children[3].textContent = ui('again');
    f.replaceWith(d); d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' });
    d.children[3].onclick = () => { f.innerHTML = blank; d.replaceWith(f); f.elements.name.focus(); };
  });
}

/* ---------- fresh content from the dashboard, without waiting for a rebuild ---------- */
function apply(c) {
  const y = scrollY; content = c;
  document.getElementById('theme').textContent = themeCSS(c, lang);
  document.title = pick(c.seo.title, lang);
  app.classList.add('calm'); app.innerHTML = renderBody(c, lang, { pre }); init(false); scrollTo({ top: y, behavior: 'instant' });
}
if (preview) {
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.content) apply(e.data.content);
    if (e.data.focus) document.getElementById(e.data.focus)?.scrollIntoView({ behavior: 'smooth' });
  });
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !a.getAttribute('href').startsWith('#')) e.preventDefault(); }, true);
  parent.postMessage({ ready: true }, location.origin);
} else if (cfg.backend) {
  let touched = false; const t = () => touched = true;
  app.addEventListener('input', t, { once: true });
  fetch(`${cfg.backend}?a=content&rev=${content.rev || 0}`).then(r => r.json()).then(r => { if (r.content && r.content.rev > (content.rev || 0) && !touched) apply(r.content); }).catch(() => { });
  if (!sessionStorage.vlc_v) { sessionStorage.vlc_v = 1; count('visit'); }
}
init(true);
