---
data: 2026-12-11
tag: affidabilità, collegamento, dati
---
# Modifiche che non si perdono quando il server si riavvia

## Il problema
Ogni ora, dalle 8 alle 23, il tablet controlla se c'è una versione nuova di Capri e, se c'è, **riavvia il server**. Per qualche secondo il server non risponde. La stessa cosa succede quando Tailscale cade o il telefono perde la rete.

Ho provato cosa succede se in quei secondi scrivi qualcosa:
1. pagina aperta su Note, server spento;
2. «Nuova nota», scrivo il titolo, «Fatto»;
3. compare «Salvataggio non riuscito: il server di Capri non risponde…», ma la nota resta nell'elenco e in alto c'è ancora scritto **«Sincronizzato»**;
4. riaccendo il server: la pagina si ricollega da sola e ricarica i dati;
5. **la nota sparisce**, e sul server non c'è mai arrivata.

Il motivo: la modifica restava solo nella memoria della pagina. Al ricollegamento (evento `RESYNC`) la pagina ricarica tutto dal server con `loadAll`, e i dati del server, che non avevano la nota, prendevano il suo posto. Lo stesso valeva per il titolo cambiato di un ticket o per un ticket eliminato.

## L'idea
Se un salvataggio fallisce **per colpa della rete**, non va buttato: va tenuto da parte e rimandato appena il server torna. Nel frattempo:
- deve restare visibile;
- in alto deve esserci scritto onestamente che c'è qualcosa da salvare.

## Il codice, passo passo
Un elenco delle modifiche in sospeso, un posto per ogni documento:

```js
const UNS=new Map();let unsT=0;
const netErr=e=>/fetch|network|load|non risponde|timeout|errore 50[234]/i.test(errMsg(e));
```
- `UNS` sta per «unsent», non inviate. La chiave è il percorso (`note/abc`), il valore sono gli ultimi dati (`{d:…}`) oppure `{del:true}` per una cancellazione. Se modifichi la stessa nota tre volte, resta solo l'ultima versione.
- `netErr` riconosce gli errori di rete: fetch fallito, server che non risponde, oppure 502/503/504 (quando Tailscale Funnel non trova il tablet). Un errore vero, per esempio dati non validi o accesso scaduto, non si ritenta: mostra il messaggio come prima.

La coda dei salvataggi (`queue`) ora riceve anche cosa rimandare (`retry`):

```js
.then(()=>{UNS.delete(path);return true;},e=>{
  if(retry&&netErr(e)){const first=!UNS.size;UNS.set(path,retry);unsLater();
    if(first)toast('Il server non risponde: tengo le modifiche e le salvo appena torna','err');return false;}
  toast('Salvataggio non riuscito: '+errMsg(e),'err');return false;})
```
- Se il salvataggio riesce, quel documento esce dall'elenco: la versione più nuova è arrivata.
- Se fallisce per la rete, il documento entra nell'elenco e si prepara un nuovo tentativo tra 20 secondi (`unsLater`).
- Il messaggio compare solo la prima volta, così con dieci modifiche non vedi dieci avvisi.

`put` e `drop` (salvare e cancellare) passano a `queue` i loro dati: `{d:clone(data)}` oppure `{del:true}`. Il lavoro vero è in due funzioni piccole, `putFn` e `delFn`, così si può rifare lo stesso invio più tardi.

Il nuovo tentativo:

```js
function unsFlush(){ … return Promise.all([...UNS].map(([path,x])=>(pend[path]?Promise.resolve():queue(path,x.del?delFn(path):putFn(path,x.d),x))));}
```
- Rimanda ogni documento in sospeso. Se per quel documento c'è già un salvataggio in corso, lo salta: deciderà quello.
- Parte in tre casi: 20 secondi dopo un errore, quando il telefono torna in rete (`online`), e soprattutto al ricollegamento con il tablet:

```js
if(pl&&pl.eventType==='RESYNC'){ … unsFlush().then(loadAll) … }
```
Prima salva quello che manca, poi ricarica. In più `loadAll` rimette sopra i dati del server le modifiche ancora in sospeso, così non spariscono dallo schermo nemmeno se il server è ancora giù:

```js
for(const [path,x] of UNS){ … if(x.del)m.delete(id);else m.set(id,clone(x.d)); }
```

Infine lo stato in alto:

```js
if(UNS.size&&!pendN)setSync(`${UNS.size===1?'Una modifica':UNS.size+' modifiche'} da salvare`,'err');
else if(pendN>0)setSync('Salvataggio…',UNS.size?'busy':'warn');
```
- Con modifiche in sospeso compare la barra rossa già esistente: «Una modifica da salvare · riprovo da solo».
- Durante un tentativo lo stato è `busy` e non `warn`. Con `warn` la barra pensava che il collegamento fosse tornato e diceva «Di nuovo collegato» anche a server spento: l'ho visto nella prima prova e l'ho corretto. Nel CSS `busy` ha lo stesso pallino giallo di `warn`.

## Come è stato provato
Con Playwright, sul server di prova:
- **Telefono e computer**: server spento, nuova nota. Compaiono l'avviso e la barra «Una modifica da salvare». Riaccendo il server: dopo pochi secondi c'è «Sincronizzato», la nota è sul server e resta anche ricaricando la pagina. Prima della correzione spariva.
- **Computer, tre modifiche**: titolo di un ticket cambiato due volte e un altro ticket eliminato, tutto a server spento. Il server resta spento 25 secondi, quindi anche il tentativo dei 20 secondi fallisce: lo stato resta «3 modifiche da salvare» e non compaiono avvisi in più. Riacceso il server: sul server c'è solo il titolo più recente, il ticket eliminato non c'è più ed è nel Cestino.
- Con il server sempre acceso le azioni di prima funzionano tutte: creare, modificare, eliminare e annullare un ticket, note, Diary, ricerca, persistenza dopo ricarica. Le sezioni si aprono su telefono e computer, in chiaro e in scuro, senza errori.

## Cosa si impara
Un salvataggio che può fallire ha bisogno di un posto dove aspettare. Se l'errore viene solo mostrato, e poi un ricaricamento automatico riscrive la pagina, il dato si perde senza che nessuno se ne accorga. Conviene anche separare due casi: «non riesco a raggiungere il server», che si ritenta, e «il server ha detto no», che si mostra e basta.
