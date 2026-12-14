/* ============================================================
   gs.js — ربط النظام بـ Google Sheets (بيشتغل جوه Google Apps Script)
   ============================================================ */

// بيانات الأدمن الأولى — بتتستخدم مرة واحدة بس لما الحساب يتعمل
var ADMIN_USERNAME = 'andrew';
var ADMIN_PASSWORD = 'Andrew123';
var ADMIN_NAME = 'Andrew';
var TIMEZONE = 'Africa/Cairo';

// التابات اللي في الشيت (+ تاب لكل خادم بيتعمل لوحده)
var SHEETS = {
  bookings: { name: 'Confirmed', old: 'الحجوزات', cols: BOOK_COLS,
    head: ['السيريال','تاريخ التسجيل','الاسم','الموبايل','المنطقة','الإبراشية','المواصلات','وسيلة الدفع','السعر','المدفوع','الحالة','سجّله','المرتجع','سبب الإلغاء','آخر تعديل','عدّله','الحضور (ركب/دخل)','سجّل الحضور'],
    text: ['A:A', 'B:B', 'D:D', 'O:O', 'Q:Q'] },
  users: { name: 'Users', old: 'المستخدمين', cols: USER_COLS,
    head: ['اسم المستخدم','الاسم','الصلاحية','المنطقة','(مشفر) كلمة السر','salt','نشط','تاريخ الإضافة','تسجيل الحضور'],
    text: ['E:F', 'H:H'] },
  log: { name: 'Log', old: 'سجل العمليات', cols: LOG_COLS, head: ['الوقت','المستخدم','العملية','رقم','تفاصيل'], text: ['A:A', 'D:D'] }
};
var OLD_BOOK_HEAD_MARK = 'السن'; // لو العمود ده موجود يبقى التاب بالترتيب القديم

var CELL_MAPS = (function () {
  var region = { all: 'كل المناطق' }; REGIONS.forEach(function (r) { region[r.k] = r.n; });
  return { region: region, bus: BUS, pay: PAY, status: STATUS, role: ROLES, active: { 'true': 'نعم', 'false': 'لا' }, checkin: { 'true': 'نعم', 'false': 'لا' } };
})();

function toCell_(k, v) {
  var m = CELL_MAPS[k];
  if (m && m[String(v)] != null) return m[String(v)];
  return v == null ? '' : v;
}
function fromCell_(k, v) {
  if (v instanceof Date) v = Utilities.formatDate(v, TIMEZONE, 'yyyy-MM-dd HH:mm');
  if (k === 'region' && (v === 'القاهرة' || v === 'الجيزة')) return 'cairo'; // المنطقتين اتدمجوا
  if (k === 'checkin') return v === true || v === 'نعم' || v === 'true';
  var m = CELL_MAPS[k];
  if (m) for (var x in m) if (m[x] === v) return k === 'active' ? x === 'true' : x;
  if (k === 'active') return !(v === false || v === 'لا');
  return v;
}

function styleHead_(s, c) {
  s.getRange(1, 1, 1, c.head.length).setValues([c.head]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  s.setFrozenRows(1); s.setRightToLeft(true);
  (c.text || []).forEach(function (a) { s.getRange(a).setNumberFormat('@'); });
}

function sheet_(t) {
  var c = SHEETS[t], ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(c.name);
  if (s) return s;
  var old = c.old && ss.getSheetByName(c.old);
  if (old) {
    // نقل التاب القديم بالاسم الجديد (والحجوزات بالترتيب الجديد من غير السن والنوع والملاحظات)
    if (t === 'bookings') migrateBookings_(old);
    old.setName(c.name); styleHead_(old, c);
    if (t === 'users') { try { old.hideColumns(5, 2); } catch (e) {} }
    return old;
  }
  s = ss.insertSheet(c.name); styleHead_(s, c);
  if (t === 'users') s.hideColumns(5, 2);
  return s;
}

function migrateBookings_(s) {
  var n = s.getLastRow(), w = Math.max(s.getLastColumn(), OLD_BOOK_COLS.length);
  var head = s.getRange(1, 1, 1, w).getValues()[0];
  if (head.indexOf(OLD_BOOK_HEAD_MARK) < 0) return; // مش الترتيب القديم
  var rows = n < 2 ? [] : s.getRange(2, 1, n - 1, OLD_BOOK_COLS.length).getValues()
    .filter(function (r) { return String(r[0]) !== ''; })
    .map(function (r) { var o = {}; OLD_BOOK_COLS.forEach(function (k, i) { o[k] = fromCell_(k, r[i]); }); return o; });
  s.clear();
  styleHead_(s, SHEETS.bookings);
  if (rows.length) s.getRange(2, 1, rows.length, BOOK_COLS.length).setValues(rows.map(function (o) {
    return BOOK_COLS.map(function (k) { return toCell_(k, o[k]); });
  }));
}

/* تاب لكل خادم وأدمن: بيعرض الناس اللي سجلهم من Confirmed لوحده (معادلة QUERY) */
function servantTab_(u) {
  if (!u || (u.role !== 'servant' && u.role !== 'admin')) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), key = "L = '" + String(u.username).replace(/'/g, '') + "'";
  var name = ((u.role === 'admin' ? 'أدمن - ' : 'خادم - ') + (u.name || u.username)).replace(/[\[\]\*\?\/\\:']/g, ' ').slice(0, 90), found = null;
  ss.getSheets().forEach(function (sh) { var f = sh.getRange(1, 1).getFormula(); if (f && f.indexOf(key) >= 0) found = sh; });
  if (!found) {
    try { found = ss.insertSheet(name); } catch (e) { found = ss.insertSheet(name + ' (' + u.username + ')'); }
    found.setRightToLeft(true); found.setFrozenRows(1);
  } else if (found.getName() !== name) {
    try { found.setName(name); } catch (e) {}
  }
  found.getRange(1, 1).setFormula('=QUERY(Confirmed!A:R,"select * where ' + key + '",1)');
  found.getRange(1, 1, 1, BOOK_COLS.length).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
}

/* تاب Money: فلوس كل خادم (بنك / أورنج كاش / الإجمالي) + المرتجعات لوحدها (مش بتتخصم — بترجع بعدين)
   + تفاصيل فلوس كل شاب. كله معادلات بتقرا من Confirmed، فبيتحدث لوحده. بيتبني تاني لما خادم يتضاف أو يتعدل. */
var MONEY_TAB = 'Money';
function moneyTab_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(MONEY_TAB);
  if (!sh) { sh = ss.insertSheet(MONEY_TAB); }
  sh.clear(); sh.setRightToLeft(true); sh.setFrozenRows(2);
  try { sh.showColumns(1, Math.max(1, sh.getMaxColumns())); } catch (e) {}
  var C = 'Confirmed!', L = C + '$L:$L', K = C + '$K:$K', H = C + '$H:$H', J = C + '$J:$J', M = C + '$M:$M';
  var bank = toCell_('pay', 'bank'), orange = toCell_('pay', 'orange'), canc = toCell_('status', 'cancelled');
  var head = ['اسم المستخدم', 'الخادم', 'المنطقة', 'الحجوزات', 'الملغي', 'بنك', 'أورنج كاش', 'الإجمالي', 'المرتجعات'];
  sh.getRange(1, 1).setValue('فلوس كل خادم').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  var users = GS.all('users').filter(function (u) { return u.role === 'servant' || u.role === 'admin'; });
  users.forEach(function (u, i) {
    var r = i + 3, a = '$A' + r;
    sh.getRange(r, 1, 1, 3).setValues([[u.username, u.name || u.username, toCell_('region', u.region || 'all')]]);
    sh.getRange(r, 4, 1, 6).setFormulas([[
      '=COUNTIFS(' + L + ',' + a + ',' + K + ',"<>' + canc + '")',
      '=COUNTIFS(' + L + ',' + a + ',' + K + ',"' + canc + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ',' + H + ',"' + bank + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ',' + H + ',"' + orange + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ')',
      '=SUMIFS(' + M + ',' + L + ',' + a + ')'
    ]]);
  });
  var last = users.length + 2, t = last + 1;
  sh.getRange(t, 1, 1, 3).setValues([['', 'الإجمالي', '']]);
  if (users.length) sh.getRange(t, 4, 1, 6).setFormulas([['D', 'E', 'F', 'G', 'H', 'I'].map(function (c) { return '=SUM(' + c + '3:' + c + last + ')'; })]);
  sh.getRange(t, 1, 1, head.length).setFontWeight('bold').setBackground('#eef0f3');
  sh.getRange(3, 4, t, 6).setNumberFormat('#,##0');
  sh.getRange(3, 9, t, 1).setFontColor('#b81812');
  sh.hideColumns(1);
  // تفاصيل فلوس كل شاب (على الجنب)
  var D = 12; // العمود L
  sh.getRange(1, D).setValue('تفاصيل فلوس كل شاب').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, D).setFormula('=QUERY(Confirmed!A:P,"select A, C, L, F, H, J, M, K where A is not null label A \'السيريال\', C \'الاسم\', L \'الخادم\', F \'الإبراشية\', H \'وسيلة الدفع\', J \'المدفوع\', M \'المرتجع\', K \'الحالة\'",1)');
  sh.getRange(2, D, 1, 8).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
}

var PROPS_KEY = 'settings';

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
  // الإعدادات بقت محفوظة جوه السكريبت نفسه (Script Properties) مش في تاب
  getSettings: function () {
    var p = PropertiesService.getScriptProperties(), raw = p.getProperty(PROPS_KEY);
    if (raw) { try { return JSON.parse(raw); } catch (e) {} }
    var ss = SpreadsheetApp.getActiveSpreadsheet(), old = ss.getSheetByName('الإعدادات'), o = {};
    if (old) {
      if (old.getLastRow() > 1) old.getRange(2, 1, old.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0]) o[r[0]] = r[1]; });
      ['caps', 'dioceses'].forEach(function (k) { if (typeof o[k] === 'string') { try { o[k] = JSON.parse(o[k]); } catch (e) {} } });
      p.setProperty(PROPS_KEY, JSON.stringify(o));
      try { ss.deleteSheet(old); } catch (e) {}
    }
    return o;
  },
  setSettings: function (s) { PropertiesService.getScriptProperties().setProperty(PROPS_KEY, JSON.stringify(s)); },
  userChanged: function (u) { try { servantTab_(u); } catch (e) {} try { moneyTab_(); } catch (e) {} },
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

/* شغّلها من محرر Apps Script: أول مرة، وبعد أي تحديث بيغيّر شكل الشيت (آمنة تتشغل أكتر من مرة) */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (t) { var sh = sheet_(t); styleHead_(sh, SHEETS[t]); if (t === 'users') { try { sh.hideColumns(5, 2); } catch (e) {} } });
  var s = GS.getSettings();
  if (!s || !s.title) GS.setSettings(DEFAULT_SETTINGS);
  var created = Core(GS).ensureAdmin(ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_NAME);
  // اسم الأدمن الظاهر
  GS.all('users').forEach(function (u) {
    if (String(u.username).toLowerCase() === ADMIN_USERNAME.toLowerCase() && u.name !== ADMIN_NAME) { u.name = ADMIN_NAME; GS.update('users', 'username', u.username, u); }
  });
  GS.all('users').forEach(function (u) { servantTab_(u); });
  moneyTab_();
  ['Sheet1', 'ورقة1', 'الورقة1'].forEach(function (n) {
    var def = ss.getSheetByName(n);
    if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  });
  ss.setActiveSheet(ss.getSheetByName('Confirmed')); ss.moveActiveSheet(1);
  Logger.log(created ? 'تم ✓ — اتعمل حساب الأدمن: ' + ADMIN_USERNAME : 'تم ✓ — الشيت جاهز');
}
