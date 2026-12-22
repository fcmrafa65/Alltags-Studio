/* Seite: Kalender
   Ansichten Jahr, Monat, Woche, Tag · Zoom-Übergänge · Schnelleingabe mit Vorschau ·
   Termine ziehen · Filter · eigene Kategorien und Symbole */
(function () {
  AS.virtuellZiel = id => /^v-g-/.test(id) ? '#/geburtstage' : /^v-pj-/.test(id) ? '#/projekte' : /^v-v-/.test(id) ? '#/vertraege' : /^v-r-/.test(id) ? '#/urlaub' : /^v-gw-/.test(id) ? '#/heute' : '#/ausbildung';
  const S = AS.store, Z = AS.zeit;
  const SYMBOLE = ['briefcase', 'graduation-cap', 'soccer-ball', 'house', 'cake', 'flag', 'scissors', 'tooth', 'first-aid', 'film-strip', 'music-note', 'game-controller', 'users', 'pizza', 'shopping-cart', 'car', 'airplane', 'book-open', 'barbell', 'heart', 'star', 'gift', 'confetti', 'paint-brush'];
  const FARBEN = ['#3B8CFF', '#4FD1E8', '#5FD39A', '#9BE07A', '#FFD36A', '#FF9B6A', '#FF6B6B', '#FF6FB0', '#9B8CFF', '#C9D2E3'];
  const H = 52; // Pixel pro Stunde in Tag und Woche

  const st = { ansicht: 'monat', datum: Z.heute(), aus: new Set(), main: null };

  /* ---------- Hilfen ---------- */
  const min = hm => { if (!hm) return null; const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const FEDER = 'cubic-bezier(.34,1.32,.64,1)', WEICH = 'cubic-bezier(.22,1,.36,1)';
  function termineAm(iso) {
    const extra = (AS.ausbildungTermine ? AS.ausbildungTermine(iso) : []).concat(AS.weitereTermine ? AS.weitereTermine(iso) : []).concat(AS.projektTermine ? AS.projektTermine(iso) : []).concat(AS.geburtstagTermine ? AS.geburtstagTermine(iso) : []).concat(AS.wiederholTermine ? AS.wiederholTermine(iso) : []);
    return S.d.termine.filter(t => t.datum === iso || (t.bis && t.datum < iso && iso <= t.bis)).concat(extra.filter(t => !String(t.id).startsWith('v-b-'))).filter(t => !st.aus.has(t.kat))
      .sort((a, b) => (a.start ? min(a.start) : -1) - (b.start ? min(b.start) : -1));
  }
  /* Tageslabel: manuell gesetzte Abschnitte schlagen die Ausbildungsblöcke */
  const LABEL = { schule: 'Berufsschule', amt: 'Amt', frei: 'Frei', urlaub: 'Urlaub' };
  function tagLabel(iso) {
    const wt = Z.datum(iso).getDay(), werktag = wt > 0 && wt < 6;
    const man = (S.d.tagLabels || []).filter(x => x.von <= iso && (!x.bis || iso <= x.bis)).sort((a, b) => a.von.localeCompare(b.von)).pop();
    if (man) { if (!werktag && (man.art === 'schule' || man.art === 'amt')) return null; return { art: man.art, text: man.text || LABEL[man.art] || man.art }; }
    // v0.40: Arbeitstag aus der Ausbildung (Amt mit Arbeitszeit, Berufsschule mit Unterrichtszeit, Urlaub, krank)
    if (!werktag || !AS.arbeitsTag) return null;
    const t = AS.arbeitsTag(iso); if (!t || t.art === 'frei') return null;
    return { art: t.art, text: t.text, zeit: AS.arbeitsZeitText ? AS.arbeitsZeitText(t) : '' };
  }
  AS.tagLabel = tagLabel;
  const labelHtml = iso => { const l = tagLabel(iso); if (!l) return ''; const kurz = l.art === 'schule' && l.text === 'Berufsschule' ? 'Schule' : l.text; return `<small class="tl tl-${l.art}" title="${AS.esc(l.text)}${l.zeit ? ' ' + l.zeit : ''}">${AS.esc(kurz)}${l.zeit ? `<i class="tl-uhr"> ${l.zeit}</i>` : ''}</small>`; }; // v0.45.3: nur einmal, manche Browser zeigten Lang- und Kurzform übereinander
  const mehrtaegig = t => t.bis && t.bis > t.datum;
  function aufgabenAm(iso) { return S.d.aufgaben.filter(a => !a.erledigt && a.faellig === iso); }
  function kw(iso) { const d = Z.datum(iso); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); }
  function montag(iso) { const d = Z.datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z.iso(d); }
  function icon(t) { return AS.i(t.icon || S.kat(t.kat).icon || 'calendar-blank'); }

  /* ---------- Kopf ---------- */
  function kopf() {
    const d = Z.datum(st.datum);
    let titel, sub;
    if (st.ansicht === 'jahr') { titel = d.getFullYear(); sub = 'Jahresübersicht'; }
    else if (st.ansicht === 'monat') { titel = Z.MONATE[d.getMonth()]; sub = d.getFullYear(); }
    else if (st.ansicht === 'woche') { const m = montag(st.datum); titel = 'KW ' + kw(st.datum); sub = Z.datum(m).getDate() + '. bis ' + Z.datum(Z.plusTage(m, 6)).getDate() + '. ' + Z.MONATE[Z.datum(Z.plusTage(m, 6)).getMonth()]; }
    else { titel = Z.TAGE[d.getDay()]; sub = d.getDate() + '. ' + Z.MONATE[d.getMonth()] + ' ' + d.getFullYear(); }
    const handy = AS.geraet() === 'handy', aus = st.aus.size, monat = st.ansicht === 'monat';
    const ans = ['jahr', 'monat', 'woche', 'tag'].map(a => `<button class="${a === st.ansicht ? 'an' : ''}" data-ansicht="${a}" aria-label="${a[0].toUpperCase() + a.slice(1)}">${handy ? a[0].toUpperCase() : a[0].toUpperCase() + a.slice(1)}</button>`).join('');
    const bild = monat ? monatsBild(d.getMonth()) : null;
    return `<header class="kopf k2 ${monat ? 'k2-monat' : ''} ${bild ? 'mit-bild' : ''}" style="${monat ? monatsFarbe(d.getMonth()) : ''}${bild ? `--bild:url('${bild}')` : ''}">
      ${monat ? `<div class="k2-deko" aria-hidden="true">${stickerAn() ? AS.saisonSticker(d.getMonth(), d.getFullYear()).map((n, i) => AS.sticker(n, 'k2-s k2-s' + i)).join('') : ''}</div>` : ''}
      <div class="k2-titel"><h1 class="disp" id="kopf-titel">${titel}</h1><div class="datum">${sub}</div></div>
      ${monat ? `<div class="k2-zahlen">${monatsZahlen(d)}</div>` : ''}
      <div class="rechts k2-steuer">
        <div class="k2-nav"><button class="rund" data-k="zurueck" aria-label="Zurück">${AS.i('caret-left')}</button>${zeigtHeute() ? '' : '<button class="btn k2-heute" data-k="heute">Heute</button>'}<button class="rund" data-k="vor" aria-label="Weiter">${AS.i('caret-right')}</button></div>
        <div class="umsch glas">${ans}</div>
        <button class="btn k2-knopf ${st.pop === 'filter' ? 'an' : ''}" data-k="pop-filter" aria-expanded="${st.pop === 'filter'}">${AS.i('sliders')}<span class="k2-lang">Filter</span>${aus ? `<span class="k2-zahl">${aus}</span>` : ''}</button>
        ${handy ? '' : `<button class="btn voll k2-knopf ${st.pop === 'neu' ? 'an' : ''}" data-k="pop-neu" aria-expanded="${st.pop === 'neu'}">${AS.i('plus')}Termin</button>`}
        ${monat ? `<label class="btn k2-knopf k2-bild" title="${bild ? 'Monatsbild ändern' : 'Eigenes Bild für diesen Monat'}">${AS.i('image')}<input type="file" accept="image/*" id="k-monatsbild" hidden></label>${bild ? `<button class="rund klein k2-weg" data-k="bild-weg" title="Monatsbild entfernen" aria-label="Monatsbild entfernen">${AS.i('x')}</button>` : ''}` : ''}
      </div></header>`;
  }

  // Schnelleingabe und Filter klappen unter der Kopfzeile auf (statt immer sichtbar zu sein)
  function leiste() {
    return `<div class="k-leiste k-pop ${st.pop || ''}">
      <div class="kp-neu"><label class="schnell glas">${AS.i('sparkle')}<input id="schnell" placeholder="Schnelleingabe: z. B. „Fr 18 Uhr Training“" autocomplete="off"><kbd>Enter</kbd></label><button class="btn" data-k="neu">${AS.i('list')}Ausführlich</button></div>
      <div class="kp-filter"><div class="k-filter">${S.d.kategorien.map(k => `<button class="fchip ${st.aus.has(k.id) ? 'aus' : ''} ${k.farbe2 ? 'zwei' : ''}" data-filter="${k.id}" style="${AS.katStil(k)}">${AS.katSym(k)}${AS.esc(k.name)}</button>`).join('')}</div>
        <button class="btn klein ${stickerAn() ? 'an' : ''}" data-k="sticker">${AS.i('sparkle')}Sticker ${stickerAn() ? 'an' : 'aus'}</button><button class="btn klein" data-k="farben">${AS.i('palette')}Farben</button></div></div>`;
  }
  /* ---------- Persönlicher Monatskopf ---------- */
  const SAISON = [['#1d3a63', '#0f1a2e'], ['#24345a', '#121a2c'], ['#1f4a43', '#10221f'], ['#2f4a2a', '#141f12'], ['#3a5126', '#18220f'], ['#5a4a1c', '#221c0a'],
    ['#5a3b1a', '#24170a'], ['#5a3420', '#22140c'], ['#4a3a1f', '#1e170c'], ['#5a2e14', '#24120a'], ['#3a2f2a', '#181311'], ['#1d3358', '#0e1626']];
  const stickerAn = () => S.d.einstellungen.kalenderSticker !== false;
  /* Eigene Kalenderfarben: besondere Tage, Monatsköpfe und allgemeine Darstellung */
  const KF = { feiertag: '#E8C46A', urlaub: '#2EC4B6', block: '#9B8CFF', geburtstag: '#FF6FB0', voll: '#3B8CFF', heute: '', wochenende: '', rahmen: '' };
  const kf = () => Object.assign({}, KF, S.d.einstellungen.kalFarben || {});
  function farbVars() {
    const f = kf(), v = { '--kf-feiertag': f.feiertag, '--kf-urlaub': f.urlaub, '--kf-block': f.block, '--kf-geb': f.geburtstag, '--kf-voll': f.voll };
    if (f.heute) v['--kf-heute'] = f.heute; if (f.wochenende) v['--kf-we'] = f.wochenende; if (f.rahmen) v['--kf-rahmen'] = f.rahmen;
    return v;
  }
  function farbenSetzen() {
    if (!st.main) return; const v = farbVars();
    ['--kf-feiertag', '--kf-urlaub', '--kf-block', '--kf-geb', '--kf-voll', '--kf-heute', '--kf-we', '--kf-rahmen'].forEach(k => v[k] ? st.main.style.setProperty(k, v[k]) : st.main.style.removeProperty(k));
    st.main.classList.toggle('kf-we-an', !!v['--kf-we']); st.main.classList.toggle('kf-rahmen-an', !!v['--kf-rahmen']);
  }
  function farbenFenster() {
    const zeile = (k, name, wert, standard) => `<div class="kfz"><span>${name}</span><label class="kf-wahl" style="--c:${wert || standard || '#888'}"><input type="color" data-kfw="${k}" value="${wert || standard || '#888888'}"></label>${k.startsWith('kat:') ? '<span class="kfz-platz"></span>' : `<button class="mini-link" data-kfr="${k}">${wert && wert !== standard ? 'Zurücksetzen' : ''}</button>`}</div>`;
    const html = () => { const f = kf(), eig = S.d.einstellungen.kalFarben || {}, mon = (S.d.einstellungen.kalFarben || {}).monate || {};
      return `<h2 class="disp">Kalenderfarben</h2>
      <h3 class="kf-h">Kategorien</h3>${S.d.kategorien.map(k => zeile('kat:' + k.id, AS.esc(k.name), k.farbe)).join('')}
      <h3 class="kf-h">Besondere Tage</h3>${zeile('feiertag', 'Feiertage', eig.feiertag, KF.feiertag)}${zeile('urlaub', 'Urlaub', eig.urlaub, KF.urlaub)}${zeile('block', 'Blockwochen', eig.block, KF.block)}${zeile('geburtstag', 'Geburtstage', eig.geburtstag, KF.geburtstag)}${zeile('voll', 'Volle Tage (Jahr)', eig.voll, KF.voll)}
      <h3 class="kf-h">Monatsköpfe</h3><div class="kf-monate">${Z.MONATE.map((n, m) => `<label class="kf-mon" style="--c:${mon[m] || SAISON[m][0]}"><input type="color" data-kfw="mon:${m}" value="${mon[m] || SAISON[m][0]}"><span>${n.slice(0, 3)}</span></label>`).join('')}</div>
      <h3 class="kf-h">Allgemein</h3>${zeile('heute', 'Heute-Markierung', eig.heute, getComputedStyle(document.documentElement).getPropertyValue('--akzent').trim() || '#3B8CFF')}${zeile('wochenende', 'Wochenende', eig.wochenende, '#FFFFFF')}${zeile('rahmen', 'Rahmen der Tage', eig.rahmen, '#FFFFFF')}
      <div class="fuss"><button class="btn" data-kfr="alles">Alle zurücksetzen</button><span class="platz"></span><button class="btn voll" data-zu>Fertig</button></div>`; };
    AS.fenster(`<div class="kf-f">${html()}</div>`, (el, zu) => {
      const box = AS.$('.kf-f', el);
      const neu = () => { box.innerHTML = html(); };
      box.oninput = e => { const k = e.target.dataset.kfw; if (!k) return; const v = e.target.value; e.target.parentNode.style.setProperty('--c', v);
        S.aendern(d => { if (k.startsWith('kat:')) { const x = d.kategorien.find(y => y.id === k.slice(4)); if (x) x.farbe = v; } else { d.einstellungen.kalFarben = d.einstellungen.kalFarben || {}; if (k.startsWith('mon:')) { d.einstellungen.kalFarben.monate = d.einstellungen.kalFarben.monate || {}; d.einstellungen.kalFarben.monate[k.slice(4)] = v; } else d.einstellungen.kalFarben[k] = v; } }, 'still');
        farbenSetzen(); clearTimeout(box._t); box._t = setTimeout(() => nurInhalt('still'), 120); };
      box.onchange = () => neu();
      // v0.37: Farbfelder öffnen den gemeinsamen Farbauswähler (Farbgruppen, eigene Farben, Farbrad)
      box.addEventListener('click', e => { const l = e.target.closest('.kf-wahl,.kf-mon'); if (!l) return; const inp = l.querySelector('input[type=color]'); if (!inp) return; e.preventDefault();
        AS.wahl.fenster({ farbe: inp.value.toUpperCase() }, { symbol: false, titel: 'Farbe', name: (l.closest('.kfz') ? l.closest('.kfz').firstElementChild.textContent : l.textContent).trim() }, st => { inp.value = st.farbe.toLowerCase(); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }); }, true);
      box.onclick = e => { const r = e.target.closest('[data-kfr]'); if (r) { const k = r.dataset.kfr; S.aendern(d => { if (k === 'alles') d.einstellungen.kalFarben = {}; else if (d.einstellungen.kalFarben) delete d.einstellungen.kalFarben[k]; }, 'still'); AS.ton('klick'); farbenSetzen(); nurInhalt('still'); neu(); }
        if (e.target.closest('[data-zu]')) zu(); };
    });
  }
  // Ist heute schon zu sehen? Dann braucht es keinen Heute-Knopf
  function zeigtHeute() {
    const h = Z.heute();
    if (st.ansicht === 'monat') return st.datum.slice(0, 7) === h.slice(0, 7);
    if (st.ansicht === 'jahr') return st.datum.slice(0, 4) === h.slice(0, 4);
    if (st.ansicht === 'woche') return montag(st.datum) === montag(h);
    return st.datum === h;
  }
  function monatsFarbe(m) { const eigen = ((S.d.einstellungen.kalFarben || {}).monate || {})[m]; return eigen ? `--s1:${eigen};--s2:color-mix(in srgb,${eigen} 45%,#000);` : `--s1:${SAISON[m][0]};--s2:${SAISON[m][1]};`; }
  function monatsBild(m) { const id = (S.d.einstellungen.monatsbilder || {})[m]; return id && AS.dateiBild ? AS.dateiBild(id) : null; }
  function monatsZahlen(d) {
    const j = d.getFullYear(), m = d.getMonth(), tage = new Date(j, m + 1, 0).getDate();
    let termine = 0, geb = 0;
    for (let t = 1; t <= tage; t++) { const iso = Z.iso(new Date(j, m, t)); termineAm(iso).forEach(x => { if (String(x.id).startsWith('v-g-')) geb++; else termine++; }); }
    const feier = AS.feiertageImMonat ? AS.feiertageImMonat(j, m).filter(([, f]) => f.frei).length : 0;
    // Nächstes Highlight ab heute: Feiertag oder Geburtstag in den nächsten 60 Tagen
    let naechstes = '';
    for (let i = 0, x = Z.heute(); i <= 60 && !naechstes; i++, x = Z.plusTage(x, 1)) {
      const f = AS.feiertag && AS.feiertag(x), g = (AS.geburtstagTermine ? AS.geburtstagTermine(x) : [])[0];
      if (g) naechstes = i === 0 ? `Heute: ${g.titel}` : `${i === 1 ? 'Morgen' : 'In ' + i + ' Tagen'}: ${g.titel}`;
      else if (f) naechstes = i === 0 ? `Heute ist ${f.name}` : `${i === 1 ? 'Morgen' : 'Noch ' + i + ' Tage bis'} ${i === 1 ? 'ist ' : ''}${f.name}`;
    }
    const chip = (ic, t) => `<span class="k2-chip">${AS.i(ic)}${t}</span>`;
    return chip('calendar-blank', `${termine} Termin${termine === 1 ? '' : 'e'}`) + (geb ? chip('cake', `${geb} Geburtstag${geb === 1 ? '' : 'e'}`) : '') + (feier ? chip('star', `${feier} Feiertag${feier === 1 ? '' : 'e'}`) : '') + (naechstes ? chip('sparkle', AS.esc(naechstes)) : '');
  }
  // v0.38: kleine Glocke an Tagen mit offenen Erinnerungen
  function glocke(iso) { const n = (S.d.erinnerungen || []).filter(e => !e.erledigt && e.faellig === iso).length; return n ? `<i class="mz-er" title="${n} Erinnerung${n > 1 ? 'en' : ''}">${AS.i('bell')}</i>` : ''; }
  function wetterHtml(iso) { const w = AS.wetterTag && AS.wetterTag(iso); return w ? `<small class="mz-w" title="${w.text}, bis ${w.max}°">${AS.i(w.icon)}${w.max}°</small>` : ''; }
  // Sticker für einen Tag: Feiertag zuerst, sonst der passende Sticker des ersten besonderen Termins
  function tagStickerName(iso, liste) {
    if (!stickerAn()) return null;
    const f = AS.feiertag && AS.feiertag(iso);
    if (f && f.sticker) return f.sticker;
    const x = AS.listenSticker ? AS.listenSticker(liste) : null; return x ? x.n : null;
  }
  function tagSticker(iso, liste) { const n = tagStickerName(iso, liste); return n ? AS.sticker(n, 'mz-stk') : ''; }


  /* ---------- Monat ---------- */
  function balken(t, i = 0) {
    const k = S.kat(t.kat);
    return `<div class="eb" data-tid="${t.id}" style="--k:${k.farbe};--v:${i}">${icon(t)}<span>${t.start ? `<b>${t.start}</b> ` : ''}${AS.esc(t.titel)}</span></div>`;
  }
  // Termine mit Uhrzeit, die sich zeitlich überschneiden (ohne ganztägige und Geburtstage)
  function ueberschneidungen(liste) {
    const z = liste.filter(t => t.start && !mehrtaegig(t) && !String(t.id).startsWith('v-g-')).map(t => ({ t, a: min(t.start), e: t.ende ? min(t.ende) : min(t.start) + 60 })).sort((x, y) => x.a - y.a), paare = [];
    for (let i = 0; i < z.length; i++) for (let j = i + 1; j < z.length && z[j].a < z[i].e; j++) paare.push([z[i].t, z[j].t]);
    return paare;
  }
  function gebBalken(t) {
    const g = S.d.geburtstage.find(x => 'v-g-' + x.id === t.id) || {}, n = (g.name || t.titel || '?').trim();
    return `<div class="eb geb" data-tid="${t.id}"><i class="geb-i">${AS.esc(n[0] || '?')}</i><span>${AS.esc(t.titel)}</span></div>`;
  }
  function mdBalken(t, iso, sp, r) {
    const k = S.kat(t.kat), anf = t.datum === iso, end = t.bis === iso, zeigTitel = anf || sp === 0;
    const rest = Math.min(6 - sp, Math.round((Z.datum(t.bis) - Z.datum(iso)) / 864e5)); // Tage bis Wochen- oder Terminende
    return `<div class="eb md ${anf ? 'anf' : ''} ${end ? 'end' : ''} ${sp === 0 ? 'wo-anf' : ''} ${sp === 6 ? 'wo-end' : ''}" data-tid="${t.id}" style="--k:${k.farbe};--v:${r + sp * .12};--n:${rest + 1}">${zeigTitel ? `${icon(t)}<span>${anf && t.start ? `<b>${t.start}</b> ` : ''}${AS.esc(t.titel)}</span>` : ''}</div>`;
  }
  function monatsRaster() {
    const d = Z.datum(st.datum), erster = new Date(d.getFullYear(), d.getMonth(), 1);
    const start = new Date(erster); start.setDate(1 - (erster.getDay() + 6) % 7);
    const heute = Z.heute();
    let h = `<div class="mg">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => `<div class="mh">${x}</div>`).join('')}`;
    let bahnen = {}, stickerWoche = 0;
    for (let i = 0; i < 42; i++) {
      const tag = new Date(start); tag.setDate(start.getDate() + i);
      const iso = Z.iso(tag), liste = termineAm(iso), r = Math.floor(i / 7), sp = i % 7;
      if (sp === 0) { // Bahnen für mehrtägige Termine dieser Woche verteilen
        bahnen = {}; const ende = Z.plusTage(iso, 6), belegt = [];
        S.d.termine.filter(t => mehrtaegig(t) && t.datum <= ende && t.bis >= iso && !st.aus.has(t.kat)).sort((a, b) => a.datum.localeCompare(b.datum) || b.bis.localeCompare(a.bis))
          .forEach(t => { const von = t.datum < iso ? iso : t.datum, bis = t.bis > ende ? ende : t.bis; let b = belegt.findIndex(x => x < von); if (b < 0) { b = belegt.length; belegt.push(''); } belegt[b] = bis; bahnen[t.id] = b; });
      }
      if (sp === 0) stickerWoche = 0;
      let stk = ''; if (stickerWoche < 2) { const n = tagStickerName(iso, liste); if (n) { stk = AS.sticker(n, 'mz-stk'); stickerWoche++; } }
      const md = liste.filter(t => t.id in bahnen), rest = liste.filter(t => !(t.id in bahnen)), anz = md.length ? Math.max(...md.map(t => bahnen[t.id])) + 1 : 0;
      const plaetze = Math.min(anz, 3), frei = Math.max(0, 3 - plaetze);
      let zeilen = '';
      for (let b = 0; b < plaetze; b++) { const t = md.find(x => bahnen[x.id] === b); zeilen += t ? mdBalken(t, iso, sp, r) : '<div class="eb-platz"></div>'; }
      const versteckt = md.filter(t => bahnen[t.id] >= 3).length + Math.max(0, rest.length - frei);
      h += `<div class="mz ${tag.getMonth() !== d.getMonth() ? 'aussen' : ''} ${iso === heute ? 'heute' : ''} ${iso === st.datum ? 'sel' : ''} ${tag.getDay() % 6 === 0 ? 'we' : ''}" data-tag="${iso}" style="--r:${r}">
        <div class="mn"><span>${tag.getDate()}</span>${labelHtml(iso)}${(f => f ? `<em class="mz-ft ${f.frei ? 'frei' : ''}">${AS.esc(f.name)}</em>` : '')(AS.feiertag && AS.feiertag(iso))}${ueberschneidungen(liste).length ? `<i class="mz-warn" title="Termine überschneiden sich"></i>` : ''}${glocke(iso)}${wetterHtml(iso)}</div>${stk}${zeilen}${rest.slice(0, frei).map((t, j) => String(t.id).startsWith('v-g-') ? gebBalken(t) : balken(t, r + j * .3)).join('')}${versteckt > 0 ? `<div class="mehr">+${versteckt}<span class="mehr-w"> weitere</span></div>` : ''}</div>`;
    }
    return h + '</div>';
  }
  function tagesFenster() {
    const d = Z.datum(st.datum), liste = termineAm(st.datum), auf = aufgabenAm(st.datum);
    return `<aside class="tf glas" id="tf"><div class="mini">Ausgewählt</div>
      <div class="disp tf-t">${Z.TAGE[d.getDay()]} ${d.getDate()}.</div>${labelHtml(st.datum) ? `<div class="tf-label">${labelHtml(st.datum)}<button class="mini-link" data-k="label">ändern</button></div>` : `<div class="tf-label"><button class="mini-link" data-k="label">${AS.i('tag')}Tag beschriften</button></div>`}
      <div class="mini" style="margin-bottom:14px">${Z.MONATE[d.getMonth()]} ${d.getFullYear()} · ${liste.length} Termin${liste.length === 1 ? '' : 'e'} · KW ${kw(st.datum)}${(w => w ? ` · ${AS.i(w.icon)} ${w.max}° ${w.text}` : '')(AS.wetterTag && AS.wetterTag(st.datum))}</div>
      ${ueberschneidungen(liste).map(([a, b]) => `<div class="tf-warn">${AS.i('warning')}<span><b>${AS.esc(a.titel)}</b> und <b>${AS.esc(b.titel)}</b> überschneiden sich.</span></div>`).join('')}
      <div class="tf-liste">${(() => { const ls = stickerAn() && AS.listenSticker ? AS.listenSticker(liste) : null; return liste.map((t, i) => { const k = S.kat(t.kat); return `<button class="pe" data-tid="${t.id}" style="--k:${k.farbe};--v:${i}"><span class="pi">${icon(t)}</span><div><b>${AS.esc(t.titel)}${ls && ls.id === t.id ? AS.sticker(ls.n, 'pe-stk') : ''}</b><span class="mini">${mehrtaegig(t) ? Z.kurz(t.datum) + ' bis ' + Z.kurz(t.bis) : t.start ? t.start + (t.ende ? ' bis ' + t.ende : '') : 'ganztägig'} · ${AS.esc(k.name)}</span></div></button>`; }).join(''); })()}
      <button class="pe neu" data-k="neu" style="--v:${liste.length}">${AS.i('plus')}<div><b>Termin hinzufügen</b><span class="mini">oder oben eintippen</span></div></button></div>
      ${auf.length ? `<div class="mini" style="margin:16px 0 6px">Fällige Aufgaben</div>${auf.map(a => `<div class="tf-auf"><span class="cbk"></span>${AS.esc(a.titel)}</div>`).join('')}` : ''}
      <div class="tipp-k">${AS.i('arrows-out-simple')}${AS.geraet() === 'handy' ? 'Nochmal tippen' : 'Doppelklick'} auf den Tag zoomt rein</div></aside>`;
  }

  /* ---------- Tag ---------- */
  function spalten(liste) {
    const mitZeit = liste.filter(t => t.start).map(t => ({ t, a: min(t.start), e: t.ende ? Math.max(min(t.ende), min(t.start) + 20) : min(t.start) + 60 }));
    const enden = [];
    mitZeit.forEach(x => { let s = enden.findIndex(e => e <= x.a); if (s < 0) { s = enden.length; enden.push(0); } enden[s] = x.e; x.s = s; });
    mitZeit.forEach(x => { x.n = Math.max(1, ...mitZeit.filter(y => y.a < x.e && y.e > x.a).map(y => y.s + 1)); });
    return mitZeit;
  }
  function zeitachse(iso, schmal) {
    const liste = termineAm(iso), ganz = liste.filter(t => !t.start || mehrtaegig(t)), lagen = spalten(liste.filter(t => !mehrtaegig(t)));
    const jetzt = new Date(), istHeute = iso === Z.heute(), nm = jetzt.getHours() * 60 + jetzt.getMinutes();
    return `${ganz.length && !schmal ? `<div class="ganz">${ganz.map(t => balken(t)).join('')}</div>` : ''}
      <div class="za" data-tag="${iso}" style="height:${24 * H}px">${schmal ? '' : [...Array(24)].map((_, h) => `<div class="zs" style="top:${h * H}px"><span>${String(h).padStart(2, '0')}:00</span></div>`).join('')}
      ${lagen.map(({ t, a, e, s, n }, i) => { const k = S.kat(t.kat); return `<div class="zb" data-tid="${t.id}" style="--k:${k.farbe};--v:${i};top:${a / 60 * H}px;height:${(e - a) / 60 * H - 4}px;left:calc(${schmal ? 4 : 64}px + (100% - ${schmal ? 8 : 72}px) * ${s / n});width:calc((100% - ${schmal ? 8 : 72}px) / ${n} - 6px)">
        <span class="pi">${icon(t)}</span><div><b>${AS.esc(t.titel)}</b><span class="mini">${t.start}${t.ende ? ' bis ' + t.ende : ''}</span></div>${schmal ? '' : '<i class="griff"></i>'}</div>`; }).join('')}
      ${istHeute ? `<div class="jetzt" style="top:${nm / 60 * H}px">${schmal ? '' : `<span>${Z.jetztHM()}</span>`}</div>` : ''}</div>`;
  }
  function tagAnsicht() {
    const liste = termineAm(st.datum), auf = aufgabenAm(st.datum);
    const belegt = spalten(liste).reduce((s, x) => s + Math.max(0, Math.min(x.e, 22 * 60) - Math.max(x.a, 7 * 60)), 0);
    const frei = Math.max(0, 15 * 60 - belegt);
    return `<div class="tg"><div class="glas tg-achse" id="achse"><div class="tg-oben"><button class="btn klein zur" data-ansicht="monat">${AS.i('caret-left')}Monat</button>${labelHtml(st.datum)}</div>${zeitachse(st.datum)}</div>
      <div class="tg-seite"><section class="glas wg-k"><h3>${AS.i('check-square')}Aufgaben am Tag</h3>${auf.length ? auf.map(a => `<div class="tf-auf"><span class="cbk"></span>${AS.esc(a.titel)}</div>`).join('') : '<p class="mini" style="margin:0">Keine fälligen Aufgaben.</p>'}</section>
      <section class="glas wg-k"><h3>${AS.i('clock')}Freie Zeit</h3><div class="disp" style="font-size:52px">${Math.floor(frei / 60)} Std${frei % 60 ? ' ' + frei % 60 : ''}</div><p class="mini" style="margin:4px 0 0">zwischen 7 und 22 Uhr</p></section>
      <button class="btn" data-k="neu" style="align-self:flex-start">${AS.i('plus')}Termin</button>
      <p class="mini">${AS.i('dots-six-vertical')} Termine ziehen zum Verschieben, Unterkante ziehen für die Dauer.</p></div></div>`;
  }

  /* ---------- Woche ---------- */
  function wocheGanz(tage) {
    const gesehen = new Map();
    tage.forEach((iso, i) => termineAm(iso).filter(t => !t.start || mehrtaegig(t)).forEach(t => { const x = gesehen.get(t.id); if (x) x.b = i; else gesehen.set(t.id, { t, a: i, b: i }); }));
    if (!gesehen.size) return '';
    return `<div class="wo-ganz"><span class="mini">ganz</span>${[...gesehen.values()].sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a)).map(({ t, a, b }, i) => { const k = S.kat(t.kat); return `<div class="eb wg-b ${t.datum < tage[a] ? 'weiter-l' : ''} ${t.bis && t.bis > tage[b] ? 'weiter-r' : ''}" data-tid="${t.id}" style="--k:${k.farbe};--v:${i * .3};grid-column:${a + 2} / ${b + 3}">${icon(t)}<span>${AS.esc(t.titel)}</span></div>`; }).join('')}</div>`;
  }
  function wocheAnsicht() {
    const m = montag(st.datum), heute = Z.heute();
    const tage = [...Array(7)].map((_, i) => Z.plusTage(m, i));
    if (AS.geraet() === 'handy') return wocheListe(tage, heute);
    return `<div class="glas wo" id="achse"><div class="wo-kopf"><div></div>${tage.map(t => { const d = Z.datum(t); return `<button class="wo-t ${t === heute ? 'heute' : ''} ${t === st.datum ? 'sel' : ''}" data-tag="${t}"><span>${Z.TAGE[d.getDay()].slice(0, 2)}</span><b>${d.getDate()}</b>${labelHtml(t)}</button>`; }).join('')}</div>
      ${wocheGanz(tage)}
      <div class="wo-rumpf"><div class="wo-zeit" style="height:${24 * H}px">${[...Array(24)].map((_, h) => `<span style="top:${h * H}px">${String(h).padStart(2, '0')}</span>`).join('')}</div>
      ${tage.map(t => `<div class="wo-sp">${zeitachse(t, true)}</div>`).join('')}</div></div>`;
  }

  // Handy: Woche als Liste, Tag für Tag
  function wocheListe(tage, heute) {
    return `<div class="wl">${tage.map(t => {
      const d = Z.datum(t), l = termineAm(t), f = AS.feiertag && AS.feiertag(t);
      return `<section class="glas wl-tag ${t === heute ? 'heute' : ''} ${l.length ? '' : 'frei'}"><button class="wl-kopf" data-wl="${t}"><b>${Z.TAGE[d.getDay()]} ${d.getDate()}.</b>${glocke(t)}${f ? `<em class="mz-ft ${f.frei ? 'frei' : ''}">${AS.esc(f.name)}</em>` : ''}<span class="mini">${l.length ? l.length + ' Termin' + (l.length === 1 ? '' : 'e') : 'frei'}</span>${wetterHtml(t)}${tagSticker(t, l)}</button>
        ${l.map(x => { const k = S.kat(x.kat); return `<button class="wl-t" data-tid="${x.id}" style="--k:${k.farbe}"><i></i><span class="wl-z">${x.start || 'ganztägig'}</span><span class="wl-n">${AS.esc(x.titel)}</span></button>`; }).join('')}</section>`;
    }).join('')}</div>`;
  }

  /* ---------- Jahr ---------- */
  function jahrAnsicht() {
    const j = +st.datum.slice(0, 4), heute = Z.heute();
    return `<div class="jr">${Z.MONATE.map((n, m) => {
      const erster = new Date(j, m, 1), off = (erster.getDay() + 6) % 7, tage = new Date(j, m + 1, 0).getDate();
      let zellen = '<i></i>'.repeat(off);
      for (let t = 1; t <= tage; t++) {
        const iso = Z.iso(new Date(j, m, t)), l = termineAm(iso);
        const f = AS.feiertag && AS.feiertag(iso), lb = tagLabel(iso), ur = (lb && lb.art === 'urlaub') || l.some(x => String(x.id).startsWith('v-r-')), eigene = l.filter(x => !String(x.id).startsWith('v-'));
        const art = f && f.frei ? 'ft' : ur ? 'ur' : lb && lb.art === 'schule' ? 'bw' : '';
        zellen += `<i class="${iso === heute ? 'heute' : ''} ${art} ${!art && eigene.length ? 'hat' : ''} ${eigene.length >= 3 ? 'voll' : ''}" ${!art && eigene.length ? `style="--k:${S.kat(eigene[0].kat).farbe}"` : ''} title="${f ? AS.esc(f.name) : ''}">${t}</i>`;
      }
      return `<button class="glas jm ${m === new Date().getMonth() && j === new Date().getFullYear() ? 'aktuell' : ''}" data-monat="${m}" style="--v:${m}"><b class="disp">${n}</b><div class="jm-r">${zellen}</div></button>`;
    }).join('')}</div><div class="jr-leg"><span><i class="ft"></i>Feiertag</span><span><i class="ur"></i>Urlaub</span><span><i class="bw"></i>Blockwoche</span><span><i class="voll"></i>voller Tag (3+ Termine)</span><button class="mini-link" data-k="farben">${AS.i('palette')}Farben anpassen</button></div>`;
  }

  /* ---------- Zeichnen ---------- */
  function inhalt() {
    if (st.ansicht === 'monat') return `<div class="kw"><div class="glas mw" id="mw">${monatsRaster()}</div>${tagesFenster()}</div>`;
    if (st.ansicht === 'tag') return tagAnsicht();
    if (st.ansicht === 'woche') return wocheAnsicht();
    return jahrAnsicht();
  }
  function render(main, art) {
    st.main = main;
    main.innerHTML = kopf() + leiste() + `<div id="k-inhalt" class="k-inhalt ${art || 'auf'}">${inhalt()}</div>`;
    farbenSetzen();
    nachZeichnen();
  }
  function nachZeichnen() {
    const achse = AS.$('#achse', st.main);
    if (achse && (st.ansicht === 'tag' || st.ansicht === 'woche')) {
      const n = new Date(), ziel = st.datum === Z.heute() && st.ansicht === 'tag' ? Math.min(n.getHours() - 2, 14) * H : 6.8 * H;
      const box = st.ansicht === 'tag' ? achse : AS.$('.wo-rumpf', achse);
      requestAnimationFrame(() => box.scrollTo({ top: Math.max(0, ziel), behavior: tempo() < 1 ? 'auto' : 'smooth' }));
    }
    if (st.ansicht === 'tag') ziehenTag();
    if (st.ansicht === 'monat') ziehenMonat();
  }
  // Neue Wetterdaten: still nachzeichnen, wenn der Kalender offen ist
  addEventListener('as-wetter', () => { if (st.main && document.contains(st.main) && location.hash.startsWith('#/kalender')) nurInhalt('still'); });
  // Handy: langer Druck auf den Monatskopf öffnet ein kleines Menü
  function kopfMenue() {
    const m = Z.datum(st.datum).getMonth(), bild = monatsBild(m);
    AS.fenster(`<h2 class="disp">${Z.MONATE[m]}</h2><div class="km-liste">
      <button class="btn" data-km="bild">${AS.i('image')}Monatsbild wählen</button>${bild ? `<button class="btn" data-km="weg">${AS.i('x')}Bild entfernen</button>` : ''}
      <button class="btn" data-km="farben">${AS.i('palette')}Farben anpassen</button><button class="btn" data-km="sticker">${AS.i('sparkle')}Sticker ${stickerAn() ? 'aus' : 'an'}</button></div>`, (el, zu) => {
      el.onclick = e => { const b = e.target.closest('[data-km]'); if (!b) return; const k = b.dataset.km; zu();
        if (k === 'bild') AS.$('#k-monatsbild', st.main)?.click();
        if (k === 'weg') { S.aendern(d => { if (d.einstellungen.monatsbilder) delete d.einstellungen.monatsbilder[m]; }, 'still'); popZeigen(); }
        if (k === 'farben') farbenFenster();
        if (k === 'sticker') { S.aendern(d => d.einstellungen.kalenderSticker = !stickerAn(), 'still'); nurInhalt('still'); popZeigen(); } };
    });
  }
  function langerDruck(main) {
    let t = null, x = 0, y = 0;
    main.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !e.target.closest('.k2-monat') || e.target.closest('button, label, input')) return; x = e.clientX; y = e.clientY; clearTimeout(t); t = setTimeout(() => { t = 'fertig'; if (navigator.vibrate) navigator.vibrate(12); AS.ton('auf'); kopfMenue(); setTimeout(() => { if (t === 'fertig') t = null; }, 900); }, 550); });
    const ab = e => { if (t && t !== 'fertig' && (e.type !== 'pointermove' || Math.hypot(e.clientX - x, e.clientY - y) > 10)) { clearTimeout(t); t = null; } };
    // pointercancel kommt bei langem Druck auch ohne Bewegung (Kontextmenü), deshalb zählt nur Loslassen, Bewegung oder Scrollen
    ['pointerup', 'pointermove'].forEach(n => main.addEventListener(n, ab));
    addEventListener('scroll', () => { if (t && t !== 'fertig') { clearTimeout(t); t = null; } }, true);
    main.addEventListener('contextmenu', e => { if (e.target.closest('.k2-monat')) e.preventDefault(); });
    // Den Klick, den das Loslassen auslöst, verschlucken, sonst schließt er das gerade geöffnete Menü wieder
    document.addEventListener('click', e => { if (t === 'fertig') { t = null; e.preventDefault(); e.stopPropagation(); } }, true);
  }
  function nurInhalt(art) {
    const k = AS.$('#k-inhalt', st.main);
    const kp = AS.$('.kopf', st.main); kp.outerHTML = kopf();
    k.className = 'k-inhalt ' + (art || 'auf'); k.innerHTML = inhalt();
    nachZeichnen();
  }
  function popZeigen() {
    const l = AS.$('.k-leiste', st.main); if (l) { const v = (AS.$('#schnell', l) || {}).value || ''; l.outerHTML = leiste(); AS.$('#schnell', st.main).value = v; }
    const kp = AS.$('.kopf', st.main); if (kp) kp.outerHTML = kopf();
  }
  function fensterNeu() {
    const alt = AS.$('#tf', st.main); if (!alt) return;
    alt.outerHTML = tagesFenster();
    AS.$('#tf', st.main).classList.add('wechsel');
  }

  /* ---------- Übergänge ---------- */
  function blaettern(richtung, vonX) {
    const k = AS.$('#k-inhalt', st.main), raster = st.ansicht === 'monat' ? AS.$('#mw', st.main) : k;
    // „Glas gleiten“: seitlich weiter, dabei kurz unscharf wie hinter Glas (für alle Ansichten). vonX: Stelle, an der der Finger losgelassen hat
    const x0 = vonX || 0, start = { transform: `translateX(${x0}px)`, opacity: Math.max(.3, 1 - Math.abs(x0) / 500), filter: `blur(${Math.min(8, Math.abs(x0) / 30).toFixed(1)}px)` };
    const raus = raster.animate([start, { transform: `translateX(${-richtung * Math.max(40, Math.abs(x0) + 30)}px)`, opacity: 0, filter: 'blur(8px)' }], { duration: (vonX ? 160 : 240) * tempo(), easing: 'ease-in', fill: 'forwards' });
    raus.onfinish = () => {
      const d = Z.datum(st.datum);
      if (st.ansicht === 'monat') st.datum = Z.iso(new Date(d.getFullYear(), d.getMonth() + richtung, 1));
      else if (st.ansicht === 'jahr') st.datum = Z.iso(new Date(d.getFullYear() + richtung, d.getMonth(), 1));
      else st.datum = Z.plusTage(st.datum, st.ansicht === 'woche' ? 7 * richtung : richtung);
      if (st.ansicht === 'monat' && st.datum.slice(0, 7) === Z.heute().slice(0, 7)) st.datum = Z.heute();
      nurInhalt('still');
      const neu = st.ansicht === 'monat' ? AS.$('#mw', st.main) : AS.$('#k-inhalt', st.main);
      neu.animate([{ transform: `translateX(${richtung * 48}px)`, opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 520 * tempo(), easing: 'cubic-bezier(.22,1,.36,1)' });
    };
  }

  /* Monat und Jahr: Blatt klappt wie beim Wandkalender nach oben weg (vor) oder fällt von oben herunter (zurück) */
  /* Zoom: ein Element wächst aus seiner Position zur ganzen Fläche (oder schrumpft zurück) */
  function zoom(quelle, neueAnsicht, rueckwaerts) {
    const k = AS.$('#k-inhalt', st.main);
    const vonR = quelle ? quelle.getBoundingClientRect() : null;
    const flaeche = k.getBoundingClientRect();
    const alt = k.cloneNode(true); alt.classList.add('ohne-glas');
    const karte = neueAnsicht === 'tag' && !rueckwaerts && quelle && tempo() === 1 ? quelle.cloneNode(true) : null;
    st.ansicht = neueAnsicht;
    nurInhalt('still');
    if (karte) { // Der Tag hebt sich als Karte ab und klappt zur Tagesansicht auf
      karte.classList.add('ohne-glas', 'tag-karte'); karte.removeAttribute('data-tag');
      karte.style.cssText = `position:fixed;left:${vonR.left}px;top:${vonR.top}px;width:${vonR.width}px;height:${vonR.height}px;margin:0;z-index:30;pointer-events:none;transform-origin:50% 50%`;
      document.body.appendChild(karte);
      const ziel = k.getBoundingClientRect(), sx = Math.min(ziel.width, innerWidth) / vonR.width, sy = Math.min(ziel.height, innerHeight - ziel.top) / vonR.height;
      const dx = ziel.left + Math.min(ziel.width, innerWidth) / 2 - (vonR.left + vonR.width / 2), dy = ziel.top + Math.min(ziel.height, innerHeight - ziel.top) / 2 - (vonR.top + vonR.height / 2);
      karte.animate([
        { transform: 'perspective(900px) none', opacity: 1, boxShadow: '0 0 0 rgba(0,0,0,0)' },
        { transform: 'perspective(900px) translate3d(0,-10px,90px) rotateX(14deg) scale(1.12)', opacity: 1, boxShadow: '0 30px 60px rgba(0,0,0,.5)', offset: .32 },
        { transform: `perspective(900px) translate3d(${dx}px,${dy}px,0) rotateX(0deg) scale(${sx},${sy})`, opacity: 0, boxShadow: '0 0 0 rgba(0,0,0,0)' }
      ], { duration: 720, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => karte.remove();
    }
    if (!vonR || tempo() < 1) { k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); return; }
    // Geist des alten Inhalts blendet aus
    alt.style.cssText = `position:fixed;left:${flaeche.left}px;top:${flaeche.top}px;width:${flaeche.width}px;pointer-events:none;z-index:5`;
    document.body.appendChild(alt);
    const neuR = k.getBoundingClientRect();
    const sichtUnten = Math.min(neuR.bottom, innerHeight);
    const t = Math.max(0, vonR.top - neuR.top), l = Math.max(0, vonR.left - neuR.left);
    const r = Math.max(0, neuR.right - vonR.right), u = Math.max(0, neuR.bottom - vonR.bottom - (neuR.bottom - sichtUnten) * 0);
    k.animate([{ clipPath: `inset(${t}px ${r}px ${u}px ${l}px round 18px)`, opacity: karte ? 0 : .5 }, { clipPath: `inset(${t}px ${r}px ${u}px ${l}px round 18px)`, opacity: karte ? 0 : .5, offset: karte ? .3 : 0 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], { duration: karte ? 760 : 560, easing: WEICH });
    alt.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: karte ? 'perspective(1200px) translate3d(0,0,-80px)' : 'scale(1.03)' }], { duration: karte ? 420 : 380, easing: 'ease-out', fill: 'forwards' }).onfinish = () => alt.remove();
    AS.ton('auf');
  }

  function zuTag(iso) {
    st.datum = iso;
    const zelle = AS.$(`.mz[data-tag="${iso}"]`, st.main) || AS.$(`.wo-t[data-tag="${iso}"]`, st.main);
    zoom(zelle, 'tag');
  }
  function ansichtWechseln(a) {
    if (a === st.ansicht) return;
    const von = st.ansicht;
    if (von === 'tag' && a === 'monat') {
      st.ansicht = 'monat'; nurInhalt('still');
      const zelle = AS.$(`.mz[data-tag="${st.datum}"]`, st.main);
      if (zelle && tempo() === 1) { zelle.animate([{ transform: 'scale(2.2)', opacity: 0, zIndex: 3 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: WEICH }); AS.$('#mw', st.main).animate([{ opacity: .3 }, { opacity: 1 }], { duration: 420 }); }
      AS.ton('zu'); return;
    }
    if (von === 'monat' && a === 'jahr') {
      st.ansicht = 'jahr'; nurInhalt('still');
      const m = AS.$(`.jm[data-monat="${Z.datum(st.datum).getMonth()}"]`, st.main);
      if (m && tempo() === 1) m.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: WEICH });
      AS.ton('zu'); return;
    }
    st.ansicht = a; AS.ton('klick'); nurInhalt('auf');
  }

  /* ---------- Schnelleingabe ---------- */
  const WT = { mo: 1, di: 2, mi: 3, do: 4, fr: 5, sa: 6, so: 0 };
  function lesen(text) {
    let rest = ' ' + text.trim() + ' ', datum = null, start = '', ende = '';
    const heute = Z.heute();
    const weg = re => { const m = rest.match(re); if (m) rest = rest.replace(m[0], ' '); return m; };
    let m;
    if (weg(/\s(heute)\s/i)) datum = heute;
    else if (weg(/\s(übermorgen|uebermorgen)\s/i)) datum = Z.plusTage(heute, 2);
    else if (weg(/\s(morgen)\s/i)) datum = Z.plusTage(heute, 1);
    else if ((m = weg(/\s(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?\s/))) {
      let j = m[3] ? +m[3] : +heute.slice(0, 4); if (j < 100) j += 2000;
      datum = Z.iso(new Date(j, +m[2] - 1, +m[1]));
      if (!m[3] && datum < heute) datum = Z.iso(new Date(j + 1, +m[2] - 1, +m[1]));
    }
    else if ((m = weg(/\s(mo|di|mi|do|fr|sa|so)[a-z]*\.?\s/i))) {
      const ziel = WT[m[1].toLowerCase()], d = Z.datum(heute); let n = (ziel - d.getDay() + 7) % 7; datum = Z.plusTage(heute, n);
    }
    if ((m = weg(/\s(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|bis)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(uhr)?\s/i))) {
      start = hm(+m[1] * 60 + (+m[2] || 0)); ende = hm(+m[3] * 60 + (+m[4] || 0));
    } else if ((m = weg(/\s(?:um\s)?(\d{1,2})(?:[:.](\d{2}))?\s*uhr\s/i)) || (m = weg(/\s(\d{1,2}):(\d{2})\s/))) {
      start = hm(Math.min(23, +m[1]) * 60 + (+m[2] || 0));
      ende = hm(Math.min(23 * 60 + 59, min(start) + 60));
    }
    const titel = rest.replace(/\s+/g, ' ').trim();
    const tl = titel.toLowerCase();
    let kat = 'privat';
    if (/training|spiel|sport|turnier/.test(tl)) kat = 'sport';
    if (/fcm|magdeburg/.test(tl)) kat = 'fcm';
    if (/geburtstag/.test(tl)) kat = 'geb';
    if (/schule|klausur|block|prüfung/.test(tl)) kat = 'schule';
    if (/amt|arbeit|dienst|besprechung/.test(tl)) kat = 'amt';
    if (!S.d.kategorien.some(k => k.id === kat)) kat = S.d.kategorien[0].id;
    return { titel, datum: datum || st.datum, start, ende, kat };
  }
  function vorschau(text) {
    AS.$$('.eb.geist', st.main).forEach(e => e.remove());
    if (!text.trim() || st.ansicht !== 'monat') return;
    const t = lesen(text); if (!t.titel) return;
    const zelle = AS.$(`.mz[data-tag="${t.datum}"]`, st.main); if (!zelle) return;
    const el = document.createElement('div');
    el.className = 'eb geist'; el.style.setProperty('--k', S.kat(t.kat).farbe);
    el.innerHTML = `${AS.i(S.kat(t.kat).icon)}<span>${t.start ? `<b>${t.start}</b> ` : ''}${AS.esc(t.titel)}</span>`;
    zelle.appendChild(el);
  }
  function schnellSpeichern(input) {
    const t = lesen(input.value);
    if (!t.titel) { AS.ton('fehler'); return; }
    const neu = { id: S.id(), ...t };
    const geist = AS.$('.eb.geist', st.main), vonR = input.getBoundingClientRect();
    const fertig = () => {
      S.aendern(d => d.termine.push(neu), 'termine-still');
      input.value = '';
      if (st.ansicht === 'monat' && st.datum.slice(0, 7) !== t.datum.slice(0, 7)) st.datum = t.datum;
      st.datum = t.datum;
      nurInhalt('still');
      const el = AS.$(`[data-tid="${neu.id}"]`, st.main);
      if (el) el.classList.add('neu');
      AS.ton('erledigt');
      AS.hinweis(`${AS.esc(t.titel)} am ${Z.kurz(t.datum)}${t.start ? ' um ' + t.start : ''} eingetragen`, 'Rückgängig', () => { S.aendern(d => d.termine = d.termine.filter(x => x.id !== neu.id), 'termine'); });
    };
    if (geist && tempo() === 1) {
      const zielR = geist.getBoundingClientRect();
      const flieger = geist.cloneNode(true); flieger.classList.remove('geist'); flieger.classList.add('flieger');
      flieger.style.cssText += `;position:fixed;left:${zielR.left}px;top:${zielR.top}px;width:${zielR.width}px;z-index:90;margin:0`;
      document.body.appendChild(flieger); geist.style.opacity = 0;
      const dx = vonR.left + 40 - zielR.left, dy = vonR.top + 8 - zielR.top;
      flieger.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.3)`, opacity: .4 }, { transform: `translate(${dx * .4}px,${dy * .5 - 40}px) scale(1.15)`, opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: WEICH })
        .onfinish = () => { flieger.remove(); fertig(); };
    } else fertig();
  }

  /* ---------- Ziehen im Monat ---------- */
  function ziehenMonat() {
    const mw = AS.$('#mw', st.main); if (!mw) return;
    let zug = null;
    mw.onpointerdown = e => {
      if (e.pointerType === 'touch' && AS.geraet() === 'handy') return; // am Handy wischt der Finger den Monat
      const eb = e.target.closest('.eb:not(.geist)'); if (!eb || e.button > 0 || (eb.dataset.tid || '').startsWith('v-') || (eb.dataset.tid || '').includes('~')) return;
      zug = { eb, x: e.clientX, y: e.clientY, aktiv: false, id: eb.dataset.tid };
    };
    mw.onpointermove = e => {
      if (!zug) return;
      if (!zug.aktiv) {
        if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 6) return;
        zug.aktiv = true; const r = zug.eb.getBoundingClientRect();
        zug.geist = zug.eb.cloneNode(true); zug.geist.classList.add('hebt');
        zug.geist.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;z-index:90;pointer-events:none;margin:0`;
        zug.ox = e.clientX - r.left; zug.oy = e.clientY - r.top;
        document.body.appendChild(zug.geist); zug.eb.style.opacity = .25; mw.setPointerCapture(e.pointerId); AS.ton('klick');
      }
      zug.geist.style.left = (e.clientX - zug.ox) + 'px'; zug.geist.style.top = (e.clientY - zug.oy) + 'px';
      const z = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('mz'));
      AS.$$('.mz.ziel', mw).forEach(x => x !== z && x.classList.remove('ziel'));
      if (z) z.classList.add('ziel'); zug.ziel = z;
    };
    mw.onpointerup = mw.onpointercancel = () => {
      if (!zug) return;
      const z = zug;
      zug = null;
      if (!z.aktiv) return;
      AS.$$('.mz.ziel', mw).forEach(x => x.classList.remove('ziel'));
      if (z.ziel && z.ziel.dataset.tag) {
        const nach = z.ziel.dataset.tag, zr = z.ziel.getBoundingClientRect();
        z.geist.animate([{ transform: 'rotate(-2deg) scale(1.05)' }, { transform: `translate(${zr.left + 6 - parseFloat(z.geist.style.left)}px,${zr.top + 30 - parseFloat(z.geist.style.top)}px) scale(1)` }], { duration: 220, easing: WEICH, fill: 'forwards' })
          .onfinish = () => {
            z.geist.remove();
            let alt; S.aendern(d => { const t = d.termine.find(x => x.id === z.id); alt = t.datum; if (t.bis) t.bis = Z.plusTage(t.bis, Math.round((Z.datum(nach) - Z.datum(alt)) / 864e5)); t.datum = nach; }, 'termine-still');
            if (nach.slice(0, 7) === st.datum.slice(0, 7)) st.datum = nach; nurInhalt('still');
            const el = AS.$(`[data-tid="${z.id}"]`, st.main); if (el) el.classList.add('rastet');
            AS.ton('erledigt');
            if (alt !== nach) AS.hinweis('Termin verschoben auf ' + Z.kurz(nach), 'Rückgängig', () => { S.aendern(d => { const t = d.termine.find(x => x.id === z.id); if (t.bis) t.bis = Z.plusTage(t.bis, Math.round((Z.datum(alt) - Z.datum(t.datum)) / 864e5)); t.datum = alt; }, 'termine'); });
          };
      } else { z.geist.remove(); z.eb.style.opacity = ''; }
      setTimeout(() => { klickSperre = false; }, 0); klickSperre = true;
    };
  }
  let klickSperre = false;

  /* ---------- Ziehen im Tag (verschieben, Dauer) ---------- */
  function ziehenTag() {
    const za = AS.$('.tg .za', st.main); if (!za) return;
    let zug = null;
    za.onpointerdown = e => {
      const zb = e.target.closest('.zb'); if (!zb) return;
      if (zb.dataset.tid.startsWith('v-')) { location.hash = AS.virtuellZiel(zb.dataset.tid); return; }
      const t = AS.terminBasis(zb.dataset.tid); if (!t) return;
      zug = { zb, t, tag: AS.istVorkommen(zb.dataset.tid) ? zb.dataset.tid.split('~')[1] : null, art: e.target.classList.contains('griff') ? 'dauer' : 'zug', y: e.clientY, a: min(t.start), e: t.ende ? min(t.ende) : min(t.start) + 60, aktiv: false, letzt: null };
    };
    za.onpointermove = e => {
      if (!zug) return;
      const dy = e.clientY - zug.y;
      if (!zug.aktiv) { if (Math.abs(dy) < 5) return; zug.aktiv = true; zug.zb.classList.add('hebt'); za.setPointerCapture(e.pointerId); }
      const schritt = Math.round(dy / H * 4) * 15;
      let a = zug.a, en = zug.e;
      if (zug.art === 'zug') { a = Math.max(0, Math.min(24 * 60 - (zug.e - zug.a), zug.a + schritt)); en = a + (zug.e - zug.a); }
      else en = Math.max(zug.a + 15, Math.min(24 * 60, zug.e + schritt));
      if (zug.letzt !== a + '-' + en) { zug.letzt = a + '-' + en; AS.ton('klick'); }
      zug.zb.style.top = a / 60 * H + 'px'; zug.zb.style.height = (en - a) / 60 * H - 4 + 'px';
      AS.$('.mini', zug.zb).textContent = hm(a) + ' bis ' + hm(en);
      zug.neu = [a, en];
    };
    za.onpointerup = za.onpointercancel = () => {
      if (!zug) return; const z = zug; zug = null;
      if (!z.aktiv) { terminFenster(z.t, z.tag); return; }
      z.zb.classList.remove('hebt');
      if (z.neu) { S.aendern(d => { const t = d.termine.find(x => x.id === z.t.id); t.start = hm(z.neu[0]); t.ende = hm(Math.min(z.neu[1], 23 * 60 + 59)); }, 'termine-still'); AS.ton('erledigt'); nurInhalt('still'); }
    };
  }

  /* ---------- Termin-Fenster ---------- */
  /* Tage beschriften: "ab dem 23. Berufsschule, ab dem 7. wieder Amt" */
  function labelFenster(iso) {
    let art = (tagLabel(iso) || {}).art || 'schule';
    const liste = () => (S.d.tagLabels || []).slice().sort((a, b) => a.von.localeCompare(b.von)).map(x => `<div class="tl-zeile"><small class="tl tl-${x.art}">${AS.esc(x.text || LABEL[x.art])}</small><span class="mini">ab ${Z.kurz(x.von)}${x.bis ? ' bis ' + Z.kurz(x.bis) : ' (bis zur nächsten Änderung)'}</span><button class="rund" data-tl-weg="${x.id}" title="Löschen">${AS.i('trash')}</button></div>`).join('') || '<p class="mini" style="margin:0">Noch nichts von Hand gesetzt. Ohne Eintrag kommen die Labels automatisch aus deinen Berufsschulblöcken (Seite Ausbildung).</p>';
    AS.fenster(`<h2 class="disp">Tage beschriften</h2>
      <p class="mini" style="margin:-6px 0 14px">Steht klein neben der Tageszahl. Ein Eintrag gilt ab dem Starttag, bis du einen neuen setzt oder ein Ende angibst.</p>
      <div class="feld"><label>Was ist an den Tagen?</label><div class="chips" id="tl-art">${Object.entries(LABEL).map(([id, n]) => `<button class="chip ${id === art ? 'an' : ''}" data-tl-art="${id}"><small class="tl tl-${id}">${n}</small></button>`).join('')}<button class="chip ${!LABEL[art] ? 'an' : ''}" data-tl-art="eigen">Eigener Text</button></div><input id="tl-text" placeholder="z. B. Lehrgang" maxlength="20" ${LABEL[art] ? 'hidden' : ''}></div>
      <div class="zeile"><div class="feld"><label>Ab</label><input id="tl-von" type="date" value="${iso}"></div><div class="feld"><label>Bis <span class="mini">· optional</span></label><input id="tl-bis" type="date"></div></div>
      <div class="feld"><label>Gesetzt</label><div id="tl-liste">${liste()}</div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="tl-ok">${AS.i('check')}Setzen</button></div>`, (el, zu) => {
      el.style.width = 'min(560px,100%)';
      el.onclick = e => {
        const a = e.target.closest('[data-tl-art]'); if (a) { art = a.dataset.tlArt; AS.$$('[data-tl-art]', el).forEach(x => x.classList.toggle('an', x === a)); AS.$('#tl-text', el).hidden = art !== 'eigen'; if (art === 'eigen') AS.$('#tl-text', el).focus(); AS.ton('klick'); }
        const w = e.target.closest('[data-tl-weg]'); if (w) { S.aendern(d => d.tagLabels = (d.tagLabels || []).filter(x => x.id !== w.dataset.tlWeg), 'termine-still'); AS.$('#tl-liste', el).innerHTML = liste(); nurInhalt('still'); AS.ton('zu'); }
      };
      AS.$('#tl-ok', el).onclick = () => {
        const von = AS.$('#tl-von', el).value, bis = AS.$('#tl-bis', el).value, text = AS.$('#tl-text', el).value.trim();
        if (!von || (art === 'eigen' && !text)) { AS.ton('fehler'); return; }
        AS.tagLabelSetzen({ von, bis: bis && bis >= von ? bis : '', art: art === 'eigen' ? 'eigen' : art, text: art === 'eigen' ? text : '' });
        AS.ton('erledigt'); zu();
      };
    });
  }
  AS.tagLabelSetzen = function (l) {
    S.aendern(d => { d.tagLabels = (d.tagLabels || []).filter(x => !(x.von === l.von && !x.bis && !l.bis)); d.tagLabels.push({ id: S.id(), von: l.von, bis: l.bis || '', art: l.art, text: l.text || '' }); }, 'termine-still');
    if (st.main && location.hash.startsWith('#/kalender')) nurInhalt('still');
  };
  function terminFenster(t, amTag) {
    const neu = !t;
    t = t ? { ...t } : { titel: '', datum: st.datum, start: '', ende: '', kat: S.d.kategorien[0].id, icon: null };
    const katHtml = () => S.d.kategorien.map(k => `<button class="chip ${k.id === t.kat ? 'an' : ''}" data-kat="${k.id}" style="--k:${k.farbe}"><i></i>${AS.esc(k.name)}</button>`).join('') + `<button class="chip" data-k="neue-kat">${AS.i('plus')}Neue Kategorie</button>`;
    AS.fenster(`<h2 class="disp">${neu ? 'Neuer Termin' : 'Termin'}</h2>
      <div class="feld"><label>Was?</label><input id="t-titel" value="${AS.esc(t.titel)}" maxlength="80" placeholder="z. B. Zahnarzt"></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="t-datum" type="date" value="${t.datum}"></div><div class="feld"><label>Von</label><input id="t-start" type="time" value="${t.start || ''}"></div><div class="feld"><label>Bis</label><input id="t-ende" type="time" value="${t.ende || ''}"></div></div>
      <div class="feld"><label>Mehrere Tage? Letzter Tag <span class="mini">· leer lassen, wenn nur ein Tag</span></label><input id="t-bis" type="date" value="${t.bis || ''}"></div>
      ${AS.wdhFeld ? AS.wdhFeld(t.wdh, t.datum) : ''}${amTag ? `<p class="mini wdh-hinweis">${AS.i('arrows-clockwise')}Teil einer Serie (${AS.esc(AS.wdhText(t.wdh))}). Änderungen gelten für alle Termine der Serie.</p>` : ''}
      <div class="feld"><label>Kategorie</label><div class="chips" id="t-kats">${katHtml()}</div><div id="t-neukat"></div></div>
      <div class="feld"><label>Symbol <span class="mini">· sonst das der Kategorie</span></label><div class="symbole" id="t-sym">${SYMBOLE.map(s => `<button class="${t.icon === s ? 'an' : ''}" data-sym="${s}" title="${s}">${AS.i(s)}</button>`).join('')}</div></div>
      <div class="fuss">${neu ? '' : amTag ? `<button class="btn rot" id="t-weg-tag">${AS.i('trash')}Nur ${Z.kurz(amTag)} löschen</button><button class="btn rot" id="t-weg">Serie löschen</button>` : `<button class="btn rot" id="t-weg">${AS.i('trash')}${t.wdh ? 'Serie löschen' : 'Löschen'}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="t-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(600px,100%)';
        if (AS.wdhBinden) AS.wdhBinden(el);
        el.onclick = e => {
          const k = e.target.closest('[data-kat]'); if (k) { t.kat = k.dataset.kat; AS.$$('[data-kat]', el).forEach(x => x.classList.toggle('an', x === k)); AS.ton('klick'); }
          const s = e.target.closest('[data-sym]'); if (s) { t.icon = t.icon === s.dataset.sym ? null : s.dataset.sym; AS.$$('[data-sym]', el).forEach(x => x.classList.toggle('an', x.dataset.sym === t.icon)); AS.ton('klick'); }
          if (e.target.closest('[data-k="neue-kat"]')) AS.kategorieFenster(null, nid => { if (nid) t.kat = nid; AS.$('#t-kats', el).innerHTML = katHtml(); const lst = AS.$('.k-leiste', st.main); if (lst) { const v = AS.$('#schnell', lst).value; lst.outerHTML = leiste(); AS.$('#schnell', st.main).value = v; } });
        };
        const ok = () => {
          t.titel = AS.$('#t-titel', el).value.trim(); if (!t.titel) { AS.ton('fehler'); AS.$('#t-titel', el).focus(); return; }
          t.datum = AS.$('#t-datum', el).value || st.datum; t.start = AS.$('#t-start', el).value; t.ende = AS.$('#t-ende', el).value;
          if (t.start && t.ende && t.ende < t.start) t.ende = '';
          const bis = AS.$('#t-bis', el).value; if (bis && bis > t.datum) t.bis = bis; else delete t.bis;
          const w = AS.wdhLesen ? AS.wdhLesen(el, t.datum) : null;
          if (w) { if (t.wdh && t.wdh.aus) w.aus = t.wdh.aus.filter(x => x > t.datum); t.wdh = w; delete t.bis; if (neu) t.datum = AS.wdhStart(t.datum, w); } else delete t.wdh;
          S.aendern(d => { if (neu) d.termine.push({ id: S.id(), ...t }); else { const z = d.termine.find(x => x.id === t.id); Object.keys(z).forEach(x => { if (!(x in t)) delete z[x]; }); Object.assign(z, t); } }, 'termine-still');
          st.datum = t.datum; AS.ton('erledigt'); zu(); nurInhalt('still');
        };
        AS.$('#t-ok', el).onclick = ok;
        AS.$('#t-titel', el).onkeydown = e => { if (e.key === 'Enter') ok(); };
        const wegTag = AS.$('#t-weg-tag', el);
        if (wegTag) wegTag.onclick = () => { zu(); S.aendern(d => { const z = d.termine.find(x => x.id === t.id); z.wdh.aus = [...new Set([...(z.wdh.aus || []), amTag])]; }, 'termine-still'); nurInhalt('still'); AS.ton('zu');
          AS.hinweis('Termin am ' + Z.kurz(amTag) + ' entfernt', 'Rückgängig', () => { S.aendern(d => { const z = d.termine.find(x => x.id === t.id); z.wdh.aus = (z.wdh.aus || []).filter(x => x !== amTag); }, 'termine-still'); nurInhalt('still'); }); };
        const weg = AS.$('#t-weg', el);
        if (weg) weg.onclick = () => {
          const alt = S.d.termine.find(x => x.id === t.id); zu();
          const bar = AS.$(`[data-tid="${t.id}"]`, st.main);
          const loeschen = () => { S.aendern(d => { d.termine = d.termine.filter(x => x.id !== t.id); S.ins_archiv('Termine', alt.titel, Z.kurz(alt.datum), alt); }, 'termine-still'); nurInhalt('still'); AS.hinweis('Termin gelöscht', 'Rückgängig', () => { S.aendern(d => { d.termine.push(alt); d.archiv = d.archiv.filter(x => x.daten !== alt); }, 'termine-still'); nurInhalt('still'); }); };
          if (bar && tempo() === 1) bar.animate([{ transform: 'none', opacity: 1 }, { transform: 'scaleX(.2)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = loeschen; else loeschen();
          AS.ton('zu');
        };
      });
  }
  function neueKategorie(el, t, katHtml) {
    const box = AS.$('#t-neukat', el);
    let farbe = FARBEN[2], sym = 'star';
    box.innerHTML = `<div class="neukat"><div class="zeile"><input id="nk-name" placeholder="Name, z. B. Kino" maxlength="24"><button class="btn klein voll" id="nk-ok">Anlegen</button></div>
      <div class="farben">${FARBEN.map(f => `<button data-f="${f}" class="${f === farbe ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div>
      <div class="symbole klein">${SYMBOLE.slice(0, 16).map(s => `<button data-nks="${s}" class="${s === sym ? 'an' : ''}">${AS.i(s)}</button>`).join('')}</div></div>`;
    box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: WEICH });
    AS.$('#nk-name', box).focus();
    box.onclick = e => {
      e.stopPropagation();
      const f = e.target.closest('[data-f]'); if (f) { farbe = f.dataset.f; AS.$$('[data-f]', box).forEach(x => x.classList.toggle('an', x === f)); }
      const s = e.target.closest('[data-nks]'); if (s) { sym = s.dataset.nks; AS.$$('[data-nks]', box).forEach(x => x.classList.toggle('an', x === s)); }
      if (e.target.closest('#nk-ok')) {
        const name = AS.$('#nk-name', box).value.trim(); if (!name) { AS.ton('fehler'); return; }
        const id = 'k' + S.id();
        S.aendern(d => d.kategorien.push({ id, name, farbe, icon: sym }), 'termine-still');
        t.kat = id; AS.$('#t-kats', el).innerHTML = katHtml(); box.innerHTML = ''; AS.ton('erledigt');
        const lst = AS.$('.k-leiste', st.main); if (lst) { const v = AS.$('#schnell', lst).value; lst.outerHTML = leiste(); AS.$('#schnell', st.main).value = v; }
      }
    };
  }

  /* ---------- Klicks ---------- */
  let letzterTipp = { iso: null, zeit: 0 };
  function klick(e) {
    if (klickSperre) return;
    const b = e.target;
    const an = b.closest('[data-ansicht]'); if (an) { ansichtWechseln(an.dataset.ansicht); return; }
    const k = b.closest('[data-k]')?.dataset.k;
    if (k === 'zurueck') { AS.ton('klick'); blaettern(-1); return; }
    if (k === 'vor') { AS.ton('klick'); blaettern(1); return; }
    if (k === 'label') { AS.ton('auf'); labelFenster(st.datum); return; }
    if (k === 'heute') { AS.ton('klick'); st.datum = Z.heute(); nurInhalt('auf'); return; }
    if (k === 'neu') { st.pop = null; terminFenster(); return; }
    if (k === 'pop-neu' || k === 'pop-filter') { st.pop = st.pop === k.slice(4) ? null : k.slice(4); AS.ton('klick'); popZeigen(); if (st.pop === 'neu') setTimeout(() => AS.$('#schnell', st.main)?.focus(), 60); return; }
    if (k === 'farben') { AS.ton('auf'); farbenFenster(); return; }
    if (k === 'bild-weg') { const m = Z.datum(st.datum).getMonth(); S.aendern(d => { if (d.einstellungen.monatsbilder) delete d.einstellungen.monatsbilder[m]; }, 'still'); AS.ton('weg'); popZeigen(); return; }
    if (k === 'sticker') { S.aendern(d => d.einstellungen.kalenderSticker = !stickerAn(), 'still'); AS.ton('klick'); nurInhalt('still'); popZeigen(); return; }
    const f = b.closest('[data-filter]');
    if (f) {
      const id = f.dataset.filter; AS.ton('klick');
      const weg = !st.aus.has(id);
      f.classList.toggle('aus', weg);
      if (weg) {
        const bars = AS.$$('.eb, .zb, .pe[data-tid]', st.main).filter(x => { const t = S.d.termine.find(y => y.id === x.dataset.tid); return t && t.kat === id; });
        st.aus.add(id);
        if (bars.length && tempo() === 1) { bars.forEach(x => x.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 200, fill: 'forwards' })); setTimeout(() => { nurInhalt('still'); }, 210); }
        else nurInhalt('still');
      } else { st.aus.delete(id); nurInhalt('still'); AS.$$('.eb, .zb', st.main).forEach(x => { const t = S.d.termine.find(y => y.id === x.dataset.tid); if (t && t.kat === id) x.classList.add('neu'); }); }
      return;
    }
    const tid = b.closest('[data-tid]');
    if (tid && tid.dataset.tid.startsWith('v-')) { location.hash = AS.virtuellZiel(tid.dataset.tid); return; }
    if (tid && !b.closest('.zb')) { const id = tid.dataset.tid; terminFenster(AS.terminBasis(id), AS.istVorkommen(id) ? id.split('~')[1] : null); return; }
    const jm = b.closest('[data-monat]');
    if (jm) { const j = +st.datum.slice(0, 4), m = +jm.dataset.monat; st.datum = (j === +Z.heute().slice(0, 4) && m === new Date().getMonth()) ? Z.heute() : Z.iso(new Date(j, m, 1)); zoom(jm, 'monat'); return; }
    const wt = b.closest('.wo-t'); if (wt) { zuTag(wt.dataset.tag); return; }
    const wl = b.closest('[data-wl]'); if (wl) { st.datum = wl.dataset.wl; ansichtWechseln('tag'); return; }
    const z = b.closest('.mz');
    if (z) {
      const iso = z.dataset.tag, jetzt = Date.now();
      if (AS.geraet() === 'handy' && letzterTipp.iso === iso && jetzt - letzterTipp.zeit < 1500 && iso === st.datum) { zuTag(iso); return; }
      letzterTipp = { iso, zeit: jetzt };
      if (iso === st.datum) return;
      AS.ton('klick');
      if (iso.slice(0, 7) !== st.datum.slice(0, 7)) { const r = iso > st.datum ? 1 : -1; st.datum = iso; nurInhalt('still'); AS.$('#mw', st.main).animate([{ transform: `translateX(${r * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400 * tempo(), easing: FEDER }); return; }
      AS.$$('.mz.sel', st.main).forEach(x => x.classList.remove('sel')); z.classList.add('sel');
      st.datum = iso; fensterNeu();
    }
  }
  function doppel(e) {
    const z = e.target.closest('.mz'); if (z && !e.target.closest('.eb')) zuTag(z.dataset.tag);
  }

  /* Wischen auf dem Handy */
  // Handy: Monat, Jahr und Wochenliste folgen beim Wischen dem Finger. Senkrechtes Scrollen bleibt normal,
  // am Bildschirmrand (Zurück-Geste des Systems) und in Fenstern passiert nichts.
  function wischen(main) {
    let w = null;
    const ziel = () => st.ansicht === 'monat' ? AS.$('#mw', main) : (st.ansicht === 'jahr' || (st.ansicht === 'woche' && AS.geraet() === 'handy')) ? AS.$('#k-inhalt', main) : null;
    main.ontouchstart = e => {
      const el = ziel(); if (!el || e.touches.length > 1 || !el.contains(e.target) || e.target.closest('input, textarea, button.btn, .k2-steuer')) { w = null; return; }
      const x = e.touches[0].clientX; if (x < 24 || x > innerWidth - 24) { w = null; return; }
      w = { el, x, y: e.touches[0].clientY, t: Date.now(), modus: null, dx: 0 };
    };
    main.ontouchmove = e => {
      if (!w) return;
      const dx = e.touches[0].clientX - w.x, dy = e.touches[0].clientY - w.y;
      if (!w.modus) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; w.modus = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'quer' : 'hoch'; if (w.modus === 'quer') { w.el.style.transition = 'none'; w.el.style.willChange = 'transform, filter'; } }
      if (w.modus !== 'quer') return;
      w.dx = dx;
      w.el.style.transform = `translateX(${dx * .85}px)`; w.el.style.opacity = Math.max(.35, 1 - Math.abs(dx) / 500); w.el.style.filter = `blur(${Math.min(6, Math.abs(dx) / 34).toFixed(1)}px)`;
    };
    main.ontouchend = main.ontouchcancel = () => {
      if (!w || w.modus !== 'quer') { w = null; return; }
      const { el, dx, t } = w; w = null; el.style.willChange = '';
      const schnell = Math.abs(dx) / Math.max(1, Date.now() - t) > .5;
      if (Math.abs(dx) > 70 || (schnell && Math.abs(dx) > 30)) { const x = dx * .85; el.style.transform = el.style.opacity = el.style.filter = ''; AS.ton('klick'); blaettern(dx < 0 ? 1 : -1, x); }
      else { el.animate([{ transform: el.style.transform, opacity: el.style.opacity, filter: el.style.filter }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }); el.style.transform = el.style.opacity = el.style.filter = ''; }
    };
  }


  /* Für Nox: Text lesen, Ansicht und Datum von außen setzen */
  AS.terminLesen = lesen;
  AS.kalenderZeigen = function (o) {
    if (o.ansicht) st.ansicht = o.ansicht; if (o.datum) st.datum = o.datum;
    if (location.hash !== '#/kalender') { location.hash = '#/kalender'; return; }
    if (st.main) render(st.main, 'auf');
  };
  AS.seiten.kalender = {
    render(main) {
      render(main, 'auf');
      main.onclick = klick; main.ondblclick = doppel; main.onchange = null;
      main.oninput = e => { if (e.target.id === 'schnell') vorschau(e.target.value); };
      main.onchange = e => { const t = e.target; if (t.id === 'k-monatsbild' && t.files[0] && AS.bildSpeichernGross) AS.bildSpeichernGross(t.files[0], 1600).then(id => { const m = Z.datum(st.datum).getMonth(); S.aendern(d => { d.einstellungen.monatsbilder = d.einstellungen.monatsbilder || {}; d.einstellungen.monatsbilder[m] = id; }, 'still'); AS.ton('erledigt'); popZeigen(); }).catch(() => { AS.ton('fehler'); AS.hinweis('Das Bild konnte nicht gelesen werden.'); }); };
      main.onkeydown = e => { if (e.target.id === 'schnell' && e.key === 'Enter') schnellSpeichern(e.target); if (e.target.id === 'schnell' && e.key === 'Escape') { e.target.value = ''; vorschau(''); st.pop = null; popZeigen(); } };
      wischen(main);
      if (!main._langerDruck) { main._langerDruck = true; langerDruck(main); }
    },
    neu: ['erinnerungen', 'termine', 'aufgaben', 'alles'],
    status: st
  };
})();
