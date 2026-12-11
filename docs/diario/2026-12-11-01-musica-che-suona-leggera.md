---
data: 2026-12-11
tag: musica, fluidità, batteria
---
# Musica che suona più leggera

## Il problema
Nel controllo automatico di stamattina ho misurato quanto lavora il telefono **mentre la musica suona** e la pagina è ferma.
Telefono simulato (390×844) con il processore rallentato 4 volte, come un telefono economico, 3 secondi a pagina ferma con un brano in riproduzione:
- il browser ricalcolava la disposizione della pagina (layout) **11 volte in 3 secondi**, cioè circa 4 volte al secondo;
- il processore lavorava **140-150 ms ogni 3 secondi**, e **190-230 ms** con il lettore grande aperto.

Senza musica, tutte le sezioni stanno a zero. Quindi il lavoro veniva dal lettore. Si ascolta musica anche per ore con lo schermo acceso, e ogni ricalcolo consuma batteria.

## L'idea
Il browser manda l'evento `timeupdate` circa 4 volte al secondo. A ogni evento la funzione `mTime` riscriveva tutto:
- il tempo «0:18» e la durata «0:59», sia del lettore piccolo sia di quello grande, anche quando il lettore grande è chiuso;
- la barretta sottile del telefono, cambiandone la **larghezza** (`width`). La larghezza obbliga il browser a ricalcolare la disposizione;
- la posizione per la schermata di blocco (`setPositionState`).

Però il testo «0:18» cambia solo una volta al secondo, e il lettore grande chiuso non lo vede nessuno. La barretta si può muovere con `transform`, che lo fa la scheda grafica senza ricalcolare niente (è la regola di Capri per tutto ciò che si muove di continuo).

## Il codice, passo passo
Un piccolo promemoria dei valori già scritti:

```js
const MTS={};const mTxt=(sel,v)=>{if(MTS[sel]!==v){MTS[sel]=v;$(sel).textContent=v;}};
```
- `MTS` ricorda l'ultimo testo scritto in ogni casella.
- `mTxt` scrive nella pagina solo se il testo è diverso da quello di prima. Tre volte su quattro è uguale, e non si tocca niente.

Dentro `mTime`:

```js
big=!$('#mpf').hidden;
for(const [r,cu,du] of big?[[…piccolo…],[…grande…]]:[[…piccolo…]]){ … }
```
- `big` vale vero solo se il lettore grande è aperto. Se è chiuso si aggiorna solo il lettore piccolo.
- Quando lo apri, `mOpen` chiama già `mTime`, quindi il lettore grande parte con il tempo giusto.

```js
$('#mp-prog i').style.transform=`scaleX(${p/100})`;
```
- La barretta ora è sempre larga il 100% e viene «schiacciata» in orizzontale. Per esempio `scaleX(0.3)` la mostra al 30%.
- Nel CSS: `width:100%;transform:scaleX(0);transform-origin:0 50%`. `transform-origin` la fa crescere da sinistra, non dal centro.

```js
const sec=Math.floor(c);if(… (MTS.ms!==sec||MTS.md!==d)){ … setPositionState(…) }
```
- La posizione per la schermata di blocco si manda una volta al secondo (o quando cambia la durata), non 4. Il telefono la fa avanzare da solo tra un aggiornamento e l'altro.

Il salvataggio dello stato (`mSave`) aveva lo stesso difetto. Partiva «quando il secondo è multiplo di 10», ma in quel secondo arrivano 4 eventi, quindi salvava 4 volte di fila una coda che può contenere fino a 2000 brani. Ora ricorda il secondo dell'ultimo salvataggio:

```js
const s=Math.floor(AU.currentTime);if(s%10===0&&MU.svS!==s){MU.svS=s;mSave();}
```

Infine, mentre trascini la barra, il tempo si scrive con `mTxt`. Così il promemoria resta allineato con ciò che vedi.

## Come è stato provato
Con Playwright, processore rallentato ×4, un brano in riproduzione, 3 secondi a pagina ferma:
- **Telefono**: processore da 142-154 a **62-70 ms**, layout da 11 a **0**. Con il lettore grande aperto: da 193-227 a **137 ms**.
- **Computer** (1440×900): da 188-222 a **151-170 ms**, ricalcoli di stile da 29-44 a 17-27. Lettore grande: da 285 a **194 ms**.

Poi ho controllato che tutto torni:
- la barretta del telefono è al 13,4% quando il brano è al 13,4%;
- il lettore grande, aperto dopo qualche secondo, mostra subito il tempo giusto;
- spostando la barra a metà, i tempi e le due barre vanno tutti a 0:12 di 0:23.

Tutte le sezioni sono state aperte su telefono e computer, in chiaro e in scuro, senza errori. Il tempo dal tocco al suono resta 120-175 ms, i salti di brano restano 80-100 ms.

## Cosa si impara
Un evento che arriva spesso (4 volte al secondo, per ore) va trattato come un'animazione: fare solo il lavoro che cambia qualcosa sullo schermo e, per ciò che si muove, usare `transform`. Ricordare l'ultimo valore scritto costa una riga e toglie quasi tutto il lavoro inutile.
