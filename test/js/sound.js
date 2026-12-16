/* Leise Klick-Sounds, im Browser erzeugt (keine Dateien nötig).
   AS.ton('klick' | 'auf' | 'zu' | 'erledigt' | 'hinweis' | 'fehler') */
window.AS = window.AS || {};

(function () {
  let ctx = null;
  function kontext() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function piep(frq, dauer, { typ = 'sine', laut = 0.05, start = 0, gleiten = null } = {}) {
    const c = kontext(); if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = typ;
    o.frequency.setValueAtTime(frq, t);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(gleiten, t + dauer);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(laut, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dauer + 0.02);
  }

  const TOENE = {
    klick: () => piep(1800, 0.035, { typ: 'triangle', laut: 0.03 }),
    auf: () => { piep(520, 0.12, { laut: 0.04, gleiten: 880 }); },
    zu: () => { piep(820, 0.11, { laut: 0.035, gleiten: 480 }); },
    erledigt: () => { piep(880, 0.09, { laut: 0.05 }); piep(1320, 0.16, { laut: 0.045, start: 0.07 }); },
    hinweis: () => { piep(990, 0.12, { laut: 0.04 }); piep(740, 0.18, { laut: 0.035, start: 0.1 }); },
    fehler: () => { piep(240, 0.18, { typ: 'square', laut: 0.025, gleiten: 180 }); }
  };

  AS.ton = function (name) {
    try {
      if (!AS.store || !AS.store.d.einstellungen.sounds) return;
      (TOENE[name] || TOENE.klick)();
    } catch (e) { /* Ton ist nur Zugabe */ }
  };
})();
