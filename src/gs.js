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
    head: ['السيريال','تاريخ التسجيل','الاسم','الموبايل','المنطقة','الإبراشية','المواصلات','وسيلة الدفع','السعر','المدفوع','الحالة','سجّله','المرتجع','سبب الإلغاء','آخر تعديل','عدّله','النوع'],
    text: ['A:A', 'B:B', 'D:D', 'O:O'] },
  users: { name: 'Users', old: 'المستخدمين', cols: USER_COLS,
    head: ['اسم المستخدم','الاسم','الصلاحية','المنطقة','(مشفر) كلمة السر','salt','نشط','تاريخ الإضافة','تسجيل الحضور','الإبراشيات','لينك تسجيل الشباب','كود اللينك'],
    text: ['E:F', 'H:H'] },
  log: { name: 'Log', old: 'سجل العمليات', cols: LOG_COLS, head: ['الوقت','المستخدم','العملية','رقم','تفاصيل'], text: ['A:A', 'D:D'] },
  requests: { name: 'Requests', cols: REQ_COLS, head: ['رقم الطلب','وقت الطلب','الخادم','الاسم','الموبايل','الإبراشية','المنطقة','المواصلات','وسيلة الدفع','الحالة','السيريال','وقت التأكيد/الرفض','بواسطة','سبب الرفض','صورة الإيصال','صورة البطاقة','النوع'], text: ['A:A', 'B:B', 'E:E', 'K:L'] },
  housing: { name: 'Housing', cols: HOUSING_COLS, head: ['السيريال','الاسم','الإبراشية','المبنى','الأوضة','وقت التسكين','سكّنه'], text: ['A:A', 'E:F'] },
  online: { name: 'Online', cols: ONLINE_COLS, head: ['كود الحجز (الفورم)','السيريال','وقت التأكيد','أكّده','المدفوع','وسيلة الدفع','الاسم','الموبايل'], text: ['A:A', 'B:B', 'C:C', 'H:H'] }
};
var OLD_BOOK_HEAD_MARK = 'السن'; // لو العمود ده موجود يبقى التاب بالترتيب القديم

var CELL_MAPS = (function () {
  var region = { all: 'كل المناطق' }; REGIONS.forEach(function (r) { region[r.k] = r.n; });
  return { region: region, bus: BUS, pay: PAY, status: STATUS, role: ROLES, active: { 'true': 'نعم', 'false': 'لا' }, checkin: { 'true': 'نعم', 'false': 'لا' }, selfLink: { 'true': 'نعم', 'false': 'لا' }, gender: GENDER };
})();

function toCell_(k, v, t) {
  if (k === 'phone' && v) return "'" + String(v); // نص عشان الصفر اللي في الأول مايضيعش
  if (Array.isArray(v)) return v.join(' | ');
  if (t === 'housing' && k === 'building') return HOUSE_NAMES_[v] || v;
  if (k === 'status' && t === 'requests') return REQ_STATUS[v] || v;
  var m = CELL_MAPS[k];
  if (m && m[String(v)] != null) return m[String(v)];
  return v == null ? '' : v;
}
var HOUSE_NAMES_ = {};
function fromCell_(k, v, t) {
  if (t === 'housing' && k === 'building') { for (var hb in HOUSE_NAMES_) if (HOUSE_NAMES_[hb] === v) return hb; return v; }
  if (v instanceof Date) v = Utilities.formatDate(v, TIMEZONE, 'yyyy-MM-dd HH:mm');
  if (k === 'region' && (v === 'القاهرة' || v === 'الجيزة')) return 'cairo'; // المنطقتين اتدمجوا
  if (k === 'checkin' || k === 'selfLink') return v === true || v === 'نعم' || v === 'true';
  if (k === 'status' && t === 'requests') { for (var q in REQ_STATUS) if (REQ_STATUS[q] === v) return q; return v; }
  var m = CELL_MAPS[k];
  if (m) for (var x in m) if (m[x] === v) return k === 'active' ? x === 'true' : x;
  if (k === 'active') return !(v === false || v === 'لا');
  return v;
}

// فولدر صور الإيصالات والبطاقات على Google Drive (بيتعمل لوحده مرة واحدة، وخاص بيك بس)
function driveRoot_(create) {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('driveFolder');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  if (create === false) return null;
  var t = (GS.getSettings() || {}).title || 'المؤتمر';
  var nf = DriveApp.createFolder('إيصالات وبطاقات — ' + t); p.setProperty('driveFolder', nf.getId());
  return nf;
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
function SHEET_NAMES_RESERVED_() { return Object.keys(SHEETS).map(function (k) { return SHEETS[k].name; }).concat(['Money', 'Bus', 'House']); }
function findTab_(username) {
  var key = "where L = '" + String(username).replace(/'/g, '') + "'", found = null; // أول شرط في المعادلة بس
  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (sh) { var f = sh.getRange(1, 1).getFormula(); if (f && f.indexOf(key) >= 0) found = sh; });
  return found;
}
function servantTab_(u) {
  if (!u) return;
  if (u.role !== 'servant' && u.role !== 'admin') { // مشاهدة فقط → مالوش تاب
    var t = findTab_(u.username); if (t) { try { SpreadsheetApp.getActiveSpreadsheet().deleteSheet(t); } catch (e) {} }
    return;
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet(), key = "L = '" + String(u.username).replace(/'/g, '') + "'";
  var name = (u.name || u.username).replace(/[\[\]\*\?\/\\:']/g, ' ').slice(0, 90), found = null;
  if (SHEET_NAMES_RESERVED_().indexOf(name) >= 0) name += ' (' + u.username + ')'; // ماينفعش ياخد اسم تاب أساسي
  found = findTab_(u.username);
  if (!found) {
    try { found = ss.insertSheet(name); } catch (e) { found = ss.insertSheet(name + ' (' + u.username + ')'); }
    found.setRightToLeft(true); found.setFrozenRows(1);
  } else if (found.getName() !== name) {
    try { found.setName(name); } catch (e) {}
  }
  var cond = key + (String(u.username).toLowerCase() === ONLINE_OWNER ? " or L = '" + OLD_ONLINE_USER + "'" : '');
  found.getRange(1, 1).setFormula('=QUERY(Confirmed!A:S,"select * where ' + cond + '",1)');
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

/* ============================================================
   تابات الحضور: Bus (جدول لكل باص) و House (دخول البيت)
   تكتب السيريال في عمود «السيريال» → الاسم والإبراشية والتليفون بيظهروا لوحدهم.
   التطبيق بيكتب ويقرا من نفس التابات، فتقدر تشتغل من الشيت لو التطبيق وقف.
   ============================================================ */
var BUS_TAB = 'Bus', HOUSE_TAB = 'House', HOUSE_ROWS = 600, LAYOUT_KEY = 'attLayout';
var ATT_HEAD = ['#', 'السيريال', 'الاسم', 'الإبراشية', 'الموبايل', 'المنطقة', 'تنبيه', 'الوقت', 'سجّله'];

function attLayout_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(LAYOUT_KEY) || 'null'); } catch (e) { return null; } }
function busStart_(L, k) { return 1 + (k - 1) * (L.cap + 3); }     // صف عنوان الباص k
function busData_(L, k) { return busStart_(L, k) + 2; }            // أول صف بيانات

function lk_(key, col, nf) {
  return 'IFERROR(VLOOKUP(' + key + '&"",Confirmed!$A:$K,' + col + ',0),IFERROR(VLOOKUP(VALUE(' + key + '),Confirmed!$A:$K,' + col + ',0),' + nf + '))';
}
function attFormulas_(r, kind) {
  var k = '$B' + r, canc = toCell_('status', 'cancelled'), self = toCell_('bus', 'self'), bus = toCell_('bus', 'bus');
  var warn = kind === 'bus'
    ? 'IF(COUNTIF($B:$B,' + k + ')>1,"⚠️ متكرر",IF(COUNTIF(' + HOUSE_TAB + '!$B:$B,' + k + ')>0,"⚠️ متسجل في البيت",IF(' + lk_(k, 11, '""') + '="' + canc + '","⚠️ ملغي",IF(' + lk_(k, 7, '""') + '="' + self + '","⚠️ حاجز من غير باص","✓"))))'
    : 'IF(COUNTIF($B:$B,' + k + ')>1,"⚠️ متكرر",IF(COUNTIF(' + BUS_TAB + '!$B:$B,' + k + ')>0,"⚠️ راكب باص",IF(' + lk_(k, 11, '""') + '="' + canc + '","⚠️ ملغي",IF(' + lk_(k, 7, '""') + '="' + bus + '","⚠️ حاجز باص","✓"))))';
  var w = function (f) { return '=IF(' + k + '="","",' + f + ')'; };
  return [w(lk_(k, 3, '"❌ سيريال مش موجود"')), w(lk_(k, 6, '""')), w(lk_(k, 4, '""')), w(lk_(k, 5, '""')), w(warn)];
}
function readAtt_(L) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), out = { buses: {}, house: [] }, bt = ss.getSheetByName(BUS_TAB), ht = ss.getSheetByName(HOUSE_TAB);
  var pick = function (rows) { return rows.filter(function (r) { return String(r[0]).trim() !== ''; }).map(function (r) { return { id: String(r[0]).trim(), at: fromCell_('at', r[6]), by: String(r[7] || '') }; }); };
  if (L && bt) for (var k = 1; k <= L.count; k++) out.buses[k] = pick(bt.getRange(busData_(L, k), 2, L.cap, 8).getValues());
  if (L && ht) out.house = pick(ht.getRange(2, 2, L.houseRows, 8).getValues());
  return out;
}

/* بيبني التابين (أو يعيد بناءهم لو عدد الباصات/السعة اتغير) من غير ما يضيّع اللي متسجل */
function attTabs_(s) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), old = attLayout_();
  var L = { count: s.busCount || 8, cap: s.busCap || 50, houseRows: HOUSE_ROWS };
  var same = old && old.count === L.count && old.cap === L.cap && ss.getSheetByName(BUS_TAB) && ss.getSheetByName(HOUSE_TAB);
  if (same) return;
  var prev = old ? readAtt_(old) : { buses: {}, house: [] };
  // ---- Bus ----
  var bt = ss.getSheetByName(BUS_TAB) || ss.insertSheet(BUS_TAB);
  bt.clear(); bt.setRightToLeft(true);
  bt.getRange('B:B').setNumberFormat('@'); bt.getRange('H:H').setNumberFormat('@');
  [40, 80, 200, 170, 120, 110, 160, 110, 100].forEach(function (w, i) { try { bt.setColumnWidth(i + 1, w); } catch (e) {} });
  for (var k = 1; k <= L.count; k++) {
    var t = busStart_(L, k), d = busData_(L, k);
    bt.getRange(t, 1, 1, 3).setValues([['🚌 باص ' + k, '', '']]).setFontWeight('bold').setFontSize(13);
    bt.getRange(t + 1, 1, 1, ATT_HEAD.length).setValues([ATT_HEAD]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
    var nums = [], fs = [];
    for (var i = 0; i < L.cap; i++) { nums.push([i + 1]); fs.push(attFormulas_(d + i, 'bus')); }
    bt.getRange(d, 1, L.cap, 1).setValues(nums);
    bt.getRange(d, 3, L.cap, 5).setFormulas(fs);
  }
  // ملخص على الجنب
  bt.getRange(1, 11, 1, 4).setValues([['الباص', 'راكب', 'السعة', 'فاضل']]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  for (var k2 = 1; k2 <= L.count; k2++) {
    var d2 = busData_(L, k2);
    bt.getRange(k2 + 1, 11, 1, 1).setValues([['باص ' + k2]]);
    bt.getRange(k2 + 1, 12, 1, 3).setFormulas([['=COUNTA(B' + d2 + ':B' + (d2 + L.cap - 1) + ')', '=' + L.cap, '=M' + (k2 + 1) + '-L' + (k2 + 1)]]);
  }
  var tr = L.count + 2;
  bt.getRange(tr, 11, 1, 1).setValues([['الإجمالي']]);
  bt.getRange(tr, 12, 1, 3).setFormulas([['=SUM(L2:L' + (tr - 1) + ')', '=SUM(M2:M' + (tr - 1) + ')', '=SUM(N2:N' + (tr - 1) + ')']]);
  bt.getRange(tr, 11, 1, 4).setFontWeight('bold');
  bt.setFrozenRows(0);
  // ---- House ----
  var ht = ss.getSheetByName(HOUSE_TAB) || ss.insertSheet(HOUSE_TAB);
  ht.clear(); ht.setRightToLeft(true); ht.setFrozenRows(1);
  ht.getRange('B:B').setNumberFormat('@'); ht.getRange('H:H').setNumberFormat('@');
  [40, 80, 200, 170, 120, 110, 160, 110, 100].forEach(function (w, i) { try { ht.setColumnWidth(i + 1, w); } catch (e) {} });
  ht.getRange(1, 1, 1, ATT_HEAD.length).setValues([ATT_HEAD]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  var hn = [], hf = [];
  for (var j = 0; j < L.houseRows; j++) { hn.push([j + 1]); hf.push(attFormulas_(j + 2, 'house')); }
  ht.getRange(2, 1, L.houseRows, 1).setValues(hn);
  ht.getRange(2, 3, L.houseRows, 5).setFormulas(hf);
  ht.getRange(1, 11, 2, 2).setValues([['دخلوا البيت', ''], ['', '']]);
  ht.getRange(1, 12, 1, 1).setFormulas([['=COUNTA(B2:B' + (L.houseRows + 1) + ')']]);
  ht.getRange(1, 11, 1, 2).setFontWeight('bold');
  PropertiesService.getScriptProperties().setProperty(LAYOUT_KEY, JSON.stringify(L));
  // نرجّع اللي كان متسجل
  var overflow = [];
  for (var b in prev.buses) (prev.buses[b] || []).forEach(function (e) { if (!attPut_(L, 'bus', Number(b), e)) overflow.push(e); });
  overflow.forEach(function (e) { for (var x = 1; x <= L.count; x++) if (attPut_(L, 'bus', x, e)) return; });
  prev.house.forEach(function (e) { attPut_(L, 'house', 0, e); });
}

function attPut_(L, kind, no, e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(kind === 'bus' ? BUS_TAB : HOUSE_TAB);
  if (kind === 'bus' && (no < 1 || no > L.count)) return false;
  var start = kind === 'bus' ? busData_(L, no) : 2, n = kind === 'bus' ? L.cap : L.houseRows;
  var col = sh.getRange(start, 2, n, 1).getValues();
  for (var i = 0; i < n; i++) if (String(col[i][0]).trim() === '') {
    sh.getRange(start + i, 2).setValue(String(e.id));
    sh.getRange(start + i, 8, 1, 2).setValues([[e.at || '', e.by || '']]);
    return true;
  }
  return false;
}

/* ============================================================
   ربط فورم «طاليتشو»: بنقرا تاب «التسجيلات» من شيت الفورم (بالرابط اللي في الإعدادات)
   ولما الأدمن يأكد، بنكتب في نفس الشيت: الحالة = مؤكد، دفع؟ = ✓، المبلغ المدفوع، وملاحظة بالسيريال.
   ============================================================ */
var FORM_SHEET = 'التسجيلات';
var FORM_MAP = { code: 'كود الحجز', ts: 'وقت التسجيل', name: 'الاسم', phone: 'الموبايل', nid: 'الرقم القومي', gender: 'النوع',
  birth: 'تاريخ الميلاد', age: 'السن', gov: 'محافظة البطاقة', university: 'الجامعة', faculty: 'الكلية', church: 'الكنيسة',
  father: 'أب الاعتراف', fatherPhone: 'تليفون أب الاعتراف', facebook: 'فيسبوك', idCard: 'البطاقة', uniCard: 'الكارنيه',
  transport: 'المواصلات', fee: 'المبلغ المطلوب', status: 'الحالة', reason: 'السبب / ملاحظات النظام', contacted: 'اتواصلنا؟',
  paidFlag: 'دفع؟', paidAmount: 'المبلغ المدفوع', notes: 'ملاحظات اللجنة', diocese: 'الإبراشية' };
var FORM_LINKS = { facebook: 1, idCard: 1, uniCard: 1 };

function formSheet_(url) {
  var u = String(url || '').trim(); if (!u) return null;
  var m = u.match(/\/d\/([a-zA-Z0-9_-]{20,})/) || u.match(/^([a-zA-Z0-9_-]{25,})$/);
  if (!m) throw { msg: 'رابط شيت الفورم مش مظبوط — انسخه من شريط العنوان وهو مفتوح' };
  var sh;
  try { sh = SpreadsheetApp.openById(m[1]).getSheetByName(FORM_SHEET); } catch (e) { throw { msg: 'مش قادر أفتح شيت الفورم — اتأكد إن الرابط صح وإنه بتاع نفس الحساب' }; }
  if (!sh) throw { msg: 'مش لاقي تاب «' + FORM_SHEET + '» في شيت الفورم' };
  return sh;
}
function formHead_(sh) {
  var w = sh.getLastColumn(), head = sh.getRange(1, 1, 1, w).getValues()[0].map(function (h) { return String(h).trim(); }), idx = {};
  for (var k in FORM_MAP) idx[k] = head.indexOf(FORM_MAP[k]);
  return { w: w, idx: idx };
}
function linkOf_(formula, value) {
  var m = String(formula || '').match(/HYPERLINK\(\s*"([^"]+)"/i);
  if (m) return m[1];
  var v = String(value || '').trim();
  return /^https?:\/\//i.test(v) ? v : '';
}
function formRows_(url) {
  var sh = formSheet_(url); if (!sh) return null;
  var n = sh.getLastRow(); if (n < 2) return [];
  var H = formHead_(sh), rng = sh.getRange(2, 1, n - 1, H.w), vals = rng.getValues(), fx = rng.getFormulas();
  if (H.idx.code < 0) throw { msg: 'شيت الفورم مافيهوش عمود «كود الحجز»' };
  return vals.map(function (r, i) {
    var o = { row: i + 2 };
    for (var k in FORM_MAP) {
      var j = H.idx[k]; if (j < 0) { o[k] = ''; continue; }
      var v = r[j];
      if (FORM_LINKS[k]) v = linkOf_(fx[i][j], v);
      else if (v instanceof Date) v = Utilities.formatDate(v, TIMEZONE, k === 'birth' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
      o[k] = (v === true || v === false) ? v : String(v == null ? '' : v).trim();
    }
    return o;
  }).filter(function (o) { return o.code; });
}
function formUpdate_(url, code, upd) {
  var sh = formSheet_(url); if (!sh) return;
  var H = formHead_(sh), n = sh.getLastRow(); if (n < 2) return;
  var codes = sh.getRange(2, H.idx.code + 1, n - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) if (String(codes[i][0]).trim() === String(code)) {
    var row = i + 2, set = function (k, v) { if (H.idx[k] >= 0) sh.getRange(row, H.idx[k] + 1).setValue(v); };
    if (upd.status) {
      // لو قايمة الحالات في شيت الفورم قديمة ومافيهاش الحالة دي، نضيفها للقايمة (عشان مايرفضش الكتابة)
      var sc = sh.getRange(row, H.idx.status + 1), rule = sc.getDataValidation();
      if (rule && rule.getCriteriaType() === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
        var vals = rule.getCriteriaValues()[0] || [];
        if (vals.indexOf(upd.status) < 0) {
          var nr = rule.copy().requireValueInList(vals.concat([upd.status]), true).build();
          sh.getRange(2, H.idx.status + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(nr);
        }
      }
      set('status', upd.status);
    }
    if (upd.paid) set('paidFlag', true);
    if (upd.unpaid) { set('paidFlag', false); set('paidAmount', ''); }
    if (upd.contacted) set('contacted', true);
    if (upd.transport) set('transport', upd.transport);
    if (upd.fee !== undefined) set('fee', upd.fee);
    if (upd.amount !== undefined) set('paidAmount', upd.amount);
    if (upd.note && H.idx.notes >= 0) {
      var cell = sh.getRange(row, H.idx.notes + 1), old = String(cell.getValue() || '');
      cell.setValue(old ? old + ' | ' + upd.note : upd.note);
    }
    return;
  }
}

/* تصليحات بتتعمل مع setup: أرقام الموبايل اللي اتحولت لأرقام + الحجوزات القديمة باسم 'online' تتنقل للأدمن المسؤول */
function fixData_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), c = ss.getSheetByName('Confirmed');
  if (c && c.getLastRow() > 1) {
    var n = c.getLastRow() - 1, pc = BOOK_COLS.indexOf('phone') + 1, sc = BOOK_COLS.indexOf('servant') + 1;
    var ph = c.getRange(2, pc, n, 1).getValues(), sv = c.getRange(2, sc, n, 1).getValues(), ch = false, ch2 = false;
    ph = ph.map(function (r) { var p = coreNormPhone(r[0]); if (p && String(r[0]) !== p) ch = true; return [p ? "'" + p : r[0]]; });
    sv = sv.map(function (r) { if (r[0] === OLD_ONLINE_USER) { ch2 = true; return [ONLINE_OWNER]; } return r; });
    if (ch) c.getRange(2, pc, n, 1).setValues(ph);
    if (ch2) c.getRange(2, sc, n, 1).setValues(sv);
  }
  var o = ss.getSheetByName('Online');
  if (o && o.getLastRow() > 1) { var on = o.getLastRow() - 1, opc = ONLINE_COLS.indexOf('phone') + 1; o.getRange(2, opc, on, 1).setValues(o.getRange(2, opc, on, 1).getValues().map(function (r) { var p = coreNormPhone(r[0]); return [p ? "'" + p : r[0]]; })); }
  var old = findTab_(OLD_ONLINE_USER); if (old) { try { ss.deleteSheet(old); } catch (e) {} }
  ss.getSheets().forEach(function (sh) { if (sh.getName() === 'أونلاين - مؤكدين') { try { ss.deleteSheet(sh); } catch (e) {} } });
}

var PROPS_KEY = 'settings';

var GS = {
  all: function (t) {
    var c = SHEETS[t], s = sheet_(t), n = s.getLastRow();
    if (n < 2) return [];
    return s.getRange(2, 1, n - 1, c.cols.length).getValues()
      .filter(function (r) { return String(r[0]) !== ''; })
      .map(function (r) { var o = {}; c.cols.forEach(function (k, i) { o[k] = fromCell_(k, r[i], t); }); return o; });
  },
  insert: function (t, obj) {
    var c = SHEETS[t];
    sheet_(t).appendRow(c.cols.map(function (k) { return toCell_(k, obj[k], t); }));
  },
  insertMany: function (t, objs) {
    var c = SHEETS[t], sh = sheet_(t), r = sh.getLastRow() + 1;
    sh.getRange(r, 1, objs.length, c.cols.length).setValues(objs.map(function (o) { return c.cols.map(function (k) { return toCell_(k, o[k], t); }); }));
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
    sheet_(t).getRange(row, 1, 1, c.cols.length).setValues([c.cols.map(function (k) { return toCell_(k, obj[k], t); })]);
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
  saveFile: function (sub, name, b64) {
    var root = driveRoot_(), it = root.getFoldersByName(sub), f = it.hasNext() ? it.next() : root.createFolder(sub);
    return f.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', name)).getUrl();
  },
  readFile: function (url) {
    var id = (String(url).match(/[-\w]{25,}/) || [])[0]; if (!id) throw { msg: 'الصورة مش موجودة' };
    var b = DriveApp.getFileById(id).getBlob(); return { b64: Utilities.base64Encode(b.getBytes()), mime: b.getContentType() };
  },
  driveUrl: function () { var f = driveRoot_(false); return f ? f.getUrl() : ''; },
  // تخطيط المباني والغرف (Script Properties)
  getHousing: function () { var raw = PropertiesService.getScriptProperties().getProperty('housing'), h = {}; try { h = JSON.parse(raw) || {}; } catch (e) {} HOUSE_NAMES_ = {}; (h.buildings || []).forEach(function (b) { HOUSE_NAMES_[b.id] = b.name; }); return h; },
  // تخزين بسيط JSON في Script Properties (أماكن التجمع، «مش تكرار»)
  getKV: function (k) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('kv_' + k) || 'null'); } catch (e) { return null; } },
  setKV: function (k, v) { PropertiesService.getScriptProperties().setProperty('kv_' + k, JSON.stringify(v)); },
  houseNames: function (bl) { HOUSE_NAMES_ = {}; (bl || []).forEach(function (b) { HOUSE_NAMES_[b.id] = b.name; }); },
  setHousing: function (h) { PropertiesService.getScriptProperties().setProperty('housing', JSON.stringify(h)); HOUSE_NAMES_ = {}; (h.buildings || []).forEach(function (b) { HOUSE_NAMES_[b.id] = b.name; }); },
  // بيكتب التاب كله من الأول (التسكين كله بيتكتب مرة واحدة)
  // عمودين بعد بيانات الحجز في Confirmed: المبنى والأوضة (بيتكتبوا كلهم مرة واحدة)
  setBookingRooms: function (mp) {
    var sh = sheet_('bookings'), n = sh.getLastRow(), col = BOOK_COLS.length + 1;
    sh.getRange(1, col, 1, 2).setValues([['المبنى', 'الأوضة']]).setFontWeight('bold').setBackground('#0a5cff').setFontColor('#fff');
    if (n < 2) return;
    var ids = sh.getRange(2, 1, n - 1, 1).getValues();
    sh.getRange(2, col, n - 1, 2).setNumberFormat('@').setValues(ids.map(function (r) { return mp[String(r[0]).trim()] || ['', '']; }));
  },
  replaceAll: function (t, objs) {
    var c = SHEETS[t], sh = sheet_(t), n = sh.getLastRow();
    if (n > 1) sh.getRange(2, 1, n - 1, c.cols.length).clearContent();
    if (objs.length) sh.getRange(2, 1, objs.length, c.cols.length).setValues(objs.map(function (o) { return c.cols.map(function (k) { return toCell_(k, o[k], t); }); }));
  },
  formRows: function (url) { return formRows_(url); },
  formUpdate: function (url, code, upd) { formUpdate_(url, code, upd); },
  attendance: function () { return readAtt_(attLayout_()); },
  attMark: function (kind, no, rec) {
    var L = attLayout_(); if (!L) { attTabs_(Core(GS).settingsForTabs()); L = attLayout_(); }
    if (!attPut_(L, kind, no, rec)) throw { msg: kind === 'bus' ? 'باص ' + no + ' مليان' : 'جدول البيت مليان — كلم الأدمن' };
  },
  attUnmark: function (id) {
    var L = attLayout_(), ss = SpreadsheetApp.getActiveSpreadsheet(); if (!L) return;
    var clear = function (sh, start, n) { if (!sh) return; var col = sh.getRange(start, 2, n, 1).getValues(); for (var i = 0; i < n; i++) if (String(col[i][0]).trim() === String(id)) { sh.getRange(start + i, 2).setValue(''); sh.getRange(start + i, 8, 1, 2).setValues([['', '']]); } };
    for (var k = 1; k <= L.count; k++) clear(ss.getSheetByName(BUS_TAB), busData_(L, k), L.cap);
    clear(ss.getSheetByName(HOUSE_TAB), 2, L.houseRows);
  },
  settingsChanged: function (s) { attTabs_(s); },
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
  try { var cf = ss.getSheetByName('Confirmed'); if (String(cf.getRange(1, 17).getValue()).indexOf('الحضور') === 0) cf.getRange(1, 17, 1, 2).clearContent(); } catch (e) {}
  var s = GS.getSettings();
  if (!s || !s.title) GS.setSettings(DEFAULT_SETTINGS);
  // إبراشيات جديدة (ADDED_DIOCESES) تتضاف للإعدادات المحفوظة لو مش موجودة — مرة واحدة بس، عشان لو مسحتها بعدين ماترجعش
  try {
    var p = PropertiesService.getScriptProperties(), done = JSON.parse(p.getProperty('dioAdded') || '[]'), st = GS.getSettings(), ch = false;
    Object.keys(ADDED_DIOCESES).forEach(function (rk) { ADDED_DIOCESES[rk].forEach(function (c) {
      if (done.indexOf(c) >= 0) return; done.push(c);
      var all = []; Object.keys(st.dioceses || {}).forEach(function (k) { all = all.concat(st.dioceses[k] || []); });
      if (all.indexOf(c) < 0) { st.dioceses = st.dioceses || {}; (st.dioceses[rk] = st.dioceses[rk] || []).push(c); ch = true; }
    }); });
    if (ch) GS.setSettings(st); p.setProperty('dioAdded', JSON.stringify(done));
  } catch (e) {}
  var created = Core(GS).ensureAdmin(ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_NAME);
  // اسم الأدمن الظاهر
  GS.all('users').forEach(function (u) {
    if (String(u.username).toLowerCase() === ADMIN_USERNAME.toLowerCase() && u.name !== ADMIN_NAME) { u.name = ADMIN_NAME; GS.update('users', 'username', u.username, u); }
  });
  GS.all('users').forEach(function (u) { servantTab_(u); });
  fixData_();
  driveRoot_(); // بيطلب صلاحية Drive وبيعمل الفولدر
  moneyTab_();
  attTabs_(Core(GS).settingsForTabs());
  ['Sheet1', 'ورقة1', 'الورقة1'].forEach(function (n) {
    var def = ss.getSheetByName(n);
    if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  });
  ss.setActiveSheet(ss.getSheetByName('Confirmed')); ss.moveActiveSheet(1);
  Logger.log(created ? 'تم ✓ — اتعمل حساب الأدمن: ' + ADMIN_USERNAME : 'تم ✓ — الشيت جاهز');
}
