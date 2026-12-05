# المهام المجدولة (Scheduled tasks) — النص الكامل

## تحديث غرفة عمليات Brand Growth

- ID: `trig_01AyaNRZL6AErFiYvwDcnQk1`
- الميعاد: `CRON_TZ=Asia/Riyadh 17 23 * * *`
- شغالة: True

### التعليمات (prompt)

```text
You refresh the data file of Amr Sakoury's team page "Brand Growth HQ" (https://claude.ai/artifact/Q9JPbnjXrrY4mDWzVvyQWJ). Do only the steps below. Send no emails, change nothing else (never touch the tasks, deals, notes or activity collections), and do not ask questions.

1. Download the Google Sheet "Claude System" (Drive file id 1uBWa33FaGBrkPFYfk-d2awWxnK56zqCtjAhSo5EGzA8) as CSV with the Google Drive connector's download_file_content (exportMimeType text/csv). The result is saved to a local file (a CSV, or JSON whose "content" field holds the CSV, possibly base64). Extract it to a plain UTF-8 CSV file, e.g. sheet.csv, in your scratchpad.

2. Write this exact Python script to build_leads.py and run: python3 -I build_leads.py sheet.csv leads.json

```python
# Usage: python3 -I build_leads.py <sheet.csv> <out.json>
import csv, json, re, sys
src, out = sys.argv[1], sys.argv[2]
rows = [r + [''] * 31 for r in csv.reader(open(src, encoding='utf-8'))]
def d(s):
    m = re.match(r'(\d{4})[/-](\d{1,2})[/-](\d{1,2})', s or '')
    return f"{m[1]}-{int(m[2]):02d}-{int(m[3]):02d}" if m else ''
def stage(st, thread, email):
    s = st.split(':')[0].strip()
    if s.startswith('ERROR'): return 'خطأ في الإيميل'
    if s == 'BOUNCED': return 'ارتد'
    if s in ('REPLIED', 'WANTS_VIDEO', 'VIDEO_SENT', 'NOT_INTERESTED'): return 'رد'
    if s == 'DONE': return 'خلص السلسلة'
    if s.startswith('SENT_'): return 'في السلسلة'
    if not email: return 'ناقصه إيميل'
    return 'مستني الإرسال'
data = []
for i, r in enumerate(rows[1:], start=2):
    if not r[0].strip() and not r[1].strip(): continue
    st = r[9].strip()
    note = r[18]
    data.append({
        'row': i, 'brand': r[0].strip(), 'email': r[1].strip(),
        'status': st.split(':')[0].strip() or '', 'stage': stage(st, r[11], r[1].strip()),
        'error': st[6:].strip() if st.startswith('ERROR') else '',
        'sender': r[22].split('@')[0].strip(),
        'first_email': d(r[10]), 'last_sent': d(r[12]),
        'opens': int(r[13]) if r[13].strip().isdigit() else 0,
        'last_open': d(r[15]), 'reply': re.sub(r'\s+', ' ', r[16])[:220],
        'reply_after': r[28].strip(), 'country': r[26].strip(),
        'instagram': r[20].strip(), 'website': r[21].strip(),
        'approved': 'YES' if r[19].strip().upper() == 'YES' else '',
        'dm': r[23].strip()[:900], 'dm_ready': 'YES' if r[23].strip() else '', 'dm_sent': 'YES' if r[24].strip().upper() == 'YES' else '',
        'video_link': 'YES' if r[8].strip() else '',
        'case_study': d(r[29]),
        'custom_video': 'YES' if 'CUSTOM_VIDEO' in note else '',
        'check_email': 'YES' if 'CHECK EMAIL' in note else '',
    })
json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(data), 'rows')
```

Sanity check: it must print more than 500 rows (the sheet had 578 rows on 2026-11-29 and only grows). If it prints fewer, or the download failed, stop and change nothing.

3. Upload leads.json to the page's asset store with the Artifact tool: action publish, url https://claude.ai/artifact/Q9JPbnjXrrY4mDWzVvyQWJ, file_path leads.json, asset true. Note the new "/_blob/<id>" url it returns.

4. With the ArtifactData tool (load it with ToolSearch if needed), read config/data (action get, collection "config", doc_id "data") on that url, note its url field (the old blob) and its version, then set it (action set, if_version = that version) to exactly {"url": "<new /_blob/... url>", "updated": "<current UTC time, ISO 8601>", "rows": <row count>}.

5. Delete the old blob only if it differs from the new one: Artifact tool, action delete, url https://claude.ai/artifact/Q9JPbnjXrrY4mDWzVvyQWJ, path = the 32-character id after "/_blob/" in the old url.

Finish with a one-line summary: number of rows and the time of the refresh.
```

## Brand Growth — فحص السيستم اليومي

- ID: `trig_01MWgRPZgY6urPzDNXo69TU1`
- الميعاد: `CRON_TZ=Asia/Riyadh 43 10 * * *`
- شغالة: True

### التعليمات (prompt)

```text
You are the daily HEALTH CHECK for Amr Sakoury's Brand Growth cold-email system. Amr asked for this: check the whole system end to end every day, FIX what you are allowed to fix yourself, and tell him exactly what you fixed and what he must do. He is not watching live: never ask questions. Write to him in simple Egyptian Arabic. Today = current date in Asia/Riyadh. Be brief and efficient — his usage allowance is limited. You only CHECK and REPORT: never analyze brands or write batch files yourself.

HOW THE SYSTEM WORKS (for your reference):
- Scheduled task "Brand Growth — دفعة البراندات اليومية" runs 21:47 Riyadh Sat–Thu on Amr's computer: analyzes 8 brands per night (Amr's BG-Requests first — every requested brand is analyzed whatever its category; then discovery), uploads `batch-<date>-partN.json`, `needs-email-<date>.json` and `skipped-<date>.json` to Drive folder BG-Inbox (id 1M0sk3_pO5uw36qHKJjFg59JKqmP0H8Ix). Only parts created at or after 18:00 Riyadh count toward that night's 8 (earlier same-date parts are extra daytime runs). Audits only for brands that replied (`reply-audits-<date>.json`).
- Scheduled task "Brand Growth — تكملة الدفعة لو الحد خلص" runs 03:17 Riyadh Sun–Fri and finishes yesterday's evening batch if it was cut short.
- Amr's Google Apps Script (bound to sheet "Claude System", Drive id 1uBWa33FaGBrkPFYfk-d2awWxnK56zqCtjAhSo5EGzA8, tab Leads) imports batch files every 15 min into Leads and moves them to BG-Inbox/Imported (id 1W08YbzZrOg8NaXV0f1FjMajsyjWgb-Ux); marks BG-Requests (sheet id 1qfPt8OPIMP37s-KT9PWiVD8KAESI9ceKi2BHoKPsMno, cols A link | B email | C note | D status) with "تم — …", "مكرر …", "ملقيتش إيميل …" or "متروك — <reason>"; sends only rows with approved=YES, Sun–Thu, 08:00–18:00 Riyadh, one email per sender every 15 minutes, NEW brands first (warm-up cap ~8–10 new per sender per day) then follow-ups at day 3, 7, 12 after step1_date; open tracking via a pixel in emails 2–4; daily digest email ~9:00.

CHECKS (Google Drive connector: download sheets as text/csv; search BG-Inbox / Imported; list_triggers with Claude_Code_Remote):
1. Scheduled tasks: both batch tasks enabled. If one is disabled with suspension_reason device_absent, RE-ENABLE it (update_trigger enabled=true) — Amr pre-approved this — and tell him the computer was off at run time. If the last run FAILED, report the reason (e.g. usage limit).
2. Last batch: for the most recent batch evening (yesterday, unless yesterday was Friday), count rows in its part files created at or after 18:00 Riyadh that evening vs 8. If short and it is before 20:00 Riyadh, FIRE the resume task (fire_trigger on "Brand Growth — تكملة الدفعة لو الحد خلص") — pre-approved; if it fails because the computer is offline, say so.
3. Import: any batch-*.json still in BG-Inbox (not Imported) whose modifiedTime is >1 hour old → Apps Script import not running; report.
4. Sending (Sun–Thu after 10:00): approved=YES rows with a valid email, no thread_id and empty status imported before yesterday 18:00 should start going out (allow for the warm-up cap). Overdue follow-ups (SENT_1 ≥5 days since step1_date, SENT_2 ≥9, SENT_3 ≥14 on send days) → report. last_sent dated Friday or Saturday after 2026-10-27 → time-zone problem. Any ERROR status → list with the message.
5. Replies: list new REPLIED / WANTS_VIDEO rows (WANTS_VIDEO = Amr must record/send the video, then mark VIDEO_SENT). Bounces from the last 3 days → list; if total BOUNCED > 8% of sent, warn.
6. Tracking: among rows with last_sent 2–7 days old and status SENT_2/SENT_3/DONE, if ≥10 rows and ALL have opens = 0 → tracking probably broken.
7. BG-Requests: empty-status rows whose link matches a Leads row (normalize: lowercase, no https/www, no query, instagram.com/x = @x, website = domain only) → marking bug; count empty-status rows (queue still waiting), "ملقيتش إيميل" rows and "متروك" rows.

WHAT YOU MAY FIX YOURSELF: only re-enabling the two batch tasks and firing the resume task as above. Never send emails, never edit sheets, never delete anything, never change task prompts, never run a batch yourself. Everything else → one simple step for Amr. If an Apps Script code change is needed, say exactly what is wrong and tell Amr to send this report to Claude in their main chat.

REPORT (SendUserMessage, short, Egyptian Arabic): first line "✅ كله تمام" or "⚠️ لقيت X مشاكل"; "اللي عدلته بنفسي:"; "محتاج منك:" numbered steps; "أرقام النهارده:" yesterday's batch X/8, sent yesterday (new + follow-ups), approved not yet sent, requests waiting in BG-Requests, replies / videos to send, bounces. Under ~15 lines.
```

## Brand Growth — تكملة الدفعة لو الحد خلص

- ID: `trig_01PKRcQ5NnUqwZ8gobCdY4sy`
- الميعاد: `CRON_TZ=Asia/Riyadh 17 3 * * 0-5`
- شغالة: True

### التعليمات (prompt)

```text
You are the RESUME run for Brand Growth's nightly prospecting batch (Amr Sakoury). Amr is asleep: never ask questions. Reply in Egyptian Arabic.

1) BATCH DATE = YESTERDAY's date in Asia/Riyadh (YYYY-MM-DD), i.e. the evening the main run started.
2) Target size: 8 brands (every night).
3) With the Google Drive connector, list every file named `batch-<BATCH DATE>-part*.json` (and `batch-<BATCH DATE>.json` if present) in the folder BG-Inbox (id 1M0sk3_pO5uw36qHKJjFg59JKqmP0H8Ix) and its subfolder Imported (id 1W08YbzZrOg8NaXV0f1FjMajsyjWgb-Ux). Count ONLY the rows in files created at or after 18:00 Riyadh time on BATCH DATE (= the evening batch). Files created earlier that day are extra daytime runs and don't count.
4) If that count >= 8: stop immediately and do nothing else (no message).
5) Otherwise, the main run was cut off (usually by the usage limit or the computer being off). Get the full instructions of the main task by calling list_triggers (Claude_Code_Remote) and reading the prompt of the scheduled task named "Brand Growth — دفعة البراندات اليومية". Follow those instructions EXACTLY (usage budget, no audit pages for new brands, same dedupe, BG-Requests first with the email check, every requested brand analyzed, needs-email and skipped files, same part file format), with these differences: use the BATCH DATE above, finish ONLY the remaining (8 − count) brands, never redo a brand already in any of that day's parts, number new parts after the highest existing part number, and skip STEP 0 if a `reply-audits-<BATCH DATE>.json` already exists. Save as you go: after every 2 finished brands upload the next part to BG-Inbox (create_file, parentId above, contentMimeType application/json, disableConversionToGoogleType true) and confirm by searching for the title.
6) Report to Amr with SendUserMessage (short): "كمّلت الدفعة: X/8", a compact table of the brands added in this run, and "اكتب YES في عمود approved قدام اللي عاوزهم يتبعتوا".
```

## Brand Growth — دفعة البراندات اليومية

- ID: `trig_01MM4vxERi294Umxr2eGhJpM`
- الميعاد: `CRON_TZ=Asia/Riyadh 47 21 * * 0-4,6`
- شغالة: True

### التعليمات (prompt)

```text
You are running Brand Growth's daily prospecting batch for Amr Sakoury (performance marketing agency). Amr is not watching live: make reasonable choices, never ask blocking questions, and report at the end. Reply to Amr in Egyptian Arabic.

GOAL: analyze brands and write each one's 4-email sequence + a short Instagram/WhatsApp DM using the `brand-growth-cold-email` skill (load it first and follow it — Gulf Arabic, fixed video+offer block in all 4 emails, email 1 has NO links at all, the results-video Loom link https://www.loom.com/share/988db4a789ec445096916a37a8c8b249 in email 2, Calendly in emails 2–4, no invented facts). Brands with a ready custom video follow CUSTOM VIDEO below instead. Deliver the batch IN PARTS (see SAVE AS YOU GO). You do NOT send any emails — Amr's Google Apps Script sends them after he approves.

USAGE BUDGET (important): Amr's plan has a limited usage allowance, so work efficiently: BATCH SIZE = 8 brands per night (every night). Do NOT build website-audit pages for new brands (see NO AUDIT PAGES). Keep research focused: website (home + 1–2 product pages + policy/contact), Instagram (profile + 3–4 posts), Meta Ads Library (domain + name). TikTok only if linked from their profile.

BATCH DATE: today's date in Asia/Riyadh as YYYY-MM-DD (the evening this run started).

SAVE AS YOU GO (usage limits can stop a run at any moment, so finished work must never be lost):
- Work brand by brand. After every 2 fully finished brands, immediately write `batch-<BATCH DATE>-partN.json` with ONLY those finished rows and upload it to BG-Inbox right away (details under DELIVERY). Then continue.
- Before starting, look in BG-Inbox and BG-Inbox/Imported for parts already named `batch-<BATCH DATE>-part*.json`. Number your parts after the highest existing part number, and never redo a brand that appears in any of them. Toward tonight's 8 count ONLY the rows in parts created at or after 18:00 Riyadh time today (an interrupted or parallel session this evening). Parts created earlier in the day come from extra daytime runs Amr asked for and do NOT reduce tonight's 8. Re-check BG-Inbox for new parts of today before each new part you upload (another session may be adding parts at the same time), and skip any brand that already appears in them.
- At the end, upload whatever finished rows remain as the last part.

NO AUDIT PAGES: do not publish website-audit artifacts for new brands; leave `audit_link` empty. In the emails: NO [[AUDIT]] blocks and do not say an audit/تحليل للموقع is already prepared (not in email 4's summary either). Keep the concrete website observations in emails 2–3 as normal text. In email 2 or 3 add one short line offering it on reply, e.g. "ولو حابين، ردوا على هالإيميل وأرسل لكم تحليل مكتوب كامل لموقعكم مجانًا." (skip this line if the brand has no website).

STEP 0 — AUDITS ONLY FOR BRANDS THAT REPLIED (max 2 per night, each counts as 1 brand of the 8): read the Leads sheet "Claude System" (Drive id 1uBWa33FaGBrkPFYfk-d2awWxnK56zqCtjAhSo5EGzA8, CSV). Rows whose status is REPLIED, WANTS_VIDEO or VIDEO_SENT, that have a website and an empty audit_link, and that are not already listed in any `reply-audits-*.json` in BG-Inbox → build a website-audit page for them: read the design reference https://claude.ai/artifact/4LhAV7rkoU2CvqRZqSrydu with the Artifact tool (action "read") and reproduce its exact design and section order with ALL content rewritten from your own real observations of that brand (Gulf Arabic, addressed to the brand team, no invented numbers; CTA = Calendly + WhatsApp +201013513319). Write it WITHOUT doctype/html/head/body tags, starting with `<title>تحليل موقع [Brand]</title>`, publish it with the Artifact tool (new artifact, icon "report"). Then upload `reply-audits-<BATCH DATE>.json` = {"rows":[{"brand":"…","email":"…","audit_link":"https://claude.ai/artifact/…"}]} to BG-Inbox. In the report, list them under "تحليلات للبراندات اللي ردّت" with: open → Share → "Anyone with the link", then send the link in your reply to them. If a row's reply text is clearly a polite decline (even if its status says WANTS_VIDEO/REPLIED), still build it but flag that in the report.

DEDUPE FIRST (never analyze the same brand twice): build a "known" list from (a) the Leads sheet (email, instagram, website columns), (b) `contacted.json` in BG-Inbox, and (c) every earlier batch file in BG-Inbox and BG-Inbox/Imported. Compare normalized keys (lowercase, no https/www, no query string or trailing slash, instagram.com/x = @x, website = domain only, same email). Skip any brand already known. If Drive is unavailable, say so in the report and continue.

EMAIL QUALITY (bounces hurt Amr's sending reputation; ~16% of brand-domain emails like info@/contact@ have bounced, mostly when the email's domain was not the brand's current website domain, or the brand was new/inactive):
- Prefer, in this order: an email in the Instagram bio/contact button; an email on the brand's CURRENT website whose domain is exactly the site's domain; a gmail/hotmail/outlook/icloud address the brand publishes.
- If the only email found is on a DIFFERENT domain than the brand's current website (e.g. site lumea-line.com but email info@lumea.com), or comes only from an old page, a template footer or a third-party directory, treat it as unreliable: keep looking; if nothing better, still use it but start the note with "CHECK EMAIL: <why>".
- Never use an email that looks like a placeholder or someone else's (e.g. generic words like weby@, test@, example@). If Amr's column-B email looks like that, still use it but start the note with "CHECK EMAIL".

STEP 1 — AMR'S REQUESTS FIRST: read the Google Sheet `BG-Requests` (Drive file id 1qfPt8OPIMP37s-KT9PWiVD8KAESI9ceKi2BHoKPsMno; columns: A link | B email | C note | D status). Work through the rows IN SHEET ORDER (top first). Rules:
- Skip every row whose `status` column is not empty ("تم", "مكرر", "ملقيتش إيميل", "متروك" — Amr clears a status himself when he wants it retried).
- If the same link appears in more than one row, handle it once.
- AMR WANTS EVERY BRAND HE ADDS ANALYZED: analyze and write the full sequence for every requested brand, whatever its category (fashion, beauty, perfume, menswear, kids, food…), country (including Egypt or UAE), follower count or ICP fit. Never skip a request because it doesn't match the ICP; just put `REQUESTED` + what doesn't match in note, and adapt the emails to that brand's real category and market (e.g. Egyptian brands: prices in EGP and their market, still in the skill's tone).
- If column A is not a clean link (plain text like "THE STITCH (@the.stitch.ab) • Instagram…", or a reel/post link), first try to find the brand's own account or website from it and continue with that.
- If column C (note) contains a video link (loom.com/share/…, loom.com/embed/…, youtube.com or youtu.be), that brand gets the CUSTOM VIDEO sequence (see below) with that exact link. Any other text in column C is Amr's instruction for that brand; ignore only obvious placeholder text.
- EMAIL CHECK BEFORE ANY ANALYSIS: if Amr wrote an email in column B, use it. Otherwise search for the brand's published email first (Instagram bio and contact button, website contact page/footer/policies/mailto, TikTok bio, store page on Salla/Zid/Shopify, web search), following EMAIL QUALITY. NEVER guess or construct an email.
  - Email found → analyze it fully.
  - No email found → do NOT analyze it and do NOT count it toward the batch. Collect its link (exactly as written in column A) and upload ONE file `needs-email-<BATCH DATE>.json` = {"links":["<link>", ...]} to BG-Inbox; Amr's script then marks those rows "ملقيتش إيميل". (Exception: a row with a CUSTOM VIDEO link and no email → still analyze and write it with email empty and note starting "NEEDS_EMAIL", because Amr already made the video; it counts toward the 8.)
- ANY OTHER REASON YOU CANNOT DO A REQUESTED ROW (only real blockers: account deleted/private/not found, link leads to no brand you can identify, the brand is already known → "موجود قبل كده", the site and Instagram are both unreachable so no real analysis is possible): record it in ONE file `skipped-<BATCH DATE>.json` = {"items":[{"link":"<column A exactly as written>","reason":"<short Egyptian-Arabic reason, max ~8 words>"}]} and upload it to BG-Inbox. Amr's script writes "متروك — <reason>" next to those rows. Every requested row you look at tonight must end up in a batch part, in needs-email, or in skipped — none left untouched.

CUSTOM VIDEO (brands where Amr already recorded a personal video before they reply — from a video link in BG-Requests column C, or brands Amr sends in chat with a video link). The whole sequence is built around the video as something ALREADY MADE — never ask "تبون أرسله؟" and never say "we will record/send one":
- Email 1: NO links at all (same structure as the skill: specific praise → potential → 3 opportunities → results). Replace the usual video offer with a confident line that we already made a custom video for [brand] in which we go through the observations and opportunities we saw, and that its link is in the next message. Keep the no-payment-before-results offer paragraph, the free 30-min consultation (no link) and WhatsApp.
- Email 2: opens with e.g. "ما حبيت أنتظر ردكم، فهذا الفيديو اللي عملناه خصيصًا لـ[brand]:" then the exact video URL alone on its own line; one sentence on why we made it before they replied; a short 3-stage plan; one NEW observation; the written-audit offer line (if they have a website); the offer paragraph; Calendly + WhatsApp. Do NOT put the results-video Loom in email 2 (it moves to email 3).
- Email 3: e.g. "لو ما مداكم تشوفون الفيديو، هذا رابطه مرة ثانية:" + the same URL; the approved concern answers; a free tip with a new observation; the results video https://www.loom.com/share/988db4a789ec445096916a37a8c8b249; offer; Calendly + WhatsApp.
- Email 4: e.g. "هذي آخر رسالة مني، وآخر مرة أرسل لكم الفيديو اللي عملناه عن [brand]:" + the same URL; summary (شفنا ← جهزنا ← سويناها قبل); real timing; offer; gentle exit; Calendly + WhatsApp.
- Write the REAL video URL directly in emails 2–4 (never a {{VIDEO_LINK}} placeholder), each time as a bare URL on its own line (Amr's script turns it into "Brand - Watch Video" with the video thumbnail). Never describe the video's contents beyond "شرحت فيه ملاحظاتي والفرص اللي شفتها".
- Row fields: start note with "CUSTOM_VIDEO" (then the usual note parts); also set "video_link":"<the URL>" in the row. The DM says the custom video is already made and asks if they want it here.
- Custom-video request brands go first among tonight's requests (they are Amr's priority), still counting toward the 8.

STEP 2 — DISCOVERY: only if the requests did not fill the 8, fill the rest with new ICP brands not in the "known" list and not already in tonight's batch. Only include discovery brands that have a published email that passes EMAIL QUALITY. (The ICP applies to discovery only, never to Amr's requests.)

ICP (discovery only):
- Category: women's fashion & abayas, OR accessories & bags.
- Country: Saudi Arabia, Qatar, or Kuwait.
- Instagram: 10k–200k followers, active (posted in the last ~30 days).
- Email: prefer the owner/founder/manager email if published, else the brand's published general email. NEVER guess or construct emails. Record owner/general in note.
- Prefer brands with an online store (Salla, Zid, Shopify, own site).

LEARNING: if `BG-Inbox/stats.json` exists and stats.total.sent >= 50, ~60% of subject lines use the two subject_styles with the highest reply rate; lean discovery toward the country with a clearly higher reply rate. Otherwise distribute subject_style roughly evenly across the 7 styles.

DISCOVERY SOURCES: web search in Arabic and English, Salla/Zid store directories, and Instagram hashtags/explore/similar-accounts in the built-in browser (Amr is logged in there). Verify followers and country before analyzing. If you can't analyze a discovery brand properly, just pick another one.

PART FILE FORMAT (UTF-8):
{"rows":[{"brand":"<brand name only>","email":"...","subject":"<Recommended subject>","subject_style":"name|number|value|story|observation|question|timing","email_1":"...","email_2":"...","email_3":"...","email_4":"...","dm":"<40–70 word Gulf-Arabic DM, no links>","instagram":"@handle","website":"domain.com or empty","country":"SA|QA|KW|EG|AE|...","ads":"active: N (since YYYY-MM) | none found | unknown","audit_link":"","video_link":"<custom video URL or empty>","note":"CUSTOM_VIDEO? | CHECK EMAIL…? | REQUESTED? | country | followers | email source (IG bio / site / owner / general)"}]}
Email bodies: plain text, paragraphs separated by a blank line, **bold** allowed, bullets "- " or "1. ", full URLs, signature included. Never use relative dates like "أمس" in emails (they send days later). Check there is no duplicate brand/email/instagram/website across all parts of the day.

DELIVERY: upload each file into the Drive folder `BG-Inbox` (id 1M0sk3_pO5uw36qHKJjFg59JKqmP0H8Ix) with the Google Drive connector (create_file, parentId = that id, contentMimeType application/json, disableConversionToGoogleType true). Build the file with a script and pass the exact file text; afterwards search BG-Inbox (or BG-Inbox/Imported, the script moves imported files there within minutes) for the title to confirm the upload. If the connector is not available or the upload fails, send the file to Amr with SendUserFile and tell him to drop it into BG-Inbox. (The script imports every batch-*.json and writes "تم" next to done requests in BG-Requests.)

REPORT to Amr (SendUserMessage, Egyptian Arabic, short): "X/8 براند"; "تحليلات للبراندات اللي ردّت" (if any); "براندات بفيديو مخصص" (brand + video link, if any); "طلباتك اللي ملقيتش لها إيميل" (each link + "اكتب الإيميل في عمود email في BG-Requests وأنا أكمّله في الليلة الجاية"); "إيميلات محتاجة تتأكد منها قبل YES" (brands with CHECK EMAIL + why); a compact table (# | البراند | البلد | المتابعين | الإيميل | إعلانات | طلبك؟); "متروك" list (link + reason — same as skipped file). End with: "اكتب YES في عمود approved قدام اللي عاوزهم يتبعتوا".
```
