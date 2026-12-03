/* Trend 5: Holo-Karte. Geburtstagskarten schimmern wie eine Sammelkarte.
   Am PC folgt der Schimmer der Maus, am Handy wandert er langsam von selbst. */
(function () {
  let rahmen = 0;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const k = e.target.closest && e.target.closest('.holo, .wg[data-wid="geburtstag"]'); if (!k) return;
    cancelAnimationFrame(rahmen);
    rahmen = requestAnimationFrame(() => {
      const r = k.getBoundingClientRect();
      k.style.setProperty('--hx', ((e.clientX - r.left) / r.width).toFixed(3));
      k.style.setProperty('--hy', ((e.clientY - r.top) / r.height).toFixed(3));
      k.classList.add('holo-aktiv');
    });
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const k = e.target.closest && e.target.closest('.holo, .wg[data-wid="geburtstag"]');
    if (k && !k.contains(e.relatedTarget)) k.classList.remove('holo-aktiv');
  });
})();
