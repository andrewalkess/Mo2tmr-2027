/* ============================================================
   gs.js — ربط النظام بـ Google Sheets (بيشتغل جوه Google Apps Script)
   ============================================================ */

// ⚠️ غيّر كلمة السر دي قبل ما تشغّل setup — دي كلمة سر الأدمن الأولى
var ADMIN_USERNAME = 'andrew';
var ADMIN_PASSWORD = 'Andrew123';
var TIMEZONE = 'Africa/Cairo';

var SHEETS = {
  bookings: { name: 'الحجوزات', cols: BOOK_COLS,
    head: ['السيريال','تاريخ التسجيل','الاسم','الموبايل','الإبراشية','المنطقة','السن','النوع','المدفوع','الحالة','ملاحظات','سجّله','آخر تعديل','عدّله','سبب الإلغاء','المواصلات','السعر','المرتجع','وسيلة الدفع'] },
  users: { name: 'المستخدمين', cols: USER_COLS,
    head: ['اسم المستخدم','الاسم','الصلاحية','المنطقة','(مشفر) كلمة السر','salt','نشط','تاريخ الإضافة'] },
  log: { name: 'سجل العمليات', cols: LOG_COLS, head: ['الوقت','المستخدم','العملية','رقم','تفاصيل'] },
  settings: { name: 'الإعدادات', cols: ['key','value'], head: ['الإعداد','القيمة'] }
};

var CELL_MAPS = (function () {
  var region = { all: 'كل المناطق' }; REGIONS.forEach(function (r) { region[r.k] = r.n; });
  return { region: region, bus: BUS, pay: PAY, status: STATUS, role: ROLES, gender: { m: 'ذكر', f: 'أنثى' }, active: { 'true': 'نعم', 'false': 'لا' } };
})();

function toCell_(k, v) {
  var m = CELL_MAPS[k];
  if (m && m[String(v)] != null) return m[String(v)];
  return v == null ? '' : v;
}
function fromCell_(k, v) {
  if (v instanceof Date) v = Utilities.formatDate(v, TIMEZONE, 'yyyy-MM-dd HH:mm');
  if (k === 'region' && (v === 'القاهرة' || v === 'الجيزة')) return 'cairo'; // المنطقتين اتدمجوا
  var m = CELL_MAPS[k];
  if (m) for (var x in m) if (m[x] === v) return k === 'active' ? x === 'true' : x;
  if (k === 'active') return !(v === false || v === 'لا');
  return v;
}

function sheet_(t) {
  var c = SHEETS[t], ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(c.name);
  if (!s) {
    s = ss.insertSheet(c.name);
    s.getRange(1, 1, 1, c.head.length).setValues([c.head]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
    s.setFrozenRows(1); s.setRightToLeft(true);
    s.getRange(1, 1, 1, c.head.length).setFontWeight('bold');
    if (t === 'bookings') { s.getRange('A:A').setNumberFormat('@'); s.getRange('D:D').setNumberFormat('@'); s.getRange('B:B').setNumberFormat('@'); s.getRange('M:M').setNumberFormat('@'); }
    if (t === 'users') { s.getRange('E:F').setNumberFormat('@'); s.hideColumns(5, 2); }
    if (t === 'log') s.getRange('A:A').setNumberFormat('@');
  }
  if (s.getLastColumn() < c.head.length) {
    // عمود جديد اتضاف للنظام (زي المواصلات) — نضيف عنوانه للشيت القديم
    s.getRange(1, 1, 1, c.head.length).setValues([c.head]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  }
  return s;
}

var GS = {
  all: function (t) {
    var c = SHEETS[t], s = sheet_(t), n = s.getLastRow();
    if (n < 2) return [];
    return s.getRange(2, 1, n - 1, c.cols.length).getValues()
      .filter(function (r) { return String(r[0]) !== ''; })
      .map(function (r) { var o = {}; c.cols.forEach(function (k, i) { o[k] = fromCell_(k, r[i]); }); return o; });
  },
  insert: function (t, obj) {
    var c = SHEETS[t];
    sheet_(t).appendRow(c.cols.map(function (k) { return toCell_(k, obj[k]); }));
  },
  rowOf_: function (t, key, val) {
    var c = SHEETS[t], s = sheet_(t), n = s.getLastRow(), col = c.cols.indexOf(key) + 1;
    if (n < 2) return -1;
    var vals = s.getRange(2, col, n - 1, 1).getValues();
    for (var i = 0; i < vals.length; i++) if (String(vals[i][0]).toLowerCase() === String(val).toLowerCase()) return i + 2;
    return -1;
  },
  update: function (t, key, val, obj) {
    var c = SHEETS[t], row = GS.rowOf_(t, key, val);
    if (row < 0) throw { msg: 'السجل مش موجود في الشيت' };
    sheet_(t).getRange(row, 1, 1, c.cols.length).setValues([c.cols.map(function (k) { return toCell_(k, obj[k]); })]);
  },
  remove: function (t, key, val) {
    var row = GS.rowOf_(t, key, val);
    if (row > 0) sheet_(t).deleteRow(row);
  },
  getSettings: function () {
    var o = {}; GS.all('settings').forEach(function (r) { o[r.key] = r.value; });
    return o;
  },
  setSettings: function (s) {
    var sh = sheet_('settings'), n = sh.getLastRow();
    if (n > 1) sh.getRange(2, 1, n - 1, 2).clearContent();
    var rows = [['title', s.title], ['subtitle', s.subtitle], ['open', String(s.open)], ['fee', s.fee], ['feeBus', s.feeBus], ['feeSelf', s.feeSelf], ['serialStart', s.serialStart], ['caps', JSON.stringify(s.caps)], ['dioceses', JSON.stringify(s.dioceses)]];
    sh.getRange(2, 1, rows.length, 2).setValues(rows);
  },
  tokenGet: function (t) { return CacheService.getScriptCache().get('t_' + t); },
  tokenPut: function (t, u) { CacheService.getScriptCache().put('t_' + t, u, 21600); },
  tokenRemove: function (t) { if (t) CacheService.getScriptCache().remove('t_' + t); },
  hash: function (s) {
    return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
      .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  },
  uuid: function () { return Utilities.getUuid().replace(/-/g, ''); },
  now: function () { return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm'); },
  lock: function (fn) {
    var l = LockService.getScriptLock();
    if (!l.tryLock(25000)) throw { msg: 'السيرفر مشغول، جرب تاني بعد ثواني' };
    try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
  }
};

/* ---------- نقاط الدخول ---------- */
function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) {}
  return json_(Core(GS).handle(req));
}
function doGet() { return json_(Core(GS).handle({ action: 'info' })); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* شغّل الدالة دي مرة واحدة بس من محرر Apps Script */
function setup() {
  Object.keys(SHEETS).forEach(sheet_);
  if (!GS.getSettings().title) GS.setSettings(DEFAULT_SETTINGS);
  var created = Core(GS).ensureAdmin(ADMIN_USERNAME, ADMIN_PASSWORD);
  var def = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Sheet1') || SpreadsheetApp.getActiveSpreadsheet().getSheetByName('ورقة1');
  if (def && SpreadsheetApp.getActiveSpreadsheet().getSheets().length > 1 && def.getLastRow() === 0) SpreadsheetApp.getActiveSpreadsheet().deleteSheet(def);
  Logger.log(created ? 'تم ✓ — اتعمل حساب الأدمن: ' + ADMIN_USERNAME : 'تم ✓ — الشيتات جاهزة (الأدمن موجود قبل كده)');
}
