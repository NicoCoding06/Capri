---
data: 2026-12-05
tag: assistente, whisper, velocità, musica, interfaccia
---
# L'assistente diventa la prima schermata, la voce più veloce, la musica parte subito

## 1. La voce più veloce
Su un tablet non potentissimo il tempo se ne va in tre punti; li ho attaccati tutti.

**Caricare il modello.** Prima Whisper si accendeva alla prima frase (qualche secondo per caricare 190 MB) e si spegneva dopo 10 minuti.
- Ora, appena entri nella schermata dell'assistente, il sito manda `POST /api/voce {scalda:true}` e il tablet accende Whisper subito, mentre tu stai ancora pensando a cosa dire.
- Resta acceso 30 minuti.

**Quanti processori usare (`calibrate` in `server/voce.mjs`).** Il processore del tablet ha core veloci e core lenti: usarne di più non vuol dire sempre andare più veloci. La prima volta Capri prova 2, 4, 6 e 8 «thread» su un audio di prova di 3 secondi, misura il tempo e salva il migliore in `voce/config.json`.

```
for (const t of tries) {
  S.forceThr = t; stop(); await start();
  const t0 = Date.now(); await once(sample, '');
  S.cal.res[t] = Date.now() - t0;
}
```
Riga per riga:
1. Per ogni numero di thread da provare: forzo quel numero, spengo e riaccendo Whisper;
2. faccio partire il cronometro (`Date.now()` è l'ora in millisecondi) e trascrivo l'audio di prova;
3. salvo quanto ci ha messo.

Alla fine `sort` ordina i risultati e tengo il più veloce.

**Il lavoro di Whisper per ogni frase:**
- `-ac 512`: Whisper analizza sempre una finestra fissa. Prima era di 30 secondi (poi 15); ora 10, che bastano per un comando. Meno finestra, meno calcoli.
- `-bs 3`: tre ipotesi invece di cinque. Quasi la stessa precisione, meno tempo.
- `-nf`: se Whisper non è sicuro, di solito riprova da capo con un po' di «casualità» (temperature fallback). Su un tablet lento questo poteva raddoppiare l'attesa: ora non riprova.
- Smetto di ascoltare dopo **1 secondo** di silenzio invece di 1,3.

## 2. La musica che non partiva subito
Ho trovato quattro motivi.

1. **«Tablet spento» per sbaglio.** Il sito decideva se il tablet era acceso guardando un segnale aggiornato ogni 30 secondi. Se il telefono era rimasto in tasca, quel segnale era vecchio e il sito rifiutava di suonare. Sul tablet però musica e sito sono lo stesso server: se la pagina risponde, la musica c'è. Ora in locale conta solo che il server risponda; tornando sulla pagina (`visibilitychange`) lo stato si azzera.
2. **Link scaduti.** Ogni brano ha un indirizzo firmato che vale qualche ora. Se mettevi in pausa e riprendevi il giorno dopo, il link era scaduto e Capri saltava al brano dopo. Ora:
   - al primo errore riprova una volta con un link nuovo, dallo stesso punto (`MU.retryId`);
   - se riprendi dopo più di 4 ore, crea subito il link nuovo.
3. **Il browser blocca l'audio.** Se il telefono rifiuta di far partire l'audio senza un tocco, invece di un piccolo messaggio compare il grande ▶ «Tocca per partire».
4. **L'inizio del brano dopo.** Mentre un brano suona, dopo 5 secondi Capri chiede al tablet i primi 256 KB del successivo:
   ```
   fetch(u, { headers: { Range: 'bytes=0-262143' } })
   ```
   `Range` chiede solo un pezzo del file. Il tablet lo legge dalla memoria, quindi quando parte il brano successivo il file è già «caldo» e la connessione già aperta.

In più, nel server il collegamento verso il programma musica si chiude solo quando il telefono smette davvero di ascoltare (`res.on('close')` con `writableFinished`), non prima.

## 3. L'assistente è la prima schermata
- Nuova vista `capri`, la prima voce della barra. Aprendo Capri senza indirizzo particolare arrivi lì. Se un giorno preferisci partire da Oggi, togli la spunta «Apri Capri da qui».
- La pagina contiene:
  - **orologio e data** in alto;
  - **la mascotte** al centro, con due orbite che girano (una verde, una rosa) e un riflesso sotto che respira;
  - lo **sfondo**: una griglia in prospettiva che scorre lenta, fatta solo con CSS (`perspective` + `rotateX`);
  - **la chat**: le tue frasi a destra in rosa, le risposte a sinistra in verde, l'ultima più grande (`mcLog` tiene le ultime 8);
  - le **schede di adesso** (`mcCards`), che si aggiornano ogni 15 secondi e quando la musica parte o si ferma: brano in riproduzione con copertina e play/pausa, prossimo ticket, Pomodoro in corso, meteo;
  - in basso una **barra fissa** come in una chat, con il campo per scrivere e il grande microfono rosa che pulsa quando ascolta.
- Il logo in alto: sulla pagina dell'assistente fa ascoltare, da qualsiasi altra parte ti riporta lì.

## Cosa impari
- La velocità si guadagna soprattutto evitando il lavoro inutile: tenere il modello caldo, guardare meno audio, non rifare i tentativi.
- Misurare invece di indovinare: la calibrazione dei thread.
- `position: sticky` tiene la barra in basso finché c'è contenuto sotto, senza JavaScript.
