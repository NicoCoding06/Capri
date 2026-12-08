#!/data/data/com.termux/files/usr/bin/sh
# Aggiornamento automatico di Capri sul tablet (lo lancia il server, staccato da sé, quando su GitHub c'è una versione nuova).
# Uso: sh aggiorna-auto.sh <cartella di Capri> <cartella dati> <indirizzo .tar.gz> <commit>
# Passi: scarica → controlla → scambia le cartelle → riavvia → verifica. Se la nuova versione non parte, rimette quella di prima.
set -u
DIR=$1; DATI=$2; TAR=$3; SHA=$4
BOOT=${CAPRI_BOOT:-$HOME/.termux/boot/capri.sh}
PORTA=${CAPRI_PORTA:-8080}
LOG="$DATI/aggiornamenti.log"; ST="$DATI/aggiornamento.json"
CORTO=$(printf '%s' "$SHA" | cut -c1-7)
say() { echo "$(date '+%d/%m %H:%M:%S') $*" >> "$LOG"; }
esito() { printf '{"at":%s000,"sha":"%s","ok":%s,"msg":"%s"}\n' "$(date +%s)" "$SHA" "$1" "$2" > "$ST"; say "$2"; }

say "Inizio aggiornamento a $CORTO"
tmp=$(mktemp -d "$DATI/agg.XXXXXX") || { esito false "cartella temporanea non creata"; exit 1; }
if ! curl -fsSL -m 600 "$TAR" | tar xz -C "$tmp" 2>>"$LOG"; then rm -rf "$tmp"; esito false "download non riuscito"; exit 1; fi
src=$(ls -d "$tmp"/*/ 2>/dev/null | head -1)
if [ -z "$src" ] || [ ! -f "$src/server/capri-server.mjs" ] || [ ! -f "$src/index.html" ]; then rm -rf "$tmp"; esito false "pacchetto incompleto"; exit 1; fi
# prima di toccare niente, il codice nuovo deve almeno essere scritto bene
for f in "$src"/server/*.mjs; do
  if ! node --check "$f" 2>>"$LOG"; then rm -rf "$tmp"; esito false "errore nel codice nuovo ($(basename "$f")): aggiornamento annullato"; exit 1; fi
done
rm -rf "$DIR.prev"
if ! mv "$DIR" "$DIR.prev"; then rm -rf "$tmp"; esito false "non riesco a spostare la versione attuale"; exit 1; fi
if ! mv "$src" "$DIR"; then mv "$DIR.prev" "$DIR"; rm -rf "$tmp"; esito false "non riesco a mettere la versione nuova"; exit 1; fi
rm -rf "$tmp"
echo "$(date '+%d/%m/%Y %H:%M') · automatico $CORTO" > "$DIR/server/versione.txt"

sh "$BOOT" >/dev/null 2>&1
ok=0
for i in $(seq 1 40); do sleep 3; if curl -fsS -m 5 "http://127.0.0.1:$PORTA/config.js" >/dev/null 2>&1; then ok=1; break; fi; done
if [ "$ok" = 1 ]; then
  esito true "aggiornato alla versione $CORTO"
  # yt-dlp segue YouTube: ogni aggiornamento prende anche la sua ultima versione (come «capri aggiorna»)
  pip install -U --quiet yt-dlp >/dev/null 2>&1 || pip install -U --quiet --break-system-packages yt-dlp >/dev/null 2>&1 || true
  pip install -U --quiet yt-dlp-ejs >/dev/null 2>&1 || pip install -U --quiet --break-system-packages yt-dlp-ejs >/dev/null 2>&1 || true
  exit 0
fi

say "La versione $CORTO non risponde: rimetto quella di prima"
rm -rf "$DIR.bad"; mv "$DIR" "$DIR.bad"; mv "$DIR.prev" "$DIR"
sh "$BOOT" >/dev/null 2>&1
esito false "la versione $CORTO non partiva: rimessa quella di prima"
exit 1
