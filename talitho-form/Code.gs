/**
 * ============================================================
 *  نظام تسجيل مؤتمر شباب جامعة – شتاء 2027  «طاليتشو»
 *  Google Apps Script (مربوط بـ Google Sheet)
 * ============================================================
 *  طريقة التشغيل:
 *   1) اعمل Google Sheet جديد فاضي.
 *   2) Extensions > Apps Script ، امسح أي كود والصق الملف ده كله، واحفظ.
 *   3) ارجع للشيت واعمل Reload ، هيظهر منيو «🛠️ المؤتمر».
 *   4) من المنيو اختار «⚙️ إعداد المؤتمر (أول مرة)» ووافق على الصلاحيات.
 *   5) هيتعمل الفورم ويترتبط بالشيت، وهتظهرلك روابط الفورم.
 * ============================================================
 */

// ======================= الإعدادات =======================
// عدّل هنا بس، ومحتاجش تلمس أي حاجة تحت.
const CONFIG = {
  CONF_NAME: 'مؤتمر شباب جامعة – شتاء 2027',
  THEME: 'طاليتشو',
  VERSE: '«وَالشِّفَاءُ فِي أَجْنِحَتِهَا» (ملا 4: 2)',
  PLACE: 'بيت مارمرقس – أبو تلات – العجمي',
  START_DATE: '2027-01-22',              // يوم بداية المؤتمر (السن بيتحسب على اليوم ده)
  DATES_TEXT: 'من الجمعة 22 يناير حتى الثلاثاء 26 يناير 2027',
  CONTACT_NAME: 'اندرو القمص بولس',
  CONTACT_PHONE: '01228751117',          // رقم الاستفسارات (واتساب)
  CONTACT_PHONE_INTL: '+201228751117',

  MIN_AGE: 18,
  MAX_AGE: 23,
  ALLOWED_GOV_CODES: ['01', '02', '21'], // القاهرة، الإسكندرية، الجيزة (كود المحافظة من الرقم القومي)

  // اختيارات سؤال «الإبراشية» في الفورم، وكل إبراشية مسموح لها بطاقات من أنهي محافظات
  // (الأسماء لازم تبقى زي ما هي في سيستم الحجز عشان الإبراشية تتحدد لوحدها وانت بتأكد)
  DIOCESES: [
    { name: 'القاهرة', govs: ['01', '02', '21'] },
    { name: 'الجيزة', govs: ['01', '02', '21'] },
    { name: 'الاسكندرية', govs: ['01', '02', '21'] },
    { name: 'بحيره (كفر الدوار - ابو حمص - ادكو - رشيد)', govs: ['18'] },
    { name: 'بحيره صحراوي (السادات - وادي النطرون - ابو المطامير - بدر)', govs: ['18', '17'] }, // السادات تبع المنوفية
    { name: 'بحيره (دمنهور - المحموديه - شبراخيت - الرحمانيه)', govs: ['18'] },
    { name: 'بحيره (كوم حماده - ايتاي البارود - الدلنجات - حوش عيسى)', govs: ['18'] },
    { name: 'شبين القناطر', govs: ['14'] },                                              // القليوبية
  ],

  CAPACITY: 300,          // عدد الأماكن – عدّله
  WAITLIST_LIMIT: 100,    // أقصى عدد في قائمة الانتظار (0 = مفتوح). لما يكمل التسجيل بيتقفل لوحده

  FEE_NO_BUS: 1000,
  FEE_BUS: 1300,

  CODE_PREFIX: 'TLT',     // أول حروف كود الحجز: TLT-0001
  POSTER_FILE_ID: '',     // (اختياري) ID صورة البوستر على Drive عشان تتحط في أول الفورم
};

// ======================= ثوابت =======================
const SHEET_REG = 'التسجيلات';
const SHEET_DASH = 'لوحة المتابعة';
const MAX_ROWS = 3000;

const STATUS = {
  NEW: 'جديد',               // كل تسجيل جديد — مفيش أي قرار أوتوماتيك، اللجنة بس اللي بتقرر
  PAY: 'مستني الدفع',        // المرحلة التانية: البطاقة والكارنيه تمام واتبعتله الاستمارة
  ACCEPTED: 'مقبول مبدئياً',
  CONFIRMED: 'مؤكد',
  WAITLIST: 'قائمة انتظار',
  REJECTED: 'مرفوض',
  DUPLICATE: 'مكرر',
  CANCELLED: 'ملغي',
};
const ACTIVE_STATUSES = [STATUS.ACCEPTED, STATUS.CONFIRMED];

// عناوين أسئلة الفورم (الكود بيقرا الردود بيها، فمتغيرهاش بعد ما الفورم يتعمل)
const Q = {
  NAME: 'الاسم',
  PHONE: 'رقم الموبايل (واتساب)',
  NID: 'الرقم القومي',
  UNIVERSITY: 'الجامعة',
  FACULTY: 'الكلية',
  CHURCH: 'الكنيسة',
  DIOCESE: 'الإبراشية',
  FATHER: 'اسم أب الاعتراف',
  FATHER_PHONE: 'تليفون أب الاعتراف',
  FACEBOOK: 'لينك الفيسبوك',
  TRANSPORT: 'المواصلات',
  ID_CARD: 'البطاقة الشخصية',
  UNI_CARD: 'كارنية الجامعة',
  AGREE: 'الإقرار',
};

const HEADERS = [
  'كود الحجز', 'وقت التسجيل', 'الاسم', 'الموبايل', 'الرقم القومي', 'النوع',
  'تاريخ الميلاد', 'السن', 'محافظة البطاقة', 'الجامعة', 'الكلية',
  'الكنيسة', 'أب الاعتراف', 'تليفون أب الاعتراف', 'فيسبوك',
  'البطاقة', 'الكارنيه', 'المواصلات', 'المبلغ المطلوب', 'الحالة', 'السبب / ملاحظات النظام',
  'واتساب', 'اتواصلنا؟', 'دفع؟', 'المبلغ المدفوع', 'ملاحظات اللجنة', 'الإبراشية',
];
const RULES_TEXT = '• التسجيل لأصحاب البطاقات من القاهرة والجيزة والإسكندرية، ولإبراشيات البحيرة وشبين القناطر.';
const COL = {};
HEADERS.forEach(function (h, i) { COL[h] = i + 1; });

const GOVS = {
  '01': 'القاهرة', '02': 'الإسكندرية', '03': 'بورسعيد', '04': 'السويس',
  '11': 'دمياط', '12': 'الدقهلية', '13': 'الشرقية', '14': 'القليوبية',
  '15': 'كفر الشيخ', '16': 'الغربية', '17': 'المنوفية', '18': 'البحيرة',
  '19': 'الإسماعيلية', '21': 'الجيزة', '22': 'بني سويف', '23': 'الفيوم',
  '24': 'المنيا', '25': 'أسيوط', '26': 'سوهاج', '27': 'قنا', '28': 'أسوان',
  '29': 'الأقصر', '31': 'البحر الأحمر', '32': 'الوادي الجديد', '33': 'مطروح',
  '34': 'شمال سيناء', '35': 'جنوب سيناء', '88': 'خارج الجمهورية',
};

const DIGITS = '[0-9٠-٩۰-۹]';
const CHOICE_BUS = 'بالباص (' + CONFIG.FEE_BUS + ' جنيه)';
const CHOICE_NO_BUS = 'من غير باص (' + CONFIG.FEE_NO_BUS + ' جنيه)';

// ======================= المنيو =======================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🛠️ المؤتمر')
    .addItem('⚙️ إعداد المؤتمر (أول مرة)', 'setupConference')
    .addSeparator()
    .addItem('📊 تحديث لوحة المتابعة', 'buildDashboard')
    .addItem('⬆️ ترقية من قائمة الانتظار', 'promoteFromWaitlist')
    .addSeparator()
    .addItem('🔒 قفل التسجيل', 'closeRegistration')
    .addItem('🔓 فتح التسجيل', 'openRegistration')
    .addItem('🔗 روابط الفورم', 'showLinks')
    .addItem('⛪ تحديث الفورم (الإبراشيات والأسعار)', 'updateDiocesesQuestion')
    .addSeparator()
    .addItem('🔁 إعادة بناء الشيت ومعالجة كل الردود', 'reprocessAll')
    .addToUi();
}

// ======================= الإعداد =======================
function setupConference() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('FORM_ID')) {
    if (!confirm_('الفورم اتعمل قبل كده. تعمل فورم جديد؟ (القديم هيفضل موجود بس هيتفصل عن النظام)')) return;
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Africa/Cairo');
  props.setProperty('SS_ID', ss.getId());

  const form = buildForm_();
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  props.setProperty('FORM_ID', form.getId());
  props.setProperty('SEQ', '0');

  setupRegSheet_(ss);
  buildDashboard();

  // تريجر استلام الردود (نشيل القديم الأول)
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onFormSubmitHandler') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmitHandler').forSpreadsheet(ss).onFormSubmit().create();

  showLinks();
}

function buildForm_() {
  const form = FormApp.create(CONFIG.CONF_NAME + ' – ' + CONFIG.THEME);
  if (typeof form.setPublished === 'function') form.setPublished(true);

  form.setDescription([
    'بصلوات صاحب القداسة البابا تواضروس الثاني ✝️',
    'وشريكيه في الخدمة نيافة الأنبا موسى ونيافة الأنبا رافائيل ⛪',
    '',
    '✨ ' + CONFIG.CONF_NAME + ' ✨',
    '🕊️ ' + CONFIG.THEME + ' – ' + CONFIG.VERSE,
    '📍 ' + CONFIG.PLACE,
    '📅 ' + CONFIG.DATES_TEXT,
    '👥 للشباب والشابات من ' + CONFIG.MIN_AGE + ' إلى ' + CONFIG.MAX_AGE + ' سنة',
    '',
    'من فضلك اكتب البيانات صح زي ما هي في البطاقة، لأن التأكيد هيتم عليها.',
  ].join('\n'));

  form.setConfirmationMessage(
    'تم استلام طلبك ✅\n' +
    'التسجيل ده مبدئي، وهيتواصل معاك حد من لجنة الحجز على الواتساب لتأكيد الحجز.\n' +
    'لو عندك أي استفسار كلمنا واتساب: ' + CONFIG.CONTACT_PHONE);
  form.setCustomClosedFormMessage(
    'التسجيل اتقفل لاكتمال العدد 🙏\nللاستفسار واتساب: ' + CONFIG.CONTACT_PHONE);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setProgressBar(true);

  if (CONFIG.POSTER_FILE_ID) {
    try {
      form.addImageItem().setImage(DriveApp.getFileById(CONFIG.POSTER_FILE_ID).getBlob());
    } catch (err) { Logger.log('تعذر إضافة البوستر: ' + err); }
  }

  form.addTextItem().setTitle(Q.NAME).setHelpText('زي ما هو في البطاقة بالظبط').setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .setHelpText('اكتب الاسم ثلاثي على الأقل')
      .requireTextMatchesPattern('^\\s*\\S+(\\s+\\S+){2,}\\s*$').build());

  form.addTextItem().setTitle(Q.PHONE).setHelpText('11 رقم، مثال: 01012345678').setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .setHelpText('رقم الموبايل لازم يكون 11 رقم من غير مسافات')
      .requireTextMatchesPattern('^' + DIGITS + '{11}$').build());

  form.addTextItem().setTitle(Q.NID).setHelpText('14 رقم – منه بنعرف السن والمحافظة تلقائياً').setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .setHelpText('الرقم القومي لازم يكون 14 رقم من غير مسافات')
      .requireTextMatchesPattern('^' + DIGITS + '{14}$').build());

  form.addTextItem().setTitle(Q.UNIVERSITY).setRequired(true);
  form.addTextItem().setTitle(Q.FACULTY).setRequired(true);

  form.addListItem().setTitle(Q.DIOCESE).setRequired(true).setChoiceValues(CONFIG.DIOCESES.map(function (d) { return d.name; }));
  form.addTextItem().setTitle(Q.CHURCH).setHelpText('اسم الكنيسة والمنطقة').setRequired(true);
  form.addTextItem().setTitle(Q.FATHER).setRequired(true);
  form.addTextItem().setTitle(Q.FATHER_PHONE).setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .setHelpText('اكتب الرقم من غير مسافات')
      .requireTextMatchesPattern('^' + DIGITS + '{10,11}$').build());

  form.addTextItem().setTitle(Q.FACEBOOK).setRequired(true);
  form.addMultipleChoiceItem().setTitle(Q.TRANSPORT).setRequired(true).setChoiceValues([CHOICE_BUS, CHOICE_NO_BUS]);
  // أسئلة رفع «البطاقة الشخصية» و«كارنية الجامعة» بتتضاف يدوياً من الفورم بنفس الأسماء دي
  // (Apps Script مايقدرش يعمل سؤال رفع ملف).

  form.addPageBreakItem().setTitle('تنبيهات هامة ⚠️').setHelpText([
    '• الحجز بأسبقية التسجيل، واللي أول مرة يحضر ليه الأولوية.',
    RULES_TEXT,
    '• السن من ' + CONFIG.MIN_AGE + ' لـ ' + CONFIG.MAX_AGE + ' سنة (محسوب يوم بداية المؤتمر).',
    '• الاشتراك ' + CONFIG.FEE_NO_BUS + ' جنيه من غير باص، و' + CONFIG.FEE_BUS + ' جنيه بالباص.',
    '• هيتواصل معاك حد من لجنة الحجز، وهيبعتلك الاستمارة الورقية اللي هتطبعها وتملاها وتبعتها مع صورة البطاقة وش وضهر.',
    '',
    '💳 سياسة الدفع والاسترداد',
    '• تقديم الاستمارة مش معناه إن مكانك في المؤتمر اتحجز.',
    '• مكانك بيتأكد بس بعد ما تدفع المبلغ كامل في المعاد المعلن.',
    '• آخر يوم للاسترداد السبت 16 يناير.',
    '• أي استرداد من 17 يناير لحد 19 يناير بيتخصم منه 50% من رسوم المؤتمر.',
    '• أي إلغاء بعد 19 يناير بيتخصم المبلغ كله.',
    '• الاستمارات اللي توصل بعد ما العدد يكمل بتدخل قائمة الانتظار أوتوماتيك.',
    '',
    '📞 للاستفسار',
    '• ' + CONFIG.CONTACT_NAME + ': ' + CONFIG.CONTACT_PHONE_INTL,
  ].join('\n'));

  form.addCheckboxItem().setTitle(Q.AGREE).setRequired(true)
    .setChoiceValues(['قريت التنبيهات وموافق عليها']);

  return form;
}

function setupRegSheet_(ss) {
  let sh = ss.getSheetByName(SHEET_REG);
  if (sh) sh.clear(); else sh = ss.insertSheet(SHEET_REG, 0);
  sh.setRightToLeft(true);
  if (sh.getMaxRows() < MAX_ROWS) sh.insertRowsAfter(sh.getMaxRows(), MAX_ROWS - sh.getMaxRows());
  if (sh.getMaxColumns() < HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEADERS.length - sh.getMaxColumns());

  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#7b1e1e').setFontColor('#ffffff')
    .setHorizontalAlignment('center').setWrap(true);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);

  const body = function (header) { return sh.getRange(2, COL[header], MAX_ROWS - 1, 1); };
  ['الموبايل', 'الرقم القومي', 'تليفون أب الاعتراف'].forEach(function (h) { body(h).setNumberFormat('@'); });
  body('وقت التسجيل').setNumberFormat('yyyy-mm-dd hh:mm');
  body('تاريخ الميلاد').setNumberFormat('yyyy-mm-dd');

  body('الحالة').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(Object.keys(STATUS).map(function (k) { return STATUS[k]; }), true)
    .setAllowInvalid(false).build());

  // ألوان الحالات
  const all = sh.getRange(2, 1, MAX_ROWS - 1, HEADERS.length);
  const statusLetter = colLetter_(COL['الحالة']);
  const colors = {};
  colors[STATUS.NEW] = '#ffffff';
  colors[STATUS.PAY] = '#ffe8cc';
  colors[STATUS.ACCEPTED] = '#fff4c2';
  colors[STATUS.CONFIRMED] = '#c8f0c8';
  colors[STATUS.WAITLIST] = '#dbe8ff';
  colors[STATUS.REJECTED] = '#f8caca';
  colors[STATUS.DUPLICATE] = '#e6e6e6';
  colors[STATUS.CANCELLED] = '#d9d9d9';
  const rules = Object.keys(colors).map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$' + statusLetter + '2="' + s + '"')
      .setBackground(colors[s]).setRanges([all]).build();
  });
  sh.setConditionalFormatRules(rules);

  sh.setColumnWidth(COL['الاسم'], 200);
  sh.setColumnWidth(COL['السبب / ملاحظات النظام'], 220);
  sh.setColumnWidth(COL['ملاحظات اللجنة'], 200);
  return sh;
}

// ======================= استلام الردود =======================
function onFormSubmitHandler(e) {
  // نتأكد إن الرد جاي من شيت الفورم بتاعنا
  if (!e || !e.namedValues || !e.range.getSheet().getFormUrl()) return;
  const rec = {};
  Object.keys(e.namedValues).forEach(function (k) { rec[k.trim()] = [].concat(e.namedValues[k]).join(', '); });
  const ts = e.range.getSheet().getRange(e.range.getRow(), 1).getValue() || new Date();

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    processRecord_(rec, ts);
  } finally {
    lock.releaseLock();
  }
}

function processRecord_(rec, ts) {
  const ss = getSs_();
  const sh = ss.getSheetByName(SHEET_REG) || setupRegSheet_(ss);

  const name = clean_(rec[Q.NAME]);
  const phone = normDigits_(rec[Q.PHONE]);
  const nid = normDigits_(rec[Q.NID]);
  const transport = clean_(rec[Q.TRANSPORT]);
  const fee = transport.indexOf('بالباص') === 0 ? CONFIG.FEE_BUS : CONFIG.FEE_NO_BUS;
  const diocese = clean_(rec[Q.DIOCESE]);
  // المحافظات المسموحة: حسب الإبراشية اللي اختارها، والردود القديمة (قبل السؤال) زي الأول
  const dio = CONFIG.DIOCESES.filter(function (d) { return d.name === diocese; })[0];
  const allowedGovs = dio ? dio.govs : CONFIG.ALLOWED_GOV_CODES;

  const info = parseNationalId_(nid);
  const age = info.valid ? ageAt_(info.birth, parseDate_(CONFIG.START_DATE)) : '';

  // البيانات الموجودة
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, HEADERS.length).getValues() : [];
  const existing = rows.filter(function (r) {
    return String(r[COL['الرقم القومي'] - 1]) === nid && r[COL['الحالة'] - 1] !== STATUS.CANCELLED;
  })[0];
  const countStatus = function (list) {
    return rows.filter(function (r) { return list.indexOf(r[COL['الحالة'] - 1]) !== -1; }).length;
  };
  const activeCount = countStatus(ACTIVE_STATUSES);
  const waitCount = countStatus([STATUS.WAITLIST]);

  // مفيش رفض ولا قبول أوتوماتيك: كل طلب بيبقى «جديد»، والنظام بيكتب ملاحظات بس عشان اللجنة تقرر
  let status = STATUS.NEW, reason = [];
  if (!info.valid) reason.push('⚠️ الرقم القومي: ' + info.error);
  if (existing) reason.push('⚠️ مسجل قبل كده بكود ' + existing[COL['كود الحجز'] - 1]);
  if (info.valid && allowedGovs.indexOf(info.govCode) === -1) reason.push('⚠️ محافظة البطاقة: ' + info.govName + (dio ? ' (مش تبع ' + dio.name + ')' : ' (مش من المحافظات المسموحة)'));
  if (info.valid && (age < CONFIG.MIN_AGE || age > CONFIG.MAX_AGE)) reason.push('⚠️ السن ' + age + ' سنة');
  if (activeCount >= CONFIG.CAPACITY) reason.push('ℹ️ الأماكن (' + CONFIG.CAPACITY + ') كملت');
  if (!/^01[0125]\d{8}$/.test(phone)) reason.push('⚠️ راجع رقم الموبايل');

  const code = nextCode_();
  const row = [
    code, ts, name, phone, nid, info.gender || '',
    info.birth || '', age, info.govName || '', clean_(rec[Q.UNIVERSITY]), clean_(rec[Q.FACULTY]),
    clean_(rec[Q.CHURCH]), clean_(rec[Q.FATHER]), normDigits_(rec[Q.FATHER_PHONE]),
    linkFormula_(rec[Q.FACEBOOK], '🔗 فيسبوك'), linkFormula_(rec[Q.ID_CARD], '📄 البطاقة'),
    linkFormula_(rec[Q.UNI_CARD], '📄 الكارنيه'), transport, fee,
    status, reason.join(' | '), whatsappFormula_(phone, name, code, status), false, false, '', '', diocese,
  ];

  const r = sh.getLastRow() + 1;
  if (r > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
  sh.getRange(r, COL['الموبايل']).setNumberFormat('@');
  sh.getRange(r, COL['الرقم القومي']).setNumberFormat('@');
  sh.getRange(r, COL['تليفون أب الاعتراف']).setNumberFormat('@');
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  sh.getRange(r, COL['اتواصلنا؟'], 1, 2).insertCheckboxes();

  // مفيش قفل أوتوماتيك للفورم — اقفله بنفسك من المنيو «🔒 قفل التسجيل»
}

// ======================= أدوات اللجنة =======================
function promoteFromWaitlist() {
  const sh = getSs_().getSheetByName(SHEET_REG);
  const last = sh.getLastRow();
  if (last < 2) return alert_('مفيش تسجيلات.');
  const data = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const st = COL['الحالة'] - 1;
  let free = CONFIG.CAPACITY - data.filter(function (r) { return ACTIVE_STATUSES.indexOf(r[st]) !== -1; }).length;
  if (free <= 0) return alert_('مفيش أماكن فاضية دلوقتي.');

  // بالأسبقية
  const waiting = data.map(function (r, i) { return { r: r, i: i }; })
    .filter(function (x) { return x.r[st] === STATUS.WAITLIST; });

  const promoted = [];
  waiting.slice(0, free).forEach(function (x) {
    const rowNum = x.i + 2;
    const phone = String(x.r[COL['الموبايل'] - 1]);
    const name = x.r[COL['الاسم'] - 1];
    const code = x.r[COL['كود الحجز'] - 1];
    sh.getRange(rowNum, COL['الحالة']).setValue(STATUS.ACCEPTED);
    sh.getRange(rowNum, COL['السبب / ملاحظات النظام']).setValue('اترقى من الانتظار ' + Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'));
    sh.getRange(rowNum, COL['واتساب']).setFormula(whatsappFormula_(phone, name, code, STATUS.ACCEPTED));
    sh.getRange(rowNum, COL['اتواصلنا؟']).setValue(false);
    promoted.push(code + ' – ' + name);
  });
  alert_(promoted.length ? 'اترقى ' + promoted.length + ':\n' + promoted.join('\n') + '\n\nابعتلهم واتساب من عمود «واتساب».' : 'مفيش حد في قائمة الانتظار.');
}

function closeRegistration() { getForm_().setAcceptingResponses(false); alert_('🔒 التسجيل اتقفل.'); }
function openRegistration() { getForm_().setAcceptingResponses(true); alert_('🔓 التسجيل اتفتح.'); }

function showLinks() {
  const form = getForm_();
  const pub = form.getPublishedUrl();
  let short = pub;
  try { short = form.shortenFormUrl(pub); } catch (err) {}
  const msg = 'رابط التسجيل للشباب:\n' + short + '\n\nرابط تعديل الفورم:\n' + form.getEditUrl();
  Logger.log(msg);
  alert_(msg);
}

function reprocessAll() {
  if (!confirm_('ده هيمسح شيت «التسجيلات» ويعيد معالجة كل الردود من الأول (أي تعديلات يدوية زي الحالة والدفع هتتمسح). متأكد؟')) return;
  const ss = getSs_();
  const resp = ss.getSheets().filter(function (s) { return s.getFormUrl(); })[0];
  if (!resp) return alert_('مش لاقي شيت ردود الفورم.');
  setupRegSheet_(ss);
  PropertiesService.getScriptProperties().setProperty('SEQ', '0');
  const data = resp.getDataRange().getValues();
  const head = data[0].map(function (h) { return String(h).trim(); });
  data.slice(1).forEach(function (r) {
    if (!r[0]) return;
    const rec = {};
    head.forEach(function (h, i) { rec[h] = r[i]; });
    processRecord_(rec, r[0]);
  });
  buildDashboard();
  alert_('تمت إعادة معالجة ' + (data.length - 1) + ' رد.');
}

// ======================= سؤال الإبراشية (للفورم الشغال) =======================
// بيضيف/يحدّث سؤال «الإبراشية» في الفورم الموجود من غير ما يعمل فورم جديد، ويحدّث التنبيهات وعمود الشيت
function updateDiocesesQuestion() {
  const form = getForm_(), names = CONFIG.DIOCESES.map(function (d) { return d.name; });
  const items = form.getItems();
  let item = items.filter(function (it) { return it.getTitle() === Q.DIOCESE; })[0];
  if (item) item.asListItem().setChoiceValues(names).setRequired(true);
  else {
    const li = form.addListItem().setTitle(Q.DIOCESE).setRequired(true).setChoiceValues(names);
    const church = items.filter(function (it) { return it.getTitle() === Q.CHURCH; })[0];
    if (church) form.moveItem(li.getIndex(), church.getIndex()); // قبل سؤال الكنيسة
  }
  // اختيارات المواصلات بالأسعار الجديدة
  const tr = items.filter(function (it) { return it.getTitle() === Q.TRANSPORT; })[0];
  if (tr) tr.asMultipleChoiceItem().setChoiceValues([CHOICE_BUS, CHOICE_NO_BUS]);
  // سطور التنبيهات: المحافظات والأسعار
  const feeLine = '• الاشتراك ' + CONFIG.FEE_NO_BUS + ' جنيه من غير باص، و' + CONFIG.FEE_BUS + ' جنيه بالباص.';
  form.getItems(FormApp.ItemType.PAGE_BREAK).forEach(function (it) {
    const t = it.getHelpText();
    if (t.indexOf('التسجيل لأصحاب البطاقات') >= 0 || t.indexOf('• الاشتراك') >= 0) {
      it.asPageBreakItem().setHelpText(t.split('\n').map(function (l) {
        if (l.indexOf('التسجيل لأصحاب البطاقات') >= 0) return RULES_TEXT;
        if (l.indexOf('• الاشتراك') === 0) return feeLine;
        return l;
      }).join('\n'));
    }
  });
  // عمود «الإبراشية» في شيت التسجيلات + المبلغ المطلوب بالأسعار الجديدة للي لسه ماتأكدوش
  const sh = getSs_().getSheetByName(SHEET_REG);
  // قايمة الحالات في عمود «الحالة» (فيها «جديد»)
  if (sh) sh.getRange(2, COL['الحالة'], Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(Object.keys(STATUS).map(function (k) { return STATUS[k]; }), true).setAllowInvalid(false).build());
  if (sh && sh.getLastRow() > 1) {
    const n = sh.getLastRow() - 1, trs = sh.getRange(2, COL['المواصلات'], n, 1).getValues(), sts = sh.getRange(2, COL['الحالة'], n, 1).getValues();
    const fees = sh.getRange(2, COL['المبلغ المطلوب'], n, 1).getValues().map(function (f, i) {
      if (sts[i][0] === STATUS.CONFIRMED || !trs[i][0]) return f;
      return [String(trs[i][0]).indexOf('بالباص') === 0 ? CONFIG.FEE_BUS : CONFIG.FEE_NO_BUS];
    });
    sh.getRange(2, COL['المبلغ المطلوب'], n, 1).setValues(fees);
  }
  if (sh) {
    if (sh.getMaxColumns() < HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEADERS.length - sh.getMaxColumns());
    sh.getRange(1, COL['الإبراشية']).setValue('الإبراشية').setFontWeight('bold').setBackground('#7b1e1e').setFontColor('#ffffff').setHorizontalAlignment('center');
    sh.setColumnWidth(COL['الإبراشية'], 220);
  }
  buildDashboard();
  alert_('✅ الفورم اتحدّث: سؤال «الإبراشية» (' + names.length + ' اختيار)، والمواصلات بالأسعار الجديدة (' + CONFIG.FEE_BUS + ' / ' + CONFIG.FEE_NO_BUS + ')، والتنبيهات، وعمود الشيت ولوحة المتابعة.');
}

// ======================= لوحة المتابعة =======================
function buildDashboard() {
  const ss = getSs_();
  let sh = ss.getSheetByName(SHEET_DASH);
  if (sh) sh.clear(); else sh = ss.insertSheet(SHEET_DASH, 1);
  sh.setRightToLeft(true);

  const ref = function (h) { const L = colLetter_(COL[h]); return "'" + SHEET_REG + "'!" + L + '2:' + L; };
  const S = ref('الحالة');
  const activeIf = function (extra) {
    return ACTIVE_STATUSES.map(function (s) { return 'COUNTIFS(' + S + ',"' + s + '"' + (extra || '') + ')'; }).join('+');
  };

  const rows = [
    ['📊 ' + CONFIG.CONF_NAME + ' – ' + CONFIG.THEME, ''],
    ['', ''],
    ['إجمالي التسجيلات', '=COUNTA(' + ref('كود الحجز') + ')'],
    ['عدد الأماكن', CONFIG.CAPACITY],
    ['المقبولين (مبدئي + مؤكد)', '=' + activeIf()],
    ['الأماكن الفاضية', '=MAX(0,B4-B5)'],
  ];
  Object.keys(STATUS).forEach(function (k) {
    rows.push(['– ' + STATUS[k], '=COUNTIF(' + S + ',"' + STATUS[k] + '")']);
  });
  rows.push(['', '']);
  rows.push(['من المقبولين:', '']);
  rows.push(['شباب', '=' + activeIf(',' + ref('النوع') + ',"ذكر"')]);
  rows.push(['شابات', '=' + activeIf(',' + ref('النوع') + ',"أنثى"')]);
  rows.push(['بالباص', '=' + activeIf(',' + ref('المواصلات') + ',"بالباص*"')]);
  rows.push(['من غير باص', '=' + activeIf(',' + ref('المواصلات') + ',"من غير باص*"')]);
  CONFIG.ALLOWED_GOV_CODES.forEach(function (c) {
    rows.push([GOVS[c], '=' + activeIf(',' + ref('محافظة البطاقة') + ',"' + GOVS[c] + '"')]);
  });
  rows.push(['حسب الإبراشية:', '']);
  CONFIG.DIOCESES.forEach(function (d) {
    rows.push(['⛪ ' + d.name, '=' + activeIf(',' + ref('الإبراشية') + ',"' + d.name.replace(/"/g, '""') + '"')]);
  });
  rows.push(['اتواصلنا معاهم', '=COUNTIF(' + ref('اتواصلنا؟') + ',TRUE)']);
  rows.push(['', '']);
  rows.push(['💰 الفلوس', '']);
  rows.push(['المتوقع من المقبولين', '=' + ACTIVE_STATUSES.map(function (s) {
    return 'SUMIFS(' + ref('المبلغ المطلوب') + ',' + S + ',"' + s + '")';
  }).join('+')]);
  rows.push(['المحصّل', '=SUM(' + ref('المبلغ المدفوع') + ')']);
  rows.push(['الباقي', '=B' + (rows.length - 1) + '-B' + rows.length]);

  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange('A1:B1').merge().setFontSize(14).setFontWeight('bold').setBackground('#7b1e1e').setFontColor('#ffffff');
  sh.getRange(3, 1, rows.length - 2, 1).setFontWeight('bold');
  sh.setColumnWidth(1, 240);
  sh.setColumnWidth(2, 140);
  sh.getRange(1, 2, rows.length, 1).setHorizontalAlignment('center');
}

// ======================= الرقم القومي =======================
function parseNationalId_(nid) {
  const r = { valid: false };
  if (!/^[23]\d{13}$/.test(nid)) { r.error = 'لازم 14 رقم ويبدأ بـ 2 أو 3'; return r; }
  const y = (nid[0] === '2' ? 1900 : 2000) + Number(nid.substr(1, 2));
  const m = Number(nid.substr(3, 2));
  const d = Number(nid.substr(5, 2));
  const birth = new Date(y, m - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== m - 1 || birth.getDate() !== d) {
    r.error = 'تاريخ الميلاد فيه غلط'; return r;
  }
  const govCode = nid.substr(7, 2);
  if (!GOVS[govCode]) { r.error = 'كود المحافظة ' + govCode + ' مش معروف'; return r; }
  r.valid = true;
  r.birth = birth;
  r.govCode = govCode;
  r.govName = GOVS[govCode];
  r.gender = Number(nid[12]) % 2 === 1 ? 'ذكر' : 'أنثى';
  return r;
}

function ageAt_(birth, ref) {
  let age = ref.getFullYear() - birth.getFullYear();
  if (ref.getMonth() < birth.getMonth() ||
      (ref.getMonth() === birth.getMonth() && ref.getDate() < birth.getDate())) age--;
  return age;
}

// ======================= رسائل =======================
function whatsappFormula_(phone, name, code, status) {
  if (!/^01\d{9}$/.test(phone)) return '';
  const first = String(name).split(/\s+/)[0];
  let msg;
  if (status === STATUS.NEW) {
    msg = 'أهلاً ' + first + ' 🙏\nاستلمنا طلبك لـ ' + CONFIG.CONF_NAME + ' «' + CONFIG.THEME + '» وكود الطلب ' + code +
      '\nهنراجع بياناتك ونكلمك.';
  } else if (status === STATUS.ACCEPTED || status === STATUS.CONFIRMED) {
    msg = 'أهلاً ' + first + ' 🙏\nتم تسجيلك مبدئياً في ' + CONFIG.CONF_NAME + ' «' + CONFIG.THEME + '»\n' +
      'كود الحجز: ' + code + '\nهنبعتلك الاستمارة الورقية وطريقة الدفع عشان نأكد حجزك.';
  } else if (status === STATUS.WAITLIST) {
    msg = 'أهلاً ' + first + ' 🙏\nاستلمنا طلبك لـ ' + CONFIG.CONF_NAME + ' وكود الطلب ' + code +
      '\nالأماكن كملت حالياً وانت في قائمة الانتظار، وهنكلمك أول ما يبقى في مكان.';
  } else {
    msg = 'أهلاً ' + first + ' 🙏\nبخصوص طلبك لـ ' + CONFIG.CONF_NAME + ' (كود ' + code + '): للأسف الطلب مش مطابق لشروط التسجيل.';
  }
  const url = 'https://wa.me/2' + phone + '?text=' + encodeURIComponent(msg);
  return '=HYPERLINK("' + url + '","💬 واتساب")';
}

// ======================= أدوات مساعدة =======================
function getSs_() {
  const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function getForm_() {
  const id = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!id) throw new Error('شغّل «إعداد المؤتمر» الأول.');
  return FormApp.openById(id);
}

function nextCode_() {
  const props = PropertiesService.getScriptProperties();
  const n = Number(props.getProperty('SEQ') || 0) + 1;
  props.setProperty('SEQ', String(n));
  return CONFIG.CODE_PREFIX + '-' + ('000' + n).slice(-4);
}

function normDigits_(v) {
  return String(v == null ? '' : v)
    .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
    .replace(/[۰-۹]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
    .replace(/\D/g, '');
}

function linkFormula_(v, label) {
  const url = clean_(v).split(',')[0].trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) return url;
  return '=HYPERLINK("' + url.replace(/"/g, '%22') + '","' + label + '")';
}

function clean_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }

function parseDate_(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }

function colLetter_(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function alert_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (err) { Logger.log(msg); }
}

function confirm_(msg) {
  try {
    const ui = SpreadsheetApp.getUi();
    return ui.alert(msg, ui.ButtonSet.YES_NO) === ui.Button.YES;
  } catch (err) { return true; }
}