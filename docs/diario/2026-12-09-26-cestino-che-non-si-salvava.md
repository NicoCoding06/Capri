---
data: 2026-12-09
tag: server, cestino, bug
---
# Il Cestino che sul tablet non si salvava

## Il problema
Nel controllo di stamattina l'aiutante `tester` ha eliminato un ticket e una nota. È comparso «Salvataggio non riuscito: non trovato» e nella console del browser c'erano errori 404 su indirizzi come:

```
PUT /api/docs/cestino/tickets~t3
```

Il Cestino mostrava l'elemento solo perché era ancora nella memoria della pagina: ricaricando, il Cestino era vuoto. In pratica, sul tablet (server locale), **la copia di 30 giorni degli elementi eliminati non esisteva**: «Annulla» e «Ripristina» non potevano funzionare dopo una ricarica.

## Perché succedeva
Il sito salva ogni elemento eliminato nella collezione `cestino` con un nome fatto così (in `src/app.js`, funzione `drop`):

```js
put('cestino/'+coll+'~'+id, {coll, id, data, at:Date.now(), t:trashTitle(coll,data)});
```

- `coll+'~'+id` → per esempio `tickets~t3`: la tilde `~` separa la collezione dall'id originale, così al ripristino si sa dove rimetterlo.

Il server, però, accettava come id solo lettere, numeri, `_`, `.` e `-`:

```js
const dm = p.match(/^\/api\/docs\/([\w-]{1,40})\/([\w.-]{1,120})$/);
```

- `[\w.-]` = lettere, cifre, trattino basso, punto e trattino. La `~` non c'era, quindi l'indirizzo non corrispondeva a nessuna rotta e il server rispondeva «non trovato» (404).

Con Supabase (la versione su GitHub Pages) non succedeva, perché lì l'id è solo testo in una tabella: il problema c'era solo dopo il trasloco sul tablet.

## La correzione
Una sola riga in `server/capri-server.mjs`:

```js
const dm = p.match(/^\/api\/docs\/([\w-]{1,40})\/([\w.~-]{1,120})$/);
```

- Ho aggiunto `~` dentro le parentesi quadre: ora `tickets~t3` è un id valido.
- Il nome della collezione (`[\w-]{1,40}`) resta com'era: la `~` può stare solo nell'id.

## È sicuro?
Ho chiesto all'aiutante `revisore-sicurezza` di controllare. L'id dei documenti diventa solo una chiave dentro `capri.json` (`DB.docs[coll][id]`) e un messaggio dell'evento in tempo reale: non viene mai usato per costruire il nome di un file, quindi la `~` non permette di uscire dalle cartelle. La richiesta vuole sempre il login e l'intestazione `X-Capri` (provato: senza login 401, senza intestazione 403).

## Come è stato provato
Con Playwright, telefono:
1. Ticket → «Leggere capitolo 4» → Elimina → Conferma: toast «Ticket eliminato · Annulla», nessun errore.
2. Il server ha il documento `cestino/tickets~t3` e il ticket non c'è più.
3. Ricarico la pagina: nel Cestino c'è ancora (prima era vuoto).
4. Menu ⋯ → Cestino → Ripristina: il ticket torna e il Cestino si svuota.

Nessun errore di pagina né di console.

## Cosa si impara
- Un controllo sugli indirizzi (la regex) deve conoscere tutti i caratteri che il sito usa davvero: qui il sito e il server erano stati scritti in momenti diversi.
- Un errore che il sito «nasconde» con la sua memoria (la cache) si scopre solo ricaricando la pagina: nelle prove conviene sempre ricaricare e ricontrollare.
