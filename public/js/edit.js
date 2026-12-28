// Click-to-edit in the dashboard preview. Never loaded for visitors.
const say = m => parent.postMessage(m, location.origin), at = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
const RE = /\uE000[^\uE001]*\uE001|\uE002/g;
let S, box;

// Turns the invisible markers left by the renderer into data-p="path" on the element that holds the text.
export function decorate(root) {
  root.querySelectorAll('*').forEach(e => { for (const a of [...e.attributes]) if (/[\uE000-\uE002]/.test(a.value)) e.setAttribute(a.name, a.value.replace(RE, '')); });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) if (/[\uE000-\uE002]/.test(w.currentNode.data)) T.push(w.currentNode);
  for (let n of T) for (let i; (i = n.data.indexOf('\uE000')) >= 0;) {
    const p = n.parentNode, k = n.data.indexOf('\uE001', i), path = n.data.slice(i + 1, k), s = i ? n.splitText(i) : n; s.data = s.data.slice(k - i + 1);
    let e = s; while (e && !(e.nodeType === 3 && e.data.includes('\uE002'))) e = e.nextSibling; if (!e) break;
    const c = e.data.indexOf('\uE002'), rest = e.splitText(c); rest.data = rest.data.slice(1);
    const r = document.createRange(); r.setStartBefore(s); r.setEndAfter(e);
    const only = [...p.childNodes].every(x => (x.nodeType === 3 && !x.data.trim()) || (r.comparePoint(x, 0) === 0));
    if (only && !p.dataset.p) p.dataset.p = path; else { const h = document.createElement('span'); h.dataset.p = path; r.surroundContents(h); }
    n = rest;
  }
  root.querySelectorAll('*').forEach(e => e.childNodes.forEach(x => { if (x.nodeType === 3 && /[\uE000-\uE002]/.test(x.data)) x.data = x.data.replace(RE, ''); }));
}

function close(save) {
  if (!box) return; const b = box; box = null; b.remove(); b.target.style.visibility = '';
  if (save && b.value !== b.first) say({ set: b.how, value: b.value, lang: S.lang, done: true }); else if (b.value !== b.first) say({ set: b.how, value: b.first, lang: S.lang, done: true });
}
// A text box laid exactly over the words, in the same font, so what you type looks like the page.
function type(el, how, value, num) {
  close(true); const c = getComputedStyle(el), r = el.getBoundingClientRect(), t = document.createElement('textarea'); box = t; t.how = how; t.first = value; t.target = el; t.value = value; t.className = 'ed-box'; t.rows = 1; t.dir = num ? 'ltr' : c.direction; if (num) t.inputMode = 'numeric';
  let bg = 'transparent'; for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/, 0\)$|transparent/.test(b)) { bg = b; break; } }
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'textAlign']) t.style[k] = c[k];
  const wide = c.display.startsWith('inline') ? Math.max(r.width + 40, 150) : Math.max(r.width, 150), left = c.direction === 'rtl' ? r.right - wide : r.left;
  Object.assign(t.style, { left: Math.max(4, left) + scrollX + 'px', top: r.top + scrollY + 'px', width: Math.min(wide, innerWidth - 8) + 'px', background: bg });
  document.body.append(t); const fit = () => { t.style.height = '0'; t.style.height = t.scrollHeight + 4 + 'px'; }; fit(); el.style.visibility = 'hidden'; t.focus({ preventScroll: true }); t.setSelectionRange(value.length, value.length);
  t.addEventListener('input', () => { fit(); say({ set: how, value: t.value, lang: S.lang }); });
  t.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); close(false); } else if (e.key === 'Enter' && (!e.shiftKey || how.line != null || num)) { e.preventDefault(); close(true); } });
  t.addEventListener('blur', () => close(true));
}
function photo(img) {
  document.querySelector('.ed-pop')?.remove(); const r = img.getBoundingClientRect(), d = document.createElement('div'), path = img.dataset.img; d.className = 'ed-pop'; d.dir = 'rtl';
  d.innerHTML = '<button type="button">غيّر الصورة</button><button type="button">شيلها</button>';
  const x = Math.max(12, Math.min(innerWidth - 250, r.left + r.width / 2 - 115)), y = Math.max(70, Math.min(innerHeight - 80, r.top + Math.min(r.height, innerHeight) / 2)); d.style.left = x + scrollX + 'px'; d.style.top = y + scrollY + 'px';
  d.children[0].onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = () => { if (f.files[0]) { d.textContent = 'بترفع…'; say({ image: path, file: f.files[0] }); } }; f.click(); };
  d.children[1].onclick = () => { d.remove(); say({ image: path, clear: true }); }; document.body.append(d);
}
export function start(o) {
  S = o; const st = document.createElement('style');
  st.textContent = `[data-p],[data-num],[data-line],[data-goto],[data-img]{cursor:pointer}[data-p]:hover,[data-num]:hover,[data-line]:hover,[data-goto]:hover{outline:2px dashed #0B6E4F;outline-offset:5px;border-radius:3px}[data-img]:hover{outline:3px dashed #0B6E4F;outline-offset:-3px}.arts h3 a::after{display:none}.num{font-style:normal}.win{pointer-events:none}
  .ed-box{position:absolute;z-index:2147483000;border:0;padding:0;margin:0;resize:none;overflow:hidden;outline:2px solid #0B6E4F;outline-offset:6px;border-radius:2px;box-shadow:0 0 0 6px var(--k)}
  .ed-pop{position:absolute;z-index:2147483000;display:flex;gap:6px;padding:8px;border-radius:14px;background:#1b1210;color:#fff;box-shadow:0 12px 34px rgb(0 0 0/.4);font-size:16px}.ed-pop button{border:0;border-radius:9px;padding:9px 16px;background:#0B6E4F;color:#fff;font-weight:400}.ed-pop button+button{background:#4a3a37}.pl input{pointer-events:none}`;
  document.head.append(st);
  document.addEventListener('click', e => {
    const q = s => e.target.closest(s); if (q('.ed-box') || q('.ed-pop')) return; document.querySelector('.ed-pop')?.remove();
    const mode = q('[data-mode-btn]'); if (mode) return;
    const n = q('[data-num]'), l = q('[data-line]'), g = q('[data-goto]'), p = q('[data-p]'), i = q('[data-img]'), sum = q('summary');
    if (n || l || g || p || i || q('a') || q('button') || q('label')) { e.preventDefault(); e.stopPropagation(); }
    const C = o.content();
    if (n) return type(n, { path: n.dataset.num, num: true }, String(at(C, n.dataset.num) ?? ''), true);
    if (p) return type(p, { path: p.dataset.p }, String(at(C, p.dataset.p)?.[o.lang] ?? ''));
    const body = q('[data-body]')?.dataset.body;
    if (l && body) { const raw = String(at(C, body)?.[o.lang] ?? '').split('\n')[+l.dataset.line] ?? '', pre = /^\s*(## |[-*] |\d+\. )?/.exec(raw)[0]; return type(l, { path: body, line: +l.dataset.line, pre }, raw.slice(pre.length)); }
    if (g && body) return say({ goto: +g.dataset.goto, path: body, lang: o.lang });
    if (i) return photo(i); const card = q('[data-article]'); if (card) say({ openArticle: card.dataset.article });
    if (sum) return;
  }, true);
}
