---
data: 2026-12-07
tag: fluidità, prestazioni
---
# Cambiare sezione costa la metà (o meno)

## Il problema
Dopo i cicli di verifica, cambiare sezione era già più veloce, ma il profilo del processore (telefono simulato, CPU ×4)
mostrava ancora 30-40 ms spesi dentro `route`, la funzione che apre le sezioni, prima ancora di disegnarle.

## Da dove venivano
1. **Un'impaginazione forzata.** Per far ripartire l'animazione d'ingresso, `route` faceva:

   ```js
   el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');
   ```

   Leggere `offsetWidth` obbliga il browser a impaginare **subito** la sezione, con il contenuto vecchio, solo per poi ridisegnarla.
   Ma la sezione era nascosta (`hidden`): quando torna visibile le animazioni CSS ripartono da sole. Quella riga non serviva.
2. **Ridisegni inutili.** Oggi, Note e Diary venivano ridisegnate a ogni ingresso, anche se non era cambiato niente dall'ultima volta.

## La correzione (`src/app.js`)

```js
const fresh=k=>LAZY[k]&&!LAZY[k].dirty&&LAZY[k].at&&Date.now()-LAZY[k].at<60e3;
... else if(v==='oggi'){if(!fresh('oggi'))renderOggi();} ...
```

- `LAZY[k].dirty` era già lì: diventa vero quando arrivano dati nuovi mentre sei in un'altra sezione.
- `LAZY[k].at` è nuovo: l'ora dell'ultimo disegno.
- Se non è cambiato niente e il disegno ha meno di un minuto, la sezione si mostra com'è.
  Dopo un minuto si ridisegna comunque: Oggi ha il saluto e gli orari che cambiano.

## Come è stato provato
Tempi di cambio sezione (CPU ×4), all'inizio della giornata → adesso:
- Oggi: 230 → 72 ms
- Ticket: 187 → 132 ms
- Musica: 371 → 125 ms
- Diary: 430 → 116 ms
- Note: 155 → 83 ms
- Capri: 166 → 79 ms

E una prova di correttezza: mentre sei in Note arriva un ticket nuovo da un altro dispositivo; tornando in Oggi il ticket c'è.

## Cosa si impara
- Leggere una misura (`offsetWidth`, `getBoundingClientRect`) subito dopo aver cambiato la pagina costa un'impaginazione intera.
- La cosa più veloce da disegnare è quella che non ridisegni.
