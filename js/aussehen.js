/* Aussehen: Looks, Akzentfarbe, Glas, Ecken, Überschriften, Hintergründe pro Seite, Reihenfolge der Seiten */
(function () {
  const S = AS.store;
  const DATEI_KEY = 'alltags-studio-dateien';

  AS.LOOKS = [
    { id: 'mitternacht', name: 'Mitternacht', akzent: '#3B8CFF', hell: '#8ec0ff', hg: ['#081127', '#060a16', '#070b18'], licht: ['rgba(59,140,255,.35)', 'rgba(155,140,255,.18)'], kugeln: ['#3B8CFF', '#FF9B6A', '#9B8CFF', '#4FD1E8'] },
    { id: 'eis', name: 'Eis', akzent: '#4FD1E8', hell: '#a6ecf7', hg: ['#06171f', '#050c12', '#061017'], licht: ['rgba(79,209,232,.32)', 'rgba(59,140,255,.2)'], kugeln: ['#4FD1E8', '#3B8CFF', '#9BE7FF', '#5FD39A'] },
    { id: 'graphit', name: 'Graphit', akzent: '#E8ECF4', hell: '#ffffff', hg: ['#15171c', '#0b0c10', '#101217'], licht: ['rgba(255,255,255,.14)', 'rgba(140,150,170,.12)'], kugeln: ['#9aa3b5', '#ffffff', '#5b6375', '#c7cedb'] },
    { id: 'violett', name: 'Violett', akzent: '#9B8CFF', hell: '#cdc5ff', hg: ['#120c27', '#09071a', '#0d0a1e'], licht: ['rgba(155,140,255,.36)', 'rgba(255,111,176,.16)'], kugeln: ['#9B8CFF', '#FF6FB0', '#6E7BFF', '#4FD1E8'] },
    { id: 'abendrot', name: 'Abendrot', akzent: '#FF9B6A', hell: '#ffc9ad', hg: ['#1f0f0c', '#120808', '#170b0a'], licht: ['rgba(255,155,106,.32)', 'rgba(255,111,176,.18)'], kugeln: ['#FF9B6A', '#FF6FB0', '#FFD36A', '#9B8CFF'] },
    { id: 'wald', name: 'Wald', akzent: '#5FD39A', hell: '#b2f0cf', hg: ['#08180f', '#050d09', '#07120c'], licht: ['rgba(95,211,154,.28)', 'rgba(79,209,232,.16)'], kugeln: ['#5FD39A', '#4FD1E8', '#FFD36A', '#3B8CFF'] }
  ];
  AS.AKZENTE = ['#3B8CFF', '#4FD1E8', '#5FD39A', '#FFD36A', '#FF9B6A', '#FF6FB0', '#9B8CFF', '#E8ECF4'];
  AS.SCHRIFTEN = [
    { id: 'schmal', name: 'Schmal', info: 'Archivo, schmal und kräftig' },
    { id: 'breit', name: 'Breit', info: 'Archivo, normale Breite' },
    { id: 'ruhig', name: 'Ruhig', info: 'Inter, ohne Großbuchstaben' }
  ];
  AS.AUSSEHEN_STANDARD = () => ({ modus: 'dunkel', stil: 'standard', look: 'mitternacht', akzent: '', blur: 30, milch: 10, ecken: 26, schrift: 'schmal', hg: { standard: { typ: 'look' }, seiten: {} } });

  const A = () => S.d.aussehen;
  AS.look = id => AS.LOOKS.find(l => l.id === (id || A().look)) || AS.LOOKS[0];
  const hexRgb = h => { const x = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); };
  const heller = (h, f = .45) => '#' + hexRgb(h).map(c => Math.round(c + (255 - c) * f).toString(16).padStart(2, '0')).join('');

  /* Verlauf eines Looks als CSS-Hintergrund */
  AS.lookVerlauf = (l, klein) => klein ? `radial-gradient(110% 90% at 80% -15%,${l.licht[0].replace(/[\d.]+\)$/, '.75)')},transparent 65%),radial-gradient(90% 80% at -10% 115%,${l.licht[1].replace(/[\d.]+\)$/, '.5)')},transparent 60%),linear-gradient(160deg,${l.hg[0]},${l.hg[1]} 60%,${l.hg[2]})` : `radial-gradient(1200px 800px at 75% -10%,${l.licht[0]},transparent 60%),radial-gradient(900px 700px at -10% 110%,${l.licht[1]},transparent 60%),linear-gradient(160deg,${l.hg[0]},${l.hg[1]} 60%,${l.hg[2]})`;
  AS.dateiBild = id => AS.dateien ? AS.dateien.bild(id) : null;
  AS.bildSpeichernGross = function (datei, max = 1800) {
    return new Promise((ok, fehler) => {
      const r = new FileReader();
      r.onload = () => { const img = new Image(); img.onload = () => { const f = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const url = c.toDataURL('image/jpeg', .82), id = S.id(); AS.dateien.setzen(id, url); ok(id); }; img.onerror = () => fehler('kein Bild'); img.src = r.result; };
      r.readAsDataURL(datei);
    });
  };

  /* Alles anwenden */
  /* Stile: Standard (wie bisher), Planer (css/stil-planer.css). Jeder Stil steckt in eigener Datei. */
  AS.STILE = [
    { id: 'standard', name: 'Standard', info: 'Glas und Looks wie bisher' },
    { id: 'planer', name: 'Planer', info: 'Dunkel, Leuchten, schmale Zahlen', akzent: '#FF5A1F' },
    { id: 'himmel', name: 'Himmel', info: 'Abendhimmel, helles Glas, Apple-Schrift', akzent: '#FF8A4C' }
  ];
  /* Hell und Dunkel (v0.46): dunkel, hell, wie das Gerät oder nach Tageszeit (Sonne über Sachsen-Anhalt) */
  AS.MODI = [
    { id: 'dunkel', name: 'Dunkel', icon: 'moon' },
    { id: 'hell', name: 'Hell', icon: 'sun' },
    { id: 'geraet', name: 'Wie das Gerät', icon: 'device-mobile' },
    { id: 'tageszeit', name: 'Nach Tageszeit', icon: 'sun-horizon' }
  ];
  // Sonnenauf- und -untergang (NOAA-Näherung, auf wenige Minuten genau), Standard: Magdeburg
  AS.sonne = function (datum = new Date(), lat = 52.13, lon = 11.63) {
    const rad = Math.PI / 180, t0 = new Date(datum.getFullYear(), 0, 0), tag = Math.floor((datum - t0) / 864e5);
    const g = 2 * Math.PI / 365 * (tag - 1);
    const zg = 229.18 * (7.5e-5 + 1.868e-3 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const dek = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + 9.07e-4 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.min(1, Math.max(-1, Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dek)) - Math.tan(lat * rad) * Math.tan(dek)))) / rad;
    const off = -datum.getTimezoneOffset(), auf = 720 - 4 * (lon + ha) - zg + off, unter = 720 - 4 * (lon - ha) - zg + off;
    const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m % 60)).padStart(2, '0').replace('60', '59');
    return { auf: Math.round(auf), unter: Math.round(unter), aufText: hm(auf), unterText: hm(unter) };
  };
  const geraetHell = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
  AS.modusJetzt = function () {
    const m = A().modus || 'dunkel';
    if (m === 'hell') return 'hell';
    if (m === 'geraet') return geraetHell() ? 'hell' : 'dunkel';
    if (m === 'tageszeit') { const d = new Date(), s = AS.sonne(d), min = d.getHours() * 60 + d.getMinutes(); return min >= s.auf && min < s.unter ? 'hell' : 'dunkel'; }
    return 'dunkel';
  };
  let letzterKlick = null;
  addEventListener('pointerdown', e => { letzterKlick = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
  function modusSetzen(neu) {
    const html = document.documentElement; if (html.dataset.modus === neu) return;
    const tauschen = () => { html.dataset.modus = neu; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = neu === 'hell' ? '#eef1f7' : '#070d1c'; };
    // sanfter Übergang (Überblendung), außer beim Start und bei „Weniger Bewegung“
    if (html.dataset.modus && document.startViewTransition && !document.body.classList.contains('wenig-bewegung') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // v0.47: Wurde gerade getippt (Knopf, Sprachbefehl ausgenommen), wächst das neue Aussehen als Kreis von dieser Stelle aus
      const p = letzterKlick && Date.now() - letzterKlick.t < 1500 ? letzterKlick : null;
      if (p) html.classList.add('vt-kreis');
      const vt = document.startViewTransition(tauschen); [vt.ready, vt.finished, vt.updateCallbackDone].forEach(pr => pr && pr.catch(() => { }));
      if (p) {
        vt.ready.then(() => { const r = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y));
          document.documentElement.animate({ clipPath: [`circle(0px at ${p.x}px ${p.y}px)`, `circle(${r}px at ${p.x}px ${p.y}px)`] }, { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }); }).catch(() => { });
        vt.finished.finally(() => html.classList.remove('vt-kreis')).catch(() => { });
      }
    }
    else tauschen();
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if ((A().modus || 'dunkel') === 'geraet') AS.aussehenAnwenden(); });
  setInterval(() => { if ((A().modus || 'dunkel') === 'tageszeit' && document.documentElement.dataset.modus !== AS.modusJetzt()) AS.aussehenAnwenden(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ['tageszeit', 'geraet'].includes(A().modus) && document.documentElement.dataset.modus !== AS.modusJetzt()) AS.aussehenAnwenden(); });

  AS.aussehenAnwenden = function () {
    const a = A(), l = AS.look(), st = AS.STILE.find(x => x.id === a.stil) || AS.STILE[0], akz = a.akzent || (st.akzent || l.akzent), root = document.documentElement.style;
    document.documentElement.dataset.stil = st.id;
    const hell = AS.modusJetzt() === 'hell'; modusSetzen(hell ? 'hell' : 'dunkel');
    root.setProperty('--akzent', akz); root.setProperty('--akzent-hell', a.akzent || st.akzent ? heller(akz) : l.hell); // im Hell-Modus überschreibt css/hell.css mit einer dunkleren Variante root.setProperty('--duo', heller(akz, .2));
    { const h = akz.replace('#', ''), r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); root.setProperty('--auf-akzent', (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55 ? '#10151f' : '#ffffff'); } // lesbare Schrift auf der Akzentfarbe
    root.setProperty('--blur', (matchMedia('(pointer: coarse)').matches ? Math.min(a.blur, 18) : a.blur) + 'px'); // v0.45.4: am Handy höchstens 18 px Glas-Unschärfe, darüber sieht man kaum Unterschied, rechnet aber deutlich mehr root.setProperty('--radius', a.ecken + 'px');
    const m = a.milch / 100;
    if (hell) root.setProperty('--glas', `linear-gradient(160deg,rgba(255,255,255,${(.72 + m).toFixed(3)}),rgba(255,255,255,${(.5 + m * .6).toFixed(3)})),rgba(255,255,255,.35)`); // Milch macht im Hellen weißer
    else root.setProperty('--glas', `linear-gradient(160deg,rgba(255,255,255,${m.toFixed(3)}),rgba(255,255,255,${(m * .35).toFixed(3)})),rgba(22,27,40,.48)`);
    document.body.classList.remove('kopf-breit', 'kopf-ruhig'); if (a.schrift === 'breit' || a.schrift === 'ruhig') document.body.classList.add('kopf-' + a.schrift);
    if (AS.eigeneSchriftAnwenden) AS.eigeneSchriftAnwenden();
    const hg = AS.$('.hg'); if (hg) { hg.style.background = AS.lookVerlauf(l); AS.$$('i', hg).forEach((k, i) => k.style.background = l.kugeln[i % l.kugeln.length]); }
    AS.hintergrund(AS.aktiveSeite || 'heute');
    if (AS.weihnachtenPruefen && AS._letzterStil !== st.id) { AS._letzterStil = st.id; AS.weihnachtenPruefen(); }
  };

  /* Hintergrund einer Seite: eigene Einstellung oder Standard */
  AS.hgFuer = id => { const h = A().hg; return h.seiten[id] && h.seiten[id].typ !== 'standard' ? h.seiten[id] : h.standard; };
  AS.hintergrund = function (id) {
    AS.aktiveSeite = id;
    const hg = AS.$('.hg'); if (!hg) return;
    let f = AS.$('.hg-foto', hg); if (!f) { f = document.createElement('div'); f.className = 'hg-foto'; hg.appendChild(f); }
    const c = AS.hgFuer(id), url = c.typ === 'foto' ? AS.dateiBild(c.bild) : null;
    hg.classList.toggle('mit-ebene', c.typ === 'foto' || c.typ === 'farbe');
    if (url) { f.style.backgroundImage = `url(${url})`; f.style.backgroundColor = ''; f.style.setProperty('--hg-blur', (c.blur || 0) + 'px'); f.style.setProperty('--hg-dunkel', (c.dunkel ?? 45) / 100); }
    else if (c.typ === 'farbe') { f.style.backgroundImage = `radial-gradient(1000px 700px at 70% -10%,${c.farbe}55,transparent 60%),linear-gradient(160deg,${c.farbe}22,#05080f 70%)`; f.style.setProperty('--hg-blur', '0px'); f.style.setProperty('--hg-dunkel', .15); }
    else { f.style.backgroundImage = ''; }
  };

  /* Seiten: eigene Reihenfolge und ausgeblendete Seiten */
  AS.navGefiltert = function () {
    const s = S.d.seiten || { reihenfolge: {}, aus: [] };
    return AS.NAV.map(g => {
      const r = s.reihenfolge[g.gruppe] || [], sortiert = [...g.seiten].sort((a, b) => { const ia = r.indexOf(a[0]), ib = r.indexOf(b[0]); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
      return Object.assign({}, g, { seiten: sortiert.filter(x => !s.aus.includes(x[0])) });
    });
  };
  AS.navSortiert = function () {
    const s = S.d.seiten || { reihenfolge: {}, aus: [] };
    return AS.NAV.map(g => { const r = s.reihenfolge[g.gruppe] || []; return Object.assign({}, g, { seiten: [...g.seiten].sort((a, b) => { const ia = r.indexOf(a[0]), ib = r.indexOf(b[0]); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); }) }); });
  };
})();
