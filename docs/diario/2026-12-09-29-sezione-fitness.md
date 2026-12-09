---
data: 2026-12-09
tag: fitness, nuova sezione
---
# Nuova sezione Fitness: 30 minuti a corpo libero

## Cosa voleva Nico
Una sezione con un timer di 30 minuti e, dentro, esercizi a corpo libero ad alta intensità, senza attrezzi, per mettere su massa muscolare. Partire piano, ogni due settimane +3 ripetizioni per ogni esercizio, un obiettivo settimanale di corsa, il registro dei giorni in cui ci si allena e di quelli in cui no. Il timer si avvia al massimo 3 volte al giorno.

## Com'è fatta la sezione
- **Allenamento di oggi**: la scheda del giorno (A o B, si alternano da sole) con gli esercizi e le ripetizioni del tuo livello, e il grande pulsante «Inizia: 30 minuti». Sotto, gli avvii di oggi (massimo 3).
- **Corsa della settimana**: barra verso l'obiettivo (6 km per partire), le corse della settimana con il ritmo al km, «Aggiungi una corsa».
- **Registro**: una mappa delle ultime 12 settimane (una colonna per settimana, una riga per giorno). Giallo = allenato, pallino verde = corsa, retino = non allenato. Sotto, quanti giorni hai saltato questa settimana e quanti allenamenti mancano all'obiettivo.
- **Progressione**: il livello, quando arriva il prossimo aumento e il pulsante «Troppo duro: torna indietro di un livello». Da «Obiettivi» si cambiano allenamenti a settimana (4 per partire) e km di corsa.

## Il programma
Due schede che si alternano:
- **A, spinta e gambe**: piegamenti, squat, piegamenti con piedi rialzati, affondi, dip tra due sedie, burpee, plank.
- **B, spalle, schiena, gambe e addome**: piegamenti a V, squat bulgaro, piegamenti stretti, ponte per glutei, superman, mountain climber, crunch a bicicletta.

I 30 minuti sono così: 3 di riscaldamento guidato, poi il circuito della scheda ripetuto finché c'è tempo (40 secondi di recupero tra un esercizio e l'altro), poi 2 minuti di allungamento.

## Il codice, passo passo
**Il livello** si calcola dalla data di inizio del programma (il primo giorno in cui apri la sezione):

```js
const days=Math.floor((ftDate(ftDay())-ftDate(f.start))/864e5);return {lv:Math.max(0,Math.floor(days/14)), next:14-(((days%14)+14)%14)};
```

Ogni 14 giorni il livello sale di 1. Le ripetizioni sono la base più 3 per livello; per gli esercizi a tempo (il plank) 5 secondi per livello:

```js
const ftReps=(k,lv)=>{const e=FT_EX[k];return e.t?e.b+5*lv:e.b+3*lv;};
```

«Troppo duro» sposta la data di inizio 14 giorni più avanti: il livello scende di uno e il conto delle due settimane riparte.

**Il limite di 3 avvii.** Ogni volta che premi «Inizia» il contatore del giorno sale (`avvii['AAAA-MM-GG']`) e viene salvato prima che parta il timer. Al terzo il pulsante sparisce e compare il messaggio «si riparte domani». Riprendere dopo una pausa non conta come nuovo avvio.

**Il timer non si perde.** La sessione in corso è salvata nel telefono (`capri-fit-run`) con l'ora di partenza e il tempo passato in pausa. Il tempo trascorso si calcola sempre così:

```js
const ftEl=r=>Math.floor(((r.paused||Date.now())-r.at-r.pt)/1000);
```

Ora attuale (o l'ora in cui hai messo in pausa), meno la partenza, meno le pause. Così se ricarichi la pagina o riduci la schermata, il tempo resta giusto.

**Lo schermo dell'allenamento** si ridisegna 4 volte al secondo, ma solo l'orologio e la barra cambiano spesso: se esercizio e fase sono gli stessi, il codice aggiorna solo quei due pezzi. Lo schermo resta acceso (Wake Lock), e un suono avvisa a inizio e fine di ogni recupero.

**Quando conta un allenamento.** A fine 30 minuti il giorno viene segnato come allenato, con scheda, minuti e giri. Se termini prima, conta solo se hai fatto almeno 15 minuti.

**I dati** sono un solo documento `fitness/stato`: inizio, obiettivi, registro, avvii degli ultimi 30 giorni e corse.

## Due errori trovati provando
1. La schermata finale «Allenamento fatto» si chiudeva da sola. Salvare il registro fa ridisegnare la sezione, e il ridisegno vedeva la sessione già cancellata e chiudeva tutto. Ora c'è un segnale `FTR.end` che dice «sto finendo, non toccare».
2. La mappa del registro metteva i giorni nel posto sbagliato. La griglia si riempie per colonne (`grid-auto-flow:column`), ma il ciclo andava per righe. Ora il ciclo esterno è sulle settimane e quello interno sui giorni.

Inoltre la sezione non disegna né salva niente prima che i dati siano caricati. Altrimenti, aprendo Capri direttamente su `#fitness`, un documento vuoto avrebbe potuto sovrascrivere il registro vero.

## Come è stato provato
Con Playwright, su telefono e computer, in chiaro e in scuro:
- riscaldamento con jumping jack 0:45;
- spostando avanti l'ora di partenza: «Piegamenti × 8», poi «Fatto», recupero da 40, «Salta il recupero» e arrivano gli Squat;
- in pausa l'orologio resta fermo;
- a fine tempo compare «Allenamento fatto» e il giorno è segnato;
- dopo 3 avvii il pulsante non c'è più;
- una corsa di 3,5 km in 21 minuti dà «6:00 al km» e la barra al 58%;
- con l'inizio 13, 14 e 29 giorni fa i piegamenti sono 8, 11 e 14;
- «Troppo duro» riporta dal livello 3 al livello 2.

## Cosa si impara
Per un timer che deve sopravvivere a ricariche e pause conviene salvare *quando* è partito e *quanto* è stato fermo, non i secondi che mancano: il resto si ricalcola ogni volta.
