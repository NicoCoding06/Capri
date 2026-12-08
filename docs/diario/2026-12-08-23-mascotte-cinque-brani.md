---
data: 2026-12-08
tag: mascotte, musica, voce
---
# «Voglio ascoltare qualcosa di…» mette cinque brani in coda

## Il problema
Dicendo alla mascotte «voglio ascoltare qualcosa di Massimo Pericolo», Capri sostituiva tutta la coda con i brani dell'artista, e non era quello che volevi. L'idea giusta è: **cinque brani a caso** di quell'artista (o di quel genere), **in coda** dopo quello che stai ascoltando.

## Come funziona ora
- Se sta già suonando qualcosa, i brani vanno **in coda**, dopo quelli che avevi già messo tu. La mascotte risponde «Ho messo in coda 5 brani di…».
- Se non sta suonando niente, partono subito: «Parto con 5 brani di…».
- Puoi dire un numero: «metti tre brani di pop», «fammi sentire 10 canzoni di Tedua».
- Se l'artista ha meno brani, mette quelli che ci sono.

## Il codice
```js
function mcCount(nq){const m=nq.match(/\b(\d{1,2}|un|uno|una|due|tre|...|venti)\s+(?:brani|brano|canzoni|canzone|pezzi|pezzo|tracce)\b/);
  if(!m)return 5;const n=MC_NUM[m[1]]||parseInt(m[1],10);return Math.max(1,Math.min(30,n||5));}
```
- Cerca nella frase un numero seguito da «brani», «canzoni» o «pezzi»: in cifre (`\d{1,2}`) o in lettere (`MC_NUM` traduce «tre» → 3).
- Senza numero vale 5; in ogni caso tra 1 e 30.

```js
const pick=shuffleArr(pool.filter(i=>MU.by[i]&&i!==cur)).slice(0,n);
const playing=MU.qi>=0&&!AU.paused;
if(playing){pick.forEach(id=>mQAdd(id,false,true));...}
MU.shuffle=false;mPlayList(pick,0,label);
```
- Mescola i brani dell'artista (tranne quello che sta suonando), poi ne prende `n`.
- `mQAdd(id,false,true)`: il terzo parametro nuovo, `quiet`, evita cinque avvisi uno dopo l'altro. Alla fine c'è una sola frase della mascotte.

## Come è stato provato
Con la libreria di prova:
- «qualcosa di artista test» (niente in ascolto): partono 5 brani;
- «qualcosa di sfera ebbasta»: 4 in coda (ne ha 4);
- «metti tre brani di pop»: 3 in coda;
- «metti qualcosa di anna»: 2 in coda.

La coda resta nell'ordine giusto, dopo il brano in corso.

## Cosa si impara
Le frasi a voce sono ambigue: conviene scegliere un comportamento ragionevole (5, in coda) e permettere di cambiarlo dicendolo («tre brani», «dieci canzoni»).
