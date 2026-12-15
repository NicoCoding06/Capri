---
data: 2026-12-15
tag: virtualizzazione, cloud, docker
---

# 26 · Virtualizzazione e cloud

## Macchine virtuali

Una ==macchina virtuale== (VM) è un computer simulato dentro un computer vero. Un solo server fisico può ospitare tante VM: un domain controller, un file server, il software della centrale, ognuno nel suo sistema isolato.

```schema
[[🖥️ VM 1|Windows Server · AD;🖥️ VM 2|Linux · ricevitore;🖥️ VM 3|Windows · gestionale]] --> {Hypervisor} --> [Server fisico|CPU, RAM, dischi]
```

| Tipo di hypervisor | Esempi | Uso |
|---|---|---|
| Tipo 1 (sul ferro) | VMware ESXi, Microsoft Hyper-V, Proxmox VE | Server aziendali |
| Tipo 2 (dentro un sistema) | VirtualBox, VMware Workstation | Prove sul proprio PC |

Vantaggi: meno server fisici, si sposta una VM da un server a un altro, si fanno ==snapshot== prima di un aggiornamento rischioso.

> [!attenzione]
> Uno ==snapshot non è un backup==: sta sullo stesso disco della VM. Serve a tornare indietro di poche ore dopo un aggiornamento andato male, poi va cancellato: tenuto a lungo rallenta e riempie il disco.

## Container

Un ==container== (Docker è il più famoso) impacchetta un programma con tutto quello che gli serve, condividendo il sistema operativo dell'host. È più leggero di una VM: parte in un secondo e occupa poco. Si usa per servizi web, strumenti di monitoraggio, piccoli server.

## Il cloud

```pila
IaaS · infrastruttura | Affitti server virtuali e reti, il resto lo gestisci tu. Esempi: Azure VM, AWS EC2 !blu
PaaS · piattaforma | Il fornitore gestisce anche sistema e database, tu porti l'applicazione !verde
SaaS · software | Usi il programma finito via browser. Esempi: Microsoft 365, Gmail, gestionali online !viola
```

> [!nota]
> Più si sale (da IaaS a SaaS), meno cose devi gestire tu, ma anche meno controllo hai. La sicurezza resta ==condivisa==: il fornitore protegge l'infrastruttura, tu resti responsabile di account, password, MFA e permessi.

## Parole del cloud

- **Regione**: il luogo dei data center (es. Europa occidentale). Per dati personali conviene restare in UE.
- **SLA**: la disponibilità promessa per contratto (es. 99,9% significa fino a circa 8,8 ore di disservizio all'anno).
- **On-premise**: il contrario del cloud, cioè server in casa propria.
- **Ibrido**: un po' in casa e un po' nel cloud, collegati tra loro (spesso con una VPN site-to-site).
