---
data: 2026-12-16
tag: grafica, calendario
---

# Titoli gialli al posto delle sottolineature, calendario senza Diary

## Il problema

A Nico non piacevano i tratti di evidenziatore giallo sotto i titoli: preferisce il testo tutto giallo, un po' più scuro. Poi nel calendario non voleva vedere gli appunti del Diary.

## Il giallo nel testo

```css
--py:#f6d21b;--pyt:#a57c00   /* chiaro */
--py:#f1cc2a;--pyt:#f1cc2a   /* scuro */
```

Ho aggiunto una variabile nuova, `--pyt`, il «giallo per il testo». Sulla carta chiara il giallo limone non si legge, quindi è un giallo ocra scuro. Sul fondo scuro resta il giallo pieno.

```css
.hero h1{width:fit-content;max-width:100%;padding:0 .06em;color:var(--pyt)}
```

In 10 regole lo sfondo a strisce (`linear-gradient(transparent …, var(--py) …)`) è stato tolto e al suo posto c'è `color:var(--pyt)`. Sono cambiati i titoli delle sezioni, la data sopra i titoli, i titoletti del Diary in lettura, il titolo del menu ⋯, le scritte «Artista»/«Genere» e alcune etichette di Musica e Fitness.
Ho fatto la sostituzione con un piccolo programma che conta le parentesi. Una prima prova con una regex semplice si era fermata alla prima `)` dentro `color-mix(…)` e aveva rotto le regole. La lezione è che il CSS con funzioni annidate non si taglia con le regex.

## Il calendario

```js
for(const x of S.diary){ … add(d,{k:'d', … }) }   // tolta
```

Ho tolto da `calEvents` la riga che aggiungeva gli appunti del Diary. Nel calendario restano ticket con scadenza, appuntamenti e ricorrenze. Le note non c'erano già.

## Come è stato provato

Telefono in chiaro e in scuro: i titoli sono gialli e si leggono. Nel calendario non compare più nessun appunto 📒 e non ci sono errori.
