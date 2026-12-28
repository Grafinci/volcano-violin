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

export function themeCSS(c, lang) {
  const t = c.theme || {};
  const f = lang === 'ar'
    ? (FONTS_AR.includes(t.fontAr) ? t.fontAr : 'Alexandria')
    : (FONTS_EN.includes(t.fontEn) ? t.fontEn : 'Poppins');
  const r = Math.max(0, Math.min(40, Number(t.radius ?? 20)));
  return `:root{--wine:${hex(t.primary, '#5B1E24')};--paper:${hex(t.paper, '#F4EFE9')};--r:${r}px;--font:"${f}"}`;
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

// Small text format for articles: ## heading, - list, 1. steps, | table |, **bold**, [text](link)
export function article(text, home = '') {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => u.startsWith('/#') ? `<a href="${home}${u.slice(1)}">${t}</a>` : safeUrl(u.replace(/&amp;/g, '&')) ? `<a href="${u}">${t}</a>` : t);
  const out = []; let kind = '', buf = [];
  const flush = () => {
    if (kind === 'ul' || kind === 'ol') out.push(`<${kind}>${buf.map(x => `<li>${inl(x)}</li>`).join('')}</${kind}>`);
    if (kind === 'tb') { const r = buf.map(x => x.replace(/^\||\|$/g, '').split('|').map(y => inl(y.trim()))); out.push(`<div class="tbl"><table><thead><tr>${r[0].map(x => x ? `<th scope="col">${x}</th>` : '<td></td>').join('')}</tr></thead><tbody>${r.slice(1).map(x => `<tr>${x.map((y, i) => i ? `<td>${y}</td>` : `<th scope="row">${y}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`); }
    if (kind === 'p') out.push(`<p>${buf.map(inl).join('<br>')}</p>`);
    kind = ''; buf = [];
  };
  const put = (k, v) => { if (kind !== k) flush(); kind = k; buf.push(v); };
  for (const raw of String(text || '').split('\n')) {
    const s = raw.trim();
    if (!s) flush(); else if (s.startsWith('## ')) { flush(); out.push(`<h2>${inl(s.slice(3))}</h2>`); }
    else if (/^[-*] /.test(s)) put('ul', s.slice(2)); else if (/^\d+\. /.test(s)) put('ol', s.replace(/^\d+\. /, '')); else if (s.startsWith('|')) put('tb', s); else put('p', s);
  }
  flush(); return out.join('\n');
}

export function cards(c, lang, list, pre, blog) {
  const T = v => esc(pick(v, lang));
  return `<ul class="arts">${list.map(a => { const s = safeUrl(a.image), src = esc(/^(assets|img)\//.test(s) ? pre + s : s); return `<li>${src ? `<img src="${src}" alt="" loading="lazy" width="600" height="600">` : ''}<h3><a href="${blog}${slugOf(a)}/">${T(a.title)}</a></h3><p>${T(a.excerpt)}</p></li>`; }).join('')}</ul>`;
}

// o.main: ready HTML for another page (article), wrapped in the same header and footer. o.home: path back to the home page.
export function renderBody(c, lang, o = {}) {
  const pre = o.pre || '', home = o.home || '', blog = home + 'blog/', T = v => esc(pick(v, lang)), R = v => rich(pick(v, lang)), U = k => T((c.ui || {})[k]);
  const src = u => { const s = safeUrl(u); return esc(/^(assets|img)\//.test(s) ? pre + s : s); };
  const S = c.settings, cur = T(S.currency);
  const secs = (c.sections || []).filter(s => s.visible !== false && (s.type !== 'articles' || articlesOf(c).length));
  const courses = (c.courses || []).filter(x => x.visible !== false);
  const wa = esc(waLink(c, pick(S.waMessage, lang)));
  const booking = secs.find(s => s.type === 'booking');
  const bookHref = booking ? home + '#' + esc(booking.id) : wa;
  const arts = articlesOf(c), navs = secs.filter(s => pick(s.nav, lang) && s !== booking && (s.type !== 'articles' || arts.length));
  const other = lang === 'ar' ? 'en' : 'ar';
  const otherHref = o.otherHref || (lang === 'ar' ? 'en/' : '../');
  const img = (s, cls = '', eager = false) => src(s.image) ? `<img class="${cls}" src="${src(s.image)}" alt="${T(s.imageAlt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${s.image === 'assets/hero.webp' ? ` srcset="${pre}assets/hero-640.webp 640w, ${pre}assets/hero.webp 1280w" sizes="(max-width:820px) 90vw, 56vw" width="1280" height="1645"` : ''}>` : '';
  const head = s => `<div class="head">${pick(s.title, lang) ? `<h2>${R(s.title)}</h2>` : ''}${pick(s.text, lang) ? `<p>${R(s.text)}</p>` : ''}</div>`;
  const btn = (label, href, cls = '') => pick(label, lang) && href ? `<a class="btn ${cls}" href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${T(label)}</a>` : '';

  const V = {
    hero: s => `<div class="stage ${src(s.image) ? '' : 'noimg'}" data-stage>${img(s, 'stage-img', true)}<svg class="strings" aria-hidden="true"></svg>
      <div class="pegs" role="group" aria-label="${T(s.playHint)}">${[['صول', 'G'], ['ري', 'D'], ['لا', 'A'], ['مي', 'E']].map((n, i) => `<button type="button" class="peg" data-peg="${i}">${lang === 'ar' ? n[0] : n[1]}</button>`).join('')}</div></div>
      <div class="hero-copy"><h1>${R(s.title)}</h1><p>${R(s.text)}</p><div class="row">${btn(s.cta, bookHref)}${btn(s.cta2, waLink(c, pick(S.waMessage, lang)), 'ghost')}</div>${pick(s.playHint, lang) ? `<p class="hint">${T(s.playHint)}</p>` : ''}</div>`,

    strings: s => `${head(s)}<ol class="lessons">${(s.items || []).map((x, i) => `<li data-row="${i % 4}"><svg class="line" aria-hidden="true"></svg><button type="button" class="note" data-pluck="${i % 4}" aria-label="${lang === 'ar' ? 'اسمع وتر' : 'Hear string'} ${T(x.string)}">${T(x.string)}</button><h3>${R(x.title)}</h3><p>${R(x.text)}</p></li>`).join('')}</ol>`,

    courses: s => `${head(s)}<div class="plans n${Math.min(courses.length, 3)}">${courses.map(p => `<article class="plan ${p.dark ? 'inv' : ''}">
      <div class="plan-top"><h3>${T(p.name)}</h3>${Number(p.seats) > 0 && Number(p.seats) <= 12 ? `<span class="seats" role="img" aria-label="${p.seats == 1 ? U('seatsOne') : Number(p.seats) + ' ' + U('seatsMany')}">${'<i></i>'.repeat(Number(p.seats))}</span>` : ''}</div>
      <p class="line-t">${R(p.line)}</p>
      <p class="price"><strong>${money(p.price)}</strong><span>${cur}<small>${U('perStudent')}</small></span></p>
      <ul>${(p.points || []).map(x => `<li>${T(x)}</li>`).join('')}${Number(p.sessions) > 1 ? `<li>${money(Math.round(p.price / p.sessions))} ${cur} ${U('perLesson')}</li>` : ''}</ul>
      <a class="btn" href="${bookHref}" data-course="${esc(p.id)}">${T(p.cta)}</a></article>`).join('')}</div>`,

    teacher: s => `<div class="teacher">${img(s, 'tall')}<div class="t-copy"><h2>${R(s.title)}</h2><p class="big">${R(s.text)}</p>${(s.stats || []).length ? `<dl>${s.stats.map(x => `<div><dt>${T(x.label)}</dt><dd dir="ltr">${T(x.value)}</dd></div>`).join('')}</dl>` : ''}</div></div>`,

    soon: s => `${head(s)}<ul class="soon">${(s.items || []).map(x => `<li>${src(x.image) ? `<img src="${src(x.image)}" alt="" loading="lazy">` : ''}<h3>${T(x.name)}</h3><span>${U('soonTag')}</span><a href="${esc(waLink(c, lang === 'ar' ? `أهلًا Volcano، بلّغوني لما ${pick(x.name, lang)} يفتح.` : `Hi Volcano, please tell me when ${pick(x.name, lang)} opens.`))}" target="_blank" rel="noopener" aria-label="${T(s.cta)}: ${T(x.name)}">${T(s.cta)}</a></li>`).join('')}</ul>`,

    faq: s => `<div class="split">${head(s)}<div class="faqs">${(s.items || []).map((x, i) => `<details${i ? '' : ' open'}><summary>${T(x.q)}</summary><p>${R(x.a)}</p></details>`).join('')}</div></div>`,

    booking: s => {
      const radios = (name, list, type) => list.map((x, i) => `<label class="chip"><input type="${type}" name="${name}" value="${esc(x.v)}"${type === 'radio' && !i ? ' checked' : ''}><span>${x.l}</span></label>`).join('');
      const opt = a => (a || []).map(x => ({ v: pick(x, lang), l: T(x) }));
      const field = (k, inner) => `<fieldset><legend>${U(k)}</legend><div class="chips">${inner}</div></fieldset>`;
      return `<div class="split book">${head(s).replace('</div>', `<a class="tel" href="${wa}" target="_blank" rel="noopener" dir="ltr">${icon('wa')}${esc(prettyPhone(S.whatsapp))}</a></div>`)}
      <form class="form" novalidate data-form>
        ${courses.length ? field('course', radios('course', courses.map(p => ({ v: p.id, l: `${T(p.name)} <b>${money(p.price)} ${cur}</b>` })), 'radio')) : ''}
        <div class="two"><label class="f"><span>${U('name')}</span><input name="name" autocomplete="name" maxlength="80" required aria-describedby="e-name"><small id="e-name" class="err" role="alert"></small></label>
        <label class="f"><span>${U('phone')}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="01012345678" maxlength="20" required aria-describedby="e-phone"><small id="e-phone" class="err" role="alert"></small></label></div>
        ${(s.levels || []).length ? field('level', radios('level', opt(s.levels), 'radio')) : ''}
        ${(s.days || []).length ? field('days', radios('days', opt(s.days), 'checkbox')) : ''}
        ${(s.times || []).length ? field('times', radios('times', opt(s.times), 'checkbox')) : ''}
        <label class="f"><span>${U('note')}</span><textarea name="note" rows="2" maxlength="500"></textarea></label>
        <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
        <button class="btn" type="submit">${U('submit')}</button>
      </form></div>`;
    },

    articles: s => arts.length ? `<div class="head-row">${head(s)}${pick(s.cta, lang) ? `<a class="all" href="${blog}">${T(s.cta)}</a>` : ''}</div>${cards(c, lang, arts.slice(0, Number(s.count) || 3), pre, blog)}` : '',

    custom: s => `<div class="custom ${src(s.image) ? '' : 'solo'}">${img(s)}<div>${head(s)}${btn(s.button, safeUrl(s.link) || bookHref)}</div></div>`,
    gallery: s => `${head(s)}<div class="gallery">${(s.items || []).map(x => img(x)).join('')}</div>`,
    reviews: s => `${head(s)}<div class="reviews">${(s.items || []).map(x => `<figure><blockquote>${R(x.text)}</blockquote><figcaption>${T(x.name)}</figcaption></figure>`).join('')}</div>`,
    video: s => { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(s.youtube || ''); return `${head(s)}${m ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="${T(s.title)}" loading="lazy" allowfullscreen></iframe></div>` : ''}`; }
  };

  const links = navs.map(s => `<a href="${s.type === 'articles' && o.main ? blog : `${home}#${esc(s.id)}`}">${T(s.nav)}</a>`).join('');
  const langLink = `<a class="lang" href="${otherHref}" hreflang="${other}" lang="${other}">${other === 'en' ? 'English' : 'عربي'}</a>`;
  return `<header class="top"><a class="logo" href="${o.main ? home || './' : '#' + esc(secs[0] ? secs[0].id : '')}" aria-label="${T(S.name)}">${icon('mark')}${icon('word')}</a>
  <nav class="nav" aria-label="${U('menu')}">${links}</nav>${langLink}<a class="btn sm" href="${bookHref}">${T(S.headerCta)}</a>
  ${links ? `<details class="menu"><summary aria-label="${U('menu')}"><i></i><i></i></summary><div>${links}</div></details>` : ''}</header>
  <main>${o.main || secs.map(s => V[s.type] ? `<section id="${esc(s.id)}" class="s is-${esc(s.type)} ${s.dark || s.type === 'hero' ? 'dark' : ''}"><div class="wrap">${V[s.type](s)}</div></section>` : '').join('\n')}</main>
  <footer><div class="wrap"><div class="f-brand">${icon('mark')}<div>${icon('word')}<p>${T(S.footerNote)}</p></div></div>
  <div class="f-links">${links}<a href="${wa}" target="_blank" rel="noopener" dir="ltr">${esc(prettyPhone(S.whatsapp))}</a>${S.email ? `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : ''}${(S.socials || []).filter(x => safeUrl(x.url)).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener me">${T(x.label)}</a>`).join('')}${langLink}</div></div></footer>
  ${S.waFloat !== false ? `<a class="wa" href="${wa}" target="_blank" rel="noopener" data-wa>${icon('wa')}<span>${T(S.waLabel)}</span></a>` : ''}`;
}

// courseMode (online / in person) is left out on purpose: the client has not stated it.
export function jsonLd(c, lang, site) {
  const url = lang === 'ar' ? site : site + 'en/', P = v => String(pick(v, lang)).replace(/\*/g, '').replace(/\n/g, ' ');
  const abs = u => !u || u.startsWith('data:') ? undefined : /^(assets|img)\//.test(u) ? site + u : u;
  const secs = (c.sections || []).filter(s => s.visible !== false), by = t => secs.find(s => s.type === t);
  const org = site + '#org', S = c.settings, teacher = by('teacher'), faq = secs.filter(s => s.type === 'faq').flatMap(s => s.items || []);
  const tel = '+' + String(S.whatsapp).replace(/\D/g, '');
  const g = [
    { '@type': 'EducationalOrganization', '@id': org, name: P(S.name), alternateName: 'Volcano Music Academy', slogan: P(S.tagline), url: site, logo: site + 'assets/icon-512.png', image: site + 'assets/og-' + lang + '.jpg', description: P(c.seo.llmsSummary), telephone: tel, email: S.email || undefined, areaServed: { '@type': 'Country', name: 'Egypt' }, knowsAbout: ['Violin', 'Violin lessons', 'تعليم الكمانجا'], contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: tel, availableLanguage: ['ar', 'en'] }, sameAs: (S.socials || []).map(x => x.url).filter(Boolean) },
    { '@type': 'WebSite', '@id': site + '#web', url: site, name: P(S.name), inLanguage: ['ar-EG', 'en'], publisher: { '@id': org } },
    { '@type': 'WebPage', '@id': url + '#page', url, name: P(c.seo.title), description: P(c.seo.description), inLanguage: lang === 'ar' ? 'ar-EG' : 'en', isPartOf: { '@id': site + '#web' }, about: { '@id': org }, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.hero-copy p', '.faqs'] } },
    ...(by('courses') ? (c.courses || []).filter(p => p.visible !== false).map(p => ({
      '@type': 'Course', '@id': url + '#course-' + p.id, name: (lang === 'ar' ? 'حصص كمانجا ' : 'Violin lessons: ') + P(p.name), description: P(p.line) + ' ' + (p.points || []).map(P).join(lang === 'ar' ? '، ' : ', ') + '.', provider: { '@id': org }, inLanguage: 'ar',
      offers: { '@type': 'Offer', category: 'Paid', price: Number(p.price), priceCurrency: 'EGP', url: url + '#prices' },
      hasCourseInstance: { '@type': 'CourseInstance', courseWorkload: `PT${Math.round(p.sessions * p.minutes)}M`, maximumAttendeeCapacity: Number(p.seats) || undefined }
    })) : []),
    ...(faq.length ? [{ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: lang, mainEntity: faq.map(x => ({ '@type': 'Question', name: P(x.q), acceptedAnswer: { '@type': 'Answer', text: P(x.a) } })) }] : [])
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}
