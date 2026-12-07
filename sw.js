/* Offline-Modus: die App selbst wird zwischengespeichert, Daten von außen (Wetter) immer frisch geholt. */
const VERSION = 'alltags-studio-v0.28.0';
const BUNDLE = 'js/app.bundle.js?v=72f44643';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff2', 'fonts/inter.woff2', 'js/app.bundle.js', 'img/figur/pose-01.webp', 'img/figur/pose-02.webp', 'img/figur/pose-03.webp', 'img/figur/pose-04.webp', 'img/figur/pose-05.webp', 'img/figur/pose-06.webp', 'img/figur/pose-07.webp', 'img/figur/pose-08.webp', 'img/figur/pose-09.webp', 'img/figur/pose-10.webp', 'img/figur/pose-11.webp', 'img/figur/pose-12.webp', 'img/figur/pose-13.webp', 'img/figur/pose-14.webp', 'img/figur/pose-15.webp', 'img/figur/pose-16.webp', 'img/figur/pose-17.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => d === 'js/app.bundle.js' ? BUNDLE : d)))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
/* Schneller Start: eigene Dateien sofort aus dem Speicher, im Hintergrund frisch holen (beim nächsten Öffnen aktuell) */
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const treffer = await c.match(e.request, { ignoreSearch: url.search.includes('geteilt') });
    const netz = fetch(e.request).then(r => { if (r && r.ok && r.type === 'basic') c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (treffer) { e.waitUntil(netz); return treffer; }
    return (await netz) || (await c.match('index.html')) || Response.error();
  }));
});

/* Push: Erinnerungen bei geschlossener App. Ist die App gerade sichtbar, übernimmt Nox. */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { titel: 'Alltags-Studio', text: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(fenster => {
    const sichtbar = fenster.find(f => f.visibilityState === 'visible');
    if (sichtbar && d.tag !== 'test') { sichtbar.postMessage({ typ: 'push', ...d }); return; }
    return self.registration.showNotification(d.titel || 'Alltags-Studio', { body: d.text || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || undefined, data: { ziel: d.ziel || 'heute' } });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ziel = (e.notification.data && e.notification.data.ziel) || 'heute', url = new URL('./#/' + ziel, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(fenster => {
    const f = fenster[0];
    if (f) { f.focus(); f.postMessage({ typ: 'oeffnen', ziel }); return; }
    return self.clients.openWindow(url);
  }));
});
