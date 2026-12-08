/* Bewegung: gleitender Segment-Schalter (43), Gummi-Feder beim Drücken (13), lebendige Überschriften (16) */
(function () {
  const ruhig = () => (AS.store && AS.store.d.einstellungen.wenigBewegung) || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 43: Segment-Schalter mit gleitender Pille ----------
     Jede .umsch-Leiste bekommt eine Pille hinter dem aktiven Knopf. Wird die Leiste neu gezeichnet,
     startet die Pille an der alten Stelle und gleitet zur neuen. */
  const letzte = new Map();
  const schluessel = (u, i) => u.classList.contains('tabs') ? 'tabs' : (location.hash.split('?')[0] || '#') + '|' + (u.id || u.className.replace(/\s*mit-pille/, '')) + '|' + i;
  function pilleSetzen(u, i, animiert) {
    const an = u.querySelector(':scope > button.an'); let p = u.querySelector(':scope > .umsch-pille');
    if (!an) { if (p) p.style.opacity = '0'; return; }
    if (!p) { p = document.createElement('i'); p.className = 'umsch-pille' + (u.classList.contains('tabs') ? ' tabs-linse' : ''); p.setAttribute('aria-hidden', 'true'); u.prepend(p); u.classList.add('mit-pille'); }
    const ur = u.getBoundingClientRect(), br = an.getBoundingClientRect();
    if (!ur.width || !br.width) return;
    const ziel = { x: br.left - ur.left - u.clientLeft, y: br.top - ur.top - u.clientTop, w: br.width, h: br.height };
    const k = schluessel(u, i), alt = letzte.get(k);
    const setze = z => { p.style.transform = `translate(${z.x}px,${z.y}px)`; p.style.width = z.w + 'px'; p.style.height = z.h + 'px'; p.style.opacity = '1'; };
    if (!p.dataset.bereit) {
      p.dataset.bereit = '1'; p.style.transition = 'none'; setze(alt && animiert !== false ? alt : ziel); p.getBoundingClientRect();
      p.style.transition = '';
      if (alt && !ruhig() && (alt.x !== ziel.x || alt.w !== ziel.w)) requestAnimationFrame(() => { setze(ziel); quetschen(p); }); else setze(ziel);
    } else { const alt2 = letzte.get(k); setze(ziel); if (alt2 && alt2.x !== ziel.x && !ruhig()) quetschen(p); }
    letzte.set(k, ziel);
  }
  // Flüssiges Glas: Die Linse dehnt sich beim Gleiten und schnappt dann zurück
  function quetschen(p) { p.animate([{ scale: '1 1' }, { scale: '1.32 .84', offset: .4 }, { scale: '.96 1.04', offset: .75 }, { scale: '1 1' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' }); }
  function allePillen() { document.querySelectorAll('.umsch, .tabs').forEach((u, i) => pilleSetzen(u, i)); }
  let plan = 0; const bald = () => { if (!plan) plan = requestAnimationFrame(() => { plan = 0; allePillen(); }); };
  new MutationObserver(ms => { if (ms.some(m => m.type === 'childList' || (m.target.closest && m.target.closest('.umsch, .tabs')))) bald(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', bald);
  // Klick: Pille sofort zum gedrückten Knopf schieben (die Seite zeichnet danach evtl. neu)
  document.addEventListener('click', e => { const b = e.target.closest('.umsch > button, .tabs > button[data-geh]'); if (!b) return; const u = b.parentElement; u.querySelectorAll(':scope > button').forEach(x => x.classList.toggle('an', x === b)); pilleSetzen(u, [...document.querySelectorAll('.umsch, .tabs')].indexOf(u)); }, true);

  /* ---------- 13: Gummi-Feder ----------
     Knöpfe geben beim Drücken nach und federn beim Loslassen mit leichtem Überschwingen zurück. */
  const FEDERND = '.btn, .rund, .chip, .fchip, .tr-plus, .sb-it, .umsch > button, .tabs button, .ea-knopf, .km-it, .sti';
  let gedrueckt = null;
  document.addEventListener('pointerdown', e => {
    if (ruhig() || e.button > 0) return;
    const el = e.target.closest(FEDERND); if (!el || el.disabled) return;
    gedrueckt = el;
    el.getAnimations().forEach(a => a.id === 'feder' && a.cancel());
    const a = el.animate([{ scale: '1' }, { scale: '.93' }], { duration: 110, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' }); a.id = 'feder';
  }, { passive: true });
  const loslassen = () => {
    const el = gedrueckt; gedrueckt = null; if (!el) return;
    el.getAnimations().forEach(a => a.id === 'feder' && a.cancel());
    const a = el.animate([{ scale: '.93' }, { scale: '1.05', offset: .45 }, { scale: '.985', offset: .75 }, { scale: '1' }], { duration: 520, easing: 'cubic-bezier(.25,.8,.3,1)' }); a.id = 'feder';
  };
  addEventListener('pointerup', loslassen, true); addEventListener('pointercancel', loslassen, true);

  /* Gummiband: Ziehen über den Rand hinaus wird immer schwerer (für Karussell, Brett, Wischen) */
  AS.gummi = (ueber, grenze = 120) => { const s = Math.sign(ueber), a = Math.abs(ueber); return s * grenze * (1 - 1 / (a / grenze * .55 + 1)); };

  /* ---------- 16: Überschriften mit beweglicher Schrift ----------
     Archivo ist eine variable Schrift (Breite 62 bis 125, Stärke 100 bis 900). Seitentitel bauen sich
     beim Öffnen Buchstabe für Buchstabe auf, und unter der Maus werden die Buchstaben breiter. */
  function zerlegen(h) {
    if (h.dataset.vf === h.textContent) return false;
    const text = h.textContent; h.dataset.vf = text; h.setAttribute('aria-label', text);
    h.innerHTML = [...text].map(z => z === ' ' ? '<span class="vf-b vf-leer" aria-hidden="true"> </span>' : `<span class="vf-b" aria-hidden="true">${z.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join('');
    h.dataset.vf = h.textContent; h.classList.add('vf');
    return true;
  }
  function auftritt(h) {
    if (ruhig()) return;
    h.querySelectorAll('.vf-b').forEach((b, i) => b.animate([
      { fontStretch: '125%', fontWeight: 200, opacity: 0, transform: 'translateY(.18em)' },
      { fontStretch: '90%', fontWeight: 900, opacity: 1, offset: .6 },
      { fontStretch: '62%', fontWeight: 850, opacity: 1, transform: 'none' }
    ], { duration: 720, delay: i * 34, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  }
  let letzterTitel = '';
  function titelPruefen() {
    document.querySelectorAll('#kopf-titel, .kopf h1.disp').forEach(h => {
      if (!zerlegen(h)) return;
      const k = (AS.aktiveSeite || '') + '|' + h.dataset.vf;
      if (k !== letzterTitel) auftritt(h);
      letzterTitel = k;
    });
  }
  const haupt = document.getElementById('haupt');
  if (haupt) new MutationObserver(() => requestAnimationFrame(titelPruefen)).observe(haupt, { childList: true, subtree: true });
  let titelRahmen = 0;
  document.addEventListener('pointermove', e => {
    const h = e.target.closest && e.target.closest('h1.vf'); if (!h || ruhig() || e.pointerType !== 'mouse') return;
    cancelAnimationFrame(titelRahmen);
    titelRahmen = requestAnimationFrame(() => h.querySelectorAll('.vf-b').forEach(b => {
      const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2)), n = Math.max(0, 1 - d / 140);
      b.style.fontStretch = (62 + n * 48).toFixed(1) + '%'; b.style.fontWeight = Math.round(850 - n * 300);
    }));
  }, { passive: true });
  document.addEventListener('pointerout', e => { const h = e.target.closest && e.target.closest('h1.vf'); if (h && !h.contains(e.relatedTarget)) h.querySelectorAll('.vf-b').forEach(b => { b.style.fontStretch = ''; b.style.fontWeight = ''; }); });
  setTimeout(titelPruefen, 0);
})();
