---
data: 2026-12-08
tag: mascotte, grafica, svg, carattere
---
# L'assistente diventa una netrunner olografica

## Il problema
Nico vuole un assistente più «personaggio». Non si può copiare un personaggio di una serie (è protetto), quindi Capri ha ora un **personaggio originale**: una netrunner olografica, ironica da strada, con i colori di Capri (rosa #ff2e93 e verde #3dff9a). Nico ha scelto aspetto e carattere tra tre proposte.

## L'aspetto (SVG disegnato a mano)
Tutto è in `mcAvatar()`: un busto stilizzato fatto di forme vettoriali.
- Capelli a caschetto asimmetrico con sfumatura rosa → viola → verde (`linearGradient id="avh"`), un ciuffo davanti e una ciocca laterale.
- Viso scuro olografico con un filo di contorno rosa.
- Visore HUD verde sugli occhi, con una riga luminosa che scorre dentro.
- Auricolare con una lucina che lampeggia, tatuaggio a circuito sullo zigomo, giacca col chip «C».

La riga del visore resta dentro il vetro grazie a un `clipPath`:

```svg
<clipPath id="avv"><path d="M37 41h46l-2 11q-21 5-42 0z"/></clipPath>
<g clip-path="url(#avv)"><rect class="av-scan" x="36" y="40" width="4" height="14"/></g>
```
- Il `clipPath` ha la stessa forma del visore: tutto ciò che esce viene tagliato.
- La riga si muove con `transform: translateX`, quindi la anima la scheda grafica.

Gli stati riusano le classi della vecchia mascotte (`mc-eye`, `mc-mouth`, `mc-o`), quindi funzionano subito:
- **ascolta**: visore e luce diventano rosa, la bocca segue il volume della voce;
- **pensa**: la riga del visore corre veloce e gli occhi guardano in alto;
- **parla**: la bocca si anima.

## Il carattere
```js
const MC_TONE={saluti:[...],musica:['Alza il volume.','Cuffie su, mondo fuori.',...],fatto:['Segnato. Niente scuse dopo.',...],boh:[...]};
function mcTone(r){...if(Math.random()<.55){...}}
```
- Frasi originali in quattro gruppi. `mcTone` aggiunge una battuta a circa metà delle risposte di musica e delle cose fatte: così non diventa ripetitiva.
- Gli errori e le risposte lunghe restano come sono: lì serve chiarezza.
- Il saluto cambia con l'ora («Ancora sveglio? Rispetto.»).
- Anche Claude, quando risponde al posto del motore locale, ha l'istruzione di parlare così, con frasi brevi e senza citazioni di film, serie o giochi.

## Come è stato provato
Playwright sul telefono: la netrunner compare nella pagina Capri senza errori, gli stati cambiano colore, il saluto e le battute compaiono nella chat.

## Cosa si impara
Un personaggio si costruisce con poche forme semplici più un comportamento coerente: colori, movimento e modo di parlare contano più dei dettagli.
