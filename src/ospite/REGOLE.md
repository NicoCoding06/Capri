# CORE.md — contratto fra `core.js` e l'interfaccia (VERSIONE 3: comprende la seconda ondata, in fondo)

`core.js` è uno script semplice: richiede `Geo` ed espone `Core` (anche `module.exports`). Nessun DOM. Ogni testo per il giocatore è italiano e pronto da mostrare.
Tempi (`now t t0 t1 eta next at ends until readyAt`) = **millisecondi epoch**. Tassi (`rate`, `prod`) = **per ora reale**. Frazioni 0..1 salvo dove detto.
**Passo** = unità di tempo di una campagna: `pace` ms (da 2,4 s sul primo mondo a 200 s nei più lontani). Le viste di campagna convertono già i «passi» in tempo reale; per altri testi (`Core.DATA.powers[..].d`) usa `Core.util.passi(testo, pace)`.

## Ciclo
```js
let G = JSON.parse(localStorage.ospite || 'null');
G = (G && Core.migrate(G)) || Core.newGame({seed, strain: 0|1|2, now: Date.now()});   // migrate SEMPRE al caricamento: null se irrecuperabile
const ev = Core.advance(G, Date.now());           // ogni ~500 ms e al ritorno; 7 giorni in un colpo ≈ 0,1-1 s
const r  = Core.act(G, {type:'ordine', camp:3, region:2, order:'assalta'}, Date.now()); // {ok, err?, events, msg?, ...extra}; avanza da solo fino a now
const p  = Core.can(G, azione);                   // {ok, err, cost:{bio,acq,min,gen,rad,con}|null, time?} senza toccare G
const s  = Core.suggest(G, '0.0.1');              // {planet, force, tactic, powers, foci, rotta}: proposta di lancio pronta, da passare a view.launch o ad act({type:'lancia', ...s})
```
Chiama `view.*`/`can` solo dopo `advance`: sono pure e non cambiano G. `G` è JSON puro (20-150 KB). Non modificarlo a mano.
`cost` può esserci anche con `ok:false` (per mostrare quanto manca). `msg` = frase d'esito narrativa (svolte, poteri, decisioni): **mostrala**, è metà del gioco.

Evento: `{t, type, text, camp?, planet?, region?, sector?, mut?, perk?, power?, hybrid?, goal?, grave?:true, ...}`. `grave` = avviso forte / notifica.
Tipi: `svolta decisione minaccia minaccia_esito campagna_inizio campagna_fine regione_presa regione_persa intento nemico spore scoperta fame ospiti rivolta organo galassia sconfitta rinascita info`.
- `campagna_fine`: `planet`, `camp`, `res:'vinta'|'persa'|'ritirata'`, `win:true|false|null` (null = ritirata). Il resoconto è l'ultima voce di `view.stats(G).campagne[0]` (`ret` unità tornate, `rew` bottino, `integ`, `alert`).
- `minaccia_esito`: `ok:true|false`, `planet`. `intento`: comincia con il nome del pianeta e poi la mossa.
- `regione_*`, `intento`, `svolta`, controffensive arrivano come eventi ma non restano in `view.log` (sono nel `log` della campagna).

## Id
Risorse `bio acq min gen rad` + `con`. Pianeta `"g.s.p"`, settore `"g.s"`, razza `"g.k"` (apicale `"g.A"`, sciame rivale `"r.N"`), regione = indice di `Geo.cities(seed,biome,n)`; campagna/spora/minaccia/decisione = interi.

## Azioni
| type | campi | note |
|---|---|---|
| `lancia` | planet, foci:[1..3 regioni], force:{casta:n}, tactic, powers:[≤3], rotta:'corrente'\|'cometa'\|'diretta' | massa ≤ portata, ≥5, ≥4 per focolaio; costa 4 con; vietata durante l'assedio del nido |
| `rinforza` | camp, force, rotta | un invio per volta, ≤60% della portata, massimo 2,4 volte la massa iniziale in tutto; la campagna adotta il **genoma attuale** |
| `ritira` | camp | salva il 60% di ciò che resta |
| `ordine` | camp, region, order\|null, to? | `infiltra assalta assedia divora dormi fortifica` occupano attenzione e durano; `semina` (region = da dove, to = dove) e `sobilla` sono immediati |
| `tattica` | camp, tactic | pausa 30 passi fra due cambi |
| `potere` | camp, power, region? | region solo se `tgt:'regione'` |
| `riflesso` | camp, power, on | il potere scatta da solo nel momento ovvio, a +35% di costo |
| `istinto_campo` | camp, auto:'fermo'\|'avanza'\|'consolida'\|'guida' | `guida` = conduce gli ordini quando il giocatore è via (12-15% meno efficace); gli ordini a mano restano. **Suggeriscilo quando `pace` > 20 s** |
| `svolta` | camp, opt | |
| `decidi` | id, opt | decisioni di galassia |
| `minaccia` | id, resp:'resisti'\|'esca'\|'evacua'\|'divora' | modificabile fino all'arrivo |
| `presidia` / `richiama` | planet, force / planet | unità di difesa |
| `genera` / `annulla` / `sciogli` | caste,n / i / caste,n | covata; annulla rende l'80%, sciogli il 50% |
| `innesta` | caste, part, mut ('' = togli) | |
| `apri` / `allarga` | caste, part | slot 1..3; servono pianeti adatti (`next.held`) |
| `irradia` | | mutazione ignota con un difetto; quando le conosci tutte brucia un difetto e la degenerazione |
| `distilla` | | crea una decisione `potere` (1 su 3) |
| `sonda` / `campiona` / `colonizza` | planet / planet, kind:'flora'\|'fauna', rotta / planet | |
| `perk` / `fondi` | id,on / a,b | spegnere un perk blocca le accensioni per un po' (`perkWait`) |
| `ospiti` / `placa` / `coltiva` | planet (+ mode:'consuma') / planet / planet | |
| `metabolizza` | from:'bio'\|'acq'\|'min'\|'gen', to:'bio'\|'acq'\|'min', n | rende il 40% (gen: ×6) |
| `istinti` | key, val | vedi `view.instincts` |
| `abbandona` | conferma:true | sconfitta totale volontaria |
| `rinascita` | strain, keep:[mutazioni] | solo se `G.over`; vedi `view.rebirth` |

## Cose che l'interfaccia deve gestire
1. **Svolta aperta** (`camp.pend`): il fronte è fermo, ordini/poteri/tattica/ritirata rifiutati. Mostra `pend.text`, le opzioni con `h` (conseguenza visibile), `hidden` (solo con il perk Orologio di carne), costo e `ok`; dopo la scelta mostra `msg`.
2. **Sconfitta totale** (`view.head(G).over` non nullo): tutto è rifiutato tranne `rinascita`. Usa `view.rebirth(G)`; `pending` è vuoto.
3. **Assedio del nido** (`head.siege`): decisione `nido` in `pending`, anche a più turni (dopo la risposta può riapparire con lo stesso id e testo nuovo). Aspetta il giocatore, ma le nubi non partono.
4. `null` nelle viste = «lo sciame non lo sa»: garrison, fort, morale, site, race.doc/soc/weak/chr, research.p... Mostra un vuoto, non 0. `region.exact:false` con garrison non nulla = stima arrotondata a 5.
5. `regions[].orders[ordine]` = `true` oppure la frase che spiega perché no. Per `semina` valida solo «da qui»; scegli `to` e riprova con `can`.
6. La fine di una campagna la rimuove da `view.camps`: chiudi la vista all'evento `campagna_fine`.
7. `flesh`, `inf` cambiano a ogni passo: interpola fra due letture usando `next` e `pace`.
8. `trap:true` (solo con Occhi a grappolo) e le voci di log `kind:'indizio'` sono gli unici segnali delle ritirate finte.

## Viste ed esempi reali (array accorciati: "…N" = N elementi in tutto)

### `view.head(G)`
`con`: `cap` = tetto attuale (max − carico). `signature` = l’arma con cui uccidi più spesso: i mondi lontani si preparano. `degen.malus` = frazione di efficacia persa. `hunger.hoursLeft` null = bilancio positivo.
```json
{"res":{"bio":{"n":"Biomassa","v":11.286,"rate":151.8,"gross":402,"cap":4014,"full":false},"acq":{"n":"Acqua","v":909.161,"rate":134.4,"gross":134.4,"cap":1381,"full":false},"min":{"n":"Minerali","v":935.222,"rate":88.6,"gross":88.6,"cap":1107,"full":false},"gen":{"n":"Genoma","v":79.044,"rate":11.8,"gross":11.8,"cap":409,"full":false},"rad":{"n":"Radiazioni","v":12.457,"rate":1.2,"gross":1.2,"cap":111,"full":false},"con":{"n":"Connessione","v":31.161,"rate":136.7,"cap":65,"max":84,"load":19,"low":false}},"hunger":{"total":250.3,"parts":{"unita":217.8,"slot":9.5,"ospiti":1.2,"campagne":21.8},"hoursLeft":null,"starving":false},"strain":0,"strainName":"Divoratore","run":1,"portata":41,"range":23,"camps":{"used":3,"max":3},"planets":6,"degen":{"v":0,"n":"Stabile","malus":0},"fama":3.5,"signature":{"type":"carne","n":"Lacerazione","share":0.51,"text":"I mondi lontani cominciano a riconoscerti."},"coalition":null,"siege":false,"over":null,"pending":0,"t":1767277440000}
```

### `view.map(G, {g} | {x0,y0,x1,y1} | {})`
`know` 0 ignoto (solo posizione), 1 visto, 2 sondato, 3 infiltrato/tuo. `owner`: mio razza rivale nessuno. `host`: nido vivo morto selvaggio. `camp:{id,ctrl,alert,pend}`. `current` = angolo della corrente (radianti). `level`: debole / alla portata / pari / superiore / schiacciante.
```json
{"galaxies":[{"id":0,"x":0,"y":0,"r":44,"n":"La Culla","d":"Mondi giovani, stelle vicine. Nessuno ti ha mai visto.","eff":"Nessuna regola particolare.","rules":["culla"],"reached":true}],"sectors":[{"id":"0.0","g":0,"s":0,"x":14.7,"y":30.5,"r":8,"n":"La Deriva Fredda","L":0,"apex":false,"organ":{"id":"nervo","n":"Nervo","used":false},"mine":5,"total":5,"current":6.72,"planets":[{"id":"0.0.0","sid":"0.0","x":19.49,"y":33.92,"know":3,"name":"Grembo","biome":"umido","L":0,"level":"alla portata","wild":true,"apex":false,"nest":true,"owner":"mio","host":"nido","digested":true,"race":null,"camp":null,"spores":[],"threat":null,"unrest":null,"reach":false,"seed":575169,"n":5},"…5"]},"…8"],"currents":[],"coalition":[],"nest":"0.0.0","range":23,"spores":[{"id":70,"kind":"campione","from":"0.0.3","to":"0.1.0","x0":12.2,"y0":28.07,"x1":3.24,"y1":18.67,"t0":1767277440000,"t1":1767282348961,"p":0,"rotta":"corrente","mass":0,"name":"Amisheel"}]}
```

### `view.spores(G)`
kind: campagna rinforzo sonda campione colonia.
```json
[{"id":70,"kind":"campione","from":"0.0.3","to":"0.1.0","x0":12.2,"y0":28.07,"x1":3.24,"y1":18.67,"t0":1767277440000,"t1":1767282348961,"p":0,"rotta":"corrente","mass":0,"name":"Amisheel"}]
```

### `view.planet(G, id)`
`opens` = parti del corpo che questo mondo permette di aprire. `defences` 0-3. `estimate` durata [min,max] ms. `garrison` [min,max]. `cells` = infezione dormiente già presente. `weakened` = fino a quando le guarnigioni sono più deboli. `actions` = azioni principali sensate.
```json
{"id":"0.1.0","sid":"0.1","x":3.24,"y":18.67,"know":2,"name":"Amisheel","biome":"abissale","L":1,"level":"pari","wild":false,"apex":false,"nest":false,"owner":"razza","host":null,"digested":false,"race":{"id":"0.1","seed":18312,"plan":"fluttuante","planName":"Fluttuanti","planDesc":"Sacche di gas sospese. Zanne e falci li mancano, l’acido e il fuoco…","name":"Marorisseem","art":"i ","di":"dei ","apex":false,"rival":false,"nemesis":false,"lore":"Tengono le luci accese anche dove non vive più nessuno.","soc":{"id":"esuli","n":"Colonia di esuli","d":"Hanno già perso un mondo. Partono presto."},"doc":{"id":"decapita","n":"Caccia al cuore","d":"Squadre scelte cercano la regione dove sei più denso.","hint":"Non ammassarti. Fortifica la regione più grande, o tienila addormen…"},"weak":{"id":"sangue","n":"Sangue debole","d":"Contro un tipo di attacco non hanno difese naturali."},"weakType":"spore","chr":{"id":"crudeli","n":"Spietati","d":"Bruciano le proprie città infette senza aspettare ordini."},"perk":{"id":"voce_multipla","n":"Voce multipla","d":"Un ordine simultaneo in più, di un tipo solo.","mine":2},"antibodies":{"carne":0.3,"acido":0.06,"spore":0.16,"rad":0,"psi":0.01},"grudge":2.5,"grudgeWord":"Ti odiano","wins":1,"losses":2,"coalition":false,"body":null},"camp":null,"spores":["campione"],"threat":null,"unrest":null,"reach":true,"seed":682174,"n":6,"sector":"La Ferita Cieca","galaxy":"La Culla","cond":[{"id":"luce","n":"Luce","v":0.01},"…5"],"opens":["pelle","…2"],"dist":13,"inRange":true,"from":"0.0.3","travel":{"corrente":{"ms":108961,"loss":0.23},"cometa":{"ms":196129,"loss":0.26},"diretta":{"ms":42570,"loss":0.29}},"species":[{"id":0,"kind":"flora","n":"Muffa delle cisterne","rar":1,"mut":"muffa","mutName":"Muffa","known":true,"taken":true,"extinct":false},"…4"],"tries":1,"cells":0,"weakened":null,"hidden":false,"regions":[{"id":0,"name":"Hyoth","lat":-0.327,"lon":-1.263,"cap":true,"pop":22.1,"near":[5,"…2"],"site":"capitale"},"…6"],"garrison":[107,"…2"],"defences":{"armatura":2,"fuoco":1,"gas":0,"quarantena":0,"schermi":1},"pace":8000,"estimate":[1380000,"…2"],"actions":["lancia"]}
```

### `view.planet(G, id).own`
solo se tuo.
```json
{"since":1767226151520,"host":"vivo","integ":0.88,"lv":2,"xp":0.07,"unrest":0,"prod":{"bio":17.8,"acq":14.4,"min":5,"gen":2.8,"rad":0},"guard":{},"defence":{"base":7.2,"ospiti":6.8,"presidio":0,"tot":14}}
```

### `view.launch(G, {planet,foci,force,tactic,powers,rotta})`
anteprima; `odds` stimata sui bot (tarata: 0,5 vuol dire circa metà); `sure:false` = dati incompleti. Chiamala a ogni cambio.
```json
{"ok":false,"err":"La connessione regge 3 campagne insieme.","cost":null,"mass":8.2,"portata":41,"loss":0.23,"time":108961,"odds":0.1,"oddsWord":"quasi impossibile","sure":true,"notes":["Muro di carne funziona bene contro «Caccia al cuore».","…4"],"atk":{"carne":0.65,"acido":0.13,"spore":0.07,"rad":0,"psi":0.09},"main":"carne","hp":2.06,"stealth":0.12,"infection":0.56,"upkeep":4,"pace":8000,"duration":[1380000,"…2"]}
```

### `view.camps(G)`
`free` = ordini ancora disponibili, `trend` -1/0/1, `idle` = nessun ordine.
```json
[{"id":31,"planet":"0.1.1","name":"Sorovia","race":"Muraren","phase":2,"phaseName":"Crollo","ctrl":0.9,"alert":97,"mass":57.4,"pend":false,"pendGrave":false,"free":3,"idle":false,"trend":1,"step":791,"next":1767277449800,"pace":9800},"…3"]
```

### `view.camp(G, id)`
Regione = forma di SPEC + `site siteName exact know sw(massa tua) purge trap dead taken cut effects orders orderAuto orderT stateName`. `tactic.match` = vantaggio (+/-) contro la dottrina, null se ignota. `enemy.effect[tipo]` = resa attuale di ogni tuo attacco (1 = piena). `hist` = [controllo%, allarme, massa, guarnigioni] ogni 10 passi. `body` = corpi delle caste sul campo (da passare a creatures). `log.kind`: foci nostro nemico intento indizio potere svolta fase info. `advice` = suggerimento breve o null.
```json
{"id":31,"planet":"0.1.1","name":"Sorovia","seed":5844,"biome":"desertico","n":6,"L":1.18,"race":{"id":"0.2","seed":40790,"plan":"strisciante","planName":"Striscianti","planDesc":"Corpo molle e segmentato: rigenera, ma l’infezione lo attraversa tu…","name":"Muraren","art":"i ","di":"dei ","apex":false,"rival":false,"nemesis":false,"lore":"Chiamano la loro stella con il nome di una malattia.","soc":{"id":"mente","n":"Democrazia mentale","d":"Ciò che sa uno lo sanno tutti. Anche la paura."},"doc":{"id":"orbita","n":"Bombardamento dall’orbita","d":"Colpiscono dove la carne è più estesa, senza guardare chi c’è sotto.","hint":"Mille tagli, Silenzio: non offrire un bersaglio solo. Prendi lo spa…"},"weak":null,"weakType":null,"chr":null,"perk":{"id":"carne_prestata","n":"Carne prestata","d":"Negli assalti muoiono prima gli infetti del luogo.","mine":0},"antibodies":{"carne":0,"acido":0,"spore":0,"rad":0,"psi":0},"grudge":0,"grudgeWord":"Non ti conoscono","wins":0,"losses":0,"coalition":false,"body":null},"day":198,"step":791,"pace":9800,"next":1767277449800,"t0":1767229215082,"phase":{"id":2,"n":"Crollo","d":"Il pianeta cede. Chi non ha più niente da perdere fa le cose peggiori."},"ctrl":0.9,"alert":97,"alertWord":"Guerra totale","regions":[{"id":0,"name":"Tiruna","lat":-0.68,"lon":-1.322,"cap":true,"site":"capitale","siteName":"Capitale","near":[4,"…2"],"pop":9.78,"popMax":16.7,"inf":0.187,"flesh":0.904,"mil":5,"milF":5,"garrison":1.2,"garMax":61.6,"exact":true,"fort":0.1,"morale":0.01,"order":null,"orderAuto":false,"orderT":0,"fight":0.13,"origin":{"lat":-0.589,"lon":-1.415},"state":"presa","stateName":"Presa","know":1,"sw":2.1,"purge":false,"trap":false,"dead":85,"taken":true,"cut":[],"effects":[],"orders":{"infiltra":"È già tua.","assalta":true,"assedia":true,"divora":true,"dormi":true,"fortifica":true,"semina":"Serve più massa per lanciare spore da qui.","sobilla":"Serve infezione almeno al 35%."}},"…6"],"foci":[{"region":5,"lat":0.938,"lon":1.598,"who":"una bambina che raccoglieva insetti","day":0},"…2"],"mass":{"now":57.4,"sent":88.5,"lost":161.7,"killed":274.9},"force":{"assalto":42,"corazza":17,"infiltra":30,"supporto":8},"body":{"assalto":{"v":{"testa":1,"dorso":0,"arti":1,"pelle":1,"ventre":0},"testa":"fauci","dorso":"","arti":"falci","pelle":"chitina","ventre":"sacca"},"corazza":{"v":{"testa":0,"dorso":0,"arti":0,"pelle":1,"ventre":0},"testa":"","dorso":"","arti":"","pelle":"chitina","ventre":""},"infiltra":{"v":{"testa":1,"dorso":0,"arti":0,"pelle":0,"ventre":0},"testa":"fauci","dorso":"","arti":"","pelle":"","ventre":""},"supporto":{"v":{"testa":0 …
```

### `view.swarm(G)`
`slots[].size` 0 chiuso, 1..3; una mutazione vuole `size >= rar`. `next` = prossimo ampliamento (`held` nome del pianeta che lo permette o null, `need` che cosa serve).
```json
{"castes":[{"id":"assalto","n":"Falciatori","d":"Il corpo dell’assalto. Tanti, affamati, spendibili.","locked":false,"mass":1,"home":0,"away":97,"guard":0,"cost":{"bio":17.6,"acq":2.2},"work":13636,"body":{"v":{"testa":1,"dorso":0,"arti":1,"pelle":1,"ventre":0},"testa":"fauci","dorso":"","arti":"falci","pelle":"chitina","ventre":"sacca"},"syn":[{"id":"sega_acida","n":"Taglio che scioglie","d":"La ferita non si chiude e la piastra si apre."}],"stats":{"atk":{"carne":1.8,"acido":0.53,"spore":0,"rad":0,"psi":0},"hp":1.31,"inf":0.04,"ste":0,"gro":0,"mov":0,"hold":0.12,"ter":0,"siege":0,"har":0.5,"up":0.45,"ct":{"armatura":0.62,"fuoco":0.32,"gas":0,"quarantena":0,"schermi":0}},"slots":[{"part":"testa","n":"Testa","size":1,"mut":"fauci","mutName":"Fauci","variant":1,"flaw":null,"next":{"type":"allarga","cost":{"bio":415,"acq":184,"min":69,"gen":55},"held":"Halovorran","need":"un pianeta con luce almeno 60%","ok":false},"options":[{"mut":"fauci","n":"Fauci","fits":true,"cost":{"gen":8,"bio":47}},"…3"]},"…5"]},"…7"],"queue":[{"i":0,"caste":"assalto","n":6,"total":6,"p":0,"ms":81818},"…2"],"mass":{"home":8.2,"total":143.3},"portata":41,"womb":264}
```

### `view.genome(G)`
mutazioni sconosciute: `{id,part,n:"Sconosciuta",rar,found:false,hint}`. `adapt` 0..1 verso l’adattamento. `perks[].inHybrid` = già contenuto in un ibrido attivo.
```json
{"muts":[{"id":"fauci","part":"testa","n":"Fauci","rar":1,"orig":"Presa a un predatore che spezza la preda prima di averla vista tutta.","eff":"Più lacerazione, e più carne ricavata da ogni morto.","tags":["carne","…2"],"found":true,"isNew":false,"variant":1,"variantName":"Fauci a sega","vars":[{"n":"Fauci a sega","d":"I denti scorrono come una catena e aprono le piastre."},"…2"],"adapt":1,"flaw":null,"worn":["assalto","…3"],"syn":[{"id":"mattatoio","n":"Mattatoio","with":"stomaco","d":"Il morto passa dal dente allo stomaco senza toccare terra."}]},"…40"],"perks":[{"id":"sangue_immemore","n":"Sangue senza memoria","d":"Cambiare tattica confonde i loro laboratori.","lv":2,"lvText":"Di metà.","levels":["Il progresso dell’antidoto scende di un quarto (una volta ogni 60 p…","…3"],"on":true,"inHybrid":null,"hint":null},"…2"],"perkMax":3,"perkOn":["sangue_immemore","…2"],"perkWait":null,"hybrids":[],"hybridsTotal":16,"powers":[{"id":"fame","n":"Fame nera","d":"Per 20 passi la massa di una regione colpisce quasi il doppio. Poi …","con":8,"cd":60,"tgt":"regione","where":"massa"},"…5"],"powersTotal":22,"distill":{"ok":true,"err":null,"cost":{"gen":30}},"irradiate":{"ok":false,"err":"Mancano 28 radiazioni, 59 biomassa.","cost":{"rad":40,"bio":70}}}
```

### `view.hosts(G)`
`placa`/`coltiva` = risultato di can.
```json
[{"planet":"0.0.1","name":"Halovorran","race":{"id":"0.0","seed":88351,"plan":"bipede","name":"Iinetua"},"host":"vivo","digested":true,"integ":0.88,"lv":2,"unrest":0,"mood":"Docili","perk":{"id":"sangue_immemore","n":"Sangue senza memoria"},"prod":{"bio":17.8,"acq":14.4,"min":5,"gen":2.8,"rad":0},"consume":0,"placa":{"ok":false,"err":"Sono già docili.","cost":null},"coltiva":{"ok":true,"err":null,"cost":{"gen":44}}},"…3"]
```

### `view.goals(G)`
`next` = la cosa da fare adesso (riga in cima allo schermo), `go` = dove portare il giocatore: view in `planet camp swarm genome map pending rebirth`.
```json
{"next":{"text":"Fondi due perk.","go":{"view":"genome"}},"main":{"id":"ibrido","n":"Fondi due perk","d":"Certi perk si riconoscono. Prova a unirli: se non funziona, resta c…","go":{"view":"genome"},"rew":{"gen":12}},"side":[{"id":"apicale","n":"Trova chi comanda","d":"In fondo alla galassia, i Ndelora studiano il tuo corpo. Arriva con…","go":{"view":"map","sector":"0.7"},"rew":{"con":20}},"…2"],"done":11,"total":14}
```

### `view.instincts(G)`

```json
[{"id":"svolte","val":"chiedi","n":"Svolte minori","d":"Le svolte gravi aspettano sempre te.","def":"chiedi","opts":{"chiedi":"Chiedi sempre","cauto":"Scegli da solo, prudente","feroce":"Scegli da solo, feroce"}},"…5"]
```

### Altre viste
- `view.pending(G)`: array ordinato per urgenza. `kind:'decisione'` `{id,type,urg,since,n,text,planet,sector,opts:[{i,t,h,cost,ok,err,mut,power,organ}]}` → `decidi`. `kind:'svolta'` = `{id (campagna), camp, key, n, text, region, region2, grave, upkeep, opts:[{i,t,h,hidden,cost,ok,err}], planet, planetName}` → `svolta`. `kind:'minaccia'` `{id, planet, eta, n}` → apri `view.threats`.
- `view.threats(G)`: `{id,type,n,d,planet,name,race,eta,t0,strength,defence,odds,oddsWord,resp,def,opts:[{id,n,ok,h}]}`. type: riconquista purga razzia rivolta.
- `view.races(G)`: come `planet.race`. `body` = corpo degli sciami rivali nati da una scissione (disegnali con creatures), altrimenti null.
- `view.organs(G)`, `view.stats(G)`, `view.log(G)` (recenti prima), `view.rebirth(G)` `{by,keep,muts,strains}` o null.
- `Core.race(G,rid)`, `Core.planet(G,id)`, `Core.sector(G,g,s)`, `Core.galaxy(G,g)`: dati grezzi senza nebbia, solo per il disegno.

## Core.DATA
`res{n,d} attacks defences matrix(attacco→difesa→quota tolta) castes{n,d,mass,atk,hp,cost,up,work,lock?,uniq?} strains{n,d,rule,atk,st,muts,powers} parts{n,cond,d,need,cost} conds muts{part,n,rar,src,orig,eff,tags,st,where{k,b,p},fx,var{1:{n,d,st},2},cost} syn{n,a:[mut,mut],d,st} flaws{n,d,st} perks{n,d,lv:[3 testi],val} hybrids{n,a,b,d} powers{n,d,con,cd,tgt,where} orders{n,d,icon} tactics{n,d,mul,vs,...} rotte sites phases states doctrines{n,d,hint} societies weaknesses characters plans galaxies{n,d,eff} organs{n,d,eff} instincts{n,d,def,opts} threats events{n,grave,opts} galaxyEvents`

# SECONDA ONDATA — forme nuove (valgono da subito; i dettagli in `Core.DATA`)
**Inizio.** `newGame` non possiede nulla: `G.prologo={step:'caduta'|'campo'|'fatto', tries}`; `view.head(G).prologo` = `{step, planet:'0.0.1', tries, regions:[...]}` o null quando è finito. Con `step:'caduta'` l'unica azione è `{type:'cadi', region}` → nasce subito una campagna con `prologo:true` (in `view.camp`), massa 1. Se l'organismo muore: evento `prologo` e di nuovo `step:'caduta'`. Vinta: il pianeta diventa il nido (`G.nest`). Dopo la sconfitta totale: `rinascita`, poi `cadi`.
**Sblocchi.** `view.unlocks(G)` → `[{id,n,d,at,new}]` in ordine di sblocco (solo quelli aperti); `D.unlocks[id]={n,d}` per tutti; evento `sblocco {unlock:id}`; azione `visto {id}` (o `{id:'*'}`). `view.has(G,id)` → bool. Un'azione non ancora sbloccata: `can` → `{ok:false, err, locked:id}`.
**Cura.** `view.camp().enemy.cure={p:0..1,stage:0..4,stageName,rate(per ora),text,next}`; azione `deriva {camp}`. `race.cure` 0..1 nelle schede razza.
**Luoghi.** `view.places(G,planet)` e `view.camp().places`, `view.planet().places`: `{id:"0.0.1/2",kind,n,d,lat,lon,region,regionName,state,enemy:bool,captured:bool,game,boss,ready,effect,can}`. Azioni `esplora {place}`; `gioco {place}` → risposta `{game:{kind,seed,level,place,token}}`; `gioco_esito {token,win,score}` → `{msg,reward:{kind,n,text}}`. `caccia_nido {place}` = caccia alla bestia su un pianeta già tuo (apre una decisione).
**Bestie.** `view.beasts(G)` → `[beast]` + `where`, `kindName`, `mass`, `canField:{ok,err}`; `view.camp().boss` = `{beast, region, state:'quieto'|'provocato'|'caccia'|'vinto', phase:1..3}` o null; `view.camp().beasts=[{id,kind,name,hp,region,trait}]`. Ordine `caccia` (in `regions[].orders`, solo dove sta la bestia). `lancia`/`rinforza` accettano `beasts:[id]`.
**Madre.** `view.mother(G)` → `{level,name,d,fed,need,p,awake,deployed:{camp,region,until}|null,times,ready:epoch|null,can}`; azioni `nutri {res,n}`, `scatena {camp,region}`, `richiama_madre {camp}`. `view.camp().mother={region,until}|null`.
**Coesistenza.** terza opzione della decisione `ospiti`; `{type:'ospiti',planet,mode:'coesistenza'}` (anche dopo) e `mode:'consuma'` (rompere il patto si paga). `host:'coesistenza'` in mappa, scheda e `view.hosts`.
**Strutture.** `view.structures(G,planet)` → `{slots,used,built:[{kind,n,d,done:bool,t0,t1}],options:[{kind,n,d,cost,time,ok,err}]}`; azioni `costruisci {planet,kind}`, `demolisci {planet,kind}`. Testi in `D.structures`, `D.enemyStructures`, `D.places`, `D.beasts`.
**Ordini automatici.** `regions[].orderAuto:true` = dato dall'istinto; un ordine del giocatore lo sostituisce da solo (l'attenzione conta solo quelli a mano). Gli ordini su regioni già tue si chiudono da soli. Sul primo mondo `auto` parte da `'fermo'`, poi vale l'istinto `fronte`.
**Campagna senza carne.** `forecast.word==='Restano solo gli infetti'`: poco dopo, se non si rimedia, la campagna finisce.
**Strutture nemiche.** `regions[].structure` = id (`arca cannone fabbrica cupola torre argine santuario cantiere`) finché è attiva; in `camp.places` con `enemy:true`, `effect` = che cosa si ottiene prendendola intatta (infezione oltre il 28%, assedio, o mura quasi a zero).
**Eventi.** svolte e decisioni usano le stesse forme di prima. `pending[].rare:true` = meraviglia/orrore (una volta sola: merita una presentazione grande); `expires` = scade da solo. `view.head(G).segni=[{id,n,d}]` = piccole regole permanenti vinte agli enigmi. Eventi nuovi: `sblocco {unlock}`, `prologo`, campi extra `cure`, `beast`, `madre`, `struct`, `rare`.
**Enigmi.** `kind` è preso da `Object.keys(Games.list)` se `Games` è caricato (carica games.js PRIMA della prima partita: stesso luogo, stesso gioco), altrimenti `vene sequenza innesto`. Il gioco si paga e si chiude al momento di `gioco`: se il giocatore esce, manda `gioco_esito` con `win:false`.
**Obiettivi.** `go.view` può valere anche `mother`.
**Altro.** decisioni: `opts[].part/slotNeeded/fits/why` per le mutazioni; `pending[].expires` (epoch) per gli eventi a tempo; `head.res.*`; `swarm.portataHint`; `stats.campagne[].cause:[frasi]` e `.hist`; `mass.peak`; `launch.oddsWord` femminile, `oddsWordM` maschile; `genome.perks[].full`.

# TERZA ONDATA — infetti, nidi, tunnel, drago, fauna (prevale su ciò che sta sopra dove differisce)
### Idea
Gli INFETTI di una città sono la popolazione del giocatore: ognuno fa un solo lavoro.
- LIBERI: contagiano, crescono da soli. - IN RIVOLTA (comando neurale): logorano la guarnigione, da fuori sembrano disordini umani. - PORTATORI: raccolgono biomassa e la portano ai nidi.
- SACRIFICATI: pulsante; infetti -> biomassa subito, non tornano.
BIOMASSA: la valuta di tutto. In guerra è LOCALE al pianeta. NIDI (spawner) nelle città: costano biomassa (ognuno più del precedente), mangiano biomassa portata dai portatori, partoriscono l'unità scelta. Senza cibo si addormentano. I mostri sul pianeta nascono SOLO dai nidi (tranne spora iniziale, rinforzi, bestie, Madre).
SCIAME = l'esercito sul campo (nei testi mai «massa»). OSPITI = solo il popolo di un pianeta già conquistato, cioè gli infetti sopravvissuti. Gli ospiti si riproducono, e vivono / lavorano (biomassa al nido) / combattono (reggimenti per altre guerre) / si sacrificano.
DRAGO PARASSITA: nasce su un pianeta tuo, costa tantissima biomassa, vola su altri pianeti portando SPORE o CARNE.
Ogni unità e ogni truppa nemica ha punti vita propri, mai mostrati in cifre.

### Unità (caste; ids in Core.CASTES)
assalto "Falciatori" (sciame economico) · corazza "Portatori di guscio" (TANK: assorbono i colpi) · infiltra "Sussurranti" (silenziosi, infettano) · supporto "Nutrici" (curano) · volatore "Membrane" (VOLANO: scavalcano le mura, temono la contraerea) · sputatore "Sputatori" (DANNO AD AREA: più nemici ammassati, più fanno; fragili) · colosso "Colossi" (sfondano mura) · regina, leviatano (solo dal nido madre, non dai nidi di città)
Chiave extra nei conteggi: `ospiti` = reggimento di ospiti.
Truppe nemiche `Core.DATA.troops`: fanti · contraerea · blindati · artiglieria (danno ad area) · medici. Ogni voce {n,d,hp,atk,vs:{casta:moltiplicatore}}; le caste hanno `vs:{truppa:moltiplicatore}`, `flies`, `area`, `tank`, `role` (frase breve).

### view.camp(G,id): campi nuovi
bio (biomassa locale) · bioRate (per ora, può essere negativa) · will:'nascondi'|'cresci'|'guerra' · spawn:[{id,n,role,d,cost(bio per unità),time(ms),ok,err,flies,area,tank}]
regions[i]: people:{pop,inf,free,revolt,porters (milioni), jobs:{r,p} (0..1), manual:bool, grow (milioni/ora)} · nests:[{i,unit,n,p:0..1,fed:0..1,state:'attivo'|'fame'|'ferito',hp:0..1,eats(bio/ora),next:epoch|null}] · nestCost(numero bio) · nestCan:{ok,err} · sac10 (biomassa che dà sacrificare il 10%) · units:{casta:numero} · foes:{truppa:numero}|null (non si sa)
dragon:{region,until,id,carico}|null
D.wills[id]={n,d,r,p}
Azioni: lavori{camp,region,r,p} · lavori_auto{camp,region} · volonta{camp,will} · sacrifica{camp,region,q:0..1} · nido{camp,region,unit} · nido_unita{camp,region,i,unit} · nido_chiudi{camp,region,i}
### Ospiti
view.hosts(G)[k] in più: people:{n,max,grow} (milioni, per ora) · jobs:{v,l,c} (0..1, somma 1) · regiment:{mass,max,flies,trait} · sac10. Azioni: ospiti_lavori{planet,l,c} · ospiti_sacrifica{planet,q}
view.regiments(G) -> [{planet,name,race,mass,flies,trait,ok,err}] ; `lancia` e `rinforza` accettano reg:[planetId] (massimo 2)
### Drago
view.dragons(G) -> {list:[{id,name,planet,state:'uovo'|'pronto'|'volo'|'campo'|'ferito',p:0..1,fed,need,hp:0..1,to,eta,ready,carico}], cost(bio), can:{ok,err}, planets:[id], targets(nulla: usa can)}
Azioni: drago_uovo{planet} · drago_nutri{id,n} · drago_vola{id,to,carico:'spore'|'carne'}
### Primo pianeta guidato
view.passi(G) -> null oppure [{id,t(titolo),d(che cosa fare),done,now:bool,p:0..1,go:{region?,what:'infetti'|'nido'|'sacrifica'|'citta'|'ordine'}}]
Sblocchi nuovi: lavori, sacrifica, nidi, unita, rivolta, volonta, ospiti_lavori, reggimenti, drago (più quelli di prima).
### Spiegazioni
PAROLE[id]={n,d,es}: infetti liberi rivolta portatori sacrificio biomassa nido sciame ospiti guarnigione allarme carne genoma connessione cura morale mura drago ...
Spiega.tattica(id) .ordine(id) .potere(id) .unita(id) .truppa(id) .volonta(id) -> {n,frase,righe:[{t,s:1|-1|0}],quando,costo} con NUMERI letti da Core.DATA (mai scritti a mano dove esiste il dato), frasi concrete: "Danni subiti -38%", "Contro Trincea +22%".
### Disegni
`creatures.js` caste (anche volatore, sputatore) · `beasts.js` nidi (`drawSpawner`), drago (`drawDragon`), strutture planetarie · `fauna.js` animali, piante, strutture di città, berserk (`drawFauna`, `drawFlora`, `drawCityB`, `drawBerserk`, miniature `…Thumb`): un Buf per specie o struttura, perché impostano `_pal`.

### Biomassa per pianeta e tunnel di carne
Ogni pianeta tuo ha la SUA biomassa (deposito locale). Quella del nido è la biomassa "generale" di sempre (G.res.bio): serve per covata, innesti, Madre. La produzione degli altri mondi resta lì finché qualcosa non la porta via:
- TUNNEL DI CARNE fra due pianeti vicini: un intestino vivo nello spazio che pompa una PICCOLA quantità di biomassa all'ora, in un verso. Può arrivare al nido, a un altro mondo tuo o a un pianeta in guerra (nutre la biomassa locale della campagna). Si allarga fino a 3 livelli, si inverte, si taglia. Se un capo cade, il tunnel muore.
- il DRAGO con CARNE porta tanto in una volta, dal deposito del mondo in cui sta.
Usi del deposito locale: strutture su quel pianeta, uova e cibo del drago nato lì, tunnel in uscita.
view.stock: in view.hosts(G)[k] e in view.planet(G,id).own: `stock:{bio,cap,rate}` (rate netto per ora, tunnel compresi). 
view.tunnels(G) -> {list:[{id,from,to,fromName,toName,lv,rate(portata/ora),flow(vera/ora),done,t0,t1,war:bool,up:{ok,err,cost}}],max,used}; per sapere se e quanto: can(G,{type:'tunnel',from,to}) -> {ok,err,cost:{bio..},time}. targets: view.tunnelTargets(G,from) -> [{planet,name,war,ok,err,cost,rate}]
Azioni: tunnel{from,to} · tunnel_allarga{id} · tunnel_inverti{id} · tunnel_taglia{id}
Galassia: il tunnel si vede come un cordone di carne che pulsa fra i due pianeti, con grumi che scorrono nel verso del flusso.
### Regole automatiche ("se... allora...")
view.rules(G) -> {max,list:[{id,on,scope:'ospiti'|'guerra',where:'*'|planetId,whereName,when:{k,v},then:{k,v,unit},text(frase italiana completa),n(volte scattata),last(epoch|null)}],
 when:{ospiti:[{k,n,u(unità di misura),min,max,step,def}],guerra:[...]}, then:{ospiti:[{k,n,u,min,max,step,def}],guerra:[...]}}
when ospiti: pop (milioni) · perc (% del massimo) · rivolta (%) · deposito (biomassa). then ospiti: sacrifica (milioni) · sacrifica_perc (%) · placa · lavorano (% che lavora) 
when guerra: infetti (milioni in una città) · infetti_perc (%) · biomassa · allarme. then guerra: sacrifica (milioni) · sacrifica_perc (%) · nido (unit) · volonta (v = 'nascondi'|'cresci'|'guerra')
Azioni: regola{rule:{scope,where,when:{k,v},then:{k,v,unit}}} · regola_cambia{id,rule} · regola_on{id,on} · regola_togli{id}
Esempio: "se gli ospiti di X arrivano a 8 milioni, sacrificane 2". Sblocchi: tunnel, regole.

### Fauna del pianeta = unità (nascono dai nidi)
Ogni pianeta ha 2 specie di fauna e 2 di flora (planet.species: {id,mut,n,kind,rar}; il nome è legato alla mutazione: fauci = Squartatore di palude, ali = Manta dei venti, guscio = Testuggine di lava...: vedi D.muts[mut].src). Ogni specie vive nel territorio di una città (habitat). Quando quella città ha almeno il 20% di infetti (o è tua) la specie è PRESA e ogni nido del pianeta può partorirla: animali veri di quel mondo, infettati. Restano sul pianeta (non viaggiano).
Chiavi unità (in D.castes ma NON in Core.CASTES, quindi niente innesti): f_branco (predatori in branco, veloci) · f_ali (volano) · f_mole (bestioni che sfondano, tank) · f_guscio (corazzati) · f_veleno (danno ad area, acido/veleno) · f_scavo (scavano: ignorano mura e contraerea). `D.faunaOf[mut]` -> chiave.
view.camp: spawn[] contiene anche la fauna del pianeta con `fauna:true, mut, species, habitat, ok/err` ; camp.wild:[{id,mut,n,kind:'fauna'|'flora',unit|effect,region,taken:bool}].
### Strutture di città (in guerra): fino a 3 per città, oltre ai nidi
D.cityB[id]={n,d,fx(frase con numeri)}: ventre (portatori portano di più) · torre (spore: contagia le città vicine) · ghiandola (acido: rode guarnigione e mura) · spine (difesa: perdi meno sciame, rallenta le purghe) · voce (morale giù, rivolta più forte) · velo (allarme di questa città dimezzato) · placenta_c (nidi qui più veloci e si riparano) · nervo (un ordine simultaneo in più, uno solo per pianeta) · occhi (vedi truppe nemiche qui e nelle città vicine) · flora (giardino infetto: SOLO nella città habitat di una specie di flora presa; effetto secondo la specie, D.floraFx[effetto]={n,d}; D.floraOf[mut] -> effetto: presa|nutre|velo|spora|radici|morde)
regions[i].builds:[{i,kind,n,done,p:0..1,hp,mut?,effect?,species?}] · regions[i].buildOpts:[{kind,n,d,fx,cost(bio),time(ms),ok,err,mut?,species?,effect?}]
Azioni: costruisci_citta{camp,region,kind} · demolisci_citta{camp,region,i}. Sblocco: costruzioni.
### Strutture planetarie aggiunte (D.structures, come le altre): vivaio (flora), allevamento (fauna), silo (deposito), caserma_o (reggimenti), peristalsi (tunnel più capienti), nido_drago (drago).
### Infettati berserk
Azione berserk{camp,region,q:0..1,to?:region vicina}: una quota di infetti si trasforma leggermente (ancora umani: vene nere, arti allungati, schiena incurvata, vestiti strappati) e attacca direttamente la città (o quella vicina `to`). Deboli, tanti, muoiono in fretta e si consumano da soli in circa 25 passi; l'allarme sale. Chiave unità `berserk` in units. regions[i].berserk:{ok,err,per10:{n (corpi),force}}. Sblocco: berserk.
### Perk e mutazioni
Valgono SOLO per le truppe generate (caste nate da nidi o covata). NON per ospiti in combattimento, berserk e (le mutazioni) fauna. Va detto chiaramente in Spiega e nelle schede.

# Aggiungere contenuti senza rompere i salvataggi
**Regola unica**: ciò che è già raggiungibile non cambia mai. Ogni galassia ricorda in `G.gz[g]` la versione del generatore con cui è nata (fissata quando diventa visibile: quella in corso e la successiva). Le liste usate dal generatore sono in `GL[1]` e `GL[2]` in cima alla sezione GENERAZIONE: **congelate**, anche nell'ordine. `node core.test.js` controlla le impronte e fallisce se le tocchi. La v2 (partite nuove) offre circa 23 mutazioni nella prima galassia, 32 nella seconda, tutte dalla terza (`avail`), e meno poteri (`powAllowed`). Non cambiare nemmeno `geo.js` né le formule dentro `galaxy/sector/planet/race/geography`: se serve, ramifica su `genOf(G,g)`.

| Che cosa | Come |
|---|---|
| **Mutazione** | aggiungi la voce in `D.muts` (stessi campi). Subito ottenibile con `irradia`, bottino dei rivali, comete. Per farla vivere sui pianeti: `GL[3]` = copia di `GL[2]` con `muts` allungata, e `GEN=3`: comparirà nelle galassie non ancora viste. Serve il disegno in `creatures.js`. Mai togliere un id: se proprio serve, `migrate` lo scarta. |
| **Sinergia, difetto, tattica, ordine istantaneo, obiettivo** | aggiungi la voce in `D.syn`, `D.flaws`, `D.tactics` (con `vs` per dottrina), `GOALS`. Nessun effetto sul generatore. |
| **Svolta** | voce in `EV`: `{n, w, grave?, once?, max?, ist:[prudente,feroce], c:(c,G)=>ctx JSON o null, t:(c,x)=>testo, o:[{t,h,x,k?,f}]}`. Effetti con `U.*`; ritardati con `c.delay.push({at,fx})` e una funzione in `DELAY`. Efficace subito, anche nelle campagne in corso. Togliere una svolta è sicuro (`migrate` sblocca il fronte). |
| **Evento di galassia** | voce in `GEV`: `{n,w,c:G=>contesto o null,t:(G,p)=>testo (p.x = contesto),o:[{t,h,k?,f(G,p,ev)}],ex?:ore prima di scadere,q?:riga di diario alla scadenza,rare?:1}`; effetti ritardati con `later(G,ore,fx,dati)` e una funzione in `DELG`. Il test prova da solo ogni opzione. |
| **Bestia, struttura, luogo, segno** | `D.beasts`+`BT` (regola in `waveStep`/`beastFlags`), `D.structures` (regola con `stAt/stAny/stNear`), `D.places`+`EXP`, `D.segni`. Le bestie dei mondi già visti usano le prime 10 voci. |
| **Sblocco (tutorial)** | `D.unlocks`, l'ordine in `PSEQ` (primo mondo) e `GSEQ` (dopo), l'azione bloccata in `LOCK`. |
| **Unità di fauna** | `D.faunaOf[mut]` (chiave `f_…`) o `D.floraOf[mut]`, disegno in `fauna.js`. |
| **Struttura di città** | `D.cityB` + `hasB(g,id)` dove serve, disegno in `fauna.js` e posto in `city.js`. |
| **Evento** della terza ondata | `EV3`, `GEV3`, `EVF` (fauna): stessa forma di `EV` e `GEV`. |
| **Potere** | voce in `D.powers` + ramo in `usePower` + ramo in `reflexTarget`. Si ottiene con Distilla. |
| **Perk / ibrido** | voce in `D.perks` + dove il motore legge `PK/PV(G,id)`; ibridi in `D.hybrids` e `HY(G,id)`. Per darlo a una razza: lista `perks` di `GL[3]`. |
| **Dottrina, società, debolezza, carattere, piano** | voce in `D.*` + lista in `GL[3]` (altrimenti nessuna razza la usa). |
| **Nuova galassia speciale** | `D.galaxies[id]`, il suo effetto con `hasRule(G,g,id)`, e l'id in fondo a `rules` di `GL[3]`. Le prime 8 galassie usano i primi 8 id in ordine; oltre, due regole a caso. |
| **Campi nuovi nel salvataggio** | mettili in `newGame`: `migrate` li aggiunge da solo ai vecchi. Per cambi di significato alza `VERSION` e gestisci `G.v` in `migrate`. Le partite con `v<2` (prima di infetti e nidi) si scartano: l’interfaccia le mette da parte e riparte. |

Dopo ogni modifica: `node core.test.js`, poi `node tools/bots.js full 8 6 smart` (atteso 75-85% di vittorie) e `node tools/bots.js novice 60` (prologo vinto alla prima caduta 75-100%, 13-28 minuti).
Costanti di difficoltà: `K` (combattimento), `F(L)` (forza per livello), `mercy` (dolcezza dei primi mondi), `PACE` (durata). Cambiarle non rompe i salvataggi.
