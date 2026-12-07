---
data: 2026-12-07
tag: tablet, aggiornamento, affidabilità
---
# Il tablet si aggiorna da solo (senza «capri aggiorna»)

## Il problema
Ogni miglioramento pubblicato su GitHub arrivava sul tablet solo quando Nico apriva Termux e scriveva `capri aggiorna`.
Ora c'è anche un agente che lavora da solo ogni due giorni: serviva che il tablet prendesse da solo le versioni nuove.
Ma in modo sicuro: senza interrompere la musica, e senza restare rotto se una versione non parte.

## L'idea
L'agente gira nel cloud e non può scrivere comandi nel Termux del tablet. Quindi è il tablet a chiedere:
1. ogni ora, dalle 8 alle 23, chiede a GitHub qual è l'ultima versione (`commits/main`);
2. se è nuova e nessuno sta ascoltando o scaricando, lancia uno script che fa il cambio;
3. lo script riavvia Capri e controlla che risponda;
4. se la versione nuova non risponde, rimette quella di prima e non ci riprova finché non ne esce una più nuova.

## Il codice, passo passo

### Chiedere la versione a GitHub (`server/capri-server.mjs`, `updCheck`)

```js
sha = (await (await fetch(UPD_API, { headers: { Accept: 'application/vnd.github.sha', 'User-Agent': 'Capri' } })).text()).trim();
```

- `Accept: application/vnd.github.sha` chiede a GitHub solo il codice del commit (40 caratteri), non tutto il JSON.
- Se il codice è quello installato (`c.sha`) o quello già fallito (`c.bad`), non fa niente.

### Aspettare il momento giusto

```js
if (now() - UPD.audio < 3 * 60e3) return 'stai ascoltando musica';
if (YT.jobs.some((j) => !['fatto', 'errore'].includes(j.st))) return 'sta scaricando musica';
```

`UPD.audio` si aggiorna in `proxyMusic` ogni volta che il telefono chiede un pezzo di brano (`/a/…`).
Finché nessuno ascolta da 3 minuti, l'aggiornamento aspetta l'ora dopo.

### Lanciare lo script staccato

```js
const ch = spawn('sh', [script, SITE, DATA, UPD_TAR + sha, sha], { detached: true, stdio: 'ignore', ... });
ch.unref();
```

- Lo script riavvierà il server, cioè il processo che l'ha lanciato.
  `detached: true` lo mette in un gruppo di processi separato, così non muore insieme al server.
- Prima viene copiato in `~/capri-dati`, perché la cartella di Capri sta per essere sostituita.

### Lo script (`server/aggiorna-auto.sh`)
1. Scarica il pacchetto del commit preciso (non «l'ultimo», che nel frattempo potrebbe cambiare).
2. Controlla che ci siano `server/capri-server.mjs` e `index.html`, e passa ogni file del server a `node --check`.
   Con un errore di scrittura si ferma prima di toccare la versione in uso.
3. Scambia le cartelle: quella attuale diventa `capri.prev`, quella nuova diventa `capri`.
4. Riavvia con lo stesso script di Termux:Boot (`~/.termux/boot/capri.sh`).
5. Per due minuti chiede `config.js`. Se risponde, scrive l'esito e aggiorna anche yt-dlp. Se non risponde:

```sh
rm -rf "$DIR.bad"; mv "$DIR" "$DIR.bad"; mv "$DIR.prev" "$DIR"
sh "$BOOT" >/dev/null 2>&1
esito false "la versione $CORTO non partiva: rimessa quella di prima"
```

L'esito va in `aggiornamento.json`. Il server lo rilegge a ogni controllo (`updReadResult`), perché il server nuovo parte prima che lo script finisca.

### La pagina aperta si accorge della versione nuova
Appena si collega al tablet, il server manda `{eventType:'HELLO', v}`, dove `v` è l'impronta di `index.html`.
Se dopo una riconnessione l'impronta è diversa, compare «Capri è stato aggiornato · Ricarica».
Quando torni sulla pagina, se non suona musica e non c'è una finestra aperta, si ricarica da sola.

In menu ⋯ → Stato del tablet trovi:
- «Aggiornamento automatico» (acceso, spento, in attesa e perché);
- l'esito dell'ultimo aggiornamento;
- i pulsanti per spegnerlo o per cercare subito.

## Come è stato provato
In una cartella separata, con un finto GitHub (`/tmp/updt`):
1. versione buona → installata in 4 secondi, il server risponde, l'esito dice «aggiornato alla versione aaaaaaa»;
2. stessa versione → nessun nuovo aggiornamento;
3. versione con un server che si chiude subito → dopo 2 minuti torna da solo quella di prima, il server risponde;
4. la versione rotta non viene più riprovata.

E con Playwright: riavviando il server con un `index.html` diverso, la pagina aperta mostra «Capri è stato aggiornato».

## Cosa si impara
- Un aggiornamento automatico deve sempre avere una via di ritorno (rollback).
- Prima si controlla, poi si cambia: `node --check` costa un secondo e evita il caso peggiore.
- Un processo che riavvia chi l'ha creato deve staccarsi da lui (`detached`).
