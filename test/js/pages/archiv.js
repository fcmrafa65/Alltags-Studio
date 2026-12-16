/* Seite: Archiv
   Erledigtes und Gelöschtes nach Herkunft · bleibt 90 Tage · Wiederherstellen fliegt zurück zur Seite ·
   endgültig löschen mit Rückfrage */
(function () {
  const S = AS.store, Z = AS.zeit, TAGE = 90;
  const WEICH = 'cubic-bezier(.22,1,.36,1)';
  const QUELLEN = {
    Aufgaben: { icon: 'check-square', farbe: '#3B8CFF', seite: 'aufgaben' },
    Termine: { icon: 'calendar-blank', farbe: '#4FD1E8', seite: 'kalender' },
    Ideen: { icon: 'lightbulb', farbe: '#FFD36A', seite: 'ideen' },
    Projekte: { icon: 'kanban', farbe: '#9B8CFF', seite: 'projekte' },
    Geburtstage: { icon: 'cake', farbe: '#FF6FB0', seite: 'geburtstage' }
  };
  const q = n => QUELLEN[n] || { icon: 'archive', farbe: '#9aa3b5', seite: 'heute' };
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const A = () => S.d.archiv;
  const st = { main: null, filter: null };
  const alter = e => -Z.tageBis(e.am);
  const rest = e => Math.max(0, TAGE - alter(e));

  function gruppe(e) { const a = alter(e); return a <= 0 ? 'Heute' : a === 1 ? 'Gestern' : a < 7 ? 'Letzte 7 Tage' : a < 31 ? 'Letzter Monat' : 'Älter'; }
  function zeile(e, i) {
    const k = q(e.quelle), r = rest(e);
    return `<div class="az ${r <= 15 ? 'bald-weg' : ''}" data-a="${e.id}" style="--c:${k.farbe};--v:${i}">
      <span class="az-ic">${AS.i(k.icon)}</span>
      <span class="az-t"><b>${AS.esc(e.titel || 'Eintrag')}</b><span class="mini">${AS.esc(e.quelle)}${e.info ? ' · ' + AS.esc(e.info) : ''}</span></span>
      <span class="az-rest" title="Wird in ${r} Tagen gelöscht"><span class="mini">noch ${r} T.</span><i style="--r:${r / TAGE}"></i></span>
      <button class="rund" data-wieder="${e.id}" title="Wiederherstellen">${AS.i('arrow-u-up-left')}</button>
      <button class="rund weg" data-weg="${e.id}" title="Endgültig löschen">${AS.i('trash')}</button></div>`;
  }
  function liste() {
    const l = A().filter(e => !st.filter || e.quelle === st.filter);
    if (!A().length) return `<div class="glas leer-gross">${AS.i('archive')}<h2 class="disp">Archiv ist leer</h2><p>Erledigte Aufgaben und alles, was du löschst, landet hier. Nach 90 Tagen räume ich automatisch auf, damit der Speicher frei bleibt.</p></div>`;
    if (!l.length) return '<p class="mini" style="padding:20px">Nichts in dieser Kategorie.</p>';
    const reihen = ['Heute', 'Gestern', 'Letzte 7 Tage', 'Letzter Monat', 'Älter'];
    let v = 0;
    return reihen.map(g => { const drin = l.filter(e => gruppe(e) === g); return drin.length ? `<section class="ag"><h3>${g}<span class="mini">${drin.length}</span></h3><div class="glas ag-l">${drin.map(e => zeile(e, v++)).join('')}</div></section>` : ''; }).join('');
  }
  function oben() {
    const l = A(), aeltest = l.reduce((m, e) => Math.max(m, alter(e)), 0), bald = l.filter(e => rest(e) <= 7).length;
    const da = new Set(l.map(e => e.quelle)), quellen = [...Object.keys(QUELLEN).filter(n => da.has(n)), ...[...da].filter(n => !QUELLEN[n])];
    return `<section class="glas ainf"><div class="ainf-t">${AS.i('clock-countdown')}<div><b>Einträge bleiben 90 Tage</b><span class="mini">${!l.length ? 'Gerade ist nichts drin.' : bald ? `${bald} Eintr${bald === 1 ? 'ag wird' : 'äge werden'} in den nächsten 7 Tagen gelöscht.` : `Der älteste Eintrag ist ${aeltest} Tag${aeltest === 1 ? '' : 'e'} alt.`}</span></div></div>
      <div class="ainf-b"><i style="--p:${Math.min(1, aeltest / TAGE)}"></i></div><div class="ainf-l mini"><span>heute</span><span>90 Tage</span></div></section>
      <div class="k-filter a-filter">${[[null, 'Alle', '#fff'], ...quellen.map(n => [n, n, q(n).farbe])].map(([id, n, f]) => `<button class="fchip ${st.filter === id ? 'an' : ''} ${id ? '' : 'alle'}" data-filter="${id || ''}" style="--k:${f}">${id ? AS.i(q(id).icon) : ''}${n}<span class="fz">${id ? l.filter(e => e.quelle === id).length : l.length}</span></button>`).join('')}</div>`;
  }
  function render(art) {
    st.main.innerHTML = `<header class="kopf"><h1 class="disp">Archiv</h1><div class="datum">${A().length} Eintr${A().length === 1 ? 'ag' : 'äge'}</div>
      <div class="rechts">${A().length ? `<button class="btn rot" data-a-alles>${AS.i('broom')}Alles leeren</button>` : ''}</div></header>
      <div class="arch ${art || 'auf'}"><div id="a-oben">${oben()}</div><div id="a-liste">${liste()}</div></div>`;
  }
  function neuZeichnen() {
    if (!A().length) { render('still'); return; }
    AS.$('#a-liste', st.main).innerHTML = liste(); AS.$('#a-oben', st.main).innerHTML = oben();
    AS.$('.arch', st.main).className = 'arch still'; const d = AS.$('.kopf .datum', st.main); if (d) d.textContent = `${A().length} Eintr${A().length === 1 ? 'ag' : 'äge'}`;
  }
  function fliessend(fn) {
    const v = {}; AS.$$('[data-a]', st.main).forEach(el => v[el.dataset.a] = el.getBoundingClientRect());
    fn(); if (tempo() < 1) return;
    AS.$$('[data-a]', st.main).forEach(el => { const a = v[el.dataset.a], n = el.getBoundingClientRect(); if (a) { const dy = a.top - n.top; if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 420, easing: WEICH }); } else el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: WEICH }); });
  }

  /* Zurück an die Herkunft */
  function zurueckLegen(e) {
    const x = e.daten; if (!x) return false;
    S.aendern(d => {
      const rein = (arr, vorn) => { if (!arr.some(y => y.id === x.id)) vorn ? arr.unshift(x) : arr.push(x); };
      if (e.quelle === 'Aufgaben') rein(d.aufgaben);
      else if (e.quelle === 'Termine') rein(d.termine);
      else if (e.quelle === 'Ideen') rein(d.ideen.karten, true);
      else if (e.quelle === 'Projekte') rein(d.projekte.karten, true);
      else if (e.quelle === 'Geburtstage') rein(d.geburtstage);
      d.archiv = d.archiv.filter(y => y.id !== e.id);
    }, 'alles-still');
    return true;
  }
  function wiederherstellen(id) {
    const e = A().find(x => x.id === id), k = q(e.quelle), z = AS.$(`[data-a="${id}"]`, st.main);
    if (!e.daten) { AS.hinweis('Dieser Eintrag lässt sich nicht wiederherstellen.'); return; }
    const ziel = [`.sb [data-geh="${k.seite}"]`, `.tabs [data-geh="${k.seite}"]`, '.tabs [data-aktion="mehr"]'].map(s => AS.$(s)).find(x => x && x.getBoundingClientRect().width > 0);
    const fertig = () => { zurueckLegen(e); fliessend(() => neuZeichnen()); AS.ton('erledigt'); AS.hinweis(`„${AS.esc(e.titel)}“ ist zurück in ${AS.esc(e.quelle)}`, 'Ansehen', () => location.hash = '#/' + k.seite); };
    if (!z || !ziel || tempo() < 1) { fertig(); return; }
    const a = z.getBoundingClientRect(), b = ziel.getBoundingClientRect(), g = z.cloneNode(true);
    g.classList.add('fliegt'); g.style.cssText += `;position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;margin:0;z-index:95;pointer-events:none;transform-origin:left center`;
    document.body.appendChild(g); z.style.visibility = 'hidden';
    g.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.92)', offset: .25, opacity: 1 }, { transform: `translate(${b.left + 16 - a.left}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.16)`, opacity: .25 }], { duration: 820, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
      g.remove(); ziel.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: `0 0 0 3px ${k.farbe}aa,0 0 26px ${k.farbe}99` }, { boxShadow: '0 0 0 0 transparent' }], { duration: 700 }); fertig();
    };
  }
  function loeschen(id) {
    const e = A().find(x => x.id === id);
    AS.fragen('Endgültig löschen?', `„${AS.esc(e.titel)}“ ist danach wirklich weg und lässt sich nicht mehr wiederherstellen.`, 'Löschen', () => {
      const z = AS.$(`[data-a="${id}"]`, st.main);
      const weg = () => { S.aendern(d => d.archiv = d.archiv.filter(x => x.id !== id), 'archiv-still'); fliessend(() => neuZeichnen()); AS.ton('zu'); };
      if (z && tempo() === 1) { const h = z.offsetHeight; z.style.overflow = 'hidden'; z.animate([{ height: h + 'px', opacity: 1, transform: 'none' }, { height: h + 'px', opacity: .4, transform: 'scaleX(.9)', offset: .4 }, { height: '0px', opacity: 0, transform: 'scaleX(.7)', paddingTop: 0, paddingBottom: 0 }], { duration: 380, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' }).onfinish = weg; } else weg();
    });
  }

  function klick(ev) {
    const t = ev.target;
    const w = t.closest('[data-wieder]'); if (w) return wiederherstellen(w.dataset.wieder);
    const l = t.closest('[data-weg]'); if (l) return loeschen(l.dataset.weg);
    const f = t.closest('[data-filter]');
    if (f) { const id = f.dataset.filter || null; if (id === st.filter) return; st.filter = id; AS.$$('[data-filter]', st.main).forEach(b => b.classList.toggle('an', b === f)); AS.ton('klick'); fliessend(() => { AS.$('#a-liste', st.main).innerHTML = liste(); }); return; }
    if (t.closest('[data-a-alles]')) AS.fragen('Archiv leeren?', `Alle ${A().length} Einträge werden endgültig gelöscht.`, 'Alles leeren', () => { S.aendern(d => d.archiv = [], 'archiv-still'); st.filter = null; render('auf'); AS.ton('zu'); });
  }

  AS.seiten.archiv = {
    render(m) { st.main = m; if (st.filter && !A().some(e => e.quelle === st.filter)) st.filter = null; render('auf'); m.onclick = klick; m.onkeydown = null; m.oninput = null; m.onchange = null; },
    neu: ['archiv', 'alles']
  };
})();
