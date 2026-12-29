#!/usr/bin/env python3
"""Build The Technical Server Sarkari blog for GitHub Pages from verified jobs.json."""
import json, shutil, pathlib, zipfile, base64
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent
SRC = pathlib.Path.home() / "workspace/website/the-technical-server-jobs"
data = json.loads((SRC / "data/jobs.json").read_text(encoding="utf-8"))

# Public-safe copy: drop internal verification notes, keep public fields/links.
def clean(items):
    out = []
    for x in items:
        y = {k: v for k, v in x.items() if k not in ("source_detail","instagram_extension_post","instagram_story","media_fbid","story_media_fbid","highlight")}
        out.append(y)
    return out

public = {
    "site": "The Technical Server — Sarkari Rojgar",
    "last_updated": data.get("last_updated"),
    "instagram": data.get("instagram"),
    "youtube": data.get("youtube"),
    "jobs": clean(data.get("jobs", [])),
    "admit_cards": clean(data.get("admit_cards", [])),
    "results": clean(data.get("results", [])),
    "answer_keys": clean(data.get("answer_keys", [])),
    "admissions": clean(data.get("admissions", [])),
}
(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "assets").mkdir(exist_ok=True)
(ROOT / "data/jobs.json").write_text(json.dumps(public, ensure_ascii=False, indent=2), encoding="utf-8")

# Real brand logos (ARIPH ke diye hue) — SVG wrapper me embedded JPG,
# taaki GitHub snapshot push (UTF-8) se ja sakein
import base64, io
def logo_svg(src, max_w, out, quality=86):
    im = Image.open(src).convert("RGB")
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=quality)
    b64 = base64.b64encode(buf.getvalue()).decode()
    (ROOT / out).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {im.width} {im.height}">'
        f'<image width="{im.width}" height="{im.height}" href="data:image/jpeg;base64,{b64}"/></svg>',
        encoding="utf-8")
logo_svg(SRC / "assets/logo-ts-circle.png", 360, "assets/logo.svg")
logo_svg(SRC / "assets/logo-wordmark.png", 1000, "assets/wordmark.svg")


# Comments: utterances (GitHub Issues) — har page ka comment alag issue me store hota hai
# repo TheTechnicalServer/sarkari-blog-comments me. Admin (ARIPH) GitHub se koi bhi
# comment hide/delete kar sakta hai. Comment ke liye GitHub login lagega (spam rokne ke liye).
def comment_widget():
    return '<script src="https://utteranc.es/client.js" repo="TheTechnicalServer/sarkari-blog-comments" issue-term="pathname" label="comment" theme="github-light" crossorigin="anonymous" async></script>'

html = r"""<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="UTF-8">
<meta name="google-adsense-account" content="ca-pub-5562782321944165">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5562782321944165" crossorigin="anonymous"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Technical Server — Sarkari Naukri, Admit Card, Result 2026</title>
<meta name="description" content="The Technical Server par latest Sarkari Naukri, Admit Card, Result aur Answer Key ki verified jaankari — posts, last date, fees, qualification aur official apply link ke saath.">
<meta name="theme-color" content="#8f1111">
<meta property="og:title" content="The Technical Server — Sarkari Rojgar">
<meta property="og:description" content="Latest Sarkari Naukri, Admit Card aur Result — verified jaankari, official link ke saath.">
<meta property="og:type" content="website">
<link rel="icon" href="__LOGO__">
<style>
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Devanagari",Arial,sans-serif;background:#f3f4f6;color:#111827}
a{color:#0b4fbf;text-decoration:none}a:hover{text-decoration:underline}
.topbar{background:#111827;color:#fde68a;text-align:center;font-size:13px;padding:7px 10px;font-weight:600}
header{background:linear-gradient(135deg,#7f1d1d,#b91c1c 55%,#991b1b);color:#fff;padding:10px 14px}
.head{max-width:1180px;margin:auto;display:flex;gap:16px;align-items:center}
.wordmark-strip{background:#fff;text-align:center;padding:4px 12px 0}.wordmark-strip img{max-width:min(300px,70vw);width:100%;height:auto}
.head img{width:54px;height:54px;border-radius:50%;border:3px solid #fbbf24;object-fit:cover;background:#fff}
.head h1{margin:0;font-size:clamp(22px,4vw,34px);letter-spacing:.5px;line-height:1.05;text-transform:uppercase}
.head p{margin:6px 0 0;color:#fee2e2;font-size:clamp(14px,2.5vw,19px);font-weight:700}
nav{background:#0b2a5b;position:sticky;top:0;z-index:20;box-shadow:0 2px 8px #0003}
.nav{max-width:1180px;margin:auto;display:flex;overflow-x:auto;scrollbar-width:none}
.nav a{color:#fff;font-weight:800;padding:13px 16px;white-space:nowrap;font-size:15px}
.nav a:hover,.nav a.active{background:#f59e0b;color:#111827;text-decoration:none}
.wrap{max-width:1180px;margin:auto;padding:16px 12px 34px}
.search{display:flex;gap:8px;background:#fff;border:2px solid #b91c1c;border-radius:12px;padding:8px;box-shadow:0 2px 10px #0001}
.search input{flex:1;border:0;outline:0;font-size:17px;padding:9px;min-width:0}
.search button{background:#b91c1c;color:#fff;border:0;border-radius:9px;padding:0 20px;font-weight:800;font-size:16px;cursor:pointer}
.ticker{margin-top:12px;background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:10px 12px;font-weight:700;color:#9a3412;overflow:hidden;display:flex;gap:10px;align-items:center}
.ticker .tag{flex:none;background:#dc2626;color:#fff;border-radius:6px;padding:2px 8px;font-size:13px}
.ticker .track{overflow:hidden;flex:1;mask-image:linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent)}
.ticker .move{display:inline-block;white-space:nowrap;padding-left:100%;animation:tick 38s linear infinite}
.ticker:hover .move{animation-play-state:paused}
@keyframes tick{to{transform:translateX(-100%)}}
@media(prefers-reduced-motion:reduce){.ticker .move{animation:none;padding-left:0;white-space:normal}}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
.stat{background:#fff;border-radius:12px;padding:14px;text-align:center;box-shadow:0 1px 6px #0001;border-top:5px solid #b91c1c}
.stat b{font-size:30px;display:block}.stat span{font-weight:800;color:#374151}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;align-items:start}
.box{background:#fff;border:1.5px solid #9ca3af;border-radius:8px;overflow:hidden;box-shadow:0 1px 6px #0001}
.box h2{margin:0;color:#fff;text-align:center;padding:12px 8px;font-size:21px}
.jobs h2{background:#b91c1c}.admit h2{background:#047857}.result h2{background:#1d4ed8}.answer h2{background:#7c2d12}
.box ul{list-style:none;margin:0;padding:8px 12px}
.box li{padding:9px 2px;border-bottom:1px dotted #9ca3af;line-height:1.35}
.box li:last-child{border-bottom:0}
.box li a{font-weight:650}
.meta{display:block;color:#4b5563;font-size:13px;margin-top:3px;font-weight:600}
.badge{display:inline-block;background:#dc2626;color:#fff;font-size:11px;font-weight:900;border-radius:4px;padding:2px 6px;margin-left:6px;vertical-align:2px}
.badge.green{background:#059669}.badge.gray{background:#6b7280}.badge.gold{background:#d97706}
.viewall{display:block;text-align:center;background:#111827;color:#fff!important;font-weight:900;padding:12px}
.section{margin-top:18px}
.section>h2{background:#111827;color:#fbbf24;margin:0;padding:12px 14px;border-radius:10px 10px 0 0;font-size:22px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;background:#fff;padding:14px;border:1px solid #d1d5db;border-radius:0 0 10px 10px}
.card{border:1px solid #e5e7eb;border-left:6px solid #dc2626;border-radius:10px;padding:13px;background:#fff}
.card a{font-weight:800;font-size:17px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
.chip{border:1.5px solid #0b2a5b;background:#fff;color:#0b2a5b;border-radius:999px;padding:7px 13px;font-weight:800;cursor:pointer}
.chip.active{background:#0b2a5b;color:#fff}
.list{background:#fff;border:1px solid #d1d5db;border-radius:10px;padding:6px 16px}
.list li{padding:12px 2px;border-bottom:1px dotted #9ca3af;line-height:1.4}
.detail{background:#fff;border:1px solid #d1d5db;border-radius:12px;padding:20px;box-shadow:0 2px 12px #0001}
.detail h1{font-size:clamp(24px,4vw,36px);line-height:1.2;margin:8px 0}
.hindi{font-size:20px;font-weight:800;color:#991b1b}
table{width:100%;border-collapse:collapse;margin:16px 0}
th,td{border:1px solid #d1d5db;padding:11px;text-align:left;vertical-align:top;line-height:1.5}
th{background:#fef3c7;width:32%}
.apply{display:inline-block;background:#059669;color:#fff!important;font-size:19px;font-weight:900;padding:14px 24px;border-radius:10px;margin:8px 8px 8px 0}
.official{display:inline-block;background:#1d4ed8;color:#fff!important;font-size:17px;font-weight:900;padding:13px 20px;border-radius:10px;margin:8px 0}
.back{font-weight:900}
.note{background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:13px;line-height:1.6}
footer{background:linear-gradient(180deg,#1f2937,#0b1220);color:#d1d5db;padding:34px 14px 22px;margin-top:28px;border-top:4px solid #f59e0b}
.foot{max-width:1180px;margin:auto;line-height:1.7}
.foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:22px}
.foot h3{color:#fff;margin:0 0 10px;font-size:17px}
.foot a{color:#d1d5db;font-weight:600;display:block;padding:3px 0}
.foot a:hover{color:#fbbf24;text-decoration:none}
.foot .brand{display:flex;gap:12px;align-items:center;margin-bottom:8px}
.foot .brand img{width:52px;height:52px;border-radius:50%;border:2px solid #fbbf24;background:#fff}
.foot .brand b{color:#fff;font-size:19px;line-height:1.25}
.socials{display:flex;gap:10px;margin-top:12px}
.socials a{display:inline-flex;align-items:center;gap:7px;background:#ffffff14;border:1px solid #ffffff2e;border-radius:999px;padding:7px 13px;color:#fff;font-weight:800}
.socials svg{width:18px;height:18px;fill:currentColor;flex:none}
.foot .legal{border-top:1px solid #ffffff26;margin-top:22px;padding-top:14px;font-size:14px;color:#9ca3af}
@media(max-width:820px){.foot-grid{grid-template-columns:1fr 1fr}}
@media(max-width:480px){.foot-grid{grid-template-columns:1fr}}
.empty{padding:22px;text-align:center;font-weight:700;color:#4b5563}
details.archive{margin-top:18px;background:#fff;border:1.5px dashed #9ca3af;border-radius:10px}
details.archive>summary{cursor:pointer;font-weight:900;padding:14px 16px;color:#374151;list-style:none}
details.archive>summary::-webkit-details-marker{display:none}
details.archive .inner{padding:0 16px 14px}
details.archive h3{margin:14px 0 4px;color:#991b1b}
details.archive ul{list-style:none;margin:0;padding:0}
details.archive li{padding:8px 2px;border-bottom:1px dotted #d1d5db}
.promo{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:14px}
.promo a{display:block;background:#fff;border:1px solid #d1d5db;border-top:5px solid #0b2a5b;border-radius:12px;padding:16px;color:#111827}
.promo a:hover{text-decoration:none;box-shadow:0 4px 14px #0002}
.promo b{font-size:19px;display:block;margin-bottom:5px}
.promo span{color:#4b5563;font-weight:600;line-height:1.5;display:block}
@media(max-width:700px){.nav{flex-wrap:wrap;overflow-x:visible}.nav a{padding:10px 9px;font-size:13.5px}}
@media(max-width:900px){.grid{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,1fr)}.head img{width:60px;height:60px}}
</style>
</head>
<body>
<div class="topbar">✅ Verified Sarkari Jaankari &nbsp;|&nbsp; Last Update: __UPDATED__ &nbsp;|&nbsp; Apply hamesha official website se karein</div>
<header><div class="head">
<img src="__LOGO__" alt="The Technical Server logo">
<div><h1>The Technical Server</h1><p>Sarkari Naukri • Admit Card • Result • Answer Key</p></div>
</div></header>
<div class="wordmark-strip"><img src="assets/wordmark.svg?v=20261222" alt="The Technical Server — Be technical &amp; change the world"></div>
<nav><div class="nav">
<a href="#/" data-nav="home">🏠 Home</a><a href="#/jobs" data-nav="jobs">Latest Jobs</a>
<a href="#/admit" data-nav="admit">Admit Card</a><a href="#/results" data-nav="results">Results</a>
<a href="#/answer" data-nav="answer">Answer Key</a><a href="#/admission" data-nav="admission">Admission</a><a href="tools/?v=20261228e">🛠️ Student Tools</a>
<a href="https://thetechnicalserver.blogspot.com" target="_blank" rel="noopener">Tech Blog</a>
<a href="#/archive" data-nav="archive">🗄️ Archive</a>
</div></nav>
<main class="wrap">
<div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><a href="https://www.youtube.com/@TheTechnicalServer?sub_confirmation=1" target="_blank" rel="noopener" style="flex:1;min-width:200px;text-align:center;background:#c00;color:#fff;font-weight:900;font-size:16px;padding:14px;border-radius:10px;text-decoration:none">▶️ YouTube Subscribe Karo</a><a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener" style="flex:1;min-width:200px;text-align:center;background:linear-gradient(45deg,#5b21b6,#be123c 55%,#b45309);color:#fff;text-shadow:0 1px 3px #0009;font-weight:900;font-size:16px;padding:14px;border-radius:10px;text-decoration:none">📸 Instagram Follow Karo</a></div>

<form class="search" id="searchForm"><input id="q" type="search" placeholder="Job search karo — SSC, Railway, Police, Bank, UP..." aria-label="Search"><button>Search</button></form>
<div id="app"><p style="padding:24px;text-align:center;font-weight:700">⏳ Jaankari load ho rahi hai…</p></div><noscript><p style="padding:16px">Jaankari dekhne ke liye browser me JavaScript on karein.</p></noscript>
</main>
<section class="wrap" style="padding-top:0"><div class="detail">
<h2 style="margin-top:0">💬 Comment Karo — Sawal / Sujhav</h2>
<p style="line-height:1.7">Blog par kya aur chahiye, kis bharti ki jaankari pehle chahiye — neeche comment karo. Comment padhkar hum blog ko aur behtar banayenge. Comment ke liye <b>GitHub login lagega</b> (free hai, ek minute me ban jata hai) — isse spam rukta hai aur galat comment admin hata sakta hai. Chaaho to <a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener"><b>Instagram par sawal bhejo</b></a>.</p>
__COMMENT_WIDGET__
</div></section>
<footer><div class="foot"><div class="foot-grid">
<div><div class="brand"><img src="__LOGO__" alt="The Technical Server logo"><b>The Technical Server<br><span style="color:#fbbf24;font-size:15px">Sarkari Rojgar</span></b></div>
<p style="margin:0">Sarkari naukri, admit card, result aur answer key ki verified jaankari — official link ke saath, aasan Hindi me.</p>
<div class="socials">
<a href="https://www.youtube.com/@TheTechnicalServer" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24"><path d="M23 12s0-3.85-.46-5.58a2.9 2.9 0 0 0-2-2C18.75 4 12 4 12 4s-6.75 0-8.54.42a2.9 2.9 0 0 0-2 2C1 8.15 1 12 1 12s0 3.85.46 5.58a2.9 2.9 0 0 0 2 2C5.25 20 12 20 12 20s6.75 0 8.54-.42a2.9 2.9 0 0 0 2-2C23 15.85 23 12 23 12zM9.75 15.5v-7L15.5 12z"/></svg>YouTube</a>
<a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.81s-.01 3.54-.07 4.81c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.21 15.54 2.2 15.16 2.2 12s.01-3.54.07-4.81C2.42 3.96 3.94 2.42 7.15 2.27 8.42 2.21 8.8 2.2 12 2.2zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84zm0 10.15A4 4 0 1 1 16 12a4 4 0 0 1-4 3.99zm7.85-10.4a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z"/></svg>Instagram</a>
</div></div>
<div><h3>Sarkari Jaankari</h3><a href="#/jobs">💼 Latest Jobs</a><a href="#/admit">🎫 Admit Card</a><a href="#/results">🏆 Results</a><a href="#/answer">📝 Answer Key</a><a href="#/admission">🎓 Admission</a><a href="#/archive">🗄️ Archive (Expire)</a></div>
<div><h3>Student Ke Liye</h3><a href="tools/?v=20261228e">🛠️ Student Tools PRO</a><a href="https://thetechnicalserver.blogspot.com" target="_blank" rel="noopener">📰 Tech Blog</a><a href="https://www.youtube.com/@TheTechnicalServer?sub_confirmation=1" target="_blank" rel="noopener">▶️ YouTube Channel</a><a href="https://www.instagram.com/thetechnicalserver" target="_blank" rel="noopener">📸 Instagram Page</a></div>
<div><h3>Website Ke Baare Me</h3><a href="about/">About Us</a><a href="privacy-policy/">Privacy Policy</a><a href="terms-and-conditions/">Terms &amp; Conditions</a><a href="disclaimer/">Disclaimer</a><a href="cookie-policy/">Cookie Policy</a><a href="dmca/">DMCA</a><a href="contact/">Contact Us</a></div>
</div>
<div class="legal"><b>Disclaimer:</b> Ye website kisi sarkari vibhag ki official website nahi hai. Jaankari official notification se verify karke di jati hai, phir bhi form bharne se pehle official website par notification zaroor padhein. Kisi ko form ke naam par paise na dein.
<p style="margin:8px 0 0">© 2026 The Technical Server · Be technical &amp; change the world.</p></div>
</div></footer>
<script>
const DATA=__DATA__;
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function fmt(d){if(!d)return "—";const p=String(d).slice(0,10).split("-");if(p.length<3)return esc(d);return `${+p[2]} ${MONTHS[+p[1]-1]} ${p[0]}`}
function days(d){if(!d)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(d+"T00:00:00")-t)/864e5)}
const STATUS_MAP={"जारी हो गया":"Jaari Ho Gaya","अभी जारी नहीं हुआ":"Abhi Jaari Nahi Hua","लागू नहीं — कोई परीक्षा नहीं":"Laagu Nahi — Koi Exam Nahi"};
const statusText=x=>STATUS_MAP[x.status_hi]||x.status_hi||x.status||"";
function dateBadge(d,label,closed){const n=days(d);if(n===null)return "";if(n<0)return `<span class="badge gray">${closed||label+" Khatam"}</span>`;if(n===0)return `<span class="badge">Aaj ${label}!</span>`;const din=n===1?"1 Din Bacha":n+" Din Bache";if(n<=3)return `<span class="badge">${din}</span>`;if(n<=7)return `<span class="badge gold">${din}</span>`;return ""}
function titleHasPosts(j){if(!j.posts)return false;const t=String(j.title).replace(/,/g,"");return new RegExp("\\b"+j.posts+"\\s*(Contractual\\s*)?Posts\\b","i").test(t)}
const jobExpired=j=>{const n=days(j.last_date);return n!==null&&n<0};
const admitExpired=x=>{const n=days(x.exam_date);return n!==null&&n<0};
const answerExpired=x=>{const n=days(x.deadline_date);return n!==null&&n<0};
const byDate=(a,b)=>String(b.notification_date||b.added_date||"").localeCompare(String(a.notification_date||a.added_date||""));
const jobs=[...DATA.jobs].sort(byDate);
const admits=[...DATA.admit_cards].sort((a,b)=>{const x=days(a.exam_date),y=days(b.exam_date);if(x===null)return 1;if(y===null)return -1;if(x<0&&y>=0)return 1;if(y<0&&x>=0)return -1;return x-y});
const results=DATA.results, answers=DATA.answer_keys;
function jobLi(j){const add=j.posts&&!titleHasPosts(j)?` — ${Number(j.posts).toLocaleString("en-IN")} Posts`:"";return `<li><a href="${esc(j.id)}/">${esc(j.title)}${add}</a>${dateBadge(j.last_date,"Last Date","Last Date Khatam")}<span class="meta">Last Date: ${fmt(j.last_date)}${j.category?" · "+esc(j.category):""}</span></li>`}
function admitLi(x){return `<li><a href="${esc(x.id)}/">${esc(x.title)}</a>${dateBadge(x.exam_date,"Exam","Exam Khatam")}<span class="meta">Exam: ${fmt(x.exam_date)} · ${esc(statusText(x))}</span></li>`}
function resultLi(x){return `<li><a href="${esc(x.id)}/">${esc(x.title)}</a>${x.deadline_date?dateBadge(x.deadline_date,x.deadline_label||"Deadline",(x.deadline_label||"Deadline")+" Khatam"):""}<span class="meta">${esc(statusText(x))}${x.deadline_date?` · ${esc(x.deadline_label||"Deadline")}: ${fmt(x.deadline_date)}`:""}</span></li>`}
function answerLi(x){const closed=(x.deadline_label||"").includes("Objection")?"Objection Closed":"Key Dekhna Band";return `<li><a href="${esc(x.id)}/">${esc(x.title)}</a>${x.deadline_date?dateBadge(x.deadline_date,x.deadline_label||"Objection",closed):""}<span class="meta">Exam: ${fmt(x.exam_date)} · ${esc(statusText(x))}${x.deadline_date?` · ${esc(x.deadline_label||"Deadline")}: ${fmt(x.deadline_date)}`:""}</span></li>`}
function setNav(k){document.querySelectorAll("[data-nav]").forEach(a=>a.classList.toggle("active",a.dataset.nav===k))}
function home(){
 setNav("home");
 const activeJobs=jobs.filter(j=>!jobExpired(j)), activeAdmits=admits.filter(x=>!admitExpired(x)), activeAnswers=answers.filter(x=>!answerExpired(x));
 const expJobs=jobs.filter(jobExpired), expAdmits=admits.filter(admitExpired), expAnswers=answers.filter(answerExpired);
 const soon=activeJobs.filter(j=>days(j.last_date)!==null).sort((a,b)=>days(a.last_date)-days(b.last_date)).slice(0,6);
 app.innerHTML=`
 <div class="ticker"><span class="tag">🔥 Taza Update</span><span class="track"><span class="move">${activeJobs.slice(0,5).map(j=>esc(j.title.split("—")[0].trim())).join(" &nbsp;&nbsp;•&nbsp;&nbsp; ")}</span></span></div>
 <div class="stats">
  <div class="stat"><b>${activeJobs.length}</b><span>Latest Jobs</span></div>
  <div class="stat" style="border-color:#047857"><b>${activeAdmits.length}</b><span>Admit Card</span></div>
  <div class="stat" style="border-color:#1d4ed8"><b>${results.length}</b><span>Results</span></div>
  <div class="stat" style="border-color:#d97706"><b>${activeAnswers.length}</b><span>Answer Key</span></div>
 </div>
 <div class="grid">
  <section class="box jobs"><h2>💼 Latest Jobs</h2><ul>${activeJobs.slice(0,15).map(jobLi).join("")}</ul><a class="viewall" href="#/jobs">Saari ${activeJobs.length} Jobs Dekho →</a></section>
  <section class="box admit"><h2>🎫 Admit Card</h2><ul>${activeAdmits.slice(0,15).map(admitLi).join("")}</ul><a class="viewall" href="#/admit">Saare ${activeAdmits.length} Admit Card →</a></section>
  <section class="box result"><h2>🏆 Results</h2><ul>${results.slice(0,15).map(resultLi).join("")}</ul><a class="viewall" href="#/results">Saare ${results.length} Results →</a></section>
 </div>
 <section class="section"><h2>⏰ Last Date Jald Khatam Hone Wali Jobs</h2><div class="cards">
 ${soon.map(j=>`<div class="card"><a href="${esc(j.id)}/">${esc(j.title)}</a>${dateBadge(j.last_date,"Last Date","Last Date Khatam")}<span class="meta">${j.posts&&!titleHasPosts(j)?Number(j.posts).toLocaleString("en-IN")+" Posts · ":""}Last Date: ${fmt(j.last_date)}</span></div>`).join("")}
 </div></section>
 <section class="section"><h2>📝 Answer Key</h2><div class="list"><ul style="list-style:none;margin:0;padding:0">${activeAnswers.map(answerLi).join("")||'<li class="empty">Abhi koi answer key nahi hai.</li>'}</ul></div></section>
 <div class="promo">
  <a href="#/admission"><b>🎓 Admission</b><span>${(DATA.admissions||[]).length?(DATA.admissions.length+" admission ki jaankari — form, last date aur official link."):"School/college admission ki jaankari yahan milegi — nayi admission aate hi update hoga."}</span></a>
  <a href="tools/?v=20261228e"><b>🛠️ Student Tools PRO</b><span>Photo/signature exact KB me, passport sheet, ID card sheet, PDF tools — sab free, phone me hi banta hai, file upload nahi hoti.</span></a>
  <a href="https://thetechnicalserver.blogspot.com" target="_blank" rel="noopener"><b>📰 Tech Blog</b><span>Nayi technology, AI aur mobile/computer tips — aasan Hindi me step-by-step guide.</span></a>
 </div>
 <details class="archive"><summary>🗄️ Archive Dekho — Expire Ho Chuki Jaankari (${expJobs.length+expAdmits.length+expAnswers.length}) &nbsp;▾</summary>
 <div class="inner">
  <p style="color:#4b5563;font-weight:600">Ye jaankari expire ho chuki hai, isliye homepage ki main list me nahi dikhti. Poora archive kholne par hi dikhegi — <a href="#/archive"><b>Archive page kholo →</b></a></p>
  ${expJobs.length?`<h3>💼 Expire Jobs (${expJobs.length})</h3><ul>${expJobs.map(jobLi).join("")}</ul>`:""}
  ${expAdmits.length?`<h3>🎫 Exam Ho Chuke Admit Card (${expAdmits.length})</h3><ul>${expAdmits.map(admitLi).join("")}</ul>`:""}
  ${expAnswers.length?`<h3>📝 Objection Band Answer Key (${expAnswers.length})</h3><ul>${expAnswers.map(answerLi).join("")}</ul>`:""}
 </div></details>`;
}
function listPage(kind,query=""){
 setNav(kind);
 const active={jobs:jobs.filter(j=>!jobExpired(j)),admit:admits.filter(x=>!admitExpired(x)),answer:answers.filter(x=>!answerExpired(x))};
 const map={jobs:["💼 Latest Jobs",active.jobs,jobLi],admit:["🎫 Admit Card",active.admit,admitLi],results:["🏆 Results",results,resultLi],answer:["📝 Answer Key",active.answer,answerLi],admission:["🎓 Admission",DATA.admissions||[],resultLi]};
 if(kind==="archive"){
   const ej=jobs.filter(jobExpired),ea=admits.filter(admitExpired),ek=answers.filter(answerExpired);
   app.innerHTML=`<section class="section"><h2>🗄️ Archive — Expire Ho Chuki Jaankari (${ej.length+ea.length+ek.length})</h2>
   <div class="list"><p style="font-weight:600;color:#4b5563">Ye sab expire ho chuka hai. Nayi jaankari ke liye <a href="#/">Home</a> dekho.</p>
   <h3>💼 Expire Jobs (${ej.length})</h3><ul style="list-style:none;margin:0;padding:0">${ej.map(jobLi).join("")}</ul>
   <h3>🎫 Exam Ho Chuke Admit Card (${ea.length})</h3><ul style="list-style:none;margin:0;padding:0">${ea.map(admitLi).join("")}</ul>
   <h3>📝 Objection Band Answer Key (${ek.length})</h3><ul style="list-style:none;margin:0;padding:0">${ek.map(answerLi).join("")}</ul></div></section>`;
   return;
 }
 let [title,items,fn]=map[kind];
 if(query){const q=query.toLowerCase();items=jobs.filter(x=>JSON.stringify(x).toLowerCase().includes(q));fn=jobLi;title=`🔍 Search: ${query}`}
 let chips="";
 if(kind==="jobs"&&!query){
   const cats=["Sab",...new Set(active.jobs.map(j=>j.category).filter(Boolean))];
   chips=`<div class="chips">${cats.map((c,i)=>`<button class="chip${i?"":" active"}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
 }
 app.innerHTML=`<section class="section"><h2>${esc(title)} (${items.length})</h2>${chips}<div class="list"><ul style="list-style:none;margin:0;padding:0" id="listUl">${items.map(fn).join("")||'<li class="empty">Kuch nahi mila. Dusra naam search karke dekho.</li>'}</ul></div>${["jobs","admit","answer"].includes(kind)&&!query?'<p style="font-weight:700">🗄️ Expire ho chuki jaankari <a href="#/archive">Archive me dekho →</a></p>':""}</section>`;
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{
   document.querySelectorAll("[data-cat]").forEach(x=>x.classList.remove("active"));b.classList.add("active");
   const list=b.dataset.cat==="Sab"?active.jobs:active.jobs.filter(j=>j.category===b.dataset.cat);
   $("#listUl").innerHTML=list.map(jobLi).join("");
 });
}
function row(k,v){return v?`<tr><th>${k}</th><td>${esc(v)}</td></tr>`:""}
function jobDetail(id){
 const j=jobs.find(x=>x.id===id); if(!j)return listPage("jobs");
 setNav("jobs"); document.title=j.title+" — The Technical Server";
 const related=jobs.filter(x=>x.id!==id&&x.category===j.category&&!jobExpired(x)).slice(0,5);
 app.innerHTML=`<p><a class="back" href="#/jobs">← Saari Jobs</a></p><article class="detail">
 <span class="badge gold">${esc(j.category||"Sarkari Naukri")}</span>${dateBadge(j.last_date,"Last Date","Last Date Khatam")}
 <h1>${esc(j.title)}</h1>${j.title_hi?`<div class="hindi">${esc(j.title_hi)}</div>`:""}
 <table>
 ${row("कुल पद (Total Posts)",j.posts?Number(j.posts).toLocaleString("en-IN"):"")}
 ${row("विभाग (Organisation)",j.organisation)}
 ${row("Notification No.",j.notification_no)}
 ${row("Notification Date",j.notification_date?fmt(j.notification_date):"")}
 ${row("अंतिम तिथि (Last Date)",j.last_date_time||(j.last_date?fmt(j.last_date):""))}
 ${row("परीक्षा तिथि (Exam Date)",j.exam_date?fmt(j.exam_date):"")}
 ${row("आवेदन शुल्क (Fee)",j.fee)}${row("आयु सीमा (Age Limit)",j.age)}
 ${row("योग्यता (Qualification)",j.qualification)}${row("चयन प्रक्रिया (Selection)",j.selection)}
 ${row("क्षेत्र (Region)",j.region)}${row("Source",j.source)}
 </table>
 ${j.apply_url?`<a class="apply" href="${esc(j.apply_url)}" target="_blank" rel="noopener">✅ Official Website Par Apply Karo</a>`:""}
 ${j.instagram_post?`<a class="official" href="${esc(j.instagram_post)}" target="_blank" rel="noopener">📸 Instagram Reel Dekho</a>`:""}
 <div class="note">⚠️ Form bharne se pehle official notification zaroor padhein. Last date, fees aur eligibility official website par hi final maani jayegi.</div>
 ${related.length?`<h2>Isi Category Ki Aur Jobs</h2><ul>${related.map(jobLi).join("")}</ul>`:""}
 </article>`;
 window.scrollTo(0,0);
}
function itemDetail(kind,id){
 const conf={admit:[admits,"admit","🎫 Admit Card","Official Website Se Download Karo"],result:[results,"results","🏆 Result","Official Website Par Result Dekho"],answer:[answers,"answer","📝 Answer Key","Official Website Par Answer Key Dekho"]}[kind];
 const x=conf[0].find(v=>v.id===id); if(!x)return listPage(conf[1]);
 setNav(conf[1]); document.title=x.title+" — The Technical Server";
 app.innerHTML=`<p><a class="back" href="#/${conf[1]}">← Wapas</a></p><article class="detail">
 <span class="badge green">${esc(statusText(x))}</span><h1>${esc(x.title)}</h1>
 <table>${row("Status",statusText(x))}${row("परीक्षा तिथि (Exam Date)",x.exam_date?fmt(x.exam_date):"")}${row("पूरी जानकारी",x.note)}</table>
 ${x.official_url?`<a class="apply" href="${esc(x.official_url)}" target="_blank" rel="noopener">✅ ${conf[3]}</a>`:""}
 ${x.instagram_post?`<a class="official" href="${esc(x.instagram_post)}" target="_blank" rel="noopener">📸 Instagram Post Dekho</a>`:""}
 <div class="note">⚠️ Download/result sirf official website se hi check karein. Apna registration number aur password kisi ke saath share na karein.</div>
 </article>`;
 window.scrollTo(0,0);
}
function route(){
 document.title="The Technical Server — Sarkari Naukri, Admit Card, Result 2026";
 const h=location.hash.replace(/^#\/?/,""), parts=h.split("/").map(decodeURIComponent);
 if(!parts[0])return home();
 if(parts[0]==="job")return jobDetail(parts[1]);
 if(parts[0]==="admit"&&parts[1])return itemDetail("admit",parts[1]);
 if(parts[0]==="result")return itemDetail("result",parts[1]);
 if(parts[0]==="answer"&&parts[1])return itemDetail("answer",parts[1]);
 if(parts[0]==="search")return listPage("jobs",parts[1]||"");
 if(["jobs","admit","results","answer","admission","archive"].includes(parts[0]))return listPage(parts[0]);
 home();
}
$("#searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("#q").value.trim();if(q)location.hash="#/search/"+encodeURIComponent(q)});
addEventListener("hashchange",route);route();
</script>
</body>
</html>
"""

updated = public.get("last_updated") or ""
try:
    y, m, d = updated.split("-")
    months = ["January","February","March","April","May","June","July","August","September","October","November","December"]
    updated_h = f"{int(d)} {months[int(m)-1]} {y}"
except Exception:
    updated_h = updated

html = html.replace("__DATA__", json.dumps(public, ensure_ascii=False))
html = html.replace("__LOGO__", "assets/logo.svg?v=20261222")
html = html.replace("__UPDATED__", updated_h)
html = html.replace("__COMMENT_WIDGET__", comment_widget())
(ROOT / "index.html").write_text(html, encoding="utf-8")
(ROOT / ".nojekyll").write_text("", encoding="utf-8")
(ROOT / "robots.txt").write_text("User-agent: *\nAllow: /\n", encoding="utf-8")

# --- Static info pages (About / Privacy / Terms / Disclaimer / Cookie / DMCA / Contact) for AdSense review ---
ADSENSE_HEAD = '<meta name="google-adsense-account" content="ca-pub-5562782321944165">\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5562782321944165" crossorigin="anonymous"></script>'
INFO_LINKS = '<a href="../about/">About Us</a> · <a href="../privacy-policy/">Privacy Policy</a> · <a href="../terms-and-conditions/">Terms &amp; Conditions</a> · <a href="../disclaimer/">Disclaimer</a> · <a href="../cookie-policy/">Cookie Policy</a> · <a href="../dmca/">DMCA</a> · <a href="../contact/">Contact Us</a>'
def info_page(slug, title, body):
    d = ROOT / slug; d.mkdir(exist_ok=True)
    (d / "index.html").write_text(f"""<!DOCTYPE html>
<html lang="hi"><head><meta charset="UTF-8">
{ADSENSE_HEAD}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | The Technical Server</title>
<meta name="description" content="{title} — The Technical Server Sarkari Rojgar. Sarkari naukri, admit card, result aur student tools ki jaankari Hindi me.">
<link rel="canonical" href="https://thetechnicalserver.github.io/{slug}/">
<link rel="icon" href="../assets/logo.svg?v=20261222">
<style>body{{margin:0;font-family:system-ui,Arial,sans-serif;background:#fff;color:#111827;line-height:1.8}}
.wrap{{max-width:820px;margin:auto;padding:22px}}h1{{color:#b91c1c}}h2{{color:#991b1b;margin-top:28px}}a{{color:#1d4ed8}}
header{{background:#b91c1c;color:#fff;padding:14px 22px;font-weight:700}}header a{{color:#fff;text-decoration:none}}
footer{{background:linear-gradient(180deg,#1f2937,#0b1220);color:#d1d5db;padding:28px 22px;margin-top:30px;line-height:1.9;border-top:4px solid #f59e0b}}footer a{{color:#fbbf24;font-weight:700}}
.updated{{color:#6b7280;font-size:14px}}</style></head>
<body><header><a href="../">The Technical Server — Sarkari Rojgar</a></header>
<div class="wrap"><h1>{title}</h1><p class="updated">Last updated: 28 December 2026</p>{body}</div>
<footer><b style="color:#fff;font-size:18px">The Technical Server — Sarkari Rojgar</b><br>
<a href="../">🏠 Home</a> · <a href="../#/jobs">Latest Jobs</a> · <a href="../#/admit">Admit Card</a> · <a href="../#/results">Results</a> · <a href="../tools/?v=20261228e">🛠️ Student Tools</a> · <a href="../#/archive">🗄️ Archive</a><br>{INFO_LINKS}
<p style="color:#9ca3af">© 2026 The Technical Server · Be technical &amp; change the world.</p></footer></body></html>""", encoding="utf-8")
info_page("about", "About Us", """
<p><b>The Technical Server</b> students aur naukri ki taiyaari karne wale yuvaon ke liye sarkari naukri, admit card, result aur answer key ki jaankari aasan Hindi me deta hai.</p>
<h2>Hum kya karte hain</h2>
<ul>
<li>Har bharti ki jaankari <b>official notification / official website</b> se check karke likhte hain — pad (posts), important dates, application fee, umar seema (age limit), eligibility, syllabus aur selection process.</li>
<li>Har post me <b>direct official link</b> dete hain, taaki student bina bhatke seedha official website se form bhar sake, admit card download kar sake aur result dekh sake.</li>
<li>Exam city slip, admit card, answer key aur result aane par usi post ko update karte hain, taaki poori jaankari ek jagah mile.</li>
<li>Free <a href="../tools/">Student Tools</a> bhi dete hain — photo/signature compress aur crop, passport photo sheet, ID card sheet, PDF tools. Ye sab student ke apne browser me chalte hain, file kahin upload nahi hoti.</li>
</ul>
<h2>Hamara maksad</h2>
<p>Gaon-kasbe ke student ko sahi jaankari samay par mile, woh galat link aur farzi (fake) website se bache, aur form bharne ke naam par koi usse paise na le sake — yahi hamara maksad hai. Hum kisi bhi form, naukri ya result ke naam par paise nahi lete.</p>
<h2>Sach baat</h2>
<p>Ye website <b>kisi sarkari vibhag ki official website nahi hai</b> aur na hi hum kisi sarkari sanstha se jude hain. Yahan di gayi jaankari sirf sahayata ke liye hai — form bharne se pehle official notification zaroor padhein. Vistaar ke liye <a href="../disclaimer/">Disclaimer</a> padhein.</p>
<h2>Hamse juden</h2>
<p><a href="https://www.youtube.com/@TheTechnicalServer">YouTube — The Technical Server</a> · <a href="https://www.instagram.com/thetechnicalserver">Instagram — @thetechnicalserver</a> · <a href="https://thetechnicalserver.blogspot.com">Tech Blog</a></p>
<p>Koi sawal ya sujhav ho to <a href="../contact/">Contact page</a> se sampark karein.</p>""")
info_page("privacy-policy", "Privacy Policy", """
<p>The Technical Server (thetechnicalserver.github.io) aapki privacy ka samman karta hai. Is page par saaf likha hai ki hum kaunsi jaankari lete hain, kaunsi nahi lete, aur ads/cookies kaise kaam karte hain.</p>
<h2>Hum kya jaankari NAHI lete</h2>
<p>Ye website aapki koi personal jaankari — naam, mobile number, email, photo, signature, document, registration number ya password — collect nahi karti. Student Tools me photo, signature aur PDF aapke apne phone/computer ke <b>browser me hi</b> bante hain; file hamare ya kisi server par upload nahi hoti.</p>
<h2>Cookies aur Google AdSense</h2>
<p>Is website par <b>Google AdSense</b> ke ads dikh sakte hain. Google, ek third-party vendor ke roop me, cookies (jaise DoubleClick/DART cookie) ka use karke aapki is website aur dusri websites par visit ke aadhar par ads dikha sakta hai.</p>
<ul>
<li>Aap <a href="https://www.google.com/settings/ads">Google Ads Settings</a> me jaakar personalized (interest-based) ads band kar sakte hain.</li>
<li>Google data ka use kaise karta hai, iski jaankari yahan hai: <a href="https://policies.google.com/technologies/partner-sites">policies.google.com/technologies/partner-sites</a></li>
<li>Third-party ad networks ki cookies aap <a href="https://www.aboutads.info/choices/">aboutads.info/choices</a> se bhi band kar sakte hain.</li>
</ul>
<p>Cookies ki poori jaankari ke liye hamari <a href="../cookie-policy/">Cookie Policy</a> padhein.</p>
<h2>Log file aur aam jaankari</h2>
<p>Website host (GitHub Pages) aam technical log rakh sakta hai — jaise browser type, device, aur page khulne ka samay. Isse kisi vyakti ki pehchan nahi hoti aur hum iska koi personal istemal nahi karte.</p>
<h2>Comment</h2>
<p>Comment karne par aapka likha naam aur comment website par sabko dikhta hai. Apni personal jaankari — mobile number, OTP, password, registration number — comment me kabhi na likhein. Galat ya apmaanjanak comment hataya ja sakta hai.</p>
<h2>Baccho ki privacy</h2>
<p>Ye website aam taur par students ke liye hai. Hum jaan-bujhkar 13 saal se kam umar ke baccho ki personal jaankari collect nahi karte. Agar aapko lage ki kisi bacche ne personal jaankari de di hai, to <a href="../contact/">Contact page</a> se batayein, hum use hata denge.</p>
<h2>Bahari (external) link</h2>
<p>Form, admit card aur result ke link official sarkari websites ke hote hain. Un websites ki privacy policy alag hoti hai — wahan jaankari dene se pehle unki policy padh lein. Apna password/OTP kisi ke saath share na karein.</p>
<h2>Aapke adhikar</h2>
<p>Aap kabhi bhi apne browser ki settings se cookies band ya delete kar sakte hain, aur personalized ads upar diye link se band kar sakte hain. Privacy se juda koi sawal ho to <a href="../contact/">Contact page</a> se sampark karein.</p>
<h2>Policy me badlav</h2>
<p>Is policy me badlav hone par naya version isi page par "Last updated" date ke saath aa jayega.</p>""")
info_page("terms-and-conditions", "Terms &amp; Conditions", """
<p>Is website (thetechnicalserver.github.io) ka istemal karke aap in niyamon se sahmat hote hain. Sahmat na hon to website ka istemal na karein.</p>
<h2>1. Website ka maksad</h2>
<p>Ye website sarkari naukri, admit card, result, answer key ki jaankari aur free student tools sirf <b>jaankari aur sahayata</b> ke liye deti hai. Ye kisi sarkari vibhag ki official website nahi hai.</p>
<h2>2. Jaankari ki seema</h2>
<p>Hum jaankari official notification se verify karke dene ki poori koshish karte hain, phir bhi dates, fee, padon ki sankhya ya niyamon me official star par badlav ho sakta hai. <b>Form bharne se pehle official notification aur official website zaroor check karein.</b> Yahan di jaankari ke aadhar par hue kisi nuksaan ke liye hum zimmedaar nahi honge.</p>
<h2>3. Sahi istemal</h2>
<ul>
<li>Website ka galat istemal na karein — spam comment, galat jaankari failana, ya dusro ki personal jaankari likhna mana hai.</li>
<li>Student Tools ka istemal sirf apne sahi document/photo ke liye karein. Farzi document banana kanoonan galat hai.</li>
<li>Website ki samagri (content) bina anumati ke copy karke apni site par na lagayein.</li>
</ul>
<h2>4. Bahari link</h2>
<p>Website par diye gaye official aur bahari link dusri websites par le jate hain. Un websites ki samagri aur niyamon ke liye hum zimmedaar nahi hain.</p>
<h2>5. Ads</h2>
<p>Website par Google AdSense ke ads dikh sakte hain. Ads par click karna ya na karna poori tarah aapki marzi hai. Kisi ad me dikhi cheez ki zimmedaari usi advertiser ki hoti hai.</p>
<h2>6. Paise ki baat</h2>
<p>Hum form bharne, naukri dilane ya result badalne ke naam par <b>kabhi paise nahi lete</b>. Koi hamare naam par paise maange to woh farzi hai — use paise na dein.</p>
<h2>7. Badlav</h2>
<p>Hum in niyamon ko samay-samay par badal sakte hain. Naya version isi page par date ke saath aa jayega. Website istemal jaari rakhna naye niyamon ki sahmati maana jayega.</p>
<p>Sawal ho to <a href="../contact/">Contact page</a> se sampark karein.</p>""")
info_page("disclaimer", "Disclaimer / Declaration", """
<h2>Declaration — hum kaun hain, kaun nahi</h2>
<p><b>The Technical Server ek niji (private) jaankari website hai.</b> Hum Bharat Sarkar, kisi rajya sarkar, ya kisi bhi sarkari vibhag, board, commission ya sanstha se <b>jude hue nahi hain</b> aur na hi unki taraf se bolte hain. Website par dikhe vibhag/board ke naam sirf us bharti ki pehchan ke liye hain.</p>
<h2>Jaankari kahan se aati hai</h2>
<p>Yahan di gayi jaankari official notification, official website aur official press note se check karke aasan Hindi me likhi jati hai. Har post me official link diya jata hai taaki aap khud verify kar sakein.</p>
<h2>Galti ki sambhavna</h2>
<p>Poori savdhani ke baad bhi typing ya samajhne me galti ho sakti hai, aur official star par date/fee/niyam badal bhi sakte hain. Isliye:</p>
<ul>
<li>Form bharne se pehle <b>official notification poora padhein</b>.</li>
<li>Last date, fee aur eligibility official website par khud check karein.</li>
<li>Yahan ki jaankari aur official notification me antar ho to <b>official notification hi maanya</b> hoga.</li>
</ul>
<h2>Naukri ki guarantee nahi</h2>
<p>Hum sirf jaankari dete hain. Kisi naukri me chayan (selection) ki koi guarantee hum nahi dete aur na hi koi sifarish ya setting karte hain.</p>
<h2>Paise se savdhaan</h2>
<p>Form, admit card, result ya naukri ke naam par koi paise maange to samajh lein woh farzi hai. Sarkari form ki fee sirf official website par hi jama karein. Apna OTP, password aur registration number kisi ko na dein.</p>
<h2>Galti dikhe to batayein</h2>
<p>Koi jaankari galat lage to <a href="../contact/">Contact page</a> se batayein — hum check karke turant sudhaarenge.</p>""")
info_page("cookie-policy", "Cookie Policy", """
<p>Cookie ek chhoti si file hoti hai jo website aapke browser me rakhti hai, taaki website sahi chale aur ads dikh sakein. Is page par bataya gaya hai ki yahan kaunsi cookies lag sakti hain.</p>
<h2>Kaunsi cookies lagti hain</h2>
<ul>
<li><b>Zaroori (essential) cookies:</b> website aur Student Tools ke sahi chalne ke liye — jaise aapki chuni hui theme ya tool ki setting yaad rakhna. Inse personal jaankari collect nahi hoti.</li>
<li><b>Ads cookies (Google AdSense):</b> Google aur uske partners cookies ka use karke aapki ruchi ke hisaab se ads dikha sakte hain aur ye gin sakte hain ki ad kitni baar dikha.</li>
<li><b>Comment cookies:</b> comment karne par aapka naam yaad rakhne ke liye cookie lag sakti hai, taaki dobara naam na likhna pade.</li>
</ul>
<h2>Cookies band kaise karein</h2>
<ul>
<li>Browser ki settings me jaakar cookies band ya delete kar sakte hain. Kuch cookies band karne se kuch suvidhaein theek se kaam nahi karengi.</li>
<li>Personalized ads band karne ke liye: <a href="https://www.google.com/settings/ads">Google Ads Settings</a></li>
<li>Third-party ad cookies ke liye: <a href="https://www.aboutads.info/choices/">aboutads.info/choices</a></li>
</ul>
<h2>Aur jaankari</h2>
<p>Google cookies ka use kaise karta hai: <a href="https://policies.google.com/technologies/cookies">policies.google.com/technologies/cookies</a>. Hamari <a href="../privacy-policy/">Privacy Policy</a> bhi padhein.</p>""")
info_page("dmca", "DMCA / Copyright Policy", """
<p>The Technical Server dusro ke copyright ka samman karta hai. Website par likhi jaankari hum apne shabdon me, official notification ke aadhar par likhte hain. Sarkari notification ki jaankari (dates, fee, eligibility) tathya (facts) hai — us par kisi ka copyright nahi hota.</p>
<h2>Aapki samagri yahan dikhe to</h2>
<p>Agar aapko lagta hai ki is website par aapki copyright wali samagri (photo, likha hua content, logo) bina anumati ke lagi hai, to <a href="../contact/">Contact page</a> se hamein batayein aur ye jaankari dein:</p>
<ul>
<li>Aapka naam aur sampark ka tareeka</li>
<li>Kaunsi samagri aapki hai aur is website ke kis page (URL) par hai</li>
<li>Ye ghoshna ki aap copyright ke malik hain ya unki taraf se bolne ke adhikari hain</li>
</ul>
<p>Sahi shikayat milne par hum jaanch karke samagri turant hata denge ya sahi credit de denge.</p>
<h2>Hamari samagri</h2>
<p>Is website ka likha content, design aur logo The Technical Server ka hai. Bina anumati ke poora content copy karke dusri website par lagana mana hai. Jaankari share karne ke liye page ka link share karein.</p>""")
info_page("contact", "Contact Us", """
<p>Koi jaankari galat lagi, koi bharti miss ho gayi, Student Tools me dikkat aayi, ya koi sujhav hai — hamein batayein, hum theek karenge.</p>
<h2>Sampark ke tareeke</h2>
<ul>
<li>Instagram: <a href="https://www.instagram.com/thetechnicalserver">@thetechnicalserver</a> par message karein</li>
<li>YouTube: <a href="https://www.youtube.com/@TheTechnicalServer">The Technical Server</a> ke video par comment karein</li>
<li>Website ke kisi bhi page ke neeche comment section me sawal likhein</li>
</ul>
<h2>Jawab me samay</h2>
<p>Hum har sahi sawal ka jawab dene ki koshish karte hain. Bharti ki last date nazdeek ho to official website par khud bhi check kar lein, jawab ka intezaar karke date na nikalne dein.</p>
<p><b>Note:</b> Hum form bharne ke naam par kisi se paise nahi lete. Koi hamare naam par paise maange to turant savdhaan ho jayein aur hamein batayein. Apna OTP/password kabhi kisi ko na dein — hum bhi kabhi nahi maangte.</p>""")


(ROOT / "404.html").write_text('<!DOCTYPE html><meta charset="utf-8"><title>The Technical Server</title><script>location.replace("./"+location.hash)</script><p><a href="./">Home par jao</a></p>\n', encoding="utf-8")
(ROOT / "README.md").write_text(f"""# The Technical Server — Sarkari Rojgar (GitHub Pages)

Sarkari Result style ka alag sarkari blog — Latest Jobs, Admit Card, Results aur Answer Key.
Ye ARIPH ke existing tech blog (thetechnicalserver.blogspot.com) se bilkul alag hai.

- Jobs: {len(public['jobs'])} · Admit Card: {len(public['admit_cards'])} · Results: {len(public['results'])} · Answer Key: {len(public['answer_keys'])}
- Last updated: {public.get('last_updated')}
- Data source: `data/jobs.json` (official notification se verified)

## GitHub Pages par live karna
1. GitHub par public repo banao — main site ke liye repo ka naam `TheTechnicalServer.github.io` rakho.
2. Is folder ki saari files repo me upload/push karo (`index.html` root me hona chahiye).
3. Repo → Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.
4. Kuch minute me site live: https://thetechnicalserver.github.io/

## Update karna
Nayi job `data/jobs.json` me add karke `build.py` chalao, phir nayi `index.html` push kar do.
""", encoding="utf-8")

from detail_pages import build_pages
pages = build_pages(ROOT, public, updated_h)
print(f"Detail pages: {pages}")
zip_path = pathlib.Path.home() / "workspace/goals/the-technical-server-sarkari-rojgar-website/files/the-technical-server-github-pages-blog.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(ROOT.rglob("*")):
        if p.is_file() and p.suffix != ".py" and p.name != "logo.jpg":
            z.write(p, p.relative_to(ROOT))
print(f"Built index.html {len(html)//1024} KB | jobs={len(public['jobs'])} admit={len(public['admit_cards'])} results={len(public['results'])} answer={len(public['answer_keys'])}")
print("ZIP:", zip_path, zip_path.stat().st_size//1024, "KB")
