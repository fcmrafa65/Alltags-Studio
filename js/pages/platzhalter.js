/* Platzhalter für Seiten, die als Nächstes gebaut werden */
(function () {
  const TEXT = {
    kalender: 'Monatsansicht mit kleinen Balken, Klick öffnet den Tag, Doppelklick zoomt rein. Filter, Kategorien und Schnelleingabe.',
    aufgaben: 'Board mit Heute, Diese Woche und Später. Erledigtes darunter als Liste, wöchentlich ins Archiv.',
    journal: 'Tagesseite zum Antippen (Stimmung, Energie, Schlaf, Getränke …) und eine eigene Auswertung.',
    ausbildung: 'Amt mit Stationen-Rad und Berufsschule mit Blockwochen, Stundenplan, Noten und Prüfungen.',
    sport: 'SV Kaiserpfalz und FCM nebeneinander, dazu deine Torwart-Werte.',
    essen: 'Wochenplan, Einkaufsliste nach Läden und Kategorien, Rezepte und Ideen aus deinen Favoriten.',
    ideen: 'Pinnwand mit Karten, Themen, Bildern, Links und Sprachnotizen.',
    projekte: 'Projektkarten mit Fortschritt, Schritten, Material und Deadline.',
    geburtstage: 'Countdown, Personen-Karten, Erinnerungen, Geschenkideen und Glückwunsch-Hilfe.',
    geschenkideen: 'Deine erste eigene Seite, gebaut mit dem Baukasten.',
    archiv: 'Erledigtes und Gelöschtes nach Herkunft sortiert, wird nach 90 Tagen geleert.'
  };
  AS.platzhalter = function (id) {
    const s = AS.alleSeiten().find(x => x[0] === id) || [id, id, 'dots-three'];
    return {
      render(main) {
        main.onclick = main.oninput = main.onkeydown = main.onchange = null;
        main.innerHTML = `<header class="kopf"><h1 class="disp">${s[1]}</h1><div class="datum">kommt bald</div></header>
          <section class="glas bald"><div class="sy">${AS.i(s[2] || 'gift')}</div><h2 class="disp" style="margin:6px 0 0;font-size:40px">Im Bau</h2>
          <p>${TEXT[id] || 'Diese Seite wird im nächsten Schritt gebaut.'}</p><p class="mini">Das Design dazu steht schon, wir bauen Seite für Seite.</p>
          <button class="btn" onclick="location.hash='#/heute'">${AS.i('sun')}Zurück zu Heute</button></section>`;
      },
      neu: []
    };
  };
})();
