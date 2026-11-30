// Capri · intelligenza artificiale locale (llama.cpp sul tablet). Niente cloud: il testo non esce mai dal dispositivo.
// Il modello si scarica solo quando lo attivi; llama-server parte quando serve e si spegne dopo 10 minuti di riposo.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import https from 'node:https';
import { spawn } from 'node:child_process';

export const MODEL = {
  name: 'Qwen2.5 1.5B Instruct (Q4_K_M)',
  url: process.env.CAPRI_IA_MODEL_URL || 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
  size: 1.12e9,
};
const PORT = 8091;

export function createAI({ dir, log }) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'modello.gguf');
  const S = { proc: null, ready: false, idle: null, dl: null, queue: Promise.resolve(), busy: 0 };
  const bin = () => { for (const d of String(process.env.PATH || '').split(path.delimiter)) for (const n of ['llama-server', 'llama-server.exe']) { const f = path.join(d, n); if (fs.existsSync(f)) return f; } return null; };
  const hasModel = () => { try { return fs.statSync(file).size > 1e8; } catch (e) { return false; } };

  function download() {
    if (S.dl && S.dl.run) return;
    S.dl = { run: true, got: 0, tot: MODEL.size, err: '' };
    const get = (url, hops = 8) => {
      const lib = url.startsWith('https:') ? https : http, tmp = file + '.part';
      const rq = lib.get(url, { headers: { 'User-Agent': 'Capri/1.2' }, timeout: 60000 }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops > 0) { r.resume(); return get(new URL(r.headers.location, url).href, hops - 1); }
        if (r.statusCode !== 200) { r.resume(); S.dl = { run: false, err: 'download non riuscito (' + r.statusCode + ')' }; return; }
        S.dl.tot = +r.headers['content-length'] || MODEL.size;
        const out = fs.createWriteStream(tmp);
        r.on('data', (c) => { S.dl.got += c.length; });
        r.pipe(out);
        r.on('error', (e) => { out.destroy(); S.dl = { run: false, err: e.message }; });
        out.on('finish', async () => { try { await fsp.rename(tmp, file); S.dl = { run: false, done: true }; log('🧠 Modello IA scaricato'); } catch (e) { S.dl = { run: false, err: e.message }; } });
      });
      rq.on('timeout', () => rq.destroy(new Error('il sito del modello non risponde')));
      rq.on('error', (e) => { S.dl = { run: false, err: e.message }; });
    };
    get(MODEL.url);
  }

  async function start() {
    if (S.ready && S.proc) return;
    const b = bin(); if (!b) throw new Error('Manca llama.cpp sul tablet: in Termux scrivi  capri aggiorna');
    if (!hasModel()) throw new Error('Il modello non è ancora scaricato');
    if (!S.proc) {
      const threads = String(Math.max(2, Math.min(6, os.cpus().length - 1)));
      S.proc = spawn(b, ['-m', file, '--host', '127.0.0.1', '--port', String(PORT), '-c', '4096', '-t', threads, '--no-webui'], { stdio: ['ignore', 'ignore', 'pipe'] });
      S.proc.stderr.on('data', () => {});
      S.proc.on('exit', () => { S.proc = null; S.ready = false; });
      log('🧠 IA locale accesa');
    }
    for (let i = 0; i < 120; i++) { // il caricamento del modello richiede qualche secondo
      try { const r = await fetch(`http://127.0.0.1:${PORT}/health`, { signal: AbortSignal.timeout(2000) }); if (r.ok) { S.ready = true; return; } } catch (e) {}
      await new Promise((r) => setTimeout(r, 1000));
      if (!S.proc) throw new Error('llama.cpp si è fermato all\'avvio');
    }
    throw new Error('llama.cpp non è partito in tempo');
  }
  function stop() { try { S.proc && S.proc.kill(); } catch (e) {} S.proc = null; S.ready = false; }
  function idle() { clearTimeout(S.idle); S.idle = setTimeout(() => { if (!S.busy) { stop(); log('🧠 IA locale spenta (riposo)'); } }, 10 * 60000); }

  // una richiesta alla volta: il tablet ha poca potenza
  function chat(system, user, { max = 400, temp = 0.3 } = {}) {
    const job = S.queue.then(async () => {
      S.busy++;
      try {
        await start();
        const r = await fetch(`http://127.0.0.1:${PORT}/v1/chat/completions`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(6 * 60000),
          body: JSON.stringify({ messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: max, temperature: temp, stream: false }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error((j.error && j.error.message) || 'errore ' + r.status);
        return String(((j.choices || [])[0] || {}).message ? j.choices[0].message.content : '').trim();
      } finally { S.busy--; idle(); }
    });
    S.queue = job.catch(() => {});
    return job;
  }
  async function remove() { stop(); await fsp.unlink(file).catch(() => {}); await fsp.unlink(file + '.part').catch(() => {}); }
  const status = () => ({ llama: !!bin(), modello: hasModel(), accesa: !!(S.proc && S.ready), lavora: S.busy > 0, scarico: S.dl && S.dl.run ? { pct: Math.round(S.dl.got / (S.dl.tot || MODEL.size) * 100), mb: Math.round(S.dl.got / 1048576) } : null, err: S.dl && S.dl.err || '', nome: MODEL.name, peso: MODEL.size });
  return { chat, download, remove, status, stop, hasModel, bin };
}

// istruzioni brevi e chiare: il modello è piccolo, rende meglio con compiti precisi
export const P = {
  riassunto: 'Sei un assistente che scrive in italiano semplice. Riassumi il testo in 3-5 punti brevi, uno per riga, che iniziano con «• ». Solo i fatti principali, niente introduzioni né commenti.',
  email: 'Leggi l\'email e rispondi in italiano con DUE righe esatte:\nTITOLO: un titolo di massimo 8 parole che dica cosa bisogna fare\nRIASSUNTO: una frase che riassume la richiesta, con date e cifre importanti.',
  settimana: 'Sei Bit, la piccola mascotte di Capri. Scrivi in italiano, in seconda persona, un riepilogo caldo e concreto della settimana (massimo 120 parole): cosa è stato fatto, cosa resta aperto, un incoraggiamento finale. Niente elenchi puntati, niente invenzioni: usa solo i dati che ricevi.',
  passi: 'Sei un assistente pratico. Dato un compito, scrivi da 3 a 7 passi concreti per completarlo, in italiano, uno per riga, ognuno che inizia con «- ». Massimo 10 parole per passo. Niente introduzioni.',
  migliora: 'Correggi errori di ortografia, grammatica e punteggiatura del testo in italiano e rendilo più chiaro, mantenendo lo stesso significato, lo stesso tono e la stessa lunghezza circa. Rispondi solo con il testo corretto, senza commenti.',
  riassumiTesto: 'Riassumi il testo in italiano in 2-4 frasi brevi. Rispondi solo con il riassunto.',
  tag: 'Leggi l\'appunto e proponi da 2 a 4 tag brevi in italiano (una parola, minuscolo, senza #), separati da virgola. Rispondi solo con i tag.',
  piano: 'Sei Bit, l\'assistente di Capri. Ricevi l\'elenco dei compiti aperti con scadenza e urgenza. Scegli i 3 più importanti per oggi e per ognuno scrivi una riga: «1. Titolo esatto — motivo breve». Poi una riga finale di incoraggiamento (massimo 12 parole). Italiano, niente altro.',
  chiedi: 'Rispondi in italiano alla domanda usando SOLO le informazioni nei documenti numerati qui sotto (appunti, note e ticket della persona). Cita i documenti usati tra parentesi quadre, es. [2]. Se la risposta non c\'è, di\' chiaramente che non la trovi negli appunti. Massimo 120 parole.',
};
