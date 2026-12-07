---
data: 2026-12-08
tag: [giri, musica, reattività]
---
# Giro 4: un anello che gira mentre il brano si carica

## Il problema
Con la rete lenta, tra il tocco su un brano e il primo suono può passare quasi un secondo. In quel tempo niente sullo schermo diceva «ci sto lavorando»: sembrava che il tocco non fosse arrivato e veniva voglia di toccare di nuovo (o di ricaricare la pagina).

Ho anche misurato il passaggio da un brano al successivo: circa 0,1 s in casa, 0,2-0,8 s con rete lenta. Nelle prove un secondo «salto» dipendeva da un file di prova rovinato apposta: Capri lo riconosce e passa oltre, come deve.

## L'idea
Se il brano non parte entro un quarto di secondo, un anello colorato gira attorno al pulsante play, nel mini lettore e nel lettore grande. Sparisce appena il suono parte o se metti in pausa.

## Il codice
```js
const on=()=>{clearTimeout(bt);bt=setTimeout(()=>{if(!AU.paused||MU.wantPlay)document.body.classList.add('mbuf');},250);};
```
- Aspetta 250 ms prima di mostrare l'anello: se il brano parte subito, niente lampeggi inutili.
- `MU.wantPlay` vale `true` tra la richiesta di suonare e l'inizio vero del suono.

```js
AU.addEventListener('waiting',on);
['playing','pause','error','emptied','ended'].forEach(e=>AU.addEventListener(e,off));
```
- `waiting` = il lettore aspetta dati; `playing` = il suono è partito.

```js
const P=AU.play.bind(AU);AU.play=function(){MU.wantPlay=true;const r=P();...};
```
- Ogni chiamata a `AU.play()` in Capri passa da qui: è il modo più semplice per sapere che vuoi ascoltare, senza toccare tutti i punti che la chiamano.

```css
body.mbuf .mp-play::after{opacity:1;animation:spinlogo .8s linear infinite}
```
- L'anello è un bordo con un solo lato colorato che ruota: ruotare (`transform`) è un lavoro della scheda grafica, quindi non rallenta niente.

## Come è stato provato
Rete simulata molto lenta (700 ms di attesa): l'anello compare a 0,45 s, sparisce a 1,1 s quando parte il suono; con la pausa sparisce subito.

## Cosa si impara
La fluidità si sente anche così: un'attesa con un segno di vita sembra più corta di un'attesa nel vuoto.
