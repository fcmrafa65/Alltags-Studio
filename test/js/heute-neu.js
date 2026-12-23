/* Heute-Seite mit eigenem Bild (v0.49)
   Tagesablauf als Linie, darunter die nächsten Tage, To-dos, Ausgaben, Wetter und der nächste Geburtstag.
   · Die bisherige Ansicht mit den Widgets bleibt über „Meine Widgets“ erreichbar.
   · Das Bild liegt nur auf diesem Gerät (eigene IndexedDB), es wird weder abgeglichen noch hochgeladen.
   · Doppelungen: mit Uhrzeit nur im Tagesablauf, ohne Uhrzeit nur bei den To-dos, später nur unter „Danach“.
   · Neue Daten: aufgaben[].plan = { datum, zeit } (eingeplantes To-do), heuteStand = { datum, ok, offen }, dopplungOk = [Paare]. */
(function () {
  const S = AS.store, Z = AS.zeit;
  // Die App springt beim Öffnen einer Seite selbst nach oben; die Wiederherstellung des Browsers landete sonst mitten in der Seite
  try { history.scrollRestoration = 'manual'; } catch (e) { }
  const EXTRA = {"tree-evergreen": "<svg viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M32,192l56-72H48L128,16l80,104H168l56,72Z\" opacity=\".38\" class=\"duo\"/><path d=\"M230.31,187.09,184.36,128H208a8,8,0,0,0,6.34-12.88l-80-104a8,8,0,0,0-12.68,0l-80,104A8,8,0,0,0,48,128H71.64L25.69,187.09A8,8,0,0,0,32,200h88v40a8,8,0,0,0,16,0V200h88a8,8,0,0,0,6.31-12.91ZM48.36,184l46-59.09A8,8,0,0,0,88,112H64.25L128,29.12,191.75,112H168a8,8,0,0,0-6.31,12.91L207.64,184Z\"/></svg>", "credit-card": "<svg viewBox=\"0 0 256 256\" fill=\"currentColor\"><path d=\"M232,96v96a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V96Z\" opacity=\".38\" class=\"duo\"/><path d=\"M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,16V88H32V64Zm0,128H32V104H224v88Zm-16-24a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h32A8,8,0,0,1,208,168Zm-64,0a8,8,0,0,1-8,8H120a8,8,0,0,1,0-16h16A8,8,0,0,1,144,168Z\"/></svg>"};
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], esc = AS.esc;
  const ic = k => AS.ICONS[k] || EXTRA[k] || (S.d.symbole || {})[k] || AS.ICONS['calendar-blank'];
  const i = k => `<span class="hn-i" aria-hidden="true">${ic(k)}</span>`;
  const ruhig = () => S.d.einstellungen.wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const breit = () => innerWidth > 760;
  const min = hm => { const [h, m] = String(hm).split(':').map(Number); return h * 60 + (m || 0); };
  const uhr = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m % 60)).padStart(2, '0');
  const jetztMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const vib = n => { if ((S.d.einstellungen.bedienung || {}).haptik !== false) try { navigator.vibrate && navigator.vibrate(n); } catch (e) { } };
  const HAKEN = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M8 15.5l5 5L22 10.5" fill="none" stroke="var(--hn-rd)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ANSICHT = 'alltags-studio-heute-ansicht', HINWEIS = 'alltags-studio-heute-bildhinweis';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const neuAn = () => ls(ANSICHT) !== 'widgets';
  const st = { main: null, tag: '', t: jetztMin(), vorschau: false, tab: 'heute', tabVon: '', wahl: null, tagAuf: null, geld: null, stunde: null, feld: false, wann: 'heute', gebAuf: false };
  let H = [], M = [], zieht = false;
  // eigene Änderungen melden sich leise, damit die Seite nicht mitten in der Bewegung neu gezeichnet wird
  const aendern = fn => { S.aendern(fn, 'heute-still'); if (AS.mitteilungenBald) AS.mitteilungenBald(); };

  /* ---------- Farben und Symbole ---------- */
  function farbTon(hex) { const m = /^#([0-9a-f]{6})/i.exec(hex || ''); if (!m) return 'pr'; const n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, x = Math.max(r, g, b), d = x - Math.min(r, g, b); if (d < 24) return 'gr'; const h = 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4); return h >= 185 && h < 265 ? 'am' : h >= 80 && h < 185 ? 'fu' : h >= 265 && h < 345 ? 'ed' : 'pr'; }
  const KAT = { amt: 'am', schule: 'am', sport: 'fu', fcm: 'fu', privat: 'pr', geb: 'pr' };
  const EDIT = /\b(edits?|amv|reels?|video|schnitt|posten|posting|thumbnail)\b/i;
  const ton = (kat, titel) => EDIT.test(titel || '') ? 'ed' : KAT[kat] || (kat ? farbTon(S.kat(kat).farbe) : 'pr');
  const BILDER = [[/berichtsheft|notiz|schreiben/i, 'note-pencil'], [/einkauf|rewe|edeka|lidl|aldi|supermarkt/i, 'shopping-cart'], [/zahn/i, 'tooth'], [/arzt|praxis|klinik|impf/i, 'first-aid'], [/friseur|haare/i, 'scissors'], [/training|fitness|laufen/i, 'barbell'], [/fußball|fussball|spiel\b|turnier|stadion|kaiserpfalz|fcm/i, 'soccer-ball'], [/heiligabend|weihnacht|advent|tanne/i, 'tree-evergreen'], [/geschenk|bescherung/i, 'gift'], [/geburtstag/i, 'cake'], [EDIT, 'film-strip'], [/essen|restaurant|grill|frühstück|brunch/i, 'fork-knife'], [/kaffee|café/i, 'coffee'], [/rechnung|bezahl|zahlen|überweis/i, 'credit-card'], [/tank/i, 'gas-pump'], [/auto|werkstatt|tüv|fahrt|fahren/i, 'car'], [/müll|tonne/i, 'trash'], [/putz|saug|wisch/i, 'broom'], [/zimmer|aufräum|wohnung/i, 'house'], [/anruf|telefon/i, 'phone'], [/mail|brief|\bpost\b/i, 'envelope-simple'], [/paket|karton/i, 'package'], [/druck/i, 'printer'], [/lernen|klausur|skript|schule|prüfung/i, 'student'], [/urlaub|flug|reise/i, 'airplane'], [/kino|film|serie/i, 'film-strip'], [/zock|gaming/i, 'game-controller'], [/konzert|musik/i, 'music-note'], [/geld|sparen/i, 'wallet'], [/buch|lesen/i, 'book-open']];
  const bildFuer = (titel, kat, eigen) => { const t = BILDER.find(b => b[0].test(titel || '')); return t ? t[1] : eigen || (kat ? S.kat(kat).icon : '') || 'check-square'; };

  /* ---------- Daten eines Tages ---------- */
  const zeitVon = (a, iso) => a.plan && a.plan.datum === iso ? a.plan.zeit : a.erinnerung && a.erinnerung.datum === iso && a.erinnerung.zeit ? a.erinnerung.zeit : a.zeit && a.faellig === iso ? a.zeit : '';
  const amTag = z => { if (!z) return ''; const d = new Date(z); return String(z).length > 10 && !isNaN(d) ? Z.iso(d) : String(z).slice(0, 10); };
  const stand = () => { const h = S.d.heuteStand; return h && h.datum === Z.heute() ? h : { ok: [], offen: [] }; };
  function tagesDaten(iso) {
    const heute = Z.heute(), l = [], ganz = [], h = iso === heute ? stand() : { ok: [], offen: [] };
    const alle = AS.termineAm(iso);
    alle.forEach(t => {
      const kat = t.kat || 'privat', c = ton(kat, t.titel), bild = bildFuer(t.titel, kat, t.icon);
      if (!t.start || (t.bis && t.bis > t.datum)) { ganz.push({ id: t.id, n: t.titel, ic: bild, c, geb: String(t.id).startsWith('v-g-') }); return; }
      const z = min(t.start), e = t.ende && min(t.ende) > z ? min(t.ende) : Math.min(1439, z + 60);
      l.push({ key: 't:' + t.id, art: 'termin', id: t.id, z, e, n: t.titel, ic: bild, c, x: [t.ort, t.notiz].filter(Boolean).join(', ').slice(0, 140) || S.kat(kat).name, auto: true, ok: h.ok.includes(t.id) ? true : h.offen.includes(t.id) ? false : undefined, fest: !!t.virtuell || !!t.wdh || AS.istVorkommen && AS.istVorkommen(t.id), seite: t.seite });
    });
    const at = AS.arbeitsTag && AS.arbeitsTag(iso);
    if (at && (at.art === 'amt' || at.art === 'schule')) {
      const name = at.art === 'schule' ? 'Berufsschule' : 'Amt', id = 'arbeit-' + iso;
      // Steht das Amt schon als eigener Termin da, kommt es nicht noch einmal dazu
      const da = alle.some(t => (at.art === 'schule' ? /berufsschule/i : /\bamt\b/i).test(t.titel) && (!t.start || !at.von || Math.abs(min(t.start) - min(at.von)) <= 60));
      if (!da && at.von && at.bis) l.push({ key: 'a:' + id, art: 'arbeit', id, z: min(at.von), e: min(at.bis), n: name, ic: at.art === 'schule' ? 'graduation-cap' : 'briefcase', c: 'am', x: at.art === 'schule' ? 'aus deinem Stundenplan' : 'aus deinen Arbeitszeiten', auto: true, ok: h.ok.includes(id) ? true : h.offen.includes(id) ? false : undefined, fest: true, seite: 'ausbildung' });
      else if (!da) ganz.push({ id, n: name, ic: 'briefcase', c: 'am' });
    } else if (at && at.text) ganz.push({ id: 'frei-' + iso, n: at.text, ic: at.art === 'krank' ? 'first-aid' : 'sun', c: 'fu' });
    if (!at || at.art !== 'frei') { const f = AS.feiertag && AS.feiertag(iso); if (f && ![...ganz, ...l].some(x => norm(x.n).includes(norm(f.name)))) ganz.unshift({ id: 'ft-' + iso, n: f.name, ic: bildFuer(f.name, '', 'star'), c: 'pr' }); }
    ((S.d.kreativ || {}).karten || []).filter(k => k.geplant === iso && k.stufe !== 'online').forEach(k => ganz.push({ id: 'k-' + k.id, n: 'Posten: ' + k.titel, ic: 'video-camera', c: 'ed' }));
    const punkt = (a, art) => {
      const zeit = zeitVon(a, iso); if (!zeit) return;
      const z = min(zeit); if (a.erledigt && amTag(a.erledigtAm) !== heute) return; if (a.erledigt && iso !== heute) return;
      l.push({ key: art[0] + ':' + a.id, art, id: a.id, z, e: Math.min(1439, z + (art === 'aufgabe' ? 30 : 15)), n: a.titel, ic: bildFuer(a.titel, a.kat, art === 'aufgabe' ? '' : 'bell'), c: ton(a.kat || (AS.aufgabeKat && AS.aufgabeKat(a.titel)) || 'privat', a.titel), x: (a.notiz || '').slice(0, 140) || (art === 'aufgabe' ? 'aus deinen To-dos' : 'Erinnerung'), auto: false, ok: !!a.erledigt });
    };
    S.d.aufgaben.forEach(a => punkt(a, 'aufgabe')); (S.d.erinnerungen || []).forEach(a => punkt(a, 'erinnerung'));
    l.sort((a, b) => a.z - b.z || a.e - b.e);
    // Überschneidungen: Termine innerhalb der Arbeits- oder Schulzeit zählen nicht
    l.forEach((s, n) => { const v = l.slice(0, n).find(x => x.art !== 'arbeit' && s.art !== 'arbeit' && !/^(amt|berufsschule)\b/i.test(x.n) && x.e > s.z); if (v) s.mit = v.n; });
    return { l, ganz };
  }
  function todos() {
    const heute = Z.heute(), auf = [], rein = (a, art) => {
      const faellig = art === 'aufgabe' ? a.spalte === 'heute' || (a.faellig && a.faellig <= heute) : a.faellig && a.faellig <= heute;
      if (a.erledigt ? amTag(a.erledigtAm) !== heute : !faellig) return;
      if (zeitVon(a, heute)) return;
      const n = !a.erledigt && a.faellig && a.faellig < heute ? -Z.tageBis(a.faellig) : 0;
      auf.push({ id: a.id, art, n: a.titel, ok: !!a.erledigt, ueber: n, w: !!a.wichtig, ic: bildFuer(a.titel, a.kat, art === 'aufgabe' ? '' : 'bell'), c: ton(a.kat || (AS.aufgabeKat && AS.aufgabeKat(a.titel)) || 'privat', a.titel) });
    };
    S.d.aufgaben.forEach(a => rein(a, 'aufgabe')); (S.d.erinnerungen || []).forEach(a => rein(a, 'erinnerung'));
    return auf.map((x, n) => [x, n]).sort((p, q) => p[0].ok - q[0].ok || q[0].w - p[0].w || q[0].ueber - p[0].ueber || p[1] - q[1]).map(x => x[0]);
  }
  const eintrag = (d, x) => (x.art === 'aufgabe' ? d.aufgaben : x.art === 'erinnerung' ? d.erinnerungen : d.termine).find(y => y.id === x.id);
  const kopie = x => JSON.parse(JSON.stringify(x));
  /* Merkt sich Einträge und legt sie bei „Rückgängig“ wieder genau so hin */
  function mitZurueck(text, fn) {
    const v = kopie({ a: S.d.aufgaben, e: S.d.erinnerungen || [], t: S.d.termine, h: S.d.heuteStand || null, r: S.d.archiv });
    aendern(fn); alles();
    AS.hinweis(text, 'Rückgängig', () => { aendern(d => { d.aufgaben = v.a; d.erinnerungen = v.e; d.termine = v.t; d.archiv = v.r; if (v.h) d.heuteStand = v.h; else delete d.heuteStand; }); alles(); });
  }

  /* ---------- Doppelte Einträge ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/\b(um|uhr|am|im|zum|zur|der|die|das|den|heute|morgen|\d{1,2}([:.]\d{2})?)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  function abstand(a, b) { let v = [...Array(b.length + 1).keys()]; for (let x = 1; x <= a.length; x++) { const w = [x]; for (let y = 1; y <= b.length; y++) w[y] = Math.min(v[y] + 1, w[y - 1] + 1, v[y - 1] + (a[x - 1] === b[y - 1] ? 0 : 1)); v = w; } return v[b.length]; }
  function aehnlich(a, b) { a = norm(a); b = norm(b); if (a.length < 3 || b.length < 3) return false; if (a === b) return true; const k = a.length < b.length ? a : b, g = k === a ? b : a; if (k.length >= 5 && k.length / g.length >= .6 && (' ' + g + ' ').includes(' ' + k + ' ')) return true; return g.length >= 6 && 1 - abstand(a, b) / g.length >= .85; }
  function dopplung() {
    const ok = S.d.dopplungOk || [], heute = Z.heute();
    for (let n = 0; n < 7; n++) {
      const iso = Z.plusTage(heute, n), l = [];
      S.d.termine.filter(t => t.datum === iso && !t.wdh && !t.fokus).forEach(t => l.push({ art: 'termin', id: t.id, n: t.titel, zeit: t.start || '' }));
      S.d.aufgaben.filter(a => !a.erledigt && !a.wdh && (a.faellig === iso || (n === 0 && !a.faellig && a.spalte === 'heute') || (a.plan && a.plan.datum === iso))).forEach(a => l.push({ art: 'aufgabe', id: a.id, n: a.titel, zeit: zeitVon(a, iso) }));
      (S.d.erinnerungen || []).filter(a => !a.erledigt && !(a.wdh && a.wdh.art) && a.faellig === iso).forEach(a => l.push({ art: 'erinnerung', id: a.id, n: a.titel, zeit: a.zeit || '' }));
      for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) {
        const a = l[x], b = l[y]; if (!aehnlich(a.n, b.n) || (a.zeit && b.zeit && a.zeit !== b.zeit)) continue;
        const paar = [a.id, b.id].sort().join('+'); if (ok.includes(paar)) continue;
        // bleiben soll der Eintrag mit Uhrzeit, sonst der Termin
        const [gut, weg] = (b.zeit && !a.zeit) ? [b, a] : [a, b]; return { iso, paar, gut, weg };
      }
    }
    return null;
  }
  function frageBau() {
    const k = $('.hn-frage', st.main); if (!k) return; const x = dopplung(); k.hidden = !x; if (!x) { k.innerHTML = ''; return; }
    const art = { termin: 'Termin', aufgabe: 'To-do', erinnerung: 'Erinnerung' }, zeile = y => `<b>${esc(y.n)}</b> (${art[y.art]}${y.zeit ? ', ' + y.zeit + ' Uhr' : ''})`, n = Z.tageBis(x.iso);
    k.innerHTML = `<p>Meinst du dasselbe? ${n === 0 ? 'Heute' : n === 1 ? 'Morgen' : 'Am ' + Z.kurz(x.iso)} stehen ${zeile(x.gut)} und ${zeile(x.weg)}.</p><div class="hn-reihe"><button class="hn-bt hn-h" data-z>Zusammenlegen</button><button class="hn-bt" data-b>Beide behalten</button></div>`;
    $('[data-z]', k).onclick = () => mitZurueck(`Zusammengelegt: ${esc(x.gut.n)}`, d => {
      const alt = eintrag(d, x.weg), neu = eintrag(d, x.gut); if (!alt || !neu) return;
      if (alt.notiz && !neu.notiz) neu.notiz = alt.notiz;
      if (x.weg.art === 'termin') d.termine = d.termine.filter(y => y !== alt); else if (x.weg.art === 'aufgabe') d.aufgaben = d.aufgaben.filter(y => y !== alt); else d.erinnerungen = d.erinnerungen.filter(y => y !== alt);
      S.ins_archiv(x.weg.art === 'termin' ? 'Termine' : x.weg.art === 'aufgabe' ? 'Aufgaben' : 'Erinnerungen', alt.titel, 'zusammengelegt', alt);
    });
    $('[data-b]', k).onclick = () => { aendern(d => { d.dopplungOk = (d.dopplungOk || []).concat(x.paar).slice(-100); }); frageBau(); };
  }

  /* ---------- Tagesablauf ---------- */
  const fertig = s => s.ok === true || (s.ok !== false && s.auto && st.t >= s.e);
  const L = () => st.tab === 'heute' ? H : M;
  const naechste = () => H.find(s => !fertig(s) && s.e > st.t) || H.find(s => !fertig(s));
  const rest = s => { const d = s.z - st.t; return d > 0 ? (d < 60 ? `in ${Math.round(d)} Min` : `in ${Math.floor(d / 60)} Std${Math.round(d % 60) ? ` ${Math.round(d % 60)} Min` : ''}`) : st.t < s.e ? 'läuft gerade' : 'noch offen'; };
  let A0 = 360, B0 = 1380;
  function tagBau() {
    const k = $('#hn-k-tag');
    k.innerHTML = `<h2>${i('clock')}<span>Tagesablauf</span><span class="hn-seg" role="tablist"><i></i>${['heute', 'morgen'].map(x => `<button role="tab" data-tab="${x}">${x === 'heute' ? 'Heute' : 'Morgen'}</button>`).join('')}</span></h2><div class="hn-gz"></div><div class="hn-inh"></div><div class="hn-de" id="hn-det"><div></div></div><div class="hn-nurheute"><div class="hn-tr" role="slider" tabindex="0" aria-label="Uhrzeit durchziehen, nur zum Vorausschauen"><div class="hn-ba"></div><div class="hn-kf"></div></div><div class="hn-zw"><span id="hn-satz" role="status"></span><button id="hn-jetzt">zurück auf jetzt</button></div></div>`;
    $$('[data-tab]', k).forEach(b => b.onclick = () => { st.tab = b.dataset.tab; st.tabVon = 'hand'; st.wahl = null; strahl(true); vib(8); AS.ton('klick'); });
    $('#hn-jetzt').onclick = () => fahr(); zug($('.hn-tr', k));
  }
  function strahl(neu) {
    const k = $('#hn-k-tag'), D = tagesDaten(Z.heute()), Mo = tagesDaten(Z.plusTage(Z.heute(), 1)); H = D.l; M = Mo.l;
    const li = L(), ganz = (st.tab === 'heute' ? D : Mo).ganz, inh = $('.hn-inh', k);
    k.classList.toggle('hn-tab-morgen', st.tab === 'morgen');
    $('.hn-gz', k).innerHTML = ganz.slice(0, 4).map(g => `<span class="hn-${g.c}">${i(g.ic)}${esc(g.n)}</span>`).join('') + (ganz.length > 4 ? `<span>+${ganz.length - 4} weitere</span>` : ''); $('.hn-gz', k).hidden = !ganz.length;
    if (li.length) {
      inh.innerHTML = `<div class="hn-sc"><div class="hn-zl"><div class="hn-ln"></div><div class="hn-lf"></div>${li.map(s => `<button class="hn-st hn-${s.c}" data-key="${esc(s.key)}"><span class="hn-kr">${i(s.ic)}${s.mit ? `<span class="hn-wa">${ic('warning')}</span>` : ''}<span class="hn-hk">${HAKEN}</span></span><strong>${uhr(s.z)}</strong><b>${esc(s.n)}</b></button>`).join('')}<div class="hn-jt"></div></div></div>`;
      $$('.hn-st', inh).forEach((b, n) => { b.onclick = () => { st.wahl = st.wahl === b.dataset.key ? null : b.dataset.key; detail(); standZeigen(); vib(8); }; if (neu && !ruhig()) b.animate([{ opacity: 0, transform: 'translateX(30px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(n, 6) * 55, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
    } else freiBau(inh, ganz);
    A0 = Math.min(360, ...H.map(s => s.z - 30)); A0 = Math.max(0, A0); B0 = Math.min(1439, Math.max(1380, ...H.map(s => s.e)));
    $('.hn-ba', k).innerHTML = H.map(s => `<i class="hn-${s.c}" style="left:${(s.z - A0) / (B0 - A0) * 100}%;width:${Math.max((s.e - s.z) / (B0 - A0) * 100 - .6, 1)}%"></i>`).join('');
    $('.hn-tr', k).hidden = !H.length;
    const on = $(`[data-tab=${st.tab}]`, k), sg = $('.hn-seg i', k); $$('[data-tab]', k).forEach(b => b.setAttribute('aria-selected', b === on)); sg.style.width = on.offsetWidth + 'px'; sg.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    detail(); standZeigen(); mitte();
  }
  function freiBau(el, ganz) {
    const wort = st.tab === 'heute' ? 'Heute' : 'Morgen', arbeit = ganz.some(g => String(g.id).startsWith('arbeit-')), off = todos().filter(a => !a.ok)[0], plan = st.tab === 'heute' && off && freierPlatz() != null;
    el.innerHTML = `<div class="hn-frei">${i('coffee')}<div><h3>${arbeit ? 'Keine festen Termine' : wort + ' ist frei'}</h3><p class="hn-l">${ganz.length ? 'Ohne feste Uhrzeit, siehe oben.' : 'Keine Termine eingetragen.'}${plan ? ` Vorschlag: <b style="color:var(--hn-w)">${esc(off.n)}</b>` : ''}</p></div></div><div class="hn-reihe" style="margin-bottom:10px">${plan ? '<button class="hn-bt hn-h" data-p>Heute einplanen</button>' : ''}<button class="hn-bt" data-n>Termin eintragen</button></div>`;
    if (plan) $('[data-p]', el).onclick = () => plane(off); $('[data-n]', el).onclick = () => AS.eingabeAuf ? AS.eingabeAuf('termin') : AS.terminNeu();
  }
  function mitte() { const s = st.tab === 'heute' ? naechste() || H[H.length - 1] : M[0], c = $('.hn-sc'), b = s && $$('.hn-st').find(x => x.dataset.key === s.key); if (b && c && c.scrollWidth > c.clientWidth + 2) c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + 60, behavior: ruhig() || !st.da ? 'auto' : 'smooth' }); }
  function setzeOk(s, ok) {
    if (s.art === 'aufgabe') { aendern(d => { const a = eintrag(d, s); if (a) { a.erledigt = ok; a.erledigtAm = ok ? Z.heute() : null; } }); if (ok && AS.figurZeigen) AS.figurZeigen('erledigt'); return; }
    if (s.art === 'erinnerung') { if (ok && AS.erinnerungAktion) { const a = eintrag(S.d, s); if (a && a.wdh && a.wdh.art) { AS.erinnerungAktion(s.id, 'erledigt'); return; } } aendern(d => { const a = eintrag(d, s); if (a) { a.erledigt = ok; a.erledigtAm = ok ? new Date().toISOString() : null; } }); return; }
    aendern(d => { const h = kopie(stand()); h.datum = Z.heute(); h.ok = h.ok.filter(x => x !== s.id); h.offen = h.offen.filter(x => x !== s.id); (ok ? h.ok : h.offen).push(s.id); d.heuteStand = h; });
  }
  function detail() {
    const d = $('#hn-det'), s = L().find(x => x.key === st.wahl); if (!d) return; if (!s) { d.classList.remove('hn-auf'); $$('button', d).forEach(b => b.tabIndex = -1); return; }
    const heute = st.tab === 'heute', haken = heute || s.art === 'aufgabe', spaeter = !s.fest && s.z + 15 < 1425;
    d.firstElementChild.innerHTML = `<div class="hn-dk hn-${s.c}"><div><h3>${esc(s.n)}</h3><p class="hn-l">${s.art === 'erinnerung' || s.art === 'aufgabe' ? 'um ' + uhr(s.z) : uhr(s.z) + ' bis ' + uhr(s.e)}. ${esc(s.x)}${s.mit ? `<br><b style="color:var(--hn-pr2)">Überschneidet sich mit ${esc(s.mit)}</b>` : ''}</p></div><div class="hn-kn">${haken ? `<button class="hn-h" data-a="ok">${fertig(s) ? 'Wieder öffnen' : 'Erledigt'}</button>` : ''}${spaeter ? '<button data-a="sp">15 Min später</button>' : ''}<button data-a="auf">Öffnen</button></div></div>`; d.classList.add('hn-auf');
    const a = n => $(`[data-a=${n}]`, d);
    if (haken) a('ok').onclick = e => { const v = fertig(s); setzeOk(s, !v); if (!v) { funk(e.clientX, e.clientY, s.c); vib([12, 40, 18]); AS.ton('erledigt'); } st.wahl = null; strahl(); todoBau(); };
    if (spaeter) a('sp').onclick = () => { verschiebe(s, 15); vib(8); AS.ton('klick'); strahl(); };
    a('auf').onclick = () => oeffne(s);
  }
  function verschiebe(s, n) {
    aendern(d => {
      const x = eintrag(d, s); if (!x) return; const neu = uhr(s.z + n);
      if (s.art === 'termin') { x.start = neu; if (x.ende) x.ende = uhr(Math.min(1439, min(x.ende) + n)); return; }
      if (x.plan && x.plan.zeit) x.plan.zeit = neu; else { if (x.zeit) x.zeit = neu; if (x.erinnerung && x.erinnerung.zeit) x.erinnerung.zeit = neu; }
    });
  }
  function oeffne(s) {
    if (s.art === 'erinnerung') return AS.erinnerungAktion(s.id, 'frage');
    if (s.art === 'aufgabe') { location.hash = '#/aufgaben'; return; }
    if (s.seite) { location.hash = '#/' + s.seite; return; }
    tagOeffnen(st.tab === 'heute' ? Z.heute() : Z.plusTage(Z.heute(), 1));
  }
  const tagOeffnen = iso => { location.hash = '#/kalender'; setTimeout(() => AS.kalenderZeigen && AS.kalenderZeigen({ ansicht: 'tag', datum: iso }), 120); };
  let stundeWar = null;
  function standZeigen() {
    const k = $('#hn-k-tag'); if (!k) return; const z = $('.hn-zl', k), li = L(), heute = st.tab === 'heute', nx = heute && naechste(), t = st.t;
    if (z) {
      const el = $$('.hn-st', z); if (el.length !== li.length) return;
      el.forEach((b, n) => { const s = li[n], f = heute && fertig(s); b.className = `hn-st hn-${s.c}${f ? ' hn-fertig' : ''}${nx === s ? ' hn-next' : ''}${st.wahl === s.key ? ' hn-wahl' : ''}${s.mit ? ' hn-versetzt' : ''}`; b.setAttribute('aria-expanded', st.wahl === s.key); b.setAttribute('aria-label', `${s.n}, ${uhr(s.z)}${f ? ', erledigt' : ''}${s.mit ? ', überschneidet sich mit ' + s.mit : ''}`); });
      const x = el.map(b => b.offsetLeft + b.offsetWidth / 2), w = z.offsetWidth, r = ($('.hn-kr', z).offsetWidth / 2) + 13;
      let q = 0; if (heute) { const P = [[A0, 0], ...li.flatMap((s, n) => [[s.z, x[n] - r], [Math.max(s.z, Math.min(s.e, li[n + 1] ? li[n + 1].z - 1 : 1439)), x[n] + r]]), [1440, w]]; for (let n = 1; n < P.length; n++) if (t <= P[n][0]) { q = P[n - 1][1] + Math.max(0, t - P[n - 1][0]) / (P[n][0] - P[n - 1][0] || 1) * (P[n][1] - P[n - 1][1]); break; } }
      $('.hn-lf', z).style.transform = `scaleX(${Math.max(0, q / w)})`; $('.hn-jt', z).style.cssText = heute ? `transform:translateX(${q}px)` : 'display:none';
    }
    const tr = $('.hn-tr', k); if (heute && H.length) { $('.hn-kf', tr).textContent = uhr(t); const br = tr.clientWidth; $('.hn-kf', tr).style.transform = `translateX(${Math.min(Math.max((t - A0) / (B0 - A0) * br, 32), br - 32)}px)`; tr.setAttribute('aria-valuemin', A0); tr.setAttribute('aria-valuemax', B0); tr.setAttribute('aria-valuenow', Math.round(t)); tr.setAttribute('aria-valuetext', uhr(t)); }
    const satz = H.length ? (nx ? `<b style="color:var(--hn-w)">${esc(nx.n)}</b> ${rest(nx)}` : '<b style="color:var(--hn-w)">Alles geschafft</b>, der Rest vom Tag gehört dir') : ''; const sa = $('#hn-satz'); if (sa.innerHTML !== satz) sa.innerHTML = satz; $('#hn-jetzt').hidden = !st.vorschau;
    const kalt = $('#hn-kalt'); if (kalt) { kalt.style.opacity = t < 600 ? 1 - (Math.max(t, 420) - 420) / 180 : 0; $('#hn-hell').style.opacity = t > 540 && t < 960 ? 1 : 0; $('.hn-l1').style.visibility = t > 930 || t < 480 ? 'visible' : 'hidden'; }
    const std = Math.floor(t / 60); if (std !== stundeWar) { stundeWar = std; if (st.vorschau) st.stunde = null; wetterStand(); }
  }
  /* Tageszeit: morgens rückt am Handy das Wetter hoch, ab 20 Uhr zeigt der Tagesablauf zuerst morgen */
  let phase = '';
  const phaseVon = t => t < 570 ? 'morgens' : t >= 1200 ? 'abends' : 'tag';
  function reihe(ohne) {
    const p = phaseVon(st.t); if (p === phase && !ohne) return; phase = p;
    const ka = $$('.hn > .hn-p', st.main), alt = new Map(ka.map(e => [e, e.getBoundingClientRect().top])), frueh = !breit() && p === 'morgens';
    $('#hn-k-wetter').style.order = frueh ? -1 : 0; $('#hn-k-tag').style.order = frueh ? -2 : 0; $('.hn-platz').style.order = -5;
    const nt = p === 'abends' ? 'morgen' : 'heute'; if (nt !== st.tab && (st.tabVon !== 'hand' || st.vorschau)) { st.tab = nt; st.tabVon = ''; if (!ohne) strahl(true); }
    if (!ohne) { todoBau(); if (!ruhig()) ka.forEach(e => { const d = alt.get(e) - e.getBoundingClientRect().top; if (Math.abs(d) > 2) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }); }); }
  }
  function zug(tr) {
    const k = $('#hn-k-tag'), set = e => { const r = tr.getBoundingClientRect(), vor = H.filter(fertig).length; st.t = Math.round((A0 + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (B0 - A0)) / 5) * 5; st.vorschau = true; standZeigen(); if (H.filter(fertig).length !== vor) vib(10); };
    let start = null;
    tr.onpointerdown = e => { start = e.clientX; zieht = true; try { tr.setPointerCapture(e.pointerId); } catch (x) { } k.classList.add('hn-zieht'); set(e); };
    tr.onpointermove = e => { if (zieht && start !== null) set(e); };
    tr.onpointerup = tr.onpointercancel = () => { if (!zieht) return; zieht = false; start = null; k.classList.remove('hn-zieht'); reihe(); mitte(); };
    tr.onkeydown = e => { const d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key]; if (d) { e.preventDefault(); st.vorschau = true; st.t = Math.min(B0, Math.max(A0, st.t + d)); standZeigen(); reihe(); } };
  }
  function fahr() { const a = st.t, z = jetztMin(), s = performance.now(), d = ruhig() ? 1 : 700; (function f(n) { if (!aktiv()) return; const q = Math.min(1, Math.max(0, (n - s) / d)), e = 1 - Math.pow(1 - q, 3); st.t = q < 1 ? a + (z - a) * e : z; if (q >= 1) { st.vorschau = false; st.stunde = null; } standZeigen(); q < 1 ? requestAnimationFrame(f) : (reihe(), wetterStand(), mitte()); })(s); }

  /* ---------- Danach ---------- */
  function tageBau() {
    const k = $('#hn-k-tage'), heute = Z.heute(), tage = [2, 3, 4, 5, 6].map(n => Z.plusTage(heute, n)); let html = `<h2>${i('calendar-blank')}<span>Danach</span><span class="hn-r">antippen für mehr</span></h2>`;
    tage.forEach((iso, n) => {
      const D = tagesDaten(iso), d = Z.datum(iso), off = S.d.aufgaben.filter(a => !a.erledigt && a.faellig === iso && !zeitVon(a, iso)).concat((S.d.erinnerungen || []).filter(a => !a.erledigt && a.faellig === iso && !a.zeit)).map(a => ({ n: a.titel, ic: bildFuer(a.titel, a.kat), c: ton(a.kat || 'privat', a.titel) }));
      const arbeit = D.l.filter(s => s.art === 'arbeit'), alle = [...D.ganz, ...D.l.filter(s => s.art !== 'arbeit'), ...off], zeig = alle.length ? alle : arbeit, mehr = zeig.length - 2, auf = st.tagAuf === iso;
      const wt = Z.TAGE[d.getDay()].slice(0, 2), liste = [...arbeit, ...alle].sort((a, b) => (a.z || 0) - (b.z || 0));
      html += `<div class="hn-tg"><button aria-expanded="${auf}" data-n="${n}" aria-label="${Z.TAGE[d.getDay()]}, ${d.getDate()}. ${zeig.length ? esc(zeig.map(x => x.n).join(', ')) : 'nichts geplant'}"><span><small>${wt}</small><strong>${d.getDate()}</strong></span><span style="min-width:0">${zeig.length ? zeig.slice(0, 2).map((x, y) => `<p class="hn-${x.c}">${i(x.ic)}<span class="hn-tx">${esc(x.n)}</span>${y === 1 && mehr > 0 ? `<em>+${mehr} weitere</em>` : ''}</p>`).join('') : `<p class="hn-gr">${i('coffee')}<span class="hn-tx">nichts geplant</span></p>`}</span><span class="hn-i hn-pf" aria-hidden="true">${ic('caret-right')}</span></button><div class="hn-de ${auf ? 'hn-auf' : ''}"><div><div class="hn-mehr">${liste.length ? `<ul>${liste.slice(0, 8).map(x => `<li><b>${x.z != null ? uhr(x.z) : 'offen'}</b><span>${esc(x.n)}${x.z != null && x.e - x.z > 15 && x.art !== 'aufgabe' ? ', bis ' + uhr(x.e) : ''}</span></li>`).join('')}</ul>` : 'Der ganze Tag ist frei.'}<button class="hn-bt" data-tag="${iso}" ${auf ? '' : 'tabindex="-1"'}>Tag öffnen</button></div></div></div></div>`;
    });
    k.innerHTML = html;
    $$('[data-n]', k).forEach(b => b.onclick = () => { const iso = tage[+b.dataset.n], z = st.tagAuf === iso; st.tagAuf = z ? null : iso; $$('[data-n]', k).forEach(c => { const a = c === b && !z; c.setAttribute('aria-expanded', a); c.nextElementSibling.classList.toggle('hn-auf', a); $('[data-tag]', c.nextElementSibling).tabIndex = a ? 0 : -1; }); vib(8); });
    $$('[data-tag]', k).forEach(b => b.onclick = () => tagOeffnen(b.dataset.tag));
  }

  /* ---------- To-dos ---------- */
  function ring(A) { const n = A.length, ok = A.filter(a => a.ok).length, U = 251.33, s = U / Math.max(n, 1), teile = n > 12 ? [[0, 1, 0], [0, ok / n, 1]] : A.map((a, k) => [k / n, 1 / n, k < ok]); return `<svg width="86" height="86" viewBox="0 0 100 100" role="img" aria-label="${ok} von ${n} erledigt">${n ? teile.map(([v, l, an]) => `<circle class="hn-sg" cx="50" cy="50" r="40" fill="none" stroke="${an ? 'var(--hn-c)' : 'var(--hn-c3)'}" stroke-width="12" stroke-dasharray="${Math.max(U * l - (n > 1 && n <= 12 ? 5 : 0), 0)} ${U}" transform="rotate(${-90 + 360 * v} 50 50)"/>`).join('') : '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--hn-c3)" stroke-width="12"/>'}<text x="50" y="58" text-anchor="middle" style="font:800 34px var(--hn-k);fill:var(--hn-w)">${n - ok}</text><text x="50" y="72" text-anchor="middle" style="font:500 12px var(--hn-t);fill:var(--hn-w2)">offen</text></svg>`; }
  function todoBau() {
    const k = $('#hn-k-todo'); if (!k) return; const altFeld = $('input', k), text = altFeld ? altFeld.value : st.text || '', fokus = altFeld && document.activeElement === altFeld;
    const A = todos(), zeig = A.slice(0, 7), offen = A.filter(a => !a.ok), geplant = H.filter(s => s.art === 'aufgabe' || s.art === 'erinnerung').filter(s => s.ok !== true).length, abend = phaseVon(st.t) === 'abends';
    k.innerHTML = `<h2>${i('check-square')}<span>${abend ? 'Heute noch' : 'To-dos'}</span><button class="hn-pl" aria-label="To-do eintragen" aria-expanded="${st.feld}">${i('plus')}</button></h2><div class="hn-de ${st.feld ? 'hn-auf' : ''}" id="hn-ein"><div><form class="hn-inp"><input aria-label="Neues To-do" placeholder="Was steht an?" maxlength="120" enterkeyhint="done" autocomplete="off"><button>Fertig</button></form><div class="hn-wahl3" role="group" aria-label="Wann">${[['ohne', 'Ohne Datum'], ['heute', 'Heute'], ['morgen', 'Morgen']].map(([w, n]) => `<button type="button" data-w="${w}" aria-pressed="${st.wann === w}">${n}</button>`).join('')}</div></div></div><div class="hn-tw">${A.length ? `<span id="hn-rg" data-t="${A.filter(a => a.ok).length} von ${A.length} geschafft">${ring(A)}</span>` : ''}<div class="hn-lst">${zeig.map(a => `<div class="hn-ck hn-${a.c}${a.ok ? ' hn-ok' : ''}" data-id="${a.id}"><button role="checkbox" aria-checked="${a.ok}"><u>${HAKEN}</u>${i(a.ic)}<b><em>${esc(a.n)}</em>${a.ueber ? `<span class="hn-ueb">seit ${a.ueber} Tag${a.ueber > 1 ? 'en' : ''} überfällig</span>` : ''}</b></button><button class="hn-pln" aria-label="${esc(a.n)} heute einplanen">${i('calendar-plus')}</button></div>`).join('') || `<p class="hn-l" style="padding:6px 0 10px">Gerade nichts offen. Mit dem Plus trägst du etwas ein.</p>`}</div></div>${A.length > 7 ? `<div class="hn-zu"><span>${A.length - 7} weitere</span><button class="hn-bt" data-alle>Alle ansehen</button></div>` : ''}${geplant ? `<p class="hn-zu">${geplant} ${geplant === 1 ? 'weiteres ist' : 'weitere sind'} schon im Tagesablauf eingeplant</p>` : ''}${abend && offen.length ? `<button class="hn-bt hn-breit" data-morgen>${offen.length === 1 ? 'Offenes' : 'Alle ' + offen.length + ' offenen'} auf morgen schieben</button>` : ''}`;
    const f = $('input', k); f.value = text; feldTab(); if (fokus) f.focus();
    $('.hn-pl', k).onclick = () => feld(); $$('[data-w]', k).forEach(b => b.onclick = () => { st.wann = b.dataset.w; $$('[data-w]', k).forEach(c => c.setAttribute('aria-pressed', c === b)); f.focus(); });
    $('form', k).onsubmit = e => {
      e.preventDefault(); const v = f.value.trim(); if (!v) return; const heute = Z.heute(), id = S.id(), w = st.wann; f.value = ''; st.text = '';
      aendern(d => d.aufgaben.unshift({ id, titel: v, faellig: w === 'heute' ? heute : w === 'morgen' ? Z.plusTage(heute, 1) : null, spalte: w === 'morgen' ? 'woche' : 'heute', erledigt: false, teile: [], kat: AS.aufgabeKat ? AS.aufgabeKat(v) : null }));
      st.feld = false; todoBau(); frageBau(); AS.ton('klick'); vib(10); const z = $(`.hn-ck[data-id="${id}"]`); if (z && !ruhig()) z.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }); if (w === 'morgen') AS.hinweis('Für morgen eingetragen: ' + esc(v));
    };
    const alle = $('[data-alle]', k); if (alle) alle.onclick = () => location.hash = '#/aufgaben';
    const mo = $('[data-morgen]', k); if (mo) mo.onclick = () => { const m = Z.plusTage(Z.heute(), 1); vib(10); mitZurueck(`${offen.length} auf morgen geschoben`, d => offen.forEach(a => { const x = eintrag(d, a); if (!x) return; x.faellig = m; if (a.art === 'aufgabe') { x.spalte = 'woche'; delete x.plan; } })); };
    $$('.hn-ck', k).forEach(z => { const a = A.find(x => x.id === z.dataset.id), [c, p] = $$('button', z); c.onclick = () => haken(a, z, c, A); p.onclick = () => plane(a, z); });
  }
  function haken(a, z, c, A) {
    const ok = !a.ok, x = eintrag(S.d, a), serie = a.art === 'erinnerung' && x && x.wdh && x.wdh.art; a.ok = ok; z.classList.toggle('hn-ok', ok); c.setAttribute('aria-checked', ok); const rg = $('#hn-rg'); rg.innerHTML = ring(A); rg.dataset.t = `${A.filter(y => y.ok).length} von ${A.length} geschafft`;
    if (ok) { const r = $('u', z).getBoundingClientRect(); funk(r.x + 15, r.y + 15, a.c); vib([12, 40, 18]); AS.ton('erledigt'); if (A.every(y => y.ok)) setTimeout(() => { for (let n = 0; n < 5; n++) setTimeout(() => funk(innerWidth * (.2 + .15 * n), innerHeight * .4, ['am', 'pr', 'ed', 'fu', 'pr'][n], 24), n * 110); }, 250); } else vib(8);
    if (serie && ok) { setTimeout(() => AS.erinnerungAktion(a.id, 'erledigt'), 500); return; }
    setzeOk(a, ok); if (ok) AS.hinweis('Erledigt: ' + esc(a.n), 'Rückgängig', () => { setzeOk(a, false); alles(); });
  }
  function feldTab() { const a = st.feld; $$('#hn-ein input,#hn-ein button').forEach(e => e.tabIndex = a ? 0 : -1); }
  function feld(z) { st.feld = z === undefined ? !st.feld : z; $('.hn-pl').setAttribute('aria-expanded', st.feld); $('#hn-ein').classList.toggle('hn-auf', st.feld); feldTab(); const f = $('#hn-ein input'); st.feld ? f.focus() : f.blur(); }
  /* Nächste freie halbe Stunde heute, an Arbeitstagen erst danach */
  function freierPlatz() { let s = Math.ceil((jetztMin() + 5) / 15) * 15; for (; s <= 1350; s += 15) if (!H.some(h => s < h.e && s + 30 > h.z)) return s; return null; }
  function plane(a, z) {
    const s = freierPlatz(); if (s == null) { AS.ton('fehler'); AS.hinweis('Heute ist kein freier Platz mehr.'); return; }
    const heute = Z.heute(), v = z && $('.hn-i', z).getBoundingClientRect(); st.tab = 'heute'; st.tabVon = 'hand'; st.wahl = null;
    const auf = () => { mitZurueck(`${esc(a.n)} um ${uhr(s)} eingeplant`, d => { const x = eintrag(d, a); if (!x) return; if (a.art === 'aufgabe') { x.plan = { datum: heute, zeit: uhr(s) }; if (!x.faellig || x.faellig < heute) x.faellig = heute; x.spalte = 'heute'; } else { x.faellig = heute; x.zeit = uhr(s); x.erinnerung = { datum: heute, zeit: uhr(s) }; } }); vib([10, 30, 10]); };
    if (ruhig() || !v) return auf();
    const ziel = $('#hn-k-tag').getBoundingClientRect(), f = document.createElement('div'); f.className = 'hn-flug hn-' + a.c; f.innerHTML = i(a.ic); document.body.append(f); z.style.opacity = .2; const zy = Math.max(ziel.top + 90, 20), zx = ziel.left + ziel.width / 2;
    f.animate([{ transform: `translate(${v.x - 11}px,${v.y - 11}px) scale(.7)` }, { transform: `translate(${(v.x + zx) / 2 + 50}px,${(v.y + zy) / 2 - 30}px) scale(1.5)`, offset: .5 }, { transform: `translate(${zx - 22}px,${zy}px) scale(1.1)` }], { duration: 650, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }).onfinish = () => { f.remove(); if (!aktiv()) return; funk(zx, zy + 22, a.c, 14); auf(); if (ziel.top < -60) scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  /* ---------- Ausgaben ---------- */
  const GELD = { essen: 'pr', einkauf: 'ed', fahrt: 'am', freizeit: 'fu', sonst: 'gr', reise: 'pr' };
  function geldBau() {
    const k = $('#hn-k-geld'); if (!k) return; const monat = Z.MONATE[Z.datum(Z.heute()).getMonth()], alle = AS.geldNachKat ? AS.geldNachKat() : [], summe = alle.reduce((s, x) => s + x.summe, 0);
    let G = alle.slice(0, 4).map(g => ({ ...g })); if (alle.length > 4) { const r = alle.slice(3); G = alle.slice(0, 3).concat({ id: 'rest', name: 'Übriges', icon: 'tag', summe: r.reduce((s, x) => s + x.summe, 0), letzte: r.map(x => x.letzte).sort((a, b) => b.datum.localeCompare(a.datum))[0] }); }
    const kopf = `${AS.euro(Math.round(summe))} im ${monat}`, max = Math.max(1, ...G.map(g => g.summe));
    k.innerHTML = `<h2>${i('chart-line-up')}<span>Ausgaben</span><span class="hn-r" role="status">${G.length ? kopf : monat}</span></h2>${G.length ? `<div class="hn-gs" style="grid-template-columns:repeat(${Math.max(G.length, 3)},1fr)">${G.map((g, n) => `<button class="hn-${g.id === 'rest' ? 'gr' : GELD[g.id] || farbTon(g.farbe)}" data-n="${n}" aria-pressed="false" aria-label="${esc(g.name)}, ${AS.euro(g.summe)}"><strong>${AS.euro(Math.round(g.summe))}</strong><i style="height:${36 + g.summe / max * 50}px">${i(g.icon)}</i><span class="hn-n">${esc(g.name.split(' ')[0])}</span></button>`).join('')}</div>` : `<p class="hn-l" style="padding-bottom:12px">Diesen Monat ist noch nichts eingetragen.</p>`}<button class="hn-bt hn-breit" data-neu>${i('plus')}Ausgabe eintragen</button>`;
    $('[data-neu]', k).onclick = () => AS.geldAusgabeNeu ? AS.geldAusgabeNeu() : location.hash = '#/geld';
    $$('.hn-gs button', k).forEach(b => b.onclick = () => { st.geld = st.geld === b.dataset.n ? null : b.dataset.n; $('.hn-gs', k).classList.toggle('hn-w', st.geld != null); $$('.hn-gs button', k).forEach(c => c.setAttribute('aria-pressed', c.dataset.n === st.geld)); const g = G[st.geld]; $('.hn-r', k).textContent = !g ? kopf : g.letzte ? `zuletzt ${g.letzte.text || g.name}, ${AS.euro(g.letzte.betrag, 2)}` : g.name; vib(8); }); st.geld = null;
  }

  /* ---------- Wetter (Open-Meteo, stündlich) ---------- */
  const WSP = 'alltags-studio-wetter-stunden'; let W = null, wLaedt = false, wFehler = false;
  try { W = JSON.parse(localStorage.getItem(WSP)); } catch (e) { }
  function wetterLaden() {
    const ort = S.d.einstellungen.wetter; if (!ort || wLaedt) return; const o = ort.lat + ',' + ort.lon; if (W && W.ort === o && W.tag === Z.heute() && Date.now() - W.zeit < 45 * 60e3) return;
    if (W && (W.ort !== o || W.tag !== Z.heute())) W = null; wLaedt = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ort.lat}&longitude=${ort.lon}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=1`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { W = { zeit: Date.now(), ort: o, tag: Z.heute(), t: j.hourly.temperature_2m, c: j.hourly.weather_code, jt: j.current.temperature_2m, jc: j.current.weather_code }; wFehler = false; try { localStorage.setItem(WSP, JSON.stringify(W)); } catch (e) { } }).catch(() => { wFehler = true; }).finally(() => { wLaedt = false; if (aktiv()) wetterBau(); });
  }
  const STUNDEN = [8, 12, 16, 20, 23];
  const nacht = h => { const s = AS.sonne ? AS.sonne(new Date()) : { auf: 480, unter: 960 }; return h * 60 + 30 < s.auf || h * 60 + 30 >= s.unter; };
  function wetterText(c, t, h) { const a = AS.wetterArt(c), n = nacht(h), schnee = a[0] === 'cloud-snow', regen = a[0] === 'cloud-rain' || a[0] === 'cloud-lightning'; return { icon: a[0] === 'sun' && n ? 'moon' : a[0], text: a[1], klar: a[0] === 'sun' || a[0] === 'cloud-sun', voll: !(a[0] === 'sun' || a[0] === 'cloud-sun'), n, schnee, regen, tipp: a[0] === 'cloud-lightning' ? 'lieber drinnen bleiben' : schnee ? 'es kann glatt sein' : regen ? 'nimm einen Schirm mit' : a[0] === 'cloud-fog' ? 'fahr vorsichtig' : t <= 0 && h < 10 ? 'Scheiben kratzen einplanen' : t <= 5 ? 'nimm die dicke Jacke' : t >= 26 ? 'denk ans Trinken' : t >= 18 ? 'T-Shirt reicht' : 'eine Jacke reicht' }; }
  function wetterBau() {
    const k = $('#hn-k-wetter'); if (!k) return; const ort = S.d.einstellungen.wetter, kopf = `<h2>${i('cloud')}<span>Wetter</span><span class="hn-r" id="hn-wann"></span></h2>`;
    if (!ort) { k.innerHTML = kopf + `<p class="hn-l">Für das Wetter brauche ich einmal deinen Standort.</p><button class="hn-bt hn-breit" data-ort>${i('map-pin')}Standort verwenden</button>`; $('[data-ort]', k).onclick = () => { if (!navigator.geolocation) { AS.hinweis('Dein Gerät gibt keinen Standort frei.'); return; } navigator.geolocation.getCurrentPosition(p => { aendern(d => d.einstellungen.wetter = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), ort: '' }); wetterBau(); }, () => { AS.ton('fehler'); AS.hinweis('Standort nicht erlaubt. Du kannst ihn im Browser freigeben.'); }, { timeout: 10000 }); }; return; }
    wetterLaden(); if (!W) { k.innerHTML = kopf + `<p class="hn-l" style="min-height:96px">${wFehler ? 'Wetter gerade nicht erreichbar.' : 'Wetter wird geladen.'}</p>${wFehler ? '<button class="hn-bt hn-breit" data-noch>Noch mal versuchen</button>' : ''}`; const b = $('[data-noch]', k); if (b) b.onclick = () => { wFehler = false; wetterBau(); }; return; }
    const fl = [[26, 2.6, .2], [44, 2, 1.4], [62, 2.8, .9], [80, 2, 2.1], [96, 2.4, .4], [54, 1.8, 1.8]];
    k.innerHTML = kopf + `<div class="hn-wt"><svg viewBox="0 0 124 112" aria-hidden="true"><g class="hn-wo" id="hn-w-so"><circle cx="66" cy="42" r="27" fill="var(--hn-mo)"/></g><path class="hn-wo" id="hn-w-mo" d="M66 14a30 30 0 1 0 33 40A25 25 0 0 1 66 14z" fill="var(--hn-mo)"/><g class="hn-wo" id="hn-w-fl">${fl.map(([x, r, d]) => `<circle class="hn-fl" cx="${x}" cy="66" r="${r}" fill="var(--hn-w)" style="animation-delay:-${d}s"/>`).join('')}</g><g class="hn-wo" id="hn-w-re">${fl.map(([x, , d]) => `<path class="hn-fl hn-tr2" d="M${x} 62l-3 11" style="animation-delay:-${d / 2}s;animation-duration:1.1s"/>`).join('')}</g><g class="hn-wo" id="hn-w-wo"><g class="hn-tb"><path d="M36 78a20 20 0 0 1-1-40A27 27 0 0 1 86 38a21 21 0 0 1 7 40z" fill="var(--hn-wk)"/><path d="M36 78a20 20 0 0 1-15-33c5 14 22 21 40 20 18-1 34-4 45-12a21 21 0 0 1-13 25z" fill="var(--hn-wk2)"/></g></g></svg><strong id="hn-wg"></strong><p><b id="hn-wb"></b><span class="hn-l" id="hn-wh"></span></p></div><div class="hn-st2">${STUNDEN.map(h => { const x = wetterText(W.c[h], W.t[h], h); return `<button data-h="${h}" aria-label="${h} Uhr, ${Math.round(W.t[h])} Grad, ${x.text}">${i(x.icon)}<b>${Math.round(W.t[h])}°</b>${h} Uhr</button>`; }).join('')}</div>`;
    $$('.hn-st2 button', k).forEach(b => b.onclick = () => { const h = +b.dataset.h; st.stunde = st.stunde === h ? null : h; wetterStand(); vib(8); }); wetterStand();
  }
  function wetterStand() {
    const g = $('#hn-wg'); if (!g || !W) return; const jetzt = st.stunde == null && !st.vorschau, h = st.stunde != null ? st.stunde : Math.min(23, Math.floor(st.t / 60)), t = Math.round(jetzt ? W.jt : W.t[h]), x = wetterText(jetzt ? W.jc : W.c[h], t, h);
    g.textContent = t + '°'; $('#hn-wb').textContent = x.text.charAt(0).toUpperCase() + x.text.slice(1); $('#hn-wh').textContent = x.tipp; $('#hn-wann').textContent = jetzt ? 'jetzt' : `um ${h} Uhr`; $$('.hn-st2 button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.h === st.stunde));
    const s = (id, an, tr) => { const e = $(id); e.style.opacity = an; e.style.transform = tr; }; s('#hn-w-so', x.klar && !x.n ? 1 : 0, x.klar && !x.n ? 'none' : 'translateY(46px)'); s('#hn-w-mo', x.klar && x.n ? 1 : 0, x.klar && x.n ? 'none' : 'translateY(46px)'); s('#hn-w-wo', x.icon === 'sun' || x.icon === 'moon' ? 0 : 1, x.voll ? 'none' : 'translate(34px,22px) scale(.62)'); s('#hn-w-fl', x.schnee ? 1 : 0, 'none'); s('#hn-w-re', x.regen ? 1 : 0, 'none');
  }

  /* ---------- Geburtstag ---------- */
  function gebBau() {
    const k = $('#hn-k-geb'), l = S.d.geburtstage.filter(g => g.tag).map(g => ({ g, n: AS.naechsterGeburtstag(g) })).sort((a, b) => a.n.tage - b.n.tage)[0], kopf = `<h2>${i('cake')}<span>Geburtstag</span>${l ? `<span class="hn-r">${Z.kurz(l.n.iso)}</span>` : ''}</h2>`;
    if (!l) { k.innerHTML = kopf + `<p class="hn-l">Noch kein Geburtstag eingetragen.</p><button class="hn-bt hn-breit">${i('plus')}Geburtstag eintragen</button>`; $('button', k).onclick = () => AS.geburtstagNeu(); return; }
    const { g, n } = l, U = 263.9, anteil = Math.max(.04, 1 - Math.min(n.tage, 60) / 60), ich = g.beziehung === 'Ich', gs = AS.geschenkStand && !ich ? AS.geschenkStand(g) : null, name = g.name.split(' ')[0], text = ich ? (n.tage ? 'Tage bis zu deinem' : 'ist dein Geburtstag') : n.tage === 0 ? `hat ${name} Geburtstag` : (n.tage === 1 ? 'Tag bis ' : 'Tage bis ') + name;
    k.innerHTML = kopf + `<button class="hn-gb" aria-expanded="${st.gebAuf}" aria-label="${esc(g.name)}, ${n.tage === 0 ? 'heute' : `in ${n.tage} Tagen`}"><svg width="96" height="96" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--hn-c3)" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="var(--hn-pr)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${U * anteil} ${U}" transform="rotate(-90 50 50)"/><circle cx="50" cy="50" r="32" fill="var(--hn-pr)"/><text x="50" y="62" text-anchor="middle" style="font:800 34px var(--hn-k);fill:var(--hn-w)">${esc(g.name.charAt(0).toUpperCase())}</text></svg><span><strong>${n.tage === 0 ? 'Heute' : n.tage}</strong><b>${esc(text)}${n.alter && !ich ? `, wird ${n.alter}` : ''}</b></span></button><div class="hn-de ${st.gebAuf ? 'hn-auf' : ''}"><div><p class="hn-gt">${i('gift')}<span>${esc(ich ? 'Freu dich drauf' : gs && gs.text ? gs.text : 'Noch keine Geschenkidee')}</span></p><button class="hn-bt hn-breit" data-ge ${st.gebAuf ? '' : 'tabindex="-1"'}>Geburtstage öffnen</button></div></div>`;
    $('.hn-gb', k).onclick = () => { const r = $('.hn-gb svg', k).getBoundingClientRect(); st.gebAuf = $('.hn-de', k).classList.toggle('hn-auf'); $('.hn-gb', k).setAttribute('aria-expanded', st.gebAuf); $('[data-ge]', k).tabIndex = st.gebAuf ? 0 : -1; if (st.gebAuf) { ['pr', 'ed', 'am', 'fu'].forEach((c, m) => setTimeout(() => funk(r.x + 48, r.y + 48, c, 12), m * 70)); vib([10, 30, 10, 30, 20]); } };
    $('[data-ge]', k).onclick = () => location.hash = '#/geburtstage';
  }

  /* ---------- Eigenes Bild, nur auf diesem Gerät ---------- */
  const bild = { hinten: '', vorn: '', px: 50, py: 60 }; let db = null, bildDa = false;
  const dbAuf = () => db ? Promise.resolve(db) : new Promise((ok, f) => { const r = indexedDB.open('alltags-studio-heute', 1); r.onupgradeneeded = () => r.result.createObjectStore('bild'); r.onsuccess = () => ok(db = r.result); r.onerror = () => f(r.error); });
  const dbTu = (art, fn) => dbAuf().then(d => new Promise((ok, f) => { const t = d.transaction('bild', art), r = fn(t.objectStore('bild')); t.oncomplete = () => ok(r && r.result); t.onerror = () => f(t.error); }));
  async function bildLaden() {
    try { const x = await dbTu('readonly', s => s.get('heute')); ['hinten', 'vorn'].forEach(k => { if (bild[k]) URL.revokeObjectURL(bild[k]); bild[k] = x && x[k] ? URL.createObjectURL(x[k]) : ''; }); bild.px = x && x.px != null ? x.px : 50; bild.py = x && x.py != null ? x.py : 60; } catch (e) { }
    bildDa = true; bildZeigen(); const f = $('.hn-bildfrage'); if (f) bildFrage(f);
  }
  function bildZeigen() { const hi = $('#hn-hinten'); if (!hi) return; const a = $('img', hi), v = $('#hn-vorn img'); [[a, bild.hinten], [v, bild.hinten && bild.vorn]].forEach(([e, u]) => { e.hidden = !u; if (u && e.src !== u) e.src = u; if (!u) e.removeAttribute('src'); e.style.setProperty('--hn-px', bild.px + '%'); e.style.setProperty('--hn-py', bild.py + '%'); }); }
  async function lies(datei) {
    const u = URL.createObjectURL(datei), m = new Image(); try { m.src = u; await m.decode(); } catch (e) { URL.revokeObjectURL(u); throw new Error('Dieses Bild kann ich nicht lesen.'); }
    const f = Math.min(1, 2000 / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(m.naturalWidth * f); c.height = Math.round(m.naturalHeight * f); const x = c.getContext('2d'); x.drawImage(m, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    const k = document.createElement('canvas'); k.width = k.height = 48; const y = k.getContext('2d', { willReadFrequently: true }); y.drawImage(c, 0, 0, 48, 48); const p = y.getImageData(0, 0, 48, 48).data; let frei = 0; for (let n = 3; n < p.length; n += 4) if (p[n] < 40) frei++;
    const durch = frei > 48 * 48 * .2, blob = await new Promise(ok => c.toBlob(ok, durch ? 'image/png' : 'image/jpeg', .87)); return { blob, durch, v: c.width / c.height };
  }
  async function bildSetzen(dateien) {
    const alle = []; for (const f of [...dateien].slice(0, 2)) alle.push(await lies(f)); const h = alle.find(x => !x.durch), v = alle.find(x => x.durch), alt = await dbTu('readonly', s => s.get('heute')) || {};
    if (!h && !alt.hinten) throw new Error('Das ist die Ebene für vorn. Wähl bitte auch das Hintergrundbild mit aus.');
    const verh = h ? h.v : alt.v, neu = { hinten: h ? h.blob : alt.hinten, v: verh, vorn: null, px: h ? 50 : alt.px, py: h ? 60 : alt.py }; if (v) { if (Math.abs(v.v / verh - 1) > .02) throw new Error('Die beiden Bilder passen nicht zusammen, sie haben ein anderes Format.'); neu.vorn = v.blob; neu.px = 4; neu.py = 100; }
    await dbTu('readwrite', s => s.put(neu, 'heute')); await bildLaden();
  }
  function bildFenster() {
    AS.fenster(`<h2 class="disp">Dein Bild</h2><p style="line-height:1.55;margin:0">Es liegt nur auf diesem Gerät und wird nirgendwo hochgeladen. Hast du eine zweite Bilddatei für den Vordergrund, wähl beide zusammen aus.</p><div class="hn-bv"></div><div class="feld" id="hn-bs"><label for="hn-bp">Ausschnitt</label><input type="range" min="0" max="100" id="hn-bp"></div><p class="mini" id="hn-bf" role="alert"></p><input type="file" accept="image/*" multiple hidden id="hn-bd"><div class="fuss"><button class="btn rot" id="hn-bw">Entfernen</button><span class="platz"></span><button class="btn" data-zu>Fertig</button><button class="btn voll" id="hn-ba">Auswählen</button></div>`, el => {
      const q = s => $(s, el), feld = breit() ? 'py' : 'px', zeig = () => { q('.hn-bv').innerHTML = bild.hinten ? `<img alt="Dein Bild" src="${bild.hinten}">${bild.vorn ? `<img alt="" src="${bild.vorn}">` : ''}` : '<span>Noch kein Bild ausgewählt</span>'; q('#hn-bw').hidden = q('#hn-bs').hidden = !bild.hinten; q('#hn-bp').value = bild[feld]; };
      zeig(); q('#hn-ba').onclick = () => q('#hn-bd').click();
      q('#hn-bd').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; q('#hn-bf').textContent = 'Bild wird vorbereitet.'; try { await bildSetzen(f); q('#hn-bf').textContent = ''; zeig(); AS.ton('erledigt'); } catch (x) { q('#hn-bf').textContent = x && x.message ? x.message : 'Das Bild konnte nicht gespeichert werden.'; AS.ton('fehler'); } };
      let sp; q('#hn-bp').oninput = e => { bild[feld] = +e.target.value; bildZeigen(); clearTimeout(sp); sp = setTimeout(async () => { const x = await dbTu('readonly', s => s.get('heute')); if (x) { x.px = bild.px; x.py = bild.py; await dbTu('readwrite', s => s.put(x, 'heute')); } }, 250); };
      q('#hn-bw').onclick = async () => { await dbTu('readwrite', s => s.delete('heute')); await bildLaden(); zeig(); AS.ton('zu'); };
    });
  }
  function bildFrage(k) { const zeig = bildDa && !bild.hinten && ls(HINWEIS) !== 'nein'; k.hidden = !zeig; if (!zeig) return; k.innerHTML = `<p>Für den Hintergrund kannst du ein eigenes Bild nehmen. Es bleibt auf diesem Gerät.</p><div class="hn-reihe"><button class="hn-bt hn-h" data-j>Bild auswählen</button><button class="hn-bt" data-n>Später</button></div>`; $('[data-j]', k).onclick = bildFenster; $('[data-n]', k).onclick = () => { ls(HINWEIS, 'nein'); k.hidden = true; }; }

  /* ---------- Ebenen, Funken und Glut ---------- */
  let P = [], E = [], fx, gx, F, Gl, hi, vo, ko, laeuft = false, mx = 0, my = 0, zx = 0, zy = 0, lz = 0, gz = 0, ly = -1, voll = false, sicht = null;
  const aktiv = () => document.documentElement.classList.contains('hn-an') && st.main && !!$('.hn', st.main);
  function ebenen() {
    if ($('#hn-hinten')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="hn-eb" id="hn-hinten" aria-hidden="true"><div class="hn-verlauf"></div><img alt="" hidden><div class="hn-licht hn-l1"></div><div class="hn-licht hn-l2" id="hn-kalt"></div><div class="hn-licht hn-l3" id="hn-hell"></div><div class="hn-dunkel"></div></div><canvas id="hn-glut" aria-hidden="true"></canvas><div class="hn-kopf" id="hn-kopf" aria-hidden="true"><p class="hn-dat" style="margin-top:0"></p><strong></strong></div><div class="hn-eb" id="hn-vorn" aria-hidden="true"><img alt="" hidden></div><canvas id="hn-funken" aria-hidden="true"></canvas>');
    F = $('#hn-funken'); fx = F.getContext('2d'); Gl = $('#hn-glut'); gx = Gl.getContext('2d'); hi = $('#hn-hinten img'); vo = $('#hn-vorn img'); ko = $('#hn-kopf'); flaeche();
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 25)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); });
    let bw = innerWidth; addEventListener('resize', () => { flaeche(); if (innerWidth !== bw) { bw = innerWidth; if (aktiv()) { kopfSetzen(); strahl(); reihe(true); } } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && aktiv()) { ticken(); start(); } });
    bildLaden();
  }
  const neuG = a => ({ x: Math.random() * innerWidth, y: a ? Math.random() * innerHeight : innerHeight + 10, r: .7 + Math.random() * 1.5, v: .25 + Math.random() * .75, s: Math.random() * 6.3, h: .35 + Math.random() * .6 });
  function flaeche() { if (!F) return; const d = Math.min(devicePixelRatio || 1, 2); F.width = innerWidth * d; F.height = innerHeight * d; fx.setTransform(d, 0, 0, d, 0, 0); Gl.width = innerWidth; Gl.height = innerHeight; E = Array.from({ length: breit() ? 34 : 18 }, () => neuG(true)); }
  const farbe = c => getComputedStyle(document.documentElement).getPropertyValue('--hn-' + c + '2').trim();
  function funk(x, y, c, n = 20) { if (ruhig() || !fx) return; const f = farbe(c); for (let k = 0; k < n; k++) { const w = Math.random() * 6.283, v = 2.2 + Math.random() * 5.5; P.push({ x, y, a: Math.cos(w) * v, b: Math.sin(w) * v - 2, l: 1, r: 1.5 + Math.random() * 2.5, f: k % 3 ? f : '#fff7ef' }); } start(); }
  function start() { if (!laeuft && aktiv() && !ruhig() && !document.hidden) { laeuft = true; requestAnimationFrame(lauf); } }
  function lauf(n) {
    if (!aktiv() || document.hidden || ruhig()) { laeuft = false; P = []; if (fx) fx.clearRect(0, 0, innerWidth, innerHeight); return; } requestAnimationFrame(lauf);
    if (P.length || voll) { fx.clearRect(0, 0, innerWidth, innerHeight); voll = P.length > 0; fx.lineCap = 'round'; for (const p of P) { p.x += p.a; p.y += p.b; p.b += .17; p.a *= .975; p.l -= .022; fx.globalAlpha = Math.max(p.l, 0); fx.strokeStyle = p.f; fx.lineWidth = p.r; fx.beginPath(); fx.moveTo(p.x, p.y); fx.lineTo(p.x - p.a * 2, p.y - p.b * 2); fx.stroke(); } P = P.filter(p => p.l > 0); }
    // Sparsam: in Ruhe am Handy 20 Bilder pro Sekunde, beim Scrollen und Bewegen mehr; weiter unten ist die Glut verdeckt und steht still
    const y = Math.min(scrollY, 600), wach = y !== ly || Math.abs(mx - zx) + Math.abs(my - zy) > .02; if (n - lz < (wach ? 15 : breit() ? 32 : 48)) return; const f = Math.min(3, (n - lz) / 32); lz = n;
    if (n - gz >= 32 && scrollY < 700) { const g = Math.min(3, (n - gz) / 32); gz = n; gx.clearRect(0, 0, innerWidth, innerHeight); gx.fillStyle = '#ffb070'; for (const e of E) { e.y -= e.v * 1.8 * g; e.s += .05 * g; e.x += Math.sin(e.s) * .6 * g; if (e.y < -10) Object.assign(e, neuG()); gx.globalAlpha = e.h * (.6 + .4 * Math.sin(e.s * 3)); gx.beginPath(); gx.arc(e.x, e.y, e.r, 0, 6.3); gx.fill(); } }
    if (y === ly && y === 600 && !wach) return; ly = y; const sx = Math.sin(n / 2600) * 3, d = 1 - Math.pow(.84, f); zx += (mx - zx) * d; zy += (my - zy) * d; hi.style.transform = `translate3d(${-zx * 7 - sx * .6}px,${-zy * 5 - y * .03}px,0)`; vo.style.transform = `translate3d(${zx * 9 + sx}px,${zy * 6 - y * .1}px,0)`; ko.style.transform = `translate3d(${-zx * 3}px,${y * .12 - zy * 3}px,0)`;
  }
  /* Der große Wochentag passt sich der Länge an (Donnerstag ist breiter als Dienstag) */
  function kopfSetzen() { const p = $('.hn-platz'); if (!p) return; const d = Z.datum(Z.heute()), g = $('strong', ko), r = p.getBoundingClientRect(); $('.hn-dat', ko).textContent = `${d.getDate()}. ${Z.MONATE[d.getMonth()]} ${d.getFullYear()}`; g.textContent = Z.TAGE[d.getDay()]; g.style.fontSize = '100px'; const br = g.getBoundingClientRect().width || 400, gr = Math.min(breit() ? 150 : 112, (r.width + 4) / br * 100); g.style.fontSize = gr + 'px'; ko.style.left = r.left + scrollX + 'px'; ko.style.top = r.top + scrollY + 'px'; }
  function kippen(p) {
    const an = e => { if (ruhig() || zieht) return; const r = p.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height, s = breit() ? 2.6 : 4, v = p.style; v.setProperty('--hn-ry', (x - .5) * s + 'deg'); v.setProperty('--hn-rx', (.5 - y) * s + 'deg'); v.setProperty('--hn-gx', x * 100 + '%'); v.setProperty('--hn-gy', y * 100 + '%'); v.setProperty('--hn-go', 1); }, ab = () => ['--hn-rx', '--hn-ry', '--hn-go'].forEach(v => p.style.removeProperty(v));
    p.addEventListener('pointerdown', an); p.addEventListener('pointermove', e => e.pointerType === 'mouse' && an(e)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => p.addEventListener(v, ab)); p.addEventListener('animationend', e => { if (e.target === p) p.classList.remove('hn-ein'); });
  }

  /* ---------- Seite ---------- */
  function alles() { if (!aktiv()) return; strahl(); tageBau(); todoBau(); frageBau(); }
  function ansicht(neu) { ls(ANSICHT, neu ? 'neu' : 'widgets'); const m = document.getElementById('haupt'); m.innerHTML = ''; AS.ton('klick'); AS.hintergrund('heute'); AS.seiten.heute.render(m); scrollTo(0, 0); }
  function rendern(main) {
    const erst = !$('.hn', main), tag = Z.heute(), alt = $('#hn-ein input', main), fokus = alt && document.activeElement === alt; st.text = alt ? alt.value : st.text; main.onclick = main.oninput = main.onkeydown = null; st.main = main; ebenen();
    if (erst || st.tag !== tag) { st.tag = tag; st.t = jetztMin(); st.vorschau = false; st.stunde = null; st.wahl = null; st.tab = phaseVon(st.t) === 'abends' ? 'morgen' : 'heute'; st.tabVon = ''; } else if (!st.vorschau) st.t = jetztMin();
    st.da = !erst; stundeWar = null; const an = erst && !ruhig() ? ' hn-ein' : '', k = (id, n) => `<section class="hn-p${an}" id="hn-k-${id}" style="--hn-d:${n * .07}s"></section>`;
    main.innerHTML = `<div class="hn"><header class="hn-platz hn-voll"><h1 id="kopf-titel">${Z.lang()}</h1></header>${k('tag', 0)}<section class="hn-p hn-voll hn-frage" hidden aria-live="polite"></section><section class="hn-p hn-voll hn-bildfrage hn-frage" hidden></section>${k('tage', 1)}${k('todo', 2)}<div class="hn-voll hn-tagende" id="raster"></div>${k('geld', 3)}${k('wetter', 4)}${k('geb', 5)}<div class="hn-voll hn-fuss"><button class="hn-bt" data-bild>${i('image')}Dein Bild</button><button class="hn-bt" data-widgets>${i('squares-four')}Meine Widgets</button></div></div>`;
    kopfSetzen(); tagBau(); strahl(); tageBau(); todoBau(); geldBau(); wetterBau(); gebBau(); frageBau(); bildFrage($('.hn-bildfrage', main)); phase = ''; reihe(true); phase = phaseVon(st.t); if (st.tab !== 'heute') strahl();
    $('[data-bild]', main).onclick = bildFenster; $('[data-widgets]', main).onclick = () => ansicht(false); $$('.hn-p', main).forEach(kippen); if (sicht) sicht.disconnect(); if ('IntersectionObserver' in window) { sicht = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('hn-ruht', !x.isIntersecting))); ['#hn-k-tag', '#hn-k-wetter'].forEach(q => sicht.observe($(q, main))); } if (fokus) { const f = $('#hn-ein input'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } start();
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (aktiv()) { kopfSetzen(); strahl(); } });
    const d = S.d; if (AS.nox && d.nox.briefing && d.nox.briefingAm !== tag && d.einstellungen.begruessungAm !== tag) { S.aendern(x => x.einstellungen.begruessungAm = tag, 'still'); setTimeout(() => AS.aktiveSeite === 'heute' && AS.nox.briefing(), 1600); }
  }
  function ticken() { if (!aktiv() || zieht) return; if (Z.heute() !== st.tag) return; if (!st.vorschau) { st.t = jetztMin(); standZeigen(); if (!(document.activeElement && document.activeElement.matches('input,textarea'))) reihe(); } wetterLaden(); }
  setInterval(ticken, 30000);
  const altHg = AS.hintergrund; AS.hintergrund = function (id) { altHg.apply(this, arguments); document.documentElement.classList.toggle('hn-an', id === 'heute' && neuAn()); };
  const seite = AS.seiten.heute, altRender = seite.render;
  seite.render = function (main) {
    if (neuAn()) { document.documentElement.classList.add('hn-an'); rendern(main); if (AS.rueckblick) AS.rueckblick.einsetzen(main); if (AS.tagesabschluss) AS.tagesabschluss.einsetzen(main); return; }
    document.documentElement.classList.remove('hn-an'); altRender.call(this, main);
    const r = $('.kopf .rechts', main); if (r) { r.insertAdjacentHTML('afterbegin', `<button class="btn" data-hn-neu>${AS.i('clock')}Mein Tag</button>`); $('[data-hn-neu]', r).onclick = e => { e.stopPropagation(); ansicht(true); }; }
  };
  S.an('geld', () => { if (aktiv()) geldBau(); });
  AS.heuteNeu = { ansicht, bildFenster, dopplung, tagesDaten, todos, aehnlich, zustand: st };
})();
