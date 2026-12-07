---
data: 2026-12-08
tag: [giri, musica, reattività]
---
# Giro 12: «Mi piace» senza ridisegnare la musica

## Il problema
Toccando il cuore di un brano, Capri ridisegnava **tutto** l'elenco della musica (fino a 200 righe), perché lo «stato» che decide quando ridisegnare conteneva anche l'elenco dei brani piaciuti. Sul telefono un tocco così piccolo causava un lavoro grande.

## L'idea
Se è cambiato **solo** l'elenco dei «mi piace», basta accendere o spegnere i cuori già sullo schermo. Si ridisegna soltanto se stai guardando proprio la playlist «Mi piace» o la pagina delle playlist, dove compare il conteggio.

## Il codice
```js
st=[muOnline(),h&&h.url,...,muKey(),'',...]
```
- Nella chiave di stato `st` al posto dei «mi piace» c'è una stringa vuota: cambiarli non fa più sembrare «diversa» la musica.
- I «mi piace» hanno una chiave a parte, `lk`, confrontata con `MU.lkKey`.

```js
if(st===MU.stKey&&lk!==MU.lkKey){MU.lkKey=lk;const L=muLikes();
  $$('[data-like]').forEach(b=>b.classList.toggle('liked',L.has(b.dataset.like)));...}
```
- Ogni cuore ha `data-like` con il codice del brano: `classList.toggle('liked', vero/falso)` lo accende o lo spegne. Nient'altro si muove.

## Come è stato provato
Cuore toccato: cambia nello stesso istante, e tutte le 22 righe restano gli stessi elementi (nessun ridisegno), anche dopo la conferma del server. Il conteggio in Playlist resta giusto.

## Cosa si impara
Decidere *cosa* ridisegnare conta più di quanto velocemente si ridisegna.
