/* Seite: Kalender
   Ansichten Jahr, Monat, Woche, Tag · Zoom-Übergänge · Schnelleingabe mit Vorschau ·
   Termine ziehen · Filter · eigene Kategorien und Symbole */
(function () {
  AS.virtuellZiel = id => /^v-g-/.test(id) ? '#/geburtstage' : /^v-pj-/.test(id) ? '#/projekte' : /^v-[sf]-/.test(id) ? '#/sport' : '#/ausbildung';
  const S = AS.store, Z = AS.zeit;
  const SYMBOLE = ['briefcase', 'graduation-cap', 'soccer-ball', 'house', 'cake', 'flag', 'scissors', 'tooth', 'first-aid', 'film-strip', 'music-note', 'game-controller', 'users', 'pizza', 'shopping-cart', 'car', 'airplane', 'book-open', 'barbell', 'heart', 'star', 'gift', 'confetti', 'paint-brush'];
  const FARBEN = ['#3B8CFF', '#4FD1E8', '#5FD39A', '#9BE07A', '#FFD36A', '#FF9B6A', '#FF6B6B', '#FF6FB0', '#9B8CFF', '#C9D2E3'];
  const H = 52; // Pixel pro Stunde in Tag und Woche

  const st = { ansicht: 'monat', datum: Z.heute(), aus: new Set(), main: null };

  /* ---------- Hilfen ---------- */
  const min = hm => { if (!hm) return null; const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const FEDER = 'cubic-bezier(.2,.9,.25,1.12)', WEICH = 'cubic-bezier(.3,.8,.2,1)';
  function termineAm(iso) {
    const extra = (AS.ausbildungTermine ? AS.ausbildungTermine(iso) : []).concat(AS.sportTermine ? AS.sportTermine(iso) : []).concat(AS.projektTermine ? AS.projektTermine(iso) : []).concat(AS.geburtstagTermine ? AS.geburtstagTermine(iso) : []);
    return S.d.termine.filter(t => t.datum === iso).concat(extra).filter(t => !st.aus.has(t.kat))
      .sort((a, b) => (a.start ? min(a.start) : -1) - (b.start ? min(b.start) : -1));
  }
  function aufgabenAm(iso) { return S.d.aufgaben.filter(a => !a.erledigt && a.faellig === iso); }
  function kw(iso) { const d = Z.datum(iso); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); }
  function montag(iso) { const d = Z.datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z.iso(d); }
  function icon(t) { return AS.i(t.icon || S.kat(t.kat).icon || 'calendar-blank'); }

  /* ---------- Kopf ---------- */
  function kopf() {
    const d = Z.datum(st.datum);
    let titel, sub;
    if (st.ansicht === 'jahr') { titel = d.getFullYear(); sub = 'Jahresübersicht'; }
    else if (st.ansicht === 'monat') { titel = Z.MONATE[d.getMonth()]; sub = d.getFullYear(); }
    else if (st.ansicht === 'woche') { const m = montag(st.datum); titel = 'KW ' + kw(st.datum); sub = Z.datum(m).getDate() + '. bis ' + Z.datum(Z.plusTage(m, 6)).getDate() + '. ' + Z.MONATE[Z.datum(Z.plusTage(m, 6)).getMonth()]; }
    else { titel = Z.TAGE[d.getDay()]; sub = d.getDate() + '. ' + Z.MONATE[d.getMonth()] + ' ' + d.getFullYear(); }
    return `<header class="kopf"><h1 class="disp" id="kopf-titel">${titel}</h1><div class="datum">${sub}</div>
      <div class="rechts"><button class="rund gross" data-k="zurueck" aria-label="Zurück">${AS.i('caret-left')}</button><button class="rund gross" data-k="vor" aria-label="Weiter">${AS.i('caret-right')}</button>
      <button class="btn" data-k="heute">Heute</button>
      <div class="umsch glas">${['jahr', 'monat', 'woche', 'tag'].map(a => `<button class="${a === st.ansicht ? 'an' : ''}" data-ansicht="${a}">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')}</div></div></header>`;
  }

  function leiste() {
    return `<div class="k-leiste"><label class="schnell glas">${AS.i('sparkle')}<input id="schnell" placeholder="Schnelleingabe: z. B. „Fr 18 Uhr Training“" autocomplete="off"><kbd>Enter</kbd></label>
      <div class="k-filter">${S.d.kategorien.map(k => `<button class="fchip ${st.aus.has(k.id) ? 'aus' : ''}" data-filter="${k.id}" style="--k:${k.farbe}">${AS.i(k.icon)}${AS.esc(k.name)}</button>`).join('')}</div></div>`;
  }

  /* ---------- Monat ---------- */
  function balken(t, i = 0) {
    const k = S.kat(t.kat);
    return `<div class="eb" data-tid="${t.id}" style="--k:${k.farbe};--v:${i}">${icon(t)}<span>${t.start ? `<b>${t.start}</b> ` : ''}${AS.esc(t.titel)}</span></div>`;
  }
  function monatsRaster() {
    const d = Z.datum(st.datum), erster = new Date(d.getFullYear(), d.getMonth(), 1);
    const start = new Date(erster); start.setDate(1 - (erster.getDay() + 6) % 7);
    const heute = Z.heute();
    let h = `<div class="mg">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => `<div class="mh">${x}</div>`).join('')}`;
    for (let i = 0; i < 42; i++) {
      const tag = new Date(start); tag.setDate(start.getDate() + i);
      const iso = Z.iso(tag), liste = termineAm(iso);
      h += `<div class="mz ${tag.getMonth() !== d.getMonth() ? 'aussen' : ''} ${iso === heute ? 'heute' : ''} ${iso === st.datum ? 'sel' : ''} ${tag.getDay() % 6 === 0 ? 'we' : ''}" data-tag="${iso}" style="--r:${Math.floor(i / 7)}">
        <div class="mn"><span>${tag.getDate()}</span></div>${liste.slice(0, 3).map((t, j) => balken(t, Math.floor(i / 7) + j * .3)).join('')}${liste.length > 3 ? `<div class="mehr">+${liste.length - 3} weitere</div>` : ''}</div>`;
    }
    return h + '</div>';
  }
  function tagesFenster() {
    const d = Z.datum(st.datum), liste = termineAm(st.datum), auf = aufgabenAm(st.datum);
    return `<aside class="tf glas" id="tf"><div class="mini">Ausgewählt</div>
      <div class="disp tf-t">${Z.TAGE[d.getDay()]} ${d.getDate()}.</div>
      <div class="mini" style="margin-bottom:14px">${Z.MONATE[d.getMonth()]} ${d.getFullYear()} · ${liste.length} Termin${liste.length === 1 ? '' : 'e'} · KW ${kw(st.datum)}</div>
      <div class="tf-liste">${liste.map((t, i) => { const k = S.kat(t.kat); return `<button class="pe" data-tid="${t.id}" style="--k:${k.farbe};--v:${i}"><span class="pi">${icon(t)}</span><div><b>${AS.esc(t.titel)}</b><span class="mini">${t.start ? t.start + (t.ende ? ' bis ' + t.ende : '') : 'ganztägig'} · ${AS.esc(k.name)}</span></div></button>`; }).join('')}
      <button class="pe neu" data-k="neu" style="--v:${liste.length}">${AS.i('plus')}<div><b>Termin hinzufügen</b><span class="mini">oder oben eintippen</span></div></button></div>
      ${auf.length ? `<div class="mini" style="margin:16px 0 6px">Fällige Aufgaben</div>${auf.map(a => `<div class="tf-auf"><span class="cbk"></span>${AS.esc(a.titel)}</div>`).join('')}` : ''}
      <div class="tipp-k">${AS.i('arrows-out-simple')}${AS.geraet() === 'handy' ? 'Nochmal tippen' : 'Doppelklick'} auf den Tag zoomt rein</div></aside>`;
  }

  /* ---------- Tag ---------- */
  function spalten(liste) {
    const mitZeit = liste.filter(t => t.start).map(t => ({ t, a: min(t.start), e: t.ende ? Math.max(min(t.ende), min(t.start) + 20) : min(t.start) + 60 }));
    const enden = [];
    mitZeit.forEach(x => { let s = enden.findIndex(e => e <= x.a); if (s < 0) { s = enden.length; enden.push(0); } enden[s] = x.e; x.s = s; });
    mitZeit.forEach(x => { x.n = Math.max(1, ...mitZeit.filter(y => y.a < x.e && y.e > x.a).map(y => y.s + 1)); });
    return mitZeit;
  }
  function zeitachse(iso, schmal) {
    const liste = termineAm(iso), ganz = liste.filter(t => !t.start), lagen = spalten(liste);
    const jetzt = new Date(), istHeute = iso === Z.heute(), nm = jetzt.getHours() * 60 + jetzt.getMinutes();
    return `${ganz.length ? `<div class="ganz">${ganz.map(t => balken(t)).join('')}</div>` : ''}
      <div class="za" data-tag="${iso}" style="height:${24 * H}px">${schmal ? '' : [...Array(24)].map((_, h) => `<div class="zs" style="top:${h * H}px"><span>${String(h).padStart(2, '0')}:00</span></div>`).join('')}
      ${lagen.map(({ t, a, e, s, n }, i) => { const k = S.kat(t.kat); return `<div class="zb" data-tid="${t.id}" style="--k:${k.farbe};--v:${i};top:${a / 60 * H}px;height:${(e - a) / 60 * H - 4}px;left:calc(${schmal ? 4 : 64}px + (100% - ${schmal ? 8 : 72}px) * ${s / n});width:calc((100% - ${schmal ? 8 : 72}px) / ${n} - 6px)">
        <span class="pi">${icon(t)}</span><div><b>${AS.esc(t.titel)}</b><span class="mini">${t.start}${t.ende ? ' bis ' + t.ende : ''}</span></div>${schmal ? '' : '<i class="griff"></i>'}</div>`; }).join('')}
      ${istHeute ? `<div class="jetzt" style="top:${nm / 60 * H}px">${schmal ? '' : `<span>${Z.jetztHM()}</span>`}</div>` : ''}</div>`;
  }
  function tagAnsicht() {
    const liste = termineAm(st.datum), auf = aufgabenAm(st.datum);
    const belegt = spalten(liste).reduce((s, x) => s + Math.max(0, Math.min(x.e, 22 * 60) - Math.max(x.a, 7 * 60)), 0);
    const frei = Math.max(0, 15 * 60 - belegt);
    return `<div class="tg"><div class="glas tg-achse" id="achse"><button class="btn klein zur" data-ansicht="monat">${AS.i('caret-left')}Monat</button>${zeitachse(st.datum)}</div>
      <div class="tg-seite"><section class="glas wg-k"><h3>${AS.i('check-square')}Aufgaben am Tag</h3>${auf.length ? auf.map(a => `<div class="tf-auf"><span class="cbk"></span>${AS.esc(a.titel)}</div>`).join('') : '<p class="mini" style="margin:0">Keine fälligen Aufgaben.</p>'}</section>
      <section class="glas wg-k"><h3>${AS.i('clock')}Freie Zeit</h3><div class="disp" style="font-size:52px">${Math.floor(frei / 60)} Std${frei % 60 ? ' ' + frei % 60 : ''}</div><p class="mini" style="margin:4px 0 0">zwischen 7 und 22 Uhr</p></section>
      <button class="btn" data-k="neu" style="align-self:flex-start">${AS.i('plus')}Termin</button>
      <p class="mini">${AS.i('dots-six-vertical')} Termine ziehen zum Verschieben, Unterkante ziehen für die Dauer.</p></div></div>`;
  }

  /* ---------- Woche ---------- */
  function wocheAnsicht() {
    const m = montag(st.datum), heute = Z.heute();
    const tage = [...Array(7)].map((_, i) => Z.plusTage(m, i));
    return `<div class="glas wo" id="achse"><div class="wo-kopf"><div></div>${tage.map(t => { const d = Z.datum(t); return `<button class="wo-t ${t === heute ? 'heute' : ''} ${t === st.datum ? 'sel' : ''}" data-tag="${t}"><span>${Z.TAGE[d.getDay()].slice(0, 2)}</span><b>${d.getDate()}</b></button>`; }).join('')}</div>
      <div class="wo-rumpf"><div class="wo-zeit" style="height:${24 * H}px">${[...Array(24)].map((_, h) => `<span style="top:${h * H}px">${String(h).padStart(2, '0')}</span>`).join('')}</div>
      ${tage.map(t => `<div class="wo-sp">${zeitachse(t, true)}</div>`).join('')}</div></div>`;
  }

  /* ---------- Jahr ---------- */
  function jahrAnsicht() {
    const j = +st.datum.slice(0, 4), heute = Z.heute();
    return `<div class="jr">${Z.MONATE.map((n, m) => {
      const erster = new Date(j, m, 1), off = (erster.getDay() + 6) % 7, tage = new Date(j, m + 1, 0).getDate();
      let zellen = '<i></i>'.repeat(off);
      for (let t = 1; t <= tage; t++) {
        const iso = Z.iso(new Date(j, m, t)), l = termineAm(iso);
        zellen += `<i class="${iso === heute ? 'heute' : ''} ${l.length ? 'hat' : ''}" ${l.length ? `style="--k:${S.kat(l[0].kat).farbe}"` : ''}>${t}</i>`;
      }
      return `<button class="glas jm ${m === new Date().getMonth() && j === new Date().getFullYear() ? 'aktuell' : ''}" data-monat="${m}" style="--v:${m}"><b class="disp">${n}</b><div class="jm-r">${zellen}</div></button>`;
    }).join('')}</div>`;
  }

  /* ---------- Zeichnen ---------- */
  function inhalt() {
    if (st.ansicht === 'monat') return `<div class="kw"><div class="glas mw" id="mw">${monatsRaster()}</div>${tagesFenster()}</div>`;
    if (st.ansicht === 'tag') return tagAnsicht();
    if (st.ansicht === 'woche') return wocheAnsicht();
    return jahrAnsicht();
  }
  function render(main, art) {
    st.main = main;
    main.innerHTML = kopf() + leiste() + `<div id="k-inhalt" class="k-inhalt ${art || 'auf'}">${inhalt()}</div>`;
    nachZeichnen();
  }
  function nachZeichnen() {
    const achse = AS.$('#achse', st.main);
    if (achse && (st.ansicht === 'tag' || st.ansicht === 'woche')) {
      const n = new Date(), ziel = st.datum === Z.heute() && st.ansicht === 'tag' ? Math.min(n.getHours() - 2, 14) * H : 6.8 * H;
      const box = st.ansicht === 'tag' ? achse : AS.$('.wo-rumpf', achse);
      requestAnimationFrame(() => box.scrollTo({ top: Math.max(0, ziel), behavior: tempo() < 1 ? 'auto' : 'smooth' }));
    }
    if (st.ansicht === 'tag') ziehenTag();
    if (st.ansicht === 'monat') ziehenMonat();
  }
  function nurInhalt(art) {
    const k = AS.$('#k-inhalt', st.main);
    const kp = AS.$('.kopf', st.main); kp.outerHTML = kopf();
    k.className = 'k-inhalt ' + (art || 'auf'); k.innerHTML = inhalt();
    nachZeichnen();
  }
  function fensterNeu() {
    const alt = AS.$('#tf', st.main); if (!alt) return;
    alt.outerHTML = tagesFenster();
    AS.$('#tf', st.main).classList.add('wechsel');
  }

  /* ---------- Übergänge ---------- */
  function blaettern(richtung) {
    const k = AS.$('#k-inhalt', st.main), raster = st.ansicht === 'monat' ? AS.$('#mw', st.main) : k;
    if ((st.ansicht === 'monat' || st.ansicht === 'jahr') && tempo() === 1) return umblaettern(richtung, raster);
    const raus = raster.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-richtung * 60}px)`, opacity: 0 }], { duration: 180 * tempo(), easing: 'ease-in' });
    raus.onfinish = () => {
      const d = Z.datum(st.datum);
      if (st.ansicht === 'monat') st.datum = Z.iso(new Date(d.getFullYear(), d.getMonth() + richtung, 1));
      else if (st.ansicht === 'jahr') st.datum = Z.iso(new Date(d.getFullYear() + richtung, d.getMonth(), 1));
      else st.datum = Z.plusTage(st.datum, st.ansicht === 'woche' ? 7 * richtung : richtung);
      if (st.ansicht === 'monat' && st.datum.slice(0, 7) === Z.heute().slice(0, 7)) st.datum = Z.heute();
      nurInhalt('still');
      const neu = st.ansicht === 'monat' ? AS.$('#mw', st.main) : AS.$('#k-inhalt', st.main);
      neu.animate([{ transform: `translateX(${richtung * 80}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 * tempo(), easing: FEDER });
    };
  }

  /* Monat und Jahr: Blatt klappt wie beim Wandkalender nach oben weg (vor) oder fällt von oben herunter (zurück) */
  function umblaettern(richtung, raster) {
    const r = raster.getBoundingClientRect(), geist = raster.cloneNode(true);
    geist.removeAttribute('id'); geist.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    geist.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:6;pointer-events:none;transform-origin:50% 0;backface-visibility:hidden`;
    const d = Z.datum(st.datum);
    if (st.ansicht === 'monat') st.datum = Z.iso(new Date(d.getFullYear(), d.getMonth() + richtung, 1)); else st.datum = Z.iso(new Date(d.getFullYear() + richtung, d.getMonth(), 1));
    if (st.ansicht === 'monat' && st.datum.slice(0, 7) === Z.heute().slice(0, 7)) st.datum = Z.heute();
    nurInhalt('still');
    const neu = st.ansicht === 'monat' ? AS.$('#mw', st.main) : AS.$('#k-inhalt', st.main);
    AS.ton('klick');
    if (richtung > 0) {
      document.body.appendChild(geist);
      geist.animate([{ transform: 'perspective(1600px) rotateX(0)', filter: 'brightness(1)', opacity: 1 }, { transform: 'perspective(1600px) rotateX(-96deg)', filter: 'brightness(1.6)', opacity: .9, offset: .85 }, { transform: 'perspective(1600px) rotateX(-110deg)', opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }).onfinish = () => geist.remove();
      neu.animate([{ transform: 'scale(.97)', filter: 'brightness(.6)' }, { transform: 'none', filter: 'brightness(1)' }], { duration: 640, easing: 'cubic-bezier(.3,.8,.2,1)' });
    } else {
      document.body.appendChild(geist);
      geist.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 560, fill: 'forwards' }).onfinish = () => geist.remove();
      neu.style.transformOrigin = '50% 0';
      neu.animate([{ transform: 'perspective(1600px) rotateX(-100deg)', opacity: 0, filter: 'brightness(1.5)' }, { opacity: 1, offset: .2 }, { transform: 'perspective(1600px) rotateX(6deg)', offset: .8 }, { transform: 'none', opacity: 1, filter: 'brightness(1)' }], { duration: 680, easing: 'cubic-bezier(.3,.7,.2,1)' }).onfinish = () => neu.style.transformOrigin = '';
    }
  }

  /* Zoom: ein Element wächst aus seiner Position zur ganzen Fläche (oder schrumpft zurück) */
  function zoom(quelle, neueAnsicht, rueckwaerts) {
    const k = AS.$('#k-inhalt', st.main);
    const vonR = quelle ? quelle.getBoundingClientRect() : null;
    const flaeche = k.getBoundingClientRect();
    const alt = k.cloneNode(true);
    st.ansicht = neueAnsicht;
    nurInhalt('still');
    if (!vonR || tempo() < 1) { k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); return; }
    // Geist des alten Inhalts blendet aus
    alt.style.cssText = `position:fixed;left:${flaeche.left}px;top:${flaeche.top}px;width:${flaeche.width}px;pointer-events:none;z-index:5`;
    document.body.appendChild(alt);
    const neuR = k.getBoundingClientRect();
    const sichtUnten = Math.min(neuR.bottom, innerHeight);
    const t = Math.max(0, vonR.top - neuR.top), l = Math.max(0, vonR.left - neuR.left);
    const r = Math.max(0, neuR.right - vonR.right), u = Math.max(0, neuR.bottom - vonR.bottom - (neuR.bottom - sichtUnten) * 0);
    k.animate([{ clipPath: `inset(${t}px ${r}px ${u}px ${l}px round 18px)`, opacity: .5, filter: 'brightness(1.4)' }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1, filter: 'none' }], { duration: 560, easing: WEICH });
    alt.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'scale(1.03)', filter: 'blur(6px)' }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).onfinish = () => alt.remove();
    AS.ton('auf');
  }

  function zuTag(iso) {
    st.datum = iso;
    const zelle = AS.$(`.mz[data-tag="${iso}"]`, st.main) || AS.$(`.wo-t[data-tag="${iso}"]`, st.main);
    zoom(zelle, 'tag');
  }
  function ansichtWechseln(a) {
    if (a === st.ansicht) return;
    const von = st.ansicht;
    if (von === 'tag' && a === 'monat') {
      st.ansicht = 'monat'; nurInhalt('still');
      const zelle = AS.$(`.mz[data-tag="${st.datum}"]`, st.main);
      if (zelle && tempo() === 1) { zelle.animate([{ transform: 'scale(2.2)', opacity: 0, zIndex: 3 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: WEICH }); AS.$('#mw', st.main).animate([{ opacity: .3 }, { opacity: 1 }], { duration: 420 }); }
      AS.ton('zu'); return;
    }
    if (von === 'monat' && a === 'jahr') {
      st.ansicht = 'jahr'; nurInhalt('still');
      const m = AS.$(`.jm[data-monat="${Z.datum(st.datum).getMonth()}"]`, st.main);
      if (m && tempo() === 1) m.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: WEICH });
      AS.ton('zu'); return;
    }
    st.ansicht = a; AS.ton('klick'); nurInhalt('auf');
  }

  /* ---------- Schnelleingabe ---------- */
  const WT = { mo: 1, di: 2, mi: 3, do: 4, fr: 5, sa: 6, so: 0 };
  function lesen(text) {
    let rest = ' ' + text.trim() + ' ', datum = null, start = '', ende = '';
    const heute = Z.heute();
    const weg = re => { const m = rest.match(re); if (m) rest = rest.replace(m[0], ' '); return m; };
    let m;
    if (weg(/\s(heute)\s/i)) datum = heute;
    else if (weg(/\s(übermorgen|uebermorgen)\s/i)) datum = Z.plusTage(heute, 2);
    else if (weg(/\s(morgen)\s/i)) datum = Z.plusTage(heute, 1);
    else if ((m = weg(/\s(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?\s/))) {
      let j = m[3] ? +m[3] : +heute.slice(0, 4); if (j < 100) j += 2000;
      datum = Z.iso(new Date(j, +m[2] - 1, +m[1]));
      if (!m[3] && datum < heute) datum = Z.iso(new Date(j + 1, +m[2] - 1, +m[1]));
    }
    else if ((m = weg(/\s(mo|di|mi|do|fr|sa|so)[a-z]*\.?\s/i))) {
      const ziel = WT[m[1].toLowerCase()], d = Z.datum(heute); let n = (ziel - d.getDay() + 7) % 7; datum = Z.plusTage(heute, n);
    }
    if ((m = weg(/\s(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|bis)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(uhr)?\s/i))) {
      start = hm(+m[1] * 60 + (+m[2] || 0)); ende = hm(+m[3] * 60 + (+m[4] || 0));
    } else if ((m = weg(/\s(?:um\s)?(\d{1,2})(?:[:.](\d{2}))?\s*uhr\s/i)) || (m = weg(/\s(\d{1,2}):(\d{2})\s/))) {
      start = hm(Math.min(23, +m[1]) * 60 + (+m[2] || 0));
      ende = hm(Math.min(23 * 60 + 59, min(start) + 60));
    }
    const titel = rest.replace(/\s+/g, ' ').trim();
    const tl = titel.toLowerCase();
    let kat = 'privat';
    if (/training|spiel|sport|turnier/.test(tl)) kat = 'sport';
    if (/fcm|magdeburg/.test(tl)) kat = 'fcm';
    if (/geburtstag/.test(tl)) kat = 'geb';
    if (/schule|klausur|block|prüfung/.test(tl)) kat = 'schule';
    if (/amt|arbeit|dienst|besprechung/.test(tl)) kat = 'amt';
    if (!S.d.kategorien.some(k => k.id === kat)) kat = S.d.kategorien[0].id;
    return { titel, datum: datum || st.datum, start, ende, kat };
  }
  function vorschau(text) {
    AS.$$('.eb.geist', st.main).forEach(e => e.remove());
    if (!text.trim() || st.ansicht !== 'monat') return;
    const t = lesen(text); if (!t.titel) return;
    const zelle = AS.$(`.mz[data-tag="${t.datum}"]`, st.main); if (!zelle) return;
    const el = document.createElement('div');
    el.className = 'eb geist'; el.style.setProperty('--k', S.kat(t.kat).farbe);
    el.innerHTML = `${AS.i(S.kat(t.kat).icon)}<span>${t.start ? `<b>${t.start}</b> ` : ''}${AS.esc(t.titel)}</span>`;
    zelle.appendChild(el);
  }
  function schnellSpeichern(input) {
    const t = lesen(input.value);
    if (!t.titel) { AS.ton('fehler'); return; }
    const neu = { id: S.id(), ...t };
    const geist = AS.$('.eb.geist', st.main), vonR = input.getBoundingClientRect();
    const fertig = () => {
      S.aendern(d => d.termine.push(neu), 'termine-still');
      input.value = '';
      if (st.ansicht === 'monat' && st.datum.slice(0, 7) !== t.datum.slice(0, 7)) st.datum = t.datum;
      st.datum = t.datum;
      nurInhalt('still');
      const el = AS.$(`[data-tid="${neu.id}"]`, st.main);
      if (el) el.classList.add('neu');
      AS.ton('erledigt');
      AS.hinweis(`${AS.esc(t.titel)} am ${Z.kurz(t.datum)}${t.start ? ' um ' + t.start : ''} eingetragen`, 'Rückgängig', () => { S.aendern(d => d.termine = d.termine.filter(x => x.id !== neu.id), 'termine'); });
    };
    if (geist && tempo() === 1) {
      const zielR = geist.getBoundingClientRect();
      const flieger = geist.cloneNode(true); flieger.classList.remove('geist'); flieger.classList.add('flieger');
      flieger.style.cssText += `;position:fixed;left:${zielR.left}px;top:${zielR.top}px;width:${zielR.width}px;z-index:90;margin:0`;
      document.body.appendChild(flieger); geist.style.opacity = 0;
      const dx = vonR.left + 40 - zielR.left, dy = vonR.top + 8 - zielR.top;
      flieger.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.3)`, opacity: .4 }, { transform: `translate(${dx * .4}px,${dy * .5 - 40}px) scale(1.15)`, opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: WEICH })
        .onfinish = () => { flieger.remove(); fertig(); };
    } else fertig();
  }

  /* ---------- Ziehen im Monat ---------- */
  function ziehenMonat() {
    const mw = AS.$('#mw', st.main); if (!mw) return;
    let zug = null;
    mw.onpointerdown = e => {
      const eb = e.target.closest('.eb:not(.geist)'); if (!eb || e.button > 0 || (eb.dataset.tid || '').startsWith('v-')) return;
      zug = { eb, x: e.clientX, y: e.clientY, aktiv: false, id: eb.dataset.tid };
    };
    mw.onpointermove = e => {
      if (!zug) return;
      if (!zug.aktiv) {
        if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 6) return;
        zug.aktiv = true; const r = zug.eb.getBoundingClientRect();
        zug.geist = zug.eb.cloneNode(true); zug.geist.classList.add('hebt');
        zug.geist.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;z-index:90;pointer-events:none;margin:0`;
        zug.ox = e.clientX - r.left; zug.oy = e.clientY - r.top;
        document.body.appendChild(zug.geist); zug.eb.style.opacity = .25; mw.setPointerCapture(e.pointerId); AS.ton('klick');
      }
      zug.geist.style.left = (e.clientX - zug.ox) + 'px'; zug.geist.style.top = (e.clientY - zug.oy) + 'px';
      const z = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('mz'));
      AS.$$('.mz.ziel', mw).forEach(x => x !== z && x.classList.remove('ziel'));
      if (z) z.classList.add('ziel'); zug.ziel = z;
    };
    mw.onpointerup = mw.onpointercancel = () => {
      if (!zug) return;
      const z = zug;
      zug = null;
      if (!z.aktiv) return;
      AS.$$('.mz.ziel', mw).forEach(x => x.classList.remove('ziel'));
      if (z.ziel && z.ziel.dataset.tag) {
        const nach = z.ziel.dataset.tag, zr = z.ziel.getBoundingClientRect();
        z.geist.animate([{ transform: 'rotate(-2deg) scale(1.05)' }, { transform: `translate(${zr.left + 6 - parseFloat(z.geist.style.left)}px,${zr.top + 30 - parseFloat(z.geist.style.top)}px) scale(1)` }], { duration: 220, easing: WEICH, fill: 'forwards' })
          .onfinish = () => {
            z.geist.remove();
            let alt; S.aendern(d => { const t = d.termine.find(x => x.id === z.id); alt = t.datum; t.datum = nach; }, 'termine-still');
            if (nach.slice(0, 7) === st.datum.slice(0, 7)) st.datum = nach; nurInhalt('still');
            const el = AS.$(`[data-tid="${z.id}"]`, st.main); if (el) el.classList.add('rastet');
            AS.ton('erledigt');
            if (alt !== nach) AS.hinweis('Termin verschoben auf ' + Z.kurz(nach), 'Rückgängig', () => { S.aendern(d => { d.termine.find(x => x.id === z.id).datum = alt; }, 'termine'); });
          };
      } else { z.geist.remove(); z.eb.style.opacity = ''; }
      setTimeout(() => { klickSperre = false; }, 0); klickSperre = true;
    };
  }
  let klickSperre = false;

  /* ---------- Ziehen im Tag (verschieben, Dauer) ---------- */
  function ziehenTag() {
    const za = AS.$('.tg .za', st.main); if (!za) return;
    let zug = null;
    za.onpointerdown = e => {
      const zb = e.target.closest('.zb'); if (!zb) return;
      if (zb.dataset.tid.startsWith('v-')) { location.hash = AS.virtuellZiel(zb.dataset.tid); return; }
      const t = S.d.termine.find(x => x.id === zb.dataset.tid);
      zug = { zb, t, art: e.target.classList.contains('griff') ? 'dauer' : 'zug', y: e.clientY, a: min(t.start), e: t.ende ? min(t.ende) : min(t.start) + 60, aktiv: false, letzt: null };
    };
    za.onpointermove = e => {
      if (!zug) return;
      const dy = e.clientY - zug.y;
      if (!zug.aktiv) { if (Math.abs(dy) < 5) return; zug.aktiv = true; zug.zb.classList.add('hebt'); za.setPointerCapture(e.pointerId); }
      const schritt = Math.round(dy / H * 4) * 15;
      let a = zug.a, en = zug.e;
      if (zug.art === 'zug') { a = Math.max(0, Math.min(24 * 60 - (zug.e - zug.a), zug.a + schritt)); en = a + (zug.e - zug.a); }
      else en = Math.max(zug.a + 15, Math.min(24 * 60, zug.e + schritt));
      if (zug.letzt !== a + '-' + en) { zug.letzt = a + '-' + en; AS.ton('klick'); }
      zug.zb.style.top = a / 60 * H + 'px'; zug.zb.style.height = (en - a) / 60 * H - 4 + 'px';
      AS.$('.mini', zug.zb).textContent = hm(a) + ' bis ' + hm(en);
      zug.neu = [a, en];
    };
    za.onpointerup = za.onpointercancel = () => {
      if (!zug) return; const z = zug; zug = null;
      if (!z.aktiv) { terminFenster(z.t); return; }
      z.zb.classList.remove('hebt');
      if (z.neu) { S.aendern(d => { const t = d.termine.find(x => x.id === z.t.id); t.start = hm(z.neu[0]); t.ende = hm(Math.min(z.neu[1], 23 * 60 + 59)); }, 'termine-still'); AS.ton('erledigt'); nurInhalt('still'); }
    };
  }

  /* ---------- Termin-Fenster ---------- */
  function terminFenster(t) {
    const neu = !t;
    t = t ? { ...t } : { titel: '', datum: st.datum, start: '', ende: '', kat: S.d.kategorien[0].id, icon: null };
    const katHtml = () => S.d.kategorien.map(k => `<button class="chip ${k.id === t.kat ? 'an' : ''}" data-kat="${k.id}" style="--k:${k.farbe}"><i></i>${AS.esc(k.name)}</button>`).join('') + `<button class="chip" data-k="neue-kat">${AS.i('plus')}Neue Kategorie</button>`;
    AS.fenster(`<h2 class="disp">${neu ? 'Neuer Termin' : 'Termin'}</h2>
      <div class="feld"><label>Was?</label><input id="t-titel" value="${AS.esc(t.titel)}" maxlength="80" placeholder="z. B. Zahnarzt"></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="t-datum" type="date" value="${t.datum}"></div><div class="feld"><label>Von</label><input id="t-start" type="time" value="${t.start || ''}"></div><div class="feld"><label>Bis</label><input id="t-ende" type="time" value="${t.ende || ''}"></div></div>
      <div class="feld"><label>Kategorie</label><div class="chips" id="t-kats">${katHtml()}</div><div id="t-neukat"></div></div>
      <div class="feld"><label>Symbol <span class="mini">· sonst das der Kategorie</span></label><div class="symbole" id="t-sym">${SYMBOLE.map(s => `<button class="${t.icon === s ? 'an' : ''}" data-sym="${s}" title="${s}">${AS.i(s)}</button>`).join('')}</div></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="t-weg">${AS.i('trash')}Löschen</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="t-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(600px,100%)';
        el.onclick = e => {
          const k = e.target.closest('[data-kat]'); if (k) { t.kat = k.dataset.kat; AS.$$('[data-kat]', el).forEach(x => x.classList.toggle('an', x === k)); AS.ton('klick'); }
          const s = e.target.closest('[data-sym]'); if (s) { t.icon = t.icon === s.dataset.sym ? null : s.dataset.sym; AS.$$('[data-sym]', el).forEach(x => x.classList.toggle('an', x.dataset.sym === t.icon)); AS.ton('klick'); }
          if (e.target.closest('[data-k="neue-kat"]')) neueKategorie(el, t, katHtml);
        };
        const ok = () => {
          t.titel = AS.$('#t-titel', el).value.trim(); if (!t.titel) { AS.ton('fehler'); AS.$('#t-titel', el).focus(); return; }
          t.datum = AS.$('#t-datum', el).value || st.datum; t.start = AS.$('#t-start', el).value; t.ende = AS.$('#t-ende', el).value;
          if (t.start && t.ende && t.ende < t.start) t.ende = '';
          S.aendern(d => { if (neu) d.termine.push({ id: S.id(), ...t }); else Object.assign(d.termine.find(x => x.id === t.id), t); }, 'termine-still');
          st.datum = t.datum; AS.ton('erledigt'); zu(); nurInhalt('still');
        };
        AS.$('#t-ok', el).onclick = ok;
        AS.$('#t-titel', el).onkeydown = e => { if (e.key === 'Enter') ok(); };
        const weg = AS.$('#t-weg', el);
        if (weg) weg.onclick = () => {
          const alt = S.d.termine.find(x => x.id === t.id); zu();
          const bar = AS.$(`[data-tid="${t.id}"]`, st.main);
          const loeschen = () => { S.aendern(d => { d.termine = d.termine.filter(x => x.id !== t.id); S.ins_archiv('Termine', alt.titel, Z.kurz(alt.datum), alt); }, 'termine-still'); nurInhalt('still'); AS.hinweis('Termin gelöscht', 'Rückgängig', () => { S.aendern(d => { d.termine.push(alt); d.archiv = d.archiv.filter(x => x.daten !== alt); }, 'termine-still'); nurInhalt('still'); }); };
          if (bar && tempo() === 1) bar.animate([{ transform: 'none', opacity: 1 }, { transform: 'scaleX(.2)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = loeschen; else loeschen();
          AS.ton('zu');
        };
      });
  }
  function neueKategorie(el, t, katHtml) {
    const box = AS.$('#t-neukat', el);
    let farbe = FARBEN[2], sym = 'star';
    box.innerHTML = `<div class="neukat"><div class="zeile"><input id="nk-name" placeholder="Name, z. B. Kino" maxlength="24"><button class="btn klein voll" id="nk-ok">Anlegen</button></div>
      <div class="farben">${FARBEN.map(f => `<button data-f="${f}" class="${f === farbe ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div>
      <div class="symbole klein">${SYMBOLE.slice(0, 16).map(s => `<button data-nks="${s}" class="${s === sym ? 'an' : ''}">${AS.i(s)}</button>`).join('')}</div></div>`;
    box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: WEICH });
    AS.$('#nk-name', box).focus();
    box.onclick = e => {
      e.stopPropagation();
      const f = e.target.closest('[data-f]'); if (f) { farbe = f.dataset.f; AS.$$('[data-f]', box).forEach(x => x.classList.toggle('an', x === f)); }
      const s = e.target.closest('[data-nks]'); if (s) { sym = s.dataset.nks; AS.$$('[data-nks]', box).forEach(x => x.classList.toggle('an', x === s)); }
      if (e.target.closest('#nk-ok')) {
        const name = AS.$('#nk-name', box).value.trim(); if (!name) { AS.ton('fehler'); return; }
        const id = 'k' + S.id();
        S.aendern(d => d.kategorien.push({ id, name, farbe, icon: sym }), 'termine-still');
        t.kat = id; AS.$('#t-kats', el).innerHTML = katHtml(); box.innerHTML = ''; AS.ton('erledigt');
        const lst = AS.$('.k-leiste', st.main); if (lst) { const v = AS.$('#schnell', lst).value; lst.outerHTML = leiste(); AS.$('#schnell', st.main).value = v; }
      }
    };
  }

  /* ---------- Klicks ---------- */
  let letzterTipp = { iso: null, zeit: 0 };
  function klick(e) {
    if (klickSperre) return;
    const b = e.target;
    const an = b.closest('[data-ansicht]'); if (an) { ansichtWechseln(an.dataset.ansicht); return; }
    const k = b.closest('[data-k]')?.dataset.k;
    if (k === 'zurueck') { AS.ton('klick'); blaettern(-1); return; }
    if (k === 'vor') { AS.ton('klick'); blaettern(1); return; }
    if (k === 'heute') { AS.ton('klick'); st.datum = Z.heute(); nurInhalt('auf'); return; }
    if (k === 'neu') { terminFenster(); return; }
    const f = b.closest('[data-filter]');
    if (f) {
      const id = f.dataset.filter; AS.ton('klick');
      const weg = !st.aus.has(id);
      f.classList.toggle('aus', weg);
      if (weg) {
        const bars = AS.$$('.eb, .zb, .pe[data-tid]', st.main).filter(x => { const t = S.d.termine.find(y => y.id === x.dataset.tid); return t && t.kat === id; });
        st.aus.add(id);
        if (bars.length && tempo() === 1) { bars.forEach(x => x.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 200, fill: 'forwards' })); setTimeout(() => { nurInhalt('still'); }, 210); }
        else nurInhalt('still');
      } else { st.aus.delete(id); nurInhalt('still'); AS.$$('.eb, .zb', st.main).forEach(x => { const t = S.d.termine.find(y => y.id === x.dataset.tid); if (t && t.kat === id) x.classList.add('neu'); }); }
      return;
    }
    const tid = b.closest('[data-tid]');
    if (tid && tid.dataset.tid.startsWith('v-')) { location.hash = AS.virtuellZiel(tid.dataset.tid); return; }
    if (tid && !b.closest('.zb')) { terminFenster(S.d.termine.find(x => x.id === tid.dataset.tid)); return; }
    const jm = b.closest('[data-monat]');
    if (jm) { const j = +st.datum.slice(0, 4), m = +jm.dataset.monat; st.datum = (j === +Z.heute().slice(0, 4) && m === new Date().getMonth()) ? Z.heute() : Z.iso(new Date(j, m, 1)); zoom(jm, 'monat'); return; }
    const wt = b.closest('.wo-t'); if (wt) { zuTag(wt.dataset.tag); return; }
    const z = b.closest('.mz');
    if (z) {
      const iso = z.dataset.tag, jetzt = Date.now();
      if (AS.geraet() === 'handy' && letzterTipp.iso === iso && jetzt - letzterTipp.zeit < 1500 && iso === st.datum) { zuTag(iso); return; }
      letzterTipp = { iso, zeit: jetzt };
      if (iso === st.datum) return;
      AS.ton('klick');
      if (iso.slice(0, 7) !== st.datum.slice(0, 7)) { const r = iso > st.datum ? 1 : -1; st.datum = iso; nurInhalt('still'); AS.$('#mw', st.main).animate([{ transform: `translateX(${r * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400 * tempo(), easing: FEDER }); return; }
      AS.$$('.mz.sel', st.main).forEach(x => x.classList.remove('sel')); z.classList.add('sel');
      st.datum = iso; fensterNeu();
    }
  }
  function doppel(e) {
    const z = e.target.closest('.mz'); if (z && !e.target.closest('.eb')) zuTag(z.dataset.tag);
  }

  /* Wischen auf dem Handy */
  function wischen(main) {
    let x0 = null, y0 = 0;
    main.ontouchstart = e => { if (e.target.closest('.mw, .jr')) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } };
    main.ontouchend = e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { AS.ton('klick'); blaettern(dx < 0 ? 1 : -1); }
    };
  }

  /* Für Nox: Text lesen, Ansicht und Datum von außen setzen */
  AS.terminLesen = lesen;
  AS.kalenderZeigen = function (o) {
    if (o.ansicht) st.ansicht = o.ansicht; if (o.datum) st.datum = o.datum;
    if (location.hash !== '#/kalender') { location.hash = '#/kalender'; return; }
    if (st.main) render(st.main, 'auf');
  };
  AS.seiten.kalender = {
    render(main) {
      render(main, 'auf');
      main.onclick = klick; main.ondblclick = doppel; main.onchange = null;
      main.oninput = e => { if (e.target.id === 'schnell') vorschau(e.target.value); };
      main.onkeydown = e => { if (e.target.id === 'schnell' && e.key === 'Enter') schnellSpeichern(e.target); if (e.target.id === 'schnell' && e.key === 'Escape') { e.target.value = ''; vorschau(''); } };
      wischen(main);
    },
    neu: ['termine', 'aufgaben', 'alles'],
    status: st
  };
})();
