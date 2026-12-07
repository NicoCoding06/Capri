---
data: 2026-12-07
tag: verifica, interfaccia, telefono
---
# Ciclo di verifica 4: gli avvisi non coprono più i moduli

## Come è stato verificato
Prove «da utente vero» sul telefono simulato:
- comando vocale con un finto Whisper: «metti la trap» → parte Trap e drill. Whisper si accende al tocco del microfono, come previsto;
- nuovo ticket dal pulsante +;
- nuova nota;
- lettore a schermo intero.

Su ogni passo una schermata.

## Cosa è venuto fuori
Nella schermata del «Nuovo ticket», il suggerimento «💡 Scorri un ticket a destra…» compariva in basso, **sopra i campi del modulo e vicino al pulsante «Crea ticket»**.
Lo stesso valeva per qualsiasi avviso arrivato con una finestra aperta.

## Le correzioni

### 1. I suggerimenti aspettano che la finestra si chiuda

```js
setTimeout(()=>{if(S.view!==v||!OV.hidden)return; ... toast('💡 '+msg,'');},900);
```

`OV` è lo sfondo scuro delle finestre: quando una finestra è aperta, `OV.hidden` è `false`.
Il suggerimento in quel caso non viene mostrato e non si segna come visto, quindi compare la prossima volta che la lista è libera.

### 2. Con una finestra aperta, gli avvisi vanno in alto

```css
@media (max-width:700px){body.lock .toasts{top:calc(10px + var(--sat));bottom:auto;left:12px;right:12px;max-width:none}}
```

- `body.lock` è la classe che `openModal` mette alla pagina quando apre una finestra (serve anche a bloccare lo scorrimento sotto).
- Solo sul telefono (`max-width:700px`) gli avvisi si spostano in cima. `var(--sat)` è lo spazio della tacca dello schermo: l'avviso resta visibile.

## Come è stato provato
- Dopo aver azzerato il suggerimento, ho aperto il nuovo ticket: nessun suggerimento sopra la finestra.
- Chiusa la finestra, il suggerimento compare sulla lista, che è il posto giusto.

## Cosa si impara
- Ogni messaggio a comparsa deve chiedersi cosa sta coprendo.
- Una classe sul `body` (`lock`) è un modo semplice per far reagire tutto il CSS allo stato della pagina.
