---
data: 2026-12-08
tag: [giri, server, avvio, rete]
---
# Giro 9: Capri pesa meno quando la apri da fuori casa

## Il problema
Ho misurato l'avvio su un telefono lento simulato: circa 0,7 s fino a Capri pronta, quasi tutto per leggere ed eseguire il sito. Da fuori casa (Tailscale, rete mobile) conta anche quanti byte viaggiano: `index.html` è 755 KB, compresso con brotli livello 5 diventa 210 KB.

## L'idea
Brotli al livello massimo (11) comprime di più ma è lento: sul tablet ci vorrebbero alcuni secondi. Siccome il sito cambia solo con un aggiornamento, basta farlo **una volta per versione** e **in sottofondo**:
1. La prima richiesta riceve subito la versione veloce (livello 5).
2. Nel frattempo il server prepara quella massima e la mette in cache al posto dell'altra.
3. Da lì in poi tutti scaricano 186 KB invece di 210 (−11%).

## Il codice
```js
function zipBest(key, c, raw) { zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, ... } }, (err, z) => {
  const cur = ZC.get(key); if (!err && cur && cur.tag === c.tag && z.length < cur.body.length) cur.body = z; }); }
```
- `zlib.brotliCompress` (senza `Sync`) lavora in un thread a parte: il server intanto risponde ad altre richieste.
- Quando finisce, controlla che in cache ci sia ancora la **stessa versione** (`cur.tag === c.tag`): se nel frattempo è arrivato un aggiornamento, il risultato vecchio si butta.
- L'`ETag` resta lo stesso, perché il contenuto decompresso è identico: il browser continua a ricevere «304, non è cambiato».

Si fa solo per i file sopra i 32 KB e solo per brotli (che il browser usa in HTTPS e su localhost).

## Come è stato provato
Tre richieste di fila: 209 611 byte, poi 186 410, poi 186 410. Il contenuto decompresso è identico a `index.html` (`equals` → true).

## Cosa si impara
Il lavoro lento ma utile si può spostare «fuori dal percorso dell'utente»: chi chiede subito riceve la versione buona, chi arriva dopo quella ottima.
