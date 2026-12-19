/* Wochenrückblick
   Sonntags (und Montag bis mittags, falls noch nicht angesehen) erscheint auf „Heute“ eine Karte:
   was du geschafft hast, neue Noten, Stimmung, Gewohnheiten, Ausgaben, und was nächste Woche ansteht.
   Nox liest ihn auf Wunsch vor. */
(function () {
  const S = AS.store, Z = AS.zeit, E = () => S.d.einstellungen;
  const STIMMUNG = ['', 'schlecht', 'mäh', 'okay', 'gut', 'super'];
  function woche() {
    const h = Z.heute(), wt = Z.datum(h).getDay();
    const ende = wt === 0 ? h : Z.plusTage(h, -wt); // letzter Sonntag (oder heute)
    return { von: Z.plusTage(ende, -6), bis: ende, id: ende };
  }
  let erzwungen = false; // „Rückblick zeigen“ von Hand: bleibt sichtbar, bis „Gelesen“
  function soll() {
    if (erzwungen) return true;
    if (E().rueckblick === false) return false;
    const h = Z.heute(), wt = Z.datum(h).getDay(), w = woche();
    if (E().rueckblickAm === w.id) return false;
    // Sonntags ab der Uhrzeit des Tagesabschlusses (Standard 20 Uhr), am Montag noch bis mittags
    const ab = (E().abschluss && E().abschluss.zeit) || '20:00';
    return (wt === 0 && Z.jetztHM() >= ab) || (wt === 1 && Z.jetztHM() < '12:00');
  }
  const termineAm = iso => S.d.termine.filter(t => t.datum === iso || (t.bis && t.datum < iso && iso <= t.bis)).concat(AS.wiederholTermine ? AS.wiederholTermine(iso) : [], AS.ausbildungTermine ? AS.ausbildungTermine(iso).filter(t => !String(t.id).startsWith('v-b-')) : [], AS.weitereTermine ? AS.weitereTermine(iso) : [], AS.geburtstagTermine ? AS.geburtstagTermine(iso) : []);
  function daten() {
    const { von, bis } = woche(), d = S.d, tage = []; for (let x = von; x <= bis; x = Z.plusTage(x, 1)) tage.push(x);
    const erledigt = d.aufgaben.filter(a => a.erledigt && a.erledigtAm >= von && a.erledigtAm <= bis);
    const termine = tage.reduce((n, t) => n + termineAm(t).length, 0);
    const noten = ((d.ausbildung || {}).noten || []).filter(n => n.datum >= von && n.datum <= bis).map(n => ({ ...n, fach: ((d.ausbildung.faecher || []).find(f => f.id === n.fach) || {}).name || '' }));
    const st = tage.map(t => (d.journal[t] || {}).stimmung).filter(Boolean), stimmung = st.length ? st.reduce((a, b) => a + b, 0) / st.length : null;
    const gw = AS.gewohnheiten ? AS.gewohnheiten.quote(von, bis) : { soll: 0, ist: 0 }, serie = AS.gewohnheiten ? AS.gewohnheiten.besteSerie() : 0;
    const ausgaben = ((d.geld || {}).ausgaben || []).filter(a => a.datum >= von && a.datum <= bis).reduce((s, a) => s + (+a.betrag || 0), 0);
    const n0 = Z.plusTage(bis, 1), naechste = []; for (let x = n0; x <= Z.plusTage(n0, 6); x = Z.plusTage(x, 1)) termineAm(x).forEach(t => naechste.push({ ...t, tag: x }));
    const wichtig = naechste.filter(t => t.kat === 'schule' || t.kat === 'geb' || /kündigen|prüfung|klassenarbeit|test|reise/i.test(t.titel)).slice(0, 4);
    return { von, bis, erledigt, termine, noten, stimmung, gw, serie, ausgaben, naechsteZahl: naechste.length, wichtig };
  }
  function karte() {
    const x = daten(), quote = x.gw.soll ? Math.round(x.gw.ist / x.gw.soll * 100) : null;
    const z = (wert, text, icon) => `<div class="rb-z"><span class="rb-ic">${AS.i(icon)}</span><b class="disp">${wert}</b><span class="mini">${text}</span></div>`;
    return `<section class="wg glas rb-karte" id="rueckblick" data-w="4"><h3>${AS.i('sparkle')}Dein Wochenrückblick<span class="mini">${Z.kurz(x.von)} bis ${Z.kurz(x.bis)}</span></h3>
      <div class="rb-g">${z(x.erledigt.length, x.erledigt.length === 1 ? 'Aufgabe erledigt' : 'Aufgaben erledigt', 'check-circle')}${z(x.termine, x.termine === 1 ? 'Termin' : 'Termine', 'calendar-blank')}
        ${quote != null ? z(quote + ' %', 'Gewohnheiten geschafft', 'target') : ''}${x.serie ? z(x.serie, x.serie === 1 ? 'Tag beste Serie' : 'Tage beste Serie', 'lightning') : ''}
        ${x.stimmung ? z(STIMMUNG[Math.round(x.stimmung)], 'Stimmung im Schnitt', 'smiley') : ''}${x.ausgaben ? z(AS.euro(x.ausgaben), 'ausgegeben', 'chart-line-up') : ''}</div>
      ${x.noten.length ? `<p class="rb-t">${AS.i('graduation-cap')}Neue Noten: ${x.noten.map(n => `${AS.esc(n.fach)} ${String(n.note).replace('.', ',')}`).join(', ')}</p>` : ''}
      ${AS.sicherung ? (z => `<p class="rb-t">${AS.i('cloud-check')}${z && Date.now() - z < 8 * 864e5 ? 'Deine Daten sind gesichert, zuletzt ' + new Date(z).toLocaleDateString('de-DE', { weekday: 'long' }) + '.' : 'Diese Woche gab es noch keine Sicherung. Ich lege gleich eine an.'}</p>`)(AS.sicherung.zuletzt()) : ''}
      <p class="rb-t">${AS.i('calendar-dots')}Nächste Woche: ${x.naechsteZahl} Termine${x.wichtig.length ? ', darunter ' + x.wichtig.map(t => `${AS.esc(t.titel)} (${Z.TAGE[Z.datum(t.tag).getDay()].slice(0, 2)})`).join(', ') : ''}.</p>
      <div class="ta-fuss">${E().figur && E().figur.an && AS.nox ? `<button class="btn" data-rb="vorlesen">${AS.i('speaker-high')}Nox liest vor</button>` : ''}<button class="btn voll" data-rb="fertig">${AS.i('check')}Gelesen</button></div></section>`;
  }
  function text() {
    const x = daten(), t = [`Deine Woche: ${x.erledigt.length} Aufgaben erledigt und ${x.termine} Termine.`];
    if (x.gw.soll) t.push(`Gewohnheiten hast du zu ${Math.round(x.gw.ist / x.gw.soll * 100)} Prozent geschafft${x.serie >= 3 ? ', deine beste Serie steht bei ' + x.serie + ' Tagen' : ''}.`);
    if (x.noten.length) t.push('Neue Noten: ' + x.noten.map(n => n.fach + ' ' + String(n.note).replace('.', ',')).join(', ') + '.');
    if (x.stimmung) t.push(`Deine Stimmung war im Schnitt ${STIMMUNG[Math.round(x.stimmung)]}.`);
    t.push(`Nächste Woche stehen ${x.naechsteZahl} Termine an${x.wichtig.length ? ', wichtig sind ' + x.wichtig.map(w => w.titel).join(', ') : ''}.`);
    return t.join(' ');
  }
  function einsetzen(main) {
    main = main || document.getElementById('haupt');
    const raster = main && main.querySelector('#raster'), alt = main && main.querySelector('#rueckblick');
    if (!raster || raster.classList.contains('bearbeiten') || AS.aktiveSeite !== 'heute' || !soll()) { if (alt) alt.remove(); return; }
    if (!alt) sichernZumRueckblick();
    const neu = karte(); if (alt) { if (alt.dataset.html !== neu) { alt.outerHTML = neu; const k = document.getElementById('rueckblick'); if (k) { k.dataset.html = neu; k.style.animation = 'none'; } } return; }
    raster.insertAdjacentHTML('afterbegin', neu); const k = document.getElementById('rueckblick'); if (k) k.dataset.html = neu;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rb]'); if (!b) return;
    if (b.dataset.rb === 'vorlesen' && AS.nox) { AS.nox.zeigen && AS.nox.zeigen(); AS.nox.sagen(text(), { mitText: true }); }
    if (b.dataset.rb === 'fertig') { erzwungen = false; S.aendern(d => d.einstellungen.rueckblickAm = woche().id, 'still'); AS.ton('erledigt'); const k = document.getElementById('rueckblick'); if (k) { k.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 260 }).onfinish = () => k.remove(); } }
  });
  const seite = AS.seiten && AS.seiten.heute;
  if (seite) { const alt = seite.render; seite.render = function (main) { alt.call(this, main); einsetzen(main); }; }
  S.an('alles', () => setTimeout(() => { if (AS.aktiveSeite === 'heute') einsetzen(); }, 0));
  // Zum Rückblick gehört eine frische Sicherung, falls die letzte älter als fünf Tage ist
  function sichernZumRueckblick() { if (AS.sicherung && Date.now() - AS.sicherung.zuletzt() > 5 * 864e5) AS.sicherung.anlegen('Wochenrückblick').catch(() => { }); }
  AS.rueckblick = { daten, text, soll, einsetzen, zeigen() { erzwungen = true; if (location.hash !== '#/heute') location.hash = '#/heute'; setTimeout(() => einsetzen(), 500); } };
})();
