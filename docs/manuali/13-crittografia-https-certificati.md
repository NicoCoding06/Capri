---
data: 2026-12-15
tag: crittografia, https, tls, certificati
---

# 13 · Crittografia, HTTPS e certificati

## Due tipi di cifratura

```pila
Simmetrica | Una sola chiave, uguale per cifrare e decifrare. Velocissima. Esempio: AES-128, AES-256 (usato anche dal SIA DC-09) !blu
Asimmetrica | Due chiavi legate: una pubblica (si dà a tutti) e una privata (resta segreta). Esempio: RSA, curve ellittiche !viola
```

Il problema della simmetrica è ==scambiarsi la chiave== senza che nessuno la intercetti. La asimmetrica risolve proprio questo: quello che si cifra con la chiave pubblica si apre solo con la privata.

Nella pratica si usano entrambe: l'asimmetrica serve a mettersi d'accordo su una chiave temporanea, poi tutto il traffico viaggia con la simmetrica, che è più veloce.

## Hash: l'impronta digitale dei dati

Una funzione di ==hash== (per esempio SHA-256) trasforma qualsiasi dato in un'impronta di lunghezza fissa. Basta cambiare una virgola per ottenere un'impronta completamente diversa, e dall'impronta non si risale al dato.

Serve per: verificare che un file scaricato sia integro, salvare le password senza conservarle in chiaro, firme digitali.

## HTTPS e TLS

==HTTPS== è il normale HTTP dentro un tunnel ==TLS==. Garantisce tre cose:

```pila
Riservatezza | Nessuno in mezzo può leggere i dati !blu
Integrità | Nessuno può modificarli senza che ce ne si accorga !verde
Autenticità | Stai davvero parlando con quel sito, grazie al certificato !giallo
```

```schema
[🌐 Browser] --1 ciao, parliamo in TLS--> [🖥️ Sito]
[🌐 Browser] <--2 ecco il mio certificato-- [🖥️ Sito]
[🌐 Browser] --3 controllo la firma dell'autorità--> {Autorità di certificazione}
[🌐 Browser] <==4 chiave comune, da qui tutto cifrato==> [🖥️ Sito]
```

## I certificati

Un certificato contiene il nome del sito, la sua chiave pubblica, la scadenza e la ==firma di un'autorità== (CA) di cui il browser si fida, come Let's Encrypt, DigiCert o Sectigo.

> [!attenzione]
> L'avviso «La connessione non è privata» compare quando il certificato è scaduto, è per un altro nome o è «autofirmato». Su un sito pubblico (banca, posta) ==non proseguire mai==. Sui pannelli di apparati in LAN (NVR, router, switch) è normale: il certificato è autofirmato dal dispositivo stesso.

> [!consiglio]
> Molti problemi «improvvisi» di app e collegamenti cloud dipendono dall'==ora sbagliata== del dispositivo: se l'orologio è indietro di mesi, tutti i certificati sembrano non ancora validi. Controlla sempre che NTP sia attivo.

## Parole che sentirai

- **End-to-end**: cifrato dal mittente al destinatario finale; neanche il server in mezzo può leggere.
- **At rest**: dati cifrati mentre sono salvati (disco cifrato con BitLocker, per esempio).
- **In transit**: dati cifrati mentre viaggiano (HTTPS, VPN).
- **MFA** (autenticazione a più fattori): password più un secondo elemento, come un codice a 6 cifre (capitolo 24).
