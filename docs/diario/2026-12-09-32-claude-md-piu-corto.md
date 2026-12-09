---
data: 2026-12-09
tag: progetto, consumo
---
# Il file di istruzioni per Claude, più corto

## Il problema
`CLAUDE.md` è il file che Claude legge ogni volta che lavora su Capri: spiega com'è fatto il sito e quali regole rispettare. Era cresciuto a ogni modifica, fino a circa 44.000 caratteri, e veniva riletto a ogni singolo passo del lavoro. Da solo pesava metà dei token consumati in una chat lunga.

## L'idea
Tenere nel file solo quello che serve davvero per lavorare bene:
- le regole e le decisioni di Nico (tema, mascotte senza nome, niente Punpun, cose tolte da non riproporre, sicurezza);
- la mappa dei file;
- le poche cose del server che, se dimenticate, fanno danni (intestazione `X-Capri`, origini, indirizzo pubblico, aggiornamento automatico);
- i nomi chiave delle sezioni e i «non togliere» (per esempio il trucco del loop della musica su iPhone);
- come scrivere il diario e come pubblicare.

Tutto il resto, cioè la storia di come è stata fatta ogni funzione, sta già nei diari di `docs/diario/`, che Claude può aprire quando servono.

## Il risultato
Da circa 44.000 a circa 7.700 caratteri: quasi sei volte più corto. Capri non cambia in niente: cambia solo quanto costa ogni passo di lavoro.

## Cosa si impara
Un file di istruzioni letto di continuo deve contenere regole, non cronaca. La cronaca va negli appunti, da aprire solo quando serve.
