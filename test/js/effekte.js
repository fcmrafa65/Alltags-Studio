/* Professionelle 3D-Effekte: Neigen mit Lichtreflex, Tiefenschärfe bei Fenstern, Seitenwechsel in die Tiefe,
   rollende Zahlen, Glanz beim Speichern, Überschriften schärfen sich beim Scrollen, Scroll-Tiefe */
(function () {
  const S = AS.store;
  const ruhig = () => S.d.einstellungen.wenigBewegung;
  const maus = matchMedia('(hover:hover) and (pointer:fine)');

  /* Neigen mit Lichtreflex (nur mit Maus) */
  const NEIGBAR = '.wg, .pk, .gp, .lk, .po, .gb-hero, .bs-z, .hgk';
  let aktuell = null, rahmen = 0;
  function licht(el) { let l = el.querySelector(':scope > .neig-licht'); if (!l) { l = document.createElement('span'); l.className = 'neig-licht'; el.appendChild(l); } return l; }
  function loslassen(el) { if (!el) return; el.classList.remove('neigt'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); }
  document.addEventListener('pointermove', e => {
    if (!maus.matches || ruhig() || document.body.classList.contains('zieht-gerade')) return;
    const el = e.target.closest(NEIGBAR);
    if (el !== aktuell) { loslassen(aktuell); aktuell = el; }
    if (!el || el.closest('.bearbeiten') || el.classList.contains('hebt') || el.classList.contains('zieht')) return;
    // Über Reglern und beim Ziehen eines Reglers nicht kippen, sonst wandert der Regler unter der Maus weg
    if (e.target.closest('input[type=range], .rg') || (e.buttons && document.activeElement && document.activeElement.type === 'range')) { loslassen(el); return; }
    cancelAnimationFrame(rahmen);
    rahmen = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const staerke = Math.min(5, 900 / Math.max(r.width, r.height));
      licht(el); el.classList.add('neigt');
      el.style.setProperty('--rx', ((.5 - y) * staerke).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - .5) * staerke).toFixed(2) + 'deg');
      el.style.setProperty('--lx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--ly', (y * 100).toFixed(1) + '%');
    });
  }, { passive: true });
  document.addEventListener('pointerleave', () => { loslassen(aktuell); aktuell = null; });

  /* Tiefenschärfe: öffnet sich ein Fenster, rückt der Rest nach hinten */
  new MutationObserver(() => { document.body.classList.toggle('fenster-offen', !!document.querySelector('body > .schleier')); }).observe(document.body, { childList: true });

  /* Glanz läuft einmal über ein Element, z. B. nach dem Speichern */
  AS.glanz = function (el) {
    if (!el || ruhig()) return;
    const g = document.createElement('span'); g.className = 'glanz'; el.appendChild(g);
    g.addEventListener('animationend', () => g.remove(), { once: true });
  };

  /* Rollende Zahlen wie ein Zählwerk */
  AS.rollen = function (el, neu) {
    if (!el) return; const alt = el.dataset.wert ?? el.textContent.trim(), n = String(neu);
    el.dataset.wert = n;
    if (ruhig() || alt === n) { el.textContent = n; return; }
    const hoch = +n > +alt, a = alt.padStart(n.length, ' '), b = n.padStart(alt.length, ' ');
    el.classList.add('am-scrollen');
    el.innerHTML = [...b].map((z, i) => a[i] === z ? `<span class="rz">${z === ' ' ? '' : z}</span>` : `<span class="rz rollen ${hoch ? 'hoch' : 'runter'}"><span>${a[i] === ' ' ? '&nbsp;' : a[i]}</span><span>${z === ' ' ? '&nbsp;' : z}</span></span>`).join('');
    clearTimeout(el._roll); el._roll = setTimeout(() => { el.textContent = n; el.classList.remove('am-scrollen'); }, 520);
  };

  /* Seitenwechsel: alte Seite kippt nach hinten weg, neue schwebt nach vorne */
  /* Seitenwechsel: Der Browser macht ein Bild der alten Seite und blendet es mit Tiefe weg,
     die neue Seite kommt nach vorn. Nur Transform und Deckkraft, das läuft auf der Grafikkarte. */
  AS.seitenUebergang = function (main, zeichnen) {
    if (ruhig() || !main.firstElementChild || !document.startViewTransition) return false;
    const html = document.documentElement; html.classList.add('vt-seite');
    try {
      const vt = document.startViewTransition(zeichnen); [vt.ready, vt.finished].forEach(pr => pr && pr.catch(() => { }));
      vt.finished.finally(() => html.classList.remove('vt-seite'));
    } catch (e) { html.classList.remove('vt-seite'); zeichnen(); }
    return true;
  };
  /* Ältere Browser: neue Seite weich nach vorn, ohne Klon */
  AS.seitenWechsel = function (main) {
    if (ruhig() || !main.firstElementChild) return null;
    return () => main.animate([{ transform: 'translate3d(0,22px,0) scale(.985)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  };

  /* Überschriften schärfen sich beim Scrollen */
  const sicht = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('scharf'); sicht.unobserve(x.target); } }), { rootMargin: '0px 0px 12% 0px' });
  function ueberschriften() {
    if (ruhig()) return;
    document.querySelectorAll('#haupt h2, #haupt h3, #haupt .disp:not(.kopf .disp)').forEach(h => {
      if (h.dataset.schaerfe) return; h.dataset.schaerfe = '1';
      const r = h.getBoundingClientRect(); if (r.top < innerHeight * .92) return; // schon sichtbar: nichts tun
      h.classList.add('schaerfe'); sicht.observe(h);
    });
  }
  const haupt = document.getElementById('haupt');
  if (haupt) new MutationObserver(() => requestAnimationFrame(ueberschriften)).observe(haupt, { childList: true, subtree: true });

  /* Scroll-Tiefe: Hintergrund, Licht und Inhalt bewegen sich unterschiedlich schnell */
  let sr = 0;
  addEventListener('scroll', () => {
    if (ruhig()) return; cancelAnimationFrame(sr);
    sr = requestAnimationFrame(() => {
      const y = scrollY, hg = document.querySelector('.hg'); if (!hg) return;
      hg.style.transform = `translateY(${(-y * .06).toFixed(1)}px)`;
      hg.querySelectorAll('i').forEach((k, i) => k.style.translate = `0 ${(-y * (.12 + i * .05)).toFixed(1)}px`);
    });
  }, { passive: true });
})();

/* v0.45.4 flüssiger: Dauer-Animationen (Wellen, Blasen, Dampf, Pulse) ruhen beim Scrollen und außerhalb des Bildschirms.
   Jede laufende Animation hinter oder in einer Glaskarte zwingt den Browser, das Glas in jedem Bild neu zu verwischen. */
(function () {
  const b = () => document.body; let ende = 0;
  // Letzte Eingabe merken: Weihnachtsszene und Nox-Kern werden ruhiger, wenn länger niemand etwas tut
  AS.letzteEingabe = performance.now();
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(t => addEventListener(t, () => { AS.letzteEingabe = performance.now(); }, { passive: true, capture: true }));
  // Beim Scrollen die endlosen Animationen direkt anhalten (ohne Klasse am body, die jedes Element neu berechnen ließe)
  let angehalten = [];
  addEventListener('scroll', () => {
    AS.letzteEingabe = performance.now();
    if (!b().classList.contains('am-scrollen')) {
      b().classList.add('am-scrollen');
      try { angehalten = document.getAnimations().filter(x => x.playState === 'running' && x.effect && x.effect.getTiming().iterations === Infinity); angehalten.forEach(x => x.pause()); } catch (e) { angehalten = []; }
    }
    clearTimeout(ende); ende = setTimeout(() => { b().classList.remove('am-scrollen'); angehalten.forEach(x => { try { x.play(); } catch (e) { } }); angehalten = []; }, 200);
  }, { passive: true, capture: true });
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(x => x.target.classList.toggle('aus-sicht', !x.isIntersecting)), { rootMargin: '80px 0px' });
  const beobachten = () => document.querySelectorAll('#haupt .wg, #haupt .glas:not(.wg .glas)').forEach(k => { if (!k.dataset.sicht) { k.dataset.sicht = '1'; io.observe(k); } });
  const haupt = document.getElementById('haupt');
  if (haupt) new MutationObserver(() => requestAnimationFrame(beobachten)).observe(haupt, { childList: true });
  beobachten();
})();
