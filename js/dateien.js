/* Dateien (Hintergründe, Fotos, Schriften, Dokumente)
   Liegen auf dem Gerät in IndexedDB (viel mehr Platz als die 5 MB im Browser-Speicher)
   und, wenn du angemeldet bist, in deinem Supabase-Speicher. Fehlt eine Datei auf einem Gerät,
   wird sie automatisch aus der Cloud geholt. */
(function () {
  const ALT = 'alltags-studio-dateien', HOCH = 'alltags-studio-dateien-hoch', DB = 'alltags-studio', STORE = 'dateien';
  let speicher = {}, bereit = false, idb = null;
  const hochgeladen = new Set((() => { try { return JSON.parse(localStorage.getItem(HOCH) || '[]'); } catch (e) { return []; } })());
  const merkeHoch = () => { try { localStorage.setItem(HOCH, JSON.stringify([...hochgeladen])); } catch (e) { } };
  const laden = new Set(), fehlt = new Set();

  function oeffnen() {
    return new Promise((ok, f) => { if (!('indexedDB' in window)) return f('kein idb'); const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = () => f(r.error); });
  }
  const tx = (art, fn) => new Promise((ok, f) => { if (!idb) return ok(null); const t = idb.transaction(STORE, art), s = t.objectStore(STORE), r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => f(t.error); });
  const lsSchreiben = () => { try { localStorage.setItem(ALT, JSON.stringify(speicher)); } catch (e) { } };
  const idbSetzen = (id, url) => idb ? tx('readwrite', s => s.put(url, id)).catch(() => { }) : Promise.resolve(lsSchreiben());
  const idbWeg = id => idb ? tx('readwrite', s => s.delete(id)).catch(() => { }) : Promise.resolve(lsSchreiben());

  let neuZeichnen = null;
  const melden = () => { clearTimeout(neuZeichnen); neuZeichnen = setTimeout(() => AS.store.melden('alles'), 250); };

  /* ---------- Cloud ---------- */
  const sb = () => AS.sync && AS.sync.verbunden() ? AS.sync.client() : null;
  const pfad = id => AS.sync.status.nutzer.id + '/' + id;
  function blobAus(url) { const [kopf, daten] = url.split(','), typ = (kopf.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream', bin = atob(daten), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: typ }); }
  const urlAus = blob => new Promise((ok, f) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = f; r.readAsDataURL(blob); });
  async function hochladen(id) {
    const c = sb(), url = speicher[id]; if (!c || !url || hochgeladen.has(id)) return;
    const { error } = await c.storage.from('dateien').upload(pfad(id), blobAus(url), { upsert: true, contentType: blobAus(url).type });
    if (!error) { hochgeladen.add(id); merkeHoch(); }
  }
  async function holen(id) {
    const c = sb(); if (!c || laden.has(id) || fehlt.has(id)) return; laden.add(id);
    try {
      const { data, error } = await c.storage.from('dateien').download(pfad(id));
      if (error || !data) { fehlt.add(id); return; }
      const url = await urlAus(data); speicher[id] = url; hochgeladen.add(id); merkeHoch(); await idbSetzen(id, url); melden();
    } catch (e) { fehlt.add(id); } finally { laden.delete(id); }
  }
  async function allesHochladen() { for (const id of Object.keys(speicher)) if (!hochgeladen.has(id)) { try { await hochladen(id); } catch (e) { } } }

  /* ---------- Öffentliche Schnittstelle ---------- */
  // Kopie aller Dateien; wer eine fehlende Datei anfragt, löst das Holen aus der Cloud aus
  function alle() {
    return new Proxy(Object.assign({}, speicher), { get(t, k) { if (typeof k === 'string' && !(k in t) && /^[a-z0-9]{6,}$/i.test(k)) holen(k); return t[k]; } });
  }
  // Nimmt ein (geändertes) Objekt aus alle() entgegen und übernimmt Neues und Gelöschtes
  function alleSchreiben(d) {
    const neu = Object.assign({}, d);
    for (const [id, url] of Object.entries(neu)) if (speicher[id] !== url) setzen(id, url);
    for (const id of Object.keys(speicher)) if (!(id in neu)) loeschen(id);
  }
  function setzen(id, url) { speicher[id] = url; hochgeladen.delete(id); idbSetzen(id, url); hochladen(id).catch(() => { }); return true; }
  function loeschen(id) {
    delete speicher[id]; idbWeg(id);
    const c = sb(); if (c && hochgeladen.has(id)) c.storage.from('dateien').remove([pfad(id)]).catch(() => { });
    hochgeladen.delete(id); merkeHoch();
  }
  function bild(id) { if (!id) return null; if (speicher[id]) return speicher[id]; if (bereit) holen(id); return null; }
  const groesse = () => Object.values(speicher).reduce((s, u) => s + u.length * .75, 0);

  AS.dateien = { alle, alleSchreiben, setzen, loeschen, bild, groesse, get bereit() { return bereit; }, allesHochladen, anzahl: () => Object.keys(speicher).length, hochgeladenAnzahl: () => Object.keys(speicher).filter(id => hochgeladen.has(id)).length };

  /* Start: IndexedDB laden, alte Dateien aus dem Browser-Speicher umziehen */
  (async () => {
    try {
      idb = await oeffnen();
      const alle = await new Promise((ok, f) => { const t = idb.transaction(STORE, 'readonly'), s = t.objectStore(STORE), erg = {}, c = s.openCursor(); c.onsuccess = () => { const x = c.result; if (x) { erg[x.key] = x.value; x.continue(); } else ok(erg); }; c.onerror = () => f(c.error); });
      Object.assign(speicher, alle);
      let alt = null; try { alt = JSON.parse(localStorage.getItem(ALT) || 'null'); } catch (e) { }
      if (alt && typeof alt === 'object') { for (const [id, url] of Object.entries(alt)) { speicher[id] = url; await idbSetzen(id, url); } localStorage.removeItem(ALT); }
    } catch (e) { // ohne IndexedDB weiter wie bisher im Browser-Speicher
      try { Object.assign(speicher, JSON.parse(localStorage.getItem(ALT) || '{}')); } catch (x) { }
    }
    bereit = true; melden();
    if (AS.sync) { AS.sync.an(st => { if (st.status === 'ok') { fehlt.clear(); allesHochladen(); } }); if (AS.sync.verbunden()) allesHochladen(); }
  })();
})();
