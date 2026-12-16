/* Nox meldet sich von selbst
   Alle 30 Minuten (und kurz nach dem Start) schaut Nox, ob etwas Wichtiges ansteht, und meldet sich einmal am Tag dazu:
   Geburtstag ohne Geschenk, offene Lern-Aufgabe, Test morgen, Kündigungsfrist, Reise mit halber Packliste, Gewohnheits-Serie in Gefahr.
   Ausschaltbar im Studio unter „Nox“. */
(function () {
  const S = AS.store, Z = AS.zeit, E = () => S.d.einstellungen;
  const SCHLUESSEL = 'alltags-studio-hinweise';
  const gemeldet = () => { try { const o = JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}'); return o.tag === Z.heute() ? o : { tag: Z.heute(), k: [] }; } catch (e) { return { tag: Z.heute(), k: [] }; } };
  const merken = k => { const o = gemeldet(); o.k.push(k); try { localStorage.setItem(SCHLUESSEL, JSON.stringify(o)); } catch (e) { } };
  function inRuhe() { const r = (E().mitteilungen || {}).ruhe; if (!r || !r.an) return false; const j = Z.jetztHM(); return r.von > r.bis ? (j >= r.von || j < r.bis) : (j >= r.von && j < r.bis); }
  const vorname = n => String(n || '').split(' ')[0];

  function kandidaten() {
    const d = S.d, h = Z.heute(), l = [], morgen = Z.plusTage(h, 1);
    // Geburtstag bald, aber noch nichts besorgt
    d.geburtstage.forEach(g => { if (g.beziehung === 'Ich') return; const n = AS.naechsterGeburtstag(g); if (n.tage > 0 && n.tage <= 7) { const st = AS.geschenkStand ? AS.geschenkStand(g) : null; if (st && !st.besorgt) l.push({ k: 'geb-' + g.id + n.iso, prio: 8 - n.tage, text: `${vorname(g.name)} hat ${n.tage === 1 ? 'morgen' : 'in ' + n.tage + ' Tagen'} Geburtstag und du hast noch kein Geschenk besorgt${st.ideen ? ', aber ' + st.ideen + (st.ideen === 1 ? ' Idee' : ' Ideen') + ' notiert' : ''}.`, seite: 'geschenkideen', vorher: () => AS.geschenkePerson = g.id }); } });
    // Test oder Klassenarbeit morgen
    ((d.ausbildung || {}).pruefungen || []).forEach(p => { if (p.datum === morgen) { const lern = p.lern ? d.aufgaben.find(a => a.id === p.lern) : null; l.push({ k: 'pr-' + p.id, prio: 9, text: `Morgen ist ${p.titel}${p.zeit ? ' um ' + p.zeit : ''}.${lern && !lern.erledigt ? ' Deine Lern-Aufgabe dazu ist noch offen.' : ' Viel Erfolg.'}`, seite: 'ausbildung', vorher: () => AS.schule && AS.schule.oeffnen() }); } });
    // Lern-Aufgaben fällig und offen
    d.aufgaben.filter(a => !a.erledigt && a.bezug && a.bezug.typ === 'schultermin' && a.faellig && a.faellig <= h).forEach(a => l.push({ k: 'lern-' + a.id, prio: 6, text: `„${a.titel}“ ist heute dran und noch offen.`, seite: 'aufgaben', sel: `[data-aid="${a.id}"]` }));
    // Kündigungsfristen
    ((d.vertraege || {}).liste || []).forEach(v => { if (!v.kuendigenBis || v.gekuendigt || v.behalten) return; const t = Z.tageBis(v.kuendigenBis); if (t >= 0 && t <= 28 && (t <= 7 || [28, 21, 14].includes(t) || !gemeldet().k.some(x => x.startsWith('vt-' + v.id)))) l.push({ k: 'vt-' + v.id + '-' + (t <= 7 ? t : Math.ceil(t / 7)), prio: t <= 7 ? 9 : 5, text: `Beim Vertrag „${v.name}“ läuft die Kündigungsfrist ${t === 0 ? 'heute' : t === 1 ? 'morgen' : 'in ' + t + ' Tagen'} ab. Willst du kündigen oder behalten?`, seite: 'vertraege', sel: `[data-vid="${v.id}"]` }); });
    // Reise bald, Packliste halb leer
    ((d.urlaub || {}).reisen || []).forEach(r => { const t = r.von ? Z.tageBis(r.von) : -1; const p = r.pack || []; if (t >= 1 && t <= 7 && p.length && p.filter(x => x.da).length < p.length) l.push({ k: 'reise-' + r.id, prio: 5, text: `In ${t === 1 ? 'einem Tag' : t + ' Tagen'} geht's los: ${r.name}. Auf der Packliste fehlen noch ${p.filter(x => !x.da).length} Sachen.`, seite: 'urlaub' }); });
    // Gewohnheits-Serie in Gefahr (abends)
    if (AS.gewohnheiten && Z.jetztHM() >= '19:00') AS.gewohnheiten.liste().forEach(g => { if (AS.gewohnheiten.faellig(g, h) && !AS.gewohnheiten.erledigt(g, h)) { const s = AS.gewohnheiten.serie(g); if (s >= 3) l.push({ k: 'gw-' + g.id, prio: 4, text: `Deine Serie bei „${g.name}“ steht bei ${s} Tagen. Heute noch abhaken, sonst ist sie weg.`, seite: 'heute', sel: `[data-gw-id="${g.id}"]` }); } });
    // Lange keine Sicherung mehr (z. B. weil du nicht angemeldet bist)
    if (AS.sicherung && (d.termine.length || d.aufgaben.length)) { const z = AS.sicherung.zuletzt(), tage = z ? Math.floor((Date.now() - z) / 864e5) : 99; if (tage >= 14) l.push({ k: 'sich-' + Math.floor(tage / 7), prio: 3, text: z ? `Deine letzte Sicherung ist ${tage} Tage alt. Unter Studio, Daten kannst du jetzt eine anlegen.` : 'Du hast noch keine Sicherung. Unter Studio, Daten kannst du eine anlegen.' }); }
    return l.filter(x => !gemeldet().k.includes(x.k)).sort((a, b) => b.prio - a.prio);
  }
  async function pruefen() {
    if (S.d.nox.meldet === false || document.hidden || inRuhe() || !AS.nox || !E().figur || !E().figur.an) return;
    if (document.querySelector('.schleier, .ea-schleier, .gruss, .nox-buehne')) return;
    const x = kandidaten()[0]; if (!x) return;
    merken(x.k);
    if (x.vorher) x.vorher(); // z. B. die richtige Person in Geschenkideen vorwählen
    AS.nox.erinnern({ text: x.text, seite: x.seite, sel: x.sel, wichtig: x.prio >= 8 });
  }
  AS.hinweise = { kandidaten, pruefen };
  setTimeout(pruefen, 25000); setInterval(pruefen, 30 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(pruefen, 4000); });
})();
