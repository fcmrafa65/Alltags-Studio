/* Seite: Essen
   Wochenplan (Früh, Mittag, Abend) mit Ziehen · Einkaufsliste nach Läden und Kategorien, automatisch aus dem Plan ·
   „Was esse ich heute?“ aus deinen Favoriten · Rezepte mit Portionen · Kochmodus mit Timer */
(function () {
  const S = AS.store, Z = AS.zeit;
  const SLOTS = [['frueh', 'Früh', '#FFD36A'], ['mittag', 'Mittag', '#FF9B6A'], ['abend', 'Abend', '#9B8CFF']];
  const ICONS = ['fork-knife', 'pizza', 'hamburger', 'bowl-food', 'fish', 'egg', 'cooking-pot', 'coffee', 'cookie', 'orange', 'pepper', 'cake'];
  const FARBEN = ['#FF9B6A', '#5FD39A', '#FFD36A', '#3B8CFF', '#FF6FB0', '#9B8CFF', '#4FD1E8', '#C08A5B'];
  const SCHLUESSEL = { obst: /tomate|paprika|banane|apfel|äpfel|salat|zwiebel|gurke|kartoffel|karotte|möhre|zitrone|knoblauch|avocado|beere|traube|pilz|champignon|brokkoli|zucchini|mais|orange|mango/, kuehl: /milch|käse|kaese|joghurt|butter|hähnchen|haehnchen|wurst|salami|schinken|sahne|eier|\bei\b|quark|hack|fleisch|lachs|mozzarella|frischkäse|tofu/, vorrat: /nudel|pasta|spaghetti|reis|mehl|zucker|tortilla|wrap|soße|sosse|sauce|öl|essig|dose|bohnen|linsen|müsli|haferflocken|gewürz|salz|pfeffer|teig|honig|marmelade|nutella|chips|kaffee|tee/, tk: /tk|tiefkühl|pommes|eis\b|pizza/, getraenke: /wasser|spezi|cola|saft|limo|energy|bier/, brot: /brot|brötchen|broetchen|toast|baguette|croissant|brezel/, haushalt: /spülmittel|spuelmittel|müllbeutel|klopapier|toilettenpapier|küchenrolle|waschmittel|schwamm|alufolie/, pflege: /zahnpasta|zahnbürste|duschgel|shampoo|deo|seife|creme|rasier/ };
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const E = () => S.d.essen;
  const aendern = (fn, b = 'essen-still') => S.aendern(d => fn(d.essen), b);
  const st = { main: null, woche: null, ideen: [] };
  const fz = v => (Math.round(v * 100) / 100).toString().replace('.', ',');

  function montag(iso) { const d = Z.datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z.iso(d); }
  const rezept = id => E().rezepte.find(r => r.id === id);

  /* ---------- Einkaufsliste: Logik ---------- */
  function katFuer(name) {
    const n = name.toLowerCase().trim();
    if (E().gelernt[n]) return E().gelernt[n];
    for (const [k, re] of Object.entries(SCHLUESSEL)) if (re.test(n) && E().kategorien.some(x => x.id === k)) return k;
    return E().kategorien.some(x => x.id === 'sonst') ? 'sonst' : E().kategorien[0].id;
  }
  function lesenEintrag(text) {
    const m = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|stk|stück|pck|packung|dose|dosen|bund|el|tl)?\.?\s+(.+)$/i);
    if (m) return { menge: parseFloat(m[1].replace(',', '.')), einheit: (m[2] || '').toLowerCase().replace('stück', 'Stk').replace('stk', 'Stk'), name: m[3].trim() };
    return { menge: null, einheit: '', name: text.trim() };
  }
  const gesamt = e => e.anteile.reduce((s, a) => s + (a.menge || 0), 0);
  function hinzufuegen(e, name, menge, einheit, key, rezeptId) {
    const n = name.trim(), vorhanden = e.liste.find(x => !x.erledigt && x.name.toLowerCase() === n.toLowerCase() && (x.einheit || '') === (einheit || ''));
    if (vorhanden) { const a = vorhanden.anteile.find(x => x.key === key); if (a && key !== 'manuell') a.menge = menge; else vorhanden.anteile.push({ key, menge, rezept: rezeptId }); return vorhanden.id; }
    const id = S.id(); e.liste.push({ id, name: n, einheit: einheit || '', kat: katFuer(n), erledigt: false, anteile: [{ key, menge, rezept: rezeptId }] }); return id;
  }
  function planSetzen(iso, slot, wert) {
    const key = iso + '|' + slot, neu = [];
    aendern(e => {
      e.liste.forEach(x => { if (!x.erledigt) x.anteile = x.anteile.filter(a => a.key !== key); });
      e.liste = e.liste.filter(x => x.erledigt || x.anteile.length);
      e.plan[iso] = e.plan[iso] || {};
      if (wert) e.plan[iso][slot] = wert; else delete e.plan[iso][slot];
      if (wert && wert.rezept && e.auto) {
        const r = e.rezepte.find(x => x.id === wert.rezept);
        (r?.zutaten || []).filter(z => !z.da && z.name).forEach(z => neu.push(hinzufuegen(e, z.name, z.menge, z.einheit, key, r.id)));
      }
    });
    return neu;
  }

  /* ---------- Wochenplan ---------- */
  function wochenplan() {
    const m = st.woche, heute = Z.heute(), tage = [...Array(7)].map((_, i) => Z.plusTage(m, i));
    const ende = Z.datum(tage[6]);
    return `<section class="glas wg-k ep2"><h3>${AS.i('calendar-blank')}Wochenplan<span class="mini">${Z.datum(m).getDate()}. bis ${ende.getDate()}. ${Z.MONATE[ende.getMonth()]}</span>
      <button class="rund" data-e="woche-zurueck" aria-label="Woche zurück">${AS.i('caret-left')}</button><button class="rund" data-e="woche-vor" aria-label="Woche weiter">${AS.i('caret-right')}</button>
      <button class="aut2 ${E().auto ? 'an' : ''}" data-e="auto" title="Zutaten automatisch auf die Einkaufsliste">${AS.i('shopping-cart')}<span>Zutaten automatisch auf Liste</span><i class="schalter ${E().auto ? 'an' : ''}"></i></button></h3>
      <div class="epg2"><div></div>${tage.map(t => { const d = Z.datum(t); return `<div class="eph2 ${t === heute ? 'heute' : ''}"><b>${Z.TAGE[d.getDay()].slice(0, 2)}</b><span>${d.getDate()}.</span></div>`; }).join('')}
      ${SLOTS.map(([s, n, c]) => `<div class="epr2">${n}</div>${tage.map(t => zelle(t, s, c)).join('')}`).join('')}</div></section>`;
  }
  function zelle(iso, slot, farbe) {
    const w = (E().plan[iso] || {})[slot], r = w && w.rezept ? rezept(w.rezept) : null, heute = iso === Z.heute();
    const inhalt = r ? `<span class="ez-i">${AS.i(r.icon || 'fork-knife')}</span><span class="ez-t">${AS.esc(r.name)}</span>${r.fav ? `<i class="ez-h">${AS.i('heart')}</i>` : ''}` : w && w.text ? `<span class="ez-t">${AS.esc(w.text)}</span>` : '<span class="ez-plus">+</span>';
    return `<button class="ez ${heute ? 'heute' : ''} ${r ? 'rez' : w && w.text ? 'frei' : 'leer'}" data-zelle="${iso}|${slot}" style="--c:${r ? (r.farbe || farbe) : farbe}">${inhalt}</button>`;
  }

  /* ---------- Ideen aus Favoriten ---------- */
  function mischen() {
    const fav = E().rezepte.filter(r => r.fav), pool = fav.length >= 3 ? fav : E().rezepte;
    st.ideen = [...pool].sort(() => Math.random() - .5).slice(0, 3).map(r => r.id);
  }
  function fehlend(r) { return (r.zutaten || []).filter(z => !z.da && z.name).length; }
  function ideen() {
    if (!E().rezepte.length) return `<section class="glas wg-k"><h3>${AS.i('sparkle')}Was esse ich heute?</h3><p class="mini">Leg deine Lieblingsgerichte als Rezepte an. Dann schlage ich dir hier passende vor, nur aus dem, was du gern isst.</p><button class="btn" data-e="rezept-neu">${AS.i('plus')}Erstes Rezept</button></section>`;
    if (!st.ideen.length || st.ideen.some(id => !rezept(id))) mischen();
    const favs = E().rezepte.filter(r => r.fav);
    return `<section class="glas wg-k"><h3>${AS.i('sparkle')}Was esse ich heute?<span class="mini">${favs.length ? 'aus deinen Favoriten' : 'aus deinen Rezepten · markier Favoriten mit dem Herz'}</span><button class="btn klein" data-e="mischen">${AS.i('shuffle')}Neu mischen</button></h3>
      <div class="idg2" id="idg">${st.ideen.map((id, i) => ideeKarte(rezept(id), i)).join('')}</div>
      <div class="favs2"><span class="mini">Favoriten · ins Raster ziehen</span>${favs.map(r => `<span class="fv2" data-zieh="${r.id}" data-rezept="${r.id}">${AS.i('heart')}${AS.esc(r.name)}</span>`).join('') || '<span class="mini">noch keine</span>'}<button class="fv2 neu" data-e="rezepte">${AS.i('book-open')}Alle Rezepte</button></div></section>`;
  }
  function ideeKarte(r, i) {
    const f = fehlend(r);
    return `<div class="idc2" data-zieh="${r.id}" style="--c:${r.farbe || FARBEN[i]};--v:${i}"><div class="idc-in"><span class="pi">${AS.i(r.icon || 'fork-knife')}</span><b>${AS.esc(r.name)}</b>
      <span class="mini">${r.dauer ? AS.i('timer') + ' ' + r.dauer + ' min · ' : ''}${f ? f + ' Zutat' + (f > 1 ? 'en' : '') + ' fehlen' : 'alles da'}</span>
      <div class="idc-k"><button class="btn klein" data-rezept="${r.id}">Ansehen</button><button class="btn klein voll" data-heute="${r.id}">Heute Abend</button></div></div></div>`;
  }

  /* ---------- Einkaufsliste ---------- */
  function einkauf() {
    const offen = E().liste.filter(x => !x.erledigt).length;
    return `<section class="glas wg-k esl2" id="esl"><h3>${AS.i('shopping-cart')}Einkaufsliste<span class="zahl2" id="esl-zahl">${offen}</span><span class="mini">offen</span>${E().liste.some(x => x.erledigt) ? `<button class="btn klein" data-e="erledigte-weg">${AS.i('trash')}Erledigte</button>` : ''}${offen ? `<button class="btn klein" data-e="teilen">${AS.i('paper-plane-tilt')}Teilen</button>` : ''}</h3>
      <label class="qin2">${AS.i('plus')}<input id="e-schnell" placeholder="z. B. „2 Paprika“ · landet im richtigen Laden" autocomplete="off"></label>
      <div id="laeden">${laeden()}</div>
      <div class="esl-fuss"><button class="addc2" data-e="laden-neu">${AS.i('storefront')}Laden</button><button class="addc2" data-e="kat-neu">${AS.i('tag')}Kategorie</button></div></section>`;
  }
  function laeden() {
    const L = E().laeden, K = E().kategorien;
    const html = L.map(l => {
      const kats = K.filter(k => k.laden === l.id), items = E().liste.filter(x => kats.some(k => k.id === x.kat));
      if (!items.length) return '';
      const offen = items.filter(x => !x.erledigt).length, zu = !offen;
      return `<div class="sto2 ${zu ? 'zu' : ''}" data-laden="${l.id}" style="--c:${l.farbe}"><button class="sto-k" data-e="laden-klapp" data-id="${l.id}"><span class="pi">${AS.i(l.icon || 'storefront')}</span><b>${AS.esc(l.name)}</b><span class="mini">${zu ? 'alles erledigt' : offen + ' offen'}</span>${AS.i('caret-down')}</button>
        <div class="sto-in">${kats.map(k => { const its = items.filter(x => x.kat === k.id).sort((a, b) => a.erledigt - b.erledigt); return its.length ? `<div class="kat2"><span class="mini">${AS.i(k.icon || 'tag')}${AS.esc(k.name)}</span>${its.map(eintrag).join('')}</div>` : ''; }).join('')}</div></div>`;
    }).join('');
    return html || `<p class="mini" style="margin:6px 2px">Die Liste ist leer. Tipp oben etwas ein oder plan ein Rezept ein.</p>`;
  }
  function eintrag(x) {
    const g = gesamt(x), fuer = [...new Set(x.anteile.filter(a => a.rezept).map(a => { const [iso, slot] = a.key.split('|'); const r = rezept(a.rezept); return r ? r.name + ' · ' + Z.TAGE[Z.datum(iso).getDay()].slice(0, 2) : null; }).filter(Boolean))];
    return `<div class="sit2 ${x.erledigt ? 'dn' : ''}" data-item="${x.id}"><button class="cb2b" data-e="haken" data-id="${x.id}" aria-label="Abhaken">${AS.i('check')}</button>
      <span class="sit-n">${g ? `<b>${fz(g)}${x.einheit ? ' ' + AS.esc(x.einheit) : ''}</b> ` : ''}${AS.esc(x.name)}</span>${fuer.map(f => `<span class="fur2">${AS.i('fork-knife')}${AS.esc(f)}</span>`).join('')}
      <button class="rund mini-r" data-e="item-mehr" data-id="${x.id}" aria-label="Bearbeiten">${AS.i('dots-three')}</button></div>`;
  }

  /* ---------- Einkaufsliste weitergeben: Teilen, Text, PDF ---------- */
  function listeGruppiert(nurOffen) {
    const L = E().laeden, K = E().kategorien;
    return L.map(l => { const kats = K.filter(k => k.laden === l.id); const items = E().liste.filter(x => kats.some(k => k.id === x.kat) && (!nurOffen || !x.erledigt)).sort((a, b) => kats.findIndex(k => k.id === a.kat) - kats.findIndex(k => k.id === b.kat)); return { laden: l, items }; }).filter(g => g.items.length);
  }
  const zeileText = x => { const g = gesamt(x); return (g ? fz(g) + (x.einheit ? ' ' + x.einheit : '') + ' ' : '') + x.name; };
  function alsText(nurOffen) {
    const gr = listeGruppiert(nurOffen);
    return `Einkaufsliste · ${Z.kurz(Z.heute())}\n` + gr.map(g => `\n${g.laden.name}\n` + g.items.map(x => `${x.erledigt ? '☑' : '☐'} ${zeileText(x)}`).join('\n')).join('\n');
  }
  function alsPdf(nurOffen) {
    const gr = listeGruppiert(nurOffen), esc = AS.esc;
    const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Einkaufsliste ${esc(Z.kurz(Z.heute()))}</title><style>
      @page{size:A4;margin:16mm}body{font:12pt/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:0}
      h1{font-size:20pt;margin:0 0 2pt}.d{color:#666;font-size:10pt;margin-bottom:14pt}.sp{columns:2;column-gap:14mm}
      section{break-inside:avoid;margin:0 0 12pt}h2{font-size:12pt;margin:0 0 4pt;padding-bottom:2pt;border-bottom:1.5pt solid #111}
      li{list-style:none;display:flex;gap:8pt;align-items:baseline;padding:2pt 0;border-bottom:.5pt solid #ddd}ul{margin:0;padding:0}
      i{width:10pt;height:10pt;border:1.2pt solid #111;border-radius:2pt;flex:none;transform:translateY(1pt)}.ok{color:#888;text-decoration:line-through}
      footer{margin-top:16pt;color:#999;font-size:9pt}</style></head><body><h1>Einkaufsliste</h1><div class="d">${esc(Z.lang())} · ${gr.reduce((s, g) => s + g.items.length, 0)} Sachen</div><div class="sp">
      ${gr.map(g => `<section><h2>${esc(g.laden.name)}</h2><ul>${g.items.map(x => `<li class="${x.erledigt ? 'ok' : ''}"><i></i><span>${esc(zeileText(x))}</span></li>`).join('')}</ul></section>`).join('')}</div><footer>Alltags-Studio</footer></body></html>`;
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); w.print(); } } setTimeout(() => f.remove(), 60000); };
    f.srcdoc = html;
  }
  function teilenFenster() {
    let nurOffen = true;
    const vor = () => AS.esc(alsText(nurOffen));
    AS.fenster(`<h2 class="disp">Einkaufsliste weitergeben</h2>
      <div class="chips" style="margin:-4px 0 10px"><button class="chip an" data-nur="1">Nur offene</button><button class="chip" data-nur="0">Mit Erledigten</button></div>
      <pre class="tl-vor" id="tl-vor">${vor()}</pre>
      <div class="tl-k">${navigator.share ? `<button class="btn voll" data-t="teilen">${AS.i('paper-plane-tilt')}Teilen</button>` : ''}<button class="btn" data-t="kopieren">${AS.i('copy')}Als Text kopieren</button><button class="btn" data-t="pdf">${AS.i('file-pdf')}Als PDF</button></div>
      <p class="mini">„Teilen“ öffnet das Menü deines Handys, zum Beispiel für WhatsApp. Beim PDF wählst du im Druckfenster „Als PDF speichern“.</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Fertig</button></div>`,
      (el, zu) => {
        el.style.width = 'min(520px,100%)';
        el.onclick = async e => {
          const n = e.target.closest('[data-nur]'); if (n) { nurOffen = n.dataset.nur === '1'; AS.$$('[data-nur]', el).forEach(x => x.classList.toggle('an', x === n)); AS.$('#tl-vor', el).innerHTML = vor(); AS.ton('klick'); return; }
          const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return;
          if (t === 'teilen') { try { await navigator.share({ title: 'Einkaufsliste', text: alsText(nurOffen) }); AS.ton('erledigt'); } catch (x) { } return; }
          if (t === 'kopieren') { try { await navigator.clipboard.writeText(alsText(nurOffen)); AS.ton('erledigt'); AS.hinweis('Liste kopiert, du kannst sie jetzt einfügen'); } catch (x) { const r = document.createRange(); r.selectNodeContents(AS.$('#tl-vor', el)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); AS.hinweis('Text markiert, kopier ihn mit Strg+C oder lange drücken'); } return; }
          if (t === 'pdf') { alsPdf(nurOffen); AS.ton('klick'); }
        };
      });
  }
  AS.einkaufText = alsText;

  /* ---------- Zeichnen ---------- */
  function render(art) {
    if (!st.woche) st.woche = montag(Z.heute());
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Essen</h1><div class="datum">${Z.lang()}</div>
      <div class="rechts"><button class="btn" data-e="rezepte">${AS.i('cooking-pot')}Rezepte</button><button class="btn" data-e="rezept-neu">${AS.i('plus')}Rezept</button></div></header>
      <div class="eg2 ${art || 'auf'}"><div class="eg-l">${wochenplan()}${ideen()}</div>${einkauf()}</div>`;
    ziehen();
  }
  function teilNeu(sel, html) { const el = AS.$(sel, st.main); if (el) el.outerHTML = html; }
  function planNeu() { teilNeu('.ep2', wochenplan()); }
  function listeNeu(alt) {
    const box = AS.$('#laeden', st.main); if (!box) return;
    const vorher = {}; if (alt && tempo() === 1) AS.$$('.sit2', box).forEach(el => vorher[el.dataset.item] = el.getBoundingClientRect().top);
    box.innerHTML = laeden();
    const z = AS.$('#esl-zahl', st.main), n = E().liste.filter(x => !x.erledigt).length;
    if (z && +z.textContent !== n) { z.textContent = n; z.classList.remove('hops'); void z.offsetWidth; z.classList.add('hops'); }
    if (alt) AS.$$('.sit2', box).forEach(el => { const v = vorher[el.dataset.item]; if (v != null) { const d = v - el.getBoundingClientRect().top; if (Math.abs(d) > 2) el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 380, easing: WEICH }); } });
  }

  /* Zutaten fliegen als Punkte zur Einkaufsliste */
  function fliegen(von, anzahl) {
    const ziel = AS.$('#esl-zahl', st.main); if (!von || !ziel || !anzahl || tempo() < 1) { listeNeu(); return; }
    const a = von.getBoundingClientRect(), b = ziel.getBoundingClientRect();
    for (let i = 0; i < Math.min(anzahl, 6); i++) {
      const p = document.createElement('i'); p.className = 'funke2';
      p.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px`; document.body.appendChild(p);
      const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
      p.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(${dx * .4 + (i - 2) * 14}px,${dy * .4 - 60 - i * 6}px) scale(1)`, opacity: 1, offset: .4 }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: .6 }], { duration: 750, delay: i * 70, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => p.remove();
    }
    setTimeout(() => listeNeu(), 750 + Math.min(anzahl, 6) * 70);
  }
  function einplanen(iso, slot, wert, quelle) {
    const neu = planSetzen(iso, slot, wert);
    planNeu();
    const z = AS.$(`[data-zelle="${iso}|${slot}"]`, st.main); if (z) z.classList.add('rastet');
    AS.ton('erledigt');
    if (neu.length) { fliegen(z || quelle, neu.length); const r = wert.rezept ? rezept(wert.rezept) : null; AS.hinweis(`${AS.esc(r ? r.name : '')} eingeplant · ${neu.length} Zutat${neu.length > 1 ? 'en' : ''} auf der Liste`, 'Rückgängig', () => { planSetzen(iso, slot, null); planNeu(); listeNeu(); }); }
    else listeNeu();
  }

  /* ---------- Ziehen: Favoriten und Ideen ins Raster, Gerichte zwischen Tagen ---------- */
  let klickSperre = false;
  function ziehen() {
    let z = null;
    st.main.onpointerdown = e => {
      const q = e.target.closest('[data-zieh], .ez.rez, .ez.frei'); if (!q || e.target.closest('button.btn') || e.button > 0) return;
      z = { q, x: e.clientX, y: e.clientY, aktiv: false };
    };
    st.main.onpointermove = e => {
      if (!z) return;
      if (!z.aktiv) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7) return;
        z.aktiv = true; const r = z.q.getBoundingClientRect();
        const quelleZelle = z.q.dataset.zelle, w = quelleZelle ? (E().plan[quelleZelle.split('|')[0]] || {})[quelleZelle.split('|')[1]] : { rezept: z.q.dataset.zieh };
        z.wert = w; z.von = quelleZelle;
        const rz = w.rezept ? rezept(w.rezept) : null;
        z.g = document.createElement('div'); z.g.className = 'ez-geist'; z.g.style.setProperty('--c', rz ? (rz.farbe || '#FF9B6A') : '#9aa3b5');
        z.g.innerHTML = rz ? `${AS.i(rz.icon || 'fork-knife')}<span>${AS.esc(rz.name)}</span>` : `<span>${AS.esc(w.text || '')}</span>`;
        document.body.appendChild(z.g); document.body.classList.add('zieht-gerade'); try { getSelection().removeAllRanges(); } catch (x) { } st.main.setPointerCapture(e.pointerId); AS.ton('klick');
        if (quelleZelle) z.q.classList.add('weg');
      }
      z.g.style.left = e.clientX - 60 + 'px'; z.g.style.top = e.clientY - 20 + 'px';
      const ziel = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('ez'));
      AS.$$('.ez.ziel', st.main).forEach(x => x !== ziel && x.classList.remove('ziel'));
      if (ziel) ziel.classList.add('ziel'); z.ziel = ziel;
    };
    st.main.onpointerup = st.main.onpointercancel = () => {
      if (!z) return; const zz = z; z = null;
      if (!zz.aktiv) return;
      document.body.classList.remove('zieht-gerade');
      klickSperre = true; setTimeout(() => klickSperre = false, 0);
      AS.$$('.ez.ziel', st.main).forEach(x => x.classList.remove('ziel'));
      if (zz.ziel && zz.ziel.dataset.zelle !== zz.von) {
        const [iso, slot] = zz.ziel.dataset.zelle.split('|'), zr = zz.ziel.getBoundingClientRect();
        zz.g.animate([{ transform: 'rotate(-3deg) scale(1.05)' }, { transform: `translate(${zr.left - parseFloat(zz.g.style.left)}px,${zr.top - parseFloat(zz.g.style.top)}px) scale(.9)` }], { duration: 200, easing: WEICH, fill: 'forwards' }).onfinish = () => {
          zz.g.remove();
          if (zz.von) { const [vi, vs] = zz.von.split('|'); planSetzen(vi, vs, null); }
          einplanen(iso, slot, { ...zz.wert }, zz.ziel);
        };
      } else { zz.g.remove(); if (zz.q) zz.q.classList.remove('weg'); }
    };
  }

  /* ---------- Fenster: Zelle, Eintrag, Laden, Kategorie ---------- */
  function zelleFenster(iso, slot) {
    const w = (E().plan[iso] || {})[slot], d = Z.datum(iso), name = SLOTS.find(s => s[0] === slot)[1];
    AS.fenster(`<h2 class="disp">${Z.TAGE[d.getDay()]} · ${name}</h2>
      <div class="feld"><label>Rezept</label><div class="rz-wahl">${E().rezepte.map(r => `<button class="chip ${w && w.rezept === r.id ? 'an' : ''}" data-wahl="${r.id}" style="--k:${r.farbe || '#FF9B6A'}">${AS.i(r.icon || 'fork-knife')}${AS.esc(r.name)}${r.fav ? ' ♥' : ''}</button>`).join('') || '<span class="mini">Noch keine Rezepte.</span>'}</div></div>
      <div class="feld"><label>Oder frei eintragen</label><div class="zeile"><input id="z-text" value="${AS.esc(w && w.text || '')}" placeholder="z. B. Kantine, Brot, Essen gehen" maxlength="40"><button class="btn" id="z-text-ok">${AS.i('check')}</button></div>
        <div class="chips" style="margin-top:8px">${['Kantine', 'Brot', 'Reste', 'Essen gehen', 'Müsli'].map(t => `<button class="chip" data-schnell="${t}">${t}</button>`).join('')}</div></div>
      <div class="fuss">${w ? `<button class="btn rot" id="z-weg">${AS.i('trash')}Leeren</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Schließen</button></div>`,
      (el, zu) => {
        el.onclick = e => {
          const r = e.target.closest('[data-wahl]'); if (r) { zu(); einplanen(iso, slot, { rezept: r.dataset.wahl }); return; }
          const s = e.target.closest('[data-schnell]'); if (s) { zu(); einplanen(iso, slot, { text: s.dataset.schnell }); return; }
        };
        const txt = () => { const v = AS.$('#z-text', el).value.trim(); if (!v) return; zu(); einplanen(iso, slot, { text: v }); };
        AS.$('#z-text-ok', el).onclick = txt; AS.$('#z-text', el).onkeydown = e => { if (e.key === 'Enter') txt(); };
        const w2 = AS.$('#z-weg', el); if (w2) w2.onclick = () => { zu(); const z = AS.$(`[data-zelle="${iso}|${slot}"]`, st.main); const f = () => { planSetzen(iso, slot, null); planNeu(); listeNeu(); AS.ton('zu'); }; if (z && tempo() === 1) z.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.85)', opacity: 0 }], { duration: 200 }).onfinish = f; else f(); };
      });
  }
  function itemFenster(id) {
    const x = { ...E().liste.find(i => i.id === id) };
    AS.fenster(`<h2 class="disp">${AS.esc(x.name)}</h2>
      <div class="zeile"><div class="feld"><label>Name</label><input id="i-name" value="${AS.esc(x.name)}" maxlength="40"></div><div class="feld" style="flex:.5"><label>Menge</label><input id="i-menge" type="number" step="0.5" min="0" value="${gesamt(x) || ''}"></div><div class="feld" style="flex:.5"><label>Einheit</label><input id="i-einheit" value="${AS.esc(x.einheit)}" maxlength="8"></div></div>
      <div class="feld"><label>Kategorie <span class="mini">· die App merkt sich das für das nächste Mal</span></label><div class="chips">${E().kategorien.map(k => { const l = E().laeden.find(y => y.id === k.laden); return `<button class="chip ${x.kat === k.id ? 'an' : ''}" data-kat="${k.id}" style="--k:${l ? l.farbe : '#3B8CFF'}">${AS.esc(k.name)}<span class="mini">&nbsp;${AS.esc(l ? l.name : '')}</span></button>`; }).join('')}</div></div>
      <div class="fuss"><button class="btn rot" id="i-weg">${AS.i('trash')}Entfernen</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="i-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.onclick = e => { const k = e.target.closest('[data-kat]'); if (k) { x.kat = k.dataset.kat; AS.$$('[data-kat]', el).forEach(y => y.classList.toggle('an', y === k)); AS.ton('klick'); } };
        AS.$('#i-ok', el).onclick = () => {
          const name = AS.$('#i-name', el).value.trim() || x.name, m = parseFloat(AS.$('#i-menge', el).value), alt = gesamt(x);
          aendern(e => { const i = e.liste.find(y => y.id === id); i.name = name; i.einheit = AS.$('#i-einheit', el).value.trim(); if (i.kat !== x.kat) e.gelernt[name.toLowerCase()] = x.kat; i.kat = x.kat; if (!isNaN(m) && m !== alt) { const man = i.anteile.find(a => a.key === 'manuell'); const diff = m - alt; if (man) man.menge = (man.menge || 0) + diff; else i.anteile.push({ key: 'manuell', menge: diff }); } });
          AS.ton('erledigt'); zu(); listeNeu(true);
        };
        AS.$('#i-weg', el).onclick = () => { aendern(e => e.liste = e.liste.filter(y => y.id !== id)); AS.ton('zu'); zu(); listeNeu(true); };
      });
  }
  function ladenFenster() {
    let farbe = FARBEN[3];
    AS.fenster(`<h2 class="disp">Neuer Laden</h2><div class="feld"><label>Name</label><input id="l-name" placeholder="z. B. Wochenmarkt" maxlength="30"></div>
      <div class="farben">${FARBEN.map(f => `<button data-f="${f}" class="${f === farbe ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="l-ok">${AS.i('plus')}Anlegen</button></div>`,
      (el, zu) => {
        el.onclick = e => { const f = e.target.closest('[data-f]'); if (f) { farbe = f.dataset.f; AS.$$('[data-f]', el).forEach(x => x.classList.toggle('an', x === f)); } };
        AS.$('#l-ok', el).onclick = () => { const n = AS.$('#l-name', el).value.trim(); if (!n) { AS.ton('fehler'); return; } const id = 'l' + S.id(); aendern(e => { e.laeden.push({ id, name: n, icon: 'storefront', farbe }); e.kategorien.push({ id: 'k' + S.id(), name: 'Allgemein', icon: 'tag', laden: id }); }); AS.ton('erledigt'); zu(); render('still'); AS.hinweis(AS.esc(n) + ' angelegt. Weise ihm über „Kategorie“ weitere Kategorien zu.'); };
      });
  }
  function katFenster() {
    let laden = E().laeden[0].id;
    AS.fenster(`<h2 class="disp">Neue Kategorie</h2><div class="feld"><label>Name</label><input id="k-name" placeholder="z. B. Snacks" maxlength="30"></div>
      <div class="feld"><label>Laden</label><div class="chips">${E().laeden.map((l, i) => `<button class="chip ${i ? '' : 'an'}" data-l="${l.id}" style="--k:${l.farbe}"><i></i>${AS.esc(l.name)}</button>`).join('')}</div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="k-ok">${AS.i('plus')}Anlegen</button></div>`,
      (el, zu) => {
        el.onclick = e => { const l = e.target.closest('[data-l]'); if (l) { laden = l.dataset.l; AS.$$('[data-l]', el).forEach(x => x.classList.toggle('an', x === l)); } };
        AS.$('#k-ok', el).onclick = () => { const n = AS.$('#k-name', el).value.trim(); if (!n) { AS.ton('fehler'); return; } aendern(e => e.kategorien.push({ id: 'k' + S.id(), name: n, icon: 'tag', laden })); AS.ton('erledigt'); zu(); listeNeu(); };
      });
  }

  /* ---------- Rezepte ---------- */
  function rezepteFenster() {
    AS.fenster(`<h2 class="disp">Rezepte</h2><div class="rz-liste">${E().rezepte.map(r => `<button class="rz-z" data-oeffne="${r.id}" style="--c:${r.farbe || '#FF9B6A'}"><span class="pi">${AS.i(r.icon || 'fork-knife')}</span><div><b>${AS.esc(r.name)}</b><span class="mini">${r.dauer ? r.dauer + ' min · ' : ''}${(r.zutaten || []).length} Zutaten</span></div>${r.fav ? `<i class="ez-h">${AS.i('heart')}</i>` : ''}</button>`).join('') || '<p class="mini">Noch keine Rezepte.</p>'}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="rz-neu">${AS.i('plus')}Rezept</button></div>`,
      (el, zu) => { el.onclick = e => { const o = e.target.closest('[data-oeffne]'); if (o) { zu(); rezeptFenster(o.dataset.oeffne); } }; AS.$('#rz-neu', el).onclick = () => { zu(); rezeptBearbeiten(null); }; });
  }
  function rezeptFenster(id, quelle) {
    const r = rezept(id); if (!r) return;
    let port = r.portionen || 2;
    const zutatenHtml = () => (r.zutaten || []).map((z, i) => `<button class="zt2 ${z.da ? 'da' : ''}" data-da="${i}"><span class="cb2b ${z.da ? 'an' : ''}">${AS.i('check')}</span><span class="zt-n">${AS.esc(z.name)}</span><span class="mini">${z.menge ? fz(z.menge * port / (r.portionen || 2)) + (z.einheit ? ' ' + AS.esc(z.einheit) : '') : ''}</span><span class="${z.da ? 'da-l' : 'fe-l'}">${z.da ? 'da' : 'fehlt'}</span></button>`).join('');
    AS.fenster(`<div class="rz-kopf" style="--c:${r.farbe || '#FF9B6A'}"><span class="pi gross-pi">${AS.i(r.icon || 'fork-knife')}</span><div style="flex:1;min-width:0"><div class="mini">Rezept${r.fav ? ' · Favorit' : ''}</div><h2 class="disp" style="margin:2px 0">${AS.esc(r.name)}</h2><div class="mini">${r.dauer ? AS.i('timer') + ' ' + r.dauer + ' min' : ''}</div></div>
        <button class="rund gross ${r.fav ? 'herz-an' : ''}" id="r-fav" title="Favorit">${AS.i('heart')}</button><button class="rund gross" id="r-edit" title="Bearbeiten">${AS.i('pencil-simple')}</button></div>
      <div class="rz-g"><div><div class="por2"><span>Portionen</span><button class="rund" id="r-m"><svg viewBox="0 0 24 24"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><b id="r-p">${port}</b><button class="rund" id="r-pl"><svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div><div class="mini" style="margin:-2px 0 8px">Antippen: hab ich da oder fehlt</div><div id="r-zt">${zutatenHtml()}</div>
        <button class="btn klein" id="r-liste" style="margin-top:8px">${AS.i('shopping-cart')}Fehlende auf die Liste</button></div>
      <div><div class="mini" style="margin-bottom:8px">Zubereitung</div>${(r.schritte || []).map((s, i) => `<div class="zs2"><span class="zn2">${i + 1}</span><span style="flex:1">${AS.esc(s.text)}</span>${s.min ? `<span class="tmr2">${AS.i('timer')}${s.min} min</span>` : ''}</div>`).join('') || '<p class="mini">Keine Schritte eingetragen.</p>'}
        ${r.notiz ? `<div class="mini" style="margin:12px 0 4px">Notiz</div><p style="margin:0;font-size:14px;line-height:1.5">${AS.esc(r.notiz)}</p>` : ''}</div></div>
      <div class="fuss"><button class="btn" id="r-plan">${AS.i('calendar-plus')}Heute Abend</button><span class="platz"></span><button class="btn" data-zu>Schließen</button>${(r.schritte || []).length ? `<button class="btn voll" id="r-koch">${AS.i('cooking-pot')}Kochmodus</button>` : ''}</div>`,
      (el, zu) => {
        el.style.width = 'min(860px,100%)';
        if (quelle && tempo() === 1) { const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect(); el.animate([{ transform: `translate(${q.left + q.width / 2 - f.left - f.width / 2}px,${q.top + q.height / 2 - f.top - f.height / 2}px) scale(${q.width / f.width},${q.height / f.height})`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 440, easing: WEICH }); }
        const p = d => { port = Math.max(1, port + d); AS.$('#r-p', el).textContent = port; AS.$('#r-zt', el).innerHTML = zutatenHtml(); AS.ton('klick'); };
        AS.$('#r-m', el).onclick = () => p(-1); AS.$('#r-pl', el).onclick = () => p(1);
        AS.$('#r-zt', el).onclick = e => { const b = e.target.closest('[data-da]'); if (!b) return; const i = +b.dataset.da; aendern(e2 => { const z = e2.rezepte.find(x => x.id === id).zutaten[i]; z.da = !z.da; }); r.zutaten[i].da = rezept(id).zutaten[i].da; AS.$('#r-zt', el).innerHTML = zutatenHtml(); AS.ton('klick'); };
        AS.$('#r-fav', el).onclick = e => { aendern(e2 => { const x = e2.rezepte.find(y => y.id === id); x.fav = !x.fav; }); r.fav = rezept(id).fav; e.currentTarget.classList.toggle('herz-an', r.fav); if (r.fav && tempo() === 1) e.currentTarget.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.32,.64,1)' }); AS.ton(r.fav ? 'erledigt' : 'klick'); render('still'); };
        AS.$('#r-edit', el).onclick = () => { zu(); rezeptBearbeiten(id); };
        AS.$('#r-liste', el).onclick = e => { let n = 0; aendern(e2 => (r.zutaten || []).filter(z => !z.da && z.name).forEach(z => { hinzufuegen(e2, z.name, z.menge ? z.menge * port / (r.portionen || 2) : null, z.einheit, 'manuell', null); n++; })); AS.ton(n ? 'erledigt' : 'klick'); zu(); if (n) fliegen(quelle || AS.$('#idg', st.main), n); };
        AS.$('#r-plan', el).onclick = () => { zu(); einplanen(Z.heute(), 'abend', { rezept: id }); };
        const k = AS.$('#r-koch', el); if (k) k.onclick = () => { zu(); kochmodus(id); };
      });
  }
  function rezeptBearbeiten(id) {
    const neu = !id, r = neu ? { name: '', icon: 'fork-knife', farbe: FARBEN[E().rezepte.length % FARBEN.length], dauer: '', portionen: 2, fav: false, zutaten: [], schritte: [], notiz: '' } : JSON.parse(JSON.stringify(rezept(id)));
    const zText = r.zutaten.map(z => [z.menge ? fz(z.menge) : '', z.einheit, z.name].filter(Boolean).join(' ')).join('\n');
    const sText = r.schritte.map(s => s.text + (s.min ? ` (${s.min} min)` : '')).join('\n');
    AS.fenster(`<h2 class="disp">${neu ? 'Neues Rezept' : 'Rezept bearbeiten'}</h2>
      <div class="zeile"><div class="feld"><label>Name</label><input id="rb-name" value="${AS.esc(r.name)}" maxlength="50" placeholder="z. B. Pizza selbst gemacht"></div><div class="feld" style="flex:.4"><label>Minuten</label><input id="rb-dauer" type="number" min="0" value="${r.dauer}"></div><div class="feld" style="flex:.4"><label>Portionen</label><input id="rb-port" type="number" min="1" value="${r.portionen}"></div></div>
      <div class="feld"><label>Symbol</label><div class="symbole">${ICONS.map(i => `<button class="${r.icon === i ? 'an' : ''}" data-ic="${i}">${AS.i(i)}</button>`).join('')}</div></div>
      <div class="zeile"><div class="feld"><label>Zutaten · eine pro Zeile, z. B. „200 g Käse“</label><textarea id="rb-zt" rows="7">${AS.esc(zText)}</textarea></div>
        <div class="feld"><label>Schritte · einer pro Zeile, „(12 min)“ wird zum Timer</label><textarea id="rb-sch" rows="7">${AS.esc(sText)}</textarea></div></div>
      <div class="feld"><label>Notiz</label><input id="rb-notiz" value="${AS.esc(r.notiz || '')}" maxlength="160"></div>
      <label class="st-zeile" style="border:0"><span class="l">${AS.i('heart')} Favorit</span><input type="checkbox" id="rb-fav" ${r.fav ? 'checked' : ''}></label>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="rb-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="rb-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(760px,100%)';
        el.onclick = e => { const i = e.target.closest('[data-ic]'); if (i) { r.icon = i.dataset.ic; AS.$$('[data-ic]', el).forEach(x => x.classList.toggle('an', x === i)); AS.ton('klick'); } };
        AS.$('#rb-ok', el).onclick = () => {
          r.name = AS.$('#rb-name', el).value.trim(); if (!r.name) { AS.ton('fehler'); AS.$('#rb-name', el).focus(); return; }
          r.dauer = +AS.$('#rb-dauer', el).value || ''; r.portionen = Math.max(1, +AS.$('#rb-port', el).value || 2); r.notiz = AS.$('#rb-notiz', el).value.trim(); r.fav = AS.$('#rb-fav', el).checked;
          const alteDa = Object.fromEntries((r.zutaten || []).map(z => [z.name.toLowerCase(), z.da]));
          r.zutaten = AS.$('#rb-zt', el).value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const x = lesenEintrag(l); return { name: x.name, menge: x.menge, einheit: x.einheit, kat: katFuer(x.name), da: !!alteDa[x.name.toLowerCase()] }; });
          r.schritte = AS.$('#rb-sch', el).value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/\((\d+)\s*min\)\s*$/i) || l.match(/(\d+)\s*min(?:uten)?\b/i); return { text: l.replace(/\s*\(\d+\s*min\)\s*$/i, ''), min: m ? +m[1] : 0 }; });
          let nid = id; aendern(e => { if (neu) { nid = S.id(); e.rezepte.push({ ...r, id: nid }); } else Object.assign(e.rezepte.find(x => x.id === id), r); });
          AS.ton('erledigt'); zu(); render('still');
        };
        const w = AS.$('#rb-weg', el); if (w) w.onclick = () => { zu(); AS.fragen('Rezept löschen?', 'Das Rezept wird gelöscht und aus dem Wochenplan entfernt.', 'Löschen', () => { aendern(e => { e.rezepte = e.rezepte.filter(x => x.id !== id); Object.values(e.plan).forEach(t => Object.keys(t).forEach(s => { if (t[s].rezept === id) delete t[s]; })); }); render('still'); AS.ton('zu'); }); };
      });
  }

  /* ---------- Kochmodus ---------- */
  function kochmodus(id) {
    const r = rezept(id), sch = r.schritte || []; let i = 0, timer = null, rest = 0, gesamtZeit = 0;
    const o = document.createElement('div'); o.className = 'koch';
    const zeichnen = (richtung) => {
      const s = sch[i];
      o.innerHTML = `<div class="koch-k"><span class="mini">${AS.esc(r.name)} · Schritt ${i + 1} von ${sch.length}</span><button class="rund gross" data-k="zu">${AS.i('x')}</button></div>
        <div class="koch-p">${sch.map((_, j) => `<i class="${j < i ? 'fertig' : j === i ? 'an' : ''}"></i>`).join('')}</div>
        <div class="koch-s" id="koch-s"><span class="disp koch-n">${i + 1}</span><p>${AS.esc(s.text)}</p>
        ${s.min ? `<div class="ring" id="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="ring-b"/><circle cx="60" cy="60" r="52" class="ring-v" id="ring-v" stroke-dasharray="326.7" stroke-dashoffset="0"/></svg><span class="disp" id="ring-z">${s.min}:00</span></div><button class="btn voll" data-k="timer">${AS.i('play')}Timer starten</button>` : ''}</div>
        <div class="koch-f"><button class="btn" data-k="zurueck" ${i ? '' : 'disabled style="opacity:.35"'}>${AS.i('arrow-left')}Zurück</button><span class="platz"></span><button class="btn voll" data-k="weiter">${i < sch.length - 1 ? 'Weiter' + AS.i('arrow-right') : AS.i('check') + 'Fertig'}</button></div>`;
      const box = AS.$('#koch-s', o);
      if (richtung && tempo() === 1) box.animate([{ transform: `translateX(${richtung * 80}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: FEDER });
    };
    const stopp = () => { clearInterval(timer); timer = null; };
    o.onclick = e => {
      const k = e.target.closest('[data-k]')?.dataset.k;
      if (k === 'zu') { stopp(); AS.ton('zu'); o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => o.remove(); }
      if (k === 'weiter') { stopp(); if (i < sch.length - 1) { i++; AS.ton('klick'); zeichnen(1); } else { AS.ton('erledigt'); o.remove(); AS.hinweis('Guten Appetit!'); } }
      if (k === 'zurueck' && i) { stopp(); i--; AS.ton('klick'); zeichnen(-1); }
      if (k === 'timer') {
        if (timer) { stopp(); e.target.closest('button').innerHTML = AS.i('play') + 'Weiter'; return; }
        if (!rest) { gesamtZeit = sch[i].min * 60; rest = gesamtZeit; }
        e.target.closest('button').innerHTML = AS.i('pause') + 'Pause';
        timer = setInterval(() => {
          rest--; const v = AS.$('#ring-v', o), z = AS.$('#ring-z', o);
          if (v) v.style.strokeDashoffset = 326.7 * (1 - rest / gesamtZeit);
          if (z) z.textContent = Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
          if (rest <= 0) { stopp(); rest = 0; AS.$('#ring', o)?.classList.add('fertig'); const alt = S.d.einstellungen.sounds; S.d.einstellungen.sounds = true; AS.ton('hinweis'); setTimeout(() => AS.ton('hinweis'), 600); S.d.einstellungen.sounds = alt; }
        }, 1000);
      }
    };
    zeichnen(0); document.body.appendChild(o); AS.ton('auf');
    if (tempo() === 1) o.animate([{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: WEICH });
  }

  /* ---------- Klicks und Eingaben ---------- */
  function klick(e) {
    if (klickSperre) return;
    const t = e.target, a = t.closest('[data-e]')?.dataset.e;
    if (a === 'woche-zurueck' || a === 'woche-vor') { const r = a === 'woche-vor' ? 1 : -1; st.woche = Z.plusTage(st.woche, 7 * r); AS.ton('klick'); planNeu(); const p = AS.$('.epg2', st.main); if (tempo() === 1) p.animate([{ transform: `translateX(${r * 50}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: FEDER }); return; }
    if (a === 'auto') { aendern(x => x.auto = !x.auto); AS.ton('klick'); planNeu(); AS.hinweis(E().auto ? 'Zutaten kommen jetzt automatisch auf die Liste' : 'Automatik aus'); return; }
    if (a === 'mischen') {
      AS.ton('klick'); mischen();
      const karten = AS.$$('.idc2', st.main), neu = st.ideen.map((id, i) => ideeKarte(rezept(id), i));
      karten.forEach((k, i) => { if (tempo() < 1) { k.outerHTML = neu[i] || ''; return; } k.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 180, delay: i * 90, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { const d = document.createElement('div'); d.innerHTML = neu[i] || ''; const n = d.firstElementChild; if (!n) { k.remove(); return; } k.replaceWith(n); n.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], { duration: 300, easing: FEDER }); }; });
      return;
    }
    if (a === 'rezepte') return rezepteFenster();
    if (a === 'rezept-neu') return rezeptBearbeiten(null);
    if (a === 'laden-neu') return ladenFenster();
    if (a === 'kat-neu') return katFenster();
    if (a === 'teilen') return teilenFenster();
    if (a === 'erledigte-weg') { aendern(x => x.liste = x.liste.filter(y => !y.erledigt)); AS.ton('zu'); render('still'); return; }
    if (a === 'item-mehr') return itemFenster(t.closest('[data-e]').dataset.id);
    if (a === 'laden-klapp') { const s = t.closest('.sto2'); s.classList.toggle('zu'); AS.ton('klick'); return; }
    if (a === 'haken') {
      const id = t.closest('[data-e]').dataset.id, el = t.closest('.sit2');
      const war = E().liste.find(x => x.id === id).erledigt;
      el.classList.toggle('dn', !war); AS.ton(war ? 'klick' : 'erledigt');
      setTimeout(() => {
        aendern(x => { const i = x.liste.find(y => y.id === id); i.erledigt = !war; });
        const laden = el.closest('.sto2')?.dataset.laden;
        listeNeu(true);
        const s = laden && AS.$(`.sto2[data-laden="${laden}"]`, st.main);
        if (s && s.classList.contains('zu') && !war && tempo() === 1) { const k = AS.$('.sto-k', s); k.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 2px #5FD39A,0 0 24px rgba(95,211,154,.5)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 900 }); }
      }, 320);
      return;
    }
    const h = t.closest('[data-heute]'); if (h) { einplanen(Z.heute(), 'abend', { rezept: h.dataset.heute }, h); return; }
    const r = t.closest('[data-rezept]'); if (r) return rezeptFenster(r.dataset.rezept, r.closest('.idc2') || r);
    const z = t.closest('[data-zelle]'); if (z) { const [iso, slot] = z.dataset.zelle.split('|'); return zelleFenster(iso, slot); }
  }
  function taste(e) {
    if (e.target.id !== 'e-schnell' || e.key !== 'Enter' || !e.target.value.trim()) return;
    const x = lesenEintrag(e.target.value); let id;
    aendern(es => id = hinzufuegen(es, x.name, x.menge, x.einheit, 'manuell', null));
    e.target.value = ''; AS.ton('klick'); listeNeu();
    const el = AS.$(`[data-item="${id}"]`, st.main); if (el) { el.classList.add('neu-i'); el.closest('.sto2')?.classList.remove('zu'); }
  }

  /* Für Nox: Einkauf per Zuruf */
  AS.einkaufNeu = function (text) { const z = lesenEintrag(text); let id; aendern(e => { id = hinzufuegen(e, z.name, z.menge, z.einheit, 'manuell'); }, 'essen'); return id; };
  // Für die Liste „Einkäufe“ in Erinnerungen: dieselben Daten wie hier
  AS.einkauf = {
    hinzu: text => AS.einkaufNeu(text),
    umschalten: id => aendern(e => { const x = e.liste.find(y => y.id === id); if (!x) return; x.erledigt = !x.erledigt; x.erledigtAm = x.erledigt ? Date.now() : null; }, 'essen')
  };
  AS.einkaufKat = name => { const k = E().kategorien.find(x => x.id === katFuer(name)); return k ? k.name : ''; };
  AS.seiten.essen = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = null; m.onchange = null; },
    neu: ['essen', 'alles']
  };
})();
