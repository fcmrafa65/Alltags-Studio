// Alltags-Studio: Erinnerungen per Web-Push, auch wenn die App geschlossen ist.
// Wird jede Minute von pg_cron aufgerufen (Header x-cron). GET ?vapid liefert den öffentlichen Schlüssel.
// POST {test:true} mit Anmeldung schickt eine Test-Mitteilung an die eigenen Geräte.
// Seit v0.26: auch wiederkehrende Termine (Feld wdh) werden erinnert.
// Seit v0.31: Kündigungsfristen, Klassenarbeiten, Reisen und offene Gewohnheiten am Abend.
// Seit v0.38: Erinnerungen schicken ihre id mit (Knöpfe „In 10 Min“ und „Erledigt“).
// Seit v0.36: Erinnerungen (Pfad erinnerungen/…) getrennt von Aufgaben.
// Seit v0.35: Erinnerungen mit Notiz als Text; dringende melden sich nach 10, 20 und 30 Minuten erneut und bleiben stehen.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function konfig(name: string) { const { data } = await db.from('push_konfig').select('wert').eq('name', name).maybeSingle(); return data?.wert as string | undefined; }
async function vapid() {
  let pub = await konfig('vapid_public'), priv = await konfig('vapid_private');
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys(); pub = k.publicKey; priv = k.privateKey;
    await db.from('push_konfig').upsert([{ name: 'vapid_public', wert: pub }, { name: 'vapid_private', wert: priv }]);
  }
  webpush.setVapidDetails('mailto:alltags-studio@users.noreply.github.com', pub, priv);
  return pub;
}

// Uhrzeit in Deutschland als 'JJJJ-MM-TTTHH:MM'
function berlin(d: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
}
const minus = (hm: string, n: number) => { const [h, m] = hm.split(':').map(Number); let t = h * 60 + m - n; t = ((t % 1440) + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const plusTage = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function inRuhe(hm: string, r: any) { if (!r || !r.an) return false; const z = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5); const h = z(hm), a = z(r.von || '22:00'), b = z(r.bis || '07:00'); return a > b ? (h >= a || h < b) : (h >= a && h < b); }

// Wiederkehrende Termine: gleiche Regeln wie js/wiederholung.js in der App
const tag = (iso: string) => new Date(iso + 'T12:00:00Z');
function vorkommen(t: any, iso: string) {
  const w = t.wdh; if (!w || !w.art || !t.datum || iso <= t.datum) return false;
  if (w.bis && iso > w.bis) return false;
  if ((w.aus || []).includes(iso)) return false;
  const alle = Math.max(1, +w.alle || 1), d = tag(iso), b = tag(t.datum), diff = Math.round((+d - +b) / 864e5);
  if (w.art === 'taeglich') return diff % alle === 0;
  if (w.art === 'woechentlich') {
    const tage = (w.tage && w.tage.length) ? w.tage : [b.getUTCDay()];
    if (!tage.includes(d.getUTCDay())) return false;
    const montag = (x: Date) => { const y = new Date(x); y.setUTCDate(y.getUTCDate() - ((y.getUTCDay() + 6) % 7)); return y; };
    return Math.round((+montag(d) - +montag(b)) / (7 * 864e5)) % alle === 0;
  }
  if (w.art === 'monatlich') {
    const monate = (d.getUTCFullYear() - b.getUTCFullYear()) * 12 + d.getUTCMonth() - b.getUTCMonth();
    if (monate % alle) return false;
    const letzter = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    return d.getUTCDate() === Math.min(b.getUTCDate(), letzter);
  }
  if (w.art === 'jaehrlich') return d.getUTCMonth() === b.getUTCMonth() && d.getUTCDate() === b.getUTCDate() && (d.getUTCFullYear() - b.getUTCFullYear()) % alle === 0;
  return false;
}

async function senden(user: string, titel: string, text: string, ziel: string, tagK: string, dringend = false, eid?: string) {
  const { data: abos } = await db.from('push_abos').select('endpoint, abo').eq('user_id', user);
  let ok = 0;
  for (const a of abos || []) {
    try { await webpush.sendNotification(a.abo, JSON.stringify({ titel, text, ziel, tag: tagK, dringend, eid }), { TTL: 3600, urgency: 'high' }); ok++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_abos').delete().eq('user_id', user).eq('endpoint', a.endpoint); else console.error('push', e?.statusCode, e?.body); }
  }
  return ok;
}

async function pruefen() {
  await vapid();
  const jetzt = new Date(), fenster = [0, 1, 2, 3].map(n => berlin(new Date(jetzt.getTime() - n * 60000)));
  const heute = fenster[0].slice(0, 10);
  const { data: nutzer } = await db.from('push_abos').select('user_id');
  const ids = [...new Set((nutzer || []).map(n => n.user_id))];
  let gesendet = 0;
  for (const uid of ids) {
    const { data: zeilen } = await db.from('sync').select('pfad, wert').eq('user_id', uid).eq('geloescht', false)
      .or('pfad.like.termine/%,pfad.like.aufgaben/%,pfad.like.erinnerungen/%,pfad.like.geburtstage/%,pfad.eq.einstellungen.mitteilungen,pfad.like.vertraege.liste/%,pfad.like.ausbildung.pruefungen/%,pfad.like.urlaub.reisen/%,pfad.like.gewohnheiten.liste/%,pfad.eq.gewohnheiten.log');
    const m = (zeilen || []).find(z => z.pfad === 'einstellungen.mitteilungen')?.wert || {};
    const vorlauf = +(m.vorlauf ?? 15), morgens = m.aufgabenZeit || '08:00';
    const faellig: { k: string; titel: string; text: string; ziel: string; dringend?: boolean; eid?: string }[] = [];
    for (const z of zeilen || []) {
      const w: any = z.wert; if (!w || typeof w !== 'object' || z.pfad.endsWith('/#')) continue;
      if (z.pfad.startsWith('termine/') && m.termine !== false && w.start && w.datum) {
        if (vorlauf > w.start.slice(0, 2) * 60 + +w.start.slice(3)) continue; // über Mitternacht: auslassen
        const tage = [w.datum]; if (w.wdh && vorkommen(w, heute)) tage.push(heute);
        for (const d of tage) {
          const wann = d + 'T' + minus(w.start, vorlauf);
          if (fenster.includes(wann) && !inRuhe(wann.slice(11), m.ruhe)) faellig.push({ k: 't:' + w.id + ':' + wann, titel: w.titel, text: `Um ${w.start} Uhr${vorlauf ? `, in ${vorlauf} Minuten` : ''}`, ziel: 'kalender' });
        }
      }
      if ((z.pfad.startsWith('aufgaben/') || z.pfad.startsWith('erinnerungen/')) && !w.erledigt && w.erinnerung) {
        const ziel = z.pfad.startsWith('erinnerungen/') ? 'erinnerungen' : 'aufgaben';
        let wann = '';
        if (typeof w.erinnerung === 'object' && w.erinnerung.datum && w.erinnerung.zeit) wann = w.erinnerung.datum + 'T' + w.erinnerung.zeit;
        else if (w.faellig) { const alt: any = { morgens: '08:00', mittags: '12:00', abends: '18:00' }; if (alt[w.erinnerung]) wann = w.faellig + 'T' + alt[w.erinnerung]; if (w.erinnerung === '1 Tag vorher') wann = plusTage(w.faellig, -1) + 'T' + morgens; }
        if (wann && fenster.includes(wann)) faellig.push({ k: 'a:' + w.id + ':' + wann, titel: w.titel, text: w.notiz || (w.dringend ? 'Dringend' : 'Erinnerung'), ziel, dringend: !!w.dringend, eid: ziel === 'erinnerungen' ? w.id : undefined });
        // Dringend: nach 10, 20 und 30 Minuten noch einmal, solange nicht erledigt
        if (wann && w.dringend) for (const n of [10, 20, 30]) { const spaeter = wann.slice(0, 11) + minus(wann.slice(11), -n); if (spaeter.slice(11) > wann.slice(11) && fenster.includes(spaeter)) faellig.push({ k: 'a:' + w.id + ':' + wann + ':' + n, titel: w.titel, text: `Noch offen, seit ${n} Minuten fällig.`, ziel, dringend: true, eid: ziel === 'erinnerungen' ? w.id : undefined }); }
      }
      if (z.pfad.startsWith('geburtstage/') && m.geburtstage !== false && w.tag === heute.slice(5) && w.beziehung !== 'Ich') {
        const wann = heute + 'T' + morgens;
        if (fenster.includes(wann)) faellig.push({ k: 'g:' + w.id + ':' + heute, titel: `${w.name} hat Geburtstag`, text: w.jahr ? `${w.name} wird heute ${+heute.slice(0, 4) - w.jahr}.` : 'Vergiss den Glückwunsch nicht.', ziel: 'geburtstage' });
      }
    }
    // Kündigungsfristen: 14 und 3 Tage vorher und am letzten Tag, morgens
    const morgenWann = heute + 'T' + morgens;
    if (m.vertraege !== false && fenster.includes(morgenWann)) for (const z of zeilen || []) {
      const v: any = z.wert; if (!z.pfad.startsWith('vertraege.liste/') || !v || !v.kuendigenBis || v.gekuendigt || v.behalten) continue;
      const rest = Math.round((+tag(v.kuendigenBis) - +tag(heute)) / 864e5);
      if ([14, 3, 0].includes(rest)) faellig.push({ k: 'v:' + v.id + ':' + rest, titel: rest ? `Kündigungsfrist: ${v.name}` : `Heute kündigen: ${v.name}`, text: rest ? `Noch ${rest} Tage, bis zum ${v.kuendigenBis.split('-').reverse().join('.')}.` : 'Heute ist der letzte Tag der Kündigungsfrist.', ziel: 'vertraege' });
    }
    // Klassenarbeiten und Prüfungen: am Abend vorher und morgens
    const abendWann = heute + 'T18:00';
    if (m.schule !== false) for (const z of zeilen || []) {
      const a: any = z.wert; if (!z.pfad.startsWith('ausbildung.pruefungen/') || !a || !a.datum) continue;
      if (a.datum === plusTage(heute, 1) && fenster.includes(abendWann)) faellig.push({ k: 'p:' + a.id + ':vorher', titel: `Morgen: ${a.titel || 'Klassenarbeit'}`, text: 'Noch einmal kurz wiederholen? Deine Lernkarten liegen im Prüfungsbereich.', ziel: 'pruefung' });
      if (a.datum === heute && fenster.includes(morgenWann)) faellig.push({ k: 'p:' + a.id + ':heute', titel: `Heute: ${a.titel || 'Klassenarbeit'}`, text: 'Viel Erfolg!', ziel: 'ausbildung' });
    }
    // Reisen: am Tag vorher morgens
    if (m.reisen !== false && fenster.includes(morgenWann)) for (const z of zeilen || []) {
      const r: any = z.wert; if (!z.pfad.startsWith('urlaub.reisen/') || !r || r.von !== plusTage(heute, 1)) continue;
      const offen = (r.pack || []).filter((x: any) => !x.da).length;
      faellig.push({ k: 'r:' + r.id, titel: `Morgen geht es los: ${r.name}`, text: offen ? `Noch ${offen} Dinge auf der Packliste.` : 'Die Packliste ist komplett.', ziel: 'urlaub' });
    }
    // Gewohnheiten: abends, wenn für heute noch etwas offen ist
    const gwZeit = m.gewohnheitenZeit || '20:00', gwWann = heute + 'T' + gwZeit;
    if (m.gewohnheiten !== false && fenster.includes(gwWann) && !inRuhe(gwZeit, m.ruhe)) {
      const log: any = (zeilen || []).find(z => z.pfad === 'gewohnheiten.log')?.wert || {}, erledigt = log[heute] || [], wt = tag(heute).getUTCDay();
      const offen = (zeilen || []).filter(z => z.pfad.startsWith('gewohnheiten.liste/') && !z.pfad.endsWith('/#')).map(z => z.wert as any)
        .filter(g => g && (!g.tage || !g.tage.length || g.tage.includes(wt)) && !erledigt.includes(g.id));
      if (offen.length) faellig.push({ k: 'gw:' + heute, titel: offen.length === 1 ? `Noch offen: ${offen[0].name}` : `Noch ${offen.length} Gewohnheiten offen`, text: offen.length === 1 ? 'Ein paar Minuten reichen, damit die Serie hält.' : offen.slice(0, 3).map(g => g.name).join(', '), ziel: 'heute' });
    }
    if (m.aufgaben !== false) {
      const wann = heute + 'T' + morgens;
      if (fenster.includes(wann)) { const n = (zeilen || []).filter(z => z.pfad.startsWith('aufgaben/') && !z.pfad.endsWith('/#') && (z.wert as any)?.spalte === 'heute' && !(z.wert as any)?.erledigt).length; if (n) faellig.push({ k: 'm:' + heute, titel: 'Aufgaben für heute', text: `${n} Aufgabe${n > 1 ? 'n' : ''} warten auf dich.`, ziel: 'aufgaben' }); }
    }
    for (const f of faellig) {
      const { error } = await db.from('push_gesendet').insert({ user_id: uid, schluessel: f.k });
      if (error) continue; // schon gesendet
      gesendet += await senden(uid, f.titel, f.text, f.ziel, f.k, !!f.dringend, f.eid);
    }
  }
  await db.from('push_gesendet').delete().lt('am', new Date(Date.now() - 3 * 864e5).toISOString());
  return gesendet;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET' && url.searchParams.has('vapid')) return json({ vapid: await vapid() });
    if (req.headers.get('x-cron')) {
      if (req.headers.get('x-cron') !== await konfig('cron_token')) return json({ fehler: 'nein' }, 401);
      return json({ gesendet: await pruefen() });
    }
    const body = await req.json().catch(() => ({}));
    if (body.test) {
      const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user) return json({ fehler: 'Nicht angemeldet' }, 401);
      await vapid();
      const n = await senden(data.user.id, 'Alltags-Studio', 'So sehen deine Erinnerungen aus. Klappt!', 'heute', 'test');
      return json({ gesendet: n });
    }
    return json({ ok: true });
  } catch (e) { console.error(e); return json({ fehler: String(e) }, 500); }
});
