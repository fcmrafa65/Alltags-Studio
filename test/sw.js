/* Offline-Modus: die App selbst wird zwischengespeichert, Daten von außen (Wetter) immer frisch geholt. */
const VERSION = 'alltags-studio-test-v0.46.0';
const SPAETER = ['js/seiten/studio.js?v=80b23eb5', 'js/seiten/journal.js?v=12d50dd2', 'js/seiten/ideen.js?v=c5f2f3de', 'js/seiten/archiv.js?v=c3c4fa21', 'js/seiten/kreativ.js?v=355ac927', 'js/seiten/urlaub.js?v=7377cd0a', 'js/seiten/website.js?v=c0c1526e', 'js/seiten/symbole.js?v=d9969440'];
const BUNDLE = 'js/app.bundle.js?v=c4838848';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/bausteine.css', 'css/stil-planer.css', 'css/stil-himmel.css', 'css/hell-auto.css', 'css/hell.css', 'fonts/archivo.woff2', 'fonts/inter.woff2', 'fonts/anton.woff2', 'fonts/jetbrains-mono.woff2', 'js/app.bundle.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => d === 'js/app.bundle.js' ? BUNDLE : d).concat(SPAETER)))); self.skipWaiting(); });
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
    // Dringende Erinnerungen bleiben stehen, bis man sie wegtippt, und melden sich bei Wiederholung erneut
    return self.registration.showNotification(d.titel || 'Alltags-Studio', { body: d.text || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.dringend ? undefined : (d.tag || undefined), requireInteraction: !!d.dringend, renotify: false, vibrate: d.dringend ? [200, 100, 200, 100, 400] : undefined, data: { ziel: d.ziel || 'heute', eid: d.eid || null },
      // v0.38: Erinnerungen mit „Später“ und „Erledigt“ direkt in der Mitteilung (wo das Gerät Knöpfe erlaubt)
      actions: d.eid ? [{ action: 'spaeter', title: 'In 10 Min' }, { action: 'erledigt', title: 'Erledigt' }] : undefined });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const daten = e.notification.data || {}, ziel = daten.ziel || 'heute', eid = daten.eid || null, aktion = e.action || (eid ? 'frage' : '');
  const url = new URL((eid ? '?er=' + encodeURIComponent(eid) + '&a=' + aktion : '') + '#/' + ziel, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(fenster => {
    const f = fenster[0];
    if (f) { f.focus(); f.postMessage({ typ: 'oeffnen', ziel, eid, aktion }); return; }
    return self.clients.openWindow(url);
  }));
});
