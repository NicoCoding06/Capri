---
data: 2026-12-15
tag: strumenti, software, tool
---

# 21 · La cassetta degli attrezzi: strumenti utili

Programmi e servizi che conviene avere a portata di mano. Quasi tutti sono gratuiti o hanno una versione gratuita. Scaricali ==sempre dal sito ufficiale== del produttore.

## Scoprire cosa c'è in rete

| Strumento | A cosa serve |
|---|---|
| Advanced IP Scanner | Elenca tutti i dispositivi di una rete con IP, nome, MAC e produttore. Semplicissimo (Windows) |
| Angry IP Scanner | Simile, anche per Linux e macOS |
| Nmap / Zenmap | Lo scanner professionale: dispositivi, porte aperte, servizi. Esempio: `nmap -sn 192.168.1.0/24` |
| Hikvision SADP | Trova i dispositivi Hikvision in rete, anche con IP sconosciuto, e permette di cambiarne l'IP o attivarli |
| Dahua ConfigTool | Lo stesso per i dispositivi Dahua |
| ONVIF Device Manager | Trova telecamere ONVIF di qualsiasi marca, mostra il video e le impostazioni |

> [!attenzione]
> Fai scansioni di rete ==solo su reti che gestisci o con autorizzazione==: su reti altrui sono considerate attività ostili e possono far scattare gli allarmi del loro firewall.

## Analizzare il traffico

| Strumento | A cosa serve |
|---|---|
| Wireshark | Cattura e mostra ogni pacchetto. Per capire davvero cosa passa (DHCP, DNS, un messaggio DC-09, una telecamera che non risponde) |
| tcpdump | La versione da terminale Linux, anche su router e server |
| Packet Sender | Invia e riceve messaggi TCP/UDP a mano: utile per provare un ricevitore o una porta UDP |
| Hercules (HW-group) | Terminale TCP/UDP/seriale molto usato nel mondo della sicurezza |

> [!consiglio]
> In Wireshark i filtri salvano la vita: `ip.addr == 192.168.1.64` (solo quel dispositivo), `dns`, `dhcp`, `tcp.port == 554`, `tcp.flags.reset == 1` (connessioni rifiutate).

## Collegarsi agli apparati

| Strumento | A cosa serve |
|---|---|
| PuTTY | SSH, Telnet e seriale su Windows (oggi c'è anche `ssh` direttamente nel terminale) |
| WinSCP / FileZilla | Trasferire file via SFTP o FTP |
| mRemoteNG / Remote Desktop Manager | Tante connessioni RDP, SSH, VNC organizzate in schede |
| Desktop remoto (mstsc) | Il client RDP integrato in Windows |
| AnyDesk / TeamViewer / RustDesk | Assistenza remota su PC dei clienti, con il loro consenso |
| Tailscale / WireGuard | VPN semplici per raggiungere reti remote (capitolo 10) |

## Video e telecamere

| Strumento | A cosa serve |
|---|---|
| VLC | Apre i flussi RTSP: test veloce di una telecamera |
| iVMS-4200 / Hik-Connect | Software e app Hikvision |
| SmartPSS / DMSS | Software e app Dahua |
| ONVIF Device Manager | Vedi sopra: test multi-marca |

## Misurare la connessione

| Strumento | A cosa serve |
|---|---|
| speedtest.net / fast.com | Velocità verso internet (fai il test via cavo) |
| iperf3 | Velocità reale tra due PC della stessa rete o tra due sedi |
| WinMTR / mtr | Traceroute continuo con perdita di pacchetti per salto |
| WiFi Analyzer (Android), NetSpot | Canali Wi-Fi occupati e potenza del segnale |

## Controlli online

| Servizio | A cosa serve |
|---|---|
| whatismyip / ifconfig.me | Il tuo IP pubblico |
| MXToolbox | DNS, record MX, SPF, DKIM, DMARC, liste nere della posta |
| DNSChecker | Come si vede un record DNS da tutto il mondo (propagazione) |
| Calcolatori di sottoreti (es. «subnet calculator», `ipcalc` su Linux) | Rete, broadcast, intervallo di una CIDR |
| Have I Been Pwned | Se un'email compare in furti di dati noti |
| VirusTotal | Analizza un file o un link sospetto con decine di antivirus |

## Il PC del tecnico

| Strumento | A cosa serve |
|---|---|
| Notepad++ / VS Code | Editor di testo per configurazioni, registri, script |
| 7-Zip | Archivi zip, 7z, rar |
| Sysinternals (Process Explorer, Autoruns, TCPView) | Strumenti Microsoft per capire cosa gira su un PC e cosa si avvia da solo |
| CrystalDiskInfo | Salute dei dischi (stato SMART) |
| Rufus / Ventoy | Chiavette USB avviabili per installare o riparare sistemi |
| Bitwarden / KeePass | Gestore di password (capitolo 24) |

## Attrezzi fisici

```pila
Tester per cavi di rete | Continuità e ordine dei fili, a volte anche lunghezza !blu
Crimpatrice e connettori RJ45 | Rifare un cavo sul posto !verde
Tester PoE | Dice se una porta fornisce corrente e quanta !arancio
Adattatore USB-Ethernet | Per collegarsi direttamente a un apparato dal portatile !viola
Cavo console seriale (USB-RJ45) | Per configurare switch e firewall senza rete !grigio
Monitor di prova per TVCC | Vede il video della telecamera direttamente sul palo o in quadro !rosso
```

> [!consiglio]
> Tieni sul portatile una cartella «Kit tecnico» con installatori, firmware, manuali PDF degli apparati più comuni e un file di testo con le configurazioni tipo. Sul posto spesso non c'è internet.
