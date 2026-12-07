---
data: 2026-12-08
tag: [giri, comodità, navigazione]
---
# Giro 5: Capri ricorda dove eri arrivato

## Il problema
Cambiando sezione si tornava sempre in cima. Se in Musica eri sceso a metà dei brani e andavi un attimo in Oggi, al ritorno dovevi riscorrere tutto.

## L'idea
Come nelle app vere:
1. Ogni sezione ricorda il punto di scorrimento per 15 minuti.
2. Toccare la sezione in cui sei già riporta in cima, con uno scorrimento morbido.
3. In Musica, se sei già in cima dentro un artista, un album o una playlist, un altro tocco torna all'elenco.

## Il codice
```js
if(prevV&&prevV!==v)SCR[prevV]={y:scrollY,at:Date.now()};
```
- Prima di cambiare sezione, `route()` salva in `SCR` lo scorrimento (`scrollY`) della sezione che lasci e l'ora.

```js
const sp=SCR[v];scrollTo(0,sp&&Date.now()-sp.at<15*60e3?sp.y:0);
```
- Arrivando, se il salvataggio ha meno di 15 minuti (`15*60e3` millisecondi) torni lì, altrimenti in cima.
- Avviene dentro `swap`, cioè dopo aver ridisegnato la sezione, quindi l'altezza della pagina è già quella giusta.

```js
document.addEventListener('click',e=>{const a=e.target.closest('[data-nav]');if(!a||a.dataset.nav!==S.view)return;...
  if(scrollY>8){scrollTo({top:0,behavior:'smooth'});return;}
  if(S.view==='musica'&&MU.sel){MU.sel=null;renderMusic();}});
```
- Il tocco su una voce della barra che è già quella attiva non cambia sezione (l'indirizzo è lo stesso): qui lo intercettiamo e riportiamo in cima.

## Come è stato provato
Musica scorsa a 700 px → Oggi (0) → Musica (di nuovo 700) → tocco su Musica (0).

## Cosa si impara
Le piccole abitudini delle app (tocca la scheda per tornare su) le aspettiamo ovunque: quando mancano, l'app sembra «goffa» anche se è veloce.
