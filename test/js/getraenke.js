/* Getränke in Litern: Schieberegler für die Tagesmenge, Plus-Knopf für eine Portion, Ziel als Markierung.
   Gespeichert in journal[tag].liter[getränk] (Zahl in Litern). Alte Glas-Zählungen werden mit 0,25 l umgerechnet. */
(function () {
  const S = AS.store;
  const STD = { wasser: { portion: 0.25, ziel: 2, max: 3 }, spezi: { portion: 0.33, max: 1.5 }, kaffee: { portion: 0.2, max: 1 } };
  const GLAS = 0.25;
  const info = g => { const s = STD[g.id] || {}; const ziel = g.ziel === undefined ? (s.ziel || 0) : (+g.ziel || 0); return { portion: +g.portion || s.portion || 0.25, ziel, limit: +g.limit || 0, max: Math.max(+g.max || s.max || 1.5, ziel ? ziel * 1.5 : 0, g.limit ? +g.limit * 1.3 : 0) }; };
  const runden = v => Math.round(v * 100) / 100;
  const zahl = v => { const t = runden(v).toFixed(2).replace(/0+$/, '').replace(/\.$/, ''); return t.replace('.', ','); };
  AS.literText = v => zahl(v) + ' l';

  /* Alte Gläser in Liter umrechnen (läuft beim Laden und nach jedem Sync, mehrfach harmlos) */
  AS.getraenkeUmrechnen = function (d) {
    let geaendert = false;
    for (const tag of Object.keys(d.journal || {})) {
      const j = d.journal[tag]; if (!j || !j.getraenke) continue;
      j.liter = j.liter || {};
      for (const [id, n] of Object.entries(j.getraenke)) if (+n > 0 && j.liter[id] == null) j.liter[id] = runden(+n * GLAS);
      delete j.getraenke; geaendert = true;
    }
    return geaendert;
  };

  function wert(tag, id) { const j = S.d.journal[tag]; return (j && j.liter && +j.liter[id]) || 0; }
  function zeile(g, tag) {
    const v = wert(tag, g.id), i = info(g), max = Math.max(i.max, Math.ceil((v + 0.25) * 2) / 2), p = v / max * 100;
    return `<div class="tr ${i.ziel && v >= i.ziel ? 'ziel-ok' : ''} ${i.limit && v > i.limit ? 'ueber' : ''}" style="--k:${g.farbe}" data-tr="${g.id}" data-trtag="${tag}">
      <div class="tr-k"><span class="sy">${AS.i(g.icon || 'drop')}</span><b>${AS.esc(g.name)}</b><span class="tr-w"><b data-trw>${zahl(v)}</b> l${i.ziel ? `<small> / ${zahl(i.ziel)} l</small>` : i.limit ? `<small> / max ${zahl(i.limit)} l</small>` : ''}</span></div>
      <div class="tr-u"><div class="rg tr-rg"><input type="range" min="0" max="${max}" step="0.05" value="${v}" data-trrg="${g.id}" style="--f:var(--k);--p:${p}%" aria-label="${AS.esc(g.name)} in Litern" aria-valuetext="${zahl(v)} Liter">${i.ziel ? `<i class="tr-ziel" style="left:${i.ziel / max * 100}%" title="Ziel ${zahl(i.ziel)} l"></i>` : ''}${i.limit ? `<i class="tr-limit" style="left:${i.limit / max * 100}%" title="Limit ${zahl(i.limit)} l"></i>` : ''}</div>
        <button class="tr-plus" data-trplus="${g.id}" aria-label="${zahl(i.portion)} Liter ${AS.esc(g.name)} dazu">+${zahl(i.portion)}</button></div>
    </div>`;
  }
  AS.getraenkeHtml = (tag) => `<div class="tr-liste">${S.d.getraenke.filter(x => !x.aus).map(g => zeile(g, tag)).join('')}</div>`;

  /* Anzeige aktualisieren, ohne neu zu zeichnen (alle Stellen mit diesem Getränk und Tag) */
  function zeigen(tag, id, v, anim) {
    const g = S.d.getraenke.find(x => x.id === id); if (!g) return; const i = info(g);
    document.querySelectorAll(`[data-tr="${id}"][data-trtag="${tag}"]`).forEach(z => {
      const r = z.querySelector('[data-trrg]'), w = z.querySelector('[data-trw]');
      if (v > +r.max) { r.max = Math.ceil((v + 0.25) * 2) / 2; const zm = z.querySelector('.tr-ziel'); if (zm) zm.style.left = i.ziel / r.max * 100 + '%'; const lm = z.querySelector('.tr-limit'); if (lm) lm.style.left = i.limit / r.max * 100 + '%'; }
      z.classList.toggle('ueber', !!i.limit && v > i.limit);
      if (document.activeElement !== r || anim) r.value = v;
      r.style.setProperty('--p', v / r.max * 100 + '%'); r.setAttribute('aria-valuetext', zahl(v) + ' Liter');
      if (w) { if (anim && AS.rollen) AS.rollen(w, zahl(v)); else w.textContent = zahl(v); }
      const ok = !!i.ziel && v >= i.ziel, vorher = z.classList.contains('ziel-ok'); z.classList.toggle('ziel-ok', ok);
      if (ok && !vorher && anim !== 'still') { z.classList.add('ziel-jetzt'); setTimeout(() => z.classList.remove('ziel-jetzt'), 900); }
    });
  }
  function summeZeigen(tag) { const n = S.d.getraenke.filter(x => !x.aus).reduce((s, g) => s + wert(tag, g.id), 0); document.querySelectorAll(`[data-trsumme="${tag}"]`).forEach(el => el.textContent = 'heute ' + zahl(n) + ' l'); }
  function speichern(tag, id, v, quelle) {
    const g = S.d.getraenke.find(x => x.id === id), i = g ? info(g) : {}, alt = wert(tag, id);
    v = Math.max(0, runden(v));
    S.aendern(d => { const j = d.journal[tag] = d.journal[tag] || {}; j.liter = j.liter || {}; if (v) j.liter[id] = v; else delete j.liter[id]; }, 'journal-still');
    if (i.limit && alt <= i.limit && v > i.limit) { AS.ton('fehler'); AS.hinweis(`${g.name}: Limit von ${zahl(i.limit)} l überschritten`); }
    else if (i.ziel && alt < i.ziel && v >= i.ziel) { AS.ton('erledigt'); AS.hinweis(`${g.name}-Ziel geschafft: ${zahl(v)} l`); }
    else AS.ton('klick');
    zeigen(tag, id, v, quelle === 'plus' ? true : 'still'); summeZeigen(tag);
  }

  // Schieberegler: beim Ziehen live anzeigen, beim Loslassen speichern; kleiner Ruck alle 0,25 l
  let ruckStufe = null;
  document.addEventListener('input', e => {
    const r = e.target.closest && e.target.closest('[data-trrg]'); if (!r) return;
    const z = r.closest('[data-tr]'), v = +r.value, stufe = Math.floor(v / GLAS + 1e-6);
    if (ruckStufe !== null && stufe !== ruckStufe && navigator.vibrate) navigator.vibrate(4);
    ruckStufe = stufe;
    r.style.setProperty('--p', v / r.max * 100 + '%');
    const w = z.querySelector('[data-trw]'); if (w) w.textContent = zahl(v);
  });
  document.addEventListener('change', e => {
    const r = e.target.closest && e.target.closest('[data-trrg]'); if (!r) return;
    const z = r.closest('[data-tr]'); ruckStufe = null; speichern(z.dataset.trtag, r.dataset.trrg, +r.value, 'regler');
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-trplus]'); if (!b) return;
    e.stopPropagation();
    const z = b.closest('[data-tr]'), tag = z.dataset.trtag, id = b.dataset.trplus, g = S.d.getraenke.find(x => x.id === id);
    speichern(tag, id, wert(tag, id) + info(g).portion, 'plus');
    if (!document.body.classList.contains('wenig-bewegung')) { b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.86)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.32,.64,1)' }); const tropfen = document.createElement('i'); tropfen.className = 'tr-tropfen'; tropfen.style.left = z.querySelector('[data-trrg]').style.getPropertyValue('--p'); z.querySelector('.tr-rg').appendChild(tropfen); setTimeout(() => tropfen.remove(), 700); }
  }, true);

  AS.getraenkeInfo = info;
  // Beim Start einmal alte Gläser umrechnen
  if (Object.values(S.d.journal || {}).some(j => j && j.getraenke)) S.vonAussen(d => AS.getraenkeUmrechnen(d));
  AS.literWert = wert;
})();
