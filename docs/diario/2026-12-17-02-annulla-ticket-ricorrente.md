---
data: 2026-12-17
tag: ticket, bug
---

# «Annulla» anche quando si completa un ticket ricorrente

## Il problema

Completando un ticket normale compare un messaggio con il pulsante **Annulla**: se il tocco era sbagliato, si torna indietro subito.
Con un ticket che si ripete (per esempio «ogni settimana») il messaggio diceva solo «✓ #20 completato · il prossimo (#21) scade il 24 dic», senza Annulla.
Un tocco sbagliato lasciava quindi due cose da sistemare a mano: riaprire il #20 e cancellare il #21 appena nato.

L'Annulla mancava apposta: annullare voleva dire anche togliere il ticket nuovo, e il codice non lo sapeva fare.

## L'idea

Quando si completa un ricorrente, `spawnNext` crea il prossimo. Basta che restituisca anche il suo `id`: così l'Annulla sa quale togliere.
Annullare fa tre cose:
1. toglie il ticket appena nato, senza passare dal Cestino, perché non è mai stato davvero usato;
2. riapre quello completato;
3. cancella il segno `repSpawned`, che serve a non far nascere due volte il prossimo. Senza questo, completandolo di nuovo il prossimo non nascerebbe più.

## Il codice

```js
  await put('tickets/'+id,n);return{num,due,id};
```

In `spawnNext` il valore restituito ora contiene anche `id`, oltre a numero e scadenza.

```js
async function toggleDone(t,undo){
  const b=body(t);const done=t.status!=='fatto';if(undo&&!done)delete b.repSpawned;
```

`toggleDone` riceve un secondo argomento, `undo`. Vale solo quando si riapre un ticket (`!done`) per annullare: allora toglie `repSpawned`.
Se invece Nico riapre a mano un ricorrente giorni dopo, il segno resta. Il prossimo esiste già e non deve nascerne un doppione.

```js
toast(…,'ok',done?{label:'Annulla',fn:async()=>{
    const c=S.tickets.find(x=>x.id===t.id);if(!c||c.status!=='fatto')return;
    if(nx){const y=S.tickets.find(x=>x.id===nx.id);if(y&&y.status==='aperto')await drop('tickets/'+nx.id,{hard:true});}
    toggleDone(c,!!nx);}}:null);
```

- Prima il pulsante c'era solo con `done&&!nx` (completato e non ricorrente); ora c'è sempre quando si completa.
- `c` è il ticket com'è adesso. Se nel frattempo è già stato riaperto, non si fa niente.
- Se era nato un prossimo (`nx`), lo si cerca. Lo si toglie con `drop(…,{hard:true})`, cioè senza copia nel Cestino, ma solo se è ancora aperto: se Nico l'avesse già toccato, resta.
- Alla fine si riapre il ticket con `undo` attivo solo se c'era un prossimo.

## Come è stato provato

Sul server di prova, telefono: ticket «Innaffiare le piante», ogni settimana, scadenza oggi.
- Completato dalla scheda: messaggio «✓ #20 completato · il prossimo (#21) scade il 24 dic 2026» **con** Annulla.
- Premuto Annulla: nel database resta un solo «Innaffiare», aperto, senza `repSpawned`; nel Cestino non c'è niente.
- Completato di nuovo: il prossimo nasce regolarmente.

Giro di tutte le sezioni su telefono e computer, in chiaro e in scuro: nessun errore nella pagina.

## Cosa si impara

Un «Annulla» deve disfare tutto ciò che l'azione ha fatto, anche gli effetti collaterali come il ticket nuovo e il segno `repSpawned`.
Per farlo, la funzione che crea qualcosa deve restituire abbastanza informazioni (qui l'`id`) per poterlo ritrovare.
