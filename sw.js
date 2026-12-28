// 離線開啟：網頁一律先抓最新版，抓不到（或太慢）才用手機裡的備份。紀錄本身由 Firebase 負責，這裡不碰。
const C = 'babylog-shell-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('babylog-shell-') && k !== C).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
async function page(e) {
  const c = await caches.open(C);
  const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put('./', r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match('./');
  if (!old) return net;
  const slow = new Promise(r => setTimeout(() => r(old), 4000));
  return Promise.race([net.catch(() => old), slow]);
}
async function fixed(req) {          // 版本固定的檔案：有備份就直接用
  const c = await caches.open(C), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.mode === 'navigate') {
    if (u.origin === scope.origin && (u.pathname === scope.pathname || u.pathname === scope.pathname + 'index.html')) e.respondWith(page(e));
  } else if ((u.origin === 'https://www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.origin === 'https://fonts.gstatic.com' || u.origin === 'https://fonts.googleapis.com'
    || (u.origin === scope.origin && /\/((icon-192|apple-touch-icon)\.png|jsqr-1\.4\.0\.js)$/.test(u.pathname))) {
    e.respondWith(fixed(e.request));
  }
});
