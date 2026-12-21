/* Bausteine: Zeit, Symbole, Seitenleiste, Handy-Leiste, Fenster, Hinweise */
window.AS = window.AS || {};

(function () {
  /* ---------- Zeit ---------- */
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const zwei = n => String(n).padStart(2, '0');
  AS.zeit = {
    TAGE, MONATE,
    iso(d) { return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); },
    heute() { return AS.zeit.iso(new Date()); },
    datum(iso) { const [j, m, t] = iso.split('-').map(Number); return new Date(j, m - 1, t); },
    plusTage(iso, n) { const d = AS.zeit.datum(iso); d.setDate(d.getDate() + n); return AS.zeit.iso(d); },
    lang(d = new Date()) { return TAGE[d.getDay()] + ', ' + d.getDate() + '. ' + MONATE[d.getMonth()]; },
    kurz(iso) { const d = AS.zeit.datum(iso); return TAGE[d.getDay()].slice(0, 2) + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; },
    jetztHM() { const d = new Date(); return zwei(d.getHours()) + ':' + zwei(d.getMinutes()); },
    gruss(d = new Date()) {
      const h = d.getHours();
      if (h < 5) return 'Gute Nacht';
      if (h < 11) return 'Guten Morgen';
      if (h < 14) return 'Mahlzeit';
      if (h < 18) return 'Guten Tag';
      return 'Guten Abend';
    },
    tageBis(iso) { return Math.round((AS.zeit.datum(iso) - AS.zeit.datum(AS.zeit.heute())) / 864e5); }
  };

  /* ---------- Helfer ---------- */
  AS.i = name => AS.ICONS[name] || (AS.store && AS.store.d && AS.store.d.symbole || {})[name] || AS.ICONS['dots-three'];
  /* Glas-Icons: Symbol in einem glänzenden Glaskörper in der Farbe der Seite */
  AS.SEITEN_FARBE = { heute: '#FFB547', kalender: '#4D8DFF', aufgaben: '#38C98A', journal: '#B57BFF', ausbildung: '#2EC5D3', pruefung: '#FFD36A', geld: '#5FD39A', vertraege: '#4FD1E8', urlaub: '#FF9B6A', kreativ: '#FF6FB0', website: '#7B8CFF', essen: '#F2C14E', ideen: '#FFD45C', projekte: '#7B8CFF', geburtstage: '#FF6FA8', geschenkideen: '#FF9B6A', studio: '#8C9BB5', archiv: '#8C9BB5', mehr: '#8C9BB5' };
  AS.glasIcon = (icon, farbe, groesse = '') => `<span class="gi ${groesse}" style="--c:${farbe || 'var(--akzent)'}">${AS.i(icon)}</span>`;
  AS.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  AS.$ = (sel, el = document) => el.querySelector(sel);
  AS.$$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  // v0.46.1: Breite merken statt bei jedem Aufruf neu zu lesen (das zwang den Browser oft zum Neuberechnen des Layouts)
  let breite = innerWidth; addEventListener('resize', () => { breite = innerWidth; }, { passive: true });
  AS.geraet = () => breite <= 760 ? 'handy' : breite <= 1180 ? 'tablet' : 'pc';

  /* ---------- Seiten-Verzeichnis ---------- */
  AS.seiten = {};
  AS.NAV = [
    { gruppe: 'Täglich', seiten: [['heute', 'Heute', 'sun'], ['kalender', 'Kalender', 'calendar-blank'], ['aufgaben', 'Aufgaben', 'check-square'], ['erinnerungen', 'Erinnerungen', 'bell'], ['journal', 'Journal', 'note-pencil'], ['ausbildung', 'Ausbildung', 'student'], ['pruefung', 'Prüfung', 'exam']] },
    { gruppe: 'Leben', seiten: [['geld', 'Geld', 'chart-line-up'], ['vertraege', 'Verträge', 'file-text'], ['urlaub', 'Urlaub', 'airplane'], ['essen', 'Essen', 'fork-knife'], ['geburtstage', 'Geburtstage', 'cake']] },
    { gruppe: 'Kreativ', seiten: [['kreativ', 'Kreativ-Studio', 'palette'], ['website', 'Website', 'globe'], ['ideen', 'Ideen', 'lightbulb'], ['projekte', 'Projekte', 'kanban']] },
    { gruppe: 'Eigene Seiten', plus: true, seiten: [['geschenkideen', 'Geschenkideen', 'gift', '#FF9B6A']] }
  ];
  AS.UNTEN = [['studio', 'Studio', 'squares-four'], ['archiv', 'Archiv', 'archive']];
  AS.alleSeiten = () => [...AS.NAV.flatMap(g => g.seiten), ...AS.UNTEN];

  /* ---------- Badges ---------- */
  /* Zähler an Kalender, Aufgaben und Geburtstagen: nur, was neu ist, seit du die Seite zuletzt angesehen hast */
  function aktuelleIds() {
    const d = AS.store.d, heute = AS.zeit.heute(), jahr = heute.slice(0, 4);
    return {
      aufgaben: d.aufgaben.filter(a => !a.erledigt && (a.spalte === 'heute' || (a.faellig && a.faellig <= heute))).map(a => a.id + (a.faellig || '')),
      kalender: d.termine.filter(t => t.datum === heute).map(t => t.id + '@' + heute).concat(AS.wiederholTermine ? AS.wiederholTermine(heute).map(t => t.id) : []),
      geburtstage: d.geburtstage.filter(g => AS.naechsterGeburtstag(g).tage <= 7).map(g => g.id + '@' + jahr)
    };
  }
  function badges() {
    const g = AS.store.d.einstellungen.gesehen || {}, ids = aktuelleIds(), b = {};
    Object.keys(ids).forEach(k => { const s = new Set(g[k] || []); b[k] = ids[k].filter(x => !s.has(x)).length; });
    // Zahl am App-Symbol (Handy, installierte App)
    const summe = b.aufgaben + b.kalender + b.geburtstage;
    try { if ('setAppBadge' in navigator) { if (summe) navigator.setAppBadge(summe).catch(() => { }); else navigator.clearAppBadge().catch(() => { }); } } catch (e) { }
    return b;
  }
  AS.alsGesehen = function (seite) {
    const ids = aktuelleIds(); if (!ids[seite]) return;
    const alt = (AS.store.d.einstellungen.gesehen || {})[seite] || [];
    if (ids[seite].every(x => alt.includes(x))) return;
    AS.store.aendern(d => { d.einstellungen.gesehen = Object.assign({}, d.einstellungen.gesehen); d.einstellungen.gesehen[seite] = ids[seite].slice(0, 200); }, 'gesehen-still');
  };
  AS.badges = badges;
  /* Als gelesen markieren: Rechtsklick oder langer Druck auf einen Eintrag mit Zahl */
  function markieren(el) {
    const id = el.dataset.geh; if (!id || !el.querySelector('.badge')) return false;
    AS.alsGesehen(id); AS.ton && AS.ton('klick'); AS.hinweis && AS.hinweis('Als gelesen markiert'); return true;
  }
  document.addEventListener('contextmenu', e => { const el = e.target.closest && e.target.closest('#leiste [data-geh]'); if (el && markieren(el)) { e.preventDefault(); e.stopPropagation(); } }, true);
  let halten = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const el = e.target.closest && e.target.closest('#leiste [data-geh]'); if (!el || !el.querySelector('.badge')) return;
    clearTimeout(halten); halten = setTimeout(() => { halten = 'fertig'; markieren(el); if (navigator.vibrate) navigator.vibrate(12); }, 550);
    const ab = () => { if (halten !== 'fertig') clearTimeout(halten); removeEventListener('pointerup', ab, true); removeEventListener('pointercancel', ab, true); removeEventListener('pointermove', weg, true); };
    const x0 = e.clientX, y0 = e.clientY, weg = ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) { clearTimeout(halten); ab(); } };
    addEventListener('pointerup', ab, true); addEventListener('pointercancel', ab, true); addEventListener('pointermove', weg, true);
  }, true);
  // Nach langem Druck nicht zusätzlich die Seite öffnen
  document.addEventListener('click', e => { if (halten === 'fertig') { halten = null; e.preventDefault(); e.stopPropagation(); } }, true);

  AS.naechsterGeburtstag = function (g) {
    const heute = AS.zeit.heute(), jahr = +heute.slice(0, 4);
    let iso = jahr + '-' + g.tag;
    if (iso < heute) iso = (jahr + 1) + '-' + g.tag;
    return { iso, tage: AS.zeit.tageBis(iso), alter: g.jahr ? +iso.slice(0, 4) - g.jahr : null };
  };

  /* ---------- Seitenleiste ---------- */
  AS.seitenleiste = function (aktiv) {
    const b = badges(), d = AS.store.d, c = d.einstellungen.claude;
    const verbraucht = c.zaehler.datum === AS.zeit.heute() ? c.zaehler.anzahl : 0;
    const rest = Math.max(0, c.limit - verbraucht);
    const G = AS.guthaben, euro = G ? G.euro : n => n.toFixed(2) + ' €';
    const topfZeile = a => { if (!G) return ''; const t = G.stand(a), knapp = t.anteil < .2;
      if (t.einheit === 'credits' && (!AS.ki.hat('elevenlabs') || t.unbekannt)) return '';
      return `<div class="akku-z akku-geld lbl"><span style="margin:0">${t.name}</span><span>${t.einheit === 'credits' ? G.credits(t.rest) : euro(t.rest)} übrig</span></div>
          <div class="akku-b duenn"><b style="width:${t.anteil * 100}%;${knapp ? 'background:linear-gradient(90deg,#FF6B6B,#FFB36B)' : ''}"></b></div>`; };
    const titel = G ? ['claude', 'openai', 'elevenlabs'].map(a => { const t = G.stand(a); if (t.unbekannt) return ''; const f = t.einheit === 'credits' ? G.credits : euro; return `${t.name}: ${f(t.verbraucht)} von ${f(t.betrag)} verbraucht`; }).filter(Boolean).join(' · ') : '';
    const it = ([id, name, icon, farbe]) => `<button class="sb-it ${id === aktiv ? 'an' : ''}" data-geh="${id}" title="${name}">
      ${icon ? AS.glasIcon(icon, farbe || AS.SEITEN_FARBE[id]) : `<i class="punkt" style="background:${farbe}"></i>`}<span class="lbl">${name}</span>${b[id] ? `<span class="badge">${b[id]}</span>` : ''}</button>`;
    return `<aside class="sb glas" aria-label="Seitenleiste">
      <div class="sb-kopf"><div class="sb-av">${AS.esc(d.profil.name.slice(0, 1).toUpperCase())}</div><div class="sb-name"><b>${AS.esc(d.profil.name)}</b><span class="sync-anz-platz">${AS.syncAnzeigeHtml ? AS.syncAnzeigeHtml() : 'Alltags-Studio'}</span></div></div>
      <button class="sb-suche" data-aktion="suche">${AS.i('plus')}<span>Eintragen, suchen</span><kbd>Strg K</kbd></button>
      <div class="sb-scroll">${AS.navGefiltert().map(g => `<div class="sb-gruppe">${g.gruppe}${g.plus ? '<button data-aktion="neue-seite" title="Neue Seite">+</button>' : ''}</div>${g.seiten.map(it).join('')}`).join('')}</div>
      <div class="sb-fuss">
        <button class="akku" data-geh="studio" title="Nox heute: ${rest} von ${c.limit} Anfragen übrig · ${titel}">
          <div class="akku-z">${AS.i('battery-medium')}<span class="lbl" style="margin:0;color:var(--text);font-size:13px;font-weight:600">Guthaben</span><span>${rest} von ${c.limit} heute</span></div>
          ${topfZeile('claude')}${topfZeile('openai')}${topfZeile('elevenlabs')}</button>
        ${AS.UNTEN.map(it).join('')}
      </div>
      <button class="sb-zu" data-aktion="sb-zu" aria-label="Seitenleiste ein- oder ausklappen">${AS.i('caret-left')}</button>
    </aside>`;
  };

  /* ---------- Handy-Leiste ---------- */
  /* Dock am Handy: vier Seiten frei wählbar (Einstellung „dock“), Rest unter „Mehr“ */
  const DOCK_START = ['heute', 'kalender', 'aufgaben', 'journal'];
  const alleSeiten = () => [...AS.navGefiltert().flatMap(g => g.seiten), ...AS.UNTEN].filter(x => x[0] !== 'studio' || true);
  AS.dockTabs = function () {
    const ids = (AS.store.d.einstellungen.dock || DOCK_START).slice(0, 4), al = alleSeiten();
    const l = ids.map(id => { const x = al.find(y => y[0] === id); return x ? [x[0], x[1], x[2] || 'circle'] : null; }).filter(Boolean);
    return l.length ? l : DOCK_START.map(id => { const x = al.find(y => y[0] === id) || [id, id, 'circle']; return [x[0], x[1], x[2]]; });
  };
  AS.dockAnpassen = function () {
    let wahl = (AS.store.d.einstellungen.dock || DOCK_START).slice(0, 4); const al = alleSeiten().filter(x => x[2]);
    const html = () => `<p class="mini" style="margin-top:-4px">Tippe vier Seiten an. Die Reihenfolge ist die Reihenfolge, in der du tippst.</p><div class="dk-l">${al.map(([id, n, ic, f]) => { const i = wahl.indexOf(id); return `<button class="dk-s ${i >= 0 ? 'an' : ''}" data-dk="${id}">${AS.glasIcon(ic, f || AS.SEITEN_FARBE[id], 'klein')}<span>${n}</span>${i >= 0 ? `<b>${i + 1}</b>` : ''}</button>`; }).join('')}</div>`;
    AS.fenster(`<h2 class="disp">Leiste unten</h2><div id="dk-in">${html()}</div><div class="fuss"><button class="btn" id="dk-std">Standard</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="dk-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => {
      const neu = () => AS.$('#dk-in', el).innerHTML = html();
      el.addEventListener('click', e => { const b = e.target.closest('[data-dk]'); if (!b) return; const id = b.dataset.dk; if (wahl.includes(id)) wahl = wahl.filter(x => x !== id); else if (wahl.length < 4) wahl.push(id); else { wahl = wahl.slice(1); wahl.push(id); } AS.ton('klick'); neu(); });
      AS.$('#dk-std', el).onclick = () => { wahl = DOCK_START.slice(); neu(); };
      AS.$('#dk-ok', el).onclick = () => { if (wahl.length < 1) { AS.ton('fehler'); return; } AS.store.aendern(d => d.einstellungen.dock = wahl.slice(0, 4), 'alles'); AS.ton('erledigt'); zu(); };
    });
  };
  /* Lange auf die Leiste drücken öffnet „Leiste anpassen“ */
  (() => { let t = 0; document.addEventListener('pointerdown', e => { if (!e.target.closest('.tabs > button')) return; clearTimeout(t); t = setTimeout(() => { t = 0; AS.dockAnpassen(); }, 650); });
    ['pointerup', 'pointercancel', 'pointermove'].forEach(n => document.addEventListener(n, e => { if (t && (n !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) { clearTimeout(t); t = 0; } }, true)); })();
  AS.tableiste = function (aktiv) {
    const tabs = AS.dockTabs();
    const inTabs = tabs.some(t => t[0] === aktiv), z = badges();
    // v0.47: Eintragen-Plus sitzt in der Mitte der Leiste (statt schwebend über dem Inhalt)
    const knopf = ([id, n, ic]) => `<button class="${id === aktiv ? 'an' : ''}" data-geh="${id}">${AS.glasIcon(ic, AS.SEITEN_FARBE[id], 'klein')}${z[id] ? `<span class="badge tab-badge">${z[id]}</span>` : ''}${n}</button>`;
    // Plus nach der vorderen Hälfte, alle Plätze gleich breit (bei ungerader Anzahl liegt es knapp links der Mitte; genau mittig würde die Beschriftungen rechts quetschen).
    const gesamt = tabs.length + 1, mitte = Math.floor(gesamt / 2), plus = `<button class="tab-plus" data-aktion="eintragen" aria-label="Schnell eintragen"><span>${AS.i('plus')}</span></button>`;
    const spalten = `repeat(${gesamt + 1},minmax(0,1fr))`;
    return `<nav class="tabs glas" style="--tab-spalten:${spalten}">${tabs.slice(0, mitte).map(knopf).join('')}${plus}${tabs.slice(mitte).map(knopf).join('')}
      <button class="${inTabs ? '' : 'an'}" data-aktion="mehr">${AS.glasIcon('dots-three', AS.SEITEN_FARBE.mehr, 'klein')}Mehr</button></nav>`;
  };
  AS.mehrBlatt = function () {
    AS.ton('auf');
    const alt = AS.$('.mehr-blatt'); if (alt) { alt.remove(); return; }
    const el = document.createElement('div');
    el.className = 'mehr-blatt glas';
    const im = AS.dockTabs().map(x => x[0]), liste = [...AS.navGefiltert().flatMap(g => g.seiten), ...AS.UNTEN].filter(s => !im.includes(s[0]));
    el.innerHTML = liste.map(([id, n, ic, farbe]) => `<button data-geh="${id}">${ic ? AS.glasIcon(ic, farbe || AS.SEITEN_FARBE[id], 'klein') : `<i class="punkt" style="width:14px;height:14px;border-radius:50%;background:${farbe}"></i>`}${n}</button>`).join('') + `<button class="mb-dock" data-dock-anpassen>${AS.i('dots-six-vertical')}Leiste anpassen</button>`;
    el.addEventListener('click', e => { if (e.target.closest('[data-dock-anpassen]')) { el.remove(); AS.dockAnpassen(); } });
    document.body.appendChild(el);
    setTimeout(() => document.addEventListener('click', function weg(e) { if (!el.contains(e.target)) { el.remove(); document.removeEventListener('click', weg); } }), 0);
  };

  /* ---------- Fenster ---------- */
  AS.fenster = function (html, beimOeffnen) {
    AS.ton('auf');
    const s = document.createElement('div');
    s.className = 'schleier';
    s.innerHTML = `<div class="fenster glas" role="dialog" aria-modal="true">${html}</div>`;
    const zu = () => { AS.ton('zu'); s.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') zu(); };
    s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-zu]')) zu(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(s);
    const erstes = s.querySelector('input,textarea,select');
    if (erstes && AS.geraet() !== 'handy') setTimeout(() => erstes.focus(), 60);
    if (beimOeffnen) beimOeffnen(s.firstElementChild, zu);
    return zu;
  };

  AS.fragen = function (titel, text, knopf, beiJa) {
    AS.fenster(`<h2 class="disp">${titel}</h2><p style="color:var(--text2);line-height:1.6;margin:0">${text}</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" data-ja>${knopf}</button></div>`,
      (el, zu) => el.querySelector('[data-ja]').onclick = () => { zu(); beiJa(); });
  };

  /* ---------- Hinweis ---------- */
  let toastTimer;
  AS.hinweis = function (text, knopf, aktion) {
    AS.$$('.toast').forEach(t => t.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span>${text}</span>${knopf ? `<button>${knopf}</button>` : ''}`;
    if (knopf) t.querySelector('button').onclick = () => { aktion(); t.remove(); };
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), knopf ? 5000 : 2600);
  };
})();
