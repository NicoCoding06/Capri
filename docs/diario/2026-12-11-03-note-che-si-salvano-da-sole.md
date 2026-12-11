---
data: 2026-12-11
tag: note, dati, affidabilità
---
# Le note si salvano da sole

## Il problema
Nico ha scritto una nota ed è uscito da Capri senza premere «Fatto». La nota è andata persa. Il motivo: una nota veniva salvata **solo** alla chiusura della sua finestra. Se l'app veniva chiusa o messa in sottofondo con la finestra ancora aperta, il testo restava solo nella memoria della pagina, e quando il telefono chiudeva la pagina spariva. Sul tablet non era mai arrivato niente, quindi non c'era modo di recuperarlo.

## L'idea
Tre reti di sicurezza, una dentro l'altra:
1. **Bozza nel dispositivo** a ogni tasto (localStorage): anche se tutto il resto fallisce, il testo resta nel telefono.
2. **Salvataggio automatico** sul tablet 1,5 secondi dopo che smetti di scrivere.
3. **Salvataggio all'uscita**: quando l'app va in sottofondo o la pagina si chiude, la nota aperta si salva subito.

All'avvio, se nel dispositivo è rimasta una bozza più nuova della nota sul tablet (per esempio perché il tablet era spento), Capri chiede: «C'è una nota non salvata (11 dicembre, 15:30): «…». La recupero?».

## Il codice, passo passo
Dentro la finestra della nota, a ogni modifica:

```js
const nmTouch=()=>{ … read();localStorage.setItem('capri-bozza-nota',JSON.stringify({id:d.id,at:Date.now(),d:body(d)})); … clearTimeout(nmT);nmT=setTimeout(()=>{ … saveN();},1500);};
DLG.addEventListener('input',nmTouch);DLG.addEventListener('change',nmTouch);
```

- `read()` copia nei dati quello che c'è nei campi.
- La bozza va in `localStorage` con il codice della nota e l'ora.
- `clearTimeout` + `setTimeout(…,1500)`: ogni tasto sposta in avanti il salvataggio. Si salva quando ti fermi 1,5 secondi, non a ogni lettera.

Il salvataggio (`saveN`) ora si ricorda l'ultima versione salvata (`orig`), così non manda due volte la stessa cosa. Quando il tablet conferma (`put(...).then(ok=>…)`), la bozza viene cancellata con `bozzaClear`.

Uscita dall'app:

```js
addEventListener('pagehide',()=>{if(NM_SAVE)NM_SAVE();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&NM_SAVE)NM_SAVE();});
```

`NM_SAVE` esiste solo mentre una nota è aperta. `visibilitychange` scatta quando passi a un'altra app o spegni lo schermo; `pagehide` quando la pagina si chiude.

All'avvio, `bozzaCheck` confronta la bozza con la nota sul tablet: se sono uguali, o il tablet ha una versione più nuova, o la bozza è vuota, la cancella in silenzio. Altrimenti chiede se recuperarla, la salva e apre la nota.

## Come è stato provato
Con Playwright:
1. nuova nota, scritto il testo, aspettato 2 secondi: la nota è sul tablet senza premere «Fatto»;
2. scritta una parola e simulato il passaggio a un'altra app: salvata subito;
3. chiusa la pagina di colpo: salvata;
4. server spento, nota scritta, pagina chiusa; poi server riacceso e Capri riaperto: compare la domanda di recupero, si risponde OK e la nota è sul tablet e si apre con il testo intero.

## Cosa si impara
Non bisogna affidare i dati a un solo momento («quando premi Fatto»). Meglio salvare spesso, salvare quando l'utente se ne va, e tenere una copia locale di riserva.
