/* Seite: Sport
   Eigener Verein (SV Kaiserpfalz) links, Lieblingsverein (1. FC Magdeburg) rechts ·
   FCM-Daten automatisch von OpenLigaDB · Torwart-Saison · Spiel eintragen per Sprache oder Antippen ·
   optional das offizielle fussball.de-Widget für den eigenen Verein */
(function () {
  const S = AS.store, Z = AS.zeit;
  const WEICH = 'cubic-bezier(.3,.8,.2,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const SP = () => S.d.sport;
  const aendern = (fn, b = 'sport-still') => S.aendern(d => fn(d.sport), b);
  const st = { main: null, uhr: null, laedt: false };
  const zwei = n => String(n).padStart(2, '0');

  /* Saisonbeginn: 1. Juli */
  function saisonStart() { const h = new Date(), j = h.getMonth() >= 6 ? h.getFullYear() : h.getFullYear() - 1; return { jahr: j, iso: j + '-07-01' }; }

  function schild(kurz, farbe, gross) {
    return `<span class="schild ${gross ? 'gross' : ''}" style="--c:${farbe}"><svg viewBox="0 0 40 46"><path d="M20 2 37 8v14c0 11-7.5 18.5-17 22C10.5 40.5 3 33 3 22V8z" fill="color-mix(in srgb,${farbe} 30%,transparent)" stroke="${farbe}" stroke-width="2"/></svg><b>${AS.esc(kurz)}</b></span>`;
  }

  /* Echtes Wappen (von OpenLigaDB oder aus dem Screenshot nicht möglich), sonst das gezeichnete Schild */
  function wappen(url, kurz, farbe, gross) {
    if (!url) return schild(kurz, farbe, gross);
    return `<span class="wappen ${gross ? 'gross' : ''}"><img src="${AS.esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.outerHTML=this.parentNode.dataset.ersatz" ></span>`.replace('<span class="wappen', `<span data-ersatz="${AS.esc(schild(kurz, farbe, gross))}" class="wappen`);
  }
  const LIGEN = { bl1: 'Bundesliga', bl2: '2. Bundesliga', bl3: '3. Liga' };

  /* ---------- OpenLigaDB (kostenlos, ohne Schlüssel) ---------- */
  async function ligaHolen(liga, j) {
    const [sp, tab] = await Promise.all([
      fetch(`https://api.openligadb.de/getmatchdata/${liga}/${j}`).then(r => { if (!r.ok) throw 0; return r.json(); }),
      fetch(`https://api.openligadb.de/getbltable/${liga}/${j}`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => [])
    ]);
    return { sp: sp || [], tab: tab || [] };
  }
  async function fanLaden(erzwingen) {
    const f = SP().fan, c = SP().fanCache;
    if (!f.auto || st.laedt) return;
    if (!erzwingen && c && Date.now() - c.zeit < 3 * 36e5 && !c.fehler && (c.spiele || []).length) return;
    st.laedt = true;
    const j = saisonStart().jahr;
    const passt = n => (n || '').toLowerCase().includes(f.suche.toLowerCase());
    try {
      // Liga automatisch finden: erst die bekannte, dann die anderen (nach Auf- oder Abstieg)
      let liga = f.liga, d = await ligaHolen(liga, j);
      if (!d.sp.some(m => passt(m.team1?.teamName) || passt(m.team2?.teamName))) {
        for (const l of Object.keys(LIGEN).filter(x => x !== liga)) { const t = await ligaHolen(l, j).catch(() => null); if (t && t.sp.some(m => passt(m.team1?.teamName) || passt(m.team2?.teamName))) { liga = l; d = t; break; } }
      }
      const { sp, tab } = d;
      let eigenLogo = '';
      const spiele = sp.filter(m => passt(m.team1?.teamName) || passt(m.team2?.teamName)).map(m => {
        const heim = passt(m.team1.teamName), end = (m.matchResults || []).find(r => r.resultTypeID === 2) || (m.matchResults || []).slice(-1)[0];
        const ich = heim ? m.team1 : m.team2, geg = heim ? m.team2 : m.team1; if (ich.teamIconUrl) eigenLogo = ich.teamIconUrl;
        return { zeit: m.matchDateTime, heim, gegner: geg.teamName, gegnerKurz: geg.shortName, gegnerLogo: geg.teamIconUrl || '', fertig: m.matchIsFinished, tore: end ? (heim ? end.pointsTeam1 : end.pointsTeam2) : null, gegentore: end ? (heim ? end.pointsTeam2 : end.pointsTeam1) : null, spieltag: m.group?.groupName || '', ort: m.location?.locationCity || '' };
      });
      const tabelle = tab.map((t, i) => ({ platz: i + 1, name: t.teamName, kurz: t.shortName, logo: t.teamIconUrl || '', sp: t.matches, td: t.goalDiff, pkt: t.points, ich: passt(t.teamName) }));
      const altPlatz = c && c.tabelle ? (c.tabelle.find(x => x.ich) || {}).platz : null;
      const vorher = JSON.stringify((c && c.spiele || []).map(x => [x.zeit, x.gegner, x.tore, x.gegentore]));
      const geaendert = vorher !== JSON.stringify(spiele.map(x => [x.zeit, x.gegner, x.tore, x.gegentore]));
      S.aendern(dd => { dd.sport.fanCache = { zeit: Date.now(), spiele, tabelle, fehler: spiele.length ? null : 'keine Spiele gefunden', altPlatz, logo: eigenLogo, liga }; if (liga !== dd.sport.fan.liga) dd.sport.fan.liga = liga; }, geaendert ? 'termine' : 'sport-still');
    } catch (e) {
      aendern(s => s.fanCache = Object.assign({}, s.fanCache || {}, { fehler: 'nicht erreichbar', zeit: Date.now() }));
    }
    st.laedt = false;
    if (st.main && document.body.contains(st.main) && location.hash.includes('sport')) { const r = AS.$('#fan-spalte', st.main); if (r) { r.innerHTML = fanSpalte(); fanAnimieren(); } }
  }

  /* ---------- Bausteine ---------- */
  function countdown(ziel, farbe, ort) {
    const ms = ziel - new Date();
    if (ms <= 0) return `<div class="cdx" style="--c:${farbe}"><div class="disp jetzt-l">Läuft</div></div>`;
    const t = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    const kachel = (w, l, k) => `<div class="fk"><div class="fk-z disp" data-fk="${k}">${w}</div><span>${l}</span></div>`;
    return `<div class="cdx ${t === 0 ? 'spieltag' : ''}" style="--c:${farbe}">${kachel(t, t === 1 ? 'Tag' : 'Tage', 't')}<b>:</b>${kachel(zwei(h), 'Std', 'h')}<b>:</b>${kachel(zwei(m), 'Min', 'm')}</div>${ort ? `<div class="mini" style="text-align:center;margin-top:4px">${ort}</div>` : ''}`;
  }
  function naechstesKarte(farbe, kurz, name, spiel, logo) {
    if (!spiel) return `<section class="glas wg-k sp-n" style="--c:${farbe}"><h3>${AS.i('timer')}Nächstes Spiel</h3><p class="mini">Kein Spiel geplant.</p></section>`;
    const d = new Date(spiel.zeit);
    return `<section class="glas wg-k sp-n" style="--c:${farbe}"><h3>${AS.i('timer')}Nächstes Spiel<span class="mini">${Z.TAGE[d.getDay()].slice(0, 2)} ${d.getDate()}.${d.getMonth() + 1}. · ${zwei(d.getHours())}:${zwei(d.getMinutes())} Uhr</span></h3>
      <div class="ngm2"><div class="ngt2">${spiel.heim ? wappen(logo, kurz, farbe) : wappen(spiel.gegnerLogo, (spiel.gegnerKurz || '?').slice(0, 4), '#8a93a6')}<b>${AS.esc(spiel.heim ? name : spiel.gegner)}</b></div>
      <div>${countdown(d, farbe, spiel.heim ? 'Heimspiel' : 'Auswärts')}</div>
      <div class="ngt2">${spiel.heim ? wappen(spiel.gegnerLogo, (spiel.gegnerKurz || '?').slice(0, 4), '#8a93a6') : wappen(logo, kurz, farbe)}<b>${AS.esc(spiel.heim ? spiel.gegner : name)}</b></div></div>${spiel.spieltag ? `<div class="mini" style="text-align:center;margin-top:6px">${AS.esc(spiel.spieltag)}${spiel.ort ? ' · ' + AS.esc(spiel.ort) : ''} · ${AS.i('calendar-blank')}im Kalender</div>` : ''}</section>`;
  }
  function formReihe(liste) {
    const fertig = liste.filter(s => s.tore != null && s.gegentore != null).slice(-5);
    return fertig.map((s, i) => { const r = s.tore > s.gegentore ? ['S', '#5FD39A'] : s.tore === s.gegentore ? ['U', '#9aa3b5'] : ['N', '#FF6B6B']; return `<span class="fr" style="--k:${r[1]};--v:${i}" title="${AS.esc(s.gegner)} ${s.tore}:${s.gegentore}">${r[0]}</span>`; }).join('');
  }
  function letzteKarte(liste, editierbar) {
    const fertig = liste.filter(s => s.tore != null && s.gegentore != null).slice(-4).reverse();
    return `<section class="glas wg-k"><h3>${AS.i('list-numbers')}Letzte Spiele</h3><div class="frm2">${formReihe(liste) || '<span class="mini">Noch keine Ergebnisse.</span>'}</div>
      ${fertig.map(s => { const d = new Date(s.zeit), k = s.tore > s.gegentore ? '#5FD39A' : s.tore === s.gegentore ? '#9aa3b5' : '#FF6B6B'; return `<${editierbar ? `button data-spiel="${s.id}"` : 'div'} class="rs2"><i style="background:${k}"></i><span class="mini">${d.getDate()}.${d.getMonth() + 1}.</span><span class="rs-g">${s.gegnerLogo ? `<img class="tlogo" src="${AS.esc(s.gegnerLogo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${AS.esc(s.gegner)} (${s.heim ? 'H' : 'A'})</span><b>${s.tore}:${s.gegentore}</b></${editierbar ? 'button' : 'div'}>`; }).join('')}</section>`;
  }

  /* ---------- Eigener Verein ---------- */
  function eigeneSpiele() {
    return SP().spiele.map(s => ({ ...s, gegentore: s.gegentoreTeam, zeit: s.datum + 'T' + (s.zeit || '15:00'), gegnerKurz: (s.gegner || '?').replace(/[^A-Za-zÄÖÜ]/g, '').slice(0, 3).toUpperCase() })).sort((a, b) => a.zeit.localeCompare(b.zeit));
  }
  function trainings() {
    const ab = saisonStart().iso;
    const tage = new Set(Object.entries(S.d.journal).filter(([t, e]) => t >= ab && (e.bewegung || []).includes('Training')).map(([t]) => t));
    // Vergangene Trainings-Termine (auch Serien) zählen mit
    const h = Z.heute();
    S.d.termine.filter(t => /training/i.test(t.titel)).forEach(t => { if (!t.wdh) { if (t.datum >= ab && t.datum < h) tage.add(t.datum); return; } for (let d = t.datum > ab ? t.datum : ab, n = 0; d < h && n < 400; d = Z.plusTage(d, 1), n++) if (d === t.datum || AS.wdhVorkommen(t, d)) tage.add(d); });
    return tage.size + (SP().trainingsExtra || 0);
  }
  function torwart() {
    const ab = saisonStart().iso, g = SP().spiele.filter(s => s.datum >= ab && s.gk && s.gespielt !== false && s.gk.gegentore != null);
    const sum = k => g.reduce((a, s) => a + (+s.gk[k] || 0), 0);
    return { spiele: g.length, zuNull: g.filter(s => s.gk.zuNull).length, gegentore: sum('gegentore'), paraden: sum('paraden'), elfer: sum('elfer'), trainings: trainings() };
  }
  const WTYP = [['next-match', 'Nächstes Spiel'], ['team-matches', 'Spiele der Mannschaft'], ['table', 'Tabelle']];
  function widgets(v) {
    const l = (v.widgets || []).filter(w => w.id);
    if (!l.length && v.widget) l.push({ id: v.widget, typ: v.widgetTyp || 'table' });
    return l;
  }
  function vereinTabelle(v) {
    const t = v.tabelle || [];
    if (t.length) {
      const ich = t.findIndex(x => x.ich), von = Math.max(0, Math.min(t.length - 7, ich - 3)), aus = t.slice(von, von + 7);
      return `<section class="glas wg-k"><h3>${AS.i('trophy')}Tabelle<span class="mini">${AS.esc(v.liga || 'Kreisliga')}</span></h3>
        <div class="tr3 kopf3"><span class="tp">#</span><span class="tn">Verein</span><span class="tg">Sp</span><span class="tg">TD</span><b>Pkt</b></div>${aus.map((x, i) => `<div class="tr3 ${x.ich ? 'ich' : ''}" style="--c:${v.farbe};--v:${i}"><span class="tp">${x.platz}.</span><span class="tn">${AS.esc(x.name)}</span><span class="tg">${x.sp ?? ''}</span><span class="tg">${x.td > 0 ? '+' : ''}${x.td ?? ''}</span><b>${x.pkt ?? ''}</b></div>`).join('')}
        <span class="quelle">Stand ${v.tabelleAm ? Z.kurz(v.tabelleAm) : '–'} · aus deinem Screenshot</span><button class="addc2" data-s="screenshot">${AS.i('image')}Neuer Screenshot</button></section>`;
    }
    if (v.platz) return `<section class="glas wg-k"><h3>${AS.i('trophy')}Tabelle</h3><div class="tab-kurz"><div><span class="disp">${AS.esc(v.platz)}.</span><span class="mini">Platz</span></div><div><span class="disp">${AS.esc(v.punkte || '–')}</span><span class="mini">Punkte</span></div><div><span class="disp">${AS.esc(v.spieleTab || '–')}</span><span class="mini">Spiele</span></div></div><button class="addc2" data-s="screenshot">${AS.i('image')}Aus Screenshot aktualisieren</button></section>`;
    return `<section class="glas wg-k"><h3>${AS.i('trophy')}Tabelle</h3><p class="mini">Mach in FuPa oder fussball.de einen Screenshot der Tabelle, Nox liest ihn aus.</p><button class="addc2" data-s="screenshot">${AS.i('image')}Screenshot einlesen</button></section>`;
  }
  function vereinSpalte() {
    const v = SP().verein, liste = eigeneSpiele(), jetzt = new Date();
    const naechstes = liste.find(s => new Date(s.zeit) > jetzt && s.tore == null);
    const tw = torwart();
    const proSpiel = tw.spiele ? (tw.gegentore / tw.spiele).toFixed(1).replace('.', ',') : '–';
    const werte = [['Spiele', tw.spiele, 'soccer-ball'], ['Zu null', tw.zuNull, 'shield-check'], ['Gegentore', tw.gegentore, 'x-circle'], ['Pro Spiel', proSpiel, 'chart-bar'], ['Paraden', tw.paraden, 'hand-palm'], ['Elfer gehalten', tw.elfer, 'hand-grabbing'], ['Trainings', tw.trainings, 'barbell']];
    const wl = widgets(v);
    const widgetHtml = wl.length ? `<section class="glas wg-k fde"><h3>${AS.i('globe')}Von fussball.de<span class="mini">offizielle Widgets · nur Anzeige</span></h3>${wl.map(w => `<div class="fussballde_widget" data-id="${AS.esc(w.id)}" data-type="${AS.esc(w.typ || 'table')}"></div>`).join('')}</section>` : '';
    const bald = liste.filter(s => new Date(s.zeit) > jetzt && s.tore == null).slice(1, 4);
    return `<div class="sp-kopf">${wappen(v.logo, v.kurz, v.farbe, true)}<div><div class="disp sp-name">${AS.esc(v.name)}</div><span class="mini">Mein Verein${v.liga ? ' · ' + AS.esc(v.liga) : ''}</span></div><button class="rund" data-s="screenshot" title="Spielplan oder Tabelle aus Screenshot">${AS.i('image')}</button><button class="rund" data-s="spiel-plan" title="Spiel planen">${AS.i('plus')}</button></div>
      ${naechstesKarte(v.farbe, v.kurz, v.name, naechstes, v.logo)}
      ${bald.length ? `<section class="glas wg-k"><h3>${AS.i('calendar-dots')}Danach<span class="mini">stehen im Kalender</span></h3>${bald.map(s => { const d = new Date(s.zeit); return `<button class="rs2" data-spiel="${s.id}"><i style="background:${v.farbe}"></i><span class="mini">${Z.TAGE[d.getDay()].slice(0, 2)} ${d.getDate()}.${d.getMonth() + 1}.</span><span class="rs-g">${AS.esc(s.gegner)} (${s.heim ? 'H' : 'A'})</span><b>${s.zeit.slice(11, 16)}</b></button>`; }).join('')}</section>` : ''}
      <div class="sp-zwei">${letzteKarte(liste, true)}${vereinTabelle(v)}</div>${widgetHtml}
      <section class="glas wg-k tw"><h3>${AS.i('hand-palm')}Deine Saison · Torwart<span class="mini">seit 1.7.</span><button class="btn klein" data-s="eintragen">${AS.i('microphone')}Spiel eintragen</button></h3>
        <div class="tw-g">${werte.map(([l, w, ic], i) => `<div class="tw-v" style="--v:${i}"><span class="pi">${AS.i(ic)}</span><span class="disp" ${typeof w === 'number' ? `data-hoch="${w}"` : ''}>${w}</span><span class="mini">${l}</span></div>`).join('')}</div>
        <p class="mini" style="margin:10px 0 0">Trainings zählen automatisch aus dem Journal (Bewegung „Training“) und deinen Trainings-Terminen.</p></section>`;
  }

  /* ---------- Lieblingsverein ---------- */
  function fanSpalte() {
    const f = SP().fan, c = SP().fanCache || {}, liste = (c.spiele || []).slice().sort((a, b) => a.zeit.localeCompare(b.zeit)), jetzt = new Date();
    const naechstes = liste.find(s => new Date(s.zeit) > jetzt && !s.fertig);
    const tab = c.tabelle || [], ich = tab.findIndex(t => t.ich);
    const von = Math.max(0, Math.min(tab.length - 9, ich - 4)), ausschnitt = tab.slice(von, von + 9);
    const status = c.fehler ? `<span class="quelle warn">${AS.i('warning')}Daten gerade ${c.fehler}${c.spiele ? ', zeige letzten Stand' : ''}</span>` : c.zeit ? `<span class="quelle">Daten: OpenLigaDB · ${new Date(c.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr</span>` : `<span class="quelle">lädt …</span>`;
    return `<div class="sp-kopf">${wappen(c.logo, f.kurz, f.farbe, true)}<div><div class="disp sp-name">${AS.esc(f.name)}</div><span class="mini">Lieblingsverein · ${LIGEN[f.liga] || AS.esc(f.liga)} · Liga wird automatisch erkannt</span></div><button class="rund" data-s="neu-laden" title="Neu laden">${AS.i('arrows-clockwise')}</button></div>
      ${naechstesKarte(f.farbe, f.kurz, f.name, naechstes, c.logo)}
      <div class="sp-zwei">${letzteKarte(liste.map(s => ({ ...s })), false)}
      <section class="glas wg-k"><h3>${AS.i('trophy')}Tabelle<span class="mini">Ausschnitt</span></h3>
        ${tab.length ? `<div class="tr3 kopf3"><span class="tp">#</span><span class="tn">Verein</span><span class="tg">Sp</span><span class="tg">TD</span><b>Pkt</b></div>${ausschnitt.map((t, i) => `<div class="tr3 ${t.ich ? 'ich' : ''}" style="--c:${f.farbe};--v:${i}" ${t.ich ? 'id="fan-zeile"' : ''}><span class="tp">${t.platz}.</span><span class="tn">${t.logo ? `<img class="tlogo" src="${AS.esc(t.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${AS.esc(t.kurz || t.name)}</span><span class="tg">${t.sp}</span><span class="tg">${t.td > 0 ? '+' : ''}${t.td}</span><b>${t.pkt}</b></div>`).join('')}` : '<p class="mini">Noch keine Tabelle geladen.</p>'}
      </section></div>${status}`;
  }
  function fanAnimieren() {
    const c = SP().fanCache || {}, z = AS.$('#fan-zeile', st.main), neu = (c.tabelle || []).find(t => t.ich);
    if (z && c.altPlatz && neu && c.altPlatz !== neu.platz && tempo() === 1) {
      const diff = (neu.platz - c.altPlatz) * z.offsetHeight;
      z.animate([{ transform: `translateY(${-diff}px)`, boxShadow: '0 0 30px var(--c)' }, { transform: 'none' }], { duration: 900, easing: WEICH, delay: 400 });
      aendern(s => s.fanCache.altPlatz = null);
    }
  }

  /* ---------- Zeichnen ---------- */
  function render() {
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Sport</h1><div class="datum">${Z.lang()}</div>
      <div class="rechts"><button class="btn" data-s="eintragen">${AS.i('microphone')}Spiel eintragen</button><button class="btn" data-s="vereine">${AS.i('pencil-simple')}Vereine</button></div></header>
      <div class="spg2"><div class="sp-sp" id="verein-spalte">${vereinSpalte()}</div><div class="sp-sp" id="fan-spalte">${fanSpalte()}</div></div>`;
    zahlenHoch(); fanAnimieren(); widgetLaden(); uhrStarten();
  }
  function zahlenHoch() {
    if (tempo() < 1) return;
    AS.$$('[data-hoch]', st.main).forEach((el, i) => { const z = +el.dataset.hoch; if (!z) return; const t0 = performance.now() + i * 70; const tick = t => { const k = Math.max(0, Math.min(1, (t - t0) / 800)); el.textContent = Math.round(z * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  }
  function uhrStarten() {
    clearInterval(st.uhr);
    st.uhr = setInterval(() => {
      if (!document.body.contains(st.main) || !location.hash.includes('sport')) { clearInterval(st.uhr); return; }
      AS.$$('.cdx', st.main).forEach(cd => {
        const karte = cd.closest('.sp-n'), spalte = cd.closest('.sp-sp');
        const neu = document.createElement('div'); neu.innerHTML = spalte.id === 'fan-spalte' ? fanSpalte() : vereinSpalte();
        const neuCd = neu.querySelector('.cdx'); if (!neuCd) return;
        AS.$$('[data-fk]', neuCd).forEach(n => { const alt = AS.$(`[data-fk="${n.dataset.fk}"]`, cd); if (alt && alt.textContent !== n.textContent) { alt.textContent = n.textContent; if (tempo() === 1) alt.animate([{ transform: 'rotateX(90deg)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.4,.5,1)' }); } });
      });
    }, 15000);
  }
  /* fussball.de-Widget: Skript nur laden, wenn ein Schlüssel eingetragen ist */
  function widgetLaden() {
    if (!AS.$('.fussballde_widget', st.main)) return;
    const alt = document.getElementById('fde-skript'); if (alt) alt.remove();
    const s = document.createElement('script'); s.id = 'fde-skript'; s.src = 'https://www.fussball.de/widgets.js'; s.async = true; document.body.appendChild(s);
  }

  /* ---------- Spiel eintragen: Sprache oder Antippen ---------- */
  const ZAHLWORT = { null: 0, kein: 0, keine: 0, keinen: 0, ein: 1, eine: 1, einen: 1, eins: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
  const zahl = w => w == null ? null : /^\d+$/.test(w) ? +w : ZAHLWORT[w.toLowerCase()] ?? null;
  function verstehen(text) {
    const t = ' ' + text.toLowerCase().replace(/[,.!?]/g, ' ') + ' ', r = {};
    const W = '(\\d+|null|kein\\w*|ein\\w*|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)';
    let m;
    if ((m = t.match(new RegExp(W + '\\s*(?:zu|:)\\s*' + W)))) { r.tore = zahl(m[1]); r.gegentoreTeam = zahl(m[2]); if (/verloren/.test(t) && r.tore > r.gegentoreTeam) [r.tore, r.gegentoreTeam] = [r.gegentoreTeam, r.tore]; }
    if (/zu null|weiße weste|ohne gegentor|kein gegentor|keine gegentore/.test(t)) { r.zuNull = true; r.gegentore = 0; }
    if ((m = t.match(new RegExp(W + '\\s+(?:gegentor|gegentore|bude|buden|tor\\w* (?:kassiert|bekommen))')))) r.gegentore = zahl(m[1]);
    if ((m = t.match(new RegExp(W + '\\s+(?:parade|paraden|gute paraden|rettungstat\\w*|glanzparade\\w*)')))) r.paraden = zahl(m[1]);
    if ((m = t.match(new RegExp(W + '\\s+(?:elfer|elfmeter|strafstoß|strafstöße)\\s+(?:gehalten|pariert|abgewehrt)')))) r.elfer = zahl(m[1]);
    else if (/(elfer|elfmeter) (gehalten|pariert)/.test(t)) r.elfer = 1;
    if (r.gegentore == null && r.gegentoreTeam != null) r.gegentore = r.gegentoreTeam;
    if (r.gegentore === 0) r.zuNull = true;
    return r;
  }
  function eintragFenster(spielId) {
    const offen = eigeneSpiele().filter(s => s.datum <= Z.heute() && !s.gk).reverse();
    let s = spielId ? { ...SP().spiele.find(x => x.id === spielId) } : offen[0] ? { ...SP().spiele.find(x => x.id === offen[0].id) } : { id: null, datum: Z.heute(), zeit: '', gegner: '', heim: true };
    s.gk = { gegentore: null, paraden: 0, elfer: 0, zuNull: false, notiz: '', ...(s.gk || {}) };
    const sprache = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    const feld = (k, l, ic) => `<div class="en2" data-feld="${k}"><span class="pi">${AS.i(ic)}</span><span class="en-l">${l}</span><button class="rund" data-pm="${k}" data-n="-1">${minus()}</button><span class="en-w" data-wert="${k}">${s.gk[k] ?? 0}</span><button class="rund" data-pm="${k}" data-n="1">${plus()}</button></div>`;
    AS.fenster(`<h2 class="disp">Spiel eintragen</h2>
      <div class="zeile"><div class="feld"><label>Gegner</label><input id="e-gegner" value="${AS.esc(s.gegner || '')}" placeholder="z. B. [Gegner]" maxlength="40"></div><div class="feld" style="flex:.6"><label>Datum</label><input id="e-datum" type="date" value="${s.datum}"></div></div>
      <div class="chips" style="margin:-4px 0 12px"><button class="chip ${s.heim ? 'an' : ''}" data-heim="1" style="--k:#5FD39A">Heim</button><button class="chip ${s.heim ? '' : 'an'}" data-heim="0" style="--k:#5FD39A">Auswärts</button></div>
      <div class="vin2" id="vin"><button class="mic3 ${sprache ? '' : 'aus'}" id="e-mic" title="${sprache ? 'Sprechen' : 'Spracheingabe hier nicht verfügbar'}">${AS.i('microphone')}</button>
        <div style="flex:1;min-width:0"><div class="mini">${sprache ? 'Sag zum Beispiel' : 'Tipp einen Satz, ich verstehe ihn'}</div><input id="e-satz" class="satz" placeholder="„2 zu 1 gewonnen, sechs Paraden, einen Elfer gehalten“"></div><span class="wv2">${'<i></i>'.repeat(16)}</span></div>
      <div class="mini" style="margin:14px 0 8px">Erkannt · per Antippen anpassen</div>
      <div class="ent2"><div class="en2" data-feld="erg"><span class="pi">${AS.i('soccer-ball')}</span><span class="en-l">Ergebnis</span><input type="number" min="0" max="30" id="e-tore" value="${s.tore ?? ''}" placeholder="–"><b>:</b><input type="number" min="0" max="30" id="e-gt" value="${s.gegentoreTeam ?? ''}" placeholder="–"></div>
        ${feld('gegentore', 'Gegentore (du)', 'x-circle')}${feld('paraden', 'Paraden', 'hand-palm')}${feld('elfer', 'Elfer gehalten', 'hand-grabbing')}
        <div class="en2" data-feld="zuNull"><span class="pi">${AS.i('shield-check')}</span><span class="en-l">Zu null</span><button class="schalter ${s.gk.zuNull ? 'an' : ''}" id="e-null"></button></div>
        <div class="en2"><span class="pi">${AS.i('note-pencil')}</span><input id="e-notiz" class="en-notiz" value="${AS.esc(s.gk.notiz || '')}" placeholder="Notiz zum Spiel …" maxlength="140"></div></div>
      <div class="fuss">${s.id ? `<button class="btn rot" id="e-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="e-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(720px,100%)';
        const zeigen = (k, w, quelle) => {
          if (k === 'erg') { const box = AS.$('[data-feld="erg"]', el); box.classList.remove('treffer'); void box.offsetWidth; box.classList.add('treffer'); flieg(quelle, box); return; }
          if (k === 'zuNull') { AS.$('#e-null', el).classList.toggle('an', !!w); }
          else { const z = AS.$(`[data-wert="${k}"]`, el); if (z) z.textContent = w; }
          const box = AS.$(`[data-feld="${k}"]`, el); if (box) { box.classList.remove('treffer'); void box.offsetWidth; box.classList.add('treffer'); flieg(quelle, box); }
        };
        const flieg = (von, nach) => {
          if (!von || tempo() < 1) return;
          const a = von.getBoundingClientRect(), b = nach.getBoundingClientRect(), p = document.createElement('i'); p.className = 'funke';
          p.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px`; document.body.appendChild(p);
          p.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: `translate(${b.left + 40 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(1)`, opacity: .9 }], { duration: 520, easing: WEICH }).onfinish = () => p.remove();
        };
        const auswerten = text => {
          const r = verstehen(text), q = AS.$('#e-satz', el); let gefunden = 0;
          if (r.tore != null) { AS.$('#e-tore', el).value = r.tore; AS.$('#e-gt', el).value = r.gegentoreTeam; s.tore = r.tore; s.gegentoreTeam = r.gegentoreTeam; zeigen('erg', 0, q); gefunden++; }
          ['gegentore', 'paraden', 'elfer'].forEach((k, i) => { if (r[k] != null) { s.gk[k] = r[k]; setTimeout(() => zeigen(k, r[k], q), 120 * (i + 1)); gefunden++; } });
          if (r.zuNull != null) { s.gk.zuNull = r.zuNull; setTimeout(() => zeigen('zuNull', r.zuNull, q), 500); gefunden++; }
          AS.ton(gefunden ? 'erledigt' : 'fehler');
          if (!gefunden) AS.hinweis('Das habe ich nicht verstanden. Versuch zum Beispiel: „zu null, fünf Paraden“.');
        };
        AS.$('#e-satz', el).onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) auswerten(e.target.value); };
        const mic = AS.$('#e-mic', el);
        mic.onclick = () => {
          if (!sprache) { AS.$('#e-satz', el).focus(); return; }
          const R = window.SpeechRecognition || window.webkitSpeechRecognition, rec = new R();
          rec.lang = 'de-DE'; rec.interimResults = true;
          AS.$('#vin', el).classList.add('hoert'); AS.ton('auf');
          rec.onresult = e => { const txt = [...e.results].map(x => x[0].transcript).join(' '); AS.$('#e-satz', el).value = txt; if (e.results[e.results.length - 1].isFinal) auswerten(txt); };
          rec.onerror = () => { AS.hinweis('Mikrofon nicht verfügbar. Du kannst den Satz auch eintippen.'); };
          rec.onend = () => AS.$('#vin', el).classList.remove('hoert');
          rec.start();
        };
        el.onclick = e => {
          const pm = e.target.closest('[data-pm]');
          if (pm) { const k = pm.dataset.pm; s.gk[k] = Math.max(0, (+s.gk[k] || 0) + +pm.dataset.n); AS.$(`[data-wert="${k}"]`, el).textContent = s.gk[k]; if (k === 'gegentore') { s.gk.zuNull = s.gk[k] === 0; AS.$('#e-null', el).classList.toggle('an', s.gk.zuNull); } AS.ton('klick'); return; }
          const h = e.target.closest('[data-heim]'); if (h) { s.heim = h.dataset.heim === '1'; AS.$$('[data-heim]', el).forEach(x => x.classList.toggle('an', x === h)); AS.ton('klick'); return; }
          if (e.target.closest('#e-null')) { s.gk.zuNull = !s.gk.zuNull; if (s.gk.zuNull) { s.gk.gegentore = 0; AS.$('[data-wert="gegentore"]', el).textContent = 0; } AS.$('#e-null', el).classList.toggle('an', s.gk.zuNull); AS.ton('klick'); }
        };
        AS.$('#e-ok', el).onclick = () => {
          s.gegner = AS.$('#e-gegner', el).value.trim(); s.datum = AS.$('#e-datum', el).value || Z.heute();
          const t1 = AS.$('#e-tore', el).value, t2 = AS.$('#e-gt', el).value;
          s.tore = t1 === '' ? null : +t1; s.gegentoreTeam = t2 === '' ? null : +t2;
          if (s.gk.gegentore == null && s.gegentoreTeam != null) s.gk.gegentore = s.gegentoreTeam;
          if (s.gk.gegentore == null) s.gk.gegentore = 0;
          s.gk.notiz = AS.$('#e-notiz', el).value.trim(); s.gespielt = true;
          if (!s.gegner) { AS.ton('fehler'); AS.$('#e-gegner', el).focus(); return; }
          let nid = s.id; aendern(sp => { if (!s.id) { nid = S.id(); sp.spiele.push({ ...s, id: nid }); } else Object.assign(sp.spiele.find(x => x.id === s.id), s); });
          AS.ton('erledigt'); zu(); render();
          if (s.gk.zuNull) { const k = AS.$$('.tw-v', st.main)[1]; if (k && tempo() === 1) k.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 2px #5FD39A,0 0 30px rgba(95,211,154,.6)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1400 }); }
        };
        const w = AS.$('#e-weg', el); if (w) w.onclick = () => { aendern(sp => sp.spiele = sp.spiele.filter(x => x.id !== s.id)); zu(); render(); AS.ton('zu'); };
      });
  }
  const minus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const plus = () => '<svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function planFenster() {
    AS.fenster(`<h2 class="disp">Spiel planen</h2><div class="feld"><label>Gegner</label><input id="p-g" maxlength="40" placeholder="z. B. [Gegner]"></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="p-d" type="date" value="${Z.heute()}"></div><div class="feld"><label>Anstoß</label><input id="p-z" type="time" value="15:00"></div></div>
      <div class="chips"><button class="chip an" data-heim="1" style="--k:#5FD39A">Heim</button><button class="chip" data-heim="0" style="--k:#5FD39A">Auswärts</button></div>
      <p class="mini">Das Spiel erscheint auch im Kalender und im Countdown auf „Heute“.</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="p-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        let heim = true;
        el.onclick = e => { const h = e.target.closest('[data-heim]'); if (h) { heim = h.dataset.heim === '1'; AS.$$('[data-heim]', el).forEach(x => x.classList.toggle('an', x === h)); } };
        AS.$('#p-ok', el).onclick = () => { const g = AS.$('#p-g', el).value.trim(); if (!g) { AS.ton('fehler'); return; } aendern(sp => sp.spiele.push({ id: S.id(), gegner: g, datum: AS.$('#p-d', el).value, zeit: AS.$('#p-z', el).value, heim, tore: null, gegentoreTeam: null })); AS.ton('erledigt'); zu(); render(); };
      });
  }
  /* ---------- Spielplan und Tabelle aus einem Screenshot (FuPa, fussball.de …) ---------- */
  const normName = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  function istUnser(name) {
    const v = SP().verein, n = normName(name), such = normName(v.suche || '') || normName(v.name).split(' ').filter(w => w.length > 3 && !['wacker', 'eintracht', 'verein', 'sportverein'].includes(w)).pop() || normName(v.name);
    return !!n && (n.includes(such) || normName(v.name) === n);
  }
  function screenshotFenster() {
    const v = SP().verein, j = saisonStart().jahr;
    AS.fenster(`<h2 class="disp">Aus Screenshot einlesen</h2>
      <p class="mini" style="margin-top:-4px">Mach in FuPa oder auf fussball.de einen Screenshot vom <b>Spielplan</b> oder der <b>Tabelle</b>. Nox liest ihn aus, du prüfst und übernimmst. Gespielte Spiele bekommen ihr Ergebnis, kommende landen im Kalender.</p>
      <label class="drop2" id="ss-drop">${AS.i('image')}<span>Screenshot wählen</span><small class="mini">Bild vom Handy oder PC</small><input type="file" accept="image/*" id="ss-datei" hidden></label>
      <div id="ss-erg"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="ss-ok" hidden>${AS.i('check')}Übernehmen</button></div>`,
      (el, zu) => {
        el.style.width = 'min(640px,100%)';
        let fund = null;
        if (!AS.kiBild || !AS.kiBild.verfuegbar()) AS.$('#ss-erg', el).innerHTML = `<p class="hinweis-rot">${AS.i('warning')}Dafür braucht Nox Claude oder OpenAI. Trag einen Schlüssel im Studio unter „Gehirn von Nox“ ein.</p>`;
        AS.$('#ss-datei', el).onchange = async e => {
          const f = e.target.files[0]; if (!f) return;
          const box = AS.$('#ss-erg', el);
          box.innerHTML = `<div class="ss-laedt"><span class="nox-punkte"><i></i><i></i><i></i></span>Nox liest den Screenshot …</div>`;
          try {
            const bild = await AS.kiBild.verkleinern(f);
            const r = await AS.kiBild.lesen({ bild, schema: SCHEMA, auftrag: `Das ist ein Screenshot von einer Fußball-Seite (FuPa oder fussball.de). Lies alle Spiele (Datum, Anstoß, Heim, Gast, Tore, falls schon gespielt) und, falls zu sehen, die Tabelle (Platz, Mannschaft, Spiele, Tordifferenz, Punkte) aus. Unsere Mannschaft: „${v.name}“${v.suche ? ' (Suchwort „' + v.suche + '“)' : ''}. Steht kein Jahr dabei: Juli bis Dezember = ${j}, Januar bis Juni = ${j + 1}. Schreibe Namen so, wie sie im Bild stehen. Erfinde nichts; was nicht zu lesen ist, lässt du weg.` });
            fund = r.daten;
            const spiele = (fund.spiele || []).filter(x => istUnser(x.heim) || istUnser(x.gast));
            const fremde = (fund.spiele || []).length - spiele.length;
            const tab = fund.tabelle || [];
            fund._spiele = spiele;
            box.innerHTML = (spiele.length ? `<div class="mini" style="margin:6px 0">Spiele von ${AS.esc(v.name)} · ${spiele.length}</div>${spiele.map(x => { const h = istUnser(x.heim), alt = SP().spiele.find(y => y.datum === x.datum); return `<div class="ss-z"><span class="mini">${x.datum ? Z.kurz(x.datum) : '?'}${x.zeit ? ' ' + x.zeit : ''}</span><span>${AS.esc(h ? x.gast : x.heim)} (${h ? 'H' : 'A'})</span><b>${x.tore_heim != null && x.tore_gast != null ? (h ? x.tore_heim + ':' + x.tore_gast : x.tore_gast + ':' + x.tore_heim) : '–'}</b><span class="ss-neu ${alt ? 'alt' : ''}">${alt ? 'aktualisieren' : 'neu'}</span></div>`; }).join('')}` : '')
              + (fremde ? `<p class="mini">${fremde} weitere Spiele anderer Mannschaften habe ich ausgelassen.</p>` : '')
              + (tab.length ? `<div class="mini" style="margin:10px 0 6px">Tabelle · ${tab.length} Mannschaften${fund.liga ? ' · ' + AS.esc(fund.liga) : ''}</div>${tab.slice(0, 16).map(x => `<div class="ss-z ${istUnser(x.name) ? 'ich' : ''}"><span class="mini">${x.platz}.</span><span>${AS.esc(x.name)}</span><b>${x.punkte ?? ''}</b><span class="mini">${x.spiele ?? ''} Sp.</span></div>`).join('')}` : '')
              + (!spiele.length && !tab.length ? `<p class="hinweis-rot">${AS.i('warning')}Auf dem Bild habe ich weder Spiele von ${AS.esc(v.name)} noch eine Tabelle gefunden. Stimmt das Suchwort unter „Vereine“?</p>` : '')
              + `<p class="mini" style="margin-top:8px">Gelesen von ${r.gehirn === 'claude' ? 'Claude' : 'OpenAI'} · ca. ${(r.usd * 100 * (AS.guthaben ? AS.guthaben.kurs() : 0.92)).toFixed(2).replace('.', ',')} Cent</p>`;
            AS.$('#ss-ok', el).hidden = !(spiele.length || tab.length);
          } catch (x) { box.innerHTML = `<p class="hinweis-rot">${AS.i('warning')}${AS.esc(x.message || 'Das Auslesen hat nicht geklappt.')}</p>`; if (AS.fehlerMelden) AS.fehlerMelden(x, 'Screenshot lesen'); }
        };
        AS.$('#ss-ok', el).onclick = () => {
          if (!fund) return;
          let neu = 0, akt = 0;
          aendern(sp => {
            (fund._spiele || []).forEach(x => {
              if (!/^\d{4}-\d{2}-\d{2}$/.test(x.datum || '')) return;
              const h = istUnser(x.heim), tore = x.tore_heim != null && x.tore_gast != null ? (h ? x.tore_heim : x.tore_gast) : null, geg = x.tore_heim != null && x.tore_gast != null ? (h ? x.tore_gast : x.tore_heim) : null;
              const daten = { datum: x.datum, zeit: /^\d{1,2}:\d{2}$/.test(x.zeit || '') ? x.zeit.padStart(5, '0') : '', gegner: String(h ? x.gast : x.heim).slice(0, 50), heim: h, quelle: 'screenshot' };
              const alt = sp.spiele.find(y => y.datum === x.datum);
              if (alt) { Object.assign(alt, daten); if (tore != null) { alt.tore = tore; alt.gegentoreTeam = geg; } akt++; }
              else { sp.spiele.push({ id: S.id(), ...daten, tore, gegentoreTeam: geg }); neu++; }
            });
            if ((fund.tabelle || []).length) { sp.verein.tabelle = fund.tabelle.map(t => ({ platz: t.platz, name: t.name, sp: t.spiele, td: t.tordifferenz, pkt: t.punkte, ich: istUnser(t.name) })); sp.verein.tabelleAm = Z.heute(); const ich = sp.verein.tabelle.find(t => t.ich); if (ich) { sp.verein.platz = String(ich.platz); sp.verein.punkte = String(ich.pkt ?? ''); sp.verein.spieleTab = String(ich.sp ?? ''); } }
            if (fund.liga && !sp.verein.liga) sp.verein.liga = String(fund.liga).slice(0, 40);
          }, 'termine');
          AS.ton('erledigt'); zu(); render();
          AS.hinweis([neu ? neu + ' Spiel' + (neu === 1 ? '' : 'e') + ' neu' : '', akt ? akt + ' aktualisiert' : '', (fund.tabelle || []).length ? 'Tabelle übernommen' : ''].filter(Boolean).join(' · ') || 'Übernommen');
        };
      });
  }
  const SCHEMA = { type: 'object', properties: {
    liga: { type: 'string', description: 'Name der Liga, falls zu sehen' },
    spiele: { type: 'array', items: { type: 'object', properties: { datum: { type: 'string', description: 'JJJJ-MM-TT' }, zeit: { type: 'string', description: 'HH:MM' }, heim: { type: 'string' }, gast: { type: 'string' }, tore_heim: { type: ['integer', 'null'] }, tore_gast: { type: ['integer', 'null'] } }, required: ['heim', 'gast'] } },
    tabelle: { type: 'array', items: { type: 'object', properties: { platz: { type: 'integer' }, name: { type: 'string' }, spiele: { type: 'integer' }, tordifferenz: { type: 'integer' }, punkte: { type: 'integer' } }, required: ['platz', 'name'] } }
  } };

  function vereineFenster() {
    const v = { ...SP().verein }, f = { ...SP().fan };
    const fx = (id, l, w, ph = '') => `<div class="feld"><label>${l}</label><input id="${id}" value="${AS.esc(w || '')}" placeholder="${ph}" maxlength="60"></div>`;
    AS.fenster(`<h2 class="disp">Vereine</h2>
      <div class="mini" style="font-weight:700;margin-bottom:8px">Mein Verein</div>
      <div class="zeile">${fx('v-name', 'Name', v.name)}${fx('v-kurz', 'Kürzel', v.kurz)}</div>
      <div class="zeile">${fx('v-suche', 'Suchwort im Teamnamen', v.suche, 'z. B. Memleben')}${fx('v-liga', 'Liga', v.liga, 'z. B. Kreisliga')}</div>
      <div class="mini" style="margin:2px 0 6px">fussball.de-Widgets (optional, nur Anzeige): Widget-ID je Art aus deinem fussball.de-Konto</div>
      ${WTYP.map(([k, n]) => { const w = widgets(v).find(x => x.typ === k); return fx('v-w-' + k, n, w ? w.id : '', 'Widget-ID'); }).join('')}
      <div class="mini" style="font-weight:700;margin-bottom:8px">Lieblingsverein (automatisch)</div>
      <div class="zeile">${fx('f-name', 'Name', f.name)}${fx('f-kurz', 'Kürzel', f.kurz)}</div>
      <div class="zeile">${fx('f-suche', 'Suchwort im Teamnamen', f.suche)}<div class="feld"><label>Liga</label><select id="f-liga">${[['bl1', 'Bundesliga'], ['bl2', '2. Bundesliga'], ['bl3', '3. Liga']].map(([k, n]) => `<option value="${k}" ${f.liga === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="v-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        AS.$('#v-ok', el).onclick = () => {
          const g = id => AS.$('#' + id, el).value.trim();
          Object.assign(v, { name: g('v-name') || v.name, kurz: (g('v-kurz') || v.kurz).slice(0, 4), suche: g('v-suche'), liga: g('v-liga'), widgets: WTYP.map(([k]) => ({ typ: k, id: g('v-w-' + k) })).filter(w => w.id), widget: '' });
          const ligaNeu = AS.$('#f-liga', el).value !== f.liga || g('f-suche') !== f.suche;
          Object.assign(f, { name: g('f-name') || f.name, kurz: (g('f-kurz') || f.kurz).slice(0, 4), suche: g('f-suche') || f.suche, liga: AS.$('#f-liga', el).value });
          aendern(sp => { sp.verein = v; sp.fan = f; if (ligaNeu) sp.fanCache = null; });
          AS.ton('erledigt'); zu(); render(); if (ligaNeu) fanLaden(true);
        };
      });
  }

  function klick(e) {
    const a = e.target.closest('[data-s]')?.dataset.s;
    if (a === 'eintragen') return eintragFenster();
    if (a === 'vereine' || a === 'verein') return vereineFenster();
    if (a === 'spiel-plan') return planFenster();
    if (a === 'screenshot') return screenshotFenster();
    if (a === 'neu-laden') { AS.ton('klick'); const b = e.target.closest('[data-s]'); b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 700 }); fanLaden(true); return; }
    const sp = e.target.closest('[data-spiel]'); if (sp) return eintragFenster(sp.dataset.spiel);
  }

  /* Für Kalender und Heute: Spiele des eigenen Vereins und des Lieblingsvereins */
  AS.sportTermine = function (iso) {
    const sp = S.d.sport; if (!sp) return [];
    const l = sp.spiele.filter(s => s.datum === iso).map(s => ({ id: 'v-s-' + s.id, titel: (s.heim ? sp.verein.kurz + ' gegen ' : 'Auswärts bei ') + s.gegner, datum: iso, start: s.zeit || '', ende: s.zeit ? (+s.zeit.slice(0, 2) + 2 + '').padStart(2, '0') + s.zeit.slice(2) : '', kat: 'sport', icon: 'soccer-ball', typ: 'spiel', virtuell: true }));
    ((sp.fanCache || {}).spiele || []).forEach(s => { if (s.zeit && s.zeit.slice(0, 10) === iso) { const d = new Date(s.zeit); l.push({ id: 'v-f-' + s.zeit, titel: sp.fan.kurz + (s.heim ? ' gegen ' : ' bei ') + s.gegner, datum: iso, start: zwei(d.getHours()) + ':' + zwei(d.getMinutes()), ende: zwei(Math.min(23, d.getHours() + 2)) + ':' + zwei(d.getMinutes()), kat: 'fcm', icon: 'soccer-ball', typ: 'spiel', virtuell: true }); } });
    return l;
  };

  AS.seiten.sport = {
    render(m) { st.main = m; render(); m.onclick = klick; m.oninput = null; m.onchange = null; m.onkeydown = null; fanLaden(false); },
    neu: ['sport', 'alles']
  };
  // Beim Start im Hintergrund laden, damit Kalender und Heute die FCM-Spiele kennen
  setTimeout(() => fanLaden(false), 1500);
})();
