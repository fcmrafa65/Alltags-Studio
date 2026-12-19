/* Feiertage in Sachsen-Anhalt und ein paar besondere Tage.
   AS.feiertag('2026-12-25') → { name: '1. Weihnachtstag', frei: true, sticker: 'geschenk' } oder null.
   Gesetzliche Feiertage laut Feiertagsgesetz Sachsen-Anhalt; Heiligabend, Silvester, Ostersonntag und Pfingstsonntag sind keine Arbeits-Feiertage (frei: false). */
(function () {
  const cache = {};
  function ostern(j) { // Gaußsche Osterformel (gregorianisch)
    const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(j, monat - 1, tag);
  }
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function jahr(j) {
    if (cache[j]) return cache[j];
    const o = ostern(j), plus = n => { const d = new Date(o); d.setDate(d.getDate() + n); return iso(d); };
    const l = {
      [`${j}-01-01`]: { name: 'Neujahr', frei: true, sticker: 'rakete' },
      [`${j}-01-06`]: { name: 'Heilige Drei Könige', frei: true, sticker: 'stern' },
      [plus(-2)]: { name: 'Karfreitag', frei: true },
      [plus(0)]: { name: 'Ostersonntag', frei: false, sticker: 'ei' },
      [plus(1)]: { name: 'Ostermontag', frei: true, sticker: 'ei' },
      [`${j}-05-01`]: { name: 'Tag der Arbeit', frei: true, sticker: 'blume' },
      [plus(39)]: { name: 'Christi Himmelfahrt', frei: true },
      [plus(49)]: { name: 'Pfingstsonntag', frei: false, sticker: 'blume' },
      [plus(50)]: { name: 'Pfingstmontag', frei: true, sticker: 'blume' },
      [`${j}-10-03`]: { name: 'Tag der Deutschen Einheit', frei: true, sticker: 'herz' },
      [`${j}-10-31`]: { name: 'Reformationstag', frei: true, sticker: 'blatt' },
      [`${j}-12-24`]: { name: 'Heiligabend', frei: false, sticker: 'tanne' },
      [`${j}-12-25`]: { name: '1. Weihnachtstag', frei: true, sticker: 'geschenk' },
      [`${j}-12-26`]: { name: '2. Weihnachtstag', frei: true, sticker: 'stern' },
      [`${j}-12-31`]: { name: 'Silvester', frei: false, sticker: 'rakete' }
    };
    return (cache[j] = l);
  }
  AS.feiertag = d => jahr(+d.slice(0, 4))[d] || null;
  AS.feiertageImMonat = (j, m) => Object.entries(jahr(j)).filter(([d]) => +d.slice(5, 7) === m + 1).sort();
})();
