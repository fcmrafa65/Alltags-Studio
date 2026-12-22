/* Sync über Supabase
   Jeder Eintrag (Termin, Aufgabe, Journaltag …) ist eine eigene Zeile. So können zwei Geräte
   gleichzeitig Verschiedenes ändern, ohne sich zu überschreiben. Gelöschtes wird als gelöscht
   markiert, damit die anderen Geräte es auch entfernen. API-Schlüssel laufen nie über den Sync (siehe ki.js). */
(function () {
  const S = AS.store;
  const CFG = 'alltags-studio-supabase', BASIS = 'alltags-studio-sync-basis';
  const NUR_GERAET = ['version'];                                       // wird nie hochgeladen
  const GEHEIM = [['einstellungen', 'claude', 'key'], ['einstellungen', 'stimme', 'key'], ['einstellungen', 'stimme', 'el', 'key']];
  const DATUMS_LISTEN = ['journal'];                                    // Objekte mit Datum als Schlüssel
  const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  // Rafas Projekt. Der Publishable Key ist öffentlich gedacht, die Daten schützt die Anmeldung (Row Level Security).
  const STANDARD = { url: 'https://usiydbmxzqifdwbchiwb.supabase.co', key: 'sb_publishable_rGdnmbvne4fqQZxfDjtjsw_xohjFiQe' };
  const gespeichert = lies(CFG, null);
  const st = { cfg: gespeichert && gespeichert.url ? gespeichert : STANDARD, client: null, nutzer: null, kanal: null, basis: (b => b.v === 2 ? b : { v: 2, pfade: {}, seit: null, nutzer: b.nutzer || null })(lies(BASIS, { v: 2, pfade: {}, seit: null, nutzer: null })), status: 'aus', fehler: '', zuletzt: null, timer: null, laeuft: false, nochmal: false, geraet: lies('alltags-studio-geraet', null) };
  if (!st.geraet) { st.geraet = 'g' + Math.random().toString(36).slice(2, 10); schreib('alltags-studio-geraet', st.geraet); }
  const hoerer = [];
  function melden(status, fehler) { st.status = status; if (fehler !== undefined) st.fehler = fehler; hoerer.forEach(f => { try { f(st); } catch (e) { } }); }

  /* Gleiche Daten sollen gleich aussehen, egal in welcher Reihenfolge die Datenbank die Felder speichert */
  function stabil(v) { if (Array.isArray(v)) return '[' + v.map(stabil).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stabil(v[k])).join(',') + '}'; return JSON.stringify(v === undefined ? null : v); }
  // Kurzer Fingerabdruck statt kompletter Kopie, damit der Abgleich kaum Platz braucht
  function fp(t) { if (t == null) return null; let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '.' + t.length.toString(36); }
  /* ---------- Daten in Zeilen zerlegen und wieder zusammensetzen ---------- */
  const istListeMitId = v => Array.isArray(v) && v.every(x => x && typeof x === 'object' && 'id' in x); // leere Listen auch, damit nie ein ganzer Wert die Liste überschreibt
  const istObjekt = v => v && typeof v === 'object' && !Array.isArray(v);
  function ohneGeheimes(d) {
    const k = JSON.parse(JSON.stringify(d));
    GEHEIM.forEach(pfad => { let o = k; for (let i = 0; i < pfad.length - 1; i++) { o = o && o[pfad[i]]; } if (o && pfad[pfad.length - 1] in o) delete o[pfad[pfad.length - 1]]; });
    return k;
  }
  function zerlegen(d) {
    const z = {}, k = ohneGeheimes(d);
    const liste = (p, arr) => { arr.forEach(x => { z[p + '/' + x.id] = stabil(x); }); z[p + '/#'] = stabil(arr.map(x => x.id)); };
    for (const [a, v] of Object.entries(k)) {
      if (NUR_GERAET.includes(a)) continue;
      if (DATUMS_LISTEN.includes(a) && istObjekt(v)) { for (const [t, w] of Object.entries(v)) z[a + '/' + t] = stabil(w); z[a + '/#'] = '"datum"'; continue; }
      if (istListeMitId(v)) { liste(a, v); continue; }
      if (istObjekt(v) && a !== 'einstellungen' && a !== 'aussehen') {
        for (const [b, w] of Object.entries(v)) { if (istListeMitId(w)) liste(a + '.' + b, w); else z[a + '.' + b] = stabil(w); }
        continue;
      }
      if (a === 'einstellungen' && istObjekt(v)) { for (const [b, w] of Object.entries(v)) z['einstellungen.' + b] = stabil(w); continue; }
      z[a] = stabil(v);
    }
    return z;
  }
  /* Behälter zu einem Pfad holen, z. B. "essen.rezepte" -> d.essen.rezepte */
  function behaelter(d, teil, anlegen, alsListe) {
    const [a, b] = teil.split('.');
    if (!b) { if (anlegen && d[a] === undefined) d[a] = alsListe ? [] : {}; return { o: d, k: a }; }
    if (anlegen && !istObjekt(d[a])) d[a] = {};
    if (anlegen && d[a][b] === undefined) d[a][b] = alsListe ? [] : {};
    return { o: d[a], k: b };
  }
  function anwenden(d, pfad, wertText, geloescht) {
    const schraeg = pfad.indexOf('/');
    if (schraeg < 0) { // ganzer Wert
      if (geloescht) return;
      const wert = JSON.parse(wertText), c = behaelter(d, pfad, true);
      if (pfad.startsWith('einstellungen.') && istObjekt(wert) && istObjekt(c.o[c.k])) { // Schlüssel des Geräts behalten
        const alt = c.o[c.k]; c.o[c.k] = wert;
        if (alt.key && pfad === 'einstellungen.claude') wert.key = alt.key;
        if (pfad === 'einstellungen.stimme') { wert.key = alt.key || ''; if (istObjekt(wert.el)) wert.el.key = (alt.el && alt.el.key) || ''; }
      } else c.o[c.k] = wert;
      return;
    }
    const teil = pfad.slice(0, schraeg), id = pfad.slice(schraeg + 1);
    if (DATUMS_LISTEN.includes(teil)) {
      if (id === '#') return;
      const c = behaelter(d, teil, true); if (geloescht) delete c.o[c.k][id]; else c.o[c.k][id] = JSON.parse(wertText); return;
    }
    const c = behaelter(d, teil, true, true); if (!Array.isArray(c.o[c.k])) c.o[c.k] = [];
    const arr = c.o[c.k];
    if (id === '#') { // Reihenfolge
      if (geloescht) return;
      const ordnung = JSON.parse(wertText), pos = new Map(ordnung.map((x, i) => [String(x), i]));
      arr.sort((x, y) => (pos.has(String(x.id)) ? pos.get(String(x.id)) : 1e6) - (pos.has(String(y.id)) ? pos.get(String(y.id)) : 1e6));
      return;
    }
    const i = arr.findIndex(x => String(x.id) === id);
    if (geloescht) { if (i >= 0) arr.splice(i, 1); return; }
    const wert = JSON.parse(wertText);
    if (i >= 0) arr[i] = wert; else arr.push(wert);
  }

  /* ---------- Verbindung ---------- */
  // v0.46.1: Die Supabase-Bibliothek (rund 60 KB) lädt erst nach dem ersten Bild der App, damit Heute schneller da ist.
  // Gebaut liegt sie in AS.SUPABASE_DATEI (js/seiten/supabase.js); in index.dev.html ist sie direkt eingebunden.
  let libVersprechen = null;
  AS.supabaseLaden = () => libVersprechen || (libVersprechen = new Promise((ok, f) => {
    if (window.supabase) return ok(window.supabase);
    const s = document.createElement('script'); s.src = AS.SUPABASE_DATEI || 'js/lib/supabase.js'; s.async = true;
    s.onload = () => window.supabase ? ok(window.supabase) : f(new Error('Supabase fehlt'));
    s.onerror = () => { libVersprechen = null; f(new Error('Supabase konnte nicht geladen werden')); };
    document.head.appendChild(s);
  }));
  function client() {
    if (st.client) return st.client;
    if (!st.cfg.url || !st.cfg.key || !window.supabase) return null;
    try { st.client = window.supabase.createClient(st.cfg.url.trim().replace(/\/+$/, ''), st.cfg.key.trim(), { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'alltags-studio-auth' } }); }
    catch (e) { melden('fehler', 'Die Projekt-Adresse oder der Schlüssel stimmt nicht.'); return null; }
    st.client.auth.onAuthStateChange((ev, sitzung) => {
      const neu = sitzung && sitzung.user ? sitzung.user : null, vorher = st.nutzer && st.nutzer.id;
      st.nutzer = neu;
      if (neu && neu.id !== vorher) { if (st.basis.nutzer !== neu.id) { st.basis = { v: 2, pfade: {}, seit: null, nutzer: neu.id }; schreib(BASIS, st.basis); } live(); bald(50); }
      if (!neu) { if (st.kanal) { st.client.removeChannel(st.kanal); st.kanal = null; } melden('abgemeldet'); }
    });
    return st.client;
  }

  /* ---------- Abgleich: erst holen, dann eigene Änderungen hochladen ---------- */
  async function abgleichen() {
    const c = client(); if (!c || !st.nutzer) return;
    if (!navigator.onLine) { st.wartend = wartendZaehlen(); melden('offline'); return; }
    if (st.laeuft) { st.nochmal = true; return; }
    st.laeuft = true; melden('laeuft', '');
    try {
      // 1. Holen, was sich seit dem letzten Mal geändert hat
      let q = c.from('sync').select('pfad,wert,geloescht,geaendert_am,geraet').order('geaendert_am', { ascending: true }).limit(5000);
      if (st.basis.seit) q = q.gt('geaendert_am', st.basis.seit);
      const { data: zeilen, error: f1 } = await q; if (f1) throw f1;
      const lokal = zerlegen(S.d), aenderungen = [];
      (zeilen || []).forEach(r => {
        const wertText = r.geloescht ? null : stabil(r.wert);
        const lokalGeaendert = fp(lokal[r.pfad]) !== (st.basis.pfade[r.pfad] || null) && st.basis.seit; // beim ersten Abgleich gewinnt das Konto
        if (!lokalGeaendert && (lokal[r.pfad] || null) !== wertText) aenderungen.push([r.pfad, wertText, r.geloescht]);
        if (r.geloescht) delete st.basis.pfade[r.pfad]; else st.basis.pfade[r.pfad] = fp(wertText);
        if (!st.basis.seit || r.geaendert_am > st.basis.seit) st.basis.seit = r.geaendert_am;
      });
      if (aenderungen.length) {
        S.vonAussen(d => aenderungen.sort((a, b) => (a[0].endsWith('/#') ? 1 : 0) - (b[0].endsWith('/#') ? 1 : 0)).forEach(([p, w, g]) => anwenden(d, p, w, g)));
        // Was gerade vom Konto kam, gilt als abgeglichen, auch wenn die App beim Übernehmen Standardwerte ergänzt hat.
        // Sonst schicken sich zwei Geräte (z. B. mit unterschiedlicher App-Version) dieselbe Einstellung endlos hin und her.
        const nachher = zerlegen(S.d);
        aenderungen.forEach(([p, , g]) => { if (g || !(p in nachher)) delete st.basis.pfade[p]; else st.basis.pfade[p] = fp(nachher[p]); });
      }
      // 2. Eigene Änderungen hochladen
      const jetzt = zerlegen(S.d), hoch = [];
      for (const [p, w] of Object.entries(jetzt)) if (st.basis.pfade[p] !== fp(w)) hoch.push({ user_id: st.nutzer.id, pfad: p, wert: JSON.parse(w), geloescht: false, geraet: st.geraet });
      for (const p of Object.keys(st.basis.pfade)) if (!(p in jetzt) && p.includes('/')) hoch.push({ user_id: st.nutzer.id, pfad: p, wert: null, geloescht: true, geraet: st.geraet });
      for (let i = 0; i < hoch.length; i += 400) {
        const teil = hoch.slice(i, i + 400);
        const { data, error } = await c.from('sync').upsert(teil, { onConflict: 'user_id,pfad' }).select('pfad,geaendert_am'); if (error) throw error;
        teil.forEach(r => { if (r.geloescht) delete st.basis.pfade[r.pfad]; else st.basis.pfade[r.pfad] = fp(jetzt[r.pfad]); });
        (data || []).forEach(r => { if (!st.basis.seit || r.geaendert_am > st.basis.seit) st.basis.seit = r.geaendert_am; });
      }
      schreib(BASIS, st.basis); st.zuletzt = new Date(); st.wartend = 0; st.ungespeichert = false; melden('ok', '');
    } catch (e) {
      const m = String(e && (e.message || e.code) || e);
      melden('fehler', /relation|does not exist|42P01/.test(m) ? 'Die Tabelle „sync“ fehlt noch. Führ das SQL im Supabase-Editor aus.' : /JWT|401|auth/i.test(m) ? 'Anmeldung abgelaufen. Bitte neu anmelden.' : /Failed to fetch|NetworkError/i.test(m) ? 'Keine Verbindung zu Supabase.' : m);
    } finally {
      st.laeuft = false; if (st.nochmal) { st.nochmal = false; bald(300); }
    }
  }
  function bald(ms = 1500) { clearTimeout(st.timer); st.timer = setTimeout(abgleichen, ms); }
  /* Wie viele Einträge warten noch aufs Hochladen (für die Anzeige, offline als Warteschlange) */
  function wartendZaehlen() {
    if (!st.nutzer) return 0;
    const jetzt = zerlegen(S.d); let n = 0;
    for (const [p, w] of Object.entries(jetzt)) if (!p.endsWith('/#') && st.basis.pfade[p] !== fp(w)) n++;
    for (const p of Object.keys(st.basis.pfade)) if (!(p in jetzt) && p.includes('/') && !p.endsWith('/#')) n++;
    return n;
  }

  /* Live: Änderungen anderer Geräte kommen sofort rein */
  function live() {
    const c = client(); if (!c || !st.nutzer || st.kanal) return;
    st.kanal = c.channel('sync-' + st.nutzer.id).on('postgres_changes', { event: '*', schema: 'public', table: 'sync', filter: 'user_id=eq.' + st.nutzer.id }, p => {
      const r = p.new; if (!r || r.geraet === st.geraet) return;
      bald(250);
    }).subscribe(zustand => {
      st.live = zustand === 'SUBSCRIBED';
      // Verbindung weg (Handy im Standby, WLAN-Wechsel): neu aufbauen und einmal abgleichen
      if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(zustand) && st.nutzer) {
        clearTimeout(st.neuVerbinden);
        st.neuVerbinden = setTimeout(() => { if (st.kanal) { try { c.removeChannel(st.kanal); } catch (e) { } st.kanal = null; } if (navigator.onLine && st.nutzer) { live(); bald(200); } }, 3000);
      }
    });
  }

  /* Store meldet jede Änderung: kurz warten, dann hochladen */
  S.sync = () => { if (!st.nutzer) return; st.ungespeichert = true; if (!navigator.onLine) { st.wartend = wartendZaehlen(); melden('offline'); return; } if (st.status !== 'laeuft') melden('wartet'); bald(600); };
  addEventListener('online', () => { if (st.nutzer && !st.kanal) live(); bald(200); });
  addEventListener('offline', () => { st.wartend = wartendZaehlen(); melden('offline'); });
  addEventListener('focus', () => bald(200));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) bald(200); else if (st.ungespeichert) abgleichen(); });
  addEventListener('pagehide', () => { if (st.ungespeichert) abgleichen(); });
  // Sicherheitsnetz, falls die Live-Verbindung still abbricht: jede Minute abgleichen, solange die App sichtbar ist
  setInterval(() => { if (st.nutzer && !document.hidden && navigator.onLine && !st.laeuft) abgleichen(); }, 60000);

  AS.sync = {
    get status() { return st; },
    an(fn) { hoerer.push(fn); },
    einrichten(url, key) {
      st.cfg = { url: (url || '').trim(), key: (key || '').trim() }; schreib(CFG, st.cfg);
      if (st.kanal && st.client) { try { st.client.removeChannel(st.kanal); } catch (e) { } } st.kanal = null; st.client = null; st.nutzer = null;
      if (!window.supabase) { AS.supabaseLaden().then(() => { const c = client(); if (c) c.auth.getSession().then(({ data }) => { if (!data.session) melden('abgemeldet'); }); }).catch(() => melden('offline')); return !!(st.cfg.url && st.cfg.key); }
      const c = client(); if (c) c.auth.getSession().then(({ data }) => { if (!data.session) melden('abgemeldet'); });
      return !!c;
    },
    async anmelden(mail, pw) { await AS.supabaseLaden().catch(() => { }); const c = client(); if (!c) throw new Error('Erst Projekt-Adresse und Schlüssel eintragen.'); const { error } = await c.auth.signInWithPassword({ email: mail.trim(), password: pw }); if (error) throw new Error(/Invalid login/i.test(error.message) ? 'E-Mail oder Passwort stimmt nicht.' : /not confirmed/i.test(error.message) ? 'Bitte erst die Bestätigungs-Mail öffnen.' : error.message); },
    async registrieren(mail, pw) { await AS.supabaseLaden().catch(() => { }); const c = client(); if (!c) throw new Error('Erst Projekt-Adresse und Schlüssel eintragen.'); const { data, error } = await c.auth.signUp({ email: mail.trim(), password: pw, options: { emailRedirectTo: location.origin + location.pathname } }); if (error) throw new Error(/at least/i.test(error.message) ? 'Das Passwort braucht mindestens 6 Zeichen.' : error.message); return !data.session; },
    async abmelden() { const c = client(); if (c) await c.auth.signOut(); },
    jetzt: () => abgleichen(),
    wartend: () => wartendZaehlen(),
    verbunden: () => !!st.nutzer,
    client: () => client(),
    _zerlegen: zerlegen, _anwenden: anwenden
  };
  // Start: gespeicherte Sitzung wieder aufnehmen, sobald die Bibliothek da ist (nach dem ersten Bild, im Leerlauf)
  const starten = () => AS.supabaseLaden().then(() => { const c = client(); if (c) c.auth.getSession().then(({ data }) => { if (!data.session) melden('abgemeldet'); }); }).catch(() => melden('offline'));
  if (window.supabase) setTimeout(starten, 0);
  else { const spaeter = () => ('requestIdleCallback' in window ? requestIdleCallback(starten, { timeout: 1200 }) : setTimeout(starten, 300)); if (document.readyState === 'complete') spaeter(); else addEventListener('load', spaeter, { once: true }); }
})();
