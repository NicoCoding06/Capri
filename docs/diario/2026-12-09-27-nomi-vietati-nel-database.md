---
data: 2026-12-09
tag: server, sicurezza
---
# Tre nomi che il database non deve accettare

## Il problema
Controllando la correzione del Cestino, l'aiutante `revisore-sicurezza` ha notato un difetto più vecchio. Il server tiene i dati in un oggetto JavaScript, `DB.docs`, e prende la collezione così:

```js
const col = (c) => (DB.docs[c] = DB.docs[c] || {});
```

In JavaScript ogni oggetto ha un «modello» da cui eredita, il **prototipo**, raggiungibile con il nome speciale `__proto__`. Quindi `DB.docs['__proto__']` non è una collezione vuota: è `Object.prototype`, il modello di **tutti** gli oggetti del server. Una richiesta come

```
PUT /api/docs/__proto__/aal2   {"data": {...}}
```

aggiungeva una proprietà `aal2` a ogni oggetto del programma, fino al riavvio. Si chiama *prototype pollution* (inquinamento del prototipo): con il nome giusto si potevano falsare controlli come `s.aal2` (la verifica in due passaggi fatta) o le impostazioni del connettore.

Serviva già essere entrati con password (e codice da internet), quindi non era una porta aperta verso l'esterno; ma era un modo per fare danni o lasciare porte aperte, ed è facile da chiudere.

## La correzione
Subito dopo aver letto collezione e id dall'indirizzo, in `server/capri-server.mjs`:

```js
if (dm && [dm[1], dm[2]].some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) return fail(res, 400, 'nome non valido');
```

- `dm[1]` è la collezione, `dm[2]` l'id.
- `.some(...)` è vero se almeno uno dei due è uno dei tre nomi speciali degli oggetti JavaScript.
- In quel caso si risponde «nome non valido» (400) senza toccare niente. Vale sia per salvare (PUT) sia per cancellare (DELETE).
- Il sito non usa mai questi nomi, quindi per Nico non cambia nulla.

Il revisore ha controllato anche le altre strade che scrivono nel database (Siri e widget con `capri_api`, il connettore di Claude, Leggi dopo, la modalità festa): lì gli id li crea il server con numeri casuali e le collezioni sono fisse, quindi erano già al sicuro.

## Come è stato provato
Sul server di prova, con login:

| Richiesta | Risposta |
|---|---|
| PUT `__proto__/inquinato` | 400 |
| PUT `tickets/__proto__` | 400 |
| PUT `constructor/x`, `note/prototype` | 400 |
| PUT `cestino/tickets~zz` | 200 (il Cestino funziona) |
| DELETE `__proto__/x` | 400 |
| PUT senza login | 401 |

Poi il giro completo del sito da telefono e computer, senza errori.

## Cosa si impara
- In JavaScript un oggetto usato come «dizionario» non è vuoto: ha nomi speciali ereditati. Se la chiave arriva da fuori, quei nomi vanno esclusi (oppure si usa `Map` o `Object.create(null)`).
- Una revisione fatta per una modifica piccola può trovare problemi vecchi accanto: vale la pena chiedere a chi controlla di guardarsi intorno.
