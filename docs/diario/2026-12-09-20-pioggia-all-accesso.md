---
data: 2026-12-09
tag: grafica, fluidità
---
# Una pioggia leggera nella schermata di accesso

## L'idea
La schermata di accesso è la prima cosa che vedi. Per darle l'atmosfera malinconica del tema, dietro la scheda cade una pioggia leggera fatta di trattini obliqui, come nelle vignette disegnate a mano. La nuvoletta sopra il logo completa la scena.

## Il codice, passo passo
Il disegno delle gocce è un piccolo SVG (140×180 punti) con otto trattini obliqui, scritto direttamente nel CSS come `data:`:

```css
.gate::before{content:"";position:fixed;left:0;right:0;top:-180px;height:calc(100% + 360px);z-index:-1;pointer-events:none;opacity:.18;background:var(--ink);
  -webkit-mask:url("data:image/svg+xml,…") 0 0/140px 180px;mask:url("data:image/svg+xml,…") 0 0/140px 180px;animation:gateRain 1.4s linear infinite}
@keyframes gateRain{to{transform:translate(-20px,180px)}}
```

- `::before` crea uno strato senza toccare l'HTML; `z-index:-1` e `isolation:isolate` sul contenitore lo tengono dietro la scheda.
- **Il colore**: lo strato è pieno del colore dell'inchiostro (`--ink`) e la `mask` lascia vedere solo i trattini. Così le gocce sono scure sulla carta chiara e chiare nel tema scuro, senza scrivere due versioni.
- **Il movimento**: lo strato è più alto dello schermo di 360 px e scorre in giù di 180 px (l'altezza di un quadrotto) e un po' a sinistra, poi ricomincia. Siccome il motivo si ripete ogni 180 px, il salto non si vede: sembra una pioggia continua.
- Si muove solo con `transform`: lo fa la scheda grafica, il processore resta libero.
- `opacity:.18`: si vede appena.
- Con la modalità leggera o «riduci movimento» la pioggia resta ferma.

## Come è stato provato
Foto della schermata di accesso sul telefono, in chiaro e in scuro: trattini sottili dietro la scheda, scuri sulla carta e chiari al buio.

## Cosa si impara
Una `mask` trasforma un disegno in una «forma» da riempire con qualsiasi colore: così lo stesso disegno funziona con tutti i temi.
