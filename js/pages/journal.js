/* Seite: Journal
   Eintrag zum Antippen (Bereiche frei anpassbar, eigene Bereiche) · Tag abschließen ·
   Auswertung mit Jahres-Stimmung, Schlaf, Energie/Stress, Getränken, Aktivitäten, Erkenntnissen */
(function () {
  const S = AS.store, Z = AS.zeit;
  const STIMMUNG = [[1, 'Schlecht', '#FF6B6B'], [2, 'Mäh', '#FF9B6A'], [3, 'Okay', '#FFD36A'], [4, 'Gut', '#9BE07A'], [5, 'Super', '#5FD39A']];
  const FARBEN = ['#3B8CFF', '#4FD1E8', '#5FD39A', '#9BE07A', '#FFD36A', '#FF9B6A', '#FF6B6B', '#FF6FB0', '#9B8CFF', '#C08A5B'];
  const TYPEN = [['auswahl', 'Mehrfachauswahl', 'Chips antippen, mehrere möglich'], ['einzeln', 'Einzelauswahl', 'genau eine Option'], ['regler', 'Regler 1 bis 10', 'z. B. Motivation'], ['zahl', 'Zahl', 'z. B. Seiten gelesen'], ['text', 'Text', 'ein freier Satz']];
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const st = { tab: 'eintrag', datum: Z.heute(), main: null };

  const eintrag = (iso = st.datum) => S.d.journal[iso] || {};
  function setzen(fn, still = true) {
    S.aendern(d => { const e = d.journal[st.datum] = d.journal[st.datum] || {}; fn(e); }, still ? 'journal-still' : 'journal');
  }
  const farbeRegler = (v, umgekehrt) => { const t = (v - 1) / 9, h = umgekehrt ? 130 - t * 130 : t * 130; return `hsl(${h} 70% 62%)`; };
  function gesicht(n) {
    const mund = { 1: 'M9 17 Q12 13.5 15 17', 2: 'M9 16.2 Q12 14.8 15 16.2', 3: 'M9 15.5 L15 15.5', 4: 'M9 14.8 Q12 17.3 15 14.8', 5: 'M8.5 14 Q12 19 15.5 14' }[n];
    return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".22"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.3" fill="currentColor"/><circle cx="15" cy="10" r="1.3" fill="currentColor"/><path d="${mund}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  }

  /* ---------- Kopf ---------- */
  function kopf() {
    const d = Z.datum(st.datum), istHeute = st.datum === Z.heute();
    return `<header class="kopf"><h1 class="disp" id="kopf-titel">Journal</h1><div class="datum">${st.tab === 'eintrag' ? (istHeute ? 'Heute, ' : '') + Z.TAGE[d.getDay()] + ' ' + d.getDate() + '. ' + Z.MONATE[d.getMonth()] : 'Auswertung'}</div>
      <div class="rechts">${st.tab === 'eintrag' ? `<button class="rund gross" data-j="zurueck" aria-label="Tag zurück">${AS.i('caret-left')}</button><button class="rund gross" data-j="vor" aria-label="Tag weiter" ${istHeute ? 'disabled style="opacity:.35"' : ''}>${AS.i('caret-right')}</button>${istHeute ? '' : '<button class="btn" data-j="heute">Heute</button>'}` : ''}
      <div class="umsch glas"><button class="${st.tab === 'eintrag' ? 'an' : ''}" data-tab="eintrag">Eintrag</button><button class="${st.tab === 'auswertung' ? 'an' : ''}" data-tab="auswertung">Auswertung</button></div></div></header>`;
  }

  /* ---------- Bereiche ---------- */
  function karte(b, i) {
    return `<section class="glas jk ${b.breit ? 'breit' : ''}" data-b="${b.id}" style="--v:${i}"><h3>${AS.i(b.icon || 'sparkle')}${AS.esc(b.name)}<button class="rund klein-r" data-j="anpassen" data-id="${b.id}" title="Bereich anpassen">${AS.i('sliders')}</button></h3>${inhalt(b)}</section>`;
  }
  function inhalt(b) {
    const e = eintrag();
    if (b.typ === 'stimmung') return `<div class="stm">${STIMMUNG.map(([n, l, c]) => `<button class="stm-b ${e.stimmung === n ? 'an' : ''} ${e.stimmung && e.stimmung !== n ? 'leise' : ''}" data-stm="${n}" style="--k:${c}">${gesicht(n)}<span>${l}</span></button>`).join('')}</div>`;
    if (b.typ === 'regler') {
      const v = e[b.id] || 0;
      return `<div class="rg"><div class="rg-z disp" style="color:${v ? farbeRegler(v, b.umgekehrt) : 'var(--text3)'}">${v || '<span class="leer-w">–</span>'}<small>/10</small></div>
        <input type="range" min="1" max="10" step="1" value="${v || 5}" data-regler="${b.id}" class="${v ? '' : 'unberuehrt'}" style="--f:${v ? farbeRegler(v, b.umgekehrt) : 'rgba(255,255,255,.3)'};--p:${((v || 5) - 1) / 9 * 100}%" aria-label="${AS.esc(b.name)}">
        <div class="rg-l"><span>${b.umgekehrt ? 'entspannt' : 'leer'}</span><span>${b.umgekehrt ? 'sehr gestresst' : 'voller Energie'}</span></div></div>`;
    }
    if (b.typ === 'schlaf') {
      const s = e.schlaf || {};
      return `<div class="sl-z"><button class="rund" data-schlaf="-0.5" aria-label="weniger">${minus()}</button><div class="disp sl-w">${s.std != null ? String(s.std).replace('.', ',') : '<span class="leer-w">–</span>'}<small>Std</small></div><button class="rund" data-schlaf="0.5" aria-label="mehr">${plus()}</button></div>
        <div class="chips mitte">${['schlecht', 'okay', 'gut'].map(q => `<button class="chip ${s.qual === q ? 'an' : ''}" data-qual="${q}" style="--k:${q === 'gut' ? '#5FD39A' : q === 'okay' ? '#FFD36A' : '#FF9B6A'}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>`;
    }
    if (b.typ === 'getraenke') {
      const g = e.getraenke || {};
      return S.d.getraenke.filter(x => !x.aus).map(x => `<div class="gt" style="--k:${x.farbe}"><span class="sy">${AS.i(x.icon)}</span><b>${AS.esc(x.name)}</b>
        <span class="glaeser">${'<i class="gl"></i>'.repeat(Math.min(g[x.id] || 0, 8))}${(g[x.id] || 0) > 8 ? '<i class="mehr8">+</i>' : ''}</span>
        <button class="rund" data-trink="${x.id}" data-n="-1" aria-label="weniger">${minus()}</button><span class="wert">${g[x.id] || 0}</span><button class="rund" data-trink="${x.id}" data-n="1" aria-label="mehr">${plus()}</button></div>`).join('');
    }
    if (b.typ === 'auswahl' || b.typ === 'einzeln') {
      const gewaehlt = b.typ === 'einzeln' ? [e[b.id]] : (e[b.id] || []);
      return `<div class="chips">${(b.optionen || []).map((o, i) => `<button class="chip jc ${gewaehlt.includes(o) ? 'an' : ''}" data-opt="${AS.esc(o)}" data-bid="${b.id}" style="--k:${FARBEN[i % FARBEN.length]}"><i></i>${AS.esc(o)}</button>`).join('')}</div>`;
    }
    if (b.typ === 'zahl') {
      const v = e[b.id];
      return `<div class="sl-z"><button class="rund" data-zahl="${b.id}" data-n="-1" aria-label="weniger">${minus()}</button><div class="disp sl-w">${v != null ? String(v).replace('.', ',') : '<span class="leer-w">–</span>'}<small>${AS.esc(b.einheit || '')}</small></div><button class="rund" data-zahl="${b.id}" data-n="1" aria-label="mehr">${plus()}</button></div>`;
    }
    if (b.typ === 'text') return `<textarea class="notiz j-text" data-text="${b.id}" maxlength="280" placeholder="Ein Satz, der den Tag beschreibt …">${AS.esc(e[b.id] || '')}</textarea>`;
    return '';
  }
  const minus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const plus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function eintragAnsicht() {
    const e = eintrag(), sichtbar = S.d.journalBereiche.filter(b => !b.aus);
    return `<div class="jg">${sichtbar.map(karte).join('')}
      <button class="glas jk jk-neu" data-j="neuer-bereich">${AS.i('plus')}<b>Eigener Bereich</b><span class="mini">z. B. Lesen, Motivation, Schmerzen</span></button></div>
      <div class="j-fuss">${e.fertig ? `<div class="j-fertig">${haken()}<div><b>Tag abgeschlossen</b><span class="mini">Du kannst trotzdem noch etwas ändern.</span></div></div>` : `<button class="btn voll gross-b" data-j="abschliessen">${AS.i('check')}Tag abschließen</button>`}
      ${S.d.journalBereiche.some(b => b.aus) ? `<button class="btn klein" data-j="ausgeblendet">${AS.i('eye-slash')}${S.d.journalBereiche.filter(b => b.aus).length} ausgeblendet</button>` : ''}</div>`;
  }
  const haken = () => '<svg class="hk" viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" fill="none" stroke="#5FD39A" stroke-width="3"/><path d="M15 27 l7 7 l15 -16" fill="none" stroke="#5FD39A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- Auswertung ---------- */
  function tageZurueck(n) { return [...Array(n)].map((_, i) => Z.plusTage(Z.heute(), i - n + 1)); }
  function auswertung() {
    const alle = Object.entries(S.d.journal).filter(([, e]) => Object.keys(e).length);
    const anzahl = alle.length;
    if (!anzahl) return `<div class="glas leer-gross">${AS.i('chart-line-up')}<h2 class="disp">Noch keine Einträge</h2><p>Sobald du ein paar Tage im Journal ausgefüllt hast, siehst du hier deine Stimmung übers Jahr, Schlaf, Energie, Getränke und welche Dinge dir guttun.</p><button class="btn" data-tab="eintrag">${AS.i('note-pencil')}Heute eintragen</button></div>`;
    return `<div class="ja">${jahresRaster()}${schlafKarte()}${energieKarte()}${getraenkeKarte()}${aktivKarte()}${erkenntnisse()}</div>`;
  }
  function jahresRaster() {
    const heute = Z.datum(Z.heute()), start = new Date(heute); start.setDate(start.getDate() - 364 - (start.getDay() + 6) % 7);
    let zellen = '', monate = '', letzterMonat = -1, letzteW = -9;
    for (let w = 0; w < 53; w++) {
      for (let t = 0; t < 7; t++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + t);
        const iso = Z.iso(d); if (d > heute) { zellen += '<i class="zu"></i>'; continue; }
        const s = (S.d.journal[iso] || {}).stimmung;
        zellen += `<i style="--w:${w};${s ? `background:${STIMMUNG[s - 1][2]}` : ''}" title="${Z.kurz(iso)}${s ? ' · ' + STIMMUNG[s - 1][1] : ''}"></i>`;
        if (t === 0 && d.getMonth() !== letzterMonat) { letzterMonat = d.getMonth(); if (w - letzteW < 3) continue; letzteW = w; monate += `<span style="grid-column:${w + 1}">${Z.MONATE[d.getMonth()].slice(0, 3)}</span>`; }
      }
    }
    const mit = Object.values(S.d.journal).filter(e => e.stimmung);
    const schnitt = mit.length ? (mit.reduce((s, e) => s + e.stimmung, 0) / mit.length) : 0;
    return `<section class="glas jw breit2"><h3>${AS.i('sparkle')}Stimmung im Jahr<span class="mini">${mit.length} Tage eingetragen${schnitt ? ' · Ø ' + STIMMUNG[Math.round(schnitt) - 1][1] : ''}</span></h3>
      <div class="jr-mon">${monate}</div><div class="jr-gitter">${zellen}</div>
      <div class="legende">${STIMMUNG.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div></section>`;
  }
  function linie(werte, max, farbe, id) {
    const B = 600, H = 150, n = werte.length, pts = werte.map((v, i) => v == null ? null : [i / (n - 1) * B, H - v / max * (H - 12) - 4]);
    let d = '', an = false;
    pts.forEach(p => { if (!p) return; d += (an ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' '; an = true; });
    return `<svg class="ln" viewBox="0 0 ${B} ${H}" preserveAspectRatio="none" id="${id}">${[.25, .5, .75].map(f => `<line x1="0" x2="${B}" y1="${H * f}" y2="${H * f}" class="rl"/>`).join('')}
      <path d="${d}" fill="none" stroke="${farbe}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" class="ln-p"/>
      ${pts.map((p, i) => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${farbe}" class="ln-pt" style="--v:${i}"><title>${werte[i]}</title></circle>` : '').join('')}</svg>`;
  }
  function schlafKarte() {
    const tage = tageZurueck(30), w = tage.map(t => ((S.d.journal[t] || {}).schlaf || {}).std ?? null), da = w.filter(x => x != null);
    return `<section class="glas jw"><h3>${AS.i('moon')}Schlaf<span class="mini">letzte 30 Tage${da.length ? ' · Ø ' + (da.reduce((a, b) => a + b, 0) / da.length).toFixed(1).replace('.', ',') + ' Std' : ''}</span></h3>
      ${da.length > 1 ? linie(w, 12, '#9B8CFF', 'ln-schlaf') + `<div class="achse-x"><span>vor 30 Tagen</span><span>heute</span></div>` : '<p class="mini">Noch zu wenige Schlaf-Einträge.</p>'}</section>`;
  }
  function energieKarte() {
    const tage = tageZurueck(14);
    const zeilen = tage.map((t, i) => { const e = S.d.journal[t] || {}, d = Z.datum(t); return `<div class="eb2" style="--v:${i}" title="${Z.kurz(t)}"><div class="eb2-s"><b style="height:${(e.energie || 0) * 10}%;background:#FFD36A"></b><b style="height:${(e.stress || 0) * 10}%;background:#FF6B6B"></b></div><span>${Z.TAGE[d.getDay()].slice(0, 2)}</span></div>`; }).join('');
    return `<section class="glas jw"><h3>${AS.i('lightning')}Energie und Stress<span class="mini">letzte 14 Tage</span></h3><div class="eb2-r">${zeilen}</div>
      <div class="legende"><span><i style="background:#FFD36A"></i>Energie</span><span><i style="background:#FF6B6B"></i>Stress</span></div></section>`;
  }
  function getraenkeKarte() {
    const tage = tageZurueck(30), mitDaten = tage.filter(t => (S.d.journal[t] || {}).getraenke);
    const n = Math.max(1, mitDaten.length);
    const werte = S.d.getraenke.map(g => ({ g, v: mitDaten.reduce((s, t) => s + (S.d.journal[t].getraenke[g.id] || 0), 0) / n }));
    const max = Math.max(1, ...werte.map(x => x.v));
    return `<section class="glas jw"><h3>${AS.i('drop')}Getränke<span class="mini">Ø pro Tag · ${mitDaten.length} Tage</span></h3>
      ${werte.map(({ g, v }, i) => `<div class="hb" style="--k:${g.farbe};--v:${i}"><span>${AS.esc(g.name)}</span><div class="hb-s"><b style="width:${v / max * 100}%"></b></div><em>${v.toFixed(1).replace('.', ',')}</em></div>`).join('')}</section>`;
  }
  function aktivKarte() {
    const zaehl = {};
    S.d.journalBereiche.filter(b => b.typ === 'auswahl' && ['bewegung', 'gemacht'].includes(b.id)).forEach(b => Object.values(S.d.journal).forEach(e => (e[b.id] || []).forEach(o => zaehl[o] = (zaehl[o] || 0) + 1)));
    const liste = Object.entries(zaehl).sort((a, b) => b[1] - a[1]).slice(0, 6), summe = liste.reduce((s, x) => s + x[1], 0);
    if (!summe) return `<section class="glas jw"><h3>${AS.i('barbell')}Was du so machst</h3><p class="mini">Noch keine Aktivitäten eingetragen.</p></section>`;
    let winkel = 0; const R = 54, U = 2 * Math.PI * R;
    const bogen = liste.map(([o, n], i) => { const l = n / summe * U; const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${FARBEN[i]}" stroke-width="18" stroke-dasharray="${Math.max(0, l - 3)} ${U}" stroke-dashoffset="${-winkel}" transform="rotate(-90 70 70)" class="dn" style="--v:${i}"><title>${o}: ${n}</title></circle>`; winkel += l; return s; }).join('');
    return `<section class="glas jw"><h3>${AS.i('barbell')}Was du so machst<span class="mini">alle Einträge</span></h3>
      <div class="dn-w"><svg viewBox="0 0 140 140" class="dn-svg">${bogen}<text x="70" y="66" text-anchor="middle" class="dn-z">${summe}</text><text x="70" y="84" text-anchor="middle" class="dn-l">Einträge</text></svg>
      <div class="dn-leg">${liste.map(([o, n], i) => `<span><i style="background:${FARBEN[i]}"></i>${AS.esc(o)}<b>${n}</b></span>`).join('')}</div></div></section>`;
  }
  function erkenntnisse() {
    const tage = Object.entries(S.d.journal).filter(([, e]) => e.stimmung);
    if (tage.length < 7) return `<section class="glas jw"><h3>${AS.i('lightbulb')}Erkenntnisse</h3><p class="mini">Ab 7 Tagen mit Stimmung zeige ich dir hier, was mit guten Tagen zusammenhängt. Noch ${7 - tage.length}.</p></section>`;
    const schnitt = l => l.reduce((s, [, e]) => s + e.stimmung, 0) / l.length;
    const satz = [];
    S.d.journalBereiche.filter(b => b.typ === 'auswahl').forEach(b => (b.optionen || []).forEach(o => {
      const mit = tage.filter(([, e]) => (e[b.id] || []).includes(o)), ohne = tage.filter(([, e]) => !(e[b.id] || []).includes(o));
      if (mit.length >= 3 && ohne.length >= 3) satz.push({ o, diff: schnitt(mit) - schnitt(ohne), a: schnitt(mit), b: schnitt(ohne) });
    }));
    const schlafGut = tage.filter(([, e]) => (e.schlaf || {}).std >= 7), schlafWenig = tage.filter(([, e]) => (e.schlaf || {}).std != null && e.schlaf.std < 7);
    const f = v => v.toFixed(1).replace('.', ',');
    const zeilen = satz.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff)).slice(0, 3).filter(x => Math.abs(x.diff) >= .3)
      .map(x => `<div class="ek ${x.diff > 0 ? 'gut' : 'schlecht'}">${AS.i(x.diff > 0 ? 'trend-up' : 'trend-down')}<span>An Tagen mit <b>${AS.esc(x.o)}</b> liegt deine Stimmung im Schnitt bei ${f(x.a)} statt ${f(x.b)}.</span></div>`);
    if (schlafGut.length >= 3 && schlafWenig.length >= 3) zeilen.push(`<div class="ek">${AS.i('moon')}<span>Mit 7 Stunden Schlaf oder mehr: Stimmung ${f(schnitt(schlafGut))}, mit weniger: ${f(schnitt(schlafWenig))}.</span></div>`);
    return `<section class="glas jw"><h3>${AS.i('lightbulb')}Erkenntnisse<span class="mini">Stimmung von 1 bis 5</span></h3>${zeilen.join('') || '<p class="mini">Noch keine klaren Unterschiede. Je mehr Tage, desto genauer.</p>'}</section>`;
  }

  /* ---------- Zeichnen ---------- */
  function render(art) {
    st.main.innerHTML = kopf() + `<div class="j-inhalt ${art || 'auf'}" id="j-inhalt">${st.tab === 'eintrag' ? eintragAnsicht() : auswertung()}</div>`;
    if (st.tab === 'auswertung') auswertungAnimieren();
  }
  function bereichNeu(id) {
    const b = S.d.journalBereiche.find(x => x.id === id), el = AS.$(`[data-b="${id}"]`, st.main); if (!el) return;
    const h3 = el.querySelector('h3').outerHTML; el.innerHTML = h3 + inhalt(b);
  }
  function auswertungAnimieren() {
    if (tempo() < 1) return;
    const p = AS.$('#ln-schlaf .ln-p', st.main);
    if (p) { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: 1200, easing: 'cubic-bezier(.4,0,.2,1)' }); }
  }

  /* ---------- Bereich anpassen ---------- */
  function anpassen(id) {
    const b = JSON.parse(JSON.stringify(S.d.journalBereiche.find(x => x.id === id)));
    const getr = b.typ === 'getraenke';
    let liste = getr ? JSON.parse(JSON.stringify(S.d.getraenke)) : (b.optionen || []).map(o => ({ name: o }));
    const hatOptionen = getr || b.typ === 'auswahl' || b.typ === 'einzeln';
    const zeilen = () => liste.map((o, i) => `<div class="opr ${o.aus ? 'aus' : ''}">${getr ? `<button class="sw" data-farbe="${i}" style="background:${o.farbe}" title="Farbe"></button>` : `<i class="sw" style="background:${FARBEN[i % FARBEN.length]}"></i>`}
      <input value="${AS.esc(o.name)}" data-on="${i}" maxlength="24"><button class="rund" data-hoch="${i}" title="Nach oben" ${i ? '' : 'disabled style="opacity:.3"'}>${AS.i('caret-up')}</button>${getr ? `<button class="rund" data-aus="${i}" title="Ausblenden">${AS.i('eye-slash')}</button>` : ''}<button class="rund" data-weg="${i}" title="Entfernen">${AS.i('x')}</button></div>`).join('');
    AS.fenster(`<h2 class="disp">Bereich anpassen</h2>
      <div class="feld"><label>Name</label><input id="b-name" value="${AS.esc(b.name)}" maxlength="24"></div>
      ${hatOptionen ? `<div class="feld"><label>${getr ? 'Getränke' : 'Optionen'}</label><div id="b-liste">${zeilen()}</div><label class="eingabe" style="margin-top:6px">${AS.i('plus')}<input id="b-neu" placeholder="${getr ? 'Getränk hinzufügen, z. B. Tee' : 'Option hinzufügen'}" maxlength="24"></label></div>` : ''}
      ${b.typ === 'zahl' ? `<div class="zeile"><div class="feld"><label>Einheit</label><input id="b-einheit" value="${AS.esc(b.einheit || '')}" maxlength="10"></div><div class="feld"><label>Schritt</label><input id="b-schritt" type="number" step="0.5" min="0.5" value="${b.schritt || 1}"></div></div>` : ''}
      <div class="feld"><label>Breite</label><div class="chips"><button class="chip ${b.breit ? '' : 'an'}" data-breit="0" style="--k:#3B8CFF">Normal</button><button class="chip ${b.breit ? 'an' : ''}" data-breit="1" style="--k:#3B8CFF">Breit</button></div></div>
      <div class="fuss"><button class="btn" id="b-aus">${AS.i('eye-slash')}Ausblenden</button>${b.eigen ? `<button class="btn rot" id="b-loeschen">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="b-ok">${AS.i('check')}Fertig</button></div>`,
      (el, zu) => {
        const neu = () => { const box = AS.$('#b-liste', el); if (box) box.innerHTML = zeilen(); };
        el.oninput = e => { const i = e.target.dataset.on; if (i != null) liste[+i].name = e.target.value; };
        el.onclick = e => {
          const t = e.target.closest('button'); if (!t) return;
          if (t.dataset.hoch != null) { const i = +t.dataset.hoch; [liste[i - 1], liste[i]] = [liste[i], liste[i - 1]]; AS.ton('klick'); neu(); }
          if (t.dataset.weg != null) { liste.splice(+t.dataset.weg, 1); AS.ton('zu'); neu(); }
          if (t.dataset.aus != null) { const o = liste[+t.dataset.aus]; o.aus = !o.aus; AS.ton('klick'); neu(); }
          if (t.dataset.farbe != null) { const o = liste[+t.dataset.farbe]; o.farbe = FARBEN[(FARBEN.indexOf(o.farbe) + 1) % FARBEN.length]; AS.ton('klick'); neu(); }
          if (t.dataset.breit != null) { b.breit = +t.dataset.breit; AS.$$('[data-breit]', el).forEach(x => x.classList.toggle('an', x === t)); AS.ton('klick'); }
        };
        const nf = AS.$('#b-neu', el);
        if (nf) nf.onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { liste.push(getr ? { id: 'g' + S.id(), name: e.target.value.trim(), icon: 'drop', farbe: FARBEN[liste.length % FARBEN.length] } : { name: e.target.value.trim() }); e.target.value = ''; AS.ton('klick'); neu(); } };
        const speichern = (aus) => {
          b.name = AS.$('#b-name', el).value.trim() || b.name; if (aus) b.aus = 1;
          if (b.typ === 'zahl') { b.einheit = AS.$('#b-einheit', el).value.trim(); b.schritt = Math.max(.5, +AS.$('#b-schritt', el).value || 1); }
          S.aendern(d => {
            if (getr) d.getraenke = liste.filter(o => o.name.trim()); else if (hatOptionen) b.optionen = liste.map(o => o.name.trim()).filter(Boolean);
            const i = d.journalBereiche.findIndex(x => x.id === id); d.journalBereiche[i] = b;
          }, 'journal-still');
          AS.ton(aus ? 'zu' : 'erledigt'); zu(); render('still');
          if (aus) AS.hinweis(AS.esc(b.name) + ' ausgeblendet', 'Rückgängig', () => { S.aendern(d => { delete d.journalBereiche.find(x => x.id === id).aus; }, 'journal-still'); render('still'); });
          else { const k = AS.$(`[data-b="${id}"]`, st.main); if (k) k.classList.add('rastet'); }
        };
        AS.$('#b-ok', el).onclick = () => speichern(false);
        AS.$('#b-aus', el).onclick = () => speichern(true);
        const l = AS.$('#b-loeschen', el);
        if (l) l.onclick = () => { zu(); AS.fragen('Bereich löschen?', 'Der Bereich verschwindet aus dem Journal. Deine bisherigen Einträge dazu bleiben gespeichert.', 'Löschen', () => { S.aendern(d => d.journalBereiche = d.journalBereiche.filter(x => x.id !== id), 'journal-still'); render('still'); }); };
      });
  }
  function neuerBereich() {
    let typ = 'auswahl';
    AS.fenster(`<h2 class="disp">Eigener Bereich</h2>
      <div class="feld"><label>Name</label><input id="n-name" placeholder="z. B. Lesen" maxlength="24"></div>
      <div class="feld"><label>Art</label><div class="typen">${TYPEN.map(([t, n, h], i) => `<button class="typ ${i ? '' : 'an'}" data-typ="${t}"><b>${n}</b><span class="mini">${h}</span></button>`).join('')}</div></div>
      <div class="feld" id="n-opt"><label>Optionen, mit Komma getrennt</label><input id="n-optionen" placeholder="z. B. Buch, Comic, Artikel"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="n-ok">${AS.i('plus')}Anlegen</button></div>`,
      (el, zu) => {
        el.onclick = e => { const t = e.target.closest('[data-typ]'); if (!t) return; typ = t.dataset.typ; AS.$$('[data-typ]', el).forEach(x => x.classList.toggle('an', x === t)); AS.$('#n-opt', el).style.display = typ === 'auswahl' || typ === 'einzeln' ? '' : 'none'; AS.ton('klick'); };
        AS.$('#n-ok', el).onclick = () => {
          const name = AS.$('#n-name', el).value.trim(); if (!name) { AS.ton('fehler'); return; }
          const b = { id: 'b' + S.id(), typ, name, icon: 'star', eigen: 1 };
          if (typ === 'auswahl' || typ === 'einzeln') b.optionen = AS.$('#n-optionen', el).value.split(',').map(x => x.trim()).filter(Boolean);
          if (typ === 'zahl') { b.einheit = ''; b.schritt = 1; }
          if (typ === 'text') b.breit = 1;
          S.aendern(d => d.journalBereiche.push(b), 'journal-still'); AS.ton('erledigt'); zu(); render('still');
          const k = AS.$(`[data-b="${b.id}"]`, st.main); if (k) { k.classList.add('neu-b'); k.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        };
      });
  }

  /* ---------- Klicks ---------- */
  function klick(e) {
    const t = e.target;
    const tab = t.closest('[data-tab]'); if (tab) { if (st.tab !== tab.dataset.tab) { st.tab = tab.dataset.tab; AS.ton('klick'); render('auf'); } return; }
    const j = t.closest('[data-j]')?.dataset.j;
    if (j === 'zurueck' || j === 'vor' || j === 'heute') {
      const neu = j === 'heute' ? Z.heute() : Z.plusTage(st.datum, j === 'vor' ? 1 : -1); if (neu > Z.heute()) return;
      const r = neu > st.datum ? 1 : -1, altEl = AS.$('#j-inhalt', st.main), rect = altEl.getBoundingClientRect(), geist = tempo() === 1 ? altEl.cloneNode(true) : null; if (geist) geist.classList.add('ohne-glas');
      st.datum = neu; AS.ton('klick'); render('still');
      const neuEl = AS.$('#j-inhalt', st.main);
      if (geist) {
        // Buchseite: vorwärts blättert die alte Seite nach links um, rückwärts kommt die neue von links zurück
        geist.removeAttribute('id'); geist.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
        geist.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${Math.min(rect.height, innerHeight - rect.top)}px;overflow:hidden;margin:0;z-index:6;pointer-events:none;transform-origin:0 50%;backface-visibility:hidden`;
        document.body.appendChild(geist);
        if (r > 0) {
          geist.animate([{ transform: 'perspective(1800px) rotateY(0)', filter: 'brightness(1)' }, { transform: 'perspective(1800px) rotateY(-75deg)', filter: 'brightness(.55)', opacity: 1, offset: .8 }, { transform: 'perspective(1800px) rotateY(-95deg)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' }).onfinish = () => geist.remove();
          neuEl.animate([{ filter: 'brightness(.5)', transform: 'translateX(14px)' }, { filter: 'brightness(1)', transform: 'none' }], { duration: 620, easing: 'ease-out' });
        } else {
          geist.style.transformOrigin = ''; geist.animate([{ opacity: 1 }, { opacity: 0, filter: 'brightness(.5)' }], { duration: 560, fill: 'forwards' }).onfinish = () => geist.remove();
          neuEl.style.transformOrigin = '0 50%';
          neuEl.animate([{ transform: 'perspective(1800px) rotateY(-95deg)', opacity: 0, filter: 'brightness(.5)' }, { opacity: 1, offset: .15 }, { transform: 'none', opacity: 1, filter: 'brightness(1)' }], { duration: 640, easing: 'cubic-bezier(.25,.8,.25,1)' }).onfinish = () => neuEl.style.transformOrigin = '';
        }
      }
      return;
    }
    if (j === 'anpassen') { anpassen(t.closest('[data-j]').dataset.id); return; }
    if (j === 'neuer-bereich') { neuerBereich(); return; }
    if (j === 'ausgeblendet') {
      AS.fenster(`<h2 class="disp">Ausgeblendet</h2>${S.d.journalBereiche.filter(b => b.aus).map(b => `<div class="st-zeile"><span class="l">${AS.esc(b.name)}</span><button class="btn klein" data-zeigen="${b.id}">${AS.i('plus')}Wieder zeigen</button></div>`).join('')}<div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button></div>`,
        (el, zu) => el.onclick = e => { const z = e.target.closest('[data-zeigen]'); if (!z) return; S.aendern(d => { delete d.journalBereiche.find(x => x.id === z.dataset.zeigen).aus; }, 'journal-still'); zu(); render('still'); AS.ton('erledigt'); });
      return;
    }
    if (j === 'abschliessen') {
      setzen(x => x.fertig = true); AS.ton('erledigt');
      const f = AS.$('.j-fuss', st.main); f.innerHTML = `<div class="j-fertig zeigt">${haken()}<div><b>Tag abgeschlossen</b><span class="mini">Er erscheint jetzt in deiner Jahres-Stimmung.</span></div></div>`;
      return;
    }
    const s = t.closest('[data-stm]');
    if (s) {
      const n = +s.dataset.stm; setzen(x => x.stimmung = x.stimmung === n ? undefined : n); AS.ton('klick');
      AS.$$('.stm-b', st.main).forEach(b => { const an = +b.dataset.stm === eintrag().stimmung; b.classList.toggle('an', an); b.classList.toggle('leise', !!eintrag().stimmung && !an); });
      if (eintrag().stimmung === n && tempo() === 1) s.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(1.12)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      return;
    }
    const sc = t.closest('[data-schlaf]');
    if (sc) { setzen(x => { x.schlaf = x.schlaf || {}; x.schlaf.std = Math.max(0, Math.min(16, (x.schlaf.std ?? 7) + (x.schlaf.std == null ? 0 : +sc.dataset.schlaf))); }); AS.ton('klick'); bereichNeu('schlaf'); hops('[data-b="schlaf"] .sl-w'); return; }
    const q = t.closest('[data-qual]'); if (q) { setzen(x => { x.schlaf = x.schlaf || {}; x.schlaf.qual = x.schlaf.qual === q.dataset.qual ? undefined : q.dataset.qual; }); AS.ton('klick'); bereichNeu('schlaf'); return; }
    const tr = t.closest('[data-trink]');
    if (tr) {
      const id = tr.dataset.trink, n = +tr.dataset.n, vorher = (eintrag().getraenke || {})[id] || 0;
      setzen(x => { x.getraenke = x.getraenke || {}; x.getraenke[id] = Math.max(0, (x.getraenke[id] || 0) + n); }); AS.ton('klick');
      bereichNeu('getraenke');
      if (n > 0 && vorher < 8) { const gl = AS.$$(`[data-b="getraenke"] .gt`, st.main)[S.d.getraenke.filter(x => !x.aus).findIndex(x => x.id === id)]?.querySelectorAll('.gl'); if (gl && gl[vorher]) gl[vorher].classList.add('fuellt'); }
      return;
    }
    const o = t.closest('[data-opt]');
    if (o) {
      const bid = o.dataset.bid, wert = o.dataset.opt, b = S.d.journalBereiche.find(x => x.id === bid);
      setzen(x => { if (b.typ === 'einzeln') x[bid] = x[bid] === wert ? undefined : wert; else { const l = x[bid] = x[bid] || []; const i = l.indexOf(wert); if (i < 0) l.push(wert); else l.splice(i, 1); } });
      AS.ton('klick');
      if (b.typ === 'einzeln') AS.$$(`[data-bid="${bid}"]`, st.main).forEach(c => c.classList.toggle('an', c === o && eintrag()[bid] === wert));
      else o.classList.toggle('an');
      if (o.classList.contains('an') && tempo() === 1) o.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      return;
    }
    const z = t.closest('[data-zahl]');
    if (z) { const b = S.d.journalBereiche.find(x => x.id === z.dataset.zahl); setzen(x => { x[b.id] = Math.max(0, Math.round(((x[b.id] ?? 0) + (+z.dataset.n) * (b.schritt || 1)) * 10) / 10); }); AS.ton('klick'); bereichNeu(b.id); hops(`[data-b="${b.id}"] .sl-w`); return; }
  }
  function hops(sel) { const el = AS.$(sel, st.main); if (el && tempo() === 1) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 300 }); }

  let textTimer, letzterTick = null;
  function eingabe(e) {
    const r = e.target.dataset.regler;
    if (r) {
      const b = S.d.journalBereiche.find(x => x.id === r), v = +e.target.value, f = farbeRegler(v, b.umgekehrt);
      e.target.classList.remove('unberuehrt'); e.target.style.setProperty('--f', f); e.target.style.setProperty('--p', (v - 1) / 9 * 100 + '%');
      const zl = e.target.parentElement.querySelector('.rg-z'); zl.innerHTML = v + '<small>/10</small>'; zl.style.color = f;
      if (letzterTick !== v) { letzterTick = v; AS.ton('klick'); }
      setzen(x => x[r] = v);
      return;
    }
    const tx = e.target.dataset.text;
    if (tx) { clearTimeout(textTimer); textTimer = setTimeout(() => setzen(x => x[tx] = e.target.value.trim() || undefined), 400); }
  }

  AS.seiten.journal = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = eingabe; m.onkeydown = null; m.onchange = null; },
    neu: ['journal', 'alles'],
    status: st
  };
})();
