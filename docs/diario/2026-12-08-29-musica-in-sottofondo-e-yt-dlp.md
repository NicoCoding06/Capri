---
data: 2026-12-08
tag: musica, iphone, yt-dlp, server, bug
---
# La musica va avanti anche in sottofondo, e «Scarica» funziona di nuovo

Due problemi segnalati da Nico. Primo: con il navigatore aperto la canzone finiva e la successiva non partiva. Secondo: da YouTube non si scaricava più niente.

## 1. Il brano dopo non partiva con Capri in sottofondo

### Perché

Quando un brano finisce, il sito riceve l'evento `ended` e fa partire il successivo (`mNext`). Il codice era giusto e tutto sincrono. Il blocco però viene dall'iPhone: quando un `<audio>` arriva alla fine **naturale** mentre la pagina è in sottofondo, iOS chiude la «sessione audio» della pagina. E non la lascia riaprire finché l'app non torna in primo piano. Il `play()` del brano dopo resta quindi in attesa per sempre. È un limite noto di WebKit, e altri lettori musicali sul web hanno lo stesso problema.

### L'idea

Se il brano non «finisce» mai, la sessione non si chiude mai. Basta mettere l'audio **in loop**: arrivato alla fine, riparte da 0:00 da solo, senza mai fermarsi. Noi ci accorgiamo del salto all'indietro e in quel momento cambiamo brano: la sessione è ancora aperta, quindi iOS lascia suonare quello nuovo.

### Il codice

```js
AU.loop=true;MU.lastT=0;MU.userSeek=0;MU.wrapAt=0;
```

- `AU` è l'unico elemento audio di Capri. Con `loop=true` l'evento `ended` non arriva più.
- `MU.lastT` è l'ultimo istante visto del brano, `MU.userSeek` l'ultima volta che *noi* abbiamo spostato la posizione.

```js
const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
Object.defineProperty(AU,'currentTime',{configurable:true,get(){return d.get.call(this);},set(v){MU.userSeek=Date.now();d.set.call(this,v);}});
```

- Il pulsante «indietro» (`mPrev`) fa `AU.currentTime=0`: anche quello è un salto a 0:00, ma non vuol dire che il brano è finito.
- Qui sostituiamo il «setter» di `currentTime` solo per il nostro elemento audio. Ogni volta che il codice sposta la posizione, prima segniamo l'ora in `MU.userSeek`, poi facciamo lo spostamento vero con il setter originale (`d.set`).
- Il giro automatico del loop non passa da questo setter, perché lo fa il browser da solo. Così i due casi si distinguono.

```js
function mWrapCheck(c){const d=AU.duration,last=MU.lastT;
  if(!(d>4&&isFinite(d))||last<d-3||c>last-1||Date.now()-MU.userSeek<1500||Date.now()-MU.wrapAt<1500)return false;
  MU.wrapAt=Date.now();MU.lastT=0;if(MU.repeat==='one'){MU.countSrc='';return true;}mEnd();return true;}
```

Il brano è finito solo se tutte queste condizioni sono vere:
1. la durata è nota (`isFinite`);
2. poco prima eravamo negli ultimi 3 secondi (`last >= d-3`);
3. adesso siamo tornati indietro (`c <= last-1`);
4. negli ultimi 1,5 secondi non abbiamo spostato la posizione noi (`userSeek`);
5. non abbiamo appena cambiato brano (`wrapAt`: evita di contare due volte lo stesso giro).

Con «ripeti il brano» non facciamo niente: il loop lo ripete già. Altrimenti chiamiamo `mEnd()`, che è il vecchio gestore di `ended` messo in una funzione. Conta l'ascolto, rispetta lo «spegni alla fine del brano» e chiama `mNext(true)`.

```js
AU.addEventListener('seeking',()=>{if(AU.currentTime<1)mWrapCheck(AU.currentTime);});
AU.addEventListener('timeupdate',()=>{const c=AU.currentTime;if(!mWrapCheck(c))MU.lastT=c;});
```

Il controllo parte da due eventi: `seeking`, che il browser lancia quando il loop riparte, e `timeupdate` (circa 4 volte al secondo) come rete di sicurezza.

### Come è stato provato

Con Chrome automatico e la libreria di prova:
- fine naturale: parte il brano dopo (un brano di prova volutamente rovinato viene saltato come prima);
- «indietro» negli ultimi secondi: ricomincia lo stesso brano, non salta;
- «ripeti il brano»: resta sullo stesso;
- ultimo brano della coda con ripetizione spenta: si ferma a 0:00;
- pagina nascosta (simulata): passa comunque al brano dopo.

La prova vera va fatta sull'iPhone, perché il blocco è di iOS e Chrome sul computer non lo imita.

## 2. «Scarica» da YouTube non funzionava più

### Il guasto vero: colpa della dieta

Nei registri del server di prova è comparso subito questo:

```
Generi: iaOn is not defined
    at gnState … at ytNotify … at api
```

Con la «dieta» di stamattina avevo tolto l'IA locale, con le funzioni `iaOn` e `iaCfg`. Però `gnState()` (stato del riquadro Generi) e `nomiState()` (Pulisci i nomi) le chiamavano ancora. `ytNotify()`, che avvisa il sito dell'avanzamento dei download, chiama `gnState()`. Così **ogni** «Scarica» si fermava con un errore prima ancora di cominciare.

La correzione è semplice: `iaOk: false` al posto di `iaOn()` nei due stati.

Il controllo automatico non se n'era accorto perché ESLint ignorava i file del server: stavano fuori dalla sua cartella («File ignored because outside of base path»). Adesso il controllo li copia accanto alla configurazione e li controlla davvero.

### Il secondo motivo: YouTube vuole JavaScript

Da novembre 2025 YouTube protegge i link audio con piccoli «indovinelli» in JavaScript. yt-dlp li risolve con gli script **yt-dlp-ejs** e un motore JavaScript esterno. Di serie cerca solo Deno, che in Termux non c'è. Node invece c'è già, perché è lui che fa girare Capri.

```js
async function ytJsArgs() {
  if (YT.js) return YT.js;
  let h = ''; try { h = await run(ytBin(), ['--help'], { timeout: 30000 }); } catch (e) {}
  const a = [];
  if (/--js-runtimes/.test(h)) a.push('--js-runtimes', 'node:' + process.execPath);
  if (/--remote-components/.test(h)) a.push('--remote-components', 'ejs:github');
  YT.js = a; return a;
}
```

- `process.execPath` è il percorso del Node che sta facendo girare il server: lo passiamo a yt-dlp.
- `ejs:github`: se gli script non sono installati, yt-dlp li scarica da GitHub.
- Le opzioni si aggiungono solo se `yt-dlp --help` le conosce. Un yt-dlp vecchio, con opzioni sconosciute, si rifiuterebbe di partire.

### Aggiornarsi da solo

YouTube cambia spesso, e un yt-dlp vecchio smette di funzionare. Se un download fallisce con un errore «da aggiornamento» (`challenge`, `signature`, `format is not available`…), il server fa così:
1. aggiorna `yt-dlp` e `yt-dlp-ejs` con pip, al massimo una volta ogni 6 ore (`ytSelfUpdate`);
2. rimette quel brano in coda con la nota «yt-dlp aggiornato, riprovo» e ci riprova una volta (`job.again`).

Anche `capri aggiorna` e l'aggiornamento automatico installano ora `yt-dlp-ejs`. Gli errori sono più chiari: per esempio «YouTube chiede di dimostrare di non essere un robot» oppure «YouTube è cambiato e yt-dlp va aggiornato». In «Stato del tablet» compare la versione di yt-dlp.

### Come è stato provato

Ho usato un finto yt-dlp che la prima volta risponde «n challenge solving failed» e un finto pip. Risultato:
1. il download fallisce;
2. Capri aggiorna con pip;
3. riprova e scarica;
4. a yt-dlp arrivano `--js-runtimes node:… --remote-components ejs:github`.

## Cosa si impara

- Togliendo codice bisogna controllare **tutti** i file. Un controllo che salta una cartella in silenzio è peggio di nessun controllo, perché fa sentire tranquilli.
- Sul web, l'iPhone ha regole sue per l'audio in sottofondo. A volte la soluzione non è «fare meglio la stessa cosa», ma evitare che succeda il momento critico: qui, la fine del brano.
