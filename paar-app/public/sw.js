// Paar-App – Service Worker: App-Dateien für den Start ohne Netz.
// Immer zuerst das Netz (dann ist jede Änderung sofort da), der Speicher nur als Rückfall.
// /api/* wird nie zwischengespeichert.
const CACHE = 'paar-app-1';
const DATEIEN = ['/', '/app.css', '/app.js', '/lib/qrcode.js', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const schluessel = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok && !r.redirected) {
          const kopie = r.clone();
          caches.open(CACHE).then((c) => c.put(schluessel, kopie));
        }
        return r;
      })
      .catch(() => caches.match(schluessel, { ignoreSearch: true }).then((r) => r || Response.error())),
  );
});
