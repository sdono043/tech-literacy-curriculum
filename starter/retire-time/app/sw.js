// retire-time starter kit · the service worker (Modules 9 and 10).
// Bump CACHE_VERSION whenever you change files, so phones drop the old copies.
const CACHE_VERSION = 'rt-starter-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE_VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Pages and code: network first (so you see changes), falling back to the cache offline.
// Icons: cache first (they rarely change). Supabase calls are never cached.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/icons/')) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copy)); return res;
    })));
    return;
  }
  event.respondWith(fetch(req).then((res) => {
    const copy = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copy)); return res;
  }).catch(() => caches.match(req)));
});

// Module 10: a push arrived from the price-alerts function. Show it.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const { title = 'Retire Time Alert', body = '', ticker = '', url = './' } = data;
  event.waitUntil(self.registration.showNotification(title, {
    body, tag: ticker || 'retire-time', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url }
  }));
});

// Tapping the notification focuses an open tab of the app, or opens a new one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || './', self.registration.scope).href;
  event.waitUntil((async () => {
    for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
      if (client.url.startsWith(self.registration.scope) && 'focus' in client) return client.focus();
    }
    return self.clients.openWindow(target);
  })());
});
