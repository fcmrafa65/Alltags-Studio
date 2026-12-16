/* Schönere Eingabefelder
   · Beschriftung im Feld: Die Beschriftung sitzt im Feld und rutscht beim Tippen nach oben (spart Platz).
     Wird automatisch auf einfache Felder in allen Fenstern angewendet, ohne jedes Fenster umzubauen.
   · Betragsfeld: Felder mit data-betrag bekommen €-Zeichen, Plus/Minus und Zahlentastatur. */
(function () {
  const TEXTARTIG = /^(text|email|tel|url|number|search|password|)$/;
  function schweben(feld) {
    if (feld.classList.contains('fl2') || feld.dataset.flach) return;
    const kinder = [...feld.children];
    if (kinder.length !== 2) return;
    const [lab, ein] = kinder;
    if (lab.tagName !== 'LABEL' || lab.children.length) return;
    const art = ein.tagName === 'INPUT' ? (ein.getAttribute('type') || '') : ein.tagName;
    if (ein.tagName === 'INPUT' && !TEXTARTIG.test(art) && !/^(date|time|datetime-local|month)$/.test(art)) return;
    if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(ein.tagName) || ein.dataset.betrag != null) return;
    if (!ein.id) ein.id = 'f-' + Math.random().toString(36).slice(2, 8);
    lab.htmlFor = ein.id;
    if (!ein.getAttribute('placeholder')) ein.setAttribute('placeholder', ' ');
    feld.classList.add('fl2'); if (ein.tagName === 'SELECT' || /^(date|time|datetime-local|month)$/.test(art)) feld.classList.add('fest');
    if (ein.tagName === 'TEXTAREA') feld.classList.add('fl2-ta');
    feld.appendChild(lab); // Beschriftung hinter das Feld, damit sie per CSS reagieren kann
  }
  function betrag(inp) {
    if (inp.dataset.betragFertig) return; inp.dataset.betragFertig = '1';
    inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('autocomplete', 'off');
    const schritt = +inp.dataset.schritt || 5;
    const box = document.createElement('div'); box.className = 'bf2';
    inp.parentNode.insertBefore(box, inp);
    box.innerHTML = `<button type="button" class="bf2-k" data-bf="-" aria-label="${schritt} Euro weniger">−</button><span class="bf2-f"></span><button type="button" class="bf2-k" data-bf="+" aria-label="${schritt} Euro mehr">+</button>`;
    box.querySelector('.bf2-f').append(inp, Object.assign(document.createElement('span'), { className: 'bf2-e', textContent: '€' }));
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-bf]'); if (!b) return;
      const v = AS.zahlAus(inp.value), n = Math.max(0, Math.round((v + (b.dataset.bf === '+' ? schritt : -schritt)) / schritt) * schritt);
      inp.value = AS.zahlText(n) || '0'; inp.dispatchEvent(new Event('input', { bubbles: true })); AS.ton && AS.ton('klick');
      if (navigator.vibrate && S().einstellungen.bedienung && S().einstellungen.bedienung.haptik) navigator.vibrate(6);
    });
  }
  const S = () => AS.store.d;
  function anwenden(wurzel) {
    if (!wurzel || !wurzel.querySelectorAll) return;
    wurzel.querySelectorAll('[data-betrag]').forEach(betrag);
    wurzel.querySelectorAll('.feld').forEach(schweben);
  }
  AS.felderAnwenden = anwenden;
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof HTMLElement && (n.classList.contains('schleier') || n.querySelector && n.querySelector('.feld, [data-betrag]'))) anwenden(n); }).observe(document.body, { childList: true, subtree: true });
})();
