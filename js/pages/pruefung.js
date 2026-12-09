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
      <div class="rechts"><button class="btn" data-p="karten">${AS.i('exam')}Lernkarten${(() => { const n = faelligeKarten().length; return n ? `<span class="kk-zahl">${n}</span>` : ''; })()}</button><button class="btn" data-p="abfragen">${AS.i('chat-circle-text')}Nox fragt ab</button><button class="btn voll" data-p="themen">${AS.i('plus')}Themen</button></div></header>
      <div class="pr ${art || ''}">
        <section class="glas wg-k pr-oben" style="--v:0">${countdown('Zwischenprüfung', A().zwischen, 'zwischen')}${countdown('Abschlussprüfung', A().abschluss, 'abschluss')}
          <div class="pr-st"><span class="mini">Dein Stand</span><div class="pr-bar">${STAND.map(([k, , c]) => th.length && zahl(k) ? `<i style="flex:${zahl(k)};background:${c}" title="${zahl(k)}"></i>` : '').join('') || '<i style="flex:1;background:rgba(255,255,255,.08)"></i>'}</div>
            <div class="pr-leg">${STAND.map(([k, n, c]) => `<span><i style="background:${c}"></i>${zahl(k)} ${n}</span>`).join('')}</div></div></section>
        <section class="glas wg-k pr-th" style="--v:1"><h3>${AS.i('list-checks')}Themen<div class="umsch glas pr-f">${[['alle', 'Alle'], ['unsicher', 'Unsicher'], ['nein', 'Noch nicht']].map(([k, n]) => `<button class="${st.filter === k ? 'an' : ''}" data-f="${k}">${n}</button>`).join('')}</div></h3>
          ${th.length ? bereiche.map(b => `${b ? `<div class="pr-ber mini">${AS.esc(b)}</div>` : ''}${l.filter(x => (x.bereich || '') === b).map(x => `<div class="pr-z" data-bezug-ziel="thema|${x.id}"><span class="pr-n" data-ed="${x.id}">${AS.esc(x.name)}</span><span class="pr-seg">${STAND.map(([k, n, c]) => `<button class="${(x.stand || 'nein') === k ? 'an' : ''}" data-stand="${x.id}|${k}" style="--c:${c}">${n}</button>`).join('')}</span><button class="rund mini-r" data-frag="${x.id}" title="Nox fragt dich dazu ab" aria-label="Abfragen">${AS.i('chat-circle-text')}</button></div>`).join('')}`).join('') || '<p class="mini">In diesem Filter ist nichts.</p>'
            : `<p class="mini">Trag die Themen ein, die in deiner Prüfung drankommen, zum Beispiel aus dem Prüfungskatalog oder von deinen Lehrkräften. Du kannst eine ganze Liste auf einmal einfügen, ein Thema pro Zeile.</p><button class="addc2" data-p="themen">${AS.i('plus')}Themen eintragen</button>`}</section>
      </div>`;
  }
  /* ---------- Lernkarten: Nox schreibt Karten zu unsicheren Themen, du gehst sie durch (Lernkartei mit 4 Kisten) ---------- */
  const K = () => (P().karten = P().karten || []);
  const ABSTAND = [0, 1, 3, 7, 21]; // Tage bis zur nächsten Wiederholung je Kiste
  const faelligeKarten = () => (P().karten || []).filter(k => !k.faellig || k.faellig <= Z.heute());
  async function kartenErstellen(themen) {
    const art = AS.ki && AS.ki.hat('claude') ? 'claude' : AS.ki && AS.ki.hat('openai') ? 'openai' : null;
    if (!art) throw new Error('Für Lernkarten braucht Nox einen KI-Zugang. Den richtest du im Studio unter „Nox und Stimme“ ein.');
    const auftrag = `Erstelle Lernkarten für die Prüfung zum Verwaltungsfachangestellten (Sachsen-Anhalt). Themen: ${themen.map(t => t.name + (t.bereich ? ' (' + t.bereich + ')' : '')).join('; ')}.
Pro Thema 4 Karten: kurze, klare Frage, Antwort in höchstens 2 Sätzen, in einfacher Sprache. Nenne Paragrafen nur, wenn du dir sicher bist. Keine Floskeln.
Antworte nur mit JSON: {"karten":[{"thema":"<Themenname genau wie oben>","frage":"…","antwort":"…"}]}`;
    let text = '', usd = 0;
    if (art === 'claude') {
      const r = await AS.ki.holen('claude', '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: S.d.einstellungen.claude.modell || 'claude-haiku-5-5', max_tokens: 2500, messages: [{ role: 'user', content: auftrag }] }) });
      if (!r.ok) throw new Error('Nox ist gerade nicht erreichbar (' + r.status + ').');
      const j = await r.json(), u = j.usage || {}; text = (j.content || []).filter(x => x.type === 'text').map(x => x.text).join(''); usd = (u.input_tokens || 0) * 0.10 / 1e6 + (u.output_tokens || 0) * 0.50 / 1e6;
    } else {
      const r = await AS.ki.holen('openai', '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: S.d.einstellungen.openaiModell || 'gpt-4o-mini', max_tokens: 2500, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: auftrag }] }) });
      if (!r.ok) throw new Error('Nox ist gerade nicht erreichbar (' + r.status + ').');
      const j = await r.json(), u = j.usage || {}; text = ((j.choices || [])[0] || {}).message?.content || ''; usd = (u.prompt_tokens || 0) * 0.15 / 1e6 + (u.completion_tokens || 0) * 0.60 / 1e6;
    }
    if (AS.guthaben) AS.guthaben.nachAnfrage(art, usd);
    let liste = [];
    try { liste = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).karten || []; } catch (e) { throw new Error('Die Antwort war unvollständig. Versuch es bitte noch einmal.'); }
    const neu = liste.filter(k => k && k.frage && k.antwort).map(k => { const t = themen.find(x => x.name.toLowerCase() === String(k.thema || '').toLowerCase()) || themen[0]; return { id: S.id(), thema: t.id, frage: String(k.frage).slice(0, 300), antwort: String(k.antwort).slice(0, 600), kiste: 1, faellig: Z.heute() }; });
    if (!neu.length) throw new Error('Es kamen keine Karten zurück. Versuch es bitte noch einmal.');
    S.aendern(d => { d.pruefung.karten = (d.pruefung.karten || []).concat(neu); }, 'pruefung');
    return neu.length;
  }
  function kartenFenster() {
    const themaName = id => (P().themen.find(t => t.id === id) || {}).name || '';
    AS.fenster(`<div class="kk"><h2 class="disp">Lernkarten</h2><div id="kk-inhalt"></div></div>`, (el, zu) => {
      const box = AS.$('#kk-inhalt', el);
      let stapel = [], pos = 0, offen = false, richtig = 0;
      const unsicher = () => P().themen.filter(t => (t.stand || 'nein') !== 'ja');
      function start() {
        const alle = K(), f = faelligeKarten(), u = unsicher(), ohne = u.filter(t => !alle.some(k => k.thema === t.id));
        box.innerHTML = `<p class="mini">${alle.length ? `${alle.length} Karten, davon ${f.length} heute dran.` : 'Noch keine Karten. Nox schreibt dir welche zu deinen unsicheren Themen.'} Beispielkarten stammen von Nox, prüf sie im Zweifel mit deinen Unterlagen.</p>
          <div class="kk-k">${[1, 2, 3, 4].map(n => `<div><b class="disp">${alle.filter(k => (k.kiste || 1) === n).length}</b><span class="mini">${['', 'neu', 'geübt', 'sitzt fast', 'sitzt'][n]}</span></div>`).join('')}</div>
          <div class="fuss"><span class="platz"></span>${u.length ? `<button class="btn" id="kk-neu">${AS.i('sparkle')}${ohne.length ? `Karten für ${ohne.length} ${ohne.length === 1 ? 'Thema' : 'Themen'} erstellen` : 'Mehr Karten erstellen'}</button>` : ''}<button class="btn voll" id="kk-los" ${f.length ? '' : 'disabled'}>${AS.i('play')}${f.length ? `${f.length} Karten lernen` : 'Heute nichts dran'}</button></div>`;
        const neuB = AS.$('#kk-neu', box);
        if (neuB) neuB.onclick = () => {
          const ziel = (ohne.length ? ohne : u).slice(0, 6); neuB.disabled = true; neuB.innerHTML = AS.i('sparkle') + 'Nox schreibt …';
          kartenErstellen(ziel).then(n => { AS.ton('erledigt'); AS.hinweis(`${n} neue Lernkarten`); start(); }).catch(x => { AS.ton('fehler'); AS.hinweis(x.message); start(); });
        };
        const losB = AS.$('#kk-los', box); if (losB) losB.onclick = () => { stapel = faelligeKarten().sort(() => Math.random() - .5).slice(0, 20); pos = 0; richtig = 0; karte(); };
      }
      function karte() {
        if (pos >= stapel.length) { box.innerHTML = `<div class="kk-ende"><b class="disp">${richtig} von ${stapel.length}</b><p class="mini">gewusst. Was du nicht wusstest, kommt morgen wieder.</p></div><div class="fuss"><span class="platz"></span><button class="btn voll" id="kk-zurueck">Fertig</button></div>`; AS.$('#kk-zurueck', box).onclick = start; AS.ton('erledigt'); neu(); return; }
        const k = stapel[pos]; offen = false;
        box.innerHTML = `<div class="kk-oben mini"><span>${AS.esc(themaName(k.thema))}</span><span>${pos + 1} / ${stapel.length}</span></div>
          <button class="kk-karte" id="kk-karte" aria-live="polite"><span class="kk-frage">${AS.esc(k.frage)}</span><span class="kk-antwort">${AS.esc(k.antwort)}</span><span class="mini kk-tipp">Tippen zum Umdrehen</span></button>
          <div class="fuss kk-wahl"><button class="btn" data-kk="nein">${AS.i('arrow-counter-clockwise')}Nochmal</button><button class="btn voll" data-kk="ja">${AS.i('check')}Wusste ich</button></div>`;
        AS.$('#kk-karte', box).onclick = () => { offen = !offen; AS.$('#kk-karte', box).classList.toggle('offen', offen); box.classList.toggle('kk-auf', offen); AS.ton('klick'); };
        AS.$$('[data-kk]', box).forEach(b => b.onclick = () => {
          const ja = b.dataset.kk === 'ja'; if (ja) richtig++;
          S.aendern(d => { const x = d.pruefung.karten.find(y => y.id === k.id); if (!x) return; x.kiste = ja ? Math.min(4, (x.kiste || 1) + 1) : 1; x.faellig = Z.plusTage(Z.heute(), ja ? ABSTAND[x.kiste] : 1); }, 'pruefung-still');
          AS.ton(ja ? 'erledigt' : 'klick'); pos++; karte();
        });
      }
      start();
    });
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
    if (a.dataset.p === 'karten') { kartenFenster(); return; }
    if (a.dataset.p === 'themen') return themenFenster();
    if (a.dataset.p === 'abfragen') { const l = P().themen.filter(x => x.stand !== 'ja'); return abfragen(l.sort(() => Math.random() - .5).slice(0, 3)); }
    if (a.dataset.p === 'datum') return datumFenster(a.dataset.feld);
  }
  AS.pruefungThemen = () => P().themen;
  AS.seiten.pruefung = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = m.onchange = m.onkeydown = null; }, neu: ['pruefung', 'ausbildung', 'alles'] };
})();
