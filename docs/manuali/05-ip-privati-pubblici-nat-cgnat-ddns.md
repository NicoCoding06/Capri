---
data: 2026-12-15
tag: ip pubblico, nat, cgnat, ddns
---

# 05 · Indirizzi privati e pubblici, NAT, CGNAT e DDNS

## Due mondi di indirizzi

Gli indirizzi IPv4 sono circa 4,3 miliardi: troppo pochi per tutti i dispositivi del mondo. Per questo esistono due tipi di indirizzi.

```pila
IP pubblico | Unico in tutto il mondo, raggiungibile da internet. Lo assegna l'operatore al tuo router !blu
IP privato | Valido solo dentro una LAN. Si ripete in milioni di case: 192.168.1.20 esiste ovunque !verde
```

## Gli intervalli privati (da sapere a memoria)

| Intervallo | CIDR | Dove si trova |
|---|---|---|
| 10.0.0.0 - 10.255.255.255 | 10.0.0.0/8 | Aziende, VPN |
| 172.16.0.0 - 172.31.255.255 | 172.16.0.0/12 | Aziende, Docker |
| 192.168.0.0 - 192.168.255.255 | 192.168.0.0/16 | Case e piccoli uffici |
| 100.64.0.0 - 100.127.255.255 | 100.64.0.0/10 | CGNAT degli operatori (e Tailscale) |

Tutto il resto, tolti pochi indirizzi speciali, è pubblico.

> [!consiglio]
> Per sapere l'IP pubblico di un posto, da un PC di quella rete apri un sito come «whatismyip» o scrivi nel terminale `curl ifconfig.me`. Il router mostra invece l'«IP WAN»: se i due non coincidono, sei dietro CGNAT (vedi sotto).

## NAT: tanti dispositivi, un solo indirizzo pubblico

Il router fa il ==NAT== (Network Address Translation): quando un dispositivo della LAN esce su internet, il router sostituisce l'indirizzo privato con il proprio pubblico e si annota la corrispondenza, così sa a chi restituire la risposta.

```schema
[📷 Telecamera|192.168.1.64] --> {Router NAT|privato → 151.38.12.7} ==> (☁️ Cloud del produttore)
[💻 PC|192.168.1.20] --> {Router NAT|privato → 151.38.12.7} ==> (☁️ Sito web)
```

Conseguenza fondamentale:
- ==dall'interno verso l'esterno== funziona sempre: il router ricorda chi ha chiesto cosa;
- ==dall'esterno verso l'interno== il router non sa a chi mandare un pacchetto non richiesto, quindi lo scarta.

Per questo, per raggiungere da fuori un DVR in casa del cliente, servono un ==port forwarding== (capitolo 09), una ==VPN== (capitolo 10) oppure il ==cloud P2P== del produttore, dove è il dispositivo a collegarsi verso l'esterno.

> [!nota]
> Le centrali d'allarme su IP non hanno questo problema: sono loro a chiamare il ricevitore della centrale operativa (traffico in uscita), quindi passano il NAT senza configurare niente sul router del cliente.

## CGNAT: il NAT dell'operatore

Molti operatori, soprattutto su 4G/5G, FWA e alcune fibre, non danno più un IP pubblico al router del cliente, ma un indirizzo privato della loro rete (spesso `100.64.x.x` - `100.127.x.x`). Il NAT lo fanno loro, in centrale, per migliaia di clienti insieme: si chiama ==CGNAT== (Carrier-Grade NAT).

```schema
[📷 DVR|192.168.1.100] --> [Router cliente|WAN 100.72.4.19] --> {NAT operatore|pubblico condiviso} ==> (☁️ Internet)
```

> [!attenzione]
> Dietro CGNAT il port forwarding ==non funziona==, perché l'operatore non inoltra niente verso il tuo router. Soluzioni: chiedere all'operatore un IP pubblico (a volte statico, spesso a pagamento), usare il P2P/cloud del produttore, oppure una VPN in uscita (Tailscale, WireGuard verso un server, router con VPN).

## IP statico e IP dinamico

- **Pubblico dinamico**: l'operatore può cambiarlo a ogni riavvio o periodicamente. Gratuito, ma l'indirizzo «scappa».
- **Pubblico statico**: sempre lo stesso. Serve per server, VPN site-to-site, ricevitori d'allarme e regole firewall basate sull'IP.
- **Privato statico** (o «riservato»): l'indirizzo fisso dentro la LAN. Da dare sempre a DVR, NVR, telecamere, centrali, stampanti.

## DDNS: un nome che segue l'IP dinamico

Il ==DDNS== (DNS dinamico) collega un nome fisso, per esempio `negoziorossi.ddns.net`, all'IP pubblico che cambia. Il router o il DVR avvisano il servizio DDNS ogni volta che l'IP cambia.

```schema
[Router o DVR] --«il mio IP ora è 151.38.12.7»--> {Servizio DDNS} <--«dove sta negoziorossi?»-- [📱 App]
```

> [!consiglio]
> Il DDNS non serve a niente dietro CGNAT: punterebbe all'IP pubblico dell'operatore, condiviso con altri. Prima di configurarlo verifica che l'IP WAN del router sia davvero pubblico.
