---
data: 2026-12-09
tag: ticket, grafica
---
# Scelta dell'urgenza leggibile con i colori nuovi

## Il problema
Con i colori di priorità più accesi, nella finestra del ticket la scelta «Urgenza» aveva due difetti:
- «Media» selezionata era scritta in bianco sul giallo: quasi illeggibile;
- le scelte non selezionate avevano il testo del loro colore (giallo o verde chiaro sulla carta), anch'esso poco leggibile.

## Cosa è cambiato
- Le scelte non selezionate hanno il testo a china, il bordo del colore della priorità e un fondo appena tinto.
- La scelta selezionata è piena del suo colore, con il testo del colore giusto per quel fondo (`--uo`: scuro sul giallo, chiaro su verde, arancio e rosso nel tema chiaro; scuro su tutti nel tema scuro), bordo a china e ombra piena.
- Anche le tacche (le barrette dell'icona) usano lo stesso colore del testo, sia qui sia nella pillola della scheda.

## Il codice
Ogni scelta riceve anche il colore del testo:

```js
<label style="--u:${URG[u].c};--uo:${URG[u].o}">
```

e il CSS lo usa quando è selezionata:

```css
.pick b{color:var(--ink);border:1.5px solid var(--u);background:color-mix(in oklab,var(--u) calc(10% + var(--prx,0%)),var(--p1))}
.pick input:checked+b{background:var(--u);color:var(--uo,#fff);border-color:var(--ink);box-shadow:2px 2px 0 var(--ink)}
```

`input:checked+b` vuol dire «il `<b>` che viene subito dopo un pulsante di scelta selezionato».

Piccola cosa in più: nel Pomodoro le didascalie ora iniziano con la maiuscola («Nessun timer attivo», «Pausa · giro 2», «Concentrazione · giro 1»).

## Come è stato provato
Foto della finestra del ticket, chiaro e scuro: tutte e quattro le scelte si leggono, «Media» selezionata è nera sul giallo.

## Cosa si impara
Un colore acceso come sfondo vuole un testo scelto apposta: il bianco va bene sul rosso, non sul giallo.
