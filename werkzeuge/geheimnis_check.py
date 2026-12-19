"""Geheimnis-Check: bricht ab, wenn ein echter Schlüssel im Repository landet.

Prüft alle von git verwalteten Dateien auf Muster von API-Schlüsseln (Anthropic, OpenAI, ElevenLabs,
GitHub, Supabase service_role) und auf .env-Dateien. Öffentliche Supabase-Schlüssel (anon und
publishable) sind erlaubt, weil sie für den Browser gedacht sind; geschützt wird über RLS.

Aufruf:  python werkzeuge/geheimnis_check.py      (läuft auch in GitHub Actions bei jedem Push)
"""
import base64, json, re, subprocess, sys

MUSTER = [
    ('Anthropic-Schlüssel', re.compile(r'sk-ant-[A-Za-z0-9_-]{20,}')),
    ('OpenAI-Schlüssel', re.compile(r'sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}')),
    ('ElevenLabs-Schlüssel', re.compile(r'\bsk_[a-f0-9]{40,}\b')),
    ('GitHub-Token', re.compile(r'\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{30,}')),
    ('Supabase-Geheimschlüssel', re.compile(r'\bsb_secret_[A-Za-z0-9_-]{20,}')),
    ('Privater Schlüssel', re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')),
]
JWT = re.compile(r'eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}')
AUSNAHMEN = ('js/lib/', 'js/symbole-paket.js', 'fonts/', 'icons/', 'bilder/')


def rolle(teil):
    try:
        return json.loads(base64.urlsafe_b64decode(teil + '=' * (-len(teil) % 4))).get('role')
    except Exception:
        return None


def main():
    dateien = subprocess.run(['git', 'ls-files'], capture_output=True, text=True, check=True).stdout.split('\n')
    funde = []
    for d in filter(None, dateien):
        name = d.rsplit('/', 1)[-1]
        if name == '.env' or (name.startswith('.env.') and not name.endswith('.example')):
            funde.append((d, '.env-Datei im Repository'))
            continue
        if d.startswith(AUSNAHMEN) or d.endswith(('.png', '.jpg', '.woff2', '.mp4', '.zip')):
            continue
        try:
            text = open(d, encoding='utf-8', errors='ignore').read()
        except (IsADirectoryError, FileNotFoundError):
            continue
        for art, m in MUSTER:
            if m.search(text):
                funde.append((d, art))
        for m in JWT.finditer(text):
            if rolle(m.group(1)) not in (None, 'anon'):
                funde.append((d, f'Supabase-Schlüssel mit Rolle „{rolle(m.group(1))}“'))
    if funde:
        print('Geheimnis-Check: Achtung, mögliche Schlüssel gefunden!')
        for d, art in funde:
            print(f'  {d}: {art}')
        print('Schlüssel sofort beim Anbieter sperren und neu erzeugen, dann aus dem Repository entfernen.')
        sys.exit(1)
    print('Geheimnis-Check: keine Schlüssel gefunden.')


if __name__ == '__main__':
    main()
