---
data: 2026-12-08
tag: grafica, rebranding, tema chiaro, tema scuro, icone
---
# Rebranding: da neon a carta, china e giallo

## Il problema

Capri era nero con il neon rosa e verde, nello stile cyberpunk. Nico voleva cambiare tutto e passare all'atmosfera di un manga malinconico. Dal manga di Inio Asano prendiamo l'idea: bianco e nero, retini a puntini, fondali di periferia ripassati a mano e qualche sprazzo di giallo. Il personaggio vero non si può disegnare, perché è protetto. Prendiamo quindi solo lo **stile**, e la mascotte è una creaturina nuova: **Sbaffo**, uno scarabocchio a matita.

## L'idea

1. Tutti i colori diventano **variabili**: una serie per il chiaro (pagina di carta) e una per lo scuro (notte).
2. Il telefono sceglie da solo tra chiaro e scuro, oppure decide Nico dal menu ⋯ → **Tema**.
3. Le schede sono **vignette**: bordo a china, angoli quasi dritti, nessun bagliore.
4. Le icone vengono ridisegnate **a matita** da un programma, e Sbaffo prende il posto di Bit.
5. Il **giallo** compare solo nei punti importanti: tasto principale, voce attiva, luna del logo.

## Il codice, passo passo

### 1. I colori fissi diventano variabili

Il CSS aveva centinaia di colori scritti a mano (`#fff`, `#3dff9a`…). Uno script Python (`/tmp/rb/theme.py`) li ha cambiati tutti in una volta:

```python
if h == '#fff': return 'var(--ink)'
if (r, g, b_) == (0,0,0): return f'rgba(var(--sh),calc({al}*var(--shk)))'
```

- `#fff` era «il testo chiaro»: diventa `var(--ink)`, cioè l'inchiostro. Di notte è color carta, di giorno è quasi nero.
- Le ombre nere semitrasparenti diventano `rgba(var(--sh), alfa × --shk)`. Con `--shk` a 0,4 sulla carta le ombre restano leggere; di notte `--shk` vale 1.
- I bagliori neon (`box-shadow: 0 0 20px colore`) e le sfocature (`backdrop-filter`) sono stati tolti. In più il telefono lavora meno.

### 2. Chiaro, scuro, automatico

```css
:root{ ...colori della carta... }
@media (prefers-color-scheme:dark){:root:not([data-th=l]){ ...colori della notte... }}
:root[data-th=d],.dk{ ...colori della notte... }
```

- Senza scelta vale la prima riga, oppure la seconda se il telefono è in modalità scura.
- Se Nico sceglie dal menu, il sito scrive `data-th="l"` o `data-th="d"` sull'`<html>`, e quella scelta vince.
- La classe `.dk` dà a un solo pezzo i colori della notte. La usa il lettore musicale a schermo intero, che sta meglio scuro anche di giorno. `.dk{color:var(--ink)}` serve perché il colore del testo ereditato dal `body` era già stato calcolato con l'inchiostro scuro.

Un piccolo script in testa alla pagina applica la scelta prima che compaia qualcosa, così non si vede il lampo del tema sbagliato:

```html
<script>try{var t=localStorage.getItem('capri-tema');if(t==='l'||t==='d')document.documentElement.dataset.th=t}catch(e){}</script>
```

### 3. Retini e carta

Un retino è una griglia di puntini. In CSS basta un cerchietto ripetuto:

```css
--tone-i: radial-gradient(var(--tone) 1px, transparent 1.35px);
background: var(--tone-i) 0 0/6px 6px;
```

- Ogni 6 pixel si disegna un punto di 1 pixel.
- Nella vignetta principale una maschera (`mask-image: radial-gradient(...)`) fa sfumare il retino dall'angolo in alto a destra, come un cielo retinato.

La carta è un disegno SVG di «rumore» (`feTurbulence`). `feColorMatrix` lo trasforma in puntini quasi trasparenti; sta in `--paper` ed è lo sfondo del `body`. In fondo a ogni vignetta c'è `--city`, una periferia a matita con pali della luce, fili e palazzine che si ripete in orizzontale.

### 4. Pulsanti come disegnati a mano

```css
.btn{border:1.5px solid var(--ink);border-radius:12px 5px 11px 6px/6px 11px 5px 12px;box-shadow:2px 2px 0 var(--ink)}
.btn:active{transform:translate(2px,2px);box-shadow:0 0 0 var(--ink)}
```

- I quattro angoli hanno raggi diversi, quindi il bordo sembra tracciato a mano.
- L'ombra piena di 2 pixel sparisce quando premi e il pulsante scende di 2 pixel: sembra di schiacciare un foglio.
- Il tasto principale (`.btn.pri`) è giallo (`--py`) con il testo a china.

### 5. Icone a matita (tools/matita.py)

Il programma apre le icone in Chrome. Per ogni linea:

1. chiede al browser 3 punti ogni unità di lunghezza (`getPointAtLength`);
2. sposta un po' ogni punto di lato, con due onde sinusoidali di lunghezza diversa: la linea «trema» come una matita;
3. tiene sempre i punti d'angolo, così le forme restano riconoscibili;
4. allunga un poco le forme chiuse oltre il punto di partenza, perché a mano il giro non si chiude mai perfetto;
5. riunisce i punti con curve morbide (Catmull-Rom trasformato in Bézier).

Le icone piccole hanno una sola passata. Logo e mascotte ne hanno una seconda più leggera, l'effetto «ripassato». Per un'icona nuova la si disegna pulita in un file a parte e la si passa a `tools/matita.py`.

### 6. Colori delle categorie addolciti

Le categorie salvate da Nico hanno ancora i colori neon. Non li cambiamo nel database: li mescoliamo al grigio del tema solo quando li mostriamo.

```js
function cc(c){ ... return `color-mix(in oklab,${c} 58%,var(--gry))`; }
```

Ogni `--c:${…}` e `--u:${…}` nell'HTML generato passa da `cc()`.

### 7. Sbaffo e le frasi

- `sb-art` è un sassolino storto con due occhi diversi, una boccuccia ondulata e le gambette. Sta nel riquadro principale, nella schermata d'accesso e negli stati vuoti.
- Le frasi sotto i titoli (`CPL`) sono nuove e malinconiche, scritte apposta, per esempio «Un giorno alla volta, va bene così.».

## Come è stato provato

- Fotografie con Playwright di tutte le sezioni, in chiaro e in scuro, su telefono (390 px) e computer (1280 px): accesso, Oggi, Ticket, Diary, Note, Libri, Musica, Calendario, menu, finestra del ticket e lettore a schermo intero.
- Nessun errore JavaScript nella pagina.
- Pulizia del CSS (`dead.py`): tolte 114 dichiarazioni sovrascritte e le regole per pezzi che non esistono più (luci di sfondo, grana, Bit).
- Icona dell'app rigenerata. La prima luna sembrava una banana, così l'ho rifatta più tonda e senza tratteggio.

## Cosa si impara

- Se ogni colore passa da una variabile, cambiare tema vuol dire cambiare una riga sola.
- Le ombre trasparenti vanno pesate in modo diverso su carta e di notte: per questo c'è il moltiplicatore `--shk`.
- Le variabili CSS entrano anche nelle icone usate con `<use>`: per questo la luna gialla del logo usa `style="fill:var(--py)"`.

## Aggiunta: l'icona su iPhone

Sull'iPhone l'icona restava quella vecchia. Il motivo è che iOS salva l'icona una volta sola, quando aggiungi il sito alla schermata Home, e dopo non la aggiorna più. In più Safari tiene in memoria il vecchio `apple-touch-icon.png`.

Per questo i link alle icone hanno un segno di versione:

```html
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=luna">
```

- `?v=luna` per il server è lo stesso file, ma per il browser è un indirizzo nuovo: lo scarica di nuovo invece di usare quello in memoria.
- Stesso trucco nel `manifest.webmanifest` per Android.
- Sull'iPhone bisogna comunque togliere l'icona dalla Home e aggiungerla di nuovo da Safari.
