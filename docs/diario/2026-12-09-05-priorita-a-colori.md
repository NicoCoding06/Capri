---
data: 2026-12-09
tag: ticket, grafica
---
# Ticket: il colore della priorità si vede davvero

## Il problema
Con il tema «Quaderno» i colori dei dati venivano mescolati al grigio (funzione `cc`) per non stonare con la carta. Per le priorità dei ticket però era troppo: le schede erano tutte bianche e la priorità si capiva solo dalla pillolina in alto. Nico ha chiesto colori più legati alla priorità, più evidenti, con una tonalità anche dentro il riquadro.

## L'idea
- Quattro colori pieni e facili da riconoscere: **Bassa verde, Media giallo, Alta arancio, Critica rosso**.
- Ogni scheda ha una **banda spessa a sinistra** del colore della priorità e il **fondo tinto** dello stesso colore (più forte per Critica, più leggero per Bassa).
- Anche i riquadri interni (scadenza, ultima nota) prendono la stessa tinta, un po' più chiara.
- La pillola della priorità è piena, con il testo scuro sul giallo e chiaro sugli altri.
- Critica ha in più il titolo sottolineato in rosso.
- Lo stesso colore va nelle colonne (vista a colonne), nella modalità focus, nelle statistiche e nella scelta dell'urgenza.

## Il codice, passo passo
1. Nuove variabili di colore, in ogni tema:

```css
--pr1:#3d8a45;--pr2:#d9a300;--pr3:#e0621c;--pr4:#cf2f2f;--pro1:#fff;--pro2:#1d1c1a;--pro3:#fff;--pro4:#fff;--prx:0%
```

`--pr1…4` sono i colori, `--pro1…4` il colore del testo sopra. Nel tema scuro i colori sono più chiari, il testo sopra è scuro e `--prx:5%` aggiunge un po' di tinta (sulla carta scura si vede meno).

2. Nel codice le priorità usano le nuove variabili, senza più passare da `cc()` (che le ingrigiva):

```js
const URG=[null,{n:'Bassa',c:'var(--pr1)',o:'var(--pro1)'}, … ];
```

e ogni scheda dichiara colore e livello:

```js
<article class="tk u${ul}…" style="--u:${u.c};--uo:${u.o}">
```

3. Il CSS della scheda:

```css
.tk{--tint:13%;--p2:color-mix(in oklab,var(--u) calc(9% + var(--prx,0%)),var(--p1));background:color-mix(in oklab,var(--u) calc(var(--tint) + var(--prx,0%)),var(--p1));border-left:8px solid var(--u);padding-left:20px}
.tk.u4{--tint:20%}.tk.u3{--tint:16%}.tk.u1{--tint:11%}
```

- `color-mix(in oklab, A 13%, B)` mescola il 13% del colore della priorità con la carta: viene una tinta leggera ma chiara.
- Ridefinire `--p2` dentro la scheda tinge anche i riquadri interni, che usano già quella variabile.
- `border-left:8px` è la banda.
- Le classi `u1…u4` cambiano solo la forza della tinta.

## Un intoppo durante la prova
All'inizio la banda era fatta con `box-shadow` e nelle foto del telefono non c'era. Il motivo: sui telefoni più deboli Capri accende la «modalità leggera», che toglie tutte le ombre (`box-shadow:none!important`). Con `border-left` la banda resta sempre.

## Come è stato provato
Foto della lista dei ticket su telefono e computer, chiaro e scuro: Media gialla, Critica rossa, fondi tinti, testi leggibili. Nessun errore nella pagina.

## Cosa si impara
Se un effetto grafico è importante per capire le cose (qui, la priorità), non va affidato a qualcosa che una modalità di risparmio può spegnere.
