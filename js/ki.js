/* KI-Schlüssel auf dem Server: Mit Konto laufen Claude, OpenAI und ElevenLabs über die Edge Function „ki“.
   Ohne Konto bleibt der Schlüssel wie bisher nur auf diesem Gerät. */
(function () {
  const S = AS.store, E = () => S.d.einstellungen;
  const CACHE = 'alltags-studio-ki';
  const FN = () => (AS.sync && AS.sync.status.cfg.url || '').replace(/\/+$/, '') + '/functions/v1/ki';
  const KOPF = { claude: k => ({ 'x-api-key': k, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }), openai: k => ({ Authorization: 'Bearer ' + k }), elevenlabs: k => ({ 'xi-api-key': k }) };
  const BASIS = { claude: 'https://api.anthropic.com', openai: 'https://api.openai.com', elevenlabs: 'https://api.elevenlabs.io' };
  let server = {}; try { server = JSON.parse(localStorage.getItem(CACHE) || '{}'); } catch (e) { }
  const hoerer = new Set();
  const melden = () => hoerer.forEach(f => { try { f(server); } catch (e) { } });

  /* Schlüssel, der noch auf diesem Gerät liegt */
  function lokal(a) { const e = E(); return a === 'claude' ? e.claude.key : a === 'openai' ? e.stimme.key : (e.stimme.el || {}).key; }
  function lokalSetzen(a, v) { S.aendern(d => { const e = d.einstellungen; if (a === 'claude') e.claude.key = v; else if (a === 'openai') e.stimme.key = v; else e.stimme.el.key = v; }, 'still'); }
  const verbunden = () => !!(AS.sync && AS.sync.verbunden());
  async function token() { const c = AS.sync.client(); const { data } = await c.auth.getSession(); return data.session && data.session.access_token; }
  async function rufen(a, init = {}, extra = '') {
    const t = await token(); if (!t) throw new Error('Nicht angemeldet');
    const r = await fetch(FN() + '?a=' + a + extra, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + t } });
    return r;
  }

  /* Ist der Anbieter eingerichtet (hier oder auf dem Server)? */
  function hat(a) { return !!lokal(a) || (verbunden() && !!server[a]); }
  function ende(a) { const l = lokal(a); return l ? l.slice(-4) : server[a] && server[a].ende; }
  const aufServer = a => !lokal(a) && verbunden() && !!server[a];

  async function statusLaden() {
    if (!verbunden()) return server;
    try { const r = await rufen('status'); if (r.ok) { server = await r.json(); localStorage.setItem(CACHE, JSON.stringify(server)); melden(); } } catch (e) { }
    return server;
  }
  /* Schlüssel speichern: mit Konto auf dem Server, sonst lokal */
  async function setzen(a, key) {
    key = String(key || '').trim();
    if (!verbunden()) { lokalSetzen(a, key); melden(); return 'lokal'; }
    const r = await rufen('setzen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ anbieter: a, key }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.fehler || 'Server-Fehler ' + r.status);
    server = j; localStorage.setItem(CACHE, JSON.stringify(server));
    if (lokal(a)) lokalSetzen(a, '');
    melden(); return 'server';
  }
  /* Alte Schlüssel von diesem Gerät einmalig auf den Server bringen und hier löschen */
  async function umziehen() {
    if (!verbunden()) return;
    await statusLaden();
    for (const a of ['claude', 'openai', 'elevenlabs']) {
      const k = lokal(a); if (!k) continue;
      try { await setzen(a, k); AS.hinweis && AS.hinweis(({ claude: 'Claude', openai: 'OpenAI', elevenlabs: 'ElevenLabs' })[a] + '-Schlüssel liegt jetzt sicher auf dem Server.'); }
      catch (e) { console.warn('Schlüssel-Umzug', a, e.message); }
    }
  }

  /* Anfrage an einen Anbieter: direkt mit lokalem Schlüssel oder über den Server */
  async function holen(a, pfad, init = {}) {
    const k = lokal(a);
    if (k) return fetch(BASIS[a] + pfad, { ...init, headers: { ...(init.headers || {}), ...KOPF[a](k) } });
    if (!verbunden()) throw new Error('kein Schlüssel');
    const [p, q] = pfad.split('?'), extra = '&ziel=' + a + '&pfad=' + encodeURIComponent(p) + (q ? '&' + q : '');
    const r = await rufen('weiter', init, extra);
    if (r.status === 412) { delete server[a]; localStorage.setItem(CACHE, JSON.stringify(server)); melden(); }
    return r;
  }

  AS.ki = { hat, ende, aufServer, setzen, holen, rufen, statusLaden, umziehen, an: f => { hoerer.add(f); return () => hoerer.delete(f); }, get server() { return server; } };

  if (AS.sync) AS.sync.an(st => {
    if (st.status === 'ok' && !AS.ki._bereit) { AS.ki._bereit = true; umziehen(); }
    if (st.status === 'abgemeldet') { AS.ki._bereit = false; server = {}; localStorage.removeItem(CACHE); melden(); }
  });
})();
