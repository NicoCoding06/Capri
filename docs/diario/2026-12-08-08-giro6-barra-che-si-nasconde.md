---
data: 2026-12-08
tag: [giri, telefono, interfaccia, bug]
---
# Giro 6: la barra in alto si nasconde mentre scorri

## Il problema
Sul telefono la barra in alto (logo, ricerca, +, ⋯) occupa sempre circa 60 pixel. Mentre leggi un elenco lungo non serve.

## L'idea
Come in molte app: scorrendo in giù la barra sale e sparisce; appena scorri un po' in su torna. Sotto i 80 pixel di scorrimento resta sempre visibile.

## Il codice
```js
acc=(d*acc>0?acc:0)+d;
if(acc>28)document.body.classList.add('top-hide');else if(acc<-14)document.body.classList.remove('top-hide');
```
- `d` è quanto hai scorso dall'ultimo fotogramma; `acc` somma gli spostamenti nella stessa direzione (se cambi direzione riparte da zero, perché `d*acc` diventa negativo).
- Servono 28 px in giù per nasconderla e solo 14 in su per farla tornare: tornare indietro deve essere facile.
- Il calcolo avviene una volta per fotogramma (`requestAnimationFrame`), non a ogni evento di scorrimento.

### Il bug trovato provando
La prima versione spostava la barra con `transform:translateY(-110%)`. Risultato: sparivano **anche i pulsanti delle sezioni in basso**. Il motivo: `.nav` sta dentro `.top`, e un elemento `position:fixed` dentro un genitore con `transform` non si aggancia più allo schermo ma al genitore. La barra delle sezioni andava su insieme all'altra, fuori dallo schermo.

La soluzione è spostare il valore `top` della barra appiccicosa (`position:sticky`):

```css
body.top-hide .top{top:calc(-70px - var(--sat,0px))}
```
- Una barra sticky con `top` negativo si «appiccica» 70 px sopra lo schermo, cioè non si vede. `top` non crea quel problema.
- `--sat` è lo spazio dell'ora e della batteria in alto sull'iPhone: lì resta una fascia scura (`html::before`), così i contenuti non ci passano sotto.

In più la modalità leggera spegne anche le righe «scanline» a tutto schermo.

## Come è stato provato
Playwright: scorrendo in giù la barra sparisce, un po' in su torna; la barra delle sezioni resta in basso (prima del rimedio finiva a −1171 px); cambiando sezione la barra riappare e lo scorrimento ricordato del giro 5 funziona.

## Cosa si impara
`transform` crea un nuovo «riferimento» per gli elementi fissi dentro di lui: è una delle trappole più comuni del CSS. Provare sempre anche ciò che sta intorno all'elemento che si modifica.
