---
data: 2026-12-09
tag: scarica
---
# Scarica: quanto manca alla fine

## Il problema
Con un elenco lungo vedevi «7 in corso · 5 pronte», ma non quanto ci sarebbe voluto ancora. Non sapevi se aspettare o andare a fare altro.

## L'idea
Guardare il ritmo dei download appena finiti e moltiplicarlo per quelli che restano. Nel riepilogo compare «mancano circa N min» (oppure «manca meno di un minuto»).

## Il codice, passo passo
```js
function dlEta(left){const T=Date.now(),e=DL.jobs.filter(j=>j.end&&j.st!=='coda').map(j=>+j.end).filter(x=>T-x<3600e3).sort((a,b)=>a-b);if(e.length<2)return '';
  const gaps=[];for(let i=1;i<e.length;i++){const g=e[i]-e[i-1];if(g>2e3&&g<15*60e3)gaps.push(g);}if(!gaps.length)return '';gaps.sort((a,b)=>a-b);
  const med=gaps[gaps.length>>1],m=Math.round(med*left/60e3);return m<1?'manca meno di un minuto':`mancano circa ${m} min`;}
```

- `e`: gli orari di fine dei download finiti nell'ultima ora, in ordine.
- Servono almeno due fine per avere un intervallo.
- `gaps`: il tempo tra una fine e la successiva, cioè quanto ci mette in media una canzone (ricerca + download). Scarto gli intervalli sotto i 2 secondi (canzoni «già scaricate», finite subito) e sopra i 15 minuti (una pausa, non il ritmo vero).
- `med`: la **mediana**, il valore che sta in mezzo una volta messi in ordine. Rispetto alla media, un singolo download lentissimo non la sposta.
- `left` sono quelli in coda o in corso: il tempo che manca è `med × left`, in minuti.

Il riepilogo aggiunge la frase solo se c'è qualcosa in corso:

```js
[…, run&&dlEta(run)].filter(Boolean).join(' · ')
```

## Come è stato provato
Con Playwright e un elenco finto (tre canzoni finite a 30 secondi una dall'altra, quattro ancora da fare): il riepilogo mostra «4 in corso · 3 pronte · mancano circa 2 min», in chiaro e in scuro. Il conto torna: 30 secondi × 4 = 2 minuti.

## Cosa si impara
Per stimare un tempo da pochi esempi la mediana è più affidabile della media, perché ignora i casi strani.
