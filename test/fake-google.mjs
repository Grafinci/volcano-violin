// Small stand-in for the Google services Code.gs uses, so the real file can be tested here.
import fs from 'node:fs'; import vm from 'node:vm'; import crypto from 'node:crypto';
export function load(mails = []) {
  const tabs = {}, props = {}, cache = {}, files = {};
  const mk = () => { const d = []; let max = 26; const sh = {
    d, getMaxRows: () => 1000, getMaxColumns: () => max, insertColumnAfter: () => { max++; }, setFrozenRows() { }, getLastRow: () => d.length,
    getLastColumn: () => Math.max(0, ...d.map(r => { let n = r.length; while (n && (r[n - 1] ?? '') === '') n--; return n; })), deleteRow: r => d.splice(r - 1, 1),
    getDataRange: () => sh.getRange(1, 1, d.length, Math.max(1, sh.getLastColumn())),
    getRange: (r, c, h = 1, w = 1) => { const o = { setNumberFormat: () => o, setFontWeight: () => o,
      getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (d[r - 1 + i] || [])[c - 1 + j] ?? '')), getValue: () => o.getValues()[0][0],
      setValue: v => o.setValues([[v]]), setValues: v => { if (c + w - 1 > max) throw Error('out of columns'); v.forEach((row, i) => row.forEach((x, j) => { if (String(x).startsWith('=')) throw Error('formula written'); if (String(x).length > 50000) throw Error('cell too long'); while (d.length < r + i) d.push([]); d[r - 1 + i][c - 1 + j] = x; })); return o; } }; return o; } }; return sh; };
  const ctx = { console, JSON, Date, Math, Number, String, Array, Object, RegExp, Error, Logger: { log() { } },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => tabs[n] = mk() }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { if (v.length > 9000) throw Error('prop too long'); props[k] = v; }, deleteProperty: k => delete props[k] }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => cache[k] = v, remove: k => delete cache[k] }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() { } }) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.test' }) },
    MailApp: { sendEmail: (to, s, b) => mails.push({ to, s, b }) }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    Utilities: { getUuid: () => crypto.randomUUID(), sleep() { }, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => crypto.createHash('sha256').update(s).digest(), base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: s => Buffer.from(s, 'base64'), newBlob: (b, t, n) => ({ b, t, n }),
      formatDate: (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return f === 'HH:mm' ? `${p.hour}:${p.minute}` : `${p.year}-${p.month}-${p.day}`; } },
    DriveApp: { Access: {}, Permission: {}, getRootFolder() { }, getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => ({ createFile: b => { const id = 'f' + Object.keys(files).length; files[id] = b; return { setSharing() { }, getId: () => id }; } }) } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../backend/Code.gs', import.meta.url), 'utf8'), ctx);
  return { ctx, tabs, props, cache, files, mails, post: b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).s), get: q => JSON.parse(ctx.doGet({ parameter: q }).s) };
}
