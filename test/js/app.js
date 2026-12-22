/* Start, Navigation zwischen den Seiten, Tastenkürzel, Offline-Modus */
(function () {
  const S = AS.store;
  const app = document.getElementById('app');
  let aktiv = null;

  /* Manche Seiten kommen erst beim ersten Öffnen (AS.SPAETER, nur in der gebauten App). Bis dahin ein ruhiger Platzhalter. */
  const laedt = {};
  AS.seiteLaden = id => {
    if (AS.seiten[id] || !AS.SPAETER || !AS.SPAETER[id]) return Promise.resolve();
    return laedt[id] || (laedt[id] = new Promise((ok, fehler) => {
      const s = document.createElement('script'); s.src = AS.SPAETER[id]; s.async = true;
      s.onload = () => ok(); s.onerror = () => { delete laedt[id]; s.remove(); fehler(new Error('Seite konnte nicht geladen werden')); };
      document.head.appendChild(s);
    }));
  };
  const ladeSeite = id => ({ render(m) {
    m.innerHTML = `<div class="seite-laedt" aria-busy="true"><div class="sl-kopf"></div><div class="sl-raster"><div></div><div></div><div></div></div></div>`;
    AS.seiteLaden(id).then(() => { if (aktiv === id) { const main = document.getElementById('haupt'); seite(id).render(main); letzterStand = stand(); } })
      .catch(() => { if (aktiv === id) m.innerHTML = `<div class="glas leer-k" style="margin:40px auto;max-width:420px;padding:24px;text-align:center"><p>Diese Seite konnte gerade nicht geladen werden.</p><button class="btn" data-neu-laden>Neu laden</button></div>`; });
  } });
  // ohne Inline-Handler (die Sicherheitsregel CSP erlaubt keine onclick-Attribute)
  document.addEventListener('click', e => { if (e.target.closest('[data-neu-laden]')) location.reload(); });
  // v0.47: Beim Scrollen am Handy weicht Nox kurz zur Seite aus und kommt nach einer Pause zurück (verdeckt so keine Inhalte)
  { let t = 0; addEventListener('scroll', () => { if (innerWidth > 760) return; document.body.classList.add('scrollt'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('scrollt'), 900); }, { passive: true }); }
  function seite(id) { return AS.seiten[id] || (AS.SPAETER && AS.SPAETER[id] ? ladeSeite(id) : AS.platzhalter(id)); }
  // Wenn die App ruhig ist, die übrigen Seiten schon mal holen, damit sie beim Antippen sofort da sind
  setTimeout(() => { // das große Symbol-Paket (rund 70 KB) nur bei Bedarf, nicht im Voraus; im Datensparmodus gar nichts vorladen
    if (navigator.connection && navigator.connection.saveData) return;
    const holen = () => Object.keys(AS.SPAETER || {}).filter(id => id !== 'symbole').reduce((p, id) => p.then(() => AS.seiteLaden(id).catch(() => { })), Promise.resolve()); (window.requestIdleCallback || setTimeout)(holen, { timeout: 4000 }); }, 6000);

  /* Eingangs-Animationen (Karten gleiten rein, Balken füllen sich) nur beim Öffnen einer Seite.
     Zeichnet die Seite wegen neuer Daten neu (Sync, Aufgabe abgehakt, Wetter, Drehen), springen sie sofort ans Ende. */
  const EINTRITT = new Set(['rein', 'ta-rein', 'auf', 'auffaechern', 'aufspringen', 'wachsen', 'balken', 'fuellen', 'zfuellen', 'md-fuellen', 'donut', 'zeichnen', 'landen', 'hoch', 'bearb-ein']);
  AS.eintrittBeenden = el => { if (!el || !el.getAnimations) return; try { el.getAnimations({ subtree: true }).forEach(a => { if (EINTRITT.has(a.animationName)) { try { a.finish(); } catch (e) { } } }); } catch (e) { } };
  /* Neu zeichnen wegen Daten: nur, wenn sich für diese Seite wirklich etwas geändert hat.
     Kommt ein Signal ohne neue Daten (z. B. Sync ohne Änderung), bleibt die Seite unangetastet:
     keine zurückgesetzten Räder, Zähler oder Titel. */
  let letzterStand = '';
  const stand = () => { try { return aktiv + '|' + AS.geraet() + '|' + AS.zeit.heute() + '|' + (AS.dateien ? AS.dateien.anzahl() : 0) + '|' + JSON.stringify(S.d); } catch (e) { return String(Math.random()); } };
  AS.zeichenProtokoll = [];
  function stillNeu(grund) {
    const main = document.getElementById('haupt'), jetzt = stand();
    if (jetzt === letzterStand && main.firstElementChild) { AS.zeichenProtokoll.push([new Date().toLocaleTimeString('de-DE'), grund || '?', 'übersprungen']); AS.zeichenProtokoll.splice(0, AS.zeichenProtokoll.length - 30); return; }
    letzterStand = jetzt;
    AS.zeichenProtokoll.push([new Date().toLocaleTimeString('de-DE'), grund || '?', 'neu']); AS.zeichenProtokoll.splice(0, AS.zeichenProtokoll.length - 30);
    seite(aktiv).render(main); AS.eintrittBeenden(main);
  }
  AS.stillNeu = stillNeu;

  function rahmen() {
    // Was auf der offenen Seite neu dazukommt, siehst du ja gerade: gleich als gesehen merken
    if (AS.alsGesehen && !document.hidden && aktiv) AS.alsGesehen(aktiv);
    const leiste = document.getElementById('leiste');
    leiste.innerHTML = AS.seitenleiste(aktiv) + AS.tableiste(aktiv);
  }

  function zeigen(id, mitTon) {
    if (id === 'website') id = 'projekte'; // Seite bis v0.47, Inhalte liegen jetzt als Projekt „Meine Website“
    if (!AS.alleSeiten().some(s => s[0] === id)) id = 'heute';
    const wechsel = id !== aktiv;
    aktiv = id;
    rahmen();
    if (AS.hintergrund) AS.hintergrund(id);
    const main = document.getElementById('haupt');
    if (wechsel) main.onclick = main.oninput = main.onkeydown = main.onchange = main.ondblclick = main.ontouchstart = main.ontouchend = main.onpointerdown = main.onpointermove = main.onpointerup = main.onpointercancel = main.onpointerover = main.ondragover = main.ondragleave = main.ondrop = null;
    const zeichnen = () => { seite(id).render(main); letzterStand = stand(); };
    const vt = wechsel && AS.seitenUebergang ? AS.seitenUebergang(main, zeichnen) : false;
    const tiefe = !vt && wechsel && AS.seitenWechsel ? AS.seitenWechsel(main) : null;
    if (!vt) { zeichnen(); if (!wechsel) AS.eintrittBeenden(main); }
    // Zähler: Seite angesehen
    if (AS.alsGesehen) setTimeout(() => { if (aktiv === id && !document.hidden) AS.alsGesehen(id); }, 1200);
    if (wechsel) {
      if (vt) { } else if (tiefe) tiefe(); else main.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: S.d.einstellungen.wenigBewegung ? 1 : 350, easing: 'cubic-bezier(.22,1,.36,1)' });
      window.scrollTo(0, 0);
      if (mitTon) AS.ton('klick');
      const s = AS.alleSeiten().find(x => x[0] === id);
      document.title = (s ? s[1] + ' · ' : '') + 'Alltags-Studio';
    }
  }

  function route(mitTon) { zeigen((location.hash.replace('#/', '') || 'heute'), mitTon); }

  /* Klicks im Rahmen */
  document.addEventListener('click', e => {
    const geh = e.target.closest('[data-geh]');
    if (geh) { const ziel = '#/' + geh.dataset.geh; const blatt = AS.$('.mehr-blatt'); if (blatt) blatt.remove(); if (location.hash !== ziel) location.hash = ziel; else route(); return; }
    const b = e.target.closest('[data-aktion]'); if (!b || b.closest('#haupt')) return;
    const a = b.dataset.aktion;
    if (a === 'sb-zu') { S.aendern(d => d.einstellungen.sbEingeklappt = !d.einstellungen.sbEingeklappt, 'still'); document.body.classList.toggle('sb-eingeklappt', S.d.einstellungen.sbEingeklappt); AS.ton('klick'); }
    else if (a === 'eintragen') { e.stopPropagation(); AS.ton && AS.ton('auf'); AS.eingabeAuf && AS.eingabeAuf(); }
    else if (a === 'mehr') { e.stopPropagation(); AS.mehrBlatt(); }
    else if (a === 'suche') { AS.eingabeAuf && AS.eingabeAuf(); }
    else if (a === 'neue-seite') { AS.ton('hinweis'); AS.hinweis('Eigene Seiten baust du bald mit dem Baukasten.'); }
  });

  document.addEventListener('keydown', e => {
  });

  /* Neu zeichnen, wenn sich Daten ändern */
  S.an('alles', () => {});
  ['termine', 'aufgaben', 'erinnerungen', 'widgets', 'geburtstage', 'wetter', 'profil', 'alles'].forEach(b => S.an(b, () => {
    if (b !== 'alles') { rahmen(); const p = seite(aktiv); if ((p.neu || []).includes(b)) stillNeu(b); }
  }));
  S.an('alles', () => { /* nach Import oder Zurücksetzen */ });
  const altMelden = S.melden;
  S.melden = function (b) { altMelden(b); if (/-still$/.test(b) && b !== 'widgets-still') rahmen(); if (b === 'alles') { if (AS.aussehenAnwenden) AS.aussehenAnwenden(); rahmen(); stillNeu('alles'); } };

  /* Gerätewechsel (z. B. Tablet drehen): eigene Anordnung laden */
  let geraet = AS.geraet();
  addEventListener('resize', () => { const g = AS.geraet(); if (g !== geraet) { geraet = g; if (aktiv === 'heute') { letzterStand = ''; stillNeu('geraet'); } } });

  /* Uhr: Heute alle 60 Sekunden aktualisieren, um Mitternacht neu laden */
  let tag = AS.zeit.heute();
  setInterval(() => {
    if (AS.zeit.heute() !== tag) { tag = AS.zeit.heute(); S.archiv_aufraeumen(); route(); }
    else if (aktiv === 'heute' && !document.querySelector('.bearbeiten') && !document.activeElement.matches('input,textarea')) rahmen();
  }, 60000);

  /* Start */
  document.body.classList.toggle('sb-eingeklappt', S.d.einstellungen.sbEingeklappt);
  document.body.classList.toggle('wenig-bewegung', S.d.einstellungen.wenigBewegung);
  if (AS.aussehenAnwenden) AS.aussehenAnwenden();
  if (AS.mitteilungenPlanen) { AS.mitteilungenPlanen(); ['alles', 'termine', 'aufgaben', 'erinnerungen'].forEach(b => S.an(b, AS.mitteilungenBald)); }
  S.archiv_aufraeumen();
  addEventListener('hashchange', () => route(true));
  route();

  /* v0.48: Einträge der alten Seite „Website“ einmalig in Projekte umziehen. Mit Konto erst nach dem Abgleich, damit ein anderes Gerät,
     das schon umgezogen ist, nicht überschrieben wird. */
  if (S.websiteUmziehen && !S.d.websiteV48) {
    const los = () => setTimeout(() => S.websiteUmziehen(), 0);
    if (AS.sync) AS.sync.an(x => { if (x.status === 'ok' || x.status === 'abgemeldet') los(); });
    if (!AS.sync || !AS.sync.status.cfg.url) setTimeout(los, 3000);
  }

  /* Offline-Modus (nur wenn als Website ausgeliefert) */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.AS_EINZELDATEI) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
