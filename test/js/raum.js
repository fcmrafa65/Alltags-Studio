/* Raum statt Fläche und Glas-Icons.
   Raum: Der Hintergrund liegt hinter der Glasoberfläche und bewegt sich mit Maus oder Handyneigung leicht dagegen.
   Beim Seitenwechsel fährt die Kamera: Die alte Seite weicht in die Tiefe, der Raum zoomt kurz mit, die neue kommt nach vorne.
   Die Bewegung läuft nur, solange sich etwas ändert, und steht danach still. */
(function () {
  const S = AS.store, A = () => S.d.aussehen || {};
  const root = document.documentElement;
  const ruhig = () => (S.d.einstellungen && S.d.einstellungen.wenigBewegung) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raumAn = () => A().raum !== false && !ruhig();
  const glasAn = () => A().glasIcons !== false;
  function klassen() { root.classList.toggle('raum', raumAn()); root.classList.toggle('glas-icons', glasAn()); if (!raumAn()) { root.style.removeProperty('--px'); root.style.removeProperty('--py'); } }

  /* ---------- Parallaxe: nur rechnen, solange sich etwas bewegt ---------- */
  let zx = 0, zy = 0, x = 0, y = 0, laeuft = false;
  function schritt() {
    x += (zx - x) * .08; y += (zy - y) * .08;
    root.style.setProperty('--px', x.toFixed(4)); root.style.setProperty('--py', y.toFixed(4));
    if (Math.abs(zx - x) > .0005 || Math.abs(zy - y) > .0005) requestAnimationFrame(schritt); else laeuft = false;
  }
  function ziel(nx, ny) { if (!raumAn() || document.hidden) return; zx = Math.max(-.5, Math.min(.5, nx)); zy = Math.max(-.5, Math.min(.5, ny)); if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') ziel(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); }, { passive: true });
  document.addEventListener('mouseleave', () => ziel(0, 0));
  // Handy: Neigung, wo der Browser sie ohne Nachfrage liefert (Android). iPhone bleibt ruhig.
  let basis = null;
  addEventListener('deviceorientation', e => {
    if (e.gamma == null || innerWidth > 900) return;
    if (!basis) basis = { b: e.beta, g: e.gamma };
    ziel((e.gamma - basis.g) / 50, (e.beta - basis.b) / 60);
  }, { passive: true });

  /* ---------- Kamerafahrt beim Seitenwechsel ---------- */
  let fahrtT;
  function fahrt() {
    if (!raumAn()) return;
    root.classList.add('faehrt'); clearTimeout(fahrtT);
    fahrtT = setTimeout(() => root.classList.remove('faehrt'), 380);
  }
  const altUe = AS.seitenUebergang, altWe = AS.seitenWechsel;
  if (altUe) AS.seitenUebergang = function (main, zeichnen) { const ok = altUe.call(this, main, zeichnen); if (ok) fahrt(); return ok; };
  if (altWe) AS.seitenWechsel = function (main) { const f = altWe.call(this, main); if (f) fahrt(); return f; };

  /* ---------- Glas-Icons in Kartenüberschriften ---------- */
  const WIDGET_FARBE = { termine: '#4D8DFF', aufgaben: '#38C98A', wetter: '#2EC5D3', spiel: '#FF7A59', getraenke: '#4D8DFF', geburtstag: '#FF6FA8', notiz: '#FFD45C', advent: '#FFB547', zeitleiste: '#B57BFF', woche: '#B57BFF' };
  function farbeFuer(svg) {
    const w = svg.closest('[data-wid]'); if (w && WIDGET_FARBE[w.dataset.wid]) return WIDGET_FARBE[w.dataset.wid];
    return AS.SEITEN_FARBE[AS.aktiveSeite] || 'var(--akzent)';
  }
  function einpacken(bereich) {
    (bereich || document).querySelectorAll('.wg > h3 > svg:first-child, .stp-k2 > h3 > svg:first-child, .glas > h3 > svg:first-child').forEach(svg => {
      if (svg.parentNode.classList.contains('gi')) return;
      const s = document.createElement('span'); s.className = 'gi gi-mini'; s.style.setProperty('--c', farbeFuer(svg));
      svg.replaceWith(s); s.appendChild(svg);
    });
  }
  let geplant = false;
  const beob = new MutationObserver(() => { if (geplant) return; geplant = true; queueMicrotask(() => { geplant = false; einpacken(document.getElementById('haupt')); }); });
  function starten() { const h = document.getElementById('haupt'); if (h) { beob.observe(h, { childList: true, subtree: true }); einpacken(h); } klassen(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', starten); else starten();
  S.an('alles', () => setTimeout(klassen, 0));

  /* ---------- Einstellung in Studio → Aussehen ---------- */
  AS.raumKarte = function () {
    return `<div class="glas stp-k2"><h3>${AS.i('squares-four')}Raum und Glas</h3>
      <div class="st-zeile"><span class="l">Raum: Hintergrund bewegt sich mit, Kamerafahrt beim Seitenwechsel</span><button class="schalter ${A().raum !== false ? 'an' : ''}" data-raum-schalter="raum" aria-label="Raum"></button></div>
      <div class="st-zeile"><span class="l">Glas-Icons in Navigation und Karten</span><button class="schalter ${glasAn() ? 'an' : ''}" data-raum-schalter="glasIcons" aria-label="Glas-Icons"></button></div></div>`;
  };
  document.addEventListener('click', e => {
    const s = e.target.closest && e.target.closest('[data-raum-schalter]'); if (!s) return;
    const k = s.dataset.raumSchalter;
    S.aendern(d => { d.aussehen[k] = d.aussehen[k] === false; }, 'aussehen-still');
    s.classList.toggle('an', A()[k] !== false); AS.ton && AS.ton('klick'); klassen();
  }, true);
  AS.raum = { fahrt, klassen };
})();
