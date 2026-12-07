---
data: 2026-12-08
tag: [giri, musica, gesti, animazioni]
---
# Giro 7: il lettore grande sale e scende

## Il problema
Il lettore grande compariva e spariva di colpo (`hidden` acceso/spento). Sul mini lettore si poteva già scorrere di lato per cambiare brano, ma non verso l'alto per aprirlo, come nelle app di musica.

## L'idea
- Aprendolo, il lettore sale dal basso in un terzo di secondo; chiudendolo scende e sfuma.
- Se lo stai trascinando giù col dito, la chiusura parte da dove l'hai lasciato.
- Sul mini lettore, un colpo verso l'alto apre il lettore grande.

## Il codice
```css
#mpf:not([hidden]):not(.closing) .mpf-in{animation:mpfUp .34s cubic-bezier(.2,.85,.25,1) both}
@keyframes mpfUp{from{transform:translateY(28%);opacity:.4}}
```
- L'animazione parte da sola appena `hidden` viene tolto: il browser la avvia quando l'elemento diventa visibile.
- La curva `cubic-bezier(.2,.85,.25,1)` parte veloce e frena alla fine: sembra «appoggiarsi».

```js
f.classList.add('closing');f._ct=setTimeout(()=>{f.hidden=true;f.classList.remove('closing');...},240);
```
- Per chiudere serve tempo: prima la classe `closing` (che sposta in giù e sfuma), poi dopo 240 ms il vero `hidden`.
- `clearTimeout(f._ct)` in `mOpen` evita un pasticcio se lo riapri mentre si sta chiudendo.

```js
if(!g.moved&&dy<-28&&Math.abs(dy)>Math.abs(dx)*1.3){g=null;mp.dataset.noclick=Date.now();mOpen();return;}
```
- Se il dito sale di almeno 28 px e più in verticale che in orizzontale, si apre il lettore. `noclick` evita che il tocco diventi anche un clic.
- Il mini lettore ha `touch-action:none`: senza, il browser avrebbe usato il gesto per scorrere la pagina e Capri non l'avrebbe ricevuto.

In modalità leggera e con «riduci movimento» niente animazioni: si apre e si chiude all'istante.

## Come è stato provato
Gesti simulati con eventi touch veri (Chrome DevTools Protocol): su = apre, Esc = classe `closing` e poi chiuso, sinistra = brano successivo.

## Cosa si impara
Per animare una chiusura bisogna aspettare la fine dell'animazione prima di nascondere l'elemento: `hidden` subito la taglierebbe.
