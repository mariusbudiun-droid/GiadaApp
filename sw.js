/* Kin - Service Worker con auto-update silenzioso */
'use strict';
const CACHE_VERSION = 'kin-v090';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css-base.css',
  './css-themes.css',
  './favicon-32.png',
  './icon-180.png',
  './icon-192-maskable.png',
  './icon-192.png',
  './icon-512-maskable.png',
  './icon-512.png',
  './icon-maskable.svg',
  './icon.svg',
  './js-app.js',
  './js-backup.js',
  './js-config.js',
  './js-data.js',
  './js-milestones.js',
  './js-firsts.js',
  './js-growth-data.js',
  './js-growth.js',
  './js-health.js',
  './js-hardphases.js',
  './js-home.js',
  './js-notify.js',
  './js-pdfexport.js',
  './js-pediatrician.js',
  './js-phases.js',
  './js-photos.js',
  './js-settings.js',
  './js-sleep-ui.js',
  './js-sleep.js',
  './js-sync.js',
  './js-teeth.js',
  './js-tracking.js',
  './js-ui.js',
  './js-vaccines-data.js',
  './js-welcome.js'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE_VERSION).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});

/* ---------- Notifiche push (appuntamenti) ---------- */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Kin', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: './' }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow('./');
  }));
});
