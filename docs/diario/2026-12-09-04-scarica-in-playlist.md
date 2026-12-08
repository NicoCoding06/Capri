---
data: 2026-12-09
tag: scarica, musica, playlist
---
# Scarica direttamente in una playlist

## Il problema
Scaricavi dieci canzoni per una serata, poi dovevi cercarle una per una e aggiungerle alla playlist a mano.

## L'idea
Sotto il foglio di Scarica c'è una scelta: «Poi mettile in …». Puoi scegliere una playlist che hai già, oppure crearne una nuova al volo. Ogni canzone scaricata, appena compare nella libreria, finisce da sola in quella playlist.

## Come funziona, in breve
1. Il sito manda al tablet, insieme all'elenco, anche il codice della playlist (`pl`).
2. Il server lo scrive su ogni download in coda (`job.pl`).
3. Quando un download è «fatto» e il brano nuovo compare nella libreria, il sito lo riconosce (con `dlTrack`, la stessa funzione del pulsante «Ascolta») e lo aggiunge alla playlist.
4. Il sito si ricorda quali download ha già sistemato, così non li aggiunge due volte.

## Il codice, passo passo
Nel server, quando si crea un download:

```js
if (o.pl && /^[\w-]{1,64}$/.test(o.pl)) job.pl = o.pl;
```

- Accetta solo lettere, numeri, `_` e `-`, fino a 64 caratteri: è il formato dei codici delle playlist. Qualsiasi altra cosa viene ignorata (prova fatta con `<x>`: scartato).

Nel sito, la funzione che fa il lavoro:

```js
function dlPlSync(){const js=(DL.jobs||[]).filter(j=>j.pl&&j.st==='fatto');if(!js.length||DLPLB)return; …
```

- Prende solo i download finiti che hanno una playlist.
- `DLPLB` è un piccolo «occupato»: se sta già salvando, non riparte una seconda volta in parallelo.
- `done` è l'insieme dei download già sistemati, salvato nel telefono (`localStorage`, chiave `capri-dl-pld`, massimo 400 voci).
- Per ogni download nuovo cerca il brano con `dlTrack(j)`. Se non c'è ancora (la libreria non è stata riletta), riprova la volta dopo.
- Raggruppa i brani per playlist (`add[j.pl]`), poi salva ogni playlist una volta sola, togliendo prima i doppioni:

```js
const ids=(pl.ids||[]).filter(x=>!add[k].includes(x)).concat(add[k]);
```

`dlPlSync()` parte in tre momenti: quando arrivano notizie dei download dal server, quando si apre l'elenco dei download e quando la libreria cambia (fine di `muSetLib`).

La scelta della playlist si ricorda per la prossima volta (`capri-dl-pl`). «+ nuova playlist…» chiede il nome con la finestra di Capri (`uiPrompt`) e crea la playlist.

## Un errore trovato durante la prova
Dopo aver creato la playlist nuova, il menu tornava su «nessuna playlist». Il motivo: salvare la playlist fa ridisegnare tutta la scheda Scarica, e il codice cercava di aggiornare il menu vecchio, ormai staccato dalla pagina. La soluzione è cercare il menu di nuovo nella pagina (`$('.dl-pl')`) invece di usare quello di prima.

## Come è stato provato
- Con Playwright: creata «Notte d'estate» dal menu, la scelta resta e viene ricordata.
- Un download finto «fatto» collegato a un brano della libreria: la playlist passa da 0 a 1 brano. Chiamando di nuovo la funzione resta 1 (niente doppioni).
- Al server: un elenco con `pl` valido lo conserva, uno con `<x>` no.

## Cosa si impara
Quando un pezzo di pagina può essere ridisegnato mentre aspetti (qui, mentre si salva), dopo l'attesa va ricercato nella pagina: il riferimento di prima può non esistere più.
