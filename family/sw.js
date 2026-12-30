// Newest files when online, the last saved copy when offline. Family data is not kept here: store.js keeps it.
// The Bible's files never change under the same address, so they are kept through new versions and opened from the device first.
const CACHE = 'family-v17', FILES = ['./', 'style.css?v=17', 'app.js?v=17', 'store.js?v=17', 'cdc.js?v=17', 'week/index.html?v=17', 'week/week.css?v=17', 'week/week.js?v=17', 'icon-180.png', 'posters/grace-before-meals.png',
  'fonts/gabarito-latin-800-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('family-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (/\/bible\/\w+\.json/.test(e.request.url)) { e.respondWith(caches.open('bible-1').then(c => c.match(e.request).then(old => old || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
