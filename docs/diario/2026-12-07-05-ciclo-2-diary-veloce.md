---
data: 2026-12-07
tag: verifica, fluidità, diary
---
# Ciclo di verifica 2: il Diary si apre 3 volte più in fretta

## Come è stato verificato
Le stesse misure della fluidità (processore rallentato ×4), più una registrazione completa di cosa fa il browser mentre scorri (trace di Chrome).

## Cosa è venuto fuori

### 1. Il Diary costruiva testo che non si vedeva
Aprire il Diary costava quasi mezzo secondo (sul telefono simulato).
La pagina conteneva 60 000 caratteri di testo, anche se ogni card ne mostra solo l'inizio: è alta al massimo 240 px, il resto è nascosto.
Le pagine lunghe del diario dello sviluppo venivano trasformate in HTML e impaginate per intero, solo per essere tagliate.

Ora la card prepara solo l'inizio del testo:

```js
function dyPrev(b){b=String(b||'');if(b.length<=900)return b;const L=b.split('\n'),out=[];let n=0;
  for(const l of L){out.push(l);n+=l.length+1;if(n>900)break;}
  if(out.filter(l=>/^\s*```/.test(l)).length%2)out.push('```');return out.join('\n');}
```

Riga per riga:
- se il testo è corto (fino a 900 caratteri) lo lascio com'è;
- altrimenti prendo righe intere finché supero 900 caratteri, così non taglio una parola a metà;
- se ho preso un numero dispari di righe con ```, un blocco di codice è rimasto aperto: lo chiudo, altrimenti la formattazione si rompe.

Aprendo l'appunto vedi sempre il testo intero.
Risultato: apertura del Diary da 490 a 159 ms, e scorrimento senza fotogrammi lenti.

### 2. L'anello del Pomodoro si ridisegnava sempre
L'anello aveva una transizione di 0,95 secondi su `stroke-dashoffset`, ripetuta ogni secondo. Quindi, col Pomodoro acceso, il browser ridisegnava di continuo
un cerchio con due ombre luminose (`drop-shadow`). In 25 minuti l'anello avanza di 1/1500 di giro al secondo: lo scatto non si vede.
Tolta la transizione, l'anello si ridisegna una volta al secondo invece che 60.

### 3. Un falso allarme
La sezione Oggi sembrava scattare durante lo scorrimento. La registrazione ha mostrato che erano gli effetti «hover» del mouse (le card che si illuminano quando ci passi sopra).
Ripetendo la prova con uno scorrimento a dito vero (`Input.synthesizeScrollGesture` con `gestureSourceType:'touch'`) il risultato è stato: 0 fotogrammi lenti.
Quindi lì non c'era niente da togliere.

## Cosa si impara
- Nascondere qualcosa con CSS (`overflow:hidden`) non lo rende gratis: il browser lo costruisce comunque.
- Le prove vanno fatte come le fa l'utente: il mouse e il dito non si comportano allo stesso modo.
