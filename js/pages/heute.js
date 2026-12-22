/* Seite: Heute (Widgets, Bearbeiten-Modus, Begrüßung) */
(function () {
  const S = AS.store;
  let bearbeiten = false;

  /* ---------- Widget-Verzeichnis ---------- */
  const W = {
    termine: { name: 'Termine heute', icon: 'calendar-blank', w: 2, h: 2, render: wTermine },
    aufgaben: { name: 'Aufgaben', icon: 'check-square', w: 2, h: 2, render: wAufgaben },
    wetter: { name: 'Wetter', icon: 'cloud-sun', w: 1, h: 1, m: 1, render: wWetter },
    getraenke: { name: 'Getränke', icon: 'drop', w: 1, h: 1, render: wGetraenke },
    geburtstag: { name: 'Nächster Geburtstag', icon: 'cake', w: 1, h: 1, m: 1, render: wGeburtstag },
    notiz: { name: 'Notiz', icon: 'note', w: 2, h: 1, render: wNotiz }
  };

  AS.WIDGETS = W;

  /* ---------- Termine ---------- */
  function plusMin(hm, n) { const [h, m] = hm.split(':').map(Number), t = Math.min(23 * 60 + 59, h * 60 + m + n); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }
  function wTermine() {
    const heute = AS.zeit.heute(), jetzt = AS.zeit.jetztHM();
    const liste = S.d.termine.filter(t => t.datum === heute).concat(AS.ausbildungTermine ? AS.ausbildungTermine(heute) : []).concat(AS.weitereTermine ? AS.weitereTermine(heute) : []).concat(AS.projektTermine ? AS.projektTermine(heute) : []).concat(AS.wiederholTermine ? AS.wiederholTermine(heute) : []).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
    const ls = S.d.einstellungen.kalenderSticker !== false && AS.listenSticker ? AS.listenSticker(liste) : null;
    const zeilen = liste.map(t => {
      const k = S.kat(t.kat);
      const ende = t.ende || (t.start ? plusMin(t.start, 60) : '');
      const lauft = t.start && t.start <= jetzt && ende > jetzt;
      const vorbei = ende && ende <= jetzt;
      return `<div class="tm ${vorbei ? 'vorbei' : ''} ${lauft ? 'laeuft' : ''} ${t.wichtig ? 'wichtig leuchtrand' : ''}" style="--k:${k.farbe}" ${t.virtuell ? '' : `data-tid="${t.id}"`}>
        <div class="zeit">${t.start || 'ganzt.'}${t.ende ? `<small>bis ${t.ende}</small>` : ''}</div>
        <div class="ti">${AS.esc(t.titel)}${ls && ls.id === t.id ? AS.sticker(ls.n, 'pe-stk') : ''}</div><span class="kat-chip">${AS.esc(k.name)}</span>
        ${t.virtuell ? '<span style="width:34px"></span>' : `<button class="rund" data-aktion="termin-weg" data-id="${t.id}" title="Löschen">${AS.i('x')}</button>`}</div>`;
    }).join('');
    return `<h3>${AS.i('calendar-blank')}Termine heute<span class="mini">${liste.length ? liste.length + ' Termin' + (liste.length > 1 ? 'e' : '') : ''}</span><button class="rund" data-aktion="termin-neu" title="Termin hinzufügen">${AS.i('plus')}</button></h3>
      ${zeilen || `<div class="leer">${AS.i('calendar-plus')}Heute ist noch nichts eingetragen.<button class="btn klein" data-aktion="termin-neu">${AS.i('plus')}Termin</button></div>`}`;
  }

  function terminFenster() {
    const kats = S.d.kategorien;
    AS.fenster(`<h2 class="disp">Neuer Termin</h2>
      <div class="feld"><label>Was?</label><input id="f-titel" placeholder="z. B. Training" maxlength="80"></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="f-datum" type="date" value="${AS.zeit.heute()}"></div>
      <div class="feld"><label>Von</label><input id="f-start" type="time"></div><div class="feld"><label>Bis</label><input id="f-ende" type="time"></div></div>
      <div class="feld"><label>Kategorie</label><div class="chips" id="f-kat">${kats.map((k, i) => `<button class="chip ${i === 0 ? 'an' : ''}" data-k="${k.id}" style="--k:${k.farbe}"><i></i>${AS.esc(k.name)}</button>`).join('')}</div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="f-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        let kat = kats[0].id;
        el.querySelector('#f-kat').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; AS.ton('klick'); kat = b.dataset.k; el.querySelectorAll('.chip').forEach(c => c.classList.toggle('an', c === b)); };
        const ok = () => {
          const titel = el.querySelector('#f-titel').value.trim();
          if (!titel) { AS.ton('fehler'); el.querySelector('#f-titel').focus(); return; }
          S.aendern(d => d.termine.push({ id: S.id(), titel, datum: el.querySelector('#f-datum').value || AS.zeit.heute(), start: el.querySelector('#f-start').value, ende: el.querySelector('#f-ende').value, kat }), 'termine');
          AS.ton('erledigt'); zu();
        };
        el.querySelector('#f-ok').onclick = ok;
        el.querySelector('#f-titel').onkeydown = e => { if (e.key === 'Enter') ok(); };
      });
  }

  /* ---------- Aufgaben ---------- */
  function aufgabenHeute() {
    const heute = AS.zeit.heute();
    return S.d.aufgaben.filter(a => !a.erledigt && (a.spalte === 'heute' || (a.faellig && a.faellig <= heute)));
  }
  function wAufgaben() {
    const heute = AS.zeit.heute(), liste = aufgabenHeute();
    const zeilen = liste.map(a => {
      const ueber = a.faellig && a.faellig < heute ? -AS.zeit.tageBis(a.faellig) : 0;
      return `<div class="af ${a.wichtig ? 'wichtig' : ''}" data-id="${a.id}"><button class="cb" data-aktion="abhaken" data-id="${a.id}" aria-label="Erledigt">${AS.i('check')}</button>
        <div class="t">${AS.esc(a.titel)}${ueber ? `<span class="ueber">seit ${ueber} Tag${ueber > 1 ? 'en' : ''} überfällig</span>` : ''}</div></div>`;
    }).join('');
    // v0.38: Erinnerungen ohne Uhrzeit, die heute fällig sind, mit kleiner Glocke (die mit Uhrzeit stehen im Tagesablauf)
    const er = (S.d.erinnerungen || []).filter(e => !e.erledigt && e.faellig && e.faellig <= heute && !e.zeit);
    const erZeilen = er.slice(0, 4).map(e => `<div class="af af-er" data-id="${e.id}"><button class="cb" data-aktion="er-haken" data-id="${e.id}" aria-label="Erledigt">${AS.i('check')}</button><div class="t">${AS.esc(e.titel)}<span class="af-glocke" title="Erinnerung">${AS.i('bell')}</span></div></div>`).join('');
    return `<h3>${AS.i('check-square')}Aufgaben<span class="mini">${liste.length} offen${er.length ? ' · ' + er.length + ' Erinnerung' + (er.length > 1 ? 'en' : '') : ''}</span></h3>
      <div style="flex:1">${zeilen + erZeilen || `<div class="leer" style="min-height:120px">${AS.i('sparkle')}Alles erledigt für heute.</div>`}</div>
      <label class="eingabe">${AS.i('plus')}<input data-eingabe="aufgabe" placeholder="Neue Aufgabe für heute" maxlength="120"></label>`;
  }
  function abhaken(id, el) {
    AS.ton('erledigt');
    const zeile = el.closest('.af'); zeile.classList.add('fertig');
    setTimeout(() => zeile.classList.add('weg'), 450);
    setTimeout(() => {
      let titel = '';
      S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); if (a) { a.erledigt = true; a.erledigtAm = AS.zeit.heute(); titel = a.titel; } }, 'aufgaben');
      if (AS.figurZeigen) AS.figurZeigen('erledigt');
      AS.hinweis('Erledigt: ' + AS.esc(titel), 'Rückgängig', () => S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); if (a) { a.erledigt = false; a.erledigtAm = null; } }, 'aufgaben'));
    }, 800);
  }

  /* ---------- Wetter (Open-Meteo, ohne Schlüssel) ---------- */
  const WETTER = { 0: ['Klar', 'sun'], 1: ['Überwiegend klar', 'sun'], 2: ['Teils bewölkt', 'cloud-sun'], 3: ['Bewölkt', 'cloud'], 45: ['Nebel', 'cloud-fog'], 48: ['Nebel', 'cloud-fog'], 51: ['Niesel', 'cloud-rain'], 53: ['Niesel', 'cloud-rain'], 55: ['Niesel', 'cloud-rain'], 61: ['Regen', 'cloud-rain'], 63: ['Regen', 'cloud-rain'], 65: ['Starker Regen', 'cloud-rain'], 71: ['Schnee', 'cloud-snow'], 73: ['Schnee', 'cloud-snow'], 75: ['Starker Schnee', 'cloud-snow'], 80: ['Schauer', 'cloud-rain'], 81: ['Schauer', 'cloud-rain'], 82: ['Starke Schauer', 'cloud-rain'], 95: ['Gewitter', 'cloud-lightning'], 96: ['Gewitter', 'cloud-lightning'], 99: ['Gewitter', 'cloud-lightning'] };
  let wetterCache = null, wetterLaedt = false;
  function wWetter() {
    const ort = S.d.einstellungen.wetter;
    if (!ort) return `<h3>${AS.i('cloud-sun')}Wetter</h3><div class="leer">${AS.i('map-pin')}Für das Wetter brauche ich deinen Standort.<button class="btn klein" data-aktion="standort">${AS.i('map-pin')}Standort verwenden</button></div>`;
    if (!wetterCache && !wetterLaedt) ladeWetter(ort);
    if (!wetterCache) return `<h3>${AS.i('cloud-sun')}Wetter</h3><div class="leer">${wetterLaedt ? 'Lädt …' : 'Wetter gerade nicht erreichbar.'}</div>`;
    const c = wetterCache, [txt, ic] = WETTER[c.code] || ['', 'cloud'];
    return `${AS.wetterSzene ? AS.wetterSzene(c.code) : ''}<h3>${AS.i('cloud-sun')}Wetter<span class="mini">${AS.esc(ort.ort || 'Dein Standort')}</span></h3>
      <div class="wt">${AS.i(ic)}<div><div class="disp gross">${Math.round(c.temp)}°</div><div class="wt-info">${txt}<br>${Math.round(c.min)}° bis ${Math.round(c.max)}°</div></div></div>`;
  }
  function ladeWetter(ort) {
    wetterLaedt = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ort.lat}&longitude=${ort.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`)
      .then(r => r.json()).then(j => {
        wetterCache = { temp: j.current.temperature_2m, code: j.current.weather_code, max: j.daily.temperature_2m_max[0], min: j.daily.temperature_2m_min[0] };
      }).catch(() => { wetterCache = null; }).finally(() => { wetterLaedt = false; neuZeichnen('wetter'); });
  }
  function standort() {
    if (!navigator.geolocation) { AS.hinweis('Dein Gerät gibt keinen Standort frei.'); return; }
    navigator.geolocation.getCurrentPosition(p => {
      const lat = +p.coords.latitude.toFixed(3), lon = +p.coords.longitude.toFixed(3);
      wetterCache = null;
      S.aendern(d => d.einstellungen.wetter = { lat, lon, ort: '' }, 'wetter');
    }, () => { AS.ton('fehler'); AS.hinweis('Standort nicht erlaubt. Du kannst ihn später im Studio freigeben.'); }, { timeout: 10000 });
  }

  /* ---------- Nächstes Spiel ---------- */
  function wSpiel() {
    const jetzt = new Date(), sp = S.d.sport || {};
    const kand = S.d.termine.filter(t => t.typ === 'spiel' || ((t.kat === 'sport' || t.kat === 'fcm') && /spiel|\bvs\b|gegen/i.test(t.titel))).map(t => ({ titel: t.titel, datum: t.datum, start: t.start, kat: t.kat }))
      .concat((sp.spiele || []).filter(s => s.tore == null).map(s => ({ titel: (s.heim ? sp.verein.kurz + ' gegen ' : 'Auswärts bei ') + s.gegner, datum: s.datum, start: s.zeit, kat: 'sport' })))
      .concat(((sp.fanCache || {}).spiele || []).filter(s => !s.fertig).map(s => { const d = new Date(s.zeit); return { titel: sp.fan.kurz + (s.heim ? ' gegen ' : ' bei ') + s.gegner, datum: AS.zeit.iso(d), start: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), kat: 'fcm' }; }));
    const spiele = kand.map(t => ({ t, d: new Date(t.datum + 'T' + (t.start || '12:00')) })).filter(x => x.d > jetzt).sort((a, b) => a.d - b.d);
    if (!spiele.length) return `<h3>${AS.i('soccer-ball')}Nächstes Spiel</h3><div class="leer">${AS.i('timer')}Kein Spiel eingetragen.<span class="mini">Spiele planst du auf der Seite Sport.</span></div>`;
    const { t, d } = spiele[0], ms = d - jetzt, tage = Math.floor(ms / 864e5), std = Math.floor(ms / 36e5) % 24;
    const k = S.kat(t.kat);
    return `<h3>${AS.i('soccer-ball')}Nächstes Spiel</h3>
      <div class="cd" style="--k:${k.farbe}"><div class="cd-z"><span class="disp">${tage}</span><span>Tag${tage === 1 ? '' : 'e'}</span><span class="disp">${String(std).padStart(2, '0')}</span><span>Std</span></div><div class="ti">${AS.esc(t.titel)}</div><span class="mini">${AS.zeit.kurz(t.datum)}${t.start ? ' · ' + t.start + ' Uhr' : ''}</span></div>`;
  }

  /* ---------- Getränke ---------- */
  function wGetraenke() {
    const tag = AS.zeit.heute(), summe = S.d.getraenke.filter(x => !x.aus).reduce((s, g) => s + AS.literWert(tag, g.id), 0);
    return `<h3>${AS.i('drop')}Getränke<span class="mini" data-trsumme="${tag}">heute ${AS.literText(summe)}</span></h3>${AS.getraenkeHtml(tag)}`;
  }

  /* ---------- Geburtstag ---------- */
  function wGeburtstag() {
    const liste = S.d.geburtstage.map(g => ({ g, n: AS.naechsterGeburtstag(g) })).sort((a, b) => a.n.tage - b.n.tage);
    if (!liste.length) return `<h3>${AS.i('cake')}Nächster Geburtstag</h3><div class="leer">${AS.i('gift')}Noch keine Geburtstage.<button class="btn klein" data-aktion="geburtstag-neu">${AS.i('plus')}Geburtstag</button></div>`;
    const { g, n } = liste[0];
    return `<i class="holo-schein" aria-hidden="true"></i><h3>${AS.i('cake')}Geburtstag<button class="rund" data-aktion="geburtstag-neu" title="Geburtstag hinzufügen">${AS.i('plus')}</button></h3>
      <div class="gbk"><span class="gbk-z disp">${n.tage === 0 ? 'Heute' : n.tage}</span><span class="gbk-t"><b>${AS.esc(g.name)}</b><span class="mini">${n.tage === 0 ? 'hat heute Geburtstag' : n.tage === 1 ? 'morgen' : `in ${n.tage} Tagen`}${n.alter ? ` · wird ${n.alter}` : ''}</span></span></div>
      ${(() => { const gs = AS.geschenkStand && n.tage <= 30 ? AS.geschenkStand(g) : null; return gs ? `<div class="gs-stand ${gs.besorgt ? 'ok' : ''}">${AS.bezugChip({ typ: 'gperson', id: g.id }, gs.text)}</div>` : ''; })()}`;
  }
  function geburtstagFenster() {
    AS.fenster(`<h2 class="disp">Geburtstag</h2>
      <div class="feld"><label>Name</label><input id="g-name" maxlength="60"></div>
      <div class="zeile"><div class="feld"><label>Tag</label><input id="g-datum" type="date"></div><div class="feld"><label>Gruppe</label><select id="g-gruppe"><option>Familie</option><option>Freunde</option><option>Team</option><option>Arbeit</option></select></div></div>
      <p class="mini" style="margin:0">Das Jahr nutze ich nur, um das Alter auszurechnen. Weißt du es nicht, nimm einfach irgendein Jahr und lass „Alter zeigen“ aus.</p>
      <label class="st-zeile" style="border:0"><span class="l">Alter zeigen</span><input type="checkbox" id="g-alter"></label>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="g-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => el.querySelector('#g-ok').onclick = () => {
        const name = el.querySelector('#g-name').value.trim(), dat = el.querySelector('#g-datum').value;
        if (!name || !dat) { AS.ton('fehler'); return; }
        S.aendern(d => d.geburtstage.push({ id: S.id(), name, tag: dat.slice(5), jahr: el.querySelector('#g-alter').checked ? +dat.slice(0, 4) : null, gruppe: el.querySelector('#g-gruppe').value }), 'geburtstage');
        AS.ton('erledigt'); zu();
      });
  }

  /* ---------- Notiz ---------- */
  function wNotiz() {
    return `<h3>${AS.i('note')}Notiz<span class="mini" data-gespeichert></span></h3><textarea class="notiz" data-eingabe="notiz" placeholder="Schnell was festhalten …">${AS.esc(S.d.notiz)}</textarea>`;
  }

  /* ---------- Raster ---------- */
  function liste() { return S.d.widgets[AS.geraet()] || S.d.widgets.pc; }
  const SPALTEN = () => ({ pc: 4, tablet: 2, handy: 2 })[AS.geraet()];
  function groesse(id) { const g = ((S.d.widgetGroesse || {})[AS.geraet()] || {})[id]; return g || null; }
  function groesseStil(id) { const g = groesse(id); if (!g) return ''; return `grid-column:span ${Math.min(g.w, SPALTEN())};grid-row:span ${g.h};`; }
  /* Aufgeräumtes Heute: oben eine Zeile mit dem Wichtigsten, Widgets lassen sich auf dem Handy einklappen */
  const ZU = 'alltags-studio-heute-zu';
  function zuStand() { try { return JSON.parse(localStorage.getItem(ZU)) || {}; } catch (e) { return {}; } }
  function istZu(id, i) { if (AS.geraet() !== 'handy') return false; const z = zuStand(); return !!z[id]; }
  function zuSetzen(id, zu) { const z = zuStand(); z[id] = zu; try { localStorage.setItem(ZU, JSON.stringify(z)); } catch (e) { } }
  function fokusZeile() {
    const heute = AS.zeit.heute(), jetzt = new Date().toTimeString().slice(0, 5);
    const naechster = (AS.termineAm ? AS.termineAm(heute) : []).find(t => t.start && (t.ende || t.start) >= jetzt);
    const offen = S.d.aufgaben.filter(a => !a.erledigt && (a.spalte === 'heute' || (a.faellig && a.faellig <= heute))).length;
    const G = AS.gewohnheiten, gl = G ? G.liste().filter(g => G.faellig(g, heute)) : [], gd = G ? gl.filter(g => G.erledigt(g, heute)).length : 0;
    const chip = (ziel, icon, haupt, neben, an) => `<button class="fk-chip ${an ? 'an' : ''}" data-fk="${ziel}">${AS.i(icon)}<span><b>${haupt}</b>${neben ? `<small>${neben}</small>` : ''}</span></button>`;
    return `<nav class="hfokus" aria-label="Das Wichtigste heute">
      ${naechster ? chip('kalender', 'clock', `${naechster.start} ${AS.esc(naechster.titel)}`, naechster.start <= jetzt ? 'läuft gerade' : 'als Nächstes', true) : chip('kalender', 'calendar-blank', 'Keine Termine mehr', 'für heute')}
      ${chip('aufgaben', 'check-square', offen ? `${offen} offen` : 'Alles erledigt', 'Aufgaben', offen > 0)}
      ${gl.length ? chip('gewohnheiten', 'target', `${gd} von ${gl.length}`, 'Gewohnheiten', gd < gl.length) : ''}
    </nav>`;
  }
  function widgetHtml(id, i) {
    const w = W[id]; if (!w) return '';
    return `<section class="wg glas ${istZu(id, i) ? 'zu' : ''}" data-wid="${id}" data-w="${w.w}" data-h="${w.h}" ${w.m ? 'data-m="1"' : ''} style="${groesseStil(id)}animation-delay:${i * 60}ms">
      <button class="weg" data-aktion="widget-weg" data-id="${id}" aria-label="Widget entfernen">−</button><span class="wg-gr" aria-label="Größe ändern"></span>${w.render()}</section>`;
  }
  function neuZeichnen(id) {
    const el = document.querySelector(`[data-wid="${id}"]`);
    if (el) { el.innerHTML = `<button class="weg" data-aktion="widget-weg" data-id="${id}" aria-label="Widget entfernen">−</button><span class="wg-gr" aria-label="Größe ändern"></span>` + W[id].render(); el.style.animation = 'none'; }
  }

  function render(main) {
    const ids = liste();
    main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Heute</h1><div class="datum">${AS.zeit.lang()}</div>
        <div class="rechts"><button class="btn" data-aktion="bearbeiten">${bearbeiten ? AS.i('check') + 'Fertig' : AS.i('pencil-simple') + 'Bearbeiten'}</button></div></header>
      ${bearbeiten ? '' : fokusZeile()}
      <div class="raster ${bearbeiten ? 'bearbeiten' : ''}" id="raster">${ids.map(widgetHtml).join('')}
        <button class="wg-neu" data-aktion="widget-neu">${AS.i('plus')}Widget</button></div>`;
    if (bearbeiten) ziehenAktivieren(main.querySelector('#raster')); else { langDruecken(main); autoHoehe(main.querySelector('#raster')); }
  }

  let auftrittLaeuft = false;
  /* Erster Besuch am Tag: Widgets bauen sich gestaffelt aus der Tiefe auf */
  function auftritt(main) {
    const heute = AS.zeit.heute(); let am = ''; try { am = localStorage.getItem('alltags-studio-auftritt'); } catch (e) { }
    if (am === heute || S.d.einstellungen.wenigBewegung) return;
    if (!main.querySelector('#raster')) return;
    main.querySelector('#raster').classList.add('vor-auftritt');
    if (auftrittLaeuft) return; auftrittLaeuft = true;
    const los = () => {
      if (document.querySelector('.gruss, .nox-buehne')) { setTimeout(los, 300); return; }
      auftrittLaeuft = false; const raster = main.querySelector('#raster'); if (!raster) return;
      try { localStorage.setItem('alltags-studio-auftritt', heute); } catch (e) { }
      const ws = [...raster.querySelectorAll('.wg, .wg-neu')];
      raster.classList.remove('vor-auftritt'); raster.style.perspective = '1400px';
      ws.forEach((w, i) => {
        const r = w.getBoundingClientRect(), mitte = innerWidth / 2, seite = (r.left + r.width / 2 - mitte) / mitte;
        w.animate([
          { opacity: 0, transform: `translate3d(${seite * -40}px,60px,-420px) rotateX(28deg) rotateY(${seite * -18}deg)` },
          { opacity: 1, transform: 'translate3d(0,-6px,20px) rotateX(-3deg)', offset: .72 },
          { opacity: 1, transform: 'none' }
        ], { duration: 900, delay: 120 + i * 85, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      });
      setTimeout(() => raster.style.perspective = '', 1200 + ws.length * 85);
    };
    setTimeout(los, 60);
  }
  /* Lange drücken öffnet den Bearbeiten-Modus wie am iPhone */
  let uebernahme = null;
  function langDruecken(main) {
    const raster = main.querySelector('#raster'); let t = null, start = null;
    raster.onpointerdown = e => {
      if (bearbeiten || e.button > 0) return;
      const w = e.target.closest('.wg'); if (!w || e.target.closest('button,input,textarea,select,a,label,[contenteditable],.tm[data-tid],.af,[data-kein-lang]')) return;
      start = { x: e.clientX, y: e.clientY, id: w.dataset.wid, p: e.pointerId };
      w.classList.add('drueckt');
      t = setTimeout(() => {
        w.classList.remove('drueckt'); if (navigator.vibrate && S.d.einstellungen.bedienung.haptik) navigator.vibrate(12);
        bearbeiten = true; uebernahme = start; AS.ton('auf'); render(main); start = null;
      }, 480);
    };
    const abbrechen = e => { if (!start) return; if (e.type === 'pointermove' && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return; clearTimeout(t); main.querySelectorAll('.wg.drueckt').forEach(x => x.classList.remove('drueckt')); start = null; };
    raster.onpointermove = abbrechen; raster.onpointerup = abbrechen; raster.onpointercancel = abbrechen;
  }

  /* Ziehen zum Sortieren und an der Ecke Größe ändern (Maus und Finger) */
  /* v0.47: Widgets ohne selbst gewählte Größe sind so hoch wie ihr Inhalt (1 bis 3 Reihen), statt leer gestreckt zu werden.
     Selbst gesetzte Größen aus dem Bearbeiten-Modus bleiben unangetastet. Läuft am PC und Tablet; am Handy stehen Widgets ohnehin untereinander. */
  let hoeheBeob = null;
  function autoHoehe(raster) {
    if (!raster) return;
    if (AS.geraet() === 'handy' || raster.classList.contains('bearbeiten')) { raster.classList.remove('fein'); return; }
    const REIHE = 8, ABSTAND = 16, GROSS = 150; // feine Reihe, Abstand unter jeder Karte, Höhe einer groben Reihe
    const messen = el => {
      const g = groesse(el.dataset.wid), min = g ? g.h * GROSS + (g.h - 1) * ABSTAND : 0;
      el.style.alignSelf = 'start'; el.style.minHeight = min ? min + 'px' : '';
      const hoehe = Math.max(min, el.getBoundingClientRect().height);
      el.style.setProperty('--reihen', Math.ceil((hoehe + ABSTAND) / REIHE));
    };
    raster.classList.add('fein');
    AS.$$('.wg', raster).forEach(messen);
    if (hoeheBeob) hoeheBeob.disconnect();
    if ('ResizeObserver' in window) { let plan = 0; hoeheBeob = new ResizeObserver(() => { cancelAnimationFrame(plan); plan = requestAnimationFrame(() => { if (raster.isConnected && raster.classList.contains('fein')) AS.$$('.wg', raster).forEach(messen); }); }); AS.$$('.wg', raster).forEach(k => hoeheBeob.observe(k)); }
  }
  function ziehenAktivieren(raster) {
    const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
    let z = null;
    const flip = fn => { const v = {}; AS.$$('.wg', raster).forEach(x => v[x.dataset.wid] = x.getBoundingClientRect()); fn(); if (tempo() < 1) return; AS.$$('.wg', raster).forEach(x => { if (z && x === z.el) return; const a = v[x.dataset.wid], n = x.getBoundingClientRect(); if (a && (Math.abs(a.left - n.left) + Math.abs(a.top - n.top) > 2 || Math.abs(a.width - n.width) > 2)) x.animate([{ transform: `translate(${a.left - n.left}px,${a.top - n.top}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)', composite: 'add' }); }); };
    const starten = (el, x, y, p, art) => {
      const r = el.getBoundingClientRect();
      z = { el, art, x, y, gx: x - r.left, gy: y - r.top, w0: r.width, h0: r.height };
      el.classList.add(art === 'gr' ? 'groesse' : 'zieht'); document.body.classList.add('zieht-gerade');
      try { el.setPointerCapture(p); } catch (e) { }
      if (art === 'gr') { const cs = getComputedStyle(raster), gap = parseFloat(cs.columnGap) || 18; z.gap = gap; z.zelle = (raster.clientWidth - gap * (SPALTEN() - 1)) / SPALTEN(); z.reihe = (parseFloat(cs.gridAutoRows) || 150); }
      AS.ton('klick');
    };
    raster.onpointerdown = e => {
      if (e.target.closest('.weg')) return;
      const el = e.target.closest('.wg'); if (!el) { if (e.target === raster) { bearbeiten = false; AS.ton('zu'); render(raster.closest('#haupt') || document.getElementById('haupt')); } return; }
      starten(el, e.clientX, e.clientY, e.pointerId, e.target.closest('.wg-gr') ? 'gr' : 'zieh');
    };
    raster.onpointermove = e => {
      if (!z) return;
      if (z.art === 'gr') {
        const w = Math.max(1, Math.min(SPALTEN(), Math.round((z.w0 + e.clientX - z.x + z.gap) / (z.zelle + z.gap)))), h = Math.max(1, Math.min(3, Math.round((z.h0 + e.clientY - z.y + z.gap) / (z.reihe + z.gap))));
        if (z.w !== w || z.h !== h) { z.w = w; z.h = h; flip(() => { z.el.style.gridColumn = `span ${w}`; z.el.style.gridRow = `span ${h}`; }); z.el.dataset.groesse = `${w} × ${h}`; }
        return;
      }
      const basis = () => { const r = z.el.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(z.el).transform); return [r.left - m.m41, r.top - m.m42]; };
      const setzen = () => { const [bx, by] = basis(); z.el.style.transform = `translate(${e.clientX - z.gx - bx}px,${e.clientY - z.gy - by}px) scale(1.04) rotate(1.2deg)`; };
      setzen();
      const unter = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('wg') && x !== z.el);
      if (!unter) return;
      const kinder = AS.$$('.wg', raster), von = kinder.indexOf(z.el), nach = kinder.indexOf(unter);
      flip(() => { if (nach > von) unter.after(z.el); else unter.before(z.el); }); setzen();
    };
    raster.onpointerup = raster.onpointercancel = () => {
      if (!z) return; const zz = z; z = null; document.body.classList.remove('zieht-gerade');
      zz.el.classList.remove('zieht', 'groesse');
      if (zz.art === 'gr') { if (zz.w) { S.aendern(d => { d.widgetGroesse = d.widgetGroesse || { pc: {}, tablet: {}, handy: {} }; d.widgetGroesse[AS.geraet()] = d.widgetGroesse[AS.geraet()] || {}; d.widgetGroesse[AS.geraet()][zz.el.dataset.wid] = { w: zz.w, h: zz.h }; }, 'widgets-still'); AS.ton('erledigt'); } delete zz.el.dataset.groesse; return; }
      const t = zz.el.style.transform; zz.el.style.transform = '';
      if (tempo() === 1 && t) zz.el.animate([{ transform: t }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.3,.5,1)' });
      AS.ton('klick');
      S.aendern(d => d.widgets[AS.geraet()] = AS.$$('.wg', raster).map(x => x.dataset.wid), 'widgets-still');
    };
    if (uebernahme) { const u = uebernahme; uebernahme = null; const el = raster.querySelector(`[data-wid="${u.id}"]`); if (el) starten(el, u.x, u.y, u.p, 'zieh'); }
  }

  function widgetAuswahl() {
    const da = liste(), frei = Object.keys(W).filter(k => !da.includes(k));
    AS.fenster(`<h2 class="disp">Widget hinzufügen</h2>${frei.length ? `<div class="chips">${frei.map(k => `<button class="chip" data-neu="${k}">${AS.i(W[k].icon)}${W[k].name}</button>`).join('')}</div>` : '<p class="mini">Alle Widgets sind schon drauf. Bald gibt es hier auch Widgets aus anderen Seiten.</p>'}
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button></div>`,
      (el, zu) => el.onclick = e => { const b = e.target.closest('[data-neu]'); if (!b) return; S.aendern(d => d.widgets[AS.geraet()].push(b.dataset.neu), 'widgets'); AS.ton('erledigt'); zu(); });
  }

  /* ---------- Aktionen ---------- */
  function klick(e, main) {
    const fk = e.target.closest('[data-fk]');
    if (fk) { const z = fk.dataset.fk; if (z === 'gewohnheiten') { const el = main.querySelector('[data-wid="gewohnheiten"]'); if (el) { el.classList.remove('zu'); zuSetzen('gewohnheiten', false); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } else if (AS.gewohnheiten) AS.gewohnheiten.verwalten(); } else location.hash = '#/' + z; AS.ton('klick'); return; }
    // Handy: Tippen auf die Überschrift klappt ein Widget ein oder aus
    const kopf = e.target.closest('.wg > h3');
    if (kopf && AS.geraet() === 'handy' && !bearbeiten && !e.target.closest('button, a, input, select, label, [data-aktion]')) {
      const wg = kopf.parentNode, zu = !wg.classList.contains('zu'); wg.classList.toggle('zu', zu); zuSetzen(wg.dataset.wid, zu); AS.ton(zu ? 'zu' : 'auf'); return;
    }
    const b = e.target.closest('[data-aktion]'); if (!b) return;
    const a = b.dataset.aktion;
    if (a === 'bearbeiten') { bearbeiten = !bearbeiten; AS.ton(bearbeiten ? 'auf' : 'zu'); render(main); }
    else if (a === 'termin-neu') terminFenster();
    else if (a === 'termin-weg') { const id = b.dataset.id; const t = S.d.termine.find(x => x.id === id); AS.ton('zu'); S.aendern(d => { d.termine = d.termine.filter(x => x.id !== id); S.ins_archiv('Termine', t.titel, AS.zeit.kurz(t.datum), t); }, 'termine'); AS.hinweis('Termin gelöscht', 'Rückgängig', () => S.aendern(d => { d.termine.push(t); d.archiv = d.archiv.filter(x => x.daten !== t); }, 'termine')); }
    else if (a === 'abhaken') abhaken(b.dataset.id, b);
    else if (a === 'er-haken') { b.closest('.af').classList.add('weg'); AS.ton('erledigt'); setTimeout(() => AS.erinnerungAktion && AS.erinnerungAktion(b.dataset.id, 'erledigt'), 350); }
    else if (a === 'standort') standort();
    else if (a === 'geburtstag-neu') (AS.geburtstagNeu || geburtstagFenster)();
    else if (a === 'widget-weg') { const id = b.dataset.id; AS.ton('zu'); S.aendern(d => d.widgets[AS.geraet()] = d.widgets[AS.geraet()].filter(x => x !== id), 'widgets'); }
    else if (a === 'widget-neu') widgetAuswahl();
  }

  let notizTimer;
  function eingabe(e) {
    const t = e.target;
    if (t.dataset.eingabe === 'notiz') {
      clearTimeout(notizTimer);
      notizTimer = setTimeout(() => { S.aendern(d => d.notiz = t.value, 'notiz-still'); const m = document.querySelector('[data-gespeichert]'); if (m) m.textContent = 'gespeichert'; AS.glanz && AS.glanz(t.closest('.wg')); }, 500);
    }
  }
  function taste(e) {
    const t = e.target;
    if (t.dataset.eingabe === 'aufgabe' && e.key === 'Enter' && t.value.trim()) {
      S.aendern(d => d.aufgaben.push({ id: S.id(), titel: t.value.trim(), faellig: AS.zeit.heute(), spalte: 'heute', erledigt: false }), 'aufgaben');
      AS.ton('klick');
      setTimeout(() => { const n = document.querySelector('[data-eingabe="aufgabe"]'); if (n) n.focus(); }, 30);
    }
  }

  /* ---------- Begrüßung (einmal am Tag) ---------- */
  function begruessung() {
    const d = S.d, heute = AS.zeit.heute();
    if (d.einstellungen.begruessungAm === heute) return;
    const ter = d.termine.filter(t => t.datum === heute).length, auf = aufgabenHeute().length;
    const teile = [ter ? `${ter} Termin${ter > 1 ? 'e' : ''}` : 'keine Termine', auf ? `${auf} Aufgabe${auf > 1 ? 'n' : ''}` : 'keine offenen Aufgaben'];
    const g = document.createElement('div');
    g.className = 'gruss';
    g.innerHTML = `<h2 class="disp">${AS.zeit.gruss()},<span>${AS.esc(d.profil.name)}</span></h2><p>${AS.zeit.lang()} · heute ${teile.join(' und ')}</p><div class="tipp">Tippen oder scrollen</div>`;
    document.body.appendChild(g);
    let fertig = false;
    const weiter = () => {
      if (fertig) return; fertig = true;
      const h2 = g.querySelector('h2'), ziel = document.getElementById('kopf-titel');
      if (ziel) {
        const a = h2.getBoundingClientRect(), z = ziel.getBoundingClientRect();
        const s = z.height / a.height;
        h2.style.transform = `translate(${z.left + z.width / 2 - (a.left + a.width / 2)}px,${z.top + z.height / 2 - (a.top + a.height / 2)}px) scale(${Math.max(.2, s)})`;
        h2.style.opacity = '0';
      }
      g.classList.add('weg'); AS.ton('auf');
      setTimeout(() => g.remove(), 900);
      S.aendern(x => x.einstellungen.begruessungAm = heute, 'still');
      if (AS.nox && d.nox.briefing && d.nox.briefingAm !== heute) setTimeout(() => AS.nox.briefing(), 900);
    };
    g.addEventListener('click', weiter);
    g.addEventListener('wheel', weiter, { passive: true });
    g.addEventListener('touchmove', weiter, { passive: true });
    setTimeout(weiter, 3200);
  }

  AS.terminNeu = terminFenster;
  AS.seiten.heute = {
    render(main) {
      render(main);
      auftritt(main);
      main.onclick = e => klick(e, main);
      main.oninput = eingabe;
      main.onkeydown = taste;
      begruessung();
    },
    neu: ['termine', 'aufgaben', 'erinnerungen', 'widgets', 'geburtstage', 'wetter', 'geld', 'alles'],
    begruessungZeigen() { S.aendern(d => d.einstellungen.begruessungAm = '', 'still'); begruessung(); }
  };
})();
