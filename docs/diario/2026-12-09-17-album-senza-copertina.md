---
data: 2026-12-09
tag: musica, grafica
---
# Album e playlist senza copertina: un po' di periferia

## Il problema
Nelle griglie di Album e Playlist, quelli senza copertina erano un quadrato a retino con una grande nota grigia al centro: tutti uguali e un po' spogli.

## Cosa è cambiato
Il quadrato tiene il retino, ma in fondo compare la periferia a matita (la stessa delle intestazioni e del lettore). La nota diventa più piccola e sale un poco, come se stesse nel cielo sopra le case. Vale anche per la grande copertina in cima alla pagina di un album o di una playlist.

## Il codice
```css
.mu-card .mcv:not(.mu-auto):not(:has(img)){background:var(--city) 50% 100%/auto 30% repeat-x,var(--tone-i) 0 0/4px 4px,var(--p2)}
.mu-card .mcv:not(.mu-auto):not(:has(img)) svg{width:30%;height:30%;opacity:.7;transform:translateY(-16%)}
```

- `:not(:has(img))`: solo se dentro non c'è un'immagine, cioè se la copertina non c'è (o non è ancora arrivata).
- `:not(.mu-auto)`: le playlist automatiche («Mi piace», «Più ascoltate»…) hanno già il loro disegno e restano come sono.
- Lo sfondo ha tre strati, separati da virgole: il primo (`--city`, la periferia) sta sopra, poi il retino (`--tone-i`), poi il colore della carta (`--p2`).
- `50% 100%/auto 30% repeat-x`: periferia centrata in fondo, alta il 30% del quadrato, ripetuta in orizzontale.

## Come è stato provato
Foto delle schede Album in chiaro e in scuro: case in fondo, nota più piccola; le copertine vere restano uguali.

## Cosa si impara
Con più sfondi nella stessa proprietà si compone un disegno senza aggiungere elementi all'HTML.
