/**
 * Brand Growth — Gmail Sequence Sender v3 (مجاني)
 * ------------------------------------------------------------
 * - يبعت سلسلة الـ4 إيميلات من Gmail حقك: يوم 0 / 3 / 7 / 12 (2–4 كرد في نفس الـThread)
 * - تحليل الموقع: لو audit_link فيه لينك يتحط في إيميل 2 و3، ولو فاضي تنشال فقرة التحليل من الإيميل.
 * - الردود: أي رد يوقف السلسلة. السكربت يقرأ الرد ويصنفه:
 *     WANTS_VIDEO (طلب الفيديو) | NOT_INTERESTED | REPLIED (رد ثاني)
 * - الفيديو للي ردّوا: لما تحط رابط الفيديو في عمود video_link لعميل طالبه،
 *   السكربت يرسله له تلقائيًا كرد على إيميله (خلال ساعة).
 * - جديد v3 — الفيديو المخصص قبل الرد:
 *     • أي لينك فيديو مخصص (Loom أو YouTube) في الإيميل يطلع بعنوان "البراند - Watch Video"
 *       وتحته صورة الفيديو بزرار تشغيل (فيديو النتائج العام يفضل زرار زي ما هو).
 *     • لو الإيميل فيه {{VIDEO_LINK}} السكربت يحط مكانه اللي في عمود video_link،
 *       ولو العمود فاضي الإيميل يستنى لحد ما تحط اللينك.
 *     • البراندات اللي في note بتاعها CUSTOM_VIDEO: لو ردوا بعد ما الفيديو وصلهم، ما يتبعتش لهم الفيديو تاني.
 * - تتبع الفتح: عدد مرات الفتح + أول وآخر فتح لكل براند.
 * - تقرير يومي على إيميلك: مين رد، مين طلب فيديو، مين فتح.
 *
 * أعمدة الشيت "Leads" (الصف الأول عناوين، بنفس الترتيب):
 *  A brand | B email | C subject | D email_1 | E email_2 | F email_3 | G email_4
 *  H audit_link | I video_link | J status | K step1_date | L thread_id | M last_sent
 *  N opens | O first_open | P last_open | Q reply | R lead_id | S note
 *  (أنت تعبي A–G، وH وI لما تجهزهم. الباقي يعبيه السكربت.)
 */

// ===================== الإعدادات =====================
const CONFIG = {
  SHEET_NAME: 'Leads',
  SENDER_NAME: 'عمرو | Brand Growth',
  // إيميلات الإرسال (لازم تكون مضافة في Gmail → Settings → Accounts → Send mail as)
  // كل براند جديد ياخد إيميل بالدور، ويكمل كل السلسلة من نفس الإيميل.
  // لو القايمة فاضية [] يبعت من إيميل الجيميل نفسه.
  // الإيميل الأول بدون صورة تتبع (أحسن للوصول للـ Inbox). الفتح يتتبع من الإيميل الثاني.
  TRACK_FIRST_EMAIL: false,
  // تسخين: كل إيميل إرسال يبدأ بـ START براند جديد في اليوم، ويزيد STEP كل EVERY_DAYS يوم لين MAX
  WARMUP: { START: 8, STEP: 1, EVERY_DAYS: 2, MAX: 10 },
  // تنبيه على إيميلك مع كل رد (مش بس طلب الفيديو)
  ALERT_ALL_REPLIES: true,
  WEBMAIL: 'https://mail.hostinger.com',
  SENDERS: [
    { email: 'CEO@brandgrowthagency1.com', name: 'عمرو | Brand Growth' },
    { email: 'mohamed@brandgrowthagency1.com', name: 'عمرو | Brand Growth' },
    // الدومين الجديد brandgrowth1.com: تسخين أبطأ (3 براندات جديدة في اليوم، ويزيد واحد كل يومين لحد 10)
    { email: 'ceo@brandgrowth1.com', name: 'عمرو | Brand Growth', warmup: { START: 3, STEP: 1, EVERY_DAYS: 2, MAX: 10 } },
    { email: 'mohamed@brandgrowth1.com', name: 'عمرو | Brand Growth', warmup: { START: 3, STEP: 1, EVERY_DAYS: 2, MAX: 10 } },
    { email: 'amr@brandgrowth1.com', name: 'عمرو | Brand Growth', warmup: { START: 3, STEP: 1, EVERY_DAYS: 2, MAX: 10 } },
    { email: 'team@brandgrowth1.com', name: 'عمرو | Brand Growth', warmup: { START: 3, STEP: 1, EVERY_DAYS: 2, MAX: 10 } },
  ],
  DAY_OFFSETS: [0, 3, 7, 12],
  SKIP_WEEKDAYS: [5, 6],        // الجمعة والسبت
  MAX_PER_RUN: 90,
  MAX_NEW_PER_RUN: 20,
  PAUSE_MS: 4000,
  WATCH_DAYS: 45,               // كم يوم نراقب الردود بعد أول إيميل
  HOURLY_FROM: 8, HOURLY_TO: 22,
  // إرسال البراندات الجديدة والمتابعات بيبقى لحد الساعة دي بس (الردود والفيديو بيتفحصوا لحد HOURLY_TO)
  SEND_UNTIL: 18,
  // كل إيميل إرسال يبعت إيميل واحد بس كل كام دقيقة (علشان مايتبعتش كتير مرة واحدة)
  GAP_MINUTES: 15,
  // رابط الـWeb App لتتبع الفتح (من Deploy). خلّه فاضي لو ما تبي تتبع.
  TRACKING_URL: 'https://script.google.com/macros/s/AKfycbzTIgYR5RyKmuHG91ex4e9E0LpRD_oc7TJgJkt2PMh4U5NEm6dkUCxpFN2N3Zj06Fwe/exec',
  // الأتمتة: ملفات البراندات الجديدة تنزل في هالفولدر على Google Drive
  INBOX_FOLDER: 'BG-Inbox',
  // شيت البراندات اللي بتضيفها بنفسك (السكربت يكتب "تم" جنب اللي اتعمل، و"مكرر" للمكرر)
  REQUESTS_SHEET_ID: '1qfPt8OPIMP37s-KT9PWiVD8KAESI9ceKi2BHoKPsMno',
  // تحليلات المواقع: Claude يحط صفحات HTML في هالفولدر، والسكربت يعرضها على رابط الـWeb App
  AUDITS_FOLDER: 'BG-Audits',
  // اختياري: لو ركبت ملف audit.php على موقعك، حط هنا 'https://brandgrowthagency1.com/audit.php?a='
  AUDIT_BASE: '',
  // رسالة قصة النجاح (متابعة إضافية) — بتتبعت رد في نفس المحادثة القديمة ومن نفس إيميل الإرسال
  CASE_STUDY: {
    ENABLED: true,
    PER_DAY: 10,                 // أقصى عدد في اليوم (بعد الإيميلات الجديدة والمتابعات)
    VIDEO: 'https://www.loom.com/share/27671e2a26a64f5981b33fbb5319014b',
    VIDEO_TITLE: 'Success Story - Watch Video',
    DONE_COLOR: '#D9C3F0',       // بنفسجي: لون خانة البراند بعد ما الرسالة تتبعت
    // دول أول ناس (بالترتيب). بعدهم اللي فتحوا الإيميل قبل كده، وبعدين اللي عمرهم ما فتحوا
    PRIORITY: [
      'info@patternbywadha.com',
      'info@thematch.qa',
      'fiorellabrand722@gmail.com',
      'infovelvetabaya@gmail.com',
      'sawsan.khalifa91@gmail.com',
      'hair.oil2025@gmail.com',
      'tobefreshsh.22@gmail.com',
      'laropa06@gmail.com',
    ],
    BODY:
      'هلا فريق {brand}،\n\n' +
      'تواصلت معكم قبل فترة، وهالمرة ما راح أرسل لكم عرض، بل نتيجة.\n\n' +
      '**مليون ريال مبيعات لبراند عبايات في السعودية خلال أقل من 5 أشهر.**\n\n' +
      'بدأنا معهم وهم يعتمدون على المحتوى العضوي والمشاركة في المعارض عشان يبيعون، وخلال أقل من 5 أشهر وصلوا لمليون ريال.\n\n' +
      'وسجلت فيديو قصير أشرح فيه بالضبط إيش سوينا خطوة بخطوة:\n{video}\n\n' +
      'ونفس الطريقة نقدر نطبقها على {brand}.\n\n' +
      'وعرضنا مثل ما هو: ما في أي دفع قبل النتائج، وأتعابنا نسبة من النتائج فقط.\n\n' +
      'لو حابين نشوف إذا تنفع لكم، احجزوا 20 دقيقة من هنا:\n{calendly}\n\n' +
      'أو تواصلوا معي على الواتساب: +201013513319\n\n' +
      'تحياتي،\nعمرو | Brand Growth',
  },
  // false = البراند الجديد ما يتبعت إلا لما تكتب YES في عمود approved
  // true  = يتبعت تلقائي بدون مراجعة
  AUTO_APPROVE: false,
  // true = البراند يتبعت في خلال ساعة من ما تكتب YES (مش لازم تستنى 9 الصبح)
  SEND_HOURLY: true,
  CALENDLY: 'https://calendly.com/brandgrowthagency1-info/30min',
  // فيديو النتائج — يتحط تلقائيًا مكان [VIDEO_LINK] في أي إيميل
  RESULTS_VIDEO: 'https://www.loom.com/share/6d69ea4ee21d4425b1d1c4927251d677',
  // العنوان اللي يظهر فوق صورة فيديو النتائج في الإيميل
  RESULTS_VIDEO_TITLE: 'Brand Growth Results - Watch Video',
  // لينكات فيديو النتائج القديمة: أي إيميل فيه واحد منها يتبدل أوتوماتيك بالفيديو الجديد قبل الإرسال
  RESULTS_VIDEO_OLD: [
    'https://www.loom.com/share/988db4a789ec445096916a37a8c8b249',
  ],
  // إيميل إرسال الفيديو ({brand} و{video} يتبدلون تلقائيًا)
  VIDEO_EMAIL:
    'هلا فريق {brand}،\n\n' +
    'شكرًا على ردكم، وهذا الفيديو المخصص اللي سجلته لـ{brand}:\n{video}\n\n' +
    'شرحت فيه الملاحظات والخطة المقترحة بالتفصيل.\n\n' +
    '[[AUDIT]]وجهزت لكم كمان تحليل مكتوب كامل لموقعكم، فيه كل ملاحظاتي واقتراحاتي:\n{{AUDIT_LINK}}\n\n[[/AUDIT]]' +
    'وبعد ما تشوفونه، لو حابين نتكلم عنه مباشرة:\n' +
    '{calendly}\n\n' +
    'وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا نسبة من النتائج فقط.\n\n' +
    'تحياتي،\nعمرو | Brand Growth',
};

const COL = { brand: 1, email: 2, subject: 3, e1: 4, e2: 5, e3: 6, e4: 7,
  audit: 8, video: 9, status: 10, step1: 11, thread: 12, last: 13,
  opens: 14, firstOpen: 15, lastOpen: 16, reply: 17, leadId: 18, note: 19,
  approved: 20, instagram: 21, website: 22, sender: 23,
  dm: 24, dmSent: 25, style: 26, country: 27, ads: 28, replyAfter: 29, caseStudy: 30 };
const HEADERS_FROM_APPROVED = ['approved', 'instagram', 'website', 'sender', 'dm', 'dm_sent',
  'subject_style', 'country', 'ads', 'reply_after'];

const RX_NEG = /مو مهتم|غير مهتم|مب مهتم|ما نحتاج|ما نبي|لا شكر|not interested|unsubscribe|remove me|إلغاء الاشتراك|الغاء الاشتراك/i;
const RX_VIDEO = /فيديو|فديو|video|أرسل|ارسل|ارسلو|أرسلو|ابعت|send|تمام|\bok\b|okay|نعم|ايوه|أيوه|إيه|اكيد|أكيد|ياليت|يا ليت|ابشر|أبشر|حياك|نبي|نبغى/i;

// ===================== التشغيل =====================

// يشتغل كل يوم الساعة 9: يفحص الردود، يرسل المتابعات والبراندات الجديدة، ويرسل لك تقرير
function runDaily() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(300000)) return;
  try { runDailyInner_(); } finally { lock.releaseLock(); }
}

function runDailyInner_() {
  const imported = importInbox_();
  markRequests_();
  const ctx = load_();
  const report = processReplies_(ctx);
  const today = new Date();
  let sent = { followUps: 0, fresh: 0 };
  if (CONFIG.SKIP_WEEKDAYS.indexOf(riyadhDay_(today)) === -1) {
    sent = sendSequence_(ctx, today);
  }
  sendDigest_(ctx, report, sent, imported);
  exportContacted_();
}

// اليوم والساعة بتوقيت السعودية دايمًا، حتى لو المنطقة الزمنية في إعدادات المشروع غلط
// (الجمعة = 5، السبت = 6 زي getDay)
function riyadhDay_(d) { return Number(Utilities.formatDate(d, 'Asia/Riyadh', 'u')) % 7; }
function riyadhHour_(d) { return Number(Utilities.formatDate(d, 'Asia/Riyadh', 'H')); }

// يشتغل كل ساعة (8 الصبح لـ 10 بالليل): يفحص الردود ويرسل الفيديوهات الجاهزة.
// الإرسال نفسه في runSend كل 15 دقيقة (من 8 الصبح لـ 6 المغرب)
function runHourly() {
  const h = riyadhHour_(new Date());
  if (h < CONFIG.HOURLY_FROM || h > CONFIG.HOURLY_TO) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return; // فيه تشغيل تاني شغال دلوقتي
  try {
    importInbox_();
    markRequests_();
    processReplies_(load_());
  } finally { lock.releaseLock(); }
}

// يشتغل كل 15 دقيقة: يدخّل الملفات الجديدة للشيت، وكل إيميل إرسال يبعت إيميل واحد بس (براند جديد وافقت عليه أو متابعة جه ميعادها)
function runSend() {
  // أول حاجة: يدخّل أي ملف براندات جديد من BG-Inbox للشيت (في أي ساعة، حتى بالليل)
  const lk = LockService.getScriptLock();
  if (lk.tryLock(10000)) {
    try { importInbox_(); markRequests_(); } catch (e) { Logger.log(e); } finally { lk.releaseLock(); }
  }
  if (!CONFIG.SEND_HOURLY) return;
  const now = new Date();
  const h = riyadhHour_(now);
  if (h < CONFIG.HOURLY_FROM || h >= CONFIG.SEND_UNTIL) return;
  if (CONFIG.SKIP_WEEKDAYS.indexOf(riyadhDay_(now)) !== -1) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    sendSequence_(load_(), now);
    // بعد الإيميلات الجديدة والمتابعات: رسالة قصة النجاح بإيميل الإرسال اللي لسه فاضي
    try { sendCaseStudies_(load_(), now); } catch (e) { Logger.log('caseStudy: ' + e.message); }
  } finally { lock.releaseLock(); }
}

// شغّلها مرة واحدة بس: تضيف تشغيل runSend كل 15 دقيقة (من غير ما تمسح باقي التشغيلات)
function setupSendTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runSend') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runSend').timeBased().everyMinutes(15).create();
  Logger.log('تم: runSend هيشتغل كل 15 دقيقة.');
}

// ===================== التباعد بين الإيميلات =====================
function senderKey_(e) { return 'LAST_SEND_' + String(e || 'default').toLowerCase(); }
function senderReady_(e) {
  const last = Number(PropertiesService.getScriptProperties().getProperty(senderKey_(e)) || 0);
  return Date.now() - last >= (CONFIG.GAP_MINUTES || 0) * 60000 - 30000;
}
function markSenderSent_(e) {
  PropertiesService.getScriptProperties().setProperty(senderKey_(e), String(Date.now()));
}

// ===================== الردود والفيديو =====================
function processReplies_(ctx) {
  const { sheet, rows } = ctx;
  const report = { wantsVideo: [], replied: [], notInterested: [], bounced: [], videoSent: [] };
  const now = new Date();

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const threadId = row[COL.thread - 1];
    if (!threadId) continue;
    const status = String(row[COL.status - 1] || '');
    const brand = String(row[COL.brand - 1] || '');
    const email = String(row[COL.email - 1]).trim().toLowerCase();
    const step1 = row[COL.step1 - 1] ? new Date(row[COL.step1 - 1]) : null;
    if (/^(BOUNCED|NOT_INTERESTED|VIDEO_SENT|ERROR)/.test(status)) continue;
    const csDate = row[COL.caseStudy - 1] ? new Date(row[COL.caseStudy - 1]) : null;
    const recentCase = csDate && !isNaN(csDate) && daysBetween_(csDate, now) <= 30;
    if (step1 && daysBetween_(step1, now) > CONFIG.WATCH_DAYS && !recentCase && !/^(WANTS_VIDEO|REPLIED)/.test(status)) continue;

    let thread;
    try { thread = GmailApp.getThreadById(threadId); } catch (e) { thread = null; }
    if (!thread) continue;

    // 1) ما رد قبل؟ نشوف إذا رد الحين
    if (/^(SENT_|DONE)/.test(status) || status === '') {
      const found = findReply_(thread, email);
      if (found) {
        let newStatus = found.bounced ? 'BOUNCED' :
          RX_NEG.test(found.text) ? 'NOT_INTERESTED' :
          RX_VIDEO.test(found.text) ? 'WANTS_VIDEO' : 'REPLIED';
        set_(sheet, r, COL.status, newStatus);
        set_(sheet, r, COL.reply, found.text.slice(0, 300));
        const m = status.match(/^SENT_(\d)$/);
        const after = m ? Number(m[1]) : (status === 'DONE' ? 4 : '');
        set_(sheet, r, COL.replyAfter, after);
        row[COL.replyAfter - 1] = after;
        colorRow_(sheet, r, newStatus);
        row[COL.status - 1] = newStatus;
        const item = brand + ' — ' + found.text.slice(0, 80);
        // تنبيه فوري لك مع كل رد (ما عدا الإيميلات اللي رجعت)
        if (newStatus !== 'BOUNCED' && CONFIG.ALERT_ALL_REPLIES) {
          const via = String(row[COL.sender - 1] || Session.getEffectiveUser().getEmail());
          const title = { WANTS_VIDEO: 'طلب فيديو', REPLIED: 'رد جديد', NOT_INTERESTED: 'مش مهتم' }[newStatus];
          MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
            title + ': ' + brand + ' (على ' + via + ')',
            brand + ' رد على الإيميل اللي اتبعت من: ' + via + '\n' +
            'إيميل البراند: ' + email + '\n\n' +
            'الرد:\n"' + found.text.slice(0, 500) + '"\n\n' +
            (newStatus === 'WANTS_VIDEO'
              ? 'طالب الفيديو: سجّله وحط الرابط في عمود video_link، والسكربت يبعته من نفس الإيميل خلال ساعة.\n'
              : 'السلسلة وقفت للبراند ده تلقائيًا.\n') +
            'لو هترد بنفسك، رد من ' + via + ' على Hostinger:\n' + CONFIG.WEBMAIL);
        }
        ({ WANTS_VIDEO: report.wantsVideo, NOT_INTERESTED: report.notInterested,
           BOUNCED: report.bounced, REPLIED: report.replied })[newStatus].push(item);
      }
    }

    // 2) طالب فيديو (أو رد) وحطيت رابط الفيديو → نرسله
    // (البراندات اللي ليها فيديو مخصص CUSTOM_VIDEO وردّوا بعد ما الفيديو وصلهم في إيميل 2 أو بعده: ما نبعتش الفيديو تاني)
    const cur = String(row[COL.status - 1] || '');
    const video = String(row[COL.video - 1] || '').trim();
    const customAlreadySent = /CUSTOM_VIDEO/.test(String(row[COL.note - 1] || '')) &&
      Number(row[COL.replyAfter - 1] || 0) >= 2;
    if (/^(WANTS_VIDEO|REPLIED)/.test(cur) && video && !customAlreadySent) {
      try {
        const last = lastMessageFrom_(thread, email) || thread.getMessages()[0];
        // لو فيه رابط في audit_link يتحط في الرسالة، ولو فاضي تنشال فقرة التحليل
        const body = prepareBody_(CONFIG.VIDEO_EMAIL
          .replace(/\{brand\}/g, brand).replace(/\{video\}/g, video)
          .replace(/\{calendly\}/g, CONFIG.CALENDLY), row[COL.audit - 1]);
        const leadId = ensureLeadId_(sheet, r, row);
        last.reply(toPlain_(body), senderOpts_(row[COL.sender - 1], { htmlBody: toHtml_(body, leadId, 'v', brand) }));
        set_(sheet, r, COL.status, 'VIDEO_SENT');
        set_(sheet, r, COL.last, now);
        colorRow_(sheet, r, 'VIDEO_SENT');
        report.videoSent.push(brand);
      } catch (e) {
        set_(sheet, r, COL.note, 'خطأ في إرسال الفيديو: ' + e.message);
      }
    }
  }
  return report;
}

// ===================== إرسال السلسلة =====================
function sendSequence_(ctx, today) {
  const { sheet, rows } = ctx;
  let budget = Math.min(CONFIG.MAX_PER_RUN, MailApp.getRemainingDailyQuota() - 2);
  try { checkAliases_(); } catch (e) {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Brand Growth: الإرسال وقف', e.message);
    return { followUps: 0, fresh: 0 };
  }
  let newStarted = 0, followSent = 0;
  const followUps = [], fresh = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row[COL.email - 1]) continue;
    const status = String(row[COL.status - 1] || '');
    if (status && !/^SENT_[123]$/.test(status)) continue; // وقف: رد / خلص / خطأ
    if (!row[COL.thread - 1] && !CONFIG.AUTO_APPROVE &&
        String(row[COL.approved - 1] || '').trim().toUpperCase() !== 'YES') continue; // ينتظر موافقتك
    (row[COL.thread - 1] ? followUps : fresh).push(r);
  }

  const usedRun = {}; // كل إيميل إرسال يبعت مرة واحدة بس في التشغيل الواحد
  // البراندات الجديدة أولًا: كل إيميل يبعت لبراند جديد لحد ما يوصل حد التسخين، وبعدين المتابعات
  // عدد البراندات الجديدة اللي اتبعتت النهارده من كل إيميل (علشان حد التسخين يتحسب على اليوم كله مش على التشغيل)
  const usedToday = {};
  const dayKey = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  for (let i = 1; i < rows.length; i++) {
    const d = rows[i][COL.step1 - 1];
    if (!d || !rows[i][COL.thread - 1]) continue;
    if (Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'yyyy-MM-dd') !== dayKey) continue;
    const s = String(rows[i][COL.sender - 1] || '');
    const key = (CONFIG.SENDERS || []).map(function (x) { return x.email; })
      .find(function (e) { return e.toLowerCase() === s.toLowerCase(); }) || s;
    usedToday[key] = (usedToday[key] || 0) + 1;
  }
  fresh.forEach(function (r) {
    if (budget <= 0 || newStarted >= CONFIG.MAX_NEW_PER_RUN) return;
    const from = pickSender_(usedToday, usedRun);
    if (from === null) return; // كل إيميلات الإرسال وصلت حد التسخين اليوم أو بعتت من أقل من 15 دقيقة
    const row = rows[r];
    const email = String(row[COL.email - 1]).trim();
    const subject = String(row[COL.subject - 1] || '').trim();
    const body = prepareBody_(row[COL.e1 - 1], row[COL.audit - 1], row[COL.video - 1]);
    if (body === 'WAIT_VIDEO') return; // الإيميل الأول محتاج لينك الفيديو ولسه مش موجود
    if (!subject || !body) { set_(sheet, r, COL.status, 'ERROR: missing subject/email_1'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { set_(sheet, r, COL.status, 'ERROR: invalid email'); return; }
    // قبل أول إيميل: نتأكد إن دومين الإيميل عنده سيرفر بريد (MX)، علشان ما نبعتش لإيميل أكيد هيرتد
    if (!hasMailServer_(email)) { set_(sheet, r, COL.status, 'ERROR: الدومين ده مالوش بريد (MX) — اتأكد من الإيميل'); return; }
    try {
      const leadId = ensureLeadId_(sheet, r, row);
      const msg = GmailApp.createDraft(email, subject, toPlain_(body),
        senderOpts_(from, { htmlBody: toHtml_(body, CONFIG.TRACK_FIRST_EMAIL ? leadId : null, 1, row[COL.brand - 1]) })).send();
      usedToday[from] = (usedToday[from] || 0) + 1;
      usedRun[String(from).toLowerCase()] = true; markSenderSent_(from);
      markWarmStart_(from);
      set_(sheet, r, COL.thread, msg.getThread().getId());
      set_(sheet, r, COL.sender, from);
      set_(sheet, r, COL.step1, today);
      set_(sheet, r, COL.last, today);
      set_(sheet, r, COL.status, 'SENT_1');
      set_(sheet, r, COL.opens, 0);
      budget--; newStarted++;
      Utilities.sleep(CONFIG.PAUSE_MS);
    } catch (e) {
      set_(sheet, r, COL.status, 'ERROR: ' + e.message);
    }
  });


  followUps.forEach(function (r) {
    if (budget <= 0) return;
    const row = rows[r];
    const email = String(row[COL.email - 1]).trim();
    const sentCount = parseInt(String(row[COL.status - 1]).replace('SENT_', ''), 10);
    const days = daysBetween_(new Date(row[COL.step1 - 1]), today);
    if (days < CONFIG.DAY_OFFSETS[sentCount]) return;
    const snd = String(row[COL.sender - 1] || '');
    if (usedRun[snd.toLowerCase()] || !senderReady_(snd)) return; // نفس الإيميل بعت من شوية

    const body = prepareBody_(row[COL.e1 - 1 + sentCount], row[COL.audit - 1], row[COL.video - 1]);
    if (body === 'WAIT_VIDEO') return; // مستني لينك الفيديو في عمود video_link
    if (!body) { set_(sheet, r, COL.status, 'ERROR: empty email_' + (sentCount + 1)); return; }
    try {
      const thread = GmailApp.getThreadById(row[COL.thread - 1]);
      // قبل أي متابعة: لو البراند رد (أو الإيميل ارتد) من آخر فحص، ما نبعتش — فحص الردود هيصنفه
      if (findReply_(thread, email.toLowerCase())) { Logger.log('followUp skipped (reply found): ' + row[COL.brand - 1]); return; }
      const leadId = ensureLeadId_(sheet, r, row);
      const draft = thread.getMessages()[0].createDraftReplyAll('');
      draft.update(email, 'Re: ' + row[COL.subject - 1], toPlain_(body),
        senderOpts_(row[COL.sender - 1], { htmlBody: toHtml_(body, leadId, sentCount + 1, row[COL.brand - 1]) }));
      draft.send();
      usedRun[snd.toLowerCase()] = true; markSenderSent_(snd);
      const next = sentCount + 1;
      set_(sheet, r, COL.status, next >= 4 ? 'DONE' : 'SENT_' + next);
      set_(sheet, r, COL.last, today);
      budget--; followSent++;
      Utilities.sleep(CONFIG.PAUSE_MS);
    } catch (e) {
      set_(sheet, r, COL.status, 'ERROR: ' + e.message);
    }
  });

  return { followUps: followSent, fresh: newStarted };
}

// ===================== تتبع الفتح (Web App) =====================
// Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone
// وانسخ الرابط في CONFIG.TRACKING_URL
function doGet(e) {
  const a = e && e.parameter && e.parameter.a;
  if (a) return serveAudit_(String(a), e.parameter.raw, e.parameter.p);
  try {
    const id = e && e.parameter && e.parameter.id;
    if (id) {
      const lock = LockService.getScriptLock();
      lock.tryLock(5000);
      const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
      const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
      const ids = sheet.getRange(2, COL.leadId, Math.max(sheet.getLastRow() - 1, 1), 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === id) {
          const row = i + 2;
          const lastSent = sheet.getRange(row, COL.last).getValue();
          const now = new Date();
          // نتجاهل أول دقيقتين بعد الإرسال (غالبًا أنت تشوف الإيميل في Sent)
          if (!lastSent || (now - new Date(lastSent)) > 2 * 60 * 1000) {
            const opens = Number(sheet.getRange(row, COL.opens).getValue() || 0) + 1;
            sheet.getRange(row, COL.opens).setValue(opens);
            if (!sheet.getRange(row, COL.firstOpen).getValue()) sheet.getRange(row, COL.firstOpen).setValue(now);
            sheet.getRange(row, COL.lastOpen).setValue(now);
          }
          break;
        }
      }
      lock.releaseLock();
    }
  } catch (err) { /* ما نوقف شي عشان التتبع */ }
  return ContentService.createTextOutput('');
}

// ===================== أدوات =====================
function load_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME);
  return { sheet: sheet, rows: sheet.getDataRange().getValues() };
}

// يجهز نص الإيميل:
// - [VIDEO_LINK] → فيديو النتائج العام
// - {{VIDEO_LINK}} → الفيديو المخصص من عمود video_link (لو فاضي يرجع 'WAIT_VIDEO' والإيميل يستنى)
// - {{AUDIT_LINK}} → رابط التحليل، ولو فاضي تنشال الفقرة [[AUDIT]]...[[/AUDIT]]
function prepareBody_(text, auditLink, videoLink) {
  if (!text) return '';
  let t = String(text);
  t = t.replace(/\[VIDEO_LINK\]/g, CONFIG.RESULTS_VIDEO);
  (CONFIG.RESULTS_VIDEO_OLD || []).forEach(function (old) { if (old) t = t.split(old).join(CONFIG.RESULTS_VIDEO); });
  if (t.indexOf('{{VIDEO_LINK}}') !== -1) {
    const v = String(videoLink || '').trim();
    if (!v) return 'WAIT_VIDEO';
    t = t.replace(/\{\{VIDEO_LINK\}\}/g, v);
  }
  let link = resolveAudit_(auditLink); // صفحة التحليل مو موجودة → نشيل الفقرة بدل لينك مكسور
  if (link) {
    if (t.indexOf('{{AUDIT_LINK}}') !== -1) makePublic_(link); // البراند لازم يقدر يفتحه
    t = t.replace(/\[\[\/?AUDIT\]\]/g, '').replace(/\{\{AUDIT_LINK\}\}/g, link);
  } else {
    t = t.replace(/\[\[AUDIT\]\][\s\S]*?\[\[\/AUDIT\]\]\s*/g, '');
  }
  return t.replace(/\n{3,}/g, '\n\n').trim();
}

// يخلي ملف التحليل (Google Doc/Drive) مفتوح لأي حد معاه اللينك — عرض بس
function makePublic_(url) {
  const m = String(url).match(/\/d\/([a-zA-Z0-9_-]{20,})/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (!m) return; // لينك مش من الدرايف (مثلاً صفحة خارجية) — نسيبه زي ما هو
  try {
    const f = DriveApp.getFileById(m[1]);
    if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
  } catch (e) { Logger.log('makePublic_: ' + e.message); }
}

// أي رسالة في المحادثة مش مننا = رد (حتى لو صاحب البراند رد من إيميل تاني)
function findReply_(thread, leadEmail) {
  const mine = ownAddrs_();
  const msgs = thread.getMessages();
  for (let i = 0; i < msgs.length; i++) {
    const from = addrOf_(msgs[i].getFrom());
    if (/mailer-daemon|postmaster/.test(from)) return { bounced: true, text: 'Bounce: الإيميل ما وصل' };
    if (mine.indexOf(from) === -1) {
      const other = from !== leadEmail ? ' [رد من إيميل تاني: ' + from + ']' : '';
      return { bounced: false, text: cleanReply_(msgs[i].getPlainBody()) + other };
    }
  }
  return null;
}

// آخر رسالة من البراند (أي إيميل مش مننا) عشان نرد عليها بالفيديو
function lastMessageFrom_(thread, leadEmail) {
  const mine = ownAddrs_();
  const msgs = thread.getMessages();
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (mine.indexOf(addrOf_(msgs[i].getFrom())) === -1) return msgs[i];
  }
  return null;
}

// إيميلاتنا: الحساب نفسه + كل إيميلات Send mail as
let OWN_ADDRS_ = null;
function ownAddrs_() {
  if (!OWN_ADDRS_) {
    OWN_ADDRS_ = [Session.getEffectiveUser().getEmail()].concat(GmailApp.getAliases())
      .concat((CONFIG.SENDERS || []).map(function (x) { return x.email; }))
      .map(function (a) { return String(a).toLowerCase(); });
  }
  return OWN_ADDRS_;
}

function addrOf_(fromHeader) {
  const m = String(fromHeader).match(/<([^>]+)>/);
  return (m ? m[1] : String(fromHeader)).trim().toLowerCase();
}

function cleanReply_(body) {
  const cut = String(body).split(/\n>|\nOn .{0,120}wrote:|\n.{0,120}كتب:|\n-----Original|\nFrom: /)[0];
  return cut.replace(/\s+/g, ' ').trim() || '(رد بدون نص)';
}

function ensureLeadId_(sheet, r, row) {
  let id = row[COL.leadId - 1];
  if (!id) {
    id = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    set_(sheet, r, COL.leadId, id);
    row[COL.leadId - 1] = id;
  }
  return id;
}

function colorRow_(sheet, r, status) {
  const colors = { WANTS_VIDEO: '#FFF2CC', REPLIED: '#DDEBF7', NOT_INTERESTED: '#EDEDED',
                   BOUNCED: '#F8CBAD', VIDEO_SENT: '#E2EFDA' };
  if (colors[status]) sheet.getRange(r + 1, 1, 1, COL.note).setBackground(colors[status]);
}

function daysBetween_(a, b) {
  const d1 = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const d2 = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((d2 - d1) / 86400000);
}

function set_(sheet, rowIndex, col, value) { sheet.getRange(rowIndex + 1, col).setValue(value); }

function escapeHtml_(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// صور الفيديوهات بتتحط جوه الإيميل نفسه (inline) بدل ما جيميل يحملها من Loom — علشان ما تطلعش صورة مكسورة
let INLINE_ = {};
function withInline_(opts) {
  if (opts && opts.htmlBody && Object.keys(INLINE_).length) opts.inlineImages = INLINE_;
  return opts;
}
function thumbBlob_(url) {
  if (!url) return null;
  const tries = /cdn\.loom\.com\/.+\.gif(\?|$)/i.test(url) ? [url.replace(/\.gif(\?|$)/i, '.jpg$1'), url] : [url];
  for (let i = 0; i < tries.length; i++) {
    try {
      const res = UrlFetchApp.fetch(tries[i], { muteHttpExceptions: true, followRedirects: true });
      const type = String(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type'] || '');
      if (res.getResponseCode() === 200 && /^image\//i.test(type)) {
        const blob = res.getBlob();
        if (blob.getBytes().length <= 1500000) return blob.setName('video-thumb.' + (/png/i.test(type) ? 'png' : /gif/i.test(type) ? 'gif' : 'jpg'));
      }
    } catch (e) { Logger.log('thumbBlob_: ' + e.message); }
  }
  return null;
}

function toHtml_(text, leadId, step, brand) {
  INLINE_ = {};
  let h = escapeHtml_(String(text).trim());
  h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // الفيديو المخصص يطلع بالعنوان والصورة، وباقي اللينكات تطلع كأزرار بنص واضح بدل الرابط الطويل
  h = h.replace(/(https?:\/\/[^\s<]+)/g, function (u) {
    const raw = u.replace(/&amp;/g, '&');
    const card = videoCard_(raw, u, brand);
    if (card) return card;
    let label = '';
    if ((slugFromLink_(raw) && raw.indexOf('a=') !== -1) || /claude\.ai\/(code\/)?artifact\//i.test(raw)) label = 'افتحوا تحليل موقعكم';
    else if (/calendly\.com/i.test(raw)) label = 'احجزوا الاستشارة المجانية';
    else if (/loom\.com/i.test(raw)) label = 'شاهدوا الفيديو';
    if (!label) return '<a href="' + u + '" dir="ltr">' + u + '</a>';
    return '<a href="' + u + '" style="display:inline-block;background:#1a1408;color:#f0cf93;text-decoration:none;' +
           'padding:9px 18px;border-radius:999px;font-weight:bold;border:1px solid #d4ad6a;">' + label + '</a>';
  });
  h = h.replace(/(\+\d{8,15})/g, '<span dir="ltr">$1</span>');
  h = h.replace(/\r?\n/g, '<br>');
  let pixel = '';
  if (CONFIG.TRACKING_URL && leadId) {
    pixel = '<img src="' + CONFIG.TRACKING_URL + '?id=' + encodeURIComponent(leadId) + '&s=' + step +
            '" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0;">';
  }
  return '<div dir="rtl" style="text-align:right;font-family:Arial,Tahoma,sans-serif;font-size:15px;line-height:1.8;">' +
         h + '</div>' + pixel;
}

// الفيديو المخصص: عنوان "البراند - Watch Video" + صورة الفيديو بزرار تشغيل (Loom أو YouTube)
// فيديو النتائج العام (RESULTS_VIDEO) يطلع برضه بالصورة، بعنوان RESULTS_VIDEO_TITLE
function videoCard_(raw, href, brand) {
  if (!raw) return '';
  let thumb = '', m, isVideo = false;
  if ((m = raw.match(/loom\.com\/(?:share|embed)\/([a-f0-9]{32})/i))) {
    isVideo = true; thumb = loomThumb_(m[1]);
  } else if ((m = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/i))) {
    isVideo = true; thumb = 'https://img.youtube.com/vi/' + m[1] + '/hqdefault.jpg';
  }
  if (!isVideo) return '';
  const cs = CONFIG.CASE_STUDY || {};
  const title = (cs.VIDEO && raw === cs.VIDEO) ? escapeHtml_(cs.VIDEO_TITLE || 'Watch Video')
    : raw === CONFIG.RESULTS_VIDEO ? escapeHtml_(CONFIG.RESULTS_VIDEO_TITLE || 'Watch Video')
    : (brand ? escapeHtml_(String(brand)) + ' - ' : '') + 'Watch Video';
  const link = '<a href="' + href + '" style="font-weight:bold;color:#1155cc;">' + title + '</a>';
  if (!thumb) return link; // لو ما قدرناش نجيب صورة الفيديو: العنوان بس (من غير صورة مكسورة)
  const blob = thumbBlob_(thumb);
  if (!blob) return link;
  const cid = 'vthumb' + Object.keys(INLINE_).length;
  INLINE_[cid] = blob;
  return link + '<br>' +
         '<a href="' + href + '"><img src="cid:' + cid + '" alt="' + title + '" width="400" ' +
         'style="max-width:100%;width:400px;border:0;border-radius:8px;display:block;margin:6px 0;"></a>';
}

// صورة فيديو Loom الحقيقية من Loom نفسه (oEmbed)، ومحفوظة 6 ساعات علشان ما نطلبهاش كل مرة
function loomThumb_(id) {
  const cache = CacheService.getScriptCache();
  const key = 'loomthumb_' + id;
  const hit = cache.get(key);
  if (hit) return hit === '-' ? '' : hit;
  let t = '';
  try {
    const res = UrlFetchApp.fetch('https://www.loom.com/v1/oembed?url=' +
      encodeURIComponent('https://www.loom.com/share/' + id), { muteHttpExceptions: true });
    if (res.getResponseCode() === 200) t = String(JSON.parse(res.getContentText()).thumbnail_url || '');
  } catch (e) { Logger.log('loomThumb_: ' + e.message); }
  cache.put(key, t || '-', 21600);
  return t;
}

function toPlain_(text) { return String(text).replace(/\*\*(.+?)\*\*/g, '$1').trim(); }

// ===================== التقرير اليومي =====================
function sendDigest_(ctx, report, sent, imported) {
  const rows = load_().rows;
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const opened = [], waiting = [], dmDue = [], needEmail = [], needVideo = [];
  let pending = 0;
  for (let r = 1; r < rows.length; r++) {
    const lo = rows[r][COL.lastOpen - 1];
    if (lo && new Date(lo) > since) opened.push(rows[r][COL.brand - 1] + ' (' + rows[r][COL.opens - 1] + ' فتح)');
    if (String(rows[r][COL.status - 1]) === 'WANTS_VIDEO' && !rows[r][COL.video - 1]) waiting.push(rows[r][COL.brand - 1]);
    if (!rows[r][COL.email - 1] && !rows[r][COL.thread - 1] && rows[r][COL.brand - 1] && !rows[r][COL.status - 1]) {
      needEmail.push(rows[r][COL.brand - 1] + ' — ' + (rows[r][COL.instagram - 1] || rows[r][COL.website - 1] || '') + ' (صف ' + (r + 1) + ')');
    }
    // إيميلاته فيها {{VIDEO_LINK}} ولسه مفيش لينك في video_link
    if (!rows[r][COL.video - 1] && !/^(DONE|BOUNCED|NOT_INTERESTED|REPLIED|WANTS_VIDEO|VIDEO_SENT|ERROR)/.test(String(rows[r][COL.status - 1] || '')) &&
        String(rows[r][COL.e2 - 1] || '').indexOf('{{VIDEO_LINK}}') !== -1) {
      needVideo.push(rows[r][COL.brand - 1] + ' (صف ' + (r + 1) + ')');
    }
    // ما ردش بعد الإيميل التاني → وقت رسالة الدايركت
    if (/^(SENT_[23]|DONE)$/.test(String(rows[r][COL.status - 1])) && rows[r][COL.dm - 1] &&
        String(rows[r][COL.dmSent - 1] || '').toUpperCase() !== 'YES') {
      dmDue.push(rows[r][COL.brand - 1] + ' — ' + (rows[r][COL.instagram - 1] || '') + ' (صف ' + (r + 1) + ')');
    }
    if (!rows[r][COL.thread - 1] && !rows[r][COL.status - 1] && rows[r][COL.email - 1] &&
        String(rows[r][COL.approved - 1] || '').toUpperCase() !== 'YES') pending++;
  }
  const props = PropertiesService.getScriptProperties();
  const auditViews = [], toShare = [];
  for (let r = 1; r < rows.length; r++) {
    const sl = slugFromLink_(rows[r][COL.audit - 1]);
    const v = sl ? Number(props.getProperty('view_' + sl) || 0) : 0;
    if (v && rows[r][COL.thread - 1]) auditViews.push(rows[r][COL.brand - 1] + ' — ' + v + ' مرة');
    // تحليلات Claude اللي لسه ما وصلت للإيميل التاني: لازم تكون Shared قبل ما تنبعت
    const al = String(rows[r][COL.audit - 1] || '');
    const stt = String(rows[r][COL.status - 1] || '');
    if (/claude\.ai\//i.test(al) && (!stt || stt === 'SENT_1')) toShare.push(rows[r][COL.brand - 1] + ' — ' + al);
  }
  const list = function (a) { return a.length ? a.map(function (x) { return '• ' + x; }).join('\n') : '—'; };
  // الأرقام الحقيقية من الشيت (الإرسال بقى كل 15 دقيقة طول اليوم، مش في تشغيل الساعة 9 بس)
  const tz = Session.getScriptTimeZone();
  const dayKey = function (d) { return d ? Utilities.formatDate(new Date(d), tz, 'yyyy-MM-dd') : ''; };
  const todayK = dayKey(new Date()), yestK = dayKey(new Date(Date.now() - 24 * 3600 * 1000));
  const sentOn = function (k) {
    const fresh = [], fol = [];
    for (let r = 1; r < rows.length; r++) {
      const b = rows[r][COL.brand - 1], snd = String(rows[r][COL.sender - 1] || '').split('@')[0];
      if (dayKey(rows[r][COL.step1 - 1]) === k) fresh.push(b + ' (' + snd + ')');
      else if (dayKey(rows[r][COL.last - 1]) === k) fol.push(b + ' (' + snd + ')');
    }
    return { fresh: fresh, fol: fol };
  };
  const y = sentOn(yestK), t = sentOn(todayK);
  const body =
    'تقرير Brand Growth اليومي\n\n' +
    (toShare.length ? 'مهم: تحليلات لازم تعملها Share (افتح اللينك ← Share ← Anyone with the link) قبل YES:\n' + list(toShare) + '\n\n' : '') +
    (needVideo.length ? 'مهم: براندات بفيديو مخصص ناقصها لينك الفيديو في عمود video_link (الإيميل التاني مستني):\n' + list(needVideo) + '\n\n' : '') +
    'امبارح (' + yestK + '): اتبعت أول إيميل لـ ' + y.fresh.length + ' براند + ' + y.fol.length + ' متابعة\n' +
    (y.fresh.length ? list(y.fresh) + '\n' : '') + (y.fol.length ? 'متابعات:\n' + list(y.fol) + '\n' : '') +
    'النهارده لحد دلوقتي: ' + t.fresh.length + ' براند جديد + ' + t.fol.length + ' متابعة (الباقي بيتبعت لحد 6 المغرب)\n\n' +
    'براندات جديدة نزلت في الشيت: ' + (imported || 0) + '\n' +
    (CONFIG.AUTO_APPROVE ? '' : 'بانتظار موافقتك (اكتب YES في approved): ' + pending + '\n') + '\n' +
    '- طلبوا الفيديو (سجّل وحط الرابط في video_link):\n' + list(report.wantsVideo.concat(
      waiting.filter(function (b) { return report.wantsVideo.join('|').indexOf(b) === -1; }))) + '\n\n' +
    '- ردود ثانية (شوفها بنفسك):\n' + list(report.replied) + '\n\n' +
    '- انبعت لهم الفيديو:\n' + list(report.videoSent) + '\n\n' +
    '- ناقصهم إيميل (اكتبه في عمود email واكتب YES في approved، وهيتبعت خلال ساعة):\n' + list(needEmail) + '\n\n' +
    '- ابعت لهم رسالة دايركت (النص في عمود dm، وبعد ما تبعت اكتب YES في dm_sent):\n' + list(dmDue) + '\n\n' +
    '- فتحوا الإيميل آخر 24 ساعة:\n' + list(opened) + '\n\n' +
    '- فتحوا صفحة تحليل الموقع (إجمالي):\n' + list(auditViews) + '\n\n' +
    '- مو مهتمين: ' + report.notInterested.length + '   |   ارتد (Bounce): ' + report.bounced.length;
  const me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, 'تقرير Brand Growth — ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), body);
}

// ===================== الأتمتة: استيراد البراندات الجديدة =====================
// يقرأ ملفات batch-*.json من فولدر BG-Inbox على Drive ويضيفها للشيت (بدون تكرار)
function importInbox_() {
  const folder = getFolder_(CONFIG.INBOX_FOLDER);
  const done = getFolder_(CONFIG.INBOX_FOLDER + '/Imported', folder);
  const sheet = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME);
  const rows = sheet.getDataRange().getValues();
  const seen = {};
  for (let r = 1; r < rows.length; r++) {
    [rows[r][COL.email - 1], rows[r][COL.instagram - 1], rows[r][COL.website - 1]].forEach(function (v) {
      const k = normKey_(v); if (k) seen[k] = true;
    });
  }
  let added = 0;
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (!/^batch-.*\.json$/i.test(f.getName())) continue;
    let data;
    try { data = JSON.parse(f.getBlob().getDataAsString('UTF-8')); }
    catch (e) { f.setName('ERROR-' + f.getName()); continue; }
    (data.rows || data).forEach(function (x) {
      const keys = [x.email, x.instagram, x.website].map(normKey_).filter(String);
      if (!(x.email || x.instagram || x.website) || keys.some(function (k) { return seen[k]; })) return; // مكرر أو فاضي
      keys.forEach(function (k) { seen[k] = true; });
      const row = new Array(COL.replyAfter).fill('');
      row[COL.brand - 1] = x.brand || ''; row[COL.email - 1] = x.email || '';
      row[COL.subject - 1] = x.subject || '';
      row[COL.e1 - 1] = x.email_1 || ''; row[COL.e2 - 1] = x.email_2 || '';
      row[COL.e3 - 1] = x.email_3 || ''; row[COL.e4 - 1] = x.email_4 || '';
      row[COL.note - 1] = x.note || '';
      row[COL.video - 1] = x.video_link || '';
      row[COL.approved - 1] = CONFIG.AUTO_APPROVE ? 'YES' : '';
      row[COL.instagram - 1] = x.instagram || ''; row[COL.website - 1] = x.website || '';
      row[COL.dm - 1] = x.dm || ''; row[COL.style - 1] = x.subject_style || '';
      row[COL.country - 1] = x.country || ''; row[COL.ads - 1] = x.ads || '';
      const au = resolveAudit_(x.audit_link);
      row[COL.audit - 1] = au && slugFromLink_(x.audit_link) ? au + '&p=1' : (au || ''); // p=1 = معاينتك
      if (x.audit_link && !slugFromLink_(x.audit_link)) makePublic_(x.audit_link);
      sheet.appendRow(row);
      // أزرق فاتح = مستني موافقتك | برتقالي = ناقصه إيميل (اكتبه في عمود email ووافق عليه)
      if (!x.email) sheet.getRange(sheet.getLastRow(), 1, 1, COL.website).setBackground('#FCE8D5');
      else if (!CONFIG.AUTO_APPROVE) sheet.getRange(sheet.getLastRow(), 1, 1, COL.website).setBackground('#EAF1FB');
      added++;
    });
    f.moveTo(done);
  }
  return added;
}

// يكتب قايمة البراندات اللي تواصلنا معها في BG-Inbox/contacted.json عشان الدفعة الجاية ما تكررها
function exportContacted_() {
  const folder = getFolder_(CONFIG.INBOX_FOLDER);
  const rows = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME).getDataRange().getValues();
  const list = [];
  for (let r = 1; r < rows.length; r++) {
    if (!rows[r][COL.email - 1]) continue;
    list.push({ brand: rows[r][COL.brand - 1], email: rows[r][COL.email - 1],
                instagram: rows[r][COL.instagram - 1], website: rows[r][COL.website - 1] });
  }
  const content = JSON.stringify({ updated: new Date().toISOString(), brands: list });
  const it = folder.getFilesByName('contacted.json');
  if (it.hasNext()) it.next().setContent(content);
  else folder.createFile('contacted.json', content, 'application/json');
}

function getFolder_(path, parent) {
  const name = path.split('/').pop();
  const base = parent || DriveApp.getRootFolder();
  const it = base.getFoldersByName(name);
  return it.hasNext() ? it.next() : base.createFolder(name);
}

function normKey_(v) {
  let s = String(v || '').trim().toLowerCase();
  if (!s) return '';
  s = s.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (/^(instagram\.com|tiktok\.com|snapchat\.com)\//.test(s)) {
    s = s.replace(/^instagram\.com\//, '@');
    return s.split('/')[0];            // @handle بس، من غير /reels أو أي حاجة بعده
  }
  if (s.indexOf('@') === -1 && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/.test(s)) {
    return s.split('/')[0];            // موقع: الدومين بس (rinafashion.com/en = rinafashion.com)
  }
  return s;
}

// ===================== إيميلات الإرسال =====================
// يختار إيميل الإرسال اللي لسه عنده مكان اليوم (حسب التسخين)، وأقلهم استخدامًا
// يرجع null لو الكل وصل الحد، و'' لو مفيش SENDERS (يبعت من الجيميل نفسه)
function pickSender_(usedToday, usedRun) {
  const list = (CONFIG.SENDERS || []).map(function (x) { return x.email; });
  if (!list.length) list.push('');
  let best = null;
  list.forEach(function (e) {
    const used = usedToday[e] || 0;
    if (used >= warmCap_(e)) return;
    if (usedRun && (usedRun[String(e).toLowerCase()] || !senderReady_(e))) return;
    if (best === null || used < (usedToday[best] || 0)) best = e;
  });
  return best;
}

function warmCap_(email) {
  const s = (CONFIG.SENDERS || []).filter(function (x) { return x.email.toLowerCase() === String(email || '').toLowerCase(); })[0];
  const w = (s && s.warmup) || CONFIG.WARMUP;
  if (!w) return 999;
  const start = PropertiesService.getScriptProperties().getProperty('WARM_' + email);
  if (!start) return w.START;
  const days = Math.floor((Date.now() - Number(start)) / 86400000);
  return Math.min(w.MAX, w.START + Math.floor(days / w.EVERY_DAYS) * w.STEP);
}

function markWarmStart_(email) {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('WARM_' + email)) props.setProperty('WARM_' + email, String(Date.now()));
}

// يبني إعدادات الإرسال: من أنهي إيميل وبأنهي اسم
function senderOpts_(fromEmail, opts) {
  const s = (CONFIG.SENDERS || []).filter(function (x) {
    return x.email.toLowerCase() === String(fromEmail || '').toLowerCase(); })[0];
  opts.name = s ? s.name : CONFIG.SENDER_NAME;
  if (s) opts.from = s.email;
  return withInline_(opts);
}

// يتأكد إن كل إيميلات الإرسال مضافة في Gmail، وإلا يوقف قبل ما يبعت
function checkAliases_() {
  const aliases = GmailApp.getAliases().map(function (a) { return a.toLowerCase(); });
  const missing = (CONFIG.SENDERS || []).filter(function (s) {
    return aliases.indexOf(s.email.toLowerCase()) === -1; });
  if (missing.length) throw new Error('الإيميلات دي مش مضافة في Send mail as: ' +
    missing.map(function (s) { return s.email; }).join(', '));
}

// اختبار: يبعت رسالة قصيرة لإيميلك من كل إيميل إرسال، عشان تتأكد إنهم شغالين
function testSenders() {
  checkAliases_();
  const me = Session.getEffectiveUser().getEmail();
  (CONFIG.SENDERS || []).forEach(function (s) {
    GmailApp.sendEmail(me, '[TEST SENDER] ' + s.email,
      'لو الرسالة دي وصلتك من ' + s.email + ' يبقى الإيميل ده جاهز للإرسال.',
      { from: s.email, name: s.name });
  });
  Logger.log('تم الإرسال من: ' + (CONFIG.SENDERS || []).map(function (s) { return s.email; }).join(', '));
}

// ===================== التقرير الأسبوعي (نتعلم إيه اللي بيجيب ردود) =====================
// يشتغل كل أحد 10 الصبح: نسبة الردود حسب أسلوب العنوان والدولة وإيميل الإرسال والإعلانات ورقم الإيميل
// ويحفظ stats.json في BG-Inbox عشان Claude يعدّل الإيميلات على الأحسن
function weeklyReport() {
  const rows = load_().rows;
  const dims = { subject_style: COL.style, country: COL.country, sender: COL.sender, ads: COL.ads };
  const stats = { total: { sent: 0, replied: 0, positive: 0, opened: 0 }, by: {}, reply_after: {} };
  Object.keys(dims).forEach(function (d) { stats.by[d] = {}; });
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row[COL.step1 - 1]) continue;
    const st = String(row[COL.status - 1] || '');
    const replied = /^(REPLIED|WANTS_VIDEO|VIDEO_SENT|NOT_INTERESTED)/.test(st) ? 1 : 0;
    const positive = /^(REPLIED|WANTS_VIDEO|VIDEO_SENT)/.test(st) ? 1 : 0;
    const opened = Number(row[COL.opens - 1] || 0) > 0 ? 1 : 0;
    const add = function (o) { o.sent++; o.replied += replied; o.positive += positive; o.opened += opened; };
    add(stats.total);
    Object.keys(dims).forEach(function (d) {
      const k = String(row[dims[d] - 1] || '—').slice(0, 40);
      stats.by[d][k] = stats.by[d][k] || { sent: 0, replied: 0, positive: 0, opened: 0 };
      add(stats.by[d][k]);
    });
    if (replied && row[COL.replyAfter - 1]) {
      const k = 'email_' + row[COL.replyAfter - 1];
      stats.reply_after[k] = (stats.reply_after[k] || 0) + 1;
    }
  }
  const pct = function (a, b) { return b ? Math.round(a * 100 / b) + '%' : '—'; };
  const section = function (title, obj) {
    const keys = Object.keys(obj).sort(function (a, b) { return obj[b].replied / (obj[b].sent || 1) - obj[a].replied / (obj[a].sent || 1); });
    return title + ':\n' + (keys.length ? keys.map(function (k) {
      const o = obj[k];
      return '• ' + k + ' — ' + o.sent + ' براند | ردود ' + pct(o.replied, o.sent) + ' | إيجابي ' + pct(o.positive, o.sent);
    }).join('\n') : '—') + '\n\n';
  };
  const t = stats.total;
  const body = 'تقرير Brand Growth الأسبوعي (من البداية لحد النهارده)\n\n' +
    'إجمالي البراندات: ' + t.sent + ' | ردود: ' + t.replied + ' (' + pct(t.replied, t.sent) + ') | إيجابي: ' + t.positive + ' (' + pct(t.positive, t.sent) + ')\n\n' +
    section('حسب أسلوب العنوان', stats.by.subject_style) +
    section('حسب الدولة', stats.by.country) +
    section('حسب إيميل الإرسال', stats.by.sender) +
    section('حسب الإعلانات', stats.by.ads) +
    'ردوا بعد أنهي إيميل: ' + JSON.stringify(stats.reply_after) + '\n\n' +
    'ملحوظة: الأرقام بتبقى ليها معنى بعد ما يعدّي حوالي 50 براند على الأقل.';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'تقرير Brand Growth الأسبوعي', body);
  const folder = getFolder_(CONFIG.INBOX_FOLDER);
  const content = JSON.stringify({ updated: new Date().toISOString(), stats: stats });
  const it = folder.getFilesByName('stats.json');
  if (it.hasNext()) it.next().setContent(content); else folder.createFile('stats.json', content, 'application/json');
}

// ===================== إعداد لمرة وحدة =====================
function setup() {
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', SpreadsheetApp.getActive().getId());
  getFolder_(CONFIG.INBOX_FOLDER); exportContacted_();
  const sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME);
  sh.getRange(1, COL.approved, 1, HEADERS_FROM_APPROVED.length).setValues([HEADERS_FROM_APPROVED]);
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('runDaily').timeBased().everyDays(1).atHour(9).create();
  ScriptApp.newTrigger('runHourly').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('runSend').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('weeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(10).create();
  Logger.log('تم: runDaily كل يوم 9 الصبح + runHourly كل ساعة (الردود والفيديو وإرسال اللي وافقت عليه).');
}

// اختبار: يرسل الإيميل الأول والثاني للصف الثاني لإيميلك أنت بس
function testToMyself() {
  const { rows } = load_();
  const row = rows[1];
  const me = Session.getEffectiveUser().getEmail();
  [0, 1].forEach(function (i) {
    const body = prepareBody_(row[COL.e1 - 1 + i], row[COL.audit - 1], row[COL.video - 1]);
    GmailApp.sendEmail(me, '[TEST ' + (i + 1) + '] ' + row[COL.subject - 1], toPlain_(body),
      withInline_({ htmlBody: toHtml_(body, null, i + 1, row[COL.brand - 1]), name: CONFIG.SENDER_NAME }));
  });
  Logger.log('انبعت اختبار لـ ' + me);
}

// اختبار الفيديو المخصص: يدور على آخر براند إيميله التاني فيه فيديو مخصص، ويبعتلك الإيميل التاني على إيميلك أنت بس
// (عشان تشوف شكل "البراند - Watch Video" والصورة قبل ما تكتب YES)
function testVideoEmail() {
  const { rows } = load_();
  const me = Session.getEffectiveUser().getEmail();
  for (let r = rows.length - 1; r >= 1; r--) {
    const row = rows[r];
    const e2 = String(row[COL.e2 - 1] || '');
    const hasPlaceholder = e2.indexOf('{{VIDEO_LINK}}') !== -1;
    const customLink = /https?:\/\/[^\s]*(loom\.com\/(share|embed)\/|youtu\.be\/|youtube\.com\/)/i.test(e2) &&
      e2.indexOf(CONFIG.RESULTS_VIDEO) === -1;
    if (!(hasPlaceholder && row[COL.video - 1]) && !customLink) continue;
    const body = prepareBody_(e2, row[COL.audit - 1], row[COL.video - 1]);
    GmailApp.sendEmail(me, '[TEST فيديو] ' + row[COL.subject - 1], toPlain_(body),
      withInline_({ htmlBody: toHtml_(body, null, 2, row[COL.brand - 1]), name: CONFIG.SENDER_NAME }));
    Logger.log('انبعت اختبار ' + row[COL.brand - 1] + ' (صف ' + (r + 1) + ') لـ ' + me);
    return;
  }
  Logger.log('مفيش براند إيميله التاني فيه فيديو مخصص');
}

// ===================== صفحات تحليل المواقع =====================
// Claude يرفع ملف مثل aronah-k7p2.html في فولدر BG-Audits على الدرايف،
// والـWeb App يعرضه على: رابط الـWeb App + ?a=aronah-k7p2
// (أو على دومينك لو حطيت AUDIT_BASE)

// يطلع الـslug من أي شكل: audit:slug أو audit.brandgrowthagency1.com/slug/ أو ?a=slug
function slugFromLink_(link) {
  const s = String(link || '').trim();
  let m = s.match(/^audit:([a-z0-9-]+)$/i) ||
          s.match(/^https?:\/\/audit\.brandgrowthagency1\.com\/([a-z0-9-]+)/i) ||
          s.match(/[?&]a=([a-z0-9-]+)/i);
  return m ? m[1].toLowerCase() : '';
}

function auditUrl_(slug) {
  const base = CONFIG.AUDIT_BASE || (CONFIG.TRACKING_URL ? CONFIG.TRACKING_URL + '?a=' : '');
  return base ? base + slug : '';
}

function auditFile_(slug) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return null;
  const it = getFolder_(CONFIG.AUDITS_FOLDER).getFilesByName(slug + '.html');
  return it.hasNext() ? it.next() : null;
}

// يرجع الرابط الجاهز للإيميل، أو فاضي لو الصفحة مو موجودة
function resolveAudit_(link) {
  const s = String(link || '').trim();
  if (!s) return '';
  const slug = slugFromLink_(s);
  if (!slug) return s; // لينك عادي (Google Doc مثلًا)
  return auditFile_(slug) ? auditUrl_(slug) : '';
}

function serveAudit_(slug, raw, preview) {
  slug = slug.toLowerCase();
  const f = auditFile_(slug);
  if (!f) return HtmlService.createHtmlOutput('<p style="font-family:Arial;text-align:center;margin-top:80px">الصفحة غير موجودة</p>');
  const html = f.getBlob().getDataAsString('UTF-8');
  if (!preview) try { // عدد مرات فتح التحليل (يظهر في التقرير اليومي). رابط الشيت فيه p=1 فمراجعتك ما تنحسب
    const props = PropertiesService.getScriptProperties();
    props.setProperty('view_' + slug, String(Number(props.getProperty('view_' + slug) || 0) + 1));
  } catch (e) {}
  if (raw) return ContentService.createTextOutput(html);
  const t = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || 'Brand Growth';
  return HtmlService.createHtmlOutput(html).setTitle(t)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// شغّلها بعد النشر: تطلع لك رابط تحليل ARONAH عشان تفتحه
function testAudit() {
  const f = auditFile_('aronah-k7p2');
  Logger.log(f ? 'الصفحة موجودة: ' + auditUrl_('aronah-k7p2') : 'ما لقيت aronah-k7p2.html في فولدر BG-Audits');
  if (!CONFIG.TRACKING_URL && !CONFIG.AUDIT_BASE) Logger.log('حط رابط الـWeb App في TRACKING_URL');
}

// ===================== شيت BG-Requests =====================
// يكتب في عمود status جنب كل لينك:
//   "تم — <البراند> (صف N)"  لو البراند نزل في شيت Leads
//   "مكرر (صف N)"            لو نفس اللينك مكتوب قبل كده في نفس الشيت
//   "ملقيتش إيميل — …"       لو Claude ملقاش إيميل (needs-email-*.json)
//   "متروك — <السبب>"         لو Claude ما قدرش يحلله (skipped-*.json)
// التجميع بالليل يتخطى أي صف عمود status فيه كلام.
function markRequests_() {
  if (!CONFIG.REQUESTS_SHEET_ID) return;
  let sh;
  try { sh = SpreadsheetApp.openById(CONFIG.REQUESTS_SHEET_ID).getSheets()[0]; } catch (e) { return; }
  if (String(sh.getRange(1, 4).getValue()).trim() !== 'status') sh.getRange(1, 4).setValue('status');
  const last = sh.getLastRow();
  if (last < 2) return;
  const vals = sh.getRange(2, 1, last - 1, 4).getValues();
  const leads = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME).getDataRange().getValues();
  const inLeads = {};
  for (let r = 1; r < leads.length; r++) {
    [leads[r][COL.email - 1], leads[r][COL.instagram - 1], leads[r][COL.website - 1]].forEach(function (v) {
      const k = normKey_(v); if (k && !inLeads[k]) inLeads[k] = leads[r][COL.brand - 1] + ' (صف ' + (r + 1) + ')';
    });
  }
  // البراندات اللي Claude ملقاش لها إيميل (ملفات needs-email-*.json في BG-Inbox)
  const noEmail = {};
  try {
    const it = getFolder_(CONFIG.INBOX_FOLDER).getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (!/^needs-email.*\.json$/i.test(f.getName())) continue;
      const d = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
      (d.links || []).forEach(function (l) { const k = normKey_(l); if (k) noEmail[k] = true; });
    }
  } catch (e) { Logger.log(e); }
  // البراندات اللي Claude سابها لسبب (ملفات skipped-*.json في BG-Inbox):
  // {"items":[{"link":"...","reason":"..."}]} → نكتب "متروك — السبب"
  const skipped = {};
  try {
    const it2 = getFolder_(CONFIG.INBOX_FOLDER).getFiles();
    while (it2.hasNext()) {
      const f = it2.next();
      if (!/^skipped.*\.json$/i.test(f.getName())) continue;
      const d = JSON.parse(f.getBlob().getDataAsString('UTF-8'));
      (d.items || []).forEach(function (x) {
        const k = normKey_(reqLink_(x.link));
        if (k) skipped[k] = { reason: String(x.reason || 'بدون سبب').trim(), file: f.getName() };
      });
    }
  } catch (e) { Logger.log(e); }
  const props = PropertiesService.getScriptProperties();
  const NO_EMAIL = 'ملقيتش إيميل — اكتبه في عمود email';
  const seen = {};
  vals.forEach(function (v, i) {
    const link = reqLink_(v[0]);
    if (!/^https?:\/\/|^@|\./.test(link)) return; // صف فاضي أو مثال
    const keys = [normKey_(link), normKey_(v[1])].filter(String);
    const cur = String(v[3] || '').trim();
    const hasEmail = /@[^@\s]+\.[^@\s]+/.test(String(v[1] || ''));
    let status = '';
    const dupOf = keys.map(function (k) { return seen[k]; }).filter(Boolean)[0];
    if (dupOf) status = 'مكرر (صف ' + dupOf + ')';
    else {
      keys.forEach(function (k) { seen[k] = i + 2; });
      const hit = keys.map(function (k) { return inLeads[k]; }).filter(Boolean)[0];
      if (hit) status = 'تم — ' + hit;
      else if (cur.indexOf('ملقيتش إيميل') === 0 && hasEmail) {
        // انت كتبت الإيميل: نفضي الخانة علشان Claude يكمل البراند في الليلة الجاية
        sh.getRange(i + 2, 4).setValue(''); return;
      }
      else if (!cur && !hasEmail && noEmail[normKey_(link)]) status = NO_EMAIL;
      else if (!cur && skipped[normKey_(link)]) {
        // نكتبها مرة واحدة بس لكل ملف: لو انت مسحت الخانة علشان يتعاد، ما نرجعش نكتبها
        const s = skipped[normKey_(link)];
        const pk = 'SKIP_' + md5_(s.file + '|' + normKey_(link));
        if (!props.getProperty(pk)) { status = 'متروك — ' + s.reason; props.setProperty(pk, '1'); }
      }
    }
    if (status && status !== cur) sh.getRange(i + 2, 4).setValue(status);
  });
}

// لو اللينك مكتوب كنص (مثلاً "THE STITCH (@the.stitch.ab) • Instagram") ناخد الـ@handle منه
function reqLink_(v) {
  const s = String(v || '').trim();
  if (/^https?:\/\/|^@/.test(s) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return s;
  const m = s.match(/@([A-Za-z0-9._]{2,30})/);
  return m ? '@' + m[1] : s;
}

// هل دومين الإيميل يستقبل بريد؟ (سجل MX من dns.google). جيميل وهوتميل وغيرهم على طول آه.
// لو الفحص نفسه فشل (نت أو حد) نعتبره آه، علشان ما نوقفش الإرسال على الفاضي.
function hasMailServer_(email) {
  const dom = String(email).split('@').pop().trim().toLowerCase();
  if (/^(gmail|googlemail|hotmail|outlook|live|msn|icloud|me|yahoo)\./.test(dom)) return true;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('mx_' + dom);
  if (hit) return hit === '1';
  try {
    const res = UrlFetchApp.fetch('https://dns.google/resolve?name=' + encodeURIComponent(dom) + '&type=MX',
      { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return true;
    const j = JSON.parse(res.getContentText());
    const ok = j.Status === 0 && (j.Answer || []).some(function (a) {
      return a.type === 15 && !/^0\s+\.$/.test(String(a.data).trim()); // "0 ." = الدومين رافض البريد
    });
    cache.put('mx_' + dom, ok ? '1' : '0', 21600);
    return ok;
  } catch (e) { return true; }
}

// شغّلها مرة واحدة من فوق (Run) علشان توافق على صلاحية الاتصال الخارجي اللي محتاجها فحص الـMX
function testMailCheck() {
  ['info@atara.sa', 'info@lumea.com', 'test@gmail.com', 'info@brandgrowthagency1.com'].forEach(function (e) {
    CacheService.getScriptCache().remove('mx_' + e.split('@')[1]);
    Logger.log(e + ' → ' + (hasMailServer_(e) ? 'عنده بريد' : 'مالوش بريد'));
  });
}

function md5_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

// فحص سريع: ليه الإرسال واقف؟ شغّلها من فوق (Run) وشوف سجل التنفيذ
function checkSending() {
  const now = new Date();
  Logger.log('اليوم (0=الأحد … 5=الجمعة، 6=السبت): ' + riyadhDay_(now) + ' | الساعة بالسعودية: ' + riyadhHour_(now));
  Logger.log('الباقي من حد جوجل للإيميلات النهارده: ' + MailApp.getRemainingDailyQuota());
  try { checkAliases_(); Logger.log('إيميلات الإرسال مضافة في Send mail as: تمام'); }
  catch (e) { Logger.log('مشكلة: ' + e.message); }
  const rows = load_().rows;
  const tz = Session.getScriptTimeZone();
  const dayKey = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  let waiting = 0;
  const usedToday = {};
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[COL.thread - 1] && !r[COL.status - 1] && r[COL.email - 1] &&
        String(r[COL.approved - 1] || '').trim().toUpperCase() === 'YES') waiting++;
    const d = r[COL.step1 - 1];
    if (d && r[COL.thread - 1] && Utilities.formatDate(new Date(d), tz, 'yyyy-MM-dd') === dayKey) {
      const s = String(r[COL.sender - 1] || '').toLowerCase();
      usedToday[s] = (usedToday[s] || 0) + 1;
    }
  }
  Logger.log('براندات عليها YES ومستنية أول إيميل: ' + waiting);
  (CONFIG.SENDERS || []).forEach(function (s) {
    Logger.log(s.email + ' → حد التسخين: ' + warmCap_(s.email) + ' | اتبعت جديد النهارده: ' +
      (usedToday[s.email.toLowerCase()] || 0) + ' | جاهز يبعت دلوقتي: ' + (senderReady_(s.email) ? 'آه' : 'لأ (بعت من أقل من 15 دقيقة)'));
  });
  Logger.log('المنطقة الزمنية للمشروع: ' + tz);
}

// شغّلها مرة واحدة: تخلي المنطقة الزمنية للشيت نفسه Asia/Riyadh من غير ما تزحزح أي تاريخ متسجل
function fixSheetTimezone() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  const before = ss.getSpreadsheetTimeZone();
  if (before === 'Asia/Riyadh') { Logger.log('الشيت أصلًا على Asia/Riyadh — مفيش حاجة تتعمل'); return; }
  const n = sh.getLastRow() - 1;
  if (n < 1) { ss.setSpreadsheetTimeZone('Asia/Riyadh'); return; }
  const cols = [COL.step1, COL.last, COL.firstOpen, COL.lastOpen];
  const saved = cols.map(function (c) { return sh.getRange(2, c, n, 1).getValues(); }); // اللحظة الحقيقية لكل تاريخ
  ss.setSpreadsheetTimeZone('Asia/Riyadh');
  SpreadsheetApp.flush();
  cols.forEach(function (c, i) { sh.getRange(2, c, n, 1).setValues(saved[i]); });       // نكتبها تاني بالتوقيت الجديد
  Logger.log('تم: المنطقة الزمنية للشيت اتغيرت من ' + before + ' لـ Asia/Riyadh، والتواريخ اتظبطت.');
}

// ===================== رسالة قصة النجاح (Case Study) =====================
// الترتيب: قائمة PRIORITY ← اللي فتحوا الإيميل قبل كده (الأحدث فتحًا الأول) ← اللي عمرهم ما فتحوا
// ما تتبعتش لـ: BOUNCED / NOT_INTERESTED / ERROR / اللي ملوش إيميل أو محادثة / اللي لسه في نص السلسلة (SENT_1..3)
//               / أي صف فيه خانة متلونة بالأحمر / اللي اتبعتله قبل كده (عمود case_study فيه تاريخ)

// يرجّع قايمة الصفوف المؤهلة بالترتيب (أرقام صفوف rows، 0 = العناوين)
function caseStudyQueue_(sheet, rows) {
  const cs = CONFIG.CASE_STUDY;
  const n = rows.length - 1;
  if (n < 1) return [];
  const bgs = sheet.getRange(2, 1, n, COL.note).getBackgrounds();
  const prio = (cs.PRIORITY || []).map(function (e) { return String(e).trim().toLowerCase(); });
  const first = [], opened = [], never = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const email = String(row[COL.email - 1] || '').trim().toLowerCase();
    if (!email || !row[COL.thread - 1]) continue;
    if (row[COL.caseStudy - 1]) continue;                                   // اتبعتله قبل كده
    const st = String(row[COL.status - 1] || '');
    if (!st || /^(BOUNCED|NOT_INTERESTED|ERROR|SENT_[123])/.test(st)) continue;
    if (bgs[r - 1].some(isRedColor_)) continue;                              // معلّم بالأحمر
    const p = prio.indexOf(email);
    if (p !== -1) first.push({ r: r, k: p });
    else if (Number(row[COL.opens - 1] || 0) > 0) {
      const lo = row[COL.lastOpen - 1] ? new Date(row[COL.lastOpen - 1]).getTime() : 0;
      opened.push({ r: r, k: -(lo || 0) });
    } else never.push({ r: r, k: r });
  }
  const by = function (a, b) { return a.k - b.k; };
  return first.sort(by).concat(opened.sort(by), never.sort(by)).map(function (x) { return x.r; });
}

// أي درجة أحمر من قايمة ألوان الشيت (من غير لون الـ BOUNCED البرتقالي الفاتح)
function isRedColor_(hex) {
  const h = String(hex || '').toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(h) || h === '#ffffff' || h === '#f8cbad') return false;
  const palette = ['#ff0000', '#980000', '#cc0000', '#990000', '#660000', '#e06666', '#ea9999', '#f4cccc',
                   '#e6b8af', '#dd7e6b', '#cc4125', '#a61c00', '#85200c', '#5b0f00'];
  if (palette.indexOf(h) !== -1) return true;
  const R = parseInt(h.substr(1, 2), 16), G = parseInt(h.substr(3, 2), 16), B = parseInt(h.substr(5, 2), 16);
  return R >= 150 && R - Math.max(G, B) >= 80;
}

function caseStudyCountToday_(now) {
  const day = Utilities.formatDate(now, 'Asia/Riyadh', 'yyyy-MM-dd');
  const v = String(PropertiesService.getScriptProperties().getProperty('CASE_DAY') || '').split('|');
  return v[0] === day ? Number(v[1] || 0) : 0;
}
function caseStudyBump_(now) {
  const day = Utilities.formatDate(now, 'Asia/Riyadh', 'yyyy-MM-dd');
  PropertiesService.getScriptProperties().setProperty('CASE_DAY', day + '|' + (caseStudyCountToday_(now) + 1));
}

function caseStudyBody_(brand) {
  const cs = CONFIG.CASE_STUDY;
  return String(cs.BODY).replace(/\{brand\}/g, String(brand || '').trim())
    .replace(/\{video\}/g, cs.VIDEO).replace(/\{calendly\}/g, CONFIG.CALENDLY);
}

// بيتنده من runSend بعد sendSequence_: كل إيميل إرسال فاضي (ما بعتش من أقل من 15 دقيقة) يبعت رسالة واحدة
function sendCaseStudies_(ctx, now) {
  const cs = CONFIG.CASE_STUDY;
  if (!cs || !cs.ENABLED) return 0;
  const { sheet, rows } = ctx;
  if (String(sheet.getRange(1, COL.caseStudy).getValue()).trim() !== 'case_study') sheet.getRange(1, COL.caseStudy).setValue('case_study');
  let left = Math.min(cs.PER_DAY - caseStudyCountToday_(now), MailApp.getRemainingDailyQuota() - 5);
  if (left <= 0) return 0;
  const used = {};
  let sent = 0;
  const queue = caseStudyQueue_(sheet, rows);
  for (let i = 0; i < queue.length && left > 0; i++) {
    const r = queue[i], row = rows[r];
    const snd = String(row[COL.sender - 1] || '');
    const key = snd.toLowerCase();
    if (used[key] || !senderReady_(snd)) continue;         // الإيميل ده بعت من شوية → نشوف براند على الإيميل التاني
    try {
      const thread = GmailApp.getThreadById(row[COL.thread - 1]);
      const email = String(row[COL.email - 1]).trim();
      // البراند اللي لسه ماردّش في الشيت (DONE): نتأكد إنه ما ردّش من آخر فحص، وإلا نسيبه لفحص الردود
      if (!/^(REPLIED|WANTS_VIDEO|VIDEO_SENT)/.test(String(row[COL.status - 1] || '')) && findReply_(thread, email.toLowerCase())) {
        Logger.log('caseStudy skipped (reply found): ' + row[COL.brand - 1]); continue;
      }
      const body = caseStudyBody_(row[COL.brand - 1]);
      const leadId = ensureLeadId_(sheet, r, row);
      const draft = thread.getMessages()[0].createDraftReplyAll('');
      draft.update(email, 'Re: ' + row[COL.subject - 1], toPlain_(body),
        senderOpts_(snd, { htmlBody: toHtml_(body, leadId, 'cs', row[COL.brand - 1]) }));
      draft.send();
      used[key] = true; markSenderSent_(snd);
      set_(sheet, r, COL.caseStudy, now);
      set_(sheet, r, COL.last, now);
      sheet.getRange(r + 1, COL.brand).setBackground(cs.DONE_COLOR);
      caseStudyBump_(now);
      left--; sent++;
      Utilities.sleep(CONFIG.PAUSE_MS);
    } catch (e) {
      set_(sheet, r, COL.caseStudy, 'ERROR: ' + e.message);   // ما نعيدش المحاولة لنفس الصف كل 15 دقيقة
    }
  }
  return sent;
}

// فحص: كام براند هيتبعتله، وأول 10 في الدور (من غير ما يبعت حاجة)
function checkCaseStudy() {
  const ctx = load_();
  const q = caseStudyQueue_(ctx.sheet, ctx.rows);
  const prio = (CONFIG.CASE_STUDY.PRIORITY || []).map(function (e) { return e.toLowerCase(); });
  let p = 0, o = 0;
  q.forEach(function (r) {
    const row = ctx.rows[r];
    if (prio.indexOf(String(row[COL.email - 1]).trim().toLowerCase()) !== -1) p++;
    else if (Number(row[COL.opens - 1] || 0) > 0) o++;
  });
  Logger.log('في الدور: ' + q.length + ' براند (القايمة: ' + p + ' | فتحوا قبل كده: ' + o + ' | ما فتحوش: ' + (q.length - p - o) + ')');
  Logger.log('اتبعت النهارده: ' + caseStudyCountToday_(new Date()) + ' من ' + CONFIG.CASE_STUDY.PER_DAY);
  q.slice(0, 10).forEach(function (r, i) {
    const row = ctx.rows[r];
    Logger.log((i + 1) + '. ' + row[COL.brand - 1] + ' (صف ' + (r + 1) + ') — ' + row[COL.email - 1] +
      ' — من ' + row[COL.sender - 1] + ' — فتح: ' + (row[COL.opens - 1] || 0));
  });
}

// اختبار: يبعتلك رسالة قصة النجاح على إيميلك أنت بس (عشان تشوف الشكل والفيديو)
function testCaseStudy() {
  const body = caseStudyBody_('THE MATCH');
  const me = Session.getEffectiveUser().getEmail();
  GmailApp.sendEmail(me, '[TEST قصة النجاح] سويناها لبراند عبايات: مليون ريال في أقل من 5 أشهر', toPlain_(body),
    withInline_({ htmlBody: toHtml_(body, null, 'cs', 'THE MATCH'), name: CONFIG.SENDER_NAME }));
  Logger.log('انبعت اختبار لـ ' + me);
}

// اختبار فيديو النتائج: يبعتلك إيميل فيه فيديو النتائج الجديد بالصورة (على إيميلك أنت بس)
function testResultsVideo() {
  const me = Session.getEffectiveUser().getEmail();
  const body = prepareBody_('السلام عليكم فريق اختبار،\n\nوهذا فيديو أقل من 4 دقايق أوريكم فيه نتائج حققناها وطريقة شغلنا:\n' +
    (CONFIG.RESULTS_VIDEO_OLD || [])[0] + '\n\nتحياتي،\nعمرو | Brand Growth', '', '');
  GmailApp.sendEmail(me, '[TEST فيديو النتائج]', toPlain_(body),
    withInline_({ htmlBody: toHtml_(body, null, 2, 'اختبار'), name: CONFIG.SENDER_NAME }));
  Logger.log('انبعت اختبار فيديو النتائج لـ ' + me);
}
