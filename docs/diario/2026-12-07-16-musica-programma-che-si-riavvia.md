---
data: 2026-12-07
tag: musica, affidabilità
---
# Musica: se il programma musica del tablet si riavvia, la canzone aspetta e riparte

## Il problema
Sul tablet la musica la serve un programma separato (`capri-musica.py`). Se si chiude, il server lo riavvia dopo circa 20 secondi.
Nel frattempo il tablet risponde, ma ogni brano dà «502: la musica non risponde».
Il controllo del ciclo precedente («il tablet risponde? allora il file è rovinato») avrebbe scambiato questo 502 per un file rotto,
segnando come rovinati brani buonissimi e saltandoli.

## La correzione

```js
if(!st||st===502||st===503||st===504){recStart(id,pos);return;} // il programma musica si sta riavviando: aspetto, non salto
```

I codici 502, 503 e 504 vogliono dire «qualcosa dietro al server non risponde adesso»: è un'attesa, non un difetto del file.
Si entra nella stessa ripresa automatica usata per i buchi di rete.

Una rifinitura: se lo stesso brano fallisce di nuovo entro un minuto, la ripresa continua con le sue attese (2, 3, 5, 8… secondi) invece di ripartire da 2 secondi ogni volta.
Così dopo circa 20 minuti senza risposta si ferma e lo dice.

## Come è stato provato
Brano lungo in riproduzione su rete lenta, poi il programma musica viene chiuso apposta (`pkill -f capri-musica.py`):
- il server lo riavvia dopo 20 s;
- la canzone **resta la stessa** e riparte dal secondo 5, dove si era interrotta;
- nessun brano saltato, nessuna pagina da ricaricare.

## Cosa si impara
- Un codice HTTP dice già molto sulla causa: 4xx = la richiesta non va, 5xx = il server (o chi sta dietro) ha un problema, spesso passeggero.
