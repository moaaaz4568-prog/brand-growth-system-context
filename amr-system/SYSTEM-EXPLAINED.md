# Brand Growth Outreach System — Explained

**What this is.** A complete description of the cold-email system that Brand Growth (Amr Sakoury's performance-marketing agency for Gulf fashion brands) uses to find brands, write to them in Gulf Arabic, send, follow up, and turn replies into meetings. It is written so a new operator, or another AI, can run and reproduce it without asking Amr.

**Data snapshot.** All numbers come from the live `Claude System` sheet exported on **2026-12-05** (666 rows, first email sent 2026-09-30, last new brand started 2026-12-03), unless a line says otherwise. Older figures from `06-metrics-snapshot.md` (2026-11-30) are shown next to them where they differ.

**How to read the labels.**

| Label | Meaning |
|---|---|
| **[PROVEN]** | Counted from the sheet data. Sample sizes are given; most are small. |
| **[OBSERVED]** | Seen in practice (a real reply, a real bug, a real fix) but not measured. |
| **[ASSUMED]** | A design choice or belief that the data has not tested. |
| **⚠️ CONFLICT** | Two source files disagree. Both versions are shown; neither is silently picked. |

**Sources.** Every rule cites the file it comes from, in brackets. File names are relative to the knowledge kit (`Brand-Growth-System-Kit.zip`):

| Short name | File |
|---|---|
| `overview` | `01-system-overview.md` |
| `workflow` | `02-full-workflow.md` |
| `script-guide` | `03-apps-script-guide.md` |
| `ops` | `04-operations-and-lessons.md` |
| `templates` | `05-templates.md` |
| `metrics` | `06-metrics-snapshot.md` |
| `skill` | `skills/brand-growth-cold-email/SKILL.md` |
| `amr-originals` | `skills/brand-growth-cold-email/references/amr-original-emails.md` |
| `vsl` | `skills/brand-growth-vsl-deck/SKILL.md` |
| `content` | `skills/brand-growth-content/SKILL.md` |
| `v3.6` | `apps-script/BrandGrowth-Script-v3.6.js` (history in `apps-script/history/`) |
| `tasks` | `scheduled-tasks.md` |
| `batch-etre`, `batch-aronah` | `batches/batch-2026-09-29-etre.json`, `batches/batch-2026-09-30-aronah.json` |
| `audit-aronah` | `audits/aronah-k7p2.html` |
| `hq` | `team-hq/brand-growth-hq.html`, `team-hq/build_leads.py` |
| `sheet` | `data/claude-system-leads-*.csv` (refreshed 2026-12-05 for this document) |

---

## 1. System overview

### What it does, end to end

The system finds Gulf fashion brands, studies each one, writes a personal four-email sequence plus an Instagram DM in Gulf Arabic, waits for Amr's approval, sends the emails over 12 days from rotating sender addresses, stops the moment a brand replies, and alerts Amr so he can move the conversation to a meeting [overview, workflow].

The offer in every message is the same: **no payment before results, and the fee is a percentage of results** [skill, overview].

### The 5 working parts [overview]

| # | Part | Who/what runs it | Job |
|---|---|---|---|
| 1 | **Brand sources** | Amr (sheet `BG-Requests`), the nightly batch (discovery), or a link in chat | Supply brands to analyze |
| 2 | **Nightly batch** | Claude scheduled task, 21:47 Riyadh, on Amr's laptop | Analyze 8 brands, write 4 emails + DM each, upload `batch-*.json` to Drive `BG-Inbox` |
| 3 | **Apps Script** (the core) | Google Apps Script bound to sheet `Claude System`, tab `Leads` | Import batches, wait for `YES`, send, follow up, detect replies/bounces, send videos and case studies, daily digest |
| 4 | **Daily health check** | Claude scheduled task, 10:43 Riyadh | Check every part, fix two allowed things, report to Amr |
| 5 | **Brand Growth HQ** | Claude artifact page, refreshed 23:17 Riyadh | Team task board, deals pipeline, per-brand page with DM |

### Data flow: discovery to closed deal

```
BG-Requests row / discovery / chat link
        │  (nightly batch: research + writing, ~8 brands)
        ▼
batch-YYYY-MM-DD-partN.json  ──►  Drive folder BG-Inbox
        │  (Apps Script runSend, every 15 min: import + dedupe)
        ▼
Leads sheet row  (light blue = waiting for approval)
        │  Amr writes YES in "approved"
        ▼
Email 1 (day 0) → Email 2 (day 3) → Email 3 (day 7) → Email 4 (day 12)
        │            any reply stops the sequence (checked hourly and before every send)
        ├── no reply → DONE → case-study email (10/day)
        └── reply → REPLIED / WANTS_VIDEO / NOT_INTERESTED / BOUNCED + alert email to Amr
                 │
                 ▼
     Amr replies (templates) → video / WhatsApp / Instagram → meeting (Calendly)
                 │
                 ▼
     HQ "Deals": replied → meeting set → proposal sent → client / not a fit
```
[overview, workflow, v3.6]

**What is *not* automated.** Replying to brands, sending Instagram DMs, recording custom videos, running meetings and closing deals are done by Amr [workflow, ops]. Claude never sends emails on Amr's behalf from chat [ops, rule 2].

---

## 2. Lead sourcing and qualification

### Where brands come from

1. **`BG-Requests` sheet** — Amr pastes links (column A), optional email (B), optional note or custom-video link (C). The script writes the status in D: `تم`, `مكرر`, `ملقيتش إيميل`, or `متروك — <reason>` [overview, tasks]. Requests are processed first, top to bottom [tasks, STEP 1].
2. **Discovery** — only if requests do not fill the night's 8. Sources: web search in Arabic and English, Salla/Zid store directories, Instagram hashtags/explore/similar accounts in the logged-in built-in browser [tasks, DISCOVERY SOURCES].
3. **Chat** — Amr sends a link; Claude analyzes it and uploads a single-brand batch (example: `batch-2026-12-02-moonlight.json`, Moonlight Concept) [skill, "براندات يطلبها عمرو"].

### ICP (discovery only) [workflow, tasks]

| Criterion | Value |
|---|---|
| Category | Women's fashion and abayas, or accessories and bags |
| Country | Saudi Arabia, Qatar, Kuwait |
| Instagram | 10K–200K followers, posted in the last ~30 days |
| Email | Published by the brand (owner/manager preferred, else general). Never guessed |
| Preference | Has an online store (Salla, Zid, Shopify, own site) |

**Amr's requests ignore the ICP.** Any requested brand is analyzed whatever its category or country; the note gets `REQUESTED` plus what does not match (e.g. `REQUESTED | kidswear (not ICP category)`) [tasks, skill].

**Learning rule** [tasks, LEARNING; skill]: if `BG-Inbox/stats.json` exists and has ≥ 50 sent, ~60% of subject lines use the two styles with the best reply rate, and discovery leans toward the country with a clearly higher reply rate. **[ASSUMED]** — the sample sizes per style (43–166 sends, 0–9 replies) are too small to separate styles reliably (see §10).

### Finding and verifying the email

Order of preference [tasks, EMAIL QUALITY; workflow, stage 2]:

1. Email in the Instagram bio or contact button.
2. Email on the brand's **current** website whose domain matches the site's domain.
3. A gmail/hotmail/outlook/icloud address the brand publishes.

Rules:

- **Never guess or construct an email** [skill, tasks, ops rule 1]. Cloudflare-protected emails may be decoded from `data-cfemail` [skill].
- Email on a **different domain** from the current site, from an old page, a template footer or a directory → keep looking; if nothing better, use it with note `CHECK EMAIL: <why>` [tasks].
- Placeholder-looking emails (`weby@`, `test@`, `example@`) are never used [tasks].
- No email found → for requests, the brand is **not analyzed**; its link goes to `needs-email-<date>.json` and the script marks the request `ملقيتش إيميل` [tasks]. Exception: a request with a custom-video link is analyzed anyway with `NEEDS_EMAIL` [tasks].
- Before email 1, the script checks the domain's **MX record** via `dns.google`; no mail server → `ERROR: الدومين ده مالوش بريد (MX)` and nothing is sent. Free-mail domains skip the check [v3.6, `hasMailServer_`].

⚠️ **CONFLICT — what to do with no email.** `skill` says: keep the brand, write the full sequence, leave `email` empty and note `NEEDS_EMAIL`. `tasks` (the batch prompt that actually runs nightly) says: do **not** analyze requested brands without an email; put them in `needs-email-*.json`. The batch prompt is the one in use; the skill text is older.

### What disqualifies a brand

| Reason | Source |
|---|---|
| Already known (sheet email/instagram/website, `contacted.json`, any earlier batch), compared on normalized keys | tasks (DEDUPE), v3.6 (`importInbox_`, `normKey_`) |
| No published email (requests) / no email passing EMAIL QUALITY (discovery) | tasks |
| Account deleted, private, not found; link leads to no identifiable brand; site and Instagram both unreachable | tasks → `skipped-<date>.json` |
| Discovery brand outside ICP or not analyzable properly → pick another | tasks |

**[OBSERVED]** Bounces cluster in small or inactive requested brands and in emails whose domain differs from the website (`ops` §7). Seven brands bounced 30 Nov–2 Dec (JUBBAH, RIFA, Albatool, Shalina, NOUN, DS Line, LOST) plus OCT on 3 Dec [sheet]. A proposed rule — mark `CHECK EMAIL` for requested brands under 5K followers or inactive > 2 months — is **not yet approved** (see §12).

---

## 3. Per-brand research

The research budget is deliberately limited because Amr's plan has a usage allowance [tasks, USAGE BUDGET].

### Checklist

| Source | What to check | Source file |
|---|---|---|
| **Website** | Home page (click banners and see where they lead), sections, 1–2 product pages, prices, offers, payment methods, shipping and returns policies, contact/footer. Salla/Zid stores load products after a few seconds — wait before calling a page empty. Tracking pixels (Meta/TikTok/Snap) from page source | skill (Step 1), workflow (stage 3) |
| **Instagram** | Followers, post count, bio and its link, highlights, 3–6 posts (likes, comments, caption, **date**), the top-engagement post and why, UGC/influencer/PR content, date of the last post | skill, tasks |
| **Meta Ads Library (mandatory)** | Search the domain as an exact phrase and the brand name, active + inactive. Record: active ads and how many, start dates and past bursts, format (image/video/carousel), whether the same design repeats, the message, the destination (site or Instagram), the link description | skill |
| **TikTok** | Only if linked from their profile | tasks |

### Rules for using the Ads Library [skill]

- **They advertise** → turn one concrete observation into opportunity #1 ("your ads run a few days and stop", "same design for two months"). **Never judge their ad results** — they cannot be seen from outside.
- **No ads found** → do not state "you don't advertise" as a fact; write it as an opportunity ("أشوف فرصة كبيرة في الإعلانات المدفوعة…").
- Record in the `ads` field: `active: 3 (since 2026-07)`, `none found`, or `unknown`.

### What the research must produce [skill]

1. **Specific, true praise** — 2–3 genuinely distinctive things (a named piece, a collection, a real number).
2. **Three growth opportunities with evidence**, paid ads always first; the others from content (UGC, PR, video), website (links, product page, checkout), order value, or returning customers.
3. **Extra fresh observations** — enough for one new point in each of emails 2–4.
4. Whether there is a website.
5. The email and its type (`owner` / `general`).

### Notes recorded per brand (batch row) [tasks, PART FILE FORMAT]

`brand, email, subject, subject_style, email_1..4, dm, instagram, website, country, ads, audit_link, video_link, note`

`note` format: `CUSTOM_VIDEO? | CHECK EMAIL…? | REQUESTED? | country | followers | email source`. Example from the sheet: `REQUESTED | KW | 10.4K | general email of parent brand Niza Design (…) | kidswear (not ICP category)`.

**[OBSERVED] gap.** The raw research notes (screenshots, post-by-post numbers) are not stored anywhere; only what made it into the emails and `note` survives. See §12.

### How research turns into personalization

Every research fact goes to exactly one slot (see §4.3). The test from `skill`: *if you delete the brand name and the email still fits another brand, the brackets are too generic — go back to the research.*

Strong observations that worked in practice [workflow, stage 3] **[OBSERVED]**:

- **NICOLI**: a template code `{{page.opening_status}}` visible in a live ad; a "limited time" discount running for 5 months; Snap pixel installed twice.
- **Pattern By Wadha**: every 2026 abaya marked Sold Out although the site claims 49 pieces in stock.
- **United**: a giveaway post with 5,657 comments vs normal reels at 3–26 likes.

### Website audit pages

⚠️ **CONFLICT.** `skill` says to build a designed audit page (Claude artifact) for **every** brand with a website and link it in emails 2–3 via `[[AUDIT]]…{{AUDIT_LINK}}[[/AUDIT]]`. `tasks` (nightly batch, in force) says **no audit pages for new brands**: leave `audit_link` empty, no `[[AUDIT]]` blocks, and instead add one line offering a written audit on reply. Audits are built only for brands that replied (max 2 per night) [tasks, STEP 0; overview]. The early ARONAH batch even linked a Google Doc as `audit_link` [batch-aronah], while `audit-aronah` is the designed HTML version. **Current practice = the batch prompt.**

The audit design (from `audit-aronah` and `skill` Step 1.5): header and info grid → first impression with a quote from the brand → an overall score plus 6–8 axes (labelled as Brand Growth's prioritisation score) → 4 strengths → 4–6 findings rated urgent/high/medium (what we saw → why it matters → how to fix) → ad plan → before/after copy → priority table → summary and top 3 steps → results (P1/P2 only) → Calendly + WhatsApp CTA. No forecast numbers [skill].

---

## 4. Email writing method (the core)

### 4.1 The sequence: structure and job of each message

| # | Day | Question it answers | Structure | Source |
|---|---|---|---|---|
| **1** | 0 | "Why should I listen to you?" | Greeting → specific praise → growth potential in 3 months (one real number) → 3 numbered opportunities (ads first) → proof (P1/P2) → fixed video + offer block → consultation **without a link** → WhatsApp → signature. **No links at all.** | skill (Step 2), workflow |
| **2** | 3 | "How would you do it?" | "تكملة لرسالتي السابقة" → 3-stage plan (prepare → launch & test → scale) built on their real pieces → **one new observation** → written-audit offer line (if they have a site) → results video (Loom) → fixed block (reminder form) → Calendly → WhatsApp | skill, tasks (NO AUDIT PAGES) |
| **3** | 7 | "What if it doesn't work?" | Natural concerns with the **approved answers only** (budget, brand identity, time) → a free tip "whether we work together or not" built on a new observation → fixed block → Calendly | skill |
| **4** | 12 | "Why now?" | Summary **شفنا ← جهزنا ← سويناها قبل** → real timing (season, national day, Ramadan, a launch they announced) → fixed block → Calendly → gentle exit | skill |
| **DM** | sent by hand if no reply after email 2 | — | Greeting + brand → "I emailed you at [email]" → one specific true observation → video ready + offer in one sentence → simple question "تبون أرسله لكم هنا؟" → signature. 40–70 words, **no links** | skill (DM section) |

Mechanics [skill, v3.6]:

- Emails 2–4 are sent as replies in the **same thread**, from the **same sender**, subject `Re: <subject>`.
- Each starts with `السلام عليكم فريق [البراند]،` and a light link to the previous one.
- **Every email must add a new observation** — never an empty reminder [skill].
- **Length targets** [skill]: email 1 = 250–400 words; emails 2 and 3 = 250–350; email 4 = 200–300.
  **[PROVEN] actual lengths** in the three worked examples: E'TRE 357 / 233 / 211 / 188; ARONAH 378 / 243 / 222 / 211; Niza Kids 359 / 210 / 191 / 194. Emails 2–4 usually come in **below** the target; nobody has flagged this as a problem.

**Variant — custom video already recorded (`CUSTOM_VIDEO`)** [tasks, CUSTOM VIDEO]: email 1 says the video is made and its link is in the next message (still no links); email 2 opens with the video URL on its own line; email 3 repeats it plus the results video; email 4 says it is the last time. Never ask "تبون أرسله؟" in this variant. Note starts with `CUSTOM_VIDEO`, `video_link` is filled.

**Variant — big brand (NICOLI style)** [workflow, templates §11]: no praise opener → 3–4 real mistakes in their ads/site with numbers → "the audience is there but the message isn't landing" → proposal to test on one market → offer → 20-minute call with their marketing team. Subject from the strongest finding.

### 4.2 The 7 subject-line styles

Rules [skill]: 2–7 words, no ALL CAPS, no exclamation marks, no "مجاني / حصري / مضمون". The chosen subject is written to `subject`; its style to `subject_style`.

The definitions come from `skill`. All examples are real subjects from the sheet. Reply counts are **[PROVEN]** from the 2026-12-05 sheet.

| Style | Definition [skill] | When to use it | Real examples [sheet] | Sent | Replies | Rate |
|---|---|---|---|---|---|---|
| `timing` | A season or occasion | A real upcoming moment (Black Friday, winter, Ramadan, national day) | «Lajour: شراشف رمضان تبدأ من الحين» · «Shim Design: موسم المخمل رجع» · «KALA: كالا قبل الجمعة البيضاء» | 166 | 9 | **5.4%** |
| `value` | Direct value | A clear benefit tied to something they already have | «Fiorella: 123 تقييم على White Iris» · «FRESH: ريلزكم اليومية تستاهل إعلان» · «LyalClothing: المخمل الشتوي يستاهل جمهور أكبر» | 82 | 3 | 3.7% |
| `number` | A curiosity number | A striking real number from their account or site | «S W S N: 370 لايك عندها و24 عندكم» · «Lusin: 7.8 ألف تعليق على شنطة وحدة» · «TWO MARK: 25 ألف متابع و4 لايكات» | 148 | 5 | 3.4% |
| `question` | A short question | A visible problem they can check themselves | «MY SEASON: الموقع يفتح عندكم؟» · «NINEWEAR: الـ Soft Power Abaya وصلت لكل قطر؟» · «RINA: وين رينا في سناب وتيك توك؟» | 78 | 2 | 2.6% |
| `name` | Play on the brand or collection name | A memorable collection or piece name | «ARONAH: GOLDEN يستاهل يلمع أطول» · «ميني مي: ميني مي تستاهل تكبر أكثر» · «ARKN أركن: No more, No less» | 43 | 1 | 2.3% |
| `story` | A story or scene | A real event in their timeline | «Niza Kids: أوتلت رمضان فاق توقعاتكم» · «KAI: من إعلان ALBA لصفحة الصيف» · «Guin Abaya Couture: من مجمع العالي لعميلات الرياض» | 56 | 1 | 1.8% |
| `observation` | A blunt observation | A specific defect (wrong label, empty box) | «عباية ستايل: إعلانكم يطلع باسم Abaya -2804» · «Seens Line: صفحة الشحن عندكم تكلم أمريكا» · «Abayat Tooq: صندوق الوصف في TQ05 فاضي» | 58 | 0 | 0% |

**What the data says** **[PROVEN, but weak]**: `timing` has the most replies (9) and the highest rate. `observation` has zero replies in 58 sends. Every other difference rests on 1–5 replies and could be chance. Two confounders: `timing` subjects cluster in the Black-Friday/winter period, and Amr's requested brands (warmer leads) are not spread evenly across styles. **[ASSUMED]** that the style itself caused the difference.

### 4.3 Personalization: fixed blocks vs per-brand slots

| Part | Fixed or per brand | Filled from |
|---|---|---|
| Greeting `السلام عليكم، حياك الله فريق [البراند]` | Fixed + name | — |
| Praise: 2–3 specific things | **Per brand** | Instagram posts, collection names, store facts |
| Closing praise sentence `واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.` | Fixed | — |
| Potential: `أشوف إن فيه إمكانية نمو كبيرة لـ[البراند] خلال الـ3 شهور الجاية.` + one sentence with a **real number** | Fixed frame + per-brand sentence | Followers, store setup, shipping, currencies, pixel |
| Opportunity 1: paid ads | **Per brand** | Meta Ads Library result |
| Opportunity 2: content | **Per brand** | Engagement gap, best post, highlights |
| Opportunity 3: website / buying journey | **Per brand** | Product page, policies, banners, checkout |
| Proof (P1/P2) | Fixed | — |
| Video + offer block | Fixed (+ name) | — |
| Consultation + WhatsApp + signature | Fixed | — |
| Email 2: plan stages | Frame fixed, **pieces per brand** | Product names, markets |
| Email 2: new observation | **Per brand** | Extra research |
| Email 3: concern answers | Fixed | — |
| Email 3: free tip | **Per brand** | Extra research |
| Email 4: summary | **Per brand** | Recap of emails 1–3 |
| Email 4: timing | **Per brand** | Real season or launch |
| DM: one observation | **Per brand** | Strongest observation |

### 4.4 The fixed blocks — exact approved wording

**Video + offer, email 1** [skill, "البلوك الثابت"]:

> وسجلت لكم فيديو مخصص عن [البراند] أقدر أرسله لكم مجانًا. للعلم، ما أسجل هالنوع من التحليل لكل براند، بس سجلته لأني فعلًا حاب أشتغل معكم. تبون أرسله لكم؟
>
> ولأني واثق إني أقدر أحقق لكم نتائج قوية، جهزت لكم عرض خاص: نشتغل مع بعض بدون أي دفع قبل النتائج. أتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

**Video + offer reminder, emails 2–4** [skill]:

> والفيديو المخصص اللي سجلته عن [البراند] لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.
>
> وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

**Results proof** [skill; ops rule 6]:

> وهذي بالضبط النقاط اللي اشتغلنا عليها مع براندات أزياء مشابهة: براند زادت مبيعاته من **100 ألف ريال شهريًا لـ 400 ألف ريال شهريًا**، وكل ريال إعلان رجع أكثر من 9 ريال مبيعات. وبراند ثاني وصلت مبيعاته **500 ألف ريال بنفس الميزانية الإعلانية** اللي كان يصرفها.

Rules: quote the numbers exactly; add no duration, name or country; never write "3×" (100→400 is 4×) [skill].

**Results video line (email 2)** [skill]:

> وهذا فيديو أقل من 4 دقايق أوريكم فيه نتائج حققناها وطريقة شغلنا:
> https://www.loom.com/share/6d69ea4ee21d4425b1d1c4927251d677

⚠️ **CONFLICT — which results video.** `skill`, `tasks` (batch prompt) and `vsl` still name the old video `…/988db4a789ec445096916a37a8c8b249`. `v3.6` (`RESULTS_VIDEO_OLD`) replaces any old link with the new one `…/6d69ea4ee21d4425b1d1c4927251d677` before sending, so recipients get the new one [v3.6, overview]. The "less than 4 minutes" length was written for the old video; the new video's length is not recorded anywhere.

**Written-audit offer line (emails 2 or 3, only if they have a website)** [tasks]:

> ولو حابين، ردوا على هالإيميل وأرسل لكم تحليل مكتوب كامل لموقعكم مجانًا.

**Consultation CTA, email 1 (no link)** [skill]:

> ولو حابين، لكم استشارة مجانية 30 دقيقة أشرح لكم فيها الاستراتيجية اللي جهزناها لـ[البراند]. بس ردوا على هالإيميل وأرسل لكم الموعد اللي يناسبكم.
>
> أو تواصلوا معي على الواتساب: +201013513319

**Consultation CTA, emails 2–4**: same idea plus `https://calendly.com/brandgrowthagency1-info/30min` [skill].

**Signature** [skill]:

```
وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

**Approved concern answers, email 3 — add no other commitments** [skill]:

- **الميزانية:** الميزانية نحددها معكم حسب أهدافكم، ونركز الصرف على الإعلانات اللي تجيب مبيعات. *(Never say "we start with a small budget".)*
- **هوية البراند:** الإعلانات تنبني من هويتكم ومحتواكم، وكل شي يمر عليكم قبل ما ينزل.
- **الوقت:** نتولى الحملات بالكامل، ويوصلكم تقرير واضح بالمبيعات، بدون ما تشيلون هم الإعلانات.

⚠️ **CONFLICT — consultation length.** The cold emails, `skill`, `vsl`, `content` and the Calendly URL say **30 minutes**. The case-study email in `v3.6` (`CASE_STUDY.BODY`) and `templates` §1, §5, §9 say **20 minutes**. `templates` §6 and §8 offer a **15-minute** call. The booking link is the same 30-minute event in all cases.

⚠️ **CONFLICT — proof numbers.**

- `skill` allows only **P1** (100K→400K SAR/month, return above 9×) and **P2** (500K SAR with the same budget).
- `ops` rule 6 and `workflow` add a third: **1M SAR in under 5 months for a Saudi abaya brand** (the case study).
- `vsl` and `content` list a third proof worded differently: **an abaya + eyewear store from 50K to 1M SAR, ×20 growth, ×7 return, in under 4 months**.

The files do not say whether the two "1M" results are the same client. In cold emails, use only P1/P2. Use the 1M case only in the exact wording of the case-study email [v3.6].

⚠️ **CONFLICT — fee wording.** `vsl` makes it mandatory to state that **the client pays the ad budget to the platform directly** and that the percentage is only the management fee, and forbids any wording that implies the service is free. The cold emails say only "بدون أي دفع قبل النتائج" and do not mention ad spend [skill]. No reply so far shows confusion about this, but the risk is unmeasured.

### 4.5 Tone, dialect, openings, praise and criticism

**Dialect** [skill]: polite Gulf Arabic — حياك الله، أشوف، وايد، زين، هالـ، لفتني، حاب، نقدر، وش، ليش، الحين.

Convert Egyptian forms:

| Egyptian | Gulf |
|---|---|
| بتاعك | حقكم |
| ده | هذا |
| علشان | عشان |
| ازاي | كيف |
| عايز | حاب |
| حضراتكم | أنتم |

**Write for an owner, not a marketer** [skill]:

- "Retargeting" → «ترجّع اللي زاروا الموقع وما اشتروا»
- "ROAS 9" → «كل ريال إعلان رجع أكثر من 9 ريال»

**Format** [skill; tasks]:

- Short paragraphs, numbered points, **bold** sub-labels.
- Plain text only: no `>` quotes, no Markdown headings, full URLs.
- **No relative dates** (أمس / اليوم / الأسبوع اللي فات) about brand events, because emails go out days later. Write the date: «بدأ في 29 سبتمبر».

**Openings** [skill, worked examples]:

- Email 1: «السلام عليكم، حياك الله فريق X» then «كنت أراجع X، وأكثر شي لفتني…».
- Email 2: «تكملة لرسالتي السابقة، حبيت أوضح لكم…».
- Email 3: «أعرف إن أي براند قبل ما يبدأ مع وكالة يكون عنده أسئلة طبيعية…».
- Email 4: «هذي آخر رسالة مني، وحبيت أختصر لكم…».

**Praise without flattering** [skill]: generic praise ("we liked your work") reads as a template. Name the thing — «تطريز الطاووس في Velour Peacock», «The Oasis Set، فستان ملفوف مع حزام بتفاصيل خرز». Quote their own words where possible (Niza Kids: «فاق كل توقعاتنا»).

**Point out problems without embarrassing** [skill; worked examples]:

- Every problem is framed as an **opportunity** with a fix and a benefit to the customer: «تفاصيل أكثر… تطمّن العميلة وتسهّل قرار الشراء».
- Never assert what cannot be seen from outside ("you have no LTV", "no audience analysis", "competitors sell more with worse quality") [skill].
- Use their facts, not judgements: «آخر بوست على الحساب من 28 مايو», not «حسابكم ميت».

**Never say "we don't use AI"** — it is not true. Say the strategy and execution are the team's work [ops rule 5; templates §6].

### 4.6 Hard rules

1. **Never invent facts about a brand.** Every number (followers, likes, prices) must have been seen [skill, ops rule 4]. "One wrong fact destroys the whole email" [skill].
2. **Never promise multiples** ("we'll triple your sales in 2 months"). State the potential plus a real result for a similar brand [skill].
3. **Only approved proof numbers** (§4.4) [skill, ops rule 6]. Do not add details about past clients unless Amr gave them [skill].
4. **Email 1 has no links** — links in a first email from a new address raise spam risk [skill]. **[ASSUMED]**: not A/B tested.
5. **Approval gate.** `AUTO_APPROVE: false` — a new brand is never emailed until Amr writes `YES` in `approved` [v3.6, script-guide].
6. **No guessed emails** [skill, tasks, ops rule 1].
7. **No fake urgency.** Email 4 timing must be real; never "offer ends" [skill].
8. **Claude never sends emails or changes scheduled tasks from chat** without Amr asking [ops rule 2].

⚠️ **Honesty risk — the "custom video" line.** Email 1 says «وسجلت لكم فيديو مخصص» (I recorded a custom video) for every brand. `skill` states that Amr actually records it **only after the brand asks**. `templates` ("نصايح كتابة") also warns: «متقولش إنك جهزت خطة غير لو هتجهزها فعلًا». So the sentence is literally untrue at sending time unless Amr records the video promptly on request. **[OBSERVED]**: brands do ask for it (Fiorella, Niza Kids, Beauty Fact), and the operational rule is to record and send it quickly [workflow, stage 8]. A replicating operator should either keep that discipline or change the wording to something like «أقدر أسجل لكم فيديو مخصص». The same applies to «الاستراتيجية اللي جهزناها».


---

## 5. Worked examples

Three real sequences, quoted unchanged from the batch files and the sheet. After each email there is a line-by-line annotation table:

- **Line** — the paragraph or sentence.
- **Does** — its job in the email.
- **From** — which research fact it came from.
- **Why it works** — the reasoning.

Annotations are mine. The raw research notes behind these emails were not stored, so "From" names the fact as it appears in the email and the batch row (§12).

### Example A — E'TRE (Kuwait, requested brand)

**Batch row** [batch-etre]:

- Subject: «117 ألف متابعة تستاهل تشوفكم» (`number`)
- Email: etre.kw@gmail.com
- ads: `none found (exact search etre-kw.com)`
- note: `REQUESTED | KW | 117K | general (bio + contact page) | Shopify — needs site audit`

**Outcome [PROVEN, sheet]:** sequence completed (`DONE`), 0 opens recorded, no reply. Sent 2026-10-01. It was sent before the old/new video swap and before audit pages were dropped, so the email 2–3 `[[AUDIT]]` blocks were removed by the script when `audit_link` was empty [v3.6, `prepareBody_`].

#### Email 1 (357 words)

```text
السلام عليكم، حياك الله فريق E'TRE

كنت أراجع E'TRE اليوم، وأكثر شي لفتني إن كل كولكشن عندكم له قصة واضحة من اسمه: Woven by the Sea وSalt & Structure وSand Stone. وعجبتني وايد قطعة مثل The Oasis Set، فستان ملفوف مع حزام بتفاصيل خرز وجاكيت طويل فوقه. واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.

وبعد ما درست حسابكم وموقعكم، أشوف إن فيه إمكانية نمو كبيرة لـ E'TRE خلال الـ3 شهور الجاية. أنتم بنيتوا جمهور كبير، **117 ألف متابعة** على إنستقرام، ومتجر مرتب فيه كل الكولكشنز وجدول المقاسات.

ولاحظت كم فرصة ممكن تضيف لكم نمو واضح:
1. **الحملات المدفوعة:** التفاعل على آخر البوستات صار عشرات اللايكات، وهذا أقل بوايد من حجم جمهوركم. يعني أغلب الـ117 ألف ما يشوفون القطع الجديدة أصلًا. الحملات المدفوعة ترجّع قطعكم قدام متابعينكم، وتوصلها لعميلات جدد يشبهونهم في الكويت والخليج، وتوديهم مباشرة لصفحة القطعة في المتجر.
2. **المحتوى:** كاتبين على The Oasis Set إنها "Designed to move with you"، وهذي فكرة تنعرض بالفيديو أحسن من الصورة: قطعة ملبوسة وهي تتحرك. وعندكم هايلايت "Etre girls" ممكن يتحول لمحتوى إعلاني قوي.
3. **الموقع:** الوصف في صفحة المنتج قصير (سطر واحد في The Oasis Set)، مع إن سعر القطعة 76 دينار وما فيه استبدال. تفاصيل أكثر عن القماش والقصة والمقاس اللي لابسته المودل تطمّن العميلة وتسهّل قرار الشراء.

وهذي بالضبط النقاط اللي اشتغلنا عليها مع براندات أزياء مشابهة: براند زادت مبيعاته من **100 ألف ريال شهريًا لـ 400 ألف ريال شهريًا**، وكل ريال إعلان رجع أكثر من 9 ريال مبيعات. وبراند ثاني وصلت مبيعاته **500 ألف ريال بنفس الميزانية الإعلانية** اللي كان يصرفها.

وسجلت لكم فيديو مخصص عن E'TRE أقدر أرسله لكم مجانًا. للعلم، ما أسجل هالنوع من التحليل لكل براند، بس سجلته لأني فعلًا حاب أشتغل معكم. تبون أرسله لكم؟

ولأني واثق إني أقدر أحقق لكم نتائج قوية، جهزت لكم عرض خاص: نشتغل مع بعض بدون أي دفع قبل النتائج. أتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين، لكم استشارة مجانية 30 دقيقة أشرح لكم فيها الاستراتيجية اللي جهزناها لـ E'TRE. بس ردوا على هالإيميل وأرسل لكم الموعد اللي يناسبكم.

أو تواصلوا معي على الواتساب: +201013513319

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «السلام عليكم، حياك الله فريق E'TRE» | Gulf greeting, addressed to the team | Brand name | Warm and standard; "فريق" avoids guessing the owner's name |
| «كنت أراجع E'TRE اليوم… Woven by the Sea وSalt & Structure وSand Stone» | Specific praise #1: collection names | Website collections | Shows the store was really opened; no template would know these names |
| «The Oasis Set، فستان ملفوف مع حزام بتفاصيل خرز وجاكيت طويل فوقه» | Specific praise #2: one product described | Product page | A physical description proves a human looked at the piece |
| «واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.» | Fixed praise close | — | Credits the owner's effort before any criticism |
| «إمكانية نمو كبيرة… خلال الـ3 شهور الجاية… **117 ألف متابعة**… جدول المقاسات» | Potential + real number | IG followers, store with size chart | Frames them as close to growth, not broken |
| Opportunity 1 «التفاعل على آخر البوستات صار عشرات اللايكات…» | Paid ads, always first | Recent post likes vs 117K; `ads: none found` written as an opportunity | Uses a gap they can check themselves; never says "you don't advertise" |
| Opportunity 2 «"Designed to move with you"… هايلايت "Etre girls"» | Content | Their own product copy + highlight name | Quoting their words makes the advice feel like their own idea |
| Opportunity 3 «الوصف… سطر واحد… سعر القطعة 76 دينار وما فيه استبدال» | Website / buying journey | Product page + returns policy | Ties a small fix to customer reassurance at a high price |
| «وهذي بالضبط النقاط… **100 ألف… 400 ألف**… **500 ألف**» | Proof P1/P2 | Approved numbers [skill] | "Same points we worked on" links proof to the three opportunities |
| Video + offer block | Fixed block | [skill] | Removes risk; "ما أسجل هالنوع من التحليل لكل براند" signals selectivity |
| «استشارة مجانية 30 دقيقة… بس ردوا على هالإيميل» | CTA without a link | [skill] | The goal of email 1 is a reply; no link = lower spam risk |
| WhatsApp + signature | Alternative channel | Fixed | Gulf owners often prefer WhatsApp |

#### Email 2 (233 words)

```text
السلام عليكم فريق E'TRE،

تكملة لرسالتي السابقة، حبيت أوضح لكم بشكل بسيط كيف ممكن نشتغل على حملات E'TRE:

**1. التجهيز:** نربط المتجر بالإعلانات عشان نعرف بالضبط كل إعلان كم طلب جاب، ونختار القطع اللي نبدأ فيها، مثل The Oasis Set وLayered Edit وWhisper Stripes.
**2. الإطلاق والتجربة:** نبدأ بمتابعينكم الحاليين واللي زاروا المتجر، وبعدها عميلات جدد في الكويت ودول الخليج. ونجرب كذا فكرة: فيديو القطعة ملبوسة، تفاصيل القماش، والإطلالة الكاملة.
**3. التكبير:** نزيد الصرف على اللي أثبت إنه يبيع، ونرجّع اللي شافوا القطعة وما طلبوا.

ولاحظت شي جديد: عندكم قطع تنباع كطقم وقطع تنباع لحالها، مثل Layered Edit (القميص 50 دينار والطقم 65). هذا يفتح فرصة إن الإعلان يعرض الطقم كامل بدل القطعة، فترتفع قيمة الطلب الواحد. وعندكم قسم Outlet، وهذا ممكن يصير عرض خاص للي زاروا المتجر وما اشتروا.

[[AUDIT]]وجهزت لكم تحليل مكتوب كامل لموقع etre-kw.com، فيه كل ملاحظاتي واقتراحاتي على الموقع، مجانًا وبدون أي التزام:
{{AUDIT_LINK}}[[/AUDIT]]

وهذا فيديو أقل من 4 دقايق أوريكم فيه نتائج حققناها وطريقة شغلنا:
https://www.loom.com/share/988db4a789ec445096916a37a8c8b249

والفيديو المخصص اللي سجلته عن E'TRE لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين نتكلم عن الخطة بالتفصيل، هذا رابط الاستشارة المجانية (30 دقيقة):
https://calendly.com/brandgrowthagency1-info/30min

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «تكملة لرسالتي السابقة… كيف ممكن نشتغل على حملات E'TRE» | Thread link; answers "how?" | — | Moves from "why us" to a concrete method |
| «**1. التجهيز:** نربط المتجر… The Oasis Set وLayered Edit وWhisper Stripes» | Plan stage 1 with real pieces | Product names from the store | A generic plan becomes their plan |
| «**2. الإطلاق والتجربة:**… الكويت ودول الخليج… فيديو القطعة ملبوسة» | Stage 2 | Market (KW) + content idea from email 1 | Continuity with the content opportunity |
| «**3. التكبير:**… نرجّع اللي شافوا القطعة وما طلبوا» | Stage 3 | — | Retargeting in owner language |
| «ولاحظت شي جديد: … Layered Edit (القميص 50 دينار والطقم 65)… قسم Outlet» | **New observation** (required) | Product pricing; Outlet section | Order-value idea grounded in their own prices |
| `[[AUDIT]]…{{AUDIT_LINK}}[[/AUDIT]]` | Audit link (old practice) | — | Removed automatically when `audit_link` is empty [v3.6] |
| Results video line | Proof as video | Fixed | First link of the sequence; old link swapped at send time [v3.6] |
| Video + offer reminder, Calendly | Fixed block + CTA | [skill] | Offer repeated in every email, per Amr's rule |

#### Email 3 (211 words)

```text
السلام عليكم فريق E'TRE،

أعرف إن أي براند قبل ما يبدأ مع وكالة يكون عنده أسئلة طبيعية، فحبيت أجاوب على أكثرها تكرارًا:

**الميزانية:** الميزانية نحددها معكم حسب أهدافكم، ونركز الصرف على الإعلانات اللي تجيب مبيعات.
**هوية البراند:** الإعلانات تنبني من هويتكم ومحتواكم، وكل شي يمر عليكم قبل ما ينزل. وهوية E'TRE الهادية والراقية نقطة قوة نبني عليها، مو شي نغيره.
**الوقت:** نتولى الحملات بالكامل، ويوصلكم تقرير واضح بالمبيعات، بدون ما تشيلون هم الإعلانات.

وهذي نصيحة مجانية سواء اشتغلنا مع بعض أو لا: بما إن سياستكم ما فيها استبدال إلا للقطع المتضررة، أكبر تردد عند العميلة الجديدة بيكون المقاس. لو أضفتوا في كل صفحة منتج طول المودل والمقاس اللي لابسته، ومقاسات القطعة نفسها، العميلة بتطلب وهي متطمنة، وهذا يفرق وايد لما تجيها من إعلان وهي ما تعرفكم.

[[AUDIT]]ولو ما مداكم تشوفون التحليل المكتوب لموقعكم، هذا رابطه مرة ثانية، وفيه تفاصيل أكثر عن صفحات المنتجات وغيرها:
{{AUDIT_LINK}}[[/AUDIT]]

والفيديو المخصص اللي سجلته عن E'TRE لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

وتقدرون تحجزون الاستشارة المجانية من هنا:
https://calendly.com/brandgrowthagency1-info/30min

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «أعرف إن أي براند… أسئلة طبيعية» | Answers "what if it fails?" | — | Names the objection before they do |
| Budget / identity / time answers | Approved answers only | [skill] | No new commitments; identity line adds «هوية E'TRE الهادية والراقية نقطة قوة» (praise, not a promise) |
| «نصيحة مجانية سواء اشتغلنا مع بعض أو لا: … طول المودل والمقاس» | Free tip with a **new** observation | Returns policy (exchange only for damaged items) | Gives value with no strings; shows expertise on fit anxiety |
| Audit reminder block | Old practice | — | Removed by the script when empty |
| Fixed block + Calendly | — | [skill] | — |

#### Email 4 (188 words)

```text
السلام عليكم فريق E'TRE،

هذي آخر رسالة مني، وحبيت أختصر لكم كل شي:
- **شفنا:** براند بهوية واضحة، كولكشنز لها قصة، و117 ألف متابعة، ومتجر جاهز يستقبل الطلبات.
- **جهزنا:** خطة حملات ترجّع قطعكم قدام جمهوركم، وتوصلها لعميلات جدد في الكويت والخليج.
- **سويناها قبل:** براند أزياء من 100 ألف لـ 400 ألف ريال شهريًا، وبراند ثاني 500 ألف ريال بنفس الميزانية.

والتوقيت الحين مهم: الجمعة البيضاء آخر نوفمبر، وبعدها رمضان بعد كم شهر. وأنتم نزلتوا كولكشن رمضان سنتين ورا بعض. الحملات تحتاج كم أسبوع تجهيز وتجربة قبل هالمواسم، عشان تكون جاهزة وتبيع وقت الذروة بدل ما تبدأ متأخر.

والفيديو المخصص اللي سجلته عن E'TRE لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين نبدأ، هذا رابط الاستشارة المجانية:
https://calendly.com/brandgrowthagency1-info/30min

ولو التوقيت مو مناسب لكم الحين، ما في أي مشكلة، وأتمنى لـ E'TRE كل التوفيق. وإذا احتجتوا أي شي مستقبلًا أنا موجود.

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «هذي آخر رسالة مني» | Signals the end | — | Last-chance framing without pressure |
| «**شفنا** / **جهزنا** / **سويناها قبل**» | Summary in 3 bullets | Facts from emails 1–3 + P1/P2 | Lets a skimmer get the whole pitch in 3 lines |
| «الجمعة البيضاء آخر نوفمبر… رمضان… نزلتوا كولكشن رمضان سنتين ورا بعض» | Real timing | Season calendar + their Instagram history | Urgency based on their own behaviour, not an invented deadline |
| «ولو التوقيت مو مناسب… أتمنى لـ E'TRE كل التوفيق» | Gentle exit | — | Leaves the door open; `templates` notes exits draw replies even from decliners |

**DM** [batch-etre]:

```text
السلام عليكم فريق E'TRE، أرسلت لكم إيميل على etre.kw@gmail.com. عجبتني وايد The Oasis Set وفكرة الكولكشنز اللي لها قصة، ولاحظت إن التفاعل على آخر البوستات أقل بوايد من حجم جمهوركم (117 ألف)، وهذا شي نقدر نعالجه بالإعلانات. سجلت لكم فيديو مخصص فيه خطة لـ E'TRE، ونشتغل بدون أي دفع قبل النتائج. تبون أرسله لكم هنا؟
عمرو | Brand Growth
```

The DM has one observation (the engagement gap), the video and offer in one line, and a yes/no question. It has no links [skill].

---

### Example B — ARONAH (Kuwait, requested brand below ICP)

**Batch row** [batch-aronah]:

- Subject: «GOLDEN يستاهل يلمع أطول» (`name`)
- ads: `active: 1 (since 2026-09-29, 10% off) | past bursts Nov 2025, Jun–Jul 2026, Aug 2026`
- note: `REQUESTED (6.4K followers < ICP) | KW | 6,401 | general (contact page) | last IG post 2026-05-28 | audit: done`

**Outcome [PROVEN, sheet]:** `DONE`, 2 opens, no reply. The audit for this brand exists as `audit-aronah` (overall score 58/100).

This example shows the **advertiser** path: the Ads Library showed short bursts, so the first opportunity is about consistency, not about starting ads.

#### Email 1 (378 words)

```text
السلام عليكم، حياك الله فريق ARONAH

كنت أراجع ARONAH اليوم، وأكثر شي لفتني كولكشن GOLDEN باللمعة المعدنية اللي تلقط الضوء مع كل حركة، وقطعة مثل DIVINE بالكورسيه المدمج والدرابيه الناعم. وعجبني إن كل قطعة تنفصل على الطلب، وفيه خيار مقاس مخصص. واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.

وبعد ما درست حسابكم وموقعكم، أشوف إن فيه إمكانية نمو كبيرة لـ ARONAH خلال الـ3 شهور الجاية. عندكم متجر جاهز يشحن لكل العالم خلال أسبوع وبـ7 عملات، والـPixel حق ميتا مركب في الموقع، يعني الأساس موجود.

ولاحظت كم فرصة ممكن تضيف لكم نمو واضح:
1. **الحملات المدفوعة:** شفت في مكتبة إعلانات ميتا إن إعلاناتكم تشتغل على فترات قصيرة، كم يوم آخر نوفمبر، وقرابة أسبوعين بين يونيو ويوليو، و4 أيام في أغسطس، وآخرها إعلان بخصم 10% بدأ في 29 سبتمبر. الحملات اللي تشتغل بشكل مستمر وتجرب أكثر من فكرة، وترجّع اللي زاروا الموقع وما اشتروا، تبني مبيعات ثابتة بدل دفعات متقطعة.
2. **المحتوى:** الريلز حقكم فخمة، وهايلايت BTS فيه مادة حلوة. بس آخر بوست على الحساب من 28 مايو، واللي يوصلون من الإعلان يشوفون حساب هادي. محتوى منتظم للقطعة وهي ملبوسة، مع لمسة من ورا الكواليس، يخلي الإعلان يكمل شغله على الحساب.
3. **الموقع:** "أحدث تشكيلة" في الصفحة الإنجليزية تعرض قطعتين بس، بينما الصفحة العربية تعرض GOLDEN وOBSESSION وECLIPSE وغيرها. وبما إن القطع تنفصل على الطلب وما فيها استرجاع، إبراز جدول المقاسات وخيار المقاس المخصص يطمّن العميلة قبل ما تدفع 160 دينار.

وهذي بالضبط النقاط اللي اشتغلنا عليها مع براندات أزياء مشابهة: براند زادت مبيعاته من **100 ألف ريال شهريًا لـ 400 ألف ريال شهريًا**، وكل ريال إعلان رجع أكثر من 9 ريال مبيعات. وبراند ثاني وصلت مبيعاته **500 ألف ريال بنفس الميزانية الإعلانية** اللي كان يصرفها.

وسجلت لكم فيديو مخصص عن ARONAH أقدر أرسله لكم مجانًا. للعلم، ما أسجل هالنوع من التحليل لكل براند، بس سجلته لأني فعلًا حاب أشتغل معكم. تبون أرسله لكم؟

ولأني واثق إني أقدر أحقق لكم نتائج قوية، جهزت لكم عرض خاص: نشتغل مع بعض بدون أي دفع قبل النتائج. أتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين، لكم استشارة مجانية 30 دقيقة أشرح لكم فيها الاستراتيجية اللي جهزناها لـ ARONAH. بس ردوا على هالإيميل وأرسل لكم الموعد اللي يناسبكم.

أو تواصلوا معي على الواتساب: +201013513319

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «كولكشن GOLDEN باللمعة المعدنية… DIVINE بالكورسيه المدمج والدرابيه الناعم» | Specific praise | Product pages + GOLDEN caption | Paraphrases their own caption («metallic glow…»), which flatters accurately |
| «كل قطعة تنفصل على الطلب، وفيه خيار مقاس مخصص» | Praise #3 | Product options | A business-model fact, not just looks |
| «يشحن لكل العالم خلال أسبوع وبـ7 عملات، والـPixel حق ميتا مركب» | Potential with facts | Shipping policy, currency switcher, page source | Shows the foundation exists, so growth is about ads |
| Opportunity 1 «كم يوم آخر نوفمبر، وقرابة أسبوعين بين يونيو ويوليو، و4 أيام في أغسطس… خصم 10% بدأ في 29 سبتمبر» | Ads: the burst pattern | Meta Ads Library (inactive + active) | Exact dates prove research and frame steady campaigns as the fix; no judgement of results |
| Opportunity 2 «آخر بوست على الحساب من 28 مايو» | Content | Instagram last post date | A dated fact; ad visitors who land on a quiet account is a believable problem |
| Opportunity 3 «"أحدث تشكيلة" في الصفحة الإنجليزية تعرض قطعتين بس… قبل ما تدفع 160 دينار» | Website | AR vs EN home pages; price | A bilingual check most agencies skip |
| Proof, fixed block, CTA | — | [skill] | — |

#### Email 2 (243 words)

```text
السلام عليكم فريق ARONAH،

تكملة لرسالتي السابقة، حبيت أوضح لكم بشكل بسيط كيف ممكن نشتغل على حملات ARONAH:

**1. التجهيز:** الـPixel موجود أصلًا في موقعكم، فنبدأ نتأكد إنه يسجل كل خطوة لين الدفع، عشان نعرف بالضبط كل إعلان كم طلب جاب. ونختار القطع اللي نبدأ فيها، مثل GOLDEN وDIVINE وOPAL.
**2. الإطلاق والتجربة:** نبدأ بمتابعينكم واللي زاروا الموقع، وبعدها عميلات جدد في الكويت والخليج. ونجرب كذا فكرة: فيديو القطعة وهي تتحرك، تفاصيل الخامة واللمعة، والإطلالة كاملة في مناسبة.
**3. التكبير:** نزيد الصرف على اللي أثبت إنه يبيع، ونرجّع اللي شافوا القطعة وما طلبوا، بدل ما يوقف الإعلان بعد كم يوم.

ولاحظت شي جديد: موقعكم يعرض الأسعار بالريال السعودي والقطري والإماراتي والعماني والبحريني، والتوصيل برّا الكويت خلال أسبوع. هذا يعني إن الإعلان يقدر يوصل لعميلة في الرياض أو الدوحة وتشوف السعر بعملتها من أول صفحة، وهذي ميزة ما عند كل البراندات.

[[AUDIT]]وجهزت لكم تحليل مكتوب كامل لموقع byaronah.com، فيه كل ملاحظاتي واقتراحاتي على الموقع، مجانًا وبدون أي التزام:
{{AUDIT_LINK}}[[/AUDIT]]

وهذا فيديو أقل من 4 دقايق أوريكم فيه نتائج حققناها وطريقة شغلنا:
https://www.loom.com/share/988db4a789ec445096916a37a8c8b249

والفيديو المخصص اللي سجلته عن ARONAH لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين نتكلم عن الخطة بالتفصيل، هذا رابط الاستشارة المجانية (30 دقيقة):
https://calendly.com/brandgrowthagency1-info/30min

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «الـPixel موجود أصلًا… نتأكد إنه يسجل كل خطوة لين الدفع» | Stage 1 built on their setup | Pixel found in source | Starts from what they have |
| «بدل ما يوقف الإعلان بعد كم يوم» | Stage 3 | Burst pattern | Repeats the main insight from email 1 |
| «موقعكم يعرض الأسعار بالريال السعودي والقطري…» | New observation | Currency switcher | Turns a feature into a reason to target Riyadh and Doha |

#### Email 3 (222 words)

```text
السلام عليكم فريق ARONAH،

أعرف إن أي براند قبل ما يبدأ مع وكالة يكون عنده أسئلة طبيعية، فحبيت أجاوب على أكثرها تكرارًا:

**الميزانية:** الميزانية نحددها معكم حسب أهدافكم، ونركز الصرف على الإعلانات اللي تجيب مبيعات.
**هوية البراند:** الإعلانات تنبني من هويتكم ومحتواكم، وكل شي يمر عليكم قبل ما ينزل. وهوية ARONAH الفخمة والهادية نقطة قوة نبني عليها، مو شي نغيره.
**الوقت:** نتولى الحملات بالكامل، ويوصلكم تقرير واضح بالمبيعات، بدون ما تشيلون هم الإعلانات.

وهذي نصيحة مجانية سواء اشتغلنا مع بعض أو لا: في بعض إعلاناتكم السابقة اللي فيها رابط الموقع، الوصف اللي يطلع تحت الإعلان كان "Select options This product has multiple variants…". هذا نص تلقائي من المتجر يطلع لما صفحة المنتج ما لها وصف مخصص للمشاركة. لو كتبتوا لكل قطعة سطر قصير يوصفها، الإعلان والرابط لما ينرسل في الواتساب بيطلعون بشكل أرتب ويليق بمستوى البراند.

[[AUDIT]]ولو ما مداكم تشوفون التحليل المكتوب لموقعكم، هذا رابطه مرة ثانية، وفيه تفاصيل أكثر عن صفحات المنتجات والمقاسات وغيرها:
{{AUDIT_LINK}}[[/AUDIT]]

والفيديو المخصص اللي سجلته عن ARONAH لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

وتقدرون تحجزون الاستشارة المجانية من هنا:
https://calendly.com/brandgrowthagency1-info/30min

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «"Select options This product has multiple variants…"» | Free tip | Ad link description in the Ads Library | A tiny, embarrassing-but-fixable detail, delivered as help ("ويليق بمستوى البراند") |

#### Email 4 (211 words)

```text
السلام عليكم فريق ARONAH،

هذي آخر رسالة مني، وحبيت أختصر لكم كل شي:
- **شفنا:** براند سهرة بقطع تنفصل على الطلب، ومتجر يشحن لكل العالم بـ7 عملات، والـPixel جاهز.
- **جهزنا:** خطة حملات مستمرة بدل الدفعات القصيرة، توصل قطعكم لعميلات جدد في الكويت والخليج وترجّع اللي زاروا الموقع.
- **سويناها قبل:** براند أزياء من 100 ألف لـ 400 ألف ريال شهريًا، وبراند ثاني 500 ألف ريال بنفس الميزانية.

والتوقيت الحين مهم: الجمعة البيضاء آخر نوفمبر، وأنتم أصلًا أعلنتوا فيها السنة اللي فاتت. وبعدها موسم الحفلات والأعراس في الشتاء، ورمضان بعد كم شهر. وبما إن قطعكم تنفصل على الطلب وتحتاج وقت، العميلة لازم تشوف القطعة وتطلبها بدري. الحملات تحتاج كم أسبوع تجهيز وتجربة، عشان تكون جاهزة وتبيع وقت الذروة بدل ما تبدأ متأخر.

والفيديو المخصص اللي سجلته عن ARONAH لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند، سجلته لأني فعلًا حاب أشتغل معكم.

وعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين نبدأ، هذا رابط الاستشارة المجانية:
https://calendly.com/brandgrowthagency1-info/30min

ولو التوقيت مو مناسب لكم الحين، ما في أي مشكلة، وأتمنى لـ ARONAH كل التوفيق. وإذا احتجتوا أي شي مستقبلًا أنا موجود.

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «وأنتم أصلًا أعلنتوا فيها السنة اللي فاتت» | Timing from their history | Nov 2025 ad burst | Their own past behaviour proves the season matters to them |
| «قطعكم تنفصل على الطلب وتحتاج وقت» | Why timing is earlier for them | Made-to-order model | Lead time makes "start now" logical, not pushy |

**DM:**

```text
السلام عليكم فريق ARONAH، أرسلت لكم إيميل على byarounah9@gmail.com. عجبني وايد كولكشن GOLDEN وقطعة DIVINE، ولاحظت إن إعلاناتكم تشتغل كم يوم وتوقف، وهذا شي نقدر نحوله لمبيعات ثابتة. سجلت لكم فيديو مخصص فيه خطة لـ ARONAH، ونشتغل بدون أي دفع قبل النتائج. تبون أرسله لكم هنا؟
عمرو | Brand Growth
```

---

### Example C — Niza Kids (Kuwait, requested kidswear brand) — got a reply after email 1

**Row** [sheet]:

- Subject: «أوتلت رمضان فاق توقعاتكم» (`story`)
- ads: `active: ~3 (since 2026-10, page 'Nizaa' / nizadesign.com)`
- note: `REQUESTED | KW | 10.4K | general email of parent brand Niza Design (nizadesign.com, linked from nizakids linktree) | kidswear (not ICP category)`
- Sender: mohamed@brandgrowthagency1.com

**Outcome [PROVEN, sheet]:** replied after **email 1** (`reply_after = 1`), so emails 2–4 were never sent. The script stops the sequence on any reply [v3.6]. Status `VIDEO_SENT`. The reply (Shaheen, in English) was:

> "Hi Amr, Thank you for reaching out and taking the time to review Niza Kids. Your observations are interesting, and I’d like to hear more about your proposed approach and performance-based offer. I’d be happy to arrange the free 30-minute consultation. Please send over the personalised video you ment…" *(the sheet keeps only the first 300 characters of a reply)*

#### Email 1 (359 words) — the email that got the reply

```text
السلام عليكم، حياك الله فريق Niza Kids

كنت أراجع Niza Kids، وأكثر شي لفتني تفاعل العملاء مع NIZA KIDS RAMADAN OUTLET اللي بدأ في 27 سبتمبر، لدرجة إنكم كتبتم إن الإقبال "فاق كل توقعاتنا" وزدتوا الكميات. وعجبني إن عندكم محل في الشويخ (EDGE) وبوث في 360، ودراريع القرقيعان اللي جهزتوها للموسم. واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.

وبعد ما درست حسابكم ومتجركم، أشوف إن فيه إمكانية نمو كبيرة لـNiza Kids خلال الـ3 شهور الجاية. عندكم 10.4 ألف متابعة، وبراند أم (Niza Design) عنده موقع جاهز، والطلب على الأوتلت واضح من الكومنتات والتفاعل. هذا يقول إن فيه جمهور جاهز يشتري لما يشوف العرض الصح.

ولاحظت كم فرصة ممكن تضيف لكم نمو واضح:
1. **الحملات المدفوعة:** شفت إن Niza Design بدأت إعلانات على ميتا في أكتوبر 2026 للأوتلت، ومنها إعلان للتوصيل للرياض. أشوف فرصة كبيرة في حملات خاصة بالأطفال بقطع وصور مخصصة لهم، بدل ما تكون جزء من إعلان عام.
2. **المحتوى:** البوستات اللي فيها قصة (مثل بوست زيادة الكميات في 7 أكتوبر) جابت تفاعل أعلى بوضوح من غيرها. فيديوهات قصيرة لأطفال لابسين القطع، أو أمهات يحكون تجربتهم، تعطي الإعلانات مادة قوية.
3. **رحلة الشراء:** البايو يقول "DM or Whatsapp for orders". توجيه العميلة لصفحة الأطفال في الموقع مع المقاسات (عندكم هايلايت SIZE CHART) يخلي الطلب أسرع، خصوصًا للعميلات الجايات من إعلان.

وهذي بالضبط النقاط اللي اشتغلنا عليها مع براندات أزياء: براند زادت مبيعاته من 100 ألف ريال شهريًا لـ400 ألف ريال شهريًا وكل ريال إعلان رجع أكثر من 9 ريال مبيعات، وبراند ثاني وصلت مبيعاته 500 ألف ريال بنفس الميزانية الإعلانية اللي كان يصرفها.

وسجلت لكم فيديو مخصص عن Niza Kids أقدر أرسله لكم مجانًا. للعلم، ما أسجل هالنوع من التحليل لكل براند، بس سجلته لأني فعلًا حاب أشتغل معكم. تبون أرسله لكم؟

ولأني واثق إني أقدر أحقق لكم نتائج قوية، جهزت لكم عرض خاص: نشتغل مع بعض بدون أي دفع قبل النتائج. أتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.

ولو حابين، لكم استشارة مجانية 30 دقيقة أشرح لكم فيها الاستراتيجية اللي جهزناها لـNiza Kids. بس ردوا على هالإيميل وأرسل لكم الموعد اللي يناسبكم.

أو تواصلوا معي على الواتساب: +201013513319

وشكرًا على وقتكم.
تحياتي،
عمرو | Brand Growth
```

| Line | Does | From | Why it works |
|---|---|---|---|
| «NIZA KIDS RAMADAN OUTLET اللي بدأ في 27 سبتمبر… "فاق كل توقعاتنا" وزدتوا الكميات» | Praise via their own success | Instagram posts (dated) | Quoting the owner's own boast is the strongest kind of specific praise; it is also the subject line (story style) |
| «محل في الشويخ (EDGE) وبوث في 360، ودراريع القرقيعان» | More real details | Highlights / posts | Local Kuwaiti details signal a Gulf-aware sender |
| «10.4 ألف متابعة، وبراند أم (Niza Design) عنده موقع جاهز» | Potential | IG + linktree → parent site | Honest about the small account; leans on the parent brand |
| Opportunity 1 «Niza Design بدأت إعلانات على ميتا في أكتوبر 2026… إعلان للتوصيل للرياض» | Ads: kids-specific campaigns | Ads Library (parent page "Nizaa") | Suggests separation from the parent's general ads, a precise idea |
| Opportunity 2 «بوست زيادة الكميات في 7 أكتوبر جاب تفاعل أعلى» | Content | Post engagement comparison | Dated evidence |
| Opportunity 3 «البايو يقول "DM or Whatsapp for orders"… هايلايت SIZE CHART» | Buying journey | Bio text + highlight | Uses their own assets for the fix |
| Proof + fixed block + 30-min consultation (no link) | — | [skill] | The reply asked for exactly these: "the personalised video" and "the free 30-minute consultation" |

**Why this one got a reply** **[OBSERVED, single case]:** the subject and the opening quote the brand's own words about its biggest recent win. The reply explicitly references the "performance-based offer" and "personalised video", which are the two fixed-block promises.

**Emails 2–4 (written but never sent):** 210 / 191 / 194 words. They follow the same pattern:

- Email 2: plan + Gergean season.
- Email 3: repeat purchase by mothers + a free WhatsApp broadcast tip.
- Email 4: Ramadan 2027 timing.

The full texts are in the sheet row.

**DM:**

```text
هلا فريق Niza Kids، أرسلت لكم إيميل على nizadesignkw@gmail.com. لفتني إقبال العملاء على Ramadan Outlet لدرجة إنكم زدتوا الكميات، وأشوف فرصة كبيرة لحملات خاصة بالأطفال. سجلت لكم فيديو مخصص عن البراند، ونشتغل بدون أي دفع قبل النتائج. تبون أرسله لكم هنا؟ عمرو | Brand Growth
```

---

### Reply-handling example 1 — "Is this AI?" (LAROPA ABAYA, Saudi Arabia)

**Their reply** [sheet; replied after email 4]:

> «اهلا استاذ عمرو .. ممكن نفكر نشتغل معاك لو كان العرض مجهود شخصي مو باستخدام الـ AI ، حاليا غيو مهتمين بعذا النوع من العروض وشكرا»

**Template used: §6 "رد على العرض شغل AI"** [templates]. It does not deny using automation (forbidden by ops rule 5). It splits the work into what the team does itself and what is automated, then offers proof of a human: a video in Amr's own voice, or a 15-minute call. It closes with respect for their decision.

> هلا فيك، وأشكرك على صراحتك، وملاحظتك في محلها.
>
> **اللي يسويه فريقنا بنفسه:** دراسة البراند والسوق، ومراجعة كل ملاحظة قبل ما توصلكم، وبناء العرض والخطة المناسبة لكل براند، وبعدها تنفيذ الحملات وإدارتها يوم بيوم ومتابعة النتائج.
>
> **اللي نستخدم فيه الأتمتة:** الأمور الروتينية بس، مثل جدولة الإرسال والمتابعة والتنظيم.
>
> … وعشان تحكمون بأنفسكم، يسعدني أسجل لكم فيديو بصوتي عن البراند، أو نجلس مكالمة قصيرة 15 دقيقة.
>
> ولو الوقت مو مناسب الحين، أحترم قراركم تمامًا، وبابنا مفتوح لكم متى ما حبيتوا.

**Result:** status still `REPLIED` in the sheet. No later outcome is recorded (§12).

### Reply-handling example 2 — "Contact us on Instagram" (MY SEASON, Kuwait)

**Their reply** [sheet; replied after email 4, on 2026-12-01]:

> «وعليكم السلام ممكن التواصل عن طريق الإنستقرام»

**Template used: §10 "البراند طلب التواصل على انستجرام"** [templates], filled with MY SEASON's research from email 1:

- the February reel with 1,600+ likes vs recent posts at 15–17 likes;
- the home page showing "Unable to load this page".

**First DM:**

> السلام عليكم فريق ماي سيزن، حياكم الله 🌸 أنا عمرو من Brand Growth، وصلني ردكم على الإيميل، وحبيت أكمل معكم هنا زي ما طلبتوا. …تفضلون أرسل لكم هنا فيديو قصير أشرح فيه الفرص اللي شفتها، ولا نسوي مكالمة قصيرة في الوقت اللي يناسبكم؟

**Follow-up after no answer.** It follows the `templates` rule "the second follow-up must carry new value". It adds the Ramadan timing, makes the reel the first ad idea, and pushes to a meeting with Calendly. It lets them choose the time (`templates`, "خلي العميل يحدد الميعاد"):

> **رمضان يبدأ تقريبًا 8 فبراير، يعني باقي أقل من شهرين ونص.** … ريل فبراير اللي جاب أكثر من 1,600 لايك. نفس الأسلوب ممكن يصير أول إعلان لمجموعة رمضان. … حاب أشرح لكم الفكرة كاملة في اجتماع قصير 20 دقيقة أونلاين… https://calendly.com/brandgrowthagency1-info/30min … أو قولوا لي اليوم والساعة اللي تناسبكم.

**Lesson [OBSERVED].** MY SEASON also received the automated case-study email **after** replying. The sequence-reply check ran hourly, while sending ran every 15 minutes. This was fixed in v3.5 by checking the thread for a reply right before every follow-up and case study [ops §3, v3.6 `findReply_`]. See also the case-study ⚠️ in §8.


---

## 6. How to write like Amr

### 6.1 Where the voice comes from

`amr-originals` holds the structure of the emails Amr used before the system. The kept elements:

- greeting + «حياك الله فريق»
- praise of the work
- 3-month scale potential
- "I noticed an opportunity" (paid ads + UGC/PR)
- "we did this for similar brands"
- results video
- free custom video, "I don't record this for every brand"
- no payment before results
- 30-minute consultation + WhatsApp

**Explicitly not kept** [amr-originals, skill]:

- the Egyptian dialect;
- claims that cannot be verified (LTV, tools, competitors);
- promised multiples.

The intended voice is friendly, confident, value-giving and risk-removing [skill].

### 6.2 Style fingerprint [derived from skill + the worked examples]

**Sentence patterns**

- First-person observer verbs: «كنت أراجع…»، «لفتني…»، «لاحظت…»، «شفت في مكتبة إعلانات ميتا…».
- "X, and this means Y": «…وهذا يعني إن الإعلان يقدر يوصل لعميلة في الرياض».
- Owner-benefit endings: «…تطمّن العميلة وتسهّل قرار الشراء».
- Contrast with numbers: «عشرات اللايكات… أقل بوايد من حجم جمهوركم».

**Rhythm**

- 1–3 sentence paragraphs.
- One numbered list per email.
- Bold labels at the start of list items (**الحملات المدفوعة:**, **التجهيز:**).
- The fixed block always sits near the end, just before the CTA.

**Signature moves**

1. Name a real piece or collection in the first two lines.
2. Quote the brand's own words (caption, bio, announcement).
3. Give a dated fact instead of a vague one.
4. A free tip "whether we work together or not".
5. A three-word summary skeleton in email 4: شفنا / جهزنا / سويناها قبل.
6. A soft exit that leaves the door open.

**Do / Don't**

| Do | Don't | Source |
|---|---|---|
| Specific praise from what you saw | "عجبنا شغلكم" style praise | skill |
| Frame gaps as opportunities | State hidden facts ("ما عندكم LTV") | skill |
| Exact approved results | "3×", durations, client names | skill |
| Real season/launch timing | "Offer ends soon" | skill |
| Owner language | Marketing jargon (ROAS, retargeting) | skill |
| Full dates | أمس / اليوم / الأسبوع الجاي | skill, tasks |
| Let the client choose the meeting time | Impose fixed days | templates |
| New value in every follow-up | "Did you get my email?" | templates |
| Say the team does strategy and execution | Say "we don't use AI" | ops rule 5 |
| No links in email 1 | Calendly or Loom in email 1 | skill |

### 6.3 Quality checklist before approval [skill "Checklist", plus later rules from tasks/ops]

- [ ] Website + Instagram + Meta Ads Library checked (TikTok if linked)?
- [ ] Praise is specific? The 3 opportunities have evidence, and ads come first?
- [ ] No claim about anything invisible from outside? No promised multiples? Proof numbers exactly P1/P2?
- [ ] Video + offer block in all four emails? Results video in email 2?
- [ ] Email 3 uses only the approved concern answers?
- [ ] No `[[AUDIT]]` blocks for new brands; one written-audit offer line in email 2 or 3 if they have a site [tasks]?
- [ ] Fully Gulf Arabic? Email 1 has no link? Calendly in emails 2–4?
- [ ] Email published by the brand (not guessed)? `CHECK EMAIL` if its domain differs from the site?
- [ ] `dm`, `subject_style`, `country`, `ads`, `note` filled?
- [ ] No relative dates?
- [ ] Each email answers its question and adds one new observation?
- [ ] Brand-name test: with the name removed, would this still fit another brand? If yes, rewrite.

### 6.4 Ready-to-use prompt template

```text
You write a 4-email cold outreach sequence + 1 Instagram DM for Brand Growth, a performance-marketing
agency (Meta, TikTok, Snapchat ads) for Gulf fashion brands. Write as Amr, the founder, in polite Gulf
Arabic (حياك الله، وايد، لفتني، حاب، الحين). Never Egyptian forms.

RESEARCH NOTES (use ONLY these facts; anything not here must not appear as a fact):
- Brand: {brand} | Country: {country} | Instagram: {handle}, {followers} followers, last post {date}
- Website: {domain} | Platform: {Shopify/Salla/Zid/…} | Price range: {…} | Shipping/returns: {…}
- 2–3 praise facts (named pieces/collections, quotes from their own captions, with dates): {…}
- Meta Ads Library: {active N since YYYY-MM-DD / past bursts with dates / none found}
- Content facts (top post + likes + date, recent posts' likes, highlights): {…}
- Website facts (product page, policies, banners, pixels, AR/EN differences): {…}
- 3 extra fresh observations for emails 2–4: {…}
- Real timing (season / national day / Ramadan / a launch they announced, with date): {…}

STRUCTURE
Email 1 (250–400 words, NO links at all): «السلام عليكم، حياك الله فريق {brand}» → «كنت أراجع {brand}، وأكثر شي لفتني…»
(2–3 specific praise facts) → «واضح إن فيه شغل حقيقي ورا بناء البراند بهالشكل.» → «وبعد ما درست حسابكم وموقعكم، أشوف إن
فيه إمكانية نمو كبيرة لـ{brand} خلال الـ3 شهور الجاية.» + one sentence with a real number → «ولاحظت كم فرصة ممكن تضيف لكم نمو واضح:»
1. **الحملات المدفوعة:** (from the Ads Library; never judge their results; if none found, phrase as an opportunity)
2. **المحتوى:** 3. **الموقع:** (each with evidence + benefit to the customer)
→ PROOF block → VIDEO+OFFER block (email-1 form) → «ولو حابين، لكم استشارة مجانية 30 دقيقة أشرح لكم فيها
الاستراتيجية اللي جهزناها لـ{brand}. بس ردوا على هالإيميل وأرسل لكم الموعد اللي يناسبكم.» → «أو تواصلوا معي على
الواتساب: +201013513319» → «وشكرًا على وقتكم.\nتحياتي،\nعمرو | Brand Growth»
Email 2 (250–350): «السلام عليكم فريق {brand}،» «تكملة لرسالتي السابقة…» → 3-stage plan (**التجهيز** / **الإطلاق والتجربة** /
**التكبير**) using their real pieces and markets → «ولاحظت شي جديد:» + new observation → (if website) «ولو حابين، ردوا على
هالإيميل وأرسل لكم تحليل مكتوب كامل لموقعكم مجانًا.» → «وهذا فيديو قصير أوريكم فيه نتائج حققناها وطريقة شغلنا:\n
https://www.loom.com/share/6d69ea4ee21d4425b1d1c4927251d677» → VIDEO+OFFER reminder → Calendly
https://calendly.com/brandgrowthagency1-info/30min → WhatsApp → signature
Email 3 (250–350): natural questions → the 3 APPROVED answers verbatim (budget / identity / time) → «وهذي نصيحة مجانية
سواء اشتغلنا مع بعض أو لا:» + new observation as a fix → VIDEO+OFFER reminder → Calendly → signature
Email 4 (200–300): «هذي آخر رسالة مني…» → **شفنا:** / **جهزنا:** / **سويناها قبل:** (P1/P2 short) → real timing
→ VIDEO+OFFER reminder → Calendly → «ولو التوقيت مو مناسب لكم الحين، ما في أي مشكلة…» → signature
DM (40–70 words, no links): greeting + «أرسلت لكم إيميل على {email}» + one observation + video ready + no payment before
results + «تبون أرسله لكم هنا؟» + «عمرو | Brand Growth»

FIXED BLOCKS (copy exactly):
PROOF: «وهذي بالضبط النقاط اللي اشتغلنا عليها مع براندات أزياء مشابهة: براند زادت مبيعاته من **100 ألف ريال شهريًا لـ
400 ألف ريال شهريًا**، وكل ريال إعلان رجع أكثر من 9 ريال مبيعات. وبراند ثاني وصلت مبيعاته **500 ألف ريال بنفس
الميزانية الإعلانية** اللي كان يصرفها.»
VIDEO+OFFER (email 1): «وسجلت لكم فيديو مخصص عن {brand} أقدر أرسله لكم مجانًا. للعلم، ما أسجل هالنوع من التحليل لكل
براند، بس سجلته لأني فعلًا حاب أشتغل معكم. تبون أرسله لكم؟\n\nولأني واثق إني أقدر أحقق لكم نتائج قوية، جهزت لكم عرض
خاص: نشتغل مع بعض بدون أي دفع قبل النتائج. أتعابنا تكون نسبة من النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا
يكون من نجاحكم.»
VIDEO+OFFER (emails 2–4): «والفيديو المخصص اللي سجلته عن {brand} لسه جاهز، وأرسله لكم مجانًا. وهو مو شي أسويه لكل براند،
سجلته لأني فعلًا حاب أشتغل معكم.\n\nوعرضنا لكم لسه قائم: نشتغل مع بعض بدون أي دفع قبل النتائج، وأتعابنا تكون نسبة من
النتائج فقط، عشان ما يكون عليكم أي مخاطرة، ونجاحنا يكون من نجاحكم.»
APPROVED ANSWERS: **الميزانية:** الميزانية نحددها معكم حسب أهدافكم، ونركز الصرف على الإعلانات اللي تجيب مبيعات.
**هوية البراند:** الإعلانات تنبني من هويتكم ومحتواكم، وكل شي يمر عليكم قبل ما ينزل. **الوقت:** نتولى الحملات بالكامل،
ويوصلكم تقرير واضح بالمبيعات، بدون ما تشيلون هم الإعلانات.

HARD RULES: no invented facts or numbers; no multiples or forecasts; no relative dates; no "مجاني/حصري/مضمون" in the
subject; plain text (paragraphs separated by blank lines, **bold** allowed, "1. " lists, full URLs).

ALSO OUTPUT: 7 subject lines (2–7 words), one per style: name, number, value, story, observation, question, timing.
Mark one as Recommended, prefer timing when a real season is near.
Return JSON: {"brand","email","subject","subject_style","email_1","email_2","email_3","email_4","dm","instagram",
"website","country","ads","audit_link":"","video_link":"","note"}
```

---

## 7. Reply handling

### 7.1 Rules that apply to every reply

- **Any reply stops the sequence automatically.** The script checks threads hourly 08:00–22:00 [v3.6 `runHourly`]. Since v3.5 it also checks right before every follow-up and every case-study email [v3.6 `findReply_`; ops §3].
- The script classifies the reply as `WANTS_VIDEO`, `REPLIED`, `NOT_INTERESTED` or `BOUNCED`. It colours the row, writes the first 300 characters to `reply` and records `reply_after` (which email the reply followed). It emails Amr an alert naming the sender address to reply from [v3.6 `processReplies_`].
- ⚠️ **The classification is unreliable — read the reply before acting** [workflow stage 8; ops §9]. The `WANTS_VIDEO` regex matches very broad words such as «تمام», «حياك», «ok», «نعم» [v3.6 `RX_VIDEO`]. LyalClothing politely declined (they have an agency) and was labelled `WANTS_VIDEO`.
- **Reply in the same thread, from the same sender address that started it** [templates header; v3.6 alert text]. Gulf dialect.
- **Respond the same day** [workflow, daily routine].
- To stop all automated messages to a brand (deal in progress, WhatsApp conversation), colour its row red [workflow stage 7/10; ops table].

### 7.2 The 11 templates [templates]

| # | Template | When to use | Real case |
|---|---|---|---|
| 1 | Case-study email | Automatic, after the sequence ends (§8) | — |
| 2 | Custom video after the conversation stalled | You reached a meeting step on WhatsApp, then silence | Pattern By Wadha, thedaily [overview, videos table] |
| 3 | After they asked for the video and set a time | Send the video + let them pick the slot | Lajour [workflow] |
| 4 | Confirming the meeting day | They proposed a day; ask hour + Meet/Zoom, or send Calendly | Lajour (25 Nov) [metrics] |
| 5 | Follow-up after an agreed meeting with no reply | Add new value tied to their season and prices | Lajour "Ramadan box" idea [workflow stage 9] |
| 6 | "Is this AI?" | Objection about automation | LAROPA [§5] |
| 7 | "We already have an agency" | Polite decline; offer a free second opinion later | LyalClothing |
| 8 | "Message us on WhatsApp", then no WhatsApp answer | Return to email with two numbered options | Shim, Lusin, Velvet, ARKN [workflow] |
| 9 | Pre-season follow-up | A season is close; propose a short plan + 20-minute call | Black Friday example |
| 10 | They asked to continue on Instagram | DM from the brand account; start by acknowledging their reply | MY SEASON [§5] |
| 11 | First email to a big brand (NICOLI style) | Large brand with visible errors; no praise opener; one-market trial | NICOLI [workflow] |

**Writing lessons from replies** [templates, "نصايح كتابة اتعلمناها"] **[OBSERVED]**:

- «قولوا لي عشان ما أزعجكم» at the end draws replies even from decliners.
- One-character answers («1 أو 2؟») are easier on WhatsApp.
- Let the client choose the meeting time.
- Don't say a plan is ready unless it will be.
- Two consecutive follow-ups: the second must carry new value.

### 7.3 Specific rules

- **Video requests** [workflow stage 8; v3.6]: record a custom Loom quickly and paste its URL into `video_link`. Within an hour the script replies in the thread with the `VIDEO_EMAIL` text and sets `VIDEO_SENT`. If the brand already got a custom video before replying (`CUSTOM_VIDEO` note, reply after email ≥ 2), the script does not resend it.
- **Phone numbers** [workflow; templates §8]: call or WhatsApp the same day. Save the number with the country code (+966 SA, +965 KW, +974 QA).
- **Company or price questions** (THE MATCH asked for the legal company name and country; SWSN asked for packages and prices) [metrics; workflow]: give a clear answer + propose a call. **Gap:** no file contains the approved company legal name, country or price structure (§12).
- **Objections**: AI → template 6; agency → template 7; "not now" (Shovel Roaster) → leave the door open [workflow].
- **Meeting booking** [workflow stage 9]:
  - Log the deal in HQ → "meeting set".
  - Prepare the brand summary and these questions: boutique vs online share? advertised before? best-selling pieces? average order? who makes content? goal?
  - Let the client choose the time on Calendly. Mind the time zones: SA/KW/QA are 1 hour ahead of Egypt, UAE 2 hours.
- **After a deal** [workflow stage 10]: move to "client" in HQ and colour the row red.
- **Stopping follow-up**: automatic on any reply. Also write `REPLIED` in `status` if the brand answered on Instagram or WhatsApp, so emails stop [skill DM section; ops table].

---

## 8. Sending operations (Apps Script v3.6)

### 8.1 Triggers [overview; v3.6]

| Function | Schedule | Work |
|---|---|---|
| `runSend` | Every 15 min | Import `batch-*.json` from BG-Inbox (any hour) and mark BG-Requests. Then, 08:00–18:00 Riyadh Sun–Thu, send new brands + due follow-ups (`sendSequence_`), then case studies (`sendCaseStudies_`) |
| `runHourly` | Hourly, 08:00–22:00 | Import, mark requests, check replies, send ready videos |
| `runDaily` | 09:00 | Same + daily digest email to Amr + export `contacted.json` |
| `weeklyReport` | Sunday 10:00 | Reply rates by subject style, country, sender, ads; saves `stats.json` |

All day and hour checks use Asia/Riyadh time explicitly (`riyadhDay_`, `riyadhHour_`). This followed the time-zone bug [ops §1].

### 8.2 Approval flag

A row is eligible for email 1 only if:

- `approved` = `YES` (`AUTO_APPROVE: false`);
- `email` is not empty;
- `status` is empty;
- there is no `thread_id`.

Follow-ups need `status` `SENT_1..3`. Any other status stops sending [v3.6 `sendSequence_`].

### 8.3 Senders, rotation and warm-up [v3.6 CONFIG, `pickSender_`, `warmCap_`; overview]

- **Six senders**, all configured in Gmail → Settings → Accounts → *Send mail as* via Hostinger SMTP:
  - `CEO@` and `mohamed@brandgrowthagency1.com`;
  - `ceo@`, `mohamed@`, `amr@` and `team@brandgrowth1.com`.
- Before each run `checkAliases_` verifies the aliases. If one is missing, sending stops and Amr gets an email.
- The new domain brandgrowth1.com has SPF, DKIM, DMARC and MX verified [overview]. DMARC `p=quarantine` is planned for later [ops].
- **Rotation**: each new brand goes to the eligible sender with the fewest new brands today. A sender is eligible if it is under its warm-up cap and has not sent in the last `GAP_MINUTES` (15). The whole sequence, the video and the case study then go from the same sender.
- **Spacing**: one email per sender per 15-minute run; up to 20 new brands and 90 emails per run; 4-second pause between sends [v3.6].
- **Warm-up cap per sender per day** = `min(MAX, START + floor(days since first send / EVERY_DAYS) × STEP)`.
  - Default (old domain): START 8, STEP 1, EVERY_DAYS 2, MAX 10.
  - New domain: START 3, STEP 1, EVERY_DAYS 2, MAX 10.
- **Gmail limit**: about 100 emails per day for the whole account, whatever the number of senders [ops §11; overview]. Extra senders spread reputation but do not raise the limit. Raising it needs Google Workspace.

⚠️ **CONFLICT — warm-up numbers.** `skill` says each sender "starts at 5 new brands per day and rises to 10". `v3.6` uses START 8 for the old senders and START 3 for the new ones. `overview` describes the old senders as "10 new brands per day". The code is authoritative; the skill text is outdated.

### 8.4 Reply check before every follow-up [v3.6; ops §3]

`findReply_` scans the thread:

- any message from `mailer-daemon`/`postmaster` → bounce;
- any sender not in our own addresses → reply. A reply from a different address is tagged `[رد من إيميل تاني: …]`.

If found, the follow-up or case study is skipped and the hourly check classifies it. The check was added in v3.5 after MY SEASON (replied 09:26, case study sent 10:39).

### 8.5 Bounces and MX

- **Before email 1**: an MX lookup via `https://dns.google/resolve`, cached 6 hours. Free-mail domains skip it. `0 .` (null MX) counts as no mail. Failure → `ERROR: الدومين ده مالوش بريد (MX)` [v3.6 `hasMailServer_`].
- **After sending**: a bounce message in the thread → `BOUNCED`, orange-red row, no alert email [v3.6].
- **Health check**: warns if total bounces exceed 8% of sent [tasks].
- To retry a bounced brand with a new email: write the new email and clear `status`, `thread_id`, `step1_date`, `last_sent` [ops table].

### 8.6 Open tracking and its limits

- A 1×1 pixel served by the script's Web App (`TRACKING_URL`) is added to emails 2–4, the case study and the video email. **Email 1 has no pixel** (`TRACK_FIRST_EMAIL: false`) to protect inbox placement [v3.6; script-guide]. **[ASSUMED]**: not tested.
- Writes `opens`, `first_open` and `last_open` [script-guide].
- **Limits** [ops §8; workflow stage 6] **[OBSERVED]**:
  - Gmail and iPhone pre-load images, so an "open" may be automatic.
  - Amr opening the thread counts as the brand's open.
  - More honest signals: opens on non-sending days (Friday/Saturday), or opens of an old email without a new one arriving.
- Because email 1 is untracked, "opened" in §10 means *opened email 2 or later*.

### 8.7 The case-study message [v3.6 `CASE_STUDY`, `caseStudyQueue_`, `sendCaseStudies_`; templates §1]

- **What**: a reply in the old thread, from the same sender. It contains the 1M SAR result, the success-story video `https://www.loom.com/share/27671e2a26a64f5981b33fbb5319014b` shown as an inline thumbnail titled "Success Story - Watch Video", the offer, and a 20-minute Calendly ask.
- **When**: up to 10 per day (`PER_DAY`), only after new brands and follow-ups have used the 15-minute slot.
- **Order**:
  1. the `PRIORITY` email list;
  2. brands that opened (most recent `last_open` first);
  3. never-opened brands.
- **Excluded**:
  - already sent (`case_study` filled);
  - status empty, `BOUNCED`, `NOT_INTERESTED`, `ERROR`, or still `SENT_1..3`;
  - any red-shaded cell in the row (`isRedColor_`; the bounce colour `#F8CBAD` is not "red").
- **After sending**: the brand cell turns purple (`#D9C3F0`) and the date goes into `case_study`.

⚠️ **CONFLICT — who gets the case study.** `workflow` stage 7 says it goes to brands that finished the 4 emails without replying, plus replied brands Amr put in `PRIORITY`. The **code** excludes only the statuses listed above. So every `REPLIED`, `WANTS_VIDEO` and `VIDEO_SENT` brand is eligible unless its row is red. **[OBSERVED]**: MY SEASON (`REPLIED`) received it. Operators must colour a row red to protect an active conversation; the code is what runs.

### 8.8 Inline thumbnails [v3.6 `thumbBlob_`, `withInline_`; ops §4]

Loom links are rendered as a title plus a thumbnail. Since v3.6 the thumbnail is a JPG of about 55KB embedded as a `cid:` inline image, instead of Loom's remote GIF of about 900KB, which showed broken on Gmail mobile.

- Results video title: "Brand Growth Results - Watch Video".
- Custom videos: "<Brand> - Watch Video".

### 8.9 Daily schedule (Riyadh time) [ops; tasks]

| Time | What |
|---|---|
| 03:17 Sun–Fri | Resume task: finishes last night's batch if it got fewer than 8 |
| 08:00–18:00 Sun–Thu | Sending, every 15 minutes |
| 08:00–22:00 | Hourly reply check + videos |
| 09:00 | Daily digest email |
| 10:43 daily | Health-check task (report to Amr) |
| 21:47 Sat–Thu | Nightly batch (laptop must be on; built-in browser logged into Instagram) |
| 23:17 daily | HQ data refresh |
| Sun 10:00 | Weekly report |

### 8.10 Scheduled tasks [overview; tasks]

| Task | ID | Cron | Notes |
|---|---|---|---|
| Nightly batch | `trig_01MM4vxERi294Umxr2eGhJpM` | `CRON_TZ=Asia/Riyadh 47 21 * * 0-4,6` | Device-bound (needs the laptop) |
| Resume | `trig_01PKRcQ5NnUqwZ8gobCdY4sy` | `… 17 3 * * 0-5` | Counts only parts created after 18:00 |
| Health check | `trig_01MWgRPZgY6urPzDNXo69TU1` | `… 43 10 * * *` | May only re-enable the batch tasks and fire the resume task |
| HQ refresh | `trig_01AyaNRZL6AErFiYvwDcnQk1` | `… 17 23 * * *` | Cloud; rebuilds `leads.json` with `build_leads.py` |

**[OBSERVED]** A batch run fired from chat runs in the cloud, with no Instagram access. Use *Run now* in the desktop app instead [ops §6].

**[OBSERVED]** On 29 Nov the nightly batch stopped after 50 seconds: parts made by a manual run after 18:00 counted toward the night's 8. A fix (count only parts after 21:30) is proposed but not applied [ops §5].

---

## 9. Data schema

### 9.1 Leads sheet / CSV columns [script-guide; v3.6 `COL`; tasks]

| Col | Name | Meaning | Written by | Allowed values / format |
|---|---|---|---|---|
| A | `brand` | Brand name only | Batch | Text |
| B | `email` | Recipient | Batch / Amr | Published email; empty = needs email (orange row) |
| C | `subject` | Recommended subject | Batch | 2–7 words |
| D–G | `email_1`…`email_4` | Bodies | Batch | Plain text, `**bold**`, `1. ` lists, full URLs. Optional `{{VIDEO_LINK}}`, `[[AUDIT]]…{{AUDIT_LINK}}[[/AUDIT]]` |
| H | `audit_link` | Website audit URL | Batch (replied brands only now) | URL or empty (empty removes `[[AUDIT]]` blocks) |
| I | `video_link` | Custom video | Amr / batch (custom video) | Loom/YouTube URL or empty |
| J | `status` | Sequence state | Script | See 9.2 |
| K | `step1_date` | Date email 1 was sent | Script | Date (Riyadh) |
| L | `thread_id` | Gmail thread | Script | Id |
| M | `last_sent` | Last email/video/case study | Script | Date |
| N | `opens` | Pixel loads | Script | Integer |
| O, P | `first_open`, `last_open` | — | Script | Date |
| Q | `reply` | First 300 chars of the reply | Script | Text; `Bounce: الإيميل ما وصل` for bounces |
| R | `lead_id` | Tracking id | Script | Hex |
| S | `note` | Flags + context | Batch | `CUSTOM_VIDEO`, `CHECK EMAIL: <why>`, `REQUESTED`, `NEEDS_EMAIL`, then country, followers, email source. Script may write `خطأ في إرسال الفيديو: …` |
| T | `approved` | Approval gate | **Amr** | `YES` or empty |
| U | `instagram` | Handle | Batch | `@handle` |
| V | `website` | Domain | Batch | `domain.com` or empty |
| W | `sender` | Sending address | Script | One of the 6 senders |
| X | `dm` | Instagram/WhatsApp DM | Batch | 40–70 words, no links |
| Y | `dm_sent` | DM sent by hand | **Amr** | `YES` or empty |
| Z | `subject_style` | Subject style | Batch | `name, number, value, story, observation, question, timing` |
| AA | `country` | Market | Batch | `SA, QA, KW, AE, OM, BH, EG, …` (ISO-2; the sheet also has `GCC`, `EU`, `unknown`) |
| AB | `ads` | Ads Library result | Batch | `active: N (since YYYY-MM[-DD])`, `none found …`, `unknown` |
| AC | `reply_after` | Email the reply followed | Script | `1`–`3` from `SENT_n`; `4` if status was `DONE` (see ⚠️ below) |
| AD | `case_study` | Date case study sent | Script | Date, or `ERROR: …` |

⚠️ `reply_after = 4` is written for any reply that arrives once the status is `DONE`, including replies to the **case-study email** [v3.6]. The two cannot be told apart in the data.

### 9.2 Status values [v3.6; script-guide]

| Status | Meaning | Row colour |
|---|---|---|
| *(empty)* | Imported, not started (waiting for `YES` or for a sender slot) | Light blue (waiting for approval) / orange (no email) [script-guide] |
| `SENT_1`, `SENT_2`, `SENT_3` | Email n sent; next is due at day 3 / 7 / 12 | — |
| `DONE` | All 4 sent, no reply | — |
| `REPLIED` | Replied (question, number, other) | Blue `#DDEBF7` |
| `WANTS_VIDEO` | Reply matched video/yes words | Light yellow `#FFF2CC` |
| `VIDEO_SENT` | Custom video sent by the script | Green `#E2EFDA` |
| `NOT_INTERESTED` | Reply matched decline words | Grey `#EDEDED` |
| `BOUNCED` | Bounce in thread | Orange-red `#F8CBAD` |
| `ERROR: <message>` | `missing subject/email_1`, `invalid email`, MX failure, `empty email_n`, or a send exception | — |
| Brand cell purple `#D9C3F0` | Case study sent | — |
| Row red (set by Amr) | Never send a case study | — |

### 9.3 Other files [overview]

In `BG-Inbox`:

- `batch-*.json` — rows as above;
- `needs-email-<date>.json` — `{"links":[…]}`;
- `skipped-<date>.json` — `{"items":[{"link","reason"}]}`;
- `reply-audits-<date>.json`;
- `contacted.json` — everyone emailed;
- `stats.json` — weekly report figures.

`BG-Requests` sheet: A link | B email | C note/video | D status.

HQ data: `leads.json` built by `build_leads.py`, with an Arabic `stage` derived from `status` [hq; tasks].

---

## 10. Measured results and lessons

### 10.1 Totals [PROVEN, sheet 2026-12-05]

| Metric | 2026-12-05 | 2026-11-30 [metrics] |
|---|---|---|
| Rows in sheet | 666 | 603 |
| Brands emailed (have `step1_date`/`thread_id`) | 632 | 572 |
| Opened email 2+ at least once | 202 (32%) | 186 (~33%) |
| Replied (REPLIED / WANTS_VIDEO / VIDEO_SENT / NOT_INTERESTED) | 21 (3.3%) | 20 (~3.5%) |
| Bounced | 38 (6.0%) | 30 (~5%) |
| `ERROR` | 8 | 8 |
| `DONE` | 459 | 441 |
| Still in sequence (`SENT_1..3`) | 114 | 81 |
| Case-study emails sent | 96 | 59 |
| Approved but not yet started | 17 | — |

Meetings booked or held: **Dana Treasures** (24 Nov) and **Lajour** (25 Nov) [metrics]. **No closed client is recorded in any file** (§12).

### 10.2 By country [PROVEN]

| Country | Sent | Replies | Rate | Bounced | Opened |
|---|---|---|---|---|---|
| SA | 253 | 13 | 5.1% | 20 | 74 |
| QA | 83 | 4 | 4.8% | 2 | 35 |
| KW | 196 | 4 | 2.0% | 11 | 62 |
| AE | 63 | 0 | 0% | 4 | 19 |
| OM | 11 | 0 | 0% | 0 | 2 |
| BH | 10 | 0 | 0% | 0 | 3 |
| Others (12 values, mostly requests) | 16 | 0 | 0% | 1 | — |

The older snapshot [metrics, 29 Nov] gave SA 5.6%, QA 5.1%, KW 1.8%, UAE 0/54. The ranking is unchanged: **SA ≈ QA > KW**, and the UAE is still at zero.

### 10.3 By subject style [PROVEN, weak samples] — see §4.2

| Style | Sent | Replies | Rate |
|---|---|---|---|
| timing | 166 | 9 | 5.4% |
| value | 82 | 3 | 3.7% |
| number | 148 | 5 | 3.4% |
| question | 78 | 2 | 2.6% |
| name | 43 | 1 | 2.3% |
| story | 56 | 1 | 1.8% |
| observation | 58 | 0 | 0% |

### 10.4 By sender [PROVEN]

| Sender | Sent | Replies | Rate | Bounced |
|---|---|---|---|---|
| mohamed@brandgrowthagency1.com | 292 | 12 | 4.1% | 17 |
| CEO@brandgrowthagency1.com | 299 | 9 | 3.0% | 19 |
| brandgrowth1.com (4 new senders) | 41 | 0 | 0% | 2 |

The new domain started on 29 Nov–1 Dec. It is too early to judge.

### 10.5 When replies come [PROVEN]

| Replied after | Count |
|---|---|
| Email 1 | 6 |
| Email 2 | 2 |
| Email 3 | 1 |
| Email 4 / after DONE (may include case study) | 6 |
| Not recorded | 6 |

Email 1 and the end of the sequence produce most replies; this matches `metrics`.

### 10.6 What worked [OBSERVED unless marked]

- Specific, dated, quotable observations: the Niza Kids reply quoted the offer and the video [§5].
- `timing` subjects (most replies; weak evidence) [PROVEN-weak].
- Saudi Arabia and Qatar over Kuwait and the UAE [PROVEN].
- Value-adding follow-ups after a meeting goes quiet (Lajour) [workflow].
- Letting the client choose the meeting time [templates].

### 10.7 What failed or is unclear

- UAE: 0 replies from 63 sends [PROVEN]. The pending idea is to reduce UAE discovery [ops].
- `observation` subjects: 0 from 58 [PROVEN-weak].
- Reply classification mislabels replies (LyalClothing) [OBSERVED].
- Bounces from small or inactive requested brands and mismatched email domains [OBSERVED; ops §7].
- Open rates are inflated by image pre-loading [OBSERVED].

### 10.8 Operational lessons already documented [ops]

1. **Sheet time zone** was Los Angeles → wrong-day diagnostics. Fixed with `fixSheetTimezone` + explicit Riyadh time in code.
2. **Follow-up backlog**: ~80 emails/day capacity vs 20 new + follow-ups. Pause new `YES` for a day or two when follow-ups pile up. Case studies wait behind follow-ups.
3. **Case study after a reply** (MY SEASON) → v3.5 reply guard.
4. **Broken thumbnail on mobile** → v3.6 inline JPG.
5. **Batch cutoff bug** (29 Nov) → fix proposed, not applied.
6. **Chat-fired batch runs in the cloud** → use *Run now* on the laptop.
7. **Bounces** → EMAIL QUALITY rules + MX check + `CHECK EMAIL`.
8. **Opens aren't proof.**
9. **Auto-classification errs** → read before posting a video link.
10. **Duplicates** (Pattern By Wadha) → the script dedupes by email/Instagram/website; send custom videos for old brands by hand in the old thread.
11. **Gmail cap ~100/day** → more senders don't raise it.

---

## 11. Replication SOP — one brand from discovery to a sent, approved sequence

Time estimates are **[ASSUMED]**. No file records how long each step takes. They are a reasonable guide for a trained operator doing one brand by hand.

| # | Step | Detail | Source | Est. time |
|---|---|---|---|---|
| 1 | **Pick the brand** | From BG-Requests (top first) or discovery within the ICP | tasks, workflow | 5 min |
| 2 | **Dedupe** | Search the Leads sheet (email, @handle, domain) and `contacted.json`. Known → stop | tasks, v3.6 | 2 min |
| 3 | **Find the email first** | IG bio/contact → site email on the same domain → published free-mail. None → stop (`needs-email`). Odd domain → `CHECK EMAIL` | tasks | 5–10 min |
| 4 | **Instagram** | Followers, posts, bio, highlights, 3–6 posts with likes, comments and dates, top post, last post date | skill, tasks | 10 min |
| 5 | **Website** | Home (click banners), 1–2 product pages, prices, offers, payment, shipping/returns, pixels in source, AR/EN differences | skill | 10–15 min |
| 6 | **Meta Ads Library** | Domain (exact phrase) + name, active + inactive. Record count, dates, format, destination | skill | 5–10 min |
| 7 | **Write notes** | 2–3 praise facts, 3 opportunities with evidence (ads first), 3 extra observations, a real timing hook, `ads` string, `note` string | skill | 5 min |
| 8 | **Subjects** | 7 options, one per style; choose one (lean `timing` if a real season is near) | skill, §4.2 | 3 min |
| 9 | **Write emails 1–4 + DM** | Use the §6.4 template; paste the fixed blocks exactly | skill | 20–30 min |
| 10 | **Checklist** | §6.3 — every fact traceable to step 4–6; no links in email 1; Gulf dialect | skill | 5 min |
| 11 | **Build the batch file** | JSON row as in §9 (UTF-8), with a script, not by hand | tasks | 3 min |
| 12 | **Upload** | Drive `BG-Inbox` (parent `1M0sk3_pO5uw36qHKJjFg59JKqmP0H8Ix`, `application/json`, no conversion). Confirm it moved to `Imported` within ~15 min | tasks, overview | 2 min |
| 13 | **Review in the sheet** | Light-blue row appears; check `CHECK EMAIL` notes and the text | workflow stage 5 | 3 min |
| 14 | **Approve** | Amr writes `YES` in `approved`. Email 1 goes out at the next free sender slot (Sun–Thu, 08:00–18:00) | v3.6 | 1 min |
| 15 | **Verify sending** | `status` = `SENT_1`, `sender`, `step1_date`, `thread_id` filled. If `ERROR`, read the message | v3.6, script-guide | 1 min |
| 16 | **DM** | If no reply after email 2, send the `dm` by hand on Instagram; write `YES` in `dm_sent` | skill | 3 min |
| 17 | **Handle replies** | Same day, using §7 | workflow | varies |

**Total for one brand: roughly 75–110 minutes by hand [ASSUMED].** The nightly batch does steps 1–12 for 8 brands unattended.

---

## 12. Open questions — what the files cannot answer

1. **Closed deals and revenue.** No file records a signed client, the fee percentage, contract terms or the revenue earned through this system. The pipeline ends at meetings (Dana Treasures, Lajour).
2. **Fee structure and legal identity.** THE MATCH asked for the company's legal name and country, and SWSN asked for packages and prices. No approved answers exist. `vsl` forbids stating a percentage unless Amr sets one.
3. **Proof provenance.** Are the 1M SAR case study ("<5 months, Saudi abaya brand", v3.6) and "50K → 1M, ×20, ×7, <4 months, abaya + eyewear" (vsl, content) the same client? Which wording is correct?
4. **Consultation length.** Is it 30, 20 or 15 minutes (§4.4)?
5. **The custom-video claim.** Should email 1 keep saying the video is already recorded (§4.6)?
6. **New results video.** What is its length? The "less than 4 minutes" line referred to the old one. The batch prompt and skill still name the old link.
7. **Raw research notes** are not kept. Facts in sent emails cannot be re-verified later.
8. **Subject-style significance.** The samples are too small to prove that `timing` is better. No A/B test with a fixed brand pool has been run.
9. **Replies to the case-study email** are not separable from replies to email 4 (`reply_after = 4`).
10. **Effect of "no link in email 1" and "no pixel in email 1"** on deliverability: assumed, never tested.
11. **Inbox placement.** There is no seed or spam-folder test. Opens are unreliable.
12. **Outcomes of replied brands** (LAROPA, THE MATCH, SWSN, Beauty Fact, FRESH, Swagyo, KALA…) after Amr's reply are tracked only in HQ notes and deals, not in the files.
13. **Pending decisions:**
    - the batch cutoff at 21:30;
    - the bounce safeguard for small or inactive requested brands;
    - raising the batch from 8 to 15;
    - reducing UAE discovery;
    - tracking video clicks;
    - DMARC quarantine;
    - updating the batch prompt to the new results link.
14. **Per-step timing** of the SOP is not measured.
15. **Audit pages.** `skill` (every brand) and `tasks` (replied only) still disagree in text. Should the skill be updated to match practice?

---

*Prepared from the Brand Growth knowledge kit and the live sheet on 2026-12-05. Labels: [PROVEN] = counted from data; [OBSERVED] = seen in practice; [ASSUMED] = untested design choice.*
