const CACHE = 'squedify-shell-' + '__BUILD_ID__';
const assets = /*BUILD_ASSETS*/[];
const url = value => new URL(value, self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets.map(url))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if ((key === 'squedify-v1' || key.startsWith('squedify-shell-')) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const asset = req.mode === 'navigate' ? url('index.html') : req.url;
    const hit = await cache.match(asset, { ignoreVary: true });
    return hit || fetch(req);
  })());
});
