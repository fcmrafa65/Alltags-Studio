# Alltags-Studio

Rafas persönliche Organisations-App als Web-App (PWA). Läuft im Browser und lässt sich auf iPhone, iPad und Windows wie eine normale App installieren.

**Stand:** Version 0.23, Weihnachtsmodus, Version 0.22: Handy-Bedienung überarbeitet, Glas-Leiste, Holo-Karten, Version 0.21: neue Widgets, Kreismenü, Drehrad, Brett für Ideen, Version 0.20: KI-Schlüssel auf dem Server, Sync-Anzeige, Getränke in Litern, mehr 3D und schnellere Bedienung, Push-Erinnerungen und Dateien in der Cloud, Sync über Supabase,, Nox versteht Änderungen, Kalender mit mehrtägigen Terminen, freie Kategorien, ElevenLabs

## Neu in v0.48 (Aufgeräumt)

- **Lernkarten** im Prüfungsbereich sind raus. „Nox fragt ab“, Probeprüfung und Fehlerheft bleiben. Alte Karten bleiben unsichtbar in den Daten.
- **Doppelte Widgets sind raus:** altes Getränke-Widget (das mit den Gläsern bleibt), „Woche in 3D“ und „Notiz“.
- **Kopf frei speichert jetzt:** Der Text bleibt auf allen Geräten stehen, bis du ihn sortierst. Die alte Notiz steht dort drin.
- **Seite „Website“ ist raus:** Eigene Schritte, Lernpfad und Adresse ziehen als Projekt „Meine Website“ nach Projekte, Inspirationen als verknüpfte Ideen nach Ideen.

## Neu in v0.47 (Design)

- **Plus in der Handy-Leiste:** Schnell eintragen sitzt jetzt in der unteren Leiste, Nox gleitet beim Scrollen zur Seite.
- **Karten so hoch wie ihr Inhalt (PC):** keine leeren Flächen mehr auf Heute, selbst gewählte Größen gelten als Mindesthöhe.
- **Tagesablauf:** zeigt, was gerade läuft, wie lange frei ist oder den nächsten Termin der kommenden Tage.
- **Kalender am Handy:** Schule, Urlaub und Co. als farbiger Strich statt abgeschnittenem Text.
- **Einfarbige Symbole** in den Stilen Planer und Himmel.
- **Hell/Dunkel als Kreis** vom angetippten Knopf aus.
- Enthält die Korrekturen aus v0.45.3 und v0.45.4 (flüssiger, Kalender-Labels).

## Neu in v0.46 (Hell-Modus)

- **v0.46.1, schnellerer Start:** Supabase-Bibliothek, Weihnachtsbild und Aufgaben-Seite laden erst nach dem ersten Bild, alle Stylesheets als eine verkleinerte Datei (`css/app.bundle.css`), Schriften auf die genutzten Stärken gekürzt (Archivo 87 → 60 KB, Inter 47 → 43 KB), Offline-Speicher lädt unveränderte Dateien nicht mehr bei jedem Start neu, das große Symbol-Paket nur noch bei Bedarf, Nox-Kern in Ruhe mit 30 statt 60 Bildern pro Sekunde. Gemessen am gedrosselten Handy: erster Start 3,4 → 2,9 s, jeder weitere Start 0,79 → 0,65 s bis Heute steht.
- **Hell und Dunkel** (Studio → Aussehen): Dunkel, Hell, wie das Gerät (folgt iPhone, iPad und Windows) oder nach Tageszeit (hell zwischen Sonnenauf- und -untergang über Magdeburg, ohne Internet berechnet). Nox versteht „mach hell“, „dunkel bitte“, „wie das Handy“ und „nach Tageszeit“. Der Wechsel blendet weich über, bei „Weniger Bewegung“ sofort.
- **Für jeden Stil:** Standard hell mit sanftem Licht in deiner Akzentfarbe, Planer in Papierweiß mit schwarzen schmalen Zahlen, Himmel als Taghimmel mit weißen Wolken und weißem Glas.
- **Hintergrundbilder und Weihnachtsszene** bleiben sichtbar, unter einem hellen Schleier (der Regler „Abdunkeln“ steuert die Stärke).
- **Lesbarkeit geprüft:** Alle Seiten wurden in allen drei Stilen automatisch auf Kontrast gemessen und nachgebessert.
- **Technik:** `css/hell.css` (von Hand) und `css/hell-auto.css` (erzeugt von `werkzeuge/hell_erzeugen.py`, nach Änderungen an app.css neu laufen lassen). Der Dunkel-Modus ist unverändert.

## Neu in v0.45 (Stil Himmel, Edits, Getränke-Regal)

- **v0.45.2, Sicherheit:** Sicherheitsregel (CSP) gegen eingeschleuste Skripte, Unterlagen in der Ausbildung nur noch als PDF, Foto oder Office-Datei mit Inhaltsprüfung und sicherem Öffnen, Nox darf ohne deinen ausdrücklichen Wunsch höchstens 2 Einträge pro Anfrage löschen und behandelt Text in deinen Daten nie als Anweisung, Geheimnis-Check in GitHub bei jedem Push, Kategorien-Absturz behoben.
- **v0.45.1, Korrekturen nach der Fehleranalyse:** Himmel-Glas mit kräftigerem Blauton (weiße Schrift jetzt mindestens 4,5 : 1 auch über dem Abendrot), Bibliothek am Handy in 3 Spalten, „Läuft gut“ mit Namen und Zahlen unter den Balken und nur noch für Online-Edits, Getränke-Widget in kleiner Größe kompakt mit Wisch-Hinweis, Begrüßung ohne doppeltes Datum, Posting-Plan mit echtem „+“-Knopf pro Tag statt verschachtelter Schaltflächen.
- **Stil „Himmel“** (Studio → Aussehen → Stil): Abendhimmel von Blau zu Pfirsich mit ziehenden Wolken, helles Glas, Apple-Systemschrift (auf Windows Inter). Am Handy stehen die Wolken still und das Glas ist weniger unscharf. Eigene Hintergrundbilder und die Weihnachtsszene ruhen in diesem Stil. Datei: `css/stil-himmel.css`.
- **Edits im Kreativ-Studio**: Edit-Bibliothek mit Vorschaubildern (eigenes Bild oder Farbverlauf), Filter nach Stand, Posting-Plan für 14 Tage (Tag antippen zum Einplanen), neue Felder Stil, „Posten geplant am“ und Aufrufe. „Läuft gut“ erscheint nur, wenn du Aufrufe von Hand einträgst. Es werden keine Videos gespeichert.
- **Vier neue Widgets**: Begrüßung mit Eingabe („Was willst du heute schneiden?“ legt eine Idee an), Gerade dran (Edit in Arbeit mit Fortschritt), Posting-Plan und Edit-Bibliothek. Gemeinsamer Code in `js/edits.js`.
- **Getränke-Regal** statt Wasserglas: ein Gefäß pro Getränk aus Journal → Getränke, mit deinen Farben, Portionen, Zielen und Limits. Spezi & Co. mit Bläschen, Kaffee & Co. als Tasse mit Dampf, über dem Limit roter Rand.

## Neu in v0.44 (Stil Planer, neue Widgets)

- **Stile zur Auswahl** (Studio → Aussehen → Stil): „Standard“ bleibt unverändert, neu ist „Planer“ (dunkel, Leuchten, schmale Zahlen). Jeder Stil steckt in eigenen Dateien (`css/stil-planer.css`).
- **Eigene Akzentfarbe** über das Farbrad, in jedem Stil.
- **Schriften** im Planer: Anton für Zahlen und Titel, JetBrains Mono für Labels, Inter für Text (alle lokal in `fonts/`, OFL-Lizenz).
- **Acht neue Widgets** im Baukasten (Heute → Bearbeiten), nutzbar in jedem Stil: Kopf frei (Gedanken einsortieren), Top 3, Wasser, Schlaf, Fokus-Timer, Lebensrad, Woche (Termine ziehen) und Jahr in Pixeln.
- **Bedienung pro Gerät**: am Handy Termine mit langem Drücken ziehen, große Griffe, kein Hover; am PC Maus und Hover-Leuchten.
- **Animationen** (Welle im Glas, Balken, Pixel-Welle, Sortier-Flug) schalten sich bei „Weniger Bewegung“ ab.

## Neu in v0.43 (Design und Verbindungen)

- Design: ein Hauptakzent (Farbe des Looks) für alle Fortschrittsbalken, Rot nur für Warnungen; „Bunte Balken“ im Studio unter Aussehen. Kartenköpfe einheitlich mit Aktion als Text rechts. Größere, hellere kleine Schrift, Ziffern in gleicher Breite.
- Fehler behoben: Die Insel überdeckt am PC nicht mehr den Seitentitel. Überschriften weiter unten bleiben nur noch kurz und leicht unscharf.
- Verträge am Handy: „Bald entscheiden“ mit einem Menü-Knopf statt drei Knöpfen, nach links wischen markiert als gekündigt (mit Rückgängig).
- Monatsabschluss: In den ersten 7 Tagen zeigt Geld, was im Vormonat übrig blieb, und legt es mit einem Tipp auf ein Sparziel.
- Lücken füllen: Studio, Daten zeigt, was der App noch fehlt (Abbuchungstage, Kündigungsfristen, Urlaubsanspruch, Abzüge, Sicherung). Tippen öffnet das richtige Fenster.
- Sicherung als Datei enthält jetzt auch die Fotos; Einspielen stellt sie wieder her.
- Offline-Warteschlange: Trip-Resets ohne Internet werden gespeichert und automatisch nachgereicht.
- Neue Widgets auf Heute: „Geld heute“ (pro Tag noch drin, am Zahltag die Aufteilung der Vergütung) und „Jahresziele“ (Fortschritt automatisch aus Sparzielen, Prüfungsthemen, Berichtsheft, Gewohnheiten).
- Handy: Die Leiste unten lässt sich anpassen (lange drücken oder „Mehr“, „Leiste anpassen“).

## Neu in v0.42.1 (Fahrgemeinschaft, Korrekturen)

- Geld liest die Fahrgemeinschaft: Ausgleich der laufenden Woche, gefahrene km im Monat. Bezahlte Wochen zählen automatisch als Einnahme oder Ausgabe (dem Monat des Montags zugeordnet).
- Tanken eintragen (Betrag, Liter, Trip-Anzeige, Datum): bleibt privat, zählt als Ausgabe „Tanken & Fahrt“, zeigt Preis pro Liter und Verbrauch (vollgetankt vorausgesetzt).
- Trip-Reset: im Studio oder in der Fahrgemeinschafts-App eintragen. Er wird geteilt gespeichert (neue Tabelle `resets`), die App warnt dann nicht mehr, wenn die nächste Fahrt kleiner ist. In der App ist „Löschen“ bei neuen Einträgen jetzt wirklich ausgeblendet.
- Reisen haben bei Geld eine eigene Kategorie ohne Budget. Läuft eine Reise über eine Reisekasse, zählen ihre Ausgaben nicht noch einmal vom Monat ab.
- Vergütung: Abzüge pro Ausbildungsjahr statt eines festen Betrags.
- Lernfeld löschen nimmt seine Lernkarten und Fehlerheft-Fragen mit. Probeprüfung mit höherem Antwortlimit.

## Neu in v0.42 (Verträge, Urlaub)

- Verträge: Fristen-Zeitleiste für 90 Tage, Gruppen (Handy, Abos, Versicherungen, Mitgliedschaften, Wohnen) mit Summen, Abbuchungstag (Geld zeigt, was im Monat noch abgeht), Kundennummer, Kontakt und Fotos der Unterlagen.
- Kündigung: Vorlage sofort, auf Wunsch formuliert Nox (kostet etwas Guthaben). Fehlende Angaben bleiben als [Platzhalter]. Kopieren oder als Mail öffnen.
- Preisverlauf: Ändert sich der Betrag, merkt sich die App den alten und zeigt die Erhöhung an. Abo-Check alle 3 Monate („Nutzt du das noch?“). Was-wäre-wenn-Rechner mit Rücklage aufs Sparziel.
- Urlaub: Urlaubsplaner mit Resturlaub aus „Ausbildung“ und Brückentagen (gesetzliche Feiertage Sachsen-Anhalt, Schulblöcke ausgenommen). „Eintragen“ trägt den Urlaub in der App ein, beantragt ihn aber nicht.
- Reise: Reisekasse als Sparziel, Ausgaben teilen (die Hälfte landet bei „Geliehen“), Packlisten-Vorlagen mit „letztes Mal nicht abgehakt“, Wetter am Ziel (Open-Meteo, ab etwa 14 Tagen vorher), Tagesplan, Tickets und Buchungen als Foto, Rückblick aus dem Journal.
- Wunschliste für Ausflüge und Reisen ohne Datum, mit „Planen“.

## Neu in v0.41 (Geld, Prüfung, Zeitstrahl)

- Geld: „pro Tag noch drin“ bis zur nächsten Vergütung, Vergütung aus „Ausbildung“ verknüpfbar (brutto minus deine Abzüge, steigt mit dem Ausbildungsjahr), Kategorien mit Budget (Vorschlag lernt aus deinen Einträgen), Verlauf der letzten 6 Monate mit Vergleich zum Vormonat.
- Sparziele mit Termin: Die App rechnet aus, wie viel pro Monat nötig ist, und legt es auf Wunsch beim Monatswechsel automatisch zurück.
- Kassenzettel per Foto: Nox liest Laden, Endsumme, Datum und Kategorie, du prüfst und speicherst (kostet etwas Guthaben). Das Foto bleibt an der Ausgabe.
- Geliehen: wer dir etwas schuldet und umgekehrt, mit Erinnerung. Fahrgeld aus der Fahrgemeinschaft als Einnahme eintragen.
- Prüfung: alle Prüfungen an einem Ort, eine gemeinsame Themenliste mit den Lernfeldern aus „Ausbildung“ („kann ich“ hakt dort ab), Probeprüfung mit 10 Fragen und 15-Minuten-Timer (Fragen schreibt Nox, „Stimmt nicht“ nimmt eine Frage aus der Wertung), Fehlerheft.
- Zeitstrahl in „Ausbildung“: Prüfungen als Punkte, Termine innerhalb von 14 Tagen als ein Punkt mit Zahl, antippen zeigt Namen und Datum. Zwischen- und Abschlussprüfung mit Stern. Überschneidende Stationen rutschen in eine eigene Zeile.

## Neu in v0.40 (Ausbildung)

- Drei Reiter: Überblick, Amt, Berufsschule. Ohne Daten startet die Seite mit drei Einrichtungsschritten; den Blockplan kann Nox aus einem Foto oder Screenshot lesen.
- Überblick: Heute-Karte (Amt oder Schule, Zeit, Station, nächster Block, nächste Prüfung), Zeitstrahl nach Ausbildungsjahren mit eigenen Zeilen für Stationen, Berufsschule und Prüfungen, Urlaub, Gleitzeit, Fehltage und Vergütung, wichtige Fristen (Prüfungen, Berichtsheft, Probezeit, eigene) und Kontakte zum Anrufen oder Schreiben.
- Amt: Visitenkarte der aktuellen Station, „Station abschließen“ mit Zusammenfassung von Nox, Berichtsheft-Wochen (abgezeichnet, geschrieben, fehlt) mit Wochenbericht-Entwurf von Nox, Arbeitszeiten pro Wochentag mit „Heute anders“ fürs Gleitzeit-Konto.
- Arbeitszeiten und Berufsschulzeit: Im Kalender stehen sie als Label („Amt 7:30–16:00“, „Schule 7:45–12:55“), im Tagesablauf als ruhiges Band. Die Berufsschule ist nicht mehr „ganztägig“, die Zeit kommt aus dem Stundenplan (erste bis letzte belegte Stunde, sonst Standardzeit).
- Berufsschule: Stundenplan des Tages mit aktueller Stunde, Blockwochen mit Fortschritt und verbleibenden Schultagen, Schulferien Sachsen-Anhalt 2026 bis 2029 werden herausgerechnet (Pfingstferien 2029 fehlen noch), Lernfelder zum Abhaken (auch aus Foto), Noten und Ziele, Gesetze-Favoriten mit Link zum amtlichen Wortlaut, Aufgaben nach Fach.
- Aufgaben der Kategorie Berufsschule lassen sich einem Fach zuordnen („Berufsschule › Kommunalrecht“).
- Krankmeldung: Beim Eintragen für heute legt die App eine Erinnerung an, der Ausbildungsleitung Bescheid zu geben.

## Neu in v0.39 (Bereich anpassen)

- „Bereich anpassen“ im Journal neu: Getränke als aufklappbare Zeilen mit Symbol und Farbe, Tagesziel, Limit und Glasgröße. Sortieren am Griff (Maus und Finger), Vorschläge wie Tee, Saft oder Cola zum Antippen.
- Getränke-Limit: eine Obergrenze pro Getränk (z. B. Spezi höchstens 1 l). Wird sie überschritten, färbt sich die Anzeige rot und es kommt ein Hinweis.
- Optionen (Bewegung, Essen, Wetter …) mit frei wählbarer Farbe über den gemeinsamen Farbauswähler. Umbenennen zieht gespeicherte Tage mit.
- „Mehrere gleichzeitig wählbar“ pro Bereich. Wetter ist jetzt standardmäßig mehrfach, für wechselhafte Tage.
- Der Breiten-Effekt beim Überfahren der Seitentitel mit der Maus ist entfernt.

## Neu in v0.38 (Erinnerungen, Journal, Galerie)

- Erinnerungen: Schnell-Eingabe erkennt beim Tippen Datum, Uhrzeit, Wiederholung und „dringend“ („Müll morgen 19 Uhr“, „Trikot jeden Freitag 18 Uhr“). Wischen am Handy: rechts erledigt, links Markieren und Löschen. Nur noch ein leerer Kreis pro Ansicht, Abschnitte lassen sich antippen. Der Listenname steht nur, wenn mehrere Listen gemischt sind. Listen können Stil und Sticker haben. Die Insel verdeckt den Titel nicht mehr.
- Später erinnern: Mitteilungen haben „In 10 Min“ und „Erledigt“ (am PC und auf Android). Ein Tipp öffnet die App mit In 10 Min, In 1 Std, Morgen 8 Uhr und Erledigt (auch auf dem iPhone).
- Erinnerungen tauchen auf Heute auf (mit Uhrzeit als Glocke im Tagesablauf, ohne Uhrzeit bei den Aufgaben) und als kleine Glocke im Kalender.
- Journal: drei Gruppen (Wie geht's dir, Was war los, Gedanken), Fortschritts-Ring, Dezember als Pixel, Energie und Stress mit 10 Punkten, Nox füllt Wetter und Training vor (gestrichelt, bis du bestätigst), Schnell-Modus mit einer Frage pro Bildschirm, Foto des Tages, neue Erkenntnisse (Trainingstage, Schlaf und Energie). „Tag abschließen“ schwebt am Handy unten. Eigene Bereiche wählen ihre Gruppe.
- Tagesabschluss auf Heute: Knopf „Journal in 30 Sek.“.
- Galerie: 60 Sticker (vorher 28) und 469 Symbole in 21 Themen (vorher 363 in 14).

## Neu in v0.37 (Aufgaben, Kategorien, Auswähler)

- Aufgaben: ein Eingabefeld oben, die Spalte wählst du per Chip (Heute, Woche, Später). Leere Spalten sind am Handy nur noch eine schmale Zeile. Die Kategorien stecken am Handy hinter dem Filter-Knopf oben rechts. „Erledigt“ ist am Handy eingeklappt, abgehakte Aufgaben gleiten gläsern nach unten.
- Beim Tippen schlägt Nox eine Kategorie vor (Kürzel `#`, typische Wörter und was du früher so eingeordnet hast). Ein Tipp auf den Vorschlag ändert ihn.
- Kategorien zeigen einen Fortschritts-Ring: erledigt diese Woche im Verhältnis zu allem.
- Jede Kategorie kann einen kleinen Sticker haben, höchstens einer pro Spalte. Amt, Berufsschule und Sport haben schon einen.
- Neuer Auswähler für Symbole und Farben, überall gleich (Kategorien, Gewohnheiten, Journal, Erinnerungslisten, Kalenderfarben): rund 360 Symbole in 14 Themen mit deutscher Suche, Stil Duoton, Gefüllt oder Linie, Farbgruppen (Kräftig, Sanft, Tief, Neon, Erde, Saison), eigene Farben mit Farbrad, Helligkeit und Hex-Code, zweifarbige Kategorien. Das Symbolpaket lädt erst beim Öffnen.
- Lange Fenster scrollen jetzt in sich, statt über den Bildschirm hinauszuragen.

## Neu in v0.36 (Aufgaben und Erinnerungen getrennt)

- „Aufgaben“ ist wieder die bekannte Seite mit Heute, Diese Woche, Später und Kategorien, auch in der Tab-Leiste.
- „Erinnerungen“ ist eine eigene Seite (Seitenleiste bzw. „Mehr“) mit eigenen Daten, aufgebaut wie die Apple-App.
- Einträge, die in v0.35 in Listen außer „Aufgaben“ standen, sind automatisch nach „Erinnerungen“ umgezogen. Die Liste „Aufgaben“ gibt es dort nicht mehr.
- Push-Mitteilungen laufen für beide getrennt; ein Tipp auf die Mitteilung öffnet die richtige Seite. Dringende Erinnerungen melden sich weiter nach 10, 20 und 30 Minuten.

## Neu in v0.35 (Erinnerungen)

- Neue Seite „Erinnerungen“ ersetzt „Aufgaben“ (Adresse #/aufgaben bleibt). Übersicht mit Heute, Geplant, Alle, Markiert, Dringend, Erledigt und eigenen Listen.
- Einträge direkt in der Liste schreiben, mit Knöpfen für Datum, Uhrzeit (09/12/15/18/21 oder eigene), Dringend, Wiederholen (täglich, Wochentage, Wochenenden, wöchentlich, monatlich, jährlich, eigene), Tags, Markieren, Foto. Enter legt den nächsten an.
- „Heute“ nach Vormittag, Nachmittag und Abend gruppiert. Menü: Auswählen, Gruppieren, Sortieren, Erledigte zeigen, Drucken, Liste bearbeiten.
- Wiederholungen rücken beim Abhaken auf den nächsten Termin.
- Bisherige Aufgaben stehen in der Liste „Aufgaben“. „Einkäufe“ ist mit der Einkaufsliste in „Essen“ verbunden.
- Push-Mitteilungen zur eingestellten Uhrzeit. Dringende bleiben stehen und melden sich nach 10, 20 und 30 Minuten erneut, solange sie offen sind. Ortsbasierte Erinnerungen gehen in Web-Apps nicht.

## Neu in v0.34 (Kalender-Feinschliff)

- Monatswechsel „Glas gleiten“ statt Umklappen, in allen Ansichten.
- Handy: Monat, Jahr und Wochenliste folgen beim Wischen dem Finger. Termine im Monat werden am Handy nicht mehr per Finger verschoben (dafür den Termin antippen).
- Wetter der nächsten 7 Tage an den Tagen (Symbol und Höchstwert), braucht den Standort.
- Überschneidende Termine: Punkt am Tag und Hinweis im Tagesfenster.
- „Heute“-Knopf erscheint nur, wenn du weggeblättert hast.
- Jahresübersicht farbig: Feiertage, Urlaub, Blockwochen, volle Tage.
- Kalenderfarben frei einstellbar: Kategorien, besondere Tage, jeder Monatskopf, Heute, Wochenende, Rahmen.
- Langer Druck auf den Monatskopf am Handy: Monatsbild, Farben, Sticker.
- Sticker passend zu besonderen Terminen (Kino, Zahnarzt, Spiel, Reise, Party …), höchstens zwei pro Woche und einer pro Liste.

## Neu in v0.33 (Kalender)

- Eine Steuerzeile: Pfeile, Heute, Jahr/Monat/Woche/Tag, Filter und „+ Termin“. Schnelleingabe und Filter klappen erst bei Bedarf auf.
- Persönlicher Monatskopf: Zahlen zum Monat, nächstes Highlight, saisonale Sticker, eigenes Monatsbild möglich.
- Feiertage Sachsen-Anhalt im Monat, Geburtstage mit Initiale, Sticker für Feiertage, Geburtstage und Fußball (abschaltbar im Filter).
- Handy: Monat bleibt Standard, Woche als Liste Tag für Tag.
- Fehler behoben: In Tag- und Wochenansicht lagen die Stundenlinien falsch.

## Neu in v0.32 (Heute neu geordnet)

- Reihenfolge: Tagesablauf, Termine heute, Aufgaben, Notiz, danach Gewohnheiten, Nächste Tage (ganze Breite), Wetter, Geburtstag; Adventskalender ganz unten.
- Getränke und Woche in 3D sind nicht mehr auf Heute, lassen sich unter „Bearbeiten“ wieder hinzufügen.
- Geburtstag-Widget kompakter. Am PC füllen kleine Widgets Lücken im Raster.
- Wochenrückblick erscheint sonntags erst ab der Uhrzeit des Tagesabschlusses (Standard 20 Uhr), montags noch bis mittags.

## Neu in v0.31

- Schnellerer Start: Studio, Journal, Ideen, Archiv, Kreativ, Urlaub und Website laden erst beim Öffnen (in Ruhe vorab, offline trotzdem da).
- Push-Erinnerungen auch für Kündigungsfristen (14 und 3 Tage vorher, letzter Tag), Klassenarbeiten (Abend vorher), Reisen (Tag vorher) und offene Gewohnheiten am Abend. Einzeln schaltbar unter Studio, Benachrichtigungen.
- Heute: oben eine Zeile mit nächstem Termin, offenen Aufgaben und Gewohnheiten. Auf dem Handy lassen sich Widgets per Tipp auf die Überschrift einklappen.
- Sicherung: vor dem Einspielen einer Datei, zum Wochenrückblick und als Hinweis von Nox, wenn die letzte älter als 14 Tage ist.
- Tests: `tests/smoke.py` prüft alle Seiten auf PC und Handy, läuft auf GitHub bei jedem Push (Reiter „Actions“).
- Lernkarten im Prüfungsbereich: Nox schreibt Karten zu unsicheren Themen, Wiederholung nach Lernkartei (4 Kisten).
- Notenverlauf: jede Fach-Karte zeigt den Verlauf des Schnitts und ob es besser oder schlechter wird.

## Neu in v0.30 (Nox-Kern)

- Nox ist jetzt ein leuchtender Kern aus Ringen statt einer Figur. Zustände: ruhig, hört zu, denkt, spricht, schläft.
- Der Kern reagiert auf die echte Lautstärke: beim Zuhören aufs Mikrofon, beim Sprechen auf die Stimme von Nox.
- Tippen öffnet das Gespräch, Halten startet die Spracheingabe. Hinweise lassen einen Ring aufblitzen.
- Briefing mit großem Kern, der beim Start hochfährt. Im Studio gibt es eine Kern-Bühne zum Ausprobieren.
- Entfernt: alle Posen und Figurenbilder (rund 650 KB), Gast-Auftritte, Laufen, Gähnen, Posen-Auswahl und das Ausweichen auf dem Handy.

## Neu in v0.29.1

- Handy: Nox ist kleiner und rutscht zur Seite, sobald er über Text, Häkchen oder Knöpfen steht oder du scrollst.
- Berufsschule: „Gesamtschnitt“ und „x Fächer · y Noten“ stehen sauber untereinander, nichts bricht mehr um.
- Animationen: zwei einheitliche Kurven (gleiten, federn), weniger Überschwingen, Füllbalken wachsen per transform, kein `transition: all` mehr, gleiche kurze Rückmeldung beim Antippen.

## Neu in v0.29 (Feinschliff)

- Ruhigere Flächen: neutrale, deckendere Glasflächen statt farbiger Verläufe, das Weihnachtsbild liegt gleichmäßig abgedunkelt hinter allem.
- Titel in normaler Schreibung statt Großbuchstaben, Schrift höchstens halbfett, Zahlen überall mit gleich breiten Ziffern.
- Alle Abstände auf ein 4-Pixel-Raster gebracht, Navigation dichter (36-Pixel-Zeilen).
- Zähler als ruhige Zahlen statt leuchtender Kreise, kein Leuchten und keine Verläufe mehr auf Karten und Tasten.
- Bewusst geblieben: bunte Glas-Icons in der Navigation und alle Animationen.

## Neu in v0.28

- **Sportseite entfernt**, samt FCM- und Vereinsspielen im Kalender und dem Spiel-Widget auf „Heute“.
- **Gewohnheiten mit Serien:** neues Widget auf „Heute“, Wochentage wählbar, Flamme für die Tage am Stück. Nox kann abhaken.
- **Wochenrückblick am Sonntag** auf „Heute“ (bis Montagmittag): erledigte Aufgaben, Termine, Gewohnheiten, Noten, Stimmung, Ausgaben, nächste Woche. Nox liest vor. Im Studio unter Mitteilungen ein- und ausschaltbar.
- **Nox meldet sich von selbst:** Geburtstag ohne Geschenk, Test morgen, offene Lern-Aufgabe, Kündigungsfrist, Reise mit halber Packliste, Gewohnheits-Serie in Gefahr. Einmal am Tag je Thema, ausschaltbar im Studio.
- **Schönere Eingabefelder:** Beschriftung im Feld, Betragsfeld mit € und Plus/Minus, Noten-Tasten (1–6, dann 2+/2/2−).
- **Neue Seiten:** Geld (Einnahmen, Fixkosten aus Verträgen, Ausgaben inkl. Geschenke und Reisen, Sparziele) · Verträge und Abos (Monats-/Jahreskosten, Kündigungsfristen im Kalender) · Urlaub (aus Kalender-Urlaub, Budget, Packliste, Ideen) · Kreativ-Studio (Edits und Aufkleber durch die Stufen, Moodboard) · Website (Lernpfad, nächste Schritte, Inspiration) · Prüfung (Countdown, Themen mit Stand, Nox fragt ab).

## Neu in v0.27

- **Nox zeigt den Ist-Stand:** Jede Änderung erscheint als Karte mit Vorher → Nachher (zum Beispiel „Di 8.12., 14:00 → Fr 11.12., 10:00“), fehlgeschlagene Schritte stehen in Rot mit Grund. Während Nox arbeitet, siehst du jeden Schritt live. Unter jeder Antwort stehen Modell, Schritte und Kosten in Cent. Neue Werkzeuge: Einkauf, Geschenkideen, Noten, Schultermine.
- **Einkaufsliste weitergeben:** Teilen (z. B. WhatsApp), als Text kopieren oder als PDF drucken, wahlweise nur offene Sachen.
- **Berufsschule mit Fächern:** Fach-Karten mit Schnitt, Noten und nächstem Termin. Im Fach-Fenster: Noten, Termine (Klassenarbeit, Test, Abgabe, Referat, Prüfung) und „Was brauche ich?“ für deinen Wunschschnitt. Klassenarbeiten bekommen auf Wunsch eine Lern-Aufgabe.
- **Geschenkideen-Seite:** Anlässe (Geburtstage, Weihnachten …), Gesamtbudget und Budget pro Person. „Gekauft“ zieht ab, „Idee“ oder Löschen gibt frei. Ideen mit Bild, Link und Status. Personen kommen aus den Geburtstagen.
- **Sportseite:** FCM-Liga wird automatisch erkannt (auch nach Auf- oder Abstieg), Wappen von OpenLigaDB, Spiele stehen immer im Kalender. Eigener Verein: Spielplan und Tabelle per Screenshot (FuPa, fussball.de) einlesen, dazu optional offizielle fussball.de-Widgets.
- **Seiten arbeiten zusammen:** Verknüpfungen („Lernen: Klassenarbeit“ → Berufsschule, Geburtstag → Geschenkideen), Geschenk-Stand auf „Heute“, Suche über alles mit Strg+K.
- **In die App teilen (Android):** Links aus anderen Apps landen als Geschenkidee, Idee, Einkauf oder Aufgabe.
- **Schnellerer Start:** alle Skripte in einer Datei (`js/app.bundle.js`, gebaut mit `python3 werkzeuge/bauen.py` aus `index.dev.html`), der Offline-Speicher liefert sofort aus und aktualisiert im Hintergrund.
- **Wöchentliche Sicherung** (Konto: letzte 8 Wochen, sonst auf dem Gerät) und **verständliche Fehleranzeige** im Studio unter „Daten“.

## Neu in v0.26

- **Nox setzt um:** neue Werkzeuge zum Anlegen, Ändern, Verschieben, Abhaken und Löschen von Terminen und Aufgaben, dazu Ideen, Journal-Satz und Geburtstage. Mit „suchen“ findet er alles, auch weit in der Zukunft. Er bekommt die Ergebnisse seiner Werkzeuge zurück und arbeitet in mehreren Schritten (bis zu sechs Runden). Klare Befehle führt er direkt aus, mit „Rückgängig“.
- **Wie selbstständig:** Studio → Gehirn von Nox: „Fragt vorher“, „Nur bei Unklarem“ (Standard) oder „Macht einfach“.
- **Chat wie mit einem Menschen:** Getippt im Nox-Fenster antwortet er ausführlich, gesprochen kurz. Der Verlauf bleibt erhalten (auch nach Neuladen), das Fenster lässt sich vergrößern, „Neues Gespräch“ leert ihn. Das Tageslimit steigt von 30 auf 200, das Guthaben passt auf die Kosten auf.
- **Nox-Protokoll:** Studio → Gehirn von Nox zeigt, was Nox verstanden und getan hat.
- **Wiederkehrende Termine:** täglich, wöchentlich mit Wochentagen, alle zwei Wochen, monatlich, jährlich, optional mit Enddatum. Einzelne Tage einer Serie lassen sich entfernen. Erinnerungen per Push gelten auch für Serien (Edge Function `erinnern`).
- **Gesehen:** Die Zähler an Kalender, Aufgaben und Geburtstagen zeigen nur Neues seit dem letzten Ansehen. Rechtsklick oder langer Druck markiert als gelesen. Auch am App-Symbol und in der Handy-Leiste.

## Neu in v0.25

- **Glas-Icons:** Die Symbole in Seitenleiste, Handy-Leiste, Mehr-Blatt, Studio und in den Kartenüberschriften stecken in glänzenden Glaskörpern in der Farbe ihrer Seite.
- **Raum statt Fläche:** Der Hintergrund bewegt sich mit der Maus leicht gegen die Oberfläche (am Android-Handy mit der Neigung). Beim Seitenwechsel fährt die Kamera: Die alte Seite weicht in die Tiefe, der Raum zoomt kurz mit, die neue kommt nach vorne. Die Bewegung rechnet nur, solange sich etwas ändert.
- Beides abschaltbar unter Studio → Aussehen → Raum und Glas.
- **ElevenLabs (v0.24.1):** dritter Guthaben-Topf, Stand direkt aus dem Abo.

## Neu in v0.24

- **Guthaben je Anbieter:** Claude und OpenAI haben je einen eigenen Topf in Euro. Die Edge Function `ki` liest bei jeder Antwort den echten Verbrauch aus (Tokens, Spracherkennung) und speichert ihn in der Tabelle `ki_verbrauch`. So zählen alle Geräte zusammen. Die Sprachausgabe wird über die Sprechdauer geschätzt. Umgerechnet wird mit dem EZB-Kurs. Ist ein Topf leer, nimmt Nox den anderen. Stand eintragen unter Studio → Gehirn von Nox → Guthaben.
- **Tagesabschluss:** Ab einer Uhrzeit (Standard 20 Uhr) zeigt „Heute“ eine Karte: erledigt, offen (mit einem Tippen auf morgen), der erste Termin von morgen und ein Satz fürs Journal. Auf Wunsch mit Mitteilung, Nox liest vor. Einstellung unter Studio → Benachrichtigungen.
- **Dynamic Island:** Pille oben in der Mitte mit laufendem Termin und Restzeit, Countdown vor dem nächsten Termin, „Nox spricht“ und Offline-Hinweis. Antippen klappt sie auf. Abschaltbar unter Studio → Aussehen.
- **Fix:** Die Weihnachtsszene erscheint wieder, wenn man den Modus aus- und wieder einschaltet.

## Neu in v0.23

- **Weihnachtsmodus:** Ein Wohnzimmer-Foto liegt hinter der App und lebt: Das Kaminfeuer flackert und wirft Licht in den Raum, Funken steigen auf, Lichterketten schimmern und funkeln, Kerzen und Kronleuchter flackern, hinter den Fenstern fällt Schnee (nur auf dem Glas). Die Kamera fährt langsam heran, am PC bewegt sich das Bild leicht mit der Maus.
- **Zeitraum:** automatisch vom 1. Dezember bis 6. Januar, im Studio unter Aussehen auch „Immer an“ oder „Aus“. Dazu Akzent Gold oder die eigene Farbe und der Ausschnitt am Handy (Baum oder Kamin). Gilt auf allen Geräten.
- **Warmes Glas und Lesbarkeit:** Im Weihnachtsmodus ist das Glas warm getönt, auf allen Seiten außer Heute wird der Raum stärker abgedunkelt.
- **Adventskalender-Widget:** Tage bis Heiligabend mit Tür und brennenden Adventskerzen, danach Weihnachten, Silvester und Neujahr, dazu der nächste Termin.
- **Sparsam:** Bei „Weniger Bewegung“ ein ruhiges Standbild, im Hintergrund pausiert die Animation, Handys rechnen mit kleinerem Bild.
- **Bilder:** `bilder/weihnachten.jpg` (Handy), `bilder/weihnachten-gross.jpg` (große Bildschirme), `bilder/weihnachten-maske.png` (Fensterglas), `bilder/weihnachten-lichter.json` (gefundene Lichter und Kerzen).

## Neu in v0.22

- **Handy-Bedienung:** Kein Hineinzoomen mehr beim Tippen in Felder (Schrift in Eingabefeldern am Handy 16 px) und kein Doppeltipp-Zoom, Tipps reagieren sofort. Zoom mit zwei Fingern bleibt möglich. Knöpfe markieren beim Halten keinen Text mehr.
- **Wischen:** Seitenwechsel per Wischen nur noch vom Bildschirmrand aus, wie die Zurück-Geste am iPhone. Aufgaben wegwischen, Karussell, Fotostapel und Tagesablauf funktionieren ungestört.
- **Kreismenü:** Langes Drücken öffnet kein Rad mehr, der Plus-Knopf öffnet wieder direkt das Eintragen-Feld. Am PC bleibt das Menü per Rechtsklick.
- **Glas-Leiste (Trend 1):** Die Leiste unten am Handy ist schwebendes Glas, eine Linse gleitet zum aktiven Tab und dehnt sich dabei kurz.
- **Holo-Karte (Trend 5):** Die Karte vom nächsten Geburtstag schimmert wie eine Sammelkarte, am PC folgt der Schimmer der Maus.
- **Behoben:** Der gerade laufende Termin rutschte auf der Heute-Seite über die Überschrift.

## Neu in v0.21

- **Neue Widgets auf Heute:** Tagesablauf mit wandernder Jetzt-Linie, Nächste Tage als 3D-Karussell (ziehen, Pfeile, Pfeiltasten, Tippen öffnet den Tag), Woche in 3D (Höhe zeigt, wie voll ein Tag ist) und Fotos als Stapel aus den Bild-Ideen. Tagesablauf, Nächste Tage und Woche in 3D liegen einmalig auf der Startseite und lassen sich unter „Bearbeiten“ entfernen.
- **Wetter-Szene:** Sonne mit Strahlen, Mond und Sterne am Abend, ziehende Wolken, Regen, Schnee, Gewitter oder Nebel im Wetter-Widget.
- **Kreismenü:** Lang drücken oder Rechtsklick auf Aufgaben, Termine und Ideen. Aufgaben: erledigt, auf morgen, wichtig, Kategorie, bearbeiten, löschen. Termine: wichtig, einen Tag später, im Kalender, löschen. Ideen: anpinnen, zur Aufgabe, löschen. Beim langen Drücken direkt zum Eintrag gleiten und loslassen. Am Handy fächert der Plus-Knopf Termin, Aufgabe, Einkauf, Idee, Wasser und Suche im Kreis auf.
- **Wichtiges leuchtet:** Wichtige Aufgaben und Termine bekommen einen umlaufenden goldenen Rand und einen Stern (Schalter im Aufgaben-Fenster oder per Kreismenü).
- **Drehrad für Uhrzeiten:** alle Uhrzeit-Felder öffnen ein 3D-Rad (ziehen mit Schwung, Mausrad, Pfeiltasten, Schnellwahl 8, 12 und 18 Uhr). Am Handy als Blatt von unten.
- **Farbrad** im Kategorie-Fenster: frei drehen, außen kräftig, innen sanft.
- **Brett für Ideen:** dritte Ansicht neben Pinnwand und Liste. Ideen hängen mit Nadeln frei am Brett, ziehen verschiebt sie und die Lage wird gespeichert, „Aufräumen“ ordnet alles neu.
- **Bewegung:** Segment-Schalter mit gleitender Pille, Knöpfe federn beim Drücken nach, Seitentitel bauen sich Buchstabe für Buchstabe auf und werden unter der Maus breiter (variable Schrift Archivo), weiche Blasen um Nox, wenn er zuhört (reagieren auf die Lautstärke).
- **Behoben:** Fenster mit mehreren Feldern standen am Handy rechts über den Rand.

## Neu in v0.20

- **KI-Schlüssel auf dem Server:** Claude-, OpenAI- und ElevenLabs-Schlüssel werden einmal im Studio eingetragen und liegen AES-verschlüsselt in Supabase (Tabelle `ki_schluessel`, nur für den Server lesbar). Die Edge Function `ki` hängt den Schlüssel an und leitet nur erlaubte Anfragen weiter. Auf jedem Gerät reicht die Anmeldung, im Browser liegt kein Schlüssel mehr. Alte Schlüssel auf einem Gerät ziehen nach der Anmeldung automatisch um. Ohne Konto bleibt der Schlüssel wie bisher nur auf dem Gerät.
- **Sync automatisch überall:** speichert 0,6 Sekunden nach jeder Änderung, gleicht beim Zurückkehren in die App, bei Fokus, nach dem Wiederverbinden und jede Minute ab. Bricht die Live-Verbindung ab, baut sie sich selbst neu auf. Offline-Einträge werden gezählt und nachgereicht.
- **Sync-Anzeige:** in der Seitenleiste unter dem Namen („Gespeichert“, „Speichert …“, „Offline, 2 warten“), am Handy als kleine Pille oben rechts.
- **Nox weicht aus:** Geht ein Fenster, Menü, eine Auswahl oder ein Eingabefeld dort auf, wo Nox steht, rutscht er zur Seite und wird klein.
- **Getränke in Litern:** Schieberegler für die Tagesmenge, Plus-Knopf für eine Portion (Wasser 0,25 l, Spezi 0,33 l, Kaffee 0,2 l), Ziel als Markierung (Wasser 2 l, im Journal unter „Anpassen“ änderbar). Alte Gläser werden mit 0,25 l umgerechnet. Nox trägt auch ein: „Ich hab einen halben Liter Wasser getrunken“.

## Neu in v0.19

- **Eingabe für alles (Strg+K oder Plus-Knopf am Handy):** „Freitag 17 Uhr Friseur“ wird ein Termin, „Berichtsheft #schule“ eine Aufgabe, „kaufen Milch“ landet auf der Einkaufsliste, „Kalender“ öffnet die Seite. Tab wechselt die Art. Findet beim Tippen auch vorhandene Termine, Aufgaben und Geburtstage.
- **Wischen auf Aufgaben (Touch):** nach rechts erledigt, nach links auf morgen.
- **Rückgängig:** auch nach Wischen, Verschieben zwischen Spalten und allem, was über die Eingabe angelegt wird.
- **Halten zum Sprechen:** Leertaste am PC oder den Nox-Knopf gedrückt halten, loslassen schickt ab.
- **3D:** Abhaken kippt die Karte nach hinten weg, Filter drehen die Karten, Widgets bauen sich beim ersten Besuch am Tag aus der Tiefe auf, ein Kalendertag hebt sich ab und klappt auf, Nox teilt Vorschläge als Fächer aus und lässt sie einzeln fliegen, Fenster klappen aus dem angetippten Knopf.

## Neu in v0.18

- **Push-Erinnerungen bei geschlossener App:** Studio → Benachrichtigungen → „Push auf diesem Gerät“. Ein Supabase-Dienst (`erinnern`) prüft jede Minute Termine, Aufgaben-Erinnerungen, Geburtstage und den Morgenhinweis und schickt Web-Push. Ist die App offen, kommt Nox statt der Mitteilung. Auf iPhone und iPad nur als installierte App (Zum Home-Bildschirm).
- **Bilder und Dateien in der Cloud:** liegen jetzt im großen Gerätespeicher (IndexedDB) statt in den 5 MB und werden in den privaten Supabase-Speicher hochgeladen. Fehlt ein Bild auf einem Gerät, holt die App es automatisch.
- **Sync robuster:** vergleicht Einträge unabhängig von der Feldreihenfolge und merkt sich nur kurze Fingerabdrücke.

## Sync mit Supabase (ab v0.17)

1. Auf supabase.com ein kostenloses Konto und ein Projekt anlegen (Region Frankfurt).
2. Im Projekt: **SQL Editor** → New query → Inhalt von `supabase/schema.sql` einfügen → **Run**.
3. **Authentication** → URL Configuration → Site URL: `https://fcmrafa65.github.io/Alltags-Studio/`
4. **Project Settings** → API Keys: Project URL und Publishable Key kopieren.
5. In der App: Studio → Konto und Sync → beides einfügen, E-Mail und Passwort, „Konto erstellen“, Bestätigungs-Mail öffnen, anmelden.
6. Auf iPad und iPhone dieselben Daten eintragen und anmelden.

Jeder Eintrag ist eine eigene Zeile, darum überschreiben sich zwei Geräte nicht gegenseitig. API-Schlüssel, eigene Bilder und Schriften bleiben vorerst auf jedem Gerät.

## Neu in v0.16

- **Nox übernimmt Änderungen:** „Ja, aber um 19 Uhr“, „lieber am Samstag“, „nicht um 19 sondern 18:30“, „von 10 bis 12“, „nenn es …“, „die dritte nicht“. Mit Schlüssel versteht ein Gehirn (Claude Haiku oder OpenAI) alles Freie und passt offene Karten an, statt neue anzulegen.
- **Gehirn wählbar:** Claude Haiku oder OpenAI mit dem gleichen Schlüssel wie die Stimme (Studio, Gehirn von Nox).
- **Mikrofon:** bleibt pro Sitzung offen, fragt nicht bei jeder Eingabe. Die Spracherkennung kennt deine Wörter (Kategorien, Namen, Aufgaben).
- **Briefing-Start:** langsamer und reicher: Licht, Nox läuft herein, Begrüßung Wort für Wort, Karten in 3D.
- **Kalender:** mehrtägige Termine als durchgehende Balken, Tageslabels „Berufsschule“ und „Amt“ neben der Zahl (automatisch aus den Blöcken oder von Hand, auch per Nox: „ab dem 23. Berufsschule, ab dem 7. wieder Amt“), Ganztags-Leiste in der Woche.
- **Kategorien:** frei anlegen mit Farbe und Symbol, gelten für Kalender und Aufgaben. Aufgaben mit Kategorie-Chip, Filterleiste und `#name` in der Schnelleingabe.
- **Erinnerungen:** mit Tag und Uhrzeit statt morgens, mittags, abends. Nox kommt genau dann vorbei, sonst eine Mitteilung.
- **ElevenLabs:** als zweiter Stimmen-Anbieter, mit Stimmen aus dem eigenen Konto und Modellwahl.
- **Flüssiger:** Seitenwechsel über View Transitions (nur Transform und Deckkraft), keine Unschärfe-Filter mehr über der ganzen Seite, Blätter-Klone ohne Glas-Effekt.

## Was schon drin ist

- **Seitenleiste:**
  - Alle Seiten, Badges für offene Aufgaben, heutige Termine und anstehende Geburtstage.
  - Einklappbar, Claude-Akku unten.
- **Handy:** Leiste unten mit Heute, Kalender, Aufgaben, Journal und Mehr.
- **Begrüßung:** Einmal am Tag. Tippen oder Scrollen lässt sie in die Überschrift schrumpfen.
- **Heute-Seite mit Widgets:**
  - Termine heute
  - Aufgaben mit Abhaken, Rückgängig und Überfällig-Hinweis
  - Wetter über Open-Meteo, kostenlos und ohne Schlüssel
  - Nächstes Spiel als Countdown
  - Getränke-Zähler
  - Nächster Geburtstag
  - Notiz
- **Bearbeiten-Modus:** Widgets wackeln, lassen sich verschieben, entfernen und hinzufügen. Die Anordnung wird getrennt für PC, Tablet und Handy gespeichert.
- **Leise Töne:** Klick, Öffnen, Schließen, Erledigt, Hinweis, Fehler. Im Studio abschaltbar.
- **Studio (Teil 1):**
  - Aussehen: 6 Looks (Mitternacht, Eis, Graphit, Violett, Abendrot, Wald), Akzentfarbe, Glas-Unschärfe, Milchigkeit, Ecken, drei Überschrift-Stile, Live-Vorschau.
  - Hintergründe pro Seite: wie Standard, Look-Verlauf, Farbe oder eigenes Foto mit Unschärfe und Abdunkeln.
  - Widgets für PC, Tablet und Handy getrennt anordnen, ein- und ausblenden.
  - Seiten in der Seitenleiste umsortieren und ausblenden.
  - Profil, Töne und Bewegung, Claude-Schlüssel, Limit und Budget, Sicherung und Zurücksetzen.
- **Studio (Teil 2):**
  - Nox und Stimme: Nox-Kern mit Zuständen, Momente einzeln schaltbar, Größe.
  - OpenAI-Stimme (gpt-4o-mini-tts): Schlüssel, 13 Stimmen, Sprechart, Tempo, Hörprobe mit Klangwelle. Kosten zählen zum Monatsbudget. Ohne Schlüssel liest die Gerätestimme als Probe.
  - Bibliotheken: eigene Schriften hochladen und für Überschriften nutzen, eigene Symbole, alle eingebauten Symbole durchsuchen.
  - Benachrichtigungen für Termine, Aufgaben und Geburtstage mit Vorlauf und Ruhezeit (solange die App offen ist, Push folgt mit Supabase).
  - Bedienung: Tastenkürzel (Alt + 1 bis 9, Alt + S, Strg + K), Wischen zwischen den Hauptseiten auf dem Handy, Vibration.
  - Konto und Sync: Speicheranzeige, Supabase-Anmeldung folgt beim Online-Stellen.
- **Offline-Modus:** Die App startet auch ohne Internet.
- **Archiv:** Einträge werden nach 90 Tagen automatisch gelöscht.

- **Kalender:**
  - Ansichten Jahr, Monat, Woche und Tag, mit Zoom-Übergängen.
  - Klick wählt den Tag aus, Doppelklick zoomt rein. Auf dem Handy reicht nochmal Tippen.
  - Schnelleingabe mit Live-Vorschau, z. B. „Fr 18 Uhr Training“, „morgen 9:30 Zahnarzt“ oder „3.12. Geburtstag Max“.
  - Termine im Monat auf einen anderen Tag ziehen. In der Tagesansicht verschieben und die Dauer ändern, in 15-Minuten-Schritten.
  - Filter nach Kategorie, eigene Kategorien mit Farbe und Symbol, eigenes Symbol pro Termin.

- **Aufgaben:**
  - Board mit Heute, Diese Woche und Später. Fällige Aufgaben rutschen automatisch nach vorn.
  - Abhaken: Die Karte fliegt ins Erledigt darunter, mit Rückgängig. Montags wandert Erledigtes ins Archiv.
  - Karten zwischen Spalten ziehen und sortieren. Neue Aufgaben direkt in jeder Spalte eintippen.
  - Detailfenster mit Fälligkeit, Erinnerung, verknüpftem Termin, Teilaufgaben mit Fortschrittsbalken und Notiz.
- **Journal:**
  - Tagesseite zum Antippen: Stimmung, Energie, Schlaf, Stress, Getränke, Bewegung, Essen, Bildschirmzeit, Wetter, Mit wem, Was gemacht, Satz zum Tag.
  - Jeder Bereich lässt sich anpassen (Name, Optionen, Reihenfolge, Breite, ausblenden), dazu eigene Bereiche in fünf Arten.
  - Tag abschließen, zurückblättern zu früheren Tagen.
  - Auswertung: Stimmung im Jahr, Schlaf, Energie und Stress, Getränke, Aktivitäten und Erkenntnisse ab 7 Tagen.
- **Ausbildung:**
  - Zeitstrahl mit Stationen, Schulblöcken, Zwischen- und Abschlussprüfung und „Du bist hier“.
  - Amt: Stationen als 3D-Rad (wischen, Mausrad), Visitenkarte mit Kontakt, Dokumente (vorerst bis 1,5 MB im Gerät), Notizen, Restzeit der Station.
  - Berufsschule: Blockwochen, Stundenplan mit eigenen Zeiten, Fächer, Noten mit Gewichtung und Gesamtschnitt, Prüfungen.
  - Blockwochen und Prüfungen erscheinen automatisch im Kalender und auf „Heute“.
- **Sport:**
  - Eigener Verein und Lieblingsverein nebeneinander, Countdown mit Klapp-Ziffern, Form-Reihe, letzte Spiele, Tabelle.
  - Lieblingsverein automatisch über OpenLigaDB (kostenlos, ohne Schlüssel), alle 3 Stunden aktualisiert.
  - Eigener Verein: Spiele planen und eintragen, Tabellenplatz von Hand, optional das offizielle fussball.de-Widget.
  - Torwart-Saison: Spiele, Zu null, Gegentore, Paraden, gehaltene Elfer, Trainings (aus dem Journal).
  - Spiel eintragen per Sprache oder getipptem Satz, z. B. „2 zu 1 gewonnen, sechs Paraden, einen Elfer gehalten“.
  - Spiele beider Vereine erscheinen im Kalender und auf „Heute“.
- **Essen:**
  - Wochenplan mit Früh, Mittag und Abend. Rezepte per Ziehen oder Antippen einplanen, auch Freitext wie „Kantine“.
  - Fehlende Zutaten kommen automatisch auf die Einkaufsliste (abschaltbar), ohne Doppelte, Mengen werden zusammengezählt.
  - Einkaufsliste nach Laden und Kategorie, eigene Läden und Kategorien, die App merkt sich, wo du etwas einsortierst.
  - „Was esse ich heute?“ aus deinen Favoriten, Rezepte mit Portionen, „hab ich da / fehlt“, Kochmodus mit Timer.
- **Ideen:**
  - Pinnwand mit Karten: Satz, Link (z. B. Instagram, YouTube), Farbcodes, Bild oder Sprachnotiz.
  - Thema wird aus Stichworten erraten (Website, Edits, Aufkleber, Design, Sonstiges), Themen frei anpassbar.
  - Karten anpinnen, verschieben, nach Thema filtern, als Liste ansehen.
  - „Zur Aufgabe machen“ legt eine Aufgabe unter „Später“ an, „Zu Projekt hinzufügen“ verknüpft die Idee mit einem Projekt.
- **Projekte:**
  - Projektkarten in den Spalten Idee, Läuft, Pausiert und Fertig, per Ziehen verschiebbar (Handy: kurz gedrückt halten).
  - Fortschrittsring aus den Schritten, nächster Schritt direkt auf der Karte abhakbar.
  - Material mit „da / fehlt“, verknüpfte Ideen von der Pinnwand, Deadline erscheint im Kalender und auf „Heute“.
  - Sind alle Schritte erledigt, wandert das Projekt automatisch nach „Fertig“ (mit Rückgängig).
- **Geburtstage:**
  - Countdown zum nächsten Geburtstag als Wendezähler, am Tag selbst mit Konfetti.
  - Jahresring mit allen Geburtstagen und einem Zeiger auf heute, Personen-Karten nach Monaten sortiert.
  - Gruppen (Familie, Freunde, Team, Arbeit), Erinnerungen, Geschenkideen zum Abhaken, Notiz.
  - Glückwunsch-Hilfe mit Vorlagen (herzlich, locker, lustig, kurz), später persönlich über Claude.
  - Familienbezeichnungen (Mama, Papa, Oma, Opa, Tante, Onkel, Bruder, Cousine, Freundin …) und dein eigener Geburtstag mit Wunschliste.
  - Geburtstage erscheinen im Kalender.
- **Archiv:**
  - Erledigtes und Gelöschtes nach Herkunft (Aufgaben, Termine, Ideen, Projekte, Geburtstage), gruppiert nach Alter.
  - Jeder Eintrag zeigt, wie lange er noch bleibt. Nach 90 Tagen räumt die App automatisch auf.
  - Wiederherstellen legt den Eintrag zurück auf seine Seite, endgültig löschen mit Rückfrage.
- **Nox (Assistent):**
  - Sitzt unten rechts auf seiner Kante, schläft bei Ruhe ein, gähnt abends. Zur Seite ziehen oder „Nox, Pause“ versteckt ihn, für Erinnerungen kommt er trotzdem.
  - Morgens nach der Begrüßung: Nox tritt groß in die Mitte, die Punkte (Termine, fällige Aufgaben, Geburtstage, montags die Woche, ein persönlicher Satz) erscheinen nacheinander als Karten, er zeigt darauf und liest vor.
  - Standard ist nur Sprache. Text gibt es per Klick auf Nox, über den Knopf „Text“ im Briefing oder dauerhaft im Studio.
  - Mit OpenAI-Schlüssel versteht er dich über OpenAI (gpt-4o-mini-transcribe), auch auf iPhone und iPad.
  - Erkennt wiederkehrende Termine, die diese Woche fehlen, und fragt nach.
  - Vorschläge erscheinen als 3D-Karten: bestätigen per Knopf oder „passt“, einzelne abwählen („den zweiten nicht“), ändern („ändere den ersten auf 19 Uhr“) oder per Stift bearbeiten.
  - Versteht ohne Kosten: Termine (auch „jeden Donnerstag“), Aufgaben, Einkauf per Zuruf, Abhaken, Seiten öffnen, Kalender-Ansicht, „Was steht morgen an?“, Merken und Vergessen.
  - Alles andere und freie Gespräche über Claude Haiku (Schlüssel im Studio), Kosten laufen ins Monatsbudget.
  - „Hey Nox“ als Weckwort (am Laptop), Erinnerungen mit „Zeig mal“: Nox läuft hin und zeigt auf den Eintrag.
  - Gedächtnis: merkt sich, was du erzählst, Unwichtiges vergisst er nach 90 Tagen.
- **Bedienung und Effekte:**
  - Widget gedrückt halten: Bearbeiten wie am iPhone, verschieben und an der Ecke größer oder kleiner ziehen (pro Gerät).
  - Karten neigen sich zur Maus mit Lichtreflex, Fenster rücken den Rest nach hinten, Seiten kippen beim Wechsel weg.
  - Kalender blättert Monate wie ein Wandkalender um, das Journal blättert Tage wie Buchseiten.
  - Rollende Zahlen, Glanz beim Speichern, Überschriften schärfen sich beim Scrollen, Hintergrund mit Scroll-Tiefe.
- **Claude-Akku:** zeigt übrige Anfragen heute und das verbrauchte Monatsbudget in Euro (im Studio einstellbar).

Alle anderen Seiten zeigen vorerst „Im Bau“.

## Wo die Daten liegen

Im Moment nur auf dem jeweiligen Gerät (Browser-Speicher). Der Abgleich zwischen PC, Tablet und Handy kommt mit Supabase.

Der Datenspeicher (`js/store.js`) hat dafür schon einen Anschluss (`AS.store.sync`).

## Lokal ausprobieren

Im Ordner ein Terminal öffnen und starten:

```
python -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Online stellen mit GitHub Pages

1. Auf github.com ein neues Repository anlegen, z. B. `alltags-studio` (öffentlich).
2. Alle Dateien aus diesem Ordner hochladen: „Add file“, dann „Upload files“, alles reinziehen und „Commit changes“ klicken.
3. Unter **Settings, Pages** bei „Source“ den Punkt **Deploy from a branch** wählen, Branch `main`, Ordner `/ (root)`, dann **Save**.
4. Nach etwa einer Minute ist die App unter `https://DEINNAME.github.io/alltags-studio/` erreichbar.

Updates: Geänderte Dateien einfach erneut hochladen. Die App holt sich die neue Version beim nächsten Öffnen.

## Installieren

- **iPhone und iPad:** Die Adresse in **Safari** öffnen, auf „Teilen“ tippen und **Zum Home-Bildschirm** wählen.
- **Windows:** Die Adresse in **Edge** oder Chrome öffnen, dann in der Adressleiste auf das App-Symbol klicken und „Installieren“ wählen.

## Aufbau

```
index.html              Startseite
manifest.webmanifest    App-Name, Symbol, Farben
sw.js                   Offline-Modus
css/app.css             Aussehen (Glas-Look, Raster, Handy und Tablet)
js/icons.js             Symbole (Phosphor Icons, MIT-Lizenz)
js/store.js             Datenspeicher
js/sound.js             Töne
js/ui.js                Bausteine (Seitenleiste, Fenster, Hinweise, Datum)
js/aussehen.js          Looks, Hintergründe, Reihenfolge der Seiten
js/figur.js             Stimme, Mitteilungen, Tastenkürzel, Wischen, eigene Schriften
js/kern.js              Nox-Kern (Ringe, Zustände, Lautstärke)
js/effekte.js           3D-Effekte, rollende Zahlen, Glanz, Seitenwechsel
js/nox.js               Nox: Briefing, Vorschlagskarten, Befehle, Claude, Gedächtnis, Erinnerungen
img/figur/              die 17 Posen als WebP
js/app.js               Start und Navigation
js/pages/heute.js       Heute-Seite mit Widgets und Begrüßung
js/pages/kalender.js    Kalender
js/pages/erinnerungen.js    Aufgaben
js/pages/journal.js     Journal
js/pages/ausbildung.js  Ausbildung
js/pages/sport.js       Sport
js/pages/essen.js       Essen
js/pages/ideen.js       Ideen
js/pages/projekte.js    Projekte
js/pages/geburtstage.js Geburtstage
js/pages/archiv.js      Archiv
js/pages/studio.js      Studio
js/pages/platzhalter.js Seiten im Bau
fonts/                  Archivo und Inter (SIL Open Font License)
icons/                  App-Symbole
```

Kein Build-Schritt nötig: reines HTML, CSS und JavaScript. So lässt sich der Code auch in jedem anderen Werkzeug weiterbearbeiten.

## Nächste Schritte

1. Online stellen auf GitHub Pages
2. Supabase: Anmeldung, Sync zwischen Geräten, Schlüssel sicher auf dem Server
3. Benachrichtigungen auf dem Sperrbildschirm
4. Später, wenn du magst: eigene Seiten mit Baukasten
