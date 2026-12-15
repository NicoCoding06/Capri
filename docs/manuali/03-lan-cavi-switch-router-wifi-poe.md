---
data: 2026-12-15
tag: lan, switch, wifi, poe, cavi
---

# 03 · La rete locale (LAN): cavi, switch, router, Wi-Fi, PoE

## LAN e WAN

- ==LAN== (Local Area Network): la rete di un edificio, di un ufficio o di una casa. Dispositivi vicini, collegati da cavi o Wi-Fi.
- ==WAN== (Wide Area Network): la rete che collega luoghi lontani. Internet è la WAN più grande.

Il ==router== è il confine tra le due.

```schema
[[💻 PC;📷 Telecamera;🚨 Centrale allarme;🖨️ Stampante]] <--LAN--> [Switch] <--> {Router|confine LAN/WAN} ==WAN==> (☁️ Internet)
```

## Gli apparati, uno per uno

```pila
Scheda di rete (NIC) | Dentro ogni dispositivo: ha un indirizzo MAC unico !grigio
Switch | Collega i dispositivi della stessa LAN e manda ogni trama solo alla porta giusta, grazie al MAC !giallo
Router | Collega reti diverse (LAN e internet) e sceglie la strada dei pacchetti, grazie all'IP !verde
Access point | Aggiunge il Wi-Fi a una rete cablata !blu
Modem / ONT | Traduce il segnale della linea dell'operatore (rame, fibra, 4G) in Ethernet !arancio
Firewall | Decide quali comunicazioni lasciar passare: spesso è dentro il router !rosso
```

> [!nota]
> Il «router di casa» fornito dall'operatore è in realtà un apparato tutto-in-uno: modem, router, switch a 4 porte, access point Wi-Fi, firewall, server DHCP e spesso anche centralino telefonico.

## L'indirizzo MAC

Ogni scheda di rete ha un indirizzo fisico di 48 bit, scritto in esadecimale, per esempio `3C:52:82:1A:9F:04`.

```campi
3C:52:82 | OUI: identifica il produttore della scheda !blu
1A:9F:04 | numero di serie scelto dal produttore !verde
```

Lo switch impara quali MAC stanno dietro ogni sua porta e tiene una tabella (tabella MAC). Il MAC vale solo dentro la LAN: quando un pacchetto attraversa un router, il MAC viene sostituito, l'IP no.

> [!consiglio]
> Dai primi 3 byte del MAC puoi capire la marca di un dispositivo sconosciuto in rete: strumenti come Advanced IP Scanner lo fanno da soli. Utile per trovare «quella telecamera Hikvision» in mezzo a 50 dispositivi.

## ARP: da IP a MAC

Quando un PC vuole parlare con `192.168.1.50` nella stessa rete, deve conoscerne il MAC. Usa ==ARP==: urla a tutta la rete «chi ha 192.168.1.50?» e il dispositivo giusto risponde con il suo MAC. La risposta resta in memoria per un po' (cache ARP: comando `arp -a`).

## Cavi Ethernet

| Categoria | Velocità tipica | Note |
|---|---|---|
| Cat 5e | 1 Gbps | Il minimo oggi accettabile |
| Cat 6 | 1 Gbps (10 Gbps fino a circa 55 m) | Lo standard per impianti nuovi |
| Cat 6A | 10 Gbps fino a 100 m | Più spesso e rigido |
| Fibra ottica | da 1 a 100 Gbps e oltre | Lunghe distanze, nessun disturbo elettrico |

> [!attenzione]
> Un collegamento in rame Ethernet arriva al massimo a ==100 metri== (circa 90 m di cavo fisso più le bretelle). Oltre servono uno switch intermedio, un estensore o la fibra. Molti problemi «strani» di telecamere lontane nascono da qui.

### Colori dei fili: standard T568B

Il connettore è l'RJ45. Lo standard più usato in Italia è il ==T568B== (pin 1 a sinistra guardando il connettore con la linguetta verso il basso):

```campi
1 | bianco-arancio !arancio+bianco
2 | arancio !arancio
3 | bianco-verde !verde+bianco
4 | blu !blu
5 | bianco-blu !blu+bianco
6 | verde !verde
7 | bianco-marrone !marrone+bianco
8 | marrone !marrone
```

Se entrambe le estremità sono crimpate uguali il cavo è «dritto», che è quello che serve quasi sempre. Oggi le schede riconoscono da sole il verso (Auto-MDIX), quindi il cavo «incrociato» non serve più.

> [!consiglio]
> Un tester per cavi da pochi euro ti dice in 5 secondi se un filo è interrotto o invertito. Se il LED della porta è spento o la velocità è bloccata a 100 Mbps invece di 1 Gbps, sospetta prima il cavo o il connettore.

## Wi-Fi

| Banda | Pro | Contro |
|---|---|---|
| 2,4 GHz | Arriva più lontano e passa meglio i muri | Più lenta e affollata, pochi canali |
| 5 GHz | Molto più veloce, tanti canali | Portata minore |
| 6 GHz (Wi-Fi 6E e 7) | Velocissima e libera | Portata ancora minore, serve hardware recente |

- Generazioni: Wi-Fi 4 = 802.11n, Wi-Fi 5 = 802.11ac, Wi-Fi 6 = 802.11ax, Wi-Fi 7 = 802.11be.
- A 2,4 GHz i canali che non si sovrappongono sono ==1, 6 e 11==: usa uno di questi.
- Il nome della rete è l'==SSID==. La protezione da usare è WPA2 o meglio WPA3, mai WEP né reti aperte.

> [!attenzione]
> Molte telecamere e centrali economiche funzionano solo a 2,4 GHz. Se un dispositivo non vede la rete, controlla che il router trasmetta anche a 2,4 GHz e che l'SSID non sia unico per le due bande.

## PoE: corrente sul cavo di rete

Con il ==PoE== (Power over Ethernet) lo stesso cavo porta dati ed alimentazione: niente alimentatore vicino a telecamere, access point e telefoni IP.

| Standard | Potenza all'uscita dello switch | Potenza garantita al dispositivo | Uso tipico |
|---|---|---|---|
| 802.3af (PoE) | 15,4 W | 12,95 W | Telecamere fisse, telefoni |
| 802.3at (PoE+) | 30 W | 25,5 W | Access point, telecamere con IR potenti |
| 802.3bt Tipo 3 | 60 W | 51 W | Telecamere PTZ, piccoli apparati |
| 802.3bt Tipo 4 | 90 W | 71,3 W | PTZ con riscaldatore, display |

```schema
[Switch PoE|budget 120 W] --dati + corrente--> [[📷 Telecamera|6 W;📷 Telecamera PTZ|25 W;📡 Access point|13 W]]
```

> [!attenzione]
> Ogni switch PoE ha un ==budget== totale (per esempio 65 W o 120 W). Se la somma dei consumi lo supera, alcune porte si spengono, spesso di notte quando gli infrarossi delle telecamere si accendono e consumano di più.
