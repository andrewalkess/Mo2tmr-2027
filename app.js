/* ============================================================
   app.js — واجهة نظام الحجز
   ============================================================ */
(function () {
'use strict';

const LIVE = !!(window.CONFIG && String(CONFIG.API_URL || '').trim());
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const ST = { confirmed: 'مؤكد', waitlist: 'انتظار', cancelled: 'ملغي' };
const ROLE = { admin: 'أدمن', servant: 'خادم', viewer: 'مشاهدة فقط' };
const BUS = { bus: 'باص', self: 'من غير باص' };
const PAY = { bank: 'بنك', orange: 'أورنج كاش' };
const GEN = { m: 'ذكر', f: 'أنثى' };
const HKIND = { m: 'ولاد', f: 'بنات', s: 'خدام' };
const genTag = g => GEN[g] ? `<span class="pill g-${g}">${GEN[g]}</span>` : '<span class="pill off">النوع؟</span>';
const genChips = (cur, name) => `<div class="chips">${Object.entries(GEN).map(([k, n]) => `<label class="g-${k}"><input type="radio" name="${name || 'gender'}" value="${k}" ${cur === k ? 'checked' : ''}>${k === 'm' ? '👦 ' : '👧 '}${n}</label>`).join('')}</div>`;
const payTag = v => PAY[v] ? `<span class="pill pay-${v}">${PAY[v]}</span>` : '<span class="mut">—</span>';
const priceOf = v => v === 'bus' ? S.settings.feeBus : v === 'self' ? S.settings.feeSelf : 0;
const busTag = v => BUS[v] ? `<span class="pill ${v === 'bus' ? 'bus' : 'off'}">${BUS[v]}</span>` : '<span class="mut">—</span>';
const RC = { cairo: 'var(--cairo)', bahary: 'var(--bahary)', qebly: 'var(--qebly)' };
const PAGE = 50;

const I = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  down: '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  check: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  bed: '<path d="M3 18V7M3 14h18v4M21 18v-4a3 3 0 0 0-3-3h-8v3"/><circle cx="7" cy="11" r="2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

const S = { token: null, user: null, settings: null, regions: [], bookings: [], users: [], stats: null, f: { q: '', region: '', status: '', servant: '', bus: '', pay: '', gender: '', dio: '', page: 0 }, lastRegion: '' };
try { S.token = localStorage.getItem('confToken'); S.lastRegion = localStorage.getItem('confRegion') || ''; } catch (e) {}

/* ---------------- API ---------------- */
async function api(action, data) {
  const body = Object.assign({ action, token: S.token }, data || {});
  let r;
  try {
    if (!LIVE) r = await Demo.handle(body);
    else { const res = await fetch(CONFIG.API_URL, { method: 'POST', body: JSON.stringify(body) }); r = await res.json(); }
  } catch (e) { throw new Error('مفيش اتصال بالسيرفر. اتأكد من النت وجرب تاني.'); }
  if (!r || !r.ok) {
    if (r && r.error === 'AUTH') { endSession(); throw new Error('انتهت الجلسة، ادخل تاني'); }
    throw new Error((r && r.error) || 'حصل خطأ');
  }
  return r.data;
}

/* ---------------- UI helpers ---------------- */
function toast(t, kind) {
  const d = document.createElement('div'); d.className = 'toast ' + (kind || 'ok'); d.textContent = t;
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), kind === 'bad' ? 5000 : 3200);
}
function modal({ title, body, foot, size }) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="dlg ${size || ''}" role="dialog" aria-modal="true"><header><h2></h2><button class="x" type="button" aria-label="إغلاق">×</button></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  $('h2', ov).textContent = title;
  document.body.appendChild(ov);
  const prev = document.activeElement;
  const key = e => { if (e.key === 'Escape') close(); };
  function close() { ov.remove(); document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); }
  document.addEventListener('keydown', key);
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  $('.x', ov).onclick = close;
  setTimeout(() => { const f = $('input:not([type=hidden]),select,textarea', ov) || $('footer .btn', ov); f && f.focus(); }, 30);
  return { el: ov, close };
}
function ask(title, text, okLabel, cls, input) {
  return new Promise(res => {
    const m = modal({ title, size: 'sm', body: `<p style="margin-top:0"></p>${input ? `<label class="f">${esc(input)}<input id="askIn"></label>` : ''}`, foot: `<button class="btn ${cls || 'pri'}" data-ok>${esc(okLabel)}</button><button class="btn" data-no>رجوع</button>` });
    $('.body p', m.el).textContent = text;
    $('[data-ok]', m.el).onclick = () => { const v = input ? $('#askIn', m.el).value.trim() : true; m.close(); res(v === '' ? ' ' : v); };
    $('[data-no]', m.el).onclick = () => { m.close(); res(null); };
  });
}
async function busy(btn, fn) {
  if (!btn) return fn();
  const t = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px"></span>';
  try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = t; }
}
const formData = f => Object.fromEntries(new FormData(f).entries());
/* تنظيف رقم الموبايل: أرقام عربي/فارسي، مسافات وشرَط، +20 / 0020 → 01xxxxxxxxx */
const cleanPhone = v => {
  let p = String(v == null ? '' : v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/\D/g, '');
  if (/^0020/.test(p)) p = p.slice(4); else if (/^20(?=1)/.test(p) && p.length > 10) p = p.slice(2);
  if (/^1[0125]/.test(p)) p = '0' + p;
  return p;
};
const okPhone = p => /^01[0125]\d{8}$/.test(p);
const CARRIER = { '010': 'فودافون', '011': 'اتصالات', '012': 'أورنج', '015': 'وي' };
/* حالة الرقم وهو بيتكتب: {ok, bad, t} */
const phoneState = p => {
  if (!p) return { t: '' };
  if (/^(0|00|002|0020\d{0,2}|2|20\d{0,8}|1)$/.test(p)) return { t: 'كمّل الرقم…' }; // لسه بيكتب +20 أو 0020 أو نسي الصفر
  if (p[0] !== '0' || (p.length > 1 && p[1] !== '1')) return { bad: 1, t: 'الرقم لازم يبدأ بـ 01' };
  if (p.length > 2 && !'0125'.includes(p[2])) return { bad: 1, t: 'بعد 01 لازم يبقى 0 أو 1 أو 2 أو 5' };
  if (p.length > 11) return { bad: 1, t: `الرقم زيادة ${p.length - 11 === 1 ? 'رقم' : (p.length - 11) + ' أرقام'} — لازم 11 رقم بس` };
  if (p.length < 11) { const n = 11 - p.length; return { t: `فاضل ${n === 1 ? 'رقم واحد' : n === 2 ? 'رقمين' : n + ' أرقام'}` }; }
  return { ok: 1, t: '✓ رقم ' + CARRIER[p.slice(0, 3)] };
};
/* بيكتب الرقم نضيف في الخانة نفسها وهو بيكتب أو بيلزق */
const wirePhone = (inp, hint, onChange) => {
  const run = () => {
    const c = cleanPhone(inp.value);
    if (c !== inp.value) inp.value = c;
    const st = phoneState(c);
    inp.classList.toggle('bad', !!st.bad); inp.classList.toggle('good', !!st.ok);
    if (hint) { hint.textContent = st.t; hint.className = 'phint' + (st.bad ? ' bad' : st.ok ? ' ok' : ''); }
    if (onChange) onChange(c, st);
  };
  inp.addEventListener('input', run);
  if (inp.value) run();
  return run;
};
const regionName = k => k === 'all' ? 'كل المناطق' : (S.regions.find(r => r.k === k) || {}).n || k || '—';
const regionTag = k => `<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><span class="dot" style="--c:${RC[k] || 'var(--mut)'}"></span>${esc(regionName(k))}</span>`;
const pill = st => `<span class="pill ${st}">${ST[st] || st}</span>`;
const userName = u => u === 'online' ? 'تسجيل أونلاين' : (S.users.find(x => x.username === u) || {}).name || (S.user && S.user.username === u ? S.user.name : u);
const isAdmin = () => S.user && S.user.role === 'admin';
const isViewer = () => S.user && S.user.role === 'viewer';
// الإبراشيات المسموحة للخادم (null للأدمن = كله)
const allowedDio = () => { if (isAdmin()) return null; const own = (S.user.dioceses || []).filter(x => S.regions.some(r => (S.dioceses[r.k] || []).includes(x))); return own.length ? own : (S.user.region && S.user.region !== 'all' ? (S.dioceses[S.user.region] || []).slice() : []); };
const dioRegionC = c => (S.regions.find(r => (S.dioceses[r.k] || []).includes(c)) || {}).k || '';

/* ---------------- session ---------------- */
function endSession() {
  S.token = null; S.user = null;
  try { localStorage.removeItem('confToken'); } catch (e) {}
  showLogin();
}
async function showLogin() {
  $('#app').hidden = true; $('#boot').hidden = true; $('#login').hidden = false;
  try { const i = await api('info'); $('#lTitle').textContent = i.title; if (i.subtitle) $('#lSub').textContent = i.subtitle; document.title = i.title + ' — الحجز'; } catch (e) {}
  setTimeout(() => $('#loginForm [name=username]').focus(), 50);
}
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = formData(e.target);
  if (!d.username || !d.password) { $('#loginMsg').innerHTML = '<div class="msg bad">اكتب اسم المستخدم وكلمة السر</div>'; return; }
  busy($('#loginBtn'), async () => {
    try {
      const r = await api('login', d);
      S.token = r.token; try { localStorage.setItem('confToken', r.token); } catch (x) {}
      $('#loginMsg').innerHTML = ''; e.target.reset();
      await start();
    } catch (x) { $('#loginMsg').innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
  });
});
async function logout() { try { await api('logout'); } catch (e) {} endSession(); }
$('#logout').onclick = logout; $('#logout2').onclick = logout;

async function refresh() {
  const d = await api('boot');
  Object.assign(S, { gather: d.gather || { regions: {}, dioceses: {} }, driveUrl: d.driveUrl || '', reqPending: d.reqPending || 0, onlinePending: d.onlinePending || 0, user: d.user, settings: d.settings, regions: d.regions, dioceses: (d.settings && d.settings.dioceses) || {}, stats: d.stats, bookings: d.bookings, users: d.users || [] });
  $('#meName').textContent = S.user.name || S.user.username;
  $('#meRole').textContent = ROLE[S.user.role] + (S.user.region && S.user.region !== 'all' ? ' — ' + regionName(S.user.region) : '');
  $('#sBrand').textContent = $('#tBrand').textContent = S.settings.title;
  document.title = S.settings.title + ' — الحجز';
}
async function start() {
  $('#login').hidden = true; $('#boot').hidden = false;
  try { await refresh(); }
  catch (e) {
    if (S.token) { $('#boot').innerHTML = `<div class="msg bad">${esc(e.message)}</div><button class="btn pri" id="retry">حاول تاني</button>`; $('#retry').onclick = () => location.reload(); }
    return;
  }
  $('#boot').hidden = true; $('#app').hidden = false;
  buildNav(); route();
}

/* ---------------- nav / routing ---------------- */
function views() {
  // مشاهدة فقط: لوحة التحكم والحجوزات (وحسابي عشان يغيّر كلمة السر)
  if (isViewer()) return [['dashboard', 'لوحة التحكم', 'dash'], ['bookings', 'الحجوزات', 'list'], ['account', 'حسابي', 'user']];
  return isAdmin()
    ? [['dashboard', 'لوحة التحكم', 'dash'], ['bookings', 'الحجوزات', 'list'], ['add', 'حجز جديد', 'plus'], ['online', 'تسجيل الـ Online', 'globe']].concat(S.settings && S.settings.selfReg ? [['requests', 'طلبات اللينك', 'link']] : [], [['checkin', 'الحضور', 'check'], ['housing', 'التسكين', 'bed'], ['servants', 'الخدام', 'users'], ['users', 'المستخدمين', 'user'], ['settings', 'الإعدادات', 'gear'], ['log', 'السجل', 'clock'], ['account', 'حسابي', 'user']])
    : [['add', 'حجز جديد', 'plus']].concat(S.user && S.user.selfLink && S.settings && S.settings.selfReg ? [['requests', 'طلبات اللينك', 'link']] : [], [['bookings', 'حجوزاتي', 'list']], S.user && S.user.checkin ? [['checkin', 'الحضور', 'check']] : [], [['account', 'حسابي', 'user']]);
}
function buildNav() { $('#nav').innerHTML = views().map(([k, n, i]) => `<a href="#${k}" data-v="${k}">${ico(i)}<span>${n}</span>${k === 'online' && S.onlinePending ? `<em class="badge">${fmt(S.onlinePending)}</em>` : ''}${k === 'requests' && S.reqPending ? `<em class="badge">${fmt(S.reqPending)}</em>` : ''}</a>`).join(''); }
function route() {
  if (!S.user) return;
  const vs = views().map(v => v[0]); let v = location.hash.slice(1);
  const sv = isAdmin() && v.startsWith('s-') ? v.slice(2) : '';
  if (!vs.includes(v) && !sv) v = vs[0];
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === (sv ? 'servants' : v)));
  const m = $('#main'); m.innerHTML = '';
  if (sv) { vServant(m, sv); window.scrollTo(0, 0); return; }
  ({ housing: vHousing, requests: vRequests, online: vOnline, checkin: vCheckin, servants: vServants, dashboard: vDash, bookings: vBookings, add: vAdd, users: vUsers, settings: vSettings, log: vLog, account: vAccount })[v](m);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
const head = (t, sub, actions) => `<div class="head"><div><h1>${esc(t)}</h1>${sub ? `<p class="mut" style="margin:6px 0 0">${sub}</p>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap">${actions || ''}</div></div>`;
async function reload(btn) { await busy(btn, async () => { try { await refresh(); route(); } catch (e) { toast(e.message, 'bad'); } }); }

/* ---------------- dashboard ---------------- */
function vDash(m) {
  const st = S.stats, s = S.settings, caps = s.caps;
  const capTotal = S.regions.reduce((a, r) => a + (caps[r.k] || 0), 0);
  const bySrv = {};
  S.bookings.filter(b => b.status !== 'cancelled').forEach(b => { (bySrv[b.servant] ??= { n: 0, r: {}, p: 0 }).n++; bySrv[b.servant].p += b.paid - (b.refund || 0); bySrv[b.servant].r[b.region] = (bySrv[b.servant].r[b.region] || 0) + 1; });
  const srv = Object.entries(bySrv).sort((a, b) => b[1].n - a[1].n);
  const maxS = Math.max(1, ...srv.map(x => x[1].n));
  const recent = S.bookings.slice().sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 7);
  m.innerHTML = head(s.title, esc(s.subtitle || ''), `<button class="btn" id="rf">${ico('refresh')}تحديث</button>${isViewer() ? '' : `<a class="btn pri" href="#add">${ico('plus')}حجز جديد</a>`}`) +
  `${s.open ? '' : '<div class="msg bad" style="margin-bottom:16px">الحجز مقفول حالياً — الخدام مش هيقدروا يسجلوا. افتحه من الإعدادات.</div>'}
  <div class="kpis">
    <div class="card kpi"><span>حجوزات مؤكدة</span><b>${fmt(st.confirmed)}</b><small>${capTotal ? 'من ' + fmt(capTotal) + ' مكان' : 'من غير حد أقصى'}</small></div>
    <div class="card kpi"><span>قائمة الانتظار</span><b style="color:var(--warn)">${fmt(st.waitlist)}</b><small>بتتأكد لوحدها لما يفضى مكان</small></div>
    <div class="card kpi"><span>محتاجين باص</span><b style="color:var(--pri)">${fmt(st.bus)}</b><small>${fmt(st.self)} من غير باص · ${fmt(st.cancelled)} ملغي</small></div>
    <div class="card kpi"><span>ولاد / بنات</span><b>${fmt(st.male || 0)} <span class="mut" style="font-size:.6em">/</span> ${fmt(st.female || 0)}</b><small>${st.noGender ? `<span style="color:var(--warn)">${fmt(st.noGender)} من غير نوع</span>` : 'من الحجوزات الشغالة'}</small></div>
    ${st.busIn || st.selfIn ? `<div class="card kpi"><span>الحضور</span><b style="color:var(--ok)">${fmt(st.busIn + st.selfIn)}</b><small>🚌 ركب ${fmt(st.busIn)} من ${fmt(st.bus)} · 🏠 دخل ${fmt(st.selfIn)} من ${fmt(st.self)}</small></div>` : ''}
    <div class="card kpi"><span>المرتجعات</span><b style="color:var(--bad)">${fmt(st.refund)}</b><small>${fmt(st.refundCount)} حجز ملغي اترجعله فلوس</small></div>
    <div class="card kpi"><span>المبالغ المحصلة</span><b>${fmt(st.paid)}</b><small>بنك ${fmt(st.payBank)} · أورنج كاش ${fmt(st.payOrange)}</small></div>
  </div>
  <div class="regions">${S.regions.map(r => {
    const x = st.regions[r.k], cap = caps[r.k] || 0, pct = cap ? Math.min(100, x.confirmed / cap * 100) : (st.confirmed ? x.confirmed / st.confirmed * 100 : 0);
    return `<div class="card reg" style="--c:${RC[r.k]}"><div class="top"><h3>${r.n}</h3><span class="num">${fmt(x.confirmed)}${cap ? `<small class="mut" style="font-size:15px;font-weight:600"> / ${fmt(cap)}</small>` : ''}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="row"><span>${cap ? (cap - x.confirmed > 0 ? 'فاضي ' + fmt(cap - x.confirmed) : 'كامل العدد') : 'مؤكد'}</span><span>${x.waitlist ? fmt(x.waitlist) + ' انتظار · ' : ''}${fmt(x.paid)} ج</span></div><div class="row" style="margin-top:4px"><span>🚌 باص ${fmt(x.bus)}</span><span>من غير باص ${fmt(x.self)}</span></div></div>`;
  }).join('')}</div>
  ${(() => {
    const act = S.bookings; // كل اللي اتحصّل حتى الملغي
    const sum = (k, r) => act.filter(b => b.pay === k && (!r || b.region === r)).reduce((a, b) => a + b.paid, 0);
    const cnt = k => act.filter(b => b.pay === k).length;
    const none = act.filter(b => !b.pay).reduce((a, b) => a + b.paid, 0);
    const total = act.reduce((a, b) => a + b.paid, 0) || 1;
    return `<div class="card" style="margin-bottom:18px"><h3>الفلوس حسب وسيلة الدفع</h3>
    <div class="paygrid">${Object.entries(PAY).map(([k, n]) => `<div class="paybox pay-${k}"><span>${n}</span><b>${fmt(sum(k))} ج</b><small>${fmt(cnt(k))} حجز · ${Math.round(sum(k) / total * 100)}%</small></div>`).join('')}
    <div class="paybox"><span>الإجمالي</span><b>${fmt(st.paid)} ج</b><small>${st.refund ? `مرتجعات ${fmt(st.refund)} ج` : ''}${none ? ` · ${fmt(none)} ج من غير وسيلة دفع` : ''}</small></div></div>
    <div class="bar" style="height:14px;display:flex;margin:16px 0 6px">${Object.keys(PAY).map(k => `<i class="pay-${k}" style="width:${sum(k) / total * 100}%;border-radius:0"></i>`).join('')}</div>
    <div class="tbl" style="margin-top:14px"><table><thead><tr><th>المنطقة</th>${Object.values(PAY).map(n => `<th>${n}</th>`).join('')}<th>الإجمالي</th></tr></thead><tbody>
    ${S.regions.map(r => `<tr><td>${regionTag(r.k)}</td>${Object.keys(PAY).map(k => `<td class="num">${fmt(sum(k, r.k))} ج</td>`).join('')}<td class="num"><b>${fmt(st.regions[r.k].paid)} ج</b></td></tr>`).join('')}
    </tbody></table></div></div>`;
  })()}
  <div class="two">
    <div class="card"><h3>الحجوزات والفلوس مع كل خادم</h3>${srv.length ? srv.map(([u, x]) => `<div class="hbar"><span>${esc(userName(u))}<div class="small mut">${fmt(x.p)} ج</div></span><div class="track" style="width:${x.n / maxS * 100}%">${S.regions.map(r => x.r[r.k] ? `<i style="width:${x.r[r.k] / x.n * 100}%;background:${RC[r.k]}" title="${r.n}: ${x.r[r.k]}"></i>` : '').join('')}</div><b>${fmt(x.n)}</b></div>`).join('') : '<div class="empty">لسه مفيش حجوزات</div>'}</div>
    <div class="card"><h3>آخر الحجوزات</h3>${recent.length ? recent.map(b => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)"><div><b>${esc(b.name)}</b><div class="small mut">${regionTag(b.region)} · ${esc(userName(b.servant))}</div></div><div style="text-align:end">${pill(b.status)}<div class="small mut">${esc(b.createdAt)}</div></div></div>`).join('') : '<div class="empty">لسه مفيش حجوزات</div>'}<a href="#bookings" class="btn ghost" style="margin-top:8px">كل الحجوزات ←</a></div>
  </div>`;
  $('#rf').onclick = e => reload(e.currentTarget);
}

/* ---------------- bookings list ---------------- */
function vBookings(m) {
  const adm = isAdmin() || isViewer(), ro = isViewer(), f = S.f;
  m.innerHTML = head(adm ? 'الحجوزات' : 'حجوزاتي', adm ? '' : 'الشباب اللي انت سجلتهم. لو محتاج تعديل أو إلغاء كلم الأدمن.',
    `<button class="btn" id="rf">${ico('refresh')}تحديث</button>${adm ? `<button class="btn" id="xl">${ico('down')}تنزيل Excel</button>` : ''}${ro ? '' : `<a class="btn pri" href="#add">${ico('plus')}حجز جديد</a>`}`) +
  `<div class="tools">
    <div class="search">${ico('search')}<input id="q" placeholder="بحث بالاسم أو الموبايل أو الإبراشية أو السيريالز" value="${esc(f.q)}"></div>
    <select id="fr"><option value="">كل المناطق</option>${S.regions.map(r => `<option value="${r.k}" ${f.region === r.k ? 'selected' : ''}>${r.n}</option>`).join('')}</select>
    <select id="fs"><option value="">كل الحالات</option>${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${f.status === k ? 'selected' : ''}>${n}</option>`).join('')}<option value="refund" ${f.status === 'refund' ? 'selected' : ''}>المرتجعات</option></select>
    <select id="fp"><option value="">كل وسائل الدفع</option>${Object.entries(PAY).map(([k, n]) => `<option value="${k}" ${f.pay === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <select id="fg"><option value="">ذكر وأنثى</option>${Object.entries(GEN).map(([k, n]) => `<option value="${k}" ${f.gender === k ? 'selected' : ''}>${n}</option>`).join('')}<option value="none" ${f.gender === 'none' ? 'selected' : ''}>النوع مش متحدد</option></select>
    <select id="fb"><option value="">باص وغير باص</option>${Object.entries(BUS).map(([k, n]) => `<option value="${k}" ${f.bus === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <select id="fd"><option value="">كل الإبراشيات</option>${S.regions.map(r => `<optgroup label="${r.n}">${(S.dioceses[r.k] || []).map(x => `<option ${f.dio === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>`).join('')}</select>
    ${adm ? `<select id="fv"><option value="">كل الخدام</option>${S.users.map(u => `<option value="${esc(u.username)}" ${f.servant === u.username ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>` : ''}
  </div>
  <div class="tbl"><table class="stack"><thead><tr><th>السيريال</th><th>الاسم</th><th>الموبايل</th><th>الإبراشية</th><th>المنطقة</th><th>${adm ? 'المدفوع / السعر' : 'المدفوع'}</th><th>الحالة</th>${adm ? '<th>سجّله</th><th></th>' : ''}</tr></thead><tbody id="tb"></tbody></table></div>
  <div class="pager" id="pg"></div>`;
  const draw = () => {
    const q = f.q.trim().toLowerCase();
    const list = S.bookings.filter(b => (!f.region || b.region === f.region) && (!f.status || b.status === f.status || (f.status === 'refund' && b.status === 'cancelled' && b.refund > 0)) && (!f.servant || b.servant === f.servant) && (!f.bus || b.bus === f.bus) && (!f.gender || (f.gender === 'none' ? !b.gender : b.gender === f.gender)) && (!f.pay || b.pay === f.pay) && (!f.dio || b.church === f.dio) &&
      (!q || [b.name, b.phone, b.church, b.id].some(v => String(v || '').toLowerCase().includes(q)))).sort((a, b) => Number(b.id) - Number(a.id));
    const pages = Math.max(1, Math.ceil(list.length / PAGE)); f.page = Math.min(f.page, pages - 1);
    const rows = list.slice(f.page * PAGE, f.page * PAGE + PAGE);
    $('#tb').innerHTML = rows.length ? rows.map(b => `<tr data-id="${esc(b.id)}" class="is-${b.status}" style="cursor:pointer">
      <td class="code">${esc(b.id)}</td><td><b>${esc(b.name)}</b></td><td class="num"><span dir="ltr">${esc(b.phone)}</span></td><td>${esc(b.church)}</td><td>${regionTag(b.region)}</td>
      <td class="num">${adm ? `<span style="color:${b.paid >= b.price ? 'var(--ok)' : 'inherit'}">${fmt(b.paid)}</span> <span class="mut">/ ${fmt(b.price)}</span>` : fmt(b.paid)}<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap">${genTag(b.gender)}${busTag(b.bus)}${payTag(b.pay)}</div></td><td>${pill(b.status)}${b.refund ? `<div class="small" style="color:var(--bad);margin-top:2px">مرتجع ${fmt(b.refund)} ج</div>` : ''}</td>
      ${adm ? `<td>${esc(userName(b.servant))}</td><td>${ro ? '' : `<div class="acts">${b.status === 'confirmed' && /^01\d{9}$/.test(b.phone) ? `<a class="btn sm" href="${esc(serialWa(b, b.id))}" target="_blank" rel="noopener" title="ابعتله رسالة التأكيد بالسيريال على الواتساب">🎫 السيريال</a>` : ''}<button class="btn sm" data-a="edit">تعديل</button>${b.status === 'cancelled' ? '<button class="btn sm" data-a="restore">استرجاع</button>' : '<button class="btn sm" data-a="cancel">إلغاء</button>'}</div>`}</td>` : ''}</tr>`).join('')
      : `<tr><td colspan="9" class="empty">${S.bookings.length ? 'مفيش نتايج للبحث ده' : 'لسه مفيش حجوزات'}</td></tr>`;
    const act = list.filter(b => b.status !== 'cancelled'), paid = list.reduce((a, b) => a + b.paid, 0), tot = act.reduce((a, b) => a + b.price, 0);
    $('#pg').innerHTML = `<span>${fmt(list.length)} حجز · ${adm ? `${list.length ? `المحصّل ${fmt(paid)} ج` : ''}${list.some(b => b.refund) ? ` · المرتجع ${fmt(list.reduce((a, b) => a + (b.refund || 0), 0))} ج` : ''}` : `اتحصّل ${fmt(paid)} ج`}</span>${pages > 1 ? `<div><button class="btn sm" id="pv" ${f.page ? '' : 'disabled'}>السابق</button><span style="align-self:center">صفحة ${fmt(f.page + 1)} من ${fmt(pages)}</span><button class="btn sm" id="nx" ${f.page < pages - 1 ? '' : 'disabled'}>التالي</button></div>` : ''}`;
    $('#pv') && ($('#pv').onclick = () => { f.page--; draw(); });
    $('#nx') && ($('#nx').onclick = () => { f.page++; draw(); });
  };
  draw();
  $('#q').oninput = e => { f.q = e.target.value; f.page = 0; draw(); };
  $('#fr').onchange = e => { f.region = e.target.value; f.page = 0; draw(); };
  $('#fs').onchange = e => { f.status = e.target.value; f.page = 0; draw(); };
  $('#fd').onchange = e => { f.dio = e.target.value; f.page = 0; draw(); };
  $('#fp').onchange = e => { f.pay = e.target.value; f.page = 0; draw(); };
  $('#fb').onchange = e => { f.bus = e.target.value; f.page = 0; draw(); };
  $('#fg').onchange = e => { f.gender = e.target.value; f.page = 0; draw(); };
  $('#fv') && ($('#fv').onchange = e => { f.servant = e.target.value; f.page = 0; draw(); });
  $('#rf').onclick = e => reload(e.currentTarget);
  $('#xl') && ($('#xl').onclick = () => exportXlsx());
  $('#tb').addEventListener('click', e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const b = S.bookings.find(x => x.id === tr.dataset.id); if (!b) return;
    const a = e.target.closest('button[data-a]');
    if (a && ro) return;
    if (a && a.dataset.a === 'cancel') return doCancel(b);
    if (a && a.dataset.a === 'restore') return doRestore(b);
    adm && !ro ? editBooking(b) : viewBooking(b);
  });
}

function viewBooking(b) {
  modal({ title: 'سيريال ' + b.id + ' — ' + b.name, body: `<div class="meta"><span>اتسجل ${esc(b.createdAt)}</span>${b.updatedAt ? `<span>آخر تعديل ${esc(b.updatedAt)}</span>` : ''}</div>
    <div class="grid">${[['الاسم', esc(b.name)], ['الموبايل', `<span dir="ltr">${esc(b.phone)}</span>`], ['الإبراشية', esc(b.church)], ['النوع', GEN[b.gender] || '—'], ['المنطقة', regionTag(b.region)], ['المواصلات', busTag(b.bus)], ['وسيلة الدفع', payTag(b.pay)], ['السعر', fmt(b.price) + ' ج'], ['المدفوع', fmt(b.paid) + ' ج'], ['الحالة', pill(b.status)]].map(([k, v]) => `<div><div class="small mut">${k}</div><b>${v}</b></div>`).join('')}
    ${b.refund ? `<div><div class="small mut">المرتجع</div><b style="color:var(--bad)">${fmt(b.refund)} ج</b></div>` : ''}${b.cancelReason ? `<div class="full"><div class="small mut">سبب الإلغاء</div>${esc(b.cancelReason)}</div>` : ''}</div>
    <p class="msg" style="margin-bottom:0;margin-top:18px">التعديل والإلغاء للأدمن بس.</p>` });
}

/* booking form fields (shared by add + edit) */
function bookingFields(b, opt) {
  b = b || {}; opt = opt || {};
  const lock = opt.lockRegion, fixed = opt.fixed, reg = b.region || lock || S.lastRegion;
  return `<label class="f full">اسم الشاب بالكامل<input name="name" value="${esc(b.name)}" required autocomplete="off"></label>
  <label class="f full">رقم الموبايل<input name="phone" type="tel" value="${esc(b.phone)}" inputmode="tel" maxlength="24" dir="ltr" placeholder="01xxxxxxxxx" required autocomplete="off" enterkeyhint="next"><span class="phint"></span></label><div class="full" id="pwarn" hidden></div>
  <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">النوع</div>${genChips(b.gender)}</div>
  ${fixed ? `<input type="hidden" name="region" value="${esc(dioRegionC(b.church))}">` : lock ? `<div hidden><input type="radio" name="region" value="${lock}" checked></div>` : `<div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المنطقة</div><div class="chips">${S.regions.map(r => `<label style="--c:${RC[r.k]}"><input type="radio" name="region" value="${r.k}" ${reg === r.k ? 'checked' : ''}><span class="dot"></span>${r.n}</label>`).join('')}</div></div>`}
  <label class="f full">الإبراشية<select name="church" required data-cur="${esc(b.church)}" ${fixed ? `data-fixed="${esc(JSON.stringify(fixed))}"` : ''}></select></label>
  <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المواصلات</div><div class="chips">${Object.entries(BUS).map(([k, n]) => `<label><input type="radio" name="bus" value="${k}" ${b.bus === k ? 'checked' : ''}>${k === 'bus' ? '🚌 ' : ''}${n}${priceOf(k) ? ` <span class="mut" style="font-weight:400">— ${fmt(priceOf(k))} ج</span>` : ''}</label>`).join('')}</div></div>
  <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">وسيلة الدفع</div><div class="chips">${Object.entries(PAY).map(([k, n]) => `<label><input type="radio" name="pay" value="${k}" ${b.pay === k ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
  ${opt.admin ? `<label class="f">السعر (جنيه)<small>بيتحسب من المواصلات — تقدر تغيّره لحالة خاصة</small><input name="price" type="number" min="0" inputmode="numeric" value="${esc(b.price ?? '')}"></label>
  <label class="f">المبلغ المدفوع (جنيه)<small>&nbsp;</small><input name="paid" type="number" min="0" inputmode="numeric" value="${esc(b.paid ?? 0)}"></label>
  ` : ''}
  ${opt.admin ? `<label class="f">الحالة<select name="status">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f">الخادم المسؤول<select name="servant">${S.users.map(u => `<option value="${esc(u.username)}" ${b.servant === u.username ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
  <div class="full grid" id="crWrap" ${b.status === 'cancelled' ? '' : 'hidden'}><label class="f">المبلغ المرتجع (جنيه)<input name="refund" type="number" min="0" inputmode="numeric" value="${esc(b.refund || 0)}"></label><label class="f">سبب الإلغاء<input name="cancelReason" value="${esc(b.cancelReason)}"></label></div>` : ''}
`;
}
const dioSub = list => list.length <= 3 ? 'بتسجل لـ <b>' + list.map(esc).join('، ') + '</b>' : 'بتسجل لـ <b>' + fmt(list.length) + ' إبراشيات</b>';
/* قايمة الإبراشيات بتتغير حسب المنطقة المختارة */
function wireDiocese(form) {
  const sel = $('[name=church]', form); if (!sel) return;
  if (sel.dataset.fixed) { // خادم ليه إبراشيات محددة (ممكن من أكتر من منطقة) → المنطقة بتتحدد من الإبراشية
    const list = JSON.parse(sel.dataset.fixed), cur = sel.value || sel.dataset.cur || '', hid = $('[name=region]', form);
    const groups = S.regions.map(r => [r, list.filter(x => (S.dioceses[r.k] || []).includes(x))]).filter(g => g[1].length);
    const opts = xs => xs.map(x => `<option ${x === cur || (list.length === 1) ? 'selected' : ''}>${esc(x)}</option>`).join('');
    sel.innerHTML = (list.length > 1 ? '<option value="">اختار الإبراشية…</option>' : '') + (groups.length > 1 ? groups.map(([r, xs]) => `<optgroup label="${esc(r.n)}">${opts(xs)}</optgroup>`).join('') : opts(list));
    const sync = () => { hid.value = dioRegionC(sel.value); };
    sel.onchange = sync; sync(); return;
  }
  const fill = () => {
    const r = ($('[name=region]:checked', form) || {}).value, cur = sel.value || sel.dataset.cur || '';
    const list = (S.dioceses[r] || []).slice();
    if (cur && !list.includes(cur) && sel.dataset.cur === cur && r) list.unshift(cur); // قيمة قديمة
    sel.innerHTML = r ? `<option value="">اختار الإبراشية…</option>` + list.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('') : '<option value="">اختار المنطقة الأول</option>';
    sel.disabled = !r;
  };
  $$('[name=region]', form).forEach(x => x.addEventListener('change', () => { sel.dataset.cur = ''; sel.value = ''; fill(); }));
  fill();
}
function checkForm(d, optG) {
  if (!d.name || d.name.trim().length < 3) return 'اكتب اسم الشاب بالكامل';
  const p = cleanPhone(d.phone);
  if (!/^01[0125]\d{8}$/.test(p)) return 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015';
  if (!d.church) return 'اختار الإبراشية';
  if (!d.region) return 'اختار المنطقة';
  if (!d.bus) return 'اختار المواصلات: باص ولا من غير باص';
  if (!d.pay) return 'اختار وسيلة الدفع: بنك ولا أورنج كاش';
  if (!d.gender && !optG) return 'اختار النوع: ذكر ولا أنثى';
  return '';
}

function editBooking(b) {
  const m = modal({ title: 'تعديل سيريال ' + b.id,
    body: `<div class="meta"><span>اتسجل ${esc(b.createdAt)} بواسطة ${esc(userName(b.servant))}</span>${b.updatedAt ? `<span>آخر تعديل ${esc(b.updatedAt)} — ${esc(userName(b.updatedBy))}</span>` : ''}</div>
    <form id="ef" class="grid" novalidate>${bookingFields(b, { admin: true })}<div class="full" id="em"></div></form>
    <div class="danger"><div><b>إجراءات الحجز</b><div class="small mut">الإلغاء بيحتفظ بالبيانات، المسح نهائي.</div></div><div style="display:flex;gap:8px;flex-wrap:wrap">
    ${b.status === 'cancelled' ? '<button class="btn" id="eRestore" type="button">استرجاع الحجز</button>' : '<button class="btn" id="eCancel" type="button" style="color:var(--bad)">إلغاء الحجز</button>'}<button class="btn bad" id="eDel" type="button">مسح نهائي</button></div></div>`,
    foot: `<button class="btn pri" id="eSave">حفظ التعديلات</button><button class="btn" id="eClose">رجوع</button>` });
  const f = $('#ef', m.el);
  wireDiocese(f);
  wirePhone($('[name=phone]', f), $('.phint', f));
  $('[name=status]', f).onchange = e => { $('#crWrap', f).hidden = e.target.value !== 'cancelled'; };
  $$('[name=bus]', f).forEach(r => r.onchange = () => { $('[name=price]', f).value = priceOf(r.value); });
  $('#eClose', m.el).onclick = m.close;
  f.onsubmit = e => { e.preventDefault(); $('#eSave', m.el).click(); };
  $('#eSave', m.el).onclick = e => {
    const d = formData(f), er = checkForm(d, true);
    if (er) { $('#em', f).innerHTML = `<div class="msg bad">${esc(er)}</div>`; return; }
    busy(e.currentTarget, async () => {
      try { const r = await api('update', Object.assign(d, { id: b.id })); m.close(); toast(r.backToPay ? r.name + ' اتشال من الحجوزات ورجع لـ «مستني الدفع» في الأونلاين' : 'اتحفظت التعديلات'); if (r.promoted) toast('اتأكد حجز ' + r.promoted.name + ' من قائمة الانتظار'); await reload(); }
      catch (x) { $('#em', f).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
  $('#eCancel', m.el) && ($('#eCancel', m.el).onclick = () => { m.close(); doCancel(b); });
  $('#eRestore', m.el) && ($('#eRestore', m.el).onclick = () => { m.close(); doRestore(b); });
  $('#eDel', m.el).onclick = async () => {
    m.close();
    if (!await ask('مسح الحجز نهائياً؟', `حجز ${b.name} (سيريال ${b.id}) هيتمسح من الشيت ومش هينفع يرجع. لو عايز تحتفظ بالبيانات استخدم "إلغاء الحجز".`, 'امسح نهائياً', 'bad')) return;
    try { await api('remove', { id: b.id }); toast('اتمسح الحجز'); await reload(); } catch (x) { toast(x.message, 'bad'); }
  };
}
async function doCancel(b) {
  const paid = Number(b.paid) || 0;
  const m = modal({ title: 'إلغاء حجز ' + b.name, size: 'sm',
    body: `<p style="margin-top:0" class="mut">الحجز هيتعلّم ملغي وهيفضل في الشيت. لو كان مؤكد، أول واحد في قائمة الانتظار بنفس المنطقة هيتأكد لوحده.</p>
    <div class="meta" style="font-size:15px;color:var(--ink)"><span>السعر <b>${fmt(b.price)} ج</b></span><span>دفع <b>${fmt(paid)} ج</b></span></div>
    <label class="f">هترجعله كام؟ (جنيه)<input id="rf" type="number" min="0" max="${paid}" inputmode="numeric" value="0"></label>
    ${paid ? `<div class="chips" style="margin-top:8px"><button type="button" class="btn sm" data-rf="${paid}">كله (${fmt(paid)})</button><button type="button" class="btn sm" data-rf="${Math.round(paid / 2)}">النص (${fmt(Math.round(paid / 2))})</button><button type="button" class="btn sm" data-rf="0">ولا حاجة</button></div>` : '<p class="small mut" style="margin:6px 0 0">الشاب ما دفعش حاجة.</p>'}
    <label class="f" style="margin-top:14px">سبب الإلغاء <small>(اختياري)</small><input id="rs"></label><div id="cm" style="margin-top:10px"></div>`,
    foot: `<button class="btn bad" id="cOk">إلغاء الحجز</button><button class="btn" id="cNo">رجوع</button>` });
  $$('[data-rf]', m.el).forEach(x => x.onclick = () => { $('#rf', m.el).value = x.dataset.rf; });
  $('#cNo', m.el).onclick = m.close;
  $('#cOk', m.el).onclick = e => {
    const refund = Number($('#rf', m.el).value) || 0;
    if (refund < 0 || refund > paid) { $('#cm', m.el).innerHTML = `<div class="msg bad">المرتجع لازم يكون بين 0 و ${fmt(paid)} ج</div>`; return; }
    busy(e.currentTarget, async () => {
      try {
        const r = await api('cancel', { id: b.id, reason: $('#rs', m.el).value.trim(), refund });
        m.close(); toast('اتلغى حجز ' + b.name + (refund ? ' — مرتجع ' + fmt(refund) + ' ج' : ''));
        if (r.promoted) toast('اتأكد حجز ' + r.promoted.name + ' من قائمة الانتظار');
        await reload();
      } catch (x) { $('#cm', m.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}
async function doRestore(b) {
  try { const r = await api('restore', { id: b.id }); toast((r.booking.status === 'waitlist' ? 'اترجع على قائمة الانتظار (المنطقة كاملة)' : 'اترجع الحجز مؤكد') + (b.refund ? ' — المرتجع اتخصم من المدفوع' : '')); await reload(); }
  catch (x) { toast(x.message, 'bad'); }
}

/* ---------------- add ---------------- */
function vAdd(m) {
  const adm = isAdmin(), s = S.settings;
  const fixed = allowedDio(), lock = '';
  const closed = !s.open && !adm;
  if (fixed && !fixed.length) { m.innerHTML = head('حجز جديد') + '<div class="msg bad">الأدمن لسه ما حددلكش إبراشيات. كلمه عشان يحددها من صفحة المستخدمين.</div>'; return; }
  let sticky = {}; try { sticky = JSON.parse(localStorage.getItem('confSticky') || '{}'); } catch (e) {}
  if (fixed && !fixed.includes(sticky.church)) sticky.church = fixed.length === 1 ? fixed[0] : '';
  const modeTabs = closed ? '' : `<div class="citabs" id="addMode" style="max-width:520px;margin-bottom:16px"><button data-mode="one" class="${S.addMode !== 'group' ? 'on' : ''}">👤 شاب واحد</button><button data-mode="group" class="${S.addMode === 'group' ? 'on' : ''}">👥 مجموعة من نفس الإبراشية</button></div>`;
  const wireMode = () => $$('#addMode button').forEach(b => b.onclick = () => { S.addMode = b.dataset.mode; route(); });
  if (!closed && S.addMode === 'group') { vAddGroup(m, fixed, sticky, modeTabs); wireMode(); return; }
  m.innerHTML = head('حجز جديد', fixed ? dioSub(fixed) : 'سجّل بيانات الشاب') + modeTabs +
  (closed ? '<div class="msg bad">الحجز مقفول حالياً. كلم الأدمن.</div>' :
  `${!s.open ? '<div class="msg" style="margin-bottom:16px">الحجز مقفول للخدام — انت كأدمن تقدر تسجل عادي.</div>' : ''}
  <div class="addwrap">
    <div class="card" id="addCard">
      <div id="last" hidden></div>
      <form id="af" class="grid" novalidate>${bookingFields(sticky, { fixed })}<div class="full" id="am"></div>
        <div class="full"><button class="btn pri" id="aSave" type="submit" style="width:100%;min-height:54px;font-size:18px">${ico('plus')}حفظ الحجز</button></div></form>
      <p class="small mut" style="margin:12px 0 0">سجّل الشاب بعد ما يدفع بس.</p>
    </div>
    <div class="card" id="recent"><h3>آخر اللي سجلتهم</h3><div id="rl"></div><a class="btn ghost sm" href="#bookings" style="margin-top:6px">${adm ? 'كل الحجوزات' : 'كل حجوزاتي'} ←</a></div>
  </div>`);
  if (closed) return;
  wireMode();
  const f = $('#af'), nameIn = $('[name=name]', f), phoneIn = $('[name=phone]', f);
  wireDiocese(f);
  const drawRecent = () => {
    const mine = S.bookings.filter(b => b.servant === S.user.username).sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 8);
    $('#rl').innerHTML = mine.length ? mine.map(b => `<div class="recent"><span class="code">${esc(b.id)}</span><span><b>${esc(b.name)}</b><div class="small mut">${esc(b.church)}</div></span><span style="text-align:end">${fmt(b.paid)}<div>${payTag(b.pay)}</div></span></div>`).join('') : '<div class="empty" style="padding:20px">لسه ما سجلتش حد</div>';
  };
  drawRecent();
  // فحص الرقم أول ما يكمل 11 رقم
  let lastChecked = '';
  const checkPhone = async p => {
    const w = $('#pwarn');
    if (!/^01[0125]\d{8}$/.test(p)) { w.hidden = true; lastChecked = ''; return; }
    if (p === lastChecked) return; lastChecked = p;
    try { const r = await api('checkPhone', { phone: p }); if (lastChecked !== p) return;
      w.hidden = !r.exists; if (r.exists) { w.innerHTML = `<div class="msg bad">الرقم ده متسجل قبل كده باسم <b>${esc(r.name)}</b> (سيريال ${esc(r.id)})</div>`; phoneIn.classList.remove('good'); phoneIn.classList.add('bad'); }
    } catch (e) {}
  };
  const phoneRun = wirePhone(phoneIn, $('.phint', f), checkPhone);
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); phoneIn.focus(); } });
  f.onsubmit = e => {
    e.preventDefault();
    const d = formData(f), er = checkForm(d);
    if (er) { $('#am').innerHTML = `<div class="msg bad">${esc(er)}</div>`; return; }
    busy($('#aSave'), async () => {
      try {
        const r = await api('add', d); const b = r.booking;
        S.lastRegion = b.region;
        try { localStorage.setItem('confRegion', b.region); localStorage.setItem('confSticky', JSON.stringify({ region: b.region, church: b.church, bus: b.bus, pay: b.pay })); } catch (x) {}
        S.bookings.push(b); drawRecent();
        $('#am').innerHTML = ''; $('#pwarn').hidden = true; lastChecked = '';
        nameIn.value = ''; phoneIn.value = ''; phoneRun(); $$('[name=gender]', f).forEach(x => { x.checked = false; });
        const L = $('#last'); L.hidden = false;
        L.innerHTML = `<div class="lastok"><div class="ser"><small>السيريال</small><b>${esc(b.id)}</b></div><div><b style="font-size:18px">✓ اتسجل ${esc(b.name)}</b><div class="mut">${esc(b.church)} · ${fmt(b.paid)} ج ${busTag(b.bus)} ${payTag(b.pay)}</div>${b.status === 'waitlist' ? '<div style="color:var(--warn);font-weight:700">على قائمة الانتظار — المنطقة كاملة</div>' : ''}</div></div>`;
        nameIn.focus();
        refresh().then(drawRecent).catch(() => {});
      } catch (x) { $('#am').innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
  nameIn.focus();
}

/* ---------------- تسجيل مجموعة من نفس الإبراشية ---------------- */
function vAddGroup(m, fixed, sticky, modeTabs) {
  const adm = isAdmin(), reg = sticky.region || S.lastRegion || '';
  m.innerHTML = head('حجز جديد', fixed ? dioSub(fixed) : 'سجّل مجموعة') + modeTabs + `
  <div class="card" style="max-width:1100px">
    <div id="gDone" hidden></div>
    <form id="gf" class="grid" novalidate>
      ${fixed ? `<input type="hidden" name="region" value="">` : `<div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المنطقة</div><div class="chips">${S.regions.map(r => `<label style="--c:${RC[r.k]}"><input type="radio" name="region" value="${r.k}" ${reg === r.k ? 'checked' : ''}><span class="dot"></span>${r.n}</label>`).join('')}</div></div>`}
      <label class="f full">الإبراشية (للمجموعة كلها)<select name="church" required data-cur="${esc(sticky.church || '')}" ${fixed ? `data-fixed="${esc(JSON.stringify(fixed))}"` : ''}></select></label>
      <div><div class="small" style="font-weight:600;margin-bottom:6px">المواصلات (للكل)</div><div class="chips">${Object.entries(BUS).map(([k, n]) => `<label><input type="radio" name="bus" value="${k}" ${sticky.bus === k ? 'checked' : ''}>${k === 'bus' ? '🚌 ' : ''}${n}${priceOf(k) ? ` <span class="mut" style="font-weight:400">— ${fmt(priceOf(k))} ج</span>` : ''}</label>`).join('')}</div></div>
      <div><div class="small" style="font-weight:600;margin-bottom:6px">النوع (للكل)</div>${genChips(sticky.gender)}</div>
      <div><div class="small" style="font-weight:600;margin-bottom:6px">وسيلة الدفع (للكل)</div><div class="chips">${Object.entries(PAY).map(([k, n]) => `<label><input type="radio" name="pay" value="${k}" ${sticky.pay === k ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
    </form>
    <p class="small mut" style="margin:14px 0 8px">اكتب الاسم والموبايل لكل شاب. Enter بعد الموبايل بيفتح صف جديد. لو حد مختلف في المواصلات أو الدفع غيّره في الصف بتاعه.</p>
    <div class="tbl"><table class="gtbl"><thead><tr><th>#</th><th>الاسم</th><th>الموبايل</th><th>النوع</th><th>المواصلات</th><th>الدفع</th><th></th></tr></thead><tbody id="gRows"></tbody></table></div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px">
      <button class="btn" id="gAdd" type="button">${ico('plus')}صف جديد</button>
      <span style="flex:1"></span><b id="gTot" style="font-size:18px"></b>
    </div>
    <div id="gMsg" style="margin-top:10px"></div>
    <button class="btn pri" id="gSave" type="button" style="width:100%;min-height:54px;font-size:18px;margin-top:10px">${ico('plus')}حفظ المجموعة</button>
    <p class="small mut" style="margin:12px 0 0">سجّل الشباب بعد ما يدفعوا بس. كل واحد بياخد سيريال، والسيريالات بتبقى ورا بعض.</p>
  </div>`;
  const gf = $('#gf'), tb = $('#gRows');
  wireDiocese(gf);
  const opt = (map, v) => `<option value="">زي الكل</option>` + Object.entries(map).map(([k, n]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${n}</option>`).join('');
  const addRow = (focus, d) => {
    d = d || {};
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="code gi"></td><td><input class="gn" value="${esc(d.name || '')}" autocomplete="off" placeholder="الاسم بالكامل"></td>
      <td><input class="gp" type="tel" value="${esc(d.phone || '')}" inputmode="tel" maxlength="24" dir="ltr" autocomplete="off" placeholder="01xxxxxxxxx" title=""></td>
      <td><select class="gg">${opt(GEN, d.gender)}</select></td><td><select class="gb">${opt(BUS, d.bus)}</select></td><td><select class="gy">${opt(PAY, d.pay)}</select></td>
      <td><button type="button" class="x" title="شيل الصف">×</button></td>`;
    tb.appendChild(tr); renum(); calc();
    if (focus) $('.gn', tr).focus();
    return tr;
  };
  const realRows = () => $$('tr', tb).filter(t => !t.classList.contains('gerr'));
  const renum = () => realRows().forEach((tr, i) => { $('.gi', tr).textContent = i + 1; });
  const normP = cleanPhone;
  const rowsData = () => realRows().map(tr => ({ tr, name: $('.gn', tr).value.trim(), phone: normP($('.gp', tr).value), gender: $('.gg', tr).value, bus: $('.gb', tr).value, pay: $('.gy', tr).value }));
  const calc = () => {
    const d = formData(gf), rs = rowsData().filter(r => r.name || r.phone), cnt = {};
    rs.forEach(r => { if (r.phone) cnt[r.phone] = (cnt[r.phone] || 0) + 1; });
    let tot = 0;
    rowsData().forEach(r => {
      const st = phoneState(r.phone), inp = $('.gp', r.tr);
      if (inp.value !== r.phone) inp.value = r.phone;
      const done = r.phone.length >= 11 || document.activeElement !== inp;
      const bad = r.phone && ((st.bad || (done && !st.ok)) || cnt[r.phone] > 1);
      inp.classList.toggle('bad', !!bad); inp.classList.toggle('good', !!st.ok && !bad); inp.title = st.t || '';
      const fe = r.tr.dataset.err || '', fmtErr = /^(الرقم لازم|بعد 01|الرقم زيادة|الرقم ناقص)/.test(fe);
      const want = r.phone && done && !st.ok ? (st.bad ? st.t : 'الرقم ناقص — لازم 11 رقم') : (st.bad ? st.t : '');
      if (want && cnt[r.phone] <= 1) setErr(r.tr, want); else if (fmtErr) setErr(r.tr, '');
      if (r.name || r.phone) tot += priceOf(r.bus || d.bus) || 0;
      if (cnt[r.phone] > 1) setErr(r.tr, 'الرقم متكرر في نفس المجموعة'); else if (r.tr.dataset.err === 'الرقم متكرر في نفس المجموعة') setErr(r.tr, '');
    });
    $('#gTot').textContent = `${fmt(rs.length)} شاب · ${fmt(tot)} ج`;
  };
  const setErr = (tr, msg) => {
    tr.dataset.err = msg || '';
    let nx = tr.nextElementSibling;
    if (nx && nx.classList.contains('gerr')) { if (!msg) nx.remove(); else nx.firstChild.textContent = msg; return; }
    if (msg) { const e = document.createElement('tr'); e.className = 'gerr'; e.innerHTML = '<td colspan="7"></td>'; e.firstChild.textContent = msg; tr.after(e); }
  };
  tb.addEventListener('input', calc);
  tb.addEventListener('change', calc);
  tb.addEventListener('click', e => { const x = e.target.closest('button.x'); if (!x) return; const tr = x.closest('tr'); setErr(tr, ''); tr.remove(); if (!realRows().length) addRow(true); renum(); calc(); });
  tb.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const tr = e.target.closest('tr');
    if (e.target.classList.contains('gn')) { $('.gp', tr).focus(); return; }
    if (e.target.classList.contains('gp')) { let nx = tr.nextElementSibling; while (nx && nx.classList.contains('gerr')) nx = nx.nextElementSibling; nx ? $('.gn', nx).focus() : addRow(true); }
  });
  // فحص الرقم لو متسجل قبل كده (لما يخرج من الخانة)
  tb.addEventListener('focusout', async e => {
    if (!e.target.classList.contains('gp')) return;
    const tr = e.target.closest('tr'), p = normP(e.target.value);
    if (!/^01[0125]\d{8}$/.test(p)) return;
    try { const r = await api('checkPhone', { phone: p }); if (normP($('.gp', tr).value) !== p) return;
      if (r.exists) { $('.gp', tr).classList.add('bad'); setErr(tr, `متسجل قبل كده باسم ${r.name} (سيريال ${r.id})`); } else if (/متسجل قبل كده/.test(tr.dataset.err || '')) setErr(tr, '');
    } catch (x) {}
  });
  gf.addEventListener('change', calc);
  $('#gAdd').onclick = () => addRow(true);
  for (let i = 0; i < 5; i++) addRow(i === 0);
  $('#gSave').onclick = e => {
    const d = formData(gf), rows = rowsData().filter(r => r.name || r.phone);
    const msg = t => { $('#gMsg').innerHTML = t ? `<div class="msg bad">${esc(t)}</div>` : ''; };
    if (!d.church) return msg('اختار الإبراشية');
    if (!d.region) return msg('اختار المنطقة');
    if (!d.bus) return msg('اختار المواصلات للمجموعة');
    if (!d.pay) return msg('اختار وسيلة الدفع للمجموعة');
    if (!d.gender && rows.some(r => !r.gender)) return msg('اختار النوع للمجموعة (أو لكل صف)');
    if (!rows.length) return msg('اكتب شاب واحد على الأقل');
    msg('');
    busy(e.currentTarget, async () => {
      try {
        const r = await api('addGroup', { region: d.region, church: d.church, bus: d.bus, pay: d.pay, gender: d.gender, rows: rows.map(x => ({ name: x.name, phone: x.phone, gender: x.gender, bus: x.bus, pay: x.pay })) });
        try { localStorage.setItem('confSticky', JSON.stringify({ region: d.region, church: d.church, bus: d.bus, pay: d.pay, gender: d.gender })); } catch (x) {}
        r.saved.forEach(x => { S.bookings.push(x.booking); const tr = rows[x.i].tr; setErr(tr, ''); tr.remove(); });
        r.failed.forEach(x => setErr(rows[x.i].tr, x.error));
        if (!realRows().length) addRow(false);
        renum(); calc();
        if (r.saved.length) {
          const ids = r.saved.map(x => Number(x.booking.id)), tot = r.saved.reduce((a, x) => a + x.booking.paid, 0);
          $('#gDone').hidden = false;
          $('#gDone').innerHTML = `<div class="lastok"><div class="ser"><small>السيريالات</small><b style="font-size:20px;white-space:nowrap">${ids.length > 1 ? 'من ' + Math.min(...ids) + ' لـ ' + Math.max(...ids) : ids[0]}</b></div><div><b style="font-size:18px">✓ اتسجل ${fmt(r.saved.length)} شاب — ${esc(d.church)}</b><div class="mut">اتدفع ${fmt(tot)} ج</div>
            <div class="small" style="margin-top:6px">${r.saved.map(x => `<span class="pill off" style="margin:2px">${esc(x.booking.id)} · ${esc(x.booking.name)}</span>`).join('')}</div></div></div>`;
          toast(`✓ اتسجل ${r.saved.length} شاب`);
        }
        if (r.failed.length) msg(`فيه ${r.failed.length} صف ما اتحفظش — السبب مكتوب تحت كل واحد، صلّحه واحفظ تاني.`);
        refresh().catch(() => {});
      } catch (x) { msg(x.message); }
    });
  };
}

/* ---------------- users ---------------- */
function vUsers(m) {
  const cnt = {}, money = {}; S.bookings.forEach(b => { if (b.status !== 'cancelled') cnt[b.servant] = (cnt[b.servant] || 0) + 1; money[b.servant] = (money[b.servant] || 0) + b.paid; if (b.pay) { money[b.servant + '|' + b.pay] = (money[b.servant + '|' + b.pay] || 0) + b.paid; } });
  m.innerHTML = head('المستخدمين', 'الخدام والأدمن اللي بيدخلوا النظام', `<button class="btn pri" id="nu">${ico('plus')}إضافة خادم</button>`) +
  `<div class="tbl"><table class="stack"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الصلاحية</th><th>المنطقة</th><th>الحجوزات</th><th>الفلوس اللي حصّلها</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${S.users.map(u => `<tr data-u="${esc(u.username)}"><td>${u.role === 'servant' ? `<a href="#s-${esc(u.username)}" style="color:inherit"><b>${esc(u.name)}</b></a>` : `<b>${esc(u.name)}</b>`}</td><td><span dir="ltr">${esc(u.username)}</span></td><td>${ROLE[u.role]}</td><td>${u.role !== 'servant' ? 'كل المناطق' : dioCell(u)}</td><td class="num">${fmt(cnt[u.username] || 0)}</td><td class="num">${fmt(money[u.username] || 0)} ج<div class="small mut">بنك ${fmt(money[u.username + '|bank'] || 0)} · أورنج ${fmt(money[u.username + '|orange'] || 0)}</div></td>
  <td>${u.active ? '<span class="pill confirmed">نشط</span>' : '<span class="pill off">موقوف</span>'}${u.role !== 'admin' && u.checkin ? ' <span class="pill bus">الحضور</span>' : ''}${u.selfLink ? ' <span class="pill pay-orange">لينك</span>' : ''}</td><td><div class="acts"><button class="btn sm" data-a="edit">تعديل</button><button class="btn sm" data-a="pw">كلمة السر</button></div></td></tr>`).join('')}
  </tbody></table></div>`;
  $('#nu').onclick = () => userDlg(null);
  $('tbody', m).addEventListener('click', e => {
    const a = e.target.closest('button[data-a]'); if (!a) return;
    const u = S.users.find(x => x.username === a.closest('tr').dataset.u);
    a.dataset.a === 'edit' ? userDlg(u) : pwDlg(u);
  });
}
const dioCell = u => {
  const own = (u.dioceses || []).length ? u.dioceses : (u.region && u.region !== 'all' ? (S.dioceses[u.region] || []) : []);
  if (!own.length) return '<span style="color:var(--bad)">مش متحددة</span>';
  const regs = [...new Set(own.map(dioRegionC).filter(Boolean))];
  return `${regs.map(regionTag).join(' ')}<div class="small mut">${own.length <= 3 ? own.map(esc).join('، ') : fmt(own.length) + ' إبراشية'}</div>`;
};
const randPw = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 8; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
function userDlg(u) {
  const isNew = !u; u = u || { role: 'servant', region: '', active: true };
  const self = !isNew && u.username === S.user.username;
  const m = modal({ title: isNew ? 'إضافة خادم' : 'تعديل ' + u.name,
    body: `<form id="uf" class="grid" novalidate>
      <label class="f">الاسم<input name="name" value="${esc(u.name)}" required></label>
      <label class="f">اسم المستخدم <small>إنجليزي من غير مسافات</small><input name="username" dir="ltr" value="${esc(u.username)}" ${isNew ? '' : 'disabled'} autocomplete="off"></label>
      ${isNew ? `<label class="f">كلمة السر<span style="display:flex;gap:8px"><input name="password" dir="ltr" value="${randPw()}"><button type="button" class="btn sm" id="gp" style="min-height:46px">جديدة</button></span></label>` : ''}
      <label class="f">الصلاحية<select name="role" ${self ? 'disabled' : ''}><option value="servant" ${u.role === 'servant' ? 'selected' : ''}>خادم — يسجّل بس</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>أدمن — يتحكم في كل حاجة</option><option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>مشاهدة فقط — يشوف من غير ما يغيّر</option></select></label>
      <div class="full" id="regWrap"><div class="small" style="font-weight:600;margin-bottom:4px">الإبراشيات اللي يسجّل لها <span class="mut" style="font-weight:400">— ممكن من أكتر من منطقة. الخادم بيختار منهم بس</span></div>
        <div class="diopick">${S.regions.map(r => { const cur = (u.dioceses && u.dioceses.length) ? u.dioceses : (u.region === r.k ? (S.dioceses[r.k] || []) : []); const xs = S.dioceses[r.k] || [];
          return `<fieldset style="--c:${RC[r.k]}"><legend><label><input type="checkbox" class="dall" data-r="${r.k}"> <span class="dot"></span> ${esc(r.n)} <span class="mut small">(الكل)</span></label></legend>
          ${xs.map(x => `<label><input type="checkbox" name="dio" value="${esc(x)}" data-r="${r.k}" ${cur.includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</fieldset>`; }).join('')}</div>
        <div class="small mut" id="dioCount" style="margin-top:6px"></div></div>
      ${self ? '' : `<label class="switch full" id="ciWrap"><input type="checkbox" name="checkin" ${u.checkin ? 'checked' : ''}><span class="knob"></span>يقدر يسجّل الحضور يوم المؤتمر (ركوب الباص / دخول البيت)</label>`}
      ${self ? '' : `<div class="full" id="slWrap"><label class="switch"><input type="checkbox" name="selfLink" ${u.selfLink ? 'checked' : ''}><span class="knob"></span>لينك تسجيل للشباب (الشاب اللي دفع يسجّل نفسه، والخادم يأكّد)</label>${S.settings.selfReg ? '' : '<div class="small" style="color:var(--warn);margin-top:4px">الخاصية مقفولة للكل دلوقتي — فعّلها من الإعدادات عشان اللينك يشتغل</div>'}</div>`}
      ${isNew || self ? '' : `<label class="switch full"><input type="checkbox" name="active" ${u.active ? 'checked' : ''}><span class="knob"></span>الحساب نشط (لو قفلته مش هيقدر يدخل)</label>`}
      <div class="full" id="um"></div></form>`,
    foot: `<button class="btn pri" id="uSave">${isNew ? 'إضافة' : 'حفظ'}</button><button class="btn" id="uX">رجوع</button>` });
  $('#uX', m.el).onclick = m.close;
  const dioSync = () => {
    S.regions.forEach(r => { const all = $$(`[name=dio][data-r="${r.k}"]`, m.el), on = all.filter(x => x.checked).length, h = $(`.dall[data-r="${r.k}"]`, m.el); if (h) { h.checked = all.length && on === all.length; h.indeterminate = on > 0 && on < all.length; } });
    const n = $$('[name=dio]:checked', m.el).length; $('#dioCount', m.el).textContent = n ? `مختار ${fmt(n)} إبراشية` : 'لسه ما اخترتش إبراشيات';
  };
  $$('.dall', m.el).forEach(h => h.onchange = () => { $$(`[name=dio][data-r="${h.dataset.r}"]`, m.el).forEach(x => { x.checked = h.checked; }); dioSync(); });
  $$('[name=dio]', m.el).forEach(x => x.onchange = dioSync); dioSync();
  const roleSel = $('[name=role]', m.el), syncRole = () => { $('#regWrap', m.el).hidden = roleSel.value !== 'servant'; if ($('#ciWrap', m.el)) $('#ciWrap', m.el).hidden = roleSel.value !== 'servant'; if ($('#slWrap', m.el)) $('#slWrap', m.el).hidden = roleSel.value !== 'servant'; };
  roleSel.onchange = syncRole; syncRole();
  $('#gp', m.el) && ($('#gp', m.el).onclick = () => { $('[name=password]', m.el).value = randPw(); });
  $('#uSave', m.el).onclick = e => {
    const f = $('#uf', m.el), d = formData(f);
    const dios = $$('[name=dio]:checked', f).map(x => x.value);
    if ((self ? 'admin' : d.role) === 'servant' && !dios.length) { $('#um', m.el).innerHTML = '<div class="msg bad">اختار إبراشية واحدة على الأقل للخادم</div>'; return; }
    const body = { isNew, username: isNew ? d.username : u.username, name: d.name, role: self ? 'admin' : d.role, region: '', dioceses: dios, password: d.password, active: isNew || self ? true : !!$('[name=active]', f).checked, checkin: self ? true : !!($('[name=checkin]', f) || {}).checked, selfLink: !self && d.role === 'servant' && !!($('[name=selfLink]', f) || {}).checked };
    busy(e.currentTarget, async () => {
      try {
        await api('userSave', body); m.close(); await reload();
        if (isNew) credDlg(body.name, body.username, body.password); else toast('اتحفظ');
      } catch (x) { $('#um', m.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}
function pwDlg(u) {
  const m = modal({ title: 'كلمة سر جديدة لـ ' + u.name, size: 'sm',
    body: `<label class="f">كلمة السر الجديدة<span style="display:flex;gap:8px"><input id="np" dir="ltr" value="${randPw()}"><button type="button" class="btn sm" id="gp" style="min-height:46px">جديدة</button></span></label><div id="pm" style="margin-top:12px"></div>`,
    foot: `<button class="btn pri" id="pS">تغيير</button><button class="btn" id="pX">رجوع</button>` });
  $('#pX', m.el).onclick = m.close; $('#gp', m.el).onclick = () => { $('#np', m.el).value = randPw(); };
  $('#pS', m.el).onclick = e => busy(e.currentTarget, async () => {
    const p = $('#np', m.el).value.trim();
    try { await api('userReset', { username: u.username, password: p }); m.close(); credDlg(u.name, u.username, p); }
    catch (x) { $('#pm', m.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
  });
}
function credDlg(name, user, pw) {
  const link = location.href.split('#')[0];
  const txt = `أهلاً ${name}\nده حسابك على نظام حجز ${S.settings.title}:\nالرابط: ${link}\nاسم المستخدم: ${user}\nكلمة السر: ${pw}`;
  const m = modal({ title: 'بيانات الدخول', size: 'sm', body: `<p class="mut" style="margin-top:0">ابعت البيانات دي للخادم (كلمة السر مش هتظهر تاني):</p><pre style="background:var(--soft);padding:14px;border-radius:10px;white-space:pre-wrap;font:inherit;margin:0" id="ct"></pre>`,
    foot: `<button class="btn pri" id="cp">نسخ</button><a class="btn" id="wa" target="_blank" rel="noopener">إرسال واتساب</a><button class="btn" id="cX">تم</button>` });
  $('#ct', m.el).textContent = txt;
  $('#wa', m.el).href = 'https://wa.me/?text=' + encodeURIComponent(txt);
  $('#cX', m.el).onclick = m.close;
  $('#cp', m.el).onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('اتنسخ'); } catch (e) { toast('انسخ النص يدوي', 'bad'); } };
}

/* ---------------- أماكن التجمع (للي حاجزين باص) ---------------- */
const gatherHtml = g => g && (g.place || g.time) ? `<div class="gather"><b>🚌 التجمع للباص</b>${g.place ? `<div>📍 ${esc(g.place)}</div>` : ''}${g.time ? `<div>🕒 ${esc(g.time)}</div>` : ''}${g.map ? `<a class="btn sm" href="${esc(g.map)}" target="_blank" rel="noopener">افتح المكان على الخريطة</a>` : ''}</div>` : '';
function gatherDlg(done) {
  const G = JSON.parse(JSON.stringify(S.gather || { regions: {}, dioceses: {} }));
  const allDio = []; S.regions.forEach(r => (S.dioceses[r.k] || []).forEach(c => allDio.push([r.k, c])));
  const row = (v, attrs) => `<div class="grid g3" ${attrs}><label class="f">المكان<input data-f="place" value="${esc((v || {}).place || '')}" placeholder="مثلاً: كنيسة مارجرجس — شبرا"></label><label class="f">الميعاد<input data-f="time" value="${esc((v || {}).time || '')}" placeholder="مثلاً: الخميس 5 فبراير 6 الصبح"></label><label class="f">لينك الخريطة <small>اختياري</small><input data-f="map" dir="ltr" value="${esc((v || {}).map || '')}" placeholder="https://maps.app.goo.gl/..."></label></div>`;
  const md = modal({ title: '📍 مكان وميعاد التجمع', body: '<div id="gdB"></div>', foot: '<button class="btn pri" id="gdS">حفظ</button><button class="btn" id="gdX">رجوع</button>' });
  const draw = () => {
    $('#gdB', md.el).innerHTML = `<p class="small mut" style="margin-top:0">بيظهر للشباب اللي حاجزين <b>باص</b> بس، في لينك «اعرف السيريال والتسكين». اكتب مكان لكل منطقة، ولو إبراشية معينة بتتجمع في مكان تاني ضيفها تحت.</p>
      ${S.regions.map(r => `<fieldset class="ldb" data-r="${r.k}"><legend><b>${esc(r.n)}</b></legend>${row(G.regions[r.k], '')}</fieldset>`).join('')}
      <h3 style="margin:16px 0 8px">إبراشيات ليها مكان مختلف</h3>
      ${Object.keys(G.dioceses).map(c => `<fieldset class="ldb" data-d="${esc(c)}"><legend><b>${esc(c)}</b> <button type="button" class="btn sm" data-del="${esc(c)}" style="color:var(--bad)">شيل</button></legend>${row(G.dioceses[c], '')}</fieldset>`).join('') || '<p class="small mut">مفيش — كل الإبراشيات بتتجمع في مكان منطقتها.</p>'}
      <div style="display:flex;gap:8px;margin-top:8px"><select id="gdNew"><option value="">ضيف إبراشية…</option>${allDio.filter(([, c]) => !G.dioceses[c]).map(([k, c]) => `<option>${esc(c)}</option>`).join('')}</select></div>`;
    const collect = () => {
      $$('[data-r]', md.el).forEach(fs => { const o = {}; $$('[data-f]', fs).forEach(i => { o[i.dataset.f] = i.value.trim(); }); G.regions[fs.dataset.r] = o; });
      $$('[data-d]', md.el).forEach(fs => { const o = {}; $$('[data-f]', fs).forEach(i => { o[i.dataset.f] = i.value.trim(); }); G.dioceses[fs.dataset.d] = o; });
    };
    md.collect = collect;
    $('#gdNew', md.el).onchange = e => { if (!e.target.value) return; collect(); G.dioceses[e.target.value] = { place: '', time: '', map: '' }; draw(); };
    $$('[data-del]', md.el).forEach(b => b.onclick = () => { collect(); delete G.dioceses[b.dataset.del]; draw(); });
  };
  draw();
  $('#gdX', md.el).onclick = md.close;
  $('#gdS', md.el).onclick = e => {
    md.collect();
    const bad = [...Object.values(G.regions), ...Object.values(G.dioceses)].find(v => v.map && !/^https?:\/\//.test(v.map));
    if (bad) { toast('لينك الخريطة لازم يبدأ بـ https://', 'bad'); return; }
    busy(e.currentTarget, async () => { try { const r = await api('gatherSave', G); S.gather = r.gather; md.close(); toast('اتحفظ'); done && done(); } catch (x) { toast(x.message, 'bad'); } });
  };
}

/* ---------------- التسكين ---------------- */
const HS = { sel: new Set(), q: '', dio: '', gen: '', bld: '', data: null };
const roomsLink = () => location.origin + location.pathname + '?room';
const findLink = c => location.origin + location.pathname + '?find=' + c;
// «101-110: 4» ↔ قايمة أوض
const parseRooms = txt => {
  const out = [], errs = [];
  String(txt || '').split('\n').map(l => l.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).trim()).filter(Boolean).forEach(l => {
    const m = l.match(/^(\S+?)\s*(?:-|–|ل|لـ|to)\s*(\S+?)\s*[:=،,\s]\s*(\d+)/) , one = l.match(/^(\S+?)\s*[:=،,\s]\s*(\d+)\s*(سرير|سراير)?$/);
    if (m && /^\d+$/.test(m[1]) && /^\d+$/.test(m[2])) { const a = +m[1], b = +m[2]; if (b < a || b - a > 300) { errs.push(l); return; } for (let i = a; i <= b; i++) out.push({ no: String(i), beds: +m[3] }); }
    else if (one) out.push({ no: one[1].replace(/:$/, ''), beds: +one[2] });
    else errs.push(l);
  });
  return { rooms: out, errs };
};
const roomsText = rooms => {
  const lines = []; let i = 0;
  while (i < rooms.length) {
    let j = i; while (j + 1 < rooms.length && /^\d+$/.test(rooms[j + 1].no) && /^\d+$/.test(rooms[j].no) && +rooms[j + 1].no === +rooms[j].no + 1 && rooms[j + 1].beds === rooms[i].beds) j++;
    lines.push(j > i ? `${rooms[i].no}-${rooms[j].no}: ${rooms[i].beds}` : `${rooms[i].no}: ${rooms[i].beds}`); i = j + 1;
  }
  return lines.join('\n');
};
function vHousing(m) {
  m.innerHTML = head('التسكين', 'وزّع الشباب المؤكدين على المباني والأوض', `<button class="btn" id="hsLay">${ico('gear')}المباني والغرف</button><button class="btn" id="hsAuto">⚡ تسكين تلقائي</button><button class="btn" id="hsX">Excel</button><button class="btn" id="hsRf">${ico('refresh')}تحديث</button>`) + '<div id="hsBody"><div class="empty"><span class="spin"></span></div></div>';
  const load = btn => busy(btn, async () => { try { HS.data = await api('houseData'); draw(); } catch (e) { $('#hsBody').innerHTML = `<div class="msg bad">${esc(e.message)}</div>`; } });
  const draw = () => {
    const D = HS.data, L = D.layout, at = {}, occ = {}, staff = {};
    D.placed.forEach(p => { if (p.staff) staff[p.id] = p.name; });
    D.placed.forEach(p => { at[p.id] = p; (occ[p.building + '|' + p.room] = occ[p.building + '|' + p.room] || []).push(p.id); });
    const ppl = {}; D.people.forEach(p => { ppl[p.id] = p; });
    [...HS.sel].forEach(id => { if (!ppl[id] && !staff[id]) HS.sel.delete(id); });
    if (!L.buildings.length) { $('#hsBody').innerHTML = `<div class="card empty"><p>لسه ماضفتش المباني والأوض.</p><button class="btn pri" id="hsLay2">ضيف المباني والغرف</button></div>`; $('#hsLay2').onclick = () => layoutDlg(L, () => load()); return; }
    if (!L.buildings.some(b => b.id === HS.bld)) HS.bld = L.buildings[0].id;
    let beds = 0; L.buildings.forEach(b => b.rooms.forEach(r => { beds += r.beds; }));
    const un = D.people.filter(p => !at[p.id]), dios = [...new Set(D.people.map(p => p.church))].sort();
    const q = HS.q.trim().toLowerCase(), shown = un.filter(p => (!HS.dio || p.church === HS.dio) && (!HS.gen || (HS.gen === 'none' ? !p.gender : p.gender === HS.gen)) && (!q || p.name.toLowerCase().includes(q) || p.id === q)).sort((a, b) => a.church.localeCompare(b.church) || Number(a.id) - Number(b.id));
    const B = L.buildings.find(b => b.id === HS.bld), nm = id => staff[id] || (ppl[id] || {}).name || id;
    const selAssigned = [...HS.sel].filter(id => at[id]).length, gc = g => un.filter(p => g === 'none' ? !p.gender : p.gender === g).length;
    const free = k => { let c = 0; L.buildings.filter(b => b.kind === k).forEach(b => b.rooms.forEach(r => { c += r.beds - (occ[b.id + '|' + r.no] || []).length; })); return c; };
    $('#hsBody').innerHTML = `
      <div class="kpis" style="margin-bottom:14px">
        <div class="card kpi"><span>السراير</span><b>${fmt(beds)}</b></div><div class="card kpi"><span>متسكنين</span><b style="color:var(--ok)">${fmt(D.placed.length)}</b></div>
        <div class="card kpi"><span>لسه</span><b style="color:${un.length ? 'var(--warn)' : 'inherit'}">${fmt(un.length)}</b></div><div class="card kpi"><span>سراير فاضية</span><b>${fmt(beds - D.placed.length)}</b></div></div>
      <div class="card pubcard">
        <div><b>🔎 لينك الشباب: اعرف السيريال والتسكين</b><div class="small mut">لينك واحد لكل الشباب — كل واحد يكتب رقم موبايله أو اسمه ويعرف السيريال بتاعه${L.published ? ' وأوضته' : ''}.</div></div>
        ${L.lookupCode ? `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="linkbox" dir="ltr" style="flex:1;min-width:200px">${esc(findLink(L.lookupCode))}</span><button class="btn sm pri" id="hsCp">نسخ</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('اعرف السيريال' + (L.published ? ' والتسكين' : '') + ' بتاعك في ' + S.settings.title + ' — اكتب رقم موبايلك أو اسمك هنا:\n' + findLink(L.lookupCode))}">💬 واتساب</a><button class="btn sm" id="hsLkNew">لينك جديد</button><button class="btn sm" id="hsLkOff" style="color:var(--bad)">وقف اللينك</button></div>`
          : `<div><button class="btn pri" id="hsLkNew">${ico('link')}اعمل اللينك</button></div>`}
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px"><button class="btn sm" id="hsGat">📍 مكان وميعاد التجمع</button><span class="small mut">${Object.keys((S.gather || {}).regions || {}).length + Object.keys((S.gather || {}).dioceses || {}).length ? 'بيظهر للي حاجزين باص في نفس اللينك' : 'لسه ماحددتوش'}</span></div>
        <label class="switch" style="margin-top:4px"><input type="checkbox" id="hsPub" ${L.published ? 'checked' : ''}><span class="knob"></span><b>أظهر التسكين للشباب</b></label>
        <div class="small mut">${L.published ? 'شغال — الشاب بيشوف المبنى والأوضة جنب السيريال.' : 'مقفول — اللينك بيطلّع السيريال بس. شغّله لما تخلّص التسكين.'}</div></div>
      <div class="selbar" ${HS.sel.size ? '' : 'hidden'}><b>مختار ${fmt(HS.sel.size)}</b><span class="mut small">دوس على أوضة عشان تسكّنهم فيها</span><span style="flex:1"></span><button class="btn sm" data-g="m">👦 خليهم ذكر</button><button class="btn sm" data-g="f">👧 خليهم أنثى</button>${selAssigned ? `<button class="btn sm" id="hsUn" style="color:var(--bad)">شيل ${fmt(selAssigned)} من أوضهم</button>` : ''}<button class="btn sm" id="hsClr">إلغاء الاختيار</button></div>
      <div class="hsgrid">
        <div class="card hsun"><h3>مش متسكنين <span class="mut">(${fmt(un.length)})</span></h3>
          <div class="tools"><div class="search">${ico('search')}<input id="hsQ" placeholder="الاسم أو السيريال" value="${esc(HS.q)}"></div></div>
          <div class="gtabs">${[['', 'الكل', un.length], ['m', '👦 ولاد', gc('m')], ['f', '👧 بنات', gc('f')]].concat(gc('none') ? [['none', '⚠️ من غير نوع', gc('none')]] : []).map(([k, n, c]) => `<button data-gen="${k}" class="${HS.gen === k ? 'on' : ''}">${n} <span>${fmt(c)}</span></button>`).join('')}</div>
          ${gc('none') ? '<div class="small" style="color:var(--warn);margin-top:6px">فيه حجوزات من غير نوع — اختارهم ودوس «خليهم ذكر/أنثى».</div>' : ''}
          <select id="hsDio" style="margin-top:8px"><option value="">كل الإبراشيات</option>${dios.map(d => `<option ${d === HS.dio ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
          ${shown.length ? `<button class="btn sm ghost" id="hsAll" style="margin-top:8px">اختار الـ ${fmt(shown.length)} الظاهرين</button>` : ''}
          <div class="hslist">${shown.length ? shown.map(p => `<label class="${HS.sel.has(p.id) ? 'on' : ''}"><input type="checkbox" data-id="${esc(p.id)}" ${HS.sel.has(p.id) ? 'checked' : ''}><span><b>${esc(p.name)}</b><small>${GEN[p.gender] ? (p.gender === 'm' ? '👦 ' : '👧 ') : '⚠️ '}${esc(p.church)} · ${esc(p.id)}</small></span></label>`).join('') : `<div class="empty small">${un.length ? 'مفيش نتايج' : '✓ كله اتسكن'}</div>`}</div></div>
        <div><div class="citabs btabs">${L.buildings.map(b => { let c = 0, n = 0; b.rooms.forEach(r => { c += r.beds; n += (occ[b.id + '|' + r.no] || []).length; }); return `<button data-b="${esc(b.id)}" class="${b.id === HS.bld ? 'on' : ''}">${esc(b.name)}${b.kind ? `<em class="kind k-${b.kind}">${HKIND[b.kind]}</em>` : ''} <span>${fmt(n)}/${fmt(c)}</span></button>`; }).join('')}</div>
          ${L.buildings.some(b => b.kind) ? `<div class="small mut" style="margin-top:6px">السراير الفاضية: 👦 ولاد ${fmt(free('m'))} · 👧 بنات ${fmt(free('f'))}${L.buildings.some(b => !b.kind) ? ' · وفيه مباني من غير نوع' : ''}</div>` : ''}
          ${B.kind === 's' ? '<div class="msg" style="margin-top:12px">🙏 ده مكان الخدام — الشباب مابيتسكنوش هنا. اكتب أسماء الخدام بإيدك في كل أوضة.</div>' : ''}
          ${L.buildings.some(b => b.kind === 's') ? '' : '<div class="small mut" style="margin-top:6px">عشان تكتب أسماء الخدام: حدد شقة الخدام «خدام» من «المباني والغرف».</div>'}
          <div class="rooms">${B.rooms.map(r => { const ids = occ[B.id + '|' + r.no] || [], full = ids.length >= r.beds;
            return `<div class="room ${full ? 'full' : ''} ${HS.sel.size && B.kind !== 's' ? 'target' : ''} ${B.kind === 's' ? 'staffroom' : ''}" data-room="${esc(r.no)}"><div class="rh"><b>أوضة ${esc(r.no)}</b><span class="${full ? '' : 'mut'}">${fmt(ids.length)}/${fmt(r.beds)}</span></div>
              <div class="bar"><i style="width:${Math.min(100, ids.length / r.beds * 100)}%"></i></div>
              <div class="chipsr">${ids.map(id => `<button class="pchip ${staff[id] ? 'staff' : ''} ${HS.sel.has(id) ? 'on' : ''}" data-id="${esc(id)}" title="${staff[id] ? 'خادم' : esc((ppl[id] || {}).church || '')}">${staff[id] ? '🙏 ' : ''}${esc(nm(id))}</button>`).join('')}${'<i class="slot"></i>'.repeat(Math.max(0, r.beds - ids.length))}${full || B.kind !== 's' ? '' : '<button class="addstaff" title="اكتب اسم خادم في الأوضة دي">+ اكتب اسم خادم</button>'}</div></div>`; }).join('')}</div></div>
      </div>`;
    const toggle = id => { HS.sel.has(id) ? HS.sel.delete(id) : HS.sel.add(id); draw(); };
    $('#hsQ').oninput = e => { HS.q = e.target.value; const pos = e.target.selectionStart; draw(); const i = $('#hsQ'); i.focus(); i.setSelectionRange(pos, pos); };
    $('#hsDio').onchange = e => { HS.dio = e.target.value; draw(); };
    $$('[data-gen]', m).forEach(b => b.onclick = () => { HS.gen = b.dataset.gen; draw(); });
    $$('.selbar [data-g]', m).forEach(b => b.onclick = e => busy(e.currentTarget, async () => { try { const r = await api('setGender', { ids: [...HS.sel], gender: b.dataset.g }); toast(`اتحدد ${GEN[b.dataset.g]} لـ ${fmt(r.changed)}`); HS.data = await api('houseData'); draw(); } catch (x) { toast(x.message, 'bad'); } }));
    $('#hsAll') && ($('#hsAll').onclick = () => { shown.forEach(p => HS.sel.add(p.id)); draw(); });
    $('#hsClr').onclick = () => { HS.sel.clear(); draw(); };
    $('#hsUn') && ($('#hsUn').onclick = e => busy(e.currentTarget, async () => { try { await api('houseUnassign', { ids: [...HS.sel].filter(id => at[id]) }); HS.sel.clear(); HS.data = await api('houseData'); draw(); } catch (x) { toast(x.message, 'bad'); } }));
    $('#hsCp') && ($('#hsCp').onclick = async () => { try { await navigator.clipboard.writeText(findLink(L.lookupCode)); toast('اتنسخ'); } catch (e) { toast('انسخه يدوي', 'bad'); } });
    $('#hsGat').onclick = () => gatherDlg(() => draw());
    $('#hsLkNew').onclick = async e => {
      if (L.lookupCode && await ask('لينك جديد؟', 'اللينك القديم هيبطل، ولازم تبعت الجديد للشباب تاني.', 'اعمل لينك جديد', 'bad') == null) return;
      busy(e.currentTarget, async () => { try { const r = await api('houseLink', {}); HS.data.layout.lookupCode = r.lookupCode; draw(); toast('اتعمل اللينك — ابعته للشباب'); } catch (x) { toast(x.message, 'bad'); } });
    };
    $('#hsLkOff') && ($('#hsLkOff').onclick = async e => {
      if (await ask('وقف اللينك؟', 'اللي معاه اللينك مش هيقدر يدوّر بيه. تقدر تعمل لينك جديد بعدين.', 'وقف', 'bad') == null) return;
      try { await api('houseLink', { off: true }); HS.data.layout.lookupCode = ''; draw(); toast('اللينك وقف'); } catch (x) { toast(x.message, 'bad'); }
    });
    $('#hsPub').onchange = async e => { try { await api('housePublish', { on: e.target.checked }); HS.data.layout.published = e.target.checked; draw(); toast(e.target.checked ? 'الشباب يقدروا يشوفوا أوضهم دلوقتي' : 'التسكين اتخفى'); } catch (x) { toast(x.message, 'bad'); e.target.checked = !e.target.checked; } };
    $$('.hslist input', m).forEach(c => c.onchange = () => toggle(c.dataset.id));
    $$('.citabs button[data-b]', m).forEach(b => b.onclick = () => { HS.bld = b.dataset.b; draw(); });
    $('.rooms', m).addEventListener('click', e => {
      const ch = e.target.closest('.pchip'); if (ch) { toggle(ch.dataset.id); return; }
      const ad = e.target.closest('.addstaff');
      if (ad) { staffDlg(B, ad.closest('.room').dataset.room, async () => { HS.data = await api('houseData'); draw(); }); return; }
      const rm = e.target.closest('.room'); if (!rm) return;
      if (!HS.sel.size) { if (B.kind !== 's') toast('اختار شباب الأول من القايمة أو من الأوض', 'bad'); return; }
      if (B.kind === 's' && [...HS.sel].some(id => !staff[id])) { toast('ده مكان الخدام — اكتب أسماءهم بزرار «+ اكتب اسم خادم»', 'bad'); return; }
      rm.classList.add('busy');
      (async () => { try { await api('houseAssign', { ids: [...HS.sel], building: HS.bld, room: rm.dataset.room }); HS.sel.clear(); HS.data = await api('houseData'); draw(); } catch (x) { rm.classList.remove('busy'); toast(x.message, 'bad'); } })();
    });
  };
  $('#hsRf').onclick = e => load(e.currentTarget);
  $('#hsLay').onclick = () => HS.data && layoutDlg(HS.data.layout, () => load());
  $('#hsAuto').onclick = async e => {
    if (!HS.data) return;
    const sel = [...HS.sel].filter(id => !HS.data.placed.some(p => p.id === id));
    const scope = sel.length ? `الـ ${fmt(sel.length)} اللي انت مختارهم` : 'كل اللي لسه مش متسكنين';
    if (await ask('تسكين تلقائي', `هيسكّن ${scope} في الأوض الفاضية: الولاد في مباني الولاد والبنات في مباني البنات، وكل إبراشية مع بعض قد ما ينفع. مباني الخدام مش هيتحط فيها حد. اللي متسكنين خلاص مش هيتحركوا، وتقدر تعدّل بعدها.`, 'سكّن') == null) return;
    busy(e.currentTarget, async () => { try { const r = await api('houseAuto', { ids: sel }); HS.sel.clear(); toast(`اتسكن ${fmt(r.placed)}${r.left ? ` — ${fmt(r.left)} مالهمش مكان` : ''}${r.noGender ? ` — ${fmt(r.noGender)} من غير نوع اتسابوا` : ''}`, r.left || r.noGender ? 'bad' : ''); HS.data = await api('houseData'); draw(); } catch (x) { toast(x.message, 'bad'); } });
  };
  $('#hsX').onclick = () => {
    if (!window.XLSX || !HS.data) { toast('ثانية واحدة… المكتبة لسه بتحمل', 'bad'); return; }
    const D = HS.data, bn = {}, ppl = {}; D.layout.buildings.forEach(b => { bn[b.id] = b.name; }); D.people.forEach(p => { ppl[p.id] = p; });
    const order = {}; let i = 0; D.layout.buildings.forEach(b => b.rooms.forEach(r => { order[b.id + '|' + r.no] = i++; }));
    const rows = D.placed.slice().sort((a, b) => order[a.building + '|' + a.room] - order[b.building + '|' + b.room] || Number(a.id) - Number(b.id))
      .map(p => ({ 'المبنى': bn[p.building], 'الأوضة': p.room, 'السيريال': p.staff ? 'خادم' : Number(p.id), 'الاسم': p.staff ? p.name : (ppl[p.id] || {}).name, 'النوع': GEN[(ppl[p.id] || {}).gender] || '', 'الإبراشية': (ppl[p.id] || {}).church }));
    const un = D.people.filter(p => !D.placed.some(x => x.id === p.id)).map(p => ({ 'السيريال': Number(p.id), 'الاسم': p.name, 'الإبراشية': p.church }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'التسكين');
    D.layout.buildings.forEach(b => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.filter(r => r['المبنى'] === b.name)), b.name.replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 31)));
    if (un.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(un), 'مش متسكنين');
    wb.Workbook = { Views: [{ RTL: true }] }; XLSX.writeFile(wb, `التسكين ${S.settings.title}.xlsx`);
  };
  load();
}
function staffDlg(B, room, done) {
  const names = [...new Set(S.users.filter(u => u.role !== 'viewer').map(u => u.name))];
  const md = modal({ title: `خدام في ${B.name} — أوضة ${room}`, size: 'sm',
    body: `<label class="f">اسم الخادم <small>أكتر من واحد؟ كل اسم في سطر</small><textarea id="stN" rows="3" list="stL" placeholder="مثلاً: أبونا ...&#10;مينا عادل"></textarea></label>
      ${names.length ? `<div class="small mut" style="margin-top:8px">أو اختار من المستخدمين:</div><div class="chipsr" style="margin-top:6px">${names.map(n => `<button type="button" class="pchip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      <div id="stM" style="margin-top:10px"></div>`,
    foot: `<button class="btn pri" id="stOk">سكّن</button><button class="btn" id="stX">رجوع</button>` });
  const ta = $('#stN', md.el); ta.focus();
  $$('[data-n]', md.el).forEach(b => b.onclick = () => { const cur = ta.value.trim(); ta.value = (cur ? cur + '\n' : '') + b.dataset.n; b.disabled = true; });
  $('#stX', md.el).onclick = md.close;
  $('#stOk', md.el).onclick = e => {
    const list = ta.value.split(/\n|،|,/).map(x => x.trim()).filter(Boolean);
    if (!list.length) { $('#stM', md.el).innerHTML = '<div class="msg bad">اكتب اسم الخادم</div>'; return; }
    busy(e.currentTarget, async () => { try { await api('houseStaff', { building: B.id, room, names: list }); md.close(); toast('اتسكن ' + list.join('، ')); done && done(); } catch (x) { $('#stM', md.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; } });
  };
}
function layoutDlg(L, done) {
  let bl = L.buildings.length ? L.buildings.map(b => ({ id: b.id, name: b.name, kind: b.kind || '', txt: roomsText(b.rooms) })) : [{ id: '', name: 'مبنى 1', kind: '', txt: '' }];
  const md = modal({ title: 'المباني والغرف', body: '<div id="ldB"></div>', foot: `<button class="btn pri" id="ldS">حفظ</button><button class="btn" id="ldAdd">${ico('plus')}مبنى</button><button class="btn" id="ldImp">📊 من ملف Excel</button><input type="file" id="ldF" accept=".xlsx,.xls" hidden><button class="btn" id="ldX">رجوع</button>` });
  const draw = () => {
    $('#ldB', md.el).innerHTML = `<p class="small mut" style="margin-top:0">كل سطر أوضة: <bdi dir="ltr"><b>101: 4</b></bdi> يعني أوضة 101 فيها 4 سراير. ولمجموعة أوض ورا بعض: <bdi dir="ltr"><b>101-120: 4</b></bdi>.</p>` +
      bl.map((b, i) => { const p = parseRooms(b.txt), beds = p.rooms.reduce((a, r) => a + r.beds, 0);
        return `<fieldset class="ldb" data-i="${i}"><div style="display:flex;gap:8px;align-items:end"><label class="f" style="flex:1">اسم المبنى / الدور<input class="ldn" value="${esc(b.name)}"></label><label class="f" style="width:130px">لمين؟<select class="ldk"><option value="">—</option>${Object.entries(HKIND).map(([k, n]) => `<option value="${k}" ${b.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${bl.length > 1 ? `<button class="btn sm" data-del="${i}" style="color:var(--bad);min-height:46px">مسح المبنى</button>` : ''}</div>
          <label class="f" style="margin-top:8px">الأوض<textarea class="ldt" rows="6" dir="ltr" placeholder="101-110: 4&#10;111: 6&#10;201-215: 3">${esc(b.txt)}</textarea></label>
          <div class="small ${p.errs.length ? '' : 'mut'} ldsum" style="${p.errs.length ? 'color:var(--bad)' : ''}">${p.errs.length ? 'سطر مش مفهوم: ' + esc(p.errs[0]) : `${fmt(p.rooms.length)} أوضة · ${fmt(beds)} سرير`}</div></fieldset>`; }).join('');
    $$('.ldb', md.el).forEach(fs => {
      const i = +fs.dataset.i;
      $('.ldn', fs).oninput = e => { bl[i].name = e.target.value; };
      $('.ldk', fs).onchange = e => { bl[i].kind = e.target.value; };
      $('.ldt', fs).oninput = e => { bl[i].txt = e.target.value; const p = parseRooms(e.target.value), s2 = $('.ldsum', fs); s2.style.color = p.errs.length ? 'var(--bad)' : ''; s2.className = 'small ldsum' + (p.errs.length ? '' : ' mut'); s2.textContent = p.errs.length ? 'سطر مش مفهوم: ' + p.errs[0] : `${fmt(p.rooms.length)} أوضة · ${fmt(p.rooms.reduce((a, r) => a + r.beds, 0))} سرير`; };
    });
    $$('[data-del]', md.el).forEach(x => x.onclick = () => { bl.splice(+x.dataset.del, 1); draw(); });
  };
  draw();
  $('#ldX', md.el).onclick = md.close;
  $('#ldAdd', md.el).onclick = () => { bl.push({ id: '', name: 'مبنى ' + (bl.length + 1), kind: '', txt: '' }); draw(); };
  // استيراد من ملف Excel: كل شيت = مبنى/دور، فيه عمود «الغرفة» وتحته صف لكل سرير
  $('#ldImp', md.el).onclick = () => $('#ldF', md.el).click();
  $('#ldF', md.el).onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (!window.XLSX) { toast('ثانية واحدة… مكتبة Excel لسه بتحمل', 'bad'); return; }
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }), got = [];
      wb.SheetNames.forEach(sn => {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
        const hi = rows.findIndex(r => (r || []).some(c => /الغرفة|الغرف|أوضة/.test(String(c || '')))); if (hi < 0) return;
        const hr = rows[hi].map(c => String(c || '')), rc = hr.findIndex(c => /الغرفة|الغرف|أوضة/.test(c)), bc = hr.findIndex(c => /السراير|سرير|السرير/.test(c));
        if (bc < 0) return;
        const rooms = []; let cur = null;
        rows.slice(hi + 1).forEach(r => { r = r || []; const rn = r[rc], bd = r[bc];
          if (rn != null && String(rn).trim() !== '') { cur = { no: String(rn).trim(), beds: 0 }; rooms.push(cur); }
          if (cur && bd != null && String(bd).trim() !== '' && !isNaN(Number(String(bd).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x))))) cur.beds++; });
        const ok = rooms.filter(r => r.beds > 0); if (!ok.length) return;
        const title = String((rows[0] || []).find(c => c) || sn).replace(/[ـ]/g, '').replace(/\s+/g, ' ').trim();
        got.push({ id: '', name: title.replace(/^مبني\s+/, 'مبنى ').slice(0, 60), kind: /خدام/.test(title + sn) ? 's' : '', txt: roomsText(ok) });
      });
      if (!got.length) { toast('ماقدرتش ألاقي أوض في الملف — لازم يبقى فيه عمود «الغرفة» وعمود «السراير»', 'bad'); return; }
      const keepIds = bl.filter(b => b.id);
      if (keepIds.length && await ask('استبدال المباني؟', `الملف فيه ${got.length} مبنى/دور. هيحلّوا محل المباني الحالية (لو فيه حد متسكن في أوضة اتشالت، الحفظ هيرفض).`, 'استبدل') == null) return;
      bl = got; draw(); toast(`اتقرا ${got.length} مبنى/دور — حدد لكل واحد ولاد ولا بنات واحفظ`);
    } catch (x) { toast('الملف ده مش بيتقري', 'bad'); }
  };
  $('#ldS', md.el).onclick = e => {
    const out = [];
    for (const b of bl) { const p = parseRooms(b.txt); if (p.errs.length) { toast(`${b.name}: سطر مش مفهوم «${p.errs[0]}»`, 'bad'); return; } if (!p.rooms.length) { toast(`${b.name}: مفيش أوض`, 'bad'); return; } out.push({ id: b.id, name: b.name.trim(), kind: b.kind || '', rooms: p.rooms }); }
    busy(e.currentTarget, async () => { try { await api('houseLayout', { buildings: out }); md.close(); toast('اتحفظ'); done && done(); } catch (x) { toast(x.message, 'bad'); } });
  };
}
/* صفحة لينك الشباب: ?find=CODE → بحث بالموبايل أو الاسم → السيريال والتسكين */
async function showFind(code) {
  const P = $('#selfreg'); $('#login').hidden = true; $('#app').hidden = true; $('#boot').hidden = true; P.hidden = false;
  P.innerHTML = '<div class="loading"><span class="spin"></span>جاري التحميل…</div>';
  let info;
  try { info = await api('findMe', { code }); }
  catch (e) { P.innerHTML = `<div class="sr"><div class="card sr-card" style="margin-top:40px"><h2>اللينك مش شغال</h2><p class="mut">${esc(e.message)}</p></div></div>`; return; }
  document.title = info.title + ' — اعرف السيريال';
  P.innerHTML = `<div class="sr"><header class="sr-head"><div class="brand"><i><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></i>${esc(info.title)}</div>${info.subtitle ? `<p>${esc(info.subtitle)}</p>` : ''}</header><div class="card sr-card">
    <h2>اعرف السيريال${info.published ? ' والتسكين' : ''} بتاعك</h2>
    <form id="fmf" class="grid" novalidate style="margin-top:12px"><label class="f full">رقم موبايلك أو اسمك<input name="q" autocomplete="off" placeholder="01xxxxxxxxx أو الاسم الأول واسم الأب" style="font-size:18px"></label>
    <button class="btn pri full" id="fmGo" style="min-height:52px;font-size:18px">ابحث</button></form><div id="fmr" style="margin-top:16px"></div></div></div>`;
  const f = $('#fmf'); $('[name=q]', f).focus();
  f.onsubmit = e => {
    e.preventDefault();
    const q = formData(f).q.trim(), box = $('#fmr');
    if (!q) return;
    busy($('#fmGo'), async () => {
      try {
        const r = await api('findMe', { code, q });
        if (r.many) { box.innerHTML = `<div class="msg">فيه ${fmt(r.many)} أسماء شبه كده — اكتب اسمك بالكامل، أو ابحث برقم موبايلك.</div>`; return; }
        const rs = r.results || [];
        box.innerHTML = !rs.length ? `<div class="msg bad">مالقيناش حجز ${/\d{6}/.test(cleanPhone(q)) ? 'بالرقم ده' : 'بالاسم ده'}. جرّب ${/\d{6}/.test(cleanPhone(q)) ? 'اسمك' : 'رقم موبايلك'}، ولو لسه مش لاقي كلّم الخادم بتاعك.</div>`
          : rs.map(x => `<div class="roomres" style="margin-bottom:10px"><div><b style="font-size:18px">${esc(x.name)}</b><div class="small mut">${esc(x.church)} · <span dir="ltr" style="display:inline-block;direction:ltr;unicode-bidi:isolate">${esc(x.phone)}</span></div></div>
            <div class="rr" style="margin-top:10px"><small>السيريال</small><b style="font-size:48px">${esc(x.id)}</b></div>
            ${x.waitlist ? '<div style="color:var(--warn);font-weight:700">على قائمة الانتظار</div>' : ''}
            ${x.room ? `<div class="rb" style="font-size:20px">${esc(x.building)} — أوضة ${esc(x.room)}</div>` : r.published && !x.waitlist ? '<div class="small mut" style="margin-top:6px">لسه ماتسكنتش — اسأل الخادم بتاعك</div>' : ''}
            ${x.bus && !x.waitlist ? gatherHtml(x.gather) : ''}</div>`).join('');
      } catch (x) { box.innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}
/* صفحة الشاب: ?room → يكتب السيريال ويعرف المبنى والأوضة */
async function showRoomLookup() {
  const P = $('#selfreg'); $('#login').hidden = true; $('#app').hidden = true; $('#boot').hidden = true; P.hidden = false;
  P.innerHTML = '<div class="loading"><span class="spin"></span>جاري التحميل…</div>';
  let info; try { info = await api('roomLookup', {}); } catch (e) { P.innerHTML = `<div class="sr"><div class="card sr-card"><p class="msg bad">${esc(e.message)}</p></div></div>`; return; }
  document.title = info.title + ' — التسكين';
  P.innerHTML = `<div class="sr"><header class="sr-head"><div class="brand"><i><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></i>${esc(info.title)}</div><p>اعرف مكانك في المبيت</p></header><div class="card sr-card">
    ${info.published ? `<h2>التسكين</h2><form id="rlf" class="grid" novalidate style="margin-top:12px"><label class="f full">رقم السيريال بتاعك<input name="id" inputmode="numeric" dir="ltr" autocomplete="off" placeholder="مثلاً 245" style="font-size:22px;text-align:center"></label><button class="btn pri full" id="rlGo" style="min-height:52px;font-size:18px">اعرف أوضتي</button></form><div id="rlr" style="margin-top:16px"></div>`
      : `<h2>التسكين لسه ماتعلنش</h2><p class="mut">هيتعلن قريب — جرّب تاني بعدين.</p>`}</div></div>`;
  const f = $('#rlf'); if (!f) return;
  $('[name=id]', f).focus();
  f.onsubmit = e => {
    e.preventDefault();
    busy($('#rlGo'), async () => {
      const box = $('#rlr');
      try {
        const r = await api('roomLookup', { id: formData(f).id });
        box.innerHTML = r.notFound ? '<div class="msg bad">مفيش حجز مؤكد بالسيريال ده. اتأكد من الرقم.</div>'
          : r.none ? `<div class="msg">أهلاً ${esc(r.name)} — لسه ماتسكنتش. اسأل الخادم بتاعك.</div>${gatherHtml(r.gather)}`
          : r.room ? `<div class="roomres"><div class="small mut">${esc(r.name)} · سيريال ${esc(r.id)}</div><div class="rb">${esc(r.building)}</div><div class="rr"><small>أوضة</small><b>${esc(r.room)}</b></div>${r.mates.length ? `<div class="small" style="margin-top:12px"><b>معاك في الأوضة:</b> ${r.mates.map(esc).join('، ')}</div>` : ''}${gatherHtml(r.gather)}</div>`
          : '<div class="msg bad">اكتب رقم السيريال</div>';
      } catch (x) { box.innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}

/* ---------------- لينك تسجيل الشباب ---------------- */
// تصغير الصورة قبل الرفع (أسرع على النت الضعيف)
const imgToB64 = (file, max) => new Promise((res, rej) => {
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const k = Math.min(1, (max || 1600) / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
  };
  im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('الصورة دي مش بتفتح — صوّرها تاني أو ابعت سكرين شوت')); };
  im.src = url;
});
// عرض صورة الإيصال/البطاقة من Drive
async function showReqImage(r, kind) {
  const md = modal({ title: (kind === 'idCard' ? 'بطاقة ' : 'إيصال ') + r.name, body: '<div class="empty"><span class="spin"></span></div>', foot: '<button class="btn" data-x>رجوع</button>' });
  $('[data-x]', md.el).onclick = md.close;
  try {
    const f = await api('reqImage', { id: r.id, kind });
    $('.body', md.el).innerHTML = `<img class="reqimg" src="data:${esc(f.mime || 'image/jpeg')};base64,${f.b64}" alt="">${f.url ? `<a class="btn sm" style="margin-top:10px" href="${esc(f.url)}" target="_blank" rel="noopener">افتحها في Drive</a>` : ''}`;
  } catch (x) { $('.body', md.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
}
const linkUrl = c => location.origin + location.pathname + '?r=' + c;
const linkMsg = c => `سجّل في ${S.settings.title} من اللينك ده بعد ما تدفع:\n${linkUrl(c)}`;
const RQ = { tab: 'pending', q: '', list: [] };
function vRequests(m) {
  const adm = isAdmin(), me = S.user;
  const mine = !adm && me.linkCode;
  const linksAdm = adm ? S.users.filter(u => u.selfLink) : [];
  m.innerHTML = head('طلبات اللينك', adm ? 'الشباب اللي سجلوا نفسهم من لينكات الخدام' : 'الشباب اللي سجلوا نفسهم من اللينك بتاعك — أكّد بعد ما تتأكد إن الشاب دفع', `<button class="btn" id="rqRf">${ico('refresh')}تحديث</button>`) +
  (mine ? `<div class="card linkcard"><div><b>🔗 اللينك بتاعك</b><div class="small mut">ابعته للشباب اللي دفعوا بس. أي حد يسجّل منه بيوصلك هنا تأكّده.</div></div>
      <div class="linkbox" dir="ltr">${esc(linkUrl(mine))}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="lkCopy">نسخ اللينك</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(linkMsg(mine))}">💬 ابعته واتساب</a><button class="btn" id="lkNew" style="color:var(--bad)">لينك جديد</button></div></div>`
   : adm ? `<details class="card linkcard"><summary><b>🔗 لينكات الخدام (${fmt(linksAdm.length)})</b></summary>
      ${linksAdm.length ? linksAdm.map(u => `<div class="lkrow"><b>${esc(u.name)}</b><span class="linkbox" dir="ltr">${esc(linkUrl(u.linkCode))}</span><button class="btn sm" data-copy="${esc(linkUrl(u.linkCode))}">نسخ</button><button class="btn sm" data-reset="${esc(u.username)}" style="color:var(--bad)">جديد</button></div>`).join('')
        : '<p class="small mut">مفيش خادم متفعّل له اللينك. فعّله من <a href="#users">المستخدمين</a> ← تعديل ← «لينك تسجيل للشباب».</p>'}</details>` : '') +
  `<div class="citabs" style="grid-template-columns:repeat(3,1fr);margin-top:14px">
     <button data-t="pending">مستنيين <span id="rqP"></span></button><button data-t="confirmed">اتأكدوا <span id="rqC"></span></button><button data-t="rejected">اترفضوا <span id="rqR"></span></button></div>
   <div class="tools" style="margin-top:14px"><div class="search">${ico('search')}<input id="rqQ" placeholder="الاسم أو الموبايل" value="${esc(RQ.q)}"></div></div>
   <div id="rqList"><div class="empty"><span class="spin"></span></div></div>`;
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('اتنسخ'); } catch (e) { toast('انسخه يدوي', 'bad'); } };
  if (mine) {
    $('#lkCopy').onclick = () => copy(linkUrl(mine));
    $('#lkNew').onclick = async () => {
      if (await ask('لينك جديد؟', 'اللينك القديم هيبطل خالص، واللي معاه مش هيقدر يسجّل منه. الطلبات اللي وصلت قبل كده مش هتتأثر.', 'اعمل لينك جديد', 'bad') == null) return;
      try { const r = await api('linkReset'); S.user.linkCode = r.linkCode; toast('اتعمل لينك جديد — ابعته تاني'); route(); } catch (x) { toast(x.message, 'bad'); }
    };
  }
  m.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]'); if (c) return copy(c.dataset.copy);
    const rs = e.target.closest('[data-reset]'); if (!rs) return;
    if (await ask('لينك جديد؟', 'اللينك القديم للخادم ده هيبطل.', 'اعمل لينك جديد', 'bad') == null) return;
    try { await api('linkReset', { username: rs.dataset.reset }); await refresh(); route(); toast('اتعمل لينك جديد'); } catch (x) { toast(x.message, 'bad'); }
  });
  const draw = () => {
    $$('.citabs button', m).forEach(b => b.classList.toggle('on', b.dataset.t === RQ.tab));
    ['pending', 'confirmed', 'rejected'].forEach((k, i) => { $(['#rqP', '#rqC', '#rqR'][i]).textContent = fmt(RQ.list.filter(r => r.status === k).length); });
    const q = RQ.q.trim().toLowerCase(), qd = cleanPhone(q);
    const rows = RQ.list.filter(r => r.status === RQ.tab && (!q || r.name.toLowerCase().includes(q) || (qd && r.phone.includes(qd))));
    $('#rqList').innerHTML = rows.length ? rows.map(r => `<div class="card onc" data-id="${esc(r.id)}">
      <div class="top"><div><b style="font-size:18px">${esc(r.name)}</b>
        <div class="small mut"><span dir="ltr">${esc(r.phone)}</span> · ${esc(r.church)} · ${regionTag(r.region)}</div></div>
        <div style="text-align:end"><b>${fmt(r.price)} ج</b><div>${genTag(r.gender)} ${busTag(r.bus)} ${payTag(r.pay)}</div></div></div>
      <div class="small mut" style="margin-top:6px">بعت الطلب ${esc(r.at)}${adm ? ' · لينك ' + esc(r.servantName) : ''}${r.status === 'confirmed' ? ` · <b style="color:var(--ok)">سيريال ${esc(r.bookingId)}</b> — أكّده ${esc(userName(r.handledBy))}` : ''}${r.status === 'rejected' ? ` · رفضه ${esc(userName(r.handledBy))}${r.note ? ': ' + esc(r.note) : ''}` : ''}</div>
      ${r.dupOf ? `<div class="msg bad" style="margin-top:8px">الرقم ده متسجل في الحجوزات باسم ${esc(r.dupOf.name)} (سيريال ${esc(r.dupOf.id)}) — ارفضه</div>` : ''}
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        ${r.hasReceipt ? '<button class="btn sm" data-img="receipt">🧾 الإيصال</button>' : ''}${r.hasId ? '<button class="btn sm" data-img="idCard">🪪 البطاقة</button>' : ''}
        <a class="btn sm" href="https://wa.me/2${esc(r.phone)}" target="_blank" rel="noopener">💬 واتساب</a><span style="flex:1"></span>
        ${r.status !== 'pending' || isViewer() ? '' : `<button class="btn sm" data-a="rej" style="color:var(--bad)">رفض</button><button class="btn pri" data-a="ok" ${r.dupOf ? 'disabled' : ''}>✓ دفع — أكّد</button>`}
      </div></div>`).join('')
      : `<div class="card empty">${RQ.tab === 'pending' ? 'مفيش طلبات مستنية' : 'مفيش حاجة هنا'}</div>`;
  };
  const load = btn => busy(btn, async () => {
    try { const d = await api('reqList'); RQ.list = d.list; S.reqPending = RQ.list.filter(r => r.status === 'pending').length; buildNav(); $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'requests')); draw(); }
    catch (e) { $('#rqList').innerHTML = `<div class="msg bad">${esc(e.message)}</div>`; }
  });
  $$('.citabs button', m).forEach(b => b.onclick = () => { RQ.tab = b.dataset.t; draw(); });
  $('#rqQ').oninput = e => { RQ.q = e.target.value; draw(); };
  $('#rqRf').onclick = e => load(e.currentTarget);
  $('#rqList').addEventListener('click', async e => {
    const im = e.target.closest('button[data-img]');
    if (im) { const r = RQ.list.find(x => x.id === im.closest('.onc').dataset.id); if (r) showReqImage(r, im.dataset.img); return; }
    const a = e.target.closest('button[data-a]'); if (!a) return;
    const r = RQ.list.find(x => x.id === a.closest('.onc').dataset.id); if (!r) return;
    if (a.dataset.a === 'rej') {
      const reason = await ask('رفض طلب ' + r.name, 'الشاب لو سأل عن حالة طلبه هيعرف إنه اترفض والسبب.', 'رفض', 'bad', 'السبب (اختياري) — مثلاً: مادفعش');
      if (reason == null) return;
      try { await api('reqReject', { id: r.id, reason: reason.trim() }); toast('اترفض'); load(); } catch (x) { toast(x.message, 'bad'); }
      return;
    }
    confirmReq(r, () => load());
  });
  load();
}
function confirmReq(r, done) {
  const md = modal({ title: 'تأكيد ' + r.name, size: 'sm',
    body: `<p class="mut" style="margin-top:0">اتأكد إن الشاب دفع قبل ما تأكّد. تقدر تصلّح أي حاجة غلط.</p>
    ${r.hasReceipt || r.hasId ? `<div class="rcimgs">${r.hasReceipt ? '<figure data-k="receipt"><span class="spin"></span><figcaption>🧾 الإيصال</figcaption></figure>' : ''}${r.hasId ? '<figure data-k="idCard"><span class="spin"></span><figcaption>🪪 البطاقة</figcaption></figure>' : ''}</div>` : ''}
    <form id="rcf" class="grid" novalidate>
      <label class="f full">الاسم<input name="name" value="${esc(r.name)}"></label>
      <label class="f full">الموبايل<input name="phone" type="tel" inputmode="tel" dir="ltr" value="${esc(r.phone)}"><span class="phint"></span></label>
      <div class="full small mut">الإبراشية: <b>${esc(r.church)}</b></div>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">النوع</div>${genChips(r.gender)}</div>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المواصلات</div><div class="chips">${Object.entries(BUS).map(([k, n]) => `<label><input type="radio" name="bus" value="${k}" ${r.bus === k ? 'checked' : ''}>${n} <span class="mut" style="font-weight:400">— ${fmt(priceOf(k))} ج</span></label>`).join('')}</div></div>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">وسيلة الدفع</div><div class="chips">${Object.entries(PAY).map(([k, n]) => `<label><input type="radio" name="pay" value="${k}" ${r.pay === k ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
      <div class="full" id="rcm"></div></form>`,
    foot: `<button class="btn pri" id="rcOk">✓ اتدفع — أكّد الحجز</button><button class="btn" id="rcX">رجوع</button>` });
  wirePhone($('[name=phone]', md.el), $('.phint', md.el));
  $$('.rcimgs figure', md.el).forEach(async fg => {
    fg.onclick = () => showReqImage(r, fg.dataset.k);
    try { const f = await api('reqImage', { id: r.id, kind: fg.dataset.k }); $('.spin', fg).outerHTML = `<img src="data:${esc(f.mime || 'image/jpeg')};base64,${f.b64}" alt="">`; }
    catch (x) { $('.spin', fg).outerHTML = `<div class="small" style="color:var(--bad)">${esc(x.message)}</div>`; }
  });
  $('#rcX', md.el).onclick = md.close;
  $('#rcOk', md.el).onclick = e => busy(e.currentTarget, async () => {
    const d = formData($('#rcf', md.el));
    try {
      if (!d.gender) { $('#rcm', md.el).innerHTML = '<div class="msg bad">اختار النوع</div>'; return; }
      const x = await api('reqConfirm', { id: r.id, name: d.name, phone: d.phone, gender: d.gender, bus: d.bus, pay: d.pay }), b = x.booking;
      md.close(); toast(`✓ اتسجل ${b.name} — سيريال ${b.id}`);
      if (S.bookings) S.bookings.push(b);
      done && done(); refresh().catch(() => {});
    } catch (x) { $('#rcm', md.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
  });
}

/* صفحة الشاب: بيفتح ?r=CODE ويسجّل نفسه */
async function showSelfReg(code) {
  const P = $('#selfreg'); $('#login').hidden = true; $('#app').hidden = true; $('#boot').hidden = true; P.hidden = false;
  P.innerHTML = '<div class="loading"><span class="spin"></span>جاري التحميل…</div>';
  let info;
  try { info = await api('linkInfo', { code }); }
  catch (e) { P.innerHTML = `<div class="sr"><div class="card sr-card"><h2>اللينك مش شغال</h2><p class="mut">${esc(e.message)}</p></div></div>`; return; }
  document.title = info.title + ' — التسجيل';
  const fees = { bus: info.feeBus, self: info.feeSelf }, dl = info.dioceses, one = dl.length === 1 && dl[0].list.length === 1 ? dl[0].list[0] : '';
  const shell = inner => `<div class="sr"><header class="sr-head"><div class="brand"><i><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></i>${esc(info.title)}</div>${info.subtitle ? `<p>${esc(info.subtitle)}</p>` : ''}</header><div class="card sr-card">${inner}</div></div>`;
  const form = () => {
    P.innerHTML = shell(info.open ? `
      <h2>سجّل نفسك</h2><p class="mut" style="margin:4px 0 16px">التسجيل مع <b style="color:var(--ink)">${esc(info.servant)}</b>. <b style="color:var(--bad)">سجّل بعد ما تدفع بس</b> — الخادم هيأكد طلبك بعد ما يتأكد من الدفع ويديك السيريال.</p>
      <form id="srf" class="grid" novalidate>
        <label class="f full">اسمك بالكامل<input name="name" autocomplete="name" required placeholder="الاسم الأول واسم الأب والعيلة"></label>
        <label class="f full">رقم موبايلك<input name="phone" type="tel" inputmode="tel" dir="ltr" maxlength="24" autocomplete="tel" placeholder="01xxxxxxxxx" required><span class="phint"></span></label>
        <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">النوع</div>${genChips('')}</div>
        ${one ? `<input type="hidden" name="church" value="${esc(one)}"><div class="full small mut">الإبراشية: <b style="color:var(--ink)">${esc(one)}</b></div>`
          : `<label class="f full">الإبراشية<select name="church" required><option value="">اختار الإبراشية…</option>${dl.map(g => dl.length > 1 ? `<optgroup label="${esc(g.n)}">${g.list.map(c => `<option>${esc(c)}</option>`).join('')}</optgroup>` : g.list.map(c => `<option>${esc(c)}</option>`).join('')).join('')}</select></label>`}
        <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المواصلات</div><div class="chips">${Object.entries(BUS).map(([k, n]) => `<label><input type="radio" name="bus" value="${k}">${k === 'bus' ? '🚌 ' : ''}${n}${fees[k] ? ` <span class="mut" style="font-weight:400">— ${fmt(fees[k])} ج</span>` : ''}</label>`).join('')}</div></div>
        <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">دفعت إزاي؟</div><div class="chips">${Object.entries(PAY).map(([k, n]) => `<label><input type="radio" name="pay" value="${k}">${n}</label>`).join('')}</div></div>
        <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">الصور</div><div class="uptiles">
          <label class="uptile" data-k="receipt"><input type="file" accept="image/*" hidden><span class="ph">🧾</span><b>صورة إيصال الدفع</b><small>سكرين شوت التحويل</small></label>
          <label class="uptile" data-k="idCard"><input type="file" accept="image/*" hidden><span class="ph">🪪</span><b>صورة البطاقة</b><small>الوش اللي فيه الصورة</small></label></div>
          <div class="small mut" style="margin-top:6px">الصور بتوصل للخادم والمسؤول بس.</div></div>
        <div style="position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full" id="srm"></div>
        <button class="btn pri full" id="srGo" style="min-height:54px;font-size:18px">ابعت طلب التسجيل</button>
      </form>
      <button class="btn ghost" id="srSt" style="margin-top:14px;width:100%">سجّلت قبل كده؟ اعرف حالة طلبك</button>`
      : `<h2>الحجز مقفول دلوقتي</h2><p class="mut">كلّم ${esc(info.servant)} لو عندك سؤال.</p><button class="btn ghost" id="srSt" style="margin-top:14px;width:100%">سجّلت قبل كده؟ اعرف حالة طلبك</button>`);
    $('#srSt').onclick = status;
    const f = $('#srf'); if (!f) return;
    wirePhone($('[name=phone]', f), $('.phint', f));
    const pics = {};
    $$('.uptile', f).forEach(t => {
      const inp = $('input', t);
      inp.onchange = async () => {
        const file = inp.files[0]; inp.value = ''; if (!file) return;
        t.classList.remove('done', 'err'); t.classList.add('busy');
        try { const b = await imgToB64(file); pics[t.dataset.k] = b; t.style.setProperty('--bg', `url(data:image/jpeg;base64,${b})`); t.classList.add('done'); $('small', t).textContent = '✓ اترفعت — دوس تغيّرها'; $('#srm').innerHTML = ''; }
        catch (x) { delete pics[t.dataset.k]; t.classList.add('err'); $('small', t).textContent = x.message; }
        t.classList.remove('busy');
      };
    });
    f.onsubmit = e => {
      e.preventDefault();
      const d = formData(f), msg = t => { $('#srm').innerHTML = t ? `<div class="msg bad">${esc(t)}</div>` : ''; };
      if (!d.name || d.name.trim().split(/\s+/).length < 2) return msg('اكتب اسمك بالكامل');
      if (!okPhone(cleanPhone(d.phone))) return msg('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      if (!d.gender) return msg('اختار النوع: ذكر ولا أنثى');
      if (!d.church) return msg('اختار الإبراشية');
      if (!d.bus) return msg('اختار المواصلات: باص ولا من غير باص');
      if (!d.pay) return msg('اختار دفعت إزاي: بنك ولا أورنج كاش');
      if (!pics.receipt) return msg('ارفع صورة إيصال الدفع');
      if (!pics.idCard) return msg('ارفع صورة البطاقة');
      busy($('#srGo'), async () => {
        try {
          $('#srm').innerHTML = '<div class="msg">⏳ بيرفع الصور… استنى ثواني</div>';
          const r = await api('linkSubmit', Object.assign({ code }, d, { receipt: pics.receipt, idCard: pics.idCard }));
          P.innerHTML = shell(`<div class="sr-ok">✓</div><h2 style="text-align:center">طلبك وصل</h2>
            <p style="text-align:center">${esc(info.servant)} هيأكد تسجيلك أول ما يتأكد من الدفع، وهيبعتلك السيريال.</p>
            <div class="msg" style="margin-top:14px"><b>${esc(d.name.trim())}</b> · <span dir="ltr">${esc(cleanPhone(d.phone))}</span> · ${esc(BUS[d.bus])} · ${fmt(r.price || 0)} ج</div>
            <button class="btn ghost" id="srSt" style="margin-top:14px;width:100%">اعرف حالة طلبك بعدين من هنا</button>`);
          $('#srSt').onclick = status;
        } catch (x) { msg(x.message); }
      });
    };
  };
  const status = () => {
    P.innerHTML = shell(`<h2>حالة طلبك</h2><p class="mut" style="margin:4px 0 16px">اكتب الرقم اللي سجلت بيه.</p>
      <form id="stf" class="grid" novalidate><label class="f full">رقم الموبايل<input name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"><span class="phint"></span></label>
      <div class="full" id="stm"></div><button class="btn pri full" id="stGo">اعرف</button></form>
      <button class="btn ghost" id="srBack" style="margin-top:14px;width:100%">← رجوع للتسجيل</button>`);
    const f = $('#stf'); wirePhone($('[name=phone]', f), $('.phint', f));
    $('#srBack').onclick = form;
    f.onsubmit = e => {
      e.preventDefault();
      busy($('#stGo'), async () => {
        try {
          const r = await api('linkStatus', { code, phone: formData(f).phone }), box = $('#stm');
          box.innerHTML = r.status === 'confirmed' ? `<div class="lastok" style="margin:0"><div class="ser"><small>السيريال</small><b>${esc(r.id)}</b></div><div><b style="font-size:18px">✓ انت متسجل يا ${esc(r.name)}</b>${r.waitlist ? '<div style="color:var(--warn);font-weight:700">على قائمة الانتظار</div>' : ''}</div></div>`
            : r.status === 'pending' ? `<div class="msg">طلبك وصل يا ${esc(r.name)} ومستني تأكيد ${esc(info.servant)} بعد ما يتأكد من الدفع.</div>`
            : r.status === 'rejected' ? `<div class="msg bad">طلبك اترفض${r.note ? ': ' + esc(r.note) : ''}. كلّم ${esc(info.servant)}.</div>`
            : `<div class="msg bad">مفيش طلب بالرقم ده. اتأكد من الرقم أو سجّل من الأول.</div>`;
        } catch (x) { $('#stm').innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
      });
    };
  };
  form();
}

/* ---------------- تسجيل الـ Online (فورم طاليتشو) ---------------- */
const ON = { tab: 'review', q: '', list: [] };
// رسالة الواتساب للأونلاين (من الإعدادات): {الاسم} {الاسم الأول} {الكود} {الاستمارة}
// آخر ميعاد للاستمارة: بعد يومين من يوم إرسال الرسالة
const FORM_DAYS = 2;
const formDeadline = () => {
  const d = new Date(); d.setDate(d.getDate() + FORM_DAYS);
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  return days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()];
};
const DEADLINE_LINE = '⏰ آخر ميعاد تبعتلنا فيه الاستمارة: يوم {الميعاد}.';
const withDeadline = t => {
  if (/\{الميعاد\}/.test(t)) return t;
  const lines = t.split('\n'), i = lines.findIndex(l => /ابعتها|ابعتهالنا|صوّرها|صورها/.test(l));
  if (i < 0) return t + '\n\n' + DEADLINE_LINE;
  lines.splice(i + 1, 0, DEADLINE_LINE); return lines.join('\n');
};
const onlineWa = o => {
  const t = withDeadline(String(S.settings.onlineMsg || '')).replace(/\{الميعاد\}/g, formDeadline()).replace(/\s*[—-]\s*كود الطلب\s*\{الكود\}/g, '').replace(/\{الاسم الأول\}/g, String(o.name || '').split(/\s+/)[0]).replace(/\{الاسم\}/g, o.name || '')
    .replace(/\{الكود\}/g, o.code || '').replace(/\{الاستمارة\}/g, S.settings.formPdf || '');
  return 'https://wa.me/2' + o.phone + '?text=' + encodeURIComponent(t);
};
// الاستمارة كملف PDF: بتتحمّل مرة واحدة، وبتتبعت من قايمة المشاركة (واتساب) مع الرسالة
let FORM_FILE = null;
const loadFormPdf = async () => {
  if (FORM_FILE) return FORM_FILE;
  const r = await fetch(S.settings.formPdf, { cache: 'force-cache' }); if (!r.ok) throw new Error('مش قادر أحمّل الاستمارة');
  FORM_FILE = new File([await r.blob()], 'استمارة حجز - ' + (S.settings.title || 'المؤتمر') + '.pdf', { type: 'application/pdf' });
  return FORM_FILE;
};
const onlineText = o => decodeURIComponent(onlineWa(o).split('text=')[1]).replace(/📄[^\n]*\n?https?:\/\/\S+\.pdf/, '📄 مرفق استمارة الحجز بتاعتك.');
async function sendFormPdf(o, btn) {
  const mark = () => { if (btn) btn.textContent = '📎 اتبعتت كملف ✓'; if (!o.contacted) { o.contacted = true; api('onlineContacted', { code: o.code }).catch(() => {}); } };
  let f = FORM_FILE;
  if (!f) { try { f = await loadFormPdf(); } catch (e) { f = null; } }
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], text: onlineText(o) }); mark(); toast('اختار محادثة ' + o.name.split(' ')[0] + ' في واتساب'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  // الجهاز مش بيدعم مشاركة الملفات: نحمّل الـ PDF ونفتح المحادثة بالرسالة، وانت ترفق الملف
  if (f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }
  window.open(onlineWa(o), '_blank', 'noopener'); mark();
  toast('الاستمارة اتحمّلت — ارفقها في المحادثة اللي اتفتحت 📎', '');
}
const DEFAULT_PAY_MSG = "أهلاً {الاسم الأول} 🙏\nاستلمنا الاستمارة بتاعتك وكله تمام ✅\nفاضل خطوة أخيرة: دفع الاشتراك عشان نأكد حجزك في مؤتمر «طالتشو».\n\n💰 المبلغ: {المبلغ} جنيه ({المواصلات})\n⏰ آخر ميعاد للدفع: يوم {الميعاد}\n\nتقدر تدفع بأي طريقة من دول:\n\n⬅️ تحويل بنكي — بنك مصر\nباسم: ايريني عادل عطا الله حنا\nرقم الحساب: 7520333000003573\n\n⬅️ انستاباي InstaPay\nhttps://ipn.eg/S/erenyattallah88/instapay/9lpjB2\n\n⬅️ اورانج كاش\n01204814021\n(هنضيف 5 جنيه عمولة سحب، يعني تحوّل {مبلغ الأورانج} جنيه)\n\n📸 بعد ما تحوّل ابعتلنا صورة التحويل هنا عشان نأكد حجزك.";
const payText = () => String(S.settings.payMsg || '').trim() || DEFAULT_PAY_MSG;
const payWa = o => {
  const t = payText().replace(/\{الميعاد\}/g, formDeadline()).replace(/\{مبلغ الأورانج\}/g, fmt(priceOf(o.bus) + 5)).replace(/\{الاسم الأول\}/g, String(o.name || '').split(/\s+/)[0]).replace(/\{الاسم\}/g, o.name || '')
    .replace(/\{الكود\}/g, o.code || '').replace(/\{المبلغ\}/g, fmt(priceOf(o.bus))).replace(/\{المواصلات\}/g, BUS[o.bus] || '');
  return 'https://wa.me/2' + o.phone + '?text=' + encodeURIComponent(t);
};
const SERIAL_MSG = "أهلاً {الاسم الأول} 🎉\nتم تأكيد حجزك في مؤتمر شباب جامعة شتاء 2027 «طالتشو» ✅\n\n🎫 رقم السيريال بتاعك: {السيريال}\nاحتفظ بالرقم ده، هتحتاجه يوم المؤتمر.\n\n📍 بيت مارمرقس – أبو تلات، العجمي\n📅 من الجمعة 22 يناير لحد الثلاثاء 26 يناير\n🚌 المواصلات: {المواصلات}\n\nمستنيينك 🙏";
const serialWa = (o, serial) => {
  const t = (String(S.settings.serialMsg || '').trim() || SERIAL_MSG).replace(/\{الاسم الأول\}/g, String(o.name || '').split(/\s+/)[0]).replace(/\{الاسم\}/g, o.name || '')
    .replace(/\{السيريال\}/g, serial || '').replace(/\{المواصلات\}/g, BUS[o.bus] || '');
  return 'https://wa.me/2' + o.phone + '?text=' + encodeURIComponent(t);
};
const FST = { 'جديد': 'off', 'مستني الاستمارة': 'waitlist', 'مستني الدفع': 'waitlist', 'مقبول مبدئياً': 'waitlist', 'قائمة انتظار': 'off', 'مؤكد': 'confirmed', 'مرفوض': 'cancelled', 'مكرر': 'off', 'ملغي': 'cancelled' };
function vOnline(m) {
  loadFormPdf().catch(() => {});
  m.innerHTML = head('تسجيل الـ Online', 'مرحلتين: ① راجع البطاقة والكارنيه وابعت الاستمارة ← ② بعد الدفع أكّد الحجز فياخد سيريال',
    `<button class="btn" id="onRf">${ico('refresh')}تحديث</button>`) +
  `<div class="citabs" style="grid-template-columns:repeat(4,1fr)">
     <button data-t="review">① مراجعة <span id="onW"></span></button>
     <button data-t="form">② مستني الاستمارة <span id="onF"></span></button>
     <button data-t="pay">③ مستني الدفع <span id="onP"></span></button>
     <button data-t="done">اتأكدوا <span id="onD"></span></button>
     <button data-t="all">الكل <span id="onA"></span></button></div>
   <div class="tools" style="margin-top:14px"><div class="search">${ico('search')}<input id="onQ" placeholder="الاسم أو الموبايل أو الكود أو الرقم القومي" value="${esc(ON.q)}"></div></div>
   <div id="onList"><div class="empty"><span class="spin"></span></div></div>`;
  const draw = () => {
    $$('.citabs button', m).forEach(b => b.classList.toggle('on', b.dataset.t === ON.tab));
    $('#onW').textContent = fmt(ON.list.filter(o => o.stage === 'review').length);
    $('#onF').textContent = fmt(ON.list.filter(o => o.stage === 'form').length);
    $('#onP').textContent = fmt(ON.list.filter(o => o.stage === 'pay').length);
    $('#onD').textContent = fmt(ON.list.filter(o => o.confirmed).length);
    $('#onA').textContent = fmt(ON.list.length);
    const q = ON.q.trim().toLowerCase();
    const rows = ON.list.filter(o => (ON.tab === 'all' || o.stage === ON.tab) &&
      (!q || [o.name, o.phone, o.code, o.nid].some(v => String(v || '').toLowerCase().includes(q))));
    $('#onList').innerHTML = rows.length ? rows.map(o => `<div class="card onc" data-code="${esc(o.code)}">
      <div class="top"><div><b style="font-size:18px">${esc(o.name)}</b> <span class="code">${esc(o.code)}</span>
        <div class="small mut"><span dir="ltr">${esc(o.phone)}</span> · ${esc(o.gov)} · ${o.age ? esc(o.age) + ' سنة' : ''} ${o.gender ? '· ' + esc(o.gender) : ''}</div></div>
        <div style="text-align:end"><span class="pill ${FST[o.status] || 'off'}">${esc(o.status || '—')}</span>${o.confirmed ? `<div class="small" style="color:var(--ok);font-weight:700;margin-top:4px">سيريال ${esc(o.bookingId)}</div>` : ''}</div></div>
      <div class="ongrid">
        <div><span>الجامعة</span>${esc(o.university)} ${o.faculty ? '— ' + esc(o.faculty) : ''}</div>
        ${o.diocese ? `<div><span>الإبراشية</span>${esc(o.diocese)}</div>` : ''}
        <div><span>الكنيسة</span>${esc(o.church)}</div>
        <div><span>أب الاعتراف</span>${esc(o.father)} <span dir="ltr">${esc(o.fatherPhone)}</span></div>
        <div><span>المواصلات</span>${busTag(o.bus)} ${fmt(priceOf(o.bus))} ج${!o.confirmed && isAdmin() ? ` <button class="btn sm ghost" data-setbus="${o.bus === 'bus' ? 'self' : 'bus'}" title="غيّر المواصلات">🔄 ${o.bus === 'bus' ? 'خليه من غير باص' : 'زوّد باص'}</button>` : ''}</div>
        <div><span>الرقم القومي</span><span dir="ltr">${esc(o.nid)}</span></div>
        <div><span>اتسجل</span>${esc(o.ts)}</div>
      </div>
      ${o.reason ? `<div class="msg" style="margin-top:8px;padding:8px 12px;font-size:14px;background:color-mix(in srgb,var(--warn) 12%,var(--card))"><b>ملاحظات:</b> ${esc(o.reason)}</div>` : ''}
      ${o.notes ? `<div class="small mut" style="margin-top:4px">ملاحظات: ${esc(o.notes)}</div>` : ''}
      ${o.alreadyBooked && !o.confirmed ? `<div class="msg bad" style="margin-top:8px">الرقم ده متسجل في الحجوزات عن طريق ${esc(userName(o.alreadyBooked.servant))} (سيريال ${esc(o.alreadyBooked.id)})</div>` : ''}
      <div class="row" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        ${o.idCard && /^https:\/\//.test(o.idCard) ? `<a class="btn sm" href="${esc(o.idCard)}" target="_blank" rel="noopener">📄 البطاقة</a>` : ''}
        ${o.uniCard && /^https:\/\//.test(o.uniCard) ? `<a class="btn sm" href="${esc(o.uniCard)}" target="_blank" rel="noopener">📄 الكارنيه</a>` : ''}
        ${o.facebook && /^https:\/\//.test(o.facebook) ? `<a class="btn sm" href="${esc(o.facebook)}" target="_blank" rel="noopener">فيسبوك</a>` : ''}
        ${/^01\d{9}$/.test(o.phone) && o.stage !== 'form' && o.stage !== 'pay' ? `<a class="btn sm" href="https://wa.me/2${esc(o.phone)}" target="_blank" rel="noopener">💬 واتساب</a>` : ''}
        ${o.stage === 'form' && /^01\d{9}$/.test(o.phone) ? `<a class="btn sm ${o.contacted ? '' : 'wa-go'}" data-wa href="${esc(onlineWa(o))}" target="_blank" rel="noopener">📄 ${o.contacted ? 'اتبعتله الاستمارة ✓ (ابعت تاني)' : 'ابعتله الاستمارة واتساب'}</a><button class="btn sm" data-pdf title="من قايمة المشاركة — بتختار محادثته بنفسك">📎 ابعتها كملف</button>` : ''}
        ${o.stage === 'pay' && /^01\d{9}$/.test(o.phone) ? `<a class="btn sm wa-go" href="${esc(payWa(o))}" target="_blank" rel="noopener">💳 ابعتله طريقة الدفع واتساب</a><a class="btn sm" href="https://wa.me/2${esc(o.phone)}" target="_blank" rel="noopener">💬 افتح محادثته</a>` : ''}
        <span style="flex:1"></span>
        ${isViewer() ? '' : o.stage === 'review' ? '<button class="btn sm" data-a="rej" style="color:var(--bad)">رفض</button><button class="btn pri" data-a="approve">① البطاقة والكارنيه تمام</button>'
          : o.stage === 'form' ? '<button class="btn sm" data-a="rej" style="color:var(--bad)">رفض</button><button class="btn pri" data-a="formok">② الاستمارة المختومة وصلت ✓</button>'
          : o.stage === 'pay' ? `<button class="btn sm" data-a="rej" style="color:var(--bad)">رفض</button><button class="btn sm" data-a="formback" title="لو اتنقل بالغلط">↩️ لسه الاستمارة</button><button class="btn pri" data-a="ok" ${o.alreadyBooked ? 'disabled' : ''}>③ اتدفع — أكّد الحجز</button>`
          : o.stage === 'rejected' ? '<button class="btn sm" data-a="reopen">↩️ رجّعه للمراجعة</button>'
          : o.stage === 'done' && o.bookingId ? (() => { const bk = S.bookings.find(x => String(x.id) === String(o.bookingId));
              return (bk ? `<span class="pill ${bk.status}">${esc(ST[bk.status] || bk.status)}</span><button class="btn sm" data-a="bedit">✏️ تعديل الحجز</button>${bk.status === 'cancelled' ? '<button class="btn sm" data-a="brestore">↩️ استرجاع</button>' : '<button class="btn sm" data-a="bcancel" style="color:var(--bad)">إلغاء الحجز</button>'}<button class="btn sm" data-a="unconf" title="يتشال من الحجوزات ويرجع يستنى الدفع">↩️ رجّعه لمستني الدفع</button>` : '<span class="small">الحجز مش موجود في الحجوزات</span>')
                + (/^01\d{9}$/.test(o.phone) && (!bk || bk.status === 'confirmed') ? `<a class="btn pri" href="${esc(serialWa(Object.assign({}, o, bk ? { bus: bk.bus } : {}), o.bookingId))}" target="_blank" rel="noopener">🎫 ابعتله السيريال واتساب</a>` : ''); })() : ''}
      </div></div>`).join('')
      : `<div class="card empty">${ON.tab === 'waiting' ? 'مفيش حد مستني التأكيد' : 'مفيش حاجة هنا'}</div>`;
  };
  const load = btn => busy(btn, async () => {
    try {
      const d = await api('onlineList');
      if (!d.configured) { $('#onList').innerHTML = '<div class="msg">لسه ما ربطتش شيت الفورم. روح <a href="#settings">الإعدادات</a> ← «ربط فورم طاليتشو» والصق رابط الشيت.</div>'; return; }
      ON.list = d.list; S.onlinePending = ON.list.filter(o => o.waiting).length; buildNav(); $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === 'online')); draw();
    } catch (e) { $('#onList').innerHTML = `<div class="msg bad">${esc(e.message)}</div>`; }
  });
  $$('.citabs button', m).forEach(b => b.onclick = () => { ON.tab = b.dataset.t; draw(); });
  $('#onQ').oninput = e => { ON.q = e.target.value; draw(); };
  $('#onRf').onclick = e => load(e.currentTarget);
  $('#onList').addEventListener('click', async e => {
    const pf = e.target.closest('[data-pdf]');
    if (pf) { const o = ON.list.find(x => x.code === pf.closest('.onc').dataset.code); if (o) sendFormPdf(o, pf); return; }
    const sb = e.target.closest('[data-setbus]');
    if (sb) {
      const o = ON.list.find(x => x.code === sb.closest('.onc').dataset.code); if (!o) return;
      const nb = sb.dataset.setbus;
      if (!confirm(`${o.name}\nتغيير المواصلات لـ «${nb === 'bus' ? 'باص' : 'من غير باص'}» — المبلغ هيبقى ${fmt(priceOf(nb))} جنيه؟`)) return;
      return busy(sb, async () => { try { await api('onlineSetBus', { code: o.code, bus: nb }); o.bus = nb; toast('اتغيرت المواصلات ✓ — المبلغ ' + fmt(priceOf(nb)) + ' ج'); draw(); load(); } catch (x) { toast(x.message, 'bad'); } });
    }
    const w = e.target.closest('[data-wa]');
    if (w) { const o = ON.list.find(x => x.code === w.closest('.onc').dataset.code); if (o && !o.contacted) { o.contacted = true; api('onlineContacted', { code: o.code }).then(() => draw()).catch(() => {}); } return; }
    const a = e.target.closest('button[data-a]'); if (!a) return;
    const o = ON.list.find(x => x.code === a.closest('.onc').dataset.code); if (!o) return;
    if (a.dataset.a === 'approve') {
      return busy(a, async () => {
        try { await api('onlineApprove', { code: o.code }); o.status = 'مستني الاستمارة'; o.stage = 'form'; toast('اتنقل لـ «مستني الاستمارة» — ابعتله الاستمارة'); ON.tab = 'form'; draw(); load(); }
        catch (x) { toast(x.message, 'bad'); }
      });
    }
    if (a.dataset.a === 'unconf') {
      if (!confirm(`${o.name}\nهيتشال من الحجوزات (سيريال ${o.bookingId}) ويرجع لـ «③ مستني الدفع».\nمتأكد؟`)) return;
      return busy(a, async () => { try { await api('onlineUnconfirm', { code: o.code }); toast('رجع لـ «مستني الدفع» واتشال من الحجوزات'); ON.tab = 'pay'; refresh().catch(() => {}); load(); } catch (x) { toast(x.message, 'bad'); } });
    }
    if (/^b(edit|cancel|restore)$/.test(a.dataset.a)) {
      const bk = S.bookings.find(x => String(x.id) === String(o.bookingId)); if (!bk) return toast('الحجز مش موجود', 'bad');
      return a.dataset.a === 'bedit' ? editBooking(bk) : a.dataset.a === 'bcancel' ? doCancel(bk) : doRestore(bk);
    }
    if (a.dataset.a === 'formok' || a.dataset.a === 'formback') {
      const toPay = a.dataset.a === 'formok';
      return busy(a, async () => {
        try { await api('onlineStage', { code: o.code, to: toPay ? 'pay' : 'form' }); o.status = toPay ? 'مستني الدفع' : 'مستني الاستمارة'; o.stage = toPay ? 'pay' : 'form';
          toast(toPay ? 'اتنقل لـ «مستني الدفع» — ابعتله طريقة الدفع' : 'رجع لـ «مستني الاستمارة»'); draw(); load(); }
        catch (x) { toast(x.message, 'bad'); }
      });
    }
    if (a.dataset.a === 'reopen') {
      return busy(a, async () => { try { await api('onlineReopen', { code: o.code }); toast('رجع «جديد» — قرر فيه'); load(); } catch (x) { toast(x.message, 'bad'); } });
    }
    if (a.dataset.a === 'rej') {
      const reason = await ask('رفض طلب ' + o.name, 'الحالة في شيت الفورم هتبقى «مرفوض».', 'رفض', 'bad', 'السبب (اختياري)');
      if (reason == null) return;
      try { await api('onlineReject', { code: o.code, reason: reason.trim() }); toast('اترفض'); load(); } catch (x) { toast(x.message, 'bad'); }
      return;
    }
    confirmOnline(o, () => load());
  });
  load();
}
function confirmOnline(o, done) {
  const reg = o.region || '';
  const md = modal({ title: 'تأكيد حجز ' + o.name,
    body: `<div class="meta" style="color:var(--ink)"><span>${esc(o.code)}</span><span dir="ltr">${esc(o.phone)}</span><span>${esc(o.gov)}</span><span>الكنيسة: ${esc(o.church)}</span>${o.diocese ? `<span>الإبراشية: ${esc(o.diocese)}</span>` : ''}</div>
    <form id="cf" class="grid" novalidate>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المنطقة</div><div class="chips">${S.regions.map(r => `<label style="--c:${RC[r.k]}"><input type="radio" name="region" value="${r.k}" ${reg === r.k ? 'checked' : ''}><span class="dot"></span>${r.n}</label>`).join('')}</div></div>
      <label class="f full">الإبراشية<select name="church" required data-cur="${esc(o.diocese || '')}"></select></label>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">المواصلات</div><div class="chips">${Object.entries(BUS).map(([k, n]) => `<label><input type="radio" name="bus" value="${k}" ${o.bus === k ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">وسيلة الدفع</div><div class="chips">${Object.entries(PAY).map(([k, n]) => `<label><input type="radio" name="pay" value="${k}">${n}</label>`).join('')}</div></div>
      <div class="full"><div class="small" style="font-weight:600;margin-bottom:6px">النوع</div>${genChips(/أنث|انث/.test(o.gender || '') ? 'f' : /ذكر/.test(o.gender || '') ? 'm' : '')}</div>
      <label class="f">المبلغ المدفوع (جنيه)<input name="paid" type="number" min="0" inputmode="numeric" value="${esc(priceOf(o.bus))}"></label>
      <div class="full" id="cm"></div></form>`,
    foot: `<button class="btn pri" id="cOk">✓ تأكيد ونقل للحجوزات</button><button class="btn" id="cNo">رجوع</button>` });
  const f = $('#cf', md.el); wireDiocese(f);
  $('#cNo', md.el).onclick = md.close;
  $('#cOk', md.el).onclick = e => {
    const d = formData(f);
    if (!d.region) { $('#cm', md.el).innerHTML = '<div class="msg bad">اختار المنطقة</div>'; return; }
    if (!d.church) { $('#cm', md.el).innerHTML = '<div class="msg bad">اختار الإبراشية</div>'; return; }
    if (!d.pay) { $('#cm', md.el).innerHTML = '<div class="msg bad">اختار وسيلة الدفع</div>'; return; }
    if (!d.gender) { $('#cm', md.el).innerHTML = '<div class="msg bad">اختار النوع</div>'; return; }
    busy(e.currentTarget, async () => {
      try {
        const r = await api('onlineConfirm', Object.assign(d, { code: o.code }));
        md.close(); toast(`✓ ${o.name} — سيريال ${r.booking.id}${r.booking.status === 'waitlist' ? ' (قائمة انتظار)' : ''}`);
        if (/^01\d{9}$/.test(o.phone) && r.booking.status !== 'waitlist') {
          const bo = Object.assign({}, o, { bus: d.bus || o.bus });
          const sm = modal({ title: 'اتأكد الحجز ✓', body: `<div style="text-align:center"><div class="small">${esc(o.name)}</div><div style="font-size:34px;font-weight:800;margin:6px 0">${esc(r.booking.id)}</div><div class="small">ابعتله رسالة التأكيد بالسيريال على الواتساب</div></div>`,
            foot: `<a class="btn pri wa-go" id="sWa" href="${esc(serialWa(bo, r.booking.id))}" target="_blank" rel="noopener">🎫 ابعتله السيريال واتساب</a><button class="btn" id="sNo">بعدين</button>` });
          $('#sWa', sm.el).onclick = () => setTimeout(sm.close, 300); $('#sNo', sm.el).onclick = sm.close;
        }
        refresh().catch(() => {}); done && done();
      } catch (x) { $('#cm', md.el).innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}

/* ---------------- الحضور: ركوب الباص / دخول البيت ---------------- */
const CI = { tab: 'bus', q: '', region: '', list: [], buses: [], houseCount: 0, unknown: [], timer: null, busy: {}, busNo: Number((() => { try { return localStorage.getItem('confBusNo'); } catch (e) { return 0; } })()) || 0 };
function vCheckin(m) {
  m.innerHTML = head('الحضور', 'دوّر بالسيريال أو الاسم أو الموبايل، ودوس على الزرار',
    `<button class="btn" id="ciRf">${ico('refresh')}تحديث</button>`) +
  `<div class="citabs" role="tablist">
     <button data-t="bus" class="${CI.tab === 'bus' ? 'on' : ''}">🚌 تركيب الباص <span id="ciBusN"></span></button>
     <button data-t="self" class="${CI.tab === 'self' ? 'on' : ''}">🏠 دخول البيت <span id="ciSelfN"></span></button>
   </div>
   <div id="ciBuses"></div>
   <div class="tools" style="margin-top:14px">
     <div class="search" style="flex:3 1 260px">${ico('search')}<input id="ciQ" placeholder="سيريال أو اسم أو موبايل" value="${esc(CI.q)}" autocomplete="off" inputmode="search" style="font-size:18px;min-height:54px"></div>
     <select id="ciR"><option value="">كل المناطق</option>${S.regions.map(r => `<option value="${r.k}" ${CI.region === r.k ? 'selected' : ''}>${r.n}</option>`).join('')}</select>
     <select id="ciS"><option value="">الكل</option><option value="no">لسه</option><option value="yes">خلاص</option></select>
   </div>
   <div id="ciBar" class="cibar"></div>
   <div id="ciList"><div class="empty"><span class="spin"></span></div></div>`;
  const drawBuses = () => {
    const box = $('#ciBuses'); if (!box) return;
    if (CI.tab !== 'bus') { box.innerHTML = ''; return; }
    const tot = CI.buses.reduce((a, b) => a + b.count, 0), cap = CI.buses.reduce((a, b) => a + b.cap, 0);
    box.innerHTML = `<div class="buses">${CI.buses.map(b => { const full = b.count >= b.cap, pct = b.cap ? b.count / b.cap * 100 : 0;
      return `<button class="busc ${CI.busNo === b.no ? 'on' : ''} ${full ? 'full' : ''}" data-no="${b.no}"><span class="bn">🚌 ${b.no}</span><b>${fmt(b.count)}<small>/${fmt(b.cap)}</small></b><span class="bar"><i style="width:${pct}%"></i></span><span class="small">${full ? 'مليان' : 'فاضل ' + fmt(b.cap - b.count)}</span></button>`; }).join('')}</div>
      <div class="small mut" style="margin-top:6px">${CI.busNo ? `بتركّب في <b style="color:var(--ink)">باص ${CI.busNo}</b> — دوس على باص تاني عشان تغيّر.` : '<b style="color:var(--bad)">اختار الباص اللي واقف عنده الأول.</b>'} · الإجمالي ${fmt(tot)} من ${fmt(cap)}</div>`;
    $$('.busc', box).forEach(x => x.onclick = () => { CI.busNo = Number(x.dataset.no); try { localStorage.setItem('confBusNo', CI.busNo); } catch (e) {} drawBuses(); draw(); $('#ciQ').focus(); });
  };
  const draw = () => {
    drawBuses();
    const q = CI.q.trim().toLowerCase(), qd = q.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)), st = $('#ciS').value;
    const inTab = CI.list.filter(b => (CI.tab === 'bus' ? b.bus === 'bus' : b.bus !== 'bus') && (!CI.region || b.region === CI.region));
    const done = inTab.filter(b => b.checkinAt).length;
    $('#ciBar').innerHTML = `<div class="row"><b>${CI.tab === 'bus' ? 'ركبوا' : 'دخلوا'} ${fmt(done)} من ${fmt(inTab.length)}</b><span class="mut">فاضل ${fmt(inTab.length - done)}</span></div><div class="bar"><i style="width:${inTab.length ? done / inTab.length * 100 : 0}%;background:var(--ok)"></i></div>`;
    const nb = CI.list.filter(b => b.bus === 'bus'), ns = CI.list.filter(b => b.bus !== 'bus');
    $('#ciBusN').textContent = `${fmt(nb.filter(b => b.checkinAt).length)}/${fmt(nb.length)}`;
    $('#ciSelfN').textContent = `${fmt(ns.filter(b => b.checkinAt).length)}/${fmt(ns.length)}`;
    // البحث بيدوّر في الكل (لو حد في التاب التاني بيظهر برضه مع تنبيه)
    let rows = q ? CI.list.filter(b => b.id === qd || b.phone.includes(qd) || b.name.toLowerCase().includes(q)) : inTab;
    if (q && CI.region) rows = rows.filter(b => b.region === CI.region);
    if (st) rows = rows.filter(b => st === 'yes' ? b.checkinAt : !b.checkinAt);
    rows = rows.slice().sort((a, b) => (!!a.checkinAt - !!b.checkinAt) || (q ? (a.id === qd ? -1 : b.id === qd ? 1 : 0) : 0) || Number(a.id) - Number(b.id)).slice(0, 80);
    $('#ciList').innerHTML = rows.length ? rows.map(b => {
      const isBus = b.bus === 'bus', other = (CI.tab === 'bus') !== isBus;
      return `<div class="ci ${b.checkinAt ? 'done' : ''}" data-id="${esc(b.id)}">
        <div class="ser">${esc(b.id)}</div>
        <div class="who"><b>${esc(b.name)}</b><div class="small mut">${esc(b.church)} · ${regionTag(b.region)} · <span dir="ltr">${esc(b.phone)}</span></div>
          ${other ? `<div class="small" style="color:var(--warn);font-weight:700">${isBus ? 'حاجز باص' : 'حاجز من غير باص'}</div>` : ''}
          ${b.checkinAt ? `<div class="small" style="color:var(--ok)">✓ ${b.where === 'bus' ? 'ركب باص ' + esc(b.busNo) : 'دخل البيت'} ${esc(b.checkinAt.slice(11) || b.checkinAt)}${b.checkinBy ? ' — ' + esc(b.checkinBy) : ''}</div>` : ''}</div>
        <div class="act">${b.checkinAt ? (isAdmin() ? `<button class="btn sm" data-a="undo">تراجع</button>` : '<span class="pill confirmed">✓</span>')
          : `<button class="btn pri cibtn" data-a="in">${CI.tab === 'bus' ? '🚌 ركب' + (CI.busNo ? ' ' + CI.busNo : '') : '🏠 دخل'}</button>`}</div></div>`;
    }).join('') + (rows.length === 80 ? '<p class="small mut" style="text-align:center">بيظهر أول 80 — دوّر عشان توصل أسرع</p>' : '')
      : `<div class="empty">${CI.list.length ? 'مفيش حد بالبحث ده' : 'مفيش حجوزات'}</div>`;
  };
  const load = async (btn) => {
    await busy(btn, async () => { try { const d = await api('checkinData'); Object.assign(CI, { list: d.list, buses: d.buses || [], houseCount: d.houseCount || 0, unknown: d.unknown || [] }); if (CI.busNo > CI.buses.length) CI.busNo = 0; draw(); } catch (e) { $('#ciList').innerHTML = `<div class="msg bad">${esc(e.message)}</div>`; } });
  };
  $$('.citabs button', m).forEach(b => b.onclick = () => { CI.tab = b.dataset.t; $$('.citabs button', m).forEach(x => x.classList.toggle('on', x === b)); draw(); $('#ciQ').focus(); });
  $('#ciQ').oninput = e => { CI.q = e.target.value; draw(); };
  $('#ciQ').onkeydown = e => { if (e.key === 'Enter') { const b = $('#ciList [data-a=in]'); if (b && $$('#ciList .ci').length === 1) b.click(); } };
  $('#ciR').onchange = e => { CI.region = e.target.value; draw(); };
  $('#ciS').onchange = draw;
  $('#ciRf').onclick = e => load(e.currentTarget);
  $('#ciList').addEventListener('click', async e => {
    const a = e.target.closest('button[data-a]'); if (!a) return;
    const id = a.closest('.ci').dataset.id, b = CI.list.find(x => x.id === id); if (!b || CI.busy[id]) return;
    CI.busy[id] = 1;
    try {
      if (a.dataset.a === 'in') {
        if (CI.tab === 'bus' && !CI.busNo) { toast('اختار الباص الأول', 'bad'); return; }
        const mode = CI.tab === 'bus' ? 'bus' : 'house', no = CI.busNo;
        b.checkinAt = 'جاري…'; b.where = mode; b.busNo = mode === 'bus' ? no : ''; draw(); // يظهر على طول
        const r = await api('checkin', { id, mode, busNo: no });
        Object.assign(b, { checkinAt: r.checkinAt, checkinBy: r.checkinBy, where: r.where, busNo: r.busNo });
        if (!r.already && r.where === 'bus') { const bb = CI.buses.find(x => x.no === r.busNo); if (bb) bb.count++; }
        toast(r.already ? `${r.name} اتسجل قبل كده (${r.where === 'bus' ? 'باص ' + r.busNo : 'البيت'} — ${r.checkinAt}${r.checkinBy ? ' — ' + r.checkinBy : ''})` : `✓ ${r.name}${r.where === 'bus' ? ' — باص ' + r.busNo : ''}`, r.already ? 'bad' : 'ok');
        CI.q = ''; $('#ciQ').value = ''; $('#ciQ').focus();
      } else if (await ask('تراجع عن الحضور؟', `${b.name} هيرجع «لسه».`, 'تراجع', 'bad')) {
        await api('uncheck', { id }); if (b.where === 'bus') { const bb = CI.buses.find(x => x.no === b.busNo); if (bb) bb.count--; } Object.assign(b, { checkinAt: '', checkinBy: '', where: '', busNo: '' }); toast('اتلغى تسجيل الحضور');
      }
    } catch (x) { if (b.checkinAt === 'جاري…') { b.checkinAt = ''; b.where = ''; b.busNo = ''; } toast(x.message, 'bad'); }
    finally { delete CI.busy[id]; draw(); }
  });
  load();
  clearInterval(CI.timer);
  CI.timer = setInterval(() => { if (!document.hidden && location.hash === '#checkin' && !Object.keys(CI.busy).length) api('checkinData').then(d => { Object.assign(CI, { list: d.list, buses: d.buses || [], houseCount: d.houseCount || 0, unknown: d.unknown || [] }); draw(); }).catch(() => {}); }, 20000);
  $('#ciQ').focus();
}

/* ---------------- servants (admin) ---------------- */
function servantStats(username) {
  // الإجمالي = كل اللي الخادم حصّله (حتى الملغي)، والمرتجعات رقم لوحده ومش بتتخصم
  const all = S.bookings.filter(b => b.servant === username), act = all.filter(b => b.status !== 'cancelled');
  const sum = (f, k) => all.filter(f).reduce((a, b) => a + (Number(b[k || 'paid']) || 0), 0);
  return { all, act, n: act.length, paid: sum(() => true), refund: sum(() => true, 'refund'),
    bank: sum(b => b.pay === 'bank'), orange: sum(b => b.pay === 'orange'),
    bus: act.filter(b => b.bus === 'bus').length, self: act.filter(b => b.bus === 'self').length, cancelled: all.length - act.length };
}
function vServants(m) {
  const list = S.users.filter(u => u.role === 'servant');
  m.innerHTML = head('الخدام', 'كل خادم والناس اللي سجلهم — دوس على الخادم عشان تشوف القايمة بتاعته', `<button class="btn" id="rf">${ico('refresh')}تحديث</button>`) +
  (list.length ? `<div class="srvgrid">${list.map(u => { const x = servantStats(u.username); return `<a class="card srv" href="#s-${esc(u.username)}" style="--c:${RC[u.region] || 'var(--mut)'}">
    <div class="top"><div><h3>${esc(u.name)}</h3><div class="small mut">${(u.dioceses || []).length ? ((u.dioceses.length <= 2 ? u.dioceses.map(esc).join('، ') : fmt(u.dioceses.length) + ' إبراشية')) : u.region && u.region !== 'all' ? esc(regionName(u.region)) : 'من غير منطقة'}${u.active ? '' : ' · موقوف'}</div></div><span class="num">${fmt(x.n)}</span></div>
    <div class="row"><span>🚌 باص ${fmt(x.bus)}</span><span>من غير باص ${fmt(x.self)}</span></div>
    <div class="row"><span>بنك ${fmt(x.bank)} ج</span><span>أورنج ${fmt(x.orange)} ج</span></div>
    <div class="row" style="color:var(--ink);font-weight:700"><span>الإجمالي</span><span>${fmt(x.paid)} ج</span></div>${x.refund ? `<div class="row" style="color:var(--bad)"><span>مرتجعات</span><span>${fmt(x.refund)} ج</span></div>` : ''}</a>`; }).join('')}</div>`
  : '<div class="card empty">لسه مفيش خدام. ضيفهم من صفحة المستخدمين.</div>');
  $('#rf').onclick = e => reload(e.currentTarget);
}
function vServant(m, username) {
  const u = S.users.find(x => x.username === username);
  if (!u) { m.innerHTML = head('الخادم مش موجود') + '<a class="btn" href="#servants">رجوع للخدام</a>'; return; }
  const x = servantStats(username);
  const rows = x.all.slice().sort((a, b) => Number(a.id) - Number(b.id));
  m.innerHTML = head(u.name, `${u.region && u.region !== 'all' ? regionTag(u.region) : ''} <span class="mut" dir="ltr">${esc(u.username)}</span>`,
    `<a class="btn" href="#servants">← كل الخدام</a><button class="btn" id="rf">${ico('refresh')}تحديث</button><button class="btn" id="xs">${ico('down')}Excel</button>`) +
  `<div class="kpis">
    <div class="card kpi"><span>سجّل</span><b>${fmt(x.n)}</b><small>${x.cancelled ? fmt(x.cancelled) + ' ملغي' : 'شاب'}</small></div>
    <div class="card kpi"><span>إجمالي اللي حصّله</span><b>${fmt(x.paid)} ج</b><small>&nbsp;</small></div>
    <div class="card kpi"><span>بنك</span><b>${fmt(x.bank)} ج</b><small>&nbsp;</small></div>
    <div class="card kpi"><span>أورنج كاش</span><b style="color:#d96500">${fmt(x.orange)} ج</b><small>&nbsp;</small></div>
    <div class="card kpi"><span>المواصلات</span><b>🚌 ${fmt(x.bus)}</b><small>${fmt(x.self)} من غير باص</small></div>
    <div class="card kpi"><span>المرتجعات</span><b style="color:var(--bad)">${fmt(x.refund)} ج</b><small>${fmt(x.cancelled)} ملغي</small></div>
  </div>
  <div class="tbl"><table class="stack"><thead><tr><th>السيريال</th><th>الاسم</th><th>الموبايل</th><th>الإبراشية</th><th>المدفوع</th><th>الحالة</th><th>اتسجل</th></tr></thead><tbody>
  ${rows.length ? rows.map(b => `<tr data-id="${esc(b.id)}" class="is-${b.status}" style="cursor:pointer"><td class="code">${esc(b.id)}</td><td><b>${esc(b.name)}</b></td><td class="num"><span dir="ltr">${esc(b.phone)}</span></td><td>${esc(b.church)}</td>
    <td class="num">${fmt(b.paid)}<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap">${busTag(b.bus)}${payTag(b.pay)}</div></td><td>${pill(b.status)}${b.refund ? `<div class="small" style="color:var(--bad)">مرتجع ${fmt(b.refund)} ج</div>` : ''}</td><td class="small mut">${esc(b.createdAt)}</td></tr>`).join('')
    : '<tr><td colspan="7" class="empty">لسه ما سجلش حد</td></tr>'}
  </tbody></table></div>`;
  $('#rf').onclick = e => reload(e.currentTarget);
  $('#xs').onclick = () => exportXlsx(rows, u.name);
  $('tbody', m).addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); const b = tr && S.bookings.find(y => y.id === tr.dataset.id); if (b) (isViewer() ? viewBooking : editBooking)(b); });
}

/* ---------------- settings ---------------- */
function vSettings(m) {
  const s = S.settings;
  m.innerHTML = head('الإعدادات', 'بيانات المؤتمر وعدد الأماكن') +
  `<form id="sf" novalidate style="display:grid;gap:18px;max-width:860px">
    <div class="card"><h3>الحجز</h3><label class="switch"><input type="checkbox" name="open" ${s.open ? 'checked' : ''}><span class="knob"></span>الحجز مفتوح للخدام</label>
      <p class="small mut" style="margin:8px 0 0">لما تقفله، الخدام مش هيقدروا يسجلوا، وانت كأدمن تقدر تسجل عادي.</p></div>
    <div class="card"><h3>بيانات المؤتمر</h3><div class="grid">
      <label class="f full">اسم المؤتمر<input name="title" value="${esc(s.title)}"></label>
      <label class="f full">التاريخ والمكان <small>(بيظهر في صفحة الدخول)</small><input name="subtitle" value="${esc(s.subtitle)}"></label>
      <label class="f">أول سيريال<small>السيريال بيكمل من هنا لو مفيش حجوزات بأرقام أكبر</small><input name="serialStart" type="number" min="1" inputmode="numeric" value="${esc(s.serialStart)}"></label>
      </div></div>
    <div class="card"><h3>أسعار الاشتراك</h3><p class="small mut" style="margin:-6px 0 14px">الخادم بيختار باص أو لا، والسعر بيتحسب لوحده. تغيير السعر بيطبق على الحجوزات الجديدة بس.</p><div class="grid">
      <label class="f">🚌 بالباص (جنيه)<input name="feeBus" type="number" min="0" inputmode="numeric" value="${esc(s.feeBus)}"></label>
      <label class="f">من غير باص (جنيه)<input name="feeSelf" type="number" min="0" inputmode="numeric" value="${esc(s.feeSelf)}"></label></div></div>
    <div class="card"><h3>لينك تسجيل الشباب</h3><label class="switch"><input type="checkbox" name="selfReg" ${s.selfReg ? 'checked' : ''}><span class="knob"></span>الخاصية شغالة</label>
      ${S.driveUrl ? `<p class="small" style="margin:8px 0 0">📁 صور الإيصالات والبطاقات بتتحفظ في <a href="${esc(S.driveUrl)}" target="_blank" rel="noopener">الفولدر ده على Google Drive</a> (فولدر لكل خادم).</p>` : ''}
      <p class="small mut" style="margin:8px 0 0">كل خادم انت مفعّل له «لينك تسجيل للشباب» من <a href="#users">المستخدمين</a> بياخد لينك يبعته للشباب. الشاب اللي دفع بيسجّل نفسه، والطلب بيروح للخادم يأكده ويطلعله سيريال. لو قفلتها هنا، كل اللينكات بتقف.</p></div>
    <div class="card"><h3>ربط فورم «طاليتشو» (تسجيل الـ Online)</h3><p class="small mut" style="margin:-6px 0 14px">افتح شيت الفورم (اللي فيه تاب «التسجيلات») وانسخ الرابط من فوق والصقه هنا. الشيت لازم يكون على نفس حساب Google بتاع السيستم.</p>
      <label class="f">رابط شيت الفورم<input name="formUrl" dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/..." value="${esc(s.formUrl || '')}"></label>
      <label class="f" style="margin-top:12px">رابط الاستمارة (PDF) <small>اللي بيتبعت للشاب</small><input name="formPdf" dir="ltr" value="${esc(s.formPdf || '')}"></label>
      <label class="f" style="margin-top:12px">رسالة الواتساب للأونلاين <small>{الاسم} {الاسم الأول} {الاستمارة} {الميعاد} بيتحطوا لوحدهم</small><textarea name="onlineMsg" rows="9">${esc(s.onlineMsg || '')}</textarea></label>
      <label class="f" style="margin-top:12px">رسالة طريقة الدفع <small>{الاسم الأول} {المبلغ} {المواصلات} {الميعاد} (بعد يومين) {مبلغ الأورانج} (المبلغ + 5) بيتحطوا لوحدهم</small><textarea name="payMsg" rows="7" placeholder="أهلاً {الاسم الأول} 🙏&#10;استلمنا الاستمارة ✓&#10;قيمة الاشتراك {المبلغ} جنيه ({المواصلات}).&#10;حوّل على: ...&#10;وابعت صورة التحويل هنا عشان نأكد حجزك.">${esc(String(s.payMsg || '').trim() || DEFAULT_PAY_MSG)}</textarea></label></div>
    <div class="card"><h3>الباصات</h3><p class="small mut" style="margin:-6px 0 14px">بيتعمل جدول لكل باص في تاب Bus في الشيت. لو غيّرت العدد أو السعة، اللي ركبوا بيفضلوا متسجلين.</p><div class="grid">
      <label class="f">عدد الباصات<input name="busCount" type="number" min="1" max="30" inputmode="numeric" value="${esc(s.busCount)}"></label>
      <label class="f">السعة لكل باص<input name="busCap" type="number" min="1" max="150" inputmode="numeric" value="${esc(s.busCap)}"></label></div></div>
    <div class="card"><h3>عدد الأماكن لكل منطقة</h3><p class="small mut" style="margin:-6px 0 14px">لما المنطقة تكمل، أي حجز جديد بيروح قائمة الانتظار. اكتب 0 لو مفيش حد أقصى.</p>
      <div class="grid">${S.regions.map(r => `<label class="f"><span style="display:flex;align-items:center;gap:8px"><span class="dot" style="--c:${RC[r.k]}"></span>${r.n}</span><input name="cap_${r.k}" type="number" min="0" value="${esc(s.caps[r.k] || 0)}"><small>مؤكد حالياً: ${fmt(S.stats.regions[r.k].confirmed)}</small></label>`).join('')}</div></div>
    <div class="card"><h3>الإبراشيات</h3><p class="small mut" style="margin:-6px 0 14px">كل سطر إبراشية. ضيف أو عدّل أو امسح، والقايمة بتتغير عند الخدام على طول بعد الحفظ.</p>
      <div class="grid">${S.regions.map(r => `<label class="f"><span style="display:flex;align-items:center;gap:8px"><span class="dot" style="--c:${RC[r.k]}"></span>${r.n} <small>(${(S.dioceses[r.k] || []).length})</small></span><textarea name="dio_${r.k}" rows="10" style="min-height:220px">${esc((S.dioceses[r.k] || []).join('\n'))}</textarea></label>`).join('')}</div></div>
    <div id="sm"></div>
    <div><button class="btn pri" id="sSave" type="submit">حفظ الإعدادات</button></div>
  </form>`;
  $('#sf').onsubmit = e => {
    e.preventDefault();
    const f = e.target, d = formData(f), caps = {};
    S.regions.forEach(r => { caps[r.k] = Number(d['cap_' + r.k]) || 0; });
    const dioceses = {}; S.regions.forEach(r => { dioceses[r.k] = String(d['dio_' + r.k] || '').split('\n').map(x => x.trim()).filter(Boolean); });
    busy($('#sSave'), async () => {
      try { await api('settingsSave', { title: d.title, subtitle: d.subtitle, feeBus: d.feeBus, feeSelf: d.feeSelf, serialStart: d.serialStart, busCount: d.busCount, busCap: d.busCap, formUrl: d.formUrl, formPdf: d.formPdf, onlineMsg: d.onlineMsg, payMsg: d.payMsg, selfReg: $('[name=selfReg]', f).checked, dioceses, open: $('[name=open]', f).checked, caps }); toast('اتحفظت الإعدادات'); await reload(); }
      catch (x) { $('#sm').innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}

/* ---------------- log ---------------- */
function vLog(m) {
  m.innerHTML = head('سجل العمليات', 'كل حجز وتعديل وإلغاء ومين عمله') + `<div class="tools"><div class="search">${ico('search')}<input id="lq" placeholder="بحث في السجل"></div></div><div class="tbl"><table class="stack"><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>#</th><th>التفاصيل</th></tr></thead><tbody id="lb"><tr><td colspan="5" class="empty"><span class="spin"></span></td></tr></tbody></table></div>`;
  let rows = [];
  const draw = () => { const q = $('#lq').value.trim().toLowerCase(); const xs = rows.filter(r => !q || Object.values(r).some(v => String(v).toLowerCase().includes(q)));
    $('#lb').innerHTML = xs.length ? xs.map(r => `<tr><td class="num" style="white-space:nowrap">${esc(r.at)}</td><td>${esc(userName(r.user))}</td><td><b>${esc(r.action)}</b></td><td class="code">${esc(r.target)}</td><td>${esc(r.details)}</td></tr>`).join('') : '<tr><td colspan="5" class="empty">مفيش حاجة</td></tr>'; };
  $('#lq').oninput = draw;
  api('log').then(d => { rows = d.log; draw(); }).catch(e => { $('#lb').innerHTML = `<tr><td colspan="5" class="empty">${esc(e.message)}</td></tr>`; });
}

/* ---------------- account ---------------- */
function vAccount(m) {
  const u = S.user;
  m.innerHTML = head('حسابي') + `<div style="display:grid;gap:18px;max-width:640px">
    <div class="card"><h3>بياناتي</h3><div class="grid"><div><div class="small mut">الاسم</div><b>${esc(u.name)}</b></div><div><div class="small mut">اسم المستخدم</div><b dir="ltr">${esc(u.username)}</b></div><div><div class="small mut">الصلاحية</div><b>${ROLE[u.role]}</b></div><div><div class="small mut">المنطقة</div><b>${esc(regionName(u.region || 'all'))}</b></div></div></div>
    <form class="card" id="pf" novalidate><h3>تغيير كلمة السر</h3><div class="grid">
      <label class="f full">كلمة السر الحالية<input name="old" type="password" dir="ltr" autocomplete="current-password"></label>
      <label class="f">الجديدة<input name="password" type="password" dir="ltr" autocomplete="new-password"></label>
      <label class="f">تأكيد الجديدة<input name="again" type="password" dir="ltr" autocomplete="new-password"></label>
      <div class="full" id="pm"></div><div class="full"><button class="btn pri" id="pS" type="submit">تغيير</button></div></div></form></div>`;
  $('#pf').onsubmit = e => {
    e.preventDefault(); const d = formData(e.target);
    if (d.password !== d.again) { $('#pm').innerHTML = '<div class="msg bad">كلمة السر الجديدة مش متطابقة</div>'; return; }
    busy($('#pS'), async () => {
      try { await api('password', { old: d.old, password: d.password }); e.target.reset(); $('#pm').innerHTML = '<div class="msg ok">اتغيرت كلمة السر</div>'; }
      catch (x) { $('#pm').innerHTML = `<div class="msg bad">${esc(x.message)}</div>`; }
    });
  };
}

/* ---------------- export ---------------- */
function exportXlsx(only, label) {
  if (!window.XLSX) { toast('ثانية واحدة… المكتبة لسه بتحمل', 'bad'); return; }
  const row = b => ({ 'السيريال': Number(b.id), 'تاريخ التسجيل': b.createdAt, 'الاسم': b.name, 'الموبايل': b.phone, 'المنطقة': regionName(b.region), 'الإبراشية': b.church, 'النوع': GEN[b.gender] || '', 'المواصلات': BUS[b.bus] || '', 'وسيلة الدفع': PAY[b.pay] || '', 'السعر': b.price, 'المدفوع': b.paid, 'الحالة': ST[b.status], 'سجّله': userName(b.servant), 'المرتجع': b.refund || 0, 'سبب الإلغاء': b.cancelReason });
  const all = (Array.isArray(only) ? only : S.bookings).slice().sort((a, b) => Number(a.id) - Number(b.id));
  const wb = XLSX.utils.book_new();
  const add = (name, list) => { const ws = XLSX.utils.json_to_sheet(list.map(row)); ws['!cols'] = [8, 16, 26, 14, 16, 24, 12, 12, 8, 8, 8, 16, 8, 24].map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, name); };
  add('الكل', all);
  if (!Array.isArray(only)) S.users.forEach(u => { const xs = all.filter(b => b.servant === u.username); if (xs.length) add((u.name || u.username).replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 31), xs); });
  S.regions.forEach(r => add(r.n, all.filter(b => b.region === r.k && b.status !== 'cancelled')));
  add('الباص', all.filter(b => b.bus === 'bus' && b.status !== 'cancelled'));
  add('ملغي', all.filter(b => b.status === 'cancelled'));
  wb.Workbook = { Views: [{ RTL: true }] };
  const d = new Date();
  XLSX.writeFile(wb, `حجوزات ${label ? label + ' ' : ''}${S.settings.title} ${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.xlsx`);
}

/* labels for stacked tables on phones */
new MutationObserver(() => { for (const c of $$('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } })
  .observe(document.body, { childList: true, subtree: true });

/* ---------------- boot ---------------- */
if (!LIVE) {
  $('#demoBar').hidden = false;
  $('#demoReset').onclick = () => { Demo.reset(); endSession(); toast('رجعت البيانات التجريبية'); };
}
const RCODE = new URLSearchParams(location.search).get('r');
const FCODE = new URLSearchParams(location.search).get('find');
if (RCODE) showSelfReg(RCODE); else if (FCODE) showFind(FCODE); else if (new URLSearchParams(location.search).has('room')) showRoomLookup(); else if (S.token) start(); else showLogin();
})();
