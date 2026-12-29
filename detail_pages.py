#!/usr/bin/env python3
"""Generate A-to-Z static detail pages: /<slug>/ for every job/admit/result/answer key.
Only fields present in verified data are shown — nothing invented, nothing unnecessary."""
import html, json, pathlib
from urllib.parse import urlparse, quote

BASE = "https://thetechnicalserver.github.io"
MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

def esc(s): return html.escape(str(s if s is not None else ""), quote=True)
STATUS_MAP = {"जारी हो गया": "Jaari Ho Gaya", "अभी जारी नहीं हुआ": "Abhi Jaari Nahi Hua",
              "लागू नहीं — कोई परीक्षा नहीं": "Laagu Nahi — Koi Exam Nahi"}
def status_text(x): return STATUS_MAP.get(x.get("status_hi"), x.get("status_hi") or x.get("status") or "")
def fmt(d):
    if not d: return ""
    p = str(d)[:10].split("-")
    if len(p) < 3: return str(d)
    return f"{int(p[2])} {MONTHS[int(p[1])-1]} {p[0]}"
def num(n):
    try: return f"{int(n):,}".replace(",", ",") if False else format(int(n), ",d")
    except Exception: return str(n or "")

CSS = """
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Devanagari",Arial,sans-serif;background:#f3f4f6;color:#111827}
a{color:#0b4fbf;text-decoration:none}a:hover{text-decoration:underline}
.topbar{background:#111827;color:#fde68a;text-align:center;font-size:13px;padding:7px 10px;font-weight:600}
header{background:linear-gradient(135deg,#7f1d1d,#b91c1c 55%,#991b1b);color:#fff;padding:10px 14px}
.head{max-width:980px;margin:auto;display:flex;gap:14px;align-items:center}
.head img{width:50px;height:50px;border-radius:50%;border:3px solid #fbbf24;background:#fff}
.head .t{font-size:clamp(22px,4.5vw,34px);font-weight:900;text-transform:uppercase;line-height:1.05}
.head .s{color:#fee2e2;font-weight:700;margin-top:4px}
nav{background:#0b2a5b}nav .n{max-width:980px;margin:auto;display:flex;overflow-x:auto}
nav a{color:#fff;font-weight:800;padding:12px 15px;white-space:nowrap}
@media(max-width:700px){nav .n{flex-wrap:wrap;overflow-x:visible}nav a{padding:10px 9px;font-size:13.5px}}nav a:hover{background:#f59e0b;color:#111827;text-decoration:none}
.wrap{max-width:980px;margin:auto;padding:16px 12px 34px}
.crumb{font-weight:700;color:#4b5563;margin:4px 0 12px;font-size:14px}
article{background:#fff;border:1px solid #d1d5db;border-radius:12px;padding:20px;box-shadow:0 2px 12px #0001}
h1{font-size:clamp(24px,4.5vw,36px);line-height:1.2;margin:8px 0}
.hindi{font-size:20px;font-weight:800;color:#991b1b;margin-bottom:8px}
.badge{display:inline-block;background:#d97706;color:#fff;font-size:12px;font-weight:900;border-radius:4px;padding:3px 8px;margin-right:6px}
.badge.red{background:#dc2626}.badge.green{background:#059669}.badge.blue{background:#1d4ed8}
.short{background:#fef3c7;border:1.5px solid #f59e0b;border-radius:10px;padding:14px 16px;line-height:1.75;font-size:16.5px;margin:14px 0}
h2.sec{background:#b91c1c;color:#fff;padding:10px 14px;border-radius:8px;font-size:20px;margin:22px 0 0}
h2.sec.green{background:#047857}h2.sec.blue{background:#1d4ed8}h2.sec.dark{background:#111827;color:#fbbf24}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #d1d5db;padding:11px;text-align:left;vertical-align:top;line-height:1.6}
th{background:#f9fafb;width:34%}
.links td a{font-weight:900;font-size:17px}
.apply{display:block;text-align:center;background:#059669;color:#fff!important;font-size:20px;font-weight:900;padding:15px;border-radius:10px;margin:16px 0 8px}
ol.steps{line-height:1.9;font-size:16.5px;padding-left:22px}
.share{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}
.share a{color:#fff!important;font-weight:900;padding:11px 16px;border-radius:9px}
.wa{background:#25d366}.tg{background:#229ed9}.cp{background:#374151}
.note{background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:13px;line-height:1.65;margin-top:18px}
.rel{list-style:none;padding:0;margin:0}.rel li{padding:10px 2px;border-bottom:1px dotted #9ca3af}
.rel a{font-weight:700}.meta{display:block;color:#4b5563;font-size:13px;font-weight:600;margin-top:2px}
footer{background:linear-gradient(180deg,#1f2937,#0b1220);color:#d1d5db;padding:34px 14px 22px;margin-top:28px;border-top:4px solid #f59e0b}
.foot{max-width:980px;margin:auto;line-height:1.7}
.foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:22px}
.foot h3{color:#fff;margin:0 0 10px;font-size:17px}
.foot a{color:#d1d5db;font-weight:600;display:block;padding:3px 0}
.foot a:hover{color:#fbbf24;text-decoration:none}
.foot .brand{display:flex;gap:12px;align-items:center;margin-bottom:8px}
.foot .brand img{width:52px;height:52px;border-radius:50%;border:2px solid #fbbf24;background:#fff}
.foot .brand b{color:#fff;font-size:19px;line-height:1.25}
.socials{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
.socials a{display:inline-flex;align-items:center;gap:7px;background:#ffffff14;border:1px solid #ffffff2e;border-radius:999px;padding:7px 13px;color:#fff;font-weight:800}
.socials svg{width:18px;height:18px;fill:currentColor;flex:none}
.foot .legal{border-top:1px solid #ffffff26;margin-top:22px;padding-top:14px;font-size:14px;color:#9ca3af}
@media(max-width:820px){.foot-grid{grid-template-columns:1fr 1fr}}
@media(max-width:480px){.foot-grid{grid-template-columns:1fr}}
"""



# Comments: utterances (GitHub Issues), repo TheTechnicalServer/sarkari-blog-comments.
# Har page ka comment us repo ke issue me store; admin GitHub se hide/delete kar sakta hai.
def comment_widget():
    return '<script src="https://utteranc.es/client.js" repo="TheTechnicalServer/sarkari-blog-comments" issue-term="pathname" label="comment" theme="github-light" crossorigin="anonymous" async></script>'

COMMENTS = """
<h2 class="sec dark">💬 Comment Karo — Sawal / Sujhav</h2>
<p style="line-height:1.7">Is jaankari par koi <b>sawal</b> hai, kuch <b>galat</b> laga, ya koi aur jaankari chahiye jo yahan nahi hai — neeche comment karo. Comment padhkar hum blog ko aur behtar banayenge. Comment ke liye <b>GitHub login lagega</b> (free hai, ek minute me ban jata hai) — isse spam rukta hai aur galat comment admin hata sakta hai. Chaaho to <a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener"><b>Instagram par sawal bhejo</b></a>.</p>
__COMMENT_WIDGET__
"""
COMMENTS = COMMENTS.replace("__COMMENT_WIDGET__", comment_widget())

def shell(title, desc, slug, body, updated_h, jsonld=""):
    url = f"{BASE}/{slug}/"
    return f"""<!DOCTYPE html>
<html lang="hi"><head><meta charset="UTF-8">
<meta name="google-adsense-account" content="ca-pub-5562782321944165">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5562782321944165" crossorigin="anonymous"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | The Technical Server</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:type" content="article"><meta property="og:url" content="{url}">
<link rel="icon" href="../assets/logo.svg?v=20261222"><style>{CSS}</style>{jsonld}</head>
<body>
<div class="topbar">✅ Verified Sarkari Jaankari &nbsp;|&nbsp; Last Update: {esc(updated_h)} &nbsp;|&nbsp; Apply hamesha official website se karein</div>
<header><div class="head"><img src="../assets/logo.svg?v=20261222" alt="The Technical Server logo">
<div><div class="t">The Technical Server</div><div class="s">Sarkari Naukri • Admit Card • Result • Answer Key</div></div></div></header>
<nav><div class="n"><a href="../">🏠 Home</a><a href="../#/jobs">Latest Jobs</a><a href="../#/admit">Admit Card</a><a href="../#/results">Results</a><a href="../#/answer">Answer Key</a><a href="../tools/?v=20261228e">🛠️ Student Tools</a><a href="https://thetechnicalserver.blogspot.com" target="_blank" rel="noopener">Tech Blog</a><a href="../#/archive">🗄️ Archive</a></div></nav>
<main class="wrap" style="padding-bottom:0"><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><a href="https://www.youtube.com/@TheTechnicalServer?sub_confirmation=1" target="_blank" rel="noopener" style="flex:1;min-width:200px;text-align:center;background:#c00;color:#fff;font-weight:900;font-size:16px;padding:14px;border-radius:10px;text-decoration:none">▶️ YouTube Subscribe Karo</a><a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener" style="flex:1;min-width:200px;text-align:center;background:linear-gradient(45deg,#5b21b6,#be123c 55%,#b45309);color:#fff;text-shadow:0 1px 3px #0009;font-weight:900;font-size:16px;padding:14px;border-radius:10px;text-decoration:none">📸 Instagram Follow Karo</a></div>
</main>
<main class="wrap">{body}</main>
<footer><div class="foot"><div class="foot-grid">
<div><div class="brand"><img src="../assets/logo.svg?v=20261222" alt="The Technical Server logo"><b>The Technical Server<br><span style="color:#fbbf24;font-size:15px">Sarkari Rojgar</span></b></div>
<p style="margin:0">Sarkari naukri, admit card, result aur answer key ki verified jaankari — official link ke saath, aasan Hindi me.</p>
<div class="socials"><a href="https://www.youtube.com/@TheTechnicalServer" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24"><path d="M23 12s0-3.85-.46-5.58a2.9 2.9 0 0 0-2-2C18.75 4 12 4 12 4s-6.75 0-8.54.42a2.9 2.9 0 0 0-2 2C1 8.15 1 12 1 12s0 3.85.46 5.58a2.9 2.9 0 0 0 2 2C5.25 20 12 20 12 20s6.75 0 8.54-.42a2.9 2.9 0 0 0 2-2C23 15.85 23 12 23 12zM9.75 15.5v-7L15.5 12z"/></svg>YouTube</a>
<a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.81s-.01 3.54-.07 4.81c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.21 15.54 2.2 15.16 2.2 12s.01-3.54.07-4.81C2.42 3.96 3.94 2.42 7.15 2.27 8.42 2.21 8.8 2.2 12 2.2zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84zm0 10.15A4 4 0 1 1 16 12a4 4 0 0 1-4 3.99zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z"/></svg>Instagram</a></div></div>
<div><h3>Sarkari Jaankari</h3><a href="../#/jobs">💼 Latest Jobs</a><a href="../#/admit">🎫 Admit Card</a><a href="../#/results">🏆 Results</a><a href="../#/answer">📝 Answer Key</a><a href="../#/admission">🎓 Admission</a><a href="../#/archive">🗄️ Archive (Expire)</a></div>
<div><h3>Student Ke Liye</h3><a href="../tools/?v=20261228e">🛠️ Student Tools PRO</a><a href="https://thetechnicalserver.blogspot.com" target="_blank" rel="noopener">📰 Tech Blog</a><a href="https://www.youtube.com/@TheTechnicalServer?sub_confirmation=1" target="_blank" rel="noopener">▶️ YouTube Channel</a><a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener">📸 Instagram Page</a></div>
<div><h3>Website Ke Baare Me</h3><a href="../about/">About Us</a><a href="../privacy-policy/">Privacy Policy</a><a href="../terms-and-conditions/">Terms &amp; Conditions</a><a href="../disclaimer/">Disclaimer</a><a href="../cookie-policy/">Cookie Policy</a><a href="../dmca/">DMCA</a><a href="../contact/">Contact Us</a></div>
</div>
<div class="legal"><b>Disclaimer:</b> Ye website kisi sarkari vibhag ki official website nahi hai. Jaankari official notification se verify karke di jati hai, phir bhi form bharne se pehle official website par notification zaroor padhein. Kisi ko form ke naam par paise na dein.
<p style="margin:8px 0 0">© 2026 The Technical Server · Be technical &amp; change the world.</p></div>
</div></footer>
<script>
document.querySelectorAll("[data-countdown]").forEach(function(el){{
 var d=new Date(el.dataset.countdown+"T23:59:59"),now=new Date(),days=Math.ceil((d-now)/864e5);
 var label=el.dataset.label||"Last Date",closed=el.dataset.closed||"Last date khatam ho gayi hai";
 el.textContent=days<0?"⛔ "+closed:days===0?"🔥 Aaj hi "+label+" hai!":"⏰ "+label+" me "+(days===1?"1 din bacha hai":days+" din bache hain");
}});
var cp=document.getElementById("copyLink");
if(cp)cp.addEventListener("click",function(e){{e.preventDefault();navigator.clipboard&&navigator.clipboard.writeText(location.href);cp.textContent="✅ Link Copy Ho Gaya";}});
</script></body></html>"""

def rows(pairs):
    out = "".join(f"<tr><th>{esc(k)}</th><td>{v}</td></tr>" for k, v in pairs if v)
    return f"<table>{out}</table>" if out else ""

def share(slug, title):
    url = f"{BASE}/{slug}/"
    text = quote(f"{title}\n{url}")
    return (f'<div class="share"><a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text={text}">📲 WhatsApp Par Share Karo</a>'
            f'<a class="tg" target="_blank" rel="noopener" href="https://t.me/share/url?url={quote(url)}&text={quote(title)}">✈️ Telegram Par Share Karo</a>'
            f'<a class="cp" href="#" id="copyLink">🔗 Link Copy Karo</a></div>')

def official_root(url):
    p = urlparse(url or "")
    return f"{p.scheme}://{p.netloc}/" if p.netloc else ""



def faq(qa):
    items="".join(f"<tr><th>{esc(q)}</th><td>{esc(a)}</td></tr>" for q,a in qa if a)
    return f'<h2 class="sec dark">❓ Important Questions (Aksar Puche Jane Wale Sawal)</h2><table>{items}</table>' if items else ""

JOIN = """
<h2 class="sec green">📲 Roz Ki Sarkari Jaankari Ke Liye Join Karo</h2>
<table class="links">
<tr><th>📸 Instagram — @thetechnicalserver</th><td><a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener">Follow Karo »</a></td></tr>
<tr><th>▶️ YouTube — The Technical Server</th><td><a href="https://www.youtube.com/@TheTechnicalServer?sub_confirmation=1" target="_blank" rel="noopener">Subscribe Karo »</a></td></tr>
</table>
"""

def links_table(links):
    """SarkariResult-style Important Links: har option dikhega.
    (label, url, note) — url ho to Click Here, na ho to note (abhi jaari nahi)."""
    out = []
    for label, url, note in links:
        if url:
            cell = f'<a href="{esc(url)}" target="_blank" rel="noopener">Click Here »</a>'
            if note: cell += f'<span class="meta">{esc(note)}</span>'
        else:
            cell = f'<span class="meta">{esc(note or "Abhi jaari nahi — aate hi yahin direct link milega")}</span>'
        out.append(f"<tr><th>{esc(label)}</th><td>{cell}</td></tr>")
    return f'<table class="links">{"".join(out)}</table>'

def is_city_slip(x):
    return "city" in (x.get("id","") + " " + x.get("title","")).lower()

def related_links(data, job_id, official_fallback=""):
    """Is bharti ke Exam City / Admit Card / Answer Key / Result ke direct blog page link."""
    admits = [x for x in data["admit_cards"] if x.get("job_id") == job_id]
    city = [x for x in admits if is_city_slip(x)]
    admit = [x for x in admits if not is_city_slip(x)]
    answers = [x for x in data["answer_keys"] if x.get("job_id") == job_id]
    results = [x for x in data["results"] if x.get("job_id") == job_id]
    def first(lst):
        return f"../{lst[0]['id']}/" if lst else ""
    return [
        ("🏙️ Exam City / City Slip", first(city), "" if city else "Abhi jaari nahi — aate hi yahin direct link milega"),
        ("🎫 Admit Card Download", first(admit), "" if admit else "Abhi jaari nahi — aate hi yahin direct link milega"),
        ("📝 Answer Key", first(answers), "" if answers else "Abhi jaari nahi — aate hi yahin direct link milega"),
        ("🏆 Result Dekho", first(results), "" if results else "Abhi jaari nahi — aate hi yahin direct link milega"),
    ]

def job_page(j, data, updated_h):
    slug = j["id"]
    linked_admit = [x for x in data["admit_cards"] if x.get("job_id") == slug]
    linked_result = [x for x in data["results"] if x.get("job_id") == slug]
    import datetime as _dt
    _today = _dt.date.today().isoformat()
    related = [x for x in data["jobs"] if x["id"] != slug and x.get("category") == j.get("category")
               and not (x.get("last_date") and str(x["last_date"])[:10] < _today)][:5]
    apply_url = j.get("apply_url") or ""
    direct = bool(urlparse(apply_url).path.strip("/"))
    apply_label = "Apply Online — Direct Official Link" if direct else "Official Website — Apply Yahin Se Hoga"
    desc = (f"{j['title']}: {num(j.get('posts'))} posts, last date {fmt(j.get('last_date'))}. "
            f"Fees, age limit, qualification, selection process aur official apply link — poori jaankari Hindi me.")
    short_bits = []
    if j.get("organisation"): short_bits.append(f"<b>{esc(j['organisation'])}</b> ne")
    if j.get("posts"): short_bits.append(f"<b>{num(j['posts'])} posts</b> ke liye")
    short_bits.append(f"<b>{esc(j['title'])}</b> ka notification jaari kiya hai.")
    if j.get("last_date"): short_bits.append(f"Online form bharne ki <b>last date {fmt(j['last_date'])}</b> hai.")
    short_bits.append("Neeche important dates, fees, age limit, qualification aur official apply link — sab kuch diya hai.")
    root = official_root(apply_url)
    links = [
        ("✅ Apply Online" + (" — Direct Link" if direct else ""), apply_url,
         "" if direct else "Official website khulegi — Apply/Recruitment section me form milega"),
        ("🆔 Registration / Login", j.get("registration_url") or j.get("login_url") or apply_url,
         "" if (j.get("registration_url") or j.get("login_url")) else "Official website par registration/login hoga"),
        ("📄 Download Notification", j.get("notification_url") or root,
         "" if j.get("notification_url") else "Official website par notification milega"),
        ("📚 Download Syllabus", j.get("syllabus_url") or root,
         "" if j.get("syllabus_url") else "Official website / notification me syllabus milega"),
        ("✏️ Online Correction Link", j.get("correction_url") or apply_url,
         "" if j.get("correction_url") else "Correction official website par login karke hoga (date upar Important Dates me)"),
        ("📅 Date Extend / Notice", j.get("date_extend_url") or root,
         "" if j.get("date_extend_url") else "Date badhne ka notice official website par milega"),
    ] + related_links(data, slug) + [
        ("🌐 Official Website", j.get("official_website") or root, ""),
    ]
    if j.get("instagram_post"): links.append(("📸 Instagram Reel — Video Me Samjho", j["instagram_post"], ""))
    body = f"""
<div class="crumb"><a href="../">Home</a> » <a href="../#/jobs">Latest Jobs</a> » {esc(j['title'])}</div>
<article>
<span class="badge">{esc(j.get('category') or 'Sarkari Naukri')}</span>
{f'<span class="badge red" data-countdown="{esc(j["last_date"])}"></span>' if j.get('last_date') else ''}
<h1>{esc(j['title'])}</h1>
<div class="meta">Post Date: {esc(fmt(j.get('added_date')) or updated_h)} · Last Update: {esc(updated_h)}</div>
{f'<div class="hindi">{esc(j["title_hi"])}</div>' if j.get('title_hi') else ''}
<div class="short">{' '.join(short_bits)}</div>
<a class="apply" href="{esc(apply_url)}" target="_blank" rel="noopener">✅ {esc(apply_label)}</a>
{share(slug, j['title'])}
<h2 class="sec">📅 Important Dates (महत्वपूर्ण तिथियाँ)</h2>
{rows([("Notification Jaari Hua", esc(fmt(j.get('notification_date')))),
       ("Online Apply Start Date", esc(fmt(j.get('apply_start_date')))),
       ("Online Form Ki Last Date", esc(j.get('last_date_time') or fmt(j.get('last_date')))),
       ("Fee Payment Ki Last Date", esc(fmt(j.get('fee_last_date')))),
       ("Correction Ki Last Date", esc(fmt(j.get('correction_last_date')))),
       ("Exam Date", esc(fmt(j.get('exam_date')))),
       ("Exam City Details", esc(fmt(j.get('exam_city_date')) or ("Available hai — neeche Important Links me direct link hai" if any(is_city_slip(x) for x in linked_admit) else ""))),
       ("Admit Card", esc(fmt(j.get('admit_card_date')) or ("Jaari ho gaya hai — neeche Important Links me direct link hai" if any(not is_city_slip(x) for x in linked_admit) else ""))),
       ("Result Date", esc(fmt(j.get('result_date')) or ("Jaari ho gaya hai — neeche Important Links me direct link hai" if linked_result else "")))])}
<h2 class="sec">💰 Application Fee (आवेदन शुल्क)</h2>
{rows([("Fees", esc(j.get('fee')))])}
<h2 class="sec">🎂 Age Limit (आयु सीमा)</h2>
{rows([("Age Limit", esc(j.get('age')))])}
<h2 class="sec">💼 Vacancy Details (पदों की जानकारी)</h2>
{rows([("Total Posts", esc(num(j.get('posts')))), ("विभाग (Organisation)", esc(j.get('organisation'))),
       ("Notification No.", esc(j.get('notification_no'))), ("क्षेत्र (Region)", esc(j.get('region'))),
       ("योग्यता (Qualification)", esc(j.get('qualification')))])}
<h2 class="sec">📋 Vacancy Details — Post Name | Eligibility</h2>
<table><tr><th>Post Name</th><th>Eligibility Criteria (योग्यता)</th></tr>
<tr><td>{esc(j['title'])}<span class="meta">Total Posts: {esc(num(j.get('posts')))}</span></td><td>{esc(j.get('qualification'))}</td></tr></table>
<h2 class="sec">🏆 Mode of Selection (चयन प्रक्रिया)</h2>
{rows([("Selection", esc(j.get('selection')))])}
<h2 class="sec green">📝 Form Kaise Bharein (How to Apply)</h2>
<ol class="steps">
<li>Neeche diye <b>official link</b> par click karke official website kholo.</li>
<li>Pehle poora <b>official notification</b> dhyaan se padho — eligibility, fees aur last date confirm karo.</li>
<li>Registration karke apna login banao, phir form me sahi jaankari bharo.</li>
<li>Photo, signature aur documents official size/format me upload karo.</li>
<li>Fees lage to online payment karo, phir final submit karke <b>print/PDF save</b> kar lo.</li>
</ol>
<h2 class="sec blue" id="important-links">🔗 Important Links (ज़रूरी लिंक) — Sab Direct Link Ek Jagah</h2>
{links_table(links)}
"""
    if linked_admit or linked_result:
        items = "".join(f'<li><a href="../{esc(x["id"])}/">{esc(x["title"])}</a><span class="meta">{esc(status_text(x))}</span></li>' for x in linked_admit + linked_result)
        body += f'<h2 class="sec dark">🎫 Is Bharti Ka Admit Card / Result</h2><ul class="rel">{items}</ul>'
    if related:
        items = "".join(f'<li><a href="../{esc(x["id"])}/">{esc(x["title"])}</a><span class="meta">Last Date: {esc(fmt(x.get("last_date")))}</span></li>' for x in related)
        body += f'<h2 class="sec dark">📌 Isi Category Ki Aur Jobs</h2><ul class="rel">{items}</ul>'
    body += faq([
        (f"{j['title']} ki last date kya hai?", (j.get('last_date_time') or fmt(j.get('last_date'))) and f"Online form ki last date {j.get('last_date_time') or fmt(j.get('last_date'))} hai. Official website par confirm zaroor karein."),
        (f"Is bharti me kul kitne post hain?", j.get('posts') and f"Kul {num(j.get('posts'))} posts hain."),
        ("Exam kab hoga?", fmt(j.get('exam_date')) and f"Exam date {fmt(j.get('exam_date'))} hai." or "Exam date abhi official roop se ghoshit nahi hai — aate hi isi page par update hoga."),
        ("Apply kahan se karein?", "Upar diye gaye Important Links me Apply Online ka direct official link hai — wahi se form bharein, kisi aur website se nahi."),
        ("Admit card / exam city kab aayega?", "Jaari hote hi isi page ke Important Links me direct link aa jayega."),
        ("Official website kaun si hai?", root),
    ]) + JOIN + COMMENTS
    body += '<div class="note">⚠️ Form bharne se pehle official notification zaroor padhein. Last date, fees aur eligibility official website par hi final maani jayegi.</div></article>'
    ld = ""
    if j.get("notification_date") and j.get("last_date"):
        ld_obj = {"@context": "https://schema.org", "@type": "JobPosting", "title": j["title"],
                  "datePosted": str(j["notification_date"])[:10], "validThrough": str(j["last_date"])[:10],
                  "hiringOrganization": {"@type": "Organization", "name": j.get("organisation") or "Government of India"},
                  "jobLocation": {"@type": "Place", "address": {"@type": "PostalAddress", "addressRegion": j.get("region") or "India", "addressCountry": "IN"}},
                  "description": desc}
        ld = f'<script type="application/ld+json">{json.dumps(ld_obj, ensure_ascii=False)}</script>'
    return shell(j["title"], desc, slug, body, updated_h, ld)

ITEM_CONF = {
    "admit_cards": ("🎫 Admit Card", "admit", "green", "Official Website Se Admit Card Download Karo",
                    ["Neeche diye official link par click karo.", "Apna Registration Number / Roll Number aur Date of Birth daalo.",
                     "Captcha bharo aur login/submit karo.", "Admit card download karke print nikaal lo — exam centre, date aur time dhyaan se check karo."]),
    "results": ("🏆 Result", "results", "blue", "Official Website Par Result Dekho",
                ["Neeche diye official link par click karo.", "Apna Roll Number / Registration Number aur Date of Birth daalo.",
                 "Result screen par dikhega — marks/status check karo.", "Result ka print/PDF save karke rakh lo, aage ke stage me kaam aayega."]),
    "answer_keys": ("📝 Answer Key", "answer", "green", "Official Website Par Answer Key Dekho",
                    ["Neeche diye official link par click karo.", "Apne question paper set ke hisaab se answer key kholo.",
                     "Apne answers milakar expected marks gin lo.", "Galat answer lage to objection ki last date note me di hai — usi date se pehle official website par objection karo."]),
}

def item_page(x, kind, data, updated_h):
    slug = x["id"]
    label, nav, color, btn, steps = ITEM_CONF[kind]
    job = next((j for j in data["jobs"] if j["id"] == x.get("job_id")), None)
    desc = f"{x['title']} — {status_text(x)}. Official link, exam date aur poori jaankari Hindi me."
    root = x.get("official_website") or official_root(x.get("official_url") or (job or {}).get("apply_url") or "")
    main_label = {"admit_cards": "🎫 Admit Card Download — Direct Official Link",
                  "results": "🏆 Result Dekho — Direct Official Link",
                  "answer_keys": "📝 Answer Key Dekho — Direct Official Link"}[kind]
    if kind == "admit_cards" and is_city_slip(x):
        main_label = "🏙️ Exam City Slip Dekho — Direct Official Link"
    links = [(main_label, x.get("official_url"), "")]
    if x.get("exam_city_url") and not is_city_slip(x):
        links.append(("🏙️ Exam City Slip Dekho — Direct Official Link", x["exam_city_url"], ""))
    if x.get("login_url"):
        links.append(("🆔 Candidate Login", x["login_url"], ""))
    if x.get("correction_url"):
        links.append(("✏️ Online Correction Link", x["correction_url"], ""))
    if x.get("date_extend_url"):
        links.append(("📅 Date Extend / Notice", x["date_extend_url"], ""))
    if job:
        links.append(("✅ Apply Online / Bharti Ki Poori Jaankari", f"../{job['id']}/", job["title"]))
        links.append(("📄 Download Notification", x.get("notification_url") or job.get("notification_url") or root,
                      "" if (x.get("notification_url") or job.get("notification_url")) else "Official website par notification milega"))
        links.append(("📚 Download Syllabus", job.get("syllabus_url") or root,
                      "" if job.get("syllabus_url") else "Official website / notification me syllabus milega"))
        for label, url, note in related_links(data, job["id"]):
            if url and url != f"../{slug}/":
                links.append((label, url, note))
            elif not url:
                links.append((label, "", note))
    if not job:
        # Bharti page data me na ho tab bhi saare option dikhenge
        links += [
            ("✅ Apply Online / Bharti Ki Jaankari", root, "Official website par bharti ki jaankari milegi"),
            ("📄 Download Notification", x.get("notification_url") or root, "" if x.get("notification_url") else "Official website par notification milega"),
            ("📚 Download Syllabus", root, "Official website / notification me syllabus milega"),
            ("🏙️ Exam City / City Slip", "", "Abhi jaari nahi — aate hi yahin direct link milega"),
            ("🎫 Admit Card Download", "", "Abhi jaari nahi — aate hi yahin direct link milega"),
            ("📝 Answer Key", "", "Abhi jaari nahi — aate hi yahin direct link milega"),
            ("🏆 Result Dekho", "", "Abhi jaari nahi — aate hi yahin direct link milega"),
        ]
        # Jo option ye page khud hai, uska direct official link upar hai — duplicate "abhi nahi" hatao
        own = {"admit_cards": "🎫 Admit Card Download", "results": "🏆 Result Dekho",
               "answer_keys": "📝 Answer Key"}[kind]
        if kind == "admit_cards" and is_city_slip(x): own = "🏙️ Exam City / City Slip"
        links = [l for l in links if not (l[0] == own and not l[1])]
    links.append(("🌐 Official Website", root, ""))
    if x.get("instagram_post"): links.append(("📸 Instagram Post Dekho", x["instagram_post"], ""))
    body = f"""
<div class="crumb"><a href="../">Home</a> » <a href="../#/{nav}">{esc(label)}</a> » {esc(x['title'])}</div>
<article>
<span class="badge {color}">{esc(status_text(x))}</span>
{f'<span class="badge red" data-countdown="{esc(x["deadline_date"])}" data-label="{esc(x.get("deadline_label") or "Deadline")}" data-closed="{esc("Objection Closed" if "Objection" in (x.get("deadline_label") or "") else (x.get("deadline_label") or "Deadline") + " Khatam")}"></span>' if x.get('deadline_date') else ''}
<h1>{esc(x['title'])}</h1>
<div class="meta">Post Date: {esc(fmt(x.get('added_date')) or updated_h)} · Last Update: {esc(updated_h)}</div>
<div class="short">{esc(x.get('note') or '')}</div>
<a class="apply" href="{esc(x.get('official_url'))}" target="_blank" rel="noopener">✅ {esc(btn)}</a>
{share(slug, x['title'])}
<h2 class="sec">📅 Zaroori Jaankari</h2>
{rows([("Status", esc(status_text(x))),
       ("Exam Date", esc(fmt(x.get('exam_date')))),
       (x.get('deadline_label') or "Deadline", esc(fmt(x.get('deadline_date')))),
       ("Bharti", f'<a href="../{esc(job["id"])}/">{esc(job["title"])}</a>' if job else "")])}
<h2 class="sec {color}">📝 Kaise Check / Download Karein</h2>
<ol class="steps">{''.join(f'<li>{esc(s)}</li>' for s in steps)}</ol>
<h2 class="sec blue" id="important-links">🔗 Important Links (ज़रूरी लिंक) — Sab Direct Link Ek Jagah</h2>
{links_table(links)}
{faq([
    (f"{x['title']} kab jaari hua / status kya hai?", x.get('status_hi') or x.get('status')),
    ("Exam kab hai?", fmt(x.get('exam_date')) and f"Exam date {fmt(x.get('exam_date'))} hai." or "Exam date ke liye official website check karein."),
    ("Download / check kahan se karein?", "Upar Important Links me direct official link diya hai — wahi se registration number aur date of birth daalkar check karein."),
    ("Latest update kahan milega?", "Isi page par — naya link aate hi yahin update hoga. Instagram @thetechnicalserver par bhi reel aati hai."),
    ("Official website kaun si hai?", root),
])}
{JOIN}
{COMMENTS}
<div class="note">⚠️ Sirf official website se hi check/download karein. Apna registration number aur password kisi ke saath share na karein.</div>
</article>"""
    return shell(x["title"], desc, slug, body, updated_h)

def build_pages(root: pathlib.Path, data: dict, updated_h: str):
    (root / "assets").mkdir(exist_ok=True)
    # assets/logo.svg + wordmark.svg build.py banata hai (real brand logo)
    urls = [f"{BASE}/", f"{BASE}/tools/", f"{BASE}/#/archive"] + [f"{BASE}/{p}/" for p in ("about","privacy-policy","terms-and-conditions","disclaimer","cookie-policy","dmca","contact")]
    count = 0
    for j in data["jobs"]:
        d = root / j["id"]; d.mkdir(exist_ok=True)
        (d / "index.html").write_text(job_page(j, data, updated_h), encoding="utf-8")
        urls.append(f"{BASE}/{j['id']}/"); count += 1
    for kind in ("admit_cards", "results", "answer_keys"):
        for x in data[kind]:
            d = root / x["id"]; d.mkdir(exist_ok=True)
            (d / "index.html").write_text(item_page(x, kind, data, updated_h), encoding="utf-8")
            urls.append(f"{BASE}/{x['id']}/"); count += 1
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sitemap += "".join(f"<url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n"
    (root / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    (root / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    return count
