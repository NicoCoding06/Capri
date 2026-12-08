---
data: 2026-12-08
tag: pulizia, css, dieta
---
# Dieta di Capri, parte 2: la grafica ripulita

## Il problema
La grafica (CSS) era cresciuta a strati: ogni giro di miglioramenti aggiungeva un blocco in fondo che correggeva quelli prima. Risultato: regole per pezzi di pagina che non esistono più (Finanze, Wishlist, Abitudini, l'assistente, la vecchia bacheca), animazioni definite due volte con lo stesso nome, proprietà scritte e poi riscritte.

## L'idea
Invece di cercarle a occhio (sono 1 800 regole), un piccolo programma in Python legge il CSS e fa tre pulizie sicure:
1. **Regole morte**: se un selettore usa una classe o un id che non compare da nessuna parte nel sito, quella regola non può mai applicarsi.
2. **@keyframes doppi**: con due animazioni con lo stesso nome vale l'ultima, quindi le precedenti sono inutili.
3. **Dichiarazioni sempre sovrascritte**: se `.btn{border:1px …}` e più avanti, nello stesso contesto, di nuovo `.btn{border:0}`, la prima `border` non vince mai.

## Il codice, passo passo
Prima serve leggere il CSS come «albero»: regole, blocchi `@media` con dentro altre regole, commenti. Il programma scorre il testo carattere per carattere e conta le graffe `{ }`, saltando stringhe e commenti, perché una graffa dentro `content:"{"` non apre un blocco.

Poi, per ogni regola:

```python
for m in re.finditer(r'([.#])(-?[_a-zA-Z][\w-]*)', selettore):
    if not alive(m.group(2)): return True   # selettore morto
```
- Trova ogni `.classe` e `#id` del selettore e cerca il nome nel resto del sito (HTML, `app.js`, `digest.js`, `capri-local.js`).
- Le classi costruite al volo, come `mu-auto-${k}`, non si trovano scritte per intero: per questo ci sono eccezioni, ed è controllato a mano prima di applicare.
- Se una regola ha più selettori separati da virgola, si tolgono solo quelli morti.

Per le dichiarazioni sovrascritte la regola è precisa: stesso selettore, stesso contesto (entrambe fuori da `@media`, o nello stesso `@media`) e la seconda importante almeno quanto la prima (`!important`). Solo allora la prima non può mai vincere.

Infine `build.py` toglie i commenti CSS dall'`index.html` che arriva al telefono. In `src/shell.html` restano, perché spiegano il perché delle regole.

## Il risultato
- CSS: da 165 a 149 KB nel sorgente, 138 KB senza commenti.
- `index.html`: 780 KB stamattina → **582 KB** adesso.

## Come è stato provato
**Confronto visivo**: le stesse 27 schermate (7 sezioni + ticket aperto + menu, su telefono, computer e Thor) prima e dopo, confrontate pixel per pixel. Nessuna differenza sopra lo 0,5%: le poche differenze sono il «glitch» animato dei titoli, fotografato in un momento diverso. Le prove generali non trovano errori.

## Cosa non ho fatto, e perché
Avevo proposto anche di caricare Musica e Libri solo quando li apri. Misurando, sono molto intrecciati con il resto: il mini lettore, la ricerca, il Thor. Il guadagno sarebbe stato circa un decimo di secondo all'apertura, con un rischio alto di bug nuovi: il contrario di quello che serve adesso. Il browser poi legge già «al volo» le funzioni che non usa.

## Cosa si impara
Pulire con un programma che segue regole sicure, e poi verificare con un confronto visivo, è molto più affidabile che cancellare a mano.
