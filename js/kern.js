/* Nox-Kern: Nox als leuchtender Kern aus Ringen, die sich gegeneinander drehen.
   Zustände: ruhig, hoert, denkt, spricht, schlaeft. Reagiert auf die Lautstärke (Mikrofon oder Stimme von Nox).
   AS.kern(host, { zustand: () => 'ruhig', pegel: () => 0..1 }) liefert { hochfahren(), blitz(), stopp() }. */
(function () {
  const TAU = Math.PI * 2;
  const FARBE = { ring: '79,163,255', hell: '185,220,255', kern: '232,244,255' };
  const ZIEL = { // Drehgeschwindigkeit der vier Ringe in Grad pro Sekunde
    ruhig: [4, -7, 10, -14], hoert: [8, -14, 22, -30], denkt: [24, -70, 110, -180], spricht: [6, -10, 18, -26], schlaeft: [1.5, -2.5, 3, -4]
  };
  // v0.46.1: Systemeinstellung einmal abfragen statt in jedem Bild (spart Rechenzeit)
  const rmq = matchMedia('(prefers-reduced-motion: reduce)'); let rmAn = rmq.matches; rmq.addEventListener && rmq.addEventListener('change', e => { rmAn = e.matches; });
  const wenig = () => (AS.store && AS.store.d && AS.store.d.einstellungen.wenigBewegung) || rmAn;
  const alle = new Set();
  let schleife = 0;

  AS.kern = function (host, opt = {}) {
    const cv = document.createElement('canvas'); cv.className = 'kern-cv'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    const k = { host, cv, ctx: cv.getContext('2d'), opt, w: [0, 0, 0, 0], v: [...ZIEL.ruhig], t: Math.random() * 10, ks: 1, auf: 1, blitzT: 0, groesse: 0, dpr: 1 };
    k.hochfahren = () => { k.auf = 0; };
    k.blitz = () => { k.blitzT = 1; };
    k.stopp = () => { alle.delete(k); cv.remove(); };
    alle.add(k);
    if (!schleife) schleife = requestAnimationFrame(laufen);
    return k;
  };

  let zuletzt = performance.now();
  // v0.46.1: In Ruhe reichen 30 Bilder pro Sekunde (halbe Arbeit für Akku und Prozessor), beim Zuhören, Denken und Sprechen volle 60
  const ruhig = k => { const z = (k.opt.zustand && k.opt.zustand()) || 'ruhig'; return (z === 'ruhig' || z === 'schlaeft') && k.auf >= 1 && !(k.blitzT > 0); };
  function laufen(jetzt) {
    const roh = (jetzt - zuletzt) / 1000;
    // v0.45.4: beim Scrollen ruht der Kern; nach 45 s ohne Eingabe atmet er nur noch mit 12 Bildern pro Sekunde
    if ((roh < (AS.letzteEingabe && jetzt - AS.letzteEingabe > 45000 ? 1 / 12 : 1 / 34) || document.body.classList.contains('am-scrollen')) && [...alle].every(ruhig)) { schleife = requestAnimationFrame(laufen); return; }
    const dt = Math.min(.05, roh); zuletzt = jetzt;
    if (!document.hidden) for (const k of alle) { if (!k.cv.isConnected) { alle.delete(k); continue; } zeichnen(k, dt); }
    schleife = alle.size ? requestAnimationFrame(laufen) : 0;
  }

  function messen(k) {
    const r = k.host.getBoundingClientRect(), s = Math.round(Math.min(r.width, r.height)), dpr = Math.min(2, devicePixelRatio || 1);
    if (!s) return false;
    if (s !== k.groesse || dpr !== k.dpr) { k.groesse = s; k.dpr = dpr; k.cv.width = k.cv.height = s * dpr; k.cv.style.width = k.cv.style.height = s + 'px'; }
    return true;
  }

  function bogen(c, r, a0, a1) { c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke(); }

  function zeichnen(k, dt) {
    if (k.host.offsetParent === null && getComputedStyle(k.host).position !== 'fixed') return; // unsichtbar
    if (!messen(k)) return;
    const still = wenig(), z = (k.opt.zustand && k.opt.zustand()) || 'ruhig', ziel = ZIEL[z] || ZIEL.ruhig;
    const pegel = Math.max(0, Math.min(1, (k.opt.pegel && k.opt.pegel()) || 0));
    k.t += still ? dt * .3 : dt;
    // Geschwindigkeiten weich nachziehen, damit Zustandswechsel nicht ruckeln
    for (let i = 0; i < 4; i++) { k.v[i] += (ziel[i] - k.v[i]) * Math.min(1, dt * 3); k.w[i] += (still ? 0 : k.v[i]) * dt * Math.PI / 180; }
    if (k.auf < 1) k.auf = Math.min(1, k.auf + dt / (still ? .01 : 1.4));
    if (k.blitzT > 0) k.blitzT = Math.max(0, k.blitzT - dt * 1.4);
    const t = k.t;
    let ks = 1;
    if (still) ks = 1 + .03 * Math.sin(t * 2);
    else if (z === 'ruhig') ks = 1 + .07 * Math.sin(t * 2);
    else if (z === 'schlaeft') ks = .82 + .05 * Math.sin(t * 1.1);
    else if (z === 'denkt') ks = .86 + .05 * Math.sin(t * 8);
    else if (z === 'hoert') ks = 1 + (pegel ? pegel * .55 : .2 * Math.abs(Math.sin(t * 5) * Math.sin(t * 2.7)));
    else if (z === 'spricht') ks = 1 + (pegel ? pegel * .6 : .32 * Math.abs(Math.sin(t * 11) * Math.sin(t * 3.1)));
    k.ks += (ks - k.ks) * Math.min(1, dt * 14);

    const c = k.ctx, S = k.groesse, u = S / 230, klein = S < 90, dim = z === 'schlaeft' ? .45 : 1;
    const ein = i => { const p = Math.max(0, Math.min(1, k.auf * 1.6 - i * .2)); return 1 - Math.pow(1 - p, 3); }; // Ringe fahren nacheinander hoch
    c.setTransform(k.dpr, 0, 0, k.dpr, 0, 0); c.clearRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.scale(u, u); c.lineCap = 'round';
    c.shadowColor = `rgba(${FARBE.ring},.9)`; c.shadowBlur = (klein ? 6 : 14) * (1 + k.blitzT);

    // 1. Skala außen
    let e = ein(0); c.save(); c.rotate(k.w[0]); c.scale(.7 + .3 * e, .7 + .3 * e); c.globalAlpha = e * dim;
    const n = klein ? 36 : 72;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, lang = i % (n / 12) === 0, l = lang ? 10 : 4;
      c.strokeStyle = `rgba(${FARBE.ring},${lang ? .95 : .45})`; c.lineWidth = lang ? 2.4 : 1.2;
      c.beginPath(); c.moveTo(Math.cos(a) * 104, Math.sin(a) * 104); c.lineTo(Math.cos(a) * (104 - l), Math.sin(a) * (104 - l)); c.stroke();
    }
    c.restore();
    // 2. Drei helle Bögen
    e = ein(1); c.save(); c.rotate(k.w[1]); c.globalAlpha = e * dim; c.strokeStyle = `rgba(${FARBE.hell},.95)`; c.lineWidth = klein ? 5 : 3.4;
    [[0, 1.1], [1.6, 2.4], [3.4, 5]].forEach(([a, b]) => bogen(c, 86, a, a + (b - a) * e));
    c.restore();
    // 3. Segmentring, pulsiert beim Sprechen
    e = ein(2); const seg = z === 'spricht' || z === 'hoert' ? 1 + .06 * (pegel || Math.abs(Math.sin(t * 9))) : 1;
    c.save(); c.rotate(k.w[2]); c.scale(seg * (.6 + .4 * e), seg * (.6 + .4 * e)); c.globalAlpha = e * dim; c.strokeStyle = `rgba(${FARBE.ring},.8)`; c.lineWidth = klein ? 10 : 8; c.lineCap = 'butt';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bogen(c, 66, a + .06, a + .4); }
    c.restore(); c.lineCap = 'round';
    // 4. Innerer Ring mit Lauflicht
    e = ein(3);
    if (!klein) { c.save(); c.rotate(k.w[3]); c.globalAlpha = e * .6 * dim; c.strokeStyle = `rgba(${FARBE.hell},.8)`; c.lineWidth = 1; c.setLineDash([2, 7]); bogen(c, 48, 0, TAU); c.setLineDash([]); c.globalAlpha = e * dim; c.lineWidth = 2.4; c.strokeStyle = `rgba(${FARBE.kern},.95)`; bogen(c, 48, 0, .9); c.restore(); }
    // Denken: zusätzlicher schneller Bogen
    if (z === 'denkt') { c.save(); c.rotate(t * 7); c.globalAlpha = .9; c.strokeStyle = `rgba(${FARBE.hell},1)`; c.lineWidth = 3; bogen(c, 56, 0, 1.3); c.restore(); }
    // Blitz bei Hinweisen: ein Ring läuft nach außen
    if (k.blitzT > 0) { c.save(); c.globalAlpha = k.blitzT; c.strokeStyle = `rgba(${FARBE.hell},1)`; c.lineWidth = 3; bogen(c, 40 + (1 - k.blitzT) * 80, 0, TAU); c.restore(); }
    // 5. Kern mit Schein
    const kr = 20 * k.ks * (.3 + .7 * ein(0)), g = c.createRadialGradient(0, 0, 0, 0, 0, kr * 2.4);
    g.addColorStop(0, `rgba(${FARBE.kern},${.95 * dim})`); g.addColorStop(.35, `rgba(${FARBE.hell},${.75 * dim})`); g.addColorStop(.6, `rgba(${FARBE.ring},${.3 * dim})`); g.addColorStop(1, `rgba(${FARBE.ring},0)`);
    c.shadowBlur = 0; c.fillStyle = g; c.beginPath(); c.arc(0, 0, kr * 2.4, 0, TAU); c.fill();
    c.fillStyle = `rgba(${FARBE.kern},${dim})`; c.beginPath(); c.arc(0, 0, kr * .45, 0, TAU); c.fill();
  }
})();
