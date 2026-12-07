---
data: 2026-12-07
tag: verifica, server, messaggi
---
# Ciclo di verifica 5: errori di rete scritti in italiano

## Come è stato verificato
Schermate delle sezioni principali in formato computer (1440×900): Oggi, Ticket, Musica, Libri.

## Cosa è venuto fuori
La card del meteo, con il tablet senza internet, diceva: «Meteo non raggiungibile: **fetch failed**».
«fetch failed» è il messaggio interno di Node.js: per chi usa Capri non vuol dire niente e non dice cosa fare.

## La correzione
Nel server c'è una piccola funzione che traduce gli errori di rete più comuni:

```js
function netMsg(e) {
  const m = String((e && (e.cause && e.cause.code)) || (e && e.name) || '') + ' ' + String((e && e.message) || '');
  if (/TimeoutError|AbortError|timed? ?out/i.test(m)) return 'il servizio ci mette troppo a rispondere, riprova tra poco';
  if (/fetch failed|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH/i.test(m)) return 'il tablet non riesce a raggiungere internet (o il servizio è fermo)';
  return (e && e.message) || 'errore sconosciuto';
}
```

- Quando `fetch` fallisce, Node mette la causa vera in `e.cause.code`:
  - `ENOTFOUND`: nome del sito non trovato;
  - `ECONNREFUSED`: collegamento rifiutato;
  - …
- `TimeoutError` è l'errore di `AbortSignal.timeout(…)`: il servizio non ha risposto in tempo.
- Tutto il resto passa com'è: un messaggio già chiaro (per esempio «brano non trovato») non va nascosto.

La usano il meteo, la ricerca della città e i testi delle canzoni.
Ora la card dice: «Meteo non raggiungibile: il tablet non riesce a raggiungere internet (o il servizio è fermo)».

## Cosa si impara
- Un messaggio d'errore serve a chi lo legge: deve dire cosa è successo e, se possibile, cosa fare.
- Gli errori tecnici hanno una causa precisa (`e.cause.code`): basta guardarla per tradurli bene.
