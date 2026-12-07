---
data: 2026-12-07
tag: claude, mcp, mascotte, agenti, sicurezza
---
# Capri parla con Claude: connettore, mascotte più furba e tre aiutanti

## Il problema
Capri e Claude erano due mondi separati:
- dall'app Claude non potevi chiedere «mettimi un ticket per giovedì» o «cosa ho scritto nel Diary sui turni?»;
- la mascotte capiva solo le frasi previste: «c'è da sistemare la caldaia» finiva in «Non ho capito»;
- ogni modifica al sito richiedeva a mano le stesse prove, lo stesso controllo di sicurezza e la stessa pagina di diario.

## L'idea, in quattro pezzi
1. **Connettore**: Capri diventa un piccolo «server MCP». MCP (Model Context Protocol) è il linguaggio con cui l'app Claude usa strumenti esterni:
   Claude chiede «quali strumenti hai?», poi li chiama con dei parametri.
2. **Mascotte con Claude**: il motore locale resta il primo a rispondere. Solo le frasi che non capisce, e solo se lo accendi, vanno a Claude,
   che le traduce in un comando che il motore conosce.
3. **Tre aiutanti** (sottoagenti di Claude Code) nella cartella `.claude/agents/`: tester, revisore di sicurezza, redattore del diario.
4. **Controllo del lunedì**: un'attività programmata che ogni lunedì mattina guarda gli errori su GitHub e le novità di yt-dlp e whisper.cpp.

## Il codice, passo passo

### 1. Il connettore (`server/mcp.mjs`)
Claude manda messaggi JSON-RPC a `POST /mcp/<token>`. Ogni messaggio ha un `method`:

```js
if (m.method === 'initialize') { ... return ok({ protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'capri', ... } }); }
if (m.method === 'tools/list') { ... }
if (m.method === 'tools/call') { const text = await call(String(m.params && m.params.name), (m.params && m.params.arguments) || {}); ... }
```

- `initialize` è la stretta di mano: Capri dice quale versione del protocollo parla e che ha degli strumenti.
- `tools/list` restituisce gli strumenti, ognuno con una descrizione in italiano e uno «schema» dei parametri, così Claude sa come usarli.
- `tools/call` esegue lo strumento e risponde con del testo.
- Un messaggio senza `id` è una «notifica»: non vuole risposta, quindi Capri risponde solo `202`.

Gli strumenti sono cinque:
- `capri_cerca`: cerca in Diary, note, ticket e articoli;
- `capri_recenti`: elenca le cose degli ultimi N giorni;
- `capri_ticket_aperti`: elenca i ticket da fare;
- `capri_aggiungi_ticket` e `capri_aggiungi_nota`: aggiungono ticket e note.

Per aggiungere, il connettore usa la stessa funzione di Siri, che ora si chiama `capriAdd` (`server/capri-server.mjs`).
Così «giovedì alle 10, urgente» viene capito da `parseQuick` esattamente come dall'iPhone.

**Il token.** Chi conosce l'indirizzo può usare gli strumenti, quindi:

```js
if (b.nuovo) { const t = newTok(); c.h = sha(t); c.on = true; ... return { ...status(), token: t }; }
```

- `newTok()` crea 32 byte casuali (256 bit): impossibili da indovinare.
- Sul tablet si salva solo `sha(t)`, l'impronta SHA-256. Anche chi leggesse `capri.json` non potrebbe ricostruire l'indirizzo.
- Il token si mostra **una volta sola**, appena creato. Se lo perdi, ne crei uno nuovo e il vecchio smette di funzionare.

**Le protezioni.**
- Il confronto delle impronte usa `timingSafeEqual`.
- Con un'intestazione `Origin` che non è di Claude la risposta è 403: così una pagina web qualunque non può usare il connettore dal tuo browser.
- Massimo 60 richieste al minuto.
- Scegli le sezioni (Ticket, Diary, Note, Da leggere) e se Claude può scrivere. Con la scrittura spenta, gli strumenti per aggiungere spariscono proprio dall'elenco.
- Nel menu vedi gli ultimi usi: solo l'ora, lo strumento e quanti risultati, mai il contenuto.

**Il prezzo.** Quello che Claude legge (un risultato di ricerca, le note della settimana) esce dal tablet e passa dai server di Anthropic,
come qualsiasi messaggio scritto a Claude. Per questo è spento finché non lo crei tu, e le sezioni si scelgono una per una.

### 2. Mascotte con Claude (`src/app.js` e server)
In fondo a `mcRun`, dove prima c'era solo «Non ho capito»:

```js
if(!depth&&MC.cl&&MC.cl.on&&MC.cl.chiave){mcHint('Chiedo a Claude…');
  const r=await dlApi('POST','api/claude',{testo:raw.trim(),ctx:mcClaudeCtx()});
  if(r.comando){mcLog('cl','→ '+r.comando);const x=await mcRun(r.comando,1);...}
```

- `depth` evita il giro infinito: il comando tradotto da Claude viene eseguito con `depth=1`, e lì non si chiede più a Claude.
- `mcClaudeCtx()` manda solo i nomi di generi, playlist e artisti più ascoltati. Niente ticket, appunti o note.
- In chat compare in piccolo la traduzione (`→ nuovo ticket …`), così vedi cosa ha capito.

Sul tablet `claudeAsk` chiama l'API di Anthropic (modello `claude-haiku-5-5`, veloce ed economico).
Il messaggio di sistema elenca le frasi che il motore capisce e chiede di rispondere solo con JSON:

```
{"comando": "nuovo ticket chiamare il tecnico della caldaia giovedì alle 10", "risposta": ""}
```

La chiave API sta in `DB.meta.keys.anthropic`, come quella di AcoustID:
- non torna mai al sito (`/api/chiavi` risponde solo `anthropic: true`);
- non entra nelle copie notturne.

C'è anche un tetto di 150 frasi al giorno, per non avere sorprese sul conto.

### 3. Un bug trovato strada facendo
Provando il connettore, «giovedì alle 10, urgente» perdeva l'ora. In `parseQuick` l'ora doveva essere seguita da uno spazio:

```js
(?:[:.](\d{2}))?(?=\s)        // prima
(?:[:.](\d{2}))?(?=[\s,;!]|$) // dopo
```

`(?=…)` guarda il carattere dopo senza consumarlo: ora va bene anche una virgola, un punto e virgola, un `!` o la fine della frase.
Corretto in entrambe le copie (`src/app.js` e `server/quick.mjs`), che devono restare uguali.

### 4. Aiutanti e controllo del lunedì
I file in `.claude/agents/` sono testo: in cima nome, descrizione, strumenti permessi e modello; sotto le istruzioni.
Claude Code li usa quando lavora sul progetto:
- **tester**: prova il sito con Playwright come telefono e come computer;
- **revisore-sicurezza**: può solo leggere e provare, non modificare. Controlla accesso, 2FA, indirizzo pubblico e segreti;
- **redattore-diario**: scrive pagine come questa.

Il controllo del lunedì (alle 6:32) gira nel cloud. Lascia una issue con il riassunto, oppure una pull request da approvare. Non fa mai modifiche dirette a `main`.

## Come è stato provato
- Connettore, con richieste vere al server di prova:
  - `initialize`, `tools/list`, le 5 chiamate, la notifica (202);
  - token sbagliato (404), origine web (403), GET (405), dopo «Scollega» (404);
  - con la scrittura spenta gli strumenti per aggiungere spariscono; una sezione non permessa viene rifiutata;
  - in `capri.json` c'è solo l'impronta, mai il token.
- Mascotte, con un finto server di Anthropic:
  - «c'è da sistemare la caldaia» → ticket per giovedì alle 10;
  - «come stai oggi?» → risposta breve;
  - la chiave arriva al finto server ma non torna mai al sito.
- `/api/mcp` e `/api/claude` senza login: 401.

## Cosa si impara
- Un protocollo standard (MCP) permette a un'app di usare il tuo programma senza scrivere un'integrazione su misura.
- Un segreto si salva come impronta e si mostra una volta: è lo stesso principio delle password.
- Prima il motore locale, poi il cloud: veloce, gratis e privato nel caso normale; Claude solo come riserva e solo se lo scegli.
- Provare una funzione nuova fa scoprire bug in quelle vecchie (l'ora dopo la virgola).
