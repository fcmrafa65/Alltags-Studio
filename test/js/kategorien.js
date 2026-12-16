/* Kategorien: gemeinsam für Kalender und Aufgaben
   Frei anlegen, Farbe und Symbol wählen, umbenennen, löschen. */
(function () {
  const S = AS.store;
  const SYMBOLE = ['briefcase', 'graduation-cap', 'student', 'soccer-ball', 'barbell', 'house', 'cake', 'gift', 'flag', 'star', 'heart', 'sparkle', 'book-open', 'note', 'note-pencil', 'check-square', 'calendar-blank', 'clock', 'timer', 'bell', 'lightbulb', 'paint-brush', 'film-strip', 'music-note', 'game-controller', 'users', 'user', 'pizza', 'fork-knife', 'coffee', 'shopping-cart', 'car', 'airplane', 'map-pin', 'first-aid', 'tooth', 'scissors', 'drop', 'lightning', 'moon', 'sun', 'cloud', 'key', 'gear', 'kanban', 'archive', 'confetti', 'exam'];
  AS.katSymbole = () => SYMBOLE.concat((S.d.bibliothek && S.d.bibliothek.icons || []).map(x => x.name || x.id)).filter((n, i, a) => n && AS.ICONS[n] && a.indexOf(n) === i);

  /* Kategorie vermuten: Name der Kategorie im Titel oder typische Wörter */
  const WOERTER = { amt: /(akte|bescheid|antrag|sachbearbeit|ausbilder|amt|büro|buero|kasse|haushalt|stelle)/i, schule: /(berichtsheft|berufsschule|schule|lernen|klausur|hausaufgabe|referat|prüfung|pruefung|lernkarten)/i, sport: /(training|spiel|laufen|fitness|torwart|trikot|sport)/i, privat: /(einkauf|putzen|aufräumen|aufraeumen|wäsche|waesche|arzt|friseur|geschenk|anrufen)/i };
  /* Nox lernt mit: Wörter aus bisherigen Aufgaben und Terminen zählen für ihre Kategorie */
  let gelernt = null, gelerntStand = '';
  function lernen() {
    const stand = S.d.aufgaben.length + ':' + S.d.termine.length;
    if (gelernt && stand === gelerntStand) return gelernt;
    const z = {};
    S.d.aufgaben.concat(S.d.termine).forEach(x => { if (!x.kat) return; String(x.titel || '').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(w => w.length > 3).forEach(w => { z[w] = z[w] || {}; z[w][x.kat] = (z[w][x.kat] || 0) + 1; }); });
    gelernt = z; gelerntStand = stand; return z;
  }
  AS.aufgabeKat = function (titel) {
    const t = String(titel || '').toLowerCase(), k = S.d.kategorien;
    const name = k.find(x => x.name.length > 2 && t.includes(x.name.toLowerCase())); if (name) return name.id;
    for (const [id, re] of Object.entries(WOERTER)) if (re.test(t) && k.some(x => x.id === id)) return id;
    const z = lernen(), punkte = {};
    t.split(/[^a-zäöüß0-9]+/).filter(w => w.length > 3).forEach(w => Object.entries(z[w] || {}).forEach(([kat, n]) => { punkte[kat] = (punkte[kat] || 0) + n; }));
    const best = Object.entries(punkte).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] >= 2 && k.some(x => x.id === best[0]) ? best[0] : null;
  };
  /* "#amt" oder "#Berufsschule" im Text */
  AS.katAusHashtag = function (text) {
    const m = String(text).match(/(?:^|\s)#([\wäöüß-]+)/i); if (!m) return { text, kat: null };
    const w = m[1].toLowerCase(), k = S.d.kategorien.find(x => x.id === w || x.name.toLowerCase() === w || x.name.toLowerCase().startsWith(w));
    return { text: text.replace(m[0], ' ').replace(/\s+/g, ' ').trim(), kat: k ? k.id : null };
  };
  AS.katChip = (k, extra = '') => `<span class="kat-chip ${k.farbe2 ? 'zwei' : ''}" style="${AS.katStil(k)}">${AS.katSym(k)}${AS.esc(k.name)}${extra}</span>`;

  /* Fenster zum Anlegen und Bearbeiten */
  AS.kategorieFenster = function (id, fertig) {
    const alt = id ? S.d.kategorien.find(x => x.id === id) : null;
    const k = alt ? { ...alt } : { name: '', farbe: AS.KAT_FARBEN[(S.d.kategorien.length * 5) % AS.KAT_FARBEN.length], icon: 'star' };
    const nutzung = alt ? S.d.termine.filter(t => t.kat === id).length + S.d.aufgaben.filter(a => a.kat === id).length : 0;
    const vorschau = () => `<div class="kf-vorschau ${k.farbe2 ? 'zwei' : ''}" style="${AS.katStil(k)}"><span class="kf-ic">${AS.katSym(k)}</span><b>${AS.esc(k.name || 'Neue Kategorie')}</b>${k.sticker ? AS.sticker(k.sticker, 'kf-stk') : ''}</div>`;
    AS.fenster(`<h2 class="disp">${alt ? 'Kategorie' : 'Neue Kategorie'}</h2>
      <div id="kf-v">${vorschau()}</div>
      <div class="feld"><label>Name</label><input id="kf-name" value="${AS.esc(k.name)}" maxlength="24" placeholder="z. B. Website"></div>
      <div class="wa-box" id="kf-wahl">${AS.wahl.html(k, { symbol: true, farbe: true, zwei: true, stil: true, sticker: true })}</div>
      <div class="fuss">${alt && S.d.kategorien.length > 1 ? `<button class="btn rot" id="kf-weg">${AS.i('trash')}Löschen</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="kf-ok">${AS.i('check')}${alt ? 'Speichern' : 'Anlegen'}</button></div>`, (el, zu) => {
      el.style.width = 'min(560px,100%)'; el.classList.add('kf');
      const neu = () => { const v = AS.$('#kf-v', el); v.innerHTML = vorschau(); };
      AS.wahl.binden(AS.$('#kf-wahl', el), k, { symbol: true, farbe: true, zwei: true, stil: true, sticker: true }, () => { neu(); const ic = AS.$('.kf-ic', el); if (ic && S.d.einstellungen.wenigBewegung !== true) ic.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.08)', offset: .7 }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.34,1.32,.64,1)' }); });
      AS.$('#kf-name', el).oninput = e => { k.name = e.target.value; neu(); };
      const ok = () => {
        k.name = AS.$('#kf-name', el).value.trim(); if (!k.name) { AS.ton('fehler'); AS.$('#kf-name', el).focus(); return; }
        let nid = id; AS.symbolMerken(k.icon); if (!k.farbe2) delete k.farbe2; if (!k.sticker) k.sticker = null;
        S.aendern(d => { if (alt) Object.assign(d.kategorien.find(x => x.id === id), k); else { nid = 'k' + S.id(); d.kategorien.push({ id: nid, ...k }); } }, 'alles');
        AS.ton('erledigt'); zu(); fertig && fertig(nid);
      };
      AS.$('#kf-ok', el).onclick = ok; AS.$('#kf-name', el).onkeydown = e => { if (e.key === 'Enter') ok(); };
      const weg = AS.$('#kf-weg', el);
      if (weg) weg.onclick = () => {
        const ersatz = S.d.kategorien.find(x => x.id !== id);
        AS.fragen ? AS.fragen(`„${alt.name}“ löschen?`, nutzung ? `${nutzung} Einträge bekommen die Kategorie „${ersatz.name}“.` : 'Sie wird nirgends benutzt.', 'Löschen', () => loeschen()) : loeschen();
        function loeschen() { S.aendern(d => { d.termine.forEach(t => { if (t.kat === id) t.kat = ersatz.id; }); d.aufgaben.forEach(a => { if (a.kat === id) a.kat = null; }); d.kategorien = d.kategorien.filter(x => x.id !== id); }, 'alles'); zu(); fertig && fertig(null); }
      };
    });
  };
})();
