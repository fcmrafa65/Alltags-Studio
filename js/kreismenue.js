/* Kreismenü: lang drücken oder Rechtsklick auf Aufgaben, Termine und Ideen (89),
   und der Plus-Knopf am Handy fächert seine Möglichkeiten im Kreis auf (31).
   Beim langen Drücken kann man direkt zum Eintrag gleiten und loslassen. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const ruhig = () => S.d.einstellungen.wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const haptik = ms => { if (navigator.vibrate && (!S.d.einstellungen.bedienung || S.d.einstellungen.bedienung.haptik !== false)) navigator.vibrate(ms); };
  let offen = null;

  /* ---------- Menü zeichnen ---------- */
  function kreismenue({ x, y, titel, icon, items, gedrueckt }) {
    zu(true);
    const R = items.length > 6 ? 108 : 94, rand = R + 44;
    const cx = Math.max(rand, Math.min(innerWidth - rand, x)), cy = Math.max(rand, Math.min(innerHeight - rand, y));
    // Bogen: volle Runde ab 6 Einträgen, sonst ein Fächer, der zur Bildschirmmitte zeigt
    const voll = items.length >= 6, richtung = Math.atan2(innerHeight / 2 - cy, innerWidth / 2 - cx), bogen = voll ? Math.PI * 2 : Math.min(Math.PI * 1.25, .62 * items.length);
    const winkel = i => voll ? -Math.PI / 2 + i * (Math.PI * 2 / items.length) : richtung - bogen / 2 + (items.length === 1 ? bogen / 2 : i * bogen / (items.length - 1));
    const el = document.createElement('div'); el.className = 'km-schleier';
    el.innerHTML = `<div class="km" style="left:${cx}px;top:${cy}px" role="menu" aria-label="${AS.esc(titel || 'Aktionen')}">
      <div class="km-mitte"><span class="km-ic">${AS.i(icon || 'dots-three')}</span><b class="km-text">${AS.esc(titel || '')}</b></div>
      ${items.map((it, i) => { const w = winkel(i); return `<button class="km-it ${it.an ? 'an' : ''} ${it.gefahr ? 'gefahr' : ''}" role="menuitem" data-km="${i}" style="--x:${(Math.cos(w) * R).toFixed(1)}px;--y:${(Math.sin(w) * R).toFixed(1)}px;--k:${it.farbe || 'var(--akzent)'};--d:${i * 28}ms" aria-label="${AS.esc(it.text)}">${AS.i(it.icon)}</button>`; }).join('')}</div>`;
    document.body.appendChild(el);
    const km = el.firstElementChild, mitteText = km.querySelector('.km-text'), knoepfe = [...km.querySelectorAll('.km-it')];
    if (!ruhig()) {
      km.querySelector('.km-mitte').animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      knoepfe.forEach((b, i) => b.animate([{ transform: 'translate(-50%,-50%) translate(0,0) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) translate(var(--x),var(--y)) scale(1)', opacity: 1 }], { duration: 420, delay: i * 28, easing: 'cubic-bezier(.25,1.45,.45,1)', fill: 'backwards' }));
    }
    let wahl = -1;
    const markieren = i => { if (i === wahl) return; wahl = i; knoepfe.forEach((b, j) => b.classList.toggle('fokus', j === i)); mitteText.textContent = i >= 0 ? items[i].text : (titel || ''); if (i >= 0) haptik(4); };
    const ausfuehren = i => { const it = items[i]; if (!it) return; AS.ton && AS.ton('klick'); zu(); setTimeout(() => it.aktion(), 30); };
    // Treffer über die Zielpositionen, nicht über die gerade fliegenden Knöpfe
    const punkte = items.map((_, i) => { const w = winkel(i); return [cx + Math.cos(w) * R, cy + Math.sin(w) * R]; });
    const treffer = (px, py) => { let best = -1, bd = 44; punkte.forEach(([qx, qy], i) => { const d = Math.hypot(px - qx, py - qy); if (d < bd) { bd = d; best = i; } }); return best; };
    el.addEventListener('pointermove', e => markieren(treffer(e.clientX, e.clientY)));
    el.addEventListener('click', e => { const b = e.target.closest('[data-km]'); if (b) ausfuehren(+b.dataset.km); else if (!e.target.closest('.km-mitte')) zu(); });
    el.addEventListener('contextmenu', e => { e.preventDefault(); zu(); });
    const taste = e => {
      if (e.key === 'Escape') { e.preventDefault(); zu(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Tab') { e.preventDefault(); markieren((wahl + (e.shiftKey ? items.length - 1 : 1)) % items.length); knoepfe[wahl].focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); markieren((wahl + items.length - 1) % items.length); knoepfe[wahl].focus(); }
      if (e.key === 'Enter' && wahl >= 0) { e.preventDefault(); ausfuehren(wahl); }
    };
    document.addEventListener('keydown', taste, true);
    offen = { el, taste, gedrueckt: !!gedrueckt, treffer, ausfuehren, markieren, start: Date.now() };
    AS.ton && AS.ton('auf');
    return offen;
  }
  function zu(sofort) {
    if (!offen) return; const { el, taste } = offen; offen = null;
    document.removeEventListener('keydown', taste, true);
    document.querySelectorAll('.km-quelle').forEach(x => x.classList.remove('km-quelle'));
    if (sofort || ruhig()) { el.remove(); return; }
    el.classList.add('weg'); setTimeout(() => el.remove(), 220);
  }
  AS.kreismenue = kreismenue;

  /* ---------- Aktionen je Eintrag ---------- */
  const morgen = () => Z.plusTage(Z.heute(), 1);
  function aufgabeItems(id, quelle) {
    const a = S.d.aufgaben.find(x => x.id === id); if (!a) return null;
    return { titel: a.titel, icon: 'check-square', items: [
      { icon: 'check', text: a.erledigt ? 'Wieder offen' : 'Erledigt', farbe: '#5FD39A', aktion: () => AS.mitUndo(a.erledigt ? 'Wieder offen' : 'Erledigt: ' + a.titel, () => S.aendern(d => { const x = d.aufgaben.find(y => y.id === id); x.erledigt = !x.erledigt; x.erledigtAm = x.erledigt ? Z.heute() : null; }, 'aufgaben')) },
      { icon: 'calendar-blank', text: 'Auf morgen', farbe: '#4FD1E8', aktion: () => AS.mitUndo('Auf morgen verschoben', () => S.aendern(d => { const x = d.aufgaben.find(y => y.id === id); x.faellig = morgen(); if (x.spalte === 'heute') x.spalte = 'woche'; }, 'aufgaben')) },
      { icon: 'star', text: a.wichtig ? 'Nicht mehr wichtig' : 'Wichtig', farbe: '#FFD36A', an: !!a.wichtig, aktion: () => S.aendern(d => { const x = d.aufgaben.find(y => y.id === id); x.wichtig = !x.wichtig || undefined; }, 'aufgaben') },
      { icon: 'tag', text: 'Kategorie', farbe: '#9B8CFF', aktion: () => kategorieMenue(id, quelle) },
      { icon: 'pencil-simple', text: 'Bearbeiten', farbe: '#3B8CFF', aktion: () => { if (quelle && quelle.classList.contains('ak')) { klickDurchlassen = true; quelle.click(); } else location.hash = '#/aufgaben'; } },
      { icon: 'trash', text: 'Löschen', farbe: '#FF6B6B', gefahr: true, aktion: () => AS.mitUndo('Aufgabe gelöscht', () => S.aendern(d => { d.aufgaben = d.aufgaben.filter(y => y.id !== id); }, 'aufgaben')) }
    ] };
  }
  function kategorieMenue(id, quelle) {
    const a = S.d.aufgaben.find(x => x.id === id); if (!a) return;
    const r = quelle && document.contains(quelle) ? quelle.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const kats = S.d.kategorien.slice(0, 9);
    kreismenue({ x: r.left + r.width / 2, y: r.top + r.height / 2, titel: 'Kategorie', icon: 'tag', items: kats.map(k => ({ icon: k.icon || 'tag', text: k.name, farbe: k.farbe, an: a.kat === k.id, aktion: () => S.aendern(d => { d.aufgaben.find(y => y.id === id).kat = a.kat === k.id ? null : k.id; }, 'aufgaben') })) });
  }
  function terminItems(id) {
    const t = S.d.termine.find(x => x.id === id); if (!t) return null;
    return { titel: t.titel, icon: 'calendar-blank', items: [
      { icon: 'star', text: t.wichtig ? 'Nicht mehr wichtig' : 'Wichtig', farbe: '#FFD36A', an: !!t.wichtig, aktion: () => S.aendern(d => { const x = d.termine.find(y => y.id === id); x.wichtig = !x.wichtig || undefined; }, 'termine') },
      { icon: 'caret-right', text: 'Einen Tag später', farbe: '#4FD1E8', aktion: () => AS.mitUndo('Auf ' + Z.kurz(Z.plusTage(t.datum, 1)) + ' verschoben', () => S.aendern(d => { const x = d.termine.find(y => y.id === id); x.datum = Z.plusTage(x.datum, 1); if (x.bis) x.bis = Z.plusTage(x.bis, 1); }, 'termine')) },
      { icon: 'calendar-blank', text: 'Im Kalender', farbe: '#3B8CFF', aktion: () => { location.hash = '#/kalender'; setTimeout(() => AS.kalenderZeigen && AS.kalenderZeigen({ ansicht: 'tag', datum: t.datum }), 150); } },
      { icon: 'trash', text: 'Löschen', farbe: '#FF6B6B', gefahr: true, aktion: () => AS.mitUndo('Termin gelöscht', () => S.aendern(d => { d.termine = d.termine.filter(y => y.id !== id); }, 'termine')) }
    ] };
  }
  function ideeItems(id) {
    const k = S.d.ideen.karten.find(x => x.id === id); if (!k) return null;
    return { titel: k.titel || 'Idee', icon: 'lightbulb', items: [
      { icon: 'push-pin', text: k.pin ? 'Lösen' : 'Anpinnen', farbe: '#FF6FB0', an: !!k.pin, aktion: () => S.aendern(d => { const x = d.ideen.karten.find(y => y.id === id); x.pin = !x.pin; }, 'ideen') },
      { icon: 'check-square', text: 'Zur Aufgabe machen', farbe: '#5FD39A', aktion: () => { S.aendern(d => { d.aufgaben.push({ id: S.id(), titel: k.titel || 'Idee umsetzen', spalte: 'woche', faellig: null, erledigt: false, teile: [], idee: id }); }, 'aufgaben'); AS.hinweis('Als Aufgabe angelegt'); } },
      { icon: 'trash', text: 'Löschen', farbe: '#FF6B6B', gefahr: true, aktion: () => AS.mitUndo('Idee gelöscht', () => S.aendern(d => { d.ideen.karten = d.ideen.karten.filter(y => y.id !== id); }, 'ideen')) }
    ] };
  }
  function itemsFuer(ziel) {
    if (ziel.matches('.ak[data-aid]')) return aufgabeItems(ziel.dataset.aid, ziel);
    if (ziel.matches('.af[data-id]')) return aufgabeItems(ziel.dataset.id, ziel);
    if (ziel.matches('.tm[data-tid]')) return terminItems(ziel.dataset.tid);
    if (ziel.matches('[data-karte]')) return ideeItems(ziel.dataset.karte);
    return null;
  }
  const ZIELE = '.ak[data-aid], .af[data-id], .tm[data-tid], #haupt [data-karte]';

  /* ---------- Lang drücken und Rechtsklick ---------- */
  let druck = null, schlucken = 0, klickDurchlassen = false;
  function oeffnenAuf(ziel, x, y, gedrueckt) {
    if (document.querySelector('.bearbeiten') && ziel.closest('.bearbeiten')) return false;
    const m = itemsFuer(ziel); if (!m) return false;
    ziel.classList.add('km-quelle'); haptik(14);
    kreismenue({ x, y, ...m, gedrueckt });
    return true;
  }
  document.addEventListener('pointerdown', e => {
    if (offen || e.button > 0) return;
    const ziel = e.target.closest(ZIELE); if (!ziel || e.target.closest('input,textarea,select,.cb,[data-a="haken"],[data-aktion="abhaken"],[data-aktion="termin-weg"]')) return;
    druck = { ziel, x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(() => { if (!druck) return; const d = druck; druck = null; if (oeffnenAuf(d.ziel, d.x, d.y, true)) schlucken = Date.now(); }, 480) };
  }, true);
  document.addEventListener('pointermove', e => {
    if (druck && e.pointerId === druck.id && Math.hypot(e.clientX - druck.x, e.clientY - druck.y) > 9) { clearTimeout(druck.t); druck = null; }
    if (offen && offen.gedrueckt) offen.markieren(offen.treffer(e.clientX, e.clientY));
  }, true);
  document.addEventListener('pointerup', e => {
    if (druck) { clearTimeout(druck.t); druck = null; }
    if (offen && offen.gedrueckt) {
      offen.gedrueckt = false;
      const i = offen.treffer(e.clientX, e.clientY);
      if (i >= 0 && Date.now() - offen.start > 150) { e.preventDefault(); offen.ausfuehren(i); }
    }
  }, true);
  document.addEventListener('pointercancel', () => { if (druck) { clearTimeout(druck.t); druck = null; } }, true);
  // Den Klick nach dem langen Drücken nicht an die Karte weitergeben
  document.addEventListener('click', e => {
    if (klickDurchlassen) { klickDurchlassen = false; return; }
    if (schlucken && Date.now() - schlucken < 900 && e.target.closest(ZIELE)) { e.preventDefault(); e.stopPropagation(); schlucken = 0; }
  }, true);
  document.addEventListener('contextmenu', e => {
    const ziel = e.target.closest(ZIELE); if (!ziel || e.target.closest('input,textarea')) return;
    if (oeffnenAuf(ziel, e.clientX, e.clientY, false)) e.preventDefault();
  });
  // Lange gedrückt auf dem Handy: kein Text markieren, kein Systemmenü
  document.addEventListener('selectstart', e => { if (druck) e.preventDefault(); });

  /* ---------- 31: Plus-Knopf fächert sich auf ---------- */
  function plusMenue(knopf) {
    const r = knopf.getBoundingClientRect();
    kreismenue({ x: r.left + r.width / 2, y: r.top + r.height / 2, titel: 'Neu', icon: 'plus', items: [
      { icon: 'calendar-blank', text: 'Termin', farbe: '#3B8CFF', aktion: () => AS.terminNeu ? AS.terminNeu() : AS.eingabeAuf('termin') },
      { icon: 'check-square', text: 'Aufgabe', farbe: '#5FD39A', aktion: () => AS.eingabeAuf('aufgabe') },
      { icon: 'basket', text: 'Einkauf', farbe: '#FFB36B', aktion: () => AS.eingabeAuf('einkauf') },
      { icon: 'lightbulb', text: 'Idee', farbe: '#FFD36A', aktion: () => { location.hash = '#/ideen'; setTimeout(() => { const i = document.getElementById('i-neu'); if (i) i.focus(); }, 400); } },
      { icon: 'drop', text: 'Wasser +0,25 l', farbe: '#4FD1E8', aktion: () => { const t = Z.heute(); let v = 0; S.aendern(d => { const j = d.journal[t] = d.journal[t] || {}; j.liter = j.liter || {}; v = Math.round(((+j.liter.wasser || 0) + .25) * 100) / 100; j.liter.wasser = v; }, 'journal'); AS.hinweis('Wasser heute: ' + (AS.literText ? AS.literText(v) : v + ' l')); } },
      { icon: 'magnifying-glass', text: 'Eintragen oder suchen', farbe: '#9B8CFF', aktion: () => AS.eingabeAuf() }
    ] });
  }
  AS.plusMenue = plusMenue;
  document.addEventListener('click', e => { const k = e.target.closest && e.target.closest('.ea-knopf'); if (!k) return; e.stopPropagation(); e.preventDefault(); offen ? zu() : plusMenue(k); }, true);
})();
