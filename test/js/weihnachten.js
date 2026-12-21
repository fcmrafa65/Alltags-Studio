/* Weihnachtsmodus: ein echtes Wohnzimmer-Foto als Hintergrund, das lebt.
   Feuer flackert und wirft Licht in den Raum, Funken steigen auf, Lichterketten schimmern und funkeln,
   Kerzen flackern, hinter den Fenstern fällt Schnee (nur auf dem Glas, dank Maske).
   Läuft automatisch vom 1. Dezember bis 6. Januar, im Studio auch dauerhaft an oder aus. */
(function () {
  const S = AS.store, E = () => S.d.einstellungen.weihnachten || { modus: 'auto', akzent: 'gold', ausschnitt: 'baum' };
  const FEUER = { x0: .205, x1: .335, y0: .50, y1: .69 }, KAMIN = { x: .27, y: .6 }, FOKUS = { baum: .74, kamin: .27 };
  const ruhig = () => S.d.einstellungen.wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cv, x, W, H, D, fit, vig, korn, basis, deckel, letzt = 0, SR = null, M = 24, funke, flamme, bild, maske, punkte = null, laeuft = false, rahmen = 0, andere = false, t0 = performance.now();
  let mx = 0, my = 0, zx = 0, zy = 0;
  const schnee = document.createElement('canvas'), sx = schnee.getContext('2d');

  function zeitraum(d = new Date()) { const m = d.getMonth(), t = d.getDate(); return m === 11 || (m === 0 && t <= 6); }
  // Im Stil „Himmel“ ruht die Weihnachtsszene (der Himmel ist dort der Hintergrund)
  function aktiv() { const m = E().modus; if (((S.d.aussehen || {}).stil) === 'himmel') return false; return m === 'an' || (m === 'auto' && zeitraum()); }

  function sprite(r, innen, mitte) { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2); const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, innen); gr.addColorStop(.22, mitte); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c; }
  function groesse() {
    if (!cv || !bild || !bild.complete) return;
    // Handys rechnen mit etwas weniger Auflösung, das spart Akku und sieht durch die Körnung gleich aus
    if (!bild || !bild.naturalWidth) return; // Bild noch nicht geladen
    D = 1; // v0.45.3: das Bild liegt hinter Glas, mehr Auflösung sieht man nicht, kostet aber jedes Bild Rechenzeit
    W = cv.width = Math.round(innerWidth * D); H = cv.height = Math.round(innerHeight * D);
    const s = Math.max(W / bild.width, H / bild.height) * 1.06, bw = bild.width * s, bh = bild.height * s;
    const f = innerWidth < 860 ? (FOKUS[E().ausschnitt] || .74) : .5;
    fit = { bw, bh, ox: Math.min(0, Math.max(W - bw, W / 2 - f * bw)), oy: (H - bh) * .5 };
    vig = document.createElement('canvas'); vig.width = W; vig.height = H; const v = vig.getContext('2d'), vg = v.createRadialGradient(W * .5, H * .5, Math.min(W, H) * .3, W * .5, H * .5, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,4,0,.5)'); v.fillStyle = vg; v.fillRect(0, 0, W, H);
    if (!korn) { korn = document.createElement('canvas'); korn.width = korn.height = 256; const kg = korn.getContext('2d'), id = kg.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const g = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = g; id.data[i + 3] = 10; } kg.putImageData(id, 0, 0); }
    // v0.45.3: Foto einmal in ein Grundbild (mit Rand für die Mausbewegung), Abdunklung, Vignette und Korn einmal in eine Deckschicht
    M = Math.round(24 * D); basis = document.createElement('canvas'); basis.width = W + 2 * M; basis.height = H + 2 * M; basis.getContext('2d').drawImage(bild, fit.ox + M, fit.oy + M, bw, bh);
    // Schnee nur im Bereich des Fensters rechnen, nicht auf dem ganzen Bildschirm
    { const [ax, ay] = [fit.ox + .57 * bw - M, fit.oy - M], [bx, by] = [fit.ox + 1.0 * bw + M, fit.oy + .64 * bh + M], l = Math.max(0, Math.floor(ax)), o = Math.max(0, Math.floor(ay)); SR = { l, o, w: Math.max(1, Math.min(W, Math.ceil(bx)) - l), h: Math.max(1, Math.min(H, Math.ceil(by)) - o) }; schnee.width = SR.w; schnee.height = SR.h; }
    deckelBauen();
    const r = Math.max(5, bw / 1600 * 7); funke = sprite(r, 'rgba(255,250,228,.95)', 'rgba(255,206,120,.42)'); flamme = sprite(r * 3.4, 'rgba(255,236,180,.62)', 'rgba(255,160,60,.24)');
    // v0.45.3: die ruhig glimmenden Lichter (gut 700 Stück) einmal ins Grundbild backen; pro Bild werden nur noch die funkelnden und die Kerzen gemalt
    if (punkte) { const bx = basis.getContext('2d'); bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = .12;
      for (const p of punkte) { if (p.gross || p.funkelt) continue; const px = fit.ox + M + p.u * bw, py = fit.oy + M + p.v * bh; bx.drawImage(funke, px - funke.width / 2, py - funke.height / 2); }
      bx.globalAlpha = 1; bx.globalCompositeOperation = 'source-over'; }
    if (!laeuft) zeichnen(performance.now());
  }
  const flocken = Array.from({ length: 140 }, () => ({ u: .6 + Math.random() * .4, v: Math.random() * .62, sp: .015 + Math.random() * .035, r: .5 + Math.random() * 1.3, w: Math.random() * 6 }));
  const funken = [];
  const pt = (u, v, kx, ky) => [fit.ox + kx + u * fit.bw, fit.oy + ky + v * fit.bh];

  function deckelBauen() {
    if (!W || !vig || !korn) return;
    deckel = deckel || document.createElement('canvas'); deckel.width = W; deckel.height = H; const d = deckel.getContext('2d');
    d.fillStyle = andere ? 'rgba(14,8,4,.55)' : 'rgba(14,8,4,.18)'; d.fillRect(0, 0, W, H);
    const lg = d.createLinearGradient(0, 0, 0, H * .42); lg.addColorStop(0, 'rgba(10,5,2,.55)'); lg.addColorStop(1, 'rgba(10,5,2,0)'); d.fillStyle = lg; d.fillRect(0, 0, W, H * .42);
    d.drawImage(vig, 0, 0); d.fillStyle = d.createPattern(korn, 'repeat'); d.fillRect(0, 0, W, H);
  }
  function zeichnen(now) {
    if (!fit || !punkte || !basis || !deckel || !isFinite(fit.bw) || !isFinite(fit.ox) || fit.bw <= 0) return; // Bildmaße noch unbekannt
    const t = (now - t0) / 1000, b = ruhig() ? 0 : 1;
    mx += (zx - mx) * .04; my += (zy - my) * .04;
    const kx = Math.round(-mx * 16 * D * b), ky = Math.round(-my * 9 * D * b);
    x.save();
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.drawImage(basis, kx - M, ky - M);
    // Schnee nur auf dem Fensterglas
    if (maske && maske.complete) {
      sx.setTransform(1, 0, 0, 1, -SR.l, -SR.o); sx.globalCompositeOperation = 'source-over'; sx.clearRect(SR.l, SR.o, SR.w, SR.h); sx.fillStyle = 'rgba(240,245,255,.85)';
      for (const f of flocken) { f.v += f.sp * .0035 * b; if (f.v > .62) { f.v = 0; f.u = .6 + Math.random() * .4; } const [px, py] = pt(f.u + Math.sin(t * .8 + f.w + f.v * 14) * .003, f.v, kx, ky); sx.beginPath(); sx.arc(px, py, f.r * D * fit.bw / 2400, 0, 7); sx.fill(); }
      sx.globalCompositeOperation = 'destination-in'; sx.drawImage(maske, fit.ox + kx, fit.oy + ky, fit.bw, fit.bh);
      sx.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(schnee, SR.l, SR.o);
    }
    // Feuer, Funken und Kaminlicht
    const fl = .62 + .22 * Math.sin(t * 8.3 * b) * Math.sin(t * 3.1 * b + 1) + .12 * Math.sin(t * 19 * b) + .06 * Math.sin(t * 31 * b);
    x.globalCompositeOperation = 'lighter';
    const [fx0, fy0] = pt(FEUER.x0, FEUER.y0, kx, ky), [fx1, fy1] = pt(FEUER.x1, FEUER.y1, kx, ky), fcx = (fx0 + fx1) / 2, fcy = fy0 + (fy1 - fy0) * .62;
    let g = x.createRadialGradient(fcx, fcy, 0, fcx, fcy, (fx1 - fx0) * .6); g.addColorStop(0, `rgba(255,170,60,${.30 * fl})`); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(fx0 - (fx1 - fx0), fy0 - (fy1 - fy0), (fx1 - fx0) * 3, (fy1 - fy0) * 3);
    if (b && Math.random() < .35) funken.push({ u: .255 + Math.random() * .05, v: .625, vu: (Math.random() - .5) * .0006, vv: -.0018 - Math.random() * .0018, a: 1 });
    for (let i = funken.length - 1; i >= 0; i--) { const f = funken[i]; f.u += f.vu + Math.sin(t * 6 + i) * .0002; f.v += f.vv; f.a -= .018; if (f.a <= 0 || f.v < FEUER.y0 + .02) { funken.splice(i, 1); continue; } const [px, py] = pt(f.u, f.v, kx, ky); x.globalAlpha = f.a; x.fillStyle = 'rgb(255,190,90)'; x.fillRect(px, py, 1.6 * D, 1.6 * D); }
    x.globalAlpha = 1;
    const [kpx, kpy] = pt(KAMIN.x, KAMIN.y, kx, ky), R = fit.bw * .42; g = x.createRadialGradient(kpx, kpy, 0, kpx, kpy, R); g.addColorStop(0, `rgba(255,140,50,${.13 * fl})`); g.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = g; x.fillRect(kpx - R, kpy - R, R * 2, R * 2);
    // Lichterketten und Kerzen
    for (const p of punkte) {
      const [px, py] = pt(p.u, p.v, kx, ky); if (px < -40 || px > W + 40) continue;
      if (p.gross) { const a = .5 + .22 * Math.sin(t * p.hz * 3 * b + p.ph) * Math.sin(t * p.hz * 1.3 * b + p.ph * 2) + .1 * Math.sin(t * 15 * b + p.ph); x.globalAlpha = Math.max(0, a) * .7; x.drawImage(flamme, px - flamme.width / 2, py - flamme.height / 2); }
      else if (p.funkelt) { const a = p.funkelt ? Math.pow(Math.max(0, Math.sin(t * p.tempo * b + p.ph)), 6) * .9 : .12 + .08 * Math.sin(t * p.tempo * 1.7 * b + p.ph); if (a < .02) continue; x.globalAlpha = a; x.drawImage(funke, px - funke.width / 2, py - funke.height / 2); }
    }
    x.restore(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    // Lesbarkeit: Abdunklung, Vignette und Korn kommen fertig aus der Deckschicht
    x.drawImage(deckel, 0, 0);
  }
  // v0.45.3: Feuer, Schnee und Lichter reichen mit 20 Bildern pro Sekunde, statt 60-mal den ganzen Bildschirm neu zu malen
  // Nach 45 s ohne Eingabe bleibt die Szene als Standbild stehen, bis wieder etwas passiert
  function schleife(now) { if (!laeuft) return; if (now - letzt >= 50 && !document.body.classList.contains('am-scrollen') && !(AS.letzteEingabe && now - AS.letzteEingabe > 45000)) { letzt = now; zeichnen(now); } rahmen = requestAnimationFrame(schleife); }
  function starten() {
    // Bei „Weniger Bewegung“ ein ruhiges Standbild statt Animation
    // Auf allen Seiten außer Heute ist der Raum stark abgedunkelt: dort reicht ein ruhiges Standbild (spart viel Akku und Ruckeln)
    if (ruhig() || andere) { laeuft = false; cancelAnimationFrame(rahmen); zeichnen(performance.now()); return; }
    if (laeuft) return; laeuft = true; rahmen = requestAnimationFrame(schleife);
  }
  function stoppen() { laeuft = false; cancelAnimationFrame(rahmen); }

  async function einschalten() {
    document.documentElement.classList.add('weihnachten');
    document.documentElement.classList.toggle('wn-gold', E().akzent !== 'eigen');
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'wn-szene'; cv.setAttribute('aria-hidden', 'true'); x = cv.getContext('2d');
      const hg = document.querySelector('.hg'); hg ? hg.after(cv) : document.body.prepend(cv);
      addEventListener('resize', groesse);
      addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; zx = e.clientX / innerWidth - .5; zy = e.clientY / innerHeight - .5; }, { passive: true });
    }
    if (!punkte) {
      try { const r = await fetch('bilder/weihnachten-lichter.json'); punkte = (await r.json()).map(([u, v, g]) => ({ u, v, gross: !!g, ph: Math.random() * 6.28, tempo: .5 + Math.random() * 1.5, funkelt: Math.random() < .14, hz: 2 + Math.random() * 3 })); } catch (e) { punkte = []; }
    }
    if (!bild) {
      bild = new Image(); bild.decoding = 'async'; bild.src = innerWidth * (devicePixelRatio || 1) > 1700 ? 'bilder/weihnachten-gross.jpg' : 'bilder/weihnachten.jpg';
      maske = new Image(); maske.src = 'bilder/weihnachten-maske.png';
      await new Promise(res => { bild.onload = res; bild.onerror = res; });
    } else if (!bild.complete) await new Promise(res => { bild.addEventListener('load', res, { once: true }); bild.addEventListener('error', res, { once: true }); });
    // Inzwischen ausgeschaltet? Dann nichts mehr einblenden
    if (!aktiv()) return;
    cv.classList.add('da');
    seiteGewechselt(AS.aktiveSeite || 'heute');
    groesse(); starten();
  }
  function ausschalten() {
    document.documentElement.classList.remove('weihnachten', 'wn-gold');
    stoppen(); if (cv) cv.classList.remove('da');
  }
  function seiteGewechselt(id) { const vorher = andere; andere = id !== 'heute'; if (vorher !== andere || !deckel) deckelBauen(); if (cv && cv.classList.contains('da') && !document.hidden) starten(); else zeichnen(performance.now()); }
  AS.weihnachtenPruefen = () => aktualisieren();
  function aktualisieren() { aktiv() ? einschalten() : ausschalten(); if (cv && aktiv()) { document.documentElement.classList.toggle('wn-gold', E().akzent !== 'eigen'); groesse(); starten(); } }

  // Seitenwechsel mitbekommen (Heute zeigt den Raum heller als die anderen Seiten)
  const altHg = AS.hintergrund;
  AS.hintergrund = function (id) { altHg && altHg.apply(this, arguments); if (cv) seiteGewechselt(id); };
  document.addEventListener('visibilitychange', () => { if (!cv || !aktiv()) return; document.hidden ? stoppen() : starten(); });
  // Um Mitternacht prüfen, ob der Zeitraum beginnt oder endet
  setInterval(() => { const soll = aktiv(), ist = document.documentElement.classList.contains('weihnachten'); if (soll !== ist) aktualisieren(); }, 60000);

  /* ---------- Adventskalender-Widget ---------- */
  function adventsSonntage(jahr) { const h = new Date(jahr, 11, 24), a4 = new Date(jahr, 11, 24 - h.getDay()); return [3, 2, 1, 0].map(w => new Date(jahr, a4.getMonth(), a4.getDate() - w * 7)); }
  function wAdvent() {
    const d = new Date(), m = d.getMonth(), t = d.getDate(), j = d.getFullYear();
    let zahl = '', titel = '', mini = '';
    if (m === 11 && t < 24) { zahl = 24 - t; titel = zahl === 1 ? 'Tag bis Heiligabend' : 'Tage bis Heiligabend'; mini = 'Tür ' + t; }
    else if (m === 11 && t === 24) { zahl = '24'; titel = 'Heute ist Heiligabend'; mini = 'Tür 24'; }
    else if (m === 11 && t <= 26) { zahl = t; titel = 'Frohe Weihnachten'; mini = t === 25 ? '1. Feiertag' : '2. Feiertag'; }
    else if (m === 11) { zahl = 31 - t || '31'; titel = t === 31 ? 'Heute ist Silvester' : (31 - t === 1 ? 'Tag bis Silvester' : 'Tage bis Silvester'); mini = 'Zwischen den Jahren'; }
    else if (m === 0) { zahl = j; titel = 'Frohes neues Jahr'; mini = t === 6 ? 'Heilige Drei Könige' : t + '. Januar'; }
    else { const h = new Date(j, 11, 24); zahl = Math.ceil((h - d) / 864e5); titel = 'Tage bis Heiligabend'; mini = 'Vorfreude'; }
    const so = adventsSonntage(m === 0 ? j - 1 : j), heute0 = new Date(j, m, t), kerzen = m === 0 ? 4 : so.filter(x => x <= heute0).length;
    const hm = AS.zeit.jetztHM(), naechster = (AS.termineAm ? AS.termineAm(AS.zeit.heute()) : S.d.termine.filter(x => x.datum === AS.zeit.heute())).filter(x => x.start && x.start >= hm).sort((a, b) => a.start.localeCompare(b.start))[0];
    return `<h3>${AS.i('star')}Adventskalender<span class="mini">${AS.esc(mini)}</span></h3>
      <div class="adv"><b class="adv-z">${zahl}</b><div class="adv-t"><strong>${AS.esc(titel)}</strong><span>${naechster ? `Als Nächstes: ${naechster.start} ${AS.esc(naechster.titel)}` : 'Heute stehen keine Termine mehr an.'}</span></div></div>
      <div class="kerzen" role="img" aria-label="${kerzen} von 4 Adventskerzen brennen">${[0, 1, 2, 3].map(i => `<i class="${i < kerzen ? 'an' : ''}"></i>`).join('')}</div>`;
  }
  if (AS.WIDGETS) AS.WIDGETS.advent = { name: 'Adventskalender', icon: 'star', w: 2, h: 1, render: wAdvent };
  // Einmalig im Zeitraum: Adventskalender unten auf die Startseite legen (lässt sich unter „Bearbeiten“ entfernen)
  if (aktiv() && !S.d.einstellungen.adventV23) S.aendern(d => {
    d.einstellungen.adventV23 = true;
    for (const g of ['pc', 'tablet', 'handy']) { const l = d.widgets[g] = d.widgets[g] || []; if (!l.includes('advent')) l.push('advent'); }
  }, 'still');

  AS.weihnachten = { aktiv, zeitraum, aktualisieren };
  // Änderungen von anderen Geräten (Sync) übernehmen
  if (S.an) S.an('alles', () => setTimeout(aktualisieren, 0));
  // v0.46.1: Das große Weihnachtsbild (bis 300 KB) erst nach dem ersten Bild der App laden, damit Heute schneller steht; es blendet weich ein
  const spaeterEin = () => (window.requestIdleCallback || setTimeout)(() => { if (aktiv()) einschalten(); }, { timeout: 1500 });
  if (aktiv()) { if (document.readyState === 'complete') spaeterEin(); else addEventListener('load', spaeterEin, { once: true }); }
})();
