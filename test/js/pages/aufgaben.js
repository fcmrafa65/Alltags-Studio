/* Seite: Aufgaben
   Board mit Heute, Diese Woche, Später · Erledigt darunter als Liste · Detailfenster ·
   Teilaufgaben, Erinnerung, verknüpfter Termin · wöchentliche Leerung ins Archiv
   v0.37: ein Eingabefeld oben mit Spalten-Chips und Kategorie-Vorschlag, leere Spalten schmal,
   Kategorien mit Fortschritts-Ring und Sticker, am Handy Filter hinter einem Knopf, Erledigt gleitet nach unten */
(function () {
  const S = AS.store, Z = AS.zeit;
  const SPALTEN = [['heute', 'Heute', 'sun'], ['woche', 'Diese Woche', 'calendar-blank'], ['spaeter', 'Später', 'clock']];
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  let main = null, ersterBesuch = true, filter = 'alle', filterOffen = false, erlOffen = false, neuSpalte = 'heute', vorschlag = { kat: null, fest: false }, katMenue = false;
  const handy = () => innerWidth <= 760;
  const fachVon = a => a.fach && S.d.ausbildung && (S.d.ausbildung.faecher || []).find(f => f.id === a.fach);
  const katVon = a => a.kat && S.d.kategorien.find(k => k.id === a.kat);
  const passt = a => filter === 'alle' || (filter === 'ohne' ? !katVon(a) : a.kat === filter);

  function montag(iso) { const d = Z.datum(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Z.iso(d); }

  /* Fällige Aufgaben rutschen automatisch nach vorn, alte Erledigte ins Archiv */
  function aufraeumen() {
    const heute = Z.heute(), inWoche = Z.plusTage(heute, 6), grenze = montag(heute);
    let geleert = 0, geaendert = false;
    S.d.aufgaben.forEach(a => {
      if (a.erledigt || !a.faellig) return;
      if (a.faellig <= heute && a.spalte !== 'heute') { a.spalte = 'heute'; geaendert = true; }
      else if (a.faellig <= inWoche && a.spalte === 'spaeter') { a.spalte = 'woche'; geaendert = true; }
    });
    const alt = S.d.aufgaben.filter(a => a.erledigt && a.erledigtAm && a.erledigtAm < grenze);
    if (alt.length) {
      S.aendern(d => {
        alt.forEach(a => S.ins_archiv('Aufgaben', a.titel, 'erledigt ' + Z.kurz(a.erledigtAm), a));
        d.aufgaben = d.aufgaben.filter(a => !alt.includes(a));
      }, 'aufgaben-still');
      geleert = alt.length;
    } else if (geaendert) S.aendern(() => {}, 'aufgaben-still');
    return geleert;
  }

  /* ---------- Karten ---------- */
  function karte(a, i, sticker) {
    const heute = Z.heute();
    const ueber = a.faellig && a.faellig < heute ? -Z.tageBis(a.faellig) : 0;
    const t = a.termin ? S.d.termine.find(x => x.id === a.termin) : null;
    const teile = a.teile || [], fertig = teile.filter(x => x.fertig).length;
    const faellig = a.faellig && !ueber ? (a.faellig === heute ? 'heute' : a.faellig === Z.plusTage(heute, 1) ? 'morgen' : Z.kurz(a.faellig)) : '';
    const kat = katVon(a);
    return `<article class="ak glas ${ueber ? 'ueberf' : ''} ${kat ? 'mit-kat' : ''} ${a.wichtig ? 'wichtig leuchtrand' : ''}" data-aid="${a.id}" style="--v:${i}${kat ? ';--k:' + kat.farbe : ''}">
      <button class="cb" data-a="haken" aria-label="Erledigt">${AS.i('check')}</button>
      <div class="ak-in"><div class="ak-t">${AS.esc(a.titel)}</div>${sticker ? AS.sticker(sticker, 'ak-stk') : ''}
        ${ueber ? `<div class="ak-ueber">seit ${ueber} Tag${ueber > 1 ? 'en' : ''} überfällig</div>` : ''}
        <div class="ak-meta">${kat ? AS.katChip(kat, fachVon(a) ? ` › ${AS.esc(fachVon(a).name)}` : '') : ''}${faellig ? `<span>${AS.i('calendar-blank')}${faellig}</span>` : ''}${a.erinnerung ? `<span class="ak-erinn">${AS.i('bell')}${AS.esc(AS.erinnerungText ? AS.erinnerungText(a) : a.erinnerung)}</span>` : ''}${t ? `<span class="ak-ter" style="--k:${S.kat(t.kat).farbe}">${AS.i(t.icon || S.kat(t.kat).icon)}${AS.esc(t.titel)}</span>` : ''}${a.notiz ? `<span>${AS.i('note')}</span>` : ''}${a.bezug && AS.bezugChip ? AS.bezugChip(a.bezug) : ''}</div>
        ${teile.length ? `<div class="ak-teile"><div class="ak-bar ${fertig === teile.length ? 'voll' : ''}"><b style="width:${fertig / teile.length * 100}%"></b></div><span>${fertig}/${teile.length}</span></div>` : ''}
      </div></article>`;
  }
  function spalte([id, name, icon]) {
    const liste = S.d.aufgaben.filter(a => !a.erledigt && a.spalte === id && passt(a));
    // höchstens ein Sticker pro Spalte: die erste Karte, deren Kategorie einen hat
    const mitSt = liste.find(a => { const k = katVon(a); return k && k.sticker; }), stId = mitSt && mitSt.id, stName = mitSt && katVon(mitSt).sticker;
    const leer = !liste.length;
    return `<section class="sp glas ${leer ? 'sp-leer-z' : ''}" data-spalte="${id}"><h3>${AS.i(icon)}${name}<span class="zahl ${leer && handy() ? 'zahl-leer' : ''}">${leer && handy() ? 'leer' : liste.length}</span></h3>
      <div class="sp-liste">${liste.map((a, i) => karte(a, i, a.id === stId ? stName : null)).join('') || `<div class="sp-leer">${id === 'heute' ? 'Nichts für heute. Stark.' : handy() ? '' : 'Hierher ziehen'}</div>`}</div></section>`;
  }
  function erledigtListe() {
    const liste = S.d.aufgaben.filter(a => a.erledigt).sort((a, b) => (b.erledigtAm || '').localeCompare(a.erledigtAm || ''));
    const zu = handy() && !erlOffen;
    return `<section class="erl glas ${zu ? 'zu' : ''}" id="erl"><h3><button class="erl-auf" data-a="erl-auf" aria-expanded="${!zu}">${AS.i('check-square')}Erledigt<span class="zahl" id="erl-zahl">${liste.length}</span>${handy() ? AS.i(zu ? 'caret-down' : 'caret-up') : ''}</button><span class="mini">wird jeden Montag ins Archiv geschoben</span></h3>
      <div class="erl-liste" ${zu ? 'hidden' : ''}>${liste.map(a => `<div class="erl-z" data-aid="${a.id}"><button class="cb an" data-a="zurueck" aria-label="Wieder offen">${AS.i('check')}</button><span>${AS.esc(a.titel)}</span><span class="mini">${a.erledigtAm === Z.heute() ? 'heute' : Z.kurz(a.erledigtAm)}</span></div>`).join('') || '<p class="mini" style="margin:4px 0">Diese Woche noch nichts abgehakt.</p>'}</div></section>`;
  }
  /* Fortschritt pro Kategorie in dieser Woche: erledigt / (erledigt + offen) */
  function fortschritt(id) {
    const mo = montag(Z.heute()), l = S.d.aufgaben.filter(a => a.kat === id), fertig = l.filter(a => a.erledigt && (a.erledigtAm || '') >= mo).length, offen = l.filter(a => !a.erledigt).length;
    return fertig + offen ? { f: fertig, n: fertig + offen } : null;
  }
  function ring(p) {
    if (!p) return '';
    const U = 2 * Math.PI * 11, anteil = p.f / p.n;
    return `<svg class="kring" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11"/><circle cx="13" cy="13" r="11" class="kr-v" stroke-dasharray="${(U * anteil).toFixed(1)} ${U.toFixed(1)}"/></svg>`;
  }
  function filterLeiste() {
    const offen = S.d.aufgaben.filter(a => !a.erledigt), n = id => offen.filter(a => id === 'ohne' ? !katVon(a) : a.kat === id).length;
    const kats = S.d.kategorien.filter(k => n(k.id) || fortschritt(k.id) || k.id === filter || !['geb', 'fcm'].includes(k.id));
    return `<div class="af-leiste ${filterOffen ? 'offen' : ''}" role="toolbar" aria-label="Nach Kategorie filtern"><button class="fchip ${filter === 'alle' ? 'an' : ''}" dataf-knopf="alle">${AS.i('squares-four')}Alle<span>${offen.length}</span></button>${kats.map(k => { const p = fortschritt(k.id); return `<button class="fchip ${filter === k.id ? 'an' : ''} ${k.farbe2 ? 'zwei' : ''}" dataf-knopf="${k.id}" style="${AS.katStil(k)}" ${p ? `title="${p.f} von ${p.n} diese Woche erledigt"` : ''}><span class="fc-ic">${ring(p)}${AS.katSym(k)}</span>${AS.esc(k.name)}${n(k.id) ? `<span>${n(k.id)}</span>` : ''}</button>`; }).join('')}<button class="fchip neu" data-a="neue-kat" title="Kategorie anlegen">${AS.i('plus')}Kategorie</button></div>`;
  }
  /* Ein Eingabefeld oben: Spalte per Chip, Kategorie schlägt Nox beim Tippen vor */
  function eingabe() {
    const k = vorschlag.kat && S.d.kategorien.find(x => x.id === vorschlag.kat);
    return `<div class="a-neu glas" id="a-neu"><label class="a-neu-z">${AS.i('plus')}<input id="a-neu-in" placeholder="Neue Aufgabe, z. B. Berichtsheft schreiben" maxlength="120" autocomplete="off" enterkeyhint="done"></label>
      <div class="a-neu-u"><div class="a-sp" role="radiogroup" aria-label="Spalte">${SPALTEN.map(([id, n]) => `<button class="${neuSpalte === id ? 'an' : ''}" data-neu-sp="${id}" role="radio" aria-checked="${neuSpalte === id}">${id === 'woche' ? 'Woche' : n}</button>`).join('')}</div>
        <span class="platz"></span>
        <button class="a-vk ${k ? 'hat' : ''} ${vorschlag.fest ? 'fest' : ''}" data-a="kat-menue" ${k ? `style="${AS.katStil(k)}"` : ''}>${k ? `${AS.katSym(k)}${AS.esc(k.name)}${vorschlag.fest ? '' : '<i class="a-vk-f">?</i>'}` : `${AS.i('tag')}<span>Kategorie</span>`}</button>
        <button class="rund" data-a="neu-detail" aria-label="Mit Details anlegen" title="Mit Details anlegen">${AS.i('sliders')}</button></div>
      ${katMenue ? `<div class="a-km">${S.d.kategorien.map(x => `<button class="chip ${x.id === vorschlag.kat ? 'an' : ''}" data-vk="${x.id}" style="${AS.katStil(x)}">${AS.katSym(x)}${AS.esc(x.name)}</button>`).join('')}<button class="chip" data-vk="">Keine</button></div>` : ''}</div>`;
  }
  function vorschlagNeu() {
    const el = AS.$('#a-neu', main); if (!el) return;
    const inp = AS.$('#a-neu-in', el), wert = inp.value, pos = inp.selectionStart;
    const tmp = document.createElement('div'); tmp.innerHTML = eingabe(); const neu = tmp.firstElementChild;
    el.replaceWith(neu); const i2 = AS.$('#a-neu-in', neu); i2.value = wert; if (wasFokus) { i2.focus(); try { i2.setSelectionRange(pos, pos); } catch (x) { } }
  }
  let wasFokus = false;
  function render(art) {
    const offen = S.d.aufgaben.filter(a => !a.erledigt).length;
    const fk = filter !== 'alle' && S.d.kategorien.find(k => k.id === filter);
    main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Aufgaben</h1><div class="datum">${offen} offen</div>
      <div class="rechts"><button class="btn af-knopf ${filterOffen || fk ? 'an' : ''}" data-a="filter" aria-expanded="${filterOffen}" aria-label="Kategorien filtern" ${fk ? `style="${AS.katStil(fk)}"` : ''}>${fk ? AS.katSym(fk) + '<span>' + AS.esc(fk.name) + '</span>' : AS.i('sliders')}</button></div></header>
      ${eingabe()}${filterLeiste()}
      <div class="board ${art || ''}">${SPALTEN.map(spalte).join('')}</div>${erledigtListe()}`;
    if (art === 'auf' && ersterBesuch) {
      AS.$$('.ak.ueberf', main).forEach(k => k.classList.add('blitz'));
    }
    ziehen();
  }

  /* Filter wechseln: Karten tauchen weich ab und wieder auf */
  function filterWechsel() {
    const board = AS.$('.board', main), leiste = AS.$('.af-leiste', main);
    const neu = () => { const sc = leiste.scrollLeft; leiste.outerHTML = filterLeiste(); AS.$('.af-leiste', main).scrollLeft = sc; SPALTEN.forEach(sp => { const alt = AS.$(`[data-spalte="${sp[0]}"]`, main); const tmp = document.createElement('div'); tmp.innerHTML = spalte(sp); alt.replaceWith(tmp.firstElementChild); }); ziehen(); };
    if (tempo() !== 1) { neu(); return; }
    const karten = AS.$$('.ak', board);
    Promise.all(karten.map((k, i) => k.animate([{ opacity: 1, transform: 'perspective(800px) none' }, { opacity: 0, transform: 'perspective(800px) rotateY(80deg) scale(.96)' }], { duration: 190, delay: i * 18, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished)).then(() => {
      neu(); AS.$$('.ak', main).forEach((k, i) => k.animate([{ opacity: 0, transform: 'perspective(800px) rotateY(-80deg) scale(.96)' }, { opacity: 1, transform: 'perspective(800px) rotateY(6deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 460, delay: i * 40, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
    });
  }
  /* ---------- Abhaken: Haken federt, Karte fliegt ins Erledigt ---------- */
  function abhaken(karteEl) {
    const id = karteEl.dataset.aid;
    karteEl.classList.add('fertig'); AS.ton('erledigt');
    const ziel = AS.$('#erl-zahl', main), von = karteEl.getBoundingClientRect(), zr = ziel.getBoundingClientRect();
    const speichern = () => {
      S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); a.erledigt = true; a.erledigtAm = Z.heute(); }, 'aufgaben-still');
      if (AS.figurZeigen) AS.figurZeigen('erledigt');
      render('still');
      const z = AS.$('#erl-zahl', main); z.classList.add('hops');
      const neu = AS.$(`.erl-z[data-aid="${id}"]`, main); if (neu) neu.classList.add('rein');
      const titel = S.d.aufgaben.find(x => x.id === id).titel;
      AS.hinweis('Erledigt: ' + AS.esc(titel), 'Rückgängig', () => { S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); a.erledigt = false; a.erledigtAm = null; }, 'aufgaben-still'); render('still'); });
    };
    if (tempo() < 1) { speichern(); return; }
    setTimeout(() => {
      // Glas-Gleiten: die Karte löst sich, gleitet gläsern nach unten zu „Erledigt“ und blendet dort aus
      const geist = karteEl.cloneNode(true); geist.classList.add('gleitet');
      geist.style.cssText = `position:fixed;left:${von.left}px;top:${von.top}px;width:${von.width}px;margin:0;z-index:90;pointer-events:none`;
      document.body.appendChild(geist);
      karteEl.animate([{ opacity: 1, maxHeight: von.height + 'px' }, { opacity: 0, maxHeight: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 360, easing: WEICH, fill: 'forwards' });
      const ziel = Math.min(zr.top, innerHeight - 40) - von.top - 8;
      geist.animate([
        { transform: 'none', opacity: 1, filter: 'none' },
        { transform: 'translateY(-6px) scale(1.02)', opacity: 1, offset: .15 },
        { transform: `translateY(${ziel * .7}px) scale(.97)`, opacity: .85, filter: 'saturate(.7)', offset: .7 },
        { transform: `translateY(${ziel}px) scale(.94)`, opacity: 0, filter: 'saturate(.4) blur(2px)' }
      ], { duration: 720, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => { geist.remove(); speichern(); };
    }, 300);
  }

  /* ---------- Neue Aufgabe rutscht von oben rein ---------- */
  function neueAufgabe(spalteId, titel) {
    const h = AS.katAusHashtag(titel); titel = h.text || titel;
    const kat = h.kat || (vorschlag.fest ? vorschlag.kat : vorschlag.kat || (filter !== 'alle' && filter !== 'ohne' ? filter : AS.aufgabeKat(titel)));
    const neu = { id: S.id(), titel, spalte: spalteId, faellig: spalteId === 'heute' ? Z.heute() : null, erledigt: false, teile: [], kat: kat || null };
    S.aendern(d => d.aufgaben.unshift(neu), 'aufgaben-still');
    vorschlag = { kat: null, fest: false }; katMenue = false;
    render('still');
    const el = AS.$(`.ak[data-aid="${neu.id}"]`, main); if (el) el.classList.add('neu');
    AS.ton('klick');
    const inp = AS.$('#a-neu-in', main); if (inp) inp.focus();
  }

  /* ---------- Ziehen zwischen Spalten und Sortieren ---------- */
  let klickSperre = false;
  function ziehen() {
    const board = AS.$('.board', main);
    let z = null;
    board.onpointerdown = e => {
      const k = e.target.closest('.ak'); if (!k || e.target.closest('.cb') || e.button > 0) return;
      z = { k, x: e.clientX, y: e.clientY, aktiv: false, vorher: AS.schnappschuss && AS.schnappschuss(), vorherSpalte: (S.d.aufgaben.find(x => x.id === k.dataset.aid) || {}).spalte };
    };
    board.onpointermove = e => {
      if (!z) return;
      if (z.wisch) { wischBewegen(z, e.clientX - z.x); return; }
      if (!z.aktiv) {
        if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7) return;
        if (e.pointerType !== 'mouse' && Math.abs(e.clientX - z.x) > Math.abs(e.clientY - z.y) * 1.3) { wischStart(z, e); return; }
        z.aktiv = true; const r = z.k.getBoundingClientRect();
        z.ox = e.clientX - r.left; z.oy = e.clientY - r.top;
        z.platz = document.createElement('div'); z.platz.className = 'ak-platz'; z.platz.style.height = r.height + 'px';
        z.k.after(z.platz);
        z.k.classList.add('hebt'); z.k.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;z-index:90;pointer-events:none;margin:0`;
        document.body.appendChild(z.k); board.setPointerCapture(e.pointerId); AS.ton('klick');
      }
      z.k.style.left = e.clientX - z.ox + 'px'; z.k.style.top = e.clientY - z.oy + 'px';
      const sp = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('sp'));
      AS.$$('.sp.ziel', board).forEach(x => x !== sp && x.classList.remove('ziel'));
      if (!sp) return;
      sp.classList.add('ziel');
      const liste = AS.$('.sp-liste', sp), leer = AS.$('.sp-leer', liste); if (leer) leer.remove();
      const karten = AS.$$('.ak', liste);
      const nach = karten.find(k => { const r = k.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      const vorher = z.platz.getBoundingClientRect();
      if (nach) { if (z.platz.nextSibling !== nach) liste.insertBefore(z.platz, nach); } else if (liste.lastElementChild !== z.platz) liste.appendChild(z.platz);
      // die anderen Karten rücken weich zur Seite
      if (Math.abs(vorher.top - z.platz.getBoundingClientRect().top) > 2 && tempo() === 1) karten.forEach(k => { k.animate([{ transform: `translateY(${k === nach ? -12 : 0}px)` }, { transform: 'none' }], { duration: 220, easing: WEICH }); });
    };
    board.onpointerup = board.onpointercancel = () => {
      if (!z) return; const zz = z; z = null;
      if (zz.wisch) { wischEnde(zz); return; }
      if (!zz.aktiv) return;
      klickSperre = true; setTimeout(() => klickSperre = false, 0);
      const sp = zz.platz.closest('.sp'), ziel = sp.dataset.spalte;
      const pr = zz.platz.getBoundingClientRect();
      zz.k.animate([{ transform: 'rotate(-1.5deg) scale(1.03)' }, { transform: `translate(${pr.left - parseFloat(zz.k.style.left)}px,${pr.top - parseFloat(zz.k.style.top)}px)` }], { duration: 200, easing: WEICH, fill: 'forwards' }).onfinish = () => {
        const reihen = AS.$$('.sp-liste', board).flatMap(l => [...l.children].map(c => c === zz.platz ? zz.k.dataset.aid : c.dataset.aid).filter(Boolean));
        S.aendern(d => {
          const a = d.aufgaben.find(x => x.id === zz.k.dataset.aid);
          if (a.spalte !== ziel) { a.spalte = ziel; if (ziel === 'heute') a.faellig = a.faellig && a.faellig < Z.heute() ? a.faellig : Z.heute(); else if (a.faellig && a.faellig <= Z.heute()) a.faellig = null; }
          d.aufgaben.sort((x, y) => { const ix = reihen.indexOf(x.id), iy = reihen.indexOf(y.id); return (ix < 0 ? 9e9 : ix) - (iy < 0 ? 9e9 : iy); });
        }, 'aufgaben-still');
        zz.k.remove(); render('still');
        if (zz.vorher && zz.vorherSpalte !== ziel) AS.undoAnbieten('Verschoben nach „' + (SPALTEN.find(x => x[0] === ziel) || [, ziel])[1] + '“', zz.vorher, () => render('still'));
        const el = AS.$(`.ak[data-aid="${zz.k.dataset.aid}"]`, main); if (el) el.classList.add('rastet');
        AS.ton('erledigt');
      };
      AS.$$('.sp.ziel', board).forEach(x => x.classList.remove('ziel'));
    };
  }

  /* ---------- Wischen: rechts erledigt, links auf morgen ---------- */
  const WISCH = 90;
  function wischStart(z, e) {
    z.wisch = true; klickSperre = true;
    const r = z.k.getBoundingClientRect();
    z.hg = document.createElement('div'); z.hg.className = 'ak-wisch';
    z.hg.innerHTML = `<span class="w-l">${AS.i('check')}Erledigt</span><span class="w-r">Morgen${AS.i('arrow-right')}</span>`;
    z.hg.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.appendChild(z.hg); z.k.classList.add('wischt');
    try { AS.$('.board', main).setPointerCapture(e.pointerId); } catch (x) { }
  }
  function wischBewegen(z, dx) {
    const d = Math.max(-170, Math.min(170, dx)), bereit = Math.abs(d) > WISCH;
    z.dx = d; z.k.style.transform = `translate3d(${d}px,0,0) rotate(${d / 40}deg)`;
    z.hg.classList.toggle('rechts', d > 0); z.hg.classList.toggle('links', d < 0);
    if (bereit !== !!z.bereit) { z.bereit = bereit; z.hg.classList.toggle('bereit', bereit); if (bereit && navigator.vibrate && S.d.einstellungen.bedienung && S.d.einstellungen.bedienung.haptik !== false) navigator.vibrate(8); if (bereit) AS.ton('klick'); }
  }
  function wischEnde(z) {
    const id = z.k.dataset.aid, dx = z.dx || 0, weg = () => { z.hg.remove(); setTimeout(() => klickSperre = false, 0); };
    if (Math.abs(dx) <= WISCH) { z.k.animate([{ transform: z.k.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.3,.5,1)' }).onfinish = () => { z.k.style.transform = ''; z.k.classList.remove('wischt'); weg(); }; return; }
    const titel = (S.d.aufgaben.find(x => x.id === id) || {}).titel || '';
    z.k.animate([{ transform: z.k.style.transform, opacity: 1 }, { transform: `translate3d(${dx > 0 ? 120 : -120}%,0,0) rotate(${dx > 0 ? 8 : -8}deg)`, opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
      weg();
      if (dx > 0) {
        AS.mitUndo('Erledigt: ' + AS.esc(titel), () => S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); a.erledigt = true; a.erledigtAm = Z.heute(); }, 'aufgaben-still'), () => render('still'));
        AS.ton('erledigt'); if (AS.figurZeigen) AS.figurZeigen('erledigt');
      } else {
        const morgen = Z.plusTage(Z.heute(), 1);
        AS.mitUndo('Auf morgen: ' + AS.esc(titel), () => S.aendern(d => { const a = d.aufgaben.find(x => x.id === id); a.faellig = morgen; if (a.spalte === 'heute') a.spalte = 'woche'; }, 'aufgaben-still'), () => render('still'));
        AS.ton('klick');
      }
      render('still'); const z2 = AS.$('#erl-zahl', main); if (z2 && dx > 0) z2.classList.add('hops');
    };
  }
  /* ---------- Detailfenster: öffnet sich aus der Karte ---------- */
  function detail(id, quelle, vorTitel) {
    const neu = !id;
    const a = neu ? { titel: vorTitel || '', kat: vorschlag.kat || null, spalte: neuSpalte, faellig: neuSpalte === 'heute' ? Z.heute() : null, notiz: '', erinnerung: '', termin: null, teile: [] } : JSON.parse(JSON.stringify(S.d.aufgaben.find(x => x.id === id)));
    a.teile = a.teile || [];
    const kommende = S.d.termine.filter(t => t.datum >= Z.plusTage(Z.heute(), -1)).sort((x, y) => (x.datum + (x.start || '')).localeCompare(y.datum + (y.start || ''))).slice(0, 40);
    const teileHtml = () => a.teile.map((t, i) => `<div class="teil ${t.fertig ? 'fertig' : ''}"><button class="cb ${t.fertig ? 'an' : ''}" data-teil="${i}">${AS.i('check')}</button><span>${AS.esc(t.titel)}</span><button class="rund" data-teil-weg="${i}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('');
    // Erinnerung: alte Werte (morgens, mittags …) in Tag und Uhrzeit umrechnen
    const w = a.erinnerung && AS.erinnerungZeit ? AS.erinnerungZeit(a) : null;
    const er = w ? { datum: Z.iso(w), zeit: String(w.getHours()).padStart(2, '0') + ':' + String(w.getMinutes()).padStart(2, '0') } : { datum: a.faellig || Z.heute(), zeit: new Date().getHours() < 17 ? '18:00' : '08:00' };
    const SCHNELL = [['Heute 18 Uhr', () => [Z.heute(), '18:00']], ['Morgen 8 Uhr', () => [Z.plusTage(Z.heute(), 1), '08:00']], ['In 1 Stunde', () => { const d = new Date(Date.now() + 36e5); return [Z.iso(d), String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')]; }], ['Am Fälligkeitstag 8 Uhr', () => [AS.$('#d-faellig').value || Z.heute(), '08:00']], ['1 Tag vorher', () => [Z.plusTage(AS.$('#d-faellig').value || Z.plusTage(Z.heute(), 1), -1), '18:00']]];
    if (!a.kat && !neu) a.kat = null;
    const katHtml = () => S.d.kategorien.map(k => `<button class="chip ${k.id === a.kat ? 'an' : ''}" data-kat="${k.id}" style="${AS.katStil(k)}">${AS.katSym(k)}${AS.esc(k.name)}</button>`).join('') + `<button class="chip" data-kat-neu>${AS.i('plus')}Neu</button>`;
    const faecher = () => (S.d.ausbildung && S.d.ausbildung.faecher) || [];
    const fachHtml = () => faecher().map(f => `<button class="chip ${f.id === a.fach ? 'an' : ''}" data-fach="${f.id}" style="--k:${f.farbe}">${AS.esc(f.name)}</button>`).join('');
    const balken = () => { const f = a.teile.filter(t => t.fertig).length, n = a.teile.length; return n ? `<div class="ak-teile" style="margin:0 0 10px"><div class="ak-bar gross ${f === n ? 'voll' : ''}"><b style="width:${f / n * 100}%"></b></div><span>${f} von ${n}</span></div>` : ''; };
    AS.fenster(`<h2 class="disp">${neu ? 'Neue Aufgabe' : 'Aufgabe'}</h2>
      <div class="feld"><label>Was?</label><input id="d-titel" value="${AS.esc(a.titel)}" maxlength="120"></div>
      <div class="zeile"><div class="feld"><label>Spalte</label><div class="chips">${SPALTEN.map(([sid, n]) => `<button class="chip ${a.spalte === sid ? 'an' : ''}" data-sp="${sid}" style="--k:#3B8CFF">${n}</button>`).join('')}</div></div></div>
      <div class="zeile"><div class="feld"><label>Fällig</label><input id="d-faellig" type="date" value="${a.faellig || ''}"></div>
        <div class="feld"><label>Erinnerung</label><button type="button" class="schalter ${a.erinnerung ? 'an' : ''}" id="d-erinn-an" aria-label="Erinnerung"></button></div>
        <div class="feld"><label>Wichtig</label><button type="button" class="schalter ${a.wichtig ? 'an' : ''}" id="d-wichtig" aria-label="Wichtig"></button></div></div>
      <div class="erinn-box" id="d-erinn" ${a.erinnerung ? '' : 'hidden'}><div class="zeile"><div class="feld"><label>Tag</label><input type="date" id="d-e-datum" value="${er.datum}"></div><div class="feld"><label>Uhrzeit</label><input type="time" id="d-e-zeit" value="${er.zeit}"></div></div>
        <div class="chips">${SCHNELL.map((q, i) => `<button type="button" class="chip" data-e-schnell="${i}">${q[0]}</button>`).join('')}</div></div>
      <div class="feld"><label>Kategorie</label><div class="chips" id="d-kats">${katHtml()}</div></div>
      <div class="feld" id="d-fach-f" ${faecher().length && a.kat === 'schule' ? '' : 'hidden'}><label>Fach</label><div class="chips" id="d-faecher">${fachHtml()}</div></div>
      <div class="feld"><label>Verknüpfter Termin</label><select id="d-termin"><option value="">keiner</option>${kommende.map(t => `<option value="${t.id}" ${a.termin === t.id ? 'selected' : ''}>${Z.kurz(t.datum)}${t.start ? ' ' + t.start : ''} · ${AS.esc(t.titel)}</option>`).join('')}</select></div>
      <div class="feld"><label>Teilaufgaben</label><div id="d-balken">${balken()}</div><div id="d-teile">${teileHtml()}</div><label class="eingabe" style="margin-top:6px">${AS.i('plus')}<input id="d-neuteil" placeholder="Teilaufgabe hinzufügen" maxlength="100"></label></div>
      <div class="feld"><label>Notiz</label><textarea id="d-notiz" rows="3">${AS.esc(a.notiz || '')}</textarea></div>
      <div class="fuss">${neu ? '' : `<button class="btn rot" id="d-weg">${AS.i('trash')}Löschen</button>`}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="d-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(580px,100%)';
        if (quelle && tempo() === 1) {
          const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect();
          el.animate([{ transform: `translate(${q.left + q.width / 2 - (f.left + f.width / 2)}px,${q.top + q.height / 2 - (f.top + f.height / 2)}px) scale(${q.width / f.width},${q.height / f.height})`, opacity: .4, borderRadius: '18px' }, { transform: 'none', opacity: 1 }], { duration: 420, easing: WEICH });
        }
        const neuZeichnen = (glanz) => {
          AS.$('#d-teile', el).innerHTML = teileHtml();
          const b = AS.$('#d-balken', el), alt = b.querySelector('b'), altW = alt ? alt.style.width : '0%';
          b.innerHTML = balken();
          const nb = b.querySelector('b'); if (nb && tempo() === 1) nb.animate([{ width: altW }, { width: nb.style.width }], { duration: 450, easing: FEDER });
          if (glanz && nb && a.teile.every(t => t.fertig)) b.querySelector('.ak-bar').classList.add('glanz');
        };
        el.onclick = e => {
          const kc = e.target.closest('[data-kat]'); if (kc) { a.kat = a.kat === kc.dataset.kat ? null : kc.dataset.kat; AS.$('#d-kats', el).innerHTML = katHtml(); AS.ton('klick'); const ff = AS.$('#d-fach-f', el); if (ff) ff.hidden = !(faecher().length && a.kat === 'schule'); if (a.kat !== 'schule') a.fach = null; }
          const fc = e.target.closest('[data-fach]'); if (fc) { a.fach = a.fach === fc.dataset.fach ? null : fc.dataset.fach; AS.$('#d-faecher', el).innerHTML = fachHtml(); AS.ton('klick'); }
          if (e.target.closest('[data-kat-neu]')) AS.kategorieFenster(null, nid => { if (nid) a.kat = nid; AS.$('#d-kats', el).innerHTML = katHtml(); });
          if (e.target.closest('#d-wichtig')) { AS.$('#d-wichtig', el).classList.toggle('an'); AS.ton('klick'); }
          if (e.target.closest('#d-erinn-an')) { const b = AS.$('#d-erinn-an', el), an = !b.classList.contains('an'); b.classList.toggle('an', an); const box = AS.$('#d-erinn', el); box.hidden = !an; if (an && tempo() === 1) box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: WEICH }); AS.ton('klick'); }
          const q = e.target.closest('[data-e-schnell]'); if (q) { const [dd, zz] = SCHNELL[+q.dataset.eSchnell][1](); AS.$('#d-e-datum', el).value = dd; AS.$('#d-e-zeit', el).value = zz; AS.$$('[data-e-schnell]', el).forEach(x => x.classList.toggle('an', x === q)); AS.ton('klick'); }
          const s = e.target.closest('[data-sp]'); if (s) { a.spalte = s.dataset.sp; AS.$$('[data-sp]', el).forEach(x => x.classList.toggle('an', x === s)); AS.ton('klick'); }
          const t = e.target.closest('[data-teil]'); if (t) { const i = +t.dataset.teil; a.teile[i].fertig = !a.teile[i].fertig; AS.ton(a.teile[i].fertig ? 'erledigt' : 'klick'); neuZeichnen(true); }
          const w = e.target.closest('[data-teil-weg]'); if (w) { a.teile.splice(+w.dataset.teilWeg, 1); AS.ton('zu'); neuZeichnen(); }
        };
        AS.$('#d-neuteil', el).onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { a.teile.push({ id: S.id(), titel: e.target.value.trim(), fertig: false }); e.target.value = ''; AS.ton('klick'); neuZeichnen(); } };
        const ok = () => {
          { const h = AS.katAusHashtag(AS.$('#d-titel', el).value); AS.$('#d-titel', el).value = h.text; if (h.kat) a.kat = h.kat; }
          a.titel = AS.$('#d-titel', el).value.trim(); if (!a.titel) { AS.ton('fehler'); AS.$('#d-titel', el).focus(); return; }
          a.wichtig = AS.$('#d-wichtig', el).classList.contains('an') || undefined;
          a.faellig = AS.$('#d-faellig', el).value || null; a.erinnerung = AS.$('#d-erinn-an', el).classList.contains('an') && AS.$('#d-e-datum', el).value && AS.$('#d-e-zeit', el).value ? { datum: AS.$('#d-e-datum', el).value, zeit: AS.$('#d-e-zeit', el).value } : ''; a.termin = AS.$('#d-termin', el).value || null; a.notiz = AS.$('#d-notiz', el).value.trim();
          let nid = a.id;
          S.aendern(d => { if (neu) { nid = S.id(); d.aufgaben.unshift({ ...a, id: nid, erledigt: false }); } else Object.assign(d.aufgaben.find(x => x.id === a.id), a); }, 'aufgaben-still');
          if (neu) { vorschlag = { kat: null, fest: false }; katMenue = false; }
          AS.ton('erledigt'); zu(); aufraeumen(); render('still');
          const k = AS.$(`.ak[data-aid="${nid}"]`, main); if (k) k.classList.add(neu ? 'neu' : 'rastet');
        };
        AS.$('#d-ok', el).onclick = ok;
        AS.$('#d-titel', el).onkeydown = e => { if (e.key === 'Enter') ok(); };
        const weg = AS.$('#d-weg', el);
        if (weg) weg.onclick = () => {
          const alt = S.d.aufgaben.find(x => x.id === a.id); zu(); AS.ton('zu');
          S.aendern(d => { d.aufgaben = d.aufgaben.filter(x => x.id !== a.id); S.ins_archiv('Aufgaben', alt.titel, 'gelöscht ' + Z.kurz(Z.heute()), alt); }, 'aufgaben-still');
          render('still');
          AS.hinweis('Aufgabe gelöscht', 'Rückgängig', () => { S.aendern(d => { d.aufgaben.push(alt); d.archiv = d.archiv.filter(x => x.daten !== alt); }, 'aufgaben-still'); render('still'); });
        };
      });
  }

  /* ---------- Klicks und Tasten ---------- */
  function klick(e) {
    if (klickSperre) return;
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'haken') { abhaken(e.target.closest('.ak')); return; }
    if (a === 'zurueck') {
      const id = e.target.closest('.erl-z').dataset.aid; AS.ton('klick');
      S.aendern(d => { const x = d.aufgaben.find(y => y.id === id); x.erledigt = false; x.erledigtAm = null; }, 'aufgaben-still');
      render('still'); const k = AS.$(`.ak[data-aid="${id}"]`, main); if (k) k.classList.add('neu'); return;
    }
    if (a === 'neu-detail') { const inp = AS.$('#a-neu-in', main); detail(null, null, inp && inp.value.trim()); return; }
    if (a === 'filter') { filterOffen = !filterOffen; AS.ton('klick'); const l = AS.$('.af-leiste', main); l.classList.toggle('offen', filterOffen); e.target.closest('[data-a]').setAttribute('aria-expanded', filterOffen); e.target.closest('[data-a]').classList.toggle('an', filterOffen || filter !== 'alle'); return; }
    if (a === 'erl-auf') { erlOffen = !erlOffen; AS.ton('klick'); const sec = AS.$('#erl', main); sec.outerHTML = erledigtListe(); return; }
    if (a === 'kat-menue') { katMenue = !katMenue; wasFokus = false; vorschlagNeu(); AS.ton('klick'); return; }
    const vk = e.target.closest('[data-vk]'); if (vk) { vorschlag = { kat: vk.dataset.vk || null, fest: true }; katMenue = false; wasFokus = true; vorschlagNeu(); AS.ton('klick'); return; }
    const ns = e.target.closest('[data-neu-sp]'); if (ns) { neuSpalte = ns.dataset.neuSp; AS.$$('[data-neu-sp]', main).forEach(x => { x.classList.toggle('an', x === ns); x.setAttribute('aria-checked', x === ns); }); AS.ton('klick'); AS.$('#a-neu-in', main).focus(); return; }
    if (a === 'neue-kat') { AS.kategorieFenster(null, () => render('still')); return; }
    const f = e.target.closest('[dataf-knopf]'); if (f) { const neuF = f.dataset.filter; if (neuF === filter && neuF !== 'alle') { AS.kategorieFenster(neuF, () => render('still')); return; } filter = neuF; AS.ton('klick'); filterWechsel(); return; }
    const k = e.target.closest('.ak'); if (k) detail(k.dataset.aid, k);
  }
  function taste(e) {
    if (e.target.id === 'a-neu-in' && e.key === 'Enter' && e.target.value.trim()) { e.preventDefault(); neueAufgabe(neuSpalte, e.target.value.trim()); }
  }
  /* Beim Tippen schlägt Nox eine Kategorie vor (Kürzel #, bekannte Wörter, Gelerntes) */
  let tippZeit = null;
  function tippen(e) {
    if (e.target.id !== 'a-neu-in' || vorschlag.fest) return;
    clearTimeout(tippZeit);
    tippZeit = setTimeout(() => {
      const t = e.target.value, h = AS.katAusHashtag(t);
      const kat = h.kat || (t.trim().length > 3 ? AS.aufgabeKat(t) : null) || (filter !== 'alle' && filter !== 'ohne' ? filter : null);
      if (kat !== vorschlag.kat) { vorschlag.kat = kat; wasFokus = true; vorschlagNeu(); const b = AS.$('.a-vk', main); if (b && kat && S.d.einstellungen.wenigBewegung !== true) b.animate([{ opacity: 0, transform: 'translateX(8px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }); }
    }, 220);
  }

  AS.seiten.aufgaben = {
    render(m) {
      main = m;
      const geleert = aufraeumen();
      render('auf'); ersterBesuch = false;
      main.onclick = klick; main.onkeydown = taste; main.oninput = tippen; main.onchange = null; main.ondblclick = null;
      if (geleert) setTimeout(() => AS.hinweis(`${geleert} erledigte Aufgabe${geleert > 1 ? 'n' : ''} der letzten Woche ins Archiv geschoben`), 600);
    },
    neu: ['aufgaben', 'alles']
  };
})();
