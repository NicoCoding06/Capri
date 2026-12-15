---
data: 2026-12-15
tag: grafica, icone, tema scuro
---
# I tre puntini del menu, finalmente visibili al buio

## Il problema
Nel controllo automatico di stamattina ho guardato le schermate del computer (1440×900) in tema scuro.
In alto a destra ci sono la lente, il «+» e il menu «⋯» (backup, tema, indirizzo pubblico, esci).
La lente e il «+» erano chiari, come devono essere sul fondo scuro. Il «⋯» invece **non si vedeva**:
tre puntini neri su un fondo quasi nero. Misurando i pixel della schermata, la differenza più grande
tra i puntini e il fondo era 20 su 255, cioè niente. Lo stesso sul telefono in scuro.
In chiaro il problema non si notava, perché il nero sulla carta chiara è quasi uguale all'inchiostro.

## L'idea
Le icone di Capri sono disegni raccolti in `src/shell.html`, ognuno dentro un `<symbol>`.
Prendono il colore del testo grazie a `fill="currentColor"`: «riempi con il colore del testo attorno».
Il disegno del menu, `i-menu`, non lo aveva: i suoi tre cerchi non dicevano di che colore essere,
e in un SVG un cerchio senza colore viene riempito di **nero**, sempre, chiaro o scuro.
Per di più i cerchi erano scritti annidati uno dentro l'altro (sei cerchi invece di tre).
Ho fatto un controllo su tutte le icone del foglio: era l'unica con questo difetto (il logo usa già il giallo `--py` di proposito).

## Il codice, passo passo
Prima:

```html
<symbol id="i-menu" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"><circle cx="12" cy="12" r="2"><circle cx="19" cy="12" r="2"></circle></circle></circle>…</symbol>
```

Dopo:

```html
<symbol id="i-menu" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g></symbol>
```
- `viewBox="0 0 24 24"`: il disegno è pensato in un quadrato di 24×24, come tutte le icone;
- `<g fill="currentColor">`: un gruppo che dà a tutto ciò che contiene il colore del testo del pulsante (`--ink`, chiaro al buio, china sulla carta);
- i tre `<circle … r="2"/>`: tre puntini di raggio 2 a sinistra, al centro e a destra, alla stessa altezza (`cy="12"`). Il `/` finale chiude ogni cerchio, così non finiscono uno dentro l'altro.

La stessa icona serve anche al pulsante delle impostazioni del collegamento in Musica, che quindi si aggiusta da solo.
Poi `python3 build.py` ha rigenerato `index.html`.

## Come è stato provato
Con Playwright, server di prova, telefono (390×844) e computer (1440×900), in chiaro e in scuro:
- il colore calcolato dei cerchi ora è quello del pulsante: `rgb(235, 231, 222)` in scuro, `rgb(29, 28, 26)` in chiaro;
- dalla schermata del pulsante, la differenza più grande tra puntini e fondo in scuro è passata da **20 a 211** su 255 (in chiaro resta 203);
- il menu si apre come prima;
- giro di tutte le sezioni su telefono e computer, chiaro e scuro: nessun errore della pagina.

## Cosa si impara
In un SVG il colore che non scrivi non è «trasparente» né «quello del testo»: è nero.
Per questo ogni icona nuova deve avere `fill="currentColor"` (o `stroke="currentColor"` per le linee),
e conviene sempre guardarla anche in tema scuro, dove il nero sparisce.
