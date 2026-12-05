---
data: 2026-12-05
tag: tailscale, sicurezza, 2fa, totp, qr, node
---
# Un solo indirizzo per casa e fuori (Funnel + verifica in due passaggi)

## Il problema
Fino a oggi Capri aveva due indirizzi:
- `https://capri.<tuarete>.ts.net` funzionava solo con Tailscale acceso;
- `http://192.168.x.x:8081` funzionava solo sul Wi-Fi di casa, senza lucchetto.

Volevi un indirizzo unico. L'unico modo per avere lo stesso indirizzo ovunque, anche senza Tailscale, è rendere Capri raggiungibile da internet. Questo però apre la porta a chiunque: quindi serve una protezione in più.

## L'idea in tre pezzi
1. **Tailscale Funnel**: pubblica `https://capri.<tuarete>.ts.net` su internet. Il tablet non apre porte sul router: è Tailscale che fa da ponte.
2. **Il server capisce da dove arriva ogni richiesta**: Wi-Fi di casa, Tailscale, rete di casa via internet, oppure internet «estraneo».
3. **Verifica in due passaggi (TOTP)** solo per chi arriva da internet estraneo: password più codice di 6 cifre che cambia ogni 30 secondi nell'app di autenticazione.

## Pezzo 1: come Funnel e Serve passano la richiesta a Capri
Il server Node di Capri ascolta solo su `127.0.0.1:8080`, cioè solo dentro il tablet. Tailscale riceve la richiesta HTTPS da fuori e la «inoltra» a quella porta (si chiama reverse proxy). Mentre la inoltra aggiunge delle intestazioni HTTP:
- `X-Forwarded-For`: l'indirizzo IP di chi ha fatto la richiesta;
- `Tailscale-User-Login`: la tua email Tailscale, **solo** se la richiesta arriva da un tuo dispositivo con Tailscale. Se qualcuno prova a mandarla finta, Tailscale la cancella prima di inoltrare: per questo ci si può fidare.

## Pezzo 2: la funzione `origin(req)`
File: `server/capri-server.mjs`. Restituisce una parola che dice da dove arriva la richiesta.

```
function origin(req) {
  if (req.lan) return 'lan';
  if (req.headers['tailscale-user-login']) return 'tailnet';
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!xff) return req.headers['x-forwarded-host'] || req.headers['x-forwarded-proto'] ? 'internet' : 'locale';
  const ipx = xff.replace(/^::ffff:/, '');
  if ((HOMEIP.ip && ipx === HOMEIP.ip) || (HOMEIP.v6 && ipx.includes(':') && v6net(ipx) === HOMEIP.v6)) return 'casa';
  return 'internet';
}
```

Riga per riga:
1. `req.lan` è vero se la richiesta è arrivata sulla porta 8081 del Wi-Fi di casa (lo imposta `lanServer`, che accetta solo indirizzi privati).
2. Se c'è l'intestazione di Tailscale, sei tu con Tailscale: `'tailnet'`.
3. `X-Forwarded-For` può contenere più indirizzi separati da virgola: prendiamo il primo, che è il client vero.
4. Nessun `X-Forwarded-For`: o è il tablet stesso (`'locale'`) oppure qualcosa di strano; se ci sono altre intestazioni da proxy lo trattiamo da estraneo, per prudenza.
5. `::ffff:` è il modo in cui IPv6 scrive un indirizzo IPv4: lo togliamo per confrontare.
6. Se l'IP coincide con l'IP pubblico di casa, il telefono è sul Wi-Fi di casa anche se usa l'indirizzo unico: `'casa'`.
7. Tutto il resto: `'internet'`.

### Come il server conosce l'IP pubblico di casa
La funzione `homeIpRefresh()` chiede ogni 15 minuti a `api.ipify.org` «qual è il mio indirizzo?». La risposta è l'IP con cui il tablet esce su internet, che è lo stesso del telefono quando è sul Wi-Fi di casa. Con IPv6 ogni dispositivo ha un indirizzo diverso, ma i primi 4 gruppi (il «prefisso /64») sono uguali per tutta la casa: per questo `v6net()` tiene solo i primi 4 pezzi.

## Pezzo 3: TOTP, i codici di 6 cifre
TOTP (RFC 6238) funziona così:
1. Server e app condividono un **segreto** (20 byte casuali), scritto in base32 (lettere A-Z e numeri 2-7) per poterlo digitare.
2. Ogni 30 secondi c'è un nuovo «contatore»: `Math.floor(ora_in_ms / 30000)`.
3. Codice = HMAC-SHA1(segreto, contatore), poi si prendono 31 bit in un punto deciso dall'ultimo byte e si fa `% 1000000` per avere 6 cifre.

```
function totpAt(secret, counter) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', b32dec(secret)).update(msg).digest(), o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}
```

- `Buffer.alloc(8)` + `writeBigUInt64BE`: il contatore scritto in 8 byte (big endian = prima il byte più importante), come vuole lo standard.
- `& 15` prende gli ultimi 4 bit dell'ultimo byte: un numero da 0 a 15, la posizione da cui leggere.
- `& 0x7fffffff` toglie il bit del segno, così il numero è sempre positivo.
- `padStart(6, '0')`: se esce 4213 diventa `004213`.

`totpCheck()` accetta il codice del momento e quelli dei 30 secondi prima e dopo (orologi un po' sfasati), e ricorda l'ultimo usato (`DB.meta.totpLast`) così lo stesso codice non vale due volte: se qualcuno lo vede sopra la tua spalla, non può riusarlo.

## Il login, cosa cambia
In `/api/login`:
- da internet, se la verifica in due passaggi non è attiva, il login viene rifiutato **prima** di controllare la password (così non si può nemmeno indovinarla da fuori);
- da internet con verifica attiva, la sessione nasce con `need2 = true`: finché non arriva il codice giusto su `/api/2fa/codice`, ogni altra richiesta risponde 401;
- da casa o da Tailscale non cambia nulla.

Nuovi indirizzi del server:
- `GET /api/2fa`: è attiva? da dove sei collegato?
- `POST /api/2fa/inizia`: crea il segreto e il QR (solo da casa/Tailscale);
- `POST /api/2fa/codice`: conferma l'attivazione oppure completa il login;
- `POST /api/2fa/spegni`: la spegne.

I tentativi sbagliati passano da `tooMany()`: dopo 8 errori in 10 minuti si aspetta.

## Il codice QR fatto in casa (`server/qr.mjs`)
Il QR contiene il link `otpauth://totp/Capri:tuaemail?secret=...&issuer=Capri`. Il sito non carica librerie esterne, quindi ho scritto un generatore piccolo:
1. **Codifica dei dati**: modalità «byte», 4 bit di tipo (`0100`), la lunghezza, poi i byte del testo, poi riempimento alternato `0xEC`/`0x11` fino alla capacità.
2. **Correzione degli errori Reed-Solomon**: per ogni blocco di dati si aggiungono byte di controllo calcolati con l'aritmetica del campo GF(256) (`gfMul`). Servono a leggere il QR anche se è sporco o storto.
3. **Disegno**: i tre quadrati agli angoli (finder), le linee tratteggiate (timing), i quadratini di allineamento, poi i bit dei dati a zig-zag dal basso a destra.
4. **Maschera**: si provano 8 motivi a scacchi e si tiene quello con meno «penalità» (troppe righe dello stesso colore, blocchi 2×2...), così la fotocamera lo legge meglio.
5. **SVG**: ogni quadratino nero diventa un pezzetto di `path`.

Per verificarlo ho generato gli stessi QR con il pacchetto LaTeX `qrcode` e confrontato le matrici modulo per modulo: 0 differenze.

## Lato sito
- `capri-local.js` imita le funzioni `SB.auth.mfa.*` di Supabase chiamando i nuovi indirizzi. Così la schermata «Codice di verifica» e la finestra Sicurezza che il sito aveva già per Supabase funzionano anche in locale, senza riscriverle.
- `getAuthenticatorAssuranceLevel()` dice `nextLevel: 'aal2'` solo quando il server chiede il codice (`need2`). `aal` sta per «authenticator assurance level»: aal1 = solo password, aal2 = password più secondo fattore.
- Nella finestra Sicurezza compaiono: la riga «Chi può entrare», la riga della verifica in due passaggi e «Adesso sei collegato da: …».

## Lato tablet (`server/installa-termux.sh`)
Nuovo comando `capri ovunque`:
1. `tailscale funnel --bg 8080` accende Funnel in sottofondo;
2. `touch $DATI/ovunque` crea un file vuoto che fa da «interruttore»;
3. lo script d'avvio e il guardiano (ogni 2 minuti) controllano `tailscale funnel status`: se l'interruttore c'è e Funnel è spento, lo riaccendono.
`capri ovunque off` cancella il file e torna a `tailscale serve` (solo Tailscale).

## Come ho provato
- Uno script Node che fa login fingendo di arrivare da IP diversi (`X-Forwarded-For: 9.9.9.9` = internet, `5.5.5.5` = casa grazie a `CAPRI_HOMEIP=5.5.5.5`) e controlla tutte le risposte: 403 senza 2FA, 401 sui dati prima del codice, 200 dopo, codice riusato rifiutato.
- Playwright (un Chrome comandato da script): attivo la verifica dalla finestra Sicurezza leggendo il segreto, poi apro un secondo browser «da internet», controllo che compaia la richiesta del codice e che dopo il codice si entri.

## Cosa impari
- Reverse proxy e intestazioni `X-Forwarded-*`.
- Perché ci si fida di un'intestazione solo se chi la mette la può garantire (Tailscale toglie quelle finte).
- Come funziona davvero un codice dell'app di autenticazione: è solo un HMAC dell'ora.
