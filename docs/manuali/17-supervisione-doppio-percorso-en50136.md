---
data: 2026-12-15
tag: en 50136, supervisione, doppio percorso, 4g
---

# 17 · Supervisione, doppio percorso ed EN 50136

## Il problema

Un impianto d'allarme vale solo se il messaggio ==arriva==. Se un ladro taglia il cavo della fibra prima di entrare, la centrale suona ma nessuno lo sa. Per questo le norme chiedono due cose:

```pila
Supervisione | Controllare continuamente che il collegamento funzioni, con messaggi periodici (polling) !blu
Ridondanza | Avere una seconda strada indipendente se la prima cade (doppio percorso) !verde
```

## Le norme di riferimento

- **EN 50131**: impianti antintrusione, con i ==gradi== da 1 a 4 (dal rischio basso al rischio alto).
- **EN 50136**: sistemi di trasmissione degli allarmi (ATS). Definisce le ==categorie== SP e DP.
- **EN 50518**: requisiti per le centrali di monitoraggio e ricezione allarmi (ARC).

## Le parole della EN 50136

```schema
[🚨 Centrale cliente|AS] --> [SPT|trasmettitore nei locali] ==ATP · percorso di trasmissione==> [RCT|ricevitore della centrale operativa] --> {AMS|gestione allarmi}
```

- **ATS**: tutto il sistema di trasmissione, dal trasmettitore al ricevitore.
- **ATP**: un singolo percorso (es. fibra, oppure 4G).
- **SPT**: il trasmettitore nei locali protetti. **RCT**: il ricevitore.

## Categorie a percorso singolo (SP)

La «categoria» dice soprattutto entro quanto tempo il guasto del collegamento deve essere scoperto (tempo di segnalazione):

| Categoria | Guasto scoperto entro | Uso indicativo |
|---|---|---|
| SP1 | 32 giorni | Rischio minimo |
| SP2 | 25 ore | Grado 2: abitazioni |
| SP3 | 30 minuti | Grado 2-3 |
| SP4 | 3 minuti | Rischio alto |
| SP5 | 90 secondi | Rischio alto |
| SP6 | 20 secondi | Rischio molto alto |

## Categorie a doppio percorso (DP)

Le categorie ==DP1 - DP4== richiedono due percorsi diversi (per esempio rete fissa + 4G, oppure due operatori 4G diversi). Il percorso principale viene controllato più spesso, quello di riserva meno, e se cadono entrambi l'evento va segnalato in fretta.

```schema
[🚨 Centrale cliente] ==percorso principale · fibra/Ethernet==> {📥 Centrale operativa}
[🚨 Centrale cliente] --percorso di riserva · 4G con SIM M2M--> {📥 Centrale operativa}
```

> [!nota]
> Grosso modo DP1 corrisponde al grado 2, DP2 al grado 3 e DP3-DP4 al grado 4. Per i tempi esatti di ogni percorso fa fede la tabella della norma e le specifiche dell'apparato certificato.

> [!consiglio]
> Un vero doppio percorso deve essere ==indipendente==: due SIM dello stesso operatore sulla stessa antenna, o fibra e 4G che passano dallo stesso router senza batteria, non proteggono davvero da un guasto o da un sabotaggio.

## La parte radio: 4G e SIM M2M

- Le ==SIM M2M== (machine to machine) sono pensate per gli apparati: spesso multi-operatore (si agganciano alla rete migliore), con APN privato e consumi bassi.
- Il 2G e il 3G vengono spenti progressivamente dagli operatori: i comunicatori solo 2G vanno sostituiti con modelli 4G.
- Molti comunicatori rilevano il ==jamming== (disturbo radio intenzionale) e lo segnalano come evento.

> [!attenzione]
> Un comunicatore in un locale interrato o in un quadro metallico può avere un segnale debole: va bene durante il collaudo, poi perde la rete a intermittenza e genera mancate supervisioni. Controlla sempre il livello di segnale (RSSI o CSQ) nel menu del comunicatore e, se serve, usa un'antenna esterna.

## In centrale operativa: cosa fare con una mancata supervisione

1. Verifica se ci sono altri eventi dello stesso cliente negli ultimi minuti (mancanza rete 230 V, batteria bassa, manomissione).
2. Controlla se il percorso di riserva comunica ancora: se uno dei due è vivo, l'impianto è raggiungibile.
3. Se tacciono tutti i percorsi, segui la procedura del cliente: può essere un sabotaggio.
4. Annota tutto: le norme chiedono di registrare disponibilità e guasti dei collegamenti.
