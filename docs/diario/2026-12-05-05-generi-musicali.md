---
data: 2026-12-05
tag: musica, generi, musicbrainz, ia, python, statistiche
---
# Generi musicali: riconoscerli, farne playlist e capire cosa ti piace

## Cosa fa
- Ogni brano ha un **genere**, scelto tra 18 famiglie fisse (Trap e drill, Hip hop e rap, Pop, Rock, Indie, Elettronica, House e techno, R&B e soul…).
- In Musica → Playlist compare una scheda per ogni genere; in Brani c'è il filtro «Genere».
- La pagina di un genere si può ascoltare in casuale o salvare come playlist.
- Nelle Statistiche, «I tuoi generi» dice cosa ascolti di più, cosa ascolti ultimamente, cosa sta crescendo e quali generi hai in libreria ma ascolti poco.

## Perché famiglie fisse e non i generi «veri»
I tag dei file sono un caos: «Hip-Hop/Rap», «hip hop», «Rap Italiano», «(7)». Se li usassi così avresti 200 generi da 2 brani l'uno. Raggruppandoli in poche famiglie, playlist e statistiche diventano leggibili.

## Da dove arriva il genere (dal più affidabile al meno)
1. **Scelta tua**: sul brano (⋯ → Modifica info → Genere) o sull'artista (pulsante nella sua pagina).
2. **Il tag del file**: se almeno metà dei brani di un artista ha il genere scritto, basta quello.
3. **MusicBrainz**: gli utenti votano delle etichette (tags) per ogni artista, per esempio Sfera Ebbasta → trap 6, hip hop 4. Una ricerca per artista, non per brano: con 500 artisti sono circa 8 minuti, una volta sola.
4. **L'IA del tablet** (Qwen), solo se le prime tre non bastano. Il risultato è segnato come «stimato».

## Passo 1: leggere il genere dai file (`musica/capri-musica.py`)
Ogni formato lo scrive in un posto diverso:
- MP3 (ID3v2): il riquadro `TCON`; nei tag vecchi c'è un numero, per esempio `(17)` = Rock;
- MP3 (ID3v1, gli ultimi 128 byte del file): un byte con il numero del genere;
- FLAC e OGG (Vorbis comment): la riga `GENRE=…`;
- M4A (MP4): l'atomo `©gen` (testo) oppure `gnre` (numero + 1).

La funzione `genre_name()` mette ordine:

```
m = re.match(r"^\((\d{1,3})\)(.*)$", v) or re.match(r"^(\d{1,3})()$", v)
if m:
    n, rest = int(m.group(1)), m.group(2).strip()
    if rest and not rest.startswith("("):
        v = rest
    elif n < len(ID3_GENRES):
        v = ID3_GENRES[n]
```

1. La prima espressione regolare riconosce «(17)» o «(17)Rock»; la seconda solo un numero intero come «17». Così «80s» non viene scambiato per il genere numero 80.
2. Se dopo il numero c'è già il nome («(13)Pop»), tengo il nome.
3. Altrimenti traduco il numero con la tabella standard `ID3_GENRES`.
4. Poi tengo solo il primo genere se ce ne sono più di uno («Rock/Pop») e scarto quelli inutili come «Other».

La libreria salvata dal programma non aveva il genere: ogni elemento letto da ora ha anche `"gv": 1`, e quelli senza vengono riletti una volta sola.

## Passo 2: da testo libero a famiglia (`server/generi.mjs`)
`FAM` è una lista ordinata. Ogni famiglia ha una chiave, un nome, un colore e una espressione regolare:

```
{ k: 'trap', n: 'Trap e drill', c: '#8b5cf6', re: /\b(trap|drill|phonk|cloud rap|emo rap|rage)\b/ },
{ k: 'hiphop', n: 'Hip hop e rap', c: '#4d8dff', re: /\b(hip ?-?hop|rap|grime|boom ?bap|.../ },
```

- `\b` significa «confine di parola»: `\bdance\b` trova «dance» ma non «dancehall».
- L'**ordine conta**: «italian trap» contiene sia «trap» sia «italian» (che porterebbe a Pop), ma trap è prima nella lista e vince.
- `pickFamily()` riceve le etichette di MusicBrainz con i voti, somma i voti per famiglia e tiene la più votata.

## Passo 3: il lavoro sul server (`generiRun` in `server/capri-server.mjs`)
1. Prende la libreria dal programma musica, con le correzioni dei nomi già applicate.
2. Raggruppa i brani per **artista principale** (`artMain`: «Sfera Ebbasta feat. Shiva» → «Sfera Ebbasta»), con la stessa regola del sito.
3. Per ogni artista: tag del file → MusicBrainz (`artistTags`, al massimo una richiesta al secondo come chiede MusicBrainz) → IA.
4. Salva tutto nel documento `music/generi`: `art` (genere di ogni artista e da dove viene), `man` (le tue scelte sui singoli brani) e `ids` (il genere finale di ogni brano, già calcolato).
5. Ogni 15 artisti salva, così le schede compaiono mentre lavora; l'avanzamento arriva al sito in tempo reale (evento `YT`).
6. Quando il programma musica dice che la libreria è cambiata (`lib` diverso nel ping), dopo un minuto riparte da solo ma solo per gli artisti nuovi.

Il genere finale di un brano:

```
const g = man[t.i] || family(t.g) || ((art[artMain(t.a).toLowerCase()] || {}).g) || '';
```

Si legge da sinistra a destra: `||` vuol dire «se il primo è vuoto, prova il successivo».

## Passo 4: le statistiche (`muGenreStats` in `src/app.js`)
- Per ogni brano ascoltato ho già `[volte, ultima volta]`: sommo le volte per genere e calcolo le percentuali.
- **Ultimamente**: gli ascolti degli ultimi 30 giorni, oppure il conteggio del mese in corso se c'è.
- **In crescita**: da oggi ogni ascolto viene contato anche per mese e genere (`music/plays.gm`). Confronto la quota del genere questo mese con quella dei mesi prima: «+20 punti» vuol dire che è passato, per esempio, dal 10% al 30%.
- **Trascurati**: generi che sono almeno il 12% della libreria ma meno del 4% degli ascolti, con il pulsante «riascoltali».

## Come ho provato
- Un finto MusicBrainz (Sfera Ebbasta → trap, Anna → italian hip hop), un mp3 creato con ffmpeg con genere `(17)` e un finto `llama-server` che risponde alla domanda sul genere.
- Il giro automatico parte dopo 90 secondi: 11 artisti classificati (2 da MusicBrainz, 9 dall'IA, 1 dai tag).
- Con Playwright: schede dei generi, filtro, pagina del genere, scelta a mano sull'artista (la pagina si aggiorna da sola), genere nel brano, statistiche e box nella scheda Scarica.

## Cosa impari
- Ogni formato audio nasconde i metadati in un modo diverso, ma l'idea è sempre «nome del campo → valore».
- Normalizzare (ridurre tante scritture a poche categorie) è spesso la parte più importante di un'analisi dei dati.
- Fare il lavoro lento una volta sul server e salvare il risultato rende il sito veloce.
