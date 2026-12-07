---
data: 2026-12-07
tag: musica, server, prestazioni
---
# Musica che parte subito: copertine leggere e collegamento che si ripara da solo

## Il problema
Sempre più spesso un brano ci metteva tanto a partire, e a volte bisognava ricaricare la pagina o uscire e rientrare.
Guardando come lavorano il sito e il tablet sono venute fuori tre cause:

1. **Copertine enormi.** Il programma musica mandava la copertina così com'è dentro al file: anche 0,5-5 MB l'una.
   Aprendo la sezione Musica il telefono ne chiedeva decine insieme. Il browser apre al massimo 6 collegamenti verso lo stesso indirizzo,
   quindi il brano doveva aspettare in coda dietro alle immagini.
2. **Collegamento in tempo reale morto in silenzio.** Dopo lo standby il telefono a volte chiude il canale `api/events` senza dirlo.
   Il sito continuava a credere di essere aggiornato, e l'unica cura era ricaricare.
3. **Whisper acceso ogni volta che si apriva l'assistente.** Il modello occupa ~500 MB: con poca memoria Android rallenta tutto.

## L'idea
- Il tablet fa **una miniatura** di ogni copertina una volta sola e la tiene da parte.
- Il telefono chiede al massimo **4 copertine alla volta**, e **una sola** mentre un brano sta partendo.
- Il server manda un **battito** ogni 20 secondi; se il telefono non lo sente per 50 secondi, riapre il canale e ricarica i dati.
- Whisper si accende **quando tocchi il microfono**, non quando apri la pagina, e si spegne dopo 10 minuti invece di 30.

## Il codice, passo passo

### 1. Miniature sul tablet (`server/capri-server.mjs`)
Le richieste `/musica-api/c/<id>` ora non vanno più dritte al programma musica:

```js
if (p.startsWith('/musica-api/c/')) return coverThumb(req, res, p.slice('/musica-api/c/'.length), u.searchParams);
```

`coverThumb` controlla prima la firma, la stessa che usa il programma musica:

```js
const want = createHmac('sha256', musicKey()).update(`c.${id}.${e}`).digest('base64url').slice(0, 32);
return s.length === want.length && timingSafeEqual(Buffer.from(s), Buffer.from(want));
```

- `musicKey()` è la chiave segreta condivisa con il programma musica.
- `timingSafeEqual` confronta senza far capire, dai tempi di risposta, quanti caratteri erano giusti.

Poi sceglie la misura: `w=160` per le liste, `w=480` per la copertina grande del lettore.
Se il file `~/capri-dati/miniature/<id>-160.jpg` non c'è ancora, lo crea con ffmpeg:

```js
await run(ff, ['-y', '-loglevel', 'error', '-i', src, '-vf', `scale='min(${w},iw)':-2`, '-frames:v', '1', '-q:v', '5', dst]);
```

- `scale='min(160,iw)':-2` rimpicciolisce senza mai ingrandire, e tiene le proporzioni.
- `-q:v 5` è una qualità JPEG buona per una miniatura.

Altri dettagli:
- `thumbJob` ne fa al massimo 2 insieme, così il processore del tablet resta libero.
- `TH.busy` unisce due richieste uguali in un solo lavoro.
- Se un brano non ha copertina, scrive `<id>.none` e per un giorno risponde subito 404.
- La risposta ha `Cache-Control: private, max-age=2592000, immutable`: per 30 giorni il telefono non la chiede più.
- Quando Capri crea una copertina nuova (`saveCover`), `thumbDrop(id)` cancella le vecchie miniature.

### 2. Coda delle copertine nel sito (`src/app.js`)

```js
function cvPump(){const max=MU.aLoading?1:4;
  while(CVQ.n<max&&CVQ.q.length){ ... }}
AU.addEventListener('loadstart',()=>{MU.aLoading=true; ...});
['canplay','playing','error','abort'].forEach(ev=>AU.addEventListener(ev,()=>{ ... MU.aLoading=false; cvPump(); }));
```

- `CVQ.q` è la fila delle copertine da caricare, `CVQ.n` quante sono in viaggio.
- `loadstart` arriva quando il lettore comincia a chiedere un brano: da lì in poi passa una copertina alla volta.
- Con `canplay`/`playing` il brano è partito e la fila riparte a 4.
- La misura dipende da quanto è grande il riquadro sullo schermo: oltre 220 pixel reali usa la 480.

### 3. Collegamento in tempo reale che si ripara (`capri-local.js`)
Il server ogni 20 s manda un messaggio vero (`{"eventType":"PING"}`), non più un commento invisibile.
Il telefono ricorda quando ha sentito l'ultimo:

```js
const check = (force) => { if (document.hidden) return; if (force || Date.now() - last > 50000) { dropped = true; open(); } };
setInterval(() => check(false), 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 25000) check(true); });
```

Quando il canale si riapre dopo una caduta, manda al sito `{eventType:'RESYNC'}`, e `onRealtime` ricarica tutto con `loadAll()`.
È lo stesso «refresh» che prima dovevi fare tu, ma automatico e senza ricaricare la pagina.

### 4. Whisper solo quando serve (`server/voce.mjs`, `src/app.js`)
- Il sito chiede `{scalda:true}` al tocco del microfono (al massimo una volta ogni 5 minuti).
  Il modello si carica mentre parli, quindi la risposta non arriva più tardi.
- La misura dei thread (`calibrate`) parte da sola 90 secondi dopo l'avvio o dopo il download, mai mentre parli.
- Dopo 10 minuti senza frasi Whisper si spegne.

## Come è stato provato
- È stato creato un brano con una copertina di 2000×2000 pixel (437 KB). Risultati:
  - originale: 437 066 byte;
  - miniatura 160: 4 996 byte (110 ms la prima volta, 5 ms le successive);
  - miniatura 480: 26 587 byte;
  - firma sbagliata: 403.
- Playwright su un telefono finto:
  - la sezione Musica chiede `c/<id>…&w=160`;
  - chiudendo apposta il canale in tempo reale, si riapre e ricarica i dati una volta;
  - nessun errore in console.

## Cosa si impara
- Un collegamento lento spesso non dipende dal brano: dipende da **cosa gli passa davanti**. Dare la precedenza alle cose importanti conta quanto renderle veloci.
- Il browser apre al massimo 6 collegamenti per indirizzo (HTTP/1.1): tante immagini grandi bastano a bloccare tutto.
- Un collegamento «sempre aperto» va controllato con un battito: senza, non sai se è vivo o morto.
