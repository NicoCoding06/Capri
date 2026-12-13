---
data: 2026-12-13
tag: grafica, note, oggi
---
# Il microfono e l'altoparlante al posto della campanella

## Il problema
Nel controllo automatico di stamattina ho aperto una nuova nota sul telefono. Il pulsante «Registra una nota vocale» aveva una **campanella**, come quello delle notifiche. Lo stesso nella pagina Oggi: il pulsante «Ascolta», che legge ad alta voce il riepilogo del giorno, mostrava ancora la campanella.

La campanella in Capri vuol dire «avviso»: notifiche giornaliere e sveglia. Vederla su «registra» e su «ascolta» confonde, perché non si capisce a colpo d'occhio cosa fa il pulsante.

## L'idea
Le icone giuste esistono già nel foglio dei disegni a matita di `src/shell.html`, ma nessuno le usava:
- `i-mic`, un microfono, per registrare;
- `i-vol`, un altoparlante con le onde, per ascoltare (è la stessa del volume della musica).

Basta cambiare il nome dell'icona in due punti. Niente disegni nuovi.

## Il codice, passo passo
In `src/app.js`, dentro la finestra della nota, il pulsante di registrazione:

```js
id="nm-rec" type="button">${ico('mic')}${V.rec?'Ferma (…)':…'Registra una nota vocale'}
```
- `ico('mic')` scrive `<svg><use href="#i-mic"/></svg>`: prende il disegno con id `i-mic` dal foglio dei simboli. Prima c'era `ico('bell')`.
- Il resto della riga non cambia: durante la registrazione il testo diventa «Ferma (12 s)», e il microfono resta lì.

In `src/shell.html`, nei pulsanti veloci di Oggi:

```html
<button class="btn ghost" data-quick="voce" title="Ti leggo il riepilogo del giorno"><svg><use href="#i-vol"/></svg>Ascolta</button>
```
- `<use href="#i-vol"/>` richiama l'altoparlante. Prima puntava a `#i-bell`.

Poi `python3 build.py` ha rigenerato `index.html`.

## Come è stato provato
Con Playwright, server di prova:
- telefono (390×844) in chiaro e computer (1440×900) in scuro: ho letto l'`href` dell'icona dentro i due pulsanti (`#i-vol` e `#i-mic`) e ho guardato le schermate dei pulsanti. In scuro le icone prendono il colore del testo come prima, perché i disegni usano `currentColor`;
- giro completo delle sezioni (Oggi, Ticket, Diary, Note, Calendario, Musica, Libri, Fitness) su telefono in scuro e computer in chiaro: nessun errore della pagina.

## Cosa si impara
Prima di disegnare un'icona nuova conviene cercare nel foglio dei simboli: spesso c'è già. E un'icona va scelta per quello che fa il pulsante, non per quella che si aveva sottomano: la stessa figura usata per due cose diverse fa perdere la sua funzione di «segnale».
