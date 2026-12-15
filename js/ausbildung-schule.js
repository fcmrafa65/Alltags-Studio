/* v0.40: Ausbildung, Etappe 2. Berufsschule.
   Schulferien Sachsen-Anhalt, heutiger Stundenplan, Blockwochen mit Fortschritt, Lernfelder zum Abhaken,
   Noten mit Ziel, Gesetze-Favoriten, Aufgaben nach Fach (Fächer als Unterkategorie von „Berufsschule“).
   Daten in S.d.ausbildung: lernfelder [{id, name, themen:[{id, name, ok}]}], gesetze [{id, norm, titel, notiz, url}].
   Aufgaben bekommen optional das Feld fach (id eines Fachs). */
(function () {
  const S = AS.store, Z = AS.zeit;
  const A = () => S.d.ausbildung;
  const aendern = (fn, b = 'ausbildung') => S.aendern(d => fn(d.ausbildung), b);
  const TK = ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'];
  const fd = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }) : '';
  const fk = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) : '';
  const kurz = t => t ? t.replace(/^0/, '') : '';
  const f1 = v => v.toFixed(1).replace('.', ',');

  /* ---------- Schulferien Sachsen-Anhalt (erster und letzter Ferientag laut Ferienregelung des Landes) ----------
     Quellen: Ferienregelung Sachsen-Anhalt, übernommen über volksstimme.de und kalenderpedia.de (Stand Dezember 2026).
     Pfingstferien 2029 fehlen bewusst, weil die Angaben dazu nicht eindeutig waren. */
  const FERIEN = [
    ['2026-01-31', '2026-02-06', 'Winterferien'], ['2026-03-30', '2026-04-04', 'Osterferien'], ['2026-05-26', '2026-05-29', 'Pfingstferien'], ['2026-07-04', '2026-08-14', 'Sommerferien'],
    ['2026-10-19', '2026-10-30', 'Herbstferien'], ['2026-12-21', '2027-01-02', 'Weihnachtsferien'], ['2027-02-01', '2027-02-06', 'Winterferien'], ['2027-03-22', '2027-03-27', 'Osterferien'],
    ['2027-05-18', '2027-05-21', 'Pfingstferien'], ['2027-07-10', '2027-08-20', 'Sommerferien'], ['2027-10-18', '2027-10-23', 'Herbstferien'], ['2027-12-20', '2027-12-31', 'Weihnachtsferien'],
    ['2028-02-07', '2028-02-12', 'Winterferien'], ['2028-04-10', '2028-04-22', 'Osterferien'], ['2028-06-03', '2028-06-10', 'Pfingstferien'], ['2028-07-22', '2028-09-01', 'Sommerferien'],
    ['2028-10-02', '2028-10-02', 'Schulfreier Tag'], ['2028-10-30', '2028-11-03', 'Herbstferien'], ['2028-12-21', '2029-01-02', 'Weihnachtsferien'], ['2029-02-05', '2029-02-10', 'Winterferien'],
    ['2029-03-26', '2029-03-31', 'Osterferien'], ['2029-04-30', '2029-04-30', 'Schulfreier Tag'], ['2029-07-21', '2029-08-31', 'Sommerferien']
  ];
  AS.schulFerien = iso => { if (A() && A().ferienAus) return null; const f = FERIEN.find(([v, b]) => iso >= v && iso <= b); return f ? f[2] : null; };
  AS.schulFerienListe = () => FERIEN;

  /* ---------- Stundenplan heute ---------- */
  const fach = id => A().faecher.find(f => f.id === id);
  function stundenAm(iso) {
    const p = A().plan || { zeiten: [], zellen: {} }, k = TK[Z.datum(iso).getDay()], l = [];
    (p.zeiten || []).forEach(([von, bis], n) => { const f = fach((p.zellen || {})[k + '-' + n]); if (!f) return; const letzte = l[l.length - 1]; if (letzte && letzte.f === f && letzte.n === n - 1) { letzte.bis = bis; letzte.n = n; letzte.bisNr = n + 1; } else l.push({ f, von, bis, n, vonNr: n + 1, bisNr: n + 1 }); });
    return l;
  }
  function naechsterSchultag() { let t = Z.heute(); for (let i = 0; i < 120; i++) { const a = AS.arbeitsTag && AS.arbeitsTag(t); if (a && a.art === 'schule' && (i > 0 || Z.jetztHM() < (a.bis || '23:59'))) return t; t = Z.plusTage(t, 1); } return null; }
  AS.schulHeute = function () {
    const l = stundenAm(Z.heute()); if (!l.length) return '';
    const j = Z.jetztHM(), jetzt = l.find(s => s.von <= j && j < s.bis), next = l.find(s => s.von > j);
    if (jetzt) return `Jetzt: ${AS.esc(jetzt.f.name)}${jetzt.f.raum ? ' · ' + AS.esc(jetzt.f.raum) : ''}${next ? ` · danach ${AS.esc(next.f.name)}` : ''}`;
    if (next) return `Als Nächstes um ${kurz(next.von)}: ${AS.esc(next.f.name)}${next.f.raum ? ' · ' + AS.esc(next.f.raum) : ''}`;
    return 'Unterricht für heute geschafft';
  };
  function heuteKarte() {
    const tag = naechsterSchultag(); if (!tag) return '';
    const l = stundenAm(tag), heute = tag === Z.heute(), j = Z.jetztHM();
    if (!l.length) return `<section class="glas wg-k as-heute"><h3>${AS.i('graduation-cap')}${heute ? 'Heute in der Schule' : 'Nächster Schultag: ' + Z.kurz(tag)}</h3><p class="mini">Trag deinen Stundenplan unten ein, dann siehst du hier die Stunden des Tages.</p></section>`;
    return `<section class="glas wg-k as-heute"><h3>${AS.i('graduation-cap')}${heute ? 'Heute in der Schule' : 'Nächster Schultag: ' + Z.TAGE[Z.datum(tag).getDay()] + ', ' + fk(tag)}<span class="mini">${kurz(l[0].von)} bis ${kurz(l[l.length - 1].bis)}</span></h3>
      ${l.map(s => { const vorbei = heute && s.bis <= j, jetzt = heute && s.von <= j && j < s.bis; return `<div class="as-st ${vorbei ? 'vorbei' : ''} ${jetzt ? 'as-st-jetzt' : ''}" style="--c:${s.f.farbe}"><span class="as-nr">${s.vonNr}${s.bisNr > s.vonNr ? '.–' + s.bisNr + '.' : '.'}</span><i></i><b>${AS.esc(s.f.name)}</b><span class="mini">${s.f.raum ? AS.esc(s.f.raum) + ' · ' : ''}${kurz(s.von)}–${kurz(s.bis)}</span>${jetzt ? '<span class="as-jetzt">jetzt</span>' : ''}</div>`; }).join('')}</section>`;
  }

  /* ---------- Blockwochen ---------- */
  function schultage(von, bis) { let n = 0; for (let t = von; t <= bis; t = Z.plusTage(t, 1)) { const wt = Z.datum(t).getDay(), ft = AS.feiertag && AS.feiertag(t); if (wt > 0 && wt < 6 && !(ft && ft.frei !== false) && !AS.schulFerien(t)) n++; } return n; }
  function bloecke() {
    const a = A(), h = Z.heute(), l = [...a.bloecke].sort((x, y) => (x.von || '').localeCompare(y.von || ''));
    const laufend = l.filter(b => b.von <= h && (b.bis || b.von) >= h), kommend = l.filter(b => b.von > h), vorbei = l.filter(b => (b.bis || b.von) < h).reverse();
    const ferienIn = b => FERIEN.filter(([v, e]) => v <= (b.bis || b.von) && e >= b.von).map(([v, e, n]) => `${n} ${fk(v < b.von ? b.von : v)} bis ${fk(e > b.bis ? b.bis : e)}`);
    const karte = (b, art, i) => {
      if (art === 'jetzt') {
        const ges = Math.max(1, Math.ceil((Z.datum(b.bis) - Z.datum(b.von) + 864e5) / 6.048e8)), w = Math.min(ges, Math.floor((Z.datum(h) - Z.datum(b.von)) / 6.048e8) + 1), p = Math.min(100, (Z.datum(h) - Z.datum(b.von)) / Math.max(1, Z.datum(b.bis) - Z.datum(b.von)) * 100), rest = schultage(Z.plusTage(h, 1), b.bis), z = AS.schulZeit ? AS.schulZeit(Z.datum(h).getDay()) : {}, fe = ferienIn(b);
        return `<button class="as-bl as-bl-jetzt" data-block="${b.id}" style="--v:${i}"><span class="as-bl-k"><i></i><b>${AS.esc(b.name)}</b><span class="as-tag">läuft gerade</span></span><span class="mini">${fd(b.von)} bis ${fd(b.bis)}${z.von ? ` · ${kurz(z.von)} bis ${kurz(z.bis)}` : ''}</span>
          <span class="as-bar"><b style="width:${p}%"></b></span><span class="as-bl-u mini"><span>Woche ${w} von ${ges}</span><span>noch ${rest} Schultag${rest === 1 ? '' : 'e'}${fe.length ? ' · ' + fe.join(', ') : ''}</span></span></button>`;
      }
      if (art === 'kommend') { const n = Z.tageBis(b.von); return `<button class="as-bl" data-block="${b.id}" style="--v:${i}"><span class="as-bl-k"><i class="leer"></i><b>${AS.esc(b.name)}</b><span class="mini as-in">${n < 14 ? 'in ' + n + ' Tagen' : 'in ' + Math.round(n / 7) + ' Wochen'}</span></span><span class="mini">${fd(b.von)} bis ${fd(b.bis)}</span></button>`; }
      return `<button class="as-bl vorbei" data-block="${b.id}" style="--v:${i}"><span class="as-bl-k">${AS.i('check')}<b>${AS.esc(b.name)}</b><span class="mini as-in">abgeschlossen</span></span></button>`;
    };
    let i = 0;
    return `<section class="glas wg-k as-bloecke"><h3>${AS.i('calendar-dots')}Blockwochen<span class="mini">Ferien Sachsen-Anhalt werden herausgerechnet</span></h3>
      ${laufend.map(b => karte(b, 'jetzt', i++)).join('')}${kommend.map(b => karte(b, 'kommend', i++)).join('')}${vorbei.map(b => karte(b, 'vorbei', i++)).join('')}
      ${l.length ? '' : '<p class="mini">Noch keine Blöcke.</p>'}<button class="addc2" data-a="block-neu">${AS.i('plus')}Block eintragen</button></section>`;
  }

  /* ---------- Lernfelder ---------- */
  let offenLF = null;
  function lernfelder() {
    const l = A().lernfelder || [], alle = l.flatMap(x => x.themen || []), ok = alle.filter(t => t.ok).length;
    return `<section class="glas wg-k as-lf"><h3>${AS.i('list-checks')}Lernfelder<span class="mini">${alle.length ? `${ok} von ${alle.length} Themen` : 'Prüfungsstoff zum Abhaken'}</span><button class="rund" data-as="lf-neu" title="Lernfeld hinzufügen">${AS.i('plus')}</button></h3>
      ${alle.length ? `<span class="as-bar"><b style="width:${ok / alle.length * 100}%"></b></span>` : ''}
      ${l.map(x => { const t = x.themen || [], o = t.filter(y => y.ok).length, auf = offenLF === x.id; return `<div class="as-lf-z ${auf ? 'auf' : ''}"><button class="as-lf-k" data-as-lf="${x.id}"><span class="as-lf-h ${t.length && o === t.length ? 'voll' : ''}">${AS.i(t.length && o === t.length ? 'check-circle' : 'circle')}</span><b>${AS.esc(x.name)}</b><span class="mini">${o}/${t.length}</span>${AS.i(auf ? 'caret-up' : 'caret-down')}</button>
        ${auf ? `<div class="as-lf-t">${t.map(y => `<label class="as-th ${y.ok ? 'ok' : ''}"><input type="checkbox" data-as-th="${x.id}|${y.id}" ${y.ok ? 'checked' : ''}><span>${AS.esc(y.name)}</span></label>`).join('')}<label class="eingabe">${AS.i('plus')}<input data-as-thneu="${x.id}" placeholder="Thema hinzufügen" maxlength="80"></label><div class="as-lf-f"><button class="btn klein" data-as="lf-bearb" data-id="${x.id}">${AS.i('pencil-simple')}Umbenennen</button><button class="btn klein rot" data-as="lf-weg" data-id="${x.id}">${AS.i('trash')}</button></div></div>` : ''}</div>`; }).join('')
      || `<p class="mini">Trag deine Lernfelder ein oder fotografiere die Übersicht aus dem Lehrplan, dann liest Nox sie aus.</p>`}
      <label class="btn klein as-lf-foto">${AS.i('camera')}Aus Foto lesen<input type="file" accept="image/*" data-as-lffoto hidden></label></section>`;
  }

  /* ---------- Noten mit Ziel ---------- */
  function noten() {
    const a = A(); if (!a.faecher.length || !AS.schule) return '';
    const z = a.faecher.map(f => { const s = AS.schule.schnitt(f.id), ziel = +f.ziel || 2, b = AS.schule.brauche ? AS.schule.brauche(f.id, ziel, 2) : null; return { f, s, ziel, b }; });
    return `<section class="glas wg-k as-noten"><h3>${AS.i('chart-line-up')}Noten und Ziele<span class="mini">Ziel pro Fach im Fach-Fenster</span></h3>
      ${z.map(({ f, s, ziel, b }) => `<button class="as-n" data-fach-k="${f.id}" style="--c:${f.farbe}"><i></i><b>${AS.esc(f.name)}</b><span class="as-pill ${s == null ? '' : s <= ziel ? 'gut' : 'knapp'}">${s == null ? 'noch keine Note' : 'Ø ' + f1(s)}</span><span class="mini as-n-b">Ziel ${f1(ziel)}${b && s != null ? ' · ' + b.text : ''}</span></button>`).join('')}</section>`;
  }

  /* ---------- Gesetze-Favoriten ---------- */
  const BUND = { vwvfg: 'vwvfg', bgb: 'bgb', vwgo: 'vwgo', 'sgb i': 'sgb_1', 'sgb x': 'sgb_10', owig: 'owig_1968', ao: 'ao_1977', bdsg: 'bdsg_2018', bbig: 'bbig_2005', estg: 'estg', gg: 'gg' };
  function gesetzLink(g) {
    if (g.url) return g.url;
    const m = String(g.norm || '').match(/(§|art\.?)\s*(\d+[a-z]?)\s+(.+)$/i); if (!m) return '';
    const slug = BUND[m[3].trim().toLowerCase()]; if (!slug) return '';
    return `https://www.gesetze-im-internet.de/${slug}/${/art/i.test(m[1]) ? 'art_' : '__'}${m[2].toLowerCase()}.html`;
  }
  function gesetze() {
    const l = A().gesetze || [];
    return `<section class="glas wg-k as-ges"><h3>${AS.i('scales')}Gesetze-Favoriten<button class="rund" data-as="ges-neu" title="Paragraph hinzufügen">${AS.i('plus')}</button></h3>
      ${l.map(g => { const u = gesetzLink(g); return `<div class="as-g"><button class="as-g-k" data-as-ges="${g.id}"><b>${AS.esc(g.norm)}</b><span>${AS.esc(g.titel || '')}</span>${g.notiz ? `<span class="mini">${AS.esc(g.notiz)}</span>` : ''}</button>${u ? `<a class="rund" href="${AS.esc(u)}" target="_blank" rel="noopener" aria-label="Amtlichen Wortlaut öffnen">${AS.i('arrow-square-out')}</a>` : ''}</div>`; }).join('')
      || '<p class="mini">Deine wichtigsten Paragraphen mit eigener Notiz, zum Beispiel § 35 VwVfG (Verwaltungsakt). Bundesgesetze verlinke ich auf den amtlichen Wortlaut.</p>'}</section>`;
  }

  /* ---------- Aufgaben nach Fach ---------- */
  function aufgabenNachFach() {
    const a = A(), offen = S.d.aufgaben.filter(x => !x.erledigt && x.fach && a.faecher.some(f => f.id === x.fach));
    if (!a.faecher.length) return '';
    return `<section class="glas wg-k as-af"><h3>${AS.i('check-square')}Aufgaben nach Fach<span class="mini">im Aufgaben-Fenster unter „Fach“ zuordnen</span></h3>
      ${a.faecher.map(f => { const l = offen.filter(x => x.fach === f.id); return l.length ? `<div class="as-af-f" style="--c:${f.farbe}"><b><i></i>${AS.esc(f.name)}<span class="mini">${l.length}</span></b>${l.slice(0, 4).map(x => `<span class="as-af-a">${AS.esc(x.titel)}${x.faellig ? ` <span class="mini">${Z.kurz(x.faellig)}</span>` : ''}</span>`).join('')}</div>` : ''; }).join('') || '<p class="mini">Noch keine Aufgabe mit Fach. Öffne eine Aufgabe der Kategorie Berufsschule und wähle das Fach.</p>'}</section>`;
  }

  /* ---------- Fenster ---------- */
  function lfFenster(id) {
    const alt = id && (A().lernfelder || []).find(x => x.id === id);
    AS.fenster(`<h2 class="disp">${alt ? 'Lernfeld' : 'Neues Lernfeld'}</h2><div class="feld"><label>Name</label><input id="lf-n" value="${AS.esc(alt ? alt.name : '')}" placeholder="z. B. LF 3 Verwaltungshandeln" maxlength="80"></div>
      ${alt ? '' : '<div class="feld"><label>Themen, eins pro Zeile (optional)</label><textarea id="lf-t" rows="5"></textarea></div>'}
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="lf-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#lf-ok', el).onclick = () => { const n = AS.$('#lf-n', el).value.trim(); if (!n) { AS.ton('fehler'); return; }
        aendern(a => { a.lernfelder = a.lernfelder || []; if (alt) a.lernfelder.find(x => x.id === id).name = n; else { const t = (AS.$('#lf-t', el).value || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => ({ id: S.id(), name: x, ok: false })); const nid = S.id(); a.lernfelder.push({ id: nid, name: n, themen: t }); offenLF = nid; } });
        AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  function gesFenster(id) {
    const alt = id && (A().gesetze || []).find(x => x.id === id), g = alt ? { ...alt } : { norm: '', titel: '', notiz: '', url: '' };
    AS.fenster(`<h2 class="disp">${alt ? 'Paragraph' : 'Neuer Favorit'}</h2>
      <div class="zeile"><div class="feld"><label>Paragraph</label><input id="ge-n" value="${AS.esc(g.norm)}" placeholder="§ 35 VwVfG" maxlength="40"></div><div class="feld"><label>Worum geht's?</label><input id="ge-t" value="${AS.esc(g.titel)}" placeholder="Verwaltungsakt" maxlength="60"></div></div>
      <div class="feld"><label>Eigene Notiz</label><textarea id="ge-x" rows="3" maxlength="400">${AS.esc(g.notiz)}</textarea></div>
      <div class="feld"><label>Link (optional, z. B. für Landesrecht)</label><input id="ge-u" value="${AS.esc(g.url)}" placeholder="https://www.landesrecht.sachsen-anhalt.de/…" inputmode="url"></div>
      <p class="mini">Bei VwVfG, BGB, VwGO, SGB I und X, OWiG, AO, BDSG, BBiG, EStG und GG erzeuge ich den Link auf gesetze-im-internet.de selbst.</p>
      <div class="fuss">${alt ? `<button class="btn rot" id="ge-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ge-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#ge-ok', el).onclick = () => { const n = { norm: AS.$('#ge-n', el).value.trim(), titel: AS.$('#ge-t', el).value.trim(), notiz: AS.$('#ge-x', el).value.trim(), url: AS.$('#ge-u', el).value.trim() }; if (!n.norm) { AS.ton('fehler'); return; } if (n.url && !/^https:\/\//.test(n.url)) n.url = '';
        aendern(a => { a.gesetze = a.gesetze || []; if (alt) Object.assign(a.gesetze.find(x => x.id === id), n); else a.gesetze.push({ id: S.id(), ...n }); }); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
      const w = AS.$('#ge-weg', el); if (w) w.onclick = () => { aendern(a => a.gesetze = a.gesetze.filter(x => x.id !== id)); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  async function lfFoto(datei) {
    if (!AS.kiBild || !AS.kiBild.verfuegbar()) { AS.hinweis('Für das Auslesen braucht Nox Claude oder OpenAI im Studio.'); return; }
    AS.hinweis('Nox liest die Lernfelder …');
    try {
      const bild = await AS.kiBild.verkleinern(datei, 1800);
      const r = await AS.kiBild.lesen({ bild, auftrag: 'Das ist eine Übersicht aus dem Lehrplan einer Berufsschule. Lies die Lernfelder mit Nummer und Namen aus und, falls sichtbar, die Themen oder Inhalte je Lernfeld als kurze Stichpunkte. Erfinde nichts, was nicht im Bild steht.', schema: { type: 'object', properties: { lernfelder: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, themen: { type: 'array', items: { type: 'string' } } }, required: ['name'] } } }, required: ['lernfelder'] } });
      const l = ((r.daten || {}).lernfelder || []).filter(x => x && x.name);
      if (!l.length) { AS.hinweis('Im Bild habe ich keine Lernfelder gefunden.'); return; }
      aendern(a => { a.lernfelder = a.lernfelder || []; l.forEach(x => a.lernfelder.push({ id: S.id(), name: String(x.name).slice(0, 80), themen: (x.themen || []).slice(0, 30).map(t => ({ id: S.id(), name: String(t).slice(0, 80), ok: false })) })); });
      AS.ton('erledigt'); AS.hinweis(`${l.length} Lernfelder übernommen. Prüf sie kurz.`); AS.ausbildungNeu && AS.ausbildungNeu();
    } catch (x) { AS.hinweis(x.message || 'Das Lesen hat nicht geklappt.'); }
  }

  /* ---------- Ereignisse ---------- */
  function klick(e) {
    const t = e.target, a = t.closest('[data-as]')?.dataset.as;
    const lf = t.closest('[data-as-lf]'); if (lf) { offenLF = offenLF === lf.dataset.asLf ? null : lf.dataset.asLf; AS.ton('klick'); const s = t.closest('.as-lf'); if (s) { const n = document.createElement('div'); n.innerHTML = lernfelder(); s.replaceWith(n.firstElementChild); } return true; }
    const g = t.closest('[data-as-ges]'); if (g) { gesFenster(g.dataset.asGes); return true; }
    if (!a) return false;
    if (a === 'lf-neu') { lfFenster(null); return true; }
    if (a === 'lf-bearb') { lfFenster(t.closest('[data-as]').dataset.id); return true; }
    if (a === 'lf-weg') {
      const id = t.closest('[data-as]').dataset.id, lf = (A().lernfelder || []).find(y => y.id === id), tids = new Set(((lf && lf.themen) || []).map(x => x.id)), P = S.d.pruefung || {};
      const nk = (P.karten || []).filter(k => tids.has(k.thema)).length, nf = (P.fehler || []).filter(k => tids.has(k.thema)).length;
      /* Lernkarten und Fehlerheft-Fragen zu diesen Themen gehen mit, sonst bleiben sie ohne Thema übrig */
      AS.fragen('Lernfeld löschen?', `Die Themen darin werden mit gelöscht${nk || nf ? `, dazu ${[nk ? nk + (nk === 1 ? ' Lernkarte' : ' Lernkarten') : '', nf ? nf + (nf === 1 ? ' Frage' : ' Fragen') + ' aus dem Fehlerheft' : ''].filter(Boolean).join(' und ')}` : ''}.`, 'Löschen', () => {
        S.aendern(d => { d.ausbildung.lernfelder = d.ausbildung.lernfelder.filter(y => y.id !== id); if (d.pruefung) { d.pruefung.karten = (d.pruefung.karten || []).filter(k => !tids.has(k.thema)); d.pruefung.fehler = (d.pruefung.fehler || []).filter(k => !tids.has(k.thema)); } }, 'ausbildung');
        AS.ausbildungNeu && AS.ausbildungNeu();
      }); return true;
    }
    if (a === 'ges-neu') { gesFenster(null); return true; }
    return false;
  }
  function aenderung(e) {
    const th = e.target.dataset && e.target.dataset.asTh;
    if (th) { const [lid, tid] = th.split('|'), ok = e.target.checked; aendern(a => { const x = a.lernfelder.find(y => y.id === lid), y = x && x.themen.find(z => z.id === tid); if (y) { y.ok = ok; y.stand = ok ? 'ja' : (y.stand === 'ja' || !y.stand ? 'unsicher' : y.stand); } }, 'ausbildung-still'); e.target.closest('.as-th').classList.toggle('ok', ok); AS.ton(ok ? 'erledigt' : 'klick'); const s = e.target.closest('.as-lf'); if (s) { const kopf = s.querySelector('h3 .mini'), alle = (A().lernfelder || []).flatMap(x => x.themen || []); if (kopf) kopf.textContent = `${alle.filter(x => x.ok).length} von ${alle.length} Themen`; const b = s.querySelector('.as-bar b'); if (b) b.style.width = alle.filter(x => x.ok).length / Math.max(1, alle.length) * 100 + '%'; } return true; }
    if (e.target.matches && e.target.matches('[data-as-lffoto]') && e.target.files[0]) { lfFoto(e.target.files[0]); return true; }
    return false;
  }
  function taste(e) {
    const lid = e.target.dataset && e.target.dataset.asThneu;
    if (lid && e.key === 'Enter' && e.target.value.trim()) { const n = e.target.value.trim(); aendern(a => a.lernfelder.find(x => x.id === lid).themen.push({ id: S.id(), name: n, ok: false })); AS.ton('klick'); AS.ausbildungNeu && AS.ausbildungNeu(); setTimeout(() => { const f = document.querySelector(`[data-as-thneu="${lid}"]`); if (f) f.focus(); }, 60); return true; }
    return false;
  }

  AS.ausbildungSchule = { heuteKarte, bloecke, lernfelder, noten, gesetze, aufgabenNachFach, klick, aenderung, taste };
})();
