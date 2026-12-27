// THE RIZZLER (27 dic): programma a parte, avviato da Capri dentro il «recinto» di Node (--permission): legge solo questa cartella e i suoi dati,
// non può avviare programmi né aprire l'archivio di Capri. Due porte, entrambe solo su 127.0.0.1:
//   PORTA  = il gioco, l'unica che Tailscale mostra a internet (indirizzo …:8443);
//   GESTIO = i comandi di Nico, solo per Capri e solo con la chiave.
// Le risposte giuste non partono mai verso i telefoni finché l'indovinello è aperto.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { randomBytes, randomInt, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { roma, piu, lunedi, giusta, quasi, fase, esito, classifica, serie, oreIndizi, BLOCCO } from './regole.mjs';

const cfg = JSON.parse(process.env.RIZZLER_CFG || '{}'), QUI = import.meta.dirname, FILE = path.join(cfg.dati, 'rizzler.json');
const now = () => Date.now() + (cfg.sposta || 0), log = (...a) => console.log(...a), sha = (x) => createHash('sha256').update(String(x)).digest('hex');
const hash = promisify(scrypt), MAXG = 24, SIMBOLI = 12;
const pari = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

// ---------------------------------------------------------------- dati
let D = { v: 1, ora: 13, invito: '', gioc: [], sess: {}, ind: [] };
try { D = { ...D, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (e) { if (e.code !== 'ENOENT') { try { fs.renameSync(FILE, FILE + '.rotto-' + Date.now()); } catch (x) {} try { D = { ...D, ...JSON.parse(fs.readFileSync(FILE + '.prima', 'utf8')) }; log('⚠ archivio rovinato: ripreso dalla copia'); } catch (x) { log('⚠ archivio rovinato, riparto da zero'); } } }
if (!D.invito) D.invito = randomBytes(12).toString('base64url');
let copia = 0;
function salva() { // scrittura intera e poi scambio: a metà non resta mai un archivio rotto
  const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(D), { mode: 0o600 }); // (fsync è vietato dentro il recinto: per questo c'è anche la copia .prima)
  if (Date.now() - copia > 3600e3) { copia = Date.now(); try { fs.copyFileSync(FILE, FILE + '.prima'); } catch (e) {} } fs.renameSync(t, FILE);
}
const err = (code, m) => Object.assign(new Error(m), { code });
const testo = (t, n) => String(t ?? '').normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/[ ]+/g, ' ').trim().slice(0, n);
const riga = (t, n) => testo(t, n * 2).replace(/\s+/g, ' ').slice(0, n).trim();
const chi = (id) => D.gioc.find((g) => g.id === id), pub = (g) => ({ id: g.id, nome: g.nome, sim: g.sim, foto: g.foto || 0 });
const aperto = (q) => D.ind.find((r) => fase(r, q) === 'aperto');

// ---------------------------------------------------------------- foto profilo
// Il telefono manda già un quadratino JPEG; qui si controlla che lo sia davvero e si buttano via tutti i dati aggiunti (posizione GPS, modello, commenti)
const FOTO = path.join(cfg.dati, 'foto'); fs.mkdirSync(FOTO, { recursive: true });
const fileFoto = (id) => path.join(FOTO, id + '.jpg');
function pulisciJpeg(b) {
  const no = () => { throw err(400, 'Questa foto non va bene: provane un’altra'); }; if (b.length < 200 || b[0] !== 0xff || b[1] !== 0xd8) no();
  const pezzi = [b.subarray(0, 2)]; let i = 2, misura = false;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) no(); const k = b[i + 1]; if (k === 0xff) { i++; continue; } const n = b.readUInt16BE(i + 2); if (n < 2 || i + 2 + n > b.length) no();
    if (k === 0xda) { if (!misura || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) no(); pezzi.push(b.subarray(i)); return Buffer.concat(pezzi); }
    if (k >= 0xc0 && k <= 0xc2) { const h = b.readUInt16BE(i + 5), w = b.readUInt16BE(i + 7); if (!w || !h || w > 512 || h > 512) no(); misura = true; }
    if (!(k >= 0xe0 && k <= 0xef) && k !== 0xfe) pezzi.push(b.subarray(i, i + 2 + n)); i += 2 + n;
  }
  return no();
}
function viaFoto(g) { g.foto = 0; try { fs.unlinkSync(fileFoto(g.id)); } catch (e) {} }

// ---------------------------------------------------------------- limiti
const conti = new Map();
function troppi(k, max, ms) { const t = Date.now(), l = (conti.get(k) || []).filter((x) => x > t - ms); if (l.length >= max) { conti.set(k, l); return true; } l.push(t); conti.set(k, l); return false; }
setInterval(() => { const t = Date.now() - 3600e3; for (const [k, l] of conti) if (!l.length || l[l.length - 1] < t) conti.delete(k); for (const k in D.sess) if (D.sess[k].at < now() - 120 * 864e5) delete D.sess[k]; }, 600e3).unref();
const PIANO = 'Piano, rubacuori: aspetta qualche minuto e riprova';

// ---------------------------------------------------------------- quello che vede un giocatore
function classificaPub(da, a, q) { const c = classifica(D.ind, D.gioc, q, da, a); return { banco: c.banco, righe: c.righe.map((x) => ({ ...pub(chi(x.id)), punti: x.punti, risolti: x.risolti, primi: x.primi, errori: x.errori })) }; }
function stato(g) {
  const q = roma(now()), l = lunedi(q.g), sec = q.m * 60 + q.s, r = aperto(q), out = { io: { ...pub(g), serie: serie(D.ind, g.id, q) }, ora: D.ora, oggi: null, ieri: null, pross: null };
  if (r) {
    const e = esito(r), io = e.chi.find((c) => c.p === g.id), ore = oreIndizi(r.ora), miei = r.tent.filter((x) => x.p === g.id && !giusta(r.risposte, x.t)), u = miei[miei.length - 1];
    out.oggi = { id: r.id, n: numero(r), testo: r.testo, resta: 86400 - sec, risolto: io ? { posto: io.posto, punti: io.punti, min: minuti(r, io.at) } : null, attesa: io || !u ? 0 : Math.max(0, Math.ceil((u.at + BLOCCO - now()) / 1000)),
      indizi: r.indizi.map((h, k) => (!h ? null : q.m >= ore[k] ? { t: h } : { alle: ore[k] })).filter(Boolean), miei: miei.map((x) => x.t).slice(-8), chi: e.chi.filter((c) => chi(c.p)).map((c) => ({ ...pub(chi(c.p)), min: minuti(r, c.at) })) };
  }
  const p = D.ind.filter((x) => fase(x, q) === 'futuro').sort((a, b) => (a.giorno < b.giorno ? -1 : 1))[0];
  if (p) out.pross = { giorno: p.giorno, ora: p.ora, domani: p.giorno === piu(q.g, 1), tra: p.giorno === q.g ? p.ora * 3600 - sec : 0 };
  const v = D.ind.filter((x) => fase(x, q) === 'chiuso').sort((a, b) => (a.giorno < b.giorno ? 1 : -1))[0];
  if (v) { const e = esito(v); out.ieri = { giorno: v.giorno, testo: v.testo, risposta: v.risposte[0], spiega: v.spiega, chi: e.chi.filter((c) => chi(c.p)).map((c) => ({ ...pub(chi(c.p)), punti: c.punti, min: minuti(v, c.at) })),
    sbagli: v.tent.filter((x) => !x.via && chi(x.p) && !giusta(v.risposte, x.t)).slice(-30).map((x) => ({ nome: chi(x.p).nome, t: x.t })) }; }
  out.sett = classificaPub(l, piu(l, 6), q); out.sempre = classificaPub('', '9', q);
  const s = classificaPub(piu(l, -7), piu(l, -1), q); out.carica = s.righe[0] && s.righe[0].punti > s.banco ? s.righe[0].id : s.banco ? 'banco' : '';
  return out;
}
const numero = (r) => D.ind.filter((x) => x.giorno <= r.giorno).length;
const minuti = (r, at) => Math.max(0, roma(at).m - r.ora * 60);

// ---------------------------------------------------------------- pagina
const leggi = (f, e) => fs.readFileSync(path.join(QUI, f), e), FONT = { '/f/titoli.woff2': 'AbrilFatface.woff2', '/f/testo.woff2': 'DMSans.woff2' }, FILES = {};
for (const [u, f] of Object.entries(FONT)) FILES[u] = ['font/woff2', fs.readFileSync(path.join(cfg.font, f))];
FILES['/icona.png'] = ['image/png', leggi('icona.png')];
const HTML = leggi('gioco.html', 'utf8').replace('<!--POSE-->', () => leggi('volti.svg', 'utf8') + ['attesa', 'risolto', 'sbagliato', 'vince'].map((k) => `<template id="p-${k}">${leggi('pose/' + k + '.svg', 'utf8')}</template>`).join(''));
const CSP = `default-src 'none'; script-src 'sha256-${createHash('sha256').update(HTML.match(/<script>([\s\S]*?)<\/script>/)[1]).digest('base64')}'; style-src 'unsafe-inline'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex, nofollow', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };
const manda = (res, code, b, h = {}) => { if (res.headersSent) return; const s = Buffer.isBuffer(b) ? b : Buffer.from(typeof b === 'string' ? b : JSON.stringify(b)); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': s.length, 'Cache-Control': 'no-store', ...SEC, ...h }); res.end(s); };
const grezzo = (req, max) => new Promise((ok, ko) => { let n = 0; const l = []; req.on('data', (c) => { n += c.length; if (n > max) { l.length = 0; ko(err(413, 'Troppo grande')); if (n > max * 4) req.destroy(); } else l.push(c); }); req.on('end', () => ok(Buffer.concat(l))); req.on('error', ko); });
async function corpo(req, max) { const b = await grezzo(req, max); try { const j = JSON.parse(b.toString('utf8') || '{}'); if (!j || typeof j !== 'object' || Array.isArray(j)) throw 0; return j; } catch (e) { throw err(400, 'richiesta non valida'); } }
function mostraFoto(res, id) { let b; try { if (!/^[0-9a-f]{12}$/.test(id) || !chi(id)?.foto) throw 0; b = fs.readFileSync(fileFoto(id)); } catch (e) { return manda(res, 404, { errore: 'niente foto' }); } manda(res, 200, b, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=604800', 'Content-Security-Policy': "default-src 'none'" }); }
const biscotto = (req, k) => { for (const x of String(req.headers.cookie || '').split(';')) { const i = x.indexOf('='); if (x.slice(0, i).trim() === k) return x.slice(i + 1).trim(); } return ''; };
const cookie = (v, eta) => ({ 'Set-Cookie': `rizz=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${eta}` });
const rete = (req) => { const l = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean), a = (l.length ? l[l.length - 1] : 'casa').replace(/^::ffff:/, ''); return a.includes(':') ? a.split(':').slice(0, 4).join(':') : a; }; // l'ultimo lo scrive Tailscale; IPv6: conta il /64

function sessione(req) { const t = biscotto(req, 'rizz'), k = t && sha(t), s = k && Object.hasOwn(D.sess, k) ? D.sess[k] : null, g = s && chi(s.g); if (!g) return null; if (s.at < now() - 864e5) { s.at = now(); salva(); } return { g, k }; }
const coda = new Map(); // PIN: uno alla volta per giocatore, così tante prove insieme non saltano il conto
async function gioco(req, res) {
  const u = req.url.split('?')[0], m = req.method, ip = rete(req);
  if (troppi('r' + ip, 240, 60e3) || troppi('tutti', 1500, 60e3)) return manda(res, 429, { errore: PIANO });
  if (m === 'GET' || m === 'HEAD') {
    if (u === '/') return manda(res, 200, HTML, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP });
    if (u === '/robots.txt') return manda(res, 200, 'User-agent: *\nDisallow: /\n', { 'Content-Type': 'text/plain' });
    if (Object.hasOwn(FILES, u)) return manda(res, 200, FILES[u][1], { 'Content-Type': FILES[u][0], 'Cache-Control': 'public, max-age=604800' });
    if (u === '/api/stato') { const s = sessione(req); return s ? manda(res, 200, stato(s.g)) : manda(res, 401, { errore: 'Chi sei?' }); }
    if (u.startsWith('/foto/')) return sessione(req) ? mostraFoto(res, u.slice(6)) : manda(res, 401, { errore: 'Chi sei?' });
    return manda(res, 404, { errore: 'Qui non c’è niente' });
  }
  if (m !== 'POST' || req.headers['x-rizz'] !== '1') return manda(res, 403, { errore: 'richiesta non valida' });
  if (u === '/api/foto') { const s = sessione(req); if (!s) return manda(res, 401, { errore: 'Chi sei?' }); if (troppi('f' + s.g.id, 12, 600e3)) return manda(res, 429, { errore: PIANO });
    const p = pulisciJpeg(await grezzo(req, 90e3)); if (!chi(s.g.id)) return manda(res, 401, { errore: 'Chi sei?' }); fs.writeFileSync(fileFoto(s.g.id), p, { mode: 0o600 }); s.g.foto = now(); salva(); return manda(res, 200, stato(s.g)); }
  const b = await corpo(req, 4096);
  if (u === '/api/entra') {
    if (troppi('e' + ip, 30, 600e3)) return manda(res, 429, { errore: PIANO });
    if (typeof b.invito !== 'string' || !pari(b.invito, D.invito)) return manda(res, 403, { errore: 'Questo invito non vale più: chiedi a Nico quello nuovo' });
    const nome = riga(b.nome, 14), pin = String(b.pin || ''); if (nome.length < 2) throw err(400, 'Scrivi un nome di almeno due lettere'); if (!/^\d{4,8}$/.test(pin)) throw err(400, 'Il PIN sono da 4 a 8 cifre');
    const uguale = (g) => g.nome.toLowerCase() === nome.toLowerCase(); let g = D.gioc.find(uguale);
    if (b.nuovo) {
      if (g || uguale({ nome: 'The Rizzler' }) || /rizzler/i.test(nome)) throw err(409, 'Questo nome è già preso'); if (D.gioc.length >= MAXG) throw err(409, 'Il locale è pieno');
      if (troppi('n', 12, 3600e3)) return manda(res, 429, { errore: PIANO });
      const sale = randomBytes(16).toString('hex'), h = (await hash(pin, sale, 32)).toString('hex'); if (D.gioc.some(uguale) || D.gioc.length >= MAXG) throw err(409, 'Questo nome è già preso');
      g = { id: randomBytes(6).toString('hex'), nome, sim: Number.isInteger(b.sim) && b.sim >= 0 && b.sim < SIMBOLI ? b.sim : 0, sale, pin: h, dal: now() }; D.gioc.push(g); log('nuovo giocatore');
    } else {
      if (!g) throw err(404, 'Non conosco nessuno con questo nome');
      const prima = coda.get(g.id) || Promise.resolve(); let fine; coda.set(g.id, new Promise((ok) => { fine = ok; }));
      try {
        await prima; if (troppi('p' + g.id, 8, 900e3)) return manda(res, 429, { errore: PIANO });
        if (!timingSafeEqual(await hash(pin, g.sale, 32), Buffer.from(g.pin, 'hex'))) throw err(403, 'PIN sbagliato');
        conti.delete('p' + g.id); if (!chi(g.id)) throw err(404, 'Questo profilo non c’è più');
      } finally { fine(); }
    }
    const t = randomBytes(24).toString('base64url'), mie = Object.entries(D.sess).filter(([, s]) => s.g === g.id).sort((x, y) => x[1].at - y[1].at); for (const [k] of mie.slice(0, -4)) delete D.sess[k];
    D.sess[sha(t)] = { g: g.id, at: now() }; salva(); return manda(res, 200, stato(g), cookie(t, 120 * 86400));
  }
  const s = sessione(req); if (!s) return manda(res, 401, { errore: 'Chi sei?' });
  if (u === '/api/esci') { delete D.sess[s.k]; salva(); return manda(res, 200, { ok: true }, cookie('', 0)); }
  if (u === '/api/simbolo') { if (troppi('s' + s.g.id, 20, 600e3)) return manda(res, 429, { errore: PIANO }); if (!Number.isInteger(b.sim) || b.sim < 0 || b.sim >= SIMBOLI) throw err(400, 'simbolo non valido'); viaFoto(s.g); s.g.sim = b.sim; salva(); return manda(res, 200, stato(s.g)); }
  if (u === '/api/rispondi') {
    const q = roma(now()), r = aperto(q); if (!r || r.id !== b.id) throw err(409, 'Questo indovinello è chiuso');
    const t = riga(b.t, 60); if (!t) throw err(400, 'Scrivi una risposta');
    const miei = r.tent.filter((x) => x.p === s.g.id); if (miei.some((x) => giusta(r.risposte, x.t))) throw err(409, 'L’hai già risolto');
    const ult = miei[miei.length - 1]; if (ult && now() - ult.at < BLOCCO) throw err(429, 'Aspetta che passi il due di picche'); if (miei.length >= 60) throw err(429, 'Per oggi hai provato abbastanza');
    if (quasi(r.risposte, t)) { if (troppi('q' + s.g.id, 4, 60e3)) throw err(429, 'Piano: rileggi con calma e riprova fra un minuto'); return manda(res, 200, { quasi: true, stato: stato(s.g) }); }
    const ok = giusta(r.risposte, t); r.tent.push({ p: s.g.id, t, at: now() }); salva(); return manda(res, 200, { ok, stato: stato(s.g) });
  }
  return manda(res, 404, { errore: 'Qui non c’è niente' });
}

// ---------------------------------------------------------------- comandi di Nico (porta di gestione)
function quadro() {
  const q = roma(now()), l = lunedi(q.g);
  return { ok: true, recinto: !!process.permission && !process.permission.has('child') && !process.permission.has('fs.read', cfg.vietato || '/'), ora: D.ora, invito: D.invito, oggi: q.g, adesso: q.m, max: MAXG,
    gioc: D.gioc.map((g) => ({ ...pub(g), dal: g.dal, visto: Object.values(D.sess).filter((s) => s.g === g.id).reduce((a, s) => Math.max(a, s.at), 0) })),
    ind: [...D.ind].sort((a, b) => (a.giorno < b.giorno ? 1 : -1)).map((r) => { const e = esito(r); return { id: r.id, giorno: r.giorno, ora: r.ora, fase: fase(r, q), testo: r.testo, risposte: r.risposte, indizi: r.indizi, spiega: r.spiega, ore: oreIndizi(r.ora),
      chi: e.chi.map((c) => ({ ...c, nome: (chi(c.p) || {}).nome || '?', min: minuti(r, c.at) })), sbagli: r.tent.map((x, i) => ({ i, nome: (chi(x.p) || {}).nome || '?', t: x.t, via: !!x.via })).filter((x) => !giusta(r.risposte, x.t)) }; }).slice(0, 60),
    sett: classificaPub(l, piu(l, 6), q), sempre: classificaPub('', '9', q) };
}
async function comando(b) {
  let dato = null;
  const q = roma(now()), trova = () => { const r = D.ind.find((x) => x.id === b.id); if (!r) throw err(404, 'Quell’indovinello non c’è più'); return r; };
  if (b.fai === 'indovinello') {
    const testoI = testo(b.testo, 900), risposte = (Array.isArray(b.risposte) ? b.risposte : []).map((x) => riga(x, 60)).filter(Boolean).slice(0, 20), indizi = [0, 1].map((k) => testo((b.indizi || [])[k], 200)), spiega = testo(b.spiega, 400);
    if (testoI.length < 5) throw err(400, 'Scrivi l’indovinello'); if (!risposte.length) throw err(400, 'Scrivi almeno una risposta giusta'); if (!/^\d{4}-\d\d-\d\d$/.test(b.giorno) || isNaN(Date.parse(b.giorno)) || piu(b.giorno, 0) !== b.giorno) throw err(400, 'Scegli il giorno');
    const r = b.id ? trova() : null;
    if (r && fase(r, q) !== 'futuro') { r.risposte = risposte; r.spiega = spiega; if (b.testo !== undefined) r.testo = testoI; } // già uscito: giorno e indizi non si toccano più
    else {
      if (fase({ giorno: b.giorno, ora: D.ora }, q) === 'chiuso') throw err(400, 'Quel giorno è già passato'); if (D.ind.some((x) => x.giorno === b.giorno && x !== r)) throw err(409, 'Quel giorno ha già un indovinello');
      if (r) Object.assign(r, { giorno: b.giorno, ora: D.ora, testo: testoI, risposte, indizi, spiega }); else D.ind.push({ id: randomBytes(6).toString('hex'), giorno: b.giorno, ora: D.ora, testo: testoI, risposte, indizi, spiega, tent: [] });
    }
  } else if (b.fai === 'togli') { const r = trova(); D.ind = D.ind.filter((x) => x !== r); }
  else if (b.fai === 'accetta') { const r = trova(), x = r.tent[b.i]; if (!x) throw err(404, 'Quella risposta non c’è'); if (!giusta(r.risposte, x.t)) r.risposte.push(x.t); }
  else if (b.fai === 'nascondi') { const x = trova().tent[b.i]; if (!x) throw err(404, 'Quella risposta non c’è'); x.via = !x.via; }
  else if (b.fai === 'ora') { if (!Number.isInteger(b.ora) || b.ora < 0 || b.ora > 22) throw err(400, 'Ora non valida'); D.ora = b.ora; for (const r of D.ind) if (fase(r, q) === 'futuro' && fase({ ...r, ora: b.ora }, q) === 'futuro') r.ora = b.ora; }
  else if (b.fai === 'invito') D.invito = randomBytes(12).toString('base64url');
  else if (b.fai === 'foto') { const g = chi(b.id); if (!g) throw err(404, 'Quel giocatore non c’è'); viaFoto(g); }
  else if (b.fai === 'molti') { // incollati tutti insieme: ognuno nel primo giorno libero
    const l = Array.isArray(b.lista) ? b.lista.slice(0, 60) : []; if (!l.length) throw err(400, 'Non ho trovato indovinelli nel testo'); let g = q.g; const prima = [...D.ind];
    try { for (const x of l) { while (D.ind.some((r) => r.giorno === g) || fase({ giorno: g, ora: D.ora }, q) !== 'futuro') g = piu(g, 1); await comando({ ...x, id: '', fai: 'indovinello', giorno: g }); } } catch (e) { D.ind = prima; salva(); throw e; }
  }
  else if (b.fai === 'pin' || b.fai === 'via') { const g = chi(b.id); if (!g) throw err(404, 'Quel giocatore non c’è'); for (const k in D.sess) if (D.sess[k].g === g.id) delete D.sess[k];
    if (b.fai === 'pin') { const n = String(randomInt(100000, 1000000)); g.sale = randomBytes(16).toString('hex'); g.pin = (await hash(n, g.sale, 32)).toString('hex'); conti.delete('p' + g.id); dato = { pin: n, nome: g.nome }; /* uno nuovo a caso: lo legge solo Nico, una volta */ } else { viaFoto(g); D.gioc = D.gioc.filter((x) => x !== g); for (const r of D.ind) r.tent = r.tent.filter((x) => x.p !== g.id); } }
  else throw err(400, 'comando sconosciuto');
  salva(); return dato;
}
async function gestione(req, res) {
  if (!pari(req.headers['x-chiave'] || '', cfg.chiave)) return manda(res, 403, { errore: 'no' });
  const dato = req.method === 'POST' ? await comando(await corpo(req, 131072)) : null;
  if (req.url.startsWith('/foto/')) return mostraFoto(res, req.url.slice(6));
  if (req.url === '/copia') return manda(res, 200, { ...D, invito: '', sess: {}, gioc: D.gioc.map((g) => ({ ...g, pin: '', sale: '' })) });
  return manda(res, 200, { ...quadro(), dato });
}

const apri = (fn, porta, nome) => { const s = http.createServer({ maxHeaderSize: 8192, headersTimeout: 10e3, requestTimeout: 15e3 }, (req, res) => { Promise.resolve(fn(req, res)).catch((e) => { const n = Number.isInteger(e.code) ? e.code : 500; if (n === 500) log('⚠', nome, e.message); try { manda(res, n, { errore: n === 500 ? 'Qualcosa si è rotto: riprova' : e.message }); } catch (x) {} }); });
  s.maxConnections = 200; s.keepAliveTimeout = 5000; let n = 0; s.on('error', (e) => { if (e.code === 'EADDRINUSE' && n++ < 20) setTimeout(() => s.listen(porta, '127.0.0.1'), 1000); else { log('⚠', nome, e.message); process.exit(1); } }); s.listen(porta, '127.0.0.1'); };
apri(gioco, cfg.porta, 'gioco'); apri(gestione, cfg.gestione, 'gestione'); salva();
process.on('uncaughtException', (e) => log('⚠', e.message)); process.on('unhandledRejection', (e) => log('⚠', e && e.message));
process.stdin.resume(); process.stdin.on('end', () => process.exit(0)); process.stdin.on('error', () => process.exit(0)); // Capri si è spento: si spegne anche il gioco
