---
data: 2026-12-05
tag: android, adb, termux, shell, affidabilità
---
# «capri batteria»: le impostazioni di Android fatte da uno script

## Il problema
Per tenere Capri acceso servivano tre impostazioni da cercare a mano nei menu del tablet. Volevi che le facesse il tablet da solo, una volta, al prossimo `capri aggiorna`.

Un'app normale (anche Termux) **non può** cambiare queste impostazioni: Android lo vieta per sicurezza. C'è però un «utente» che può farlo: **adb**, lo strumento ufficiale per sviluppatori. Di solito si usa dal PC con il cavo, ma da Android 11 esiste il **debug wireless**: il tablet può collegarsi a se stesso.

## Come funziona, passo passo
### 1. Installare adb in Termux
```
pkg install -y android-tools
```
`pkg` è il gestore dei programmi di Termux: scarica adb come fa il Play Store con le app.

### 2. Associare adb al tablet stesso
Il debug wireless chiede un codice di 6 cifre, come quando colleghi un dispositivo Bluetooth. Due numeri da conoscere:
- la **porta di associazione** (cambia ogni volta);
- la **porta di connessione**.

Lo script prova a trovarle da solo con:
```
adb mdns services
```
mDNS è il modo in cui i dispositivi si annunciano sulla rete locale (come le stampanti). La riga contiene per esempio `_adb-tls-pairing._tcp 192.168.1.20:37123`; con `grep -o ':[0-9]\{4,5\}'` prendo solo «:37123» e con `tr -d ':'` tolgo i due punti. Se non la trova, te la chiede.

Poi:
```
adb pair 127.0.0.1:PORTA CODICE
adb connect 127.0.0.1:PORTA
```
`127.0.0.1` vuol dire «questo stesso dispositivo».

### 3. I comandi veri (girano con i permessi di adb)
Per Termux, Termux:Boot, Termux:API e Capri Guardiano:
- `dumpsys deviceidle whitelist +com.termux` → fuori dall'ottimizzazione della batteria (Doze non la addormenta);
- `cmd appops set com.termux RUN_ANY_IN_BACKGROUND allow` → può lavorare in background: insieme al precedente è quello che il menu chiama «Senza restrizioni»;
- `am set-standby-bucket com.termux active` → Android classifica le app in «secchi» (attiva, usata spesso, rara…) e limita quelle rare; «active» = mai in sospensione.

Per i processi figli:
- `settings put global settings_enable_monitor_phantom_procs false` è esattamente l'interruttore «Disattiva restrizioni processi figlio» di Android 14;
- su Android 12-13 lo stesso risultato si ottiene alzando il limite: `device_config put activity_manager max_phantom_processes 2147483647` (il numero più grande possibile).

Perché conta: Android chiama «processi fantasma» i programmi avviati da un'app (per Termux: node, tailscale, sshd). Oltre 32 in tutto il sistema li uccide senza avvisare. Probabilmente era proprio questo a spegnere Capri ogni tanto.

### 4. Samsung: «App mai in sospensione»
Questa lista Samsung non ha un comando. Samsung però documenta un collegamento diretto alla schermata: lo script la apre con
```
am start -a com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY -p com.samsung.android.lool --ei activity_type 2
```
`--ei activity_type 2` passa un numero intero all'app: 0 = app in sospensione, 1 = in sospensione profonda, 2 = mai in sospensione. A te resta solo da toccare «+» e scegliere Termux.

### 5. Chiudere la porta
Alla fine `settings put global adb_wifi_enabled 0` spegne il debug wireless: le impostazioni restano salvate, ma nessuno può più collegarsi.

## «Una volta sola»
Alla fine dell'installatore:
```
if [ ! -f "$DATI/.batteria" ] && [ -e "$TTY" ]; then
  DATI="$DATI" sh "$DIR/server/capri-batteria.sh" <"$TTY" || true
  [ -f "$DATI/.batteria" ] || date '+%d/%m/%Y %H:%M (non completato)' > "$DATI/.batteria"
fi
```
- `[ ! -f file ]` = «se il file non esiste»: è il segno che non l'ho ancora fatto.
- `<"$TTY"` collega la tastiera allo script, così può chiederti il codice anche dentro l'installatore.
- Comunque vada, alla fine il file `.batteria` esiste: al prossimo aggiornamento non riparte. Se serve lo rilanci tu con `capri batteria`.

## Come l'ho provato
Con finti `adb`, `am` e `pkg` che scrivono in un registro ogni comando ricevuto e rispondono come un tablet Samsung con Android 14. Ho controllato l'ordine dei comandi, la verifica finale e il file `.batteria`.

## Cosa impari
- adb è il «super telecomando» di Android; il debug wireless lo porta sul dispositivo stesso.
- Doze, standby bucket e processi fantasma sono i tre modi con cui Android chiude le app in background.
- Un file vuoto o una data in un file è il modo più semplice per ricordarsi «questa cosa l'ho già fatta».

## Aggiornamento: niente più passaggi obbligatori
I passaggi del debug wireless erano troppi, quindi:
- `capri aggiorna` **non** lancia più lo script da solo;
- `capri batteria` ora è la **versione veloce**: apre due schermate di Android e basta un tocco su ciascuna («Consenti» per Termux senza limiti di batteria e, su Samsung, Termux tra le «App mai in sospensione»);
- la versione con adb resta disponibile con `capri batteria completo`, per chi vuole anche togliere il limite dei processi figlio.

Come si apre una schermata di Android da Termux: `am start -a <azione> -d package:com.termux`. `am` («activity manager») manda un Intent come farebbe un'app; l'azione `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` è la finestra ufficiale «Consenti all'app di funzionare in background».

Il limite dei processi figlio senza adb non si può togliere: ci pensa comunque Capri Guardiano, che riavvia Capri se Android lo chiude.
