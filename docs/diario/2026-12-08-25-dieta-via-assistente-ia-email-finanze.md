---
data: 2026-12-08
tag: pulizia, server, sito, dieta
---
# Dieta di Capri, parte 1: tolti assistente, IA locale, email → ticket e sezioni nascoste

## Il problema
Capri era cresciuta a forza di aggiunte: 780 KB di sito e processi sul tablet per funzioni che Nico non usa. Ha chiesto di togliere:
- l'assistente (la pagina «Capri» con la mascotte, la voce con Whisper, la mascotte che chiedeva a Claude);
- l'IA locale (modello sul tablet: Chiedi a Capri, piano del giorno, «La tua settimana», riassunti);
- email → ticket;
- le sezioni già nascoste da tempo: Finanze (spese, abbonamenti, fogli di calcolo con il loro motore di formule), Wishlist, Abitudini.

Resta il **connettore per l'app Claude** (Capri dentro Claude), che è un'altra cosa.

## Cosa è stato tolto
- Sito: circa 1 100 righe di `src/app.js`, tutta la grafica dell'assistente e delle due sezioni, il file `src/engine.js` (formule dei fogli).
- Server: i file `voce.mjs`, `voce-installa.sh`, `ai.mjs`, `mail.mjs` e le loro API (`/api/voce`, `/api/ia/*`, `/api/claude`, `/api/mail`).
- Pulizia dei nomi e generi musicali: lavorano solo con regole e MusicBrainz, senza il passaggio con l'IA.

Risultato: `index.html` passa da 780 a 608 KB, prima ancora di riordinare la grafica.

## Come si toglie codice senza rompere niente
Il rischio, togliendo 1 100 righe, è lasciare in giro una chiamata a una funzione che non esiste più: la pagina si romperebbe solo quando la usi. Per scoprirlo prima c'è uno strumento che legge il codice senza eseguirlo, **ESLint**, con la regola `no-undef`:

```sh
eslint -c eslint.config.mjs app.js
```
- Segnala ogni nome usato ma mai definito (`renderWish`, `askModal`, `hList`…). Ogni errore è un punto da sistemare: togliere la chiamata o rimettere un aiutante che serviva anche ad altro.
- Proprio così sono venuti fuori `addPeriod` (le date dei ticket che si ripetono), `cap`, `DAYF` e `saveBlob` (esportazioni): stavano nella parte di Finanze, ma li usavano anche Ticket, Calendario e Diary, quindi sono rimasti, spostati in cima al file.

ESLint però non vede le proprietà degli oggetti: `S.nf` (i filtri delle Note) era creato dentro il codice di Finanze. Lo hanno trovato le prove nel browser («Cannot read properties of undefined (reading 'f')»), e ora è creato all'inizio della parte delle Note.

## I dati
- Spese, abbonamenti, wishlist e abitudini **restano salvati**: semplicemente il sito non li mostra più.
- Al primo avvio il server cancella le cartelle dei modelli (`voce`, `ia`: centinaia di MB liberati) e le impostazioni rimaste, **compresa la password della casella email**, che non deve restare salvata se la funzione non c'è più.
- Siri non accetta più «spesa»; widget e notifiche non contano più spese e abbonamenti.

## Come è stato provato
- ESLint: zero nomi non definiti, sia nel sito sia nel server.
- Le prove generali su telefono e computer aprono tutte le sezioni senza errori nella pagina.

## Cosa si impara
Togliere è più difficile che aggiungere: ogni pezzo ha fili verso altri pezzi. Uno strumento che controlla i nomi (ESLint) più una prova nel browser trovano quasi tutti i fili rimasti appesi.
