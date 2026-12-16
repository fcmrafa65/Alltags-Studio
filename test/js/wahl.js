/* v0.37: Gemeinsamer Symbol- und Farbauswähler
   Für Kategorien, Gewohnheiten, Journal-Optionen, Erinnerungslisten und Kalenderfarben.
   AS.wahl.html(st, opt)  · Bausteine zum Einbetten in ein Fenster
   AS.wahl.binden(box, st, opt, beiAenderung)
   AS.wahl.fenster(st, opt, fertig) · eigenes Fenster
   st = { icon, farbe, farbe2, stil: 'duo'|'voll'|'linie', sticker }
   opt = { symbol, farbe, zwei, stil, sticker, titel, vorschau(st) } */
(function () {
  const S = AS.store;
  const E = () => S.d.einstellungen;

  /* ---------- Farben ---------- */
  AS.FARB_GRUPPEN = {
    'Kräftig': ['#3B8CFF', '#1E6BFF', '#4FD1E8', '#2EC4B6', '#5FD39A', '#43C463', '#C6E36A', '#FFD36A', '#FFA94D', '#FF9B6A', '#FF6B6B', '#FF4D6D', '#FF6FB0', '#C77DFF', '#9B8CFF', '#9AA3B5'],
    'Sanft': ['#A9CBFF', '#A8E6E0', '#B7EBC9', '#DDF0B0', '#FFE8A8', '#FFCFB0', '#FFB8B8', '#FFC2DE', '#E2C4FF', '#CFC8FF', '#D9DEE8', '#F3E9DC'],
    'Tief': ['#173F8A', '#0E5E57', '#1F6B45', '#4F6B1A', '#8A6A14', '#8A4320', '#8A2626', '#8A2B57', '#5B2D8A', '#3E3489', '#2A2F3A', '#111418'],
    'Neon': ['#00E5FF', '#39FF14', '#CCFF00', '#FFF000', '#FF5F1F', '#FF3EA5', '#B026FF', '#4D4DFF'],
    'Erde': ['#8C6A4F', '#B08968', '#C2A878', '#7F8C5A', '#A3B18A', '#6B705C', '#9C6644', '#D4A373'],
    'Saison': ['#DCEBFF', '#8FB8E8', '#C62828', '#1E4D3A', '#F7CAD0', '#B5E48C', '#FFD166', '#06D6A0', '#E76F51', '#BC6C25', '#E9C46A', '#6D597A']
  };
  AS.KAT_FARBEN = AS.FARB_GRUPPEN['Kräftig'].slice(0, 12);
  const hexOk = h => /^#[0-9A-F]{6}$/i.test(h || '');
  function hsl(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0; if (d) { if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return { h, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
  }
  function hslHex(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  /* Relative Helligkeit nach WCAG, daraus die lesbare Schriftfarbe */
  AS.helligkeit = hex => { if (!hexOk(hex)) return .2; const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); };
  AS.lesbar = hex => AS.helligkeit(hex) > .42 ? '#0B0D12' : '#FFFFFF';
  /* Stil für Chips und Flächen: --k, --k2 und --kt (lesbare Schrift auf voller Farbe) */
  AS.katStil = k => `--k:${k.farbe};--k2:${k.farbe2 || k.farbe};--kt:${AS.lesbar(k.farbe)}`;
  AS.katSym = k => `<span class="syb syb-${k.stil || 'duo'}">${AS.i(k.icon || 'tag')}</span>`;

  /* ---------- Symbole ---------- */
  let paket = null;
  AS.symbolPaket = () => paket || (paket = new Promise((ok, fehler) => {
    if (AS.SYMBOL_THEMEN) { ok(); return; }
    const s = document.createElement('script');
    s.src = (AS.SPAETER && AS.SPAETER.symbole) || 'js/symbole-paket.js'; s.async = true;
    s.onload = () => ok(); s.onerror = () => { paket = null; s.remove(); fehler(new Error('Symbole nicht geladen')); };
    document.head.appendChild(s);
  }));
  /* Gewählte Symbole aus dem Paket werden gespeichert, damit sie überall sofort da sind */
  AS.symbolMerken = function (name) {
    if (!name) return;
    const zuletzt = [name].concat((E().symbolZuletzt || []).filter(x => x !== name)).slice(0, 18);
    S.aendern(d => {
      d.einstellungen.symbolZuletzt = zuletzt;
      if (!AS.ICONS_KERN[name] && AS.ICONS[name]) { d.symbole = d.symbole || {}; d.symbole[name] = AS.ICONS[name]; }
    }, 'profil');
  };
  AS.ICONS_KERN = Object.assign({}, AS.ICONS);

  function sucheSymbole(q) {
    q = q.toLowerCase().trim(); if (!q) return [];
    const W = AS.SYMBOL_WOERTER || {}, alle = Object.keys(W), treffer = [];
    alle.forEach(n => { const w = W[n] + ' ' + n.replace(/-/g, ' '); const p = w.split(' ').some(x => x.startsWith(q)) ? 0 : w.includes(q) ? 1 : -1; if (p >= 0) treffer.push([p, n]); });
    return treffer.sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 60);
  }

  /* ---------- Bausteine ---------- */
  const STILE = [['duo', 'Duoton'], ['voll', 'Gefüllt'], ['linie', 'Linie']];
  AS.wahl = {};
  AS.wahl.html = function (st, opt) {
    opt = Object.assign({ symbol: true, farbe: true, zwei: false, stil: false, sticker: false }, opt);
    let h = '';
    if (opt.symbol) h += `<div class="feld wa-feld"><label>Symbol</label>
      <label class="eingabe wa-such">${AS.i('magnifying-glass')}<input data-wl="such" placeholder="Suchen, z. B. ball" maxlength="30" autocomplete="off"></label>
      <div class="wa-themen" data-wl="themen"></div><div class="wa-raster" data-wl="raster"></div>
      ${opt.stil ? `<div class="wa-stil" role="radiogroup" aria-label="Stil">${STILE.map(([id, n]) => `<button type="button" data-wa-stil="${id}" class="${(st.stil || 'duo') === id ? 'an' : ''}"><span class="syb syb-${id}">${AS.i('star')}</span>${n}</button>`).join('')}</div>` : ''}</div>`;
    if (opt.farbe) h += `<div class="feld wa-feld"><label>Farbe</label><div class="wa-themen" data-wl="fgruppen"></div><div class="wa-farben" data-wl="farben"></div>
      <div class="wa-unter">Deine Farben</div><div class="wa-farben" data-wl="eigene"></div>
      <div class="wa-rad" data-wl="rad" hidden><div data-wl="radbox"></div><div class="wa-rad-r"><div class="wa-rad-v" data-wl="radv"></div><label class="mini">Helligkeit</label><input type="range" min="25" max="85" step="1" data-wl="hell"><input data-wl="hex" maxlength="7" spellcheck="false" aria-label="Hex-Code"><button type="button" class="btn voll" data-wl="radok">${AS.i('check')}Speichern</button></div></div>
      ${opt.zwei ? `<label class="wa-zwei"><button type="button" class="schalter ${st.farbe2 ? 'an' : ''}" data-wl="zwei" aria-label="Zweifarbig"></button>Zweifarbig${st.farbe2 ? '' : ''}</label><div class="wa-farben wa-f2" data-wl="farben2" ${st.farbe2 ? '' : 'hidden'}></div>` : ''}</div>`;
    if (opt.sticker && AS.STICKER_NAMEN) h += `<div class="feld wa-feld"><label>Sticker <span class="mini">klein und dezent, höchstens einer pro Liste</span></label><div class="wa-sticker" data-wl="sticker"></div></div>`;
    return h;
  };

  AS.wahl.binden = function (box, st, opt, aenderung) {
    opt = Object.assign({ symbol: true, farbe: true, zwei: false, stil: false, sticker: false }, opt);
    const $ = n => box.querySelector(`[data-wl="${n}"]`);
    const geaendert = () => { aenderung && aenderung(st); };
    const zuletzt = () => [st.icon].concat(E().symbolZuletzt || []).filter((n, i, a) => n && a.indexOf(n) === i && (AS.ICONS[n] || (S.d.symbole || {})[n]));
    let thema = zuletzt().length >= 4 ? 'Zuletzt' : 'Arbeit & Amt', gruppe = 'Kräftig', rad = null, ziel = 'farbe';
    // Farbgruppe, in der die aktuelle Farbe steckt, gleich öffnen
    Object.entries(AS.FARB_GRUPPEN).some(([g, l]) => l.includes((st.farbe || '').toUpperCase()) && (gruppe = g));

    function raster() {
      if (!opt.symbol) return;
      const q = $('such').value, themen = AS.SYMBOL_THEMEN || {};
      const liste = q ? sucheSymbole(q) : thema === 'Zuletzt' ? zuletzt() : (themen[thema] || (AS.katSymbole ? AS.katSymbole() : []));
      $('themen').innerHTML = ['Zuletzt'].concat(Object.keys(themen)).filter(t => t !== 'Zuletzt' || zuletzt().length).map(t => `<button type="button" class="${t === thema && !q ? 'an' : ''}" data-wa-thema="${AS.esc(t)}">${AS.esc(t)}</button>`).join('') + (AS.SYMBOL_THEMEN ? '' : '<span class="mini wa-laedt">Weitere Symbole laden …</span>');
      $('raster').innerHTML = liste.length ? liste.map(n => `<button type="button" data-wa-ic="${n}" class="${n === st.icon ? 'an' : ''}" title="${AS.esc((AS.SYMBOL_WOERTER || {})[n] || n)}"><span class="syb syb-${st.stil || 'duo'}">${AS.i(n)}</span></button>`).join('') : `<p class="mini wa-nix">Nichts gefunden. Versuch es mit einem anderen Wort.</p>`;
    }
    function farben() {
      if (!opt.farbe) return;
      const ton = (l, an) => l.map(f => `<button type="button" data-wa-f="${f}" class="${an && f.toUpperCase() === (an || '').toUpperCase() ? 'an' : ''}" style="--f:${f}" aria-label="Farbe ${f}"></button>`).join('');
      $('fgruppen').innerHTML = Object.keys(AS.FARB_GRUPPEN).map(g => `<button type="button" class="${g === gruppe ? 'an' : ''}" data-wa-gruppe="${g}">${g}</button>`).join('');
      $('farben').innerHTML = ton(AS.FARB_GRUPPEN[gruppe], st.farbe);
      $('eigene').innerHTML = ton(E().eigeneFarben || [], st.farbe) + `<button type="button" class="wa-pipette" data-wl="auf" aria-label="Farbrad öffnen" title="Farbrad">${AS.i('palette')}</button>`;
      if ($('farben2')) $('farben2').innerHTML = ton(AS.FARB_GRUPPEN[gruppe].concat(E().eigeneFarben || []), st.farbe2);
    }
    function sticker() {
      if (!opt.sticker || !$('sticker')) return;
      $('sticker').innerHTML = `<button type="button" data-wa-st="" class="${!st.sticker ? 'an' : ''}">Keiner</button>` + AS.STICKER_NAMEN.map(n => `<button type="button" data-wa-st="${n}" class="${st.sticker === n ? 'an' : ''}" aria-label="Sticker ${n}">${AS.sticker(n)}</button>`).join('');
    }
    function radSetzen(hex) {
      $('radv').style.background = hex; $('hex').value = hex;
      $('hell').value = Math.round(hsl(hex).l * 100);
    }
    raster(); farben(); sticker();
    if (opt.symbol) AS.symbolPaket().then(() => { if (box.isConnected) raster(); }).catch(() => { const l = box.querySelector('.wa-laedt'); if (l) l.textContent = 'Weitere Symbole gerade nicht erreichbar'; });

    box.addEventListener('input', e => {
      const n = e.target.dataset.wl;
      if (n === 'such') raster();
      if (n === 'hell') { const c = hsl($('hex').value.toUpperCase().match(/^#[0-9A-F]{6}$/) ? $('hex').value : st.farbe || '#3B8CFF'); const neu = hslHex(c.h, c.s, e.target.value / 100); $('radv').style.background = neu; $('hex').value = neu; rad && rad.setzen(neu); st[ziel] = neu; geaendert(); }
      if (n === 'hex') { let v = e.target.value.trim(); if (!v.startsWith('#')) v = '#' + v; if (hexOk(v)) { v = v.toUpperCase(); $('radv').style.background = v; rad && rad.setzen(v); st[ziel] = v; geaendert(); } }
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !box.contains(b)) return;
      const d = b.dataset;
      if (d.waThema) { thema = d.waThema; $('such').value = ''; raster(); AS.ton('klick'); }
      if (d.waIc) { st.icon = d.waIc; box.querySelectorAll('[data-wa-ic]').forEach(x => x.classList.toggle('an', x === b)); AS.ton('klick'); geaendert(); if (E().wenigBewegung !== true) b.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.32,.64,1)' }); }
      if (d.waStil) { st.stil = d.waStil; box.querySelectorAll('[data-wa-stil]').forEach(x => x.classList.toggle('an', x === b)); raster(); AS.ton('klick'); geaendert(); }
      if (d.waGruppe) { gruppe = d.waGruppe; farben(); AS.ton('klick'); }
      if (d.waF) { const zweite = b.closest('[data-wl="farben2"]'); st[zweite ? 'farbe2' : 'farbe'] = d.waF; farben(); AS.ton('klick'); geaendert(); }
      if (d.waSt != null) { st.sticker = d.waSt || null; sticker(); AS.ton('klick'); geaendert(); }
      const w = d.wl;
      if (w === 'auf') {
        const r = $('rad'), auf = r.hidden; r.hidden = !auf; b.classList.toggle('an', auf); ziel = 'farbe';
        if (auf) { if (!rad && AS.farbrad) rad = AS.farbrad($('radbox'), st.farbe || '#3B8CFF', hex => { const c = hsl(hex), l = $('hell').value / 100; const neu = hslHex(c.h, c.s, l); $('radv').style.background = neu; $('hex').value = neu; st[ziel] = neu; geaendert(); }); radSetzen(st.farbe || '#3B8CFF'); if (E().wenigBewegung !== true) r.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' }); }
        AS.ton('klick');
      }
      if (w === 'radok') {
        let v = $('hex').value.trim().toUpperCase(); if (!v.startsWith('#')) v = '#' + v; if (!hexOk(v)) { AS.ton('fehler'); return; }
        const liste = (E().eigeneFarben || []).filter(x => x !== v).concat(v).slice(-16);
        S.aendern(dd => { dd.einstellungen.eigeneFarben = liste; }, 'profil');
        st[ziel] = v; $('rad').hidden = true; farben(); AS.ton('erledigt'); geaendert();
      }
      if (w === 'zwei') { const an = !b.classList.contains('an'); b.classList.toggle('an', an); $('farben2').hidden = !an; st.farbe2 = an ? (st.farbe2 || '#0B0D12') : null; farben(); AS.ton('klick'); geaendert(); }
    });
    /* Langer Druck auf eine eigene Farbe entfernt sie */
    let zeit = null;
    box.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-wl="eigene"] [data-wa-f]'); if (!b) return;
      zeit = setTimeout(() => { zeit = 'weg'; S.aendern(dd => { dd.einstellungen.eigeneFarben = (dd.einstellungen.eigeneFarben || []).filter(x => x !== b.dataset.waF); }, 'profil'); farben(); AS.ton('zu'); AS.hinweis('Farbe entfernt'); }, 600);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => box.addEventListener(t, () => { if (zeit && zeit !== 'weg') clearTimeout(zeit); }));
    box.addEventListener('click', e => { if (zeit === 'weg') { zeit = null; e.stopPropagation(); e.preventDefault(); } }, true);
  };

  AS.wahl.fenster = function (start, opt, fertig) {
    const st = Object.assign({}, start);
    opt = Object.assign({ titel: 'Aussehen' }, opt);
    const vorschau = () => opt.vorschau ? opt.vorschau(st) : `<div class="kf-vorschau" style="${AS.katStil(st)}"><span class="kf-ic">${opt.symbol === false ? '' : AS.katSym(st)}</span><b>${AS.esc(opt.name || 'Vorschau')}</b></div>`;
    AS.fenster(`<h2 class="disp">${AS.esc(opt.titel)}</h2><div class="wa-v">${vorschau()}</div><div class="wa-box">${AS.wahl.html(st, opt)}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" data-wa-ok>${AS.i('check')}Übernehmen</button></div>`, (el, zu) => {
      el.style.width = 'min(560px,100%)'; el.classList.add('kf');
      AS.wahl.binden(AS.$('.wa-box', el), st, opt, () => { AS.$('.wa-v', el).innerHTML = vorschau(); });
      AS.$('[data-wa-ok]', el).onclick = () => { if (st.icon) AS.symbolMerken(st.icon); zu(); fertig && fertig(st); };
    });
  };
})();
