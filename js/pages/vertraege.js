/* Seite: Verträge und Abos
   Monats- und Jahreskosten auf einen Blick · Kündigungsfristen mit Erinnerung (Nox und Kalender) ·
   „Gekündigt“ oder „Behalten“ mit einem Tipp. Die Monatskosten fließen als Fixkosten in „Geld“. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const V = () => S.d.vertraege.liste;
  const st = { main: null };
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const WORT = [[/handy|mobil|telekom|vodafone|o2|congstar/i, 'device-mobile'], [/strom|gas|energie/i, 'lightning'], [/versicher|haftpflicht|kfz-v|hausrat/i, 'shield-check'], [/netflix|disney|prime|stream|youtube|dazn|sky|wow/i, 'play'], [/spotify|musik|music|apple music|deezer/i, 'music-note'], [/fitness|gym|sport|verein/i, 'barbell'], [/internet|dsl|wlan|glasfaser/i, 'globe'], [/auto|kfz|leasing|tank/i, 'car'], [/zeitung|magazin|abo/i, 'book-open'], [/cloud|icloud|google one|speicher/i, 'cloud'], [/miete|wohnung/i, 'house'], [/spiel|playstation|xbox|nintendo|game/i, 'game-controller']];
  const iconFuer = n => (WORT.find(([r]) => r.test(n || '')) || [0, 'file-text'])[1];
  const monat = v => v.gekuendigt && v.vertragsende && v.vertragsende < Z.heute() ? 0 : AS.monatlich(v.betrag, v.intervall);
  const intervallText = i => (AS.INTERVALLE.find(x => x[0] === i) || [0, 'monatlich'])[1];
  function status(v) {
    if (v.gekuendigt) return { text: `gekündigt${v.vertragsende ? ' zum ' + Z.kurz(v.vertragsende) : ''}`, art: 'ok' };
    if (v.monatlichKuendbar) return { text: 'monatlich kündbar', art: '' };
    if (v.kuendigenBis) { const t = Z.tageBis(v.kuendigenBis); if (t < 0) return { text: `Frist am ${Z.kurz(v.kuendigenBis)} verstrichen`, art: 'leise' }; return { text: `kündigen bis ${Z.kurz(v.kuendigenBis)}${t <= 28 ? ' · ' + (t === 0 ? 'heute' : 'in ' + t + ' T.') : ''}`, art: t <= 28 ? 'warn' : '' }; }
    return { text: v.vertragsende ? `läuft bis ${Z.kurz(v.vertragsende)}` : 'ohne Frist eingetragen', art: '' };
  }
  const bald = () => V().filter(v => v.kuendigenBis && !v.gekuendigt && Z.tageBis(v.kuendigenBis) >= 0 && Z.tageBis(v.kuendigenBis) <= 60).sort((a, b) => a.kuendigenBis.localeCompare(b.kuendigenBis));

  function zeile(v, i) {
    const s = status(v);
    return `<button class="vt-z ${v.gekuendigt ? 'gekuendigt' : ''}" data-vid="${v.id}" style="--v:${i}"><span class="vt-ic">${AS.i(v.icon || iconFuer(v.name))}</span><span class="vt-n"><b>${AS.esc(v.name)}</b><span class="mini">${AS.euro(v.betrag, 2)} ${intervallText(v.intervall)}${v.intervall !== 'monat' && +v.betrag ? ' · ' + AS.euro(monat(v), 2) + '/Monat' : ''}</span></span><span class="vt-s ${s.art}">${s.text}</span></button>`;
  }
  function render(art) {
    const l = V().slice().sort((a, b) => (a.gekuendigt - b.gekuendigt) || monat(b) - monat(a)), summe = l.reduce((s, v) => s + monat(v), 0), b = bald();
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Verträge</h1><div class="datum">${l.length} ${l.length === 1 ? 'Vertrag' : 'Verträge und Abos'}</div>
      <div class="rechts"><button class="btn voll" data-v="neu">${AS.i('plus')}Vertrag</button></div></header>
      <div class="vt ${art || ''}">
        <section class="glas wg-k vt-sum" style="--v:0"><div><span class="mini">Im Monat</span><b class="disp">${AS.euro(summe, 2)}</b></div><div><span class="mini">Im Jahr</span><b class="disp">${AS.euro(summe * 12, 2)}</b></div><div><span class="mini">Fristen in 60 Tagen</span><b class="disp ${b.length ? 'warn' : ''}">${b.length}</b></div></section>
        ${b.length ? `<section class="glas wg-k vt-frist" style="--v:1"><h3>${AS.i('bell')}Bald entscheiden<span class="mini">Nox erinnert dich 4 Wochen vorher</span></h3>${b.map(v => `<div class="vt-fz" data-vid="${v.id}"><span class="vt-ic">${AS.i(v.icon || iconFuer(v.name))}</span><span class="vt-n"><b>${AS.esc(v.name)}</b><span class="mini">kündigen bis ${Z.kurz(v.kuendigenBis)} · ${Z.tageBis(v.kuendigenBis) === 0 ? 'heute' : 'noch ' + Z.tageBis(v.kuendigenBis) + ' Tage'}</span></span><button class="btn klein" data-v="behalten" data-id="${v.id}">Behalten</button><button class="btn klein voll" data-v="gekuendigt" data-id="${v.id}">Gekündigt</button></div>`).join('')}</section>` : ''}
        <section class="glas wg-k vt-liste" style="--v:2"><h3>${AS.i('file-text')}Alle Verträge<span class="mini">nach Kosten</span></h3>${l.map(zeile).join('') || `<p class="mini">Noch keine Verträge. Trag Handy, Streaming, Versicherungen und Mitgliedschaften ein, dann siehst du, was dich alles zusammen kostet.</p>`}<button class="addc2" data-v="neu">${AS.i('plus')}Vertrag oder Abo eintragen</button></section>
      </div>`;
  }
  function fenster(id) {
    const alt = id ? V().find(v => v.id === id) : null, v = alt ? { ...alt } : { id: S.id(), name: '', betrag: 0, intervall: 'monat', kuendigenBis: '', vertragsende: '', monatlichKuendbar: false, gekuendigt: false, notiz: '' };
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(v.name) : 'Neuer Vertrag'}</h2>
      <div class="feld"><label>Name</label><input id="vf-n" value="${AS.esc(v.name)}" placeholder="z. B. Handyvertrag" maxlength="40"></div>
      <div class="zeile"><div class="feld"><label>Betrag</label><input id="vf-b" data-betrag data-schritt="1" value="${AS.zahlText(v.betrag)}"></div><div class="feld"><label>Wie oft</label><select id="vf-i">${AS.INTERVALLE.map(([k, n]) => `<option value="${k}" ${v.intervall === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <label class="lern2"><input type="checkbox" id="vf-m" ${v.monatlichKuendbar ? 'checked' : ''}> jederzeit oder monatlich kündbar</label>
      <div class="zeile" id="vf-fr"><div class="feld"><label>Kündigen bis</label><input id="vf-k" type="date" value="${v.kuendigenBis || ''}"></div><div class="feld"><label>Vertrag endet</label><input id="vf-e" type="date" value="${v.vertragsende || ''}"></div></div>
      <div class="feld"><label>Notiz</label><input id="vf-no" value="${AS.esc(v.notiz || '')}" placeholder="Kundennummer, Tarif …" maxlength="120"></div>
      ${alt ? `<label class="lern2"><input type="checkbox" id="vf-g" ${v.gekuendigt ? 'checked' : ''}> schon gekündigt</label>` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="vf-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="vf-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(560px,100%)';
        const fr = () => AS.$('#vf-fr', el).style.opacity = AS.$('#vf-m', el).checked ? .45 : 1; fr(); AS.$('#vf-m', el).onchange = fr;
        AS.$('#vf-ok', el).onclick = () => {
          v.name = AS.$('#vf-n', el).value.trim(); if (!v.name) { AS.ton('fehler'); AS.$('#vf-n', el).focus(); return; }
          Object.assign(v, { betrag: AS.zahlAus(AS.$('#vf-b', el).value), intervall: AS.$('#vf-i', el).value, monatlichKuendbar: AS.$('#vf-m', el).checked, kuendigenBis: AS.$('#vf-k', el).value, vertragsende: AS.$('#vf-e', el).value, notiz: AS.$('#vf-no', el).value.trim(), icon: iconFuer(v.name) });
          const g = AS.$('#vf-g', el); if (g) v.gekuendigt = g.checked;
          S.aendern(d => { const l = d.vertraege.liste, i = l.findIndex(x => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); }, 'vertraege');
          AS.ton('erledigt'); zu(); neu();
          if (v.kuendigenBis && !v.gekuendigt) AS.hinweis(`Frist steht im Kalender, Nox erinnert dich vorher`);
        };
        const w = AS.$('#vf-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Vertrag gelöscht: ${AS.esc(v.name)}`, () => S.aendern(d => d.vertraege.liste = d.vertraege.liste.filter(x => x.id !== v.id), 'vertraege'), neu); neu(); };
      });
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  function klick(e) {
    const b = e.target.closest('[data-v]'), a = b && b.dataset.v;
    if (a === 'neu') return fenster(null);
    if (a === 'gekuendigt') { const id = b.dataset.id; S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); v.gekuendigt = true; }, 'vertraege'); AS.ton('erledigt'); AS.hinweis('Als gekündigt markiert. Trag das Vertragsende ein, wenn du es weißt.'); neu(); return; }
    if (a === 'behalten') { const id = b.dataset.id; S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); const plus = iso => iso ? (+iso.slice(0, 4) + 1) + iso.slice(4) : iso; v.kuendigenBis = plus(v.kuendigenBis); v.vertragsende = plus(v.vertragsende); v.behalten = Z.heute(); }, 'vertraege'); AS.ton('klick'); AS.hinweis('Behalten. Die nächste Frist ist ein Jahr später eingetragen.'); neu(); return; }
    const z = e.target.closest('.vt-z'); if (z) fenster(z.dataset.vid);
  }
  AS.vertraegeMonat = () => V().reduce((s, v) => s + monat(v), 0);
  AS.vertraegeListe = () => V().map(v => ({ ...v, monat: monat(v) }));
  AS.vertragAnlegen = i => { const v = { id: S.id(), name: String(i.name).slice(0, 40), betrag: AS.zahlAus(i.betrag), intervall: ['monat', 'jahr', 'quartal', 'halbjahr', 'woche'].includes(i.intervall) ? i.intervall : 'monat', kuendigenBis: /^\d{4}-\d{2}-\d{2}$/.test(i.kuendigen_bis || '') ? i.kuendigen_bis : '', vertragsende: '', monatlichKuendbar: !!i.monatlich_kuendbar, gekuendigt: false, notiz: '' }; v.icon = iconFuer(v.name); S.aendern(d => d.vertraege.liste.push(v), 'vertraege'); return v; };
  AS.seiten.vertraege = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = m.onchange = m.onkeydown = null; }, neu: ['vertraege', 'alles'] };
})();
