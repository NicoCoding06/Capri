---
data: 2026-12-16
tag: note, diary, faldoni
---

# Prima versione dei faldoni: Note e Diary insieme per argomento

## Il problema

Nico vuole fondere Note e Diary in una struttura «a faldoni»: quaderni che rappresentano i macro argomenti. Ha messo due regole:
- una nota va in un faldone solo se lo indica quando la crea, altrimenti resta in «Sparsi»;
- le note fissate in alto restano in Oggi.

Questa è una prima versione semplice, da migliorare domani (piano in `docs/piani/quaderni.md`).

## L'idea

Nelle Note, sopra l'elenco, c'è una fila di quaderni con il dorso colorato:
- «Tutte»;
- «Sparsi»;
- un quaderno per ogni macro categoria del Diary, più quelle usate dalle pagine come «Manuale networking» e «Sviluppo Capri».

Aprendo un quaderno vedi le note messe lì e, sotto, le pagine del Diary della stessa categoria. I dati non cambiano raccolta: le note restano in `note`, le pagine in `diary`.

## Il codice

```js
S.nf={f:'tutte',q:'',fald:''};
```

Il filtro delle note ha un campo in più, `fald`:
- vuoto: tutte le note;
- `'~'`: «Sparsi»;
- il nome di un quaderno: solo le note di quel quaderno.

```js
if(f.fald==='~')a=a.filter(n=>!n.fald);else if(f.fald)a=a.filter(n=>n.fald===f.fald);
```

In `nFiltered` le note senza `fald` sono le sparse.

```js
fald:S.nf.fald&&S.nf.fald!=='~'?S.nf.fald:''
```

È la regola di Nico: una nota nuova entra in un quaderno solo se l'hai creata mentre eri dentro quel quaderno. Le note vecchie non hanno `fald`, quindi restano tutte in «Sparsi».

```js
function nShelf(){ … cats=(cfg().dcats||[]).slice(); for(const x of S.diary) if(x.cat&&!cats.some(c=>c.n===x.cat)) cats.push(…) … }
```

`nShelf` disegna i quaderni. Parte dalle macro categorie scelte nel Diary e aggiunge quelle che le pagine usano ma che non sono nell'elenco. Ogni quaderno conta le note e le pagine che contiene. In `#n-dy`, sotto le note, mette le pagine del Diary del quaderno aperto; toccandone una si apre `diaryModal`.
Il salvataggio delle note (`nmAC`, `rtClean`) non è toccato: cambia solo il valore iniziale di una nota nuova.

## Come è stato provato

Telefono chiaro e PC scuro:
- i quaderni compaiono con i conteggi giusti;
- «Manuale networking» mostra le sue 27 pagine;
- una nota creata dentro «Tecnico» viene salvata con `fald: "Tecnico"`;
- nessun errore.

## Da fare

- Spostare una nota da un quaderno all'altro.
- Una sezione unica «Quaderni» al posto di Note e Diary separati.
- Decidere se il «+» del Menu chiede in quale quaderno scrivere.
