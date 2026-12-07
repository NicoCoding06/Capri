---
data: 2026-12-07
tag: verifica, telefono, ricerca
---
# Giro extra 1: sul telefono la ricerca è pronta per scrivere

## Come è stato verificato
Due prove sul telefono simulato (CPU ×4):
- **Pomodoro acceso**: con la pagina ferma il processore lavora all'1-2%, anche in altre sezioni. Va bene.
- **Ricerca** (lente in alto): ho aperto la ricerca e scritto «copertine» lettera per lettera, misurando i «compiti lunghi» (oltre 50 ms) con `PerformanceObserver`.

## Cosa è venuto fuori
Nessun compito lungo, ma **zero risultati**: le lettere non finivano da nessuna parte.
Sul telefono il campo di ricerca non riceveva il cursore. Dopo aver toccato la lente bisognava toccare anche il campo: un tocco in più ogni volta.

Il motivo: `openModal` mette il cursore nel campo `autofocus` solo con mouse e tastiera (`pointer:fine`).
Ha senso per i moduli lunghi (sul telefono la tastiera coprirebbe metà modulo), non per la ricerca, dove l'unica cosa da fare è scrivere.

## La correzione

```js
try{$('#fs-q').focus({preventScroll:true});}catch(e){}
```

- La chiamata avviene **subito**, dentro il tocco sulla lente: iPhone apre la tastiera solo se il focus arriva durante un gesto dell'utente (non dopo un `setTimeout`).
- `preventScroll:true` evita che la pagina sotto salti.

## Come è stato provato
Stessa prova: «copertine» trova 2 risultati, nessun compito lungo durante la digitazione.

## Cosa si impara
- Le regole generali («sul telefono niente focus automatico») vanno bene finché non incontrano il caso in cui l'utente vuole proprio quello.
