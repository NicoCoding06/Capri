---
data: 2026-12-15
tag: tcp, udp, porte
---

# 08 · TCP, UDP e le porte

## Le porte: gli interni di un centralino

L'indirizzo IP porta un pacchetto al ==dispositivo== giusto. Ma su un dispositivo girano tanti programmi: chi riceve il pacchetto? Lo dice la ==porta==, un numero da 0 a 65535. È come l'interno di un centralino: il numero principale è l'IP, l'interno è la porta.

```campi
192.168.1.64 | indirizzo IP: quale dispositivo !verde
: | separatore !grigio
554 | porta: quale servizio su quel dispositivo (qui lo streaming RTSP) !blu
```

L'insieme IP + porta + protocollo si chiama ==socket==. Ogni connessione ha una porta di destinazione nota (es. 443) e una porta di origine scelta a caso dal mittente (es. 52814).

## Le tre fasce di porte

```pila
0 - 1023 · Ben note | Servizi standard: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS !blu
1024 - 49151 · Registrate | Programmi e produttori: 3389 RDP, 8000 Hikvision, 37777 Dahua !verde
49152 - 65535 · Dinamiche | Porte di origine scelte al momento dal sistema !grigio
```

## TCP e UDP

| | TCP | UDP |
|---|---|---|
| Connessione | Sì: prima si stringono la mano | No: si spedisce e basta |
| Arrivo garantito | Sì, con conferme e ritrasmissioni | No |
| Ordine | Garantito | Non garantito |
| Velocità | Un po' più lento | Più veloce e leggero |
| Usato per | Web, email, SSH, SIA DC-09 su TCP | DNS, video in diretta, VoIP, NTP, DC-09 su UDP |

### La stretta di mano di TCP

```schema
[💻 Client] --1 SYN: vorrei parlare--> [🖥️ Server]
[💻 Client] <--2 SYN-ACK: va bene-- [🖥️ Server]
[💻 Client] --3 ACK: cominciamo--> [🖥️ Server]
```

Se al SYN non risponde nessuno, la porta è ==filtrata== (un firewall butta via il pacchetto). Se risponde un rifiuto (RST), la porta è ==chiusa== (nessun programma in ascolto). Se completa la stretta di mano, la porta è ==aperta==.

## Le porte da conoscere

| Porta | Protocollo | Servizio |
|---|---|---|
| 20, 21 | TCP | FTP (trasferimento file, non cifrato) |
| 22 | TCP | SSH e SFTP (accesso remoto e file cifrati) |
| 23 | TCP | Telnet (non cifrato: da evitare) |
| 25 | TCP | SMTP tra server di posta |
| 53 | UDP e TCP | DNS |
| 67, 68 | UDP | DHCP |
| 69 | UDP | TFTP (aggiornamenti firmware, telefoni IP) |
| 80 | TCP | HTTP (web non cifrato, pannelli di apparati) |
| 110, 995 | TCP | POP3, POP3 cifrato |
| 123 | UDP | NTP (ora esatta) |
| 143, 993 | TCP | IMAP, IMAP cifrato |
| 161, 162 | UDP | SNMP (monitoraggio apparati) |
| 389, 636 | TCP | LDAP, LDAP cifrato (Active Directory) |
| 443 | TCP (e UDP) | HTTPS |
| 445 | TCP | SMB: cartelle condivise Windows |
| 465, 587 | TCP | Invio posta cifrato dai client |
| 514 | UDP | Syslog (registri di apparati) |
| 554 | TCP | RTSP (video delle telecamere) |
| 1194 | UDP | OpenVPN (predefinita) |
| 1883, 8883 | TCP | MQTT, MQTT cifrato (IoT) |
| 3389 | TCP | Desktop remoto Windows (RDP) |
| 3702 | UDP | WS-Discovery (ricerca ONVIF delle telecamere) |
| 5060, 5061 | UDP e TCP | SIP (telefonia VoIP) |
| 8000 | TCP | Porta «server» dei dispositivi Hikvision |
| 8080, 8443 | TCP | Web alternativi |
| 9100 | TCP | Stampa diretta (RAW) |
| 37777 | TCP | Porta dei dispositivi Dahua |
| 51820 | UDP | WireGuard (predefinita) |

> [!nota]
> Il SIA DC-09 non ha una porta fissa nello standard: la decide la centrale operativa sul suo ricevitore e va impostata uguale sulla centrale d'allarme del cliente, insieme a indirizzo, numero di account e chiave.

> [!attenzione]
> Le porte predefinite le conoscono anche gli attaccanti. Esporre su internet le porte 23, 445, 3389 o i pannelli web delle telecamere significa ricevere tentativi di accesso automatici entro pochi minuti. Meglio una VPN (capitolo 10).

## Come provare se una porta risponde

- Windows PowerShell: `Test-NetConnection 192.168.1.64 -Port 554` (guarda «TcpTestSucceeded: True»).
- Linux e macOS: `nc -zv 192.168.1.64 554`.
- Da qualsiasi PC con lo strumento installato: `nmap -p 554,80,8000 192.168.1.64`.
- Vedere quali porte sono aperte sul proprio PC: `netstat -ano` (Windows) o `ss -tulpn` (Linux).

> [!consiglio]
> Ricorda che questi test provano solo il ==TCP==. Una porta UDP (per esempio un ricevitore DC-09 in UDP) non risponde alla stretta di mano: per provarla serve un programma che invia un messaggio vero, come Packet Sender (capitolo 21).
