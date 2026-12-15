---
data: 2026-12-15
tag: sicurezza, password, backup, ransomware, mfa
---

# 24 · Sicurezza informatica di base

## Il principio: difesa a strati

```pila
Persone | Formazione, attenzione al phishing, procedure chiare !viola
Accessi | Password robuste, MFA, permessi minimi indispensabili !rosso
Dispositivi | Aggiornamenti, antivirus/EDR, dischi cifrati !arancio
Rete | Firewall, VLAN, VPN invece di porte aperte !blu
Dati | Backup separati e provati !verde
```

Nessuno strato è perfetto: insieme rendono un attacco molto difficile.

## Password

- ==Lunghe==, meglio che complicate: una frase di 4-5 parole a caso batte `P@ssw0rd1!`.
- ==Diverse== per ogni servizio: se un sito viene violato, le altre restano al sicuro.
- Salvate in un ==gestore di password== (Bitwarden, KeePass, quello aziendale), non in un file Excel o su un post-it.
- Le password predefinite degli apparati (`admin/admin`, `admin/12345`) vanno ==sempre cambiate== all'installazione.

## Autenticazione a più fattori (MFA)

Oltre alla password serve un secondo elemento:

```pila
Qualcosa che sai | Password, PIN !blu
Qualcosa che hai | Telefono con app di autenticazione (codice a 6 cifre), chiavetta di sicurezza !verde
Qualcosa che sei | Impronta, volto !viola
```

> [!consiglio]
> L'MFA blocca la grande maggioranza dei furti di account. Attivala almeno su: posta, VPN, accesso remoto, pannelli cloud degli apparati, gestori di password. Preferisci un'app di autenticazione agli SMS.

> [!attenzione]
> Se ricevi una notifica MFA da approvare ==che non hai chiesto tu==, non approvarla: qualcuno ha la tua password. Rifiuta e cambiala subito.

## Aggiornamenti

La maggior parte degli attacchi sfrutta falle ==già corrette== dai produttori. Vale per Windows, browser, ma anche per router, NVR, telecamere, firewall e centrali: i loro firmware vanno controllati periodicamente.

## Backup: la regola 3-2-1

```schema
{📄 Dati originali} --> [Copia 1|NAS in ufficio] --> [Copia 2|disco o cloud su supporto diverso] ==fuori sede==> (☁️ Copia fuori sede)
```

- ==3== copie dei dati (l'originale più 2 backup);
- su ==2== supporti diversi;
- ==1== copia fuori sede o non raggiungibile dalla rete (offline o immutabile).

> [!attenzione]
> Un backup mai provato non è un backup. Una volta ogni tanto ==ripristina davvero== un file o un PC di prova. E ricorda: la sincronizzazione (OneDrive, Dropbox) non è un backup: se un ransomware cifra i file, sincronizza anche quelli cifrati.

## Ransomware

Programmi che cifrano i file e chiedono un riscatto. Entrano soprattutto da: email di phishing, RDP esposto, VPN senza MFA, software non aggiornato.

Se sospetti un'infezione:
1. ==Scollega il PC dalla rete== (cavo e Wi-Fi), non spegnerlo se puoi evitarlo.
2. Avvisa subito il responsabile IT.
3. Non pagare e non cancellare niente: servono le prove.

## Il minimo privilegio

Ognuno deve avere ==solo i permessi che gli servono==. Gli operatori non usano account da amministratore per lavorare; gli amministratori hanno un account separato per le operazioni delicate.

## Ingegneria sociale

Gli attaccanti spesso non «bucano» niente: chiedono. Una telefonata da un finto tecnico, una persona che entra dietro di te in ufficio, una chiavetta USB lasciata nel parcheggio.

> [!consiglio]
> In una centrale operativa la verifica dell'identità è già una procedura quotidiana (parole chiave, codici). Applica la stessa diffidenza a chi chiede password, accessi remoti o cambi di IBAN.
