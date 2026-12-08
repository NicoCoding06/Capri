---
data: 2026-12-09
tag: libri, grafica
---
# Libri senza copertina: un quaderno col dorso colorato

## Il problema
I libri senza copertina (per esempio i file TXT) avevano una copertina disegnata dal sito con un gradiente scuro e un bordo colorato al neon, l'etichetta del formato in font da terminale: un resto del vecchio tema.

## Cosa è cambiato
La copertina generata ora è un quaderno:
- fondo di carta a retino, bordo a china;
- a sinistra un dorso largo, del colore del libro ma smorzato (tinta calcolata dal codice del libro, così ogni libro ha il suo);
- il titolo in un'etichetta bianca col bordo, come quelle che si incollano sui quaderni;
- il formato («TXT», «EPUB»…) con l'evidenziatore giallo.

## Il codice
Il colore di ogni libro c'era già: `--h` è un numero da 0 a 359 calcolato sommando i caratteri del codice del libro (`lbCover` in app.js). Prima si usava con saturazione al 70-90% (colori accesi); ora:

```css
.lb-gen{background:var(--tone-i) 0 0/5px 5px,var(--p1);border:1.5px solid var(--ink);border-left:9px solid hsl(var(--h) 32% 50%)}
```

`hsl(tinta, saturazione, luminosità)`: con saturazione al 32% il colore resta riconoscibile ma tranquillo, come la carta colorata di un quaderno.

L'etichetta del titolo:

```css
.lb-gen b{font:700 14px/1.18 var(--serif);background:var(--p1);padding:2px 4px;box-shadow:0 0 0 1px var(--ink)}
```

`box-shadow:0 0 0 1px` disegna un bordo sottile senza cambiare la misura del riquadro.

## Come è stato provato
Due libri TXT finti in una cartella di prova, avviando il server con `--libri`. Foto della libreria su telefono, chiaro e scuro: dorso verde e verde oliva, titoli leggibili, formato evidenziato. Il lettore si apre ancora.

## Cosa si impara
Per smorzare un colore senza cambiarne la tinta basta abbassare la saturazione in `hsl()`.
