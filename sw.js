/* Dhanshi Labels — offline cache; page is network-first so updates show when online */
const CACHE = 'dhanshi-labels-v3';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const req = e.request;
  const isDoc = req.mode === 'navigate' || req.destination === 'document';
  if (isDoc) {
    // network-first for the page itself: always load the latest when online, fall back to cache offline
    e.respondWith(
      fetch(req).then(res => {
        try { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{}); } catch(_){}
        return res;
      }).catch(() => caches.match(req, {ignoreSearch:true}).then(h => h || caches.match('index.html')))
    );
    return;
  }
  // cache-first for assets (PDF libraries, icons, manifest)
  e.respondWith(
    caches.match(req, {ignoreSearch:true}).then(hit =>
      hit || fetch(req).then(res => {
        try { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{}); } catch(_){}
        return res;
      }).catch(() => caches.match('index.html'))
    )
  );
});
