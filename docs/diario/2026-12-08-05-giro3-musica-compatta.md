---
data: 2026-12-08
tag: [giri, telefono, musica, interfaccia]
---
# Giro 3: Musica più compatta sul telefono

## Il problema
Aprendo Musica sul telefono, il primo brano compariva a metà schermo: sopra c'erano tre righe di pulsanti (Riproduci, Casuale, Seleziona, Festa, ⋯) e tre righe di filtri (Ordina, Aggiunte, Genere).

## L'idea
1. I pulsanti stanno in **una riga che scorre** di lato: Riproduci e Casuale si vedono subito, gli altri con uno scorrimento.
2. I filtri stanno dietro un pulsante **«Filtri»** che scrive accanto quelli attivi, per esempio «Filtri Pop».

## Il codice
```js
const act=[MU.sort!=='artista'?...:'',MU.per!=='tutto'?...:'',MU.gen?...:''].filter(Boolean);
```
- Un elenco dei filtri diversi dal normale; `filter(Boolean)` toglie le voci vuote.

```js
data-ma="${A(()=>{MU.fopen=!MU.fopen;const f=$('#mu-body .mu-filts');if(f){f.classList.toggle('open',MU.fopen);...}})}"
```
- Il tocco apre o chiude le righe cambiando solo una classe: non ridisegna l'elenco dei brani. `MU.fopen` ricorda la scelta quando la pagina si ridisegna.

```css
.mu-filts:not(.open) .mu-filt{display:none!important}
#mu-acts .mu-acts{flex-wrap:nowrap;overflow-x:auto;mask-image:linear-gradient(90deg,#000 85%,transparent)}
```
- La maschera sfuma il bordo destro: si capisce che ci sono altri pulsanti.

Il pulsante usa la classe `act` e non `on`, perché `.mf-c.on` lo colorava di verde pieno e la scritta verde spariva.

## Come è stato provato
Playwright a 390 px: il primo brano sale da 610 a circa 470 px; scegliendo «Pop» il pulsante diventa «Filtri Pop».

## Cosa si impara
Sul telefono ogni riga di comandi costa contenuto visibile: meglio mostrare lo stato dei filtri in poco spazio che tutti i comandi sempre.
