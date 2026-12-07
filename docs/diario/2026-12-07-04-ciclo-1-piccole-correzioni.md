---
data: 2026-12-07
tag: verifica, correzioni
---
# Ciclo di verifica 1: richieste inutili, suggerimenti fuori posto e calendario

## Come è stato verificato
Una prova automatica (Playwright) apre ogni sezione come telefono e come computer:
- fa una schermata per sezione;
- prova il pulsante +, la ricerca e il menu;
- registra ogni richiesta al server che finisce in errore.

È stato misurato anche il tempo tra il tocco su un brano e l'inizio della musica: circa 0,4 s, anche con una rete lenta simulata.

## Cosa è venuto fuori e come è stato sistemato

### 1. Due richieste prima dell'accesso
Aprendo Capri senza essere entrati, la pagina dell'assistente chiedeva già lo stato della voce e di Claude.
Il server rispondeva «401: non sei entrato». Erano richieste inutili, e lo stato restava vuoto.

```js
if(!UID)return; // prima del login: niente richieste (risponderebbero 401); mcEnter viene richiamata dopo l'accesso
```

- `UID` è il codice dell'utente: vale `null` finché non entri.
- Dopo l'accesso `mcEnter` viene chiamata di nuovo, quindi le informazioni arrivano comunque.

### 2. Il suggerimento dei ticket compariva in altre sezioni
«Scorri un ticket a destra…» parte 0,9 secondi dopo l'apertura dei Ticket. Se nel frattempo cambiavi sezione, compariva sopra il Diary o la Musica.
Ora `hintOnce` ricorda la sezione di partenza:

```js
setTimeout(()=>{if(S.view!==v)return; ... toast('💡 '+msg,'');},900);
```

Se sei già altrove, il suggerimento non si segna come «visto» e comparirà la prossima volta, nel posto giusto.

### 3. La legenda del calendario parlava di cose tolte
Diceva ancora «Pagamenti e scadenze» e «Abitudini», due sezioni eliminate.
Leggendo i colori veri dei pallini (`getComputedStyle`) si è visto che l'arancione è usato dalle ricorrenze (compleanni, anniversari).
La legenda ora dice: Ticket, Ricorrenze, Diary.

## Cosa si impara
- Guardare le richieste che falliscono (anche quelle «innocue») aiuta a trovare cose fatte nel momento sbagliato.
- Un `setTimeout` deve ricontrollare la situazione quando scatta: nel frattempo il mondo può essere cambiato.
