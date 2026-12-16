/* Seite: Erinnerungen (eigene Seite neben Aufgaben, Route #/erinnerungen)
   Aufbau wie eine Erinnerungs-App: Übersicht mit intelligenten Listen (Heute, Geplant, Alle, Markiert, Dringend, Erledigt)
   und eigenen Listen. Einträge direkt in der Liste schreiben, darunter Knöpfe für Datum, Uhrzeit, Dringend, Wiederholen,
   Tags, Markieren und Foto. Die Liste „Einkäufe“ ist mit der Einkaufsliste in „Essen“ verbunden.
   Gespeichert in S.d.erinnerungen (getrennt von den Aufgaben). Das Feld erinnerung:{datum,zeit} nutzen die Mitteilungen auf dem Gerät und vom Server:
   { id, titel, notiz, liste, faellig, zeit, erinnerung:{datum,zeit}, dringend, wichtig(=markiert), wdh:{art,alle,einheit}, tags[], foto, erledigt, erledigtAm, erstellt, spalte } */
(function () {
  const S = AS.store, Z = AS.zeit;
  const st = { main: null, ansicht: { art: 'start' }, neu: null, bearbeiten: null, auswahl: null, suche: '', abhaken: {} };
  const A = () => S.d.erinnerungen;
  const L = () => S.d.erinnerungsListen;
  const E = () => S.d.einstellungen.erinnerungen = S.d.einstellungen.erinnerungen || { gruppieren: true, sortierung: 'faellig', erledigteZeigen: false };
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const ZEITEN = [['09:00', 'Vormittag'], ['12:00', 'Mittag'], ['15:00', 'Nachmittag'], ['18:00', 'Abend'], ['21:00', 'Nacht']];
  const WDH = [['', 'Nie'], ['taeglich', 'Täglich'], ['wochentage', 'An Wochentagen'], ['wochenenden', 'An Wochenenden'], ['woechentlich', 'Wöchentlich'], ['monatlich', 'Monatlich'], ['jaehrlich', 'Jährlich'], ['eigene', 'Eigene …']];
  const SMART = [
    { id: 'heute', name: 'Heute', icon: 'calendar-blank', farbe: '#3B8CFF' },
    { id: 'geplant', name: 'Geplant', icon: 'calendar-dots', farbe: '#FF6B6B' },
    { id: 'alle', name: 'Alle', icon: 'tray', farbe: '#8A93A3' },
    { id: 'markiert', name: 'Markiert', icon: 'flag', farbe: '#FFA94D' },
    { id: 'dringend', name: 'Dringend', icon: 'alarm', farbe: '#FF6FB0' },
    { id: 'erledigt', name: 'Erledigt', icon: 'check', farbe: '#6B7280' }
  ];

  /* ---------- v0.38: Schnell-Eingabe. „Müll morgen 19 Uhr“, „Trikot jeden Montag“, „dringend“ ---------- */
  const WT = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  AS.erinnerungLesen = function (text) {
    let t = ' ' + String(text || '') + ' ';
    const r = {}, weg = re => { t = t.replace(re, ' '); };
    let m;
    if ((m = t.match(/\s(jeden|jede|immer)\s(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s?\b/i))) { const tag = WT.indexOf(m[2].toLowerCase()); r.wdh = { art: 'woechentlich' }; const h = new Date(); h.setDate(h.getDate() + ((tag - h.getDay() + 7) % 7)); r.faellig = Z.iso(h); weg(m[0]); }
    else if ((m = t.match(/\s(täglich|jeden tag)\b/i))) { r.wdh = { art: 'taeglich' }; weg(m[0]); }
    else if ((m = t.match(/\s(werktags|an wochentagen)\b/i))) { r.wdh = { art: 'wochentage' }; weg(m[0]); }
    else if ((m = t.match(/\s(jede woche|wöchentlich)\b/i))) { r.wdh = { art: 'woechentlich' }; weg(m[0]); }
    else if ((m = t.match(/\s(jeden monat|monatlich)\b/i))) { r.wdh = { art: 'monatlich' }; weg(m[0]); }
    else if ((m = t.match(/\s(jedes jahr|jährlich)\b/i))) { r.wdh = { art: 'jaehrlich' }; weg(m[0]); }
    else if ((m = t.match(/\salle\s+(\d+|zwei|drei|vier)?\s*(tage?|wochen?|monate?|jahre?)\b/i))) { const n = { zwei: 2, drei: 3, vier: 4 }[(m[1] || '').toLowerCase()] || +m[1] || 1, e = m[2].toLowerCase(); r.wdh = { art: 'eigene', alle: n, einheit: e.startsWith('tag') ? 'tag' : e.startsWith('woche') ? 'woche' : e.startsWith('monat') ? 'monat' : 'jahr' }; weg(m[0]); }
    if ((m = t.match(/\sübermorgen\b/i))) { r.faellig = Z.plusTage(Z.heute(), 2); weg(m[0]); }
    else if ((m = t.match(/\smorgen\b(?!s)/i))) { r.faellig = Z.plusTage(Z.heute(), 1); weg(m[0]); }
    else if ((m = t.match(/\sheute\b/i))) { r.faellig = Z.heute(); weg(m[0]); }
    else if (!r.wdh && (m = t.match(/\s(am\s)?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/i))) { const tag = WT.indexOf(m[2].toLowerCase()), h = new Date(); h.setDate(h.getDate() + (((tag - h.getDay() + 7) % 7) || 7)); r.faellig = Z.iso(h); weg(m[0]); }
    else if ((m = t.match(/\s(am\s)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/))) { const j = m[4] ? (m[4].length === 2 ? 2000 + +m[4] : +m[4]) : new Date().getFullYear(); let iso = j + '-' + m[3].padStart(2, '0') + '-' + m[2].padStart(2, '0'); if (!m[4] && iso < Z.heute()) iso = (j + 1) + iso.slice(4); r.faellig = iso; weg(m[0]); }
    const uhr = t.match(/\s(?:um\s)?(\d{1,2})(?::(\d{2}))?\s?uhr\b/i) || t.match(/\sum\s(\d{1,2}):(\d{2})\b/i);
    if (uhr && +uhr[1] < 24 && +(uhr[2] || 0) < 60) { r.zeit = String(+uhr[1]).padStart(2, '0') + ':' + (uhr[2] || '00'); weg(uhr[0]); }
    else if ((m = t.match(/\s(morgens|früh)\b/i))) { r.zeit = '08:00'; weg(m[0]); } else if ((m = t.match(/\s(mittags)\b/i))) { r.zeit = '12:00'; weg(m[0]); } else if ((m = t.match(/\s(abends)\b/i))) { r.zeit = '19:00'; weg(m[0]); }
    if ((m = t.match(/\s(dringend)\b/i))) { r.dringend = true; weg(m[0]); }
    if (r.wdh && r.wdh.art === 'woechentlich' && r.faellig === Z.heute() && r.zeit && r.zeit <= Z.jetztHM()) r.faellig = Z.plusTage(r.faellig, 7);
    if (r.zeit && !r.faellig) r.faellig = r.zeit > Z.jetztHM() ? Z.heute() : Z.plusTage(Z.heute(), 1);
    r.titel = t.replace(/\s+/g, ' ').trim();
    r.erkannt = !!(r.faellig || r.zeit || r.wdh || r.dringend);
    return r;
  };

  /* ---------- Hilfen ---------- */
  const liste = id => L().find(l => l.id === id) || L()[0];
  const istEinkauf = id => (liste(id) || {}).verknuepft === 'essen';
  const offen = a => !a.erledigt;
  const heute = () => Z.heute();
  const spalteFuer = f => { if (!f) return 'spaeter'; const n = Z.tageBis(f); return n <= 0 ? 'heute' : n <= 7 ? 'woche' : 'spaeter'; };
  // Alte Felder mitpflegen: spalte für Heute und Nox, erinnerung für Mitteilungen auf dem Gerät und vom Server
  function sync(a) { a.spalte = spalteFuer(a.faellig); a.erinnerung = a.faellig && a.zeit ? { datum: a.faellig, zeit: a.zeit } : ''; return a; }
  function datumText(iso) {
    if (!iso) return ''; const n = Z.tageBis(iso);
    if (n === 0) return 'Heute'; if (n === 1) return 'Morgen'; if (n === -1) return 'Gestern';
    const d = Z.datum(iso); return (n > 1 && n < 7 ? Z.TAGE[d.getDay()] : Z.kurz(iso)) + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  const wdhText = w => !w || !w.art ? '' : w.art === 'eigene' ? `alle ${w.alle} ${{ tag: 'Tage', woche: 'Wochen', monat: 'Monate', jahr: 'Jahre' }[w.einheit] || 'Tage'}` : (WDH.find(x => x[0] === w.art) || [0, ''])[1];
  // Nächster Termin einer Wiederholung ab dem bisherigen Datum
  function naechster(iso, w) {
    let d = Z.datum(iso || heute());
    const schritt = () => {
      if (w.art === 'taeglich') d.setDate(d.getDate() + 1);
      else if (w.art === 'wochentage') { do d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6); }
      else if (w.art === 'wochenenden') { do d.setDate(d.getDate() + 1); while (d.getDay() !== 0 && d.getDay() !== 6); }
      else if (w.art === 'woechentlich') d.setDate(d.getDate() + 7);
      else if (w.art === 'monatlich') d.setMonth(d.getMonth() + 1);
      else if (w.art === 'jaehrlich') d.setFullYear(d.getFullYear() + 1);
      else if (w.art === 'eigene') { const n = Math.max(1, +w.alle || 1); if (w.einheit === 'woche') d.setDate(d.getDate() + 7 * n); else if (w.einheit === 'monat') d.setMonth(d.getMonth() + n); else if (w.einheit === 'jahr') d.setFullYear(d.getFullYear() + n); else d.setDate(d.getDate() + n); }
    };
    schritt(); while (Z.iso(d) < heute()) schritt();
    return Z.iso(d);
  }

  /* ---------- Welche Einträge gehören in welche Ansicht ---------- */
  function eintraege(v) {
    const zeigeErl = E().erledigteZeigen, alle = A();
    if (v.art === 'liste') {
      if (istEinkauf(v.id)) return [];
      return alle.filter(a => (a.liste || 'erinnerungen') === v.id && (zeigeErl || offen(a)));
    }
    switch (v.id) {
      case 'heute': return alle.filter(a => offen(a) && a.faellig && a.faellig <= heute());
      case 'geplant': return alle.filter(a => offen(a) && a.faellig);
      case 'alle': return alle.filter(offen);
      case 'markiert': return alle.filter(a => offen(a) && a.wichtig);
      case 'dringend': return alle.filter(a => offen(a) && a.dringend);
      case 'erledigt': return alle.filter(a => a.erledigt).sort((x, y) => (y.erledigtAm || '').localeCompare(x.erledigtAm || ''));
    }
    return [];
  }
  const einkauf = () => (S.d.essen && S.d.essen.liste) || [];
  function zahl(v) { if (v.art === 'liste' && istEinkauf(v.id)) return einkauf().filter(x => !x.erledigt).length; return v.id === 'erledigt' ? null : eintraege({ ...v, _z: 1 }).filter(offen).length; }
  function sortieren(l) {
    const s = E().sortierung;
    const k = a => s === 'titel' ? (a.titel || '').toLowerCase() : s === 'erstellt' ? (a.erstellt || '') : s === 'manuell' ? '' : (a.faellig || '9999') + (a.zeit || '99');
    return s === 'manuell' ? l : l.slice().sort((x, y) => (x.erledigt - y.erledigt) || k(x).localeCompare(k(y)));
  }
  // Abschnitte: Heute nach Tageszeit, Geplant nach Tag, Alle nach Liste, sonst eine Liste
  function abschnitte(v, l) {
    if (v.art === 'smart' && v.id === 'heute' && E().gruppieren) {
      const g = [['Überfällig', a => a.faellig < heute()], ['Ganztägig', a => !a.zeit], ['Vormittag', a => a.zeit < '12:00'], ['Nachmittag', a => a.zeit < '17:00'], ['Heute Abend', () => true]], aus = {};
      sortieren(l).forEach(a => { const n = g.find(([, f]) => f(a))[0]; (aus[n] = aus[n] || []).push(a); });
      return g.map(([n]) => [n, aus[n] || [], n === 'Vormittag' || n === 'Nachmittag' || n === 'Heute Abend']).filter(([n, x, immer]) => x.length || immer);
    }
    if (v.art === 'smart' && v.id === 'geplant') {
      const aus = {}; sortieren(l).forEach(a => { const n = a.faellig < heute() ? 'Überfällig' : datumText(a.faellig); (aus[n] = aus[n] || []).push(a); });
      return Object.entries(aus).map(([n, x]) => [n, x]);
    }
    if (v.art === 'smart' && (v.id === 'alle' || v.id === 'markiert' || v.id === 'dringend')) return L().filter(x => !x.verknuepft).map(li => [li.name, sortieren(l.filter(a => (a.liste || 'erinnerungen') === li.id)), false, li]).filter(([, x]) => x.length);
    return [['', v.id === 'erledigt' ? l : sortieren(l)]];
  }

  /* ---------- Darstellung ---------- */
  function kachel(s) {
    const n = zahl({ art: 'smart', id: s.id });
    return `<button class="er-ka" data-smart="${s.id}" style="--c:${s.farbe}"><span class="er-ka-i">${AS.i(s.icon)}</span><b>${s.name}</b>${n !== null ? `<i class="disp">${n}</i>` : ''}</button>`;
  }
  function seitenleiste() {
    return `<div class="er-seite">
      <label class="er-suche glas">${AS.i('magnifying-glass')}<input id="er-suche" placeholder="Suchen" value="${AS.esc(st.suche)}" autocomplete="off"></label>
      <div class="er-kacheln">${SMART.map(kachel).join('')}</div>
      <h3 class="er-h">Meine Listen</h3>
      <div class="er-listen glas">${L().map(li => `<button class="er-li ${st.ansicht.art === 'liste' && st.ansicht.id === li.id ? 'an' : ''}" data-liste="${li.id}" style="--c:${li.farbe}"><span class="er-li-i">${AS.katSym ? AS.katSym({ icon: li.icon || 'list-bullets', stil: li.stil }) : AS.i(li.icon || 'list-bullets')}</span><span class="er-li-n">${AS.esc(li.name)}</span>${li.sticker ? AS.sticker(li.sticker, 'er-li-stk') : ''}<span class="er-li-z">${zahl({ art: 'liste', id: li.id })}</span>${AS.i('caret-right')}</button>`).join('')}</div>
      <button class="er-neuliste" data-er="liste-neu">${AS.i('plus')}Liste hinzufügen</button>
    </div>`;
  }
  function zeile(a, ctx) {
    const li = liste(a.liste || 'erinnerungen'), ab = st.abhaken[a.id], fertig = a.erledigt || ab;
    if (st.bearbeiten === a.id) return eingabe(a);
    const meta = [ctx.mitListe ? `<span class="er-ml" style="--c:${li.farbe}">${AS.esc(li.name)}</span>` : '', a.faellig ? `<span class="${a.faellig < heute() && !a.erledigt ? 'ueber' : ''}">${ctx.ohneDatum ? '' : datumText(a.faellig)}${a.zeit ? (ctx.ohneDatum ? '' : ', ') + a.zeit : ''}</span>` : '', a.dringend ? `<span class="er-dr">${AS.i('alarm')}</span>` : '', a.wdh && a.wdh.art ? `<span>${AS.i('arrows-clockwise')}${wdhText(a.wdh)}</span>` : ''].filter(Boolean).join('');
    return `<div class="er-z ${fertig ? 'fertig' : ''} ${st.auswahl && st.auswahl.has(a.id) ? 'gewaehlt' : ''}" data-id="${a.id}" data-wz="${a.id}" style="--c:${li.farbe}">
      <div class="er-wisch" aria-hidden="true"><span class="ew-l">${AS.i('check')}Erledigt</span><span class="ew-r"><button data-wflag="${a.id}">${AS.i('flag')}${a.wichtig ? 'Lösen' : 'Markieren'}</button><button data-wweg="${a.id}">${AS.i('trash')}Löschen</button></span></div>
      ${st.auswahl ? `<button class="er-wahl" data-wahl="${a.id}" aria-label="Auswählen">${AS.i('check')}</button>` : `<button class="er-k" data-haken="${a.id}" aria-label="${fertig ? 'Wieder offen' : 'Erledigt'}"><i></i></button>`}
      <div class="er-t" data-tippen="${a.id}"><div class="er-titel">${AS.esc(a.titel || 'Neue Erinnerung')}</div>
        ${a.notiz ? `<div class="er-notiz">${AS.esc(a.notiz)}</div>` : ''}
        ${meta ? `<div class="er-meta">${meta}</div>` : ''}
        ${a.tags && a.tags.length ? `<div class="er-tags">${a.tags.map(t => `<span>#${AS.esc(t)}</span>`).join('')}</div>` : ''}</div>
      ${a.foto && AS.dateiBild ? `<img class="er-foto" src="${AS.dateiBild(a.foto)}" alt="">` : ''}
      ${a.wichtig ? `<span class="er-flag">${AS.i('flag')}</span>` : ''}
      <button class="er-info rund klein" data-info="${a.id}" aria-label="Details">${AS.i('info')}</button></div>`;
  }
  // Eingabezeile: neu oder bearbeiten, mit Knöpfen darunter
  function eingabe(a) {
    const ist = x => x ? 'an' : '';
    return `<div class="er-z er-edit glas" data-edit="${a.id || 'neu'}" style="--c:${liste(a.liste).farbe}">
      <span class="er-k leer"><i></i></span>
      <div class="er-t"><input class="er-in-t" id="er-in-t" value="${AS.esc(a.titel || '')}" placeholder="Neue Erinnerung" autocomplete="off" enterkeyhint="next">
        <input class="er-in-n" id="er-in-n" value="${AS.esc(a.notiz || '')}" placeholder="Notiz hinzufügen" autocomplete="off">
        <div class="er-meta"><span class="er-ml" style="--c:${liste(a.liste).farbe}">${AS.esc(liste(a.liste).name)}</span>${a.tags && a.tags.length ? a.tags.map(t => `<span>#${AS.esc(t)}</span>`).join('') : ''}</div>
        <div class="er-chips">
          <button class="er-chip ${ist(a.faellig)}" data-chip="datum">${AS.i('calendar-blank')}${a.faellig ? datumText(a.faellig) : ''}</button>
          <button class="er-chip ${ist(a.zeit)}" data-chip="zeit">${AS.i('clock')}${a.zeit || ''}</button>
          <button class="er-chip ${ist(a.dringend)}" data-chip="dringend" aria-label="Dringend">${AS.i('alarm')}</button>
          <button class="er-chip ${ist(a.wdh && a.wdh.art)}" data-chip="wdh" aria-label="Wiederholen">${AS.i('arrows-clockwise')}${a.wdh && a.wdh.art ? wdhText(a.wdh) : ''}</button>
          <button class="er-chip ${ist(a.tags && a.tags.length)}" data-chip="tag" aria-label="Tag">#</button>
          <button class="er-chip ${ist(a.wichtig)}" data-chip="flag" aria-label="Markieren">${AS.i('flag')}</button>
          <label class="er-chip ${ist(a.foto)}" aria-label="Foto">${AS.i('camera')}<input type="file" accept="image/*" id="er-foto" hidden></label>
        </div></div>
      <button class="er-info rund klein" data-info-edit aria-label="Details">${AS.i('info')}</button></div>`;
  }
  function einkaufListe() {
    const l = einkauf().slice().sort((x, y) => x.erledigt - y.erledigt);
    const menge = x => { const m = (x.anteile || []).reduce((s, a) => s + (a.menge || 0), 0); return m ? `${String(Math.round(m * 100) / 100).replace('.', ',')}${x.einheit ? ' ' + x.einheit : ''}` : ''; };
    return `<div class="er-ab">${l.filter(x => E().erledigteZeigen || !x.erledigt).map(x => `<div class="er-z ${x.erledigt ? 'fertig' : ''}" style="--c:#43C463"><button class="er-k" data-einkauf="${x.id}" aria-label="Abhaken"><i></i></button><div class="er-t"><div class="er-titel">${AS.esc(x.name)}</div>${menge(x) ? `<div class="er-meta"><span>${menge(x)}</span></div>` : ''}</div></div>`).join('')}
      <label class="er-z er-neu-z"><span class="er-k leer"><i></i></span><input id="er-einkauf-neu" placeholder="Etwas auf die Einkaufsliste" autocomplete="off" enterkeyhint="done"></label>
      <p class="mini er-hinweis">Diese Liste ist dieselbe wie in „Essen“. Läden und Kategorien ordnest du dort.</p></div>`;
  }
  function ansichtHtml() {
    const v = st.ansicht;
    if (v.art === 'start') return '';
    const kopf = v.art === 'liste' ? liste(v.id) : SMART.find(s => s.id === v.id);
    let rumpf;
    if (v.art === 'suche') {
      const q = st.suche.toLowerCase(), l = A().filter(a => (a.titel + ' ' + (a.notiz || '') + ' ' + (a.tags || []).join(' ')).toLowerCase().includes(q));
      rumpf = l.length ? `<div class="er-ab">${l.map(a => zeile(a, { mitListe: true })).join('')}</div>` : `<p class="mini er-leer">Nichts gefunden.</p>`;
      return `<div class="er-ansicht"><div class="er-vkopf"><button class="rund er-zurueck" data-er="zurueck" aria-label="Zurück">${AS.i('caret-left')}</button><h2 class="disp">Suche</h2></div>${rumpf}</div>`;
    }
    if (v.art === 'liste' && istEinkauf(v.id)) rumpf = einkaufListe();
    else {
      const l = eintraege(v), ab = abschnitte(v, l), mitListe = v.art === 'smart' && !['alle', 'markiert', 'dringend'].includes(v.id) && new Set(l.map(a => a.liste || 'erinnerungen')).size > 1, ohneDatum = v.id === 'heute' || v.id === 'geplant';
      const neuZeile = ziel => st.neu && st.neu._ab === ziel ? eingabe(st.neu) : '';
      rumpf = ab.map(([name, x, mitNeu, li], idx) => `<div class="er-ab">${name ? `<h4 class="er-abh ${mitNeu ? 'tippbar' : ''}" ${mitNeu ? `data-neu-ab="${AS.esc(name)}" title="Hier eine Erinnerung hinzufügen"` : ''} ${li ? `style="color:${li.farbe}"` : ''}>${AS.esc(name)}${mitNeu ? `<i class="er-abh-p">${AS.i('plus')}</i>` : ''}</h4>` : ''}${x.map(a => zeile(a, { mitListe, ohneDatum: ohneDatum && name !== 'Überfällig' })).join('')}${neuZeile(name)}${(mitNeu && idx === ab.length - 1) || (!name && v.id !== 'erledigt') ? `<button class="er-z er-neu-z" data-neu-ab="${AS.esc(name)}"><span class="er-k leer"><i></i></span><span class="er-neu-t"></span></button>` : ''}</div>`).join('')
        || `${st.neu ? `<div class="er-ab">${eingabe(st.neu)}</div>` : ''}<div class="er-leer">${v.id === 'erledigt' ? 'Noch nichts erledigt.' : 'Keine Erinnerungen'}${v.id !== 'erledigt' && !st.neu ? `<button class="btn" data-er="neu">${AS.i('plus')}Neue Erinnerung</button>` : ''}</div>`;
    }
    const n = v.art === 'liste' && istEinkauf(v.id) ? einkauf().filter(x => !x.erledigt).length : eintraege(v).filter(offen).length;
    return `<div class="er-ansicht" style="--c:${kopf.farbe}">
      <div class="er-vkopf"><button class="rund er-zurueck" data-er="zurueck" aria-label="Zurück">${AS.i('caret-left')}</button>
        <h2 class="disp er-vt">${AS.esc(kopf.name)}</h2>${kopf.sticker ? AS.sticker(kopf.sticker, 'er-stk') : ''}<span class="mini er-vz">${v.id === 'erledigt' ? '' : n + ' offen'}</span>
        <div class="er-vk">${st.auswahl ? `<button class="btn" data-er="auswahl-aus">Fertig</button>` : `<button class="rund" data-er="menue" aria-label="Mehr">${AS.i('dots-three')}</button>${st.neu || st.bearbeiten ? `<button class="rund voll er-ok" data-er="fertig" aria-label="Fertig">${AS.i('check')}</button>` : (v.id === 'erledigt' ? '' : `<button class="btn voll er-plus" data-er="neu">${AS.i('plus')}<span>Erinnerung</span></button>`)}`}</div></div>
      ${st.auswahl ? `<div class="er-aktionen glas"><span class="mini">${st.auswahl.size} ausgewählt</span><button class="btn klein" data-er="sel-fertig">${AS.i('check')}Erledigt</button><button class="btn klein" data-er="sel-liste">${AS.i('list-bullets')}Verschieben</button><button class="btn klein" data-er="sel-weg">${AS.i('trash')}Löschen</button></div>` : ''}
      ${rumpf}</div>`;
  }
  function render(art) {
    const m = st.main, handy = AS.geraet() === 'handy', offenAns = st.ansicht.art !== 'start';
    m.innerHTML = `<div class="er ${handy ? 'handy' : ''} ${offenAns ? 'mit-ansicht' : ''} ${art === 'auf' ? 'auf' : ''}">
      ${handy && offenAns ? '' : `<header class="kopf"><h1 class="disp">Erinnerungen</h1><div class="datum">${A().filter(a => offen(a) && a.faellig && a.faellig <= heute()).length} heute fällig</div></header>`}
      <div class="er-raster">${handy && offenAns ? '' : seitenleiste()}${!handy && !offenAns ? `<div class="er-ansicht er-platz"><div class="er-leer">Wähle links eine Liste.</div></div>` : ansichtHtml()}</div></div>`;
    // Beim Schreiben bleibt der Cursor im Titel, auch nachdem ein Knopf (Uhrzeit, Datum …) die Ansicht neu gezeichnet hat
    const t = AS.$('#er-in-t', m); if (t) setTimeout(() => { if (document.activeElement && document.activeElement.id === 'er-in-n') return; t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 30);
  }
  function neuZeichnen() { const y = scrollY; render(); scrollTo(0, y); }

  /* ---------- Bearbeiten und Speichern ---------- */
  function standardListe() { const v = st.ansicht; return v.art === 'liste' && !istEinkauf(v.id) ? v.id : (S.d.einstellungen.erinnerungen || {}).standardListe || 'erinnerungen'; }
  function neuStart(ab) {
    speichernOffen();
    const v = st.ansicht, d = { titel: '', notiz: '', liste: standardListe(), faellig: null, zeit: null, dringend: false, wichtig: false, wdh: null, tags: [], _ab: ab || '' };
    if (v.art === 'smart') { if (v.id === 'heute') { d.faellig = heute(); d.zeit = ab === 'Nachmittag' ? '15:00' : ab === 'Heute Abend' ? '18:00' : ab === 'Vormittag' ? '09:00' : null; } if (v.id === 'markiert') d.wichtig = true; if (v.id === 'dringend') d.dringend = true; if (v.id === 'geplant') d.faellig = heute(); }
    st.neu = d; st.bearbeiten = null; neuZeichnen();
  }
  function aktuellerEntwurf() { return st.neu || (st.bearbeiten && A().find(a => a.id === st.bearbeiten)); }
  function eingabenLesen() {
    const d = aktuellerEntwurf(); if (!d) return null;
    const t = AS.$('#er-in-t', st.main), n = AS.$('#er-in-n', st.main);
    if (t) d.titel = t.value.trim(); if (n) d.notiz = n.value.trim();
    return d;
  }
  // Offenen Entwurf speichern (leer = verwerfen). Gibt true zurück, wenn etwas gespeichert wurde
  function speichernOffen() {
    const d = eingabenLesen(); if (!d) return false;
    if (st.neu) {
      st.neu = null;
      if (d._gelesen) { const r = AS.erinnerungLesen(d.titel); if (r.titel) d.titel = r.titel; }
      if (!d.titel) return false;
      const a = sync({ id: S.id(), titel: d.titel, notiz: d.notiz, liste: d.liste, faellig: d.faellig, zeit: d.zeit, dringend: d.dringend, wichtig: d.wichtig, wdh: d.wdh, tags: d.tags, foto: d.foto || null, erledigt: false, erstellt: new Date().toISOString(), teile: [] });
      S.aendern(x => x.erinnerungen.push(a), 'erinnerungen'); AS.ton('erledigt'); return true;
    }
    const id = st.bearbeiten; st.bearbeiten = null;
    const t = AS.$('#er-in-t', st.main), n = AS.$('#er-in-n', st.main);
    S.aendern(x => { const a = x.erinnerungen.find(y => y.id === id); if (!a) return; if (t) a.titel = t.value.trim() || a.titel; if (n) a.notiz = n.value.trim(); sync(a); }, 'erinnerungen');
    return true;
  }
  // Änderung am Entwurf (neu) oder direkt am gespeicherten Eintrag (bearbeiten)
  function setzen(fn) {
    eingabenLesen();
    if (st.neu) fn(st.neu);
    else if (st.bearbeiten) S.aendern(x => { const a = x.erinnerungen.find(y => y.id === st.bearbeiten); if (a) { fn(a); sync(a); } }, 'erinnerungen-still');
    neuZeichnen();
  }
  function abhaken(id) {
    const a = A().find(x => x.id === id); if (!a) return;
    if (a.erledigt) { S.aendern(x => { const y = x.erinnerungen.find(z => z.id === id); y.erledigt = false; y.erledigtAm = null; sync(y); }, 'erinnerungen'); AS.ton('klick'); return; }
    st.abhaken[id] = true; AS.ton('erledigt'); neuZeichnen();
    setTimeout(() => {
      delete st.abhaken[id];
      S.aendern(x => {
        const y = x.erinnerungen.find(z => z.id === id); if (!y) return;
        // Wiederholung: auf den nächsten Termin rücken statt erledigt
        if (y.wdh && y.wdh.art) { y.faellig = naechster(y.faellig, y.wdh); sync(y); }
        else { y.erledigt = true; y.erledigtAm = new Date().toISOString(); }
      }, 'erinnerungen');
      const y = A().find(z => z.id === id); if (y && y.wdh && y.wdh.art && !y.erledigt) AS.hinweis(`Nächste: ${datumText(y.faellig)}${y.zeit ? ', ' + y.zeit : ''}`);
    }, 1100 * tempo());
  }

  /* ---------- Auswahlmenüs ---------- */
  function menue(knopf, punkte, waehlen) {
    AS.$$('.er-menue').forEach(x => x.remove());
    const r = knopf.getBoundingClientRect(), m = document.createElement('div');
    m.className = 'er-menue glas';
    m.innerHTML = punkte.map((p, i) => p === '-' ? '<hr>' : `<button data-i="${i}" class="${p.an ? 'an' : ''}">${p.an ? AS.i('check') : '<i class="er-mp"></i>'}<span>${p.text}${p.sub ? `<small>${p.sub}</small>` : ''}</span>${p.icon ? AS.i(p.icon) : ''}</button>`).join('');
    document.body.appendChild(m);
    const b = m.getBoundingClientRect(), links = Math.min(innerWidth - b.width - 12, Math.max(12, r.right - b.width)), oben = r.bottom + 8 + b.height > innerHeight - 12 ? Math.max(12, r.top - b.height - 8) : r.bottom + 8;
    m.style.left = links + 'px'; m.style.top = oben + 'px';
    m.animate([{ opacity: 0, transform: 'scale(.94)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 220 * tempo(), easing: 'cubic-bezier(.22,1,.36,1)' });
    const zu = () => { m.remove(); removeEventListener('pointerdown', aussen, true); };
    const aussen = e => { if (!m.contains(e.target)) zu(); };
    setTimeout(() => addEventListener('pointerdown', aussen, true), 0);
    m.onclick = e => { const b2 = e.target.closest('[data-i]'); if (!b2) return; zu(); waehlen(punkte[+b2.dataset.i]); };
  }
  function datumMenue(k) {
    const h = heute(), d = new Date(), bisSa = (6 - d.getDay() + 7) % 7 || 7, bisMo = (8 - d.getDay()) % 7 || 7;
    menue(k, [{ text: 'Heute', w: h }, { text: 'Morgen', w: Z.plusTage(h, 1) }, { text: 'Dieses Wochenende', sub: Z.kurz(Z.plusTage(h, bisSa)), w: Z.plusTage(h, bisSa) }, { text: 'Nächste Woche', sub: Z.kurz(Z.plusTage(h, bisMo)), w: Z.plusTage(h, bisMo) }, '-', { text: 'Datum wählen …', w: 'wahl' }, { text: 'Ohne Datum', w: null }],
      p => { if (p.w === 'wahl') return datumWaehlen(); setzen(a => { a.faellig = p.w; if (!p.w) { a.zeit = null; a.wdh = null; } }); });
  }
  function datumWaehlen() {
    const d = aktuellerEntwurf();
    AS.fenster(`<h2 class="disp">Datum</h2><div class="feld"><label>Tag</label><input type="date" id="er-d" value="${(d && d.faellig) || heute()}"></div><div class="fuss"><span class="platz"></span><button class="btn voll" data-ok>Übernehmen</button></div>`, (el, zu) => {
      AS.$('[data-ok]', el).onclick = () => { const v = AS.$('#er-d', el).value; zu(); if (v) setzen(a => a.faellig = v); };
    });
  }
  function zeitMenue(k) {
    const d = aktuellerEntwurf() || {};
    menue(k, [{ text: 'Ohne', w: null, an: !d.zeit }, '-', ...ZEITEN.map(([z, n]) => ({ text: z, sub: n, w: z, an: d.zeit === z, icon: 'clock' })), { text: 'Eigene …', w: 'eigene' }],
      p => { if (p.w === 'eigene') return zeitWaehlen(); setzen(a => { a.zeit = p.w; if (p.w && !a.faellig) a.faellig = heute(); }); });
  }
  function zeitWaehlen() {
    const d = aktuellerEntwurf();
    AS.fenster(`<h2 class="disp">Uhrzeit</h2><div class="feld"><label>Uhrzeit</label><input type="time" id="er-z" value="${(d && d.zeit) || '10:00'}"></div><div class="fuss"><span class="platz"></span><button class="btn voll" data-ok>Übernehmen</button></div>`, (el, zu) => {
      AS.$('[data-ok]', el).onclick = () => { const v = AS.$('#er-z', el).value; zu(); if (v) setzen(a => { a.zeit = v; if (!a.faellig) a.faellig = heute(); }); };
    });
  }
  function wdhMenue(k) {
    const d = aktuellerEntwurf() || {}, art = d.wdh && d.wdh.art || '';
    menue(k, WDH.map(([w, t], i) => i === 1 || i === 7 ? ['-', { text: t, w, an: art === w }] : [{ text: t, w, an: art === w }]).flat(), p => {
      if (p.w === 'eigene') return AS.fenster(`<h2 class="disp">Eigene Wiederholung</h2><div class="zeile"><div class="feld"><label>Alle</label><input type="number" id="er-w-n" min="1" value="${d.wdh && d.wdh.alle || 2}"></div><div class="feld"><label>Einheit</label><select id="er-w-e"><option value="tag">Tage</option><option value="woche">Wochen</option><option value="monat">Monate</option><option value="jahr">Jahre</option></select></div></div><div class="fuss"><span class="platz"></span><button class="btn voll" data-ok>Übernehmen</button></div>`, (el, zu) => {
        AS.$('[data-ok]', el).onclick = () => { const n = +AS.$('#er-w-n', el).value || 1, e = AS.$('#er-w-e', el).value; zu(); setzen(a => { a.wdh = { art: 'eigene', alle: n, einheit: e }; if (!a.faellig) a.faellig = heute(); }); };
      });
      setzen(a => { a.wdh = p.w ? { art: p.w } : null; if (p.w && !a.faellig) a.faellig = heute(); });
    });
  }
  function tagFenster() {
    const d = aktuellerEntwurf() || {}, alle = [...new Set(A().flatMap(a => a.tags || []))];
    AS.fenster(`<h2 class="disp">Tags</h2><div class="feld"><label>Neuer Tag</label><input id="er-tag" placeholder="z. B. amt" autocomplete="off"></div>
      ${alle.length ? `<div class="er-tagwahl">${alle.map(t => `<button class="fchip ${(d.tags || []).includes(t) ? '' : 'aus'}" data-t="${AS.esc(t)}">#${AS.esc(t)}</button>`).join('')}</div>` : ''}
      <div class="fuss"><span class="platz"></span><button class="btn voll" data-ok>Fertig</button></div>`, (el, zu) => {
      const gewaehlt = new Set(d.tags || []);
      el.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { const t = b.dataset.t; gewaehlt.has(t) ? gewaehlt.delete(t) : gewaehlt.add(t); b.classList.toggle('aus'); } };
      AS.$('[data-ok]', el).onclick = () => { const n = AS.$('#er-tag', el).value.trim().replace(/^#/, '').replace(/\s+/g, '-'); if (n) gewaehlt.add(n); zu(); setzen(a => a.tags = [...gewaehlt]); };
    });
  }
  // Ausführliches Fenster (i-Knopf)
  function details(id) {
    speichernOffen();
    const a = A().find(x => x.id === id); if (!a) return;
    AS.fenster(`<h2 class="disp">Details</h2>
      <div class="feld"><label>Titel</label><input id="dt-t" value="${AS.esc(a.titel)}"></div>
      <div class="feld"><label>Notiz</label><textarea id="dt-n" rows="3">${AS.esc(a.notiz || '')}</textarea></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input type="date" id="dt-d" value="${a.faellig || ''}"></div><div class="feld"><label>Uhrzeit</label><input type="time" id="dt-z" value="${a.zeit || ''}"></div></div>
      <div class="zeile"><div class="feld"><label>Wiederholen</label><select id="dt-w">${WDH.filter(w => w[0] !== 'eigene' || (a.wdh && a.wdh.art === 'eigene')).map(([w, t]) => `<option value="${w}" ${(a.wdh && a.wdh.art || '') === w ? 'selected' : ''}>${w === 'eigene' ? wdhText(a.wdh) : t}</option>`).join('')}</select></div>
        <div class="feld"><label>Liste</label><select id="dt-l">${L().filter(l => !l.verknuepft).map(l => `<option value="${l.id}" ${(a.liste || 'erinnerungen') === l.id ? 'selected' : ''}>${AS.esc(l.name)}</option>`).join('')}</select></div></div>
      <div class="st-zeile"><span class="l">${AS.i('alarm')}Dringend</span><span class="mini">bleibt stehen und meldet sich alle 10 Minuten erneut</span><button class="schalter ${a.dringend ? 'an' : ''}" id="dt-dr" aria-label="Dringend"></button></div>
      <div class="st-zeile"><span class="l">${AS.i('flag')}Markiert</span><button class="schalter ${a.wichtig ? 'an' : ''}" id="dt-fl" aria-label="Markiert"></button></div>
      <div class="fuss"><button class="btn gefahr" data-weg>${AS.i('trash')}Löschen</button><span class="platz"></span><button class="btn voll" data-ok>Fertig</button></div>`, (el, zu) => {
      el.addEventListener('click', e => { const s = e.target.closest('.schalter'); if (s) s.classList.toggle('an'); });
      AS.$('[data-weg]', el).onclick = () => { zu(); AS.mitUndo('Erinnerung gelöscht', () => S.aendern(x => { x.erinnerungen = x.erinnerungen.filter(y => y.id !== id); }, 'erinnerungen')); };
      AS.$('[data-ok]', el).onclick = () => {
        const w = AS.$('#dt-w', el).value;
        S.aendern(x => { const y = x.erinnerungen.find(z => z.id === id); if (!y) return;
          y.titel = AS.$('#dt-t', el).value.trim() || y.titel; y.notiz = AS.$('#dt-n', el).value.trim(); y.faellig = AS.$('#dt-d', el).value || null; y.zeit = AS.$('#dt-z', el).value || null;
          if (y.zeit && !y.faellig) y.faellig = heute();
          y.wdh = w ? (w === 'eigene' ? y.wdh : { art: w }) : null; y.liste = AS.$('#dt-l', el).value; y.dringend = AS.$('#dt-dr', el).classList.contains('an'); y.wichtig = AS.$('#dt-fl', el).classList.contains('an'); sync(y); }, 'erinnerungen');
        zu();
      };
    });
  }
  function listeFenster(id) {
    const li = id ? liste(id) : { name: '', farbe: '#3B8CFF', icon: 'list-bullets' };
    const FARBEN = ['#3B8CFF', '#FF6B6B', '#FFA94D', '#FFD166', '#43C463', '#2EC4B6', '#9B8CFF', '#FF6FB0', '#8A93A3'], ICONS = ['list-bullets', 'check-square', 'shopping-cart', 'briefcase', 'student', 'house', 'heart', 'star', 'soccer-ball', 'gift', 'airplane', 'book-open'];
    let farbe = li.farbe, icon = li.icon || 'list-bullets';
    const st2 = { farbe, icon, sticker: li.sticker || null, stil: li.stil || 'duo' };
    AS.fenster(`<h2 class="disp">${id ? 'Liste bearbeiten' : 'Neue Liste'}</h2>
      <div class="feld"><label>Name</label><input id="li-n" value="${AS.esc(li.name)}" placeholder="z. B. Fußball"></div>
      <div class="wa-box" id="li-wahl">${AS.wahl.html(st2, { symbol: true, farbe: true, stil: true, sticker: true })}</div>
      <div class="fuss">${id && !li.fest ? `<button class="btn gefahr" data-weg>${AS.i('trash')}Liste löschen</button>` : ''}<span class="platz"></span><button class="btn voll" data-ok>${id ? 'Speichern' : 'Anlegen'}</button></div>`, (el, zu) => {
      AS.wahl.binden(AS.$('#li-wahl', el), st2, { symbol: true, farbe: true, stil: true, sticker: true }, x => { farbe = x.farbe; icon = x.icon; });
      const weg = AS.$('[data-weg]', el);
      if (weg) weg.onclick = () => { zu(); AS.mitUndo(`Liste „${li.name}“ gelöscht`, () => S.aendern(x => { x.erinnerungsListen = x.erinnerungsListen.filter(l => l.id !== id); x.erinnerungen = x.erinnerungen.filter(a => a.liste !== id); }, 'erinnerungen')); st.ansicht = { art: 'start' }; };
      AS.$('[data-ok]', el).onclick = () => { const n = AS.$('#li-n', el).value.trim(); if (!n) return; zu(); AS.symbolMerken(icon);
        S.aendern(x => { if (id) { const l = x.erinnerungsListen.find(y => y.id === id); Object.assign(l, { name: n, farbe, icon, sticker: st2.sticker || null, stil: st2.stil }); } else { const nid = S.id(); x.erinnerungsListen.push({ id: nid, name: n, farbe, icon, sticker: st2.sticker || null, stil: st2.stil }); st.ansicht = { art: 'liste', id: nid }; } }, 'erinnerungen'); };
    });
  }
  function ansichtMenue(k) {
    const v = st.ansicht, e = E(), ein = v.art === 'liste' && istEinkauf(v.id);
    const p = [];
    if (!ein && v.id !== 'erledigt') p.push({ text: 'Erinnerungen auswählen', icon: 'check-circle', w: 'auswahl' });
    if (v.art === 'liste') p.push({ text: 'Liste bearbeiten', icon: 'pencil-simple', w: 'liste' });
    if (v.id === 'heute') p.push({ text: 'Nach Zeit gruppieren', icon: 'rows', w: 'gruppieren', an: e.gruppieren });
    if (!ein && v.id !== 'erledigt') p.push({ text: 'Sortieren nach', sub: { faellig: 'Fälligkeitsdatum', erstellt: 'Erstellungsdatum', titel: 'Titel', manuell: 'Manuell' }[e.sortierung], icon: 'arrows-down-up', w: 'sortieren' });
    if (v.id !== 'erledigt') p.push({ text: e.erledigteZeigen ? 'Erledigte ausblenden' : 'Erledigte einblenden', icon: 'eye', w: 'erledigte' });
    if (v.id === 'erledigt') p.push({ text: 'Erledigte löschen', icon: 'trash', w: 'erl-weg' });
    if (ein) p.push({ text: 'In „Essen“ öffnen', icon: 'arrow-square-out', w: 'essen' });
    p.push({ text: 'Drucken', icon: 'printer', w: 'drucken' });
    menue(k, p, x => {
      if (x.w === 'auswahl') { st.auswahl = new Set(); neuZeichnen(); }
      if (x.w === 'liste') listeFenster(v.id);
      if (x.w === 'gruppieren') { S.aendern(() => { e.gruppieren = !e.gruppieren; }, 'still'); neuZeichnen(); }
      if (x.w === 'erledigte') { S.aendern(() => { e.erledigteZeigen = !e.erledigteZeigen; }, 'still'); neuZeichnen(); }
      if (x.w === 'sortieren') menue(k, [['faellig', 'Fälligkeitsdatum'], ['erstellt', 'Erstellungsdatum'], ['titel', 'Titel'], ['manuell', 'Manuell']].map(([w, t]) => ({ text: t, w, an: e.sortierung === w })), y => { S.aendern(() => { e.sortierung = y.w; }, 'still'); neuZeichnen(); });
      if (x.w === 'erl-weg') AS.mitUndo('Erledigte gelöscht', () => S.aendern(d => { d.erinnerungen = d.erinnerungen.filter(a => !a.erledigt); }, 'erinnerungen'));
      if (x.w === 'essen') location.hash = '#/essen';
      if (x.w === 'drucken') { document.body.classList.add('er-druck'); setTimeout(() => { print(); document.body.classList.remove('er-druck'); }, 50); }
    });
  }

  /* ---------- Eingaben ---------- */
  function klick(e) {
    const t = e.target, m = st.main;
    const smart = t.closest('[data-smart]'); if (smart) { speichernOffen(); st.ansicht = { art: 'smart', id: smart.dataset.smart }; st.auswahl = null; AS.ton('klick'); neuZeichnen(); scrollTo(0, 0); return; }
    const li = t.closest('[data-liste]'); if (li) { speichernOffen(); st.ansicht = { art: 'liste', id: li.dataset.liste }; st.auswahl = null; AS.ton('klick'); neuZeichnen(); scrollTo(0, 0); return; }
    const h = t.closest('[data-haken]'); if (h) { abhaken(h.dataset.haken); return; }
    const wf = t.closest('[data-wflag]'); if (wf) { const id = wf.dataset.wflag; S.aendern(x => { const a = x.erinnerungen.find(y => y.id === id); if (a) a.wichtig = !a.wichtig; }, 'erinnerungen'); AS.ton('klick'); return; }
    const ww = t.closest('[data-wweg]'); if (ww) { const id = ww.dataset.wweg, a = A().find(y => y.id === id); AS.mitUndo(`„${AS.esc(a ? a.titel : '')}“ gelöscht`, () => S.aendern(x => { x.erinnerungen = x.erinnerungen.filter(y => y.id !== id); }, 'erinnerungen')); AS.ton('zu'); return; }
    if (st._wischOffen && !t.closest('.er-wisch')) { wischZu(); return; }
    const ek = t.closest('[data-einkauf]'); if (ek) { if (AS.einkauf) AS.einkauf.umschalten(ek.dataset.einkauf); AS.ton('erledigt'); neuZeichnen(); return; }
    const w = t.closest('[data-wahl]'); if (w) { const id = w.dataset.wahl; st.auswahl.has(id) ? st.auswahl.delete(id) : st.auswahl.add(id); neuZeichnen(); return; }
    const inf = t.closest('[data-info]'); if (inf) { details(inf.dataset.info); return; }
    if (t.closest('[data-info-edit]')) { const d = eingabenLesen(); if (st.bearbeiten) { const id = st.bearbeiten; speichernOffen(); details(id); } else if (d && d.titel) { speichernOffen(); details(A()[A().length - 1].id); } return; }
    const chip = t.closest('[data-chip]');
    if (chip) {
      const c = chip.dataset.chip;
      if (c === 'datum') datumMenue(chip); if (c === 'zeit') zeitMenue(chip); if (c === 'wdh') wdhMenue(chip); if (c === 'tag') tagFenster();
      if (c === 'dringend') setzen(a => { a.dringend = !a.dringend; if (a.dringend && !a.zeit) { a.faellig = a.faellig || heute(); a.zeit = ZEITEN.map(z => z[0]).find(z => z > Z.jetztHM()) || '21:00'; } });
      if (c === 'flag') setzen(a => a.wichtig = !a.wichtig);
      AS.ton('klick'); return;
    }
    const tip = t.closest('[data-tippen]'); if (tip && !st.auswahl) { speichernOffen(); st.bearbeiten = tip.dataset.tippen; neuZeichnen(); const f = AS.$('#er-in-t', m); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } return; }
    const na = t.closest('[data-neu-ab]'); if (na) { if (st.neu || st.bearbeiten) { speichernOffen(); neuZeichnen(); return; } neuStart(na.dataset.neuAb); return; }
    const b = t.closest('[data-er]'); if (!b) { if (!t.closest('.er-edit, .er-menue') && (st.neu || st.bearbeiten)) { speichernOffen(); neuZeichnen(); } return; }
    const a = b.dataset.er;
    if (a === 'zurueck') { speichernOffen(); st.ansicht = { art: 'start' }; st.auswahl = null; AS.ton('zu'); neuZeichnen(); return; }
    if (a === 'neu') { const v = st.ansicht; if (v.art === 'start') st.ansicht = { art: 'liste', id: standardListe() }; neuStart(v.id === 'heute' ? 'Vormittag' : ''); return; }
    if (a === 'fertig') { speichernOffen(); neuZeichnen(); return; }
    if (a === 'menue') { ansichtMenue(b); return; }
    if (a === 'liste-neu') { listeFenster(null); return; }
    if (a === 'auswahl-aus') { st.auswahl = null; neuZeichnen(); return; }
    if (a === 'sel-fertig' && st.auswahl.size) { const ids = [...st.auswahl]; st.auswahl = null; S.aendern(d => d.erinnerungen.forEach(x => { if (ids.includes(x.id)) { x.erledigt = true; x.erledigtAm = new Date().toISOString(); } }), 'erinnerungen'); AS.ton('erledigt'); return; }
    if (a === 'sel-weg' && st.auswahl.size) { const ids = [...st.auswahl]; st.auswahl = null; AS.mitUndo(`${ids.length} gelöscht`, () => S.aendern(d => { d.erinnerungen = d.erinnerungen.filter(x => !ids.includes(x.id)); }, 'erinnerungen')); return; }
    if (a === 'sel-liste' && st.auswahl.size) { menue(b, L().filter(l => !l.verknuepft).map(l => ({ text: l.name, w: l.id })), p => { const ids = [...st.auswahl]; st.auswahl = null; S.aendern(d => d.erinnerungen.forEach(x => { if (ids.includes(x.id)) x.liste = p.w; }), 'erinnerungen'); }); return; }
  }
  function taste(e) {
    if (e.target.id === 'er-in-t' && e.key === 'Enter') { e.preventDefault(); const war = !!st.neu, ab = st.neu && st.neu._ab; const ok = speichernOffen(); if (war && ok) neuStart(ab); else neuZeichnen(); return; }
    if ((e.target.id === 'er-in-t' || e.target.id === 'er-in-n') && e.key === 'Escape') { st.neu = null; st.bearbeiten = null; neuZeichnen(); return; }
    if (e.target.id === 'er-einkauf-neu' && e.key === 'Enter' && e.target.value.trim()) { AS.einkauf && AS.einkauf.hinzu(e.target.value.trim()); AS.ton('erledigt'); neuZeichnen(); AS.$('#er-einkauf-neu', st.main)?.focus(); return; }
  }
  function eingabeAenderung(e) {
    if (e.target.id === 'er-in-t' && st.neu) {
      clearTimeout(st._lt); const wert = e.target.value;
      st._lt = setTimeout(() => {
        const r = AS.erinnerungLesen(wert), d = st.neu; if (!d) return;
        const vorher = JSON.stringify([d.faellig, d.zeit, d.wdh, d.dringend]);
        if (r.erkannt) { d._gelesen = true; if (r.faellig) d.faellig = r.faellig; if (r.zeit) d.zeit = r.zeit; if (r.wdh) d.wdh = r.wdh; if (r.dringend) d.dringend = true; }
        if (JSON.stringify([d.faellig, d.zeit, d.wdh, d.dringend]) !== vorher) { d.titel = wert; const pos = e.target.selectionStart; neuZeichnen(); const f = AS.$('#er-in-t', st.main); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (x) { } } const c = AS.$$('.er-chip.an', st.main); if (tempo() === 1) c.forEach(x => x.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 300 })); }
      }, 350);
    }
    if (e.target.id === 'er-suche') { st.suche = e.target.value; const q = st.suche.trim(); st.ansicht = q ? { art: 'suche' } : (st.ansicht.art === 'suche' ? { art: 'start' } : st.ansicht); clearTimeout(st._t); st._t = setTimeout(() => { neuZeichnen(); const f = AS.$('#er-suche', st.main); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }, 160); }
  }
  function aenderung(e) {
    if (e.target.id === 'er-foto' && e.target.files[0] && AS.bildSpeichernGross) AS.bildSpeichernGross(e.target.files[0], 1200).then(id => setzen(a => a.foto = id)).catch(() => AS.hinweis('Das Bild konnte nicht gelesen werden.'));
  }

  /* ---------- v0.38: Wischen (nur Finger): rechts erledigt, links Markieren und Löschen ---------- */
  function wischZu() { const z = st._wischOffen; st._wischOffen = null; if (z && z.isConnected) { z.style.setProperty('--dx', '0px'); z.classList.remove('wo'); } }
  function wischen(m) {
    let w = null;
    m.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || st.neu || st.bearbeiten || st.auswahl) return;
      const z = e.target.closest('[data-wz]'); if (!z || e.target.closest('.er-wisch button')) return;
      if (st._wischOffen && st._wischOffen !== z) wischZu();
      w = { z, x: e.clientX, y: e.clientY, an: false, start: z.classList.contains('wo') ? -150 : 0 };
    });
    m.addEventListener('pointermove', e => {
      if (!w) return; const dx = e.clientX - w.x, dy = e.clientY - w.y;
      if (!w.an) { if (Math.abs(dx) < 10) return; if (Math.abs(dy) > Math.abs(dx)) { w = null; return; } w.an = true; w.z.classList.add('zieht'); try { w.z.setPointerCapture(e.pointerId); } catch (x) { } }
      const d = Math.max(-170, Math.min(140, w.start + dx)); w.d = d; w.z.style.setProperty('--dx', d + 'px');
      w.z.classList.toggle('rechts', d > 0); w.z.classList.toggle('bereit', d > 90);
    });
    const ende = () => {
      if (!w) return; const { z, d = 0, an } = w; w = null; if (!an) return;
      z.classList.remove('zieht', 'bereit'); st._klickSperre = true; setTimeout(() => st._klickSperre = false, 50);
      if (d > 90) { z.style.setProperty('--dx', '0px'); abhaken(z.dataset.wz); if (navigator.vibrate) navigator.vibrate(8); return; }
      if (d < -70) { z.style.setProperty('--dx', '-150px'); z.classList.add('wo'); st._wischOffen = z; return; }
      z.style.setProperty('--dx', '0px'); z.classList.remove('wo'); if (st._wischOffen === z) st._wischOffen = null;
    };
    m.addEventListener('pointerup', ende); m.addEventListener('pointercancel', ende);
  }
  /* ---------- v0.38: Später erinnern ---------- */
  function verschieben(id, minuten) {
    const ziel = minuten === 'morgen' ? new Date(Z.plusTage(Z.heute(), 1) + 'T08:00') : new Date(Date.now() + minuten * 60000);
    S.aendern(x => { const a = x.erinnerungen.find(y => y.id === id); if (!a) return; a.faellig = Z.iso(ziel); a.zeit = String(ziel.getHours()).padStart(2, '0') + ':' + String(ziel.getMinutes()).padStart(2, '0'); a.erledigt = false; sync(a); }, 'erinnerungen');
    const a = A().find(y => y.id === id); if (a) AS.hinweis(`Meldet sich wieder: ${datumText(a.faellig)}, ${a.zeit}`);
  }
  AS.erinnerungAktion = function (id, aktion) {
    const a = A().find(y => y.id === id); if (!a) return;
    if (aktion === 'spaeter') { verschieben(id, 10); return; }
    if (aktion === 'erledigt') { S.aendern(x => { const y = x.erinnerungen.find(z => z.id === id); if (!y) return; if (y.wdh && y.wdh.art) { y.faellig = naechster(y.faellig, y.wdh); sync(y); } else { y.erledigt = true; y.erledigtAm = new Date().toISOString(); } }, 'erinnerungen'); AS.hinweis('Erledigt: ' + AS.esc(a.titel)); return; }
    AS.fenster(`<div class="er-sp"><span class="er-sp-i">${AS.i('bell-ringing')}</span><h2 class="disp">${AS.esc(a.titel)}</h2>${a.notiz ? `<p class="mini">${AS.esc(a.notiz)}</p>` : ''}
      <div class="er-sp-k"><button class="btn" data-sp="10">In 10 Min</button><button class="btn" data-sp="60">In 1 Std</button><button class="btn" data-sp="morgen">Morgen 8 Uhr</button><button class="btn voll" data-sp="erledigt">${AS.i('check')}Erledigt</button></div></div>`, (el, zu) => {
      el.classList.add('er-sp-f');
      el.onclick = e => { const b = e.target.closest('[data-sp]'); if (!b) return; const v = b.dataset.sp; zu(); if (v === 'erledigt') AS.erinnerungAktion(id, 'erledigt'); else verschieben(id, v === 'morgen' ? 'morgen' : +v); AS.ton('erledigt'); };
    });
  };
  // Aus einer Mitteilung geöffnet (Adresse ?er=id&a=aktion oder Nachricht vom Service Worker)
  function vonMitteilung(id, aktion) { if (!id) return; const los = () => AS.erinnerungAktion(id, aktion || 'frage'); if (S.d && A()) setTimeout(los, 600); }
  try { const q = new URLSearchParams(location.search); if (q.get('er')) { vonMitteilung(q.get('er'), q.get('a')); history.replaceState(null, '', location.pathname + location.hash); } } catch (x) { }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.typ === 'oeffnen' && d.eid) vonMitteilung(d.eid, d.aktion); });

  /* Für „Kopf frei“: eine Zeile als Erinnerung anlegen (liest Datum, Uhrzeit, Wiederholung) */
  AS.erinnerungNeu = function (text) {
    const r = AS.erinnerungLesen(text); if (!r.titel) return null;
    const a = sync({ id: S.id(), titel: r.titel, notiz: '', liste: standardListe(), faellig: r.faellig || null, zeit: r.zeit || null, dringend: !!r.dringend, wichtig: false, wdh: r.wdh || null, tags: [], foto: null, erledigt: false, erstellt: new Date().toISOString(), teile: [] });
    S.aendern(x => x.erinnerungen.push(a), 'erinnerungen-still'); return a;
  };
  AS.seiten.erinnerungen = {
    render(m) {
      st.main = m; st.abhaken = {};
      if (st.ziel) { st.ansicht = st.ziel; st.ziel = null; } else if (AS.geraet() !== 'handy' && st.ansicht.art === 'start') st.ansicht = { art: 'smart', id: 'heute' };
      render('auf');
      m.onclick = e => { if (st._klickSperre) return; klick(e); }; m.onkeydown = taste; m.oninput = eingabeAenderung; m.onchange = aenderung;
      if (!m._erWisch) { m._erWisch = true; wischen(m); }
    },
    neu: ['erinnerungen', 'alles']
  };
  // Von außen eine Liste öffnen, z. B. aus Heute oder einer Mitteilung
  AS.erinnerungenOeffnen = (art, id) => { st.ziel = { art, id }; location.hash = '#/erinnerungen'; };
})();
