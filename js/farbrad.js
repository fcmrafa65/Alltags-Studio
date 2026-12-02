/* 95: Farbrad. Farbton rundherum, Sättigung nach innen. Ziehen, Tippen oder Pfeiltasten.
   AS.farbrad(behaelter, startHex, beiAenderung) liefert { setzen(hex) } */
(function () {
  const L = 0.62; // Helligkeit fest, damit jede Farbe auf dem dunklen Hintergrund gut lesbar bleibt
  function hslHex(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function hexHs(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return { h: 210, s: .8 };
    const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0; if (d) { if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return { h, s: Math.min(1, s) };
  }
  AS.farbrad = function (box, start, beiAenderung) {
    box.innerHTML = `<div class="fr" tabindex="0" role="slider" aria-label="Farbrad"><div class="fr-scheibe"></div><i class="fr-knopf"></i></div>`;
    const rad = box.firstElementChild, knopf = rad.querySelector('.fr-knopf');
    let { h, s } = hexHs(start);
    const zeichnen = (still) => {
      const r = rad.clientWidth / 2, w = (h - 90) * Math.PI / 180, x = r + Math.cos(w) * s * (r - 6), y = r + Math.sin(w) * s * (r - 6);
      const hex = hslHex(h, s, L);
      knopf.style.transform = `translate(${x}px,${y}px)`; knopf.style.background = hex; rad.style.setProperty('--f', hex);
      rad.setAttribute('aria-valuetext', hex);
      if (!still) beiAenderung && beiAenderung(hex);
    };
    const ausPunkt = e => {
      const b = rad.getBoundingClientRect(), r = b.width / 2, dx = e.clientX - b.left - r, dy = e.clientY - b.top - r;
      h = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360; s = Math.min(1, Math.hypot(dx, dy) / (r - 6));
      zeichnen();
    };
    let zieht = false, letzte = 0;
    rad.addEventListener('pointerdown', e => { zieht = true; rad.setPointerCapture(e.pointerId); rad.classList.add('zieht'); ausPunkt(e); });
    rad.addEventListener('pointermove', e => { if (!zieht) return; ausPunkt(e); const st = Math.round(h / 15); if (st !== letzte && navigator.vibrate) { letzte = st; navigator.vibrate(2); } });
    const ende = () => { zieht = false; rad.classList.remove('zieht'); };
    rad.addEventListener('pointerup', ende); rad.addEventListener('pointercancel', ende);
    rad.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') h = (h + 6) % 360; else if (e.key === 'ArrowLeft') h = (h + 354) % 360; else if (e.key === 'ArrowUp') s = Math.min(1, s + .05); else if (e.key === 'ArrowDown') s = Math.max(0, s - .05); else return;
      e.preventDefault(); zeichnen();
    });
    requestAnimationFrame(() => zeichnen(true));
    return { setzen(hex) { ({ h, s } = hexHs(hex)); zeichnen(true); } };
  };
  AS.hslHex = hslHex;
})();
