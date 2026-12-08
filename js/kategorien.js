/* Kategorien: gemeinsam für Kalender und Aufgaben
   Frei anlegen, Farbe und Symbol wählen, umbenennen, löschen. */
(function () {
  const S = AS.store;
  AS.KAT_FARBEN = ['#3B8CFF', '#4FD1E8', '#9B8CFF', '#C77DFF', '#FF6FB0', '#FF6B6B', '#FF9B6A', '#FFD36A', '#C6E36A', '#5FD39A', '#2EC4B6', '#9AA3B5'];
  const SYMBOLE = ['briefcase', 'graduation-cap', 'student', 'soccer-ball', 'barbell', 'house', 'cake', 'gift', 'flag', 'star', 'heart', 'sparkle', 'book-open', 'note', 'note-pencil', 'check-square', 'calendar-blank', 'clock', 'timer', 'bell', 'lightbulb', 'paint-brush', 'film-strip', 'music-note', 'game-controller', 'users', 'user', 'pizza', 'fork-knife', 'coffee', 'shopping-cart', 'car', 'airplane', 'map-pin', 'first-aid', 'tooth', 'scissors', 'drop', 'lightning', 'moon', 'sun', 'cloud', 'key', 'gear', 'kanban', 'archive', 'confetti', 'exam'];
  AS.katSymbole = () => SYMBOLE.concat((S.d.bibliothek && S.d.bibliothek.icons || []).map(x => x.name || x.id)).filter((n, i, a) => n && AS.ICONS[n] && a.indexOf(n) === i);

  /* Kategorie vermuten: Name der Kategorie im Titel oder typische Wörter */
  const WOERTER = { amt: /(akte|bescheid|antrag|sachbearbeit|ausbilder|amt|büro|buero|kasse|haushalt|stelle)/i, schule: /(berichtsheft|berufsschule|schule|lernen|klausur|hausaufgabe|referat|prüfung|pruefung|lernkarten)/i, sport: /(training|spiel|laufen|fitness|torwart|trikot|sport)/i, privat: /(einkauf|putzen|aufräumen|aufraeumen|wäsche|waesche|arzt|friseur|geschenk|anrufen)/i };
  AS.aufgabeKat = function (titel) {
    const t = String(titel || '').toLowerCase(), k = S.d.kategorien;
    const name = k.find(x => x.name.length > 2 && t.includes(x.name.toLowerCase())); if (name) return name.id;
    for (const [id, re] of Object.entries(WOERTER)) if (re.test(t) && k.some(x => x.id === id)) return id;
    return null;
  };
  /* "#amt" oder "#Berufsschule" im Text */
  AS.katAusHashtag = function (text) {
    const m = String(text).match(/(?:^|\s)#([\wäöüß-]+)/i); if (!m) return { text, kat: null };
    const w = m[1].toLowerCase(), k = S.d.kategorien.find(x => x.id === w || x.name.toLowerCase() === w || x.name.toLowerCase().startsWith(w));
    return { text: text.replace(m[0], ' ').replace(/\s+/g, ' ').trim(), kat: k ? k.id : null };
  };
  AS.katChip = (k, extra = '') => `<span class="kat-chip" style="--k:${k.farbe}">${AS.i(k.icon || 'tag')}${AS.esc(k.name)}${extra}</span>`;

  /* Fenster zum Anlegen und Bearbeiten */
  AS.kategorieFenster = function (id, fertig) {
    const alt = id ? S.d.kategorien.find(x => x.id === id) : null;
    const k = alt ? { ...alt } : { name: '', farbe: AS.KAT_FARBEN[(S.d.kategorien.length * 5) % AS.KAT_FARBEN.length], icon: 'star' };
    const nutzung = alt ? S.d.termine.filter(t => t.kat === id).length + S.d.aufgaben.filter(a => a.kat === id).length : 0;
    const vorschau = () => `<div class="kf-vorschau" style="--k:${k.farbe}"><span class="kf-ic">${AS.i(k.icon || 'tag')}</span><b>${AS.esc(k.name || 'Neue Kategorie')}</b></div>`;
    AS.fenster(`<h2 class="disp">${alt ? 'Kategorie' : 'Neue Kategorie'}</h2>
      <div id="kf-v">${vorschau()}</div>
      <div class="feld"><label>Name</label><input id="kf-name" value="${AS.esc(k.name)}" maxlength="24" placeholder="z. B. Website"></div>
      <div class="feld"><label>Farbe</label><div class="kf-farben">${AS.KAT_FARBEN.map(f => `<button data-kf-f="${f}" class="${f.toLowerCase() === k.farbe.toLowerCase() ? 'an' : ''}" style="--f:${f}" aria-label="Farbe ${f}"></button>`).join('')}<label class="kf-eigen" title="Eigene Farbe" style="--f:${k.farbe}">${AS.i('paint-brush')}<input type="color" id="kf-farbe" value="${k.farbe}"></label></div><div class="kf-rad-z"><div id="kf-rad"></div><p class="mini">Am Farbrad drehen: außen kräftig, innen sanft. Oder oben eine fertige Farbe tippen.</p></div></div>
      <div class="feld"><label>Symbol</label><div class="kf-symbole">${AS.katSymbole().map(s => `<button data-kf-s="${s}" class="${s === k.icon ? 'an' : ''}" title="${s}">${AS.i(s)}</button>`).join('')}</div></div>
      <div class="fuss">${alt && S.d.kategorien.length > 1 ? `<button class="btn rot" id="kf-weg">${AS.i('trash')}Löschen</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="kf-ok">${AS.i('check')}${alt ? 'Speichern' : 'Anlegen'}</button></div>`, (el, zu) => {
      el.style.width = 'min(560px,100%)'; el.classList.add('kf');
      const neu = () => { const v = AS.$('#kf-v', el); v.innerHTML = vorschau(); };
      const rad = AS.farbrad ? AS.farbrad(AS.$('#kf-rad', el), k.farbe, hex => { k.farbe = hex; AS.$$('[data-kf-f]', el).forEach(x => x.classList.remove('an')); const e2 = AS.$('#kf-farbe', el); e2.value = hex; e2.parentNode.style.setProperty('--f', hex); neu(); }) : null;
      AS.$('#kf-name', el).oninput = e => { k.name = e.target.value; neu(); };
      AS.$('#kf-farbe', el).oninput = e => { k.farbe = e.target.value; rad && rad.setzen(k.farbe); AS.$$('[data-kf-f]', el).forEach(x => x.classList.remove('an')); e.target.parentNode.style.setProperty('--f', k.farbe); neu(); };
      el.onclick = e => {
        const f = e.target.closest('[data-kf-f]'); if (f) { k.farbe = f.dataset.kfF; rad && rad.setzen(k.farbe); AS.$$('[data-kf-f]', el).forEach(x => x.classList.toggle('an', x === f)); AS.ton('klick'); neu(); }
        const s = e.target.closest('[data-kf-s]'); if (s) { k.icon = s.dataset.kfS; AS.$$('[data-kf-s]', el).forEach(x => x.classList.toggle('an', x === s)); AS.ton('klick'); neu(); const ic = AS.$('.kf-ic', el); if (ic && S.d.einstellungen.wenigBewegung !== true) ic.animate([{ transform: 'scale(.6) rotate(-20deg)' }, { transform: 'scale(1.12) rotate(4deg)', offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.32,.64,1)' }); }
      };
      const ok = () => {
        k.name = AS.$('#kf-name', el).value.trim(); if (!k.name) { AS.ton('fehler'); AS.$('#kf-name', el).focus(); return; }
        let nid = id;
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
