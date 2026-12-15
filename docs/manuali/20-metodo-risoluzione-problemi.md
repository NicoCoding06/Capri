---
data: 2026-12-15
tag: troubleshooting, metodo, procedure
---

# 20 · Metodo per risolvere i problemi e casi pratici

## Il metodo in 6 passi

```pila
1 · Capire il sintomo | Cosa non va, da quando, per chi, cosa è cambiato. Chiedi un esempio preciso !blu
2 · Riprodurre | Vedilo con i tuoi occhi: un problema che non vedi non lo puoi verificare risolto !viola
3 · Restringere | Funziona da un altro PC? Da un'altra rete? Con un altro cavo? Dividi il problema a metà !giallo
4 · Ipotesi e prova | Una modifica alla volta, partendo dalla più probabile e meno invasiva !arancio
5 · Verificare | Il sintomo è sparito per davvero? Anche per il cliente? !verde
6 · Documentare | Cosa era, come l'hai risolto: la prossima volta ci metti 2 minuti !grigio
```

> [!consiglio]
> La domanda più utile di tutte: ==«cosa è cambiato?»==. Un aggiornamento, un nuovo router, un trasloco, un temporale, un cambio di operatore. Quasi ogni guasto improvviso ha una causa recente.

## Dal basso verso l'alto

Segui i livelli del capitolo 02: non ha senso controllare il DNS se il cavo è staccato.

```schema
{1 · Fisico|LED, cavo, corrente} --> [2 · Collegamento|porta switch, Wi-Fi] --> [3 · Rete|IP, gateway, ping] --> [4 · Trasporto|porta aperta?] --> [7 · Applicazione|credenziali, servizio, DNS]
```

## Caso 1 · «Internet non va»

1. È ==solo questo PC== o tutti? Se tutti → router o linea. Se uno → il PC.
2. `ipconfig`: hai un indirizzo? Se `169.254.x.x` → niente DHCP (cavo, Wi-Fi, router).
3. `ping` al gateway (es. `ping 192.168.1.1`): se non risponde → problema in LAN.
4. `ping 8.8.8.8`: se non risponde → la linea internet è giù (LED del router, operatore).
5. `ping google.it`: se 8.8.8.8 risponde e google no → ==DNS==.
6. Se tutto risponde ma il browser no → proxy, antivirus, VPN aziendale, browser.

## Caso 2 · «La telecamera è offline»

```schema
{📼 NVR|«canale offline»} --la vedo dalla LAN?--> [ping all'IP della telecamera]
v no
[Controlla PoE: LED della porta switch, budget, cavo oltre 100 m?] --> [IP cambiato? cerca con SADP / ConfigTool / IP scanner]
v sì, risponde
[Password cambiata? ONVIF spento? Firmware aggiornato?] --> [Rimetti credenziali e protocollo corretti sull'NVR]
```

> [!esempio]
> Telecamera che va offline solo di notte: spesso è il ==PoE==. Gli infrarossi notturni aumentano il consumo, lo switch supera il budget e spegne una porta. Verifica nel pannello dello switch il consumo per porta.

## Caso 3 · «La centrale non comunica» (mancata supervisione)

1. Altri eventi recenti del cliente? Mancanza 230 V e batteria bassa insieme → probabile blackout lungo.
2. Il percorso di riserva (4G) comunica? Se sì, è caduta solo la linea fissa del cliente.
3. Puoi raggiungere il router del cliente o la sua app? Il cliente vede internet?
4. Sul comunicatore: indirizzo e porta del ricevitore, account, livello del segnale 4G, ora corretta.
5. Se tutto tace e non ci sono spiegazioni → procedura del cliente: potrebbe essere un sabotaggio.

## Caso 4 · «L'app del cliente non vede le telecamere da fuori»

1. Dalla LAN del cliente l'NVR si vede? Se no, prima sistema la LAN.
2. Il P2P/cloud nel menu dell'NVR risulta «online»? Se no: gateway e DNS dell'NVR, ora corretta.
3. Si usa il port forwarding? Allora controlla IP WAN del router: se è `100.64-127.x.x` o diverso da «whatismyip», sei in ==CGNAT==.
4. Telefono del cliente: app aggiornata, account giusto, sta usando dati mobili o un Wi-Fi che blocca?

## Caso 5 · «È tutto lento»

- Misura: speed test da cavo, non da Wi-Fi. Confronta con il contratto.
- `ping -t` verso il gateway: se anche in LAN la latenza sale o perde pacchetti, il problema è interno (Wi-Fi saturo, cavo, switch).
- Gestione attività → Prestazioni / Monitoraggio risorse: chi sta usando la banda (backup, aggiornamenti, cloud che sincronizza)?
- Telecamere che inviano il main stream verso l'esterno possono saturare l'upload.

## Raccogliere le informazioni giuste

Prima di chiamare un fornitore o passare il problema a un collega, annota:

```pila
Chi e dove | Cliente, sito, dispositivo, IP, modello, versione firmware !blu
Quando | Da quando, a che ore, sempre o a intermittenza !viola
Cosa | Messaggio di errore esatto (foto o screenshot), codici evento !rosso
Già provato | Cosa hai già controllato e con che risultato !verde
```

> [!consiglio]
> Un ==riavvio== risolve spesso il sintomo ma cancella le prove. Se puoi, prima fotografa lo stato (LED, schermate, registri), poi riavvia.
