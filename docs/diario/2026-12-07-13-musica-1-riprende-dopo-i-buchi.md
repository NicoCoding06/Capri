---
data: 2026-12-07
tag: musica, affidabilità, rete
---
# Musica, ciclo 1: dopo un buco di rete riprende da sola, dallo stesso punto

## Come è stato verificato
Ho costruito un banco di prova che imita una rete vera e cattiva: un piccolo proxy (`/tmp/ctest/slowproxy.mjs`) messo tra il telefono simulato e il tablet.
Sa fare due cose:
- rallentare la connessione appena sopra la velocità del brano (26 KB/s per un mp3 a 192 kbit/s), così il browser non riesce a scaricare tutto in anticipo;
- «tagliare» tutto per N secondi: come quando esci dal Wi-Fi, entri in ascensore o il tablet si riavvia.

Con il rallentamento di Chrome (DevTools) il problema non si vedeva: il lettore scaricava comunque il brano intero in anticipo. Il proxy invece lo riproduce.

Risultati prima della correzione:
- **buco di 15 s**: Chrome si riprende da solo;
- **buco di 70 s**: dopo circa 30 s Chrome dà «errore di rete». Capri riprovava una volta (ancora senza rete: secondo errore) e poi
  **passava al brano dopo, che falliva anche lui**. Alla fine si fermava a 0:00 e bisognava ricaricare la pagina.
  Era esattamente il «devo refreshare, devo uscire».

## L'idea
Quando un brano dà errore, la prima domanda è: «il tablet risponde?».
- **No** → non è colpa del brano. Non salto niente: aspetto la rete e riparto **dallo stesso secondo**.
- **Sì** → probabilmente il link è scaduto: riprovo con un link nuovo. Se fallisce ancora, il file è davvero rovinato e passo al successivo.

## Il codice, passo passo (`src/app.js`)

```js
const tabletOk=()=>fetch('config.js',{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.ok).catch(()=>false);
```

Una richiesta piccolissima al tablet, con 5 secondi di pazienza. `cache:'no-store'` evita che risponda la copia salvata nel telefono.

```js
AU.addEventListener('error',async()=>{ ...
  if(!navigator.onLine||!(await tabletOk())){recStart(id,pos);return;}
```

`recStart` accende la «ripresa automatica» (`REC`):
- ricorda il brano e il punto (`MU.lastPos`, aggiornato a ogni `timeupdate`);
- mostra una volta «Collegamento con il tablet perso: riprendo da solo appena torna»;
- riprova dopo 2, 3, 5, 8, 12, 20 secondi, poi ogni 30, per circa 20 minuti.

```js
['online','focus'].forEach(ev=>addEventListener(ev,()=>{if(REC.on){REC.n=Math.min(REC.n,2);recTry();}}));
```

Se il telefono dice che la rete è tornata, o riapri la pagina, prova subito senza aspettare il turno.
Anche toccare ▶ durante l'attesa fa riprovare subito.

**Il guardiano del buffering.** Se il lettore resta in «caricamento» per più di 12 secondi (`waiting`/`stalled`), Capri non aspetta i 30 secondi di Chrome:
- se il tablet risponde, ricarica il brano con un collegamento nuovo dal punto in cui era (succede dopo un cambio di rete, quando il vecchio collegamento resta «appeso»);
- se non risponde, entra nella ripresa automatica.

Scegliere un altro brano annulla la ripresa (`mLoad` controlla `REC.id`).

## Come è stato provato
Stesso banco di prova, dopo:
- **buco di 15 s**: a 12 s il guardiano ricarica dal secondo 4 e la musica riparte 1,3 s dopo la fine del buco;
- **buco di 70 s**: niente brani saltati. Appena la rete torna, riparte dal secondo 4 dello stesso brano, senza toccare niente;
- tocco su un brano e salti di brano: come prima (circa 0,4 s).

## Cosa si impara
- Prima di decidere cosa fare dopo un errore, bisogna capire **di chi è la colpa**: della rete o del file.
- Le prove con la rete «finta» del browser possono mentire: per la musica serve una rete lenta vera (un proxy).
- Ricordare la posizione (`lastPos`) trasforma un'interruzione in una pausa.
