---
data: 2026-12-15
tag: tvcc, rtsp, onvif, telecamere
---

# 14 · Telecamere IP: RTSP, ONVIF, codec e banda

## Com'è fatto un impianto

```schema
[[📷 Telecamera 1;📷 Telecamera 2;📷 Telecamera 3]] --PoE--> [Switch PoE] --> {📼 NVR|registra su disco} --> [Router] ==> (☁️ App, cloud, centrale)
```

- **Telecamera IP**: comprime il video e lo invia in rete.
- **NVR** (Network Video Recorder): riceve i flussi delle telecamere IP e li registra.
- **DVR**: il «nonno» dell'NVR, per telecamere analogiche (coassiale). Molti DVR moderni sono ibridi (XVR, HVR) e accettano anche telecamere IP.
- **VMS** (Video Management Software): il programma che mostra e gestisce tante telecamere e tanti registratori, anche in centrale operativa.

## Primo flusso e secondo flusso

Ogni telecamera di solito invia due flussi insieme:

```pila
Flusso principale (main stream) | Alta risoluzione per la registrazione e il dettaglio: es. 4 MP a 15-25 fps !blu
Flusso secondario (sub stream) | Bassa risoluzione per le griglie a mosaico e il telefono: es. 640×360 !verde
```

> [!consiglio]
> Per la visione da remoto in centrale o dal telefono usa sempre il ==sub stream== nelle griglie: consuma una frazione della banda. Passa al main stream solo sulla telecamera che ti interessa.

## RTSP: prendere il video

==RTSP== (porta 554) è il protocollo con cui un programma chiede il video a una telecamera. Si usa con un indirizzo:

```campi
rtsp:// | protocollo !viola
utente:password@ | credenziali della telecamera !rosso
192.168.1.64 | indirizzo IP !verde
:554 | porta RTSP !blu
/Streaming/Channels/101 | percorso del flusso: cambia da marca a marca !giallo
```

Percorsi tipici:

| Marca | Flusso principale | Flusso secondario |
|---|---|---|
| Hikvision | `/Streaming/Channels/101` | `/Streaming/Channels/102` |
| Dahua | `/cam/realmonitor?channel=1&subtype=0` | `/cam/realmonitor?channel=1&subtype=1` |

> [!esempio]
> Per vedere al volo una telecamera dal PC: in VLC apri «Media → Apri flusso di rete» e incolla `rtsp://admin:password@192.168.1.64:554/Streaming/Channels/102`. Se si vede, la telecamera funziona e il problema è altrove (NVR, cloud, app).

## ONVIF: far parlare marche diverse

==ONVIF== è uno standard che permette a telecamere e registratori di marche diverse di capirsi: ricerca in rete, configurazione, flussi, movimento delle PTZ, eventi.

| Profilo | A cosa serve |
|---|---|
| Profile S | Video in diretta, PTZ, audio (il più comune) |
| Profile T | Video moderno (H.265), eventi e analisi più ricchi |
| Profile G | Registrazione e riproduzione a bordo della telecamera |
| Profile M | Metadati e analisi video (persone, veicoli) |

> [!attenzione]
> Su molte telecamere ONVIF è spento di base o usa un utente separato. Se l'NVR di un'altra marca non trova la telecamera, attiva ONVIF nel suo menu e crea l'utente ONVIF.

## I codec

| Codec | Banda a parità di qualità | Note |
|---|---|---|
| MJPEG | Altissima | Solo per usi particolari |
| H.264 | Riferimento | Compatibile con tutto |
| H.265 (HEVC) | Circa la metà di H.264 | Lo standard attuale; qualche vecchio programma non lo legge |
| Varianti «+» o «smart» | Ancora meno | Algoritmi proprietari delle marche, ottimi con scene statiche |

## Calcolare banda e disco

Valori indicativi per una telecamera a 15 fps, H.265:

| Risoluzione | Bitrate indicativo |
|---|---|
| 2 MP (1080p) | 1,5 - 2 Mbps |
| 4 MP | 2,5 - 4 Mbps |
| 8 MP (4K) | 5 - 8 Mbps |

Formula del disco: ==1 Mbps continuo ≈ 0,45 GB all'ora ≈ 10,8 GB al giorno==.

> [!esempio]
> 8 telecamere da 4 MP a 3 Mbps, registrazione continua per 15 giorni:
> 1. Banda totale: 8 × 3 = 24 Mbps (sulla rete interna: nessun problema su gigabit).
> 2. Al giorno: 24 × 10,8 = 259 GB.
> 3. Per 15 giorni: circa 3,9 TB. Si sceglie un disco da 4 TB, meglio 6 TB per avere margine.
> 4. Da remoto: se il cliente ha 20 Mbps in upload, non può mandare tutti i main stream insieme. Si usano i sub stream.

> [!attenzione]
> La banda che conta per la visione da remoto è quella in ==upload== del cliente, spesso molto più bassa di quella in download (ADSL e FWA soprattutto).

## L'ora giusta

Le registrazioni valgono come prova solo se data e ora sono corrette. Configura ==NTP== (porta UDP 123) sull'NVR e fai prendere l'ora alle telecamere dall'NVR. Controlla anche il fuso orario e l'ora legale.

## Accesso da remoto: le strade

```pila
P2P / cloud del produttore | Hik-Connect, DMSS e simili: il registratore si collega al cloud, nessuna porta da aprire. Semplice !verde
VPN | La più sicura: nessuna porta esposta (capitolo 10) !blu
Port forwarding | Funziona, ma espone il dispositivo su internet (capitolo 09) !rosso
```

## Privacy e videosorveglianza

La videosorveglianza tratta dati personali: servono cartelli di informativa, accessi alle immagini limitati alle persone autorizzate e tempi di conservazione decisi caso per caso secondo il GDPR e le indicazioni del Garante.

> [!nota]
> Per le regole precise (tempi di conservazione, accordi sindacali sui luoghi di lavoro) fai sempre riferimento a chi in azienda si occupa di privacy: cambiano da situazione a situazione.
