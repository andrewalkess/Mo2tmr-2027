/* Code.gs — انسخ الملف ده كله في محرر Google Apps Script */
/* ============================================================
   core.js — منطق النظام (مشترك بين سيرفر Google Apps Script ووضع التجربة)
   ============================================================ */
var REGIONS = [
  { k: 'cairo',  n: 'القاهرة والجيزة' },
  { k: 'bahary', n: 'وجه بحري' },
  { k: 'qebly',  n: 'وجه قبلي' }
];
// الإبراشيات مقسمة على المناطق (الخانة اسمها church في الكود لكن بتتعرض "الإبراشية")
// دي القايمة الافتراضية — الأدمن يقدر يعدلها من الإعدادات
var DIOCESES = {
  cairo: ['القاهرة', 'اللجنة'],
  bahary: ['الاسكندرية', 'برج العرب و العامريه', 'بحيره حوش عيسى', 'المنوفية', 'شبين القناطر', 'بنها و قويسنا', 'الزقازيق',
           'الشرقية و العاشر', 'ميت غمر', 'المنصورة', 'المحلة الكبرى', 'كفر الشيخ', 'دمياط و البرارى و بلقاس', 'بورسعيد',
           'الاسماعيلية', 'السويس', 'جنوب سينا', 'البحر الاحمر'],
  qebly: ['الفيوم', 'بنى مزار', 'سمالوط', 'شرق المنيا', 'ملوي', 'ديروط', 'القوصية', 'منفلوط', 'اسيوط', 'ابنوب', 'ابوتيج',
          'طما', 'طهطا', 'سوهاج و المنشاه و المراغة', 'جرجا', 'البلينا', 'نجع حمادى', 'دشنا', 'قنا', 'نقاده', 'الاقصر',
          'اسوان']
};
// مناطق قديمة اتدمجت في منطقة تانية
var REGION_MERGE = { giza: 'cairo' };
var STATUS = { confirmed: 'مؤكد', waitlist: 'انتظار', cancelled: 'ملغي' };
var ROLES = { admin: 'أدمن', servant: 'خادم' };
var BUS = { bus: 'باص', self: 'من غير باص' };
var PAY = { bank: 'بنك', orange: 'أورنج كاش' };
// ترتيب أعمدة تاب Confirmed في الشيت
var BOOK_COLS = ['id','createdAt','name','phone','region','church','bus','pay','price','paid','status','servant','refund','cancelReason','updatedAt','updatedBy'];
// الترتيب القديم (قبل شيل السن والنوع والملاحظات) — بيتستخدم مرة واحدة لنقل البيانات
var OLD_BOOK_COLS = ['id','createdAt','name','phone','church','region','age','gender','paid','status','notes','servant','updatedAt','updatedBy','cancelReason','bus','price','refund','pay'];
var USER_COLS = ['username','name','role','region','passHash','salt','active','createdAt'];
var LOG_COLS  = ['at','user','action','target','details'];
var DEFAULT_SETTINGS = { title: 'مؤتمر الشباب', subtitle: '', open: true, fee: 0, feeBus: 0, feeSelf: 0, serialStart: 1, caps: { cairo: 0, bahary: 0, qebly: 0 } };
var WRITE_ACTIONS = { add:1, update:1, cancel:1, restore:1, remove:1, userSave:1, userReset:1, password:1, settingsSave:1, login:1 };

function coreNormPhone(p) {
  p = String(p == null ? '' : p).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, '');
  if (/^201\d{9}$/.test(p)) p = '0' + p.slice(2);
  if (/^1\d{9}$/.test(p)) p = '0' + p;
  return p;
}

function Core(A) {
  function err(m) { throw { msg: m }; }
  function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function isActive(u) { return !(u.active === false || u.active === 'false' || u.active === 'FALSE'); }
  function pub(u) { return { username: u.username, name: u.name, role: u.role, region: u.region || '', active: isActive(u), createdAt: u.createdAt }; }

  var _settings = null; // كاش للطلب الواحد
  function settings() {
    if (_settings) return JSON.parse(JSON.stringify(_settings));
    var s = A.getSettings() || {}, o = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    for (var k in s) if (s[k] !== undefined && s[k] !== '') o[k] = s[k];
    if (typeof o.caps === 'string') { try { o.caps = JSON.parse(o.caps); } catch (e) { o.caps = {}; } }
    o.open = (o.open === true || o.open === 'true' || o.open === 'TRUE');
    o.fee = Number(o.fee) || 0;
    o.serialStart = Math.max(1, Math.round(Number(o.serialStart) || 1));
    o.feeBus = Number(o.feeBus) || o.fee; o.feeSelf = Number(o.feeSelf) || o.fee;
    if (typeof o.dioceses === 'string') { try { o.dioceses = JSON.parse(o.dioceses); } catch (e) { o.dioceses = null; } }
    if (!o.dioceses || typeof o.dioceses !== 'object') o.dioceses = JSON.parse(JSON.stringify(DIOCESES));
    REGIONS.forEach(function (r) { if (!Array.isArray(o.dioceses[r.k])) o.dioceses[r.k] = (DIOCESES[r.k] || []).slice(); });
    for (var g in REGION_MERGE) if (o.caps[g]) { o.caps[REGION_MERGE[g]] = (Number(o.caps[REGION_MERGE[g]]) || 0) + (Number(o.caps[g]) || 0); delete o.caps[g]; }
    REGIONS.forEach(function (r) { o.caps[r.k] = Number(o.caps[r.k]) || 0; });
    _settings = o;
    return JSON.parse(JSON.stringify(o));
  }
  function users() { return A.all('users').map(function (u) { if (REGION_MERGE[u.region]) u.region = REGION_MERGE[u.region]; return u; }); }
  function findUser(name) {
    name = String(name || '').trim().toLowerCase();
    return users().filter(function (x) { return String(x.username).toLowerCase() === name; })[0];
  }
  function books() {
    var st = settings();
    return A.all('bookings').map(function (b) {
      b.id = String(b.id); b.phone = coreNormPhone(b.phone); b.paid = Number(b.paid) || 0;
      if (!STATUS[b.status]) b.status = 'confirmed';
      if (!BUS[b.bus]) b.bus = '';
      if (REGION_MERGE[b.region]) b.region = REGION_MERGE[b.region];
      if (!PAY[b.pay]) b.pay = '';
      b.refund = Number(b.refund) || 0;
      b.price = (b.price === '' || b.price == null) ? priceOf(b.bus, st) : (Number(b.price) || 0);
      return b;
    });
  }
  function priceOf(bus, s) { s = s || settings(); return bus === 'bus' ? s.feeBus : bus === 'self' ? s.feeSelf : 0; }
  function findBook(list, id) { var b = list.filter(function (x) { return x.id === String(id); })[0]; if (!b) err('الحجز مش موجود'); return b; }
  function log(user, action, target, details) { A.insert('log', { at: A.now(), user: user, action: action, target: target || '', details: details || '' }); }
  function auth(token) {
    var name = token && A.tokenGet(token); if (!name) err('AUTH');
    var u = findUser(name); if (!u || !isActive(u)) err('AUTH');
    return u;
  }
  function needAdmin(u) { if (u.role !== 'admin') err('العملية دي للأدمن بس'); }
  function confirmedIn(list, region, exceptId) {
    return list.filter(function (b) { return b.region === region && b.status === 'confirmed' && b.id !== exceptId; }).length;
  }
  function hasRoom(list, region, exceptId) {
    var cap = settings().caps[region] || 0;
    return !cap || confirmedIn(list, region, exceptId) < cap;
  }
  function clean(d) {
    var b = {
      name: str(d.name, 120), phone: coreNormPhone(d.phone), church: str(d.church, 120), region: REGION_MERGE[str(d.region, 20)] || str(d.region, 20),
      paid: Math.max(0, Math.round(Number(d.paid) || 0)),
      bus: BUS[d.bus] ? d.bus : '',
      pay: PAY[d.pay] ? d.pay : ''
    };
    if (b.name.length < 3) err('اكتب اسم الشاب بالكامل');
    if (!/^01[0125]\d{8}$/.test(b.phone)) err('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
    if (!b.church) err('اختار الإبراشية');
    if ((settings().dioceses[b.region] || []).indexOf(b.church) < 0) err('الإبراشية «' + b.church + '» مش تبع منطقة ' + regionName(b.region));
    if (!REGIONS.some(function (r) { return r.k === b.region; })) err('اختار المنطقة');
    if (!b.bus) err('اختار المواصلات: باص ولا من غير باص');
    if (!b.pay) err('اختار وسيلة الدفع: بنك ولا أورنج كاش');
    return b;
  }
  function dup(list, phone, exceptId) {
    var x = list.filter(function (b) { return b.phone === phone && b.status !== 'cancelled' && b.id !== exceptId; })[0];
    if (x) err('الرقم ده متسجل قبل كده باسم ' + x.name + ' (سيريال ' + x.id + ')');
  }
  // السيريال: رقم واحد متسلسل لكل الخدام حسب أسبقية الحفظ (بيتحدد جوه القفل فمفيش رقمين زي بعض)
  function nextId(list) { var m = settings().serialStart - 1; list.forEach(function (b) { var n = Number(b.id); if (n > m) m = n; }); return String(m + 1); }
  function stats(list) {
    var s = { total: 0, confirmed: 0, waitlist: 0, cancelled: 0, paid: 0, due: 0, refund: 0, refundCount: 0, cancelledPaid: 0, payBank: 0, payOrange: 0, bus: 0, self: 0, regions: {} };
    REGIONS.forEach(function (r) { s.regions[r.k] = { confirmed: 0, waitlist: 0, cancelled: 0, paid: 0, due: 0, bus: 0, self: 0 }; });
    list.forEach(function (b) {
      var r = s.regions[b.region]; s[b.status]++; if (r) r[b.status]++;
      if (b.status === 'cancelled') { s.cancelledPaid += b.paid; s.refund += b.refund; if (b.refund) s.refundCount++; }
      if (b.status !== 'cancelled') { var dd = Math.max(0, b.price - b.paid); if (b.pay === 'bank') s.payBank += b.paid; if (b.pay === 'orange') s.payOrange += b.paid; s.total++; s.paid += b.paid; s.due += dd; if (r) { r.paid += b.paid; r.due += dd; } if (BUS[b.bus]) { s[b.bus]++; if (r) r[b.bus]++; } }
    });
    return s;
  }
  function promote(list, region, by) {
    var w = list.filter(function (b) { return b.region === region && b.status === 'waitlist'; })
                .sort(function (a, b) { return Number(a.id) - Number(b.id); })[0];
    if (!w || !hasRoom(list, region, null)) return null;
    w.status = 'confirmed'; w.updatedAt = A.now(); w.updatedBy = by;
    A.update('bookings', 'id', w.id, w); log(by, 'تأكيد تلقائي من الانتظار', w.id, w.name);
    return w;
  }
  function newUser(d) {
    var salt = A.uuid();
    return { username: str(d.username, 30).toLowerCase(), name: str(d.name, 80), role: d.role === 'admin' ? 'admin' : 'servant',
             region: str(d.region, 20), passHash: A.hash(salt + String(d.password)), salt: salt, active: true, createdAt: A.now() };
  }

  var actions = {
    info: function () { var s = settings(); return { title: s.title, subtitle: s.subtitle, open: s.open }; },

    login: function (d) {
      var u = findUser(d.username);
      if (!u || !isActive(u) || A.hash(u.salt + String(d.password || '')) !== u.passHash) err('اسم المستخدم أو كلمة السر غلط');
      var t = A.uuid() + A.uuid(); A.tokenPut(t, u.username); log(u.username, 'تسجيل دخول');
      return { token: t, user: pub(u) };
    },
    // فحص سريع للرقم وقت الكتابة (قبل الحفظ)
    checkPhone: function (d, u) {
      var p = coreNormPhone(d.phone); if (!/^01[0125]\d{8}$/.test(p)) return { exists: false };
      var x = books().filter(function (b) { return b.phone === p && b.status !== 'cancelled'; })[0];
      return x ? { exists: true, name: x.name, id: x.id } : { exists: false };
    },
    logout: function (d) { A.tokenRemove(d.token); return {}; },

    boot: function (d, u) {
      var list = books(), res = { user: pub(u), settings: settings(), regions: REGIONS, stats: stats(list) };
      if (u.role === 'admin') { res.bookings = list; res.users = users().map(pub); }
      else res.bookings = list.filter(function (b) { return b.servant === u.username; });
      return res;
    },

    add: function (d, u) {
      var s = settings(), list = books();
      if (!s.open && u.role !== 'admin') err('الحجز مقفول حالياً، كلم الأدمن');
      var b = clean(d);
      if (u.role !== 'admin') {
        if (!u.region || u.region === 'all') err('الأدمن لسه ما حددلكش منطقة — كلمه');
        if (b.region !== u.region) err('مسموحلك تحجز لمنطقة ' + regionName(u.region) + ' بس');
      }
      dup(list, b.phone, null);
      b.status = hasRoom(list, b.region, null) ? 'confirmed' : 'waitlist';
      if (u.role === 'admin' && STATUS[d.status]) b.status = d.status;
      b.price = priceOf(b.bus);
      // الخدام بيسجلوا اللي دفعوا بس — المبلغ بيتسجل مدفوع بالكامل على طول
      b.paid = b.price;
      b.id = nextId(list); b.createdAt = A.now(); b.servant = u.username; b.updatedAt = ''; b.updatedBy = ''; b.cancelReason = ''; b.refund = 0;
      A.insert('bookings', b); log(u.username, 'حجز جديد', b.id, b.name + ' — ' + regionName(b.region));
      return { booking: b };
    },

    update: function (d, u) {
      needAdmin(u);
      var list = books(), old = findBook(list, d.id), b = clean(d), changes = [];
      dup(list, b.phone, old.id);
      var status = STATUS[d.status] ? d.status : old.status;
      var nb = {}; for (var k in old) nb[k] = old[k];
      for (var f in b) { if (String(old[f]) !== String(b[f])) changes.push(f); nb[f] = b[f]; }
      if (status !== old.status) changes.push('status');
      var np = (d.price === '' || d.price == null) ? (old.bus !== nb.bus ? priceOf(nb.bus) : old.price) : Math.max(0, Math.round(Number(d.price) || 0));
      if (String(np) !== String(old.price)) changes.push('price');
      nb.price = np;
      nb.status = status; nb.cancelReason = status === 'cancelled' ? str(d.cancelReason, 200) : '';
      nb.refund = status === 'cancelled' ? Math.max(0, Math.round(Number(d.refund) || 0)) : 0;
      if (nb.refund > nb.paid) err('المرتجع أكبر من المبلغ المدفوع');
      if (String(nb.refund) !== String(old.refund)) changes.push('refund');
      if (d.servant != null && d.servant !== old.servant && findUser(d.servant)) { nb.servant = findUser(d.servant).username; changes.push('servant'); }
      nb.updatedAt = A.now(); nb.updatedBy = u.username;
      A.update('bookings', 'id', old.id, nb);
      log(u.username, 'تعديل حجز', old.id, nb.name + (changes.length ? ' — ' + changes.join('، ') : ''));
      var p = null;
      if (old.status === 'confirmed' && (status !== 'confirmed' || old.region !== nb.region)) { list = books(); p = promote(list, old.region, u.username); }
      return { booking: nb, promoted: p };
    },

    cancel: function (d, u) {
      needAdmin(u);
      var list = books(), b = findBook(list, d.id); if (b.status === 'cancelled') err('الحجز ملغي بالفعل');
      var refund = Math.max(0, Math.round(Number(d.refund) || 0));
      if (refund > b.paid) err('المرتجع (' + refund + ') أكبر من اللي الشاب دفعه (' + b.paid + ')');
      var was = b.status; b.status = 'cancelled'; b.cancelReason = str(d.reason, 200); b.refund = refund; b.updatedAt = A.now(); b.updatedBy = u.username;
      A.update('bookings', 'id', b.id, b); log(u.username, 'إلغاء حجز', b.id, b.name + (refund ? ' — مرتجع ' + refund + ' ج' : '') + (b.cancelReason ? ' — ' + b.cancelReason : ''));
      var p = was === 'confirmed' ? promote(books(), b.region, u.username) : null;
      return { booking: b, promoted: p };
    },

    restore: function (d, u) {
      needAdmin(u);
      var list = books(), b = findBook(list, d.id); if (b.status !== 'cancelled') err('الحجز مش ملغي');
      dup(list, b.phone, b.id);
      if (b.refund) { b.paid = Math.max(0, b.paid - b.refund); b.refund = 0; }
      b.status = hasRoom(list, b.region, b.id) ? 'confirmed' : 'waitlist'; b.cancelReason = ''; b.updatedAt = A.now(); b.updatedBy = u.username;
      A.update('bookings', 'id', b.id, b); log(u.username, 'استرجاع حجز', b.id, b.name + ' — ' + STATUS[b.status]);
      return { booking: b };
    },

    remove: function (d, u) {
      needAdmin(u);
      var b = findBook(books(), d.id);
      A.remove('bookings', 'id', b.id); log(u.username, 'مسح حجز نهائي', b.id, b.name + ' — ' + b.phone);
      if (b.status === 'confirmed') promote(books(), b.region, u.username);
      return {};
    },

    userSave: function (d, u) {
      needAdmin(u);
      var role = d.role === 'admin' ? 'admin' : 'servant', region = str(d.region, 20);
      if (region && region !== 'all' && !REGIONS.some(function (r) { return r.k === region; })) err('منطقة غير معروفة');
      if (role === 'servant' && (!region || region === 'all')) err('اختار منطقة الخادم');
      if (role === 'admin') region = 'all';
      if (d.isNew) {
        if (!/^[a-zA-Z0-9_.]{3,30}$/.test(String(d.username || ''))) err('اسم المستخدم لازم يكون 3 حروف إنجليزي أو أرقام على الأقل، من غير مسافات');
        if (findUser(d.username)) err('اسم المستخدم ده موجود قبل كده');
        if (String(d.password || '').length < 6) err('كلمة السر لازم تكون 6 حروف أو أرقام على الأقل');
        if (!str(d.name)) err('اكتب اسم الخادم');
        var nu = newUser({ username: d.username, name: d.name, role: role, region: region, password: d.password });
        A.insert('users', nu); if (A.userChanged) A.userChanged(nu); log(u.username, 'إضافة مستخدم', nu.username, nu.name + ' — ' + ROLES[role]);
        return { user: pub(nu) };
      }
      var x = findUser(d.username); if (!x) err('المستخدم مش موجود');
      var active = d.active !== false;
      if (x.username === u.username && (role !== 'admin' || !active)) err('مينفعش تشيل صلاحية الأدمن من نفسك أو توقف حسابك');
      x.name = str(d.name, 80) || x.name; x.role = role; x.region = region; x.active = active;
      A.update('users', 'username', x.username, x); if (A.userChanged) A.userChanged(x); log(u.username, 'تعديل مستخدم', x.username, x.name + ' — ' + ROLES[role] + (active ? '' : ' (موقوف)'));
      return { user: pub(x) };
    },

    userReset: function (d, u) {
      needAdmin(u);
      var x = findUser(d.username); if (!x) err('المستخدم مش موجود');
      if (String(d.password || '').length < 6) err('كلمة السر لازم تكون 6 حروف أو أرقام على الأقل');
      x.salt = A.uuid(); x.passHash = A.hash(x.salt + String(d.password));
      A.update('users', 'username', x.username, x); log(u.username, 'تغيير كلمة سر', x.username);
      return {};
    },

    password: function (d, u) {
      if (A.hash(u.salt + String(d.old || '')) !== u.passHash) err('كلمة السر الحالية غلط');
      if (String(d.password || '').length < 6) err('كلمة السر الجديدة لازم تكون 6 حروف أو أرقام على الأقل');
      u.salt = A.uuid(); u.passHash = A.hash(u.salt + String(d.password));
      A.update('users', 'username', u.username, u); log(u.username, 'غيّر كلمة السر بتاعته');
      return {};
    },

    settingsSave: function (d, u) {
      needAdmin(u);
      var caps = {}; REGIONS.forEach(function (r) { caps[r.k] = Math.max(0, Math.round(Number(d.caps && d.caps[r.k]) || 0)); });
      var s = { title: str(d.title, 100) || DEFAULT_SETTINGS.title, subtitle: str(d.subtitle, 200), open: !!d.open, fee: 0, feeBus: Math.max(0, Math.round(Number(d.feeBus) || 0)), feeSelf: Math.max(0, Math.round(Number(d.feeSelf) || 0)), serialStart: Math.max(1, Math.round(Number(d.serialStart) || 1)), caps: caps, dioceses: {} };
      REGIONS.forEach(function (r) {
        var seen = {}, arr = (d.dioceses && d.dioceses[r.k]) || [];
        s.dioceses[r.k] = arr.map(function (x) { return str(x, 60); }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; });
        if (!s.dioceses[r.k].length) err('لازم يبقى فيه إبراشية واحدة على الأقل في ' + r.n);
      });
      A.setSettings(s); _settings = null; log(u.username, 'تعديل الإعدادات', '', (s.open ? 'الحجز مفتوح' : 'الحجز مقفول'));
      return { settings: settings() };
    },

    log: function (d, u) { needAdmin(u); return { log: A.all('log').slice(-400).reverse() }; }
  };

  function regionName(k) { var r = REGIONS.filter(function (x) { return x.k === k; })[0]; return r ? r.n : k; }

  return {
    handle: function (req) {
      try {
        req = req || {};
        var fn = actions[req.action]; if (!fn) err('طلب غير معروف');
        var run = function () { var u = (req.action === 'info' || req.action === 'login') ? null : auth(req.token); return fn(req, u); };
        return { ok: true, data: WRITE_ACTIONS[req.action] ? A.lock(run) : run() };
      } catch (e) {
        return { ok: false, error: e && e.msg ? e.msg : 'حصل خطأ: ' + (e && e.message || e) };
      }
    },
    ensureAdmin: function (username, password) {
      if (users().some(function (x) { return x.role === 'admin'; })) return false;
      A.insert('users', newUser({ username: username, name: 'الأدمن', role: 'admin', region: 'all', password: password }));
      return true;
    }
  };
}

/* ============================================================
   gs.js — ربط النظام بـ Google Sheets (بيشتغل جوه Google Apps Script)
   ============================================================ */

// بيانات الأدمن الأولى — بتتستخدم مرة واحدة بس لما الحساب يتعمل
var ADMIN_USERNAME = 'andrew';
var ADMIN_PASSWORD = 'Andrew123';
var TIMEZONE = 'Africa/Cairo';

// التابات اللي في الشيت (+ تاب لكل خادم بيتعمل لوحده)
var SHEETS = {
  bookings: { name: 'Confirmed', old: 'الحجوزات', cols: BOOK_COLS,
    head: ['السيريال','تاريخ التسجيل','الاسم','الموبايل','المنطقة','الإبراشية','المواصلات','وسيلة الدفع','السعر','المدفوع','الحالة','سجّله','المرتجع','سبب الإلغاء','آخر تعديل','عدّله'],
    text: ['A:A', 'B:B', 'D:D', 'O:O'] },
  users: { name: 'Users', old: 'المستخدمين', cols: USER_COLS,
    head: ['اسم المستخدم','الاسم','الصلاحية','المنطقة','(مشفر) كلمة السر','salt','نشط','تاريخ الإضافة'],
    text: ['E:F', 'H:H'] },
  log: { name: 'Log', old: 'سجل العمليات', cols: LOG_COLS, head: ['الوقت','المستخدم','العملية','رقم','تفاصيل'], text: ['A:A', 'D:D'] }
};
var OLD_BOOK_HEAD_MARK = 'السن'; // لو العمود ده موجود يبقى التاب بالترتيب القديم

var CELL_MAPS = (function () {
  var region = { all: 'كل المناطق' }; REGIONS.forEach(function (r) { region[r.k] = r.n; });
  return { region: region, bus: BUS, pay: PAY, status: STATUS, role: ROLES, active: { 'true': 'نعم', 'false': 'لا' } };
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

/* تاب لكل خادم: بيعرض الناس اللي سجلهم من Confirmed لوحده (معادلة QUERY) */
function servantTab_(u) {
  if (!u || u.role !== 'servant') return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), key = "L = '" + String(u.username).replace(/'/g, '') + "'";
  var name = ('خادم - ' + (u.name || u.username)).replace(/[\[\]\*\?\/\\:']/g, ' ').slice(0, 90), found = null;
  ss.getSheets().forEach(function (sh) { var f = sh.getRange(1, 1).getFormula(); if (f && f.indexOf(key) >= 0) found = sh; });
  if (!found) {
    try { found = ss.insertSheet(name); } catch (e) { found = ss.insertSheet(name + ' (' + u.username + ')'); }
    found.setRightToLeft(true); found.setFrozenRows(1);
    found.getRange(1, 1).setFormula('=QUERY(Confirmed!A:P,"select * where ' + key + '",1)');
    found.getRange(1, 1, 1, BOOK_COLS.length).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  } else if (found.getName() !== name) {
    try { found.setName(name); } catch (e) {}
  }
}

/* تاب Money: فلوس كل خادم (بنك / أورنج / الإجمالي / المرتجعات / الصافي) + تفاصيل فلوس كل شاب.
   كله معادلات بتقرا من Confirmed، فبيتحدث لوحده مع كل حجز. بيتبني تاني لما خادم يتضاف أو يتعدل. */
var MONEY_TAB = 'Money';
function moneyTab_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(MONEY_TAB);
  if (!sh) { sh = ss.insertSheet(MONEY_TAB); }
  sh.clear(); sh.setRightToLeft(true); sh.setFrozenRows(2);
  var C = 'Confirmed!', L = C + '$L:$L', K = C + '$K:$K', H = C + '$H:$H', J = C + '$J:$J', M = C + '$M:$M';
  var bank = toCell_('pay', 'bank'), orange = toCell_('pay', 'orange'), canc = toCell_('status', 'cancelled');
  var head = ['اسم المستخدم', 'الخادم', 'المنطقة', 'الحجوزات', 'الملغي', 'بنك', 'أورنج كاش', 'إجمالي المحصّل', 'المرتجعات', 'مرتجع بنك', 'مرتجع أورنج', 'الصافي معاه'];
  sh.getRange(1, 1).setValue('فلوس كل خادم').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
  var users = GS.all('users').filter(function (u) { return u.role === 'servant' || u.role === 'admin'; });
  users.forEach(function (u, i) {
    var r = i + 3, a = '$A' + r;
    sh.getRange(r, 1, 1, 3).setValues([[u.username, u.name || u.username, toCell_('region', u.region || 'all')]]);
    sh.getRange(r, 4, 1, 9).setFormulas([[
      '=COUNTIFS(' + L + ',' + a + ',' + K + ',"<>' + canc + '")',
      '=COUNTIFS(' + L + ',' + a + ',' + K + ',"' + canc + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ',' + H + ',"' + bank + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ',' + H + ',"' + orange + '")',
      '=SUMIFS(' + J + ',' + L + ',' + a + ')',
      '=SUMIFS(' + M + ',' + L + ',' + a + ')',
      '=SUMIFS(' + M + ',' + L + ',' + a + ',' + H + ',"' + bank + '")',
      '=SUMIFS(' + M + ',' + L + ',' + a + ',' + H + ',"' + orange + '")',
      '=H' + r + '-I' + r
    ]]);
  });
  var last = users.length + 2, t = last + 1;
  sh.getRange(t, 1, 1, 3).setValues([['', 'الإجمالي', '']]);
  if (users.length) sh.getRange(t, 4, 1, 9).setFormulas([['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].map(function (c) { return '=SUM(' + c + '3:' + c + last + ')'; })]);
  sh.getRange(t, 1, 1, head.length).setFontWeight('bold').setBackground('#eef0f3');
  // صافي كل وسيلة (بعد المرتجعات)
  sh.getRange(t + 2, 2, 3, 2).setValues([['صافي بنك', ''], ['صافي أورنج كاش', ''], ['الصافي الكلي', '']]);
  sh.getRange(t + 2, 3, 3, 1).setFormulas([['=F' + t + '-J' + t], ['=G' + t + '-K' + t], ['=L' + t]]);
  sh.getRange(t + 2, 2, 3, 2).setFontWeight('bold');
  sh.getRange(3, 4, Math.max(1, t + 4), 9).setNumberFormat('#,##0');
  sh.getRange(t + 2, 3, 3, 1).setNumberFormat('#,##0');
  sh.hideColumns(1);
  // تفاصيل فلوس كل شاب (على الجنب)
  var D = 15; // العمود O
  sh.getRange(1, D).setValue('تفاصيل فلوس كل شاب').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, D).setFormula('=QUERY(Confirmed!A:P,"select A, C, L, F, H, J, M, J-M, K where A is not null label A \'السيريال\', C \'الاسم\', L \'الخادم\', F \'الإبراشية\', H \'وسيلة الدفع\', J \'المدفوع\', M \'المرتجع\', J-M \'الصافي\', K \'الحالة\'",1)');
  sh.getRange(2, D, 1, 9).setFontWeight('bold').setBackground('#111').setFontColor('#fff');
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
  Object.keys(SHEETS).forEach(sheet_);
  var s = GS.getSettings();
  if (!s || !s.title) GS.setSettings(DEFAULT_SETTINGS);
  var created = Core(GS).ensureAdmin(ADMIN_USERNAME, ADMIN_PASSWORD);
  GS.all('users').forEach(function (u) { servantTab_(u); });
  moneyTab_();
  ['Sheet1', 'ورقة1', 'الورقة1'].forEach(function (n) {
    var def = ss.getSheetByName(n);
    if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  });
  ss.setActiveSheet(ss.getSheetByName('Confirmed')); ss.moveActiveSheet(1);
  Logger.log(created ? 'تم ✓ — اتعمل حساب الأدمن: ' + ADMIN_USERNAME : 'تم ✓ — الشيت جاهز');
}
