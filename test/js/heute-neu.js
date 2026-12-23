/* Heute-Seite mit eigenem Bild (v0.49, neu gestaltet in v0.50 nach Rafas Stil-Test: Plakatschrift, Blau, bunte Kacheln, 3D-Symbole)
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
  // Symbole, die es als gerendertes 3D-Objekt gibt (bilder/3d, die Farbe kommt aus --hn-f); alle anderen bleiben Linien-Symbole
  const BASIS = new URL('bilder/3d/', document.baseURI).href; // vollständige Adresse, sonst sucht der Browser neben der CSS-Datei
  const OBJ = new Set('airplane archive barbell bell book-open briefcase broom cake calendar-blank car check-square clock cloud cloud-fog cloud-lightning cloud-rain cloud-snow cloud-sun coffee confetti credit-card drop envelope-simple exam file-text film-strip first-aid flag flag-checkered fork-knife game-controller gas-pump gear gift graduation-cap heart house kanban key lightbulb lightning map-pin moon music-note note note-pencil package paint-brush phone piggy-bank pizza printer scissors shopping-cart soccer-ball sparkle star student sun t-shirt tag timer tooth trash tree-evergreen user users video-camera wallet'.split(' '));
  const o3 = (k, c = '') => OBJ.has(k) ? `<span class="hn-o ${c}" style="--hn-o:url(${BASIS}${k}.webp)" aria-hidden="true"></span>` : `<span class="hn-o hn-lin ${c}" aria-hidden="true">${ic(k)}</span>`;
  const HAKEN = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M8 15.5l5 5L22 10.5" fill="none" stroke="#0a0a0c" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ANSICHT = 'alltags-studio-heute-ansicht', HINWEIS = 'alltags-studio-heute-bildhinweis';
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const neuAn = () => ls(ANSICHT) !== 'widgets';
  const st = { main: null, tag: '', t: jetztMin(), tab: 'heute', tabVon: '', wahl: null, tagAuf: null, geld: null, feld: false, wann: 'heute' };
  let H = [], M = [];
  // eigene Änderungen melden sich leise, damit die Seite nicht mitten in der Bewegung neu gezeichnet wird
  const aendern = fn => { S.aendern(fn, 'heute-still'); if (AS.mitteilungenBald) AS.mitteilungenBald(); };

  /* ---------- Farben und Symbole ---------- */
  function farbTon(hex) { const m = /^#([0-9a-f]{6})/i.exec(hex || ''); if (!m) return 'pr'; const n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, x = Math.max(r, g, b), d = x - Math.min(r, g, b); if (d < 24) return 'gr'; const h = 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4); return h >= 185 && h < 265 ? 'am' : h >= 80 && h < 185 ? 'fu' : h >= 265 && h < 345 ? 'ed' : 'pr'; }
  const KAT = { amt: 'am', schule: 'am', sport: 'fu', fcm: 'fu', privat: 'pr', geb: 'pr' };
  const EDIT = /\b(edits?|amv|reels?|video|schnitt|posten|posting|thumbnail)\b/i;
  // „Privat“ ist fast alles: Haushalt, Familie und Termine bekommen eigene Farben, damit die Farbe wieder etwas sagt. An den Kategorien selbst ändert das nichts.
  const UNTER = [[/geschenk|geburtstag|familie|bescherung|heiligabend|weihnacht|silvester|neujahr|ostern|oma|opa|mama|papa|eltern/i, 'fa'], [/arzt|zahn|friseur|praxis|impf|klinik|werkstatt|tüv|termin/i, 'te'], [/aufräum|putz|müll|tonne|wäsche|saug|wisch|abwasch|einkauf|kochen|zimmer|wohnung|garten|rewe|edeka|lidl|aldi/i, 'ha']];
  const ton = (kat, titel) => { if (EDIT.test(titel || '')) return 'ed'; const t = KAT[kat] || (kat ? farbTon(S.kat(kat).farbe) : 'pr'); if (t !== 'pr') return t; const u = UNTER.find(x => x[0].test(titel || '')); return u ? u[1] : kat === 'geb' ? 'fa' : 'pr'; };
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
    if (!at || at.art !== 'frei') { const f = AS.feiertag && AS.feiertag(iso); if (f && ![...ganz, ...l].some(x => norm(x.n).includes(norm(f.name)))) ganz.unshift({ id: 'ft-' + iso, n: f.name, ic: bildFuer(f.name, '', 'star'), c: 'fa' }); }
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
    k.innerHTML = `<p>Meinst du dasselbe? ${n === 0 ? 'Heute' : n === 1 ? 'Morgen' : 'Am ' + Z.kurz(x.iso)} stehen ${zeile(x.gut)} und ${zeile(x.weg)}.</p><div class="hn-reihe"><button class="hn-kp" data-z>Zusammenlegen</button><button class="hn-kp hn-n" data-b>Beide behalten</button></div>`;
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
  let A0 = 360;
  function tagBau() {
    const k = $('#hn-k-tag');
    k.innerHTML = `<h2><span>Tagesablauf</span><span class="hn-seg" role="tablist"><i></i>${['heute', 'morgen'].map(x => `<button role="tab" data-tab="${x}">${x === 'heute' ? 'Heute' : 'Morgen'}</button>`).join('')}</span><button class="hn-kp" id="hn-tneu" aria-label="Termin eintragen">${ic('plus')}</button></h2><p id="hn-satz" role="status"></p><div class="hn-gz"></div><div class="hn-inh"></div><div class="hn-de" id="hn-det"><div></div></div>`;
    $$('[data-tab]', k).forEach(b => b.onclick = () => { st.tab = b.dataset.tab; st.tabVon = 'hand'; st.wahl = null; strahl(true); vib(8); AS.ton('klick'); });
    $('#hn-tneu').onclick = () => AS.terminNeu();
  }
  function strahl(neu) {
    const k = $('#hn-k-tag'), D = tagesDaten(Z.heute()), Mo = tagesDaten(Z.plusTage(Z.heute(), 1)); H = D.l; M = Mo.l;
    const li = L(), ganz = (st.tab === 'heute' ? D : Mo).ganz, inh = $('.hn-inh', k);
    k.classList.toggle('hn-tab-morgen', st.tab === 'morgen');
    $('.hn-gz', k).innerHTML = ganz.slice(0, 4).map(g => `<span class="hn-${g.c}">${o3(g.ic)}${esc(g.n)}</span>`).join('') + (ganz.length > 4 ? `<span>+${ganz.length - 4} weitere</span>` : ''); $('.hn-gz', k).hidden = !ganz.length;
    if (li.length) {
      inh.innerHTML = `<div class="hn-sc"><div class="hn-zl"><div class="hn-ln"></div><div class="hn-lf"></div>${li.map(s => `<button class="hn-st hn-${s.c}" data-key="${esc(s.key)}"><span class="hn-kr">${o3(s.ic)}${s.mit ? `<span class="hn-wa">${ic('warning')}</span>` : ''}<span class="hn-hk">${HAKEN}</span></span><strong>${uhr(s.z)}</strong><b>${esc(s.n)}</b></button>`).join('')}<div class="hn-jt"></div></div></div>`;
      $$('.hn-st', inh).forEach((b, n) => { b.onclick = () => { st.wahl = st.wahl === b.dataset.key ? null : b.dataset.key; detail(); standZeigen(); vib(8); }; if (neu && !ruhig()) b.animate([{ opacity: 0, transform: 'translateX(30px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(n, 6) * 55, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
    } else freiBau(inh, ganz);
    A0 = Math.max(0, Math.min(360, ...H.map(s => s.z - 30)));
    const on = $(`[data-tab=${st.tab}]`, k), sg = $('.hn-seg i', k); $$('[data-tab]', k).forEach(b => b.setAttribute('aria-selected', b === on)); sg.style.width = on.offsetWidth + 'px'; sg.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    detail(); standZeigen(); mitte();
  }
  function freiBau(el, ganz) {
    const wort = st.tab === 'heute' ? 'Heute' : 'Morgen', arbeit = ganz.some(g => String(g.id).startsWith('arbeit-')), off = todos().filter(a => !a.ok)[0], plan = st.tab === 'heute' && off && freierPlatz() != null;
    el.innerHTML = `<div class="hn-frei hn-fu">${o3('coffee')}<div><h3>${arbeit ? 'Keine festen Termine' : wort + ' ist frei'}</h3><p class="hn-l">${ganz.length ? 'Ohne feste Uhrzeit, siehe oben.' : 'Keine Termine eingetragen.'}${plan ? ` Vorschlag: <b style="color:var(--hn-w)">${esc(off.n)}</b>` : ''}</p></div></div><div class="hn-reihe" style="margin-bottom:10px">${plan ? '<button class="hn-kp" data-p>Heute einplanen</button>' : ''}<button class="hn-kp hn-n" data-n>Termin eintragen</button></div>`;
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
  function standZeigen() {
    const k = $('#hn-k-tag'); if (!k) return; const z = $('.hn-zl', k), li = L(), heute = st.tab === 'heute', nx = heute && naechste(), t = st.t;
    if (z) {
      const el = $$('.hn-st', z); if (el.length !== li.length) return;
      el.forEach((b, n) => { const s = li[n], f = heute && fertig(s); b.className = `hn-st hn-${s.c}${f ? ' hn-fertig' : ''}${nx === s ? ' hn-next' : ''}${st.wahl === s.key ? ' hn-wahl' : ''}${s.mit ? ' hn-versetzt' : ''}`; b.setAttribute('aria-expanded', st.wahl === s.key); b.setAttribute('aria-label', `${s.n}, ${uhr(s.z)}${f ? ', erledigt' : ''}${s.mit ? ', überschneidet sich mit ' + s.mit : ''}`); });
      const x = el.map(b => b.offsetLeft + b.offsetWidth / 2), w = z.offsetWidth, r = ($('.hn-kr', z).offsetWidth / 2) + 13;
      let q = 0; if (heute) { const P = [[A0, 0], ...li.flatMap((s, n) => [[s.z, x[n] - r], [Math.max(s.z, Math.min(s.e, li[n + 1] ? li[n + 1].z - 1 : 1439)), x[n] + r]]), [1440, w]]; for (let n = 1; n < P.length; n++) if (t <= P[n][0]) { q = P[n - 1][1] + Math.max(0, t - P[n - 1][0]) / (P[n][0] - P[n - 1][0] || 1) * (P[n][1] - P[n - 1][1]); break; } }
      $('.hn-lf', z).style.transform = `scaleX(${Math.max(0, q / w)})`; $('.hn-jt', z).style.cssText = heute ? `transform:translateX(${q}px)` : 'display:none';
    }
    const offen = H.filter(s => !fertig(s)), sa = $('#hn-satz'), bis = offen.length ? Math.max(...offen.map(s => s.e)) : 0;
    const satz = heute ? (!H.length ? '' : nx ? `<b>${esc(nx.n)}</b> ${rest(nx)}${bis > t ? `, ab ${uhr(bis)} frei` : ''}` : '<b>Alles geschafft</b>, der Rest vom Tag ist frei') : M.length ? `Los geht es um <b>${uhr(M[0].z)}</b>, ab ${uhr(Math.max(...M.map(s => s.e)))} frei` : '';
    if (sa.innerHTML !== satz) sa.innerHTML = satz; sa.hidden = !satz;
  }
  /* Ab 20 Uhr zeigt der Tagesablauf zuerst morgen, und offene To-dos lassen sich auf morgen schieben */
  let phase = '';
  const phaseVon = t => t >= 1200 ? 'abends' : 'tag';
  function reihe() { const p = phaseVon(st.t); if (p === phase) return; phase = p; const nt = p === 'abends' ? 'morgen' : 'heute'; if (nt !== st.tab && st.tabVon !== 'hand') { st.tab = nt; strahl(true); } todoBau(); }

  /* ---------- Nächste Tage: fünf Kacheln in der Farbe des Wichtigsten ---------- */
  function tageBau() {
    const k = $('#hn-k-tage'), heute = Z.heute(), tage = [1, 2, 3, 4, 5].map(n => Z.plusTage(heute, n));
    const daten = tage.map(iso => {
      const D = tagesDaten(iso), off = S.d.aufgaben.filter(a => !a.erledigt && a.faellig === iso && !zeitVon(a, iso)).concat((S.d.erinnerungen || []).filter(a => !a.erledigt && a.faellig === iso && !a.zeit)).map(a => ({ n: a.titel, ic: bildFuer(a.titel, a.kat), c: ton(a.kat || 'privat', a.titel) }));
      const arbeit = D.l.filter(s => s.art === 'arbeit'), termine = D.l.filter(s => s.art !== 'arbeit'), alle = [...termine, ...D.ganz, ...off];
      return { iso, d: Z.datum(iso), h: alle[0] || arbeit[0], mehr: alle.length - 1, liste: [...arbeit, ...alle].sort((a, b) => (a.z ?? -1) - (b.z ?? -1)) };
    });
    k.innerHTML = `<h2><span>Nächste Tage</span></h2><div class="hn-ta">${daten.map((x, n) => `<button class="hn-${x.h ? x.h.c : 'gr'}${x.h ? '' : ' hn-leer'}" data-n="${n}" aria-expanded="${st.tagAuf === x.iso}" aria-label="${Z.TAGE[x.d.getDay()]}, ${x.d.getDate()}. ${x.liste.length ? esc(x.liste.map(y => y.n).join(', ')) : 'nichts geplant'}"><small>${n ? Z.TAGE[x.d.getDay()].slice(0, 2) : 'Morgen'}</small><strong>${x.d.getDate()}</strong>${x.h ? o3(x.h.ic) : '<span class="hn-o"></span>'}<b>${x.h ? esc(x.h.n.replace(/^(\d\.) Weihnachtstag$/, '$1 Feiertag')) : 'frei'}</b>${x.mehr > 0 ? `<em>+${x.mehr}</em>` : ''}</button>`).join('')}</div><div class="hn-de" id="hn-td"><div></div></div>`;
    const zeig = () => {
      const x = daten.find(y => y.iso === st.tagAuf), d = $('#hn-td'); d.classList.toggle('hn-auf', !!x); d.inert = !x; $$('[data-n]', k).forEach((b, n) => b.setAttribute('aria-expanded', !!x && daten[n] === x)); if (!x) return;
      d.firstElementChild.innerHTML = `<div class="hn-mehr"><p><b>${Z.TAGE[x.d.getDay()]}, ${x.d.getDate()}. ${Z.MONATE[x.d.getMonth()]}</b></p>${x.liste.length ? `<ul>${x.liste.slice(0, 8).map(y => `<li><b>${y.z != null ? uhr(y.z) : ''}</b><span>${esc(y.n)}${y.z != null && y.e - y.z > 15 && y.art !== 'aufgabe' ? ', bis ' + uhr(y.e) : ''}</span></li>`).join('')}</ul>` : '<p>Nichts eingetragen.</p>'}<button class="hn-kp hn-n">Tag öffnen</button></div>`; $('button', d).onclick = () => tagOeffnen(x.iso);
    };
    $$('[data-n]', k).forEach((b, n) => b.onclick = () => { st.tagAuf = st.tagAuf === tage[n] ? null : tage[n]; zeig(); }); zeig();
  }

  /* ---------- To-dos ---------- */
  function todoBau() {
    const k = $('#hn-k-todo'); if (!k) return; const altFeld = $('input', k), text = altFeld ? altFeld.value : st.text || '', fokus = altFeld && document.activeElement === altFeld;
    const A = todos(), offen = A.filter(a => !a.ok), zeig = A.slice(0, 8), geplant = H.filter(s => s.art === 'aufgabe' || s.art === 'erinnerung').filter(s => s.ok !== true).length, abend = phaseVon(st.t) === 'abends';
    k.innerHTML = `<h2><span>${abend ? 'Heute noch' : 'To-dos'}</span><small id="hn-zahl"></small><button class="hn-kp hn-pl" aria-label="To-do eintragen" aria-expanded="${st.feld}">${ic('plus')}</button></h2><div class="hn-de ${st.feld ? 'hn-auf' : ''}" id="hn-ein"><div><form class="hn-inp"><input aria-label="Neues To-do" placeholder="Was steht an?" maxlength="120" enterkeyhint="done" autocomplete="off"><div class="hn-wahl3" role="group" aria-label="Wann">${[['ohne', 'Ohne Datum'], ['heute', 'Heute'], ['morgen', 'Morgen']].map(([w, n]) => `<button type="button" data-w="${w}" aria-pressed="${st.wann === w}">${n}</button>`).join('')}</div><button class="hn-kp">Speichern</button></form></div></div><div class="hn-td">${zeig.map(a => `<div class="hn-ck hn-${a.c}${a.ok ? ' hn-ok' : ''}${(a.n.length > 15 || a.ueber) ? ' hn-lang' : ''}" data-id="${a.id}"><button class="hn-tn" aria-expanded="false">${o3(a.ic)}<span>${esc(a.n)}${a.ueber ? `<small>seit ${a.ueber} Tag${a.ueber > 1 ? 'en' : ''} überfällig</small>` : ''}</span></button><button class="hn-hak" role="checkbox" aria-checked="${a.ok}" aria-label="${esc(a.n)} erledigt"><u>${HAKEN}</u></button></div>`).join('') || `<p class="hn-l">Nichts offen.</p>`}</div>${A.length > 8 || geplant ? `<div class="hn-zu"><span>${[A.length > 8 ? `${A.length - 8} weitere` : '', geplant ? `${geplant} ${geplant === 1 ? 'steht' : 'stehen'} im Tagesablauf` : ''].filter(Boolean).join(', ')}</span>${A.length > 8 ? '<button class="hn-kp hn-n" data-alle>Alle ansehen</button>' : ''}</div>` : ''}${abend && offen.length ? `<button class="hn-kp hn-breit" data-morgen>${offen.length === 1 ? 'Offenes' : 'Alle ' + offen.length + ' offenen'} auf morgen schieben</button>` : ''}`;
    zahl(A); const f = $('input', k); f.value = text; feldTab(); if (fokus) f.focus();
    $('.hn-pl', k).onclick = () => feld(); $$('[data-w]', k).forEach(b => b.onclick = () => { st.wann = b.dataset.w; $$('[data-w]', k).forEach(c => c.setAttribute('aria-pressed', c === b)); f.focus(); });
    $('form', k).onsubmit = e => {
      e.preventDefault(); const v = f.value.trim(); if (!v) return; const heute = Z.heute(), id = S.id(), w = st.wann; f.value = ''; st.text = '';
      aendern(d => d.aufgaben.unshift({ id, titel: v, faellig: w === 'heute' ? heute : w === 'morgen' ? Z.plusTage(heute, 1) : null, spalte: w === 'morgen' ? 'woche' : 'heute', erledigt: false, teile: [], kat: AS.aufgabeKat ? AS.aufgabeKat(v) : null }));
      st.feld = false; todoBau(); tageBau(); frageBau(); AS.ton('klick'); const z = $(`.hn-ck[data-id="${id}"]`); if (z && !ruhig()) z.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }); if (w === 'morgen') AS.hinweis('Für morgen eingetragen: ' + esc(v));
    };
    const alle = $('[data-alle]', k); if (alle) alle.onclick = () => location.hash = '#/aufgaben';
    const mo = $('[data-morgen]', k); if (mo) mo.onclick = () => aufMorgen(offen);
    $$('.hn-ck', k).forEach(z => { const a = A.find(x => x.id === z.dataset.id); $('.hn-hak', z).onclick = () => haken(a, z, A); $('.hn-tn', z).onclick = () => klappe(a, z, k); });
  }
  const zahl = A => { const n = A.filter(a => !a.ok).length, z = $('#hn-zahl'); if (z) z.textContent = !A.length ? '' : n ? `${n} offen` : 'alles erledigt'; };
  function aufMorgen(l) { const m = Z.plusTage(Z.heute(), 1); mitZurueck(l.length === 1 ? `${esc(l[0].n)} auf morgen geschoben` : `${l.length} auf morgen geschoben`, d => l.forEach(a => { const x = eintrag(d, a); if (!x) return; x.faellig = m; if (a.art === 'aufgabe') { x.spalte = 'woche'; delete x.plan; } else if (x.erinnerung && x.erinnerung.datum) x.erinnerung.datum = m; })); }
  /* Antippen klappt die Möglichkeiten direkt unter der Kachel auf */
  function klappe(a, z, k) {
    const war = $('.hn-opt', k), offen = $('.hn-tn', z).getAttribute('aria-expanded') === 'true'; if (war) war.remove(); $$('.hn-tn', k).forEach(b => b.setAttribute('aria-expanded', 'false')); if (offen) return;
    $('.hn-tn', z).setAttribute('aria-expanded', 'true'); const p = document.createElement('div'), frei = !a.ok && freierPlatz(); p.className = 'hn-opt'; p.innerHTML = `${frei ? `<button class="hn-kp" data-p>${uhr(frei)} einplanen</button>` : ''}${a.ok ? '' : '<button class="hn-kp hn-n" data-m>Auf morgen</button>'}<button class="hn-kp hn-n" data-o>Öffnen</button>`; z.after(p);
    if (!ruhig()) p.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
    const pl = $('[data-p]', p), m = $('[data-m]', p); if (pl) pl.onclick = () => { p.remove(); plane(a, z); }; if (m) m.onclick = () => aufMorgen([a]); $('[data-o]', p).onclick = () => { location.hash = a.art === 'aufgabe' ? '#/aufgaben' : '#/erinnerungen'; };
  }
  function haken(a, z, A) {
    const ok = !a.ok, x = eintrag(S.d, a), serie = a.art === 'erinnerung' && x && x.wdh && x.wdh.art; a.ok = ok; z.classList.toggle('hn-ok', ok); $('.hn-hak', z).setAttribute('aria-checked', ok); zahl(A);
    if (ok) { const r = $('u', z).getBoundingClientRect(); funk(r.x + 14, r.y + 14, a.c); vib([12, 40, 18]); AS.ton('erledigt'); if (!ruhig()) $('.hn-o', z).animate([{ transform: 'none' }, { transform: 'rotate(-14deg) scale(1.25)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); if (A.every(y => y.ok)) setTimeout(() => { for (let n = 0; n < 5; n++) setTimeout(() => funk(innerWidth * (.2 + .15 * n), innerHeight * .4, ['am', 'pr', 'ed', 'fu', 'pr'][n], 24), n * 110); }, 250); }
    if (serie && ok) { setTimeout(() => AS.erinnerungAktion(a.id, 'erledigt'), 500); return; }
    setzeOk(a, ok); if (ok) AS.hinweis('Erledigt: ' + esc(a.n), 'Rückgängig', () => { setzeOk(a, false); alles(); });
  }
  function feldTab() { const a = st.feld; $$('#hn-ein input,#hn-ein button').forEach(e => e.tabIndex = a ? 0 : -1); }
  function feld(z) { st.feld = z === undefined ? !st.feld : z; $('.hn-pl').setAttribute('aria-expanded', st.feld); $('#hn-ein').classList.toggle('hn-auf', st.feld); feldTab(); const f = $('#hn-ein input'); st.feld ? f.focus() : f.blur(); }
  /* Nächste freie halbe Stunde heute, an Arbeitstagen erst danach */
  function freierPlatz() { let s = Math.ceil((jetztMin() + 5) / 15) * 15; for (; s <= 1350; s += 15) if (!H.some(h => s < h.e && s + 30 > h.z)) return s; return null; }
  function plane(a, z) {
    const s = freierPlatz(); if (s == null) { AS.ton('fehler'); AS.hinweis('Heute ist kein freier Platz mehr.'); return; }
    const heute = Z.heute(), v = z && $('.hn-o', z).getBoundingClientRect(); st.tab = 'heute'; st.tabVon = 'hand'; st.wahl = null;
    const auf = () => { mitZurueck(`${esc(a.n)} um ${uhr(s)} eingeplant`, d => { const x = eintrag(d, a); if (!x) return; if (a.art === 'aufgabe') { x.plan = { datum: heute, zeit: uhr(s) }; if (!x.faellig || x.faellig < heute) x.faellig = heute; x.spalte = 'heute'; } else { x.faellig = heute; x.zeit = uhr(s); x.erinnerung = { datum: heute, zeit: uhr(s) }; } }); vib([10, 30, 10]); };
    if (ruhig() || !v) return auf();
    const ziel = $('#hn-k-tag').getBoundingClientRect(), f = document.createElement('div'); f.className = 'hn-flug hn-' + a.c; f.innerHTML = o3(a.ic); document.body.append(f); z.style.opacity = .2; const zy = Math.max(ziel.top + 90, 20), zx = ziel.left + ziel.width / 2;
    f.animate([{ transform: `translate(${v.x - 11}px,${v.y - 11}px) scale(.7)` }, { transform: `translate(${(v.x + zx) / 2 + 50}px,${(v.y + zy) / 2 - 30}px) scale(1.5)`, offset: .5 }, { transform: `translate(${zx - 22}px,${zy}px) scale(1.1)` }], { duration: 650, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }).onfinish = () => { f.remove(); if (!aktiv()) return; funk(zx, zy + 22, a.c, 14); auf(); if (ziel.top < -60) scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  /* ---------- Geld: was pro Tag noch drin ist, drumherum die Ausgaben als Ring ---------- */
  const GELD = { essen: 'pr', einkauf: 'ha', fahrt: 'am', freizeit: 'fu', kleidung: 'ed', sonst: 'gr', reise: 'fa' };
  function geldBau() {
    const k = $('#hn-k-geld'); if (!k) return; const monat = Z.MONATE[Z.datum(Z.heute()).getMonth()], alle = AS.geldNachKat ? AS.geldNachKat() : [], summe = alle.reduce((s, x) => s + x.summe, 0), tg = AS.geldTag ? AS.geldTag() : null;
    let G = alle.slice(0, 5); if (alle.length > 5) G = alle.slice(0, 4).concat({ id: 'rest', name: 'Übriges', summe: alle.slice(4).reduce((s, x) => s + x.summe, 0) });
    const mitte = tg ? (tg.rest > 0 ? [AS.euro(Math.floor(tg.proTag)), 'pro Tag'] : [AS.euro(Math.round(tg.rest)), 'im Minus']) : [AS.euro(Math.round(summe)), 'im ' + monat], U = 2 * Math.PI * 42, lu = G.length > 1 ? 4 : 0; let v = 0;
    k.innerHTML = `<h2><span>Geld</span><button class="hn-kp" aria-label="Ausgabe eintragen">${ic('plus')}</button></h2><div class="hn-rg"><svg viewBox="0 0 112 112" role="img" aria-label="${mitte.join(' ')}. Ausgaben im ${monat}: ${G.map(g => esc(g.name) + ' ' + AS.euro(g.summe)).join(', ') || 'keine'}"><circle cx="56" cy="56" r="42" class="hn-rgl"/>${G.map((g, n) => { const l = g.summe / summe * U, x = `<circle class="hn-${g.id === 'rest' ? 'gr' : GELD[g.id] || farbTon(g.farbe)}" data-n="${n}" cx="56" cy="56" r="42" stroke-dasharray="${Math.max(l - lu, 1)} ${U}" transform="rotate(${v / U * 360 - 90} 56 56)"/>`; v += l; return x; }).join('')}</svg><div role="status"><strong>${mitte[0]}</strong><small>${mitte[1]}</small></div></div><p class="hn-l">${tg ? (tg.zahltag ? `noch ${tg.tage} ${tg.tage === 1 ? 'Tag' : 'Tage'} bis zur Vergütung` : `noch ${tg.tage} ${tg.tage === 1 ? 'Tag' : 'Tage'} im ${monat}`) : 'Einnahmen fehlen noch'}</p>`;
    $('.hn-kp', k).onclick = () => AS.geldAusgabeNeu ? AS.geldAusgabeNeu() : location.hash = '#/geld';
    st.geld = null; $$('circle[data-n]', k).forEach(c => c.onclick = () => { const n = +c.dataset.n; st.geld = st.geld === n ? null : n; $$('circle[data-n]', k).forEach((x, q) => x.classList.toggle('hn-matt', st.geld != null && q !== st.geld)); const g = G[st.geld]; $('.hn-rg strong', k).textContent = g ? AS.euro(Math.round(g.summe)) : mitte[0]; $('.hn-rg small', k).textContent = g ? g.name.split(' ')[0] : mitte[1]; });
    if (!tg) $('.hn-l', k).onclick = () => location.hash = '#/geld';
  }

  /* ---------- Wetter (Open-Meteo, stündlich) ---------- */
  const WSP = 'alltags-studio-wetter-stunden'; let W = null, wLaedt = false, wFehler = false;
  try { W = JSON.parse(localStorage.getItem(WSP)); } catch (e) { }
  function wetterLaden() {
    const ort = S.d.einstellungen.wetter; if (!ort || wLaedt) return; const o = ort.lat + ',' + ort.lon; if (W && W.ort === o && W.tag === Z.heute() && Date.now() - W.zeit < 45 * 60e3) return;
    if (W && (W.ort !== o || W.tag !== Z.heute())) W = null; wLaedt = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ort.lat}&longitude=${ort.lon}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=1`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { W = { zeit: Date.now(), ort: o, tag: Z.heute(), t: j.hourly.temperature_2m, c: j.hourly.weather_code, jt: j.current.temperature_2m, jc: j.current.weather_code }; wFehler = false; try { localStorage.setItem(WSP, JSON.stringify(W)); } catch (e) { } }).catch(() => { wFehler = true; }).finally(() => { wLaedt = false; if (aktiv()) wetterBau(); });
  }
  const nacht = h => { const s = AS.sonne ? AS.sonne(new Date()) : { auf: 480, unter: 960 }; return h * 60 + 30 < s.auf || h * 60 + 30 >= s.unter; };
  function wetterText(c, t, h) { const a = AS.wetterArt(c), n = nacht(h), schnee = a[0] === 'cloud-snow', regen = a[0] === 'cloud-rain' || a[0] === 'cloud-lightning'; return { icon: a[0] === 'sun' && n ? 'moon' : a[0], text: a[1], klar: a[0] === 'sun' || a[0] === 'cloud-sun', voll: !(a[0] === 'sun' || a[0] === 'cloud-sun'), n, schnee, regen, tipp: a[0] === 'cloud-lightning' ? 'lieber drinnen bleiben' : schnee ? 'es kann glatt sein' : regen ? 'nimm einen Schirm mit' : a[0] === 'cloud-fog' ? 'fahr vorsichtig' : t <= 0 && h < 10 ? 'Scheiben kratzen einplanen' : t <= 5 ? 'nimm die dicke Jacke' : t >= 26 ? 'denk ans Trinken' : t >= 18 ? 'T-Shirt reicht' : 'eine Jacke reicht' }; }
  function wetterBau() {
    const k = $('#hn-k-wetter'); if (!k) return; const ort = S.d.einstellungen.wetter, kopf = '<h2><span>Wetter</span></h2>'; datumZeile();
    if (!ort) { k.innerHTML = kopf + `<p class="hn-l">Dafür brauche ich einmal deinen Standort.</p><button class="hn-kp hn-breit" data-ort>Standort nutzen</button>`; $('[data-ort]', k).onclick = () => { if (!navigator.geolocation) { AS.hinweis('Dein Gerät gibt keinen Standort frei.'); return; } navigator.geolocation.getCurrentPosition(p => { aendern(d => d.einstellungen.wetter = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), ort: '' }); wetterBau(); }, () => { AS.ton('fehler'); AS.hinweis('Standort nicht erlaubt. Du kannst ihn im Browser freigeben.'); }, { timeout: 10000 }); }; return; }
    wetterLaden(); if (!W) { k.innerHTML = kopf + `<p class="hn-l">${wFehler ? 'Gerade nicht erreichbar.' : 'Wird geladen.'}</p>${wFehler ? '<button class="hn-kp hn-n hn-breit" data-noch>Noch mal</button>' : ''}`; const b = $('[data-noch]', k); if (b) b.onclick = () => { wFehler = false; wetterBau(); }; return; }
    const h = new Date().getHours(), t = Math.round(W.jt), x = wetterText(W.jc, t, h), spaeter = [h + 3, h + 6, h + 9].filter(n => n < 24);
    k.innerHTML = kopf + `<div class="hn-we">${o3(x.icon, x.icon === 'sun' ? 'hn-pr' : 'hn-wf')}<strong>${t}°</strong><p>${esc(x.text.charAt(0).toUpperCase() + x.text.slice(1))}, ${esc(x.tipp)}</p></div>${spaeter.length ? `<ul class="hn-wl">${spaeter.map(n => { const y = wetterText(W.c[n], W.t[n], n); return `<li aria-label="${n} Uhr, ${Math.round(W.t[n])} Grad, ${esc(y.text)}"><small>${n} Uhr</small>${o3(y.icon, y.icon === 'sun' ? 'hn-pr' : 'hn-wf')}<b>${Math.round(W.t[n])}°</b></li>`; }).join('')}</ul>` : ''}`;
  }

  /* ---------- Geburtstag ---------- */
  function gebBau() {
    const k = $('#hn-k-geb'), l = S.d.geburtstage.filter(g => g.tag).map(g => ({ g, n: AS.naechsterGeburtstag(g) })).sort((a, b) => a.n.tage - b.n.tage)[0];
    if (!l) { k.hidden = true; return; } k.hidden = false;
    const { g, n } = l, ich = g.beziehung === 'Ich', gs = AS.geschenkStand && !ich ? AS.geschenkStand(g) : null, fehlt = !ich && n.tage <= 21 && !(gs && gs.besorgt), nah = n.tage <= 7 || fehlt;
    k.innerHTML = `<button class="hn-gebz ${nah ? 'hn-fa hn-nah' : 'hn-fa'}">${o3('cake')}<strong>${n.tage === 0 ? 'Heute' : n.tage === 1 ? 'Morgen' : n.tage + ' Tage'}</strong><span>${esc(ich ? 'Dein Geburtstag' : `${n.tage > 1 ? 'bis ' : ''}${g.name.split(' ')[0]}${n.alter ? `, wird ${n.alter}` : ''}`)}${fehlt ? '<small>Geschenk fehlt noch</small>' : gs && gs.besorgt ? '<small>Geschenk ist da</small>' : ''}</span><i class="hn-i">${ic('caret-right')}</i></button>`; $('button', k).onclick = () => location.hash = '#/geburtstage';
  }

  /* ---------- Eigenes Bild, nur auf diesem Gerät ---------- */
  const bild = { hinten: '', vorn: '', px: 50, py: 60 }; let db = null, bildDa = false;
  const dbAuf = () => db ? Promise.resolve(db) : new Promise((ok, f) => { const r = indexedDB.open('alltags-studio-heute', 1); r.onupgradeneeded = () => r.result.createObjectStore('bild'); r.onsuccess = () => ok(db = r.result); r.onerror = () => f(r.error); });
  const dbTu = (art, fn) => dbAuf().then(d => new Promise((ok, f) => { const t = d.transaction('bild', art), r = fn(t.objectStore('bild')); t.oncomplete = () => ok(r && r.result); t.onerror = () => f(t.error); }));
  async function bildLaden() {
    try { const x = await dbTu('readonly', s => s.get('heute')); ['hinten', 'vorn'].forEach(k => { if (bild[k]) URL.revokeObjectURL(bild[k]); bild[k] = x && x[k] ? URL.createObjectURL(x[k]) : ''; }); bild.px = x && x.px != null ? x.px : 50; bild.py = x && x.py != null ? (x.vorn && x.py === 100 ? 0 : x.py) : 60; /* 100 war in v0.49 der Startwert und verdeckte auf breiten Bildschirmen den Wochentag */ } catch (e) { }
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
    const verh = h ? h.v : alt.v, neu = { hinten: h ? h.blob : alt.hinten, v: verh, vorn: null, px: h ? 50 : alt.px, py: h ? 60 : alt.py }; if (v) { if (Math.abs(v.v / verh - 1) > .02) throw new Error('Die beiden Bilder passen nicht zusammen, sie haben ein anderes Format.'); neu.vorn = v.blob; neu.px = 4; neu.py = 0; }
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
  function bildFrage(k) { const zeig = bildDa && !bild.hinten && ls(HINWEIS) !== 'nein'; k.hidden = !zeig; if (!zeig) return; k.innerHTML = `<p>Für den Hintergrund kannst du ein eigenes Bild nehmen. Es bleibt auf diesem Gerät.</p><div class="hn-reihe"><button class="hn-kp" data-j>Bild auswählen</button><button class="hn-kp hn-n" data-n>Später</button></div>`; $('[data-j]', k).onclick = bildFenster; $('[data-n]', k).onclick = () => { ls(HINWEIS, 'nein'); k.hidden = true; }; }

  /* ---------- Ebenen, Funken und Glut ---------- */
  let P = [], fx, F, ko, laeuft = false;
  const aktiv = () => document.documentElement.classList.contains('hn-an') && st.main && !!$('.hn', st.main);
  function ebenen() {
    if ($('#hn-hinten')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="hn-eb" id="hn-hinten" aria-hidden="true"><div class="hn-verlauf"></div><img alt="" hidden><div class="hn-dunkel"></div></div><div class="hn-kopf" id="hn-kopf" aria-hidden="true"><p class="hn-dat" style="margin-top:0"></p><strong></strong></div><div class="hn-eb" id="hn-vorn" aria-hidden="true"><img alt="" hidden></div><canvas id="hn-funken" aria-hidden="true"></canvas>');
    F = $('#hn-funken'); fx = F.getContext('2d'); ko = $('#hn-kopf'); flaeche();
    let bw = innerWidth; addEventListener('resize', () => { flaeche(); if (innerWidth !== bw) { bw = innerWidth; if (aktiv()) { kopfSetzen(); strahl(); } } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && aktiv()) { ticken(); } });
    bildLaden();
  }
  function flaeche() { if (!F) return; const d = Math.min(devicePixelRatio || 1, 2); F.width = innerWidth * d; F.height = innerHeight * d; fx.setTransform(d, 0, 0, d, 0, 0); }
  const farbe = c => getComputedStyle(document.documentElement).getPropertyValue('--hn-' + c + '2').trim();
  function funk(x, y, c, n = 20) { if (ruhig() || !fx) return; const f = farbe(c); for (let k = 0; k < n; k++) { const w = Math.random() * 6.283, v = 2.2 + Math.random() * 5.5; P.push({ x, y, a: Math.cos(w) * v, b: Math.sin(w) * v - 2, l: 1, r: 1.5 + Math.random() * 2.5, f: k % 3 ? f : '#fff7ef' }); } start(); }
  function start() { if (!laeuft && aktiv() && !ruhig() && !document.hidden) { laeuft = true; requestAnimationFrame(lauf); } }
  // läuft nur, solange Funken fliegen; sonst rechnet die Seite im Stillstand nichts
  function lauf() {
    fx.clearRect(0, 0, innerWidth, innerHeight); if (!P.length || !aktiv() || document.hidden) { laeuft = false; P = []; return; } requestAnimationFrame(lauf); fx.lineCap = 'round';
    for (const p of P) { p.x += p.a; p.y += p.b; p.b += .17; p.a *= .975; p.l -= .022; fx.globalAlpha = Math.max(p.l, 0); fx.strokeStyle = p.f; fx.lineWidth = p.r; fx.beginPath(); fx.moveTo(p.x, p.y); fx.lineTo(p.x - p.a * 2, p.y - p.b * 2); fx.stroke(); } P = P.filter(p => p.l > 0);
  }
  const datumZeile = () => { const e = ko && $('.hn-dat', ko); if (!e) return; const d = Z.datum(Z.heute()), w = W && W.tag === Z.heute() ? `, ${Math.round(W.jt)}° ${wetterText(W.jc, W.jt, new Date().getHours()).text}` : ''; e.textContent = `${d.getDate()}. ${Z.MONATE[d.getMonth()]}${w}`; };
  /* Der große Wochentag passt sich der Länge an (Donnerstag ist breiter als Dienstag) */
  function kopfSetzen() { const p = $('.hn-platz'); if (!p) return; const d = Z.datum(Z.heute()), g = $('strong', ko), r = p.getBoundingClientRect(); datumZeile(); g.textContent = Z.TAGE[d.getDay()]; g.style.fontSize = '100px'; const br = g.getBoundingClientRect().width || 400, gr = Math.min(breit() ? 122 : 74, (r.width + 4) / br * 100); g.style.fontSize = gr + 'px'; ko.style.left = r.left + scrollX + 'px'; ko.style.top = r.top + scrollY + 'px'; }
  /* ---------- Seite ---------- */
  function alles() { if (!aktiv()) return; strahl(); tageBau(); todoBau(); frageBau(); }
  function ansicht(neu) { ls(ANSICHT, neu ? 'neu' : 'widgets'); const m = document.getElementById('haupt'); m.innerHTML = ''; AS.ton('klick'); AS.hintergrund('heute'); AS.seiten.heute.render(m); scrollTo(0, 0); }
  function rendern(main) {
    const erst = !$('.hn', main), tag = Z.heute(), alt = $('#hn-ein input', main), fokus = alt && document.activeElement === alt; st.text = alt ? alt.value : st.text; main.onclick = main.oninput = main.onkeydown = null; st.main = main; ebenen();
    if (erst || st.tag !== tag) { st.tag = tag; st.t = jetztMin(); st.wahl = null; st.tab = phaseVon(st.t) === 'abends' ? 'morgen' : 'heute'; st.tabVon = ''; } else st.t = jetztMin();
    st.da = !erst; const an = erst && !ruhig() ? ' hn-ein' : '', k = (id, n) => `<section class="hn-p${an}" id="hn-k-${id}" style="--hn-d:${n * .07}s"></section>`;
    main.innerHTML = `<div class="hn"><header class="hn-platz hn-voll"><h1 id="kopf-titel">${Z.lang()}</h1></header>${k('tag', 0)}${k('todo', 1)}${k('tage', 2)}<section class="hn-p hn-voll hn-frage" hidden aria-live="polite"></section><section class="hn-p hn-voll hn-bildfrage hn-frage" hidden></section><div class="hn-voll hn-tagende" id="raster"></div>${k('geld', 3)}${k('wetter', 4)}${k('geb', 5)}<div class="hn-voll hn-fuss"><button class="hn-kp hn-n" data-bild>${i('image')}Dein Bild</button><button class="hn-kp hn-n" data-widgets>${i('squares-four')}Meine Widgets</button></div></div>`;
    kopfSetzen(); tagBau(); strahl(); tageBau(); todoBau(); geldBau(); wetterBau(); gebBau(); frageBau(); bildFrage($('.hn-bildfrage', main)); phase = phaseVon(st.t);
    $('[data-bild]', main).onclick = bildFenster; $('[data-widgets]', main).onclick = () => ansicht(false); $$('.hn-p', main).forEach(p => p.addEventListener('animationend', e => { if (e.target === p) p.classList.remove('hn-ein'); })); if (fokus) { const f = $('#hn-ein input'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (aktiv()) { kopfSetzen(); strahl(); } });
    const d = S.d; if (AS.nox && d.nox.briefing && d.nox.briefingAm !== tag && d.einstellungen.begruessungAm !== tag) { S.aendern(x => x.einstellungen.begruessungAm = tag, 'still'); setTimeout(() => AS.aktiveSeite === 'heute' && AS.nox.briefing(), 1600); }
  }
  function ticken() { if (!aktiv() || Z.heute() !== st.tag) return; st.t = jetztMin(); standZeigen(); if (!(document.activeElement && document.activeElement.matches('input,textarea'))) reihe(); wetterLaden(); }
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
