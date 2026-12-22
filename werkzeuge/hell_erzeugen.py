"""Erzeugt css/hell-auto.css: die hellen Gegenstücke zu allen hart eingetragenen Dunkel-Farben.

Die App wurde dunkel gebaut, viele Regeln nutzen weiße, halbdurchsichtige Flächen (rgba(255,255,255,.08))
und dunkle feste Hintergründe. Im Hell-Modus (html[data-modus="hell"]) werden daraus dunkle, halbdurchsichtige
Flächen und helle Hintergründe. Nur geänderte Angaben landen in der Datei, alles gilt nur mit data-modus="hell".
Handarbeit (Variablen, Hintergrund, Sonderfälle) steht in css/hell.css und wird nach dieser Datei geladen.

Aufruf:  python werkzeuge/hell_erzeugen.py     (braucht einmalig: pip install tinycss2)
Nach Änderungen an app.css, bausteine.css oder stil-planer.css erneut laufen lassen.
"""
import colorsys, re, tinycss2

QUELLEN = ['css/app.css', 'css/bausteine.css', 'css/stil-planer.css']
ZIEL = 'css/hell-auto.css'
H = 'html[data-modus="hell"]'
FLAECHE = re.compile(r'^(background(-color|-image)?|border(-top|-right|-bottom|-left)?(-color)?|outline(-color)?|box-shadow|--[a-z0-9-]+)$')
FARBE = re.compile(r'^(color|fill|stroke|caret-color|text-decoration-color|-webkit-text-fill-color)$')
WEISS_RGBA = re.compile(r'rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([.\d]+)\s*\)')
HEX = re.compile(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')
RGBA = re.compile(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([.\d]+)\s*)?\)')
TINTE = (22, 30, 48)  # dunkles Blaugrau statt Weiß
# Bleiben in beiden Modi dunkel bzw. unverändert: Insel (wie am iPhone), Stil-Vorschauen, Edit-Vorschaubilder, Weihnachtsszene, Nox-Kern
AUSNAHME = re.compile(r'\.(insel|in-[a-z]|stl-v|ed-v|ed-tag|wn-|nox-kern|kern)')


def lum(r, g, b):
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255


def hell_aus_dunkel(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    l2 = 0.985 - l * 0.35
    r2, g2, b2 = colorsys.hls_to_rgb(h, l2, min(s, 0.45))
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)


def wandeln(prop, wert):
    neu = wert
    if FLAECHE.match(prop) or FARBE.match(prop):
        # fast deckendes Weiß (ab .5) ist eine bewusste weiße Pille und bleibt weiß; nur zarte Schleier werden dunkel
        neu = WEISS_RGBA.sub(lambda m: m.group(0) if FLAECHE.match(prop) and float(m.group(1)) >= .5 else 'rgba(%d,%d,%d,%s)' % (*TINTE, ('%.3f' % min(1, float(m.group(1)) * (0.75 if FLAECHE.match(prop) else 1.05))).rstrip('0').rstrip('.')), neu)
    if FLAECHE.match(prop) and prop != 'box-shadow':
        def hexf(m):
            x = m.group(1)
            x = ''.join(c * 2 for c in x) if len(x) == 3 else x
            r, g, b = int(x[0:2], 16), int(x[2:4], 16), int(x[4:6], 16)
            if lum(r, g, b) < 0.16 and not (r == g == b == 0):
                return '#%02x%02x%02x' % hell_aus_dunkel(r, g, b)
            return m.group(0)
        neu = HEX.sub(hexf, neu)

        def rgbf(m):
            r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
            a = m.group(4)
            if (r, g, b) == TINTE or lum(r, g, b) >= 0.16 or (r == g == b == 0):
                return m.group(0)
            r2, g2, b2 = hell_aus_dunkel(r, g, b)
            return 'rgba(%d,%d,%d,%s)' % (r2, g2, b2, a if a is not None else '1')
        neu = RGBA.sub(rgbf, neu)
        # schwarze Abdunklungen (Mulden, Rillen) werden im Hellen zu zarten grauen Mulden
        neu = re.sub(r'rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([.\d]+)\s*\)', lambda m: 'rgba(22,30,48,%s)' % ('%.3f' % (float(m.group(1)) * 0.28)).rstrip('0').rstrip('.'), neu)
    if FARBE.match(prop):
        # helle Pastell-Schrift (für dunklen Grund gedacht) wird im Hellen zur dunklen Variante desselben Farbtons
        neu = re.sub(r'(color-mix\(in srgb,\s*[^,]+?\s+\d+%\s*,\s*)(#fff|#ffffff|white)(\s*\))', lambda m: m.group(1) + '#000' + m.group(3), neu)
        # reine Farb-Variablen (Kategorie, Akzent, Feiertag …) als Schrift: im Hellen eine dunklere Stufe desselben Tons
        m0 = re.fullmatch(r'var\(--([a-z0-9-]+)(?:\s*,\s*[^)]+)?\)', neu.strip())
        if m0 and not re.match(r'(text|gut|warn|schlecht|auf-akzent|akzent-text)', m0.group(1)):
            neu = 'var(--akzent-text)' if m0.group(1) in ('akzent', 'akzent-hell') else 'color-mix(in srgb,%s 50%%,#000)' % neu.strip()
        def dunkler(r, g, b):
            h, l, s_ = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            r2, g2, b2 = colorsys.hls_to_rgb(h, 0.3, min(1, s_ * 1.1))
            return round(r2 * 255), round(g2 * 255), round(b2 * 255)
        def hexd(m):
            x = m.group(1); x = ''.join(c * 2 for c in x) if len(x) == 3 else x
            r, g, b = int(x[0:2], 16), int(x[2:4], 16), int(x[4:6], 16)
            if lum(r, g, b) > 0.5 and not (r == g == b == 255): return '#%02x%02x%02x' % dunkler(r, g, b)
            return m.group(0)
        neu = HEX.sub(hexd, neu)
        def rgbd(m):
            r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
            if (r, g, b) == TINTE or lum(r, g, b) <= 0.5 or (r == g == b == 255): return m.group(0)
            r2, g2, b2 = dunkler(r, g, b); a = m.group(4)
            return 'rgba(%d,%d,%d,%s)' % (r2, g2, b2, a if a is not None else '1')
        neu = RGBA.sub(rgbd, neu)
    if prop == 'box-shadow':  # Schatten im Hellen weicher
        neu = re.sub(r'rgba\(0,\s*0,\s*0,\s*([.\d]+)\)', lambda m: 'rgba(16,24,40,%s)' % ('%.3f' % (float(m.group(1)) * 0.45)).rstrip('0').rstrip('.'), neu)
    return neu if neu != wert else None


def praefix(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s:
            continue
        if s.startswith(':root'):
            out.append(H + s[5:])
        elif re.match(r'html\b', s):
            out.append('html[data-modus="hell"]' + s[4:])
        elif s.startswith('body'):
            out.append(H + ' ' + s)
        else:
            out.append(H + ' ' + s)
    return ','.join(out)


def regeln(liste, tiefe=0):
    teile = []
    for r in liste:
        if r.type == 'qualified-rule':
            sel = tinycss2.serialize(r.prelude).strip()
            if AUSNAHME.search(sel):
                continue
            decls = tinycss2.parse_declaration_list(r.content, skip_whitespace=True, skip_comments=True)
            neu = []
            decls = [d for d in decls if d.type == 'declaration']
            hat_grund = any(d.lower_name.startswith('background') for d in decls)
            for d in decls:
                wert = tinycss2.serialize(d.value).strip()
                # weiße Schrift ohne eigenen Hintergrund in derselben Regel stand auf dunklem Glas: im Hellen normale Schriftfarbe
                if d.lower_name == 'color' and not hat_grund and wert.lower() in ('#fff', '#ffffff', 'white'):
                    neu.append('color:var(--text)%s' % ('!important' if d.important else '')); continue
                w2 = wandeln(d.lower_name, wert)
                if w2 is not None:
                    neu.append('%s:%s%s' % (d.name, w2, '!important' if d.important else ''))
            if neu:
                teile.append('%s{%s}' % (praefix(sel), ';'.join(neu)))
        elif r.type == 'at-rule' and r.lower_at_keyword in ('media', 'supports', 'container') and r.content:
            innen = regeln(tinycss2.parse_rule_list(r.content, skip_whitespace=True, skip_comments=True), tiefe + 1)
            if innen:
                teile.append('@%s %s{%s}' % (r.at_keyword, tinycss2.serialize(r.prelude).strip(), '\n'.join(innen)))
    return teile


def main():
    alle = ['/* Automatisch erzeugt von werkzeuge/hell_erzeugen.py, nicht von Hand ändern. Gilt nur im Hell-Modus. */']
    for q in QUELLEN:
        roh = open(q, encoding='utf-8').read()
        t = regeln(tinycss2.parse_stylesheet(roh, skip_whitespace=True, skip_comments=True))
        alle.append('/* aus %s: %d Regeln */' % (q, len(t)))
        alle += t
    open(ZIEL, 'w', encoding='utf-8').write('\n'.join(alle) + '\n')
    print(ZIEL, 'geschrieben,', sum(1 for x in alle if not x.startswith('/*')), 'Regeln')


if __name__ == '__main__':
    main()
