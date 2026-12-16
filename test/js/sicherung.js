/* Wöchentliche Sicherung
   Einmal pro Woche legt die App automatisch eine Kopie aller Daten an:
   mit Konto in deinem Supabase-Speicher (die letzten 8 Wochen), ohne Konto auf diesem Gerät (die letzten 2).
   Im Studio unter „Daten“ kannst du sie ansehen, herunterladen oder wiederherstellen. */
(function () {
  const S = AS.store, LOKAL = 'alltags-studio-sicherungen', ZULETZT = 'alltags-studio-sicherung-am';
  const WOCHE = 7 * 864e5, BEHALTEN = 8;
  const sb = () => AS.sync && AS.sync.verbunden() ? AS.sync.client() : null;
  const lokalLesen = () => { try { return JSON.parse(localStorage.getItem(LOKAL) || '[]'); } catch (e) { return []; } };
  const geraet = () => AS.geraet ? AS.geraet() : '';

  async function anlegen(grund) {
    const daten = JSON.parse(S.exportieren()), text = JSON.stringify(daten), c = sb();
    if (c) {
      const { error } = await c.from('sicherungen').insert({ daten, groesse: text.length, geraet: geraet() + (grund ? ' · ' + grund : '') });
      if (error) throw error;
      // Alte aufräumen
      const { data } = await c.from('sicherungen').select('id').order('erstellt', { ascending: false }).range(BEHALTEN, BEHALTEN + 50);
      if (data && data.length) await c.from('sicherungen').delete().in('id', data.map(x => x.id));
    } else {
      const l = lokalLesen(); l.unshift({ id: S.id(), erstellt: new Date().toISOString(), groesse: text.length, geraet: geraet(), daten });
      try { localStorage.setItem(LOKAL, JSON.stringify(l.slice(0, 2))); } catch (e) { localStorage.setItem(LOKAL, JSON.stringify(l.slice(0, 1))); }
    }
    localStorage.setItem(ZULETZT, String(Date.now()));
    return true;
  }
  async function liste() {
    const c = sb();
    if (c) { const { data, error } = await c.from('sicherungen').select('id,erstellt,groesse,geraet').order('erstellt', { ascending: false }).limit(BEHALTEN); if (error) throw error; return (data || []).map(x => ({ ...x, ort: 'cloud' })); }
    return lokalLesen().map(({ daten, ...x }) => ({ ...x, ort: 'geraet' }));
  }
  async function holen(id) {
    const c = sb();
    if (c) { const { data, error } = await c.from('sicherungen').select('daten').eq('id', id).single(); if (error) throw error; return data.daten; }
    const x = lokalLesen().find(y => y.id === id); return x && x.daten;
  }
  async function pruefen() {
    const z = +localStorage.getItem(ZULETZT) || 0;
    if (Date.now() - z < WOCHE) return;
    const c = sb();
    if (c) { try { const { data } = await c.from('sicherungen').select('erstellt').order('erstellt', { ascending: false }).limit(1); if (data && data[0] && Date.now() - new Date(data[0].erstellt) < WOCHE) { localStorage.setItem(ZULETZT, String(new Date(data[0].erstellt).getTime())); return; } } catch (e) { return; } }
    // Erst sichern, wenn wirklich Daten da sind
    const d = S.d; if (!d.termine.length && !d.aufgaben.length && !Object.keys(d.journal).length) return;
    try { await anlegen('automatisch'); } catch (e) { if (AS.fehlerMelden) AS.fehlerMelden(e, 'Wöchentliche Sicherung', true); }
  }
  AS.sicherung = { anlegen, liste, holen, pruefen, zuletzt: () => +localStorage.getItem(ZULETZT) || 0 };
  setTimeout(pruefen, 20000);
  if (AS.sync) AS.sync.an(st => { if (st.status === 'ok') setTimeout(pruefen, 8000); });
})();
