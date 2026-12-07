---
data: 2026-12-08
tag: [giri, oggi, comodità]
---
# Giro 14: le schede di Oggi si chiudono

## Il problema
Oggi è una pila lunga di schede: Pomodoro, meteo, piano, da fare, settimana, ripasso, Diary, note… Non tutte servono a tutti, ma bisognava scorrerle ogni volta.

## L'idea
Toccando il titolo di una scheda la si chiude: resta solo la riga del titolo, con una freccia ∨ per riaprirla. La scelta è ricordata su quel dispositivo (puoi tenere il meteo chiuso sul telefono e aperto sul tablet).

## Il codice
```js
const k=icon+':'+String(title).replace(/<[^>]+>/g,'').trim().split(/\s+/)[0];
```
- Ogni scheda ha un nome stabile (`data-ok`): l'icona più la prima parola del titolo, senza tag HTML. Non si usa il titolo intero perché a volte contiene numeri che cambiano.

```js
const s=oShut(),on=!c.classList.toggle('shut');if(on)s.delete(k);else s.add(k);
localStorage.setItem('capri-oggi-chiuse',JSON.stringify([...s]));
```
- `classList.toggle` restituisce `true` se ha appena aggiunto la classe: qui `on` vuol dire «ora è aperta».
- L'elenco delle schede chiuse è un `Set` salvato come array JSON.

```css
#o-dash .card.shut>:not(h2){display:none!important}
```
- Una scheda chiusa nasconde tutto tranne il titolo.

Il tocco non chiude la scheda se colpisce un link o un pulsante dentro il titolo (per esempio «Tutti →»).

## Come è stato provato
Due schede chiuse, cambio sezione e ricarica della pagina: restano chiuse.

## Cosa si impara
Lasciare scegliere a chi usa l'app cosa vedere spesso vale più di indovinare un ordine perfetto per tutti.
