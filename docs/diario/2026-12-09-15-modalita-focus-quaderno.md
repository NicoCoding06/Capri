---
data: 2026-12-09
tag: grafica, focus
---
# Modalità focus senza resti del vecchio tema

## Il problema
In modalità focus (`#focus`) c'erano ancora la scritta «// FOCUS» da programmatore, orologi con il font da terminale e uno sfondo a macchie colorate.

## Cosa è cambiato
- «// FOCUS» diventa «Modalità focus», in corsivo con l'evidenziatore giallo come le altre etichette di Capri.
- Orologio in alto, quadrante del Pomodoro, orologio dello schermo di sotto e impostazioni del Pomodoro usano il font dei titoli (`--serif`).
- Sfondo di carta con la grana anche qui e nel cruscotto in carica (`.bc`).

## Il codice
```css
.fz-tag{font:italic 700 15px/1.2 var(--serif);color:var(--ink);background:linear-gradient(transparent 58%,color-mix(in srgb,var(--py) 75%,transparent) 58%);padding:0 3px}
.bc,.focus{background:var(--bg) var(--paper) 0 0/240px 240px}
```

L'evidenziatore è un gradiente: trasparente fino al 58% dell'altezza, poi giallo. Sembra un tratto di evidenziatore passato sulla metà bassa delle lettere.

Nota: di notte la modalità focus è volutamente scurita (`.bc.night`, luminosità al 45%), per non accecare se il tablet è sul comodino. Nelle foto fatte a mezzanotte si vede così.

## Come è stato provato
Foto della modalità focus su telefono e computer, in chiaro e in scuro. Nessun errore.

## Cosa si impara
Cercare nel CSS parole come `monospace` o `clip-path` aiuta a trovare i pezzi rimasti di uno stile vecchio.
