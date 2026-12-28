// New Year: the ribbon-cutting at the door (home page, each time the site is opened) and a light snowfall (every page).
// Switched on, off and worded from the dashboard. Loaded only while the season is on.
const root = document.documentElement, S = window.VLC_SEASON || {}, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), $ = (t, c) => { const e = document.createElement(t); e.className = c; return e; };
const fit = (cv, w, h) => { const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x; };

/* ---------- snow ---------- */
let snowOff = null;
function snow() {
  if (still || snowOff) return;
  const cv = $('canvas', 'snow'); cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  let W, H, x, F = [], raf, last = 0, sy = scrollY, wind = 0;
  // By day each flake casts a small soft shadow, or white on cream would be invisible; at night it is simply light.
  const dot = shade => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), blob = (x, y, r, S) => { const f = g.createRadialGradient(x, y, 0, x, y, r); S.forEach(s => f.addColorStop(...s)); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }; if (shade) blob(38, 42, 22, [[0, 'rgba(116,88,76,.62)'], [.5, 'rgba(116,88,76,.3)'], [1, 'rgba(116,88,76,0)']]); blob(28, 28, 21, [[0, 'rgba(255,254,250,1)'], [.5, 'rgba(255,254,250,.96)'], [1, 'rgba(255,254,250,0)']]); return c; };
  const day = dot(true), night = dot(false);
  const flake = y => { const z = Math.random() ** 1.7; return { x: Math.random() * W, y: y ?? Math.random() * H, z, r: 2.3 + z * 5.4, v: 16 + z * 40, a: Math.random() * TAU, s: .3 + Math.random() * .6 }; };
  const size = () => { W = innerWidth; H = innerHeight; x = fit(cv, W, H); const n = Math.round(clamp(W * H / 15000, 26, 84)); while (F.length < n) F.push(flake()); F.length = n; };
  const step = t => {
    raf = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; const dy = scrollY - sy; sy = scrollY; wind = 9 * Math.sin(t / 5200) + 5 * Math.sin(t / 2100);
    x.clearRect(0, 0, W, H); const sp = root.dataset.mode === 'night' ? night : day, calm = mix(1, .5, clamp(scrollY / (H * .9), 0, 1)); // quieter once people are reading
    for (const f of F) {
      f.a += f.s * dt; f.y += f.v * dt - dy * (.04 + f.z * .12); f.x += (wind * (.4 + f.z) + Math.cos(f.a) * 12) * dt;
      if (f.y > H + 10) { Object.assign(f, flake(-10)); } else if (f.y < -40) f.y = H; if (f.x > W + 12) f.x = -10; else if (f.x < -12) f.x = W + 10;
      x.globalAlpha = (.4 + f.z * .55) * calm; const d = f.r * 2; x.drawImage(sp, f.x - f.r, f.y - f.r, d, d);
    }
  };
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } };
  size(); vis(); addEventListener('resize', size); document.addEventListener('visibilitychange', vis);
  snowOff = () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); cv.remove(); snowOff = null; };
}

/* ---------- the ribbon ---------- */
const RED = [[0, 74, 14, 24], [.3, 126, 27, 40], [.62, 176, 52, 64], [1, 232, 138, 140]]; // satin, shadow to shine
const satin = k => { k = clamp(k, 0, 1); let i = 1; while (RED[i][0] < k) i++; const a = RED[i - 1], b = RED[i], u = (k - a[0]) / (b[0] - a[0]); return `rgb(${[1, 2, 3].map(j => Math.round(mix(a[j], b[j], u))).join()})`; };

function gate() {
  window.VLC_GATE = 1; const app = document.getElementById('app'), G = $('div', 'gate'); G.setAttribute('role', 'dialog'); G.setAttribute('aria-modal', 'true'); G.setAttribute('aria-label', S.title);
  G.innerHTML = `<div class="g-light"></div><div class="g-door a"><i></i><i></i><b></b></div><div class="g-door b"><i></i><i></i><b></b></div><canvas aria-hidden="true"></canvas><div class="g-top"><svg aria-hidden="true"><use href="#mark"/></svg><p></p></div><button type="button" class="g-cut"></button><button type="button" class="g-skip"></button>`;
  const cv = G.querySelector('canvas'), cutB = G.querySelector('.g-cut'), skipB = G.querySelector('.g-skip'); G.querySelector('p').textContent = S.title; cutB.textContent = S.btn; skipB.textContent = S.skip;
  G.querySelectorAll('.g-door').forEach(d => { const n = innerWidth < 700 ? 3 : 5; let at = d; for (let i = 1; i <= n; i++) { const c = d.cloneNode(true); c.classList.add('trail'); c.style.cssText = `--a:${1 / (i + 1)};transition-delay:${i * (n > 3 ? 7 : 11)}ms`; at.after(c); at = c; } });
  document.body.append(G); root.classList.remove('shut'); root.classList.add('gated'); app.inert = true; cutB.focus({ preventScroll: true });

  const HZ = 240, SHUTTER = 6; // 240 steps a second; a drawn frame is the average of the last 6, like film exposed for 1/40 s
  let W, H, x, main, buf, y0, rw, P, Q, N, bow, bs, bowS, bladeS, raf, last = 0, acc = 0, T = 0, want = false, cutAt = 0, cutI = -1, sx, tx, open = 1, bits = [], gone = false, free = false, idle = true, ring = [], blur = innerWidth < 700 ? 5 : SHUTTER, slow = 0;
  function sprite(w, h, ox, oy, paint) { const c = document.createElement('canvas'), k = bs * 1.12 * Math.min(2, devicePixelRatio || 1), was = x; c.width = w * k; c.height = h * k; x = c.getContext('2d'); x.scale(k, k); x.translate(ox, oy); paint(); x = was; return () => x.drawImage(c, -ox, -oy, w, h); }
  function size() {
    W = innerWidth; H = innerHeight; main = fit(cv, W, H); buf = document.createElement('canvas'); x = main; y0 = H * .5; rw = clamp(W * .05, 34, 58); bs = clamp(W / 900, .62, 1.05); N = 56; bow = N >> 1;
    P = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, px = mix(-30, W + 30, u), py = y0 + Math.sin(u * Math.PI) * H * .028; return { x: px, y: py, ox: px, oy: py, l: 0, t: 0, n: Math.sin(i * 1.9) * .5 + Math.sin(i * .73 + 1) * .5 }; });
    for (let i = 0; i < N; i++) P[i].l = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) * 1.0015;
    sx ??= W / 2 - 150 * bs; tx = clampX(sx); ring = []; Q = P;
    bowS = sprite(270, 230, 135, 85, paintBow); bladeS = sprite(100, 260, 60, 140, paintBlade);
  }
  const clampX = v => { const c = W / 2, k = 112 * bs; v = clamp(v, 34, W - 34); return Math.abs(v - c) < k ? c + (v > c ? k : -k) : v; }; // beside the bow, never through it
  function physics(h, t) {
    P.forEach((p, i) => {
      if (!free && (i === 0 || i === N)) return; const vx = (p.x - p.ox) * .996, vy = (p.y - p.oy) * .996; p.ox = p.x; p.oy = p.y;
      p.x += vx + (cutI < 0 ? 0 : Math.sin(t / 260 + i * .5) * 14 * h * h); p.y += vy + (cutI < 0 ? 60 : 1500) * h * h;
    });
    for (let k = 0; k < 18; k++) for (let i = 0; i < N; i++) {
      if (i === cutI) continue; const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - a.l) / d, fa = !free && i === 0 ? 0 : 1, fb = !free && i + 1 === N ? 0 : 1, m = fa + fb; if (!m) continue;
      const wa = i === bow ? .3 : 1, wb = i + 1 === bow ? .3 : 1, s = fa * wa + fb * wb; a.x += dx * e * fa * wa / s; a.y += dy * e * fa * wa / s; b.x -= dx * e * fb * wb / s; b.y -= dy * e * fb * wb / s;
    }
    if (cutI >= 0) P.forEach((p, i) => { const far = i <= cutI ? 1 - (cutI - i) / (cutI + 1) : 1 - (i - cutI - 1) / (N - cutI); p.t += (far * far * 2.5 * Math.sin(t / 330 + i * .16) - p.t) * .025; }); // the loose ends curl
  }
  function strip(a, b, t, K) { // from point a to point b, as satin quads
    const nrm = i => { const p = Q[Math.max(a, i - 1)], q = Q[Math.min(b, i + 1)], d = Math.hypot(q.x - p.x, q.y - p.y) || 1; return [-(q.y - p.y) / d, (q.x - p.x) / d]; };
    const E = []; // edges, finely divided so the shine runs smoothly along the cloth
    for (let i = a; i < b; i++) {
      const p = Q[i], q = Q[i + 1], n = nrm(i), m = nrm(i + 1), o = Q[Math.max(a, i - 1)], z = Q[Math.min(b, i + 2)];
      for (let k = 0; k < K + (i === b - 1); k++) {
        const u = k / K, u2 = u * u, u3 = u2 * u, cr = f => .5 * (2 * p[f] + (q[f] - o[f]) * u + (2 * o[f] - 5 * p[f] + 4 * q[f] - z[f]) * u2 + (3 * p[f] - o[f] - 3 * q[f] + z[f]) * u3), X = cr('x'), Y = cr('y'), tw = mix(p.t, q.t, u), c = Math.cos(tw), nx = mix(n[0], m[0], u), ny = mix(n[1], m[1], u), s = i + u;
        let e = 0; if (cutI >= 0) { if (b === cutI) e = rw * .22 * clamp(s - b + 1, 0, 1); else if (a === cutI + 1) e = -rw * .22 * clamp(a + 1 - s, 0, 1); } // slanted cut
        const w = rw / 2 * c; E.push({ X, Y, nx, ny, a: [X - nx * w + e, Y - ny * w], b: [X + nx * w - e, Y + ny * w], v: .42 + .09 * Math.sin(s * .55 + 1) + .15 * Math.sin(s * .21 + t / 2600) + .3 * nx - (c < 0 ? .2 : 0) + .1 * Math.sin(tw) });
      }
    }
    x.fillStyle = 'rgba(30,8,10,.13)'; x.beginPath(); E.forEach(e => x.lineTo(e.a[0], e.a[1] + rw * .2)); [...E].reverse().forEach(e => x.lineTo(e.b[0], e.b[1] + rw * .2)); x.fill();
    for (let i = 0; i + 1 < E.length; i++) {
      const p = E[i], q = E[i + 1], v = p.v, g = x.createLinearGradient(p.X - p.nx * rw / 2, p.Y - p.ny * rw / 2, p.X + p.nx * rw / 2, p.Y + p.ny * rw / 2), dx = q.X - p.X, dy = q.Y - p.Y, d = .7 / (Math.hypot(dx, dy) || 1);
      for (const [k, l] of [[0, -.22], [.06, .16], [.1, -.08], [.36, .3], [.62, 0], [.9, -.22], [.95, .06], [1, -.32]]) g.addColorStop(k, satin(v + l));
      x.fillStyle = g; x.beginPath(); x.moveTo(...p.a); x.lineTo(q.a[0] + dx * d, q.a[1] + dy * d); x.lineTo(q.b[0] + dx * d, q.b[1] + dy * d); x.lineTo(...p.b); x.fill();
    }
  }
  function drawBow() { const p = Q[bow], q = Q[bow + 1], o = bow - 1 !== cutI ? Q[bow - 1] : p; x.save(); x.translate(p.x, p.y); x.rotate(Math.atan2(q.y - o.y, q.x - o.x) * .9); x.scale(bs, bs); bowS(); x.restore(); }
  function paintBow() {
    const lin = (a, b, c, d, s) => { const g = x.createLinearGradient(a, b, c, d); s.forEach(([k, v]) => g.addColorStop(k, satin(v))); return g; }, sh = (on, b = 14, y = 9) => { x.shadowColor = on ? 'rgba(30,6,10,.34)' : 'transparent'; x.shadowBlur = b; x.shadowOffsetY = y; };
    for (const m of [-1, 1]) { // tails
      x.save(); x.scale(m, 1); sh(1); x.beginPath(); x.moveTo(-4, 4); x.bezierCurveTo(14, 40, 26, 74, 30, 128); x.lineTo(50, 112); x.lineTo(66, 126); x.bezierCurveTo(62, 76, 44, 34, 14, 2); x.closePath(); x.fillStyle = lin(4, 60, 62, 48, [[0, .1], [.3, .42], [.52, .78], [.72, .4], [1, .16]]); x.fill(); x.restore();
    }
    for (const m of [-1, 1]) { // loops: the inside first, then the band over it
      x.save(); x.scale(m, 1); sh(1); x.beginPath(); x.moveTo(6, -8); x.bezierCurveTo(34, -58, 92, -72, 108, -44); x.bezierCurveTo(120, -20, 116, 22, 100, 34); x.bezierCurveTo(78, 46, 32, 30, 6, 9); x.closePath(); x.fillStyle = lin(0, 0, 112, 0, [[0, .08], [.24, .5], [.44, .3], [.68, .72], [.86, .44], [1, .2]]); x.fill(); sh(0);
      x.beginPath(); x.moveTo(84, -50); x.bezierCurveTo(100, -56, 110, -42, 109, -16); x.bezierCurveTo(109, 10, 104, 30, 94, 32); x.bezierCurveTo(82, 26, 78, -30, 84, -50); x.closePath(); x.fillStyle = lin(78, 0, 112, 0, [[0, .02], [.6, .12], [1, .34]]); x.fill();
      x.lineCap = 'round'; for (const [a, b, c, d, e, f, w, k] of [[12, -6, 40, -30, 72, -34, 5, .12], [12, 0, 44, -6, 74, -4, 6, .9], [12, 5, 40, 16, 74, 20, 5, .14], [14, -9, 40, -44, 78, -52, 2.5, .95]]) { const g = x.createLinearGradient(a, 0, e, 0); const c0 = satin(k).slice(4, -1); g.addColorStop(0, `rgba(${c0},.75)`); g.addColorStop(1, `rgba(${c0},0)`); x.strokeStyle = g; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
      x.restore();
    }
    sh(1, 8, 4); x.beginPath(); x.moveTo(-15, -17); x.bezierCurveTo(-6, -23, 8, -23, 15, -17); x.bezierCurveTo(20, -6, 20, 8, 15, 18); x.bezierCurveTo(6, 23, -8, 23, -15, 18); x.bezierCurveTo(-20, 8, -20, -6, -15, -17); x.fillStyle = lin(-18, 0, 18, 0, [[0, .16], [.35, .86], [.55, .5], [1, .1]]); x.fill(); sh(0);
    x.strokeStyle = 'rgba(70,10,20,.4)'; x.lineWidth = 1.6; for (const k of [-6, 5]) { x.beginPath(); x.moveTo(k, -18); x.quadraticCurveTo(k + 4, 0, k, 19); x.stroke(); }
  }
  function paintBlade() {
    x.shadowColor = 'rgba(30,14,10,.3)'; x.shadowBlur = 12; x.shadowOffsetY = 10; x.shadowOffsetX = 2;
    const s = x.createLinearGradient(-8, 0, 9, 0); [[0, '#8d9095'], [.38, '#f7f8f9'], [.5, '#b9bdc2'], [.56, '#e9ebed'], [1, '#777b81']].forEach(c => s.addColorStop(...c)); x.fillStyle = s;
    x.beginPath(); x.moveTo(-6, 10); x.lineTo(-5, -30); x.quadraticCurveTo(-4, -92, 1, -124); x.quadraticCurveTo(9, -84, 9, -34); x.lineTo(8, 10); x.closePath(); x.fill();
    const g = x.createLinearGradient(-30, 20, 14, 90); [[0, '#7d5a22'], [.3, '#f0d796'], [.5, '#b98d3e'], [.72, '#f5e2ab'], [1, '#7a5620']].forEach(c => g.addColorStop(...c)); x.strokeStyle = g; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(1, 8); x.quadraticCurveTo(-4, 30, -13, 44); x.stroke(); x.lineWidth = 7.5; x.beginPath(); x.ellipse(-22, 68, 15, 25, .28, 0, TAU); x.stroke();
  }
  function scissors(px, py, o, al, tilt) { // pointing up, pivot at the origin
    x.save(); x.globalAlpha = al; x.translate(px, py); x.rotate(tilt); x.scale(bs * 1.12, bs * 1.12);
    for (const m of [-1, 1]) { x.save(); x.scale(m, 1); x.rotate(o * .36); bladeS(); x.restore(); }
    const r = x.createRadialGradient(-2, -2, 0, 0, 0, 7); r.addColorStop(0, '#fff3cf'); r.addColorStop(1, '#94692a'); x.fillStyle = r; x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill(); x.restore();
  }
  const rest = () => y0 + H * .028 + 62 * bs;
  const ease = k => k * k * (3 - 2 * k);
  function tick(h) { // one 240th of a second: everything that moves
    T += h * 1000; if (want && !cutAt) cutAt = T; physics(h, T);
    const px = sx; sx += (tx - sx) * (1 - Math.exp(-h * (cutAt ? 22 : 9))); let o, lift = 0, al = 1;
    if (!cutAt) { o = .62 + .2 * Math.sin(T / 460); lift = idle ? 5 * Math.sin(T / 760) : 0; open = o; }
    else { const k = (T - cutAt) / 210; o = k < 1 ? open * (1 - ease(k)) : 0; if (k >= 1 && cutI < 0) snip(); if (k > 1) { const f = (T - cutAt - 210) / 620; al = clamp(1.25 - f * 1.25, 0, 1); lift = f * f * 170; } }
    for (const b of bits) { b.v += 900 * h; b.u *= 1 - .9 * h; b.v *= 1 - .5 * h; b.x += b.u * h; b.y += b.v * h; b.a += b.w * h * 60; }
    const f = ring.length < SHUTTER ? { P: P.map(() => ({})), B: [] } : ring.shift(); P.forEach((p, i) => { const q = f.P[i]; q.x = p.x; q.y = p.y; q.t = p.t; });
    f.cut = cutI; f.T = T; f.sx = sx; f.o = o; f.y = rest() + lift; f.al = al; f.tilt = clamp((sx - px) / h * .00022, -.3, .3); f.B = bits.map(b => [b.x, b.y, b.a, b.s, b.c]); ring.push(f);
  }
  function scene(f, K) {
    Q = f.P; if (cutI < 0 || f.cut < 0) strip(0, N, f.T, K); else { strip(0, cutI, f.T, K); strip(cutI + 1, N, f.T, K); } drawBow();
    for (const [bx, by, a, s, c] of f.B) { x.save(); x.translate(bx, by); x.rotate(a); x.scale(1, Math.cos(a * 1.7)); x.fillStyle = c; x.fillRect(-s, -s * .35, s * 2, s * .7); x.restore(); }
    if (f.al > 0) scissors(f.sx, f.y, f.o, f.al, f.tilt);
  }
  function step(t) {
    if (gone) return; raf = requestAnimationFrame(step); const dt = (t - last) / 1000 || 0; last = t; acc = Math.min(.05, acc + dt); while (acc > 1 / HZ) { tick(1 / HZ); acc -= 1 / HZ; } if (!ring.length) return;
    if (cutAt) { slow = slow * .9 + dt * .1; if (slow > .023 && blur > 1) { blur = blur > 3 ? blur - 1 : 1; slow = .016; } bits = bits.filter(b => b.y < H + 20); } // a weak phone gets a shorter exposure, not a slower film
    main.clearRect(0, 0, W, H); const moving = cutAt || T < 300 /* warms the graphics card up */ || Math.abs(tx - sx) > 1.5, n = Math.min(blur, ring.length);
    if (!moving || n < 2) { x = main; return scene(ring[ring.length - 1], 5); }
    if (buf.width !== cv.width || buf.height !== cv.height) buf.ctx = fit(buf, W, H);
    for (let k = 0; k < n; k++) { x = buf.ctx; x.clearRect(0, 0, W, H); scene(ring[ring.length - n + k], 3); main.globalCompositeOperation = 'lighter'; main.globalAlpha = 1 / n; main.drawImage(buf, 0, 0, W, H); }
    main.globalCompositeOperation = 'source-over'; main.globalAlpha = 1; x = main;
  }
  function snip() {
    cutI = clamp(P.findIndex(p => p.x > sx) - 1, 2, N - 3); if (cutI === bow) cutI++; else if (cutI + 1 === bow) cutI--;
    P.forEach((p, i) => { if (Math.abs(i - cutI) < 5) p.oy += 1.5; }); for (let i = 0; i < 26; i++) bits.push({ x: sx + (Math.random() - .5) * 20, y: y0 + H * .028 + (Math.random() - .5) * rw, u: (Math.random() - .5) * 420, v: -120 - Math.random() * 330, a: Math.random() * 6, w: (Math.random() - .5) * .3, s: 2 + Math.random() * 4, c: i % 3 ? satin(.3 + Math.random() * .6) : '#cfa75a' });
    G.classList.add('cut'); setTimeout(() => {
      G.classList.add('go'); root.classList.add('opening'); // walking in: the room settles as the doors swing
      document.querySelector('.is-hero .pic')?.animate?.({ scale: ['1.09', '1'] }, { duration: 2700, easing: 'cubic-bezier(.3,.1,.1,1)' });
    }, 420); setTimeout(() => { free = true; P.forEach((p, i) => { p.ox = p.x + (i <= cutI ? 1 : -1); }); }, 950); setTimeout(done, 3050);
  }
  const cut = (at, hand) => { if (want || gone) return; clearTimeout(auto); tx = clampX(at ?? tx); want = true; app.inert = false; if (hand) dispatchEvent(new Event('vlc-open')); };
  function done() { if (gone) return; gone = true; clearTimeout(auto); cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', key); app.inert = false; root.classList.remove('gated', 'shut', 'opening'); G.remove(); }
  const key = e => { if (e.key === 'Escape') skip(); }, skip = () => { if (gone) return; G.classList.add('bye'); app.inert = false; setTimeout(done, 350); };
  const auto = setTimeout(() => cut(), 9000); // nobody gets stuck outside
  size(); addEventListener('resize', () => { if (!want && !gone) size(); }); addEventListener('keydown', key);
  G.addEventListener('pointermove', e => { if (!want && e.pointerType === 'mouse') { idle = false; tx = clampX(e.clientX); } });
  G.addEventListener('wheel', () => cut(), { passive: true }); skipB.onclick = e => { e.stopPropagation(); skip(); }; cutB.onclick = e => { e.stopPropagation(); cut(null, true); }; G.onclick = e => cut(e.clientX, true);
  raf = requestAnimationFrame(t => { last = t; step(t); });
}

const css = document.createElement('style'); css.textContent = `
.snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:15}
.gated{overflow:hidden}.gate{position:fixed;inset:0;z-index:100;perspective:1500px;overflow:hidden;cursor:pointer;touch-action:none;color:var(--ink);user-select:none;-webkit-user-select:none}
.gate canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.g-light{position:absolute;inset:0;background:radial-gradient(ellipse 60% 90% at 50% 50%,#fff8ea,rgb(255 240 214/.75) 45%,rgb(255 236 205/.25));transition:opacity 1.9s .3s ease-out}
.g-door{--d:#EFE8DE;--e:#D9CDBE;--hi:rgb(255 255 255/.85);--lo:rgb(84 58 44/.26);position:absolute;top:0;bottom:0;width:50.05%;background:linear-gradient(100deg,var(--d),color-mix(in oklab,var(--d) 86%,var(--e)));transition:transform 2.3s cubic-bezier(.52,.01,.12,1);backface-visibility:hidden;will-change:transform}.g-door::after{content:"";position:absolute;inset:0;background:#2a1710;opacity:0;transition:opacity 1.6s}.go .g-door::after{opacity:.17}.trail{opacity:.01}.g-door.a{transform:rotateY(.02deg)}.g-door.b{transform:rotateY(-.02deg)}.go .trail{opacity:var(--a)}
.gated:not(.opening) .is-hero .tx>*{animation:none;opacity:0}
.g-door.a{left:0;transform-origin:0 50%;box-shadow:inset -1px 0 var(--lo),inset -14px 0 26px -18px var(--lo)}.g-door.b{right:0;transform-origin:100% 50%;background:linear-gradient(260deg,var(--d),color-mix(in oklab,var(--d) 86%,var(--e)));box-shadow:inset 1px 0 var(--hi),inset 14px 0 26px -18px var(--lo)}
.g-door i{position:absolute;inset-inline:13%;border-radius:3px;box-shadow:inset 1.5px 1.5px 2px var(--lo),inset -1.5px -1.5px 1px var(--hi),1.5px 1.5px 1px var(--hi),-1px -1px 2px var(--lo)}.g-door i::after{content:"";position:absolute;inset:clamp(9px,1.4vw,18px);border-radius:2px;box-shadow:-1px -1px 1px var(--hi),1.5px 1.5px 3px var(--lo)}
.g-door i:first-child{top:5%;height:54%}.g-door i:nth-child(2){bottom:5%;height:31%}
.g-door b{position:absolute;top:59%;width:7px;height:min(17vh,130px);border-radius:9px;background:linear-gradient(90deg,#7d5a22,#f3dda0 38%,#b98d3e 62%,#7a5620);box-shadow:3px 6px 9px var(--lo)}.g-door.a b{right:clamp(9px,1.6vw,22px)}.g-door.b b{left:clamp(9px,1.6vw,22px)}
[data-mode=night] .g-door{--d:#1B1213;--e:#0B0707;--hi:rgb(255 226 200/.1);--lo:rgb(0 0 0/.75)}[data-mode=night] .gate{color:#ECE6DE}
.g-top{position:absolute;inset-inline:24px;top:clamp(56px,15vh,150px);display:grid;justify-items:center;gap:clamp(14px,2.6vh,26px);text-align:center;transition:opacity .3s}.g-top svg{width:clamp(46px,6vw,66px);height:clamp(46px,6vw,66px);color:var(--wine)}[data-mode=night] .g-top svg{color:inherit}
.g-top p{font-size:clamp(1.6rem,3.6vw,2.7rem);font-weight:300;line-height:1.5}
.g-cut{position:absolute;left:50%;transform:translateX(-50%);bottom:clamp(74px,12vh,120px);border:0;border-radius:99px;padding:.7em 1.7em;background:var(--wine);color:#F5F1EB;font-size:1.0625rem;white-space:nowrap;transition:opacity .25s;box-shadow:0 8px 24px rgb(60 20 20/.22)}
.g-skip{position:absolute;left:50%;transform:translateX(-50%);bottom:clamp(22px,4.4vh,48px);border:0;background:none;padding:.5em 1em;font-size:.9375rem;opacity:.72;white-space:nowrap;transition:opacity .25s}.g-skip:hover{opacity:1}
.cut :is(.g-top,.g-cut,.g-skip){opacity:0;pointer-events:none}.go{pointer-events:none}.go .g-light{opacity:0}.go .g-door.a{transform:rotateY(104deg)}.go .g-door.b{transform:rotateY(-104deg)}
.gate.bye{opacity:0;transition:opacity .35s;pointer-events:none}`;
document.head.append(css);
if (S.snow) snow(); addEventListener('vlc-snow', e => e.detail ? snow() : snowOff?.());
if (root.classList.contains('shut')) { if (document.getElementById('app')) gate(); else root.classList.remove('shut'); }
