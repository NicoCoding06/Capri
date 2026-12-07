---
data: 2026-12-07
tag: verifica, fluidità, sicurezza
---
# Ciclo di verifica 3: niente più «lampeggio» quando cambi sezione

## Come è stato verificato
Tre controlli:
- **riavvio del server**, come fa `capri aggiorna`: con il telefono collegato il server si riavvia e intanto un altro dispositivo scrive una nota.
  Risultato: la nota compare sul telefono dopo 1 secondo, senza ricaricare (merito del collegamento che si ripara da solo).
- **sicurezza** delle cose nuove: miniature delle copertine, connettore e mascotte con Claude, ripassate con la lista del revisore di sicurezza;
- **cambio di sezione al rallentatore**: misurata opacità e posizione del titolo a 300, 900 e 3000 ms.

## Cosa è venuto fuori

### 1. Il titolo spariva e ricompariva
Il titolo di ogni sezione faceva così:
1. compariva con l'animazione `rise2`;
2. dopo 900 ms tornava di colpo trasparente;
3. ricompariva una seconda volta.

Era uno dei motivi della sensazione «clunky». Il CSS aveva due regole:

```css
.view:not([hidden])>*{animation:rise .5s ... both}   /* sempre */
.view.enter .hero{animation:rise2 .45s ... both}     /* solo all'ingresso */
```

Quando apri una sezione il JavaScript aggiunge la classe `enter` e la toglie dopo 900 ms.
Togliendo `enter`, per il titolo valeva di nuovo la prima regola. Il nome dell'animazione cambiava da `rise2` a `rise`,
e un'animazione con un nome nuovo **riparte da capo**, cioè dall'opacità 0.

La correzione:

```css
.view.enter>*{animation:rise .5s cubic-bezier(.2,.7,.2,1) both}
```

Ora l'animazione esiste solo durante `enter`. Quando la classe sparisce l'animazione viene tolta del tutto, e l'elemento resta com'è, già visibile.
C'è un vantaggio in più: se una sezione si ridisegna perché sono arrivati dati nuovi, gli elementi non rifanno la dissolvenza ogni volta.

### 2. Il connettore: pacchetti di richieste
JSON-RPC permette di mandare più richieste in un solo «pacchetto». Il limite di 60 al minuto contava il pacchetto come una richiesta sola.
Ora un pacchetto di N richieste conta N.

## Cosa si impara
- Un'animazione CSS riparte quando cambia il suo nome, anche se l'elemento non è cambiato.
- Le misure «al rallentatore» (stato a 300, 900, 3000 ms) trovano difetti che a occhio sembrano solo «poca fluidità».
