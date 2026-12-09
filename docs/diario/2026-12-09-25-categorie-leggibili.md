---
data: 2026-12-09
tag: grafica, leggibilità
---
# Categorie leggibili sulla carta chiara

## Il problema
Nelle schede dei Ticket e del Diary la categoria sta in una piccola etichetta colorata (la «chip»). Con il tema chiaro «Quaderno» alcune erano quasi invisibili: «Burocrazia» era giallo chiaro su carta, «Casa» verde chiaro su fondo rosa.

Ho misurato il **contrasto** tra testo e sfondo (il numero che dice quanto si stacca una scritta: 1 = invisibile, 21 = nero su bianco; per un testo piccolo si consiglia almeno 4,5):

| Categoria | chiaro, prima | scuro |
|---|---|---|
| Burocrazia (giallo) | **1,48** | 4,89 |
| Casa (verde) | **1,80** | 4,50 |
| Lavoro (blu) | 2,72 | 3,31 |
| Sviluppo Capri (grigio) | 2,76 | 4,92 |

Nel tema scuro andava bene: i colori accesi si leggono sul nero. Sulla carta no.

## L'idea
Lasciare il colore della categoria (fondo e bordo restano tinti come prima) ma, **solo nel tema chiaro**, scurire il testo mescolandolo con l'inchiostro.

## Il codice, passo passo
In fondo al CSS di `src/shell.html`:

```css
:root{--chk:45%}
@media (prefers-color-scheme:dark){:root:not([data-th=l]){--chk:100%}}
:root[data-th=d],.dk{--chk:100%}
:root[data-th=l],.lt{--chk:45%}
.chip{color:color-mix(in oklab,var(--c) var(--chk),var(--ink))}
```

- `--chk` dice quanta parte del colore della categoria tenere nel testo. Le quattro righe seguono lo stesso schema di tutte le tinte del tema: chiaro di base, scuro se il telefono è in modalità scura (a meno che tu non abbia scelto «chiaro» dal menu), scuro o chiaro se l'hai scelto tu.
- `color-mix(in oklab, colore 45%, inchiostro)`: 45% colore della categoria e 55% inchiostro. Il verde resta verde ma diventa un verde scuro, il giallo diventa un ocra.
- Nel tema scuro `--chk` vale 100%: il testo resta esattamente com'era.
- `--c` è la variabile che ogni chip riceve già dal codice (il colore della categoria), quindi non è cambiato niente in `app.js`.

Ho provato anche 52%: «Burocrazia» arrivava a 4,05, ancora sotto 4,5; con 45% ci sta dentro.

## Come è stato provato
Uno script Playwright prende ogni chip, calcola il suo colore vero (disegnandolo su un canvas di 1 punto, così `color-mix` diventa un normale rosso-verde-blu), lo sovrappone agli sfondi trasparenti dei contenitori e calcola il contrasto:

| Categoria | chiaro, prima | chiaro, dopo |
|---|---|---|
| Burocrazia | 1,48 | **4,73** |
| Casa | 1,80 | **5,35** |
| Lavoro | 2,72 | **6,73** |
| Sviluppo Capri | 2,76 | **6,26** |

Il tema scuro dà gli stessi numeri di prima. Giro completo da telefono e computer senza errori.

## Cosa si impara
- Un colore che va benissimo su fondo scuro può sparire su fondo chiaro: i colori «accesi» sono chiari per natura.
- Non serve scegliere due palette: basta una variabile che cambia con il tema e `color-mix` per spostare il colore verso l'inchiostro.
- Il contrasto si può misurare, non solo guardare: è un numero, e sotto 4,5 un testo piccolo fa fatica.
