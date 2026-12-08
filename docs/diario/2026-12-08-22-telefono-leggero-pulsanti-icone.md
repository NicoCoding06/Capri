---
data: 2026-12-08
tag: fluidità, telefono, pulsanti, icone
---
# Telefono più leggero e pulsanti con le icone

## Il problema
Nico: «così non ci posso lavorare». Sul telefono Capri era ancora pesante, e alcuni pulsanti avevano scritte più grandi del pulsante. «✓ Completa» usciva dalla scheda del ticket, «Salva nome» andava a capo, «Schermo sempre acceso: spento (tocca per attivare)» occupava quattro righe.

## Cosa pesava davvero
Cercando le cose costose sui telefoni ho trovato:
1. **La «grana»**: un livello fisso a tutto schermo, sopra a tutto, con `mix-blend-mode: overlay`. Una fusione così obbliga il telefono a rimescolare **ogni pixel dello schermo a ogni fotogramma** mentre scorri. Togliendola, nella prova di scorrimento il tempo medio per fotogramma scende da 30 a 22-24 ms.
2. **Le righe scanline** fisse sopra la pagina, che vanno ricomposte a ogni movimento.
3. **Le sfocature dello sfondo** (`backdrop-filter`): sul mini lettore, sulle finestre, sui pannelli. Una sfocatura sopra qualcosa che scorre va ricalcolata a ogni fotogramma.
4. **Le transizioni tra le sezioni**: belle, ma per circa un quarto di secondo bloccano i tocchi. Sul telefono il cambio istantaneo si sente più reattivo.

## Il codice
```css
@media (pointer:coarse){
  .grain,body::after{display:none!important}
  *,*::before,*::after{backdrop-filter:none!important}
  #mp{background:rgba(14,12,18,.985)!important}
}
```
- `pointer:coarse` = il puntatore è un dito: vale su telefoni e tablet, non al computer col mouse, dove gli effetti restano.
- Senza sfocatura, gli sfondi diventano quasi pieni (`.985` di opacità), così sotto non si legge niente di confuso.

```js
const fxVT=()=>{const p=fxVTpref();if(p==='off'||(p==='auto'&&matchMedia('(pointer:coarse)').matches))return false;...};
```
- Le transizioni dipendono da una scelta (`capri-vt`): in automatico sono spente sul telefono e accese al computer. In menu ⋯ → Fluidità puoi scegliere «Sempre» o «Mai».

Le luci colorate di sfondo ora sono sfumature disegnate una volta sola (`radial-gradient`), al posto di maschere su livelli grandi.

## Pulsanti con le icone
```html
<button class="btn sm ghost ic-m" aria-label="Rimanda">${ico('clock')}<span class="bl">Rimanda</span></button>
```
```css
@media (max-width:699px){ .btn.ic-m .bl{display:none} }
```
- Il testo sta in `<span class="bl">`: sotto i 700 px si nasconde e resta solo l'icona.
- `aria-label` dice comunque il nome del pulsante ai lettori di schermo.

Dove è stato usato:
- nei ticket: Apri (freccia), Rimanda (orologio), Focus (timer); «Completa» tiene la scritta e prende tutto lo spazio che resta;
- in Musica: Seleziona e Festa;
- nel menu: «Salva nome» diventa ✓, e «Schermo sempre acceso» si accorcia in «sì/no».

Due nuove icone: `i-clock` e `i-open`.

## Come è stato provato
- Un controllo automatico su tutte le sezioni a 360 e 390 px cerca pulsanti con testo tagliato o che esce: nessuno rimasto (a parte la mascotte, che sporge apposta).
- Prova di scorrimento con processore rallentato ×4: da 30 a circa 22 ms per fotogramma.
- Le prove generali su telefono e computer passano senza errori.

## Cosa si impara
Gli effetti «a tutto schermo» (fusioni, sfocature, livelli fissi sopra la pagina) sono i più costosi in assoluto sul telefono: anche se quasi non si vedono, si pagano a ogni fotogramma.
