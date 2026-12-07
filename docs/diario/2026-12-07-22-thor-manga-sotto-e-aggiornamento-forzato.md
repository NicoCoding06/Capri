---
data: 2026-12-07
tag: thor, android, manga, aggiornamento
---
# Thor: lo schermo di sotto comanda i manga, e l'app si aggiorna da sola

## Il problema
1. Lo schermo di sotto del Thor sapeva comandare solo i libri. Con un manga aperto sopra restava fermo su «in attesa».
2. Nico vuole che ogni aggiornamento arrivi da solo e **subito**, appena apre l'app sul Thor.

## Parte 1: i manga sullo schermo di sotto
I due schermi si parlano già con dei messaggi (`duoSend`), attraverso il BroadcastChannel e il tablet:
- sopra manda lo **stato** (cosa stai leggendo);
- sotto manda i **comandi** (pagina avanti, capitolo dopo…).

Ho aggiunto lo stato del lettore manga:

```js
const mrState=()=>MR.el&&MR.s?{manga:true,id:MR.m,title:MR.s.title,cover:MR.s.cover||'',ch:mgChName(MR.s.chapters[MR.i]),p:MR.p,n:MR.n,mode:MR.mode,ci:MR.i,cn:MR.s.chapters.length}:null;
```

- Parte a ogni cambio pagina, con 120 ms di ritardo, così sfogliando veloce non si mandano decine di messaggi.
- Lo schermo di sotto, se vede `manga:true`, disegna il suo pannello:
  - copertina, titolo, capitolo, «pag. 2/18 · capitolo 3 di 40» e quante pagine mancano;
  - due tasti grandi: nel verso manga «‹ Avanti» sta a **sinistra**, perché si sfoglia da destra a sinistra;
  - capitolo prima e dopo, verso di lettura, Esci.
- Sopra, i comandi arrivati da sotto vanno al lettore manga (`mrAct`) invece che a quello dei libri.

## Parte 2: aggiornamento forzato
Gli aggiornamenti sono di due tipi.

**Il sito** (quasi tutte le modifiche). L'app del Thor mostra il sito del tablet, che ora si aggiorna da solo.
Quando la versione cambia, la pagina riceve `HELLO` con un'impronta diversa:
- nell'app del Thor (`NATIVE`) si ricarica **subito**, se non stai leggendo;
- se stai leggendo, si ricarica appena chiudi il lettore o torni sull'app. Così non perdi la pagina.

**L'app Android** (solo quando cambia la cartella `android/`).
- Il workflow `thor-app.yml` pubblica, accanto all'APK, un piccolo file `capri-thor.json` con il numero della build.
- A ogni apertura, `Updater.check` lo legge e lo confronta con la versione installata:

```java
final int mine = installedCode(a), want = latest;
if (want > mine && !a.isFinishing() && (shown == null || !shown.isShowing())) ask(a, mine, want);
```

- Se c'è una build nuova compare una finestra che **non si può chiudere**: «Aggiorna ora». L'app scarica l'APK e apre l'installazione.
- Android chiede sempre un tocco su «Aggiorna»: nessuna app può installarsi in silenzio.
- La prima volta Android chiede anche il permesso «installa app sconosciute» per Capri: c'è una finestra che spiega cosa attivare.
- Senza internet l'app si apre normalmente: non resti bloccato.

`ApkProvider` è un piccolo «fornitore di file» scritto senza librerie esterne. Passa all'installatore di Android solo l'APK scaricato, in sola lettura:

```java
if (name == null || !name.matches("[\\w.-]+\\.apk")) throw new FileNotFoundException();
```

Il controllo sul nome impedisce di chiedergli altri file dell'app.

## Come è stato provato
- Due finestre (sopra 1280×720, sotto 640×480) con il finto MangaDex. Il pannello sotto mostra «Spada di Prova · pag. 1/4 · capitolo 1 di 5».
  «Avanti» da sotto porta sopra a «2-3 / 4» (due pagine affiancate); «Verso» cambia la lettura; «Esci» chiude il lettore.
- La parte Android la compila GitHub (workflow `thor-app.yml`): qui non c'è l'SDK di Android.

## Cosa si impara
- Due schermi coordinati funzionano bene con un protocollo minimo: uno descrive lo stato, l'altro manda comandi.
- Un aggiornamento «forzato» deve comunque lasciar lavorare chi è offline e non interrompere a metà lettura.
