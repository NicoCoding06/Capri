---
data: 2026-12-08
tag: design, pulsanti, grafica, telefono
---
# Nuovo look: pulsanti tonali, pillola che scivola, mascotte negli stati vuoti

## Il problema
I pulsanti avevano tutti un bordo grigio e sfondi simili: sembravano un po' «da modulo». Nico ha scelto tra tre stili (Chip cyberpunk, Vetro, Tonale) un misto: pulsanti **tonali** puliti, con l'**angolo tagliato** solo sul pulsante principale. Più quattro extra: barra flottante con pillola, effetti al tocco, schede ordinate, mascotte negli stati vuoti.

## Le idee e il codice

### 1. Pulsanti tonali
```css
.btn{border:0;background:rgba(255,255,255,.075);border-radius:14px}
.btn.ok{background:color-mix(in srgb,var(--fn) 15%,transparent);color:var(--fn)}
```
- Niente bordo: il pulsante è una macchia di colore leggera. `color-mix(... 15%, transparent)` = il colore dell'azione al 15%, con la scritta nello stesso colore pieno.

```css
.btn.pri{background:var(--acc);clip-path:polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px)}
```
- `clip-path: polygon(...)` ritaglia il pulsante con sei punti: mancano l'angolo in alto a sinistra e quello in basso a destra. È il dettaglio «Edgerunners».
- `clip-path` taglia anche il bordo di focus, quindi per la tastiera il contorno si disegna **dentro** con `box-shadow: inset`.

### 2. La pillola che scivola
```js
p.style.width=a.offsetWidth+'px';p.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;
```
- Un solo elemento (`.nav-pill`) sta dietro le voci; a ogni cambio di sezione `navPill()` lo sposta sotto la voce attiva. La curva `cubic-bezier(.3,1.25,.4,1)` va un filo oltre e torna: effetto molla.
- Funziona anche in orizzontale (barra verticale del Thor) perché usa sia `offsetLeft` sia `offsetTop`.

Un errore trovato provando: avevo scritto `.nav{position:relative}` e sul telefono la barra era finita in alto, perché quella regola cancellava `position:fixed`. La soluzione è `:where(.nav){position:relative}`: `:where()` ha specificità zero, quindi qualsiasi altra regola su `.nav` vince.

### 3. Lampo al tocco
```js
i.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
```
- Al tocco nasce un cerchio centrato sul punto esatto del dito, che si allarga (`scale`) e sparisce (`opacity`). Sono le due proprietà che la scheda grafica anima senza fatica.
- Su Android, una vibrazione di 8 ms per sezioni, «mi piace», play e pulsanti principali (`navigator.vibrate`; l'iPhone non la permette ai siti).

### 4. Schede e stati vuoti
- L'icona nel titolo di ogni scheda sta in un riquadro tinto del colore della scheda.
- Quando una lista è vuota compare Bit, la mascotte (che dondola; se stai cercando, si guarda intorno), con il pulsante giusto: «Nuovo ticket», «Nuova nota», «Nuovo appunto» o «Togli i filtri».

In modalità leggera niente lampo, niente dondolio, pillola senza animazione.

## Come è stato provato
Telefono, computer e schermo del Thor: pillola esattamente sotto la voce attiva (scarto 0 px), «Togli i filtri» riporta tutti i 14 ticket, nessun errore.

## Cosa si impara
Un buon sistema di pulsanti è fatto di pochi livelli chiari: uno principale (pieno), gli altri tonali. E con `:where()` si scrivono regole «di base» che non rubano mai il posto a quelle specifiche.
