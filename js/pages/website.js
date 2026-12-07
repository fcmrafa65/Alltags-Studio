/* Seite: Website-Baustelle
   Lernpfad Webdesign zum Abhaken · nächste Schritte für deine eigene Seite · Inspirationen (Bilder und Links). */
(function () {
  const S = AS.store, Z = AS.zeit;
  const W = () => S.d.website;
  const st = { main: null };
  const START = ['HTML-Grundgerüst verstehen', 'CSS-Grundlagen: Farben, Schriften, Abstände', 'Flexbox und Grid für Layouts', 'Responsive Design fürs Handy', 'CSS-Animationen und Übergänge', 'JavaScript-Grundlagen', 'Eigene Domain verbinden', 'Seite veröffentlichen'];
  const STATUS = [['offen', 'offen', 'circle'], ['arbeit', 'in Arbeit', 'hourglass'], ['fertig', 'fertig', 'check-circle']];
  const pfad = () => W().lernpfad || START.map((t, i) => ({ id: 'lp' + i, text: t, erledigt: false }));
  const bild = id => id && AS.dateien ? AS.dateien.bild(id) : null;
  function render(art) {
    const lp = pfad(), fertig = lp.filter(x => x.erledigt).length, w = W();
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Website</h1><div class="datum">${fertig} von ${lp.length} gelernt</div>
      <div class="rechts">${w.url ? `<a class="btn" href="${AS.esc(w.url)}" target="_blank" rel="noopener noreferrer">${AS.i('arrow-square-out')}Meine Seite</a>` : ''}<button class="btn" data-w="url">${AS.i('globe')}${w.url ? 'Adresse' : 'Adresse eintragen'}</button></div></header>
      <div class="wsb ${art || ''}">
        <section class="glas wg-k ws-lp" style="--v:0"><h3>${AS.i('graduation-cap')}Lernpfad Webdesign<span class="mini">${Math.round(fertig / Math.max(1, lp.length) * 100)} %</span></h3>${AS.leiste(fertig, lp.length, '#7B8CFF')}
          <div class="ws-l">${lp.map((x, i) => `<div class="ws-p ${x.erledigt ? 'ok' : ''}" style="--v:${i}"><button class="cb ${x.erledigt ? 'an' : ''}" data-lp="${x.id}" aria-label="Abhaken">${AS.i('check')}</button><span class="ws-pt" data-lp-ed="${x.id}">${AS.esc(x.text)}</span><button class="rund mini-r" data-lp-weg="${x.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`).join('')}</div>
          <label class="eingabe">${AS.i('plus')}<input id="ws-lp-neu" placeholder="Eigenen Lernschritt hinzufügen, Enter" maxlength="80"></label></section>
        <section class="glas wg-k ws-sch" style="--v:1"><h3>${AS.i('list-checks')}Nächste Schritte für deine Seite</h3>
          ${w.aufgaben.map(a => { const s = STATUS.find(x => x[0] === a.status) || STATUS[0]; return `<div class="ws-a st-${s[0]}"><button class="ws-as" data-as="${a.id}" title="Status weiterschalten">${AS.i(s[2])}<span>${s[1]}</span></button><span class="ws-at">${AS.esc(a.text)}</span><button class="rund mini-r" data-a-weg="${a.id}" aria-label="Entfernen">${AS.i('x')}</button></div>`; }).join('') || '<p class="mini">Was soll als Nächstes auf deine Seite? Zum Beispiel eine Startseite mit Begrüßung oder eine Galerie.</p>'}
          <label class="eingabe">${AS.i('plus')}<input id="ws-a-neu" placeholder="Neuer Schritt, Enter" maxlength="100"></label></section>
        <section class="glas wg-k ws-in" style="--v:2"><h3>${AS.i('sparkle')}Inspiration<span class="mini">Seiten und Designs, die dir gefallen</span><button class="btn klein" data-w="inspo-bild">${AS.i('image')}Bild</button><button class="btn klein" data-w="inspo-link">${AS.i('link-simple')}Link</button></h3>
          <div class="ws-ig">${w.inspo.map(x => x.typ === 'bild' ? `<button class="ws-i" data-inspo="${x.id}">${bild(x.wert) ? `<img src="${bild(x.wert)}" alt="">` : AS.i('image')}${x.notiz ? `<span>${AS.esc(x.notiz)}</span>` : ''}</button>` : `<a class="ws-i link" href="${AS.esc(x.wert)}" target="_blank" rel="noopener noreferrer" data-inspo-l="${x.id}">${AS.i('link-simple')}<b>${AS.esc((x.wert.split('/')[2] || '').replace('www.', ''))}</b>${x.notiz ? `<span>${AS.esc(x.notiz)}</span>` : ''}</a>`).join('') || '<p class="mini">Noch keine Inspiration gesammelt.</p>'}</div>
          <p class="mini">Langer Druck oder Rechtsklick entfernt einen Eintrag.</p></section>
      </div>`;
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  const lpAendern = fn => S.aendern(d => { if (!d.website.lernpfad) d.website.lernpfad = pfad(); fn(d.website.lernpfad); }, 'website');
  function inspoFenster(typ, bildId) {
    AS.fenster(`<h2 class="disp">${typ === 'link' ? 'Link zur Inspiration' : 'Bild zur Inspiration'}</h2>${typ === 'link' ? `<div class="feld"><label>Link</label><input id="wi-l" inputmode="url" placeholder="https://…" maxlength="300"></div>` : ''}
      <div class="feld"><label>Was gefällt dir daran?</label><input id="wi-n" placeholder="z. B. die Schrift, die Animation" maxlength="80"></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="wi-ok">${AS.i('check')}Hinzufügen</button></div>`,
      (el, zu) => AS.$('#wi-ok', el).onclick = () => { const l = typ === 'link' ? AS.$('#wi-l', el).value.trim() : bildId; if (typ === 'link' && !/^https?:\/\//.test(l)) { AS.ton('fehler'); return; } S.aendern(d => d.website.inspo.unshift({ id: S.id(), typ, wert: l, notiz: AS.$('#wi-n', el).value.trim() }), 'website'); AS.ton('erledigt'); zu(); neu(); });
  }
  function klick(e) {
    if (e.target.closest('a[href]')) return;
    const t = e.target;
    const lp = t.closest('[data-lp]'); if (lp) { const id = lp.dataset.lp; let jetzt; lpAendern(l => { const x = l.find(y => y.id === id); x.erledigt = !x.erledigt; jetzt = x.erledigt; }); AS.ton(jetzt ? 'erledigt' : 'klick'); neu(); return; }
    const lw = t.closest('[data-lp-weg]'); if (lw) { lpAendern(l => { const i = l.findIndex(y => y.id === lw.dataset.lpWeg); if (i >= 0) l.splice(i, 1); }); neu(); return; }
    const as = t.closest('[data-as]'); if (as) { let n; S.aendern(d => { const a = d.website.aufgaben.find(x => x.id === as.dataset.as); const i = STATUS.findIndex(s => s[0] === a.status); a.status = n = STATUS[(i + 1) % STATUS.length][0]; }, 'website'); AS.ton(n === 'fertig' ? 'erledigt' : 'klick'); neu(); return; }
    const aw = t.closest('[data-a-weg]'); if (aw) { S.aendern(d => d.website.aufgaben = d.website.aufgaben.filter(x => x.id !== aw.dataset.aWeg), 'website'); neu(); return; }
    const a = t.closest('[data-w]')?.dataset.w;
    if (a === 'url') { AS.fenster(`<h2 class="disp">Adresse deiner Seite</h2><div class="feld"><label>Adresse</label><input id="wu" inputmode="url" value="${AS.esc(W().url || '')}" placeholder="https://…" maxlength="200"></div><div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="wu-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => AS.$('#wu-ok', el).onclick = () => { const v = AS.$('#wu', el).value.trim(); S.aendern(d => d.website.url = /^https?:\/\//.test(v) ? v : '', 'website'); zu(); neu(); }); return; }
    if (a === 'inspo-link') return inspoFenster('link');
    if (a === 'inspo-bild') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { const f = i.files[0]; if (!f) return; try { const url = await AS.kiBild.verkleinern(f, 1000), id = S.id(); AS.dateien.setzen(id, url); inspoFenster('bild', id); } catch (x) { AS.hinweis('Das Bild konnte ich nicht lesen.'); } }; i.click(); return; }
    const ed = t.closest('[data-lp-ed]'); if (ed) { const id = ed.dataset.lpEd, x = pfad().find(y => y.id === id); AS.fenster(`<h2 class="disp">Lernschritt</h2><div class="feld"><label>Text</label><input id="le" value="${AS.esc(x.text)}" maxlength="80"></div><div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="le-ok">${AS.i('check')}Speichern</button></div>`, (el, zu) => AS.$('#le-ok', el).onclick = () => { const v = AS.$('#le', el).value.trim(); if (v) lpAendern(l => l.find(y => y.id === id).text = v); zu(); neu(); }); }
  }
  function taste(e) {
    if (e.key !== 'Enter' || !e.target.value.trim()) return;
    if (e.target.id === 'ws-lp-neu') { const v = e.target.value.trim(); lpAendern(l => l.push({ id: S.id(), text: v, erledigt: false })); AS.ton('klick'); neu(); AS.$('#ws-lp-neu', st.main).focus(); }
    if (e.target.id === 'ws-a-neu') { const v = e.target.value.trim(); S.aendern(d => d.website.aufgaben.push({ id: S.id(), text: v, status: 'offen' }), 'website'); AS.ton('klick'); neu(); AS.$('#ws-a-neu', st.main).focus(); }
  }
  function weg(id) { AS.fragen('Inspiration entfernen?', '', 'Entfernen', () => { const x = W().inspo.find(y => y.id === id); if (x && x.typ === 'bild') AS.dateien.loeschen(x.wert); S.aendern(d => d.website.inspo = d.website.inspo.filter(y => y.id !== id), 'website'); neu(); }); }
  let druck = null;
  AS.seiten.website = {
    render(m) {
      st.main = m; render('auf'); m.onclick = klick; m.onkeydown = taste; m.oninput = m.onchange = null;
      m.oncontextmenu = e => { const x = e.target.closest('[data-inspo],[data-inspo-l]'); if (x) { e.preventDefault(); weg(x.dataset.inspo || x.dataset.inspoL); } };
      m.onpointerdown = e => { const x = e.target.closest('[data-inspo],[data-inspo-l]'); if (x) druck = setTimeout(() => weg(x.dataset.inspo || x.dataset.inspoL), 600); };
      m.onpointerup = m.onpointercancel = () => clearTimeout(druck);
    },
    neu: ['website', 'alles']
  };
})();
