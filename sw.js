/* Agency Manager - service worker. Makes the app installable and the screen load instantly.
   It never touches Google Apps Script requests (login, data) - those always go straight to the network. */
const VERSION = "am-v1";
const SHELL = ["/", "/index.html", "/config.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;       // backend + CDN: not ours
  const store = (res) => { if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; };
  if (req.mode === "navigate" || url.pathname === "/index.html" || url.pathname === "/config.js") {
    e.respondWith(fetch(req).then(store).catch(() => caches.match(req).then((r) => r || caches.match("/index.html"))));   // always newest, cached copy only when offline
    return;
  }
  e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then(store).catch(() => hit); return hit || net; }));
});
