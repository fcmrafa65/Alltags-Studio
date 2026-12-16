/* Sync-Anzeige: zeigt, ob alles gespeichert ist. PC: unter dem Namen in der Seitenleiste. Handy: kleine Pille oben rechts. */
(function () {
  if (!AS.sync) return;
  const sy = () => AS.sync.status;
  function zustand() {
    const s = sy();
    if (!AS.sync.verbunden()) return null;
    if (s.status === 'offline') { const n = s.wartend || 0; return ['offline', 'cloud-slash', n ? `Offline, ${n} ${n === 1 ? 'wartet' : 'warten'}` : 'Offline', 'Ohne Internet. Deine Einträge werden gespeichert, sobald du wieder online bist.']; }
    if (s.status === 'fehler') return ['fehler', 'cloud-slash', 'Sync-Fehler', s.fehler || 'Tippen für Details'];
    if (s.status === 'laeuft' || s.status === 'wartet' || s.ungespeichert) return ['laeuft', 'cloud-arrow-up', 'Speichert …', 'Deine Änderung wird gerade synchronisiert.'];
    const z = s.zuletzt ? String(s.zuletzt.getHours()).padStart(2, '0') + ':' + String(s.zuletzt.getMinutes()).padStart(2, '0') : '';
    return ['ok', 'cloud-check', 'Gespeichert', 'Auf allen Geräten aktuell' + (z ? ', zuletzt ' + z + ' Uhr' : '')];
  }
  AS.syncAnzeigeHtml = function () {
    const z = zustand(); if (!z) return 'Alltags-Studio';
    return `<span class="sync-anz ${z[0]}" title="${AS.esc(z[3])}">${AS.i(z[1])}${AS.esc(z[2])}</span>`;
  };
  let pille = null, ausblenden = null, letzter = '';
  function aktualisieren() {
    document.querySelectorAll('.sync-anz-platz').forEach(el => { el.innerHTML = AS.syncAnzeigeHtml(); });
    const z = zustand();
    if (!pille) { pille = document.createElement('button'); pille.id = 'sync-pille'; pille.type = 'button'; pille.addEventListener('click', () => { location.hash = '#/studio'; setTimeout(() => document.querySelector('[data-bereich="konto"]')?.click(), 250); }); document.body.appendChild(pille); }
    if (!z) { pille.hidden = true; return; }
    pille.hidden = false; pille.className = 'glas ' + z[0]; pille.title = z[3]; pille.setAttribute('aria-label', z[2] + '. ' + z[3]);
    pille.innerHTML = AS.i(z[1]) + `<span>${AS.esc(z[2])}</span>`;
    // Text kurz zeigen, wenn sich etwas ändert; bei „Gespeichert“ danach nur das Symbol
    clearTimeout(ausblenden);
    if (z[0] !== letzter) pille.classList.add('offen');
    else if (z[0] !== 'ok') pille.classList.add('offen');
    if (z[0] === 'ok') ausblenden = setTimeout(() => pille.classList.remove('offen'), 1800);
    letzter = z[0];
  }
  AS.sync.an(aktualisieren);
  AS.store.an && AS.store.an('alles', () => setTimeout(aktualisieren, 0));
  addEventListener('load', () => setTimeout(aktualisieren, 300));
})();
