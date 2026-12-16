---
data: 2026-12-16
tag: menu, grafica, fluidità, musica
---

# Il Menu iniziale, più giallo e sezioni che si aprono prima

## Il problema

Nico ha chiesto tre cose:
- un sito meno dispersivo, con un menu all'apertura che chiede dove andare, «più feeling da app»;
- layout meno bianco e nero, con sprazzi di giallo;
- di nuovo più fluidità, con la musica che si carica in fretta.

## Il Menu (sezione `#home`)

```js
if(!hh||hh==='capri'||hh==='menu')v='home'; // all'apertura il Menu chiede dove andare
```

Senza nulla dopo `#` nell'indirizzo, Capri apre il Menu: data, saluto, «Dove andiamo?», una barra di ricerca e un riquadro grande per sezione. Anche l'app installata parte da lì (`"start_url": "./#home"` nel manifest).

Ogni riquadro mostra quello che serve sapere prima di entrare:
- **Ticket:** quanti sono aperti e quanti scaduti, con il pallino rosso;
- **Calendario:** il prossimo appuntamento;
- **Libri:** il libro in lettura;
- **Musica:** il brano in riproduzione;
- **Fitness:** la scheda di oggi e la settimana.

```js
add('#ticket','ticket','Ticket',…,{badge:late||'',bad:!!late,hot:late>0});
```

Un riquadro con qualcosa di urgente (`hot`) diventa tutto giallo: ticket scaduti, oppure un appuntamento entro un'ora.

```js
function emit(coll){ … if(S.view==='home'&&typeof homeSoon==='function')homeSoon(); … }
```

Se cambia un dato mentre il Menu è aperto, si ridisegna dopo 250 ms (`homeSoon`), una volta sola anche per tanti cambiamenti di fila.

Per tornare al Menu:
- tocchi la luna in alto (`.brand` ora porta a `#home`);
- tocchi il primo pulsante della barra, «Menu»;
- su PC premi `0`.

Il tasto «indietro» del telefono funziona come in un'app: dal Menu entri in una sezione, «indietro» ti riporta al Menu.

## Il giallo

Non ho trovato un codice «ufficiale» del giallo di Punpun: le ricerche portano solo a raccolte di copertine a fondo giallo. Ho scelto un giallo limone più vivo del giallo oro di prima:

```css
--py:#f6d21b   /* chiaro (prima #f0c229) */
--py:#f1cc2a   /* scuro (prima #e9be3a) */
```

E l'ho portato in più punti:
- un tratto di evidenziatore sotto il titolo di ogni sezione;
- il cerchio delle icone nelle schede;
- il pulsante della sezione attiva nella barra;
- la selezione del testo (`::selection`);
- il sole giallo nell'intestazione del Menu e i cerchi delle icone dei riquadri.

Su PC la barra in alto ha un pulsante in più: sotto i 1440 px l'indicatore «Sincronizzato» resta solo come pallino, e sotto i 1180 px i pulsanti sono più stretti. Così niente si sovrappone, nemmeno a 1024 px.

## Fluidità

Ho misurato con il processore rallentato 4 volte, come su un telefono economico, e con il profilatore del browser.

**Fitness:** ogni quadretto del registro chiamava `toLocaleDateString`, 84 volte, e ogni chiamata crea un oggetto di formattazione nuovo. Ora usa `DAYF.format(x)`, un formattatore già pronto.

**Diary:** a ogni ingresso convertiva di nuovo in HTML le anteprime di tutte le pagine, con tabelle e diagrammi dei manuali.

```js
const MD_MEMO=new Map();
function md(t){t=String(t||'');const k=MD_MEMO.get(t);if(k!==undefined)return k; … }
```

`md` è una funzione pura (stesso testo, stesso HTML), quindi ricordo gli ultimi 400 risultati.

**Note:** `rtOk` rileggeva la formattazione di ogni nota con `DOMParser` a ogni disegno. Ora il risultato è in `RT_OK`, con il testo come chiave.

**Sezioni preparate in anticipo:**

```js
function warmViews(){ … idle(dl=>{ … LAZY[v].f(); … },3000); … }
```

Le sezioni nascoste (Oggi, Ticket, Note, Diary) si segnavano «da rifare» e si ridisegnavano solo entrandoci, cioè proprio quando aspetti. Ora, quando il telefono è libero (`requestIdleCallback`, su Safari un piccolo ritardo), le preparo una alla volta e le segno pronte.
Chiamo la funzione vera (`LAZY[v].f`), non quella «rimandata», e lascio `S.view` com'è: così una sezione nascosta non mostra suggerimenti a schermo.
Note e Diary non scadono più dopo un minuto: si ridisegnano solo se cambia qualcosa o il giorno. Oggi sì, perché ha orari e saluti.

**Animazione d'ingresso:** entrando in una sezione, tutte le schede facevano l'animazione «in cascata», anche le centinaia fuori dallo schermo. Ora la fanno solo le prime 8, quelle che si vedono (`:nth-child(-n+8)`). Togliere questa animazione ha dimezzato il tempo d'ingresso nel Diary.

**Avvio con rete lenta:** il service worker apriva sempre la versione scaricata dalla rete, aspettando anche molto.

```js
var t = setTimeout(function () { saved().then(function (m) { if (m) fin(m); }); }, r.mode === 'navigate' ? 2500 : 4000);
```

Ora, se la rete non risponde entro 2,5 secondi e c'è una copia salvata, apre quella. Il download continua (`e.waitUntil`) e aggiorna la copia per la volta dopo.

**Musica:** la libreria (un JSON con tutti i brani) passava dal tablet senza compressione: 827 KB nel server di prova. Ora `proxyMusic` la comprime al volo (brotli veloce o gzip), solo lei e solo se il browser lo accetta: è il primo passo che decide quanto ci mette Musica ad aprirsi da fuori casa.

## Come è stato provato

- **Menu:**
  - su telefono (390 px), telefono piccolo (320 px) e PC scuro, si apre all'avvio con 8 riquadri;
  - un tocco porta nella sezione, la luna riporta al Menu, «indietro» torna alla sezione;
  - la barra in basso non sfora (370/370 e 300/300 px), quella in alto a 1024, 1280 e 1600 px non si sovrappone.
- **Tempi di ingresso nelle sezioni**, mediana di 4 prove a CPU 4x, prima e dopo:
  - Musica da 159 a 119 ms, Fitness da 97 a 81, Ticket da 94 a 83, Diary da 87 a 79, Note da 107 a 99;
  - Oggi oscilla, perché ora carica anche il riquadro del tablet.
- **Profilo:** all'ingresso il JavaScript quasi sparisce. Il tempo che resta è l'impaginazione del browser.
- **Giro di tutte le sezioni** su telefono e PC: nessun errore.

## Cosa si impara

- Prima di ottimizzare bisogna misurare. Il colpevole era dove non me l'aspettavo: 84 formattatori di date e centinaia di animazioni fuori dallo schermo.
- Una funzione pura si può ricordare (memoizzare) senza rischi. Una funzione che dipende dallo stato, come quelle delle sezioni, va chiamata con lo stato vero.
