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
    zahn: `<path d="M14 10c4-3 7 0 10 0s6-3 10 0 4 10 1 16c-2 4-2 14-5 14-2 0-2-8-6-8s-4 8-6 8c-3 0-3-10-5-14-3-6-3-13 1-16z" fill="#F4F6FA"/><path d="M19 15c2-1 4 0 5 1" stroke="#B9C3D6" stroke-width="1.6" fill="none"/>`,
    pflaster: `<g transform="rotate(-35 24 24)"><rect x="6" y="17" width="36" height="14" rx="7" fill="#F2C09A"/><rect x="18" y="17" width="12" height="14" fill="#E7AA80"/><circle cx="22" cy="22" r="1" fill="#C98A5A"/><circle cx="26" cy="26" r="1" fill="#C98A5A"/><circle cx="26" cy="22" r="1" fill="#C98A5A"/><circle cx="22" cy="26" r="1" fill="#C98A5A"/></g>`,
    popcorn: `<circle cx="17" cy="15" r="6" fill="#FFF4D6"/><circle cx="25" cy="12" r="6" fill="#FFF4D6"/><circle cx="32" cy="16" r="6" fill="#FFF4D6"/><path d="M11 18h26l-4 24H15z" fill="#FF6B6B"/><path d="M19 18l1 24M27 18l-1 24" stroke="#fff" stroke-width="3"/>`,
    note: `<path d="M18 34V12l20-5v22" fill="none" stroke="#B9A6FF" stroke-width="3.4"/><ellipse cx="14" cy="34" rx="6" ry="4.6" fill="#B9A6FF"/><ellipse cx="34" cy="29" rx="6" ry="4.6" fill="#B9A6FF"/>`,
    pizza: `<path d="M8 12c10-5 22-5 32 0L24 42z" fill="#FFC94D"/><path d="M8 12c10-5 22-5 32 0l-2 4c-9-4-19-4-28 0z" fill="#E3A55C"/><circle cx="20" cy="21" r="2.6" fill="#FF6B6B"/><circle cx="28" cy="24" r="2.6" fill="#FF6B6B"/><circle cx="24" cy="31" r="2.2" fill="#FF6B6B"/>`,
    koffer: `<rect x="9" y="15" width="30" height="24" rx="4" fill="#4FA3FF"/><path d="M19 15v-4h10v4" fill="none" stroke="#2E6FB8" stroke-width="3"/><path d="M9 25h30" stroke="#2E6FB8" stroke-width="2"/><rect x="21" y="23" width="6" height="5" rx="1" fill="#FFD166"/>`,
    ballon: `<ellipse cx="22" cy="18" rx="10" ry="12" fill="#FF6B8A"/><ellipse cx="31" cy="21" rx="8" ry="10" fill="#FFD166"/><path d="M22 30c1 4-2 7 0 12M31 31c-1 4 1 7-1 11" fill="none" stroke="#E9EEF5" stroke-width="1.6"/>`,
    stift: `<g transform="rotate(40 24 24)"><rect x="19" y="5" width="10" height="28" rx="2" fill="#FFC94D"/><rect x="19" y="5" width="10" height="5" rx="2" fill="#FF8FA6"/><path d="M19 33h10l-5 9z" fill="#F2C09A"/><path d="M22.5 39h3l-1.5 3z" fill="#1d2330"/></g>`,
    schere: `<circle cx="14" cy="34" r="5" fill="none" stroke="#FF8FC8" stroke-width="3.4"/><circle cx="26" cy="38" r="5" fill="none" stroke="#FF8FC8" stroke-width="3.4"/><path d="M17 30L38 8M23 34L40 14" stroke="#C9D2E0" stroke-width="3.4"/>`,
    karton: `<path d="M8 18l16-7 16 7v18l-16 7-16-7z" fill="#D9A066"/><path d="M8 18l16 7 16-7M24 25v18" fill="none" stroke="#B5794A" stroke-width="2"/><path d="M14 15.5l16 7" stroke="#F2E2C9" stroke-width="3"/>`,
    herz: `<path d="M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z" fill="#FF6B8A"/>`,
    // v0.38: mehr Sticker
    pokal: `<path d="M15 8h18v9a9 9 0 0 1-18 0z" fill="#FFC94D"/><path d="M15 11H9c0 6 3 9 7 9M33 11h6c0 6-3 9-7 9" fill="none" stroke="#FFC94D" stroke-width="3"/><rect x="21" y="25" width="6" height="7" fill="#E5A92E"/><rect x="14" y="32" width="20" height="7" rx="2" fill="#8A5A3C"/><path d="M20 12l2 4" stroke="#FFF1C2" stroke-width="2.4"/>`,
    handschuh: `<path d="M14 40V22c0-2 3-2 3 0v-9c0-2.5 3.5-2.5 3.5 0v-2c0-2.5 3.5-2.5 3.5 0v1c0-2.5 3.5-2.5 3.5 0v3c0-2.5 3.5-2.5 3.5 0v15c0 5-3 9-8 10h-1c-5 0-8-4-8-10z" fill="#5FD39A"/><rect x="13" y="36" width="20" height="7" rx="2" fill="#1d2330"/><path d="M19 28h9" stroke="#E9FFF3" stroke-width="2.4"/>`,
    trikot: `<path d="M16 8l-9 6 4 8 4-2v20h18V20l4 2 4-8-9-6c-1 3-4 5-8 5s-7-2-8-5z" fill="#3B8CFF"/><path d="M16 8c1 3 4 5 8 5s7-2 8-5" fill="none" stroke="#1d2330" stroke-width="2"/><text x="24" y="33" font-size="11" font-weight="800" text-anchor="middle" fill="#fff" stroke="none" font-family="Arial">1</text>`,
    pfeife: `<path d="M8 24a9 9 0 1 0 18 0h14v-7H22a9 9 0 0 0-14 7z" fill="#C9D2E0"/><circle cx="17" cy="25" r="4" fill="#8794a8"/><path d="M36 17v-5" stroke="#FF6B6B" stroke-width="3"/>`,
    akte: `<path d="M8 14a3 3 0 0 1 3-3h9l3 4h14a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#4FA3FF"/><rect x="14" y="20" width="20" height="3" rx="1.5" fill="#DDEEFF"/><rect x="14" y="27" width="14" height="3" rx="1.5" fill="#DDEEFF"/>`,
    stempel: `<rect x="20" y="6" width="8" height="14" rx="4" fill="#C98A5A"/><path d="M13 20h22v8H13z" fill="#FF6B6B"/><rect x="10" y="28" width="28" height="5" rx="2" fill="#8A5A3C"/><rect x="12" y="37" width="24" height="4" rx="2" fill="#FF6B6B" opacity=".6"/>`,
    becher: `<path d="M13 14h22l-3 28H16z" fill="#F2E2C9"/><rect x="11" y="10" width="26" height="5" rx="2" fill="#6B4A35"/><rect x="14.5" y="22" width="19" height="9" fill="#2FA66B"/><circle cx="24" cy="26.5" r="3" fill="#F2E2C9"/>`,
    buch: `<path d="M7 12c6-2 12-1 17 3v26c-5-4-11-5-17-3z" fill="#9B8CFF"/><path d="M41 12c-6-2-12-1-17 3v26c5-4 11-5 17-3z" fill="#7B6BEF"/><path d="M11 18c3-.8 6-.5 9 1M11 24c3-.8 6-.5 9 1" stroke="#E7E2FF" stroke-width="2"/>`,
    laptop: `<rect x="10" y="10" width="28" height="19" rx="3" fill="#2A3142"/><rect x="13" y="13" width="22" height="13" rx="1.5" fill="#6FB8FF"/><path d="M5 33h38l-3 5H8z" fill="#C9D2E0"/><path d="M17 20l3 3 6-6" fill="none" stroke="#fff" stroke-width="2.4"/>`,
    lampe: `<path d="M24 6a11 11 0 0 0-6 20c1.5 1 2 2.5 2 4h8c0-1.5.5-3 2-4A11 11 0 0 0 24 6z" fill="#FFD166"/><rect x="19" y="31" width="10" height="7" rx="2" fill="#C9D2E0"/><path d="M21 41h6" stroke="#C9D2E0" stroke-width="3"/><path d="M20 15a5 5 0 0 1 4-3" fill="none" stroke="#FFF3C8" stroke-width="2.4"/>`,
    hantel: `<rect x="14" y="22" width="20" height="4" rx="2" fill="#8794a8"/><rect x="6" y="14" width="6" height="20" rx="2" fill="#3B8CFF"/><rect x="12" y="17" width="4" height="14" rx="1.5" fill="#2A6BD8"/><rect x="36" y="14" width="6" height="20" rx="2" fill="#3B8CFF"/><rect x="32" y="17" width="4" height="14" rx="1.5" fill="#2A6BD8"/>`,
    schuh: `<path d="M6 30c0-6 2-12 6-14l6 5c3 2 8 2 12 3 7 1 12 3 12 8v4H6z" fill="#FF8C42"/><rect x="6" y="34" width="36" height="5" rx="2" fill="#F4F6FA"/><path d="M15 22l3-2M19 25l3-2M23 27l3-2" stroke="#fff" stroke-width="2"/>`,
    auto: `<path d="M8 28l4-9c1-2 2-3 4-3h16c2 0 3 1 4 3l4 9v8H8z" fill="#FF6B6B"/><path d="M15 19h18l2 6H13z" fill="#BFE3FF"/><circle cx="15" cy="36" r="4" fill="#1d2330"/><circle cx="33" cy="36" r="4" fill="#1d2330"/><rect x="9" y="28" width="5" height="3" rx="1" fill="#FFE08A"/><rect x="34" y="28" width="5" height="3" rx="1" fill="#FFE08A"/>`,
    haus: `<path d="M8 22L24 9l16 13v18H8z" fill="#FFB86A"/><path d="M5 23L24 7l19 16" fill="none" stroke="#C0392B" stroke-width="4"/><rect x="20" y="28" width="8" height="12" rx="1.5" fill="#8A5A3C"/><rect x="12" y="25" width="6" height="6" rx="1" fill="#BFE3FF"/><rect x="30" y="25" width="6" height="6" rx="1" fill="#BFE3FF"/>`,
    pflanze: `<path d="M15 30h18l-2 12H17z" fill="#D9734A"/><path d="M24 30V18" stroke="#2FA66B" stroke-width="3"/><path d="M24 22c-6 0-10-4-10-10 6 0 10 4 10 10zM24 19c0-6 4-10 10-10 0 6-4 10-10 10z" fill="#43C463"/>`,
    regenbogen: `<g fill="none" stroke-width="4"><path d="M8 34a16 16 0 0 1 32 0" stroke="#FF6B6B"/><path d="M12 34a12 12 0 0 1 24 0" stroke="#FFD166"/><path d="M16 34a8 8 0 0 1 16 0" stroke="#5FD39A"/><path d="M20 34a4 4 0 0 1 8 0" stroke="#6FB8FF"/></g><circle cx="10" cy="36" r="4" fill="#F4F6FA"/><circle cx="38" cy="36" r="4" fill="#F4F6FA"/>`,
    wolke: `<path d="M14 36a8 8 0 0 1-1-16 11 11 0 0 1 21-2 7 7 0 0 1 1 18z" fill="#E9EEF5"/><circle cx="20" cy="28" r="1.5" fill="#1d2330"/><circle cx="28" cy="28" r="1.5" fill="#1d2330"/><path d="M21 32c2 1.5 4 1.5 6 0" fill="none" stroke="#1d2330" stroke-width="1.6"/>`,
    mond: `<path d="M30 7a17 17 0 1 0 11 27A14 14 0 0 1 30 7z" fill="#FFD166"/><circle cx="20" cy="22" r="2" fill="#E5B84A"/><circle cx="17" cy="31" r="1.4" fill="#E5B84A"/><path d="M38 10l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFF3C8"/>`,
    apfel: `<path d="M24 16c-3-3-13-3-13 9 0 9 6 15 10 15 2 0 2-1 3-1s1 1 3 1c4 0 10-6 10-15 0-12-10-12-13-9z" fill="#FF5A5F"/><path d="M24 16c0-4 2-7 5-8" fill="none" stroke="#8A5A3C" stroke-width="2.4"/><path d="M26 12c2-4 7-4 9-2-2 3-6 4-9 2z" fill="#43C463"/><path d="M15 23c1-3 3-4 5-4" stroke="#FFC2C4" stroke-width="2.4" fill="none"/>`,
    katze: `<path d="M10 14l6 6h16l6-6v16c0 7-6 12-14 12S10 37 10 30z" fill="#FFB86A"/><circle cx="19" cy="28" r="2" fill="#1d2330"/><circle cx="29" cy="28" r="2" fill="#1d2330"/><path d="M22 33l2 1.5 2-1.5" fill="none" stroke="#1d2330" stroke-width="1.6"/><path d="M8 30h7M8 34h7M33 30h7M33 34h7" stroke="#fff" stroke-width="1.2"/>`,
    hund: `<ellipse cx="24" cy="28" rx="12" ry="12" fill="#C98A5A"/><path d="M12 18c-4 2-5 10-2 14l4-3zM36 18c4 2 5 10 2 14l-4-3z" fill="#8A5A3C"/><circle cx="19.5" cy="26" r="2" fill="#1d2330"/><circle cx="28.5" cy="26" r="2" fill="#1d2330"/><ellipse cx="24" cy="32" rx="3.5" ry="2.5" fill="#1d2330"/><path d="M24 34.5v3" stroke="#FF8FA6" stroke-width="2.6"/>`,
    kamera: `<rect x="7" y="15" width="34" height="23" rx="5" fill="#2A3142"/><rect x="16" y="10" width="12" height="6" rx="2" fill="#2A3142"/><circle cx="24" cy="27" r="8" fill="#6FB8FF"/><circle cx="24" cy="27" r="4" fill="#1d2330"/><circle cx="35" cy="20" r="1.8" fill="#FFD166"/>`,
    gamepad: `<path d="M12 16h24c5 0 8 5 8 12 0 6-3 10-7 10-3 0-5-4-7-6H18c-2 2-4 6-7 6-4 0-7-4-7-10 0-7 3-12 8-12z" fill="#9B8CFF"/><path d="M14 22v8M10 26h8" stroke="#fff" stroke-width="3"/><circle cx="32" cy="23" r="2.2" fill="#FFD166"/><circle cx="36" cy="28" r="2.2" fill="#FF6B6B"/>`,
    kopfhoerer: `<path d="M9 30v-5a15 15 0 0 1 30 0v5" fill="none" stroke="#2A3142" stroke-width="4"/><rect x="6" y="27" width="9" height="13" rx="3.5" fill="#FF6FB0"/><rect x="33" y="27" width="9" height="13" rx="3.5" fill="#FF6FB0"/>`,
    brezel: `<path d="M24 22c-4-8-16-8-16 2 0 6 5 9 9 9 3 0 5-2 7-5 2 3 4 5 7 5 4 0 9-3 9-9 0-10-12-10-16-2zM17 33l-4 6M31 33l4 6" fill="none" stroke="#B5652B" stroke-width="5"/><circle cx="16" cy="20" r="1" fill="#fff"/><circle cx="31" cy="21" r="1" fill="#fff"/><circle cx="24" cy="27" r="1" fill="#fff"/>`,
    geld: `<rect x="6" y="14" width="36" height="20" rx="3" fill="#5FD39A"/><circle cx="24" cy="24" r="6" fill="#2FA66B"/><text x="24" y="28" font-size="10" font-weight="800" text-anchor="middle" fill="#E9FFF3" stroke="none" font-family="Arial">€</text><circle cx="11" cy="24" r="1.6" fill="#2FA66B"/><circle cx="37" cy="24" r="1.6" fill="#2FA66B"/>`,
    sparschwein: `<ellipse cx="24" cy="28" rx="15" ry="11" fill="#FF8FB8"/><path d="M14 20l-3-6 7 3z" fill="#FF8FB8"/><rect x="20" y="15" width="8" height="2.6" rx="1.3" fill="#C2557E"/><ellipse cx="38" cy="29" rx="3.5" ry="3" fill="#FF6FA0"/><circle cx="31" cy="25" r="1.4" fill="#1d2330"/><rect x="14" y="36" width="4" height="6" rx="1" fill="#FF6FA0"/><rect x="28" y="36" width="4" height="6" rx="1" fill="#FF6FA0"/>`,
    feuer: `<path d="M24 6c2 7 11 11 11 22a11 11 0 0 1-22 0c0-6 3-9 5-11 0 4 2 6 4 6-2-6 0-12 2-17z" fill="#FF8C42"/><path d="M24 24c1 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3-1-3 0-5 1-7z" fill="#FFD166"/>`,
    blitz: `<path d="M27 5L11 27h11l-3 16 18-24H25z" fill="#FFD166"/>`,
    krone: `<path d="M8 16l8 8 8-12 8 12 8-8-3 20H11z" fill="#FFC94D"/><rect x="11" y="35" width="26" height="5" rx="2" fill="#E5A92E"/><circle cx="24" cy="27" r="2.4" fill="#FF6B6B"/><circle cx="16" cy="29" r="1.8" fill="#6FB8FF"/><circle cx="32" cy="29" r="1.8" fill="#6FB8FF"/>`,
    kerze: `<rect x="18" y="20" width="12" height="20" rx="2" fill="#FF6B6B"/><path d="M24 7c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#FFD166"/><path d="M24 16v4" stroke="#1d2330" stroke-width="1.6"/><path d="M14 40h20" stroke="#2FA66B" stroke-width="4"/>`,
    hase: `<path d="M17 20c-3-8-2-14 1-14s4 7 3 14zM31 20c3-8 2-14-1-14s-4 7-3 14z" fill="#F4F6FA"/><ellipse cx="24" cy="30" rx="11" ry="10" fill="#F4F6FA"/><circle cx="20" cy="28" r="1.6" fill="#1d2330"/><circle cx="28" cy="28" r="1.6" fill="#1d2330"/><path d="M22.5 32h3l-1.5 1.5z" fill="#FF8FA6"/><path d="M18.5 12v6M29.5 12v6" stroke="#FFC2D6" stroke-width="2"/>`,
  };
  AS.sticker = (n, cls = '') => S[n] ? `<svg class="stk ${cls}" viewBox="0 0 48 48" aria-hidden="true">${R}${S[n]}</g></svg>` : '';
  AS.STICKER_NAMEN = Object.keys(S);
  /* Passender Sticker zu einem Termin, nur für besondere Anlässe (keine Wiederholungen, keine Alltagskategorien) */
  const REGELN = [
    ['ballon', /\b(party|feier|fete|hochzeit|jubil|silvesterparty|abschluss(feier|ball))/],
    ['ball', /(fu(ß|ss)ball|\bspiel\b|heimspiel|ausw(ä|ae)rts|turnier|\bfcm\b|derby)/],
    ['zahn', /zahnarzt|zahn/],
    ['pflaster', /\b(arzt|ärztin|praxis|physio|impf|krankenhaus|klinik|blutabnahme)/],
    ['popcorn', /\b(kino|film)/],
    ['note', /\b(konzert|festival|musik|band\b|oper|musical)/],
    ['pizza', /(essen gehen|restaurant|pizza|burger|döner|grillen|brunch|dinner)/],
    ['koffer', /\b(urlaub|reise|flug|flughafen|hotel|ausflug)/],
    ['stift', /(klausur|prüfung|pruefung|klassenarbeit|abgabe|test\b)/],
    ['schere', /(friseur|frisör|haare schneiden)/],
    ['karton', /(umzug|umziehen)/],
    ['herz', /\b(date|jahrestag|valentin)/],
    ['pokal', /\b(finale|endspiel|siegerehrung|meisterschaft|pokal)/],
    ['pfeife', /\b(training|schiri|schiedsricht)/],
    ['buch', /\b(lernen|lerngruppe|bibliothek|lesen)\b/],
    ['auto', /\b(werkstatt|tüv|tuev|reifenwechsel|fahrstunde|führerschein|fuehrerschein)/],
    ['geld', /\b(gehalt|steuer|bank|finanzamt)/],
    ['kerze', /\b(advent)/],
    ['hund', /\b(tierarzt|gassi)/],
    ['kamera', /\b(fotoshooting|shooting|passbild)/],
    ['gamepad', /\b(zocken|lan|gaming)/]
  ];
  AS.terminSticker = function (t) {
    if (!t || t.wdh || /^v-(gw|pj|b)-/.test(String(t.id)) || String(t.id).includes('~')) return null;
    if (String(t.id).startsWith('v-g-')) return 'kuchen';
    if (String(t.id).startsWith('v-r-')) return 'koffer';
    const text = ((t.titel || '') + ' ' + (t.notiz || '')).toLowerCase();
    for (const [n, re] of REGELN) if (re.test(text)) return n;
    return null;
  };
  // In einer Liste höchstens einen Sticker zeigen: beim ersten passenden Termin
  AS.listenSticker = function (liste) { for (const t of liste) { const n = AS.terminSticker(t); if (n) return { id: t.id, n }; } return null; };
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
