/* Wiederkehrende Termine.
   Ein Termin mit wdh = { art: 'taeglich'|'woechentlich'|'monatlich'|'jaehrlich', alle: 1, tage: [1,4], bis: 'JJJJ-MM-TT'|'', aus: ['JJJJ-MM-TT'] }
   steht an seinem eigenen Datum wie gewohnt in S.d.termine. Die weiteren Tage erzeugt diese Datei als Vorkommen
   mit der Kennung „<id>~<datum>“, damit Kalender, Heute, Nox und Mitteilungen sie ohne Sonderfall anzeigen. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const TAG_MS = 864e5;
  const tageZwischen = (a, b) => Math.round((Z.datum(b) - Z.datum(a)) / TAG_MS);
  AS.WDH_TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

  function vorkommen(t, iso) {
    const w = t.wdh; if (!w || !w.art || !t.datum || iso <= t.datum) return false;
    if (w.bis && iso > w.bis) return false;
    if ((w.aus || []).includes(iso)) return false;
    const alle = Math.max(1, +w.alle || 1), d = Z.datum(iso), b = Z.datum(t.datum), diff = tageZwischen(t.datum, iso);
    if (w.art === 'taeglich') return diff % alle === 0;
    if (w.art === 'woechentlich') {
      const tage = (w.tage && w.tage.length) ? w.tage : [b.getDay()];
      if (!tage.includes(d.getDay())) return false;
      // Woche zählt ab dem Montag der Startwoche
      const montag = x => { const y = new Date(x); y.setDate(y.getDate() - ((y.getDay() + 6) % 7)); y.setHours(12, 0, 0, 0); return y; };
      const wochen = Math.round((montag(d) - montag(b)) / (7 * TAG_MS));
      return wochen % alle === 0;
    }
    if (w.art === 'monatlich') {
      const monate = (d.getFullYear() - b.getFullYear()) * 12 + d.getMonth() - b.getMonth();
      if (monate % alle) return false;
      // Am 31. im Februar: letzter Tag des Monats
      const letzter = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getDate() === Math.min(b.getDate(), letzter);
    }
    if (w.art === 'jaehrlich') return d.getMonth() === b.getMonth() && d.getDate() === b.getDate() && (d.getFullYear() - b.getFullYear()) % alle === 0;
    return false;
  }
  AS.wdhVorkommen = vorkommen;
  // Wöchentliche Serie: erster Termin auf den ersten passenden Wochentag legen
  AS.wdhStart = function (datum, w) {
    if (!w || w.art !== 'woechentlich' || !(w.tage || []).length) return datum;
    for (let i = 0; i < 7; i++) { const d = Z.plusTage(datum, i); if (w.tage.includes(Z.datum(d).getDay())) return d; }
    return datum;
  };

  AS.wiederholTermine = function (iso) {
    return S.d.termine.filter(t => t.wdh && vorkommen(t, iso)).map(t => {
      const v = Object.assign({}, t, { id: t.id + '~' + iso, datum: iso, serie: t.id });
      delete v.bis; return v;
    });
  };
  // Zu einer Kennung (auch „<id>~<datum>“) den gespeicherten Termin finden
  AS.terminBasis = id => { const s = String(id || ''), b = s.split('~')[0]; return S.d.termine.find(x => x.id === b); };
  AS.istVorkommen = id => String(id || '').includes('~');

  /* Kurzbeschreibung für Anzeige und Nox: „jeden Mo und Do bis 31.3.“ */
  AS.wdhText = function (w) {
    if (!w || !w.art) return '';
    const alle = Math.max(1, +w.alle || 1);
    let s = '';
    if (w.art === 'taeglich') s = alle === 1 ? 'täglich' : `alle ${alle} Tage`;
    if (w.art === 'woechentlich') { const tage = (w.tage || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => AS.WDH_TAGE[x]); s = (alle === 1 ? 'jeden ' : alle === 2 ? 'alle zwei Wochen ' : `alle ${alle} Wochen `) + (tage.length ? tage.join(tage.length === 2 ? ' und ' : ', ') : 'Woche'); }
    if (w.art === 'monatlich') s = alle === 1 ? 'monatlich' : `alle ${alle} Monate`;
    if (w.art === 'jaehrlich') s = 'jährlich';
    if (w.bis) s += ' bis ' + Z.kurz(w.bis);
    return s;
  };

  /* Eingabe im Termin-Fenster */
  AS.wdhFeld = function (w, datum) {
    w = w || {}; const wt = datum ? Z.datum(datum).getDay() : 1, tage = w.tage && w.tage.length ? w.tage : [wt];
    const art = w.art || '';
    return `<div class="feld wdh-feld" data-wdh-art="${art}"><label>Wiederholen</label>
      <div class="seg-wahl wdh-arten">${[['', 'Nie'], ['taeglich', 'Täglich'], ['woechentlich', 'Wöchentlich'], ['zweiwoechentlich', 'Alle 2 Wochen'], ['monatlich', 'Monatlich'], ['jaehrlich', 'Jährlich']].map(([id, n]) => {
        const an = id === 'zweiwoechentlich' ? (art === 'woechentlich' && +w.alle === 2) : id === 'woechentlich' ? (art === 'woechentlich' && (+w.alle || 1) === 1) : art === id;
        return `<button type="button" class="${an ? 'an' : ''}" data-wdh="${id}"><b>${n}</b></button>`; }).join('')}</div>
      <div class="wdh-mehr">
        <div class="wdh-tage chips">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button type="button" class="chip ${tage.includes(x) ? 'an' : ''}" data-wdh-tag="${x}">${AS.WDH_TAGE[x]}</button>`).join('')}</div>
        <div class="feld"><label>Endet am <span class="mini">· leer lassen, wenn es immer weitergeht</span></label><input type="date" class="wdh-bis" value="${w.bis || ''}"></div>
      </div></div>`;
  };
  AS.wdhBinden = function (el) {
    const f = AS.$('.wdh-feld', el); if (!f) return;
    f.addEventListener('click', e => {
      const a = e.target.closest('[data-wdh]'); if (a) { AS.$$('[data-wdh]', f).forEach(b => b.classList.toggle('an', b === a)); f.dataset.wdhArt = a.dataset.wdh; AS.ton && AS.ton('klick'); }
      const t = e.target.closest('[data-wdh-tag]'); if (t) { t.classList.toggle('an'); if (!AS.$$('[data-wdh-tag].an', f).length) t.classList.add('an'); AS.ton && AS.ton('klick'); }
    });
  };
  AS.wdhLesen = function (el, datum) {
    const f = AS.$('.wdh-feld', el); if (!f) return null;
    const a = f.dataset.wdhArt; if (!a) return null;
    const w = { art: a === 'zweiwoechentlich' ? 'woechentlich' : a, alle: a === 'zweiwoechentlich' ? 2 : 1 };
    if (w.art === 'woechentlich') w.tage = AS.$$('[data-wdh-tag].an', f).map(b => +b.dataset.wdhTag);
    const bis = AS.$('.wdh-bis', f).value; if (bis && bis > datum) w.bis = bis;
    return w;
  };
})();
