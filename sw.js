// 有網路時一律拿最新版；沒網路時用上次存下的學習單。音檔與影片不存，需要網路。
const CACHE = "luo-qing-app-1", PAGE = "./";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([PAGE, "manifest.webmanifest", "icon-192.png", "apple-touch-icon.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("luo-qing-app-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function page(e) {
  const c = await caches.open(CACHE), old = await c.match(PAGE);
  const net = fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then((r) => {
    if (r.ok) e.waitUntil(c.put(PAGE, r.clone()));
    return r;
  });
  if (!old) return net;
  net.catch(() => {});
  const late = new Promise((ok) => setTimeout(() => ok(old), 5000));
  try { const r = await Promise.race([net, late]); return r.ok ? r : old; } catch { return old; }
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const root = new URL("./", self.registration.scope).pathname;
  if (e.request.mode === "navigate" && (u.pathname === root || u.pathname === root + "index.html")) e.respondWith(page(e));
  else if (/\.(png|webmanifest)$/.test(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
