---
data: 2026-12-07
tag: verifica, interfaccia, orizzontale, thor
---
# Ciclo di verifica 6: l'assistente sta tutto nello schermo anche in orizzontale

## Come è stato verificato
Schermate su schermi «difficili», controllando anche che niente sfori di lato (`scrollWidth > innerWidth`):
- telefono piccolo 360×740;
- telefono in orizzontale 844×390;
- schermo di sopra dell'AYN Thor 731×411.

## Cosa è venuto fuori
Sul telefono piccolo tutto a posto. In orizzontale, invece, la pagina dell'assistente metteva tutto in colonna:
orologio, mascotte, saluto, schede, suggerimenti, barra per scrivere.
Con 390 pixel di altezza si vedevano solo l'orologio, la mascotte e la barra: il saluto e le schede restavano sotto, da scorrere.

## La correzione
Solo quando lo schermo è orizzontale e basso, la pagina diventa una griglia a due colonne: a sinistra la mascotte, a destra la conversazione.

```css
@media (orientation:landscape) and (max-height:500px){
  .mc{display:grid;grid-template-columns:minmax(180px,34%) minmax(0,1fr);
    grid-template-areas:"clock chat" "stage chat" "stage cards" "status chips" "foot dock"; ...}
```

- `grid-template-areas` disegna la pagina come una piccola mappa: ogni parola è una zona, e ogni riga tra virgolette è una riga della griglia.
- Ogni pezzo dice in che zona va: `.mc-chat{grid-area:chat}`, `.mc-dock{grid-area:dock}`…
  L'HTML non cambia: è il CSS a spostare i pezzi.
- `minmax(0,1fr)` permette alla colonna di destra di restringersi; senza, un suggerimento lungo allargherebbe la pagina oltre lo schermo.
- La barra per scrivere perde `position:sticky`: nella griglia ha già il suo posto in basso a destra.

## Come è stato provato
Stesse schermate prima e dopo. Ora su 844×390 e 731×411 si vedono insieme, senza scorrere, orologio, mascotte, saluto, scheda del ticket, suggerimenti e microfono.

## Cosa si impara
- `grid-template-areas` è il modo più leggibile per cambiare disposizione in base allo schermo.
- Provare solo il telefono in verticale nasconde metà dei problemi: in orizzontale lo spazio che manca è l'altezza.
