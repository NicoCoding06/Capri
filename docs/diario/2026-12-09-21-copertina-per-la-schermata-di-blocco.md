---
data: 2026-12-09
tag: musica, lettore
---
# Una copertina disegnata anche sulla schermata di blocco

## Il problema
Per i brani senza copertina, nel lettore grande c'è già la vignetta disegnata (didascalia, luna, periferia). Sulla schermata di blocco del telefono, però, si vedeva solo l'icona di Capri. La schermata di blocco non può mostrare un pezzo di pagina: vuole un'immagine.

## L'idea
Disegnare la stessa vignetta su un `canvas` di 512×512 punti, trasformarla in un'immagine PNG e darla alla Media Session, cioè le informazioni che il browser mostra sulla schermata di blocco.

## Il codice, passo passo
In `mSession` (che aggiorna titolo, artista e copertina della schermata di blocco), se il brano non ha copertina:

```js
if(!cu)mArt(t).then(u=>{if(u&&MU.queue[MU.qi]===t.i)navigator.mediaSession.metadata=new MediaMetadata({…artwork:[{src:u,sizes:'512x512',type:'image/png'}]});})
```

- Subito viene messa l'icona di Capri, così la schermata di blocco non resta mai vuota.
- Quando l'immagine disegnata è pronta, la si mette al suo posto, ma solo se nel frattempo il brano non è cambiato (`MU.queue[MU.qi]===t.i`).

`mArt(t)` disegna:
1. il fondo color carta e il retino: tanti puntini disposti a scacchiera, sfalsati di mezza distanza a ogni riga;
2. la periferia in fondo: rettangoli di altezze diverse con finestrelle, e un filo della luce che li attraversa (`quadraticCurveTo`);
3. la luna gialla: due cerchi sovrapposti riempiti con la regola `evenodd`, che colora solo la parte dove i cerchi non si coprono, cioè la falce;
4. la didascalia: un rettangolo bianco con un'ombra piena (un rettangolo scuro spostato di 7 punti), il titolo diviso su massimo 3 righe con `measureText` (misura quanto è larga una parola) e l'artista in corsivo sotto.

```js
c.toBlob(b=>{const u=URL.createObjectURL(b);ARTC.set(t.i,u); … },'image/png');
```

`toBlob` trasforma il disegno in un file PNG in memoria e `createObjectURL` gli dà un indirizzo `blob:` utilizzabile come immagine. Ne teniamo al massimo 8: oltre, la più vecchia viene liberata con `URL.revokeObjectURL`, per non sprecare memoria.

I colori sono quelli fissi del tema chiaro, perché la schermata di blocco non sa se Capri è in chiaro o in scuro.

## Come è stato provato
Con Playwright: disegnate due vignette (titolo corto e titolo lungo su tre righe) e mostrate in pagina per fotografarle. Poi avviato un brano senza copertina: la copertina della Media Session diventa un indirizzo `blob:`. La regola di sicurezza della pagina (`img-src … blob:`) permette già queste immagini.

## Cosa si impara
Un `canvas` permette di trasformare un disegno fatto col codice in un'immagine vera, da usare dove l'HTML non arriva.
