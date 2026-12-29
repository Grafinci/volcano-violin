// One renderer for everything: the static build, the live site refresh and the dashboard preview.
import { BADGE, CLEF, WORD } from './logo.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const rich = s => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
export const pick = (v, l) => v && typeof v === 'object' ? (v[l] || v.ar || v.en || '') : (v ?? '');
const safeUrl = u => /^(https?:|mailto:|tel:|#|assets\/|img\/|data:image\/)/i.test(u || '') ? u : '';
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
export const money = n => Number(n || 0).toLocaleString('en-US').replace(/,/g, Number(n) >= 10000 ? ',' : '');
export const waLink = (c, text) => `https://wa.me/${String(c.settings.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
export const prettyPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('20') && d.length === 12 ? '0' + d.slice(2, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8) : (d ? '+' + d : ''); };

export const FONTS_AR = ['Alexandria', 'Readex Pro', 'Cairo'];
export const FONTS_EN = ['Poppins', 'Figtree', 'Alexandria', 'Readex Pro', 'Cairo'];

// New Year opening and snow. Content saved before this existed simply uses these values.
export const SEASON = { ribbon: true, snow: true, until: '2027-01-15', openTitle: { ar: 'السنة دي هتعزف.', en: 'This is the year you play.' }, openBtn: { ar: 'قصّ الشريط وادخل', en: 'Cut the ribbon' }, openSkip: { ar: 'ادخل على طول', en: 'Go straight in' } };
export const STOP = { ar: 'وقّف اللحن', en: 'Stop the tune' };
export const seasonOf = c => ({ ...SEASON, ...(c.season || {}) });
export const modeOf = c => (c.theme || {}).mode === 'night' ? 'night' : 'day';
export function themeCSS(c, lang) {
  const t = c.theme || {};
  const f = lang === 'ar'
    ? (FONTS_AR.includes(t.fontAr) ? t.fontAr : 'Alexandria')
    : (FONTS_EN.includes(t.fontEn) ? t.fontEn : 'Poppins');
  const r = Math.max(0, Math.min(40, Number(t.radius ?? 20)));
  return `:root{--wine:${hex(t.primary, '#5B1E24')};--paper:${hex(t.paper, '#F5F1EB')};--r:${r}px;--font:"${f}"}`;
}

export const sprite = () => `<svg class="sprite" aria-hidden="true" width="0" height="0"><defs>
<mask id="km" maskUnits="userSpaceOnUse" x="100" y="-20" width="340" height="340"><path fill="#fff" d="${BADGE}"/><path fill="#000" d="${CLEF}"/></mask>
<symbol id="mark" viewBox="118.34 0 294.69 294.69"><rect x="118" width="296" height="295" mask="url(#km)" fill="currentColor"/></symbol>
<symbol id="word" viewBox="2 352 530 97"><path fill="currentColor" stroke="currentColor" stroke-width="3.6" d="${WORD}"/></symbol>
<symbol id="wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.15-1.35A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.05.8.81-2.98-.2-.3a8.2 8.2 0 1 1 6.92 3.81Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-3.36-2.94c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.86.85-.86 2.06 0 1.22.88 2.4 1 2.56.13.16 1.74 2.65 4.2 3.72 1.57.67 2.18.73 2.96.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></symbol>
</defs></svg>`;

const icon = (id, cls = '') => `<svg class="i-${id} ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

export const slugOf = a => String(a.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
export const articlesOf = c => (c.articles || []).filter(a => a.visible !== false && slugOf(a));

// Edit mode (dashboard preview only): every text object gets its path, and the text is wrapped in invisible markers.
export function paths(c) { const m = new Map(), walk = (o, p) => { if (!o || typeof o !== 'object') return; m.set(o, p); for (const k of Object.keys(o)) walk(o[k], p ? p + '.' + k : k); }; walk(c, ''); return m; }
const marker = P => (v, s) => P && v && typeof v === 'object' && P.has(v) ? `\uE000${P.get(v)}\uE001${s}\uE002` : s;

// Small text format for articles: ## heading, - list, 1. steps, | table |, **bold**, [text](link), ![picture description](assets/x.webp)
const PIC = /^!\[([^\]]*)\]\(((?:assets|img)\/[\w.-]+|https:\/\/[^)\s]+)\)$/;
export const picsOf = text => String(text || '').split('\n').map(s => PIC.exec(s.trim())).filter(Boolean).map(m => ({ alt: m[1], src: m[2] }));
export function article(text, home = '', edit = false, pre = '') {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => u.startsWith('/') ? `<a href="${home}${u.slice(1)}">${t}</a>` : safeUrl(u.replace(/&amp;/g, '&')) ? `<a href="${u}">${t}</a>` : t);
  const out = [], L = i => edit ? ` data-line="${i}"` : ''; let kind = '', buf = [], at = [];
  const flush = () => {
    if (kind === 'ul' || kind === 'ol') out.push(`<${kind}>${buf.map((x, i) => `<li${L(at[i])}>${inl(x)}</li>`).join('')}</${kind}>`);
    if (kind === 'tb') { const r = buf.map(x => x.replace(/^\||\|$/g, '').split('|').map(y => inl(y.trim()))); out.push(`<div class="tbl"${edit ? ` data-goto="${at[0]}"` : ''}><table><thead><tr>${r[0].map(x => x ? `<th scope="col">${x}</th>` : '<td></td>').join('')}</tr></thead><tbody>${r.slice(1).map(x => `<tr>${x.map((y, i) => i ? `<td>${y}</td>` : `<th scope="row">${y}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`); }
    if (kind === 'p') out.push(`<p${buf.length === 1 ? L(at[0]) : edit ? ` data-goto="${at[0]}"` : ''}>${buf.map(inl).join('<br>')}</p>`);
    kind = ''; buf = []; at = [];
  };
  let n = -1; const put = (k, v) => { if (kind !== k) flush(); kind = k; buf.push(v); at.push(n); };
  for (const raw of String(text || '').split('\n')) {
    n++;
    const s = raw.trim();
    const pic = PIC.exec(s);
    if (pic) { flush(); out.push(`<figure${edit ? ` data-goto="${n}"` : ''}><img src="${esc(/^https:/.test(pic[2]) ? pic[2] : pre + pic[2])}" alt="${esc(pic[1])}" width="1080" height="1350" loading="lazy" decoding="async"></figure>`); }
    else if (!s) flush(); else if (s.startsWith('## ')) { flush(); out.push(`<h2${L(n)}>${inl(s.slice(3))}</h2>`); }
    else if (/^[-*] /.test(s)) put('ul', s.slice(2)); else if (/^\d+\. /.test(s)) put('ol', s.replace(/^\d+\. /, '')); else if (s.startsWith('|')) put('tb', s); else put('p', s);
  }
  flush(); return out.join('\n');
}

export function cards(c, lang, list, pre, blog, P) {
  const M = marker(P), T = v => M(v, esc(pick(v, lang)));
  return `<ul class="arts">${list.map(a => { const s = safeUrl(a.image), src = esc(/^(assets|img)\//.test(s) ? pre + s : s); return `<li${P ? ` data-article="${slugOf(a)}"` : ''}>${src ? `<img${P ? ` data-img="${P.get(a)}.image"` : ''} src="${src}" alt="${esc(pick(a.imageAlt, lang))}" loading="lazy" decoding="async" width="600" height="600">` : ''}<h3><a href="${blog}${slugOf(a)}/">${T(a.title)}</a></h3><p>${T(a.excerpt)}</p></li>`; }).join('')}</ul>`;
}

const DATE = a => /^\d{4}-\d\d-\d\d$/.test(a.date) ? a.date : new Date().toISOString().slice(0, 10);
export function articlePage(c, lang, a, { home = '', pre = '', P } = {}) {
  const M = marker(P), T = v => M(v, esc(pick(v, lang))), U = k => T(c.ui[k]), arts = articlesOf(c), rest = arts.filter(x => x !== a), at = Math.max(0, arts.indexOf(a)), next = [...rest.slice(at), ...rest.slice(0, at)].slice(0, 3), date = DATE(a);
  const S = c.sections.find(s => s.type === 'articles') || { title: { ar: 'مقالات', en: 'Articles' } }, booking = c.sections.find(s => s.type === 'booking' && s.visible !== false);
  const shown = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'long' }).format(new Date(date + 'T12:00:00Z')), u = safeUrl(a.image), src = esc(/^(assets|img)\//.test(u) ? pre + u : u);
  return `<article><header class="s a-top"><div class="wrap"><nav class="crumb"><a href="${home || './'}">${U('home')}</a><a href="../">${T(S.title)}</a></nav><h1>${T(a.title)}</h1><p>${T(a.excerpt)}</p><p class="meta"><time datetime="${date}">${shown}</time></p></div></header>
<div class="s a-body"><div class="wrap">${src ? `<img${P ? ` data-img="${P.get(a)}.image"` : ''} src="${src}" alt="${T(a.imageAlt)}" width="1000" height="1000" decoding="async">` : ''}<div class="prose"${P ? ` data-body="${P.get(a.body)}"` : ''}>${article(pick(a.body, lang), home || './', !!P, pre)}
<aside class="a-cta"><h2>${U('articleCta')}</h2><p>${U('articleCtaText')}</p><a class="cta" href="${booking ? home + '#' + esc(booking.id) : esc('https://wa.me/' + c.settings.whatsapp)}">${U('articleBtn')}</a></aside></div></div></div></article>
${next.length ? `<section class="s"><div class="wrap"><div class="head"><h2>${U('more')}</h2></div>${cards(c, lang, next, pre, '../', P)}</div></section>` : ''}`;
}

// o.main: ready HTML for another page (article), wrapped in the same header and footer. o.home: path back to the home page.
export function renderBody(c, lang, o = {}) {
  const pre = o.pre || '', home = o.home || '', blog = home + 'blog/', P = o.edit, M = marker(P), T = v => M(v, esc(pick(v, lang))), R = v => M(v, rich(pick(v, lang))), I = (s, k = 'image') => P ? ` data-img="${P.get(s)}.${k}"` : '', U = k => T((c.ui || {})[k]);
  const src = u => { const s = safeUrl(u); return esc(/^(assets|img)\//.test(s) ? pre + s : s); };
  const S = c.settings, cur = T(S.currency);
  const secs = (c.sections || []).filter(s => s.visible !== false && (s.type !== 'articles' || articlesOf(c).length));
  const courses = (c.courses || []).filter(x => x.visible !== false);
  const wa = esc(waLink(c, pick(S.waMessage, lang)));
  const booking = secs.find(s => s.type === 'booking');
  const bookHref = booking ? home + '#' + esc(booking.id) : wa;
  const arts = articlesOf(c), navs = secs.filter(s => pick(s.nav, lang) && (s.type !== 'articles' || arts.length));
  const other = lang === 'ar' ? 'en' : 'ar';
  const otherHref = o.otherHref || (lang === 'ar' ? 'en/' : '../');
  const both = (s, cls = '', eager = false) => ['image', 'imageNight'].map((k, n) => { const u = src(s[k] || s.image); return u ? `<img${I(s, k)} class="${n ? 'nt' : 'dy'} ${cls}" src="${u}" alt="${T(s.imageAlt)}" ${eager && !n ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : ''; }).join('');
  const img = s => src(s.image) ? `<img${I(s)} src="${src(s.image)}" alt="${T(s.imageAlt)}" loading="lazy" decoding="async">` : '';
  const has = v => !!pick(v, lang);
  const head = s => `<div class="head">${has(s.title) ? `<h2>${R(s.title)}</h2>` : ''}${has(s.text) ? `<p>${R(s.text)}</p>` : ''}</div>`;
  const btn = (label, href) => has(label) && href ? `<a class="cta" href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${T(label)}</a>` : '';
  const play = l => has(l) ? `<button type="button" class="lk" data-play>${T(l)}</button>` : '';
  const small = (u, w) => u === `assets/${w}.webp` ? ` srcset="${pre}assets/${w}-s.webp ${w === 'day' ? 760 : 900}w, ${pre}assets/${w}.webp ${w === 'day' ? 1077 : 1700}w" sizes="(max-width:820px) 90vw, ${w === 'day' ? 48 : 76}vw"` : '';
  const N = p => P ? `<i class="num" data-num="${P.get(p)}.price">${money(p.price)}</i>` : money(p.price);
  const plan = (p, i, type) => `<label class="pl"><input type="radio" name="course" value="${esc(p.id)}"${i ? '' : ' checked'}><b>${T(p.name)}</b><small>${R(p.line)}</small><span>${N(p)}<small>${cur}</small></span></label>`;

  const V = {
    hero: s => `<div class="pic" data-light>${src(s.imageNight) ? `<img class="dim nt" src="${src(s.imageNight)}"${small(s.imageNight, 'night')} alt="${T(s.imageAlt)}" loading="lazy" decoding="async"><img${I(s, 'imageNight')} class="lit nt" src="${src(s.imageNight)}"${small(s.imageNight, 'night')} alt="" loading="lazy" decoding="async">` : ''}${src(s.image) ? `<div class="sunv dy"><img${I(s)} src="${src(s.image)}"${small(s.image, 'day')} alt="${T(s.imageAlt)}" fetchpriority="high" decoding="async"></div>` : ''}<div class="win dy"></div></div>
      <div class="tx"><h1>${R(s.title)}</h1><p>${R(s.text)}</p><div class="acts">${btn(s.cta, bookHref)}${play(s.play)}</div></div>`,

    say: s => `<p data-say>${T(s.text)}</p>`,

    steps: s => `<div class="six"><div>${head(s)}<ol class="steps">${(s.items || []).map(x => `<li><span class="when">${T(x.time)}</span><h3>${R(x.title)}</h3><p>${R(x.text)}</p>${both(x, 'mi')}</li>`).join('')}</ol></div><div class="eye"><div>${(s.items || []).map((x, i) => both(x, i ? 'st' : 'st on')).join('')}</div></div></div>`,

    moment: s => `${both(s)}<div class="tx"><h2>${R(s.title)}</h2><p>${R(s.text)}</p>${play(s.play)}</div>`,

    teacher: s => `<div class="teacher"><h2>${R(s.title)}</h2><div><p class="big">${R(s.text)}</p>${(s.stats || []).length ? `<dl>${s.stats.map(x => `<div><dt>${T(x.label)}</dt><dd dir="ltr">${T(x.value)}</dd></div>`).join('')}</dl>` : ''}</div></div>`,

    faq: s => `<div class="split">${head(s)}<div class="faqs">${(s.items || []).map((x, i) => `<details${i ? '' : ' open'}><summary>${T(x.q)}</summary><p>${R(x.a)}</p></details>`).join('')}</div></div>`,

    courses: s => `${head(s)}<div class="plans ro">${courses.map(p => `<div class="pl"><b>${T(p.name)}</b><small>${R(p.line)}</small><span>${N(p)}<small>${cur}</small></span></div>`).join('')}</div>`,

    soon: s => `<div class="soon">${head(s)}<ul>${(s.items || []).map(x => `<li><a href="${esc(waLink(c, lang === 'ar' ? `أهلًا Volcano، بلّغوني لما ${pick(x.name, lang)} يفتح.` : `Hi Volcano, please tell me when ${pick(x.name, lang)} opens.`))}" target="_blank" rel="noopener">${T(x.name)}<small>${T(s.cta)}</small></a></li>`).join('')}</ul></div>`,

    booking: s => {
      const chips = (name, list, type) => (list || []).length ? `<fieldset><legend>${U(name)}</legend><div class="chips">${list.map(x => `<label class="chip"><input type="${type}" name="${name}" value="${T(x)}"><span>${T(x)}</span></label>`).join('')}</div></fieldset>` : '';
      return `<div class="split">${head(s)}<form class="form" novalidate data-form>
        ${courses.length ? `<fieldset class="plans"><legend class="sr">${U('course')}</legend>${courses.map(plan).join('')}</fieldset>` : ''}
        <div class="two"><label class="f"><span>${U('name')}</span><input name="name" autocomplete="name" maxlength="80" required aria-describedby="e-name"><small id="e-name" class="err" role="alert"></small></label>
        <label class="f"><span>${U('phone')}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="01012345678" maxlength="20" required aria-describedby="e-phone"><small id="e-phone" class="err" role="alert"></small></label></div>
        <details class="extra"><summary>${U('extra')}</summary><div>${chips('level', s.levels, 'radio')}${chips('days', s.days, 'checkbox')}${chips('times', s.times, 'checkbox')}<label class="f"><span>${U('note')}</span><textarea name="note" rows="2" maxlength="500"></textarea></label></div></details>
        <button class="cta" type="submit">${U('submit')}</button></form></div>`;
    },

    articles: s => arts.length ? `<div class="head-row">${head(s)}${has(s.cta) ? `<a class="lk" href="${blog}">${T(s.cta)}</a>` : ''}</div>${cards(c, lang, arts.slice(0, Number(s.count) || 3), pre, blog, P)}` : '',
    custom: s => `<div class="custom ${src(s.image) ? '' : 'solo'}">${img(s)}<div>${head(s)}${btn(s.button, safeUrl(s.link) || bookHref)}</div></div>`,
    gallery: s => `${head(s)}<div class="gallery">${(s.items || []).map(img).join('')}</div>`,
    reviews: s => `${head(s)}<div class="reviews">${(s.items || []).map(x => `<figure><blockquote>${R(x.text)}</blockquote><figcaption>${T(x.name)}</figcaption></figure>`).join('')}</div>`,
    video: s => { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(s.youtube || ''); return `${head(s)}${m ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="${T(s.title)}" loading="lazy" allowfullscreen></iframe></div>` : ''}`; }
  };

  const links = navs.map(s => `<a href="${s.type === 'articles' && o.main ? blog : `${home}#${esc(s.id)}`}">${T(s.nav)}</a>`).join('');
  const langLink = `<a class="lang" href="${otherHref}" hreflang="${other}" lang="${other}">${other === 'en' ? 'English' : 'عربي'}</a>`;
  const IC = { sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>', moon: '<path d="M20 14.5A8.3 8.3 0 0 1 9.5 4 8.3 8.3 0 1 0 20 14.5Z"/>' };
  const mode = `<button type="button" class="mode" data-mode-btn>${[['dy', 'moon', 'night'], ['nt', 'sun', 'day']].map(([k, i, u]) => `<span class="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg><b>${U(u)}</b></span>`).join('')}</button>`;
  const full = { hero: 1, moment: 1 };
  return `<header class="top"><a class="logo" href="${o.main ? home || './' : '#' + esc(secs[0] ? secs[0].id : '')}" aria-label="${T(S.name)}">${icon('mark')}${icon('word')}</a>
  <nav class="nav" aria-label="${U('menu')}">${links}</nav>${mode}${langLink}
  ${`<details class="menu"><summary aria-label="${U('menu')}"><i></i><i></i></summary><div>${links}${langLink}</div></details>`}</header>
  <main>${o.main || secs.map(s => V[s.type] ? `<section id="${esc(s.id)}" class="s is-${esc(s.type)}${s.dark ? ' tint' : ''}">${full[s.type] ? V[s.type](s) : `<div class="wrap">${V[s.type](s)}</div>`}</section>` : '').join('\n')}</main>
  <footer><div class="wrap"><p>${T(S.name)}. ${T(S.footerNote)}</p>
  <nav class="f-links" aria-label="${T(S.name)}">${links}<a href="${wa}" target="_blank" rel="noopener" dir="ltr">${esc(prettyPhone(S.whatsapp))}</a>${S.email ? `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : ''}${(S.socials || []).filter(x => safeUrl(x.url)).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener me">${T(x.label)}</a>`).join('')}</nav></div></footer>
  ${S.waFloat !== false ? `<a class="wa" href="${wa}" target="_blank" rel="noopener" data-wa aria-label="${T(S.waLabel)}">${icon('wa')}<span>${T(S.waLabel)}</span></a>` : ''}`;
}

// courseMode (online / in person) is left out on purpose: the client has not stated it.
export function jsonLd(c, lang, site) {
  const url = lang === 'ar' ? site : site + 'en/', P = v => String(pick(v, lang)).replace(/\*/g, '').replace(/\n/g, ' ');
  const abs = u => !u || u.startsWith('data:') ? undefined : /^(assets|img)\//.test(u) ? site + u : u;
  const secs = (c.sections || []).filter(s => s.visible !== false), by = t => secs.find(s => s.type === t);
  const org = site + '#org', S = c.settings, teacher = by('teacher'), faq = secs.filter(s => s.type === 'faq').flatMap(s => s.items || []);
  const tel = '+' + String(S.whatsapp).replace(/\D/g, '');
  const g = [
    { '@type': 'EducationalOrganization', '@id': org, name: P(S.name), alternateName: 'Volcano Music Academy', slogan: P(S.tagline), url: site, logo: site + 'assets/icon-512.png', image: site + 'assets/og-' + lang + '.jpg', description: P(c.seo.llmsSummary), telephone: tel, email: S.email || undefined, areaServed: { '@type': 'Country', name: 'Egypt' }, knowsAbout: ['Violin', 'Violin lessons', 'تعليم الكمانجا', 'كورسات كمانجا'], contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: tel, availableLanguage: ['ar', 'en'] }, sameAs: (S.socials || []).map(x => x.url).filter(Boolean) },
    { '@type': 'WebSite', '@id': site + '#web', url: site, name: P(S.name), inLanguage: ['ar-EG', 'en'], publisher: { '@id': org } },
    { '@type': 'WebPage', '@id': url + '#page', url, name: P(c.seo.title), description: P(c.seo.description), inLanguage: lang === 'ar' ? 'ar-EG' : 'en', isPartOf: { '@id': site + '#web' }, about: { '@id': org }, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.is-hero .tx p', '.faqs'] } },
    ...(by('courses') || by('booking') ? (c.courses || []).filter(p => p.visible !== false).map(p => ({
      '@type': 'Course', '@id': url + '#course-' + p.id, name: (lang === 'ar' ? 'كورس كمانجا ' : 'Violin course: ') + P(p.name), description: P(p.line) + ' ' + (p.points || []).map(P).join(lang === 'ar' ? '، ' : ', ') + '.', provider: { '@id': org }, inLanguage: 'ar',
      offers: { '@type': 'Offer', category: 'Paid', price: Number(p.price), priceCurrency: 'EGP', url: url + '#' + ((by('booking') || by('courses')).id) },
      hasCourseInstance: { '@type': 'CourseInstance', courseWorkload: `PT${Math.round(p.sessions * p.minutes)}M`, maximumAttendeeCapacity: Number(p.seats) || undefined }
    })) : []),
    ...(faq.length ? [{ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: lang, mainEntity: faq.map(x => ({ '@type': 'Question', name: P(x.q), acceptedAnswer: { '@type': 'Answer', text: P(x.a) } })) }] : [])
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}
