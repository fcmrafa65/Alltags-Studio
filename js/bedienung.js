/* Bedienung: Rückgängig überall, Eingabe für alles (Strg+K), Halten zum Sprechen,
   Fenster klappen aus dem angetippten Knopf auf. */
(function () {
  const S = AS.store, Z = AS.zeit;

  /* ---------- Rückgängig ---------- */
  AS.schnappschuss = () => JSON.stringify(S.d);
  AS.undoAnbieten = function (text, vorher, danach) {
    AS.hinweis(text, 'Rückgängig', () => {
      const alt = JSON.parse(vorher);
      S.aendern(d => { Object.keys(d).forEach(k => { if (k !== 'einstellungen') delete d[k]; }); Object.keys(alt).forEach(k => { if (k !== 'einstellungen') d[k] = alt[k]; }); }, 'alles');
      AS.ton('zu'); danach && danach();
    });
  };
  AS.mitUndo = function (text, aktion, danach) { const v = AS.schnappschuss(); aktion(); AS.undoAnbieten(text, v, danach); };

  /* ---------- Fenster klappen aus dem Knopf auf ---------- */
  let letzterKlick = null;
  document.addEventListener('pointerdown', e => { const b = e.target.closest('button, [data-tid], .ak, .mz, .wg, .chip'); if (b && !b.closest('.fenster')) letzterKlick = { r: b.getBoundingClientRect(), zeit: Date.now() }; }, true);
  new MutationObserver(ms => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (!(n instanceof HTMLElement) || !n.classList.contains('schleier')) continue;
      const f = n.querySelector('.fenster'); if (!f || !letzterKlick || Date.now() - letzterKlick.zeit > 900 || S.d.einstellungen.wenigBewegung) continue;
      requestAnimationFrame(() => {
        const fr = f.getBoundingClientRect(), q = letzterKlick.r; if (!fr.width) return;
        const dx = q.left + q.width / 2 - (fr.left + fr.width / 2), dy = q.top + q.height / 2 - (fr.top + fr.height / 2);
        f.getAnimations().forEach(a => a.cancel());
        f.animate([
          { transform: `perspective(1200px) translate3d(${dx}px,${dy}px,-200px) rotateX(${dy > 0 ? -28 : 28}deg) scale(.2)`, opacity: 0 },
          { transform: 'perspective(1200px) translate3d(0,0,20px) rotateX(-3deg) scale(1.015)', opacity: 1, offset: .7 },
          { transform: 'none', opacity: 1 }
        ], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)' });
      });
    }
  }).observe(document.body, { childList: true });

  /* ---------- Eingabe für alles ---------- */
  const TAGWORT = /(heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|nächste woche|\d{1,2}\.\d{1,2}\.?|\d{1,2}\.\s*(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember))/i;
  const ZEIT = /(\d{1,2}([:.]\d{2})?\s*uhr|\b\d{1,2}:\d{2}\b|halb\s+\d{1,2})/i;
  const gross = t => t.charAt(0).toUpperCase() + t.slice(1);
  function deuten(roh, zwang) {
    const h = AS.katAusHashtag ? AS.katAusHashtag(roh) : { text: roh, kat: null }; let t = h.text.trim();
    if (!t) return null;
    const ek = t.match(/^(kaufen|einkauf(en)?|einkaufsliste)\s*:?\s+(.+)/i);
    if ((ek && zwang !== 'aufgabe' && zwang !== 'termin') || zwang === 'einkauf') return { typ: 'einkauf', titel: gross(ek ? ek[3] : t) };
    const seite = (AS.NAV || []).flatMap(g => g.seiten).concat([['studio', 'Studio'], ['archiv', 'Archiv']]).find(n => n[1].toLowerCase() === t.toLowerCase());
    if (seite && !zwang) return { typ: 'seite', titel: seite[1], id: seite[0] };
    const zeit = ZEIT.test(t), tag = TAGWORT.test(t);
    if ((zeit && zwang !== 'aufgabe') || zwang === 'termin') {
      const r = AS.terminLesen(' ' + t + ' ');
      if (r.titel) return { typ: 'termin', titel: gross(r.titel), datum: r.datum || Z.heute(), start: r.start || '', ende: r.ende || '', kat: h.kat || r.kat || 'privat' };
    }
    let faellig = null, titel = t;
    if (tag) { const r = AS.terminLesen(' ' + t + ' '); faellig = r.datum || null; if (r.titel) titel = r.titel; }
    titel = titel.replace(/^(aufgabe|todo|to-do)\s*:?\s*/i, '');
    return { typ: 'aufgabe', titel: gross(titel), faellig, kat: h.kat || (AS.aufgabeKat ? AS.aufgabeKat(titel) : null) };
  }
  const datumKurz = iso => { const n = Z.tageBis(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : Z.TAGE[Z.datum(iso).getDay()].slice(0, 2) + ' ' + Z.kurz(iso); };
  function vorschau(x) {
    if (!x) return '<span class="ea-tipp">Zum Beispiel: <b>Freitag 17 Uhr Friseur</b> · <b>Berichtsheft #schule</b> · <b>kaufen Milch</b> · <b>Kalender</b></span>';
    const kat = x.kat && S.d.kategorien.find(k => k.id === x.kat);
    const art = { termin: ['calendar-blank', 'Termin', '#4FD1E8'], aufgabe: ['check-square', 'Aufgabe', '#3B8CFF'], einkauf: ['shopping-cart', 'Einkauf', '#5FD39A'], seite: ['arrow-right', 'Öffnen', '#9B8CFF'] }[x.typ];
    const info = x.typ === 'termin' ? `${datumKurz(x.datum)}${x.start ? ', ' + x.start + (x.ende ? ' bis ' + x.ende : '') : ', ganztägig'}` : x.typ === 'aufgabe' ? (x.faellig ? 'fällig ' + datumKurz(x.faellig) : 'ohne Datum') : x.typ === 'einkauf' ? 'auf die Einkaufsliste' : '';
    return `<span class="ea-art" style="--c:${art[2]}">${AS.i(art[0])}${art[1]}</span><b>${AS.esc(x.titel)}</b><span class="mini">${info}</span>${kat ? AS.katChip(kat) : ''}`;
  }
  function treffer(q) {
    if (AS.sucheAlles) return AS.sucheAlles(q, 8);
    q = q.replace(/#\S+/g, '').trim().toLowerCase(); if (q.length < 2) return [];
    const t = S.d.termine.filter(x => x.titel.toLowerCase().includes(q)).sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 4).map(x => ({ art: 'termin', id: x.id, titel: x.titel, info: datumKurz(x.datum) + (x.start ? ', ' + x.start : ''), seite: 'kalender', datum: x.datum }));
    const a = S.d.aufgaben.filter(x => !x.erledigt && x.titel.toLowerCase().includes(q)).slice(0, 4).map(x => ({ art: 'aufgabe', id: x.id, titel: x.titel, info: x.faellig ? 'fällig ' + datumKurz(x.faellig) : 'Aufgabe', seite: 'aufgaben' }));
    const g = (S.d.geburtstage || []).filter(x => x.name.toLowerCase().includes(q)).slice(0, 2).map(x => ({ art: 'geburtstag', id: x.id, titel: x.name, info: 'Geburtstag', seite: 'geburtstage' }));
    return t.concat(a, g).slice(0, 6);
  }
  function oeffneTreffer(r) {
    if (AS.sucheOeffnen && r.typ) return AS.sucheOeffnen(r);
    if (r.art === 'termin' && AS.kalenderZeigen) AS.kalenderZeigen({ ansicht: 'monat', datum: r.datum }); else location.hash = '#/' + r.seite;
    setTimeout(() => { const el = document.querySelector(`[data-aid="${r.id}"], [data-tid="${r.id}"], [data-gid="${r.id}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 4px var(--akzent)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1400, iterations: 2 }); } }, 700);
  }
  function anlegen(x) {
    if (x.typ === 'seite') { location.hash = '#/' + x.id; return 'Öffne ' + x.titel; }
    let id = S.id();
    if (x.typ === 'termin') AS.mitUndo(`Termin eingetragen: ${AS.esc(x.titel)}`, () => S.aendern(d => d.termine.push({ id, titel: x.titel, datum: x.datum, start: x.start, ende: x.ende, kat: x.kat }), 'termine'));
    if (x.typ === 'aufgabe') { const n = x.faellig ? Z.tageBis(x.faellig) : null, spalte = n === null ? 'heute' : n <= 0 ? 'heute' : n <= 7 ? 'woche' : 'spaeter'; AS.mitUndo(`Aufgabe angelegt: ${AS.esc(x.titel)}`, () => S.aendern(d => d.aufgaben.unshift({ id, titel: x.titel, spalte, faellig: x.faellig, erledigt: false, teile: [], kat: x.kat || null }), 'aufgaben')); }
    if (x.typ === 'einkauf') { if (AS.einkaufNeu) AS.mitUndo(`Auf der Einkaufsliste: ${AS.esc(x.titel)}`, () => AS.einkaufNeu(x.titel)); }
    AS.ton('erledigt');
  }
  let offen = null;
  function eingabeAuf(typ) {
    if (offen) { offen.querySelector('input').focus(); return; }
    if (typeof typ !== 'string') typ = '';
    const el = document.createElement('div'); el.className = 'ea-schleier'; offen = el;
    el.innerHTML = `<div class="ea glas" role="dialog" aria-label="Schnell eintragen"><div class="ea-zeile">${AS.i('plus')}<input id="ea-in" autocomplete="off" placeholder="Eintragen oder überall suchen …" aria-label="Eintragen oder suchen"><kbd>Enter</kbd></div>
      <div class="ea-typ" role="group" aria-label="Art">${[['', 'Automatisch'], ['termin', 'Termin'], ['aufgabe', 'Aufgabe'], ['einkauf', 'Einkauf']].map(([k, n]) => `<button class="chip ${k ? '' : 'an'}" data-ea-typ="${k}">${n}</button>`).join('')}</div>
      <div class="ea-vor" id="ea-vor">${vorschau(null)}</div><div class="ea-treffer" id="ea-tr"></div></div>`;
    document.body.appendChild(el);
    const inp = el.querySelector('input'), vor = el.querySelector('#ea-vor'), tr = el.querySelector('#ea-tr'); let zwang = '', x = null, liste = [], wahl = -1;
    const ICON = { termin: 'calendar-blank', aufgabe: 'check-square', geburtstag: 'cake' };
    const zeigeTreffer = () => { tr.innerHTML = liste.length ? '<div class="mini">Gefunden</div>' + liste.map((r, i) => `<button class="ea-t ${i === wahl ? 'an' : ''}" data-ea-t="${i}">${AS.i(r.typ && AS.sucheIcon ? AS.sucheIcon(r.typ) : ICON[r.art])}<b>${AS.esc(r.titel)}</b><span class="mini">${AS.esc(r.info)}</span></button>`).join('') : ''; vor.classList.toggle('gedimmt', wahl >= 0); };
    const neu = () => { x = deuten(inp.value, zwang); vor.innerHTML = vorschau(x); liste = treffer(inp.value); wahl = -1; zeigeTreffer(); };
    inp.oninput = neu;
    el.onclick = e => { if (e.target === el) zu(); const t = e.target.closest('[data-ea-t]'); if (t) { oeffneTreffer(liste[+t.dataset.eaT]); zu(); return; } const b = e.target.closest('[data-ea-typ]'); if (b) { zwang = b.dataset.eaTyp; el.querySelectorAll('[data-ea-typ]').forEach(c => c.classList.toggle('an', c === b)); neu(); inp.focus(); AS.ton('klick'); } };
    inp.onkeydown = e => {
      if (e.key === 'Escape') zu();
      if (e.key === 'Tab') { e.preventDefault(); const t = ['', 'termin', 'aufgabe', 'einkauf'], i = (t.indexOf(zwang) + (e.shiftKey ? 3 : 1)) % 4; el.querySelector(`[data-ea-typ="${t[i]}"]`).click(); }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && liste.length) { e.preventDefault(); wahl = Math.max(-1, Math.min(liste.length - 1, wahl + (e.key === 'ArrowDown' ? 1 : -1))); zeigeTreffer(); return; }
      if (e.key === 'Enter' && wahl >= 0) { oeffneTreffer(liste[wahl]); zu(); return; }
      if (e.key === 'Enter' && x) { const k = el.querySelector('.ea'); anlegen(x); if (!S.d.einstellungen.wenigBewegung) k.animate([{ transform: 'none' }, { transform: 'perspective(900px) translate3d(0,-10px,30px) rotateX(-6deg)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); inp.value = ''; neu(); if (x && x.typ === 'seite') zu(); }
    };
    if (!S.d.einstellungen.wenigBewegung) el.querySelector('.ea').animate([{ transform: 'perspective(1000px) translate3d(0,-30px,-120px) rotateX(18deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
    if (typ) { const c = el.querySelector(`[data-ea-typ="${typ}"]`); if (c) c.click(); }
    setTimeout(() => inp.focus(), 30); AS.ton('auf');
    function zu() { if (!offen) return; const w = offen; offen = null; AS.ton('zu'); w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => w.remove(); }
  }
  AS.eingabeAuf = eingabeAuf;
  AS.deuten = deuten;

  /* Knopf: Seitenleiste (PC) und schwebender Plus-Knopf (Handy) */
  function knopf() {
    if (document.querySelector('.ea-knopf')) return;
    const b = document.createElement('button'); b.className = 'ea-knopf'; b.setAttribute('aria-label', 'Schnell eintragen');
    b.innerHTML = `${AS.i('plus')}<span>Eintragen</span><kbd>Strg K</kbd>`; b.onclick = eingabeAuf;
    document.body.appendChild(b);
  }
  setTimeout(knopf, 0);

  /* ---------- Tasten ---------- */
  const tippt = e => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  let leerHalten = null;
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); eingabeAuf(); return; }
    if (e.code === 'Space' && !e.repeat && !tippt(e) && !document.querySelector('.schleier, .ea-schleier') && AS.nox && E().figur.an) {
      e.preventDefault(); leerHalten = setTimeout(() => { leerHalten = 'an'; AS.nox.haltenStart(); }, 220);
    }
  });
  document.addEventListener('keyup', e => {
    if (e.code !== 'Space' || leerHalten === null) return;
    if (leerHalten === 'an') AS.nox.haltenEnde(); else clearTimeout(leerHalten);
    leerHalten = null;
  });
  const E = () => S.d.einstellungen;

  /* Nox-Knopf gedrückt halten */
  let druck = null, gehalten = false;
  document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-nox="hoeren"]'); if (!b || !AS.nox) return; gehalten = false; druck = setTimeout(() => { gehalten = true; b.classList.add('gedrueckt'); if (navigator.vibrate) navigator.vibrate(10); AS.nox.haltenStart(); }, 320); }, true);
  const los = () => { clearTimeout(druck); druck = null; if (gehalten) { document.querySelectorAll('.gedrueckt').forEach(x => x.classList.remove('gedrueckt')); AS.nox.haltenEnde(); } };
  document.addEventListener('pointerup', los, true); document.addEventListener('pointercancel', los, true);
  document.addEventListener('click', e => { if (gehalten && e.target.closest('[data-nox="hoeren"]')) { e.stopPropagation(); e.preventDefault(); gehalten = false; } }, true);
})();

/* ---------- Nox weicht aus ----------
   Sobald ein Fenster, Menü, eine Auswahl oder ein Eingabefeld dort aufgeht, wo Nox steht,
   rutscht er zur Seite und wird klein. Danach kommt er von selbst zurück. */
(function () {
  const EIGENE = el => el.classList.contains('hg') || el.id === 'nox' || el.id === 'nox-panel' || el.id === 'nox-mini' || el.id === 'sync-pille' || el.classList.contains('toast') || el.classList.contains('figur-gast') || el.tagName === 'SCRIPT';
  const ueberlappt = (a, b, rand = 16) => a.left < b.right + rand && a.right > b.left - rand && a.top < b.bottom + rand && a.bottom > b.top - rand;
  let fokusEl = null, plan = 0, scrollZeit = 0, zurueck = 0;
  let ruheRect = null, ruheZeit = 0;
  // Gemessen wird immer Nox' Ruheplatz, nicht die weggerutschte Stellung, sonst pendelt er hin und her
  function noxRect() { const n = document.getElementById('nox'); if (!n || n.hidden || getComputedStyle(n).display === 'none') return null; const k = n.querySelector('.nox-koerper') || n;
    if (!n.classList.contains('weicht') && Date.now() - ruheZeit > 650) { const r = k.getBoundingClientRect(); if (r.width) ruheRect = r; }
    return ruheRect || k.getBoundingClientRect(); }
  function sichtbar(el) { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : false; }
  function pruefen() {
    plan = 0;
    const n = document.getElementById('nox'); if (!n) return;
    const panelOffen = (() => { const p = document.getElementById('nox-panel'); return p && !p.hidden; })();
    let weichen = false;
    if (!panelOffen) {
      const nr = noxRect();
      if (nr) {
        // 1. Fenster, Schleier, Menüs und Blätter direkt im body
        if (document.querySelector('body > .schleier, body > .ea-schleier')) weichen = true;
        if (!weichen) for (const el of document.body.children) {
          if (EIGENE(el) || el.id === 'haupt' || el.id === 'leiste' || el.tagName === 'NAV') continue;
          const s = getComputedStyle(el); if ((s.position !== 'fixed' && s.position !== 'absolute') || s.pointerEvents === 'none') continue;
          const r = sichtbar(el); if (r && ueberlappt(r, nr)) { weichen = true; break; }
        }
        // 2. Aufgeklappte Menüs innerhalb der Seite (Auswahllisten, Farbrad, Rad-Menü …)
        if (!weichen) for (const el of document.querySelectorAll('#haupt .menue, #haupt .auswahl-liste, #haupt [role="listbox"], #haupt [role="menu"], #haupt .radial, #haupt .kf-pop, #haupt .popover, #haupt details[open] > :not(summary)')) {
          const r = sichtbar(el); if (r && ueberlappt(r, nr)) { weichen = true; break; }
        }
        // 3. Eingabefeld oder Auswahl mit Fokus, das unter Nox liegt
        if (!weichen && fokusEl && document.contains(fokusEl)) { const r = fokusEl.getBoundingClientRect(); if (ueberlappt(r, nr, 40)) weichen = true; }
        // 4. Handy: beim Scrollen kurz zur Seite, und nicht über Knöpfen, Häkchen oder Überschriften stehen bleiben
        if (!weichen && innerWidth <= 760) {
          if (Date.now() - scrollZeit < 700) weichen = true;
          else for (const [fx, fy] of [[.3, .35], [.55, .3], [.3, .7], [.7, .65]]) {
            const el = document.elementsFromPoint(nr.left + nr.width * fx, nr.top + nr.height * fy).find(x => x.closest('#haupt')); // Nox selbst überspringen
            if (el && (el.closest('button, a, input, label, select, textarea, .cb, [data-aid], [data-gw-id]') || [...el.childNodes].some(k => k.nodeType === 3 && k.textContent.trim()))) { weichen = true; break; }
          }
        }
      }
    }
    if (n.classList.contains('weicht') !== weichen) { n.classList.toggle('weicht', weichen); ruheZeit = Date.now(); }
  }
  const bald = () => { if (!plan) plan = requestAnimationFrame(pruefen); };
  new MutationObserver(bald).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'class'] });
  document.addEventListener('focusin', e => { const t = e.target; if (t.closest && !t.closest('#nox, #nox-panel') && t.matches('input, select, textarea, [contenteditable="true"]')) { fokusEl = t; bald(); } });
  document.addEventListener('focusout', () => { fokusEl = null; setTimeout(bald, 120); });
  addEventListener('resize', bald);
  addEventListener('scroll', () => { scrollZeit = Date.now(); bald(); clearTimeout(zurueck); zurueck = setTimeout(bald, 760); }, true);
  AS.noxAusweichen = pruefen; setTimeout(bald, 900); setInterval(() => { if (innerWidth <= 760 && !document.hidden) bald(); }, 1500);
})();
