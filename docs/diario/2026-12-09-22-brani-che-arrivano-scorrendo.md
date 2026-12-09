---
data: 2026-12-09
tag: musica, fluidità
---
# Brani che arrivano da soli mentre scorri

## Il problema
In Brani, dopo i primi 200 brani c'era il pulsante «Mostra altri 400». Bisognava arrivare in fondo e toccarlo, e a quel punto Capri ridisegnava tutta la sezione Musica (intestazione, filtri e 600 righe): con una libreria grande era un piccolo scatto.

## L'idea
1. Quando il pulsante sta per entrare nello schermo (600 punti prima), i 200 brani successivi si aggiungono da soli in fondo all'elenco.
2. Si aggiungono solo le righe nuove, senza ridisegnare il resto.
3. Il pulsante resta, per chi preferisce toccarlo, e fa la stessa cosa.

## Il codice, passo passo
Prima il disegno di una riga era scritto dentro la funzione `rows`. L'ho spostato in una funzione sua, `rowH`, così si può usare sia per il primo disegno sia per le righe aggiunte:

```js
const rowH=(t,i,ctx,numbered,cur)=>`<div class="mr…" data-mr="${i}" data-ctx="${ctx}">…</div>`;
```

- `i` è la posizione del brano nell'elenco: serve quando lo tocchi, per sapere quale brano far partire (`MU.lists[ctx][i]`).

Le righe in più:

```js
const moreRows=btn=>{const ctx=btn.dataset.mm,ids=MU.lists[ctx]||[],ul=btn.previousElementSibling; … const n=ul.children.length;
  const add=ids.slice(n,n+200).map(id=>MU.by[id]).filter(Boolean);ul.insertAdjacentHTML('beforeend',add.map((t,k)=>rowH(t,n+k,ctx,…)).join(''));
  MU.limit=Math.max(MU.limit,n+add.length);muCovers(ul); … };
```

- `n` è quante righe ci sono già; si prendono i 200 codici successivi dall'elenco completo (`MU.lists[ctx]`).
- `insertAdjacentHTML('beforeend', …)` aggiunge l'HTML in fondo all'elenco senza toccare quello che c'è già.
- `MU.limit` si aggiorna: se la pagina viene ridisegnata per altri motivi, le righe già caricate restano.
- `muCovers(ul)` fa partire le copertine solo delle righe nuove (quelle già caricate sono in cache).
- Il pulsante cambia scritta, o sparisce quando i brani sono finiti.

Chi decide «sta per entrare nello schermo» è un `IntersectionObserver`:

```js
const io=new IntersectionObserver(es=>{ … if(es.some(e=>e.isIntersecting))requestAnimationFrame(()=>moreRows(btn)); },{rootMargin:'600px 0px'});
```

`rootMargin:'600px 0px'` allarga lo schermo «immaginario» di 600 punti sopra e sotto: le righe arrivano prima che tu le raggiunga.

## Come è stato provato
Con la libreria finta da 3200 brani: all'inizio 200 righe; dopo 40 colpi di rotella 1000 righe, senza ridisegnare la pagina. Ho controllato tutte le 1000 righe: per ognuna, il brano che partirebbe toccandola ha lo stesso titolo scritto nella riga (1000 giuste, 0 sbagliate). Nessun errore.

## Cosa si impara
Per elenchi lunghi conviene aggiungere a pezzi in fondo invece di ridisegnare tutto. Separare il «disegno di una riga» in una funzione permette di riusarlo in tutti e due i casi.

## Aggiunta: anche gli album
La griglia degli Album aveva lo stesso pulsante «Mostra altri» che ridisegnava tutto. Ora funziona allo stesso modo: la lista completa degli album resta in `MU.alsNow`, e `moreCards` aggiunge in fondo le schede successive con `albumCard`, quando il pulsante si avvicina allo schermo o quando lo tocchi.

Prova: con 3200 brani finti ci sono 220 album; all'inizio 200 schede, scorrendo diventano 220. Toccando la scheda numero 211 si apre proprio quell'album («Album 9»).

## Aggiunta: gli artisti oltre il 200°
Controllando le altre schede ho trovato un difetto vero: in **Artisti** si vedevano solo i primi 200 e non c'era nessun pulsante per gli altri. Chi aveva più di 200 artisti poteva raggiungere i restanti solo cercandoli.

Ora la scheda Artisti si comporta come Brani e Album: la lista completa resta in `MU.arsNow`, il disegno di un artista è nella funzione `artBtn`, e `moreArts` aggiunge in fondo i successivi quando ti avvicini (o tocchi «Mostra altri … artisti»).

Prova: con la libreria finta da 3200 brani ci sono 220 artisti. All'inizio 200, scorrendo 220; toccando uno di quelli aggiunti dopo si apre la pagina dell'artista giusto («Artista 90»).
