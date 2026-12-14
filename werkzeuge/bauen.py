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
SPAETER = ['studio', 'journal', 'ideen', 'archiv', 'kreativ', 'urlaub', 'website']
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
import json
teile = [f'window.AS = window.AS || {{}}; AS.SPAETER = {json.dumps(spaeter)};']
for q in quellen:
    teile.append(f'/* ===== {q} ===== */\n' + (w / q).read_text(encoding='utf-8').rstrip() + '\n;')
bundle = '\n'.join(teile) + '\n'
(w / 'js/app.bundle.js').write_text(bundle, encoding='utf-8')
if esb:
    subprocess.run([esb, str(w / 'js/app.bundle.js'), '--minify', '--target=es2020', '--allow-overwrite', '--log-level=warning', '--outfile=' + str(w / 'js/app.bundle.js')], check=True)
    bundle = (w / 'js/app.bundle.js').read_text(encoding='utf-8')
kurz = hashlib.sha1(bundle.encode()).hexdigest()[:8]
html = re.sub(r'(<script src="js/[^"]+"></script>\n?)+', f'<script src="js/app.bundle.js?v={kurz}"></script>\n', dev, count=1)
(w / 'index.html').write_text(html, encoding='utf-8')
sw = (w / 'sw.js').read_text(encoding='utf-8')
sw = re.sub(r"js/app.bundle.js\?v=[^']*'", f"js/app.bundle.js?v={kurz}'", sw)
# Nachgeladene Seiten trotzdem beim Installieren zwischenspeichern, damit sie offline da sind
sw = re.sub(r"const SPAETER = \[[^\]]*\];", "const SPAETER = " + json.dumps(list(spaeter.values())).replace('"', "'") + ";", sw)
(w / 'sw.js').write_text(sw, encoding='utf-8')
print(f'{len(spaeter)} Seiten zum Nachladen ({sum((w / v.split("?")[0]).stat().st_size for v in spaeter.values())//1024} KB)')
print(f'{len(quellen)} Skripte → js/app.bundle.js ({len(bundle)//1024} KB), Kennung {kurz}')
