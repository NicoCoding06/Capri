---
data: 2026-12-16
tag: fluidità, grafica, musica, avvio, layout
---

# Una squadra di agenti: più veloce, più comoda, più bella

## Il problema

Nico ha chiesto altre migliorie tecniche (fluidità, layout, rapidità nell'uso) e poi grafiche, da fare «a squadra». Il lavoro è stato diviso tra otto agenti, ognuno con una copia separata del sito (un `git worktree`), un server di prova suo e un'area precisa. Alla fine ho unito i loro rami e fatto un solo giro di prove.

## Musica (agente 1)

```python
if sig != self.sig: self.at = time.time(); self.sig = sig
```

Il programma musica cambiava il numero di versione della libreria (`at`) a ogni lettura della cartella, ogni 10 minuti, anche se non era cambiato niente. Ogni telefono riscaricava e ridisegnava tutta la libreria. Ora la versione cambia solo se cambiano davvero i file.

```python
if self.headers.get('If-None-Match') == etag: self.send_response(304)
```

La risposta ha un'etichetta (`ETag`). Se il telefono ha già quella versione, il tablet risponde 304, cioè «è uguale», senza rimandarla. In `muLoadLib` il sito chiede la libreria indicando la versione che ha. Se è la stessa, non rilegge il JSON e non ridisegna.

Altre tre migliorie:
- **Copia salvata:** era mai usata per un errore silenzioso in `muSetLib` (`MU.libHost` restava vuoto). Ora si imposta prima.
- **Ricerca:** il testo «pulito» di ogni brano (minuscole, senza accenti, `muHay`) si prepara una volta sola, non a ogni lettera.
- **Tocco → suono:** la vignetta per la schermata di blocco si disegna dopo che il brano è partito, non prima.

## Avvio (agente 2)

```html
<link rel="preload" href="config.js" as="script">
```

`config.js`, `capri-local.js` e `digest.js` arrivavano uno dopo l'altro; con il preload partono subito e insieme.
Sul tablet, quando l'accesso è già fatto (segno `capri-pre`), un piccolo script in testa chiede i dati mentre la pagina arriva ancora. `loadAll` usa quella risposta se ha meno di 15 secondi, altrimenti li richiede. Con rete lenta il Menu diventa usabile in 3,7 s invece di 6,7.

## Layout (agente 3)

- **Barra in alto tra 761 e 1300 px** (Tab A8 verticale, PC piccoli): prima schiacciava la luna. Ora le voci diventano icona con un'etichetta piccola.
- **Telefono orizzontale e Thor:** la barra laterale ora contiene tutte le 9 voci. Il Menu mostra 4 riquadri per riga in una schermata.
- **Tab A8 verticale:** 2 colonne di riquadri grandi.
- **Schermi touch:** aree da toccare di almeno 40 px.
- **iPhone:** la linguetta delle note sta sotto la zona sicura della tacca.
- **Thor:** `#sotto` resta allo schermo di sotto, il Menu non lo sostituisce.

## Rapidità d'uso (agente 4)

- **Riquadri del Menu:** un «+» in Ticket, Note, Calendario e Diary apre subito il modulo, con un tocco invece di due. Il «+» sta accanto al collegamento, non dentro, così non apre anche la sezione.
- **Tasti su PC:** `E` nuovo appuntamento, `D` appunto nel Diary, `Shift N` nuova nota.
- **Invio:** nel titolo del ticket salva.
- **Scelte ricordate:** `lsGet`/`lsSet` ricordano l'ultimo avviso degli appuntamenti e dei ticket.

## Scorrimento (agente 5)

- **Ricerca in Ticket, Note e Diary:** ridisegna 150 ms dopo l'ultima lettera, non a ogni lettera. Per le Note il tempo per lettera va da 207 a 78 ms.
- **Editor delle note:** il conteggio delle parole si aggiorna quando smetti di scrivere.
- **Note sul telefono:** quelle fuori schermo non si disegnano (`content-visibility`).

## Grafica (agenti 6, 7, 8)

Tre blocchi CSS in fondo a `src/shell.html`, nello stile Quaderno:
- **Menu:**
  - retini e periferia a matita;
  - il cerchio giallo che in scuro diventa una falce di luna;
  - il riquadro urgente giallo con retino;
  - la pillola della barra con un bordo vero, che resta visibile anche in modalità leggera.
- **Componenti:**
  - le note hanno il loro colore come un pezzetto di nastro adesivo;
  - le tabelle del Diary hanno la cornice a china;
  - i titoletti del Diary sono con le grazie e un tratto giallo;
  - nel calendario il titolo dell'appuntamento si legge intero.
- **Sezioni vive:**
  - il meteo con la temperatura grande;
  - le copertine dei generi musicali nel loro colore;
  - il grafico di Fitness con le barre a retino, gialle solo quando l'obiettivo è raggiunto;
  - la barra di avanzamento dei Libri gialla con il bordo a china.

## Una correzione mia

```js
const t=document.startViewTransition(swap);t.ready.catch(()=>{});t.finished.catch(()=>{});
```

Su PC, cambiando sezione molto in fretta, il browser salta l'animazione e lo segnala come errore in console. Lo raccolgo con `catch`: non è un errore vero. `updateCallbackDone` invece non lo raccolgo, così un errore vero nel cambio sezione resta visibile.

## Come è stato provato

- **Agenti:** ognuno ha provato la sua parte su telefono e PC.
- **Unione:** i rami non hanno avuto conflitti nel codice. Nel CSS due blocchi aggiunti in fondo si sono «scontrati»: li ho tenuti tutti e due.
- **Giro finale:** tutte le sezioni su telefono (390 px chiaro) e PC (1280 px scuro), il Menu anche a 320 px, e la prova contro le note doppie. Nessun errore.

## Cosa si impara

- Lavorare in parallelo funziona se ognuno ha la sua copia, la sua porta e un'area che non tocca le altre.
- Le misure con altri agenti al lavoro sulla stessa macchina oscillano molto: i numeri vanno presi come indicazione.
