---
data: 2026-12-07
tag: verifica, telefono, finestre
---
# Giro extra 2: la barra «Fatto» tocca il fondo dello schermo

## Come è stato verificato
Prove sulle finestre del telefono:
- nota chiusa con la × e con il tasto Indietro: salvata in tutti e due i casi;
- gesto a sinistra su un ticket: si apre «Rimanda»;
- nuovo appunto del Diary.

## Cosa è venuto fuori
Nel «Nuovo appunto» (e nelle note) i pulsanti sotto il testo («✦ Migliora il testo», «Crea un ticket»…) si vedevano **sotto** la barra con «Fatto»,
in una striscia di 20 pixel tra la barra e il fondo dello schermo. Sembrava una finestra rotta.

Misurando le posizioni (`getBoundingClientRect`):
- la finestra arriva al fondo dello schermo (844);
- la barra si fermava a 824.

Il motivo: un elemento `position:sticky` con `bottom:0` si ferma dentro lo spazio interno (padding) del contenitore che scorre, e la finestra ha 20 px di padding in basso.

## La correzione (`src/shell.html`, blocco telefono)

```css
.dlg>.mf{background:#0e0e11;bottom:calc(-20px - var(--sab)); ...}
```

- `bottom` negativo quanto il padding della finestra: la barra arriva proprio al bordo dello schermo.
- `var(--sab)` è lo spazio in basso degli iPhone senza tasto Home (la barretta): resta compreso.
- Sfondo pieno invece che quasi trasparente, così il testo che scorre sotto non si intravede.

## Come è stato provato
Stessa misura: ora la barra va da 775 a 844, cioè fino al fondo. Nella schermata non si vede più niente sotto «Fatto».

## Cosa si impara
- `sticky` lavora dentro il padding del contenitore che scorre: se il contenitore ha padding, serve un offset negativo uguale.
- Misurare le posizioni dice subito la verità su un difetto grafico.
