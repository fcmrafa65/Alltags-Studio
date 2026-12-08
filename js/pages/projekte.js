/* Seite: Projekte
   Projektkarten in Spalten (Idee, Läuft, Pausiert, Fertig) · Fortschrittsring aus den Schritten ·
   Schritte, Material, verknüpfte Ideen, Deadline · Ziehen zwischen Spalten · Deadlines im Kalender */
(function () {
  const S = AS.store, Z = AS.zeit;
  const FARBEN = ['#3B8CFF', '#9B8CFF', '#5FD39A', '#FF6FB0', '#FFD36A', '#FF9B6A', '#4FD1E8', '#FF6B6B'];
  const STATUS = [
    { id: 'idee', name: 'Idee', icon: 'lightbulb' },
    { id: 'laeuft', name: 'Läuft', icon: 'rocket-launch' },
    { id: 'pause', name: 'Pausiert', icon: 'pause-circle' },
    { id: 'fertig', name: 'Fertig', icon: 'flag-checkered' }
  ];
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const UMFANG = 2 * Math.PI * 22;
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const P = () => S.d.projekte;
  const aendern = (fn, b = 'projekte-still') => S.aendern(d => fn(d.projekte), b);
  const st = { main: null, neu: null };
  const finde = id => P().karten.find(p => p.id === id);

  function prozent(p) {
    if (!p.schritte.length) return p.status === 'fertig' ? 100 : 0;
    return Math.round(p.schritte.filter(s => s.erledigt).length / p.schritte.length * 100);
  }
  const naechster = p => p.schritte.find(s => !s.erledigt);
  function frist(p) {
    if (!p.deadline || p.status === 'fertig') return '';
    const t = Z.tageBis(p.deadline);
    const txt = t < 0 ? `${-t} Tag${t === -1 ? '' : 'e'} drüber` : t === 0 ? 'heute fällig' : t === 1 ? 'morgen fällig' : t < 14 ? `noch ${t} Tage` : 'bis ' + Z.kurz(p.deadline);
    return `<span class="pk-frist ${t < 0 ? 'rot' : t <= 3 ? 'gelb' : ''}">${AS.i('flag')}${txt}</span>`;
  }
  function ring(p, gross) {
    const w = prozent(p);
    return `<div class="pk-ring ${gross ? 'gross' : ''} ${w === 100 ? 'voll' : ''}" data-p="${w}"><svg viewBox="0 0 52 52"><circle class="pr-b" cx="26" cy="26" r="22"/><circle class="pr-v" cx="26" cy="26" r="22" style="stroke-dasharray:${UMFANG};stroke-dashoffset:${UMFANG * (1 - w / 100)}"/></svg><b><span class="pr-z">${w}</span><small>%</small></b></div>`;
  }

  /* ---------- Karte ---------- */
  function karte(p, i) {
    const n = naechster(p), fertigS = p.schritte.filter(s => s.erledigt).length, fehlt = p.material.filter(m => !m.da).length;
    if (st.neu === p.id) return `<article class="pk glas neu" data-pk="${p.id}" style="--c:${p.farbe};--v:${i}"><div class="pk-o">${ring(p)}<input class="pk-neu" id="pk-neu" placeholder="Wie heißt das Projekt?" maxlength="60" autocomplete="off"></div><p class="mini">Enter zum Anlegen, Schritte fügst du danach hinzu.</p></article>`;
    return `<article class="pk glas" data-pk="${p.id}" style="--c:${p.farbe};--v:${i}">
      <div class="pk-o">${ring(p)}<div class="pk-ti"><b>${AS.esc(p.titel)}</b>${frist(p) || `<span class="mini">${p.status === 'fertig' && p.fertigAm ? 'fertig am ' + Z.kurz(p.fertigAm) : STATUS.find(s => s.id === p.status).name}</span>`}</div></div>
      <div class="pk-n">${n ? `<button class="pk-hak" data-hak="${n.id}" title="Schritt erledigt">${AS.i('check')}</button><span class="pk-nt"><small>Nächster Schritt</small>${AS.esc(n.text)}</span>` : `<span class="pk-nt leer">${p.schritte.length ? 'Alle Schritte erledigt' : 'Noch keine Schritte'}</span>`}</div>
      <div class="pk-f">${p.schritte.length ? `<span>${AS.i('list-checks')}${fertigS}/${p.schritte.length}</span>` : ''}${p.material.length ? `<span class="${fehlt ? 'fehlt' : ''}">${AS.i('package')}${fehlt ? fehlt + ' fehlt' : 'alles da'}</span>` : ''}${p.ideen.length ? `<span>${AS.i('lightbulb')}${p.ideen.length}</span>` : ''}</div></article>`;
  }
  function spalte(s) {
    const l = P().karten.filter(p => p.status === s.id);
    return `<section class="psp" data-status="${s.id}"><header class="psp-k">${AS.i(s.icon)}<b>${s.name}</b><span class="psp-n">${l.length}</span>${s.id === 'idee' ? `<button class="rund" data-p="neu" title="Neues Projekt">${AS.i('plus')}</button>` : ''}</header>
      <div class="psp-l">${l.map((p, i) => karte(p, i)).join('')}${!l.length ? `<div class="psp-leer">${s.id === 'idee' && !P().karten.length ? 'Leg mit dem Plus dein erstes Projekt an, z. B. „Website neu bauen“.' : 'Karte hierher ziehen'}</div>` : ''}</div></section>`;
  }
  function kopf() {
    const l = P().karten, offen = l.filter(p => p.status !== 'fertig').length;
    return `<header class="kopf"><h1 class="disp">Projekte</h1><div class="datum">${offen} offen · ${l.length - offen} fertig</div>
      <div class="rechts"><button class="btn voll" data-p="neu">${AS.i('plus')}Projekt</button></div></header>`;
  }
  function render(art) {
    st.main.innerHTML = kopf() + `<div class="pboard ${art || 'auf'}" id="p-board">${STATUS.map(spalte).join('')}</div>`;
    if (art === 'auf' || !art) ringeZaehlen(AS.$$('.pk-ring', st.main));
    ziehen();
  }
  function boardNeu() {
    const b = AS.$('#p-board', st.main), x = b.scrollLeft; b.className = 'pboard still'; b.innerHTML = STATUS.map(spalte).join(''); b.scrollLeft = x;
    const k = AS.$('.kopf .datum', st.main), l = P().karten, offen = l.filter(p => p.status !== 'fertig').length; if (k) k.textContent = `${offen} offen · ${l.length - offen} fertig`;
  }
  function fliessend(fn) {
    const vorher = {}; AS.$$('[data-pk]', st.main).forEach(el => vorher[el.dataset.pk] = el.getBoundingClientRect());
    fn();
    if (tempo() < 1) return;
    AS.$$('[data-pk]', st.main).forEach(el => {
      const v = vorher[el.dataset.pk], n = el.getBoundingClientRect();
      if (v) { const dx = v.left - n.left, dy = v.top - n.top; if (Math.abs(dx) + Math.abs(dy) > 2) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 520, easing: WEICH }); }
    });
  }

  /* ---------- Ring zählt hoch ---------- */
  function ringSetzen(r, von, bis, dauer = 900) {
    const v = AS.$('.pr-v', r), z = AS.$('.pr-z', r);
    r.dataset.p = bis; r.classList.toggle('voll', bis === 100);
    if (tempo() < 1) { v.style.strokeDashoffset = UMFANG * (1 - bis / 100); z.textContent = bis; return; }
    v.animate([{ strokeDashoffset: UMFANG * (1 - von / 100) }, { strokeDashoffset: UMFANG * (1 - bis / 100) }], { duration: dauer, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    const t0 = performance.now();
    const schritt = t => { const f = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - f, 3); z.textContent = Math.round(von + (bis - von) * e); if (f < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }
  function ringeZaehlen(liste) { liste.forEach((r, i) => setTimeout(() => ringSetzen(r, 0, +r.dataset.p, 1000), 120 + i * 60)); }

  /* ---------- Neues Projekt wächst aus dem Plus ---------- */
  function neu(knopf) {
    if (st.neu) { AS.$('#pk-neu', st.main)?.focus(); return; }
    const p = { id: S.id(), titel: '', farbe: FARBEN[P().karten.length % FARBEN.length], status: 'idee', deadline: '', schritte: [], material: [], ideen: [], notiz: '', erstellt: Z.heute(), fertigAm: '' };
    aendern(x => x.karten.unshift(p)); st.neu = p.id;
    fliessend(() => boardNeu());
    const el = AS.$(`[data-pk="${p.id}"]`, st.main), inp = AS.$('#pk-neu', st.main);
    if (el && knopf && tempo() === 1) {
      const a = knopf.getBoundingClientRect(), b = el.getBoundingClientRect();
      el.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: .2, borderRadius: '99px' }, { transform: 'none', opacity: 1, borderRadius: '24px' }], { duration: 520, easing: FEDER });
    }
    AS.ton('auf');
    if (inp) { setTimeout(() => inp.focus(), 80); inp.onblur = () => setTimeout(() => { if (st.neu === p.id) neuFertig(inp.value); }, 120); }
  }
  function neuFertig(wert) {
    const id = st.neu; if (!id) return; st.neu = null;
    const t = (wert || '').trim();
    if (!t) { aendern(x => x.karten = x.karten.filter(p => p.id !== id)); fliessend(() => boardNeu()); return; }
    aendern(x => finde(id).titel = t); boardNeu();
    const r = AS.$(`[data-pk="${id}"] .pk-ring`, st.main); AS.ton('erledigt');
    AS.hinweis(`„${AS.esc(t)}“ angelegt`, 'Schritte planen', () => detail(id, AS.$(`[data-pk="${id}"]`, st.main)));
  }

  /* ---------- Schritt auf der Karte abhaken ---------- */
  function abhaken(knopf) {
    const k = knopf.closest('[data-pk]'), p = finde(k.dataset.pk), sid = knopf.dataset.hak, vorher = prozent(p);
    aendern(x => { const s = finde(p.id).schritte.find(s => s.id === sid); s.erledigt = true; s.am = Z.heute(); });
    const nachher = prozent(p); AS.ton('erledigt');
    knopf.classList.add('hakt');
    const r = AS.$('.pk-ring', k), nt = AS.$('.pk-nt', k);
    ringSetzen(r, vorher, nachher, 700);
    const tauschen = () => {
      const alt = k.getBoundingClientRect(); const neuEl = document.createElement('div'); neuEl.innerHTML = karte(p, 0); const frisch = neuEl.firstElementChild;
      AS.$('.pk-n', k).replaceWith(AS.$('.pk-n', frisch)); AS.$('.pk-f', k).replaceWith(AS.$('.pk-f', frisch));
      const n2 = AS.$('.pk-nt', k); if (n2 && tempo() === 1) n2.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: WEICH });
      if (nachher === 100 && p.status !== 'fertig') setTimeout(() => abschliessen(p.id), 650);
    };
    if (nt && tempo() === 1) nt.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 260, delay: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = tauschen; else tauschen();
  }

  /* ---------- Fertig: Ring leuchtet, Karte wandert nach „Fertig“ ---------- */
  function abschliessen(id) {
    const p = finde(id), alt = p.status, k = AS.$(`[data-pk="${id}"]`, st.main);
    const weiter = () => {
      aendern(x => { const q = finde(id); q.status = 'fertig'; q.fertigAm = Z.heute(); const i = x.karten.indexOf(q); x.karten.splice(i, 1); x.karten.unshift(q); });
      fliessend(() => boardNeu());
      const n = AS.$(`[data-pk="${id}"]`, st.main); if (n) n.classList.add('geschafft');
      AS.ton('erledigt');
      AS.hinweis(`„${AS.esc(p.titel)}“ ist fertig`, 'Rückgängig', () => { aendern(() => { const q = finde(id); q.status = alt; q.fertigAm = ''; }); fliessend(() => boardNeu()); });
    };
    if (k && tempo() === 1) { k.classList.add('leuchtet'); setTimeout(weiter, 750); } else weiter();
  }

  /* ---------- Ziehen zwischen Spalten, Karte kippt beim Anheben ---------- */
  let klickSperre = false;
  function ziehen() {
    const box = AS.$('#p-board', st.main); if (!box) return;
    let z = null, halte = null;
    const starten = e => {
      const r = z.k.getBoundingClientRect(); z.aktiv = true; z.ox = e.clientX - r.left; z.oy = e.clientY - r.top; z.lx = e.clientX; z.kipp = 0;
      z.platz = document.createElement('div'); z.platz.className = 'pk-platz'; z.platz.style.height = r.height + 'px'; z.k.after(z.platz);
      z.k.classList.add('hebt'); z.k.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;z-index:90;pointer-events:none;margin:0`;
      document.body.appendChild(z.k); document.body.classList.add('zieht-gerade'); AS.ton('klick');
      AS.$$('.psp', box).forEach(s => s.classList.add('ziel-moeglich'));
    };
    box.onpointerdown = e => {
      const k = e.target.closest('.pk'); if (!k || e.button > 0 || e.target.closest('.pk-hak,input') || k.classList.contains('neu')) return;
      z = { k, x: e.clientX, y: e.clientY, aktiv: false, touch: e.pointerType === 'touch', bereit: e.pointerType !== 'touch', id: e.pointerId };
      if (z.touch) { clearTimeout(halte); halte = setTimeout(() => { if (z && !z.aktiv) { z.bereit = true; starten({ clientX: z.x, clientY: z.y }); if (navigator.vibrate) navigator.vibrate(8); } }, 300); }
    };
    box.onpointermove = e => {
      if (!z) return;
      if (!z.aktiv) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7) return;
        if (!z.bereit) { clearTimeout(halte); z = null; return; }
        starten(e); try { box.setPointerCapture(e.pointerId); } catch (x) { }
      }
      const vx = e.clientX - z.lx; z.lx = e.clientX; z.kipp += (Math.max(-9, Math.min(9, vx * .8)) - z.kipp) * .25;
      z.k.style.left = e.clientX - z.ox + 'px'; z.k.style.top = e.clientY - z.oy + 'px'; z.k.style.transform = `rotate(${(-2.5 + z.kipp).toFixed(2)}deg) scale(1.04)`;
      const unter = document.elementsFromPoint(e.clientX, e.clientY);
      const ziel = unter.find(x => x.classList && x.classList.contains('pk') && x !== z.k), sp = unter.find(x => x.classList && x.classList.contains('psp'));
      AS.$$('.psp', box).forEach(s => s.classList.toggle('drueber', s === sp));
      if (ziel) { const r = ziel.getBoundingClientRect(), vor = e.clientY < r.top + r.height / 2, ref = vor ? ziel : ziel.nextSibling; if (z.platz.nextSibling !== ref && z.platz !== ref) ziel.parentNode.insertBefore(z.platz, ref); }
      else if (sp) { const l = AS.$('.psp-l', sp); if (!l.contains(z.platz)) { const leer = AS.$('.psp-leer', l); l.insertBefore(z.platz, leer); } }
      // am Rand automatisch scrollen (Handy)
      const br = box.getBoundingClientRect(); if (e.clientX > br.right - 40) box.scrollLeft += 12; else if (e.clientX < br.left + 40) box.scrollLeft -= 12;
    };
    box.addEventListener('touchmove', e => { if (z && z.aktiv) e.preventDefault(); }, { passive: false });
    box.onpointerup = box.onpointercancel = () => {
      clearTimeout(halte); if (!z) return; const zz = z; z = null; if (!zz.aktiv) return;
      document.body.classList.remove('zieht-gerade'); klickSperre = true; setTimeout(() => klickSperre = false, 0);
      AS.$$('.psp', box).forEach(s => s.classList.remove('drueber', 'ziel-moeglich'));
      const pr = zz.platz.getBoundingClientRect();
      zz.k.animate([{ transform: zz.k.style.transform }, { transform: `translate(${pr.left - parseFloat(zz.k.style.left)}px,${pr.top - parseFloat(zz.k.style.top)}px)` }], { duration: 240, easing: WEICH, fill: 'forwards' }).onfinish = () => {
        const id = zz.k.dataset.pk, neuSt = zz.platz.closest('.psp').dataset.status, altSt = finde(id).status;
        const reihen = []; AS.$$('.psp', box).forEach(s => AS.$$('.psp-l > *', s).forEach(c => { if (c === zz.platz) reihen.push(id); else if (c.dataset.pk) reihen.push(c.dataset.pk); }));
        aendern(x => { const q = finde(id); q.status = neuSt; if (neuSt === 'fertig' && altSt !== 'fertig') q.fertigAm = Z.heute(); if (neuSt !== 'fertig') q.fertigAm = ''; x.karten = reihen.map(finde).filter(Boolean); });
        zz.k.remove(); boardNeu();
        const el = AS.$(`[data-pk="${id}"]`, st.main); if (el) el.classList.add(neuSt === 'fertig' && altSt !== 'fertig' ? 'geschafft' : 'rastet');
        AS.ton('erledigt');
        if (altSt !== neuSt) AS.hinweis(`Jetzt unter „${STATUS.find(s => s.id === neuSt).name}“`);
      };
    };
  }

  /* ---------- Detail: Karte zoomt auf ---------- */
  function detail(id, quelle) {
    const p = JSON.parse(JSON.stringify(finde(id))), statusVorher = p.status, ideen = () => S.d.ideen.karten;
    const ideeMini = (k, frei) => { const t = S.d.ideen.themen.find(x => x.id === k.thema) || {}; return `<button class="pi-m ${frei ? 'frei' : ''}" data-idee="${k.id}" style="--c:${t.farbe || '#fff'}"><i></i><span>${AS.esc(k.titel || 'Idee')}</span>${frei ? AS.i('plus') : `<span class="pi-x" data-ab="${k.id}">${AS.i('x')}</span>`}</button>`; };
    const schritte = () => [...p.schritte].sort((a, b) => a.erledigt - b.erledigt).map(s => `<div class="ps-z ${s.erledigt ? 'ok' : ''}" data-s="${s.id}"><button class="ps-hak" data-sh="${s.id}">${AS.i('check')}</button><input class="ps-t" value="${AS.esc(s.text)}" data-st="${s.id}"><button class="ps-x" data-sx="${s.id}" title="Entfernen">${AS.i('x')}</button></div>`).join('');
    const material = () => p.material.map(m => `<div class="ps-z mat ${m.da ? 'ok' : ''}" data-m="${m.id}"><button class="ps-hak" data-mh="${m.id}" title="${m.da ? 'Ist da' : 'Fehlt noch'}">${AS.i('check')}</button><input class="ps-t" value="${AS.esc(m.text)}" data-mt="${m.id}"><button class="ps-x" data-mx="${m.id}" title="Entfernen">${AS.i('x')}</button></div>`).join('');
    const verknuepft = () => p.ideen.map(i => ideen().find(k => k.id === i)).filter(Boolean).map(k => ideeMini(k)).join('') || '<span class="mini">Noch keine Ideen verknüpft.</span>';
    const frei = () => ideen().filter(k => !p.ideen.includes(k.id)).slice(0, 12).map(k => ideeMini(k, true)).join('') || '<span class="mini">Keine weiteren Ideen auf der Pinnwand.</span>';
    AS.fenster(`<div class="pd-k" style="--c:${p.farbe}">${ring(p, true)}<div class="pd-ti"><input id="pd-titel" value="${AS.esc(p.titel)}" maxlength="60" placeholder="Projektname"><div class="umsch glas pd-st">${STATUS.map(s => `<button class="${p.status === s.id ? 'an' : ''}" data-ps="${s.id}">${s.name}</button>`).join('')}</div></div></div>
      <div class="pd-g">
        <div class="feld"><label>Schritte</label><div class="ps-l" id="pd-s">${schritte()}</div><label class="ps-neu">${AS.i('plus')}<input id="pd-s-neu" placeholder="Schritt hinzufügen, Enter"></label></div>
        <div class="feld"><label>Material</label><div class="ps-l" id="pd-m">${material()}</div><label class="ps-neu">${AS.i('plus')}<input id="pd-m-neu" placeholder="z. B. Druckfolie, Enter"></label></div>
      </div>
      <div class="feld"><label>Verknüpfte Ideen</label><div class="pi-l" id="pd-i">${verknuepft()}</div><button class="btn klein" id="pd-i-auf" style="margin-top:8px">${AS.i('lightbulb')}Idee verknüpfen</button><div class="pi-frei" id="pd-frei" hidden>${frei()}</div></div>
      <div class="pd-g">
        <div class="feld"><label>Deadline (optional)</label><input type="date" id="pd-dl" value="${p.deadline || ''}"></div>
        <div class="feld"><label>Farbe</label><div class="farben">${FARBEN.map(f => `<button data-f="${f}" class="${f === p.farbe ? 'an' : ''}" style="background:${f}"></button>`).join('')}</div></div>
      </div>
      <div class="feld"><label>Notiz</label><textarea id="pd-notiz" rows="2" placeholder="Worum geht es, was ist das Ziel?">${AS.esc(p.notiz || '')}</textarea></div>
      <div class="fuss"><button class="btn rot" id="pd-weg">${AS.i('trash')}Löschen</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="pd-ok">${AS.i('check')}Fertig</button></div>`,
      (el, zu) => {
        el.style.width = 'min(720px,100%)'; el.classList.add('pd');
        if (quelle && tempo() === 1) { const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect(); el.animate([{ transform: `translate(${q.left + q.width / 2 - f.left - f.width / 2}px,${q.top + q.height / 2 - f.top - f.height / 2}px) scale(${q.width / f.width},${q.height / f.height})`, opacity: .4, borderRadius: '24px' }, { transform: 'none', opacity: 1 }], { duration: 480, easing: WEICH }); }
        const r = AS.$('.pk-ring', el);
        const ringNeu = () => { const alt = +r.dataset.p, n = prozent(p); if (alt !== n) ringSetzen(r, alt, n, 600); };
        const sListe = AS.$('#pd-s', el), mListe = AS.$('#pd-m', el);
        const mitFlip = (liste, fn) => { const v = {}; AS.$$('.ps-z', liste).forEach(z => v[z.dataset.s || z.dataset.m] = z.getBoundingClientRect().top); fn(); if (tempo() < 1) return; AS.$$('.ps-z', liste).forEach(z => { const a = v[z.dataset.s || z.dataset.m]; if (a != null) { const d = a - z.getBoundingClientRect().top; if (Math.abs(d) > 1) z.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: WEICH }); } else z.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); }); };
        el.oninput = e => {
          const t = e.target;
          if (t.dataset.st) p.schritte.find(s => s.id === t.dataset.st).text = t.value;
          if (t.dataset.mt) p.material.find(m => m.id === t.dataset.mt).text = t.value;
        };
        el.onkeydown = e => {
          if (e.key !== 'Enter') return; const t = e.target;
          if (t.id === 'pd-s-neu' && t.value.trim()) { p.schritte.push({ id: S.id(), text: t.value.trim(), erledigt: false }); t.value = ''; mitFlip(sListe, () => sListe.innerHTML = schritte()); ringNeu(); AS.ton('klick'); }
          if (t.id === 'pd-m-neu' && t.value.trim()) { p.material.push({ id: S.id(), text: t.value.trim(), da: false }); t.value = ''; mitFlip(mListe, () => mListe.innerHTML = material()); AS.ton('klick'); }
        };
        el.onclick = e => {
          const t = e.target;
          const sh = t.closest('[data-sh]');
          if (sh) {
            const s = p.schritte.find(x => x.id === sh.dataset.sh); s.erledigt = !s.erledigt; s.am = s.erledigt ? Z.heute() : '';
            const zeile = sh.closest('.ps-z'); zeile.classList.toggle('ok', s.erledigt); if (s.erledigt) { zeile.classList.add('blitz'); AS.ton('erledigt'); } else AS.ton('klick');
            ringNeu(); setTimeout(() => mitFlip(sListe, () => sListe.innerHTML = schritte()), s.erledigt ? 380 : 0); return;
          }
          const mh = t.closest('[data-mh]'); if (mh) { const m = p.material.find(x => x.id === mh.dataset.mh); m.da = !m.da; mh.closest('.ps-z').classList.toggle('ok', m.da); AS.ton(m.da ? 'erledigt' : 'klick'); return; }
          const sx = t.closest('[data-sx]'); if (sx) { p.schritte = p.schritte.filter(x => x.id !== sx.dataset.sx); mitFlip(sListe, () => sListe.innerHTML = schritte()); ringNeu(); return; }
          const mx = t.closest('[data-mx]'); if (mx) { p.material = p.material.filter(x => x.id !== mx.dataset.mx); mitFlip(mListe, () => mListe.innerHTML = material()); return; }
          const ps = t.closest('[data-ps]'); if (ps) { p.status = ps.dataset.ps; AS.$$('[data-ps]', el).forEach(b => b.classList.toggle('an', b === ps)); AS.ton('klick'); return; }
          const f = t.closest('[data-f]'); if (f) { p.farbe = f.dataset.f; AS.$$('[data-f]', el).forEach(x => x.classList.toggle('an', x === f)); AS.$('.pd-k', el).style.setProperty('--c', p.farbe); return; }
          if (t.closest('#pd-i-auf')) { const fr = AS.$('#pd-frei', el); fr.hidden = !fr.hidden; if (!fr.hidden && tempo() === 1) fr.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: WEICH }); AS.ton('klick'); return; }
          const ab = t.closest('[data-ab]'); if (ab) { p.ideen = p.ideen.filter(i => i !== ab.dataset.ab); AS.$('#pd-i', el).innerHTML = verknuepft(); AS.$('#pd-frei', el).innerHTML = frei(); return; }
          const ii = t.closest('.pi-m.frei'); if (ii) { verknuepfen(ii); return; }
        };
        // Idee fliegt als kleines Kärtchen ins Projekt
        function verknuepfen(chip) {
          const kid = chip.dataset.idee, a = chip.getBoundingClientRect(); p.ideen.push(kid);
          const liste = AS.$('#pd-i', el); liste.innerHTML = verknuepft(); AS.$('#pd-frei', el).innerHTML = frei();
          const ziel = AS.$(`#pd-i [data-idee="${kid}"]`, el); AS.ton('erledigt');
          if (!ziel || tempo() < 1) return;
          const b = ziel.getBoundingClientRect();
          ziel.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(1.08) rotate(-4deg)`, boxShadow: '0 18px 40px rgba(0,0,0,.45)' }, { transform: `translate(${(a.left - b.left) / 2}px,${(a.top - b.top) / 2 - 30}px) scale(1.12) rotate(3deg)`, offset: .5 }, { transform: 'none', boxShadow: '0 0 0 transparent' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
        AS.$('#pd-ok', el).onclick = () => {
          p.titel = AS.$('#pd-titel', el).value.trim() || p.titel || 'Projekt'; p.deadline = AS.$('#pd-dl', el).value; p.notiz = AS.$('#pd-notiz', el).value.trim();
          p.schritte = p.schritte.filter(s => s.text.trim()); p.material = p.material.filter(m => m.text.trim());
          if (p.status === 'fertig' && statusVorher !== 'fertig') p.fertigAm = Z.heute(); if (p.status !== 'fertig') p.fertigAm = '';
          const allesFertig = p.schritte.length && p.schritte.every(s => s.erledigt) && p.status !== 'fertig';
          aendern(x => Object.assign(finde(id), p), 'projekte-still');
          zu();
          fliessend(() => boardNeu()); AS.ton('erledigt');
          const n = AS.$(`[data-pk="${id}"]`, st.main); if (n && statusVorher !== p.status) n.classList.add(p.status === 'fertig' ? 'geschafft' : 'rastet');
          if (allesFertig) setTimeout(() => abschliessen(id), 500);
        };
        AS.$('#pd-weg', el).onclick = () => {
          const alt = finde(id); zu(); const c = AS.$(`[data-pk="${id}"]`, st.main);
          const f = () => { aendern(x => { x.karten = x.karten.filter(q => q.id !== id); S.ins_archiv('Projekte', alt.titel || 'Projekt', 'gelöscht ' + Z.kurz(Z.heute()), alt); }); fliessend(() => boardNeu()); AS.hinweis('Projekt gelöscht', 'Rückgängig', () => { aendern(x => { x.karten.unshift(alt); S.d.archiv = S.d.archiv.filter(a => a.daten !== alt); }); fliessend(() => boardNeu()); }); };
          AS.ton('zu'); if (c && tempo() === 1) c.animate([{ opacity: 1 }, { transform: 'scale(.7)', opacity: 0 }], { duration: 240, easing: 'ease-in' }).onfinish = f; else f();
        };
      });
  }

  function klick(e) {
    if (klickSperre) return;
    const t = e.target;
    const n = t.closest('[data-p="neu"]'); if (n) return neu(n);
    const h = t.closest('[data-hak]'); if (h) { e.stopPropagation(); return abhaken(h); }
    if (t.closest('.pk.neu')) return;
    const k = t.closest('[data-pk]'); if (k) return detail(k.dataset.pk, k);
  }
  function taste(e) {
    if (e.target.id === 'pk-neu') { if (e.key === 'Enter') { e.preventDefault(); neuFertig(e.target.value); } if (e.key === 'Escape') { e.target.value = ''; neuFertig(''); } }
  }

  /* Für die Ideen-Seite: Idee mit Projekt verknüpfen */
  AS.ideeZuProjekt = function (kartenId, projektId) {
    S.aendern(d => { const p = d.projekte.karten.find(x => x.id === projektId); if (p && !p.ideen.includes(kartenId)) p.ideen.push(kartenId); const k = d.ideen.karten.find(x => x.id === kartenId); if (k) k.projekt = projektId; }, 'projekte-still');
  };

  /* Deadlines erscheinen im Kalender und auf „Heute“ */
  AS.projektTermine = function (iso) {
    const pj = S.d.projekte; if (!pj) return [];
    return pj.karten.filter(p => p.deadline === iso && p.status !== 'fertig' && p.titel).map(p => ({ id: 'v-pj-' + p.id, titel: 'Deadline · ' + p.titel, datum: iso, start: '', ende: '', kat: 'privat', icon: 'flag', virtuell: true }));
  };

  AS.seiten.projekte = {
    render(m) { st.main = m; st.neu = null; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = null; m.onchange = null; },
    neu: ['projekte', 'alles']
  };
})();
