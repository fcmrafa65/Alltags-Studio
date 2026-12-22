#!/usr/bin/env python3
"""Baut die App für den schnellen Start.
Quelle ist index.dev.html (einzelne Skripte, gut zum Entwickeln).
Daraus entstehen js/app.bundle.js (alle Skripte in derselben Reihenfolge in einer Datei)
und index.html, die nur noch diese eine Datei lädt. Aufruf: python3 werkzeuge/bauen.py"""
import re, pathlib, hashlib
w = pathlib.Path(__file__).resolve().parent.parent
dev = (w / 'index.dev.html').read_text(encoding='utf-8')
quellen = re.findall(r'<script src="(js/[^"]+)"></script>', dev)
# Seiten, die erst beim ersten Öffnen nachgeladen werden (sie stellen keine Funktionen für andere Teile bereit)
SPAETER = ['studio', 'journal', 'ideen', 'archiv', 'kreativ', 'urlaub', 'website', 'aufgaben']
import shutil, subprocess
esb = shutil.which('esbuild') or ('/tmp/node_modules/.bin/esbuild' if pathlib.Path('/tmp/node_modules/.bin/esbuild').exists() else None)
(w / 'js/seiten').mkdir(exist_ok=True)
for alt in (w / 'js/seiten').glob('*.js'): alt.unlink()
spaeter = {}
for sid in SPAETER:
    q = f'js/pages/{sid}.js'
    if q not in quellen: continue
    quellen.remove(q)
    ziel = w / f'js/seiten/{sid}.js'
    if esb: subprocess.run([esb, str(w / q), '--minify', '--target=es2020', '--log-level=warning', '--outfile=' + str(ziel)], check=True)
    else: ziel.write_text((w / q).read_text(encoding='utf-8'), encoding='utf-8')
    spaeter[sid] = f'js/seiten/{sid}.js?v=' + hashlib.sha1(ziel.read_bytes()).hexdigest()[:8]
# Symbol-Paket für den Auswähler (werkzeuge/symbole_paket.py), lädt erst beim Öffnen
paket = w / 'js/symbole-paket.js'
if paket.exists():
    ziel = w / 'js/seiten/symbole.js'; ziel.write_bytes(paket.read_bytes())
    spaeter['symbole'] = 'js/seiten/symbole.js?v=' + hashlib.sha1(ziel.read_bytes()).hexdigest()[:8]
# Supabase-Bibliothek erst nach dem ersten Bild laden (js/sync.js lädt sie über AS.SUPABASE_DATEI)
sb_datei = None
if 'js/lib/supabase.js' in quellen:
    quellen.remove('js/lib/supabase.js')
    ziel = w / 'js/seiten/supabase.js'; ziel.write_bytes((w / 'js/lib/supabase.js').read_bytes())
    sb_datei = 'js/seiten/supabase.js?v=' + hashlib.sha1(ziel.read_bytes()).hexdigest()[:8]
    spaeter['supabase'] = sb_datei
import json
teile = [f'window.AS = window.AS || {{}}; AS.SPAETER = {json.dumps({k: v for k, v in spaeter.items() if k != "supabase"})}; AS.SUPABASE_DATEI = {json.dumps(sb_datei)};']
for q in quellen:
    teile.append(f'/* ===== {q} ===== */\n' + (w / q).read_text(encoding='utf-8').rstrip() + '\n;')
bundle = '\n'.join(teile) + '\n'
(w / 'js/app.bundle.js').write_text(bundle, encoding='utf-8')
if esb:
    subprocess.run([esb, str(w / 'js/app.bundle.js'), '--minify', '--target=es2020', '--allow-overwrite', '--log-level=warning', '--outfile=' + str(w / 'js/app.bundle.js')], check=True)
    bundle = (w / 'js/app.bundle.js').read_text(encoding='utf-8')
kurz = hashlib.sha1(bundle.encode()).hexdigest()[:8]
html = re.sub(r'(<script src="js/[^"]+"></script>\n?)+', f'<script src="js/app.bundle.js?v={kurz}"></script>\n', dev, count=1)
# CSS: alle Stylesheets in Reihenfolge zu einer verkleinerten Datei (eine Anfrage, rund 10 % kleiner)
css_links = re.findall(r'<link rel="stylesheet" href="(css/[^"?]+)">', html)
if css_links:
    css = '\n'.join((w / c).read_text(encoding='utf-8') for c in css_links)
    if esb:
        css = subprocess.run([esb, '--loader=css', '--minify', '--log-level=warning'], input=css, capture_output=True, text=True, check=True).stdout
    (w / 'css/app.bundle.css').write_text(css, encoding='utf-8')
    css_kurz = hashlib.sha1(css.encode()).hexdigest()[:8]
    html = re.sub(r'(<link rel="stylesheet" href="css/[^"]+">\n?)+', f'<link rel="stylesheet" href="css/app.bundle.css?v={css_kurz}">\n', html, count=1)
    print(f'{len(css_links)} Stylesheets → css/app.bundle.css ({len(css)//1024} KB)')
(w / 'index.html').write_text(html, encoding='utf-8')
sw = (w / 'sw.js').read_text(encoding='utf-8')
sw = re.sub(r"js/app.bundle.js\?v=[^']*'", f"js/app.bundle.js?v={kurz}'", sw)
if css_links:
    sw = re.sub(r"const CSS = '[^']*';", f"const CSS = 'css/app.bundle.css?v={css_kurz}';", sw)
# Nachgeladene Seiten trotzdem beim Installieren zwischenspeichern, damit sie offline da sind
sw = re.sub(r"const SPAETER = \[[^\]]*\];", "const SPAETER = " + json.dumps(list(spaeter.values())).replace('"', "'") + ";", sw)
(w / 'sw.js').write_text(sw, encoding='utf-8')
print(f'{len(spaeter)} Seiten zum Nachladen ({sum((w / v.split("?")[0]).stat().st_size for v in spaeter.values())//1024} KB)')
print(f'{len(quellen)} Skripte → js/app.bundle.js ({len(bundle)//1024} KB), Kennung {kurz}')
# Hell-Modus: erinnert daran, css/hell-auto.css neu zu erzeugen, wenn die Dunkel-Gestaltung neuer ist
_auto = w / 'css' / 'hell-auto.css'
if _auto.exists() and any((w / 'css' / q).stat().st_mtime > _auto.stat().st_mtime + 1 for q in ('app.css', 'bausteine.css', 'stil-planer.css')):
    print('Hinweis: app.css, bausteine.css oder stil-planer.css ist neuer als css/hell-auto.css. Bitte „python werkzeuge/hell_erzeugen.py“ laufen lassen.')
