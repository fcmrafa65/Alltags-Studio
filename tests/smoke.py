"""Rauchtest für das Alltags-Studio.
Startet einen kleinen Webserver, öffnet die gebaute App in Chromium (PC und Handy),
geht jede Seite einmal durch und schlägt fehl, sobald ein JavaScript-Fehler auftritt
oder eine Seite leer bleibt. Läuft lokal mit `python3 tests/smoke.py` und auf GitHub bei jedem Push.
Es werden nur Beispieldaten im Browser verwendet, keine echten Konten."""
import http.server, json, os, socketserver, sys, threading, datetime
from functools import partial
from playwright.sync_api import sync_playwright

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('PORT', '8799'))
heute = datetime.date.today().isoformat()

# Beispieldaten (keine echten Daten)
BEISPIEL = {
    'termine': [{'id': 't1', 'titel': 'Beispieltermin', 'datum': heute, 'start': '23:30', 'ende': '23:45', 'kat': 'arbeit'}],
    'aufgaben': [{'id': 'a1', 'titel': 'Beispielaufgabe', 'spalte': 'heute', 'erledigt': False}],
    'nox': {'meldet': False},
    'pruefung': {'themen': [{'id': 'p1', 'name': 'Verwaltungsakt', 'stand': 'unsicher'}], 'karten': [{'id': 'k1', 'thema': 'p1', 'frage': 'Beispielfrage?', 'antwort': 'Beispielantwort.', 'kiste': 1, 'faellig': heute}]},
}


class Leise(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def server():
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(('127.0.0.1', PORT), partial(Leise, directory=WURZEL))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    srv = server()
    fehler = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for name, vp, mobil in [('pc', {'width': 1440, 'height': 900}, False), ('handy', {'width': 390, 'height': 844}, True)]:
            c = b.new_context(viewport=vp, is_mobile=mobil, has_touch=mobil, service_workers='block')
            pg = c.new_page()
            pg.on('pageerror', lambda e, n=name: fehler.append(f'[{n}] {e}'))
            url = f'http://127.0.0.1:{PORT}/'
            pg.goto(url)
            pg.evaluate("""d => { localStorage.clear(); localStorage.setItem('alltags-studio-auftritt', new Date().toISOString().slice(0, 10));
              localStorage.setItem('alltags-studio-begruessung-test', '1'); window.__d = d; }""", BEISPIEL)
            pg.goto(url + '#/heute'); pg.wait_for_timeout(1500)
            pg.evaluate("d => AS.store.aendern(x => { x.termine = d.termine; x.aufgaben = d.aufgaben; x.nox.meldet = false; x.pruefung = d.pruefung; x.einstellungen.begruessungAm = new Date().toISOString().slice(0,10); }, 'alles')", BEISPIEL)
            seiten = pg.evaluate("AS.alleSeiten().map(s => s[0])")
            for s in seiten:
                pg.evaluate(f"location.hash = '#/{s}'")
                pg.wait_for_timeout(900)
                leer = pg.evaluate("(() => { const m = document.getElementById('haupt'); return !m || m.innerText.trim().length < 5 || !!m.querySelector('.seite-laedt'); })()")
                if leer:
                    pg.wait_for_timeout(1500)
                    leer = pg.evaluate("(() => { const m = document.getElementById('haupt'); return !m || m.innerText.trim().length < 5 || !!m.querySelector('.seite-laedt'); })()")
                if leer:
                    fehler.append(f'[{name}] Seite {s} bleibt leer')
            # Lernkarten öffnen und eine Karte umdrehen
            pg.evaluate("location.hash = '#/pruefung'"); pg.wait_for_timeout(800)
            pg.click('[data-p="karten"]'); pg.wait_for_timeout(500)
            pg.click('#kk-los'); pg.wait_for_timeout(300); pg.click('#kk-karte'); pg.wait_for_timeout(300)
            if not pg.evaluate("!!document.querySelector('.kk-karte.offen')"):
                fehler.append(f'[{name}] Lernkarte lässt sich nicht umdrehen')
            c.close()
        b.close()
    srv.shutdown()
    if fehler:
        print('Fehler gefunden:\n' + '\n'.join(fehler))
        sys.exit(1)
    print(f'Alles gut: {len(seiten)} Seiten auf PC und Handy ohne Fehler.')


if __name__ == '__main__':
    main()
