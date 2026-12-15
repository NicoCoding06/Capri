---
data: 2026-12-15
tag: ticket, telefono, finestre, avvisi
---
# Il suggerimento che bloccava la × della finestra

## Il problema
Nel controllo automatico di stamattina, sul telefono, ho aperto i Ticket e subito dopo «Nuovo ticket».
Appena entri nei Ticket, dopo 0,9 secondi, Capri mostra una volta sola il suggerimento
«💡 Scorri un ticket a destra per completarlo, a sinistra per rimandarlo». Resta a schermo circa 5 secondi.

Se in quei 5 secondi apri una finestra, sul telefono gli avvisi salgono in alto
(apposta: in basso coprirebbero «Crea ticket»). Ma lassù il suggerimento, lungo due righe,
**copriva il titolo della finestra e la ×**. E non solo alla vista: toccando la × il tocco finiva sull'avviso
e la finestra **non si chiudeva**. In più il suggerimento era segnato come «già visto», quindi non tornava più,
anche se l'avevi avuto davanti mezzo secondo.

La prova con Playwright (telefono 390×844, chiaro e scuro) lo conferma: al centro della × c'era l'elemento `toast`, e dopo il tocco la finestra era ancora aperta.

## L'idea
Il suggerimento parla della lista dei ticket, cioè di ciò che sta **sotto** la finestra: con la finestra aperta non serve.
Quindi, quando si apre una finestra, i suggerimenti spariscono. Se erano comparsi da meno di 3 secondi
(non hai fatto in tempo a leggerli) si cancella anche il segno «già visto», così ricompaiono la prossima volta.
Gli altri avvisi («Appunto salvato», gli errori) non cambiano.

## Il codice, passo passo
In `src/app.js`, dentro `hintOnce`, quando il suggerimento viene mostrato ricordo l'ora:

```js
toast('💡 '+msg,'');const t=$('#toasts').lastElementChild;if(t)t._at=Date.now();HINTS[k]=t;
```
- `toast(...)` aggiunge l'avviso in fondo al contenitore `#toasts`;
- `lastElementChild` è proprio quell'avviso; gli attacco `_at`, il momento in cui è comparso;
- `HINTS[k]` lo tiene da parte con il suo nome (qui `tkswipe`), come prima.

Poi una funzione nuova, piccola:

```js
function hintsAway(){for(const k in HINTS){const t=HINTS[k];if(!t||!t.isConnected)continue;
  if(Date.now()-(t._at||0)<3000)try{localStorage.removeItem('capri-hint-'+k);}catch(e){}
  t.remove();}}
```
- scorre i suggerimenti ricordati; `isConnected` dice se l'avviso è ancora sulla pagina (se è già sparito, salta);
- se è comparso da meno di 3000 ms, toglie dal dispositivo la chiave `capri-hint-tkswipe`: al prossimo disegno dei Ticket il suggerimento tornerà. Il `try` serve perché in navigazione privata `localStorage` può dare errore;
- `t.remove()` toglie l'avviso subito.

Infine `openModal`, che apre ogni finestra di Capri, la chiama come prima cosa:

```js
function openModal(html,{wide=false,close=null}={}){hintsAway(); …
```

Se invece fai davvero il gesto (scorri un ticket), `hintDone` continua a segnare il suggerimento come imparato, per sempre.

## Come è stato provato
- Telefono 390×844 con tocco, chiaro e scuro: Ticket, poi «Nuovo ticket» mezzo secondo dopo il suggerimento.
  Prima: avvisi visibili 1, al centro della × c'era `toast`, finestra ancora aperta dopo il tocco.
  Dopo: avvisi visibili 0, al centro della × c'è la ×, il tocco chiude la finestra.
- Dopo la finestra la chiave `capri-hint-tkswipe` non c'è più e, ricaricando la pagina, il suggerimento ricompare una volta.
- Giro di tutte le sezioni (Oggi, Ticket, Diary, Note, Calendario, Musica, Libri, Fitness) su telefono e computer, in chiaro e in scuro: nessun errore della pagina.
- Processore rallentato ×4 sul telefono, pagine ferme: 5-15 ms ogni 3 secondi come prima. Musica: dal tocco al suono 171-201 ms, salti di brano 70-157 ms, nessuna copertina rotta.

## Cosa si impara
Un avviso che «galleggia» sopra tutto non è solo un disegno: prende anche i tocchi.
Quando lo spostiamo (qui in alto, con la finestra aperta) bisogna chiedersi cosa c'è sotto in quel punto.
E un aiuto mostrato una volta sola deve contare come visto solo se si è fatto in tempo a leggerlo.
