/* Seite: Urlaub und Ausflüge
   Urlaubsplaner mit Urlaubskonto aus „Ausbildung“ und Brückentagen (Feiertage Sachsen-Anhalt, Schulblöcke ausgenommen) ·
   Urlaubstage aus dem Kalender werden mit einem Tipp zur Reise · Countdown, Budget und Reisekasse (Sparziel in „Geld“) ·
   Ausgaben, auf Wunsch geteilt (die Hälfte landet bei „Geliehen“) · Packliste mit Vorlagen, „letztes Mal nicht abgehakt“ oben ·
   Wetter am Ziel (Open-Meteo, ab etwa 14 Tagen vorher) · Tagesplan · Tickets und Buchungen als Foto · Ideen vor Ort ·
   Wunschliste ohne Datum · Rückblick mit Fotos und Sätzen aus dem Journal. Ausgaben fließen in „Geld“. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const U = () => S.d.urlaub;
  const st = { main: null, reise: null, tag: null, wetter: {}, wArt: 'tagesausflug' };
  const PACK = ['Ausweis', 'Bankkarte und etwas Bargeld', 'Handy und Ladekabel', 'Powerbank', 'Kopfhörer', 'Zahnbürste und Zahnpasta', 'Duschzeug', 'Kleidung', 'Schlafsachen', 'Jacke'];
  const VORLAGEN = [
    ['basis', 'Grundausstattung', PACK],
    ['wochenende', 'Wochenende', ['Ausweis', 'Bankkarte und etwas Bargeld', 'Handy und Ladekabel', 'Zahnbürste und Zahnpasta', 'Kleidung für 2 Tage', 'Schlafsachen']],
    ['sommer', 'Sommer', ['Sonnencreme', 'Sonnenbrille', 'Badesachen', 'Handtuch', 'Kappe', 'Sandalen', 'Trinkflasche', 'Mückenschutz']],
    ['winter', 'Winter', ['Warme Jacke', 'Mütze, Schal, Handschuhe', 'Thermounterwäsche', 'Feste Schuhe', 'Lippenpflege', 'Handcreme']],
    ['ausflug', 'Tagesausflug', ['Trinkflasche', 'Snacks', 'Regenjacke', 'Powerbank', 'Ticket']],
    ['flug', 'Flug', ['Reisepass oder Ausweis', 'Bordkarte', 'Flüssigkeiten im 1-Liter-Beutel', 'Adapter', 'Nackenkissen']]
  ];
  const WART = [['tagesausflug', 'Tagesausflug'], ['wochenende', 'Wochenende'], ['reise', 'Reise']];
  const A = () => S.d.ausbildung || {};
  const tage = r => r.von && r.bis ? Math.round((Z.datum(r.bis) - Z.datum(r.von)) / 864e5) + 1 : 0;
  const ausgaben = r => (r.ausgaben || []).reduce((s, a) => s + (+a.betrag || 0), 0);
  function vorschlaege() {
    const l = (S.d.tagLabels || []).filter(x => x.art === 'urlaub' && (x.bis || x.von) >= Z.heute());
    return l.filter(x => !U().reisen.some(r => r.von && r.von <= (x.bis || x.von) && (r.bis || r.von) >= x.von));
  }
  /* Brückentage: Feiertage unter der Woche, mit möglichst wenigen Urlaubstagen zu langen Wochenenden verbinden */
  function brueckentage() {
    const h = Z.heute(), ende = Z.plusTage(h, 365), aus = [], gesehen = new Set();
    const frei = t => { const wt = Z.datum(t).getDay(), ft = AS.feiertag && AS.feiertag(t); return wt === 0 || wt === 6 || (ft && ft.frei !== false); };
    const nutzbar = t => { if (t <= h) return false; const at = AS.arbeitsTag ? AS.arbeitsTag(t) : null; return !at || at.art === 'amt'; };
    const pruefe = (von, bis, ft) => {
      const nehmen = []; for (let t = von; t <= bis; t = Z.plusTage(t, 1)) if (!frei(t)) { if (!nutzbar(t)) return; nehmen.push(t); }
      if (!nehmen.length || nehmen.length > 4) return; const k = nehmen.join(); if (gesehen.has(k)) return; gesehen.add(k);
      const tage = Math.round((Z.datum(bis) - Z.datum(von)) / 864e5) + 1; aus.push({ von, bis, nehmen, tage, ft, quote: tage / nehmen.length });
    };
    for (let t = Z.plusTage(h, 1); t <= ende; t = Z.plusTage(t, 1)) {
      const ft = AS.feiertag && AS.feiertag(t), wt = Z.datum(t).getDay(); if (!ft || ft.frei === false || wt === 0 || wt === 6) continue;
      const mo = Z.plusTage(t, 1 - wt), sa = Z.plusTage(mo, -2), so = Z.plusTage(mo, 6);
      if (wt === 2) pruefe(sa, t, ft.name); if (wt === 4) pruefe(t, so, ft.name);
      if (wt === 3) { pruefe(sa, t, ft.name); pruefe(t, so, ft.name); }
      pruefe(sa, so, ft.name);
    }
    return aus.sort((a, b) => a.von.localeCompare(b.von)).filter((x, i, l) => !l.some(y => y !== x && y.von <= x.von && y.bis >= x.bis && y.quote > x.quote));
  }
  function planerKarte() {
    if (!AS.urlaubKonto || !(A().start || A().urlaubAnspruch)) return '';
    const j = new Date().getFullYear(), k = AS.urlaubKonto(j), k2 = AS.urlaubKonto(j + 1), bt = brueckentage().slice(0, 5);
    const fd = iso => Z.datum(iso).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
    return `<section class="glas wg-k ur-pla" style="--v:0"><h3>${AS.i('calendar-plus')}Urlaubsplaner<span class="mini">Feiertage Sachsen-Anhalt, Schulblöcke ausgenommen</span></h3>
      <div class="ur-kto">${k.anspruch ? `<span>Rest ${j}<b>${k.anspruch - k.genommen} Tage</b></span><span>Genommen<b>${k.genommen} Tage</b></span><span>Rest ${j + 1}<b>${k2.anspruch - k2.genommen} Tage</b></span>` : '<span class="mini">Trag deinen Urlaubsanspruch unter Ausbildung, Überblick, Urlaub ein, dann siehst du hier deinen Rest.</span>'}</div>
      ${bt.length ? bt.map(b => `<div class="ur-bt"><span class="ur-bti">${AS.i('bridge')}</span><span class="ur-btt"><b>${b.nehmen.length} ${b.nehmen.length === 1 ? 'Urlaubstag' : 'Urlaubstage'} für ${b.tage} Tage frei</b><span class="mini">${fd(b.von)} bis ${fd(b.bis)} · ${AS.esc(b.ft)} · nehmen: ${(() => { const f = t => Z.datum(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }), n = b.nehmen, am = n.every((t, i) => !i || Z.tageBis(t) - Z.tageBis(n[i - 1]) === 1); return n.length === 1 ? f(n[0]) : am ? f(n[0]) + ' bis ' + f(n[n.length - 1]) : n.map(f).join(', '); })()}</span></span><button class="btn klein" data-bt="${b.nehmen[0]}|${b.nehmen[b.nehmen.length - 1]}|${b.von}|${b.bis}">${AS.i('plus')}Eintragen</button></div>`).join('') : '<p class="mini">In den nächsten 12 Monaten gibt es keine Brückentage, die in deine Amtszeit fallen.</p>'}
      <p class="mini ur-hin">Eintragen bucht den Urlaub nur in deiner App. Beantragen musst du ihn wie gewohnt bei deiner Ausbildungsleitung.</p></section>`;
  }
  function wunschKarte() {
    const l = (U().wuensche || []).filter(w => !w.erledigt);
    return `<section class="glas wg-k ur-wu" style="--v:2"><h3>${AS.i('star')}Wunschliste<span class="mini">Ausflüge und Reisen ohne Datum</span></h3>
      ${l.map(w => `<div class="ur-pz"><span>${AS.esc(w.text)} <span class="ur-wa">${(WART.find(x => x[0] === w.art) || WART[0])[1]}</span></span><button class="btn klein" data-wplan="${w.id}">${AS.i('airplane')}Planen</button><button class="rund mini-r" data-wweg="${w.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
      <div class="ur-wn"><div class="gd-kchips">${WART.map(([k, n]) => `<button class="gd-kc ${st.wArt === k ? 'an' : ''}" style="--c:#4FD1E8" data-wart="${k}">${n}</button>`).join('')}</div><label class="eingabe">${AS.i('plus')}<input id="ur-wn" placeholder="z. B. Harz wandern, Enter" maxlength="60"></label></div></section>`;
  }
  /* Wetter am Ziel: Ort einmal suchen (Open-Meteo Geocoding), Vorhersage bis 16 Tage */
  async function ortSuchen(name) {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=de&format=json`).then(x => x.json());
    const o = r && r.results && r.results[0]; return o ? { name: o.name + (o.country ? ', ' + o.country : ''), lat: o.latitude, lon: o.longitude } : null;
  }
  function wetterLaden(r) {
    if (!r.ort || !r.von || !navigator.onLine) return; const w = st.wetter[r.id]; if (w && Date.now() - w.zeit < 3 * 3600e3) return;
    if (Z.tageBis(r.von) > 15 || (r.bis || r.von) < Z.heute()) return;
    st.wetter[r.id] = { zeit: Date.now(), tage: null };
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${r.ort.lat}&longitude=${r.ort.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=16`).then(x => x.json()).then(j => {
      const d = j.daily || {}; st.wetter[r.id] = { zeit: Date.now(), tage: (d.time || []).map((t, i) => ({ t, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i] })).filter(x => x.t >= r.von && x.t <= (r.bis || r.von)) };
      if (st.reise === r.id && st.main && st.main.isConnected) neu();
    }).catch(() => { st.wetter[r.id] = { zeit: Date.now(), tage: [] }; });
  }
  function wetterHtml(r) {
    if (!r.ort) return `<p class="mini">Trag beim Bearbeiten einen Ort ein, dann zeige ich ab etwa 14 Tagen vor der Abreise das Wetter dort.</p>`;
    if (Z.tageBis(r.von) > 15) return `<p class="mini">${AS.esc(r.ort.name)} · die Vorhersage kommt etwa 14 Tage vor der Abreise.</p>`;
    if ((r.bis || r.von) < Z.heute()) return '';
    wetterLaden(r); const w = st.wetter[r.id];
    if (!w || !w.tage) return `<p class="mini">${AS.esc(r.ort.name)} · Wetter lädt …</p>`;
    if (!w.tage.length) return `<p class="mini">${AS.esc(r.ort.name)} · gerade keine Vorhersage (offline?).</p>`;
    return `<div class="mini">${AS.esc(r.ort.name)}</div><div class="ur-wt">${w.tage.map(x => { const a = AS.wetterArt ? AS.wetterArt(x.code) : ['cloud', '']; return `<span title="${a[1]}"><small>${Z.datum(x.t).toLocaleDateString('de-DE', { weekday: 'short' })}</small>${AS.i(a[0])}<b>${Math.round(x.max)}°</b><small>${Math.round(x.min)}°</small></span>`; }).join('')}</div><div class="mini ur-quelle">Daten: Open-Meteo</div>`;
  }
  const reiseTage = r => { if (!r.von) return []; const l = []; for (let t = r.von; t <= (r.bis || r.von) && l.length < 21; t = Z.plusTage(t, 1)) l.push(t); return l; };
  function planHtml(r) {
    const tg = reiseTage(r); if (!tg.length) return '<p class="mini">Mit Datum kannst du hier jeden Reisetag planen.</p>';
    if (!st.tag || !tg.includes(st.tag)) st.tag = tg.includes(Z.heute()) ? Z.heute() : tg[0];
    const l = (r.plan || []).filter(x => x.tag === st.tag).sort((a, b) => (a.zeit || '99').localeCompare(b.zeit || '99'));
    return `<div class="gd-kchips">${tg.map((t, i) => `<button class="gd-kc ${t === st.tag ? 'an' : ''}" style="--c:#B57BFF" data-ptag="${t}">Tag ${i + 1} <small>${Z.datum(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })}</small></button>`).join('')}</div>
      ${l.map(x => `<div class="ur-pz"><b class="ur-pzt">${x.zeit || ''}</b><span>${AS.esc(x.text)}</span><button class="rund mini-r" data-plan-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('') || '<p class="mini">Noch nichts geplant.</p>'}
      <label class="eingabe">${AS.i('plus')}<input id="ur-pp" placeholder="z. B. 10:00 Hafen, Enter" maxlength="80"></label>`;
  }
  function vergessen() { const s = new Set(); U().reisen.filter(r => r.bis && r.bis < Z.heute()).forEach(r => (r.pack || []).forEach(x => { if (!x.da) s.add(x.text.toLowerCase()); })); return s; }
  function rueckblick(r) {
    if (!r.bis || r.bis >= Z.heute()) return '';
    const l = reiseTage(r).map(t => ({ t, e: (S.d.journal || {})[t] || {} })).filter(x => x.e.foto || x.e.satz);
    return `<div class="ur-rb"><h3>${AS.i('images')}Rückblick<span class="mini">aus deinem Journal</span></h3>${l.length ? `<div class="ur-rbl">${l.map(x => { const u = x.e.foto && AS.dateiBild ? AS.dateiBild(x.e.foto) : null; return `<div class="ur-rbk">${u ? `<span class="ur-rbf" style="background-image:url(${u})"></span>` : ''}<span class="mini">${Z.datum(x.t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</span>${x.e.satz ? `<span>${AS.esc(x.e.satz)}</span>` : ''}</div>`; }).join('')}</div>` : '<p class="mini">Keine Journal-Einträge in diesen Tagen. Ein Satz oder ein Foto pro Tag reicht, dann steht hier dein Rückblick.</p>'}</div>`;
  }
  function reiseKarte(r, i) {
    const t = r.von ? Z.tageBis(r.von) : null, laeuft = r.von && r.von <= Z.heute() && (r.bis || r.von) >= Z.heute(), vorbei = r.bis && r.bis < Z.heute();
    const p = r.pack || [], da = p.filter(x => x.da).length;
    return `<button class="ur-k ${r.id === st.reise ? 'an' : ''} ${vorbei ? 'vorbei' : ''}" data-reise="${r.id}" style="--v:${i}"><span class="ur-ic">${AS.i('airplane')}</span><span class="ur-kt"><b>${AS.esc(r.name)}</b><span class="mini">${r.von ? Z.kurz(r.von) + (r.bis && r.bis !== r.von ? ' bis ' + Z.kurz(r.bis) : '') : 'ohne Datum'}${p.length ? ' · Packliste ' + da + '/' + p.length : ''}</span></span>
      <span class="ur-cd">${laeuft ? '<b class="disp">jetzt</b>' : vorbei ? '<span class="mini">vorbei</span>' : t != null ? `<b class="disp">${t}</b><span class="mini">${t === 1 ? 'Tag' : 'Tage'}</span>` : ''}</span></button>`;
  }
  function panel(r) {
    if (!r) return '';
    const p = (r.pack || []).slice().sort((x, y) => (y.merk ? 1 : 0) - (x.merk ? 1 : 0)), da = p.filter(x => x.da).length, aus = ausgaben(r);
    const sz = r.sparziel && S.d.geld ? S.d.geld.sparziele.find(z => z.id === r.sparziel) : null;
    return `<section class="glas wg-k ur-p" style="--v:3"><div class="ur-pk"><span class="ur-ic gross">${AS.i('airplane')}</span><div><h2 class="disp">${AS.esc(r.name)}</h2><span class="mini">${r.von ? Z.kurz(r.von) + (r.bis ? ' bis ' + Z.kurz(r.bis) : '') + (tage(r) ? ' · ' + tage(r) + ' Tage' : '') : 'Datum fehlt'}${r.ort ? ' · ' + AS.esc(r.ort.name) : ''}</span></div><button class="btn klein" data-u="bearbeiten">${AS.i('pencil-simple')}Bearbeiten</button></div>
      <div class="ur-dr">
        <div class="ur-b"><h3>${AS.i('chart-line-up')}Budget<span class="mini">${r.budget ? AS.euro(aus, 2) + ' von ' + AS.euro(r.budget) : AS.euro(aus, 2) + ' ausgegeben'}</span></h3>${r.budget ? AS.leiste(aus, r.budget, '#FF9B6A') : ''}
          ${sz ? `<div class="ur-kasse"><span>${AS.i('piggy-bank')}Reisekasse <b>${AS.euro(sz.stand)} von ${AS.euro(sz.ziel)}</b></span>${AS.leiste(sz.stand, sz.ziel, sz.farbe || '#4FD1E8')}<span class="mini">${aus ? `Nach Ausgaben noch ${AS.euro(sz.stand - aus, 2)} in der Kasse. ` : ''}Ausgaben dieser Reise zählen bei Geld nicht doppelt, das Geld ist schon zurückgelegt.</span></div>` : r.budget && S.d.geld ? `<button class="btn klein ur-kneu" data-u="kasse">${AS.i('piggy-bank')}Reisekasse als Sparziel anlegen</button>` : ''}
          ${(r.ausgaben || []).map(a => `<div class="ur-z"><span>${AS.esc(a.text)}</span><b>${AS.euro(a.betrag, 2)}</b><button class="rund mini-r" data-aus-weg="${a.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <div class="ur-neu"><input id="ur-at" placeholder="Wofür?" maxlength="50"><input id="ur-ab" placeholder="Betrag" inputmode="decimal" maxlength="9"><button class="btn klein voll" data-u="ausgabe" aria-label="Hinzufügen">${AS.i('plus')}</button></div>
          <input id="ur-mit" class="ur-mit" placeholder="Geteilt mit (optional), z. B. Tim" maxlength="30">
          <p class="mini">Geteilt: Dir wird die Hälfte angerechnet, die andere Hälfte steht bei Geld unter „Geliehen“.</p></div>
        <div class="ur-pl"><h3>${AS.i('list-checks')}Packliste<span class="mini">${da} von ${p.length}</span></h3>${p.length ? AS.leiste(da, p.length, '#5FD39A') : ''}
          <div class="gd-kchips">${VORLAGEN.map(([k, n]) => `<button class="gd-kc" style="--c:#5FD39A" data-vorlage="${k}">${AS.i('plus')}${n}</button>`).join('')}</div>
          ${p.map(x => `<div class="ur-pz ${x.da ? 'ok' : ''}"><button class="cb ${x.da ? 'an' : ''}" data-pack="${x.id}" aria-label="Eingepackt">${AS.i('check')}</button><span>${AS.esc(x.text)}${x.merk && !x.da ? ' <span class="ur-merk">letztes Mal nicht abgehakt</span>' : ''}</span><button class="rund mini-r" data-pack-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <label class="eingabe">${AS.i('plus')}<input id="ur-pn" placeholder="Hinzufügen, Enter" maxlength="60"></label></div>
        <div class="ur-id"><h3>${AS.i('thermometer')}Wetter</h3>${wetterHtml(r)}
          <h3 class="ur-h2">${AS.i('map-pin')}Ideen vor Ort</h3>
          ${(r.ideen || []).map(x => `<div class="ur-pz ${x.erledigt ? 'ok' : ''}"><button class="cb ${x.erledigt ? 'an' : ''}" data-idee="${x.id}" aria-label="Gemacht">${AS.i('check')}</button><span>${AS.esc(x.text)}</span><button class="rund mini-r" data-idee-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
          <label class="eingabe">${AS.i('plus')}<input id="ur-in" placeholder="Was willst du machen? Enter" maxlength="80"></label></div>
        <div class="ur-tp"><h3>${AS.i('map-trifold')}Tagesplan</h3>${planHtml(r)}</div>
        <div class="ur-dk"><h3>${AS.i('ticket')}Tickets und Buchungen<span class="mini">auch offline</span></h3>
          <div class="vt-fotos">${(r.dok || []).map(x => { const u = AS.dateiBild && AS.dateiBild(x.foto); return `<span class="vt-fo ur-dko" ${u ? `style="background-image:url(${u})"` : ''}><button data-dok="${x.id}" aria-label="${AS.esc(x.name)} ansehen"></button><small>${AS.esc(x.name)}</small><button class="rund mini-r" data-dok-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></span>`; }).join('')}<label class="vt-fo neu">${AS.i('camera')}<input type="file" accept="image/*" id="ur-dok" hidden></label></div></div>
        ${rueckblick(r)}
      </div></section>`;
  }
  function render(art) {
    const l = U().reisen.slice().sort((a, b) => ((a.bis || '9') < Z.heute()) - ((b.bis || '9') < Z.heute()) || (a.von || '9').localeCompare(b.von || '9')), vs = vorschlaege();
    if (!st.reise || !l.some(r => r.id === st.reise)) st.reise = (l.find(r => !r.bis || r.bis >= Z.heute()) || l[0] || {}).id || null;
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Urlaub</h1><div class="datum">${l.filter(r => !r.bis || r.bis >= Z.heute()).length} geplant</div>
      <div class="rechts"><button class="btn" data-u="wunsch">${AS.i('star')}Wunsch</button><button class="btn voll" data-u="neu">${AS.i('plus')}Reise</button></div></header>
      <div class="ur ${art || ''}">
        ${planerKarte()}
        ${vs.length ? `<section class="glas wg-k ur-vs" style="--v:0"><h3>${AS.i('calendar-blank')}Aus deinem Kalender</h3>${vs.map(x => `<div class="ur-vz"><span>${AS.esc(x.text || 'Urlaub')} · ${Z.kurz(x.von)}${x.bis ? ' bis ' + Z.kurz(x.bis) : ''}</span><button class="btn klein voll" data-label="${x.id}">${AS.i('airplane')}Als Reise planen</button></div>`).join('')}</section>` : ''}
        <section class="glas wg-k ur-l" style="--v:1"><h3>${AS.i('airplane')}Reisen und Ausflüge</h3>${l.map(reiseKarte).join('') || '<p class="mini">Noch keine Reise. Leg eine an oder markier Urlaub im Kalender.</p>'}</section>
        ${panel(l.find(r => r.id === st.reise))}
        ${wunschKarte()}
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  const mitReise = fn => S.aendern(d => { const r = d.urlaub.reisen.find(x => x.id === st.reise); if (r) fn(r); }, 'urlaub');
  function fenster(id, vorlage) {
    const alt = id ? U().reisen.find(r => r.id === id) : null, r = alt ? { ...alt } : Object.assign({ id: S.id(), name: '', von: '', bis: '', budget: 0, ausgaben: [], pack: [], ideen: [] }, vorlage || {});
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(r.name) : 'Neue Reise'}</h2>
      <div class="feld"><label>Wohin oder was?</label><input id="uf-n" value="${AS.esc(r.name)}" placeholder="z. B. Winterurlaub" maxlength="50"></div>
      <div class="zeile"><div class="feld"><label>Von</label><input id="uf-v" type="date" value="${r.von || ''}"></div><div class="feld"><label>Bis</label><input id="uf-b" type="date" value="${r.bis || ''}"></div></div>
      <div class="zeile"><div class="feld"><label>Ort fürs Wetter (optional)</label><input id="uf-o" value="${AS.esc(r.ort ? r.ort.name.split(',')[0] : '')}" placeholder="z. B. Kopenhagen" maxlength="50"></div><div class="feld"><label>Budget</label><input id="uf-g" data-betrag data-schritt="25" value="${AS.zahlText(r.budget)}"></div></div>
      <div class="fuss">${alt ? `<button class="btn rot" id="uf-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="uf-ok">${AS.i('check')}${alt ? 'Speichern' : 'Anlegen'}</button></div>`,
      (el, zu) => {
        AS.$('#uf-ok', el).onclick = async () => {
          r.name = AS.$('#uf-n', el).value.trim(); if (!r.name) { AS.ton('fehler'); AS.$('#uf-n', el).focus(); return; }
          r.von = AS.$('#uf-v', el).value; r.bis = AS.$('#uf-b', el).value || r.von; r.budget = AS.zahlAus(AS.$('#uf-g', el).value);
          const o = AS.$('#uf-o', el).value.trim();
          if (!o) r.ort = null; else if (!r.ort || r.ort.name.split(',')[0].toLowerCase() !== o.toLowerCase()) {
            try { const g = await ortSuchen(o); if (g) { r.ort = g; delete st.wetter[r.id]; } else { AS.hinweis(`„${o}“ nicht gefunden, Wetter bleibt aus`); r.ort = null; } } catch (e) { AS.hinweis('Ort konnte gerade nicht gesucht werden (offline?)'); }
          }
          if (r.sparziel && S.d.geld) S.aendern(d => { const z = d.geld.sparziele.find(x => x.id === r.sparziel); if (z) { z.ziel = r.budget || z.ziel; if (r.von) z.bis = r.von; } }, 'geld-still');
          S.aendern(d => { const l = d.urlaub.reisen, i = l.findIndex(x => x.id === r.id); if (i >= 0) l[i] = r; else l.push(r); }, 'urlaub');
          st.reise = r.id; AS.ton('erledigt'); zu(); neu();
        };
        const w = AS.$('#uf-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Reise gelöscht: ${AS.esc(r.name)}`, () => S.aendern(d => d.urlaub.reisen = d.urlaub.reisen.filter(x => x.id !== r.id), 'urlaub'), neu); st.reise = null; neu(); };
      });
  }
  function ausgabe() {
    const t = AS.$('#ur-at', st.main), b = AS.$('#ur-ab', st.main), betrag = AS.zahlAus(b.value); if (!betrag) { AS.ton('fehler'); b.focus(); return; }
    const mit = (AS.$('#ur-mit', st.main) || {}).value, text = t.value.trim() || 'Ausgabe', name = (U().reisen.find(r => r.id === st.reise) || {}).name || '';
    const mein = mit && mit.trim() ? Math.round(betrag / 2 * 100) / 100 : betrag;
    mitReise(r => (r.ausgaben = r.ausgaben || []).push({ id: S.id(), text: mit && mit.trim() ? `${text} (Hälfte, mit ${mit.trim()})` : text, betrag: mein, datum: Z.heute() }));
    if (mit && mit.trim() && S.d.geld) { S.aendern(d => (d.geld.geliehen = d.geld.geliehen || []).push({ id: S.id(), wer: mit.trim(), betrag: Math.round((betrag - mein) * 100) / 100, richtung: 'mir', text: text + (name ? ' (' + name + ')' : ''), datum: Z.heute() }), 'geld'); AS.hinweis(`${mit.trim()} schuldet dir ${AS.euro(betrag - mein, 2)}, steht bei Geld unter „Geliehen“`); }
    AS.ton('erledigt'); neu();
  }
  function klick(e) {
    const t = e.target;
    const rk = t.closest('[data-reise]'); if (rk) { st.reise = rk.dataset.reise; AS.ton('klick'); neu(); const p = AS.$('.ur-p', st.main); if (p && AS.geraet() === 'handy') p.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const lb = t.closest('[data-label]'); if (lb) { const x = (S.d.tagLabels || []).find(y => y.id === lb.dataset.label); if (x) fenster(null, { name: x.text && x.text !== 'Urlaub' ? x.text : 'Urlaub', von: x.von, bis: x.bis || x.von, pack: (() => { const vg = vergessen(); return PACK.map(p => ({ id: S.id(), text: p, da: false, merk: vg.has(p.toLowerCase()) })); })() }); return; }
    const pk = t.closest('[data-pack]'); if (pk) { let jetzt; mitReise(r => { const x = r.pack.find(y => y.id === pk.dataset.pack); x.da = !x.da; jetzt = x.da; }); AS.ton(jetzt ? 'erledigt' : 'klick'); neu(); return; }
    const pw = t.closest('[data-pack-weg]'); if (pw) { mitReise(r => r.pack = r.pack.filter(y => y.id !== pw.dataset.packWeg)); neu(); return; }
    const id = t.closest('[data-idee]'); if (id) { mitReise(r => { const x = r.ideen.find(y => y.id === id.dataset.idee); x.erledigt = !x.erledigt; }); AS.ton('klick'); neu(); return; }
    const iw = t.closest('[data-idee-weg]'); if (iw) { mitReise(r => r.ideen = r.ideen.filter(y => y.id !== iw.dataset.ideeWeg)); neu(); return; }
    const aw = t.closest('[data-aus-weg]'); if (aw) { mitReise(r => r.ausgaben = r.ausgaben.filter(y => y.id !== aw.dataset.ausWeg)); neu(); return; }
    const bt = t.closest('[data-bt]'); if (bt) { const [n1, n2, v, b] = bt.dataset.bt.split('|'); AS.urlaubEintragen(n1, n2); AS.ton('erledigt'); AS.hinweis('Urlaub eingetragen. Noch bei der Ausbildungsleitung beantragen.'); if (!U().reisen.some(r => r.von && r.von <= b && (r.bis || r.von) >= v)) setTimeout(() => fenster(null, { name: 'Langes Wochenende', von: v, bis: b, pack: [] }), 400); neu(); return; }
    const vl = t.closest('[data-vorlage]'); if (vl) { const vg = vergessen(), l = (VORLAGEN.find(x => x[0] === vl.dataset.vorlage) || [0, 0, []])[2]; let n = 0; mitReise(r => { r.pack = r.pack || []; l.forEach(x => { if (!r.pack.some(y => y.text.toLowerCase() === x.toLowerCase())) { r.pack.push({ id: S.id(), text: x, da: false, merk: vg.has(x.toLowerCase()) }); n++; } }); }); AS.ton('erledigt'); AS.hinweis(n ? `${n} Sachen ergänzt` : 'Steht schon alles drauf'); neu(); return; }
    const pt = t.closest('[data-ptag]'); if (pt) { st.tag = pt.dataset.ptag; AS.ton('klick'); neu(); return; }
    const plw = t.closest('[data-plan-weg]'); if (plw) { mitReise(r => r.plan = (r.plan || []).filter(y => y.id !== plw.dataset.planWeg)); neu(); return; }
    const dk = t.closest('[data-dok]'); if (dk) { const r = U().reisen.find(x => x.id === st.reise), x = r && (r.dok || []).find(y => y.id === dk.dataset.dok), u = x && AS.dateiBild(x.foto); if (u) AS.fenster(`<h2 class="disp">${AS.esc(x.name)}</h2><img src="${u}" alt="${AS.esc(x.name)}" class="vt-gross"><div class="fuss"><span class="platz"></span><button class="btn voll" data-zu>Schließen</button></div>`, () => {}); else AS.hinweis('Das Bild lädt noch'); return; }
    const dw = t.closest('[data-dok-weg]'); if (dw) { let f; mitReise(r => { const x = (r.dok || []).find(y => y.id === dw.dataset.dokWeg); f = x && x.foto; r.dok = (r.dok || []).filter(y => y.id !== dw.dataset.dokWeg); }); if (f && AS.dateiLoeschen) AS.dateiLoeschen(f); neu(); return; }
    const wa = t.closest('[data-wart]'); if (wa) { st.wArt = wa.dataset.wart; AS.$$('[data-wart]', st.main).forEach(x => x.classList.toggle('an', x === wa)); AS.ton('klick'); return; }
    const wp = t.closest('[data-wplan]'); if (wp) { const w = (U().wuensche || []).find(x => x.id === wp.dataset.wplan); if (w) { S.aendern(d => { const x = d.urlaub.wuensche.find(y => y.id === w.id); x.erledigt = true; }, 'urlaub'); fenster(null, { name: w.text, pack: [] }); } return; }
    const ww = t.closest('[data-wweg]'); if (ww) { S.aendern(d => d.urlaub.wuensche = (d.urlaub.wuensche || []).filter(y => y.id !== ww.dataset.wweg), 'urlaub'); neu(); return; }
    const a = t.closest('[data-u]')?.dataset.u;
    if (a === 'wunsch') { const f = AS.$('#ur-wn', st.main); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => f.focus(), 300); } return; }
    if (a === 'kasse') { const r = U().reisen.find(x => x.id === st.reise); if (!r) return; const id = S.id(); S.aendern(d => { d.geld.sparziele.push({ id, name: r.name, ziel: r.budget, stand: 0, farbe: '#4FD1E8', bis: r.von || '', auto: !!r.von && r.von > Z.heute() }); d.urlaub.reisen.find(x => x.id === r.id).sparziel = id; }, 'urlaub'); AS.ton('erledigt'); AS.hinweis('Reisekasse angelegt, sie steht auch bei Geld unter Sparziele'); neu(); return; }
    if (a === 'neu') return fenster(null, { pack: (() => { const vg = vergessen(); return PACK.map(p => ({ id: S.id(), text: p, da: false, merk: vg.has(p.toLowerCase()) })); })() });
    if (a === 'bearbeiten') return fenster(st.reise);
    if (a === 'ausgabe') return ausgabe();
    if (a === 'standard') { const vg = vergessen(); mitReise(r => r.pack = PACK.map(p => ({ id: S.id(), text: p, da: false, merk: vg.has(p.toLowerCase()) }))); AS.ton('erledigt'); neu(); }
  }
  function taste(e) {
    if (e.key !== 'Enter') return;
    const v = e.target.value && e.target.value.trim();
    if (e.target.id === 'ur-pn' && v) { mitReise(r => (r.pack = r.pack || []).push({ id: S.id(), text: v, da: false })); AS.ton('klick'); neu(); AS.$('#ur-pn', st.main).focus(); }
    if (e.target.id === 'ur-in' && v) { mitReise(r => (r.ideen = r.ideen || []).push({ id: S.id(), text: v, erledigt: false })); AS.ton('klick'); neu(); AS.$('#ur-in', st.main).focus(); }
    if ((e.target.id === 'ur-at' || e.target.id === 'ur-ab' || e.target.id === 'ur-mit')) { e.preventDefault(); ausgabe(); }
    if (e.target.id === 'ur-pp' && v) { const m = v.match(/^(\d{1,2})[:.](\d{2})\s*(?:uhr)?\s+(.+)$/i), zeit = m ? m[1].padStart(2, '0') + ':' + m[2] : '', text = m ? m[3] : v; mitReise(r => (r.plan = r.plan || []).push({ id: S.id(), tag: st.tag, zeit, text })); AS.ton('klick'); neu(); AS.$('#ur-pp', st.main).focus(); }
    if (e.target.id === 'ur-wn' && v) { S.aendern(d => (d.urlaub.wuensche = d.urlaub.wuensche || []).push({ id: S.id(), text: v, art: st.wArt, erledigt: false }), 'urlaub'); AS.ton('klick'); neu(); AS.$('#ur-wn', st.main).focus(); }
  }
  async function aenderung(e) {
    if (e.target.id !== 'ur-dok' || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = '';
    try { const id = await AS.bildSpeichernGross(f, 1800), name = (f.name || '').replace(/\.[^.]+$/, '').slice(0, 30) || 'Dokument'; mitReise(r => (r.dok = r.dok || []).push({ id: S.id(), name: /^(img|image|photo|pxl|dsc)[_-]?\d/i.test(name) ? 'Dokument ' + ((r.dok || []).length + 1) : name, foto: id })); AS.ton('erledigt'); neu(); } catch (x) { AS.hinweis('Das Bild ließ sich nicht speichern.'); }
  }
  AS.seiten.urlaub = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.onchange = aenderung; m.oninput = null; }, neu: ['urlaub', 'termine', 'geld', 'ausbildung', 'alles'] };
})();
