#!/usr/bin/env python3
"""Baut die App für den schnellen Start.
Quelle ist index.dev.html (einzelne Skripte, gut zum Entwickeln).
Daraus entstehen js/app.bundle.js (alle Skripte in derselben Reihenfolge in einer Datei)
und index.html, die nur noch diese eine Datei lädt. Aufruf: python3 werkzeuge/bauen.py"""
import re, pathlib, hashlib
w = pathlib.Path(__file__).resolve().parent.parent
dev = (w / 'index.dev.html').read_text(encoding='utf-8')
quellen = re.findall(r'<script src="(js/[^"]+)"></script>', dev)
teile = []
for q in quellen:
    teile.append(f'/* ===== {q} ===== */\n' + (w / q).read_text(encoding='utf-8').rstrip() + '\n;')
bundle = '\n'.join(teile) + '\n'
import shutil, subprocess
(w / 'js/app.bundle.js').write_text(bundle, encoding='utf-8')
esb = shutil.which('esbuild') or ('/tmp/node_modules/.bin/esbuild' if pathlib.Path('/tmp/node_modules/.bin/esbuild').exists() else None)
if esb:
    subprocess.run([esb, str(w / 'js/app.bundle.js'), '--minify', '--target=es2020', '--allow-overwrite', '--log-level=warning', '--outfile=' + str(w / 'js/app.bundle.js')], check=True)
    bundle = (w / 'js/app.bundle.js').read_text(encoding='utf-8')
kurz = hashlib.sha1(bundle.encode()).hexdigest()[:8]
html = re.sub(r'(<script src="js/[^"]+"></script>\n?)+', f'<script src="js/app.bundle.js?v={kurz}"></script>\n', dev, count=1)
(w / 'index.html').write_text(html, encoding='utf-8')
sw = (w / 'sw.js').read_text(encoding='utf-8')
sw = re.sub(r"js/app.bundle.js\?v=[^']*'", f"js/app.bundle.js?v={kurz}'", sw)
(w / 'sw.js').write_text(sw, encoding='utf-8')
print(f'{len(quellen)} Skripte → js/app.bundle.js ({len(bundle)//1024} KB), Kennung {kurz}')
