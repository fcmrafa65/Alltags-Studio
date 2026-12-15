/* v0.43: Verbindet, was schon da ist
   · Lücken: was der App noch fehlt, damit sie richtig rechnet (AS.luecken), im Studio unter „Daten“ und als Hinweis von Nox
   · Jahresziele: Widget „Jahresziele“, Fortschritt kommt automatisch aus Sparzielen, Prüfungsthemen, Berichtsheft und Gewohnheiten
   · Geld heute: Widget mit „pro Tag noch drin“, am Zahltag (und zwei Tage danach) die Aufteilung der Vergütung
   · Monatsabschluss: AS.monatsAbschluss() für die Karte in „Geld“ in den ersten 7 Tagen des Monats
   · Warteschlange: AS.warteschlange für Einträge in die Fahrgemeinschaft, die ohne Internet nicht ankommen
   Daten: S.d.ziele = { liste:[{ id, name, art:'spar'|'pruefung'|'bericht'|'gewohnheit'|'zahl', ref, ziel, wert }] },
          S.d.geld.abschluss = { 'JJJJ-MM': { betrag, ziel } | { spaeter:true } }, S.d.einstellungen.exportZuletzt */
(function () {
  const S = AS.store, Z = AS.zeit;
  const A = () => S.d.ausbildung || {};

  /* ---------- Lücken ---------- */
  AS.luecken = function () {
    const d = S.d, a = A(), l = [], geh = (hash, fn) => () => { if (!location.hash.startsWith(hash)) location.hash = hash; if (fn) setTimeout(fn, 450); };
    const hatAusb = !!(a.start || (a.stationen || []).length || (a.bloecke || []).length);
    if (hatAusb && !a.start) l.push({ text: 'Beginn der Ausbildung fehlt', wo: 'Ausbildung', los: geh('#/ausbildung') });
    if (hatAusb && !a.urlaubAnspruch) l.push({ text: 'Urlaubsanspruch fehlt', wo: 'Ausbildung', los: geh('#/ausbildung', () => AS.ausbildungUrlaubFenster && AS.ausbildungUrlaubFenster()) });
    const vt = ((d.vertraege || {}).liste || []).filter(v => !v.gekuendigt && +v.betrag > 0);
    const ohneTag = vt.filter(v => !v.tag && (v.intervall || 'monat') === 'monat');
    if (ohneTag.length) l.push({ text: ohneTag.length === 1 ? `${ohneTag[0].name}: Abbuchungstag fehlt` : `${ohneTag.length} Verträge ohne Abbuchungstag`, wo: 'Verträge', los: geh('#/vertraege', () => AS.vertragOeffnen && AS.vertragOeffnen(ohneTag[0].id)) });
    const ohneFrist = vt.filter(v => !v.monatlichKuendbar && !v.kuendigenBis);
    if (ohneFrist.length) l.push({ text: ohneFrist.length === 1 ? `${ohneFrist[0].name}: Kündigungsfrist fehlt` : `${ohneFrist.length} Verträge ohne Kündigungsfrist`, wo: 'Verträge', los: geh('#/vertraege', () => AS.vertragOeffnen && AS.vertragOeffnen(ohneFrist[0].id)) });
    const g = d.geld || { einnahmen: [] }, vg = (g.einnahmen || []).find(e => e.link === 'verguetung');
    if (!(g.einnahmen || []).length && hatAusb) l.push({ text: 'Einnahmen fehlen, Geld kann nichts ausrechnen', wo: 'Geld', los: geh('#/geld', () => AS.geldEinnahmen && AS.geldEinnahmen()) });
    if (vg && !((a.verguetung || {}).jahre || []).some(Boolean)) l.push({ text: 'Vergütung verknüpft, aber ohne Beträge', wo: 'Ausbildung', los: geh('#/ausbildung') });
    if (vg && !(vg.abzuege || []).some(x => +x) && !+vg.abzug) l.push({ text: 'Abzüge der Vergütung fehlen', wo: 'Geld', los: geh('#/geld', () => AS.geldEinnahmen && AS.geldEinnahmen()) });
    const ex = d.einstellungen.exportZuletzt, alt = ex ? -Z.tageBis(ex) : 999;
    if (alt > 31 && (d.termine.length || d.aufgaben.length)) l.push({ text: ex ? `Letzte Sicherung als Datei vor ${alt} Tagen` : 'Noch keine Sicherung als Datei', wo: 'Studio', los: () => AS.studioBereich && AS.studioBereich('daten') });
    return l;
  };

  /* ---------- Jahresziele ---------- */
  const Zl = () => (S.d.ziele = S.d.ziele || { liste: [] });
  const ARTEN = [['spar', 'Sparziel aus Geld'], ['pruefung', 'Prüfungsthemen „kann ich“'], ['bericht', 'Berichtsheft-Wochen'], ['gewohnheit', 'Gewohnheit (Tage erledigt)'], ['zahl', 'Eigene Zahl zum Hochzählen']];
  function stand(z) {
    const j = String(new Date().getFullYear());
    if (z.art === 'spar') { const s = ((S.d.geld || {}).sparziele || []).find(x => x.id === z.ref); return s ? { w: s.stand, z: s.ziel, t: `${AS.euro(s.stand)} von ${AS.euro(s.ziel)}`, q: 'aus Sparziel' } : null; }
    if (z.art === 'pruefung') { const l = AS.pruefungThemen ? AS.pruefungThemen() : []; if (!l.length) return { w: 0, z: 1, t: 'noch keine Themen', q: 'aus Prüfung' }; const ok = l.filter(t => t.stand === 'ja').length; return { w: ok, z: l.length, t: `${Math.round(ok / l.length * 100)} %`, q: `${ok} von ${l.length} Themen „kann ich“` }; }
    if (z.art === 'bericht') {
      const b = A().berichte || {}, fertig = Object.entries(b).filter(([k, v]) => k.startsWith(j) && v && (v.status === 'geschrieben' || v.status === 'abgezeichnet')).length;
      const von = A().start && A().start > j + '-01-01' ? A().start : j + '-01-01', soll = Math.max(1, Math.floor((Z.datum(Z.heute()) - Z.datum(von)) / (7 * 864e5)));
      return { w: fertig, z: soll, t: `${fertig} / ${soll}`, q: 'Wochen geschrieben seit Jahresbeginn' };
    }
    if (z.art === 'gewohnheit') {
      const log = (S.d.gewohnheiten || {}).log || {}, n = Object.entries(log).filter(([k, v]) => k.startsWith(j) && (v || []).includes(z.ref)).length, g = AS.gewohnheiten ? AS.gewohnheiten.liste().find(x => x.id === z.ref) : null;
      return { w: n, z: +z.ziel || 1, t: `${n} / ${+z.ziel || '?'}`, q: g ? `Tage „${g.name}“ erledigt` : 'Gewohnheit gelöscht' };
    }
    return { w: +z.wert || 0, z: +z.ziel || 1, t: `${+z.wert || 0} / ${+z.ziel || '?'}`, q: 'zum Hochzählen tippen' };
  }
  function wZiele() {
    const l = Zl().liste, j = new Date().getFullYear();
    return `<h3>${AS.i('flag-checkered')}Jahresziele ${j}<button class="btn klein" data-p43="ziele">${AS.i('pencil-simple')}${l.length ? 'Ändern' : 'Anlegen'}</button></h3>
      ${l.map(z => { const s = stand(z); if (!s) return ''; const fertig = s.w >= s.z; return `<div class="zl-z ${fertig ? 'ok' : ''}" ${z.art === 'zahl' ? `data-p43="plus" data-id="${z.id}" role="button" tabindex="0"` : ''}><div class="zl-k"><span>${AS.esc(z.name)}</span><b>${fertig ? AS.i('check') : ''}${s.t}</b></div>${AS.leiste(s.w, s.z)}<span class="mini">${AS.esc(s.q)}</span></div>`; }).join('') || `<p class="mini">Drei bis fünf Ziele fürs Jahr. Der Fortschritt kommt von selbst aus deinen Seiten, zum Beispiel aus einem Sparziel oder deinen Prüfungsthemen.</p>`}`;
  }
  function zieleFenster() {
    let l = JSON.parse(JSON.stringify(Zl().liste));
    const sz = (S.d.geld || {}).sparziele || [], gw = AS.gewohnheiten ? AS.gewohnheiten.liste() : [];
    const refWahl = (z, i) => z.art === 'spar' ? `<select data-zr="${i}">${sz.map(x => `<option value="${x.id}" ${z.ref === x.id ? 'selected' : ''}>${AS.esc(x.name)}</option>`).join('') || '<option value="">erst ein Sparziel in Geld anlegen</option>'}</select>`
      : z.art === 'gewohnheit' ? `<select data-zr="${i}">${gw.map(x => `<option value="${x.id}" ${z.ref === x.id ? 'selected' : ''}>${AS.esc(x.name)}</option>`).join('') || '<option value="">erst eine Gewohnheit anlegen</option>'}</select><input data-zz="${i}" inputmode="numeric" value="${z.ziel || ''}" placeholder="Ziel in Tagen" maxlength="4">`
      : z.art === 'zahl' ? `<input data-zz="${i}" inputmode="numeric" value="${z.ziel || ''}" placeholder="Ziel, z. B. 12" maxlength="6">` : '';
    const zeilen = () => l.map((z, i) => `<div class="zl-e"><div class="zeile"><input data-zn="${i}" value="${AS.esc(z.name)}" placeholder="z. B. Zwischenprüfung vorbereitet" maxlength="50"><button class="rund" data-zw="${i}" aria-label="Entfernen">${AS.i('trash')}</button></div><div class="zl-e2"><select data-za="${i}">${ARTEN.map(([k, n]) => `<option value="${k}" ${z.art === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${refWahl(z, i)}</div></div>`).join('');
    AS.fenster(`<h2 class="disp">Jahresziele ${new Date().getFullYear()}</h2><p class="mini" style="margin-top:-4px">Höchstens fünf. Wähl, woher der Fortschritt kommt, dann musst du nichts nachtragen.</p><div id="zl-l">${zeilen()}</div>
      <button class="addc2" id="zl-neu">${AS.i('plus')}Ziel hinzufügen</button>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="zl-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      el.style.width = 'min(560px,100%)';
      const neuZ = () => { AS.$('#zl-l', el).innerHTML = zeilen(); const n = AS.$('#zl-neu', el); if (n) n.style.display = l.length >= 5 ? 'none' : ''; }; neuZ();
      el.oninput = el.onchange = e => { const t = e.target, d = t.dataset;
        if (d.zn != null) l[+d.zn].name = t.value; if (d.zz != null) l[+d.zz].ziel = +t.value || 0; if (d.zr != null) l[+d.zr].ref = t.value;
        if (d.za != null && e.type === 'change') { const z = l[+d.za]; z.art = t.value; z.ref = z.art === 'spar' ? (sz[0] || {}).id || '' : z.art === 'gewohnheit' ? (gw[0] || {}).id || '' : ''; neuZ(); } };
      el.onclick = e => { if (e.target.closest('#zl-neu') && l.length < 5) { l.push({ id: S.id(), name: '', art: 'pruefung', ref: '', ziel: 0, wert: 0 }); neuZ(); } const w = e.target.closest('[data-zw]'); if (w) { l.splice(+w.dataset.zw, 1); neuZ(); } };
      AS.$('#zl-ok', el).onclick = () => { const ok = l.filter(z => z.name.trim()).map(z => ({ ...z, name: z.name.trim() })); S.aendern(d => { d.ziele = d.ziele || { liste: [] }; d.ziele.liste = ok; }, 'widgets'); AS.ton('erledigt'); zu(); };
    });
  }

  /* ---------- Geld heute und Zahltag ---------- */
  function wGeld() {
    if (!AS.geldMonat) return `<h3>${AS.i('wallet')}Geld</h3><p class="mini">Öffne einmal „Geld“.</p>`;
    const h = Z.heute(), m = h.slice(0, 7), x = AS.geldMonat(m), g = S.d.geld || {}, vg = (g.einnahmen || []).find(e => e.link === 'verguetung');
    const zt = AS.zahltagNaechster && AS.zahltagNaechster(), letzter = (() => { if (!zt) return null; const d = Z.datum(zt); d.setMonth(d.getMonth() - 1); return Z.iso(d); })();
    const zahltag = vg && letzter && Z.tageBis(letzter) <= 0 && Z.tageBis(letzter) >= -2 || (vg && zt === h);
    if (zahltag) {
      const netto = x.einnahmen, sp = (g.sparziele || []).filter(z => z.auto && z.bis && z.stand < z.ziel).reduce((s, z) => s + Math.ceil((z.ziel - z.stand) / Math.max(1, Math.round((Z.datum(z.bis) - Z.datum(h)) / (30.4 * 864e5)))), 0);
      const frei = netto - x.fix - sp, tage = Math.max(1, zt && zt > h ? Z.tageBis(zt) : 30);
      return `<h3>${AS.i('coins')}Vergütung ist da<span class="mini">Zahltag</span></h3>
        <div class="gdh-z"><span>Im Monat rein</span><b>${AS.euro(netto, 2)}</b></div><div class="gdh-z"><span>Fixkosten</span><b>− ${AS.euro(x.fix, 2)}</b></div>${sp ? `<div class="gdh-z"><span>Sparziele</span><b>− ${AS.euro(sp, 2)}</b></div>` : ''}
        <div class="gdh-z gdh-s"><span>Frei bis zum nächsten Zahltag</span><b>${AS.euro(frei, 2)}</b></div><span class="mini">etwa ${AS.euro(frei / tage)} pro Tag</span>`;
    }
    const zt2 = zt && zt > h ? zt : Z.iso(new Date(Z.datum(h).getFullYear(), Z.datum(h).getMonth() + 1, 0)), tage = Math.max(1, Z.tageBis(zt2));
    return `<h3>${AS.i('wallet')}Geld<span class="mini">${Z.MONATE[+m.slice(5) - 1]}</span></h3>
      <div class="gdh-gross"><b class="disp ${x.rest < 0 ? 'rot' : ''}">${AS.euro(x.rest > 0 ? x.rest / tage : x.rest, 2)}</b><span class="mini">${x.rest > 0 ? `pro Tag noch drin, ${tage} ${tage === 1 ? 'Tag' : 'Tage'} bis ${zt && zt > h ? 'zur Vergütung' : 'Monatsende'}` : 'im Minus diesen Monat'}</span></div>
      ${x.einnahmen ? AS.leiste(x.fix + x.ausgaben, x.einnahmen, x.rest < 0 ? '#FF6B6B' : '') : '<span class="mini">Trag in „Geld“ deine Einnahmen ein.</span>'}`;
  }

  /* ---------- Monatsabschluss (Karte in Geld) ---------- */
  AS.monatsAbschluss = function () {
    const h = Z.heute(); if (+h.slice(8) > 7 || !AS.geldMonat) return null;
    const d = Z.datum(h); d.setDate(0); const m = Z.iso(d).slice(0, 7), g = S.d.geld || {};
    if ((g.abschluss || {})[m]) return null;
    const x = AS.geldMonat(m); if (!x.einnahmen || x.rest <= 0) return null;
    return { m, rest: Math.round(x.rest * 100) / 100, ziele: (g.sparziele || []).filter(z => z.stand < z.ziel) };
  };
  AS.monatsAbschlussBuchen = function (m, betrag, zielId) {
    S.aendern(d => { d.geld.abschluss = d.geld.abschluss || {}; if (!betrag) { d.geld.abschluss[m] = { spaeter: true }; return; }
      const z = d.geld.sparziele.find(x => x.id === zielId); if (!z) return; z.stand = Math.round((z.stand + betrag) * 100) / 100;
      /* Zählt im alten Monat: dort war das Geld übrig */
      d.geld.spar = d.geld.spar || []; d.geld.spar.push({ id: S.id(), datum: m + '-28', betrag, ziel: zielId, abschluss: true });
      d.geld.abschluss[m] = { betrag, ziel: zielId }; }, 'geld');
  };

  /* ---------- Warteschlange (Fahrgemeinschaft offline) ---------- */
  const WS = 'alltags-studio-warteschlange';
  const ws = { liste() { try { return JSON.parse(localStorage.getItem(WS) || '[]'); } catch (e) { return []; } }, speichern(l) { try { localStorage.setItem(WS, JSON.stringify(l)); } catch (e) { } } };
  ws.dazu = x => { const l = ws.liste(); l.push({ ...x, id: S.id(), am: Date.now() }); ws.speichern(l); window.dispatchEvent(new Event('as-warteschlange')); };
  ws.abarbeiten = async () => {
    const l = ws.liste(); if (!l.length || !navigator.onLine || !AS.fg) return; const rest = [];
    for (const x of l) { try { if (x.art === 'reset') await AS.fg.resetSpeichern({ datum: x.datum, km: x.km, direkt: true }); } catch (e) { rest.push(x); } }
    ws.speichern(rest); if (rest.length < l.length) { AS.hinweis(`${l.length - rest.length} ${l.length - rest.length === 1 ? 'Eintrag' : 'Einträge'} an die Fahrgemeinschaft nachgereicht`); window.dispatchEvent(new Event('as-warteschlange')); }
  };
  AS.warteschlange = ws;
  addEventListener('online', () => setTimeout(ws.abarbeiten, 1500));
  setTimeout(ws.abarbeiten, 8000);

  /* ---------- Klicks und Widgets ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-p43]'); if (!b) return;
    if (b.dataset.p43 === 'ziele') { e.stopPropagation(); zieleFenster(); }
    if (b.dataset.p43 === 'plus') { const id = b.dataset.id; S.aendern(d => { const z = d.ziele.liste.find(x => x.id === id); if (z) z.wert = (+z.wert || 0) + 1; }, 'widgets'); AS.ton('klick'); }
  });
  if (AS.WIDGETS) { AS.WIDGETS.ziele = { name: 'Jahresziele', icon: 'flag-checkered', w: 2, h: 2, render: wZiele }; AS.WIDGETS.geldheute = { name: 'Geld heute', icon: 'wallet', w: 2, h: 1, render: wGeld }; }

  /* Nox: einmal am Tag auf Lücken hinweisen, in den ersten 7 Tagen auf den Monatsabschluss */
  if (AS.hinweise) {
    const alt = AS.hinweise.kandidaten;
    AS.hinweise.kandidaten = function () {
      const l = alt(), h = Z.heute(), ma = AS.monatsAbschluss && AS.monatsAbschluss();
      if (ma) l.push({ k: 'abschluss-' + ma.m, prio: 4, text: `${Z.MONATE[+ma.m.slice(5) - 1]} ist abgeschlossen: ${AS.euro(ma.rest, 2)} sind übrig geblieben. Willst du davon etwas zurücklegen?`, seite: 'geld' });
      const lk = AS.luecken(); if (lk.length && Z.datum(h).getDay() === 1) l.push({ k: 'luecken-' + h, prio: 2, text: `Damit ich richtig rechnen kann, fehlen noch ${lk.length} Angaben, zum Beispiel: ${lk[0].text}. Du findest sie im Studio unter Daten.`, seite: 'studio' });
      let schon = []; try { const o = JSON.parse(localStorage.getItem('alltags-studio-hinweise') || '{}'); if (o.tag === h) schon = o.k || []; } catch (e) { }
      return l.filter(x => !schon.includes(x.k)).sort((a, b) => b.prio - a.prio);
    };
  }
})();
