#!/usr/bin/env python3
"""Ricostruisce index.html da src/shell.html + src/app.js."""
import base64, hashlib, os, pathlib, re, subprocess, sys
DEV = (' ' + os.environ['CAPRI_DEV_ORIGIN']) if os.environ.get('CAPRI_DEV_ORIGIN') else ''  # solo per le prove in locale
root = pathlib.Path(__file__).resolve().parent
shell = (root / 'src/shell.html').read_text()
app = (root / 'src/app.js').read_text()
# temi (24 dic): ogni file di src/temi/ sta in fondo allo stile (.css) o al posto di /*TEMI*/ in app.js (.js); prima i «0-…», comuni a tutti
temi = sorted((root / 'src/temi').glob('*.css')), sorted((root / 'src/temi').glob('*.js'))
assert app.count('/*TEMI*/') == 1
app = app.replace('/*TEMI*/', '\n'.join(f.read_text() for f in temi[1]))
shell = shell.replace('</style>', '\n'.join(f.read_text() for f in temi[0]) + '\n' + (root / 'src/giochi/giochi.css').read_text() + '\n' + (root / 'src/giochi/partite.css').read_text() + '\n</style>', 1)
# giochi (24 dic): sezione a parte, src/giochi/ (.css in fondo allo stile, .js al posto di /*GIOCHI*/ in app.js)
assert app.count('/*GIOCHI*/') == 1
app = app.replace('/*GIOCHI*/', (root / 'src/giochi/partite.js').read_text() + '\n' + (root / 'src/giochi/giochi.js').read_text())
# The Rizzler (27 dic): banco di Nico in src/rizzler/; il gioco degli amici è un programma a parte in rizzler/
assert app.count('/*RIZZLER*/') == 1
app = app.replace('/*RIZZLER*/', (root / 'src/rizzler/rizzler.js').read_text() + '\n' + (root / 'src/risparmi/risparmi.js').read_text() + '\n' + (root / 'src/giri/giri.js').read_text())
shell = shell.replace('</style>', (root / 'src/rizzler/rizzler.css').read_text() + '\n' + (root / 'src/risparmi/risparmi.css').read_text() + '\n' + (root / 'src/giri/giri.css').read_text() + '\n</style>', 1)  # giri.css per ultimo
out = shell.replace('/*APP*/', app)
# grafica: i commenti restano in src/shell.html (spiegano il perché delle regole), ma non viaggiano verso il telefono
_a = out.index('<style>') + 7; _b = out.index('</style>')
_css = re.sub(r'/\*.*?\*/', '', out[_a:_b], flags=re.S)
_css = re.sub(r'\n\s*\n+', '\n', re.sub(r'^[ \t]+', '', _css, flags=re.M))
out = out[:_a] + _css + out[_b:]
# Regole di sicurezza del browser (Content-Security-Policy): eseguono solo i file del sito
# e gli script scritti qui dentro (riconosciuti dalla loro impronta sha256).
hashes = ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(x.encode()).digest()).decode()
                  for x in re.findall(r'<script>(.*?)</script>', out, re.S))
csp = ("default-src 'self'; script-src 'self' " + hashes + "; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob: https:" + DEV + "; media-src 'self' blob: https://*.trycloudflare.com" + DEV + "; "
       "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.trycloudflare.com" + DEV + "; "
       "font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src 'none'; worker-src 'self'; manifest-src 'self'")
assert out.count('<!--CSP-->') == 1
out = out.replace('<!--CSP-->', '<meta http-equiv="Content-Security-Policy" content="' + csp + '">')
(root / 'index.html').write_text(out)
scripts = re.findall(r'<script>(.*?)</script>', out, re.S)
tmp = root / '.build-check.js'
tmp.write_text('\n;\n'.join(scripts))
r = subprocess.run(['node', '--check', str(tmp)], capture_output=True, text=True)
tmp.unlink()
if r.returncode:
    print(r.stderr); sys.exit(1)
print('index.html ricostruito,', len(out), 'byte, sintassi ok')
