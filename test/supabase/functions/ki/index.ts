// Alltags-Studio: API-Schlüssel auf dem Server.
// Die App schickt ihre Anfragen hierher, die Function hängt den Schlüssel des angemeldeten Nutzers an
// und leitet sie an Claude, OpenAI oder ElevenLabs weiter. Im Browser liegt kein Schlüssel.
//   GET  ?a=status                         -> { claude: { ende }, openai: …, elevenlabs: … }
//   POST ?a=setzen  { anbieter, key }      -> Schlüssel speichern (leer = löschen)
//   POST ?a=weiter&ziel=openai&pfad=/v1/…  -> Anfrage weiterleiten (nur erlaubte Pfade), Verbrauch wird mitgeschrieben
//   GET  ?a=verbrauch&seit_claude=…&seit_openai=… -> { claude: { eur, usd, anzahl }, openai: …, kurs }
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, accept, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const ZIELE: Record<string, { basis: string; pfade: RegExp[]; kopf: (k: string) => Record<string, string>; pruefen: RegExp }> = {
  claude: { basis: 'https://api.anthropic.com', pfade: [/^\/v1\/messages$/], kopf: k => ({ 'x-api-key': k, 'anthropic-version': '2023-06-01' }), pruefen: /^sk-ant-/ },
  openai: { basis: 'https://api.openai.com', pfade: [/^\/v1\/chat\/completions$/, /^\/v1\/audio\/speech$/, /^\/v1\/audio\/transcriptions$/], kopf: k => ({ Authorization: 'Bearer ' + k }), pruefen: /^sk-/ },
  elevenlabs: { basis: 'https://api.elevenlabs.io', pfade: [/^\/v1\/voices$/, /^\/v1\/user\/subscription$/, /^\/v1\/text-to-speech\/[A-Za-z0-9_-]{5,40}$/], kopf: k => ({ 'xi-api-key': k }), pruefen: /^.{10,}$/ },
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

/* ---------- Verbrauch: echte Kosten aus den Antworten der Anbieter ---------- */
// Listenpreise in US-Dollar pro Million Tokens (Stand Dezember 2026, Anthropic und OpenAI Preisseiten)
const PREISE_CLAUDE: [RegExp, number, number, number, number][] = [ // Muster, Eingabe, Ausgabe, Cache lesen, Cache schreiben
  [/^claude-haiku-5/, 0.10, 0.50, 0.01, 0.125],
  [/^claude-haiku-4/, 1, 5, 0.10, 1.25],
  [/^claude-sonnet-5/, 2, 10, 0.10, 2.5],
  [/^claude-opus-5/, 4, 20, 0.40, 5],
];
const PREISE_OPENAI: [RegExp, number, number][] = [
  [/^gpt-4o-mini/, 0.15, 0.60], [/^gpt-4\.1-mini/, 0.40, 1.60], [/^gpt-4\.1-nano/, 0.10, 0.40], [/^gpt-4o/, 2.5, 10], [/^gpt-4\.1/, 2, 8],
];
let kurs = { wert: 0.86, am: 0 };
async function dollarKurs() {
  if (Date.now() - kurs.am < 6 * 3600e3) return kurs.wert;
  for (const u of ['https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR', 'https://api.frankfurter.app/latest?from=USD&to=EUR']) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(2500) }); const j = await r.json(); const w = +j?.rates?.EUR; if (w > 0.5 && w < 1.5) { kurs = { wert: w, am: Date.now() }; return w; } } catch (_) { /* nächste Quelle */ }
  }
  kurs.am = Date.now() - 5 * 3600e3; // in einer Stunde erneut versuchen
  return kurs.wert;
}
type Posten = { art: string; modell: string; ein: number; aus: number; usd: number; geschaetzt: boolean };
function kostenClaude(j: any): Posten | null {
  const u = j?.usage; if (!u) return null;
  const m = String(j.model || ''), p = PREISE_CLAUDE.find(x => x[0].test(m)), [, e, a, cl, cs] = p || PREISE_CLAUDE[0];
  const ein = (u.input_tokens || 0), cr = u.cache_read_input_tokens || 0, cw = u.cache_creation_input_tokens || 0, aus = u.output_tokens || 0;
  const lang = /^claude-haiku-5/.test(m) && ein + cr + cw > 100000 ? 5 : 1; // Haiku 5.5: über 100.000 Tokens fünffacher Preis
  return { art: 'text', modell: m, ein: ein + cr + cw, aus, usd: lang * (ein * e + aus * a + cr * cl + cw * cs) / 1e6, geschaetzt: !p };
}
function kostenOpenAIChat(j: any): Posten | null {
  const u = j?.usage; if (!u) return null;
  const m = String(j.model || ''), p = PREISE_OPENAI.find(x => x[0].test(m)), [, e, a] = p || PREISE_OPENAI[0];
  const cached = u.prompt_tokens_details?.cached_tokens || 0, ein = u.prompt_tokens || 0, aus = u.completion_tokens || 0;
  return { art: 'text', modell: m, ein, aus, usd: ((ein - cached) * e + cached * e / 2 + aus * a) / 1e6, geschaetzt: !p };
}
function kostenTranskript(j: any, modell: string): Posten {
  const u = j?.usage, gross = /^gpt-4o-transcribe/.test(modell);
  if (u && u.type === 'duration') return { art: 'hoeren', modell, ein: 0, aus: 0, usd: (u.seconds || 0) / 60 * 0.006, geschaetzt: false };
  if (u && (u.input_tokens || u.output_tokens)) {
    const audio = u.input_token_details?.audio_tokens ?? u.input_tokens ?? 0, text = u.input_token_details?.text_tokens ?? 0, aus = u.output_tokens || 0;
    const [pa, pt, po] = gross ? [6, 2.5, 10] : [3, 1.25, 5];
    return { art: 'hoeren', modell, ein: audio + text, aus, usd: (audio * pa + text * pt + aus * po) / 1e6, geschaetzt: false };
  }
  return { art: 'hoeren', modell, ein: 0, aus: 0, usd: gross ? 0.003 : 0.0015, geschaetzt: true }; // rund 30 Sekunden
}
function kostenSprechen(body: any): Posten {
  // Die Sprachausgabe liefert keine Zählung zurück: Text-Tokens genau, Audio über die Sprechdauer geschätzt (rund 1,5 US-Cent pro Minute)
  const text = String(body?.input || ''), anw = String(body?.instructions || ''), worte = text.split(/\s+/).filter(Boolean).length;
  const minuten = Math.max(0.03, worte / 150), ein = Math.ceil((text.length + anw.length) / 4);
  return { art: 'sprechen', modell: String(body?.model || 'gpt-4o-mini-tts'), ein, aus: 0, usd: ein * 0.6 / 1e6 + minuten * 0.015, geschaetzt: true };
}
async function buchen(uid: string, anbieter: string, p: Posten | null) {
  if (!p || !(p.usd >= 0)) return;
  const k = await dollarKurs();
  const { error } = await db.from('ki_verbrauch').insert({ user_id: uid, anbieter, art: p.art, modell: p.modell.slice(0, 80), ein: p.ein, aus: p.aus, usd: +p.usd.toFixed(7), eur: +(p.usd * k).toFixed(7), geschaetzt: p.geschaetzt });
  if (error) console.error('Verbrauch', error.message);
}
async function verbrauch(uid: string, seit: Record<string, string>) {
  const erg: Record<string, unknown> = { kurs: await dollarKurs() };
  for (const a of ['claude', 'openai']) {
    let q = db.from('ki_verbrauch').select('usd, eur, geschaetzt').eq('user_id', uid).eq('anbieter', a);
    if (seit[a]) q = q.gte('am', seit[a]);
    const { data } = await q.limit(20000);
    const z = data || [];
    erg[a] = { usd: z.reduce((s, x) => s + +x.usd, 0), eur: z.reduce((s, x) => s + +x.eur, 0), anzahl: z.length, geschaetzt: z.filter(x => x.geschaetzt).length };
  }
  return erg;
}

async function status(uid: string) {
  const { data } = await db.from('ki_schluessel').select('anbieter, ende, geaendert_am').eq('user_id', uid);
  return Object.fromEntries((data || []).map(z => [z.anbieter, { ende: z.ende, am: z.geaendert_am }]));
}

function modellAusForm(roh: ArrayBuffer | undefined, ct: string | null) {
  if (!roh || !ct || !ct.includes('multipart')) return 'gpt-4o-mini-transcribe';
  const t = new TextDecoder().decode(new Uint8Array(roh).slice(0, 4000) /* Felder stehen am Anfang oder Ende */) + new TextDecoder().decode(new Uint8Array(roh).slice(-4000));
  const m = t.match(/name="model"\r?\n\r?\n([^\r\n]+)/); return m ? m[1].trim() : 'gpt-4o-mini-transcribe';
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
    if (a === 'verbrauch') return json(await verbrauch(uid, { claude: url.searchParams.get('seit_claude') || '', openai: url.searchParams.get('seit_openai') || '' }));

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
      const roh = req.method === 'GET' ? undefined : await req.arrayBuffer();
      const r = await fetch(ziel, { method: req.method === 'GET' ? 'GET' : 'POST', headers: kopf, body: roh });
      const typ = r.headers.get('content-type') || 'application/octet-stream', h = { ...CORS, 'Content-Type': typ };
      // Zählbare Antworten (JSON) lesen, Verbrauch buchen und unverändert zurückgeben
      const messen = r.ok && anbieter !== 'elevenlabs';
      if (messen && typ.includes('application/json')) {
        const text = await r.text(); let j: any = null; try { j = JSON.parse(text); } catch (_) { /* kein JSON */ }
        if (j) {
          let p: Posten | null = null;
          if (anbieter === 'claude') p = kostenClaude(j);
          else if (pfad === '/v1/chat/completions') p = kostenOpenAIChat(j);
          else if (pfad === '/v1/audio/transcriptions') p = kostenTranskript(j, modellAusForm(roh, ct));
          await buchen(uid, anbieter, p);
        }
        return new Response(text, { status: r.status, headers: h });
      }
      if (messen && pfad === '/v1/audio/speech' && roh) { try { await buchen(uid, anbieter, kostenSprechen(JSON.parse(new TextDecoder().decode(roh)))); } catch (_) { /* nicht zählbar */ } }
      return new Response(r.body, { status: r.status, headers: h });
    }
    return json({ fehler: 'Unbekannte Aktion' }, 400);
  } catch (e) { console.error(e); return json({ fehler: String(e) }, 500); }
});
