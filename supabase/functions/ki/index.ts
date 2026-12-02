// Alltags-Studio: API-Schlüssel auf dem Server.
// Die App schickt ihre Anfragen hierher, die Function hängt den Schlüssel des angemeldeten Nutzers an
// und leitet sie an Claude, OpenAI oder ElevenLabs weiter. Im Browser liegt kein Schlüssel.
//   GET  ?a=status                         -> { claude: { ende }, openai: …, elevenlabs: … }
//   POST ?a=setzen  { anbieter, key }      -> Schlüssel speichern (leer = löschen)
//   POST ?a=weiter&ziel=openai&pfad=/v1/…  -> Anfrage weiterleiten (nur erlaubte Pfade)
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, accept, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const ZIELE: Record<string, { basis: string; pfade: RegExp[]; kopf: (k: string) => Record<string, string>; pruefen: RegExp }> = {
  claude: { basis: 'https://api.anthropic.com', pfade: [/^\/v1\/messages$/], kopf: k => ({ 'x-api-key': k, 'anthropic-version': '2023-06-01' }), pruefen: /^sk-ant-/ },
  openai: { basis: 'https://api.openai.com', pfade: [/^\/v1\/chat\/completions$/, /^\/v1\/audio\/speech$/, /^\/v1\/audio\/transcriptions$/], kopf: k => ({ Authorization: 'Bearer ' + k }), pruefen: /^sk-/ },
  elevenlabs: { basis: 'https://api.elevenlabs.io', pfade: [/^\/v1\/voices$/, /^\/v1\/text-to-speech\/[A-Za-z0-9_-]{5,40}$/], kopf: k => ({ 'xi-api-key': k }), pruefen: /^.{10,}$/ },
};
const ERLAUBTE_PARAMETER = ['output_format'];

const b64 = (u: Uint8Array) => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let aesKey: CryptoKey | null = null;
async function aes() {
  if (aesKey) return aesKey;
  let { data } = await db.from('push_konfig').select('wert').eq('name', 'ki_aes').maybeSingle();
  let roh = data?.wert as string | undefined;
  if (!roh) {
    roh = b64(crypto.getRandomValues(new Uint8Array(32)));
    await db.from('push_konfig').insert({ name: 'ki_aes', wert: roh });
    ({ data } = await db.from('push_konfig').select('wert').eq('name', 'ki_aes').maybeSingle()); // bei gleichzeitigem Start gewinnt der erste
    roh = data!.wert as string;
  }
  aesKey = await crypto.subtle.importKey('raw', unb64(roh), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return aesKey;
}
async function verschluesseln(t: string) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(), new TextEncoder().encode(t))); return b64(iv) + '.' + b64(c); }
async function entschluesseln(s: string) { const [a, b] = s.split('.'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(a) }, await aes(), unb64(b))); }

async function status(uid: string) {
  const { data } = await db.from('ki_schluessel').select('anbieter, ende, geaendert_am').eq('user_id', uid);
  return Object.fromEntries((data || []).map(z => [z.anbieter, { ende: z.ende, am: z.geaendert_am }]));
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url), a = url.searchParams.get('a') || '';
  try {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u, error } = await db.auth.getUser(token);
    if (error || !u.user) return json({ fehler: 'Nicht angemeldet' }, 401);
    const uid = u.user.id;

    if (a === 'status') return json(await status(uid));

    if (a === 'setzen') {
      const { anbieter, key } = await req.json().catch(() => ({}));
      const z = ZIELE[anbieter]; if (!z) return json({ fehler: 'Unbekannter Anbieter' }, 400);
      const k = String(key || '').trim();
      if (!k) { await db.from('ki_schluessel').delete().eq('user_id', uid).eq('anbieter', anbieter); return json(await status(uid)); }
      if (k.length > 300 || !z.pruefen.test(k)) return json({ fehler: 'Das sieht nicht wie ein gültiger Schlüssel aus.' }, 400);
      const { error: e2 } = await db.from('ki_schluessel').upsert({ user_id: uid, anbieter, wert: await verschluesseln(k), ende: k.slice(-4), geaendert_am: new Date().toISOString() });
      if (e2) return json({ fehler: e2.message }, 500);
      return json(await status(uid));
    }

    if (a === 'weiter') {
      const anbieter = url.searchParams.get('ziel') || '', pfad = url.searchParams.get('pfad') || '';
      const z = ZIELE[anbieter]; if (!z || !z.pfade.some(r => r.test(pfad))) return json({ fehler: 'Pfad nicht erlaubt' }, 400);
      const { data: zeile } = await db.from('ki_schluessel').select('wert').eq('user_id', uid).eq('anbieter', anbieter).maybeSingle();
      if (!zeile) return json({ fehler: 'kein Schlüssel', anbieter }, 412);
      const key = await entschluesseln(zeile.wert);
      const ziel = new URL(z.basis + pfad);
      for (const p of ERLAUBTE_PARAMETER) { const v = url.searchParams.get(p); if (v) ziel.searchParams.set(p, v); }
      const kopf: Record<string, string> = { ...z.kopf(key) };
      const ct = req.headers.get('content-type'), acc = req.headers.get('accept');
      if (ct) kopf['content-type'] = ct; if (acc) kopf['accept'] = acc;
      const r = await fetch(ziel, { method: req.method === 'GET' ? 'GET' : 'POST', headers: kopf, body: req.method === 'GET' ? undefined : await req.arrayBuffer() });
      return new Response(r.body, { status: r.status, headers: { ...CORS, 'Content-Type': r.headers.get('content-type') || 'application/octet-stream' } });
    }
    return json({ fehler: 'Unbekannte Aktion' }, 400);
  } catch (e) { console.error(e); return json({ fehler: String(e) }, 500); }
});
