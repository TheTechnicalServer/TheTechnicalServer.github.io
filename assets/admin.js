/* The Technical Server — Comment Admin Panel (Supabase Auth + REST)
   Sirf admin login se khulta hai. Token sessionStorage me rehta hai
   (tab band = logout). Publishable key public hai; asal suraksha
   Supabase RLS hai — authenticated policy sirf admin account ko hai,
   aur naye signups band hain. */
(function () {
  var SUPABASE_URL = "https://xuloynfnznxfmcelvnek.supabase.co";
  var SUPABASE_KEY = "sb_publishable_e9JkjyZdzj1CRikAR6Keeg_yYAr4ad9";
  var AUTHOR_NAME = "The Technical Server";

  var loginBox = document.getElementById("loginBox");
  var panelBox = document.getElementById("panelBox");
  var loginMsg = document.getElementById("loginMsg");
  var listEl = document.getElementById("adminList");
  var countEl = document.getElementById("adminCount");
  var searchEl = document.getElementById("adminSearch");
  var allRows = [];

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
  function token() { try { return sessionStorage.getItem("tts_admin_token") || ""; } catch (e) { return ""; } }
  function headers(extra) {
    var h = { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + (token() || SUPABASE_KEY) };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = headers(opts.headers);
    return fetch(SUPABASE_URL + path, opts).then(function (r) {
      if (r.status === 401) { logout("Session khatam ho gaya — dobara login karo."); throw new Error("401"); }
      if (!r.ok) throw new Error(r.status);
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }

  function showPanel(email) {
    loginBox.style.display = "none";
    panelBox.style.display = "block";
    document.getElementById("adminEmail").textContent = email || "";
    loadComments();
  }
  function logout(msg) {
    try { sessionStorage.removeItem("tts_admin_token"); sessionStorage.removeItem("tts_admin_email"); } catch (e) {}
    panelBox.style.display = "none";
    loginBox.style.display = "block";
    if (msg) { loginMsg.style.color = "#b91c1c"; loginMsg.textContent = msg; }
  }
  document.getElementById("logoutBtn").addEventListener("click", function () { logout("Logout ho gaya."); });

  document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = document.getElementById("adminLoginEmail").value.trim();
    var password = document.getElementById("adminLoginPassword").value;
    var btn = document.getElementById("loginBtn");
    btn.disabled = true;
    loginMsg.style.color = "#374151";
    loginMsg.textContent = "Login ho raha hai…";
    fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (data) {
      try {
        sessionStorage.setItem("tts_admin_token", data.access_token);
        sessionStorage.setItem("tts_admin_email", email);
      } catch (err) {}
      document.getElementById("adminLoginPassword").value = "";
      showPanel(email);
    }).catch(function () {
      loginMsg.style.color = "#b91c1c";
      loginMsg.textContent = "Login nahi hua — email ya password galat hai.";
    }).then(function () { btn.disabled = false; });
  });

  function loadComments() {
    listEl.innerHTML = '<p class="empty">⏳ Comments load ho rahe hain…</p>';
    api("/rest/v1/comments?select=id,parent_id,is_author,is_hidden,page_path,name,comment,created_at&order=created_at.desc&limit=500")
      .then(function (rows) { allRows = rows || []; render(); })
      .catch(function () { listEl.innerHTML = '<p class="empty">Comments load nahi hue. Refresh karke dekho.</p>'; });
  }
  document.getElementById("refreshBtn").addEventListener("click", loadComments);
  searchEl.addEventListener("input", render);

  function render() {
    var q = searchEl.value.trim().toLowerCase();
    var rows = allRows.filter(function (r) {
      if (!q) return true;
      return (r.name + " " + r.comment + " " + r.page_path).toLowerCase().indexOf(q) !== -1;
    });
    var hiddenCount = allRows.filter(function (r) { return r.is_hidden; }).length;
    countEl.textContent = "Kul " + allRows.length + " comments (" + hiddenCount + " hidden)" +
      (q ? " — search me " + rows.length + " mile" : "");
    if (!rows.length) { listEl.innerHTML = '<p class="empty">Koi comment nahi mila.</p>'; return; }
    listEl.innerHTML = rows.map(function (r) {
      var badges = "";
      if (r.is_author) badges += '<span class="badge author">✔ Author reply</span>';
      if (r.parent_id && !r.is_author) badges += '<span class="badge reply">Reply</span>';
      if (r.is_hidden) badges += '<span class="badge hidden">Hidden</span>';
      return '<div class="item' + (r.is_hidden ? " is-hidden" : "") + '" data-id="' + esc(r.id) + '">' +
        '<div class="meta"><span class="name">' + esc(r.name) + "</span>" + badges +
        '<span class="date">' + esc(fmtDate(r.created_at)) + "</span></div>" +
        '<div class="page">Page: <a href="' + esc(r.page_path) + '" target="_blank" rel="noopener">' + esc(r.page_path) + "</a></div>" +
        '<div class="text">' + esc(r.comment) + "</div>" +
        '<div class="actions">' +
        '<button type="button" data-act="reply">↩️ Reply</button>' +
        '<button type="button" data-act="hide">' + (r.is_hidden ? "👁️ Unhide" : "🙈 Hide") + "</button>" +
        '<button type="button" data-act="delete" class="danger">🗑️ Delete</button></div>' +
        '<div class="reply-box" style="display:none">' +
        '<textarea maxlength="1000" placeholder="Author reply likho…"></textarea>' +
        '<button type="button" data-act="send-reply" class="primary">✔ Author Reply Bhejo</button>' +
        '<span class="reply-msg"></span></div></div>';
    }).join("");
  }

  listEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var item = btn.closest(".item");
    var id = item.getAttribute("data-id");
    var row = allRows.filter(function (r) { return r.id === id; })[0];
    if (!row) return;
    var act = btn.getAttribute("data-act");

    if (act === "reply") {
      var box = item.querySelector(".reply-box");
      box.style.display = box.style.display === "none" ? "block" : "none";
      if (box.style.display === "block") box.querySelector("textarea").focus();
      return;
    }
    if (act === "send-reply") {
      var ta = item.querySelector(".reply-box textarea");
      var msg = item.querySelector(".reply-msg");
      var text = ta.value.trim();
      if (!text) { msg.textContent = "Pehle reply likho."; return; }
      btn.disabled = true;
      msg.textContent = "Bhej raha hai…";
      api("/rest/v1/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({
          page_path: row.page_path,
          parent_id: row.parent_id || row.id,
          is_author: true,
          is_hidden: false,
          name: AUTHOR_NAME,
          comment: text
        })
      }).then(function () { loadComments(); })
        .catch(function () { btn.disabled = false; msg.textContent = "Reply nahi gaya — dobara koshish karo."; });
      return;
    }
    if (act === "hide") {
      btn.disabled = true;
      api("/rest/v1/comments?id=eq." + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ is_hidden: !row.is_hidden })
      }).then(loadComments).catch(function () { btn.disabled = false; alert("Hide/Unhide nahi hua — dobara koshish karo."); });
      return;
    }
    if (act === "delete") {
      if (!confirm("Ye comment hamesha ke liye delete kar dein?\n\n" + row.name + ": " + row.comment.slice(0, 120))) return;
      btn.disabled = true;
      api("/rest/v1/comments?id=eq." + encodeURIComponent(id), { method: "DELETE" })
        .then(loadComments)
        .catch(function () { btn.disabled = false; alert("Delete nahi hua — dobara koshish karo."); });
    }
  });

  if (token()) {
    var savedEmail = "";
    try { savedEmail = sessionStorage.getItem("tts_admin_email") || ""; } catch (e) {}
    showPanel(savedEmail);
  }
})();
