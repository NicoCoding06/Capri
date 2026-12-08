---
data: 2026-12-09
tag: musica, lettore
---
# Finita la coda, la musica continua con brani simili

## Il problema
Quando finiva l'ultimo brano della coda, il lettore si fermava. In macchina o con il telefono in tasca, voleva dire silenzio finché non toccavi qualcosa.

## L'idea
Come «Riproduzione automatica» di Spotify: finita la coda, Capri aggiunge da solo una ventina di brani simili all'ultimo che hai ascoltato e va avanti. Si può spegnere con una spunta in fondo alla coda.

## Il codice, passo passo
In `mNext` (passa al brano dopo), il caso «sono alla fine» aveva tre strade: ricominciare (ripeti tutto), tornare all'inizio (se hai premuto tu «avanti»), oppure fermarsi. Prima di fermarsi ora c'è una quarta possibilità:

```js
else if(muAutoOn()&&mAutoMore()){MU.qi++;toast('Fine della coda: continuo con brani simili','ok');}
```

- `muAutoOn()` legge la scelta salvata nel telefono (`capri-mu-auto`); se non hai mai scelto, è accesa.
- `mAutoMore()` aggiunge i brani e risponde `true` se ne ha trovati. Allora si va al brano dopo (`MU.qi++`).

Come sceglie i brani `mAutoMore`: lo stesso punteggio della «radio» che c'era già.

```js
const score=t=>(stesso artista?5:0)+(stesso album?3:0)+(aggiunto a meno di 45 giorni di distanza?2:0)+(ascoltato più di 2 volte?1:0)+Math.random()*2.5;
```

- Più punti a chi assomiglia all'ultimo brano; un po' di caso (`Math.random()*2.5`) perché non esca sempre lo stesso ordine.
- Esclude gli ultimi 150 brani della coda (`recent`), quelli suonati da poco, e quelli che non si riescono a leggere (`MU.bad`).
- Prende i 40 migliori, li mescola e ne aggiunge 20.
- La scritta in alto nel lettore diventa «Da: Simili a «…»».

In fondo alla coda c'è la spunta «Alla fine della coda continua con brani simili»; cambiarla salva `on` o `off`.

## Come è stato provato
Con Playwright: suonato un brano, accorciata la coda perché fosse l'ultimo, portato a 3 secondi dalla fine. Alla fine il lettore è passato al brano successivo, la coda è cresciuta con brani nuovi, la scritta è diventata «Simili a «Brano lungo»» e la musica suonava ancora. Togliendo la spunta, la scelta salvata diventa `off`.

## Cosa si impara
Riusare una regola che esiste già (il punteggio della radio) rende la funzione nuova coerente con il resto: «simile» vuol dire la stessa cosa in tutta l'app.
