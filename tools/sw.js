// Student Tools PRO service worker — caches the tools page for offline reuse.
// AI model files are cached by transformers.js itself (Cache API) after first load.
const CACHE = "student-tools-v20261228c";
const ASSETS = [
  "./?v=20261228c",
  "./manifest.webmanifest",
  "./vendor/pdf.min.js","./vendor/pdf.worker.min.js","./vendor/pdf-lib.min.js",
  "./vendor/jszip.min.js","./vendor/jsQR.js","./vendor/qrcode.min.js","./vendor/gifshot.min.js",
  "../assets/logo.svg?v=20261222",
  "../assets/wordmark.svg?v=20261222"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Only cache our own origin; CDN/model requests go to network (transformers.js caches models itself).
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("version.json")) return; // hamesha fresh version check
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
