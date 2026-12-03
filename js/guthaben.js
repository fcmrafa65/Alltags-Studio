/* Guthaben für Claude und OpenAI: zwei getrennte Töpfe in Euro.
   Mit Konto zählt der Server die echten Kosten aus jeder Antwort (Tabelle ki_verbrauch), alle Geräte zusammen.
   Mit Schlüssel nur auf diesem Gerät rechnet die App selbst und zählt hier mit. */
(function () {
  const S = AS.store, E = () => S.d.einstellungen;
  const CACHE = 'alltags-studio-verbrauch', NAMEN = { claude: 'Claude', openai: 'OpenAI' };
  let server = { claude: { eur: 0, anzahl: 0 }, openai: { eur: 0, anzahl: 0 }, kurs: 0.86, am: 0, schluessel: '' };
  try { server = { ...server, ...JSON.parse(localStorage.getItem(CACHE) || '{}') }; } catch (e) { }
  const hoerer = new Set();
  const melden = () => { hoerer.forEach(f => { try { f(); } catch (e) { } }); AS.store.melden('guthaben-still'); };

  const topf = a => E().guthaben[a];
  const kurs = () => server.kurs || 0.86;
  // Seit-Zeitpunkte als Schlüssel: ändert sich einer (neu aufgeladen), gilt der alte Serverstand nicht mehr
  const seitSchluessel = () => topf('claude').seit + '|' + topf('openai').seit;

  function betragEuro(a) { const t = topf(a); return t.waehrung === '$' ? t.betrag * kurs() : t.betrag; }
  function verbrauchtEuro(a) {
    const t = topf(a), vomServer = server.schluessel === seitSchluessel() ? (server[a] || {}).eur || 0 : 0;
    return vomServer + (t.lokalUsd || 0) * kurs();
  }
  function stand(a) {
    const betrag = betragEuro(a), verbraucht = verbrauchtEuro(a), rest = Math.max(0, betrag - verbraucht);
    return { name: NAMEN[a], betrag, verbraucht, rest, anteil: betrag > 0 ? rest / betrag : 0, leer: betrag > 0 && rest <= 0.0005, anzahl: (server[a] || {}).anzahl || 0 };
  }
  const leer = a => stand(a).leer;

  let laedt = null;
  async function laden() {
    if (!(AS.sync && AS.sync.verbunden()) || !AS.ki || !AS.ki.rufen) return server;
    if (laedt) return laedt;
    laedt = (async () => {
      try {
        const sk = seitSchluessel(), q = '&seit_claude=' + encodeURIComponent(topf('claude').seit) + '&seit_openai=' + encodeURIComponent(topf('openai').seit);
        const r = await AS.ki.rufen('verbrauch', {}, q);
        if (r.ok) { const j = await r.json(); server = { claude: j.claude, openai: j.openai, kurs: j.kurs || server.kurs, am: Date.now(), schluessel: sk }; localStorage.setItem(CACHE, JSON.stringify(server)); melden(); }
      } catch (e) { }
      laedt = null; return server;
    })();
    return laedt;
  }
  /* Nach einer Anfrage: mit Schlüssel auf dem Server neu laden, sonst lokal mitzählen (Kosten in US-Dollar) */
  function nachAnfrage(a, usd) {
    if (AS.ki.aufServer(a)) { setTimeout(laden, 400); return; }
    if (!(usd > 0)) return;
    S.aendern(d => { const t = d.einstellungen.guthaben[a]; t.lokalUsd = +((t.lokalUsd || 0) + usd).toFixed(6); }, 'profil');
  }
  /* Neu aufgeladen oder Stand aus der Konsole übernommen: ab jetzt neu zählen */
  function setzen(a, betrag, waehrung) {
    S.aendern(d => { const t = d.einstellungen.guthaben[a]; t.betrag = Math.max(0, +betrag || 0); t.waehrung = waehrung === '$' ? '$' : '€'; t.seit = new Date().toISOString(); t.lokalUsd = 0; }, 'profil');
    server[a] = { eur: 0, anzahl: 0 }; server.schluessel = seitSchluessel(); localStorage.setItem(CACHE, JSON.stringify(server)); melden();
    setTimeout(laden, 300);
  }
  const euro = n => (n < 0.995 && n > 0 ? n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + ' €';

  AS.guthaben = { stand, leer, laden, nachAnfrage, setzen, euro, kurs, an: f => { hoerer.add(f); return () => hoerer.delete(f); } };

  // Beim Start, nach der Anmeldung und alle fünf Minuten den Serverstand holen
  if (AS.sync) AS.sync.an(st => { if (st.status === 'ok') laden(); });
  setInterval(() => { if (!document.hidden) laden(); }, 5 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - server.am > 60e3) laden(); });
})();
