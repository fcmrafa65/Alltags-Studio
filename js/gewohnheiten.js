/* Gewohnheiten mit Serien
   Eigene Gewohnheiten (z. B. Lernen, Wasser, Dehnen) mit Wochentagen. Abhaken auf „Heute“ oder per Nox.
   Die Flamme zählt, wie viele fällige Tage am Stück geschafft sind. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const G = () => S.d.gewohnheiten;
  const ICONS = ['book-open', 'drop', 'barbell', 'moon', 'sun', 'heart', 'music-note', 'paint-brush', 'note-pencil', 'graduation-cap', 'fork-knife', 'star'];
  const FARBEN = ['#4FD1E8', '#3B8CFF', '#5FD39A', '#FFD36A', '#FF9B6A', '#FF6FB0', '#B57BFF'];
  const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], REIHE = [1, 2, 3, 4, 5, 6, 0];
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;

  const faellig = (g, iso) => !(g.tage && g.tage.length) || g.tage.includes(Z.datum(iso).getDay());
  const erledigt = (g, iso) => ((G().log || {})[iso] || []).includes(g.id);
  function serie(g) {
    let n = 0, d = Z.heute(), schritte = 0;
    if (!erledigt(g, d)) d = Z.plusTage(d, -1); // heute zählt erst nach dem Abhaken, bricht aber nicht ab
    while (schritte++ < 400) {
      if (g.seit && d < g.seit) break;
      if (faellig(g, d)) { if (erledigt(g, d)) n++; else break; }
      d = Z.plusTage(d, -1);
    }
    return n;
  }
  const besteSerie = () => Math.max(0, ...G().liste.map(serie));
  function umschalten(id, iso, wert) {
    iso = iso || Z.heute(); let jetzt;
    S.aendern(d => { const l = d.gewohnheiten.log[iso] = d.gewohnheiten.log[iso] || []; const i = l.indexOf(id); jetzt = wert === undefined ? i < 0 : wert; if (jetzt && i < 0) l.push(id); if (!jetzt && i >= 0) l.splice(i, 1); if (!l.length) delete d.gewohnheiten.log[iso]; }, 'widgets');
    return jetzt;
  }

  /* ---------- Widget auf „Heute“ ---------- */
  function widget() {
    const h = Z.heute(), l = G().liste.filter(g => faellig(g, h));
    if (!G().liste.length) return `<h3>${AS.i('target')}Gewohnheiten</h3><div class="leer">${AS.i('target')}Noch keine Gewohnheiten.<button class="btn klein" data-gw="verwalten">${AS.i('plus')}Anlegen</button></div>`;
    const fertig = l.filter(g => erledigt(g, h)).length;
    return `<h3>${AS.i('target')}Gewohnheiten<span class="mini">${fertig} von ${l.length}</span><button class="rund" data-gw="verwalten" title="Gewohnheiten bearbeiten">${AS.i('pencil-simple')}</button></h3>
      <div class="gw-l">${l.map(g => { const ok = erledigt(g, h), s = serie(g); return `<button class="gw-z ${ok ? 'ok' : ''}" data-gw-id="${g.id}" style="--c:${g.farbe}"><span class="gw-ic">${AS.i(ok ? 'check' : g.icon || 'target')}</span><span class="gw-n">${AS.esc(g.name)}<span class="gw-w">${woche(g)}</span></span><span class="gw-s ${s ? '' : 'null'}" title="${s} Tage am Stück">${flamme()}${s}</span></button>`; }).join('') || '<p class="mini">Heute ist nichts fällig.</p>'}</div>`;
  }
  function woche(g) { const h = Z.heute(); return [-6, -5, -4, -3, -2, -1, 0].map(o => { const d = Z.plusTage(h, o); return `<i class="${!faellig(g, d) ? 'frei' : erledigt(g, d) ? 'ja' : o === 0 ? 'heute' : 'nein'}"></i>`; }).join(''); }
  const flamme = () => `<svg viewBox="0 0 24 24" class="flamme2"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-4 2.5-5 .2 1.8 1 3 2.5 3.5C11 9 11 5.5 12 2z"/></svg>`;
  if (AS.WIDGETS) AS.WIDGETS.gewohnheiten = { name: 'Gewohnheiten', icon: 'target', w: 1, h: 2, render: widget };

  document.addEventListener('click', e => {
    const z = e.target.closest('[data-gw-id]');
    if (z && !z.closest('.bearbeiten')) {
      const jetzt = umschalten(z.dataset.gwId); AS.ton(jetzt ? 'erledigt' : 'klick');
      const g = G().liste.find(x => x.id === z.dataset.gwId), s = g ? serie(g) : 0;
      if (jetzt && s >= 3 && [3, 7, 14, 21, 30, 50, 100].includes(s)) AS.hinweis(`${s} Tage am Stück: ${AS.esc(g.name)}`);
      setTimeout(() => { const n = document.querySelector(`[data-gw-id="${z.dataset.gwId}"]`); if (n && jetzt && tempo() === 1) n.querySelector('.gw-ic').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.32,.64,1)' }); }, 30);
      return;
    }
    if (e.target.closest('[data-gw="verwalten"]')) verwalten();
  });

  /* ---------- Verwalten ---------- */
  function verwalten() {
    let liste = JSON.parse(JSON.stringify(G().liste));
    const zeile = (g, i) => `<div class="gwv" data-i="${i}"><button class="gwv-ic" data-ic="${i}" style="--c:${g.farbe}" title="Symbol und Farbe ändern">${AS.i(g.icon || 'target')}</button>
      <input value="${AS.esc(g.name)}" data-name="${i}" maxlength="30" aria-label="Name">
      <span class="gwv-t">${REIHE.map(t => `<button class="${!(g.tage && g.tage.length) || g.tage.includes(t) ? 'an' : ''}" data-tag="${i}-${t}" title="${TAGE[t]}">${TAGE[t][0]}</button>`).join('')}</span>
      <button class="rund" data-weg="${i}" aria-label="Entfernen">${AS.i('trash')}</button></div>`;
    AS.fenster(`<h2 class="disp">Gewohnheiten</h2><p class="mini" style="margin-top:-4px">Symbol antippen für Symbol und Farbe, Wochentage an- und abschalten. Alle Tage an heißt: jeden Tag.</p>
      <div id="gwv-l">${liste.map(zeile).join('')}</div>
      <label class="eingabe" style="margin-top:8px">${AS.i('plus')}<input id="gwv-neu" placeholder="Neue Gewohnheit, z. B. 20 Minuten lernen" maxlength="30"></label>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gwv-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        const neu = () => AS.$('#gwv-l', el).innerHTML = liste.map(zeile).join('');
        el.oninput = e => { const i = e.target.dataset.name; if (i != null) liste[+i].name = e.target.value; };
        el.onclick = e => {
          const t = e.target.closest('button'); if (!t) return;
          if (t.dataset.ic != null) { const g = liste[+t.dataset.ic]; AS.ton('auf'); AS.wahl.fenster({ icon: g.icon || 'target', farbe: g.farbe || FARBEN[0] }, { titel: 'Gewohnheit', name: g.name || 'Gewohnheit' }, st => { g.icon = st.icon; g.farbe = st.farbe; neu(); }); }
          if (t.dataset.tag) { const [i, tag] = t.dataset.tag.split('-').map(Number), g = liste[i]; let s = g.tage && g.tage.length ? [...g.tage] : [0, 1, 2, 3, 4, 5, 6]; s = s.includes(tag) ? s.filter(x => x !== tag) : [...s, tag]; g.tage = s.length === 7 ? [] : s; if (!s.length) g.tage = [tag]; neu(); AS.ton('klick'); }
          if (t.dataset.weg != null) { liste.splice(+t.dataset.weg, 1); neu(); AS.ton('zu'); }
        };
        AS.$('#gwv-neu', el).onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { liste.push({ id: S.id(), name: e.target.value.trim(), icon: ICONS[liste.length % ICONS.length], farbe: FARBEN[liste.length % FARBEN.length], tage: [], seit: Z.heute() }); e.target.value = ''; neu(); AS.ton('klick'); } };
        AS.$('#gwv-ok', el).onclick = () => {
          const n = AS.$('#gwv-neu', el).value.trim(); if (n) liste.push({ id: S.id(), name: n, icon: ICONS[liste.length % ICONS.length], farbe: FARBEN[liste.length % FARBEN.length], tage: [], seit: Z.heute() });
          S.aendern(d => d.gewohnheiten.liste = liste.filter(g => g.name.trim()), 'widgets'); AS.ton('erledigt'); zu();
          if (AS.aktiveSeite === 'heute' && AS.stillNeu) AS.stillNeu('gewohnheiten');
        };
      });
  }

  /* Für Nox, Rückblick und Hinweise */
  AS.gewohnheiten = {
    liste: () => G().liste, faellig, erledigt, serie, besteSerie, umschalten, verwalten,
    finden(name) { const n = String(name || '').toLowerCase(); return G().liste.find(g => g.name.toLowerCase() === n) || G().liste.find(g => g.name.toLowerCase().includes(n) || n.includes(g.name.toLowerCase())); },
    quote(von, bis) { let soll = 0, ist = 0; for (let d = von; d <= bis; d = Z.plusTage(d, 1)) G().liste.forEach(g => { if ((!g.seit || d >= g.seit) && faellig(g, d)) { soll++; if (erledigt(g, d)) ist++; } }); return { soll, ist }; }
  };
})();
