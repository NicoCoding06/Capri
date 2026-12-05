// Capri · voce: trascrizione con Whisper (whisper.cpp) sul tablet. L'audio non esce mai di casa.
// whisper.cpp si installa (o si compila) solo quando attivi la voce; whisper-server parte quando serve e si spegne dopo 10 minuti.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import https from 'node:https';
import { spawn } from 'node:child_process';

export const MODELS = {
  base: { name: 'Whisper base (multilingue, q5_1)', file: 'ggml-base-q5_1.bin', size: 59.7e6 },
  small: { name: 'Whisper small (più preciso, più lento, q5_1)', file: 'ggml-small-q5_1.bin', size: 190e6 },
};
const HF = process.env.CAPRI_VOCE_MODEL_URL || 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/';
const PORT = 8092;

export function createVoce({ dir, log, script }) {
  fs.mkdirSync(dir, { recursive: true });
  const S = { proc: null, ready: false, idle: null, dl: null, build: null, queue: Promise.resolve(), busy: 0, mod: 'small', last: 0 }; // small: in italiano sbaglia molto meno di base
  try { const k = fs.readFileSync(path.join(dir, 'modello.txt'), 'utf8').trim(); if (MODELS[k]) S.mod = k; } catch (e) { /* predefinito: small */ }
  const file = () => path.join(dir, MODELS[S.mod].file);
  const own = path.join(dir, 'whisper.cpp', 'build', 'bin', 'whisper-server');
  const bin = () => {
    if (fs.existsSync(own)) return own;
    for (const d of String(process.env.PATH || '').split(path.delimiter)) { const f = path.join(d, 'whisper-server'); if (fs.existsSync(f)) return f; }
    return null;
  };
  const hasModel = () => { try { return fs.statSync(file()).size > (process.env.CAPRI_VOCE_PROVA ? 1000 : MODELS[S.mod].size * 0.8); } catch (e) { return false; } };

  function download() {
    if (S.dl && S.dl.run) return;
    const m = MODELS[S.mod]; S.dl = { run: true, got: 0, tot: m.size, err: '' };
    const dest = file(), tmp = dest + '.part';
    const get = (url, hops = 8) => {
      const lib = url.startsWith('https:') ? https : http;
      const rq = lib.get(url, { headers: { 'User-Agent': 'Capri/1.3' }, timeout: 60000 }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops > 0) { r.resume(); return get(new URL(r.headers.location, url).href, hops - 1); }
        if (r.statusCode !== 200) { r.resume(); S.dl = { run: false, err: 'download non riuscito (' + r.statusCode + ')' }; return; }
        S.dl.tot = +r.headers['content-length'] || m.size;
        const out = fs.createWriteStream(tmp);
        r.on('data', (c) => { S.dl.got += c.length; });
        r.pipe(out);
        r.on('error', (e) => { out.destroy(); S.dl = { run: false, err: e.message }; });
        out.on('finish', async () => { try { await fsp.rename(tmp, dest); S.dl = { run: false, done: true }; log('🎙 Modello Whisper scaricato'); } catch (e) { S.dl = { run: false, err: e.message }; } });
      });
      rq.on('timeout', () => rq.destroy(new Error('il sito del modello non risponde')));
      rq.on('error', (e) => { S.dl = { run: false, err: e.message }; });
    };
    get(HF + m.file);
  }

  // whisper.cpp: prima il pacchetto di Termux, altrimenti lo compila (qualche minuto, una volta sola)
  function install() {
    if (bin() || (S.build && S.build.run)) return;
    S.build = { run: true, step: 'preparo', err: '' };
    const logf = path.join(dir, 'installa.log');
    const p = spawn('sh', [script, dir], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' } });
    const out = fs.createWriteStream(logf);
    const onLine = (b) => { out.write(b); for (const l of String(b).split('\n')) { const m = l.match(/^PASSO (.+)$/); if (m) S.build.step = m[1].trim(); } };
    p.stdout.on('data', onLine); p.stderr.on('data', (b) => out.write(b));
    p.on('exit', (code) => {
      out.end();
      if (bin()) { S.build = { run: false, done: true }; log('🎙 whisper.cpp pronto'); }
      else S.build = { run: false, err: `installazione non riuscita (codice ${code}): guarda ${logf}` };
    });
  }

  async function start() {
    if (S.ready && S.proc) return;
    const b = bin(); if (!b) throw new Error('whisper.cpp non è ancora installato: attiva la voce da Capri');
    if (!hasModel()) throw new Error('il modello della voce non è ancora scaricato');
    if (!S.proc) {
      const threads = String(Math.max(2, Math.min(6, os.cpus().length - 1)));
      // -bs 5: ricerca a fascio (prova 5 strade e tiene la migliore) · -sns: niente «[musica]» e simili · -ac 768: finestra di 15 s invece di 30 (i comandi sono brevi: il doppio più veloce)
      S.proc = spawn(b, ['-m', file(), '--host', '127.0.0.1', '--port', String(PORT), '-t', threads, '-l', 'it', '--no-timestamps', '-bs', '5', '-bo', '5', '-sns', '-ac', '768'], { stdio: ['ignore', 'ignore', 'pipe'] });
      S.proc.stderr.on('data', () => {});
      S.proc.on('exit', () => { S.proc = null; S.ready = false; });
      log('🎙 Whisper acceso');
    }
    for (let i = 0; i < 90; i++) { // il caricamento del modello richiede qualche secondo
      try { const r = await fetch(`http://127.0.0.1:${PORT}/`, { signal: AbortSignal.timeout(2000) }); if (r.status < 500) { S.ready = true; return; } } catch (e) { /* ancora in avvio */ }
      await new Promise((r) => setTimeout(r, 700));
      if (!S.proc) throw new Error('whisper.cpp si è fermato all\'avvio');
    }
    throw new Error('whisper.cpp non è partito in tempo');
  }
  function stop() { try { S.proc && S.proc.kill(); } catch (e) { /* già fermo */ } S.proc = null; S.ready = false; }
  function idle() { clearTimeout(S.idle); S.idle = setTimeout(() => { if (!S.busy) { stop(); log('🎙 Whisper spento (riposo)'); } }, 10 * 60000); }

  /** wav = Buffer di un WAV 16 kHz mono; prompt = parole da riconoscere meglio (nomi di artisti, sezioni…). Una alla volta. */
  function transcribe(wav, prompt = '') {
    const job = S.queue.then(async () => {
      S.busy++; const t0 = Date.now();
      try {
        await start();
        const fd = new FormData();
        fd.append('file', new Blob([wav], { type: 'audio/wav' }), 'voce.wav');
        fd.append('language', 'it'); fd.append('temperature', '0'); fd.append('response_format', 'json');
        if (prompt) fd.append('prompt', prompt.slice(0, 300));
        const r = await fetch(`http://127.0.0.1:${PORT}/inference`, { method: 'POST', body: fd, signal: AbortSignal.timeout(90000) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.error) throw new Error(j.error || 'errore ' + r.status);
        S.last = Date.now() - t0;
        return { testo: clean(j.text), ms: S.last };
      } finally { S.busy--; idle(); }
    });
    S.queue = job.catch(() => {});
    return job;
  }
  // Whisper a volte scrive i suoni o inventa frasi sul silenzio: li tolgo
  const clean = (t) => String(t || '').replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*/g, ' ').replace(/\b(sottotitoli|amara\.org|grazie per la visione)[^.]*\.?/gi, ' ').replace(/\s+/g, ' ').trim();

  function setModel(k) { if (!MODELS[k] || k === S.mod) return; stop(); S.mod = k; fs.writeFileSync(path.join(dir, 'modello.txt'), k); }
  async function remove() { stop(); for (const m of Object.values(MODELS)) { await fsp.unlink(path.join(dir, m.file)).catch(() => {}); await fsp.unlink(path.join(dir, m.file + '.part')).catch(() => {}); } }
  const status = () => ({
    whisper: !!bin(), modello: hasModel(), mod: S.mod, nome: MODELS[S.mod].name, peso: MODELS[S.mod].size, accesa: !!(S.proc && S.ready), lavora: S.busy > 0, ultimo: S.last,
    pronta: !!bin() && hasModel(),
    scarico: S.dl && S.dl.run ? { pct: Math.round(S.dl.got / (S.dl.tot || 1) * 100), mb: Math.round(S.dl.got / 1048576) } : null,
    installo: S.build && S.build.run ? { step: S.build.step } : null,
    err: (S.dl && S.dl.err) || (S.build && S.build.err) || '',
  });
  return { transcribe, download, install, remove, setModel, status, stop, start };
}

/** Converte Float32 [-1,1] in WAV PCM 16 bit (serve solo alle prove: il sito manda già il WAV). */
export function wavFromFloat(samples, rate = 16000) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return b;
}
