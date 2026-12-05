#!/data/data/com.termux/files/usr/bin/sh
# Capri · «capri batteria»: impedisce ad Android di fermare Termux (e quindi Capri).
# Fa da solo, con i permessi del «debug wireless» (adb sul tablet stesso):
#   1. Termux, Termux:Boot, Termux:API e Capri Guardiano → batteria «Senza restrizioni» (fuori dall'ottimizzazione e libere in background)
#   2. le stesse app sempre «attive» (mai messe in sospensione dal sistema)
#   3. «Disattiva restrizioni processi figlio» (Android 12+: altrimenti chiude node, tailscale, sshd…)
# L'unica cosa che Samsung non lascia fare da comando è la lista «App mai in sospensione»: lo script la apre e ti dice cosa toccare.
# Alla fine spegne di nuovo il debug wireless.

DATI="${DATI:-$HOME/capri-dati}"
TTY=${CAPRI_TTY:-/dev/tty}
APPS="com.termux com.termux.boot com.termux.api it.capri.guardiano"
ok() { printf '\033[1;32m  ✓ %s\033[0m\n' "$*"; }
ko() { printf '\033[1;33m  ! %s\033[0m\n' "$*"; }
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
ask() { printf '%s' "$1" >&2; read -r ans <"$TTY" || ans=""; }
apri() { am start "$@" >/dev/null 2>&1 || true; }

# Versione veloce (predefinita): niente debug wireless, solo due schermate di Android da confermare con un tocco.
if [ "${1:-}" != "completo" ]; then
  say "Capri · batteria (versione veloce, 2 tocchi)"
  termux-wake-lock 2>/dev/null || true
  echo "  1) Si apre la richiesta «Consenti a Termux di funzionare sempre in background?»: tocca  Consenti."
  apri -a android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS -d package:com.termux
  sleep 4
  if pm path com.samsung.android.lool >/dev/null 2>&1 || [ -n "$(getprop ro.product.manufacturer 2>/dev/null | grep -i samsung)" ]; then
    echo "  2) Si apre la lista Samsung «App mai in sospensione»: tocca  +  e scegli Termux (e Capri Guardiano, se c'è)."
    apri -a com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY -p com.samsung.android.lool --ei activity_type 2
  fi
  mkdir -p "$DATI"; date '+%d/%m/%Y %H:%M (veloce)' > "$DATI/.batteria"
  say "Fatto. Se vuoi anche i «processi figlio» liberi (serve il debug wireless):  capri batteria completo"
  exit 0
fi

say "Capri · batteria e processi in background"
echo "  Servono 2 minuti e qualche tocco. Così Android non chiude più Termux, nemmeno di notte."

# 0. adb (il «telecomando» ufficiale di Android) dentro Termux
if ! command -v adb >/dev/null 2>&1; then
  echo "  Installo gli strumenti Android (adb)…"
  pkg install -y android-tools >/dev/null 2>&1 || { ko "Installazione di adb non riuscita: controlla la connessione e rilancia  capri batteria"; exit 1; }
fi
adb start-server >/dev/null 2>&1

dev() { adb devices 2>/dev/null | awk 'NR>1 && $2=="device" {print $1; exit}'; }
porta() { adb mdns services 2>/dev/null | grep "$1" | grep -o ':[0-9]\{4,5\}' | head -1 | tr -d ':'; }

if [ -z "$(dev)" ]; then
  say "1/3 Attiva il debug wireless (una volta sola)"
  echo "  a) Se in Impostazioni non vedi «Opzioni sviluppatore»: Impostazioni → Info sul tablet → Informazioni software"
  echo "     → tocca 7 volte «Numero build»."
  echo "  b) Metti Termux e Impostazioni affiancati (schermo diviso), così vedi il codice mentre lo scrivi qui."
  echo "  c) Opzioni sviluppatore → «Debug wireless» → acceso → tocca la scritta «Debug wireless»"
  echo "     → «Associa dispositivo con codice di associazione»."
  ask "  Premi Invio per aprire le Opzioni sviluppatore… "
  apri -a android.settings.APPLICATION_DEVELOPMENT_SETTINGS
  ask "  Quando vedi il codice di 6 cifre, premi Invio… "
  pp=""; i=0; while [ -z "$pp" ] && [ $i -lt 10 ]; do pp=$(porta _adb-tls-pairing); [ -z "$pp" ] && sleep 1; i=$((i+1)); done
  if [ -z "$pp" ]; then ask "  Scrivi la PORTA mostrata sotto il codice (le cifre dopo i due punti, es. 37123): "; pp="$ans"; fi
  ask "  Scrivi il codice di 6 cifre: "; code=$(echo "$ans" | tr -dc '0-9')
  if adb pair "127.0.0.1:$pp" "$code" 2>&1 | grep -qi 'success'; then ok "Associato"; else ko "Associazione non riuscita: rilancia  capri batteria  con un codice nuovo"; exit 1; fi
  cp=""; i=0; while [ -z "$cp" ] && [ $i -lt 15 ]; do cp=$(porta _adb-tls-connect); [ -z "$cp" ] && sleep 1; i=$((i+1)); done
  if [ -z "$cp" ]; then ask "  Nella pagina «Debug wireless» c'è «Indirizzo IP e porta»: scrivi la PORTA (dopo i due punti): "; cp="$ans"; fi
  adb connect "127.0.0.1:$cp" >/dev/null 2>&1; sleep 1
fi
D=$(dev)
[ -n "$D" ] || { ko "Non riesco a collegarmi al debug wireless. Controlla che sia acceso e rilancia  capri batteria"; exit 1; }
sh_() { adb -s "$D" shell "$@" 2>/dev/null; }

say "2/3 Applico le impostazioni"
sdk=$(sh_ getprop ro.build.version.sdk | tr -dc '0-9'); sdk=${sdk:-0}
for p in $APPS; do
  sh_ pm path "$p" | grep -q package: || continue
  sh_ dumpsys deviceidle whitelist +"$p" >/dev/null      # fuori dall'ottimizzazione della batteria
  sh_ cmd appops set "$p" RUN_ANY_IN_BACKGROUND allow    # libera di lavorare in background («Senza restrizioni»)
  sh_ cmd appops set "$p" RUN_IN_BACKGROUND allow
  sh_ am set-standby-bucket "$p" active                  # sempre «attiva»: Android non la mette in sospensione
  ok "Senza restrizioni: $p"
done
if [ "$sdk" -ge 31 ]; then
  sh_ settings put global settings_enable_monitor_phantom_procs false                # Android 14+: «Disattiva restrizioni processi figlio»
  sh_ device_config set_sync_disabled_for_tests persistent                           # Android 12-13: stesso effetto…
  sh_ device_config put activity_manager max_phantom_processes 2147483647           # …alzando il limite dei processi figli
  ok "Restrizioni dei processi figlio disattivate"
fi

# verifica
w=$(sh_ dumpsys deviceidle whitelist)
echo "$w" | grep -q com.termux && ok "Verificato: Termux è tra le app senza ottimizzazione" || ko "Termux non risulta tra le app senza ottimizzazione"
[ "$sdk" -lt 34 ] || [ "$(sh_ settings get global settings_enable_monitor_phantom_procs | tr -d '\r')" = "false" ] && ok "Verificato: processi figlio liberi" || ko "Il limite dei processi figlio non risulta cambiato"

if sh_ pm path com.samsung.android.lool | grep -q package:; then
  say "3/3 Samsung: «App mai in sospensione» (questo lo può fare solo un tocco)"
  echo "  Si apre la lista: tocca  +  (Aggiungi) e scegli  Termux  e, se c'è,  Capri Guardiano."
  ask "  Premi Invio per aprirla… "
  sh_ am start -a com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY -p com.samsung.android.lool --ei activity_type 2 >/dev/null
  ask "  Fatto? Premi Invio… "
else
  say "3/3 Niente da fare per Samsung (non è un dispositivo Samsung)"
fi

# spengo il debug wireless: le impostazioni restano, la porta si chiude
sh_ settings put global adb_wifi_enabled 0
adb disconnect >/dev/null 2>&1; adb kill-server >/dev/null 2>&1
mkdir -p "$DATI"; date '+%d/%m/%Y %H:%M' > "$DATI/.batteria"
say "Fatto. Debug wireless spento, impostazioni salvate (restano anche dopo un riavvio)."
echo "  Se un giorno Capri si spegne di nuovo da solo:  capri diagnosi"
