---
data: 2026-12-08
tag: [giri, telefono, ticket, interfaccia]
---
# Giro 2: i filtri dei ticket dietro un pulsante «Filtri»

## Il problema
Sul telefono, prima del primo ticket c'erano sei righe di comandi: Elenco/Colonne, Attivi/Completati/Tutti, ricerca, categoria, urgenza, ordine. Circa 260 pixel di schermo prima di vedere qualcosa di utile.

## L'idea
Restano visibili solo le cose che usi sempre: stato (Attivi/Completati/Tutti) e ricerca. Il resto va dietro un pulsante «Filtri» con un numero: quanti filtri sono diversi dal normale. Così non dimentichi mai un filtro attivo.

## Il codice
```js
function filtFold(box,hide,active){...
  hide.forEach(s=>{const e=box.querySelector(s);if(e)e.classList.add('f-x');});
```
- `box` è la barra dei filtri, `hide` l'elenco dei comandi da nascondere: ricevono la classe `f-x`.
- `active` è una funzione che conta i filtri attivi: per i ticket, categoria scelta, urgenza, ordine diverso da «Per scadenza», vista a colonne.

```js
const upd=()=>{const n=active();b.querySelector('i').textContent=n?String(n):'';b.classList.toggle('on',n>0);};
```
- Il numero va nel pallino `<i>` del pulsante; se è zero il pallino sparisce (`i:empty{display:none}`).

```css
.filters.fold:not(.open) .f-x{display:none!important}
.filters.fold .f-x{order:5}
```
- Chiusa, la barra nasconde i comandi `f-x`. Aperta, `order:5` li mette tutti dopo ricerca e pulsante, su righe nuove.
- Tutto è dentro `@media (max-width:699px)`: al computer non cambia niente.

In più, i suggerimenti («💡 Scorri un ticket…») spariscono quando cambi sezione: prima restavano sopra il Diary.

## Come è stato provato
Playwright a 390 px: chiusa mostra due righe, aperta mostra i comandi in ordine; scegliendo «Critica» il pulsante diventa «Filtri 1».

## Cosa si impara
`order` in un contenitore flex cambia l'ordine visivo senza toccare l'HTML: comodo per adattare la stessa pagina a schermi diversi.
