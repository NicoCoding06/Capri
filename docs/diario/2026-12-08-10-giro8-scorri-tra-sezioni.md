---
data: 2026-12-08
tag: [giri, telefono, gesti, navigazione]
---
# Giro 8: scorri di lato per cambiare sezione

## Il problema
Per passare da una sezione all'altra bisognava sempre arrivare con il pollice alla barra in basso.

## L'idea
Come nelle app con le schede: un colpo di dito verso sinistra porta alla sezione successiva della barra, verso destra alla precedente. Il contenuto segue un po' il dito, poi la transizione del giro di prima lo fa uscire dal lato giusto.

## Il codice
```js
if(t.clientX<24||t.clientX>innerWidth-24)return;
```
- Niente gesto vicino ai bordi: lì il telefono usa il suo «indietro».

```js
tg.closest('.tk,.mr,[data-mr],.kbw,input,textarea,select,...')||hsc(tg)
```
- Non parte da ticket e brani (hanno già i loro gesti), dai campi di testo né da un elenco che scorre di lato.
- `hsc` sale lungo i genitori dell'elemento toccato e controlla se uno scorre in orizzontale (`scrollWidth > clientWidth` e `overflow-x: auto`).

```js
if(!g.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){g=null;return;}
  if(Math.abs(dx)>16&&Math.abs(dx)>Math.abs(dy)*2)g.on=true;else return;}
```
- Se il dito va più in verticale, è uno scorrimento normale: il gesto si annulla.
- Diventa un cambio di sezione solo se va almeno il doppio in orizzontale.

```js
if(!(Math.abs(dx)>80||(Math.abs(dx)>45&&vel>.45))...)return back(v);
```
- Si cambia sezione con 80 px di spostamento, oppure 45 px se il colpo è veloce (`vel` = pixel al millisecondo). Altrimenti il contenuto torna al suo posto.

Il trucco finale: la transizione fotografa la sezione **ancora spostata** dal dito, così l'uscita parte da dove l'hai lasciata. Lo spostamento si toglie 60 ms dopo, quando la sezione è già nascosta.

## Come è stato provato
Gesti touch veri: Oggi → sinistra → Ticket, destra → Oggi; colpo corto o verticale = resta; su un ticket = resta (vale il gesto del ticket); nessuna sezione rimasta spostata.

## Cosa si impara
Un gesto «buono» è soprattutto una lista di casi in cui NON deve partire.
