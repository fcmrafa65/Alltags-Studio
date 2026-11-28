/* Seite: Ausbildung
   Zeitstrahl über die ganze Ausbildung · Amt mit 3D-Stationen-Rad, Dokumenten und Notizen ·
   Berufsschule mit Blockwochen, Stundenplan, Noten mit Gewichtung, Prüfungen (auch im Kalender) */
(function () {
  const S = AS.store, Z = AS.zeit;
  const FARBEN = ['#9B8CFF', '#3B8CFF', '#5FD39A', '#FF9B6A', '#4FD1E8', '#FFD36A', '#FF6FB0', '#9BE07A', '#FF6B6B', '#C08A5B'];
  const TAGE = [['mo', 'Mo'], ['di', 'Di'], ['mi', 'Mi'], ['do', 'Do'], ['fr', 'Fr']];
  const DATEI_KEY = 'alltags-studio-dateien', MAX_DATEI = 1.5 * 1024 * 1024;
  const WEICH = 'cubic-bezier(.3,.8,.2,1)', FEDER = 'cubic-bezier(.2,.9,.25,1.12)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const st = { tab: 'amt', main: null, rad: 0, radZiel: 0, radLauf: null };
  const A = () => S.d.ausbildung;
  const aendern = (fn, b = 'ausbildung-still') => S.aendern(d => fn(d.ausbildung), b);
  const f1 = v => v.toFixed(1).replace('.', ',');
  const fd = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }) : '[Datum]';

  /* ---------- Dateien (vorerst im Gerät, später Supabase Storage) ---------- */
  function dateienLesen() { try { return JSON.parse(localStorage.getItem(DATEI_KEY) || '{}'); } catch (e) { return {}; } }
  function dateiSpeichern(id, url) { const d = dateienLesen(); d[id] = url; try { localStorage.setItem(DATEI_KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function dateiLoeschen(id) { const d = dateienLesen(); delete d[id]; try { localStorage.setItem(DATEI_KEY, JSON.stringify(d)); } catch (e) { } }
  const dateiIcon = t => /pdf/.test(t) ? 'file-pdf' : /image/.test(t) ? 'image' : /word|doc/.test(t) ? 'file-doc' : /text/.test(t) ? 'file-text' : 'file';

  /* ---------- Stationen ---------- */
  function sortiert() { return [...A().stationen].sort((a, b) => (a.von || '9999').localeCompare(b.von || '9999')); }
  function aktuelleIndex(liste) {
    const h = Z.heute(); let i = liste.findIndex(s => s.von && s.von <= h && (!s.bis || s.bis >= h));
    if (i < 0) i = liste.findIndex(s => s.von && s.von > h);
    return i < 0 ? 0 : i;
  }

  /* ---------- Kopf und Zeitstrahl ---------- */
  function kopf() {
    return `<header class="kopf"><h1 class="disp" id="kopf-titel">Ausbildung</h1><div class="datum">${AS.esc(A().beruf)}${jahr()}</div>
      <div class="rechts"><div class="umsch glas" id="au-umsch"><button class="${st.tab === 'amt' ? 'an' : ''}" data-tab="amt">${AS.i('buildings')}&nbsp;Amt</button><button class="${st.tab === 'schule' ? 'an' : ''}" data-tab="schule">${AS.i('graduation-cap')}&nbsp;Berufsschule</button></div>
      <button class="btn" data-a="daten">${AS.i('pencil-simple')}Daten</button></div></header>`;
  }
  function jahr() { const a = A(); if (!a.start) return ''; const j = Math.floor(Math.max(0, Z.tageBis(a.start) * -1) / 365) + 1; return ' · ' + Math.min(j, 3) + '. Jahr'; }
  function zeitstrahl() {
    const a = A(), h = Z.heute();
    if (!a.start || !a.ende) return `<section class="glas zst leer-z"><b>Deine Ausbildung auf einen Blick</b><span class="mini">Trag Beginn und Ende ein, dann zeige ich dir hier den Zeitstrahl mit Stationen, Schulblöcken und Prüfungen.</span><button class="btn klein" data-a="daten">${AS.i('pencil-simple')}Daten eintragen</button></section>`;
    const s0 = Z.datum(a.start), s1 = Z.datum(a.ende), ges = s1 - s0;
    const pos = iso => Math.max(0, Math.min(100, (Z.datum(iso) - s0) / ges * 100));
    const jetzt = pos(h), monate = Math.max(0, Math.round((s1 - Z.datum(h)) / 2.63e9));
    const sta = sortiert().filter(s => s.von).map(s => `<div class="zs-seg ${s.von <= h && (!s.bis || s.bis >= h) ? 'akt' : ''}" style="left:${pos(s.von)}%;width:${Math.max(1.5, pos(s.bis || a.ende) - pos(s.von))}%" title="${AS.esc(s.name)}"><span>${AS.esc(s.name)}</span></div>`).join('');
    const bl = A().bloecke.filter(b => b.von).map(b => `<i class="zs-blk" style="left:${pos(b.von)}%;width:${Math.max(.8, pos(b.bis || b.von) - pos(b.von))}%" title="${AS.esc(b.name)}"></i>`).join('');
    const ms = [[a.zwischen, 'Zwischenprüfung', 'exam'], [a.abschluss, 'Abschluss', 'flag'], ...A().pruefungen.filter(p => p.datum >= a.start && p.datum <= a.ende && !/zwischen|abschluss/i.test(p.titel)).slice(0, 0)].filter(x => x[0])
      .map(([d, n, ic], i) => `<div class="zs-ms" style="left:${pos(d)}%;--v:${i}">${AS.i(ic)}<span>${n}<br><b>${fd(d)}</b></span></div>`).join('');
    return `<section class="glas zst"><div class="zst-k"><b>Deine Ausbildung</b><span class="mini">Start ${fd(a.start)} · Ende ${fd(a.ende)} · noch ${monate} Monat${monate === 1 ? '' : 'e'}</span><span class="disp zst-p" data-zahl="${Math.round(jetzt)}">${Math.round(jetzt)} %</span></div>
      <div class="zs"><div class="zs-bahn"></div><div class="zs-voll" style="--w:${jetzt}%"></div>${sta}${bl}${ms}
      ${h >= a.start && h <= a.ende ? `<div class="zs-du" style="left:${jetzt}%"><span>Du bist hier</span></div>` : ''}</div>
      <div class="legende"><span><i style="background:#3B8CFF"></i>Stationen im Amt</span><span><i style="background:#9B8CFF"></i>Berufsschul-Blöcke</span><span><i style="background:#FFD36A"></i>Prüfungen</span></div></section>`;
  }

  /* ---------- Amt ---------- */
  function karteStation(s, i) {
    const h = Z.heute(), akt = s.von && s.von <= h && (!s.bis || s.bis >= h);
    return `<button class="rk" data-rad="${i}" aria-label="${AS.esc(s.name)}"><div class="rk-l"><span class="mini">${s.von ? fd(s.von) : '[Datum]'} bis ${s.bis ? fd(s.bis) : '[Datum]'}</span><b class="disp">${AS.esc(s.name)}</b><span class="mini">${AS.esc(s.bereich || '')}</span>${akt ? '<span class="rk-akt">aktuell</span>' : ''}</div>
      <div class="vk"><span class="vav">${AS.i('user')}</span><div><b>${AS.esc(s.person || '[Name]')}</b><span class="mini">${AS.esc(s.rolle || 'Ansprechperson')}</span><div class="vki">${s.telefon ? `<span>${AS.i('phone')}${AS.esc(s.telefon)}</span>` : ''}${s.mail ? `<span>${AS.i('envelope-simple')}${AS.esc(s.mail)}</span>` : ''}</div></div></div></button>`;
  }
  function amt() {
    const liste = sortiert();
    if (!liste.length) return `<div class="au-amt"><section class="glas rad-box leer-rad">${AS.i('buildings')}<h2 class="disp">Noch keine Stationen</h2><p class="mini">Leg deine Stationen im Amt an. Sie erscheinen hier als Rad mit Visitenkarten und im Zeitstrahl.</p><button class="btn voll" data-a="station-neu">${AS.i('plus')}Erste Station</button></section></div>`;
    const s = liste[Math.round(st.radZiel)] || liste[0];
    return `<div class="au-amt"><section class="glas rad-box"><h3>${AS.i('buildings')}Stationen<span class="mini">wischen oder Mausrad</span><button class="rund" data-a="station-neu" title="Station hinzufügen">${AS.i('plus')}</button></h3>
      <div class="rad" id="rad">${liste.map(karteStation).join('')}</div></section>
      <div class="au-seite" id="au-seite">${seiteStation(s)}</div></div>`;
  }
  function seiteStation(s) {
    if (!s) return '';
    const h = Z.heute();
    let rest = '';
    if (s.von && s.bis) {
      const ges = Z.datum(s.bis) - Z.datum(s.von), weg = Math.max(0, Math.min(1, (Z.datum(h) - Z.datum(s.von)) / ges)), wochen = Math.max(0, Math.ceil((Z.datum(s.bis) - Z.datum(h)) / 6.048e8));
      const naechste = sortiert().find(x => x.von && x.von > s.von);
      rest = h < s.von ? `<div class="disp au-gross">${Math.ceil((Z.datum(s.von) - Z.datum(h)) / 6.048e8)} Wochen</div><span class="mini">bis zum Start am ${fd(s.von)}</span>`
        : h > s.bis ? `<div class="disp au-gross">Erledigt</div><span class="mini">${fd(s.von)} bis ${fd(s.bis)}</span>`
          : `<div class="disp au-gross">${wochen} Woche${wochen === 1 ? '' : 'n'}</div><span class="mini">noch bis ${fd(s.bis)}${naechste ? ' · danach ' + AS.esc(naechste.name) : ''}</span><div class="sbar2"><b style="--w:${weg * 100}%"></b></div>`;
    } else rest = `<p class="mini">Trag Beginn und Ende der Station ein, dann siehst du hier, wie lange sie noch geht.</p>`;
    const dat = s.dateien || [];
    return `<section class="glas wg-k" style="--v:0"><h3>${AS.i('paperclip')}Dokumente<span class="mini">${AS.esc(s.name)}</span></h3><div class="docs">${dat.map(d => `<button class="doc" data-doc="${d.id}" title="Öffnen">${AS.i(dateiIcon(d.typ))}<span>${AS.esc(d.name)}</span></button>`).join('')}
        <label class="doc neu">${AS.i('upload-simple')}<span>Hochladen</span><input type="file" data-upload="${s.id}" hidden></label></div></section>
      <section class="glas wg-k" style="--v:1"><h3>${AS.i('note-pencil')}Notizen<span class="mini" data-gesp></span></h3><textarea class="notiz" data-notiz="${s.id}" placeholder="Was du dir zu dieser Station merken willst …">${AS.esc(s.notiz || '')}</textarea></section>
      <section class="glas wg-k" style="--v:2"><h3>${AS.i('clock-countdown')}Diese Station<button class="rund" data-a="station-detail" data-id="${s.id}" title="Station öffnen">${AS.i('arrow-square-out')}</button></h3>${rest}</section>`;
  }

  /* 3D-Rad mit Schwung und Einrasten */
  function radSetzen(pos) {
    const k = AS.$$('#rad .rk', st.main);
    k.forEach((el, i) => {
      const d = i - pos, a = Math.abs(d);
      el.style.transform = `translateY(calc(-50% + ${d * 132}px)) translateZ(${-a * 90}px) rotateX(${-d * 21}deg) scale(${Math.max(.6, 1 - a * .09)})`;
      el.style.opacity = a > 2.6 ? 0 : a < .5 ? 1 : Math.max(.15, 1 - a * .38);
      el.style.filter = `blur(${Math.min(3, a * 1.1)}px)`;
      el.style.zIndex = 20 - Math.round(a * 2);
      el.classList.toggle('mitte', a < .5);
      el.style.pointerEvents = a > 2.6 ? 'none' : '';
    });
  }
  function radAnimieren() {
    if (st.radLauf) return;
    const schritt = () => {
      const diff = st.radZiel - st.rad;
      st.rad += diff * (tempo() < 1 ? 1 : .16);
      if (Math.abs(diff) < .002) { st.rad = st.radZiel; st.radLauf = null; radSetzen(st.rad); return; }
      radSetzen(st.rad); st.radLauf = requestAnimationFrame(schritt);
    };
    st.radLauf = requestAnimationFrame(schritt);
  }
  function radZu(i, still) {
    const n = sortiert().length; if (!n) return;
    const ziel = Math.max(0, Math.min(n - 1, Math.round(i)));
    const wechsel = ziel !== Math.round(st.radZiel);
    st.radZiel = ziel;
    if (still) { st.rad = ziel; radSetzen(ziel); } else radAnimieren();
    if (wechsel) {
      AS.ton('klick');
      const seite = AS.$('#au-seite', st.main);
      if (seite) { seite.innerHTML = seiteStation(sortiert()[ziel]); seite.classList.remove('wechsel'); void seite.offsetWidth; seite.classList.add('wechsel'); }
    }
  }
  function radBedienen() {
    const rad = AS.$('#rad', st.main); if (!rad) return;
    let sammel = 0, sperre = 0;
    rad.onwheel = e => {
      e.preventDefault(); sammel += e.deltaY;
      const jetzt = Date.now(); if (Math.abs(sammel) > 40 && jetzt - sperre > 140) { radZu(st.radZiel + Math.sign(sammel)); sammel = 0; sperre = jetzt; }
    };
    let zug = null;
    rad.onpointerdown = e => { zug = { y: e.clientY, start: st.radZiel, bewegt: false, t: Date.now() }; };
    rad.onpointermove = e => {
      if (!zug) return; const dy = e.clientY - zug.y;
      if (Math.abs(dy) > 6 && !zug.bewegt) { zug.bewegt = true; rad.setPointerCapture(e.pointerId); }
      if (zug.bewegt) { st.rad = zug.start - dy / 132; radSetzen(st.rad); }
    };
    rad.onpointerup = rad.onpointercancel = e => {
      if (!zug) return; const z = zug; zug = null;
      if (!z.bewegt) return;
      const dy = e.clientY - z.y, v = dy / Math.max(1, Date.now() - z.t);
      st.radZiel = z.start; radZu(z.start - dy / 132 - v * 1.5);
      klickSperre = true; setTimeout(() => klickSperre = false, 0);
    };
  }
  let klickSperre = false;

  /* ---------- Berufsschule ---------- */
  function schule() {
    const a = A(), h = Z.heute();
    const bl = [...a.bloecke].sort((x, y) => (x.von || '').localeCompare(y.von || ''));
    const naechster = bl.find(b => b.bis && b.bis >= h);
    const blHtml = bl.map((b, i) => { const vorbei = b.bis && b.bis < h, jetzt = b.von <= h && b.bis >= h; return `<button class="bw ${b === naechster ? 'an' : ''} ${vorbei ? 'vorbei' : ''}" data-block="${b.id}" style="--v:${i}"><i></i><div><b>${AS.esc(b.name)}</b><span class="mini">${fd(b.von)} bis ${fd(b.bis)}</span></div>${jetzt ? '<span class="bws jetzt">jetzt</span>' : b === naechster ? '<span class="bws">nächster</span>' : vorbei ? '<span class="bws">vorbei</span>' : ''}</button>`; }).join('');
    return `<div class="au-schule">
      <section class="glas wg-k s-block"><h3>${AS.i('calendar-dots')}Blockwochen<span class="mini">stehen auch im Kalender</span></h3>${blHtml || '<p class="mini">Noch keine Blöcke.</p>'}<button class="addc2" data-a="block-neu">${AS.i('plus')}Block eintragen</button></section>
      <section class="glas wg-k s-plan"><h3>${AS.i('clock')}Stundenplan<span class="mini">Fach antippen zum Ändern</span><button class="btn klein" data-a="zeiten">${AS.i('pencil-simple')}Zeiten</button></h3>${stundenplan()}</section>
      <section class="glas wg-k s-noten"><h3>${AS.i('graduation-cap')}Noten<span class="mini">Gewichtung frei einstellbar</span><button class="btn klein" data-a="note-neu">${AS.i('plus')}Note</button></h3>${noten()}</section>
      <section class="glas wg-k s-pruef"><h3>${AS.i('exam')}Prüfungen<span class="mini">erscheinen auch im Kalender</span></h3>${pruefungen()}<button class="addc2" data-a="pruefung-neu">${AS.i('plus')}Prüfung eintragen</button></section></div>`;
  }
  function fach(id) { return A().faecher.find(f => f.id === id); }
  function stundenplan() {
    const p = A().plan;
    return `<div class="sp2"><div></div>${TAGE.map(([, t]) => `<div class="sph">${t}</div>`).join('')}
      ${p.zeiten.map(([von, bis], n) => `<div class="spt"><b>${n + 1}.</b><span>${von || ''}${bis ? '<br>' + bis : ''}</span></div>${TAGE.map(([t], j) => { const f = fach(p.zellen[t + '-' + n]); return `<button class="spc ${f ? '' : 'leer'}" data-zelle="${t}-${n}" style="--c:${f ? f.farbe : 'transparent'};--v:${n}">${f ? AS.esc(f.name) : '+'}</button>`; }).join('')}`).join('')}</div>`;
  }
  function schnitt(fid) {
    const l = A().noten.filter(n => n.fach === fid); if (!l.length) return null;
    const g = l.reduce((s, n) => s + n.gewicht, 0); return l.reduce((s, n) => s + n.note * n.gewicht, 0) / g;
  }
  function gesamt() { const w = A().faecher.map(f => schnitt(f.id)).filter(x => x != null); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; }
  function noten() {
    const fs = A().faecher, ges = gesamt();
    if (!fs.length) return `<p class="mini">Leg zuerst deine Fächer an, dann kannst du Noten mit Gewichtung eintragen.</p><button class="addc2" data-a="faecher">${AS.i('plus')}Fächer anlegen</button>`;
    return `<div class="ng2"><div class="ng-t"><div class="disp ng-z" data-schnitt="${ges != null ? ges.toFixed(2) : ''}">${ges != null ? f1(ges) : '–'}</div><span class="mini">Gesamtschnitt</span></div>
      <div class="ng-l">${fs.map((f, i) => { const l = A().noten.filter(n => n.fach === f.id).sort((a, b) => (a.datum || '').localeCompare(b.datum || '')), s = schnitt(f.id); return `<div class="nr2" style="--c:${f.farbe};--v:${i}"><span class="nf3">${AS.esc(f.name)}</span><span class="nc">${l.map(n => `<button class="nchip" data-note="${n.id}" title="${AS.esc(n.art || '')} ${n.datum ? fd(n.datum) : ''}">${String(n.note).replace('.', ',')} <small>×${String(n.gewicht).replace('.', ',')}</small></button>`).join('')}</span><b>${s != null ? f1(s) : '–'}</b></div>`; }).join('')}
      <button class="addc2" data-a="faecher" style="margin-top:4px">${AS.i('pencil-simple')}Fächer bearbeiten</button></div></div>`;
  }
  function pruefungen() {
    const h = Z.heute(), l = [...A().pruefungen].sort((a, b) => a.datum.localeCompare(b.datum));
    return l.map((p, i) => { const f = fach(p.fach), c = /zwischen|abschluss/i.test(p.titel) ? '#FFD36A' : f ? f.farbe : '#9B8CFF', t = Z.tageBis(p.datum); return `<button class="pe2 ${p.datum < h ? 'vorbei' : ''}" data-pruef="${p.id}" style="--c:${c};--v:${i}"><span class="pi">${AS.i('exam')}</span><div><b>${AS.esc(p.titel)}</b><span class="mini">${fd(p.datum)} · ${AS.i('calendar-blank')}im Kalender</span></div>${t >= 0 ? `<span class="pt">${t === 0 ? 'heute' : 'in ' + t + ' T.'}</span>` : ''}</button>`; }).join('') || '<p class="mini">Noch keine Prüfungen eingetragen.</p>';
  }

  /* ---------- Zeichnen und Animationen ---------- */
  function render(art) {
    st.main.innerHTML = kopf() + zeitstrahl() + `<div class="au-inhalt ${art || 'auf'}" id="au-inhalt">${st.tab === 'amt' ? amt() : schule()}</div>`;
    nachher(art);
  }
  function nachher(art) {
    if (st.tab === 'amt' && sortiert().length) {
      if (art === 'auf') { const i = aktuelleIndex(sortiert()); st.radZiel = i; st.rad = i + (tempo() === 1 ? 2.5 : 0); radSetzen(st.rad); radAnimieren(); const s = AS.$('#au-seite', st.main); if (s) s.innerHTML = seiteStation(sortiert()[i]); }
      else radSetzen(st.rad);
      radBedienen();
    }
    if (art === 'auf' || art === 'tab') zaehlen();
  }
  function zaehlen() {
    const p = AS.$('.zst-p', st.main);
    if (p) { const ziel = +p.dataset.zahl; hoch(p, 0, ziel, v => Math.round(v) + ' %'); }
    const n = AS.$('.ng-z', st.main);
    if (n && n.dataset.schnitt) hoch(n, 6, +n.dataset.schnitt, v => f1(v));
  }
  function hoch(el, von, bis, fmt) {
    if (tempo() < 1) { el.textContent = fmt(bis); return; }
    const t0 = performance.now(), dauer = 900;
    const tick = t => { const k = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(von + (bis - von) * e); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function tabWechsel(t) {
    if (t === st.tab) return;
    const r = t === 'schule' ? 1 : -1, inh = AS.$('#au-inhalt', st.main);
    AS.ton('klick');
    AS.$$('#au-umsch button', st.main).forEach(b => b.classList.toggle('an', b.dataset.tab === t));
    inh.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-r * 50}px)` }], { duration: 160 * tempo(), easing: 'ease-in' }).onfinish = () => {
      st.tab = t; inh.className = 'au-inhalt still'; inh.innerHTML = st.tab === 'amt' ? amt() : schule();
      inh.animate([{ opacity: 0, transform: `translateX(${r * 70}px)` }, { opacity: 1, transform: 'none' }], { duration: 420 * tempo(), easing: FEDER });
      if (st.tab === 'amt' && sortiert().length) { st.rad = st.radZiel; radSetzen(st.rad); radBedienen(); const s = AS.$('#au-seite', st.main); if (s) s.innerHTML = seiteStation(sortiert()[Math.round(st.radZiel)]); }
      if (st.tab === 'schule') { inh.classList.add('auf-s'); zaehlen(); }
    };
  }
  function neuZeichnen() { const y = scrollY; render('still'); scrollTo(0, y); }

  /* ---------- Fenster ---------- */
  function datenFenster() {
    const a = A();
    AS.fenster(`<h2 class="disp">Ausbildungsdaten</h2>
      <div class="feld"><label>Beruf</label><input id="x-beruf" value="${AS.esc(a.beruf)}" maxlength="60"></div>
      <div class="zeile"><div class="feld"><label>Beginn</label><input id="x-start" type="date" value="${a.start}"></div><div class="feld"><label>Ende</label><input id="x-ende" type="date" value="${a.ende}"></div></div>
      <div class="zeile"><div class="feld"><label>Zwischenprüfung</label><input id="x-zw" type="date" value="${a.zwischen}"></div><div class="feld"><label>Abschlussprüfung</label><input id="x-ab" type="date" value="${a.abschluss}"></div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="x-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => AS.$('#x-ok', el).onclick = () => {
        aendern(a => { a.beruf = AS.$('#x-beruf', el).value.trim() || a.beruf; a.start = AS.$('#x-start', el).value; a.ende = AS.$('#x-ende', el).value; a.zwischen = AS.$('#x-zw', el).value; a.abschluss = AS.$('#x-ab', el).value; });
        AS.ton('erledigt'); zu(); render('auf');
      });
  }
  function stationFenster(id, quelle) {
    const neu = !id, s = neu ? { name: '', bereich: '', von: '', bis: '', person: '', rolle: '', telefon: '', mail: '', raum: '', zeiten: '' } : { ...A().stationen.find(x => x.id === id) };
    const feld = (k, l, typ = 'text', ic) => `<div class="feld"><label>${l}</label><input id="s-${k}" type="${typ}" value="${AS.esc(s[k] || '')}" maxlength="80"></div>`;
    AS.fenster(`<h2 class="disp">${neu ? 'Neue Station' : AS.esc(s.name)}</h2>
      <div class="zeile">${feld('name', 'Station, z. B. Amt für Finanzen')}${feld('bereich', 'Amt oder Bereich')}</div>
      <div class="zeile">${feld('von', 'Beginn', 'date')}${feld('bis', 'Ende', 'date')}</div>
      <div class="mini" style="margin:4px 0 8px;font-weight:700">Ansprechperson</div>
      <div class="zeile">${feld('person', 'Name')}${feld('rolle', 'Funktion, z. B. Ausbilder:in')}</div>
      <div class="zeile">${feld('telefon', 'Telefon', 'tel')}${feld('mail', 'E-Mail', 'email')}</div>
      <div class="zeile">${feld('raum', 'Raum')}${feld('zeiten', 'Erreichbar')}</div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="s-weg">${AS.i('trash')}Löschen</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="s-ok">${AS.i('check')}${neu ? 'Anlegen' : 'Fertig'}</button></div>`,
      (el, zu) => {
        el.style.width = 'min(640px,100%)';
        if (quelle && tempo() === 1) {
          const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect();
          el.animate([{ transform: `translate(${q.left + q.width / 2 - (f.left + f.width / 2)}px,${q.top + q.height / 2 - (f.top + f.height / 2)}px) scale(${q.width / f.width},${q.height / f.height}) rotateX(18deg)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: WEICH });
        }
        AS.$('#s-ok', el).onclick = () => {
          ['name', 'bereich', 'von', 'bis', 'person', 'rolle', 'telefon', 'mail', 'raum', 'zeiten'].forEach(k => s[k] = AS.$('#s-' + k, el).value.trim());
          if (!s.name) { AS.ton('fehler'); AS.$('#s-name', el).focus(); return; }
          let nid = id;
          aendern(a => { if (neu) { nid = S.id(); a.stationen.push({ ...s, id: nid, dateien: [], notiz: '' }); } else Object.assign(a.stationen.find(x => x.id === id), s); });
          AS.ton('erledigt'); zu();
          st.radZiel = sortiert().findIndex(x => x.id === nid); st.rad = st.radZiel; render('still');
          const seite = AS.$('#au-seite', st.main); if (seite) seite.innerHTML = seiteStation(sortiert()[st.radZiel]);
        };
        const w = AS.$('#s-weg', el);
        if (w) w.onclick = () => { zu(); AS.fragen('Station löschen?', 'Die Station mit Kontakt, Notizen und Dokumenten wird gelöscht.', 'Löschen', () => { const alt = A().stationen.find(x => x.id === id); (alt.dateien || []).forEach(d => dateiLoeschen(d.id)); aendern(a => a.stationen = a.stationen.filter(x => x.id !== id)); st.radZiel = 0; st.rad = 0; render('still'); AS.ton('zu'); }); };
      });
  }
  function blockFenster(id) {
    const neu = !id, b = neu ? { name: 'Block ' + (A().bloecke.length + 1), von: '', bis: '' } : { ...A().bloecke.find(x => x.id === id) };
    AS.fenster(`<h2 class="disp">${neu ? 'Neuer Block' : 'Block'}</h2><div class="feld"><label>Name</label><input id="b-name" value="${AS.esc(b.name)}" maxlength="40"></div>
      <div class="zeile"><div class="feld"><label>Von</label><input id="b-von" type="date" value="${b.von}"></div><div class="feld"><label>Bis</label><input id="b-bis" type="date" value="${b.bis}"></div></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="b-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="b-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        AS.$('#b-ok', el).onclick = () => {
          b.name = AS.$('#b-name', el).value.trim() || b.name; b.von = AS.$('#b-von', el).value; b.bis = AS.$('#b-bis', el).value || b.von;
          if (!b.von) { AS.ton('fehler'); return; }
          aendern(a => { if (neu) a.bloecke.push({ ...b, id: S.id() }); else Object.assign(a.bloecke.find(x => x.id === id), b); });
          AS.ton('erledigt'); zu(); neuZeichnen(); fliegZumKalender(AS.$('.s-block', st.main));
        };
        const w = AS.$('#b-weg', el); if (w) w.onclick = () => { aendern(a => a.bloecke = a.bloecke.filter(x => x.id !== id)); zu(); neuZeichnen(); AS.ton('zu'); };
      });
  }
  function faecherFenster() {
    let liste = JSON.parse(JSON.stringify(A().faecher));
    const zeilen = () => liste.map((f, i) => `<div class="opr"><button class="sw" data-farbe="${i}" style="background:${f.farbe}"></button><input value="${AS.esc(f.name)}" data-on="${i}" maxlength="30"><button class="rund" data-weg="${i}">${AS.i('x')}</button></div>`).join('');
    AS.fenster(`<h2 class="disp">Fächer</h2><div id="f-liste">${zeilen()}</div><label class="eingabe" style="margin-top:6px">${AS.i('plus')}<input id="f-neu" placeholder="Fach hinzufügen, z. B. Verwaltungsrecht" maxlength="30"></label>
      <p class="mini">Farbe antippen zum Wechseln. Noten eines gelöschten Fachs werden mit gelöscht.</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="f-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        const neu = () => AS.$('#f-liste', el).innerHTML = zeilen();
        el.oninput = e => { const i = e.target.dataset.on; if (i != null) liste[+i].name = e.target.value; };
        el.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.weg != null) { liste.splice(+t.dataset.weg, 1); neu(); AS.ton('zu'); } if (t.dataset.farbe != null) { const f = liste[+t.dataset.farbe]; f.farbe = FARBEN[(FARBEN.indexOf(f.farbe) + 1) % FARBEN.length]; neu(); AS.ton('klick'); } };
        AS.$('#f-neu', el).onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { liste.push({ id: S.id(), name: e.target.value.trim(), farbe: FARBEN[liste.length % FARBEN.length] }); e.target.value = ''; neu(); AS.ton('klick'); } };
        AS.$('#f-ok', el).onclick = () => {
          const ids = liste.filter(f => f.name.trim()).map(f => f.id);
          aendern(a => { a.faecher = liste.filter(f => f.name.trim()); a.noten = a.noten.filter(n => ids.includes(n.fach)); Object.keys(a.plan.zellen).forEach(k => { if (!ids.includes(a.plan.zellen[k])) delete a.plan.zellen[k]; }); });
          AS.ton('erledigt'); zu(); neuZeichnen();
        };
      });
  }
  function noteFenster(id) {
    if (!A().faecher.length) { faecherFenster(); return; }
    const neu = !id, n = neu ? { fach: A().faecher[0].id, note: 2, gewicht: 1, art: 'Klausur', datum: Z.heute() } : { ...A().noten.find(x => x.id === id) };
    AS.fenster(`<h2 class="disp">${neu ? 'Neue Note' : 'Note'}</h2>
      <div class="feld"><label>Fach</label><div class="chips">${A().faecher.map(f => `<button class="chip ${n.fach === f.id ? 'an' : ''}" data-fach="${f.id}" style="--k:${f.farbe}"><i></i>${AS.esc(f.name)}</button>`).join('')}</div></div>
      <div class="zeile"><div class="feld"><label>Note</label><input id="n-note" type="number" min="1" max="6" step="0.1" value="${n.note}"></div>
        <div class="feld"><label>Gewichtung <b id="n-gew-z" class="gew-z">×${String(n.gewicht).replace('.', ',')}</b></label><div class="rg"><input type="range" id="n-gew" min="0.5" max="4" step="0.1" value="${n.gewicht}" style="--f:#3B8CFF;--p:${(n.gewicht - .5) / 3.5 * 100}%"><div class="rg-l"><span>×0,5</span><span>×4</span></div></div></div></div>
      <div class="zeile"><div class="feld"><label>Art</label><select id="n-art">${['Klausur', 'Test', 'Mündlich', 'Referat', 'Hausarbeit', 'Sonstiges'].map(o => `<option ${n.art === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div><div class="feld"><label>Datum</label><input id="n-datum" type="date" value="${n.datum || ''}"></div></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="n-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="n-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.onclick = e => {
          const f = e.target.closest('[data-fach]'); if (f) { n.fach = f.dataset.fach; AS.$$('[data-fach]', el).forEach(x => x.classList.toggle('an', x === f)); AS.ton('klick'); }
        };
        let letzt = n.gewicht;
        AS.$('#n-gew', el).oninput = e => { n.gewicht = Math.round(+e.target.value * 10) / 10; e.target.style.setProperty('--p', (n.gewicht - .5) / 3.5 * 100 + '%'); AS.$('#n-gew-z', el).textContent = '×' + String(n.gewicht).replace('.', ','); if (n.gewicht !== letzt) { letzt = n.gewicht; AS.ton('klick'); } };
        AS.$('#n-ok', el).onclick = () => {
          n.note = Math.min(6, Math.max(1, +AS.$('#n-note', el).value || 0)); n.art = AS.$('#n-art', el).value; n.datum = AS.$('#n-datum', el).value;
          const vorher = gesamt();
          aendern(a => { if (neu) a.noten.push({ ...n, id: S.id() }); else Object.assign(a.noten.find(x => x.id === id), n); });
          AS.ton('erledigt'); zu(); neuZeichnen();
          const z = AS.$('.ng-z', st.main), nach = gesamt();
          if (z && nach != null) { hoch(z, vorher ?? 6, nach, v => f1(v)); z.animate([{ textShadow: '0 0 0 transparent' }, { textShadow: '0 0 30px rgba(140,190,255,.9)' }, { textShadow: '0 0 0 transparent' }], { duration: 1200 }); }
        };
        const w = AS.$('#n-weg', el); if (w) w.onclick = () => { aendern(a => a.noten = a.noten.filter(x => x.id !== id)); zu(); neuZeichnen(); AS.ton('zu'); };
      });
  }
  function pruefungFenster(id) {
    const neu = !id, p = neu ? { titel: '', datum: '', fach: '' } : { ...A().pruefungen.find(x => x.id === id) };
    AS.fenster(`<h2 class="disp">${neu ? 'Neue Prüfung' : 'Prüfung'}</h2><div class="feld"><label>Was?</label><input id="p-titel" value="${AS.esc(p.titel)}" placeholder="z. B. Klausur Verwaltungsrecht" maxlength="60"></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="p-datum" type="date" value="${p.datum}"></div><div class="feld"><label>Fach</label><select id="p-fach"><option value="">keins</option>${A().faecher.map(f => `<option value="${f.id}" ${p.fach === f.id ? 'selected' : ''}>${AS.esc(f.name)}</option>`).join('')}</select></div></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="p-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="p-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        AS.$('#p-ok', el).onclick = () => {
          p.titel = AS.$('#p-titel', el).value.trim(); p.datum = AS.$('#p-datum', el).value; p.fach = AS.$('#p-fach', el).value;
          if (!p.titel || !p.datum) { AS.ton('fehler'); return; }
          let nid = id; aendern(a => { if (neu) { nid = S.id(); a.pruefungen.push({ ...p, id: nid }); } else Object.assign(a.pruefungen.find(x => x.id === id), p); });
          AS.ton('erledigt'); zu(); neuZeichnen();
          const k = AS.$(`[data-pruef="${nid}"]`, st.main); if (k) { k.classList.add('neu-p'); fliegZumKalender(k); }
        };
        const w = AS.$('#p-weg', el); if (w) w.onclick = () => { aendern(a => a.pruefungen = a.pruefungen.filter(x => x.id !== id)); zu(); neuZeichnen(); AS.ton('zu'); };
      });
  }
  function zeitenFenster() {
    const z = JSON.parse(JSON.stringify(A().plan.zeiten));
    const zeilen = () => z.map(([v, b], i) => `<div class="zeile zz"><span class="zz-n">${i + 1}.</span><input type="time" data-z="${i}-0" value="${v}"><input type="time" data-z="${i}-1" value="${b}"><button class="rund" data-zweg="${i}">${AS.i('x')}</button></div>`).join('');
    AS.fenster(`<h2 class="disp">Stundenzeiten</h2><div id="z-liste">${zeilen()}</div><button class="addc2" id="z-neu">${AS.i('plus')}Stunde hinzufügen</button>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="z-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.oninput = e => { const k = e.target.dataset.z; if (k) { const [i, j] = k.split('-').map(Number); z[i][j] = e.target.value; } };
        el.onclick = e => { const w = e.target.closest('[data-zweg]'); if (w) { z.splice(+w.dataset.zweg, 1); AS.$('#z-liste', el).innerHTML = zeilen(); } if (e.target.closest('#z-neu')) { z.push(['', '']); AS.$('#z-liste', el).innerHTML = zeilen(); } };
        AS.$('#z-ok', el).onclick = () => { aendern(a => a.plan.zeiten = z); AS.ton('erledigt'); zu(); neuZeichnen(); };
      });
  }
  function zelleWaehlen(key, quelle) {
    const fs = A().faecher;
    if (!fs.length) { faecherFenster(); return; }
    AS.fenster(`<h2 class="disp">Fach wählen</h2><div class="chips">${fs.map(f => `<button class="chip" data-wahl="${f.id}" style="--k:${f.farbe}"><i></i>${AS.esc(f.name)}</button>`).join('')}<button class="chip" data-wahl="">Frei</button></div><div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button></div>`,
      (el, zu) => el.onclick = e => { const w = e.target.closest('[data-wahl]'); if (!w) return; aendern(a => { if (w.dataset.wahl) a.plan.zellen[key] = w.dataset.wahl; else delete a.plan.zellen[key]; }); AS.ton('klick'); zu(); neuZeichnen(); const z = AS.$(`[data-zelle="${key}"]`, st.main); if (z) z.classList.add('rastet'); });
  }
  /* Kleiner Flug zum Kalender in der Seitenleiste */
  function fliegZumKalender(von) {
    const ziel = AS.$('.sb [data-geh="kalender"]') || AS.$('.tabs [data-geh="kalender"]'); if (!von || !ziel || tempo() < 1) return;
    const a = von.getBoundingClientRect(), b = ziel.getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'flug-punkt'; p.innerHTML = AS.i('calendar-blank');
    p.style.cssText = `left:${a.left + a.width / 2 - 18}px;top:${a.top + a.height / 2 - 18}px`; document.body.appendChild(p);
    const dx = b.left + 24 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    p.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(${dx * .3}px,${dy * .3 - 80}px) scale(1.1)`, opacity: 1, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: .2 }], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
      p.remove(); ziel.animate([{ boxShadow: '0 0 0 0 rgba(155,140,255,0)' }, { boxShadow: '0 0 0 3px rgba(155,140,255,.7),0 0 26px rgba(155,140,255,.6)' }, { boxShadow: '0 0 0 0 rgba(155,140,255,0)' }], { duration: 700 });
    };
  }

  /* ---------- Klicks ---------- */
  function klick(e) {
    if (klickSperre) return;
    const t = e.target;
    const tab = t.closest('[data-tab]'); if (tab) { tabWechsel(tab.dataset.tab); return; }
    const a = t.closest('[data-a]')?.dataset.a;
    if (a === 'daten') return datenFenster();
    if (a === 'station-neu') return stationFenster(null);
    if (a === 'station-detail') return stationFenster(t.closest('[data-a]').dataset.id, AS.$('#rad .rk.mitte', st.main));
    if (a === 'block-neu') return blockFenster(null);
    if (a === 'note-neu') return noteFenster(null);
    if (a === 'faecher') return faecherFenster();
    if (a === 'pruefung-neu') return pruefungFenster(null);
    if (a === 'zeiten') return zeitenFenster();
    const r = t.closest('[data-rad]');
    if (r) { const i = +r.dataset.rad; if (i === Math.round(st.radZiel)) stationFenster(sortiert()[i].id, r); else radZu(i); return; }
    const b = t.closest('[data-block]'); if (b) return blockFenster(b.dataset.block);
    const n = t.closest('[data-note]'); if (n) return noteFenster(n.dataset.note);
    const p = t.closest('[data-pruef]'); if (p) return pruefungFenster(p.dataset.pruef);
    const z = t.closest('[data-zelle]'); if (z) return zelleWaehlen(z.dataset.zelle, z);
    const d = t.closest('[data-doc]');
    if (d) { const url = dateienLesen()[d.dataset.doc]; if (url) { const w = window.open(); if (w) w.document.write(`<iframe src="${url}" style="border:0;width:100%;height:100vh"></iframe>`); else AS.hinweis('Öffnen wurde vom Browser blockiert.'); } else AS.hinweis('Datei nicht mehr auf diesem Gerät gespeichert.'); }
  }
  let notizTimer;
  function eingabe(e) {
    const id = e.target.dataset.notiz;
    if (id) { clearTimeout(notizTimer); notizTimer = setTimeout(() => { aendern(a => a.stationen.find(x => x.id === id).notiz = e.target.value); const m = AS.$('[data-gesp]', st.main); if (m) m.textContent = 'gespeichert'; }, 500); }
  }
  function aenderung(e) {
    const sid = e.target.dataset.upload; if (!sid || !e.target.files[0]) return;
    const f = e.target.files[0];
    if (f.size > MAX_DATEI) { AS.ton('fehler'); AS.hinweis('Die Datei ist zu groß. Bis zur Cloud-Anbindung gehen hier Dateien bis 1,5 MB.'); return; }
    const r = new FileReader();
    r.onload = () => {
      const id = S.id();
      if (!dateiSpeichern(id, r.result)) { AS.ton('fehler'); AS.hinweis('Der Speicher im Gerät ist voll. Mit der Cloud-Anbindung wird das mehr.'); return; }
      aendern(a => { const s = a.stationen.find(x => x.id === sid); (s.dateien = s.dateien || []).push({ id, name: f.name, typ: f.type, groesse: f.size }); });
      AS.ton('erledigt');
      const seite = AS.$('#au-seite', st.main); if (seite) seite.innerHTML = seiteStation(A().stationen.find(x => x.id === sid));
      const neu = AS.$(`[data-doc="${id}"]`, st.main); if (neu) neu.classList.add('rastet');
    };
    r.readAsDataURL(f);
  }

  /* Für den Kalender: Blockwochen und Prüfungen als eigene Einträge */
  AS.ausbildungTermine = function (iso) {
    const a = S.d.ausbildung, l = [];
    if (!a) return l;
    a.bloecke.forEach(b => { const d = Z.datum(iso).getDay(); if (b.von && iso >= b.von && iso <= (b.bis || b.von) && d > 0 && d < 6) l.push({ id: 'v-b-' + b.id + iso, titel: 'Berufsschule · ' + b.name, datum: iso, start: '', ende: '', kat: 'schule', icon: 'graduation-cap', virtuell: true }); });
    a.pruefungen.forEach(p => { if (p.datum === iso) l.push({ id: 'v-p-' + p.id, titel: p.titel, datum: iso, start: '', ende: '', kat: 'schule', icon: 'exam', virtuell: true }); });
    if (a.zwischen === iso) l.push({ id: 'v-zw', titel: 'Zwischenprüfung', datum: iso, start: '', ende: '', kat: 'schule', icon: 'exam', virtuell: true });
    if (a.abschluss === iso) l.push({ id: 'v-ab', titel: 'Abschlussprüfung', datum: iso, start: '', ende: '', kat: 'schule', icon: 'flag', virtuell: true });
    return l;
  };

  AS.seiten.ausbildung = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = eingabe; m.onchange = aenderung; m.onkeydown = null; },
    neu: ['ausbildung', 'alles'],
    status: st
  };
})();
