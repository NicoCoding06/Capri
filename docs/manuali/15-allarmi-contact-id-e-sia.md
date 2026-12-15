---
data: 2026-12-15
tag: allarmi, contact id, sia, centrale operativa
---

# 15 · Allarmi: Contact ID e formato SIA

## Il viaggio di un allarme

```schema
[🔎 Sensore|zona 15] --> {🚨 Centrale d'allarme|del cliente} --comunicatore--> (📞 Rete telefonica o ☁️ IP) --> [📥 Ricevitore|centrale operativa] --> {🖥️ Software di gestione / PSIM|operatore}
```

- La **centrale d'allarme** (pannello) del cliente rileva l'evento.
- Il **comunicatore** (integrato o a parte: PSTN, GSM/4G, Ethernet, Wi-Fi) lo trasmette.
- Il **ricevitore** della centrale operativa lo riceve, conferma la ricezione e lo passa al **software di gestione allarmi** o al **PSIM**, che lo mostra all'operatore con anagrafica, procedure e mappe.

Perché tutti si capiscano, il messaggio deve seguire un ==formato== standard. I due più diffusi sono ==Contact ID== e ==SIA==.

## Contact ID (Ademco, standard SIA DC-05)

Nato per le linee telefoniche analogiche, trasmette il messaggio con toni DTMF (gli stessi dei tasti del telefono). Oggi viaggia identico anche dentro il SIA IP (capitolo 16), con il nome ==ADM-CID==.

### La struttura del messaggio

Ogni messaggio ha 16 cifre: ==ACCT MT Q XYZ GG CCC S==.

```campi
1234 | ACCT · numero di account (codice cliente) !blu
18 | MT · tipo di messaggio: 18 = Contact ID !grigio
1 | Q · qualificatore: 1 nuovo evento, 3 ripristino, 6 stato precedente !rosso
130 | XYZ · codice evento: 130 = furto !arancio
01 | GG · gruppo o partizione (area) !verde
015 | CCC · zona (o numero utente per inserimenti e disinserimenti) !viola
E | S · checksum: controllo che il messaggio sia arrivato integro !giallo
```

> [!esempio]
> `1234 18 1 130 01 015 E` si legge: «Cliente 1234, Contact ID, ==nuovo allarme furto== nella partizione 1, zona 15». Quando la zona torna a riposo arriva `1234 18 3 130 01 015`, il ripristino.

### Il qualificatore

| Q | Significato per un allarme | Significato per inserimento / disinserimento |
|---|---|---|
| 1 | Nuovo evento | Apertura = ==disinserimento== |
| 3 | Ripristino (fine evento) | Chiusura = ==inserimento== |
| 6 | Condizione già segnalata, ancora presente | Stato |

> [!attenzione]
> Nel gergo degli allarmi «apertura» (opening) vuol dire ==disinserire== l'impianto e «chiusura» (closing) vuol dire ==inserirlo==: pensa al negozio che apre la mattina e chiude la sera.

### Codici evento più frequenti

| Codice | Evento |
|---|---|
| 100 | Emergenza medica |
| 110 | Incendio |
| 111 | Fumo |
| 120 | Panico |
| 121 | Coercizione (codice sotto minaccia) |
| 122 | Panico silenzioso |
| 130 | Furto |
| 131 | Furto perimetrale |
| 132 | Furto interno (volumetrico) |
| 133 | Zona 24 ore |
| 134 | Ingresso / uscita |
| 137 | Manomissione (tamper) della centrale |
| 144 | Manomissione di un sensore |
| 151 | Gas |
| 154 | Allagamento |
| 301 | Mancanza rete elettrica 230 V |
| 302 | Batteria bassa della centrale |
| 305 | Reset della centrale |
| 309 | Test batteria fallito |
| 321 | Guasto sirena |
| 350 | Guasto comunicazione |
| 351 | Guasto linea telefonica 1 |
| 354 | Evento non comunicato |
| 380 | Guasto sensore |
| 381 | Perdita supervisione radio di un sensore |
| 383 | Manomissione sensore |
| 384 | Batteria bassa di un sensore radio |
| 401 | Inserimento / disinserimento da utente |
| 403 | Inserimento / disinserimento automatico |
| 406 | Annullamento allarme da utente |
| 407 | Inserimento / disinserimento da remoto |
| 409 | Inserimento / disinserimento da chiave |
| 441 | Inserimento parziale (in casa) |
| 461 | Codice sbagliato inserito più volte |
| 570 | Esclusione (bypass) di una zona |
| 601 | Test manuale |
| 602 | Test periodico (l'impianto dice «sono vivo») |
| 607 | Modalità prova sensori (walk test) |

> [!nota]
> I codici sono raggruppati per centinaia: 1xx allarmi, 3xx guasti, 4xx inserimenti e disinserimenti, 5xx esclusioni, 6xx test e varie.

### Il checksum, spiegato

Si sommano tutte le cifre del messaggio (lo ==0 vale 10==), poi si sceglie la cifra S che porta la somma al multiplo di 15 successivo. Le cifre da 10 a 15 si scrivono 0, B, C, D, E, F.

> [!esempio]
> `1234 18 1130 01 015`: 1+2+3+4 + 1+8 + 1+1+3+10 + 10+1 + 10+1+5 = 61. Il multiplo di 15 successivo è 75, quindi S = 14, che si scrive ==E==. Se un tono si corrompe per strada, la somma non torna e il ricevitore chiede di ripetere.

### Sulla linea telefonica

```schema
[🚨 Centrale] --1 chiama il numero--> [📥 Ricevitore]
[🚨 Centrale] <--2 tono di saluto · handshake-- [📥 Ricevitore]
[🚨 Centrale] --3 messaggio in toni DTMF--> [📥 Ricevitore]
[🚨 Centrale] <--4 tono di conferma · kissoff-- [📥 Ricevitore]
```

Senza il tono di conferma la centrale riprova, più volte e anche su numeri alternativi.

## Il formato SIA (SIA DC-03)

Il formato SIA usa ==codici di due lettere== più leggibili, e può trasmettere testo aggiuntivo (nome della zona, utente).

| Codice | Significato |
|---|---|
| BA / BR | Furto: allarme / ripristino |
| FA / FR | Incendio: allarme / ripristino |
| PA | Panico |
| HA | Rapina (hold-up) |
| TA / TR | Manomissione: allarme / ripristino |
| AT / AR | Rete 230 V: guasto / ripristino |
| YT / YR | Batteria: guasto / ripristino |
| OP / CL | Disinserimento (opening) / inserimento (closing) |
| RP | Test periodico automatico |
| RX | Test manuale |

Un evento SIA si scrive così: `Nri1/BA015`.

```campi
N | nuovo evento !grigio
ri1 | area (partizione) 1 !verde
/ | separatore !grigio
BA | codice evento: furto !rosso
015 | zona 15 !viola
```

> [!consiglio]
> Quando un cliente o un installatore ti legge un codice al telefono, capire se è Contact ID (tre cifre, es. 130) o SIA (due lettere, es. BA) ti dice subito che formato usa la centrale.
