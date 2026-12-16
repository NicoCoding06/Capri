---
data: 2026-12-16
tag: quaderni, grafica, colori, sfondo
---

# Quaderni, più colore e uno sfondo che segue il cielo

## Il problema

Nico ha chiesto due cose:
- unire Note e Diary in una sezione «a faldoni»;
- una grafica con un feeling migliore, «qualche colore in più» e animazioni di sfondo legate alla stagione o al meteo, sempre nello spirito malinconico del tema ma un po' più colorate.

Il lavoro l'hanno fatto sei agenti in parallelo, ognuno con la sua copia del sito: tre sui Quaderni (struttura, creare e spostare, aspetto) e tre sulla grafica. Alla fine ho unito i loro rami e fatto un solo giro di prove.

## Quaderni

```js
const VIEWS=['home','oggi','ticket','quaderni','libri','musica','fitness','calendario'];
```

Note e Diary sono diventati una sezione sola, `#quaderni`. I vecchi indirizzi `#note` e `#diary` portano lì, così notifiche, widget dell'iPhone e segnalibri continuano a funzionare.
In alto c'è lo scaffale: «Tutte», «Sparsi» e un quaderno per ogni macro argomento. Sotto ci sono l'intestazione del quaderno aperto (`.q-head`) e un elenco unico di note e pagine del Diary: prima le fissate, poi per data, con un titolo per mese. `renderQuaderni` disegna le prime 14 righe e aggiunge le altre mentre scorri. Le statistiche del Diary stanno in un riquadro richiudibile (`.q-stats`) e si calcolano solo quando lo apri.

```js
function noteModal(n,kind,fald){ … }
```

La regola di Nico resta: una nota entra in un quaderno solo se la crei mentre sei dentro quel quaderno, o se lo scegli nel nuovo campo «Quaderno» del modulo. Altrimenti va in «Sparsi».
Le funzioni nuove sono tre:
- `qAdd(fald)`: il «+», chiede Nota / Lista / Pagina;
- `qNew(kind,fald)`: crea direttamente;
- `qMove(tipo,id,fald)`: sposta, ed è usata da «Sposta in…». Su telefono ci arrivi con la pressione lunga sulla scheda, su PC col tasto destro, e dopo lo spostamento puoi annullarlo.
I dati non cambiano raccolta: le note restano in `note` (campo `fald`), le pagine in `diary` (campo `cat`).

Le copertine sono simboli `qc-…` disegnati e passati a `tools/matita.py`. Ci sono cinque modelli:
- quaderno cucito;
- quaderno a spirale;
- quaderno con elastico;
- faldone;
- fogli sciolti con la graffetta («Sparsi»).

`qCover(nome)` sceglie la copertina dal nome, così un quaderno ha sempre la stessa. Le pagine del Diary (`qPage`) sono fogli a righe con la data a margine, le note foglietti con lo scotch colorato.

## Grafica

- **Cornice:**
  - titoli con la data in maiuscoletto;
  - didascalie da manga leggermente storte, con ombra a retino;
  - Menu con le icone «stampate fuori registro»;
  - menu ⋯ come un indice di quaderno;
  - ricerca e schermata di accesso ridisegnate.
- **Ticket e Calendario:**
  - scadenza come un timbro;
  - retino nell'angolo del colore della priorità;
  - calendario con il fine settimana velato di lilla;
  - finestre con una macchia d'acquerello. Le tinte sono `--wc-sky`, `--wc-rose`, `--wc-sage`, `--wc-lilac` e `--wc-sand`.
- **Sezioni vive:** una tinta d'acquerello per sezione, che `--sec` prende dalla sezione aperta:
  - albicocca per Oggi;
  - lavanda per Musica;
  - verde acqua per Libri;
  - muschio per Fitness.

  Il giallo resta il segnale di «adesso». Il lettore grande su PC diventa una doppia pagina.

## Lo sfondo che segue il cielo

```js
SKY … skyKind() … skySet(on)
```

Dietro le schede c'è uno strato fisso con 10-18 elementi a matita:
- pioggia, nuvole o stelle, se c'è il meteo attuale;
- altrimenti la stagione: neve, petali, lucciole, foglie.

Si muovono solo con `transform` e `opacity`, si fermano con «riduci movimento», sono spenti in modalità leggera e vanno in pausa quando la pagina è nascosta. Dal menu ⋯ si spengono con «Sfondo animato». La tinta di stagione `--sea` colora i piccoli accenti.
Il fondo di `body` copriva tutto quello che stava dietro: ora è trasparente, e così si vede di nuovo anche la grana della carta.

## Come è stato provato

- **Agenti:** ognuno ha provato la sua parte su telefono e PC, in chiaro e in scuro.
- **Unione:** i conflitti erano tutti tra blocchi CSS aggiunti in fondo allo stile. Li ho tenuti tutti, togliendo solo il vecchio blocco dei faldoni che i Quaderni hanno sostituito.
- **Giro finale:** tutte le sezioni su telefono 390 e PC 1280, il Menu e la prova contro le note doppie. Nessun errore.
- **Scorrimento con lo sfondo acceso:** 60 fotogrammi al secondo sul telefono emulato.

## Cosa si impara

- Dividere una funzione grande in «struttura», «azioni» e «aspetto» con un contratto scritto prima (nomi delle classi e delle funzioni) permette a tre persone di lavorarci insieme senza pestarsi i piedi.
- Uno sfondo animato può costare quasi niente se si muove solo con trasformazioni ed è pronto a fermarsi da solo.
