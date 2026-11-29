/* Figur und Stimme, eigene Schriften und Symbole, Mitteilungen, Tastenkürzel und Wischgesten */
(function () {
  const S = AS.store;
  const E = () => S.d.einstellungen;

  /* ---------- Figur ---------- */
  AS.POSEN = [
    { id: '01', name: 'Neutral', moment: 'Grundpose', bild: 'img/figur/pose-01.webp' },
    { id: '02', name: 'Winkend', moment: 'Morgenbegrüßung', bild: 'img/figur/pose-02.webp' },
    { id: '03', name: 'Zuhörend', moment: 'Sprachsteuerung', bild: 'img/figur/pose-03.webp' },
    { id: '04', name: 'Nachdenkend', moment: 'Claude denkt nach', bild: 'img/figur/pose-04.webp' },
    { id: '05', name: 'Zeigend', moment: 'Rundgang, Hinweise', bild: 'img/figur/pose-05.webp' },
    { id: '06', name: 'Daumen hoch', moment: 'Aufgabe erledigt', bild: 'img/figur/pose-06.webp' },
    { id: '07', name: 'Sitzend', moment: 'Auf Widget-Kanten', bild: 'img/figur/pose-07.webp' },
    { id: '08', name: 'Gähnend', moment: 'Abends', bild: 'img/figur/pose-08.webp' },
    { id: '13', name: 'Klemmbrett', moment: 'Morgen- und Wochenbriefing', bild: 'img/figur/pose-13.webp' },
    { id: '12', name: 'Zeigt links', moment: 'Führt dich hin', bild: 'img/figur/pose-12.webp' },
    { id: '09', name: 'Laufen', moment: 'Kommt rein, geht mit dir mit', bild: 'img/figur/pose-09.webp' },
    { id: '14', name: 'Jubel', moment: 'Alles erledigt', bild: 'img/figur/pose-14.webp' },
    { id: '15', name: 'Ups', moment: 'Nicht verstanden', bild: 'img/figur/pose-15.webp' },
    { id: '16', name: 'Überrascht', moment: 'Wichtige Erinnerung', bild: 'img/figur/pose-16.webp' },
    { id: '17', name: 'Schlafend', moment: 'Wenn du länger nichts machst', bild: 'img/figur/pose-17.webp' },
    { id: '10', name: 'Laufen B', moment: 'Laufschritt', bild: 'img/figur/pose-10.webp', versteckt: true },
    { id: '11', name: 'Laufen C', moment: 'Laufschritt', bild: 'img/figur/pose-11.webp', versteckt: true }
  ];
  AS.MOMENTE = [
    ['begruessung', 'Morgens begrüßen', '02'], ['zuhoeren', 'Beim Zuhören', '03'], ['denken', 'Wenn Claude nachdenkt', '04'],
    ['erledigt', 'Bei erledigten Aufgaben', '06'], ['abend', 'Abends gähnen', '08']
  ];
  AS.pose = id => (AS.POSEN.find(p => p.id === id) || AS.POSEN[0]).bild;
  AS.posePassend = () => { const h = new Date().getHours(), f = E().figur; if (h >= 20 && f.momente.abend) return '08'; if (h < 12 && f.momente.begruessung) return '02'; return '01'; };

  /* Figur kurz am Rand zeigen, z. B. Daumen hoch bei erledigten Aufgaben */
  const SPRUECHE = { erledigt: ['Stark, abgehakt!', 'Läuft bei dir.', 'Eine weniger!', 'Sauber gemacht.'] };
  AS.figurZeigen = function (moment, text) {
    if (AS.nox && AS.nox.reagieren(moment)) return;
    const f = E().figur; if (!f.an || !f.momente[moment]) return;
    const m = AS.MOMENTE.find(x => x[0] === moment); if (!m) return;
    document.querySelectorAll('.figur-gast').forEach(x => x.remove());
    const l = SPRUECHE[moment] || [''], el = document.createElement('div');
    el.className = 'figur-gast g-' + f.groesse;
    el.innerHTML = `<span class="fg-blase">${AS.esc(text || l[Math.floor(Math.random() * l.length)])}</span><img src="${AS.pose(m[2])}" alt="">`;
    document.body.appendChild(el);
    setTimeout(() => { el.classList.add('weg'); setTimeout(() => el.remove(), 600); }, 2600);
  };

  /* ---------- Stimme ---------- */
  AS.STIMMEN = [['marin', 'Marin', 'klar, empfohlen'], ['cedar', 'Cedar', 'warm, empfohlen'], ['coral', 'Coral', 'freundlich'], ['sage', 'Sage', 'ruhig'], ['ash', 'Ash', 'locker'], ['ballad', 'Ballad', 'weich'], ['verse', 'Verse', 'lebhaft'], ['alloy', 'Alloy', 'neutral'], ['echo', 'Echo', 'tief'], ['fable', 'Fable', 'erzählend'], ['nova', 'Nova', 'hell'], ['onyx', 'Onyx', 'kräftig'], ['shimmer', 'Shimmer', 'sanft']];
  AS.SPRECHARTEN = [['locker', 'Locker', 'locker und freundlich wie ein guter Kumpel'], ['ruhig', 'Ruhig', 'ruhig, entspannt und warm'], ['motiviert', 'Motiviert', 'motiviert und energiegeladen wie ein Trainer']];
  const TEMPO_TEXT = t => t <= .8 ? 'deutlich langsamer als normal' : t < .95 ? 'etwas langsamer als normal' : t <= 1.05 ? 'in normalem Tempo' : t < 1.2 ? 'etwas schneller als normal' : 'deutlich schneller als normal';
  const EURO_PRO_MINUTE = 0.015 * 0.92; // OpenAI gibt rund 1,5 US-Cent pro Minute an
  function kostenBuchen(text, anbieter) {
    const el = E().stimme.el || {}, min = Math.max(.05, text.split(/\s+/).length / 150);
    const euro = anbieter === 'elevenlabs' ? text.length / 1000 * (+el.preis || 0) : min * EURO_PRO_MINUTE;
    if (!euro) return;
    S.aendern(d => { const b = d.einstellungen.budget, m = AS.zeit.heute().slice(0, 7); if (b.monat !== m) { b.monat = m; b.claude = 0; b.stimme = 0; } b.stimme = +(b.stimme + euro).toFixed(4); }, 'profil');
  }
  let laeuft = null;
  /* ElevenLabs: Stimmen aus dem eigenen Konto laden */
  AS.elStimmenLaden = async function () {
    const el = E().stimme.el; if (!el || !el.key) throw new Error('kein Schlüssel');
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': el.key } });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json(), l = (j.voices || []).map(v => ({ id: v.voice_id, name: v.name, info: [v.labels && v.labels.gender, v.labels && v.labels.accent, v.labels && (v.labels.description || v.labels.use_case)].filter(Boolean).join(' · '), kat: v.category || '' }));
    S.aendern(d => { d.einstellungen.stimme.el.stimmen = l; if (!d.einstellungen.stimme.el.stimme && l[0]) { d.einstellungen.stimme.el.stimme = l[0].id; d.einstellungen.stimme.el.stimmeName = l[0].name; } }, 'still');
    return l;
  };
  AS.sprechenStopp = () => { if (laeuft) { try { laeuft(); } catch (e) { } laeuft = null; } if (window.speechSynthesis) speechSynthesis.cancel(); };
  /* Spricht einen Text. Mit OpenAI-Schlüssel über die echte Stimme, sonst mit der Gerätestimme als Probe.
     rueck: { start(analyser|null), ende(), fehler(text) } */
  AS.sprechen = async function (text, rueck = {}) {
    AS.sprechenStopp();
    const s = E().stimme, el = s.el || {};
    const abspielen = async (blob, anbieter) => {
      const url = URL.createObjectURL(blob), a = new Audio(url);
      let analyser = null;
      try { const ctx = new (window.AudioContext || window.webkitAudioContext)(), q = ctx.createMediaElementSource(a); analyser = ctx.createAnalyser(); analyser.fftSize = 64; q.connect(analyser); analyser.connect(ctx.destination); laeuft = () => { a.pause(); ctx.close(); }; } catch (e) { laeuft = () => a.pause(); }
      a.onended = () => { URL.revokeObjectURL(url); laeuft = null; rueck.ende && rueck.ende(); };
      await a.play(); kostenBuchen(text, anbieter); rueck.start && rueck.start(analyser);
    };
    /* ElevenLabs, wenn gewählt und eingerichtet */
    if (s.anbieter === 'elevenlabs' && el.key && el.stimme) {
      try {
        const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(el.stimme)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': el.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify({ text: text.slice(0, 2500), model_id: el.modell || 'eleven_flash_v2_5', language_code: (el.modell || '').includes('flash') || (el.modell || '').includes('turbo') ? 'de' : undefined, voice_settings: { stability: +el.stabil || 0.45, similarity_boost: 0.8, style: +el.stil || 0.15, use_speaker_boost: true, speed: Math.min(1.2, Math.max(0.7, s.tempo || 1)) } }) });
        if (!r.ok) { const t = r.status === 401 ? 'Der ElevenLabs-Schlüssel stimmt nicht.' : r.status === 429 ? 'ElevenLabs meldet: Limit oder Guthaben aufgebraucht.' : r.status === 422 ? 'ElevenLabs mag die Einstellung nicht (Modell oder Stimme prüfen).' : 'ElevenLabs hat nicht geantwortet (' + r.status + ').'; if (s.key) { rueck.fehler && rueck.fehler(t + ' Ich nehme OpenAI.'); } else { rueck.fehler && rueck.fehler(t); return; } }
        else { await abspielen(await r.blob(), 'elevenlabs'); return; }
      } catch (e) { if (!s.key) { rueck.fehler && rueck.fehler('Keine Verbindung zu ElevenLabs.'); return; } }
    }
    if (s.key) {
      try {
        const r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: s.modell || 'gpt-4o-mini-tts', voice: s.stimme, input: text.slice(0, 1800), instructions: `Sprich Deutsch, ${(AS.SPRECHARTEN.find(x => x[0] === s.art) || AS.SPRECHARTEN[0])[2]}, ${TEMPO_TEXT(s.tempo)}.`, response_format: 'mp3' }) });
        if (!r.ok) { const t = r.status === 401 ? 'Der OpenAI-Schlüssel stimmt nicht.' : r.status === 429 ? 'OpenAI meldet: Limit oder Guthaben aufgebraucht.' : 'OpenAI hat nicht geantwortet (' + r.status + ').'; rueck.fehler && rueck.fehler(t); return; }
        await abspielen(await r.blob(), 'openai');
      } catch (e) { rueck.fehler && rueck.fehler('Keine Verbindung zu OpenAI.'); }
      return;
    }
    if (!window.speechSynthesis) { rueck.fehler && rueck.fehler('Dieses Gerät kann nicht vorlesen.'); return; }
    const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = s.tempo || 1;
    const de = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('de')); if (de) u.voice = de;
    u.onstart = () => rueck.start && rueck.start(null); u.onend = () => rueck.ende && rueck.ende(); u.onerror = () => rueck.ende && rueck.ende();
    speechSynthesis.speak(u);
  };

  /* ---------- Eigene Schriften und Symbole ---------- */
  const geladen = {};
  AS.schriftLaden = function (f) {
    if (!f || geladen[f.id]) return Promise.resolve();
    const url = AS.dateiBild(f.datei); if (!url || !window.FontFace) return Promise.resolve();
    const ff = new FontFace('Eigen-' + f.id, `url(${url})`);
    return ff.load().then(x => { document.fonts.add(x); geladen[f.id] = true; }).catch(() => { });
  };
  AS.eigeneSchriftAnwenden = function () {
    const a = S.d.aussehen, l = S.d.bibliothek.schriften, id = a.schrift.startsWith('eigen:') ? a.schrift.slice(6) : null, f = l.find(x => x.id === id);
    document.body.classList.toggle('kopf-eigen', !!f);
    if (f) { document.documentElement.style.setProperty('--eigen-schrift', `'Eigen-${f.id}'`); AS.schriftLaden(f); }
  };
  AS.dateiSpeichern = function (datei, max = 1.5e6) {
    return new Promise((ok, fehler) => {
      if (datei.size > max) { fehler('gross'); return; }
      const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(localStorage.getItem('alltags-studio-dateien') || '{}'), id = S.id(); d[id] = r.result; localStorage.setItem('alltags-studio-dateien', JSON.stringify(d)); ok(id); } catch (e) { fehler('voll'); } }; r.onerror = () => fehler('lesen'); r.readAsDataURL(datei);
    });
  };
  AS.dateiLoeschen = id => { try { const d = JSON.parse(localStorage.getItem('alltags-studio-dateien') || '{}'); delete d[id]; localStorage.setItem('alltags-studio-dateien', JSON.stringify(d)); } catch (e) { } };

  /* ---------- Mitteilungen (solange die App offen ist; Push kommt mit Supabase) ---------- */
  const timer = [];
  AS.mitteilungSenden = async function (titel, text) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.showNotification(titel, { body: text, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); else new Notification(titel, { body: text, icon: 'icons/icon-192.png' }); return true; } catch (e) { return false; }
  };
  const inRuhe = d => { const m = E().mitteilungen.ruhe; if (!m.an) return false; const h = d.getHours() * 60 + d.getMinutes(), [a, b] = [m.von, m.bis].map(x => +x.slice(0, 2) * 60 + +x.slice(3)); return a > b ? (h >= a || h < b) : (h >= a && h < b); };
  /* Wann soll an eine Aufgabe erinnert werden? Neu: { datum, zeit }, alt: Text wie "morgens" */
  AS.erinnerungZeit = function (a) {
    const e = a.erinnerung; if (!e) return null;
    if (typeof e === 'object') return e.datum && e.zeit ? new Date(e.datum + 'T' + e.zeit) : null;
    if (!a.faellig) return null;
    const alt = { morgens: '08:00', mittags: '12:00', abends: '18:00' }[e];
    if (alt) return new Date(a.faellig + 'T' + alt);
    if (e === '1 Tag vorher') return new Date(AS.zeit.plusTage(a.faellig, -1) + 'T' + (E().mitteilungen.aufgabenZeit || '08:00'));
    return null;
  };
  AS.erinnerungText = function (a) {
    const w = AS.erinnerungZeit(a); if (!w) return typeof a.erinnerung === 'string' ? a.erinnerung : '';
    const iso = AS.zeit.iso(w), t = AS.zeit.tageBis(iso), hm = String(w.getHours()).padStart(2, '0') + ':' + String(w.getMinutes()).padStart(2, '0');
    return (t === 0 ? 'heute' : t === 1 ? 'morgen' : AS.zeit.kurz(iso)) + ' ' + hm;
  };
  AS.mitteilungenPlanen = function () {
    timer.splice(0).forEach(clearTimeout);
    const m = E().mitteilungen, system = m.an && 'Notification' in window && Notification.permission === 'granted', nox = E().figur.an && AS.nox;
    if (!system && !nox) return;
    const jetzt = new Date(), heute = AS.zeit.heute(), plan = (wann, titel, text, ziel = {}, ruheEgal) => { const ms = wann - jetzt; if (ms > 0 && ms < 864e5 && (ruheEgal || !inRuhe(wann))) timer.push(setTimeout(() => { if (!document.hidden && nox) AS.nox.erinnern(Object.assign({ text: titel + '. ' + text }, ziel)); else if (system) AS.mitteilungSenden(titel, text); }, ms)); };
    if (m.termine) S.d.termine.filter(t => t.datum === heute && t.start).forEach(t => { const d = new Date(heute + 'T' + t.start); d.setMinutes(d.getMinutes() - m.vorlauf); plan(d, t.titel, `Um ${t.start} Uhr${m.vorlauf ? `, in ${m.vorlauf} Minuten` : ''}`, { seite: 'kalender' }); });
    if (m.aufgaben) { const offen = S.d.aufgaben.filter(a => !a.erledigt && a.spalte === 'heute').length; if (offen) plan(new Date(heute + 'T' + m.aufgabenZeit), 'Aufgaben für heute', `${offen} Aufgabe${offen > 1 ? 'n' : ''} warten auf dich.`, { seite: 'aufgaben', sel: '[data-spalte="heute"]' }); }
    // Eigene Erinnerungen an Aufgaben: genau zur gewählten Zeit, auch in der Ruhezeit
    S.d.aufgaben.filter(a => !a.erledigt && a.erinnerung).forEach(a => { const w = AS.erinnerungZeit(a); if (w) plan(w, a.titel, 'Deine Erinnerung zur Aufgabe.', { seite: 'aufgaben', sel: `[data-aid="${a.id}"]`, wichtig: true }, true); });
    if (m.geburtstage) S.d.geburtstage.forEach(g => { const n = AS.naechsterGeburtstag(g); if (n.tage === 0 && g.beziehung !== 'Ich') plan(new Date(heute + 'T' + m.aufgabenZeit), `${g.name} hat Geburtstag`, n.alter ? `${g.name} wird heute ${n.alter}.` : 'Vergiss den Glückwunsch nicht.', { seite: 'geburtstage', sel: '.gb-hero', wichtig: true }); });
  };
  let planTimer; AS.mitteilungenBald = () => { clearTimeout(planTimer); planTimer = setTimeout(() => AS.mitteilungenPlanen(), 800); };
  setInterval(() => AS.mitteilungenPlanen && AS.mitteilungenPlanen(), 30 * 60000);

  /* ---------- Tastenkürzel und Wischgesten ---------- */
  AS.KUERZEL = [['Strg + K', 'Suche öffnen'], ['Alt + 1 bis 9', 'Seite aus der Seitenleiste öffnen'], ['Alt + S', 'Studio öffnen'], ['Esc', 'Fenster schließen']];
  document.addEventListener('keydown', e => {
    if (!E().bedienung.kuerzel || !e.altKey || e.ctrlKey || e.metaKey) return;
    const liste = AS.navGefiltert().flatMap(g => g.seiten);
    if (/^[1-9]$/.test(e.key) && liste[+e.key - 1]) { e.preventDefault(); location.hash = '#/' + liste[+e.key - 1][0]; }
    else if (e.key.toLowerCase() === 's') { e.preventDefault(); location.hash = '#/studio'; }
  });
  const TAB_SEITEN = ['heute', 'kalender', 'aufgaben', 'journal'];
  let w = null;
  document.addEventListener('touchstart', e => {
    if (!E().bedienung.wischen || e.touches.length !== 1 || innerWidth > 760) { w = null; return; }
    if (e.target.closest('input,textarea,select,[contenteditable],.pboard,.psp,.pk,.wk,.sl-z,.ik,.ez,.kal-raster,.fenster,.k-filter,.a-filter,[draggable],.rg')) { w = null; return; }
    w = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!w) return; const t = e.changedTouches[0], dx = t.clientX - w.x, dy = t.clientY - w.y, zeit = Date.now() - w.t; w = null;
    if (Math.abs(dx) < 80 || Math.abs(dy) > 50 || zeit > 600) return;
    const i = TAB_SEITEN.indexOf(AS.aktiveSeite); if (i < 0) return;
    const ziel = TAB_SEITEN[i + (dx < 0 ? 1 : -1)]; if (!ziel) return;
    if (navigator.vibrate && E().bedienung.haptik) navigator.vibrate(6);
    location.hash = '#/' + ziel;
  }, { passive: true });
})();
