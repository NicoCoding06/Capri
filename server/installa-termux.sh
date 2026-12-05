#!/data/data/com.termux/files/usr/bin/bash
# Capri sul tablet Android (Termux): installa o aggiorna tutto con un solo comando.
#   curl -fsSL https://nicocoding06.github.io/Capri/server/installa-termux.sh -o ~/capri-installa.sh && bash ~/capri-installa.sh
# Si può rilanciare quando vuoi: aggiorna Capri senza toccare i tuoi dati (che stanno in ~/capri-dati).
set -u
say() { printf '\n\033[1;32m◉ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m⚠ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✗ %s\033[0m\n' "$*"; exit 1; }
DIR="$HOME/capri"
DATI="$HOME/capri-dati"
TAR="https://codeload.github.com/NicoCoding06/Capri/tar.gz/refs/heads/main"
PORTA=8080
TTY=/dev/tty

[ -n "${PREFIX:-}" ] && case "$PREFIX" in *com.termux*) ;; *) die "Questo script va eseguito dentro Termux sul tablet." ;; esac

say "1/7 Installo i programmi che servono (qualche minuto la prima volta)"
yes | pkg update >/dev/null 2>&1 || true
pkg install -y nodejs-lts python curl tar proot >/dev/null 2>&1 || pkg install -y nodejs python curl tar proot || die "Installazione dei programmi non riuscita: controlla la connessione e riprova."
node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)' || die "Serve Node 18 o più recente."
echo "  Strumenti per «Scarica musica» (yt-dlp e ffmpeg)…"
pkg install -y termux-api >/dev/null 2>&1 || true
pkg install -y chromaprint >/dev/null 2>&1 || true  # fpcalc: riconosce i brani dal suono (AcoustID); se manca si usa il nome del file
pkg install -y llama-cpp >/dev/null 2>&1 || true   # IA locale facoltativa (il modello si scarica solo se lo attivi da Capri)  # batteria nella pagina di stato (serve anche l'app Termux:API)
pkg install -y ffmpeg >/dev/null 2>&1 || warn "ffmpeg non installato: «Scarica musica» non potrà convertire le canzoni"
# yt-dlp va tenuto aggiornato (YouTube cambia spesso): ad ogni «capri aggiorna» prende l'ultima versione
pip install -U --quiet yt-dlp >/dev/null 2>&1 || pip install -U --quiet --break-system-packages yt-dlp >/dev/null 2>&1 || pkg install -y yt-dlp >/dev/null 2>&1 || warn "yt-dlp non installato: «Scarica musica» non funzionerà"

say "2/7 Permesso per leggere la musica"
if [ ! -d "$HOME/storage/shared" ]; then
  termux-setup-storage
  echo "  Se Android chiede il permesso per i file, tocca Consenti."
  for i in $(seq 1 60); do [ -d "$HOME/storage/shared" ] && break; sleep 1; done
fi
[ -d "$HOME/storage/shared" ] || warn "Senza il permesso per i file la musica non si vede (puoi darlo dopo con: termux-setup-storage)"

say "3/7 Scarico l'ultima versione di Capri"
tmp="$(mktemp -d)"
curl -fsSL "$TAR" | tar xz -C "$tmp" || die "Download non riuscito: controlla la connessione e riprova."
src="$(ls -d "$tmp"/*/ | head -1)"
[ -f "$src/server/capri-server.mjs" ] || die "Il pacchetto scaricato non è completo."
rm -rf "$DIR.old"; [ -d "$DIR" ] && mv "$DIR" "$DIR.old"
mv "$src" "$DIR" && rm -rf "$tmp" "$DIR.old"
date "+%d/%m/%Y %H:%M" > "$DIR/server/versione.txt"
mkdir -p "$DATI" && chmod 700 "$DATI"

say "4/7 Spengo il vecchio collegamento della musica (Cloudflare)"
pkill -f 'capri-musica.py' 2>/dev/null || true
pkill -x cloudflared 2>/dev/null || true
rm -f "$HOME/.termux/boot/capri-musica.sh"

say "5/7 Rete privata Tailscale (gratis): solo i tuoi dispositivi vedranno Capri"
if ! command -v tailscale >/dev/null 2>&1; then
  # Tailscale adattato a Termux (codice libero, https://github.com/bropines/tailscale-termux-cli): funziona senza root su Android 11+
  curl -fsSL https://raw.githubusercontent.com/bropines/tailscale-termux-cli/main/remote-install.sh | bash || true
  hash -r
fi
if ! command -v tailscale >/dev/null 2>&1; then
  warn "Provo con la versione ufficiale di Tailscale"
  arch="$(uname -m)"; case "$arch" in aarch64|arm64) a=arm64 ;; armv7*|armv8l|arm) a=arm ;; x86_64) a=amd64 ;; *) a=386 ;; esac
  f="$(curl -fsSL 'https://pkgs.tailscale.com/stable/?mode=json' | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);process.stdout.write((j.Tarballs||{})['$a']||'')})")"
  [ -n "$f" ] || die "Non trovo Tailscale per questo tablet."
  mkdir -p "$HOME/.tailscale" && curl -fsSL "https://pkgs.tailscale.com/stable/$f" | tar xz -C "$HOME/.tailscale" --strip-components=1 || die "Download di Tailscale non riuscito."
  cat > "$PREFIX/bin/tailscaled-capri" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
# Android non ha /etc/resolv.conf: proot gli presta quello di Termux
exec proot -b "\$PREFIX/etc/resolv.conf:/etc/resolv.conf" "$HOME/.tailscale/tailscaled" --tun=userspace-networking --statedir="$HOME/.tailscale/stato" --socket="$HOME/.tailscale/tailscaled.sock" "\$@"
EOF
  cat > "$PREFIX/bin/tailscale" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
if [ ! -S "$HOME/.tailscale/tailscaled.sock" ] || ! "$HOME/.tailscale/tailscale" --socket="$HOME/.tailscale/tailscaled.sock" status >/dev/null 2>&1; then
  nohup tailscaled-capri >> "$HOME/.tailscale/log.txt" 2>&1 &
  sleep 4
fi
exec proot -b "\$PREFIX/etc/resolv.conf:/etc/resolv.conf" "$HOME/.tailscale/tailscale" --socket="$HOME/.tailscale/tailscaled.sock" "\$@"
EOF
  chmod 755 "$PREFIX/bin/tailscaled-capri" "$PREFIX/bin/tailscale"; hash -r
fi
command -v tailscale >/dev/null 2>&1 || die "Tailscale non si è installato."
# avvio il motore di Tailscale (appena installato, il servizio partirebbe solo riaprendo Termux)
ts_up() { tailscale status >/dev/null 2>&1 && return 0; out="$(tailscale status 2>&1)"; case "$out" in *"Logged out"*|*"NeedsLogin"*|*"log in"*) return 0 ;; esac; return 1; }
if ! ts_up; then
  if command -v tailscaled-start >/dev/null 2>&1; then tailscaled-start >/dev/null 2>&1 || true
  elif command -v tailscale-cli >/dev/null 2>&1; then tailscale-cli version >/dev/null 2>&1 || true
  elif command -v tailscaled-capri >/dev/null 2>&1; then nohup tailscaled-capri >> "$HOME/.tailscale/log.txt" 2>&1 &
  fi
  for i in $(seq 1 30); do ts_up && break; sleep 1; done
fi
ts_up || { tailscaled-log 2>/dev/null | tail -n 15; die "Il motore di Tailscale non parte. Chiudi Termux (anche dalle app recenti), riaprilo e rilancia:  bash ~/capri-installa.sh"; }
if ! tailscale status >/dev/null 2>&1; then
  echo
  echo "  Ora accedi a Tailscale con lo STESSO account che usi nell'app Tailscale."
  echo "  Apri il link che compare qui sotto, entra e conferma. Poi torna qui."
  echo "  (Nella tua rete comparirà un nuovo dispositivo «capri»: è il server di Capri, è normale.)"
  echo
  tailscale up --hostname=capri || die "Accesso a Tailscale non riuscito: rilancia lo script."
fi
DNS="$(tailscale status --json 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{process.stdout.write(String(JSON.parse(s).Self.DNSName||'').replace(/\.$/,''))}catch(e){}})")"
[ -n "$DNS" ] || die "Tailscale è acceso ma non trovo il nome del tablet: in Tailscale → DNS attiva MagicDNS e rilancia."
URL="https://$DNS"
echo "  Indirizzo privato di Capri: $URL"
echo
echo "  Attivo l'indirizzo con lucchetto (HTTPS). Se compare un link, aprilo e tocca «Enable», poi torna qui."
tailscale serve --bg "$PORTA" </dev/tty || tailscale serve --bg --https=443 "http://127.0.0.1:$PORTA" </dev/tty || warn "HTTPS non attivato: in Tailscale → DNS attiva «HTTPS Certificates», poi rilancia lo script."

# accesso da remoto (per riavviare Capri dal telefono): SSH raggiungibile solo dai tuoi dispositivi su Tailscale
pkg install -y openssh >/dev/null 2>&1 || warn "OpenSSH non installato: l'accesso da remoto non sarà disponibile."
if command -v sshd >/dev/null 2>&1; then
  cfg="$PREFIX/etc/ssh/sshd_config"
  grep -q '^ListenAddress 127.0.0.1' "$cfg" 2>/dev/null || { sed -i '/^ListenAddress/d' "$cfg" 2>/dev/null; echo 'ListenAddress 127.0.0.1' >> "$cfg"; }  # niente porta aperta sul Wi-Fi di casa
  grep -q '^PasswordAuthentication yes' "$cfg" 2>/dev/null || { sed -i '/^PasswordAuthentication/d' "$cfg" 2>/dev/null; echo 'PasswordAuthentication yes' >> "$cfg"; }
  if [ ! -s "$HOME/.termux_authinfo" ]; then
    echo
    echo "  Accesso da remoto: scegli una password (servirà solo per entrare nel tablet dal telefono, via Tailscale)."
    passwd </dev/tty || warn "Password non impostata: la imposti dopo con  capri remoto"
  fi
  pkill -x sshd 2>/dev/null; sshd 2>/dev/null || true
  tailscale serve --bg --tcp=2222 tcp://127.0.0.1:8022 >/dev/null 2>&1 </dev/tty || tailscale serve --bg --tcp 2222 tcp://127.0.0.1:8022 >/dev/null 2>&1 </dev/tty || warn "Inoltro SSH su Tailscale non attivato: riprova con  capri aggiorna"
fi

say "6/7 I tuoi dati"
if node "$DIR/server/capri-server.mjs" --dati "$DATI" --ha-dati; then
  echo "  Dati già presenti in $DATI: li lascio così."
  node "$DIR/server/capri-server.mjs" --dati "$DATI" --indirizzo "$URL" --imposta || true
else
  echo "  Copio tutto da Supabase: ticket, spese, note, diario, fogli, wishlist, musica, allegati."
  echo "  Usa la stessa email e password con cui entri in Capri (resteranno le stesse)."
  pkill -f 'server/capri-server.mjs' 2>/dev/null; sleep 1
  node "$DIR/server/capri-server.mjs" --dati "$DATI" --indirizzo "$URL" --importa --sovrascrivi <"$TTY" || die "Copia dei dati non riuscita: rilancia lo script (i dati su Supabase non sono stati toccati)."
fi

say "7/7 Avvio automatico (anche dopo un riavvio del tablet)"
# l'app Capri Guardiano può riavviare Capri solo se Termux accetta comandi da altre app (permesso «Esegui comandi in Termux»)
mkdir -p "$HOME/.termux"; tp="$HOME/.termux/termux.properties"
grep -q '^allow-external-apps *= *true' "$tp" 2>/dev/null || { sed -i '/^#* *allow-external-apps/d' "$tp" 2>/dev/null; echo 'allow-external-apps = true' >> "$tp"; termux-reload-settings 2>/dev/null || true; }
mkdir -p "$HOME/.termux/boot"
cat > "$HOME/.termux/boot/capri.sh" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
if command -v tailscaled-start >/dev/null 2>&1; then tailscale status >/dev/null 2>&1 || tailscaled-start >/dev/null 2>&1
elif command -v tailscale-cli >/dev/null 2>&1; then tailscale-cli status >/dev/null 2>&1
else tailscale status >/dev/null 2>&1; fi
pkill -f 'server/capri-server.mjs' 2>/dev/null
pkill -f 'capri-guardia.sh' 2>/dev/null
command -v sshd >/dev/null 2>&1 && { pgrep -x sshd >/dev/null 2>&1 || sshd 2>/dev/null; }
[ -f "$DATI/ovunque" ] && { tailscale funnel status 2>/dev/null | grep -q 'Funnel on' || tailscale funnel --bg $PORTA >/dev/null 2>&1; }
cd "$DIR" && nohup sh -c 'while true; do
  [ -f "$DATI/server.log" ] && [ \$(wc -c < "$DATI/server.log") -gt 5000000 ] && mv "$DATI/server.log" "$DATI/server.log.1"
  node server/capri-server.mjs --dati "$DATI" >> "$DATI/server.log" 2>&1
  sleep 5
done' >/dev/null 2>&1 &
nohup sh "$HOME/.termux/capri-guardia.sh" >/dev/null 2>&1 &
EOF
# sorveglianza: ogni 2 minuti controlla Tailscale e il server e li rimette in piedi se si sono fermati
cat > "$HOME/.termux/capri-guardia.sh" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
sleep 90; ko=0
while true; do
  termux-wake-lock 2>/dev/null
  if ! tailscale status >/dev/null 2>&1; then
    echo "\$(date '+%d/%m %H:%M') Tailscale fermo: lo riavvio" >> "$DATI/guardia.log"
    if command -v tailscaled-start >/dev/null 2>&1; then tailscaled-start >/dev/null 2>&1; else tailscale status >/dev/null 2>&1; fi
  fi
  command -v sshd >/dev/null 2>&1 && { pgrep -x sshd >/dev/null 2>&1 || { echo "\$(date '+%d/%m %H:%M') Accesso remoto fermo: lo riavvio" >> "$DATI/guardia.log"; sshd 2>/dev/null; }; }
  if [ -f "$DATI/ovunque" ] && tailscale status >/dev/null 2>&1 && ! tailscale funnel status 2>/dev/null | grep -q 'Funnel on'; then
    echo "\$(date '+%d/%m %H:%M') Indirizzo unico spento: lo riaccendo" >> "$DATI/guardia.log"; tailscale funnel --bg $PORTA >/dev/null 2>&1
  fi
  if curl -fsS -m 10 http://127.0.0.1:8080/config.js >/dev/null 2>&1; then ko=0; else ko=\$((ko+1)); fi
  if [ \$ko -ge 2 ]; then echo "\$(date '+%d/%m %H:%M') Server bloccato: lo riavvio" >> "$DATI/guardia.log"; pkill -f server/capri-server.mjs; ko=0; fi
  sleep 120
done
EOF
chmod 755 "$HOME/.termux/capri-guardia.sh"
chmod 755 "$HOME/.termux/boot/capri.sh"
cat > "$PREFIX/bin/capri.nuovo" <<EOF
#!/data/data/com.termux/files/usr/bin/sh
case "\${1:-}" in
  aggiorna) curl -fsSL https://nicocoding06.github.io/Capri/server/installa-termux.sh -o "$HOME/capri-installa.sh" && exec bash "$HOME/capri-installa.sh" ;;
  riavvia) sh "$HOME/.termux/boot/capri.sh"; echo "Capri riavviato." ;;
  log) tail -n 60 "$DATI/server.log" ;;
  ovunque) if [ "\${2:-}" = off ]; then rm -f "$DATI/ovunque"; tailscale funnel --https=443 off >/dev/null 2>&1; tailscale serve --bg $PORTA >/dev/null 2>&1; echo "Indirizzo unico spento: da fuori casa di nuovo solo con Tailscale."; exit 0; fi
    echo "Indirizzo unico: $URL funziona a casa, fuori e con Tailscale, sempre uguale."
    echo "Da internet (senza Tailscale e fuori da casa) servono password E codice a 6 cifre: attiva la verifica in due passaggi dal menu ⋯ → Sicurezza."
    pf="$HOME/.capri-pubblico.pid"; [ -f "\$pf" ] && kill "\$(cat "\$pf")" 2>/dev/null; rm -f "\$pf"
    tailscale funnel --bg $PORTA || { echo "Non riuscito: se compare un link, aprilo, abilita Funnel e rilancia  capri ovunque"; exit 1; }
    touch "$DATI/ovunque"; echo "Fatto. Resta acceso anche dopo i riavvii (spegni con:  capri ovunque off)." ;;
  pubblico) [ -f "$DATI/ovunque" ] && { echo "L'indirizzo unico è già acceso (capri ovunque): Capri si apre da ovunque con la verifica in due passaggi."; exit 0; }
    pf="$HOME/.capri-pubblico.pid"; [ -f "\$pf" ] && kill "\$(cat "\$pf")" 2>/dev/null; rm -f "\$pf"
    if [ "\${2:-}" = off ]; then tailscale funnel --https=443 off >/dev/null 2>&1; tailscale serve --bg $PORTA >/dev/null 2>&1; echo "Capri non è più raggiungibile da internet (solo dai tuoi dispositivi con Tailscale)."; exit 0; fi
    ore="\${2:-2}"; case "\$ore" in *[!0-9]*|'') ore=2 ;; esac
    tailscale funnel --bg $PORTA || { echo "Non riuscito: se compare un link, aprilo, abilita Funnel e riprova."; exit 1; }
    nohup sh -c "sleep \$((ore*3600)); tailscale funnel --https=443 off; tailscale serve --bg $PORTA" >/dev/null 2>&1 &
    echo \$! > "\$pf"
    echo "Capri ora si apre da QUALSIASI computer, anche senza Tailscale: $URL"; echo "Si richiude da solo tra \$ore ore. Per chiuderlo prima:  capri pubblico off" ;;
  remoto) [ "\${2:-}" = password ] && { passwd; exit; }; pgrep -x sshd >/dev/null 2>&1 || sshd 2>/dev/null; echo "Accesso da remoto (solo con Tailscale acceso sul telefono o sul PC):"; echo "  indirizzo: $DNS   porta: 2222   utente: capri (va bene qualsiasi nome)"; echo "  da PC:     ssh -p 2222 capri@$DNS"; echo "  da iPhone: app Termius → nuovo host con questi dati"; echo "  poi scrivi:  capri stato   oppure   capri riavvia"; echo "  cambia password:  capri remoto password" ;;
  ripristina) pkill -f 'server/capri-server.mjs'; node "$DIR/server/capri-server.mjs" --dati "$DATI" --ripristina \${2:-} </dev/tty; sh "$HOME/.termux/boot/capri.sh" ;;
  batteria) DATI="$DATI" sh "$DIR/server/capri-batteria.sh" ;;
  diagnosi) echo "── Capri: diagnosi ──"
    pid=\$(pgrep -f 'server/capri-server.mjs' | head -1)
    if curl -fsS -m 5 http://127.0.0.1:8080/config.js >/dev/null 2>&1; then echo "Server: ✓ acceso da \$(ps -o etime= -p "\$pid" 2>/dev/null | tr -d ' ')"; else echo "Server: ✗ SPENTO (scrivi: capri riavvia)"; fi
    tailscale status >/dev/null 2>&1 && echo "Tailscale: ✓ acceso" || echo "Tailscale: ✗ spento"
    [ -f "$DATI/ovunque" ] && { tailscale funnel status 2>/dev/null | grep -q 'Funnel on' && echo "Indirizzo unico: ✓ acceso" || echo "Indirizzo unico: ✗ dovrebbe essere acceso (lo riaccende il guardiano)"; }
    pgrep -f capri-guardia.sh >/dev/null 2>&1 && echo "Guardia in Termux: ✓" || echo "Guardia in Termux: ✗ (scrivi: capri riavvia)"
    grep -q '^allow-external-apps *= *true' "$HOME/.termux/termux.properties" 2>/dev/null && echo "Permesso per Capri Guardiano: ✓" || echo "Permesso per Capri Guardiano: ✗ (scrivi: capri aggiorna)"
    echo "Tablet acceso da: \$(awk '{d=int(\$1/86400);h=int((\$1%86400)/3600);m=int((\$1%3600)/60);printf "%d g %d h %d min", d,h,m}' /proc/uptime 2>/dev/null)"
    node -e "try{const d=require('$DATI/capri.json').meta;const f=t=>new Date(t).toLocaleString('it-IT');const g=d.guardianoVisto;console.log('Capri Guardiano (app): '+(g&&Date.now()-g<5*60e3?'✓ attivo':'✗ non risponde'+(g?' dal '+f(g):' (non installato?)')));const w=d.downs||[];console.log(w.length?'Spento di recente:':'Mai spento da quando registro.');for(const x of w.slice(0,8))console.log('  '+f(x.da)+' per '+x.min+' min · '+x.causa);for(const e of (d.guardiano||[]).slice(0,5))console.log('  Guardiano '+f(e.at)+': '+e.t)}catch(e){}"
    echo "Ultimi interventi della guardia:"; tail -n 6 "$DATI/guardia.log" 2>/dev/null | sed 's/^/  /'
    echo "Ultimi errori del server:"; grep -a '⚠' "$DATI/server.log" 2>/dev/null | tail -n 5 | sed 's/^/  /'
    echo; echo "Se Capri si spegne da solo (\"Termux o Capri fermati\"), controlla sul tablet:"
    [ -f "$DATI/.batteria" ] && echo "  1. Impostazioni della batteria sistemate il \$(cat "$DATI/.batteria"): se servisse, rifallo con  capri batteria" || echo "  1. Scrivi  capri batteria  (Termux senza restrizioni, mai in sospensione, processi figlio liberi)"
    echo "  2. Installa Capri Guardiano: https://github.com/NicoCoding06/Capri/releases/download/guardiano/capri-guardiano.apk" ;;
  stato) curl -fsS http://127.0.0.1:8080/config.js >/dev/null 2>&1 && echo "Server: acceso" || echo "Server: SPENTO (prova: capri riavvia)"; tailscale status >/dev/null 2>&1 && echo "Tailscale: acceso" || echo "Tailscale: SPENTO"; tail -n 5 "$DATI/guardia.log" 2>/dev/null ;;
  importa) pkill -f 'server/capri-server.mjs'; node "$DIR/server/capri-server.mjs" --dati "$DATI" --importa </dev/tty; sh "$HOME/.termux/boot/capri.sh" ;;
  pulisci) node "$DIR/server/capri-server.mjs" --dati "$DATI" --pulisci </dev/tty ;;
  password) pkill -f 'server/capri-server.mjs'; node "$DIR/server/capri-server.mjs" --dati "$DATI" --password; sh "$HOME/.termux/boot/capri.sh" ;;
  *) if [ -f "$DATI/ovunque" ]; then echo "Capri (casa e fuori, indirizzo unico): $URL"; else echo "Capri fuori casa (Tailscale): $URL"; fi; c=\$(curl -fsS http://127.0.0.1:8080/config.js >/dev/null 2>&1 && node -e "try{const d=require('$DATI/capri.json');process.stdout.write(d.meta.lan||'')}catch(e){}"); [ -n "\$c" ] && echo "Capri a casa, senza VPN: \$c"; echo "  capri aggiorna   scarica l'ultima versione"; echo "  capri riavvia    riavvia il server"; echo "  capri log        ultime righe del registro"; echo "  capri password   cambia la password"; echo "  capri pulisci    cancella i dati rimasti su Supabase (solo se sono tutti qui)"; echo "  capri stato      server e Tailscale accesi?"; echo "  capri diagnosi   perché si è spento? (spegnimenti, guardiano, errori, consigli)"; echo "  capri batteria   impedisce ad Android di fermare Termux (batteria, sospensione, processi figlio)"; echo "  capri remoto     come entrare nel tablet dal telefono per riavviare Capri"; echo "  capri ovunque    un solo indirizzo per casa e fuori, sempre acceso (capri ovunque off lo spegne)"; echo "  capri pubblico [ore]  apre Capri da internet solo per qualche ora"; echo "  capri ripristina rimette i dati da una copia di sicurezza" ;;
esac
EOF
chmod 755 "$PREFIX/bin/capri.nuovo" && mv -f "$PREFIX/bin/capri.nuovo" "$PREFIX/bin/capri"  # sostituzione in un colpo: non disturba un «capri» già in esecuzione
sh "$HOME/.termux/boot/capri.sh"
sleep 5
if curl -fsS "http://127.0.0.1:$PORTA/config.js" >/dev/null 2>&1; then
  printf '\n\033[1;32m✓ Capri è acceso sul tablet.\033[0m\n\n'
  echo "  Fuori casa (con Tailscale acceso): $URL"
  sleep 3; CASA="$(node -e "try{process.stdout.write(require('$DATI/capri.json').meta.lan||'')}catch(e){}")"
  [ -n "$CASA" ] && echo "  A casa, senza VPN (stessa rete Wi-Fi del tablet): $CASA"
  echo "  Comandi utili: scrivi  capri  in Termux."
  echo "  Per l'avvio automatico dopo un riavvio serve l'app Termux:Boot (F-Droid), aperta almeno una volta."
  # una volta sola (al primo aggiornamento che la contiene): sistemo batteria e processi in background
  if [ ! -f "$DATI/.batteria" ] && [ -e "$TTY" ]; then
    DATI="$DATI" sh "$DIR/server/capri-batteria.sh" <"$TTY" || true
    [ -f "$DATI/.batteria" ] || date '+%d/%m/%Y %H:%M (non completato)' > "$DATI/.batteria"
  fi
else
  warn "Il server non risponde ancora. Guarda il registro con:  capri log"
fi
