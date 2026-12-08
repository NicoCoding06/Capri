---
data: 2026-12-08
tag: musica, scarica
---
# «Cercala su YouTube» da Brani e dalla pagina artista

## Il problema
Quando cerchi un brano in Musica e non c'è, la pagina diceva solo «Nessun brano per …». Poi bisognava andare in Scarica e riscrivere tutto a mano.

## L'idea
Prendere il testo che hai già scritto e portarlo in Scarica, con la ricerca già fatta. Lo stesso nella pagina di un artista: un pulsante «Altri suoi brani» cerca il suo nome.

## Il codice, passo passo
Una funzione piccola, `dlFind`:

```js
function dlFind(q){if(!LOCAL||!q)return;MU.tab='scarica';MU.sel=null;DL.draft=q;DL.res=[];renderMusic();scrollTo(0,0);setTimeout(()=>{const b=$('#dl-find');if(b)b.click();},60);}
```

- `if(!LOCAL||!q)return`: Scarica esiste solo sul tablet; senza testo non fa niente.
- `MU.tab='scarica'; MU.sel=null`: passa alla scheda Scarica e chiude un'eventuale pagina aperta (artista, album).
- `DL.draft=q`: il foglio a righe di Scarica parte con il testo della ricerca.
- `DL.res=[]`: toglie i risultati vecchi.
- `renderMusic()` disegna la scheda. Dopo 60 ms, `setTimeout` preme il pulsante «Cerca», così vedi subito i risultati.

Nel messaggio «Nessun brano per …» compare un pulsante giallo:

```js
${LOCAL&&MU.q?`<button class="btn pri sm" data-ma="${A(()=>dlFind(MU.q))}">…Cercala su YouTube</button>`:''}
```

`data-ma` è il modo già usato in Musica per agganciare un'azione a un pulsante, senza gestori nell'HTML (la sicurezza della pagina li vieta).

## Come è stato provato
Con Playwright sul telefono: ho cercato «Rosalia Despecha» (non c'è), ho premuto il pulsante e sono comparsi 3 risultati in Scarica. Dalla pagina dell'artista «Anna», «Altri suoi brani» ha aperto Scarica con «Anna» già cercato. Nessun errore nella pagina.

## Cosa si impara
Riusare quello che l'utente ha già scritto toglie un passaggio noioso. Un pulsante nel posto in cui serve vale più di una funzione nascosta in un'altra scheda.
