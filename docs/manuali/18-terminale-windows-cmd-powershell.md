---
data: 2026-12-15
tag: terminale, windows, cmd, powershell, comandi
---

# 18 · Terminale Windows: cmd e PowerShell

## Aprire il terminale

- `Win + R`, scrivi `cmd` e premi Invio: il Prompt dei comandi classico.
- `Win + X` → «Terminale» (Windows 11) o «Windows PowerShell»: PowerShell, più moderno e potente.
- Per i comandi che cambiano il sistema serve la versione ==come amministratore==: `Win + X` → «Terminale (Amministratore)».

> [!consiglio]
> In entrambi: freccia su richiama i comandi precedenti, `Tab` completa nomi di file e cartelle, `Ctrl + C` interrompe un comando che non finisce (come `ping -t`), `cls` pulisce lo schermo. Aggiungi `/?` dopo un comando cmd per vederne l'aiuto (es. `ping /?`), oppure `Get-Help` in PowerShell.

## Comandi di rete (i più usati)

### ipconfig: la mia configurazione

| Comando | Cosa fa |
|---|---|
| `ipconfig` | Indirizzo IP, maschera e gateway di ogni scheda |
| `ipconfig /all` | Tutto: MAC, DHCP sì o no, server DHCP, DNS, scadenza del lease |
| `ipconfig /release` | Restituisce l'indirizzo al DHCP |
| `ipconfig /renew` | Chiede un nuovo indirizzo al DHCP |
| `ipconfig /flushdns` | Svuota la cache DNS |
| `ipconfig /displaydns` | Mostra la cache DNS |

### ping: sei vivo?

| Comando | Cosa fa |
|---|---|
| `ping 192.168.1.1` | 4 prove verso il router |
| `ping -t 192.168.1.64` | Continua finché premi Ctrl + C: utile per vedere cadute a intermittenza |
| `ping -n 20 8.8.8.8` | 20 prove |
| `ping -l 1400 8.8.8.8` | Pacchetti più grandi (1400 byte): scopre problemi che i pacchetti piccoli nascondono |
| `ping -4 google.it` | Forza IPv4 |

```campi
Risposta da 8.8.8.8 | qualcuno ha risposto: il collegamento c'è !verde
byte=32 | dimensione del pacchetto !grigio
durata=14ms | latenza: sotto 30-40 ms è ottima per internet, sotto 1-2 ms in LAN !blu
TTL=117 | quanti router ancora poteva attraversare: indizio su quanto è lontano !viola
```

| Messaggio | Cosa vuol dire |
|---|---|
| Richiesta scaduta | Nessuna risposta: dispositivo spento, irraggiungibile, o che non risponde al ping per scelta |
| Host di destinazione non raggiungibile | Un router (anche il tuo PC) sa che quella strada non esiste |
| Impossibile trovare l'host | Problema di DNS: il nome non si traduce in IP |
| Errore generale | Scheda di rete o configurazione locale rotta |

> [!attenzione]
> Molti dispositivi e firewall (compreso quello di Windows) ==non rispondono al ping== di proposito. «Ping non risponde» non vuol dire sempre «spento»: prova anche una porta con `Test-NetConnection`.

### tracert: che strada fanno i pacchetti

`tracert 8.8.8.8` elenca ogni router attraversato e quanto ci mette. `tracert -d 8.8.8.8` salta la traduzione dei nomi ed è molto più veloce.

> [!esempio]
> Se il primo salto (il tuo router, es. 192.168.1.1) risponde e il secondo no, il problema è tra il router e l'operatore: linea, modem, o guasto dell'operatore. Se si ferma più avanti, è fuori dal tuo controllo. Qualche riga con `*` in mezzo, seguita da righe che rispondono, è normale: alcuni router non rispondono.

`pathping 8.8.8.8` combina tracert e ping: dopo un paio di minuti mostra la perdita di pacchetti su ogni salto.

### Altri comandi di rete

| Comando | Cosa fa |
|---|---|
| `nslookup google.it` | Chiede l'indirizzo al DNS |
| `nslookup google.it 1.1.1.1` | Chiede a un DNS scelto |
| `arp -a` | Elenco IP ↔ MAC conosciuti in LAN |
| `netstat -ano` | Connessioni e porte in ascolto con il numero del processo (PID) |
| `netstat -ano \| findstr :3389` | Filtra per una porta |
| `route print` | Tabella di instradamento |
| `getmac` | Indirizzi MAC delle schede |
| `hostname` | Nome del PC |
| `netsh wlan show interfaces` | Wi-Fi: rete, segnale in %, velocità, canale |
| `netsh wlan show profiles` | Reti Wi-Fi salvate |
| `netsh int ip reset` | Ripristina lo stack di rete (poi riavvia) |
| `curl -I https://www.google.it` | Prova una pagina web e mostra le intestazioni |
| `ssh admin@192.168.1.1` | Accesso SSH a router, switch, server Linux |

## Comandi di rete in PowerShell

| Comando | Cosa fa |
|---|---|
| `Test-NetConnection 192.168.1.64 -Port 554` | Prova se una porta TCP risponde |
| `Test-NetConnection google.it -TraceRoute` | Come tracert |
| `Get-NetIPConfiguration` | Configurazione IP leggibile |
| `Get-NetAdapter` | Schede di rete, stato e velocità |
| `Resolve-DnsName google.it` | Come nslookup |
| `Get-NetTCPConnection -State Listen` | Porte TCP in ascolto |
| `Get-Process -Id 1234` | Che programma è il PID 1234 (preso da netstat) |

> [!esempio]
> Scansione veloce di una rete /24 per vedere chi risponde, in PowerShell:
> `1..254 | ForEach-Object { if (Test-Connection 192.168.1.$_ -Count 1 -Quiet) { "192.168.1.$_ risponde" } }`
> È lenta (qualche minuto): per un lavoro serio usa Advanced IP Scanner o nmap (capitolo 21).

## Comandi di sistema

| Comando | Cosa fa |
|---|---|
| `systeminfo` | Modello, Windows, RAM, ultimo avvio, aggiornamenti |
| `winver` | Versione di Windows |
| `whoami` | Utente attuale (e dominio) |
| `tasklist` | Processi in esecuzione |
| `taskkill /PID 1234 /F` | Chiude a forza un processo |
| `shutdown /r /t 0` | Riavvia subito |
| `shutdown /s /t 60` | Spegne tra 60 secondi (`shutdown /a` annulla) |
| `sfc /scannow` | Controlla e ripara i file di sistema (amministratore) |
| `DISM /Online /Cleanup-Image /RestoreHealth` | Ripara l'immagine di Windows; poi rilancia sfc |
| `chkdsk C: /f` | Controlla e ripara il disco (al riavvio) |
| `gpupdate /force` | Applica subito i criteri di gruppo del dominio |
| `gpresult /r` | Quali criteri di gruppo sono applicati |
| `net use Z: \\server\condivisa` | Collega un'unità di rete |
| `net user` | Utenti locali |
| `wmic bios get serialnumber` o in PowerShell `Get-CimInstance Win32_BIOS` | Numero di serie del PC |
| `powercfg /batteryreport` | Rapporto sullo stato della batteria (portatili) |

## Le scorciatoie dei pannelli (da Win + R)

| Scrivi | Si apre |
|---|---|
| `ncpa.cpl` | Connessioni di rete (schede, IP fisso) |
| `devmgmt.msc` | Gestione dispositivi (driver) |
| `services.msc` | Servizi |
| `eventvwr` | Visualizzatore eventi (errori di sistema) |
| `diskmgmt.msc` | Gestione dischi |
| `compmgmt.msc` | Gestione computer (tutto insieme) |
| `appwiz.cpl` | Programmi installati |
| `control printers` | Dispositivi e stampanti |
| `mstsc` | Desktop remoto |
| `msinfo32` | Informazioni di sistema dettagliate |
| `resmon` | Monitoraggio risorse: rete, disco, CPU per processo |
| `wf.msc` | Firewall avanzato |
| `lusrmgr.msc` | Utenti e gruppi locali |
| `taskschd.msc` | Utilità di pianificazione |
| `sysdm.cpl` | Nome del PC, dominio, desktop remoto |

> [!consiglio]
> `Ctrl + Maiusc + Esc` apre direttamente Gestione attività. Nella scheda «Prestazioni» → «Ethernet» o «Wi-Fi» vedi in tempo reale quanto stai scaricando e caricando.

## Comandi da usare con cautela

> [!attenzione]
> `netsh int ip reset`, `diskpart`, `format`, `del /s`, `rd /s` e tutto ciò che si lancia come amministratore cambia il sistema subito, senza cestino. Leggi due volte prima di premere Invio, soprattutto su server e PC di centrale.
