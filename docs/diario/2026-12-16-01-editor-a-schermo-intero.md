---
data: 2026-12-16
tag: note, editor, grafica
---

# L'editor delle note diventa una pagina a schermo intero

## Il problema

L'editor delle note aveva solo grassetto, quattro grandezze e sette colori, e stava dentro una finestra centrata di 900 px. Nico ha detto due cose: «troppe poche opzioni» e «non mi piace che sia tutto rinchiuso in una piccola finestra».

## L'idea

- **Schermo intero:** la nota si apre come una pagina vera, su telefono e su PC. Il titolo è grande, la colonna di testo è centrata (massimo 880 px, comoda da leggere), l'intestazione resta in alto e «Fatto» in basso.
- **Barra degli strumenti fissa sotto l'intestazione:** su PC va a capo; sul telefono è una riga sola che scorre di lato.
- **Strumenti nuovi:**
  - annulla e ripeti;
  - stile del paragrafo: titolo, sottotitolo, testo, citazione;
  - corsivo, sottolineato, barrato;
  - evidenziatore in 6 colori;
  - elenchi puntati e numerati;
  - allineamento;
  - collegamenti;
  - linea di separazione;
  - pulisci formattazione.
- **Scorciatoie a inizio riga:** `- ` per l'elenco, `1. ` per i numeri, `# ` e `## ` per titolo e sottotitolo, `> ` per la citazione.
- **In alto lo stato del salvataggio** («Modifiche…», «Salvato ✓ 12:01»), **sotto il testo** il conteggio delle parole.

## Il codice passo passo

### Una finestra può essere a schermo intero

```js
function openModal(html,{wide=false,close=null,full=false}={}){ … DLG.className='dlg'+(wide?' wide':'')+(full?' full':'');OV.classList.toggle('ov-full',!!full); … }
```

`openModal` riceve un'opzione nuova, `full`, e la segna con una classe sia sulla finestra (`full`) sia sullo sfondo (`ov-full`). La nota la usa: `{wide:true,full:true,close:…}`.

```css
.dlg.wide.full{width:100%;max-width:none;min-height:100%;border:0;border-radius:0;margin:0;padding:0;--gut:max(18px,calc((100% - 880px)/2))}
.dlg.full>*{margin-left:var(--gut);margin-right:var(--gut)}
```

`--gut` è il margine laterale: almeno 18 px, e sugli schermi larghi quanto serve per lasciare al centro una colonna di 880 px.
Intestazione (`.mh`) e piede (`.mf`) sono `position:sticky`, con il margine dentro il `padding`: lo sfondo arriva da bordo a bordo ma il contenuto resta allineato alla colonna.

> Un errore trovato provando sul telefono: la finestra scorre al suo interno, e il `padding` in fondo di 24 px lasciava spazio sotto la barra «Fatto», da cui si vedevano i pulsanti sotto. Ho tolto quel `padding` solo per le finestre a schermo intero.

```js
const setH=()=>{if(mh)DLG.style.setProperty('--mhh',mh.offsetHeight+'px');};
```

La barra degli strumenti è `sticky` con `top:var(--mhh)`: si ferma subito sotto l'intestazione. L'altezza dell'intestazione cambia tra telefono (con la tacca) e PC, quindi la misuro e la ricalcolo quando la finestra cambia dimensione.

### La barra: comandi e menu

Ogni pulsante ha un `data-cmd` (comando immediato) o un `data-pop` (apre una riga di scelte sotto la barra):

```js
if(b.dataset.pop){ … pop.innerHTML=POP[k];pop.hidden=false;b.classList.add('on'); … }
```

Ho evitato i menu a tendina sovrapposti perché sul telefono la barra scorre di lato e li taglierebbe. La riga di scelte (`#nm-pop`) sta invece sotto la barra, dentro la stessa zona fissa: stili, grandezze, colori, evidenziatori, allineamenti.

```js
const exec=(c,v)=>{try{document.execCommand('styleWithCSS',false,false);}catch(x){}try{return document.execCommand(c,false,v);}catch(x){return false;}};
```

Tutti i comandi passano da `exec`, che usa `execCommand` del browser: grassetto, liste, `formatBlock` per titoli e citazioni, `justifyCenter` per l'allineamento, `createLink`.
È un'interfaccia vecchia, ma è l'unica che funziona uguale su iPhone, Android e PC e che tiene l'annulla (`undo`) del browser.

```js
const upBar=()=>{ … STATE.forEach(c=>{ … on=mine&&document.queryCommandState(c); … }); … };
```

A ogni spostamento del cursore (`selectionchange`) i pulsanti si accendono se il testo sotto il cursore è già in grassetto, corsivo, in un elenco o in una citazione.

### L'evidenziatore

```js
const RT_H={x:'#b00000',g:'#b00001',v:'#b00002', … };
```

Come per i colori del testo, uso colori «finti» che fanno da segnaposto. Il browser scrive `style="background-color: rgb(176, 0, 1)"` e il CSS lo riconosce dal testo dello stile:

```css
.rt .rb-g,.rt [style*="176, 0, 1)"]{background-color:color-mix(in oklab,var(--pr2) 36%,transparent)!important}
```

Al salvataggio `rtClean` lo traduce nella classe `rb-g`. Il giallo dell'evidenziatore è il giallo delle priorità, mescolato al 36% con il trasparente: si legge sia su carta chiara sia in tema scuro.

### rtClean accetta i nuovi elementi, e solo quelli

```js
if(str)inner='<s>'+inner+'</s>';if(und)inner='<u>'+inner+'</u>';if(ital)inner='<i>'+inner+'</i>';if(bold)inner='<b>'+inner+'</b>';
```

Corsivo, sottolineato e barrato vengono riconosciuti sia dai tag (`I`, `EM`, `U`, `S`, `STRIKE`, `DEL`) sia dagli stili (`font-style:italic`, `text-decoration`), e riscritti sempre allo stesso modo.

```js
if(t==='A'){const h=String(c.getAttribute('href')||'').trim();if(/^(https?:\/\/|mailto:|tel:)/i.test(h))inner=`<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;}
```

Un collegamento resta solo se inizia con `http://`, `https://`, `mailto:` o `tel:`. Un `javascript:` sparisce: resta solo il suo testo. `rel="noopener noreferrer"` impedisce alla pagina aperta di controllare Capri.

Titoli (`h2`, `h3`), elenchi (`ul`, `ol`, `li`), citazioni e linee diventano tag fissi. L'allineamento si legge da `text-align` o da `align` e diventa una classe `ra-c`, `ra-r` o `ra-j`. Tutto il resto continua a sparire.

### Il testo semplice ha i pallini

```js
if(t==='LI'){nl();o+=ol?(ol.i++)+'. ':'• ';walk(c,null);nl();continue;}
```

`rtText` trasforma la versione formattata nel testo semplice che va in `body`: gli elenchi diventano «• primo punto» e «1. uno», i titoli e le citazioni stanno su righe proprie. Così ricerca, pagina Oggi, «Copia testo», «Crea un ticket» e l'iPhone vedono un testo ordinato.
`rtOk` confronta proprio `rtText` della versione formattata con `body`: se coincidono (spazi esclusi) si mostra la formattazione.

```js
if(/<(?!\/?(div|br)>)/.test(h))d.rt=h;else delete d.rt;
```

La versione formattata si tiene solo se contiene qualcosa oltre a `div` e `br`. Una nota senza formattazione resta solo testo.

### Le scorciatoie a inizio riga

```js
const m=n.nodeValue.slice(0,off).match(/^[\s ]*(-|\*|•|1[.)]|#{1,2}|>)[\s ]$/);
```

A ogni spazio scritto controllo se la riga, fino al cursore, è solo un segno seguito da uno spazio.

La prima versione cancellava prima il segno e poi applicava il comando, ma non funzionava: su una riga diventata vuota il browser spostava il cursore nella riga sopra, e l'elenco inglobava il paragrafo precedente. Ora l'ordine è rovesciato:

```js
if(k==='#')exec('formatBlock','h2'); … else exec(/^1/.test(k)?'insertOrderedList':'insertUnorderedList');
… r.setStart(t0,0);r.setEnd(t0,Math.min(len,t0.nodeValue.length));s2.removeAllRanges();s2.addRange(r);exec('delete');
```

Prima trasformo la riga mentre il segno è ancora lì, poi seleziono il segno e lo cancello con il comando `delete`: così si può anche annullare con Ctrl+Z.
Invio su un elemento vuoto esce dall'elenco (lo fa il browser). Ho aggiunto lo stesso per citazioni e titoli: Invio su una riga vuota torna a testo normale.

### Collegamenti

```js
let u=await uiPrompt('Indirizzo del collegamento', … ,{max:600,ok:'Inserisci'});
```

Il pulsante 🔗 e Ctrl+K chiedono l'indirizzo. Se manca `https://`, lo aggiungo io. `uiAsk` ha un'opzione nuova, `max`, perché i collegamenti superano i 120 caratteri che bastavano per i nomi.
Nella scheda di una nota, toccare un collegamento lo apre senza aprire la nota (`onNoteClick` lo ignora).

### Stato del salvataggio

```js
nmSt('Salvo…');put('note/'+d.id,b).then(ok=>{if(ok!==false){ … nmSt('Salvato ✓ '+ … );}else nmSt('Salvata nel dispositivo, invio appena possibile');});
```

Dopo la nota persa l'11 dicembre, è giusto che il salvataggio si veda: «Modifiche…» mentre scrivi, «Salvato ✓ 12:01» quando il tablet ha ricevuto la nota.

## Come è stato provato

Con Playwright sul server di prova, su telefono in chiaro e su PC in scuro:
- **Scorciatoie e barra:** ho scritto con le scorciatoie `# `, `- `, `1. `, `> ` e usato barrato, colore rosso, corsivo + sottolineato, evidenziatore giallo, grassetto, un collegamento (`esempio.it` → `https://esempio.it`) e l'allineamento al centro del titolo.
  - Il tablet riceve `body` come testo ordinato («• primo punto», «1. uno»).
  - `rt` contiene solo `h2`, `ul`, `ol`, `blockquote`, `b`, `i`, `u`, `s`, `a` e le classi previste.
  - La scheda mostra tutto formattato. In alto compare «Salvato ✓», sotto «19 parole».
- **Barra «Fatto» sul telefono:** misurata con `getBoundingClientRect`, va da 775 a 844, cioè attaccata al fondo.
- **Prove precedenti:** passano tutte.
  - Editor dell'11 dicembre con i nuovi menu.
  - Codice pericoloso: un `javascript:` viene tolto e nessun `alert` parte.
  - Testo cambiato dall'iPhone.
  - Passaggio a lista e ritorno.
  - Salvataggio automatico, bozza con tablet spento, note doppie.

## Cosa si impara

- Quando un'operazione cambia la struttura del documento, conviene farla mentre il cursore ha ancora un posto sicuro dove stare. Cancellare prima e trasformare dopo lascia il browser a indovinare dove mettere il cursore.
- Un menu che scorre di lato non può avere tendine sovrapposte: le taglierebbe. Una riga di scelte sotto la barra funziona ovunque.
