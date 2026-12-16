---
data: 2026-12-16
tag: grafica, menu
---

# Il Menu iniziale prende i colori delle sezioni

## Il problema

A Nico il Menu sembrava ancora con troppi pochi colori: i riquadri erano tutti carta bianca con il cerchio giallo.

## L'idea

Ogni riquadro prende la tinta della sua sezione, presa dalle tinte ad acquerello già usate dentro le sezioni:
- Oggi albicocca;
- Ticket rosso mattone;
- Quaderni ocra;
- Calendario azzurro;
- Libri verde acqua;
- Musica lavanda;
- Fitness muschio.

## Il codice

```js
<a class="hm-t…" href="${t.href}" data-s="${t.href.slice(1)}">
```

In `renderHome` ogni riquadro riceve `data-s` con il nome della sezione: l'indirizzo senza il `#`.

```css
.hm-t[data-s=musica]{--tc:var(--hs-musica)}
.hm-t[data-s]:not(.hot){background:linear-gradient(var(--tc),var(--tc)) 0 0/100% 6px no-repeat, radial-gradient(…var(--tc) 30%…), …, var(--p1)}
```

Ogni sezione mette la sua tinta in `--tc`; le tinte `--hs-…` hanno un valore per il chiaro e uno per lo scuro. Lo sfondo del riquadro è fatto di tre strati:
- una linguetta colorata alta 6 px in cima, come le linguette di un raccoglitore;
- una velatura d'acquerello nell'angolo in alto a destra;
- una più leggera in basso a sinistra.

Poi due ritocchi:
- il cerchio dietro l'icona (`.hm-i::after`) mescola la tinta con il giallo;
- il titolo è china con un po' della tinta.

I riquadri urgenti (`.hot`) restano gialli pieni: sono esclusi con `:not(.hot)`.
In un primo tentativo avevo colorato anche l'icona. Sul cerchio giallo, in scuro, spariva: meglio colorare il cerchio e lasciare l'icona in china.

## Come è stato provato

Menu su telefono chiaro e PC scuro: ogni riquadro ha il suo colore, le icone si leggono e non ci sono errori.

## Cosa si impara

Un colore per sezione, ripetuto uguale nel Menu e dentro la sezione, aiuta a riconoscerla a colpo d'occhio.
