---
data: 2026-12-05
tag: android, java, termux, affidabilità, diagnosi
---
# Capri acceso 24 ore su 24: il Guardiano, il battito e la diagnosi

## Il problema
Ogni tanto Capri si spegneva. Il codice del server parte bene e si riavvia da solo se va in errore, quindi il colpevole più probabile è **Android**: per risparmiare batteria può chiudere Termux intero (server, Tailscale e anche la «guardia» che dovrebbe riavviarli). Se muore Termux, nessuno dentro Termux può rimediare. Serve qualcuno **fuori** da Termux.

## L'idea in tre pezzi
1. **Capri Guardiano**: una piccola app Android separata che resta sempre accesa e, se Capri non risponde, chiede a Termux di riavviarlo.
2. **Il battito**: il server scrive l'ora in un file ogni minuto; quando riparte guarda quel file e capisce per quanto tempo è rimasto spento e perché.
3. **`capri diagnosi`**: un comando che riassume tutto e ti dice cosa sistemare nelle impostazioni del tablet.

## Pezzo 1: l'app Capri Guardiano (cartella `guardiano/`)
È scritta in Java, senza librerie esterne, come l'app del Thor. File principali:

### `GuardService.java`: il servizio in primo piano
- Un **servizio** Android è codice che gira senza schermata. Se è «in primo piano» (foreground) deve mostrare una notifica fissa, ma in cambio Android lo chiude molto più difficilmente.
- `startForeground(ID, notifica, FOREGROUND_SERVICE_TYPE_SPECIAL_USE)`: da Android 14 bisogna dichiarare a cosa serve il servizio; nel manifest c'è la spiegazione «Tiene acceso il server personale Capri».
- `PARTIAL_WAKE_LOCK`: tiene sveglio il processore (lo schermo può spegnersi). Il tablet è sempre in carica, quindi non pesa sulla batteria.
- `HandlerThread` + `postDelayed(this::check, 60_000)`: un filo di esecuzione separato che ogni 60 secondi chiama `check()`.
- `return START_STICKY;`: se Android lo chiude comunque, lo fa ripartire appena può.

Cosa fa `check()`:
1. Chiede `http://127.0.0.1:8080/config.js` (`Guard.alive()`); se risponde 200 Capri sta bene.
2. Se non risponde due volte di fila, chiama `Guard.restart()`.
3. Tra un riavvio e l'altro aspetta 3 minuti, poi 6, 12… fino a 30: si chiama **backoff esponenziale** e serve a non insistere all'infinito se il problema è altrove (per esempio il Wi-Fi).
4. Quando Capri torna, gli racconta cosa è successo con `POST /api/guardiano`.

### `Guard.java`: come si comanda Termux da un'altra app
Termux offre un servizio pubblico, `RunCommandService`, che esegue un comando su richiesta di un'altra app:

```
Intent i = new Intent();
i.setClassName("com.termux", "com.termux.app.RunCommandService");
i.setAction("com.termux.RUN_COMMAND");
i.putExtra("com.termux.RUN_COMMAND_PATH", "/data/data/com.termux/files/usr/bin/sh");
i.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[]{BOOT});
i.putExtra("com.termux.RUN_COMMAND_BACKGROUND", true);
c.startForegroundService(i);
```

- Un **Intent** è un «messaggio» Android: qui dice «Termux, esegui `sh ~/.termux/boot/capri.sh` in sottofondo».
- `capri.sh` è lo stesso script che parte all'accensione: riavvia Tailscale, il server e la guardia.
- Se Termux era stato chiuso, questo messaggio lo riapre.
- Due sicurezze: l'app deve avere il permesso `com.termux.permission.RUN_COMMAND` (lo concedi tu con il pulsante 1) e Termux deve avere `allow-external-apps = true` nel file `~/.termux/termux.properties` (lo scrive `capri aggiorna`).

### `BootReceiver.java`
Un **BroadcastReceiver** riceve avvisi di sistema: qui `BOOT_COMPLETED` (tablet acceso) e `MY_PACKAGE_REPLACED` (app aggiornata). In entrambi i casi riaccende il servizio.

### `MainActivity.java`
L'unica schermata: stato, pulsanti per i permessi (Termux, batteria, notifiche), «Riavvia Capri adesso» e il registro. L'interfaccia è costruita in codice (`LinearLayout`, `TextView`, `Button`), senza file XML.

### Come viene costruita
Il workflow `.github/workflows/guardiano-app.yml` compila l'app su GitHub (Gradle + Android SDK), la firma con `guardiano/app/capri-guardiano.keystore` e la pubblica nella release `guardiano`. La firma deve restare sempre la stessa: altrimenti Android rifiuta l'aggiornamento sopra la versione già installata.

## Pezzo 2: il battito e lo storico degli spegnimenti (server)
```
const VIVO = path.join(DATA, 'vivo');
function downCheck() {
  let last = 0; try { last = +fs.readFileSync(VIVO, 'utf8') || 0; } catch (e) {}
  const gap = now() - last;
  if (last && gap > 3 * 60e3) {
    const d = { da: last, a: now(), min: Math.round(gap / 60e3), up: Math.round(os.uptime() / 60) };
    d.causa = d.up < d.min ? 'tablet riavviato o spento' : 'Termux o Capri fermati (dal sistema o da un errore)';
    ...
  }
  const beat = () => fs.writeFile(VIVO, String(now()), () => {});
  beat(); setInterval(beat, 60e3);
}
```
Spiegazione:
1. Ogni minuto `beat()` scrive nel file `vivo` l'ora attuale in millisecondi.
2. All'avvio leggo l'ultima ora scritta. Se sono passati più di 3 minuti, Capri è rimasto spento.
3. `os.uptime()` dice da quanti secondi è acceso il **tablet**. Se il tablet è acceso da meno tempo di quanto Capri è rimasto spento, vuol dire che si è spento o riavviato il tablet; altrimenti è stato fermato Termux o Capri.
4. Gli ultimi 30 casi finiscono in `DB.meta.downs` e si vedono in menu ⋯ → Stato del tablet, sezione «Spento di recente».

Il file è scritto con `fs.writeFile` asincrono e senza toccare il database: costa praticamente niente.

## Pezzo 3: `capri diagnosi`
In `server/installa-termux.sh` il comando stampa: server acceso e da quanto (`ps -o etime=`), Tailscale, indirizzo unico, guardia, permesso per il Guardiano, da quanto è acceso il tablet (letto da `/proc/uptime` con `awk`), gli spegnimenti, gli interventi del Guardiano, le ultime righe con ⚠ nel registro e i consigli sulle impostazioni di Android.

## Le impostazioni di Android che contano
- Termux e Capri Guardiano: Batteria → **Senza restrizioni**.
- Samsung: Batteria → Limiti uso in background → Termux tra le **App mai in sospensione**.
- Android 14: Opzioni sviluppatore → **Disattiva restrizioni processi figlio** (Android chiude i processi «figli» di un'app oltre un certo numero: per Termux sono proprio node, tailscale e sshd).

## Come ho provato
- Script del tablet generato in una cartella di prova con un finto `tailscale`, poi `capri diagnosi` eseguito davvero.
- Server avviato con un file `vivo` vecchio: compare lo spegnimento nello storico.
- L'app la compila GitHub; se la build fallisce il registro finisce nel ramo `ci-log`.

## Cosa impari
- Servizi in primo piano, wake lock e receiver di Android.
- Come due app si parlano con un Intent e un permesso.
- Un «battito» su file è il modo più semplice per sapere quando e quanto un programma è rimasto spento.
