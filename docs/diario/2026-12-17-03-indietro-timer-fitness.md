---
data: 2026-12-17
tag: fitness, navigazione, bug
---

# Il tasto indietro riduce il timer del Fitness

## Il problema

Durante l'allenamento il timer del Fitness copre tutto lo schermo. Premendo il tasto indietro (quello di Android o la freccia del browser), il timer restava lì.
Sotto, però, Capri tornava alla sezione precedente, per esempio il Calendario. Poi, premendo «Riduci», ci si ritrovava in un posto diverso da quello di partenza.
Le finestre normali (`openModal`) e il lettore dei libri (`rdOpen`) invece si chiudono con il tasto indietro. Il timer era l'unico che non lo faceva.

## L'idea

Ho copiato il metodo del lettore dei libri:
- quando il timer si apre, si aggiunge un passo finto nella cronologia del browser (`history.pushState`), con il segno `{ft:1}`;
- il tasto indietro toglie quel passo. Una funzione che ascolta `popstate` se ne accorge e riduce il timer, come se si fosse premuto «Riduci»;
- l'allenamento continua a correre, e il pulsante «Riprendi» nella sezione lo riapre;
- se invece il timer si chiude con «Riduci» o «Chiudi», il passo finto si toglie da solo (`history.back()`). Così il tasto indietro dopo porta davvero alla sezione precedente.

Un caso in più: con la domanda «Termino adesso?» aperta sopra il timer, il tasto indietro deve chiudere solo la domanda, come «Annulla».

## Il codice

```js
  try{history.pushState({ft:1},'');}catch(e){}
```

In `ftOpen`, subito dopo aver messo il timer nella pagina, si aggiunge il passo con il segno `ft`. Il `try` evita errori nei rari casi in cui il browser non lo permette.

```js
function ftClose(silent){…
  if(silent!==true&&history.state&&history.state.ft){try{CMBACK=true;history.back();}catch(e){}}
```

- `ftClose` riceve `silent`. Vale `true` quando la chiusura arriva già dal tasto indietro: lì il passo è già stato tolto.
- Negli altri casi, se il passo finto è ancora in cima (`history.state.ft`), lo si toglie con `history.back()`.
- `CMBACK=true` avvisa l'ascoltatore delle finestre che questo «indietro» l'abbiamo fatto noi: non deve chiudere niente.

```js
addEventListener('popstate',()=>{if(!FTR.el||(history.state&&history.state.ft)||!OV.hidden)return;
  const q=document.querySelector('.uia:not(.out)');
  if(q){try{history.pushState({ft:1},'');}catch(e){}const c=q.querySelector('[data-r="0"]');if(c)c.click();return;}
  ftClose(true);});
```

- Se il timer non è aperto, o siamo ancora sul passo `ft`, o c'è una finestra normale aperta (che si chiude per conto suo), non si fa niente.
- `.uia` è la domanda di conferma (`uiConfirm`), che non ha un passo suo nella cronologia. Se è aperta, si rimette il passo del timer e si preme il suo «Annulla».
- Altrimenti si riduce il timer con `ftClose(true)`.

## Come è stato provato

Server di prova, telefono e computer, partendo da Calendario → Fitness:
- timer aperto, poi indietro: il timer si riduce, l'indirizzo resta `#fitness` e compare «Riprendi»;
- «Riprendi», poi «Riduci», poi indietro: si torna a `#calendario`, senza passi in più nella cronologia;
- «Termina», poi indietro: la domanda si chiude e il timer resta aperto;
- «Termina» confermato: compare «Allenamento interrotto»; «Chiudi» lascia la cronologia pulita.

Giro di tutte le sezioni su telefono e computer, chiaro e scuro: nessun errore nella pagina.

## Cosa si impara

Su telefono il tasto indietro è il gesto più naturale per «chiudi questa cosa». Tutto ciò che copre lo schermo dovrebbe avere il suo passo nella cronologia e toglierlo quando si chiude in altro modo.
Le finestre sovrapposte vanno pensate insieme: l'«indietro» deve chiudere solo quella più in alto.
