---
data: 2026-12-15
tag: hardware, ups, raid, nas, dischi
---

# 25 · Hardware: UPS, dischi, RAID, NAS e NVR

## UPS (gruppo di continuità)

Tiene accesi gli apparati durante un blackout e li protegge da sbalzi di tensione.

| Tipo | Come funziona | Per cosa |
|---|---|---|
| Offline (standby) | Passa a batteria quando manca la rete | PC singoli |
| Line-interactive | Corregge anche gli sbalzi senza andare a batteria | Uffici, rack piccoli |
| Online (doppia conversione) | Gli apparati sono sempre alimentati dall'inverter | Server, centrali operative, apparati critici |

- La potenza si indica in ==VA== e in ==W==: conta il valore in W, che deve superare con margine il consumo reale.
- L'==autonomia== dipende dal carico: lo stesso UPS dura molto di più con metà carico.
- Le batterie durano in media 3-5 anni: l'UPS segnala quando sono da cambiare, se qualcuno guarda.

> [!consiglio]
> Collega l'UPS in rete (scheda di rete o USB a un server) per ricevere gli avvisi e far spegnere in modo ordinato server e NAS prima che la batteria finisca.

> [!attenzione]
> Router, switch PoE e comunicatori devono stare ==sotto UPS== insieme all'NVR e alla centrale: se l'NVR registra ma il router è spento, nessuno vede niente da remoto e gli allarmi via IP non partono.

## Dischi

| Tipo | Pro | Contro |
|---|---|---|
| HDD (meccanico) | Tanti TB a basso costo | Più lento, teme urti |
| SSD SATA | Veloce, silenzioso | Più caro per TB |
| SSD NVMe | Velocissimo | Più caro, scalda |
| HDD per videosorveglianza (es. WD Purple, Seagate SkyHawk) | Pensati per scrivere 24 ore su 24 molti flussi | Da usare in NVR, non nei PC |
| HDD per NAS (es. WD Red, Seagate IronWolf) | Pensati per lavorare sempre accesi in gruppo | |

Lo stato ==SMART== del disco (CrystalDiskInfo sul PC, menu «Disco» su NVR e NAS) avvisa prima che si rompa: settori riallocati e errori in aumento sono un campanello d'allarme.

## RAID

Il ==RAID== unisce più dischi per avere più velocità, più spazio o tolleranza ai guasti.

```pila
RAID 0 | Somma i dischi, nessuna protezione: se ne muore uno, si perde tutto !rosso
RAID 1 | Due dischi uguali in copia (specchio): ne può morire uno !verde
RAID 5 | Almeno 3 dischi, se ne perde la capacità di uno: ne può morire uno !blu
RAID 6 | Almeno 4 dischi, se ne perde la capacità di due: ne possono morire due !viola
RAID 10 | Coppie in specchio unite: veloce e sicuro, metà della capacità !giallo
```

> [!attenzione]
> ==Il RAID non è un backup.== Protegge dal guasto di un disco, non da una cancellazione per errore, un ransomware, un fulmine o un furto: in quei casi i dischi in RAID si perdono tutti insieme.

## NAS

Un ==NAS== (Network Attached Storage) è un piccolo server con dischi, dedicato ai file: cartelle condivise, backup dei PC, a volte registrazione video. Marche comuni: Synology, QNAP.

> [!consiglio]
> Un NAS esposto su internet è un bersaglio prediletto dei ransomware. Tienilo raggiungibile solo dalla LAN o dalla VPN, aggiornato, con MFA sull'account amministratore e con snapshot attivi.

## NVR in pratica

- Verifica che tutti i dischi risultino «normali» e che la registrazione non si sia fermata (il calendario delle registrazioni deve essere pieno).
- Imposta le notifiche per «disco pieno», «errore disco» e «perdita video».
- Il disco si riempie e sovrascrive i giorni più vecchi: controlla quanti giorni ci stanno davvero (capitolo 14).
