/* Seite: Geburtstage
   Countdown zum nächsten Geburtstag (Wendezähler) · Jahresring · Personen-Karten nach Monaten ·
   Erinnerungen · Geschenkideen · Glückwunsch-Hilfe (Vorlagen, später Claude) · Geburtstage im Kalender */
(function () {
  const S = AS.store, Z = AS.zeit;
  const GRUPPEN = { Familie: '#FF6FB0', Freunde: '#3B8CFF', Team: '#5FD39A', Arbeit: '#FFD36A' };
  const ERINNERN = [[0, 'Am Tag'], [1, '1 Tag vorher'], [3, '3 Tage vorher'], [7, '1 Woche vorher']];
  const MON_K = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const WEICH = 'cubic-bezier(.22,1,.36,1)', FEDER = 'cubic-bezier(.34,1.32,.64,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const G = () => S.d.geburtstage;
  const st = { main: null };
  const BEZ = ['Ich', 'Mama', 'Papa', 'Oma', 'Opa', 'Bruder', 'Schwester', 'Tante', 'Onkel', 'Cousin', 'Cousine', 'Freundin', 'Freund'];
  const FAMILIE = ['Mama', 'Papa', 'Oma', 'Opa', 'Bruder', 'Schwester', 'Tante', 'Onkel', 'Cousin', 'Cousine'];
  const WEIBLICH = ['Mama', 'Oma', 'Schwester', 'Tante', 'Cousine', 'Freundin'], MAENNLICH = ['Papa', 'Opa', 'Bruder', 'Onkel', 'Cousin', 'Freund'];
  const ICH_FARBE = '#4FD1E8';
  const istIch = g => g.beziehung === 'Ich';
  const farbe = g => istIch(g) ? ICH_FARBE : GRUPPEN[g.gruppe] || '#9B8CFF';
  const bezTag = g => g.beziehung && !istIch(g) && !(g.name || '').toLowerCase().includes(g.beziehung.toLowerCase()) ? `<span class="gp-bez">${AS.esc(g.beziehung)}</span>` : '';
  const kuerzel = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const voll = g => Object.assign({ erinnerung: [1], geschenke: [], notiz: '', beziehung: '' }, g);
  const tagText = g => { const [m, t] = g.tag.split('-'); return `${+t}. ${Z.MONATE[+m - 1]}`; };
  const inTagen = t => t === 0 ? 'heute' : t === 1 ? 'morgen' : `in ${t} Tagen`;
  function sortiert() { return G().map(g => ({ g: voll(g), n: AS.naechsterGeburtstag(g) })).sort((a, b) => a.n.tage - b.n.tage); }

  /* Geschenk-Symbol mit eigenem Deckel, der beim Abhaken aufklappt */
  const geschenk = () => `<svg class="gk" viewBox="0 0 32 32"><g class="gk-box"><rect x="6" y="14" width="20" height="14" rx="2.5"/><rect x="14.5" y="14" width="3" height="14" class="gk-b"/></g><g class="gk-deckel"><rect x="4" y="9" width="24" height="6" rx="2"/><rect x="14.5" y="9" width="3" height="6" class="gk-b"/><path d="M16 9c-2-4-7-5-7-2s5 2 7 2zm0 0c2-4 7-5 7-2s-5 2-7 2z" class="gk-s"/></g></svg>`;

  /* ---------- Kopf: Countdown und Jahresring ---------- */
  function countdown(e) {
    if (!e) return `<section class="glas gb-hero leer"><div class="gb-hl">${AS.i('cake')}<h2 class="disp">Noch keine Geburtstage</h2><p>Trag Familie, Freunde und dein Team ein. Die App zählt runter, erinnert dich und hilft beim Glückwunsch.</p><button class="btn voll" data-g="neu">${AS.i('plus')}Ersten Geburtstag eintragen</button></div></section>`;
    const { g, n } = e, heute = n.tage === 0, ziffern = String(n.tage).split('');
    return `<section class="glas gb-hero holo ${heute ? 'heute' : ''}" style="--c:${farbe(g)}" data-person="${g.id}"><i class="holo-schein" aria-hidden="true"></i>
      <div class="gb-hl"><span class="mini">${istIch(g) ? (heute ? 'Heute ist dein Geburtstag' : 'Dein Geburtstag') : (heute ? 'Heute hat Geburtstag' : 'Nächster Geburtstag')}${bezTag(g)}</span><h2 class="disp">${AS.esc(g.name)}</h2>
        <p>${tagText(g)} · ${Z.TAGE[Z.datum(n.iso).getDay()]}${n.alter ? ` · ${istIch(g) ? 'du wirst' : 'wird'} ${n.alter}` : ''}</p>
        ${heute && istIch(g) ? `<p class="gb-ich">Alles Gute, ${AS.esc(g.name)}! Genieß deinen Tag.</p>` : heute ? `<button class="btn voll" data-g="wunsch" data-id="${g.id}">${AS.i('chat-circle-text')}Glückwunsch schreiben</button>` : istIch(g) ? `<div class="gb-zusatz"><span>${AS.i('gift')}${g.geschenke.length ? g.geschenke.length + ' Wünsche auf deiner Liste' : 'Noch keine Wünsche notiert'}</span></div>` : `<div class="gb-zusatz">${g.geschenke.length ? `<span>${AS.i('gift')}${g.geschenke.filter(x => x.besorgt).length}/${g.geschenke.length} Geschenke</span>` : `<span>${AS.i('gift')}Noch keine Geschenkidee</span>`}${g.erinnerung.length ? `<span>${AS.i('bell')}Erinnerung an</span>` : ''}</div>`}</div>
      <div class="gb-cd">${heute ? `<div class="gb-heute disp">Heute</div>` : `<div class="gb-fl" data-tage="${n.tage}">${ziffern.map((z, i) => `<span class="gb-k disp" data-k="${i}">${z}</span>`).join('')}</div><span class="gb-cdl">Tag${n.tage === 1 ? '' : 'e'}</span>`}</div>
      ${heute ? '<div class="konfetti" aria-hidden="true"></div>' : ''}</section>`;
  }
  function jahresring(l) {
    const R = 112, C = 150, heute = Z.heute(), jahr = +heute.slice(0, 4);
    const tagImJahr = iso => (Z.datum(iso) - new Date(+iso.slice(0, 4), 0, 1)) / 864e5;
    const winkel = iso => tagImJahr(iso) / 365 * 360 - 90;
    const pos = (w, r) => [C + r * Math.cos(w * Math.PI / 180), C + r * Math.sin(w * Math.PI / 180)];
    const bogen = (a, b, r) => { const [x1, y1] = pos(a, r), [x2, y2] = pos(b, r); return `M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`; };
    const mon = Array.from({ length: 12 }, (_, m) => { const a = m * 30 - 90 + 1.5, b = (m + 1) * 30 - 90 - 1.5, [lx, ly] = pos(m * 30 - 75, R + 22), akt = m === +heute.slice(5, 7) - 1; return `<path d="${bogen(a, b, R)}" class="jr-m ${akt ? 'akt' : ''}"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" class="jr-t ${akt ? 'akt' : ''}">${MON_K[m]}</text>`; }).join('');
    const punkte = l.map(({ g }, i) => { const [x, y] = pos(winkel(jahr + '-' + g.tag), R); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" class="jr-p" data-person="${g.id}" style="--c:${farbe(g)};--v:${i}"><title>${AS.esc(g.name)} · ${tagText(g)}</title></circle>`; }).join('');
    const wHeute = winkel(heute), [zx, zy] = pos(wHeute, R - 18), monat = +heute.slice(5, 7), imMonat = l.filter(e => +e.g.tag.slice(0, 2) === monat).length;
    return `<section class="glas gb-ring"><svg viewBox="0 0 300 300">${mon}<g class="jr-zeiger" style="transform-origin:150px 150px;--w:${wHeute + 90}deg"><line x1="150" y1="${150 - R + 50}" x2="150" y2="${150 - R + 18}"/><circle cx="150" cy="${150 - R + 18}" r="4"/></g>${punkte}</svg>
      <div class="jr-mitte"><b class="disp">${imMonat}</b><span>im ${Z.MONATE[monat - 1]}</span></div></section>`;
  }

  /* ---------- Personen nach Monaten ---------- */
  function karte(e, i) {
    const { g, n } = e, offen = g.geschenke.filter(x => !x.besorgt).length;
    return `<button class="gp glas ${n.tage === 0 ? 'heute' : ''}" data-person="${g.id}" style="--c:${farbe(g)};--v:${i}">
      <span class="gp-av">${istIch(g) ? AS.i('sparkle') : AS.esc(kuerzel(g.name))}</span><span class="gp-t"><b>${AS.esc(g.name)}${istIch(g) ? ' <span class="gp-bez">Du</span>' : bezTag(g)}</b><span class="mini">${tagText(g)}${n.alter ? ` · ${istIch(g) ? 'du wirst' : 'wird'} ${n.alter}` : ''}</span></span>
      <span class="gp-r"><span class="gp-in ${n.tage <= 7 ? "gp-bald" : ""}">${inTagen(n.tage)}</span><span class="gp-ic">${g.erinnerung.length && !istIch(g) ? AS.i('bell') : ''}${g.geschenke.length && !istIch(g) ? `<span class="${offen ? '' : 'ok'}">${AS.i('gift')}${g.geschenke.length - offen}/${g.geschenke.length}</span>` : ''}</span></span></button>`;
  }
  function monate(l) {
    if (!l.length) return '';
    const start = +Z.heute().slice(5, 7) - 1, gruppen = [];
    for (let k = 0; k < 12; k++) { const m = (start + k) % 12, drin = l.filter(e => +e.g.tag.slice(0, 2) === m + 1); if (drin.length) gruppen.push([m, drin]); }
    let v = 0;
    return `<div class="gb-mon">${gruppen.map(([m, drin]) => `<section class="gm"><h3><span class="disp">${Z.MONATE[m]}</span><span class="mini">${drin.length}</span></h3><div class="gm-l">${drin.map(e => karte(e, v++)).join('')}</div></section>`).join('')}</div>`;
  }
  function render(art) {
    const l = sortiert();
    st.main.innerHTML = `<header class="kopf"><h1 class="disp">Geburtstage</h1><div class="datum">${l.length} ${l.length === 1 ? 'Person' : 'Personen'}</div>
      <div class="rechts"><button class="btn voll" data-g="neu">${AS.i('plus')}Geburtstag</button></div></header>
      <div class="gb ${art || 'auf'}"><div class="gb-oben ${l.length ? '' : 'nur'}">${countdown(l[0])}${l.length ? jahresring(l) : ''}</div>${monate(l)}</div>`;
    if (art !== 'still') animieren();
  }

  /* ---------- Animationen ---------- */
  function animieren() {
    if (tempo() < 1) return;
    // Wendezähler: zählt von ein paar Tagen mehr auf den echten Wert runter
    const fl = AS.$('.gb-fl', st.main);
    if (fl) {
      const ziel = +fl.dataset.tage, start = ziel + Math.min(6, 9), schritte = start - ziel;
      for (let s = 0; s <= schritte; s++) setTimeout(() => wenden(fl, start - s, s > 0), 250 + s * 170);
    }
    const k = AS.$('.konfetti', st.main); if (k) konfetti(k);
    const z = AS.$('.jr-zeiger', st.main); if (z) z.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${getComputedStyle(z).getPropertyValue('--w')})` }], { duration: 1300, easing: 'cubic-bezier(.3,.9,.2,1.05)', fill: 'forwards' });
  }
  function wenden(fl, wert, mitFlip) {
    const neu = String(wert).split(''), alt = AS.$$('.gb-k', fl);
    if (alt.length !== neu.length) { fl.innerHTML = neu.map((z, i) => `<span class="gb-k disp" data-k="${i}">${z}</span>`).join(''); return; }
    alt.forEach((el, i) => {
      if (el.textContent === neu[i]) return;
      if (!mitFlip) { el.textContent = neu[i]; return; }
      el.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)', filter: 'brightness(.6)' }], { duration: 75, easing: 'ease-in' }).onfinish = () => {
        el.textContent = neu[i]; el.animate([{ transform: 'rotateX(90deg)', filter: 'brightness(1.4)' }, { transform: 'rotateX(0)' }], { duration: 90, easing: 'ease-out' });
      };
    });
  }
  function konfetti(box) {
    const f = ['#FF6FB0', '#3B8CFF', '#FFD36A', '#5FD39A', '#9B8CFF', '#fff'];
    box.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${f[i % f.length]};--d:${(Math.random() * 1.2).toFixed(2)}s;--t:${(2.2 + Math.random() * 1.6).toFixed(2)}s;--x:${Math.round(Math.random() * 80 - 40)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;${i % 3 ? '' : 'border-radius:50%;'}"></i>`).join('');
    setTimeout(() => { if (box.isConnected) box.classList.add('leise'); }, 4200);
  }

  /* ---------- Neu / Detail ---------- */
  function fenster(id, quelle) {
    const alt = id ? voll(G().find(x => x.id === id)) : null;
    const g = alt ? JSON.parse(JSON.stringify(alt)) : { id: S.id(), name: '', tag: '', jahr: null, gruppe: 'Freunde', erinnerung: [1], geschenke: [], notiz: '', beziehung: '' };
    const ichVergeben = G().some(x => x.beziehung === 'Ich' && x.id !== g.id);
    const datumWert = g.tag ? (g.jahr || 2000) + '-' + g.tag : '';
    const n = g.tag ? AS.naechsterGeburtstag(g) : null;
    const geschenke = () => g.geschenke.map(x => `<div class="gg-z ${x.besorgt ? 'ok' : ''}" data-gs="${x.id}"><button class="gg-hak" data-gh="${x.id}" title="${x.besorgt ? 'Besorgt' : 'Noch besorgen'}">${geschenk()}</button><input class="ps-t" value="${AS.esc(x.text)}" data-gt="${x.id}"><button class="ps-x" data-gx="${x.id}" title="Entfernen">${AS.i('x')}</button></div>`).join('');
    AS.fenster(`<div class="gd-k" style="--c:${farbe(g)}"><span class="gp-av gross">${istIch(g) ? AS.i('sparkle') : AS.esc(kuerzel(g.name || '?'))}</span><div class="pd-ti"><input id="gd-name" value="${AS.esc(g.name)}" placeholder="Name" maxlength="60"><span class="mini" id="gd-info">${n ? `${tagText(g)} · ${inTagen(n.tage)}${n.alter ? ` · wird ${n.alter}` : ''}` : 'Neuer Geburtstag'}</span></div></div>
      <div class="feld"><label>Wer ist das?</label><div class="chips gd-bez">${BEZ.filter(b => b !== 'Ich' || !ichVergeben || g.beziehung === 'Ich').map(b => `<button class="chip ${g.beziehung === b ? 'an' : ''} ${b === 'Ich' ? 'ich' : ''}" data-bez="${b}">${b === 'Ich' ? AS.i('sparkle') + 'Ich selbst' : b}</button>`).join('')}</div></div>
      <div class="pd-g">
        <div class="feld"><label>Geburtstag</label><input type="date" id="gd-datum" value="${datumWert}"><label class="gd-alter"><input type="checkbox" id="gd-mitalter" ${g.jahr ? 'checked' : ''}> Alter zeigen (Jahr stimmt)</label></div>
        <div class="feld nur-andere"><label>Gruppe</label><div class="chips">${Object.keys(GRUPPEN).map(n => `<button class="chip ${g.gruppe === n ? 'an' : ''}" data-gr="${n}" style="--k:${GRUPPEN[n]}"><i></i>${n}</button>`).join('')}</div></div>
      </div>
      <div class="feld nur-andere"><label>Erinnerung</label><div class="chips gd-er">${ERINNERN.map(([t, l]) => `<button class="chip ${g.erinnerung.includes(t) ? 'an' : ''}" data-er="${t}">${AS.i('bell')}${l}</button>`).join('')}</div><p class="mini gd-hinw">Bis die Push-Mitteilungen angebunden sind, siehst du die Erinnerung auf „Heute“ und als Zahl in der Seitenleiste.</p></div>
      <div class="feld"><label id="gd-gs-l">${istIch(g) ? 'Wunschliste' : 'Geschenkideen'}</label><div class="ps-l" id="gd-gs">${geschenke()}</div><label class="ps-neu">${AS.i('plus')}<input id="gd-gs-neu" placeholder="Idee hinzufügen, Enter"></label>${alt && !istIch(g) && AS.bezugChip ? `<div style="margin-top:6px">${AS.bezugChip({ typ: 'gperson', id: g.id }, 'Mit Preis, Bild und Budget in Geschenkideen')}</div>` : ''}</div>
      <div class="feld"><label>Notiz</label><textarea id="gd-notiz" rows="2" placeholder="Was mag die Person, worüber habt ihr gesprochen?">${AS.esc(g.notiz || '')}</textarea></div>
      ${alt ? `<button class="btn klein nur-andere" data-g="wunsch-hier">${AS.i('chat-circle-text')}Glückwunsch-Hilfe</button><div class="gw" id="gd-wunsch" hidden></div>` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="gd-weg">${AS.i('trash')}Löschen</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gd-ok">${AS.i('check')}${alt ? 'Fertig' : 'Speichern'}</button></div>`,
      (el, zu) => {
        el.style.width = 'min(660px,100%)'; el.classList.add('pd'); el.classList.toggle('ist-ich', istIch(g));
        const ichModus = () => { el.classList.toggle('ist-ich', istIch(g)); AS.$('#gd-gs-l', el).textContent = istIch(g) ? 'Wunschliste' : 'Geschenkideen'; AS.$('.gd-k', el).style.setProperty('--c', farbe(g)); const av = AS.$('.gp-av', el); av.innerHTML = istIch(g) ? AS.i('sparkle') : AS.esc(kuerzel(AS.$('#gd-name', el).value || '?')); };
        if (quelle && tempo() === 1) { const q = quelle.getBoundingClientRect(), f = el.getBoundingClientRect(); el.animate([{ transform: `translate(${q.left + q.width / 2 - f.left - f.width / 2}px,${q.top + q.height / 2 - f.top - f.height / 2}px) scale(${q.width / f.width},${q.height / f.height})`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: WEICH }); }
        const liste = AS.$('#gd-gs', el);
        AS.$('#gd-name', el).oninput = e => { if (!istIch(g)) AS.$('.gp-av', el).textContent = kuerzel(e.target.value || '?'); };
        el.oninput = e => { const t = e.target; if (t.dataset.gt) g.geschenke.find(x => x.id === t.dataset.gt).text = t.value; };
        el.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'gd-gs-neu' && e.target.value.trim()) { g.geschenke.push({ id: S.id(), text: e.target.value.trim(), besorgt: false }); e.target.value = ''; liste.innerHTML = geschenke(); const z = liste.lastElementChild; if (z && tempo() === 1) z.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); AS.ton('klick'); } };
        el.onclick = e => {
          const t = e.target;
          const bz = t.closest('[data-bez]');
          if (bz) {
            const vorher = g.beziehung, neu = vorher === bz.dataset.bez ? '' : bz.dataset.bez, inp = AS.$('#gd-name', el), alterName = inp.value.trim();
            g.beziehung = neu; AS.$$('[data-bez]', el).forEach(b => b.classList.toggle('an', b.dataset.bez === neu));
            const vorschlag = neu === 'Ich' ? (S.d.profil.name || 'Ich') : ['Mama', 'Papa', 'Oma', 'Opa'].includes(neu) ? neu : '';
            if (!alterName || alterName === vorher || alterName === S.d.profil.name) inp.value = vorschlag || (alterName === vorher || alterName === S.d.profil.name ? '' : alterName);
            if (FAMILIE.includes(neu)) g.gruppe = 'Familie'; else if (neu === 'Freundin' || neu === 'Freund') g.gruppe = 'Freunde';
            if (neu === 'Ich') g.erinnerung = [];
            AS.$$('[data-gr]', el).forEach(b => b.classList.toggle('an', b.dataset.gr === g.gruppe));
            ichModus(); AS.ton('klick'); if (!vorschlag && !inp.value) inp.focus(); return;
          }
          const gr = t.closest('[data-gr]'); if (gr) { g.gruppe = gr.dataset.gr; AS.$$('[data-gr]', el).forEach(b => b.classList.toggle('an', b === gr)); AS.$('.gd-k', el).style.setProperty('--c', farbe(g)); AS.ton('klick'); return; }
          const er = t.closest('[data-er]');
          if (er) {
            const v = +er.dataset.er, an = !g.erinnerung.includes(v); g.erinnerung = an ? [...g.erinnerung, v].sort((a, b) => a - b) : g.erinnerung.filter(x => x !== v);
            er.classList.toggle('an', an); AS.ton(an ? 'hinweis' : 'klick');
            if (an && tempo() === 1) AS.$('svg', er).animate([{ transform: 'rotate(0)' }, { transform: 'rotate(22deg)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }], { duration: 650, easing: 'ease-out' });
            return;
          }
          const gh = t.closest('[data-gh]');
          if (gh) { const x = g.geschenke.find(y => y.id === gh.dataset.gh); x.besorgt = !x.besorgt; const z = gh.closest('.gg-z'); z.classList.toggle('ok', x.besorgt); if (x.besorgt) { z.classList.remove('springt'); void z.offsetWidth; z.classList.add('springt'); AS.ton('erledigt'); } else AS.ton('klick'); return; }
          const gx = t.closest('[data-gx]'); if (gx) { g.geschenke = g.geschenke.filter(y => y.id !== gx.dataset.gx); liste.innerHTML = geschenke(); return; }
          if (t.closest('[data-g="wunsch-hier"]')) { const w = AS.$('#gd-wunsch', el); if (w.hidden) { w.hidden = false; wunschHilfe(w, Object.assign({}, g, { name: AS.$('#gd-name', el).value.trim() || g.name })); } else w.hidden = true; return; }
        };
        AS.$('#gd-ok', el).onclick = () => {
          const name = AS.$('#gd-name', el).value.trim(), dat = AS.$('#gd-datum', el).value;
          if (!name || !dat) { AS.ton('fehler'); AS.hinweis(!name ? 'Bitte einen Namen eintragen.' : 'Bitte das Datum eintragen.'); return; }
          g.name = name; g.tag = dat.slice(5); g.jahr = AS.$('#gd-mitalter', el).checked ? +dat.slice(0, 4) : null; g.notiz = AS.$('#gd-notiz', el).value.trim(); g.geschenke = g.geschenke.filter(x => x.text.trim());
          S.aendern(d => { if (istIch(g)) d.geburtstage.forEach(x => { if (x.id !== g.id && x.beziehung === 'Ich') x.beziehung = ''; }); const i = d.geburtstage.findIndex(x => x.id === g.id); if (i >= 0) d.geburtstage[i] = g; else d.geburtstage.push(g); }, 'geburtstage-still');
          zu(); render('still'); AS.ton('erledigt');
          const kf = AS.$('.konfetti', st.main); if (kf && tempo() === 1) konfetti(kf);
          const k = AS.$(`.gp[data-person="${g.id}"]`, st.main); if (k) { k.classList.add('rastet'); if (!alt) k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
          if (!alt) AS.hinweis(`${AS.esc(name)} eingetragen`);
        };
        const weg = AS.$('#gd-weg', el);
        if (weg) weg.onclick = () => { zu(); S.aendern(d => { d.geburtstage = d.geburtstage.filter(x => x.id !== g.id); S.ins_archiv('Geburtstage', alt.name, 'gelöscht ' + Z.kurz(Z.heute()), alt); }, 'geburtstage-still'); render('still'); AS.ton('zu'); AS.hinweis('Geburtstag gelöscht', 'Rückgängig', () => { S.aendern(d => { d.geburtstage.push(alt); S.d.archiv = S.d.archiv.filter(a => a.daten !== alt); }, 'geburtstage-still'); render('still'); }); };
      });
  }

  /* ---------- Glückwunsch-Hilfe: Text schreibt sich Wort für Wort ---------- */
  const VORLAGEN = {
    herzlich: [
      '{anrede}, alles Liebe zum {zahl}Geburtstag! Ich wünsche dir Gesundheit, ganz viel Freude und ein Jahr, in dem dir vieles gelingt. Schön, dass es dich gibt!',
      'Happy Birthday, {name}! Zu deinem {zahl}Geburtstag wünsche ich dir von Herzen alles Gute. Lass dich heute richtig feiern, du hast es verdient.'],
    locker: [
      'Hey {name}, alles Gute zum {zahl}Geburtstag! Hab einen richtig guten Tag und lass dich feiern. 🎉',
      'Happy Birthday {name}! Genieß deinen Tag, wir sehen uns hoffentlich bald zum Anstoßen.'],
    lustig: [
      'Alles Gute zum {zahl}Geburtstag, {name}! Ein Jahr älter, aber keine Sorge: Du siehst immer noch aus wie gestern. Fast. 😄',
      'Happy Birthday {name}! Heute zählen keine Kalorien, keine Termine und keine Gegentore. Feier schön!'],
    kurz: [
      'Alles Gute zum {zahl}Geburtstag, {name}! 🎂',
      'Happy Birthday, {name}! Feier schön.']
  };
  function wunschHilfe(box, g) {
    const alter = g.jahr && g.tag ? AS.naechsterGeburtstag(g).alter : null;
    let ton = 'herzlich', nr = 0, lauf = 0;
    box.innerHTML = `<div class="chips">${Object.keys(VORLAGEN).map(t => `<button class="chip ${t === ton ? 'an' : ''}" data-ton="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      <div class="gw-text" id="gw-text" contenteditable="true" spellcheck="false"></div>
      <div class="gw-f"><span class="mini">Vorlage zum Anpassen. Sobald Claude verbunden ist, schreibt er persönlich mit deiner Notiz.</span><span class="platz"></span><button class="rund" data-gw="neu" title="Andere Version">${AS.i('arrow-clockwise')}</button><button class="btn klein" data-gw="kopie">${AS.i('copy')}Kopieren</button></div>`;
    const feld = AS.$('#gw-text', box);
    const schreiben = () => {
      const ruf = ['Mama', 'Papa', 'Oma', 'Opa'].includes(g.beziehung) ? g.beziehung : (g.name || '[Name]');
      const anrede = (WEIBLICH.includes(g.beziehung) ? 'Liebe ' : MAENNLICH.includes(g.beziehung) ? 'Lieber ' : 'Hallo ') + ruf;
      const l = VORLAGEN[ton], t = l[nr % l.length].replace('{anrede}', anrede).replace(/\{name\}/g, ruf).replace('{zahl}', alter ? alter + '. ' : '');
      const woerter = t.split(' '), id = ++lauf; feld.textContent = ''; box.classList.add('tippt');
      if (tempo() < 1) { feld.textContent = t; box.classList.remove('tippt'); return; }
      woerter.forEach((w, i) => setTimeout(() => { if (id !== lauf) return; feld.textContent += (i ? ' ' : '') + w; if (i === woerter.length - 1) box.classList.remove('tippt'); }, 60 + i * 70));
    };
    box.onclick = e => {
      const t = e.target.closest('[data-ton]'); if (t) { ton = t.dataset.ton; nr = 0; AS.$$('[data-ton]', box).forEach(b => b.classList.toggle('an', b === t)); AS.ton('klick'); schreiben(); return; }
      const a = e.target.closest('[data-gw]'); if (!a) return;
      if (a.dataset.gw === 'neu') { nr++; AS.ton('klick'); schreiben(); }
      if (a.dataset.gw === 'kopie') { (navigator.clipboard ? navigator.clipboard.writeText(feld.textContent) : Promise.reject()).then(() => AS.hinweis('Kopiert, du kannst ihn jetzt in WhatsApp einfügen.'), () => AS.hinweis('Kopieren ging nicht, markier den Text einfach.')); }
    };
    if (tempo() === 1) box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: WEICH });
    schreiben();
  }
  function wunschFenster(id) {
    const g = voll(G().find(x => x.id === id));
    AS.fenster(`<h2 class="disp">Glückwunsch für ${AS.esc(g.name)}</h2><div class="gw" id="gw-box"></div><div class="fuss"><span class="platz"></span><button class="btn voll" data-zu>Fertig</button></div>`, el => { el.style.width = 'min(560px,100%)'; wunschHilfe(AS.$('#gw-box', el), g); });
  }

  function klick(e) {
    const t = e.target;
    if (t.closest('[data-g="neu"]')) return fenster(null);
    const w = t.closest('[data-g="wunsch"]'); if (w) return wunschFenster(w.dataset.id);
    const p = t.closest('[data-person]'); if (p) { const karte = AS.$(`.gp[data-person="${p.dataset.person}"]`, st.main); return fenster(p.dataset.person, karte || p); }
  }

  /* Geburtstage erscheinen im Kalender und auf „Heute“ */
  AS.geburtstagTermine = function (iso) {
    return S.d.geburtstage.filter(g => g.tag === iso.slice(5)).map(g => { const alter = g.jahr ? +iso.slice(0, 4) - g.jahr : null; return { id: 'v-g-' + g.id, titel: g.beziehung === 'Ich' ? 'Dein Geburtstag' + (alter ? ` (${alter})` : '') : g.name + (alter ? ` wird ${alter}` : ' hat Geburtstag'), datum: iso, start: '', ende: '', kat: 'geb', icon: 'cake', virtuell: true }; });
  };
  AS.geburtstagNeu = () => fenster(null);

  AS.seiten.geburtstage = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = null; m.oninput = null; m.onchange = null; },
    neu: ['geburtstage', 'alles']
  };
})();
