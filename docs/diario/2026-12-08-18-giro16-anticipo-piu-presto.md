---
data: 2026-12-08
tag: [giri, musica]
---
# Giro 16: salti un brano e il prossimo è già pronto

## Il problema
Dopo il giro 15 il brano dopo partiva subito alla fine naturale di una canzone. Ma Capri ne chiedeva l'inizio solo **5 secondi** dopo l'avvio: se saltavi prima (capita spesso con la riproduzione casuale), l'anticipo non c'era ancora.

## L'idea
Chiedere l'inizio del successivo già **1,5 secondi** dopo l'avvio. A quel punto il brano attuale ha già i suoi dati, quindi la richiesta in più non gli ruba banda nel momento delicato.

Avevo provato anche ad anticipare il brano appena appoggi il dito su una riga, ma l'ho tolto: la richiesta vera parte 100 ms dopo e i due download si sarebbero intralciati.

## Il codice
```js
function mPrefetch(id){if(!id||MU.pf.has(id)||!muOnline()||OFF.ids().has(id))return;MU.pf.add(id);...
  fetch(u,{headers:{Range:'bytes=0-262143'},credentials:'same-origin'})...catch(()=>{MU.pf.delete(id);});}
```
- `MU.pf` è l'insieme dei brani già anticipati: niente richieste doppie. Oltre 40 si dimentica il più vecchio.
- Se la richiesta fallisce, il brano esce dall'insieme e potrà essere riprovato.
- Niente anticipo se il tablet non è raggiungibile o se il brano è già salvato sul telefono.

```js
AU.addEventListener('playing',()=>{clearTimeout(MU.pfT);MU.pfT=setTimeout(()=>mPrefetch(MU.queue[MU.qi+1]),1500);});
```
- Ogni volta che un brano parte, dopo 1,5 s si anticipa il successivo in coda.

## Come è stato provato
Rete lenta simulata, «successivo» toccato 3 secondi dopo l'avvio: il nuovo brano suona dopo 31-33 ms (prima circa 200).

## Cosa si impara
Anticipare è utile solo se arriva prima del bisogno: il «quando» conta quanto il «cosa».
