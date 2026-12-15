---
data: 2026-12-15
tag: indice
---

# 01 · Come usare questo manuale

Questo è un manuale pratico di **reti e informatica** pensato per chi lavora tra un ufficio IT e una **centrale operativa di vigilanza**: allarmi che viaggiano su IP, telecamere da raggiungere, router da capire, clienti che chiamano perché «non va».

Ogni capitolo è un appunto del Diary nella categoria «Manuale networking». Si leggono in ordine dall'alto, ma ognuno sta in piedi da solo.

## Le tre parti

```pila
Parte 1 · Reti | Come viaggiano i dati: indirizzi, DNS, porte, VPN, firewall (capitoli 02-13) !blu
Parte 2 · Sicurezza e centrale | Telecamere IP, Contact ID, SIA, SIA IP (DC-09), supervisione e EN 50136 (capitoli 14-17) !rosso
Parte 3 · IT di tutti i giorni | Terminale, strumenti, risoluzione dei problemi, Windows, email, sicurezza, hardware (capitoli 18-27) !verde
```

## Indice

1. Come usare questo manuale
2. Le basi: rete, pacchetti e modelli a livelli
3. La rete locale (LAN): cavi, switch, router, Wi-Fi, PoE
4. Indirizzi IPv4, subnet mask e CIDR
5. Indirizzi privati e pubblici, NAT, CGNAT e DDNS
6. DHCP: chi dà gli indirizzi
7. DNS: la rubrica di internet
8. TCP, UDP e le porte
9. Port forwarding, firewall, DMZ e UPnP
10. VPN: reti private sopra internet
11. VLAN e segmentazione
12. IPv6 in breve
13. Crittografia, HTTPS e certificati
14. Telecamere IP: RTSP, ONVIF, codec e banda
15. Allarmi: Contact ID e formato SIA
16. SIA IP (SIA DC-09) passo passo
17. Supervisione, doppio percorso ed EN 50136
18. Terminale Windows: cmd e PowerShell
19. Terminale Linux (e macOS)
20. Metodo per risolvere i problemi e casi pratici
21. La cassetta degli attrezzi: strumenti utili
22. Windows in ufficio: dominio, condivisioni, stampanti, desktop remoto
23. Email: come funziona e come si protegge
24. Sicurezza informatica di base
25. Hardware: UPS, dischi, RAID, NAS e NVR
26. Virtualizzazione e cloud
27. Glossario dalla A alla Z

## Come sono fatti i capitoli

I manuali usano sempre gli stessi segni grafici, così si leggono a colpo d'occhio.

> [!nota]
> Le note gialle spiegano un dettaglio utile o un'eccezione.

> [!attenzione]
> I riquadri rossi segnalano un errore frequente o un rischio di sicurezza.

> [!consiglio]
> I riquadri verdi sono trucchi pratici da usare sul lavoro.

> [!esempio]
> I riquadri blu mostrano un caso concreto, con numeri veri.

Le parole chiave sono ==evidenziate== e i comandi da scrivere sono in `questo carattere`.

Gli **schemi** disegnano come sono collegati gli apparati:

```schema
[💻 PC|192.168.1.20] --cavo--> [Switch] --> {Router|192.168.1.1} ==internet==> (☁️ Internet)
```

Le **pile** mostrano cose fatte a strati, e le **strisce a colori** smontano un messaggio o un indirizzo pezzo per pezzo:

```campi
192.168.1 | parte di rete: uguale per tutti i dispositivi di casa !blu
.20 | parte host: il numero del singolo dispositivo !verde
```

> [!consiglio]
> Nel Diary puoi filtrare la categoria «Manuale networking» per vedere solo i capitoli, e usare la ricerca in alto (per esempio «porta 554» o «checksum») per trovare subito un argomento.
