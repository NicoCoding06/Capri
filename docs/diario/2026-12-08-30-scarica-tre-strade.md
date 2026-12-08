---
data: 2026-12-08
tag: yt-dlp, server, musica, bug
---
# «Scarica»: se una strada si blocca, Capri ne prova un'altra

## Il problema

Il download partiva, poi si fermava e compariva solo «Riprova». Il motivo non si vedeva: il messaggio d'errore stava su una sola riga, tagliata con i puntini.

## Cosa può bloccare un download da YouTube

- **YouTube cambia il suo lettore.** A inizio dicembre i download fallivano con messaggi come «The page needs to be reloaded» o «Requested format is not available». yt-dlp ha rilasciato una correzione il 6 dicembre. Se il tablet ha una versione più vecchia, non scarica.
- **YouTube rifiuta un certo «tipo di lettore».** yt-dlp finge di essere un lettore di YouTube: TV, Safari, telefono… A volte uno di questi riceve «403 Forbidden» a metà download, mentre un altro passa.
- **YouTube rallenta fino a fermare il download.** La barra resta ferma e yt-dlp aspetta all'infinito: prima Capri si arrendeva solo dopo 15 minuti.

## La soluzione

### 1. Un cane da guardia sul download

`run()` lancia i programmi esterni. Ha un'opzione nuova, `stall`:

```js
let st = null; const poke = () => { if (!stall) return; clearTimeout(st); st = setTimeout(() => { why = 'download fermo da ' + Math.round(stall / 1000) + ' secondi'; pr.kill('SIGKILL'); }, stall); };
```

- Ogni volta che yt-dlp scrive qualcosa (avanzamento o messaggi) si chiama `poke()`, che fa ripartire il conto alla rovescia.
- Se per 150 secondi non arriva niente, il download è bloccato: lo fermiamo (`kill`) e ricordiamo il perché in `why`.

### 2. Tre strade, una dopo l'altra

```js
const ways = [[], ['--extractor-args', 'youtube:player_client=tv,web_safari'], ['--extractor-args', 'youtube:player_client=mweb,web_embedded,android_vr']];
for (let w = 0; w < ways.length; w++) { … try { await run(…); last = null; break; } catch (e) { last = e; … } }
if (last) throw last;
```

- La prima strada è quella normale di yt-dlp.
- Se fallisce, Capri ci riprova come «lettore TV/Safari» e poi come «telefono/incorporato». Intanto sotto il brano compare «riprovo per un'altra strada (2/3)».
- Se il video non esiste (`Video unavailable`) non ha senso insistere: ci si ferma subito.
- Tra un tentativo e l'altro si cancellano i pezzi a metà (`.part`).

Le opzioni `--retries 10 --fragment-retries 10 --socket-timeout 30 --http-chunk-size 10M` fanno ripetere a yt-dlp i pezzi andati male. In più scaricano il file a blocchi da 10 MB, che YouTube rallenta meno.

### 3. Aggiornarsi più spesso, e alla versione più fresca

Quando l'errore dice che YouTube è cambiato, Capri aggiorna yt-dlp con `pip install -U --pre yt-dlp`. `--pre` prende la versione «nightly», che riceve le correzioni per YouTube giorni prima di quella normale. Può farlo ogni 30 minuti, non più ogni 6 ore. Se premi «Riprova» dopo un errore di questo tipo, l'aggiornamento parte subito.

L'elenco degli errori «da aggiornamento» (`YT_STALE`) ora comprende anche «needs to be reloaded», «formats may be missing», «missing a url», «PO Token» e «SABR».

### 4. L'errore si legge per intero

- Il messaggio ora va a capo, in rosso.
- Sotto c'è **Dettagli**: versione di yt-dlp, cosa è successo a ogni strada e le ultime righe scritte da yt-dlp.
- **Copia per Claude** mette tutto negli appunti, da incollare in chat.

## Come è stato provato

Un finto yt-dlp (`/tmp/yt2`) si comporta in tre modi diversi:
1. **si blocca** con la strada normale: dopo il tempo di guardia Capri passa alla seconda strada e la canzone viene scaricata;
2. **dà 403** con la strada normale: alla seconda strada scarica;
3. **«The page needs to be reloaded»** sempre: dopo le tre strade compare l'errore intero con i Dettagli. Nella prova l'aggiornamento automatico era spento.

## Cosa si impara

Quando un servizio esterno cambia spesso, non basta una sola strada: ne servono alcune di riserva, e bisogna far vedere bene *perché* qualcosa non va. Un errore tagliato a metà è quasi peggio di nessun errore.
