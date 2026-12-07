---
data: 2026-12-08
tag: [giri, musica, fluidità]
---
# Giro 1: lo sfondo del lettore grande senza sfocatura costosa

## Il problema
Nel registro degli scatti, aprire il lettore grande (tocco sul mini lettore) è stato il blocco più lungo: oltre mezzo secondo su un telefono lento.
Lo sfondo era la copertina a 480 px con `filter: blur(50px)` steso su tutto lo schermo e ingrandito del 20%. Sfocare un'area così grande è uno dei lavori più pesanti per un browser.

## L'idea
Una copertina rimpicciolita a 8×8 pixel e poi allargata a tutto schermo è già sfocata da sola: il browser riempie i pixel mancanti con sfumature morbide. Quindi niente filtro.

## Il codice
```js
const c=document.createElement('canvas');c.width=c.height=8;
x.drawImage(im,0,0,8,8);
```
- Un canvas di 8×8 e la copertina piccola (160 px) disegnata dentro: restano 64 colori.

```js
for(let i=0;i<p.length;i+=4){const m=(p[i]+p[i+1]+p[i+2])/3;
  for(let j=0;j<3;j++)p[i+j]=Math.max(0,Math.min(255,(m+(p[i+j]-m)*1.5)*.5));}
```
- Per ogni pixel: `m` è la media dei tre colori. Allontanare ogni colore dalla media (`*1.5`) ravviva i colori (come `saturate`), `*.5` scurisce (come `brightness`). Su 64 pixel costa niente.

```js
bg.style.backgroundImage=`url(${c.toDataURL()})`;
```
- Il risultato diventa un'immagine piccolissima usata come sfondo; il CSS `.mpf-bg.cnv{filter:none}` toglie il vecchio filtro.

Se la copertina arriva da un altro sito (versione su GitHub Pages), il browser vieta di leggerne i pixel: `getImageData` lancia un errore e si torna al vecchio sfondo sfocato. `MBG` è un contatore: se nel frattempo cambi brano, la copertina vecchia arrivata in ritardo viene ignorata.

## Come è stato provato
Playwright sul telefono simulato: sfondo creato (`cnv`), colori della copertina visibili, nessun errore.

## Cosa si impara
Spesso l'effetto si ottiene «barando»: rimpicciolire e ingrandire un'immagine è gratis, sfocarla in tempo reale no.
