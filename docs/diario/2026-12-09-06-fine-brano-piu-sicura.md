---
data: 2026-12-09
tag: musica, iphone
---
# Fine del brano più sicura (trucco del loop)

## Il problema
Per far andare avanti la musica su iPhone a schermo spento, il lettore suona ogni brano «in loop» e riconosce la fine quando il tempo torna a 0:00 (vedi l'appunto sulla musica in sottofondo). Due casi limite potevano rompere il trucco:
1. Il salto a 0:00 contava solo se l'ultimo tempo visto era negli ultimi 3 secondi. Se il telefono, in sottofondo, aggiorna il tempo più di rado, l'ultimo valore visto poteva essere 3,5 secondi prima della fine: il brano ricominciava invece di passare al successivo.
2. Un brano di meno di 4 secondi non veniva mai riconosciuto come finito, quindi si ripeteva per sempre.

## Il codice
```js
if(!(d>4&&isFinite(d))||last<d-Math.min(8,d/3)||…
```

- La finestra della fine ora è di 8 secondi (o un terzo del brano, se il brano è corto). Se l'ultimo tempo visto è dentro questa finestra e poi si torna a zero, è la fine.
- I salti fatti apposta (dal tuo dito o dal codice) restano esclusi grazie a `MU.userSeek`, quindi tornare all'inizio a mano non fa saltare il brano.

```js
AU.addEventListener('loadedmetadata',()=>{const d=AU.duration;AU.loop=!(isFinite(d)&&d>0&&d<=4)||MU.repeat==='one';});
```

- Appena si conosce la durata: se il brano dura 4 secondi o meno, niente loop, e la fine la segnala il normale evento `ended`.
- Con «ripeti brano» il loop resta acceso, come deve.

## Come è stato provato
Ricostruito il sito (controllo di sintassi) e riprovato il lettore con le prove di sempre: avanzamento al brano dopo e «ripeti brano» invariati.

## Cosa si impara
Un trucco che si basa sui tempi deve lasciare un margine: in sottofondo i telefoni fanno meno lavoro e gli eventi arrivano più di rado.
