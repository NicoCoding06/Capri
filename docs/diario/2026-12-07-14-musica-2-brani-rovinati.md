---
data: 2026-12-07
tag: musica, affidabilità
---
# Musica, ciclo 2: link scaduto o file rovinato? Ora Capri li distingue

## Come è stato verificato
Prove sul lettore, con la rete lenta del banco di prova (proxy a 60 KB/s):
1. **cinque tocchi di fila** su brani diversi: parte l'ultimo toccato;
2. **sei «avanti» di fila**: parte il brano giusto, senza errori;
3. **salto a metà brano** con rete lenta: riprende dal punto scelto;
4. **ricarica della pagina** e ▶: riprende dal secondo in cui era;
5. **passaggio da un brano al successivo**, misurato dall'evento `ended` al `playing` del brano dopo:
   - tra due brani buoni: 0 ms con rete veloce, 0,8 s con rete a 320 kbit/s;
   - **se il brano dopo era un file rovinato: 1,5 s di silenzio**, anche con rete veloce.

## Cosa è venuto fuori
Davanti a un errore, Capri non sapeva distinguere due casi:
- **link scaduto**: il tablet risponde «403, non autorizzato». Basta un link nuovo;
- **file rovinato**: il tablet manda il file, ma il browser non riesce a leggerlo («DEMUXER_ERROR_COULD_NOT_OPEN»). Riprovare non serve.

Trattava tutto come un link scaduto: riprovava, aspettava 0,9 s, mostrava «Brano non riproducibile» e solo dopo passava avanti.
E se lo stesso brano tornava in coda, ripeteva tutto da capo.

## La correzione (`src/app.js`, gestore `error` del lettore)

```js
let st=0;try{st=(await fetch(AU.src,{headers:{Range:'bytes=0-1'},cache:'no-store',signal:AbortSignal.timeout(5000)})).status;}catch(e){}
if(MU.loadedId!==id)return;
if(!(st===200||st===206)&&MU.retryId!==id){MU.retryId=id;MU.reach=null;mLoad(true,pos);return;}
MU.bad.add(id); ... mNext(true);
```

Riga per riga:
- chiedo al tablet **solo 2 byte** del brano (`Range:'bytes=0-1'`): costa niente e dice tutto;
  - `200`/`206`: il file arriva, quindi è il file a essere rovinato;
  - `403` o altro: il link non va più bene;
- se nel frattempo hai scelto un altro brano (`MU.loadedId!==id`), non faccio niente;
- link scaduto → riprovo **subito** con un link nuovo (prima aspettava 0,3 s);
- file rovinato → lo segno in `MU.bad`, avviso con il titolo («"…" non si riesce a leggere») e passo avanti **senza attese**.

In `mNext`, quando il passaggio è automatico, i brani in `MU.bad` vengono saltati senza nemmeno provarli.

## Come è stato provato
Stessa misura del passaggio con un file rovinato in mezzo: da 1,5 s a 0,5 s con rete veloce.
I tocchi veloci, i salti, la ricarica e la ripresa dopo un buco di rete funzionano come prima.

## Cosa si impara
- Una domanda piccola e mirata (2 byte) evita di indovinare la causa di un errore.
- Ricordare i fallimenti (`MU.bad`) evita di ripetere lo stesso errore.
