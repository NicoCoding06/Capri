---
data: 2026-12-09
tag: ticket, oggi, grafica
---
# Il colore della priorità anche in Oggi e in modalità focus

## Il problema
Dopo il cambio dei colori di priorità, in Oggi gli avvisi dei ticket («scaduto da 3 giorni», «scade domani») avevano ancora la banda del colore della scadenza: rosso per gli scaduti, arancio per quelli vicini. Così lo stesso ticket era giallo nella lista dei Ticket e rosso in Oggi. In modalità focus, invece, il colore passava ancora da `cc()`, che lo ingrigiva.

## L'idea
Ogni informazione ha il suo segno:
- la banda e il fondo dell'avviso hanno il colore della **priorità**, come nella scheda del ticket;
- il pallino ha il colore della **scadenza**: rosso se scaduto, arancio se vicino.

## Il codice
Ogni avviso di un ticket porta anche il colore della priorità (`u`):

```js
late…forEach(t=>al.push({c:'var(--u4)',u:URG[t.urg||2].c, … }))
```

e nel disegno la banda usa `u` quando c'è, mentre il pallino tiene `c`:

```js
`<button class="alert${x.u?' al-tk':''}" style="--c:${x.u||cc(x.c)}" …><span class="dot" style="--c:${cc(x.c)}"></span>…`
```

Il pallino ha il suo `style="--c:…"`, che vale solo per lui: le variabili CSS si possono ridefinire su un elemento figlio.

Il fondo tinto:

```css
.alert.al-tk{background:color-mix(in oklab,var(--c) calc(10% + var(--prx,0%)),var(--p1));border-left-width:7px}
```

Gli avvisi che non sono di un ticket (per esempio «Attiva notifiche») restano come prima.

## Come è stato provato
Foto di Oggi su telefono, chiaro e scuro: ticket Media con banda gialla, Critica rossa, pallini rossi per gli scaduti e arancio per «scade domani».

## Cosa si impara
Quando due informazioni vogliono lo stesso colore (priorità e scadenza), conviene dare a ciascuna un segno diverso invece di farle litigare.
