---
data: 2026-12-07
tag: interfaccia, animazioni, telefono
---
# Ogni tocco risponde subito, le sezioni entrano più decise

## Il problema
Anche con il sito più veloce, l'impressione restava un po' «clunky». Tre motivi:
- toccando un pulsante non succedeva niente di visibile finché l'azione non era finita, e Android aggiungeva il suo riquadro grigio;
- le sezioni entravano con un'animazione di mezzo secondo che partiva da 10-14 pixel più in basso: sembrava che la pagina «arrivasse» in ritardo;
- tutte le card comparivano nello stesso istante, come un blocco unico.

## Le correzioni (fondo di `src/shell.html`)

```css
html{-webkit-tap-highlight-color:transparent}
button,a,[role=button],.tag,.chip,label,summary{touch-action:manipulation}
```

- Tolto il riquadro grigio di Android sul tocco.
- `touch-action:manipulation` dice al browser che lì non serve il doppio tocco per lo zoom: il tocco viene consegnato subito.

```css
:is(.btn,.ibtn,.tag,.chip,...):active{transform:scale(.97);transition:transform 80ms ease-out}
```

Appena il dito tocca, il pulsante (o la card) «affonda» del 3% in 80 millisecondi: la risposta arriva prima ancora che parta l'azione.
Si usa solo `transform`, che non ridisegna la pagina.
Le righe che si trascinano col dito (gesti sui ticket, coda della musica) non hanno transizioni su `transform`, così restano incollate al dito.

```css
@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.view.enter>*{animation-duration:.28s!important; ...}
```

Entrata da 0,5 s a 0,28 s, con 6-8 pixel di strada invece di 10-14. La curva `cubic-bezier(.2,.8,.2,1)` parte veloce e frena alla fine: l'occhio vede subito il contenuto al suo posto.

Le card di Oggi, ticket, note, Diary e copertine compaiono **a cascata**: ognuna 25 ms dopo la precedente, fino alla quinta. Poi tutte insieme, così un elenco lungo non fa aspettare.

Infine l'icona della sezione attiva nella barra in basso fa un piccolo «salto» (0,32 s): si capisce subito dove sei arrivato.

## Come è stato provato
- Gesto a destra su un ticket: completato e «Annulla», come prima. Il trascinamento non è rallentato.
- Processore a pagina ferma: tra 0,3% e 4%, come prima.
- Cambio sezione: tempi nella stessa fascia di prima (le misure oscillano di qualche decina di millisecondi tra una prova e l'altra), quindi nessun peggioramento.
- Nessun errore nelle pagine.

## Cosa si impara
- «Veloce» e «reattivo» non sono la stessa cosa: un'app sembra fluida quando risponde **subito** al tocco, anche se il lavoro vero dura un attimo di più.
- Animazioni brevi (sotto i 300 ms) e con poca strada danno l'idea di velocità. Quelle lunghe danno l'idea di attesa.
