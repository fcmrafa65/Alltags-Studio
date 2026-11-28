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
    el.classList.add('rollt');
    el.innerHTML = [...b].map((z, i) => a[i] === z ? `<span class="rz">${z === ' ' ? '' : z}</span>` : `<span class="rz rollen ${hoch ? 'hoch' : 'runter'}"><span>${a[i] === ' ' ? '&nbsp;' : a[i]}</span><span>${z === ' ' ? '&nbsp;' : z}</span></span>`).join('');
    clearTimeout(el._roll); el._roll = setTimeout(() => { el.textContent = n; el.classList.remove('rollt'); }, 520);
  };

  /* Seitenwechsel: alte Seite kippt nach hinten weg, neue schwebt nach vorne */
  AS.seitenWechsel = function (main) {
    if (ruhig() || !main.firstElementChild) return null;
    const r = main.getBoundingClientRect(), geist = main.cloneNode(true);
    geist.removeAttribute('id'); geist.classList.add('seite-geist');
    geist.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${Math.min(r.height, innerHeight - r.top)}px;overflow:hidden;margin:0;pointer-events:none;z-index:4`;
    geist.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    return () => {
      document.body.appendChild(geist);
      geist.animate([{ transform: 'perspective(1400px) none', opacity: 1, filter: 'blur(0)' }, { transform: 'perspective(1400px) translateZ(-160px) rotateX(7deg) translateY(-20px)', opacity: 0, filter: 'blur(6px)' }], { duration: 420, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => geist.remove();
      main.animate([{ transform: 'perspective(1400px) translateZ(90px) translateY(26px)', opacity: 0, filter: 'blur(8px)' }, { opacity: 1, offset: .6 }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 560, delay: 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    };
  };

  /* Überschriften schärfen sich beim Scrollen */
  const sicht = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('scharf'); sicht.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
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
