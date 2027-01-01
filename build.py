#!/usr/bin/env python3
"""Ricostruisce index.html da src/shell.html + src/app.js."""
import base64, hashlib, os, pathlib, re, subprocess, sys
DEV = (' ' + os.environ['CAPRI_DEV_ORIGIN']) if os.environ.get('CAPRI_DEV_ORIGIN') else ''  # solo per le prove in locale
root = pathlib.Path(__file__).resolve().parent
shell = (root / 'src/shell.html').read_text()
app = (root / 'src/app.js').read_text()
shell = shell.replace('</style>', (root / 'src/giochi/giochi.css').read_text() + '\n' + (root / 'src/giochi/partite.css').read_text() + '\n</style>', 1)
# giochi (24 dic): sezione a parte, src/giochi/ (.css in fondo allo stile, .js al posto di /*GIOCHI*/ in app.js)
assert app.count('/*GIOCHI*/') == 1
app = app.replace('/*GIOCHI*/', (root / 'src/giochi/partite.js').read_text() + '\n' + (root / 'src/giochi/giochi.js').read_text())
# The Rizzler (27 dic): banco di Nico in src/rizzler/; il gioco degli amici è un programma a parte in rizzler/
assert app.count('/*RIZZLER*/') == 1
app = app.replace('/*RIZZLER*/', (root / 'src/rizzler/rizzler.js').read_text() + '\n' + (root / 'src/risparmi/risparmi.js').read_text() + '\n' + (root / 'src/giri/giri.js').read_text()
    + '\n' + '\n'.join((root / 'src/cubo' / f).read_text() for f in ('base.js', 'cubo.js', 'capri.js')))  # Cubo (30 dic)
shell = shell.replace('</style>', (root / 'src/rizzler/rizzler.css').read_text() + '\n' + (root / 'src/risparmi/risparmi.css').read_text() + '\n' + (root / 'src/giri/giri.css').read_text() + '\n' + (root / 'src/cubo/cubo.css').read_text() + '\n'
    + '\n'.join(f.read_text() for f in sorted((root / 'src/schermate').glob('*.css'))) + '\n</style>', 1)  # schermate per ultime (28 dic)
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

# OSPITE (31 dic): gioco a parte, src/ospite/ → ospite/index.html, una pagina sola (codice, stile e carattere insieme:
# così un aggiornamento a metà non può mescolare file vecchi e nuovi)
O = root / 'src/ospite'
FILE = 'geo engine creatures beasts fauna hosts city galaxy globe audio core spiega parole games icons stage views tutor cloud ui'.split()
js = 'globalThis.OSPITE_CAPRI=true;\n' + '\n;\n'.join((O / (f + '.js')).read_text() for f in FILE)
assert '</script' not in js.lower()
css = ("@font-face{font-family:'Jersey 15';src:url(data:font/woff2;base64," + base64.b64encode((O / 'jersey15.woff2').read_bytes()).decode()
       + ") format('woff2');font-display:block}\n" + (O / 'style.css').read_text())
pag = (O / 'pagina.html').read_text().replace('/*STILE*/', css).replace('/*GIOCO*/', js)
h = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
pag = pag.replace('<!--CSP-->', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-' + h + '\'; '
    "style-src 'unsafe-inline'; font-src data:; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'\">", 1)
tmp.write_text(js)
r = subprocess.run(['node', '--check', str(tmp)], capture_output=True, text=True)
tmp.unlink()
if r.returncode:
    print(r.stderr); sys.exit(1)
(root / 'ospite').mkdir(exist_ok=True)
(root / 'ospite/index.html').write_text(pag)
print('ospite/index.html ricostruito,', len(pag), 'byte, sintassi ok')
