/* Kleine, selbst gezeichnete Sticker für Kalender und Monatskopf.
   AS.sticker('ball') liefert ein SVG. AS.saisonSticker(monat, jahr) liefert passende Sticker für den Monatskopf. */
(function () {
  const R = '<g stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke">';
  const S = {
    ball: `<circle cx="24" cy="24" r="17" fill="#F4F6FA"/><clipPath id="stk-ball"><circle cx="24" cy="24" r="17"/></clipPath><g clip-path="url(#stk-ball)" stroke="none" fill="#1d2330"><path d="M24.0 17.8 L29.9 22.1 L27.6 29.0 L20.4 29.0 L18.1 22.1z"/><path d="M36.8 6.4 L39.0 13.4 L33.1 17.7 L27.2 13.4 L29.5 6.4zM42.4 23.8 L44.6 30.7 L38.7 35.0 L32.8 30.7 L35.1 23.8zM27.6 34.5 L29.9 41.4 L24.0 45.7 L18.1 41.4 L20.4 34.5zM12.9 23.8 L15.2 30.7 L9.3 35.0 L3.4 30.7 L5.6 23.8zM18.5 6.4 L20.8 13.4 L14.9 17.7 L9.0 13.4 L11.2 6.4z"/></g>`,
    tanne: `<path d="M24 6l9 12h-5l8 10h-6l8 10H10l8-10h-6l8-10h-5z" fill="#2FA66B"/><rect x="21" y="38" width="6" height="6" rx="1.5" fill="#8A5A3C"/><circle cx="20" cy="24" r="2" fill="#FFD166"/><circle cx="28" cy="31" r="2" fill="#FF6B6B"/><circle cx="26" cy="17" r="1.8" fill="#6FB8FF"/>`,
    geschenk: `<rect x="9" y="20" width="30" height="20" rx="3" fill="#FF6B8A"/><rect x="7" y="14" width="34" height="8" rx="2.5" fill="#FF8FA6"/><rect x="21.5" y="14" width="5" height="26" fill="#FFD166"/><path d="M24 14c-3-6-10-6-9-2s6 2 9 2c3 0 8 2 9-2s-6-4-9 2z" fill="#FFD166"/>`,
    stern: `<path d="M24 6l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L24 33.2 13.1 39.2l2.4-12.1-9-8.4 12.2-1.5z" fill="#FFD166"/><circle cx="20" cy="22" r="1.6" fill="#7a5a10"/><circle cx="28" cy="22" r="1.6" fill="#7a5a10"/>`,
    flocke: `<g stroke="#9FD3FF" stroke-width="3.2" fill="none"><path d="M24 7v34M9.3 15.5l29.4 17M9.3 32.5l29.4-17"/><path d="M24 12l-4-4M24 12l4-4M24 36l-4 4M24 36l4 4" stroke-width="2.6"/></g><circle cx="24" cy="24" r="3.5" fill="#DDF0FF"/>`,
    schneemann: `<circle cx="24" cy="32" r="10" fill="#F4F6FA"/><circle cx="24" cy="16" r="7" fill="#F4F6FA"/><path d="M24 16l6 1.5-6 1.2z" fill="#FF9A3C"/><circle cx="21.5" cy="14" r="1.1" fill="#1d2330"/><circle cx="26.5" cy="14" r="1.1" fill="#1d2330"/><path d="M15 21h18v3H15z" fill="#4FA3FF"/><circle cx="24" cy="30" r="1.2" fill="#1d2330"/><circle cx="24" cy="35" r="1.2" fill="#1d2330"/>`,
    tasse: `<path d="M11 18h22v12a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" fill="#C98A5A"/><path d="M33 21h3a4 4 0 0 1 0 8h-3" fill="none" stroke="#C98A5A" stroke-width="3"/><path d="M17 8c-2 3 2 4 0 7M23 7c-2 3 2 4 0 7M29 8c-2 3 2 4 0 7" fill="none" stroke="#E9EEF5" stroke-width="2"/>`,
    ei: `<ellipse cx="24" cy="26" rx="12" ry="15" fill="#B9A6FF"/><path d="M12.4 23l4-3 4 3 4-3 4 3 4-3 3.6 2.6" fill="none" stroke="#FFD166" stroke-width="2.4"/><circle cx="19" cy="31" r="2" fill="#FF8FA6"/><circle cx="27" cy="33" r="2" fill="#6FD3A6"/>`,
    kueken: `<circle cx="24" cy="27" r="13" fill="#FFD166"/><circle cx="20" cy="24" r="1.6" fill="#1d2330"/><circle cx="28" cy="24" r="1.6" fill="#1d2330"/><path d="M22 28l2 3 2-3z" fill="#FF9A3C"/><path d="M20 14c2-4 6-4 8 0" fill="#FFD166"/>`,
    blume: `${[0, 72, 144, 216, 288].map(r => `<ellipse cx="24" cy="13" rx="6" ry="8" fill="#FF8FC8" transform="rotate(${r} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="6" fill="#FFD166"/>`,
    sonne: `<g fill="#FFC94D">${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<path d="M24 3l3 7h-6z" transform="rotate(${r} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="11" fill="#FFD166"/><circle cx="20.5" cy="22.5" r="1.4" fill="#7a5a10"/><circle cx="27.5" cy="22.5" r="1.4" fill="#7a5a10"/><path d="M20.5 27c2 2 5 2 7 0" fill="none" stroke="#7a5a10" stroke-width="1.6"/>`,
    eis: `<path d="M16 22l8 22 8-22z" fill="#E3A55C"/><circle cx="19" cy="18" r="7" fill="#FF8FA6"/><circle cx="29" cy="18" r="7" fill="#9FE1CB"/><circle cx="24" cy="11" r="7" fill="#FFF1C2"/>`,
    blatt: `<path d="M10 38C10 18 22 8 40 8c0 18-10 30-30 30z" fill="#FF9A3C"/><path d="M12 36L34 14" stroke="#B5561A" stroke-width="2" fill="none"/>`,
    kuerbis: `<ellipse cx="24" cy="28" rx="15" ry="12" fill="#FF8A3C"/><path d="M24 16v-6" stroke="#3E8E4F" stroke-width="3"/><path d="M18 18c-2 6-2 14 0 20M30 18c2 6 2 14 0 20" stroke="#D9661E" stroke-width="1.6" fill="none"/>`,
    schirm: `<path d="M6 24a18 18 0 0 1 36 0z" fill="#6FB8FF"/><path d="M24 24v13a3 3 0 0 1-6 0" fill="none" stroke="#E9EEF5" stroke-width="2.4"/>`,
    rakete: `<path d="M24 5c8 6 9 18 4 26h-8c-5-8-4-20 4-26z" fill="#E9EEF5"/><circle cx="24" cy="18" r="3.6" fill="#4FA3FF"/><path d="M20 31l-6 6 7-1zM28 31l6 6-7-1z" fill="#FF6B6B"/><path d="M22 33h4l-2 9z" fill="#FFC94D"/>`,
    kuchen: `<rect x="9" y="22" width="30" height="16" rx="3" fill="#F7C7A0"/><path d="M9 26c4 3 7-2 10 1s7-2 10 1 7-2 10 1v-3H9z" fill="#FF8FC8"/><rect x="22.5" y="12" width="3" height="10" rx="1" fill="#6FB8FF"/><path d="M24 6c2 2.5 2 4.5 0 5.5-2-1-2-3 0-5.5z" fill="#FFC94D"/>`,
    herz: `<path d="M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z" fill="#FF6B8A"/>`
  };
  AS.sticker = (n, cls = '') => S[n] ? `<svg class="stk ${cls}" viewBox="0 0 48 48" aria-hidden="true">${R}${S[n]}</g></svg>` : '';
  AS.STICKER_NAMEN = Object.keys(S);
  AS.saisonSticker = function (m, j) {
    if (m === 11) return ['tanne', 'geschenk', 'stern', 'flocke'];
    if (m === 0) return ['flocke', 'schneemann', 'rakete'];
    if (m === 1) return ['flocke', 'tasse', 'herz'];
    // Ostern fällt in März oder April
    if (m === 2 || m === 3) { const o = AS.feiertageImMonat ? AS.feiertageImMonat(j, m).some(([, f]) => f.name === 'Ostersonntag') : false; return o ? ['ei', 'kueken', 'blume'] : ['blume', 'schirm', 'kueken']; }
    if (m === 4 || m === 5) return ['blume', 'sonne', 'ball'];
    if (m === 6 || m === 7) return ['sonne', 'eis', 'ball'];
    if (m === 8) return ['blatt', 'schirm', 'ball'];
    if (m === 9) return ['kuerbis', 'blatt', 'schirm'];
    return ['blatt', 'tasse', 'schirm'];
  };
})();
