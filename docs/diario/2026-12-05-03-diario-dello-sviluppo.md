---
data: 2026-12-05
tag: diary, node, markdown
---
# Come funziona questo «diario dello sviluppo»

## Cosa fa
Ogni volta che modifico Capri scrivo anche una spiegazione passo passo in un file Markdown nella cartella `docs/diario/` del repository. Quando aggiorni il tablet (`capri aggiorna`), il server legge quei file e li mette nel tuo Diary, categoria **Sviluppo Capri**, con il tag `sviluppo`. Le trovi in Diary, filtrando per categoria; si aprono già in modalità lettura.

## Il formato di un file
```
---
data: 2026-12-05
tag: tailscale, sicurezza
---
# Titolo della spiegazione

Testo in Markdown...
```

- La parte tra le due righe `---` si chiama «front matter»: piccole informazioni nel formato `chiave: valore`.
- La prima riga che inizia con `# ` diventa il titolo dell'appunto.
- Il nome del file inizia con la data e un numero (`2026-12-05-02-...`) così l'ordine alfabetico è anche l'ordine cronologico.

## Il codice, passo passo (`devDiary()` in `server/capri-server.mjs`)
1. `fs.readdirSync(dir)` elenca i file della cartella; tengo solo quelli che finiscono con `.md` e li ordino.
2. Per ogni file calcolo un'impronta (`sha(raw)`, SHA-256 del contenuto). Se l'impronta è uguale a quella già importata, il file non è cambiato: salto.
3. L'id dell'appunto è `dev-` + nome del file: così uno stesso file aggiorna sempre lo stesso appunto invece di crearne uno nuovo.
4. **Rispetto per le tue modifiche**: in `DB.meta.devDiary` ricordo quando ho importato ogni file. Se l'appunto ha un `upd` (ultima modifica fatta da te) più recente, oppure l'hai cancellato, non lo tocco più.
5. Leggo il front matter con una espressione regolare: `/^---\n([\s\S]*?)\n---\n/`.
   - `^` = inizio del testo; `[\s\S]*?` = qualsiasi carattere, anche a capo, il meno possibile (`?` lo rende «pigro», così si ferma al primo `---`).
6. `setDoc('diary', id, {...})` salva l'appunto e avvisa in tempo reale i dispositivi collegati (evento SSE), quindi compare subito anche sul telefono.
7. La prima volta aggiunge la categoria «Sviluppo Capri» (verde Capri) all'elenco delle macrocategorie del Diary.
8. Parte 3 secondi dopo l'avvio del server (`setTimeout(devDiary, 3000)`).

## Due piccole migliorie al Diary
- Il Markdown del Diary ora capisce gli **elenchi numerati** (`1. primo passo`), utili per le istruzioni.
- Gli appunti di categoria «Sviluppo Capri» si aprono in «Anteprima» invece che in «Scrivi».

## Bonus: il ripasso
Il Diary ha già il ripasso dilazionato (ti ripropone gli appunti dopo 1, 3, 7… giorni). Vale anche per queste spiegazioni: è un modo comodo per imparare con calma.

## La regola per il futuro
Nel file `CLAUDE.md` (le istruzioni che leggo all'inizio di ogni sessione) ho aggiunto la regola: ogni modifica deve avere la sua spiegazione in `docs/diario/`. Così vale anche per le prossime sessioni.
