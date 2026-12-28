/**
 * Volcano booking site backend: Google Apps Script + Google Sheets.
 * Setup steps are in SETUP.md. Deploy as Web app: Execute as "Me", access "Anyone".
 * No password lives in this file. setup() makes one and emails it to the sheet owner.
 */
var LEADS = ['id','created','status','name','phone','course','price','paid','group','level','days','times','note','memo','lang','source'];
var SESSIONS = ['id','date','time','minutes','title','leadId','group','course','status','memo'];
var EVENTS = ['date','event','count'];
var VERSIONS = ['rev','date','json'];
var CHUNK = 45000, KEEP = 15, TZ = 'Africa/Cairo';

/* ---- run once from the editor ---- */
function setup() {
  tab_('Leads', LEADS); tab_('Sessions', SESSIONS); tab_('Events', EVENTS); tab_('Versions', VERSIONS);
  var pw = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  setPw_(pw);
  props_().deleteProperty('SESS');
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, 'باسورد داشبورد Volcano', 'الباسورد: ' + pw + '\n\nغيّره من الداشبورد: الإعدادات، ثم تغيير الباسورد.');
  DriveApp.getRootFolder();
  Logger.log('Dashboard password: ' + pw);
}

/* ---- helpers ---- */
function props_() { return PropertiesService.getScriptProperties(); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function tab_(name, cols) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  return sh;
}
// Text that starts like a formula gets a leading space, so the sheet never runs it.
function clean_(v, max) { var s = String(v == null ? '' : v).slice(0, max || 1000); return /^[=+\-@\t\r]/.test(s) ? ' ' + s : s; }
function rows_(name, cols) {
  var v = tab_(name, cols).getDataRange().getValues(); v.shift();
  return v.filter(function (r) { return r[0] !== ''; }).map(function (r) {
    var o = {}; cols.forEach(function (c, i) { var x = r[i]; o[c] = x instanceof Date ? Utilities.formatDate(x, TZ, c === 'time' ? 'HH:mm' : 'yyyy-MM-dd') : String(x == null ? '' : x).trim(); }); return o;
  });
}
function add_(name, cols, o) {
  var sh = tab_(name, cols);
  sh.getRange(sh.getLastRow() + 1, 1, 1, cols.length).setNumberFormat('@').setValues([cols.map(function (c) { return clean_(o[c]); })]);
}
function rowOf_(sh, id) {
  var n = sh.getLastRow(); if (n < 2) return 0;
  var v = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === String(id)) return i + 2;
  return 0;
}
function patch_(name, cols, id, p) {
  var sh = tab_(name, cols), r = rowOf_(sh, id); if (!r) return { ok: false, error: 'not_found' };
  Object.keys(p || {}).forEach(function (k) { var c = cols.indexOf(k); if (c > 0 && k !== 'created') sh.getRange(r, c + 1).setNumberFormat('@').setValue(clean_(p[k])); });
  return { ok: true };
}
function del_(name, cols, id) { var sh = tab_(name, cols), r = rowOf_(sh, id); if (!r) return { ok: false, error: 'not_found' }; sh.deleteRow(r); return { ok: true }; }

/* ---- password and login ---- */
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function setPw_(pw) { var salt = Utilities.getUuid(); props_().setProperty('SALT', salt); props_().setProperty('PW', hash_(salt + pw)); }
function login_(pw) {
  var cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
  if (bad >= 20) return { ok: false, error: 'locked' };
  if (!props_().getProperty('PW')) return { ok: false, error: 'setup' };
  if (hash_(props_().getProperty('SALT') + String(pw || '')) !== props_().getProperty('PW')) { cache.put('bad', String(bad + 1), 900); Utilities.sleep(600); return { ok: false, error: 'password' }; }
  cache.remove('bad');
  var t = Utilities.getUuid() + Utilities.getUuid(), s = sessions_();
  s[hash_(t)] = Date.now() + 12 * 3600e3; props_().setProperty('SESS', JSON.stringify(s));
  return { ok: true, token: t };
}
function sessions_() { var s = JSON.parse(props_().getProperty('SESS') || '{}'), now = Date.now(); Object.keys(s).forEach(function (k) { if (s[k] < now) delete s[k]; }); return s; }
function authed_(t) { return !!t && !!sessions_()[hash_(String(t))]; }

/* ---- content, with history ---- */
function readRev_(sh, r) { return JSON.parse(sh.getRange(r, 3, 1, Math.max(1, sh.getLastColumn() - 2)).getValues()[0].map(function (x) { return String(x).slice(1); }).join('')); }
function content_() { var sh = tab_('Versions', VERSIONS), n = sh.getLastRow(); return n < 2 ? null : readRev_(sh, n); }
function saveContent_(c, base) {
  if (!c || !Array.isArray(c.sections) || !Array.isArray(c.courses) || !c.settings || !c.theme || !c.seo) return { ok: false, error: 'bad_content' };
  var sh = tab_('Versions', VERSIONS), n = sh.getLastRow(), last = n < 2 ? 0 : Number(sh.getRange(n, 1).getValue());
  if (last && Number(base) !== last) return { ok: false, error: 'conflict', rev: last };
  c.rev = Math.max(last, Number(c.rev) || 0) + 1;
  var s = JSON.stringify(c), parts = []; for (var i = 0; i < s.length; i += CHUNK) parts.push('|' + s.slice(i, i + CHUNK));
  if (parts.length > 20) return { ok: false, error: 'too_big' };
  // The leading | stops a chunk that starts with = from being read as a formula.
  while (sh.getMaxColumns() < parts.length + 2) sh.insertColumnAfter(sh.getMaxColumns());
  sh.getRange(n + 1, 1, 1, parts.length + 2).setNumberFormat('@').setValues([[String(c.rev), new Date().toISOString()].concat(parts)]);
  for (var x = sh.getLastRow(); x > KEEP + 1; x--) sh.deleteRow(2);
  return { ok: true, rev: c.rev };
}

/* ---- public ---- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.a === 'content') { var c = content_(); return out_({ ok: true, content: c && c.rev > Number(p.rev || 0) ? c : null }); }
  return out_({ ok: true, service: 'volcano' });
}
function lead_(l) {
  if (l.website || Number(l.ms) < 1500) return { ok: true };            // bots
  var name = String(l.name || '').trim(), phone = String(l.phone || '').replace(/\D/g, '');
  if (name.length < 2 || phone.length < 9 || phone.length > 15) return { ok: false, error: 'invalid' };
  var cache = CacheService.getScriptCache(), k = 'p' + phone, n = Number(cache.get(k) || 0), all = Number(cache.get('all') || 0);
  if (n >= 5 || all >= 120) return { ok: false, error: 'busy' };
  cache.put(k, String(n + 1), 3600); cache.put('all', String(all + 1), 3600);
  var c = content_(), course = c && c.courses.filter(function (x) { return x.id === l.course; })[0];
  var o = { id: Utilities.getUuid(), created: new Date().toISOString(), status: 'new', name: name.slice(0, 80), phone: phone, course: String(l.course || '').slice(0, 60), price: course ? course.price : Number(l.price) || 0, paid: 0, group: '', level: String(l.level || '').slice(0, 60), days: String(l.days || '').slice(0, 200), times: String(l.times || '').slice(0, 200), note: String(l.note || '').slice(0, 500), memo: '', lang: l.lang === 'en' ? 'en' : 'ar', source: String(l.source || '').slice(0, 80) };
  add_('Leads', LEADS, o); event_('booking');
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'حجز جديد: ' + o.name, ['الاسم: ' + o.name, 'النوع: ' + o.course + ' (' + o.price + ' ج)', 'المستوى: ' + o.level, 'الأيام: ' + o.days, 'الوقت: ' + o.times, 'ملاحظة: ' + o.note, '', 'رد على واتساب: https://wa.me/' + phone].join('\n')); } catch (err) { }
  return { ok: true };
}
function event_(name) {
  if (['visit', 'whatsapp', 'booking'].indexOf(name) < 0) return { ok: false };
  var sh = tab_('Events', EVENTS), d = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), v = rows_('Events', EVENTS);
  for (var i = v.length - 1; i >= 0 && i > v.length - 6; i--) if (v[i].date === d && v[i].event === name) { sh.getRange(i + 2, 3).setValue(String(Number(v[i].count) + 1)); return { ok: true }; }
  add_('Events', EVENTS, { date: d, event: name, count: 1 }); return { ok: true };
}

function doPost(e) {
  var b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'json' }); }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out_({ ok: false, error: 'busy' });
  try { return out_(route_(b)); } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); } finally { lock.releaseLock(); }
}
function route_(b) {
  if (b.a === 'lead') return lead_(b.lead || {});
  if (b.a === 'event') return event_(b.name);
  if (b.a === 'login') return login_(b.pw);
  if (!authed_(b.token)) return { ok: false, error: 'auth' };
  switch (b.a) {
    case 'all': return { ok: true, leads: rows_('Leads', LEADS).reverse(), sessions: rows_('Sessions', SESSIONS), events: rows_('Events', EVENTS).slice(-120), content: content_() };
    case 'addLead': b.item.id = Utilities.getUuid(); b.item.created = new Date().toISOString(); add_('Leads', LEADS, b.item); return { ok: true, item: b.item };
    case 'patchLead': return patch_('Leads', LEADS, b.id, b.patch);
    case 'delLead': return del_('Leads', LEADS, b.id);
    case 'addSessions': (b.items || []).slice(0, 60).forEach(function (s) { s.id = Utilities.getUuid(); add_('Sessions', SESSIONS, s); }); return { ok: true, items: b.items };
    case 'patchSession': return patch_('Sessions', SESSIONS, b.id, b.patch);
    case 'delSession': return del_('Sessions', SESSIONS, b.id);
    case 'save': return saveContent_(b.content, b.base);
    case 'versions': return { ok: true, versions: rows_('Versions', ['rev', 'date']).reverse() };
    case 'version': var sh = tab_('Versions', VERSIONS), r = rowOf_(sh, b.rev); return r ? { ok: true, content: readRev_(sh, r) } : { ok: false, error: 'not_found' };
    case 'upload':
      var m = /^data:(image\/(?:webp|jpeg|png));base64,(.+)$/.exec(b.data || ''); if (!m || m[2].length > 6e6) return { ok: false, error: 'image' };
      var it = DriveApp.getFoldersByName('Volcano site images'), dir = it.hasNext() ? it.next() : DriveApp.createFolder('Volcano site images');
      var f = dir.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], String(b.name || 'image').slice(0, 60)));
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return { ok: true, url: 'https://lh3.googleusercontent.com/d/' + f.getId() + '=w1600' };
    case 'password': if (String(b.pw || '').length < 8) return { ok: false, error: 'short' }; setPw_(b.pw); props_().deleteProperty('SESS'); return login_(b.pw);
    case 'logout': var s = sessions_(); delete s[hash_(b.token)]; props_().setProperty('SESS', JSON.stringify(s)); return { ok: true };
  }
  return { ok: false, error: 'unknown' };
}
