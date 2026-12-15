---
data: 2026-12-15
tag: vpn, wireguard, ipsec, tailscale
---

# 10 · VPN: reti private sopra internet

## L'idea

Una ==VPN== (Virtual Private Network) crea un ==tunnel cifrato== attraverso internet: i dispositivi alle due estremità si parlano come se fossero nella stessa rete locale, e chi sta in mezzo vede solo dati illeggibili.

```schema
[💻 Tecnico|a casa] ==tunnel cifrato==> {Router VPN|ufficio} --> [[📼 NVR;🚨 Centrale;🖥️ Server]]
```

Vantaggi rispetto al port forwarding:
- nessuna porta dei dispositivi esposta su internet;
- tutto il traffico è cifrato;
- si raggiungono tutti i dispositivi della rete, non uno alla volta.

## I tipi di VPN

### Accesso remoto (client-to-site)
Un singolo dispositivo (PC o telefono del tecnico) entra nella rete dell'ufficio o del cliente.

### Sito a sito (site-to-site)
Due router collegano stabilmente due reti intere: per esempio la sede e una filiale, oppure la centrale operativa e un grande cliente.

```schema
[[💻 Rete sede|10.1.0.0/24]] <--> {Router A} <==tunnel IPsec sempre attivo==> {Router B} <--> [[📷 Rete filiale|10.2.0.0/24]]
```

> [!attenzione]
> Le due reti collegate da una VPN ==non devono avere lo stesso intervallo di indirizzi==. Se entrambe sono `192.168.1.0/24`, il PC non sa se `192.168.1.100` è «qui» o «di là». Per questo nelle aziende si usano intervalli meno comuni, come `10.x.y.0/24`.

### VPN «mesh» (rete a maglia)
Ogni dispositivo si collega direttamente agli altri, coordinati da un servizio centrale. Esempi: ==Tailscale== (basato su WireGuard, usa indirizzi `100.x.y.z`), ZeroTier. Comodissime perché passano anche il CGNAT senza aprire porte.

### APN privato (VPN su SIM)
Per centrali d'allarme e router 4G, gli operatori offrono SIM M2M con ==APN privato==: le SIM finiscono direttamente in una rete privata collegata alla centrale operativa, senza passare da internet pubblico.

## I protocolli

| Protocollo | Porte tipiche | Note |
|---|---|---|
| WireGuard | UDP 51820 | Moderno, velocissimo, configurazione semplice |
| OpenVPN | UDP 1194 (o TCP 443) | Diffusissimo, molto flessibile |
| IPsec / IKEv2 | UDP 500 e 4500 | Standard tra router e firewall aziendali |
| SSL VPN | TCP 443 | Dei firewall aziendali, spesso tramite app o browser |
| L2TP/IPsec | UDP 1701, 500, 4500 | Vecchio ma ancora presente |
| PPTP | TCP 1723 | ==Insicuro==: da non usare più |

## Split tunnel o tunnel completo

- **Split tunnel**: nella VPN passa solo il traffico verso la rete remota; il resto (YouTube, email) esce dalla linea normale. Più leggero.
- **Full tunnel**: tutto passa dalla VPN. Più controllo e sicurezza, più carico sul collegamento.

## Problemi tipici

> [!esempio]
> «La VPN si collega ma non vedo il DVR». Controlli in ordine:
> 1. Il DVR ha il ==gateway== giusto? Le risposte devono tornare verso il router che ha la VPN.
> 2. Le due reti hanno intervalli diversi?
> 3. Il firewall del router remoto permette il traffico dalla VPN verso la LAN?
> 4. Se usi il nome del dispositivo, il DNS della VPN lo conosce? Prova con l'IP.

> [!consiglio]
> Una VPN non rende sicuro un dispositivo vulnerabile: protegge la strada, non la casa. Aggiornamenti e password restano obbligatori.
