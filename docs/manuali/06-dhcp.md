---
data: 2026-12-15
tag: dhcp, ip
---

# 06 · DHCP: chi dà gli indirizzi

## A cosa serve

Configurare a mano indirizzo, maschera, gateway e DNS su ogni dispositivo sarebbe lento e pieno di errori. Il ==DHCP== (Dynamic Host Configuration Protocol) lo fa da solo: un server (quasi sempre il router) «presta» un indirizzo a chi si collega.

Il prestito si chiama ==lease== e dura un tempo stabilito (spesso da qualche ora a qualche giorno). Prima della scadenza il dispositivo lo rinnova.

## Il dialogo DORA

```schema
[💻 Nuovo dispositivo] --1 Discover: c'è un DHCP?--> {Router DHCP}
[💻 Nuovo dispositivo] <--2 Offer: ti propongo .57-- {Router DHCP}
[💻 Nuovo dispositivo] --3 Request: accetto .57--> {Router DHCP}
[💻 Nuovo dispositivo] <--4 Ack: confermato per 24 h-- {Router DHCP}
```

Discover, Offer, Request, Acknowledge: per questo si chiama ==DORA==. Usa UDP, porte 67 (server) e 68 (client).

## Cosa consegna il DHCP

```campi
192.168.1.57 | indirizzo IP del dispositivo !verde
255.255.255.0 | subnet mask !blu
192.168.1.1 | gateway predefinito !giallo
192.168.1.1 / 8.8.8.8 | server DNS !viola
24 h | durata del prestito !grigio
```

## Indirizzo fisso: due modi

| Modo | Come | Pro | Contro |
|---|---|---|---|
| IP statico sul dispositivo | Lo scrivi nel menu di rete del DVR o della telecamera | Funziona anche se il DHCP si rompe | Rischio di conflitto se il DHCP assegna lo stesso IP a un altro |
| Prenotazione DHCP | Sul router associ un MAC a un IP | Tutto si gestisce in un posto | Se cambi router devi rifarle |

> [!consiglio]
> Se metti IP statici a mano, scegli indirizzi ==fuori dall'intervallo del DHCP==. Esempio: DHCP da `.100` a `.199`, apparati fissi da `.2` a `.99`. Così non ci saranno mai due dispositivi con lo stesso indirizzo.

> [!attenzione]
> Il ==conflitto di IP== (due dispositivi con lo stesso indirizzo) causa disconnessioni a intermittenza difficili da capire: funziona, poi no, poi di nuovo sì. Windows a volte lo segnala; altrimenti cerca con `arp -a` se lo stesso IP compare con MAC diversi nel tempo.

## Due DHCP nella stessa rete

Se qualcuno collega alla LAN un secondo router con il DHCP acceso (per esempio un router Wi-Fi comprato al supermercato), i dispositivi possono prendere indirizzi da quello sbagliato, magari di un'altra rete come `192.168.0.x`. Sintomi: alcuni PC funzionano, altri no.

> [!consiglio]
> Un router aggiunto solo per avere Wi-Fi va messo in modalità ==access point== (o con DHCP spento), collegato con una porta LAN, non la WAN.

## Comandi utili

- Windows: `ipconfig /all` (vedi chi è il server DHCP e quando scade il lease), `ipconfig /release` e `ipconfig /renew` (restituisci e richiedi l'indirizzo).
- Linux: `ip a` per vedere l'indirizzo, `sudo dhclient -r` e `sudo dhclient` (o riavviare la connessione con `nmcli`).
