/* In die App teilen (Android): Link oder Text aus einer anderen App (Amazon, Instagram, Browser …)
   über „Teilen → Alltags-Studio“ schicken. Die App fragt, wohin damit: Geschenkidee, Idee, Einkauf oder Aufgabe. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const p = new URLSearchParams(location.search);
  if (!p.has('geteilt')) return;
  const titel = (p.get('t') || '').trim(), text = (p.get('x') || '').trim();
  let url = (p.get('u') || '').trim();
  if (!url) { const m = text.match(/https?:\/\/\S+/); if (m) url = m[0]; }
  const sauber = (titel || text.replace(url, '').trim() || url).slice(0, 80);
  history.replaceState(null, '', location.pathname + (location.hash || '#/heute'));

  function fenster() {
    const leute = AS.geschenke ? AS.geschenke.personen() : [];
    AS.fenster(`<h2 class="disp">Wohin damit?</h2>
      <div class="feld"><label>Was</label><input id="tl-t" value="${AS.esc(sauber)}" maxlength="80"></div>
      ${url ? `<p class="mini" style="margin-top:-6px">${AS.i('link-simple')}${AS.esc(url.slice(0, 70))}</p>` : ''}
      <div class="tl-ziele">
        <button class="tl-z" data-ziel="geschenk">${AS.i('gift')}<b>Geschenkidee</b><span class="mini">mit Link fürs Budget</span></button>
        <button class="tl-z" data-ziel="idee">${AS.i('lightbulb')}<b>Idee</b><span class="mini">auf die Ideen-Wand</span></button>
        <button class="tl-z" data-ziel="einkauf">${AS.i('shopping-cart')}<b>Einkauf</b><span class="mini">auf die Liste</span></button>
        <button class="tl-z" data-ziel="aufgabe">${AS.i('check-square')}<b>Aufgabe</b><span class="mini">für später</span></button></div>
      <div id="tl-person" hidden><div class="feld"><label>Für wen?</label><div class="chips">${leute.map(x => `<button class="chip" data-tp="${x.id}">${AS.esc(x.name)}</button>`).join('')}</div></div><div class="zeile"><div class="feld"><label>Oder neue Person</label><input id="tl-neu" maxlength="40"></div><div class="feld" style="flex:.5"><label>Preis</label><input id="tl-preis" inputmode="decimal" maxlength="9"></div></div><button class="btn voll" id="tl-gs">${AS.i('check')}Als Geschenkidee speichern</button></div>
      <div class="fuss"><span class="platz"></span><button class="btn" data-zu>Abbrechen</button></div>`,
      (el, zu) => {
        let person = null;
        const t = () => AS.$('#tl-t', el).value.trim() || sauber;
        el.onclick = e => {
          const z = e.target.closest('[data-ziel]')?.dataset.ziel;
          if (z === 'geschenk') { AS.$('#tl-person', el).hidden = false; AS.$$('[data-ziel]', el).forEach(b => b.classList.toggle('an', b.dataset.ziel === 'geschenk')); return; }
          if (z === 'idee') { S.aendern(d => d.ideen.karten.unshift({ id: S.id(), typ: url ? 'link' : 'text', titel: t(), text: url ? '' : text, url, datum: Z.heute(), pin: false, r: 0, thema: 'son' }), 'ideen'); fertig('Auf der Ideen-Wand', 'ideen'); return; }
          if (z === 'einkauf') { AS.einkaufNeu && AS.einkaufNeu(t()); fertig('Auf der Einkaufsliste', 'essen'); return; }
          if (z === 'aufgabe') { S.aendern(d => d.aufgaben.unshift({ id: S.id(), titel: t(), spalte: 'woche', faellig: null, erledigt: false, teile: [], notiz: url }), 'aufgaben'); fertig('Aufgabe angelegt', 'aufgaben'); return; }
          const tp = e.target.closest('[data-tp]'); if (tp) { person = tp.dataset.tp; AS.$$('[data-tp]', el).forEach(b => b.classList.toggle('an', b === tp)); AS.$('#tl-neu', el).value = ''; return; }
          if (e.target.closest('#tl-gs')) {
            const neu = AS.$('#tl-neu', el).value.trim(), name = neu || (leute.find(x => x.id === person) || {}).name;
            if (!name) { AS.ton('fehler'); return; }
            const r = AS.geschenke.anlegen({ person: name, titel: t(), link: url, preis: AS.$('#tl-preis', el).value });
            AS.geschenkePerson = r.person.id; fertig('Geschenkidee für ' + AS.esc(r.person.name), 'geschenkideen');
          }
        };
        function fertig(msg, seite) { AS.ton('erledigt'); zu(); AS.hinweis(msg); location.hash = '#/' + seite; }
      });
  }
  addEventListener('load', () => setTimeout(fenster, 900));
})();
