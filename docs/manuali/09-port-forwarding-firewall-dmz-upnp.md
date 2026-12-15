---
data: 2026-12-15
tag: firewall, port forwarding, sicurezza
---

# 09 · Port forwarding, firewall, DMZ e UPnP

## Il firewall

Un ==firewall== decide quali pacchetti possono passare, in base a regole: indirizzo di origine e di destinazione, porta, protocollo, direzione. Esiste sul router (protegge tutta la rete) e sui singoli PC (Windows Defender Firewall).

La regola d'oro di un buon firewall:

```pila
In uscita (LAN → internet) | Di solito tutto permesso: chi è dentro può chiamare fuori !verde
In entrata (internet → LAN) | Tutto bloccato, salvo eccezioni volute e documentate !rosso
Risposte | Permesse in automatico se fanno parte di una connessione partita da dentro («stateful») !blu
```

## Port forwarding

Il ==port forwarding== (o «apertura porte», «virtual server», «NAT inverso») dice al router: «quello che arriva da internet sulla mia porta X, giralo al dispositivo interno Y sulla porta Z».

```schema
(📱 App da fuori) --151.38.12.7:8443--> {Router|inoltra 8443 → .100:443} --> [📼 NVR|192.168.1.100:443]
```

Per configurarlo servono:
1. l'IP interno ==fisso== del dispositivo (altrimenti la regola punta al vuoto quando cambia);
2. la porta esterna e quella interna (possono essere diverse);
3. il protocollo (TCP, UDP o entrambi);
4. un IP pubblico vero, non CGNAT (capitolo 05).

> [!attenzione]
> Ogni porta inoltrata è una porta aperta verso internet. DVR, NVR e telecamere hanno avuto molte vulnerabilità note, e i loro pannelli vengono cercati in automatico da botnet in tutto il mondo. Se proprio devi inoltrare: firmware aggiornato, password lunghe e diverse da quella predefinita, porta esterna non standard, e se il router lo permette accesso consentito solo da IP conosciuti. ==La soluzione migliore resta la VPN.==

## Verificare un port forwarding

> [!esempio]
> 1. Dalla LAN, controlla che il servizio risponda: `Test-NetConnection 192.168.1.100 -Port 443`.
> 2. Da fuori (per esempio dal telefono con il Wi-Fi spento), prova l'indirizzo pubblico e la porta esterna.
> 3. Se dalla LAN va e da fuori no: regola sbagliata, IP del dispositivo cambiato, CGNAT, oppure l'operatore blocca quella porta.
> 4. Attenzione: molti router non permettono di provare l'IP pubblico dall'interno della stessa LAN (manca il «NAT loopback»). Prova sempre da una rete diversa.

## DMZ

La ==DMZ== del router di casa inoltra ==tutte== le porte a un solo dispositivo interno. È comoda per i test ma pericolosa: quel dispositivo è esposto completamente su internet. Nelle aziende «DMZ» indica invece una rete separata per i server pubblici, isolata dalla rete interna.

> [!attenzione]
> Non mettere mai in DMZ un DVR, una telecamera o un PC. Se un tecnico l'ha fatto «per far funzionare l'app», sostituisci la configurazione con il P2P del produttore o una VPN.

## UPnP

Con ==UPnP== i dispositivi interni chiedono da soli al router di aprire delle porte. Comodo per console e app, ma significa che qualsiasi programma, anche malevolo, può aprire buchi nel firewall senza che nessuno lo sappia.

> [!consiglio]
> Sui router di clienti con impianti di sicurezza conviene ==disattivare UPnP== e aprire a mano solo quello che serve. Se qualcosa smette di funzionare, saprai esattamente perché.

## Regole firewall su Windows

- Pannello: `wf.msc` apre il firewall avanzato con regole in entrata e in uscita.
- Da PowerShell (come amministratore), per esempio per consentire una porta: `New-NetFirewallRule -DisplayName "Ricevitore DC-09" -Direction Inbound -Protocol TCP -LocalPort 12000 -Action Allow` (il numero di porta qui è solo un esempio).
