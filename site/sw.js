// Lưu sẵn để mở được khi mất mạng. Đổi VER mỗi lần phát hành.
const VER = 'tt-3';
const FILES = ['./', 'index.html', 'styles.css?v=3', 'fonts.css?v=3', 'exercises.js?v=3', 'engine.js?v=3', 'app.js?v=3', 'views.js?v=3', 'native.js?v=3', 'icon.svg', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Mạng trước, mất mạng thì lấy bản lưu
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VER).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
});
