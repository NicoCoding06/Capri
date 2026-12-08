---
data: 2026-12-08
tag: musica, grafica, scarica, fluidità
---
# Il lettore diventa una pagina di manga, e «Scarica» un quaderno

## Il problema

Il lettore grande era ancora quello «da app di musica qualsiasi»: sfondo scuro colorato con la copertina sfocata, scritte normali. La scheda Scarica era una lista di riquadri tutti uguali. In più ridisegnava **tutta** la lista a ogni percento di avanzamento, con le anteprime che si ricaricavano.

## 1. Il lettore «vignetta»

### L'idea

Una tavola di manga: carta (o notte, se il telefono è in modalità scura), cielo a retino in alto con una piccola luna, periferia a matita in fondo. La copertina è una vignetta, titolo e artista stanno in una **didascalia**, il riquadro dove nei manga parla il narratore.

### Il codice

Nell'HTML è stato aggiunto un solo elemento: il cielo con la luna (la stessa del logo).

```html
<div class="mpf-sky" aria-hidden="true"><svg class="mpf-moon"><use href="#i-logo"/></svg></div>
```

- `aria-hidden="true"`: è solo decorazione, i lettori di schermo la saltano.

Il resto è CSS:

```css
.mpf-sky::before{ … background:var(--tone-i) 0 0/6px 6px; mask-image:linear-gradient(180deg,#000,rgba(0,0,0,.45) 45%,transparent) }
.mpf-sky::after{ … background:var(--city) left bottom/auto 96px repeat-x }
```

- `::before` è il cielo: il retino a puntini sfuma verso il basso grazie alla maschera (`mask-image`), che lo rende pieno in alto e trasparente a metà.
- `::after` è la periferia: lo stesso disegno a matita delle vignette, ripetuto in orizzontale (`repeat-x`).

```css
.mpf-cv{border:2.5px solid var(--ink);box-shadow:7px 7px 0 var(--ink);transform:rotate(-.6deg)}
```

- La copertina ha un bordo a china, un'ombra piena (senza sfocatura, come stampata) e una rotazione di mezzo grado: sembra appoggiata sul foglio, non incollata al millimetro.

```css
#mpf input[type=range]{height:8px;border:1.5px solid var(--ink);background:linear-gradient(90deg,var(--py) var(--p,0%),var(--p1) var(--p,0%))}
```

- La barra di avanzamento è un rettangolo a china. La parte già ascoltata è gialla: `--p` è la percentuale, che il codice aggiorna mentre la canzone va avanti.

Lo sfondo colorato fatto con la copertina (`mBg`) non serve più. La funzione ora controlla se lo sfondo è nascosto, e in quel caso non fa nessun calcolo:

```js
if(!cv||getComputedStyle(bg).display==='none'){bg.style.backgroundImage='none';return;}
```

Anche il testo della canzone ha preso lo stile: la riga cantata in quel momento è evidenziata come con un pennarello giallo. La coda è un foglio con il bordo a china.

## 2. La scheda Scarica

### Un foglio a righe

```css
.dl-note{font:17px/30px var(--serif);
  background:linear-gradient(90deg,transparent 33px,<rosso> 33px,<rosso> 34.5px,transparent 34.5px),
             repeating-linear-gradient(180deg,transparent 0 29px,rgba(var(--ink-rgb),.16) 29px 30px),var(--p1)}
```

- Una riga di testo è alta 30 pixel (`/30px`), e ogni 30 pixel c'è una linea sottile (`repeating-linear-gradient`): il testo cade sempre sulle righe.
- La prima sfumatura disegna il margine rosso verticale, come nei quaderni.
- `background-attachment:local` fa scorrere le righe insieme al testo.

Il pulsante conta le righe mentre scrivi: «Scarica 3 canzoni». C'è anche «Incolla».

### Aggiornare solo quello che cambia

Prima `dlJobs()` riscriveva tutta la lista a ogni messaggio del tablet, cioè a ogni percento. Ora:

```js
const sg=dlSig(j);if(c._s!==sg){c._s=sg;c.className='dlj st-'+j.st;c.innerHTML=dlCard(j);}
else{const bi=c.querySelector('.bar i');if(bi&&j.st==='scarico')bi.style.width=Math.max(3,j.pct||0)+'%'; … }
```

- `dlSig(j)` è una «firma» del download: stato, titolo, errore, nota… ma **non** la percentuale.
- Se la firma è cambiata (per esempio da «Scarico» a «Pronta»), la scheda si riscrive.
- Se è cambiata solo la percentuale, si allunga la barra e basta: niente immagini ricaricate, niente lampeggi.
- Le schede sono legate all'identificativo del download (`data-jid`), quindi restano al loro posto e si spostano solo se cambia l'ordine.

### Il resto

- **Riepilogo:** «2 in corso · 3 pronte · 1 non riuscita», con una barra unica che somma l'avanzamento di tutti i download.
- **Riprova le non riuscite:** rimette in coda tutti gli errori in un colpo.
- **Ascolta:** quando una canzone è pronta, `dlTrack()` la cerca nella libreria. Guarda i brani con il file creato vicino alla fine del download e confronta le parole del titolo (almeno metà in comune). Se la trova, compare «Ascolta».
- **Risultati della ricerca:** anteprime grandi con la durata e il bollino giallo «audio ufficiale» per i canali «- Topic» e i titoli «Official Audio».
- **Anteprime che non arrivano:** se un'immagine di YouTube non carica, al posto dell'icona dell'immagine rotta resta il retino. Lo fa un ascoltatore unico per gli errori delle immagini (`document.addEventListener('error', …, true)`). Il `true` serve perché gli errori delle immagini non «risalgono» la pagina: vanno presi mentre scendono.
- **Numerino sulla scheda Scarica:** dice quante canzoni stanno ancora scaricando, anche mentre sei in Brani.
- **Strumenti raccolti:** copertine, pulizia dei nomi, generi e riconoscimento sono in fondo, sotto «Sistema la libreria».

## 3. Il resto di Musica

- Le copertine mancanti e le playlist automatiche sono riquadri a retino con il disegno a matita, ognuno con una tinta leggera.
- Gli album sono vignette con il bordo a china.
- Nell'elenco degli artisti i nomi erano centrati e quindi storti (`text-align` ereditato dal pulsante): ora sono allineati a sinistra.
- Tutti gli stati «selezionato» (filtri, schede, giorni, rotazione) usano lo stesso giallo con il contorno a china. Il brano in ascolto ha un segno giallo a sinistra.

## Come è stato provato

- Fotografie su telefono e PC, chiaro e scuro: lettore, coda, testo, Brani, Album, Artisti, Playlist, Scarica.
- Un download vero di prova (con il finto yt-dlp): tre canzoni più una che non esiste. Si vedono «In coda», la barra che avanza, «Pronta», l'errore con «Dettagli» e «Riprova quella non riuscita».
- Nessun errore JavaScript nella pagina.

## Cosa si impara

- Uno stile coerente nasce da poche regole ripetute ovunque: bordo a china, ombra piena, giallo per «selezionato».
- Per gli aggiornamenti continui, come una barra di avanzamento, è meglio cambiare solo il pezzo che si muove e non ridisegnare tutto.
