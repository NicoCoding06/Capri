---
data: 2026-12-09
tag: musica, ricerca
---
# Ricerca in Brani: prima i risultati più giusti

## Il problema
Cercando «canzone» in Brani, i risultati restavano in ordine di artista. Un brano che si chiamava proprio come la ricerca poteva finire in fondo, dietro a brani dove la parola compariva solo nell'album.

## L'idea
Con una ricerca attiva e l'ordine predefinito, dare un punteggio a ogni brano. Più basso è il punteggio, più in alto va il brano:
- 0: il titolo è esattamente quello cercato;
- 1: il titolo inizia con quello che hai scritto;
- 2: il titolo lo contiene;
- 3: l'artista inizia così;
- 4: l'artista lo contiene;
- 5: tutto il resto (per esempio l'album).

## Il codice
```js
function muRank(list){const q=norm(MU.q).trim();if(!q)return list;const sc=t=>{const ti=norm(t.t),ar=norm(t.a+' '+(t.aa||''));return ti===q?0:ti.startsWith(q)?1:ti.includes(q)?2:ar.startsWith(q)?3:ar.includes(q)?4:5;};
  return list.map((t,i)=>[sc(t),i,t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);}
```

- `norm` toglie maiuscole e accenti, quindi «gue» trova anche «Guè».
- Ogni brano diventa una terna `[punteggio, posizione di prima, brano]`.
- L'ordinamento usa il punteggio e, a parità di punteggio, la posizione di prima (`a[1]-b[1]`). Così brani con lo stesso punteggio restano nell'ordine di sempre, per artista.
- Se hai scelto tu un ordine («Aggiunte di recente», «Titolo»), quello resta e la funzione non viene usata.

## Come è stato provato
Con Playwright: cercando «canzone» per primo compare «Canzone Ritrovata», poi «Canzone di prova». Cercando «anna» compaiono i brani di Anna. Nessun errore.

## Cosa si impara
Un ordinamento «stabile» (a parità di punteggio si tiene l'ordine di prima) rende i risultati prevedibili: non cambiano posto a caso.
