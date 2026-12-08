---
data: 2026-12-09
tag: scarica, server
---
# Errori dei download più chiari

## Il problema
Quando un download non riusciva, la scheda mostrava una frase lunga e mezza tecnica, per esempio: «il video non è disponibile ([youtube] aaaa: Video unavailable)». La prima lettera era minuscola e la parte tra parentesi era già ripetuta sotto, in «Dettagli». In più, per gli errori «YouTube è cambiato» il messaggio diceva ancora di scrivere `capri aggiorna` in Termux, ma da qualche giorno Capri aggiorna yt-dlp da solo.

## L'idea
- Nella scheda resta solo la frase chiara, con la maiuscola.
- La parte tecnica rimane in «Dettagli» (e in «Copia per Claude»).
- Il messaggio sull'aggiornamento dice la verità: Capri prova ad aggiornare da solo, poi si preme Riprova.

## Il codice, passo passo
Nel sito:

```js
const dlErrShort=j=>{const e=String(j.err||'errore'),c=j.det?e.replace(/\s*\([\s\S]*\)\s*$/,''):e;return c||e;};
const ucf=x=>(x=String(x||''))&&x.charAt(0).toUpperCase()+x.slice(1);
```

- `j` è il download; `j.err` il messaggio, `j.det` i dettagli tecnici.
- La regola `/\s*\([\s\S]*\)\s*$/` trova una parentesi che arriva fino alla fine del messaggio. `[\s\S]*` vuol dire «qualsiasi carattere, anche a capo».
- La tolgo solo se ci sono i dettagli (`j.det?`), così niente si perde davvero.
- `return c||e`: se togliendo la parentesi non resta niente, tengo il messaggio intero.
- `ucf` mette la maiuscola alla prima lettera.

Nel server (`ytWhy`):

```js
return 'YouTube è cambiato: Capri prova ad aggiornare yt-dlp da solo, poi premi Riprova (' + m + ')';
```

## Come è stato provato
Con il finto yt-dlp di prova: una canzone che non esiste finisce in errore e la scheda mostra «Il video non è disponibile» con «Dettagli» sotto. Controllo della sintassi del server con `node --check`.

## Cosa si impara
Un messaggio d'errore serve a capire cosa fare. I dettagli tecnici servono, ma in un posto a parte.
