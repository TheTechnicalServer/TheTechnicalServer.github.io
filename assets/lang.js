/* The Technical Server — ek hi Language selector (upar), poori site ki bhasha badle.
   Default: English (ARIPH 30 Dec). Hindi select karne par UI labels Devanagari Hindi.
   Job titles/data jaise hain waise rehte hain. Pasand localStorage me save hoti hai. */
(function () {
  var PAIRS = [
    ["✅ Verified Government Job Information", "✅ Verified Government Job Information", "✅ सत्यापित सरकारी जानकारी"],
    ["Last Update:", "Last Update:", "आख़िरी अपडेट:"],
    ["Always apply from the official website", "Always apply from the official website", "आवेदन हमेशा आधिकारिक वेबसाइट से करें"],
    ["Government Jobs • Admit Card • Result • Answer Key", "Government Jobs • Admit Card • Result • Answer Key", "सरकारी नौकरी • एडमिट कार्ड • रिजल्ट • आंसर की"],
    ["🏠 Home", "🏠 Home", "🏠 होम"],
    ["Latest Jobs", "Latest Jobs", "नवीनतम नौकरियाँ"],
    ["Admit Card", "Admit Card", "एडमिट कार्ड"],
    ["Results", "Results", "रिजल्ट"],
    ["Answer Key", "Answer Key", "आंसर की"],
    ["Admission", "Admission", "एडमिशन"],
    ["🛠️ Student Tools", "🛠️ Student Tools", "🛠️ विद्यार्थी टूल"],
    ["Tech Blog", "Tech Blog", "टेक ब्लॉग"],
    ["🗄️ Archive", "🗄️ Archive", "🗄️ पुराना रिकॉर्ड"],
    ["▶️ Subscribe on YouTube", "▶️ Subscribe on YouTube", "▶️ YouTube सब्सक्राइब करें"],
    ["📸 Follow on Instagram", "📸 Follow on Instagram", "📸 Instagram फॉलो करें"],
    ["Search", "Search", "खोजें"],
    ["🔥 Trending — Sabse Zyada Dekhi Jaane Wali", "🔥 Trending — Sabse Zyada Dekhi Jaane Wali", "🔥 ट्रेंडिंग — सबसे ज़्यादा देखी जाने वाली"],
    ["Nazdeek last date, bade posts aur taza result / admit card sabse upar", "Nazdeek last date, bade posts aur taza result / admit card sabse upar", "नज़दीक अंतिम तिथि, बड़े पद और ताज़ा रिजल्ट / एडमिट कार्ड सबसे ऊपर"],
    ["Latest Job", "Latest Job", "नवीनतम नौकरी"],
    ["Result", "Result", "रिजल्ट"],
    ["Posts", "Posts", "पद"],
    ["🔥 Latest Updates", "🔥 Latest Updates", "🔥 ताज़ा अपडेट"],
    ["💼 Latest Jobs", "💼 Latest Jobs", "💼 नवीनतम नौकरियाँ"],
    ["🎫 Admit Card", "🎫 Admit Card", "🎫 एडमिट कार्ड"],
    ["🏆 Results", "🏆 Results", "🏆 रिजल्ट"],
    ["📝 Answer Key", "📝 Answer Key", "📝 आंसर की"],
    ["⏰ Closing Soon", "⏰ Closing Soon", "⏰ अंतिम तिथि निकट है"],
    ["View All", "View All", "सभी देखें"],
    ["Last Date:", "Last Date:", "अंतिम तिथि:"],
    ["Exam:", "Exam:", "परीक्षा:"],
    ["🎓 Admission", "🎓 Admission", "🎓 एडमिशन"],
    ["📰 Tech Blog", "📰 Tech Blog", "📰 टेक ब्लॉग"],
    ["सरकारी जानकारी", "Government Jobs", "सरकारी जानकारी"],
    ["💼 नवीनतम नौकरियाँ", "💼 Latest Jobs", "💼 नवीनतम नौकरियाँ"],
    ["🎫 एडमिट कार्ड", "🎫 Admit Card", "🎫 एडमिट कार्ड"],
    ["🏆 रिजल्ट", "🏆 Results", "🏆 रिजल्ट"],
    ["📝 आंसर की", "📝 Answer Key", "📝 आंसर की"],
    ["🎓 एडमिशन", "🎓 Admission", "🎓 एडमिशन"],
    ["🗄️ पुराना रिकॉर्ड", "🗄️ Archive", "🗄️ पुराना रिकॉर्ड"],
    ["विद्यार्थी टूल", "Student Tools", "विद्यार्थी टूल"],
    ["वेबसाइट", "Website", "वेबसाइट"],
    ["अस्वीकरण", "Disclaimer", "अस्वीकरण"],
    ["गोपनीयता नीति", "Privacy Policy", "गोपनीयता नीति"],
    ["नियम व शर्तें", "Terms & Conditions", "नियम व शर्तें"],
    ["कुकी नीति", "Cookie Policy", "कुकी नीति"],
    ["संपर्क करें", "Contact Us", "संपर्क करें"],
    ["सरकारी रोज़गार", "Government Jobs", "सरकारी रोज़गार"],
    ["💬 Comments", "💬 Comments", "💬 टिप्पणियाँ"],
    ["⏳ Loading…", "⏳ Loading…", "⏳ लोड हो रहा है…"],
    ["🗄️ Archive — Expired Information", "🗄️ Archive — Expired Information", "🗄️ पुराना रिकॉर्ड — समाप्त जानकारी"],
    ["Expired Jobs", "Expired Jobs", "समाप्त नौकरियाँ"],
    ["Admit Cards — Exam Over", "Admit Cards — Exam Over", "एडमिट कार्ड — परीक्षा समाप्त"],
    ["Answer Keys — Objection Closed", "Answer Keys — Objection Closed", "आंसर की — आपत्ति बंद"],
    ["All", "All", "सभी"],
    ["Nothing found. Try another search.", "Nothing found. Try another search.", "कुछ नहीं मिला। दूसरा नाम खोजें।"],
    ["No answer key yet.", "No answer key yet.", "अभी कोई आंसर की नहीं है।"],
    ["← All Jobs", "← All Jobs", "← सभी नौकरियाँ"],
    ["← Back", "← Back", "← वापस"],
    ["More Jobs in This Category", "More Jobs in This Category", "इसी श्रेणी की अन्य नौकरियाँ"],
    ["Released", "Released", "जारी हो गया"],
    ["Not Released Yet", "Not Released Yet", "अभी जारी नहीं हुआ"],
    ["Last Date Over", "Last Date Over", "अंतिम तिथि समाप्त"],
    ["Exam Over", "Exam Over", "परीक्षा समाप्त"],
    ["Days Left", "Days Left", "दिन शेष"],
    ["Day Left", "Day Left", "दिन शेष"],
    ["Last Date Today!", "Last Date Today!", "आज अंतिम तिथि!"],
    ["Exam Today!", "Exam Today!", "आज परीक्षा!"]
  ];
  var lang = "en";
  try { lang = localStorage.getItem("tts-lang") || "en"; } catch (e) {}
  if (lang !== "hi") lang = "en";
  document.documentElement.lang = lang;

  function translateText(t) {
    var out = t;
    /* Student Tools PRO aur About Us hamesha English me hi rahenge */
    out = out.split("Student Tools PRO").join("\u0001PRO\u0001").split("About Us").join("\u0001ABOUT\u0001");
    for (var i = 0; i < PAIRS.length; i++) {
      var src = PAIRS[i][0], dst = lang === "en" ? PAIRS[i][1] : PAIRS[i][2];
      if (src === dst) continue;
      if (src.length < 22 && !/[^\x00-\x7F]/.test(src) && src.indexOf(":") === -1) {
        if (out.trim() === src) out = out.replace(src, dst);
      } else if (out.indexOf(src) !== -1) out = out.split(src).join(dst);
    }
    return out.split("\u0001PRO\u0001").join("Student Tools PRO").split("\u0001ABOUT\u0001").join("About Us");
  }
  var busy = false;
  function apply(root) {
    if (busy) return; busy = true;
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        return (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var v = translateText(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
    });
    document.querySelectorAll('input[type="search"][placeholder]:not(#adminSearch)').forEach(function (el) {
      el.placeholder = lang === "en"
        ? "Search jobs — SSC, Railway, Police, Bank, UP..."
        : "नौकरी खोजें — SSC, Railway, Police, Bank, UP...";
    });
    busy = false;
  }
  function init() {
    var sel = document.getElementById("langSelTop");
    if (sel) {
      sel.value = lang;
      sel.addEventListener("change", function () {
        try { localStorage.setItem("tts-lang", sel.value); } catch (e) {}
        location.reload();
      });
    }
    apply(document.body);
    var obs = new MutationObserver(function () { apply(document.body); });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
