/* Dynamic Island: kleine Pille oben in der Mitte mit dem Wichtigsten gerade.
   Reihenfolge: Nox spricht, laufender Termin, Termin in unter 30 Minuten, offline. Sonst unsichtbar.
   Antippen klappt sie auf, nochmal antippen oder daneben tippen klappt sie zu. */
(function () {
  const S = AS.store, Z = AS.zeit, E = () => S.d.einstellungen;
  const an = () => !E().insel || E().insel.an !== false;
  const BALD = 30; // Minuten vorher
  let el = null, offen = false, zustand = null, sprichtText = '', spricht = false, letzterSchluessel = '';

  const min = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
  const jetztMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  const katFarbe = t => { const k = (S.d.kategorien || []).find(x => x.id === t.kat); return k ? k.farbe : 'var(--akzent)'; };
  const dauerText = m => { m = Math.max(1, Math.round(m)); if (m < 60) return m + ' Min'; const h = Math.floor(m / 60), r = m % 60; return h + ' Std' + (r ? ' ' + r + ' Min' : ''); };

  function berechnen() {
    if (spricht) return { art: 'spricht', titel: 'Nox spricht', text: sprichtText };
    const heute = Z.heute(), j = jetztMin();
    const liste = S.d.termine.concat(AS.wiederholTermine ? AS.wiederholTermine(heute) : []).filter(t => t.datum === heute && t.start).map(t => ({ t, a: min(t.start), e: t.ende ? min(t.ende) : min(t.start) + 60 })).sort((x, y) => x.a - y.a);
    const lauf = liste.find(x => x.a <= j && j < x.e);
    if (lauf) return { art: 'laeuft', t: lauf.t, rest: lauf.e - j, anteil: (j - lauf.a) / (lauf.e - lauf.a), titel: lauf.t.titel };
    const bald = liste.find(x => x.a > j && x.a - j <= BALD);
    if (bald) return { art: 'bald', t: bald.t, in: bald.a - j, titel: bald.t.titel };
    const sy = AS.sync && AS.sync.verbunden() && AS.sync.status;
    if (sy && (sy.status === 'offline' || sy.status === 'fehler')) return { art: 'offline', titel: sy.status === 'offline' ? 'Offline' : 'Sync-Fehler', wartend: sy.wartend || 0 };
    return null;
  }

  function klein(z) {
    if (z.art === 'spricht') return `<span class="in-welle" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="in-t">Nox spricht</span>`;
    if (z.art === 'laeuft') return `<i class="in-punkt" style="background:${katFarbe(z.t)}"></i><span class="in-t">${AS.esc(z.titel)}</span><span class="in-r">noch ${dauerText(z.rest)}</span>
      <svg class="in-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" style="stroke-dashoffset:${(50.27 * (1 - z.anteil)).toFixed(2)};stroke:${katFarbe(z.t)}"/></svg>`;
    if (z.art === 'bald') return `${AS.i('clock')}<span class="in-t">${AS.esc(z.titel)}</span><span class="in-r in-gelb">in ${dauerText(z.in)}</span>`;
    return `${AS.i('cloud-slash')}<span class="in-t">${AS.esc(z.titel)}</span>${z.wartend ? `<span class="in-r">${z.wartend} warten</span>` : ''}`;
  }
  function gross(z) {
    const zeit = t => t.start + (t.ende ? ' bis ' + t.ende : '') + ' Uhr';
    const kat = t => { const k = (S.d.kategorien || []).find(x => x.id === t.kat); return k ? ' · ' + AS.esc(k.name) : ''; };
    if (z.art === 'spricht') return `<div class="in-g-kopf"><span class="in-welle gross" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b>Nox spricht</b></div>
      <p class="in-g-text">${AS.esc(z.text || '')}</p><div class="in-g-kn"><button class="in-kn" data-in="stopp">Stopp</button></div>`;
    if (z.art === 'laeuft') return `<div class="in-g-kopf"><i class="in-punkt" style="background:${katFarbe(z.t)}"></i><b>${AS.esc(z.titel)}</b><span class="in-g-zeit">${zeit(z.t)}${kat(z.t)}</span></div>
      <div class="in-balken"><b style="transform:scaleX(${z.anteil.toFixed(3)});background:${katFarbe(z.t)}"></b></div>
      <div class="in-g-kn"><span class="in-g-rest">noch ${dauerText(z.rest)}</span><button class="in-kn" data-in="kalender">Im Kalender</button></div>`;
    if (z.art === 'bald') return `<div class="in-g-kopf">${AS.i('clock')}<b>${AS.esc(z.titel)}</b><span class="in-g-zeit">${zeit(z.t)}${kat(z.t)}</span></div>
      <p class="in-g-text">Beginnt in ${dauerText(z.in)}.</p><div class="in-g-kn"><button class="in-kn" data-in="kalender">Im Kalender</button></div>`;
    return `<div class="in-g-kopf">${AS.i('cloud-slash')}<b>${AS.esc(z.titel)}</b></div>
      <p class="in-g-text">${z.titel === 'Offline' ? 'Ohne Internet. Deine Einträge bleiben gespeichert und werden abgeglichen, sobald du wieder online bist.' : 'Der Abgleich hat gerade nicht geklappt. Tippe auf Konto, um nachzusehen.'}</p>
      <div class="in-g-kn"><button class="in-kn" data-in="konto">Konto</button></div>`;
  }

  function bauen() {
    el = document.createElement('div'); el.className = 'insel'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.hidden = true;
    el.innerHTML = '<button class="in-flaeche" type="button" aria-expanded="false"></button>';
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const k = e.target.closest('[data-in]');
      if (k) { e.stopPropagation(); const a = k.dataset.in;
        if (a === 'stopp' && AS.sprechenStopp) { AS.sprechenStopp(); spricht = false; }
        if (a === 'kalender') location.hash = '#/kalender';
        if (a === 'konto') { location.hash = '#/studio'; setTimeout(() => { const b = document.querySelector('[data-bereich="konto"]'); b && b.click(); }, 300); }
        zuklappen(); aktualisieren(); return; }
      if (e.target.closest('.in-flaeche')) { offen ? zuklappen() : aufklappen(); }
    });
    document.addEventListener('pointerdown', e => { if (offen && el && !el.contains(e.target)) zuklappen(); }, true);
    document.addEventListener('keydown', e => { if (offen && e.key === 'Escape') zuklappen(); });
  }
  function aufklappen() { if (!zustand) return; offen = true; AS.ton && AS.ton('auf'); zeichnen(true); }
  function zuklappen() { if (!offen) return; offen = false; zeichnen(true); }

  function zeichnen(erzwingen) {
    if (!el) return;
    const f = el.firstChild;
    document.documentElement.classList.toggle('insel-da', !!zustand);
    if (!zustand) { el.classList.remove('da', 'offen'); offen = false; clearTimeout(el._weg); el._weg = setTimeout(() => { if (!zustand) el.hidden = true; }, 400); return; }
    clearTimeout(el._weg); el.hidden = false;
    const schluessel = zustand.art + '|' + (zustand.titel || '') + '|' + (offen ? 1 : 0);
    f.className = 'in-flaeche ' + zustand.art; f.setAttribute('aria-expanded', offen ? 'true' : 'false');
    f.setAttribute('aria-label', zustand.titel + (zustand.art === 'laeuft' ? ', noch ' + dauerText(zustand.rest) : zustand.art === 'bald' ? ', in ' + dauerText(zustand.in) : ''));
    const html = `<span class="in-klein">${klein(zustand)}</span><span class="in-gross">${gross(zustand)}</span>`;
    if (erzwingen || schluessel !== letzterSchluessel || !offen) f.innerHTML = html;
    letzterSchluessel = schluessel;
    requestAnimationFrame(() => { el.classList.add('da'); el.classList.toggle('offen', offen); });
  }
  function aktualisieren() {
    if (!an()) { zustand = null; zeichnen(); return; }
    if (!el) bauen();
    const neu = berechnen();
    if (!neu && offen) offen = false;
    zustand = neu; zeichnen();
  }

  /* Wenn Nox spricht: Stimme mitbekommen, ohne figur.js umzubauen */
  const altSprechen = AS.sprechen;
  if (altSprechen) AS.sprechen = function (text, rueck = {}) {
    sprichtText = String(text || ''); const r = Object.assign({}, rueck);
    r.start = (...a) => { spricht = true; aktualisieren(); rueck.start && rueck.start(...a); };
    r.ende = (...a) => { spricht = false; aktualisieren(); rueck.ende && rueck.ende(...a); };
    r.fehler = (...a) => { spricht = false; aktualisieren(); rueck.fehler && rueck.fehler(...a); };
    return altSprechen.call(this, text, r);
  };

  /* Einstellung in Studio → Aussehen */
  AS.inselKarte = function () {
    return `<div class="glas stp-k2"><h3>${AS.i('clock')}Dynamic Island</h3>
      <div class="st-zeile"><span class="l">Pille oben mit laufendem Termin, Countdown und Nox</span><button class="schalter ${an() ? 'an' : ''}" data-insel-schalter aria-label="Dynamic Island"></button></div></div>`;
  };
  document.addEventListener('click', e => {
    const s = e.target.closest && e.target.closest('[data-insel-schalter]'); if (!s) return;
    S.aendern(d => { d.einstellungen.insel = Object.assign({ an: true }, d.einstellungen.insel); d.einstellungen.insel.an = !d.einstellungen.insel.an; }, 'still');
    s.classList.toggle('an', an()); AS.ton && AS.ton('klick'); aktualisieren();
  }, true);

  S.an('alles', () => setTimeout(aktualisieren, 0));
  if (AS.sync) AS.sync.an(() => setTimeout(aktualisieren, 0));
  setInterval(() => { if (!document.hidden) aktualisieren(); }, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aktualisieren(); });
  addEventListener('load', () => setTimeout(aktualisieren, 600));
  AS.insel = { aktualisieren, aufklappen, zuklappen, get zustand() { return zustand; } };
})();
