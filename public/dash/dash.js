import cfg from './config.js';
import { esc, pick, money, FONTS_AR, FONTS_EN, prettyPhone, seasonOf, STOP } from '../js/render.js';

const $ = (s, r = document) => r.querySelector(s), root = $('#root'), DEMO = !cfg.backend;
const clone = o => structuredClone(o), pad = n => String(n).padStart(2, '0'), uid = () => Math.random().toString(36).slice(2, 8);
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmt = (d, o) => new Intl.DateTimeFormat('ar-EG-u-nu-latn', o).format(d);
const t12 = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return `${h % 12 || 12}:${pad(m || 0)} ${h < 12 ? 'ص' : 'م'}`; };
const STATUS = { new: 'جديد', contacted: 'اتكلّمنا', confirmed: 'مؤكّد', done: 'خلّص', cancelled: 'اتلغى' };
const SSTAT = { planned: 'جاية', done: 'تمّت', missed: 'غاب', cancelled: 'اتلغت' };
const ERR = { password: 'الباسورد غلط.', locked: 'محاولات كتير. استنى ربع ساعة وجرّب تاني.', setup: 'الباسورد لسه متحددش.', busy: 'السيرفر مشغول. جرّب تاني بعد ثواني.', conflict: 'حد نشر نسخة أحدث من مكان تاني. حدّث الصفحة قبل ما تنشر.', too_big: 'المحتوى كبير جدًا. قلّل الصور المرفوعة.', image: 'الصورة دي مش مدعومة.', short: 'الباسورد لازم يكون 8 حروف على الأقل.', not_found: 'العنصر ده مش موجود. حدّث الصفحة.' };
const I = { up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7', x: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6', off: 'M3 3l18 18M10 5.2A10 10 0 0112 5c6 0 10 7 10 7a18 18 0 01-3 3.7M6.500 6.600C3.700 8.400 2 12 2 12s4 7 10 7c1.700 0 3.200-.5 4.500-1.200', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' };
const ic = (n, label, attrs = '') => `<button type="button" class="ic" title="${label}" aria-label="${label}" ${attrs}><svg viewBox="0 0 24 24"><path d="${I[n]}"/></svg></button>`;

/* ---------- data: real backend, or a demo kept in this browser ---------- */
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('vlc_demo_' + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem('vlc_demo_' + k, JSON.stringify(v)) };
let token = DEMO ? 'demo' : sessionStorage.getItem('vlc_token');
async function api(a, b = {}) {
  if (DEMO) return demo(a, b);
  let r; try { r = await (await fetch(cfg.backend, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a, token, ...b }) })).json(); } catch { throw Error('مفيش اتصال بالسيرفر. اتأكد من النت وجرّب تاني.'); }
  if (!r.ok) { if (r.error === 'auth') { sessionStorage.removeItem('vlc_token'); token = null; login('الجلسة خلصت. ادخل تاني.'); } throw Error(ERR[r.error] || 'حصلت مشكلة: ' + r.error); }
  return r;
}
async function demo(a, b) {
  const edit = (k, f) => { const l = store.get(k, []); const r = f(l); store.set(k, r || l); };
  switch (a) {
    case 'all': return { leads: store.get('leads', []), sessions: store.get('sessions', []), events: [], content: store.get('content', null) };
    case 'addLead': { const item = { ...b.item, id: uid() + uid(), created: new Date().toISOString() }; edit('leads', l => { l.unshift(item); }); return { item }; }
    case 'patchLead': edit('leads', l => { Object.assign(l.find(x => x.id === b.id) || {}, b.patch); }); return {};
    case 'delLead': edit('leads', l => l.filter(x => x.id !== b.id)); return {};
    case 'addSessions': { const items = b.items.map(s => ({ ...s, id: uid() + uid() })); edit('sessions', l => { l.push(...items); }); return { items }; }
    case 'patchSession': edit('sessions', l => { Object.assign(l.find(x => x.id === b.id) || {}, b.patch); }); return {};
    case 'delSession': edit('sessions', l => l.filter(x => x.id !== b.id)); return {};
    case 'save': { const c = clone(b.content); c.rev = (Number(b.base) || 0) + 1; try { store.set('content', c); } catch { throw Error('مساحة وضع التجربة خلصت. شيل صورة وجرّب تاني.'); } const v = store.get('versions', []); v.unshift({ rev: c.rev, date: new Date().toISOString(), c }); try { store.set('versions', v.slice(0, 5)); } catch { store.set('versions', []); } return { rev: c.rev }; }
    case 'versions': return { versions: store.get('versions', []) };
    case 'version': return { content: store.get('versions', []).find(v => String(v.rev) === String(b.rev)).c };
    case 'upload': return { url: b.data };
  }
  return {};
}
let tt; const toast = m => { const t = $('#toast'), d = document.querySelector('dialog[open]'); (d || document.body).append(t); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };
const run = async (btn, f) => { if (btn) btn.disabled = true; try { return await f(); } catch (e) { toast(e.message); } finally { if (btn) btn.disabled = false; } };

/* ---------- state ---------- */
let D = { leads: [], sessions: [], events: [] }, saved, C, view = 'leads', q = '', fs = '', week = new Date(), base = 0;
const dirty = () => JSON.stringify(C) !== JSON.stringify(saved);
const course = id => (C.courses || []).find(c => c.id === id), cname = id => course(id) ? pick(course(id).name, 'ar') : (id || '-');
const live = () => cfg.site.startsWith(location.origin) ? '../' : cfg.site;

function login(msg = '') {
  root.innerHTML = `<div class="login"><form><img src="../assets/icon.svg" alt=""><h1>داشبورد Volcano</h1><label><span class="l">الباسورد</span><input type="password" name="pw" autocomplete="current-password" required autofocus></label><p class="err" role="alert">${esc(msg)}</p><button class="b p">ادخل</button></form></div>`;
  $('form').onsubmit = async e => { e.preventDefault(); const b = $('.b', e.target); b.disabled = true; try { token = (await api('login', { pw: e.target.pw.value })).token; sessionStorage.setItem('vlc_token', token); await start(); } catch (x) { const p = $('.err'); if (p) p.textContent = x.message; b.disabled = false; } };
}
async function start() {
  const [all, file] = await Promise.all([api('all'), fetch('../content.json', { cache: 'no-store' }).then(r => r.json())]);
  D = { leads: all.leads, sessions: all.sessions, events: all.events || [] };
  base = all.content ? all.content.rev : 0; C = all.content || file; C.season = seasonOf(C); C.ui.stop ||= { ...STOP }; saved = clone(C); shell();
}

const TABS = { leads: 'الحجوزات', calendar: 'المواعيد', content: 'محتوى الموقع', courses: 'الكورسات والأسعار', articles: 'المقالات', theme: 'الشكل', settings: 'الإعدادات' };
function shell() {
  const fresh = D.leads.filter(l => l.status === 'new').length;
  root.innerHTML = `<div class="app"><nav class="side" aria-label="أقسام الداشبورد"><div class="brand"><img src="../assets/icon-light.svg" alt=""><span>Volcano</span></div>
  ${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}" ${view === k ? 'aria-current="page"' : ''}>${v}${k === 'leads' && fresh ? `<b>${fresh}</b>` : ''}</button>`).join('')}<div class="sp"></div>
  <a href="${live()}" target="_blank" rel="noopener">افتح الموقع</a>${DEMO ? '' : '<button data-out>خروج</button>'}</nav>
  <main class="main">${DEMO ? '<p class="demo"><b>وضع التجربة.</b> كل حاجة شغالة، بس محفوظة على المتصفح ده بس. الداشبورد الحقيقية على volcano-academy.com/dash.</p>' : ''}<div id="v"></div></main></div><div id="sv"></div>`;
  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { view = b.dataset.tab; openArt = ''; arr.arts?.clear(); shell(); scrollTo(0, 0); });
  const o = $('[data-out]'); if (o) o.onclick = async () => { await api('logout').catch(() => { }); sessionStorage.removeItem('vlc_token'); token = null; login(); };
  V[view](); saveBar();
}
function saveBar() {
  const s = $('#sv'); if (!s) return; if (!dirty()) { s.innerHTML = ''; return; } if (s.innerHTML) return;
  s.innerHTML = `<div class="save"><span>عندك تعديلات لسه متنشرتش.</span><button class="b" data-un>الغي التعديلات</button><button class="b p" data-pub>انشر على الموقع</button></div>`;
  $('[data-un]').onclick = () => { if (confirm('تلغي كل التعديلات اللي متنشرتش؟')) { C = clone(saved); shell(); } };
  $('[data-pub]').onclick = e => run(e.target, async () => { const r = await api('save', { content: C, base }); base = C.rev = r.rev; saved = clone(C); shell(); toast(DEMO ? 'اتحفظت على المتصفح ده (تجربة).' : 'اتنشرت. حدّث الموقع وهتشوفها.'); });
}
addEventListener('beforeunload', e => { if (C && dirty()) e.preventDefault(); });

/* ---------- drawer ---------- */
function drawer(html, wire) {
  const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<div class="in">${html}</div>`; document.body.append(d); d.showModal();
  d.addEventListener('close', () => { document.body.append($('#toast')); d.remove(); }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  wire(d); return d;
}
const top = t => `<header><h2>${t}</h2>${ic('x', 'اقفل', 'data-close')}</header>`;
const opts = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${esc(k)}" ${String(v) === k ? 'selected' : ''}>${esc(l)}</option>`).join('');
const fld = (l, h) => `<label><span class="l">${l}</span>${h}</label>`;
const wa = (p, t) => `https://wa.me/${String(p).replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
const groups = () => [...new Set(D.leads.map(l => l.group).filter(Boolean))];
const norm = v => { let d = String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, ''); return /^01\d{9}$/.test(d) ? '2' + d : d; };

const V = {
  leads() {
    const L = D.leads, active = L.filter(l => l.status !== 'cancelled'), paid = active.reduce((a, l) => a + Number(l.paid || 0), 0), due = L.filter(l => ['confirmed', 'done'].includes(l.status)).reduce((a, l) => a + Math.max(0, Number(l.price || 0) - Number(l.paid || 0)), 0);
    const from = ymd(plus(new Date(), -30)), ev = n => D.events.filter(e => e.event === n && e.date >= from).reduce((a, e) => a + Number(e.count), 0);
    $('#v').innerHTML = `<div class="hd"><h1>الحجوزات</h1><button class="b" data-csv ${L.length ? '' : 'disabled'}>نزّل Excel</button><button class="b p" data-add>ضيف حجز</button></div>
    <div class="nums"><div><strong>${L.filter(l => l.status === 'new').length}</strong>جديد</div><div><strong>${L.filter(l => l.status === 'confirmed').length}</strong>مؤكّد</div><div><strong>${money(paid)} ج</strong>مدفوع</div><div><strong>${money(due)} ج</strong>لسه متدفعش</div>${DEMO ? '' : `<div><strong>${ev('visit')}</strong>زيارة في 30 يوم</div><div><strong>${ev('whatsapp')}</strong>ضغطة واتساب</div>`}</div>
    <div class="tools"><input type="search" placeholder="دوّر بالاسم أو الرقم" aria-label="دوّر" value="${esc(q)}"><select aria-label="الحالة"><option value="">كل الحالات</option>${opts(STATUS, fs)}</select></div><div id="t"></div>`;
    const list = () => {
      const s = q.trim().toLowerCase(), r = L.filter(l => (!fs || l.status === fs) && (!s || (l.name + ' ' + l.phone + ' 0' + String(l.phone).slice(2) + ' ' + l.group).toLowerCase().includes(s)));
      $('#t').innerHTML = !L.length ? `<div class="empty"><h2>لسه مفيش حجوزات</h2><p class="m">الحجوزات بتوصلك على واتساب. ضيفها هنا عشان تتابع المواعيد والدفع.</p><button class="b" data-add>ضيف حجز</button></div>` : !r.length ? '<div class="empty"><p>مفيش نتايج بالبحث ده.</p></div>' :
        `<table><thead><tr><th>الاسم</th><th>الرقم</th><th>النوع</th><th>يناسبه</th><th>الحالة</th><th>الدفع</th><th>التاريخ</th></tr></thead><tbody>${r.map(l => `<tr data-id="${esc(l.id)}"><td><button class="nameb">${esc(l.name)}</button></td><td><bdi dir="ltr">${esc(prettyPhone(l.phone))}</bdi></td><td>${esc(cname(l.course))}${l.group ? ` <span class="m">(${esc(l.group)})</span>` : ''}</td><td class="m">${esc([l.days, l.times].filter(Boolean).join(' / ') || '-')}</td><td><span class="st ${esc(l.status)}">${STATUS[l.status] || esc(l.status)}</span></td><td>${money(l.paid)} / ${money(l.price)}</td><td class="m">${l.created ? fmt(new Date(l.created), { day: 'numeric', month: 'short' }) : ''}</td></tr>`).join('')}</tbody></table>`;
      $('#t').querySelectorAll('[data-id]').forEach(tr => tr.onclick = () => lead(D.leads.find(l => l.id === tr.dataset.id)));
      document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => lead(null));
    };
    list(); $('.tools input').oninput = e => { q = e.target.value; list(); }; $('.tools select').onchange = e => { fs = e.target.value; list(); };
    $('[data-csv]').onclick = () => {
      const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
      const rows = [['الاسم', 'الرقم', 'النوع', 'الجروب', 'الحالة', 'السعر', 'المدفوع', 'المستوى', 'الأيام', 'الوقت', 'ملاحظة الطالب', 'ملاحظاتي', 'التاريخ'], ...L.map(l => [l.name, prettyPhone(l.phone), cname(l.course), l.group, STATUS[l.status], l.price, l.paid, l.level, l.days, l.times, l.note, l.memo, String(l.created).slice(0, 10)])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `volcano-bookings-${ymd(new Date())}.csv`; a.click();
    };
  },

  calendar() {
    const s = plus(week, -((week.getDay() + 1) % 7)), days = Array.from({ length: 7 }, (_, i) => plus(s, i)), now = ymd(new Date());
    $('#v').innerHTML = `<div class="hd"><h1>${fmt(days[0], { day: 'numeric', month: 'long' })} إلى ${fmt(days[6], { day: 'numeric', month: 'long' })}</h1><button class="b" data-w="-7">الأسبوع اللي فات</button><button class="b" data-w="0">النهارده</button><button class="b" data-w="7">الأسبوع الجاي</button><button class="b p" data-new>ضيف ميعاد</button></div>
    <div class="week">${days.map(d => { const k = ymd(d), l = D.sessions.filter(x => x.date === k).sort((a, b) => a.time.localeCompare(b.time)); return `<section class="day ${k === now ? 'now' : ''} ${l.length ? '' : 'free'}"><h3><span>${fmt(d, { weekday: 'long' })}</span><span class="m">${d.getDate()}</span></h3>${l.map(x => `<button class="ses ${esc(x.status)}" data-id="${esc(x.id)}"><b>${t12(x.time)}</b>${esc(x.title)}${x.status !== 'planned' ? ` (${SSTAT[x.status] || ''})` : ''}</button>`).join('')}</section>`; }).join('')}</div>
    ${days.some(d => D.sessions.some(x => x.date === ymd(d))) ? '' : '<div class="empty" style="margin-top:12px"><p>مفيش حصص في الأسبوع ده. افتح أي حجز واضغط "حدّد الحصص"، أو ضيف ميعاد من هنا.</p></div>'}`;
    document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { week = +b.dataset.w ? plus(week, +b.dataset.w) : new Date(); V.calendar(); });
    $('[data-new]').onclick = () => plan(null); document.querySelectorAll('.ses').forEach(b => b.onclick = () => session(D.sessions.find(x => x.id === b.dataset.id)));
  },

  content() { editor('محتوى الموقع', el => sections(el)); },
  courses() { editor('الكورسات والأسعار', el => { const b = document.createElement('div'); el.append(b); arr(b, C, 'courses', 'courses', true); }, 'prices'); },
  articles() { C.articles ||= []; editor('المقالات', el => { const n = document.createElement('p'); n.className = 'm'; n.style.marginBottom = '14px'; n.textContent = 'في نص المقال: ## قبل العنوان، - قبل النقطة، 1. للخطوات، **كلمة** للخط التقيل، و | بين خانات الجدول. والصورة في سطر لوحدها: ![وصف الصورة](assets/اسم-الصورة.webp). المقال الجديد بيبدأ مخفي: اضغط العين عشان يظهر، وبعدها انشر. افتح أي مقال وهتشوفه كامل في المعاينة.'; const b = document.createElement('div'); el.append(n, b); arr(b, C, 'articles', 'articles', true); }, C.sections.find(s => s.type === 'articles')?.id); },
  theme() {
    editor('الشكل', el => {
      const t = C.theme, box = document.createElement('div'); box.className = 'box'; el.append(box);
      const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
      const draw = () => {
        const [a, b] = [lum(t.primary), lum(t.paper)].sort((x, y) => y - x), r = (a + .05) / (b + .05);
        box.innerHTML = `${[['primary', 'اللون الأساسي'], ['paper', 'لون الخلفية']].map(([k, l]) => `<div><span class="l">${l}</span><div style="display:flex;gap:8px"><input type="color" data-k="${k}" value="${t[k]}" aria-label="${l}"><input data-h="${k}" value="${t[k]}" dir="ltr" maxlength="7" aria-label="كود ${l}"></div></div>`).join('')}
        ${r < 4.5 ? '<p class="err" role="alert">اللونين قريبين من بعض، والكلام هيبقى صعب يتقري. غمّق الأساسي أو فتّح الخلفية.</p>' : ''}
        ${fld('الموقع يفتح على', `<select data-k="mode"><option value="day" ${t.mode !== 'night' ? 'selected' : ''}>نهاري</option><option value="night" ${t.mode === 'night' ? 'selected' : ''}>ليلي</option></select>`)}
        ${fld('خط العربي', `<select data-k="fontAr">${FONTS_AR.map(f => `<option ${f === t.fontAr ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}${fld('خط الإنجليزي', `<select data-k="fontEn">${FONTS_EN.map(f => `<option ${f === t.fontEn ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}
        ${fld('استدارة الحواف', `<input type="range" min="0" max="40" data-k="radius" value="${t.radius}" style="padding:0;border:0;background:none">`)}<button class="b" data-reset>رجّع ألوان اللوجو</button>`;
        box.querySelectorAll('[data-k]').forEach(i => { i.oninput = () => { t[i.dataset.k] = i.type === 'range' ? +i.value : i.value; if (i.type === 'color') $(`[data-h=${i.dataset.k}]`).value = i.value; changed(); }; if (i.type === 'color') i.onchange = draw; });
        box.querySelectorAll('[data-h]').forEach(i => i.onchange = () => { if (/^#[0-9a-f]{6}$/i.test(i.value)) { t[i.dataset.h] = i.value; changed(); } else toast('اكتب الكود كده: #5B1E24'); draw(); });
        $('[data-reset]', box).onclick = () => { t.primary = '#5B1E24'; t.paper = '#F5F1EB'; changed(); draw(); };
      }; draw();
      const sn = document.createElement('div'); sn.className = 'box'; sn.innerHTML = '<h2>رأس السنة</h2><p class="m">الشريط بيظهر على الصفحة الرئيسية كل ما حد يفتح الموقع، والتلج في كل الصفحات. الاتنين بيقفوا لوحدهم بعد التاريخ ده.</p>'; el.append(sn);
      C.season = seasonOf(C); obj(sn, C.season, 'season'); const lk = document.createElement('div'); lk.innerHTML = '<a class="b" href="../" target="_blank" rel="noopener">شوف الافتتاح</a>'; sn.append(lk);
    });
  },
  settings() {
    $('#v').innerHTML = `<div class="hd"><h1>الإعدادات</h1></div>`;
    const add = (title, key, f) => { const b = document.createElement('section'); b.className = 'box'; b.innerHTML = `<h2>${title}</h2>`; $('#v').append(b); f ? f(b) : obj(b, C[key], key); };
    add('بيانات الأكاديمية', 'settings'); add('الظهور في جوجل والذكاء الاصطناعي', 'seo'); add('نصوص الفورم', 'ui');
    add('نسخ قديمة من الموقع', '', b => {
      const h = document.createElement('div'); h.innerHTML = '<button class="b">اعرض النسخ</button>'; b.append(h);
      $('.b', h).onclick = e => run(e.target, async () => { const { versions } = await api('versions'); h.innerHTML = versions.length ? versions.map(v => `<div style="display:flex;gap:12px;align-items:center;padding:6px 0"><span style="margin-inline-end:auto">نسخة ${esc(v.rev)}، ${fmt(new Date(v.date), { dateStyle: 'medium', timeStyle: 'short' })}</span><button class="b" data-r="${esc(v.rev)}">افتحها</button></div>`).join('') : '<p class="m">لسه مفيش نسخ منشورة.</p>'; h.querySelectorAll('[data-r]').forEach(x => x.onclick = () => run(x, async () => { C = (await api('version', { rev: x.dataset.r })).content; C.rev = base; view = 'content'; shell(); toast('دي النسخة القديمة. اضغط انشر لو عايز ترجعلها.'); })); });
    });
    if (!DEMO) add('تغيير الباسورد', '', b => { const f = document.createElement('form'); f.style.cssText = 'display:grid;gap:12px'; f.innerHTML = `${fld('الباسورد الجديد (8 حروف أو أكتر)', '<input type="password" name="n" autocomplete="new-password" minlength="8" required>')}<div><button class="b">غيّر الباسورد</button></div>`; b.append(f); f.onsubmit = e => { e.preventDefault(); run($('.b', f), async () => { token = (await api('password', { pw: f.n.value })).token; sessionStorage.setItem('vlc_token', token); f.reset(); toast('الباسورد اتغيّر.'); }); }; });
  }
};

/* ---------- booking drawer ---------- */
function lead(l) {
  const n = !l, x = l || { name: '', phone: '', course: C.courses[0]?.id || '', status: 'new', paid: 0, price: C.courses[0]?.price || 0, group: '', memo: '', level: '', days: '', times: '', note: '', lang: 'ar', source: 'dashboard' };
  const ss = n ? [] : D.sessions.filter(s => s.leadId === l.id || (l.group && s.group === l.group)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), c = course(x.course), left = c && Number(c.seats) > 1;
  const full = g => D.leads.filter(y => y.group === g && y.status !== 'cancelled').length;
  drawer(`${top(n ? 'حجز جديد' : esc(x.name))}
  ${n ? '' : `<div class="acts"><a class="b g" target="_blank" rel="noopener" href="${esc(wa(x.phone, x.lang === 'en' ? `Hi ${x.name}, this is Volcano. We got your violin booking (${c ? pick(c.name, 'en') : ''}). Which time suits you?` : `أهلًا ${x.name}، معاك Volcano. وصلنا حجزك لحصص الكمانجا (${cname(x.course)}). تحب نبدأ إمتى؟`))}">كلّمه واتساب</a><button class="b" data-plan>حدّد الحصص</button></div>
  <dl class="info">${[['المستوى', x.level], ['الأيام', x.days], ['الوقت', x.times], ['قال', x.note], ['جه من', x.source]].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`}
  <form style="display:grid;gap:14px"><div class="g2">${fld('الاسم', `<input name="name" required maxlength="80" value="${esc(x.name)}">`)}${fld('الواتساب', `<input name="phone" required dir="ltr" inputmode="tel" value="${esc(n ? '' : prettyPhone(x.phone).replace(/ /g, ''))}">`)}
  ${fld('النوع', `<select name="course">${opts(Object.fromEntries([...(course(x.course) || !x.course ? [] : [[x.course, x.course]]), ...C.courses.map(c => [c.id, pick(c.name, 'ar')])]), x.course)}</select>`)}${fld('الحالة', `<select name="status">${opts(STATUS, x.status)}</select>`)}
  ${fld('السعر', `<input name="price" type="number" min="0" value="${esc(x.price)}">`)}${fld('دفع كام', `<input name="paid" type="number" min="0" value="${esc(x.paid || 0)}">`)}</div>
  ${fld(`الجروب ${left ? `<span class="m">(${c.seats} طلاب)</span>` : ''}`, `<input name="group" list="gr" maxlength="40" placeholder="مثلًا: جروب السبت 6م" value="${esc(x.group)}"><datalist id="gr">${groups().map(g => `<option value="${esc(g)}">${full(g)} طلاب</option>`).join('')}</datalist>`)}
  ${fld('ملاحظاتي', `<textarea name="memo" rows="3" maxlength="900">${esc(x.memo)}</textarea>`)}
  <div class="acts"><button class="b p">${n ? 'ضيف الحجز' : 'احفظ'}</button>${n ? '' : '<button type="button" class="b d" data-del>امسح الحجز</button>'}</div></form>
  ${ss.length ? `<div><h3>الحصص (${ss.filter(s => s.status === 'done').length} من ${ss.length} تمّت)</h3>${ss.map(s => `<p>${fmt(day(s.date), { weekday: 'long', day: 'numeric', month: 'short' })}، ${t12(s.time)} <span class="st ${esc(s.status)}">${SSTAT[s.status] || ''}</span></p>`).join('')}</div>` : ''}`, d => {
    const f = $('form', d); f.course.onchange = () => { const k = course(f.course.value); if (k && !Number(f.paid.value)) f.price.value = k.price; };
    f.onsubmit = e => { e.preventDefault(); run($('.b.p', f), async () => {
      const p = Object.fromEntries(new FormData(f)); p.phone = norm(p.phone); p.name = p.name.trim(); p.group = p.group.trim(); if (p.phone.length < 9) throw Error('الرقم مش مظبوط.');
      const k = course(p.course), g = p.group && D.leads.filter(y => y.group === p.group && y.status !== 'cancelled' && y.id !== x.id).length;
      if (g && k && Number(k.seats) > 1 && g >= Number(k.seats) && !confirm(`${p.group} فيه ${g} طلاب، وده الحد. تضيفه برضه؟`)) return;
      if (n) D.leads.unshift((await api('addLead', { item: { ...x, ...p } })).item); else { await api('patchLead', { id: l.id, patch: p }); Object.assign(l, p); }
      d.close(); shell(); toast('اتحفظ.');
    }); };
    if (n) return;
    $('[data-plan]', d).onclick = () => { d.close(); plan(l); };
    $('[data-del]', d).onclick = e => { if (confirm(`تمسح حجز ${l.name}؟ مش هينفع يرجع.`)) run(e.target, async () => { await api('delLead', { id: l.id }); D.leads = D.leads.filter(y => y !== l); d.close(); shell(); toast('اتمسح.'); }); };
  });
}

/* ---------- sessions ---------- */
function plan(l) {
  const c = l && course(l.course), who = { ...Object.fromEntries(groups().map(g => ['g:' + g, 'جروب: ' + g])), ...Object.fromEntries(D.leads.filter(x => x.status !== 'cancelled').map(x => ['l:' + x.id, x.name])) }, v = l ? (l.group ? 'g:' + l.group : 'l:' + l.id) : '';
  drawer(`${top('حدّد الحصص')}<form style="display:grid;gap:14px">${fld('لمين', `<select name="who" required><option value="">اختار</option>${opts(who, v)}</select>`)}
  <div class="g2">${fld('أول حصة', `<input type="date" name="date" required value="${ymd(plus(new Date(), 1))}">`)}${fld('الساعة', '<input type="time" name="time" required value="18:00">')}${fld('عدد الحصص', `<input type="number" name="n" min="1" max="24" value="${esc(c?.sessions || 4)}">`)}${fld('المدة بالدقايق', `<input type="number" name="minutes" min="15" max="300" value="${esc(c?.minutes || 90)}">`)}${fld('كل كام يوم', '<input type="number" name="gap" min="1" max="30" value="7">')}</div><p class="m" data-sum></p><button class="b p">احجز المواعيد</button></form>`, d => {
    const f = $('form', d), items = () => { const [t, id] = [f.who.value[0], f.who.value.slice(2)], k = t === 'g' ? D.leads.find(x => x.group === id) : D.leads.find(x => x.id === id); return Array.from({ length: Math.min(24, +f.n.value || 1) }, (_, i) => ({ date: ymd(plus(day(f.date.value), i * (+f.gap.value || 7))), time: f.time.value, minutes: +f.minutes.value || 90, title: t === 'g' ? id : k?.name || '', leadId: t === 'g' ? '' : id, group: t === 'g' ? id : '', course: k?.course || '', status: 'planned', memo: '' })); };
    const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const clash = l => l.flatMap(a => D.sessions.filter(b => b.date === a.date && b.status === 'planned' && min(a.time) < min(b.time) + Number(b.minutes || 90) && min(b.time) < min(a.time) + a.minutes));
    const sum = () => { if (!f.date.value || !f.time.value) return; const l = items(), x = clash(l); $('[data-sum]', d).innerHTML = l.map(a => fmt(day(a.date), { weekday: 'short', day: 'numeric', month: 'short' })).join('، ') + (x.length ? `<br><b class="err">فيه تعارض مع ${esc(x.map(b => `${b.title} (${b.date})`).join('، '))}</b>` : ''); };
    f.oninput = sum; sum();
    f.onsubmit = e => { e.preventDefault(); const l2 = items(); if (clash(l2).length && !confirm('فيه تعارض في المواعيد. تكمّل برضه؟')) return; run($('.b.p', f), async () => { const r = await api('addSessions', { items: l2 }); D.sessions.push(...r.items.map(s => ({ ...s, minutes: String(s.minutes) }))); if (l && ['new', 'contacted'].includes(l.status)) { await api('patchLead', { id: l.id, patch: { status: 'confirmed' } }); l.status = 'confirmed'; } week = day(l2[0].date); view = 'calendar'; d.close(); shell(); toast('المواعيد اتحجزت.'); }); };
  });
}
function session(s) {
  const people = D.leads.filter(l => l.id === s.leadId || (s.group && l.group === s.group && l.status !== 'cancelled')), when = `${fmt(day(s.date), { weekday: 'long', day: 'numeric', month: 'long' })} الساعة ${t12(s.time)}`;
  drawer(`${top(esc(s.title))}<p>${when}، ${esc(s.minutes)} دقيقة</p><div class="acts">${people.map(l => `<a class="b g" target="_blank" rel="noopener" href="${esc(wa(l.phone, `أهلًا ${l.name}، بنفكّرك بحصة الكمانجا ${when}. مستنيينك.`))}">فكّر ${esc(l.name)}</a>`).join('')}</div>
  <form style="display:grid;gap:14px"><div class="g2">${fld('اليوم', `<input type="date" name="date" required value="${esc(s.date)}">`)}${fld('الساعة', `<input type="time" name="time" required value="${esc(s.time)}">`)}${fld('الحالة', `<select name="status">${opts(SSTAT, s.status)}</select>`)}${fld('المدة', `<input type="number" name="minutes" min="15" value="${esc(s.minutes)}">`)}</div>${fld('ملاحظات الحصة', `<textarea name="memo" rows="3" maxlength="900">${esc(s.memo)}</textarea>`)}<div class="acts"><button class="b p">احفظ</button><button type="button" class="b d" data-del>امسح الميعاد</button></div></form>`, d => {
    const f = $('form', d); f.onsubmit = e => { e.preventDefault(); run($('.b.p', f), async () => { const p = Object.fromEntries(new FormData(f)); await api('patchSession', { id: s.id, patch: p }); Object.assign(s, p); d.close(); V.calendar(); toast('اتحفظ.'); }); };
    $('[data-del]', d).onclick = e => { if (confirm('تمسح الميعاد ده؟')) run(e.target, async () => { await api('delSession', { id: s.id }); D.sessions = D.sessions.filter(x => x !== s); d.close(); V.calendar(); }); };
  });
}

/* ---------- content editor with live preview ---------- */
let openArt = '', refill = null, frame, plang = 'ar', mob = false, pt;
const push = focus => { if (frame?.contentWindow) frame.contentWindow.postMessage({ content: C, focus, article: view === 'articles' ? openArt : '' }, location.origin); };
const changed = () => { saveBar(); clearTimeout(pt); pt = setTimeout(push, 220); };
function editor(title, fill, focus) {
  $('#v').innerHTML = `<div class="hd"><h1>${title}</h1></div><div class="edit"><div id="ed"></div><div class="pv"><div class="bar"><span class="m">دوس على أي كلمة أو سعر أو صورة وعدّلها</span><button class="b" data-l="ar">عربي</button><button class="b" data-l="en">English</button><button class="b" data-m="">كمبيوتر</button><button class="b" data-m="1">موبايل</button></div><div class="frame"><iframe title="معاينة الموقع"></iframe></div></div></div>`;
  frame = $('iframe'); const box = $('.frame');
  const fit = () => { const w = mob ? 390 : 1280, k = Math.min(1, box.clientWidth / w); frame.style.cssText = `width:${w}px;height:${box.clientHeight / k}px;transform:scale(${k});left:${Math.max(0, (box.clientWidth - w * k) / 2)}px`; document.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === plang)); document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', !!b.dataset.m === mob)); };
  const load = () => { frame.src = (plang === 'en' ? '../en/' : '../') + '?preview=1'; fit(); };
  editor.focus = focus; document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { plang = b.dataset.l; load(); }); document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mob = !!b.dataset.m; fit(); });
  new ResizeObserver(fit).observe(box); load(); refill = () => { const y = scrollY; $('#ed').innerHTML = ''; fill($('#ed')); scrollTo(0, y); }; fill($('#ed'));
}
const dig = p => { const k = p.split('.'), last = k.pop(); return [k.reduce((o, x) => o?.[x], C), last]; };
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== frame?.contentWindow || !e.data) return; const d = e.data;
  if (d.ready) return push(editor.focus);
  if (d.set) { // typed directly on the page
    const [o, k] = dig(d.set.path); if (!o || !(k in o)) return;
    if (d.set.num) o[k] = Math.max(0, Number(norm2(d.value)) || 0);
    else if (d.set.line != null) { const L = o[k][d.lang].split('\n'); L[d.set.line] = d.set.pre + d.value.replace(/\n/g, ' '); o[k][d.lang] = L.join('\n'); }
    else o[k][d.lang] = d.value;
    saveBar(); if (d.done) { refill?.(); push(); }
  }
  if (d.image) run(null, async () => { const [o, k] = dig(d.image); o[k] = d.clear ? '' : await putImage(d.file); saveBar(); refill?.(); }).finally(() => push());
  if (d.openArticle && view === 'articles') { openArt = d.openArticle; const a = C.articles.find(x => x.slug === openArt); if (a && arr.open) { arr.open(a); push(); } }
  if (d.goto != null) { const ta = $(`textarea[data-path="${d.path}"][data-g="${d.lang}"]`); if (ta) { const p = ta.value.split('\n').slice(0, d.goto).join('\n').length + 1; ta.focus(); ta.setSelectionRange(p, p); ta.scrollIntoView({ block: 'center' }); ta.scrollTop = Math.max(0, d.goto * 28 - 60); toast('الجداول بتتعدّل من هنا.'); } }
});
const norm2 = v => String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^\d.]/g, '');

const B = (ar = '', en = '') => ({ ar, en });
const TYPES = {
  hero: ['الواجهة', { title: B('عنوان', 'Title'), text: B(), cta: B('احجز', 'Book'), play: B(), image: '', imageNight: '', imageAlt: B() }], say: ['فقرة بتنوّر مع القراية', { text: B('اكتب هنا', 'Write here') }], steps: ['خطوات قصادها صور', { title: B('عنوان', 'Title'), text: B(), items: [] }], moment: ['صورة كبيرة وجملة', { title: B('عنوان', 'Title'), text: B(), play: B(), image: '', imageNight: '', imageAlt: B() }], courses: ['الأسعار', { title: B('الأسعار', 'Prices'), text: B() }],
  teacher: ['المدرّب', { title: B('المدرّب', 'Teacher'), text: B(), stats: [] }], soon: ['قريبًا', { title: B('قريبًا', 'Coming soon'), text: B(), cta: B('بلّغني', 'Tell me'), items: [] }], faq: ['أسئلة', { title: B('أسئلة', 'Questions'), items: [] }], booking: ['فورم الحجز', { title: B('احجز', 'Book'), text: B(), days: [], times: [], levels: [] }],
  articles: ['المقالات', { title: B('مقالات', 'Articles'), text: B(), cta: B('كل المقالات', 'All articles'), count: 3 }],
  custom: ['سكشن حر: كلام وصورة وزرار', { title: B('عنوان جديد', 'New title'), text: B('اكتب هنا', 'Write here'), image: '', imageAlt: B(), button: B(), link: '' }], gallery: ['معرض صور', { title: B('صور', 'Photos'), text: B(), items: [] }], reviews: ['آراء الطلاب', { title: B('آراء الطلاب', 'Student reviews'), text: B(), items: [] }], video: ['فيديو يوتيوب', { title: B('فيديو', 'Video'), text: B(), youtube: '' }]
};
const LBL = { stop: 'زرار إيقاف اللحن', ribbon: 'قص الشريط عند الدخول', snow: 'تلج خفيف', until: 'يقف بعد يوم (سنة-شهر-يوم)', openTitle: 'الجملة على الباب', openBtn: 'زرار قص الشريط', openSkip: 'زرار الدخول من غير قص', play: 'زرار سماع اللحن (فاضي = مش ظاهر)', imageNight: 'الصورة في الوضع الليلي', time: 'الوقت', extra: 'سطر الاختيارات الزيادة', day: 'كلمة نهاري', night: 'كلمة ليلي', articleBtn: 'زرار آخر المقال', slug: 'لينك المقال (إنجليزي وشُرَط، متغيّروش بعد النشر)', date: 'التاريخ', seoTitle: 'العنوان في جوجل', excerpt: 'الملخص (بيظهر في جوجل)', body: 'نص المقال', count: 'كام مقال يظهر', home: 'كلمة الرئيسية', articleCta: 'عنوان الدعوة آخر المقال', articleCtaText: 'كلام الدعوة آخر المقال', more: 'عنوان مقالات تانية', name: 'الاسم', tagline: 'الشعار', whatsapp: 'رقم الواتساب (بكود الدولة)', email: 'الإيميل', currency: 'العملة', waFloat: 'زرار الواتساب العائم', waLabel: 'كلام زرار الواتساب', waMessage: 'الرسالة الجاهزة', headerCta: 'زرار الهيدر', footerNote: 'كلام الفوتر', socials: 'السوشيال', label: 'الكلام', url: 'اللينك', title: 'العنوان', description: 'الوصف', llmsSummary: 'تعريف الأكاديمية للذكاء الاصطناعي', text: 'الكلام', cta: 'الزرار', cta2: 'الزرار التاني', playHint: 'جملة الأوتار', image: 'الصورة', imageAlt: 'وصف الصورة (لجوجل)', nav: 'الاسم في القايمة (فاضي = مش ظاهر)', items: 'العناصر', string: 'الوتر', q: 'السؤال', a: 'الإجابة', stats: 'الأرقام', value: 'الرقم', days: 'الأيام', times: 'الأوقات', levels: 'المستويات', line: 'جملة تعريف', price: 'السعر للطالب', sessions: 'عدد الحصص', minutes: 'مدة الحصة بالدقايق', seats: 'عدد الطلاب', points: 'المميزات', dark: 'خلفية بلون مختلف', visible: 'ظاهر في الموقع', button: 'الزرار', link: 'لينك الزرار (فاضي = الفورم)', youtube: 'لينك يوتيوب', course: 'نوع الحصص', phone: 'الرقم', level: 'المستوى', note: 'الملاحظة', submit: 'زرار الإرسال', sending: 'أثناء الإرسال', errName: 'غلط في الاسم', errPhone: 'غلط في الرقم', doneTitle: 'عنوان بعد الحجز', doneText: 'كلام بعد الحجز', waTitle: 'عنوان خطوة الواتساب', waText: 'كلام خطوة الواتساب', waButton: 'زرار الواتساب', again: 'حجز تاني', perLesson: 'للحصة', perStudent: 'للطالب', seatsOne: 'طالب واحد', seatsMany: 'طلاب', soonTag: 'كلمة قريبًا', menu: 'القايمة' };
// Blank item for every list, so "add" works even after everything is deleted.
const BLANK = { articles: () => ({ slug: 'article-' + uid(), visible: false, date: ymd(new Date()), title: B('مقال جديد', 'New article'), seoTitle: B(), excerpt: B(), image: '', imageAlt: B(), body: B() }), courses: () => ({ id: 'c' + uid(), visible: true, name: B('كورس جديد', 'New course'), line: B(), price: 0, sessions: 4, minutes: 90, seats: 1, points: [], cta: B('احجز', 'Book') }), points: () => B(), socials: () => ({ label: B('Instagram', 'Instagram'), url: '' }), stats: () => ({ value: B(), label: B() }), days: () => B(), times: () => B(), levels: () => B(), 'steps.items': () => ({ time: B(), title: B(), text: B(), image: '', imageNight: '', imageAlt: B() }), 'soon.items': () => ({ name: B() }), 'faq.items': () => ({ q: B(), a: B() }), 'gallery.items': () => ({ image: '', imageAlt: B() }), 'reviews.items': () => ({ name: B(), text: B() }) };
const isBi = v => v && typeof v === 'object' && !Array.isArray(v) && 'ar' in v && 'en' in v && Object.keys(v).length === 2;
const LONG = /^(body|excerpt|articleCtaText|text|a|description|footerNote|waMessage|llmsSummary|line|title|doneText|waText)$/;

const LAST = ['nav', 'dark'];
function obj(el, o, path) { const ks = Object.keys(o).filter(k => !['id', 'type', 'visible'].includes(k)); for (const k of [...ks.filter(k => !LAST.includes(k)), ...LAST.filter(k => ks.includes(k))]) field(el, o, k, path); }
function field(el, o, k, path) {
  const v = o[k], w = document.createElement('div'), l = LBL[k] || k; el.append(w);
  if (isBi(v)) {
    const inp = (g, d) => LONG.test(k) ? `<textarea data-g="${g}" data-path="${path === 'articles' ? 'articles.' + C.articles.indexOf(o) + '.' + k : ''}" dir="${d}" rows="${k === 'body' ? 18 : Math.min(6, 1 + Math.ceil(v[g].length / 46))}" aria-label="${l} ${g === 'ar' ? 'عربي' : 'إنجليزي'}">${esc(v[g])}</textarea>` : `<input data-g="${g}" dir="${d}" value="${esc(v[g])}" aria-label="${l} ${g === 'ar' ? 'عربي' : 'إنجليزي'}">`;
    w.innerHTML = `<span class="l">${l}</span><div class="bi"><div>${inp('ar', 'rtl')}<i>ع</i></div><div>${inp('en', 'ltr')}<i>EN</i></div></div>`; w.querySelectorAll('[data-g]').forEach(i => i.oninput = () => { v[i.dataset.g] = i.value; changed(); });
  } else if (Array.isArray(v)) { w.innerHTML = `<span class="l">${l}</span>`; const b = document.createElement('div'); w.append(b); arr(b, o, k, path); }
  else if (typeof v === 'boolean') { w.innerHTML = `<label class="sw"><input type="checkbox" role="switch" ${v ? 'checked' : ''}>${l}</label>`; $('input', w).onchange = e => { o[k] = e.target.checked; changed(); }; }
  else if (k === 'image' || k === 'imageNight') image(w, o, k, l);
  else { const num = typeof v === 'number'; w.innerHTML = fld(l, `<input ${num ? 'type="number" min="0"' : 'dir="ltr"'} value="${esc(v)}">`); $('input', w).oninput = e => { o[k] = num ? Number(e.target.value) || 0 : k === 'whatsapp' ? norm(e.target.value) : e.target.value.trim(); changed(); }; }
}
async function putImage(f) {
  const im = await createImageBitmap(f).catch(() => { throw Error(ERR.image); }), m = DEMO ? 900 : 1600, r = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * r; c.height = im.height * r; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    let u = c.toDataURL('image/webp', .8); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/jpeg', .82);
  return (await api('upload', { data: u, name: f.name })).url;
}
function image(w, o, k, l) {
  const s = o[k]; w.innerHTML = `<span class="l">${l}</span><div class="imgf">${s ? `<img src="${esc(/^(assets|img)\//.test(s) ? '../' + s : s)}" alt="">` : ''}<label class="b">${s ? 'غيّرها' : 'ارفع صورة'}<input type="file" accept="image/*" hidden></label>${s ? '<button type="button" class="b d">شيلها</button>' : ''}</div>`;
  $('input', w).onchange = e => { const f = e.target.files[0]; if (!f) return; $('.b', w).firstChild.textContent = 'بترفع…'; run(null, async () => {
    o[k] = await putImage(f); changed();
  }).then(() => image(w, o, k, l)); };
  const d = $('.d', w); if (d) d.onclick = () => { o[k] = ''; changed(); image(w, o, k, l); };
}
const short = x => { if (isBi(x)) return x.ar || x.en; for (const k of ['name', 'title', 'q', 'label', 'text']) if (x[k] && pick(x[k], 'ar')) return pick(x[k], 'ar'); return 'جديد'; };
const OPEN = new WeakMap();
function arr(el, o, key, path) {
  const list = o[key], opened = key === 'articles' ? (arr.arts ||= new Set()) : (list => (OPEN.get(list) || OPEN.set(list, new Set()).get(list)))(o[key]), re = () => { arr(el, o, key, path); changed(); }; el.className = 'list'; el.innerHTML = ''; if (key === 'articles') arr.open = a => { opened.clear(); opened.add(a); arr(el, o, key, path); el.children[list.indexOf(a)]?.scrollIntoView({ block: 'start' }); };
  list.forEach((x, i) => {
    const bi = isBi(x), it = document.createElement('div'); it.className = 'item' + (x.visible === false ? ' sec off' : '');
    const btns = `${'visible' in x ? ic(x.visible ? 'eye' : 'off', x.visible ? 'اخفيه' : 'اظهره', 'data-v') : ''}${ic('up', 'لفوق', `data-u ${i ? '' : 'disabled'}`)}${ic('down', 'لتحت', `data-d ${i < list.length - 1 ? '' : 'disabled'}`)}${bi ? '' : ic('copy', 'انسخه', 'data-c')}${ic('bin', 'امسحه', 'data-x')}`;
    it.innerHTML = `<div class="sh"><button type="button" class="t" aria-expanded="${opened.has(x)}">${esc(short(x)) || '(فاضي)'}</button>${btns}</div>`;
    const on = (s, f) => { const b = $(s, it); if (b) b.onclick = f; };
    on('.t', () => { const was = opened.has(x); if (key === 'articles') { opened.clear(); openArt = was ? '' : x.slug; } was ? opened.delete(x) : opened.add(x); arr(el, o, key, path); if (key === 'articles') push(); }); on('[data-v]', () => { x.visible = !x.visible; re(); });
    on('[data-u]', () => { list.splice(i - 1, 0, ...list.splice(i, 1)); re(); }); on('[data-d]', () => { list.splice(i + 1, 0, ...list.splice(i, 1)); re(); });
    on('[data-c]', () => { const n = clone(x); if (n.id) n.id = 'c' + uid(); if (n.slug) n.slug = 'article-' + uid(); list.splice(i + 1, 0, n); re(); }); on('[data-x]', () => { if (confirm(`تمسح "${short(x)}"؟`)) { list.splice(i, 1); re(); } });
    if (opened.has(x)) { const b = document.createElement('div'); b.className = 'sb'; it.append(b); bi ? field(b, list, i, path) : obj(b, x, path); if (bi) $('.l', b).textContent = 'الكلام'; }
    el.append(it);
  });
  const mk = BLANK[path + '.' + key] || BLANK[key], a = document.createElement('button'); a.type = 'button'; a.className = 'b'; a.textContent = key === 'courses' ? 'ضيف كورس' : 'ضيف'; a.style.justifySelf = 'start';
  if (mk) { a.onclick = () => { const n = mk(); list.push(n); opened.add(n); re(); }; el.append(a); }
}
function sections(el) {
  const list = C.sections, open = sections.o ||= new Set(), re = () => { sections(el); changed(); }; el.innerHTML = '';
  list.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'sec' + (s.visible === false ? ' off' : '');
    d.innerHTML = `<div class="sh"><button type="button" class="t" aria-expanded="${open.has(s.id)}">${TYPES[s.type]?.[0] || s.type}<small>${esc(pick(s.title, 'ar').replace(/\n/g, ' '))}</small></button>${ic(s.visible === false ? 'off' : 'eye', s.visible === false ? 'اظهره' : 'اخفيه', 'data-v')}${ic('up', 'لفوق', `data-u ${i ? '' : 'disabled'}`)}${ic('down', 'لتحت', `data-d ${i < list.length - 1 ? '' : 'disabled'}`)}${ic('copy', 'انسخه', 'data-c')}${ic('bin', 'امسحه', 'data-x')}</div>`;
    const on = (q, f) => $(q, d).onclick = f;
    on('.t', () => { if (open.has(s.id)) open.delete(s.id); else { open.add(s.id); push(s.id); } sections(el); }); on('[data-v]', () => { s.visible = s.visible === false; re(); });
    on('[data-u]', () => { list.splice(i - 1, 0, ...list.splice(i, 1)); re(); }); on('[data-d]', () => { list.splice(i + 1, 0, ...list.splice(i, 1)); re(); });
    on('[data-c]', () => { const n = clone(s); n.id = s.type + '-' + uid(); list.splice(i + 1, 0, n); re(); }); on('[data-x]', () => { if (confirm(`تمسح سكشن "${TYPES[s.type]?.[0]}"؟ تقدر ترجّعه من النسخ القديمة.`)) { list.splice(i, 1); re(); } });
    if (open.has(s.id)) { const b = document.createElement('div'); b.className = 'sb'; d.append(b); obj(b, Object.assign(s, { dark: !!s.dark }), s.type); if (s.type === 'courses') b.insertAdjacentHTML('beforeend', '<p class="m">الأسعار نفسها من تبويب "الكورسات والأسعار".</p>'); }
    el.append(d);
  });
  const a = document.createElement('div'); a.className = 'tools'; a.innerHTML = `<select aria-label="نوع السكشن" style="flex:1">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === 'custom' ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><button class="b">ضيف سكشن</button>`;
  $('.b', a).onclick = () => { const t = $('select', a).value, n = { id: t + '-' + uid(), type: t, visible: true, dark: false, nav: B(), ...clone(TYPES[t][1]) }, at = list.findIndex(s => s.type === 'booking'); list.splice(t !== 'booking' && at > 0 ? at : list.length, 0, n); open.add(n.id); re(); setTimeout(() => push(n.id), 400); }; el.append(a);
}

root.innerHTML = '<p style="padding:40px">بيحمّل…</p>';
if (token) start().catch(e => { if (token) root.innerHTML = `<div class="empty" style="margin:40px"><p>${esc(e.message)}</p><button class="b" data-re>جرّب تاني</button></div>`; const r = $('[data-re]'); if (r) r.onclick = () => location.reload(); }); else login();
