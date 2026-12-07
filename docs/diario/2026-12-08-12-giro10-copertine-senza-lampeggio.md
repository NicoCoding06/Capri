---
data: 2026-12-08
tag: [giri, musica, fluidità]
---
# Giro 10: le copertine non lampeggiano più

## Il problema
Ogni volta che l'elenco della musica si ridisegna (un «mi piace», un aggiornamento dal tablet, il cambio di scheda) le copertine tornavano icone grigie e poi ricomparivano una a una, quattro alla volta, ripassando dalla coda. Un lampeggio che fa sembrare tutto più lento di quanto sia.

## L'idea
Ricordare le copertine già caricate (`CVOK`: codice del brano + misura → indirizzo). Quando l'elenco si ridisegna, quelle note si rimettono subito, nello stesso fotogramma: il browser le ha già in memoria, quindi non c'è attesa.

## Il codice
```js
im.onload=()=>{el.textContent='';el.append(im);CVOK.set(el.dataset.cv+'|'+w,u);...}
```
- Quando una copertina arriva dalla coda, se ne annota l'indirizzo. `w` è la misura (160 o 480 px), perché la stessa copertina può servire piccola in un elenco e grande in una scheda.
- Oltre 3000 voci si toglie la più vecchia: la memoria non cresce senza limiti.

```js
const hit=CVOK.size?els.map(el=>CVOK.get(el.dataset.cv+'|'+cvW(el))):[];
els.forEach((el,i)=>{const u=hit[i];if(u){el.dataset.cvd=1;cvPut(el,u);}else if(muIO)muIO.observe(el);...});
```
- `cvW(el)` legge la larghezza dell'elemento, e leggere una misura obbliga il browser a calcolare l'impaginazione.
- Per questo **prima** si leggono tutte le misure (`map`) e **poi** si fanno tutte le modifiche (`forEach`). Alternandole («leggi, modifica, leggi, modifica…») il browser rifarebbe i calcoli a ogni riga: è il classico «layout thrashing».
- Le copertine mai viste seguono la strada di prima: si caricano quando entrano nello schermo.

## Come è stato provato
Dopo il cambio di scheda Album → Brani, le 5 copertine già caricate sono presenti subito, nella stessa esecuzione del codice, prima ancora che lo schermo venga ridisegnato.

## Cosa si impara
Leggere e scrivere il DOM a blocchi separati è una delle regole d'oro della fluidità nel browser.
