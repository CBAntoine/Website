// Works on a job site with no signal: use the network when it answers within 3 seconds, the last copy when it doesn't.
const CACHE = 'pages';

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/rafters/', '/board-and-batten/', '/baluster-spacing/', '/style.css', '/archivo.woff2']))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const { request: r } = e;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || /\/(api|unlock|app)\/|\.mp4$/.test(r.url)) return;   // the app has its own worker
  const fresh = fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; });
  const saved = () => caches.match(r, { ignoreSearch: r.mode === 'navigate' });
  e.respondWith(Promise.race([fresh, new Promise((_, no) => setTimeout(no, 3000))]).catch(async () => (await saved()) || fresh));
});
