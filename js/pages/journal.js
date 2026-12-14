/* Seite: Journal
   Eintrag zum Antippen (Bereiche frei anpassbar, eigene Bereiche) · Tag abschließen ·
   Auswertung mit Jahres-Stimmung, Schlaf, Energie/Stress, Getränken, Aktivitäten, Erkenntnissen
   v0.38: drei Gruppen (Ansicht bleibt), Fortschritts-Ring, Monat in Pixeln, Bewertung mit 10 Punkten,
   Nox füllt vor (Wetter, Kalender), Schnell-Modus, Foto des Tages, mehr Zusammenhänge */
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
  /* ---------- v0.38: Gruppen, Fortschritt, Vorschläge ---------- */
  const GRUPPEN = [['geht', 'Wie geht\'s dir', 'smiley'], ['los', 'Was war los', 'calendar-dots'], ['gedanken', 'Gedanken', 'note-pencil']];
  const STANDARD_GRUPPE = { stimmung: 'geht', energie: 'geht', schlaf: 'geht', stress: 'geht', satz: 'gedanken' };
  const gruppeVon = b => b.gruppe || STANDARD_GRUPPE[b.id] || (b.typ === 'text' ? 'gedanken' : b.typ === 'regler' || b.typ === 'stimmung' ? 'geht' : 'los');
  function ausgefuellt(b, e) {
    if (b.typ === 'stimmung') return !!e.stimmung;
    if (b.typ === 'schlaf') return !!e.schlaf && (e.schlaf.std != null || !!e.schlaf.qual);
    if (b.typ === 'getraenke') return Object.values(e.liter || {}).some(v => v > 0);
    if (b.typ === 'auswahl') return [].concat(e[b.id] || []).length > 0;
    if (b.typ === 'text') return !!e[b.id] || (b.id === 'satz' && !!e.foto);
    return e[b.id] != null && e[b.id] !== '';
  }
  function fortschritt(iso = st.datum) { const e = eintrag(iso), l = S.d.journalBereiche.filter(b => !b.aus); return { f: l.filter(b => ausgefuellt(b, e)).length, n: l.length }; }
  /* Nox füllt vor: Wetter aus der Vorhersage, Bewegung und Tätigkeiten aus dem Kalender (nur heute, nur Vorschlag) */
  function vorschlaege() {
    if (st.datum !== Z.heute()) return {};
    const v = {}, dazu = (id, o) => { (v[id] = v[id] || []).includes(o) || v[id].push(o); };
    const w = AS.wetterTag && AS.wetterTag(st.datum);
    if (w && w.code != null) { const c = w.code; dazu('wetter', c <= 1 ? 'Sonnig' : c <= 3 ? 'Bewölkt' : c <= 48 ? 'Nebel' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'Schnee' : 'Regen'); }
    const termine = S.d.termine.filter(t => t.datum === st.datum).concat(AS.wiederholTermine ? AS.wiederholTermine(st.datum) : []);
    termine.forEach(t => { const x = (t.titel || '').toLowerCase();
      if (/training/.test(x)) { dazu('bewegung', 'Training'); dazu('mitwem', 'Team'); }
      if (/\bspiel\b|heimspiel|auswärts|turnier/.test(x)) { dazu('bewegung', 'Spiel'); dazu('mitwem', 'Team'); }
      if (t.kat === 'amt') dazu('gemacht', 'Arbeit');
      if (t.kat === 'schule' || /berufsschule/.test(x)) dazu('gemacht', 'Berufsschule');
    });
    const e = eintrag();
    Object.keys(v).forEach(id => { const b = S.d.journalBereiche.find(x => x.id === id); if (!b || b.aus || ausgefuellt(b, e)) { delete v[id]; return; } v[id] = v[id].filter(o => (b.optionen || []).includes(o)); if (!v[id].length) delete v[id]; });
    return v;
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
      <div class="rechts">${st.tab === 'eintrag' ? `${ringHtml()}<button class="btn" data-j="schnell" title="Schnell-Modus: eine Frage pro Bildschirm">${AS.i('lightning')}<span class="j-schnell-t">Schnell</span></button><button class="rund gross" data-j="zurueck" aria-label="Tag zurück">${AS.i('caret-left')}</button><button class="rund gross" data-j="vor" aria-label="Tag weiter" ${istHeute ? 'disabled style="opacity:.35"' : ''}>${AS.i('caret-right')}</button>${istHeute ? '' : '<button class="btn" data-j="heute">Heute</button>'}` : ''}
      <div class="umsch glas"><button class="${st.tab === 'eintrag' ? 'an' : ''}" data-tab="eintrag">Eintrag</button><button class="${st.tab === 'auswertung' ? 'an' : ''}" data-tab="auswertung">Auswertung</button></div></div></header>`;
  }

  function ringHtml() {
    const p = fortschritt(), U = 2 * Math.PI * 20, a = p.n ? p.f / p.n : 0;
    return `<div class="j-ring" title="${p.f} von ${p.n} Bereichen ausgefüllt"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" class="jr-v" stroke-dasharray="${(U * a).toFixed(1)} ${U.toFixed(1)}"/></svg><span><b>${p.f}</b>/${p.n}</span></div>`;
  }
  /* Der Monat als Pixel: eine Farbe pro Stimmung, Tippen öffnet den Tag */
  function monatHtml() {
    const d = Z.datum(st.datum), j = d.getFullYear(), m = d.getMonth(), tage = new Date(j, m + 1, 0).getDate(), heute = Z.heute();
    let h = '';
    for (let t = 1; t <= tage; t++) {
      const iso = j + '-' + String(m + 1).padStart(2, '0') + '-' + String(t).padStart(2, '0'), s = (S.d.journal[iso] || {}).stimmung;
      h += `<button class="${iso === st.datum ? 'jm-an' : ''} ${iso > heute ? 'zukunft' : ''}" ${iso > heute ? 'disabled' : `data-jtag="${iso}"`} style="${s ? 'background:' + STIMMUNG[s - 1][2] : ''}" aria-label="${t}. ${Z.MONATE[m]}${s ? ', ' + STIMMUNG[s - 1][1] : ''}" title="${Z.kurz(iso)}${s ? ' · ' + STIMMUNG[s - 1][1] : ''}"></button>`;
    }
    return `<div class="j-monat glas"><span class="mini">${Z.MONATE[m]}</span><div class="jm-p" style="--n:${tage}">${h}</div></div>`;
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
      return `<div class="rg"><div class="rg-z disp" style="color:${v ? farbeRegler(v, b.umgekehrt) : 'var(--text3)'}">${v ? v + '<small>/10</small>' : '<span class="rg-leer">Noch nicht bewertet</span>'}</div>
        <div class="rg-p" role="radiogroup" aria-label="${AS.esc(b.name)}">${[...Array(10)].map((_, i) => `<button data-rp="${b.id}" data-v="${i + 1}" class="${v && i < v ? 'an' : ''}" style="--f:${farbeRegler(i + 1, b.umgekehrt)}" role="radio" aria-checked="${v === i + 1}" aria-label="${i + 1} von 10"><i></i></button>`).join('')}</div>
        <div class="rg-l"><span>${b.umgekehrt ? 'entspannt' : 'leer'}</span><span>${b.umgekehrt ? 'sehr gestresst' : 'voller Energie'}</span></div></div>`;
    }
    if (b.typ === 'schlaf') {
      const s = e.schlaf || {};
      return `<div class="sl-z"><button class="rund" data-schlaf="-0.5" aria-label="weniger">${minus()}</button><div class="disp sl-w">${s.std != null ? String(s.std).replace('.', ',') : '<span class="leer-w">–</span>'}<small>Std</small></div><button class="rund" data-schlaf="0.5" aria-label="mehr">${plus()}</button></div>
        <div class="chips mitte">${['schlecht', 'okay', 'gut'].map(q => `<button class="chip ${s.qual === q ? 'an' : ''}" data-qual="${q}" style="--k:${q === 'gut' ? '#5FD39A' : q === 'okay' ? '#FFD36A' : '#FF9B6A'}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>`;
    }
    if (b.typ === 'getraenke') {
      return AS.getraenkeHtml(st.datum);
    }
    if (b.typ === 'auswahl' || b.typ === 'einzeln') {
      const gewaehlt = b.typ === 'einzeln' ? [e[b.id]] : [].concat(e[b.id] || []), vor = (st.vor || {})[b.id] || [];
      return `<div class="chips">${(b.optionen || []).map((o, i) => `<button class="chip jc ${gewaehlt.includes(o) ? 'an' : ''} ${!gewaehlt.includes(o) && vor.includes(o) ? 'vor' : ''}" ${vor.includes(o) ? 'title="Vorschlag von Nox, antippen zum Übernehmen"' : ''} data-opt="${AS.esc(o)}" data-bid="${b.id}" style="--k:${farbeOption(b, o, i)}"><i></i>${AS.esc(o)}</button>`).join('')}</div>`;
    }
    if (b.typ === 'zahl') {
      const v = e[b.id];
      return `<div class="sl-z"><button class="rund" data-zahl="${b.id}" data-n="-1" aria-label="weniger">${minus()}</button><div class="disp sl-w">${v != null ? String(v).replace('.', ',') : '<span class="leer-w">–</span>'}<small>${AS.esc(b.einheit || '')}</small></div><button class="rund" data-zahl="${b.id}" data-n="1" aria-label="mehr">${plus()}</button></div>`;
    }
    if (b.typ === 'text') {
      const t = `<textarea class="notiz j-text" data-text="${b.id}" maxlength="280" placeholder="Ein Satz, der den Tag beschreibt …">${AS.esc(e[b.id] || '')}</textarea>`;
      if (b.id !== 'satz') return t;
      const bild = e.foto && AS.dateiBild ? AS.dateiBild(e.foto) : null;
      return `<div class="j-satz">${t}<label class="j-foto ${bild ? 'hat' : ''}" title="Foto des Tages" ${bild ? `style="background-image:url(${bild})"` : ''}>${bild ? `<button class="j-foto-weg" data-j="foto-weg" aria-label="Foto entfernen">${AS.i('x')}</button>` : `${AS.i('camera')}<span>Foto</span>`}<input type="file" accept="image/*" data-j-foto hidden></label></div>`;
    }
    return '';
  }
  const minus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const plus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function eintragAnsicht() {
    const e = eintrag(), sichtbar = S.d.journalBereiche.filter(b => !b.aus);
    st.vor = vorschlaege();
    let i = 0;
    const gruppen = GRUPPEN.map(([gid, name, icon]) => {
      const l = sichtbar.filter(b => gruppeVon(b) === gid); if (!l.length) return '';
      const f = l.filter(b => ausgefuellt(b, e)).length, vor = l.some(b => st.vor[b.id]);
      return `<section class="jgr" data-gruppe="${gid}"><h2 class="jgr-k">${AS.i(icon)}${name}<span class="mini">${f} von ${l.length}${vor ? ' · Nox hat vorgefüllt' : ''}</span></h2><div class="jg">${l.map(b => karte(b, i++)).join('')}</div></section>`;
    }).join('');
    const p = fortschritt();
    return `${monatHtml()}${gruppen}<div class="jg"><button class="glas jk jk-neu" data-j="neuer-bereich">${AS.i('plus')}<b>Eigener Bereich</b><span class="mini">z. B. Lesen, Motivation, Schmerzen</span></button></div>
      <div class="j-fuss ${e.stimmung && !e.fertig ? 'schwebt' : ''}">${e.fertig ? `<div class="j-fertig">${haken()}<div><b>Tag abgeschlossen</b><span class="mini">Du kannst trotzdem noch etwas ändern.</span></div></div>` : `<button class="btn voll gross-b" data-j="abschliessen">${AS.i('check')}Tag abschließen<span class="j-f-n">${p.f}/${p.n}</span></button>`}
      ${S.d.journalBereiche.some(b => b.aus) ? `<button class="btn klein" data-j="ausgeblendet">${AS.i('eye-slash')}${S.d.journalBereiche.filter(b => b.aus).length} ausgeblendet</button>` : ''}</div>`;
  }
  /* Nach jeder Eingabe Ring, Gruppenzähler und Knopf auffrischen, ohne die Seite neu zu zeichnen */
  function stand() {
    if (st.tab !== 'eintrag' || !st.main) return;
    const r = AS.$('.j-ring', st.main); if (r) { const t = document.createElement('div'); t.innerHTML = ringHtml(); r.replaceWith(t.firstElementChild); }
    const e = eintrag(), sichtbar = S.d.journalBereiche.filter(b => !b.aus);
    GRUPPEN.forEach(([gid]) => { const k = AS.$(`[data-gruppe="${gid}"] .jgr-k .mini`, st.main); if (!k) return; const l = sichtbar.filter(b => gruppeVon(b) === gid), vor = l.some(b => (st.vor || {})[b.id] && !ausgefuellt(b, e)); k.textContent = `${l.filter(b => ausgefuellt(b, e)).length} von ${l.length}${vor ? ' · Nox hat vorgefüllt' : ''}`; });
    const n = AS.$('.j-f-n', st.main), p = fortschritt(); if (n) n.textContent = p.f + '/' + p.n;
    const fu = AS.$('.j-fuss', st.main); if (fu) fu.classList.toggle('schwebt', !!e.stimmung && !e.fertig);
    const tg = AS.$(`[data-jtag="${st.datum}"]`, st.main); if (tg) tg.style.background = e.stimmung ? STIMMUNG[e.stimmung - 1][2] : '';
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
    const tage = tageZurueck(30), mitDaten = tage.filter(t => Object.keys((S.d.journal[t] || {}).liter || {}).length);
    const n = Math.max(1, mitDaten.length);
    const werte = S.d.getraenke.map(g => ({ g, v: mitDaten.reduce((s, t) => s + (+S.d.journal[t].liter[g.id] || 0), 0) / n, ziel: AS.getraenkeInfo(g).ziel }));
    const max = Math.max(0.5, ...werte.map(x => Math.max(x.v, x.ziel)));
    return `<section class="glas jw"><h3>${AS.i('drop')}Getränke<span class="mini">Ø Liter pro Tag · ${mitDaten.length} Tage</span></h3>
      ${werte.map(({ g, v, ziel }, i) => `<div class="hb" style="--k:${g.farbe};--v:${i}"><span>${AS.esc(g.name)}</span><div class="hb-s"><b style="width:${v / max * 100}%"></b>${ziel ? `<i class="hb-ziel" style="left:${ziel / max * 100}%" title="Ziel ${AS.literText(ziel)}"></i>` : ''}</div><em>${AS.literText(v)}</em></div>`).join('')}</section>`;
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
    // v0.38: Trainingstage aus dem Kalender und Schlaf gegen Energie am nächsten Tag
    const trainingAm = iso => S.d.termine.filter(t => t.datum === iso).concat(AS.wiederholTermine ? AS.wiederholTermine(iso) : []).some(t => /training|\bspiel\b|heimspiel/i.test(t.titel || '')) || ((S.d.journal[iso] || {}).bewegung || []).some(x => /training|spiel/i.test(x));
    const mitT = tage.filter(([iso]) => trainingAm(iso)), ohneT = tage.filter(([iso]) => !trainingAm(iso));
    if (!zeilen.some(z => /Training/.test(z)) && mitT.length >= 3 && ohneT.length >= 3 && Math.abs(schnitt(mitT) - schnitt(ohneT)) >= .3) zeilen.push(`<div class="ek ${schnitt(mitT) > schnitt(ohneT) ? 'gut' : 'schlecht'}">${AS.i('soccer-ball')}<span>An Trainings- und Spieltagen ist deine Stimmung im Schnitt <b>${schnitt(mitT) > schnitt(ohneT) ? 'besser' : 'schlechter'}</b> (${f(schnitt(mitT))} statt ${f(schnitt(ohneT))}, aus ${mitT.length + ohneT.length} Tagen).</span></div>`);
    const paare = Object.entries(S.d.journal).filter(([iso, e]) => e.schlaf && e.schlaf.std != null && (S.d.journal[Z.plusTage(iso, 1)] || {}).energie).map(([iso, e]) => [e.schlaf.std, S.d.journal[Z.plusTage(iso, 1)].energie]);
    const kurz = paare.filter(x => x[0] < 6), lang = paare.filter(x => x[0] >= 6), en = l => l.reduce((a, x) => a + x[1], 0) / l.length;
    if (kurz.length >= 3 && lang.length >= 3 && Math.abs(en(kurz) - en(lang)) >= .8) zeilen.push(`<div class="ek ${en(kurz) < en(lang) ? 'schlecht' : 'gut'}">${AS.i('lightning')}<span>Nach weniger als 6 Std Schlaf liegt deine Energie am nächsten Tag bei ${f(en(kurz))} statt ${f(en(lang))} von 10 (aus ${paare.length} Nächten).</span></div>`);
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
    if (p) { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: 1200, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  }

  /* ---------- Bereich anpassen ---------- */
  /* v0.39: Bereich anpassen neu. Getränke als aufklappbare Zeilen (Symbol und Farbe, Ziel, Limit, Glasgröße),
     Optionen mit frei wählbarer Farbe, Sortieren am Griff, Einzel- oder Mehrfachauswahl umschaltbar */
  const VORSCHLAEGE = [['Kaffee', 'coffee', '#C98A5A', .2], ['Tee', 'tea-bag', '#8BC34A', .25], ['Saft', 'orange', '#FFA94D', .2], ['Cola', 'pint-glass', '#B5652B', .33], ['Milch', 'drop-half', '#E9EEF5', .25], ['Energy', 'lightning', '#C6E36A', .25]];
  const farbeOption = (b, o, i) => (b.farben || {})[o] || FARBEN[i % FARBEN.length];
  function anpassen(id) {
    const b = JSON.parse(JSON.stringify(S.d.journalBereiche.find(x => x.id === id)));
    const getr = b.typ === 'getraenke', mitOpt = b.typ === 'auswahl' || b.typ === 'einzeln';
    let liste = getr ? JSON.parse(JSON.stringify(S.d.getraenke)).map(g => Object.assign(g, { _z: AS.getraenkeInfo(g).ziel, _p: AS.getraenkeInfo(g).portion, _l: +g.limit || 0 }))
      : (b.optionen || []).map((o, i) => ({ name: o, alt: o, farbe: farbeOption(b, o, i) }));
    let auf = -1;
    const zahl = v => String(Math.round(v * 100) / 100).replace('.', ',');
    const schritt = (k, i, d, n) => `<div class="ba-st"><button data-st="${k}" data-i="${i}" data-d="${-d}" aria-label="weniger">${AS.i('minus')}</button><b>${n}</b><button data-st="${k}" data-i="${i}" data-d="${d}" aria-label="mehr">${AS.i('plus')}</button></div>`;
    const zeileG = (g, i) => `<div class="ba-z ${g.aus ? 'aus' : ''} ${auf === i ? 'offen' : ''}" data-zi="${i}">
      <div class="ba-k" data-auf="${i}"><span class="ba-griff" data-griff="${i}" aria-label="Ziehen zum Sortieren">${AS.i('dots-six-vertical')}</span>
        <span class="ba-ic" style="--k:${g.farbe}">${AS.i(g.icon || 'drop')}</span><b>${AS.esc(g.name || 'Neues Getränk')}</b>
        <span class="ba-pill">${g._z ? 'Ziel ' + zahl(g._z) + ' l' : 'kein Ziel'}${g._l ? ' · max ' + zahl(g._l) + ' l' : ''}${g.aus ? ' · aus' : ''}</span>${AS.i(auf === i ? 'caret-up' : 'caret-down')}</div>
      ${auf === i ? `<div class="ba-o">
        <div class="ba-r"><span>Name</span><input value="${AS.esc(g.name)}" data-on="${i}" maxlength="24"></div>
        <div class="ba-r"><span>Aussehen</span><button class="btn klein" data-look="${i}"><span class="ba-ic mini-ic" style="--k:${g.farbe}">${AS.i(g.icon || 'drop')}</span>Symbol und Farbe</button></div>
        <div class="ba-r"><span>Tagesziel</span>${schritt('_z', i, .25, g._z ? zahl(g._z) + ' l' : 'aus')}</div>
        <div class="ba-r"><span>Limit</span>${schritt('_l', i, .25, g._l ? zahl(g._l) + ' l' : 'aus')}</div>
        <div class="ba-r"><span>Ein Glas</span>${schritt('_p', i, .05, zahl(g._p) + ' l')}</div>
        <p class="mini ba-tipp">Das Limit ist eine Obergrenze, zum Beispiel für Kaffee oder Spezi. Wird es überschritten, färbt sich die Anzeige rot.</p>
        <div class="ba-r ba-fuss"><button class="btn klein" data-aus="${i}">${AS.i('eye-slash')}${g.aus ? 'Wieder zeigen' : 'Ausblenden'}</button><button class="btn klein rot" data-weg="${i}">${AS.i('trash')}Löschen</button></div></div>` : ''}</div>`;
    const zeileO = (o, i) => `<div class="ba-z ba-opt" data-zi="${i}"><div class="ba-k"><span class="ba-griff" data-griff="${i}" aria-label="Ziehen zum Sortieren">${AS.i('dots-six-vertical')}</span>
      <button class="ba-farbe" data-of="${i}" style="--k:${o.farbe}" aria-label="Farbe ändern"></button><input value="${AS.esc(o.name)}" data-on="${i}" maxlength="24">
      <button class="rund klein" data-weg="${i}" aria-label="Entfernen">${AS.i('trash')}</button></div></div>`;
    const zeilen = () => liste.map(getr ? zeileG : zeileO).join('');
    const vorschlaege = () => getr ? VORSCHLAEGE.filter(v => !liste.some(g => g.name.toLowerCase() === v[0].toLowerCase())).map(v => `<button class="chip" data-vs="${v[0]}" style="--k:${v[2]}">${AS.i(v[1])}${v[0]}</button>`).join('') : '';
    AS.fenster(`<h2 class="disp">Bereich anpassen</h2>
      <div class="feld"><label>Name</label><input id="b-name" value="${AS.esc(b.name)}" maxlength="24"></div>
      ${getr || mitOpt ? `<div class="feld"><label>${getr ? 'Getränke · Zeile antippen zum Bearbeiten, am Griff ziehen zum Sortieren' : 'Optionen · Farbe antippen zum Ändern, am Griff ziehen zum Sortieren'}</label><div id="b-liste" class="ba-liste">${zeilen()}</div>
        <label class="eingabe" style="margin-top:6px">${AS.i('plus')}<input id="b-neu" placeholder="${getr ? 'Getränk hinzufügen' : 'Option hinzufügen'}" maxlength="24"></label>
        ${getr ? `<div class="chips ba-vs" id="b-vs">${vorschlaege()}</div>` : ''}</div>` : ''}
      ${mitOpt ? `<div class="st-zeile ba-mehr"><span class="l">Mehrere gleichzeitig wählbar<span class="mini">zum Beispiel Sonne und Regen an wechselhaften Tagen</span></span><button class="schalter ${b.typ === 'auswahl' ? 'an' : ''}" id="b-mehr" aria-label="Mehrere gleichzeitig wählbar"></button></div>` : ''}
      ${b.typ === 'zahl' ? `<div class="zeile"><div class="feld"><label>Einheit</label><input id="b-einheit" value="${AS.esc(b.einheit || '')}" maxlength="10"></div><div class="feld"><label>Schritt</label><input id="b-schritt" type="number" step="0.5" min="0.5" value="${b.schritt || 1}"></div></div>` : ''}
      <div class="fuss"><button class="btn" id="b-aus">${AS.i('eye-slash')}Bereich ausblenden</button>${b.eigen ? `<button class="btn rot" id="b-loeschen" aria-label="Bereich löschen">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="b-ok">${AS.i('check')}Fertig</button></div>`,
      (el, zu) => {
        el.classList.add('ba-fenster');
        const neu = () => { const box = AS.$('#b-liste', el); if (box) box.innerHTML = zeilen(); const v = AS.$('#b-vs', el); if (v) v.innerHTML = vorschlaege(); };
        el.oninput = e => { const i = e.target.dataset.on; if (i != null) { liste[+i].name = e.target.value; const k = e.target.closest('.ba-z').querySelector('.ba-k b'); if (k) k.textContent = e.target.value || 'Neues Getränk'; } };
        el.onclick = e => {
          const t = e.target.closest('button,[data-auf]'); if (!t || e.target.closest('input')) return;
          const d = t.dataset;
          if (d.auf != null && !e.target.closest('[data-griff]')) { auf = auf === +d.auf ? -1 : +d.auf; AS.ton('klick'); neu(); return; }
          if (d.st) { const g = liste[+d.i]; const min = d.st === '_p' ? .05 : 0; g[d.st] = Math.max(min, Math.round((g[d.st] + +d.d) * 100) / 100); AS.ton('klick'); neu(); return; }
          if (d.look != null) { const g = liste[+d.look]; AS.ton('auf'); AS.wahl.fenster({ icon: g.icon || 'drop', farbe: g.farbe }, { titel: 'Getränk', name: g.name }, x => { g.icon = x.icon; g.farbe = x.farbe; neu(); }); return; }
          if (d.of != null) { const o = liste[+d.of]; AS.ton('auf'); AS.wahl.fenster({ farbe: o.farbe }, { symbol: false, titel: 'Farbe', name: o.name }, x => { o.farbe = x.farbe; neu(); }); return; }
          if (d.weg != null) { liste.splice(+d.weg, 1); auf = -1; AS.ton('zu'); neu(); return; }
          if (d.aus != null) { const g = liste[+d.aus]; g.aus = !g.aus; AS.ton('klick'); neu(); return; }
          if (d.vs) { const v = VORSCHLAEGE.find(x => x[0] === d.vs); liste.push({ id: 'g' + S.id(), name: v[0], icon: v[1], farbe: v[2], _z: 0, _l: 0, _p: v[3] }); auf = -1; AS.ton('erledigt'); neu(); return; }
          if (t.id === 'b-mehr') { t.classList.toggle('an'); AS.ton('klick'); return; }
        };
        // Sortieren am Griff: Maus und Finger
        let zg = null;
        el.addEventListener('pointerdown', e => { const g = e.target.closest('[data-griff]'); if (!g) return; e.preventDefault(); const z = g.closest('.ba-z'); zg = { z, y: e.clientY, i: +z.dataset.zi }; z.classList.add('zieht'); try { g.setPointerCapture(e.pointerId); } catch (x) { } });
        el.addEventListener('pointermove', e => {
          if (!zg) return; const dy = e.clientY - zg.y; zg.z.style.transform = `translateY(${dy}px)`;
          const box = AS.$('#b-liste', el), alle = [...box.children], mitte = zg.z.getBoundingClientRect().top + zg.z.offsetHeight / 2;
          const ziel = alle.findIndex(x => x !== zg.z && mitte < x.getBoundingClientRect().top + x.offsetHeight / 2);
          zg.ziel = ziel < 0 ? alle.length - 1 : (ziel > zg.i ? ziel - 1 : ziel);
          alle.forEach((x, k) => { if (x === zg.z) return; const sh = zg.ziel <= k && k < zg.i ? zg.z.offsetHeight + 6 : zg.i < k && k <= zg.ziel ? -(zg.z.offsetHeight + 6) : 0; x.style.transform = sh ? `translateY(${sh}px)` : ''; });
        });
        const loslassen = () => { if (!zg) return; const { i, ziel } = zg; zg = null; if (ziel != null && ziel !== i) { const [x] = liste.splice(i, 1); liste.splice(ziel, 0, x); if (auf === i) auf = ziel; AS.ton('klick'); } neu(); };
        el.addEventListener('pointerup', loslassen); el.addEventListener('pointercancel', loslassen);
        const nf = AS.$('#b-neu', el);
        if (nf) nf.onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { const n = e.target.value.trim(); liste.push(getr ? { id: 'g' + S.id(), name: n, icon: 'drop', farbe: FARBEN[liste.length % FARBEN.length], _z: 0, _l: 0, _p: .25 } : { name: n, farbe: FARBEN[liste.length % FARBEN.length] }); e.target.value = ''; if (getr) auf = liste.length - 1; AS.ton('klick'); neu(); } };
        const speichern = (aus) => {
          b.name = AS.$('#b-name', el).value.trim() || b.name; if (aus) b.aus = 1;
          if (b.typ === 'zahl') { b.einheit = AS.$('#b-einheit', el).value.trim(); b.schritt = Math.max(.5, +AS.$('#b-schritt', el).value || 1); }
          const vorher = b.typ, mehr = AS.$('#b-mehr', el);
          if (mehr) b.typ = mehr.classList.contains('an') ? 'auswahl' : 'einzeln';
          S.aendern(d => {
            if (getr) d.getraenke = liste.filter(g => g.name.trim()).map(({ _z, _l, _p, ...g }) => Object.assign(g, { name: g.name.trim(), ziel: _z, portion: _p, limit: _l || undefined }));
            else if (mitOpt) {
              const umbenannt = liste.filter(o => o.alt && o.alt !== o.name.trim() && o.name.trim());
              b.optionen = liste.map(o => o.name.trim()).filter(Boolean);
              b.farben = {}; liste.forEach(o => { if (o.name.trim()) b.farben[o.name.trim()] = o.farbe; });
              // Gespeicherte Tage mitziehen: Umbenennungen und Wechsel zwischen Einzel- und Mehrfachauswahl
              Object.values(d.journal).forEach(e => {
                if (!e || e[id] == null) return;
                umbenannt.forEach(o => { if (Array.isArray(e[id])) e[id] = e[id].map(x => x === o.alt ? o.name.trim() : x); else if (e[id] === o.alt) e[id] = o.name.trim(); });
                if (b.typ === 'auswahl' && !Array.isArray(e[id])) e[id] = e[id] ? [e[id]] : [];
                if (b.typ === 'einzeln' && Array.isArray(e[id])) e[id] = e[id][0];
              });
            }
            const i = d.journalBereiche.findIndex(x => x.id === id); d.journalBereiche[i] = b;
          }, 'journal-still');
          AS.ton(aus ? 'zu' : 'erledigt'); zu(); render('still');
          if (aus) AS.hinweis(AS.esc(b.name) + ' ausgeblendet', 'Rückgängig', () => { S.aendern(d => { delete d.journalBereiche.find(x => x.id === id).aus; }, 'journal-still'); render('still'); });
          else { const k = AS.$(`[data-b="${id}"]`, st.main); if (k) k.classList.add('rastet'); if (vorher !== b.typ) AS.hinweis(b.typ === 'auswahl' ? 'Jetzt sind mehrere gleichzeitig wählbar' : 'Jetzt ist nur eins wählbar'); }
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
      <div class="feld"><label>Gruppe</label><div class="chips" id="n-gr">${GRUPPEN.map(([g, n], i) => `<button class="chip ${i === 1 ? 'an' : ''}" data-ngr="${g}" style="--k:#9B8CFF">${n}</button>`).join('')}</div></div>
      <div class="feld" id="n-opt"><label>Optionen, mit Komma getrennt</label><input id="n-optionen" placeholder="z. B. Buch, Comic, Artikel"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="n-ok">${AS.i('plus')}Anlegen</button></div>`,
      (el, zu) => {
        let gruppe = 'los';
        el.onclick = e => { const g = e.target.closest('[data-ngr]'); if (g) { gruppe = g.dataset.ngr; AS.$$('[data-ngr]', el).forEach(x => x.classList.toggle('an', x === g)); AS.ton('klick'); return; } const t = e.target.closest('[data-typ]'); if (!t) return; typ = t.dataset.typ; AS.$$('[data-typ]', el).forEach(x => x.classList.toggle('an', x === t)); AS.$('#n-opt', el).style.display = typ === 'auswahl' || typ === 'einzeln' ? '' : 'none'; AS.ton('klick'); };
        AS.$('#n-ok', el).onclick = () => {
          const name = AS.$('#n-name', el).value.trim(); if (!name) { AS.ton('fehler'); return; }
          const b = { id: 'b' + S.id(), typ, name, icon: 'star', eigen: 1, gruppe };
          if (typ === 'auswahl' || typ === 'einzeln') b.optionen = AS.$('#n-optionen', el).value.split(',').map(x => x.trim()).filter(Boolean);
          if (typ === 'zahl') { b.einheit = ''; b.schritt = 1; }
          if (typ === 'text') b.breit = 1;
          S.aendern(d => d.journalBereiche.push(b), 'journal-still'); AS.ton('erledigt'); zu(); render('still');
          const k = AS.$(`[data-b="${b.id}"]`, st.main); if (k) { k.classList.add('neu-b'); k.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        };
      });
  }

  /* ---------- Schnell-Modus: eine Frage pro Bildschirm ---------- */
  function schnell() {
    if (st.tab !== 'eintrag') { st.tab = 'eintrag'; render('still'); }
    const fragen = { stimmung: 'Wie war dein Tag?', energie: 'Wie viel Energie hattest du?', stress: 'Wie gestresst warst du?', schlaf: 'Wie hast du geschlafen?', bewegung: 'Hast du dich bewegt?', essen: 'Was hast du gegessen?', wetter: 'Wie war das Wetter?', mitwem: 'Mit wem warst du unterwegs?', gemacht: 'Was hast du gemacht?', satz: 'Ein Satz zum Tag?' };
    const schritte = S.d.journalBereiche.filter(b => !b.aus && ['stimmung', 'regler', 'schlaf', 'auswahl', 'einzeln', 'text', 'zahl'].includes(b.typ));
    let i = 0;
    const html = () => { const b = schritte[i]; if (!b) return `<div class="js-ende">${haken()}<h2 class="disp">Fertig für heute</h2><p class="mini">${fortschritt().f} von ${fortschritt().n} Bereichen ausgefüllt.</p><div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" data-js="ab">${AS.i('check')}Tag abschließen</button></div></div>`;
      return `<div class="js-k"><span class="mini">${i + 1} von ${schritte.length}</span><div class="js-balken"><b style="width:${i / schritte.length * 100}%"></b></div></div>
        <h2 class="disp js-f">${AS.esc(fragen[b.id] || b.name)}</h2><section class="jk js-b" data-b="${b.id}">${inhalt(b)}</section>
        <div class="fuss">${i ? `<button class="btn" data-js="zurueck">${AS.i('caret-left')}</button>` : ''}<span class="platz"></span><button class="btn" data-js="weiter">${ausgefuellt(b, eintrag()) ? 'Weiter' : 'Überspringen'}${AS.i('caret-right')}</button></div>`; };
    AS.fenster(`<div class="js-box">${html()}</div>`, (el, zu) => {
      el.classList.add('js-fenster');
      const box = AS.$('.js-box', el);
      const zeigen = r => { box.innerHTML = html(); if (tempo() === 1) box.animate([{ opacity: 0, transform: `translateX(${r * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' }); const ta = AS.$('textarea', box); if (ta) ta.focus(); };
      const weiter = () => { i = Math.min(schritte.length, i + 1); zeigen(1); };
      el.addEventListener('click', e => {
        const a = e.target.closest('[data-js]')?.dataset.js;
        if (a === 'weiter') { weiter(); return; }
        if (a === 'zurueck') { i = Math.max(0, i - 1); zeigen(-1); return; }
        if (a === 'ab') { setzen(x => x.fertig = true); AS.ton('erledigt'); zu(); render('still'); AS.hinweis('Tag abgeschlossen. Gute Nacht.'); return; }
        const b = schritte[i]; if (!b || !e.target.closest('.js-b')) return;
        klick(e, box);
        const sec = AS.$('.js-b', box); if (sec) sec.innerHTML = inhalt(b);
        const w = AS.$('[data-js="weiter"]', box); if (w) w.firstChild.textContent = ausgefuellt(b, eintrag()) ? 'Weiter' : 'Überspringen';
        // Einfache Fragen gehen nach der Antwort von selbst weiter
        if (['stimmung', 'regler', 'einzeln'].includes(b.typ) && ausgefuellt(b, eintrag()) && (e.target.closest('[data-stm],[data-rp],[data-opt]'))) setTimeout(() => { if (schritte[i] === b) weiter(); }, 380);
      });
      el.addEventListener('input', e => eingabe(e));
    });
  }

  /* ---------- Klicks ---------- */
  function klick(e, wurzel) {
    const vorher = JSON.stringify(eintrag());
    klickInnen(e, wurzel || st.main);
    if (JSON.stringify(eintrag()) !== vorher) stand();
  }
  function klickInnen(e, W) {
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
          neuEl.animate([{ transform: 'perspective(1800px) rotateY(-95deg)', opacity: 0, filter: 'brightness(.5)' }, { opacity: 1, offset: .15 }, { transform: 'none', opacity: 1, filter: 'brightness(1)' }], { duration: 640, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => neuEl.style.transformOrigin = '';
        }
      }
      return;
    }
    if (j === 'anpassen') { anpassen(t.closest('[data-j]').dataset.id); return; }
    if (j === 'schnell') { AS.ton('auf'); schnell(); return; }
    if (j === 'foto-weg') { e.preventDefault(); const id = eintrag().foto; setzen(x => delete x.foto); if (id && AS.dateiLoeschen) AS.dateiLoeschen(id); AS.ton('zu'); bereichNeu('satz'); return; }
    const jt = t.closest('[data-jtag]'); if (jt) { if (jt.dataset.jtag !== st.datum) { st.datum = jt.dataset.jtag; AS.ton('klick'); render('still'); } return; }
    const rp = t.closest('[data-rp]');
    if (rp) {
      const id = rp.dataset.rp, v = +rp.dataset.v; setzen(x => x[id] = x[id] === v ? undefined : v); AS.ton('klick');
      const sec = rp.closest('[data-b]'); if (sec) { const b = S.d.journalBereiche.find(x => x.id === id), h3 = sec.querySelector('h3'); sec.innerHTML = (h3 ? h3.outerHTML : '') + inhalt(b); const neu = sec.querySelector(`[data-v="${v}"]`); if (neu && tempo() === 1) neu.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.32,.64,1)' }); }
      return;
    }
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
      AS.$$('.stm-b', W).forEach(b => { const an = +b.dataset.stm === eintrag().stimmung; b.classList.toggle('an', an); b.classList.toggle('leise', !!eintrag().stimmung && !an); });
      if (eintrag().stimmung === n && tempo() === 1) s.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(1.12)' }], { duration: 420, easing: 'cubic-bezier(.34,1.32,.64,1)' });
      return;
    }
    const sc = t.closest('[data-schlaf]');
    if (sc) { setzen(x => { x.schlaf = x.schlaf || {}; x.schlaf.std = Math.max(0, Math.min(16, (x.schlaf.std ?? 7) + (x.schlaf.std == null ? 0 : +sc.dataset.schlaf))); }); AS.ton('klick'); bereichNeu('schlaf'); hops('[data-b="schlaf"] .sl-w'); return; }
    const q = t.closest('[data-qual]'); if (q) { setzen(x => { x.schlaf = x.schlaf || {}; x.schlaf.qual = x.schlaf.qual === q.dataset.qual ? undefined : q.dataset.qual; }); AS.ton('klick'); bereichNeu('schlaf'); return; }
    const o = t.closest('[data-opt]');
    if (o) {
      const bid = o.dataset.bid, wert = o.dataset.opt, b = S.d.journalBereiche.find(x => x.id === bid);
      setzen(x => { if (b.typ === 'einzeln') x[bid] = x[bid] === wert ? undefined : wert; else { const l = x[bid] = [].concat(x[bid] || []); const i = l.indexOf(wert); if (i < 0) l.push(wert); else l.splice(i, 1); } });
      AS.ton('klick');
      if (b.typ === 'einzeln') AS.$$(`[data-bid="${bid}"]`, W).forEach(c => c.classList.toggle('an', c === o && eintrag()[bid] === wert));
      else o.classList.toggle('an');
      o.classList.remove('vor');
      if (o.classList.contains('an') && tempo() === 1) o.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.34,1.32,.64,1)' });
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
    if (tx) { clearTimeout(textTimer); textTimer = setTimeout(() => { setzen(x => x[tx] = e.target.value.trim() || undefined); stand(); }, 400); }
  }

  AS.seiten.journal = {
    render(m) {
      st.main = m; render('auf'); m.onclick = e => klick(e); m.oninput = eingabe; m.onkeydown = null;
      m.onchange = async e => {
        if (!e.target.matches('[data-j-foto]') || !e.target.files[0]) return;
        try { const alt = eintrag().foto, id = await AS.bildSpeichernGross(e.target.files[0], 1400); setzen(x => x.foto = id); if (alt && AS.dateiLoeschen) AS.dateiLoeschen(alt); AS.ton('erledigt'); bereichNeu('satz'); stand(); } catch (x) { AS.hinweis('Das Foto ließ sich nicht laden.'); }
      };
      if (AS.journalSchnell) { AS.journalSchnell = false; st.datum = Z.heute(); setTimeout(schnell, 350); }
    },
    neu: ['journal', 'alles'],
    status: st
  };
  AS.journalSchnellStart = () => { AS.journalSchnell = false; schnell(); };
})();
