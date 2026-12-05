#!/data/data/com.termux/files/usr/bin/sh
# Capri · installa whisper.cpp per la voce. Lo lancia il server quando attivi la voce (non serve farlo a mano).
# 1) prova il pacchetto di Termux; 2) altrimenti scarica il codice e lo compila (5-15 minuti la prima volta).
DIR="${1:-$HOME/capri-dati/voce}"
mkdir -p "$DIR"
have() { command -v whisper-server >/dev/null 2>&1 || [ -x "$DIR/whisper.cpp/build/bin/whisper-server" ]; }
have && { echo "PASSO già installato"; exit 0; }

echo "PASSO pacchetto di Termux"
if command -v pkg >/dev/null 2>&1; then
  yes | pkg install -y whisper-cpp >/dev/null 2>&1 || true
  have && { echo "PASSO pronto"; exit 0; }
  echo "PASSO strumenti per compilare"
  yes | pkg install -y git cmake clang make >/dev/null 2>&1 || true
fi
command -v git >/dev/null 2>&1 && command -v cmake >/dev/null 2>&1 || { echo "mancano git o cmake"; exit 1; }

echo "PASSO scarico il codice di whisper.cpp"
if [ -d "$DIR/whisper.cpp/.git" ]; then git -C "$DIR/whisper.cpp" pull --ff-only --depth 1 || true
else rm -rf "$DIR/whisper.cpp"; git clone --depth 1 https://github.com/ggml-org/whisper.cpp.git "$DIR/whisper.cpp" || exit 1; fi

echo "PASSO compilo (qualche minuto)"
cd "$DIR/whisper.cpp" || exit 1
N=$(nproc 2>/dev/null || echo 4)
# senza OpenMP: su Termux è la scelta più stabile
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DGGML_NO_OPENMP=ON -DWHISPER_BUILD_TESTS=OFF -DBUILD_SHARED_LIBS=OFF || exit 1
cmake --build build -j"$N" --target whisper-server || exit 1
have && echo "PASSO pronto"
