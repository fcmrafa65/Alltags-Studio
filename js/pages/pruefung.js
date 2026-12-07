/* Seite: Prüfungsvorbereitung
   Countdown zur Zwischen- und Abschlussprüfung (Daten aus „Ausbildung“) · eigene Themenliste mit
   „kann ich / unsicher / noch nicht“ · Nox fragt dich zu einzelnen oder allen unsicheren Themen ab. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const P = () => S.d.pruefung, A = () => S.d.ausbildung || {};
  const st = { main: null, filter: 'alle' };
  const STAND = [['ja', 'kann ich', '#5FD39A'], ['unsicher', 'unsicher', '#FFD36A'], ['nein', 'noch nicht', '#FF8A8A']];
  const fd = iso => Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  function countdown(titel, iso, feld) {
    if (!iso) return `<button class="pr-cd leer" data-p="datum" data-feld="${feld}"><span class="mini">${titel}</span><b>Datum eintragen</b></button>`;
    const t = Z.tageBis(iso);
    return `<button class="pr-cd" data-p="datum" data-feld="${feld}"><span class="mini">${titel}</span><b class="disp">${t > 0 ? t : t === 0 ? 'Heute' : 'vorbei'}</b>${t > 0 ? `<span class="mini">${t === 1 ? 'Tag' : 'Tage'} · ${fd(iso)}</span>` : `<span class="mini">${fd(iso)}</span>`}</button>`;
  }
  function render(art) {
    const th = P().themen, zahl = k => th.filter(x => (x.stand || 'nein') === k).length, l = th.filter(x => st.filter === 'alle' || (x.stand || 'nein') === st.filter);
    const bereiche = [...new Set(l.map(x => x.bereich || ''))];
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Prüfung</h1><div class="datum">${zahl('ja')} von ${th.length} Themen sicher</div>
      <div class="rechts"><button class="btn" data-p="abfragen">${AS.i('chat-circle-text')}Nox fragt ab</button><button class="btn voll" data-p="themen">${AS.i('plus')}Themen</button></div></header>
      <div class="pr ${art || ''}">
        <section class="glas wg-k pr-oben" style="--v:0">${countdown('Zwischenprüfung', A().zwischen, 'zwischen')}${countdown('Abschlussprüfung', A().abschluss, 'abschluss')}
          <div class="pr-st"><span class="mini">Dein Stand</span><div class="pr-bar">${STAND.map(([k, , c]) => th.length && zahl(k) ? `<i style="flex:${zahl(k)};background:${c}" title="${zahl(k)}"></i>` : '').join('') || '<i style="flex:1;background:rgba(255,255,255,.08)"></i>'}</div>
            <div class="pr-leg">${STAND.map(([k, n, c]) => `<span><i style="background:${c}"></i>${zahl(k)} ${n}</span>`).join('')}</div></div></section>
        <section class="glas wg-k pr-th" style="--v:1"><h3>${AS.i('list-checks')}Themen<div class="umsch glas pr-f">${[['alle', 'Alle'], ['unsicher', 'Unsicher'], ['nein', 'Noch nicht']].map(([k, n]) => `<button class="${st.filter === k ? 'an' : ''}" data-f="${k}">${n}</button>`).join('')}</div></h3>
          ${th.length ? bereiche.map(b => `${b ? `<div class="pr-ber mini">${AS.esc(b)}</div>` : ''}${l.filter(x => (x.bereich || '') === b).map(x => `<div class="pr-z" data-bezug-ziel="thema|${x.id}"><span class="pr-n" data-ed="${x.id}">${AS.esc(x.name)}</span><span class="pr-seg">${STAND.map(([k, n, c]) => `<button class="${(x.stand || 'nein') === k ? 'an' : ''}" data-stand="${x.id}|${k}" style="--c:${c}">${n}</button>`).join('')}</span><button class="rund mini-r" data-frag="${x.id}" title="Nox fragt dich dazu ab" aria-label="Abfragen">${AS.i('chat-circle-text')}</button></div>`).join('')}`).join('') || '<p class="mini">In diesem Filter ist nichts.</p>'
            : `<p class="mini">Trag die Themen ein, die in deiner Prüfung drankommen, zum Beispiel aus dem Prüfungskatalog oder von deinen Lehrkräften. Du kannst eine ganze Liste auf einmal einfügen, ein Thema pro Zeile.</p><button class="addc2" data-p="themen">${AS.i('plus')}Themen eintragen</button>`}</section>
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  function abfragen(themen) {
    if (!themen.length) { AS.hinweis('Keine passenden Themen. Markier welche als „unsicher“ oder „noch nicht“.'); return; }
    if (!AS.nox) return;
    AS.nox.panelAuf && AS.nox.panelAuf();
    const text = `Frag mich bitte zur Prüfungsvorbereitung ab, Thema: ${themen.map(t => t.name).join(', ')}. Stell mir eine Frage nach der anderen, warte auf meine Antwort, sag mir dann ehrlich, ob sie stimmt, und erklär kurz die richtige Lösung. Wenn du dir bei einer Rechtsfrage nicht sicher bist, sag das.`;
    setTimeout(() => AS.nox.verarbeiten(text, 'text'), 350);
  }
  function themenFenster() {
    AS.fenster(`<h2 class="disp">Themen eintragen</h2><p class="mini" style="margin-top:-4px">Ein Thema pro Zeile. Gleiche Themen werden nicht doppelt angelegt.</p>
      <div class="feld" data-flach="1"><label>Themen</label><textarea id="pt-l" rows="7" placeholder="Verwaltungsakt und Bescheid&#10;Haushaltsrecht&#10;…"></textarea></div>
      <div class="feld"><label>Bereich (optional)</label><input id="pt-b" placeholder="z. B. Verwaltungsrecht" maxlength="40"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="pt-ok">${AS.i('check')}Hinzufügen</button></div>`,
      (el, zu) => AS.$('#pt-ok', el).onclick = () => {
        const b = AS.$('#pt-b', el).value.trim(), da = new Set(P().themen.map(x => x.name.toLowerCase()));
        const neuL = AS.$('#pt-l', el).value.split('\n').map(x => x.replace(/^[-•*\d.)\s]+/, '').trim()).filter(x => x && !da.has(x.toLowerCase())).slice(0, 200);
        if (!neuL.length) { AS.ton('fehler'); return; }
        S.aendern(d => neuL.forEach(n => d.pruefung.themen.push({ id: S.id(), name: n.slice(0, 80), bereich: b, stand: 'nein' })), 'pruefung');
        AS.ton('erledigt'); zu(); neu(); AS.hinweis(neuL.length + (neuL.length === 1 ? ' Thema' : ' Themen') + ' hinzugefügt');
      });
  }
  function themaFenster(id) {
    const x = P().themen.find(y => y.id === id); if (!x) return;
    AS.fenster(`<h2 class="disp">Thema</h2><div class="feld"><label>Name</label><input id="pe-n" value="${AS.esc(x.name)}" maxlength="80"></div><div class="feld"><label>Bereich</label><input id="pe-b" value="${AS.esc(x.bereich || '')}" maxlength="40"></div>
      <div class="fuss"><button class="btn rot" id="pe-weg">${AS.i('trash')}</button><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="pe-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        AS.$('#pe-ok', el).onclick = () => { const n = AS.$('#pe-n', el).value.trim(); if (!n) return; S.aendern(d => { const y = d.pruefung.themen.find(z => z.id === id); y.name = n; y.bereich = AS.$('#pe-b', el).value.trim(); }, 'pruefung'); zu(); neu(); };
        AS.$('#pe-weg', el).onclick = () => { zu(); AS.mitUndo('Thema gelöscht', () => S.aendern(d => d.pruefung.themen = d.pruefung.themen.filter(z => z.id !== id), 'pruefung'), neu); neu(); };
      });
  }
  function datumFenster(feld) {
    AS.fenster(`<h2 class="disp">${feld === 'zwischen' ? 'Zwischenprüfung' : 'Abschlussprüfung'}</h2><div class="feld"><label>Datum</label><input id="pd" type="date" value="${A()[feld] || ''}"></div><p class="mini">Steht auch in „Ausbildung“ und im Kalender.</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="pd-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => AS.$('#pd-ok', el).onclick = () => { S.aendern(d => d.ausbildung[feld] = AS.$('#pd', el).value, 'ausbildung'); AS.ton('erledigt'); zu(); neu(); });
  }
  function klick(e) {
    const t = e.target;
    const sd = t.closest('[data-stand]'); if (sd) { const [id, k] = sd.dataset.stand.split('|'); S.aendern(d => d.pruefung.themen.find(x => x.id === id).stand = k, 'pruefung-still'); AS.ton(k === 'ja' ? 'erledigt' : 'klick'); neu(); return; }
    const f = t.closest('[data-f]'); if (f) { st.filter = f.dataset.f; AS.ton('klick'); neu(); return; }
    const fr = t.closest('[data-frag]'); if (fr) return abfragen(P().themen.filter(x => x.id === fr.dataset.frag));
    const ed = t.closest('[data-ed]'); if (ed) return themaFenster(ed.dataset.ed);
    const a = t.closest('[data-p]'); if (!a) return;
    if (a.dataset.p === 'themen') return themenFenster();
    if (a.dataset.p === 'abfragen') { const l = P().themen.filter(x => x.stand !== 'ja'); return abfragen(l.sort(() => Math.random() - .5).slice(0, 3)); }
    if (a.dataset.p === 'datum') return datumFenster(a.dataset.feld);
  }
  AS.pruefungThemen = () => P().themen;
  AS.seiten.pruefung = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = m.onchange = m.onkeydown = null; }, neu: ['pruefung', 'ausbildung', 'alles'] };
})();
