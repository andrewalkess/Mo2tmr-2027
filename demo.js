/* ============================================================
   demo.js — وضع التجربة: بيشغّل النظام كله جوه المتصفح من غير سيرفر
   (بيشتغل لوحده لو API_URL في config.js فاضي)
   ============================================================ */
var Demo = (function () {
  var KEY = 'confDemo_v20';
  var db, FILES = {};
  try { FILES = JSON.parse(sessionStorage.getItem('confDemoFiles')) || {}; } catch (e) {}
  function load() { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!db) seed(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
  function now() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  var A = {
    all: function (t) { return JSON.parse(JSON.stringify(db[t] || [])); },
    insert: function (t, o) { (db[t] = db[t] || []).push(JSON.parse(JSON.stringify(o))); save(); },
    update: function (t, k, v, o) { var i = db[t].findIndex(function (x) { return String(x[k]).toLowerCase() === String(v).toLowerCase(); }); if (i < 0) throw { msg: 'مش موجود' }; db[t][i] = JSON.parse(JSON.stringify(o)); save(); },
    remove: function (t, k, v) { db[t] = db[t].filter(function (x) { return String(x[k]) !== String(v); }); save(); },
    getSettings: function () { return JSON.parse(JSON.stringify(db.settings)); },
    setSettings: function (s) { db.settings = JSON.parse(JSON.stringify(s)); save(); },
    tokenGet: function (t) { return db.tokens[t]; },
    tokenPut: function (t, u) { db.tokens[t] = u; save(); },
    tokenRemove: function (t) { delete db.tokens[t]; save(); },
    hash: hash,
    uuid: function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); },
    now: now,
    lock: function (fn) { return fn(); },
    saveFile: function (sub, name, b64) { var k = 'demo://' + Math.random().toString(36).slice(2); FILES[k] = b64; try { sessionStorage.setItem('confDemoFiles', JSON.stringify(FILES)); } catch (e) {} return k; },
    readFile: function (url) { if (!FILES[url]) throw { msg: 'في وضع التجربة الصور بتتمسح لما تعمل ريفريش' }; return { b64: FILES[url], mime: 'image/jpeg' }; },
    driveUrl: function () { return 'https://drive.google.com/'; },
    getHousing: function () { return JSON.parse(JSON.stringify(db.housingLayout || {})); },
    setHousing: function (h) { db.housingLayout = JSON.parse(JSON.stringify(h)); save(); },
    getKV: function (k) { return db.kv && db.kv[k] != null ? JSON.parse(JSON.stringify(db.kv[k])) : null; },
    setKV: function (k, v) { db.kv = db.kv || {}; db.kv[k] = JSON.parse(JSON.stringify(v)); save(); },
    replaceAll: function (t, objs) { db[t] = JSON.parse(JSON.stringify(objs)); save(); },
    formRows: function () { return JSON.parse(JSON.stringify(db.form || [])); },
    formUpdate: function (url, code, u) { (db.form || []).forEach(function (r) { if (r.code === code) { if (u.status) r.status = u.status; if (u.paid) r.paidFlag = true; if (u.unpaid) { r.paidFlag = false; r.paidAmount = ''; } if (u.amount !== undefined) r.paidAmount = u.amount; if (u.transport) r.transport = u.transport; if (u.fee !== undefined) r.fee = u.fee; if (u.note) r.notes = (r.notes ? r.notes + ' | ' : '') + u.note; } }); save(); },
    attendance: function () { db.att = db.att || { buses: {}, house: [] }; return JSON.parse(JSON.stringify(db.att)); },
    attMark: function (kind, no, rec) { db.att = db.att || { buses: {}, house: [] }; if (kind === 'bus') (db.att.buses[no] = db.att.buses[no] || []).push(rec); else db.att.house.push(rec); save(); },
    attUnmark: function (id) { var f = function (a) { return a.filter(function (e) { return String(e.id) !== String(id); }); }; for (var k in db.att.buses) db.att.buses[k] = f(db.att.buses[k]); db.att.house = f(db.att.house); save(); }
  };
  function seed() {
    db = { bookings: [], users: [], log: [], tokens: {}, settings: { title: 'مؤتمر الشباب 2027', subtitle: 'بيت المؤتمرات — 5 إلى 7 فبراير', open: true, selfReg: true, formUrl: 'demo', fee: 0, feeBus: 700, feeSelf: 500, caps: { cairo: 500, bahary: 220, qebly: 180 } } };
    var c = Core(A);
    c.ensureAdmin('admin', 'admin123');
    var srv = [['mina', 'مينا عادل', 'cairo'], ['george', 'جورج سمير', 'cairo'], ['marco', 'ماركو نبيل', 'cairo'], ['peter', 'بيتر رامي', 'bahary'], ['kirollos', 'كيرلس عماد', 'bahary'], ['abanoub', 'أبانوب فادي', 'qebly', 'servant', ['قنا', 'سوهاج و المنشاه و المراغة', 'المنصورة', 'الزقازيق']], ['samer', 'سامر (مشاهدة)', 'all', 'viewer']];
    srv.forEach(function (s) { db.users.push({ dioceses: s[4] || [], username: s[0], name: s[1], role: s[3] || 'servant', region: s[2], passHash: '', salt: 'x', active: true, createdAt: now(), checkin: s[0] === 'george', selfLink: s[0] === 'mina' || s[0] === 'peter', linkCode: (s[0] === 'mina' || s[0] === 'peter') ? 'demo' + s[0] : '' }); db.users[db.users.length - 1].passHash = hash('x123456'); });
    var first = ['مينا','مارك','بيشوي','كيرلس','أبانوب','جون','ديفيد','مايكل','بولا','فادي','رامي','يوسف','مارينا','مريم','كاترين','ساندرا','نرمين','مونيكا','فيبي','إيريني','دميانة','ماريا'];
    var last = ['عادل','سمير','نبيل','فايز','رأفت','جرجس','حنا','منير','وجيه','شكري','لمعي','صبحي','عزيز','بشرى'];
    var churches = { cairo: ['مارجرجس بشبرا','العذراء بالزيتون','مارمرقس بمصر الجديدة'], giza: ['العذراء بفيصل','مارمينا بالهرم'], bahary: ['مارجرجس بطنطا','العذراء بالمنصورة','الملاك بدمنهور'], qebly: ['مارجرجس بأسيوط','العذراء بالمنيا','الأنبا شنودة بسوهاج'] };
    var by = { cairo: ['mina', 'george', 'marco'], bahary: ['peter', 'kirollos'], qebly: ['abanoub'] };
    var id = 0, rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(7);
    ['cairo', 'bahary', 'qebly'].forEach(function (r, ri) {
      var n = [55, 26, 17][ri];
      for (var i = 0; i < n; i++) {
        var f = first[Math.floor(rnd() * first.length)], fem = first.indexOf(f) >= 12;
        var paid = [0, 200, 300, 600, 600, 600][Math.floor(rnd() * 6)];
        var st = rnd() < 0.06 ? 'cancelled' : 'confirmed', rf = st === 'cancelled' ? Math.floor(paid / 2) : 0;
        db.bookings.push({ id: String(++id), createdAt: '2026-12-' + ('0' + (1 + Math.floor(rnd() * 13))).slice(-2) + ' ' + (10 + Math.floor(rnd() * 10)) + ':' + ('0' + Math.floor(rnd() * 60)).slice(-2),
          gender: i % 9 === 4 ? '' : (fem ? 'f' : 'm'), name: f + ' ' + last[Math.floor(rnd() * last.length)] + ' ' + last[Math.floor(rnd() * last.length)],
          phone: '01' + ['0', '1', '2', '5'][Math.floor(rnd() * 4)] + String(10000000 + Math.floor(rnd() * 89999999)),
          church: DIOCESES[r][Math.floor(rnd() * DIOCESES[r].length)], region: r,
          paid: paid, bus: rnd() < 0.7 ? 'bus' : 'self', pay: rnd() < 0.5 ? 'bank' : 'orange', status: st, servant: by[r][Math.floor(rnd() * by[r].length)], updatedAt: '', updatedBy: '', cancelReason: st === 'cancelled' ? 'اعتذر' : '', refund: rf });
      }
    });
    db.online = [];
    db.form = [['TLT-0001', 'كيرلس مجدي فهيم جرجس', '01011112222', '30301010101234', 'ذكر', 21, 'القاهرة', 'عين شمس', 'هندسة', 'مارمرقس مصر الجديدة', 'أبونا بيشوي', '01000000001', 'بالباص (1250 جنيه)', 1250, 'مقبول مبدئياً', ''],
      ['TLT-0002', 'ماريا عادل نصيف حنا', '01222223333', '30402020201234', 'أنثى', 20, 'الإسكندرية', 'الإسكندرية', 'تجارة', 'العذراء محرم بك', 'أبونا مرقس', '01000000002', 'من غير باص (950 جنيه)', 950, 'مقبول مبدئياً', ''],
      ['TLT-0003', 'أندرو رامي سمير لبيب', '01133334444', '30205210101234', 'ذكر', 22, 'الجيزة', 'القاهرة', 'طب', 'مارجرجس الهرم', 'أبونا يوسف', '01000000003', 'بالباص (1250 جنيه)', 1250, 'قائمة انتظار', 'رقم 1 في الانتظار'],
      ['TLT-0005', 'مارك نبيل عزيز', '01055556666', '30401011801234', 'ذكر', 20, 'البحيرة', 'دمنهور', 'زراعة', 'مارجرجس دمنهور', 'أبونا متى', '01000000005', 'بالباص (1250 جنيه)', 1250, 'مقبول مبدئياً', '', 'بحيره (دمنهور - المحموديه - شبراخيت - الرحمانيه)'],
      ['TLT-0004', 'بيتر سامي', '01144445555', '30306301234567', 'ذكر', 26, 'القاهرة', 'حلوان', 'آداب', 'العذراء حلوان', 'أبونا داود', '01000000004', 'من غير باص (950 جنيه)', 950, 'مرفوض', 'السن 26 سنة']]
      .map(function (x) { return { code: x[0], ts: now(), name: x[1], phone: x[2], nid: x[3], gender: x[4], birth: '', age: x[5], gov: x[6], university: x[7], faculty: x[8], church: x[9], father: x[10], fatherPhone: x[11], facebook: 'https://facebook.com/', idCard: 'https://drive.google.com/', uniCard: '', transport: x[12], fee: x[13], status: x[14], reason: x[15], diocese: x[16] || '', contacted: false, paidFlag: false, paidAmount: '', notes: '' }; });
    db.requests = [['r1', 'يوسف عادل نصيف', '01277778888', 'bus', 'bank'], ['r2', 'مارينا سمير', '01566667777', 'self', 'orange']].map(function (x) { return { id: x[0], at: now(), servant: 'mina', name: x[1], phone: x[2], church: 'القاهرة', region: 'cairo', bus: x[3], pay: x[4], gender: x[0] === 'r1' ? 'm' : 'f', status: 'pending', bookingId: '', handledAt: '', handledBy: '', note: '' }; });
    db.log.push({ at: now(), user: 'admin', action: 'بداية وضع التجربة', target: '', details: 'بيانات تجريبية' });
    save();
  }
  var core = null;
  function ready() { if (!core) { load(); core = Core(A); } }
  return {
    handle: function (req) { ready(); return new Promise(function (res) { setTimeout(function () { res(core.handle(JSON.parse(JSON.stringify(req)))); }, 180); }); },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} seed(); core = Core(A); }
  };
})();
