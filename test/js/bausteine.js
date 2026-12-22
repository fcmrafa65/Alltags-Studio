/* Bausteine (v0.44): neue Widgets für Heute, nutzbar in jedem Stil (Baukasten unter Heute, Bearbeiten).
   kopffrei  Ein Gedanke pro Zeile, „Sortieren“ verteilt in Termine, Aufgaben und Erinnerungen
   top3      Die drei wichtigsten Dinge heute (S.d.top3['JJJJ-MM-TT'] = [{ id, text, ok, aufgabe }])
   wasser    Getränke-Regal: ein Gefäß pro Getränk (journal[tag].liter[id], wie im Journal), Tasse, Sprudel oder Glas
   schlaf    Stunden der letzten Nacht und 7 Tage (journal[tag].schlaf.std, wie im Journal)
   fokus     Minuten per Regler, Start legt einen Fokus-Termin an (die Insel zählt runter); S.d.fokus.log
   lebensrad 8 Bereiche, Punkte im Netz oder Balken ziehen (S.d.lebensrad = { bereiche:[8], werte:{ 'JJJJ-MM':[8] } })
   pixel     Das Jahr in Kästchen, Farbe aus der Journal-Stimmung
   woche     Wochenstreifen; Termine ziehen (PC: Maus, Handy: lange drücken, dann ziehen)
   Bedienung je Gerät: feiner Zeiger (Maus) mit Hover, grobe Zeiger (Finger) mit größeren Griffen und langem Drücken.
   Animationen fallen bei „Weniger Bewegung“ und prefers-reduced-motion weg. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const fein = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!S.d.einstellungen.wenigBewegung;
  const still = fn => S.aendern(fn, 'bausteine-still');
  const st = { zeilen: null, kopfTimer: 0, pixelGezeigt: false, wocheOff: 0, fokusMin: 25, fokusThema: '' };
  const zahl = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const plusMin = (hhmm, n) => { const [h, m] = hhmm.split(':').map(Number), t = (h * 60 + m + n) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  function zeichne(id) {
    const el = document.querySelector(`[data-wid="${id}"]`), w = AS.WIDGETS[id]; if (!el || !w) return;
    const weg = el.querySelector('.weg'), gr = el.querySelector('.wg-gr');
    el.innerHTML = w.render(); if (gr) el.prepend(gr); if (weg) el.prepend(weg); el.style.animation = 'none';
  }

  /* ---------- Kopf frei ---------- */
  const LANG = 'heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag';
  const KURZ = 'mo|di|mi|do|fr|sa|so';
  const DAT = '\\d{1,2}\\.\\d{1,2}\\.(?:\\d{2,4})?';
  const UHR = /\b(\d{1,2})(?::(\d{2}))?\s*uhr\b|\b(\d{1,2}):(\d{2})\b/i;
  const LANG_RE = new RegExp(`(^|\\s)(${LANG}|${DAT})(?=$|[\\s,.!?])`, 'i');
  // Kurzformen (Mo, Di, So …) nur, wenn sie eindeutig ein Tag sind: am Zeilenanfang vor einem großgeschriebenen Wort
  // oder einer Zahl („Mi Kino“, „Do 18 Uhr“), nach am/ab/bis/für/vor („bis Fr“) oder wenn eine Uhrzeit in der Zeile steht.
  // So wird „so schnell wie möglich“ nicht zum Sonntag.
  function kurzTag(t) {
    return new RegExp(`^(${KURZ})\\.?\\s+[A-ZÄÖÜ0-9]`, 'i').test(t) && /^\S+\s+[A-ZÄÖÜ0-9]/.test(t)
      || new RegExp(`\\b(am|ab|bis|für|vor)\\s+(${KURZ})\\.?(?=$|[\\s,.!?])`, 'i').test(t)
      || (UHR.test(t) && new RegExp(`(^|\\s)(${KURZ})\\.?(?=$|[\\s,.!?])`, 'i').test(t));
  }
  const FRIST = new RegExp(`\\b(bis|für|vor|spätestens)\\s+(?:zum\\s+|nächsten\\s+|kommenden\\s+)?(${LANG}|${KURZ}|${DAT})(?![\\wäöüß])`, 'i');
  const TUN = /\b(kaufen|bezahlen|überweisen|zahlen|machen|schreiben|erledigen|anrufen|abgeben|einreichen|holen|abholen|schicken|senden|besorgen|putzen|aufräumen|mähen|lernen|lesen|vorbereiten|kündigen|beantragen|ausfüllen|drucken|packen|waschen|reparieren|bestellen|buchen|antworten|melden)\b/i;
  // Datum, Uhrzeit und das Verhältniswort davor aus dem Titel nehmen („am 24.12. Oma besuchen“ → „Oma besuchen“)
  function titelOhneZeit(t, kurz) {
    const tag = `(?:${LANG}${kurz ? '|' + KURZ : ''})\\.?|${DAT}`, zeit = '\\d{1,2}(?::\\d{2})?\\s*uhr|\\d{1,2}:\\d{2}';
    let x = t.replace(new RegExp(`(^|\\s)(?:(?:am|um|ab|bis|für|vor|spätestens|gegen)\\s+)?(?:zum\\s+|nächsten\\s+|kommenden\\s+)?(?:${tag}|${zeit})(?=$|[\\s,.!?])`, 'gi'), '$1');
    x = x.replace(/\s{2,}/g, ' ').replace(/^[\s,.\-–]+|[\s,\-–]+$/g, '').trim();
    return x ? x.charAt(0).toUpperCase() + x.slice(1) : t;
  }
  function einordnen(z) {
    const t = z.trim(); if (!t) return null;
    if (/\b(jeden|jede|jedes|täglich|werktags|wöchentlich|monatlich)\b/i.test(t) || /\balle\s+(\d+|zwei|drei|vier)?\s*(tage?|wochen?|monate?|jahre?)\b/i.test(t) || /^erinner/i.test(t)) { const r = AS.erinnerungLesen ? AS.erinnerungLesen(t) : { titel: t }; return { typ: 'erinnerung', text: t, titel: r.titel || t, info: r.wdh ? 'Serie' : r.zeit ? (r.faellig ? Z.kurz(r.faellig) + ' ' : '') + r.zeit : '' }; }
    const kurz = kurzTag(t), uhr = UHR.test(t), datumDa = LANG_RE.test(t) || kurz;
    const r = (uhr || datumDa) && AS.terminLesen ? AS.terminLesen(t) : {};
    const datum = datumDa && r.datum ? r.datum : Z.heute();
    // Frist oder Erledigung ohne Uhrzeit: Aufgabe mit Fälligkeit statt ganztägigem Termin
    if (datumDa && !uhr && (FRIST.test(t) || TUN.test(t))) {
      const kat = AS.aufgabeKat ? AS.aufgabeKat(t) : null, titel = titelOhneZeit(t, kurz);
      return { typ: 'aufgabe', text: t, titel, kat, faellig: datum, info: (FRIST.test(t) ? 'bis ' : '') + Z.kurz(datum) };
    }
    if (uhr || datumDa) return { typ: 'termin', text: t, titel: titelOhneZeit(t, kurz), datum, start: r.start || '', ende: r.ende || '', kat: r.kat, info: Z.kurz(datum) + (r.start ? ' ' + r.start : '') };
    const kat = AS.aufgabeKat ? AS.aufgabeKat(t) : null, kn = kat && (S.d.kategorien || []).find(k => k.id === kat); return { typ: 'aufgabe', text: t, titel: t, kat, info: kn ? kn.name : '' };
  }
  AS.kopfEinordnen = einordnen;
  const NAME = { termin: 'Termin', aufgabe: 'Aufgabe', erinnerung: 'Erinnerung' };
  // v0.48: „Kopf frei“ ersetzt das Notiz-Widget. Der Text bleibt gespeichert (S.d.notiz) und kommt auf alle Geräte, bis du ihn sortierst.
  const kopfText = () => st.zeilen !== null ? st.zeilen : (S.d.notiz || '');
  const kopfSpeichern = () => { clearTimeout(st.kopfTimer); if (st.zeilen === null) return; const v = st.zeilen; st.zeilen = null; if (v !== (S.d.notiz || '')) still(d => { d.notiz = v; }); };
  addEventListener('pagehide', kopfSpeichern);
  const chipsHtml = () => kopfText().split('\n').map(einordnen).filter(Boolean).map(x => `<span class="bx-chip bx-${x.typ}">${NAME[x.typ]}${x.info ? ' · ' + AS.esc(x.info) : ''}</span>`).join('');
  function wKopf() {
    return `<h3>${AS.i('brain')}Kopf frei<span class="mini bx-mono">ein Gedanke pro Zeile</span></h3>
      <div class="bx-feld"><textarea class="bx-ta" data-bx="kopf" rows="3" placeholder="Zahnarzt Di 16 Uhr\nBerichtsheft schreiben\njeden Montag Training 18 Uhr">${AS.esc(kopfText())}</textarea></div>
      <div class="bx-kfuss"><div class="bx-chips">${chipsHtml()}</div><button class="btn voll klein bx-sort" data-bx="sortieren" ${kopfText().trim() ? '' : 'disabled'}>Sortieren${AS.i('arrow-right')}</button></div>`;
  }
  function sortieren(el) {
    const l = kopfText().split('\n').map(einordnen).filter(Boolean); if (!l.length) return;
    const n = { termin: 0, aufgabe: 0, erinnerung: 0 };
    S.aendern(d => {
      l.forEach(x => {
        if (x.typ === 'termin') { d.termine.push({ id: S.id(), titel: x.titel, datum: x.datum, start: x.start, ende: x.ende || (x.start ? plusMin(x.start, 60) : ''), kat: x.kat || 'privat' }); n.termin++; }
        if (x.typ === 'aufgabe') { const h = Z.heute(), sp = !x.faellig ? 'woche' : x.faellig <= h ? 'heute' : x.faellig <= Z.plusTage(h, 7) ? 'woche' : 'spaeter'; d.aufgaben.push({ id: S.id(), titel: x.titel, faellig: x.faellig || null, spalte: sp, erledigt: false, teile: [], notiz: '', kat: x.kat, erinnerung: '' }); n.aufgabe++; }
      });
    }, 'bausteine-still');
    l.filter(x => x.typ === 'erinnerung').forEach(x => { if (AS.erinnerungNeu && AS.erinnerungNeu(x.text)) n.erinnerung++; });
    const chips = el ? [...el.querySelectorAll('.bx-chip')] : [];
    const fertig = () => { st.zeilen = ''; kopfSpeichern(); zeichne('kopffrei'); AS.ton('erledigt'); AS.hinweis(Object.entries(n).filter(([, v]) => v).map(([k, v]) => `${v} ${v === 1 ? NAME[k] : NAME[k] === 'Aufgabe' ? 'Aufgaben' : NAME[k] + 'e'}`).join(', ') + ' eingetragen'); if (AS.rahmen) AS.rahmen(); };
    if (ruhig() || !chips.length) return fertig();
    chips.forEach((c, i) => c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-26px) scale(.9)', opacity: 0 }], { duration: 420, delay: i * 70, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }));
    setTimeout(fertig, 420 + chips.length * 70);
  }

  /* ---------- Top 3 ---------- */
  const T3 = () => { S.d.top3 = S.d.top3 || {}; return S.d.top3[Z.heute()] || []; };
  function wTop3() {
    const l = T3(), ok = l.filter(x => x.ok).length, vor = l.length < 3 ? S.d.aufgaben.filter(a => !a.erledigt && !l.some(x => x.aufgabe === a.id) && (a.spalte === 'heute' || (a.faellig && a.faellig <= Z.heute()))).slice(0, 3 - l.length) : [];
    return `<h3>${AS.i('list-numbers')}Top 3 heute<span class="mini bx-mono">${ok} / ${Math.max(3, l.length)}</span></h3>
      ${l.map(x => `<div class="bx-t3 ${x.ok ? 'ok' : ''}"><button class="cb ${x.ok ? 'an' : ''}" data-bx="t3-ok" data-id="${x.id}" aria-label="Erledigt">${AS.i('check')}</button><span>${AS.esc(x.text)}</span><button class="rund mini-r" data-bx="t3-weg" data-id="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}
      ${l.length < 3 ? `<label class="eingabe bx-t3n">${AS.i('plus')}<input data-bx="t3-neu" placeholder="Was zählt heute? Enter" maxlength="60"></label>${vor.length ? `<div class="bx-chips">${vor.map(a => `<button class="bx-chip" data-bx="t3-auf" data-id="${a.id}">${AS.i('plus')}${AS.esc(a.titel)}</button>`).join('')}</div>` : ''}` : ''}`;
  }

  /* ---------- Getränke (früher nur Wasser) ----------
     Ein Gefäß pro Getränk aus Journal → Getränke (Reihenfolge, Farbe, Portion, Ziel, Limit, ausgeblendet = fehlt hier).
     Form nach Art: Tasse (Kaffee, Tee, Kakao) mit Dampf, Sprudel (Spezi, Cola, Limo, Mezzo, Schorle …) mit Bläschen, sonst Glas mit Welle.
     Füllstand: Ziel, sonst Limit, sonst übliche Tagesmenge. Über dem Limit wird der Rand rot. Antippen = eine Portion mehr. */
  const lit = v => (Math.round(v * 100) / 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  const literHeute = id => +(((S.d.journal[Z.heute()] || {}).liter || {})[id]) || 0;
  const trinkListe = () => (S.d.getraenke || []).filter(g => !g.aus);
  function gefaessArt(g) {
    const n = (g.name || '') + ' ' + g.id + ' ' + (g.icon || '');
    if (g.form) return g.form;
    if (/kaffee|coffee|tee\b|tea|kakao|cappu|latte|espresso|mug/i.test(n)) return 'tasse';
    if (/spezi|cola|limo|mezzo|fanta|sprite|sprudel|schorle|mate|energy|bier|radler|pint|soda|brause/i.test(n)) return 'sprudel';
    return 'glas';
  }
  function trinkStand(g) {
    const i = AS.getraenkeInfo(g), v = literHeute(g.id), voll = i.ziel || i.limit || i.max || 1.5;
    return { i, v, p: Math.min(1, v / voll), ueber: !!(i.limit && v > i.limit + 1e-6), ok: !!(i.ziel && v >= i.ziel - 1e-6) };
  }
  function gefaessHtml(g) {
    const { i, v, p, ueber, ok } = trinkStand(g), art = gefaessArt(g);
    const blasen = art === 'sprudel' ? `<span class="bx-blasen" aria-hidden="true">${[...Array(6)].map((_, k) => `<b style="--x:${12 + k * 14}%;--d:${(k * 0.37) % 1.8}s;--s:${4 + (k % 3) * 2}px"></b>`).join('')}</span>` : '';
    const dampf = art === 'tasse' ? `<span class="bx-dampf" aria-hidden="true"><b></b><b></b><b></b></span>` : '';
    const soll = i.ziel ? ` / ${lit(i.ziel)}` : i.limit ? ` / max ${lit(i.limit)}` : '';
    return `<div class="bx-tr ${ueber ? 'ueber' : ''} ${ok ? 'ok' : ''} ${v > 0 ? 'voll' : ''}" style="--k:${g.farbe || 'var(--akzent)'}" data-trid="${g.id}">
      <button class="bx-gf bx-${art}" data-bx="tr-plus" data-g="${g.id}" aria-label="${AS.esc(g.name)}: ${lit(i.portion)} Liter dazu, jetzt ${lit(v)} Liter">
        ${dampf}<span class="bx-gk"><i class="bx-fl" style="--p:${p}">${blasen}<svg class="bx-welle" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 V12 H0Z"/></svg></i></span>${art === 'tasse' ? '<span class="bx-henkel" aria-hidden="true"></span>' : ''}</button>
      <b class="bx-trn">${AS.esc(g.name)}</b>
      <span class="bx-trv bx-mono"><span data-trv>${lit(v)}</span>${soll} l</span>
      <span class="bx-trk"><button class="rund mini-r" data-bx="tr-minus" data-g="${g.id}" aria-label="${AS.esc(g.name)}: eine Portion weniger" ${v > 0 ? '' : 'disabled'}>−</button><button class="rund mini-r" data-bx="tr-plus" data-g="${g.id}" aria-label="${AS.esc(g.name)}: eine Portion mehr">+</button></span>
    </div>`;
  }
  const summeHeute = () => trinkListe().reduce((s, g) => s + literHeute(g.id), 0);
  function wWasser() {
    const l = trinkListe(); if (!l.length) return `<h3>${AS.i('drop')}Getränke</h3><p class="mini">Leg unter Journal → Getränke ein Getränk an.</p>`;
    return `<h3>${AS.i('drop')}Getränke<span class="mini bx-mono" data-trsum>heute ${lit(summeHeute())} l</span></h3>
      <div class="bx-regal">${l.map(gefaessHtml).join('')}</div>`;
  }
  function trinken(id, delta) {
    const g = (S.d.getraenke || []).find(x => x.id === id); if (!g) return;
    const i = AS.getraenkeInfo(g), t = Z.heute(), alt = literHeute(id), v = Math.max(0, Math.round((alt + delta * i.portion) * 100) / 100);
    if (v === alt) return;
    still(d => { const j = d.journal[t] = d.journal[t] || {}; j.liter = j.liter || {}; j.liter[id] = v; });
    const el = document.querySelector(`[data-wid="wasser"] [data-trid="${id}"]`);
    if (el) {
      const st2 = trinkStand(g), fl = el.querySelector('.bx-fl'); if (fl) fl.style.setProperty('--p', st2.p);
      const z = el.querySelector('[data-trv]'); if (z) { if (AS.rollen && !ruhig()) AS.rollen(z, lit(v)); else z.textContent = lit(v); }
      el.classList.toggle('ueber', st2.ueber); el.classList.toggle('ok', st2.ok); el.classList.toggle('voll', v > 0);
      const m = el.querySelector('[data-bx="tr-minus"]'); if (m) m.disabled = v <= 0;
      const gf = el.querySelector('.bx-gf'); if (gf && delta > 0 && !ruhig()) { gf.classList.remove('schwapp'); void gf.offsetWidth; gf.classList.add('schwapp'); }
      const sm = document.querySelector('[data-wid="wasser"] [data-trsum]'); if (sm) sm.textContent = 'heute ' + lit(summeHeute()) + ' l';
      if (delta > 0 && st2.ueber && !(i.limit && alt > i.limit + 1e-6)) AS.hinweis(`${g.name}: über deinem Limit von ${lit(i.limit)} l`);
    }
    AS.ton(delta > 0 ? 'klick' : 'zu');
    if (delta > 0 && i.ziel && v >= i.ziel && alt < i.ziel) { AS.ton('erledigt'); AS.hinweis(`${g.name}-Ziel geschafft`); }
  }
  // Kleines Widget mit mehr Getränken als Platz: weicher Rand rechts als Hinweis zum Wischen (verschwindet am Ende)
  let regalPlan = 0;
  function regalPruefen() { regalPlan = 0; document.querySelectorAll('.bx-regal').forEach(r => { const mehr = r.scrollWidth > r.clientWidth + 2; r.classList.toggle('mehr', mehr); r.classList.toggle('ende', mehr && r.scrollLeft + r.clientWidth >= r.scrollWidth - 4); }); }
  const regalBald = () => { if (!regalPlan) regalPlan = requestAnimationFrame(regalPruefen); };
  new MutationObserver(regalBald).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', regalBald);
  document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('bx-regal')) regalBald(); }, true);
  AS.wasser = d => trinken(((S.d.getraenke || []).find(g => g.id === 'wasser') || trinkListe()[0] || {}).id, d);

  /* ---------- Schlaf ---------- */
  const schlafVon = t => { const s = (S.d.journal[t] || {}).schlaf; return s && s.std != null ? +s.std : null; };
  function wSchlaf() {
    const h = Z.heute(), tage = [...Array(7)].map((_, i) => Z.plusTage(h, i - 6)), w = tage.map(schlafVon), da = w.filter(x => x != null), avg = da.length ? da.reduce((s, x) => s + x, 0) / da.length : null, v = schlafVon(h);
    return `<h3>${AS.i('moon-stars')}Schlaf<span class="mini bx-mono">${avg != null ? 'Ø ' + zahl(avg) + ' h' : '7 Tage'}</span></h3>
      <div class="bx-sz"><button class="rund mini-r" data-bx="s-minus" aria-label="Eine halbe Stunde weniger">−</button><b class="bx-zahl disp">${v != null ? zahl(v) : '–'}<small> h</small></b><button class="rund mini-r" data-bx="s-plus" aria-label="Eine halbe Stunde mehr">+</button></div>
      <div class="bx-sb">${w.map((x, i) => `<span title="${Z.kurz(tage[i])}: ${x != null ? zahl(x) + ' h' : 'nichts eingetragen'}"><i class="${x == null ? 'leer2' : x < 6 ? 'wenig' : ''} ${i === 6 ? 'heute' : ''}" style="--h:${x != null ? Math.min(100, x / 10 * 100) : 8}%;--d:${i * 50}ms"></i><small>${Z.datum(tage[i]).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</small></span>`).join('')}</div>`;
  }
  function schlaf(delta) {
    const t = Z.heute(), alt = schlafVon(t), v = Math.max(0, Math.min(14, (alt == null ? 7 : alt + delta)));
    still(d => { const j = d.journal[t] = d.journal[t] || {}; j.schlaf = Object.assign({}, j.schlaf, { std: v }); });
    zeichne('schlaf'); AS.ton('klick');
  }

  /* ---------- Fokus ---------- */
  const F = () => (S.d.fokus = S.d.fokus || { log: [], min: 25, thema: '' });
  const fokusLaeuft = () => { const h = Z.heute(), j = hm(new Date()); return S.d.termine.find(t => t.fokus && t.datum === h && t.start <= j && t.ende > j); };
  function fokusStats() {
    const h = Z.heute(), mo = Z.plusTage(h, -((Z.datum(h).getDay() + 6) % 7)), l = F().log, woche = l.filter(x => x.datum >= mo).reduce((s, x) => s + x.min, 0);
    let serie = 0; for (let t = h; l.some(x => x.datum === t); t = Z.plusTage(t, -1)) serie++;
    return { woche, serie };
  }
  function wFokus() {
    const lauf = fokusLaeuft(), s = fokusStats(), m = st.fokusMin || F().min || 25;
    if (lauf) { const rest = Math.max(0, Math.round((new Date(lauf.datum + 'T' + lauf.ende) - new Date()) / 60000)), ges = Math.max(1, Math.round((new Date(lauf.datum + 'T' + lauf.ende) - new Date(lauf.datum + 'T' + lauf.start)) / 60000));
      return `<h3>${AS.i('timer')}Fokus<span class="mini bx-mono">läuft</span></h3><div class="bx-fk"><div class="bx-ring" style="--p:${1 - rest / ges}"><b class="bx-zahl disp">${rest}</b><small>min</small></div><div><b>${AS.esc(lauf.titel.replace(/^Fokus: /, ''))}</b><span class="mini">bis ${lauf.ende} Uhr, die Insel oben zählt mit</span><button class="btn klein" data-bx="f-stopp">Beenden</button></div></div>`; }
    return `<h3>${AS.i('timer')}Fokus<span class="mini bx-mono">${s.woche ? Math.floor(s.woche / 60) + ':' + String(s.woche % 60).padStart(2, '0') + ' h Woche' : 'diese Woche'}${s.serie > 1 ? ' · ' + s.serie + ' Tage Serie' : ''}</span></h3>
      <div class="bx-fk"><div class="bx-ring" style="--p:${m / 90}"><b class="bx-zahl disp" data-bx-fm>${m}</b><small>min</small></div>
        <div class="bx-fr"><div class="bx-sl" data-kein-lang data-bx="f-sl" role="slider" tabindex="0" aria-label="Minuten" aria-valuemin="5" aria-valuemax="90" aria-valuenow="${m}"><i style="--p:${(m - 5) / 85}"></i><b style="--p:${(m - 5) / 85}"></b></div>
        <input class="bx-fth" data-bx="f-thema" placeholder="Woran? z. B. Kommunalrecht" maxlength="40" value="${AS.esc(st.fokusThema || F().thema || '')}">
        <button class="btn voll klein" data-bx="f-start">${AS.i('play')}Start</button></div></div>`;
  }
  function fokusSetzen(el, m) {
    m = Math.max(5, Math.min(90, Math.round(m / 5) * 5)); if (m === st.fokusMin) return; st.fokusMin = m;
    const z = el.querySelector('[data-bx-fm]'); if (z) z.textContent = m;
    const r = el.querySelector('.bx-ring'); if (r) r.style.setProperty('--p', m / 90);
    el.querySelectorAll('.bx-sl i,.bx-sl b').forEach(x => x.style.setProperty('--p', (m - 5) / 85));
    const sl = el.querySelector('.bx-sl'); if (sl) sl.setAttribute('aria-valuenow', m);
    if (navigator.vibrate && !fein()) navigator.vibrate(4);
  }
  function fokusStart() {
    const m = st.fokusMin || 25, jetzt = new Date(), start = hm(jetzt), thema = (st.fokusThema || '').trim() || 'Fokus';
    S.aendern(d => { d.fokus = d.fokus || { log: [] }; d.fokus.min = m; d.fokus.thema = st.fokusThema || ''; d.fokus.log.push({ datum: Z.heute(), min: m }); d.fokus.log = d.fokus.log.slice(-400);
      d.termine.push({ id: S.id(), titel: 'Fokus: ' + thema, datum: Z.heute(), start, ende: plusMin(start, m), kat: 'privat', fokus: true }); }, 'bausteine-still');
    if (AS.insel) AS.insel.aktualisieren(); zeichne('fokus'); AS.ton('erledigt');
  }

  /* ---------- Lebensrad ---------- */
  const BER = ['Körper', 'Kopf', 'Ausbildung', 'Geld', 'Familie', 'Freunde', 'Spaß', 'Wachsen'];
  const LR = () => (S.d.lebensrad = S.d.lebensrad || { bereiche: BER.slice(), werte: {} });
  const lrMonat = () => Z.heute().slice(0, 7);
  function lrWerte() { const l = LR(), m = lrMonat(); if (l.werte[m]) return l.werte[m].slice(); const alt = Object.keys(l.werte).sort().pop(); return alt ? l.werte[alt].slice() : [5, 5, 5, 5, 5, 5, 5, 5]; }
  const R = 78, CX = 110, CY = 100;
  const punkt = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 4, r = R * v / 10; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };
  function lrSvg(w, namen) {
    const ring = f => [...Array(8)].map((_, i) => punkt(i, f).join(',')).join(' '), poly = w.map((v, i) => punkt(i, v).join(',')).join(' '), gross = !fein();
    return `<svg class="bx-lr" viewBox="-10 -6 240 214" role="img" aria-label="Lebensrad: ${namen.map((n, i) => n + ' ' + w[i]).join(', ')}">
      <g class="bx-lr-netz">${[10, 6.67, 3.33].map(f => `<polygon points="${ring(f)}"/>`).join('')}${[...Array(8)].map((_, i) => `<line x1="${CX}" y1="${CY}" x2="${punkt(i, 10)[0]}" y2="${punkt(i, 10)[1]}"/>`).join('')}</g>
      <polygon class="bx-lr-f" points="${poly}"/>
      ${w.map((v, i) => { const [x, y] = punkt(i, v); return `<g class="bx-lr-p" data-lr="${i}"><circle r="${gross ? 18 : 12}" cx="${x}" cy="${y}" fill="transparent"/><circle class="bx-lr-k" r="4.5" cx="${x}" cy="${y}"/></g>`; }).join('')}
      ${namen.map((n, i) => { const [x, y] = punkt(i, 12.6); return `<text x="${x}" y="${y + 3}" text-anchor="middle">${AS.esc(n.toUpperCase())} ${w[i]}</text>`; }).join('')}</svg>`;
  }
  function lrSatz(w, n) { const min = Math.min(...w), max = Math.max(...w); if (min === max) return 'Zieh die Punkte oder Balken, um dich einzuschätzen'; const s = n.filter((_, i) => w[i] === min); return 'Am schwächsten gerade: ' + (s.length > 3 ? s.slice(0, 3).join(', ') + ' …' : s.join(', ')); }
  function wLebensrad() {
    const w = lrWerte(), n = LR().bereiche, min = Math.min(...w), schwach = n.filter((_, i) => w[i] === min);
    return `<h3>${AS.i('chart-polar')}Lebensrad<span class="mini bx-mono">${Z.MONATE[+lrMonat().slice(5) - 1]}</span><button class="btn klein" data-bx="lr-namen">Bereiche</button></h3>
      <div class="bx-lrw" data-kein-lang><div class="bx-lrs">${lrSvg(w, n)}</div>
      <div class="bx-lrb">${n.map((x, i) => `<div class="bx-lrz"><span>${AS.esc(x)}</span><div class="bx-seg" data-lrseg="${i}">${[...Array(10)].map((_, k) => `<i class="${k < w[i] ? 'an' : ''}" data-v="${k + 1}"></i>`).join('')}</div><b>${w[i]}</b></div>`).join('')}</div></div>
      <p class="mini bx-mono bx-lrh">${lrSatz(w, n)}</p>`;
  }
  function lrLive(el, w) {
    const n = LR().bereiche, f = el.querySelector('.bx-lr-f'); if (f) f.setAttribute('points', w.map((v, i) => punkt(i, v).join(',')).join(' '));
    el.querySelectorAll('.bx-lr-p').forEach(g => { const i = +g.dataset.lr, [x, y] = punkt(i, w[i]); g.querySelectorAll('circle').forEach(c => { c.setAttribute('cx', x); c.setAttribute('cy', y); }); });
    el.querySelectorAll('.bx-lr text').forEach((t, i) => t.textContent = n[i].toUpperCase() + ' ' + w[i]);
    el.querySelectorAll('.bx-lrz').forEach((z, i) => { z.querySelectorAll('.bx-seg i').forEach((s, k) => s.classList.toggle('an', k < w[i])); z.querySelector('b').textContent = w[i]; });
    const h = el.querySelector('.bx-lrh'); if (h) h.textContent = lrSatz(w, n);
  }
  const lrSpeichern = w => still(d => { d.lebensrad = d.lebensrad || { bereiche: BER.slice(), werte: {} }; d.lebensrad.werte[lrMonat()] = w.slice(); });
  function lrNamen() {
    const n = LR().bereiche.slice();
    AS.fenster(`<h2 class="disp">Bereiche</h2><p class="mini" style="margin-top:-4px">Acht Bereiche deines Lebens. Benenne sie, wie es für dich passt.</p><div class="bx-lrn">${n.map((x, i) => `<input data-lrn="${i}" value="${AS.esc(x)}" maxlength="16">`).join('')}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="lrn-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#lrn-ok', el).onclick = () => { const l = [...el.querySelectorAll('[data-lrn]')].map((f, i) => f.value.trim() || BER[i]); still(d => { d.lebensrad = d.lebensrad || { werte: {} }; d.lebensrad.bereiche = l; }); zu(); zeichne('lebensrad'); AS.ton('erledigt'); };
    });
  }

  /* ---------- Jahr in Pixeln ---------- */
  function wPixel() {
    const j = new Date().getFullYear(), h = Z.heute(), start = new Date(j, 0, 1), ver = (start.getDay() + 6) % 7, tage = (new Date(j, 11, 31) - start) / 864e5 + 1;
    const zellen = [...Array(ver)].map(() => '<i class="leer3"></i>');
    let n = 0, da = 0;
    for (let k = 0; k < tage; k++) { const d = new Date(j, 0, 1 + k), iso = Z.iso(d), s = (S.d.journal[iso] || {}).stimmung, zuk = iso > h; if (s) { n += s; da++; }
      zellen.push(`<i class="${zuk ? 'zuk' : s ? 's' + s : 'ohne'} ${iso === h ? 'heute' : ''}" style="--d:${Math.round(k * 2.2)}ms" title="${d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}${s ? ': ' + ['', 'schlecht', 'mäh', 'okay', 'gut', 'super'][s] : ''}"></i>`); }
    const an = !st.pixelGezeigt && !ruhig(); st.pixelGezeigt = true;
    return `<h3>${AS.i('squares-four')}${j} in Pixeln<span class="mini bx-mono">${da ? da + ' Tage · Ø ' + ['', 'schlecht', 'mäh', 'okay', 'gut', 'super'][Math.round(n / da)] : 'Stimmung aus dem Journal'}</span></h3>
      <div class="bx-px ${an ? 'welle' : ''}" data-kein-lang>${zellen.join('')}</div>
      <div class="bx-pxl mini bx-mono"><span><i class="ohne"></i>noch nichts</span><span><i class="s1"></i>schwer</span><span><i class="s3"></i>okay</span><span><i class="s5"></i>super</span></div>`;
  }

  /* ---------- Woche ---------- */
  function wWoche() {
    const h = Z.heute(), mo = Z.plusTage(h, -((Z.datum(h).getDay() + 6) % 7) + st.wocheOff * 7), tage = [...Array(7)].map((_, i) => Z.plusTage(mo, i));
    const kf = t => { const k = (S.d.kategorien || []).find(x => x.id === t.kat); return k ? k.farbe : 'var(--akzent)'; };
    const tl = iso => S.d.termine.filter(t => t.datum === iso || (t.bis && t.datum < iso && t.bis >= iso)).map(t => ({ t, ser: false })).concat((AS.wiederholTermine ? AS.wiederholTermine(iso) : []).map(t => ({ t, ser: true }))).sort((a, b) => (a.t.start || '').localeCompare(b.t.start || ''));
    return `<h3>${AS.i('calendar-blank')}Woche<span class="mini bx-mono">${Z.datum(mo).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })} bis ${Z.datum(tage[6]).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</span><button class="rund mini-r" data-bx="wo-z" aria-label="Woche zurück">${AS.i('caret-left')}</button><button class="rund mini-r" data-bx="wo-v" aria-label="Woche weiter">${AS.i('caret-right')}</button></h3>
      <div class="bx-wo" data-kein-lang>${tage.map(iso => { const at = AS.arbeitsTag ? AS.arbeitsTag(iso) : null; return `<div class="bx-wt ${iso === h ? 'heute' : ''}" data-wtag="${iso}"><b class="bx-zahl disp">${+iso.slice(8)}</b><small class="bx-mono">${Z.datum(iso).toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}${at && at.art !== 'frei' ? ' · ' + AS.esc(at.text.split(' ')[0]) : ''}</small>
        ${tl(iso).slice(0, 5).map(({ t, ser }) => `<div class="bx-ev ${ser || t.bis ? 'fest' : ''}" ${ser || t.bis ? '' : `data-ev="${t.id}"`} style="--c:${kf(t)}" title="${AS.esc(t.titel)}${ser ? ' (Serie, im Kalender verschieben)' : ''}">${t.start ? `<small>${t.start}</small>` : ''}${AS.esc(t.titel)}</div>`).join('')}</div>`; }).join('')}</div>
      <p class="mini bx-woh">${fein() ? 'Termine mit der Maus auf einen anderen Tag ziehen.' : 'Termin lange drücken, dann auf einen anderen Tag ziehen.'}</p>`;
  }
  /* Ziehen: Maus sofort nach 4 px, Finger nach 420 ms langem Drücken */
  let zug = null;
  function zugStart(ev, x, y) {
    const r = ev.getBoundingClientRect(), g = ev.cloneNode(true); g.classList.add('bx-geist'); g.style.width = r.width + 'px'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px'; document.body.appendChild(g);
    ev.classList.add('bx-weg'); zug = { ev, g, dx: x - r.left, dy: y - r.top, ziel: null, box: ev.closest('.bx-wo') }; if (navigator.vibrate && !fein()) navigator.vibrate(12); AS.ton('auf');
  }
  function zugBewegen(x, y) {
    if (!zug) return; zug.g.style.left = (x - zug.dx) + 'px'; zug.g.style.top = (y - zug.dy) + 'px';
    /* Am Rand der Woche mitscrollen (Handy: Tage liegen nebeneinander und scrollen seitlich) */
    if (zug.box && zug.box.scrollWidth > zug.box.clientWidth) { const b = zug.box.getBoundingClientRect(); if (x > b.right - 36) zug.box.scrollLeft += 14; else if (x < b.left + 36) zug.box.scrollLeft -= 14; }
    zug.g.style.pointerEvents = 'none'; const t = document.elementFromPoint(x, y), w = t && t.closest('[data-wtag]');
    document.querySelectorAll('.bx-wt.ziel').forEach(e => e !== w && e.classList.remove('ziel')); if (w) w.classList.add('ziel'); zug.ziel = w ? w.dataset.wtag : null;
  }
  function zugEnde() {
    if (!zug) return; const { ev, g, ziel } = zug; zug = null; g.remove(); ev.classList.remove('bx-weg'); document.querySelectorAll('.bx-wt.ziel').forEach(e => e.classList.remove('ziel'));
    const id = ev.dataset.ev, alt = (S.d.termine.find(t => t.id === id) || {}).datum;
    if (ziel && id && ziel !== alt) { still(d => { const t = d.termine.find(x => x.id === id); if (t) t.datum = ziel; }); AS.ton('erledigt'); AS.hinweis('Auf ' + Z.datum(ziel).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + ' verschoben'); }
    zeichne('woche');
  }

  /* ---------- Ereignisse ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bx]'); if (!b || !b.closest('.wg') || b.tagName === 'INPUT' || b.tagName === 'TEXTAREA' || b.classList.contains('bx-sl')) return; const a = b.dataset.bx, wg = b.closest('.wg'); e.stopPropagation();
    if (a === 'sortieren') { e.stopPropagation(); return sortieren(wg); }
    if (a === 't3-ok') { const id = b.dataset.id; let ref = null; still(d => { const x = (d.top3[Z.heute()] || []).find(y => y.id === id); if (x) { x.ok = !x.ok; ref = x.ok && x.aufgabe; if (ref) { const a2 = d.aufgaben.find(y => y.id === ref); if (a2) { a2.erledigt = true; a2.erledigtAm = Z.heute(); } } } }); AS.ton('erledigt'); if (!ruhig()) b.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); setTimeout(() => zeichne('top3'), ruhig() ? 0 : 200); return; }
    if (a === 't3-weg') { still(d => { d.top3[Z.heute()] = (d.top3[Z.heute()] || []).filter(x => x.id !== b.dataset.id); }); zeichne('top3'); return; }
    if (a === 't3-auf') { const au = S.d.aufgaben.find(x => x.id === b.dataset.id); if (au) still(d => { d.top3 = d.top3 || {}; (d.top3[Z.heute()] = d.top3[Z.heute()] || []).push({ id: S.id(), text: au.titel, ok: false, aufgabe: au.id }); }); zeichne('top3'); AS.ton('klick'); return; }
    if (a === 'tr-plus') return trinken(b.dataset.g, 1);
    if (a === 'tr-minus') return trinken(b.dataset.g, -1);
    if (a === 's-plus') return schlaf(.5);
    if (a === 's-minus') return schlaf(-.5);
    if (a === 'f-start') return fokusStart();
    if (a === 'f-stopp') { const l = fokusLaeuft(); if (l) { const jetzt = hm(new Date()); still(d => { const t = d.termine.find(x => x.id === l.id); if (t) t.ende = jetzt; }); } if (AS.insel) AS.insel.aktualisieren(); zeichne('fokus'); AS.ton('zu'); return; }
    if (a === 'lr-namen') { e.stopPropagation(); return lrNamen(); }
    if (a === 'wo-z' || a === 'wo-v') { st.wocheOff += a === 'wo-v' ? 1 : -1; zeichne('woche'); AS.ton('klick'); return; }
  }, true);
  document.addEventListener('input', e => {
    const a = e.target.dataset && e.target.dataset.bx;
    if (a === 'kopf') { st.zeilen = e.target.value; clearTimeout(st.kopfTimer); st.kopfTimer = setTimeout(kopfSpeichern, 500); const wg = e.target.closest('.wg'), c = wg && wg.querySelector('.bx-chips'), s = wg && wg.querySelector('.bx-sort'); if (c) c.innerHTML = chipsHtml(); if (s) s.disabled = !e.target.value.trim(); }
    if (a === 'f-thema') st.fokusThema = e.target.value;
  });
  document.addEventListener('keydown', e => {
    const a = e.target.dataset && e.target.dataset.bx;
    if (a === 't3-neu' && e.key === 'Enter' && e.target.value.trim()) { const v = e.target.value.trim(); still(d => { d.top3 = d.top3 || {}; (d.top3[Z.heute()] = d.top3[Z.heute()] || []).push({ id: S.id(), text: v, ok: false }); }); zeichne('top3'); AS.ton('klick'); const f = document.querySelector('[data-wid="top3"] [data-bx="t3-neu"]'); if (f) f.focus(); }
    if (a === 'kopf' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); sortieren(e.target.closest('.wg')); }
    if (a === 'f-sl' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); fokusSetzen(e.target.closest('.wg'), (st.fokusMin || 25) + (e.key === 'ArrowRight' ? 5 : -5)); }
  });
  /* Zeiger: Fokus-Regler, Lebensrad (Punkte und Balken), Woche mit Maus */
  let zieh = null;
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('.raster.bearbeiten')) return;
    const sl = e.target.closest('.bx-sl'); if (sl) { e.preventDefault(); zieh = { art: 'fokus', el: sl, wg: sl.closest('.wg') }; sl.setPointerCapture && sl.setPointerCapture(e.pointerId); sl.classList.add('zieht'); fokusZiehen(e); return; }
    const lp = e.target.closest('.bx-lr-p'); if (lp) { e.preventDefault(); zieh = { art: 'lr', i: +lp.dataset.lr, svg: lp.ownerSVGElement, wg: lp.closest('.wg'), w: lrWerte() }; lp.classList.add('zieht'); return; }
    const sg = e.target.closest('.bx-seg'); if (sg) { e.preventDefault(); zieh = { art: 'seg', i: +sg.dataset.lrseg, el: sg, wg: sg.closest('.wg'), w: lrWerte() }; segZiehen(e); return; }
    const ev = e.target.closest('[data-ev]'); if (ev && e.pointerType === 'mouse') { zieh = { art: 'ev-maus', ev, x: e.clientX, y: e.clientY, los: false }; }
  });
  function fokusZiehen(e) { const r = zieh.el.getBoundingClientRect(), p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); fokusSetzen(zieh.wg, 5 + p * 85); }
  function segZiehen(e) { const r = zieh.el.getBoundingClientRect(), v = Math.max(1, Math.min(10, Math.ceil((e.clientX - r.left) / r.width * 10))); if (zieh.w[zieh.i] !== v) { zieh.w[zieh.i] = v; lrLive(zieh.wg, zieh.w); } }
  document.addEventListener('pointermove', e => {
    if (!zieh) return;
    if (zieh.art === 'fokus') return fokusZiehen(e);
    if (zieh.art === 'seg') return segZiehen(e);
    if (zieh.art === 'lr') { const pt = zieh.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(zieh.svg.getScreenCTM().inverse()), a = -Math.PI / 2 + zieh.i * Math.PI / 4, proj = (p.x - CX) * Math.cos(a) + (p.y - CY) * Math.sin(a), v = Math.max(1, Math.min(10, Math.round(proj / R * 10))); if (zieh.w[zieh.i] !== v) { zieh.w[zieh.i] = v; lrLive(zieh.wg, zieh.w); if (navigator.vibrate && !fein()) navigator.vibrate(3); } return; }
    if (zieh.art === 'ev-maus') { if (!zieh.los && Math.hypot(e.clientX - zieh.x, e.clientY - zieh.y) > 4) { zieh.los = true; zugStart(zieh.ev, e.clientX, e.clientY); } if (zieh.los) zugBewegen(e.clientX, e.clientY); }
  });
  const ziehEnde = () => {
    if (!zieh) return; const z = zieh; zieh = null;
    if (z.art === 'fokus') { z.el.classList.remove('zieht'); still(d => { d.fokus = d.fokus || { log: [] }; d.fokus.min = st.fokusMin; }); }
    if (z.art === 'lr' || z.art === 'seg') { lrSpeichern(z.w); AS.ton('klick'); document.querySelectorAll('.bx-lr-p.zieht').forEach(x => x.classList.remove('zieht')); }
    if (z.art === 'ev-maus') { if (z.los) zugEnde(); else location.hash = '#/kalender'; }
  };
  document.addEventListener('pointerup', ziehEnde); document.addEventListener('pointercancel', ziehEnde);
  /* Finger: langes Drücken auf einen Termin, dann ziehen (Scrollen bleibt sonst normal) */
  let lang = null;
  document.addEventListener('touchstart', e => {
    const ev = e.target.closest('[data-ev]'); if (!ev || e.target.closest('.raster.bearbeiten')) return; const t = e.touches[0];
    lang = { ev, x: t.clientX, y: t.clientY, an: false, timer: setTimeout(() => { if (!lang) return; lang.an = true; zugStart(ev, lang.x, lang.y); }, 420) };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!lang) return; const t = e.touches[0];
    if (!lang.an) { if (Math.hypot(t.clientX - lang.x, t.clientY - lang.y) > 8) { clearTimeout(lang.timer); lang = null; } return; }
    e.preventDefault(); zugBewegen(t.clientX, t.clientY);
  }, { passive: false });
  const langEnde = e => { if (!lang) return; clearTimeout(lang.timer); const an = lang.an; lang = null; if (an) { e.preventDefault && e.cancelable && e.preventDefault(); zugEnde(); } };
  document.addEventListener('touchend', langEnde); document.addEventListener('touchcancel', langEnde);
  /* Sicherheitsnetz: bleibt ein Geist hängen (Seite neu gezeichnet), räumt ihn der nächste Fingertipp weg */
  document.addEventListener('pointerdown', () => { if (!zug && !lang) document.querySelectorAll('.bx-geist').forEach(g => g.remove()); }, true);
  /* Langes Drücken auf einen Termin soll kein Kontextmenü des Systems öffnen */
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.bx-ev[data-ev]')) e.preventDefault(); });

  /* Fokus-Widget jede Minute auffrischen, solange ein Fokus läuft */
  setInterval(() => { if (document.querySelector('[data-wid="fokus"]') && fokusLaeuft()) zeichne('fokus'); }, 30000);

  if (AS.WIDGETS) Object.assign(AS.WIDGETS, {
    kopffrei: { name: 'Kopf frei', icon: 'brain', w: 2, h: 1, render: wKopf },
    top3: { name: 'Top 3 heute', icon: 'list-numbers', w: 2, h: 1, render: wTop3 },
    wasser: { name: 'Getränke', icon: 'drop', w: 2, h: 1, render: wWasser },
    schlaf: { name: 'Schlaf', icon: 'moon-stars', w: 1, h: 1, render: wSchlaf },
    fokus: { name: 'Fokus', icon: 'timer', w: 2, h: 1, render: wFokus },
    lebensrad: { name: 'Lebensrad', icon: 'chart-polar', w: 2, h: 2, render: wLebensrad },
    pixel: { name: 'Jahr in Pixeln', icon: 'squares-four', w: 4, h: 1, render: wPixel },
    woche: { name: 'Woche', icon: 'calendar-blank', w: 4, h: 1, render: wWoche }
  });
})();
