---
data: 2026-12-17
tag: ticket, bug, server
---

# Niente più due ticket con lo stesso numero

## Il problema

Ogni ticket ha un numero (#15, #16…). Il numero nuovo era «il più grande che c'è, più uno», ma contava solo i ticket vivi, non quelli nel Cestino.
Così poteva succedere questo:
1. creo il ticket #15 e lo cancello: finisce nel Cestino;
2. creo un altro ticket: il più grande ora è #14, quindi prende di nuovo #15;
3. ripristino dal Cestino il primo: adesso ci sono due #15.

Il tester l'ha trovato provando il Cestino. Il numero doppio confonde: compare nei messaggi («#15 completato»), nella storia del ticket («Ricreato dal ticket #15») e su Siri.

## L'idea

Il numero nuovo deve guardare anche nel Cestino. I ticket cancellati restano lì 30 giorni con tutti i loro dati, compreso `num`, quindi basta includerli nel conto.

## Il codice

Nel sito c'erano tre copie della stessa formula (nuovo ticket, «Duplica», ticket ricorrente che rinasce). Ora usano una funzione sola:

```js
function tNextNum(){let m=0;
  for(const x of S.tickets)m=Math.max(m,+x.num||0);
  if(CACHE.cestino)for(const x of CACHE.cestino.values())
    if(x&&x.coll==='tickets'&&x.data)m=Math.max(m,+x.data.num||0);
  return m+1;}
```

- `m` parte da 0 e prende il numero più grande tra i ticket vivi (`S.tickets`).
- `CACHE.cestino` contiene gli elementi cancellati: ognuno ha `coll` (la raccolta da cui viene) e `data` (il documento com'era).
- Si guardano solo quelli con `coll==='tickets'` e si prende anche il loro `num`.
- Il risultato è il più grande più uno.

Ho usato un ciclo invece di `Math.max(...array)`: con tanti ticket non si rischia di passare troppi argomenti alla funzione.

Anche il server fa nascere ticket, quando arrivano da Siri, dai widget o dal connettore di Claude (`capriAdd` in `server/capri-server.mjs`). Lì la stessa correzione:

```js
num = Math.max(0, ...Object.values(DB.docs.tickets || {}).map((t) => +t.num || 0),
  ...Object.values(DB.docs.cestino || {}).filter((x) => x && x.coll === 'tickets' && x.data).map((x) => +x.data.num || 0)) + 1;
```

Sono gli stessi due elenchi, ticket vivi e ticket nel Cestino, messi insieme prima di cercare il massimo.

## Come è stato provato

Sul server di prova:
- prima della correzione: ticket nel Cestino come #15, ticket nuovo di nuovo #15, ripristino, due #15 nell'elenco «Tutti»;
- dopo: ticket di prova creato con `tNextNum()` (18), cancellato, il prossimo numero proposto è 19 e non 18;
- un ticket mandato dall'API di Siri (`capri_api`, tipo ticket) ha ricevuto #19, cioè ha saltato il 18 nel Cestino.

Giro completo su telefono (chiaro) e computer (scuro): tutte le sezioni si aprono, nessun errore nella pagina.
I ticket già doppi nei dati veri restano come sono: la correzione evita solo quelli nuovi.

## Cosa si impara

Quando un numero deve essere unico, bisogna contare tutto ciò che può tornare indietro: un elemento «cancellato» ma ripristinabile esiste ancora.
E se la stessa formula è copiata in tre punti, conviene farne una funzione: così la correzione si fa una volta sola.
