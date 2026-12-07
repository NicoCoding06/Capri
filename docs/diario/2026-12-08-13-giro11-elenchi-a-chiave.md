---
data: 2026-12-08
tag: [giri, fluidità, ticket, note]
---
# Giro 11: gli elenchi cambiano solo dove serve

## Il problema
Quando arrivava una modifica (da un altro dispositivo, da Siri, dal server), Ticket e Note ricostruivano **tutto** l'elenco con `innerHTML`. Il browser buttava via tutte le schede e ne creava di nuove: lavoro inutile, e sul telefono a volte un piccolo salto o un lampo mentre stavi guardando.

## L'idea
Un aggiornamento «a chiave»: ogni scheda ha un codice (`data-id` per i ticket, `data-nid` per le note) e ricorda l'HTML da cui è nata. Al nuovo giro:
- se l'HTML è identico, la scheda resta com'è (stesso elemento, nessun lavoro);
- se è cambiato, si sostituisce solo quella;
- se ha cambiato posto, si sposta;
- quelle che non ci sono più si tolgono.

## Il codice
```js
const old=new Map();for(const el of [...g.children]){const k=el.dataset.id||el.dataset.nid;if(k&&!old.has(k))old.set(k,el);else el.remove();}
```
- Una mappa codice → scheda attuale. Elementi senza codice (scheletri di caricamento, messaggi «vuoto») si tolgono.

```js
if(el&&el._h===x.h)old.delete(x.k);
else{tpl.innerHTML=x.h;const n=tpl.content.firstElementChild;n._h=x.h;if(el){el.replaceWith(n);...}el=n;}
```
- `_h` è l'HTML con cui la scheda è stata creata: confrontare due stringhe costa pochissimo.
- Per creare una scheda nuova si usa un `<template>`: il suo contenuto non viene mostrato finché non lo inseriamo.

```js
const want=prev?prev.nextElementSibling:g.firstElementChild;if(want!==el)g.insertBefore(el,want);prev=el;
```
- Scorre l'elenco nell'ordine giusto: se al posto giusto c'è già la scheda giusta non si tocca niente, altrimenti la si sposta lì.

Quando l'elenco cambia «tipo» (vista a colonne, messaggio «nessun ticket», Da leggere) si torna a `innerHTML` e `g.dataset.mk=''` dice al giro dopo di ripartire da zero.

## Come è stato provato
Modificato un ticket dal server mentre la pagina era aperta: 13 schede su 14 restano gli stessi elementi, solo quella cambiata è nuova. Stessa prova sulle note: 15 tenute, 1 nuova.

## Cosa si impara
È l'idea alla base di React e simili (la «riconciliazione»), fatta in 15 righe: confrontare prima di toccare il DOM.
