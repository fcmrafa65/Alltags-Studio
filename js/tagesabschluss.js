/* Tagesabschluss: Ab einer eingestellten Uhrzeit erscheint auf „Heute“ eine Karte.
   Was heute erledigt ist, was offen bleibt (mit einem Tippen auf morgen), der erste Termin von morgen
   und eine Zeile fürs Journal. Auf Wunsch mit Mitteilung, Nox liest es vor. */
(function () {
  const S = AS.store, Z = AS.zeit, E = () => S.d.einstellungen;
  const ein = () => Object.assign({ an: true, zeit: '20:00', mitteilung: true, fertig: '' }, E().abschluss || {});
  const minuten = hhmm => { const [h, m] = String(hhmm || '20:00').split(':').map(Number); return h * 60 + (m || 0); };
  const jetztMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  function soll() { const e = ein(); return e.an && jetztMin() >= minuten(e.zeit) && e.fertig !== Z.heute(); }

  /* ---------- Daten des Tages ---------- */
  function tag() {
    const heute = Z.heute(), morgen = Z.plusTage(heute, 1);
    const erledigt = S.d.aufgaben.filter(a => a.erledigt && a.erledigtAm && String(a.erledigtAm).slice(0, 10) === heute);
    const offen = S.d.aufgaben.filter(a => !a.erledigt && (a.spalte === 'heute' || (a.faellig && a.faellig <= heute)));
    const W = iso => AS.wiederholTermine ? AS.wiederholTermine(iso) : [];
    const termine = S.d.termine.filter(t => t.datum === heute || (t.bis && t.datum < heute && t.bis >= heute)).concat(W(heute));
    const morgenT = S.d.termine.concat(W(morgen)).filter(t => t.datum === morgen || (t.bis && t.datum < morgen && t.bis >= morgen)).sort((a, b) => (a.start || '00:00').localeCompare(b.start || '00:00'));
    const satz = ((S.d.journal || {})[heute] || {}).satz || '';
    return { heute, morgen, erledigt, offen, termine, morgenT, satz };
  }
  function vorlesetext(t) {
    const n = t.erledigt.length, o = t.offen.length, m = t.morgenT.find(x => x.start) || t.morgenT[0];
    let s = n ? `Heute hast du ${n === 1 ? 'eine Aufgabe' : n + ' Aufgaben'} erledigt. ` : 'Heute ist nichts abgehakt worden, auch okay. ';
    s += o ? `${o === 1 ? 'Eine ist' : o + ' sind'} noch offen. ` : 'Offen ist nichts mehr. ';
    s += m ? `Morgen geht es ${m.start ? 'um ' + m.start + ' Uhr ' : ''}mit ${m.titel} los.` : 'Morgen hast du noch keine Termine.';
    return s;
  }

  /* ---------- Karte ---------- */
  function karte() {
    const t = tag(), e = ein(), mt = t.morgenT.slice(0, 3);
    const zeile = (a, mitKnopf) => `<li class="ta-a" data-ta-aid="${a.id}">${mitKnopf ? '' : AS.i('check')}<span>${AS.esc(a.titel)}</span>${mitKnopf ? `<button class="ta-morgen" data-ta-morgen="${a.id}">Morgen</button>` : ''}</li>`;
    return `<section class="ta glas" id="tagesabschluss" aria-label="Tagesabschluss">
      <header class="ta-kopf"><span class="ta-mond">${AS.i('moon')}</span><div><h2>Tagesabschluss</h2><p>${AS.esc(Z.lang())}</p></div>
        <button class="ta-x" data-ta="spaeter" aria-label="Für heute ausblenden">${AS.i('x')}</button></header>
      <div class="ta-zahlen"><div><b class="disp">${t.erledigt.length}</b><span>erledigt</span></div><div><b class="disp">${t.offen.length}</b><span>offen</span></div><div><b class="disp">${t.termine.length}</b><span>${t.termine.length === 1 ? 'Termin' : 'Termine'}</span></div></div>
      <div class="ta-spalten">
        <div class="ta-sp"><h3>Geschafft</h3>${t.erledigt.length ? `<ul>${t.erledigt.slice(0, 5).map(a => zeile(a)).join('')}</ul>${t.erledigt.length > 5 ? `<p class="mini">und ${t.erledigt.length - 5} weitere</p>` : ''}` : '<p class="ta-leer">Heute nichts abgehakt.</p>'}</div>
        <div class="ta-sp"><h3>Noch offen${t.offen.length > 1 ? `<button class="ta-alle" data-ta="alle-morgen">Alle auf morgen</button>` : ''}</h3>${t.offen.length ? `<ul>${t.offen.slice(0, 5).map(a => zeile(a, true)).join('')}</ul>${t.offen.length > 5 ? `<p class="mini">und ${t.offen.length - 5} weitere</p>` : ''}` : '<p class="ta-leer">Alles erledigt.</p>'}</div>
        <div class="ta-sp"><h3>Morgen</h3>${mt.length ? `<ul class="ta-termine">${mt.map(x => `<li><time>${x.start || 'ganztags'}</time><span>${AS.esc(x.titel)}</span></li>`).join('')}</ul>` : '<p class="ta-leer">Noch keine Termine.</p>'}</div>
      </div>
      <label class="ta-journal"><span>Ein Satz zum Tag</span><input data-ta-satz maxlength="280" value="${AS.esc(t.satz)}" placeholder="Wie war dein Tag?" enterkeyhint="done"></label>
      <div class="ta-fuss"><button class="btn" data-ta="journal-schnell">${AS.i('lightning')}Journal in 30 Sek.</button>${E().figur && E().figur.an && AS.nox ? `<button class="btn" data-ta="vorlesen">${AS.i('speaker-high')}Nox liest vor</button>` : ''}<button class="btn voll" data-ta="fertig">${AS.i('check')}Tag abschließen</button></div>
    </section>`;
  }
  function einsetzen(main) {
    main = main || document.getElementById('haupt');
    const raster = main && main.querySelector('#raster');
    const alt = main && main.querySelector('#tagesabschluss');
    if (!raster || raster.classList.contains('bearbeiten') || AS.aktiveSeite !== 'heute' || !soll()) { if (alt) alt.remove(); return; }
    if (alt) {
      // Nur austauschen, wenn sich wirklich etwas geändert hat, und dann ohne Eingangs-Animation
      if (alt.contains(document.activeElement)) return;
      const neu = karte(); if (alt.dataset.html === neu) return;
      alt.outerHTML = neu; const k = document.getElementById('tagesabschluss'); if (k) { k.dataset.html = neu; k.style.animation = 'none'; }
      return;
    }
    const neu = karte(); raster.insertAdjacentHTML('afterbegin', neu); const k = document.getElementById('tagesabschluss'); if (k) k.dataset.html = neu;
  }
  function weg(animiert) {
    const k = document.getElementById('tagesabschluss'); if (!k) return;
    if (!animiert || E().wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches) { k.remove(); return; }
    const h = k.offsetHeight;
    k.animate([{ opacity: 1, transform: 'none', height: h + 'px' }, { opacity: 0, transform: 'translateY(-8px) scale(.98)', height: h + 'px' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => k.remove();
  }
  function aufMorgen(ids) {
    const morgen = Z.plusTage(Z.heute(), 1);
    S.aendern(d => d.aufgaben.forEach(a => { if (ids.includes(a.id)) { a.faellig = morgen; if (a.spalte === 'heute') a.spalte = 'woche'; } }), 'aufgaben');
    AS.ton && AS.ton('erledigt');
    AS.hinweis && AS.hinweis(ids.length === 1 ? 'Auf morgen verschoben.' : ids.length + ' Aufgaben auf morgen verschoben.');
  }
  const setzen = (fn, b = 'still') => S.aendern(d => { d.einstellungen.abschluss = Object.assign({ an: true, zeit: '20:00', mitteilung: true, fertig: '' }, d.einstellungen.abschluss || {}); fn(d.einstellungen.abschluss); }, b);

  /* Klicks und Eingaben (auf der Karte und in den Einstellungen) */
  let satzTimer;
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t.closest) return;
    const m = t.closest('[data-ta-morgen]'); if (m) { ev.stopPropagation(); aufMorgen([m.dataset.taMorgen]); return; }
    const b = t.closest('[data-ta]'); if (b) {
      ev.stopPropagation(); const a = b.dataset.ta;
      if (a === 'alle-morgen') aufMorgen(tag().offen.map(x => x.id));
      if (a === 'vorlesen' && AS.nox) { AS.nox.zeigen && AS.nox.zeigen(); AS.nox.sagen(vorlesetext(tag()), { mitText: true }); }
      if (a === 'journal-schnell') { AS.journalSchnell = true; location.hash = '#/journal'; if (AS.aktiveSeite === 'journal' && AS.journalSchnellStart) AS.journalSchnellStart(); return; }
      if (a === 'fertig' || a === 'spaeter') { setzen(e => e.fertig = Z.heute()); weg(true); AS.ton && AS.ton(a === 'fertig' ? 'erledigt' : 'zu'); if (a === 'fertig') AS.hinweis && AS.hinweis('Gute Nacht. Der Tag ist abgeschlossen.'); }
      return;
    }
    const sw = t.closest('[data-ta-schalter]'); if (sw) { const k = sw.dataset.taSchalter; setzen(e => e[k] = !e[k]); sw.classList.toggle('an', ein()[k]); planen(); AS.ton && AS.ton('klick'); if (k === 'an') { const o = sw.closest('.ta-einst'); o && o.querySelector('.ta-opt').classList.toggle('aus', !ein().an); } return; }
    const vs = t.closest('[data-ta-vorschau]'); if (vs) { setzen(e => e.fertig = ''); location.hash = '#/heute'; setTimeout(() => { const alt = ein().zeit; E().abschluss.zeit = '00:00'; einsetzen(); E().abschluss.zeit = alt; const k = document.getElementById('tagesabschluss'); k && k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 450); }
  }, true);
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.matches && t.matches('[data-ta-satz]')) { clearTimeout(satzTimer); const v = t.value.trim(); satzTimer = setTimeout(() => S.aendern(d => { const h = Z.heute(); d.journal[h] = d.journal[h] || {}; if (v) d.journal[h].satz = v; else delete d.journal[h].satz; }, 'still'), 400); }
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.matches && t.matches('[data-ta-zeit]')) { setzen(e => { e.zeit = t.value || '20:00'; e.fertig = e.fertig === Z.heute() && jetztMin() < minuten(t.value) ? '' : e.fertig; }); planen(); einsetzen(); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('[data-ta-satz]')) ev.target.blur(); });

  /* Karte für Studio → Benachrichtigungen */
  AS.abschlussKarte = function () {
    const e = ein();
    return `<div class="glas stp-k2 ta-einst"><h3>${AS.i('moon')}Tagesabschluss</h3>
      <div class="st-zeile"><span class="l">Abends auf „Heute“ zeigen</span><button class="schalter ${e.an ? 'an' : ''}" data-ta-schalter="an" aria-label="Tagesabschluss an"></button></div>
      <div class="ta-opt ${e.an ? '' : 'aus'}">
        <div class="st-zeile"><span class="l">Ab</span><input type="time" class="mt-time" data-ta-zeit value="${e.zeit}"></div>
        <div class="st-zeile"><span class="l">Mitteilung dazu</span><button class="schalter ${e.mitteilung ? 'an' : ''}" data-ta-schalter="mitteilung" aria-label="Mitteilung zum Tagesabschluss"></button></div>
        <div class="fb-ab"><button class="btn" data-ta-vorschau>${AS.i('moon')}Jetzt ansehen</button></div></div></div>`;
  };

  /* ---------- Mitteilung zur eingestellten Uhrzeit ---------- */
  let timer = null;
  function planen() {
    clearTimeout(timer);
    const e = ein(); if (!e.an || !e.mitteilung || e.fertig === Z.heute()) return;
    const ms = minuten(e.zeit) * 60e3 - (jetztMin() * 60e3 + new Date().getSeconds() * 1e3);
    if (ms < 0) return;
    timer = setTimeout(() => {
      let gesendet = ''; try { gesendet = localStorage.getItem('alltags-studio-abschluss-gesendet'); } catch (x) { }
      if (gesendet === Z.heute() || ein().fertig === Z.heute()) return;
      try { localStorage.setItem('alltags-studio-abschluss-gesendet', Z.heute()); } catch (x) { }
      const t = tag(), text = `${t.erledigt.length} erledigt, ${t.offen.length} offen. Kurz den Tag abschließen?`;
      const m = E().mitteilungen;
      if (!document.hidden && E().figur && E().figur.an && AS.nox) AS.nox.sagen('Zeit für den Tagesabschluss. ' + text, { mitText: true });
      else if (m && m.an && AS.mitteilungSenden) AS.mitteilungSenden('Tagesabschluss', text);
      einsetzen();
    }, ms);
  }

  /* Heute-Seite erweitern, ohne sie umzubauen */
  const seite = AS.seiten && AS.seiten.heute;
  if (seite) { const alt = seite.render; seite.render = function (main) { alt.call(this, main); einsetzen(main); }; }
  // Bei Änderungen (Aufgabe abgehakt, auf morgen geschoben) die Karte frisch halten
  S.an('alles', () => setTimeout(() => { if (AS.aktiveSeite === 'heute') einsetzen(); }, 0));
  setInterval(() => { if (AS.aktiveSeite === 'heute') einsetzen(); }, 60e3);
  setTimeout(planen, 1500); setInterval(planen, 30 * 60e3);
  AS.tagesabschluss = { soll, einsetzen, vorlesetext: () => vorlesetext(tag()), planen };
})();
