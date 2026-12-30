/* The Technical Server — Supabase comments (vanilla JS, REST API)
   Publishable key public hai; asal suraksha Supabase RLS policies hain
   (anon sirf padh sakta hai is_hidden=false aur naya comment daal sakta hai). */
(function () {
  var SUPABASE_URL = "https://xuloynfnznxfmcelvnek.supabase.co";
  var SUPABASE_KEY = "sb_publishable_e9JkjyZdzj1CRikAR6Keeg_yYAr4ad9";
  var root = document.getElementById("tts-comments");
  if (!root) return;
  var pagePath = location.pathname.replace(/index\.html$/, "");
  if (pagePath.length > 1 && pagePath.slice(-1) !== "/") pagePath += "/";

  var style = document.createElement("style");
  style.textContent =
    ".tts-c{font-family:inherit}.tts-c .tts-list{margin:14px 0}" +
    ".tts-c .tts-item{border:1px solid #e5e7eb;border-left:5px solid #b91c1c;border-radius:10px;padding:11px 13px;margin:0 0 10px;background:#fff}" +
    ".tts-c .tts-name{font-weight:900;color:#991b1b}.tts-c .tts-date{color:#6b7280;font-size:12.5px;font-weight:600;margin-left:8px}" +
    ".tts-c .tts-text{margin-top:4px;line-height:1.65;white-space:pre-wrap;word-break:break-word}" +
    ".tts-c input[type=text],.tts-c textarea{width:100%;box-sizing:border-box;border:1.5px solid #9ca3af;border-radius:9px;padding:11px;font:inherit;font-size:16px;margin:0 0 10px;background:#fff;color:#111827}" +
    ".tts-c textarea{min-height:96px;resize:vertical}" +
    ".tts-c button{background:#b91c1c;color:#fff;border:0;border-radius:9px;padding:12px 22px;font:inherit;font-weight:900;font-size:16px;cursor:pointer}" +
    ".tts-c button:disabled{opacity:.55;cursor:wait}" +
    ".tts-c .tts-msg{font-weight:800;margin:10px 0;line-height:1.6}" +
    ".tts-c .tts-empty{color:#4b5563;font-weight:700;padding:8px 0}" +
    ".tts-c .tts-hp{display:none!important}" +
    ".tts-c .tts-label{display:block;font-weight:900;margin:0 0 6px;color:#111827}" +
    ".tts-c .tts-reply{margin:8px 0 0 22px;border:1px solid #fde68a;border-left:5px solid #d97706;border-radius:10px;padding:10px 12px;background:#fffbeb}" +
    ".tts-c .tts-author-name{font-weight:900;color:#92400e}" +
    ".tts-c .tts-badge{display:inline-block;background:#b45309;color:#fff;font-size:11.5px;font-weight:900;border-radius:20px;padding:2px 9px;margin-left:7px;vertical-align:1px}";
  document.head.appendChild(style);

  root.className = "tts-c";
  root.innerHTML =
    '<div class="tts-list" id="ttsList"><p class="tts-empty">⏳ Comments load ho rahe hain…</p></div>' +
    '<form id="ttsForm" autocomplete="off">' +
    '<label class="tts-label" for="ttsName">👤 आपका नाम</label>' +
    '<input type="text" id="ttsName" maxlength="40" placeholder="Yahan apna naam likho" aria-label="आपका नाम">' +
    '<label class="tts-label" for="ttsText">💬 आपका Comment / सवाल</label>' +
    '<textarea id="ttsText" maxlength="1000" placeholder="अपनी राय / सवाल लिखें…" aria-label="अपनी राय / सवाल लिखें"></textarea>' +
    '<input type="text" id="ttsHp" class="tts-hp" tabindex="-1" aria-hidden="true" placeholder="website">' +
    '<button type="submit" id="ttsBtn">💬 Comment करें</button>' +
    '<p class="tts-msg" id="ttsMsg" role="status"></p></form>' +
    '<p style="color:#4b5563;font-size:13.5px;line-height:1.6">Login ki zaroorat nahi hai — naam likhkar seedha comment karo. Apna mobile number, OTP ya password comment me kabhi na likhein. Galat/spam comment admin hata dega.</p>';

  var listEl = document.getElementById("ttsList");
  var msgEl = document.getElementById("ttsMsg");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" }) +
        ", " + d.toLocaleTimeString("hi-IN", { hour: "numeric", minute: "2-digit" });
    } catch (e) { return ""; }
  }
  function headers(extra) {
    var h = { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function itemHtml(r, isReply) {
    var author = r.is_author === true;
    var nameHtml = author
      ? '<span class="tts-author-name">' + esc(r.name) + '</span><span class="tts-badge">✔ Author</span>'
      : '<span class="tts-name">' + esc(r.name) + "</span>";
    return '<div class="' + (isReply ? "tts-reply" : "tts-item") + '">' + nameHtml +
      '<span class="tts-date">' + esc(fmtDate(r.created_at)) + "</span>" +
      '<div class="tts-text">' + esc(r.comment) + "</div></div>";
  }
  function render(rows) {
    var top = rows.filter(function (r) { return !r.parent_id; });
    if (!top.length) {
      listEl.innerHTML = '<p class="tts-empty">Abhi tak koi comment nahi hai — pehla comment aap karo! 👇</p>';
      return;
    }
    var replies = {};
    rows.forEach(function (r) {
      if (r.parent_id) (replies[r.parent_id] = replies[r.parent_id] || []).push(r);
    });
    listEl.innerHTML = top.map(function (r) {
      var html = itemHtml(r, false);
      (replies[r.id] || []).forEach(function (rep) { html += itemHtml(rep, true); });
      return html;
    }).join("");
  }
  function load() {
    var q = SUPABASE_URL + "/rest/v1/comments?select=id,parent_id,is_author,name,comment,created_at" +
      "&page_path=eq." + encodeURIComponent(pagePath) +
      "&is_hidden=eq.false&order=created_at.asc&limit=200";
    return fetch(q, { headers: headers() })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(render)
      .catch(function () {
        listEl.innerHTML = '<p class="tts-empty">Comments abhi load nahi ho paaye. Page refresh karke phir dekho.</p>';
      });
  }
  load();

  try {
    var saved = localStorage.getItem("tts_comment_name");
    if (saved) document.getElementById("ttsName").value = saved;
  } catch (e) {}

  document.getElementById("ttsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("ttsName").value.trim();
    var text = document.getElementById("ttsText").value.trim();
    var hp = document.getElementById("ttsHp").value.trim();
    var btn = document.getElementById("ttsBtn");
    msgEl.style.color = "#b91c1c";
    if (hp) { msgEl.textContent = "Comment nahi gaya. Dobara koshish karo."; return; }
    if (name.length < 1 || name.length > 40) { msgEl.textContent = "Pehle apna naam likho (40 akshar tak)."; return; }
    if (text.length < 1 || text.length > 1000) { msgEl.textContent = "Comment likho (1000 akshar tak)."; return; }
    var links = (text.match(/https?:\/\/|www\./gi) || []).length;
    if (links > 1) { msgEl.textContent = "Comment me zyada link nahi chalenge. Link hatakar phir bhejo."; return; }
    var last = 0;
    try { last = +localStorage.getItem("tts_last_comment") || 0; } catch (err) {}
    var wait = Math.ceil((30000 - (Date.now() - last)) / 1000);
    if (last && wait > 0) { msgEl.textContent = "Thoda ruko — agla comment " + wait + " second baad kar sakte ho."; return; }
    btn.disabled = true;
    msgEl.style.color = "#374151";
    msgEl.textContent = "Comment bhej raha hai…";
    fetch(SUPABASE_URL + "/rest/v1/comments", {
      method: "POST",
      headers: headers({ "Content-Type": "application/json", "Prefer": "return=minimal" }),
      body: JSON.stringify({ page_path: pagePath, name: name, comment: text })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      try {
        localStorage.setItem("tts_last_comment", String(Date.now()));
        localStorage.setItem("tts_comment_name", name);
      } catch (err) {}
      document.getElementById("ttsText").value = "";
      msgEl.style.color = "#047857";
      msgEl.textContent = "✅ Comment ho gaya! Neeche dikh raha hai.";
      return load();
    }).catch(function () {
      msgEl.style.color = "#b91c1c";
      msgEl.textContent = "Comment nahi gaya — internet check karke dobara koshish karo.";
    }).then(function () { btn.disabled = false; });
  });
})();
