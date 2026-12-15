---
data: 2026-12-15
tag: rete, osi, basi
---

# 02 · Le basi: rete, pacchetti e modelli a livelli

## Che cos'è una rete

Una rete è un insieme di dispositivi che si scambiano dati: PC, telefoni, stampanti, telecamere, centrali d'allarme, server. Per parlarsi devono rispettare delle regole comuni, chiamate ==protocolli==.

Un protocollo è come la procedura di una telefonata in centrale: chi chiama si presenta, dice il codice cliente, descrive l'evento, e l'operatore conferma di aver capito. Se uno dei due salta un passaggio, la comunicazione fallisce.

## I dati viaggiano a pacchetti

I dati non partono tutti in un blocco unico: vengono tagliati in ==pacchetti== (di solito al massimo circa 1500 byte ciascuno: questo limite si chiama ==MTU==). Ogni pacchetto porta con sé un'«etichetta» con mittente, destinatario e altre informazioni, come una busta.

Vantaggi:
- se un pacchetto si perde, si rimanda solo quello;
- tanti dispositivi possono usare la stessa linea alternando i pacchetti;
- pacchetti diversi possono anche fare strade diverse.

## I modelli a livelli

Per non dover risolvere tutto in un colpo solo, le reti sono costruite a ==livelli==: ogni livello fa un lavoro preciso e si appoggia su quello sotto. Esistono due modelli: il modello **OSI** (7 livelli, usato per ragionare e per parlare di problemi) e il modello **TCP/IP** (4 livelli, quello che si usa davvero).

```pila
7 · Applicazione | Quello che vede il programma: HTTP, DNS, email, SIA DC-09, RTSP !viola
6 · Presentazione | Formato e cifratura dei dati: TLS, compressione, codifica testo !viola
5 · Sessione | Apertura e chiusura del dialogo tra due programmi !viola
4 · Trasporto | TCP o UDP, porte, controllo che arrivi tutto !blu
3 · Rete | Indirizzi IP e router: trovare la strada tra reti diverse !verde
2 · Collegamento | Indirizzi MAC e switch: parlare dentro la stessa rete locale !giallo
1 · Fisico | Cavi, onde radio Wi-Fi, fibra, segnali elettrici e luci dei LED !arancio
```

Il modello TCP/IP raggruppa gli stessi compiti in quattro strati:

```pila
Applicazione | OSI 5-6-7: HTTP, DNS, SMTP, SSH, SIA DC-09 !viola
Trasporto | OSI 4: TCP, UDP !blu
Internet | OSI 3: IP, ICMP (il ping) !verde
Accesso alla rete | OSI 1-2: Ethernet, Wi-Fi, MAC !giallo
```

> [!consiglio]
> Quando qualcosa non va, i tecnici dicono «è un problema di livello 1» (cavo staccato, LED spento) o «di livello 3» (indirizzo IP sbagliato). Partire dal basso e salire è il metodo più veloce: lo vedrai nel capitolo 20.

## L'incapsulamento: la busta dentro la busta

Quando un programma invia un dato, ogni livello aggiunge la sua intestazione, come mettere una lettera in una busta, poi in un pacco, poi in un container. All'arrivo ogni livello toglie la sua.

```campi
Intestazione Ethernet | livello 2: MAC di mittente e destinatario sulla rete locale !giallo
Intestazione IP | livello 3: indirizzo IP di mittente e destinatario !verde
Intestazione TCP/UDP | livello 4: porta di origine e porta di destinazione !blu
Dati | livello 7: il contenuto vero, per esempio un evento d'allarme !viola
Coda Ethernet | controllo errori del pezzo di cavo !giallo
```

> [!esempio]
> Una centrale d'allarme invia «furto zona 15» con SIA DC-09. Il messaggio (livello 7) viene messo in un segmento TCP verso la porta del ricevitore (livello 4), poi in un pacchetto IP verso l'indirizzo pubblico della centrale operativa (livello 3), poi in una trama Ethernet verso il router di casa del cliente (livello 2), che lo trasforma in impulsi elettrici sul cavo (livello 1).

## Le unità di misura

- **bit (b)**: la cifra 0 o 1. Le velocità di rete si misurano in bit al secondo: ==Mbps== (milioni) e ==Gbps== (miliardi).
- **byte (B)**: 8 bit. I file si misurano in byte: KB, MB, GB, TB.
- Per passare da Mbps a MB/s si divide per 8: una connessione da 100 Mbps scarica al massimo circa 12,5 MB al secondo.

> [!attenzione]
> «Mb» e «MB» non sono la stessa cosa. Un contratto da «1 Gb» è un gigabit al secondo (circa 125 MB/s), non un gigabyte.

## Banda, latenza e perdita

```pila
Banda | Quanti dati passano al secondo: la larghezza del tubo (es. 100 Mbps) !blu
Latenza | Quanto tempo impiega un pacchetto ad arrivare: si misura in millisecondi con il ping !verde
Jitter | Quanto varia la latenza da un pacchetto all'altro: conta per voce e video !arancio
Perdita di pacchetti | Percentuale di pacchetti che non arrivano: sopra l'1-2% si notano problemi !rosso
```

Una linea può avere tanta banda ma latenza alta (per esempio un satellite) o poca banda ma latenza bassa. Per gli allarmi conta soprattutto che il messaggio arrivi presto e sempre; per le telecamere conta anche la banda.
