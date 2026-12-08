---
data: 2026-12-08
tag: server, bug, salvataggio
---
# Il salvataggio che a volte non trovava il suo file

## Il problema

Durante `capri aggiorna` (passo 6/7, «I tuoi dati») a volte compariva un errore rosso:

```
Error: ENOENT: no such file or directory, rename '…/capri.json.tmp' -> '…/capri.json'
```

I dati erano a posto, ma l'errore spaventava e quel comando si interrompeva.

## Perché succedeva

Capri salva l'archivio in modo sicuro: prima scrive tutto in un file provvisorio `capri.json.tmp`, poi lo rinomina in `capri.json`. Se il tablet si spegne a metà, il file vero resta intatto.

L'installatore però lancia `--indirizzo … --imposta`, e questo fa partire **due salvataggi quasi insieme**:

1. `--indirizzo` chiede un salvataggio «appena puoi» (`save(0)`);
2. `--imposta` salva subito (`writeDb()`).

Tutti e due usavano lo stesso nome `capri.json.tmp`. Il primo lo rinominava, e il secondo cercava di rinominare un file che non c'era più: ENOENT, «non esiste».

## La correzione

```js
function writeDb() { saving = saving.catch(() => {}).then(writeDbNow); return saving; }
async function writeDbNow() {
  const tmp = `${DB_FILE}.${process.pid}.${++wN}.tmp`;
  ...
}
```

- `saving` è una fila: ogni salvataggio parte solo quando è finito il precedente (`.then`). `.catch(() => {})` serve perché un salvataggio andato male non blocchi tutti quelli dopo.
- Ogni copia provvisoria ha un nome suo: il numero del processo (`process.pid`) più un contatore (`++wN`). Così non si scontra nemmeno con il server acceso nello stesso momento.
- Se qualcosa va storto, il file provvisorio viene cancellato (`unlink`) invece di restare in giro.

## Come è stato provato

- Ho rilanciato la versione vecchia quattro volte con lo stesso comando dell'installatore: l'errore ENOENT è comparso una volta su quattro.
- La versione nuova, lanciata otto volte di fila, non ha mai dato errore, non ha lasciato file `.tmp` e l'indirizzo risultava salvato.
- Il sito di prova si apre senza errori.

## Cosa si impara

Gli errori che capitano «ogni tanto» sono spesso due cose che succedono insieme e si pestano i piedi. Per evitarlo si fanno lavorare in fila, e a ognuna si dà un file suo.
