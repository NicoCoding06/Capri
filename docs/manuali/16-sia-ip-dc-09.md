---
data: 2026-12-15
tag: sia ip, dc-09, allarmi, centrale operativa
---

# 16 · SIA IP (SIA DC-09) passo passo

## Che cos'è

==SIA DC-09== (detto anche «SIA IP») è lo standard per trasmettere gli eventi d'allarme ==su rete IP== invece che sulla linea telefonica. Non inventa nuovi codici: è una «busta» che trasporta dentro di sé un evento in formato ==Contact ID== o ==SIA==, con in più numero di sequenza, controllo d'integrità, ora e, se serve, cifratura.

```schema
[🚨 Centrale|cliente] ==messaggio DC-09 su TCP o UDP==> {📥 Ricevitore IP|centrale operativa}
[🚨 Centrale|cliente] <--ACK con lo stesso numero di sequenza-- {📥 Ricevitore IP|centrale operativa}
```

## Anatomia di un messaggio

Ecco un vero messaggio DC-09 (non cifrato) che trasporta un furto in formato SIA:

```campi
<LF> | inizio del messaggio (carattere «a capo») !grigio
8ED1 | CRC: controllo d'integrità a 16 bit, in 4 caratteri esadecimali !giallo
003C | lunghezza: 0 + 3 cifre esadecimali (qui 60 caratteri) !arancio
"SIA-DCS" | ID: che formato c'è dentro (SIA) !rosso
0002 | sequenza: numero del messaggio, da 0001 a 9999 !viola
R1 | numero del ricevitore (facoltativo) !blu
L1 | prefisso di linea / account !blu
#1234 | numero di account del cliente !verde
[#1234|Nri1/BA001] | dati: l'evento vero e proprio, tra parentesi quadre !rosso
_14:12:04,12-15-2026 | ora e data in UTC (formato mese-giorno-anno) !grigio
<CR> | fine del messaggio !grigio
```

Un furto in formato Contact ID (zona 15, come nell'esempio del capitolo 15) cambia solo l'ID e i dati:

```
<LF>6029003D"ADM-CID"0003R1L1#1234[#1234|1130 01 015]_14:12:09,12-15-2026<CR>
```

> [!nota]
> Il ==CRC== e la ==lunghezza== si calcolano sulla parte che va dalle virgolette dell'ID fino a prima del carattere finale. Se un solo carattere si corrompe, il CRC non torna e il ricevitore scarta il messaggio.

## I tipi di messaggio (ID)

| ID | Significato |
|---|---|
| `"SIA-DCS"` | Evento in formato SIA |
| `"ADM-CID"` | Evento in formato Contact ID |
| `"NULL"` | Messaggio di supervisione (polling): «sono vivo», senza evento |
| `"*SIA-DCS"`, `"*ADM-CID"` | Con l'asterisco: messaggio ==cifrato== |
| `"ACK"` | Risposta del ricevitore: ricevuto e accettato |
| `"NAK"` | Risposta del ricevitore: rifiutato, di solito per ora sbagliata (manda la sua ora) |
| `"DUH"` | Risposta del ricevitore: non ho capito il formato |

## Il dialogo

```schema
[🚨 Centrale] --1 "SIA-DCS" sequenza 0002--> {📥 Ricevitore}
[🚨 Centrale] <--2 "ACK" sequenza 0002-- {📥 Ricevitore}
v se l'ACK non arriva entro qualche secondo
[🚨 Centrale] --3 ripete lo stesso messaggio, poi prova il percorso di riserva--> [📥 Ricevitore di backup]
```

Il ==numero di sequenza== serve a collegare ogni ACK al suo messaggio: su internet un pacchetto può arrivare in ritardo, e senza sequenza la centrale potrebbe credere confermato un evento che invece si è perso.

## Supervisione (polling)

A intervalli regolari la centrale invia un messaggio `"NULL"` senza evento:

```
<LF>BABC0029"NULL"0004R1L1#1234[]_14:15:00,12-15-2026<CR>
```

Se il ricevitore non riceve niente per più dell'intervallo concordato, genera un evento di ==mancata supervisione== («perdita di comunicazione») e l'operatore deve verificare: linea internet del cliente caduta, router spento, centrale guasta, oppure sabotaggio. Gli intervalli si scelgono in base alla categoria richiesta (capitolo 17).

## Cifratura

Con la cifratura attiva (`*` davanti all'ID) la parte dati viene cifrata con ==AES== (chiavi da 128, 192 o 256 bit) usando una chiave condivisa tra centrale del cliente e ricevitore.

> [!attenzione]
> Con la cifratura l'==ora== è obbligatoria e viene controllata: un messaggio con ora troppo lontana da quella del ricevitore viene rifiutato con NAK. Serve a impedire che qualcuno registri un messaggio valido e lo «rigiochi» più tardi. Una centrale con l'orologio sballato può smettere di comunicare: controlla l'ora quando vedi molti NAK.

## TCP o UDP

| | TCP | UDP |
|---|---|---|
| Pro | La connessione conferma che il ricevitore è raggiungibile | Leggero, ideale per polling frequenti e SIM a consumo |
| Contro | Più traffico per ogni messaggio | Nessuna connessione: conta solo l'ACK DC-09 |

## Cosa configurare sulla centrale del cliente

```pila
Indirizzo del ricevitore | IP pubblico o nome DNS della centrale operativa, principale e di riserva !blu
Porta e protocollo | Quelli del ricevitore (TCP o UDP): li decide la centrale operativa !blu
Numero di account | Il codice cliente: deve corrispondere all'anagrafica nel software di gestione !verde
Formato | SIA-DCS o ADM-CID !viola
Chiave di cifratura | Se usata: identica sui due lati, in esadecimale !rosso
Intervallo di supervisione | Ogni quanto inviare il NULL: es. 90 s, 3 min, 30 min, 25 h !arancio
Ora / NTP | Corretta, altrimenti NAK con cifratura attiva !grigio
```

## Diagnosi rapida

| Sintomo | Cause probabili |
|---|---|
| Nessun messaggio arriva | IP o porta sbagliati, firewall della centrale operativa, linea del cliente assente |
| Arriva in ricevitore ma «cliente sconosciuto» | Numero di account non corrispondente in anagrafica |
| Tanti NAK | Ora della centrale sbagliata |
| DUH | Formato non supportato o non abilitato sul ricevitore |
| Messaggi illeggibili / scartati | Chiave di cifratura diversa sui due lati |
| Mancate supervisioni a intermittenza | Connessione instabile, router che si riavvia, intervallo troppo stretto per la linea |

> [!consiglio]
> Per provare un ricevitore senza una centrale vera, si può inviare un messaggio DC-09 costruito a mano con un programma come ==Packet Sender== (capitolo 21). Va fatto solo su ricevitori di prova o d'accordo con chi gestisce la centrale operativa, per non creare allarmi finti su clienti veri.
