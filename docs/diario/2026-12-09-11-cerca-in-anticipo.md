---
data: 2026-12-09
tag: scarica, server
---
# Scarica: la prossima canzone si cerca mentre scarica quella di adesso

## Il problema
Quando scarichi un elenco, ogni canzone passa da due fasi: «Cerco…» (yt-dlp cerca su YouTube e sceglie l'audio ufficiale) e «Scarico». La ricerca dura qualche secondo e prima si faceva solo quando arrivava il turno di quella canzone. Con venti canzoni, sono minuti di attesa in più.

## L'idea
Mentre il tablet scarica la canzone 1, cerca già la canzone 2. Quando tocca alla 2, il risultato è pronto e si parte subito col download. Una sola ricerca in anticipo, per non caricare troppo il tablet né YouTube.

## Il codice, passo passo
```js
function ytPrefetch() {
  if (!YT.pre) YT.pre = new Map();
  for (const [jid, x] of YT.pre) if (!YT.jobs.some((j) => j.jid === jid && j.st === 'coda')) YT.pre.delete(jid);
  if ([...YT.pre.values()].some((x) => x.run)) return;
  const next = YT.jobs.find((j) => j.st === 'coda' && !j.id && !YT.pre.has(j.jid)); if (!next) return;
  const x = { run: true }; x.p = ytSearch(next.q).finally(() => { x.run = false; }); x.p.catch(() => {}); YT.pre.set(next.jid, x);
}
```

- `YT.pre` è una mappa: codice del download → ricerca già partita.
- La prima riga dopo la creazione fa pulizia: se un download non è più in coda (tolto, oppure già partito), la sua ricerca anticipata si butta.
- Se c'è già una ricerca in corso, non ne parte un'altra.
- `next` è il primo download in coda che non ha ancora un video scelto (`!j.id`) e non è già stato cercato.
- `x.p` è la promessa della ricerca. `x.p.catch(() => {})` evita l'avviso «errore non gestito» se la ricerca fallisce: in quel caso si cercherà di nuovo al momento giusto.

La mappa sta fuori dai download (`YT.pre`), non dentro: i download vengono mandati al sito e salvati, e una promessa o un elenco di risultati non c'entrano lì.

Quando arriva il turno della canzone:

```js
const pre = YT.pre && YT.pre.get(job.jid); if (pre) YT.pre.delete(job.jid);
const found = (pre && (await pre.p.catch(() => null))) || await ytSearch(job.q);
```

Se la ricerca anticipata c'è, si aspetta il suo risultato (di solito è già finita). Se è fallita o non c'è, si cerca come prima.

`ytPrefetch()` parte appena un download passa a «Scarico».

## Come è stato provato
Con il finto yt-dlp, che scrive in un file ogni comando ricevuto: con quattro canzoni in coda, la ricerca della seconda parte prima del download della prima. Tutte e quattro arrivano a «fatto».

## Cosa si impara
Due lavori che non dipendono l'uno dall'altro (scaricare la canzone 1 e cercare la canzone 2) si possono sovrapporre. Basta tenere un limite, qui una sola ricerca in anticipo, per non esagerare.
