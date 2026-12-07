---
data: 2026-12-08
tag: [giri, musica, rete, cache]
---
# Giro 15: il brano dopo parte in 0,02 secondi

## Il problema
A fine brano, il successivo partiva dopo circa 0,2 s con una rete lenta simulata (150 ms di ritardo), anche se Capri ne chiedeva l'inizio in anticipo. Quel «chiedere in anticipo» scaldava solo il tablet: il telefono buttava via i dati.

## L'idea
Due cose insieme:
1. La richiesta anticipata (i primi 256 KB del brano dopo) non dice più `cache:'no-store'`, quindi il browser **tiene** quei byte nella sua cache.
2. Il programma musica aggiunge alle risposte audio `ETag` e `Last-Modified`. Senza questi «validatori» il browser non si fida a conservare pezzi di un file e a riusarli per una richiesta diversa.

Quando il lettore apre davvero il brano dopo, l'inizio è già sul telefono.

## Il codice
Nel sito:
```js
fetch(u,{headers:{Range:'bytes=0-262143'},credentials:'same-origin'})
```
- `Range: bytes=0-262143` chiede solo i primi 256 KB (262 144 byte): bastano per i primi secondi di musica.
- Senza `cache:'no-store'` vale la regola del server: `Cache-Control: private, max-age=3600`, cioè «tienilo un'ora, solo per te».

Nel programma musica (Python):
```python
st = os.stat(path)
self.send_header("ETag", '"%x-%x"' % (st.st_size, int(st.st_mtime)))
self.send_header("Last-Modified", email.utils.formatdate(st.st_mtime, usegmt=True))
```
- L'`ETag` è la dimensione e la data di modifica del file in esadecimale: se il file cambia, cambia anche lui.
- `formatdate(..., usegmt=True)` scrive la data nel formato che vuole HTTP (`Tue, 08 Dec 2026 10:00:00 GMT`).

L'indirizzo del brano è firmato con una scadenza arrotondata a 6 ore, quindi la richiesta anticipata e quella del lettore hanno lo stesso indirizzo e la cache li riconosce come lo stesso file.

## Come è stato provato
Rete lenta simulata, fine di un brano → inizio del successivo:
- prima: 202-206 ms;
- dopo: 10-25 ms.

## Cosa si impara
La cache HTTP lavora anche a pezzi, ma solo se il server dice chiaramente «questa è la versione X del file».
