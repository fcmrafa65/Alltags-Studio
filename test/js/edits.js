/* Edits (v0.45): gemeinsame Helfer für das Kreativ-Studio und die Heute-Widgets.
   Daten bleiben in S.d.kreativ.karten (kein zweiter Speicher). Neue Felder pro Karte:
     stil     freier Text, z. B. „Stil B“ oder „Warm, Film“ (Vorschläge aus deinen bisherigen Stilen)
     geplant  'JJJJ-MM-TT', wann der Edit gepostet werden soll (Posting-Plan)
     aufrufe  Zahl, nur von Hand eingetragen; erst dann erscheint „Läuft gut“
   Es werden keine Videos gespeichert, nur Link, Vorschaubild, Song, Stil und Datum.
   Widgets: begruessung (Gruß mit Eingabe), geradedran, postingplan, editbib. Präfix ed- (geprüft: frei). */
(function () {
  const S = AS.store, Z = AS.zeit;
  const K = () => S.d.kreativ || (S.d.kreativ = { karten: [], mood: [] });
  const STUFEN = [['idee', 'Ideen'], ['arbeit', 'In Arbeit'], ['fertig', 'Fertig'], ['online', 'Online']];
  const STUFE_NAME = { idee: 'Idee', arbeit: 'In Arbeit', fertig: 'Fertig', online: 'Online' };
  // Ersatz-Vorschauen ohne eigenes Bild: ruhige Verläufe, fest pro Karte (gleiche Karte = gleiche Farbe)
  const VERL = [
    'linear-gradient(172deg,#17264f 0%,#34508f 55%,#e38a69 100%)', 'linear-gradient(172deg,#e9dcc8 0%,#b99a7a 55%,#3a2c25 100%)',
    'linear-gradient(172deg,#0f3b35 0%,#2a7a64 60%,#9fd0b6 100%)', 'linear-gradient(172deg,#26103f 0%,#6a2ea0 55%,#e25d9a 100%)',
    'linear-gradient(172deg,#a9cdfb 0%,#5b8fe0 55%,#16336e 100%)', 'linear-gradient(172deg,#2a130b 0%,#7c3517 55%,#d9823f 100%)',
    'linear-gradient(172deg,#101418 0%,#2c3640 55%,#8aa0b4 100%)', 'linear-gradient(172deg,#3b0d16 0%,#9b2335 55%,#f2a65a 100%)'
  ];
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  // fester „Zufall“ pro Edit und Balken (gleicher Edit = gleiche Welle), gut durchmischt
  const zufall = (id, i) => { let x = (hash(id) + Math.imul(i + 1, 374761393)) | 0; x = Math.imul(x ^ (x >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917); return (x ^ (x >>> 16)) >>> 0; };
  const verlauf = k => VERL[hash(k.id) % VERL.length];
  const bildUrl = k => k.bild && AS.dateien ? AS.dateien.bild(k.bild) : null;
  const zahl = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' Mio.' : n >= 1e4 ? (n / 1e3).toFixed(1).replace('.', ',') + 'k' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const edits = (stufe) => K().karten.filter(k => k.art === 'edit' && (!stufe || stufe === 'alle' || k.stufe === stufe))
    .sort((a, b) => (b.geaendert || b.datum || '').localeCompare(a.geaendert || a.datum || ''));
  const stile = () => [...new Set(K().karten.map(k => (k.stil || '').trim()).filter(Boolean))].slice(0, 12);
  function vorschau(k, extra = '') {
    const b = bildUrl(k);
    return `<span class="ed-v ${extra}" style="${b ? `background-image:url('${b}')` : `background:${verlauf(k)}`}">${k.stil ? `<small class="ed-tag">${AS.esc(k.stil)}</small>` : ''}</span>`;
  }
  function gepl(von, tage) { // Karten mit Posting-Datum im Zeitraum, dazu überfällige (geplant, aber nicht online) am ersten Tag
    const bis = Z.plusTage(von, tage - 1), h = Z.heute(), m = {};
    K().karten.forEach(k => {
      if (!k.geplant || k.stufe === 'online') return;
      const t = k.geplant < h ? h : k.geplant; if (t < von || t > bis) return;
      (m[t] = m[t] || []).push({ k, ueber: k.geplant < h });
    });
    return m;
  }
  function laeuft(tage = 30) {
    const ab = Z.plusTage(Z.heute(), -tage), l = K().karten.filter(k => k.stufe === 'online' && +k.aufrufe > 0); // zurückgeschobene Edits zählen nicht mehr mit
    if (!l.length) return null;
    const neu = l.filter(k => (k.datum || '') >= ab), basis = neu.length ? neu : l;
    const summe = basis.reduce((s, k) => s + (+k.aufrufe || 0), 0), top = basis.slice().sort((a, b) => b.aufrufe - a.aufrufe);
    return { summe, top, zeitraum: neu.length ? `letzte ${tage} Tage` : 'alle', zahl };
  }
  function oeffnen(id) {
    const los = () => AS.seiteLaden ? AS.seiteLaden('kreativ').then(() => setTimeout(() => AS.kreativOeffnen && AS.kreativOeffnen(id), 260)) : null;
    if (location.hash !== '#/kreativ') location.hash = '#/kreativ'; los();
  }
  function neueIdee(titel, extra = {}) {
    const t = String(titel || '').trim(); if (!t) return null;
    const id = S.id();
    S.aendern(d => { (d.kreativ = d.kreativ || { karten: [], mood: [] }).karten.push(Object.assign({ id, titel: t.slice(0, 60), art: 'edit', stufe: 'idee', fortschritt: 0, song: '', notiz: '', datum: '', link: '', bild: '', stil: '', geplant: '', aufrufe: 0, geaendert: new Date().toISOString() }, extra)); }, 'kreativ');
    return id;
  }
  // Tag im Posting-Plan antippen: einen Edit für diesen Tag einplanen oder gleich eine neue Idee anlegen
  function planen(iso, fertig) {
    const frei = K().karten.filter(k => k.stufe !== 'online' && k.art !== 'aufkleber').sort((a, b) => ['fertig', 'arbeit', 'idee'].indexOf(a.stufe) - ['fertig', 'arbeit', 'idee'].indexOf(b.stufe));
    AS.fenster(`<h2 class="disp">${Z.kurz(iso)} posten</h2>
      ${frei.length ? `<div class="ed-wahl">${frei.map(k => `<button class="ed-wz ${k.geplant === iso ? 'an' : ''}" data-edw="${k.id}">${vorschau(k, 'klein')}<span><b>${AS.esc(k.titel)}</b><small class="mini">${STUFE_NAME[k.stufe] || ''}${k.geplant && k.geplant !== iso ? ' · geplant ' + Z.kurz(k.geplant) : ''}</small></span></button>`).join('')}</div>` : '<p class="mini">Noch keine Edits ohne Veröffentlichung.</p>'}
      <div class="feld"><label>Oder neue Idee für diesen Tag</label><input id="ed-ni" maxlength="60" placeholder="z. B. Jahresrückblick"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Schließen</button><button class="btn voll" id="ed-nok">${AS.i('plus')}Anlegen</button></div>`, (el, zu) => {
      el.onclick = e => {
        const w = e.target.closest('[data-edw]'); if (!w) return;
        const id = w.dataset.edw, schon = (K().karten.find(k => k.id === id) || {}).geplant === iso;
        S.aendern(d => { const k = d.kreativ.karten.find(x => x.id === id); if (k) { k.geplant = schon ? '' : iso; k.geaendert = new Date().toISOString(); } }, 'kreativ');
        AS.ton(schon ? 'zu' : 'erledigt'); zu(); fertig && fertig();
      };
      const ok = () => { const v = AS.$('#ed-ni', el).value; if (!v.trim()) { AS.ton('fehler'); return; } neueIdee(v, { geplant: iso }); AS.ton('erledigt'); zu(); fertig && fertig(); };
      AS.$('#ed-nok', el).onclick = ok; AS.$('#ed-ni', el).onkeydown = e => { if (e.key === 'Enter') ok(); };
    });
  }
  // Ein Tag im Posting-Plan. Die Zelle selbst ist nur für Maus und Finger antippbar; für Tastatur und Bildschirmleser
  // gibt es einen echten „+“-Knopf und jeder geplante Edit ist ein eigener Knopf (keine verschachtelten Schaltflächen).
  // modus 'widget' nutzt data-ed (Klick-Handler hier), modus 'seite' data-ept und data-kk (Kreativ-Studio).
  function planTag(t, i, l, modus) {
    const d = Z.datum(t), w = modus === 'widget', name = Z.kurz(t);
    const tagAttr = w ? `data-ed="tag" data-t="${t}"` : `data-ept="${t}"`;
    return `<div class="ed-pt ${i === 0 ? 'heute' : ''} ${l.length ? 'hat' : ''}" ${tagAttr}>
      <small>${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]}</small><b class="disp">${d.getDate()}</b>
      ${l.map(x => `<button class="ed-pk ${x.ueber ? 'ueber' : ''}" ${w ? `data-ed="auf" data-id="${x.k.id}"` : `data-kk="${x.k.id}"`} aria-label="${AS.esc(x.k.titel)}${x.ueber ? ', überfällig seit ' + Z.kurz(x.k.geplant) : ''}, öffnen">${AS.esc(x.k.titel)}</button>`).join('')}
      <button class="ed-plus" ${tagAttr} aria-label="Am ${name} etwas zum Posten einplanen">${AS.i('plus')}</button></div>`;
  }
  AS.edits = { planTag, STUFEN, STUFE_NAME, edits, stile, vorschau, verlauf, gepl, laeuft, oeffnen, neueIdee, planen, zahl };

  /* ---------- Widgets ---------- */
  const name = () => ((S.d.profil || {}).name || '').trim();
  function wBegruessung() {
    const ar = edits('arbeit'), g = gepl(Z.heute(), 14), naechst = Object.keys(g).sort()[0];
    const satz = ar.length ? `${ar.length === 1 ? '„' + AS.esc(ar[0].titel) + '“ ist' : ar.length + ' Edits sind'} gerade in Arbeit${naechst ? ', als Nächstes gepostet wird ' + (naechst === Z.heute() ? 'heute' : Z.kurz(naechst)) : ''}.`
      : naechst ? `Als Nächstes gepostet wird ${naechst === Z.heute() ? 'heute' : Z.kurz(naechst)}.` : 'Heute ist ein guter Tag für einen neuen Edit.';
    return `<div class="ed-gr">
      <h2 class="disp ed-hallo">${Z.gruss()}${name() ? ', ' + AS.esc(name()) : ''}</h2><p class="ed-satz">${satz}</p>
      <div class="ed-ein" data-kein-lang><input data-ed="ein" maxlength="60" placeholder="Was willst du heute schneiden?" aria-label="Neue Edit-Idee"><button class="rund ed-los" data-ed="los" aria-label="Als Idee speichern">${AS.i('arrow-up')}</button></div></div>`;
  }
  function wGeradeDran() {
    const k = edits('arbeit')[0];
    if (!k) { const n = edits('idee')[0]; return `<h3>${AS.i('scissors')}Gerade dran</h3><p class="mini">Kein Edit in Arbeit.${n ? ` Nächste Idee: <b>${AS.esc(n.titel)}</b>` : ''}</p>${n ? `<button class="btn klein" data-ed="start" data-id="${n.id}">${AS.i('play')}Anfangen</button>` : `<button class="btn klein" data-ed="neu">${AS.i('plus')}Idee</button>`}`; }
    const f = Math.max(0, Math.min(100, +k.fortschritt || 0));
    return `<h3>${AS.i('scissors')}Gerade dran<span class="mini">${k.geplant ? 'posten ' + (k.geplant <= Z.heute() ? 'heute' : Z.kurz(k.geplant)) : 'Schnitt'}</span></h3>
      <div class="ed-gd"><button class="ed-gdb" data-ed="auf" data-id="${k.id}" aria-label="${AS.esc(k.titel)} öffnen">${vorschau(k)}</button>
        <div class="ed-gdt"><b class="ed-tt">${AS.esc(k.titel)}</b><span class="mini">${[k.stil, k.song].filter(Boolean).map(AS.esc).join(' · ') || 'noch ohne Song und Stil'}</span>
          <span class="ed-welle" aria-hidden="true">${[...Array(14)].map((_, i) => `<i style="--h:${30 + zufall(k.id, i) % 71}%;--d:${i * 70}ms"></i>`).join('')}</span>
          <div class="ed-fz"><span class="ed-fb"><i style="width:${f}%"></i></span><span class="mini" data-edf>${f} %</span></div>
          <div class="ed-gk"><button class="btn klein" data-ed="mehr" data-id="${k.id}">+10 %</button>${f >= 100 ? `<button class="btn klein voll" data-ed="fertig" data-id="${k.id}">${AS.i('check')}Fertig</button>` : ''}</div></div></div>`;
  }
  function wPlan() {
    const h = Z.heute(), g = gepl(h, 14);
    return `<h3>${AS.i('calendar-dots')}Als Nächstes posten<span class="mini">14 Tage</span></h3>
      <div class="ed-plan" data-kein-lang>${[...Array(14)].map((_, i) => { const t = Z.plusTage(h, i); return planTag(t, i, g[t] || [], 'widget'); }).join('')}</div>`;
  }
  const bibSt = { f: 'alle' };
  function wBib() {
    const l = edits(bibSt.f).slice(0, 18);
    return `<h3>${AS.i('images')}Edit-Bibliothek<span class="umsch glas ed-uf">${[['alle', 'Alle'], ...STUFEN].map(([k, n]) => `<button class="${bibSt.f === k ? 'an' : ''}" data-ed="filter" data-f="${k}">${n}</button>`).join('')}</span></h3>
      <div class="ed-bib" data-kein-lang>${l.map(k => `<button class="ed-bk" data-ed="auf" data-id="${k.id}">${vorschau(k)}<b>${AS.esc(k.titel)}</b></button>`).join('') || '<p class="mini">Hier landen deine Edits mit Vorschaubild.</p>'}
        <button class="ed-bk ed-neu" data-ed="neu">${AS.i('plus')}<b>Neuer Edit</b></button></div>`;
  }
  function zeichne(id) {
    const el = document.querySelector(`[data-wid="${id}"]`), w = AS.WIDGETS && AS.WIDGETS[id]; if (!el || !w) return;
    const weg = el.querySelector('.weg'), gr = el.querySelector('.wg-gr'); el.innerHTML = w.render(); if (gr) el.prepend(gr); if (weg) el.prepend(weg); el.style.animation = 'none';
  }
  const alle = () => ['begruessung', 'geradedran', 'postingplan', 'editbib'].forEach(zeichne);
  function speichernEin(inp) {
    const v = inp.value.trim(); if (!v) { AS.ton('fehler'); inp.focus(); return; }
    neueIdee(v); inp.value = ''; AS.ton('erledigt'); AS.hinweis(`Idee „${v.slice(0, 40)}“ im Kreativ-Studio`); alle();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ed]'); if (!b || !b.closest('.wg') || b.tagName === 'INPUT') return;
    if (b.closest('.raster.bearbeiten')) return;
    const a = b.dataset.ed, id = b.dataset.id; e.stopPropagation();
    if (a === 'los') return speichernEin(b.closest('.ed-ein').querySelector('input'));
    if (a === 'auf') return oeffnen(id);
    if (a === 'neu') { if (AS.seiteLaden) { location.hash = '#/kreativ'; AS.seiteLaden('kreativ').then(() => setTimeout(() => AS.kreativOeffnen && AS.kreativOeffnen(null), 260)); } return; }
    if (a === 'tag') return planen(b.dataset.t, alle);
    if (a === 'filter') { bibSt.f = b.dataset.f; AS.ton('klick'); return zeichne('editbib'); }
    if (a === 'start' || a === 'mehr' || a === 'fertig') {
      S.aendern(d => { const k = d.kreativ.karten.find(x => x.id === id); if (!k) return; k.geaendert = new Date().toISOString();
        if (a === 'start') { k.stufe = 'arbeit'; k.fortschritt = Math.max(10, +k.fortschritt || 0); }
        if (a === 'mehr') k.fortschritt = Math.min(100, (+k.fortschritt || 0) + 10);
        if (a === 'fertig') { k.stufe = 'fertig'; k.fortschritt = 100; } }, 'kreativ-still');
      AS.ton(a === 'fertig' ? 'erledigt' : 'klick');
      if (a === 'mehr') { const w = document.querySelector('[data-wid="geradedran"]'), k = K().karten.find(x => x.id === id), i = w && w.querySelector('.ed-fb i'); if (i && k && k.fortschritt < 100) { i.style.width = k.fortschritt + '%'; const z = w.querySelector('[data-edf]'); if (z) z.textContent = k.fortschritt + ' %'; return; } }
      return alle();
    }
  }, true);
  document.addEventListener('keydown', e => { const i = e.target.closest && e.target.closest('[data-ed="ein"]'); if (i && e.key === 'Enter') { e.preventDefault(); speichernEin(i); } });

  if (AS.WIDGETS) Object.assign(AS.WIDGETS, {
    begruessung: { name: 'Begrüßung', icon: 'sun-horizon', w: 4, h: 1, render: wBegruessung },
    geradedran: { name: 'Gerade dran', icon: 'scissors', w: 2, h: 1, render: wGeradeDran },
    postingplan: { name: 'Posting-Plan', icon: 'calendar-dots', w: 4, h: 1, render: wPlan },
    editbib: { name: 'Edit-Bibliothek', icon: 'images', w: 4, h: 1, render: wBib }
  });
})();
