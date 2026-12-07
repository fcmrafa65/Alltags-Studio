/* Seite: Geld
   Was im Monat übrig bleibt: Einnahmen minus Fixkosten (aus „Verträge“) minus Ausgaben (inklusive gekaufter Geschenke) ·
   Ausgaben schnell eintragen · Sparziele mit Fortschritt. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const G = () => S.d.geld;
  const st = { main: null, monat: '' };
  const FARBEN = ['#5FD39A', '#4FD1E8', '#3B8CFF', '#B57BFF', '#FF9B6A', '#FFD36A'];
  const monatName = m => Z.MONATE[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
  const plusMonat = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const einnahmen = () => G().einnahmen.reduce((s, e) => s + AS.monatlich(e.betrag, e.intervall), 0);
  const fix = () => AS.vertraegeMonat ? AS.vertraegeMonat() : 0;
  function ausgaben(m) {
    const eigene = G().ausgaben.filter(a => (a.datum || '').startsWith(m)).map(a => ({ ...a, quelle: 'eigen' }));
    const gesch = AS.geschenke ? AS.geschenke.ausgaben(m).map(a => ({ ...a, quelle: 'geschenk' })) : [];
    const reisen = ((S.d.urlaub || {}).reisen || []).flatMap(r => (r.ausgaben || []).filter(a => (a.datum || '').startsWith(m)).map(a => ({ ...a, text: a.text + ' (' + r.name + ')', quelle: 'reise' })));
    return eigene.concat(gesch, reisen).sort((a, b) => (b.datum || '').localeCompare(a.datum || ''));
  }
  function render(art) {
    if (!st.monat) st.monat = Z.heute().slice(0, 7);
    const m = st.monat, ein = einnahmen(), fx = fix(), aus = ausgaben(m), summeAus = aus.reduce((s, a) => s + (+a.betrag || 0), 0), gesch = aus.filter(a => a.quelle === 'geschenk').reduce((s, a) => s + a.betrag, 0);
    const rest = ein - fx - summeAus;
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Geld</h1><div class="datum">${monatName(m)}</div>
      <div class="rechts"><button class="rund" data-g="zurueck" aria-label="Monat zurück">${AS.i('caret-left')}</button><button class="rund" data-g="vor" aria-label="Monat weiter">${AS.i('caret-right')}</button><button class="btn voll" data-g="ausgabe">${AS.i('plus')}Ausgabe</button></div></header>
      <div class="gd ${art || ''}">
        <section class="glas wg-k gd-sum" style="--v:0"><span class="mini">${monatName(m)} · übrig nach Fixkosten und Ausgaben</span><b class="disp gd-rest ${rest < 0 ? 'rot' : ''}">${AS.euro(rest, 2)}</b>
          ${ein ? AS.leiste(fx + summeAus, ein, rest < 0 ? '#FF6B6B' : '#5FD39A') : ''}
          <button class="gld-z" data-g="einnahmen"><span>${AS.i('arrow-down')}Einnahmen</span><b>${AS.euro(ein, 2)}</b></button>
          <button class="gld-z" data-g="fix"><span>${AS.i('file-text')}Fixkosten <small>aus Verträgen</small></span><b>− ${AS.euro(fx, 2)}</b></button>
          <div class="gld-z"><span>${AS.i('shopping-cart')}Ausgaben${gesch ? ` <small>davon Geschenke ${AS.euro(gesch, 2)}</small>` : ''}</span><b>− ${AS.euro(summeAus, 2)}</b></div>
          ${!ein ? `<p class="mini">Trag deine Einnahmen ein (z. B. Ausbildungsvergütung), dann rechne ich aus, was übrig bleibt.</p>` : ''}</section>
        <section class="glas wg-k gd-aus" style="--v:1"><h3>${AS.i('shopping-cart')}Ausgaben<span class="mini">${aus.length} im ${Z.MONATE[+m.slice(5) - 1]}</span></h3>
          <div class="gd-neu"><input id="gd-t" placeholder="Wofür? z. B. Tanken" maxlength="60" autocomplete="off"><input id="gd-b" placeholder="Betrag" inputmode="decimal" maxlength="9"><button class="btn voll" data-g="schnell">${AS.i('plus')}</button></div>
          ${aus.slice(0, 40).map(a => `<button class="gd-a" ${a.quelle === 'eigen' ? `data-aus="${a.id}"` : a.quelle === 'geschenk' ? `data-bezug="geschenk|${a.id}"` : ''}><span class="gd-ai">${AS.i(a.quelle === 'geschenk' ? 'gift' : a.quelle === 'reise' ? 'airplane' : 'shopping-cart')}</span><span class="gd-at">${AS.esc(a.text || 'Ausgabe')}<span class="mini">${a.datum ? Z.kurz(a.datum) : ''}</span></span><b>${AS.euro(a.betrag, 2)}</b></button>`).join('') || '<p class="mini">Noch nichts in diesem Monat.</p>'}</section>
        <section class="glas wg-k gd-spar" style="--v:2"><h3>${AS.i('target')}Sparziele<button class="btn klein" data-g="ziel-neu">${AS.i('plus')}Ziel</button></h3>
          ${G().sparziele.map((z, i) => `<button class="gd-sz" data-ziel="${z.id}" style="--c:${z.farbe};--v:${i}"><span class="gd-szk"><b>${AS.esc(z.name)}</b><span class="mini">${AS.euro(z.stand)} von ${AS.euro(z.ziel)}${z.stand >= z.ziel ? ' · geschafft' : ''}</span></span>${AS.leiste(z.stand, z.ziel, z.farbe)}</button>`).join('') || '<p class="mini">Leg ein Sparziel an, zum Beispiel Urlaub oder ein neues Handy.</p>'}</section>
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  function schnell() {
    const t = AS.$('#gd-t', st.main), b = AS.$('#gd-b', st.main), betrag = AS.zahlAus(b.value);
    if (!betrag) { AS.ton('fehler'); b.focus(); return; }
    const datum = st.monat === Z.heute().slice(0, 7) ? Z.heute() : st.monat + '-01';
    S.aendern(d => d.geld.ausgaben.push({ id: S.id(), datum, betrag, text: t.value.trim() || 'Ausgabe' }), 'geld');
    AS.ton('erledigt'); neu(); const f = AS.$('#gd-t', st.main); if (f && AS.geraet() !== 'handy') f.focus();
  }
  function ausgabeFenster(id) {
    const alt = id ? G().ausgaben.find(a => a.id === id) : null, a = alt ? { ...alt } : { id: S.id(), datum: Z.heute(), betrag: 0, text: '' };
    AS.fenster(`<h2 class="disp">${alt ? 'Ausgabe' : 'Neue Ausgabe'}</h2>
      <div class="feld"><label>Wofür</label><input id="ga-t" value="${AS.esc(a.text)}" maxlength="60"></div>
      <div class="zeile"><div class="feld"><label>Betrag</label><input id="ga-b" data-betrag data-schritt="1" value="${AS.zahlText(a.betrag)}"></div><div class="feld"><label>Datum</label><input id="ga-d" type="date" value="${a.datum}"></div></div>
      <div class="fuss">${alt ? `<button class="btn rot" id="ga-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ga-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        AS.$('#ga-ok', el).onclick = () => { a.text = AS.$('#ga-t', el).value.trim() || 'Ausgabe'; a.betrag = AS.zahlAus(AS.$('#ga-b', el).value); a.datum = AS.$('#ga-d', el).value || Z.heute(); if (!a.betrag) { AS.ton('fehler'); return; } S.aendern(d => { const l = d.geld.ausgaben, i = l.findIndex(x => x.id === a.id); if (i >= 0) l[i] = a; else l.push(a); }, 'geld'); AS.ton('erledigt'); zu(); neu(); };
        const w = AS.$('#ga-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Ausgabe gelöscht', () => S.aendern(d => d.geld.ausgaben = d.geld.ausgaben.filter(x => x.id !== a.id), 'geld'), neu); neu(); };
      });
  }
  function einnahmenFenster() {
    let l = JSON.parse(JSON.stringify(G().einnahmen));
    const zeilen = () => l.map((e, i) => `<div class="gd-ez"><input value="${AS.esc(e.name)}" data-en="${i}" placeholder="z. B. Ausbildungsvergütung" maxlength="40"><input value="${AS.zahlText(e.betrag)}" data-eb="${i}" inputmode="decimal" placeholder="Betrag" maxlength="9"><select data-ei="${i}">${AS.INTERVALLE.map(([k, n]) => `<option value="${k}" ${e.intervall === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="rund" data-ew="${i}" aria-label="Entfernen">${AS.i('trash')}</button></div>`).join('');
    AS.fenster(`<h2 class="disp">Einnahmen</h2><p class="mini" style="margin-top:-4px">Was regelmäßig reinkommt. Jährliches wird auf den Monat umgerechnet.</p><div id="gd-el">${zeilen()}</div>
      <button class="addc2" id="gd-en">${AS.i('plus')}Einnahme hinzufügen</button>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gd-eok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        const neuZ = () => AS.$('#gd-el', el).innerHTML = zeilen();
        el.oninput = el.onchange = e => { const t = e.target; if (t.dataset.en != null) l[+t.dataset.en].name = t.value; if (t.dataset.eb != null) l[+t.dataset.eb].betrag = AS.zahlAus(t.value); if (t.dataset.ei != null) l[+t.dataset.ei].intervall = t.value; };
        el.onclick = e => { if (e.target.closest('#gd-en')) { l.push({ id: S.id(), name: '', betrag: 0, intervall: 'monat' }); neuZ(); return; } const w = e.target.closest('[data-ew]'); if (w) { l.splice(+w.dataset.ew, 1); neuZ(); } };
        if (!l.length) { l.push({ id: S.id(), name: '', betrag: 0, intervall: 'monat' }); neuZ(); }
        AS.$('#gd-eok', el).onclick = () => { S.aendern(d => d.geld.einnahmen = l.filter(e => e.betrag), 'geld'); AS.ton('erledigt'); zu(); neu(); };
      });
  }
  function zielFenster(id) {
    const alt = id ? G().sparziele.find(z => z.id === id) : null, z = alt ? { ...alt } : { id: S.id(), name: '', ziel: 0, stand: 0, farbe: FARBEN[G().sparziele.length % FARBEN.length] };
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(z.name) : 'Neues Sparziel'}</h2>
      <div class="feld"><label>Wofür</label><input id="gz-n" value="${AS.esc(z.name)}" placeholder="z. B. Urlaub Sommer" maxlength="40"></div>
      <div class="zeile"><div class="feld"><label>Ziel</label><input id="gz-z" data-betrag data-schritt="50" value="${AS.zahlText(z.ziel)}"></div><div class="feld"><label>Schon gespart</label><input id="gz-s" data-betrag data-schritt="10" value="${AS.zahlText(z.stand)}"></div></div>
      ${alt ? `<div class="gd-ein"><span class="mini">Schnell einzahlen</span>${[10, 25, 50].map(v => `<button class="btn klein" data-plus="${v}">+ ${v} €</button>`).join('')}</div>` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="gz-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gz-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.onclick = e => { const p = e.target.closest('[data-plus]'); if (p) { const f = AS.$('#gz-s', el); f.value = AS.zahlText(AS.zahlAus(f.value) + +p.dataset.plus); AS.ton('klick'); } };
        AS.$('#gz-ok', el).onclick = () => { z.name = AS.$('#gz-n', el).value.trim(); z.ziel = AS.zahlAus(AS.$('#gz-z', el).value); z.stand = AS.zahlAus(AS.$('#gz-s', el).value); if (!z.name || !z.ziel) { AS.ton('fehler'); return; } const vorher = alt ? alt.stand < alt.ziel : true; S.aendern(d => { const l = d.geld.sparziele, i = l.findIndex(x => x.id === z.id); if (i >= 0) l[i] = z; else l.push(z); }, 'geld'); AS.ton('erledigt'); zu(); neu(); if (vorher && z.stand >= z.ziel) AS.hinweis(`Sparziel geschafft: ${AS.esc(z.name)}`); };
        const w = AS.$('#gz-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Sparziel gelöscht', () => S.aendern(d => d.geld.sparziele = d.geld.sparziele.filter(x => x.id !== z.id), 'geld'), neu); neu(); };
      });
  }
  function klick(e) {
    if (e.target.closest('[data-bezug]')) return;
    const a = e.target.closest('[data-g]')?.dataset.g;
    if (a === 'zurueck' || a === 'vor') { st.monat = plusMonat(st.monat, a === 'vor' ? 1 : -1); AS.ton('klick'); render('still'); return; }
    if (a === 'ausgabe') return ausgabeFenster(null);
    if (a === 'schnell') return schnell();
    if (a === 'einnahmen') return einnahmenFenster();
    if (a === 'fix') { location.hash = '#/vertraege'; return; }
    if (a === 'ziel-neu') return zielFenster(null);
    const au = e.target.closest('[data-aus]'); if (au) return ausgabeFenster(au.dataset.aus);
    const z = e.target.closest('[data-ziel]'); if (z) return zielFenster(z.dataset.ziel);
  }
  function taste(e) { if (e.key === 'Enter' && (e.target.id === 'gd-t' || e.target.id === 'gd-b')) { e.preventDefault(); schnell(); } }
  AS.geldAusgabe = i => { const a = { id: S.id(), datum: /^\d{4}-\d{2}-\d{2}$/.test(i.datum || '') ? i.datum : Z.heute(), betrag: AS.zahlAus(i.betrag), text: String(i.text || 'Ausgabe').slice(0, 60) }; S.aendern(d => d.geld.ausgaben.push(a), 'geld'); return a; };
  AS.geldMonat = m => { m = m || Z.heute().slice(0, 7); const aus = ausgaben(m).reduce((s, a) => s + (+a.betrag || 0), 0); return { einnahmen: einnahmen(), fix: fix(), ausgaben: aus, rest: einnahmen() - fix() - aus }; };
  AS.seiten.geld = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = m.onchange = null; }, neu: ['geld', 'vertraege', 'geschenke', 'alles'] };
})();
