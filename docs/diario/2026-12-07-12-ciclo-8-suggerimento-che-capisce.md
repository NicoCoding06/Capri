---
data: 2026-12-07
tag: verifica, ticket, gesti
---
# Ciclo di verifica 8: il suggerimento sparisce quando hai già capito

## Come è stato verificato
Gesti veri sul telefono simulato: con `Input.synthesizeScrollGesture` (dito che scorre di lato) su un ticket, e poi la vista a colonne.
- Scorrere a destra completa il ticket e mostra «✓ completato · Annulla».
- Le colonne si vedono bene.

## Cosa è venuto fuori
Il suggerimento «💡 Scorri un ticket a destra per completarlo…» restava sullo schermo **anche dopo** che il gesto era stato appena fatto,
impilato sopra l'avviso «completato · Annulla». Spiegare una cosa a chi l'ha appena fatta è inutile, e copre un pulsante importante (Annulla).

## La correzione

```js
function hintDone(k){try{localStorage.setItem('capri-hint-'+k,'1');}catch(e){}
  const t=HINTS[k];if(t&&t.isConnected){t.classList.add('out');setTimeout(()=>t.remove(),260);}}
```

- `HINTS` ricorda l'elemento di ogni suggerimento mostrato, così si può togliere dopo.
- `hintDone` lo segna come visto per sempre e lo fa sparire con la stessa animazione di uscita degli altri avvisi (classe `out`).
- In `swipeRows`, quando il gesto supera la soglia e l'azione parte: `hintDone('tkswipe')`.
- Se il gesto arriva prima che il suggerimento compaia (entro 0,9 s), il timer trova il suggerimento già «visto» e non lo mostra.

## Come è stato provato
Azzerato il suggerimento, aperti i Ticket:
- dopo 1,5 s il suggerimento c'è;
- subito dopo il gesto resta solo «✓ #12 completato · Annulla».

## Cosa si impara
- Un buon suggerimento sa quando tacere: appena l'utente mostra di aver capito, si toglie.
