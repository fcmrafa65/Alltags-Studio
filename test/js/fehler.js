/* Verständliche Fehleranzeige
   Geht irgendwo etwas schief, zeigt die App einen kurzen Hinweis in normaler Sprache statt still zu scheitern.
   Die letzten Fehler stehen im Studio unter „Daten“, damit du sie mir zeigen kannst. Läuft als Erstes. */
(function () {
  window.AS = window.AS || {};
  const SCHLUESSEL = 'alltags-studio-fehler';
  let letzterHinweis = 0;
  const lesen = () => { try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || '[]'); } catch (e) { return []; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Technische Meldung → Satz, den man versteht */
  function verstaendlich(roh) {
    const m = String(roh || '');
    if (/Failed to fetch|NetworkError|Load failed|network|ERR_INTERNET|offline/i.test(m)) return 'Keine Verbindung zum Internet oder der Server antwortet gerade nicht.';
    if (/QuotaExceeded|quota/i.test(m)) return 'Der Speicher auf diesem Gerät ist voll.';
    if (/401|JWT|unauthori|not logged|Nicht angemeldet/i.test(m)) return 'Du bist nicht mehr angemeldet. Melde dich im Studio neu an.';
    if (/429|rate limit|overloaded/i.test(m)) return 'Der Dienst ist gerade überlastet. Probier es gleich noch mal.';
    if (/5\d\d|Internal Server/i.test(m)) return 'Der Server hatte einen Fehler. Probier es gleich noch mal.';
    if (/is not a function|undefined|null|Cannot read/i.test(m)) return 'Ein Teil der App hat sich verschluckt.';
    return m.slice(0, 120) || 'Unbekannter Fehler.';
  }
  function zeigen(text) {
    if (Date.now() - letzterHinweis < 8000) return; letzterHinweis = Date.now();
    if (AS.hinweis) AS.hinweis(`${esc(text)} Deine Daten sind sicher.`, 'Details', () => { location.hash = '#/studio'; setTimeout(() => { const d = document.querySelector('.fehler-k'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }, 600); });
  }
  AS.fehlerMelden = function (e, wo, still) {
    const roh = (e && (e.message || e.reason && e.reason.message || e.reason)) || String(e || '');
    if (/ResizeObserver loop|Script error\.?$|AbortError|The user aborted|Share canceled|NotAllowedError: The request is not allowed/i.test(roh)) return;
    const eintrag = { am: new Date().toISOString(), wo: wo || '', text: verstaendlich(roh), roh: String(roh).slice(0, 300), stelle: e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' | ').slice(0, 300) : '' };
    try { const l = lesen(); l.push(eintrag); localStorage.setItem(SCHLUESSEL, JSON.stringify(l.slice(-20))); } catch (x) { }
    if (!still) zeigen((wo ? wo + ': ' : '') + eintrag.text);
    return eintrag;
  };
  AS.fehlerListe = lesen;
  AS.fehlerLeeren = () => { try { localStorage.removeItem(SCHLUESSEL); } catch (e) { } };
  AS.verstaendlich = verstaendlich;
  window.addEventListener('error', e => { if (!e.filename || /alltags|\/js\//.test(e.filename) || location.hostname === 'localhost') AS.fehlerMelden(e.error || e.message, ''); });
  // Ohne Internet schlagen Hintergrund-Abrufe (Wetter, Spiele) erwartbar fehl: nur merken, nicht stören
  window.addEventListener('unhandledrejection', e => { const r = e.reason || e, m = String(r && r.message || r); AS.fehlerMelden(r, '', !navigator.onLine && /fetch|network|load failed/i.test(m)); });
})();
