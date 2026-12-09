---
data: 2026-12-09
tag: fitness
---
# Allenamento più intenso

## Il problema
Nico ha provato la sezione Fitness e l'ha trovata troppo leggera: «alza un po' l'intensità, se poi è troppo pesante te lo dico».

## Cosa è cambiato
- **Recupero** tra un esercizio e l'altro: da 40 a 25 secondi. In 30 minuti si fanno più giri e il cuore resta su.
- **Esercizi più duri** al posto di quelli facili:
  - lo squat diventa squat con salto;
  - gli affondi diventano affondi saltati;
  - il ponte per glutei diventa ponte a una gamba.
- **Burpee anche nella scheda B**: ora tutte e due le schede hanno un esercizio che fa salire il fiato.
- **Ripetizioni di base più alte**:
  - scheda A: piegamenti da 8 a 14, piegamenti con piedi rialzati da 6 a 10, dip da 8 a 12, burpee da 6 a 10, plank da 40 a 60 secondi;
  - scheda B: piegamenti a V da 6 a 10, squat bulgaro da 8 a 12 per gamba, piegamenti stretti da 6 a 10, superman da 12 a 16, mountain climber da 20 a 40, crunch a bicicletta da 16 a 30.

## Il codice
Le basi stanno tutte nella tabella `FT_EX` (campo `b`), il recupero in una costante:

```js
const FT_MAX_AVVII=3,FT_DUR=30*60,FT_WARM=180,FT_COOL=120,FT_REST=25;
```

La progressione non cambia: `ripetizioni = base + 3 × livello`, quindi dalla prossima volta ogni aumento parte dalle basi nuove. Se diventa troppo, c'è sempre «Troppo duro: torna indietro di un livello».

## Come è stato provato
Con Playwright: la scheda A mostra le ripetizioni nuove, il primo esercizio è «Piegamenti × 14», il recupero conta da 25, dopo arriva «Squat con salto».

## Cosa si impara
Tenere tutti i numeri di un programma in un posto solo (una tabella e qualche costante) rende facile ritoccarlo quando chi lo usa dice com'è andata.
