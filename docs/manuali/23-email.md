---
data: 2026-12-15
tag: email, smtp, imap, spf, dkim, dmarc
---

# 23 · Email: come funziona e come si protegge

## Il viaggio di un'email

```schema
[💻 Mittente|Outlook] --SMTP 587--> [Server di posta del mittente] --SMTP 25 · cerca il record MX--> [Server di posta del destinatario] --IMAP 993--> [📱 Destinatario]
```

## I protocolli

| Protocollo | Porte | A cosa serve |
|---|---|---|
| SMTP | 25 (tra server), 587 e 465 (dai programmi, cifrate) | ==Inviare== |
| IMAP | 143, 993 cifrata | Leggere: la posta resta sul server, sincronizzata su tutti i dispositivi |
| POP3 | 110, 995 cifrata | Leggere scaricando sul singolo dispositivo (vecchio stile) |
| Exchange / Microsoft 365, Gmail | 443 | Protocolli propri via HTTPS, con calendario e contatti |

> [!consiglio]
> Per un account nuovo usa sempre ==IMAP== (o Exchange), non POP3: con POP3 la posta finisce su un solo PC e si perde se quel PC si rompe.

## Perché le email finiscono nello spam (o non arrivano)

Chiunque può scrivere un'email con mittente falso. Per difendersi, ogni dominio pubblica nel DNS (record TXT) tre controlli:

```pila
SPF | Quali server possono inviare posta per questo dominio !blu
DKIM | Una firma crittografica in ogni email: prova che non è stata alterata !verde
DMARC | Cosa fare se SPF o DKIM falliscono: niente, quarantena (spam) o rifiuto. E a chi mandare i rapporti !viola
```

> [!esempio]
> Un gestionale o una centrale d'allarme che invia email «a nome di» `@azienda.it` da un server non elencato nell'SPF: le email finiscono nello spam o vengono rifiutate. Soluzione: farle passare dal server di posta aziendale (SMTP autenticato sulla porta 587) oppure aggiungere quel servizio all'SPF.

Per controllare un dominio: MXToolbox (capitolo 21) oppure `nslookup -type=txt azienda.it`.

## Phishing: riconoscerlo

> [!attenzione]
> Segnali tipici di un'email truffa:
> - urgenza o minaccia («il tuo account verrà chiuso entro 24 ore»);
> - mittente con un dominio simile ma diverso (`azienda-it.com`, `micros0ft.com`);
> - link che, passandoci sopra con il mouse, porta a un indirizzo strano;
> - allegati inattesi (fatture, pacchi, documenti condivisi) soprattutto .zip, .html, .iso, Office con macro;
> - richieste di cambio IBAN, bonifici urgenti, codici di accesso.

> [!consiglio]
> Nel dubbio non cliccare: verifica chiamando la persona a un numero che conosci già, non a quello scritto nell'email. E segnala al reparto IT: se è arrivata a te, probabilmente è arrivata anche ai colleghi.

## Parole che sentirai

- **Casella condivisa**: una casella usata da più persone (es. `centrale@`, `servizi@`), senza password propria.
- **Alias**: un indirizzo in più che arriva nella stessa casella.
- **Lista di distribuzione**: un indirizzo che inoltra a più persone.
- **Inoltro automatico verso l'esterno**: spesso bloccato dalle aziende perché usato dagli attaccanti per rubare la posta.
