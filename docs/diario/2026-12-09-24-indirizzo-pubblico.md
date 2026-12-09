---
data: 2026-12-09
tag: server, sicurezza, impostazioni
---
# Indirizzo pubblico dal menu, per il tempo che scegli

## Il problema
Per aprire Capri da un computer qualsiasi (senza Tailscale) bisognava scrivere `capri pubblico 2` in Termux sul tablet. Nico voleva un pulsante nelle impostazioni: vedere l'indirizzo pubblico e decidere per quanto tempo Capri resta raggiungibile da tutti.

## L'idea
Nel menu ⋯ c'è **Indirizzo pubblico**. La finestra mostra:
- lo stato (solo dai tuoi dispositivi, oppure raggiungibile da tutti fino a un'ora precisa, oppure sempre);
- l'indirizzo con il pulsante «Copia»;
- la durata: 1 ora, 2 ore, 8 ore, 24 ore o Sempre;
- «Rendi raggiungibile» e «Chiudi adesso».

Dietro c'è **Tailscale Funnel**: lo stesso indirizzo https di Capri diventa raggiungibile da internet. Chi arriva da internet deve comunque mettere password **e** codice a 6 cifre.

## Le regole di sicurezza
- Si accende solo se la verifica in due passaggi è attiva. Senza, la finestra propone di attivarla.
- Si accende solo dalla rete di casa, con Tailscale o dal tablet stesso. Da internet si può solo spegnere.
- A tempo scaduto il server lo richiude da solo. Se Tailscale non conferma la chiusura, riprova ogni minuto.
- «Sempre» usa lo stesso file di `capri ovunque` (`$DATI/ovunque`): resta acceso anche dopo i riavvii.

## Il codice, passo passo
Una funzione piccola chiama il programma `tailscale` con argomenti fissi (nessun testo scritto dall'utente finisce nel comando):

```js
async function ts(args, timeout = 20000) { … spawn(TS, args, …) … }
```

Accendere:

```js
const r = await ts(['funnel', '--bg', String(PORT)], 25000);
const link = (r.out.match(/https:\/\/login\.tailscale\.com\/[^\s"']+/) || [])[0];
```

Se Funnel non è ancora permesso nella rete Tailscale, il programma risponde con un link `login.tailscale.com`. Lo raccolgo e la finestra mostra il pulsante «Apri Tailscale» per abilitarlo.

Spegnere, e controllare che sia spento davvero:

```js
async function pubFunnelOff() {
  await ts(['funnel', '--https=443', 'off']) …; await ts(['serve', '--bg', String(PORT)]) …;
  const r = await ts(['funnel', 'status'], 8000) …;
  return !!r && r.code === 0 && !/Funnel on/i.test(r.out);
}
```

Dopo il comando di chiusura chiedo lo stato a Tailscale e rispondo «fatto» solo se il Funnel non risulta più acceso.

Il controllo del tempo gira ogni minuto (`pubTick`): se la scadenza (`DB.meta.pubblico.until`) è passata, oppure una chiusura precedente non è stata confermata (`retry`), prova a chiudere. Se Tailscale non risponde, ci riprova il minuto dopo.

## Cosa ha trovato il revisore di sicurezza (e come è stato sistemato)
1. **Il vecchio timer dello script.** `capri pubblico` salva il numero del suo processo in `~/.capri-pubblico.pid` e nessuno lo cancellava. Dopo un riavvio quel numero può appartenere a un altro programma. Ora il server lo ferma solo se è davvero il timer: legge `/proc/<numero>/cmdline` e controlla che ci siano `sleep` e `funnel`, e che non sia il server stesso. Lo script cancella il suo file quando finisce.
2. **La chiusura non verificata.** All'inizio il server segnava «chiuso» anche se Tailscale non aveva chiuso niente. Ora c'è il controllo dello stato e il nuovo tentativo ogni minuto descritti sopra.
3. **Un difetto vecchio.** Gli errori dentro le rotte `/api/` lasciavano la richiesta appesa senza risposta, perché mancava un `await`. Ora c'è `return await api(...)` e gli errori ricevono una risposta.
4. **Solo origini davvero fidate.** «Casa» vuol dire «stesso indirizzo internet del tablet», ma con alcune connessioni quell'indirizzo è condiviso con estranei. Per accendere ora servono la rete di casa, Tailscale o il tablet stesso.

## Come è stato provato
Con un finto `tailscale` che risponde come quello vero:
- acceso per 1 ora: «Raggiungibile da tutti fino a oggi alle 15:45»;
- chiuso: torna «Solo dai tuoi dispositivi»;
- Funnel non permesso: compare il messaggio con «Apri Tailscale»;
- «Sempre»: crea il file `ovunque`, e la chiusura lo toglie;
- Tailscale che non chiude: risposta 502, e il minuto dopo il server ha richiuso da solo;
- un JSON rotto ora riceve una risposta 400 invece di restare appeso.

## Cosa si impara
Quando un comando deve chiudere una porta verso internet, non basta lanciarlo: bisogna controllare che abbia funzionato e riprovare finché non è vero.
