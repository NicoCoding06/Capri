---
data: 2026-12-08
tag: giri, verifica, diario
---
# Giro 18: controlli finali e un'etichetta sbagliata

## Cosa ho controllato
- Il registro degli scatti sulla stessa sessione di prova: i fotogrammi persi sono scesi dal **6,1%** al **2,7%**, e lo scatto più lungo (aprire il lettore grande, 569 ms) non c'è più.
- Tutte le sezioni su telefono e computer: nessun errore nella pagina.
- Computer e schermo del Thor (731×411): i cambi per il telefono non li toccano (pulsante «Filtri» nascosto, filtri tutti visibili).
- Il nuovo indirizzo `/api/perf`: senza accesso risponde 401, senza l'intestazione `X-Capri` 403.

## Il problema trovato
Nel Diary, gli appunti di questa notte avevano etichette strane: `#[giri` e `#interfaccia]`. Avevo scritto le etichette come lista YAML (`tag: [giri, telefono]`), mentre il server si aspetta `tag: giri, telefono` e divideva solo sulle virgole.

## La correzione
1. Le pagine del diario ora usano il formato giusto.
2. Il server accetta anche il formato con le parentesi, così l'errore non può ripetersi:

```js
String(fm.tag || '').replace(/^\s*\[|\]\s*$/g, '').split(',')
```
- `^\s*\[` = una parentesi quadra all'inizio (dopo eventuali spazi); `\]\s*$` = una alla fine. Si tolgono prima di dividere.
- Più avanti `.replace(/^["']|["']$/g, '')` toglie anche le virgolette, nel caso di `["a", "b"]`.

Gli appunti già importati si aggiornano da soli: il server ricorda un'impronta di ogni file e, se il file cambia (e tu non hai modificato l'appunto), lo reimporta.

## Cosa si impara
Un formato «quasi uguale» è il modo più comune di rompere un programma: meglio essere tolleranti in ciò che si legge.
