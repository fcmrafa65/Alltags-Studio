/* Push-Mitteilungen über Supabase: Erinnerungen kommen auch, wenn die App zu ist. */
(function () {
  const FN = () => (AS.sync && AS.sync.status.cfg.url || '').replace(/\/+$/, '') + '/functions/v1/erinnern';
  const unterstuetzt = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const istIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installiert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
  let aktivCache = localStorage.getItem('alltags-studio-push') === '1';

  async function abo() { if (!unterstuetzt()) return null; const reg = await navigator.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; }
  async function an() {
    if (!unterstuetzt()) throw new Error(istIOS && !installiert() ? 'Auf dem iPhone und iPad geht Push nur, wenn die App über „Zum Home-Bildschirm“ installiert ist. Öffne sie dann von dort.' : 'Dieser Browser kann keine Push-Mitteilungen.');
    if (!AS.sync || !AS.sync.verbunden()) throw new Error('Erst unter Konto und Sync anmelden.');
    const erl = await Notification.requestPermission(); if (erl !== 'granted') throw new Error('Mitteilungen sind im Browser blockiert. Erlaube sie in den Website-Einstellungen.');
    const reg = await navigator.serviceWorker.ready;
    const r = await fetch(FN() + '?vapid'); if (!r.ok) throw new Error('Server nicht erreichbar (' + r.status + ').');
    const { vapid } = await r.json();
    let a = await reg.pushManager.getSubscription();
    if (a && a.options && a.options.applicationServerKey) { const alt = new Uint8Array(a.options.applicationServerKey), neu = b64(vapid); if (alt.length !== neu.length || alt.some((x, i) => x !== neu[i])) { await a.unsubscribe(); a = null; } }
    if (!a) a = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(vapid) });
    const c = AS.sync.client(), j = a.toJSON();
    const { error } = await c.from('push_abos').upsert({ user_id: AS.sync.status.nutzer.id, endpoint: j.endpoint, abo: j, geraet: AS.sync.status.geraet }, { onConflict: 'user_id,endpoint' });
    if (error) throw new Error(error.message);
    aktivCache = true; localStorage.setItem('alltags-studio-push', '1');
    AS.store.aendern(d => d.einstellungen.mitteilungen.an = true, 'profil');
    return true;
  }
  async function aus() {
    const a = await abo();
    if (a) { try { const c = AS.sync && AS.sync.client(); if (c && AS.sync.verbunden()) await c.from('push_abos').delete().eq('endpoint', a.endpoint); } catch (e) { } await a.unsubscribe(); }
    aktivCache = false; localStorage.setItem('alltags-studio-push', '0');
  }
  async function test() {
    const c = AS.sync && AS.sync.client(); if (!c || !AS.sync.verbunden()) throw new Error('Erst anmelden.');
    const { data } = await c.auth.getSession(); const t = data.session && data.session.access_token;
    const r = await fetch(FN(), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ test: true }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.fehler || 'Fehler ' + r.status);
    if (!j.gesendet) throw new Error('Für dieses Gerät ist noch kein Push aktiv.');
    return j.gesendet;
  }
  // Nachrichten vom Service Worker: sichtbare App zeigt Nox statt Mitteilung, Klick öffnet die Seite
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {};
    if (d.typ === 'oeffnen' && d.ziel) location.hash = '#/' + d.ziel;
  });
  AS.push = { an, aus, test, abo, unterstuetzt, istIOS, installiert, get aktiv() { return aktivCache; } };
  // Abo nach Neuanmeldung wieder eintragen (z. B. nach Gerätewechsel des Kontos)
  if (AS.sync) AS.sync.an(st => { if (st.status === 'ok' && aktivCache && !AS.push._erneuert) { AS.push._erneuert = true; an().catch(() => { }); } });
})();
