"""Pagina di prova del Cubo, fuori da Capri: python3 tools/cubo-prova.py uscita.html"""
import pathlib,sys
r=pathlib.Path(__file__).resolve().parent.parent/'src/cubo';f=lambda n:(r/n).read_text()
D='--bg:#151514;--p1:#1d1d1b;--p2:#252522;--p3:#2f2e2b;--line2:#55534d;--ink:#ebe7de;--ink2:#c3bfb4;--py:#f1cc2a;--py-on:#151514;--pr4:#f2615b;color-scheme:dark'
C='--bg:#ebe7de;--p1:#f8f6f0;--p2:#ddd8cc;--p3:#d3cdc0;--line2:#9f998d;--ink:#1d1c1a;--ink2:#4b4842;--py:#f6d21b;--py-on:#1d1c1a;--pr4:#b92a20;color-scheme:light'
pathlib.Path(sys.argv[1]).write_text(f'''<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Cubo</title>
<meta name="claude:search" content="Un rompicapo a tempo in italiano: si girano le file di un cubo con un colpetto del dito per mettere in fila colori uguali, fare punti e raggiungere il traguardo prima che scada il tempo. Livelli infiniti creati a caso, serie, catene e stelle. Un incrocio fra un cubo di Rubik e un gioco di combinazioni.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;600;700&display=swap">
<style>:root{{--r:4px;--sans:"DM Sans",system-ui,sans-serif;{C}}}
@media(prefers-color-scheme:dark){{:root:not([data-theme=light]){{{D}}}}}:root[data-theme=dark]{{{D}}}
*{{box-sizing:border-box}}html,body{{height:100%;margin:0;overscroll-behavior:none}}body{{background:var(--bg)}}#cubo{{height:100dvh;padding:12px 16px 16px}}
{f('cubo.css')}</style></head><body><main id="cubo"></main><script>
{f('base.js')}
{f('cubo.js')}
{{let m={{}};const k='capri-cubo2';window.CUBO=cuboMonta(document.getElementById('cubo'),{{leggi:()=>{{try{{return JSON.parse(localStorage.getItem(k))}}catch(e){{return m}}}},salva:d=>{{m=d;try{{localStorage.setItem(k,JSON.stringify(d))}}catch(e){{}}}}}});}}
</script></body></html>''')
