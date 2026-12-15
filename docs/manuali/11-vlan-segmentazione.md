---
data: 2026-12-15
tag: vlan, segmentazione, switch
---

# 11 · VLAN e segmentazione

## Perché dividere la rete

In una rete «piatta» tutti vedono tutti: il PC della segreteria, le telecamere, le centrali, il Wi-Fi degli ospiti. Se un PC viene infettato, può attaccare ogni altro dispositivo. Inoltre il traffico broadcast di tutti disturba tutti.

==Segmentare== significa dividere la rete in pezzi separati, che si parlano solo dove serve e attraverso un firewall.

## VLAN: più reti sugli stessi switch

Una ==VLAN== (Virtual LAN) è una rete logica separata, creata su uno switch «gestito» (managed). Le porte vengono assegnate a una VLAN identificata da un numero (da 1 a 4094).

```schema
[[💻 Uffici|VLAN 10 · 10.0.10.0/24 !blu;📷 TVCC|VLAN 20 · 10.0.20.0/24 !rosso;📶 Ospiti|VLAN 30 · 10.0.30.0/24 !verde]] <--> [Switch gestito] <--trunk 802.1Q--> {Router / firewall|regole tra le VLAN}
```

- Porta ==access== (untagged): appartiene a una sola VLAN; il dispositivo collegato non sa nulla delle VLAN.
- Porta ==trunk== (tagged): trasporta più VLAN insieme, aggiungendo a ogni trama un'etichetta (standard ==802.1Q==). Si usa tra switch, e tra switch e router o access point.

> [!nota]
> Le VLAN si parlano solo passando da un router o un firewall. È lì che si decide, con regole, chi può raggiungere cosa.

## Un esempio sensato per un'azienda di sicurezza

| VLAN | Chi ci sta | Può raggiungere |
|---|---|---|
| 10 Uffici | PC, stampanti | Internet, server, NVR solo in visione |
| 20 TVCC | Telecamere, NVR | Solo l'NVR e il server NTP; ==niente internet== |
| 30 Ospiti | Wi-Fi visitatori | Solo internet |
| 40 Gestione | Interfacce di switch, firewall, UPS | Solo dai PC dei tecnici |

> [!consiglio]
> Le telecamere quasi mai hanno bisogno di internet: le registra l'NVR. Isolarle in una VLAN senza uscita blocca la maggior parte dei rischi (firmware vulnerabili, telecamere che «chiamano casa»).

## Wi-Fi e VLAN

Gli access point professionali possono trasmettere più SSID, ognuno legato a una VLAN: «Azienda» sulla VLAN 10, «Ospiti» sulla VLAN 30, sullo stesso apparato e lo stesso cavo trunk.

> [!attenzione]
> Errore frequente: si configura una VLAN su uno switch, ma la porta verso il router non è trunk o non porta quella VLAN. I dispositivi della VLAN prendono un indirizzo `169.254.x.x` (nessun DHCP raggiungibile). Controlla sempre il percorso della VLAN da un capo all'altro.
