---
data: 2026-12-08
tag: [giri, telefono, grafica]
---
# Giro 13: intestazioni delle sezioni più compatte

## Il problema
Sul telefono ogni sezione si apre con un grande riquadro (data, titolo, motto, riepilogo, pulsanti, numeri). In Ticket era alto 400 pixel, quasi mezzo schermo, prima del primo ticket.

## L'idea
Stesso stile, meno aria: margini interni più stretti, titolo un po' più piccolo, pulsanti più bassi, numeri più compatti e un riepilogo che non supera mai tre righe.

## Il codice
```css
.hero .sum{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
```
- `line-clamp` taglia il testo dopo 3 righe e mette i puntini. Funziona solo insieme a `display:-webkit-box` e `-webkit-box-orient:vertical`: è un vecchio sistema di impaginazione che i browser tengono apposta per questo.

```css
.hero{padding:14px 14px 12px}
.hero h1{font-size:27px;line-height:1.08}
.hero .right .btn{min-height:40px}
```
- I pulsanti restano almeno 40 px: sotto quella misura diventano difficili da toccare.

Tutto è dentro `@media (max-width:699px)`: tablet e computer non cambiano.

## Come è stato provato
Altezze misurate con Playwright a 390 px:
- Ticket: da 400 a 329 px;
- Oggi: da 285 a 245;
- Diary: da 346 a 305;
- Note: da 237 a 203.

## Cosa si impara
Sul telefono ogni pixel in alto conta il doppio: è lo spazio che vedi senza scorrere.
