/* Seite: Studio
   Teil 1: Aussehen (Looks, Akzent, Glas, Ecken, Überschriften, Live-Vorschau), Hintergründe pro Seite,
   Widgets pro Gerät, Seiten anordnen und ausblenden · dazu Profil, Töne, Claude, Daten.
   Teil 2: Figur und Stimme (OpenAI), Bibliotheken, Benachrichtigungen, Bedienung, Konto und Sync. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const A = () => S.d.aussehen;
  const st = { main: null, bereich: null, geraet: null, hgSeite: 'heute' };
  const BEREICHE = [
    { gruppe: 'Gestaltung', liste: [['aussehen', 'Aussehen', 'palette', 'Looks, Farbe, Glas, Schrift'], ['hintergruende', 'Hintergründe', 'image', 'Pro Seite, eigene Fotos'], ['widgets', 'Widgets', 'squares-four', 'PC, Tablet und Handy getrennt'], ['seiten', 'Seiten', 'list', 'Reihenfolge, ein- und ausblenden'], ['bibliotheken', 'Bibliotheken', 'books', 'Schriften und Symbole']] },
    { gruppe: 'Nox', liste: [['figur', 'Nox und Stimme', 'user-sound', 'Assistent, Kern, Stimme']] },
    { gruppe: 'Allgemein', liste: [['profil', 'Profil', 'user', 'Name und Begrüßung'], ['mitteilungen', 'Benachrichtigungen', 'bell', 'Termine, Aufgaben, Geburtstage'], ['bedienung', 'Bedienung', 'hand-pointing', 'Tastenkürzel, Wischen'], ['toene', 'Töne und Bewegung', 'speaker-high', 'Klicks, weniger Bewegung'], ['kategorien', 'Kategorien', 'tag', 'Farben und Symbole'], ['claude', 'Gehirn von Nox', 'sparkle', 'Claude oder OpenAI, Budget'], ['konto', 'Konto und Sync', 'cloud', 'Alle Geräte, Speicher'], ['daten', 'Daten', 'download-simple', 'Sichern, einspielen, zurücksetzen']] }
  ];
  const ALLE = BEREICHE.flatMap(g => g.liste);
  const handy = () => innerWidth <= 760;
  const speichern = (fn, b = 'aussehen-still') => S.aendern(d => fn(d), b);

  /* ---------- Gerüst: Liste links, Bereich rechts ---------- */
  function render() {
    if (!st.bereich && !handy()) st.bereich = 'aussehen';
    st.main.innerHTML = `<header class="kopf"><h1 class="disp">Studio</h1><div class="datum">Gestaltung und Einstellungen</div></header>
      <div class="stu ${handy() && st.bereich ? 'offen' : ''}"><nav class="glas stu-nav">${BEREICHE.map((g, gi) => `<div class="stu-g">${g.gruppe}</div>${g.liste.map(([id, n, ic, info]) => `<button class="stu-it ${st.bereich === id ? 'an' : ''} ${g.gruppe.startsWith('Kommt') ? 'stu-bald' : ''}" data-bereich="${id}">${AS.glasIcon(ic, ['#B57BFF', '#2EC5D3', '#4D8DFF', '#8C9BB5', '#8C9BB5'][gi] || '#8C9BB5', 'klein')}<span><b>${n}</b><small>${info}</small></span>${AS.i('caret-right')}</button>`).join('')}`).join('')}</nav>
      <section class="stu-pane" id="stu-pane">${st.bereich ? pane(st.bereich) : ''}</section></div>`;
    nachZeichnen();
  }
  function wechseln(id) {
    if (id === st.bereich && !handy()) return;
    const alt = st.bereich, p = AS.$('#stu-pane', st.main), box = AS.$('.stu', st.main);
    st.bereich = id; AS.ton('klick');
    AS.$$('[data-bereich]', st.main).forEach(b => b.classList.toggle('an', b.dataset.bereich === id));
    const neu = () => { p.innerHTML = pane(id); nachZeichnen(); p.scrollTop = 0; };
    if (handy()) { neu(); box.classList.add('offen'); if (tempo() === 1) p.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 380, easing: WEICH }); window.scrollTo(0, 0); return; }
    if (tempo() < 1 || !alt) { neu(); return; }
    const ia = ALLE.findIndex(x => x[0] === alt), ib = ALLE.findIndex(x => x[0] === id), r = ib > ia ? 1 : -1;
    p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-14 * r}px)` }], { duration: 140, easing: 'ease-in' }).onfinish = () => {
      neu(); p.animate([{ opacity: 0, transform: `translateX(36px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: WEICH });
    };
  }
  function zurueck() {
    const p = AS.$('#stu-pane', st.main), box = AS.$('.stu', st.main); AS.ton('zu');
    const fertig = () => { st.bereich = null; box.classList.remove('offen'); p.innerHTML = ''; AS.$$('[data-bereich]', st.main).forEach(b => b.classList.remove('an')); };
    if (tempo() === 1) p.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 300, easing: 'ease-in' }).onfinish = fertig; else fertig();
  }
  const kopf = (t, info) => `<div class="stp-k">${handy() ? `<button class="rund" data-zurueck title="Zurück">${AS.i('caret-left')}</button>` : ''}<div><h2 class="disp">${t}</h2>${info ? `<p class="mini">${info}</p>` : ''}</div></div>`;
  function pane(id) {
    switch (id) {
      case 'aussehen': return pAussehen();
      case 'hintergruende': return pHintergruende();
      case 'widgets': return pWidgets();
      case 'seiten': return pSeiten();
      case 'profil': return pProfil();
      case 'toene': return pToene();
      case 'claude': return pClaude();
      case 'kategorien': return pKategorien();
      case 'daten': return pDaten();
      case 'figur': return pFigur();
      case 'bibliotheken': return pBibliotheken();
      case 'mitteilungen': return pMitteilungen();
      case 'bedienung': return pBedienung();
      case 'konto': return pKonto();
      default: { const b = ALLE.find(x => x[0] === id); return kopf(b[1]) + `<div class="glas stp-k2 bald-k">${AS.i(b[2])}<h3>Kommt in Teil 2</h3><p>${{ figur: 'Deine Figur mit den 8 Posen, die passend zur Situation wechselt, und die Stimme über OpenAI. Hier wählst du Stimme, Tempo und wann die Figur spricht.', bibliotheken: 'Eigene Schriften und Symbole hochladen und für Überschriften, Seiten und Widgets verwenden.', mitteilungen: 'Erinnerungen für Termine, Aufgaben und Geburtstage als Push auf Sperrbildschirm, iPhone und iPad.', konto: 'Anmeldung mit Supabase, damit PC, Tablet und Handy dieselben Daten haben.' }[id]}</p></div>`; }
    }
  }
  function nachZeichnen() {
    if (st.bereich === 'widgets') widgetsZiehen();
    if (st.bereich === 'seiten') seitenZiehen();
    if (st.bereich === 'mitteilungen') setTimeout(() => banner(), 250);
    if (st.bereich === 'konto') setTimeout(() => syncZeigen(), 300);
    if (st.bereich !== 'figur') AS.sprechenStopp && AS.sprechenStopp();
  }

  /* ---------- Aussehen ---------- */
  function miniApp() {
    return `<div class="mapp" id="mapp"><div class="mapp-hg" style="background:${AS.lookVerlauf(AS.look(), true)}"></div>
      <div class="mapp-sb glas">${['sun', 'calendar-blank', 'check-square', 'note-pencil', 'soccer-ball'].map((ic, i) => `<span class="${i ? '' : 'an'}">${AS.i(ic)}</span>`).join('')}</div>
      <div class="mapp-in"><div class="mapp-kopf"><b class="disp">Heute</b><span>Samstag</span></div>
        <div class="mapp-r"><div class="glas mapp-k gross"><small>Termine heute</small><i></i><i class="k"></i></div><div class="glas mapp-k"><small>Aufgaben</small><span class="mapp-hak"></span><span class="mapp-hak an"></span></div></div>
        <div class="mapp-r"><div class="glas mapp-k"><small>Getränke</small><b class="disp">3</b></div><div class="glas mapp-k"><small>Geburtstag</small><b class="disp akz">2</b></div><div class="mapp-btn">Neu</div></div></div></div>`;
  }
  function pAussehen() {
    const a = A(), l = AS.look(), akz = a.akzent || l.akzent;
    const regler = (id, label, min, max, wert, einheit) => `<div class="feld rg-z"><label>${label} <b id="w-${id}">${wert}${einheit}</b></label><div class="rg"><input type="range" data-regler="${id}" min="${min}" max="${max}" value="${wert}" style="--f:var(--akzent);--p:${(wert - min) / (max - min) * 100}%"></div></div>`;
    return kopf('Aussehen', 'Änderungen siehst du sofort in der Vorschau und in der ganzen App.') + `
      <div class="glas stp-k2 vorschau-k">${miniApp()}</div>
      <div class="glas stp-k2"><h3>${AS.i('layout')}Stil</h3><div class="stl-l">${AS.STILE.map(x => `<button class="stl ${(a.stil || 'standard') === x.id ? 'an' : ''}" data-stil="${x.id}"><span class="stl-v stl-v-${x.id}"><b>${x.id === 'planer' ? 'DEZ 16' : x.id === 'himmel' ? 'Guten Abend' : 'Heute'}</b><i></i><i></i></span><b>${x.name}</b><small>${x.info}</small></button>`).join('')}</div><p class="mini" style="margin:10px 0 0">Jeder Stil steckt in eigenen Dateien. Standard bleibt immer, wie er ist. Alle Widgets funktionieren in jedem Stil.</p></div>
      ${modusKarte(a)}
      <div class="glas stp-k2"><h3>${AS.i('swatches')}Looks</h3><div class="looks">${AS.LOOKS.map(x => `<button class="lk ${x.id === a.look ? 'an' : ''}" data-look="${x.id}" style="--c:${x.akzent}"><span class="lk-f" style="background:${AS.lookVerlauf(x, true)}"><i></i><i></i><i></i></span><b>${x.name}</b></button>`).join('')}</div></div>
      ${AS.raumKarte ? AS.raumKarte() : ''}${wnKarte()}${AS.inselKarte ? AS.inselKarte() : ''}
      <div class="glas stp-k2"><h3>${AS.i('paint-brush')}Akzentfarbe</h3><div class="farben akz-f">${[l.akzent, ...AS.AKZENTE.filter(f => f !== l.akzent)].map((f, i) => `<button data-akz="${i ? f : ''}" class="${(i ? f === a.akzent : !a.akzent) ? 'an' : ''}" style="background:${f}" title="${i ? f : 'Farbe vom Look'}"></button>`).join('')}</div><button class="btn klein stl-rad-k" data-aktion="farbrad">${AS.i('palette')}Eigene Farbe mit dem Farbrad</button><div id="stl-rad" class="stl-rad" hidden></div><p class="mini" style="margin:10px 0 0">Die erste Farbe gehört zum Look und wechselt mit ihm.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('drop-half-bottom')}Glas und Ecken</h3>
        ${regler('blur', 'Unschärfe hinter dem Glas', 8, 48, a.blur, ' px')}${regler('milch', 'Milchigkeit', 3, 20, a.milch, ' %')}${regler('ecken', 'Ecken', 12, 34, a.ecken, ' px')}</div>
      <div class="glas stp-k2"><h3>${AS.i('text-aa')}Überschriften</h3><div class="schriften">${AS.SCHRIFTEN.map(x => `<button class="sk ${a.schrift === x.id ? 'an' : ''}" data-schrift="${x.id}"><b class="disp sk-${x.id}">Heute</b><small>${x.info}</small></button>`).join('')}</div><p class="mini" style="margin:10px 0 0">Eigene Schriften hochladen kommt mit den Bibliotheken in Teil 2.</p></div>
      <div class="stp-fuss"><button class="btn" data-a-reset>${AS.i('arrow-counter-clockwise')}Aussehen zurücksetzen</button></div>`;
  }
  function modusKarte(a) {
    const m = a.modus || 'dunkel', so = AS.sonne(), jetzt = AS.modusJetzt();
    const info = m === 'geraet' ? `Folgt der Einstellung von iPhone, iPad oder Windows, gerade ${jetzt === 'hell' ? 'hell' : 'dunkel'}.`
      : m === 'tageszeit' ? `Hell von ${so.aufText} bis ${so.unterText} Uhr (Sonne über Magdeburg), sonst dunkel. Gerade ${jetzt === 'hell' ? 'hell' : 'dunkel'}.`
      : m === 'hell' ? 'Immer hell. Hintergrundbilder bekommen einen hellen Schleier.' : 'Immer dunkel, wie bisher.';
    return `<div class="glas stp-k2"><h3>${AS.i(jetzt === 'hell' ? 'sun' : 'moon')}Hell und Dunkel</h3>
      <div class="umsch glas mod-w" role="radiogroup" aria-label="Hell und Dunkel">${AS.MODI.map(x => `<button role="radio" aria-checked="${m === x.id}" class="${m === x.id ? 'an' : ''}" data-modus="${x.id}">${AS.i(x.icon)}<span>${x.name}</span></button>`).join('')}</div>
      <p class="mini mod-info" style="margin:10px 0 0">${info} Gilt für alle Stile: Standard, Planer (Papierweiß) und Himmel (Taghimmel).</p></div>`;
  }
  function wnKarte() {
    const w = S.d.einstellungen.weihnachten || {}, seg = (feld, opts) => `<div class="umsch">${opts.map(([v, n]) => `<button class="${(w[feld] || opts[0][0]) === v ? 'an' : ''}" data-wn="${feld}" data-wert="${v}">${n}</button>`).join('')}</div>`;
    const an = AS.weihnachten && AS.weihnachten.aktiv();
    return `<div class="glas stp-k2"><h3>${AS.i('star')}Weihnachtsmodus<span class="mini" style="margin-left:auto">${an ? 'gerade an' : 'gerade aus'}</span></h3>
      <p class="mini" style="margin:0 0 12px">Ein warmes Wohnzimmer mit Kamin, Lichterketten und Schnee hinter der App. Automatisch läuft er vom 1. Dezember bis 6. Januar.</p>
      <div class="feld"><label>Modus</label>${seg('modus', [['auto', 'Automatisch'], ['an', 'Immer an'], ['aus', 'Aus']])}</div>
      <div class="feld"><label>Akzentfarbe im Weihnachtsmodus</label>${seg('akzent', [['gold', 'Gold'], ['eigen', 'Meine Farbe']])}</div>
      <div class="feld"><label>Ausschnitt am Handy</label>${seg('ausschnitt', [['baum', 'Baum'], ['kamin', 'Kamin']])}</div></div>`;
  }
  function lookWechseln(id, knopf) {
    if (A().look === id) return;
    const anwenden = () => { speichern(d => { d.aussehen.look = id; }); AS.aussehenAnwenden(); const m = AS.$('.mapp-hg', st.main); if (m) m.style.background = AS.lookVerlauf(AS.look(), true); AS.$$('[data-look]', st.main).forEach(b => b.classList.toggle('an', b.dataset.look === id)); const af = AS.$('.akz-f', st.main); if (af) { const l = AS.look(); af.innerHTML = [l.akzent, ...AS.AKZENTE.filter(f => f !== l.akzent)].map((f, i) => `<button data-akz="${i ? f : ''}" class="${(i ? f === A().akzent : !A().akzent) ? 'an' : ''}" style="background:${f}"></button>`).join(''); } };
    AS.ton('erledigt');
    const r = knopf.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (document.startViewTransition && tempo() === 1) {
      const vt = document.startViewTransition(anwenden); [vt.ready, vt.finished].forEach(pr => pr && pr.catch(() => { }));
      vt.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
    } else anwenden();
  }

  /* ---------- Hintergründe ---------- */
  function seitenListe() { return [...AS.navSortiert().flatMap(g => g.seiten), ...AS.UNTEN]; }
  function hgCss(c) {
    if (c.typ === 'foto') { const u = AS.dateiBild(c.bild); return u ? `url(${u}) center/cover` : AS.lookVerlauf(AS.look(), true); }
    if (c.typ === 'farbe') return `radial-gradient(400px 260px at 70% -10%,${c.farbe}66,transparent 60%),linear-gradient(160deg,${c.farbe}2a,#05080f 70%)`;
    return AS.lookVerlauf(AS.look(), true);
  }
  function hgVorschau(id) {
    const s = seitenListe().find(x => x[0] === id) || ['heute', 'Heute'], c = AS.hgFuer(id);
    return `<div class="hgv-bild ${c.typ === 'foto' ? 'foto' : ''}" style="background:${hgCss(c)};--b:${c.typ === 'foto' ? (c.blur || 0) / 3 : 0}px;--d:${c.typ === 'foto' ? (c.dunkel ?? 45) / 100 : 0}"></div><div class="hgv-in"><b class="disp">${AS.esc(s[1])}</b><span class="glas"></span><span class="glas"></span><span class="glas k"></span></div>`;
  }
  function hgEditor(id) {
    const h = A().hg, eigen = id === '_standard' ? h.standard : (h.seiten[id] || { typ: 'standard' }), typ = eigen.typ;
    const optionen = id === '_standard' ? [['look', 'Look-Verlauf'], ['farbe', 'Farbe'], ['foto', 'Eigenes Foto']] : [['standard', 'Wie Standard'], ['look', 'Look-Verlauf'], ['farbe', 'Farbe'], ['foto', 'Eigenes Foto']];
    return `<div class="chips hg-typ">${optionen.map(([t, n]) => `<button class="chip ${typ === t ? 'an' : ''}" data-hgtyp="${t}">${n}</button>`).join('')}</div>
      ${typ === 'farbe' ? `<div class="farben" style="margin-top:12px">${AS.AKZENTE.map(f => `<button data-hgf="${f}" class="${eigen.farbe === f ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div>` : ''}
      ${typ === 'foto' ? `<div class="hg-foto-e"><label class="btn klein">${AS.i('upload-simple')}${eigen.bild ? 'Anderes Foto' : 'Foto auswählen'}<input type="file" accept="image/*" id="hg-datei" hidden></label>
        ${eigen.bild ? `<div class="feld rg-z"><label>Unschärfe <b id="w-hgblur">${eigen.blur || 0} px</b></label><div class="rg"><input type="range" data-hgr="blur" min="0" max="20" value="${eigen.blur || 0}" style="--f:var(--akzent);--p:${(eigen.blur || 0) / 20 * 100}%"></div></div>
        <div class="feld rg-z"><label>Abdunkeln <b id="w-hgdunkel">${eigen.dunkel ?? 45} %</b></label><div class="rg"><input type="range" data-hgr="dunkel" min="10" max="85" value="${eigen.dunkel ?? 45}" style="--f:var(--akzent);--p:${((eigen.dunkel ?? 45) - 10) / 75 * 100}%"></div></div>` : '<p class="mini">Am besten ein ruhiges Foto im Querformat. Es wird verkleinert und nur auf diesem Gerät gespeichert, bis die Cloud angebunden ist.</p>'}</div>` : ''}`;
  }
  function pHintergruende() {
    const id = st.hgSeite, liste = seitenListe(), name = id === '_standard' ? 'Standard für alle Seiten' : (liste.find(x => x[0] === id) || [0, 'Heute'])[1];
    return kopf('Hintergründe', 'Jede Seite kann einen eigenen Hintergrund haben. Fahr über eine Seite für die Vorschau.') + `
      <div class="glas stp-k2 hgv-k"><div class="hgv" id="hgv">${hgVorschau(id === '_standard' ? 'heute' : id)}</div></div>
      <div class="glas stp-k2"><h3>${AS.i('image')}${AS.esc(name)}</h3><div id="hg-ed">${hgEditor(id)}</div></div>
      <div class="glas stp-k2"><h3>${AS.i('squares-four')}Seiten</h3><div class="hg-kacheln"><button class="hgk ${id === '_standard' ? 'an' : ''}" data-hgs="_standard"><span class="hgk-b" style="background:${hgCss(A().hg.standard)}"></span><b>Standard</b></button>${liste.map(([sid, n]) => { const eigen = A().hg.seiten[sid] && A().hg.seiten[sid].typ !== 'standard'; return `<button class="hgk ${id === sid ? 'an' : ''}" data-hgs="${sid}"><span class="hgk-b" style="background:${hgCss(AS.hgFuer(sid))}">${eigen ? '<i></i>' : ''}</span><b>${AS.esc(n)}</b></button>`; }).join('')}</div></div>`;
  }
  function hgAktualisieren(foto) {
    const id = st.hgSeite, v = AS.$('#hgv', st.main);
    AS.$('#hg-ed', st.main).innerHTML = hgEditor(id);
    v.innerHTML = hgVorschau(id === '_standard' ? 'heute' : id);
    AS.$$('[data-hgs]', st.main).forEach(k => { const sid = k.dataset.hgs, c = sid === '_standard' ? A().hg.standard : AS.hgFuer(sid), eigen = sid !== '_standard' && A().hg.seiten[sid] && A().hg.seiten[sid].typ !== 'standard'; AS.$('.hgk-b', k).style.background = hgCss(c); AS.$('.hgk-b', k).innerHTML = eigen ? '<i></i>' : ''; });
    AS.hintergrund(AS.aktiveSeite || 'studio');
    if (foto && tempo() === 1) { const b = AS.$('.hgv-bild', v); b.animate([{ filter: 'blur(26px) brightness(1.4)', transform: 'scale(1.12)' }, { filter: 'blur(0px)', transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  }
  function hgSetzen(fn, foto) { speichern(d => { const h = d.aussehen.hg; if (st.hgSeite === '_standard') fn(h.standard, h, true); else { h.seiten[st.hgSeite] = h.seiten[st.hgSeite] || { typ: 'standard' }; fn(h.seiten[st.hgSeite], h, false); } }); hgAktualisieren(foto); }

  /* ---------- Widgets pro Gerät ---------- */
  const GERAETE = [['pc', 'PC', 'desktop', 3], ['tablet', 'Tablet', 'device-tablet', 2], ['handy', 'Handy', 'device-mobile', 1]];
  function rahmenInhalt(g) {
    const sp = GERAETE.find(x => x[0] === g)[3], W = AS.WIDGETS || {}, l = (S.d.widgets[g] || []).filter(id => W[id]);
    return l.map(id => { const w = W[id], br = Math.min(w.w || 1, sp), ho = g === 'handy' ? (w.m ? 1 : (w.h || 1)) : (w.h || 1); return `<div class="wk ${ho === 1 ? 'flach' : ''}" data-w="${id}" style="grid-column:span ${br};grid-row:span ${ho}">${AS.i(w.icon)}<span>${w.name}</span><button class="wk-x" data-w-weg="${id}" title="Ausblenden">${AS.i('x')}</button></div>`; }).join('') || '<p class="mini" style="grid-column:1/-1;text-align:center;align-self:center">Keine Widgets. Füg unten welche hinzu.</p>';
  }
  function fehlend(g) { const W = AS.WIDGETS || {}; return Object.keys(W).filter(id => !(S.d.widgets[g] || []).includes(id)); }
  function pWidgets() {
    const g = st.geraet || AS.geraet(); st.geraet = g;
    return kopf('Widgets', 'Jedes Gerät hat seine eigene Anordnung auf „Heute“. Ziehen zum Verschieben.') + `
      <div class="glas stp-k2 wg-studio"><div class="umsch glas gr-umsch">${GERAETE.map(([id, n, ic]) => `<button class="${g === id ? 'an' : ''}" data-geraet="${id}">${AS.i(ic)}&nbsp;${n}</button>`).join('')}</div>
        <div class="gr-buehne"><div class="gr-rahmen ${g}" id="gr-rahmen"><div class="gr-raster" id="gr-raster" style="--sp:${GERAETE.find(x => x[0] === g)[3]}">${rahmenInhalt(g)}</div></div></div>
        <div class="gr-fehlt"><span class="mini">Ausgeblendet</span><div class="chips" id="gr-fehlt">${fehlend(g).map(id => `<button class="chip" data-w-neu="${id}">${AS.i('plus')}${AS.WIDGETS[id].name}</button>`).join('') || '<span class="mini">Alle Widgets sind sichtbar.</span>'}</div></div>
        <p class="mini" style="margin:12px 0 0">Gerade benutzt du: ${GERAETE.find(x => x[0] === AS.geraet())[1]}. Änderungen für andere Geräte siehst du, sobald du die App dort öffnest (mit Sync automatisch).</p></div>`;
  }
  function rasterFlip(fn) {
    const r = AS.$('#gr-raster', st.main), v = {}; AS.$$('[data-w]', r).forEach(el => v[el.dataset.w] = el.getBoundingClientRect());
    fn(); if (tempo() < 1) return;
    AS.$$('[data-w]', AS.$('#gr-raster', st.main)).forEach(el => { if (el.classList.contains('hebt')) return; const a = v[el.dataset.w], n = el.getBoundingClientRect(); if (a) el.animate([{ transform: `translate(${a.left - n.left}px,${a.top - n.top}px) scale(${a.width / n.width},${a.height / n.height})` }, { transform: 'none' }], { duration: 480, easing: WEICH }); else el.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: FEDER }); });
  }
  function geraetWechseln(g) {
    if (g === st.geraet) return;
    const rah = AS.$('#gr-rahmen', st.main), alt = rah.getBoundingClientRect(); st.geraet = g; AS.ton('klick');
    AS.$$('[data-geraet]', st.main).forEach(b => b.classList.toggle('an', b.dataset.geraet === g));
    rasterFlip(() => { rah.className = 'gr-rahmen ' + g; const r = AS.$('#gr-raster', st.main); r.style.setProperty('--sp', GERAETE.find(x => x[0] === g)[3]); r.innerHTML = rahmenInhalt(g); });
    const neu = rah.getBoundingClientRect();
    if (tempo() === 1) rah.animate([{ width: alt.width + 'px', height: alt.height + 'px' }, { width: neu.width + 'px', height: neu.height + 'px' }], { duration: 520, easing: WEICH });
    AS.$('#gr-fehlt', st.main).innerHTML = fehlend(g).map(id => `<button class="chip" data-w-neu="${id}">${AS.i('plus')}${AS.WIDGETS[id].name}</button>`).join('') || '<span class="mini">Alle Widgets sind sichtbar.</span>';
    widgetsZiehen();
  }
  function widgetsSpeichern(liste, neuZeichnen) {
    S.aendern(d => d.widgets[st.geraet] = liste, 'widgets-still');
    if (neuZeichnen) { rasterFlip(() => AS.$('#gr-raster', st.main).innerHTML = rahmenInhalt(st.geraet)); AS.$('#gr-fehlt', st.main).innerHTML = fehlend(st.geraet).map(id => `<button class="chip" data-w-neu="${id}">${AS.i('plus')}${AS.WIDGETS[id].name}</button>`).join('') || '<span class="mini">Alle Widgets sind sichtbar.</span>'; }
  }
  let sperre = false;
  function widgetsZiehen() {
    const r = AS.$('#gr-raster', st.main); if (!r) return;
    let z = null;
    r.onpointerdown = e => { const k = e.target.closest('.wk'); if (!k || e.target.closest('.wk-x') || e.button > 0) return; z = { k, x: e.clientX, y: e.clientY, aktiv: false }; };
    r.onpointermove = e => {
      if (!z) return;
      if (!z.aktiv) { if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 6) return; z.aktiv = true; z.k.classList.add('hebt'); document.body.classList.add('zieht-gerade'); try { r.setPointerCapture(e.pointerId); } catch (x) { } AS.ton('klick'); const b = z.k.getBoundingClientRect(); z.gx = e.clientX - b.left; z.gy = e.clientY - b.top; }
      const setzen = () => { const b = z.k.getBoundingClientRect(), t = new DOMMatrix(getComputedStyle(z.k).transform); const bx = b.left - t.m41, by = b.top - t.m42; z.k.style.transform = `translate(${e.clientX - z.gx - bx}px,${e.clientY - z.gy - by}px) scale(1.06)`; };
      setzen();
      const unter = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('wk') && x !== z.k);
      if (unter) {
        const kinder = AS.$$('.wk', r), von = kinder.indexOf(z.k), nach = kinder.indexOf(unter);
        const v = {}; kinder.forEach(el => { if (el !== z.k) v[el.dataset.w] = el.getBoundingClientRect(); });
        if (nach > von) unter.after(z.k); else unter.before(z.k);
        setzen();
        if (tempo() === 1) AS.$$('.wk', r).forEach(el => { if (el === z.k) return; const a = v[el.dataset.w], n = el.getBoundingClientRect(); if (a && (a.left !== n.left || a.top !== n.top)) el.animate([{ transform: `translate(${a.left - n.left}px,${a.top - n.top}px)` }, { transform: 'none' }], { duration: 300, easing: WEICH }); });
      }
    };
    r.onpointerup = r.onpointercancel = () => {
      if (!z) return; const zz = z; z = null; if (!zz.aktiv) return;
      document.body.classList.remove('zieht-gerade'); sperre = true; setTimeout(() => sperre = false, 0);
      const t = zz.k.style.transform; zz.k.classList.remove('hebt'); zz.k.style.transform = '';
      if (tempo() === 1) zz.k.animate([{ transform: t }, { transform: 'none' }], { duration: 260, easing: WEICH });
      widgetsSpeichern(AS.$$('.wk', r).map(el => el.dataset.w), false); AS.ton('erledigt');
    };
  }

  /* ---------- Seiten anordnen ---------- */
  function pSeiten() {
    const aus = S.d.seiten.aus;
    return kopf('Seiten', 'Zieh Seiten an einen neuen Platz. Die Seitenleiste ändert sich sofort mit.') + AS.navSortiert().filter(g => !g.plus).map(g => {
      const l = [...g.seiten].sort((a, b) => aus.includes(a[0]) - aus.includes(b[0]));
      return `<div class="glas stp-k2"><h3>${g.gruppe}</h3><div class="sl" data-gruppe="${g.gruppe}">${l.map(([id, n, ic]) => `<div class="sl-z ${aus.includes(id) ? 'aus' : ''}" data-sl="${id}"><span class="sl-g">${AS.i('dots-six-vertical')}</span>${AS.i(ic)}<b>${n}</b><button class="rund" data-sl-aus="${id}" ${id === 'heute' ? 'disabled title="Heute bleibt immer sichtbar"' : `title="${aus.includes(id) ? 'Einblenden' : 'Ausblenden'}"`}>${AS.i(aus.includes(id) ? 'eye-slash' : 'eye')}</button></div>`).join('')}</div></div>`;
    }).join('') + `<p class="mini" style="padding:0 6px">Eigene Seiten baust du bald mit dem Baukasten. Ausgeblendete Seiten erreichst du weiter über das Studio.</p>`;
  }
  function seitenSpeichern(gruppe) {
    const box = AS.$(`.sl[data-gruppe="${gruppe}"]`, st.main), ids = AS.$$('.sl-z', box).map(z => z.dataset.sl);
    S.aendern(d => d.seiten.reihenfolge[gruppe] = ids, 'seiten-still');
    const sb = AS.$('.sb'); if (sb && tempo() === 1) AS.$$('.sb-it', sb).forEach((b, i) => b.animate([{ opacity: .4, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 18, easing: WEICH }));
  }
  function seitenZiehen() {
    AS.$$('.sl', st.main).forEach(box => {
      let z = null;
      box.onpointerdown = e => { const g = e.target.closest('.sl-g'), zeile = e.target.closest('.sl-z'); if (!zeile || e.target.closest('button') || e.button > 0) return; if (!g && e.pointerType === 'touch') return; z = { zeile, y: e.clientY, aktiv: false }; };
      box.onpointermove = e => {
        if (!z) return;
        if (!z.aktiv) { if (Math.abs(e.clientY - z.y) < 5) return; z.aktiv = true; z.zeile.classList.add('hebt'); document.body.classList.add('zieht-gerade'); try { box.setPointerCapture(e.pointerId); } catch (x) { } z.start = z.zeile.getBoundingClientRect().top; z.gy = e.clientY - z.start; AS.ton('klick'); }
        const setzen = () => { const basis = z.zeile.getBoundingClientRect().top - (new DOMMatrix(getComputedStyle(z.zeile).transform)).m42; z.zeile.style.transform = `translateY(${e.clientY - z.gy - basis}px) scale(1.02)`; };
        setzen();
        const andere = AS.$$('.sl-z', box).filter(x => x !== z.zeile && !x.classList.contains('aus'));
        const ziel = andere.find(x => { const r = x.getBoundingClientRect(); return e.clientY > r.top && e.clientY < r.bottom; });
        if (ziel) {
          const v = {}; andere.forEach(x => v[x.dataset.sl] = x.getBoundingClientRect().top);
          const r = ziel.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) ziel.before(z.zeile); else ziel.after(z.zeile);
          setzen();
          if (tempo() === 1) andere.forEach(x => { const d = v[x.dataset.sl] - x.getBoundingClientRect().top; if (Math.abs(d) > 1) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 260, easing: WEICH }); });
          const ids = AS.$$('.sl-z', box).map(x => x.dataset.sl); S.d.seiten.reihenfolge[box.dataset.gruppe] = ids; AS.store.melden('seiten-still');
        }
      };
      box.onpointerup = box.onpointercancel = () => {
        if (!z) return; const zz = z; z = null; if (!zz.aktiv) return;
        document.body.classList.remove('zieht-gerade'); sperre = true; setTimeout(() => sperre = false, 0);
        const t = zz.zeile.style.transform; zz.zeile.classList.remove('hebt'); zz.zeile.style.transform = '';
        if (tempo() === 1) zz.zeile.animate([{ transform: t }, { transform: 'none' }], { duration: 220, easing: WEICH });
        seitenSpeichern(box.dataset.gruppe); AS.ton('erledigt');
      };
    });
  }
  function seiteUmschalten(id) {
    const zeile = AS.$(`[data-sl="${id}"]`, st.main), box = zeile.closest('.sl'), aus = !S.d.seiten.aus.includes(id);
    const v = {}; AS.$$('.sl-z', box).forEach(x => v[x.dataset.sl] = x.getBoundingClientRect().top);
    S.aendern(d => { d.seiten.aus = aus ? [...d.seiten.aus, id] : d.seiten.aus.filter(x => x !== id); }, 'seiten-still');
    zeile.classList.toggle('aus', aus); AS.$('[data-sl-aus]', zeile).innerHTML = AS.i(aus ? 'eye-slash' : 'eye');
    const l = AS.$$('.sl-z', box); l.filter(x => !x.classList.contains('aus')).concat(l.filter(x => x.classList.contains('aus'))).forEach(x => box.appendChild(x));
    if (tempo() === 1) AS.$$('.sl-z', box).forEach(x => { const d = v[x.dataset.sl] - x.getBoundingClientRect().top; if (Math.abs(d) > 1) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: WEICH }); });
    AS.ton(aus ? 'zu' : 'auf');
    const sb = AS.$(`.sb [data-geh="${id}"]`); if (sb && !aus && tempo() === 1) sb.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: FEDER });
  }

  /* ---------- Figur und Stimme ---------- */
  const E = () => S.d.einstellungen;
  function welle() { return `<div class="fb-welle" id="fb-welle">${Array.from({ length: 18 }, () => '<i></i>').join('')}</div>`; }
  const KZ_NAME = { ruhig: 'Ruhig', hoert: 'Hört zu', denkt: 'Denkt', spricht: 'Spricht' };
  const KZ_TEXT = { ruhig: 'Ringe drehen langsam, der Kern atmet', hoert: 'Ringe ziehen sich zusammen, der Kern folgt deiner Stimme', denkt: 'Innere Ringe drehen schnell gegeneinander', spricht: 'Kern und Segmente pulsieren mit der Stimme' };
  function kernMontieren() { const el = AS.$('#fb-kern', st.main); if (!el || el.firstChild) return; const k = AS.kern(el, { zustand: () => el.classList.contains('spricht') ? 'spricht' : (st.kz || 'ruhig'), pegel: () => st.kzPegel || 0 }); k.hochfahren(); }
  function pFigur() {
    setTimeout(kernMontieren, 0);
    const f = E().figur, v = E().stimme, ogh = AS.guthaben ? AS.guthaben.stand('openai') : null;
    const nx = S.d.nox;
    return kopf('Nox und Stimme', 'Nox begleitet dich als leuchtender Kern durch die App. Die Stimme kommt von OpenAI, das Verstehen von Claude.') + `
      <div class="glas stp-k2 fig-buehne kern-buehne ${f.an ? '' : 'aus'}"><div class="fb-licht"></div><div class="fb-kern" id="fb-kern"></div>${welle()}<div class="fb-info"><b>Nox-Kern</b><small id="fb-moment">${KZ_TEXT[st.kz || 'ruhig']}</small></div>
        <div class="seg kern-zst">${Object.keys(KZ_TEXT).map(z => `<button class="${(st.kz || 'ruhig') === z ? 'an' : ''}" data-kzst="${z}">${KZ_NAME[z]}</button>`).join('')}</div></div>
      <div class="glas stp-k2"><h3>${AS.i('sparkle')}Nox, dein Assistent</h3>
        ${[['meldet', 'Meldet sich von selbst (Geburtstag ohne Geschenk, Test morgen, Kündigungsfrist …)'], ['briefing', 'Morgens beim ersten Öffnen das Briefing vorlesen'], ['woche', 'Montags mit Wochenüberblick'], ['muster', 'Fehlende wiederkehrende Termine erkennen und nachfragen'], ['vorlesen', 'Antworten laut vorlesen'], ['text', 'Text zu Nox anzeigen (sonst nur Sprache, Text per Klick auf Nox)'], ['openaiHoeren', 'Spracherkennung über OpenAI (genauer, auch auf iPhone und iPad)'], ['weckwort', '„Hey Nox“ hören, solange die App offen ist']].map(([k, t]) => `<div class="st-zeile"><span class="l">${t}</span><button class="schalter ${nx[k] ? 'an' : ''}" data-noxs="${k}" aria-label="${t}"></button></div>`).join('')}
        <div class="st-zeile"><span class="l">Nox ausblenden (kommt nur noch für Erinnerungen)</span><button class="schalter ${nx.versteckt ? 'an' : ''}" data-noxs="versteckt" aria-label="Nox ausblenden"></button></div>
        <div class="fb-ab"><button class="btn klein" data-noxt="briefing">${AS.i('clipboard-text')}Briefing jetzt</button><button class="btn klein" data-noxt="erinnerung">${AS.i('bell-ringing')}Erinnerung testen</button><button class="btn klein" data-noxt="reden">${AS.i('microphone')}Mit Nox reden</button></div>
        <p class="mini" style="margin:10px 0 0;line-height:1.6">Eintragen, Navigieren, Einkauf und Abhaken versteht Nox auch ohne Claude. Für freie Gespräche und schwierige Sätze braucht er den Claude-Schlüssel (Bereich Claude). „Hey Nox“ klappt am Laptop gut, auf iPhone und iPad ist das Mikrofon in Web-Apps eingeschränkt, dort nimmst du den Knopf.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('books')}Das hat sich Nox gemerkt <span class="mini" style="margin-left:6px">${nx.gedaechtnis.length}</span></h3><div class="gd-l" id="nox-gd">${gedaechtnisHtml()}</div>
        <p class="mini" style="margin:10px 0 0">Unwichtiges vergisst Nox nach 90 Tagen. Mit dem Stern bleibt es dauerhaft. Du kannst auch sagen: „Merk dir …“ oder „Vergiss …“.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('sparkle')}Kern</h3>
        <div class="st-zeile"><span class="l">Kern unten rechts zeigen</span><button class="schalter ${f.an ? 'an' : ''}" data-fig="an" aria-label="Kern zeigen"></button></div>
        <div class="st-zeile"><span class="l">Größe</span><div class="chips">${[['klein', 'Klein'], ['mittel', 'Mittel'], ['gross', 'Groß']].map(([id, n]) => `<button class="chip ${f.groesse === id ? 'an' : ''}" data-figgr="${id}">${n}</button>`).join('')}</div></div>
        <div class="fig-mom">${AS.MOMENTE.map(([id, n, pose]) => `<div class="st-zeile"><span class="l">${AS.i(pose)}${n}</span><button class="schalter ${f.momente[id] ? 'an' : ''}" data-mom="${id}" aria-label="${n}"></button></div>`).join('')}</div>
        <button class="btn klein" data-fig="probe" style="margin-top:8px">${AS.i('play')}Reaktion testen</button></div>
      <div class="glas stp-k2"><h3>${AS.i('waveform')}Stimme</h3>
        <div class="st-zeile"><span class="l">Stimme an</span><button class="schalter ${v.an ? 'an' : ''}" data-stimme="an" aria-label="Stimme an"></button></div>
        <div class="feld"><label>Anbieter</label><div class="seg-wahl">${[['openai', 'OpenAI', 'günstig, auch fürs Hören'], ['elevenlabs', 'ElevenLabs', 'natürlichste Stimmen']].map(([id, n, i]) => `<button class="${(v.anbieter || 'openai') === id ? 'an' : ''}" data-anbieter="${id}"><b>${n}</b><small>${i}</small></button>`).join('')}</div></div>
        ${(v.anbieter || 'openai') === 'elevenlabs' ? elBereich(v) : ''}
        ${kiFeld('openai', 'OpenAI-Schlüssel', 'sk-…', 'Bekommst du auf platform.openai.com unter „API keys“. Das ist getrennt von deinem ChatGPT-Abo und wird nach Verbrauch abgerechnet.')}
        ${(v.anbieter || 'openai') === 'elevenlabs' ? '' : `<div class="feld"><label>Stimme</label><div class="stimmen">${AS.STIMMEN.map(([id, n, info]) => `<button class="sti ${v.stimme === id ? 'an' : ''}" data-sti="${id}"><b>${n}</b><small>${info}</small></button>`).join('')}</div><p class="mini" style="margin:8px 0 0">OpenAI empfiehlt Marin und Cedar. Die Stimmen sind auf Englisch optimiert, sprechen aber auch Deutsch, am besten kurz anhören.</p></div>`}
        <div class="feld"><label>Sprechart</label><div class="chips">${AS.SPRECHARTEN.map(([id, n]) => `<button class="chip ${v.art === id ? 'an' : ''}" data-art="${id}">${n}</button>`).join('')}</div></div>
        <div class="feld rg-z"><label>Tempo <b id="w-tempo">${tempoText(v.tempo)}</b></label><div class="rg"><input type="range" data-tempo min="0.75" max="1.25" step="0.05" value="${v.tempo}" style="--f:var(--akzent);--p:${(v.tempo - .75) / .5 * 100}%"></div></div>
        <div class="feld"><label>Hörprobe</label><textarea id="fb-text" rows="2">Guten Morgen, ${AS.esc(S.d.profil.name)}! Heute hast du zwei Termine und drei Aufgaben. Lass uns loslegen.</textarea></div>
        <div class="fb-ab"><button class="btn voll" data-hoeren>${AS.i('play')}Anhören</button><div class="fb-welle klein">${Array.from({ length: 14 }, () => '<i></i>').join('')}</div><span class="mini" id="fb-status">${AS.ki.hat('openai') ? 'Echte OpenAI-Stimme' : 'Ohne Schlüssel liest die Gerätestimme als Probe vor.'}</span></div>
        <p class="mini fb-kosten">Rund 1,3 Cent pro gesprochener Minute, das geht vom OpenAI-Guthaben ab.${ogh ? ` Noch ${AS.guthaben.euro(ogh.rest)} übrig.` : ''}</p></div>`;
  }
  /* KI-Schlüssel: mit Konto verschlüsselt auf dem Server, sonst nur auf diesem Gerät */
  const KI_NAME = { claude: 'Claude', openai: 'OpenAI', elevenlabs: 'ElevenLabs' };
  function kiFeld(a, label, ph, info) {
    const e = S.d.einstellungen, lokal = a === 'claude' ? e.claude.key : a === 'openai' ? e.stimme.key : (e.stimme.el || {}).key;
    const srv = AS.ki.aufServer(a), verb = AS.sync && AS.sync.verbunden();
    const ort = srv ? `<span class="ki-ort an">${AS.i('lock-simple')}Verschlüsselt auf dem Server, gilt auf allen Geräten</span>` : verb ? `<span class="ki-ort">${AS.i('cloud-arrow-up')}Wird verschlüsselt auf dem Server gespeichert</span>` : `<span class="ki-ort">Liegt nur auf diesem Gerät. Mit Konto gilt er auf allen Geräten.</span>`;
    return `<div class="feld ki-feld"><label>${label}</label><div class="ki-z"><input data-ki="${a}" type="password" autocomplete="off" placeholder="${srv ? '•••• ' + AS.esc(AS.ki.ende(a) || '') + ', zum Ersetzen neuen eintragen' : ph}" value="${srv ? '' : AS.esc(lokal || '')}">${srv ? `<button class="rund weg" data-ki-weg="${a}" title="Schlüssel entfernen" aria-label="Schlüssel entfernen">${AS.i('trash')}</button>` : ''}</div>${ort}${info ? `<p class="mini" style="margin:6px 0 0">${info}</p>` : ''}</div>`;
  }
  async function kiSpeichern(a, v, loeschen) {
    v = String(v || '').trim(); if (!v && !loeschen && AS.ki.aufServer(a)) return;
    try {
      const wo = await AS.ki.setzen(a, v);
      AS.hinweis(!v ? KI_NAME[a] + '-Schlüssel entfernt' : wo === 'server' ? KI_NAME[a] + '-Schlüssel verschlüsselt auf dem Server gespeichert' : KI_NAME[a] + '-Schlüssel auf diesem Gerät gespeichert'); AS.ton(v ? 'erledigt' : 'zu');
    } catch (x) { AS.hinweis(x.message); }
    kiNeuZeichnen();
  }
  function kiNeuZeichnen() { if (!st.main || !document.contains(st.main) || !['figur', 'claude'].includes(st.bereich)) return; const p = AS.$('#stu-pane', st.main); if (!p || p.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && !document.activeElement.dataset.ki) return; p.innerHTML = pane(st.bereich); nachZeichnen(); }
  AS.ki.an(() => kiNeuZeichnen());
  function elBereich(v) {
    const el = v.el || {}, l = el.stimmen || [];
    return `<div class="el-box">${kiFeld('elevenlabs', 'ElevenLabs-Schlüssel', 'sk_…', 'Auf elevenlabs.io unter „Developers“ → „API Keys“ anlegen. Der OpenAI-Schlüssel bleibt fürs Zuhören und als Ersatz.')}
      <div class="feld"><label>Stimme ${l.length ? `<span class="mini">· ${l.length} aus deinem Konto</span>` : ''}</label>${l.length ? `<div class="stimmen">${l.map(x => `<button class="sti ${el.stimme === x.id ? 'an' : ''}" data-elsti="${x.id}"><b>${AS.esc(x.name)}</b><small>${AS.esc(x.info || x.kat || '')}</small></button>`).join('')}</div>` : ''}<button class="btn klein" data-el-laden style="margin-top:8px">${AS.i('download-simple')}${l.length ? 'Stimmen neu laden' : 'Stimmen aus meinem Konto laden'}</button><span class="mini" id="el-status" style="margin-left:8px"></span><p class="mini" style="margin:6px 0 0">Eigene Lieblingsstimmen fügst du in ElevenLabs unter „Voices“ hinzu, danach hier neu laden.</p></div>
      <div class="feld"><label>Modell</label><div class="seg-wahl">${[['eleven_flash_v2_5', 'Flash v2.5', 'schnell, günstiger'], ['eleven_multilingual_v2', 'Multilingual v2', 'ruhigste Qualität'], ['eleven_v3', 'v3', 'am ausdrucksstärksten']].map(([id, n, i]) => `<button class="${(el.modell || 'eleven_flash_v2_5') === id ? 'an' : ''}" data-elmod="${id}"><b>${n}</b><small>${i}</small></button>`).join('')}</div></div>
      <p class="mini" style="margin:0">Deine Credits siehst du im Akku und unter Gehirn von Nox → Guthaben, direkt aus deinem ElevenLabs-Abo.</p></div>`;
  }
  function gedaechtnisHtml() { const l = S.d.nox.gedaechtnis; return l.length ? l.slice().reverse().map(g => `<div class="gd-z" data-gd="${g.id}"><button class="rund ${g.wichtig ? 'an' : ''}" data-gd-st="${g.id}" title="${g.wichtig ? 'Bleibt dauerhaft' : 'Dauerhaft merken'}">${AS.i('star')}</button><span>${AS.esc(g.text)}<small>${Z.kurz(g.am)}</small></span><button class="rund weg" data-gd-weg="${g.id}" title="Vergessen">${AS.i('x')}</button></div>`).join('') : '<p class="mini">Noch nichts. Erzähl Nox einfach von dir.</p>'; }
  const tempoText = t => t <= .8 ? 'langsam' : t < .95 ? 'etwas langsamer' : t <= 1.05 ? 'normal' : t < 1.2 ? 'etwas schneller' : 'schnell';
  function kernZustand(z) { st.kz = z; AS.$$('[data-kzst]', st.main).forEach(b => b.classList.toggle('an', b.dataset.kzst === z)); const m = AS.$('#fb-moment', st.main); if (m) m.textContent = KZ_TEXT[z]; AS.ton('klick'); }
  let wellenLauf = 0;
  function hoeren() {
    const knopf = AS.$('[data-hoeren]', st.main), wellen = AS.$$('.fb-welle', st.main), w = { classList: { add: c => wellen.forEach(x => x.classList.add(c)), remove: c => wellen.forEach(x => x.classList.remove(c)) } }, status = AS.$('#fb-status', st.main), img = AS.$('#fb-kern', st.main);
    if (knopf.classList.contains('spricht')) { AS.sprechenStopp(); ende(); return; }
    const text = AS.$('#fb-text', st.main).value.trim(); if (!text) return;
    knopf.classList.add('spricht'); knopf.innerHTML = AS.i('stop') + 'Stopp'; status.textContent = AS.ki.hat('openai') ? 'Verbinde mit OpenAI …' : 'Gerätestimme liest vor …';
    function ende() { wellenLauf++; knopf.classList.remove('spricht'); knopf.innerHTML = AS.i('play') + 'Anhören'; w.classList.remove('an'); img.classList.remove('spricht'); status.textContent = AS.ki.hat('openai') ? 'Echte OpenAI-Stimme' : 'Ohne Schlüssel liest die Gerätestimme als Probe vor.'; }
    AS.sprechen(text, {
      start(analyser) {
        status.textContent = AS.ki.hat('openai') ? 'Spricht mit „' + (AS.STIMMEN.find(x => x[0] === E().stimme.stimme) || ['', ''])[1] + '“' : 'Gerätestimme (Probe)';
        w.classList.add('an'); img.classList.add('spricht'); const balken = wellen.flatMap(x => AS.$$('i', x)), id = ++wellenLauf, daten = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
        const schritt = () => { if (id !== wellenLauf) { st.kzPegel = 0; return; } if (daten) { analyser.getByteFrequencyData(daten); let m = 0; for (const x of daten) m += x; st.kzPegel = Math.min(1, m / daten.length / 110); } balken.forEach((b, i) => { const v = daten ? daten[(i * 2) % daten.length] / 255 : (.25 + Math.abs(Math.sin(performance.now() / (140 + i * 23) + i)) * .75) * (Math.random() * .3 + .7); b.style.transform = `scaleY(${(.12 + v * .88).toFixed(3)})`; }); requestAnimationFrame(schritt); };
        requestAnimationFrame(schritt);
      },
      ende, fehler(t) { ende(); status.textContent = t; AS.ton('fehler'); }
    });
  }

  /* ---------- Bibliotheken ---------- */
  function pBibliotheken() {
    const reiter = st.bibReiter || 'schriften';
    return kopf('Bibliotheken', 'Eigene Schriften für Überschriften und deine Symbole an einem Ort.') + `
      <div class="umsch glas bib-umsch">${[['schriften', 'Schriften', 'text-aa'], ['symbole', 'Symbole', 'squares-four']].map(([id, n, ic]) => `<button class="${reiter === id ? 'an' : ''}" data-bib="${id}">${AS.i(ic)}&nbsp;${n}</button>`).join('')}</div>
      <div id="bib-in">${reiter === 'schriften' ? bibSchriften() : bibSymbole()}</div>`;
  }
  function bibSchriften() {
    const a = S.d.aussehen, eigene = S.d.bibliothek.schriften;
    const zeile = (id, name, info, klasse, stil, weg) => `<div class="bs-z ${a.schrift === id ? 'an' : ''}" data-bs="${id}"><b class="disp bs-v ${klasse}" ${stil ? `style="${stil}"` : ''}>Heute</b><span class="bs-t"><b>${AS.esc(name)}</b><small>${info}</small></span>${a.schrift === id ? `<span class="bs-akt">${AS.i('check-circle')}Überschriften</span>` : `<button class="btn klein" data-bs-nutzen="${id}">Verwenden</button>`}${weg ? `<button class="rund weg" data-bs-weg="${weg}" title="Entfernen">${AS.i('trash')}</button>` : ''}</div>`;
    return `<div class="glas stp-k2"><h3>${AS.i('text-aa')}Schriften</h3><div class="bs-l" id="bs-l">
      ${zeile('schmal', 'Archivo schmal', 'Eingebaut, Standard', 'sk-schmal')}${zeile('breit', 'Archivo breit', 'Eingebaut', 'sk-breit')}${zeile('ruhig', 'Inter', 'Eingebaut, ohne Großbuchstaben', 'sk-ruhig')}
      ${eigene.map(f => zeile('eigen:' + f.id, f.name, 'Eigene Schrift', 'bs-eigen', `font-family:'Eigen-${f.id}',Inter,sans-serif`, f.id)).join('')}</div>
      <label class="bib-hoch">${AS.i('upload-simple')}<span><b>Schrift hochladen</b><small>WOFF2, WOFF, TTF oder OTF, bis 1,5 MB. Achte darauf, dass du die Schrift nutzen darfst (z. B. Google Fonts, Fontshare).</small></span><input type="file" accept=".woff2,.woff,.ttf,.otf,font/*" id="bib-schrift" hidden></label></div>
      <div class="glas stp-k2 bs-live" id="bs-live" hidden></div>`;
  }
  function bibSymbole() {
    const q = (st.bibSuche || '').toLowerCase(), eigene = S.d.bibliothek.icons, alle = Object.keys(AS.ICONS).filter(n => !q || n.includes(q)).sort();
    return `<div class="glas stp-k2"><h3>${AS.i('star')}Eigene Symbole</h3><div class="bi-raster eigen" id="bi-eigen">${eigene.map(x => `<div class="bi" data-bi-eigen="${x.id}" title="${AS.esc(x.name)}"><img src="${AS.dateiBild(x.datei) || ''}" alt=""><span>${AS.esc(x.name)}</span><button class="bi-x" data-bi-weg="${x.id}" title="Entfernen">${AS.i('x')}</button></div>`).join('')}
        <label class="bi bi-neu" title="Symbol hochladen">${AS.i('plus')}<span>Hochladen</span><input type="file" accept=".svg,.png,image/svg+xml,image/png" id="bib-icon" multiple hidden></label></div>
        <p class="mini" style="margin:10px 0 0">SVG oder PNG, am besten quadratisch. Auswählen kannst du sie bald bei Kategorien und im Baukasten für eigene Seiten.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('squares-four')}Eingebaute Symbole <span class="mini" style="margin-left:6px">${Object.keys(AS.ICONS).length}</span></h3><input class="bi-suche" id="bi-suche" placeholder="Suchen, z. B. ball, herz, kalender (englische Namen)" value="${AS.esc(st.bibSuche || '')}"><div class="bi-raster" id="bi-alle">${alle.map(n => `<div class="bi" title="${n}">${AS.i(n)}<span>${n}</span></div>`).join('') || '<p class="mini">Nichts gefunden.</p>'}</div></div>`;
  }
  function schriftLiveZeigen(f) {
    const box = AS.$('#bs-live', st.main); if (!box) return; box.hidden = false;
    box.innerHTML = `<span class="mini">So sieht „${AS.esc(f.name)}“ aus</span><div class="bs-gross" style="font-family:'Eigen-${f.id}',Inter,sans-serif">${'Heute'.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div>`;
    if (tempo() === 1) box.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: WEICH });
  }

  /* ---------- Benachrichtigungen ---------- */
  function erlaubnis() { if (!('Notification' in window)) return ['nein', 'Dieser Browser kann keine Mitteilungen']; return { granted: ['ja', 'Erlaubt'], denied: ['blockiert', 'Im Browser blockiert'], default: ['offen', 'Noch nicht erlaubt'] }[Notification.permission]; }
  function pMitteilungen() {
    const m = E().mitteilungen, [ek, et] = erlaubnis(), jetzt = new Date();
    return kopf('Benachrichtigungen', 'Erinnerungen für Termine, Aufgaben und Geburtstage.') + `
      <div class="glas stp-k2 mt-buehne"><div class="mt-handy"><div class="mt-zeit"><b>${String(jetzt.getHours()).padStart(2, '0')}:${String(jetzt.getMinutes()).padStart(2, '0')}</b><span>${AS.zeit.lang()}</span></div><div class="mt-banner" id="mt-banner"><span class="mt-ic"><img src="icons/icon-192.png" alt=""></span><span class="mt-tx"><b>Alltags-Studio <i>jetzt</i></b><span id="mt-text">Teamsitzung um 09:00 Uhr, in 15 Minuten</span></span></div></div></div>
      <div class="glas stp-k2">
        <div class="st-zeile"><span class="l">Mitteilungen</span><span class="mt-erl ${ek}">${et}</span><button class="schalter ${m.an ? 'an' : ''}" data-mt="an" aria-label="Mitteilungen an"></button></div>
        <div class="mt-opt ${m.an ? '' : 'aus'}">
          <div class="st-zeile" data-mt-z="termine"><span class="l">${AS.i('calendar-blank')}Termine</span><div class="chips">${[0, 5, 15, 30, 60].map(v => `<button class="chip ${m.vorlauf === v ? 'an' : ''}" data-vorlauf="${v}">${v ? v + ' min vorher' : 'Pünktlich'}</button>`).join('')}</div><button class="schalter ${m.termine ? 'an' : ''}" data-mt="termine" aria-label="Termine"></button></div>
          <div class="st-zeile" data-mt-z="aufgaben"><span class="l">${AS.i('check-square')}Aufgaben am Morgen</span><input type="time" data-feld="mtzeit" value="${m.aufgabenZeit}" class="mt-time"><button class="schalter ${m.aufgaben ? 'an' : ''}" data-mt="aufgaben" aria-label="Aufgaben"></button></div>
          <div class="st-zeile" data-mt-z="geburtstage"><span class="l">${AS.i('cake')}Geburtstage</span><span class="mini">zur selben Uhrzeit</span><button class="schalter ${m.geburtstage ? 'an' : ''}" data-mt="geburtstage" aria-label="Geburtstage"></button></div>
          <div class="st-zeile" data-mt-z="vertraege"><span class="l">${AS.i('file-text')}Kündigungsfristen</span><span class="mini">14 und 3 Tage vorher</span><button class="schalter ${m.vertraege !== false ? 'an' : ''}" data-mt="vertraege" aria-label="Kündigungsfristen"></button></div>
          <div class="st-zeile" data-mt-z="schule"><span class="l">${AS.i('graduation-cap')}Klassenarbeiten</span><span class="mini">am Abend vorher</span><button class="schalter ${m.schule !== false ? 'an' : ''}" data-mt="schule" aria-label="Klassenarbeiten"></button></div>
          <div class="st-zeile" data-mt-z="reisen"><span class="l">${AS.i('airplane')}Reisen</span><span class="mini">am Tag vorher</span><button class="schalter ${m.reisen !== false ? 'an' : ''}" data-mt="reisen" aria-label="Reisen"></button></div>
          <div class="st-zeile" data-mt-z="gewohnheiten"><span class="l">${AS.i('target')}Offene Gewohnheiten</span><span class="mt-ruhe"><input type="time" data-feld="gwzeit" value="${m.gewohnheitenZeit || '20:00'}" class="mt-time"></span><button class="schalter ${m.gewohnheiten !== false ? 'an' : ''}" data-mt="gewohnheiten" aria-label="Offene Gewohnheiten"></button></div>
          <div class="st-zeile" data-mt-z="ruhe"><span class="l">${AS.i('moon')}Ruhezeit</span><span class="mt-ruhe"><input type="time" data-feld="ruhevon" value="${m.ruhe.von}" class="mt-time"> bis <input type="time" data-feld="ruhebis" value="${m.ruhe.bis}" class="mt-time"></span><button class="schalter ${m.ruhe.an ? 'an' : ''}" data-mt="ruhe" aria-label="Ruhezeit"></button></div>
        </div>
        <div class="fb-ab"><button class="btn" data-mt-test>${AS.i('bell-ringing')}Test-Mitteilung</button></div>
      </div>
      <div class="glas stp-k2" id="push-karte">${pushKarte()}</div>${AS.abschlussKarte ? AS.abschlussKarte() : ''}
      <div class="glas stp-k2"><div class="st-zeile"><span class="l">${AS.i('sparkle')}Wochenrückblick am Sonntag<span class="mini" style="display:block">erscheint auf „Heute“, bis Montagmittag</span></span><button class="schalter ${S.d.einstellungen.rueckblick !== false ? 'an' : ''}" data-aktion="rueckblick-an" aria-label="Wochenrückblick an oder aus"></button></div>
        <div class="st-zeile"><span class="l">Rückblick der letzten Woche</span><button class="btn klein" data-aktion="rueckblick-zeigen">${AS.i('eye')}Jetzt ansehen</button></div></div>`;
  }
  function pushKarte() {
    const P = AS.push, an = P && P.aktiv, ang = AS.sync && AS.sync.verbunden();
    const hinweis = !P || !P.unterstuetzt() ? (P && P.istIOS && !P.installiert() ? 'Auf iPhone und iPad: App im Safari über Teilen → „Zum Home-Bildschirm“ installieren und von dort öffnen. Dann geht Push.' : 'Dieser Browser kann keine Push-Mitteilungen.') : !ang ? 'Dafür erst unter „Konto und Sync“ anmelden.' : an ? 'Auf diesem Gerät aktiv. Termine, Aufgaben-Erinnerungen und Geburtstage kommen auch bei geschlossener App, auf jedem Gerät, auf dem du es einschaltest.' : 'Schalte es auf jedem Gerät ein, auf dem du erinnert werden willst.';
    return `<h3>${AS.i('bell-ringing')}Auch bei geschlossener App</h3>
      <div class="st-zeile"><span class="l">Push auf diesem Gerät</span><button class="schalter ${an ? 'an' : ''}" data-push="schalter" aria-label="Push auf diesem Gerät" ${!ang || !P || !P.unterstuetzt() ? 'disabled' : ''}></button></div>
      ${an ? `<div class="fb-ab"><button class="btn" data-push="test">${AS.i('paper-plane-tilt')}Test-Push schicken</button><span class="mini" id="push-status"></span></div>` : '<span class="mini" id="push-status"></span>'}
      <p class="mini" style="margin:10px 0 0;line-height:1.6">${hinweis} Ist die App gerade offen, kommt stattdessen Nox vorbei.</p>`;
  }
  async function pushAktion(was) {
    const stt = () => AS.$('#push-status', st.main), sag = t => { const x = stt(); if (x) x.textContent = t; };
    const neu = () => { const k = AS.$('#push-karte', st.main); if (k) k.innerHTML = pushKarte(); };
    try {
      if (was === 'schalter') { sag('einen Moment …'); if (AS.push.aktiv) { await AS.push.aus(); AS.ton('zu'); } else { await AS.push.an(); AS.ton('erledigt'); } neu(); }
      if (was === 'test') { sag('sende …'); const n = await AS.push.test(); AS.ton('erledigt'); sag(n > 1 ? `an ${n} Geräte geschickt` : 'geschickt'); }
    } catch (e) { AS.ton('fehler'); neu(); sag(e.message || String(e)); }
  }
  function banner(text) {
    const b = AS.$('#mt-banner', st.main); if (!b) return; if (text) AS.$('#mt-text', b).textContent = text;
    if (tempo() < 1) { b.style.opacity = 1; return; }
    b.animate([{ transform: 'translateY(-130%) scale(.92)', opacity: 0 }, { transform: 'translateY(6%) scale(1.01)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
  }
  async function mitteilungenAn() {
    if (!('Notification' in window)) { AS.hinweis('Dieser Browser kann keine Mitteilungen. Auf dem iPhone geht es, wenn die App zum Home-Bildschirm hinzugefügt ist.'); return false; }
    if (Notification.permission === 'default') { const r = await Notification.requestPermission(); if (r !== 'granted') { AS.hinweis('Ohne Erlaubnis kann ich keine Mitteilungen schicken.'); return false; } }
    if (Notification.permission === 'denied') { AS.hinweis('Mitteilungen sind im Browser blockiert. Du kannst sie in den Website-Einstellungen erlauben.'); return false; }
    return true;
  }

  /* ---------- Bedienung ---------- */
  function pBedienung() {
    const b = E().bedienung;
    return kopf('Bedienung', 'Tastenkürzel für den Laptop, Wischen und Vibration fürs Handy.') + `
      <div class="glas stp-k2"><h3>${AS.i('keyboard')}Tastenkürzel</h3>
        <div class="st-zeile"><span class="l">Tastenkürzel an</span><button class="schalter ${b.kuerzel ? 'an' : ''}" data-bed="kuerzel" aria-label="Tastenkürzel"></button></div>
        <div class="kz-l">${AS.KUERZEL.map(([k, t], i) => `<button class="kz" data-kz="${i}"><span class="kz-k">${k.split(' + ').map(x => `<kbd>${x}</kbd>`).join('<em>+</em>')}</span><span>${t}</span></button>`).join('')}</div>
        <p class="mini" style="margin:10px 0 0">Tipp auf ein Kürzel, dann siehst du es einmal gedrückt. Auf dem Mac gilt Cmd statt Strg und Option statt Alt.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('hand-swipe-left')}Wischen (Handy)</h3>
        <div class="ws-reihe"><div class="ws-handy" id="ws-handy" data-ws><div class="ws-band"><span>Heute</span><span>Kalender</span><span>Aufgaben</span><span>Journal</span></div><i class="ws-finger"></i></div>
        <div class="ws-r"><div class="st-zeile"><span class="l">Vom Bildschirmrand wischen wechselt zwischen Heute, Kalender, Aufgaben und Journal</span><button class="schalter ${b.wischen ? 'an' : ''}" data-bed="wischen" aria-label="Wischen"></button></div>
        <div class="st-zeile"><span class="l">Kurz vibrieren beim Wischen und Ziehen</span><button class="schalter ${b.haptik ? 'an' : ''}" data-bed="haptik" aria-label="Vibration"></button></div>
        <p class="mini" style="margin:6px 0 0">Tipp auf das Handy für eine Vorschau. Vibration gibt es auf Android, das iPhone erlaubt sie Web-Apps leider nicht.</p></div></div></div>`;
  }
  function wischDemo() {
    const h = AS.$('#ws-handy', st.main); if (!h || tempo() < 1) return; const band = AS.$('.ws-band', h), f = AS.$('.ws-finger', h);
    const schritte = [0, -25, -50, -25, 0];
    let i = 0; const weiter = () => { if (++i >= schritte.length) return; f.animate([{ transform: 'translateX(40px)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateX(-40px)', opacity: 0 }], { duration: 520, easing: 'ease-in-out' }); band.animate([{ transform: `translateX(${schritte[i - 1]}%)` }, { transform: `translateX(${schritte[i]}%)` }], { duration: 520, delay: 120, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }); setTimeout(weiter, 820); };
    weiter();
  }

  /* ---------- Konto und Sync ---------- */
  function speicherGroesse() { let b = 0; ['alltags-studio-v1', 'alltags-studio-sync-basis'].forEach(k => b += (localStorage.getItem(k) || '').length * 2); return b; }
  function pKonto() {
    const b = speicherGroesse(), max = 5 * 1024 * 1024, mb = x => (x / 1024 / 1024).toFixed(x < 1048576 ? 2 : 1).replace('.', ',');
    return kopf('Konto und Sync', 'Damit PC, iPad und iPhone dieselben Daten haben.') + `
      <div class="glas stp-k2 sy-buehne"><div class="sy" id="sy">${[['desktop', 'Laptop'], ['device-tablet', 'iPad'], ['device-mobile', 'iPhone']].map(([ic, n], i) => `<div class="sy-g ${i === 0 ? 'hier' : ''}">${AS.i(ic)}<b>${n}</b><small>${i === 0 ? 'dieses Gerät' : 'nach Anmeldung'}</small></div>`).join('<div class="sy-linie"><i></i><i></i><i></i></div>')}</div><button class="btn klein sy-knopf" data-sync-demo>${AS.i('arrow-clockwise')}Abgleich zeigen</button></div>
      ${kontoKarte(b, max, mb)}`;
  }
  const SYNC_TEXT = { aus: ['offen', 'Nur auf diesem Gerät gespeichert'], abgemeldet: ['offen', 'Nicht angemeldet'], laeuft: ['laeuft', 'Gleicht ab …'], ok: ['ok', 'Synchron'], offline: ['offen', 'Offline, gleicht später ab'], fehler: ['fehler', 'Fehler'] };
  function kontoKarte(b, max, mb) {
    const sy = AS.sync ? AS.sync.status : { cfg: {}, status: 'aus' }, cfg = sy.cfg || {}, n = sy.nutzer, [kl, txt] = SYNC_TEXT[sy.status] || SYNC_TEXT.aus;
    const zeit = sy.zuletzt ? 'zuletzt ' + String(sy.zuletzt.getHours()).padStart(2, '0') + ':' + String(sy.zuletzt.getMinutes()).padStart(2, '0') + ' Uhr' : '';
    return `<div class="glas stp-k2" id="konto-karte">
        <div class="st-zeile"><span class="l">Status</span><span class="sy-status ${kl}"><i></i>${txt}${zeit && sy.status === 'ok' ? ' · ' + zeit : ''}</span></div>
        ${sy.fehler ? `<p class="sy-fehler">${AS.i('warning')}${AS.esc(sy.fehler)}</p>` : ''}
        ${n ? `<div class="st-zeile"><span class="l">${AS.i('user')}Angemeldet</span><span class="mini">${AS.esc(n.email || '')}</span></div>
          <div class="sy-knoepfe"><button class="btn voll" data-sy="jetzt">${AS.i('arrows-clockwise')}Jetzt abgleichen</button><button class="btn" data-sy="ab">${AS.i('sign-out')}Abmelden</button></div>
          <p class="mini" style="margin:10px 0 0;line-height:1.6">Alles gleicht sich automatisch ab, auch live zwischen offenen Geräten. API-Schlüssel und eigene Bilder und Schriften bleiben vorerst auf jedem Gerät.</p>`
      : `<details class="sy-erweitert"><summary>Supabase-Projekt <span class="mini">· ${AS.esc((cfg.url || '').replace('https://', ''))}</span></summary><div class="feld"><label>Projekt-Adresse (Project URL)</label><input id="sy-url" placeholder="https://xxxx.supabase.co" value="${AS.esc(cfg.url || '')}" autocomplete="off"></div>
        <div class="feld"><label>Publishable Key</label><input id="sy-key" type="password" placeholder="sb_publishable_…" value="${AS.esc(cfg.key || '')}" autocomplete="off"><p class="mini" style="margin:6px 0 0">Steht in Supabase unter Project Settings → API Keys. Der Publishable Key darf in der App stehen, deine Daten schützt die Anmeldung.</p></div></details>
        <div class="zeile"><div class="feld"><label>E-Mail</label><input id="sy-mail" type="email" autocomplete="email"></div><div class="feld"><label>Passwort</label><input id="sy-pw" type="password" autocomplete="current-password" placeholder="mind. 6 Zeichen"></div></div>
        <div class="sy-knoepfe"><button class="btn voll" data-sy="an">${AS.i('sign-in')}Anmelden</button><button class="btn" data-sy="neu">${AS.i('user-plus')}Konto erstellen</button></div>
        <p class="mini" id="sy-info" style="margin:10px 0 0;line-height:1.6">Einmal pro Gerät anmelden. Beim ersten Abgleich gewinnt, was schon im Konto liegt, Einträge nur auf diesem Gerät kommen dazu.</p>`}
        <div class="feld" style="margin-top:12px"><label>Einträge auf diesem Gerät <b style="float:right;color:#fff">${mb(b)} MB von etwa 5 MB</b></label><div class="ainf-b"><i style="--p:${Math.min(1, b / max)}"></i></div></div>
        ${AS.dateien ? `<div class="st-zeile"><span class="l">${AS.i('image')}Bilder und Dateien</span><span class="mini">${AS.dateien.anzahl()} Dateien · ${mb(AS.dateien.groesse())} MB${n ? ` · ${AS.dateien.hochgeladenAnzahl()} in der Cloud` : ''}</span></div>` : ''}
        <p class="mini" style="margin:6px 0 0;line-height:1.6">Bilder und Dateien liegen nicht mehr in den 5 MB, sondern im großen Gerätespeicher und${n ? '' : ' nach dem Anmelden'} in deinem Supabase-Speicher. Fehlt auf einem Gerät ein Bild, holt die App es automatisch.</p></div>`;
  }
  function kontoNeu() { const k = AS.$('#konto-karte', st.main); if (!k) return; const b = speicherGroesse(), max = 5 * 1024 * 1024, mb = x => (x / 1024 / 1024).toFixed(x < 1048576 ? 2 : 1).replace('.', ','); const tmp = document.createElement('div'); tmp.innerHTML = kontoKarte(b, max, mb); k.replaceWith(tmp.firstElementChild); }
  if (AS.sync) AS.sync.an(() => { if (st.bereich === 'konto') { kontoNeu(); if (AS.sync.status.status === 'ok') syncZeigen(); } });
  async function kontoAktion(was) {
    const info = AS.$('#sy-info', st.main), sag = t => { if (info) info.textContent = t; };
    try {
      if (was === 'jetzt') { AS.ton('klick'); syncZeigen(); await AS.sync.jetzt(); return; }
      if (was === 'ab') { await AS.sync.abmelden(); AS.ton('zu'); kontoNeu(); return; }
      const url = AS.$('#sy-url', st.main).value, key = AS.$('#sy-key', st.main).value, mail = AS.$('#sy-mail', st.main).value, pw = AS.$('#sy-pw', st.main).value;
      if (!/^https:\/\/.+/.test(url.trim()) || !key.trim()) { AS.ton('fehler'); sag('Projekt-Adresse und Publishable Key fehlen noch.'); return; }
      if (!mail || !pw) { AS.ton('fehler'); sag('E-Mail und Passwort eintragen.'); return; }
      AS.sync.einrichten(url, key); sag(was === 'neu' ? 'Konto wird erstellt …' : 'Melde an …');
      if (was === 'neu') { const mailNoetig = await AS.sync.registrieren(mail, pw); AS.ton('erledigt'); sag(mailNoetig ? 'Fast fertig: Öffne die Bestätigungs-Mail von Supabase und melde dich danach hier an.' : 'Konto erstellt, gleiche ab …'); }
      else { await AS.sync.anmelden(mail, pw); AS.ton('erledigt'); }
    } catch (e) { AS.ton('fehler'); sag(e.message || String(e)); }
  }
  function syncZeigen() {
    const sy = AS.$('#sy', st.main); if (!sy || tempo() < 1) return;
    AS.$$('.sy-linie', sy).forEach((l, j) => AS.$$('i', l).forEach((p, i) => p.animate([{ left: j ? '100%' : '0%', opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { left: j ? '0%' : '100%', opacity: 0 }], { duration: 1300, delay: i * 260 + j * 200, easing: 'ease-in-out', iterations: 2 })));
    AS.$$('.sy-g', sy).forEach((g, i) => g.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 2px color-mix(in srgb,var(--akzent) 70%,transparent),0 0 30px color-mix(in srgb,var(--akzent) 40%,transparent)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 900, delay: 600 + i * 500 }));
  }

  /* ---------- Allgemein (wie bisher) ---------- */
  function pProfil() {
    return kopf('Profil', 'So spricht dich die App an, zum Beispiel in der Begrüßung.') + `<div class="glas stp-k2"><div class="feld"><label>Dein Name</label><input data-feld="name" value="${AS.esc(S.d.profil.name)}" maxlength="30"></div>
      <div class="st-zeile"><span class="l">Begrüßung heute nochmal zeigen</span><button class="btn klein" data-aktion="gruss">${AS.i('sun-horizon')}Zeigen</button></div></div>`;
  }
  function pToene() {
    const e = S.d.einstellungen;
    return kopf('Töne und Bewegung', 'Leise Klicks beim Tippen, Öffnen und Abhaken.') + `<div class="glas stp-k2">
      <div class="st-zeile"><span class="l">Töne</span><button class="schalter ${e.sounds ? 'an' : ''}" data-aktion="sounds" aria-label="Töne an oder aus"></button></div>
      <div class="st-zeile"><span class="l">Probe hören</span><div class="chips">${['klick', 'auf', 'zu', 'erledigt', 'hinweis', 'fehler'].map(t => `<button class="chip" data-ton="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
      <div class="st-zeile"><span class="l">Weniger Bewegung</span><button class="schalter ${e.wenigBewegung ? 'an' : ''}" data-aktion="bewegung" aria-label="Weniger Bewegung"></button></div>
      <div class="st-zeile"><span class="l">Bunte Balken<span class="mini" style="display:block">Aus: alle Fortschrittsbalken in deiner Akzentfarbe, Rot nur für Warnungen</span></span><button class="schalter ${e.bunteBalken ? 'an' : ''}" data-aktion="bunt" aria-label="Bunte Balken"></button></div></div>`;
  }
  function pKategorien() {
    const n = id => S.d.termine.filter(t => t.kat === id).length + S.d.aufgaben.filter(a => a.kat === id && !a.erledigt).length;
    return kopf('Kategorien', 'Gelten für Kalender und Aufgaben. Tippe eine an, um Name, Farbe oder Symbol zu ändern.') + `<div class="glas stp-k2"><div class="kat-liste">${S.d.kategorien.map((k, i) => `<button class="kat-z" data-kat-ed="${k.id}" style="--k:${k.farbe};--v:${i}"><span class="kf-ic">${AS.i(k.icon || 'tag')}</span><b>${AS.esc(k.name)}</b><span class="mini">${n(k.id)} Einträge</span>${AS.i('pencil-simple')}</button>`).join('')}</div>
      <button class="btn" data-kat-neu style="margin-top:12px">${AS.i('plus')}Neue Kategorie</button>
      <p class="mini" style="margin:12px 0 0">Tipp: In der Aufgaben-Schnelleingabe ordnet <b>#name</b> direkt zu, z. B. „Berichtsheft #schule“. Nox wählt die Kategorie auch selbst.</p></div>`;
  }
  function pClaude() {
    const e = S.d.einstellungen, c = e.claude;
    const g = e.gehirn || 'auto', aktiv = AS.ki.hat('claude') && g !== 'openai' ? 'Claude' : AS.ki.hat('openai') && g !== 'claude' ? 'OpenAI' : 'nur einfache Befehle';
    return kopf('Gehirn von Nox', 'Damit Nox dich frei versteht und Änderungen übernimmt. Ohne Schlüssel versteht er nur einfache Befehle.') + `<div class="glas stp-k2">
      <div class="feld"><label>Wer denkt für Nox</label><select data-feld="gehirn"><option value="auto" ${g === 'auto' ? 'selected' : ''}>Automatisch (Claude, sonst OpenAI)</option><option value="claude" ${g === 'claude' ? 'selected' : ''}>Claude Haiku</option><option value="openai" ${g === 'openai' ? 'selected' : ''}>OpenAI (gleicher Schlüssel wie die Stimme)</option></select><p class="mini" style="margin:6px 0 0">Gerade aktiv: <b>${aktiv}</b></p></div>
      <div class="feld"><label>OpenAI-Modell fürs Denken</label><input data-feld="oamodell" value="${AS.esc(e.openaiModell || 'gpt-4o-mini')}"></div>
      ${kiFeld('claude', 'Claude-Schlüssel (Anthropic Console, optional)', 'sk-ant-…')}
      <div class="zeile"><div class="feld"><label>Modell</label><input data-feld="modell" value="${AS.esc(c.modell)}"></div><div class="feld"><label>Anfragen pro Tag</label><input data-feld="limit" type="number" min="1" max="500" value="${c.limit}"></div></div>
      <p class="mini" style="margin:0">Das Tageslimit schützt vor Ausreißern. Das Geld zählt das Guthaben darunter.</p></div>
      <div class="glas stp-k2"><h3>${AS.i('check-circle')}Wie selbstständig ist Nox?</h3>
        <div class="seg-wahl">${[['immer', 'Fragt vorher', 'neue Einträge als Karten, ändern erst nach deinem Ja'], ['unklar', 'Nur bei Unklarem', 'klare Befehle sofort, mit Rückgängig'], ['nie', 'Macht einfach', 'setzt alles direkt um']].map(([id, n, i]) => `<button class="${(e.noxFragt || 'unklar') === id ? 'an' : ''}" data-noxfragt="${id}"><b>${n}</b><small>${i}</small></button>`).join('')}</div></div>
      ${noxProtokollKarte()}
      <div class="glas stp-k2 gh-karte"><h3>${AS.i('battery-medium')}Guthaben</h3>
        <p class="mini" style="margin:0 0 14px">Trag den Stand aus deiner Anthropic- bzw. OpenAI-Konsole ein. Ab dann zählt die App jede Anfrage mit den echten Kosten mit, auf allen Geräten zusammen. Ist ein Topf leer, nimmt Nox den anderen.</p>
        ${['claude', 'openai'].map(ghZeile).join('')}${AS.ki.hat('elevenlabs') ? ghZeileEl() : ''}
        <p class="mini" style="margin:6px 0 0">Die Anbieter rechnen in Dollar ab. Die App rechnet mit dem aktuellen Kurs der EZB um${AS.guthaben ? ` (1 $ = ${AS.guthaben.kurs().toLocaleString('de-DE', { maximumFractionDigits: 3 })} €)` : ''}. Die Sprachausgabe von OpenAI liefert keine genaue Zählung, sie wird über die Sprechdauer geschätzt. Ist das ElevenLabs-Abo leer, spricht Nox mit der OpenAI-Stimme weiter.</p></div>`;
  }
  function ghNeu() { if (!st.main) return; AS.$$('.gh-z', st.main).forEach(z => { if (!z.contains(document.activeElement) || z.dataset.gh === 'elevenlabs') z.outerHTML = z.dataset.gh === 'elevenlabs' ? ghZeileEl() : ghZeile(z.dataset.gh); }); }
  if (AS.guthaben) AS.guthaben.an(() => { if (st.bereich === 'claude') ghNeu(); });
  function noxProtokollKarte() {
    const l = (AS.noxProtokoll ? AS.noxProtokoll.lesen() : []).slice(-10).reverse();
    const zeit = iso => new Date(iso).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `<details class="glas stp-k2 diag nox-pk"><summary>${AS.i('waveform')}Nox-Protokoll<span class="mini">${l.length ? 'letzte ' + l.length + ' Anfragen' : 'noch leer'}</span></summary>
      <p class="mini">Was Nox verstanden und getan hat. Hilft, wenn etwas nicht so umgesetzt wurde, wie du wolltest.</p>
      ${l.map(p => `<div class="pk-e"><div class="pk-k"><b>„${AS.esc(p.text)}“</b><span class="mini">${zeit(p.am)} · ${p.gehirn === 'openai' ? 'OpenAI' : 'Claude'}</span></div>
        ${(p.schritte || []).map(x => `<div class="pk-s"><code>${AS.esc(x.werkzeug)}</code><span>${AS.esc(String(x.ergebnis).split('\n')[0].slice(0, 140))}</span></div>`).join('')}
        ${(p.sonstige || []).length ? `<div class="pk-s"><code>${AS.esc(p.sonstige.join(', '))}</code><span>Vorschlag oder Ansicht</span></div>` : ''}
        <div class="pk-a">${p.fehler ? 'Fehler: ' + AS.esc(String(p.fehler)) : AS.esc(String(p.antwort || '').slice(0, 220))}</div></div>`).join('')}
      ${l.length ? '<button class="btn klein" data-pk-leeren>Protokoll leeren</button>' : ''}</details>`;
  }
  function ghZeileEl() {
    const G = AS.guthaben; if (!G) return '';
    const t = G.stand('elevenlabs'), reset = t.reset ? new Date(t.reset).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : '';
    return `<div class="gh-z" data-gh="elevenlabs">
      <div class="gh-kopf"><b>ElevenLabs${t.tier ? ` <span class="mini">${AS.esc(t.tier)}</span>` : ''}</b><span class="gh-rest ${!t.unbekannt && t.anteil < .2 ? 'knapp' : ''}">${t.unbekannt ? 'noch nicht geladen' : G.credits(t.rest) + ' übrig'}</span></div>
      <div class="akku-b duenn"><b style="width:${t.anteil * 100}%"></b></div>
      <p class="mini">${t.unbekannt ? (t.fehler ? AS.esc(t.fehler) : 'Der Stand kommt direkt aus deinem ElevenLabs-Abo.') : `${G.credits(t.verbraucht)} von ${G.credits(t.betrag)} genutzt${reset ? ', wieder voll am ' + reset : ''}. Kommt direkt aus deinem Abo.`}${!t.unbekannt && t.fehler ? '' : ''}</p>
      <div class="gh-eingabe"><button class="btn klein" data-gh-el>${AS.i('arrows-clockwise')}Aktualisieren</button></div></div>`;
  }
  function ghZeile(a) {
    const G = AS.guthaben; if (!G) return '';
    const t = G.stand(a), roh = E().guthaben[a], seit = roh.seit ? new Date(roh.seit).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : '';
    return `<div class="gh-z" data-gh="${a}">
      <div class="gh-kopf"><b>${t.name}</b><span class="gh-rest ${t.anteil < .2 ? 'knapp' : ''}">${G.euro(t.rest)} übrig</span></div>
      <div class="akku-b duenn"><b style="width:${t.anteil * 100}%"></b></div>
      <p class="mini">${G.euro(t.verbraucht)} von ${G.euro(t.betrag)} verbraucht${seit ? ' seit ' + seit : ''}${t.anzahl ? ` · ${t.anzahl} Anfragen` : ''}</p>
      <div class="gh-eingabe"><input type="number" inputmode="decimal" min="0" step="0.01" value="${(+roh.betrag).toFixed(2)}" aria-label="Guthaben ${t.name}" data-gh-betrag="${a}">
        <div class="umsch glas" data-gh-w="${a}">${['€', '$'].map(w => `<button class="${(roh.waehrung || '€') === w ? 'an' : ''}" data-wert="${w}">${w}</button>`).join('')}</div>
        <button class="btn klein" data-gh-setzen="${a}">Übernehmen</button></div></div>`;
  }
  async function sicherungenLaden() {
    const box = document.getElementById('sich-liste'); if (!box || !AS.sicherung) return;
    try {
      const l = await AS.sicherung.liste();
      box.innerHTML = l.map(x => `<div class="st-zeile"><span class="l">${new Date(x.erstellt).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}<span class="mini" style="display:block">${Math.round((x.groesse || 0) / 1024)} KB${x.geraet ? ' · ' + AS.esc(x.geraet) : ''}</span></span><button class="btn klein" data-aktion="sich-hol" data-id="${x.id}">${AS.i('download-simple')}</button><button class="btn klein" data-aktion="sich-zurueck" data-id="${x.id}">${AS.i('arrow-counter-clockwise')}Wiederherstellen</button></div>`).join('') || '<p class="mini">Noch keine Sicherung. Die erste entsteht automatisch, sobald Daten da sind.</p>';
    } catch (e) { box.innerHTML = `<p class="mini">${AS.esc(AS.verstaendlich ? AS.verstaendlich(e.message) : e.message)}</p>`; }
  }
  function pDaten() {
    const zp = (AS.zeichenProtokoll || []).slice(-12).reverse();
    const fl = AS.fehlerListe ? AS.fehlerListe().slice().reverse() : [], zul = AS.sicherung ? AS.sicherung.zuletzt() : 0;
    setTimeout(sicherungenLaden, 0);
    const lk = AS.luecken ? AS.luecken() : [];
    return kopf('Daten', 'Sichern, einspielen und prüfen, was die App gerade tut.') + (lk.length ? `<div class="glas stp-k2 lk-k"><h3>${AS.i('puzzle-piece')}Damit die App richtig rechnet<span class="mini">${lk.length} offen</span></h3>${lk.map((x, i) => `<button class="lk-z" data-aktion="luecke" data-i="${i}"><span class="lk-c"></span><span class="l">${AS.esc(x.text)}</span><span class="mini">${AS.esc(x.wo)}</span></button>`).join('')}</div>` : '') + `<div class="glas stp-k2 sich-k"><div class="st-zeile"><span class="l">${AS.i('cloud-check')}Wöchentliche Sicherung<span class="mini" style="display:block">${zul ? 'zuletzt ' + new Date(zul).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }) : 'noch keine'} · ${AS.sync && AS.sync.verbunden() ? 'in deinem Konto, die letzten 8 Wochen' : 'auf diesem Gerät, melde dich für die Cloud an'}</span></span><button class="btn klein" data-aktion="sich-jetzt">${AS.i('cloud-arrow-up')}Jetzt sichern</button></div><div id="sich-liste"><p class="mini">lädt …</p></div></div>
      <details class="glas stp-k2 diag fehler-k"><summary>${AS.i('warning')}Fehler<span class="mini">${fl.length ? fl.length + ' gemerkt' : 'keine'}</span></summary>
      <p class="mini">Wenn etwas schiefgeht, steht es hier in normaler Sprache. Schick mir bei Problemen einen Screenshot davon.</p>
      ${fl.map(f => `<div class="st-zeile fz"><span class="l">${new Date(f.am).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}${f.wo ? ' · ' + AS.esc(f.wo) : ''}<span class="mini" style="display:block">${AS.esc(f.text)}</span><code>${AS.esc(f.roh)}</code></span></div>`).join('')}
      ${fl.length ? `<button class="btn klein" data-aktion="fehler-leeren">${AS.i('trash')}Liste leeren</button>` : ''}</details>
      <details class="glas stp-k2 diag"><summary>${AS.i('waveform')}Diagnose: Neuzeichnen<span class="mini">${zp.length ? zp.filter(z => z[2] === 'neu').length + ' von ' + zp.length + ' neu gezeichnet' : 'noch nichts'}</span></summary>
      <p class="mini">Zeigt, wann die aktuelle Seite wegen Daten neu gezeichnet wurde. Zuckt eine Seite, mach hiervon einen Screenshot.</p>
      ${zp.map(z => `<div class="st-zeile"><span class="l">${z[0]} · ${AS.esc(z[1])}</span><span class="mini">${z[2]}</span></div>`).join('') || ''}</details><div class="glas stp-k2">
      <div class="st-zeile"><span class="l">Sicherung herunterladen<span class="mini" style="display:block">Alle Daten und Fotos in einer Datei${S.d.einstellungen.exportZuletzt ? ', zuletzt ' + Z.kurz(S.d.einstellungen.exportZuletzt) : ''}. Am iPhone landet sie in der Dateien-App.</span></span><button class="btn klein" data-aktion="export">${AS.i('download-simple')}Export</button></div>
      <div class="st-zeile"><span class="l">Sicherung einspielen</span><label class="btn klein">${AS.i('upload-simple')}Import<input type="file" accept="application/json" data-aktion="import" hidden></label></div>
      <div class="st-zeile"><span class="l">Archiv</span><span class="mini">Einträge werden nach 90 Tagen gelöscht</span></div>
      <div class="st-zeile"><span class="l">Alles zurücksetzen</span><button class="btn klein rot" data-aktion="reset">${AS.i('trash')}Löschen</button></div>
      ${S.speicherOk ? '' : `<p class="mini" style="color:var(--warn)">${AS.i('warning')} Dieser Browser erlaubt gerade kein dauerhaftes Speichern.</p>`}</div>`;
  }

  /* ---------- Ereignisse ---------- */
  function klick(e) {
    if (sperre) return;
    const t = e.target;
    const b = t.closest('[data-bereich]'); if (b) return wechseln(b.dataset.bereich);
    if (t.closest('[data-zurueck]')) return zurueck();
    const lk = t.closest('[data-look]'); if (lk) return lookWechseln(lk.dataset.look, lk);
    const md = t.closest('.mod-w [data-modus]'); if (md) { speichern(d => { d.aussehen.modus = md.dataset.modus; }); AS.aussehenAnwenden(); AS.ton('klick'); const k = md.closest('.stp-k2'); if (k) k.outerHTML = modusKarte(A()); return; }
    const sl = t.closest('[data-stil]'); if (sl) { const id = sl.dataset.stil, def = (AS.STILE.find(x => x.id === id) || {}).akzent; speichern(d => { d.aussehen.stil = id; if (id === 'planer' && !d.aussehen.akzent && def) d.aussehen.akzent = def; }); AS.aussehenAnwenden(); AS.$$('[data-stil]', st.main).forEach(x => x.classList.toggle('an', x === sl)); AS.ton('klick'); return; }
    const ak = t.closest('[data-akz]'); if (ak) { speichern(d => d.aussehen.akzent = ak.dataset.akz); AS.aussehenAnwenden(); AS.$$('[data-akz]', st.main).forEach(x => x.classList.toggle('an', x === ak)); AS.ton('klick'); const m = AS.$('.mapp-btn', st.main); if (m && tempo() === 1) m.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 360, easing: FEDER }); return; }
    const sk = t.closest('[data-schrift]'); if (sk) { speichern(d => d.aussehen.schrift = sk.dataset.schrift); AS.aussehenAnwenden(); AS.$$('[data-schrift]', st.main).forEach(x => x.classList.toggle('an', x === sk)); AS.ton('klick'); const k = AS.$('.mapp-kopf b', st.main); if (k && tempo() === 1) k.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: WEICH }); return; }
    const nf = t.closest('[data-noxfragt]'); if (nf) { S.aendern(d => d.einstellungen.noxFragt = nf.dataset.noxfragt, 'still'); AS.$$('[data-noxfragt]', st.main).forEach(b => b.classList.toggle('an', b === nf)); AS.ton('klick'); return true; }
    if (t.closest('[data-pk-leeren]')) { AS.noxProtokoll.leeren(); const k = AS.$('.nox-pk', st.main); if (k) k.outerHTML = noxProtokollKarte(); AS.ton('zu'); return true; }
    if (t.closest('[data-gh-el]')) { AS.ton('klick'); AS.guthaben.elLaden().then(ghNeu); return true; }
    const ghw = t.closest('[data-gh-w] button'); if (ghw) { AS.$$('button', ghw.parentNode).forEach(b => b.classList.toggle('an', b === ghw)); AS.ton('klick'); return true; }
    const ghs = t.closest('[data-gh-setzen]'); if (ghs) { const a = ghs.dataset.ghSetzen, z = ghs.closest('.gh-z'), w = AS.$('[data-gh-w] .an', z); AS.guthaben.setzen(a, +String(AS.$('[data-gh-betrag]', z).value).replace(',', '.'), w ? w.dataset.wert : '€'); AS.ton('erledigt'); AS.hinweis && AS.hinweis('Guthaben übernommen, ab jetzt zählt die App mit.'); ghNeu(); return true; }
    const wnk = t.closest('[data-wn]'); if (wnk) { S.aendern(d => { d.einstellungen.weihnachten = Object.assign({ modus: 'auto', akzent: 'gold', ausschnitt: 'baum' }, d.einstellungen.weihnachten, { [wnk.dataset.wn]: wnk.dataset.wert }); }, 'still'); AS.ton('klick'); AS.weihnachten && AS.weihnachten.aktualisieren(); const k = wnk.closest('.stp-k2'); if (k) { const neu = document.createElement('div'); neu.innerHTML = wnKarte(); k.replaceWith(neu.firstElementChild); } return true; }
    if (t.closest('[data-a-reset]')) { AS.fragen('Aussehen zurücksetzen?', 'Look, Farbe, Glas, Ecken und Überschriften gehen zurück auf den Start. Deine Hintergründe bleiben.', 'Zurücksetzen', () => { speichern(d => { const hg = d.aussehen.hg; d.aussehen = Object.assign(AS.AUSSEHEN_STANDARD(), { hg }); }); AS.aussehenAnwenden(); AS.$('#stu-pane', st.main).innerHTML = pane('aussehen'); AS.ton('erledigt'); }); return; }
    const hs = t.closest('[data-hgs]'); if (hs) { st.hgSeite = hs.dataset.hgs; AS.$$('[data-hgs]', st.main).forEach(x => x.classList.toggle('an', x === hs)); AS.$('#hg-ed', st.main).parentNode.querySelector('h3').innerHTML = AS.i('image') + AS.esc(st.hgSeite === '_standard' ? 'Standard für alle Seiten' : hs.querySelector('b').textContent); hgAktualisieren(); AS.ton('klick'); return; }
    const ht = t.closest('[data-hgtyp]'); if (ht) { const typ = ht.dataset.hgtyp; hgSetzen(c => { c.typ = typ; if (typ === 'farbe' && !c.farbe) c.farbe = AS.AKZENTE[0]; }); AS.ton('klick'); if (typ === 'foto' && !(st.hgSeite === '_standard' ? A().hg.standard : A().hg.seiten[st.hgSeite]).bild) setTimeout(() => AS.$('#hg-datei', st.main)?.click(), 50); return; }
    const hf = t.closest('[data-hgf]'); if (hf) { hgSetzen(c => c.farbe = hf.dataset.hgf); AS.ton('klick'); return; }
    const gr = t.closest('[data-geraet]'); if (gr) return geraetWechseln(gr.dataset.geraet);
    const ww = t.closest('[data-w-weg]'); if (ww) { const el = ww.closest('.wk'); const f = () => widgetsSpeichern((S.d.widgets[st.geraet] || []).filter(x => x !== ww.dataset.wWeg), true); AS.ton('zu'); if (tempo() === 1) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }], { duration: 200 }).onfinish = f; else f(); return; }
    const wn = t.closest('[data-w-neu]'); if (wn) { widgetsSpeichern([...(S.d.widgets[st.geraet] || []), wn.dataset.wNeu], true); AS.ton('erledigt'); return; }
    const sa = t.closest('[data-sl-aus]'); if (sa && !sa.disabled) return seiteUmschalten(sa.dataset.slAus);
    const to = t.closest('[data-ton]'); if (to) { const alt = S.d.einstellungen.sounds; S.d.einstellungen.sounds = true; AS.ton(to.dataset.ton); S.d.einstellungen.sounds = alt; return; }
    if (klickTeil2(t)) return;
    const ak2 = t.closest('[data-aktion]'); if (!ak2) return;
    const a = ak2.dataset.aktion;
    if (a === 'sounds') { S.aendern(d => d.einstellungen.sounds = !d.einstellungen.sounds, 'still'); ak2.classList.toggle('an'); AS.ton('klick'); }
    else if (a === 'luecke') { const x = (AS.luecken() || [])[+ak2.dataset.i]; if (x) x.los(); }
    else if (a === 'farbrad') { const box = AS.$('#stl-rad', st.main); if (!box) return; box.hidden = !box.hidden; if (!box.hidden && !box.dataset.da && AS.farbrad) { box.dataset.da = '1'; let t0 = 0; AS.farbrad(box, A().akzent || AS.look().akzent, hex => { document.documentElement.style.setProperty('--akzent', hex); clearTimeout(t0); t0 = setTimeout(() => { speichern(d => d.aussehen.akzent = hex); AS.aussehenAnwenden(); AS.$$('[data-akz]', st.main).forEach(x => x.classList.remove('an')); }, 180); }); } }
    else if (a === 'bunt') { S.aendern(d => d.einstellungen.bunteBalken = !d.einstellungen.bunteBalken, 'alles'); ak2.classList.toggle('an'); AS.ton('klick'); }
    else if (a === 'bewegung') { S.aendern(d => d.einstellungen.wenigBewegung = !d.einstellungen.wenigBewegung, 'still'); ak2.classList.toggle('an'); document.body.classList.toggle('wenig-bewegung', S.d.einstellungen.wenigBewegung); AS.ton('klick'); }
    else if (a === 'gruss') { location.hash = '#/heute'; setTimeout(() => AS.seiten.heute.begruessungZeigen(), 300); }
    else if (a === 'rueckblick-an') { S.aendern(d => d.einstellungen.rueckblick = d.einstellungen.rueckblick === false, 'still'); ak2.classList.toggle('an', S.d.einstellungen.rueckblick !== false); AS.ton('klick'); }
    else if (a === 'rueckblick-zeigen') { AS.rueckblick && AS.rueckblick.zeigen(); }
    else if (a === 'sich-jetzt') { const b = e.target.closest('[data-aktion]'); b.disabled = true; AS.sicherung.anlegen('von Hand').then(() => { AS.ton('erledigt'); AS.hinweis('Sicherung angelegt'); sicherungenLaden(); }).catch(x => AS.fehlerMelden(x, 'Sicherung')).finally(() => b.disabled = false); }
    else if (a === 'sich-hol') { AS.sicherung.holen(e.target.closest('[data-id]').dataset.id).then(d => { const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'alltags-studio-sicherung.json'; l.click(); }).catch(x => AS.fehlerMelden(x, 'Sicherung laden')); }
    else if (a === 'sich-zurueck') { const id = e.target.closest('[data-id]').dataset.id; AS.fragen('Sicherung wiederherstellen?', 'Deine jetzigen Daten werden durch diesen Stand ersetzt. Vorher lege ich automatisch noch eine Sicherung vom jetzigen Stand an.', 'Wiederherstellen', async () => { try { await AS.sicherung.anlegen('vor Wiederherstellen'); const d = await AS.sicherung.holen(id); S.importieren(JSON.stringify(d)); S.aendern(() => { }, 'alles'); AS.ton('erledigt'); AS.hinweis('Sicherung wiederhergestellt'); } catch (x) { AS.fehlerMelden(x, 'Wiederherstellen'); } }); }
    else if (a === 'fehler-leeren') { AS.fehlerLeeren(); AS.ton('zu'); const p = AS.$('#stu-pane', st.main); if (p) p.innerHTML = pane('daten'); }
    else if (a === 'export') { const o = JSON.parse(S.exportieren()); if (AS.dateien) o._dateien = Object.assign({}, AS.dateien.alle()); S.aendern(d => d.einstellungen.exportZuletzt = Z.heute(), 'still'); const blob = new Blob([JSON.stringify(o)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'alltags-studio-' + Z.heute() + '.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000); AS.ton('erledigt'); }
    else if (a === 'reset') AS.fragen('Alles löschen?', 'Termine, Aufgaben, Journal und Einstellungen auf diesem Gerät werden gelöscht. Lade vorher eine Sicherung herunter, wenn du sie behalten willst.', 'Ja, löschen', () => { S.alles_loeschen(); AS.ton('zu'); AS.hinweis('Alles zurückgesetzt'); });
  }
  function klickTeil2(t) {
    const sch = (el, an) => { el.classList.toggle('an', an); if (an && tempo() === 1) el.closest('.st-zeile')?.animate([{ background: 'color-mix(in srgb,var(--akzent) 22%,transparent)' }, { background: 'transparent' }], { duration: 700 }); AS.ton('klick'); };
    const pu = t.closest('[data-push]'); if (pu) { pushAktion(pu.dataset.push); return true; }
    const kw = t.closest('[data-ki-weg]'); if (kw) { const a = kw.dataset.kiWeg; AS.fragen(KI_NAME[a] + '-Schlüssel entfernen?', 'Er wird vom Server gelöscht und gilt dann auf keinem Gerät mehr.', 'Entfernen', () => kiSpeichern(a, '', true)); return true; }
    const sy = t.closest('[data-sy]'); if (sy) { kontoAktion(sy.dataset.sy); return true; }
    const neuFigur = () => { const p = AS.$('#stu-pane', st.main); if (!p) return; const y = p.scrollTop; p.innerHTML = pane('figur'); p.scrollTop = y; };
    const an = t.closest('[data-anbieter]'); if (an) { S.aendern(d => d.einstellungen.stimme.anbieter = an.dataset.anbieter, 'still'); AS.ton('klick'); neuFigur(); return true; }
    const es = t.closest('[data-elsti]'); if (es) { const x = (S.d.einstellungen.stimme.el.stimmen || []).find(v => v.id === es.dataset.elsti); S.aendern(d => { d.einstellungen.stimme.el.stimme = es.dataset.elsti; d.einstellungen.stimme.el.stimmeName = x ? x.name : ''; }, 'still'); AS.$$('[data-elsti]', st.main).forEach(b => b.classList.toggle('an', b === es)); AS.ton('klick'); return true; }
    const em = t.closest('[data-elmod]'); if (em) { S.aendern(d => d.einstellungen.stimme.el.modell = em.dataset.elmod, 'still'); AS.$$('[data-elmod]', st.main).forEach(b => b.classList.toggle('an', b === em)); AS.ton('klick'); return true; }
    if (t.closest('[data-el-laden]')) { const stt = AS.$('#el-status', st.main); stt.textContent = 'lädt …'; AS.elStimmenLaden().then(l => { AS.ton('erledigt'); neuFigur(); }).catch(e => { AS.ton('fehler'); stt.textContent = e.message === '401' ? 'Schlüssel stimmt nicht' : e.message === 'kein Schlüssel' ? 'Erst den Schlüssel eintragen' : 'Keine Verbindung (' + e.message + ')'; }); return true; }
    const ke = t.closest('[data-kat-ed]'), kn = t.closest('[data-kat-neu]');
    if (ke || kn) { AS.kategorieFenster(ke ? ke.dataset.katEd : null, () => { const p = AS.$('#stu-pane', st.main); if (p) p.innerHTML = pane('kategorien'); }); return true; }
    const kzs = t.closest('[data-kzst]'); if (kzs) { kernZustand(kzs.dataset.kzst); return true; }
    const ns = t.closest('[data-noxs]'); if (ns) { const k = ns.dataset.noxs; S.aendern(d => d.nox[k] = !d.nox[k], 'still'); sch(ns, S.d.nox[k]); if (k === 'weckwort') { if (S.d.nox.weckwort) AS.nox.weckwortStarten(); else AS.nox.weckwortStopp(); } if (k === 'versteckt') AS.nox.sichtbarkeit(); return true; }
    const nt = t.closest('[data-noxt]'); if (nt) { const k = nt.dataset.noxt; if (k === 'briefing') AS.nox.briefing('tag'); if (k === 'reden') AS.nox.panelAuf(); if (k === 'erinnerung') AS.nox.erinnern({ text: 'Du wolltest heute noch das Berichtsheft schreiben.', seite: 'aufgaben', sel: '[data-spalte="heute"]' }); return true; }
    const gs = t.closest('[data-gd-st]'); if (gs) { S.aendern(d => { const g = d.nox.gedaechtnis.find(x => x.id === gs.dataset.gdSt); if (g) g.wichtig = !g.wichtig; }, 'still'); gs.classList.toggle('an'); AS.ton('klick'); return true; }
    const gw = t.closest('[data-gd-weg]'); if (gw) { const el = gw.closest('.gd-z'), f = () => { S.aendern(d => d.nox.gedaechtnis = d.nox.gedaechtnis.filter(x => x.id !== gw.dataset.gdWeg), 'still'); AS.$('#nox-gd', st.main).innerHTML = gedaechtnisHtml(); }; AS.ton('zu'); if (tempo() === 1) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(30px)' }], { duration: 220 }).onfinish = f; else f(); return true; }
    const fi = t.closest('[data-fig]');
    if (fi) {
      if (fi.dataset.fig === 'an') { S.aendern(d => d.einstellungen.figur.an = !d.einstellungen.figur.an, 'still'); sch(fi, E().figur.an); AS.nox && AS.nox.sichtbarkeit(); AS.$('.fig-buehne', st.main).classList.toggle('aus', !E().figur.an); }
      else { const alt = JSON.stringify(E().figur); E().figur.an = true; E().figur.momente.erledigt = true; AS.figurZeigen('erledigt'); Object.assign(E().figur, JSON.parse(alt)); AS.ton('erledigt'); }
      return true;
    }
    const fg = t.closest('[data-figgr]'); if (fg) { S.aendern(d => d.einstellungen.figur.groesse = fg.dataset.figgr, 'still'); AS.nox && AS.nox.neuGroesse(); AS.$$('[data-figgr]', st.main).forEach(b => b.classList.toggle('an', b === fg)); AS.ton('klick'); return true; }
    const mo = t.closest('[data-mom]'); if (mo) { const k = mo.dataset.mom; S.aendern(d => d.einstellungen.figur.momente[k] = !d.einstellungen.figur.momente[k], 'still'); sch(mo, E().figur.momente[k]); return true; }
    const sa = t.closest('[data-stimme]'); if (sa) { S.aendern(d => d.einstellungen.stimme.an = !d.einstellungen.stimme.an, 'still'); sch(sa, E().stimme.an); return true; }
    const sti = t.closest('[data-sti]'); if (sti) { S.aendern(d => d.einstellungen.stimme.stimme = sti.dataset.sti, 'still'); AS.$$('[data-sti]', st.main).forEach(b => b.classList.toggle('an', b === sti)); AS.ton('klick'); return true; }
    const ar = t.closest('[data-art]'); if (ar) { S.aendern(d => d.einstellungen.stimme.art = ar.dataset.art, 'still'); AS.$$('[data-art]', st.main).forEach(b => b.classList.toggle('an', b === ar)); AS.ton('klick'); return true; }
    if (t.closest('[data-hoeren]')) { hoeren(); return true; }
    const bi = t.closest('[data-bib]'); if (bi) { if (st.bibReiter === bi.dataset.bib) return true; st.bibReiter = bi.dataset.bib; AS.$$('[data-bib]', st.main).forEach(b => b.classList.toggle('an', b === bi)); const box = AS.$('#bib-in', st.main); box.innerHTML = st.bibReiter === 'schriften' ? bibSchriften() : bibSymbole(); if (tempo() === 1) box.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: WEICH }); AS.ton('klick'); return true; }
    const bn = t.closest('[data-bs-nutzen]'); if (bn) { speichern(d => d.aussehen.schrift = bn.dataset.bsNutzen); AS.aussehenAnwenden(); AS.$('#bib-in', st.main).innerHTML = bibSchriften(); AS.ton('erledigt'); const z = AS.$(`[data-bs="${bn.dataset.bsNutzen}"]`, st.main); if (z && tempo() === 1) z.animate([{ background: 'color-mix(in srgb,var(--akzent) 25%,transparent)' }, { background: 'transparent' }], { duration: 800 }); return true; }
    const bw = t.closest('[data-bs-weg]'); if (bw) { const id = bw.dataset.bsWeg, f = S.d.bibliothek.schriften.find(x => x.id === id); AS.fragen('Schrift entfernen?', `„${AS.esc(f.name)}“ wird gelöscht.`, 'Entfernen', () => { speichern(d => { d.bibliothek.schriften = d.bibliothek.schriften.filter(x => x.id !== id); if (d.aussehen.schrift === 'eigen:' + id) d.aussehen.schrift = 'schmal'; }); AS.dateiLoeschen(f.datei); AS.aussehenAnwenden(); AS.$('#bib-in', st.main).innerHTML = bibSchriften(); }); return true; }
    const iw = t.closest('[data-bi-weg]'); if (iw) { const id = iw.dataset.biWeg, x = S.d.bibliothek.icons.find(y => y.id === id), el = iw.closest('.bi'); const f = () => { speichern(d => d.bibliothek.icons = d.bibliothek.icons.filter(y => y.id !== id)); AS.dateiLoeschen(x.datei); el.remove(); }; AS.ton('zu'); if (tempo() === 1) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.5)' }], { duration: 200 }).onfinish = f; else f(); return true; }
    const mt = t.closest('[data-mt]');
    if (mt) {
      const k = mt.dataset.mt;
      if (k === 'an' && !E().mitteilungen.an) { mitteilungenAn().then(ok => { if (!ok) return; S.aendern(d => d.einstellungen.mitteilungen.an = true, 'still'); sch(mt, true); AS.$('.mt-opt', st.main).classList.remove('aus'); const [ek, et] = erlaubnis(), e = AS.$('.mt-erl', st.main); e.className = 'mt-erl ' + ek; e.textContent = et; AS.mitteilungenPlanen(); banner('Mitteilungen sind an. Ich erinnere dich rechtzeitig.'); }); return true; }
      S.aendern(d => { const m = d.einstellungen.mitteilungen; if (k === 'an') m.an = false; else if (k === 'ruhe') m.ruhe.an = !m.ruhe.an; else m[k] = m[k] === false; }, 'still');
      const m = E().mitteilungen, an = k === 'an' ? m.an : k === 'ruhe' ? m.ruhe.an : m[k] !== false; sch(mt, an); if (k === 'an') AS.$('.mt-opt', st.main).classList.toggle('aus', !an);
      if (an && k !== 'ruhe') banner({ termine: 'Teamsitzung um 09:00 Uhr, in 15 Minuten', aufgaben: '3 Aufgaben warten heute auf dich.', geburtstage: 'Mama hat heute Geburtstag.', vertraege: 'Kündigungsfrist Handyvertrag: noch 14 Tage.', schule: 'Morgen: Klassenarbeit Haushaltsrecht.', reisen: 'Morgen geht es los: Ostsee.', gewohnheiten: 'Noch offen: 20 Minuten lernen.' }[k]);
      AS.mitteilungenPlanen(); return true;
    }
    const vl = t.closest('[data-vorlauf]'); if (vl) { S.aendern(d => d.einstellungen.mitteilungen.vorlauf = +vl.dataset.vorlauf, 'still'); AS.$$('[data-vorlauf]', st.main).forEach(b => b.classList.toggle('an', b === vl)); AS.ton('klick'); AS.mitteilungenPlanen(); const v = +vl.dataset.vorlauf; banner(`Teamsitzung um 09:00 Uhr${v ? `, in ${v} Minuten` : ''}`); return true; }
    if (t.closest('[data-mt-test]')) { banner('Das ist eine Test-Mitteilung.'); AS.ton('hinweis'); AS.mitteilungSenden('Alltags-Studio', 'Das ist eine Test-Mitteilung.').then(ok => { if (!ok) AS.hinweis(('Notification' in window) && Notification.permission === 'granted' ? 'Die Mitteilung konnte nicht gesendet werden.' : 'Die Vorschau siehst du oben. Für echte Mitteilungen schalte sie zuerst ein.'); }); return true; }
    const bd = t.closest('[data-bed]'); if (bd) { const k = bd.dataset.bed; S.aendern(d => d.einstellungen.bedienung[k] = !d.einstellungen.bedienung[k], 'still'); sch(bd, E().bedienung[k]); if (k === 'wischen' && E().bedienung.wischen) wischDemo(); if (k === 'haptik' && E().bedienung.haptik && navigator.vibrate) navigator.vibrate(12); return true; }
    const kz = t.closest('[data-kz]'); if (kz) { AS.ton('klick'); if (tempo() === 1) AS.$$('kbd', kz).forEach((k, i) => k.animate([{ transform: 'none', boxShadow: '0 3px 0 rgba(0,0,0,.45)' }, { transform: 'translateY(3px)', boxShadow: '0 0 0 rgba(0,0,0,.45)', background: 'color-mix(in srgb,var(--akzent) 35%,rgba(255,255,255,.1))' }, { transform: 'none', boxShadow: '0 3px 0 rgba(0,0,0,.45)' }], { duration: 420, delay: i * 90 })); return true; }
    if (t.closest('[data-ws]')) { wischDemo(); return true; }
    if (t.closest('[data-sync-demo]')) { syncZeigen(); AS.ton('auf'); return true; }
    return false;
  }
  function eingabe(e) {
    const t = e.target;
    if (t.dataset.tempo !== undefined) { const v = +t.value; t.style.setProperty('--p', (v - .75) / .5 * 100 + '%'); AS.$('#w-tempo', st.main).textContent = tempoText(v); E().stimme.tempo = v; clearTimeout(eingabe.t); eingabe.t = setTimeout(() => S.aendern(() => { }, 'still'), 250); return; }
    if (t.id === 'bi-suche') { st.bibSuche = t.value; const q = t.value.toLowerCase(), alle = Object.keys(AS.ICONS).filter(n => !q || n.includes(q)).sort(); AS.$('#bi-alle', st.main).innerHTML = alle.map(n => `<div class="bi" title="${n}">${AS.i(n)}<span>${n}</span></div>`).join('') || '<p class="mini">Nichts gefunden.</p>'; return; }
    if (t.dataset.regler) {
      const id = t.dataset.regler, v = +t.value, min = +t.min, max = +t.max;
      t.style.setProperty('--p', (v - min) / (max - min) * 100 + '%'); AS.$('#w-' + id, st.main).textContent = v + (id === 'milch' ? ' %' : ' px');
      S.d.aussehen[id] = v; AS.aussehenAnwenden(); clearTimeout(eingabe.t); eingabe.t = setTimeout(() => speichern(() => { }), 250); return;
    }
    if (t.dataset.hgr) {
      const k = t.dataset.hgr, v = +t.value, min = +t.min, max = +t.max; t.style.setProperty('--p', (v - min) / (max - min) * 100 + '%'); AS.$('#w-hg' + k, st.main).textContent = v + (k === 'blur' ? ' px' : ' %');
      const c = st.hgSeite === '_standard' ? A().hg.standard : A().hg.seiten[st.hgSeite]; c[k] = v;
      const b = AS.$('.hgv-bild', st.main); if (b) { b.style.setProperty('--b', (c.blur || 0) / 3 + 'px'); b.style.setProperty('--d', (c.dunkel ?? 45) / 100); }
      AS.hintergrund(AS.aktiveSeite || 'studio'); clearTimeout(eingabe.t); eingabe.t = setTimeout(() => speichern(() => { }), 250);
    }
  }
  function aenderung(e) {
    const t = e.target, f = t.dataset.feld, v = t.value;
    if (f === 'name') S.aendern(d => d.profil.name = v.trim() || 'Rafa', 'profil');
    if (t.dataset.ki) kiSpeichern(t.dataset.ki, v);
    if (f === 'elpreis') S.aendern(d => d.einstellungen.stimme.el.preis = v === '' ? '' : Math.max(0, +v || 0), 'still');
    if (f === 'gehirn') S.aendern(d => d.einstellungen.gehirn = v, 'still');
    if (f === 'oamodell') S.aendern(d => d.einstellungen.openaiModell = v.trim() || 'gpt-4o-mini', 'still');
    if (f === 'modell') S.aendern(d => d.einstellungen.claude.modell = v.trim(), 'still');
    if (f === 'limit') S.aendern(d => d.einstellungen.claude.limit = Math.max(1, +v || 30), 'profil');
    if (f === 'mtzeit') { S.aendern(d => d.einstellungen.mitteilungen.aufgabenZeit = v || '08:00', 'still'); AS.mitteilungenPlanen(); }
    if (f === 'gwzeit') { S.aendern(d => d.einstellungen.mitteilungen.gewohnheitenZeit = v, 'still'); }
    if (f === 'ruhevon' || f === 'ruhebis') { S.aendern(d => d.einstellungen.mitteilungen.ruhe[f === 'ruhevon' ? 'von' : 'bis'] = v, 'still'); AS.mitteilungenPlanen(); }
    if (t.id === 'bib-schrift' && t.files[0]) {
      const datei = t.files[0], name = datei.name.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Eigene Schrift';
      AS.dateiSpeichern(datei).then(id => { const f2 = { id: S.id(), name, datei: id }; return AS.schriftLaden(f2).then(() => { speichern(d => d.bibliothek.schriften.push(f2)); const l = AS.$('#bib-in', st.main); l.innerHTML = bibSchriften(); const z = AS.$(`[data-bs="eigen:${f2.id}"]`, st.main); if (z && tempo() === 1) z.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: FEDER }); schriftLiveZeigen(f2); AS.ton('erledigt'); }); })
        .catch(x => { AS.ton('fehler'); AS.hinweis(x === 'gross' ? 'Die Schrift ist größer als 1,5 MB. Nimm am besten die WOFF2-Datei.' : x === 'voll' ? 'Der Speicher im Gerät ist voll.' : 'Die Datei konnte ich nicht lesen.'); });
    }
    if (t.id === 'bib-icon' && t.files.length) {
      [...t.files].forEach((datei, i) => AS.dateiSpeichern(datei, 2e5).then(id => { const x = { id: S.id(), name: datei.name.replace(/\.(svg|png)$/i, ''), datei: id }; speichern(d => d.bibliothek.icons.push(x)); const raster = AS.$('#bi-eigen', st.main), neuEl = document.createElement('div'); neuEl.className = 'bi'; neuEl.dataset.biEigen = x.id; neuEl.innerHTML = `<img src="${AS.dateiBild(id)}" alt=""><span>${AS.esc(x.name)}</span><button class="bi-x" data-bi-weg="${x.id}" title="Entfernen">${AS.i('x')}</button>`; raster.insertBefore(neuEl, AS.$('.bi-neu', raster)); if (tempo() === 1) neuEl.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.12)', offset: .7 }, { transform: 'none' }], { duration: 480, delay: i * 90, easing: 'cubic-bezier(.34,1.32,.64,1)', fill: 'backwards' }); AS.ton('erledigt'); }).catch(x => { AS.ton('fehler'); AS.hinweis(x === 'gross' ? `„${datei.name}“ ist zu groß (bis 200 KB).` : 'Das Symbol konnte ich nicht speichern.'); }));
    }
    if (t.dataset.aktion === 'import' && t.files[0]) t.files[0].text().then(async x => { if (AS.sicherung) await AS.sicherung.anlegen('vor dem Einspielen').catch(() => { }); try { const o = JSON.parse(x), f = o._dateien; delete o._dateien; S.importieren(JSON.stringify(o)); if (f && AS.dateien) AS.dateien.alleSchreiben(Object.assign({}, AS.dateien.alle(), f)); AS.ton('erledigt'); AS.hinweis(f ? 'Sicherung mit ' + Object.keys(f).length + ' Fotos eingespielt' : 'Sicherung eingespielt'); } catch (err) { AS.ton('fehler'); AS.hinweis('Die Datei passt nicht.'); } });
    if (t.id === 'hg-datei' && t.files[0]) AS.bildSpeichernGross(t.files[0]).then(id => { hgSetzen(c => { c.typ = 'foto'; c.bild = id; if (c.blur == null) c.blur = 0; if (c.dunkel == null) c.dunkel = 45; }, true); AS.ton('erledigt'); }).catch(x => { AS.ton('fehler'); AS.hinweis(x === 'voll' ? 'Der Speicher im Gerät ist voll. Mit der Cloud wird das mehr.' : 'Das Bild konnte ich nicht lesen.'); });
  }
  function ueber(e) {
    if (st.bereich !== 'hintergruende') return;
    const k = e.target.closest('[data-hgs]'), v = AS.$('#hgv', st.main); if (!v) return;
    const id = k ? (k.dataset.hgs === '_standard' ? 'heute' : k.dataset.hgs) : (st.hgSeite === '_standard' ? 'heute' : st.hgSeite);
    if (v.dataset.zeigt === id) return; v.dataset.zeigt = id;
    v.innerHTML = hgVorschau(id); if (tempo() === 1) AS.$('.hgv-bild', v).animate([{ opacity: .3 }, { opacity: 1 }], { duration: 260 });
  }

  AS.studioBereich = id => { st.bereich = id; if (location.hash.startsWith('#/studio')) { const p = AS.$('#stu-pane', st.main); if (p) p.innerHTML = pane(id); } else location.hash = '#/studio'; };
  AS.seiten.studio = {
    render(m) { st.main = m; render(); m.onclick = klick; m.oninput = eingabe; m.onchange = aenderung; m.onkeydown = null; m.onpointerover = ueber; },
    neu: ['alles']
  };
})();
