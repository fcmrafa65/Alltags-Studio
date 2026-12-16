/* v0.40: Ausbildung, Etappe 1. Überblick und Amt.
   Arbeitszeiten und Arbeitstag (auch für Kalender-Label und Tagesablauf), Einrichtung in drei Schritten,
   Heute-Karte, Zeitstrahl nach Ausbildungsjahren, Urlaub, Gleitzeit, Fehltage, Vergütung, Fristen, Kontakte,
   Visitenkarte der aktuellen Station, Station abschließen, Berichtsheft-Übersicht mit Wochenbericht von Nox.
   Daten in S.d.ausbildung: arbeitszeit, schulzeit, abwesenheit, urlaubAnspruch, gleitzeit, verguetung, probezeitEnde,
   fristen, kontakte, berichte; Stationen bekommen zusammenfassung. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const A = () => S.d.ausbildung;
  const aendern = (fn, b = 'ausbildung-still') => S.aendern(d => fn(d.ausbildung), b);
  const TK = ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'], WT = [['mo', 'Mo'], ['di', 'Di'], ['mi', 'Mi'], ['do', 'Do'], ['fr', 'Fr']];
  const min = hm => hm ? +hm.slice(0, 2) * 60 + +hm.slice(3, 5) : 0;
  const hm = m => { const v = Math.abs(Math.round(m)); return (m < 0 ? '−' : '') + Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); };
  const kurzZeit = t => t ? t.replace(/^0/, '') : '';
  const fd = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric' }) : '';
  const fk = iso => iso ? Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) : '';
  const euro = v => (+v || 0).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const st = { jahr: null };

  /* ---------- Arbeitstag: Amt, Schule, Urlaub, krank oder frei ---------- */
  function abwesenAm(iso) { return (A().abwesenheit || []).find(x => x.von <= iso && iso <= (x.bis || x.von)); }
  function imBlock(iso) { return (A().bloecke || []).find(b => b.von && iso >= b.von && iso <= (b.bis || b.von)); }
  AS.schulFerien = AS.schulFerien || (() => null);
  // Unterricht an einem Wochentag: erste bis letzte belegte Stunde aus dem Stundenplan, sonst die Standardzeit
  function schulZeit(wt) {
    const a = A(), p = a.plan || { zeiten: [], zellen: {} }, k = TK[wt], belegt = [];
    (p.zeiten || []).forEach((z, n) => { if (p.zellen && p.zellen[k + '-' + n]) belegt.push(n); });
    let von = belegt.length ? (p.zeiten[belegt[0]] || [])[0] : '', bis = belegt.length ? (p.zeiten[belegt[belegt.length - 1]] || [])[1] : '';
    if (!von || !bis) { const s = a.schulzeit || {}; von = von || s.von || ''; bis = bis || s.bis || ''; }
    return { von, bis };
  }
  AS.schulZeit = schulZeit;
  AS.arbeitsTag = function (iso) {
    const a = A(); if (!a) return null;
    const wt = Z.datum(iso).getDay(); if (wt === 0 || wt === 6) return null;
    if (a.start && iso < a.start) return null; if (a.ende && iso > a.ende) return null;
    const ft = AS.feiertag && AS.feiertag(iso); if (ft && ft.frei !== false) return { art: 'frei', text: ft.name };
    const ab = abwesenAm(iso); if (ab) return { art: ab.art === 'krank' ? 'krank' : 'urlaub', text: ab.art === 'krank' ? 'Krank' : ab.art === 'sonder' ? 'Sonderurlaub' : 'Urlaub' };
    const b = imBlock(iso);
    if (b) { const f = AS.schulFerien(iso); if (f) return { art: 'frei', text: f }; const z = schulZeit(wt); return { art: 'schule', text: 'Berufsschule', von: z.von, bis: z.bis }; }
    const z = (a.arbeitszeit || {})[TK[wt]] || [];
    if (!a.start && !(a.bloecke || []).length && !z[0]) return null;
    return { art: 'amt', text: 'Amt', von: z[0] || '', bis: z[1] || '' };
  };
  AS.arbeitsZeitText = t => t && t.von && t.bis ? kurzZeit(t.von) + '–' + kurzZeit(t.bis) : '';

  /* ---------- Nox schreibt (Wochenbericht, Station abschließen) ---------- */
  AS.kiSchreiben = async function (auftrag, maxT = 1200) {
    const art = AS.ki && AS.ki.hat('claude') ? 'claude' : AS.ki && AS.ki.hat('openai') ? 'openai' : null;
    if (!art) throw new Error('Dafür braucht Nox einen KI-Zugang. Den richtest du im Studio unter „Nox und Stimme“ ein.');
    let text = '', usd = 0;
    if (art === 'claude') {
      const r = await AS.ki.holen('claude', '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: S.d.einstellungen.claude.modell || 'claude-haiku-5-5', max_tokens: maxT, messages: [{ role: 'user', content: auftrag }] }) });
      if (!r.ok) throw new Error('Nox ist gerade nicht erreichbar (' + r.status + ').');
      const j = await r.json(), u = j.usage || {}; text = (j.content || []).filter(x => x.type === 'text').map(x => x.text).join(''); usd = (u.input_tokens || 0) * 0.10 / 1e6 + (u.output_tokens || 0) * 0.50 / 1e6;
    } else {
      const r = await AS.ki.holen('openai', '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: S.d.einstellungen.openaiModell || 'gpt-4o-mini', max_tokens: maxT, messages: [{ role: 'user', content: auftrag }] }) });
      if (!r.ok) throw new Error('Nox ist gerade nicht erreichbar (' + r.status + ').');
      const j = await r.json(), u = j.usage || {}; text = ((j.choices || [])[0] || {}).message?.content || ''; usd = (u.prompt_tokens || 0) * 0.15 / 1e6 + (u.completion_tokens || 0) * 0.60 / 1e6;
    }
    if (AS.guthaben) AS.guthaben.nachAnfrage(art, usd);
    return text.trim();
  };

  /* ---------- Hilfen ---------- */
  const stationen = () => [...A().stationen].sort((a, b) => (a.von || '9999').localeCompare(b.von || '9999'));
  const aktuelleStation = () => { const h = Z.heute(); return stationen().find(s => s.von && s.von <= h && (!s.bis || s.bis >= h)); };
  const montag = iso => { const d = Z.datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z.iso(d); };
  function kw(iso) { const d = Z.datum(iso); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const j = d.getFullYear(), w1 = new Date(j, 0, 4); return { j, w: 1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7) }; }
  const wocheKey = iso => { const k = kw(iso); return k.j + '-W' + String(k.w).padStart(2, '0'); };
  function werktage(von, bis) { let n = 0; for (let t = von; t <= bis; t = Z.plusTage(t, 1)) { const wt = Z.datum(t).getDay(), ft = AS.feiertag && AS.feiertag(t); if (wt > 0 && wt < 6 && !(ft && ft.frei !== false)) n++; } return n; }
  function urlaubGenommen(jahr) {
    return (A().abwesenheit || []).filter(x => x.art === 'urlaub').reduce((s, x) => { const v = x.von < jahr + '-01-01' ? jahr + '-01-01' : x.von, b = (x.bis || x.von) > jahr + '-12-31' ? jahr + '-12-31' : (x.bis || x.von); return v <= b ? s + werktage(v, b) : s; }, 0);
  }
  function ausbildungsJahr(iso = Z.heute()) { const a = A(); if (!a.start) return 1; let n = 1; while (n < 4 && iso >= Z.iso(new Date(Z.datum(a.start).setFullYear(Z.datum(a.start).getFullYear() + n)))) n++; return Math.min(n, 3); }
  function gleitSaldo() {
    const g = A().gleitzeit || {}; let s = +g.start || 0;
    Object.entries(g.tage || {}).forEach(([iso, z]) => { if (iso > Z.heute()) return; const t = AS.arbeitsTag(iso); if (!t || t.art !== 'amt' || !t.von || !t.bis) return; s += (min(z[1]) - min(z[0])) - (min(t.bis) - min(t.von)); });
    return s;
  }
  function zahltag() {
    const v = A().verguetung || {}; if (!v.tag && v.tag !== 0) return null;
    const naechster = (j, m) => { const letzter = new Date(j, m + 1, 0).getDate(); let d = new Date(j, m, v.tag ? Math.min(+v.tag, letzter) : letzter); while (d.getDay() === 0 || d.getDay() === 6 || (AS.feiertag && AS.feiertag(Z.iso(d)))) d.setDate(d.getDate() - 1); return Z.iso(d); };
    const h = new Date(); let iso = naechster(h.getFullYear(), h.getMonth()); if (iso < Z.heute()) { const n = new Date(h.getFullYear(), h.getMonth() + 1, 1); iso = naechster(n.getFullYear(), n.getMonth()); }
    return iso;
  }
  const inTagen = iso => { const n = Z.tageBis(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n < 0 ? 'vorbei' : n < 14 ? `in ${n} Tagen` : n < 70 ? `in ${Math.round(n / 7)} Wochen` : fd(iso); };
  const dringend = iso => { const n = Z.tageBis(iso); return n <= 3 ? 'rot' : n <= 10 ? 'gelb' : ''; };

  /* ---------- Einrichtung in drei Schritten ---------- */
  function einrichtung() {
    const a = A();
    return `<section class="glas ap-ein"><div class="ap-ein-k"><span class="ap-ein-i">${AS.i('graduation-cap')}</span><div><h2 class="disp">Richte deine Ausbildung ein</h2><p class="mini">Drei kurze Schritte, danach füllt sich die Seite von selbst.</p></div></div>
      <ol class="ap-schritte">
        <li class="${a.start ? 'ok' : ''}"><b>Zeitraum</b><span class="mini">Beginn und Ende der Ausbildung</span><button class="btn klein" data-ap="daten">${a.start ? AS.i('check') + fd(a.start) + ' bis ' + fd(a.ende) : AS.i('pencil-simple') + 'Eintragen'}</button></li>
        <li class="${a.stationen.length ? 'ok' : ''}"><b>Aktuelle Station</b><span class="mini">Wo bist du gerade im Amt?</span><button class="btn klein" data-ap="station">${a.stationen.length ? AS.i('check') + AS.esc(a.stationen[0].name) : AS.i('plus') + 'Station anlegen'}</button></li>
        <li class="${a.bloecke.length ? 'ok' : ''}"><b>Blockwochen</b><span class="mini">Selbst eintragen oder den Blockplan als Foto oder Screenshot hochladen, Nox liest die Termine heraus</span><span class="ap-zwei"><button class="btn klein" data-ap="block">${a.bloecke.length ? AS.i('check') + a.bloecke.length + ' Blöcke' : AS.i('plus') + 'Eintragen'}</button><label class="btn klein">${AS.i('camera')}Blockplan lesen<input type="file" accept="image/*" data-ap-blockplan hidden></label></span></li>
      </ol>${a.start ? `<div class="ap-ein-f"><button class="btn" data-ap="ein-fertig">Später ergänzen, zum Überblick${AS.i('caret-right')}</button></div>` : ''}</section>`;
  }

  /* ---------- Heute-Karte ---------- */
  function heuteKarte() {
    const h = Z.heute(), t = AS.arbeitsTag(h), s = aktuelleStation(), a = A();
    const naechsterBlock = [...a.bloecke].filter(b => b.von > h).sort((x, y) => x.von.localeCompare(y.von))[0];
    const pr = [...a.pruefungen].filter(p => p.datum >= h).sort((x, y) => x.datum.localeCompare(y.datum))[0];
    let titel, zeile2 = '';
    if (!t) titel = Z.datum(h).getDay() % 6 === 0 ? 'Heute: Wochenende' : 'Heute: frei';
    else if (t.art === 'amt') { titel = 'Heute: Amt'; zeile2 = s ? `${AS.esc(s.name)}${s.raum ? ' · Raum ' + AS.esc(s.raum) : ''}${s.person ? ' · ' + AS.esc(s.person) : ''}` : 'Noch keine Station für heute eingetragen'; }
    else if (t.art === 'schule') { titel = 'Heute: Berufsschule'; const ft = AS.schulHeute ? AS.schulHeute() : ''; zeile2 = ft || 'Stundenplan im Reiter Berufsschule'; }
    else titel = 'Heute: ' + t.text;
    const hinweise = [naechsterBlock ? `Nächster Schulblock ${inTagen(naechsterBlock.von)}` : '', pr ? `${AS.esc(pr.titel)} ${inTagen(pr.datum)}` : ''].filter(Boolean).join(' · ');
    return `<section class="glas ap-heute ap-${t ? t.art : 'frei'}"><div class="ap-h-k"><span class="ap-h-i">${AS.i(t && t.art === 'schule' ? 'graduation-cap' : t && t.art === 'amt' ? 'buildings' : t && t.art === 'krank' ? 'first-aid' : 'sun')}</span><b>${titel}</b>${t && t.von ? `<span class="ap-h-z">${kurzZeit(t.von)} bis ${kurzZeit(t.bis)}</span>` : ''}</div>
      ${zeile2 ? `<p class="ap-h-2">${zeile2}</p>` : ''}${hinweise ? `<p class="mini ap-h-3">${hinweise}</p>` : ''}</section>`;
  }

  /* ---------- Zeitstrahl nach Ausbildungsjahren ---------- */
  function zeitstrahl() {
    const a = A(), h = Z.heute();
    if (!a.start || !a.ende) return '';
    const s0 = Z.datum(a.start), s1 = Z.datum(a.ende), ges = s1 - s0, jahre = Math.max(1, Math.ceil((s1 - s0) / 3.156e10 - .02));
    if (st.jahr == null) st.jahr = Math.min(jahre, ausbildungsJahr()) - 1;
    const j0 = new Date(s0); j0.setFullYear(j0.getFullYear() + st.jahr); const j1 = new Date(j0); j1.setFullYear(j1.getFullYear() + 1); j1.setDate(j1.getDate() - 1);
    const a0 = Z.iso(j0), a1 = Z.iso(j1 > s1 ? s1 : j1), span = Z.datum(a1) - Z.datum(a0) || 1;
    const x = iso => Math.max(0, Math.min(100, (Z.datum(iso) - Z.datum(a0)) / span * 100));
    const sicht = (v, b) => (b || v) >= a0 && v <= a1;
    const proz = Math.max(0, Math.min(100, Math.round((Z.datum(h) - s0) / ges * 100)));
    const seg = (cls, l, f) => l.map(e => f(e, x(e.von), x(e.bis || e.von))).join('');
    const monate = []; for (let m = 0; m < 12; m++) { const d = new Date(j0); d.setMonth(d.getMonth() + m); monate.push(`<span style="left:${(m + .5) / 12 * 100}%">${Z.MONATE[d.getMonth()].slice(0, 3)}</span>`); }
    const st0 = stationen().filter(s => s.von && sicht(s.von, s.bis || a.ende));
    const bl = a.bloecke.filter(b => b.von && sicht(b.von, b.bis));
    /* Überschneidungen rutschen in eine weitere Zeile */
    const zeilen = (l, ende) => { const z = []; l.slice().sort((p, q) => p.von.localeCompare(q.von)).forEach(e => { const b = ende(e); let i = z.findIndex(r => r[r.length - 1].b < e.von); if (i < 0) { z.push([]); i = z.length - 1; } z[i].push({ e, b }); }); return z.map(r => r.map(x => x.e)); };
    const stZ = zeilen(st0, s => s.bis || a.ende), blZ = zeilen(bl, b => b.bis || b.von);
    const pr = [...a.pruefungen.map(p => ({ von: p.datum, name: p.titel })), a.zwischen ? { von: a.zwischen, name: 'Zwischenprüfung', gross: true } : null, a.abschluss ? { von: a.abschluss, name: 'Abschlussprüfung', gross: true } : null].filter(p => p && p.von && sicht(p.von)).sort((p, q) => p.von.localeCompare(q.von));
    /* Prüfungen innerhalb von 14 Tagen werden ein Punkt mit Zahl */
    const gruppen = []; pr.forEach(p => { const g = gruppen[gruppen.length - 1]; if (g && (Z.datum(p.von) - Z.datum(g[0].von)) / 864e5 <= 14) g.push(p); else gruppen.push([p]); });
    if (st.prOffen != null && !gruppen[st.prOffen]) st.prOffen = null;
    const kurz = (s, l, r) => (r - l) < 12;
    const stSeg = s => { const l = x(s.von), r = s.bis ? x(s.bis) : x(a1); return `<button class="ap-seg st ${s.von <= h && (!s.bis || s.bis >= h) ? 'akt' : ''} ${kurz(s, l, r) ? 'kurz' : ''}" style="left:${l}%;width:calc(${Math.max(1.5, r - l)}% - 3px)" data-ap-station="${s.id}" title="${AS.esc(s.name)}" aria-label="${AS.esc(s.name)}">${AS.esc(kurz(s, l, r) ? s.name.slice(0, 3) : s.name)}</button>`; };
    const blSeg = b => { const l = x(b.von), r = x(b.bis); return `<button class="ap-seg bl ${b.von <= h && b.bis >= h ? 'akt' : ''}" style="left:${l}%;width:calc(${Math.max(1.2, r - l)}% - 3px)" data-block="${b.id}" title="${AS.esc(b.name)}">${AS.esc(r - l < 8 ? '' : b.name)}</button>`; };
    const offen = st.prOffen != null ? gruppen[st.prOffen] : null;
    return `<section class="glas ap-zs"><div class="ap-zs-k"><b>Deine Ausbildung</b><span class="mini">${fd(a.start)} bis ${fd(a.ende)}</span><span class="disp ap-zs-p">${proz} %</span></div>
      <div class="ap-zs-mini" title="Ganze Ausbildung"><i style="width:${proz}%"></i><b style="left:${(Z.datum(a0) - s0) / ges * 100}%;width:${span / ges * 100}%"></b></div>
      <div class="ap-zs-j" role="tablist">${[...Array(jahre)].map((_, i) => `<button class="${i === st.jahr ? 'an' : ''}" data-ap-jahr="${i}" role="tab">${i + 1}. Jahr</button>`).join('')}</div>
      <div class="ap-zs-b" data-ap-wisch><div class="ap-zs-m">${monate.join('')}</div>
        ${(stZ.length ? stZ : [[]]).map(r => `<div class="ap-zs-s">${r.map(stSeg).join('')}</div>`).join('')}
        ${(blZ.length ? blZ : [[]]).map(r => `<div class="ap-zs-s">${r.map(blSeg).join('')}</div>`).join('')}
        <div class="ap-zs-s pr">${gruppen.map((g, i) => { const gross = g.some(p => p.gross); return `<button class="ap-pp ${gross ? 'gross' : ''} ${st.prOffen === i ? 'an' : ''}" style="left:${x(g[0].von)}%" data-ap-pr="${i}" aria-label="${g.map(p => AS.esc(p.name) + ' ' + fd(p.von)).join(', ')}">${gross ? AS.i('star') : g.length > 1 ? g.length : ''}${gross && g.length > 1 ? `<small>${g.length}</small>` : ''}</button>`; }).join('')}</div>
        ${h >= a0 && h <= a1 ? `<i class="ap-zs-du" style="left:${x(h)}%"><span>heute</span></i>` : ''}</div>
      ${offen ? `<div class="ap-pp-liste">${offen.map(p => `<div class="ap-z"><span>${p.gross ? AS.i('star') : ''}${AS.esc(p.name)}</span><span class="ap-pill ${dringend(p.von)}">${fd(p.von)}</span></div>`).join('')}</div>` : ''}
      <div class="legende"><span><i style="background:#3B8CFF"></i>Stationen</span><span><i style="background:#9B8CFF"></i>Berufsschule</span><span><i style="background:#FFD36A"></i>Prüfungen, antippen für Details</span></div></section>`;
  }

  /* ---------- Konten: Urlaub, Gleitzeit, Fehltage, Vergütung ---------- */
  function konten() {
    const a = A(), j = new Date().getFullYear(), anspruch = +a.urlaubAnspruch || 0, gen = urlaubGenommen(j), rest = anspruch - gen;
    const krank = (a.abwesenheit || []).filter(x => x.art === 'krank'), seitJahr = (() => { const d = Z.datum(a.start || Z.heute()); d.setFullYear(d.getFullYear() + ausbildungsJahr() - 1); return Z.iso(d); })();
    const krankTage = krank.filter(x => (x.bis || x.von) >= seitJahr).reduce((s, x) => s + werktage(x.von < seitJahr ? seitJahr : x.von, x.bis || x.von), 0), attest = krank.filter(x => x.attest && (x.bis || x.von) >= seitJahr).length;
    const sal = gleitSaldo(), v = a.verguetung || {}, betrag = (v.jahre || [])[ausbildungsJahr() - 1], zt = zahltag();
    const k = (id, titel, wert, unter, bar) => `<button class="glas ap-konto" data-ap="${id}"><span class="mini">${titel}</span><b class="disp">${wert}</b><span class="mini">${unter}</span>${bar != null ? `<i class="ap-bar"><b style="width:${Math.max(0, Math.min(100, bar))}%"></b></i>` : ''}</button>`;
    return `<div class="ap-konten">
      ${k('urlaub', 'Urlaub ' + j, anspruch ? rest : '–', anspruch ? `von ${anspruch} Tagen übrig` : 'Anspruch eintragen', anspruch ? rest / anspruch * 100 : null)}
      ${k('gleitzeit', 'Gleitzeit', Object.keys((a.arbeitszeit || {})).length ? hm(sal) : '–', Object.keys((a.arbeitszeit || {})).length ? 'Std Saldo' : 'Arbeitszeiten eintragen', null)}
      ${k('fehltage', 'Fehltage', krankTage, `krank im ${ausbildungsJahr()}. Jahr${attest ? ` · ${attest} mit Attest` : ''}`, null)}
      ${k('verguetung', 'Vergütung', betrag ? euro(betrag) : '–', betrag ? `brutto${zt ? ' · Zahltag ' + inTagen(zt) : ''}` : 'Beträge eintragen', null)}</div>`;
  }

  /* ---------- Fristen ---------- */
  function fristen() {
    const a = A(), h = Z.heute(), l = [];
    a.pruefungen.filter(p => p.datum >= h).forEach(p => l.push({ titel: p.titel, datum: p.datum, auto: true }));
    if (a.zwischen && a.zwischen >= h) l.push({ titel: 'Zwischenprüfung', datum: a.zwischen, auto: true });
    if (a.abschluss && a.abschluss >= h) l.push({ titel: 'Abschlussprüfung', datum: a.abschluss, auto: true });
    if (a.probezeitEnde && a.probezeitEnde >= h) l.push({ titel: 'Probezeit endet', datum: a.probezeitEnde, auto: true });
    const wk = wocheKey(h), fr = Z.plusTage(montag(h), 4); if (a.start && !(a.berichte || {})[wk]) l.push({ titel: 'Berichtsheft KW ' + kw(h).w, datum: fr, auto: true, bh: wk });
    (a.fristen || []).filter(f => f.datum >= h).forEach(f => l.push(f));
    const z = l.sort((x, y) => x.datum.localeCompare(y.datum)).slice(0, 6);
    return `<section class="glas wg-k ap-fr"><h3>${AS.i('alarm')}Wichtige Fristen<button class="rund" data-ap="frist-neu" title="Frist hinzufügen">${AS.i('plus')}</button></h3>
      ${z.map(f => `<div class="ap-z" ${f.id ? `data-ap-frist="${f.id}"` : f.bh ? `data-ap-woche="${f.bh}"` : ''}><span>${AS.esc(f.titel)}</span><span class="ap-pill ${dringend(f.datum)}">${inTagen(f.datum)}</span></div>`).join('') || '<p class="mini">Keine Fristen. Prüfungen und Abgaben erscheinen hier automatisch.</p>'}</section>`;
  }

  /* ---------- Kontakte ---------- */
  function kontakte() {
    const l = A().kontakte || [];
    return `<section class="glas wg-k ap-ko"><h3>${AS.i('address-book')}Kontakte<button class="rund" data-ap="kontakt-neu" title="Kontakt hinzufügen">${AS.i('plus')}</button></h3>
      ${l.map(k => `<div class="ap-z ap-kz"><button class="ap-kn" data-ap-kontakt="${k.id}"><b>${AS.esc(k.rolle || 'Kontakt')}</b><span>${AS.esc(k.name || '')}</span></button><span class="ap-kl">${k.telefon ? `<a class="rund" href="tel:${AS.esc(k.telefon.replace(/[^\d+]/g, ''))}" aria-label="Anrufen">${AS.i('phone')}</a>` : ''}${k.mail ? `<a class="rund" href="mailto:${AS.esc(k.mail)}" aria-label="Mail schreiben">${AS.i('envelope-simple')}</a>` : ''}</span></div>`).join('') || '<p class="mini">Ausbildungsleitung, Lehrkräfte, Mitazubis: alle an einem Ort, mit einem Tipp anrufen oder schreiben.</p>'}</section>`;
  }

  /* ---------- Überblick ---------- */
  function ueberblick() {
    const a = A();
    if (!a.start || !a.stationen.length || !a.bloecke.length) { if (!a.einrichtungFertig) return einrichtung() + (a.start ? zeitstrahl() : ''); }
    return heuteKarte() + zeitstrahl() + konten() + `<div class="ap-zwei-sp">${fristen()}${kontakte()}</div>`;
  }

  /* ---------- Amt: Visitenkarte, Berichtsheft, Arbeitszeiten ---------- */
  function visitenkarte() {
    const s = aktuelleStation(); if (!s) return '';
    const h = Z.heute(), w = s.von ? Math.floor(Z.tageBis(s.von) * -1 / 7) + 1 : 0, gesW = s.von && s.bis ? Math.max(1, Math.ceil((Z.datum(s.bis) - Z.datum(s.von)) / 6.048e8)) : 0;
    return `<section class="glas ap-vk"><div class="ap-vk-k"><span class="ap-vk-i">${AS.i('identification-card')}</span><div><span class="mini">Aktuelle Station${gesW ? ` · Woche ${Math.min(w, gesW)} von ${gesW}` : ''}</span><h2 class="disp">${AS.esc(s.name)}</h2>${s.bereich ? `<span class="mini">${AS.esc(s.bereich)}</span>` : ''}</div></div>
      <div class="ap-vk-d">${s.person ? `<span>${AS.i('user')}${AS.esc(s.person)}${s.rolle ? ' · ' + AS.esc(s.rolle) : ''}</span>` : ''}${s.raum ? `<span>${AS.i('door')}Raum ${AS.esc(s.raum)}</span>` : ''}${s.zeiten ? `<span>${AS.i('clock')}${AS.esc(s.zeiten)}</span>` : ''}
        ${s.telefon ? `<a href="tel:${AS.esc(s.telefon.replace(/[^\d+]/g, ''))}">${AS.i('phone')}${AS.esc(s.telefon)}</a>` : ''}${s.mail ? `<a href="mailto:${AS.esc(s.mail)}">${AS.i('envelope-simple')}${AS.esc(s.mail)}</a>` : ''}</div>
      <div class="ap-vk-f"><button class="btn klein" data-a="station-detail" data-id="${s.id}">${AS.i('pencil-simple')}Bearbeiten</button><button class="btn klein" data-ap="station-ende" data-id="${s.id}">${AS.i('flag-checkered')}Station abschließen</button></div></section>`;
  }
  function berichtsheft() {
    const a = A(); if (!a.start) return '';
    const h = Z.heute(), b = a.berichte || {}, wochen = [];
    for (let t = montag(a.start); t <= h; t = Z.plusTage(t, 7)) wochen.push(t);
    const letzte = wochen.slice(-12), fehlen = wochen.filter(t => t < montag(h) && !(b[wocheKey(t)] || {}).status).length;
    return `<section class="glas wg-k ap-bh"><h3>${AS.i('notebook')}Berichtsheft<span class="mini">${fehlen ? `<b class="ap-rot">${fehlen} Woche${fehlen > 1 ? 'n' : ''} fehlt${fehlen > 1 ? 'en' : ''}</b>` : 'alles nachgetragen'}</span></h3>
      <div class="ap-wk">${letzte.map(t => { const k = wocheKey(t), s = (b[k] || {}).status, jetzt = t === montag(h); return `<button class="${s || (jetzt ? 'wk-jetzt' : 'fehlt')}" data-ap-woche="${k}" data-montag="${t}" title="KW ${kw(t).w}: ${s === 'abgezeichnet' ? 'abgezeichnet' : s === 'geschrieben' ? 'geschrieben' : jetzt ? 'diese Woche' : 'fehlt'}"><span>${kw(t).w}</span></button>`; }).join('')}</div>
      <div class="legende"><span><i style="background:#5FD39A"></i>abgezeichnet</span><span><i style="background:#6FB8FF"></i>geschrieben</span><span><i style="background:#FF6B6B"></i>fehlt</span></div>
      <button class="btn" data-ap-woche="${wocheKey(h)}" data-montag="${montag(h)}">${AS.i('sparkle')}Wochenbericht dieser Woche</button></section>`;
  }
  function arbeitszeitKarte() {
    const az = A().arbeitszeit || {}, gesetzt = WT.filter(([k]) => az[k] && az[k][0]);
    const text = gesetzt.length ? WT.map(([k, n]) => az[k] && az[k][0] ? `${n} ${kurzZeit(az[k][0])}–${kurzZeit(az[k][1])}` : `${n} frei`).join(' · ') : 'Noch keine Arbeitszeiten. Sie stehen dann im Kalender als Label und im Tagesablauf.';
    const t = AS.arbeitsTag(Z.heute()), heuteAnders = ((A().gleitzeit || {}).tage || {})[Z.heute()];
    return `<section class="glas wg-k ap-az"><h3>${AS.i('clock')}Arbeitszeiten<button class="btn klein" data-ap="arbeitszeit">${AS.i('pencil-simple')}Ändern</button></h3><p class="ap-az-t">${text}</p>
      ${t && t.art === 'amt' && t.von ? `<div class="ap-z"><span>Heute ${heuteAnders ? `${kurzZeit(heuteAnders[0])} bis ${kurzZeit(heuteAnders[1])} gearbeitet` : 'wie geplant'}</span><button class="btn klein" data-ap="heute-anders">${AS.i('pencil-simple')}${heuteAnders ? 'Ändern' : 'Heute anders'}</button></div>` : ''}</section>`;
  }
  function amtOben() { return visitenkarte(); }
  function amtUnten() { return `<div class="ap-zwei-sp">${berichtsheft()}${arbeitszeitKarte()}</div>`; }

  /* ---------- Fenster ---------- */
  const feld = (id, l, w = '', typ = 'text', extra = '') => `<div class="feld"><label>${l}</label><input id="${id}" type="${typ}" value="${AS.esc(w ?? '')}" ${extra}></div>`;
  function arbeitszeitFenster() {
    const az = JSON.parse(JSON.stringify(A().arbeitszeit || {})), sz = A().schulzeit || {};
    AS.fenster(`<h2 class="disp">Arbeitszeiten</h2><p class="mini" style="margin-top:-6px">Leer lassen heißt frei. Sie erscheinen im Kalender als Label neben der Tageszahl, nicht als Termin.</p>
      <div class="ap-azf">${WT.map(([k, n]) => `<div class="ap-azz"><b>${n}</b><input type="time" data-az="${k}-0" value="${(az[k] || [])[0] || ''}"><span>bis</span><input type="time" data-az="${k}-1" value="${(az[k] || [])[1] || ''}"></div>`).join('')}</div>
      <button class="btn klein" id="az-alle">${AS.i('copy')}Montag für alle Tage übernehmen</button>
      <h3 class="kf-h" style="margin-top:16px">Berufsschule</h3><p class="mini">Die Uhrzeit kommt aus dem Stundenplan (erste bis letzte belegte Stunde). Für Tage ohne Stundenplan gilt diese Standardzeit:</p>
      <div class="ap-azz"><b>Schule</b><input type="time" id="sz-von" value="${sz.von || ''}"><span>bis</span><input type="time" id="sz-bis" value="${sz.bis || ''}"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="az-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#az-alle', el).onclick = () => { const v = AS.$('[data-az="mo-0"]', el).value, b = AS.$('[data-az="mo-1"]', el).value; WT.forEach(([k]) => { if (k === 'fr' && AS.$('[data-az="fr-0"]', el).value) return; AS.$(`[data-az="${k}-0"]`, el).value = v; AS.$(`[data-az="${k}-1"]`, el).value = b; }); AS.ton('klick'); };
      AS.$('#az-ok', el).onclick = () => {
        const neu = {}; WT.forEach(([k]) => { const v = AS.$(`[data-az="${k}-0"]`, el).value, b = AS.$(`[data-az="${k}-1"]`, el).value; if (v && b) neu[k] = [v, b]; });
        aendern(a => { a.arbeitszeit = neu; a.schulzeit = { von: AS.$('#sz-von', el).value, bis: AS.$('#sz-bis', el).value }; }, 'ausbildung');
        AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu();
      };
    });
  }
  function heuteAnders() {
    const h = Z.heute(), t = AS.arbeitsTag(h), alt = ((A().gleitzeit || {}).tage || {})[h] || [t.von, t.bis];
    AS.fenster(`<h2 class="disp">Heute gearbeitet</h2><p class="mini" style="margin-top:-6px">Geplant ${kurzZeit(t.von)} bis ${kurzZeit(t.bis)}. Die Abweichung geht ins Gleitzeit-Konto.</p>
      <div class="ap-azz"><b>Heute</b><input type="time" id="ha-v" value="${alt[0]}"><span>bis</span><input type="time" id="ha-b" value="${alt[1]}"></div>
      <div class="fuss"><button class="btn" id="ha-weg">Wie geplant</button><span class="platz"></span><button class="btn voll" id="ha-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      const fertig = v => { aendern(a => { a.gleitzeit = a.gleitzeit || { start: 0, tage: {} }; a.gleitzeit.tage = a.gleitzeit.tage || {}; if (v) a.gleitzeit.tage[h] = v; else delete a.gleitzeit.tage[h]; }, 'ausbildung'); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
      AS.$('#ha-ok', el).onclick = () => { const v = AS.$('#ha-v', el).value, b = AS.$('#ha-b', el).value; if (!v || !b || b <= v) { AS.ton('fehler'); return; } fertig([v, b]); };
      AS.$('#ha-weg', el).onclick = () => fertig(null);
    });
  }
  function abwesenheitFenster(art) {
    const a = A(), l = (a.abwesenheit || []).filter(x => art === 'urlaub' ? x.art !== 'krank' : x.art === 'krank').sort((x, y) => y.von.localeCompare(x.von));
    const istU = art === 'urlaub';
    AS.fenster(`<h2 class="disp">${istU ? 'Urlaub' : 'Fehltage'}</h2>
      ${istU ? `<div class="zeile">${feld('ab-anspruch', 'Urlaubsanspruch pro Jahr (Tage)', a.urlaubAnspruch || '', 'number', 'min="0" max="60" inputmode="numeric"')}${feld('ab-gleit', 'Gleitzeit-Startsaldo (Minuten)', (a.gleitzeit || {}).start || '', 'number', 'inputmode="numeric"')}</div>` : '<p class="mini" style="margin-top:-6px">Beim Eintragen für heute legt die App eine Erinnerung an, der Ausbildungsleitung Bescheid zu geben. Ob und ab wann du ein Attest brauchst, regelt dein Betrieb.</p>'}
      <div class="ap-abl">${l.map(x => `<div class="ap-z"><span>${fd(x.von)}${x.bis && x.bis !== x.von ? ' bis ' + fd(x.bis) : ''} · ${werktage(x.von, x.bis || x.von)} Tag${werktage(x.von, x.bis || x.von) === 1 ? '' : 'e'}${x.art === 'sonder' ? ' · Sonderurlaub' : ''}${x.attest ? ' · Attest' : ''}</span><button class="rund klein" data-abweg="${x.id}" aria-label="Löschen">${AS.i('trash')}</button></div>`).join('') || '<p class="mini">Noch nichts eingetragen.</p>'}</div>
      <h3 class="kf-h">Neu eintragen</h3><div class="zeile">${feld('ab-von', 'Von', Z.heute(), 'date')}${feld('ab-bis', 'Bis', Z.heute(), 'date')}</div>
      <div class="chips" id="ab-art">${istU ? `<button class="chip an" data-abart="urlaub" style="--k:#5FD39A">Urlaub</button><button class="chip" data-abart="sonder" style="--k:#4FD1E8">Sonderurlaub</button>` : `<button class="chip an" data-abart="krank" style="--k:#FF6B6B">Krank</button><label class="chip"><input type="checkbox" id="ab-attest"> mit Attest</label>`}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="ab-ok">${AS.i('plus')}Eintragen</button></div>`, (el, zu) => {
      let artW = istU ? 'urlaub' : 'krank';
      el.onclick = e => {
        const c = e.target.closest('[data-abart]'); if (c) { artW = c.dataset.abart; AS.$$('[data-abart]', el).forEach(x => x.classList.toggle('an', x === c)); AS.ton('klick'); }
        const w = e.target.closest('[data-abweg]'); if (w) { aendern(a => a.abwesenheit = a.abwesenheit.filter(x => x.id !== w.dataset.abweg), 'ausbildung'); AS.ton('zu'); zu(); abwesenheitFenster(art); }
      };
      const sp = () => { if (istU) aendern(a => { a.urlaubAnspruch = +AS.$('#ab-anspruch', el).value || 0; a.gleitzeit = a.gleitzeit || { tage: {} }; a.gleitzeit.start = +AS.$('#ab-gleit', el).value || 0; }); };
      AS.$('#ab-ok', el).onclick = () => {
        const v = AS.$('#ab-von', el).value, b = AS.$('#ab-bis', el).value || v; if (!v || b < v) { AS.ton('fehler'); return; }
        sp(); const eintrag = { id: S.id(), art: artW, von: v, bis: b, attest: !istU && AS.$('#ab-attest', el).checked };
        aendern(a => (a.abwesenheit = a.abwesenheit || []).push(eintrag), 'ausbildung');
        if (artW === 'krank' && v <= Z.heute() && Z.heute() <= b && S.d.erinnerungen) {
          const jetzt = new Date(Date.now() + 15 * 60000), z = String(jetzt.getHours()).padStart(2, '0') + ':' + String(jetzt.getMinutes()).padStart(2, '0');
          S.aendern(d => d.erinnerungen.push({ id: S.id(), titel: 'Krankmeldung: Ausbildungsleitung Bescheid geben', liste: 'erinnerungen', faellig: Z.heute(), zeit: z, erinnerung: { datum: Z.heute(), zeit: z }, dringend: true, erledigt: false, erstellt: new Date().toISOString() }), 'erinnerungen');
          AS.hinweis('Eingetragen. Erinnerung zur Krankmeldung ist gesetzt.');
        } else AS.hinweis('Eingetragen');
        AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu();
      };
      const zuOrig = el.querySelector('[data-zu]'); if (zuOrig) zuOrig.addEventListener('click', sp, true);
    });
  }
  function verguetungFenster() {
    const a = A(), v = a.verguetung || {}, j = v.jahre || [];
    AS.fenster(`<h2 class="disp">Vergütung</h2><p class="mini" style="margin-top:-6px">Brutto pro Monat, so wie es in deinem Vertrag steht.</p>
      <div class="zeile">${[0, 1, 2].map(i => feld('vg-' + i, (i + 1) + '. Jahr (€)', j[i] || '', 'number', 'step="0.01" inputmode="decimal"')).join('')}</div>
      <div class="feld"><label>Zahltag</label><div class="chips" id="vg-art"><button class="chip ${!v.tag ? 'an' : ''}" data-vg="0" style="--k:#5FD39A">Letzter Werktag im Monat</button><button class="chip ${v.tag ? 'an' : ''}" data-vg="1" style="--k:#5FD39A">Fester Tag</button></div><input id="vg-tag" type="number" min="1" max="31" value="${v.tag || ''}" placeholder="z. B. 15" ${v.tag ? '' : 'hidden'} style="margin-top:8px"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="vg-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      let fest = !!v.tag;
      el.onclick = e => { const c = e.target.closest('[data-vg]'); if (!c) return; fest = c.dataset.vg === '1'; AS.$$('[data-vg]', el).forEach(x => x.classList.toggle('an', x === c)); AS.$('#vg-tag', el).hidden = !fest; AS.ton('klick'); };
      AS.$('#vg-ok', el).onclick = () => { aendern(a => { a.verguetung = { jahre: [0, 1, 2].map(i => +String(AS.$('#vg-' + i, el).value).replace(',', '.') || 0), tag: fest ? Math.min(31, Math.max(1, +AS.$('#vg-tag', el).value || 1)) : 0 }; }, 'ausbildung'); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  function fristFenster(id) {
    const alt = id && (A().fristen || []).find(f => f.id === id), f = alt ? { ...alt } : { titel: '', datum: '' };
    AS.fenster(`<h2 class="disp">${alt ? 'Frist' : 'Neue Frist'}</h2>${feld('fr-t', 'Was?', f.titel, 'text', 'maxlength="60" placeholder="z. B. Anmeldung Zwischenprüfung"')}${feld('fr-d', 'Bis wann?', f.datum, 'date')}
      ${!alt ? feld('fr-p', 'Probezeit endet (optional, einmalig)', A().probezeitEnde || '', 'date') : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="fr-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="fr-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#fr-ok', el).onclick = () => {
        const t = AS.$('#fr-t', el).value.trim(), d = AS.$('#fr-d', el).value, p = AS.$('#fr-p', el);
        if (p) aendern(a => a.probezeitEnde = p.value);
        if (t && d) aendern(a => { a.fristen = a.fristen || []; if (alt) Object.assign(a.fristen.find(x => x.id === id), { titel: t, datum: d }); else a.fristen.push({ id: S.id(), titel: t, datum: d }); }, 'ausbildung');
        else if (!p || !p.value) { AS.ton('fehler'); return; }
        AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu();
      };
      const w = AS.$('#fr-weg', el); if (w) w.onclick = () => { aendern(a => a.fristen = a.fristen.filter(x => x.id !== id), 'ausbildung'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  function kontaktFenster(id) {
    const alt = id && (A().kontakte || []).find(k => k.id === id), k = alt ? { ...alt } : { rolle: '', name: '', telefon: '', mail: '', notiz: '' };
    AS.fenster(`<h2 class="disp">${alt ? 'Kontakt' : 'Neuer Kontakt'}</h2>
      <div class="chips" style="margin-bottom:10px">${['Ausbildungsleitung', 'Ausbilder', 'Lehrkraft', 'Klassenlehrer', 'Mitazubi', 'Personalrat', 'JAV'].map(r => `<button class="chip" data-kr="${r}" style="--k:#5FD39A">${r}</button>`).join('')}</div>
      <div class="zeile">${feld('ko-r', 'Rolle', k.rolle, 'text', 'maxlength="40"')}${feld('ko-n', 'Name', k.name, 'text', 'maxlength="60"')}</div>
      <div class="zeile">${feld('ko-t', 'Telefon', k.telefon, 'tel', 'inputmode="tel"')}${feld('ko-m', 'E-Mail', k.mail, 'email')}</div>${feld('ko-x', 'Notiz', k.notiz, 'text', 'maxlength="120"')}
      <div class="fuss">${alt ? `<button class="btn rot" id="ko-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ko-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      el.onclick = e => { const c = e.target.closest('[data-kr]'); if (c) { AS.$('#ko-r', el).value = c.dataset.kr; AS.ton('klick'); } };
      AS.$('#ko-ok', el).onclick = () => {
        const n = { rolle: AS.$('#ko-r', el).value.trim(), name: AS.$('#ko-n', el).value.trim(), telefon: AS.$('#ko-t', el).value.trim(), mail: AS.$('#ko-m', el).value.trim(), notiz: AS.$('#ko-x', el).value.trim() };
        if (!n.name && !n.rolle) { AS.ton('fehler'); return; }
        aendern(a => { a.kontakte = a.kontakte || []; if (alt) Object.assign(a.kontakte.find(x => x.id === id), n); else a.kontakte.push({ id: S.id(), ...n }); }, 'ausbildung'); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu();
      };
      const w = AS.$('#ko-weg', el); if (w) w.onclick = () => { aendern(a => a.kontakte = a.kontakte.filter(x => x.id !== id), 'ausbildung'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  /* Wochenbericht: Status setzen, Text schreiben oder von Nox entwerfen lassen */
  function wocheFenster(key, mo) {
    const a = A(), b = (a.berichte || {})[key] || {}, k = key.split('-W'), von = mo || montag(Z.heute()), bis = Z.plusTage(von, 4);
    AS.fenster(`<h2 class="disp">KW ${+k[1]}</h2><p class="mini" style="margin-top:-6px">${fd(von)} bis ${fd(bis)}</p>
      <div class="chips" id="bh-st">${[['', 'Offen'], ['geschrieben', 'Geschrieben'], ['abgezeichnet', 'Abgezeichnet']].map(([s, n]) => `<button class="chip ${(b.status || '') === s ? 'an' : ''}" data-bhs="${s}" style="--k:${s === 'abgezeichnet' ? '#5FD39A' : s ? '#6FB8FF' : '#8A93A3'}">${n}</button>`).join('')}</div>
      <div class="feld" style="margin-top:12px"><label>Bericht</label><textarea id="bh-t" rows="9" placeholder="Was hast du diese Woche gemacht und gelernt?">${AS.esc(b.text || '')}</textarea></div>
      <div class="ap-bh-k"><button class="btn" id="bh-nox">${AS.i('sparkle')}Mit Nox entwerfen</button><button class="btn" id="bh-kopie">${AS.i('copy')}Kopieren</button><span class="mini" id="bh-info">Nox nutzt deine erledigten Amt- und Schulaufgaben, die Station und „Was gemacht“ aus dem Journal.</span></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="bh-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      let status = b.status || '';
      el.onclick = e => { const c = e.target.closest('[data-bhs]'); if (!c) return; status = c.dataset.bhs; AS.$$('[data-bhs]', el).forEach(x => x.classList.toggle('an', x === c)); AS.ton('klick'); };
      AS.$('#bh-kopie', el).onclick = async () => { try { await navigator.clipboard.writeText(AS.$('#bh-t', el).value); AS.hinweis('Kopiert'); } catch (x) { AS.$('#bh-t', el).select(); AS.hinweis('Markiert, jetzt kopieren'); } };
      AS.$('#bh-nox', el).onclick = async () => {
        const knopf = AS.$('#bh-nox', el), info = AS.$('#bh-info', el); knopf.disabled = true; info.textContent = 'Nox schreibt …';
        const im = iso => iso && iso.slice(0, 10) >= von && iso.slice(0, 10) <= Z.plusTage(bis, 2);
        const erledigt = S.d.aufgaben.filter(x => x.erledigt && im(x.erledigtAm) && ['amt', 'schule'].includes(x.kat)).map(x => '- ' + x.titel + (x.kat === 'schule' ? ' (Schule)' : ''));
        const tage = []; for (let t = von; t <= bis; t = Z.plusTage(t, 1)) { const j = S.d.journal[t] || {}, at = AS.arbeitsTag(t); tage.push(`${Z.TAGE[Z.datum(t).getDay()]}: ${at ? at.text : 'frei'}${(j.gemacht || []).length ? ' · ' + [].concat(j.gemacht).join(', ') : ''}${j.satz ? ' · „' + j.satz + '“' : ''}`); }
        const s = aktuelleStation();
        const auftrag = `Schreibe einen Wochenbericht für das Berichtsheft (Ausbildungsnachweis) eines Auszubildenden zum Verwaltungsfachangestellten in Sachsen-Anhalt, 1. Person, sachlich und knapp, in ganzen Sätzen, ohne Floskeln und ohne lange Bindestriche. Erfinde keine Tätigkeiten: Wo Angaben fehlen, setze [ergänzen].
Woche: ${fd(von)} bis ${fd(bis)}. Station: ${s ? s.name + (s.bereich ? ' (' + s.bereich + ')' : '') : '[Station]'}.
Tage: ${tage.join(' | ')}
Erledigte Aufgaben: ${erledigt.join(' ') || 'keine eingetragen'}
Gliedere in „Betriebliche Tätigkeiten“ und „Berufsschule“ (nur wenn Schultage dabei sind), höchstens 150 Wörter.`;
        try { const t = await AS.kiSchreiben(auftrag, 700); AS.$('#bh-t', el).value = t; info.textContent = 'Entwurf fertig. Prüfe ihn und ergänze die Stellen mit [ergänzen].'; if (!status) { status = ''; } AS.ton('erledigt'); }
        catch (x) { info.textContent = x.message; AS.ton('fehler'); }
        knopf.disabled = false;
      };
      AS.$('#bh-ok', el).onclick = () => { const t = AS.$('#bh-t', el).value.trim(); aendern(a => { a.berichte = a.berichte || {}; if (!status && !t) delete a.berichte[key]; else a.berichte[key] = { status: status || (t ? 'geschrieben' : ''), text: t }; }, 'ausbildung'); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  /* Station abschließen: drei Fragen, Nox fasst zusammen */
  function stationEnde(id) {
    const s = A().stationen.find(x => x.id === id); if (!s) return;
    const z = s.zusammenfassung || {};
    AS.fenster(`<h2 class="disp">${AS.esc(s.name)} abschließen</h2><p class="mini" style="margin-top:-6px">Stichpunkte reichen. Nox macht daraus eine Zusammenfassung für dich und fürs Berichtsheft.</p>
      <div class="feld"><label>Was hast du gemacht?</label><textarea id="se-1" rows="3">${AS.esc(z.gemacht || '')}</textarea></div>
      <div class="feld"><label>Was hast du gelernt?</label><textarea id="se-2" rows="3">${AS.esc(z.gelernt || '')}</textarea></div>
      <div class="feld"><label>Welche Rechtsgrundlagen kamen vor? (optional)</label><input id="se-3" value="${AS.esc(z.recht || '')}" placeholder="z. B. VwVfG, KVG LSA"></div>
      <div class="feld"><label>Zusammenfassung</label><textarea id="se-t" rows="7">${AS.esc(z.text || '')}</textarea></div>
      <div class="ap-bh-k"><button class="btn" id="se-nox">${AS.i('sparkle')}Mit Nox zusammenfassen</button><span class="mini" id="se-info"></span></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="se-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      AS.$('#se-nox', el).onclick = async () => {
        const info = AS.$('#se-info', el); info.textContent = 'Nox schreibt …';
        const auftrag = `Fasse die Ausbildungsstation „${s.name}“${s.bereich ? ' (' + s.bereich + ')' : ''} eines Auszubildenden zum Verwaltungsfachangestellten (Sachsen-Anhalt) zusammen, ${s.von ? 'vom ' + fd(s.von) : ''}${s.bis ? ' bis ' + fd(s.bis) : ''}. 1. Person, sachlich, ohne Floskeln, ohne lange Bindestriche, höchstens 180 Wörter, Abschnitte „Tätigkeiten“, „Gelernt“${AS.$('#se-3', el).value.trim() ? ', „Rechtsgrundlagen“' : ''}. Erfinde nichts, nenne nur, was in den Stichpunkten steht, und nenne keine Paragrafen, die nicht genannt wurden.
Gemacht: ${AS.$('#se-1', el).value}
Gelernt: ${AS.$('#se-2', el).value}
Rechtsgrundlagen: ${AS.$('#se-3', el).value}`;
        try { AS.$('#se-t', el).value = await AS.kiSchreiben(auftrag, 800); info.textContent = 'Fertig. Prüf den Text kurz.'; AS.ton('erledigt'); } catch (x) { info.textContent = x.message; AS.ton('fehler'); }
      };
      AS.$('#se-ok', el).onclick = () => { aendern(a => { const x = a.stationen.find(y => y.id === id); x.zusammenfassung = { gemacht: AS.$('#se-1', el).value.trim(), gelernt: AS.$('#se-2', el).value.trim(), recht: AS.$('#se-3', el).value.trim(), text: AS.$('#se-t', el).value.trim(), am: Z.heute() }; if (!x.bis) x.bis = Z.heute(); }, 'ausbildung'); AS.ton('erledigt'); zu(); AS.hinweis('Station abgeschlossen'); AS.ausbildungNeu && AS.ausbildungNeu(); };
    });
  }
  /* Blockplan als Foto: Nox liest die Blockwochen heraus */
  async function blockplanLesen(datei) {
    if (!AS.kiBild || !AS.kiBild.verfuegbar()) { AS.hinweis('Für das Auslesen braucht Nox Claude oder OpenAI im Studio.'); return; }
    AS.hinweis('Nox liest den Blockplan …');
    try {
      const bild = await AS.kiBild.verkleinern(datei, 1800);
      const r = await AS.kiBild.lesen({ bild, auftrag: 'Das ist ein Blockplan einer Berufsschule (Sachsen-Anhalt). Lies alle Unterrichtsblöcke mit Beginn und Ende als Datum (JJJJ-MM-TT) aus. Wenn die Klasse angegeben ist, nimm nur deren Blöcke. Erfinde keine Daten.', schema: { type: 'object', properties: { bloecke: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, von: { type: 'string' }, bis: { type: 'string' } }, required: ['von', 'bis'] } } }, required: ['bloecke'] } });
      const l = ((r.daten || {}).bloecke || []).filter(b => /^\d{4}-\d{2}-\d{2}$/.test(b.von) && /^\d{4}-\d{2}-\d{2}$/.test(b.bis) && b.bis >= b.von);
      if (!l.length) { AS.hinweis('Im Bild habe ich keine Blockwochen gefunden.'); return; }
      AS.fenster(`<h2 class="disp">${l.length} Blöcke gefunden</h2><p class="mini" style="margin-top:-6px">Bitte kurz prüfen, bevor du sie übernimmst.</p>${l.map((b, i) => `<label class="ap-z"><input type="checkbox" checked data-bpi="${i}"><span>${AS.esc(b.name || 'Block ' + (i + 1))} · ${fd(b.von)} bis ${fd(b.bis)}</span></label>`).join('')}
        <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="bp-ok">${AS.i('check')}Übernehmen</button></div>`, (el, zu) => {
        AS.$('#bp-ok', el).onclick = () => { const w = AS.$$('[data-bpi]', el).filter(x => x.checked).map(x => l[+x.dataset.bpi]); aendern(a => w.forEach((b, i) => a.bloecke.push({ id: S.id(), name: b.name || 'Block ' + (a.bloecke.length + 1), von: b.von, bis: b.bis })), 'ausbildung'); AS.ton('erledigt'); zu(); AS.ausbildungNeu && AS.ausbildungNeu(); };
      });
    } catch (x) { AS.hinweis(x.message || 'Das Lesen hat nicht geklappt.'); }
  }

  /* ---------- Klicks aus der Seite ---------- */
  function klick(e) {
    const t = e.target, ap = t.closest('[data-ap]')?.dataset.ap;
    const pp = t.closest('[data-ap-pr]'); if (pp) { const i = +pp.dataset.apPr; st.prOffen = st.prOffen === i ? null : i; AS.ton('klick'); const z = AS.$('.ap-zs', document); if (z) { const n = document.createElement('div'); n.innerHTML = zeitstrahl(); z.replaceWith(n.firstElementChild); } return true; }
    const j = t.closest('[data-ap-jahr]'); if (j) { st.jahr = +j.dataset.apJahr; st.prOffen = null; AS.ton('klick'); const z = AS.$('.ap-zs', document); if (z) { const n = document.createElement('div'); n.innerHTML = zeitstrahl(); z.replaceWith(n.firstElementChild); } return true; }
    const w = t.closest('[data-ap-woche]'); if (w) { wocheFenster(w.dataset.apWoche, w.dataset.montag); return true; }
    const fr = t.closest('[data-ap-frist]'); if (fr) { fristFenster(fr.dataset.apFrist); return true; }
    const ko = t.closest('[data-ap-kontakt]'); if (ko) { kontaktFenster(ko.dataset.apKontakt); return true; }
    const stn = t.closest('[data-ap-station]'); if (stn) { AS.ausbildungStation && AS.ausbildungStation(stn.dataset.apStation); return true; }
    if (!ap) return false;
    if (ap === 'ein-fertig') { aendern(a => a.einrichtungFertig = true, 'ausbildung'); AS.ausbildungNeu && AS.ausbildungNeu(); return true; }
    if (ap === 'daten') { AS.ausbildungDaten && AS.ausbildungDaten(); return true; }
    if (ap === 'station') { AS.ausbildungStation && AS.ausbildungStation(null); return true; }
    if (ap === 'block') { AS.ausbildungBlock && AS.ausbildungBlock(null); return true; }
    if (ap === 'arbeitszeit') { arbeitszeitFenster(); return true; }
    if (ap === 'heute-anders') { heuteAnders(); return true; }
    if (ap === 'urlaub') { abwesenheitFenster('urlaub'); return true; }
    if (ap === 'fehltage') { abwesenheitFenster('krank'); return true; }
    if (ap === 'gleitzeit') { if (Object.keys(A().arbeitszeit || {}).length) { const t2 = AS.arbeitsTag(Z.heute()); if (t2 && t2.art === 'amt' && t2.von) heuteAnders(); else abwesenheitFenster('urlaub'); } else arbeitszeitFenster(); return true; }
    if (ap === 'verguetung') { verguetungFenster(); return true; }
    if (ap === 'frist-neu') { fristFenster(null); return true; }
    if (ap === 'kontakt-neu') { kontaktFenster(null); return true; }
    if (ap === 'station-ende') { stationEnde(t.closest('[data-ap]').dataset.id); return true; }
    return false;
  }
  function aenderung(e) { if (e.target.matches && e.target.matches('[data-ap-blockplan]') && e.target.files[0]) { blockplanLesen(e.target.files[0]); return true; } return false; }

  /* Für „Geld“: Vergütung (brutto) im Monat JJJJ-MM und der nächste Zahltag */
  AS.verguetungMonat = m => { const v = A().verguetung || {}; if (!A().start || !(v.jahre || []).some(Boolean)) return 0; const iso = (m || Z.heute().slice(0, 7)) + '-15'; if (iso < A().start || (A().ende && iso > A().ende)) return 0; return +(v.jahre || [])[ausbildungsJahr(iso) - 1] || 0; };
  AS.zahltagNaechster = zahltag;
  AS.ausbildungUrlaubFenster = () => abwesenheitFenster('urlaub');
  AS.ausbildungsJahrVon = iso => ausbildungsJahr(iso);
  /* Für „Urlaub“: Urlaubskonto und Urlaub eintragen */
  AS.urlaubKonto = (j = new Date().getFullYear()) => ({ anspruch: +A().urlaubAnspruch || 0, genommen: urlaubGenommen(j) });
  AS.werktageZwischen = werktage;
  AS.urlaubEintragen = (von, bis) => S.aendern(d => (d.ausbildung.abwesenheit = d.ausbildung.abwesenheit || []).push({ id: S.id(), art: 'urlaub', von, bis: bis || von }), 'ausbildung');
  AS.ausbildungPlus = { ueberblick, amtOben, amtUnten, klick, aenderung, zeitstrahl, st };
})();
