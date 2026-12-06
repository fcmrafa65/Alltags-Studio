/* Nox-Werkzeuge: was Nox in der App selbst tun kann.
   Jedes Werkzeug liefert dem Modell ein Ergebnis zurück (Text), damit Nox in mehreren Schritten arbeiten kann:
   erst suchen, dann ändern, dann Bescheid sagen. Schreibende Werkzeuge melden eine kurze Beschreibung für
   den Verlauf und den „Rückgängig“-Knopf. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').trim();
  const TAGNAMEN = { so: 0, sonntag: 0, mo: 1, montag: 1, di: 2, dienstag: 2, mi: 3, mittwoch: 3, do: 4, donnerstag: 4, fr: 5, freitag: 5, sa: 6, samstag: 6 };
  const isoOk = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  const hmOk = v => /^\d{1,2}:\d{2}$/.test(String(v || ''));
  const hm = v => { const [h, m] = String(v).split(':'); return String(Math.min(23, +h)).padStart(2, '0') + ':' + String(Math.min(59, +m)).padStart(2, '0'); };
  const plusStunde = s => { const [h, m] = s.split(':').map(Number), t = Math.min(23 * 60 + 59, h * 60 + m + 60); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  function katId(name) {
    if (!name) return null; const n = norm(name), l = S.d.kategorien || [];
    const k = l.find(x => norm(x.name) === n) || l.find(x => norm(x.name).includes(n) || n.includes(norm(x.name)));
    return k ? k.id : null;
  }
  const katName = id => { const k = (S.d.kategorien || []).find(x => x.id === id); return k ? k.name : ''; };
  function wdhAus(w, datum) {
    if (!w || !w.art || w.art === 'nie') return null;
    const art = { täglich: 'taeglich', taeglich: 'taeglich', woechentlich: 'woechentlich', wöchentlich: 'woechentlich', monatlich: 'monatlich', jaehrlich: 'jaehrlich', jährlich: 'jaehrlich' }[norm(w.art).replace('ae', 'ae')] || w.art;
    if (!['taeglich', 'woechentlich', 'monatlich', 'jaehrlich'].includes(art)) return null;
    const r = { art, alle: Math.max(1, Math.min(12, +w.alle || 1)) };
    if (art === 'woechentlich') {
      const tage = (w.tage || []).map(x => typeof x === 'number' ? x : TAGNAMEN[norm(x).replace(/\.$/, '')]).filter(x => x >= 0 && x <= 6);
      r.tage = tage.length ? [...new Set(tage)] : [Z.datum(datum).getDay()];
    }
    if (isoOk(w.bis) && w.bis > datum) r.bis = w.bis;
    return r;
  }
  const spalteFuer = f => { const t = Z.heute(); return !f ? 'woche' : f <= t ? 'heute' : Z.tageBis(f) <= 7 ? 'woche' : 'spaeter'; };
  function terminZeile(t, iso) {
    const d = iso || t.datum;
    return `termin id=${t.serie || t.id}${iso && t.wdh ? ` (am ${iso})` : ''} | ${d}${t.bis ? ' bis ' + t.bis : ''} | ${t.start ? t.start + (t.ende ? '-' + t.ende : '') : 'ganztägig'} | ${t.titel}${t.kat ? ' | ' + katName(t.kat) : ''}${t.wdh ? ' | wiederholt sich ' + AS.wdhText(t.wdh) : ''}`;
  }
  const aufgabeZeile = a => `aufgabe id=${a.id} | ${a.titel} | ${a.erledigt ? 'erledigt' : 'offen'}${a.faellig ? ' | fällig ' + a.faellig : ''}${a.erinnerung && a.erinnerung.zeit ? ' | Erinnerung ' + a.erinnerung.zeit : ''} | Spalte ${a.spalte}`;

  /* ---------- Werkzeug-Beschreibungen für das Modell ---------- */
  const WDH = { type: 'object', description: 'Nur bei wiederkehrenden Terminen', properties: { art: { type: 'string', enum: ['taeglich', 'woechentlich', 'monatlich', 'jaehrlich'] }, alle: { type: 'integer', description: '1 = jede Woche, 2 = alle zwei Wochen …' }, tage: { type: 'array', items: { type: 'string', enum: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] }, description: 'Wochentage bei woechentlich' }, bis: { type: 'string', description: 'JJJJ-MM-TT, letzter Tag der Serie, optional' } }, required: ['art'] };
  const LISTE = [
    { name: 'suchen', description: 'Durchsucht alle Termine (auch Serien), Aufgaben, Geburtstage und Ideen, auch weit in der Zukunft oder Vergangenheit. Nutze es, bevor du etwas änderst oder löschst, das nicht in deinem Überblick steht, oder um Fragen wie „Wann ist mein Zahnarzt?“ zu beantworten. Liefert Kennungen (id).', input_schema: { type: 'object', properties: { text: { type: 'string', description: 'Suchwort, z. B. „Zahnarzt“. Leer lassen, um alles im Zeitraum zu sehen.' }, von: { type: 'string', description: 'JJJJ-MM-TT' }, bis: { type: 'string', description: 'JJJJ-MM-TT' }, art: { type: 'string', enum: ['alles', 'termine', 'aufgaben', 'geburtstage', 'ideen'] } } } },
    { name: 'termin_anlegen', description: 'Trägt einen Termin sofort ein. Auch mehrtägig (bis) und wiederkehrend (wiederholung).', input_schema: { type: 'object', properties: { titel: { type: 'string' }, datum: { type: 'string', description: 'JJJJ-MM-TT, bei Serien der erste Tag' }, start: { type: 'string', description: 'HH:MM, leer = ganztägig' }, ende: { type: 'string', description: 'HH:MM' }, bis: { type: 'string', description: 'JJJJ-MM-TT, letzter Tag bei mehrtägigen Terminen' }, kategorie: { type: 'string' }, wiederholung: WDH }, required: ['titel', 'datum'] } },
    { name: 'termin_aendern', description: 'Ändert einen vorhandenen Termin (Titel, Tag, Uhrzeit, Kategorie, Wiederholung). Nur die Felder angeben, die sich ändern. Bei Serien gilt die Änderung für alle Termine der Serie, außer nur_am ist gesetzt.', input_schema: { type: 'object', properties: { id: { type: 'string' }, titel: { type: 'string' }, datum: { type: 'string' }, start: { type: 'string' }, ende: { type: 'string' }, bis: { type: 'string' }, kategorie: { type: 'string' }, wiederholung: { ...WDH, description: 'Neue Wiederholung. art „nie“ beendet die Serie.' , properties: { ...WDH.properties, art: { type: 'string', enum: ['nie', 'taeglich', 'woechentlich', 'monatlich', 'jaehrlich'] } } }, nur_am: { type: 'string', description: 'JJJJ-MM-TT: nur dieses eine Vorkommen einer Serie ändern' } }, required: ['id'] } },
    { name: 'termin_loeschen', description: 'Löscht einen Termin. Bei Serien mit nur_am nur diesen einen Tag, sonst die ganze Serie.', input_schema: { type: 'object', properties: { id: { type: 'string' }, nur_am: { type: 'string', description: 'JJJJ-MM-TT' } }, required: ['id'] } },
    { name: 'aufgabe_anlegen', description: 'Legt eine Aufgabe sofort an. Mit zeit bekommt sie eine Erinnerung.', input_schema: { type: 'object', properties: { titel: { type: 'string' }, faellig: { type: 'string', description: 'JJJJ-MM-TT, optional' }, zeit: { type: 'string', description: 'HH:MM Erinnerung, optional' }, kategorie: { type: 'string' }, notiz: { type: 'string' } }, required: ['titel'] } },
    { name: 'aufgabe_aendern', description: 'Ändert eine Aufgabe: Titel, Fälligkeit (auch verschieben), Erinnerungszeit, Notiz.', input_schema: { type: 'object', properties: { id: { type: 'string' }, titel: { type: 'string' }, faellig: { type: 'string', description: 'JJJJ-MM-TT oder leer, um die Fälligkeit zu entfernen' }, zeit: { type: 'string' }, notiz: { type: 'string' } }, required: ['id'] } },
    { name: 'aufgabe_erledigen', description: 'Hakt eine Aufgabe ab oder öffnet sie wieder (erledigt=false).', input_schema: { type: 'object', properties: { id: { type: 'string' }, erledigt: { type: 'boolean' } }, required: ['id'] } },
    { name: 'aufgabe_loeschen', description: 'Löscht eine Aufgabe.', input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
    { name: 'idee_anlegen', description: 'Hält eine Idee auf der Ideen-Wand fest.', input_schema: { type: 'object', properties: { titel: { type: 'string' }, text: { type: 'string' } }, required: ['titel'] } },
    { name: 'journal_eintragen', description: 'Schreibt den „Satz zum Tag“ ins Journal (überschreibt den bisherigen Satz des Tages).', input_schema: { type: 'object', properties: { text: { type: 'string' }, datum: { type: 'string', description: 'JJJJ-MM-TT, Standard heute' } }, required: ['text'] } },
    { name: 'geburtstag_anlegen', description: 'Trägt einen Geburtstag ein.', input_schema: { type: 'object', properties: { name: { type: 'string' }, tag: { type: 'string', description: 'MM-TT, z. B. 03-14' }, jahr: { type: 'integer', description: 'Geburtsjahr, optional' } }, required: ['name', 'tag'] } }
  ];
  const SCHREIBEND = new Set(LISTE.map(w => w.name).filter(n => n !== 'suchen'));

  /* ---------- Ausführen ---------- */
  const fehler = text => ({ ok: false, text: 'Fehler: ' + text });
  function finde(sammlung, id) { return (S.d[sammlung] || []).find(x => x.id === id); }

  function suchen(i) {
    const t = norm(i.text), art = i.art || 'alles', heute = Z.heute();
    const von = isoOk(i.von) ? i.von : (t ? Z.plusTage(heute, -365) : heute), bis = isoOk(i.bis) ? i.bis : (t ? Z.plusTage(heute, 730) : Z.plusTage(heute, 30));
    const passt = s => !t || norm(s).includes(t);
    const z = [];
    if (art === 'alles' || art === 'termine') {
      S.d.termine.forEach(x => {
        if (!passt(x.titel)) return;
        if (!x.wdh) { if ((x.bis || x.datum) >= von && x.datum <= bis) z.push([x.datum, terminZeile(x)]); return; }
        // Serie: einmal mit Regel, dazu das nächste Vorkommen im Zeitraum
        let naechst = null; for (let d = von > x.datum ? von : x.datum, n = 0; d <= bis && n < 800; d = Z.plusTage(d, 1), n++) { if (d === x.datum || AS.wdhVorkommen(x, d)) { naechst = d; break; } }
        if (naechst) z.push([naechst, terminZeile(x) + ` | nächstes Mal ${naechst}`]);
      });
      ['ausbildungTermine', 'sportTermine', 'projektTermine'].forEach(f => {
        if (!AS[f]) return;
        for (let d = von, n = 0; d <= bis && n < 120; d = Z.plusTage(d, 1), n++) AS[f](d).forEach(x => { if (passt(x.titel)) z.push([d, `termin (automatisch aus ${f.replace('Termine', '')}, nicht änderbar) | ${d} | ${x.start || 'ganztägig'} | ${x.titel}`]); });
      });
    }
    if (art === 'alles' || art === 'aufgaben') S.d.aufgaben.forEach(a => { if (passt(a.titel) && (t || !a.erledigt)) z.push([a.faellig || '9999', aufgabeZeile(a)]); });
    if (art === 'alles' || art === 'geburtstage') S.d.geburtstage.forEach(g => { if (passt(g.name)) { const n = AS.naechsterGeburtstag(g); z.push([n.iso, `geburtstag id=${g.id} | ${g.name} | ${n.iso}${n.alter ? ' | wird ' + n.alter : ''}`]); } });
    if (art === 'alles' || art === 'ideen') ((S.d.ideen || {}).karten || []).forEach(k => { if (t && passt((k.titel || '') + ' ' + (k.text || ''))) z.push([k.datum || '', `idee id=${k.id} | ${k.titel || ''} | ${(k.text || '').slice(0, 80)}`]); });
    z.sort((a, b) => a[0].localeCompare(b[0]));
    if (!z.length) return { ok: true, text: `Nichts gefunden${t ? ' zu „' + i.text + '“' : ''} zwischen ${von} und ${bis}.` };
    return { ok: true, text: `${z.length > 30 ? '30 von ' + z.length : z.length} Treffer (${von} bis ${bis}):\n` + z.slice(0, 30).map(x => x[1]).join('\n') };
  }

  function terminAnlegen(i) {
    if (!i.titel) return fehler('Titel fehlt.');
    if (!isoOk(i.datum)) return fehler('Datum fehlt oder ist nicht im Format JJJJ-MM-TT.');
    const t = { id: S.id(), titel: String(i.titel).slice(0, 80), datum: i.datum, start: hmOk(i.start) ? hm(i.start) : '', ende: '', kat: katId(i.kategorie) || ((AS.terminLesen && AS.terminLesen(i.titel).kat) || (S.d.kategorien[0] || {}).id) };
    t.ende = hmOk(i.ende) ? hm(i.ende) : (t.start ? plusStunde(t.start) : '');
    if (t.start && t.ende && t.ende < t.start) t.ende = plusStunde(t.start);
    const w = wdhAus(i.wiederholung, t.datum);
    if (w) { t.wdh = w; t.datum = AS.wdhStart(t.datum, w); } else if (isoOk(i.bis) && i.bis > t.datum) t.bis = i.bis;
    S.aendern(d => d.termine.push(t), 'termine');
    return { ok: true, text: `Eingetragen: ${terminZeile(t)}`, aktion: `Termin eingetragen: ${t.titel}, ${Z.kurz(t.datum)}${t.start ? ' ' + t.start : ''}${w ? ' (' + AS.wdhText(w) + ')' : ''}`, seite: 'kalender' };
  }

  function terminAendern(i) {
    const basisId = String(i.id || '').split('~')[0], alt = finde('termine', basisId);
    if (!alt) return fehler(`Kein Termin mit id ${i.id}. Such ihn zuerst mit „suchen“.`);
    const nurAm = isoOk(i.nur_am) ? i.nur_am : null;
    const felder = t => {
      if (i.titel) t.titel = String(i.titel).slice(0, 80);
      if (isoOk(i.datum)) { if (t.bis) t.bis = Z.plusTage(t.bis, Math.round((Z.datum(i.datum) - Z.datum(t.datum)) / 864e5)); t.datum = i.datum; }
      if (i.start !== undefined) {
        // Neue Startzeit: Dauer behalten, wenn keine neue Endzeit genannt ist
        const neuS = hmOk(i.start) ? hm(i.start) : '';
        if (neuS && t.start && t.ende && !hmOk(i.ende)) { const m = s => +s.slice(0, 2) * 60 + +s.slice(3), d = m(t.ende) - m(t.start), e = Math.min(23 * 60 + 59, m(neuS) + Math.max(15, d)); t.ende = String(Math.floor(e / 60)).padStart(2, '0') + ':' + String(e % 60).padStart(2, '0'); }
        t.start = neuS; if (!neuS) t.ende = '';
      }
      if (hmOk(i.ende)) t.ende = hm(i.ende);
      if (t.start && !t.ende) t.ende = plusStunde(t.start);
      if (i.bis !== undefined) { if (isoOk(i.bis) && i.bis > t.datum) t.bis = i.bis; else delete t.bis; }
      if (i.kategorie) { const k = katId(i.kategorie); if (k) t.kat = k; }
    };
    if (nurAm) {
      if (!alt.wdh || (!AS.wdhVorkommen(alt, nurAm) && nurAm !== alt.datum)) return fehler(`Der Termin findet am ${nurAm} nicht statt.`);
      // Ausnahme in der Serie, dazu ein einzelner geänderter Termin
      const einzel = Object.assign({}, alt, { id: S.id(), datum: nurAm }); delete einzel.wdh; delete einzel.bis; felder(einzel);
      S.aendern(d => { const z = d.termine.find(x => x.id === basisId); if (nurAm === z.datum) { const nf = (() => { for (let x = Z.plusTage(z.datum, 1), n = 0; n < 800; x = Z.plusTage(x, 1), n++) if (AS.wdhVorkommen(z, x)) return x; return null; })(); if (nf) z.datum = nf; else delete z.wdh; } else z.wdh.aus = [...new Set([...(z.wdh.aus || []), nurAm])]; d.termine.push(einzel); }, 'termine');
      return { ok: true, text: `Nur am ${nurAm} geändert: ${terminZeile(einzel)}`, aktion: `Termin am ${Z.kurz(nurAm)} geändert: ${einzel.titel}`, seite: 'kalender' };
    }
    let neu;
    S.aendern(d => {
      const t = d.termine.find(x => x.id === basisId); felder(t);
      if (i.wiederholung) { if (i.wiederholung.art === 'nie') delete t.wdh; else { const w = wdhAus(i.wiederholung, t.datum); if (w) { if (t.wdh && t.wdh.aus) w.aus = t.wdh.aus; t.wdh = w; delete t.bis; } } }
      neu = Object.assign({}, t);
    }, 'termine');
    return { ok: true, text: `Geändert: ${terminZeile(neu)}`, aktion: `Termin geändert: ${neu.titel}, ${Z.kurz(neu.datum)}${neu.start ? ' ' + neu.start : ''}`, seite: 'kalender' };
  }

  function terminLoeschen(i) {
    const basisId = String(i.id || '').split('~')[0], alt = finde('termine', basisId);
    if (!alt) return fehler(`Kein Termin mit id ${i.id}.`);
    if (isoOk(i.nur_am) && alt.wdh) {
      S.aendern(d => { const z = d.termine.find(x => x.id === basisId); if (i.nur_am === z.datum) { let nf = null; for (let x = Z.plusTage(z.datum, 1), n = 0; n < 800; x = Z.plusTage(x, 1), n++) if (AS.wdhVorkommen(z, x)) { nf = x; break; } if (nf) z.datum = nf; else d.termine = d.termine.filter(x => x.id !== basisId); } else z.wdh.aus = [...new Set([...(z.wdh.aus || []), i.nur_am])]; }, 'termine');
      return { ok: true, text: `Gelöscht: ${alt.titel} am ${i.nur_am}. Die übrige Serie bleibt.`, aktion: `Termin am ${Z.kurz(i.nur_am)} entfernt: ${alt.titel}`, seite: 'kalender' };
    }
    S.aendern(d => { d.termine = d.termine.filter(x => x.id !== basisId); S.ins_archiv('Termine', alt.titel, Z.kurz(alt.datum), alt); }, 'termine');
    return { ok: true, text: `Gelöscht: ${terminZeile(alt)}`, aktion: `Termin gelöscht: ${alt.titel}${alt.wdh ? ' (ganze Serie)' : ', ' + Z.kurz(alt.datum)}`, seite: 'kalender' };
  }

  function aufgabeAnlegen(i) {
    if (!i.titel) return fehler('Titel fehlt.');
    const f = isoOk(i.faellig) ? i.faellig : null, t = Z.heute();
    const a = { id: S.id(), titel: String(i.titel).slice(0, 120), faellig: f, spalte: spalteFuer(f), erledigt: false, teile: [], notiz: i.notiz || '', kat: katId(i.kategorie) || (AS.aufgabeKat ? AS.aufgabeKat(i.titel) : null), erinnerung: hmOk(i.zeit) ? { datum: f || t, zeit: hm(i.zeit) } : '' };
    S.aendern(d => d.aufgaben.push(a), 'aufgaben');
    return { ok: true, text: `Angelegt: ${aufgabeZeile(a)}`, aktion: `Aufgabe angelegt: ${a.titel}${f ? ', fällig ' + Z.kurz(f) : ''}${a.erinnerung ? ' um ' + a.erinnerung.zeit : ''}`, seite: 'aufgaben' };
  }
  function aufgabeAendern(i) {
    const alt = finde('aufgaben', i.id); if (!alt) return fehler(`Keine Aufgabe mit id ${i.id}. Such sie zuerst mit „suchen“.`);
    let neu;
    S.aendern(d => {
      const a = d.aufgaben.find(x => x.id === i.id);
      if (i.titel) a.titel = String(i.titel).slice(0, 120);
      if (i.faellig !== undefined) { a.faellig = isoOk(i.faellig) ? i.faellig : null; a.spalte = spalteFuer(a.faellig); if (a.erinnerung && a.erinnerung.datum) a.erinnerung.datum = a.faellig || Z.heute(); }
      if (i.zeit !== undefined) a.erinnerung = hmOk(i.zeit) ? { datum: a.faellig || Z.heute(), zeit: hm(i.zeit) } : '';
      if (i.notiz !== undefined) a.notiz = String(i.notiz);
      neu = Object.assign({}, a);
    }, 'aufgaben');
    return { ok: true, text: `Geändert: ${aufgabeZeile(neu)}`, aktion: `Aufgabe geändert: ${neu.titel}${neu.faellig ? ', fällig ' + Z.kurz(neu.faellig) : ''}`, seite: 'aufgaben' };
  }
  function aufgabeErledigen(i) {
    const alt = finde('aufgaben', i.id); if (!alt) return fehler(`Keine Aufgabe mit id ${i.id}.`);
    const e = i.erledigt !== false;
    S.aendern(d => { const a = d.aufgaben.find(x => x.id === i.id); a.erledigt = e; a.erledigtAm = e ? Z.heute() : null; }, 'aufgaben');
    return { ok: true, text: `${e ? 'Erledigt' : 'Wieder offen'}: ${alt.titel}`, aktion: `${e ? 'Abgehakt' : 'Wieder offen'}: ${alt.titel}`, seite: 'aufgaben' };
  }
  function aufgabeLoeschen(i) {
    const alt = finde('aufgaben', i.id); if (!alt) return fehler(`Keine Aufgabe mit id ${i.id}.`);
    S.aendern(d => { d.aufgaben = d.aufgaben.filter(x => x.id !== i.id); S.ins_archiv('Aufgaben', alt.titel, alt.faellig ? Z.kurz(alt.faellig) : '', alt); }, 'aufgaben');
    return { ok: true, text: `Gelöscht: ${alt.titel}`, aktion: `Aufgabe gelöscht: ${alt.titel}`, seite: 'aufgaben' };
  }
  function ideeAnlegen(i) {
    if (!i.titel) return fehler('Titel fehlt.');
    const k = { id: S.id(), typ: 'text', titel: String(i.titel).slice(0, 80), text: String(i.text || ''), datum: Z.heute(), pin: false, r: +(Math.random() * 2.4 - 1.2).toFixed(1), thema: 'son' };
    S.aendern(d => { d.ideen.karten.unshift(k); }, 'ideen');
    return { ok: true, text: `Idee festgehalten: ${k.titel}`, aktion: `Idee festgehalten: ${k.titel}`, seite: 'ideen' };
  }
  function journalEintragen(i) {
    if (!i.text) return fehler('Text fehlt.');
    const tag = isoOk(i.datum) ? i.datum : Z.heute();
    S.aendern(d => { d.journal[tag] = d.journal[tag] || {}; d.journal[tag].satz = String(i.text).slice(0, 280); }, 'journal');
    return { ok: true, text: `Ins Journal am ${tag} geschrieben.`, aktion: `Journal ${tag === Z.heute() ? 'heute' : Z.kurz(tag)}: „${String(i.text).slice(0, 60)}“`, seite: 'journal' };
  }
  function geburtstagAnlegen(i) {
    if (!i.name || !/^\d{2}-\d{2}$/.test(String(i.tag || ''))) return fehler('Name oder Tag (MM-TT) fehlt.');
    const g = { id: S.id(), name: String(i.name).slice(0, 60), tag: i.tag, jahr: +i.jahr > 1900 ? +i.jahr : null, gruppe: '' };
    S.aendern(d => d.geburtstage.push(g), 'geburtstage');
    return { ok: true, text: `Geburtstag eingetragen: ${g.name} am ${g.tag}`, aktion: `Geburtstag eingetragen: ${g.name}`, seite: 'geburtstage' };
  }

  const AUSFUEHREN = { suchen, termin_anlegen: terminAnlegen, termin_aendern: terminAendern, termin_loeschen: terminLoeschen, aufgabe_anlegen: aufgabeAnlegen, aufgabe_aendern: aufgabeAendern, aufgabe_erledigen: aufgabeErledigen, aufgabe_loeschen: aufgabeLoeschen, idee_anlegen: ideeAnlegen, journal_eintragen: journalEintragen, geburtstag_anlegen: geburtstagAnlegen };

  AS.noxWerkzeuge = {
    liste: () => LISTE,
    kennt: n => n in AUSFUEHREN,
    schreibt: n => SCHREIBEND.has(n),
    ausfuehren(name, input) { try { return AUSFUEHREN[name](input || {}); } catch (e) { console.error(e); return fehler('Das ging gerade schief (' + (e && e.message || e) + ').'); } },
    terminZeile, aufgabeZeile
  };

  /* ---------- Protokoll: was Nox verstanden und getan hat (nur auf diesem Gerät) ---------- */
  const PK = 'alltags-studio-nox-protokoll';
  AS.noxProtokoll = {
    lesen() { try { return JSON.parse(localStorage.getItem(PK) || '[]'); } catch (e) { return []; } },
    schreiben(eintrag) { try { const l = AS.noxProtokoll.lesen(); l.push(eintrag); localStorage.setItem(PK, JSON.stringify(l.slice(-40))); } catch (e) { } },
    leeren() { try { localStorage.removeItem(PK); } catch (e) { } }
  };
})();
