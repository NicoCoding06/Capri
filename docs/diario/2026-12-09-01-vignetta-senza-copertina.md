---
data: 2026-12-09
tag: musica, grafica
---
# Brani senza copertina: una vignetta al posto della nota grigia

## Il problema
Nel lettore grande, un brano senza copertina mostrava un quadrato a retino con una nota grigia nel mezzo: vuoto e un po' triste nel senso sbagliato. Anche il pannello dei testi, quando non trovava niente, mostrava solo una riga di testo minuscola (a volte con la prima lettera minuscola).

## L'idea
Disegnare una «copertina» come una vignetta del quaderno: una didascalia con titolo e artista in alto a sinistra, la luna gialla a matita e la periferia in fondo. Così ogni brano ha la sua immagine, anche senza copertina vera. Per i testi: Sbaffo, una frase chiara e il pulsante «Riprova».

## Il codice, passo passo
Una funzione crea la vignetta:

```js
const cvPanel=t=>`<span class="cv-pan"><span class="cv-cap"><b>${esc(t.t||'')}</b><i>${esc(t.a||'')}</i></span><svg class="cv-moon" aria-hidden="true"><use href="#i-logo"/></svg></span>`;
```

- `t` è il brano: `t.t` il titolo, `t.a` l'artista.
- `esc(...)` rende sicuro il testo (niente HTML dentro i titoli).
- `cv-cap` è la didascalia; `cv-moon` riusa il disegno del logo (`#i-logo`), senza copiarlo.

Quando cambia brano, il lettore grande usa la vignetta e il mini lettore tiene la nota:

```js
cv.innerHTML=c==='#mpf-cv'?cvPanel(t):ico('music');
```

Se poi arriva la copertina vera, il codice che già c'era (`cvPump`) svuota il riquadro e ci mette l'immagine: la vignetta sparisce da sola.

Nel CSS la periferia è la stessa variabile `--city` usata nelle intestazioni, ripetuta in orizzontale in fondo:

```css
.mpf-cv .cv-pan{position:absolute;inset:0;background:var(--city) 50% 100%/auto 32% repeat-x}
```

E siccome nella vignetta c'è già una luna, quella piccola sopra il lettore si nasconde:

```css
#mpf:has(#mpf-cv:not([hidden]) .cv-pan) .mpf-moon{display:none}
```

`:has(...)` vuol dire «se dentro c'è…»: se il riquadro della copertina è visibile e contiene la vignetta, la luna piccola non serve.

Per i testi, una funzione sola per tutti i messaggi:

```js
function lyMsg(x,re){x=String(x||'');return `<div class="ly-msg">${emptyBot()}<p>${esc(x.charAt(0).toUpperCase()+x.slice(1))}</p>${re?'<button class="btn sm" id="ly-re" type="button">Riprova</button>':''}</div>`;}
```

- `emptyBot()` disegna Sbaffo.
- `x.charAt(0).toUpperCase()+x.slice(1)` mette la maiuscola alla prima lettera (alcuni errori arrivano tutti minuscoli).
- `re` dice se mostrare «Riprova».

## Come è stato provato
Foto del lettore su telefono (chiaro e scuro) e computer con un brano senza copertina, e del pannello testi con il servizio spento: vignetta, luna e didascalia al loro posto; Sbaffo e «Riprova» nei testi. Nessun errore nella pagina.

## Cosa si impara
Un «caso vuoto» è comunque una schermata che si vede spesso: vale la pena disegnarlo bene, riusando i pezzi grafici che ci sono già.
