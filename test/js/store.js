/* Datenspeicher
   Speichert alles lokal im Gerät (localStorage).
   Später hängt hier der Supabase-Sync dran (AS.store.sync), ohne dass sich die Seiten ändern müssen. */
window.AS = window.AS || {};

(function () {
  const SCHLUESSEL = 'alltags-studio-v1';
  const ARCHIV_TAGE = 90;

  const KATEGORIEN = [
    { id: 'amt', name: 'Amt', farbe: '#3B8CFF', icon: 'briefcase' },
    { id: 'schule', name: 'Berufsschule', farbe: '#9B8CFF', icon: 'graduation-cap' },
    { id: 'sport', name: 'Sport', farbe: '#5FD39A', icon: 'soccer-ball' },
    { id: 'privat', name: 'Privat', farbe: '#FF9B6A', icon: 'house' },
    { id: 'geb', name: 'Geburtstag', farbe: '#FF6FB0', icon: 'cake' },
    { id: 'fcm', name: 'FCM', farbe: '#4FD1E8', icon: 'soccer-ball' }
  ];

  const STANDARD = () => ({
    version: 1,
    profil: { name: 'Rafa' },
    einstellungen: {
      sounds: true,
      sbEingeklappt: false,
      wenigBewegung: false,
      weihnachten: { modus: 'auto', akzent: 'gold', ausschnitt: 'baum' }, // auto: 1. Dezember bis 6. Januar
      begruessungAm: '',
      wetter: null, // { lat, lon, ort }
      claude: { key: '', modell: 'claude-haiku-5-5', limit: 200, zaehler: { datum: '', anzahl: 0 } },
      gehirn: 'auto', openaiModell: 'gpt-4o-mini', // auto = Claude, wenn Schlüssel da, sonst OpenAI
      gesehen: {},   // je Seite die Kennungen, die du schon gesehen hast (für die Zähler)
      budget: { limit: 5, monat: '', claude: 0, stimme: 0 }, // alt (bis v0.23), nur noch zum Umziehen
      guthaben: { claude: { betrag: 5, waehrung: '€', seit: '', lokalUsd: 0 }, openai: { betrag: 5, waehrung: '€', seit: '', lokalUsd: 0 } }, // aufgeladenes Guthaben je Anbieter
      figur: { an: true, groesse: 'mittel', momente: { begruessung: true, zuhoeren: true, denken: true, erledigt: true, abend: true } },
      stimme: { an: true, key: '', modell: 'gpt-4o-mini-tts', stimme: 'marin', art: 'locker', tempo: 1, begruessungVorlesen: false, anbieter: 'openai', el: { key: '', stimme: '', stimmeName: '', modell: 'eleven_flash_v2_5', stimmen: [], preis: '', stabil: 0.45, stil: 0.15 } },
      mitteilungen: { an: false, termine: true, vorlauf: 15, aufgaben: true, geburtstage: true, vertraege: true, schule: true, reisen: true, gewohnheiten: true, gewohnheitenZeit: '20:00', aufgabenZeit: '08:00', ruhe: { an: true, von: '22:00', bis: '07:00' } },
      bedienung: { kuerzel: true, wischen: true, haptik: true }
    },
    bibliothek: { schriften: [], icons: [] },
    widgetGroesse: { pc: {}, tablet: {}, handy: {} },
    nox: { meldet: true, versteckt: false, weckwort: false, vorlesen: true, text: false, openaiHoeren: true, briefing: true, woche: true, muster: true, gedaechtnis: [], verlauf: [], abgelehnt: [], briefingAm: '' },  // eigene Dateien liegen im Dateispeicher
    kategorien: KATEGORIEN,
    termine: [],    // { id, titel, datum:'JJJJ-MM-TT', bis:'JJJJ-MM-TT' (mehrtägig), start:'HH:MM', ende:'HH:MM', kat }
    tagLabels: [],  // { id, von, bis, art:'schule'|'amt'|'frei', text } manuelle Tagesbeschriftung im Kalender
    aufgaben: [],   // { id, titel, faellig:'JJJJ-MM-TT'|null, spalte:'heute'|'woche'|'spaeter', erledigt, erledigtAm }
    // Seite Erinnerungen (seit v0.35, ab v0.36 getrennt von den Aufgaben). „Einkäufe“ zeigt die Einkaufsliste aus Essen.
    symbole: {},       // v0.37: aus dem Symbol-Paket gewählte Symbole (Name → SVG)
    erinnerungen: [],  // { id, titel, notiz, liste, faellig, zeit, erinnerung:{datum,zeit}, dringend, wichtig, wdh, tags, foto, erledigt, erledigtAm, erstellt }
    erinnerungsListen: [
      { id: 'erinnerungen', name: 'Erinnerungen', farbe: '#3B8CFF', icon: 'list-bullets', fest: true },
      { id: 'einkaeufe', name: 'Einkäufe', farbe: '#43C463', icon: 'shopping-cart', fest: true, verknuepft: 'essen' }
    ],
    geburtstage: [],// { id, name, tag:'MM-TT', jahr:null|JJJJ, gruppe }
    journal: {},    // { 'JJJJ-MM-TT': { liter:{ wasser:1.25 } } }  (früher getraenke:{ wasser:2 } in Gläsern)
    getraenke: [
      { id: 'wasser', name: 'Wasser', icon: 'drop', farbe: '#4FD1E8', ziel: 2 },
      { id: 'spezi', name: 'Spezi', icon: 'pint-glass', farbe: '#FF9B6A' },
      { id: 'kaffee', name: 'Kaffee', icon: 'coffee', farbe: '#C08A5B' }
    ],
    journalBereiche: [
      { id: 'stimmung', typ: 'stimmung', name: 'Stimmung', icon: 'sparkle', breit: 1 },
      { id: 'energie', typ: 'regler', name: 'Energie', icon: 'lightning' },
      { id: 'schlaf', typ: 'schlaf', name: 'Schlaf', icon: 'moon' },
      { id: 'stress', typ: 'regler', name: 'Stress', icon: 'warning', umgekehrt: 1 },
      { id: 'getraenke', typ: 'getraenke', name: 'Getränke', icon: 'drop' },
      { id: 'bewegung', typ: 'auswahl', name: 'Bewegung', icon: 'barbell', optionen: ['Training', 'Spiel', 'Laufen', 'Spazieren', 'Fitness', 'Rad'] },
      { id: 'essen', typ: 'auswahl', name: 'Essen', icon: 'fork-knife', optionen: ['Selbst gekocht', 'Kantine', 'Ausgewogen', 'Fast Food', 'Süßes'] },
      { id: 'bildschirm', typ: 'zahl', name: 'Bildschirmzeit', icon: 'clock', einheit: 'Std', schritt: 0.5 },
      { id: 'wetter', typ: 'einzeln', name: 'Wetter', icon: 'cloud-sun', optionen: ['Sonnig', 'Bewölkt', 'Regen', 'Schnee', 'Nebel'] },
      { id: 'mitwem', typ: 'auswahl', name: 'Mit wem', icon: 'users', optionen: ['Familie', 'Freunde', 'Team', 'Kollegen', 'Allein'] },
      { id: 'gemacht', typ: 'auswahl', name: 'Was gemacht', icon: 'check-square', breit: 1, optionen: ['Arbeit', 'Berufsschule', 'Edit', 'Website', 'Zocken', 'Lernen', 'Ausgehen', 'Serie'] },
      { id: 'satz', typ: 'text', name: 'Satz zum Tag', icon: 'note', breit: 1 }
    ],
    ausbildung: {
      beruf: 'Verwaltungsfachangestellter', start: '', ende: '', zwischen: '', abschluss: '',
      stationen: [],   // { id, name, bereich, von, bis, person, rolle, telefon, mail, raum, zeiten, notiz, dateien:[{id,name,typ,groesse}] }
      bloecke: [],     // { id, name, von, bis }
      faecher: [],     // { id, name, farbe }
      noten: [],       // { id, fach, note, gewicht, art, datum }
      pruefungen: [],  // { id, titel, datum, fach }
      plan: { zeiten: [['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']], zellen: {} }
    },
    sport: {
      verein: { name: 'SV Kaiserpfalz', kurz: 'SVK', farbe: '#5FD39A', suche: '', liga: '', platz: '', punkte: '', spieleTab: '', widget: '', widgetTyp: 'table', widgets: [], tabelle: [], tabelleAm: '' },
      fan: { name: '1. FC Magdeburg', kurz: 'FCM', farbe: '#4FD1E8', suche: 'Magdeburg', liga: 'bl2', auto: true },
      spiele: [],      // eigener Verein: { id, datum, zeit, gegner, heim, tore, gegentoreTeam, gespielt, gk:{ gegentore, paraden, elfer, zuNull, notiz } }
      trainingsExtra: 0,
      fanCache: null   // { zeit, spiele:[], tabelle:[], fehler }
    },
    essen: {
      auto: true,
      plan: {},        // { 'JJJJ-MM-TT': { frueh:{ rezept|text }, mittag:{…}, abend:{…} } }
      rezepte: [],     // { id, name, icon, farbe, dauer, portionen, fav, zutaten:[{name,menge,einheit,kat,da}], schritte:[{text,min}], notiz }
      laeden: [
        { id: 'super', name: 'Supermarkt', icon: 'storefront', farbe: '#3B8CFF' },
        { id: 'baecker', name: 'Bäcker', icon: 'bread', farbe: '#FFB86A' },
        { id: 'drogerie', name: 'Drogerie', icon: 'drop-half', farbe: '#FF6FB0' }
      ],
      kategorien: [
        { id: 'obst', name: 'Obst & Gemüse', icon: 'carrot', laden: 'super' },
        { id: 'kuehl', name: 'Kühlregal', icon: 'cheese', laden: 'super' },
        { id: 'vorrat', name: 'Vorrat', icon: 'basket', laden: 'super' },
        { id: 'tk', name: 'Tiefkühl', icon: 'snowflake', laden: 'super' },
        { id: 'getraenke', name: 'Getränke', icon: 'pint-glass', laden: 'super' },
        { id: 'brot', name: 'Brot & Backwaren', icon: 'bread', laden: 'baecker' },
        { id: 'haushalt', name: 'Haushalt', icon: 'broom', laden: 'drogerie' },
        { id: 'pflege', name: 'Pflege', icon: 'drop-half', laden: 'drogerie' },
        { id: 'sonst', name: 'Sonstiges', icon: 'tag', laden: 'super' }
      ],
      liste: [],       // { id, name, einheit, kat, erledigt, anteile:[{ key, menge, rezept }] }
      gelernt: {}      // Name → Kategorie, damit die App sich merkt, wo du etwas einsortierst
    },
    ideen: {
      ansicht: 'wand',
      themen: [
        { id: 'web', name: 'Website', farbe: '#3B8CFF', icon: 'globe' },
        { id: 'edit', name: 'Edits', farbe: '#9B8CFF', icon: 'video-camera' },
        { id: 'stk', name: 'Aufkleber', farbe: '#5FD39A', icon: 'sticker' },
        { id: 'des', name: 'Design', farbe: '#FF6FB0', icon: 'palette' },
        { id: 'son', name: 'Sonstiges', farbe: '#FFD36A', icon: 'lightbulb' }
      ],
      karten: []       // { id, typ:'text'|'bild'|'link'|'farben'|'sprache', titel, text, url, farben:[], bild, thema, pin, datum, r, aufgabe }
    },
    gewohnheiten: { liste: [], log: {} },  // liste: { id, name, icon, farbe, tage:[0-6] (leer = täglich), seit }; log: { 'JJJJ-MM-TT': [ids] }
    vertraege: { liste: [] },  // { id, name, icon, betrag, intervall, kuendigenBis, vertragsende, monatlichKuendbar, gekuendigt, behalten, notiz }
    geld: { einnahmen: [], ausgaben: [], sparziele: [] },  // einnahmen { id, name, betrag, intervall } · ausgaben { id, datum, betrag, text, kat } · sparziele { id, name, ziel, stand, farbe }
    kreativ: { karten: [], mood: [] },  // karten { id, titel, art:'edit'|'aufkleber'|'sonst', stufe:'idee'|'arbeit'|'fertig'|'online', fortschritt, song, notiz, datum, bild, link }
    website: { lernpfad: null, aufgaben: [], inspo: [] },
    urlaub: { reisen: [] },  // { id, name, von, bis, budget, ausgaben:[{id,text,betrag}], pack:[{id,text,da}], ideen:[{id,text,erledigt}], notiz }
    pruefung: { themen: [], karten: [] },  // themen: { id, name, bereich, stand:'nein'|'unsicher'|'ja' } · karten: { id, thema, frage, antwort, kiste:1-4, faellig }
    geschenke: {
      anlaesse: [{ id: 'geb', name: 'Geburtstage', typ: 'geb', datum: '', budget: 0, standard: 0, budgets: {}, personen: [], farbe: '#FF6FB0' }],
      aktiv: 'geb',
      personen: []     // Personen ohne Geburtstag: { id, name, geschenke:[] }; Ideen von Geburtstags-Personen liegen in geburtstage[].geschenke
    },
    projekte: {
      karten: []       // { id, titel, farbe, status:'idee'|'laeuft'|'pause'|'fertig', deadline, schritte:[{id,text,erledigt,am}], material:[{id,text,da}], ideen:[kartenIds], notiz, erstellt, fertigAm }
    },
    aussehen: { look: 'mitternacht', akzent: '', blur: 30, milch: 10, ecken: 26, schrift: 'schmal', hg: { standard: { typ: 'look' }, seiten: {} } },
    seiten: { reihenfolge: {}, aus: [] },
    notiz: '',
    archiv: [],     // { id, quelle, titel, info, am:'JJJJ-MM-TT', daten }
    widgets: {
      pc: ['zeitleiste', 'termine', 'aufgaben', 'kopffrei', 'gewohnheiten', 'tage', 'wetter', 'geburtstag'],
      tablet: ['zeitleiste', 'termine', 'aufgaben', 'kopffrei', 'gewohnheiten', 'tage', 'wetter', 'geburtstag'],
      handy: ['zeitleiste', 'termine', 'aufgaben', 'kopffrei', 'gewohnheiten', 'tage', 'wetter', 'geburtstag']
    }
  });

  let speicherOk = true;
  function lesen() {
    try { const t = localStorage.getItem(SCHLUESSEL); return t ? JSON.parse(t) : null; }
    catch (e) { speicherOk = false; return null; }
  }
  function schreiben(d) {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(d)); }
    catch (e) { speicherOk = false; }
  }
  function mischen(basis, neu) {
    for (const k in basis) {
      if (neu[k] === undefined) neu[k] = basis[k];
      else if (basis[k] && typeof basis[k] === 'object' && !Array.isArray(basis[k])) mischen(basis[k], neu[k]);
    }
    return neu;
  }

  const hoerer = {};
  let daten = mischen(STANDARD(), lesen() || {});
  // v0.28: Sport-Widget wird zum Gewohnheiten-Widget
  if (daten.widgets && !daten.widgetsV28) { ['pc', 'tablet', 'handy'].forEach(g => { let l = (daten.widgets[g] || []).filter(x => x !== 'spiel'); if (!l.includes('gewohnheiten')) { const i = l.indexOf('aufgaben'); l.splice(i >= 0 ? i + 1 : l.length, 0, 'gewohnheiten'); } daten.widgets[g] = l; }); daten.widgetsV28 = true; }
  // v0.35: Aufgaben werden zur Liste „Aufgaben“ in Erinnerungen. Datum bleibt, „heute“ ohne Datum bekommt heute,
  // eine gesetzte Erinnerung liefert die Uhrzeit, „wichtig“ wird zu „markiert“.
  if (!daten.erinnerungenV35) {
    if (!daten.erinnerungsListen) daten.erinnerungsListen = STANDARD().erinnerungsListen;
    const h = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    (daten.aufgaben || []).forEach(a => {
      if (!a.liste) a.liste = 'aufgaben';
      if (!a.faellig && a.spalte === 'heute' && !a.erledigt) a.faellig = h;
      if (!a.zeit && a.erinnerung && typeof a.erinnerung === 'object' && a.erinnerung.zeit) { a.zeit = a.erinnerung.zeit; if (!a.faellig) a.faellig = a.erinnerung.datum; }
      if (!a.erstellt) a.erstellt = new Date().toISOString();
    });
    daten.erinnerungenV35 = true;
  }
  // v0.36: Erinnerungen und Aufgaben wieder getrennt. Was in v0.35 in einer anderen Liste als „Aufgaben“ angelegt wurde,
  // zieht in die eigenen Erinnerungen um; die Liste „Aufgaben“ verschwindet aus den Erinnerungen.
  if (!daten.erinnerungenV36) {
    daten.erinnerungen = daten.erinnerungen || [];
    const weg = (daten.aufgaben || []).filter(a => a.liste && a.liste !== 'aufgaben');
    weg.forEach(a => daten.erinnerungen.push(a));
    daten.aufgaben = (daten.aufgaben || []).filter(a => !(a.liste && a.liste !== 'aufgaben'));
    daten.erinnerungsListen = (daten.erinnerungsListen || []).filter(l => l.id !== 'aufgaben');
    daten.erinnerungenV36 = true;
  }
  // v0.39: Wetter darf mehrfach gewählt werden (wechselhafte Tage). Gespeicherte Einzelwerte werden zu Listen.
  if (!daten.journalV39) {
    const w = (daten.journalBereiche || []).find(b => b.id === 'wetter');
    if (w && w.typ === 'einzeln') { w.typ = 'auswahl'; Object.values(daten.journal || {}).forEach(e => { if (e && typeof e.wetter === 'string') e.wetter = [e.wetter]; }); }
    daten.journalV39 = true;
  }
  // v0.37: Eigene Farben, zuletzt benutzte Symbole, Sticker für Amt, Schule und Sport
  if (!daten.kategorienV37) {
    daten.symbole = daten.symbole || {};
    if (daten.einstellungen) { daten.einstellungen.eigeneFarben = daten.einstellungen.eigeneFarben || []; daten.einstellungen.symbolZuletzt = daten.einstellungen.symbolZuletzt || []; }
    const st = { schule: 'stift', amt: 'karton', sport: 'ball' };
    (daten.kategorien || []).forEach(k => { if (st[k.id] && k.sticker === undefined) k.sticker = st[k.id]; });
    daten.kategorienV37 = true;
  }
  // v0.43: neue Widgets „Geld heute“ (nach Aufgaben) und „Jahresziele“ (nach Gewohnheiten)
  if (daten.widgets && !daten.widgetsV43) {
    ['pc', 'tablet', 'handy'].forEach(g => { const l = daten.widgets[g]; if (!Array.isArray(l)) return;
      if (!l.includes('geldheute')) { const i = l.indexOf('aufgaben'); l.splice(i >= 0 ? i + 1 : l.length, 0, 'geldheute'); }
      if (!l.includes('ziele')) { const i = l.indexOf('gewohnheiten'); l.splice(i >= 0 ? i + 1 : l.length, 0, 'ziele'); } });
    daten.widgetsV43 = true;
  }
  // v0.32: Heute neu geordnet. Tagesablauf zuerst, dann Termine, Aufgaben, Notiz, danach der Rest; Adventskalender ans Ende.
  // Getränke und Woche in 3D kommen von der Seite (lassen sich unter „Bearbeiten“ wieder hinzufügen).
  if (daten.widgets && !daten.widgetsV32) {
    const vorne = ['zeitleiste', 'termine', 'aufgaben', 'notiz'], mitte = ['gewohnheiten', 'tage', 'wetter', 'geburtstag', 'fotos'], hinten = ['advent'], raus = ['getraenke', 'woche3d'];
    ['pc', 'tablet', 'handy'].forEach(g => {
      const alt = (daten.widgets[g] || []).filter(x => !raus.includes(x));
      const l = vorne.filter(x => x === 'zeitleiste' || alt.includes(x));
      mitte.forEach(x => { if (alt.includes(x)) l.push(x); });
      alt.forEach(x => { if (!l.includes(x) && !hinten.includes(x)) l.push(x); });
      hinten.forEach(x => { if (alt.includes(x)) l.push(x); });
      daten.widgets[g] = l;
      // „Nächste Tage“ über die ganze Breite, eigene Größe dafür zurücksetzen
      if (daten.widgetGroesse && daten.widgetGroesse[g]) { delete daten.widgetGroesse[g].tage; delete daten.widgetGroesse[g].zeitleiste; }
    });
    daten.widgetsV32 = true;
  }
  // v0.48: Doppelte Widgets sind raus. Altes Getränke-Widget und Notiz werden an derselben Stelle durch „Getränke“ mit Gläsern und „Kopf frei“ ersetzt.
  // Läuft auch nach jedem Abgleich, falls ein Gerät mit älterer Version die alten Namen zurückschickt.
  const WIDGET_NEU = { getraenke: 'wasser', notiz: 'kopffrei', woche3d: null };
  function widgetsAufraeumen(d) {
    ['pc', 'tablet', 'handy'].forEach(g => {
      const l = d.widgets && d.widgets[g]; if (!Array.isArray(l) || !l.some(x => x in WIDGET_NEU)) return;
      d.widgets[g] = l.map(x => x in WIDGET_NEU ? (l.includes(WIDGET_NEU[x]) ? null : WIDGET_NEU[x]) : x).filter((x, i, a) => x && a.indexOf(x) === i);
      const gr = d.widgetGroesse && d.widgetGroesse[g]; if (gr) Object.keys(WIDGET_NEU).forEach(k => { delete gr[k]; });
    });
    return d;
  }
  widgetsAufraeumen(daten);
  let speicherTimer = null;

  const store = {
    get d() { return daten; },
    get speicherOk() { return speicherOk; },
    kat(id) { const l = daten.kategorien || []; return l.find(k => k.id === id) || l[0] || { id: '', name: 'Allgemein', farbe: '#8A9BB8', icon: 'tag' }; }, // nie undefined, auch ohne Kategorien
    id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },

    /* Ändern: store.aendern(d => { d.aufgaben.push(...) }, 'aufgaben') */
    aendern(fn, bereich) {
      fn(daten);
      clearTimeout(speicherTimer);
      speicherTimer = setTimeout(() => schreiben(daten), 150);
      store.melden(bereich || 'alles');
      if (store.sync) store.sync(bereich);
    },
    /* Änderungen von außen (Sync): speichern und neu zeichnen, ohne wieder hochzuladen */
    vonAussen(fn) { const vorher = JSON.stringify(daten); fn(daten); if (AS.getraenkeUmrechnen) AS.getraenkeUmrechnen(daten); daten = widgetsAufraeumen(mischen(STANDARD(), daten)); if (JSON.stringify(daten) === vorher) return; schreiben(daten); store.melden('alles'); },
    an(bereich, fn) { (hoerer[bereich] = hoerer[bereich] || []).push(fn); },
    melden(bereich) {
      (hoerer[bereich] || []).forEach(f => f());
      if (bereich !== 'alles') (hoerer.alles || []).forEach(f => f());
    },

    ins_archiv(quelle, titel, info, daten_) {
      daten.archiv.unshift({ id: store.id(), quelle, titel, info, am: AS.zeit.heute(), daten: daten_ });
    },
    archiv_aufraeumen() {
      const grenze = AS.zeit.plusTage(AS.zeit.heute(), -ARCHIV_TAGE);
      const vorher = daten.archiv.length;
      daten.archiv = daten.archiv.filter(e => e.am >= grenze);
      if (daten.archiv.length !== vorher) schreiben(daten);
    },

    /* v0.48: Die Seite „Website“ gibt es nicht mehr. Eigene Einträge ziehen einmalig als Projekt „Meine Website“ um,
       Inspirationen als Ideen mit Thema Website. Feste IDs, damit zwei Geräte nichts doppelt anlegen. d.website selbst bleibt als Reserve liegen. */
    websiteUmziehen() {
      const w = daten.website || {}, auf = w.aufgaben || [], insp = w.inspo || [], lp = w.lernpfad || [];
      if (daten.websiteV48 || !(auf.length || insp.length || lp.length || w.url)) return false;
      store.aendern(d => {
        const heute = AS.zeit.heute(), schritt = (x, ok) => ({ id: 'w48-' + x.id, text: x.text, erledigt: !!ok, am: ok ? heute : '' });
        const ideen = insp.map(x => ({ id: 'w48-' + x.id, typ: x.typ === 'bild' ? 'bild' : 'link', titel: x.notiz || 'Inspiration', text: '', url: x.typ === 'bild' ? '' : x.wert, bild: x.typ === 'bild' ? x.wert : '', datum: heute, pin: false, r: 0, thema: (d.ideen.themen || []).some(t => t.id === 'web') ? 'web' : 'son', projekt: 'w48' }));
        ideen.forEach(k => { if (!d.ideen.karten.some(x => x.id === k.id)) d.ideen.karten.push(k); });
        if (!d.projekte.karten.some(p => p.id === 'w48')) d.projekte.karten.unshift({ id: 'w48', titel: 'Meine Website', farbe: '#7B8CFF', status: 'laeuft', deadline: '', schritte: [...auf.map(x => schritt(x, x.status === 'fertig')), ...lp.map(x => schritt({ id: x.id, text: 'Lernen: ' + x.text }, x.erledigt))], material: [], ideen: ideen.map(k => k.id), notiz: w.url ? 'Adresse: ' + w.url : '', erstellt: heute, fertigAm: '' });
        d.websiteV48 = true;
      }, 'alles');
      return true;
    },

    exportieren() { return JSON.stringify(daten, null, 2); },
    importieren(text) {
      const neu = JSON.parse(text);
      daten = widgetsAufraeumen(mischen(STANDARD(), neu));
      schreiben(daten);
      store.melden('alles');
    },
    alles_loeschen() {
      daten = STANDARD();
      schreiben(daten);
      store.melden('alles');
    },
    sync: null
  };

  AS.store = store;
})();
