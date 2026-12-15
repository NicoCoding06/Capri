---
data: 2026-12-15
tag: terminale, linux, macos, comandi
---

# 19 · Terminale Linux (e macOS)

Linux è ovunque: dentro router, NVR, NAS, server, firewall, e anche nel tablet di Capri (Termux). macOS usa comandi quasi identici. Saper muoversi nel terminale Linux serve per collegarsi in SSH agli apparati e capire cosa succede.

## Le basi

```campi
nico | utente !verde
@ | separatore !grigio
server | nome del computer !blu
:~/log | cartella attuale: ~ è la cartella personale !viola
$ | utente normale; # = amministratore (root) !rosso
```

| Comando | Cosa fa |
|---|---|
| `pwd` | Dove sono |
| `ls -la` | Elenca i file, anche nascosti, con permessi e dimensioni |
| `cd /var/log` | Entra in una cartella (`cd ..` sale, `cd ~` torna a casa) |
| `cat file.txt` | Mostra un file |
| `less file.txt` | Mostra un file lungo, pagina per pagina (`q` per uscire, `/parola` per cercare) |
| `tail -f /var/log/syslog` | Segue un registro mentre si scrive (Ctrl + C per uscire) |
| `grep -i errore file.log` | Cerca righe che contengono una parola |
| `nano file.conf` | Editor semplice (Ctrl + O salva, Ctrl + X esce) |
| `cp`, `mv`, `rm` | Copia, sposta/rinomina, cancella |
| `mkdir nuova` | Crea una cartella |
| `sudo comando` | Esegue come amministratore |
| `man comando` | Il manuale del comando |

> [!attenzione]
> `rm` non ha cestino. `rm -rf` su una cartella sbagliata cancella tutto senza chiedere. Su un apparato di produzione controlla sempre `pwd` prima di cancellare.

## Rete

| Comando | Cosa fa |
|---|---|
| `ip a` | Indirizzi IP delle schede (su macOS: `ifconfig`) |
| `ip r` | Tabella di instradamento e gateway (macOS: `netstat -rn`) |
| `ip neigh` | Tabella ARP (IP ↔ MAC) |
| `ping -c 4 8.8.8.8` | 4 prove (senza `-c` continua all'infinito) |
| `traceroute 8.8.8.8` | Strada dei pacchetti (o `tracepath`) |
| `mtr 8.8.8.8` | Traceroute continuo con perdita di pacchetti per salto: ottimo |
| `dig google.it` | Interroga il DNS (`dig +short` solo la risposta) |
| `nslookup google.it` | Come su Windows |
| `ss -tulpn` | Porte in ascolto e programmi (sostituisce netstat) |
| `nc -zv 192.168.1.64 554` | Prova se una porta TCP risponde |
| `curl -I https://sito.it` | Intestazioni di una pagina web |
| `curl ifconfig.me` | Il mio IP pubblico |
| `wget URL` | Scarica un file |
| `nmcli` | Gestione rete su molte distribuzioni |
| `iperf3 -s` e `iperf3 -c IP` | Misura la velocità reale tra due PC della rete |

## Sistema

| Comando | Cosa fa |
|---|---|
| `uname -a` | Versione del sistema |
| `uptime` | Da quanto è acceso e carico |
| `df -h` | Spazio libero sui dischi |
| `du -sh cartella` | Quanto occupa una cartella |
| `free -h` | Memoria RAM |
| `top` o `htop` | Processi e consumo di CPU/RAM in tempo reale |
| `ps aux \| grep nome` | Trova un processo |
| `kill 1234` | Chiude il processo 1234 (`kill -9` a forza) |
| `systemctl status nome` | Stato di un servizio |
| `sudo systemctl restart nome` | Riavvia un servizio |
| `journalctl -u nome -f` | Registro di un servizio in tempo reale |
| `sudo reboot` | Riavvia |

## Permessi

```campi
- | tipo: - file, d cartella, l collegamento !grigio
rwx | proprietario: lettura, scrittura, esecuzione !rosso
r-x | gruppo !arancio
r-- | tutti gli altri !giallo
```

- `chmod 640 file`: proprietario legge e scrive, gruppo legge, gli altri niente.
- `chown nico:nico file`: cambia proprietario e gruppo.

## SSH: collegarsi agli apparati

| Comando | Cosa fa |
|---|---|
| `ssh admin@192.168.1.1` | Entra in un apparato |
| `ssh -p 2222 admin@host` | Porta diversa da 22 |
| `scp file.txt admin@host:/tmp/` | Copia un file verso l'apparato |
| `ssh-keygen -t ed25519` | Crea una coppia di chiavi per entrare senza password |

> [!consiglio]
> La prima volta che ti colleghi, SSH mostra l'«impronta» del server e chiede conferma. Se in futuro compare l'avviso che l'impronta è ==cambiata==, fermati: o l'apparato è stato reinstallato, o qualcuno si sta mettendo in mezzo.

## Concatenare comandi

- `|` passa l'uscita di un comando a un altro: `cat log | grep allarme | tail -20`.
- `>` scrive in un file (sovrascrive), `>>` aggiunge in fondo: `ping -c 100 8.8.8.8 > prova.txt`.
- `&&` esegue il secondo solo se il primo è riuscito: `sudo apt update && sudo apt upgrade`.
