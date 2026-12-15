/* Seite: Verträge und Abos
   Monats- und Jahreskosten auf einen Blick, nach Gruppen · Fristen-Zeitleiste für 90 Tage · Kündigungsfristen mit Erinnerung ·
   „Gekündigt“ oder „Behalten“ mit einem Tipp · Kündigungsschreiben als Vorlage (Nox formuliert auf Wunsch) ·
   Preisverlauf (alter Betrag wird gemerkt) · Abo-Check alle 3 Monate · Kundennummer, Kontakt und Fotos ·
   Abbuchungstag (Geld zeigt, was im Monat noch abgeht) · Was-wäre-wenn-Rechner mit Sparziel.
   Die Monatskosten fließen als Fixkosten in „Geld“. */
(function () {
  const S = AS.store, Z = AS.zeit;
  const V = () => S.d.vertraege.liste;
  const st = { main: null, weg: {} };
  const GRUPPEN = [['handy', 'Handy und Internet', 'device-mobile'], ['abo', 'Abos', 'play'], ['versicherung', 'Versicherungen', 'shield-check'], ['mitglied', 'Mitgliedschaften', 'users-three'], ['wohnen', 'Wohnen und Energie', 'house'], ['sonst', 'Sonstiges', 'file-text']];
  const GW = [[/handy|mobil|telekom|vodafone|o2|congstar|internet|dsl|glasfaser/i, 'handy'], [/netflix|disney|prime|stream|youtube|dazn|sky|wow|spotify|musik|music|deezer|apple|playstation|xbox|game pass|abo|zeitung|magazin|icloud|google one/i, 'abo'], [/versicher|haftpflicht|kfz|hausrat|unfall|rechtsschutz|kranken/i, 'versicherung'], [/verein|mitglied|fitness|gym|studio|club|gewerkschaft|adac/i, 'mitglied'], [/miete|strom|gas|energie|wasser|rundfunk|gez/i, 'wohnen']];
  const gruppeVon = v => v.gruppe || (GW.find(([r]) => r.test(v.name || '')) || [0, 'sonst'])[1];
  const gName = g => (GRUPPEN.find(x => x[0] === g) || GRUPPEN[5])[1];
  const fk = iso => Z.datum(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const tempo = () => S.d.einstellungen.wenigBewegung ? 0.01 : 1;
  const WORT = [[/handy|mobil|telekom|vodafone|o2|congstar/i, 'device-mobile'], [/strom|gas|energie/i, 'lightning'], [/versicher|haftpflicht|kfz-v|hausrat/i, 'shield-check'], [/netflix|disney|prime|stream|youtube|dazn|sky|wow/i, 'play'], [/spotify|musik|music|apple music|deezer/i, 'music-note'], [/fitness|gym|sport|verein/i, 'barbell'], [/internet|dsl|wlan|glasfaser/i, 'globe'], [/auto|kfz|leasing|tank/i, 'car'], [/zeitung|magazin|abo/i, 'book-open'], [/cloud|icloud|google one|speicher/i, 'cloud'], [/miete|wohnung/i, 'house'], [/spiel|playstation|xbox|nintendo|game/i, 'game-controller']];
  const iconFuer = n => (WORT.find(([r]) => r.test(n || '')) || [0, 'file-text'])[1];
  const monat = v => v.gekuendigt && v.vertragsende && v.vertragsende < Z.heute() ? 0 : AS.monatlich(v.betrag, v.intervall);
  const intervallText = i => (AS.INTERVALLE.find(x => x[0] === i) || [0, 'monatlich'])[1];
  function status(v) {
    if (v.gekuendigt) return { text: `gekündigt${v.vertragsende ? ' zum ' + Z.kurz(v.vertragsende) : ''}`, art: 'ok' };
    if (v.monatlichKuendbar) return { text: 'monatlich kündbar', art: '' };
    if (v.kuendigenBis) { const t = Z.tageBis(v.kuendigenBis); if (t < 0) return { text: `Frist am ${Z.kurz(v.kuendigenBis)} verstrichen`, art: 'leise' }; return { text: `kündigen bis ${Z.kurz(v.kuendigenBis)}${t <= 28 ? ' · ' + (t === 0 ? 'heute' : 'in ' + t + ' T.') : ''}`, art: t <= 28 ? 'warn' : '' }; }
    return { text: v.vertragsende ? `läuft bis ${Z.kurz(v.vertragsende)}` : 'ohne Frist eingetragen', art: '' };
  }
  const bald = () => V().filter(v => v.kuendigenBis && !v.gekuendigt && Z.tageBis(v.kuendigenBis) >= 0 && Z.tageBis(v.kuendigenBis) <= 60).sort((a, b) => a.kuendigenBis.localeCompare(b.kuendigenBis));

  function preisPlus(v) { const p = (v.preise || []).slice(-1)[0]; if (!p || Z.tageBis(p.datum) < -365) return null; const d = monat(v) - AS.monatlich(p.betrag, v.intervall); return Math.abs(d) >= .01 ? { d, seit: p.datum } : null; }
  function zeile(v, i) {
    const s = status(v), pp = preisPlus(v);
    return `<button class="vt-z ${v.gekuendigt ? 'gekuendigt' : ''}" data-vid="${v.id}" style="--v:${i}"><span class="vt-ic">${AS.i(v.icon || iconFuer(v.name))}</span><span class="vt-n"><b>${AS.esc(v.name)}${pp ? ` <span class="vt-pp ${pp.d > 0 ? 'hoch' : ''}">${pp.d > 0 ? '+' : '−'} ${AS.euro(Math.abs(pp.d), 2)}</span>` : ''}</b><span class="mini">${AS.euro(v.betrag, 2)} ${intervallText(v.intervall)}${v.intervall !== 'monat' && +v.betrag ? ' · ' + AS.euro(monat(v), 2) + '/Monat' : ''}${v.tag ? ' · am ' + v.tag + '.' : ''}</span></span><span class="vt-s ${s.art}">${s.text}</span></button>`;
  }
  /* Fristen der nächsten 90 Tage als Punkte; Termine in derselben Woche werden ein Punkt mit Zahl */
  function zeitleiste() {
    const h = Z.heute(), e = Z.plusTage(h, 90);
    const l = V().filter(v => !v.gekuendigt && !v.monatlichKuendbar && v.kuendigenBis && v.kuendigenBis >= h && v.kuendigenBis <= e).map(v => ({ v, d: v.kuendigenBis })).sort((a, b) => a.d.localeCompare(b.d));
    const gr = []; l.forEach(x => { const g = gr[gr.length - 1]; if (g && Z.tageBis(x.d) - Z.tageBis(g[0].d) <= 7) g.push(x); else gr.push([x]); });
    const pos = iso => Math.min(97, Math.max(3, (Z.tageBis(iso) / 90) * 100));
    const mon = [...Array(4)].map((_, i) => { const d = Z.datum(h); d.setDate(1); d.setMonth(d.getMonth() + i + (i ? 0 : 0)); const iso = Z.iso(d); return i === 0 ? '' : `<span style="left:${pos(iso)}%">${Z.MONATE[d.getMonth()].slice(0, 3)}</span>`; }).join('');
    return `<section class="glas wg-k vt-tl" style="--v:1"><h3>${AS.i('calendar-dots')}Fristen<span class="mini">nächste 90 Tage</span></h3>
      <div class="vt-tlb"><i class="vt-tl-h"></i>${gr.map((g, i) => { const t = Z.tageBis(g[0].d); return `<button class="vt-tp ${t <= 14 ? 'rot' : t <= 45 ? 'gelb' : 'gruen'}" style="left:${pos(g[0].d)}%" data-vid="${g[0].v.id}" title="${g.map(x => AS.esc(x.v.name) + ' bis ' + fk(x.d)).join(', ')}" aria-label="${g.map(x => AS.esc(x.v.name)).join(', ')}">${g.length > 1 ? g.length : t <= 14 ? '!' : ''}</button>`; }).join('')}</div>
      <div class="vt-tlm"><span style="left:0">heute</span>${mon}</div>
      ${l.length ? l.slice(0, 3).map(x => { const t = Z.tageBis(x.d); return `<div class="vt-tlz" data-vid="${x.v.id}"><span>${AS.esc(x.v.name)} kündbar bis ${fk(x.d)}</span><span class="ap-pill ${t <= 14 ? 'rot' : t <= 45 ? 'gelb' : ''}">${t === 0 ? 'heute' : 'in ' + t + ' Tagen'}</span></div>`; }).join('') : '<p class="mini">In den nächsten 90 Tagen endet keine Kündigungsfrist.</p>'}</section>`;
  }
  /* Abo-Check: alle 90 Tage fragt die App bei Abos, ob du sie noch nutzt */
  const checkFaellig = () => V().filter(v => !v.gekuendigt && gruppeVon(v) === 'abo' && Z.tageBis((v.check && v.check.datum) || v.erstellt || '2000-01-01') <= -90);
  function render(art) {
    const l = V().slice().sort((a, b) => (a.gekuendigt - b.gekuendigt) || monat(b) - monat(a)), summe = l.reduce((s, v) => s + monat(v), 0), b = bald(), ck = checkFaellig()[0];
    const gs = GRUPPEN.map(([k, n, ic]) => ({ k, n, ic, l: l.filter(v => gruppeVon(v) === k) })).filter(g => g.l.length);
    const offen = AS.vertraegeOffen();
    st.main.innerHTML = `<header class="kopf"><h1 class="disp" id="kopf-titel">Verträge</h1><div class="datum">${l.length} ${l.length === 1 ? 'Vertrag' : 'Verträge und Abos'}</div>
      <div class="rechts"><button class="btn voll" data-v="neu">${AS.i('plus')}Vertrag</button></div></header>
      <div class="vt ${art || ''}">
        <section class="glas wg-k vt-sum" style="--v:0"><div><span class="mini">Im Monat</span><b class="disp">${AS.euro(summe, 2)}</b></div><div><span class="mini">Im Jahr</span><b class="disp">${AS.euro(summe * 12, 2)}</b></div><div><span class="mini">Diesen Monat noch</span><b class="disp">${AS.euro(offen, 2)}</b></div>
          ${gs.length > 1 ? `<div class="vt-gs">${gs.map(g => `<span>${AS.i(g.ic)}${g.n} <b>${AS.euro(g.l.reduce((s, v) => s + monat(v), 0), 2)}</b></span>`).join('')}</div>` : ''}</section>
        ${zeitleiste()}
        ${ck ? `<section class="glas wg-k vt-ck" style="--v:2"><h3>${AS.i('question')}Abo-Check</h3><p>Nutzt du <b>${AS.esc(ck.name)}</b> noch? Kostet dich ${AS.euro(monat(ck) * 12, 2)} im Jahr.</p><div class="vt-ckb"><button class="btn" data-v="ck-ja" data-id="${ck.id}">${AS.i('check')}Ja, regelmäßig</button><button class="btn" data-v="ck-kaum" data-id="${ck.id}">${AS.i('x')}Kaum noch</button></div></section>` : ''}
        ${b.length ? `<section class="glas wg-k vt-frist" style="--v:2"><h3>${AS.i('bell')}Bald entscheiden<span class="mini">Nox erinnert dich 4 Wochen vorher</span></h3>${b.map(v => `<div class="vt-fz" data-vid="${v.id}"><span class="vt-ic">${AS.i(v.icon || iconFuer(v.name))}</span><span class="vt-n"><b>${AS.esc(v.name)}</b><span class="mini">kündigen bis ${Z.kurz(v.kuendigenBis)} · ${Z.tageBis(v.kuendigenBis) === 0 ? 'heute' : 'noch ' + Z.tageBis(v.kuendigenBis) + ' Tage'}</span></span><button class="rund vt-mehr" data-v="menu" data-id="${v.id}" aria-label="Entscheiden: ${AS.esc(v.name)}">${AS.i('dots-three')}</button></div>`).join('')}<p class="mini vt-wh">Nach links wischen markiert als gekündigt.</p></section>` : ''}
        <section class="glas wg-k vt-liste" style="--v:3"><h3>${AS.i('file-text')}Alle Verträge<span class="mini">nach Gruppe und Kosten</span></h3>${gs.map(g => `${gs.length > 1 ? `<div class="vt-gk mini">${AS.i(g.ic)}${g.n}</div>` : ''}${g.l.map(zeile).join('')}`).join('') || `<p class="mini">Noch keine Verträge. Trag Handy, Streaming, Versicherungen und Mitgliedschaften ein, dann siehst du, was dich alles zusammen kostet.</p>`}<button class="addc2" data-v="neu">${AS.i('plus')}Vertrag oder Abo eintragen</button></section>
        ${wasWaere(l)}
      </div>`;
  }
  function wasWaere(l) {
    const akt = l.filter(v => !v.gekuendigt && monat(v) > 0); if (!akt.length) return '';
    const sum = akt.filter(v => st.weg[v.id]).reduce((s, v) => s + monat(v), 0), ziele = (S.d.geld && S.d.geld.sparziele || []).filter(z => z.stand < z.ziel);
    return `<section class="glas wg-k vt-ww" style="--v:4"><h3>${AS.i('calculator')}Was wäre, wenn …<span class="mini">antippen, was weg könnte</span></h3>
      <div class="vt-wwc">${akt.map(v => `<button class="gd-kc ${st.weg[v.id] ? 'an' : ''}" style="--c:#FF9B6A" data-weg="${v.id}">${AS.i(v.icon || iconFuer(v.name))}${AS.esc(v.name)}</button>`).join('')}</div>
      ${sum ? `<div class="vt-wwe"><span>Du würdest sparen</span><b class="disp">${AS.euro(sum * 12, 2)}</b><span class="mini">im Jahr, ${AS.euro(sum, 2)} im Monat</span></div>
        ${ziele.length ? `<div class="vt-wwz"><select id="vt-ziel">${ziele.map(z => `<option value="${z.id}">${AS.esc(z.name)}</option>`).join('')}</select><button class="btn klein voll" data-v="ziel">${AS.i('piggy-bank')}Monatsbetrag jetzt zurücklegen</button></div>` : '<p class="mini">Mit einem Sparziel in „Geld“ kannst du die Ersparnis direkt zurücklegen.</p>'}` : ''}</section>`;
  }
  function fenster(id) {
    const alt = id ? V().find(v => v.id === id) : null, v = alt ? { ...alt } : { id: S.id(), name: '', betrag: 0, intervall: 'monat', kuendigenBis: '', vertragsende: '', monatlichKuendbar: false, gekuendigt: false, notiz: '', erstellt: Z.heute() };
    v.fotos = (v.fotos || []).slice(); const altBetrag = alt ? +alt.betrag : null;
    AS.fenster(`<h2 class="disp">${alt ? AS.esc(v.name) : 'Neuer Vertrag'}</h2>
      <div class="feld"><label>Name</label><input id="vf-n" value="${AS.esc(v.name)}" placeholder="z. B. Handyvertrag" maxlength="40"></div>
      <div class="zeile"><div class="feld"><label>Betrag</label><input id="vf-b" data-betrag data-schritt="1" value="${AS.zahlText(v.betrag)}"></div><div class="feld"><label>Wie oft</label><select id="vf-i">${AS.INTERVALLE.map(([k, n]) => `<option value="${k}" ${v.intervall === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <label class="lern2"><input type="checkbox" id="vf-m" ${v.monatlichKuendbar ? 'checked' : ''}> jederzeit oder monatlich kündbar</label>
      <div class="zeile" id="vf-fr"><div class="feld"><label>Kündigen bis</label><input id="vf-k" type="date" value="${v.kuendigenBis || ''}"></div><div class="feld"><label>Vertrag endet</label><input id="vf-e" type="date" value="${v.vertragsende || ''}"></div></div>
      <div class="zeile"><div class="feld"><label>Gruppe</label><select id="vf-gr">${GRUPPEN.map(([k, n]) => `<option value="${k}" ${gruppeVon(v) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="feld"><label>Abbuchung am</label><select id="vf-tag"><option value="">unbekannt</option>${[...Array(31)].map((_, i) => `<option value="${i + 1}" ${+v.tag === i + 1 ? 'selected' : ''}>${i + 1}. des Monats</option>`).join('')}</select></div></div>
      <div class="zeile"><div class="feld"><label>Kundennummer</label><input id="vf-kn" value="${AS.esc(v.kundennr || '')}" maxlength="40" autocomplete="off"></div><div class="feld"><label>Kontakt (Mail oder Telefon)</label><input id="vf-ko" value="${AS.esc(v.kontakt || '')}" maxlength="80" placeholder="kuendigung@…"></div></div>
      <div class="feld"><label>Notiz</label><input id="vf-no" value="${AS.esc(v.notiz || '')}" placeholder="Tarif, Laufzeit …" maxlength="120"></div>
      <div class="feld"><label>Unterlagen</label><div class="vt-fotos" id="vf-fotos"></div></div>
      ${(v.preise || []).length ? `<div class="vt-pv mini">${AS.i('chart-line-up')}Preisverlauf: ${v.preise.map(p => AS.euro(p.betrag, 2) + ' bis ' + fk(p.datum)).join(' · ')} · jetzt ${AS.euro(v.betrag, 2)}</div>` : ''}
      ${alt && !v.gekuendigt && monat(v) ? `<div class="vt-pv mini">${AS.i('calculator')}Ohne diesen Vertrag sparst du ${AS.euro(monat(v) * 12, 2)} im Jahr.<button class="btn klein" id="vf-brief">${AS.i('envelope-simple')}Kündigung schreiben</button></div>` : ''}
      ${alt ? `<label class="lern2"><input type="checkbox" id="vf-g" ${v.gekuendigt ? 'checked' : ''}> schon gekündigt</label>` : ''}
      <div class="fuss">${alt ? `<button class="btn rot" id="vf-weg">${AS.i('trash')}</button>` : ''}<span class="platz"></span><button class="btn" data-zu>Abbrechen</button><button class="btn voll" id="vf-ok">${AS.i('check')}Speichern</button></div>`,
      (el, zu) => {
        el.style.width = 'min(560px,100%)';
        const fotos = () => { AS.$('#vf-fotos', el).innerHTML = v.fotos.map(id => { const u = AS.dateiBild && AS.dateiBild(id); return `<span class="vt-fo" ${u ? `style="background-image:url(${u})"` : ''}><button data-fo-auf="${id}" aria-label="Ansehen"></button><button class="rund mini-r" data-fo-weg="${id}" aria-label="Entfernen">${AS.i('x')}</button></span>`; }).join('') + `<label class="vt-fo neu">${AS.i('camera')}<input type="file" accept="image/*" id="vf-fd" hidden></label>`; };
        fotos();
        el.addEventListener('change', async e => { if (e.target.id !== 'vf-fd' || !e.target.files[0]) return; try { v.fotos.push(await AS.bildSpeichernGross(e.target.files[0], 1600)); fotos(); AS.ton('erledigt'); } catch (x) { AS.hinweis('Das Foto ließ sich nicht speichern.'); } });
        el.addEventListener('click', e => { const w = e.target.closest('[data-fo-weg]'); if (w) { const id = w.dataset.foWeg; v.fotos = v.fotos.filter(x => x !== id); fotos(); return; } const au = e.target.closest('[data-fo-auf]'); if (au) { const u = AS.dateiBild(au.dataset.foAuf); if (u) AS.fenster(`<img src="${u}" alt="Unterlage" class="vt-gross"><div class="fuss"><span class="platz"></span><button class="btn voll" data-zu>Schließen</button></div>`, () => {}); } });
        const br = AS.$('#vf-brief', el); if (br) br.onclick = () => { zu(); brief(v.id); };
        const fr = () => AS.$('#vf-fr', el).style.opacity = AS.$('#vf-m', el).checked ? .45 : 1; fr(); AS.$('#vf-m', el).onchange = fr;
        AS.$('#vf-ok', el).onclick = () => {
          v.name = AS.$('#vf-n', el).value.trim(); if (!v.name) { AS.ton('fehler'); AS.$('#vf-n', el).focus(); return; }
          Object.assign(v, { betrag: AS.zahlAus(AS.$('#vf-b', el).value), intervall: AS.$('#vf-i', el).value, monatlichKuendbar: AS.$('#vf-m', el).checked, kuendigenBis: AS.$('#vf-k', el).value, vertragsende: AS.$('#vf-e', el).value, notiz: AS.$('#vf-no', el).value.trim(), icon: iconFuer(v.name), gruppe: AS.$('#vf-gr', el).value, tag: +AS.$('#vf-tag', el).value || 0, kundennr: AS.$('#vf-kn', el).value.trim(), kontakt: AS.$('#vf-ko', el).value.trim() });
          if (alt && altBetrag && Math.abs(altBetrag - v.betrag) >= .01) { v.preise = (v.preise || []).concat({ datum: Z.heute(), betrag: altBetrag }); if (v.betrag > altBetrag) AS.hinweis(`Preis gestiegen: ${AS.euro(monat(v) * 12 - AS.monatlich(altBetrag, v.intervall) * 12, 2)} mehr im Jahr`); }
          if (alt) (alt.fotos || []).filter(id => !v.fotos.includes(id)).forEach(id => AS.dateiLoeschen && AS.dateiLoeschen(id));
          const g = AS.$('#vf-g', el); if (g) v.gekuendigt = g.checked;
          S.aendern(d => { const l = d.vertraege.liste, i = l.findIndex(x => x.id === v.id); if (i >= 0) l[i] = v; else l.push(v); }, 'vertraege');
          AS.ton('erledigt'); zu(); neu();
          if (v.kuendigenBis && !v.gekuendigt) AS.hinweis(`Frist steht im Kalender, Nox erinnert dich vorher`);
        };
        const w = AS.$('#vf-weg', el); if (w) w.onclick = () => { zu(); AS.mitUndo(`Vertrag gelöscht: ${AS.esc(v.name)}`, () => S.aendern(d => d.vertraege.liste = d.vertraege.liste.filter(x => x.id !== v.id), 'vertraege'), neu); neu(); };
      });
  }
  /* Kündigungsschreiben: sofort als Vorlage, auf Wunsch formuliert Nox. Fehlende Angaben bleiben als [Platzhalter]. */
  function briefText(v) {
    const name = (S.d.profil && S.d.profil.name) || '[Dein Name]';
    return `Kündigung ${v.name}${v.kundennr ? ', Kundennummer ' + v.kundennr : ''}

Sehr geehrte Damen und Herren,

hiermit kündige ich meinen Vertrag „${v.name}“ mit der Kundennummer ${v.kundennr || '[Kundennummer]'} fristgerecht zum ${v.vertragsende ? Z.datum(v.vertragsende).toLocaleDateString('de-DE') : 'nächstmöglichen Zeitpunkt'}.

Bitte bestätigen Sie mir die Kündigung und das Vertragsende schriftlich.

Mit freundlichen Grüßen
${name}
[Anschrift]`;
  }
  function brief(id) {
    const v = V().find(x => x.id === id); if (!v) return;
    const mail = /@/.test(v.kontakt || '') ? v.kontakt.trim() : '';
    AS.fenster(`<h2 class="disp">Kündigung ${AS.esc(v.name)}</h2><p class="mini" style="margin-top:-4px">Eine Vorlage. Welche Frist und welche Form (Brief, Mail, Kündigungsbutton) gilt, steht in deinem Vertrag. Text in [eckigen Klammern] noch ersetzen.</p>
      <textarea id="vb-t" class="notiz vt-brief" rows="13">${AS.esc(briefText(v))}</textarea>
      <div class="fuss vt-bf"><button class="btn" id="vb-nox">${AS.i('sparkle')}Nox formuliert</button><span class="platz"></span><button class="btn" id="vb-kopie">${AS.i('copy')}Kopieren</button>${mail ? `<button class="btn voll" id="vb-mail">${AS.i('envelope-simple')}Als Mail</button>` : '<button class="btn voll" data-zu>Fertig</button>'}</div>`,
      (el, zu) => {
        const t = AS.$('#vb-t', el);
        AS.$('#vb-kopie', el).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(t.value).then(() => AS.hinweis('Kopiert'), () => { t.select(); AS.hinweis('Markiert, jetzt kopieren'); }); };
        const m = AS.$('#vb-mail', el); if (m) m.onclick = () => { const z = t.value.split('\n'); location.href = `mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent(z[0])}&body=${encodeURIComponent(z.slice(2).join('\n'))}`; };
        AS.$('#vb-nox', el).onclick = async () => {
          const b = AS.$('#vb-nox', el); b.disabled = true; b.innerHTML = AS.i('sparkle') + 'Nox schreibt …';
          try {
            const r = await AS.kiSchreiben(`Formuliere ein kurzes, sachliches Kündigungsschreiben (Deutsch, Sie-Form) für diesen Vertrag: ${v.name}. Bekannte Angaben: ${v.kundennr ? 'Kundennummer ' + v.kundennr + '; ' : ''}${v.vertragsende ? 'Vertragsende ' + v.vertragsende + '; ' : ''}Absender ${(S.d.profil && S.d.profil.name) || ''}. Erfinde keine Daten, Adressen oder Nummern; was fehlt, schreibst du als [Platzhalter]. Bitte um schriftliche Bestätigung. Erste Zeile ist der Betreff. Keine Erklärungen, nur der Text.`, 700);
            t.value = r.trim(); AS.ton('erledigt');
          } catch (e) { AS.ton('fehler'); AS.hinweis(e.message || 'Nox konnte gerade nicht schreiben.'); }
          b.disabled = false; b.innerHTML = AS.i('sparkle') + 'Nox formuliert';
        };
      });
  }
  function neu() { const y = scrollY; render('still'); scrollTo(0, y); }
  function klick(e) {
    let b = e.target.closest && e.target.closest('[data-v]'), a = b && b.dataset.v;
    if (e._v) { a = e._v; b = { dataset: { id: e._id } }; }
    if (a === 'neu') return fenster(null);
    if (a === 'brief') return brief(b.dataset.id);
    if (a === 'menu') { const v = V().find(x => x.id === b.dataset.id); if (!v) return; AS.fenster(`<h2 class="disp">${AS.esc(v.name)}</h2><p class="mini" style="margin-top:-4px">kündigen bis ${Z.kurz(v.kuendigenBis)} · ${AS.euro(monat(v) * 12, 2)} im Jahr</p>
      <div class="vt-menu"><button class="btn" data-m="brief">${AS.i('envelope-simple')}Kündigung schreiben</button><button class="btn" data-m="behalten">${AS.i('arrow-clockwise')}Behalten, Frist ein Jahr weiter</button><button class="btn voll" data-m="gekuendigt">${AS.i('check')}Habe ich gekündigt</button></div>`, (el, zu) => { el.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (!m) return; zu(); klick({ target: Object.assign(document.createElement('button'), { dataset: {} }), _v: m.dataset.m, _id: v.id }); }); }); return; }
    if (a === 'ck-ja' || a === 'ck-kaum') { const id = b.dataset.id; S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); v.check = { datum: Z.heute(), antwort: a === 'ck-ja' ? 'ja' : 'kaum' }; }, 'vertraege'); AS.ton('klick'); if (a === 'ck-kaum') { const v = V().find(x => x.id === id); AS.hinweis(v.monatlichKuendbar ? 'Monatlich kündbar, du kannst es gleich kündigen.' : v.kuendigenBis ? 'Kündbar bis ' + Z.kurz(v.kuendigenBis) + '. Die Vorlage ist offen.' : 'Trag die Kündigungsfrist ein, dann erinnere ich dich rechtzeitig.'); brief(id); } neu(); return; }
    if (a === 'ziel') { const zid = AS.$('#vt-ziel', st.main).value, sum = V().filter(v => st.weg[v.id] && !v.gekuendigt).reduce((s, v) => s + monat(v), 0), betrag = Math.round(sum * 100) / 100; S.aendern(d => { const z = d.geld.sparziele.find(x => x.id === zid); if (!z) return; z.stand = Math.round((z.stand + betrag) * 100) / 100; d.geld.spar = d.geld.spar || []; d.geld.spar.push({ id: S.id(), datum: Z.heute(), betrag, ziel: zid }); }, 'geld'); AS.ton('erledigt'); AS.hinweis(`${AS.euro(betrag, 2)} zurückgelegt`); neu(); return; }
    if (a === 'gekuendigt') { const id = b.dataset.id; S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); v.gekuendigt = true; }, 'vertraege'); AS.ton('erledigt'); AS.hinweis('Als gekündigt markiert. Trag das Vertragsende ein, wenn du es weißt.'); neu(); return; }
    if (a === 'behalten') { const id = b.dataset.id; S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); const plus = iso => iso ? (+iso.slice(0, 4) + 1) + iso.slice(4) : iso; v.kuendigenBis = plus(v.kuendigenBis); v.vertragsende = plus(v.vertragsende); v.behalten = Z.heute(); }, 'vertraege'); AS.ton('klick'); AS.hinweis('Behalten. Die nächste Frist ist ein Jahr später eingetragen.'); neu(); return; }
    const wg = e.target.closest('[data-weg]'); if (wg) { st.weg[wg.dataset.weg] = !st.weg[wg.dataset.weg]; AS.ton('klick'); neu(); return; }
    const z = e.target.closest('.vt-z,.vt-tp,.vt-tlz'); if (z) fenster(z.dataset.vid);
  }
  AS.vertragOeffnen = id => fenster(id);
  AS.vertraegeMonat = () => V().reduce((s, v) => s + monat(v), 0);
  /* Was im laufenden Monat noch abgebucht wird (nur Verträge mit Abbuchungstag, monatliche Zahlung) */
  AS.vertraegeOffen = () => { const t = Z.datum(Z.heute()).getDate(); return V().filter(v => v.tag > t && v.intervall === 'monat' && monat(v) > 0).reduce((s, v) => s + monat(v), 0); };
  AS.vertraegeListe = () => V().map(v => ({ ...v, monat: monat(v) }));
  AS.vertragAnlegen = i => { const v = { id: S.id(), name: String(i.name).slice(0, 40), betrag: AS.zahlAus(i.betrag), intervall: ['monat', 'jahr', 'quartal', 'halbjahr', 'woche'].includes(i.intervall) ? i.intervall : 'monat', kuendigenBis: /^\d{4}-\d{2}-\d{2}$/.test(i.kuendigen_bis || '') ? i.kuendigen_bis : '', vertragsende: '', monatlichKuendbar: !!i.monatlich_kuendbar, gekuendigt: false, notiz: '' }; v.icon = iconFuer(v.name); S.aendern(d => d.vertraege.liste.push(v), 'vertraege'); return v; };
  /* Wischen: Zeile in „Bald entscheiden“ nach links ziehen = gekündigt (mit Rückgängig) */
  function wischen(m) {
    let z = null, x0 = 0, dx = 0;
    m.onpointerdown = e => { const r = e.target.closest('.vt-fz'); if (!r || e.target.closest('button')) return; z = r; x0 = e.clientX; dx = 0; };
    m.onpointermove = e => { if (!z) return; dx = Math.min(0, e.clientX - x0); if (dx < -6) { z.style.transform = `translateX(${dx}px)`; z.classList.toggle('vt-weg', dx < -80); } };
    m.onpointerup = m.onpointercancel = () => { if (!z) return; const r = z, id = r.dataset.vid; z = null; r.style.transform = ''; r.classList.remove('vt-weg');
      if (dx < -80 && id) { AS.mitUndo('Als gekündigt markiert', () => S.aendern(d => { const v = d.vertraege.liste.find(x => x.id === id); if (v) v.gekuendigt = true; }, 'vertraege'), neu); AS.ton('erledigt'); r.style.opacity = '.3'; } };
  }
  AS.seiten.vertraege = { render(m) { st.main = m; render('auf'); m.onclick = klick; m.oninput = m.onchange = m.onkeydown = null; wischen(m); }, neu: ['vertraege', 'alles'] };
})();
