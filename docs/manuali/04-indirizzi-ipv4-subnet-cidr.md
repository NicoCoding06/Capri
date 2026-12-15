---
data: 2026-12-15
tag: ip, subnet, cidr
---

# 04 · Indirizzi IPv4, subnet mask e CIDR

## L'indirizzo IP

Ogni dispositivo in una rete IP ha un indirizzo, come un numero civico. Un indirizzo ==IPv4== è fatto di 32 bit, scritti come 4 numeri da 0 a 255 separati da punti: `192.168.1.20`.

Ogni numero (ottetto) vale 8 bit:

```campi
192 | 11000000 !blu
168 | 10101000 !blu
1 | 00000001 !blu
20 | 00010100 !verde
```

Un indirizzo ha due parti: la ==parte di rete== (uguale per tutti i dispositivi della stessa rete) e la ==parte host== (il numero del singolo dispositivo). Chi decide dove finisce una e comincia l'altra è la subnet mask.

## Subnet mask e notazione CIDR

La ==subnet mask== ha i bit a 1 sulla parte di rete e a 0 sulla parte host. La notazione ==CIDR== scrive semplicemente quanti bit sono a 1, dopo una barra.

```campi
192.168.1.20/24 | indirizzo con la sua maschera in forma breve !viola
255.255.255.0 | la stessa maschera scritta per esteso: 24 bit a 1 !blu
192.168.1.0 | indirizzo di rete: il nome della rete, non si assegna !grigio
192.168.1.1 - 254 | indirizzi utilizzabili dai dispositivi: 254 !verde
192.168.1.255 | broadcast: «a tutti», non si assegna !rosso
```

## Le maschere che incontrerai davvero

| CIDR | Maschera | Indirizzi utilizzabili | Dove la trovi |
|---|---|---|---|
| /8 | 255.0.0.0 | 16.777.214 | Reti 10.x molto grandi |
| /16 | 255.255.0.0 | 65.534 | Reti aziendali grandi |
| /24 | 255.255.255.0 | 254 | Quasi ogni casa e piccolo ufficio |
| /25 | 255.255.255.128 | 126 | Mezza /24 |
| /26 | 255.255.255.192 | 62 | Un quarto di /24 |
| /27 | 255.255.255.224 | 30 | Piccoli segmenti |
| /28 | 255.255.255.240 | 14 | Blocchi di IP pubblici statici |
| /29 | 255.255.255.248 | 6 | IP pubblici statici dati dall'operatore |
| /30 | 255.255.255.252 | 2 | Collegamenti punto-punto tra router |
| /32 | 255.255.255.255 | 1 | Un singolo indirizzo preciso |

> [!consiglio]
> Formula veloce: indirizzi utilizzabili = 2 elevato al numero di bit host, meno 2. Con /24 restano 8 bit host: 2⁸ = 256, meno rete e broadcast = 254.

## Calcolare una sottorete passo passo

> [!esempio]
> Una telecamera ha `192.168.10.75/26`. In che rete sta?
> 1. /26 significa che l'ultimo ottetto ha 2 bit di rete: i blocchi sono da 256 / 4 = 64 indirizzi.
> 2. I blocchi sono 0-63, 64-127, 128-191, 192-255.
> 3. 75 sta nel blocco 64-127.
> 4. Rete: `192.168.10.64`, broadcast: `192.168.10.127`, utilizzabili da `.65` a `.126`.
> 5. Un PC con `192.168.10.130/26` è in un'altra rete: per parlarsi serve un router.

## Il gateway predefinito

Quando un dispositivo deve raggiungere un indirizzo ==fuori dalla sua rete==, manda il pacchetto al ==gateway predefinito==: di solito il router, spesso con indirizzo `.1` o `.254`.

```schema
[💻 PC|192.168.1.20/24] --stessa rete: diretto--> [🖨️ Stampante|192.168.1.30]
[💻 PC|192.168.1.20/24] --altra rete: via gateway--> {Router|gateway 192.168.1.1} ==> (☁️ 8.8.8.8)
```

Le tre cose da configurare su un dispositivo con IP fisso sono sempre: ==indirizzo, maschera, gateway== (più i DNS, capitolo 07).

> [!attenzione]
> Errore classico: telecamera con IP giusto ma gateway sbagliato o vuoto. Dalla LAN si vede benissimo, ma non esce su internet: niente cloud, niente notifiche, niente ora dal server NTP. Se un dispositivo «si vede in locale ma non da fuori», controlla subito il gateway.

## Indirizzi speciali da riconoscere

| Indirizzo | Significato |
|---|---|
| `127.0.0.1` | Il dispositivo stesso (localhost, loopback) |
| `0.0.0.0` | «Nessun indirizzo» oppure «tutti gli indirizzi» di questo dispositivo |
| `169.254.x.x` | APIPA: il dispositivo non ha ricevuto un indirizzo dal DHCP e se ne è dato uno da solo |
| `255.255.255.255` | Broadcast verso tutta la rete locale |
| `224.0.0.0` - `239.255.255.255` | Multicast: un mittente, tanti destinatari scelti |
| `8.8.8.8`, `1.1.1.1` | Server DNS pubblici di Google e Cloudflare: comodi per i test |

> [!consiglio]
> Un PC con indirizzo `169.254.…` sta dicendo: «il cavo c'è, ma nessuno mi ha dato un indirizzo». Controlla il server DHCP (di solito il router) o la porta dello switch.

## Le classi (storia)

Prima del CIDR gli indirizzi si dividevano in classi A (/8), B (/16) e C (/24). Oggi non si usano più, ma qualcuno dice ancora «una classe C» per intendere una rete /24.
