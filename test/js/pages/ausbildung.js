/* Seite: Ausbildung
   Zeitstrahl über die ganze Ausbildung · Amt mit 3D-Stationen-Rad, Dokumenten und Notizen ·
   Berufsschule mit Blockwochen, Stundenplan, Noten mit Gewichtung, Prüfungen (auch im Kalender) */
(function () {
  const S = AS.store, Z = AS.zeit;
  const FARBEN = ['#9B8CFF', '#3B8CFF', '#5FD39A', '#FF9B6A', '#4FD1E8', '#FFD36A', '#FF6FB0', '#9BE07A', '#FF6B6B', '#C08A5B'];
  const TAGE = [['mo', 'Mo'], ['di', 'Di'], ['mi', 'Mi'], ['do', 'Do'], ['fr', 'Fr']];
  const DATEI_KEY = 'alltags-studio-dateien', MAX_DATEI = 1.5 * 1024 * 1024;
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const st = { tab: 'ueberblick', main: null, rad: 0, radZiel: 0, radLauf: null };
  const A = () => S.d.ausbildung;
  const aendern = (fn, b = 'ausbildung-still') => S.aendern(d => fn(d.ausbildung), b);
  const f1 = v => v.toFixed(1).replace('.', ',');
  const fd = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }) : '[Datum]';

  /* ---------- Dateien (vorerst im Gerät, später Supabase Storage) ---------- */
  function dateienLesen() { return AS.dateien.alle(); }
  function dateiSpeichern(id, url) { return AS.dateien.setzen(id, url); }
  function dateiLoeschen(id) { AS.dateien.loeschen(id); }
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
      <div class="rechts"><div class="umsch glas" id="au-umsch"><button class="${st.tab === 'ueberblick' ? 'an' : ''}" data-tab="ueberblick">${AS.i('squares-four')}&nbsp;Überblick</button><button class="${st.tab === 'amt' ? 'an' : ''}" data-tab="amt">${AS.i('buildings')}&nbsp;Amt</button><button class="${st.tab === 'schule' ? 'an' : ''}" data-tab="schule">${AS.i('graduation-cap')}&nbsp;Berufsschule</button></div>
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
    const P = AS.ausbildungPlus;
    if (!liste.length) return `${P ? P.amtOben() : ''}<div class="au-amt"><section class="glas rad-box leer-rad">${AS.i('buildings')}<h2 class="disp">Noch keine Stationen</h2><p class="mini">Leg deine Stationen im Amt an. Sie erscheinen hier als Rad mit Visitenkarten und im Zeitstrahl.</p><button class="btn voll" data-a="station-neu">${AS.i('plus')}Erste Station</button></section></div>${P ? P.amtUnten() : ''}`;
    const s = liste[Math.round(st.radZiel)] || liste[0];
    return `${P ? P.amtOben() : ''}<div class="au-amt"><section class="glas rad-box"><h3>${AS.i('buildings')}Stationen<span class="mini">wischen oder Mausrad</span><button class="rund" data-a="station-neu" title="Station hinzufügen">${AS.i('plus')}</button></h3>
      <div class="rad" id="rad">${liste.map(karteStation).join('')}</div></section>
      <div class="au-seite" id="au-seite">${seiteStation(s)}</div></div>${P ? P.amtUnten() : ''}`;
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
        <label class="doc neu">${AS.i('upload-simple')}<span>Hochladen</span><input type="file" data-upload="${s.id}" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,application/pdf,image/*" hidden></label></div></section>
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
  const ARTEN = [['Klassenarbeit', 2, 'exam'], ['Test', 1, 'list-checks'], ['Abgabe', 1, 'paper-plane-tilt'], ['Referat', 1, 'microphone'], ['Prüfung', 2, 'flag'], ['Sonstiges', 1, 'calendar-blank']];
  const NOTEN_ARTEN = [['Klausur', 2], ['Test', 1], ['Mündlich', 1], ['Referat', 1], ['Hausarbeit', 1], ['Sonstiges', 1]];
  const artIcon = a => (ARTEN.find(x => x[0] === a) || [0, 0, 'exam'])[2];
  const fn = n => String(n).replace('.', ',');
  function schulTermine(fid) { return [...A().pruefungen].filter(p => !fid || p.fach === fid).sort((a, b) => (a.datum + (a.zeit || '')).localeCompare(b.datum + (b.zeit || ''))); }
  function naechsteTermine(n) { const h = Z.heute(); return schulTermine().filter(p => p.datum >= h).slice(0, n); }
  function terminZeile(p, i) {
    const f = fach(p.fach), c = /zwischen|abschluss/i.test(p.titel) ? '#FFD36A' : f ? f.farbe : '#9B8CFF', t = Z.tageBis(p.datum), lern = p.lern ? S.d.aufgaben.find(a => a.id === p.lern) : null;
    return `<button class="pe2 ${p.datum < Z.heute() ? 'vorbei' : ''}" data-pruef="${p.id}" data-bezug-ziel="schultermin|${p.id}" style="--c:${c};--v:${i}"><span class="pi">${AS.i(artIcon(p.art))}</span><div><b>${AS.esc(p.titel)}</b><span class="mini">${fd(p.datum)}${p.zeit ? ' · ' + p.zeit : ''}${f ? ' · ' + AS.esc(f.name) : ''} · im Kalender${lern ? ` · ${AS.i(lern.erledigt ? 'check-circle' : 'check-square')}Lernen ${lern.faellig ? Z.kurz(lern.faellig) : ''}` : ''}</span></div>${t >= 0 ? `<span class="pt">${t === 0 ? 'heute' : t === 1 ? 'morgen' : 'in ' + t + ' T.'}</span>` : ''}</button>`;
  }
  function brauche(fid, ziel, w) {
    const l = A().noten.filter(n => n.fach === fid);
    if (!l.length) return { text: 'Mit deiner ersten Note legst du den Schnitt fest.' };
    const g = l.reduce((s, n) => s + n.gewicht, 0), sum = l.reduce((s, n) => s + n.note * n.gewicht, 0);
    const x = (ziel * (g + w) - sum) / w;
    if (x >= 6) return { text: `Du liegst so gut, dass jede Note reicht, um bei ${fn(ziel.toFixed(1))} oder besser zu bleiben.`, ok: true };
    if (x < 1) { const y = (ziel * (g + 2 * w) - sum) / (2 * w); return { text: y >= 1 ? `Mit einer Note allein schaffst du ${fn(ziel.toFixed(1))} nicht. Mit zwei solchen Noten bräuchtest du je eine ${fn((Math.floor(y * 10 + 1e-6) / 10).toFixed(1))}.` : `${fn(ziel.toFixed(1))} ist mit den nächsten Noten kaum noch drin. Ein realistischeres Ziel wäre ${fn(Math.min(6, Math.ceil((sum + w * 1.5) / (g + w) * 10) / 10).toFixed(1))}.`, schwer: true }; }
    return { text: `Für einen Schnitt von ${fn(ziel.toFixed(1))} brauchst du in der nächsten ×${fn(w)}-Note mindestens eine ${fn((Math.floor(x * 10 + 1e-6) / 10).toFixed(1))}.`, note: x };
  }
  /* Notenverlauf: laufender Schnitt nach jeder Note. Oben ist besser (1), unten schlechter (6). */
  function verlauf(l) {
    if (l.length < 2) return '';
    let sum = 0, g = 0; const p = l.map(n => { const w = +n.gewicht || 1; sum += +n.note * w; g += w; return sum / g; });
    const W = 120, H = 32, y = v => 3 + (Math.min(6, Math.max(1, v)) - 1) / 5 * (H - 6), x = i => 3 + i * (W - 6) / (p.length - 1);
    const pfad = p.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const d = p[p.length - 1] - p[p.length - 2], trend = Math.abs(d) < .05 ? ['gleich', 'minus'] : d < 0 ? ['besser', 'trend-up'] : ['schlechter', 'trend-down'];
    return `<span class="fk2-v" title="Verlauf deines Schnitts"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${pfad}"/><circle cx="${x(p.length - 1).toFixed(1)}" cy="${y(p[p.length - 1]).toFixed(1)}" r="3"/></svg><span class="mini fk2-tr ${trend[0]}">${AS.i(trend[1])}${trend[0]}</span></span>`;
  }
  function fachKarte(f, i) {
    const l = A().noten.filter(n => n.fach === f.id).sort((a, b) => (a.datum || '').localeCompare(b.datum || '')), sch = schnitt(f.id), nt = schulTermine(f.id).find(p => p.datum >= Z.heute());
    return `<button class="fk2" data-fach-k="${f.id}" data-bezug-ziel="fach|${f.id}" style="--c:${f.farbe};--v:${i}"><span class="fk2-k"><b>${AS.esc(f.name)}</b>${f.lehrer ? `<span class="mini">${AS.esc(f.lehrer)}</span>` : ''}</span>
      <span class="fk2-s disp">${sch != null ? f1(sch) : '–'}</span>
      ${verlauf(l)}
      <span class="fk2-n">${l.slice(-6).map(n => `<i>${fn(n.note)}</i>`).join('') || '<span class="mini">noch keine Noten</span>'}</span>
      <span class="fk2-t mini">${nt ? `${AS.i(artIcon(nt.art))}${AS.esc(nt.art || 'Termin')} ${Z.tageBis(nt.datum) === 0 ? 'heute' : Z.tageBis(nt.datum) === 1 ? 'morgen' : Z.kurz(nt.datum)}` : 'kein Termin'}</span></button>`;
  }
  function schule() {
    const a = A(), h = Z.heute(), ges = gesamt(), nt = naechsteTermine(3);
    const bl = [...a.bloecke].sort((x, y) => (x.von || '').localeCompare(y.von || ''));
    const naechster = bl.find(b => b.bis && b.bis >= h);
    const blHtml = bl.map((b, i) => { const vorbei = b.bis && b.bis < h, jetzt = b.von <= h && b.bis >= h; return `<button class="bw ${b === naechster ? 'an' : ''} ${vorbei ? 'vorbei' : ''}" data-block="${b.id}" style="--v:${i}"><i></i><div><b>${AS.esc(b.name)}</b><span class="mini">${fd(b.von)} bis ${fd(b.bis)}</span></div>${jetzt ? '<span class="bws jetzt">jetzt</span>' : b === naechster ? '<span class="bws">nächster</span>' : vorbei ? '<span class="bws">vorbei</span>' : ''}</button>`; }).join('');
    const X = AS.ausbildungSchule;
    return `${X ? X.heuteKarte() : ''}<div class="au-schule au-schule2">
      <section class="glas wg-k s-ueber"><div class="ng-t"><div class="disp ng-z ${ges == null ? 'leer' : ''}" data-schnitt="${ges != null ? ges.toFixed(2) : ''}">${ges != null ? f1(ges) : '–'}</div><span class="s-ue-l">Gesamtschnitt</span><span class="mini s-ue-m">${a.faecher.length} ${a.faecher.length === 1 ? 'Fach' : 'Fächer'} · ${a.noten.length} ${a.noten.length === 1 ? 'Note' : 'Noten'}</span></div>
        <div class="s-naechst"><span class="mini">Als Nächstes</span>${nt.map(terminZeile).join('') || '<p class="mini">Keine Termine. Leg eine Klassenarbeit oder Abgabe an.</p>'}</div>
        <div class="s-knoepfe"><button class="btn" data-a="fach-neu">${AS.i('plus')}Fach</button><button class="btn" data-a="note-neu">${AS.i('graduation-cap')}Note</button><button class="btn voll" data-a="termin-neu">${AS.i('calendar-plus')}Termin</button></div></section>
      <section class="glas wg-k s-faecher"><h3>${AS.i('books')}Deine Fächer<span class="mini">antippen für Noten, Termine und „Was brauche ich?“</span></h3>
        <div class="fk2-g">${a.faecher.map(fachKarte).join('')}<button class="fk2 neu" data-a="fach-neu">${AS.i('plus')}<b>Fach anlegen</b><span class="mini">z. B. Verwaltungsrecht</span></button></div></section>
      <section class="glas wg-k s-pruef"><h3>${AS.i('calendar-dots')}Alle Termine<span class="mini">Klassenarbeiten, Tests, Abgaben · stehen im Kalender</span></h3>${schulTermine().filter(p => p.datum >= Z.plusTage(h, -14)).map(terminZeile).join('') || '<p class="mini">Noch keine Termine eingetragen.</p>'}<button class="addc2" data-a="termin-neu">${AS.i('plus')}Termin eintragen</button></section>
      ${X ? X.bloecke() : `<section class="glas wg-k s-block"><h3>${AS.i('calendar-dots')}Blockwochen</h3>${blHtml}<button class="addc2" data-a="block-neu">${AS.i('plus')}Block eintragen</button></section>`}
      <section class="glas wg-k s-plan"><h3>${AS.i('clock')}Stundenplan<span class="mini">Fach antippen zum Ändern</span><button class="btn klein" data-a="zeiten">${AS.i('pencil-simple')}Zeiten</button></h3>${stundenplan()}</section>
      ${X ? X.noten() + X.lernfelder() + X.aufgabenNachFach() + X.gesetze() : ''}</div>`;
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

  /* Fach-Fenster: alles zu einem Fach an einem Ort */
  function fachFenster(id) {
    const alt = id ? fach(id) : null, f = alt ? JSON.parse(JSON.stringify(alt)) : { id: S.id(), name: '', farbe: FARBEN[A().faecher.length % FARBEN.length], lehrer: '', raum: '', ziel: 2 };
    let w = 2;
    const notenHtml = () => { const l = A().noten.filter(n => n.fach === f.id).sort((a, b) => (b.datum || '').localeCompare(a.datum || '')); return l.map(n => `<button class="nz2" data-note="${n.id}"><b>${fn(n.note)}</b><span>${AS.esc(n.art || 'Note')}</span><span class="mini">×${fn(n.gewicht)}${n.datum ? ' · ' + Z.kurz(n.datum) : ''}</span></button>`).join('') || '<p class="mini">Noch keine Noten.</p>'; };
    const termHtml = () => schulTermine(f.id).filter(p => p.datum >= Z.plusTage(Z.heute(), -30)).map(terminZeile).join('') || '<p class="mini">Keine Termine.</p>';
    const braucheHtml = () => { const b = brauche(f.id, +f.ziel || 2, w); return `<div class="br2 ${b.ok ? 'gut' : b.schwer ? 'schwer' : ''}">${AS.i(b.ok ? 'check-circle' : b.schwer ? 'warning' : 'target')}<span>${b.text}</span></div>`; };
    AS.fenster(`<div class="ff-k" style="--c:${f.farbe}"><button class="sw gross" id="ff-farbe" style="background:${f.farbe}" title="Farbe wechseln"></button><input id="ff-name" value="${AS.esc(f.name)}" placeholder="Fach, z. B. Verwaltungsrecht" maxlength="30"><span class="disp ff-s" id="ff-s">${schnitt(f.id) != null ? f1(schnitt(f.id)) : '–'}</span></div>
      <div class="zeile"><div class="feld"><label>Lehrkraft</label><input id="ff-lehrer" value="${AS.esc(f.lehrer || '')}" maxlength="40"></div><div class="feld" style="flex:.6"><label>Raum</label><input id="ff-raum" value="${AS.esc(f.raum || '')}" maxlength="20"></div></div>
      ${alt ? `<div class="ff-zwei">
        <div><div class="ff-h"><b>Noten</b><button class="btn klein" data-ff="note">${AS.i('plus')}Note</button></div><div id="ff-noten" class="nz2-l">${notenHtml()}</div></div>
        <div><div class="ff-h"><b>Termine</b><button class="btn klein" data-ff="termin">${AS.i('plus')}Termin</button></div><div id="ff-termine">${termHtml()}</div></div></div>
      <div class="ff-br"><div class="ff-h"><b>Was brauche ich?</b><span class="mini">Wunschschnitt <b id="ff-ziel-z">${fn((+f.ziel || 2).toFixed(1))}</b></span></div>
        <input type="range" id="ff-ziel" min="1" max="4" step="0.1" value="${+f.ziel || 2}" style="--f:${f.farbe};--p:${((+f.ziel || 2) - 1) / 3 * 100}%">
        <div class="chips" style="margin:8px 0">${[[2, 'nächste Klausur ×2'], [1, 'nächster Test ×1']].map(([g, n]) => `<button class="chip ${g === w ? 'an' : ''}" data-ffw="${g}">${n}</button>`).join('')}</div><div id="ff-br">${braucheHtml()}</div></div>` : '<p class="mini">Nach dem Anlegen kannst du hier Noten und Termine eintragen.</p>'}
      <div class="fuss">${alt ? `<button class="btn rot" id="ff-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="ff-ok">${AS.i('check')}${alt ? 'Fertig' : 'Anlegen'}</button></div>`,
      (el, zu) => {
        el.style.width = 'min(760px,100%)'; el.classList.add('ff');
        const speichern = () => { f.name = AS.$('#ff-name', el).value.trim(); f.lehrer = AS.$('#ff-lehrer', el).value.trim(); f.raum = AS.$('#ff-raum', el).value.trim(); if (!f.name) return false; aendern(a => { const i = a.faecher.findIndex(x => x.id === f.id); if (i >= 0) a.faecher[i] = Object.assign(a.faecher[i], f); else a.faecher.push(f); }); return true; };
        const auffrischen = () => { const n = AS.$('#ff-noten', el); if (n) n.innerHTML = notenHtml(); const t = AS.$('#ff-termine', el); if (t) t.innerHTML = termHtml(); const b = AS.$('#ff-br', el); if (b) b.innerHTML = braucheHtml(); AS.$('#ff-s', el).textContent = schnitt(f.id) != null ? f1(schnitt(f.id)) : '–'; };
        el._auffrischen = auffrischen;
        el.onclick = e => {
          const t = e.target;
          if (t.closest('#ff-farbe')) { f.farbe = FARBEN[(FARBEN.indexOf(f.farbe) + 1) % FARBEN.length]; t.closest('#ff-farbe').style.background = f.farbe; AS.$('.ff-k', el).style.setProperty('--c', f.farbe); AS.ton('klick'); return; }
          const ww = t.closest('[data-ffw]'); if (ww) { w = +ww.dataset.ffw; AS.$$('[data-ffw]', el).forEach(x => x.classList.toggle('an', x === ww)); AS.$('#ff-br', el).innerHTML = braucheHtml(); AS.ton('klick'); return; }
          const ff = t.closest('[data-ff]')?.dataset.ff;
          if (ff === 'note') { speichern(); noteFenster(null, f.id, auffrischen); return; }
          if (ff === 'termin') { speichern(); schulTerminFenster(null, f.id, auffrischen); return; }
          const n = t.closest('[data-note]'); if (n) { noteFenster(n.dataset.note, null, auffrischen); return; }
          const p = t.closest('[data-pruef]'); if (p) { schulTerminFenster(p.dataset.pruef, null, auffrischen); return; }
        };
        const zr = AS.$('#ff-ziel', el); if (zr) zr.oninput = e => { f.ziel = Math.round(+e.target.value * 10) / 10; e.target.style.setProperty('--p', (f.ziel - 1) / 3 * 100 + '%'); AS.$('#ff-ziel-z', el).textContent = fn(f.ziel.toFixed(1)); AS.$('#ff-br', el).innerHTML = braucheHtml(); };
        AS.$('#ff-ok', el).onclick = () => { if (!speichern()) { AS.ton('fehler'); AS.$('#ff-name', el).focus(); return; } AS.ton('erledigt'); zu(); neuZeichnen(); if (!alt) fachFenster(f.id); };
        const wg = AS.$('#ff-weg', el); if (wg) wg.onclick = () => { zu(); AS.fragen(`${AS.esc(f.name)} löschen?`, 'Das Fach mit seinen Noten wird gelöscht. Termine bleiben ohne Fach erhalten.', 'Löschen', () => { AS.mitUndo(`Fach gelöscht: ${AS.esc(f.name)}`, () => aendern(a => { a.faecher = a.faecher.filter(x => x.id !== f.id); a.noten = a.noten.filter(n => n.fach !== f.id); a.pruefungen.forEach(p => { if (p.fach === f.id) p.fach = ''; }); Object.keys(a.plan.zellen).forEach(k => { if (a.plan.zellen[k] === f.id) delete a.plan.zellen[k]; }); }), neuZeichnen); neuZeichnen(); }); };
      });
  }

  /* ---------- Zeichnen und Animationen ---------- */
  function inhaltFuer(t) { return t === 'ueberblick' ? (AS.ausbildungPlus ? `<div class="ap-ue">${AS.ausbildungPlus.ueberblick()}</div>` : zeitstrahl()) : t === 'amt' ? amt() : schule(); }
  function render(art) {
    st.main.innerHTML = kopf() + `<div class="au-inhalt ${art || 'auf'}" id="au-inhalt">${inhaltFuer(st.tab)}</div>`;
    nachher(art);
  }
  function nachher(art) {
    if (st.tab === 'amt' && sortiert().length) {
      if (art === 'auf') { const i = aktuelleIndex(sortiert()); st.radZiel = i; st.radInit = true; st.rad = i + (tempo() === 1 ? 2.5 : 0); radSetzen(st.rad); radAnimieren(); const s = AS.$('#au-seite', st.main); if (s) s.innerHTML = seiteStation(sortiert()[i]); }
      else radSetzen(st.rad);
      radBedienen();
    }
    if (art === 'auf' || art === 'tab') zaehlen();
  }
  function zaehlen() {
    const p = AS.$('.zst-p', st.main);
    if (p) { const ziel = +p.dataset.zahl; hoch(p, 0, ziel, v => Math.round(v) + ' %'); }
    const p2 = AS.$('.ap-zs-p', st.main); if (p2) { const ziel = parseInt(p2.textContent) || 0; hoch(p2, 0, ziel, v => Math.round(v) + ' %'); }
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
    const RF = ['ueberblick', 'amt', 'schule'], r = RF.indexOf(t) > RF.indexOf(st.tab) ? 1 : -1, inh = AS.$('#au-inhalt', st.main);
    AS.ton('klick');
    AS.$$('#au-umsch button', st.main).forEach(b => b.classList.toggle('an', b.dataset.tab === t));
    inh.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-r * 50}px)` }], { duration: 160 * tempo(), easing: 'ease-in' }).onfinish = () => {
      st.tab = t; inh.className = 'au-inhalt still'; inh.innerHTML = inhaltFuer(st.tab);
      inh.animate([{ opacity: 0, transform: `translateX(${r * 70}px)` }, { opacity: 1, transform: 'none' }], { duration: 420 * tempo(), easing: FEDER });
      if (st.tab === 'amt' && sortiert().length && !st.radInit) { st.radInit = true; st.radZiel = aktuelleIndex(sortiert()); }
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
  function noteFenster(id, fachId, danach) {
    if (!A().faecher.length) { fachFenster(null); return; }
    const neu = !id, n = neu ? { fach: fachId || A().faecher[0].id, note: 2, gewicht: 2, art: 'Klausur', datum: Z.heute() } : { ...A().noten.find(x => x.id === id) };
    AS.fenster(`<h2 class="disp">${neu ? 'Neue Note' : 'Note'}</h2>
      <div class="feld"><label>Fach</label><div class="chips">${A().faecher.map(f => `<button class="chip ${n.fach === f.id ? 'an' : ''}" data-fach="${f.id}" style="--k:${f.farbe}"><i></i>${AS.esc(f.name)}</button>`).join('')}</div></div>
      <div class="feld" data-flach="1"><label>Note</label><input id="n-note" type="hidden" value="${n.note}"><div class="nt2" id="n-ganz">${[1, 2, 3, 4, 5, 6].map(g => `<button type="button" data-ganz="${g}" class="${Math.round(n.note) === g ? 'an' : ''}">${g}</button>`).join('')}</div>
        <div class="nt2-f" id="n-fein"></div></div>
      <div class="zeile">
        <div class="feld"><label>Gewichtung <b id="n-gew-z" class="gew-z">×${String(n.gewicht).replace('.', ',')}</b></label><div class="rg"><input type="range" id="n-gew" min="0.5" max="4" step="0.1" value="${n.gewicht}" style="--f:#3B8CFF;--p:${(n.gewicht - .5) / 3.5 * 100}%"><div class="rg-l"><span>×0,5</span><span>×4</span></div></div></div></div>
      <div class="zeile"><div class="feld"><label>Art</label><select id="n-art">${NOTEN_ARTEN.map(([o]) => `<option ${n.art === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div><div class="feld"><label>Datum</label><input id="n-datum" type="date" value="${n.datum || ''}"></div></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="n-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="n-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.onclick = e => {
          const f = e.target.closest('[data-fach]'); if (f) { n.fach = f.dataset.fach; AS.$$('[data-fach]', el).forEach(x => x.classList.toggle('an', x === f)); AS.ton('klick'); }
        };
        // Noten-Tasten: erst die ganze Note, dann fein (2+, 2, 2−)
        const fn2 = v => String((Math.round(v * 10) / 10).toFixed(1)).replace('.', ',');
        const fein = () => { const g = Math.round(n.note), opt = [[g - 0.3, g + '+'], [g, String(g)], [g + 0.3, g + '−']].filter(([v]) => v >= 1 && v <= 6); AS.$('#n-fein', el).innerHTML = opt.map(([v, t]) => `<button type="button" data-fein="${v.toFixed(1)}" class="${Math.abs(v - n.note) < .05 ? 'an' : ''}"><b>${t}</b><span>${fn2(v)}</span></button>`).join(''); AS.$('#n-note', el).value = n.note; };
        fein();
        AS.$('#n-ganz', el).onclick = e => { const b = e.target.closest('[data-ganz]'); if (!b) return; n.note = +b.dataset.ganz; AS.$$('[data-ganz]', el).forEach(x => x.classList.toggle('an', x === b)); fein(); AS.ton('klick'); };
        AS.$('#n-fein', el).onclick = e => { const b = e.target.closest('[data-fein]'); if (!b) return; n.note = +b.dataset.fein; fein(); AS.ton('klick'); };
        let letzt = n.gewicht;
        AS.$('#n-art', el).onchange = e => { if (!neu) return; const g = (NOTEN_ARTEN.find(x => x[0] === e.target.value) || [0, 1])[1]; n.gewicht = g; const r = AS.$('#n-gew', el); r.value = g; r.style.setProperty('--p', (g - .5) / 3.5 * 100 + '%'); AS.$('#n-gew-z', el).textContent = '×' + String(g).replace('.', ','); };
        AS.$('#n-gew', el).oninput = e => { n.gewicht = Math.round(+e.target.value * 10) / 10; e.target.style.setProperty('--p', (n.gewicht - .5) / 3.5 * 100 + '%'); AS.$('#n-gew-z', el).textContent = '×' + String(n.gewicht).replace('.', ','); if (n.gewicht !== letzt) { letzt = n.gewicht; AS.ton('klick'); } };
        AS.$('#n-ok', el).onclick = () => {
          n.note = Math.min(6, Math.max(1, +AS.$('#n-note', el).value || 0)); n.art = AS.$('#n-art', el).value; n.datum = AS.$('#n-datum', el).value;
          const vorher = gesamt();
          aendern(a => { if (neu) a.noten.push({ ...n, id: S.id() }); else Object.assign(a.noten.find(x => x.id === id), n); });
          AS.ton('erledigt'); zu(); neuZeichnen(); if (danach) danach();
          const z = AS.$('.ng-z', st.main), nach = gesamt();
          if (z && nach != null) { hoch(z, vorher ?? 6, nach, v => f1(v)); z.animate([{ textShadow: '0 0 0 transparent' }, { textShadow: '0 0 30px rgba(140,190,255,.9)' }, { textShadow: '0 0 0 transparent' }], { duration: 1200 }); }
        };
        const w = AS.$('#n-weg', el); if (w) w.onclick = () => { aendern(a => a.noten = a.noten.filter(x => x.id !== id)); zu(); neuZeichnen(); if (danach) danach(); AS.ton('zu'); };
      });
  }
  function schulTerminFenster(id, fachId, danach) {
    const neu = !id, alt = neu ? null : A().pruefungen.find(x => x.id === id);
    const p = neu ? { titel: '', datum: '', zeit: '', fach: fachId || '', art: 'Klassenarbeit' } : { art: 'Prüfung', zeit: '', ...alt };
    const lernAlt = p.lern ? S.d.aufgaben.find(a => a.id === p.lern) : null;
    const lernTage = lernAlt && lernAlt.faellig && p.datum ? Math.round((Z.datum(p.datum) - Z.datum(lernAlt.faellig)) / 864e5) : 3;
    AS.fenster(`<h2 class="disp">${neu ? 'Neuer Termin' : 'Termin'}</h2>
      <div class="feld"><label>Art</label><div class="chips">${ARTEN.map(([a, , ic]) => `<button class="chip ${p.art === a ? 'an' : ''}" data-art="${a}">${AS.i(ic)}${a}</button>`).join('')}</div></div>
      <div class="zeile"><div class="feld"><label>Fach</label><select id="p-fach"><option value="">keins</option>${A().faecher.map(f => `<option value="${f.id}" ${p.fach === f.id ? 'selected' : ''}>${AS.esc(f.name)}</option>`).join('')}</select></div><div class="feld"><label>Titel (optional)</label><input id="p-titel" value="${AS.esc(p.titel)}" placeholder="wird sonst aus Art und Fach gebaut" maxlength="60"></div></div>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="p-datum" type="date" value="${p.datum}"></div><div class="feld" style="flex:.6"><label>Uhrzeit</label><input id="p-zeit" type="time" value="${p.zeit || ''}"></div></div>
      <label class="lern2"><input type="checkbox" id="p-lern" ${neu ? (['Klassenarbeit', 'Test', 'Prüfung'].includes(p.art) ? 'checked' : '') : (lernAlt ? 'checked' : '')}> Lern-Aufgabe anlegen, <select id="p-lt">${[1, 2, 3, 5, 7].map(t => `<option value="${t}" ${t === lernTage ? 'selected' : ''}>${t} Tag${t > 1 ? 'e' : ''}</option>`).join('')}</select> vorher</label>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="p-weg">${AS.i('trash')}</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="p-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(600px,100%)';
        el.onclick = e => { const a = e.target.closest('[data-art]'); if (a) { p.art = a.dataset.art; AS.$$('[data-art]', el).forEach(x => x.classList.toggle('an', x === a)); if (neu) AS.$('#p-lern', el).checked = ['Klassenarbeit', 'Test', 'Prüfung'].includes(p.art); AS.ton('klick'); } };
        AS.$('#p-ok', el).onclick = () => {
          p.fach = AS.$('#p-fach', el).value; p.datum = AS.$('#p-datum', el).value; p.zeit = AS.$('#p-zeit', el).value;
          const f = fach(p.fach); p.titel = AS.$('#p-titel', el).value.trim() || (p.art + (f ? ' ' + f.name : ''));
          if (!p.datum) { AS.ton('fehler'); AS.$('#p-datum', el).focus(); return; }
          const lern = AS.$('#p-lern', el).checked, lt = +AS.$('#p-lt', el).value;
          let nid = id;
          S.aendern(d => {
            const a = d.ausbildung;
            if (neu) { nid = S.id(); a.pruefungen.push({ ...p, id: nid }); } else Object.assign(a.pruefungen.find(x => x.id === id), p);
            const pp = a.pruefungen.find(x => x.id === nid), alteAufg = pp.lern ? d.aufgaben.find(x => x.id === pp.lern) : null;
            if (lern) {
              const faellig = Z.plusTage(p.datum, -lt) < Z.heute() ? Z.heute() : Z.plusTage(p.datum, -lt), n = Z.tageBis(faellig);
              const daten = { titel: 'Lernen: ' + p.titel, faellig, spalte: n <= 0 ? 'heute' : n <= 7 ? 'woche' : 'spaeter', kat: 'schule', bezug: { typ: 'schultermin', id: nid, titel: p.titel } };
              if (alteAufg) Object.assign(alteAufg, daten); else { const aid = S.id(); d.aufgaben.push({ id: aid, erledigt: false, teile: [], notiz: '', ...daten }); pp.lern = aid; }
            } else if (alteAufg) { if (!alteAufg.erledigt) d.aufgaben = d.aufgaben.filter(x => x.id !== alteAufg.id); delete pp.lern; }
          }, 'ausbildung');
          AS.ton('erledigt'); zu(); neuZeichnen(); if (danach) danach();
          const k = AS.$(`[data-pruef="${nid}"]`, st.main); if (k) { k.classList.add('neu-p'); fliegZumKalender(k); }
          if (lern) AS.hinweis('Termin im Kalender, Lern-Aufgabe in „Aufgaben“');
        };
        const w = AS.$('#p-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Termin gelöscht: ${AS.esc(p.titel)}`, () => S.aendern(d => { const x = d.ausbildung.pruefungen.find(y => y.id === id); if (x && x.lern) d.aufgaben = d.aufgaben.filter(a => a.id !== x.lern || a.erledigt); d.ausbildung.pruefungen = d.ausbildung.pruefungen.filter(y => y.id !== id); }, 'ausbildung'), () => { neuZeichnen(); if (danach) danach(); }); neuZeichnen(); if (danach) danach(); };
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
    if (!fs.length) { fachFenster(null); return; }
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
    if (AS.ausbildungPlus && AS.ausbildungPlus.klick(e)) return;
    if (AS.ausbildungSchule && AS.ausbildungSchule.klick(e)) return;
    const t = e.target;
    const tab = t.closest('[data-tab]'); if (tab) { tabWechsel(tab.dataset.tab); return; }
    const a = t.closest('[data-a]')?.dataset.a;
    if (a === 'daten') return datenFenster();
    if (a === 'station-neu') return stationFenster(null);
    if (a === 'station-detail') return stationFenster(t.closest('[data-a]').dataset.id, AS.$('#rad .rk.mitte', st.main));
    if (a === 'block-neu') return blockFenster(null);
    if (a === 'note-neu') return noteFenster(null);
    if (a === 'faecher') return faecherFenster();
    if (a === 'pruefung-neu' || a === 'termin-neu') return schulTerminFenster(null);
    if (a === 'fach-neu') return fachFenster(null);
    const fk = t.closest('[data-fach-k]'); if (fk) return fachFenster(fk.dataset.fachK);
    if (a === 'zeiten') return zeitenFenster();
    const r = t.closest('[data-rad]');
    if (r) { const i = +r.dataset.rad; if (i === Math.round(st.radZiel)) stationFenster(sortiert()[i].id, r); else radZu(i); return; }
    const b = t.closest('[data-block]'); if (b) return blockFenster(b.dataset.block);
    const n = t.closest('[data-note]'); if (n) return noteFenster(n.dataset.note);
    const p = t.closest('[data-pruef]'); if (p) return schulTerminFenster(p.dataset.pruef);
    const z = t.closest('[data-zelle]'); if (z) return zelleWaehlen(z.dataset.zelle, z);
    const d = t.closest('[data-doc]');
    if (d) { const url = dateienLesen()[d.dataset.doc]; if (url) { const meta = (A().stationen || []).flatMap(s => s.dateien || []).find(x => x.id === d.dataset.doc); dokOeffnen(url, meta); } else AS.hinweis('Datei nicht mehr auf diesem Gerät gespeichert.'); }
  }
  let notizTimer;
  function eingabe(e) {
    const id = e.target.dataset.notiz;
    if (id) { clearTimeout(notizTimer); notizTimer = setTimeout(() => { aendern(a => a.stationen.find(x => x.id === id).notiz = e.target.value); const m = AS.$('[data-gesp]', st.main); if (m) m.textContent = 'gespeichert'; }, 500); }
  }
  /* Sichere Unterlagen (v0.45.2): nur PDF, Fotos und Office-Dokumente. Der Inhalt wird an den ersten Bytes geprüft,
     nicht nur am Namen; HTML, SVG, Skripte und Programme werden abgelehnt (eine „bild.jpg.php“ kommt nicht rein).
     Geöffnet wird mit fest gesetztem Typ (PDF oder Bild), alles andere nur heruntergeladen, nie als Webseite angezeigt. */
  const DOK_ENDUNG = /\.(pdf|png|jpe?g|webp|gif|heic|heif|docx?|xlsx?|pptx?|odt|ods|odp|txt)$/i;
  function dokArt(bytes, name) {
    const b = i => bytes[i], s = (o, t) => [...t].every((c, i) => b(o + i) === c.charCodeAt(0));
    if (s(0, '%PDF')) return 'application/pdf';
    if (b(0) === 0x89 && s(1, 'PNG')) return 'image/png';
    if (b(0) === 0xFF && b(1) === 0xD8 && b(2) === 0xFF) return 'image/jpeg';
    if (s(0, 'GIF8')) return 'image/gif';
    if (s(0, 'RIFF') && s(8, 'WEBP')) return 'image/webp';
    if (s(4, 'ftyp') && /^(heic|heix|mif1|msf1|hevc)$/.test(String.fromCharCode(b(8), b(9), b(10), b(11)))) return 'image/heic';
    if (b(0) === 0x50 && b(1) === 0x4B && /\.(docx|xlsx|pptx|odt|ods|odp)$/i.test(name)) return 'application/octet-stream'; // Office (ZIP)
    if (b(0) === 0xD0 && b(1) === 0xCF && /\.(doc|xls|ppt)$/i.test(name)) return 'application/octet-stream'; // altes Office
    if (/\.txt$/i.test(name) && ![...bytes.slice(0, 512)].some(x => x === 0) && !/<\s*(script|html|svg|iframe)/i.test(new TextDecoder().decode(bytes.slice(0, 2048)))) return 'text/plain';
    return null;
  }
  AS.dokArt = dokArt;
  function dokBlob(url, typ) { // Data-URL in Blob mit festem, geprüftem Typ
    const roh = atob(String(url).split(',')[1] || ''), u = new Uint8Array(roh.length); for (let i = 0; i < roh.length; i++) u[i] = roh.charCodeAt(i);
    const art = dokArt(u, '.' + ((typ || '').split('/')[1] || '')) || dokArt(u, 'x.pdf');
    return { blob: new Blob([u], { type: art && art !== 'application/octet-stream' ? art : 'application/octet-stream' }), art };
  }
  function dokOeffnen(url, meta) {
    if (!/^data:[^,]*;base64,/.test(String(url || ''))) { AS.hinweis('Diese Datei sieht beschädigt aus und wird nicht geöffnet.'); return; }
    const { blob, art } = dokBlob(url, meta && meta.typ), href = URL.createObjectURL(blob);
    if (art === 'application/pdf' || (art || '').startsWith('image/')) { const w = window.open(href, '_blank', 'noopener'); if (!w) location.assign(href); }
    else { const a = document.createElement('a'); a.href = href; a.download = (meta && meta.name) || 'Unterlage'; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(() => URL.revokeObjectURL(href), 60000);
  }
  function aenderung(e) {
    if (AS.ausbildungPlus && AS.ausbildungPlus.aenderung(e)) return;
    if (AS.ausbildungSchule && AS.ausbildungSchule.aenderung(e)) return;
    const sid = e.target.dataset.upload; if (!sid || !e.target.files[0]) return;
    const f = e.target.files[0];
    if (f.size > MAX_DATEI) { AS.ton('fehler'); AS.hinweis('Die Datei ist zu groß. Bis zur Cloud-Anbindung gehen hier Dateien bis 1,5 MB.'); return; }
    if (!DOK_ENDUNG.test(f.name)) { AS.ton('fehler'); AS.hinweis('Erlaubt sind PDF, Fotos und Office-Dateien.'); e.target.value = ''; return; }
    const r = new FileReader();
    r.onload = async () => {
      const kopf = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
      if (!dokArt(kopf, f.name)) { AS.ton('fehler'); AS.hinweis('Die Datei passt nicht zu ihrer Endung und wurde nicht gespeichert.'); e.target.value = ''; return; }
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
    a.bloecke.forEach(b => { const d = Z.datum(iso).getDay(); if (b.von && iso >= b.von && iso <= (b.bis || b.von) && d > 0 && d < 6) { if (AS.schulFerien && AS.schulFerien(iso)) return; const z = AS.schulZeit ? AS.schulZeit(d) : {}; l.push({ id: 'v-b-' + b.id + iso, titel: 'Berufsschule · ' + b.name, datum: iso, start: z.von || '', ende: z.von && z.bis ? z.bis : '', kat: 'schule', icon: 'graduation-cap', virtuell: true }); } });
    a.pruefungen.forEach(p => { if (p.datum === iso) { const e = p.zeit ? String(Math.min(23, +p.zeit.slice(0, 2) + 1)).padStart(2, '0') + p.zeit.slice(2) : ''; l.push({ id: 'v-p-' + p.id, titel: p.titel, datum: iso, start: p.zeit || '', ende: e, kat: 'schule', icon: artIcon(p.art), virtuell: true, seite: 'ausbildung' }); } });
    if (a.zwischen === iso) l.push({ id: 'v-zw', titel: 'Zwischenprüfung', datum: iso, start: '', ende: '', kat: 'schule', icon: 'exam', virtuell: true });
    if (a.abschluss === iso) l.push({ id: 'v-ab', titel: 'Abschlussprüfung', datum: iso, start: '', ende: '', kat: 'schule', icon: 'flag', virtuell: true });
    return l;
  };

  /* Für Nox und die Suche */
  AS.schule = {
    faecher: () => A().faecher, schnitt, gesamt, termine: schulTermine, brauche,
    fachFinden(name) { const n = String(name || '').toLowerCase().trim(); return A().faecher.find(f => f.name.toLowerCase() === n) || A().faecher.find(f => f.name.toLowerCase().includes(n) || n.includes(f.name.toLowerCase())); },
    noteEintragen({ fach: fname, note, art, gewicht, datum }) {
      const f = AS.schule.fachFinden(fname); if (!f) return null;
      const g = +gewicht > 0 ? +gewicht : (NOTEN_ARTEN.find(x => x[0] === art) || [0, 1])[1], n = { id: S.id(), fach: f.id, note: Math.min(6, Math.max(1, +String(note).replace(',', '.'))), gewicht: g, art: art || 'Klausur', datum: /^\d{4}-\d{2}-\d{2}$/.test(datum || '') ? datum : Z.heute() };
      aendern(a => a.noten.push(n), 'ausbildung'); return { fach: f, note: n, schnitt: schnitt(f.id) };
    },
    terminEintragen({ fach: fname, art, datum, zeit, titel, lernen }) {
      const f = fname ? AS.schule.fachFinden(fname) : null, id = S.id(), a0 = ARTEN.find(x => x[0].toLowerCase() === String(art || '').toLowerCase()) ? ARTEN.find(x => x[0].toLowerCase() === String(art).toLowerCase())[0] : 'Klassenarbeit';
      const p = { id, art: a0, fach: f ? f.id : '', datum, zeit: /^\d{1,2}:\d{2}$/.test(zeit || '') ? zeit.padStart(5, '0') : '', titel: titel || (a0 + (f ? ' ' + f.name : '')) };
      S.aendern(d => { d.ausbildung.pruefungen.push(p); if (lernen !== false && ['Klassenarbeit', 'Test', 'Prüfung'].includes(a0)) { const faellig = Z.plusTage(datum, -3) < Z.heute() ? Z.heute() : Z.plusTage(datum, -3), n = Z.tageBis(faellig), aid = S.id(); d.aufgaben.push({ id: aid, titel: 'Lernen: ' + p.titel, faellig, spalte: n <= 0 ? 'heute' : n <= 7 ? 'woche' : 'spaeter', erledigt: false, teile: [], notiz: '', kat: 'schule', bezug: { typ: 'schultermin', id, titel: p.titel } }); p.lern = aid; d.ausbildung.pruefungen.find(x => x.id === id).lern = aid; } }, 'ausbildung');
      return { termin: p, fach: f };
    },
    oeffnen(typ, id) { st.tab = 'schule'; if (typ === 'fach') setTimeout(() => fachFenster(id), 450); if (typ === 'schultermin') setTimeout(() => schulTerminFenster(id), 450); }
  };

  AS.ausbildungDaten = () => datenFenster();
  AS.ausbildungStation = id => stationFenster(id);
  AS.ausbildungTermin = (id, danach) => schulTerminFenster(id, null, danach);
  AS.ausbildungBlock = id => blockFenster(id);
  AS.ausbildungNeu = () => { if (AS.aktiveSeite === 'ausbildung' && st.main) neuZeichnen(); };
  AS.seiten.ausbildung = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = eingabe; m.onchange = aenderung; m.onkeydown = e => { if (AS.ausbildungSchule) AS.ausbildungSchule.taste(e); }; },
    neu: ['ausbildung', 'alles'],
    status: st
  };
})();
