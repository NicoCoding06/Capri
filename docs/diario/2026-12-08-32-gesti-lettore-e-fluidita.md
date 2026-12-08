---
data: 2026-12-08
tag: musica, gesti, fluidità
---
# Lettore più comodo, e tre lavori inutili tolti al telefono

## 1. Quattro comodità nel lettore grande

### «Dopo: …»

Sotto la barra c'è una riga con il brano che viene dopo. Toccandola si apre la coda.

```js
function mNextLine(){const b=$('#mpf-next');if(!b)return;const n=MU.queue.length;let j=MU.qi+1;
  if(MU.repeat==='one')j=MU.qi;else if(j>=n)j=MU.repeat==='all'?0:-1; …
  const k=t.i+'|'+MU.repeat;if(b._k===k)return;b._k=k; … }
```

- Il successivo è quello dopo nella coda. Con «ripeti il brano» è lo stesso brano; alla fine della coda, con «ripeti tutto», si riparte dal primo.
- `b._k` ricorda cosa c'è già scritto: se non è cambiato niente, la riga non si riscrive. `mUI()` viene chiamata spesso.

### Scorri la copertina

Trascinando la copertina di lato, la vignetta si inclina e segue il dito. Oltre 70 pixel vola via e parte il brano dopo (a sinistra) o quello prima (a destra).

```js
if(d.ax===null&&Math.hypot(dx,dy)>10)d.ax=d.cv&&Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
```

- Dopo 10 pixel di movimento si decide la direzione **una volta sola** (`d.ax`). Orizzontale se il gesto è partito sulla copertina ed è più largo che alto, altrimenti verticale.
- Verticale vuol dire il vecchio «trascina giù per chiudere». Così i due gesti non si confondono.

### Doppio tocco: mi piace

Due tocchi entro 320 millisecondi sulla copertina mettono «mi piace» e fanno scoppiare un cuore, come un effetto disegnato nei fumetti (`mBoom`). Il cuore è un elemento che si cancella da solo dopo l'animazione. Sul computer basta un doppio clic.

### Il tempo in una nuvoletta

Mentre trascini la barra compare sopra il dito una nuvoletta con il minuto esatto. Le nuvolette hanno la stessa codina dei messaggi.

## 2. Fluidità: cosa lavorava a vuoto

Ho misurato con `perf.py`: telefono simulato con il processore rallentato 4 volte, pagina ferma per 3 secondi, contando quante volte il browser ricalcola gli stili.

### Gli occhi di Sbaffo

Su Oggi il browser ricalcolava gli stili **191 volte in 3 secondi**, a pagina ferma. La colpa era l'animazione che fa sbattere le palpebre a Sbaffo. Gli occhi sono cerchi SVG, e le animazioni degli SVG il browser non le può passare alla scheda grafica: le rifaceva lui, 60 volte al secondo.

La soluzione:
- palpebre ferme;
- il dondolio sta sul pulsante che contiene Sbaffo (un elemento HTML), così lo muove la scheda grafica.

Risultato: **6 ricalcoli** in 3 secondi.

### Il joystick che nessuno usava

Nella sezione Libri il codice controllava il joystick 60 volte al secondo, anche senza nessun controller collegato. Ora, se non trova controller, si ferma. Riparte quando il browser segnala `gamepadconnected`.

```js
if(!pads.length){GP.on=false;return;}
```

Libri a pagina ferma: da 177 a **6** ricalcoli.

### Misurare costringe a ricalcolare

Il profilo del cambio di sezione mostrava due funzioni lente:
- `navPill`, la pillola gialla della barra: 170 ms;
- `cvW`, che sceglie la grandezza delle copertine: 103 ms.

Non erano lente loro. Tutte e due **leggevano una misura** (`offsetWidth`, `offsetLeft`) subito dopo che la pagina era cambiata, e il browser doveva ricalcolare tutta l'impaginazione all'istante, per poi rifarla poco dopo.

- `navPill` ora aspetta il fotogramma successivo (`requestAnimationFrame`), quando l'impaginazione si fa comunque.
- `cvW` non misura più: decide dal posto in cui sta la copertina (schede e lettore = grande, righe dell'elenco = piccola).

Cambio di sezione verso Musica: da **202 a 126 ms** (sul telefono simulato lento).

## Come è stato provato

- Gesti simulati con veri eventi «pointer» di tipo touch:
  - scorrere la copertina cambia brano;
  - il doppio tocco mette «mi piace» e il cuore sparisce da solo;
  - la nuvoletta mostra il tempo giusto;
  - la riga «Dopo» mostra il brano successivo.
- `perf.py` prima e dopo, come sopra. Nessun errore nella pagina.

## Cosa si impara

- Le animazioni che girano sempre devono stare su elementi HTML e cambiare solo `transform` o `opacity`. Sugli SVG le fa il processore, a ogni fotogramma.
- Leggere una misura (`offsetWidth`, `getBoundingClientRect`) dopo aver cambiato la pagina costa caro: meglio aspettare il fotogramma, o non misurare affatto.

## Aggiunta: le note che salgono

Mentre la canzone suona, dall'angolo in alto a destra della copertina salgono tre piccole note disegnate (♪ ♫ ♪). Sembrano gli effetti sonori scritti a mano nei fumetti.

```css
.mpf-main{container-type:size;--cvs:44vh}
.mpf-sfx{--side:min(100cqw,100cqh,var(--cvs));right:calc((100cqw - var(--side))/2 - 30px);top:calc((100cqh - var(--side))/2 - 62px)}
```

- La copertina cambia grandezza a seconda dello schermo. Per mettere le note proprio sul suo angolo serve sapere quanto è grande.
- `container-type:size` fa del riquadro centrale un «contenitore»: dentro, `100cqw` e `100cqh` valgono la sua larghezza e la sua altezza.
- Il lato della copertina (`--side`) è il più piccolo fra larghezza, altezza e `--cvs` (44% dell'altezza dello schermo). Da lì si calcola dove sta l'angolo.

Le note si muovono solo con `transform` e `opacity`, quindi le anima la scheda grafica. Partono solo se il lettore ha la classe `playing`, che `mUI()` accende e spegne. Spariscono in modalità leggera e per chi ha chiesto meno animazioni.
