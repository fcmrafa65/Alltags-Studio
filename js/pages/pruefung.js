/* Seite: Prüfungsvorbereitung
   Alle Prüfungen an einem Ort (Klausuren aus „Ausbildung“ plus Zwischen- und Abschlussprüfung) ·
   eine Themenliste: Themen der Lernfelder aus „Ausbildung“ plus eigene, mit „kann ich / unsicher / noch nicht“ ·
   Probeprüfung mit Timer (Fragen schreibt Nox, falsche Antworten landen im Fehlerheft) · Lernkarten · Nox fragt ab. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const P = () => S.d.pruefung, A = () => S.d.ausbildung || {};
  const st = { main: null, filter: 'alle' };
  const STAND = [['ja', 'kann ich', '#5FD39A'], ['unsicher', 'unsicher', '#FFD36A'], ['nein', 'noch nicht', '#FF8A8A']];
  const fd = iso => Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  const fk = iso => Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  /* Eine Themenliste: Lernfeld-Themen (aus Ausbildung) und eigene Themen */
  function alleThemen() {
    const lf = (A().lernfelder || []).flatMap(l => (l.themen || []).map(t => ({ id: t.id, name: t.name, bereich: l.name, stand: t.stand || (t.ok ? 'ja' : 'nein'), lf: l.id })));
    return lf.concat((P().themen || []).map(t => ({ ...t, stand: t.stand || 'nein' })));
  }
  function standSetzen(d, id, k) {
    const eig = (d.pruefung.themen || []).find(x => x.id === id); if (eig) { eig.stand = k; return; }
    (d.ausbildung.lernfelder || []).forEach(l => (l.themen || []).forEach(t => { if (t.id === id) { t.stand = k; t.ok = k === 'ja'; } }));
  }
  const inTagen = iso => { const n = Z.tageBis(iso); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n > 0 ? 'in ' + n + ' Tagen' : 'vorbei'; };
  const dring = iso => { const n = Z.tageBis(iso); return n <= 5 ? 'rot' : n <= 14 ? 'gelb' : ''; };
  function pruefungenListe() {
    const a = A(), h = Z.heute();
    const l = (a.pruefungen || []).filter(p => p.datum >= h).map(p => ({ id: p.id, titel: p.titel, datum: p.datum, zeit: p.zeit }));
    if (a.zwischen && a.zwischen >= h) l.push({ titel: 'Zwischenprüfung', datum: a.zwischen, feld: 'zwischen' });
    if (a.abschluss && a.abschluss >= h) l.push({ titel: 'Abschlussprüfung', datum: a.abschluss, feld: 'abschluss' });
    return l.sort((x, y) => x.datum.localeCompare(y.datum));
  }
  function countdown(titel, iso, feld) {
    if (!iso) return `<button class="pr-cd leer" data-p="datum" data-feld="${feld}"><span class="mini">${titel}</span><b>Datum eintragen</b></button>`;
    const t = Z.tageBis(iso);
    return `<button class="pr-cd" data-p="datum" data-feld="${feld}"><span class="mini">${titel}</span><b class="disp">${t > 0 ? t : t === 0 ? 'Heute' : 'vorbei'}</b>${t > 0 ? `<span class="mini">${t === 1 ? 'Tag' : 'Tage'} · ${fd(iso)}</span>` : `<span class="mini">${fd(iso)}</span>`}</button>`;
  }
  function render(art) {
    const th = alleThemen(), zahl = k => th.filter(x => x.stand === k).length, l = th.filter(x => st.filter === 'alle' || x.stand === st.filter);
    const bereiche = [...new Set(l.map(x => x.bereich || ''))], pl = pruefungenListe(), fe = (P().fehler || []).length;
    const zeile = x => `<div class="pr-z" data-bezug-ziel="thema|${x.id}"><span class="pr-n" ${x.lf ? `data-lf="1" title="Aus deinen Lernfeldern"` : `data-ed="${x.id}"`}>${AS.esc(x.name)}</span><span class="pr-seg">${STAND.map(([k, n, c]) => `<button class="${x.stand === k ? 'an' : ''}" data-stand="${x.id}|${k}" style="--c:${c}">${n}</button>`).join('')}</span><button class="rund mini-r" data-frag="${x.id}" title="Nox fragt dich dazu ab" aria-label="Abfragen">${AS.i('chat-circle-text')}</button></div>`;
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Prüfung</h1><div class="datum">${zahl('ja')} von ${th.length} Themen sicher</div>
      <div class="rechts"><button class="btn" data-p="karten">${AS.i('exam')}Lernkarten${(() => { const n = faelligeKarten().length; return n ? `<span class="kk-zahl">${n}</span>` : ''; })()}</button><button class="btn" data-p="abfragen">${AS.i('chat-circle-text')}Nox fragt ab</button><button class="btn voll" data-p="themen">${AS.i('plus')}Themen</button></div></header>
      <div class="pr ${art || ''}">
        <section class="glas wg-k pr-alle" style="--v:0"><h3>${AS.i('calendar-check')}Deine Prüfungen<button class="rund" data-p="termin-neu" title="Klausur oder Test eintragen" aria-label="Klausur eintragen">${AS.i('plus')}</button></h3>
          ${pl.slice(0, 6).map(p => `<button class="pr-pz" ${p.id ? `data-termin="${p.id}"` : `data-p="datum" data-feld="${p.feld}"`}>${AS.i(p.feld ? 'star' : 'file-text')}<span><b>${AS.esc(p.titel)}</b><span class="mini">${fd(p.datum)}${p.zeit ? ', ' + p.zeit + ' Uhr' : ''}</span></span><span class="ap-pill ${dring(p.datum)}">${inTagen(p.datum)}</span></button>`).join('') || '<p class="mini">Keine Prüfungen eingetragen.</p>'}
          ${!A().zwischen || !A().abschluss ? `<div class="pr-fehlt">${!A().zwischen ? `<button class="btn klein" data-p="datum" data-feld="zwischen">${AS.i('star')}Zwischenprüfung eintragen</button>` : ''}${!A().abschluss ? `<button class="btn klein" data-p="datum" data-feld="abschluss">${AS.i('star')}Abschlussprüfung eintragen</button>` : ''}</div>` : ''}
          <div class="pr-st"><span class="mini">Dein Stand</span><div class="pr-bar">${STAND.map(([k, , c]) => th.length && zahl(k) ? `<i style="flex:${zahl(k)};background:${c}" title="${zahl(k)}"></i>` : '').join('') || '<i style="flex:1;background:rgba(255,255,255,.08)"></i>'}</div>
            <div class="pr-leg">${STAND.map(([k, n, c]) => `<span><i style="background:${c}"></i>${zahl(k)} ${n}</span>`).join('')}</div></div></section>
        <div class="pr-ueben" style="--v:1">
          <button class="glas pr-kachel" data-p="probe"><span class="pr-ki">${AS.i('clipboard-text')}</span><b>Probeprüfung</b><span class="mini">10 Fragen mit Timer, aus deinen unsicheren Themen</span></button>
          <button class="glas pr-kachel" data-p="fehler" ${fe ? '' : 'disabled'}><span class="pr-ki rot">${AS.i('warning')}</span><b>Fehlerheft${fe ? ` <span class="kk-zahl">${fe}</span>` : ''}</b><span class="mini">${fe ? 'Nur deine Fehler noch einmal üben' : 'Falsche Antworten landen hier'}</span></button>
        </div>
        <section class="glas wg-k pr-th" style="--v:2"><h3>${AS.i('list-checks')}Themen<div class="umsch glas pr-f">${[['alle', 'Alle'], ['unsicher', 'Unsicher'], ['nein', 'Noch nicht']].map(([k, n]) => `<button class="${st.filter === k ? 'an' : ''}" data-f="${k}">${n}</button>`).join('')}</div></h3>
          <p class="mini pr-hin">Gleiche Liste wie unter Ausbildung, Berufsschule, Lernfelder. „Kann ich“ hakt das Thema dort ab.</p>
          ${th.length ? bereiche.map(b => `${b ? `<div class="pr-ber mini">${AS.esc(b)}</div>` : ''}${l.filter(x => (x.bereich || '') === b).map(zeile).join('')}`).join('')
            : `<p class="mini">Trag die Themen ein, die in deiner Prüfung drankommen, zum Beispiel aus dem Prüfungskatalog oder von deinen Lehrkräften. Themen aus deinen Lernfeldern erscheinen hier automatisch.</p><button class="addc2" data-p="themen">${AS.i('plus')}Themen eintragen</button>`}</section>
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
    const themaName = id => (alleThemen().find(t => t.id === id) || {}).name || '';
    AS.fenster(`<div class="kk"><h2 class="disp">Lernkarten</h2><div id="kk-inhalt"></div></div>`, (el, zu) => {
      const box = AS.$('#kk-inhalt', el);
      let stapel = [], pos = 0, offen = false, richtig = 0;
      const unsicher = () => alleThemen().filter(t => t.stand !== 'ja');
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
  /* ---------- Probeprüfung und Fehlerheft ---------- */
  async function fragenErstellen(themen) {
    const auftrag = `Erstelle 10 Prüfungsfragen zum Üben für Auszubildende zum Verwaltungsfachangestellten (Sachsen-Anhalt). Themen: ${themen.map(t => t.name + (t.bereich ? ' (' + t.bereich + ')' : '')).join('; ')}.
Jede Frage mit genau 3 Antworten, davon genau eine richtig. Kurze, eindeutige Fragen in einfacher Sprache. Fristen und Paragrafen nur, wenn du dir sicher bist; sonst lieber nach Begriffen und Abläufen fragen.
Antworte nur mit JSON: {"fragen":[{"thema":"<Themenname genau wie oben>","frage":"…","antworten":["…","…","…"],"richtig":0,"erklaerung":"ein kurzer Satz, höchstens 20 Wörter"}]}`;
    const text = await AS.kiSchreiben(auftrag, 4500);
    let l = []; try { l = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).fragen || []; } catch (e) { throw new Error('Die Antwort war unvollständig. Versuch es bitte noch einmal.'); }
    l = l.filter(f => f && f.frage && Array.isArray(f.antworten) && f.antworten.length >= 2 && f.richtig >= 0 && f.richtig < f.antworten.length).slice(0, 10)
      .map(f => { const t = themen.find(x => x.name.toLowerCase() === String(f.thema || '').toLowerCase()) || themen[0]; return { id: S.id(), thema: t.id, frage: String(f.frage).slice(0, 300), antworten: f.antworten.slice(0, 4).map(x => String(x).slice(0, 160)), richtig: +f.richtig, erklaerung: String(f.erklaerung || '').slice(0, 300) }; });
    if (!l.length) throw new Error('Es kamen keine Fragen zurück. Versuch es bitte noch einmal.');
    return l;
  }
  function probeFenster(nurFehler) {
    AS.fenster(`<div class="pp"><h2 class="disp">${nurFehler ? 'Fehlerheft' : 'Probeprüfung'}</h2><div id="pp-in"></div></div>`, (el, zu) => {
      const box = AS.$('#pp-in', el); let fragen = [], pos = 0, punkte = 0, gewertet = 0, uhr = null, rest = 0, gewaehlt = false, letzteOk = false;
      const stop = () => { if (uhr) clearInterval(uhr); uhr = null; };
      function start() {
        const u = alleThemen().filter(t => t.stand !== 'ja');
        if (nurFehler) { fragen = (P().fehler || []).slice().sort(() => Math.random() - .5).slice(0, 10); if (!fragen.length) { box.innerHTML = '<p class="mini">Keine Fehler mehr. Stark!</p>'; return; } los(); return; }
        box.innerHTML = `<p class="mini">Nox schreibt 10 Fragen zu ${u.length ? 'deinen unsicheren Themen' : 'deinen Themen'}. Du hast 15 Minuten. Falsche Antworten setzen das Thema auf „unsicher“ und kommen ins Fehlerheft.</p>
          <p class="mini">Fragen von Nox können Fehler enthalten. Stimmt eine nicht, tipp auf „Stimmt nicht“, dann zählt sie nicht. Im Zweifel gilt, was im Unterricht und in deinen Unterlagen steht. Kostet etwas Guthaben.</p>
          <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="pp-los" ${alleThemen().length ? '' : 'disabled'}>${AS.i('sparkle')}${alleThemen().length ? 'Fragen erstellen' : 'Erst Themen eintragen'}</button></div>`;
        const b = AS.$('#pp-los', box); if (b) b.onclick = () => {
          const ziel = (u.length ? u : alleThemen()).sort(() => Math.random() - .5).slice(0, 6); b.disabled = true; b.innerHTML = AS.i('sparkle') + 'Nox schreibt …';
          fragenErstellen(ziel).then(l => { fragen = l; AS.ton('klick'); los(); }).catch(x => { AS.ton('fehler'); AS.hinweis(x.message); start(); });
        };
      }
      function los() { pos = 0; punkte = 0; gewertet = 0; rest = nurFehler ? 0 : 15 * 60; stop(); if (rest) uhr = setInterval(() => { if (!el.isConnected) { stop(); return; } rest--; const z = AS.$('#pp-uhr', box); if (z) z.textContent = Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0'); if (rest <= 0) { stop(); ende(true); } }, 1000); frage(); }
      function frage() {
        if (pos >= fragen.length) { stop(); ende(false); return; }
        const f = fragen[pos]; gewaehlt = false;
        box.innerHTML = `<div class="kk-oben mini"><span>${AS.esc((alleThemen().find(t => t.id === f.thema) || {}).name || '')}</span><span>${pos + 1} / ${fragen.length}${rest ? ` · ${AS.i('timer')}<b id="pp-uhr">${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}</b>` : ''}</span></div>
          <p class="pp-frage">${AS.esc(f.frage)}</p><div class="pp-opt">${f.antworten.map((x, i) => `<button class="btn" data-pa="${i}">${AS.esc(x)}</button>`).join('')}</div>
          <p class="mini pp-erk" id="pp-erk"></p>
          <div class="fuss"><button class="btn" id="pp-falsch" title="Die Frage ist falsch oder unklar">${AS.i('flag')}Stimmt nicht</button><span class="platz"></span><button class="btn voll" id="pp-weiter" disabled>Weiter</button></div>`;
        AS.$$('[data-pa]', box).forEach(b => b.onclick = () => {
          if (gewaehlt) return; gewaehlt = true; const i = +b.dataset.pa, ok = i === f.richtig; letzteOk = ok; gewertet++; if (ok) punkte++;
          AS.$$('[data-pa]', box).forEach(x => { if (+x.dataset.pa === f.richtig) x.classList.add('pp-r'); });
          if (!ok) b.classList.add('pp-f');
          AS.$('#pp-erk', box).textContent = f.erklaerung || '';
          S.aendern(d => {
            d.pruefung.fehler = d.pruefung.fehler || [];
            if (ok && nurFehler) d.pruefung.fehler = d.pruefung.fehler.filter(x => x.id !== f.id);
            if (!ok) { if (!d.pruefung.fehler.some(x => x.id === f.id)) d.pruefung.fehler.push({ ...f, datum: Z.heute() }); const t = alleThemen().find(x => x.id === f.thema); if (t && t.stand === 'ja') standSetzen(d, f.thema, 'unsicher'); }
          }, 'pruefung-still');
          AS.ton(ok ? 'erledigt' : 'fehler'); AS.$('#pp-weiter', box).disabled = false;
        });
        AS.$('#pp-weiter', box).onclick = () => { pos++; frage(); };
        AS.$('#pp-falsch', box).onclick = () => {
          if (gewaehlt) { gewertet--; if (letzteOk) punkte--; }
          S.aendern(d => { d.pruefung.fehler = (d.pruefung.fehler || []).filter(x => x.id !== f.id); }, 'pruefung-still');
          AS.hinweis('Frage entfernt, sie zählt nicht'); pos++; frage();
        };
      }
      function ende(zeit) {
        box.innerHTML = `<div class="kk-ende"><b class="disp">${punkte} von ${gewertet}</b><p class="mini">${zeit ? 'Die Zeit ist um. ' : ''}${gewertet && punkte / gewertet >= .8 ? 'Richtig gut.' : 'Deine Fehler stehen im Fehlerheft.'}</p></div><div class="fuss"><span class="platz"></span><button class="btn voll" data-zu>Fertig</button></div>`;
        neu();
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
    const sd = t.closest('[data-stand]'); if (sd) { const [id, k] = sd.dataset.stand.split('|'); S.aendern(d => standSetzen(d, id, k), 'pruefung-still'); AS.ton(k === 'ja' ? 'erledigt' : 'klick'); neu(); return; }
    const f = t.closest('[data-f]'); if (f) { st.filter = f.dataset.f; AS.ton('klick'); neu(); return; }
    const fr = t.closest('[data-frag]'); if (fr) return abfragen(alleThemen().filter(x => x.id === fr.dataset.frag));
    const lf = t.closest('[data-lf]'); if (lf) { AS.hinweis('Dieses Thema gehört zu deinen Lernfeldern. Umbenennen kannst du es unter Ausbildung, Berufsschule.'); return; }
    const tm = t.closest('[data-termin]'); if (tm) { AS.ausbildungTermin && AS.ausbildungTermin(tm.dataset.termin, neu); return; }
    const ed = t.closest('[data-ed]'); if (ed) return themaFenster(ed.dataset.ed);
    const a = t.closest('[data-p]'); if (!a) return;
    if (a.dataset.p === 'karten') { kartenFenster(); return; }
    if (a.dataset.p === 'themen') return themenFenster();
    if (a.dataset.p === 'probe') return probeFenster(false);
    if (a.dataset.p === 'fehler') return probeFenster(true);
    if (a.dataset.p === 'termin-neu') { AS.ausbildungTermin && AS.ausbildungTermin(null, neu); return; }
    if (a.dataset.p === 'abfragen') { const l = alleThemen().filter(x => x.stand !== 'ja'); return abfragen(l.sort(() => Math.random() - .5).slice(0, 3)); }
    if (a.dataset.p === 'datum') return datumFenster(a.dataset.feld);
  }
  AS.pruefungThemen = alleThemen;
  AS.seiten.pruefung = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = m.onchange = m.onkeydown = null; }, neu: ['pruefung', 'ausbildung', 'alles'] };
})();
