---
data: 2026-12-15
tag: windows, active directory, condivisioni, stampanti, rdp
---

# 22 · Windows in ufficio: dominio, condivisioni, stampanti, desktop remoto

## Gruppo di lavoro o dominio

```pila
Gruppo di lavoro (workgroup) | Ogni PC ha i suoi utenti locali. Va bene fino a pochi PC !grigio
Dominio Active Directory | Utenti, gruppi e regole gestiti in un solo posto, su un server (domain controller) !blu
Microsoft Entra ID (ex Azure AD) | La versione cloud, legata a Microsoft 365. Molte aziende usano entrambe insieme !viola
```

## Active Directory in breve

| Parola | Cosa vuol dire |
|---|---|
| Domain controller (DC) | Il server che custodisce utenti, password e regole del dominio |
| Utente | Un account personale: `nome.cognome` nel dominio `azienda.local` |
| Gruppo | Un insieme di utenti: si danno i permessi ai gruppi, non alle persone |
| OU (unità organizzativa) | Una «cartella» per ordinare utenti e PC (es. «Centrale operativa», «Amministrazione») |
| GPO (criteri di gruppo) | Regole applicate in automatico: blocco schermo, unità di rete, stampanti, sfondo |

> [!nota]
> Active Directory dipende dal ==DNS==: i PC del dominio devono usare come DNS il domain controller, non `8.8.8.8`. Se un PC «non trova il dominio» o il login è lentissimo, controlla per prima cosa i DNS nella scheda di rete.

> [!consiglio]
> Regola d'oro per i permessi: utente → gruppo → permesso. Quando qualcuno cambia ufficio, lo sposti di gruppo e i permessi cambiano da soli.

## Cartelle condivise

Si raggiungono con un percorso ==UNC==: `\\nomeserver\nomecondivisione` (porta 445, protocollo SMB).

```schema
[💻 PC|utente nel gruppo «Servizi»] --\\server\turni--> [🖥️ File server] --> {Permessi|condivisione + NTFS}
```

Ci sono due livelli di permessi e vale il più restrittivo:
- **Permessi di condivisione**: chi può entrare dalla rete.
- **Permessi NTFS** (scheda «Sicurezza»): chi può leggere o modificare file e cartelle, anche localmente.

> [!consiglio]
> Pratica comune: condivisione con «Utenti autenticati: modifica», e permessi veri e propri decisi con i gruppi sul livello NTFS.

Collegare un'unità di rete: Esplora file → «Questo PC» → «Connetti unità di rete», oppure `net use Z: \\server\turni /persistent:yes`.

## Stampanti di rete

1. Dai alla stampante un ==IP fisso== (o una prenotazione DHCP).
2. Aggiungila da Impostazioni → Stampanti → «Aggiungi dispositivo» o, se non compare, «Aggiungi manualmente» → per indirizzo TCP/IP.
3. Porte usate: 9100 (RAW), 631 (IPP), 515 (LPD).

> [!esempio]
> «La stampante va per tutti tranne che per me»: spesso il PC usa una vecchia coda con l'IP precedente della stampante. Rimuovi la stampante, riaggiungila con l'IP giusto. Se la coda resta bloccata: `services.msc` → riavvia «Spooler di stampa».

## Desktop remoto (RDP)

- Per abilitarlo sul PC di destinazione: `sysdm.cpl` → scheda «Connessione remota» (serve Windows Pro).
- Per collegarsi: `mstsc` → nome o IP del PC.
- Porta TCP 3389.

> [!attenzione]
> ==Mai esporre RDP direttamente su internet== con un port forwarding: è uno dei principali ingressi dei ransomware. Usa una VPN o un gateway RDP con autenticazione a più fattori.

## Account e password: le richieste più frequenti

| Richiesta | Dove si fa |
|---|---|
| Sblocco account bloccato | «Utenti e computer di Active Directory» sul DC → proprietà utente → Account |
| Reset password | Stesso posto, tasto destro → «Reimposta password» (spunta «cambia al prossimo accesso») |
| Utente locale su PC fuori dominio | `lusrmgr.msc` oppure Impostazioni → Account |
| Vedere con che utente sei entrato | `whoami` |

## Aggiornamenti

- Windows Update va lasciato attivo: la maggior parte degli attacchi sfrutta falle già corrette.
- Sui PC di centrale operativa conviene programmare i riavvii in orari concordati, mai in automatico durante il turno.
