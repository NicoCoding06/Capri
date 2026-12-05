---
data: 2026-12-05
tag: mascotte, voce, whisper, web audio, comandi
---
# La mascotte: parli, Whisper sul tablet capisce, Capri esegue

## Cosa fa
- All'apertura di Capri compare la mascotte (il microchip del logo, con gli occhi) e chiede «Cosa facciamo?».
- La tocchi, parli, e lei esegue: «metti un po' di trap», «metti Sfera Ebbasta», «vai ai ticket», «nuovo ticket domani alle 9 chiamare il commercialista», «avvia un Pomodoro», «che tempo fa?», «cosa devo fare oggi?», «salta», «pausa».
- Poi resta in alto al posto del logo: un tocco e ti ascolta di nuovo.
- Ti risponde anche a voce.

## Il percorso della tua voce, in 5 passi
1. **Il tocco.** Sull'iPhone audio e microfono partono solo dentro un tocco. Per questo in quel momento la funzione `mcUnlock()` fa partire un suono muto: così la musica potrà suonare anche qualche secondo dopo, quando arriva la risposta.
2. **La registrazione (`mcListen`).**
   - `getUserMedia` apre il microfono.
   - Un nodo Web Audio (`ScriptProcessor`) riceve pezzi da 4096 campioni.
   - Per ogni pezzo calcolo il volume medio (**RMS**, la radice della media dei quadrati).
   - I primi 350 ms servono a misurare il rumore della stanza. «Stai parlando» vuol dire più di 2,6 volte quel rumore.
   - Dopo 1,1 secondi di silenzio la registrazione si ferma da sola.
3. **Il WAV.** Il microfono registra a 44.100 o 48.000 campioni al secondo, ma Whisper vuole 16.000.
   - `mcDown()` fa la media di ogni gruppo di campioni: è un modo semplice di ridurre la frequenza.
   - `mcWav()` scrive l'intestazione WAV di 44 byte (RIFF, fmt, data) e trasforma ogni campione da numero decimale (-1…1) a intero da 16 bit (-32768…32767).
4. **Whisper sul tablet (`server/voce.mjs`).**
   - Il sito manda il WAV a `POST /api/voce/ascolta`.
   - Il server lo passa a `whisper-server`, il programma di whisper.cpp, acceso solo quando serve.
   - Gli manda anche un **prompt**, cioè le parole che probabilmente dirai: i tuoi artisti più ascoltati, le playlist, i generi, i nomi delle sezioni. Così «Sfera Ebbasta» viene scritto giusto molto più spesso.
   - Dopo 10 minuti senza richieste Whisper si spegne da solo, per non occupare memoria.
5. **Capire il comando (`mcRun`).** Il testo passa per una serie di regole, dalla più specifica alla più generica: Pomodoro, comandi del lettore, ticket, note, meteo, giornata, musica, sezioni.

## Come trova cosa suonare (`mcPick`)
1. Toglie le parole di riempimento: «un po' di», «della», «la playlist»…
2. Confronta quello che resta con tutto: generi (anche sinonimi come rap → Hip hop, techno → House), playlist, artisti, album e brani.
3. La somiglianza (`mcSim`) è un numero da 0 a 1:
   - 1 se i testi sono uguali;
   - alta se uno contiene l'altro;
   - altrimenti conta le **coppie di lettere** in comune. «sfera e basta» e «sfera ebbasta» hanno quasi tutte le coppie uguali, quindi vince Sfera Ebbasta anche se Whisper ha sentito male.
4. Vince il punteggio più alto, se supera 0,55; altrimenti risponde «non trovo».

## Whisper sul tablet (`server/voce-installa.sh`)
Quando premi «Attiva la voce» il server:
1. prova `pkg install whisper-cpp` (se Termux ha il pacchetto, è fatta);
2. altrimenti installa gli strumenti (git, cmake, clang), scarica il codice di whisper.cpp e lo **compila** sul tablet (qualche minuto, una volta sola) con `-DGGML_NO_OPENMP=ON`, l'opzione più stabile su Termux;
3. scarica il modello `ggml-base-q5_1.bin` (circa 60 MB). «q5_1» vuol dire che i numeri del modello sono compressi a 5 bit: meno memoria, più veloce, poca differenza di qualità.

Le righe `PASSO …` che lo script stampa diventano l'avanzamento che vedi nella mascotte.

## La mascotte disegnata
È un SVG: il corpo del chip, i piedini, due occhi e la bocca. Gli stati sono un attributo `data-st` (idle, listen, think, talk, err) e il CSS cambia tutto il resto:
- **listen:** diventa rosa e il cerchio intorno si allarga con il volume della tua voce (la variabile CSS `--lv`, aggiornata a ogni pezzo audio);
- **think:** gli occhi guardano in alto a destra e il cerchio tratteggiato gira;
- **talk:** la bocca si apre e si chiude (`@keyframes mcTalk`).

## Come ho provato
- Ho compilato davvero whisper.cpp con lo stesso script (su Linux) e ho controllato che `whisper-server` accetti esattamente i parametri che usa Capri.
- Per le prove della pagina ho usato un finto `whisper-server` e Chrome con un microfono finto: un file WAV con 0,8 secondi di silenzio, un suono e poi silenzio. La registrazione si ferma da sola, il testo arriva e parte Sfera Ebbasta.
- Ho scritto 15 comandi diversi nel campo di testo e controllato le risposte.

## Cosa impari
- Il browser può registrare e trasformare l'audio da solo (Web Audio), senza librerie.
- Un WAV è solo un'intestazione di 44 byte più i numeri dei campioni.
- Per «capire» frasi semplici bastano regole ordinate e una misura di somiglianza: l'IA serve solo per le frasi davvero libere (la prossima fase).

## Aggiornamento: il riconoscimento era scarso, cosa ho cambiato
Il primo giro capiva male. Le cause probabili, e i rimedi:

1. **Modello troppo piccolo.** «base» in italiano sbaglia una parola su quattro. Ora il predefinito è **small** (190 MB): molto più preciso.
   - Nella mascotte ci sono due pulsanti, «Veloce» (base) e «Precisa» (small), più il tempo impiegato per l'ultima frase.
2. **Il prompt era un lungo elenco di nomi.** Whisper lo usa come «frase detta prima»: un elenco di 45 artisti lo spinge a inventare nomi o a ripeterli. Ora è una frase breve e naturale: «Metti Sfera Ebbasta, metti … Vai ai ticket. Avvia un Pomodoro.»
3. **Ricerca a fascio (beam search, `-bs 5`).** Invece di scegliere ogni parola subito, Whisper tiene aperte 5 ipotesi e alla fine sceglie la frase più probabile nel complesso.
4. **`-sns` (suppress non-speech tokens).** Niente più «[musica]», «(applausi)» e simili inventati sul rumore.
5. **`-ac 768`.** Whisper analizza sempre finestre di 30 secondi; i comandi durano pochi secondi, quindi gli dico di usarne 15. Circa il doppio più veloce, e questo compensa il modello più grande.
6. **Registrazione più pulita** (`mcListen`/`mcStop`):
   - prima misuravo il rumore nei primi 350 ms, ma se parlavi subito il «rumore» era la tua voce e la soglia diventava altissima: tagliava le frasi. Ora il rumore di fondo è il pezzo più silenzioso sentito finora, e la voce deve superarlo di 3,2 volte per almeno due pezzi di fila;
   - mando a Whisper solo da 0,3 secondi prima che inizi a parlare: il silenzio lungo è dove Whisper inventa frasi («Sottotitoli a cura di…»);
   - **normalizzo il volume**: se hai parlato piano, alzo tutto fino a un livello pieno (al massimo 8 volte), così Whisper sente meglio;
   - aggiungo 0,25 secondi di silenzio all'inizio e alla fine, perché Whisper sbaglia meno quando la frase non è attaccata ai bordi.
