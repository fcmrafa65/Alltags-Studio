/* 27: 3D-Drehrad für Uhrzeiten. Ersetzt die Uhrzeit-Auswahl aller Felder vom Typ „time“.
   Stunden und Minuten drehen sich wie eine Walze, Mausrad, Wischen, Pfeiltasten und Tippen gehen. */
(function () {
  const H = 38, SICHTBAR = 5;
  const ruhig = () => (AS.store && AS.store.d.einstellungen.wenigBewegung) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zwei = n => String(n).padStart(2, '0');
  let offen = null;

  function walze(werte, start, name) {
    const el = document.createElement('div'); el.className = 'zr-walze'; el.setAttribute('role', 'listbox'); el.setAttribute('aria-label', name); el.tabIndex = 0;
    el.innerHTML = `<div class="zr-spur">${werte.map((v, i) => `<div class="zr-w" role="option" data-i="${i}">${zwei(v)}</div>`).join('')}</div>`;
    const spur = el.firstElementChild, items = [...spur.children];
    let pos = Math.max(0, werte.indexOf(start)), anim = 0;
    const max = werte.length - 1;
    function zeichnen(p) {
      spur.style.transform = `translateY(${(SICHTBAR - 1) / 2 * H - p * H}px)`;
      items.forEach((it, i) => {
        const d = i - p, a = Math.max(-90, Math.min(90, d * 22));
        it.style.transform = `rotateX(${-a}deg) translateZ(${Math.cos(a * Math.PI / 180) * 26}px)`;
        it.style.opacity = Math.max(0, 1 - Math.abs(d) * .3).toFixed(2);
        it.classList.toggle('an', Math.round(p) === i); it.setAttribute('aria-selected', Math.round(p) === i);
      });
    }
    function gleiten(ziel, schnell) {
      ziel = Math.max(0, Math.min(max, Math.round(ziel)));
      cancelAnimationFrame(anim);
      if (ruhig() || schnell) { pos = ziel; zeichnen(pos); el.onwahl && el.onwahl(werte[pos]); return; }
      const von = pos, t0 = performance.now(), dauer = 260 + Math.min(400, Math.abs(ziel - von) * 40);
      const schritt = t => { const k = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - k, 3); pos = von + (ziel - von) * e; zeichnen(pos); if (k < 1) anim = requestAnimationFrame(schritt); else { pos = ziel; el.onwahl && el.onwahl(werte[pos]); if (navigator.vibrate) navigator.vibrate(3); } };
      anim = requestAnimationFrame(schritt);
    }
    // Ziehen mit Schwung
    let zug = null;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); cancelAnimationFrame(anim); zug = { y: e.clientY, p: pos, t: performance.now(), v: 0, ly: e.clientY, lt: performance.now(), weg: 0 }; });
    el.addEventListener('pointermove', e => {
      if (!zug) return; const dy = e.clientY - zug.y; zug.weg = Math.max(zug.weg, Math.abs(dy));
      let p = zug.p - dy / H; if (p < 0) p = AS.gummi ? AS.gummi(p * H, 60) / H : 0; if (p > max) p = max + (AS.gummi ? AS.gummi((p - max) * H, 60) / H : 0);
      const now = performance.now(); zug.v = (e.clientY - zug.ly) / Math.max(1, now - zug.lt); zug.ly = e.clientY; zug.lt = now;
      pos = p; zeichnen(pos);
      const s = Math.round(pos); if (s !== zug.s) { zug.s = s; if (navigator.vibrate) navigator.vibrate(2); }
    });
    const ende = e => {
      if (!zug) return; const z = zug; zug = null;
      if (z.weg < 4) { const r = el.getBoundingClientRect(), d = Math.round((e.clientY - (r.top + r.height / 2)) / H); gleiten(pos + d); return; }
      gleiten(pos - z.v * 160 / H);
    };
    el.addEventListener('pointerup', ende); el.addEventListener('pointercancel', ende);
    el.addEventListener('wheel', e => { e.preventDefault(); gleiten(pos + Math.sign(e.deltaY)); }, { passive: false });
    el.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); gleiten(pos + 1); } if (e.key === 'ArrowUp') { e.preventDefault(); gleiten(pos - 1); } if (e.key === 'PageDown') gleiten(pos + 6); if (e.key === 'PageUp') gleiten(pos - 6); });
    el.wert = () => werte[Math.round(pos)];
    el.setzen = v => { const i = werte.indexOf(v); if (i >= 0) gleiten(i, true); };
    requestAnimationFrame(() => zeichnen(pos));
    return el;
  }

  function oeffnen(inp) {
    schliessen(true);
    const [h0, m0] = (inp.value || (() => { const d = new Date(Date.now() + 15 * 60000); return zwei(d.getHours()) + ':' + zwei(Math.round(d.getMinutes() / 5) * 5 % 60); })()).split(':').map(Number);
    const minuten = [...Array(12)].map((_, i) => i * 5); if (!minuten.includes(m0)) { minuten.push(m0); minuten.sort((a, b) => a - b); }
    const pop = document.createElement('div'); pop.className = 'zr glas'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Uhrzeit wählen');
    pop.innerHTML = `<div class="zr-kopf"><b class="zr-anz">${zwei(h0)}:${zwei(m0)}</b><span class="mini">Uhr</span></div><div class="zr-raeder"><div class="zr-fenster" aria-hidden="true"></div></div>
      <div class="zr-schnell">${['08:00', '12:00', '18:00'].map(z => `<button class="chip" data-zr="${z}">${z}</button>`).join('')}</div>
      <div class="zr-fuss"><button class="btn" data-zr-leer>Leeren</button><button class="btn voll" data-zr-ok>${AS.i('check')}Fertig</button></div>`;
    const raeder = pop.querySelector('.zr-raeder');
    const wh = walze([...Array(24)].map((_, i) => i), h0, 'Stunde'), wm = walze(minuten, m0, 'Minute');
    const sep = document.createElement('div'); sep.className = 'zr-sep'; sep.textContent = ':';
    raeder.append(wh, sep, wm);
    const anz = pop.querySelector('.zr-anz');
    const anzeigen = () => { anz.textContent = zwei(wh.wert()) + ':' + zwei(wm.wert()); };
    wh.onwahl = anzeigen; wm.onwahl = anzeigen;
    document.body.appendChild(pop);
    // Platz: unter dem Feld, sonst darüber; am Handy unten als Blatt
    const r = inp.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, handy = innerWidth < 600;
    if (handy) pop.classList.add('blatt');
    else { let top = r.bottom + 8; if (top + ph > innerHeight - 10) top = Math.max(10, r.top - ph - 8); pop.style.left = Math.max(10, Math.min(innerWidth - pw - 10, r.left + r.width / 2 - pw / 2)) + 'px'; pop.style.top = top + 'px'; }
    if (!ruhig()) pop.animate([{ opacity: 0, transform: (handy ? 'translateY(40px)' : 'perspective(800px) rotateX(-18deg) translateY(-8px)') }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.32,.64,1)' });
    const fertig = (wert) => { inp.value = wert; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); schliessen(); AS.ton && AS.ton('klick'); };
    pop.addEventListener('click', e => {
      const s = e.target.closest('[data-zr]'); if (s) { const [h, m] = s.dataset.zr.split(':').map(Number); wh.setzen(h); wm.setzen(m); anzeigen(); return; }
      if (e.target.closest('[data-zr-ok]')) fertig(zwei(wh.wert()) + ':' + zwei(wm.wert()));
      if (e.target.closest('[data-zr-leer]')) fertig('');
    });
    pop.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fertig(zwei(wh.wert()) + ':' + zwei(wm.wert())); } if (e.key === 'Escape') { e.stopPropagation(); schliessen(); inp.focus(); } });
    offen = { pop, inp };
    setTimeout(() => wh.focus(), 30);
  }
  function schliessen(sofort) {
    if (!offen) return; const { pop } = offen; offen = null;
    if (sofort || ruhig()) { pop.remove(); return; }
    pop.style.pointerEvents = 'none';
    pop.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 140, fill: 'forwards' });
    setTimeout(() => pop.remove(), 160);
  }
  AS.zeitRad = oeffnen;
  // Klick oder Tippen auf ein Uhrzeit-Feld öffnet das Rad, Tippen mit der Tastatur bleibt möglich
  document.addEventListener('pointerdown', e => {
    const inp = e.target.closest && e.target.closest('input[type="time"]');
    if (inp && !inp.disabled && !inp.readOnly) { e.preventDefault(); oeffnen(inp); return; }
    if (offen && !e.target.closest('.zr')) schliessen();
  }, true);
  document.addEventListener('keydown', e => { const inp = e.target.closest && e.target.closest('input[type="time"]'); if (inp && (e.key === 'Enter' || e.key === ' ') && !offen) { e.preventDefault(); oeffnen(inp); } }, true);
  addEventListener('resize', () => schliessen(true));
})();
