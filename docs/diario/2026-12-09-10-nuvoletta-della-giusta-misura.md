---
data: 2026-12-09
tag: grafica, musica
---
# La nuvoletta della giusta misura anche in Musica

## Il problema
Aggiungendo la nuvoletta alla ricerca vuota di Brani è venuto fuori un difetto vecchio: nei messaggi di Musica (`.mu-empty`: «Collega il tuo PC», «Ancora nessun ascolto», «Manca yt-dlp»…) la mascotte non aveva una misura e si allargava su tutta la larghezza. La misura c'era solo per le pagine vuote delle altre sezioni (`.empty .eb`).

## Il codice
Una regola generale per il contenitore della mascotte, valida ovunque:

```css
.eb{display:block;width:84px;height:84px;margin:0 auto 12px;color:var(--ink);animation:sbBob 3.2s ease-in-out infinite}
.eb.cerca{animation:ebLook 2.6s ease-in-out infinite}
.eb .sb{width:100%;height:100%;display:block}
```

- `.eb` è il riquadro creato da `emptyBot()`: 84×84, centrato.
- `.eb.cerca` (ricerche senza risultati) si guarda intorno invece di fluttuare.
- Le regole più precise già presenti vincono ancora, perché più specifiche: `.empty .eb` resta a 92 px e i testi del lettore a 72 px.

In più:
- la ricerca vuota di Brani mostra la nuvoletta che si guarda intorno, sopra «Cercala su YouTube»;
- mentre cerca il testo di una canzone, il pannello mostra la nuvoletta con «Cerco il testo…».

## Come è stato provato
Foto del telefono con una ricerca senza risultati: nuvoletta piccola e centrata, pulsante giallo sotto. «Cercala su YouTube» porta ancora a Scarica con 3 risultati.

## Cosa si impara
Una regola CSS scritta solo per un contesto (`.empty .eb`) lascia scoperti gli altri posti dove lo stesso pezzo viene usato. Meglio una regola di base per il pezzo, e poi eccezioni dove serve.
