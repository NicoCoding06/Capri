---
data: 2026-12-08
tag: scarica, notifiche, grafica
---
# Rifiniture della notte: notifica a fine download e Sbaffo negli stati vuoti

## 1. «Download finiti» sul telefono

### Il problema

Incolli venti canzoni, chiudi Capri e non sai quando hanno finito.

### L'idea

Quando la coda dei download si svuota, il tablet manda una notifica push: «🎵 Capri · Download finiti — 18 canzoni pronte, 2 non riuscite». Toccandola si apre Musica.

### Il codice

```js
if (!YT.batchAt) YT.batchAt = now();
```

- In `ytPump()`, quando parte il primo download di un «giro», si segna l'ora d'inizio (`YT.batchAt`).

```js
function ytBatchEnd() {
  if (!YT.batchAt || YT.jobs.some((j) => ['coda', 'cerco', 'scarico', 'converto'].includes(j.st))) return;
  const from = YT.batchAt; YT.batchAt = 0;
  const done = YT.jobs.filter((j) => j.end >= from), ok = done.filter((j) => j.st === 'fatto').length, ko = done.length - ok;
  if (!done.length || now() - from < 45000) return;
  pushAll({ title: '🎵 Capri · Download finiti', body: …, tag: 'capri-yt', url: './#musica' });
}
```

- La funzione parte quando `ytPump()` non trova più niente in coda.
- Se c'è ancora qualcosa in corso, aspetta: non è la fine.
- Conta i download finiti dall'inizio del giro: quanti pronti (`ok`), quanti no (`ko`).
- Se il giro è durato meno di 45 secondi non manda niente: probabilmente stavi guardando la pagina, e una notifica sarebbe solo fastidiosa.
- `tag: 'capri-yt'` fa sì che una notifica nuova sostituisca la vecchia invece di accumularsi.

## 2. Sbaffo anche negli stati vuoti di Musica e Libri

Quando una lista è vuota («Nessun brano trovato», «Nessun libro, per ora», «Ancora nessun ascolto»), ora c'è Sbaffo che dondola sopra il messaggio, come nelle altre sezioni. Quando i libri non si leggono, si guarda intorno (`emptyBot('search')`).

## Come è stato provato

- Server di prova con la soglia abbassata a 1 secondo (`CAPRI_YT_BATCH=1000`, solo per le prove). A fine download nel registro è comparso «🎵 Download finiti: 1 pronte, 0 non riuscite».
- Controllo automatico del codice del server e del sito: nessun errore.
