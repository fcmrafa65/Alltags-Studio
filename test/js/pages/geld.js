/* Seite: Geld
   Was im Monat übrig bleibt: Einnahmen (eigene, Vergütung aus „Ausbildung“, Fahrgeld und Einzelnes) minus Fixkosten
   (aus „Verträge“) minus Ausgaben (inklusive Geschenke und Reisen) minus Zurückgelegtes ·
   pro Tag noch drin bis zum Zahltag · Kategorien mit Budget, Vorschlag lernt mit · Verlauf über 6 Monate ·
   Sparziele mit Termin und automatischem Zurücklegen · Kassenzettel per Foto · Geliehen ·
   Fahrgemeinschaft (bezahlte Wochen automatisch) und Tanken mit Verbrauch · Reisen eigene Kategorie, Reisekasse zählt nicht doppelt. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const G = () => S.d.geld;
  const st = { main: null, monat: '', kat: null, katFix: false };
  const FARBEN = ['#5FD39A', '#4FD1E8', '#3B8CFF', '#B57BFF', '#FF9B6A', '#FFD36A', '#FF6FB0', '#8C9BB5'];
  const KAT_START = [
    { id: 'essen', name: 'Essen & Trinken', icon: 'fork-knife', farbe: '#FFB547', budget: 0 },
    { id: 'einkauf', name: 'Einkauf', icon: 'shopping-cart', farbe: '#5FD39A', budget: 0 },
    { id: 'fahrt', name: 'Tanken & Fahrt', icon: 'gas-pump', farbe: '#3B8CFF', budget: 0 },
    { id: 'freizeit', name: 'Freizeit', icon: 'soccer-ball', farbe: '#B57BFF', budget: 0 },
    { id: 'kleidung', name: 'Kleidung', icon: 't-shirt', farbe: '#FF6FB0', budget: 0 },
    { id: 'sonst', name: 'Sonstiges', icon: 'tag', farbe: '#8C9BB5', budget: 0 }
  ];
  const WOERTER = { essen: /(essen|döner|doener|pizza|burger|mensa|kantine|bäcker|baecker|café|cafe|kaffee|restaurant|imbiss|mcdonald|lieferando|trinken)/i, einkauf: /(rewe|edeka|lidl|aldi|penny|netto|kaufland|einkauf|supermarkt|drogerie|dm\b|rossmann|amazon)/i, fahrt: /(tank|benzin|diesel|sprit|parken|bahn|bus|ticket|fahrkarte|werkstatt|auto|waschanlage)/i, freizeit: /(kino|spiel|konzert|fußball|fussball|verein|training|netflix|spotify|steam|playstation|xbox|bowling|party|club|freizeit)/i, kleidung: /(kleidung|schuhe|hose|jacke|shirt|trikot|pullover|hoodie|zalando|h&m|primark)/i };
  const REISE = { id: 'reise', name: 'Reisen', icon: 'airplane', farbe: '#FF9B6A', budget: 0 };
  const kats = () => (G().kategorien && G().kategorien.length ? G().kategorien : KAT_START);
  const katVon = id => id === 'reise' ? REISE : kats().find(k => k.id === id) || kats()[kats().length - 1];
  const monatName = m => Z.MONATE[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
  const kurzMonat = m => Z.MONATE[+m.slice(5) - 1].slice(0, 3);
  const plusMonat = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const monateBis = (iso, von = Z.heute()) => { const a = Z.datum(von), b = Z.datum(iso); return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()); };

  /* ---------- Rechnen ---------- */
  /* Abzüge pro Ausbildungsjahr (steigen mit dem Brutto); ältere Einträge mit einem festen Betrag gelten für alle Jahre */
  const abzugIm = (e, m) => { const j = AS.ausbildungsJahrVon ? AS.ausbildungsJahrVon(m + '-15') : 1, l = e.abzuege || []; return +(l[j - 1] != null && l[j - 1] !== '' ? l[j - 1] : e.abzug) || 0; };
  const verguetungNetto = m => { const e = G().einnahmen.find(x => x.link === 'verguetung'); if (!e || !AS.verguetungMonat) return 0; const b = AS.verguetungMonat(m); return b ? Math.max(0, b - abzugIm(e, m)) : 0; };
  const einnahmen = m => G().einnahmen.reduce((s, e) => s + (e.link === 'verguetung' ? verguetungNetto(m) : AS.monatlich(e.betrag, e.intervall)), 0);
  const fgGeld = m => AS.fg ? AS.fg.monatGeld(m) : [];
  const extra = m => (G().extra || []).filter(x => (x.datum || '').startsWith(m)).concat(fgGeld(m).filter(x => x.art === 'ein').map(x => ({ ...x, art: 'fg' })));
  const zurueck = m => (G().spar || []).filter(x => (x.datum || '').startsWith(m)).reduce((s, x) => s + (+x.betrag || 0), 0);
  const fix = () => AS.vertraegeMonat ? AS.vertraegeMonat() : 0;
  function ausgaben(m) {
    const eigene = G().ausgaben.filter(a => (a.datum || '').startsWith(m)).map(a => ({ ...a, quelle: 'eigen' }));
    const gesch = AS.geschenke ? AS.geschenke.ausgaben(m).map(a => ({ ...a, quelle: 'geschenk', kat: 'sonst' })) : [];
    /* Reisen haben eine eigene Kategorie ohne Budget. Läuft die Reise über eine Reisekasse (Sparziel), ist das Geld schon
       beim Zurücklegen abgezogen worden: dann zählt die Ausgabe nicht noch einmal (kasse: true). */
    const reisen = ((S.d.urlaub || {}).reisen || []).flatMap(r => { const kasse = !!(r.sparziel && G().sparziele.some(z => z.id === r.sparziel)); return (r.ausgaben || []).filter(a => (a.datum || '').startsWith(m)).map(a => ({ ...a, text: a.text + ' (' + r.name + ')', quelle: 'reise', kat: 'reise', kasse })); });
    const tanken = (G().tanken || []).filter(t => (t.datum || '').startsWith(m)).map(t => ({ id: t.id, datum: t.datum, betrag: t.betrag, text: 'Tanken' + (t.liter ? ' ' + String(t.liter).replace('.', ',') + ' l' : ''), quelle: 'tanken', kat: 'fahrt' }));
    const fg = fgGeld(m).filter(x => x.art === 'aus').map(x => ({ ...x, quelle: 'fg', kat: 'fahrt' }));
    return eigene.concat(gesch, reisen, tanken, fg).sort((a, b) => (b.datum || '').localeCompare(a.datum || ''));
  }
  function monat(m) {
    const ein = einnahmen(m), ex = extra(m).reduce((s, x) => s + (+x.betrag || 0), 0), fx = fix(), aus = ausgaben(m), summeAus = aus.filter(a => !a.kasse).reduce((s, a) => s + (+a.betrag || 0), 0), sp = zurueck(m);
    return { ein, ex, fx, aus, summeAus, sp, rest: ein + ex - fx - summeAus - sp };
  }
  const proKat = aus => { const o = {}; aus.filter(a => !a.kasse).forEach(a => { const k = katVon(a.kat).id; o[k] = (o[k] || 0) + (+a.betrag || 0); }); return o; };
  /* Kategorie-Vorschlag: zuerst, was du früher bei gleichem Text gewählt hast, dann Stichwörter */
  AS.geldKat = function (text) {
    const t = String(text || '').trim().toLowerCase(); if (!t) return null;
    const wort = t.split(/\s+/)[0];
    const frueher = G().ausgaben.slice().reverse().find(a => a.kat && String(a.text || '').toLowerCase().split(/\s+/)[0] === wort);
    if (frueher && kats().some(k => k.id === frueher.kat)) return frueher.kat;
    const treffer = Object.keys(WOERTER).find(k => WOERTER[k].test(t) && kats().some(x => x.id === k));
    return treffer || null;
  };
  function tagesBudget(rest) {
    const h = Z.heute(), zt = AS.zahltagNaechster && AS.zahltagNaechster();
    const ende = zt && zt > h ? zt : Z.iso(new Date(Z.datum(h).getFullYear(), Z.datum(h).getMonth() + 1, 0));
    const tage = Math.max(1, Z.tageBis(ende)), proTag = rest / tage;
    return { proTag, tage, zahltag: !!(zt && zt > h) };
  }
  /* Sparziele mit Termin: beim Monatswechsel automatisch zurücklegen */
  function sparLauf() {
    const m = Z.heute().slice(0, 7); if (G().sparLauf === m) return;
    const faellig = G().sparziele.filter(z => z.auto && z.bis && z.stand < z.ziel);
    S.aendern(d => {
      d.geld.sparLauf = m; d.geld.spar = d.geld.spar || [];
      faellig.forEach(z => { const x = d.geld.sparziele.find(y => y.id === z.id), rate = rateVon(x, m + '-01'); if (!rate) return; x.stand = Math.round((x.stand + rate) * 100) / 100; d.geld.spar.push({ id: S.id(), datum: m + '-01', betrag: rate, ziel: x.id, auto: true }); });
    }, 'geld-still');
  }
  function rateVon(z, ab) { if (!z.bis || z.stand >= z.ziel) return 0; const n = Math.max(1, monateBis(z.bis, ab) + (z.bis.slice(0, 7) > (ab || Z.heute()).slice(0, 7) ? 0 : 1)); return Math.ceil((z.ziel - z.stand) / n); }

  /* ---------- Ansicht ---------- */
  function render(art) {
    if (!st.monat) st.monat = Z.heute().slice(0, 7);
    if (st.monat === Z.heute().slice(0, 7)) sparLauf();
    const m = st.monat, x = monat(m), jetzt = m === Z.heute().slice(0, 7), gesch = x.aus.filter(a => a.quelle === 'geschenk').reduce((s, a) => s + a.betrag, 0);
    const vg = G().einnahmen.find(e => e.link === 'verguetung'), tb = jetzt && x.rest > 0 && (x.ein || x.ex) ? tagesBudget(x.rest) : null;
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Geld</h1><div class="datum">${monatName(m)}</div>
      <div class="rechts"><button class="rund" data-g="zurueck" aria-label="Monat zurück">${AS.i('caret-left')}</button><button class="rund" data-g="vor" aria-label="Monat weiter">${AS.i('caret-right')}</button><button class="btn" data-g="foto">${AS.i('receipt')}Kassenzettel</button><button class="btn voll" data-g="ausgabe">${AS.i('plus')}Ausgabe</button></div></header>
      <input type="file" accept="image/*" id="gd-foto" hidden>
      <div class="gd ${art || ''}">
        <section class="glas wg-k gd-sum" style="--v:0"><span class="mini">${monatName(m)} · übrig nach Fixkosten und Ausgaben</span><b class="disp gd-rest ${x.rest < 0 ? 'rot' : ''}">${AS.euro(x.rest, 2)}</b>
          ${x.ein + x.ex ? AS.leiste(x.fx + x.summeAus + x.sp, x.ein + x.ex, x.rest < 0 ? '#FF6B6B' : '#5FD39A') : ''}
          ${tb ? `<div class="gd-tag"><span class="gd-tag-i">${AS.i('wallet')}</span><span><b>${AS.euro(tb.proTag, 2)} pro Tag</b><span class="mini">noch drin, ${tb.zahltag ? `bis zur nächsten Vergütung in ${tb.tage} ${tb.tage === 1 ? 'Tag' : 'Tagen'}` : `bis Monatsende, ${tb.tage} ${tb.tage === 1 ? 'Tag' : 'Tage'}`}</span></span></div>` : ''}
          <button class="gld-z" data-g="einnahmen"><span>${AS.i('arrow-down')}Einnahmen${vg && verguetungNetto(m) ? ' <small>mit Vergütung aus Ausbildung</small>' : ''}</span><b>${AS.euro(x.ein, 2)}</b></button>
          ${x.ex ? `<div class="gld-z"><span>${AS.i('hand-coins')}Fahrgeld und Einzelnes</span><b>+ ${AS.euro(x.ex, 2)}</b></div>` : ''}
          <button class="gld-z" data-g="fix"><span>${AS.i('file-text')}Fixkosten <small>${jetzt && AS.vertraegeOffen && AS.vertraegeOffen() ? 'davon noch ' + AS.euro(AS.vertraegeOffen(), 2) + ' diesen Monat' : 'aus Verträgen'}</small></span><b>− ${AS.euro(x.fx, 2)}</b></button>
          <div class="gld-z"><span>${AS.i('shopping-cart')}Ausgaben${gesch ? ` <small>davon Geschenke ${AS.euro(gesch, 2)}</small>` : ''}</span><b>− ${AS.euro(x.summeAus, 2)}</b></div>
          ${x.sp ? `<div class="gld-z"><span>${AS.i('piggy-bank')}Zurückgelegt</span><b>− ${AS.euro(x.sp, 2)}</b></div>` : ''}
          ${!x.ein ? `<p class="mini">Trag deine Einnahmen ein oder verknüpf die Vergütung aus „Ausbildung“, dann rechne ich aus, was übrig bleibt.</p>` : ''}</section>
        ${abschlussKarte()}
        ${katKarte(m, x)}
        ${ausgabenKarte(m, x)}
        ${verlaufKarte(m)}
        ${sparKarte()}
        ${geliehenKarte()}
        ${fgKarte(m)}
      </div>`;
  }
  function abschlussKarte() {
    const a = AS.monatsAbschluss && AS.monatsAbschluss(); if (!a || st.monat !== Z.heute().slice(0, 7)) return '';
    const z = a.ziele, vor = [Math.min(50, a.rest), Math.min(100, a.rest), a.rest].filter((v, i, l) => v > 0 && l.indexOf(v) === i);
    return `<section class="glas wg-k gd-ab" style="--v:1"><h3>${AS.i('calendar-check')}${Z.MONATE[+a.m.slice(5) - 1]} abgeschlossen<button class="btn klein" data-g="ab-spaeter">Später</button></h3>
      <span class="mini">übrig geblieben</span><b class="disp gd-abz2">${AS.euro(a.rest, 2)}</b>
      ${z.length ? `<span class="mini">Davon zurücklegen auf</span><div class="gd-abw"><select id="gd-abziel">${z.map(x => `<option value="${x.id}">${AS.esc(x.name)}</option>`).join('')}</select></div>
        <div class="gd-kchips">${vor.map(v => `<button class="gd-kc" style="--c:var(--akzent)" data-ab="${v}">${v === a.rest ? 'alles, ' : ''}${AS.euro(v, v % 1 ? 2 : 0)}</button>`).join('')}</div>
        <p class="mini">Der Betrag zählt im ${Z.MONATE[+a.m.slice(5) - 1]}, dort war er übrig. Der Rest bleibt frei.</p>` : `<p class="mini">Leg unten ein Sparziel an, dann kannst du Übriges mit einem Tipp zurücklegen.</p>`}</section>`;
  }
  function katKarte(m, x) {
    const pk = proKat(x.aus), l = kats().filter(k => k.budget || pk[k.id]).concat(pk.reise ? [REISE] : []);
    return `<section class="glas wg-k gd-kat" style="--v:1"><h3>${AS.i('chart-pie')}Kategorien<button class="btn klein" data-g="kats">${AS.i('sliders-horizontal')}Budgets</button></h3>
      ${l.map(k => { const v = pk[k.id] || 0, ueber = k.budget && v > k.budget; return `<div class="gd-kz ${ueber ? 'ueber' : ''}" style="--c:${k.farbe}"><span class="gd-ki">${AS.i(k.icon)}</span><span class="gd-kn">${AS.esc(k.name)}</span><b>${AS.euro(v)}${k.budget ? ` <small>/ ${AS.euro(k.budget)}</small>` : ''}</b>${k.budget ? AS.leiste(v, k.budget, ueber ? '#FF6B6B' : k.farbe) : ''}</div>`; }).join('') || '<p class="mini">Noch keine Ausgaben in diesem Monat. Unter „Budgets“ legst du fest, wie viel du pro Kategorie ausgeben willst.</p>'}</section>`;
  }
  function ausgabenKarte(m, x) {
    const vor = st.kat || null;
    return `<section class="glas wg-k gd-aus" style="--v:2"><h3>${AS.i('shopping-cart')}Ausgaben<span class="mini">${x.aus.length} im ${Z.MONATE[+m.slice(5) - 1]}</span></h3>
      <div class="gd-neu"><input id="gd-t" placeholder="Wofür? z. B. Tanken" maxlength="60" autocomplete="off"><input id="gd-b" placeholder="Betrag" inputmode="decimal" maxlength="9"><button class="btn voll" data-g="schnell" aria-label="Hinzufügen">${AS.i('plus')}</button></div>
      <div class="gd-kchips" id="gd-kchips">${kats().map(k => `<button class="gd-kc ${vor === k.id ? 'an' : ''}" data-kc="${k.id}" style="--c:${k.farbe}">${AS.i(k.icon)}${AS.esc(k.name)}</button>`).join('')}</div>
      ${x.aus.slice(0, 40).map(a => { const k = katVon(a.kat); return `<button class="gd-a" ${a.quelle === 'eigen' ? `data-aus="${a.id}"` : a.quelle === 'geschenk' ? `data-bezug="geschenk|${a.id}"` : a.quelle === 'tanken' ? `data-tank="${a.id}"` : ''}><span class="gd-ai" style="--c:${k.farbe}">${AS.i(a.quelle === 'geschenk' ? 'gift' : a.quelle === 'reise' ? 'airplane' : a.quelle === 'tanken' ? 'gas-pump' : a.quelle === 'fg' ? 'car' : k.icon)}</span><span class="gd-at">${AS.esc(a.text || 'Ausgabe')}<span class="mini">${a.datum ? Z.kurz(a.datum) : ''}${a.quelle === 'eigen' ? ' · ' + AS.esc(k.name) : a.quelle === 'geschenk' ? ' · aus Geschenkideen' : a.quelle === 'tanken' ? ' · Tanken & Fahrt' : a.quelle === 'fg' ? ' · Fahrgemeinschaft' : a.kasse ? ' · aus der Reisekasse, zählt nicht doppelt' : ' · aus Urlaub'}${a.foto ? ' · Kassenzettel' : ''}</span></span><b class="${a.kasse ? 'gd-kasse' : ''}">${AS.euro(a.betrag, 2)}</b></button>`; }).join('') || '<p class="mini">Noch nichts eingetragen.</p>'}</section>`;
  }
  function verlaufKarte(m) {
    const ms = [...Array(6)].map((_, i) => plusMonat(m, i - 5)), w = ms.map(x => ({ m: x, ...monat(x) })), max = Math.max(1, ...w.map(x => Math.abs(x.rest)));
    const a = proKat(w[5].aus), b = proKat(w[4].aus);
    const diffs = kats().map(k => ({ k, d: (a[k.id] || 0) - (b[k.id] || 0) })).filter(x => Math.abs(x.d) >= 5).sort((p, q) => Math.abs(q.d) - Math.abs(p.d));
    const satz = diffs.length ? `Im ${Z.MONATE[+m.slice(5) - 1]} ${AS.euro(Math.abs(diffs[0].d))} ${diffs[0].d < 0 ? 'weniger' : 'mehr'} für ${diffs[0].k.name} als im ${Z.MONATE[+w[4].m.slice(5) - 1]}.` : '';
    return `<section class="glas wg-k gd-verl" style="--v:3"><h3>${AS.i('chart-bar')}Verlauf<span class="mini">übrig pro Monat</span></h3>
      <div class="gd-sp">${w.map(x => `<button class="gd-s ${x.m === m ? 'an' : ''} ${x.rest < 0 ? 'minus' : ''}" data-monat="${x.m}" title="${monatName(x.m)}: ${AS.euro(x.rest, 2)}"><i style="height:${Math.max(4, Math.abs(x.rest) / max * 100)}%"></i><span>${kurzMonat(x.m)}</span></button>`).join('')}</div>
      ${satz ? `<p class="gd-satz">${AS.esc(satz)}</p>` : '<p class="mini">Hier siehst du, wie viel in den letzten Monaten übrig geblieben ist.</p>'}</section>`;
  }
  function sparKarte() {
    return `<section class="glas wg-k gd-spar" style="--v:4"><h3>${AS.i('target')}Sparziele<button class="btn klein" data-g="ziel-neu">${AS.i('plus')}Ziel</button></h3>
      ${G().sparziele.map((z, i) => { const r = rateVon(z); return `<button class="gd-sz" data-ziel="${z.id}" style="--c:${z.farbe};--v:${i}"><span class="gd-szk"><b>${AS.esc(z.name)}</b><span class="mini">${AS.euro(z.stand)} von ${AS.euro(z.ziel)}${z.stand >= z.ziel ? ' · geschafft' : z.bis ? ` · bis ${Z.MONATE[+z.bis.slice(5, 7) - 1]} ${z.bis.slice(0, 4)}` : ''}</span></span>${AS.leiste(z.stand, z.ziel, z.farbe)}${r ? `<span class="gd-rate">Noch <b>${AS.euro(r)} pro Monat</b>, dann reicht es${z.auto ? ' · wird automatisch zurückgelegt' : ''}</span>` : ''}</button>`; }).join('') || '<p class="mini">Leg ein Sparziel an, zum Beispiel Urlaub oder Führerschein. Mit Termin rechne ich aus, wie viel du pro Monat brauchst.</p>'}</section>`;
  }
  function geliehenKarte() {
    const l = (G().geliehen || []).filter(x => !x.erledigt), mir = l.filter(x => x.richtung === 'mir').reduce((s, x) => s + x.betrag, 0), ich = l.filter(x => x.richtung === 'ich').reduce((s, x) => s + x.betrag, 0);
    return `<section class="glas wg-k gd-gel" style="--v:5"><h3>${AS.i('handshake')}Geliehen<button class="btn klein" data-g="gel-neu">${AS.i('plus')}Eintrag</button></h3>
      ${l.length ? `<div class="gd-gs"><span>Dir schuldet man <b>${AS.euro(mir, 2)}</b></span><span>Du schuldest <b>${AS.euro(ich, 2)}</b></span></div>` : ''}
      ${l.map(x => `<div class="gd-gz"><button class="gd-gn" data-gel="${x.id}"><b>${AS.esc(x.wer)}</b><span class="mini">${x.richtung === 'mir' ? 'schuldet dir' : 'du schuldest'}${x.text ? ' · ' + AS.esc(x.text) : ''} · seit ${Z.kurz(x.datum)}${x.erinnern ? ' · Erinnerung ' + Z.kurz(x.erinnern) : ''}</span></button><b class="${x.richtung === 'mir' ? 'gruen' : 'rot'}">${AS.euro(x.betrag, 2)}</b><button class="rund" data-gel-ok="${x.id}" title="Zurückgezahlt" aria-label="Zurückgezahlt">${AS.i('check')}</button></div>`).join('') || '<p class="mini">Niemand schuldet dir etwas und du niemandem. Trag ein, wenn du Geld verleihst oder leihst.</p>'}</section>`;
  }
  /* Fahrgemeinschaft und Tanken: Ausgleich der Woche, bezahlte Wochen zählen automatisch, Tanken bleibt privat */
  function verbrauch() {
    const l = (G().tanken || []).filter(t => t.km > 0 && t.liter > 0).sort((a, b) => a.datum.localeCompare(b.datum)), rs = AS.fg ? AS.fg.meineResets() : [], out = [];
    for (let i = 1; i < l.length; i++) {
      const v = l[i - 1], n = l[i], reset = v.reset || rs.some(r => r.date >= v.datum && r.date <= n.datum);
      const km = reset ? n.km : n.km - v.km; if (km > 20) out.push(n.liter / km * 100);
    }
    return out.length ? Math.round(out.slice(-3).reduce((s, x) => s + x, 0) / Math.min(3, out.length) * 10) / 10 : null;
  }
  function fgKarte(m) {
    const fg = AS.fg, d = fg && fg.daten; if (fg && !fg.daten) fg.laden().then(x => { if (x && st.main && st.main.isConnected) neu(); });
    const t = (G().tanken || []).filter(x => (x.datum || '').startsWith(m)), tSum = t.reduce((s, x) => s + x.betrag, 0), letzt = (G().tanken || []).slice().sort((a, b) => b.datum.localeCompare(a.datum))[0], vb = verbrauch();
    const me = fg ? fg.ich() : 'a', wo = d ? fg.woche(fg.montag(Z.heute())) : null, alt = (G().extra || []).filter(x => x.art === 'fahrgeld' && (x.datum || '').startsWith(m));
    const netMe = wo ? (me === 'a' ? wo.net : -wo.net) : 0, ander = fg ? fg.name(me === 'a' ? 'b' : 'a') : '';
    const fl = fg ? fg.monatGeld(m) : [], ein = fl.filter(x => x.art === 'ein').reduce((s, x) => s + x.betrag, 0), aus = fl.filter(x => x.art === 'aus').reduce((s, x) => s + x.betrag, 0);
    const rs = fg ? fg.meineResets() : [], lr = rs[rs.length - 1];
    return `<section class="glas wg-k gd-fg" style="--v:6"><h3>${AS.i('car')}Fahrgemeinschaft und Tanken<a class="btn klein" href="./fahrgemeinschaft/" target="_blank" rel="noopener">${AS.i('arrow-square-out')}Öffnen</a></h3>
      ${!d ? `<p class="mini">${fg && fg.fehler ? AS.esc(fg.fehler) : 'Lädt die Fahrgemeinschaft …'}</p>` : `
      <div class="gd-fgw"><span class="mini">Diese Woche${wo.offen ? `, ${wo.offen} ${wo.offen === 1 ? 'Fahrt' : 'Fahrten'} offen` : ''}</span><b>${!wo.n ? 'noch keine Fahrten' : netMe === 0 ? 'ausgeglichen' : netMe > 0 ? `${AS.esc(ander)} zahlt dir ${AS.euro(netMe, 2)}` : `du zahlst ${AS.euro(-netMe, 2)} an ${AS.esc(ander)}`}</b>${wo.bezahlt ? '<span class="ap-pill">bezahlt</span>' : ''}</div>
      <div class="gd-fgz"><span class="mini">Gefahren im ${Z.MONATE[+m.slice(5) - 1]}</span><b>${String(fg.meineKm(m)).replace('.', ',')} km</b><span class="mini">bezahlt erhalten</span><b>${AS.euro(ein, 2)}</b>${aus ? `<span class="mini">bezahlt an ${AS.esc(ander)}</span><b>${AS.euro(aus, 2)}</b>` : ''}</div>`}
      <div class="gd-fgz"><span class="mini">Getankt im ${Z.MONATE[+m.slice(5) - 1]}</span><b>${AS.euro(tSum, 2)}</b>${letzt && letzt.liter ? `<span class="mini">zuletzt pro Liter</span><b>${AS.euro(letzt.betrag / letzt.liter, 3)}</b>` : ''}${vb ? `<span class="mini">Verbrauch</span><b>${String(vb).replace('.', ',')} l/100 km</b>` : ''}</div>
      ${t.slice().sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 3).map(x => `<button class="gd-a" data-tank="${x.id}"><span class="gd-ai" style="--c:#3B8CFF">${AS.i('gas-pump')}</span><span class="gd-at">Tanken${x.liter ? ' · ' + String(x.liter).replace('.', ',') + ' l' : ''}<span class="mini">${Z.kurz(x.datum)}${x.km ? ' · Trip ' + String(x.km).replace('.', ',') + ' km' : ''}${x.reset ? ' · danach zurückgesetzt' : ''}</span></span><b>${AS.euro(x.betrag, 2)}</b></button>`).join('')}
      ${(() => { const w = AS.warteschlange ? AS.warteschlange.liste() : []; return w.length ? `<div class="gd-warte">${AS.i('cloud-slash')}<span>${w.length === 1 ? 'Ein Trip-Reset wartet' : w.length + ' Trip-Resets warten'} auf Internet und wird nachgereicht.</span></div>` : ''; })()}
      <div class="gd-fgk"><button class="btn voll" data-g="tanken">${AS.i('gas-pump')}Tanken eintragen</button><button class="btn" data-g="reset">${AS.i('arrow-counter-clockwise')}Trip zurückgesetzt</button></div>
      <p class="mini">${lr ? `Letzter Trip-Reset: ${Z.kurz(lr.date)} ` : ''}Bezahlte Wochen zählen automatisch als Einnahme oder Ausgabe. Tanken siehst nur du, einen Trip-Reset sieht auch ${AS.esc(ander || 'die andere Person')}, weil er die km-Stände erklärt.${alt.length ? ` Deine ${alt.length} von Hand eingetragenen Fahrgeld-Beträge zählen weiter mit.` : ''}</p></section>`;
  }
  function tankFenster(id) {
    const alt = id ? (G().tanken || []).find(x => x.id === id) : null, t = alt ? { ...alt } : { id: S.id(), datum: Z.heute(), betrag: 0, liter: 0, km: 0, reset: false };
    AS.fenster(`<h2 class="disp">${alt ? 'Tanken' : 'Getankt'}</h2><p class="mini" style="margin-top:-4px">Bleibt privat in deiner App. Für den Verbrauch einfach jedes Mal volltanken und die Trip-Anzeige ablesen.</p>
      <div class="zeile"><div class="feld"><label>Betrag</label><input id="tk-b" data-betrag data-schritt="5" value="${AS.zahlText(t.betrag)}"></div><div class="feld"><label>Liter</label><input id="tk-l" inputmode="decimal" value="${t.liter ? AS.zahlText(t.liter) : ''}" placeholder="z. B. 38,5" maxlength="7"></div></div>
      <div class="zeile"><div class="feld"><label>Trip-Anzeige (km)</label><input id="tk-k" inputmode="decimal" value="${t.km ? AS.zahlText(t.km) : ''}" placeholder="z. B. 612,4" maxlength="8"></div><div class="feld"><label>Datum</label><input id="tk-d" type="date" value="${t.datum}"></div></div>
      <div class="feld"><label>Preis pro Liter</label><div class="gd-rate-f" id="tk-p">–</div></div>
      ${alt ? '' : `<label class="schalter-z"><input type="checkbox" id="tk-r"><span>Trip danach zurückgesetzt (auch in der Fahrgemeinschaft eintragen)</span></label>`}
      <div class="fuss">${alt ? `<button class="btn rot" id="tk-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="tk-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        const preis = () => { const b = AS.zahlAus(AS.$('#tk-b', el).value), l = AS.zahlAus(AS.$('#tk-l', el).value); AS.$('#tk-p', el).textContent = b && l ? AS.euro(b / l, 3) : '–'; };
        preis(); el.addEventListener('input', preis);
        AS.$('#tk-ok', el).onclick = async () => {
          t.betrag = AS.zahlAus(AS.$('#tk-b', el).value); t.liter = AS.zahlAus(AS.$('#tk-l', el).value); t.km = AS.zahlAus(AS.$('#tk-k', el).value); t.datum = AS.$('#tk-d', el).value || Z.heute();
          if (!t.betrag) { AS.ton('fehler'); AS.$('#tk-b', el).focus(); return; }
          const r = AS.$('#tk-r', el); if (r && r.checked) t.reset = true;
          S.aendern(d => { d.geld.tanken = d.geld.tanken || []; const l = d.geld.tanken, i = l.findIndex(x => x.id === t.id); if (i >= 0) l[i] = t; else l.push(t); }, 'geld');
          AS.ton('erledigt'); zu(); neu();
          if (t.reset && AS.fg) AS.fg.resetSpeichern({ datum: t.datum, km: t.km || null }).then(x => { AS.hinweis(x === 'wartet' ? 'Kein Internet: Der Trip-Reset wird nachgereicht' : 'Trip-Reset auch in der Fahrgemeinschaft eingetragen'); neu(); }).catch(e => AS.hinweis(e.message));
        };
        const w = AS.$('#tk-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Tanken gelöscht', () => S.aendern(d => d.geld.tanken = (d.geld.tanken || []).filter(x => x.id !== t.id), 'geld'), neu); neu(); };
      });
  }
  function resetFenster() {
    AS.fenster(`<h2 class="disp">Trip zurückgesetzt</h2><p class="mini" style="margin-top:-4px">Wird in der Fahrgemeinschaft gespeichert, ${AS.esc(AS.fg ? AS.fg.name(AS.fg.ich() === 'a' ? 'b' : 'a') : '')} sieht ihn auch. Dann wundert sich niemand, warum die nächste Fahrt bei 0 anfängt.</p>
      <div class="zeile"><div class="feld"><label>Datum</label><input id="rs-d" type="date" value="${Z.heute()}"></div><div class="feld"><label>Stand vorher (optional)</label><input id="rs-k" inputmode="decimal" placeholder="km" maxlength="8"></div></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="rs-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        AS.$('#rs-ok', el).onclick = async () => {
          const b = AS.$('#rs-ok', el); b.disabled = true;
          try { const x = await AS.fg.resetSpeichern({ datum: AS.$('#rs-d', el).value || Z.heute(), km: AS.zahlAus(AS.$('#rs-k', el).value) || null }); AS.ton('erledigt'); AS.hinweis(x === 'wartet' ? 'Kein Internet: Der Trip-Reset wird gespeichert und nachgereicht' : 'Trip-Reset gespeichert'); zu(); neu(); }
          catch (e) { AS.ton('fehler'); AS.hinweis(e.message); b.disabled = false; }
        };
      });
  }

  function neu() { if (!st.main || AS.aktiveSeite !== 'geld') return; const y = scrollY; render('still'); scrollTo(0, y); }
  function katWahl(text) { if (st.katFix) return; const k = AS.geldKat(text); st.kat = k; AS.$$('[data-kc]', st.main).forEach(b => b.classList.toggle('an', b.dataset.kc === k)); }
  function schnell() {
    const t = AS.$('#gd-t', st.main), b = AS.$('#gd-b', st.main), betrag = AS.zahlAus(b.value);
    if (!betrag) { AS.ton('fehler'); b.focus(); return; }
    const datum = st.monat === Z.heute().slice(0, 7) ? Z.heute() : st.monat + '-01', text = t.value.trim() || 'Ausgabe', kat = st.kat || AS.geldKat(text) || 'sonst';
    S.aendern(d => d.geld.ausgaben.push({ id: S.id(), datum, betrag, text, kat }), 'geld');
    st.kat = null; st.katFix = false; AS.ton('erledigt'); neu(); warnBudget(kat); const f = AS.$('#gd-t', st.main); if (f && AS.geraet() !== 'handy') f.focus();
  }
  function warnBudget(kid) { const k = katVon(kid); if (!k.budget) return; const v = proKat(ausgaben(st.monat || Z.heute().slice(0, 7)))[k.id] || 0; if (v > k.budget) AS.hinweis(`${k.name}: Budget um ${AS.euro(v - k.budget, 2)} überschritten`); else if (v > k.budget * .85) AS.hinweis(`${k.name}: noch ${AS.euro(k.budget - v, 2)} im Budget`); }
  function ausgabeFenster(id, vorlage) {
    const alt = id ? G().ausgaben.find(a => a.id === id) : null, a = alt ? { ...alt } : { id: S.id(), datum: Z.heute(), betrag: 0, text: '', kat: null, ...(vorlage || {}) };
    if (!a.kat) a.kat = AS.geldKat(a.text) || 'sonst';
    AS.fenster(`<h2 class="disp">${alt ? 'Ausgabe' : 'Neue Ausgabe'}</h2>${vorlage ? '<p class="mini" style="margin-top:-4px">Von Nox aus dem Kassenzettel gelesen. Bitte kurz prüfen.</p>' : ''}
      <div class="feld"><label>Wofür</label><input id="ga-t" value="${AS.esc(a.text)}" maxlength="60"></div>
      <div class="zeile"><div class="feld"><label>Betrag</label><input id="ga-b" data-betrag data-schritt="1" value="${AS.zahlText(a.betrag)}"></div><div class="feld"><label>Datum</label><input id="ga-d" type="date" value="${a.datum}"></div></div>
      <div class="feld"><label>Kategorie</label><div class="gd-kchips">${kats().map(k => `<button class="gd-kc ${a.kat === k.id ? 'an' : ''}" data-fk="${k.id}" style="--c:${k.farbe}">${AS.i(k.icon)}${AS.esc(k.name)}</button>`).join('')}</div></div>
      ${a.foto ? `<img class="gd-beleg" id="ga-img" alt="Kassenzettel">` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="ga-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ga-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        if (a.foto && AS.dateiBild) { const u = AS.dateiBild(a.foto), i = AS.$('#ga-img', el); if (i && u) i.src = u; else if (i) i.remove(); }
        el.addEventListener('click', e => { const b = e.target.closest('[data-fk]'); if (!b) return; a.kat = b.dataset.fk; AS.$$('[data-fk]', el).forEach(x => x.classList.toggle('an', x === b)); AS.ton('klick'); });
        AS.$('#ga-t', el).addEventListener('input', e => { const k = AS.geldKat(e.target.value); if (k && !alt) { a.kat = k; AS.$$('[data-fk]', el).forEach(x => x.classList.toggle('an', x.dataset.fk === k)); } });
        AS.$('#ga-ok', el).onclick = () => { a.text = AS.$('#ga-t', el).value.trim() || 'Ausgabe'; a.betrag = AS.zahlAus(AS.$('#ga-b', el).value); a.datum = AS.$('#ga-d', el).value || Z.heute(); if (!a.betrag) { AS.ton('fehler'); return; } S.aendern(d => { const l = d.geld.ausgaben, i = l.findIndex(x => x.id === a.id); if (i >= 0) l[i] = a; else l.push(a); }, 'geld'); AS.ton('erledigt'); zu(); neu(); warnBudget(a.kat); };
        const w = AS.$('#ga-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Ausgabe gelöscht', () => S.aendern(d => d.geld.ausgaben = d.geld.ausgaben.filter(x => x.id !== a.id), 'geld'), neu); neu(); };
      });
  }
  async function kassenzettel(datei) {
    if (!AS.kiBild || !AS.kiBild.verfuegbar()) { AS.hinweis('Für Kassenzettel braucht Nox Claude oder OpenAI im Studio.'); return; }
    AS.hinweis('Nox liest den Kassenzettel …');
    try {
      const bild = await AS.kiBild.verkleinern(datei, 1600);
      const r = await AS.kiBild.lesen({ bild, auftrag: `Das ist ein Kassenzettel oder eine Quittung. Lies den Namen des Geschäfts, den Gesamtbetrag in Euro (die Endsumme, nicht einzelne Posten) und das Datum (JJJJ-MM-TT). Wähle die passendste Kategorie aus: ${kats().map(k => k.id + ' (' + k.name + ')').join(', ')}. Erfinde nichts; was nicht lesbar ist, lass leer.`, schema: { type: 'object', properties: { laden: { type: 'string' }, betrag: { type: 'number' }, datum: { type: 'string' }, kategorie: { type: 'string' } }, required: ['betrag'] } });
      const x = r.daten || {};
      let foto = null; try { foto = AS.bildSpeichernGross ? await AS.bildSpeichernGross(datei, 1400) : null; } catch (e) { foto = null; }
      ausgabeFenster(null, { text: String(x.laden || '').slice(0, 60), betrag: +x.betrag || 0, datum: /^\d{4}-\d{2}-\d{2}$/.test(x.datum || '') && x.datum <= Z.heute() ? x.datum : Z.heute(), kat: kats().some(k => k.id === x.kategorie) ? x.kategorie : null, foto });
    } catch (e) { AS.ton('fehler'); AS.hinweis(e.message || 'Der Kassenzettel ließ sich nicht lesen.'); }
  }
  function einnahmenFenster() {
    let l = JSON.parse(JSON.stringify(G().einnahmen));
    const brutto = AS.verguetungMonat ? AS.verguetungMonat(st.monat) : 0;
    const zeilen = () => l.map((e, i) => e.link === 'verguetung'
      ? `<div class="gd-ez gd-vg"><span class="gd-vgn">${AS.i('student')}<b>Vergütung aus Ausbildung</b><span class="mini">${brutto ? AS.euro(brutto, 2) + ' brutto im ' + Z.MONATE[+st.monat.slice(5) - 1] + ', steigt mit dem Ausbildungsjahr' : 'Beträge unter Ausbildung, Amt, Vergütung eintragen'}</span></span><button class="rund" data-ew="${i}" aria-label="Entfernen">${AS.i('trash')}</button><div class="gd-abz">${[0, 1, 2].map(j => `<label class="mini">Abzüge ${j + 1}. Jahr<input value="${AS.zahlText((e.abzuege || [])[j] != null && (e.abzuege || [])[j] !== '' ? e.abzuege[j] : e.abzug)}" data-ea="${i}|${j}" inputmode="decimal" placeholder="0" maxlength="8"></label>`).join('')}</div></div>`
      : `<div class="gd-ez"><input value="${AS.esc(e.name)}" data-en="${i}" placeholder="z. B. Kindergeld" maxlength="40"><input value="${AS.zahlText(e.betrag)}" data-eb="${i}" inputmode="decimal" placeholder="Betrag" maxlength="9"><select data-ei="${i}">${AS.INTERVALLE.map(([k, n]) => `<option value="${k}" ${e.intervall === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="rund" data-ew="${i}" aria-label="Entfernen">${AS.i('trash')}</button></div>`).join('');
    AS.fenster(`<h2 class="disp">Einnahmen</h2><p class="mini" style="margin-top:-4px">Was regelmäßig reinkommt. Jährliches wird auf den Monat umgerechnet. Bei der Vergütung trägst du die Abzüge pro Ausbildungsjahr ein (Differenz zwischen brutto und dem, was auf dem Konto ankommt, siehe Gehaltsabrechnung). Kennst du das nächste Jahr noch nicht, lass den Wert stehen und pass ihn später an.</p><div id="gd-el">${zeilen()}</div>
      <div class="gd-eknopf">${l.some(e => e.link === 'verguetung') ? '' : `<button class="addc2" id="gd-vg">${AS.i('student')}Vergütung aus Ausbildung verknüpfen</button>`}<button class="addc2" id="gd-en">${AS.i('plus')}Einnahme hinzufügen</button></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gd-eok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        const neuZ = () => { AS.$('#gd-el', el).innerHTML = zeilen(); const v = AS.$('#gd-vg', el); if (v && l.some(e => e.link === 'verguetung')) v.remove(); };
        el.oninput = el.onchange = e => { const t = e.target; if (t.dataset.en != null) l[+t.dataset.en].name = t.value; if (t.dataset.eb != null) l[+t.dataset.eb].betrag = AS.zahlAus(t.value); if (t.dataset.ei != null) l[+t.dataset.ei].intervall = t.value; if (t.dataset.ea != null) { const [i, j] = t.dataset.ea.split('|').map(Number), e = l[i]; e.abzuege = e.abzuege || [e.abzug || 0, e.abzug || 0, e.abzug || 0]; e.abzuege[j] = AS.zahlAus(t.value); } };
        el.onclick = e => {
          if (e.target.closest('#gd-en')) { l.push({ id: S.id(), name: '', betrag: 0, intervall: 'monat' }); neuZ(); return; }
          if (e.target.closest('#gd-vg')) { const alt = l.find(x => x.betrag && /vergütung|verguetung|ausbildung/i.test(x.name || '')); if (alt) AS.hinweis('Lösch deine alte Zeile „' + alt.name + '“, sonst zählt die Vergütung doppelt.'); l.unshift({ id: S.id(), name: 'Vergütung', link: 'verguetung', abzug: 0, intervall: 'monat' }); neuZ(); return; }
          const w = e.target.closest('[data-ew]'); if (w) { l.splice(+w.dataset.ew, 1); neuZ(); }
        };
        if (!l.length) { l.push({ id: S.id(), name: '', betrag: 0, intervall: 'monat' }); neuZ(); }
        AS.$('#gd-eok', el).onclick = () => { S.aendern(d => d.geld.einnahmen = l.filter(e => e.betrag || e.link), 'geld'); AS.ton('erledigt'); zu(); neu(); };
      });
  }
  function katsFenster() {
    let l = JSON.parse(JSON.stringify(kats()));
    const zeilen = () => l.map((k, i) => `<div class="gd-kr" style="--c:${k.farbe}"><button class="gd-ki" data-kf="${i}" title="Farbe wechseln">${AS.i(k.icon)}</button><input value="${AS.esc(k.name)}" data-kn="${i}" maxlength="24"><label class="mini">Budget<input value="${AS.zahlText(k.budget)}" data-kb="${i}" inputmode="decimal" placeholder="kein" maxlength="7"></label>${l.length > 1 && k.id !== 'sonst' ? `<button class="rund" data-kw="${i}" aria-label="Entfernen">${AS.i('trash')}</button>` : '<span class="rund-platz"></span>'}</div>`).join('');
    AS.fenster(`<h2 class="disp">Kategorien und Budgets</h2><p class="mini" style="margin-top:-4px">Budget pro Monat. Leer lassen, wenn du nur sehen willst, wohin dein Geld geht.</p><div id="gd-kl">${zeilen()}</div>
      <button class="addc2" id="gd-kneu">${AS.i('plus')}Kategorie hinzufügen</button>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gd-kok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(560px,100%)';
        const neuZ = () => AS.$('#gd-kl', el).innerHTML = zeilen();
        el.oninput = e => { const t = e.target; if (t.dataset.kn != null) l[+t.dataset.kn].name = t.value; if (t.dataset.kb != null) l[+t.dataset.kb].budget = AS.zahlAus(t.value); };
        el.onclick = e => {
          if (e.target.closest('#gd-kneu')) { l.splice(l.length - 1, 0, { id: S.id(), name: 'Neu', icon: 'tag', farbe: FARBEN[l.length % FARBEN.length], budget: 0 }); neuZ(); return; }
          const f = e.target.closest('[data-kf]'); if (f) { const k = l[+f.dataset.kf]; k.farbe = FARBEN[(FARBEN.indexOf(k.farbe) + 1) % FARBEN.length]; neuZ(); return; }
          const w = e.target.closest('[data-kw]'); if (w) { l.splice(+w.dataset.kw, 1); neuZ(); }
        };
        AS.$('#gd-kok', el).onclick = () => { const ids = new Set(l.map(k => k.id)); S.aendern(d => { d.geld.kategorien = l.map(k => ({ ...k, name: k.name.trim() || 'Ohne Namen' })); d.geld.ausgaben.forEach(a => { if (a.kat && !ids.has(a.kat)) a.kat = 'sonst'; }); }, 'geld'); AS.ton('erledigt'); zu(); neu(); };
      });
  }
  function zielFenster(id) {
    const alt = id ? G().sparziele.find(z => z.id === id) : null, z = alt ? { ...alt } : { id: S.id(), name: '', ziel: 0, stand: 0, farbe: FARBEN[G().sparziele.length % FARBEN.length], bis: '', auto: false };
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(z.name) : 'Neues Sparziel'}</h2>
      <div class="feld"><label>Wofür</label><input id="gz-n" value="${AS.esc(z.name)}" placeholder="z. B. Urlaub Sommer" maxlength="40"></div>
      <div class="zeile"><div class="feld"><label>Ziel</label><input id="gz-z" data-betrag data-schritt="50" value="${AS.zahlText(z.ziel)}"></div><div class="feld"><label>Schon gespart</label><input id="gz-s" data-betrag data-schritt="10" value="${AS.zahlText(z.stand)}"></div></div>
      <div class="zeile"><div class="feld"><label>Bis wann (optional)</label><input id="gz-bis" type="month" value="${(z.bis || '').slice(0, 7)}"></div><div class="feld"><label>Pro Monat nötig</label><div class="gd-rate-f" id="gz-rate">–</div></div></div>
      <label class="schalter-z"><input type="checkbox" id="gz-auto" ${z.auto ? 'checked' : ''}><span>Beim Monatswechsel automatisch zurücklegen</span></label>
      ${alt ? `<div class="gd-ein"><span class="mini">Jetzt zurücklegen</span>${[10, 25, 50].map(v => `<button class="btn klein" data-plus="${v}">+ ${v} €</button>`).join('')}</div>` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="gz-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gz-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        let plus = 0;
        const rate = () => { const t = { ziel: AS.zahlAus(AS.$('#gz-z', el).value), stand: AS.zahlAus(AS.$('#gz-s', el).value), bis: AS.$('#gz-bis', el).value ? AS.$('#gz-bis', el).value + '-28' : '' }; const r = rateVon(t); AS.$('#gz-rate', el).textContent = t.bis ? (r ? AS.euro(r) : 'erreicht') : 'Termin wählen'; };
        rate(); el.addEventListener('input', rate);
        el.onclick = e => { const p = e.target.closest('[data-plus]'); if (p) { const f = AS.$('#gz-s', el); plus += +p.dataset.plus; f.value = AS.zahlText(AS.zahlAus(f.value) + +p.dataset.plus); rate(); AS.ton('klick'); } };
        AS.$('#gz-ok', el).onclick = () => {
          z.name = AS.$('#gz-n', el).value.trim(); z.ziel = AS.zahlAus(AS.$('#gz-z', el).value); z.stand = AS.zahlAus(AS.$('#gz-s', el).value); z.bis = AS.$('#gz-bis', el).value ? AS.$('#gz-bis', el).value + '-28' : ''; z.auto = AS.$('#gz-auto', el).checked && !!z.bis;
          if (!z.name || !z.ziel) { AS.ton('fehler'); return; } const vorher = alt ? alt.stand < alt.ziel : true;
          S.aendern(d => { const l = d.geld.sparziele, i = l.findIndex(x => x.id === z.id); if (i >= 0) l[i] = z; else l.push(z); if (plus) { d.geld.spar = d.geld.spar || []; d.geld.spar.push({ id: S.id(), datum: Z.heute(), betrag: plus, ziel: z.id }); } if (z.auto && !d.geld.sparLauf) d.geld.sparLauf = Z.heute().slice(0, 7); }, 'geld');
          AS.ton('erledigt'); zu(); neu(); if (vorher && z.stand >= z.ziel) AS.hinweis(`Sparziel erreicht: ${z.name}`);
        };
        const w = AS.$('#gz-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Sparziel gelöscht', () => S.aendern(d => d.geld.sparziele = d.geld.sparziele.filter(x => x.id !== z.id), 'geld'), neu); neu(); };
      });
  }
  function geliehenFenster(id) {
    const alt = id ? (G().geliehen || []).find(x => x.id === id) : null, g = alt ? { ...alt } : { id: S.id(), wer: '', betrag: 0, richtung: 'mir', text: '', datum: Z.heute(), erinnern: '' };
    AS.fenster(`<h2 class="disp">${alt ? 'Geliehen' : 'Neuer Eintrag'}</h2>
      <div class="umsch glas gd-ri">${[['mir', 'Mir schuldet jemand'], ['ich', 'Ich schulde']].map(([k, n]) => `<button class="${g.richtung === k ? 'an' : ''}" data-ri="${k}">${n}</button>`).join('')}</div>
      <div class="zeile"><div class="feld"><label>Wer</label><input id="gl-w" value="${AS.esc(g.wer)}" maxlength="40"></div><div class="feld"><label>Betrag</label><input id="gl-b" data-betrag data-schritt="5" value="${AS.zahlText(g.betrag)}"></div></div>
      <div class="feld"><label>Wofür (optional)</label><input id="gl-t" value="${AS.esc(g.text)}" maxlength="60" placeholder="z. B. Kino"></div>
      <div class="feld"><label>Erinnern am (optional)</label><input id="gl-e" type="date" value="${g.erinnern || ''}"></div>
      <div class="fuss">${alt ? `<button class="btn rot" id="gl-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gl-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.addEventListener('click', e => { const r = e.target.closest('[data-ri]'); if (!r) return; g.richtung = r.dataset.ri; AS.$$('[data-ri]', el).forEach(x => x.classList.toggle('an', x === r)); AS.ton('klick'); });
        AS.$('#gl-ok', el).onclick = () => {
          g.wer = AS.$('#gl-w', el).value.trim(); g.betrag = AS.zahlAus(AS.$('#gl-b', el).value); g.text = AS.$('#gl-t', el).value.trim(); const e = AS.$('#gl-e', el).value;
          if (!g.wer || !g.betrag) { AS.ton('fehler'); return; }
          S.aendern(d => {
            d.geld.geliehen = d.geld.geliehen || [];
            if (e && e !== g.erinnern) { const titel = g.richtung === 'mir' ? `${g.wer} wegen ${AS.euro(g.betrag, 2)} erinnern` : `${AS.euro(g.betrag, 2)} an ${g.wer} zurückzahlen`; if (g.erid) d.erinnerungen = d.erinnerungen.filter(x => x.id !== g.erid); g.erid = S.id(); d.erinnerungen.push({ id: g.erid, titel, notiz: g.text || '', faellig: e, zeit: '18:00', erinnerung: { datum: e, zeit: '18:00' }, tags: [], erledigt: false, erstellt: new Date().toISOString() }); }
            g.erinnern = e;
            const l = d.geld.geliehen, i = l.findIndex(x => x.id === g.id); if (i >= 0) l[i] = g; else l.push(g);
          }, 'geld');
          AS.ton('erledigt'); zu(); neu();
        };
        const w = AS.$('#gl-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo('Eintrag gelöscht', () => S.aendern(d => d.geld.geliehen = (d.geld.geliehen || []).filter(x => x.id !== g.id), 'geld'), neu); neu(); };
      });
  }
  function klick(e) {
    if (e.target.closest('[data-bezug]')) return;
    const a = e.target.closest('[data-g]')?.dataset.g;
    if (a === 'zurueck' || a === 'vor') { st.monat = plusMonat(st.monat, a === 'vor' ? 1 : -1); AS.ton('klick'); render('still'); return; }
    if (a === 'ausgabe') return ausgabeFenster(null);
    if (a === 'foto') { AS.$('#gd-foto', st.main).click(); return; }
    if (a === 'schnell') return schnell();
    if (a === 'einnahmen') return einnahmenFenster();
    if (a === 'kats') return katsFenster();
    if (a === 'fix') { location.hash = '#/vertraege'; return; }
    if (a === 'ziel-neu') return zielFenster(null);
    if (a === 'gel-neu') return geliehenFenster(null);
    if (a === 'tanken') return tankFenster(null);
    if (a === 'ab-spaeter') { const ab = AS.monatsAbschluss(); if (ab) AS.monatsAbschlussBuchen(ab.m, 0); AS.ton('zu'); neu(); return; }
    if (a === 'reset') return resetFenster();
    if (a === 'fahrgeld') { const f = AS.$('#gd-fb', st.main), b = AS.zahlAus(f.value); if (!b) { AS.ton('fehler'); f.focus(); return; } S.aendern(d => { d.geld.extra = d.geld.extra || []; d.geld.extra.push({ id: S.id(), datum: st.monat === Z.heute().slice(0, 7) ? Z.heute() : st.monat + '-01', betrag: b, text: 'Fahrgeld', art: 'fahrgeld' }); }, 'geld'); AS.ton('erledigt'); neu(); return; }
    const abb = e.target.closest('[data-ab]'); if (abb) { const ab = AS.monatsAbschluss(), zid = (AS.$('#gd-abziel', st.main) || {}).value; if (ab && zid) { AS.monatsAbschlussBuchen(ab.m, +abb.dataset.ab, zid); AS.ton('erledigt'); AS.hinweis(`${AS.euro(+abb.dataset.ab, 2)} zurückgelegt`); neu(); } return; }
    const kc = e.target.closest('[data-kc]'); if (kc) { st.kat = st.kat === kc.dataset.kc && st.katFix ? null : kc.dataset.kc; st.katFix = !!st.kat; AS.$$('[data-kc]', st.main).forEach(b => b.classList.toggle('an', b.dataset.kc === st.kat)); AS.ton('klick'); return; }
    const mo = e.target.closest('[data-monat]'); if (mo) { st.monat = mo.dataset.monat; AS.ton('klick'); render('still'); return; }
    const gok = e.target.closest('[data-gel-ok]'); if (gok) { const id = gok.dataset.gelOk; AS.mitUndo('Als zurückgezahlt markiert', () => S.aendern(d => { const x = (d.geld.geliehen || []).find(y => y.id === id); if (x) { x.erledigt = true; if (x.erid) d.erinnerungen = d.erinnerungen.filter(r => r.id !== x.erid); } }, 'geld'), neu); AS.ton('erledigt'); neu(); return; }
    const gl = e.target.closest('[data-gel]'); if (gl) return geliehenFenster(gl.dataset.gel);
    const au = e.target.closest('[data-aus]'); if (au) return ausgabeFenster(au.dataset.aus);
    const tk = e.target.closest('[data-tank]'); if (tk) return tankFenster(tk.dataset.tank);
    const z = e.target.closest('[data-ziel]'); if (z) return zielFenster(z.dataset.ziel);
  }
  window.addEventListener('as-warteschlange', () => { if (st.main && st.main.isConnected && location.hash.startsWith('#/geld')) neu(); });
  window.addEventListener('as-fg', () => { if (st.main && st.main.isConnected && location.hash.startsWith('#/geld')) neu(); });
  function taste(e) { if (e.key === 'Enter' && (e.target.id === 'gd-t' || e.target.id === 'gd-b')) { e.preventDefault(); schnell(); } if (e.key === 'Enter' && e.target.id === 'gd-fb') { e.preventDefault(); klick({ target: AS.$('[data-g="fahrgeld"]', st.main) }); } }
  function eingabe(e) { if (e.target.id === 'gd-t') katWahl(e.target.value); }
  function aenderung(e) { if (e.target.id === 'gd-foto' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; kassenzettel(f); } }
  AS.geldEinnahmen = () => einnahmenFenster();
  AS.geldAusgabe = i => { const text = String(i.text || 'Ausgabe').slice(0, 60), a = { id: S.id(), datum: /^\d{4}-\d{2}-\d{2}$/.test(i.datum || '') ? i.datum : Z.heute(), betrag: AS.zahlAus(i.betrag), text, kat: AS.geldKat(text) || 'sonst' }; S.aendern(d => d.geld.ausgaben.push(a), 'geld'); return a; };
  AS.geldMonat = m => { m = m || Z.heute().slice(0, 7); const x = monat(m); return { einnahmen: x.ein + x.ex, fix: x.fx, ausgaben: x.summeAus, rest: x.rest }; };
  /* Für die Heute-Seite: Ausgaben des Monats nach Kategorie, größte zuerst, mit dem letzten Eintrag je Kategorie */
  AS.geldNachKat = m => { const aus = ausgaben(m || Z.heute().slice(0, 7)).filter(a => !a.kasse); return Object.entries(proKat(aus)).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const k = katVon(id); return { id, name: k.name, icon: k.icon, farbe: k.farbe, summe: v, letzte: aus.find(a => katVon(a.kat).id === id) }; }); };
  AS.geldTag = () => { const x = monat(Z.heute().slice(0, 7)); return x.ein || x.ex ? { rest: x.rest, ...tagesBudget(x.rest) } : null; };
  AS.geldAusgabeNeu = () => ausgabeFenster();
  AS.seiten.geld = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = eingabe; m.onchange = aenderung; }, neu: ['geld', 'vertraege', 'geschenke', 'ausbildung', 'alles'] };
})();
