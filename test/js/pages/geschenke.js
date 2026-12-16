/* Seite: Geschenkideen
   Anlässe (Geburtstage, Weihnachten …) mit Gesamtbudget und Budget pro Person ·
   Personen kommen aus den Geburtstagen, weitere lassen sich dazu anlegen ·
   Ideen mit Bild, Link, Preis und Status (Idee, gekauft, verpackt, verschenkt).
   Gekauft zieht vom Budget ab, zurück auf „Idee“ oder Löschen gibt es wieder frei.
   Die Ideen einer Geburtstags-Person sind dieselben wie im Geburtstags-Fenster. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const WEICH = 'cubic-bezier(.22,1,.36,1)';
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const D = () => S.d.geschenke;
  const st = { main: null, person: null };
  const STATUS = [['idee', 'Idee', 'lightbulb', '#9aa3b5'], ['gekauft', 'Gekauft', 'shopping-cart', '#3B8CFF'], ['verpackt', 'Verpackt', 'gift', '#B57BFF'], ['verschenkt', 'Verschenkt', 'heart', '#5FD39A']];
  const STAT = Object.fromEntries(STATUS.map(s => [s[0], s]));
  const FARBEN = ['#FF9B6A', '#3B8CFF', '#5FD39A', '#FF6FB0', '#B57BFF', '#4FD1E8', '#FFD36A'];
  const euro = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: (+n % 1) ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
  const zahl = v => { const n = parseFloat(String(v || '').replace(/[^\d,.-]/g, '').replace(',', '.')); return isFinite(n) ? Math.max(0, Math.round(n * 100) / 100) : 0; };
  const kuerzel = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const domain = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const linkOk = u => /^https?:\/\//i.test(String(u || '').trim());

  /* ---------- Daten ---------- */
  // Status leitet sich zur Not aus „besorgt“ ab (so bleibt das Geburtstags-Fenster kompatibel)
  const statusVon = x => x.status && ((x.status === 'idee') === !x.besorgt) ? x.status : (x.besorgt ? 'gekauft' : 'idee');
  function personen() {
    const geb = S.d.geburtstage.filter(g => g.beziehung !== 'Ich').map(g => ({ id: g.id, name: g.name, quelle: 'geb', g, farbe: FARBEN[(g.name || '').length % FARBEN.length] }));
    const extra = (D().personen || []).map(p => ({ id: p.id, name: p.name, quelle: 'extra', farbe: FARBEN[(p.name || '').length % FARBEN.length] }));
    return geb.concat(extra);
  }
  const person = id => personen().find(p => p.id === id);
  function ideenListe(d, pid) {
    const g = d.geburtstage.find(x => x.id === pid); if (g) return (g.geschenke = g.geschenke || []);
    const p = (d.geschenke.personen || []).find(x => x.id === pid); return p ? (p.geschenke = p.geschenke || []) : null;
  }
  const ideenVon = pid => (ideenListe(S.d, pid) || []);
  const anlassVon = x => x.anlass || 'geb';
  const anlaesse = () => D().anlaesse;
  const aktiv = () => anlaesse().find(a => a.id === D().aktiv) || anlaesse()[0];
  function imAnlass(a) {
    const alle = personen();
    if (a.typ === 'geb') return alle.filter(p => p.quelle === 'geb' || ideenVon(p.id).some(x => anlassVon(x) === a.id)).sort((x, y) => (x.g ? AS.naechsterGeburtstag(x.g).tage : 999) - (y.g ? AS.naechsterGeburtstag(y.g).tage : 999));
    const ids = new Set(a.personen || []); alle.forEach(p => { if (ideenVon(p.id).some(x => anlassVon(x) === a.id)) ids.add(p.id); });
    return alle.filter(p => ids.has(p.id));
  }
  const ideen = (a, pid) => ideenVon(pid).filter(x => anlassVon(x) === a.id);
  const budgetVon = (a, pid) => (a.budgets || {})[pid] != null ? +a.budgets[pid] : (+a.standard || 0);
  const eigenesBudget = (a, pid) => (a.budgets || {})[pid] != null;
  const ausgegeben = (a, pid) => ideen(a, pid).filter(x => statusVon(x) !== 'idee').reduce((s, x) => s + (+x.preis || 0), 0);
  const geplant = (a, pid) => ideen(a, pid).filter(x => statusVon(x) === 'idee').reduce((s, x) => s + (+x.preis || 0), 0);
  function summe(a) {
    const ps = imAnlass(a), verteilt = ps.reduce((s, p) => s + budgetVon(a, p.id), 0), aus = ps.reduce((s, p) => s + ausgegeben(a, p.id), 0);
    return { ps, verteilt, aus, frei: (+a.budget || 0) - verteilt, rest: (+a.budget || 0) - aus };
  }

  /* ---------- Bausteine ---------- */
  function balken(teil, ganz, farbe) {
    const p = ganz > 0 ? Math.min(100, teil / ganz * 100) : 0, ueber = ganz > 0 && teil > ganz;
    return `<div class="gs-bar ${ueber ? 'ueber' : ''}"><i style="--w:${p}%;--c:${farbe || 'var(--akzent)'}"></i></div>`;
  }
  function kopf() {
    return `<header class="kopf"><h1 class="disp" id="kopf-titel">Geschenkideen</h1><div class="datum">${Z.lang()}</div>
      <div class="rechts"><button class="btn" data-x="person-neu">${AS.i('user-plus')}Person</button><button class="btn" data-x="anlass-neu">${AS.i('plus')}Anlass</button></div></header>`;
  }
  function anlassLeiste() {
    const a = aktiv(), dez = Z.heute().slice(5, 7) === '12' || Z.heute().slice(5, 7) === '11', jahr = Z.heute().slice(0, 4);
    const vorschlag = dez && !anlaesse().some(x => /weihnacht/i.test(x.name) && (x.datum || '').startsWith(jahr)) ? `<button class="chip gs-vorschlag" data-x="weihnachten">${AS.i('sparkle')}Weihnachten ${jahr} anlegen</button>` : '';
    return `<div class="chips gs-anl">${anlaesse().map(x => `<button class="chip ${x.id === a.id ? 'an' : ''}" data-anlass="${x.id}" style="--k:${x.farbe || '#FF9B6A'}">${AS.i(x.typ === 'geb' ? 'cake' : 'gift')}${AS.esc(x.name)}</button>`).join('')}${vorschlag}</div>`;
  }
  function budgetKarte(a) {
    const s = summe(a), hatGesamt = +a.budget > 0;
    return `<section class="glas wg-k gs-budget" style="--v:0"><h3>${AS.i('chart-bar')}${AS.esc(a.name)}${a.datum ? `<span class="mini">${Z.kurz(a.datum)} · ${Z.tageBis(a.datum) >= 0 ? 'in ' + Z.tageBis(a.datum) + ' Tagen' : 'vorbei'}</span>` : a.typ === 'geb' ? '<span class="mini">Budget gilt pro Geburtstag</span>' : ''}<button class="btn klein" data-x="anlass-bearb">${AS.i('pencil-simple')}Budget</button></h3>
      <div class="gs-zahlen">
        ${hatGesamt ? `<div><span class="mini">Gesamtbudget</span><b class="disp">${euro(a.budget)}</b></div><div><span class="mini">verteilt</span><b class="disp">${euro(s.verteilt)}</b></div><div class="${s.frei < 0 ? 'rot' : ''}"><span class="mini">${s.frei < 0 ? 'zu viel verteilt' : 'noch frei'}</span><b class="disp">${euro(Math.abs(s.frei))}</b></div>` : `<div><span class="mini">Standard pro Person</span><b class="disp">${+a.standard ? euro(a.standard) : '–'}</b></div>`}
        <div><span class="mini">ausgegeben</span><b class="disp">${euro(s.aus)}</b></div></div>
      ${hatGesamt ? balken(s.aus, +a.budget, '#5FD39A') + `<span class="mini">${euro(s.aus)} von ${euro(a.budget)} ausgegeben · ${euro(Math.max(0, s.rest))} übrig</span>` : `<span class="mini">${+a.standard ? 'Jede Person bekommt ' + euro(a.standard) + ', einzeln änderbar.' : 'Leg ein Gesamtbudget oder einen Betrag pro Person fest.'}</span>`}</section>`;
  }
  function personChip(a, p) {
    const b = budgetVon(a, p.id), u = b - ausgegeben(a, p.id), n = ideen(a, p.id).length;
    const info = b > 0 ? (u < 0 ? euro(-u) + ' drüber' : euro(u) + ' übrig') : n ? n + (n === 1 ? ' Idee' : ' Ideen') : 'noch nichts';
    const bald = p.g ? AS.naechsterGeburtstag(p.g) : null;
    return `<button class="gs-p ${p.id === st.person ? 'an' : ''} ${b > 0 && u < 0 ? 'drueber' : ''}" data-person="${p.id}" style="--c:${p.farbe}"><span class="gs-av">${AS.esc(kuerzel(p.name))}</span><span class="gs-pt"><b>${AS.esc(p.name)}</b><span class="mini">${info}${a.typ === 'geb' && bald ? ' · ' + (bald.tage === 0 ? 'heute' : 'in ' + bald.tage + ' T.') : ''}</span></span></button>`;
  }
  function ideeKarte(x, i) {
    const s = STAT[statusVon(x)], bild = x.bild && AS.dateien ? AS.dateien.bild(x.bild) : null;
    return `<div class="gs-i st-${s[0]}" style="--v:${i};--s:${s[3]}" data-idee="${x.id}">
      <button class="gs-bild ${bild ? '' : 'leer'}" data-x="bild" data-id="${x.id}" title="${bild ? 'Bild ändern' : 'Bild hinzufügen'}">${bild ? `<img src="${bild}" alt="">` : AS.i('image')}</button>
      <div class="gs-it"><b>${AS.esc(x.text || 'Idee')}</b><span class="mini">${x.preis ? euro(x.preis) : 'ohne Preis'}${linkOk(x.link) ? ` · <a href="${AS.esc(x.link)}" target="_blank" rel="noopener noreferrer">${AS.i('link-simple')}${AS.esc(domain(x.link))}</a>` : ''}${x.notiz ? ' · ' + AS.esc(x.notiz.slice(0, 40)) : ''}</span></div>
      <button class="gs-st" data-x="status" data-id="${x.id}" title="Status weiterschalten">${AS.i(s[2])}<span>${s[1]}</span></button>
      <button class="rund mini-r" data-x="idee-bearb" data-id="${x.id}" aria-label="Bearbeiten">${AS.i('dots-three')}</button></div>`;
  }
  function personPanel(a) {
    const p = person(st.person); if (!p) return `<section class="glas wg-k gs-leer"><p class="mini">Wähl oben eine Person aus oder leg eine an.</p></section>`;
    const b = budgetVon(a, p.id), aus = ausgegeben(a, p.id), gep = geplant(a, p.id), l = ideen(a, p.id).sort((x, y) => STATUS.findIndex(s => s[0] === statusVon(x)) - STATUS.findIndex(s => s[0] === statusVon(y)));
    const bald = p.g ? AS.naechsterGeburtstag(p.g) : null;
    return `<section class="glas wg-k gs-panel" style="--c:${p.farbe};--v:2">
      <div class="gs-pk"><span class="gs-av gross">${AS.esc(kuerzel(p.name))}</span><div><h2 class="disp">${AS.esc(p.name)}</h2><span class="mini">${p.g ? `Geburtstag ${+p.g.tag.slice(3)}.${+p.g.tag.slice(0, 2)}. · ${bald.tage === 0 ? 'heute' : 'in ' + bald.tage + ' Tagen'} · <a href="#/geburtstage" data-x="zu-geb">aus Geburtstage</a>` : 'eigene Person'}</span></div>
        <button class="btn klein" data-x="budget-person">${AS.i('pencil-simple')}${b > 0 ? euro(b) : 'Budget'}${eigenesBudget(a, p.id) ? '' : b > 0 ? ' · Standard' : ''}</button></div>
      ${b > 0 ? `${balken(aus, b, p.farbe)}<div class="gs-pz"><span>${euro(aus)} ausgegeben</span><span class="${b - aus < 0 ? 'rot' : ''}">${b - aus < 0 ? euro(aus - b) + ' über Budget' : euro(b - aus) + ' übrig'}</span>${gep ? `<span class="mini">${euro(gep)} als Ideen geplant${gep > b - aus ? ' · passt nicht alles rein' : ''}</span>` : ''}</div>` : ''}
      <div class="gs-liste">${l.map(ideeKarte).join('') || `<p class="mini" style="margin:8px 2px">Noch keine Ideen für ${AS.esc(p.name)}${a.typ === 'geb' ? '' : ' zu „' + AS.esc(a.name) + '“'}.</p>`}</div>
      <div class="gs-neu"><input id="gs-titel" placeholder="Neue Idee, z. B. Duftkerzen-Set" maxlength="80" autocomplete="off"><input id="gs-preis" placeholder="Preis" inputmode="decimal" maxlength="9"><input id="gs-link" placeholder="Link (optional)" inputmode="url" maxlength="400"><button class="btn voll" data-x="idee-neu">${AS.i('plus')}Hinzufügen</button></div>
      ${p.quelle === 'extra' ? `<button class="addc2" data-x="person-weg">${AS.i('trash')}${AS.esc(p.name)} entfernen</button>` : ''}</section>`;
  }

  /* ---------- Zeichnen ---------- */
  function render(art) {
    const a = aktiv(), ps = imAnlass(a);
    if (!st.person || !ps.some(p => p.id === st.person)) st.person = (ps[0] || {}).id || null;
    if (AS.geschenkePerson) { if (ps.some(p => p.id === AS.geschenkePerson)) st.person = AS.geschenkePerson; AS.geschenkePerson = null; }
    st.main.innerHTML = kopf() + `<div class="gs ${art || ''}">${anlassLeiste()}${budgetKarte(a)}
      <section class="glas wg-k gs-pers" style="--v:1"><h3>${AS.i('users')}Für wen?<span class="mini">${ps.length} ${ps.length === 1 ? 'Person' : 'Personen'}</span>${a.typ !== 'geb' ? `<button class="btn klein" data-x="person-dazu">${AS.i('plus')}Person</button>` : ''}</h3>
        <div class="gs-pl">${ps.map(p => personChip(a, p)).join('') || `<p class="mini">${a.typ === 'geb' ? 'Trag zuerst Geburtstage ein oder leg eine Person an.' : 'Noch niemand in diesem Anlass. Füg Personen hinzu.'}</p>`}</div></section>
      ${personPanel(a)}</div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }

  /* ---------- Aktionen ---------- */
  function aendernIdee(pid, id, fn, b = 'geschenke') { S.aendern(d => { const l = ideenListe(d, pid); const x = l && l.find(y => y.id === id); if (x) fn(x, l); }, b); }
  function statusSetzen(x, s) { if (s !== 'idee' && (x.status || 'idee') === 'idee') x.gekauftAm = Z.heute(); if (s === 'idee') delete x.gekauftAm; x.status = s; x.besorgt = s !== 'idee'; }
  function ideeNeu() {
    const t = AS.$('#gs-titel', st.main), titel = t.value.trim(); if (!titel) { AS.ton('fehler'); t.focus(); return; }
    const preis = zahl(AS.$('#gs-preis', st.main).value), link = AS.$('#gs-link', st.main).value.trim(), a = aktiv(), pid = st.person;
    S.aendern(d => { const l = ideenListe(d, pid); if (l) l.push({ id: S.id(), text: titel.slice(0, 80), preis, link: linkOk(link) ? link : '', status: 'idee', besorgt: false, anlass: a.id }); }, 'geschenke');
    AS.ton('erledigt'); neu();
    const z = AS.$('.gs-liste .gs-i:last-child', st.main); if (z && tempo() === 1) z.animate([{ opacity: 0, transform: 'translateY(-8px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: WEICH });
    const f = AS.$('#gs-titel', st.main); if (f && AS.geraet() !== 'handy') f.focus();
  }
  function statusWeiter(id) {
    const pid = st.person, x = ideenVon(pid).find(y => y.id === id); if (!x) return;
    const i = STATUS.findIndex(s => s[0] === statusVon(x)), n = STATUS[(i + 1) % STATUS.length][0];
    const a = aktiv(), vorher = budgetVon(a, pid) - ausgegeben(a, pid);
    aendernIdee(pid, id, y => statusSetzen(y, n));
    AS.ton(n === 'idee' ? 'klick' : 'erledigt'); neu();
    const nach = budgetVon(a, pid) - ausgegeben(a, pid);
    if (budgetVon(a, pid) > 0 && nach !== vorher) AS.hinweis(nach < vorher ? `${euro(vorher - nach)} vom Budget abgezogen` : `${euro(nach - vorher)} wieder frei`);
    const k = AS.$(`[data-idee="${id}"] .gs-st`, st.main); if (k && tempo() === 1) k.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.34,1.32,.64,1)' });
  }
  async function bildWaehlen(id) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const url = AS.kiBild ? await AS.kiBild.verkleinern(f, 900) : null; if (!url) return;
        const did = S.id(); AS.dateien.setzen(did, url);
        aendernIdee(st.person, id, x => { if (x.bild) AS.dateien.loeschen(x.bild); x.bild = did; });
        AS.ton('erledigt'); neu();
      } catch (e) { AS.hinweis('Das Bild konnte ich nicht lesen.'); }
    };
    inp.click();
  }
  function ideeFenster(id) {
    const pid = st.person, alt = ideenVon(pid).find(y => y.id === id); if (!alt) return;
    const x = JSON.parse(JSON.stringify(alt)); x.status = statusVon(x);
    const ps = personen();
    AS.fenster(`<h2 class="disp">Idee</h2>
      <div class="feld"><label>Was?</label><input id="gi-t" value="${AS.esc(x.text || '')}" maxlength="80"></div>
      <div class="zeile"><div class="feld"><label>Preis in €</label><input id="gi-p" data-betrag value="${x.preis ? String(x.preis).replace('.', ',') : ''}" inputmode="decimal" maxlength="9"></div><div class="feld"><label>Für</label><select id="gi-pers">${ps.map(p => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${AS.esc(p.name)}</option>`).join('')}</select></div></div>
      <div class="feld"><label>Link</label><input id="gi-l" value="${AS.esc(x.link || '')}" placeholder="https://…" inputmode="url" maxlength="400"></div>
      <div class="feld"><label>Anlass</label><div class="chips">${anlaesse().map(a => `<button class="chip ${anlassVon(x) === a.id ? 'an' : ''}" data-anl="${a.id}" style="--k:${a.farbe || '#FF9B6A'}">${AS.esc(a.name)}</button>`).join('')}</div></div>
      <div class="feld"><label>Status</label><div class="chips">${STATUS.map(s => `<button class="chip ${x.status === s[0] ? 'an' : ''}" data-stat="${s[0]}" style="--k:${s[3]}">${AS.i(s[2])}${s[1]}</button>`).join('')}</div></div>
      <div class="feld"><label>Notiz</label><input id="gi-n" value="${AS.esc(x.notiz || '')}" placeholder="Größe, Farbe, wo gesehen …" maxlength="140"></div>
      <div class="fuss"><button class="btn rot" id="gi-weg">${AS.i('trash')}</button>${x.bild ? `<button class="btn" id="gi-bweg">${AS.i('image')}Bild entfernen</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gi-ok">${AS.i('check')}Fertig</button></div>`,
      (el, zu) => {
        el.style.width = 'min(560px,100%)';
        el.onclick = e => {
          const an = e.target.closest('[data-anl]'); if (an) { x.anlass = an.dataset.anl; AS.$$('[data-anl]', el).forEach(b => b.classList.toggle('an', b === an)); AS.ton('klick'); }
          const s = e.target.closest('[data-stat]'); if (s) { x.status = s.dataset.stat; AS.$$('[data-stat]', el).forEach(b => b.classList.toggle('an', b === s)); AS.ton('klick'); }
        };
        AS.$('#gi-ok', el).onclick = () => {
          const t = AS.$('#gi-t', el).value.trim(); if (!t) { AS.ton('fehler'); return; }
          const neuP = AS.$('#gi-pers', el).value, l = AS.$('#gi-l', el).value.trim();
          const fertig = Object.assign({}, alt, { text: t, preis: zahl(AS.$('#gi-p', el).value), link: linkOk(l) ? l : '', notiz: AS.$('#gi-n', el).value.trim(), anlass: x.anlass || anlassVon(alt) });
          statusSetzen(fertig, x.status);
          S.aendern(d => { const von = ideenListe(d, pid), nach = ideenListe(d, neuP); const i = von.findIndex(y => y.id === id); if (i < 0) return; if (neuP === pid) von[i] = fertig; else { von.splice(i, 1); nach.push(fertig); } }, 'geschenke');
          AS.ton('erledigt'); zu(); neu();
        };
        AS.$('#gi-weg', el).onclick = () => { zu(); AS.mitUndo(`Idee gelöscht: ${alt.text}`, () => S.aendern(d => { const l = ideenListe(d, pid); const i = l.findIndex(y => y.id === id); if (i >= 0) l.splice(i, 1); }, 'geschenke'), neu); neu(); };
        const bw = AS.$('#gi-bweg', el); if (bw) bw.onclick = () => { AS.dateien.loeschen(alt.bild); aendernIdee(pid, id, y => { delete y.bild; }); zu(); neu(); };
      });
  }
  function anlassFenster(id) {
    const alt = id ? anlaesse().find(a => a.id === id) : null, a = alt ? JSON.parse(JSON.stringify(alt)) : { id: S.id(), name: '', typ: 'eigen', datum: '', budget: 0, standard: 0, budgets: {}, personen: [], farbe: FARBEN[anlaesse().length % FARBEN.length] };
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(a.name) : 'Neuer Anlass'}</h2>
      ${a.typ === 'geb' ? '' : `<div class="zeile"><div class="feld"><label>Name</label><input id="ga-n" value="${AS.esc(a.name)}" placeholder="z. B. Weihnachten ${Z.heute().slice(0, 4)}" maxlength="40"></div><div class="feld" style="flex:.7"><label>Datum</label><input id="ga-d" type="date" value="${a.datum || ''}"></div></div>`}
      <div class="zeile"><div class="feld"><label>${a.typ === 'geb' ? 'Gesamtbudget im Jahr (optional)' : 'Gesamtbudget (optional)'}</label><input id="ga-b" data-betrag data-schritt="10" value="${+a.budget ? String(a.budget).replace('.', ',') : ''}" placeholder="z. B. 300" inputmode="decimal" maxlength="9"></div>
        <div class="feld"><label>Standard pro Person</label><input id="ga-s" data-betrag value="${+a.standard ? String(a.standard).replace('.', ',') : ''}" placeholder="z. B. 50" inputmode="decimal" maxlength="9"></div></div>
      <p class="mini">Das Gesamtbudget wird auf die Personen verteilt. Wer kein eigenes Budget hat, bekommt den Standard. Gekaufte Geschenke ziehen automatisch ab.</p>
      <div class="fuss">${alt && a.typ !== 'geb' ? `<button class="btn rot" id="ga-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="ga-ok">${AS.i('check')}${alt ? 'Fertig' : 'Anlegen'}</button></div>`,
      (el, zu) => {
        AS.$('#ga-ok', el).onclick = () => {
          if (a.typ !== 'geb') { a.name = AS.$('#ga-n', el).value.trim(); a.datum = AS.$('#ga-d', el).value; if (!a.name) { AS.ton('fehler'); AS.$('#ga-n', el).focus(); return; } }
          a.budget = zahl(AS.$('#ga-b', el).value); a.standard = zahl(AS.$('#ga-s', el).value);
          S.aendern(d => { const l = d.geschenke.anlaesse, i = l.findIndex(x => x.id === a.id); if (i >= 0) l[i] = a; else l.push(a); d.geschenke.aktiv = a.id; }, 'geschenke');
          AS.ton('erledigt'); zu(); render('auf');
        };
        const w = AS.$('#ga-weg', el); if (w) w.onclick = () => { zu(); AS.fragen('Anlass löschen?', `„${AS.esc(a.name)}“ wird gelöscht. Die Ideen bleiben erhalten und wandern zu „Geburtstage“.`, 'Löschen', () => { S.aendern(d => { d.geschenke.anlaesse = d.geschenke.anlaesse.filter(x => x.id !== a.id); d.geschenke.aktiv = 'geb'; d.geburtstage.forEach(g => (g.geschenke || []).forEach(x => { if (x.anlass === a.id) x.anlass = 'geb'; })); (d.geschenke.personen || []).forEach(p => (p.geschenke || []).forEach(x => { if (x.anlass === a.id) x.anlass = 'geb'; })); }, 'geschenke'); render('auf'); }); };
      });
  }
  function budgetPersonFenster() {
    const a = aktiv(), p = person(st.person); if (!p) return;
    AS.fenster(`<h2 class="disp">Budget für ${AS.esc(p.name)}</h2><p class="mini" style="margin-top:-4px">${AS.esc(a.name)}${+a.standard ? ' · Standard ' + euro(a.standard) : ''}</p>
      <div class="feld"><label>Eigenes Budget in €</label><input id="gb-b" data-betrag value="${eigenesBudget(a, p.id) ? String(budgetVon(a, p.id)).replace('.', ',') : ''}" placeholder="${+a.standard ? 'leer = Standard ' + euro(a.standard) : 'z. B. 40'}" inputmode="decimal" maxlength="9"></div>
      <div class="chips">${[20, 30, 50, 80, 100].map(v => `<button class="chip" data-b="${v}">${v} €</button>`).join('')}</div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gb-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.onclick = e => { const b = e.target.closest('[data-b]'); if (b) { AS.$('#gb-b', el).value = b.dataset.b; AS.ton('klick'); } };
        AS.$('#gb-ok', el).onclick = () => {
          const v = AS.$('#gb-b', el).value.trim();
          S.aendern(d => { const x = d.geschenke.anlaesse.find(y => y.id === a.id); x.budgets = x.budgets || {}; if (v === '') delete x.budgets[p.id]; else x.budgets[p.id] = zahl(v); if (x.typ !== 'geb') { x.personen = x.personen || []; if (!x.personen.includes(p.id)) x.personen.push(p.id); } }, 'geschenke');
          AS.ton('erledigt'); zu(); neu();
          const s = summe(aktiv()); if (+aktiv().budget > 0 && s.frei < 0) AS.hinweis(`Achtung: ${euro(-s.frei)} mehr verteilt als im Gesamtbudget.`);
        };
      });
  }
  function personNeuFenster(nurDazu) {
    const a = aktiv(), schon = new Set(imAnlass(a).map(p => p.id)), frei = personen().filter(p => !schon.has(p.id));
    AS.fenster(`<h2 class="disp">${nurDazu ? 'Person hinzufügen' : 'Neue Person'}</h2>
      ${nurDazu && frei.length ? `<div class="feld"><label>Aus deinen Personen</label><div class="chips">${frei.map(p => `<button class="chip" data-pw="${p.id}">${AS.esc(p.name)}</button>`).join('')}</div></div>` : ''}
      <div class="feld"><label>${nurDazu ? 'Oder neue Person' : 'Name'}</label><input id="gp-n" placeholder="z. B. Lena" maxlength="40"></div>
      <p class="mini">Personen mit Geburtstag kommen automatisch aus „Geburtstage“. Hier legst du jemanden ohne Geburtstag an, zum Beispiel fürs Wichteln.</p>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="gp-ok">${AS.i('check')}Hinzufügen</button></div>`,
      (el, zu) => {
        const dazu = pid => S.aendern(d => { const x = d.geschenke.anlaesse.find(y => y.id === a.id); if (x.typ !== 'geb') { x.personen = x.personen || []; if (!x.personen.includes(pid)) x.personen.push(pid); } }, 'geschenke');
        el.onclick = e => { const w = e.target.closest('[data-pw]'); if (w) { dazu(w.dataset.pw); st.person = w.dataset.pw; AS.ton('erledigt'); zu(); neu(); } };
        AS.$('#gp-ok', el).onclick = () => {
          const n = AS.$('#gp-n', el).value.trim(); if (!n) { AS.ton('fehler'); return; }
          const id = S.id(); S.aendern(d => { d.geschenke.personen.push({ id, name: n, geschenke: [] }); }, 'geschenke'); dazu(id);
          st.person = id; AS.ton('erledigt'); zu(); neu();
        };
      });
  }

  function klick(e) {
    const t = e.target;
    if (t.closest('a[href^="http"]')) return;
    const an = t.closest('[data-anlass]'); if (an) { S.aendern(d => d.geschenke.aktiv = an.dataset.anlass, 'geschenke-still'); st.person = null; AS.ton('klick'); render('wechsel'); return; }
    const p = t.closest('[data-person]'); if (p) { st.person = p.dataset.person; AS.ton('klick'); neu(); const pn = AS.$('.gs-panel', st.main); if (pn && tempo() === 1) pn.animate([{ opacity: .4, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: WEICH }); return; }
    const x = t.closest('[data-x]')?.dataset.x, id = t.closest('[data-x]')?.dataset.id;
    if (x === 'idee-neu') return ideeNeu();
    if (x === 'status') return statusWeiter(id);
    if (x === 'idee-bearb') return ideeFenster(id);
    if (x === 'bild') return bildWaehlen(id);
    if (x === 'anlass-neu') return anlassFenster(null);
    if (x === 'anlass-bearb') return anlassFenster(aktiv().id);
    if (x === 'budget-person') return budgetPersonFenster();
    if (x === 'person-neu') return personNeuFenster(false);
    if (x === 'person-dazu') return personNeuFenster(true);
    if (x === 'zu-geb') { e.preventDefault(); location.hash = '#/geburtstage'; return; }
    if (x === 'weihnachten') { const j = Z.heute().slice(0, 4), id2 = S.id(); S.aendern(d => { d.geschenke.anlaesse.push({ id: id2, name: 'Weihnachten ' + j, typ: 'eigen', datum: j + '-12-24', budget: 0, standard: 0, budgets: {}, personen: [], farbe: '#FF6B6B' }); d.geschenke.aktiv = id2; }, 'geschenke'); AS.ton('erledigt'); render('auf'); anlassFenster(id2); return; }
    if (x === 'person-weg') { const pp = person(st.person); AS.fragen(`${AS.esc(pp.name)} entfernen?`, 'Die Person und ihre Ideen werden gelöscht.', 'Entfernen', () => { S.aendern(d => { d.geschenke.personen = d.geschenke.personen.filter(y => y.id !== pp.id); d.geschenke.anlaesse.forEach(a => { a.personen = (a.personen || []).filter(y => y !== pp.id); if (a.budgets) delete a.budgets[pp.id]; }); }, 'geschenke'); st.person = null; render('still'); }); }
  }
  function taste(e) { if (e.key === 'Enter' && ['gs-titel', 'gs-preis', 'gs-link'].includes(e.target.id)) { e.preventDefault(); ideeNeu(); } }

  /* ---------- Für Nox und andere Seiten ---------- */
  AS.geschenke = {
    personen, ideenVon, statusVon, aktiv,
    // Für „Geld“: was in einem Monat für Geschenke ausgegeben wurde (nach Kaufdatum)
    ausgaben(monat) { const l = []; personen().forEach(p => ideenVon(p.id).forEach(x => { if (x.gekauftAm && x.gekauftAm.startsWith(monat) && statusVon(x) !== 'idee' && +x.preis) l.push({ id: x.id, datum: x.gekauftAm, betrag: +x.preis, text: x.text + ' für ' + p.name }); })); return l; },
    anlegen({ person: name, titel, preis, link, anlass }) {
      const n = String(name || '').toLowerCase().trim(); let p = personen().find(x => x.name.toLowerCase() === n) || personen().find(x => x.name.toLowerCase().includes(n) || n.includes(x.name.toLowerCase().split(' ')[0]));
      let neuP = false;
      if (!p) { const id = S.id(); S.aendern(d => d.geschenke.personen.push({ id, name: String(name).slice(0, 40), geschenke: [] }), 'geschenke'); p = person(id); neuP = true; }
      const a = anlass ? anlaesse().find(x => x.name.toLowerCase().includes(String(anlass).toLowerCase())) : null;
      const anl = (a || (aktiv().typ !== 'geb' ? aktiv() : anlaesse()[0])).id;
      const x = { id: S.id(), text: String(titel).slice(0, 80), preis: zahl(preis), link: linkOk(link) ? link : '', status: 'idee', besorgt: false, anlass: anl };
      S.aendern(d => { ideenListe(d, p.id).push(x); const aa = d.geschenke.anlaesse.find(y => y.id === anl); if (aa && aa.typ !== 'geb') { aa.personen = aa.personen || []; if (!aa.personen.includes(p.id)) aa.personen.push(p.id); } }, 'geschenke');
      return { person: p, idee: x, anlass: anlaesse().find(y => y.id === anl), neuePerson: neuP };
    },
    zeile(p, x) { const a = anlaesse().find(y => y.id === anlassVon(x)); return `geschenk id=${x.id} | für ${p.name} | ${x.text} | ${x.preis ? euro(x.preis) : 'ohne Preis'} | ${STAT[statusVon(x)][1]} | ${a ? a.name : ''}`; }
  };

  AS.seiten.geschenkideen = {
    render(m) { st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = null; m.onchange = null; },
    neu: ['geschenke', 'geburtstage', 'alles']
  };
})();
