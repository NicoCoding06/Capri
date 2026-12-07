---
data: 2026-12-08
tag: [fluidità, telefono, css, misure]
---
# Fluidità sul telefono: registro degli scatti, modalità leggera e transizioni native

## Il problema
Sul telefono Capri sembrava ancora poco fluido. Finora misuravamo su un telefono simulato: non sapevamo dove si inceppa davvero sul tuo.

## L'idea
1. Un **registro degli scatti** dentro Capri: misura i fotogrammi solo mentre tocchi o scorri e annota ogni blocco lungo (sezione, cosa avevi toccato, durata).
2. Una **modalità leggera**: via bagliori, ombre, sfocature e animazioni continue. Si accende da sola se il dispositivo fatica.
3. **Transizioni native** tra le sezioni (View Transitions): la sezione vecchia scivola via, la nuova entra dal lato giusto, barra e lettore restano fermi.

## Il codice, passo passo
Il registro parte a ogni gesto e si ferma 1,6 secondi dopo, così a riposo non consuma batteria:

```js
function fxKick(a){if(a)FX.act=a;const t=performance.now();FX.until=t+1600;
  if(!FX.raf){FX.lastT=t;FX.raf=requestAnimationFrame(fxFrame);}}
```

- `FX.act` ricorda l'azione («tocco #m-rot», «scorri musica», «sezione note»).
- `FX.until` è il momento in cui smettere di misurare.
- `requestAnimationFrame` chiama `fxFrame` a ogni fotogramma disegnato.

```js
function fxFrame(t){...const d=t-FX.lastT;FX.f++;if(d>50)FX.s++;if(d>150&&!FX.loaf)fxJank(d,'');...}
```

- `d` è il tempo tra due fotogrammi: a 60 Hz dovrebbe essere circa 16 ms.
- Oltre 50 ms vuol dire almeno due fotogrammi persi (`FX.s`).
- Oltre 150 ms è uno scatto che si vede: finisce nell'elenco.

Su Chrome c'è di più: `PerformanceObserver` con `long-animation-frame` dice anche **quale funzione** ha bloccato lo schermo (per esempio `DIV.onpointerdown`).

Ogni minuto le misure vanno in `localStorage` (`capri-fx`) e ogni 5 minuti anche al tablet con `POST /api/perf`. Il server le scrive in `fluidita.json`, un file a parte, fuori dal database e dalle copie notturne.

La modalità leggera è solo una classe su `<html>`:

```js
document.documentElement.classList.toggle('lite',FX.lite);
```

```css
html.lite *{box-shadow:none!important;text-shadow:none!important;backdrop-filter:none!important}
html.lite .amb,html.lite .mc-bg{display:none!important}
```

In automatico si accende se il browser dichiara poca memoria o pochi core (solo sui touch), oppure se negli ultimi giorni si è perso più del 12% dei fotogrammi.

Le transizioni: `route()` ora mette il cambio di sezione dentro una funzione `swap` e la passa a `document.startViewTransition(swap)`. Il browser fotografa la pagina prima e dopo e anima le due foto. Le regole CSS:

```css
.nav{view-transition-name:cp-nav}
::view-transition-old(cp-nav){display:none}
::view-transition-new(root){animation:vtIn .24s cubic-bezier(.2,.8,.2,1) both}
```

- Dando un nome alla barra (`cp-nav`), il browser la tratta a parte: niente animazione, e si mostra solo quella nuova.
- `html[data-vtd=b]` inverte il verso quando torni a una sezione più a sinistra.

## Come è stato provato
- Playwright su telefono simulato (390×844, CPU ×4): le transizioni partono, la barra non si sdoppia, in modalità leggera non ci sono transizioni.
- Un blocco finto di 300 ms dopo un tocco compare nel registro con la funzione colpevole.
- Il pannello menu ⋯ → Fluidità mostra le misure e copia il rapporto; il tablet riceve `fluidita.json`.

## Cosa si impara
Prima di ottimizzare bisogna misurare sul dispositivo vero: il simulatore non ha la scheda grafica del telefono. E l'effetto più bello è inutile se fa perdere fotogrammi: per questo la modalità leggera esiste.
