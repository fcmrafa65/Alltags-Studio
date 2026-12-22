/* Neue Widgets für Heute: Tagesablauf mit Jetzt-Linie (57), Nächste Tage als 3D-Karussell (47),
   Woche in 3D (60), Fotostapel (55) und die Wetter-Szene (37). */
(function () {
  const S = AS.store, Z = AS.zeit, W = AS.WIDGETS;
  if (!W) return;
  const ruhig = () => S.d.einstellungen.wenigBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minuten = hm => { if (!hm) return null; const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const plusMin = (hm, n) => { const t = Math.min(1439, minuten(hm) + n); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

  /* Alle Termine eines Tages (eigene, Ausbildung, Sport, Projekte, Geburtstage) */
  AS.termineAm = AS.termineAm || function (iso) {
    const extra = (AS.ausbildungTermine ? AS.ausbildungTermine(iso) : []).concat(AS.weitereTermine ? AS.weitereTermine(iso) : []).concat(AS.projektTermine ? AS.projektTermine(iso) : []).concat(AS.geburtstagTermine ? AS.geburtstagTermine(iso) : []).concat(AS.wiederholTermine ? AS.wiederholTermine(iso) : []);
    return S.d.termine.filter(t => t.datum === iso || (t.bis && t.datum < iso && iso <= t.bis)).concat(extra.filter(t => !String(t.id).startsWith('v-b-')))
      .sort((a, b) => (a.start ? minuten(a.start) : -1) - (b.start ? minuten(b.start) : -1));
  };
  const aufgabenAm = iso => S.d.aufgaben.filter(a => !a.erledigt && a.faellig === iso);
  const tagOeffnen = iso => { location.hash = '#/kalender'; setTimeout(() => AS.kalenderZeigen && AS.kalenderZeigen({ ansicht: 'tag', datum: iso }), 120); };

  /* ---------- 57: Tagesablauf mit Jetzt-Linie ---------- */
  function wZeitleiste() {
    const heute = Z.heute(), alle = AS.termineAm(heute), mitZeit = alle.filter(t => t.start), ganz = alle.filter(t => !t.start);
    const jetzt = new Date(), jm = jetzt.getHours() * 60 + jetzt.getMinutes();
    const von = Math.min(7 * 60, ...mitZeit.map(t => minuten(t.start)), jm - 60) , bis = Math.max(22 * 60, ...mitZeit.map(t => minuten(t.ende || plusMin(t.start, 60))), jm + 60);
    const a = Math.max(0, Math.floor(von / 60) * 60), b = Math.min(1440, Math.ceil(bis / 60) * 60), spanne = b - a, x = m => ((m - a) / spanne * 100).toFixed(3);
    // Überschneidungen auf Spuren verteilen
    const spuren = [];
    const bloecke = mitZeit.map(t => { const s = minuten(t.start), e = Math.max(s + 20, minuten(t.ende || plusMin(t.start, 60))); let sp = spuren.findIndex(endeSp => endeSp <= s); if (sp < 0) { sp = spuren.length; spuren.push(0); } spuren[sp] = e; return { t, s, e, sp }; });
    const nSp = Math.max(1, Math.min(3, spuren.length));
    const stunden = []; for (let h = a / 60; h <= b / 60; h++) stunden.push(`<i class="zl-h" style="left:${x(h * 60)}%"><span>${String(h % 24).padStart(2, '0')}</span></i>`);
    const tm = bloecke.map(({ t, s, e, sp }) => { const k = S.kat(t.kat); return `<button class="zl-t ${e <= jm ? 'vorbei' : ''} ${s <= jm && jm < e ? 'laeuft' : ''} ${t.wichtig ? 'wichtig' : ''}" style="left:${x(s)}%;width:${(x(e) - x(s)).toFixed(3)}%;--k:${k.farbe};--sp:${Math.min(sp, nSp - 1)};--nsp:${nSp}" data-zl-tag="${heute}" title="${AS.esc(t.titel)} · ${t.start}${t.ende ? ' bis ' + t.ende : ''}"><b>${AS.esc(t.titel)}</b><small>${t.start}</small></button>`; }).join('');
    // v0.38: Erinnerungen mit Uhrzeit als kleine Glocken auf der Zeitleiste
    const er = (S.d.erinnerungen || []).filter(e => !e.erledigt && e.faellig === heute && e.zeit && minuten(e.zeit) >= a && minuten(e.zeit) <= b);
    const glocken = er.map(e => `<button class="zl-er ${minuten(e.zeit) <= jm ? 'vorbei' : ''}" style="left:${x(minuten(e.zeit))}%" data-zl-er="${e.id}" title="${e.zeit} · ${AS.esc(e.titel)}" aria-label="Erinnerung ${e.zeit}: ${AS.esc(e.titel)}">${AS.i('bell')}<span>${AS.esc(e.titel)}</span></button>`).join('');
    // v0.40: Arbeits- oder Schulzeit als ruhiges Band im Hintergrund
    const at = AS.arbeitsTag && AS.arbeitsTag(heute), band = at && at.von && at.bis && (at.art === 'amt' || at.art === 'schule') ? `<div class="zl-band zl-band-${at.art}" style="left:${x(Math.max(a, minuten(at.von)))}%;width:${(x(Math.min(b, minuten(at.bis))) - x(Math.max(a, minuten(at.von)))).toFixed(3)}%"><span>${at.art === 'schule' ? 'Schule' : 'Amt'} ${at.von}–${at.bis}</span></div>` : '';
    const hm = Z.jetztHM();
    // v0.47: statt leerer Fläche sagen, was als Nächstes kommt oder wie lange frei ist
    const kommend = bloecke.filter(x => x.s > jm).sort((p, q) => p.s - q.s)[0], laeuft = bloecke.find(x => x.s <= jm && jm < x.e);
    const dauer = m => m < 60 ? m + ' Min' : Math.floor(m / 60) + ' Std' + (m % 60 >= 10 ? ' ' + (m % 60) + ' Min' : '');
    let hinweis = '';
    if (laeuft) hinweis = `<span class="zl-hw-k" style="--k:${S.kat(laeuft.t.kat).farbe}"></span><span><b>${AS.esc(laeuft.t.titel)}</b> läuft noch ${dauer(laeuft.e - jm)}</span>`;
    else if (kommend) hinweis = `<span class="zl-hw-k" style="--k:${S.kat(kommend.t.kat).farbe}"></span><span>Frei bis ${kommend.t.start}, dann <b>${AS.esc(kommend.t.titel)}</b></span><em>in ${dauer(kommend.s - jm)}</em>`;
    else {
      let naechst = null;
      for (let i = 1; i <= 14 && !naechst; i++) { const iso = Z.plusTage(heute, i), t = AS.termineAm(iso).filter(x => x.start).sort((p, q) => minuten(p.start) - minuten(q.start))[0]; if (t) naechst = { iso, t, i }; }
      const wann = n => n.i === 1 ? 'Morgen' : n.i === 2 ? 'Übermorgen' : Z.kurz(n.iso);
      hinweis = `<span class="zl-hw-k frei"></span><span><b>Rest des Tages frei</b>${naechst ? ` · ${wann(naechst)} ${naechst.t.start} ${AS.esc(naechst.t.titel)}` : ''}</span>${naechst ? `<button class="zl-hw-los" data-zl-tag="${naechst.iso}" aria-label="Tag öffnen">${AS.i('arrow-right')}</button>` : ''}`;
    }
    return `<h3>${AS.i('clock')}Tagesablauf<span class="mini" data-zl-uhr>jetzt ${hm}</span></h3>
      ${ganz.length ? `<div class="zl-ganz">${ganz.slice(0, 4).map(t => `<span class="kat-chip" style="--k:${S.kat(t.kat).farbe}">${AS.esc(t.titel)}</span>`).join('')}</div>` : ''}
      <div class="zl" data-zl data-a="${a}" data-b="${b}" data-kein-lang><div class="zl-spur">
        <div class="zl-vorbei" style="width:${Math.max(0, Math.min(100, x(jm)))}%"></div>${band}${stunden.join('')}
        <div class="zl-bahn">${tm}</div>${glocken ? `<div class="zl-glocken">${glocken}</div>` : ''}
        <div class="zl-jetzt" style="left:${Math.max(0, Math.min(100, x(jm)))}%"><b>${hm}</b></div></div></div>
      <div class="zl-hw">${hinweis}</div>`;
  }
  document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-zl-er]'); if (!g) return; e.stopPropagation(); AS.ton && AS.ton('klick'); if (AS.erinnerungAktion) AS.erinnerungAktion(g.dataset.zlEr, 'frage'); }, true);
  // Jetzt-Linie wandert jede halbe Minute, und der Ablauf scrollt beim Öffnen zur aktuellen Zeit
  function zlAktualisieren(erst) {
    document.querySelectorAll('[data-zl]').forEach(z => {
      const a = +z.dataset.a, b = +z.dataset.b, d = new Date(), jm = d.getHours() * 60 + d.getMinutes(), p = Math.max(0, Math.min(100, (jm - a) / (b - a) * 100));
      const l = z.querySelector('.zl-jetzt'); if (l) { l.style.left = p + '%'; l.querySelector('b').textContent = Z.jetztHM(); }
      const v = z.querySelector('.zl-vorbei'); if (v) v.style.width = p + '%';
      const u = z.closest('.wg') && z.closest('.wg').querySelector('[data-zl-uhr]'); if (u) u.textContent = 'jetzt ' + Z.jetztHM();
      z.querySelectorAll('.zl-t').forEach(t => { const s = parseFloat(t.style.left), w = parseFloat(t.style.width); t.classList.toggle('vorbei', s + w <= p); t.classList.toggle('laeuft', s <= p && p < s + w); });
      if (erst || !z.dataset.gescrollt) { z.dataset.gescrollt = '1'; const spur = z.firstElementChild; if (spur.scrollWidth > z.clientWidth + 4) z.scrollLeft = Math.max(0, spur.scrollWidth * p / 100 - z.clientWidth * .35); }
    });
  }
  setInterval(() => zlAktualisieren(false), 30000);
  new MutationObserver(() => { if (document.querySelector('[data-zl]:not([data-gescrollt])')) requestAnimationFrame(() => zlAktualisieren(false)); }).observe(document.getElementById('haupt') || document.body, { childList: true, subtree: true });

  /* ---------- 47: Nächste Tage als 3D-Karussell ---------- */
  let kIndex = 0;
  function wTage() {
    const heute = Z.heute(), tage = [...Array(7)].map((_, i) => Z.plusTage(heute, i));
    const karten = tage.map((iso, i) => {
      const d = Z.datum(iso), t = AS.termineAm(iso), a = aufgabenAm(iso), lb = AS.tagLabel ? AS.tagLabel(iso) : null;
      return `<div class="ks-k ${i === 0 ? 'heute' : ''}" data-ks="${i}" data-iso="${iso}">
        <div class="ks-kopf"><span class="ks-wt">${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : Z.TAGE[d.getDay()]}</span><b class="ks-dat">${d.getDate()}.${d.getMonth() + 1}.</b></div>
        ${lb ? `<span class="tl tl-${lb.art}">${AS.esc(lb.text)}</span>` : ''}
        <div class="ks-liste">${t.slice(0, 3).map(x => `<div class="ks-t" style="--k:${S.kat(x.kat).farbe}"><i></i><span>${x.start || 'ganzt.'}</span><b>${AS.esc(x.titel)}</b></div>`).join('') || '<div class="ks-frei">Noch frei</div>'}${t.length > 3 ? `<div class="mini">+${t.length - 3} weitere</div>` : ''}</div>
        ${a.length ? `<div class="ks-auf">${AS.i('check-square')}${a.length} Aufgabe${a.length > 1 ? 'n' : ''} fällig</div>` : ''}</div>`;
    }).join('');
    return `<h3>${AS.i('calendar-blank')}Nächste Tage<span class="ks-pfeile"><button class="rund" data-ks-pfeil="-1" aria-label="Zurück">${AS.i('caret-left')}</button><button class="rund" data-ks-pfeil="1" aria-label="Weiter">${AS.i('caret-right')}</button></span></h3>
      <div class="ks" data-ks-buehne data-kein-lang tabindex="0" aria-label="Nächste 7 Tage, mit Pfeiltasten blättern">${karten}</div>`;
  }
  function ksStellen(b, p, ohneAnim) {
    const n = b.children.length;
    [...b.children].forEach((k, i) => {
      const o = i - p, ao = Math.abs(o);
      k.style.transition = ohneAnim ? 'none' : '';
      k.style.transform = `translateX(calc(-50% + ${o * 58}%)) translateZ(${-ao * 110}px) rotateY(${Math.max(-60, Math.min(60, -o * 34))}deg) scale(${1 - Math.min(ao, 3) * .06})`;
      k.style.opacity = ao > 2.6 ? 0 : (1 - ao * .22).toFixed(2);
      k.style.zIndex = 50 - Math.round(ao * 10);
      k.classList.toggle('mitte', Math.round(p) === i);
      k.setAttribute('aria-hidden', Math.round(p) !== i);
    });
    b.dataset.p = p; b.dataset.n = n;
  }
  function ksAlle() { document.querySelectorAll('[data-ks-buehne]').forEach(b => { if (!b.dataset.p) ksStellen(b, Math.min(kIndex, b.children.length - 1), true); }); }
  function ksGehe(b, ziel) { const n = b.children.length; kIndex = Math.max(0, Math.min(n - 1, Math.round(ziel))); ksStellen(b, kIndex); AS.ton && AS.ton('klick'); }
  let ksZug = null;
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('[data-ks-buehne]'); if (!b || e.button > 0) return;
    ksZug = { b, x: e.clientX, p: +b.dataset.p || 0, weg: 0, id: e.pointerId, ziel: e.target.closest('[data-ks]') };
  });
  document.addEventListener('pointermove', e => {
    if (!ksZug || e.pointerId !== ksZug.id) return;
    const dx = e.clientX - ksZug.x; ksZug.weg = Math.max(ksZug.weg, Math.abs(dx));
    if (ksZug.weg < 6) return;
    if (!ksZug.fang) { ksZug.fang = true; try { ksZug.b.setPointerCapture(e.pointerId); } catch (x) { } }
    const breite = ksZug.b.clientWidth * .5, n = ksZug.b.children.length;
    let p = ksZug.p - dx / breite;
    if (p < 0) p = AS.gummi(p * breite, 90) / breite; if (p > n - 1) p = n - 1 + AS.gummi((p - n + 1) * breite, 90) / breite;
    ksStellen(ksZug.b, p, true);
  });
  const ksEnde = e => {
    if (!ksZug) return; const z = ksZug; ksZug = null;
    if (z.weg < 6) { if (z.ziel) { const i = +z.ziel.dataset.ks; if (i === Math.round(+z.b.dataset.p)) tagOeffnen(z.ziel.dataset.iso); else ksGehe(z.b, i); } return; }
    ksGehe(z.b, +z.b.dataset.p);
  };
  document.addEventListener('pointerup', ksEnde); document.addEventListener('pointercancel', ksEnde);
  document.addEventListener('click', e => { const p = e.target.closest && e.target.closest('[data-ks-pfeil]'); if (!p) return; const b = p.closest('.wg').querySelector('[data-ks-buehne]'); ksGehe(b, (+b.dataset.p || 0) + +p.dataset.ksPfeil); });
  document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('[data-ks-buehne]'); if (!b) return; if (e.key === 'ArrowRight') { e.preventDefault(); ksGehe(b, +b.dataset.p + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); ksGehe(b, +b.dataset.p - 1); } if (e.key === 'Enter') tagOeffnen(b.children[Math.round(+b.dataset.p)].dataset.iso); });
  document.addEventListener('keydown', e => { const b = e.target.closest && e.target.closest('[data-w3]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tagOeffnen(b.dataset.w3); } });
  document.addEventListener('wheel', e => { const b = e.target.closest && e.target.closest('[data-ks-buehne]'); if (!b || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; e.preventDefault(); clearTimeout(b._rad); b._rad = setTimeout(() => ksGehe(b, +b.dataset.p + Math.sign(e.deltaX)), 40); }, { passive: false });

  /* ---------- 60: Woche in 3D ---------- */
  function wWoche3d() {
    const heute = Z.heute(), d0 = Z.datum(heute), mo = Z.plusTage(heute, -((d0.getDay() + 6) % 7)), tage = [...Array(7)].map((_, i) => Z.plusTage(mo, i));
    const daten = tage.map(iso => { const t = AS.termineAm(iso), a = aufgabenAm(iso), w = t.length + a.length * .5, k = t[0] ? S.kat(t[0].kat).farbe : 'var(--akzent)'; return { iso, t, a, w, k }; });
    const max = Math.max(2, ...daten.map(x => x.w));
    const bloecke = daten.map((x, i) => { const h = Math.round(6 + x.w / max * 64), d = Z.datum(x.iso); return `<div role="button" tabindex="0" class="w3-b ${x.iso === heute ? 'heute' : ''} ${x.iso < heute ? 'vorbei' : ''}" style="--h:${h}px;--k:${x.iso < heute ? `color-mix(in srgb,${x.k} 30%,#4a5468)` : x.k};--i:${i}" data-w3="${x.iso}" aria-label="${Z.TAGE[d.getDay()]}: ${x.t.length} Termine, ${x.a.length} Aufgaben">
        <i class="w3-oben"><span>${x.t.length || ''}</span></i><i class="w3-f w3-vorne"></i><i class="w3-f w3-hinten"></i><i class="w3-f w3-rechts"></i><i class="w3-f w3-links"></i><em class="w3-tag">${KURZ[d.getDay()]}</em></div>`; }).join('');
    const summe = daten.reduce((s, x) => s + x.t.length, 0);
    return `<h3>${AS.i('squares-four')}Woche in 3D<span class="mini">${summe} Termin${summe === 1 ? '' : 'e'}</span></h3>
      <div class="w3" data-kein-lang><div class="w3-boden">${bloecke}</div></div><div class="w3-info mini" data-w3-info>Höhe zeigt, wie voll der Tag ist</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-w3]'); if (b) tagOeffnen(b.dataset.w3); const z = e.target.closest && e.target.closest('[data-zl-tag]'); if (z) tagOeffnen(z.dataset.zlTag); });
  document.addEventListener('pointerover', e => {
    const b = e.target.closest && e.target.closest('[data-w3]'); if (!b) return; const info = b.closest('.wg').querySelector('[data-w3-info]'); if (!info) return;
    const iso = b.dataset.w3, t = AS.termineAm(iso), a = aufgabenAm(iso), d = Z.datum(iso);
    info.textContent = `${Z.TAGE[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.: ${t.length ? t.slice(0, 2).map(x => (x.start ? x.start + ' ' : '') + x.titel).join(', ') + (t.length > 2 ? ' …' : '') : 'keine Termine'}${a.length ? ` · ${a.length} Aufgabe${a.length > 1 ? 'n' : ''}` : ''}`;
  });

  /* ---------- 55: Fotostapel ---------- */
  function fotos() { return S.d.ideen.karten.filter(k => k.typ === 'bild' && k.bild).map(k => ({ k, url: AS.dateien.bild(k.bild) })).filter(x => x.url); }
  let fStart = 0;
  function wFotos() {
    const l = fotos();
    if (!l.length) return `<h3>${AS.i('image')}Fotos</h3><div class="leer">${AS.i('image')}Bilder aus deinen Ideen landen hier als Stapel.<button class="btn klein" data-geh="ideen">${AS.i('lightbulb')}Zu den Ideen</button></div>`;
    const n = Math.min(5, l.length), stapel = [...Array(n)].map((_, i) => l[(fStart + i) % l.length]);
    return `<h3>${AS.i('image')}Fotos<span class="mini">${l.length} Bild${l.length === 1 ? '' : 'er'}</span></h3>
      <div class="fs" data-fs data-kein-lang>${stapel.map((x, i) => { const r = [-4, 5, -8, 7, -2][(i + fStart) % 5]; return `<figure class="fs-k" style="--i:${i};--r:${r}deg;z-index:${10 - i}" data-fs-k="${x.k.id}"><img src="${x.url}" alt="" draggable="false"><figcaption>${AS.esc(x.k.titel || '')}</figcaption></figure>`; }).reverse().join('')}</div>
      <p class="mini fs-tipp">Oberstes Foto wegschieben oder antippen</p>`;
  }
  let fsZug = null;
  document.addEventListener('pointerdown', e => {
    const k = e.target.closest && e.target.closest('.fs-k'); if (!k || k.style.getPropertyValue('--i') !== '0' || e.button > 0) return;
    fsZug = { k, x: e.clientX, y: e.clientY, id: e.pointerId }; k.setPointerCapture(e.pointerId); k.classList.add('zieht');
  });
  document.addEventListener('pointermove', e => { if (!fsZug || e.pointerId !== fsZug.id) return; const dx = e.clientX - fsZug.x, dy = e.clientY - fsZug.y; fsZug.dx = dx; fsZug.dy = dy; fsZug.k.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 12}deg)`; });
  const fsEnde = () => {
    if (!fsZug) return; const { k, dx = 0, dy = 0 } = fsZug; fsZug = null; k.classList.remove('zieht');
    const weg = Math.hypot(dx, dy) > 70 || Math.hypot(dx, dy) < 5;
    if (!weg) { k.style.transform = ''; return; }
    const l = fotos(); if (l.length < 2) { k.style.transform = ''; return; }
    const sx = dx || 1, dauer = ruhig() ? 1 : 420;
    const a = k.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${dx / 12}deg)` }, { transform: `translate(${Math.sign(sx) * 260}px,${dy - 30}px) rotate(${Math.sign(sx) * 28}deg)`, opacity: 0 }], { duration: dauer, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
    k.closest('.fs').querySelectorAll('.fs-k').forEach(x => { const i = +x.style.getPropertyValue('--i'); if (i > 0) x.style.setProperty('--i', i - 1); });
    a.onfinish = () => { fStart = (fStart + 1) % l.length; const wg = k.closest('.wg'); if (wg) { const neu = document.createElement('div'); neu.innerHTML = wFotos(); wg.querySelector('.fs').replaceWith(neu.querySelector('.fs')); } };
    AS.ton && AS.ton('klick');
  };
  document.addEventListener('pointerup', fsEnde); document.addEventListener('pointercancel', fsEnde);
  document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('.wg [data-geh="ideen"]'); if (g) location.hash = '#/ideen'; });

  /* ---------- 37: Wetter-Szene ---------- */
  AS.wetterSzene = function (code) {
    const art = code <= 1 ? 'klar' : code === 2 ? 'teils' : code === 3 ? 'wolken' : code === 45 || code === 48 ? 'nebel' : code >= 95 ? 'gewitter' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'schnee' : 'regen';
    const h = new Date().getHours(), nacht = h < 7 || h >= 17;
    const zufall = (i, s) => ((i * 9301 + s * 49297) % 233280) / 233280;
    let inhalt = '';
    if (art === 'klar' || art === 'teils') inhalt += nacht ? `<i class="ws-mond"></i>${[...Array(14)].map((_, i) => `<i class="ws-stern" style="left:${(zufall(i, 1) * 100).toFixed(1)}%;top:${(zufall(i, 2) * 60).toFixed(1)}%;animation-delay:${(zufall(i, 3) * 3).toFixed(2)}s"></i>`).join('')}` : `<i class="ws-sonne"><b></b></i>`;
    if (art !== 'klar') inhalt += [...Array(art === 'teils' ? 2 : 3)].map((_, i) => `<i class="ws-wolke ${art === 'gewitter' || art === 'regen' ? 'dunkel' : ''}" style="top:${34 + i * 18}%;animation-duration:${38 + i * 14}s;animation-delay:-${i * 11}s;--s:${1 - i * .15}"></i>`).join('');
    if (art === 'regen' || art === 'gewitter') inhalt += [...Array(26)].map((_, i) => `<i class="ws-tropfen" style="left:${(zufall(i, 4) * 100).toFixed(1)}%;animation-delay:${(zufall(i, 5) * 1.2).toFixed(2)}s;animation-duration:${(.55 + zufall(i, 6) * .35).toFixed(2)}s"></i>`).join('');
    if (art === 'schnee') inhalt += [...Array(22)].map((_, i) => `<i class="ws-flocke" style="left:${(zufall(i, 7) * 100).toFixed(1)}%;animation-delay:${(zufall(i, 8) * 6).toFixed(2)}s;animation-duration:${(5 + zufall(i, 9) * 4).toFixed(2)}s;--g:${(2 + zufall(i, 10) * 3).toFixed(1)}px"></i>`).join('');
    if (art === 'gewitter') inhalt += '<i class="ws-blitz"></i>';
    if (art === 'nebel') inhalt += [...Array(3)].map((_, i) => `<i class="ws-nebel" style="top:${30 + i * 20}%;animation-delay:-${i * 4}s"></i>`).join('');
    return `<div class="ws ws-${art} ${nacht ? 'nacht' : 'tag'}" aria-hidden="true">${inhalt}</div>`;
  };

  /* ---------- Anmelden ---------- */
  W.zeitleiste = { name: 'Tagesablauf', icon: 'clock', w: 4, h: 1, render: wZeitleiste };
  W.tage = { name: 'Nächste Tage', icon: 'calendar-blank', w: 4, h: 1, render: wTage };
  W.woche3d = { name: 'Woche in 3D', icon: 'squares-four', w: 2, h: 1, render: wWoche3d };
  W.fotos = { name: 'Fotos', icon: 'image', w: 1, h: 2, render: wFotos };
  new MutationObserver(() => requestAnimationFrame(ksAlle)).observe(document.getElementById('haupt') || document.body, { childList: true, subtree: true });

  // Einmalig: die neuen Widgets auf die Startseite legen (lassen sich unter „Bearbeiten“ wieder entfernen)
  if (!S.d.einstellungen.widgetsV21) S.aendern(d => {
    d.einstellungen.widgetsV21 = true;
    for (const g of ['pc', 'tablet', 'handy']) {
      const l = d.widgets[g] = d.widgets[g] || [];
      if (!l.includes('zeitleiste')) l.unshift('zeitleiste');
      if (!l.includes('tage')) l.push('tage');
      if (g !== 'handy' && !l.includes('woche3d')) l.push('woche3d');
    }
  }, 'still');
})();
