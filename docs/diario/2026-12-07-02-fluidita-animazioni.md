---
data: 2026-12-07
tag: fluidità, css, prestazioni
---
# Un sito più fluido: animazioni che non fanno lavorare il telefono

## Il problema
Il sito sembrava «pesante» anche quando non si faceva niente. Per misurarlo è stato usato Playwright con il processore rallentato
di 4 volte (`Emulation.setCPUThrottlingRate`), per simulare un telefono normale. Con la pagina **ferma**, il browser:
- ricalcolava lo stile **60 volte al secondo**;
- usava il **25-45% del processore**.

Quindi, appena si scorreva o si cambiava sezione, il telefono era già mezzo occupato. E consumava batteria.

## Da dove veniva
Con `document.getAnimations()` si possono elencare le animazioni in corso. Fermandole una alla volta si è visto il colpevole di ognuna:

1. **Luci di sfondo** (`.amb i`): tre cerchi enormi con `filter: blur(90px)` che si muovevano sempre. Una sfocatura così grande è il disegno più caro che esista.
2. **Bagliori** del logo e dei pallini (`breathe`, `pulse`): animavano `filter: drop-shadow` e `box-shadow`, cioè ridisegnavano ogni fotogramma.
3. **Titolo «glitch»** di ogni sezione: anche se scattava ogni 9 secondi, l'animazione a scatti (`steps`) teneva il browser sveglio 60 volte al secondo.
4. **Griglia** dell'assistente: muoveva `background-position`, che si ridisegna ogni volta.
5. **Barre fisse sfocate** (`backdrop-filter`): mentre scorri, il browser deve risfocare ciò che passa sotto la barra ad ogni fotogramma.

## La regola che risolve quasi tutto
Il browser ha due modi di animare:
- **transform** (spostare, ruotare, ingrandire) e **opacity** (trasparenza): li fa la scheda grafica, senza toccare la pagina. Costo quasi zero.
- **tutto il resto** (ombre, filtri, colori, posizioni): ogni fotogramma ricalcola e ridisegna.

Quindi le animazioni continue ora usano solo `transform` e `opacity`.

## Il codice, passo passo (fondo di `src/shell.html`)

Luci di sfondo ferme, senza sfocatura: la sfumatura la fa una maschera, disegnata una volta sola.

```css
.amb i{filter:none!important;animation:none!important;transform:scale(1.6);
  mask-image:radial-gradient(closest-side,#000,rgba(0,0,0,.45) 50%,transparent)}
```

- `radial-gradient(closest-side, …)` parte pieno al centro e sfuma fino al bordo: sembra sfocato, ma non costa niente.
- `scale(1.6)` compensa: la vecchia sfocatura allargava il cerchio.

Bagliori che «respirano» con la trasparenza invece che con l'ombra:

```css
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes breatheG{50%{opacity:.7}}
```

Ridefinire un `@keyframes` con lo stesso nome più in basso nel CSS sostituisce quello di prima: tutti gli elementi che lo usavano cambiano insieme.

La griglia dell'assistente: il motivo ora sta in un `::before` più alto di 46 px che scivola con `transform`.

```css
.mc-bg i::before{content:"";position:absolute;left:0;right:0;top:-46px;bottom:0; ...;animation:mcGridT 5s linear infinite}
@keyframes mcGridT{to{transform:translateY(46px)}}
```

Dopo 46 px il disegno è identico a quello di partenza, quindi il ritorno all'inizio non si vede.

Il titolo fa il glitch **una volta** quando apri la sezione:

```css
.hero h1{animation:glitchOnce 1.1s steps(1) .25s 1!important}
```

Su telefono e tablet (`@media (hover:none)`) le barre fisse hanno uno sfondo quasi pieno invece della sfocatura.

Infine gli elenchi lunghi (appunti del Diary, ticket, brani):

```css
.dy,.tk,.wi,[data-mr]{content-visibility:auto;contain-intrinsic-size:auto 120px}
```

- `content-visibility:auto` dice al browser di non impaginare né disegnare le righe fuori dallo schermo.
- `contain-intrinsic-size:auto 120px` dà un'altezza provvisoria; `auto` ricorda quella vera dopo la prima volta, così la barra di scorrimento non salta.

Per chi preferisce meno movimento (impostazione di accessibilità del telefono), `prefers-reduced-motion` spegne le animazioni ripetute.

## Come è stato provato
Stessa prova prima e dopo (`/tmp/ctest/perf.py`, processore rallentato ×4):

- Capri: processore da fermo 43% → 0%, cambio sezione 166 → 109 ms
- Oggi: 44% → 2%, 230 → 115 ms
- Ticket: 32% → 2%, 187 → 117 ms
- Musica: 45% → 2%, 371 → 78 ms
- Note: 28% → 4%, 155 → 129 ms

Le schermate prima e dopo sono uguali a occhio.

## Cosa si impara
- Prima **misura**, poi cambia: senza i numeri avremmo tolto effetti a caso.
- Un'animazione «piccola» ma infinita costa come una grande, perché tiene il browser sveglio sempre.
- `transform` e `opacity` sono gratis; ombre, filtri e sfocature no.
