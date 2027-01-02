/* The Technical Server — Ek hi Admin Dashboard (sirf yehi ek admin page hai)
   Ek login screen, ek email/password: blog project + SelfPrint project
   dono me wahi credentials se login try hota hai. Jo login ho jaye uske
   section chalte hain, jo fail ho uski wajah saaf dikhti hai.
   Password kabhi save nahi hota; token sirf memory me (refresh = logout),
   15 minute inactive = logout. Publishable key public hai, asal suraksha RLS. */
(function () {
  "use strict";
  var ADMIN_EMAIL = "thetechnicalserver@gmail.com";
  var BLOG = { url: "https://xuloynfnznxfmcelvnek.supabase.co", key: "sb_publishable_e9JkjyZdzj1CRikAR6Keeg_yYAr4ad9", token: "", email: "", uid: "", ok: false, err: "", isAdmin: false };
  var SP = { url: "https://dnikunyxpqeyncbbucjh.supabase.co", key: "sb_publishable_bffwGSmDKUEHYGDk6cuH9A_dFla1R0G", token: "", email: "", uid: "", ok: false, err: "", isAdmin: false };
  var AUTHOR_NAME = "The Technical Server";
  var comments = [], shops = [], orders = [], notifs = [], resets = [], payRange = "today", resetReqId = null;
  var idleTimer = null, IDLE_MS = 15 * 60 * 1000;

  function $(id) { return document.getElementById(id); }
  /* Login se pehle sirf login page — dashboard poori tarah chhupa rahe */
  $("app").hidden = true; $("app").style.display = "none";
  $("loginWrap").hidden = false; $("loginWrap").style.display = "";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    if (!iso) return "-";
    try { return new Date(iso).toLocaleString("hi-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return "-"; }
  }
  function fmtDay(iso) {
    if (!iso) return "-";
    try { return new Date(iso).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "numeric" }); }
    catch (e) { return "-"; }
  }
  function addEyeIcons(root) {
    (root || document).querySelectorAll('input[type="password"]:not([data-eye])').forEach(function (inp) {
      inp.dataset.eye = "1";
      var wrap = document.createElement("div"); wrap.className = "pwwrap";
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      var b = document.createElement("button");
      b.type = "button"; b.className = "eye"; b.textContent = "👁️";
      b.title = "Password dikhao / chhupao"; b.setAttribute("aria-label", "Password dikhao ya chhupao");
      b.onclick = function () {
        inp.type = inp.type === "password" ? "text" : "password";
        b.textContent = inp.type === "password" ? "👁️" : "🙈"; inp.focus();
      };
      wrap.appendChild(b);
    });
  }

  function api(proj, path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ "apikey": proj.key, "Authorization": "Bearer " + (proj.token || proj.key) }, opts.headers || {});
    return fetch(proj.url + path, opts).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + " " + t.slice(0, 200)); });
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }
  function loginProj(proj, email, password) {
    return fetch(proj.url + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "apikey": proj.key, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (r) {
      if (!r.ok) throw new Error("email/password is project me nahi mila (" + r.status + ")");
      return r.json();
    }).then(function (d) {
      proj.token = d.access_token; proj.email = email; proj.ok = true; proj.err = "";
      if (d.user) proj.uid = d.user.id;
    }).catch(function (e) {
      proj.token = ""; proj.ok = false; proj.err = e.message;
    });
  }

  function armIdle() {
    if (!BLOG.token && !SP.token) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { logout("15 minute inactive rehne par suraksha ke liye logout ho gaya."); }, IDLE_MS);
  }
  ["mousemove", "keydown", "touchstart", "click", "scroll"].forEach(function (ev) {
    document.addEventListener(ev, armIdle, { passive: true });
  });
  function logout(msg) {
    BLOG.token = ""; SP.token = ""; BLOG.ok = SP.ok = false;
    BLOG.isAdmin = SP.isAdmin = false;
    clearTimeout(idleTimer);
    $("app").hidden = true; $("app").style.display = "none";
    $("loginWrap").hidden = false; $("loginWrap").style.display = "";
    if ($("nonAdminLogoutBtn")) $("nonAdminLogoutBtn").hidden = true;
    if (msg) { $("loginMsg").style.color = "#b91c1c"; $("loginMsg").textContent = msg; }
  }
  $("logoutBtn").onclick = function () { logout("Logout ho gaya."); };
  if ($("nonAdminLogoutBtn")) $("nonAdminLogoutBtn").onclick = function () {
    logout("Logout ho gaya. Ab admin email se login karo.");
  };

  /* ---------- Section navigation ---------- */
  document.querySelectorAll("#sideNav button").forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll("#sideNav button").forEach(function (x) { x.classList.toggle("active", x === b); });
      document.querySelectorAll("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.sec; });
      $("secTitle").textContent = b.textContent.trim().replace(/\s+\d+$/, "");
      $("sidebar").classList.remove("open");
    };
  });
  $("hambBtn").onclick = function () { $("sidebar").classList.toggle("open"); };
  $("refreshBtn").onclick = loadAll;

  /* ---------- Galat try par cooldown (account lock NAHI hota) ----------
     5 galat try = 60 second rukna padega, uske baad phir 5 galat try =
     5 minute. Account band/lock nahi hota, sahi password cooldown ke
     baad chalega. State localStorage me hai taaki refresh se cooldown
     na hate. Asli suraksha Supabase Auth + RLS hai, ye sirf extra rok hai. */
  var COOLDOWN_KEY = "tts_admin_login_cooldown";
  var cooldownTimer = null;
  function cooldownState() {
    try {
      var s = JSON.parse(localStorage.getItem(COOLDOWN_KEY) || "{}");
      return { fails: Number(s.fails) || 0, level: Number(s.level) || 0, until: Number(s.until) || 0 };
    } catch (e) { return { fails: 0, level: 0, until: 0 }; }
  }
  function cooldownSave(s) {
    try { localStorage.setItem(COOLDOWN_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function cooldownRemaining() {
    return Math.max(0, Math.ceil((cooldownState().until - Date.now()) / 1000));
  }
  function showCooldown() {
    var left = cooldownRemaining(), btn = $("loginBtn");
    clearInterval(cooldownTimer);
    if (!left) { btn.disabled = false; btn.textContent = "Login karo"; return false; }
    btn.disabled = true;
    var tick = function () {
      var s = cooldownRemaining();
      if (!s) {
        clearInterval(cooldownTimer);
        btn.disabled = false; btn.textContent = "Login karo";
        $("loginMsg").style.color = "#047857";
        $("loginMsg").textContent = "Cooldown khatm — ab sahi email/password se phir login karo. Account lock nahi hua tha.";
        return;
      }
      btn.textContent = "Cooldown: " + s + " second ruko";
      $("loginMsg").style.color = "#b91c1c";
      $("loginMsg").textContent = "Bahut galat try ho gayi — suraksha ke liye " + s +
        " second ka cooldown hai. Account lock nahi hua hai; cooldown ke baad sahi password chalega.";
    };
    tick();
    cooldownTimer = setInterval(tick, 1000);
    return true;
  }
  function noteFailedTry() {
    var s = cooldownState();
    s.fails += 1;
    if (s.fails >= 5) {
      var waitSec = s.level === 0 ? 60 : 300;
      s.until = Date.now() + waitSec * 1000;
      s.level += 1; s.fails = 0;
      cooldownSave(s);
      return waitSec;
    }
    cooldownSave(s);
    return 0;
  }
  function resetCooldown() {
    try { localStorage.removeItem(COOLDOWN_KEY); } catch (e) {}
    clearInterval(cooldownTimer);
  }
  showCooldown();

  /* ---------- Login: ek baar, dono project ---------- */
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (showCooldown()) return;
    var email = $("loginEmail").value.trim(), password = $("loginPassword").value;
    var btn = $("loginBtn"); btn.disabled = true;
    if ($("nonAdminLogoutBtn")) $("nonAdminLogoutBtn").hidden = true;
    $("loginMsg").style.color = "#374151";
    $("loginMsg").textContent = "Login ho raha hai — blog aur SelfPrint dono me…";
    Promise.all([loginProj(BLOG, email, password), loginProj(SP, email, password)])
      .then(function () {
        $("loginPassword").value = "";
        if (!BLOG.ok && !SP.ok) {
          $("app").hidden = true; $("app").style.display = "none";
          $("loginWrap").hidden = false; $("loginWrap").style.display = "";
          var waitSec = noteFailedTry();
          if (waitSec) { showCooldown(); return; }
          var leftTries = 5 - cooldownState().fails;
          $("loginMsg").style.color = "#b91c1c";
          $("loginMsg").textContent = "Login nahi hua — email/password galat hai. Account lock nahi hota, " +
            "lekin " + leftTries + " aur galat try par cooldown lagega (pehle 60 second, phir 5 minute).";
          return;
        }
        return verifyAdminAndOpen();
      })
      .then(function () { if (!cooldownRemaining()) btn.disabled = false; });
  });

  /* Admin check bina dashboard kabhi nahi khulta: blog admin email YA
     SelfPrint shops.is_admin — dono me se ek pakka ho tabhi openApp.
     Jo project admin nahi hai uska token turant saaf kar dete hain taaki
     non-admin account se koi data load hi na ho. */
  function verifyAdminAndOpen() {
    BLOG.isAdmin = BLOG.ok && (BLOG.email || "").toLowerCase() === ADMIN_EMAIL;
    var checkSp = SP.ok
      ? api(SP, "/rest/v1/shops?owner_id=eq." + encodeURIComponent(SP.uid) + "&select=id,is_admin")
          .then(function (rows) {
            SP.isAdmin = (SP.email || "").toLowerCase() === ADMIN_EMAIL || !!(rows && rows[0] && rows[0].is_admin);
          })
          .catch(function () {
            SP.isAdmin = (SP.email || "").toLowerCase() === ADMIN_EMAIL;
          })
      : Promise.resolve();
    return checkSp.then(function () {
      if (BLOG.ok && !BLOG.isAdmin) {
        BLOG.token = ""; BLOG.ok = false;
        BLOG.err = "login ho gaya lekin ye blog admin account nahi hai";
      }
      if (SP.ok && !SP.isAdmin) {
        SP.token = ""; SP.ok = false;
        SP.err = "login ho gaya lekin ye SelfPrint admin account nahi hai";
      }
      if (!BLOG.isAdmin && !SP.isAdmin) {
        BLOG.token = ""; SP.token = ""; BLOG.ok = SP.ok = false;
        $("app").hidden = true; $("app").style.display = "none";
        $("loginWrap").hidden = false; $("loginWrap").style.display = "";
        $("loginMsg").style.color = "#b91c1c";
        $("loginMsg").textContent = "⚠️ Ye account admin nahi hai, isliye dashboard nahi khulega. " +
          "Admin email (" + ADMIN_EMAIL + ") se login karo.";
        if ($("nonAdminLogoutBtn")) $("nonAdminLogoutBtn").hidden = false;
        return;
      }
      resetCooldown();
      return openApp();
    });
  }

  function statusHtml() {
    var h = "";
    h += BLOG.ok
      ? '<div class="okbox">✅ <b>Blog admin login ho gaya</b> (' + esc(BLOG.email) + ") — comments, AI Model Update aur AI Photo Enhance setting chalegi.</div>"
      : '<div class="warnbox">⚠️ <b>Blog admin login nahi hua:</b> ' + esc(BLOG.err) + " — blog comments/AI setting nahi chalegi. Wahi email/password rakho jo blog admin ka hai.</div>";
    if (SP.ok && SP.isAdmin) {
      h += '<div class="okbox">✅ <b>SelfPrint admin login ho gaya</b> (' + esc(SP.email) + ") — dukaan info, order, payment, notification, password reset sab chalega.</div>";
    } else {
      h += '<div class="warnbox">⚠️ <b>SelfPrint admin login nahi hua:</b> ' + esc(SP.err) + " — SelfPrint par <b>isi admin email aur isi password</b> wala account rakho, tab tak SelfPrint wale section khaali rahenge.</div>";
    }
    return h;
  }

  /* Sirf verifyAdminAndOpen() se bulaya jata hai — admin pakka hone ke baad hi */
  function openApp() {
    if (!BLOG.isAdmin && !SP.isAdmin) return Promise.resolve();
    $("loginWrap").hidden = true; $("loginWrap").style.display = "none";
    $("app").hidden = false; $("app").style.display = "";
    window.scrollTo(0, 0);
    $("whoEmail").textContent = BLOG.ok ? BLOG.email : SP.email;
    addEyeIcons();
    armIdle();
    return loadAll();
  }

  function loadAll() {
    $("statusBox").innerHTML = statusHtml();
    renderSettings();
    var jobs = [];
    if (BLOG.ok) { jobs.push(loadComments()); checkEnhance(); checkModel(); }
    else { comments = []; renderComments(); checkModel(); }
    if (SP.ok) {
      jobs.push(Promise.all([
        api(SP, "/rest/v1/shops?select=*&order=created_at.desc&limit=1000").catch(function () { return []; }),
        api(SP, "/rest/v1/orders?select=*&order=created_at.desc&limit=1000").catch(function () { return []; }),
        api(SP, "/rest/v1/notifications?select=*&order=created_at.desc&limit=200").catch(function () { return []; }),
        api(SP, "/rest/v1/reset_requests?select=*&order=created_at.desc&limit=200").catch(function () { return []; })
      ]).then(function (r) { shops = r[0] || []; orders = r[1] || []; notifs = r[2] || []; resets = r[3] || []; }));
    } else { shops = []; orders = []; notifs = []; resets = []; }
    return Promise.all(jobs).then(renderAll);
  }

  /* ---------- Blog comments ---------- */
  function loadComments() {
    return api(BLOG, "/rest/v1/comments?select=id,parent_id,is_author,is_hidden,page_path,name,comment,created_at&order=created_at.desc&limit=500")
      .then(function (rows) { comments = rows || []; })
      .catch(function () { comments = []; });
  }
  function renderComments() {
    var q = $("commentSearch").value.trim().toLowerCase();
    var rows = comments.filter(function (r) {
      return !q || (r.name + " " + r.comment + " " + r.page_path).toLowerCase().indexOf(q) !== -1;
    });
    var hidden = comments.filter(function (r) { return r.is_hidden; }).length;
    $("commentCount").textContent = BLOG.ok
      ? comments.length + " comments (" + hidden + " hidden)" + (q ? " — " + rows.length + " mile" : "")
      : "Blog login nahi hai — comments nahi dikhenge.";
    $("commentList").innerHTML = rows.map(function (r) {
      var badges = "";
      if (r.is_author) badges += '<span class="badge author">✔ Author reply</span>';
      if (r.parent_id && !r.is_author) badges += '<span class="badge reply">Reply</span>';
      if (r.is_hidden) badges += '<span class="badge hiddenb">Hidden</span>';
      return '<div class="citem' + (r.is_hidden ? " is-hidden" : "") + '" data-id="' + esc(r.id) + '">' +
        '<div><span class="cname">' + esc(r.name) + "</span>" + badges +
        '<span class="cdate">' + esc(fmtDate(r.created_at)) + "</span></div>" +
        '<div class="cpage">Page: ' + (safePageHref(r.page_path)
          ? '<a href="' + esc(safePageHref(r.page_path)) + '" target="_blank" rel="noopener noreferrer">' + esc(r.page_path) + "</a>"
          : esc(r.page_path)) + "</div>" +
        '<div class="ctext">' + esc(r.comment) + "</div>" +
        '<div class="cactions">' +
        '<button type="button" data-act="reply">↩️ Reply</button>' +
        '<button type="button" data-act="hide">' + (r.is_hidden ? "👁️ Unhide" : "🙈 Hide") + "</button>" +
        '<button type="button" data-act="delete" class="danger">🗑️ Delete</button></div>' +
        '<div class="reply-box" style="display:none">' +
        '<textarea maxlength="1000" placeholder="Reply likho…"></textarea>' +
        '<button type="button" data-act="send-reply" class="primary">✔ Reply bhejo</button>' +
        '<span class="reply-msg"></span></div></div>';
    }).join("") || '<p class="small">Koi comment nahi mila.</p>';
  }
  $("commentSearch").addEventListener("input", renderComments);
  /* page_path user-side data hai — link sirf https:// ya apni site ke
     /path par bane; javascript:/data://// jaisi scheme par link nahi,
     sirf text dikhega. */
  function safePageHref(p) {
    var s = String(p || "").trim();
    if (/^https:\/\//i.test(s)) return s;
    if (s === "/" || /^\/[^\/\\]/.test(s)) return s;
    return "";
  }
  $("commentList").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]"); if (!btn) return;
    var item = btn.closest(".citem"), id = item.getAttribute("data-id");
    var row = comments.filter(function (r) { return r.id === id; })[0]; if (!row) return;
    var act = btn.getAttribute("data-act");
    if (act === "reply") {
      var box = item.querySelector(".reply-box");
      box.style.display = box.style.display === "none" ? "block" : "none";
      if (box.style.display === "block") box.querySelector("textarea").focus();
      return;
    }
    if (act === "send-reply") {
      var ta = item.querySelector(".reply-box textarea"), msg = item.querySelector(".reply-msg");
      var text = ta.value.trim();
      if (!text) { msg.textContent = "Reply likho."; return; }
      btn.disabled = true; msg.textContent = "Bhej rahe hain…";
      api(BLOG, "/rest/v1/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ page_path: row.page_path, parent_id: row.parent_id || row.id, is_author: true, is_hidden: false, name: AUTHOR_NAME, comment: text })
      }).then(function () { return loadComments(); }).then(renderAll)
        .catch(function () { btn.disabled = false; msg.textContent = "Reply nahi gaya, phir try karo."; });
      return;
    }
    if (act === "hide") {
      btn.disabled = true;
      api(BLOG, "/rest/v1/comments?id=eq." + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ is_hidden: !row.is_hidden })
      }).then(function () { return loadComments(); }).then(renderAll)
        .catch(function () { btn.disabled = false; alert("Kaam nahi hua, phir try karo."); });
      return;
    }
    if (act === "delete") {
      if (!confirm("Ye comment hamesha ke liye delete kar dein?\n\n" + row.name + ": " + row.comment.slice(0, 120))) return;
      btn.disabled = true;
      api(BLOG, "/rest/v1/comments?id=eq." + encodeURIComponent(id), { method: "DELETE" })
        .then(function () { return loadComments(); }).then(renderAll)
        .catch(function () { btn.disabled = false; alert("Delete nahi hua, phir try karo."); });
    }
  });

  /* ---------- AI Photo Enhance (blog project) ---------- */
  var ENH_DEFAULTS = { enabled: true, brightness: 0.88, colour: 1.28, contrast: 1.08, sharpness: 1.05, denoise: 0.18, upscale: 1.6 };
  var ENH_SLIDERS = [
    { id: "enhBrightness", field: "brightness", min: 70, max: 110 },
    { id: "enhColour", field: "colour", min: 100, max: 160 },
    { id: "enhContrast", field: "contrast", min: 90, max: 130 },
    { id: "enhSharpness", field: "sharpness", min: 0, max: 200 },
    { id: "enhDenoise", field: "denoise", min: 0, max: 50 },
    { id: "enhUpscale", field: "upscale", min: 100, max: 200 }
  ];
  var enhPublished = null, enhDraft = null, enhReady = false;
  function enhStatus(msg, color) { var el = $("enhStatus"); if (el) { el.textContent = msg; el.style.color = color || "#374151"; } }
  function enhClamp(v, s) {
    v = Math.round(Number(v));
    if (!isFinite(v)) v = Math.round(ENH_DEFAULTS[s.field] * 100);
    return Math.max(s.min, Math.min(s.max, v));
  }
  function enhSetSliders(config) {
    var c = config || ENH_DEFAULTS;
    ENH_SLIDERS.forEach(function (s) {
      var input = $(s.id), val = $(s.id + "Val"); if (!input) return;
      input.value = enhClamp((c[s.field] == null ? ENH_DEFAULTS[s.field] : c[s.field]) * 100, s);
      if (val) val.textContent = input.value;
    });
  }
  function enhConfig() {
    var c = { enabled: true };
    ENH_SLIDERS.forEach(function (s) {
      c[s.field] = enhClamp($(s.id) ? $(s.id).value : ENH_DEFAULTS[s.field] * 100, s) / 100;
    });
    return c;
  }
  function enhSame(a, b) {
    if (!a || !b) return false;
    return ENH_SLIDERS.every(function (s) {
      var av = a[s.field] == null ? ENH_DEFAULTS[s.field] : Number(a[s.field]);
      var bv = b[s.field] == null ? ENH_DEFAULTS[s.field] : Number(b[s.field]);
      return Math.abs(av - bv) < 0.001;
    });
  }
  function enhRow(table) {
    return api(BLOG, "/rest/v1/" + table + "?key=eq.ai_photo_enhance&select=key,config,version,updated_at")
      .then(function (rows) { return rows && rows.length ? rows[0] : null; });
  }
  function enhUpsert(table, config, version) {
    return api(BLOG, "/rest/v1/" + table + "?on_conflict=key", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ key: "ai_photo_enhance", config: config, version: version, updated_at: new Date().toISOString() })
    }).then(function (rows) { return rows && rows.length ? rows[0] : null; });
  }
  function enhButtons(disabled) {
    ["enhDraftBtn", "enhLiveBtn"].forEach(function (id) { var b = $(id); if (b) b.disabled = disabled || !enhReady; });
  }
  function checkEnhance(successMsg) {
    if (!BLOG.ok) { enhStatus("⚠️ Blog login nahi hai — AI setting nahi chalegi.", "#b91c1c"); enhButtons(true); return; }
    enhStatus("⏳ Setting check ho rahi hai…");
    Promise.all([enhRow("tool_settings_draft"), enhRow("tool_settings_published")])
      .then(function (res) {
        enhDraft = res[0]; enhPublished = res[1]; enhReady = true;
        enhSetSliders(enhDraft ? enhDraft.config : (enhPublished ? enhPublished.config : ENH_DEFAULTS));
        enhButtons(false);
        var liveVersion = enhPublished ? enhPublished.version : 0;
        if (successMsg) { enhStatus(successMsg, "#047857"); return; }
        if (enhDraft && (!enhPublished || !enhSame(enhDraft.config, enhPublished.config))) {
          enhStatus("🆕 Naya update taiyaar hai — live karne ke liye ek click karo. (Abhi live version " + liveVersion + " hai)", "#b45309");
        } else {
          enhStatus("✅ Sab live hai, koi naya update nahi. (Live version " + liveVersion + ")", "#047857");
        }
      })
      .catch(function () {
        enhReady = false; enhSetSliders(ENH_DEFAULTS); enhButtons(true);
        enhStatus("⚠️ Setting check nahi ho payi — thodi der me Refresh karke dekho.", "#b91c1c");
      });
  }
  ENH_SLIDERS.forEach(function (s) {
    var input = $(s.id); if (!input) return;
    input.addEventListener("input", function () {
      var val = $(s.id + "Val"); if (val) val.textContent = input.value;
      if (enhReady) enhStatus("✏️ Setting badli hai — Draft save karo, ya seedha ek click me live karo.", "#b45309");
    });
  });
  $("enhDraftBtn").onclick = function () {
    if (!enhReady) return;
    enhButtons(true); enhStatus("⏳ Draft save ho raha hai…");
    var version = enhDraft ? enhDraft.version : (enhPublished ? enhPublished.version : 1);
    enhUpsert("tool_settings_draft", enhConfig(), version)
      .then(function () { return checkEnhance("💾 Draft save ho gaya — abhi sabke liye live nahi hai."); })
      .catch(function () { enhButtons(false); enhStatus("❌ Draft save nahi hua — phir try karo.", "#b91c1c"); });
  };
  $("enhLiveBtn").onclick = function () {
    if (!enhReady) return;
    enhButtons(true); enhStatus("⏳ Sabke liye live ho raha hai…");
    var config = enhConfig();
    var draftVersion = enhDraft ? enhDraft.version : (enhPublished ? enhPublished.version : 1);
    var nextVersion = (enhPublished ? enhPublished.version : 0) + 1;
    enhUpsert("tool_settings_draft", config, draftVersion)
      .then(function () { return enhUpsert("tool_settings_published", config, nextVersion); })
      .then(function () { return checkEnhance("✅ Live ho gaya (version " + nextVersion + ") — kisi ko update ka message nahi jayega."); })
      .catch(function () { enhButtons(false); enhStatus("❌ Live nahi hua — phir try karo.", "#b91c1c"); });
  };


  /* ---------- AI Model Update (blog project, key=ai_model) ----------
     Slider setting se bilkul alag: ye asli AI model (BG removal) badalta hai.
     Draft + ek click live; website silent check karke naya model use karti
     hai, load fail ho to purana default model. User ko prompt kabhi nahi. */
  var MODEL_DEFAULT = { enabled: true, model_id: "Xenova/modnet", model_version: "default", model_url: "https://huggingface.co/Xenova/modnet" };
  var modelPublished = null, modelDraft = null, modelReady = false;
  function modelStatus(msg, color) { var el = $("modelStatus"); if (el) { el.textContent = msg; el.style.color = color || "#374151"; } }
  function modelCleanId(raw) {
    var s = String(raw || "").trim();
    var m = s.match(/huggingface\.co\/([A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*)/);
    if (m) s = m[1];
    s = s.replace(/^\/+|\/+$/g, "");
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)?$/.test(s) || s.indexOf("..") >= 0) return "";
    return s.slice(0, 140);
  }
  function modelConfigFromForm() {
    var id = modelCleanId($("modelId").value) || modelCleanId($("modelUrl").value);
    if (!id) return null;
    var url = String($("modelUrl").value || "").trim();
    if (url && !/^https:\/\//i.test(url)) url = "";
    return {
      enabled: !!$("modelEnabled").checked,
      model_id: id,
      model_version: String($("modelVersion").value || "").trim().slice(0, 40) || "1",
      model_url: url.slice(0, 300)
    };
  }
  function modelFillForm(c) {
    c = c || MODEL_DEFAULT;
    $("modelId").value = c.model_id || MODEL_DEFAULT.model_id;
    $("modelVersion").value = c.model_version || "";
    $("modelUrl").value = c.model_url || "";
    $("modelEnabled").checked = c.enabled !== false;
  }
  function modelSame(a, b) {
    if (!a || !b) return false;
    return a.model_id === b.model_id && String(a.model_version || "") === String(b.model_version || "") &&
      (a.enabled !== false) === (b.enabled !== false);
  }
  function modelRow(table) {
    return api(BLOG, "/rest/v1/" + table + "?key=eq.ai_model&select=key,config,version,updated_at")
      .then(function (rows) { return rows && rows.length ? rows[0] : null; });
  }
  function modelUpsert(table, config, version) {
    return api(BLOG, "/rest/v1/" + table + "?on_conflict=key", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ key: "ai_model", config: config, version: version, updated_at: new Date().toISOString() })
    }).then(function (rows) { return rows && rows.length ? rows[0] : null; });
  }
  function modelButtons(disabled) {
    ["modelDraftBtn", "modelLiveBtn"].forEach(function (id) { var b = $(id); if (b) b.disabled = disabled || !modelReady; });
  }
  function modelLiveBox() {
    var box = $("modelLiveBox"); if (!box) return;
    if (!BLOG.ok) { box.className = "warnbox"; box.innerHTML = "⚠️ Blog login nahi hai — AI Model Update nahi chalega."; return; }
    var live = modelPublished ? modelPublished.config : null;
    var h = live
      ? "✅ <b>Abhi live model:</b> " + esc(live.model_id || "-") + " · version " + esc(live.model_version || "-") +
        " · live version " + esc(modelPublished.version) + " · last update " + esc(fmtDate(modelPublished.updated_at)) +
        (live.enabled === false ? " · <b>band hai</b> (purana default model chal raha hai)" : "")
      : "✅ <b>Abhi live model:</b> Xenova/modnet (website ka purana default) — abhi tak koi naya model live nahi kiya gaya.";
    if (modelDraft && (!modelPublished || !modelSame(modelDraft.config, modelPublished.config))) {
      h += "<br>🆕 <b>Draft me naya model taiyaar hai:</b> " + esc(modelDraft.config.model_id || "-") +
        " · version " + esc(modelDraft.config.model_version || "-") + " — live karne ke liye ek click karo.";
    }
    box.className = "okbox"; box.innerHTML = h;
  }
  function checkModel(successMsg) {
    if (!BLOG.ok) { modelReady = false; modelButtons(true); modelLiveBox(); modelStatus("⚠️ Blog login nahi hai — AI Model Update nahi chalega.", "#b91c1c"); return; }
    modelStatus("⏳ Model check ho raha hai…");
    Promise.all([modelRow("tool_settings_draft"), modelRow("tool_settings_published")])
      .then(function (res) {
        modelDraft = res[0]; modelPublished = res[1]; modelReady = true;
        modelFillForm(modelDraft ? modelDraft.config : (modelPublished ? modelPublished.config : MODEL_DEFAULT));
        modelButtons(false); modelLiveBox();
        if (successMsg) { modelStatus(successMsg, "#047857"); return; }
        if (modelDraft && (!modelPublished || !modelSame(modelDraft.config, modelPublished.config))) {
          modelStatus("🆕 Naya model draft me taiyaar hai — live karne ke liye ek click karo.", "#b45309");
        } else {
          modelStatus("✅ Sab live hai, koi naya model draft me nahi hai.", "#047857");
        }
      })
      .catch(function () {
        modelReady = false; modelButtons(true);
        modelStatus("⚠️ Model check nahi ho paya — thodi der me Refresh karke dekho.", "#b91c1c");
      });
  }
  ["modelId", "modelVersion", "modelUrl", "modelEnabled"].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener("input", function () {
      if (modelReady) modelStatus("✏️ Model badla hai — Draft save karo, ya seedha ek click me live karo.", "#b45309");
    });
  });
  $("modelResetBtn").onclick = function () {
    modelFillForm(MODEL_DEFAULT);
    modelStatus("↩️ Purana default model bhar diya hai — live karne ke liye ek click karo.", "#b45309");
  };
  $("modelDraftBtn").onclick = function () {
    if (!modelReady) return;
    var config = modelConfigFromForm();
    if (!config) { modelStatus("❌ Model naam/ID sahi likho, jaise Xenova/modnet", "#b91c1c"); return; }
    modelButtons(true); modelStatus("⏳ Draft save ho raha hai…");
    var version = modelDraft ? modelDraft.version : (modelPublished ? modelPublished.version : 1);
    modelUpsert("tool_settings_draft", config, version)
      .then(function () { return checkModel("💾 Draft save ho gaya — abhi sabke liye live nahi hai."); })
      .catch(function () { modelButtons(false); modelStatus("❌ Draft save nahi hua — phir try karo.", "#b91c1c"); });
  };
  $("modelLiveBtn").onclick = function () {
    if (!modelReady) return;
    var config = modelConfigFromForm();
    if (!config) { modelStatus("❌ Model naam/ID sahi likho, jaise Xenova/modnet", "#b91c1c"); return; }
    modelButtons(true); modelStatus("⏳ Naya model sabke liye live ho raha hai…");
    var draftVersion = modelDraft ? modelDraft.version : (modelPublished ? modelPublished.version : 1);
    var nextVersion = (modelPublished ? modelPublished.version : 0) + 1;
    modelUpsert("tool_settings_draft", config, draftVersion)
      .then(function () { return modelUpsert("tool_settings_published", config, nextVersion); })
      .then(function () { return checkModel("✅ Naya model live ho gaya (version " + nextVersion + ") — user ko update ka message nahi jayega, naya model apne aap chalega."); })
      .catch(function () { modelButtons(false); modelStatus("❌ Live nahi hua — phir try karo.", "#b91c1c"); });
  };

  /* ---------- SelfPrint helpers ---------- */
  function shopName(id) {
    var s = shops.filter(function (x) { return x.id === id; })[0];
    return s ? s.shop_name : (id || "-");
  }
  function payBadge(o) {
    if (o.payment_status === "paid") return '<span class="badge pay-paid">✅ Paid</span>';
    if (o.payment_status === "cash") return '<span class="badge pay-cash">✅ Cash</span>';
    if (o.payment_screenshot) return '<span class="badge pay-shot">💰 Screenshot</span>';
    return '<span class="badge pay-pending">⏳ Baki</span>';
  }
  function dateRange(kind, fromVal, toVal) {
    var now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (kind === "today") return [start, new Date(start.getTime() + 864e5)];
    if (kind === "7d") return [new Date(start.getTime() - 6 * 864e5), new Date(start.getTime() + 864e5)];
    if (kind === "30d") return [new Date(start.getTime() - 29 * 864e5), new Date(start.getTime() + 864e5)];
    if (kind === "month") return [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 1)];
    if (kind === "custom" && fromVal && toVal) return [new Date(fromVal + "T00:00:00"), new Date(toVal + "T23:59:59")];
    return [new Date(0), new Date(864e13)];
  }
  function paymentStats(list, from, to) {
    var inRange = list.filter(function (o) { var t = new Date(o.created_at); return t >= from && t < to; });
    function sum(f) { return inRange.filter(f).reduce(function (a, o) { return a + Number(o.amount || 0); }, 0); }
    return {
      list: inRange, count: inRange.length, total: sum(function () { return true; }),
      paid: sum(function (o) { return o.payment_status === "paid"; }),
      cash: sum(function (o) { return o.payment_status === "cash"; }),
      pending: sum(function (o) { return !o.payment_status || o.payment_status === "pending"; })
    };
  }

  function renderOverview() {
    var today = paymentStats(orders, dateRange("today")[0], dateRange("today")[1]);
    var month = paymentStats(orders, dateRange("month")[0], dateRange("month")[1]);
    var openResets = resets.filter(function (r) { return r.status === "pending"; }).length;
    $("ovStats").innerHTML =
      '<div class="stat red"><b>' + (BLOG.ok ? comments.length : "—") + "</b><span>Blog comments</span></div>" +
      '<div class="stat green"><b>' + (SP.ok ? shops.length : "—") + "</b><span>SelfPrint dukaan</span></div>" +
      '<div class="stat violet"><b>' + (SP.ok ? today.count : "—") + "</b><span>Aaj ke order</span></div>" +
      '<div class="stat amber"><b>' + (SP.ok ? "₹" + (today.paid + today.cash) : "—") + "</b><span>Aaj payment</span></div>" +
      '<div class="stat green"><b>' + (SP.ok ? "₹" + (month.paid + month.cash) : "—") + "</b><span>Is mahine payment</span></div>" +
      '<div class="stat red"><b>' + (SP.ok ? openResets : "—") + "</b><span>Password reset baki</span></div>";
    $("ovShops").innerHTML = shops.slice(0, 8).map(function (s) {
      return "<tr><td><b>" + esc(s.shop_name) + "</b>" + (s.is_admin ? ' <span class="badge pay-shot">Admin</span>' : "") +
        "</td><td>" + esc(s.owner_name || "XYZ") + "</td><td>" + esc(s.mobile || "-") + "</td><td>" +
        esc(s.email || "-") + "</td><td>" + fmtDay(s.created_at) + "</td></tr>";
    }).join("") || '<tr><td colspan="5">Koi dukaan nahi mili' + (SP.ok ? "." : " — SelfPrint login nahi hai.") + "</td></tr>";
    $("ovOrders").innerHTML = orders.slice(0, 8).map(function (o) {
      return "<tr><td>" + fmtDate(o.created_at) + "</td><td>" + esc(shopName(o.shop_id)) + "</td><td>" +
        esc(o.customer_name || "XYZ") + "</td><td><b>₹" + esc(o.amount) + "</b></td><td>" + payBadge(o) +
        "</td><td>" + esc(o.status) + "</td></tr>";
    }).join("") || '<tr><td colspan="6">Koi order nahi.</td></tr>';
  }

  function renderShops() {
    var q = $("shopSearch").value.toLowerCase();
    $("shopRows").innerHTML = shops.filter(function (s) {
      return !q || [s.shop_name, s.owner_name, s.mobile, s.email].join(" ").toLowerCase().indexOf(q) !== -1;
    }).map(function (s) {
      return "<tr><td><b>" + esc(s.shop_name) + "</b>" + (s.is_admin ? ' <span class="badge pay-shot">Admin</span>' : "") +
        '<br><span class="small">' + esc(s.slug) + "</span></td><td>" + esc(s.owner_name || "XYZ") +
        "</td><td>" + esc(s.mobile || "-") + "</td><td>" + esc(s.email || "-") + "</td><td>₹" +
        esc(s.rate_bw) + " / ₹" + esc(s.rate_colour) + "</td><td>" + esc(s.upi_id || "-") + "</td><td>" +
        fmtDay(s.created_at) + "</td><td>" + orders.filter(function (o) { return o.shop_id === s.id; }).length + "</td></tr>";
    }).join("") || '<tr><td colspan="8">Koi dukaan nahi mili.</td></tr>';
  }
  $("shopSearch").addEventListener("input", renderShops);

  function renderOrders() {
    var q = $("orderSearch").value.toLowerCase();
    $("orderRows").innerHTML = orders.filter(function (o) {
      return !q || [shopName(o.shop_id), o.customer_name, (o.tracking_token || "").slice(0, 6)].join(" ").toLowerCase().indexOf(q) !== -1;
    }).slice(0, 300).map(function (o) {
      return "<tr><td>" + fmtDate(o.created_at) + "</td><td><b>" + esc((o.tracking_token || "").slice(0, 6).toUpperCase()) +
        "</b></td><td>" + esc(shopName(o.shop_id)) + "</td><td>" + esc(o.customer_name || "XYZ") + "</td><td>" +
        (o.colour === "colour" ? "Colour" : "B&W") + " · " + esc(o.pages) + "p × " + esc(o.copies) +
        "</td><td><b>₹" + esc(o.amount) + "</b></td><td>" + payBadge(o) + "</td><td>" + esc(o.status) + "</td></tr>";
    }).join("") || '<tr><td colspan="8">Koi order nahi mila.</td></tr>';
  }
  $("orderSearch").addEventListener("input", renderOrders);

  function renderPayments() {
    var range = dateRange(payRange, $("payFrom").value, $("payTo").value);
    var st = paymentStats(orders, range[0], range[1]);
    $("payStats").innerHTML =
      '<div class="stat red"><b>₹' + st.total + "</b><span>Kul amount (" + st.count + " order)</span></div>" +
      '<div class="stat green"><b>₹' + st.paid + "</b><span>UPI Paid</span></div>" +
      '<div class="stat violet"><b>₹' + st.cash + "</b><span>Cash mila</span></div>" +
      '<div class="stat amber"><b>₹' + st.pending + "</b><span>Payment baki</span></div>";
    $("payRows").innerHTML = st.list.slice(0, 300).map(function (o) {
      return "<tr><td>" + fmtDay(o.created_at) + "</td><td>" + esc(shopName(o.shop_id)) + "</td><td><b>" +
        esc((o.tracking_token || "").slice(0, 6).toUpperCase()) + "</b></td><td>" + esc(o.customer_name || "XYZ") +
        "</td><td><b>₹" + esc(o.amount) + "</b></td><td>" + payBadge(o) + "</td></tr>";
    }).join("") || '<tr><td colspan="6">Is date me koi order nahi.</td></tr>';
  }
  document.querySelectorAll("#payFilters [data-range]").forEach(function (b) {
    b.onclick = function () {
      payRange = b.dataset.range;
      document.querySelectorAll("#payFilters [data-range]").forEach(function (x) { x.classList.toggle("on", x === b); });
      renderPayments();
    };
  });

  function renderNotifForm() {
    $("checkList").innerHTML = shops.map(function (s) {
      return '<label class="checkrow"><input type="checkbox" class="shopCheck" value="' + esc(s.id) + '"> ' +
        esc(s.shop_name) + ' <span class="small">(' + esc(s.owner_name || "XYZ") + " · " + esc(s.mobile || "-") + ")</span></label>";
    }).join("") || '<p class="small">Koi dukaan nahi hai.</p>';
    $("sentList").innerHTML = notifs.slice(0, 30).map(function (n) {
      return '<div class="notif"><b>' + esc(n.title) + "</b><br>" + esc(n.message) +
        '<br><span class="small">' + fmtDate(n.created_at) + " · " +
        (n.shop_id ? "Dukaan: " + esc(shopName(n.shop_id)) : "📢 Sab dukaanon ko (bulk)") +
        " · " + (n.read_by || []).length + " ne padha</span></div>";
    }).join("") || '<p class="small">Abhi koi notification nahi bheji.</p>';
  }
  document.querySelectorAll('input[name="notifTo"]').forEach(function (r) {
    r.onchange = function () {
      $("shopChecks").hidden = document.querySelector('input[name="notifTo"]:checked').value !== "selected";
    };
  });
  $("checkAll").onclick = function () { document.querySelectorAll(".shopCheck").forEach(function (c) { c.checked = true; }); };
  $("checkNone").onclick = function () { document.querySelectorAll(".shopCheck").forEach(function (c) { c.checked = false; }); };
  $("sendNotif").onclick = function () {
    if (!SP.ok) return alert("SelfPrint login nahi hai — notification nahi jayegi.");
    var title = $("notifTitle").value.trim(), message = $("notifMsg").value.trim();
    if (!title || !message) return alert("Title aur message dono likho");
    var mode = document.querySelector('input[name="notifTo"]:checked').value;
    var send = function (shopId) {
      return api(SP, "/rest/v1/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify({ shop_id: shopId, title: title, message: message, read_by: [] })
      });
    };
    var job;
    if (mode === "bulk") {
      job = send(null).then(function () { alert("📢 Bulk notification sab dukaanon ko bhej di ✅"); });
    } else {
      var ids = Array.prototype.map.call(document.querySelectorAll(".shopCheck:checked"), function (c) { return c.value; });
      if (!ids.length) return alert("Pehle dukaan chuno (checkbox lagao)");
      job = ids.reduce(function (p, id) { return p.then(function () { return send(id); }); }, Promise.resolve())
        .then(function () { alert("✅ Notification " + ids.length + " dukaan ko bhej di"); });
    }
    job.then(function () {
      $("notifTitle").value = ""; $("notifMsg").value = "";
      return api(SP, "/rest/v1/notifications?select=*&order=created_at.desc&limit=200")
        .then(function (rows) { notifs = rows || []; renderNotifForm(); }).catch(function () {});
    }).catch(function (e) { alert("Notification nahi gayi: " + e.message); });
  };

  /* ---------- Password reset: registered contact hi sach hai ----------
     Request me diya email/mobile koi bhi likh sakta hai. Verify aur
     temporary password sirf shops table ke registered email/mobile par
     jayega — Email/WhatsApp button wahi use karte hain, request wala
     kabhi nahi. Registered contact na mile to button band + wajah. */
  var SELFPRINT_LOGIN_URL = "https://thetechnicalserver.github.io/selfprint/dashboard.html";
  function pendingResets() {
    return resets.filter(function (r) { return r.status === "pending"; });
  }
  function shopById(id) {
    return shops.filter(function (x) { return x.id === id; })[0] || null;
  }
  function registeredEmail(shop) {
    var e = String((shop && shop.email) || "").trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : "";
  }
  function registeredMobile(shop) {
    var d = String((shop && shop.mobile) || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? d : "";
  }
  function resetMessage(shop, pw) {
    return "Namaste " + (shop.owner_name || "XYZ") + " ji, aapki dukaan " + (shop.shop_name || "") +
      " ka SelfPrint password reset ho gaya hai.\n\nTemporary password: " + pw +
      "\nLogin link: " + SELFPRINT_LOGIN_URL +
      "\n\nIsi temporary password se login karo — login karte hi aapko apna naya password set karna hoga, tabhi dashboard khulega. Ye password kisi aur ko mat batao.\n— The Technical Server (SelfPrint)";
  }
  function selectResetRequest(req) {
    if (!req) return;
    resetReqId = req.id;
    var s = shops.filter(function (x) {
      return (x.email || "").toLowerCase() === String(req.email || "").toLowerCase();
    })[0];
    if (s) $("resetShop").value = s.id;
    renderResetContact(req);
    return !!s;
  }
  function renderResetContact(req) {
    var box = $("resetContactInfo"); if (!box) return;
    var shop = shopById($("resetShop").value);
    if (!shop) { box.innerHTML = ""; return; }
    var email = registeredEmail(shop), mobile = registeredMobile(shop);
    var h = '<div class="okbox">🏪 <b>Registered contact (shops table):</b> ' + esc(shop.shop_name) +
      " · Owner: " + esc(shop.owner_name || "XYZ") +
      "<br>📧 Email: " + (email ? "<b>" + esc(email) + "</b>" : "<b>registered email nahi mila</b>") +
      "<br>📱 Mobile: " + (mobile ? "<b>" + esc(mobile) + "</b>" : "<b>registered mobile nahi mila</b>") +
      "<br><span class=\"small\">Pehchan isi registered number/email par verify karo, aur temporary password bhi sirf yahi bhejo.</span></div>";
    if (req) {
      var reqEmail = String(req.email || "").trim().toLowerCase();
      var reqMobile = String(req.mobile || "").replace(/\D/g, "").slice(-10);
      if ((reqEmail && reqEmail !== email.toLowerCase()) || (reqMobile && mobile && reqMobile !== mobile)) {
        h += '<div class="warnbox">🚨 <b>Request wala contact registered contact se match nahi karta!</b> ' +
          "Request me email: " + esc(req.email || "-") + " · mobile: " + esc(req.mobile || "-") +
          " — is par password <b>kabhi mat bhejo</b>. Pehle registered number par call karke pehchan pakki karo, " +
          "match na ho to reset mat karo.</div>";
      }
    }
    box.innerHTML = h;
  }
  function renderResetNotifs() {
    var list = $("resetNotifList"); if (!list) return;
    var pending = pendingResets();
    [$("resetNotifCount"), $("notifResetPill")].forEach(function (pill) {
      if (pill) { pill.hidden = !pending.length; pill.textContent = pending.length; }
    });
    list.innerHTML = pending.map(function (r) {
      return '<div class="notif"><b>🔑 ' + esc(r.shop_name || "-") + "</b> — password reset request" +
        "<br>Owner: " + esc(r.owner_name || "XYZ") +
        "<br>📧 Request email: " + esc(r.email || "-") + " · 📱 Request mobile: " + esc(r.mobile || "-") +
        "<br>Wajah: " + esc(r.reason || "-") +
        '<br><span class="small">' + fmtDate(r.created_at) + " · ⏳ Baki hai</span>" +
        '<br><button class="btn small green" data-goto-reset="' + esc(r.id) + '" style="margin-top:8px">🔑 Password Reset tab par jao</button></div>';
    }).join("") || '<p class="small">Koi pending password reset request nahi hai. ✅</p>';
  }
  if ($("resetNotifList")) $("resetNotifList").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-goto-reset]"); if (!btn) return;
    var req = resets.filter(function (r) { return r.id === btn.getAttribute("data-goto-reset"); })[0];
    var nav = document.querySelector('#sideNav button[data-sec="resets"]');
    if (nav) nav.click();
    if (req && !selectResetRequest(req)) {
      alert("Is email ki dukaan shops list me nahi mili — pehchan pakki karke Password Reset tab me dukaan khud chuno. Request wale number par password kabhi mat bhejo.");
    }
    $("tempPw").focus();
  });

  function renderResets() {
    var open = pendingResets().length;
    $("resetPill").hidden = !open; $("resetPill").textContent = open;
    renderResetNotifs();
    $("resetRows").innerHTML = resets.map(function (r) {
      return "<tr><td>" + fmtDate(r.created_at) + "</td><td><b>" + esc(r.shop_name || "-") + "</b></td><td>" +
        esc(r.owner_name || "XYZ") + "</td><td>" + esc(r.email || "-") + "</td><td>" + esc(r.mobile || "-") +
        "</td><td>" + esc(r.reason || "-") + "</td><td>" +
        (r.status === "pending" ? '<span class="badge pay-pending">⏳ Baki</span>' : '<span class="badge pay-paid">✅ Ho gaya</span>') +
        "</td><td>" + (r.status === "pending"
          ? '<button class="btn small green" data-reset-req="' + esc(r.id) + '" data-reset-email="' + esc(r.email || "") + '">Reset karo</button>'
          : "") + "</td></tr>";
    }).join("") || '<tr><td colspan="8">Koi reset request nahi hai.</td></tr>';
    var prevShop = $("resetShop").value;
    $("resetShop").innerHTML = shops.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.shop_name) + " (" + esc(s.owner_name || "XYZ") +
        " · " + esc(s.mobile || "-") + ")</option>";
    }).join("");
    if (prevShop && shopById(prevShop)) $("resetShop").value = prevShop;
    renderResetContact();
  }
  $("resetShop").addEventListener("change", function () { renderResetContact(); });
  $("resetRows").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-reset-req]"); if (!btn) return;
    var req = resets.filter(function (r) { return r.id === btn.getAttribute("data-reset-req"); })[0];
    if (!selectResetRequest(req)) {
      alert("Is email ki dukaan shops list me nahi mili — pehchan pakki karke neeche dukaan khud chuno. Request wale number/email par password kabhi mat bhejo.");
    }
    $("tempPw").focus();
  });
  $("genPw").onclick = function () {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    var a = new Uint8Array(12); crypto.getRandomValues(a);
    $("tempPw").value = Array.prototype.map.call(a, function (x) { return chars[x % chars.length]; }).join("");
    $("tempPw").type = "text";
  };
  $("doReset").onclick = function () {
    if (!SP.ok) return alert("SelfPrint login nahi hai — password reset nahi hoga.");
    var shopId = $("resetShop").value, pw = $("tempPw").value;
    if (!shopId) return alert("Dukaan chuno");
    if (pw.length < 8) return alert("Temporary password kam se kam 8 akshar ka rakho");
    var shop = shopById(shopId) || {};
    if (!confirm(shopName(shopId) + " ka password reset kar dein? Purana password band ho jayega.\n\n" +
      "Pehchan registered contact par verify ki hai na?\nRegistered email: " + (registeredEmail(shop) || "nahi mila") +
      "\nRegistered mobile: " + (registeredMobile(shop) || "nahi mila") +
      "\nRequest wale number/email par password kabhi mat bhejo.")) return;
    fetch(SP.url + "/functions/v1/admin-reset-password", {
      method: "POST",
      headers: { "apikey": SP.key, "Authorization": "Bearer " + SP.token, "Content-Type": "application/json" },
      body: JSON.stringify({ shop_id: shopId, new_password: pw, request_id: resetReqId })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.error) throw new Error(d.error || ("Reset function nahi chala (" + r.status + ")"));
        return d;
      });
    }).then(function () {
      resetReqId = null;
      /* Bhejna sirf shops table ke registered contact par — request wala
         email/mobile yahan istemal hi nahi hota. */
      var shop = shopById(shopId) || {};
      var email = registeredEmail(shop), mobile = registeredMobile(shop);
      var msg = resetMessage(shop, pw);
      var mailBtn = email
        ? '<a class="btn green" href="mailto:' + esc(email) + "?subject=" +
          encodeURIComponent("SelfPrint password reset — " + (shop.shop_name || "aapki dukaan")) +
          "&body=" + encodeURIComponent(msg) + '">📧 Email bhejo (' + esc(email) + ")</a>"
        : '<button class="btn green" disabled title="Registered email nahi mila">📧 Email bhejo</button>' +
          ' <span class="small">Registered email shops table me nahi mila — email button band hai, request wale email par mat bhejo.</span>';
      var waBtn = mobile
        ? '<a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/91' + mobile +
          "?text=" + encodeURIComponent(msg) + '">💬 WhatsApp bhejo (' + esc(mobile) + ")</a>"
        : '<button class="btn" disabled title="Registered mobile nahi mila">💬 WhatsApp bhejo</button>' +
          ' <span class="small">Registered mobile shops table me nahi mila — WhatsApp button band hai, request wale number par mat bhejo.</span>';
      $("resetResult").innerHTML = '<div class="okbox" style="font-size:17px">✅ Password reset ho gaya — temporary password: <b>' +
        esc(pw) + '</b><br><span style="font-size:14px">Dukaan login karke apna naya password set karegi, tabhi dashboard khulega. ' +
        "Neeche wale button sirf <b>registered</b> email/mobile par bhejte hain.</span>" +
        '<p style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' + mailBtn + waBtn + "</p></div>";
      return api(SP, "/rest/v1/reset_requests?select=*&order=created_at.desc&limit=200")
        .then(function (rows) { resets = rows || []; renderResets(); renderOverview(); }).catch(function () {});
    }).catch(function (e) {
      $("resetResult").innerHTML = '<div class="warnbox">❌ Reset nahi hua: ' + esc(e.message) + "</div>";
    });
  };

  function renderSettings() {
    $("settingsBox").innerHTML =
      "<p><b>Ek hi admin:</b> yehi page sab kaam ke liye hai — blog comments, AI Photo Enhance, SelfPrint dukaan/order/payment/notification/password reset. Multiple admin page ya login nahi.</p>" +
      "<p><b>Blog admin:</b> " + (BLOG.ok ? "✅ login hai (" + esc(BLOG.email) + ")" : "❌ login nahi — " + esc(BLOG.err)) + "</p>" +
      "<p><b>SelfPrint admin:</b> " + (SP.ok ? (SP.isAdmin ? "✅ admin login hai (" + esc(SP.email) + ")" : "⚠️ login hai lekin admin nahi (" + esc(SP.email) + ") — admin email se login karo") : "❌ login nahi — " + esc(SP.err)) + "</p>" +
      "<p><b>Ek email/password dono jagah:</b> blog admin wala hi email/password SelfPrint par bhi rakho. SelfPrint par usi email/password se account rakho — admin email se login karte hi sab chalega, alag se kuch on nahi karwana.</p>" +
      "<p><b>Suraksha:</b> password kahin save nahi hota, refresh par logout, 15 minute inactive par logout, purana password kahin nahi dikhta, service key website me nahi hai. Admin page ka link public site par kahin nahi hai — page seedha apne bookmark se kholo.</p>";
  }

  function renderAll() {
    renderOverview(); renderComments(); renderShops(); renderOrders();
    renderPayments(); renderNotifForm(); renderResets(); renderSettings();
  }

  addEyeIcons();
})();
