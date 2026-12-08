/* Seite: Ideen
   Pinnwand mit Glaskarten (Text, Farbpalette, Bild, Link/Reel, Sprachnotiz) · Themen und Filter ·
   Anpinnen, Verschieben, Liste · Detail · Idee zur Aufgabe machen */
(function () {
  const S = AS.store, Z = AS.zeit;
  const FARBEN = ['#3B8CFF', '#9B8CFF', '#5FD39A', '#FF6FB0', '#FFD36A', '#FF9B6A', '#4FD1E8', '#FF6B6B'];
  const DATEI_KEY = 'alltags-studio-dateien';
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const I = () => S.d.ideen;
  const aendern = (fn, b = 'ideen-still') => S.aendern(d => fn(d.ideen), b);
  const st = { main: null, filter: null, suche: '' };

  /* Bilder: verkleinert im Gerät gespeichert (später Supabase Storage) */
  const dateien = () => AS.dateien.alle();
  function bildSpeichern(datei) {
    return new Promise((ok, fehler) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 900, f = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * f); c.height = Math.round(img.height * f); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const url = c.toDataURL('image/jpeg', .8), id = S.id(), d = dateien(); d[id] = url;
          AS.dateien.alleSchreiben(d); ok(id);
        };
        img.onerror = () => fehler('kein Bild'); img.src = r.result;
      };
      r.readAsDataURL(datei);
    });
  }
  const thema = id => I().themen.find(t => t.id === id) || I().themen[I().themen.length - 1];
  const domain = u => { try { return new URL(u).hostname.replace('www.', ''); } catch (e) { return u; } };
  const istVideo = u => /instagram\.com\/(reel|p)|tiktok\.com|youtu\.?be|vimeo\.com/.test(u || '');

  /* Eingabe verstehen: Link, Farben oder Text */
  function lesen(text) {
    const t = text.trim(), url = t.match(/https?:\/\/\S+/), hex = t.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi);
    if (url) return { typ: 'link', url: url[0], titel: t.replace(url[0], '').trim() || (istVideo(url[0]) ? 'Video von ' + domain(url[0]) : domain(url[0])) };
    if (hex && hex.length >= 2) return { typ: 'farben', farben: hex.slice(0, 6).map(h => h.toUpperCase()), titel: t.replace(/#[0-9a-f]{3,6}\b/gi, '').replace(/\s+/g, ' ').trim() || 'Farbpalette' };
    const [erste, ...rest] = t.split(/(?<=[.!?:])\s+|\n/);
    return { typ: 'text', titel: rest.length ? erste : t, text: rest.join(' ') };
  }
  function themaRaten(text) {
    const t = text.toLowerCase();
    if (/website|seite|startseite|portfolio|domain|css|html|layout/.test(t)) return 'web';
    if (/edit|amv|reel|übergang|schnitt|beat|video|clip/.test(t)) return 'edit';
    if (/aufkleber|sticker|druck/.test(t)) return 'stk';
    if (/farbe|schrift|logo|design|palette|font|#[0-9a-f]{3,6}/.test(t)) return 'des';
    return st.filter || (I().themen.find(x => x.id === 'son') ? 'son' : I().themen[0].id);
  }

  /* ---------- Karten ---------- */
  function karte(k, i) {
    const t = thema(k.thema), bild = k.bild ? dateien()[k.bild] : null;
    return `<article class="ik glas ${k.pin ? 'pin' : ''}" data-karte="${k.id}" style="--c:${t.farbe};--r:${k.r || 0}deg;--v:${i}">
      ${k.pin ? `<span class="nadel">${AS.i('push-pin')}</span>` : ''}
      ${k.typ === 'bild' && bild ? `<div class="ik-bild" style="background-image:url(${bild})"></div>` : ''}
      ${k.typ === 'link' ? `<div class="ik-link ${istVideo(k.url) ? 'video' : ''}">${istVideo(k.url) ? `<span class="ply2">${AS.i('play')}</span>` : AS.i('link-simple')}<span>${AS.esc(domain(k.url))}</span></div>` : ''}
      ${k.typ === 'farben' ? `<div class="ik-pal">${(k.farben || []).map(h => `<span style="background:${h}"><i>${h}</i></span>`).join('')}</div>` : ''}
      ${k.typ === 'sprache' ? `<div class="ik-sp"><span class="mic4">${AS.i('microphone')}</span><span class="wv3">${Array.from({ length: 20 }, (_, j) => `<i style="height:${5 + Math.round(Math.abs(Math.sin(j * 1.3 + (k.id.charCodeAt(0) || 1))) * 15)}px"></i>`).join('')}</span></div>` : ''}
      <b class="ik-t">${AS.esc(k.titel || '')}</b>${k.text ? `<p>${AS.esc(k.text)}</p>` : ''}
      <div class="ik-f"><span class="itg2">${AS.i(t.icon || 'lightbulb')}${AS.esc(t.name)}</span>${k.aufgabe ? `<span class="itg2 auf">${AS.i('check-square')}Aufgabe</span>` : ''}${k.projekt && projektName(k.projekt) ? `<span class="itg2 auf">${AS.i('kanban')}Projekt</span>` : ''}<span class="mini">${datumKurz(k.datum)}</span></div></article>`;
  }
  function datumKurz(iso) { if (!iso) return ''; const t = -Z.tageBis(iso); return t === 0 ? 'heute' : t === 1 ? 'gestern' : t < 7 ? Z.TAGE[Z.datum(iso).getDay()].slice(0, 2) : Z.kurz(iso); }
  function sichtbar() {
    const q = st.suche.toLowerCase();
    return I().karten.filter(k => (!st.filter || k.thema === st.filter) && (!q || ((k.titel || '') + ' ' + (k.text || '')).toLowerCase().includes(q)))
      .sort((a, b) => (b.pin || 0) - (a.pin || 0));
  }
  function spaltenZahl() { const w = (st.main?.clientWidth || innerWidth); return w < 560 ? 1 : w < 880 ? 2 : w < 1200 ? 3 : 4; }
  function wand() {
    const l = sichtbar();
    if (!I().karten.length) return `<div class="glas leer-gross">${AS.i('lightbulb')}<h2 class="disp">Noch keine Ideen</h2><p>Halt oben alles fest, was dir einfällt: ein Satz, ein Link zu einem Reel, Farbcodes wie „#3B8CFF #0B1220“ oder ein Bild. Die App erkennt selbst, was es ist.</p></div>`;
    if (!l.length) return `<p class="mini" style="padding:20px">Keine Ideen in diesem Thema.</p>`;
    if (I().ansicht === 'brett') return brett(l);
    if (I().ansicht === 'liste') return `<div class="glas il">${l.map(k => { const t = thema(k.thema); return `<button class="il-z" data-karte="${k.id}" style="--c:${t.farbe}"><i></i>${k.pin ? AS.i('push-pin') : ''}<b>${AS.esc(k.titel || '')}</b><span class="mini">${AS.esc(t.name)} · ${datumKurz(k.datum)}</span></button>`; }).join('')}</div>`;
    const n = spaltenZahl(), sp = [...Array(n)].map(() => []);
    l.forEach((k, i) => sp[i % n].push(karte(k, i)));
    return `<div class="iwand" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${sp.map(s => `<div class="isp">${s.join('')}</div>`).join('')}</div>`;
  }
  function kopf() {
    return `<header class="kopf"><h1 class="disp" id="kopf-titel">Ideen</h1><div class="datum">${I().karten.length} Idee${I().karten.length === 1 ? '' : 'n'}</div>
      <div class="rechts"><div class="umsch glas"><button class="${I().ansicht === 'wand' ? 'an' : ''}" data-ansicht="wand">${AS.i('squares-four')}&nbsp;Pinnwand</button><button class="${I().ansicht === 'brett' ? 'an' : ''}" data-ansicht="brett">${AS.i('push-pin')}&nbsp;Brett</button><button class="${I().ansicht === 'liste' ? 'an' : ''}" data-ansicht="liste">${AS.i('list')}&nbsp;Liste</button></div></div></header>
      <div class="ibar2"><label class="qin3 glas" id="i-ein">${AS.i('plus')}<input id="i-neu" placeholder="Idee festhalten … Satz, Link, Farbcodes oder Bild reinziehen" autocomplete="off">
        <label class="rund" title="Bild hinzufügen">${AS.i('image')}<input type="file" accept="image/*" id="i-bild" hidden></label><button class="rund" id="i-mic" title="Sprachnotiz">${AS.i('microphone')}</button></label>
      <div class="k-filter">${[{ id: null, name: 'Alle', farbe: '#fff' }, ...I().themen].map(t => `<button class="fchip ${st.filter === t.id ? 'an' : ''} ${t.id ? '' : 'alle'}" data-filter="${t.id || ''}" style="--k:${t.farbe}">${t.id ? `<i class="fpunkt"></i>` : ''}${AS.esc(t.name)}</button>`).join('')}<button class="fchip neu" data-i="thema-neu">${AS.i('plus')}Thema</button></div></div>`;
  }
  function render(art) {
    st.main.innerHTML = kopf() + `<div id="i-inhalt" class="i-inhalt ${art || 'auf'}">${wand()}</div>`;
    ziehen();
  }
  function inhaltNeu(art) { const c = AS.$('#i-inhalt', st.main); c.className = 'i-inhalt ' + (art || 'still'); c.innerHTML = wand(); const d = AS.$('.kopf .datum', st.main); if (d) d.textContent = I().karten.length + ' Idee' + (I().karten.length === 1 ? '' : 'n'); }
  /* Positionen merken und weich an neue Plätze gleiten lassen */
  function fliessend(fn) {
    const vorher = {}; AS.$$('[data-karte]', st.main).forEach(el => vorher[el.dataset.karte] = el.getBoundingClientRect());
    fn();
    if (tempo() < 1) return;
    AS.$$('[data-karte]', st.main).forEach(el => {
      const v = vorher[el.dataset.karte], n = el.getBoundingClientRect();
      if (v) { const dx = v.left - n.left, dy = v.top - n.top; if (Math.abs(dx) + Math.abs(dy) > 2) el.animate([{ transform: `translate(${dx}px,${dy}px) rotate(var(--r))` }, { transform: 'rotate(var(--r))' }], { duration: 480, easing: WEICH }); }
      else el.animate([{ opacity: 0, transform: 'scale(.85) rotate(var(--r))' }, { opacity: 1, transform: 'rotate(var(--r))' }], { duration: 380, easing: FEDER });
    });
  }

  /* ---------- Neue Idee fällt auf die Wand ---------- */
  function neu(daten) {
    const k = { id: S.id(), datum: Z.heute(), pin: false, r: +(Math.random() * 2.4 - 1.2).toFixed(1), thema: themaRaten((daten.titel || '') + ' ' + (daten.text || '') + ' ' + (daten.url || '') + ' ' + (daten.farben || []).join(' ')), ...daten };
    aendern(i => i.karten.unshift(k));
    fliessend(() => inhaltNeu('still'));
    const el = AS.$(`[data-karte="${k.id}"]`, st.main);
    if (el) { el.classList.add('faellt'); setTimeout(() => el.classList.remove('faellt'), 900); }
    AS.ton('erledigt');
    AS.hinweis(`Gespeichert unter ${AS.esc(thema(k.thema).name)}`, 'Ändern', () => detail(k.id));
  }

  /* ---------- Verschieben ---------- */
  let klickSperre = false;
  /* ---------- 88: Freies Brett ----------
     Ideen hängen frei mit Nadeln an einem Brett. Ziehen verschiebt sie, die Lage wird gespeichert. */
  const BRETT_B = () => innerWidth < 600 ? 160 : 230;
  function brettLage(l) {
    const box = st.main ? AS.$('#i-inhalt', st.main) : null, breite = Math.max(320, (box && box.clientWidth) || (st.main && st.main.clientWidth) || innerWidth - 80);
    const spalten = Math.max(1, Math.floor(breite / (BRETT_B() + 30))), zuf = (s, n) => (((s.charCodeAt(0) || 7) * 31 + (s.charCodeAt(1) || 3) * 17 + n * 13) % 100) / 100;
    return l.map((k, i) => {
      const x = k.bx != null ? k.bx : Math.min(.98, (i % spalten) / spalten + zuf(k.id, 1) * .04);
      const y = k.by != null ? k.by : Math.floor(i / spalten) * (innerWidth < 600 ? 230 : 290) + 30 + zuf(k.id, 2) * 30;
      const r = k.br != null ? k.br : Math.round((zuf(k.id, 3) - .5) * 10);
      return { k, x, y, r, i };
    });
  }
  function brett(l) {
    const lage = brettLage(l).sort((a, b) => (a.k.bz || 0) - (b.k.bz || 0)), h = Math.max(560, ...lage.map(p => p.y + 380));
    return `<div class="ibrett" id="ibrett"><button class="btn klein ib-ordnen" data-ib-ordnen>${AS.i('squares-four')}Aufräumen</button>
      <div class="ib-flaeche" style="height:${h}px">${lage.map(p => `<div class="ib-pos" data-brett="${p.k.id}" style="left:${(p.x * 100).toFixed(2)}%;top:${Math.round(p.y)}px;--br:${p.r}deg;--c:${thema(p.k.thema).farbe}"><span class="ib-nadel"></span>${karte(p.k, p.i)}</div>`).join('')}</div></div>`;
  }
  function brettZiehen(box) {
    let z = null;
    box.onpointerdown = e => { const p = e.target.closest('.ib-pos'); if (!p || e.button > 0 || e.target.closest('[data-ib-ordnen]')) return; z = { p, x: e.clientX, y: e.clientY, aktiv: false, vx: 0, lx: e.clientX, lt: performance.now() }; };
    box.onpointermove = e => {
      if (!z) return;
      if (!z.aktiv) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7) return;
        z.aktiv = true; const fl = AS.$('.ib-flaeche', box), r = z.p.getBoundingClientRect(), fr = fl.getBoundingClientRect();
        z.fl = fl; z.fr = fr; z.ox = e.clientX - r.left; z.oy = e.clientY - r.top; z.w = r.width;
        z.p.classList.add('hebt'); z.p.style.zIndex = 50; box.setPointerCapture(e.pointerId); document.body.classList.add('zieht-gerade'); AS.ton('klick');
      }
      const fr = z.fl.getBoundingClientRect(), maxX = fr.width - z.w;
      let x = e.clientX - fr.left - z.ox, y = e.clientY - fr.top - z.oy;
      if (x < 0) x = AS.gummi ? AS.gummi(x, 50) : 0; if (x > maxX) x = maxX + (AS.gummi ? AS.gummi(x - maxX, 50) : 0); if (y < 0) y = AS.gummi ? AS.gummi(y, 50) : 0;
      const now = performance.now(); z.vx = z.vx * .7 + (e.clientX - z.lx) / Math.max(1, now - z.lt) * .3; z.lx = e.clientX; z.lt = now;
      z.p.style.left = x + 'px'; z.p.style.top = y + 'px'; z.p.style.setProperty('--neig', Math.max(-14, Math.min(14, z.vx * 9)).toFixed(1) + 'deg');
      z.lx2 = x; z.ly2 = y; z.maxX = maxX;
    };
    box.onpointerup = box.onpointercancel = () => {
      if (!z) return; const zz = z; z = null; if (!zz.aktiv) return;
      document.body.classList.remove('zieht-gerade'); klickSperre = true; setTimeout(() => klickSperre = false, 0);
      const x = Math.max(0, Math.min(zz.maxX, zz.lx2)), y = Math.max(0, zz.ly2), r = Math.round((Math.random() - .5) * 10), bz = Date.now();
      zz.p.classList.remove('hebt'); zz.p.style.left = x + 'px'; zz.p.style.top = y + 'px'; zz.p.style.setProperty('--neig', '0deg'); zz.p.style.setProperty('--br', r + 'deg');
      if (tempo() === 1) zz.p.animate([{ transform: 'rotate(var(--br)) scale(1.06)' }, { transform: 'rotate(var(--br)) scale(.97)', offset: .55 }, { transform: 'rotate(var(--br)) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.32,.64,1)' });
      const id = zz.p.dataset.brett, fw = zz.fl.getBoundingClientRect().width;
      aendern(i => { const k = i.karten.find(q => q.id === id); if (k) { k.bx = +(x / fw).toFixed(4); k.by = Math.round(y); k.br = r; k.bz = bz; } });
      const fl = zz.fl; fl.style.height = Math.max(parseFloat(fl.style.height), y + 380) + 'px';
      AS.ton('erledigt');
    };
  }
  function ziehen() {
    const box = AS.$('#i-inhalt', st.main); if (!box) return;
    if (I().ansicht === 'brett') { brettZiehen(box); return; }
    let z = null;
    box.onpointerdown = e => { const k = e.target.closest('.ik'); if (!k || e.button > 0) return; z = { k, x: e.clientX, y: e.clientY, aktiv: false }; };
    box.onpointermove = e => {
      if (!z) return;
      if (!z.aktiv) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7) return;
        z.aktiv = true; const r = z.k.getBoundingClientRect(); z.ox = e.clientX - r.left; z.oy = e.clientY - r.top;
        z.platz = document.createElement('div'); z.platz.className = 'ik-platz'; z.platz.style.height = r.height + 'px'; z.k.after(z.platz);
        z.k.classList.add('hebt'); z.k.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;z-index:90;pointer-events:none;margin:0`;
        document.body.appendChild(z.k); document.body.classList.add('zieht-gerade'); box.setPointerCapture(e.pointerId); AS.ton('klick');
      }
      z.k.style.left = e.clientX - z.ox + 'px'; z.k.style.top = e.clientY - z.oy + 'px';
      const unter = document.elementsFromPoint(e.clientX, e.clientY);
      const ziel = unter.find(x => x.classList && x.classList.contains('ik') && x !== z.k), spalte = unter.find(x => x.classList && x.classList.contains('isp'));
      if (ziel) { const r = ziel.getBoundingClientRect(), vor = e.clientY < r.top + r.height / 2; const ref = vor ? ziel : ziel.nextSibling; if (z.platz.nextSibling !== ref && z.platz !== ref) { const alt = z.platz.getBoundingClientRect(); ziel.parentNode.insertBefore(z.platz, ref); weich(alt); } }
      else if (spalte && !spalte.contains(z.platz)) { spalte.appendChild(z.platz); }
    };
    function weich() { if (tempo() < 1) return; AS.$$('.ik', box).forEach(k => k.animate([{ transform: 'translateY(-8px) rotate(var(--r))' }, { transform: 'rotate(var(--r))' }], { duration: 240, easing: WEICH })); }
    box.onpointerup = box.onpointercancel = () => {
      if (!z) return; const zz = z; z = null; if (!zz.aktiv) return;
      document.body.classList.remove('zieht-gerade'); klickSperre = true; setTimeout(() => klickSperre = false, 0);
      const pr = zz.platz.getBoundingClientRect();
      zz.k.animate([{ transform: 'rotate(0) scale(1.04)' }, { transform: `translate(${pr.left - parseFloat(zz.k.style.left)}px,${pr.top - parseFloat(zz.k.style.top)}px) rotate(var(--r))` }], { duration: 220, easing: WEICH, fill: 'forwards' }).onfinish = () => {
        const sp = AS.$$('.isp', box), reihen = [], max = Math.max(...sp.map(s => s.children.length));
        for (let i = 0; i < max; i++) sp.forEach(s => { const c = s.children[i]; if (c) reihen.push(c === zz.platz ? zz.k.dataset.karte : c.dataset.karte); });
        aendern(x => { const sicht = reihen.filter(Boolean); const rest = x.karten.filter(k => !sicht.includes(k.id)); x.karten = sicht.map(id => x.karten.find(k => k.id === id)).filter(Boolean).concat(rest); });
        zz.k.remove(); inhaltNeu('still');
        const el = AS.$(`[data-karte="${zz.k.dataset.karte}"]`, st.main); if (el) el.classList.add('rastet');
        AS.ton('erledigt');
      };
    };
  }

  /* ---------- Detail: Karte klappt sich auf ---------- */
  function detail(id, quelle) {
    const k = JSON.parse(JSON.stringify(I().karten.find(x => x.id === id))), bild = k.bild ? dateien()[k.bild] : null;
    AS.fenster(`<div class="id-k"><span class="itg2" style="--c:${thema(k.thema).farbe}">${AS.i(thema(k.thema).icon)}${AS.esc(thema(k.thema).name)}</span><span class="platz"></span><button class="rund gross ${k.pin ? 'pin-an' : ''}" id="d-pin" title="Anpinnen">${AS.i('push-pin')}</button></div>
      ${bild ? `<div class="id-bild" style="background-image:url(${bild})"></div>` : ''}
      ${k.typ === 'farben' ? `<div class="ik-pal gross">${k.farben.map(h => `<span style="background:${h}"><i>${h}</i></span>`).join('')}</div>` : ''}
      ${k.typ === 'link' ? `<a class="id-link" href="${AS.esc(k.url)}" target="_blank" rel="noopener">${istVideo(k.url) ? AS.i('play') : AS.i('link-simple')}<span>${AS.esc(k.url)}</span>${AS.i('arrow-square-out')}</a>` : ''}
      <div class="feld"><label>Titel</label><input id="d-titel" value="${AS.esc(k.titel || '')}" maxlength="80"></div>
      <div class="feld"><label>${k.typ === 'sprache' ? 'Abschrift' : 'Notiz'}</label><textarea id="d-text" rows="4">${AS.esc(k.text || '')}</textarea></div>
      <div class="feld"><label>Thema</label><div class="chips">${I().themen.map(t => `<button class="chip ${k.thema === t.id ? 'an' : ''}" data-th="${t.id}" style="--k:${t.farbe}"><i></i>${AS.esc(t.name)}</button>`).join('')}</div></div>
      <div class="feld"><label>Weiterdenken</label><div class="chips"><button class="btn klein" id="d-aufgabe" ${k.aufgabe ? 'disabled style="opacity:.5"' : ''}>${AS.i('check-square')}${k.aufgabe ? 'Ist schon eine Aufgabe' : 'Zur Aufgabe machen'}</button><button class="btn klein" id="d-projekt">${AS.i('kanban')}${k.projekt && projektName(k.projekt) ? 'In „' + AS.esc(projektName(k.projekt)) + '“' : 'Zu Projekt hinzufügen'}</button></div><div class="chips id-pj" id="d-pj" hidden>${(S.d.projekte?.karten || []).filter(p => p.status !== 'fertig' && p.titel).map(p => `<button class="chip" data-pj="${p.id}" style="--k:${p.farbe}"><i></i>${AS.esc(p.titel)}</button>`).join('')}</div></div>
      <div class="fuss"><button class="btn rot" id="d-weg">${AS.i('trash')}Löschen</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="d-ok">${AS.i('check')}Fertig</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        if (quelle && tempo() === 1) { const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect(); el.animate([{ transform: `translate(${q.left + q.width / 2 - f.left - f.width / 2}px,${q.top + q.height / 2 - f.top - f.height / 2}px) scale(${q.width / f.width},${q.height / f.height}) rotate(${k.r || 0}deg)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: WEICH }); }
        el.onclick = e => { const t = e.target.closest('[data-th]'); if (t) { k.thema = t.dataset.th; AS.$$('[data-th]', el).forEach(x => x.classList.toggle('an', x === t)); AS.ton('klick'); } };
        const speichern = () => { k.titel = AS.$('#d-titel', el).value.trim(); k.text = AS.$('#d-text', el).value.trim(); aendern(i => Object.assign(i.karten.find(x => x.id === id), k)); };
        AS.$('#d-pin', el).onclick = e => { k.pin = !k.pin; e.currentTarget.classList.toggle('pin-an', k.pin); AS.ton('klick'); };
        AS.$('#d-ok', el).onclick = () => { const pinVorher = I().karten.find(x => x.id === id).pin; speichern(); zu(); fliessend(() => inhaltNeu('still')); const c = AS.$(`[data-karte="${id}"]`, st.main); if (c && k.pin && !pinVorher) c.classList.add('sticht'); AS.ton('erledigt'); };
        AS.$('#d-weg', el).onclick = () => { const alt = I().karten.find(x => x.id === id); zu(); const c = AS.$(`[data-karte="${id}"]`, st.main); const f = () => { aendern(i => { i.karten = i.karten.filter(x => x.id !== id); S.ins_archiv('Ideen', alt.titel || 'Idee', 'gelöscht ' + Z.kurz(Z.heute()), alt); }); fliessend(() => inhaltNeu('still')); AS.hinweis('Idee gelöscht', 'Rückgängig', () => { aendern(i => { i.karten.unshift(alt); S.d.archiv = S.d.archiv.filter(a => a.daten !== alt); }); fliessend(() => inhaltNeu('still')); }); }; AS.ton('zu'); if (c && tempo() === 1) c.animate([{ transform: 'rotate(var(--r))', opacity: 1 }, { transform: 'scale(.6) rotate(8deg)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = f; else f(); };
        AS.$('#d-aufgabe', el).onclick = () => { if (k.aufgabe) return; speichern(); zu(); zurAufgabe(id); };
        AS.$('#d-projekt', el).onclick = () => {
          const box = AS.$('#d-pj', el);
          if (!box.children.length) { AS.hinweis('Leg zuerst ein Projekt an.', 'Zu Projekte', () => { zu(); location.hash = '#/projekte'; }); return; }
          box.hidden = !box.hidden; AS.ton('klick'); if (!box.hidden && tempo() === 1) box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: WEICH });
        };
        AS.$('#d-pj', el).onclick = e => { const b = e.target.closest('[data-pj]'); if (!b) return; speichern(); zu(); zuProjekt(id, b.dataset.pj); };
      });
  }
  const projektName = pid => (S.d.projekte?.karten || []).find(p => p.id === pid)?.titel;
  function zuProjekt(id, pid) {
    AS.ideeZuProjekt(id, pid);
    fliegen(id, 'projekte', () => { inhaltNeu('still'); AS.ton('erledigt'); AS.hinweis(`Mit „${AS.esc(projektName(pid))}“ verknüpft`, 'Ansehen', () => location.hash = '#/projekte'); });
  }
  function zurAufgabe(id) {
    const k = I().karten.find(x => x.id === id), aid = S.id();
    S.aendern(d => { d.aufgaben.unshift({ id: aid, titel: k.titel || 'Idee', spalte: 'spaeter', faellig: null, erledigt: false, teile: [], notiz: [k.text, k.url].filter(Boolean).join('\n') }); d.ideen.karten.find(x => x.id === id).aufgabe = aid; }, 'aufgaben-still');
    fliegen(id, 'aufgaben', () => { inhaltNeu('still'); AS.ton('erledigt'); AS.hinweis('Als Aufgabe unter „Später“ angelegt', 'Ansehen', () => location.hash = '#/aufgaben'); });
  }
  /* Karte faltet sich zusammen und fliegt zu einem Punkt der Seitenleiste */
  function fliegen(id, seite, fertig) {
    const c = AS.$(`[data-karte="${id}"]`, st.main), ziel = [`.sb [data-geh="${seite}"]`, `.tabs [data-geh="${seite}"]`, '.tabs [data-aktion="mehr"]'].map(q => AS.$(q)).find(x => x && x.getBoundingClientRect().width > 0);
    if (!c || !ziel || tempo() < 1) { fertig(); return; }
    const a = c.getBoundingClientRect(), b = ziel.getBoundingClientRect(), g = c.cloneNode(true);
    g.style.cssText += `;position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;margin:0;z-index:95;pointer-events:none;transform-origin:top left`;
    document.body.appendChild(g);
    g.animate([{ transform: 'none', opacity: 1, clipPath: 'inset(0 0 0 0 round 22px)' }, { transform: 'scale(.95)', clipPath: `inset(0 0 ${a.height - 50}px 0 round 22px)`, offset: .35 }, { transform: `translate(${b.left + 20 - a.left}px,${b.top + b.height / 2 - 25 - a.top}px) scale(.18)`, opacity: .3, clipPath: `inset(0 0 ${a.height - 50}px 0 round 22px)` }], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
      g.remove(); ziel.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 3px rgba(59,140,255,.7),0 0 26px rgba(59,140,255,.6)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 700 }); fertig();
    };
  }
  function themaFenster() {
    let farbe = FARBEN[5];
    AS.fenster(`<h2 class="disp">Neues Thema</h2><div class="feld"><label>Name</label><input id="t-name" placeholder="z. B. Fotos" maxlength="24"></div>
      <div class="farben">${FARBEN.map(f => `<button data-f="${f}" class="${f === farbe ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="t-ok">${AS.i('plus')}Anlegen</button></div>`,
      (el, zu) => {
        el.onclick = e => { const f = e.target.closest('[data-f]'); if (f) { farbe = f.dataset.f; AS.$$('[data-f]', el).forEach(x => x.classList.toggle('an', x === f)); } };
        AS.$('#t-ok', el).onclick = () => { const n = AS.$('#t-name', el).value.trim(); if (!n) { AS.ton('fehler'); return; } aendern(i => i.themen.push({ id: 't' + S.id(), name: n, farbe, icon: 'lightbulb' })); AS.ton('erledigt'); zu(); render('still'); };
      });
  }

  /* ---------- Sprachnotiz ---------- */
  function sprechen() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { AS.hinweis('Spracheingabe geht in diesem Browser nicht. Tipp die Idee einfach ein.'); AS.$('#i-neu', st.main).focus(); return; }
    const rec = new R(), ein = AS.$('#i-ein', st.main), inp = AS.$('#i-neu', st.main); let text = '';
    rec.lang = 'de-DE'; rec.interimResults = true; ein.classList.add('hoert'); AS.ton('auf');
    rec.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(' '); inp.value = text; };
    rec.onerror = () => AS.hinweis('Mikrofon nicht verfügbar.');
    rec.onend = () => { ein.classList.remove('hoert'); if (text.trim()) { inp.value = ''; const t = text.trim(); neu({ typ: 'sprache', titel: t.split(/\s+/).slice(0, 6).join(' ') + (t.split(/\s+/).length > 6 ? ' …' : ''), text: '„' + t + '“' }); } };
    rec.start();
  }

  /* ---------- Klicks ---------- */
  function klick(e) {
    if (klickSperre) return;
    const t = e.target;
    if (t.closest('[data-ib-ordnen]')) { fliessend(() => { aendern(i => i.karten.forEach(k => { delete k.bx; delete k.by; delete k.br; })); inhaltNeu('still'); }); AS.ton('erledigt'); return; }
    const an = t.closest('[data-ansicht]'); if (an) { if (I().ansicht !== an.dataset.ansicht) { aendern(i => i.ansicht = an.dataset.ansicht); AS.$$('[data-ansicht]', st.main).forEach(b => b.classList.toggle('an', b === an)); AS.ton('klick'); inhaltNeu('auf'); ziehen(); } return; }
    const f = t.closest('[data-filter]');
    if (f) {
      const id = f.dataset.filter || null; if (st.filter === id) return; AS.ton('klick');
      const raus = AS.$$('.ik', st.main).filter(k => id && I().karten.find(x => x.id === k.dataset.karte)?.thema !== id);
      AS.$$('[data-filter]', st.main).forEach(b => b.classList.toggle('an', b === f));
      const weiter = () => { st.filter = id; fliessend(() => inhaltNeu('still')); ziehen(); };
      if (raus.length && tempo() === 1) { raus.forEach(k => k.animate([{ transform: 'rotate(var(--r))', opacity: 1 }, { transform: 'scale(.7) rotate(var(--r))', opacity: 0 }], { duration: 220, fill: 'forwards' })); setTimeout(weiter, 220); } else weiter();
      return;
    }
    if (t.closest('[data-i="thema-neu"]')) return themaFenster();
    if (t.closest('#i-mic')) return sprechen();
    const k = t.closest('[data-karte]'); if (k) return detail(k.dataset.karte, k);
  }
  function taste(e) { if (e.target.id === 'i-neu' && e.key === 'Enter' && e.target.value.trim()) { const d = lesen(e.target.value); e.target.value = ''; neu(d); } }
  async function bildNeu(datei) {
    if (!datei || !/^image\//.test(datei.type)) return;
    try { const id = await bildSpeichern(datei); neu({ typ: 'bild', bild: id, titel: (AS.$('#i-neu', st.main).value.trim() || datei.name.replace(/\.[^.]+$/, '')), text: '' }); AS.$('#i-neu', st.main).value = ''; }
    catch (x) { AS.ton('fehler'); AS.hinweis(x === 'voll' ? 'Der Speicher im Gerät ist voll. Mit der Cloud-Anbindung wird das mehr.' : 'Das Bild konnte ich nicht lesen.'); }
  }

  let breite = 0;
  AS.seiten.ideen = {
    render(m) {
      st.main = m; render('auf');
      m.onclick = klick; m.onkeydown = taste; m.oninput = null;
      m.onchange = e => { if (e.target.id === 'i-bild') bildNeu(e.target.files[0]); };
      m.ondragover = e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); AS.$('#i-ein', m)?.classList.add('drop'); } };
      m.ondragleave = () => AS.$('#i-ein', m)?.classList.remove('drop');
      m.ondrop = e => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); AS.$('#i-ein', m)?.classList.remove('drop'); bildNeu(e.dataTransfer.files[0]); };
      breite = spaltenZahl();
    },
    neu: ['ideen', 'alles'],
    passend() { if (spaltenZahl() !== breite) { breite = spaltenZahl(); inhaltNeu('still'); ziehen(); } }
  };
  addEventListener('resize', () => { if (/^#\/ideen\b/.test(location.hash) && st.main && AS.seiten.ideen.passend) AS.seiten.ideen.passend(); });
})();
