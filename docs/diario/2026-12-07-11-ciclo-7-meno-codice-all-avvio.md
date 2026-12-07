---
data: 2026-12-07
tag: verifica, avvio, prestazioni
---
# Ciclo di verifica 7: 300 KB di codice in meno all'avvio

## Come è stato verificato
Tre prove di resistenza, tutte superate:
- **memoria**: 210 cambi di sezione e 120 aperture e chiusure di finestre. La memoria resta ferma intorno a 3,8 MB e il numero di «ascoltatori» di eventi torna sempre a 228: niente perdite;
- **senza rete**: compare «Sei offline · riprovo da solo». Al ritorno della rete una nota scritta nel frattempo da un altro dispositivo arriva in 1 secondo e la barra sparisce;
- **pulsanti senza nome**: nessuno, esclusi quelli fuori dallo schermo (che il browser salta apposta).

Poi l'avvio a freddo, con rete a 3 Mbit/s e processore rallentato ×4, guardando ogni file scaricato.

## Cosa è venuto fuori
A ogni apertura la pagina caricava ed eseguiva due librerie grandi, anche quando non servivano:
- `vendor/supabase.js` (221 KB): serve solo alla versione su GitHub Pages. Sul tablet Capri usa `capri-local.js`;
- `vendor/readability.js` (91 KB): serve solo quando un articolo salvato in «Da leggere» va ripulito.

Erano `<script>` normali in testa alla pagina: il browser si fermava a leggerli prima di mostrare qualsiasi cosa.

## La correzione
Tolti i due `<script>` da `src/shell.html`. Al loro posto, una funzione che carica uno script solo quando serve:

```js
const JSL={};function loadJs(src){return JSL[src]||(JSL[src]=new Promise((ok,ko)=>{
  const e=document.createElement('script');e.src=src;e.onload=ok;
  e.onerror=()=>{delete JSL[src];ko(new Error('script non caricato'));};document.head.append(e);}));}
```

- `JSL` ricorda le promesse già fatte: se due parti del sito chiedono lo stesso file, viene scaricato una volta sola.
- Se il caricamento fallisce, la promessa viene dimenticata (`delete JSL[src]`), così la volta dopo si riprova.

Poi:
- in `boot()`, solo per la versione su GitHub Pages: `if(!window.supabase)await loadJs('vendor/supabase.js')`;
- in `ltExtract()`, solo se c'è un articolo da ripulire: `await loadJs('vendor/readability.js')`.

## Come è stato provato
- Sito del tablet: nessuna delle due librerie viene scaricata; tutte le sezioni funzionano, telefono e computer senza errori.
- Versione GitHub Pages (servita in locale): Supabase viene caricato e la schermata di accesso compare come prima.

## Cosa si impara
- Ogni `<script>` in testa alla pagina ritarda la prima schermata, anche se il suo codice non verrà mai usato.
- «Caricare quando serve» (lazy loading) va accompagnato da una cache delle promesse, per non scaricare due volte.
