---
data: 2026-12-09
tag: grafica, thor
---
# Lo schermo di sotto del Thor diventa «Quaderno»

## Il problema
Lo schermo di sotto dell'AYN Thor (`#sotto`) era rimasto con pezzi del vecchio tema: sfondo a gradienti colorati, scritta «// in attesa…» come un commento di codice, orologio con il font da terminale e pulsanti con gli angoli tagliati. Anche i pulsanti del Pomodoro avevano gli angoli tagliati, e nelle pause il testo di «Riprendi» era scuro su verde scuro: si leggeva male.

## Cosa è cambiato
- Sfondo di carta con la grana, come il resto di Capri.
- Orologio e intestazione con il font dei titoli (`--serif`).
- Schede in basso (Lettura, Libreria, Indice, Focus) come pulsanti con bordo a china; quella scelta è gialla con l'ombra piena.
- Grandi pulsanti «pagina avanti/indietro» con bordo a china; quello principale giallo.
- Nell'attesa compare la nuvoletta, con la scritta «In attesa dello schermo di sopra…».
- Pomodoro: niente più angoli tagliati, bordo a china; nelle pause il testo di «Riprendi» usa il colore della carta, così si legge sia in chiaro che in scuro.

## Il codice
Il punto chiave è togliere il ritaglio degli angoli:

```css
.du-tabs button{clip-path:none;border:1.5px solid var(--ink);border-radius:3px;background:var(--p1);color:var(--ink);font:600 15px/1 var(--serif)}
.pm-b{clip-path:none;border-radius:3px}
```

`clip-path:polygon(...)` ritagliava due angoli in diagonale (era lo stile «fantascienza»). `clip-path:none` lo spegne.

Per il testo nelle pause:

```css
.pm[data-ph=s] .pm-go,.pm[data-ph=l] .pm-go{color:var(--p1)}
```

`data-ph` è la fase del Pomodoro (`s` pausa breve, `l` pausa lunga). `--p1` è il colore della carta: chiaro nel tema chiaro (testo chiaro sul verde scuro), scuro nel tema scuro (testo scuro sul verde chiaro).

## Come è stato provato
Foto dello schermo di sotto (640×480) in chiaro e in scuro, nella scheda Lettura in attesa e nella scheda Focus con il Pomodoro in pausa. Nessun errore.

## Cosa si impara
Quando si cambia tema conviene passare anche dalle pagine che si usano meno: lì restano più facilmente pezzi del vecchio stile.
