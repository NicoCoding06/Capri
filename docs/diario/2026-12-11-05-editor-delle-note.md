---
data: 2026-12-11
tag: note, editor, sicurezza
---

# Un editor semplice per le note

## Il problema

Le note erano solo testo: niente grassetto, niente colori, niente titoli più grandi. Nico voleva un editor molto semplice con colore, grassetto e grandezza del carattere.

## L'idea

Il testo delle note (`body`) lo leggono in tanti:
- la ricerca e la pagina Oggi;
- «Copia testo» e «Crea un ticket»;
- le notifiche;
- il server e gli script dell'iPhone.

Se ci mettessimo dentro l'HTML, tutti vedrebbero `<b>` e `<span>`. Per questo `body` resta testo semplice, e la versione formattata va in un campo nuovo, `rt`.

Il campo di scrittura diventa un `div` modificabile (`contenteditable`) con sopra una barra su due righe:
- prima riga: **G** per il grassetto e quattro «A» per le grandezze (piccolo, normale, grande, molto grande);
- seconda riga: sette pallini di colore.

## Il codice passo passo

### I colori sono nomi, non tinte

```js
const RT_C={n:'#a00000',r:'#a00001',a:'#a00002',g:'#a00003',v:'#a00004',b:'#a00005',p:'#a00006'};
```

Per colorare uso `document.execCommand('foreColor')`, il comando del browser che colora il testo selezionato. Scrive `<font color="…">`. Gli do dei colori «finti», `#a00001`, `#a00002`…, che servono solo da segnaposto.

Nel CSS ogni segnaposto prende la tinta del tema:

```css
.rt .rc-r,.rt font[color="#a00001"]{color:var(--pr4)}
```

Così il rosso è il rosso delle priorità, più chiaro nel tema scuro. Blu e viola hanno due variabili nuove, `--rtb` e `--rtv`, con una tinta per il chiaro e una per lo scuro.
`n` è «colore normale»: serve a togliere il colore da un pezzo di testo.

### Le grandezze

```css
.rt .rs-3,.rt font[size="4"],.rt font[size="5"]{font-size:calc(var(--nb,16px)*1.3)}
```

`execCommand('fontSize')` scrive `<font size="5">`. Io lo traduco in «1,3 volte la grandezza base della nota» (`--nb`).
`--nb` vale 16 px nell'editor e 14 px nella scheda. Così il testo grande resta proporzionato anche nella scheda più piccola.

### rtClean: solo quello che serve, niente di pericoloso

```js
const doc=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');
```

`DOMParser` legge l'HTML senza eseguirlo e senza caricare immagini. Poi `walk` lo riscrive da zero:
- **Testo:** passa da `esc()`, quindi `<` diventa `&lt;`.
- **Elementi pericolosi o inutili** (`SCRIPT`, `IMG`, `IFRAME`, `STYLE`…): vengono buttati con tutto il contenuto.
- **Grassetto:** `B`, `STRONG` o `font-weight:bold` diventano `<b>`.
- **Colore:** `<font color>`, `style="color:…"` o la classe `rc-x` diventano una sola classe con nome, `rc-r`.
- **Grandezza:** `<font size>`, `font-size` in px o em, o la classe `rs-n` diventano una classe `rs-1`, `rs-3` o `rs-4`.
- **Righe:** `DIV`, `P` e i titoli diventano `<div>`.
- **Tutto il resto** (link, attributi, `onclick`, stili): sparisce. Resta solo il testo che contiene.

Il risultato contiene soltanto `<b>`, `<br>`, `<div>` e `<span class="…">` con classi della lista. È l'unico HTML che finisce sullo schermo: lo ripulisco quando salvo e di nuovo ogni volta che disegno la nota. Un `rt` scritto da altri, per esempio via API, non può far partire niente.

### Testo e formattazione devono dire la stessa cosa

```js
const rtOk=n=>!!(n&&n.rt&&n.kind!=='lista'&&rtPlain(rtClean(n.rt)).replace(/\s/g,'')===String(n.body||'').replace(/\s/g,''));
```

Se qualcuno cambia `body` da un'altra parte, per esempio l'iPhone o il server, `rt` resta quello vecchio. `rtOk` confronta i due testi senza spazi: se non coincidono vince `body`, e la nota si vede in testo semplice ma aggiornata.

### Leggere quello che hai scritto

```js
d.body=ed.innerText.replace(/​/g,'').replace(/\n+$/,'');
const h=rtClean(ed.innerHTML);if(/<(b|span)[ >]/.test(h))d.rt=h;else delete d.rt;
```

- `innerText` dà il testo con gli a capo giusti, e va in `body`.
- La versione ripulita va in `rt` solo se c'è davvero della formattazione. Una nota senza grassetto e senza colori resta com'era, senza `rt`.

### La barra non deve rubare la selezione

```js
['pointerdown','mousedown'].forEach(ev=>bar.addEventListener(ev,e=>e.preventDefault()));
```

Toccando un pulsante, il browser toglierebbe il fuoco dal testo e perderebbe la selezione. `preventDefault` sul tocco lo impedisce.
Per sicurezza ricordo anche l'ultima selezione (`selectionchange` → `rng`) e la rimetto prima del comando. Il pulsante **G** si accende quando il cursore è su testo in grassetto (`queryCommandState('bold')`).

### Incollare

```js
ed.addEventListener('paste',e=>{… e.preventDefault();document.execCommand('insertText',false,t);});
```

Da un sito o da un'altra app arriva solo il testo semplice: niente immagini, link o colori strani dentro la nota.

## Come è stato provato

Con Playwright sul server di prova, su telefono in chiaro e su PC in scuro:
- **Editor:** ho scritto tre righe, ho messo «Promemoria» molto grande, «importante» in grassetto rosso, «latte» piccolo e verde, «mamma» in blu, e ho incollato del testo.
  - Sul tablet `body` è testo semplice con gli a capo e `rt` ha solo le classi previste.
  - La scheda e la nota riaperta mostrano la stessa formattazione.
  - L'HTML incollato con `<img onerror>` è arrivato come testo semplice.
- **Codice pericoloso:** ho salvato via API una nota con `<script>`, `<img onerror>`, `onclick`, un link `javascript:` e uno sfondo esterno. La scheda mostra solo `<b>ok</b> <span class="rc-r">t</span>` e nessun `alert` parte.
- **Testo cambiato da fuori:** con `body` cambiato e `rt` vecchio, la scheda mostra il testo nuovo.
- **Lista e ritorno:** da testo a lista le tre righe diventano tre elementi e la barra sparisce; tornando a testo le righe ricompaiono.
- **Prove vecchie:** salvataggio automatico, bozza e note doppie passano tutte.

## Cosa si impara

Quando un dato lo leggono in tanti, è meglio aggiungere un campo nuovo che cambiare il formato di quello vecchio: tutto il resto continua a funzionare senza toccarlo.

L'HTML scritto dall'utente non si mette mai sullo schermo così com'è. Si legge con `DOMParser`, che non esegue niente, e si riscrive da zero tenendo solo pochi elementi conosciuti.
