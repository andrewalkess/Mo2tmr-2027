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
           'الاسماعيلية', 'السويس', 'جنوب سينا', 'البحر الاحمر',
           'بحيره (كفر الدوار - ابو حمص - ادكو - رشيد)', 'بحيره صحراوي (السادات - وادي النطرون - ابو المطامير - بدر)',
           'بحيره (دمنهور - المحموديه - شبراخيت - الرحمانيه)', 'بحيره (كوم حماده - ايتاي البارود - الدلنجات - حوش عيسى)'],
  qebly: ['الفيوم', 'بنى مزار', 'سمالوط', 'شرق المنيا', 'ملوي', 'ديروط', 'القوصية', 'منفلوط', 'اسيوط', 'ابنوب', 'ابوتيج',
          'طما', 'طهطا', 'سوهاج و المنشاه و المراغة', 'جرجا', 'البلينا', 'نجع حمادى', 'دشنا', 'قنا', 'نقاده', 'الاقصر',
          'اسوان']
};
// مناطق قديمة اتدمجت في منطقة تانية
var REGION_MERGE = { giza: 'cairo' };
var STATUS = { confirmed: 'مؤكد', waitlist: 'انتظار', cancelled: 'ملغي' };
var ROLES = { admin: 'أدمن', servant: 'خادم', viewer: 'مشاهدة فقط' };
var BUS = { bus: 'باص', self: 'من غير باص' };
var PAY = { bank: 'بنك', orange: 'أورنج كاش' };
// ترتيب أعمدة تاب Confirmed في الشيت
var BOOK_COLS = ['id','createdAt','name','phone','region','church','bus','pay','price','paid','status','servant','refund','cancelReason','updatedAt','updatedBy','gender'];
var GENDER = { m: 'ذكر', f: 'أنثى' };
// نوع المبنى/الدور في التسكين: ولاد / بنات / خدام (التسكين التلقائي مابيحطش حد فيه)
var HOUSE_KIND = { m: 'ولاد', f: 'بنات', s: 'خدام' };
function genderOf(v) { v = String(v == null ? '' : v).trim(); if (GENDER[v]) return v; if (/^(ذكر|ولد|شاب|male|m)$/i.test(v)) return 'm'; if (/^(أنثى|انثى|انثي|أنثي|بنت|شابة|female|f)$/i.test(v)) return 'f'; return ''; }
// الترتيب القديم (قبل شيل السن والنوع والملاحظات) — بيتستخدم مرة واحدة لنقل البيانات
var OLD_BOOK_COLS = ['id','createdAt','name','phone','church','region','age','gender','paid','status','notes','servant','updatedAt','updatedBy','cancelReason','bus','price','refund','pay'];
var USER_COLS = ['username','name','role','region','passHash','salt','active','createdAt','checkin','dioceses','selfLink','linkCode'];
// طلبات التسجيل اللي الشباب بيبعتوها بنفسهم من لينك الخادم
var REQ_COLS = ['id','at','servant','name','phone','church','region','bus','pay','status','bookingId','handledAt','handledBy','note','receipt','idCard','gender'];
// التسكين: مين في أنهي مبنى وأنهي أوضة
var HOUSING_COLS = ['id','name','church','building','room','at','by'];
// المباني الجاهزة (من ملف التسكين) — بتظهر لحد ما الأدمن يحفظ مباني تانية
var HOUSING_PRESET = [{"id":"adra1","name":"العذراء — الدور الأول","kind":"","rooms":[{"no":"101","beds":6},{"no":"102","beds":6},{"no":"103","beds":6},{"no":"104","beds":6},{"no":"105","beds":6},{"no":"106","beds":6}]},{"id":"adra2","name":"العذراء — الدور الثاني","kind":"","rooms":[{"no":"200","beds":6},{"no":"201","beds":6},{"no":"202","beds":8},{"no":"203","beds":8},{"no":"204","beds":10},{"no":"205","beds":10},{"no":"206","beds":14}]},{"id":"adra3","name":"العذراء — الدور الثالث","kind":"","rooms":[{"no":"300","beds":6},{"no":"301","beds":6},{"no":"302","beds":4},{"no":"303","beds":4},{"no":"304","beds":6},{"no":"305","beds":6},{"no":"306","beds":8},{"no":"307","beds":8},{"no":"308","beds":8},{"no":"309","beds":8},{"no":"310","beds":6},{"no":"311","beds":10},{"no":"312","beds":6},{"no":"313","beds":8},{"no":"314","beds":8},{"no":"315","beds":4},{"no":"316","beds":8},{"no":"317","beds":8},{"no":"318","beds":14},{"no":"319","beds":14},{"no":"320","beds":6},{"no":"321","beds":4},{"no":"322","beds":4},{"no":"323","beds":8},{"no":"324","beds":8}]},{"id":"adra4","name":"العذراء — الدور الرابع","kind":"","rooms":[{"no":"400","beds":6},{"no":"401","beds":6},{"no":"402","beds":4},{"no":"403","beds":4},{"no":"404","beds":6},{"no":"405","beds":6},{"no":"406","beds":8},{"no":"407","beds":8},{"no":"408","beds":8},{"no":"409","beds":8},{"no":"410","beds":6},{"no":"411","beds":10},{"no":"412","beds":6},{"no":"413","beds":8},{"no":"414","beds":8},{"no":"415","beds":4},{"no":"416","beds":8},{"no":"417","beds":8},{"no":"418","beds":14},{"no":"419","beds":14},{"no":"420","beds":6},{"no":"421","beds":4},{"no":"422","beds":4},{"no":"423","beds":8},{"no":"424","beds":8}]},{"id":"anba","name":"الأنبا أنطونيوس","kind":"","rooms":[{"no":"1","beds":6},{"no":"2","beds":6},{"no":"3","beds":6},{"no":"4","beds":6},{"no":"5","beds":6},{"no":"6","beds":8},{"no":"7","beds":6},{"no":"8","beds":6},{"no":"9","beds":6},{"no":"10","beds":6},{"no":"11","beds":6},{"no":"12","beds":6},{"no":"13","beds":8},{"no":"14","beds":6}]},{"id":"khodam","name":"شقة الخدام","kind":"s","rooms":[{"no":"1","beds":3},{"no":"2","beds":3},{"no":"3","beds":2},{"no":"4","beds":3},{"no":"5","beds":3}]}];
// إبراشيات اتضافت بعد ما السيستم اشتغل (بتتضاف للإعدادات المحفوظة مرة واحدة لما تشغّل setup) — وكلها في لينك الـ Online
var ADDED_DIOCESES = { bahary: ['بحيره (كفر الدوار - ابو حمص - ادكو - رشيد)', 'بحيره صحراوي (السادات - وادي النطرون - ابو المطامير - بدر)', 'بحيره (دمنهور - المحموديه - شبراخيت - الرحمانيه)', 'بحيره (كوم حماده - ايتاي البارود - الدلنجات - حوش عيسى)', 'شبين القناطر'] };
var REQ_STATUS = { pending: 'مستني التأكيد', confirmed: 'اتأكد', rejected: 'اترفض' };
var LOG_COLS  = ['at','user','action','target','details'];
// تسجيل الـ Online (الشباب بيسجلوا بنفسهم → الأدمن بيأكد بعد الدفع)
// تسجيل الـ Online = ردود فورم «طاليتشو». السيستم بيقرا شيت «التسجيلات» بتاع الفورم، والأدمن بيأكد بعد الدفع.
// تاب Online عندنا بيسجل مين اتأكد وخد أنهي سيريال.
var ONLINE_COLS = ['code','bookingId','confirmedAt','confirmedBy','paid','pay','name','phone'];
var FORM_STATUS = { NEW: 'جديد', FORM: 'مستني الاستمارة', PAY: 'مستني الدفع', ACCEPTED: 'مقبول مبدئياً', CONFIRMED: 'مؤكد', WAITLIST: 'قائمة انتظار', REJECTED: 'مرفوض', DUPLICATE: 'مكرر', CANCELLED: 'ملغي' };
// الحجوزات المؤكدة من الفورم بتتسجل باسم الأدمن المسؤول (بتظهر في تابه وفلوسه). 'online' اسم قديم بيتحول له.
var ONLINE_OWNER = 'andrew';
var OLD_ONLINE_USER = 'online';
var PUBLIC_ACTIONS = { info: 1, login: 1, roomLookup: 1, findMe: 1, linkInfo: 1, linkSubmit: 1, linkStatus: 1 };
var DEFAULT_SETTINGS = { title: 'مؤتمر الشباب', subtitle: '', open: true, fee: 0, feeBus: 0, feeSelf: 0, serialStart: 1, busCount: 8, busCap: 50, formUrl: '', onlineMsg: "أهلاً {الاسم الأول} 🙏\nاستلمنا طلبك لمؤتمر شباب جامعة شتاء 2027 «طالتشو».\n\n📄 دي استمارة الحجز بتاعتك:\n{الاستمارة}\n\nاطبعها واملا بياناتك، واختمها من أبونا الكاهن أو أب الاعتراف، وصوّرها وابعتهالنا هنا.\n⏰ آخر ميعاد تبعتلنا فيه الاستمارة: يوم {الميعاد}.\nوبعدها هنبعتلك طريقة تحويل الفلوس عشان نأكد حجزك.", payMsg: '', formPdf: 'https://andrewalkess.github.io/Mo2tmr-2027/form-single.pdf', selfReg: false, caps: { cairo: 0, bahary: 0, qebly: 0 } };
var WRITE_ACTIONS = { addGroup:1, onlineConfirm:1, onlineReopen:1, onlineContacted:1, onlineApprove:1, onlineStage:1, onlineUnconfirm:1, onlineSetBus:1, onlineReject:1, checkin:1, uncheck:1, add:1, update:1, cancel:1, restore:1, remove:1, userSave:1, userReset:1, password:1, settingsSave:1, login:1, linkSubmit:1, houseLayout:1, houseAssign:1, houseUnassign:1, houseAuto:1, housePublish:1, houseLink:1, houseStaff:1, gatherSave:1, setGender:1, reqConfirm:1, reqReject:1, linkReset:1 };

function coreNormPhone(p) {
  p = String(p == null ? '' : p).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/\D/g, '');
  if (/^00201\d{9}$/.test(p)) p = p.slice(4);
  if (/^201\d{9}$/.test(p)) p = '0' + p.slice(2);
  if (/^1\d{9}$/.test(p)) p = '0' + p;
  return p;
}

function Core(A) {
  function err(m) { throw { msg: m }; }
  function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function isActive(u) { return !(u.active === false || u.active === 'false' || u.active === 'FALSE'); }
  function hasLink(u) { return u.role === 'servant' && (u.selfLink === true || u.selfLink === 'true') && !!u.linkCode; }
  function canCheckin(u) { return u.role === 'admin' || (u.role === 'servant' && (u.checkin === true || u.checkin === 'true')); }
  // الإبراشيات اللي الخادم يسجّل لها (ممكن من مناطق مختلفة). لو فاضية → كل إبراشيات منطقته (الطريقة القديمة)
  function userDio(u) { var v = u.dioceses; if (Array.isArray(v)) return v; return String(v || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean); }
  function allowedDio(u) {
    if (u.role === 'admin') return null;
    var s = settings(), own = userDio(u).filter(function (x) { return !!dioRegion(x, s); });
    if (own.length) return own;
    return (u.region && u.region !== 'all') ? (s.dioceses[u.region] || []).slice() : [];
  }
  function dioRegion(church, s) { s = s || settings(); for (var i = 0; i < REGIONS.length; i++) if ((s.dioceses[REGIONS[i].k] || []).indexOf(church) >= 0) return REGIONS[i].k; return ''; }
  function pub(u) { return { dioceses: userDio(u), username: u.username, name: u.name, role: u.role, region: u.region || '', active: isActive(u), createdAt: u.createdAt, checkin: canCheckin(u), selfLink: hasLink(u), linkCode: hasLink(u) ? u.linkCode : '' }; }

  var _settings = null; // كاش للطلب الواحد
  function settings() {
    if (_settings) return JSON.parse(JSON.stringify(_settings));
    var s = A.getSettings() || {}, o = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    for (var k in s) if (s[k] !== undefined && s[k] !== '') o[k] = s[k];
    if (typeof o.caps === 'string') { try { o.caps = JSON.parse(o.caps); } catch (e) { o.caps = {}; } }
    o.open = (o.open === true || o.open === 'true' || o.open === 'TRUE');
    o.fee = Number(o.fee) || 0;
    o.serialStart = Math.max(1, Math.round(Number(o.serialStart) || 1));
    o.busCount = Math.min(30, Math.max(1, Math.round(Number(o.busCount) || 8)));
    o.busCap = Math.min(150, Math.max(1, Math.round(Number(o.busCap) || 50)));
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
      b.id = String(b.id); b.gender = genderOf(b.gender); b.phone = coreNormPhone(b.phone); b.paid = Number(b.paid) || 0;
      if (!STATUS[b.status]) b.status = 'confirmed';
      if (!BUS[b.bus]) b.bus = '';
      if (REGION_MERGE[b.region]) b.region = REGION_MERGE[b.region];
      if (b.servant === OLD_ONLINE_USER) b.servant = ONLINE_OWNER;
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
  function needAdmin(u) { if (u.role !== 'admin') err(u.role === 'viewer' ? 'حسابك مشاهدة بس — مش مسموحلك تغيّر حاجة' : 'العملية دي للأدمن بس'); }
  function needView(u) { if (u.role !== 'admin' && u.role !== 'viewer') err('العملية دي للأدمن بس'); }
  function confirmedIn(list, region, exceptId) {
    return list.filter(function (b) { return b.region === region && b.status === 'confirmed' && b.id !== exceptId; }).length;
  }
  function hasRoom(list, region, exceptId) {
    var cap = settings().caps[region] || 0;
    return !cap || confirmedIn(list, region, exceptId) < cap;
  }
  function clean(d, optGender) {
    var b = {
      gender: genderOf(d.gender),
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
    if (!b.gender && !optGender) err('اختار النوع: ذكر ولا أنثى');
    return b;
  }
  function dup(list, phone, exceptId) {
    var x = list.filter(function (b) { return b.phone === phone && b.status !== 'cancelled' && b.id !== exceptId; })[0];
    if (x) err('الرقم ده متسجل قبل كده باسم ' + x.name + ' (سيريال ' + x.id + ')');
  }
  // السيريال: رقم واحد متسلسل لكل الخدام حسب أسبقية الحفظ (بيتحدد جوه القفل فمفيش رقمين زي بعض)
  function nextId(list) { var m = settings().serialStart - 1; list.forEach(function (b) { var n = Number(b.id); if (n > m) m = n; }); return String(m + 1); }
  function stats(list) {
    var s = { total: 0, confirmed: 0, waitlist: 0, cancelled: 0, paid: 0, due: 0, refund: 0, refundCount: 0, cancelledPaid: 0, payBank: 0, payOrange: 0, bus: 0, self: 0, male: 0, female: 0, noGender: 0, busIn: 0, selfIn: 0, regions: {} };
    REGIONS.forEach(function (r) { s.regions[r.k] = { confirmed: 0, waitlist: 0, cancelled: 0, paid: 0, due: 0, bus: 0, self: 0 }; });
    list.forEach(function (b) {
      var r = s.regions[b.region]; s[b.status]++; if (r) r[b.status]++;
      if (b.status === 'cancelled') { s.cancelledPaid += b.paid; s.refund += b.refund; if (b.refund) s.refundCount++; }
      // المحصّل = كل الفلوس اللي اتدفعت حتى في الحجوزات الملغية (المرتجعات بترجع بعدين ومش بتتخصم)
      if (b.pay === 'bank') s.payBank += b.paid; if (b.pay === 'orange') s.payOrange += b.paid; s.paid += b.paid; if (r) r.paid += b.paid;
      if (b.status !== 'cancelled') { var dd = Math.max(0, b.price - b.paid); s.total++; s.due += dd; if (r) r.due += dd; if (BUS[b.bus]) { s[b.bus]++; if (r) r[b.bus]++; } if (b.gender === 'm') s.male++; else if (b.gender === 'f') s.female++; else s.noGender++; }
    });
    return s;
  }
  // حجز أونلاين اترجع: يتشال من الحجوزات ومن المؤكدين، ويرجع «مستني الدفع» في شيت الفورم
  function unconfirmOnline(rec, b, by) {
    if (b) A.remove('bookings', 'id', b.id);
    A.remove('online', 'code', rec.code);
    try { A.formUpdate(settings().formUrl, rec.code, { status: FORM_STATUS.PAY, unpaid: true, note: 'اترجع لمستني الدفع' + (b ? ' — اتشال سيريال ' + b.id : '') }); } catch (e) {}
    log(by, 'أونلاين: رجع لمستني الدفع (اتشال من الحجوزات)', b ? b.id : rec.code, (b && b.name) || rec.name || '');
    if (b && b.status === 'confirmed') promote(books(), b.region, by);
    syncHousing();
  }
  function promote(list, region, by, skipId) {
    // skipId: الحجز اللي الأدمن لسه حاطه بإيده في الانتظار — مايترقاش تاني في نفس اللحظة
    var w = list.filter(function (b) { return b.region === region && b.status === 'waitlist' && String(b.id) !== String(skipId || ''); })
                .sort(function (a, b) { return Number(a.id) - Number(b.id); })[0];
    if (!w || !hasRoom(list, region, null)) return null;
    w.status = 'confirmed'; w.updatedAt = A.now(); w.updatedBy = by;
    A.update('bookings', 'id', w.id, w); log(by, 'تأكيد تلقائي من الانتظار', w.id, w.name);
    return w;
  }
  // يقرا تابات الحضور ويرجّع: مين في أنهي باص، ومين دخل البيت
  function attMap() {
    var raw = A.attendance ? A.attendance() : { buses: {}, house: [] }, byId = {}, known = {}, unknown = [];
    books().forEach(function (b) { known[b.id] = 1; });
    var add = function (e, where, no) { var id = String(e.id).trim(); if (!id) return; if (!known[id]) unknown.push({ id: id, where: where, busNo: no }); if (!byId[id]) byId[id] = { where: where, busNo: no, at: e.at, by: e.by }; };
    for (var no in raw.buses) (raw.buses[no] || []).forEach(function (e) { add(e, 'bus', Number(no)); });
    (raw.house || []).forEach(function (e) { add(e, 'house', ''); });
    return { buses: raw.buses || {}, house: raw.house || [], byId: byId, unknown: unknown };
  }
  // بيعمل حجز في Confirmed وبيدّيله السيريال (بيتنادي من الخدام ومن تأكيد الـ Online)
  function createBooking(b, servant, forceStatus, paid, by, logMsg, price) {
    var list = books();
    dup(list, b.phone, null);
    b.status = forceStatus || (hasRoom(list, b.region, null) ? 'confirmed' : 'waitlist');
    b.price = (price === undefined || price === null || price === '') ? priceOf(b.bus) : Math.max(0, Math.round(Number(price) || 0));
    // الحجز بيتسجل بعد الدفع — المبلغ مدفوع بالكامل إلا لو اتحدد غير كده
    b.paid = (paid === null || paid === undefined || paid === '') ? b.price : Math.max(0, Math.round(Number(paid) || 0));
    b.id = nextId(list); b.createdAt = A.now(); b.servant = servant; b.updatedAt = ''; b.updatedBy = ''; b.cancelReason = ''; b.refund = 0;
    A.insert('bookings', b); log(by, logMsg || 'حجز جديد', b.id, b.name + ' — ' + regionName(b.region));
    return b;
  }
  // صفوف فورم «طاليتشو» + هل اتأكدت عندنا ولا لأ
  function onlineItems() {
    var rows = A.formRows ? A.formRows(settings().formUrl) : null;
    if (!rows) return null;
    var conf = {}; A.all('online').forEach(function (o) { conf[String(o.code)] = o; });
    var byPhone = {}; books().forEach(function (b) { if (b.status !== 'cancelled') byPhone[b.phone] = b; });
    return rows.filter(function (r) { return r.code; }).map(function (r) {
      var c = conf[r.code], phone = coreNormPhone(r.phone), other = !c && byPhone[phone];
      r.phone = phone;
      r.bookingId = c ? String(c.bookingId) : '';
      r.confirmed = !!c;
      r.alreadyBooked = other ? { id: other.id, servant: other.servant } : null;
      r.bus = /باص/.test(r.transport) && !/غير/.test(r.transport) ? 'bus' : 'self';
      r.diocese = String(r.diocese || '').trim(); var dr = r.diocese ? dioRegion(r.diocese) : '';
      r.region = dr || (/الإسكندرية|الاسكندرية|البحيرة|القليوبية|المنوفية/.test(r.gov) ? 'bahary' : /القاهرة|الجيزة/.test(r.gov) ? 'cairo' : '');
      if (!dr) r.diocese = r.region === 'cairo' ? 'القاهرة' : /الإسكندرية|الاسكندرية/.test(r.gov) ? 'الاسكندرية' : '';
      // مرحلتين: «مراجعة» (البطاقة والكارنيه) ← «مستني الدفع» (اتبعتله الاستمارة) ← مؤكد
      r.stage = c ? 'done' : [FORM_STATUS.REJECTED, FORM_STATUS.CANCELLED].indexOf(r.status) >= 0 ? 'rejected' : r.status === FORM_STATUS.FORM ? 'form' : r.status === FORM_STATUS.PAY ? 'pay' : 'review';
      r.waiting = r.stage === 'review' || r.stage === 'form' || r.stage === 'pay';
      return r;
    });
  }
  function newUser(d) {
    var salt = A.uuid();
    return { username: str(d.username, 30).toLowerCase(), name: str(d.name, 80), role: ROLES[d.role] ? d.role : 'servant',
             region: str(d.region, 20), passHash: A.hash(salt + String(d.password)), salt: salt, active: true, createdAt: A.now() };
  }

  function newCode() { return (A.uuid() + A.uuid()).replace(/[^a-z0-9]/gi, '').slice(0, 10).toLowerCase(); }
  function reqs() { return A.all('requests').map(function (r) { r.id = String(r.id); r.phone = coreNormPhone(r.phone); return r; }); }
  // الخادم صاحب اللينك (لو اللينك شغال)
  function linkUser(code) {
    code = String(code || '').trim().toLowerCase();
    var s = settings(), x = code && users().filter(function (u) { return String(u.linkCode || '').toLowerCase() === code; })[0];
    if (!x || !s.selfReg || !isActive(x) || !hasLink(x)) err('اللينك ده مش شغال — اسأل الخادم بتاعك على اللينك الجديد');
    return x;
  }
  function reqOut(r, names) { return { id: r.id, at: r.at, servant: r.servant, servantName: names ? names[r.servant] || r.servant : '', name: r.name, phone: r.phone, church: r.church, region: r.region, bus: r.bus, pay: r.pay, price: priceOf(r.bus), gender: r.gender || '', status: r.status, bookingId: r.bookingId, handledAt: r.handledAt, handledBy: r.handledBy, note: r.note, hasReceipt: !!r.receipt, hasId: !!r.idCard }; }
  function findReq(id, u) {
    var r = reqs().filter(function (x) { return x.id === String(id); })[0]; if (!r) err('الطلب مش موجود');
    if (u.role !== 'admin' && r.servant !== u.username) err('الطلب ده مش بتاعك');
    if (r.status !== 'pending') err(r.status === 'confirmed' ? 'الطلب ده اتأكد قبل كده (سيريال ' + r.bookingId + ')' : 'الطلب ده اترفض قبل كده');
    return r;
  }

  // ---------- التسكين ----------
  function layout() {
    var h = (A.getHousing && A.getHousing()) || {};
    var L = { published: !!h.published, lookupCode: str(h.lookupCode, 20), buildings: (Array.isArray(h.buildings) ? h.buildings : HOUSING_PRESET).map(function (b) { return { id: String(b.id), name: str(b.name, 60), kind: HOUSE_KIND[b.kind] ? b.kind : '', rooms: (b.rooms || []).map(function (r) { return { no: str(r.no, 20), beds: Math.max(0, Math.round(Number(r.beds) || 0)) }; }) }; }) };
    if (A.houseNames) A.houseNames(L.buildings);
    return L;
  }
  function roomKey(b, r) { return b + '|' + r; }
  // التسكينات الحالية (بتتجاهل الحجوزات الملغية والأوض اللي اتشالت)
  // مكان ووقت التجمع للي حاجزين باص: لكل منطقة، ولأي إبراشية لوحدها لو مختلفة
  function gatherCfg() {
    var g = (A.getKV && A.getKV('gather')) || {}, one = function (x) { x = x || {}; return { place: str(x.place, 150), time: str(x.time, 100), map: /^https?:\/\//.test(String(x.map || '')) ? str(x.map, 300) : '' }; };
    var out = { regions: {}, dioceses: {} };
    REGIONS.forEach(function (r) { var v = one((g.regions || {})[r.k]); if (v.place || v.time) out.regions[r.k] = v; });
    Object.keys(g.dioceses || {}).forEach(function (k) { var v = one(g.dioceses[k]); if (v.place || v.time) out.dioceses[str(k, 120)] = v; });
    return out;
  }
  function gatherOf(b, cfg) { if (!b || b.bus !== 'bus') return null; cfg = cfg || gatherCfg(); return cfg.dioceses[b.church] || cfg.regions[b.region] || null; }
  // الخدام في التسكين: مش حجوزات، بيتكتبوا بالاسم (الـ id بيبدأ بـ «خ»)
  function isStaff(id) { return /^خ/.test(String(id)); }
  function placements(L, list) {
    var ok = {}, act = {}; L.buildings.forEach(function (b) { b.rooms.forEach(function (r) { ok[roomKey(b.id, r.no)] = 1; }); });
    (list || books()).forEach(function (b) { if (b.status === 'confirmed') act[b.id] = b; });
    return A.all('housing').map(function (h) { h.id = String(h.id); h.building = String(h.building); h.room = String(h.room); return h; })
      .filter(function (h) { return (act[h.id] || (isStaff(h.id) && h.name)) && ok[roomKey(h.building, h.room)]; });
  }
  function saveHousing(rows, L, list) {
    var by = {}; (list || books()).forEach(function (b) { by[b.id] = b; });
    var order = {}, i = 0; L.buildings.forEach(function (b) { b.rooms.forEach(function (r) { order[roomKey(b.id, r.no)] = i++; }); });
    var bn = {}; L.buildings.forEach(function (b) { bn[b.id] = b.name; });
    rows.sort(function (a, b) { return (order[roomKey(a.building, a.room)] - order[roomKey(b.building, b.room)]) || (Number(a.id) - Number(b.id)); });
    // المبنى والأوضة جنب كل حجز في Confirmed
    if (A.setBookingRooms) { var mp = {}; rows.forEach(function (h) { mp[h.id] = [bn[h.building] || '', h.room]; }); A.setBookingRooms(mp); }
    A.replaceAll('housing', rows.map(function (h) { var b = by[h.id] || {}; return { id: h.id, name: b.name || h.name, church: isStaff(h.id) ? 'خادم' : (b.church || h.church), building: h.building, room: h.room, at: h.at, by: h.by, buildingName: bn[h.building] }; }));
  }
  // بعد إلغاء/مسح حجز: اللي اتلغى يخرج من أوضته وعمود التسكين يتحدث
  function syncHousing() { try { var L = layout(); if (!L.buildings.length) return; var list = books(); saveHousing(placements(L, list), L, list); } catch (e) {} }
  function needRoom(L, building, room) {
    var b = L.buildings.filter(function (x) { return x.id === String(building); })[0]; if (!b) err('المبنى مش موجود');
    var r = b.rooms.filter(function (x) { return x.no === String(room); })[0]; if (!r) err('الأوضة مش موجودة');
    return { b: b, r: r };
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

    // ---------- لينك التسجيل الذاتي (الشاب اللي دفع بيسجل نفسه، والخادم بيأكد) ----------
    linkInfo: function (d) {
      var x = linkUser(d.code), s = settings(), dl = allowedDio(x);
      return { title: s.title, subtitle: s.subtitle, open: !!s.open, servant: x.name, feeBus: s.feeBus, feeSelf: s.feeSelf, regions: REGIONS,
               dioceses: REGIONS.map(function (r) { return { k: r.k, n: r.n, list: dl.filter(function (c) { return dioRegion(c, s) === r.k; }) }; }).filter(function (g) { return g.list.length; }) };
    },
    linkSubmit: function (d) {
      var x = linkUser(d.code), s = settings();
      if (!s.open) err('الحجز مقفول دلوقتي');
      if (str(d.website)) return { ok: true, servant: x.name }; // فخ للسبام
      var church = str(d.church, 120), dl = allowedDio(x);
      if (dl.indexOf(church) < 0) err('اختار الإبراشية');
      var b = clean({ name: d.name, phone: d.phone, church: church, region: dioRegion(church, s), bus: d.bus, pay: d.pay, gender: d.gender });
      if (b.name.split(/\s+/).length < 2) err('اكتب اسمك بالكامل (الاسم الأول واسم الأب على الأقل)');
      var bk = books().filter(function (y) { return y.phone === b.phone && y.status !== 'cancelled'; })[0];
      if (bk) err('الرقم ده متسجل خلاص في المؤتمر — السيريال بتاعك ' + bk.id);
      var all = reqs(), pend = all.filter(function (r) { return r.phone === b.phone && r.status === 'pending'; })[0];
      if (pend) err('انت بعت طلبك قبل كده وهو مستني تأكيد ' + (findUser(pend.servant) || {}).name + ' — مش محتاج تبعته تاني');
      if (all.filter(function (r) { return r.servant === x.username && r.status === 'pending'; }).length >= 300) err('فيه طلبات كتير مستنية — كلم الخادم بتاعك');
      var img = function (v, what) { v = String(v || ''); if (!v) err('ارفع ' + what); if (v.length > 4000000 || !/^[A-Za-z0-9+\/=]+$/.test(v)) err(what + ' كبيرة أو مش صورة — جرّب صورة تانية'); return v; };
      var rec = A.saveFile ? img(d.receipt, 'صورة إيصال الدفع') : '', idc = A.saveFile ? img(d.idCard, 'صورة البطاقة') : '';
      var r = { id: newCode().slice(0, 8), at: A.now(), servant: x.username, name: b.name, phone: b.phone, church: b.church, region: b.region, bus: b.bus, pay: b.pay, status: 'pending', bookingId: '', handledAt: '', handledBy: '', note: '', receipt: '', idCard: '', gender: b.gender };
      if (A.saveFile) {
        var base = b.name + ' - ' + b.phone;
        r.receipt = A.saveFile(x.name, base + ' - إيصال.jpg', rec); r.idCard = A.saveFile(x.name, base + ' - بطاقة.jpg', idc);
      }
      A.insert('requests', r); log('لينك ' + x.username, 'طلب تسجيل من اللينك', '', r.name + ' — ' + r.phone);
      return { ok: true, servant: x.name, price: priceOf(r.bus) };
    },
    linkStatus: function (d) {
      var x = linkUser(d.code), p = coreNormPhone(d.phone);
      if (!/^01[0125]\d{8}$/.test(p)) err('اكتب رقم الموبايل اللي سجلت بيه');
      var bk = books().filter(function (y) { return y.phone === p && y.status !== 'cancelled'; })[0];
      if (bk) return { status: 'confirmed', id: bk.id, name: bk.name, waitlist: bk.status === 'waitlist' };
      var r = reqs().filter(function (y) { return y.phone === p && y.servant === x.username; }).pop();
      if (!r) return { status: 'none' };
      return { status: r.status, name: r.name, note: r.status === 'rejected' ? r.note : '' };
    },
    reqList: function (d, u) {
      if (u.role !== 'admin' && !hasLink(u)) err('اللينك مش متفعّل ليك — كلم الأدمن');
      var names = {}; users().forEach(function (y) { names[y.username] = y.name; });
      var byPhone = {}; books().forEach(function (b) { if (b.status !== 'cancelled') byPhone[b.phone] = b; });
      var list = reqs().filter(function (r) { return u.role === 'admin' || r.servant === u.username; }).map(function (r) {
        var o = reqOut(r, names), b = r.status === 'pending' && byPhone[r.phone]; if (b) o.dupOf = { id: b.id, name: b.name }; return o; });
      return { list: list.reverse(), selfReg: !!settings().selfReg };
    },
    // ---------- التسكين (للأدمن) ----------
    houseData: function (d, u) {
      needView(u);
      var list = books(), L = layout();
      return { layout: L, placed: placements(L, list).map(function (h) { return isStaff(h.id) ? { id: h.id, building: h.building, room: h.room, name: h.name, staff: true } : { id: h.id, building: h.building, room: h.room }; }),
        people: list.filter(function (b) { return b.status === 'confirmed'; }).map(function (b) { return { id: b.id, name: b.name, church: b.church, region: b.region, bus: b.bus, servant: b.servant, gender: b.gender }; }) };
    },
    houseLayout: function (d, u) {
      needAdmin(u);
      var seenB = {}, bl = (Array.isArray(d.buildings) ? d.buildings : []).slice(0, 20).map(function (b, i) {
        var name = str(b.name, 60) || ('مبنى ' + (i + 1)), id = str(b.id, 20) || ('b' + A.uuid().slice(0, 6));
        if (seenB[id]) id = 'b' + A.uuid().slice(0, 6); seenB[id] = 1;
        var seen = {}, rooms = (b.rooms || []).slice(0, 800).map(function (r) { return { no: str(r.no, 20), beds: Math.max(1, Math.min(50, Math.round(Number(r.beds) || 0))) }; })
          .filter(function (r) { if (!r.no) return false; if (seen[r.no]) err('رقم الأوضة ' + r.no + ' متكرر في ' + name); seen[r.no] = 1; return true; });
        return { id: id, name: name, kind: HOUSE_KIND[b.kind] ? b.kind : '', rooms: rooms };
      });
      var old = layout(), L = { published: old.published, lookupCode: old.lookupCode, buildings: bl }, list = books();
      // لو أوضة اتشالت أو صغرت وفيها ناس → امنع
      var cnt = {}; placements(old, list).forEach(function (h) { var k = roomKey(h.building, h.room); cnt[k] = (cnt[k] || 0) + 1; });
      var cap = {}; bl.forEach(function (b) { b.rooms.forEach(function (r) { cap[roomKey(b.id, r.no)] = r.beds; }); });
      for (var k in cnt) { if (!(k in cap)) err('الأوضة ' + k.split('|')[1] + ' فيها ' + cnt[k] + ' متسكنين — شيلهم الأول قبل ما تمسحها'); if (cnt[k] > cap[k]) err('الأوضة ' + k.split('|')[1] + ' فيها ' + cnt[k] + ' متسكنين وانت خليت سراريرها ' + cap[k]); }
      var keep = placements(old, list); A.setHousing(L); saveHousing(keep, L, list);
      var beds = 0, rooms = 0; bl.forEach(function (b) { rooms += b.rooms.length; b.rooms.forEach(function (r) { beds += r.beds; }); });
      log(u.username, 'تعديل المباني والغرف', '', bl.length + ' مبنى · ' + rooms + ' أوضة · ' + beds + ' سرير');
      return {};
    },
    houseAssign: function (d, u) {
      needAdmin(u);
      var L = layout(), x = needRoom(L, d.building, d.room), list = books(), act = {};
      list.forEach(function (b) { if (b.status === 'confirmed') act[b.id] = b; });
      var ids = (Array.isArray(d.ids) ? d.ids : []).map(String).filter(function (id, i, a) { return a.indexOf(id) === i; });
      if (!ids.length) err('اختار الشباب الأول');
      ids.forEach(function (id) {
        if (isStaff(id)) { if (x.b.kind !== 's') err('الخدام بيتسكنوا في أماكن الخدام بس'); return; }
        var p = act[id]; if (!p) err('سيريال ' + id + ' مش حجز مؤكد');
        if (x.b.kind === 's') err(x.b.name + ' للخدام — بتكتب أسماءهم فيها بإيدك');
        if (x.b.kind === 'm' || x.b.kind === 'f') {
          if (!p.gender) err(p.name + ' مش متحدد نوعه — حدده الأول');
          if (p.gender !== x.b.kind) err(x.b.name + ' ' + HOUSE_KIND[x.b.kind] + ' — ' + p.name + ' ' + GENDER[p.gender]);
        }
      });
      var all = placements(L, list), staffName = {}; all.forEach(function (h) { if (isStaff(h.id)) staffName[h.id] = h.name; });
      ids.forEach(function (id) { if (isStaff(id) && !staffName[id]) err('الخادم ده مش موجود'); });
      var rows = all.filter(function (h) { return ids.indexOf(h.id) < 0; });
      var inRoom = rows.filter(function (h) { return h.building === x.b.id && h.room === x.r.no; }).length;
      if (inRoom + ids.length > x.r.beds) err('أوضة ' + x.r.no + ' فاضل فيها ' + Math.max(0, x.r.beds - inRoom) + ' سرير بس، وانت اخترت ' + ids.length);
      var now = A.now(); ids.forEach(function (id) { rows.push({ id: id, name: staffName[id] || '', building: x.b.id, room: x.r.no, at: now, by: u.username }); });
      saveHousing(rows, L, list); log(u.username, 'تسكين', '', x.b.name + ' أوضة ' + x.r.no + ': ' + ids.join('، '));
      return {};
    },
    // كتابة أسماء خدام في أوضة
    houseStaff: function (d, u) {
      needAdmin(u);
      var L = layout(), x = needRoom(L, d.building, d.room), list = books();
      if (x.b.kind !== 's') err('أسماء الخدام بتتكتب في أماكن الخدام بس — حدد المكان ده «خدام» من المباني والغرف');
      var names = (Array.isArray(d.names) ? d.names : []).map(function (n) { return str(n, 80); }).filter(Boolean).slice(0, 30);
      if (!names.length) err('اكتب اسم الخادم');
      var rows = placements(L, list), inRoom = rows.filter(function (h) { return h.building === x.b.id && h.room === x.r.no; }).length;
      if (inRoom + names.length > x.r.beds) err('أوضة ' + x.r.no + ' فاضل فيها ' + Math.max(0, x.r.beds - inRoom) + ' سرير بس');
      var now = A.now(); names.forEach(function (n) { rows.push({ id: 'خ' + newCode().slice(0, 5), name: n, building: x.b.id, room: x.r.no, at: now, by: u.username }); });
      saveHousing(rows, L, list); log(u.username, 'تسكين خدام', '', x.b.name + ' أوضة ' + x.r.no + ': ' + names.join('، '));
      return {};
    },
    // تحديد النوع لمجموعة حجوزات مرة واحدة (للحجوزات القديمة اللي من غير نوع)
    setGender: function (d, u) {
      needAdmin(u);
      var g = genderOf(d.gender); if (!g) err('اختار ذكر ولا أنثى');
      var ids = (Array.isArray(d.ids) ? d.ids : []).map(String), list = books(), n = 0, now = A.now();
      list.forEach(function (b) { if (ids.indexOf(b.id) >= 0 && b.gender !== g) { b.gender = g; b.updatedAt = now; b.updatedBy = u.username; A.update('bookings', 'id', b.id, b); n++; } });
      log(u.username, 'تحديد النوع: ' + GENDER[g], '', n + ' حجز'); return { changed: n };
    },
    houseUnassign: function (d, u) {
      needAdmin(u);
      var L = layout(), list = books(), ids = (Array.isArray(d.ids) ? d.ids : []).map(String);
      saveHousing(placements(L, list).filter(function (h) { return ids.indexOf(h.id) < 0; }), L, list);
      log(u.username, 'إلغاء تسكين', '', ids.join('، ')); return {};
    },
    // تسكين تلقائي: كل إبراشية مع بعض قد ما ينفع
    houseAuto: function (d, u) {
      needAdmin(u);
      var L = layout(), list = books(), rows = placements(L, list), done = {}, now = A.now();
      rows.forEach(function (h) { done[h.id] = 1; });
      var want = Array.isArray(d.ids) && d.ids.length ? d.ids.map(String) : null;
      var people = list.filter(function (b) { return b.status === 'confirmed' && !done[b.id] && (!want || want.indexOf(b.id) >= 0); });
      var only = d.building ? String(d.building) : '';
      var rooms = []; L.buildings.forEach(function (b) { if (only && b.id !== only) return; if (b.kind === 's') return; b.rooms.forEach(function (r) { rooms.push({ b: b.id, kind: b.kind, no: r.no, beds: r.beds, used: 0, ch: {} }); }); });
      var noG = people.filter(function (b) { return !b.gender; }).length; people = people.filter(function (b) { return b.gender; });
      var idx = {}; rooms.forEach(function (r) { idx[roomKey(r.b, r.no)] = r; });
      var chOf = {}; list.forEach(function (b) { chOf[b.id] = b.church; });
      rows.forEach(function (h) { var r = idx[roomKey(h.building, h.room)]; if (r) { r.used++; r.ch[chOf[h.id]] = 1; } });
      var groups = {}; people.forEach(function (b) { var g = b.gender + '|' + b.church; (groups[g] = groups[g] || []).push(b); });
      var keys = Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length; }), placed = 0;
      keys.forEach(function (gk) {
        var gen = gk.split('|')[0], ch = gk.slice(2);
        groups[gk].sort(function (a, b) { return Number(a.id) - Number(b.id); }).forEach(function (b) {
          var free = function (r) { return r.used < r.beds && (!r.kind || r.kind === gen); };
          var r = rooms.filter(function (r) { return free(r) && r.ch[ch]; })[0] || rooms.filter(function (r) { return free(r) && r.used === 0; })[0] || rooms.filter(free)[0];
          if (!r) return;
          r.used++; r.ch[ch] = 1; rows.push({ id: b.id, building: r.b, room: r.no, at: now, by: u.username }); placed++;
        });
      });
      saveHousing(rows, L, list); log(u.username, 'تسكين تلقائي', '', placed + ' شاب');
      return { placed: placed, left: people.length - placed, noGender: noG };
    },
    housePublish: function (d, u) {
      needAdmin(u);
      var L = layout(); L.published = !!d.on; A.setHousing(L);
      log(u.username, L.published ? 'إعلان التسكين للشباب' : 'إخفاء التسكين'); return { published: L.published };
    },
    gatherSave: function (d, u) {
      needAdmin(u);
      A.setKV('gather', { regions: d.regions || {}, dioceses: d.dioceses || {} });
      var g = gatherCfg(); log(u.username, 'تعديل أماكن التجمع', '', Object.keys(g.regions).length + ' منطقة · ' + Object.keys(g.dioceses).length + ' إبراشية');
      return { gather: g };
    },
    // لينك البحث للشباب (بالموبايل أو بالاسم): يعمل لينك جديد أو يوقفه
    houseLink: function (d, u) {
      needAdmin(u);
      var L = layout(); L.lookupCode = d.off ? '' : newCode(); A.setHousing(L);
      log(u.username, d.off ? 'وقف لينك البحث للشباب' : 'لينك بحث جديد للشباب'); return { lookupCode: L.lookupCode };
    },
    // الشاب بيدوّر برقم موبايله أو اسمه → السيريال (والتسكين لو اتعلن)
    findMe: function (d) {
      var s = settings(), L = layout(), code = String(d.code || '').trim().toLowerCase();
      if (!L.lookupCode || code !== L.lookupCode) err('اللينك ده مش شغال — اطلب اللينك الجديد من الخدام');
      var base = { title: s.title, subtitle: s.subtitle, published: L.published };
      var q = str(d.q, 80); if (!q) return base;
      var norm = function (t) { return String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase(); };
      var list = books().filter(function (b) { return b.status !== 'cancelled'; }), p = coreNormPhone(q), found;
      if (/^01[0125]\d{8}$/.test(p)) found = list.filter(function (b) { return b.phone === p; });
      else {
        var nq = norm(q.replace(/[0-9٠-٩]/g, ''));
        if (nq.split(' ').length < 2 || nq.length < 5) err('اكتب اسمك الأول واسم الأب على الأقل، أو رقم موبايلك');
        found = list.filter(function (b) { var n = norm(b.name); return n === nq || n.indexOf(nq + ' ') === 0 || n.indexOf(' ' + nq + ' ') >= 0 || n.slice(-nq.length - 1) === ' ' + nq; });
        if (found.length > 5) return Object.assign(base, { many: found.length });
      }
      var rows = L.published ? placements(L, books()) : [], at = {}; rows.forEach(function (h) { at[h.id] = h; });
      var bn = {}; L.buildings.forEach(function (b) { bn[b.id] = b.name; });
      var gc = gatherCfg();
      return Object.assign(base, { results: found.map(function (b) {
        var h = at[b.id], g = gatherOf(b, gc);
        return { id: b.id, name: b.name, church: b.church, waitlist: b.status === 'waitlist', phone: b.phone.slice(0, 3) + '•••••' + b.phone.slice(-3),
                 building: h ? bn[h.building] : '', room: h ? h.room : '', bus: b.bus === 'bus', gather: g };
      }) });
    },
    // الشاب بيدوّر بالسيريال
    roomLookup: function (d) {
      var s = settings(), L = layout();
      if (!L.published) return { title: s.title, published: false };
      var id = String(d.id || '').replace(/[٠-٩]/g, function (x) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(x); }).replace(/\D/g, '');
      if (!id) return { title: s.title, published: true };
      var list = books(), b = list.filter(function (x) { return x.id === id && x.status === 'confirmed'; })[0];
      if (!b) return { title: s.title, published: true, notFound: true };
      var rows = placements(L, list), h = rows.filter(function (x) { return x.id === id; })[0];
      var g = gatherOf(b);
      if (!h) return { title: s.title, published: true, id: id, name: b.name, none: true, gather: g };
      var x = needRoom(L, h.building, h.room), names = {}; list.forEach(function (y) { names[y.id] = y.name; }); rows.forEach(function (y) { if (isStaff(y.id)) names[y.id] = y.name; });
      var first2 = function (n) { return String(n || '').split(/\s+/).slice(0, 2).join(' '); };
      return { title: s.title, published: true, id: id, name: b.name, building: x.b.name, room: x.r.no, beds: x.r.beds, gather: g,
               mates: rows.filter(function (y) { return y.building === h.building && y.room === h.room && y.id !== id; }).map(function (y) { return first2(names[y.id]); }) };
    },

    // صورة الإيصال أو البطاقة (من Drive) — للخادم صاحب الطلب أو الأدمن بس
    reqImage: function (d, u) {
      if (u.role === 'viewer') err('حسابك مشاهدة بس');
      var r = reqs().filter(function (x) { return x.id === String(d.id); })[0]; if (!r) err('الطلب مش موجود');
      if (u.role !== 'admin' && r.servant !== u.username) err('الطلب ده مش بتاعك');
      var url = d.kind === 'idCard' ? r.idCard : r.receipt; if (!url || !A.readFile) err('مفيش صورة');
      var f = A.readFile(url); return { b64: f.b64, mime: f.mime, url: u.role === 'admin' ? url : '' };
    },
    reqConfirm: function (d, u) {
      if (u.role === 'viewer') err('حسابك مشاهدة بس');
      var r = findReq(d.id, u), s = settings();
      if (!s.open && u.role !== 'admin') err('الحجز مقفول دلوقتي');
      var b = clean({ name: d.name || r.name, phone: d.phone || r.phone, church: r.church, region: dioRegion(r.church, s) || r.region, bus: d.bus || r.bus, pay: d.pay || r.pay, gender: d.gender || r.gender });
      var nb = createBooking(b, r.servant, null, null, u.username, 'تأكيد تسجيل من اللينك');
      r.status = 'confirmed'; r.bookingId = nb.id; r.handledAt = A.now(); r.handledBy = u.username; r.name = nb.name; r.phone = nb.phone; r.bus = nb.bus; r.pay = nb.pay; r.gender = nb.gender;
      A.update('requests', 'id', r.id, r);
      return { booking: nb };
    },
    reqReject: function (d, u) {
      if (u.role === 'viewer') err('حسابك مشاهدة بس');
      var r = findReq(d.id, u);
      r.status = 'rejected'; r.handledAt = A.now(); r.handledBy = u.username; r.note = str(d.reason, 200);
      A.update('requests', 'id', r.id, r); log(u.username, 'رفض طلب من اللينك', '', r.name + (r.note ? ' — ' + r.note : ''));
      return {};
    },
    // لينك جديد (القديم بيبطل) — للخادم نفسه أو الأدمن
    linkReset: function (d, u) {
      var x = d.username && u.role === 'admin' ? findUser(d.username) : u;
      if (!x || !hasLink(x)) err('اللينك مش متفعّل');
      x.linkCode = newCode(); A.update('users', 'username', x.username, x); log(u.username, 'لينك تسجيل جديد', x.username, x.name);
      return { linkCode: x.linkCode };
    },

    boot: function (d, u) {
      var list = books(), res = { user: pub(u), settings: settings(), regions: REGIONS, stats: stats(list) };
      if (A.attendance) { var at = A.attendance(), n = 0; for (var k in at.buses) n += (at.buses[k] || []).length; res.stats.busIn = n; res.stats.selfIn = (at.house || []).length; }
      if (u.role === 'admin' || u.role === 'viewer') { res.bookings = list; res.users = users().map(pub).map(function (x) { if (u.role === 'viewer') x.linkCode = ''; return x; }); try { res.onlinePending = onlineItems().filter(function (o) { return o.waiting; }).length; } catch (e) { res.onlinePending = 0; } }
      else res.bookings = list.filter(function (b) { return b.servant === u.username; });
      if (u.role === 'admin' && A.driveUrl) { try { res.driveUrl = A.driveUrl(); } catch (e) {} }
      if (u.role === 'admin' && A.getKV) { res.gather = gatherCfg(); }
      if (settings().selfReg && (u.role === 'admin' || hasLink(u))) { try { res.reqPending = reqs().filter(function (r) { return r.status === 'pending' && (u.role === 'admin' || r.servant === u.username); }).length; } catch (e) { res.reqPending = 0; } }
      return res;
    },

    add: function (d, u) {
      if (u.role === 'viewer') err('حسابك مشاهدة بس — مش مسموحلك تسجّل');
      var s = settings();
      if (!s.open && u.role !== 'admin') err('الحجز مقفول حالياً، كلم الأدمن');
      var al = allowedDio(u);
      if (al) {
        if (!al.length) err('الأدمن لسه ما حددلكش إبراشيات — كلمه');
        if (al.indexOf(String(d.church || '')) < 0) err('مسموحلك تسجّل للإبراشيات اللي الأدمن حددهالك بس');
      }
      if (d.church && dioRegion(d.church)) d.region = dioRegion(d.church); // المنطقة من الإبراشية
      var b = clean(d);
      return { booking: createBooking(b, u.username, u.role === 'admin' && STATUS[d.status] ? d.status : '', null, u.username) };
    },

    // تسجيل مجموعة: نفس الإبراشية، وكل واحد بيتحفظ لوحده (اللي فيه مشكلة بيترجع والباقي بيتسجل) بسيريالات ورا بعض
    addGroup: function (d, u) {
      if (u.role === 'viewer') err('حسابك مشاهدة بس — مش مسموحلك تسجّل');
      var s = settings();
      if (!s.open && u.role !== 'admin') err('الحجز مقفول حالياً، كلم الأدمن');
      var rows = Array.isArray(d.rows) ? d.rows : [];
      if (!rows.length) err('اكتب شاب واحد على الأقل');
      if (rows.length > 40) err('أقصى عدد في المرة الواحدة 40 — قسّمهم');
      var al = allowedDio(u);
      if (al) {
        if (!al.length) err('الأدمن لسه ما حددلكش إبراشيات — كلمه');
        if (al.indexOf(String(d.church || '')) < 0) err('مسموحلك تسجّل للإبراشيات اللي الأدمن حددهالك بس');
      }
      var region = dioRegion(d.church) || d.region;
      var list = books(), m = s.serialStart - 1, conf = {}, seen = {}, saved = [], failed = [], toInsert = [];
      list.forEach(function (b) { var n = Number(b.id); if (n > m) m = n; if (b.status === 'confirmed') conf[b.region] = (conf[b.region] || 0) + 1; });
      var byPhone = {}; list.forEach(function (b) { if (b.status !== 'cancelled') byPhone[b.phone] = b; });
      rows.forEach(function (r, i) {
        try {
          var b = clean({ name: r.name, phone: r.phone, church: d.church, region: region, bus: r.bus || d.bus, pay: r.pay || d.pay, gender: r.gender || d.gender });
          var x = byPhone[b.phone]; if (x) err('متسجل قبل كده باسم ' + x.name + ' (سيريال ' + x.id + ')');
          if (seen[b.phone]) err('نفس رقم ' + seen[b.phone].name + ' اللي في المجموعة (سيريال ' + seen[b.phone].id + ')');
          var cap = s.caps[b.region] || 0;
          b.status = !cap || (conf[b.region] || 0) < cap ? 'confirmed' : 'waitlist';
          if (b.status === 'confirmed') conf[b.region] = (conf[b.region] || 0) + 1;
          b.price = priceOf(b.bus, s); b.paid = b.price;
          b.id = String(++m); b.createdAt = A.now(); b.servant = u.username; b.updatedAt = ''; b.updatedBy = ''; b.cancelReason = ''; b.refund = 0;
          seen[b.phone] = b; toInsert.push(b); saved.push({ i: i, booking: b });
        } catch (e) { failed.push({ i: i, error: e && e.msg ? e.msg : String(e) }); }
      });
      if (toInsert.length) {
        if (A.insertMany) A.insertMany('bookings', toInsert); else toInsert.forEach(function (b) { A.insert('bookings', b); });
        log(u.username, 'تسجيل مجموعة', toInsert[0].id + (toInsert.length > 1 ? '–' + toInsert[toInsert.length - 1].id : ''), toInsert.length + ' شاب — ' + toInsert[0].church);
      }
      return { saved: saved, failed: failed };
    },

    update: function (d, u) {
      needAdmin(u);
      var list = books(), old = findBook(list, d.id), b = clean(d, true), changes = [];
      if (!b.gender) b.gender = old.gender || '';
      dup(list, b.phone, old.id);
      var status = STATUS[d.status] ? d.status : old.status;
      if (status === 'waitlist' && old.status !== 'waitlist') {
        var orec = A.all('online').filter(function (o) { return String(o.bookingId) === String(old.id); })[0];
        if (orec) { unconfirmOnline(orec, old, u.username); return { booking: null, backToPay: true, name: old.name }; }
      }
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
      if (old.status === 'confirmed' && (status !== 'confirmed' || old.region !== nb.region)) { list = books(); p = promote(list, old.region, u.username, old.id); }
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
      syncHousing();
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
      syncHousing();
      return {};
    },

    userSave: function (d, u) {
      needAdmin(u);
      var role = ROLES[d.role] ? d.role : 'servant', region = str(d.region, 20);
      if (region && region !== 'all' && !REGIONS.some(function (r) { return r.k === region; })) err('منطقة غير معروفة');
      var dios = [];
      if (role === 'servant') {
        var st = settings(), seenD = {};
        dios = (Array.isArray(d.dioceses) ? d.dioceses : []).map(function (x) { return str(x, 60); }).filter(function (x) { if (!x || seenD[x] || !dioRegion(x, st)) return false; seenD[x] = 1; return true; });
        if (!dios.length && region && region !== 'all') dios = (st.dioceses[region] || []).slice();
        if (!dios.length) err('اختار إبراشية واحدة على الأقل للخادم');
        var regs = {}; dios.forEach(function (x) { regs[dioRegion(x, st)] = 1; });
        region = Object.keys(regs).length === 1 ? Object.keys(regs)[0] : 'all';
      }
      if (role !== 'servant') region = 'all';
      if (role === 'viewer') d.checkin = false;
      if (d.isNew) {
        if (!/^[a-zA-Z0-9_.]{3,30}$/.test(String(d.username || ''))) err('اسم المستخدم لازم يكون 3 حروف إنجليزي أو أرقام على الأقل، من غير مسافات');
        if (findUser(d.username)) err('اسم المستخدم ده موجود قبل كده');
        if (String(d.password || '').length < 6) err('كلمة السر لازم تكون 6 حروف أو أرقام على الأقل');
        if (!str(d.name)) err('اكتب اسم الخادم');
        var nu = newUser({ username: d.username, name: d.name, role: role, region: region, password: d.password }); nu.checkin = d.checkin === true; nu.dioceses = dios;
        nu.selfLink = role === 'servant' && d.selfLink === true; nu.linkCode = nu.selfLink ? newCode() : '';
        A.insert('users', nu); if (A.userChanged) A.userChanged(nu); log(u.username, 'إضافة مستخدم', nu.username, nu.name + ' — ' + ROLES[role]);
        return { user: pub(nu) };
      }
      var x = findUser(d.username); if (!x) err('المستخدم مش موجود');
      var active = d.active !== false;
      if (x.username === u.username && (role !== 'admin' || !active)) err('مينفعش تشيل صلاحية الأدمن من نفسك أو توقف حسابك');
      x.name = str(d.name, 80) || x.name; x.role = role; x.region = region; x.active = active; x.checkin = d.checkin === true; x.dioceses = dios;
      x.selfLink = role === 'servant' && d.selfLink === true; if (x.selfLink && !x.linkCode) x.linkCode = newCode();
      A.update('users', 'username', x.username, x); if (A.userChanged) A.userChanged(x); log(u.username, 'تعديل مستخدم', x.username, x.name + ' — ' + ROLES[role] + (active ? '' : ' (موقوف)') + (x.checkin ? ' + الحضور' : ''));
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
      var s = { title: str(d.title, 100) || DEFAULT_SETTINGS.title, subtitle: str(d.subtitle, 200), open: !!d.open, fee: 0, feeBus: Math.max(0, Math.round(Number(d.feeBus) || 0)), feeSelf: Math.max(0, Math.round(Number(d.feeSelf) || 0)), serialStart: Math.max(1, Math.round(Number(d.serialStart) || 1)), busCount: Math.min(30, Math.max(1, Math.round(Number(d.busCount) || 8))), busCap: Math.min(150, Math.max(1, Math.round(Number(d.busCap) || 50))), formUrl: str(d.formUrl, 300), onlineMsg: str(d.onlineMsg, 1500) || DEFAULT_SETTINGS.onlineMsg, payMsg: str(d.payMsg, 1500), formPdf: /^https?:\/\//.test(String(d.formPdf || '')) ? str(d.formPdf, 300) : DEFAULT_SETTINGS.formPdf, selfReg: !!d.selfReg, caps: caps, dioceses: {} };
      REGIONS.forEach(function (r) {
        var seen = {}, arr = (d.dioceses && d.dioceses[r.k]) || [];
        s.dioceses[r.k] = arr.map(function (x) { return str(x, 60); }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; });
        if (!s.dioceses[r.k].length) err('لازم يبقى فيه إبراشية واحدة على الأقل في ' + r.n);
      });
      A.setSettings(s); _settings = null; if (A.settingsChanged) A.settingsChanged(settings()); log(u.username, 'تعديل الإعدادات', '', (s.open ? 'الحجز مفتوح' : 'الحجز مقفول'));
      return { settings: settings() };
    },

    // ---------- تسجيل الـ Online (فورم طاليتشو) ----------
    onlineList: function (d, u) {
      needAdmin(u);
      var items = onlineItems();
      if (!items) return { configured: false };
      return { configured: true, list: items.reverse() };
    },
    onlineConfirm: function (d, u) {
      needAdmin(u);
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود في شيت الفورم');
      if (r.confirmed) err('الطلب ده اتأكد قبل كده (سيريال ' + r.bookingId + ')');
      var b = clean({ name: r.name, phone: r.phone, church: d.church, region: d.region, bus: d.bus || r.bus, pay: d.pay, gender: d.gender || r.gender });
      if ((settings().dioceses[b.region] || []).indexOf(b.church) < 0) err('اختار الإبراشية');
      // السعر دايماً من الإعدادات (المبلغ اللي في الفورم ممكن يكون بسعر قديم)
      var owner = findUser(ONLINE_OWNER) ? ONLINE_OWNER : u.username;
      var nb = createBooking(b, owner, '', d.paid, u.username, 'تأكيد حجز أونلاين ' + r.code, null);
      A.insert('online', { code: r.code, bookingId: nb.id, confirmedAt: A.now(), confirmedBy: u.username, paid: nb.paid, pay: nb.pay, name: nb.name, phone: nb.phone });
      try { A.formUpdate(settings().formUrl, r.code, { status: FORM_STATUS.CONFIRMED, paid: true, amount: nb.paid, note: 'سيريال ' + nb.id }); } catch (e) {}
      return { booking: nb };
    },
    onlineReject: function (d, u) {
      needAdmin(u);
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود');
      if (r.confirmed) err('الطلب ده اتأكد واتحول لحجز — الغيه من الحجوزات');
      A.formUpdate(settings().formUrl, r.code, { status: FORM_STATUS.REJECTED, note: str(d.reason, 200) || 'اترفض من الأدمن' });
      log(u.username, 'رفض طلب أونلاين', r.code, r.name + (d.reason ? ' — ' + d.reason : ''));
      return {};
    },

    // المرحلة الأولى: البطاقة والكارنيه تمام → «مستني الدفع» (وبعدها الاستمارة على الواتساب)
    onlineApprove: function (d, u) {
      needAdmin(u);
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود');
      if (r.confirmed) err('الطلب ده اتأكد قبل كده');
      A.formUpdate(settings().formUrl, r.code, { status: FORM_STATUS.FORM, note: 'البطاقة والكارنيه تمام ✓' });
      log(u.username, 'أونلاين: البيانات تمام (مستني الاستمارة)', r.code, r.name);
      return {};
    },
    onlineUnconfirm: function (d, u) {
      needAdmin(u);
      var rec = A.all('online').filter(function (o) { return String(o.code) === String(d.code); })[0]; if (!rec) err('الطلب ده مش متأكد');
      var b = books().filter(function (x) { return String(x.id) === String(rec.bookingId); })[0];
      unconfirmOnline(rec, b, u.username);
      return {};
    },
    // نقل طلب أونلاين بين «مستني الاستمارة» و«مستني الدفع»
    onlineStage: function (d, u) {
      needAdmin(u);
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود');
      if (r.confirmed) err('الطلب ده اتأكد قبل كده');
      var toPay = d.to === 'pay';
      A.formUpdate(settings().formUrl, r.code, { status: toPay ? FORM_STATUS.PAY : FORM_STATUS.FORM, note: toPay ? 'الاستمارة المختومة وصلت ✓' : 'رجع لمستني الاستمارة' });
      log(u.username, toPay ? 'أونلاين: الاستمارة وصلت (مستني الدفع)' : 'أونلاين: رجع لمستني الاستمارة', r.code, r.name);
      return {};
    },
    // اتبعتله الاستمارة على الواتساب → «اتواصلنا؟» في شيت الفورم
    onlineContacted: function (d, u) {
      needAdmin(u);
      A.formUpdate(settings().formUrl, String(d.code || ''), { contacted: true });
      log(u.username, 'بعت استمارة أونلاين على الواتساب', String(d.code || ''), '');
      return {};
    },
    // تغيير المواصلات لطلب أونلاين قبل التأكيد (بيتكتب في شيت الفورم بالسعر الجديد)
    onlineSetBus: function (d, u) {
      needAdmin(u);
      if (!BUS[d.bus]) err('اختار باص ولا من غير باص');
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود');
      if (r.confirmed) err('الطلب ده اتأكد — عدّل المواصلات من الحجوزات');
      var fee = priceOf(d.bus), txt = (d.bus === 'bus' ? 'بالباص' : 'من غير باص') + ' (' + fee + ' جنيه)';
      A.formUpdate(settings().formUrl, r.code, { transport: txt, fee: fee, note: 'المواصلات اتغيرت لـ ' + BUS[d.bus] });
      log(u.username, 'أونلاين: تغيير المواصلات لـ ' + BUS[d.bus], r.code, r.name);
      return {};
    },
    // ترجيع طلب مرفوض/ملغي لـ «جديد» عشان تقرر فيه من الأول
    onlineReopen: function (d, u) {
      needAdmin(u);
      var items = onlineItems(); if (!items) err('حط رابط شيت الفورم في الإعدادات الأول');
      var r = items.filter(function (x) { return x.code === String(d.code); })[0]; if (!r) err('الطلب مش موجود');
      if (r.confirmed) err('الطلب ده اتأكد واتحول لحجز');
      A.formUpdate(settings().formUrl, r.code, { status: FORM_STATUS.NEW, note: 'رجّعه الأدمن للمراجعة' + (r.reason ? ' — قبل كده: ' + r.reason : '') });
      log(u.username, 'ترجيع طلب أونلاين للمراجعة', r.code, r.name);
      return {};
    },

    // ---------- الحضور يوم المؤتمر ----------
    // الحالة متخزنة في تابات Bus و House في الشيت (مش في Confirmed)، عشان الخدام يقدروا يشتغلوا من الشيت لو التطبيق وقف
    checkinData: function (d, u) {
      if (!canCheckin(u)) err('مش معاك صلاحية تسجيل الحضور — كلم الأدمن');
      var s = settings(), att = attMap(), names = {};
      users().forEach(function (x) { names[x.username] = x.name; });
      var buses = []; for (var i = 1; i <= s.busCount; i++) buses.push({ no: i, cap: s.busCap, count: (att.buses[i] || []).length });
      return { buses: buses, houseCount: att.house.length, unknown: att.unknown,
        list: books().filter(function (b) { return b.status !== 'cancelled'; }).map(function (b) {
          var a = att.byId[b.id];
          return { id: b.id, name: b.name, phone: b.phone, church: b.church, region: b.region, bus: b.bus,
                   where: a ? a.where : '', busNo: a ? a.busNo : '', checkinAt: a ? (a.at || 'من الشيت') : '', checkinBy: a ? (names[a.by] || a.by || '') : '' };
        }) };
    },
    checkin: function (d, u) {
      if (!canCheckin(u)) err('مش معاك صلاحية تسجيل الحضور — كلم الأدمن');
      var b = findBook(books(), d.id), s = settings();
      if (b.status === 'cancelled') err('الحجز ده ملغي');
      var att = attMap(), a = att.byId[b.id], nm = function (x) { var y = findUser(x); return y ? y.name : x; };
      if (a) return { already: true, id: b.id, name: b.name, where: a.where, busNo: a.busNo, checkinAt: a.at || 'من الشيت', checkinBy: nm(a.by || '') };
      var rec = { id: b.id, at: A.now(), by: u.username };
      if (d.mode === 'bus') {
        var no = Math.round(Number(d.busNo));
        if (!(no >= 1 && no <= s.busCount)) err('اختار رقم الباص');
        if ((att.buses[no] || []).length >= s.busCap) err('باص ' + no + ' مليان (' + s.busCap + ')');
        A.attMark('bus', no, rec); log(u.username, 'ركب باص ' + no, b.id, b.name);
        return { already: false, id: b.id, name: b.name, where: 'bus', busNo: no, checkinAt: rec.at, checkinBy: u.name };
      }
      A.attMark('house', 0, rec); log(u.username, 'دخل البيت', b.id, b.name);
      return { already: false, id: b.id, name: b.name, where: 'house', busNo: '', checkinAt: rec.at, checkinBy: u.name };
    },
    uncheck: function (d, u) {
      needAdmin(u);
      var b = findBook(books(), d.id);
      A.attUnmark(b.id); log(u.username, 'إلغاء تسجيل حضور', b.id, b.name);
      return {};
    },

    log: function (d, u) { needAdmin(u); return { log: A.all('log').slice(-400).reverse() }; }
  };

  function regionName(k) { var r = REGIONS.filter(function (x) { return x.k === k; })[0]; return r ? r.n : k; }

  return {
    handle: function (req) {
      try {
        req = req || {};
        var fn = actions[req.action]; if (!fn) err('طلب غير معروف');
        var run = function () { var u = PUBLIC_ACTIONS[req.action] ? null : auth(req.token); return fn(req, u); };
        return { ok: true, data: WRITE_ACTIONS[req.action] ? A.lock(run) : run() };
      } catch (e) {
        return { ok: false, error: e && e.msg ? e.msg : 'حصل خطأ: ' + (e && e.message || e) };
      }
    },
    settingsForTabs: function () { return settings(); },
    ensureAdmin: function (username, password, name) {
      if (users().some(function (x) { return x.role === 'admin'; })) return false;
      A.insert('users', newUser({ username: username, name: name || 'الأدمن', role: 'admin', region: 'all', password: password }));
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
