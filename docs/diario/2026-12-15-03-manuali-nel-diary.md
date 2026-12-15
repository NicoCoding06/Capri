---
data: 2026-12-15
tag: diary, manuali, markdown, diagrammi
---

# I manuali di networking nel Diary, con diagrammi a colori

## Il problema

Nico voleva nel Diary una serie di manuali veri:
- basi di rete: IP, DNS, porte, VPN, indirizzi pubblici e privati;
- i protocolli della centrale operativa: Contact ID e SIA IP;
- le cose utili in un lavoro IT: terminale, strumenti, risoluzione dei problemi.

E li voleva «formattati bene, con colori, immagini, diagrammi».

Il Diary però sapeva mostrare solo titoli, liste, grassetto e codice. Niente tabelle, niente riquadri, niente schemi.

## L'idea

1. I manuali sono file di testo in una cartella nuova, `docs/manuali/`, numerati da `01-` a `27-`. Il server li importa nel Diary come già faceva con `docs/diario/`, nella categoria «Manuale networking».
2. Il markdown del Diary impara quello che serve a un manuale: due livelli di titoli, riquadri colorati, tabelle, evidenziatore, linee.
3. I diagrammi li disegna Capri stesso, con HTML e CSS, a partire da tre piccoli linguaggi scritti dentro i blocchi ```` ``` ````. Niente immagini caricate da fuori: si adattano da soli a chiaro e scuro e non dipendono da internet.

## Il codice passo passo

### Il server importa due cartelle

```js
const DIARY_SRC = [
  { dir: ['docs', 'diario'], pre: 'dev-', cat: 'Sviluppo Capri', tag: 'sviluppo', col: '#3dff9a', seen: 'devDiary', key: 'dev', ordine: false },
  { dir: ['docs', 'manuali'], pre: 'man-', cat: 'Manuale networking', tag: 'manuale', col: '#4d8dff', seen: 'manuali', key: 'man', ordine: true },
];
```

Ogni riga descrive una cartella:
- `pre` è l'inizio dell'id dell'appunto;
- `cat` è la categoria;
- `seen` è dove il server ricorda quali file ha già importato;
- `key` è il campo che segna l'appunto come «scritto da Capri» (`dev` o `man`).

```js
const created = S.ordine ? base - idx * 60000 : (cur && cur.created) || at;
```

Il Diary mette in alto gli appunti più recenti. Per leggere i capitoli in ordine, il capitolo 01 riceve l'ora più recente e ogni capitolo successivo un minuto prima.

```js
body = body.replace(/^\s*\n/, '');
```

Correzione di un difetto vecchio: con una riga vuota tra l'intestazione `---` e il titolo `# …`, il titolo non veniva riconosciuto e l'appunto si chiamava come il file (succedeva anche alle pagine di sviluppo).
Per sistemare anche quelle già importate, l'impronta dei file ora parte da `'v2'`: cambia per tutti e il server le reimporta una volta. Quelle che Nico ha modificato o cancellato restano come sono.

### Il markdown dei manuali

```js
const flushQ=()=>{ … const k=quote[0].match(/^\s*\[!(nota|attenzione|consiglio|esempio)\]\s*(.*)$/i); … };
```

Le righe che iniziano con `>` diventano un riquadro. Se la prima riga è `[!attenzione]`, il riquadro prende classe e titolo: nota gialla, attenzione rossa, consiglio verde, esempio blu.

```js
const cells=r=>r.trim().replace(/\\\|/g,'\u0001') … .split('|').map(c=>inl(c.trim().replace(/\u0001/g,'|')));
```

Le righe che iniziano e finiscono con `|` formano una tabella; la riga `|---|` separa l'intestazione. Un comando come `netstat -ano \| findstr` contiene una barra vera: si scrive `\|`.
La sostituisco con un carattere segnaposto prima di dividere le celle, e la rimetto dopo. All'inizio avevo usato un'espressione con «lookbehind» (`(?<!…)`), ma i vecchi iPhone non la conoscono: avrebbe bloccato tutta l'app al caricamento.

`##` diventa un titolo, `###` un sottotitolo, `---` una linea, `==testo==` un evidenziatore giallo.

### I tre disegnatori

```js
if(i%2){const lg=(b.match(/^([\w-]*)\n/)||[])[1]||'', … if(MD_DRAW[lg])return MD_DRAW[lg](src); …}
```

Un blocco ```` ``` ```` con il nome `schema`, `pila` o `campi` non viene mostrato come codice: va al disegnatore con quel nome.

**schema**: ogni riga è una fila di riquadri e frecce.

```js
const RX=/\[\[([^\]]*)\]\]|\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\}|(<?)(--|==)(?:([^<>\[\]{}()\-=][^<>\[\]{}()]*?)\6)?(>?)/g;
```

L'espressione riconosce i pezzi uno dopo l'altro:
- `[[a;b;c]]` è un gruppo in colonna (tre dispositivi collegati allo stesso switch);
- `[testo]` è un riquadro, `(testo)` una nuvola tratteggiata, `{testo}` un riquadro evidenziato;
- le frecce sono `-->`, `<-->`, `--etichetta-->`, `==tunnel==>` (doppia, blu) e `--x-->` (bloccata, rossa).

`\6` obbliga a chiudere l'etichetta con lo stesso segno con cui è aperta: `--…--` oppure `==…==`.
Dentro un riquadro, `|` va a capo con un testo piccolo: `[PC|192.168.1.20]`. Una riga `v testo` disegna una freccia verso il basso tra due file.

```js
return`<div class="dg-r${nn>2?' dg-lg':''}">${o}</div>`;
```

Sul telefono una catena di tre o più riquadri non ci sta: la classe `dg-lg` la fa scendere in verticale e il CSS ruota le frecce. Le file da due riquadri (i dialoghi centrale ↔ ricevitore) restano orizzontali, perché in verticale ripetevano i riquadri e confondevano.

**pila**: ogni riga `Titolo | descrizione` diventa uno strato colorato, per il modello OSI, i tipi di RAID, le parti del manuale.

**campi**: ogni riga `valore | spiegazione` diventa un pezzo di una striscia colorata, con la legenda sotto. Serve per «smontare» un messaggio:
- un evento Contact ID;
- una trama SIA DC-09;
- un indirizzo IP o un MAC;
- i colori dei fili RJ45.

Qui il separatore è ` | ` con gli spazi, perché i dati del SIA IP contengono già una barra (`[#1234|Nri1/BA001]`).

```js
function mdCol(t){const m=String(t).match(/\s*!([a-z]+)(\+bianco)?\s*$/i); …}
```

In fondo a ogni riga si può scrivere `!rosso`, `!blu`, `!verde`… e `!arancio+bianco` per i fili a righe. Il nome diventa una classe (`mc-r`, `mc-b`…) e il CSS sceglie la tinta dalle variabili del tema (`--pr4`, `--rtb`…): in scuro i colori diventano più chiari da soli.
Tutto il testo passa da `esc()` prima di finire nell'HTML, come nel resto del Diary.

### Le statistiche restano di Nico

```js
const dAuto=x=>!!(x&&(x.dev||x.man));
```

Gli appunti scritti da Capri (sviluppo e manuali) non contano più in «Negli ultimi 7 giorni», nei «Giorni di fila», nell'«ultima cosa annotata» e in «Un anno fa oggi». Altrimenti 27 manuali importati oggi avrebbero gonfiato tutto.
I capitoli dei manuali si aprono già in modalità lettura, come le pagine di sviluppo.

## I contenuti

Ho scritto 27 capitoli in tre parti:
- **Reti:** basi e livelli, LAN, IPv4 e subnet, pubblici e privati con NAT e CGNAT, DHCP, DNS, porte, firewall, VPN, VLAN, IPv6, crittografia.
- **Centrale:** telecamere IP, Contact ID e SIA, SIA DC-09, supervisione ed EN 50136.
- **IT:** terminale Windows e Linux, metodo e casi pratici, strumenti, Windows in ufficio, email, sicurezza, hardware, virtualizzazione, glossario.

Gli esempi numerici sono calcolati, non inventati:
- Il checksum Contact ID (`1234 18 1130 01 015` → `E`) l'ho verificato con uno script, che restituisce gli stessi valori degli esempi ufficiali dello standard DC-05 (5 e F).
- CRC e lunghezza delle trame SIA DC-09 sono calcolati con il CRC-16 usato dallo standard (`8ED1`, `003C`).
- I tempi delle categorie EN 50136 li ho controllati su fonti che riportano la tabella della norma.

## Come è stato provato

- **Anteprima di tutti i capitoli:** pagina bianca con il CSS di Capri, ogni capitolo passato a `md()`. Telefono chiaro (390 px) e PC scuro: nessun errore e nessuno schema che esce dal bordo.
- **Diary vero sul server di prova:**
  - il registro dice «Manuale networking: 27 pagine»;
  - nel filtro della categoria ci sono 27 schede, in ordine dalla 01;
  - aprendo il capitolo 04 il titolo è giusto e si apre in lettura;
  - «Negli ultimi 7 giorni» resta 0.
- **Pagine di sviluppo:** reimportate una volta con i titoli giusti (106 pagine).

## Cosa si impara

- Un diagramma descritto a parole e disegnato dal codice è meglio di un'immagine: si legge in chiaro e in scuro, pesa pochi byte, si cerca con la ricerca e si corregge cambiando una riga.
- Le espressioni regolari nuove, come il lookbehind, non funzionano su tutti i telefoni. In un'app che deve girare anche su iPhone vecchi, un errore di sintassi blocca tutto: meglio un trucco semplice come il segnaposto.
