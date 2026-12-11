---
data: 2026-12-11
tag: note, correzione, dati
---

# Le note che si copiavano a vicenda

## Il problema

Poche ore dopo il salvataggio automatico delle note (pagina 03 di oggi), la sezione Note è impazzita.
Scrivendo una nota nuova ne comparivano due uguali. Aprendo una nota vecchia dopo averne scritta un'altra, quella vecchia diventava una copia della nuova.

## Perché succedeva

Tutte le finestre di Capri usano lo stesso contenitore, `DLG`. Cambia solo l'HTML dentro.
Il salvataggio automatico metteva su `DLG` tre «ascoltatori» (`input`, `change`, `click`) a ogni apertura di nota, e non li toglieva mai.

Quindi, dopo aver aperto la nota A e poi la nota B, ogni tasto premuto in B svegliava due ascoltatori:
- quello di B, giusto;
- quello di A, rimasto lì.

L'ascoltatore di A leggeva i campi `#nm-title` e `#nm-body`, che ora erano quelli di B, li copiava nella nota A e la salvava. Risultato: A diventava identica a B.
Con tre note aperte una dopo l'altra, le copie erano tre.

## La correzione

```js
const nmAC=new AbortController();NM_CUR=nmAC;
const mine=()=>NM_CUR===nmAC&&!deleted&&!!$('#nm-title');
```

- `AbortController` è un interruttore. Ogni ascoltatore aggiunto con `{signal:nmAC.signal}` sparisce quando si chiama `nmAC.abort()`.
- `NM_CUR` ricorda qual è la nota aperta adesso.
- `mine()` risponde «sì» solo se questa è ancora la nota aperta, non è stata eliminata e la sua finestra è sullo schermo.

```js
const sig={signal:nmAC.signal};
DLG.addEventListener('input',nmTouch,sig);
```

Gli ascoltatori ora sono legati all'interruttore della loro nota.

```js
close:()=>{clearTimeout(nmT);if(!deleted&&NM_CUR===nmAC)saveN();NM_SAVE=null;NM_CUR=null;nmAC.abort();}
```

Alla chiusura la nota si salva un'ultima volta. Poi dice «non sono più io la nota aperta» (`NM_CUR=null`) e spegne i suoi ascoltatori (`abort`).

```js
const nmTouch=()=>{if(NM_CUR!==nmAC){nmAC.abort();return;} if(!mine())return; …
```

È la doppia sicurezza: se un ascoltatore vecchio sopravvivesse per qualche motivo, al primo tasto si accorge di non essere della nota aperta e si spegne da solo, senza leggere né salvare niente.

## Rimettere a posto le note rovinate

Il tablet ha già preso la versione sbagliata, quindi alcune note di Nico sono già state sovrascritte. Il server ora, una volta sola all'avvio, fa `riparaNote()`:

```js
const key = (n) => JSON.stringify([n.title || '', n.body || '', n.kind || 'testo', (n.items || []).map((i) => [i.t, !!i.d])]);
```

Riassume ogni nota in una «chiave»: titolo, testo, tipo e righe della lista. Due note con la stessa chiave sono identiche.

```js
const bad = Object.values(groups).filter((g) => g.length > 1 && g.some((id) => (notes[id].upd || 0) >= T0));
```

Tiene solo i gruppi di note identiche in cui almeno una è stata modificata dopo le 15:25 di oggi (`T0`), cioè dopo l'arrivo del difetto.
Le note doppie che avevi già da prima, apposta, non le tocca.

```js
if (st.mtimeMs < T0) { old = JSON.parse(await fsp.readFile(path.join(dir, f), 'utf8')); break; }
```

Cerca la copia notturna più recente fatta prima del difetto (quella delle 3 di stanotte).

In ogni gruppo sceglie la nota «vera»: quella che ha ancora lo stesso titolo della copia notturna oppure, se non c'è, la nota nuova creata per ultima. Per le altre:
- se esistevano già stanotte, tornano come nella copia notturna;
- se sono nate oggi e sono solo un doppione, vanno nel Cestino (si possono riprendere per 30 giorni).

Prima di cambiare qualunque cosa, il server salva tutte le note com'erano in `note-prima-della-riparazione.json`, nella cartella dei dati.
Poi scrive nel registro quante note ha riparato e quali, e segna `DB.meta.riparaNote1`, così la riparazione non si ripete.

## Come è stato provato

- **Prova nel browser** (telefono e PC): tre note nuove scritte e chiuse una dopo l'altra, poi la prima modificata.
  - Prima della correzione la nota A spariva, diventata una copia delle altre.
  - Dopo la correzione ci sono tre note distinte e la modifica va solo nella A.
- **Prove del salvataggio automatico** (scrittura, sottofondo, chiusura di colpo, server spento): passano ancora tutte.
- **Prova della riparazione**, su un archivio finto con una copia notturna delle 9:25:
  - «Idee regalo», sovrascritta con «Spesa», è tornata «Idee regalo»;
  - «Spesa», modificata davvero, è rimasta com'era;
  - il doppione di «Promemoria» è finito nel Cestino;
  - le due note «Doppia apposta», uguali da sempre, e la nota «Tranquilla» non sono state toccate.

## Cosa si impara

Un ascoltatore messo su un elemento che vive più a lungo della finestra va sempre tolto, altrimenti continua a lavorare per una finestra che non c'è più.
`AbortController` con `{signal}` è il modo più semplice per toglierne tanti insieme.

Quando un difetto rovina dei dati, la correzione del codice non basta: serve anche una riparazione dei dati. Prima di farla, si salva una copia di tutto, così anche un errore della riparazione si può annullare.
