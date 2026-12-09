---
data: 2026-12-09
tag: calendario, ticket, grafica
---
# Calendario: i ticket col colore della priorità

## Il problema
Nel calendario i ticket avevano il colore della priorità, ma ingrigito dalla funzione `cc()`. In più un ticket scaduto diventava rosso, qualunque fosse la priorità: un «Bassa» scaduto e un «Critica» scaduto erano uguali.

## L'idea
Come nella lista dei Ticket: il colore dice la **priorità** (verde, giallo, arancio, rosso, pieni). La **scadenza passata** ha un segno a parte: un contorno rosso tratteggiato sull'etichetta del giorno, un anellino rosso attorno al pallino sul telefono, e la parola «scaduto» nell'elenco del giorno.

## Il codice
1. In `calEvents` il ticket tiene sempre il colore della priorità; `late` dice solo se è scaduto:

```js
add(k.due,{k:'t',o:0,c,late:k.due<t, … })
```

2. Nel disegno, i ticket (`x.k==='t'`) usano il colore così com'è, gli altri eventi (ricorrenze, diario) passano ancora da `cc()`:

```js
style="--c:${x.k==='t'?x.c:cc(x.c)}"
```

3. Il segno «scaduto»:

```css
.cev.late{background:color-mix(in srgb,var(--c) 22%,transparent);border-left-color:var(--c);outline:1.5px dashed var(--pr4);outline-offset:-1.5px}
.cdots i.late{outline:1.5px solid var(--pr4);outline-offset:1px}
```

`outline` disegna un contorno senza cambiare la misura dell'elemento; con `outline-offset` negativo sta dentro il bordo, positivo fuori.

4. La legenda sotto il calendario mostra i quattro pallini della priorità e il cerchietto rosso «scaduto».

## Come è stato provato
Foto del calendario su telefono (chiaro e scuro) e computer: giorni con pallini verdi, gialli, arancio e rossi; i ticket scaduti hanno il contorno rosso; legenda leggibile.

## Cosa si impara
Quando un elemento deve dire due cose (priorità e scadenza), si possono usare due proprietà diverse: il colore per una, il contorno per l'altra.
