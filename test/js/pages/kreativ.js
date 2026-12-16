/* Seite: Kreativ-Studio
   Edits und Aufkleber wandern durch Idee → In Arbeit → Fertig → Veröffentlicht ·
   Fortschritt, Song, Stil, Link und Vorschaubild pro Karte · Moodboard mit Bildern, Farben und Links.
   v0.45: oben die Edit-Bibliothek (Vorschaubilder, nach Stand gefiltert), der Posting-Plan für 14 Tage
   und „Läuft gut“ (nur, wenn du Aufrufe von Hand einträgst). Videos werden nicht gespeichert. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const K = () => S.d.kreativ;
  const st = { main: null, filter: 'alle', ef: 'alle' };
  const E = () => AS.edits;
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const STUFEN = [['idee', 'Idee', 'lightbulb', '#FFD36A'], ['arbeit', 'In Arbeit', 'paint-brush', '#4FD1E8'], ['fertig', 'Fertig', 'check-circle', '#5FD39A'], ['online', 'Veröffentlicht', 'rocket-launch', '#B57BFF']];
  const ARTEN = [['edit', 'Edit', 'film-strip'], ['aufkleber', 'Aufkleber', 'sticker'], ['sonst', 'Sonstiges', 'sparkle']];
  const art = k => ARTEN.find(a => a[0] === k.art) || ARTEN[2];
  const bild = id => id && AS.dateien ? AS.dateien.bild(id) : null;

  function karte(k, i) {
    const a = art(k), si = STUFEN.findIndex(s => s[0] === k.stufe), b = bild(k.bild);
    return `<div class="kr-k" data-kk="${k.id}" style="--v:${i}">${b ? `<img class="kr-b" src="${b}" alt="">` : ''}
      <div class="kr-kt"><span class="kr-a">${AS.i(a[2])}${a[1]}</span><b>${AS.esc(k.titel)}</b>
      ${k.song ? `<span class="mini">${AS.i('music-note')}${AS.esc(k.song)}</span>` : ''}
      ${k.stufe === 'arbeit' ? `${AS.leiste(+k.fortschritt || 0, 100, '#4FD1E8')}<span class="mini">${+k.fortschritt || 0} %</span>` : ''}
      ${k.stufe === 'online' && k.datum ? `<span class="mini">${Z.kurz(k.datum)}${k.link ? ' · <a href="' + AS.esc(k.link) + '" target="_blank" rel="noopener noreferrer">ansehen</a>' : ''}</span>` : ''}</div>
      ${si < STUFEN.length - 1 ? `<button class="rund kr-vor" data-weiter="${k.id}" title="Weiter zu „${STUFEN[si + 1][1]}“" aria-label="Weiter">${AS.i('arrow-right')}</button>` : ''}</div>`;
  }
  function editsHtml() {
    if (!E() || st.filter === 'aufkleber') return '';
    const l = E().edits(st.ef), h = Z.heute(), g = E().gepl(h, 14), lg = E().laeuft();
    const bib = `<section class="glas wg-k ed-bibk" style="--v:0"><h3>${AS.i('images')}Edit-Bibliothek<span class="mini">${E().edits().length} Edits</span><span class="umsch glas ed-uf">${[['alle', 'Alle'], ...E().STUFEN].map(([k, n]) => `<button class="${st.ef === k ? 'an' : ''}" data-ef="${k}">${n}</button>`).join('')}</span></h3>
      <div class="ed-raster">${l.map(k => `<button class="ed-bk" data-kk="${k.id}">${E().vorschau(k)}<b>${AS.esc(k.titel)}</b><small class="mini">${[E().STUFE_NAME[k.stufe], k.song].filter(Boolean).map(AS.esc).join(' · ')}</small></button>`).join('')}<button class="ed-bk ed-neu" data-k="neu">${AS.i('plus')}<b>Neuer Edit</b></button></div></section>`;
    const plan = `<section class="glas wg-k" style="--v:1"><h3>${AS.i('calendar-dots')}Als Nächstes posten<span class="mini">14 Tage · Tag antippen zum Einplanen</span></h3>
      <div class="ed-plan">${[...Array(14)].map((_, i) => { const t = Z.plusTage(h, i), d = Z.datum(t), x = g[t] || [];
        return `<div class="ed-pt ${i === 0 ? 'heute' : ''} ${x.length ? 'hat' : ''}" data-ept="${t}" role="button" tabindex="0"><small>${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()]}</small><b class="disp">${d.getDate()}</b>${x.map(y => `<span class="ed-pk ${y.ueber ? 'ueber' : ''}" data-kk="${y.k.id}">${AS.esc(y.k.titel)}</span>`).join('')}</div>`; }).join('')}</div></section>`;
    const lauf = lg ? `<section class="glas wg-k ed-lauf" style="--v:2"><h3>${AS.i('trend-up')}Läuft gut<span class="mini">${lg.zeitraum}</span></h3>
      <b class="disp ed-lz">${lg.zahl(lg.summe)}</b><p class="mini">Aufrufe${lg.top[0] ? `, „${AS.esc(lg.top[0].titel)}“ vorne` : ''} · von dir eingetragen</p>
      <div class="ed-lb">${lg.top.slice(0, 6).reverse().map((k, i, a) => `<button data-kk="${k.id}" title="${AS.esc(k.titel)}: ${lg.zahl(+k.aufrufe)}" style="--h:${Math.max(8, Math.round(k.aufrufe / lg.top[0].aufrufe * 100))}%;--d:${i * 60}ms" class="${i === a.length - 1 ? 'top' : ''}"></button>`).join('')}</div></section>` : '';
    return `<div class="ed-oben ${lauf ? 'mit-lauf' : ''}">${bib}${plan}${lauf}</div>`;
  }
  function render(art0) {
    const l = K().karten.filter(k => st.filter === 'alle' || k.art === st.filter);
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Kreativ-Studio</h1><div class="datum">${K().karten.filter(k => k.stufe === 'arbeit').length} in Arbeit</div>
      <div class="rechts"><div class="umsch glas">${[['alle', 'Alle'], ['edit', 'Edits'], ['aufkleber', 'Aufkleber']].map(([k, n]) => `<button class="${st.filter === k ? 'an' : ''}" data-f="${k}">${n}</button>`).join('')}</div><button class="btn voll" data-k="neu">${AS.i('plus')}Idee</button></div></header>
      <div class="kr ${art0 || ''}">${editsHtml()}
        <div class="kr-bahn">${STUFEN.map(([id, n, ic, c], si) => { const ks = l.filter(k => k.stufe === id).sort((a, b) => (b.geaendert || '').localeCompare(a.geaendert || '')); return `<section class="glas wg-k kr-sp" data-stufe="${id}" style="--c:${c};--v:${si}"><h3>${AS.i(ic)}${n}<span class="mini">${ks.length}</span></h3>${ks.map(karte).join('') || '<p class="mini kr-leer">leer</p>'}${id === 'idee' ? `<button class="addc2" data-k="neu">${AS.i('plus')}Neue Idee</button>` : ''}</section>`; }).join('')}</div>
        <section class="glas wg-k kr-mood" style="--v:4"><h3>${AS.i('palette')}Moodboard<span class="mini">Bilder, Farben und Links zur Inspiration</span></h3>
          <div class="kr-mg">${K().mood.map(m => m.typ === 'farbe' ? `<button class="kr-m farbe" data-mood="${m.id}" style="background:${AS.esc(m.wert)}" title="${AS.esc(m.wert)}"><span>${AS.esc(m.wert)}</span></button>` : m.typ === 'bild' ? `<button class="kr-m" data-mood="${m.id}">${bild(m.wert) ? `<img src="${bild(m.wert)}" alt="">` : AS.i('image')}</button>` : `<a class="kr-m link" href="${AS.esc(m.wert)}" target="_blank" rel="noopener noreferrer" data-mood-l="${m.id}">${AS.i('link-simple')}<span>${AS.esc((m.wert.split('/')[2] || m.wert).replace('www.', ''))}</span></a>`).join('')}
            <button class="kr-m neu" data-k="mood-bild">${AS.i('image')}<span>Bild</span></button><label class="kr-m neu">${AS.i('palette')}<span>Farbe</span><input type="color" id="kr-farbe" value="#3B8CFF"></label><button class="kr-m neu" data-k="mood-link">${AS.i('link-simple')}<span>Link</span></button></div>
          <p class="mini">Langer Druck oder Rechtsklick auf ein Feld entfernt es.</p></section>
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  async function bildWaehlen() { return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { const f = i.files[0]; if (!f) return ok(null); try { const url = await AS.kiBild.verkleinern(f, 900), id = S.id(); AS.dateien.setzen(id, url); ok(id); } catch (e) { AS.hinweis('Das Bild konnte ich nicht lesen.'); ok(null); } }; i.click(); }); }
  function fenster(id) {
    const alt = id ? K().karten.find(k => k.id === id) : null, k = alt ? { ...alt } : { id: S.id(), titel: '', art: st.filter === 'aufkleber' ? 'aufkleber' : 'edit', stufe: 'idee', fortschritt: 0, song: '', notiz: '', datum: '', link: '', bild: '', stil: '', geplant: '', aufrufe: 0 };
    const stile = E() ? E().stile() : [];
    AS.fenster(`<h2 class="disp">${alt ? 'Karte' : 'Neue Idee'}</h2>
      <div class="feld"><label>Titel</label><input id="kf-t" value="${AS.esc(k.titel)}" placeholder="z. B. Winter-Montage" maxlength="60"></div>
      <div class="feld" data-flach="1"><label>Art</label><div class="umsch glas kf-u" id="kf-a">${ARTEN.map(([a, n, ic]) => `<button type="button" class="${k.art === a ? 'an' : ''}" data-art="${a}">${AS.i(ic)}&nbsp;${n}</button>`).join('')}</div></div>
      <div class="feld" data-flach="1"><label>Stand</label><div class="umsch glas kf-u" id="kf-s">${STUFEN.map(([s, n]) => `<button type="button" class="${k.stufe === s ? 'an' : ''}" data-stufe="${s}">${n}</button>`).join('')}</div></div>
      <div class="feld" id="kf-fw"><label>Fortschritt <b id="kf-fz">${+k.fortschritt || 0} %</b></label><div class="rg"><input type="range" id="kf-f" min="0" max="100" step="5" value="${+k.fortschritt || 0}" style="--f:#4FD1E8;--p:${+k.fortschritt || 0}%"></div></div>
      <div class="zeile"><div class="feld"><label>Song oder Motiv</label><input id="kf-song" value="${AS.esc(k.song || '')}" maxlength="80"></div><div class="feld"><label>Stil</label><input id="kf-stil" value="${AS.esc(k.stil || '')}" maxlength="40" list="kf-stile" placeholder="z. B. Stil B"><datalist id="kf-stile">${stile.map(x => `<option value="${AS.esc(x)}">`).join('')}</datalist></div></div>
      <div class="zeile"><div class="feld"><label>Posten geplant am</label><input id="kf-g" type="date" value="${k.geplant || ''}"></div><div class="feld"><label>Veröffentlicht am</label><input id="kf-d" type="date" value="${k.datum || ''}"></div></div>
      <div class="feld" id="kf-aw"><label>Aufrufe (von Hand, für „Läuft gut“)</label><input id="kf-auf" type="number" min="0" inputmode="numeric" value="${+k.aufrufe || ''}" placeholder="leer lassen, wenn egal"></div>
      <div class="feld"><label>Link</label><input id="kf-l" value="${AS.esc(k.link || '')}" inputmode="url" placeholder="https://…" maxlength="300"></div>
      <div class="feld"><label>Notiz</label><textarea id="kf-n" rows="2" maxlength="400">${AS.esc(k.notiz || '')}</textarea></div>
      <div class="fuss">${alt ? `<button class="btn rot" id="kf-weg">${AS.i('trash')}</button>` : ''}<button class="btn" id="kf-bild">${AS.i('image')}${k.bild ? 'Bild ändern' : 'Bild'}</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="kf-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(620px,100%)';
        const fw = () => { AS.$('#kf-fw', el).style.display = k.stufe === 'arbeit' ? '' : 'none'; AS.$('#kf-aw', el).style.display = k.stufe === 'online' ? '' : 'none'; }; fw();
        el.onclick = async e => {
          const a = e.target.closest('[data-art]'); if (a) { k.art = a.dataset.art; AS.$$('[data-art]', el).forEach(x => x.classList.toggle('an', x === a)); AS.ton('klick'); }
          const s = e.target.closest('[data-stufe]'); if (s) { k.stufe = s.dataset.stufe; AS.$$('[data-stufe]', el).forEach(x => x.classList.toggle('an', x === s)); if (k.stufe === 'online' && !AS.$('#kf-d', el).value) AS.$('#kf-d', el).value = Z.heute(); fw(); AS.ton('klick'); }
          if (e.target.closest('#kf-bild')) { const b = await bildWaehlen(); if (b) { if (k.bild) AS.dateien.loeschen(k.bild); k.bild = b; e.target.closest('#kf-bild').lastChild.textContent = 'Bild ändern'; AS.ton('erledigt'); } }
        };
        AS.$('#kf-f', el).oninput = e => { k.fortschritt = +e.target.value; e.target.style.setProperty('--p', k.fortschritt + '%'); AS.$('#kf-fz', el).textContent = k.fortschritt + ' %'; };
        AS.$('#kf-ok', el).onclick = () => {
          k.titel = AS.$('#kf-t', el).value.trim(); if (!k.titel) { AS.ton('fehler'); AS.$('#kf-t', el).focus(); return; }
          Object.assign(k, { song: AS.$('#kf-song', el).value.trim(), stil: AS.$('#kf-stil', el).value.trim(), geplant: AS.$('#kf-g', el).value, aufrufe: Math.max(0, Math.round(+AS.$('#kf-auf', el).value || 0)), datum: AS.$('#kf-d', el).value, link: /^https?:\/\//.test(AS.$('#kf-l', el).value.trim()) ? AS.$('#kf-l', el).value.trim() : '', notiz: AS.$('#kf-n', el).value.trim(), geaendert: new Date().toISOString() });
          S.aendern(d => { const l = d.kreativ.karten, i = l.findIndex(x => x.id === k.id); if (i >= 0) l[i] = k; else l.push(k); }, 'kreativ');
          AS.ton('erledigt'); zu(); neu();
        };
        const w = AS.$('#kf-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Gelöscht: ${AS.esc(k.titel)}`, () => S.aendern(d => d.kreativ.karten = d.kreativ.karten.filter(x => x.id !== k.id), 'kreativ'), neu); neu(); };
      });
  }
  function weiter(id) {
    const k = K().karten.find(x => x.id === id); if (!k) return;
    const i = STUFEN.findIndex(s => s[0] === k.stufe), n = STUFEN[Math.min(STUFEN.length - 1, i + 1)][0];
    const el = AS.$(`[data-kk="${id}"]`, st.main), von = el && el.getBoundingClientRect();
    S.aendern(d => { const x = d.kreativ.karten.find(y => y.id === id); x.stufe = n; x.geaendert = new Date().toISOString(); if (n === 'online' && !x.datum) x.datum = Z.heute(); if (n === 'arbeit' && !x.fortschritt) x.fortschritt = 10; if (n === 'fertig') x.fortschritt = 100; }, 'kreativ-still');
    AS.ton(n === 'online' ? 'erledigt' : 'klick'); neu();
    const neuEl = AS.$(`[data-kk="${id}"]`, st.main);
    if (von && neuEl && tempo() === 1) { const nach = neuEl.getBoundingClientRect(); neuEl.animate([{ transform: `translate(${von.left - nach.left}px,${von.top - nach.top}px) scale(1.04)`, boxShadow: '0 20px 40px rgba(0,0,0,.35)' }, { transform: 'none', boxShadow: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  }
  function klick(e) {
    if (e.target.closest('a[href]')) return;
    const f = e.target.closest('[data-f]'); if (f) { st.filter = f.dataset.f; AS.ton('klick'); render('still'); return; }
    const w = e.target.closest('[data-weiter]'); if (w) return weiter(w.dataset.weiter);
    const ef = e.target.closest('[data-ef]'); if (ef) { st.ef = ef.dataset.ef; AS.ton('klick'); return neu(); }
    if (!e.target.closest('[data-kk]')) { const pt = e.target.closest('[data-ept]'); if (pt && E()) return E().planen(pt.dataset.ept, neu); }
    const a = e.target.closest('[data-k]')?.dataset.k;
    if (a === 'neu') return fenster(null);
    if (a === 'mood-bild') { bildWaehlen().then(id => { if (id) { S.aendern(d => d.kreativ.mood.push({ id: S.id(), typ: 'bild', wert: id }), 'kreativ'); AS.ton('erledigt'); neu(); } }); return; }
    if (a === 'mood-link') { AS.fenster(`<h2 class="disp">Link zur Inspiration</h2><div class="feld"><label>Link</label><input id="ml" inputmode="url" placeholder="https://…" maxlength="300"></div><div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ml-ok">${AS.i('check')}Hinzufügen</button></div>`, (el, zu) => AS.$('#ml-ok', el).onclick = () => { const v = AS.$('#ml', el).value.trim(); if (!/^https?:\/\//.test(v)) { AS.ton('fehler'); return; } S.aendern(d => d.kreativ.mood.push({ id: S.id(), typ: 'link', wert: v }), 'kreativ'); zu(); neu(); }); return; }
    const k = e.target.closest('[data-kk]'); if (k) return fenster(k.dataset.kk);
  }
  function weg(id) { const m = K().mood.find(x => x.id === id); if (!m) return; AS.fragen('Vom Moodboard entfernen?', '', 'Entfernen', () => { if (m.typ === 'bild') AS.dateien.loeschen(m.wert); S.aendern(d => d.kreativ.mood = d.kreativ.mood.filter(x => x.id !== id), 'kreativ'); neu(); }); }
  AS.kreativOeffnen = id => fenster(id);
  let druck = null;
  AS.seiten.kreativ = {
    render(m) {
      st.main = m; render('auf'); m.onclick = klick; m.oninput = null;
      m.onkeydown = e => { const pt = e.target.closest && e.target.closest('[data-ept]'); if (pt && (e.key === 'Enter' || e.key === ' ') && E()) { e.preventDefault(); E().planen(pt.dataset.ept, neu); } };
      m.onchange = e => { if (e.target.id === 'kr-farbe') { S.aendern(d => d.kreativ.mood.push({ id: S.id(), typ: 'farbe', wert: e.target.value.toUpperCase() }), 'kreativ'); AS.ton('erledigt'); neu(); } };
      m.oncontextmenu = e => { const x = e.target.closest('[data-mood],[data-mood-l]'); if (x) { e.preventDefault(); weg(x.dataset.mood || x.dataset.moodL); } };
      m.onpointerdown = e => { const x = e.target.closest('[data-mood],[data-mood-l]'); if (!x) return; druck = setTimeout(() => weg(x.dataset.mood || x.dataset.moodL), 600); };
      m.onpointerup = m.onpointercancel = () => clearTimeout(druck);
    },
    neu: ['kreativ', 'alles']
  };
})();
