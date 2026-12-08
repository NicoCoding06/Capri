---
data: 2026-12-09
tag: grafica
---
# La luna del logo dondola invece di girare

## Il problema
Con «Schermo sempre acceso» attivo, il logo in alto girava su se stesso (un'animazione rimasta dal vecchio tema, quando il logo era un cerchio). Una luna che fa la ruota sembra una banana che rotola: in una foto del computer era capovolta.

## L'idea
Far dondolare la luna piano, come appesa a un filo: avanti e indietro di pochi gradi. Ricorda che lo schermo resta acceso senza disturbare.

## Il codice
```css
body.awake .brand svg{animation:moonSway 5s ease-in-out infinite!important;transform-origin:50% 60%}
@keyframes moonSway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
```

- `body.awake` è la classe che il sito mette quando lo schermo deve restare acceso.
- `moonSway` va da -7 gradi a +7 e torna indietro, in 5 secondi, con partenza e arrivo morbidi (`ease-in-out`).
- `transform-origin:50% 60%` fa ruotare la luna attorno a un punto poco sotto il centro, come un pendolo.
- L'animazione vecchia `spinlogo` resta, perché la usano ancora la rotellina «trascina per aggiornare» e l'anello di caricamento del lettore.

## Come è stato provato
Ricostruito il sito e controllato che `spinlogo` esista ancora una volta sola (serve agli altri due punti).

## Cosa si impara
Prima di cancellare un'animazione, cerca chi altro la usa: un nome di `@keyframes` può servire in più posti.
