// Newest files when online, the last saved copy when offline.
const CACHE = 'magpie-v7', FILES = ['./', 'style.css?v=7', 'words.js?v=7', 'scene.js?v=7', 'app.js?v=7', 'news.json', 'weather/forecast.json', 'manifest.webmanifest', 'icon-180.png',
  'fonts/gabarito-latin-700-normal.woff2', 'fonts/gabarito-latin-800-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('magpie-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.url.includes('/audio/')) return; // recordings are large, so they play online only
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
