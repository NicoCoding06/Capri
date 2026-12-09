# Capri: istruzioni per lavorare sul sito

Sito personale di Nico, pubblicato con GitHub Pages da questo repository (ramo `main`, cartella principale):
https://nicocoding06.github.io/Capri/ . Lingua dell'interfaccia: italiano. Tema (rebranding 8 dic, «Quaderno»): stile da manga malinconico ispirato all'atmosfera
di Inio Asano (carta e china, retini a puntini, periferie a matita, sprazzi di giallo #f0c229), chiaro (carta) e scuro (notte) in automatico
o dal menu ⋯ → Tema. Il personaggio del manga NON si disegna (protetto): mascotte originale SENZA NOME (Nico non vuole un nome): una nuvoletta malinconica a matita (`sb-art`, viewBox 6 6 52 52) che fluttua (`sbBob`) e ogni tanto lascia cadere una goccia (`.nv-drop`, `nvDrip`, solo transform/opacity). Nico ha chiesto di usare Punpun o un Punpun modificato: rifiutato, il personaggio è protetto anche ritoccato.
Logo: luna crescente gialla a matita (`i-logo`). Niente neon/cyberpunk.

## Struttura
- `src/shell.html`: HTML e CSS (i commenti CSS restano qui; `build.py` li toglie dall'index.html servito). Segnaposto `/*APP*/`.
- `src/app.js`: tutta la logica (Oggi, Ticket, Diary, Note, Libri, Musica, Calendario, notifiche, Wake Lock).
- `vendor/supabase.js`: copia locale della libreria Supabase (si aggiorna col workflow «Aggiorna libreria Supabase»).
  Il sito non carica codice da siti esterni.
- `index.html`: GENERATO. Non modificarlo a mano: modifica `src/` e poi esegui `python3 build.py`.
- `config.js`: URL e chiave publishable di Supabase. Non sovrascriverlo con valori vuoti.
- `digest.js`: testo delle notifiche, condiviso tra sito (anteprima) e invio.
- `sw.js`: service worker (notifiche push e apertura senza rete, rete prima).
- `.github/workflows/notify.yml` + `.github/scripts/notify.mjs`: invio delle notifiche ogni ora
  (secret `SUPABASE_SECRET_KEY`). Su ogni push a quei file gira una prova automatica.
- `.github/scripts/ics.mjs`: calendario .ics (ticket con scadenza, ripetizioni, pagamenti). Il job orario lo carica
  nell'archivio pubblico Supabase `calendario` col nome segreto `calfeed/main.token` + `.ics` (stato in `calstate/main`).
- `musica/capri-musica.py`: programma Python (solo libreria standard) per il PC: legge la cartella musica (tag ID3/FLAC/MP4/Vorbis,
  copertine), server su 127.0.0.1 con URL firmate HMAC (`a/<id>`, `c/<id>`, `library`, `ping`; firma = HMAC-SHA256(chiave, "cosa.scadenza")
  base64url 32 caratteri), tunnel `cloudflared` (trycloudflare.com) e segnale ogni minuto con `capri_music` (`musica/capri_music.sql`).
  `musica/Avvia Capri Musica.bat`: trova (o installa con winget) Python e avvia il programma senza finestre con
  `--cartella <Musica> --imposta-avvio --avvio`, scrivendo `installazione.txt` accanto a sé.
  Codice brano = sha1(artista|album|titolo|n) dai tag, altrimenti (nome file|misura): uguale su ogni dispositivo.
  Salta cartelle non musicali (WhatsApp, Android, suonerie, registrazioni…) e file < 150 KB.
  Android: gira in Termux (cartella predefinita: tutta la memoria `~/storage/shared`) (cloudflared da `pkg`, wake lock, avvio con Termux:Boot); chiave e indirizzi passati con
  `--chiave --supabase --pk --sito` e salvati in config. Con più dispositivi `capri_music` tiene il primo attivo
  (risponde `active:false, busy:<nome>` agli altri) finché non tace per 150 s. Restituisce anche `del` (brani eliminati da Capri):
  ogni dispositivo li sposta in `<cartella>/.capri-cestino/` (indice `cestino.json`), li rimette a posto se tolti dall'elenco
  e li cancella dopo 30 giorni. Endpoint firmati `del/<id>`, `restore/<id>`, `quit/x`; `--riavvia` chiude la versione già accesa.
  Link `#casuale` (anche `webapp://…/Capri/#casuale` da Comandi/Siri): apre Musica e parte in casuale; se il browser
  blocca l'audio senza tocco mostra il grande ▶ «Tocca per partire» (`#mu-go`).
  Il sito lo scarica con i segnaposto `__URL__`, `__KEY__`, `__MUSICKEY__`, `__SITE__` riempiti (sezione Musica → Collega il PC).
- `setup.sql`: configurazione del database (tabella `docs`, permessi, archivio `allegati`, funzione `capri_api`).
- `sicurezza.sql`: facoltativo, rende obbligatoria la verifica in due passaggi anche nel database (RLS restrictive su aal2).
- `iphone/`: script Scriptable per iPhone (`capri-widget.js`, `capri-aggiungi.js` per Siri) e `capri_api.sql`.
  Gli script contengono i segnaposto `__URL__`, `__KEY__`, `__TOKEN__`, `__SITE__`: li riempie il sito
  (menu ⋯ → Siri e widget iPhone) quando l'utente li copia. `capri_api` accetta solo il token salvato in `apitoken/main`.

## Capri Server (tutto in locale, sul tablet)
- `server/capri-server.mjs` (Node ≥18, nessuna dipendenza): stesso sito, ma dati in `~/capri-dati/capri.json` (scrittura atomica),
  allegati in `~/capri-dati/allegati/<uid>/…`, sessione con cookie HttpOnly (30 giorni, il sito chiede comunque di rientrare dopo 48 ore).
  API: `/api/login|logout|session|password`, `/api/docs` (GET, PUT/DELETE `/api/docs/<coll>/<id>`), `/api/events` (SSE nel formato realtime di Supabase),
  `/api/files`, `/api/file/<path>`, `/api/files/delete`, `/api/stato`, `/api/backup`; `/rest/v1/rpc/capri_api` per Scriptable (stessa logica dell'SQL);
  `/cal/<token>.ics`; `/musica-api/*` → programma musica su 127.0.0.1:47123 (avviato dal server con `--locale`, niente Cloudflare).
  Ogni modifica (non GET) vuole l'intestazione `X-Capri: 1`. Notifiche push dal server (`server/webpush.mjs`, RFC 8291 + VAPID, senza npm),
  copia di sicurezza ogni notte in `Documents/Capri backup` (14 giorni).
- Accesso da casa senza VPN: seconda porta 8081 su 0.0.0.0, solo indirizzi privati (`req.lan`), HTTP senza lucchetto: cookie senza `Secure`,
  niente notifiche push né service worker (il browser li blocca fuori da HTTPS). Indirizzo in `meta.lan`, mostrato nel menu ⋯ e da `capri`.
  `--senza-casa` la spegne; `CAPRI_CASA_PROVA=1` accetta qualsiasi indirizzo (solo per le prove).
- Scarica musica (scheda «Scarica» in Musica, solo `LOCAL`): `/api/yt/search?q`, `/api/yt/download` ({testo} = elenco, una per riga, oppure {id}),
  `/api/yt/jobs|retry|clear`, `/api/yt/thumb/<id>` (anteprima via server, il sito non contatta YouTube). Una alla volta con yt-dlp
  (`-x mp3`, metadati e copertina con ffmpeg) in `Music/Capri`; per ogni riga sceglie l'audio ufficiale/canale «- Topic» (`ytPick`).
  Avanzamento in tempo reale come evento SSE `{eventType:'YT', jobs}`. Poi chiede al programma musica `scan/x` (firmato) per rileggere subito.
  Copertine mancanti (box nella stessa scheda): `/api/covers` GET stato, POST {} / {rifai} / {stop}: per ogni brano senza copertina cerca
  «artista titolo» con yt-dlp, prende l'anteprima del video, la ritaglia quadrata 500×500 con ffmpeg e la salva in `~/capri-dati/copertine/<id>.jpg`.
  Il programma musica (avviato con `--copertine <cartella>`) la serve da `c/<id>` con `pic:3`; i file musicali non vengono toccati.
  All'avvio il programma musica risponde subito con la libreria salvata (`load_cache`) e rilegge le cartelle in sottofondo.
  yt-dlp e ffmpeg li installa `installa-termux.sh` (si aggiorna con `capri aggiorna`).
  YouTube (da nov 2025) vuole un motore JavaScript: `ytJsArgs()` aggiunge `--js-runtimes node:<process.execPath>` e `--remote-components ejs:github`
  (solo se `yt-dlp --help` li conosce); pip installa anche `yt-dlp-ejs`. Errore «da aggiornamento» (`YT_STALE`) → `ytSelfUpdate()` (pip -U yt-dlp e
  yt-dlp --pre (nightly) e yt-dlp-ejs, max ogni 30 min, «Riprova» a mano lo sblocca; `CAPRI_YT_NOUPD` lo spegne) e un nuovo tentativo (`job.again`);
  ogni download prova 3 strade (`ways`: normale, `player_client=tv,web_safari`, `mweb,web_embedded,android_vr`), con `run(..., {stall})` che ferma
  yt-dlp se non scrive niente per 150 s (`CAPRI_YT_STALL` per le prove); errore intero a capo + «Dettagli» (`job.det`: versione, tentativi, ultime righe)
  e «Copia per Claude»; messaggi chiari con `ytWhy`; versione in Stato del tablet (`ytv`). Prova: finto yt-dlp in `/tmp/yt2` (file `mode`: stall|403|rotto).
- Indirizzo unico (`capri ovunque`, file `$DATI/ovunque`, Funnel rimesso da boot e guardiano): `origin(req)` = lan | tailnet (intestazione
  `Tailscale-User-Login`) | casa (X-Forwarded-For = IP pubblico del tablet, `homeIpRefresh` con ipify, anche prefisso IPv6 /64) | internet | locale.
  Da internet serve la verifica in due passaggi locale (TOTP RFC 6238 in `DB.meta.totp`, `/api/2fa`, `/api/2fa/inizia|codice|spegni`,
  sessione `need2` → 401 finché manca il codice, codice non riusabile `totpLast`); senza 2FA attiva il login da internet è rifiutato.
  QR senza librerie in `server/qr.mjs`. `capri-local.js` implementa `auth.mfa.*`, così la schermata codice del sito è la stessa di Supabase.
  Prova: `CAPRI_HOMEIP=5.5.5.5` e intestazione `X-Forwarded-For`.
- Stabilità: battito nel file `$DATI/vivo` ogni minuto; all'avvio `downCheck` registra gli spegnimenti in `DB.meta.downs` (causa: tablet riavviato
  se `os.uptime()` < durata, altrimenti Termux/Capri fermati) → menu ⋯ → Stato del tablet e `capri diagnosi`. App **Capri Guardiano** (`guardiano/`,
  Java, foreground service `specialUse`, boot receiver): ogni 60 s chiede `127.0.0.1:8080/config.js`, dopo 2 errori manda a Termux `RUN_COMMAND`
  (`sh ~/.termux/boot/capri.sh`, permesso `com.termux.permission.RUN_COMMAND`, `allow-external-apps = true` scritto dall'installatore), backoff 3→30 min;
  racconta gli interventi a `POST /api/guardiano` (solo origine `locale`, senza login) → `DB.meta.guardiano`, `guardianoVisto`. Build: `guardiano-app.yml`
  → release `guardiano` (`releases/download/guardiano/capri-guardiano.apk`, NON «latest»: quella resta `thor-app`), firma `guardiano/app/capri-guardiano.keystore`.
- Generi musicali: il programma musica legge il genere dai tag (`g`, ID3 TCON/numeri v1, Vorbis GENRE, MP4 ©gen/gnre; `gv` rilegge una volta le vecchie cache).
  `server/generi.mjs`: famiglie fisse `FAM` (chiave, nome, colore, regex; copia in `GEN_DEF` di src/app.js), `family()`, `pickFamily()`, prompt IA.
  `generiRun` per artista principale (`artMain`, uguale al sito): tag se ≥ metà dei brani, poi MusicBrainz `artistTags` (tag/generi dell'artista);
  doc `music/generi` {fam, art:{k:{a,g,src: tag|mb|ia|manuale|nessuno,raw,at}}, man:{id:g}, ids:{id:g}, at}. Parte da sola quando cambia la libreria
  (`DB.meta.generiLib`). `/api/generi` GET stato, POST {} nuovi, {rifai}, {stop}, {artista,g} o {id,g} (g vuoto = automatico). Avanzamento nell'evento `YT.generi`.
  Sito: schede per genere in Playlist, filtro Genere in Brani, pagina genere (salva come playlist), pulsante genere nella pagina artista, select in Modifica info,
  «I tuoi generi» nelle statistiche (quote, ultimi tempi, in crescita da `music/plays.gm {'AAAA-MM':{g:n}}`, generi trascurati), box «Generi» in Scarica.
- `capri batteria` (`server/capri-batteria.sh`, NON più automatico: Nico non vuole i passaggi del debug wireless). Senza argomenti = versione veloce:
  `termux-wake-lock`, intent `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` per Termux e lista Samsung «mai in sospensione» (due tocchi). `capri batteria completo`:
  installa `android-tools`, associa adb al debug wireless del tablet (porte da `adb mdns services`, codice chiesto a Nico), poi via `adb shell`:
  `dumpsys deviceidle whitelist +pkg`, `cmd appops set pkg RUN_ANY_IN_BACKGROUND|RUN_IN_BACKGROUND allow`, `am set-standby-bucket pkg active`
  (Termux, Termux:Boot, Termux:API, Capri Guardiano), `settings put global settings_enable_monitor_phantom_procs false` + `device_config` max_phantom_processes;
  la lista Samsung «App mai in sospensione» si apre con l'intent `com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY` (activity_type 2) e serve un tocco.
  Alla fine `adb_wifi_enabled 0`. Prova: `CAPRI_TTY=/dev/stdin` e finti `adb`/`am`/`pkg`.
- Claude (menu ⋯ → «Claude», `claudeModal`): SOLO il connettore MCP `server/mcp.mjs` su `POST /mcp/<token>` (fuori da `api()`: niente cookie/X-Capri,
  il token è la chiave; serve Funnel/`capri ovunque`), JSON-RPC `initialize|ping|tools/list|tools/call`, notifiche → 202, GET → 405, `Origin` diversa da
  claude.ai/claude.com → 403, 60 richieste/min. `DB.meta.mcp` {on, h = sha256 del token, scrivi, aree [ticket,diary,note,letture], log senza contenuti};
  `/api/mcp` GET/POST {nuovo|spegni|scrivi|aree}. Strumenti `capri_cerca|recenti|ticket_aperti|aggiungi_ticket|aggiungi_nota` (`capriAdd`).
- Aiutanti di Claude Code in `.claude/agents/`: `tester`, `revisore-sicurezza` (solo lettura), `redattore-diario`. Attività programmata
  «Capri controllo settimanale» (lunedì 6:32 ora di Roma, nel cloud): errori di GitHub Actions, novità di yt-dlp e whisper.cpp → issue o PR da approvare.
  «Capri auto-miglioramento» (ogni 2 giorni alle 7:35, nel cloud): 2-4 cicli verifica → miglioramento, push su main solo con prove superate
  (poi il tablet si aggiorna da solo); modifiche a sicurezza/aggiornamento → `revisore-sicurezza`, nel dubbio PR.
- Aggiornamento automatico (7 dic, al posto di `capri aggiorna`): `updCheck` ogni ora 8-23 (e 5 min dopo l'avvio) chiede `commits/main`
  (`Accept: application/vnd.github.sha`); se nuovo e libero (`updWhyWait`: musica in ascolto negli ultimi 3 min via `UPD.audio` in `proxyMusic`, download,
  copertine/generi/riconosci/nomi) copia `server/aggiorna-auto.sh` in `$DATI` e lo lancia `detached`: scarica il tar del commit, `node --check` di server/*.mjs,
  `capri`→`capri.prev`, nuova→`capri`, `sh ~/.termux/boot/capri.sh`, 2 min di prova su `config.js`, altrimenti rollback (`capri.bad`); esito in
  `$DATI/aggiornamento.json` → `DB.meta.autoUp` {on, sha, bad, latest, last, wait} (`updReadResult` a ogni controllo). `/api/aggiornamento` {on}|{ora};
  riga e pulsanti in Stato del tablet. SSE `HELLO {v: sha1 di index.html}` → la pagina propone «Ricarica» (e ricarica da sola tornando visibile se la musica è ferma).
  Solo con `TERMUX` (prove: `CAPRI_UPD_PROVA=1 CAPRI_UPD_API CAPRI_UPD_TAR CAPRI_BOOT`, sandbox `/tmp/updt`).
- Accesso da remoto: `openssh` in Termux, `sshd` solo su 127.0.0.1:8022 (password Termux, `~/.termux_authinfo`), esposto solo in Tailscale con
  `tailscale serve --tcp=2222`; avviato da boot e guardiano; `capri remoto` mostra come collegarsi (`capri remoto password` la cambia).
- `capri pubblico [ore]` (predefinito 2): Tailscale Funnel su 443 → Capri raggiungibile da internet senza Tailscale; si richiude da solo
  (timer con pid in `~/.capri-pubblico.pid`), `capri pubblico off` lo chiude e rimette `tailscale serve`.
- Affidabilità: `~/.termux/capri-guardia.sh` (avviato da Termux:Boot) ogni 2 minuti riavvia Tailscale e il server se fermi (registro `guardia.log`).
  `/api/stato/tablet` (batteria via `termux-battery-status`, spazio, dati, copia, versione da `server/versione.txt`); `/api/backup/scarica` = copia
  cifrata AES-256-GCM con chiave scrypt (`CAPRIBK1`+salt+iv+tag), ripristino con `capri ripristina [file]` (anche le copie notturne .json).
  Il widget Scriptable notifica se Capri non risponde da più di 20 minuti (stato in `capri-stato.json` di Scriptable).
- Musica veloce (7 dic): `/musica-api/c/<id>` passa da `coverThumb` (firma HMAC verificata in Node con `musicKey()`, `w=160|480`, ffmpeg, max 2 lavori,
  cache `~/capri-dati/miniature/<id>-<w>.jpg`, `<id>.none` = senza copertina per 1 giorno, `immutable` 30 giorni; `saveCover` → `thumbDrop`).
  Nel sito `muCvUrl(id,w)` e coda `CVQ`/`cvPump` (4 alla volta, 1 mentre l'audio carica: `MU.aLoading` da `loadstart` a `canplay`).
  SSE: battito `{eventType:'PING'}` ogni 20 s; `capri-local.js` riapre il canale se zitto da 50 s o al ritorno in primo piano e manda `RESYNC` → `loadAll()`.
  Ripresa dopo i buchi di rete (`REC`, `recStart/recTry/recStop`, `tabletOk` = fetch `config.js`): su `error` se il tablet non risponde niente salti,
  riprova (2…30 s, ~20 min, subito su online/focus/visibile/▶) e riparte da `MU.lastPos`; guardiano `stallKick` (waiting/stalled > 12 s → ricarica o ripresa).
  Banco di prova: `/tmp/ctest/slowproxy.mjs` (8098 → 8099, `__rate?r=`, `__cut?s=` su 8097) e `blip4.py taglio <s>`.
- Musica in più: ascolti in `music/plays` {ids:{id:[n,ultimo]}, days, art} (contato dopo 30 s), playlist automatiche `MUAUTO`
  (aggiunte di recente, più ascoltate, mai ascoltate, sul telefono, doppioni `muDups`), statistiche, radio (`muRadio`), spegnimento programmato,
  ascolto senza tablet (Cache Storage `capri-offline`, elenco in localStorage `capri-offline`, solo HTTPS), sveglia `music/alarm`
  {on, ora, days 0=lun, src, min, vol}: il server la fa suonare sul tablet con `play/<id>`, `playing/x`, `stopplay/x` del programma musica
  (termux-media-player) e volume crescente (`termux-volume`); `/api/sveglia` POST {prova|stop}, evento SSE `ALARM`.
- Ticket: sotto-attività `sub [{x,ok}]`, vista a colonne per stato (trascina o pulsanti ‹ ›), «Da foto», Focus (25+5 minuti).
  Ricerca unica (lente in alto, Ctrl/⌘+K), riepilogo a voce (Oggi → Ascolta), «Un anno fa oggi», note vocali (`note.att`, MediaRecorder),
  mappa delle abitudini (17 settimane), promemoria ticket 3 giorni prima nel riepilogo. Modalità focus `#focus` (ex bacheca, `#bacheca` funziona ancora; menu ⋯ e Oggi):
  solo Pomodoro e i ticket da fare (`fzTickets`: in corso, scaduti, critici, in scadenza), si può aprire da sola in carica.
- Coda come Spotify: `mQAdd` mette il brano dopo quello in corso e dopo gli altri messi in coda (`MU.uqEnd`, salvato); «Riproduci dopo» = primo.
  Vista: «In coda» poi «Prossimi da: …» (separatore trascinabile). «Svuota» toglie prima i brani messi in coda. Riordino trascinando ≡.
- Modalità festa: `/festa` (pagina `server/festa.html`, CSP con impronta) solo sulla porta di casa (`req.lan`); codice di 4 cifre, cookie `capri_g`
  (Path=/festa), `festa/api/entra|lib|stato|chiedi`, `festa/cover/<id>`; una richiesta ogni 15 s per IP, 25 per ospite, niente doppioni in 30 min.
  Chi organizza: `/api/festa` GET/POST {on, host} e {ora} (canzone in corso). Le richieste arrivano come SSE `PARTY` e le mette in coda solo il
  dispositivo che ha acceso la festa (`capri-host-id`). Dura al massimo 8 ore.
- Servizi aperti (`server/musicbrainz.mjs`): copertine prima da MusicBrainz + Cover Art Archive (1 richiesta/s, User-Agent Capri), poi YouTube.
  «Riconosci i brani»: `fpcalc` (pkg chromaprint) + AcoustID (chiave in `DB.meta.keys.acoustid`), altrimenti ricerca MusicBrainz per titolo;
  correzioni in `music/meta {ids:{id:{t,a,al,y,mbid,group,release,src}}}`, applicate dal sito in `muSetLib` (file intatti). Endpoint `path/<id>`
  (firmato) del programma musica per l'impronta. `/api/riconosci`, `/api/chiavi` (le chiavi non tornano al sito né entrano nelle copie notturne).
- Pulisci i nomi (box nella scheda Scarica): `server/nomi.mjs` (`ruleClean` toglie Official Video/Lyrics/HD/numeri di traccia/« - Topic»/VEVO e divide
  «Artista - Titolo»). `/api/nomi` GET stato e
  proposte, POST {} cerca, {applica:[{i,t,a}]} salva in `music/meta` con `src:'pulizia'` (poi «Riconosci» può ancora completarli), {stop}.
  Anche i nuovi download da YouTube perdono queste scritte (`--replace-in-metadata meta_title`).
  Artisti: `splitArtist` (artista principale; «, ; x feat ft» → «(feat. …)» nel titolo; «&/e» divisi solo se la prima parte esiste da sola),
  stessa grafia ovunque (la più usata). Lavora anche sui brani già corretti (tiene album/anno/MusicBrainz). Una volta dopo l'aggiornamento parte da
  sola e applica le proposte sicure (`DB.meta.nomiAuto`), con annullamento ({annulla}, `DB.meta.nomiUndo`). Nel sito `muArtists` raggruppa per
  artista principale senza badare alle maiuscole e mette nella pagina dell'artista anche i brani dove è ospite.
- Leggi dopo (Note → Da leggere, coll `letture`): il server scarica la pagina (`/api/letture`, `letture/raw/<id>`), il sito estrae il testo con
  `vendor/readability.js` (Mozilla, Apache 2.0) e lo ripulisce (`ltClean`: niente script, immagini, stili); lettore con evidenziazioni → Diary (cat «Letture»).
  Siri/Condividi: tipo `link` in `capri_api`. Prova: `CAPRI_LT_PROVA=1` permette link locali.
- Un errore imprevisto non ferma più il server (`uncaughtException` registrato nel log); i download grandi usano http/https a flusso.
- Sezione Manga TOLTA (8 dic, su richiesta; MangaDex è bloccato in Italia da AGCOM, delibera 237/21/CSP): niente `server/manga.mjs`; all'avvio il server
  cancella `$DATI/manga` e la collezione `manga`. Non riproporre fonti di manga non autorizzate né modi per aggirare blocchi.
- DIETA (8 dic, chiesta da Nico): TOLTI del tutto assistente/mascotte/pagina «capri» (voce Whisper, `/api/voce`, `/api/claude`), IA locale (`ai.mjs`,
  `/api/ia/*`, Chiedi a Capri, piano, settimana), email → ticket (`mail.mjs`), Finanze (spese, abbonamenti, fogli, `engine.js`), Wishlist, Abitudini, Podcast.
  I dati restano nel database (coll spese/abbonamenti/wishlist/habits/sheets) ma il codice non c'è più; al primo avvio il server cancella `$DATI/voce`,
  `$DATI/ia`, `DB.meta.mail` (con la password), `DB.meta.ia/claude`, `keys.anthropic`, coll `ia`. Siri non accetta più «spesa». NON riproporli senza richiesta.
  Pulizia nomi e generi: solo regole e MusicBrainz. `S.spese/S.abb/S.habits` restano array vuoti per categorie e riepilogo.
- `capri-local.js`: imita la parte di Supabase usata dal sito. `config.js` servito dal server = `{local:true}` → in `app.js` `LOCAL` vale true:
  niente Face ID/2FA (l'accesso è già limitato alla rete Tailscale), niente segnale per Supabase, testi locali per musica/Siri/calendario.
  La grafica è la stessa: ogni differenza passa da `LOCAL`. La versione su GitHub Pages continua a funzionare con Supabase.
- `server/installa-termux.sh`: installa/aggiorna su Termux (Node, Python, Tailscale in userspace, `tailscale serve` HTTPS sulla porta 8080,
  import, avvio con Termux:Boot `~/.termux/boot/capri.sh`, comando `capri aggiorna|riavvia|log|password|pulisci`).
- Trasloco: `--importa` copia da Supabase (login + TOTP) con stesso UID, stessi percorsi degli allegati e stessa password, verifica tutto,
  fa una copia, scrive `config/main.migratedLocal {at,url,cal}` su Supabase e (se confermato) cancella il resto da Supabase.
  Il vecchio sito mostra un avviso col nuovo indirizzo; `notify.mjs` salta gli utenti trasferiti e toglie il loro calendario pubblico.
  `capri pulisci` cancella da Supabase solo se ogni elemento là esiste anche sul tablet. Per provarlo: `CAPRI_SUPABASE_URL=<finto>`.
- Prova locale: `CAPRI_PASSWORD=… node server/capri-server.mjs --dati /tmp/d --password --email x@y.z`, poi
  `node server/capri-server.mjs --dati /tmp/d --porta 8099 --musica <cartella>` e apri http://localhost:8099.

## Dati
Tabella unica `public.docs(user_id, coll, id, data jsonb)`, protetta da RLS.
Collezioni: tickets, wishlist, sheets, config (doc `main`), spese, abbonamenti, note, diary,
push, pushkeys (chiavi VAPID create dal telefono), pushstate, apitoken (chiave per widget e Siri),
music (doc `key` chiave del PC, `host` {url, at, info}, `likes` {ids}, `deleted` {ids:{id:{at,t,a,al}}}), playlists {name, ids},
habits (abitudini: days 0=lun…6=dom, done {data:1}), calfeed (link privato calendario), calstate, heartbeat.
Ticket: `rep` (g1, s1, s2, m1, m3, m6, a1) = si ripete; completandolo nasce il successivo (`repSpawned`).
Diary: `rev {n,next,last}` per il ripasso dilazionato (logica in digest.js, condivisa).
Notifiche: tipi riepilogo, ticket, scadenze, spese, settimana (lunedì), abitudini, ripasso, custom.

## Novità della notte (1 dicembre 2026)
- Ticket: scrittura veloce `parseQuick` (src/app.js, copia in `server/quick.mjs` usata da Siri: tenerle uguali): giorno, ora, `!`/`!!`/urgente,
  `#categoria`, «ogni settimana». Campi `time` «HH:MM» e `remBefore` (minuti) → `reminderTick` nel server (push + SSE `REMIND`, `DB.meta.remSent`).
  Gesti `swipeRows` (destra = fatto, sinistra = `snoozeSheet`). Annulla dopo «completato».
- Cestino: `drop()` copia in coll `cestino` (`<coll>~<id>` {coll,id,data,at,t}) le collezioni in `TRASH`; `dropUndo` mostra «Annulla»;
  `trashPurge` dopo 30 giorni (allegati dei ticket cancellati solo allora); menu ⋯ → Cestino.
- Oggi: meteo (`/api/meteo`, `/api/meteo/cerca`, Open-Meteo, `config.meteo {name,lat,lon}`, riga nel riepilogo del mattino), ricorrenze
  (coll `ricorrenze` {nome, d 'AAAA-MM-GG' o '0000-MM-GG', tipo, prima}; notifica alle 9), piano del giorno IA (`ia/piano`).
- Ticket → Statistiche (`ticketStats`). Note → crea ticket, copia, togli spuntate. Diary → Esporta (.md).
- Musica: testi `/api/testi/<id>` (LRCLIB, cache in `~/capri-dati/testi/`), `mPane` cover/coda/testo, `muEdit` (music/meta src 'manuale'),
  link e playlist YouTube in `/api/yt/download`, gesti sul lettore, `plReorder`/`dragSort`, `queueToPl`.
- IA: `/api/ia/fai` {tipo: passi|migliora|riassumi|tag|piano|chiedi}; «Chiedi a Capri» (`askModal`) cerca con un punteggio tipo BM25 in diary,
  note, ticket, letture e risponde citando [n].
- Ticket: modelli (coll `modelli` {name,title,desc,cat,urg,rep,sub,used}) e «Duplica» nella finestra del ticket.
- Server: pagine statiche compresse (brotli/gzip, cache `ZC`) con ETag/304; `/api/docs` compresso (`sendZ`).
- Fluidità: le sezioni nascoste non si ridisegnano (`LAZY`, rifatte all'apertura); finestre a pannello dal basso sotto 700 px (trascina giù
  l'intestazione), chiusura animata con copia «fantasma»; Indietro chiude la finestra (`history.state.cm`); `uiConfirm`/`uiPrompt` al posto di
  confirm/prompt; trascina giù per aggiornare (solo app installata); barra «senza collegamento» (`netBar`); scorciatoie (tasto ?).

## Pomodoro, Libri e doppio schermo (1 dicembre 2026, sera)
- Pomodoro (card in Oggi, `pmCard`/`pmHtml`): stato condiviso in `pomodoro/stato` {ph 'w'|'s'|'l', run, end ms, left s, n, set {w,s,l,every,auto,sound},
  log {'AAAA-MM-GG':n}}. `pmAdvance` (src/app.js) e `pomodoroTick` (server, ogni 3 s) fanno lo stesso passaggio di fase: tenerli uguali.
  Il server manda la push «🍅 Capri · Pomodoro» (tag `capri-pomodoro`); in locale il sito non avanza la fase se la scheda è nascosta.
  Suono sintetizzato (WebAudio), countdown nel titolo della scheda, impostazioni con l'ingranaggio.
- Libri (sezione `#libri`, `server/libri.mjs`): EPUB/PDF/TXT dalla cartella `Libri` della memoria del tablet (anche `Books`, `Documents/Libri`;
  `--libri <cartella>`), lettore zip/OPF/nav/ncx senza librerie, cache in `~/capri-dati/libri.json` e copertine in `libri-copertine/`.
  API: `/api/libri` (?rileggi=1), `/api/libri/carica?nome=` (POST file, max 400 MB), `/api/libri/<id>/copertina|indice|cap/<n>|res?p=|file`.
  Lettore `rdOpen` (classi `bk-*`: `.rd-*` è il lettore di «Da leggere»): colonne CSS a pagine, due pagine affiancate sugli schermi larghi,
  `epubClean` toglie script/stili/on*, immagini da `res`, link interni → capitoli. PDF con pdf.js (`vendor/pdf.min.mjs` + worker + `vendor/pdf-fonts/`,
  Mozilla, Apache 2.0, caricato solo all'apertura di un PDF). Avanzamento in coll `libri/<id>` {cap, pct, tot, at, t, a, fin}; aspetto per dispositivo
  in localStorage `capri-rd`. Comandi: tocchi ai lati, swipe, frecce, rotella, Gamepad API (`GP_MAP`: A/R1 avanti, L1 indietro, L2/R2 capitolo,
  X indice, Y aspetto, B esci, Select tema, levetta sinistra pagine, destra grandezza testo; solo la finestra con il focus legge il joystick).
- Doppio schermo AYN Thor (`DUO`): sopra il lettore, sotto `#sotto` (Lettura con pagina ‹ ›, Libreria, Indice, Aspetto, Focus col Pomodoro).
  Messaggi {t:hello|ping|state|pos|cmd, k} via BroadcastChannel `capri-duo` e `/api/relay` (evento SSE `RELAY`); parlano solo le finestre con la
  stessa chiave `capri-duo` (localStorage, mostrata come #codice). Con lo schermo di sotto collegato il lettore sopra resta senza pulsanti.
- Schermi bassi e larghi (sopra del Thor ~731×411, telefono in orizzontale): blocco CSS in fondo a `src/shell.html` (`orientation:landscape` e
  `max-height:500px`): barra di navigazione verticale a sinistra, intestazioni compatte, Pomodoro con quadrante e comandi affiancati.
  Il lettore va a due pagine anche lì (`W>=600 && W>H*1.45`), con il titolo del capitolo in alto (`bk-run`).
  Joystick/croce anche fuori dal lettore (`padBtn`): nella sezione Libri e nelle liste dello schermo di sotto sposta la selezione (`gpMove`, classe `gp-f`),
  A sceglie, B torna a Lettura, Start/L1/R1 cambiano scheda. Sotto: batteria e «N pagine alla fine del capitolo».

- Installa come app (menu ⋯ → «Installa Capri come app», `installModal`): usa `beforeinstallprompt` se c'è; su Android dall'indirizzo di casa
  (http, niente lucchetto) Chrome offre solo «Crea scorciatoia», quindi spiega l'indirizzo Tailscale (https) o il flag
  `chrome://flags/#unsafely-treat-insecure-origin-as-secure`. Manifest con `id`, `display_override` e scorciatoie Libri / Modalità focus / Schermo di sotto.

- App Capri per AYN Thor (`android/`, Java senza librerie, minSdk 26): WebView a tutto schermo che carica Capri solo da indirizzi privati
  (`Net.isPrivate`, verifica `config.js` con `local:true`). Trova il tablet con «CAPRI?» in broadcast UDP sulla porta 47199 (il server risponde
  {capri, port} solo a indirizzi privati), poi prova la porta 8081 su tutta la /24; altrimenti indirizzo scritto a mano (salvato).
  `MainActivity` = schermo di sopra (`#libri`), appena `window.capriReady()` apre `BottomActivity` (`#sotto`) sull'altro display
  (`ActivityOptions.setLaunchDisplayId`). Tasti e levette → `window.capriPad(i)` (numeri del gamepad standard, 100/101 levetta destra),
  Indietro → `window.capriBack()`; con l'app (`NATIVE`, user agent «CapriThor/») il sito non usa il Gamepad API. Schermo sempre acceso,
  scelta file, download. Build: workflow `thor-app.yml` → release `thor-app` (`releases/latest/download/capri-thor.apk`), firma con
  `android/app/capri-thor.keystore` (password nel build.gradle); se fallisce il registro va nel ramo `ci-log`.
  Aggiornamento forzato (7 dic): il workflow pubblica anche `capri-thor.json` {code = GITHUB_RUN_NUMBER}; `Updater.check` a ogni `onResume` lo confronta con
  la versionCode installata → finestra non chiudibile «Aggiorna ora», download in cache/aggiornamenti, installazione via `ApkProvider` (content://it.capri.thor.apk/,
  solo *.apk, sola lettura) + `REQUEST_INSTALL_PACKAGES` (la prima volta apre le impostazioni «installa app sconosciute»); offline si apre normalmente.
  Sito: con `NATIVE` e `HELLO` diverso ricarica subito se non stai leggendo, altrimenti alla chiusura del lettore o al ritorno sull'app.
- Blocco rotazione (`rotSet`/`rotGet`, pulsante `data-rot` nel lettore, sotto e in modalità focus; menu ⋯ → Rotazione schermo: Automatica, Bloccata così,
  Sempre orizzontale/verticale). Nell'app `window.CapriApp.setRotation/getRotation` (Android `setRequestedOrientation`, una scelta per schermo);
  nel browser Screen Orientation API (solo app installata a schermo intero). Pulsanti ghost/secondari più contrastati e riserva senza `color-mix`.

## Telefono
- Fluidità misurata (8 dic, `FX` in src/app.js): registro degli scatti (rAF solo 1,6 s dopo tocco/scorrimento/tasto/hash; >50 ms = fotogramma perso,
  >150 ms = scatto con sezione e azione; su Chrome `long-animation-frame` dà la funzione colpevole) in localStorage `capri-fx` {days,ev,auto};
  ogni 5 min `POST /api/perf` → `$DATI/fluidita.json` (fuori da DB e copie, max 8 dispositivi, id `capri-dev`). Menu ⋯ → Fluidità (`fxModal`):
  modalità leggera `capri-lite` auto|on|off → classe `html.lite` (niente ombre/sfocature/animazioni continue, niente transizioni); auto = saveData,
  deviceMemory ≤ 2, ≤ 4 core su touch non iOS, oppure >12% fotogrammi persi. «Copia rapporto» per incollarlo a Claude.
  Transizioni tra sezioni: `route()` → `swap` dentro `document.startViewTransition` (`fxVT()`), `.top/.nav/#mp` con view-transition-name fissi
  (old nascosto), `html[data-vtd=f|b]` verso; senza VT resta la vecchia entrata `.view.enter`.
- 18 giri (8 dic): sfondo lettore grande = copertina 8×8 in canvas (`mBg`, niente blur); telefono: filtri Ticket dietro «Filtri» (`filtFold`, classe `f-x`),
  Musica con azioni in una riga e filtri dietro `.mu-ftog` (`MU.fopen`); anello di caricamento `body.mbuf` (wrapper di `AU.play`, `MU.wantPlay`);
  scorrimento ricordato per sezione `SCR` (15 min) + tocco sulla sezione attiva = in cima; barra in alto che si nasconde `body.top-hide`
  (ATTENZIONE: `.nav` sta dentro `.top`, quindi niente transform su `.top`: si usa `top` negativo); lettore grande che sale/scende (`#mpf.closing`)
  e colpo in su sul mini lettore; scorri di lato tra le sezioni (touch, non da bordi/ticket/brani/elenchi orizzontali); brotli 11 in sottofondo
  per i file statici (`zipBest`); copertine già viste `CVOK` rimesse subito; `morphList` (Ticket e Note aggiornati a chiave, `_h` = HTML d'origine,
  `dataset.mk`); «mi piace» aggiorna i cuori senza ridisegnare (`MU.lkKey`); intestazioni compatte; schede di Oggi chiudibili (`data-ok`,
  localStorage `capri-oggi-chiuse`); programma musica con `ETag`/`Last-Modified` sull'audio + anticipo del successivo senza no-store (`mPrefetch`,
  1,5 s dopo `playing`) → brano dopo in ~0,02 s; Diary a blocchi di 12 (`DYL`, sentinella `#dy-more`, `dyFill` per lo scorrimento ricordato).
  Front matter del diario: `tag: a, b` (il server accetta anche `[a, b]`).
- Grafica «Quaderno» (8 dic, rebranding chiesto da Nico; sostituisce neon e «tonale + chip»): tutte le tinte sono variabili in `src/shell.html`
  (serie chiara su `:root`, scura in `@media (prefers-color-scheme:dark)` e su `:root[data-th=d]` / classe `.dk`); `--ink` inchiostro, `--p1..3` carta,
  `--ink-rgb` e `--sh`×`--shk` per trasparenze/ombre, `--py` giallo (+`--py-on`), `--tone` retino, `--paper` grana della carta, `--city` periferia a matita
  in fondo a `.hero`, `--serif` titoli. Scelta del tema: `temaGet/temaSet/temaApply` (localStorage `capri-tema` auto|l|d, script in testa che evita il lampo).
  Blocchi CSS `QUADERNO` e `GIALLO` in fondo: vignette con bordo a china (`.card,.tk,.nt,.dy,.hero`), pulsanti con bordo storto (`--wob`) e ombra piena
  che sparisce al tocco, `.btn.pri` giallo, pillola della barra gialla, nuvolette `.toast`, fondo delle finestre a retino. Lettore a schermo intero sempre scuro (`#mpf.dk`).
  Colori fissi/categorie: `cc(c)` in app.js li mescola al grigio del tema (`--gry`) su ogni `--c`/`--u` generato. Icone a matita create con `tools/matita.py`
  (Playwright: campiona i tracciati, li fa tremare, tiene gli angoli): un'icona nuova si disegna pulita e si passa al programma. Stati vuoti con la nuvoletta
  (`emptyBot`), frasi malinconiche originali `CPL`/`CPBIT` (niente citazioni dal manga). Anche `server/festa.html`, icone dell'app (png, badge) e widget Scriptable.
- Telefono leggero (8 dic): con `pointer:coarse` niente `.grain` (mix-blend a tutto schermo), niente scanline `body::after`, nessun `backdrop-filter`
  (sfondi quasi pieni), luci `.amb i` = radial-gradient; transizioni tra sezioni `capri-vt` auto|on|off (auto = spente col dito; menu ⋯ → Fluidità).
  Pulsanti `ic-m` con testo in `<span class="bl">`: sotto 700 px solo icona (aria-label). Controllo: `/tmp/ctest/ovf.py <larghezza>`.
  Nico NON vuole sezioni Video/torrent né «Da guardare» (8 dic).
- Grafica ripulita (8 dic): `/tmp/css/dead.py` toglie regole con classi/id inesistenti (tranne `mu-auto-*`, generate al volo), @keyframes doppi
  (vale l'ultimo) e dichiarazioni sempre sovrascritte dallo stesso selettore più avanti; confronto visivo `/tmp/ctest/vis.py` (vecchio/nuovo).
- Fluidità (7 dic, blocco in fondo al CSS): animazioni continue solo con `transform`/`opacity` (keyframes `pulse`/`breathe*`/`muPulse`
  ridefiniti con opacity), luci `.amb i` ferme con maschera radiale al posto di `blur(90px)`, griglia dell'assistente su `.mc-bg i::before`,
  glitch del titolo una volta sola (`glitchOnce`), niente `backdrop-filter` su `.top/.nav/.filters/.toast` con `hover:none`,
  `content-visibility:auto` su `.dy,.tk,.wi,[data-mr]`, `prefers-reduced-motion`. Misura: `/tmp/ctest/perf.py` (CPU ×4, `Performance.getMetrics`).
  Reattività (7 dic sera): niente tap-highlight, `touch-action:manipulation`, `:active` scale .97 in 80 ms (niente transizione su transform fuori dal tocco:
  i trascinamenti restano incollati al dito), entrate `rise/rise2` 0,28 s / 6-8 px, cascata 25 ms sulle prime 5 card, `navPop` sull'icona attiva.
- Schermo sempre acceso (menu ⋯): Wake Lock dove c'è https; senza https (porta di casa 8081) video muto invisibile in loop `vendor/sveglio.mp4` (`wakeVideo`).
- Rifinitura mobile in fondo al CSS di `src/shell.html` (blocco «telefono», sotto 700 px e 380 px): intestazioni compatte, numeri in una riga che scorre,
  schede e filtri che scorrono senza andare a capo, campi a 16 px (niente zoom su iPhone), finestre con intestazione e pulsanti fissi, `overflow-x:clip`.
- Musica in sottofondo (iPhone): a fine brano «naturale» con la pagina nascosta iOS chiude la sessione audio e il brano dopo non parte.
  Per questo `AU.loop=true` sempre: la fine si riconosce dal salto a 0:00 (`mWrapCheck` su `seeking`/`timeupdate`: ultimi 3 s → indietro) e chiama `mEnd()`
  (ex gestore di `ended`). Gli spostamenti fatti dal codice passano dal setter di `AU.currentTime` ridefinito, che segna `MU.userSeek` (così «indietro»
  vicino alla fine non salta). Ripeti brano = il loop stesso.
- Lettore «vignetta» (8 dic notte, blocco CSS `LETTORE «VIGNETTA»`): `#mpf` segue il tema (niente più `.dk`), sfondo carta + `.mpf-sky` (cielo a retino,
  luna `i-logo`, periferia `--city`), copertina con bordo a china e ombra piena, didascalia `.mpf-info`, barra gialla, `mBg` non lavora se `#mpf-bg` è nascosto.
  `mNextLine()` = riga «Dopo: …» (`#mpf-next`, tocco → coda); copertina: scorri di lato = brano dopo/prima (asse deciso dopo 10 px, `d.ax`), doppio tocco/doppio clic
  = mi piace + `mBoom()`; nuvoletta del tempo `#mpf-tip` mentre trascini; note che salgono `.mpf-sfx` solo con `#mpf.playing` (container query su `.mpf-main`, `--cvs`).
  Selezionato = giallo con contorno a china ovunque; `.mr.cur` segno giallo; copertine mancanti/playlist automatiche a retino (`.mu-auto-*` con `--mx`).
- Scarica (8 dic notte): foglio a righe `.dl-note` con contatore nel pulsante, «Incolla», avviso doppioni `dlDups()` (parole della riga ⊆ titolo+artista,
  indice `DL.libW`) con «Togli dalla lista»; risultati `.dlr` con anteprime e bollino «audio ufficiale»; lista `dlJobs()` costruita una volta e aggiornata
  per scheda (`data-jid`, firma `dlSig`, solo barra/percentuale se cambia la percentuale); riepilogo `.dl-sum` con barra totale, «Riprova le non riuscite» (`#dl-rall`),
  «Ascolta» (`dlTrack()`: file nuovo vicino a `job.end` + parole del titolo), anteprime rotte → classe `nope`; numerino `dlBadge()` sulla scheda; strumenti in `<details class="dl-tools">`.
- Rifiniture 9 dic notte: schermo di sotto, modalità focus e Pomodoro senza `clip-path` ad angoli tagliati né font monospace (blocco «SCHERMO DI SOTTO «QUADERNO»» in fondo al CSS); avvisi di Oggi dei ticket con banda/fondo della priorità (`.alert.al-tk`) e pallino della scadenza; album/playlist senza copertina con `--city` in fondo; scelta urgenza `.pick` con `--uo`.
- Indirizzo pubblico (9 dic, menu ⋯, `pubModal`): `/api/pubblico` GET {ok,url,on,sempre,until,tfa} / POST {ore 1-72}|{sempre}|{off}; Tailscale Funnel via `ts()` (spawn con argomenti fissi,
  `CAPRI_TAILSCALE`, prove con `CAPRI_PUB_PROVA=1` e finto `/tmp/tsfake/tailscale`, file `mode`: link|stuck). Accende solo con 2FA attiva e origine lan|tailnet|locale; «Sempre» = `$DATI/ovunque`;
  a tempo `DB.meta.pubblico.until` → `pubTick` ogni minuto; `pubFunnelOff` conferma con `funnel status` (altrimenti `retry`); `pubKillShell` ferma il timer di `capri pubblico` solo se /proc/pid/cmdline ha sleep+funnel.
- Fitness (9 dic, sezione `#fitness`, icona `i-gym`): doc `fitness/stato` {start, giorni, km, log{giorno:{ok,scheda,min,giri}}, avvii{giorno:n}, corsa{giorno:[{km,min}]}}.
  Schede A/B (`FT_SCHEDE`, `FT_EX`), livello = giorni da `start` / 14 → +3 ripetizioni (+5 s a tempo); «Troppo duro» sposta `start` di 14 giorni. Sessione 30 min (`ftStart/ftOpen/ftDraw/ftStop`,
  overlay `.ftr` z 85): 3 min riscaldamento, circuito con recupero 25 s (alzato il 9 dic: era leggero), 2 min allungamento; stato in localStorage `capri-fit-run` (at, pt pause, paused, step, restTo, exAt); max 3 avvii al giorno
  (`FT_MAX_AVVII`); conta se ≥ 15 min. `renderFitness` non disegna/salva prima di `S.ready`. Registro = mappa 12 settimane (`ftHeat`, colonne = settimane).
- PC sveglio: con il Wake Lock attivo (`body.awake`, `paintWake`) la luna del logo gira (`spinlogo` 14 s): è il segnale che Nico usa, non renderlo più discreto.
- Riproduzione automatica (9 dic): finita la coda `mNext` chiama `mAutoMore()` (punteggio come `muRadio`, esclude ultimi 150 e `MU.bad`, +20 brani, `MU.from='Simili a «…»'`); spunta `#q-auto` in fondo alla coda, localStorage `capri-mu-auto` (predefinito acceso).
- Scarica (9 dic notte): `ytPrefetch()` cerca su YouTube il prossimo in coda mentre scarica (mappa `YT.pre` jid→{p,run}, una sola alla volta); risultati con «ce l'hai già» (`dlHave`: parole del brano ⊆ titolo+canale del video).
- Priorità dei ticket (9 dic, chiesto da Nico): colori pieni `--pr1..4` (verde, giallo, arancio, rosso; testo sopra `--pro1..4`, `--prx` tinta extra al buio) in `URG` senza `cc()`; `.tk.u1..u4` con fondo tinto (`--tint`), `--p2` tinto dentro, banda `border-left` (NON box-shadow: la modalità leggera le toglie); blocco CSS «PRIORITÀ DEI TICKET» in fondo.
- Scarica in playlist (9 dic): menu `#dl-pl` «Poi mettile in» (`dlPlSel`, `dlPlPick`, scelta in localStorage `capri-dl-pl`); `/api/yt/download` accetta `pl` (solo `[\w-]{1,64}`) → `job.pl`; `dlPlSync()` aggiunge i brani finiti (trovati con `dlTrack`) una volta sola (jid in `capri-dl-pld`).
- Senza copertina (9 dic): nel lettore grande `cvPanel(t)` = vignetta con didascalia (titolo/artista), luna `i-logo` e `--city`; la sostituisce la copertina vera; `.mpf-moon` nascosta. Testi: `lyMsg(testo, riprova)` con la nuvoletta.
- Carta ferma (8 dic notte): la grana `--paper` sta su `body::before` fisso (z-index -1), il body ha solo il colore: scorrendo non si ridipinge. Prova libreria grande: `/tmp/rb/big.py` (3200 brani finti via route su `musica-api/library`), varianti CSS `/tmp/rb/var.py`.
- «Cercala su YouTube» (8 dic notte): `dlFind(q)` apre Scarica con la ricerca già fatta; pulsante quando Brani non trova niente e «Altri suoi brani» nella pagina artista (solo `LOCAL`).
- Fluidità (8 dic notte): niente animazioni continue sugli SVG (palpebre della vecchia mascotte tolte, dondolio sul `.cp-bot`); `gpLoop` si ferma senza controller;
  `navPill` in `requestAnimationFrame`; `cvW` decide la grandezza dal contenitore senza misurare. Misura: `/tmp/ctest/perf.py` (ricalcoli a pagina ferma ≈ 6/3 s).
- Lettore: niente gestori `seekbackward/seekforward` nella Media Session, così la schermata di blocco mostra brano precedente/successivo.

## Sicurezza
- `build.py` inserisce una Content-Security-Policy con l'impronta sha256 degli script interni: niente gestori inline
  (`onclick="…"`), niente `eval`. Un nuovo sito esterno da contattare va aggiunto a `connect-src` in `build.py`.
  Per provare il player in locale: `CAPRI_DEV_ORIGIN=http://127.0.0.1:47123 python3 build.py` (poi ricostruire senza prima del push).
- Accesso: email e password, oppure Face ID (passkey Supabase, da attivare in Authentication → Passkeys), verifica in due passaggi facoltativa (TOTP, menu ⋯ → Sicurezza dell'account), sessione di 48 ore.

## Diario dello sviluppo (OBBLIGATORIO a ogni modifica)
Nico vuole imparare da ciò che viene fatto: per OGNI modifica scrivi `docs/diario/AAAA-MM-GG-NN-slug.md` (front matter `data:` e `tag:`,
poi `# Titolo`), in italiano semplice: problema, idea, codice passo passo (frammenti veri e spiegati riga per riga), come è stato provato,
cosa si impara. Il server (`devDiary`) li importa nel Diary (categoria «Sviluppo Capri», id `dev-<slug>`, ricordati in `DB.meta.devDiary`
con impronta; non tocca gli appunti modificati o cancellati da Nico). Markdown del Diary: titoli `#`, elenchi `-` e `1.`, `codice`, blocchi ```.

## Come pubblicare una modifica
1. Modifica `src/…` (o `digest.js`, `sw.js`) e scrivi la spiegazione in `docs/diario/`.
2. `python3 build.py` (controlla anche la sintassi).
3. Commit e push su `main`: GitHub Pages pubblica in circa un minuto.
