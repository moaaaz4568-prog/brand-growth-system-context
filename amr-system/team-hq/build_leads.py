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
