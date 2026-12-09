---
data: 2026-12-09
tag: grafica, pc sveglio
---
# La luna del logo gira di nuovo quando il PC resta sveglio

## Il problema
Quando Capri tiene sveglio il computer (Wake Lock, «Schermo sempre acceso»), il logo in alto girava piano su se stesso: era il segnale che il PC non sarebbe andato in standby. Stanotte l'avevo cambiato in un leggero dondolio di pochi gradi, perché una luna che gira mi sembrava strana. Il dondolio però si notava appena, e Nico ha pensato che l'icona fosse sparita.

## La correzione
Torna la rotazione lenta, come prima del cambio di tema:

```css
body.awake .brand svg{animation:spinlogo 14s linear infinite!important;transform-origin:50% 50%}
```

- `body.awake` è la classe che `paintWake()` mette quando il Wake Lock (o il video muto, senza https) è attivo davvero.
- `spinlogo` fa un giro completo in 14 secondi, a velocità costante (`linear`), all'infinito.
- `transform-origin:50% 50%` fa girare la luna attorno al suo centro.
- Passando il mouse sul logo compare ancora «Capri sta tenendo sveglio il computer».

## Come è stato provato
Con Playwright sul computer: dopo l'accesso il body ha la classe `awake` e il logo ha l'animazione `spinlogo` da 14 secondi.

## Cosa si impara
Un segnale di stato deve vedersi a colpo d'occhio. Se lo rendi troppo discreto, chi lo usava pensa che la funzione non ci sia più.
