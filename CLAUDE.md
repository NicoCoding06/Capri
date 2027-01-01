# Capri: istruzioni per lavorare sul sito

Sito personale di Nico. Gira sul suo tablet (Samsung Galaxy Tab A8, Termux) e si apre da casa, con Tailscale o dall'indirizzo pubblico.
La copia su GitHub Pages (https://nicocoding06.github.io/Capri/, ramo `main`) usa ancora Supabase. Interfaccia e diari in **italiano**.
I dettagli delle modifiche stanno nei messaggi di commit: qui solo struttura, regole e decisioni. Tieni questo file corto.

## Regole fisse (decisioni di Nico)
- **Un tema solo (28 dic)**: quello disegnato, «Quaderno». Nico ha fatto togliere Evangelion, Tastierina e Ufficio: non rimetterli e non riproporre altri stili. In Impostazioni (`#impostazioni`) si sceglie solo automatico/chiaro/scuro (`capri-tema`).
  **Niente doppioni (28 dic)**: Nico trovava le schermate confuse. Ogni informazione sta in un posto solo: i ticket in Oggi solo in «Da fare» (mai fra gli avvisi o in «La giornata»), niente data, motti o conteggi ripetuti nelle testate,
  niente minigrafici nei riquadri del Menu, Impostazioni solo in ⋯ e nella barra del computer, Meteo e Stato del tablet in Impostazioni (in Oggi il tablet compare solo se qualcosa non va). Prima di aggiungere un dato, controllare che non ci sia già.
  Una sola decorazione per superficie e un solo pulsante giallo pieno per schermata. Rifiniture per sezione in `src/schermate/*.css` (caricati per ultimi, in ordine alfabetico; `0-base.css` è comune).
  «Al lavoro» `html.lav` (`capri-lavoro`): in Oggi solo categoria Lavoro, senza decorazioni (`aspettoSet`). Il **lettore musicale** grande resta viola e verde con i codici di Nico.
- Tema «Quaderno» (8 dic): manga malinconico nello spirito di Inio Asano. Carta e china, retini, periferie a matita, sprazzi di giallo `--py` (#f6d21b chiaro, #f1cc2a scuro, più vivo dal 16 dic).
  Niente sottolineature/evidenziatori gialli sotto i titoli: Nico vuole il testo giallo (`--pyt`, ocra scuro in chiaro). Calendario: solo ticket, appuntamenti, ricorrenze (niente Diary/Note).
  Colore in più con tinte ad acquerello (`--wc-*`, `--sec` per sezione, `--sea` di stagione), mai neon. Sfondo animato stagione/meteo (`SKY`, `skyKind`, spegnibile dal menu ⋯).
  Chiaro/scuro automatici o dal Impostazioni → Aspetto. Niente neon/cyberpunk.
- Punpun NON si disegna, neanche modificato o «fatto da un amico»: è protetto. Via per sempre (24 dic) il personaggio di Nico e l'omino di prima: non rimetterli.
  Mascotte: un'immagine scelta da Nico in Impostazioni, salvata solo nei dati (`config/mascotte`, `mascSet`, `.masc`). **Mai metterla nel repository**, che è pubblico (è un personaggio protetto). Gira solo con `body.awake` e, nel lettore grande, al posto della copertina che manca (`cvPanel`, `.cv-ma`; ferma in pausa). Senza immagine c'è la luna.
  Icona dell'app (`icon*.png`, `icon.svg`, `apple-touch-icon.png`): luna bianca negli anelli tondi lime e viola, su nero (`?v=luna5`); il logo dentro il sito resta la luna.
  Lettore grande: copertina al centro (`#mpf-ci`), sfondo nero e basta, resto del lettore all'80% (`zoom:.8`).
- Logo: luna gialla a matita (`i-logo`). Con il PC tenuto sveglio (`body.awake`) la luna **gira** (`spinlogo` 14 s): è il segnale che Nico usa.
- Priorità dei ticket a colori pieni (`--pr1..4`: verde, giallo, arancio, rosso), con fondo della scheda tinto e banda `border-left`.
- Tolti e da NON riproporre senza richiesta: assistente vocale/IA locale, email → ticket, Finanze/Fogli (Risparmi, 28 dic, l'ha chiesta lui ed è un'altra cosa: niente formule), Wishlist, Abitudini, Podcast,
  Manga (niente fonti non autorizzate né modi per aggirare blocchi), Video/torrent/«Da guardare». I loro dati restano nel database.
  Scartati il 21 dic: «cornice» del tablet + cruscotto Thor, Capri a voce via Siri/Scorciatoie.
- `capri batteria` non deve fare da solo i passaggi del debug wireless.
- Mai chiedere la password del database. La chiave segreta di Supabase va solo nel secret GitHub `SUPABASE_SECRET_KEY`.
  `config.js` non si sovrascrive con valori vuoti. Chiavi e password restano sul tablet: non tornano al sito e non entrano nelle copie.

## Struttura
- `src/shell.html` (HTML + CSS, segnaposto `/*APP*/`) e `src/app.js` (tutta la logica) → `python3 build.py` genera `index.html`
  (MAI modificarlo a mano), controlla la sintassi e mette la CSP con l'impronta degli script: niente `onclick="…"`, niente `eval`;
  un nuovo sito esterno va aggiunto a `connect-src` in `build.py`. Il sito non carica codice da siti esterni (`vendor/`).
- `digest.js` testi delle notifiche, `sw.js` service worker, `capri-local.js` imita Supabase in locale.
  `config.js` servito dal tablet = `{local:true}` → in app.js `LOCAL` vale true. Ogni differenza tablet/Pages passa da `LOCAL`.
  Salvataggi falliti per la rete restano in `UNS` e si rimandano da soli (al `RESYNC`, `online`, ogni 20 s): `loadAll` li rimette sopra i dati del server.
  Offline (21 dic): copia di tutte le raccolte e coda `UNS` in IndexedDB, avvio senza rete fino a 7 giorni dall'ultimo collegamento (`OFF_TTL`; col server acceso il login vale 48 ore), conflitti note/Diary → copia «(conflitto)», pannello «in attesa»; sw.js precarica i file statici.
- `server/capri-server.mjs` (Node, senza dipendenze) + moduli in `server/` (`mcp.mjs`, `libri.mjs`, `generi.mjs`, `nomi.mjs`, `musicbrainz.mjs`, `quick.mjs`, `webpush.mjs`, `qr.mjs`, `festa.html`, `giochi.mjs` + `giochi-prova.mjs` + `gioco-*.mjs` + `giochi.html`).
- `musica/capri-musica.py`: programma musica (avviato dal server con `--locale` su 127.0.0.1:47123, URL firmate HMAC).
- `server/installa-termux.sh` (comando `capri …`), `server/aggiorna-auto.sh`, `server/capri-batteria.sh`.
- `android/` app per AYN Thor (doppio schermo, solo rete locale), `guardiano/` app Capri Guardiano (riavvia Termux se Capri tace),
  `iphone/` script Scriptable (widget e Siri), `tools/matita.py` (rende le icone «a matita»).
- `.github/`: notifiche orarie e calendario .ics per la versione Supabase; build delle app Android.
- `.claude/agents/`: `tester`, `revisore-sicurezza` (da usare per modifiche ad accesso, 2FA, indirizzo pubblico, chiavi).

## Server sul tablet (cose da sapere)
- Dati in `~/capri-dati/capri.json` (`DB.docs[coll][id]`, `DB.meta`), allegati in `~/capri-dati/allegati/`. Copia ogni notte in `Documents/Capri backup`.
- API `/api/*` dopo sessione (cookie) e `need2`; ogni modifica vuole l'intestazione `X-Capri: 1`. Eventi in tempo reale via SSE `/api/events`.
- Origini (`origin(req)`): lan (porta 8081, http) | tailnet | casa | internet | locale. Da internet servono password + codice a 6 cifre (TOTP locale).
  IP del visitatore = ULTIMO elemento di X-Forwarded-For (`fwdIp`); tentativi contati per IP (IPv6 per /64); oltre 30 errori da internet in 10 min si rallenta (`netSlow`), non si blocca; 5 codici 2FA sbagliati chiudono la sessione.
- Indirizzo pubblico (menu ⋯, `/api/pubblico`): Tailscale Funnel a tempo (1-72 h) o «Sempre» (`$DATI/ovunque`). Si accende solo con 2FA attiva
  e da lan/tailnet/locale; la chiusura viene verificata con `funnel status` e ritentata ogni minuto.
- Aggiornamento automatico: ogni ora dalle 8 alle 23 il tablet scarica il nuovo `main` (prova di 2 minuti, altrimenti torna indietro).
  Quindi un push su `main` arriva sul tablet entro un'ora: pubblica solo con le prove superate.
- Scarica (yt-dlp): serve un motore JS (`ytJsArgs`), si aggiorna da solo su errori da YouTube (`ytSelfUpdate`), 3 strade per download, ferma se bloccato 150 s.
- Prove locali: `CAPRI_PASSWORD=… node server/capri-server.mjs --dati /tmp/d --password --email x@y.z`, poi
  `node server/capri-server.mjs --dati /tmp/d --porta 8099 --musica <cartella>` e apri http://localhost:8099.
  Variabili per le prove: `CAPRI_YT_NOUPD`, `CAPRI_YT_STALL`, `CAPRI_PUB_PROVA` + `CAPRI_TAILSCALE` (finto tailscale), `CAPRI_UPD_PROVA`, `CAPRI_CASA_PROVA`, `CAPRI_HOMEIP`.

## Sezioni (nomi chiave nel codice)
- Menu iniziale `#home` (`renderHome`): si apre senza hash e dall'app installata (`start_url`); la luna e il primo pulsante della barra ci tornano.
- Oggi, Ticket (scrittura veloce `parseQuick` = copia in `server/quick.mjs`, tenerle uguali), Quaderni (= Note + Diary, `#quaderni`; `#note`/`#diary` ci portano), Calendario, Cestino.
- Quaderni: `renderQuaderni` (elenco unico, a blocchi `qMore`), scaffale `nShelf` con copertine `qc-…` (`qCover`), pagine `qPage`; creare/spostare `qAdd`/`qNew`/`qMove`; statistiche Diary in `.q-stats`.
- Diary: il server importa `docs/manuali/` («Manuale networking», capitoli 01-27 in ordine) con `devDiary`/`DIARY_SRC`. «Sviluppo Capri» tolto il 17 dic (`togliSviluppo`);
  appunti di Capri (`man`) fuori dalle statistiche (`dAuto`). `md()` sa fare tabelle (`\|` = barra in cella), riquadri `> [!nota|attenzione|consiglio|esempio]`,
  `==evidenziato==` e diagrammi nei blocchi ```schema / ```pila / ```campi (`MD_DRAW`, colori `!rosso`…). Niente lookbehind nelle regex: rompe i vecchi iPhone.
- Note: si aprono a schermo intero (`openModal(…,{full:true})`). `body` è sempre testo semplice, fatto da `rtText` (elenchi con • e 1.: lo usano ricerca, Oggi, server, iPhone);
  la formattazione sta in `rt`, mostrata solo se `rtOk` e sempre ripulita da `rtClean` (b i u s, colori `rc-`, grandezze `rs-`, evidenziatore `rb-`, h2 h3, liste,
  citazioni, hr, link solo http/https/mailto/tel, allineamento `ra-`). Barra: `data-cmd` / `data-pop`, comandi con `execCommand`. Salvataggio automatico: ascoltatori legati a `nmAC`, mai lasciarli su `DLG`.
  Faldoni (`nShelf`, `S.nf.fald`, campo `fald` della nota): una nota va in un faldone solo se creata dentro di esso, altrimenti «Sparsi». Piano completo in `docs/piani/quaderni.md`.
- Calendario: appuntamenti nella raccolta `eventi` (`eventModal`, avviso inviato da `reminderTick`, anche nel .ics). Ticket: passi spuntabili dalla scheda (`TSUBO`),
  trascinamento col dito nella vista a colonne (pressione lunga), foto con `photoView`. Elenco diviso per scadenza (`tGrouped`, gruppi richiudibili), riassunto in testa alla scheda (`#t-hd`). Oggi: riquadro Tablet (`tabCard`, dati di `/api/stato/tablet`). Striscia di periferia in cima a Oggi (`osDraw`, ora/meteo). Nella striscia ogni ticket chiuso oggi accende una finestra (`osLit`, `OS_SLOT`), lucine dall'8 dic al 6 gen (`osXmas`). Ticket completato = barrato a penna con macchia (`.tk-ti`, `inkSpot`, `INKING`). Avvio disegnato `#boot` (`bootEnd`). Vignette dei momenti (`VGL`, una volta al giorno per evento). Momenti: buongiorno/buonanotte/domenica (`momentiTick`, `config/main.momenti`), «Capri ti nota» (`notaOggi`), `#sera`. Quaderno fotografico (`fotoModal`, `qFoto`, pagine diary con `foto`).
- Notifiche dei ticket (23 dic): pulsanti «Fatto»/«Rimanda» (`sw.js` → `/api/ticket-azione` → `server/ticket.mjs`, stesse regole di `toggleDone`/`spawnNext`/`snooze`: tenerle uguali).
  iPhone non mostra pulsanti nelle notifiche web: il tocco apre `#avviso/ID` (`avvisoSheet`).
- Note ↔ ticket: il legame sta solo nel ticket (`links:[{c:'note'|'diary',id}]`); `lkChips`, `lkBack`, `lkPick`.
- Pomodoro: `pmAdvance` (sito) e `pomodoroTick` (server) fanno lo stesso passaggio di fase: tenerli uguali. Modalità focus `#focus`.
- Libri: EPUB/PDF/TXT dalla cartella `Libri` del tablet; lettore `rdOpen`; doppio schermo Thor `#sotto` (`DUO`); joystick (`GP_MAP`, `padBtn`).
  Croce del Thor (26 dic): ◀ ▶ pagine, ▲ menu, ▼ barra del libro (`rdMenuPad`; A conferma), nelle finestre `gpModal`; nei PDF ingranditi ▲ ▼ scorrono. B torna indietro dopo un salto (`rdSalta`/`rdTorna`), poi esce.
  **Sul Thor i libri si leggono in verticale** (28 dic, di base): `rdSet().ver` = `sx` (libro a sinistra) | `dx` | `no`, `VER`/`verSet`, pulsante `data-ver`. Gira la WebView l'app (`CapriApp.setVertical` → `setSide`), non Android, e con lei croce e levette (`turnPad`): il sito riceve sempre direzioni già giuste per chi legge. Chiuso il libro si torna in orizzontale.
  Il punto è in caratteri dall'inizio del capitolo (`c`, `rdAncora`/`rdCharPage`), non in pagine: uguale su ogni schermo. Segnalibri in `libri/<id>.sg`. Percentuale pesata sul testo (`idx.sz`), capitoli vicini precaricati (`rdCap`), minuti dalla velocità vera (`capri-rdv`).
- Musica: libreria dal programma musica, coda come Spotify (`mQAdd`), lettore grande `#mpf` (vignetta), testi, generi, festa `/festa`, sveglia.
  iPhone in sottofondo: `AU.loop=true` sempre e la fine si riconosce dal salto a 0:00 (`mWrapCheck` → `mEnd`): non toglierlo.
  Album raggruppati (`muAlbums`/`alNorm`, «Singoli» a parte) e schede artista da MusicBrainz (`/api/artisti`, cache 90 gg in `music/artisti`). Pulizia libreria: correzioni solo come metadati `music/meta`, mai sui file.
  Lettore grande sempre notte (`#mpf.dk`, `mNight`), occhietto = Wake Lock (`#mpf-eye`, `capri-occhio`), equalizzatore finto solo CSS (niente Web Audio: rompe l'iPhone in sottofondo).
  Scaffali «Fatti per te» (mix giornalieri per genere/artista, Scoperte della settimana: `muForYou`) e filtro «Solo Mi piace».
  Finita la coda continua con brani simili (`mAutoMore`). Radio da artista o genere (`muRadioSeed`); ascolti per mese in `plays.pm`. Scarica in playlist (`dlPlSync`). Elenchi lunghi si allungano scorrendo (`moreRows`).
- Giochi (24 dic, `#giochi`): tema suo «Gran Casinò» (velluto, oro; Abril Fatface + Barlow Condensed), in `src/giochi/` (`.css/.js` uniti da `build.py`, classi `gx-…`, mai `.btn/.card/.hero`).
  Nico apre la sala, il QR porta gli ospiti su `/giochi` (`server/giochi.html`, solo dopo il codice dopo il `#`; cookie `capri_gp`). Sala in memoria, max 12, 6 ore, `GIOCHI` in `capri-server.mjs`; eventi `GIOCHI` via SSE.
  «Apri a tutti» accende il Funnel e lo spegne alla chiusura (`meta.pubblico.giochi`); se era già acceso non lo tocca. Con la sala aperta niente aggiornamento automatico.
  Elenco dei giochi (min/ideale/max, `ok` = costruito) solo in `GIOCHI` di `server/giochi.mjs`; `consiglia(n)` propone in base ai collegati, sempre un gioco `ok`. Mai imporre 8 posti: si gioca in pochi (24 dic).
  Fatti tutti e nove (25 dic). L'impostore sta in `giochi.mjs` (parole in `parole-impostore.mjs`); gli altri in `gioco-base.mjs` (probabile, scritto, fronte, disegna, mani) e `gioco-grandi.mjs` (borsa, astronave, lupus), testi in `gioco-parole.mjs`.
  Ogni gioco = oggetto `{prepara, vista, mossa, controlla, avanti, scaduto, via}`; tempi, punti e uscite li fa il motore `K` in `giochi.mjs`. Per aggiungerne uno: oggetto + riga in `GIOCHI` e `ALTRI` + voce in `GXV` (`src/giochi/partite.js`).
  Disegno delle partite in `src/giochi/partite.js/.css` (`gxGioco`, `GXV`, classi `gt-…`) e, per L'impostore, fra i segni `/*PARTITA*/` di `giochi.js/.css` (`gi-…`, non `gp-`: è del joystick): il server li mette uguali in `giochi.html`, quindi lì niente funzioni di Capri.
  Segreti solo in `gioco.tu` (`vista(…).tu`), mai in `pub`; ogni mossa porta `passo`; ridisegni solo con `gxCalmo`/`gxMetti`. I disegni non stanno nello stato: tratti via SSE (`tratti`) e `…/disegni`. Domande e parole di Nico: solo in `localStorage` (`capri-gx-…`).
  Sala prova (26 dic, «Banco di prova»): `apri({prova:{bot}})`, giocatori finti in `giochi-prova.mjs` (`mossaFinta` vede solo il `tavolo` del suo posto). Nico si siede dove vuole (`S.prova.come`), i comandi del banco restano suoi.
  Collaudo: 176 partite con orologio finto (`tempo` di `createGiochi`: nei giochi mai `setTimeout`/`Date.now` diretti, solo `T`/`K`), anche con uscite, rete persa, mosse sbagliate e controllo dei segreti. Gioco nuovo o cambiato = aggiornare `mossaFinta` e rifare il collaudo.
  Si gioca sempre nella stessa stanza (27 dic): regole e testi vanno pensati così. Notte di Lupus a turni (`TURNI`, `G.turno` = `{m:'sonno'|'apri'|'chiudi',k}`): si chiamano sempre tutti i ruoli, anche di chi è fuori, con durata minima, così la voce non svela niente.
  Voce narrante = sintesi vocale del telefono (`GXVO` in `partite.js`, accesa da sola solo da Nico, `capri-gx-voce`): legge `GXV.<gioco>.dice(x)`, solo cose già pubbliche. Schermo acceso: `gxVeglia` (Nico) e `sveglio` (ospiti). Medaglioni `gxMed`, podio `gxPodio`, disegni dei ruoli `GXRU`.
  Nuovi giochi solo se li chiede Nico (25 dic: nessun altro per ora). Fiches solo per i punti, mai soldi.
- The Rizzler (27 dic, `#rizzler`): un indovinello al giorno per gli amici. **Programma a parte** in `rizzler/` (`rizzler.mjs`, `regole.mjs` pure, `gioco.html`, `pose/`, `volti.svg` = 12 facce), avviato da `server/rizzler-ponte.mjs`
  dentro il recinto di Node (`--permission`: vede solo la sua cartella e `$DATI/rizzler/`; senza recinto non parte; `fsync`, processi e worker vietati). Porte solo su 127.0.0.1: 8091 gioco (Funnel su `:8443`), 8092 comandi con chiave.
  **Il login di Capri non deve mai rispondere sull'8443**, e nel gioco non deve entrare niente di Capri. Stato dei Funnel sempre con `funnelSu(ts, porta)`, mai cercando «Funnel on»: ora possono essere due. Acceso = file `$DATI/rizzler-pubblico`.
  Punti mai salvati: si ricavano dai tentativi (`esito`), così accettare una risposta dopo sistema la classifica. Risposte e indizi futuri mai verso i telefoni. Banco di Nico in `src/rizzler/` (classi `rz-…`).
  Mascotte: il seduttore col ciuffo, disegno originale: niente punti interrogativi sul vestito, bombetta o mascherina. Gli indovinelli non vanno nel repository (è pubblico).
- Risparmi (28 dic, `#risparmi`, `src/risparmi/`, classi `rs-…`): stipendio del mese diviso in buste, spese, torta. Raccolta `risparmi`, importi in centesimi: `cfg`, `p-AAAA-MM` (divisione del mese), `s-…` (una spesa). Il mese parte da `cfg.giorno`.
  Spese fisse scritte da `rsFisse` con id fisso `s-fx-<fissa>-<mese>`; se tolte a mano, `salta`. Voci tolte = `off`, restano nei mesi vecchi. **Mai cifre nel Menu**: Nico usa Capri al lavoro.
- Cubo (30 dic, `#cubo`, `src/cubo/`, classi `cu-…`): gioco da soli, a tutto schermo. Si girano gli strati, 3 o 4 colori uguali in fila su una faccia danno punti e si ricolorano a caso; traguardo entro il tempo o si perde.
  Livelli infiniti fatti a caso (`cuboLivello` in `base.js`): il traguardo si misura con un giocatore finto (`cuboResa`), quindi chi cambia punti, serie o forme non deve ritoccare numeri a mano. Progressi in `cubo/stato`.
  `cubo.js` non usa funzioni di Capri (le lega `capri.js`): `python3 tools/cubo-prova.py uscita.html` ne fa una pagina a parte. Disegno: un solo riempimento per colore e per faccia, niente oggetti nuovi per tessera, nitidezza che cala da sola (`misuraFps`).
- OSPITE (31 dic, pagina a parte `/ospite/`): strategico in pixel art, alieni parassiti. Sorgenti in `src/ospite/` → `build.py` li unisce in `ospite/index.html` (mai a mano), con CSP e carattere propri. Niente funzioni di Capri lì dentro.
  Regole in `core.js` (senza DOM, API in `src/ospite/REGOLE.md`: leggerla prima di aggiungere mondi, eventi, bestie, luoghi, così le partite in corso restano valide); minigiochi `games.js`; schermate `ui.js`; spiegazioni `tutor.js`.
  Partita in `$DATI/ospite.json` via `/api/ospite` (non in `DB`: vince lo `stamp` più recente, la partita precedente resta in `prima`), copia locale in `localStorage`. Va avanti col tempo vero anche da chiusa.
  Guerra rifatta il 1 gen: infetti con lavori (liberi, rivolta, portatori, sacrificio, berserk), mostri **solo dai nidi**, biomassa propria di ogni pianeta, tunnel di carne, drago, reggimenti di ospiti, animali e piante del posto, strutture di città, regole automatiche.
  Perk e mutazioni solo sulle truppe generate. Nico vuole spiegazioni concrete: ogni scelta dice che cosa fa, in numeri (`spiega.js`, letti dalle regole; `parole.js`; `tutor.js`). Cambiando un numero, ricontrollare quei testi.
  Prove: `node src/ospite/core.test.js` e, se tocchi i puzzle, `node src/ospite/games.test.js`. Bilanciamento: `src/ospite/tools/bots.js`. Creature originali, mai personaggi protetti.
- Fitness (`#fitness`, doc `fitness/stato`): 30 minuti a corpo libero, schede A/B (`FT_SCHEDE`, `FT_EX`), +3 ripetizioni ogni 14 giorni
  da `start` (+5 s a tempo), recupero 25 s (alzato: era leggero), max 3 avvii del timer al giorno, obiettivo di corsa settimanale, registro 12 settimane.
  `renderFitness` non disegna né salva prima di `S.ready`. Figure degli esercizi = simboli `fx-…` (coordinate + tools/matita.py), grafico `ftChart`.

## Grafica e fluidità
- Carattere (23 dic): DM Sans, licenza OFL, in `vendor/caratteri` (`--sans`; `--serif` è solo un altro nome per i titoli). Niente corsivo nelle etichette. Il lettore dei Libri ha i suoi.
- Telefono (23 dic, iPhone 13 mini 375×812): intestazioni basse, pulsanti rari `.h-x` dietro «Altro» (`.h-more` → `.hero.open`), barra a cinque voci (`.nav-x` = solo dal Menu, `navMenuOn`), in Oggi 3 avvisi (`S.alAll`). Con il lettore grande aperto `html.mpf-on` = tutto nero.
- Layout PC (18 dic): barra laterale da 1100 px (`SBQ`, comprimibile `capri-sb`), lettore a striscia in basso, intestazioni compatte `.hmin`; elenco+dettaglio da 1360 px (`PANE`, `paneWrap`, `.view.split`); barra filtri `.fbar`;
  Oggi a cruscotto, Calendario con agenda (`calAgenda`, `#c-week`), colonna di lettura con margini (`dmMargins`); pagina che gira, timbri (`timbro()`), caricamenti a matita.
- Quaderno: tinte solo con variabili in `src/shell.html` (`--ink`, `--p1..3`, `--py`, `--tone`, `--paper`, `--city`, `--serif`…); colori dei dati passano da `cc()`
  (tranne le priorità). Nuove icone: disegnale pulite e passale a `tools/matita.py`.
- Giri del 27 dic (`src/giri/`, caricati per ultimi): disegni con dati veri in classi proprie dentro `.nk`. «La giornata» in Oggi (`giornoCard`), categorie nei Ticket (`#t-fcat`),
  Tempo di lettura (doc `libri/giorni`, senza `t`: chi elenca i libri filtra `x.t`), copertine disegnate `muArt` (nel lettore solo viola e verde), record di Fitness, due settimane di The Rizzler, tavoli dei Giochi.
  Sezioni nascoste: `config/main.menuOff` (Menu e barra; Oggi, Ticket e Impostazioni restano). Libro: la percentuale è `tot` (0-1), non `pct` (quella del capitolo). Fra 700 e 1099 px (e Thor) la barra ha sette voci col nome: le altre si aprono dal Menu.
- Fluidità: sezioni nascoste preparate a telefono libero (`warmViews`), `md`/`rtOk` con memoria, animazione d'ingresso solo sui primi 8 elementi,
  service worker con rete prima ma copia salvata dopo 2,5 s, libreria musicale compressa in `proxyMusic`.
  Libreria musicale con `ETag` (304 se uguale, versione `at` cambia solo se cambiano i file). Dati chiesti già in testa alla pagina (`capri-pre`, usati da `loadAll` entro 15 s).
- Animazioni continue solo con `transform`/`opacity`, mai dentro gli SVG. Niente `box-shadow` per cose che devono vedersi: la modalità leggera
  (`html.lite`) le toglie. La grana `--paper` sta su `body::before` fisso. Sotto 700 px pulsanti `ic-m` solo icona.
- Deve funzionare su iPhone, telefono Android, PC e Thor, in chiaro e in scuro.

## Diario dello sviluppo
Nico (17 dic): NON scrivere pagine di diario per le modifiche (spreco di tempo e token); `docs/diario/` e il quaderno «Sviluppo Capri» sono stati tolti.
Spiega le modifiche nel messaggio di commit.

## Come pubblicare una modifica
1. Modifica `src/…` (o `server/…`).
2. `python3 build.py` (e `node --check` sui file del server).
3. Prova (telefono e PC, chiaro e scuro, nessun errore), poi commit e push su `main`.
