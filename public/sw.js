const CACHE = 'vendredapp-v3';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/icon.svg'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./')))
  );
});

// notifications « nouvelle soirée »
self.addEventListener('push', (e) => {
  const { title, body, url } = e.data ? e.data.json() : { title: 'VendredApp', body: '', url: './' };
  e.waitUntil(self.registration.showNotification(title, { body, icon: './icons/icon-192.png', data: url }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) =>
    open[0] ? open[0].focus().then((w) => w.navigate(url)) : self.clients.openWindow(url)));
});
