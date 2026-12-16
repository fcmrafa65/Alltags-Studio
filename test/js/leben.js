/* Gemeinsame Bausteine für die Seiten Geld, Verträge, Urlaub
   · Geldbeträge formatieren und lesen
   · Beträge auf den Monat umrechnen (für Fixkosten)
   · Zusätzliche Kalender-Einträge: Kündigungsfristen, Reisen */
(function () {
  const S = AS.store, Z = AS.zeit;
  AS.euro = (n, nachkomma) => { const f = nachkomma > 2 ? 10 ** nachkomma : 100, v = Math.round((+n || 0) * f) / f; return v.toLocaleString('de-DE', { minimumFractionDigits: nachkomma || (v % 1 ? 2 : 0), maximumFractionDigits: Math.max(2, nachkomma || 0) }) + ' €'; };
  AS.zahlAus = v => { const n = parseFloat(String(v ?? '').replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };
  AS.zahlText = n => (+n ? String(Math.round(+n * 100) / 100).replace('.', ',') : '');
  const FAKTOR = { woche: 52 / 12, monat: 1, quartal: 1 / 3, halbjahr: 1 / 6, jahr: 1 / 12, einmal: 0 };
  AS.INTERVALLE = [['monat', 'monatlich'], ['jahr', 'jährlich'], ['quartal', 'vierteljährlich'], ['halbjahr', 'halbjährlich'], ['woche', 'wöchentlich']];
  AS.monatlich = (betrag, intervall) => (+betrag || 0) * (FAKTOR[intervall] ?? 1);

  /* Kalender: Fristen aus Verträgen und Reisen aus der Urlaubs-Seite */
  AS.weitereTermine = function (iso) {
    const l = [], d = S.d;
    ((d.vertraege || {}).liste || []).forEach(v => {
      if (v.kuendigenBis === iso && !v.gekuendigt) l.push({ id: 'v-v-' + v.id, titel: 'Kündigen bis heute: ' + v.name, datum: iso, start: '', ende: '', kat: 'privat', icon: 'file-text', virtuell: true, seite: 'vertraege' });
      if (v.vertragsende === iso) l.push({ id: 'v-v-e-' + v.id, titel: 'Vertrag endet: ' + v.name, datum: iso, start: '', ende: '', kat: 'privat', icon: 'file-text', virtuell: true, seite: 'vertraege' });
    });
    ((d.urlaub || {}).reisen || []).forEach(r => {
      if (r.von === iso) l.push({ id: 'v-r-' + r.id, titel: 'Reise: ' + r.name, datum: iso, start: '', ende: '', kat: 'privat', icon: 'airplane', virtuell: true, seite: 'urlaub' });
    });
    return l;
  };

  /* Einfache Fortschrittsleiste */
  /* Balken: ein Hauptakzent (Farbe des Themas). Rot bleibt für Warnungen. Wer es bunt mag: Studio, Aussehen, „Bunte Balken“. */
  const WARN = /^#(ff6b6b|ff8a8a|e24b4a)$/i;
  AS.leiste = (teil, ganz, farbe) => { const p = ganz > 0 ? Math.min(100, Math.max(0, teil / ganz * 100)) : 0, bunt = AS.store && AS.store.d.einstellungen.bunteBalken, c = !farbe ? 'var(--akzent)' : WARN.test(farbe) || bunt ? farbe : 'var(--akzent)'; return `<div class="lb2 ${ganz > 0 && teil > ganz ? 'ueber' : ''}"><i style="--w:${p}%;--c:${c}"></i></div>`; };
})();
