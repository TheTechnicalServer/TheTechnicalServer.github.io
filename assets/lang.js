/* The Technical Server — ek hi Language selector (upar), poori site ki bhasha badle.
   Default: English (ARIPH 30 Dec). Hindi select karne par UI labels Devanagari Hindi.
   Job titles/data jaise hain waise rehte hain. Pasand localStorage me save hoti hai. */
(function () {
  var PAIRS = [
    ["✅ Verified Sarkari Jaankari", "✅ Verified Government Job Information", "✅ सत्यापित सरकारी जानकारी"],
    ["Last Update:", "Last Update:", "आख़िरी अपडेट:"],
    ["Apply hamesha official website se karein", "Always apply from the official website", "आवेदन हमेशा आधिकारिक वेबसाइट से करें"],
    ["Sarkari Naukri • Admit Card • Result • Answer Key", "Government Jobs • Admit Card • Result • Answer Key", "सरकारी नौकरी • एडमिट कार्ड • रिजल्ट • आंसर की"],
    ["🏠 Home", "🏠 Home", "🏠 होम"],
    ["Latest Jobs", "Latest Jobs", "नवीनतम नौकरियाँ"],
    ["Admit Card", "Admit Card", "एडमिट कार्ड"],
    ["Results", "Results", "रिजल्ट"],
    ["Answer Key", "Answer Key", "आंसर की"],
    ["Admission", "Admission", "एडमिशन"],
    ["🛠️ Student Tools", "🛠️ Student Tools", "🛠️ विद्यार्थी टूल"],
    ["Tech Blog", "Tech Blog", "टेक ब्लॉग"],
    ["🗄️ Archive", "🗄️ Archive", "🗄️ पुराना रिकॉर्ड"],
    ["▶️ YouTube Subscribe Karo", "▶️ Subscribe on YouTube", "▶️ YouTube सब्सक्राइब करो"],
    ["📸 Instagram Follow Karo", "📸 Follow on Instagram", "📸 Instagram फॉलो करो"],
    ["Search", "Search", "खोजो"],
    ["🔥 Taza Update", "🔥 Latest Updates", "🔥 ताज़ा अपडेट"],
    ["💼 Latest Jobs", "💼 Latest Jobs", "💼 नवीनतम नौकरियाँ"],
    ["🎫 Admit Card", "🎫 Admit Card", "🎫 एडमिट कार्ड"],
    ["🏆 Results", "🏆 Results", "🏆 रिजल्ट"],
    ["📝 Answer Key", "📝 Answer Key", "📝 आंसर की"],
    ["⏰ Last Date Jald Khatam Hone Wali Jobs", "⏰ Jobs Closing Soon", "⏰ अंतिम तिथि जल्द ख़त्म होने वाली नौकरियाँ"],
    ["Saari", "All", "सारी"],
    ["Jobs Dekho →", "Jobs →", "नौकरियाँ देखो →"],
    ["Saare", "All", "सारे"],
    ["Last Date:", "Last Date:", "अंतिम तिथि:"],
    ["Exam:", "Exam:", "परीक्षा:"],
    ["Posts", "Posts", "पद"],
    ["🎓 Admission", "🎓 Admission", "🎓 एडमिशन"],
    ["📰 Tech Blog", "📰 Tech Blog", "📰 टेक ब्लॉग"],
    ["Sarkari Jaankari", "Government Job Info", "सरकारी जानकारी"],
    ["💼 Latest Jobs", "💼 Latest Jobs", "💼 नवीनतम नौकरियाँ"],
    ["🎓 Admission", "🎓 Admission", "🎓 एडमिशन"],
    ["🗄️ Archive (Expire)", "🗄️ Archive (Expired)", "🗄️ पुराना रिकॉर्ड (समाप्त)"],
    ["विद्यार्थी के लिए टूल", "For Students", "विद्यार्थी के लिए टूल"],
    ["Student Ke Liye", "For Students", "विद्यार्थी के लिए टूल"],
    ["वेबसाइट के बारे में", "About the Website", "वेबसाइट के बारे में"],
    ["Website Ke Baare Me", "About the Website", "वेबसाइट के बारे में"],
    ["अस्वीकरण", "Disclaimer", "अस्वीकरण"],
    ["Disclaimer", "Disclaimer", "अस्वीकरण"],
    ["Sarkari Rojgar", "Government Jobs", "सरकारी रोज़गार"],
    ["💬 Comment Karo — Sawal / Sujhav", "💬 Leave a Comment — Questions / Suggestions", "💬 टिप्पणी करो — सवाल / सुझाव"],
    ["⏳ Jaankari load ho rahi hai…", "⏳ Loading information…", "⏳ जानकारी लोड हो रही है…"],
    ["Archive Dekho — Expire Ho Chuki Jaankari", "View Archive — Expired Information", "पुराना रिकॉर्ड देखो — समाप्त हो चुकी जानकारी"],
    ["Archive — Expire Ho Chuki Jaankari", "Archive — Expired Information", "पुराना रिकॉर्ड — समाप्त हो चुकी जानकारी"],
    ["Expire Jobs", "Expired Jobs", "समाप्त नौकरियाँ"],
    ["Exam Ho Chuke Admit Card", "Admit Cards (Exam Over)", "परीक्षा हो चुके एडमिट कार्ड"],
    ["Objection Band Answer Key", "Answer Keys (Objection Closed)", "आपत्ति बंद आंसर की"],
    ["Sab", "All", "सब"],
    ["Kuch nahi mila. Dusra naam search karke dekho.", "Nothing found. Try searching another name.", "कुछ नहीं मिला। दूसरा नाम खोजकर देखो।"],
    ["Abhi koi answer key nahi hai.", "No answer key yet.", "अभी कोई आंसर की नहीं है।"],
    ["← Saari Jobs", "← All Jobs", "← सारी नौकरियाँ"],
    ["← Wapas", "← Back", "← वापस"],
    ["Isi Category Ki Aur Jobs", "More Jobs in This Category", "इसी श्रेणी की और नौकरियाँ"],
    ["Jaari Ho Gaya", "Released", "जारी हो गया"],
    ["Abhi Jaari Nahi Hua", "Not Released Yet", "अभी जारी नहीं हुआ"],
    ["Last Date Khatam", "Last Date Over", "अंतिम तिथि समाप्त"],
    ["Exam Khatam", "Exam Over", "परीक्षा समाप्त"],
    ["Din Bache", "Days Left", "दिन बचे"],
    ["Din Bacha", "Day Left", "दिन बचा"],
    ["Aaj Last Date!", "Last Date Today!", "आज अंतिम तिथि!"],
    ["Aaj Exam!", "Exam Today!", "आज परीक्षा!"]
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
        : "नौकरी खोजो — SSC, Railway, Police, Bank, UP...";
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
