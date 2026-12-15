/* Fahrgemeinschaft im Alltags-Studio (für „Geld“)
   Liest die geteilte Fahrgemeinschafts-App (eigenes Supabase-Projekt, gleicher öffentlicher Schlüssel wie die App selbst):
   Fahrten, bezahlte Wochen, Einstellungen und Trip-Resets. Tanken bleibt privat in S.d.geld.tanken.
   AS.fg.daten → { trips, weeks, settings, resets } oder null · AS.fg.laden() · AS.fg.ich() → 'a' | 'b'
   AS.fg.woche(montagIso) → { A, B, net, n, offen } · AS.fg.monatGeld(m) → [{ datum, betrag, art:'ein'|'aus', text }]
   AS.fg.resetSpeichern({ datum, km }) schreibt einen Trip-Reset in die geteilte App (Mary sieht ihn). */
(function () {
  const URL = 'https://krovotxiqshtvggjnalm.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtyb3ZvdHhpcXNodHZnZ2puYWxtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5Mzc3MTEsImV4cCI6MjExMjUxMzcxMX0.H_T18omnuv4QC1AY9R8ypbI20D4v5vCmByyTBK4WQ9E';
  const SPEICHER = 'alltags-studio-fg', DAUER = 10 * 60e3;
  const Z = () => AS.zeit;
  let daten = null, laedt = null, fehler = '', fehlZeit = 0;
  try { const x = JSON.parse(localStorage.getItem(SPEICHER)); if (x && x.trips) daten = x; } catch (e) { }
  const kopf = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  const holen = t => fetch(`${URL}/rest/v1/${t}?select=*`, { headers: kopf }).then(r => { if (!r.ok) throw new Error(t); return r.json(); });
  function laden(erzwingen) {
    if (laedt) return laedt;
    if (!erzwingen && daten && Date.now() - daten.zeit < DAUER) return Promise.resolve(daten);
    if (!navigator.onLine || (!erzwingen && Date.now() - fehlZeit < 60e3)) return Promise.resolve(daten);
    laedt = Promise.all(['trips', 'weeks', 'settings', 'resets'].map(t => holen(t).catch(() => t === 'resets' ? [] : Promise.reject(t))))
      .then(([trips, weeks, settings, resets]) => {
        daten = { zeit: Date.now(), trips, weeks, settings: settings.find(s => s.id === 'main') || {}, resets };
        try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch (e) { }
        fehler = ''; window.dispatchEvent(new Event('as-fg')); return daten;
      }).catch(() => { fehler = 'Die Fahrgemeinschaft ist gerade nicht erreichbar.'; fehlZeit = Date.now(); return daten; })
      .finally(() => { laedt = null; });
    return laedt;
  }
  /* Wer bin ich in der App? Einstellung, sonst über den Namen aus dem Profil, sonst „a“ */
  function ich() {
    const e = AS.store.d.einstellungen.fgIch; if (e === 'a' || e === 'b') return e;
    const n = ((AS.store.d.profil || {}).name || '').toLowerCase(), s = (daten && daten.settings) || {};
    if (n && (s.b || '').toLowerCase() === n) return 'b';
    return 'a';
  }
  const name = k => ((daten && daten.settings) || {})[k] || (k === 'a' ? 'Rafa' : 'Mary');
  function wkey(iso) { const d = Z().datum(iso); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const j = d.getFullYear(), w1 = new Date(j, 0, 4); return j + '-W' + String(1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); }
  const montag = iso => { const d = Z().datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z().iso(d); };
  /* Gleiche Rechnung wie die App: (km a × Satz − km b × Satz), bei „halbe-halbe“ durch 2. Positiv: b zahlt an a. */
  function woche(mo) {
    if (!daten) return null; const k = wkey(mo), half = !!daten.settings.half, rate0 = +daten.settings.rate || .2;
    let A = 0, B = 0, mA = 0, mB = 0, n = 0, offen = 0;
    daten.trips.forEach(t => { if (wkey(t.date) !== k) return; if (t.end_km == null) { offen++; return; } const km = Math.round((t.end_km - t.start_km) * 10) / 10, r = +t.rate || rate0; n++; if (t.driver === 'a') { A += km; mA += km * r; } else { B += km; mB += km * r; } });
    const w = daten.weeks.find(x => x.id === k);
    return { k, A: Math.round(A * 10) / 10, B: Math.round(B * 10) / 10, n, offen, net: Math.round((mA - mB) / (half ? 2 : 1) * 100) / 100, bezahlt: !!(w && w.paid && n), w };
  }
  /* Was im Monat wirklich geflossen ist: nur bezahlte Wochen, dem Monat des Montags zugeordnet */
  function monatGeld(m) {
    if (!daten) return []; const me = ich(), aus = [];
    daten.weeks.filter(w => w.paid && w.amount != null && +w.amount > 0).forEach(w => {
      const t = daten.trips.find(x => wkey(x.date) === w.id); if (!t) return; const mo = montag(t.date); if (!mo.startsWith(m)) return;
      const zahle = w.payer === me, ander = name(me === 'a' ? 'b' : 'a');
      aus.push({ datum: mo, betrag: +w.amount, art: zahle ? 'aus' : 'ein', text: `Fahrgemeinschaft KW ${+w.id.slice(6)} ${zahle ? 'an ' + ander : 'von ' + ander}` });
    });
    return aus;
  }
  function meineKm(m) { if (!daten) return 0; const me = ich(); return Math.round(daten.trips.filter(t => t.driver === me && t.end_km != null && t.date.startsWith(m)).reduce((s, t) => s + (t.end_km - t.start_km), 0) * 10) / 10; }
  const meineResets = () => daten ? daten.resets.filter(r => r.who === ich()).sort((a, b) => a.date.localeCompare(b.date)) : [];
  /* Ohne Internet landet der Reset in der Warteschlange und wird später nachgereicht (AS.warteschlange) */
  async function resetSpeichern({ datum, km, direkt }) {
    const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const parken = () => { AS.warteschlange.dazu({ art: 'reset', datum, km }); return 'wartet'; };
    if (!direkt && AS.warteschlange && !navigator.onLine) return parken();
    let r; try { r = await fetch(`${URL}/rest/v1/resets`, { method: 'POST', headers: { ...kopf, 'content-type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ id, date: datum, who: ich(), km: km == null || !isFinite(km) ? null : Math.round(km * 10) / 10, note: '', dev: 'studio' }) }); }
    catch (e) { if (!direkt && AS.warteschlange) return parken(); throw new Error('Keine Verbindung zur Fahrgemeinschaft.'); }
    if (!r.ok) throw new Error('Der Trip-Reset ließ sich nicht speichern. Internet da?');
    await laden(true); return id;
  }
  AS.fg = { get daten() { return daten; }, get fehler() { return fehler; }, laden, ich, name, woche, montag, monatGeld, meineKm, meineResets, resetSpeichern, wkey };
})();
