---
data: 2026-12-08
tag: scarica, grafica, pomodoro
---
# Doppioni avvisati prima di scaricare, didascalie e Pomodoro a china

## 1. «Questa ce l'hai già»

### Il problema

Incollando una lista lunga capita di riscaricare canzoni che sono già sul tablet. Così si riempie la memoria di doppioni.

### L'idea

Mentre scrivi nel foglio a righe, Capri confronta ogni riga con la tua libreria. Sotto il foglio compare un riquadro giallo tratteggiato: «Queste ce le hai già: …», con il pulsante **Togli dalla lista**.

### Il codice

```js
const W=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')
  .replace(/\b(feat|ft|official|audio|video|lyrics?|testo)\b/g,' ').split(/[^a-z0-9]+/).filter(v=>v.length>1);
```

`W` trasforma un testo in un elenco di parole confrontabili:
- tutto minuscolo;
- `normalize('NFD')` più la `replace` successiva tolgono gli accenti: «Città» diventa «citta»;
- via le parole che non contano («feat», «official», «audio»…);
- si spezza su tutto ciò che non è lettera o numero, e si tengono le parole di almeno 2 caratteri.

```js
if(!DL.libW||DL.libW.n!==L.length){DL.libW={n:L.length,l:L.map(t=>({t,w:new Set(W(t.t+' '+t.a))}))};}
const hit=DL.libW.l.find(x=>w.every(v=>x.w.has(v)));
```

- Le parole di ogni brano (titolo e artista) si preparano **una volta sola** e si ricordano in `DL.libW`. Si rifanno solo se cambia il numero dei brani.
- Una riga è un doppione se **tutte** le sue parole (almeno 2) stanno nelle parole di un brano. «Anna - 30°C» trova «30°C · Anna».
- I link (`https://…`) non si controllano.
- Il controllo parte 250 millisecondi dopo che smetti di scrivere (`setTimeout`), non a ogni tasto.

«Togli dalla lista» cancella quelle righe dal foglio, e il pulsante torna a contare: «Scarica la canzone».

## 2. La frase in una didascalia

La frase malinconica sotto il titolo di ogni sezione ora sta in un riquadro con il bordo a china e l'ombra piena. È la **didascalia** dei manga, dove il narratore commenta la scena.

```css
.cp-line{display:inline-block;padding:5px 11px;background:var(--p1);border:1.5px solid var(--ink);box-shadow:2px 2px 0 var(--ink)}
```

`inline-block` fa sì che il riquadro sia largo quanto la frase, non quanto tutta la vignetta.

## 3. Pomodoro a china

- **Anello:** giallo quando lavori, verde e azzurro spenti nelle pause; tacche a inchiostro.
- **Etichetta della fase:** un timbro in corsivo con le grazie.
- **Pulsante:** stesso stile dei pulsanti principali (bordo a china, ombra che sparisce al tocco).

## Come è stato provato

- Nel foglio ho scritto tre righe, due delle quali già in libreria. È comparso l'avviso giusto; «Togli dalla lista» ha lasciato solo la riga nuova e il pulsante è passato a «Scarica la canzone».
- Fotografie di Oggi e Ticket, chiaro e scuro, telefono e PC. Nessun errore.

## Cosa si impara

Per confronti ripetuti su tante cose, conviene preparare i dati una volta, qui le parole di ogni brano, e riusarli. Rifarli a ogni tasto premuto renderebbe la pagina lenta con una libreria grande.

## Aggiunta: statistiche della musica e lettore piccolo

- **Statistiche della musica:** il riquadro «Il tuo anno in musica» era una sfumatura rosa-viola. Ora è una tavola gialla a retino con il bordo a china. Le barre dei giorni e dei generi sono gialle e contornate. I numeri grandi sono in tondo con le grazie.
- **Nome del genere:** il genere preferito era scritto nel suo colore pieno (un azzurro acceso). Ora passa da `cc()` come gli altri colori, così si accorda alla carta e alla notte.
- **Lettore piccolo sul computer:** c'era una seconda barra di avanzamento sottile in cima, inutile perché lì c'è già quella grande. Sul computer ora resta solo quella grande. Sul telefono la barretta gialla in cima resta, perché è l'unica.
