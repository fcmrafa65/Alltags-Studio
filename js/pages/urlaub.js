/* Seite: Urlaub und Ausflüge
   Urlaubstage aus dem Kalender werden mit einem Tipp zur Reise · Countdown, Budget mit Ausgaben,
   Packliste zum Abhaken und Ideen vor Ort. Reisen stehen im Kalender, Ausgaben fließen in „Geld“. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const U = () => S.d.urlaub;
  const st = { main: null, reise: null };
  const PACK = ['Ausweis', 'Bankkarte und etwas Bargeld', 'Handy und Ladekabel', 'Powerbank', 'Kopfhörer', 'Zahnbürste und Zahnpasta', 'Duschzeug', 'Kleidung', 'Schlafsachen', 'Jacke'];
  const tage = r => r.von && r.bis ? Math.round((Z.datum(r.bis) - Z.datum(r.von)) / 864e5) + 1 : 0;
  const ausgaben = r => (r.ausgaben || []).reduce((s, a) => s + (+a.betrag || 0), 0);
  function vorschlaege() {
    const l = (S.d.tagLabels || []).filter(x => x.art === 'urlaub' && (x.bis || x.von) >= Z.heute());
    return l.filter(x => !U().reisen.some(r => r.von && r.von <= (x.bis || x.von) && (r.bis || r.von) >= x.von));
  }
  function reiseKarte(r, i) {
    const t = r.von ? Z.tageBis(r.von) : null, laeuft = r.von && r.von <= Z.heute() && (r.bis || r.von) >= Z.heute(), vorbei = r.bis && r.bis < Z.heute();
    const p = r.pack || [], da = p.filter(x => x.da).length;
    return `<button class="ur-k ${r.id === st.reise ? 'an' : ''} ${vorbei ? 'vorbei' : ''}" data-reise="${r.id}" style="--v:${i}"><span class="ur-ic">${AS.i('airplane')}</span><span class="ur-kt"><b>${AS.esc(r.name)}</b><span class="mini">${r.von ? Z.kurz(r.von) + (r.bis && r.bis !== r.von ? ' bis ' + Z.kurz(r.bis) : '') : 'ohne Datum'}${p.length ? ' · Packliste ' + da + '/' + p.length : ''}</span></span>
      <span class="ur-cd">${laeuft ? '<b class="disp">jetzt</b>' : vorbei ? '<span class="mini">vorbei</span>' : t != null ? `<b class="disp">${t}</b><span class="mini">${t === 1 ? 'Tag' : 'Tage'}</span>` : ''}</span></button>`;
  }
  function panel(r) {
    if (!r) return '';
    const p = r.pack || [], da = p.filter(x => x.da).length, aus = ausgaben(r);
    return `<section class="glas wg-k ur-p" style="--v:3"><div class="ur-pk"><span class="ur-ic gross">${AS.i('airplane')}</span><div><h2 class="disp">${AS.esc(r.name)}</h2><span class="mini">${r.von ? Z.kurz(r.von) + (r.bis ? ' bis ' + Z.kurz(r.bis) : '') + (tage(r) ? ' · ' + tage(r) + ' Tage' : '') : 'Datum fehlt'}</span></div><button class="btn klein" data-u="bearbeiten">${AS.i('pencil-simple')}Bearbeiten</button></div>
      <div class="ur-dr">
        <div class="ur-b"><h3>${AS.i('chart-line-up')}Budget<span class="mini">${r.budget ? AS.euro(aus, 2) + ' von ' + AS.euro(r.budget) : AS.euro(aus, 2) + ' ausgegeben'}</span></h3>${r.budget ? AS.leiste(aus, r.budget, '#FF9B6A') : ''}
          ${(r.ausgaben || []).map(a => `<div class="ur-z"><span>${AS.esc(a.text)}</span><b>${AS.euro(a.betrag, 2)}</b><button class="rund mini-r" data-aus-weg="${a.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <div class="ur-neu"><input id="ur-at" placeholder="Wofür?" maxlength="50"><input id="ur-ab" placeholder="Betrag" inputmode="decimal" maxlength="9"><button class="btn klein voll" data-u="ausgabe">${AS.i('plus')}</button></div></div>
        <div class="ur-pl"><h3>${AS.i('list-checks')}Packliste<span class="mini">${da} von ${p.length}</span>${!p.length ? `<button class="btn klein" data-u="standard">Vorschlag laden</button>` : ''}</h3>${p.length ? AS.leiste(da, p.length, '#5FD39A') : ''}
          ${p.map(x => `<div class="ur-pz ${x.da ? 'ok' : ''}"><button class="cb ${x.da ? 'an' : ''}" data-pack="${x.id}" aria-label="Eingepackt">${AS.i('check')}</button><span>${AS.esc(x.text)}</span><button class="rund mini-r" data-pack-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <label class="eingabe">${AS.i('plus')}<input id="ur-pn" placeholder="Hinzufügen, Enter" maxlength="60"></label></div>
        <div class="ur-id"><h3>${AS.i('map-pin')}Ideen vor Ort</h3>
          ${(r.ideen || []).map(x => `<div class="ur-pz ${x.erledigt ? 'ok' : ''}"><button class="cb ${x.erledigt ? 'an' : ''}" data-idee="${x.id}" aria-label="Gemacht">${AS.i('check')}</button><span>${AS.esc(x.text)}</span><button class="rund mini-r" data-idee-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <label class="eingabe">${AS.i('plus')}<input id="ur-in" placeholder="Was willst du machen? Enter" maxlength="80"></label></div></div></section>`;
  }
  function render(art) {
    const l = U().reisen.slice().sort((a, b) => ((a.bis || '9') < Z.heute()) - ((b.bis || '9') < Z.heute()) || (a.von || '9').localeCompare(b.von || '9')), vs = vorschlaege();
    if (!st.reise || !l.some(r => r.id === st.reise)) st.reise = (l.find(r => !r.bis || r.bis >= Z.heute()) || l[0] || {}).id || null;
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Urlaub</h1><div class="datum">${l.filter(r => !r.bis || r.bis >= Z.heute()).length} geplant</div>
      <div class="rechts"><button class="btn voll" data-u="neu">${AS.i('plus')}Reise</button></div></header>
      <div class="ur ${art || ''}">
        ${vs.length ? `<section class="glas wg-k ur-vs" style="--v:0"><h3>${AS.i('calendar-blank')}Aus deinem Kalender</h3>${vs.map(x => `<div class="ur-vz"><span>${AS.esc(x.text || 'Urlaub')} · ${Z.kurz(x.von)}${x.bis ? ' bis ' + Z.kurz(x.bis) : ''}</span><button class="btn klein voll" data-label="${x.id}">${AS.i('airplane')}Als Reise planen</button></div>`).join('')}</section>` : ''}
        <section class="glas wg-k ur-l" style="--v:1"><h3>${AS.i('airplane')}Reisen und Ausflüge</h3>${l.map(reiseKarte).join('') || '<p class="mini">Noch keine Reise. Leg eine an oder markier Urlaub im Kalender.</p>'}</section>
        ${panel(l.find(r => r.id === st.reise))}
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  const mitReise = fn => S.aendern(d => { const r = d.urlaub.reisen.find(x => x.id === st.reise); if (r) fn(r); }, 'urlaub');
  function fenster(id, vorlage) {
    const alt = id ? U().reisen.find(r => r.id === id) : null, r = alt ? { ...alt } : Object.assign({ id: S.id(), name: '', von: '', bis: '', budget: 0, ausgaben: [], pack: [], ideen: [] }, vorlage || {});
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(r.name) : 'Neue Reise'}</h2>
      <div class="feld"><label>Wohin oder was?</label><input id="uf-n" value="${AS.esc(r.name)}" placeholder="z. B. Winterurlaub" maxlength="50"></div>
      <div class="zeile"><div class="feld"><label>Von</label><input id="uf-v" type="date" value="${r.von || ''}"></div><div class="feld"><label>Bis</label><input id="uf-b" type="date" value="${r.bis || ''}"></div></div>
      <div class="feld"><label>Budget</label><input id="uf-g" data-betrag data-schritt="25" value="${AS.zahlText(r.budget)}"></div>
      <div class="fuss">${alt ? `<button class="btn rot" id="uf-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="uf-ok">${AS.i('check')}${alt ? 'Speichern' : 'Anlegen'}</button></div>`,
      (el, zu) => {
        AS.$('#uf-ok', el).onclick = () => {
          r.name = AS.$('#uf-n', el).value.trim(); if (!r.name) { AS.ton('fehler'); AS.$('#uf-n', el).focus(); return; }
          r.von = AS.$('#uf-v', el).value; r.bis = AS.$('#uf-b', el).value || r.von; r.budget = AS.zahlAus(AS.$('#uf-g', el).value);
          S.aendern(d => { const l = d.urlaub.reisen, i = l.findIndex(x => x.id === r.id); if (i >= 0) l[i] = r; else l.push(r); }, 'urlaub');
          st.reise = r.id; AS.ton('erledigt'); zu(); neu();
        };
        const w = AS.$('#uf-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Reise gelöscht: ${AS.esc(r.name)}`, () => S.aendern(d => d.urlaub.reisen = d.urlaub.reisen.filter(x => x.id !== r.id), 'urlaub'), neu); st.reise = null; neu(); };
      });
  }
  function ausgabe() {
    const t = AS.$('#ur-at', st.main), b = AS.$('#ur-ab', st.main), betrag = AS.zahlAus(b.value); if (!betrag) { AS.ton('fehler'); b.focus(); return; }
    mitReise(r => (r.ausgaben = r.ausgaben || []).push({ id: S.id(), text: t.value.trim() || 'Ausgabe', betrag, datum: Z.heute() }));
    AS.ton('erledigt'); neu();
  }
  function klick(e) {
    const t = e.target;
    const rk = t.closest('[data-reise]'); if (rk) { st.reise = rk.dataset.reise; AS.ton('klick'); neu(); const p = AS.$('.ur-p', st.main); if (p && AS.geraet() === 'handy') p.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const lb = t.closest('[data-label]'); if (lb) { const x = (S.d.tagLabels || []).find(y => y.id === lb.dataset.label); if (x) fenster(null, { name: x.text && x.text !== 'Urlaub' ? x.text : 'Urlaub', von: x.von, bis: x.bis || x.von, pack: PACK.map(p => ({ id: S.id(), text: p, da: false })) }); return; }
    const pk = t.closest('[data-pack]'); if (pk) { let jetzt; mitReise(r => { const x = r.pack.find(y => y.id === pk.dataset.pack); x.da = !x.da; jetzt = x.da; }); AS.ton(jetzt ? 'erledigt' : 'klick'); neu(); return; }
    const pw = t.closest('[data-pack-weg]'); if (pw) { mitReise(r => r.pack = r.pack.filter(y => y.id !== pw.dataset.packWeg)); neu(); return; }
    const id = t.closest('[data-idee]'); if (id) { mitReise(r => { const x = r.ideen.find(y => y.id === id.dataset.idee); x.erledigt = !x.erledigt; }); AS.ton('klick'); neu(); return; }
    const iw = t.closest('[data-idee-weg]'); if (iw) { mitReise(r => r.ideen = r.ideen.filter(y => y.id !== iw.dataset.ideeWeg)); neu(); return; }
    const aw = t.closest('[data-aus-weg]'); if (aw) { mitReise(r => r.ausgaben = r.ausgaben.filter(y => y.id !== aw.dataset.ausWeg)); neu(); return; }
    const a = t.closest('[data-u]')?.dataset.u;
    if (a === 'neu') return fenster(null, { pack: PACK.map(p => ({ id: S.id(), text: p, da: false })) });
    if (a === 'bearbeiten') return fenster(st.reise);
    if (a === 'ausgabe') return ausgabe();
    if (a === 'standard') { mitReise(r => r.pack = PACK.map(p => ({ id: S.id(), text: p, da: false }))); AS.ton('erledigt'); neu(); }
  }
  function taste(e) {
    if (e.key !== 'Enter') return;
    const v = e.target.value && e.target.value.trim();
    if (e.target.id === 'ur-pn' && v) { mitReise(r => (r.pack = r.pack || []).push({ id: S.id(), text: v, da: false })); AS.ton('klick'); neu(); AS.$('#ur-pn', st.main).focus(); }
    if (e.target.id === 'ur-in' && v) { mitReise(r => (r.ideen = r.ideen || []).push({ id: S.id(), text: v, erledigt: false })); AS.ton('klick'); neu(); AS.$('#ur-in', st.main).focus(); }
    if (e.target.id === 'ur-at' || e.target.id === 'ur-ab') { e.preventDefault(); ausgabe(); }
  }
  AS.seiten.urlaub = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = m.onchange = null; }, neu: ['urlaub', 'termine', 'alles'] };
})();
