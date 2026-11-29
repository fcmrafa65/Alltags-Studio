/* Offline-Modus: die App selbst wird zwischengespeichert, Daten von außen (Wetter) immer frisch geholt. */
const VERSION = 'alltags-studio-v0.17.0';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff2', 'fonts/inter.woff2',
  'js/icons.js', 'js/store.js', 'js/lib/supabase.js', 'js/sync.js', 'js/sound.js', 'js/ui.js', 'js/kategorien.js', 'js/aussehen.js', 'js/figur.js', 'js/nox.js', 'js/effekte.js', 'img/figur/pose-09.webp', 'img/figur/pose-10.webp', 'img/figur/pose-11.webp', 'img/figur/pose-12.webp', 'img/figur/pose-13.webp', 'img/figur/pose-14.webp', 'img/figur/pose-15.webp', 'img/figur/pose-16.webp', 'img/figur/pose-17.webp', 'img/figur/pose-01.webp', 'img/figur/pose-02.webp', 'img/figur/pose-03.webp', 'img/figur/pose-04.webp', 'img/figur/pose-05.webp', 'img/figur/pose-06.webp', 'img/figur/pose-07.webp', 'img/figur/pose-08.webp', 'js/app.js', 'js/pages/platzhalter.js', 'js/pages/heute.js', 'js/pages/kalender.js', 'js/pages/aufgaben.js', 'js/pages/journal.js', 'js/pages/ausbildung.js', 'js/pages/sport.js', 'js/pages/essen.js', 'js/pages/ideen.js', 'js/pages/projekte.js', 'js/pages/geburtstage.js', 'js/pages/archiv.js', 'js/pages/studio.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const kopie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, kopie)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
