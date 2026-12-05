---
data: 2026-12-05
tag: github-actions, yaml, debug
---
# Perché arrivavano le email «Run failed» e come le ho fermate

## In breve
GitHub ti mandava un'email ogni ora perché un lavoro automatico (il «workflow» delle notifiche) falliva ogni ora. Falliva per un controllo rimasto indietro dopo che avevamo tolto le Abitudini. Ho sistemato il controllo e, visto che ormai le notifiche le manda il tablet, ho tolto l'avvio orario da GitHub.

## Cos'è un workflow di GitHub Actions
- È un file YAML nella cartella `.github/workflows/` del repository.
- Dice a GitHub: «quando succede X, accendi un computer virtuale ed esegui questi comandi».
- La parte `on:` dice QUANDO parte. Può essere:
  - `push`: quando carichi una modifica;
  - `schedule` con `cron`: a orari fissi (come la sveglia);
  - `workflow_dispatch`: solo quando premi il pulsante «Run workflow».
- Se un comando finisce con un errore, il lavoro è «failed» e GitHub avvisa il proprietario per email.

## Come ho trovato il problema, passo passo
1. Ho aperto la lista delle esecuzioni con il comando `gh run list --workflow notify.yml`: erano tutte rosse, una all'ora.
2. Ho letto il registro di una esecuzione con `gh run view <numero> --log-failed`. L'ultima riga diceva: `Error: notifica abitudini non valida`.
3. Ho cercato quella frase nel codice: sta in `.github/scripts/notify.mjs`, nella «prova automatica» (selftest). La prova costruisce un esempio di ogni tipo di notifica e controlla che il testo non sia vuoto.
4. Quando abbiamo tolto le Abitudini, `digest.js` ha iniziato a restituire `null` (niente) per il tipo `abitudini`. La prova trovava `null` e lo considerava un errore.

## Le due modifiche
### 1. La prova non controlla più le Abitudini
In `.github/scripts/notify.mjs` c'è un ciclo `for` che passa tutti i tipi da provare. Ho tolto `'abitudini'` dall'elenco:

```
// prima
for (const kind of ['riepilogo', 'ticket', 'scadenze', 'spese', 'settimana', 'abitudini', 'ripasso', 'custom']) {
// dopo
for (const kind of ['riepilogo', 'ticket', 'scadenze', 'spese', 'settimana', 'ripasso', 'custom']) {
```

`for (const kind of [...])` vuol dire: «per ogni elemento della lista, chiamalo `kind` ed esegui il blocco tra graffe».

Lezione: quando togli una funzione, cerca nel progetto tutti i punti che la nominano (`grep -rn abitudini`), anche le prove.

### 2. Niente più avvio ogni ora
In `.github/workflows/notify.yml` ho tolto queste due righe:

```
  schedule:
    - cron: '7 * * * *'
```

`'7 * * * *'` vuol dire «al minuto 7 di ogni ora, ogni giorno». Le cinque posizioni sono: minuto, ora, giorno del mese, mese, giorno della settimana; l'asterisco significa «qualsiasi».

Restano `workflow_dispatch` (pulsante a mano) e `push` (la prova parte quando modifico i file delle notifiche), così se rompo qualcosa lo scopro subito, ma senza email ogni ora.

## Come ho verificato
- Ho caricato la modifica (`git push`) e controllato con `gh run list` che l'esecuzione partita dal push fosse verde.

## Cosa impari
- Un'email «All jobs have failed» vuol dire sempre: apri la scheda Actions, guarda il registro, cerca la prima riga con «Error».
- `cron` è il modo standard (anche su Linux) di dire «ripeti a quest'ora».
