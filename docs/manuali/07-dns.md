---
data: 2026-12-15
tag: dns, nomi
---

# 07 · DNS: la rubrica di internet

## Il problema che risolve

Le persone ricordano i nomi (`google.it`), i computer usano numeri (`142.250.180.163`). Il ==DNS== (Domain Name System) traduce i nomi in indirizzi IP, come una rubrica telefonica gigante e distribuita in tutto il mondo.

## Come si legge un nome

```campi
www | sottodominio: un nome scelto dal proprietario !verde
.esempio | dominio: quello che si compra da un registrar !blu
.it | dominio di primo livello (TLD) !viola
. | la radice: c'è sempre, anche se non si scrive !grigio
```

## Il viaggio di una richiesta

```schema
[💻 PC|«chi è www.esempio.it?»] --1--> {Resolver|router o 8.8.8.8}
{Resolver|router o 8.8.8.8} --2--> [Server radice|«chiedi a .it»]
{Resolver|router o 8.8.8.8} --3--> [Server .it|«chiedi a esempio.it»]
{Resolver|router o 8.8.8.8} --4--> [Server di esempio.it|«è 93.184.215.14»]
v 5 · la risposta torna al PC e resta in cache
[💻 PC] --6 si collega a 93.184.215.14--> (🌐 Sito)
```

Ogni risposta ha un ==TTL== (Time To Live): per quanto tempo si può tenere in memoria (cache). Per questo una modifica DNS può impiegare da minuti a ore per «propagarsi».

## I tipi di record

| Record | A cosa serve | Esempio |
|---|---|---|
| A | Nome → indirizzo IPv4 | `www → 93.184.215.14` |
| AAAA | Nome → indirizzo IPv6 | `www → 2606:2800:…` |
| CNAME | Nome → altro nome (alias) | `negozio → shop.piattaforma.com` |
| MX | Server che riceve la posta del dominio | `esempio.it → mail.esempio.it` |
| TXT | Testo libero: SPF, DKIM, verifiche di proprietà | `v=spf1 include:… -all` |
| NS | Quali server comandano sul dominio | `ns1.registrar.it` |
| PTR | Indirizzo → nome (DNS inverso) | `93.184.215.14 → www.esempio.it` |

## Server DNS pubblici utili

| Indirizzo | Di chi |
|---|---|
| `8.8.8.8` e `8.8.4.4` | Google |
| `1.1.1.1` e `1.0.0.1` | Cloudflare |
| `9.9.9.9` | Quad9 (blocca domini malevoli) |

## Porte e varianti

- DNS classico: porta ==53==, quasi sempre UDP (TCP per risposte grandi).
- DNS cifrato: DoH (DNS over HTTPS, porta 443) e DoT (DNS over TLS, porta 853).

## Problemi tipici e come riconoscerli

> [!esempio]
> «Internet non va», ma `ping 8.8.8.8` risponde e `ping google.it` dice «host sconosciuto». La connessione c'è: è il ==DNS== che non funziona. Prova a impostare come DNS `1.1.1.1` o svuota la cache con `ipconfig /flushdns`.

> [!attenzione]
> Molti apparati (telecamere, centrali, NVR) hanno DNS impostati a mano e mai controllati. Se il DNS è sbagliato non riescono a raggiungere il cloud, il server dell'ora (NTP) o il ricevitore della centrale operativa quando è indicato con un nome invece che con un IP.

## Comandi

- `nslookup google.it` (Windows, Linux, macOS): chiede l'indirizzo al DNS configurato.
- `nslookup google.it 1.1.1.1`: stessa domanda, ma a un DNS scelto da te. Se così funziona e senza no, il problema è il DNS configurato.
- `nslookup -type=mx esempio.it`: chi riceve la posta del dominio.
- `ipconfig /displaydns` e `ipconfig /flushdns` (Windows): mostra e svuota la cache.
- `dig esempio.it` e `dig +short esempio.it` (Linux, macOS): come nslookup ma più dettagliato.
- PowerShell: `Resolve-DnsName esempio.it`.
