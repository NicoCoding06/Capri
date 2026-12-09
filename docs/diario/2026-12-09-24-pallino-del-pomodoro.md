---
data: 2026-12-09
tag: fluidità, pomodoro
---
# Il pallino del Pomodoro che faceva lavorare il telefono

## Il problema
Nel controllo automatico di stamattina ho misurato ogni sezione con il processore rallentato quattro volte (come un telefono economico). In Oggi, **a pagina ferma**, il browser ricalcolava gli stili **182 volte in 3 secondi** e spendeva 170 ms di processore: in pratica lavorava a ogni fotogramma anche senza che tu toccassi niente. Le altre sezioni stavano a 0.

Cercando le animazioni in corso con `document.getAnimations()` è saltata fuori una sola: `pmBlink`, il rombo del Pomodoro che lampeggia per dire «sei a questo giro».

## Perché succedeva
Il lampeggio era scritto così:

```css
.pm-dots i.cur{animation:pmBlink 1.2s steps(1) infinite}
@keyframes pmBlink{50%{border-color:transparent}}
```

- Cambiava il **colore del bordo**. Il colore non è una proprietà che la scheda grafica sa animare da sola: ogni fotogramma il processore deve ricalcolare lo stile e ridipingere.
- `steps(1)` fa sì che si veda solo «acceso/spento», ma il browser controlla lo stesso l'animazione a ogni fotogramma.

La regola di Capri (scritta in CLAUDE.md) dice proprio: animazioni continue solo con `transform` e `opacity`, le due proprietà che la scheda grafica muove senza disturbare il processore. Questa era sfuggita.

## Il codice, passo passo
1. Il lampeggio ora usa la trasparenza:

```css
@keyframes pmBlink{50%{opacity:0}}
```

- Il rombo «corrente» non è mai pieno (è pieno solo chi ha già finito il giro), quindi l'unica cosa visibile è il bordo: farlo sparire con `opacity:0` dà esattamente lo stesso effetto di prima.

2. Nella modalità leggera il lampeggio si ferma del tutto:

```css
html.lite .hero::before,html.lite .sync.ok::before,html.lite .pm.run .pm-dial::before,html.lite .pm-dots i.cur{animation:none!important}
```

- La modalità leggera (`html.lite`) promette «niente animazioni continue». Provando ho visto che lì anche la versione con `opacity` tornava sul processore (107 ricalcoli in 3 s), quindi la cosa più semplice e sicura è spegnerla, come già si fa con le altre animazioni continue di questa riga.

## Come è stato provato
Con Playwright, telefono 390×844, processore rallentato ×4, misurando `RecalcStyleCount` e `TaskDuration` per 3 secondi a pagina ferma:

| | prima | dopo |
|---|---|---|
| Oggi, prima apertura | 182 ricalcoli, 170 ms | 0 ricalcoli, 5 ms |
| Oggi, tornandoci (modalità leggera attiva) | 108 ricalcoli | 0 ricalcoli |

Su una pagina di prova a parte ho confrontato quattro versioni del lampeggio: con `border-color` 180 ricalcoli in 3 s, con `opacity` (con o senza `steps`) 0. Nessun errore nuovo nelle prove da telefono e computer.

## Cosa si impara
- Un'animazione minuscola (un rombo di 9 punti) può tenere sveglio il processore quanto una grande, se anima la proprietà sbagliata.
- `document.getAnimations()` elenca tutte le animazioni in corso: è il primo posto dove guardare quando una pagina ferma consuma.
- Per far lampeggiare qualcosa basta `opacity`; colori, bordi e ombre vanno animati solo per brevi transizioni, mai all'infinito.
