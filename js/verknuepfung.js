/* Seiten arbeiten zusammen
   · Verknüpfungen: Einträge zeigen, wozu sie gehören („Lernen: Klassenarbeit“ → Berufsschule, Geschenk → Person).
     Ein Tipp darauf öffnet die passende Seite und hebt den Eintrag hervor.
   · Suche über alles: Termine, Aufgaben, Geburtstage, Geschenke, Fächer, Noten, Ideen, Projekte, Rezepte, Einkauf, Spiele, Journal. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const TYP = {
    schultermin: { seite: 'ausbildung', icon: 'exam', farbe: '#9B8CFF', name: 'Berufsschule' },
    fach: { seite: 'ausbildung', icon: 'books', farbe: '#9B8CFF', name: 'Fach' },
    gperson: { seite: 'geschenkideen', icon: 'gift', farbe: '#FF9B6A', name: 'Geschenkideen' },
    geschenk: { seite: 'geschenkideen', icon: 'gift', farbe: '#FF9B6A', name: 'Geschenk' },
    person: { seite: 'geburtstage', icon: 'cake', farbe: '#FF6FB0', name: 'Geburtstag' },
    spiel: { seite: 'sport', icon: 'soccer-ball', farbe: '#5FD39A', name: 'Spiel' },
    termin: { seite: 'kalender', icon: 'calendar-blank', farbe: '#4FD1E8', name: 'Termin' },
    aufgabe: { seite: 'aufgaben', icon: 'check-square', farbe: '#3B8CFF', name: 'Aufgabe' },
    rezept: { seite: 'essen', icon: 'cooking-pot', farbe: '#F2C14E', name: 'Rezept' },
    idee: { seite: 'ideen', icon: 'lightbulb', farbe: '#FFD45C', name: 'Idee' },
    projekt: { seite: 'projekte', icon: 'kanban', farbe: '#7B8CFF', name: 'Projekt' },
    journal: { seite: 'journal', icon: 'note-pencil', farbe: '#B57BFF', name: 'Journal' },
    einkauf: { seite: 'essen', icon: 'shopping-cart', farbe: '#5FD39A', name: 'Einkauf' },
    vertrag: { seite: 'vertraege', icon: 'file-text', farbe: '#4FD1E8', name: 'Vertrag' },
    reise: { seite: 'urlaub', icon: 'airplane', farbe: '#FF9B6A', name: 'Reise' },
    kreativ: { seite: 'kreativ', icon: 'palette', farbe: '#FF6FB0', name: 'Kreativ-Studio' },
    thema: { seite: 'pruefung', icon: 'exam', farbe: '#FFD36A', name: 'Prüfungsthema' },
    ausgabe: { seite: 'geld', icon: 'chart-line-up', farbe: '#5FD39A', name: 'Ausgabe' },
    sparziel: { seite: 'geld', icon: 'target', farbe: '#5FD39A', name: 'Sparziel' },
    gewohnheit: { seite: 'heute', icon: 'target', farbe: '#4FD1E8', name: 'Gewohnheit' }
  };
  AS.bezugChip = (b, text) => { if (!b || !TYP[b.typ]) return ''; const t = TYP[b.typ]; return `<button class="bezug" data-bezug="${b.typ}|${AS.esc(b.id)}" style="--c:${t.farbe}" title="Öffnen: ${AS.esc(t.name)}">${AS.i(t.icon)}<span>${AS.esc(text || b.titel || t.name)}</span></button>`; };

  function hervorheben(sel, versuche = 8) {
    const el = document.querySelector(sel);
    if (!el) { if (versuche > 0) setTimeout(() => hervorheben(sel, versuche - 1), 160); return; }
    el.scrollIntoView({ block: 'center', behavior: S.d.einstellungen.wenigBewegung ? 'auto' : 'smooth' });
    el.classList.remove('gefunden'); void el.offsetWidth; el.classList.add('gefunden'); setTimeout(() => el.classList.remove('gefunden'), 2600);
  }
  function geschenkPerson(id) { if (!AS.geschenke) return null; return AS.geschenke.personen().find(p => AS.geschenke.ideenVon(p.id).some(x => x.id === id)); }
  AS.bezugOeffnen = function (typ, id, datum) {
    const t = TYP[typ]; if (!t) return;
    document.querySelectorAll('.schleier').forEach(s => s.remove());
    if ((typ === 'schultermin' || typ === 'fach') && AS.schule) AS.schule.oeffnen(typ, id);
    if (typ === 'gperson') AS.geschenkePerson = id;
    if (typ === 'geschenk') { const p = geschenkPerson(id); if (p) AS.geschenkePerson = p.id; }
    if (typ === 'termin' && AS.kalenderZeigen) { AS.kalenderZeigen({ ansicht: 'monat', datum: datum || (S.d.termine.find(x => x.id === id) || {}).datum || Z.heute() }); setTimeout(() => hervorheben(`[data-tid="${id}"]`), 500); return; }
    const ziel = '#/' + t.seite;
    if (location.hash !== ziel) location.hash = ziel; else if (AS.stillNeu) { AS.stillNeu('bezug'); }
    const sel = typ === 'vertrag' ? `[data-vid="${id}"]` : typ === 'kreativ' ? `[data-kk="${id}"]` : typ === 'ausgabe' ? `[data-aus="${id}"]` : typ === 'sparziel' ? `[data-ziel="${id}"]` : typ === 'reise' ? `[data-reise="${id}"]` : typ === 'gewohnheit' ? `[data-gw-id="${id}"]` : typ === 'aufgabe' ? `[data-aid="${id}"]` : typ === 'person' ? `[data-person="${id}"]` : typ === 'geschenk' ? `[data-idee="${id}"]` : typ === 'idee' ? `[data-kid="${id}"],[data-karte="${id}"]` : typ === 'spiel' ? `[data-spiel="${id}"]` : typ === 'gperson' ? '.gs-panel' : `[data-bezug-ziel="${typ}|${id}"]`;
    setTimeout(() => hervorheben(sel), 450);
  };
  // Klick auf eine Verknüpfung: nur öffnen, nicht die Karte darunter bearbeiten
  document.addEventListener('click', e => { const b = e.target.closest('[data-bezug]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const [typ, ...rest] = b.dataset.bezug.split('|'); AS.ton && AS.ton('klick'); AS.bezugOeffnen(typ, rest.join('|')); }, true);

  // Kalender: Schultermine öffnen direkt den Berufsschul-Tab
  if (AS.virtuellZiel) { const alt = AS.virtuellZiel; AS.virtuellZiel = id => { if (/^v-p-/.test(id) && AS.schule) AS.schule.oeffnen('schultermin', id.slice(4)); else if (/^v-(zw|ab|b-)/.test(id) && AS.schule) AS.schule.oeffnen(); return alt(id); }; }

  /* ---------- Geschenk-Stand für Geburtstage (Heute, Nox) ---------- */
  AS.geschenkStand = function (g) {
    if (!g || g.beziehung === 'Ich') return null;
    const l = g.geschenke || [], st = AS.geschenke ? AS.geschenke.statusVon : (x => x.besorgt ? 'gekauft' : 'idee');
    const besorgt = l.filter(x => st(x) !== 'idee').length;
    return { ideen: l.length, besorgt, text: besorgt ? `Geschenk besorgt${besorgt > 1 ? ' (' + besorgt + ')' : ''}` : l.length ? `${l.length} Idee${l.length > 1 ? 'n' : ''}, noch nichts besorgt` : 'Noch keine Geschenkidee' };
  };

  /* ---------- Suche über alles ---------- */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
  const kurz = iso => { const n = Z.tageBis(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : Z.kurz(iso); };
  AS.sucheAlles = function (q, max = 12) {
    q = norm(q.replace(/#\S+/g, '').trim()); if (q.length < 2) return [];
    const d = S.d, h = Z.heute(), r = [], hat = s => norm(s).includes(q);
    const push = (o, rang) => r.push(Object.assign({ rang }, o));
    d.termine.forEach(x => { if (hat(x.titel)) push({ typ: 'termin', id: x.id, datum: x.wdh ? h : x.datum, titel: x.titel, info: x.wdh ? AS.wdhText(x.wdh) : kurz(x.datum) + (x.start ? ', ' + x.start : '') }, x.datum >= h ? 1 : 3); });
    d.aufgaben.forEach(x => { if (hat(x.titel) || hat(x.notiz)) push({ typ: 'aufgabe', id: x.id, titel: x.titel, info: x.erledigt ? 'erledigt' : x.faellig ? 'fällig ' + kurz(x.faellig) : 'Aufgabe' }, x.erledigt ? 4 : 1); });
    d.geburtstage.forEach(x => { if (hat(x.name)) { const n = AS.naechsterGeburtstag(x); push({ typ: 'person', id: x.id, titel: x.name, info: 'Geburtstag ' + (n.tage === 0 ? 'heute' : 'in ' + n.tage + ' Tagen') }, 2); } });
    if (AS.geschenke) AS.geschenke.personen().forEach(p => AS.geschenke.ideenVon(p.id).forEach(x => { if (hat(x.text) || hat(x.notiz)) push({ typ: 'geschenk', id: x.id, titel: x.text, info: 'Geschenk für ' + p.name + (x.preis ? ' · ' + x.preis.toLocaleString('de-DE') + ' €' : '') }, 2); }));
    const A = d.ausbildung; if (A) {
      A.faecher.forEach(f => { if (hat(f.name) || hat(f.lehrer)) { const s = AS.schule && AS.schule.schnitt(f.id); push({ typ: 'fach', id: f.id, titel: f.name, info: 'Fach' + (s != null ? ' · Schnitt ' + s.toFixed(1).replace('.', ',') : '') }, 2); } });
      A.pruefungen.forEach(p => { if (hat(p.titel)) push({ typ: 'schultermin', id: p.id, titel: p.titel, info: kurz(p.datum) + (p.zeit ? ', ' + p.zeit : '') }, p.datum >= h ? 1 : 3); });
      (A.stationen || []).forEach(s => { if (hat(s.name) || hat(s.person) || hat(s.bereich)) push({ typ: 'station', id: s.id, titel: s.name, info: 'Station' + (s.person ? ' · ' + s.person : ''), seite: 'ausbildung' }, 3); });
    }
    ((d.ideen || {}).karten || []).forEach(k => { if (hat(k.titel) || hat(k.text)) push({ typ: 'idee', id: k.id, titel: k.titel || (k.text || '').slice(0, 40), info: 'Idee' }, 3); });
    ((d.projekte || {}).karten || []).forEach(k => { if (hat(k.titel) || (k.schritte || []).some(s => hat(s.text))) push({ typ: 'projekt', id: k.id, titel: k.titel, info: 'Projekt' }, 3); });
    ((d.essen || {}).rezepte || []).forEach(k => { if (hat(k.name) || (k.zutaten || []).some(z => hat(z.name))) push({ typ: 'rezept', id: k.id, titel: k.name, info: 'Rezept' }, 3); });
    ((d.essen || {}).liste || []).forEach(x => { if (!x.erledigt && hat(x.name)) push({ typ: 'einkauf', id: x.id, titel: x.name, info: 'auf der Einkaufsliste' }, 2); });
    Object.entries(d.journal || {}).forEach(([tag, e]) => { if (e && e.satz && hat(e.satz)) push({ typ: 'journal', id: tag, titel: '„' + e.satz.slice(0, 50) + '“', info: 'Journal ' + Z.kurz(tag) }, 4); });
    ((d.vertraege || {}).liste || []).forEach(v => { if (hat(v.name) || hat(v.notiz)) push({ typ: 'vertrag', id: v.id, titel: v.name, info: AS.euro(v.betrag, 2) + (v.kuendigenBis ? ' · kündigen bis ' + Z.kurz(v.kuendigenBis) : '') }, 2); });
    ((d.urlaub || {}).reisen || []).forEach(x => { if (hat(x.name) || (x.ideen || []).some(i => hat(i.text))) push({ typ: 'reise', id: x.id, titel: x.name, info: x.von ? 'Reise ' + kurz(x.von) : 'Reise' }, 2); });
    ((d.kreativ || {}).karten || []).forEach(x => { if (hat(x.titel) || hat(x.song) || hat(x.notiz)) push({ typ: 'kreativ', id: x.id, titel: x.titel, info: (x.art === 'aufkleber' ? 'Aufkleber' : x.art === 'edit' ? 'Edit' : 'Kreativ') }, 3); });
    (AS.pruefungThemen ? AS.pruefungThemen() : ((d.pruefung || {}).themen || [])).forEach(x => { if (hat(x.name)) push({ typ: 'thema', id: x.id, titel: x.name, info: 'Prüfungsthema · ' + ({ ja: 'kann ich', unsicher: 'unsicher', nein: 'noch nicht' })[x.stand || 'nein'] }, 3); });
    ((d.geld || {}).ausgaben || []).forEach(x => { if (hat(x.text)) push({ typ: 'ausgabe', id: x.id, titel: x.text, info: AS.euro(x.betrag, 2) + ' · ' + kurz(x.datum) }, 4); });
    ((d.geld || {}).sparziele || []).forEach(x => { if (hat(x.name)) push({ typ: 'sparziel', id: x.id, titel: x.name, info: 'Sparziel · ' + AS.euro(x.stand) + ' von ' + AS.euro(x.ziel) }, 3); });
    ((d.gewohnheiten || {}).liste || []).forEach(x => { if (hat(x.name)) push({ typ: 'gewohnheit', id: x.id, titel: x.name, info: 'Gewohnheit' + (AS.gewohnheiten ? ' · ' + AS.gewohnheiten.serie(x) + ' Tage Serie' : '') }, 3); });
    (AS.alleSeiten ? AS.alleSeiten() : []).forEach(s => { if (hat(s[1])) push({ typ: 'seite', id: s[0], titel: s[1], info: 'Seite öffnen' }, 0); });
    r.sort((a, b) => a.rang - b.rang || (norm(a.titel).startsWith(q) ? -1 : 0) - (norm(b.titel).startsWith(q) ? -1 : 0));
    return r.slice(0, max);
  };
  AS.sucheIcon = typ => (TYP[typ] || { icon: typ === 'seite' ? 'arrow-right' : typ === 'station' ? 'buildings' : 'magnifying-glass' }).icon;
  AS.sucheOeffnen = function (t) {
    if (t.typ === 'seite') { location.hash = '#/' + t.id; return; }
    if (t.typ === 'station') { location.hash = '#/ausbildung'; return; }
    if (t.typ === 'journal') { location.hash = '#/journal'; return; }
    AS.bezugOeffnen(t.typ, t.id, t.datum);
  };
})();
