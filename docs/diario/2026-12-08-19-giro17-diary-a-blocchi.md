---
data: 2026-12-08
tag: [giri, diary, fluidità]
---
# Giro 17: il Diary si costruisce a blocchi

## Il problema
Rifacendo l'analisi con il registro degli scatti, il passaggio più pesante rimasto era aprire il Diary: Capri costruiva subito **tutti** gli appunti (48 nelle prove, molti lunghi con codice), cioè una pagina alta 10 000 pixel, anche se sullo schermo se ne vedono due.

## L'idea
Disegnare subito solo i primi 12 appunti. In fondo c'è un elemento invisibile, la «sentinella»: quando ti avvicini (1500 px prima), arrivano altri 12, e così via. Scorrendo non vedi mai la fine «vuota».

## Il codice
```js
pins.forEach((x,i)=>parts.push((i?'':`<h2 class="dy-m">Fissati</h2>`)+dyCard(x)));
```
- Invece di un'unica stringa, una lista di pezzi: ogni pezzo è un appunto (più il titolo del mese, se è il primo di quel mese). Così si può tagliare in qualsiasi punto.

```js
DYL.io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))dyMore(12);},{rootMargin:'1500px 0px'});
```
- `IntersectionObserver` avvisa quando la sentinella entra nello schermo; `rootMargin` allarga lo schermo «immaginario» di 1500 px sopra e sotto, quindi l'avviso arriva in anticipo.

```js
s.insertAdjacentHTML('beforebegin',h);
```
- I nuovi appunti si inseriscono **prima** della sentinella, che resta sempre in fondo. `insertAdjacentHTML` aggiunge senza ricostruire quelli già presenti.

```js
function dyFill(y){let k=0;while(k++<40&&document.documentElement.scrollHeight<y+innerHeight*2&&dyMore(12));}
```
- Lo scorrimento ricordato (giro 5) potrebbe voler tornare a 18 000 px, ma con 12 appunti la pagina è più corta e il browser si fermerebbe prima. `dyFill` aggiunge blocchi finché la pagina è abbastanza lunga.

## Come è stato provato
Apertura: 12 appunti. Scorrendo fino in fondo: tutti e 48, sentinella sparita. Uscita e ritorno a 18 000 px: si torna esattamente lì.

## Cosa si impara
Non serve costruire ciò che nessuno sta guardando: è il principio delle liste «infinite» dei social.
