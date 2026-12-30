// 離線支援：有網路抓最新網頁，沒網路（或 4 秒沒回應）用上次存的那份。只存網頁本身，不存照片
const CACHE = 'usa-trip-page';

async function fromNetwork() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch('./', { cache: 'no-cache', signal: controller.signal });
    if (!res.ok) throw new Error(res.status);
    const cache = await caches.open(CACHE);
    await cache.put('./', res.clone());
    return res;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add('./')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  const isPage = event.request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html');
  if (!isPage) return;
  event.respondWith(fromNetwork().catch(async err => {
    const saved = await caches.match('./');
    if (saved) return saved;
    throw err;
  }));
});
