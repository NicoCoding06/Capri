#!/usr/bin/env node
// Capri Server: tutto Capri su un tuo dispositivo (tablet Android con Termux, Raspberry Pi, PC).
// Nessun cloud: dati, allegati, musica, notifiche e calendario restano qui.
// Si raggiunge da fuori casa solo dai tuoi dispositivi, tramite Tailscale (rete privata cifrata).
//
// Uso:
//   node server/capri-server.mjs                 avvia il server (porta 8080)
//   node server/capri-server.mjs --importa       copia qui tutti i dati da Supabase (una volta sola)
//   node server/capri-server.mjs --password      imposta o cambia la password di accesso
// Opzioni: --porta N  --dati CARTELLA  --musica CARTELLA  --senza-musica  --indirizzo https://…ts.net

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import zlib from 'node:zlib';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import dgram from 'node:dgram';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHash, createHmac, createCipheriv, createDecipheriv } from 'node:crypto';
import { sendNotification } from './webpush.mjs';
import { findRecording, coverArt, fpcalc, acoustid, artistTags, artistCard } from './musicbrainz.mjs';
import { family, pickFamily, famList, artMain } from './generi.mjs';
import { parseQuick } from './quick.mjs';
import { qrSvg } from './qr.mjs';
import { ruleClean, splitArtist } from './nomi.mjs';
import { createLibrary, BOOK_EXT } from './libri.mjs';
import { createMcp } from './mcp.mjs';
import { NT_TIPI, ntRender, ntTplOf } from './notifiche.mjs';
import { createGiochi, GIOCHI as GIOCHI_ELENCO } from './giochi.mjs';
import { collaudo } from './giochi-prova.mjs';
import { createRizzler, funnelSu } from './rizzler-ponte.mjs';
import { azione as tkAzione, dopo as tkDopo } from './ticket.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..');
const ARGS = process.argv.slice(2);
const opt = (n, d) => { const i = ARGS.indexOf(n); return i >= 0 && ARGS[i + 1] && !ARGS[i + 1].startsWith('--') ? ARGS[i + 1] : d; };
const has = (n) => ARGS.includes(n);
const HOME = os.homedir();
const TERMUX = (process.env.PREFIX || '').includes('com.termux');
const DATA = path.resolve(opt('--dati', process.env.CAPRI_DATI || path.join(HOME, 'capri-dati')));
const PORT = +opt('--porta', process.env.CAPRI_PORTA || 8080);
const MUSIC_PORT = 47123;
const LAN_PORT = +opt('--porta-casa', process.env.CAPRI_PORTA_CASA || 8081); // accesso diretto dalla rete di casa, senza VPN
const LAN_ON = !has('--senza-casa');
const SUPA = { url: process.env.CAPRI_SUPABASE_URL || 'https://vwprxhnprbbjfwgkrciy.supabase.co', key: 'sb_publishable_cccF3AAYDzOD7IdZgmlt6g_PWwMdBAu' };
const VERSION = '1.1';
const STARTED = Date.now();
// impronta della versione del sito: se cambia mentre una pagina è aperta, la pagina propone di ricaricarsi
const SITE_VER = (() => { try { return createHash('sha1').update(fs.readFileSync(path.join(SITE, 'index.html'))).digest('hex').slice(0, 12); } catch (e) { return ''; } })();
const BUILD = (() => { try { return fs.readFileSync(path.join(SITE, 'server', 'versione.txt'), 'utf8').trim(); } catch (e) { return ''; } })();

await import(pathToFileURL(path.join(SITE, 'digest.js')).href);
const { forSlot, slots: slotsOf, rome, ALL } = globalThis.CapriDigest;
const { buildICS } = await import(pathToFileURL(path.join(SITE, '.github', 'scripts', 'ics.mjs')).href);

const log = (...a) => console.log(new Date().toLocaleTimeString('it-IT'), ...a);
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const now = () => Date.now();

// ------------------------------------------------------------------ archivio (un file JSON, salvato in modo sicuro)
fs.mkdirSync(path.join(DATA, 'allegati'), { recursive: true, mode: 0o700 });
const DB_FILE = path.join(DATA, 'capri.json');
let DB = { v: 1, user: null, docs: {}, sessions: {}, meta: {} };
try { DB = { ...DB, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; } catch (e) { if (e.code !== 'ENOENT') { console.error('Archivio illeggibile:', e.message); process.exit(1); } }
let saveT = null, saving = Promise.resolve(), wN = 0, saveAt = 0, STOP = false;
// 22 dic: con modifiche continue (una ogni meno di 0,4 s) il rinvio ripartiva sempre da capo e su disco non arrivava niente: ora al massimo 2 s
// dalla prima modifica non ancora scritta (saveAt, 0 = tutto scritto). Se la scrittura non riesce (disco pieno) si riprova dopo 30 s.
function save(soon = 400) {
  if (!saveAt) saveAt = Date.now();
  clearTimeout(saveT);
  saveT = setTimeout(() => { writeDb().catch((e) => { log('⚠ Salvataggio non riuscito:', e.message); saveAt = 0; save(30000); }); }, Math.min(soon, Math.max(0, saveAt + 2000 + (soon > 2000 ? soon : 0) - Date.now())));
}
// un salvataggio alla volta (in fila), e ogni copia provvisoria ha un nome suo: prima due salvataggi insieme usavano lo stesso
// capri.json.tmp e il secondo non lo trovava più (ENOENT), per esempio con  --indirizzo … --imposta  o col server acceso insieme all'installatore
function writeDb() { saving = saving.catch(() => {}).then(writeDbNow); return saving; }
async function writeDbNow() {
  const tmp = `${DB_FILE}.${process.pid}.${++wN}.tmp`;
  try {
    const fh = await fsp.open(tmp, 'w', 0o600);
    try { saveAt = 0; await fh.writeFile(JSON.stringify(DB)); await fh.sync(); } finally { await fh.close(); }
    await fsp.rename(tmp, DB_FILE);
  } catch (e) { fsp.unlink(tmp).catch(() => {}); throw e; }
}
const col = (c) => (DB.docs[c] = DB.docs[c] || {});
const getDoc = (c, id) => (DB.docs[c] || {})[id];

// ------------------------------------------------------------------ tempo reale (Server-Sent Events)
const clients = new Set();
function broadcast(ev) {
  const line = 'data: ' + JSON.stringify(ev) + '\n\n';
  // 23 dic: una sessione chiusa (Esci, password cambiata) non riceve più niente, anche se la pagina è rimasta aperta: prima il controllo era solo all'apertura
  for (const c of clients) { if (c.skey && !DB.sessions[c.skey]) { clients.delete(c); try { c.end(); } catch (e) {} continue; } try { c.write(line); } catch (e) { clients.delete(c); } }
}
function setDoc(c, id, data, quiet, soloMemoria) {
  const had = id in col(c);
  col(c)[id] = data; if (!soloMemoria) save();
  if (!quiet) broadcast({ eventType: had ? 'UPDATE' : 'INSERT', new: { coll: c, id, data }, old: { coll: c, id } });
}
function delDoc(c, id) {
  if (!DB.docs[c] || !(id in DB.docs[c])) return;
  delete DB.docs[c][id]; save();
  broadcast({ eventType: 'DELETE', new: {}, old: { coll: c, id } });
}
// battito ogni 20 s come messaggio vero: il telefono così si accorge se il collegamento è morto in silenzio (succede dopo lo standby)
setInterval(() => { for (const c of clients) { try { c.write('data: {"eventType":"PING"}\n\n'); } catch (e) { clients.delete(c); } } }, 20000);

// ------------------------------------------------------------------ accesso
function hashPw(pw, salt = randomBytes(16).toString('hex')) { return { salt, hash: scryptSync(pw, salt, 64).toString('hex') }; }
function checkPw(pw) {
  if (!DB.user || !DB.user.hash) return false;
  const h = scryptSync(String(pw), DB.user.salt, 64);
  return timingSafeEqual(h, Buffer.from(DB.user.hash, 'hex'));
}
const SESSION_DAYS = 30;
function newSession(req) {
  const tok = randomBytes(32).toString('base64url');
  DB.sessions[sha(tok)] = { exp: now() + SESSION_DAYS * 864e5, at: now(), ua: String(req.headers['user-agent'] || '').slice(0, 120) };
  save(); return tok;
}
function cookies(req) { const o = {}; for (const p of String(req.headers.cookie || '').split(';')) { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } return o; }
function session(req) {
  const t = cookies(req).capri_s; if (!t) return null;
  const s = DB.sessions[sha(t)]; if (!s) return null;
  if (s.exp < now()) { delete DB.sessions[sha(t)]; save(); return null; }
  return { key: sha(t), ...s };
}
// ------------------------------------------------------------------ da dove arriva la richiesta (un solo indirizzo per tutto)
// lan = Wi-Fi di casa sulla porta 8081 · tailnet = dispositivo con Tailscale (intestazione aggiunta da «tailscale serve», non falsificabile)
// casa = da internet ma dallo stesso IP pubblico del tablet · internet = da fuori senza Tailscale (Funnel): serve anche il codice a 6 cifre
let HOMEIP = { ip: '', at: 0 };
async function homeIpRefresh() {
  try { const r = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(10000) }); const j = await r.json(); if (j && j.ip) HOMEIP = { ...HOMEIP, ip: String(j.ip), at: now() }; }
  catch (e) { /* senza rete: resta l'ultimo noto */ }
  // con IPv6 ogni dispositivo di casa ha un indirizzo diverso ma lo stesso prefisso /64
  try { const r = await fetch('https://api6.ipify.org?format=json', { signal: AbortSignal.timeout(10000) }); const j = await r.json(); if (j && /:/.test(j.ip || '')) HOMEIP = { ...HOMEIP, v6: v6net(j.ip) }; }
  catch (e) { /* niente IPv6: va bene così */ }
}
// 21 dic: espande gli IPv6 abbreviati («::») prima di prendere il prefisso /64, così due reti diverse non si confondono
const v6full = (ip) => { ip = String(ip).toLowerCase().replace(/^\[|\]$/g, '').split('%')[0]; const [a, b] = ip.includes('::') ? ip.split('::') : [ip, null]; const A = a ? a.split(':') : [], B = b ? b.split(':') : []; const fill = b === null ? [] : Array(Math.max(0, 8 - A.length - B.length)).fill('0'); return [...A, ...fill, ...B].map((g) => g.padStart(4, '0')); };
const v6net = (ip) => v6full(ip).slice(0, 4).join(':');
// 21 dic: l'indirizzo del visitatore è l'ULTIMO di X-Forwarded-For, quello scritto dal proxy più vicino (Tailscale).
// I primi elementi li può scrivere chiunque: usarli permetteva di fingersi «da casa» o di aggirare il limite dei tentativi.
const fwdIp = (req) => { const l = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean); return l.length ? l[l.length - 1] : ''; };
function origin(req) {
  if (req.lan) return 'lan';
  if (req.headers['tailscale-user-login']) return 'tailnet';
  const xff = fwdIp(req);
  if (!xff) return req.headers['x-forwarded-host'] || req.headers['x-forwarded-proto'] ? 'internet' : 'locale'; // senza proxy = dal tablet stesso
  const ipx = xff.replace(/^::ffff:/, '');
  if ((HOMEIP.ip && ipx === HOMEIP.ip) || (HOMEIP.v6 && ipx.includes(':') && v6net(ipx) === HOMEIP.v6)) return 'casa';
  return 'internet';
}
const trusted = (req) => origin(req) !== 'internet';

// ------------------------------------------------------------------ verifica in due passaggi (TOTP, RFC 6238) per chi entra da internet
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32enc = (buf) => { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return out; };
const b32dec = (str) => { let bits = ''; for (const c of String(str).replace(/=+$/, '').toUpperCase()) { const v = B32.indexOf(c); if (v >= 0) bits += v.toString(2).padStart(5, '0'); } const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); };
function totpAt(secret, counter) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', b32dec(secret)).update(msg).digest(), o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}
function totpCheck(secret, code, lastKey) {
  code = String(code || '').replace(/\s/g, ''); if (!/^\d{6}$/.test(code) || !secret) return false;
  const c = Math.floor(now() / 30000);
  for (const d of [0, -1, 1]) if (totpAt(secret, c + d) === code) {
    if (lastKey) { const last = DB.meta[lastKey] || 0; if (c + d <= last) return false; DB.meta[lastKey] = c + d; save(); } // stesso codice non due volte
    return true;
  }
  return false;
}
const tfa = () => DB.meta.totp || {};

const tries = new Map();
function tooMany(ip) {
  const t = (tries.get(ip) || []).filter((x) => x > now() - 10 * 60e3);
  tries.set(ip, t); return t.length >= 8;
}
// 21 dic: oltre al limite per indirizzo, un limite complessivo per tutti i tentativi da internet (30 in 10 minuti)
// Non blocca (altrimenti chiunque potrebbe chiudere fuori Nico): oltre 30 errori in 10 minuti ogni tentativo da internet aspetta 3 secondi.
const NET = '*internet-pw';
function netSlow(req) { if (origin(req) !== 'internet') return 0; const t = (tries.get(NET) || []).filter((x) => x > now() - 10 * 60e3); tries.set(NET, t); return t.length >= 30 ? 3000 : 0; }
function netFail(req) { if (origin(req) === 'internet') (tries.get(NET) || tries.set(NET, []).get(NET)).push(now()); }
// 5) pulizia dei contatori vecchi, così la mappa non cresce per sempre
setInterval(() => { const lim = now() - 10 * 60e3; for (const [k, t] of tries) if (!t.some((x) => x > lim)) tries.delete(k); }, 10 * 60e3).unref();

// ------------------------------------------------------------------ utilità HTTP
const MIME = { '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.py': 'text/plain; charset=utf-8', '.sql': 'text/plain; charset=utf-8', '.bat': 'text/plain; charset=utf-8', '.ics': 'text/calendar; charset=utf-8', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.zip': 'application/zip' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' };
// errori di rete spiegati in italiano: «fetch failed» o «ENOTFOUND» non dicono niente a chi usa Capri
function netMsg(e) {
  const m = String((e && (e.cause && e.cause.code)) || (e && e.name) || '') + ' ' + String((e && e.message) || '');
  if (/TimeoutError|AbortError|timed? ?out/i.test(m)) return 'il servizio ci mette troppo a rispondere, riprova tra poco';
  if (/fetch failed|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH/i.test(m)) return 'il tablet non riesce a raggiungere internet (o il servizio è fermo)';
  return (e && e.message) || 'errore sconosciuto';
}
function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  const b = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(b), 'Cache-Control': 'no-store', ...SEC, ...extra });
  res.end(b);
}
const fail = (res, code, message) => send(res, code, { message, error: message });
function readBody(req, limit = 2e6) {
  return new Promise((ok, ko) => {
    const parts = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { ko(Object.assign(new Error('troppo grande'), { code: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts))); req.on('error', ko);
  });
}
function perfRead() { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'fluidita.json'), 'utf8')) || {}; } catch (e) { return {}; } }
// un corpo «null» o un numero è JSON valido ma non è una richiesta: vale come vuoto
async function readJson(req, limit) { const b = await readBody(req, limit); try { const j = b.length ? JSON.parse(b) : {}; return j && typeof j === 'object' ? j : {}; } catch (e) { throw Object.assign(new Error('JSON non valido'), { code: 400 }); } }

// ------------------------------------------------------------------ file del sito
const STATIC = /^\/(index\.html|digest\.js|sw\.js|capri-local\.js|manifest\.webmanifest|icon[\w.-]*\.(?:png|svg)|apple-touch-icon\.png|badge-96\.png|vendor\/[\w.-]+\.m?js|vendor\/pdf-fonts\/[\w.-]+\.(?:pfb|ttf)|vendor\/caratteri\/[\w.-]+\.(?:woff2|txt)|vendor\/sveglio\.mp4|ospite\/index\.html|rizzler\/(?:volti\.svg|icona\.png|pose\/vince\.svg)|iphone\/[\w.-]+\.(?:js|sql)|musica\/[\w.-]+\.(?:py|sql))$/;
// compressione: le pagine e i dati viaggiano compressi (brotli/gzip) e le pagine già scaricate non si riscaricano (ETag → 304)
const ZC = new Map();
function enc(req) { const a = String(req.headers['accept-encoding'] || ''); return /\bbr\b/.test(a) ? 'br' : /\bgzip\b/.test(a) ? 'gzip' : ''; }
function zip(buf, e) { return e === 'br' ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : zlib.gzipSync(buf, { level: 6 }); }
// file statici (giro 9): la prima risposta usa la compressione veloce, intanto in sottofondo si prepara quella massima
// (brotli 11: index.html da ~210 a ~186 KB) che sostituisce la copia in cache ZC: chi apre Capri da fuori casa scarica meno
function zipBest(key, c, raw) { zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }, (err, z) => { const cur = ZC.get(key); if (!err && cur && cur.tag === c.tag && z.length < cur.body.length) cur.body = z; }); }
function sendZ(req, res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  const b = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)), e = enc(req);
  if (!e || b.length < 2048) return send(res, code, b, type, extra);
  const z = zip(b, e); res.writeHead(code, { 'Content-Type': type, 'Content-Length': z.length, 'Content-Encoding': e, Vary: 'Accept-Encoding', 'Cache-Control': 'no-store', ...SEC, ...extra }); res.end(z);
}
async function serveStatic(req, res, p) {
  if (p === '/' || p === '') p = '/index.html';
  if (p === '/ospite') { res.writeHead(302, { Location: 'ospite/', ...SEC }); res.end(); return true; }
  if (p === '/ospite/') p = '/ospite/index.html';
  if (p === '/config.js') { send(res, 200, `window.CAPRI_CONFIG={local:true,url:location.origin,key:'locale',server:${JSON.stringify(VERSION)}};\n`, MIME['.js']); return true; }
  if (!STATIC.test(p)) return false;
  const f = path.join(SITE, decodeURIComponent(p));
  try {
    const st = await fsp.stat(f), type = MIME[path.extname(f)] || 'application/octet-stream', e = /^(text|application\/(javascript|json|manifest))|svg/.test(type) ? enc(req) : '';
    const tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}${e ? '-' + e : ''}"`;
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-cache', ...SEC }); res.end(); return true; }
    let c = ZC.get(f + e);
    if (!c || c.tag !== tag) { const raw = await fsp.readFile(f); c = { tag, body: e && raw.length > 1024 ? zip(raw, e) : raw, z: e && raw.length > 1024 }; ZC.set(f + e, c); if (c.z && e === 'br' && raw.length > 32768) zipBest(f + e, c, raw); }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': c.body.length, 'Cache-Control': 'no-cache', ETag: tag, ...(c.z ? { 'Content-Encoding': e, Vary: 'Accept-Encoding' } : {}), ...SEC });
    res.end(req.method === 'HEAD' ? undefined : c.body);
  } catch (e) { fail(res, 404, 'non trovato'); }
  return true;
}

// ------------------------------------------------------------------ OSPITE (31 dic): la partita del gioco, uguale su tutti i dispositivi
// File a parte, fuori da DB: pesa e cambia spesso, così non passa da /api/docs né dagli eventi in tempo reale. Vince l'ultima azione (stamp);
// quando comincia una partita nuova (born diverso) quella di prima resta in «prima».
const OSP_F = path.join(DATA, 'ospite.json'); let OSP = null, ospW = Promise.resolve();
function ospRead() { if (!OSP) try { OSP = JSON.parse(fs.readFileSync(OSP_F, 'utf8')); } catch (e) { OSP = {}; if (e.code !== 'ENOENT') { log('⚠ OSPITE: partita illeggibile, la metto da parte:', e.message); try { fs.renameSync(OSP_F, OSP_F + '.rotto'); } catch (x) {} } } return OSP; }
async function ospiteApi(req, res, u, m) {
  if (m === 'GET') { const c = ospRead().ora || null; if (c && u.searchParams.get('da') === String(c.stamp)) return send(res, 200, { uguale: true }); return sendZ(req, res, 200, JSON.stringify(c)); }
  const b = await readJson(req), o = ospRead(), n = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
  if (typeof b.s !== 'string' || b.s.length < 20 || b.s[0] !== '{' || !n(b.stamp)) return fail(res, 400, 'partita non valida');
  // un orologio avanti non deve bloccare gli altri dispositivi
  const stamp = Math.min(n(b.stamp), now() + 60e3);
  if (o.ora && o.ora.stamp > stamp) return fail(res, 409, 'c’è una partita più recente');
  if (o.ora && o.ora.born !== n(b.born)) o.prima = o.ora;
  o.ora = { s: b.s, stamp: n(b.stamp) > stamp ? stamp : n(b.stamp), born: n(b.born), dev: String(b.dev || '').slice(0, 20) };
  ospW = ospW.catch(() => {}).then(async () => { await fsp.writeFile(OSP_F + '.tmp', JSON.stringify(OSP), { mode: 0o600 }); await fsp.rename(OSP_F + '.tmp', OSP_F); });
  await ospW; return send(res, 200, { ok: true });
}

// ------------------------------------------------------------------ allegati
const okPath = (p) => typeof p === 'string' && /^[\w-]{1,80}\/[\w.\-]{1,160}$/.test(p) && !p.includes('..');
const fileOf = (p) => path.join(DATA, 'allegati', p);

// ------------------------------------------------------------------ Siri e widget (stessa logica della funzione SQL capri_api)
function romeToday() { return rome(new Date()).today; }
// chiave personale di widget e Siri (doc apitoken/main), confrontata a tempo costante
function apiTokenOk(given) {
  const tok = String((getDoc('apitoken', 'main') || {}).token || ''); given = String(given || '');
  if (tok.length < 32 || given.length < 32 || given.length > 200) return false;
  const h = (x) => createHash('sha256').update(x).digest(); // impronte di lunghezza fissa: niente errori con caratteri non ASCII, niente indizi sulla lunghezza
  return timingSafeEqual(h(given), h(tok));
}
// 21 dic: dati in più per i widget Quaderno (solo lettura): appuntamenti, giorni di fila del Diary, brano, frase del giorno, quaderni
const FRASI = ['Piove piano. Passerà.', 'Anche oggi, un passo alla volta.', 'Le cose piccole contano lo stesso.', 'Il cielo non ha fretta. Nemmeno tu.',
  'Una pagina storta resta una pagina scritta.', 'Bevi un po\' d\'acqua e respira.', 'Le nuvole tornano sempre, e se ne vanno sempre.', 'Va bene anche andare piano.',
  'Stasera la luna è un po\' più gialla.', 'Ricordati di guardare fuori dalla finestra.', 'Non tutto va finito oggi.', 'Il quaderno aspetta, senza giudicare.',
  'Un caffè, una riga, e si ricomincia.', 'Le periferie hanno tramonti migliori.'];
const BRANO = { at: 0, lib: null };
async function branoOra() {
  const pl = getDoc('music', 'plays') || {}; let best = null;
  for (const [id, v] of Object.entries(pl.ids || {})) if (Array.isArray(v) && +v[1] && (!best || +v[1] > best[1])) best = [id, +v[1]];
  if (!best || now() - best[1] > 10 * 60000) return null; // solo se l'ultimo ascolto è di pochi minuti fa
  try {
    if (!BRANO.lib || now() - BRANO.at > 30 * 60000) {
      const lib = await Promise.race([musicLib(), new Promise((_, ko) => setTimeout(() => ko(new Error('lenta')), 3000))]);
      Object.assign(BRANO, { at: now(), lib: Object.fromEntries(lib.map((t) => [t.i, t])) });
    }
  } catch (e) { return null; }
  const t = BRANO.lib[best[0]]; return t ? { t: String(t.t || ''), a: String(t.aa || t.a || ''), at: best[1] } : null;
}
function quaderniNomi() {
  const cfg = getDoc('config', 'main') || {}, out = [];
  for (const c of cfg.dcats || []) if (c && c.n && !out.includes(c.n)) out.push(String(c.n));
  for (const n of Object.values(DB.docs.note || {})) if (n && n.fald && !out.includes(n.fald)) out.push(String(n.fald));
  return out.filter((n) => n !== 'Manuale networking');
}
async function capriApi(b) {
  if (!apiTokenOk(b.p_token)) throw Object.assign(new Error('token non valido'), { code: 400 });
  const today = romeToday();
  if (b.p_action === 'riepilogo') {
    const L = (c) => Object.values(DB.docs[c] || {});
    const cfg = getDoc('config', 'main') || {};
    const doy = Math.floor((Date.parse(today) - Date.parse(today.slice(0, 4) + '-01-01')) / 864e5);
    return {
      oggi: today,
      tickets: L('tickets').filter((t) => t && t.status !== 'fatto').map((t) => ({ title: t.title, urg: t.urg, due: t.due, time: t.time || '', cat: t.cat, num: t.num || null })),
      eventi: L('eventi').filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && e.date >= today)
        .sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || ''))).slice(0, 6)
        .map((e) => ({ title: String(e.title || 'Appuntamento'), date: e.date, time: /^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '', luogo: String(e.luogo || '').slice(0, 60) })),
      streak: diaryStreak(today),
      brano: await branoOra(),
      frase: FRASI[doy % FRASI.length],
      quaderni: quaderniNomi(),
      spese: [],
      abbonamenti: [],
      config: { name: cfg.name, sbudget: cfg.sbudget, scats: cfg.scats, tcats: cfg.tcats, dcats: cfg.dcats },
    };
  }
  if (b.p_action !== 'aggiungi') throw Object.assign(new Error('azione non valida'), { code: 400 });
  return capriAdd(b);
}
// aggiunge ticket, note, appunti e link: lo usano Siri/widget (capriApi) e il connettore Claude (server/mcp.mjs)
async function capriAdd(b) {
  const today = romeToday(), ms = now();
  const testo = String(b.p_testo || '').trim(), id = 'ip' + randomBytes(7).toString('hex');
  let c, data, num;
  if (b.p_tipo === 'spesa') throw Object.assign(new Error('Le spese sono state tolte da Capri'), { code: 400 }); // Finanze tolta (8 dic)
  if (b.p_tipo === 'ticket') {
    if (!testo) throw Object.assign(new Error('testo mancante'), { code: 400 });
    num = Math.max(0, ...Object.values(DB.docs.tickets || {}).map((t) => +t.num || 0), ...Object.values(DB.docs.cestino || {}).filter((x) => x && x.coll === 'tickets' && x.data).map((x) => +x.data.num || 0)) + 1; // anche quelli nel Cestino: niente #N doppi
    // anche da Siri si può dire «pagare il bollo venerdì alle 15, urgente»: giorno, ora, urgenza e #categoria vengono capiti
    const qp = parseQuick(testo, ((getDoc('config', 'main') || {}).tcats) || []);
    c = 'tickets'; data = { title: qp.title || testo, cat: String(b.p_categoria || '').trim() || qp.cat || '', urg: Math.min(4, Math.max(1, Math.round(+b.p_importo || qp.urg || 2))), status: 'aperto',
      due: /^\d{4}-\d{2}-\d{2}$/.test(b.p_extra || '') ? b.p_extra : qp.due || '', desc: '', att: [], notes: [{ t: ms, x: b.p_src === 'claude' ? 'Creato da Claude (connettore)' : "Creato dall'iPhone" }], created: ms, upd: ms, num };
    if (qp.time) data.time = qp.time; if (qp.rep) data.rep = qp.rep;
  } else if (b.p_tipo === 'nota') {
    if (!testo) throw Object.assign(new Error('testo mancante'), { code: 400 });
    c = 'note'; data = { title: '', body: testo, kind: 'testo', items: [], color: '#22d3ee', pin: false, created: ms, upd: ms };
  } else if (b.p_tipo === 'diary') {
    if (!testo) throw Object.assign(new Error('testo mancante'), { code: 400 });
    c = 'diary'; data = { title: testo, body: String(b.p_extra || ''), cat: String(b.p_categoria || '').trim(), tags: [], date: today, pin: false, created: ms, upd: ms };
  } else if (b.p_tipo === 'link') {
    const url = (testo.match(/https?:\/\/\S+/) || [])[0]; if (!url) throw Object.assign(new Error('nessun link'), { code: 400 });
    return { ok: true, tipo: 'link', ...(await letturaAdd(url)) };
  } else throw Object.assign(new Error('tipo non valido'), { code: 400 });
  setDoc(c, id, data);
  return { ok: true, tipo: b.p_tipo, id, num: num ?? null };
}

// 21 dic: «Condividi su Capri» dall'iPhone (Scriptable): una foto diventa una nota con allegato, in un quaderno o in Sparsi.
// Stessa chiave del widget (intestazione X-Capri-Token, controllata prima di leggere il corpo) + X-Capri: 1. Corpo = byte dell'immagine.
const FOTO_T = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/webp': 'webp' };
const fotoOk = (b, t) => t === 'image/jpeg' ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff : t === 'image/png' ? b.slice(0, 4).toString('hex') === '89504e47'
  : t === 'image/webp' ? b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' : t === 'image/heic' ? b.slice(4, 8).toString() === 'ftyp' && ['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1'].includes(b.slice(8, 12).toString()) : false;
const FOTO_LIM = { n: 0, t: [] };
async function capriFoto(req, u) {
  if (req.method !== 'POST') throw Object.assign(new Error('metodo non valido'), { code: 405 });
  if (req.headers['x-capri'] !== '1') throw Object.assign(new Error('richiesta non valida'), { code: 403 });
  if (!apiTokenOk(req.headers['x-capri-token'])) throw Object.assign(new Error('token non valido'), { code: 400 });
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase(), ext = FOTO_T[type];
  if (!ext) throw Object.assign(new Error('serve una foto (jpeg, png, heic, webp)'), { code: 415 });
  // 21 dic: al massimo 60 foto all'ora, 2 caricamenti insieme, e almeno 1 GB libero sul tablet
  FOTO_LIM.t = FOTO_LIM.t.filter((x) => x > now() - 3600e3);
  if (FOTO_LIM.t.length >= 60 || FOTO_LIM.n >= 2) throw Object.assign(new Error('Troppe foto: riprova tra poco'), { code: 429 });
  try { const st = await fsp.statfs(DATA); if (st.bavail * st.bsize < 1024 ** 3) throw Object.assign(new Error('Spazio quasi finito sul tablet'), { code: 507 }); } catch (e) { if (e.code === 507) throw e; }
  FOTO_LIM.n++; FOTO_LIM.t.push(now());
  let data; try { data = await readBody(req, 25 * 1048576); } finally { FOTO_LIM.n--; }
  if (data.length < 16 || !fotoOk(data, type)) throw Object.assign(new Error('il file non è una foto valida'), { code: 400 });
  const q = String(u.searchParams.get('quaderno') || '').trim().slice(0, 80);
  if (q && !quaderniNomi().includes(q)) throw Object.assign(new Error('quaderno non trovato'), { code: 400 });
  const testo = String(u.searchParams.get('testo') || '').trim().slice(0, 2000), ms = now(), id = 'ip' + randomBytes(7).toString('hex');
  const dir = /^[\w-]{1,80}$/.test(String((DB.user || {}).id || '')) ? DB.user.id : 'iphone', name = 'foto-' + romeToday() + '-' + randomBytes(3).toString('hex') + '.' + ext;
  const fp = dir + '/' + id + '-' + name; if (!okPath(fp)) throw Object.assign(new Error('nome file non valido'), { code: 400 });
  await fsp.mkdir(path.dirname(fileOf(fp)), { recursive: true });
  await fsp.writeFile(fileOf(fp), data, { mode: 0o600, flag: 'wx' });
  const nota = { title: testo.split('\n')[0].slice(0, 120) || 'Foto dall\'iPhone', body: testo.includes('\n') ? testo : '', kind: 'testo', items: [], color: '#22d3ee', pin: false,
    att: [{ p: fp, name, size: data.length, type, at: ms }], created: ms, upd: ms };
  if (q) nota.fald = q;
  setDoc('note', id, nota); log('📷 Foto condivisa dall\'iPhone', q ? '→ ' + q : '→ Sparsi');
  return { ok: true, id, quaderno: q || 'Sparsi' };
}

// sezione Manga tolta su richiesta (8 dic): cancello i capitoli eventualmente scaricati
fs.rm(path.join(DATA, 'manga'), { recursive: true, force: true }, () => {});
if (DB.docs && DB.docs.manga) { delete DB.docs.manga; save(); } // e la cronologia di lettura

// ------------------------------------------------------------------ Capri come connettore per Claude (MCP)
const MCP = createMcp({ docs: () => DB.docs, meta: () => DB.meta, add: capriAdd, today: romeToday, log, save });

// ------------------------------------------------------------------ frase con Claude (solo se Nico la accende)

// ------------------------------------------------------------------ aggiornamento automatico (al posto di «capri aggiorna»)
// Ogni ora (dalle 8 alle 23) il tablet chiede a GitHub qual è l'ultima versione di Capri. Se è nuova e nessuno sta ascoltando musica
// o scaricando, lancia server/aggiorna-auto.sh staccato dal server (che verrà riavviato): scarica, controlla, scambia le cartelle,
// riavvia e, se la versione nuova non risponde, rimette quella di prima. Il risultato torna in aggiornamento.json.
const UPD = { busy: false, audio: 0, timer: null };
const UPD_API = process.env.CAPRI_UPD_API || 'https://api.github.com/repos/NicoCoding06/Capri/commits/main';
const UPD_TAR = process.env.CAPRI_UPD_TAR || 'https://codeload.github.com/NicoCoding06/Capri/tar.gz/';
const updCfg = () => (DB.meta.autoUp = DB.meta.autoUp || { on: true });
function updReadResult() { // esito dell'ultimo aggiornamento (scritto dallo script, letto al riavvio)
  try {
    const r = JSON.parse(fs.readFileSync(path.join(DATA, 'aggiornamento.json'), 'utf8')), c = updCfg();
    if (!r || !r.at || r.at <= (c.lastAt || 0)) return;
    c.lastAt = r.at; c.last = { at: r.at, ok: !!r.ok, msg: String(r.msg || '').slice(0, 200), sha: r.sha };
    if (r.ok) { c.sha = r.sha; delete c.bad; } else c.bad = r.sha; // una versione che non parte non si riprova (aspetta la successiva)
    save();
  } catch (e) { /* nessun aggiornamento automatico ancora */ }
}
function updWhyWait() {
  if (now() - UPD.audio < 3 * 60e3) return 'stai ascoltando musica';
  if (YT.jobs.some((j) => !['fatto', 'errore'].includes(j.st))) return 'sta scaricando musica';
  if (GIOCHI.aperta()) return 'la sala giochi è aperta';
  if (CV.run || GN.run || ID.run || NM.run) return 'sta sistemando la libreria musicale';
  return '';
}
async function updCheck(force) {
  updReadResult(); // il server nuovo parte prima che lo script scriva l'esito: lo rileggo a ogni controllo
  const c = updCfg();
  if ((!c.on && !force) || UPD.busy) return c;
  if (!TERMUX && !process.env.CAPRI_UPD_PROVA) return c; // solo sul tablet (sul PC di prova non si tocca niente)
  const h = rome(new Date()).hour;
  if (!force && (h < 8 || h > 23)) return c;
  let sha = '';
  try { sha = (await (await fetch(UPD_API, { headers: { Accept: 'application/vnd.github.sha', 'User-Agent': 'Capri' }, signal: AbortSignal.timeout(15000) })).text()).trim(); } catch (e) { c.err = 'GitHub non risponde'; return c; }
  c.checked = now(); c.latest = sha; delete c.err;
  if (!/^[0-9a-f]{40}$/.test(sha) || sha === c.sha || sha === c.bad) { delete c.wait; save(); return c; }
  const why = force ? '' : updWhyWait();
  if (why) { c.wait = why; save(); return c; }
  delete c.wait; UPD.busy = true; save(0);
  const script = path.join(DATA, 'aggiorna-auto.sh');
  fs.copyFileSync(path.join(HERE, 'aggiorna-auto.sh'), script); // copia fuori dalla cartella che verrà sostituita
  log('⬆ Aggiornamento automatico alla versione', sha.slice(0, 7));
  const ch = spawn('sh', [script, SITE, DATA, UPD_TAR + sha, sha], { detached: true, stdio: 'ignore', env: { ...process.env, CAPRI_PORTA: String(PORT) } });
  ch.unref();
  ch.on('exit', () => { UPD.busy = false; updReadResult(); }); // in prova il server non viene riavviato: leggo subito l'esito
  return c;
}
updReadResult(); setTimeout(updReadResult, 150e3);
setTimeout(() => updCheck().catch(() => {}), 5 * 60e3);
setInterval(() => updCheck().catch(() => {}), 60 * 60e3);

// ------------------------------------------------------------------ musica (programma Python sullo stesso dispositivo)
const COVER_DIR = path.join(DATA, 'copertine'); fs.mkdirSync(COVER_DIR, { recursive: true });
const MUSIC = { proc: null, ok: false, info: null, stop: has('--senza-musica') };
function musicKey() {
  let k = (getDoc('music', 'key') || {}).key;
  if (!k || k.length < 32) { k = 'mk_' + randomBytes(24).toString('base64url'); setDoc('music', 'key', { key: k, created: now() }); }
  return k;
}
const msig = (what, key) => { const e = Math.ceil(now() / 1000 / 21600) * 21600 + 21600; return `e=${e}&s=${createHmac('sha256', key).update(`${what}.${e}`).digest('base64url').slice(0, 32)}`; };
function musicFolder() { return opt('--musica', DB.meta.musicDir || (TERMUX ? path.join(HOME, 'storage', 'shared') : path.join(HOME, 'Music'))); }
function startMusic() {
  if (MUSIC.stop) return;
  const py = ['python3', 'python'].find((x) => { try { return require_which(x); } catch (e) { return false; } }) || 'python3';
  const args = [path.join(SITE, 'musica', 'capri-musica.py'), '--locale', '--avvio', '--riavvia', '--porta', String(MUSIC_PORT), '--chiave', musicKey(), '--cartella', musicFolder(), '--copertine', COVER_DIR];
  log('Avvio la musica:', musicFolder());
  try {
    MUSIC.proc = spawn(py, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    MUSIC.proc.stderr.on('data', (d) => { const s = String(d).trim(); if (s) log('[musica]', s.slice(0, 300)); });
    MUSIC.proc.on('exit', (code) => { MUSIC.proc = null; MUSIC.ok = false; if (!MUSIC.stop) { log('La musica si è fermata (' + code + '), la riavvio tra 20 s'); setTimeout(startMusic, 20000); } });
  } catch (e) { log('⚠ Python non trovato: la musica non parte (' + e.message + ')'); }
}
function require_which(x) { for (const d of String(process.env.PATH || '').split(path.delimiter)) { if (fs.existsSync(path.join(d, x))) return true; } return false; }
async function musicPing() {
  if (MUSIC.stop) return;
  try {
    const r = await fetch(`http://127.0.0.1:${MUSIC_PORT}/ping?${msig('ping', musicKey())}`, { signal: AbortSignal.timeout(4000) });
    const j = await r.json();
    if (!j.ok) throw new Error('firma');
    MUSIC.ok = true;
    const prev = getDoc('music', 'host') || {};
    const data = { url: '/musica-api', at: now(), info: { name: j.name, tracks: j.tracks, lib: j.at, v: j.v, os: TERMUX ? 'Android' : os.platform() } };
    const quiet = (prev.info || {}).lib === j.at && prev.url === data.url && now() - (MUSIC.sentAt || 0) < 55e3;
    if (!quiet) MUSIC.sentAt = now();
    // 22 dic: se cambia solo l'ora del segnale non riscrivo tutto l'archivio (era una scrittura ogni 30 s, giorno e notte)
    setDoc('music', 'host', data, quiet, prev.url === data.url && JSON.stringify(prev.info) === JSON.stringify(data.info));
    if (j.at && j.tracks && DB.meta.generiLib !== j.at && !GN.run && !GN.wait) { // libreria cambiata: tra un minuto classifico i brani nuovi
      GN.wait = setTimeout(() => { GN.wait = null; DB.meta.generiLib = j.at; save(); generiRun('nuovi').catch((e) => log('Generi:', e.message)); }, DB.meta.generiLib ? 60e3 : 90e3);
    }
    await musicDeletions();
  } catch (e) {
    if (MUSIC.ok) log('⚠ La musica non risponde');
    MUSIC.ok = false;
  }
}
// brani eliminati da Capri: li sposta nel cestino della cartella (e li rimette se li ripristini)
async function musicDeletions() {
  const want = Object.keys(((getDoc('music', 'deleted') || {}).ids) || {}).filter((x) => /^[0-9a-z]{1,16}$/.test(x)).sort();
  const done = DB.meta.musicDel || [];
  if (want.join() === done.join()) return;
  const k = musicKey(), hit = (kind, id) => fetch(`http://127.0.0.1:${MUSIC_PORT}/${kind}/${id}?${msig(kind + '.' + id, k)}`, { signal: AbortSignal.timeout(15000) });
  for (const id of want.filter((x) => !done.includes(x))) await hit('del', id).catch(() => {});
  for (const id of done.filter((x) => !want.includes(x))) await hit('restore', id).catch(() => {});
  DB.meta.musicDel = want; save();
}
function proxyMusic(req, res, rest) {
  if (rest.startsWith('/a/')) UPD.audio = now(); // qualcuno sta ascoltando: l'aggiornamento automatico aspetta
  const h = {};
  for (const k of ['range', 'if-range', 'if-none-match', 'if-modified-since']) if (req.headers[k]) h[k] = req.headers[k];
  const up = http.request({ host: '127.0.0.1', port: MUSIC_PORT, path: rest, method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: h }, (r) => {
    const out = { ...SEC };
    for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control', 'etag', 'last-modified']) if (r.headers[k]) out[k] = r.headers[k];
    // 16 dic: la libreria (JSON con tutti i brani) viaggiava senza compressione: con qualche migliaio di brani sono centinaia di KB.
    // Compressa (brotli veloce o gzip) pesa 6-10 volte meno: la musica si apre prima, soprattutto da fuori casa.
    const z = r.statusCode === 200 && /^\/library\b/.test(rest) && req.method !== 'HEAD' ? enc(req) : '';
    if (z) {
      delete out['content-length']; out['content-encoding'] = z; out.vary = 'Accept-Encoding'; res.writeHead(200, out);
      r.pipe(z === 'br' ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }) : zlib.createGzip({ level: 5 })).pipe(res); return;
    }
    res.writeHead(r.statusCode, out); r.pipe(res);
  });
  up.on('error', (e) => { log('⚠ Musica non raggiungibile:', e.code || e.message, rest.split('?')[0]); if (!res.headersSent) fail(res, 502, 'la musica non risponde'); else res.destroy(); });
  res.on('close', () => { if (!res.writableFinished) up.destroy(); }); // chiudo il file sul tablet solo se il telefono ha smesso di ascoltare
  up.end();
}

// ------------------------------------------------------------------ copertine leggere (miniature)
// Le copertine dentro i file musicali possono pesare diversi MB: mandarle al telefono così intasava il collegamento proprio mentre partiva
// il brano. Ora il tablet ne fa una miniatura JPEG (160 o 480 px, 15-60 KB) una volta sola, la tiene in ~/capri-dati/miniature e la
// manda con una cache lunga: la seconda volta il telefono non la chiede nemmeno.
const THUMB_DIR = path.join(DATA, 'miniature'); fs.mkdirSync(THUMB_DIR, { recursive: true });
const TH = { q: [], n: 0, busy: new Map() };
const thumbDrop = (id) => { for (const w of [160, 480]) fs.unlink(path.join(THUMB_DIR, `${id}-${w}.jpg`), () => {}); fs.unlink(path.join(THUMB_DIR, id + '.none'), () => {}); };
function thumbSigOk(id, q) {
  const e = +q.get('e') || 0, s = q.get('s') || '', t = now() / 1000;
  if (e < t - 60 || e > t + 3 * 86400) return false;
  const want = createHmac('sha256', musicKey()).update(`c.${id}.${e}`).digest('base64url').slice(0, 32);
  return /^[\w-]{32}$/.test(s) && timingSafeEqual(Buffer.from(s), Buffer.from(want));
}
function thumbJob(fn) { return new Promise((ok, ko) => { TH.q.push(() => fn().then(ok, ko)); thumbPump(); }); }
function thumbPump() { while (TH.n < 2 && TH.q.length) { const f = TH.q.shift(); TH.n++; f().finally(() => { TH.n--; thumbPump(); }); } }
async function thumbMake(id, w, q) {
  const dst = path.join(THUMB_DIR, `${id}-${w}.jpg`);
  const r = await fetch(`http://127.0.0.1:${MUSIC_PORT}/c/${id}?e=${q.get('e')}&s=${encodeURIComponent(q.get('s'))}`, { signal: AbortSignal.timeout(20000) });
  if (r.status === 404) { fs.writeFile(path.join(THUMB_DIR, id + '.none'), String(now()), () => {}); return null; }
  if (!r.ok) throw new Error('copertina ' + r.status);
  const img = Buffer.from(await r.arrayBuffer()), ff = ffmpegBin();
  if (!ff) { await fsp.writeFile(dst, img); return dst; } // senza ffmpeg: almeno non la rileggo dal file musicale ogni volta
  const src = dst + '.src';
  await fsp.writeFile(src, img);
  try { await run(ff, ['-y', '-loglevel', 'error', '-i', src, '-vf', `scale='min(${w},iw)':-2`, '-frames:v', '1', '-q:v', w > 200 ? '4' : '5', dst]); }
  catch (e) { await fsp.copyFile(src, dst); }
  finally { await fsp.unlink(src).catch(() => {}); }
  return dst;
}
async function coverThumb(req, res, id, q) {
  if (!/^[0-9a-f]{16}$/.test(id) || !thumbSigOk(id, q)) return fail(res, 403, 'firma non valida');
  const w = +q.get('w') >= 300 ? 480 : 160, dst = path.join(THUMB_DIR, `${id}-${w}.jpg`), tag = `"${id}-${w}"`;
  const head = { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=2592000, immutable', ETag: tag, ...SEC };
  if (req.headers['if-none-match'] === tag && fs.existsSync(dst)) { res.writeHead(304, head); return res.end(); }
  try {
    if (!fs.existsSync(dst)) {
      const none = path.join(THUMB_DIR, id + '.none');
      try { if (now() - fs.statSync(none).mtimeMs < 864e5) return fail(res, 404, 'nessuna copertina'); } catch (e) { /* mai cercata */ }
      const key = id + '-' + w; // due richieste uguali insieme = un solo lavoro
      if (!TH.busy.has(key)) TH.busy.set(key, thumbJob(() => thumbMake(id, w, q)).finally(() => TH.busy.delete(key)));
      if (!(await TH.busy.get(key))) return fail(res, 404, 'nessuna copertina');
    }
    const st = await fsp.stat(dst);
    res.writeHead(200, { ...head, 'Content-Length': st.size });
    fs.createReadStream(dst).pipe(res);
  } catch (e) { if (!res.headersSent) fail(res, 502, 'copertina non disponibile'); }
}

// ------------------------------------------------------------------ cerca e scarica canzoni (yt-dlp)
const YT = { jobs: [], busy: false, bin: null, js: null, ver: '', verAt: 0, upAt: 0 };
function ytBin() {
  if (YT.bin && fs.existsSync(YT.bin)) return YT.bin;
  for (const d of String(process.env.PATH || '').split(path.delimiter)) for (const n of ['yt-dlp', 'yt-dlp.exe']) { const f = path.join(d, n); if (fs.existsSync(f)) return (YT.bin = f); }
  return null;
}
// Da novembre 2025 YouTube nasconde i link audio dietro piccoli «indovinelli» in JavaScript: yt-dlp li risolve con gli script
// yt-dlp-ejs e un motore JavaScript esterno. Di serie cerca solo Deno (non c'è in Termux); Node invece c'è già (è lui che fa girare Capri),
// quindi lo indichiamo noi. Se mancano gli script installati con pip, yt-dlp li può prendere da GitHub (ejs:github).
// Le opzioni si aggiungono solo se la versione di yt-dlp le conosce, altrimenti un yt-dlp vecchio si rifiuterebbe di partire.
async function ytJsArgs() {
  if (YT.js) return YT.js;
  let h = ''; try { h = await run(ytBin(), ['--help'], { timeout: 30000 }); } catch (e) {}
  const a = [];
  if (/--js-runtimes/.test(h)) a.push('--js-runtimes', 'node:' + process.execPath);
  if (/--remote-components/.test(h)) a.push('--remote-components', 'ejs:github');
  YT.js = a; return a;
}
function ytVersion() {
  if (YT.ver && now() - YT.verAt < 3600e3) return YT.ver;
  YT.verAt = now(); const b = ytBin(); if (b) run(b, ['--version'], { timeout: 20000 }).then((v) => { YT.ver = v.trim().slice(0, 30); }).catch(() => {});
  return YT.ver || '';
}
// yt-dlp vecchio = YouTube non funziona più. Quando un download fallisce per un motivo «da aggiornamento», Capri aggiorna da solo
// yt-dlp e yt-dlp-ejs con pip (al massimo una volta ogni 6 ore) e riprova quel brano una volta.
const YT_STALE = /challenge|signature|nsig|format is not available|formats may be missing|missing a url|needs to be reloaded|JavaScript|Unable to extract|Unable to download API|Precondition|HTTP Error 403|player response|PO Token|po_token|SABR|no such option|unrecognized arguments/i;
async function ytSelfUpdate() {
  if (process.env.CAPRI_YT_NOUPD || now() - (YT.upAt || 0) < 30 * 60e3) return false;
  YT.upAt = now();
  const pip = ['pip', 'pip3'].map((n) => String(process.env.PATH || '').split(path.delimiter).map((d) => path.join(d, n)).find((f) => fs.existsSync(f))).find(Boolean);
  if (!pip) return false;
  const pipUp = async (...pkg) => { for (const extra of [[], ['--break-system-packages']]) { try { await run(pip, ['install', '-U', '--quiet', ...extra, ...pkg], { timeout: 5 * 60000 }); return true; } catch (e) { log('⚠ Aggiornamento di ' + pkg.join(' ') + ' non riuscito:', e.message); } } return false; };
  // --pre = versione «nightly»: quando YouTube cambia, le correzioni arrivano lì giorni prima della versione normale
  const ok = await pipUp('--pre', 'yt-dlp'); await pipUp('yt-dlp-ejs'); // gli script: se non si installano, yt-dlp li prende da GitHub
  if (ok) { YT.js = null; YT.bin = null; YT.ver = ''; YT.verAt = 0; log('🎵 yt-dlp aggiornato'); }
  return ok;
}
function ytWhy(m) {
  if (/Sign in to confirm|not a bot/i.test(m)) return 'YouTube chiede di dimostrare di non essere un robot: riprova tra un po\' (' + m + ')';
  if (/Video unavailable|Private video|removed/i.test(m)) return 'il video non è disponibile (' + m + ')';
  if (/download fermo|troppo tempo|timed out|Read timed out|bytes read/i.test(m)) return 'YouTube ha rallentato o interrotto il download: riprova tra qualche minuto (' + m + ')';
  if (YT_STALE.test(m)) return 'YouTube è cambiato: Capri prova ad aggiornare yt-dlp da solo, poi premi Riprova (' + m + ')';
  return m;
}
function ytFolder() {
  const base = musicFolder(), shared = path.join(HOME, 'storage', 'shared');
  return path.resolve(base) === path.resolve(shared) ? path.join(shared, 'Music', 'Capri') : path.join(base, 'Capri');
}
// stall: se il programma non scrive niente per tanti millisecondi lo fermo (un download bloccato a metà non finirebbe mai)
// ── Indirizzo pubblico ──
// Funnel di Tailscale = lo stesso indirizzo https di Capri raggiungibile da tutto internet (con password + codice a 6 cifre).
// «Sempre» = file $DATA/ovunque (come  capri ovunque, rimesso da boot e guardiano). A tempo = DB.meta.pubblico.until: lo spegne pubTick.
const TS = process.env.CAPRI_TAILSCALE || 'tailscale';
const PUB_OK = TERMUX || !!process.env.CAPRI_PUB_PROVA;
const pubFile = () => path.join(DATA, 'ovunque');
async function ts(args, timeout = 20000) {
  return new Promise((ok, ko) => {
    let out = ''; const pr = spawn(TS, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const t = setTimeout(() => pr.kill('SIGKILL'), timeout);
    pr.stdout.on('data', (d) => { out += d; }); pr.stderr.on('data', (d) => { out += d; });
    pr.on('error', (e) => { clearTimeout(t); ko(Object.assign(new Error('Tailscale non trovato su questo dispositivo'), { code: 503 })); });
    pr.on('close', (code) => { clearTimeout(t); ok({ code, out: out.slice(-4000) }); });
  });
}
async function pubFunnelOn() {
  const r = await ts(['funnel', '--bg', String(PORT)], 25000);
  const link = (r.out.match(/https:\/\/login\.tailscale\.com\/[^\s"']+/) || [])[0];
  if (r.code !== 0 || link) throw Object.assign(new Error(link ? 'Funnel non è ancora permesso nella tua rete Tailscale: apri il link, abilitalo e riprova.' : 'Tailscale non è riuscito ad aprire l’indirizzo pubblico: ' + (r.out.trim().split('\n').pop() || 'errore ' + r.code)), { code: 502, link });
}
async function pubFunnelOff() { // vero solo se Tailscale conferma che il Funnel è spento
  await ts(['funnel', '--https=443', 'off']).catch(() => {}); await ts(['serve', '--bg', String(PORT)]).catch(() => {});
  return (await funnelSu(ts, 443)) === false; // solo la porta di Capri: l'8443 è di The Rizzler
}
function pubKillShell() { // il vecchio timer di  capri pubblico  (script) non deve spegnere quello scelto dal sito
  const pf = path.join(os.homedir(), '.capri-pubblico.pid');
  try { // solo se è davvero il timer dello script (sleep … funnel): un pid vecchio può appartenere a un altro processo
    const pid = +fs.readFileSync(pf, 'utf8');
    if (Number.isInteger(pid) && pid > 1 && pid !== process.pid) { const cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8'); if (/sleep/.test(cmd) && /funnel/.test(cmd)) process.kill(pid); }
  } catch (e) {}
  try { fs.unlinkSync(pf); } catch (e) {}
}
async function pubOn(ore) {
  if (!PUB_OK) throw Object.assign(new Error('Si può fare solo sul tablet (Capri Server in Termux)'), { code: 400 });
  pubKillShell(); await pubFunnelOn();
  if (ore) { try { fs.unlinkSync(pubFile()); } catch (e) {} DB.meta.pubblico = { until: now() + ore * 3600e3, at: now() }; }
  else { fs.writeFileSync(pubFile(), new Date().toISOString() + '\n'); DB.meta.pubblico = { until: 0, sempre: true, at: now() }; }
  save(); log('🌍 Indirizzo pubblico acceso ' + (ore ? 'per ' + ore + ' ore' : 'sempre'));
}
async function pubOff() {
  if (!PUB_OK) throw Object.assign(new Error('Si può fare solo sul tablet (Capri Server in Termux)'), { code: 400 });
  pubKillShell(); try { fs.unlinkSync(pubFile()); } catch (e) {}
  const ok = await pubFunnelOff(); DB.meta.pubblico = { until: 0, at: now(), off: true }; save();
  if (!ok) { DB.meta.pubblico.retry = true; save(); throw Object.assign(new Error('Tailscale non ha confermato la chiusura: riprovo da solo ogni minuto. Controlla che Tailscale sia acceso sul tablet.'), { code: 502 }); }
  log('🔒 Indirizzo pubblico spento');
}
async function pubState() {
  const pb = DB.meta.pubblico || {}, sempre = fs.existsSync(pubFile());
  let on = null;
  if (PUB_OK) on = await funnelSu(ts, 443);
  return { ok: PUB_OK, url: DB.meta.url || '', on, sempre, until: !sempre && pb.until > now() ? pb.until : 0, tfa: !!tfa().on };
}
let pubGiri = 0;
async function pubTick() { // a tempo scaduto (o dopo una chiusura non confermata) richiude; finché Tailscale non conferma, riprova ogni minuto
  if (PUB_OK && fs.existsSync(pubFile()) && ++pubGiri % 5 === 0 && (await funnelSu(ts, 443)) === false) { await pubFunnelOn(); log('🌍 Indirizzo pubblico: era caduto, riacceso'); } // i vecchi script guardano solo se c'è UN Funnel acceso, e ora possono essere due
  const pb = DB.meta.pubblico; if (!PUB_OK || !pb || fs.existsSync(pubFile())) return;
  if (!(pb.retry || (pb.until && pb.until <= now()))) return;
  if (!(await pubFunnelOff())) { if (!pb.retry) { pb.retry = true; save(); } log('⚠ Indirizzo pubblico: Tailscale non conferma la chiusura, riprovo tra un minuto'); return; }
  DB.meta.pubblico = { until: 0, at: now(), scaduto: !!pb.until }; save(); log('🔒 Indirizzo pubblico richiuso' + (pb.until ? ': tempo finito' : ''));
}
setInterval(() => { pubTick().catch((e) => log('⚠ Indirizzo pubblico:', e.message)); }, 60e3);

function run(bin, args, { timeout = 60000, onLine, stall = 0 } = {}) {
  return new Promise((ok, ko) => {
    const pr = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '', buf = '', why = '';
    const t = setTimeout(() => { why = 'troppo tempo'; pr.kill('SIGKILL'); }, timeout);
    let st = null; const poke = () => { if (!stall) return; clearTimeout(st); st = setTimeout(() => { why = 'download fermo da ' + Math.round(stall / 1000) + ' secondi'; pr.kill('SIGKILL'); }, stall); };
    poke();
    pr.stdout.on('data', (d) => { poke(); out += d; if (onLine) { buf += d; const l = buf.split(/[\r\n]/); buf = l.pop(); l.forEach((x) => x && onLine(x)); } });
    pr.stderr.on('data', (d) => { poke(); err += d; if (err.length > 20000) err = err.slice(-10000); });
    pr.on('error', (e) => { clearTimeout(t); clearTimeout(st); ko(e); });
    pr.on('close', (code) => { clearTimeout(t); clearTimeout(st);
      if (code === 0 && !why) return ok(out);
      const lines = err.trim().split('\n').map((x) => x.trim()).filter(Boolean);
      const msg = why || (lines.filter((x) => /ERROR/.test(x)).pop() || lines.pop() || 'errore ' + code).replace(/^ERROR:\s*/, '');
      ko(Object.assign(new Error(msg.slice(0, 300)), { tail: lines.slice(-8).map((x) => x.slice(0, 300)).join('\n') })); });
  });
}
async function ytSearch(q) {
  const bin = ytBin(); if (!bin) throw Object.assign(new Error('yt-dlp non è installato: in Termux scrivi  capri aggiorna'), { code: 503 });
  q = String(q || '').trim().slice(0, 200); if (!q) return [];
  const out = await run(bin, ['--flat-playlist', '--dump-json', '--no-warnings', '--ignore-config', 'ytsearch12:' + q], { timeout: 45000 });
  const list = [];
  for (const line of out.split('\n')) {
    if (!line.trim()) continue;
    try {
      const j = JSON.parse(line);
      if (!/^[\w-]{11}$/.test(j.id || '') || j.live_status === 'is_live') continue;
      list.push({ id: j.id, title: j.title || '', ch: j.channel || j.uploader || '', dur: j.duration || 0, views: j.view_count || 0 });
    } catch (e) {}
  }
  return list;
}
// sceglie il risultato più probabile: audio ufficiale / canale «- Topic», niente live, cover, karaoke… (se non richiesti)
const BAD = ['live', 'cover', 'karaoke', 'remix', 'sped up', 'slowed', '8d', 'reaction', 'instrumental', 'strumentale', 'nightcore', '1 hour', '10 hours', 'mashup', 'tutorial', 'lezione'];
function ytPick(list, q) {
  q = q.toLowerCase();
  const sc = (r, i) => {
    const t = (r.title + ' ' + r.ch).toLowerCase(); let s = -i * 0.6;
    if (/ - topic$/.test(r.ch.toLowerCase())) s += 5;
    if (/official audio|audio ufficiale|\(audio\)|\[audio\]/.test(t)) s += 3;
    if (/official (music )?video|videoclip|video ufficiale/.test(t)) s += 1.5;
    for (const w of BAD) if (t.includes(w) && !q.includes(w)) s -= 6;
    if (r.dur && (r.dur < 60 || r.dur > 900)) s -= 4;
    const words = q.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
    s += words.filter((w) => t.includes(w)).length / Math.max(1, words.length) * 4;
    return s;
  };
  return list.map((r, i) => [sc(r, i), r]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}
function ytAdd(o) {
  const job = { jid: randomBytes(5).toString('hex'), id: o.id || null, q: o.q || '', title: o.title || o.q || '', ch: o.ch || '', st: 'coda', pct: 0, at: now() };
  if (o.pl && /^[\w-]{1,64}$/.test(o.pl)) job.pl = o.pl; // playlist in cui il sito metterà il brano finito
  YT.jobs.push(job); return job;
}
// Mentre scarica una canzone, cerca già su YouTube la prossima della coda (una sola ricerca in anticipo):
// quando arriva il suo turno il «Cerco…» è già fatto e si risparmiano alcuni secondi per ogni canzone.
function ytPrefetch() {
  if (!YT.pre) YT.pre = new Map();
  for (const [jid, x] of YT.pre) if (!YT.jobs.some((j) => j.jid === jid && j.st === 'coda')) YT.pre.delete(jid); // pulizia: tolte o già partite
  if ([...YT.pre.values()].some((x) => x.run)) return;
  const next = YT.jobs.find((j) => j.st === 'coda' && !j.id && !YT.pre.has(j.jid)); if (!next) return;
  const x = { run: true }; x.p = ytSearch(next.q).finally(() => { x.run = false; }); x.p.catch(() => {}); YT.pre.set(next.jid, x);
}
async function ytPump() {
  if (YT.busy) return;
  const job = YT.jobs.find((j) => j.st === 'coda'); if (!job) { ytBatchEnd(); return; }
  YT.busy = true; if (!YT.batchAt) YT.batchAt = now();
  const dir = ytFolder();
  try {
    if (!job.id) {
      job.st = 'cerco'; ytNotify();
      const pre = YT.pre && YT.pre.get(job.jid); if (pre) YT.pre.delete(job.jid);
      const found = (pre && (await pre.p.catch(() => null))) || await ytSearch(job.q);
      const best = ytPick(found.slice(0, 8), job.q);
      if (!best) throw new Error('nessun risultato su YouTube');
      Object.assign(job, { id: best.id, title: best.title, ch: best.ch, dur: best.dur });
      const twin = YT.jobs.find((j) => j !== job && j.id === best.id && j.st === 'fatto');
      if (twin) { Object.assign(job, { st: 'fatto', pct: 100, file: twin.file, note: 'già scaricata', end: now() }); throw null; }
    }
    job.st = 'scarico'; job.pct = 0; ytNotify(); ytPrefetch();
    await fsp.mkdir(dir, { recursive: true });
    const args = ['--ignore-config', '--no-playlist', '--no-warnings', '--newline', '--progress-template', 'download:%(progress._percent_str)s',
      '--retries', '10', '--fragment-retries', '10', '--socket-timeout', '30', '--http-chunk-size', '10M',
      '-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', '0',
      '--embed-metadata', '--embed-thumbnail', '--convert-thumbnails', 'jpg',
      '--parse-metadata', '%(track,title)s:%(meta_title)s', '--parse-metadata', '%(artist,creator,uploader)s:%(meta_artist)s',
      '--parse-metadata', '%(album|YouTube)s:%(meta_album)s', '--replace-in-metadata', 'meta_artist', ' - Topic$', '',
      '--replace-in-metadata', 'meta_title', '(?i)\\s*[\\(\\[](official|lyrics?|testo|video ufficiale|audio ufficiale|videoclip|visuali[sz]er|hd|hq|4k)[^\\)\\]]*[\\)\\]]', '',
      '--no-mtime', '--restrict-filenames', '--trim-filenames', '120', '--no-overwrites', '--print', 'after_move:filepath',
      '-o', path.join(dir, '%(artist,creator,uploader)s - %(track,title)s [%(id)s].%(ext)s'),
      ...(await ytJsArgs()),
      'https://www.youtube.com/watch?v=' + job.id];
    let file = '';
    // Strade diverse per arrivare all'audio: se una si blocca o YouTube la rifiuta (403, formati mancanti), provo la successiva.
    // «player_client» è il tipo di lettore YouTube che yt-dlp finge di essere (TV, Safari, telefono…): YouTube li tratta in modo diverso.
    const ways = [[], ['--extractor-args', 'youtube:player_client=tv,web_safari'], ['--extractor-args', 'youtube:player_client=mweb,web_embedded,android_vr']];
    let last = null; job.tries = [];
    for (let w = 0; w < ways.length; w++) {
      if (w) { job.st = 'scarico'; job.pct = 0; job.note = 'riprovo per un\'altra strada (' + (w + 1) + '/' + ways.length + ')'; ytNotify(); }
      try {
        await run(ytBin(), [...args.slice(0, -1), ...ways[w], args[args.length - 1]], { timeout: 15 * 60000, stall: +process.env.CAPRI_YT_STALL || 150000, onLine: (l) => {
          const m = l.match(/^download:\s*([\d.]+)%/); if (m) { const p = Math.round(+m[1]); if (p !== job.pct) { job.pct = p; ytNotify(); } }
          else if (l.startsWith(dir)) file = l.trim();
          else if (/\[ExtractAudio\]|\[Metadata\]|\[EmbedThumbnail\]/.test(l)) { job.st = 'converto'; ytNotify(); }
        } });
        last = null; break;
      } catch (e) {
        last = e; job.tries.push((w + 1) + ': ' + e.message.slice(0, 160)); log('⚠ yt-dlp (strada ' + (w + 1) + '):', e.message);
        // non ha senso cambiare strada se il video non esiste o se manca proprio yt-dlp
        if (/Video unavailable|Private video|removed|ENOENT|no such option|unrecognized arguments/i.test(e.message)) break;
        await fsp.readdir(dir).then((fl) => Promise.all(fl.filter((f) => f.includes('[' + job.id + ']') && /\.(part|ytdl|temp)/.test(f)).map((f) => fsp.rm(path.join(dir, f), { force: true })))).catch(() => {});
      }
    }
    if (last) throw last;
    job.note = '';
    job.st = 'fatto'; job.pct = 100; job.file = file ? path.basename(file) : ''; job.end = now();
    log('🎵 Scaricata:', job.title || job.id);
    // il programma della musica rilegge subito la cartella
    fetch(`http://127.0.0.1:${MUSIC_PORT}/scan/x?${msig('scan.x', musicKey())}`, { signal: AbortSignal.timeout(5000) }).catch(() => {});
  } catch (e) {
    if (e && YT_STALE.test(e.message) && !job.again && await ytSelfUpdate()) { job.again = true; job.st = 'coda'; job.pct = 0; job.note = 'yt-dlp aggiornato, riprovo'; }
    else if (e) { job.st = 'errore'; job.err = ytWhy(e.message); job.det = [ytVersion() && 'yt-dlp ' + ytVersion(), ...(job.tries || []), e.tail || ''].filter(Boolean).join('\n').slice(0, 1500); job.note = ''; job.end = now(); log('⚠ Download non riuscito:', job.title || job.q, e.message); }
  }
  YT.busy = false; ytNotify();
  YT.jobs = YT.jobs.filter((j) => !j.end || now() - j.end < 6 * 3600e3).slice(-40);
  ytPump();
}
// fine di un giro di download: se è durato un po' (probabilmente la pagina è chiusa) arriva una notifica sul telefono
function ytBatchEnd() {
  if (!YT.batchAt || YT.jobs.some((j) => ['coda', 'cerco', 'scarico', 'converto'].includes(j.st))) return;
  const from = YT.batchAt; YT.batchAt = 0;
  const done = YT.jobs.filter((j) => j.end >= from), ok = done.filter((j) => j.st === 'fatto').length, ko = done.length - ok;
  if (!done.length || now() - from < (+process.env.CAPRI_YT_BATCH || 45000)) return;
  log('🎵 Download finiti:', ok, 'pronte,', ko, 'non riuscite');
  pushAll({ title: '🎵 Capri · Download finiti', body: (ok ? `${ok} ${ok === 1 ? 'canzone pronta' : 'canzoni pronte'}` : '') + (ok && ko ? ', ' : '') + (ko ? `${ko} non ${ko === 1 ? 'riuscita' : 'riuscite'}` : ''), tag: 'capri-yt', url: './#musica' }).catch(() => {});
}
function ytNotify() { let nomi = null; try { nomi = nomiState(); } catch (e) {} broadcast({ eventType: 'YT', jobs: YT.jobs, covers: CV, ident: ID, nomi, generi: gnState() }); }

fsp.rm(path.join(DATA, 'podcast'), { recursive: true, force: true }).catch(() => {}); // podcast tolti: libera lo spazio
// assistente vocale, IA locale ed email → ticket tolti (8 dic): libero lo spazio dei modelli e cancello le impostazioni rimaste
// (anche la password della casella email, che non deve restare salvata se la funzione non c'è più)
for (const d of ['voce', 'ia']) fsp.rm(path.join(DATA, d), { recursive: true, force: true }).catch(() => {});
setTimeout(() => { let ch = false; for (const k of ['mail', 'mailLast', 'ia', 'iaWeekTry', 'claude']) if (k in DB.meta) { delete DB.meta[k]; ch = true; }
  if (DB.meta.keys && 'anthropic' in DB.meta.keys) { delete DB.meta.keys.anthropic; ch = true; }
  if (DB.docs && DB.docs.ia) { delete DB.docs.ia; ch = true; } if (ch) save(); }, 3000);


// ------------------------------------------------------------------ leggi dopo
// Il tablet scarica la pagina; il testo pulito lo estrae il sito con Readability (serve un browser) e lo salva nel documento.
const LT_DIR = path.join(DATA, 'letture'); fs.mkdirSync(LT_DIR, { recursive: true });
async function letturaAdd(url) {
  let u; try { u = new URL(String(url).trim()); } catch (e) { throw Object.assign(new Error('Link non valido'), { code: 400 }); }
  if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('Solo link http o https'), { code: 400 });
  if (!process.env.CAPRI_LT_PROVA && (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(u.hostname) || u.hostname.endsWith('.ts.net'))) throw Object.assign(new Error('Questo link non si può salvare'), { code: 400 });
  const dup = Object.entries(DB.docs.letture || {}).find(([, d]) => d.url === u.href);
  if (dup) return { id: dup[0], dup: true };
  const id = 'lt' + randomBytes(6).toString('hex'), ms = now();
  setDoc('letture', id, { url: u.href, title: u.hostname, site: u.hostname.replace(/^www\./, ''), status: 'scarico', created: ms, upd: ms, read: false });
  (async () => {
    try {
      const r = await fetch(u.href, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36', 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.6' }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error('il sito ha risposto ' + r.status);
      const ct = r.headers.get('content-type') || '';
      if (!/html|xml/i.test(ct)) throw new Error('non è una pagina di testo');
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 5 * 1048576) throw new Error('pagina troppo grande');
      const cs = (ct.match(/charset=([\w-]+)/i) || buf.subarray(0, 2000).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || 'utf-8';
      let html; try { html = new TextDecoder(cs).decode(buf); } catch (e) { html = buf.toString('utf8'); }
      await fsp.writeFile(path.join(LT_DIR, id + '.html'), html);
      const d = getDoc('letture', id); if (d) setDoc('letture', id, { ...d, status: 'da-estrarre', final: r.url, upd: now() });
    } catch (e) { const d = getDoc('letture', id); if (d) setDoc('letture', id, { ...d, status: 'errore', err: e.message, upd: now() }); }
  })();
  return { id };
}

// ------------------------------------------------------------------ riconoscere i brani (AcoustID + MusicBrainz)
// Per i brani senza titolo/artista nei tag: impronta audio con fpcalc → AcoustID → MusicBrainz. I file non vengono toccati:
// le correzioni stanno in music/meta e il sito le mostra al posto dei dati del file.
const ID = { run: false, tot: 0, done: 0, found: 0, cur: '', at: 0, stop: false };
const keys = () => DB.meta.keys || {};
function fpcalcBin() { for (const d of String(process.env.PATH || '').split(path.delimiter)) for (const n of ['fpcalc', 'fpcalc.exe']) { const f = path.join(d, n); if (fs.existsSync(f)) return f; } return null; }
async function identifyRun(all) {
  if (ID.run) return;
  const lib = await musicLib(), meta = { ...((getDoc('music', 'meta') || {}).ids || {}) };
  const todo = lib.filter((t) => (!meta[t.i] || meta[t.i].src === 'pulizia') && (all || !t.tg || /artista sconosciuto/i.test(t.a || '')));
  Object.assign(ID, { run: true, tot: todo.length, done: 0, found: 0, cur: '', at: now(), stop: false }); ytNotify();
  (async () => {
    const fp = fpcalcBin(), key = keys().acoustid;
    let saveT = now();
    for (let t of todo) {
      if (ID.stop) break;
      ID.cur = `${t.a} - ${t.t}`; ytNotify();
      try {
        let inf = null;
        if (fp && key) {
          const pr = await fetch(`http://127.0.0.1:${MUSIC_PORT}/path/${t.i}?${msig('path.' + t.i, musicKey())}`).then((r) => r.json()).catch(() => ({}));
          if (pr.path) { const f = await fpcalc(fp, pr.path); inf = await acoustid(key, f); if (inf) inf.src = 'acoustid'; }
        }
        const cl = meta[t.i] && meta[t.i].src === 'pulizia' ? meta[t.i] : null; if (cl) t = { ...t, t: cl.t, a: cl.a };
        if (!inf && t.t) { inf = await findRecording({ t: t.t, a: /artista sconosciuto/i.test(t.a || '') ? '' : t.a, d: t.d }); if (inf) inf.src = 'musicbrainz'; }
        if (inf && inf.t) { meta[t.i] = { t: inf.t, a: inf.a, al: inf.al || t.al || '', y: inf.y || '', mbid: inf.mbid, group: inf.group || '', release: inf.release || '', src: inf.src, at: now() }; ID.found++; }
      } catch (e) { log('Riconoscimento:', ID.cur, e.message); }
      ID.done++;
      if (now() - saveT > 15000) { saveT = now(); setDoc('music', 'meta', { ids: meta }); }
      ytNotify();
    }
    setDoc('music', 'meta', { ids: meta });
    Object.assign(ID, { run: false, cur: '' }); log(`🎼 Riconosciuti ${ID.found} brani su ${ID.done}`); ytNotify();
  })();
}

// ------------------------------------------------------------------ pulizia dei nomi («Artista - Titolo (Official Video) [HD]» → titolo e artista)
// Regole per i casi chiari; i casi dubbi restano proposte da confermare.
const NM = { run: false, tot: 0, done: 0, ia: 0, cur: '', list: [], at: 0, stop: false };
async function nomiRun(auto) {
  if (NM.run) return;
  const raw = await musicLib(), meta = (getDoc('music', 'meta') || {}).ids || {};
  // valori come li vede il sito: le correzioni già fatte (riconoscimento, pulizie precedenti) contano
  const lib = raw.map((t) => { const f = meta[t.i]; return f && f.t ? { ...t, t: f.t, a: f.a || t.a, fix: f } : t; });
  // artisti che esistono da soli (per decidere se «A & B» è un duo o due artisti) e grafia più usata di ogni artista
  const known = new Set(), cnt = new Map();
  for (const t of lib) { const m = splitArtist(t.a).main; if (!m) continue; known.add(m.toLowerCase());
    const k = m.toLowerCase(), c = cnt.get(k) || new Map(); c.set(m, (c.get(m) || 0) + 1); cnt.set(k, c); }
  const canon = new Map([...cnt].map(([k, c]) => [k, [...c].sort((x, y) => y[1] - x[1] || (/[a-z]/.test(x[0]) ? -1 : 1))[0][0]]));
  const todo = [];
  for (const t of lib) {
    if (t.fix && t.fix.src === 'pulizia-no') continue; // proposta già scartata
    const r = ruleClean({ ...t, known, canon });
    if (r.t !== t.t || r.a !== t.a || (r.dubbio && !t.fix)) todo.push({ tr: t, r });
  }
  Object.assign(NM, { run: true, tot: todo.length, done: 0, ia: 0, cur: '', list: [], at: now(), stop: false, auto: !!auto }); ytNotify();
  (async () => {
    for (const { tr, r } of todo) {
      if (NM.stop) break;
      let to = { t: r.t, a: r.a }, src = 'regole';
      if (to.t !== tr.t || to.a !== tr.a) NM.list.push({ i: tr.i, da: { t: tr.t, a: tr.a }, a: to, src, dubbio: r.dubbio && src !== 'ia' && !tr.fix });
      NM.done++; if (NM.done % 10 === 0) ytNotify();
    }
    if (auto && NM.list.length) { const n = nomiApply(NM.list.filter((x) => !x.dubbio).map((x) => ({ i: x.i }))); log(`🧹 Pulizia automatica: ${n} brani sistemati (si può annullare)`); }
    Object.assign(NM, { run: false, cur: '' }); log(`🧹 Pulizia nomi: ${NM.list.length} proposte su ${NM.done} brani`); ytNotify();
  })();
}
// salva le correzioni (tenendo album, anno e dati di MusicBrainz già trovati) e ricorda com'era prima, per poter annullare
function nomiApply(items) {
  const meta = { ...((getDoc('music', 'meta') || {}).ids || {}) }, want = new Map(items.map((x) => [String(x.i), x])), prev = {}; let n = 0;
  for (const x of NM.list) { const w = want.get(x.i); if (!w) continue;
    const t = String(w.t || x.a.t).trim().slice(0, 200), a = String(w.a || x.a.a).trim().slice(0, 200); if (!t) continue;
    prev[x.i] = meta[x.i] || null; const old = meta[x.i] || {};
    meta[x.i] = { ...old, t, a, al: old.al || '', y: old.y || '', src: old.src && old.src !== 'pulizia' ? old.src : 'pulizia', clean: 1, at: now() }; n++; }
  setDoc('music', 'meta', { ids: meta }); NM.list = NM.list.filter((x) => !want.has(x.i));
  DB.meta.nomiUndo = { at: now(), prev }; save(); ytNotify();
  return n;
}
const nomiState = () => ({ undo: DB.meta.nomiUndo ? { at: DB.meta.nomiUndo.at, n: Object.keys(DB.meta.nomiUndo.prev || {}).length } : null, auto: !!NM.auto, run: NM.run, tot: NM.tot, done: NM.done, ia: NM.ia, cur: NM.cur, list: NM.list, at: NM.at, iaOk: false });

// ------------------------------------------------------------------ copertine mancanti: cerca il brano su YouTube e usa l'anteprima del video
const CV = { run: false, tot: 0, done: 0, found: 0, cur: '', at: 0, missing: null, src: { mb: 0, yt: 0 } };
async function musicLib() {
  const r = await fetch(`http://127.0.0.1:${MUSIC_PORT}/library?${msig('library', musicKey())}`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('la musica non risponde'); return (await r.json()).tracks || [];
}
// ------------------------------------------------------------------ generi musicali: tag del file → MusicBrainz (per artista)
const GN = { run: false, tot: 0, done: 0, cur: '', tag: 0, mb: 0, ia: 0, nulla: 0, at: 0, stop: false, wait: null, fine: 0 };
const gnState = () => ({ run: GN.run, tot: GN.tot, done: GN.done, cur: GN.cur, tag: GN.tag, mb: GN.mb, ia: GN.ia, nulla: GN.nulla, at: GN.at, fine: GN.fine, iaOk: false });
const mostCommon = (arr) => { const c = new Map(); for (const x of arr) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]; };
function gnLib(raw) {
  const meta = (getDoc('music', 'meta') || {}).ids || {};
  return raw.map((t) => { const f = meta[t.i]; return f && f.t ? { ...t, t: f.t, a: f.a || t.a } : t; });
}
// genere di ogni brano: scelta a mano sul brano > tag del file > genere dell'artista
function gnSave(lib, art, man) {
  const ids = {};
  for (const t of lib) { const g = man[t.i] || family(t.g) || ((art[artMain(t.a).toLowerCase()] || {}).g) || ''; if (g) ids[t.i] = g; }
  setDoc('music', 'generi', { fam: famList(), art, man, ids, at: now() });
}
async function generiRun(mode = 'nuovi') {
  if (GN.run) return;
  const lib = gnLib(await musicLib()), doc = getDoc('music', 'generi') || {};
  const art = { ...(doc.art || {}) }, man = { ...(doc.man || {}) };
  const groups = new Map();
  for (const t of lib) { const a = artMain(t.a), k = a.toLowerCase(); if (!groups.has(k)) groups.set(k, { a, tr: [] }); groups.get(k).tr.push(t); }
  const todo = []; let tagN = 0;
  for (const [k, g] of groups) {
    const old = art[k];
    if (old && old.src === 'manuale') continue;
    const tagged = g.tr.map((t) => family(t.g)).filter(Boolean);
    // se almeno metà dei brani ha il genere nei tag, basta quello (niente rete)
    if (tagged.length && tagged.length >= g.tr.length / 2) { const [f] = mostCommon(tagged); art[k] = { a: g.a, g: f, src: 'tag', at: now() }; tagN++; continue; }
    if (/^artista sconosciuto$/i.test(g.a)) continue;
    if (mode !== 'rifai' && old && (old.g || now() - (old.at || 0) < 30 * 864e5)) continue; // già fatto (o cercato da poco senza risultato)
    todo.push([k, g, tagged]);
  }
  Object.assign(GN, { run: true, tot: todo.length, done: 0, cur: '', tag: tagN, mb: 0, ia: 0, nulla: 0, at: now(), stop: false });
  gnSave(lib, art, man); ytNotify();
  (async () => {
    try {
      for (const [k, g, tagged] of todo) {
        if (GN.stop) break;
        GN.cur = g.a; let f = '', src = '', raw = [];
        try { const r = await artistTags(g.a); if (r && r.tags.length) { raw = r.tags.sort((a, b) => b.count - a.count).slice(0, 4).map((x) => x.name); f = pickFamily(r.tags); if (f) src = 'mb'; } }
        catch (e) { if (!/MusicBrainz 4/.test(e.message)) log('Generi MusicBrainz:', e.message); }
        if (!f && tagged.length) { f = mostCommon(tagged)[0]; src = 'tag'; }
        art[k] = { a: g.a, g: f, src: src || 'nessuno', raw, at: now() };
        if (src === 'mb') GN.mb++; else if (src === 'ia') GN.ia++; else if (src === 'tag') GN.tag++; else GN.nulla++;
        GN.done++;
        if (GN.done % 15 === 0) { gnSave(lib, art, man); ytNotify(); } else if (GN.done % 3 === 0) ytNotify();
      }
    } finally {
      gnSave(lib, art, man);
      Object.assign(GN, { run: false, cur: '', fine: now() }); ytNotify();
      log(`🎧 Generi: ${GN.done} artisti (${GN.mb} da MusicBrainz, ${GN.ia} dall'IA, ${GN.tag} dai tag, ${GN.nulla} senza risposta)`);
    }
  })();
}
// scelta a mano: per un artista (vale per tutti i suoi brani) o per un singolo brano; g vuoto = torna automatico
async function generiSet({ artista, id, g }) {
  g = String(g || ''); if (g && !famList().some((f) => f.k === g)) throw Object.assign(new Error('genere sconosciuto'), { code: 400 });
  const doc = getDoc('music', 'generi') || {}, art = { ...(doc.art || {}) }, man = { ...(doc.man || {}) };
  if (artista) { const k = artMain(artista).toLowerCase(); if (g) art[k] = { a: artMain(artista), g, src: 'manuale', at: now() }; else if (art[k]) art[k] = { ...art[k], src: 'nessuno', at: 0 }; }
  if (id) { if (g) man[id] = g; else delete man[id]; }
  let lib = []; try { lib = gnLib(await musicLib()); } catch (e) { /* senza musica: aggiorno solo le scelte */ }
  if (lib.length) gnSave(lib, art, man); else setDoc('music', 'generi', { ...doc, art, man, at: now() });
  if (artista && !g) generiRun('nuovi').catch(() => {});
}


// ------------------------------------------------------------------ schede artista e album veri (MusicBrainz)
// Per ogni artista principale: tipo, paese, anni e i release group che corrispondono ai TUOI album/brani (titolo normalizzato).
// Si chiede un artista alla volta (al massimo 3 richieste, 1 al secondo) e il risultato resta sul tablet 90 giorni in music/artisti.
const alNorm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\s*[-–]\s*(single|ep)\s*$/, '')
  .replace(/[(\[][^)\]]*\b(deluxe|edition|edizione|remaster(ed)?|expanded|anniversary|bonus|explicit|clean|single|ep|feat|ft)\b[^)\]]*[)\]]/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const AR = { q: [], run: false, cur: '', done: 0, fail: 0 };
const arState = () => ({ run: AR.run, cur: AR.cur, coda: AR.q.length, done: AR.done });
function artistiQueue(names, force) {
  const doc = getDoc('music', 'artisti') || {}, art = doc.art || {};
  let n = 0;
  for (const nm of names) {
    const a = artMain(nm), k = a.toLowerCase();
    if (/^artista sconosciuto$/i.test(a) || AR.q.some((x) => x.k === k) || AR.cur.toLowerCase() === k) continue;
    const old = art[k];
    if (!force && old && now() - (old.at || 0) < (old.mbid ? 90 : 20) * 864e5) continue;
    if (AR.q.length >= 400) break;
    AR.q.push({ k, a }); n++;
  }
  if (n && !AR.run) artistiRun();
  return n;
}
async function artistiRun() {
  AR.run = true; ytNotify();
  try {
    while (AR.q.length) {
      const { k, a } = AR.q.shift(); AR.cur = a; ytNotify();
      let rec = { a, at: now() };
      try {
        const c = await artistCard(a);
        if (c) {
          // tengo solo i release group che hai: titolo uguale a un tuo album o (per i singoli) a un tuo brano
          let lib = []; try { lib = await musicLib(); } catch (e) { /* musica spenta */ }
          const meta = (getDoc('music', 'meta') || {}).ids || {}, mine = new Set();
          for (const t0 of lib) { const f = meta[t0.i], t = f && f.t ? { ...t0, ...f } : t0;
            if (artMain(t.aa || t.a).toLowerCase() !== k && artMain(t.a).toLowerCase() !== k) continue;
            if (t.al) mine.add(alNorm(t.al)); mine.add(alNorm(t.t)); }
          const rg = c.rg.filter((g) => mine.has(alNorm(g.t))).map((g) => ({ id: g.id, t: g.t, y: g.y, tipo: g.tipo, sec: g.sec.slice(0, 3) }));
          rec = { a: c.name || a, mbid: c.mbid, type: c.type, country: c.country, area: c.area, begin: c.begin, end: c.end, ended: c.ended,
            nAlb: c.rg.filter((g) => g.tipo === 'Album' && !g.sec.length).length, rg, at: now() };
        }
        AR.done++;
      } catch (e) { AR.fail++; log('Schede artista:', a, e.message); if (/MusicBrainz 5|fetch|timeout|abort/i.test(e.message)) rec.at = now() - 80 * 864e5; }
      const doc = getDoc('music', 'artisti') || {};
      setDoc('music', 'artisti', { art: { ...(doc.art || {}), [k]: rec }, at: now() });
    }
  } finally { AR.run = false; AR.cur = ''; ytNotify(); }
}

function ffmpegBin() { for (const d of String(process.env.PATH || '').split(path.delimiter)) for (const n of ['ffmpeg', 'ffmpeg.exe']) { const f = path.join(d, n); if (fs.existsSync(f)) return f; } return null; }
async function saveCover(id, img, crop) {
  const src = path.join(COVER_DIR, id + '.src.jpg'), dst = path.join(COVER_DIR, id + '.jpg');
  await fsp.writeFile(src, img);
  const ff = ffmpegBin();
  try {
    if (ff) await run(ff, ['-y', '-loglevel', 'error', '-i', src, '-vf', crop ? "crop='if(gte(iw/ih,1.7),ih,iw*9/16)':'if(gte(iw/ih,1.7),ih,iw*9/16)',scale=500:500" : "crop='min(iw,ih)':'min(iw,ih)',scale=500:500", '-q:v', '3', dst], { timeout: 30000 });
    else await fsp.copyFile(src, dst);
  } finally { await fsp.unlink(src).catch(() => {}); thumbDrop(id); }
}
// 1) copertina ufficiale da MusicBrainz / Cover Art Archive, 2) se non c'è, anteprima del video su YouTube
async function coverFor(t) {
  const meta = (getDoc('music', 'meta') || {}).ids || {}, fix = meta[t.i] || {};
  const tt = fix.t || t.t, aa = fix.a || t.aa || t.a;
  try {
    const inf = fix.mbid && (fix.group || fix.release) ? fix : await findRecording({ t: tt, a: aa, d: t.d });
    if (inf) { const img = await coverArt(inf); if (img) { await saveCover(t.i, img, false); CV.src.mb++; return true; } }
  } catch (e) { log('MusicBrainz:', e.message); }
  if (!ytBin()) return false;
  const q = `${aa || ''} ${tt || ''}`.replace(/artista sconosciuto/i, '').trim();
  if (q.length < 3) return false;
  const best = ytPick((await ytSearch(q)).slice(0, 6), q);
  if (!best) return false;
  let img = null;
  for (const n of ['maxresdefault', 'hqdefault']) {
    try { const r = await fetch(`${process.env.CAPRI_YT_THUMB || 'https://i.ytimg.com/vi'}/${best.id}/${n}.jpg`, { signal: AbortSignal.timeout(10000) }); if (r.ok) { img = Buffer.from(await r.arrayBuffer()); if (img.length > 2000) break; } } catch (e) {}
  }
  if (!img) return false;
  await saveCover(t.i, img, true); CV.src.yt++;
  return true;
}
async function coversRun(force) {
  if (CV.run) return;
  const lib = await musicLib();
  const todo = lib.filter((t) => force ? t.pic === 3 || !t.pic : !t.pic);
  Object.assign(CV, { run: true, tot: todo.length, done: 0, found: 0, cur: '', at: now(), src: { mb: 0, yt: 0 } }); ytNotify();
  (async () => {
    let last = now();
    for (const t of todo) {
      if (!CV.run) break;
      CV.cur = `${t.a} - ${t.t}`; ytNotify();
      try { if (await coverFor(t)) CV.found++; } catch (e) { log('Copertina non trovata:', CV.cur, e.message); }
      CV.done++;
      if (now() - last > 20000) { last = now(); fetch(`http://127.0.0.1:${MUSIC_PORT}/scan/x?${msig('scan.x', musicKey())}`).catch(() => {}); }
      ytNotify();
    }
    // aspetto che il programma musica rilegga la cartella, così il sito vede subito le copertine nuove
    CV.cur = 'Aggiorno la libreria…'; ytNotify();
    // «at» cambia solo se la libreria è cambiata davvero; «sn» conta le letture finite (anche senza novità): basta che cambi uno dei due
    const ver = async () => { const j = await fetch(`http://127.0.0.1:${MUSIC_PORT}/ping?${msig('ping', musicKey())}`).then((r) => r.json()).catch(() => ({})); return j.at ? j.at + '|' + (j.sn ?? '') : ''; };
    const before = await ver();
    await fetch(`http://127.0.0.1:${MUSIC_PORT}/scan/x?${msig('scan.x', musicKey())}`).catch(() => {});
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const at = await ver();
      if (at && at !== before) break;
    }
    await musicPing();
    Object.assign(CV, { run: false, cur: '', missing: null });
    log(`🖼 Copertine: ${CV.found} trovate su ${CV.done}`); ytNotify();
  })();
}

// ------------------------------------------------------------------ notifiche (stessa logica di prima, ora dal tablet)
async function notifyTick() {
  const subs = Object.entries(DB.docs.push || {}).map(([id, d]) => ({ ...d, _id: id })).filter((p) => p.sub && p.sub.endpoint);
  const keys = getDoc('pushkeys', 'vapid');
  if (!subs.length || !keys || !keys.publicKey || !keys.privateKey) return;
  const conf = getDoc('config', 'main') || {};
  const notify = { on: true, ...(conf.notify || {}) };
  if (notify.on === false) return;
  const t = new Date(); const { today, hour, dow } = rome(t);
  const state = getDoc('pushstate', 'daily') || {};
  const sentMap = { ...(state.sent || {}) };
  if (state.last === today && !state.sent) sentMap.s1 = today;
  const list = slotsOf(notify);
  const due = list.filter((sl) => (sl.days || ALL).includes(dow) && +sl.h <= hour && sentMap[sl.id] !== today);
  if (!due.length) return;
  const fresh = due.filter((sl) => hour - +sl.h <= 2);
  const top = Math.max(-1, ...fresh.map((sl) => +sl.h));
  const toSend = fresh.filter((sl) => +sl.h === top);
  due.forEach((sl) => { sentMap[sl.id] = today; });
  const L = (c) => Object.entries(DB.docs[c] || {}).map(([id, d]) => ({ ...d, _id: id }));
  const data = { tickets: L('tickets'), abb: [], spese: [], diary: L('diary'), habits: [], cfg: { name: conf.name, scats: conf.scats, sbudget: conf.sbudget } };
  let ok = 0;
  for (const sl of toSend) {
    const payload = forSlot(sl, data, t);
    if (!payload) continue;
    if (payload.tag === 'capri-daily') { try { await meteo(false); const ml = meteoLine(); if (ml) payload.body = (payload.body ? payload.body + '\n' : '') + ml; } catch (e) {} }
    for (const p of subs) {
      try { await sendNotification(p.sub, payload, { publicKey: keys.publicKey, privateKey: keys.privateKey, subject: keys.subject }); ok++; }
      catch (e) { log('Notifica non consegnata:', e.message); if (e.statusCode === 404 || e.statusCode === 410) delDoc('push', p._id); }
    }
  }
  setDoc('pushstate', 'daily', { sent: sentMap, at: t.toISOString(), count: ok });
  if (ok) log(`Notifiche inviate: ${ok}`);
}

// promemoria all'ora esatta: ticket con scadenza oggi e orario (campo time «HH:MM»), più le ricorrenze del giorno alle 9
async function pushAll(payload) {
  const subs = Object.entries(DB.docs.push || {}).map(([id, d]) => ({ ...d, _id: id })).filter((p) => p.sub && p.sub.endpoint);
  const keys = getDoc('pushkeys', 'vapid'); if (!subs.length || !keys || !keys.privateKey) return 0; let ok = 0;
  for (const p of subs) {
    try { await sendNotification(p.sub, payload, { publicKey: keys.publicKey, privateKey: keys.privateKey, subject: keys.subject }); ok++; }
    catch (e) { log('Notifica non consegnata:', e.message); if (e.statusCode === 404 || e.statusCode === 410) delDoc('push', p._id); }
  }
  return ok;
}
const hhmm = (t = new Date()) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
async function reminderTick() {
  const today = romeToday(), hm = hhmm(), sent = DB.meta.remSent || (DB.meta.remSent = {}); let changed = false;
  for (const [id, t] of Object.entries(DB.docs.tickets || {})) {
    if (!t || t.status === 'fatto' || !t.due || !/^\d{2}:\d{2}$/.test(t.time || '')) continue;
    const before = Math.max(0, +t.remBefore || 0), target = new Date(`${t.due}T${t.time}:00`).getTime() - before * 60000; // il tablet è sull'ora italiana
    const key = `${id}|${t.due}|${t.time}|${before}`; if (sent[key] || !isFinite(target) || now() < target || now() - target > 3 * 3600e3) continue;
    sent[key] = now(); changed = true;
    const n = await pushAll(ntPush('tk', ntTk(t, before), { tag: 'capri-rem-' + id, url: './#avviso/' + id, tk: { id, due: t.due },
      actions: [{ action: 'fatto', title: '✓ Fatto' }, { action: 'rimanda', title: tkDopo(t.due, today) === tkDopo(today, today) ? 'Rimanda a domani' : 'Rimanda di un giorno' }] }));
    broadcast({ eventType: 'REMIND', id, title: t.title, time: t.time }); log(`⏰ Promemoria «${t.title}» (${n} dispositivi)`);
  }
  // appuntamenti (16 dic): avviso «avviso» minuti prima; se è tutto il giorno, alle 9 del giorno (o del giorno prima)
  for (const [id, e] of Object.entries(DB.docs.eventi || {})) {
    if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || e.avviso == null || +e.avviso < 0) continue;
    const timed = /^\d{2}:\d{2}$/.test(e.time || ''), at = timed ? e.time : '09:00', before = Math.max(0, +e.avviso || 0);
    const target = timed ? new Date(`${e.date}T${at}:00`).getTime() - before * 60000 : new Date(`${e.date}T09:00:00`).getTime() - (before >= 1440 ? 864e5 : 0);
    const key = `ev|${id}|${e.date}|${at}|${before}`; if (sent[key] || !isFinite(target) || now() < target || now() - target > 3 * 3600e3) continue;
    sent[key] = now(); changed = true;
    const n = await pushAll(ntPush('ev', ntEv(e, before), { tag: 'capri-ev-' + id, url: './#calendario' }));
    log(`📅 Avviso «${e.title}» (${n} dispositivi)`);
  }
  if (hm >= '09:00') for (const [id, r] of Object.entries(DB.docs.ricorrenze || {})) {
    if (!r || !r.d) continue; const md = String(r.d).slice(5), ahead = Math.max(0, +r.prima || 0);
    for (const k of [...new Set([0, ahead])]) {
      const day = new Date(today + 'T12:00'); day.setDate(day.getDate() + k); if (day.toISOString().slice(5, 10) !== md) continue;
      const key = `ric|${id}|${today}|${k}`; if (sent[key]) continue; sent[key] = now(); changed = true;
      const y = /^\d{4}/.test(r.d) && +r.d.slice(0, 4) > 1900 ? day.getFullYear() - +r.d.slice(0, 4) : 0;
      await pushAll(ntPush('ric', ntRic(r, k, y), { tag: 'capri-ric-' + id, url: './#oggi' }));
    }
  }
  if (changed) { const cut = now() - 3 * 864e5; for (const k of Object.keys(sent)) if (sent[k] < cut) delete sent[k]; save(); }
}

// Editor notifiche (21 dic): i testi passano dai modelli di config/main.notifiche (server/notifiche.mjs); tpl = bozza dall'editor per la prova
const tra = (b, at) => `Tra ${b >= 60 ? b / 60 + ' ' + (b === 60 ? 'ora' : 'ore') : b + ' minuti'} (alle ${at})`;
const ntTk = (t, before) => ({ titolo: t.title || 'Promemoria', scadenza: t.time || '', quando: before ? (before >= 1440 ? `Domani alle ${t.time}` : tra(before, t.time)) : `Adesso, alle ${t.time}`, descrizione: String(t.desc || '').slice(0, 80), priorita: t.prio ? String(t.prio) : '' });
function ntEv(e, before) {
  const timed = /^\d{2}:\d{2}$/.test(e.time || ''), at = timed ? e.time : '09:00';
  const quando = timed ? (before >= 1440 ? `Domani alle ${at}` : before ? tra(before, at) : `Adesso, alle ${at}`) : (before >= 1440 ? 'Domani, tutto il giorno' : 'Oggi, tutto il giorno');
  return { titolo: e.title || 'Appuntamento', quando, inizio: timed ? at : '', luogo: String(e.luogo || '').slice(0, 80), note: String(e.note || '').slice(0, 80) };
}
const ntRic = (r, k, y) => ({ chi: r.nome || '', icona: r.tipo === 'anniversario' ? '💍' : r.tipo === 'altro' ? '📌' : '🎂', quando: k ? `Tra ${k} ${k === 1 ? 'giorno' : 'giorni'}` : 'Oggi', anni: y ? `${r.tipo === 'compleanno' || !r.tipo ? 'compie' : 'sono'} ${y} anni` : '' });
// esempio per l'anteprima: il prossimo ticket con orario, il prossimo appuntamento, la prossima ricorrenza (o uno finto)
function ntEsempio(k) {
  const today = romeToday(), L = (c) => Object.values(DB.docs[c] || {}).filter(Boolean);
  if (k === 'tk') { const t = L('tickets').filter((x) => x.status !== 'fatto' && x.due >= today && /^\d{2}:\d{2}$/.test(x.time || '')).sort((a, b) => (a.due + a.time).localeCompare(b.due + b.time))[0];
    return ntTk(t || { title: 'Chiamare il tecnico', time: '15:00', desc: 'Per la caldaia' }, t ? Math.max(0, +t.remBefore || 0) : 15); }
  if (k === 'ev') { const e = L('eventi').filter((x) => x.date >= today).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0];
    return ntEv(e || { title: 'Dentista', time: '17:30', luogo: 'Via Roma 12' }, e ? Math.max(0, +e.avviso || 0) : 60); }
  const md = today.slice(5), r = L('ricorrenze').filter((x) => x.d && x.nome).sort((a, b) => ((a.d.slice(5) < md) + a.d.slice(5)).localeCompare((b.d.slice(5) < md) + b.d.slice(5)))[0];
  return ntRic(r || { nome: 'Giulia', tipo: 'compleanno' }, 0, r && /^\d{4}/.test(r.d) && +r.d.slice(0, 4) > 1900 ? +today.slice(0, 4) - +r.d.slice(0, 4) : 0);
}
function ntPush(k, vars, extra, tpl) {
  const conf = getDoc('config', 'main') || {}, t = new Date(), all = {};
  for (const v of Object.keys(NT_TIPI[k].v)) all[v] = '';
  Object.assign(all, { nome: String(conf.name || '').trim(), ora: hhmm(t), data: new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long' }).format(t) }, vars);
  return { ...ntRender(k, all, tpl || ntTplOf(conf)[k]), ...extra };
}

// Momenti (17 dic): buongiorno, buonanotte («com'è andata?») e riepilogo della domenica sera.
// Orari e interruttori in config/main.momenti; ognuno si spegne da solo. Non si ripetono grazie a DB.meta.remSent.
const MOM_DEF = { bg: { on: true, at: '07:30' }, bn: { on: true, at: '22:00' }, dom: { on: true, at: '20:00' } };
function momentiCfg() { const m = (getDoc('config', 'main') || {}).momenti || {}, o = {}; for (const k of Object.keys(MOM_DEF)) o[k] = { ...MOM_DEF[k], ...(m[k] || {}) }; return o; }
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const hmMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
const pick = (a, seed) => a[Math.abs(seed) % a.length];
const daySeed = (iso) => +String(iso).replace(/-/g, '') || 0;
// frasi originali, scritte per Capri
const FR_BG = ['Il caffè è ancora caldo. Anche la giornata, per ora.', 'Fuori qualcuno sta già aspettando l\'autobus. Tu hai ancora un minuto.', 'Oggi non serve essere bravi. Basta esserci.',
  'La città si sveglia piano, come te.', 'Un passo alla volta: il primo è aprire gli occhi, ed è fatto.', 'Le cose difficili sembrano più piccole dopo colazione.', 'Il cielo non ha fretta. Nemmeno tu.'];
const FR_DOM = ['Una settimana è passata. Qualcosa l\'hai lasciato dietro, qualcosa te lo porti.', 'Non tutto è andato come volevi. Ma sei arrivato a domenica sera.',
  'Le settimane si somigliano solo da lontano.', 'Domani ricomincia. Stasera puoi ancora non pensarci.', 'Hai fatto più di quanto ricordi.'];
const FT_NOMI = { A: 'Spinta e gambe', B: 'Spalle, schiena, gambe e addome' };
function diaryStreak(today) {
  const days = new Set(Object.values(DB.docs.diary || {}).filter((x) => x && !x.dev && !x.man).map((x) => x.date)); let d = today, n = 0;
  if (!days.has(d)) d = isoAdd(d, -1);
  while (days.has(d)) { n++; d = isoAdd(d, -1); }
  return n;
}
// la stessa scelta di ftNextScheda in src/app.js
function fitOggi(today, dow) {
  const f = getDoc('fitness', 'stato'); if (!f || !f.start) return '';
  const log = f.log || {}, ks = Object.keys(log).sort(); let s = 'A';
  for (let i = ks.length - 1; i >= 0; i--) { const l = log[ks[i]]; if (l && l.scheda) { s = ks[i] === today ? l.scheda : (l.scheda === 'A' ? 'B' : 'A'); break; } }
  const mon = isoAdd(today, -dow), wk = Object.keys(log).filter((d) => d >= mon && d <= today && log[d].ok).length, goal = +f.giorni || 4;
  if (log[today] && log[today].ok) return '🏋 Allenamento di oggi già fatto';
  if (wk >= goal) return `🏋 Obiettivo della settimana raggiunto (${wk}/${goal})`;
  return `🏋 Scheda ${s} · ${FT_NOMI[s] || ''} (${wk}/${goal} questa settimana)`;
}
function settimana(today, dow) {
  const mon = isoAdd(today, -dow), ms7 = new Date(isoAdd(today, -6) + 'T00:00:00').getTime();
  const closed = Object.values(DB.docs.tickets || {}).filter((t) => t && t.status === 'fatto' && (+t.doneAt || 0) >= ms7).length;
  const f = getDoc('fitness', 'stato') || {}, log = f.log || {}, corsa = f.corsa || {};
  const days = [...Array(7)].map((_, i) => isoAdd(mon, i));
  const allen = days.filter((d) => log[d] && log[d].ok).length, km = days.reduce((s, d) => s + (corsa[d] || []).reduce((a, r) => a + (+r.km || 0), 0), 0);
  const bk = Object.values(DB.docs.libri || {}).filter((x) => x && x.t && (+x.at || 0) >= ms7).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  return { closed, allen, goal: +f.giorni || 4, km: Math.round(km * 10) / 10, book: bk ? { t: bk.t, pct: Math.round((+bk.tot || 0) * 100) } : null };
}
async function momentoPayload(k, t = new Date(), tpl, prova) {
  const { today, dow } = rome(t), gd = diaryStreak(today);
  const due = Object.values(DB.docs.tickets || {}).filter((x) => x && x.status !== 'fatto' && x.due === today).sort((a, b) => String(a.time || '99').localeCompare(String(b.time || '99')));
  const tkName = (x) => (x.time ? x.time + ' ' : '') + (x.title || 'Ticket');
  if (k === 'bg') {
    let meteoL = ''; try { await meteo(false); meteoL = meteoLine(); } catch (e) {}
    const ev = Object.values(DB.docs.eventi || {}).filter((e) => e && e.date === today).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))[0];
    const vars = { meteo: meteoL, frase: pick(FR_BG, daySeed(today)), ticket_oggi: due.length ? String(due.length) : '', primo_ticket: due[0] ? tkName(due[0]) : '',
      ticket_elenco: due.length ? due.slice(0, 3).map(tkName).join(', ') + (due.length > 3 ? ` e altri ${due.length - 3}` : '') : '',
      appuntamento: ev ? `${ev.time ? ev.time + ' ' : ''}${ev.title || 'Appuntamento'}${ev.luogo ? ' · ' + ev.luogo : ''}` : '', scheda: fitOggi(today, dow).replace(/^🏋\s*/, ''), giorni_diary: gd ? String(gd) : '' };
    return ntPush('bg', vars, { tag: 'capri-buongiorno', url: './#oggi' }, tpl);
  }
  if (k === 'bn') {
    if (Object.values(DB.docs.diary || {}).some((x) => x && !x.dev && !x.man && x.date === today) && !prova) return null; // oggi hai già scritto: niente da chiedere
    const vars = { serie: gd ? `🔥 ${gd} ${gd === 1 ? 'giorno' : 'giorni'} di fila nel Diary: stasera arrivi a ${gd + 1}.` : 'La pagina è già pronta.', giorni_diary: gd ? String(gd) : '', domani: String(gd + 1), ticket_oggi: due.length ? String(due.length) : '' };
    return ntPush('bn', vars, { tag: 'capri-buonanotte', url: './#sera' }, tpl);
  }
  if (k === 'dom') {
    const w = settimana(today, dow);
    const vars = { ticket_chiusi: `${w.closed} ${w.closed === 1 ? 'ticket chiuso' : 'ticket chiusi'}`, allenamenti: `${w.allen}/${w.goal}`, km: w.km ? String(w.km).replace('.', ',') : '', libro: w.book ? `${w.book.t} (${w.book.pct}%)` : '', frase: pick(FR_DOM, daySeed(today)), giorni_diary: gd ? String(gd) : '' };
    return ntPush('dom', vars, { tag: 'capri-settimana', url: './#oggi' }, tpl);
  }
  return null;
}
async function momentiTick(t = new Date()) {
  const c = momentiCfg(), { today, dow } = rome(t), hm = hmMin(hhmm(t)), sent = DB.meta.remSent || (DB.meta.remSent = {});
  for (const k of ['bg', 'bn', 'dom']) {
    const x = c[k]; if (!x.on || !/^\d{2}:\d{2}$/.test(x.at || '') || (k === 'dom' && dow !== 6)) continue;
    const late = hm - hmMin(x.at), key = `mom|${k}|${today}`; if (late < 0 || late > 120 || sent[key]) continue; // tablet spento all'ora giusta: recupero fino a 2 ore dopo
    sent[key] = now(); save();
    const p = await momentoPayload(k, t); if (!p) continue;
    const n = await pushAll(p); log(`🔔 Momento ${k} (${n} dispositivi)`);
  }
}

// Pomodoro (sezione Oggi): stato in docs pomodoro/stato. Il server fa avanzare la fase quando il tempo scade (anche a sito chiuso)
// e manda una notifica push a tutti i dispositivi. Stessa logica di pmAdvance in src/app.js: tenerle uguali.
const POM_DEF = { w: 25, s: 5, l: 15, every: 4, auto: false, sound: true };
const romeDayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
let pomBusy = false;
async function pomodoroTick() {
  const d = (DB.docs.pomodoro || {}).stato; if (!d || !d.run || !(+d.end > 0) || +d.end > now() || pomBusy) return;
  pomBusy = true;
  try {
    const set = { ...POM_DEF, ...(d.set || {}) }; let st = { ph: ['w', 's', 'l'].includes(d.ph) ? d.ph : 'w', run: true, end: +d.end, n: +d.n || 0, set, log: { ...(d.log || {}) }, left: null };
    const first = st.ph; let i = 0;
    while (st.run && st.end <= now() && i++ < 50) {
      const endAt = st.end;
      if (st.ph === 'w') { const k = romeDayOf(endAt); st.log[k] = (st.log[k] || 0) + 1; st.n++; if (st.n >= set.every) { st.ph = 'l'; st.n = 0; } else st.ph = 's'; } else st.ph = 'w';
      const dur = Math.max(1, +set[st.ph] || POM_DEF[st.ph]) * 60;
      if (set.auto) { st.end = endAt + dur * 1000; } else { st.run = false; st.end = 0; st.left = dur; }
    }
    const lateBy = now() - +d.end;
    setDoc('pomodoro', 'stato', { ph: st.ph, run: st.run, end: st.run ? st.end : 0, left: st.run ? null : st.left, n: st.n, set, log: st.log, upd: now() });
    if (lateBy < 120000) {
      const body = first === 'w' ? (st.ph === 'l' ? `Pomodoro finito! Pausa lunga di ${set.l} minuti` : `Pomodoro finito: pausa di ${set.s} minuti`) : 'Pausa finita: si torna a lavorare';
      await pushAll({ title: '🍅 Capri · Pomodoro', body: body + (st.run ? ' (già partita)' : ''), tag: 'capri-pomodoro', url: './#oggi' });
    }
  } catch (e) { log('⚠ Pomodoro:', e.message); } finally { pomBusy = false; }
}
setInterval(() => { pomodoroTick(); }, 3000);

// ------------------------------------------------------------------ testi delle canzoni (LRCLIB: archivio aperto, testi sincronizzati)
const LRC_URL = process.env.CAPRI_LRC_URL || 'https://lrclib.net';
const LRC_DIR = path.join(DATA, 'testi');
async function lyrics(id, q) {
  const f = path.join(LRC_DIR, id.replace(/[^\w-]/g, '') + '.json');
  try { const c = JSON.parse(await fsp.readFile(f, 'utf8')); if (c.found || now() - c.at < 7 * 864e5) return c; } catch (e) {}
  const H = { 'User-Agent': 'Capri/1.0 (sito personale)' }, clean = (x) => String(x || '').replace(/\s*[\(\[](?:feat|ft)\.?[^\)\]]*[\)\]]/gi, '').trim();
  let j = null;
  try {
    const qs = new URLSearchParams({ track_name: clean(q.t), artist_name: clean(String(q.a || '').split(/,|;| feat\.? | x /i)[0]) });
    if (q.al) qs.set('album_name', q.al); if (+q.d) qs.set('duration', String(Math.round(+q.d)));
    let r = await fetch(`${LRC_URL}/api/get?${qs}`, { headers: H, signal: AbortSignal.timeout(15000) });
    if (r.ok) j = await r.json();
    if (!j || (!j.syncedLyrics && !j.plainLyrics)) {
      r = await fetch(`${LRC_URL}/api/search?${new URLSearchParams({ track_name: clean(q.t), artist_name: qs.get('artist_name') })}`, { headers: H, signal: AbortSignal.timeout(15000) });
      const L = r.ok ? await r.json() : [];
      j = (Array.isArray(L) ? L : []).filter((x) => x.syncedLyrics || x.plainLyrics).sort((a, b) => (b.syncedLyrics ? 1 : 0) - (a.syncedLyrics ? 1 : 0) || Math.abs((a.duration || 0) - (+q.d || 0)) - Math.abs((b.duration || 0) - (+q.d || 0)))[0] || null;
    }
  } catch (e) { throw new Error('LRCLIB non raggiungibile: ' + e.message); }
  const out = j ? { found: true, synced: j.syncedLyrics || '', plain: j.plainLyrics || '', inst: !!j.instrumental, at: now() } : { found: false, at: now() };
  await fsp.mkdir(LRC_DIR, { recursive: true }); await fsp.writeFile(f, JSON.stringify(out)); return out;
}

// ------------------------------------------------------------------ meteo (Open-Meteo: gratuito, senza chiave; il sito non contatta siti esterni, passa dal tablet)
const METEO_URL = process.env.CAPRI_METEO_URL || 'https://api.open-meteo.com';
const GEO_URL = process.env.CAPRI_GEO_URL || 'https://geocoding-api.open-meteo.com';
let METEO = { at: 0, key: '', data: null };
async function meteo(force) {
  const loc = (getDoc('config', 'main') || {}).meteo; if (!loc || !isFinite(+loc.lat)) return null;
  const key = `${(+loc.lat).toFixed(3)},${(+loc.lon).toFixed(3)}`;
  if (!force && METEO.key === key && now() - METEO.at < 25 * 60e3 && METEO.data) return METEO.data;
  const q = new URLSearchParams({ latitude: loc.lat, longitude: loc.lon, timezone: 'Europe/Rome', forecast_days: '3',
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,is_day,precipitation',
    hourly: 'temperature_2m,precipitation_probability,weather_code', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset' });
  const r = await fetch(`${METEO_URL}/v1/forecast?${q}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('meteo ' + r.status);
  const j = await r.json(); METEO = { at: now(), key, data: { ...j, place: loc.name || '' } }; return METEO.data;
}
// riga per il riepilogo del mattino
function meteoLine() {
  const d = METEO.data && METEO.data.daily; if (!d || !d.time) return '';
  const i = d.time.indexOf(romeToday()); if (i < 0) return '';
  const p = d.precipitation_probability_max[i], max = Math.round(d.temperature_2m_max[i]), min = Math.round(d.temperature_2m_min[i]);
  return `🌡 ${min}°/${max}°${p >= 50 ? ` · ☔ pioggia ${p}%: prendi l'ombrello` : p >= 25 ? ` · pioggia possibile (${p}%)` : ''}`;
}

// ------------------------------------------------------------------ calendario privato (.ics)
function calendar() {
  const L = (c) => Object.entries(DB.docs[c] || {}).map(([id, d]) => ({ ...d, _id: id }));
  return buildICS({ tickets: L('tickets'), eventi: L('eventi'), abbonamenti: [], site: DB.meta.url || '' }, romeToday()); // Finanze tolta: niente pagamenti
}
function calState() {
  const f = getDoc('calfeed', 'main'); if (!f || !f.token) return;
  const { events } = calendar();
  const prev = getDoc('calstate', 'main') || {};
  if (prev.events === events && prev.file === f.token + '.ics' && now() - (prev.at || 0) < 3500e3) return;
  setDoc('calstate', 'main', { at: now(), events, file: f.token + '.ics' });
}

// ------------------------------------------------------------------ copie di sicurezza ogni notte
function backupDir() {
  const shared = path.join(HOME, 'storage', 'shared');
  return opt('--backup', DB.meta.backupDir || (fs.existsSync(shared) ? path.join(shared, 'Documents', 'Capri backup') : path.join(DATA, 'backup')));
}
async function backup(force) {
  const day = romeToday();
  if (!force && DB.meta.lastBackup === day) return;
  const dir = backupDir();
  try {
    await fsp.mkdir(path.join(dir, 'allegati'), { recursive: true });
    await saving; await writeDb();
    // copia senza segreti: niente sessioni né password della casella email (la cartella è leggibile da altre app)
    const safe = { ...DB, sessions: {}, docs: { ...DB.docs, apitoken: undefined, calfeed: undefined }, meta: { ...DB.meta, keys: undefined, mail: DB.meta.mail ? { ...DB.meta.mail, pass: '' } : undefined } };
    await fsp.writeFile(path.join(dir, `capri-${day}.json`), JSON.stringify(safe));
    try { await fsp.writeFile(path.join(dir, 'rizzler.json'), JSON.stringify(await RIZZ.copia())); } catch (e) {} // senza PIN né accessi: la cartella la leggono anche altre app
    try { if (ospRead().ora) await fsp.writeFile(path.join(dir, 'ospite.json'), JSON.stringify(OSP)); } catch (e) {}
    const files = (await fsp.readdir(dir)).filter((f) => /^capri-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    for (const f of files.slice(0, -14)) await fsp.unlink(path.join(dir, f)).catch(() => {});
    for (const u of await fsp.readdir(path.join(DATA, 'allegati')).catch(() => [])) {
      for (const f of await fsp.readdir(path.join(DATA, 'allegati', u)).catch(() => [])) {
        const dst = path.join(dir, 'allegati', u, f);
        if (!fs.existsSync(dst)) { await fsp.mkdir(path.dirname(dst), { recursive: true }); await fsp.copyFile(path.join(DATA, 'allegati', u, f), dst); }
      }
    }
    DB.meta.lastBackup = day; save();
    log('💾 Copia di sicurezza fatta in', dir);
  } catch (e) { log('⚠ Copia di sicurezza non riuscita:', e.message); }
}

// ------------------------------------------------------------------ sveglia con la musica (suona il tablet)
const ALARM = { run: false, stop: false, started: 0, cur: '' };
const agent = (what, id) => fetch(`http://127.0.0.1:${MUSIC_PORT}/${what}/${id}?${msig(what + '.' + id, musicKey())}`, { signal: AbortSignal.timeout(15000) }).then((r) => r.json()).catch((e) => ({ ok: false, error: e.message }));
function termuxVol(v) { return new Promise((ok) => { try { const pr = spawn('termux-volume', ['music', String(v)], { stdio: 'ignore' }); pr.on('error', () => ok(false)); pr.on('close', () => ok(true)); setTimeout(() => ok(false), 5000); } catch (e) { ok(false); } }); }
async function alarmIds(src) {
  const lib = await musicLib(); const by = new Set(lib.map((t) => t.i)); let ids = [];
  if (src === 'likes') ids = ((getDoc('music', 'likes') || {}).ids || []);
  else if (src === 'added') ids = lib.filter((t) => (+t.m || 0) >= Date.now() / 1000 - 30 * 86400).map((t) => t.i);
  else if (src === 'top') { const p = (getDoc('music', 'plays') || {}).ids || {}; ids = Object.keys(p).sort((a, b) => p[b][0] - p[a][0]).slice(0, 60); }
  else if (src && (getDoc('playlists', src) || {}).ids) ids = getDoc('playlists', src).ids;
  ids = ids.filter((i) => by.has(i)); if (!ids.length) ids = lib.map((t) => t.i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}
async function alarmRun(cfg, test) {
  if (ALARM.run) return; Object.assign(ALARM, { run: true, stop: false, started: now(), cur: '' });
  log('⏰ Sveglia: parte la musica'); broadcast({ eventType: 'ALARM', run: true });
  try {
    const ids = await alarmIds(cfg.src), vol = Math.max(1, Math.min(15, +cfg.vol || 9)), lim = (test ? 1 : Math.max(5, +cfg.min || 30)) * 60000;
    const lib = Object.fromEntries((await musicLib()).map((t) => [t.i, t]));
    await termuxVol(Math.min(3, vol));
    let k = 0;
    for (const id of ids) {
      if (ALARM.stop || now() - ALARM.started > lim) break;
      const r = await agent('play', id); if (!r.ok) { log('⚠ Sveglia:', r.error || 'non riesco a suonare'); break; }
      ALARM.cur = lib[id] ? `${lib[id].a} - ${lib[id].t}` : ''; broadcast({ eventType: 'ALARM', run: true, cur: ALARM.cur });
      await new Promise((r2) => setTimeout(r2, 2500));
      while (!ALARM.stop && now() - ALARM.started < lim) {
        if (k < 8) { k++; await termuxVol(Math.round(Math.min(3, vol) + (vol - Math.min(3, vol)) * k / 8)); } // volume che sale piano
        const st = await agent('playing', 'x'); if (!st.playing) break;
        for (let w = 0; w < 15 && !ALARM.stop; w++) await new Promise((r2) => setTimeout(r2, 1000));
      }
    }
  } catch (e) { log('⚠ Sveglia:', e.message); }
  await agent('stopplay', 'x');
  Object.assign(ALARM, { run: false, cur: '' }); broadcast({ eventType: 'ALARM', run: false });
}
function alarmTick() {
  const cfg = getDoc('music', 'alarm'); if (!cfg || !cfg.on || ALARM.run) return;
  const r = rome(new Date()), [h, m] = String(cfg.ora || '07:00').split(':').map(Number);
  const dow = (new Date().getDay() + 6) % 7; // 0 = lunedì
  if (cfg.days && cfg.days.length && !cfg.days.includes(dow)) return;
  const nowMin = r.hour * 60 + new Date().getMinutes(), at = h * 60 + m;
  if (nowMin < at || nowMin > at + 5 || DB.meta.alarmDay === r.today) return;
  DB.meta.alarmDay = r.today; save();
  alarmRun(cfg);
}

// ------------------------------------------------------------------ modalità festa: gli ospiti sul Wi-Fi di casa chiedono canzoni
const PARTY = { on: false, code: '', host: '', until: 0, ora: null, req: [], guests: new Map(), lastByIp: new Map() };
const FESTA_HTML = (() => { try { return fs.readFileSync(path.join(SITE, 'server', 'festa.html'), 'utf8'); } catch (e) { return ''; } })();
const FESTA_CSP = (() => { const m = FESTA_HTML.match(/<script>([\s\S]*?)<\/script>/); const h = m ? createHash('sha256').update(m[1]).digest('base64') : '';
  return `default-src 'none'; script-src 'sha256-${h}'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`; })();
function partyActive() { if (PARTY.on && now() > PARTY.until) { partyStop(); } return PARTY.on; }
function partyStop() { Object.assign(PARTY, { on: false, code: '', host: '', ora: null, req: [] }); PARTY.guests.clear(); broadcast({ eventType: 'PARTY', on: false }); }
function guest(req) { const g = cookies(req).capri_g; return g && PARTY.guests.has(g) ? PARTY.guests.get(g) : null; }
let PLIB = { at: 0, tracks: [] };
async function partyLib() { if (now() - PLIB.at < 60000 && PLIB.tracks.length) return PLIB.tracks;
  const del = (getDoc('music', 'deleted') || {}).ids || {};
  PLIB = { at: now(), tracks: (await musicLib()).filter((t) => !del[t.i]).map((t) => ({ i: t.i, t: t.t, a: t.a, al: t.al || '', pic: t.pic ? 1 : 0 })) }; return PLIB.tracks; }
async function festa(req, res, u) {
  const p = u.pathname, m = req.method, ip = req.socket.remoteAddress || '';
  if (p === '/festa' || p === '/festa/') return send(res, 200, FESTA_HTML, MIME['.html'], { 'Content-Security-Policy': FESTA_CSP });
  if (m !== 'GET' && req.headers['x-capri'] !== '1') return fail(res, 403, 'richiesta non valida');
  if (p === '/festa/api/entra' && m === 'POST') {
    const b = await readJson(req, 4096);
    if (tooMany('festa' + ip)) return fail(res, 429, 'Troppi tentativi: aspetta qualche minuto'); // dopo la lettura, come in /api/login
    if (!partyActive()) return fail(res, 400, 'La festa non è attiva');
    if (String(b.code || '') !== PARTY.code) { (tries.get('festa' + ip) || []).push(now()); return fail(res, 400, 'Codice sbagliato'); }
    const g = randomBytes(18).toString('base64url'); PARTY.guests.set(g, { ip, at: now(), n: 0 });
    return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': `capri_g=${g}; HttpOnly; SameSite=Strict; Path=/festa; Max-Age=43200` });
  }
  const gg = guest(req);
  if (!partyActive() || !gg) return fail(res, 401, 'La festa è finita o il codice è cambiato');
  if (p === '/festa/api/lib') return send(res, 200, { tracks: await partyLib() });
  if (p === '/festa/api/stato') return send(res, 200, { ora: PARTY.ora, req: PARTY.req.slice(-15).map((r) => ({ i: r.i, t: r.t, a: r.a, by: r.by, pic: r.pic })) });
  if (p === '/festa/api/chiedi' && m === 'POST') {
    const b = await readJson(req), lib = await partyLib(), t = lib.find((x) => x.i === b.id);
    if (!t) return fail(res, 400, 'Canzone non trovata');
    const last = PARTY.lastByIp.get(ip) || 0; if (now() - last < 15000) return fail(res, 429, 'Aspetta qualche secondo prima di chiederne un\'altra');
    if (gg.n >= 25) return fail(res, 429, 'Hai già chiesto tante canzoni: lascia spazio agli altri');
    if (PARTY.req.slice(-30).some((r) => r.i === t.i && now() - r.at < 30 * 60000)) return fail(res, 409, 'È già nella coda');
    PARTY.lastByIp.set(ip, now()); gg.n++;
    const r = { ...t, by: String(b.nome || '').replace(/[<>]/g, '').trim().slice(0, 24), at: now() };
    PARTY.req.push(r); PARTY.req = PARTY.req.slice(-60);
    broadcast({ eventType: 'PARTY', on: true, add: { id: t.i, by: r.by, t: t.t } });
    return send(res, 200, { ok: true });
  }
  const cm = p.match(/^\/festa\/cover\/([0-9a-f]{16})$/);
  if (cm) return proxyMusic(req, res, `/c/${cm[1]}?${msig('c.' + cm[1], musicKey())}`);
  fail(res, 404, 'non trovato');
}


// ------------------------------------------------------------------ giochi: la sala dove si entra col QR (server/giochi.mjs)
// «A tutti» = indirizzo pubblico (Funnel) acceso solo finché la sala è aperta; se era già acceso da Nico non lo tocco, né prima né dopo.
// DB.meta.pubblico.giochi segna che l'ha acceso la sala: se il server si riavvia a metà, all'avvio lo richiudo.
const GIOCHI = createGiochi({ dir: HERE, sec: SEC, send, fail, cookies, tooMany, log, broadcast, segna: (k) => (tries.get(k) || tries.set(k, []).get(k)).push(now()) });
const COLLAUDO = collaudo(createGiochi, GIOCHI_ELENCO, (n) => randomInt(n), log); // partite intere con giocatori finti e orologio finto: non toccano la sala vera
const giochiPub = () => !!(DB.meta.pubblico && DB.meta.pubblico.giochi) && !fs.existsSync(pubFile());
let gxBusy = false;
function giochiLink() { const base = GIOCHI.stato().fuori ? DB.meta.url : DB.meta.lan; return base && GIOCHI.aperta() ? base.replace(/\/*$/, '/') + 'giochi#' + GIOCHI.codice() : ''; }
function giochiHost() {
  const link = giochiLink(), pb = DB.meta.pubblico || {}, sala = GIOCHI.stato();
  return { sala, link, qr: link ? 'data:image/svg+xml;utf-8,' + encodeURIComponent(qrSvg(link)) : '',
    fino: sala.fuori && !fs.existsSync(pubFile()) && pb.until > now() ? Math.min(pb.until, sala.fine) : 0 };
}
async function giochiChiudi() { GIOCHI.chiudi(); if (giochiPub()) await pubOff(); }
async function giochiApri(req, b) {
  if (b.prova) { if (GIOCHI.aperta()) await giochiChiudi(); GIOCHI.apri({ nome: b.nome, fuori: false, prova: { bot: +b.prova } }); return; }
  if (!b.fuori) { if (!DB.meta.lan) throw Object.assign(new Error('Il tablet non è collegato al Wi-Fi di casa'), { code: 409 }); if (GIOCHI.aperta()) await giochiChiudi(); GIOCHI.apri({ nome: b.nome, fuori: false }); return; }
  const st = await pubState();
  if (!st.on) {
    if (!['lan', 'tailnet', 'locale'].includes(origin(req))) throw Object.assign(new Error('Per aprire a tutti collegati al Wi-Fi di casa o accendi Tailscale su questo dispositivo.'), { code: 403 });
    if (!tfa().on) throw Object.assign(new Error('Per aprire a tutti attiva prima la verifica in due passaggi (menu ⋯): protegge il resto di Capri mentre l’indirizzo è pubblico.'), { code: 409 });
    await pubOn(6); DB.meta.pubblico.giochi = true; save();
  }
  if (!DB.meta.url) { if (giochiPub()) await pubOff(); throw Object.assign(new Error('Capri non ha ancora un indirizzo Tailscale'), { code: 409 }); }
  GIOCHI.apri({ nome: b.nome, fuori: true });
}
setInterval(() => { if (GIOCHI.scaduta()) giochiChiudi().catch((e) => log('⚠ Giochi:', e.message)); }, 60e3).unref();
setTimeout(() => { if (!GIOCHI.aperta() && !gxBusy && giochiPub()) pubOff().catch((e) => log('⚠ Giochi:', e.message)); }, 15e3).unref();

// ------------------------------------------------------------------ The Rizzler (27 dic): programma a parte, vedi rizzler-ponte.mjs
const RIZZ = createRizzler({ site: SITE, dati: DATA, porta: +opt('--porta-rizzler', 8091), gestione: +opt('--porta-rizzler', 8091) + 1, ts, pubOk: PUB_OK, indirizzo: () => DB.meta.url || '', log });

// alle 20: se il locale è aperto e domani non c'è niente in programma, un avviso a Nico (una volta al giorno)
async function rizzTick() {
  const g = romeToday(); if (hhmm() < '20:00' || DB.meta.rizzAvviso === g || !fs.existsSync(path.join(DATA, 'rizzler-pubblico'))) return;
  const s = await RIZZ.stato(), d = new Date(Date.parse(g + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); DB.meta.rizzAvviso = g; save(); if (s.ind.some((r) => r.giorno === d)) return;
  const n = await pushAll({ title: 'The Rizzler è a corto di idee', body: 'Domani non c’è nessun indovinello in programma. Tocca per scriverne uno.', tag: 'capri-rizzler', url: './#rizzler' }); log(`🔔 The Rizzler: manca l'indovinello di domani (${n} dispositivi)`);
}
setInterval(() => { rizzTick().catch(() => {}); }, 60e3).unref();

// ------------------------------------------------------------------ stato del tablet
let BAT = { at: 0, v: null };
function battery() {
  // serve l'app Termux:API (facoltativa); se manca rispondo senza batteria
  if (now() - BAT.at < 120000) return Promise.resolve(BAT.v);
  return new Promise((ok) => {
    let done = false; const fin = (v) => { if (done) return; done = true; BAT = { at: now(), v }; ok(v); };
    try {
      const pr = spawn('termux-battery-status', [], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = '';
      pr.on('error', () => fin(null)); pr.stdout.on('data', (d) => { out += d; });
      pr.on('close', () => { try { const j = JSON.parse(out); fin({ pct: j.percentage, carica: /CHARG|FULL/.test(j.status || '') || j.plugged !== 'UNPLUGGED', temp: j.temperature }); } catch (e) { fin(null); } });
      setTimeout(() => { try { pr.kill(); } catch (e) {} fin(null); }, 6000);
    } catch (e) { fin(null); }
  });
}
async function dirSize(d) {
  let n = 0; for (const e of await fsp.readdir(d, { withFileTypes: true }).catch(() => [])) { const f = path.join(d, e.name); n += e.isDirectory() ? await dirSize(f) : (await fsp.stat(f).catch(() => ({ size: 0 }))).size; } return n;
}
async function tabletStatus() {
  let disk = null;
  try { const st = await fsp.statfs(TERMUX && fs.existsSync(path.join(HOME, 'storage', 'shared')) ? path.join(HOME, 'storage', 'shared') : DATA); disk = { libero: st.bavail * st.bsize, totale: st.blocks * st.bsize }; } catch (e) {}
  const files = Object.values(DB.docs).reduce((n, c) => n + Object.keys(c).length, 0);
  return {
    server: VERSION, build: BUILD, acceso: STARTED, ora: now(), batteria: await battery(), disco: disk,
    dati: { elementi: files, peso: (await fsp.stat(DB_FILE).catch(() => ({ size: 0 }))).size, allegati: await dirSize(path.join(DATA, 'allegati')) },
    backup: { dir: backupDir(), ultimo: DB.meta.lastBackup || null }, musica: { ok: MUSIC.ok, brani: ((getDoc('music', 'host') || {}).info || {}).tracks || 0, cartella: musicFolder() },
    yt: !!ytBin(), ytv: ytVersion(), ffmpeg: !!ffmpegBin(), indirizzi: { fuori: DB.meta.url || '', casa: DB.meta.lan || '' },
    spegnimenti: (DB.meta.downs || []).slice(0, 10), guardiano: { visto: DB.meta.guardianoVisto || 0, eventi: (DB.meta.guardiano || []).slice(0, 10) },
    ovunque: fs.existsSync(path.join(DATA, 'ovunque')), riavvioTablet: now() - os.uptime() * 1000,
    aggiornamento: (() => { updReadResult(); const c = updCfg(); return { on: !!c.on, versione: (c.sha || '').slice(0, 7), nuova: c.latest && c.latest !== c.sha && c.latest !== c.bad ? c.latest.slice(0, 7) : '', controllato: c.checked || 0, attesa: c.wait || '', ultimo: c.last || null, err: c.err || '', inCorso: UPD.busy }; })(),
  };
}

// ------------------------------------------------------------------ copia cifrata (scaricabile) e ripristino
const MAGIC = Buffer.from('CAPRIBK1');
async function packAll() {
  const files = {};
  const root = path.join(DATA, 'allegati');
  for (const u of await fsp.readdir(root).catch(() => [])) for (const f of await fsp.readdir(path.join(root, u)).catch(() => [])) files[u + '/' + f] = (await fsp.readFile(path.join(root, u, f))).toString('base64');
  const covers = {};
  for (const f of await fsp.readdir(COVER_DIR).catch(() => [])) if (/^[0-9a-f]{16}\.jpg$/.test(f)) covers[f] = (await fsp.readFile(path.join(COVER_DIR, f))).toString('base64');
  await saving;
  return Buffer.from(JSON.stringify({ v: 1, at: new Date().toISOString(), db: { ...DB, sessions: {} }, files, covers }));
}
function encrypt(buf, pw) {
  const salt = randomBytes(16), iv = randomBytes(12), key = scryptSync(String(pw), salt, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1048576 });
  const c = createCipheriv('aes-256-gcm', key, iv); const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), enc]);
}
function decrypt(buf, pw) {
  if (!buf.subarray(0, 8).equals(MAGIC)) throw new Error('non è una copia di Capri');
  const salt = buf.subarray(8, 24), iv = buf.subarray(24, 36), tag = buf.subarray(36, 52), key = scryptSync(String(pw), salt, 32, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1048576 });
  const d = createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(tag);
  try { return Buffer.concat([d.update(buf.subarray(52)), d.final()]); } catch (e) { throw new Error('password sbagliata o file rovinato'); }
}
async function ripristina() {
  const f = ARGS[ARGS.indexOf('--ripristina') + 1];
  const bdir = backupDir();
  let file = f && !f.startsWith('--') ? path.resolve(f) : null;
  if (!file) {
    const list = (await fsp.readdir(bdir).catch(() => [])).filter((x) => /^capri-.*\.(json|capri)$/.test(x)).sort().reverse();
    if (!list.length) { console.log('  Nessuna copia trovata in', bdir); process.exit(1); }
    console.log('\n  Copie disponibili in', bdir); list.slice(0, 14).forEach((x, i) => console.log(`   ${i + 1}) ${x}`));
    const n = +(await ask('  Quale ripristino? (numero) ')); if (!list[n - 1]) { console.log('  Annullato.'); process.exit(0); }
    file = path.join(bdir, list[n - 1]);
  }
  let raw = await fsp.readFile(file), pack;
  if (raw.subarray(0, 8).equals(MAGIC)) pack = JSON.parse(decrypt(raw, process.env.CAPRI_PASSWORD_COPIA || await ask('  Password della copia: ', true)));
  else { const db = JSON.parse(raw); pack = { db, files: {}, covers: {} }; }
  const db = pack.db; if (!db || !db.docs) throw new Error('copia non valida');
  const n = Object.values(db.docs).reduce((a, c) => a + Object.keys(c).length, 0);
  if (!has('--si') && !/^s/i.test(await ask(`  La copia contiene ${n} elementi e ${Object.keys(pack.files || {}).length} allegati. Sostituisco i dati attuali? (prima ne faccio una copia) (si/no) `))) { console.log('  Annullato.'); process.exit(0); }
  await backup(true);
  DB = { ...DB, ...db, sessions: {}, meta: { ...db.meta, url: DB.meta.url, lan: DB.meta.lan } };
  if (!DB.user && db.user) DB.user = db.user;
  for (const [p, b] of Object.entries(pack.files || {})) if (okPath(p)) { await fsp.mkdir(path.dirname(fileOf(p)), { recursive: true }); await fsp.writeFile(fileOf(p), Buffer.from(b, 'base64'), { mode: 0o600 }); }
  for (const [f2, b] of Object.entries(pack.covers || {})) if (/^[0-9a-f]{16}\.jpg$/.test(f2)) await fsp.writeFile(path.join(COVER_DIR, f2), Buffer.from(b, 'base64'));
  await writeDb();
  console.log('  ✓ Ripristino fatto. Riavvia Capri con:  capri riavvia');
}


// ------------------------------------------------------------------ Libri (EPUB, PDF, TXT nella cartella Libri del tablet)
const SHARED = path.join(HOME, 'storage', 'shared');
const LIBRI_DIR = path.resolve(opt('--libri', process.env.CAPRI_LIBRI || path.join(SHARED, 'Libri')));
try { fs.mkdirSync(LIBRI_DIR, { recursive: true }); } catch (e) {}
const LIBRI = createLibrary({ dirs: [...new Set([LIBRI_DIR, path.join(SHARED, 'Books'), path.join(SHARED, 'Documents', 'Libri')])].filter((d) => d === LIBRI_DIR || fs.existsSync(d)),
  cacheFile: path.join(DATA, 'libri.json'), coverDir: path.join(DATA, 'libri-copertine'), log });
const BOOK_MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bmp': 'image/bmp', '.avif': 'image/avif' };
async function libriApi(req, res, u, p, m) {
  if (p === '/api/libri' && m === 'GET') {
    const l = await LIBRI.scan(u.searchParams.get('rileggi') === '1');
    return send(res, 200, { dir: LIBRI_DIR.replace(SHARED, 'Memoria interna'), libri: l.map(({ file, ...b }) => b) });
  }
  if (p === '/api/libri/carica' && m === 'POST') {
    let name = path.basename(String(u.searchParams.get('nome') || '')).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 180);
    if (!name || !BOOK_EXT.test(name)) return fail(res, 400, 'Sono accettati solo file EPUB, PDF e TXT');
    let dest = path.join(LIBRI_DIR, name), k = 1; while (fs.existsSync(dest)) dest = path.join(LIBRI_DIR, name.replace(BOOK_EXT, ` (${++k}).$1`));
    const tmp = dest + '.parziale'; let n = 0, tooBig = false;
    await new Promise((ok, ko) => { const w = fs.createWriteStream(tmp);
      req.on('data', (c) => { n += c.length; if (n > 400 * 1048576) { tooBig = true; req.destroy(); w.destroy(); ok(); } });
      req.pipe(w); w.on('finish', ok); w.on('error', ko); req.on('error', ko); });
    if (tooBig) { await fsp.unlink(tmp).catch(() => {}); return fail(res, 413, 'File troppo grande (massimo 400 MB)'); }
    await fsp.rename(tmp, dest); const l = await LIBRI.scan(true); const b = l.find((x) => x.file === dest);
    log(`📚 Libro aggiunto: ${path.basename(dest)}`); return send(res, 200, { ok: true, id: b ? b.id : null });
  }
  const lm = p.match(/^\/api\/libri\/([0-9a-f]{16})\/(copertina|indice|cap\/(\d+)|res|file)$/);
  if (!lm || m !== 'GET') return fail(res, 404, 'non trovato');
  const id = lm[1], what = lm[2];
  if (what === 'copertina') {
    const b = await LIBRI.find(id); if (!b || !b.cover) return fail(res, 404, 'nessuna copertina');
    let data; try { data = await fsp.readFile(LIBRI.coverFile(id)); } catch (e) { return fail(res, 404, 'nessuna copertina'); }
    const c = (JSON.parse(await fsp.readFile(path.join(DATA, 'libri.json'), 'utf8').catch(() => '{}'))[id] || {});
    return send(res, 200, data, c.coverType || 'image/jpeg', { 'Cache-Control': 'private, max-age=604800', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
  }
  if (what === 'indice') { const x = await LIBRI.index(id); return x ? send(res, 200, x) : fail(res, 404, 'libro non trovato'); }
  if (lm[3] != null) { const x = await LIBRI.chapter(id, +lm[3]); return x ? sendZ(req, res, 200, x) : fail(res, 404, 'capitolo non trovato'); }
  if (what === 'res') {
    const r = await LIBRI.resource(id, u.searchParams.get('p') || ''); if (!r) return fail(res, 404, 'risorsa non trovata');
    const type = BOOK_MIME[path.extname(r.name).toLowerCase()]; if (!type) return fail(res, 415, 'tipo non servito');
    return send(res, 200, r.data, type, { 'Cache-Control': 'private, max-age=604800', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
  }
  if (what === 'file') {
    const b = await LIBRI.find(id); if (!b) return fail(res, 404, 'libro non trovato');
    const type = { pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', epub: 'application/epub+zip' }[b.ext];
    const st = await fsp.stat(b.file); const h = { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'private, max-age=3600', ...SEC, ...(b.ext === 'pdf' ? {} : { 'Content-Security-Policy': "default-src 'none'; sandbox" }), 'Content-Disposition': `${b.ext === 'pdf' ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(path.basename(b.file))}` };
    res.writeHead(200, h); fs.createReadStream(b.file).pipe(res); return;
  }
  return fail(res, 404, 'non trovato');
}

// ------------------------------------------------------------------ server HTTP
// rete di casa: solo indirizzi privati (192.168…, 10…, 172.16-31…, fe80…), mai da internet
const isPrivate = (a) => { a = String(a || '').replace(/^::ffff:/, ''); return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.|fe80:|fc|fd|::1$)/i.test(a); };
async function lanAddress() {
  // senza permessi speciali: chiedo al sistema da quale indirizzo uscirebbe un pacchetto (non viene inviato niente)
  try { for (const l of Object.values(os.networkInterfaces())) for (const x of l || []) if (x.family === 'IPv4' && !x.internal && isPrivate(x.address) && !x.address.startsWith('100.')) return x.address; } catch (e) {}
  return new Promise((ok) => { const so = dgram.createSocket('udp4'); so.on('error', () => ok('')); so.connect(53, '192.168.1.1', () => { const a = so.address().address; so.close(); ok(isPrivate(a) ? a : ''); }); });
}
const handler = async (req, res) => {
  if (STOP) { req.socket.destroy(); return; } // mi sto spegnendo
  // 22 dic: indirizzo malformato («//») o errore in una copertina = risposta d'errore; prima la richiesta restava appesa senza risposta
  let u; try { u = new URL(req.url, 'http://x'); } catch (e) { return fail(res, 400, 'indirizzo non valido'); }
  const p = u.pathname;
  const ip = (() => { const a = String((!req.lan && fwdIp(req)) || req.socket.remoteAddress || '').replace(/^::ffff:/, ''); return a.includes(':') ? 'v6:' + v6net(a) : a; })(); // IPv6: un attaccante ha un /64 intero, quindi si conta per /64
  try {
    if (p === '/festa' || p.startsWith('/festa/')) { if (!req.lan) return fail(res, 404, 'non trovato'); return await festa(req, res, u); }
    if (p === '/giochi' || p.startsWith('/giochi/')) return await GIOCHI.ospiti(req, res, u, ip, trusted(req));
    if (p.startsWith('/musica-api/c/')) return await coverThumb(req, res, p.slice('/musica-api/c/'.length), u.searchParams);
    if (p.startsWith('/musica-api/')) return proxyMusic(req, res, p.slice('/musica-api'.length) + u.search);
    if (p.startsWith('/cal/') && /^\/cal\/[\w-]{32,80}\.ics$/.test(p)) {
      const f = getDoc('calfeed', 'main') || {}, want = '/cal/' + f.token + '.ics';
      if (!f.token || p.length !== want.length || !timingSafeEqual(Buffer.from(p), Buffer.from(want))) return fail(res, 404, 'non trovato');
      return send(res, 200, calendar().text, MIME['.ics'], { 'Cache-Control': 'max-age=300' });
    }
    if (/^\/(api|rest\/v1)\/rpc\/capri_(foto|api)$/.test(p) && tooMany('tok' + ip)) return fail(res, 429, 'Troppi tentativi: riprova tra qualche minuto');
    if (p === '/api/rpc/capri_foto' || p === '/rest/v1/rpc/capri_foto') return send(res, 200, await capriFoto(req, u));
    // «Condividi» dell'app installata quando il service worker non c'è ancora: non leggo niente, torno al sito
    if (p === '/condividi' && req.method === 'POST') { req.resume(); res.writeHead(303, { Location: './#condividi', ...SEC }); return res.end(); }
    if (p === '/api/rpc/capri_api' || p === '/rest/v1/rpc/capri_api') {
      if (req.method === 'OPTIONS') return send(res, 204, '');
      const b = await readJson(req); if (tooMany('tok' + ip)) return fail(res, 429, 'Troppi tentativi: riprova tra qualche minuto'); // anche dopo la lettura, come in /api/login
      return send(res, 200, await capriApi(b));
    }
    if (p.startsWith('/mcp/')) return await MCP.handle(req, res, p.slice(5), readJson, send);
    if (p.startsWith('/api/')) return await api(req, res, u, ip); // await: così un errore dentro api() arriva al catch e riceve una risposta
    if (req.method === 'GET' || req.method === 'HEAD') { if (await serveStatic(req, res, p)) return; }
    fail(res, 404, 'non trovato');
  } catch (e) {
    if (e.message === 'token non valido') (tries.get('tok' + ip) || tries.set('tok' + ip, []).get('tok' + ip)).push(now());
    if (!res.headersSent) fail(res, e.code >= 400 && e.code < 600 ? e.code : 500, e.code >= 400 ? e.message : 'errore interno');
    if (!(e.code >= 400)) log('⚠ Errore:', e.stack || e.message);
  }
};
const server = http.createServer(handler);
const lanServer = http.createServer((req, res) => {
  if (!isPrivate(req.socket.remoteAddress) && !process.env.CAPRI_CASA_PROVA) { req.socket.destroy(); return; }
  req.lan = true; return handler(req, res);
});

async function api(req, res, u, ip) {
  const p = u.pathname, m = req.method;
  if (m !== 'GET' && req.headers['x-capri'] !== '1') return fail(res, 403, 'richiesta non valida');
  if (p === '/api/guardiano' && m === 'POST' && !req.lan && origin(req) === 'locale') { // l'app Capri Guardiano sullo stesso tablet
    const b = await readJson(req); const e = { at: now(), t: String(b.evento || '').slice(0, 200) };
    if (e.t) { DB.meta.guardiano = [e, ...(DB.meta.guardiano || [])].slice(0, 40); DB.meta.guardianoVisto = now(); save(); }
    else { DB.meta.guardianoVisto = now(); } // solo «ci sono»
    return send(res, 200, { ok: true });
  }
  if (p === '/api/login' && m === 'POST') {
    { const w = netSlow(req); if (w) await new Promise((r) => setTimeout(r, w)); }
    const b = await readJson(req, 4096);
    // DOPO aver letto la richiesta, e da qui al conteggio nessuna attesa: prima tante richieste insieme passavano tutte il controllo (24 dic)
    if (tooMany(ip)) return fail(res, 429, 'Troppi tentativi: riprova tra qualche minuto');
    if (!DB.user || !DB.user.hash) return fail(res, 400, 'Password non ancora impostata: esegui capri-server con --password o --importa');
    const okMail = !b.email || !DB.user.email || String(b.email).trim().toLowerCase() === DB.user.email.toLowerCase();
    const from = origin(req);
    if (from === 'internet' && !tfa().on) return fail(res, 403, 'Da internet si entra solo con la verifica in due passaggi. Attivala una volta da casa o con Tailscale: menu ⋯ → Sicurezza.');
    if (!okMail || !checkPw(b.password || '')) { tries.get(ip).push(now()); netFail(req); return fail(res, 400, 'Invalid login credentials'); }
    const tok = newSession(req);
    if (from === 'internet') { DB.sessions[sha(tok)].need2 = true; save(); }
    return send(res, 200, { user: { id: DB.user.id, email: DB.user.email }, need2: from === 'internet' }, undefined,
      { 'Set-Cookie': `capri_s=${tok}; HttpOnly;${req.lan ? '' : ' Secure;'} SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}` });
  }
  const s = session(req);
  if (!s) return fail(res, 401, 'Non hai fatto l’accesso');
  const need2 = !!(s.need2 && !s.aal2);
  if (p === '/api/session') return send(res, 200, { user: { id: DB.user.id, email: DB.user.email }, server: VERSION, url: DB.meta.url || '', need2, aal2: !!s.aal2, origine: origin(req), tfa: !!tfa().on });
  // verifica in due passaggi
  if (p === '/api/2fa' && m === 'GET') return send(res, 200, { on: !!tfa().on, origine: origin(req), funnel: fs.existsSync(path.join(DATA, 'ovunque')) });
  if (p === '/api/2fa/codice' && m === 'POST') {
    const b = await readJson(req, 4096), t = tfa();
    if (tooMany('2fa' + ip)) return fail(res, 429, 'Troppi tentativi: aspetta qualche minuto'); // dopo la lettura, come in /api/login
    if (!DB.sessions[s.key]) return fail(res, 401, 'Troppi codici sbagliati: rifai l’accesso'); // sessione chiusa mentre la richiesta arrivava
    if (t.pending && !need2) { // conferma dell'attivazione
      if (!totpCheck(t.pending, b.code)) { (tries.get('2fa' + ip) || tries.set('2fa' + ip, []).get('2fa' + ip)).push(now()); return fail(res, 400, 'Codice non valido'); }
      DB.meta.totp = { on: true, secret: t.pending, at: now() }; DB.sessions[s.key].aal2 = true; save(); log('🔐 Verifica in due passaggi attivata');
      return send(res, 200, { ok: true });
    }
    if (!t.on || !totpCheck(t.secret, b.code, 'totpLast')) { (tries.get('2fa' + ip) || tries.set('2fa' + ip, []).get('2fa' + ip)).push(now());
      const ss = DB.sessions[s.key]; if (ss) { ss.bad2 = (ss.bad2 || 0) + 1; if (ss.bad2 >= 5) { delete DB.sessions[s.key]; save(); return fail(res, 401, 'Troppi codici sbagliati: rifai l’accesso'); } save(); }
      return fail(res, 400, 'Codice non valido'); }
    DB.sessions[s.key].aal2 = true; save(); return send(res, 200, { ok: true });
  }
  if (p === '/api/logout' && m === 'POST' && need2) { delete DB.sessions[s.key]; save(); return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': 'capri_s=; Path=/; Max-Age=0' }); }
  if (need2) return fail(res, 401, 'Serve il codice a 6 cifre della verifica in due passaggi');
  // indirizzo pubblico (Tailscale Funnel): stato, acceso per N ore o sempre, spento
  if (p === '/api/pubblico' && m === 'GET') return send(res, 200, await pubState());
  if (p === '/api/pubblico' && m === 'POST') {
    const b = await readJson(req);
    try {
      if (b.off) await pubOff();
      else {
        if (!['lan', 'tailnet', 'locale'].includes(origin(req))) return fail(res, 403, 'Si accende dalla rete di casa o con Tailscale acceso (da internet puoi solo spegnerlo)');
        if (!tfa().on) return fail(res, 409, 'Prima attiva la verifica in due passaggi: da internet Capri chiede sempre password e codice a 6 cifre.');
        const ore = b.sempre ? 0 : Math.round(+b.ore);
        if (!b.sempre && !(ore >= 1 && ore <= 72)) return fail(res, 400, 'Durata non valida (da 1 a 72 ore)');
        await pubOn(ore);
      }
    } catch (e) { return send(res, Number.isInteger(e.code) ? e.code : 500, { message: e.message, error: e.message, link: e.link || '' }); }
    return send(res, 200, await pubState());
  }
  if (p === '/api/2fa/inizia' && m === 'POST') {
    if (!trusted(req)) return fail(res, 403, 'Attivala da casa o con Tailscale acceso');
    const secret = b32enc(randomBytes(20)); DB.meta.totp = { ...tfa(), pending: secret }; save();
    const label = encodeURIComponent('Capri:' + (DB.user.email || 'Nico')), uri = `otpauth://totp/${label}?secret=${secret}&issuer=Capri&algorithm=SHA1&digits=6&period=30`;
    return send(res, 200, { id: 'capri-totp', totp: { secret, uri, qr_code: 'data:image/svg+xml;utf-8,' + encodeURIComponent(qrSvg(uri)) } });
  }
  if (p === '/api/2fa/spegni' && m === 'POST') {
    if (!trusted(req) && !s.aal2) return fail(res, 403, 'Spegnila da casa o con Tailscale acceso');
    DB.meta.totp = {}; for (const [k, v] of Object.entries(DB.sessions)) if (v.need2) delete DB.sessions[k]; save(); log('🔓 Verifica in due passaggi disattivata');
    return send(res, 200, { ok: true });
  }
  if (p === '/api/logout' && m === 'POST') {
    const b = await readJson(req);
    if (b.all) DB.sessions = {}; else delete DB.sessions[s.key];
    save(); return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': `capri_s=; HttpOnly;${req.lan ? '' : ' Secure;'} SameSite=Strict; Path=/; Max-Age=0` });
  }
  if (p === '/api/password' && m === 'POST') {
    const b = await readJson(req);
    if (String(b.password || '').length < 10) return fail(res, 400, 'La password deve avere almeno 10 caratteri');
    Object.assign(DB.user, hashPw(String(b.password)));
    for (const k of Object.keys(DB.sessions)) if (k !== s.key) delete DB.sessions[k];
    save(); return send(res, 200, { ok: true });
  }
  if (p === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...SEC });
    res.write('retry: 3000\n\n'); res.write(`data: ${JSON.stringify({ eventType: 'HELLO', v: SITE_VER })}\n\n`); res.skey = s && s.key; clients.add(res);
    req.on('close', () => clients.delete(res)); return;
  }
  if (p === '/api/docs' && m === 'GET') {
    const rows = [];
    for (const c of Object.keys(DB.docs).sort()) for (const id of Object.keys(DB.docs[c]).sort()) rows.push({ coll: c, id, data: DB.docs[c][id] });
    const only = u.searchParams.get('coll');
    const list = only ? rows.filter((r) => r.coll === only) : rows;
    const from = +(u.searchParams.get('from') || 0), to = +(u.searchParams.get('to') || list.length - 1);
    return sendZ(req, res, 200, list.slice(from, to + 1));
  }
  const dm = p.match(/^\/api\/docs\/([\w-]{1,40})\/([\w.~-]{1,120})$/);
  // niente nomi che toccano il prototipo degli oggetti (DB.docs['__proto__'] = Object.prototype)
  if (dm && [dm[1], dm[2]].some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) return fail(res, 400, 'nome non valido');
  if (dm && m === 'PUT') { const b = await readJson(req); if (!b || typeof b.data !== 'object' || b.data === null) return fail(res, 400, 'dati mancanti'); setDoc(dm[1], dm[2], b.data); return send(res, 200, { ok: true }); }
  if (dm && m === 'DELETE') { delDoc(dm[1], dm[2]); return send(res, 200, { ok: true }); }
  // pulsanti «Fatto» e «Rimanda» delle notifiche (23 dic): li manda sw.js, con la sessione del dispositivo
  if (p === '/api/ticket-azione' && m === 'POST') {
    const b = await readJson(req) || {}, id = String(b.id || ''), T = DB.docs.tickets || {};
    if (!Object.hasOwn(T, id) || !['fatto', 'rimanda'].includes(b.a)) return fail(res, 400, 'ticket o azione non validi');
    const nums = [...Object.values(T), ...Object.values(DB.docs.cestino || {}).filter((x) => x && x.coll === 'tickets').map((x) => x.data)].map((x) => +(x && x.num) || 0);
    const r = tkAzione(T[id], b.a, String(b.due || ''), { today: romeToday(), now: now(), num: Math.max(0, ...nums) + 1 });
    if (r) { setDoc('tickets', id, r.t); if (r.nuovo) setDoc('tickets', randomBytes(8).toString('hex'), r.nuovo); }
    return send(res, 200, { ok: true, fatto: !!r });
  }
  if (p === '/api/files' && m === 'POST') {
    const fp = u.searchParams.get('path');
    if (!okPath(fp)) return fail(res, 400, 'nome file non valido');
    if (fs.existsSync(fileOf(fp))) return fail(res, 409, 'esiste già');
    const body = await readBody(req, 50 * 1048576 + 1024);
    await fsp.mkdir(path.dirname(fileOf(fp)), { recursive: true });
    await fsp.writeFile(fileOf(fp), body, { mode: 0o600 });
    return send(res, 200, { ok: true, path: fp });
  }
  if (p === '/api/libri' || p.startsWith('/api/libri/')) return libriApi(req, res, u, p, m);
  if (p === '/api/ospite' && (m === 'GET' || m === 'PUT')) return await ospiteApi(req, res, u, m);
  // fluidità (8 dic): ogni dispositivo manda le sue misure (fotogrammi persi e «scatti» con sezione e azione); file a parte, fuori da DB e copie
  if (p === '/api/perf' && m === 'GET') return send(res, 200, perfRead());
  if (p === '/api/perf' && m === 'POST') {
    const b = await readJson(req); const dev = String(b.dev || '').replace(/[^a-z0-9]/gi, '').slice(0, 16);
    if (!dev) return fail(res, 400, 'dispositivo mancante');
    const all = perfRead(); const clip = (x, n) => String(x == null ? '' : x).slice(0, n);
    all[dev] = { at: now(), ua: clip(b.ua, 160), nome: clip(b.nome, 40), lite: !!b.lite, mode: clip(b.mode, 4), scr: clip(b.scr, 20),
      days: (Array.isArray(b.days) ? b.days : []).slice(-14).map(d => ({ d: clip(d.d, 10), f: +d.f || 0, s: +d.s || 0, j: +d.j || 0, l: d.l ? 1 : 0 })),
      ev: (Array.isArray(b.ev) ? b.ev : []).slice(-80).map(e => ({ at: +e.at || 0, ms: +e.ms || 0, v: clip(e.v, 16), a: clip(e.a, 48), fn: clip(e.fn, 60), l: e.l ? 1 : 0 })) };
    const keep = Object.entries(all).sort((x, y) => y[1].at - x[1].at).slice(0, 8);
    await fsp.writeFile(path.join(DATA, 'fluidita.json'), JSON.stringify(Object.fromEntries(keep)), { mode: 0o600 });
    return send(res, 200, { ok: true });
  }
  // doppio schermo (AYN Thor): i messaggi tra la finestra di sopra e quella di sotto passano dal server (anche tra app diverse)
  if (p === '/api/relay' && m === 'POST') { const b = await readJson(req); if (!b || typeof b.m !== 'object') return fail(res, 400, 'messaggio non valido'); broadcast({ eventType: 'RELAY', m: b.m }); return send(res, 200, { ok: true }); }
  if (p === '/api/files/delete' && m === 'POST') {
    const b = await readJson(req);
    for (const fp of (b.paths || []).filter(okPath)) await fsp.unlink(fileOf(fp)).catch(() => {});
    return send(res, 200, { ok: true });
  }
  const fm = p.match(/^\/api\/file\/(.+)$/);
  if (fm && m === 'GET') {
    const fp = decodeURIComponent(fm[1]); if (!okPath(fp)) return fail(res, 400, 'nome file non valido');
    let st; try { st = await fsp.stat(fileOf(fp)); } catch (e) { return fail(res, 404, 'file non trovato'); }
    const dl = u.searchParams.get('download');
    const h = { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'private, max-age=3600', ...SEC };
    if (dl) h['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(dl)}`;
    else if (/\.(svg|html?)$/i.test(fp)) h['Content-Disposition'] = 'attachment';
    res.writeHead(200, h); fs.createReadStream(fileOf(fp)).pipe(res); return;
  }
  if (p === '/api/rpc/capri_music') return fail(res, 400, 'chiave non valida');
  if (p === '/api/yt/search' && m === 'GET') return send(res, 200, await ytSearch(u.searchParams.get('q')));
  if (p === '/api/yt/jobs' && m === 'GET') return send(res, 200, { jobs: YT.jobs, ok: !!ytBin(), dir: ytFolder() });
  if (p === '/api/yt/download' && m === 'POST') {
    const b = await readJson(req); const pl = typeof b.pl === 'string' ? b.pl : '';
    if (!ytBin()) return fail(res, 503, 'yt-dlp non è installato: in Termux scrivi  capri aggiorna');
    if (b.id) {
      if (!/^[\w-]{11}$/.test(b.id)) return fail(res, 400, 'video non valido');
      if (!YT.jobs.some((j) => j.id === b.id && !['errore'].includes(j.st))) ytAdd({ id: b.id, title: String(b.title || '').slice(0, 200), ch: String(b.ch || '').slice(0, 120), pl });
    } else if (/https?:\/\/|youtu\.?be/i.test(String(b.testo || ''))) {
      // link: video singoli (youtube.com/watch, youtu.be, shorts, music.youtube.com) o playlist intere (list=…)
      const urls = String(b.testo || '').split(/\s+/).filter((x) => /youtu/i.test(x)).slice(0, 30); let n = 0;
      const have = new Set(YT.jobs.filter((j) => j.st !== 'errore' && j.id).map((j) => j.id));
      const addId = (id, title, ch) => { if (!/^[\w-]{11}$/.test(id) || have.has(id)) return; have.add(id); ytAdd({ id, title: String(title || '').slice(0, 200), ch: String(ch || '').slice(0, 120), pl }); n++; };
      for (const raw of urls) {
        let url; try { url = new URL(raw.replace(/[),.;]+$/, '')); } catch (e) { continue; }
        if (!/(^|\.)(youtube\.com|youtu\.be)$/i.test(url.hostname)) continue;
        const list = url.searchParams.get('list'), vid = url.hostname.includes('youtu.be') ? url.pathname.slice(1, 12) : url.searchParams.get('v') || (url.pathname.match(/\/(?:shorts|live|embed)\/([\w-]{11})/) || [])[1];
        if (list && /^[\w-]{10,64}$/.test(list) && !/^RD/.test(list)) {
          try { const out = await run(ytBin(), ['--flat-playlist', '--print', '%(id)s\t%(title)s\t%(channel)s', '--no-warnings', '--ignore-config', '--playlist-end', '300', 'https://www.youtube.com/playlist?list=' + list], { timeout: 120000 });
            for (const line of out.split('\n')) { const [id, title, ch] = line.split('\t'); if (id) addId(id.trim(), title, ch); } }
          catch (e) { return fail(res, 400, 'Playlist non letta: ' + e.message); }
        } else if (vid) addId(vid, '', '');
      }
      if (!n) return fail(res, 400, 'Nessun video nuovo trovato nei link');
      ytNotify(); ytPump(); return send(res, 200, { ok: true, n });
    } else {
      // elenco incollato: una canzone per riga (toglie numeri, trattini e spazi iniziali)
      const lines = String(b.testo || '').split(/\r?\n/).map((l) => l.replace(/^\s*(\d+[.)]\s*|[-*•·]\s*)/, '').trim()).filter((l) => l.length > 1).slice(0, 100);
      if (!lines.length) return fail(res, 400, 'scrivi almeno una canzone');
      const seen = new Set(YT.jobs.filter((j) => j.st !== 'errore').map((j) => j.q.toLowerCase()));
      for (const q of lines) if (!seen.has(q.toLowerCase())) { seen.add(q.toLowerCase()); ytAdd({ q: q.slice(0, 200), pl }); }
    }
    ytNotify(); ytPump(); return send(res, 200, { ok: true });
  }
  if (p === '/api/letture' && m === 'POST') { const b = await readJson(req); return send(res, 200, await letturaAdd(b.url)); }
  const lr = p.match(/^\/api\/letture\/raw\/(lt[0-9a-f]{12})$/);
  if (lr && m === 'GET') { try { return send(res, 200, await fsp.readFile(path.join(LT_DIR, lr[1] + '.html'), 'utf8'), 'text/plain; charset=utf-8'); } catch (e) { return fail(res, 404, 'non trovato'); } }
  if (lr && m === 'DELETE') { await fsp.unlink(path.join(LT_DIR, lr[1] + '.html')).catch(() => {}); return send(res, 200, { ok: true }); }
  if (p.startsWith('/api/testi/') && m === 'GET') {
    const id = decodeURIComponent(p.slice(11)); if (!/^[\w-]{4,64}$/.test(id)) return fail(res, 400, 'brano non valido');
    if (u.searchParams.get('rifai') === '1') await fsp.rm(path.join(LRC_DIR, id + '.json'), { force: true });
    try { return send(res, 200, await lyrics(id, { t: u.searchParams.get('t'), a: u.searchParams.get('a'), al: u.searchParams.get('al'), d: u.searchParams.get('d') })); }
    catch (e) { return fail(res, 502, e.code ? e.message : netMsg(e)); }
  }
  if (p === '/api/meteo' && m === 'GET') { try { return send(res, 200, { data: await meteo(u.searchParams.get('forza') === '1') }); } catch (e) { return fail(res, 502, 'Meteo non raggiungibile: ' + netMsg(e)); } }
  if (p === '/api/momenti/prova' && m === 'POST') { // anteprima di un momento (buongiorno, buonanotte, settimana): lo manda subito
    const b = await readJson(req), k = ['bg', 'bn', 'dom'].includes(b.k) ? b.k : 'bg';
    const pl = (await momentoPayload(k)) || { title: '🌙 Com\'è andata oggi?', body: 'Oggi hai già scritto nel Diary: stasera questa non partirebbe.', tag: 'capri-buonanotte', url: './#sera' };
    return send(res, 200, { payload: pl, sent: b.invia === false ? 0 : await pushAll(pl) });
  }
  if (p === '/api/notifiche/tipi' && m === 'GET') return send(res, 200, { tipi: NT_TIPI, tpl: ntTplOf(getDoc('config', 'main')) });
  if (p === '/api/notifiche/prova' && m === 'POST') { // editor notifiche: anteprima con i dati veri (bozza t/b non ancora salvata); invia:true la manda ai telefoni
    const b = await readJson(req), k = NT_TIPI[b.k] ? b.k : 'bg', tpl = { t: typeof b.t === 'string' ? b.t : '', b: typeof b.b === 'string' ? b.b : '' };
    const pl = ['bg', 'bn', 'dom'].includes(k) ? await momentoPayload(k, new Date(), tpl, true) : ntPush(k, ntEsempio(k), { tag: 'capri-prova-' + k, url: './#oggi' }, tpl);
    return send(res, 200, { payload: pl, sent: b.invia === true ? await pushAll({ ...pl, tag: 'capri-prova-' + k }) : 0 });
  }
  if (p === '/api/meteo/cerca' && m === 'GET') {
    const q = String(u.searchParams.get('q') || '').trim().slice(0, 80); if (q.length < 2) return send(res, 200, { results: [] });
    try { const r = await fetch(`${GEO_URL}/v1/search?${new URLSearchParams({ name: q, count: '6', language: 'it', format: 'json' })}`, { signal: AbortSignal.timeout(12000) });
      const j = await r.json(); return send(res, 200, { results: (j.results || []).map((x) => ({ name: x.name, lat: x.latitude, lon: x.longitude, area: [x.admin1, x.country].filter(Boolean).join(', ') })) }); }
    catch (e) { return fail(res, 502, 'Ricerca non riuscita: ' + netMsg(e)); }
  }
  if (p === '/api/artisti' && m === 'GET') return send(res, 200, arState());
  if (p === '/api/artisti' && m === 'POST') {
    const b = await readJson(req);
    let names = Array.isArray(b.nomi) ? b.nomi.slice(0, 400).map(String) : b.a ? [String(b.a)] : [];
    if (b.tutti) { try { names = [...new Set((await musicLib()).map((t) => artMain(t.aa || t.a)))]; } catch (e) { return fail(res, 503, 'musica non attiva'); } }
    const n = artistiQueue(names.map((x) => x.slice(0, 200)), !!b.rifai);
    return send(res, 200, { ...arState(), n });
  }
  if (p === '/api/generi' && m === 'GET') return send(res, 200, gnState());
  if (p === '/api/generi' && m === 'POST') {
    const b = await readJson(req);
    if (b.stop) { GN.stop = true; return send(res, 200, { ok: true }); }
    if (b.artista || b.id) { await generiSet(b); return send(res, 200, { ok: true }); }
    try { await generiRun(b.rifai ? 'rifai' : 'nuovi'); } catch (e) { return fail(res, 400, e.message); }
    return send(res, 200, gnState());
  }
  if (p === '/api/nomi' && m === 'GET') return send(res, 200, nomiState());
  if (p === '/api/nomi' && m === 'POST') {
    const b = await readJson(req);
    if (b.stop) { NM.stop = true; return send(res, 200, { ok: true }); }
    if (Array.isArray(b.applica)) { const n = nomiApply(b.applica); return send(res, 200, { ok: true, n }); }
    if (b.annulla) { const u = DB.meta.nomiUndo; if (!u) return fail(res, 400, 'niente da annullare');
      const meta = { ...((getDoc('music', 'meta') || {}).ids || {}) }; for (const [id, v] of Object.entries(u.prev || {})) { if (v) meta[id] = v; else delete meta[id]; }
      setDoc('music', 'meta', { ids: meta }); delete DB.meta.nomiUndo; save(); ytNotify(); return send(res, 200, { ok: true }); }
    if (b.scarta) { NM.list = NM.list.filter((x) => x.i !== b.scarta); return send(res, 200, { ok: true }); }
    try { await nomiRun(); } catch (e) { return fail(res, 400, e.message); }
    return send(res, 200, nomiState());
  }
  if (p === '/api/riconosci' && m === 'GET') { let senza = null; try { senza = (await musicLib()).filter((t) => !t.tg || /artista sconosciuto/i.test(t.a || '')).length; } catch (e) {} return send(res, 200, { ...ID, senza, fpcalc: !!fpcalcBin(), key: !!keys().acoustid }); }
  if (p === '/api/riconosci' && m === 'POST') { const b = await readJson(req); if (b.stop) { ID.stop = true; return send(res, 200, { ok: true }); } await identifyRun(!!b.tutti); return send(res, 200, { ok: true }); }
  if (p === '/api/chiavi' && m === 'GET') { const k = keys(); return send(res, 200, { acoustid: !!k.acoustid }); }
  if (p === '/api/chiavi' && m === 'POST') { const b = await readJson(req), k = { ...keys() };
    for (const [f, n] of [['acoustid', 'acoustid']]) if (typeof b[f] === 'string') { const v = b[f].trim(); if (v === '-') delete k[n]; else if (v) k[n] = v.slice(0, 200); }
    DB.meta.keys = k; save(); return send(res, 200, { ok: true }); }
  if (p === '/api/mcp' && m === 'GET') return send(res, 200, { ...MCP.status(), url: DB.meta.url || '', funnel: fs.existsSync(path.join(DATA, 'ovunque')) });
  if (p === '/api/mcp' && m === 'POST') { const b = await readJson(req); const st = MCP.setup(b, () => randomBytes(32).toString('base64url'));
    return send(res, 200, { ...st, url: DB.meta.url || '', funnel: fs.existsSync(path.join(DATA, 'ovunque')) }); }
  if (p === '/api/covers' && m === 'GET') { let missing = null; try { missing = (await musicLib()).filter((t) => !t.pic).length; } catch (e) {} return send(res, 200, { ...CV, missing }); }
  if (p === '/api/covers' && m === 'POST') { const b = await readJson(req); if (b.stop) { CV.run = false; return send(res, 200, { ok: true }); } await coversRun(!!b.rifai); return send(res, 200, { ok: true }); }
  if (p === '/api/yt/retry' && m === 'POST') {
    const b = await readJson(req), j = YT.jobs.find((x) => x.jid === b.jid);
    if (j && j.st === 'errore') { const stale = YT_STALE.test(j.err || '') || /fermo|rallentato/.test(j.err || '');
      Object.assign(j, { st: 'coda', pct: 0, err: '', det: '', end: 0, again: false }); if (b.nuova) j.id = null;
      if (stale && now() - (YT.upAt || 0) > 10 * 60e3) YT.upAt = 0; // permette subito un nuovo aggiornamento di yt-dlp
      ytNotify(); ytPump(); }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/yt/clear' && m === 'POST') {
    const b = await readJson(req);
    YT.jobs = YT.jobs.filter((j) => b.jid ? !(j.jid === b.jid && j.st !== 'scarico' && j.st !== 'converto' && j.st !== 'cerco') : !['fatto', 'errore'].includes(j.st));
    ytNotify(); return send(res, 200, { ok: true });
  }
  const tm = p.match(/^\/api\/yt\/thumb\/([\w-]{11})$/);
  if (tm && m === 'GET') {
    try {
      const r = await fetch(`https://i.ytimg.com/vi/${tm[1]}/mqdefault.jpg`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return fail(res, 404, 'nessuna anteprima');
      return send(res, 200, Buffer.from(await r.arrayBuffer()), 'image/jpeg', { 'Cache-Control': 'private, max-age=86400' });
    } catch (e) { return fail(res, 404, 'nessuna anteprima'); }
  }
  if (p === '/api/backup/scarica' && m === 'POST') {
    const b = await readJson(req);
    if (String(b.password || '').length < 8) return fail(res, 400, 'Scegli una password di almeno 8 caratteri per la copia');
    const enc = encrypt(await packAll(), b.password);
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': enc.length, 'Content-Disposition': `attachment; filename="capri-${romeToday()}.capri"`, 'Cache-Control': 'no-store', ...SEC });
    return res.end(enc);
  }
  if (p === '/api/backup' && m === 'POST') { await backup(true); return send(res, 200, { ok: true, dir: backupDir() }); }
  if (p === '/api/rizzler' && m === 'GET') return send(res, 200, await RIZZ.stato());
  if (p.startsWith('/api/rizzler/foto/') && m === 'GET') { const b = await RIZZ.foto(p.slice(18)); return b ? send(res, 200, b, 'image/jpeg') : fail(res, 404, 'non trovato'); }
  if (p === '/api/rizzler' && m === 'POST') { const b = await readJson(req);
    try { if (b.fai === 'pubblica') { await RIZZ.pubblica(!!b.on); return send(res, 200, await RIZZ.stato()); } return send(res, 200, await RIZZ.stato(b)); }
    catch (e) { return send(res, Number.isInteger(e.code) ? e.code : 500, { message: e.message, error: e.message, link: e.link }); } }
  if (p === '/api/giochi' && m === 'GET') return send(res, 200, giochiHost());
  if (p === '/api/giochi/disegni' && m === 'GET') return send(res, 200, GIOCHI.disegni());
  if (p === '/api/giochi/collaudo' && m === 'GET') return send(res, 200, COLLAUDO.stato());
  if (p === '/api/giochi/collaudo' && m === 'POST') { COLLAUDO.via().catch((e) => log('⚠ Collaudo giochi:', e.message)); return send(res, 200, COLLAUDO.stato()); }
  if (p === '/api/giochi' && m === 'POST') {
    const b = await readJson(req);
    if (b.gioco) { try { GIOCHI.mossa(b.gioco); } catch (e) { return fail(res, Number.isInteger(e.code) ? e.code : 500, e.message); } return send(res, 200, GIOCHI.zitta(b.gioco) ? { ok: true } : giochiHost()); } // mosse di Nico in partita
    if (b.prova && !b.apri) { try { GIOCHI.prova(b.prova); } catch (e) { return fail(res, Number.isInteger(e.code) ? e.code : 500, e.message); } return send(res, 200, giochiHost()); }
    if (gxBusy) return fail(res, 409, 'Un attimo, sto ancora aprendo o chiudendo la sala');
    gxBusy = true;
    try { if (b.via) GIOCHI.manda(String(b.via)); else if (b.chiudi) await giochiChiudi(); else if (b.apri) await giochiApri(req, b); else return fail(res, 400, 'richiesta non valida'); }
    catch (e) { return fail(res, Number.isInteger(e.code) ? e.code : 500, e.message + (e.link ? ' ' + e.link : '')); }
    finally { gxBusy = false; }
    return send(res, 200, giochiHost());
  }
  if (p === '/api/festa' && m === 'GET') { partyActive(); return send(res, 200, { on: PARTY.on, code: PARTY.code, host: PARTY.host, until: PARTY.until, url: DB.meta.lan ? DB.meta.lan + 'festa' : '', ospiti: PARTY.guests.size, req: PARTY.req.slice(-20) }); }
  if (p === '/api/festa' && m === 'POST') {
    const b = await readJson(req);
    if (b.ora !== undefined) { if (partyActive() && b.host === PARTY.host) { PARTY.ora = b.ora && b.ora.i ? { i: String(b.ora.i).slice(0, 16), t: String(b.ora.t || '').slice(0, 200), a: String(b.ora.a || '').slice(0, 200), pic: b.ora.pic ? 1 : 0 } : null; } return send(res, 200, { ok: true }); }
    if (b.on) {
      Object.assign(PARTY, { on: true, code: String(1000 + Math.floor(Math.random() * 9000)), host: String(b.host || '').slice(0, 40), until: now() + 8 * 3600e3, req: [], ora: null }); PARTY.guests.clear();
      broadcast({ eventType: 'PARTY', on: true, code: PARTY.code, host: PARTY.host });
      log('🎉 Festa iniziata, codice', PARTY.code);
    } else partyStop();
    return send(res, 200, { on: PARTY.on, code: PARTY.code, url: DB.meta.lan ? DB.meta.lan + 'festa' : '' });
  }
  if (p === '/api/sveglia' && m === 'POST') {
    const b = await readJson(req);
    if (b.stop) { ALARM.stop = true; await agent('stopplay', 'x'); return send(res, 200, { ok: true }); }
    if (b.prova) { alarmRun({ ...(getDoc('music', 'alarm') || {}), ...(b.cfg || {}) }, true); return send(res, 200, { ok: true }); }
    return fail(res, 400, 'richiesta non valida');
  }
  if (p === '/api/sveglia' && m === 'GET') return send(res, 200, { run: ALARM.run, cur: ALARM.cur });
  if (p === '/api/aggiornamento' && m === 'POST') { const b = await readJson(req), c = updCfg();
    if ('on' in b) { c.on = !!b.on; save(); }
    if (b.ora) { delete c.bad; await updCheck(true); }
    return send(res, 200, (await tabletStatus()).aggiornamento); }
  if (p === '/api/stato/tablet') return send(res, 200, await tabletStatus());
  if (p === '/api/stato') return send(res, 200, { casa: DB.meta.lan || '', server: VERSION, musica: MUSIC.ok, cartellaMusica: musicFolder(), backup: { dir: backupDir(), ultimo: DB.meta.lastBackup || null }, url: DB.meta.url || '' });
  fail(res, 404, 'non trovato');
}

// ------------------------------------------------------------------ comandi da terminale
let RL = null, RLbuf = [], RLwait = null;
function ask(q, hidden) {
  // un solo lettore per tutte le domande (così funziona anche con l'input incollato o da script)
  if (!RL) {
    RL = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
    RL.on('line', (l) => { if (RLwait) { const w = RLwait; RLwait = null; w(l); } else RLbuf.push(l); });
    RL.on('close', () => { if (RLwait) { const w = RLwait; RLwait = null; w(''); } });
  }
  process.stdout.write(q);
  RL._hide = !!hidden && !!process.stdin.isTTY;
  if (!RL._wrapped) { const orig = RL._writeToOutput.bind(RL); RL._writeToOutput = (str) => { if (!RL._hide) orig(str); }; RL._wrapped = true; }
  return new Promise((ok) => {
    const done = (a) => { if (RL._hide) process.stdout.write('\n'); RL._hide = false; if (!process.stdin.isTTY && !hidden) process.stdout.write(a + '\n'); else if (!process.stdin.isTTY) process.stdout.write('\n'); ok(String(a).trim()); };
    if (RLbuf.length) done(RLbuf.shift()); else RLwait = done;
  });
}
async function supa(pathq, { token, method = 'GET', body, headers = {} } = {}) {
  const r = await fetch(SUPA.url + pathq, { method, headers: { apikey: SUPA.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body && !(body instanceof Uint8Array) ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body && !(body instanceof Uint8Array) ? JSON.stringify(body) : body });
  if (!r.ok) { const t = await r.text(); throw new Error(`${r.status} ${t.slice(0, 200)}`); }
  return r;
}
async function importa() {
  console.log('\n  ◉ Copio i tuoi dati da Supabase a questo dispositivo\n  (servono email e password con cui entri in Capri: restano le stesse anche dopo)\n');
  let login;
  for (let i = 0; i < 3 && !login; i++) {
    try { login = await supaLogin(); }
    catch (e) {
      const m = String(e.message);
      console.log(/400|invalid/i.test(m) && !/code|codice|factor|challenge/i.test(m) ? '  ✗ Email o password non corrette, riprova.' : /factor|verify|challenge|code/i.test(m) ? '  ✗ Codice di verifica non valido o scaduto, riprova.' : '  ✗ Supabase non risponde: ' + m.slice(0, 120));
      if (process.env.CAPRI_PASSWORD) throw e;
    }
  }
  if (!login) { console.log('  Troppi tentativi: rilancia quando vuoi.'); process.exit(1); }
  return importFrom(login);
}
async function supaLogin() {
  const email = opt('--email') || await ask('  Email: ');
  const password = process.env.CAPRI_PASSWORD || await ask('  Password: ', true);
  let auth = await (await supa('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })).json();
  let token = auth.access_token; const uid = auth.user.id;
  const factors = (auth.user.factors || []).filter((f) => f.status === 'verified' && f.factor_type === 'totp');
  if (factors.length) {
    const code = await ask('  Codice della verifica in due passaggi: ');
    const ch = await (await supa(`/auth/v1/factors/${factors[0].id}/challenge`, { token, method: 'POST', body: {} })).json();
    try { auth = await (await supa(`/auth/v1/factors/${factors[0].id}/verify`, { token, method: 'POST', body: { challenge_id: ch.id, code: code.replace(/\s/g, '') } })).json(); }
    catch (e) { throw new Error('codice di verifica rifiutato'); }
    token = auth.access_token;
  }
  return { email, password, token, uid };
}
async function supaRows(token) {
  const rows = [];
  for (let off = 0; ; off += 1000) {
    const page = await (await supa(`/rest/v1/docs?select=coll,id,data&order=coll,id&limit=1000&offset=${off}`, { token })).json();
    rows.push(...page); if (page.length < 1000) break;
  }
  return rows;
}
async function supaFiles(token, uid) {
  const names = [], sizes = {};
  for (let off = 0; ; off += 1000) {
    const page = await (await supa('/storage/v1/object/list/allegati', { token, method: 'POST', body: { prefix: uid + '/', limit: 1000, offset: off, sortBy: { column: 'name', order: 'asc' } } })).json();
    for (const x of page.filter((x) => x.id)) { names.push(uid + '/' + x.name); sizes[uid + '/' + x.name] = x.metadata && x.metadata.size; }
    if (page.length < 1000) break;
  }
  return { names, sizes };
}
async function supaClean({ token, uid, names, mark, total }) {
  try {
    // il segnale per il vecchio sito resta (senza i tuoi dati), tutto il resto va via
    await supaCfg(token, uid, { migratedLocal: mark });
    await supa(`/rest/v1/docs?user_id=eq.${uid}&or=(coll.neq.config,id.neq.main)`, { token, method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    for (let i = 0; i < names.length; i += 100) await supa('/storage/v1/object/allegati', { token, method: 'DELETE', body: { prefixes: names.slice(i, i + 100) } });
    const left = await (await supa(`/rest/v1/docs?select=coll,id&user_id=eq.${uid}`, { token })).json();
    console.log(`  ✓ Supabase ripulito: ${total - left.length} elementi e ${names.length} allegati cancellati (resta solo l'avviso per il vecchio indirizzo).`);
    console.log('    Il calendario pubblico nel cloud lo toglie da solo il controllo automatico entro un\'ora.');
    return true;
  } catch (e) { console.log('  ⚠ Pulizia di Supabase non completata (' + e.message + '). I dati qui sono al sicuro; puoi riprovare con: capri pulisci'); return false; }
}
const supaCfg = (token, uid, data) => supa('/rest/v1/docs?on_conflict=user_id,coll,id', { token, method: 'POST', body: { user_id: uid, coll: 'config', id: 'main', data, updated_at: new Date().toISOString() }, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
const calTokens = (docs) => { const f = (docs.calfeed || {}).main; return f ? [f.token, ...(f.prev || [])].filter(Boolean) : []; };
const SKIP = new Set(['push', 'heartbeat', 'calstate']);
const skipRow = (r) => SKIP.has(r.coll) || (r.coll === 'music' && r.id === 'host');

async function importFrom({ email, password, token, uid }) {
  const rows = await supaRows(token);
  const docs = {};
  for (const r of rows) { if (skipRow(r)) continue; (docs[r.coll] = docs[r.coll] || {})[r.id] = r.data; }
  console.log(`  ✓ ${rows.length} elementi letti (${Object.entries(docs).map(([c, d]) => c + ' ' + Object.keys(d).length).join(', ')})`);
  const { names, sizes } = await supaFiles(token, uid);
  if (Object.keys(DB.docs).length && !has('--sovrascrivi')) {
    const a = await ask('  Su questo dispositivo ci sono già dei dati: sostituirli con quelli di Supabase? (si/no) ');
    if (!/^s/i.test(a)) { console.log('  Annullato, non ho cambiato niente.'); return; }
  }
  let n = 0, bytes = 0; const bad = [];
  for (const fp of names) {
    if (!okPath(fp)) { console.log('  ⚠ salto un nome file strano:', fp); continue; }
    const r = await supa('/storage/v1/object/authenticated/allegati/' + fp.split('/').map(encodeURIComponent).join('/'), { token });
    const buf = Buffer.from(await r.arrayBuffer());
    await fsp.mkdir(path.dirname(fileOf(fp)), { recursive: true });
    await fsp.writeFile(fileOf(fp), buf, { mode: 0o600 }); n++; bytes += buf.length;
    if (sizes[fp] != null && +sizes[fp] !== buf.length) bad.push(fp);
  }
  console.log(`  ✓ ${n} allegati copiati (${(bytes / 1048576).toFixed(1)} MB)`);
  const cited = Object.values(docs.tickets || {}).flatMap((t) => (t.att || []).map((a) => a.p)).filter(Boolean);
  const missing = cited.filter((fp) => !fs.existsSync(fileOf(fp)));
  if (missing.length) console.log(`  ⚠ ${missing.length} allegati citati nei ticket non erano su Supabase`);
  DB.docs = docs;
  DB.user = { id: uid, email, ...hashPw(password) };
  DB.sessions = {};
  DB.meta.importedAt = new Date().toISOString();
  await writeDb();
  // controllo: tutto quello che è stato letto ora è qui, identico
  const saved = JSON.parse(await fsp.readFile(DB_FILE, 'utf8')).docs;
  const same = rows.filter((r) => !skipRow(r)).every((r) => saved[r.coll] && JSON.stringify(saved[r.coll][r.id]) === JSON.stringify(r.data));
  const verified = same && !bad.length && n === names.filter(okPath).length && names.every((fp) => !okPath(fp) || fs.existsSync(fileOf(fp)));
  console.log(verified ? '  ✓ Controllo superato: tutti gli elementi e gli allegati sono qui, identici.' : '  ⚠ Il controllo ha trovato differenze: non tocco niente su Supabase.');
  await backup(true);
  const mark = { at: Date.now(), url: DB.meta.url || '', cal: calTokens(docs) };
  // avviso al vecchio sito: stop alle notifiche dal cloud e invito ad aprire il nuovo indirizzo
  try { await supaCfg(token, uid, { ...((docs.config || {}).main || {}), migratedLocal: mark }); }
  catch (e) { console.log('  (non sono riuscito a segnare il vecchio sito come trasferito:', e.message + ')'); }
  if (verified) {
    const a = has('--si') ? 'si' : await ask('\n  Cancello adesso i tuoi dati da Supabase (ticket, spese, note, allegati…)? Restano qui e nella copia di sicurezza. (si/no) ');
    if (/^s/i.test(a)) await supaClean({ token, uid, names, mark, total: rows.length });
    else console.log('  Va bene, su Supabase resta tutto. Quando vuoi:  capri pulisci');
  }
  console.log('\n  ✓ Fatto. I dati ora sono su questo dispositivo. Per entrare usa la stessa email e password.\n');
}

// «capri pulisci»: cancella da Supabase solo se ogni cosa che c'è là esiste anche qui
async function pulisci() {
  if (!DB.user || !Object.keys(DB.docs).length) { console.log('  Qui non ci sono ancora dati: prima esegui --importa.'); return; }
  console.log('\n  ◉ Pulizia di Supabase (i dati restano su questo dispositivo)\n');
  const { token, uid } = await supaLogin();
  if (uid !== DB.user.id) { console.log('  ⚠ Questo account Supabase non è quello copiato qui: mi fermo.'); return; }
  const rows = await supaRows(token), { names } = await supaFiles(token, uid);
  const missing = rows.filter((r) => !skipRow(r) && !['pushstate', 'calfeed'].includes(r.coll) && !(r.coll === 'config' && r.id === 'main') && !(DB.docs[r.coll] && r.id in DB.docs[r.coll]));
  const missingF = names.filter((fp) => okPath(fp) && !fs.existsSync(fileOf(fp)));
  if (missing.length || missingF.length) {
    console.log(`  ⚠ Su Supabase ci sono ${missing.length} elementi e ${missingF.length} allegati che qui non ci sono (forse aggiunti dal vecchio sito dopo il trasferimento). Non cancello niente.`);
    missing.slice(0, 10).forEach((r) => console.log('    -', r.coll, r.id));
    return;
  }
  await backup(true);
  const a = has('--si') ? 'si' : await ask(`  Su Supabase ci sono ${rows.length} elementi e ${names.length} allegati, tutti già qui. Li cancello? (si/no) `);
  if (!/^s/i.test(a)) { console.log('  Annullato.'); return; }
  await supaClean({ token, uid, names, total: rows.length, mark: { at: Date.now(), url: DB.meta.url || '', cal: calTokens(DB.docs) } });
}
async function setPassword() {
  const email = opt('--email') || (DB.user && DB.user.email) || await ask('  Email (per entrare): ');
  const a = process.env.CAPRI_PASSWORD || await ask('  Nuova password (almeno 10 caratteri): ', true);
  if (a.length < 10) { console.log('  Troppo corta.'); process.exit(1); }
  if (!process.env.CAPRI_PASSWORD) { const b = await ask('  Ripetila: ', true); if (a !== b) { console.log('  Non coincidono.'); process.exit(1); } }
  DB.user = { id: (DB.user && DB.user.id) || randomBytes(16).toString('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'), email, ...hashPw(a) };
  DB.sessions = {}; await writeDb(); console.log('  ✓ Password impostata.');
}

if (opt('--indirizzo')) { DB.meta.url = opt('--indirizzo').replace(/\/+$/, '') + '/'; save(0); }
if (opt('--musica')) { DB.meta.musicDir = opt('--musica'); save(0); }
if (has('--ha-dati')) process.exit(DB.user && DB.user.hash && Object.keys(DB.docs).length ? 0 : 1);
if (has('--imposta')) { await writeDb(); console.log('  ✓ Impostazioni salvate.'); process.exit(0); }
if (has('--ripristina')) { try { await ripristina(); } catch (e) { console.log('  ✗', e.message); process.exit(1); } process.exit(0); }
if (has('--pulisci')) { await pulisci(); process.exit(0); }
if (has('--importa')) { await importa(); if (!has('--avvia')) process.exit(0); }
if (has('--password')) { await setPassword(); if (!has('--avvia')) process.exit(0); }

server.listen(PORT, '127.0.0.1', () => {
  log(`◉ Capri Server ${VERSION} pronto su http://127.0.0.1:${PORT}  (dati: ${DATA})`);
  if (DB.meta.url) log('  Dai tuoi dispositivi:', DB.meta.url);
  if (!DB.user) log('  ⚠ Nessuna password: esegui  node server/capri-server.mjs --importa  (o --password)');
});
server.on('error', (e) => { console.error('Non riesco ad avviare il server:', e.message); process.exit(1); });
if (LAN_ON) {
  lanServer.on('error', (e) => log('⚠ Accesso da casa non disponibile:', e.message));
  // l'app Capri per AYN Thor trova il tablet da sola: manda «CAPRI?» in broadcast sulla porta 47199 e qui rispondiamo con la porta di casa.
  // Rispondiamo solo a indirizzi della rete di casa (privati).
  try {
    const disc = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    disc.on('error', (e) => { log('⚠ Ricerca per l\'app Thor non disponibile:', e.message); try { disc.close(); } catch (x) {} });
    disc.on('message', (msg, r) => { if (String(msg).trim() !== 'CAPRI?' || !isPrivate(r.address)) return; const b = Buffer.from(JSON.stringify({ capri: 1, port: LAN_PORT, v: VERSION })); disc.send(b, r.port, r.address); });
    disc.bind(47199, '0.0.0.0');
  } catch (e) {}
  lanServer.listen(LAN_PORT, '0.0.0.0', async () => {
    const a = await lanAddress(); DB.meta.lan = a ? `http://${a}:${LAN_PORT}/` : ''; save();
    log('  Da casa, senza VPN:', a ? DB.meta.lan : `http://<indirizzo del tablet>:${LAN_PORT}`);
  });
  setInterval(async () => { const a = await lanAddress(); const u = a ? `http://${a}:${LAN_PORT}/` : ''; if (u !== DB.meta.lan) { DB.meta.lan = u; save(); log('  Nuovo indirizzo di casa:', u || '—'); } }, 300000);
}
startMusic();
setTimeout(musicPing, 4000); setInterval(musicPing, 30000);
// ------------------------------------------------------------------ diario dello sviluppo e manuali
// Ogni modifica fatta da Claude ha una spiegazione passo passo in docs/diario/*.md: all'avvio diventano appunti del Diary
// (categoria «Sviluppo Capri»). Dal 15 dic lo stesso vale per i manuali in docs/manuali/*.md (categoria «Manuale networking»),
// numerati 01-, 02-…: il primo capitolo risulta il più recente, così nel Diary si leggono in ordine dall'alto.
// Un appunto che Nico ha modificato o cancellato non viene più toccato.
const DIARY_SRC = [
  { dir: ['docs', 'manuali'], pre: 'man-', cat: 'Manuale networking', tag: 'manuale', col: '#4d8dff', seen: 'manuali', key: 'man', ordine: true },
];
function devDiary() {
  let tot = 0; const conf0 = getDoc('config', 'main'); let conf = conf0;
  for (const S of DIARY_SRC) {
    const dir = path.join(SITE, ...S.dir); let files = [];
    try { files = fs.readdirSync(dir).filter((f) => /^[\w.-]+\.md$/.test(f)).sort(); } catch (e) { continue; }
    const seen = DB.meta[S.seen] || (DB.meta[S.seen] = {}); let n = 0;
    const base = Date.parse('2026-12-15T12:00:00Z');
    files.forEach((f, idx) => {
      let raw; try { raw = fs.readFileSync(path.join(dir, f), 'utf8'); } catch (e) { return; }
      const hash = sha('v2' + raw).slice(0, 16), slug = f.replace(/\.md$/, ''), id = S.pre + slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 80);
      const prev = seen[slug], cur = getDoc('diary', id);
      if (prev && prev.hash === hash) return;
      if (prev && (!cur || (cur.upd || 0) > prev.at)) return; // cancellato o modificato da Nico: resta com'è
      const fm = {}; let body = raw.replace(/\r/g, '');
      const m = body.match(/^---\n([\s\S]*?)\n---\n/);
      if (m) { body = body.slice(m[0].length); for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) fm[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } }
      body = body.replace(/^\s*\n/, ''); // la riga vuota dopo l'intestazione nascondeva il titolo «# …»
      const h1 = body.match(/^#\s+(.+)\n+/); let title = fm.titolo || slug;
      if (h1) { title = fm.titolo || h1[1].trim(); body = body.slice(h1[0].length); }
      const at = now(), date = /^\d{4}-\d{2}-\d{2}$/.test(fm.data || '') ? fm.data : (slug.match(/^\d{4}-\d{2}-\d{2}/) || [new Date().toISOString().slice(0, 10)])[0];
      const tags = String(fm.tag || '').replace(/^\s*\[|\]\s*$/g, '').split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '').replace(/^["']|["']$/g, '')).filter(Boolean).slice(0, 12); // accetta anche «tag: [a, b]» (lista YAML)
      const created = S.ordine ? base - idx * 60000 : (cur && cur.created) || at;
      setDoc('diary', id, { ...(cur || {}), title: title.slice(0, 160), body: body.trim(), cat: S.cat, tags: [...new Set([S.tag, ...tags])], date, pin: !!(cur && cur.pin), created, [S.key]: slug });
      seen[slug] = { hash, at: now() + 1 }; n++;
    });
    if (n) {
      if (conf && Array.isArray(conf.dcats) && !conf.dcats.some((c) => c.n === S.cat)) { conf = { ...conf, dcats: [...conf.dcats, { n: S.cat, c: S.col }] }; setDoc('config', 'main', conf); }
      log(`📘 ${S.cat}: ${n} ${n === 1 ? 'pagina nuova o aggiornata' : 'pagine nuove o aggiornate'} nel Diary`); tot += n;
    }
  }
  if (tot) save();
}
// 17 dic: Nico ha tolto «Sviluppo Capri»: una volta sola cancella le pagine importate da docs/diario e il quaderno
function togliSviluppo() {
  if (DB.meta.sviluppoTolto) return;
  const ids = Object.entries(DB.docs.diary || {}).filter(([id, x]) => x && (x.dev || id.startsWith('dev-'))).map(([id]) => id);
  for (const id of ids) delDoc('diary', id);
  const conf = getDoc('config', 'main');
  if (conf && Array.isArray(conf.dcats) && conf.dcats.some((c) => c.n === 'Sviluppo Capri')) setDoc('config', 'main', { ...conf, dcats: conf.dcats.filter((c) => c.n !== 'Sviluppo Capri') });
  delete DB.meta.devDiary; DB.meta.sviluppoTolto = { at: now(), n: ids.length }; save();
  if (ids.length) log(`🗑 Sviluppo Capri: ${ids.length} pagine tolte dal Diary`);
}
setTimeout(() => { togliSviluppo(); devDiary(); }, 3000);

// ------------------------------------------------------------------ battito: ogni minuto scrive l'ora in «vivo»; all'avvio capisce quanto è rimasto spento
const VIVO = path.join(DATA, 'vivo');
function downCheck() {
  let last = 0; try { last = +fs.readFileSync(VIVO, 'utf8') || 0; } catch (e) { /* primo avvio */ }
  const gap = now() - last;
  if (last && gap > 3 * 60e3) {
    const d = { da: last, a: now(), min: Math.round(gap / 60e3), up: Math.round(os.uptime() / 60) };
    // se il tablet si è acceso da meno tempo di quanto Capri è rimasto spento, il tablet si era spento o riavviato
    d.causa = d.up < d.min ? 'tablet riavviato o spento' : 'Termux o Capri fermati (dal sistema o da un errore)';
    DB.meta.downs = [d, ...(DB.meta.downs || [])].slice(0, 30); save();
    log(`⏸ Capri era spento da ${new Date(last).toLocaleString('it-IT')} (${d.min} min): ${d.causa}`);
  }
  const beat = () => fs.writeFile(VIVO, String(now()), () => {});
  beat(); setInterval(beat, 60e3);
}
downCheck();

// IP pubblico di casa: chi arriva da qui tramite l'indirizzo unico (Funnel) non deve mettere il codice a 6 cifre
if (process.env.CAPRI_HOMEIP) HOMEIP = { ip: process.env.CAPRI_HOMEIP, at: now() }; else { setTimeout(homeIpRefresh, 2000); setInterval(homeIpRefresh, 15 * 60e3); }
setTimeout(async function nomiAuto(tries = 0) { if ((DB.meta.nomiAuto || 0) >= 2) return;
  try { await musicLib(); } catch (e) { if (tries < 20) setTimeout(() => nomiAuto(tries + 1), 60000); return; }
  DB.meta.nomiAuto = 2; save(); nomiRun(true).catch((e) => log('Pulizia automatica:', e.message)); }, 45000);
setInterval(() => { notifyTick().catch((e) => log('⚠ Notifiche:', e.message)); reminderTick().catch((e) => log('⚠ Promemoria:', e.message)); momentiTick().catch((e) => log('⚠ Momenti:', e.message)); calState(); alarmTick(); const h = rome(new Date()).hour; if (h >= 3) backup(false); }, 60000);
setTimeout(() => { notifyTick().catch(() => {}); calState(); }, 8000);
process.on('uncaughtException', (e) => { log('⚠ Errore imprevisto (il server continua):', e && (e.stack || e.message)); });
process.on('unhandledRejection', (e) => { log('⚠ Errore imprevisto (il server continua):', e && (e.stack || e.message || e)); });
const bye = async () => { try { lanServer.close(); } catch (e) {} try { RL && RL.close(); } catch (e) {} RIZZ.ferma(); MUSIC.stop = true; try { MUSIC.proc && MUSIC.proc.kill(); } catch (e) {} 
  // 22 dic: ciò che arriva mentre scrivo l'ultima volta non si conferma (STOP, vedi handler: il sito lo tiene in coda e lo rimanda); se era già a metà, riscrivo
  if (STOP) return; STOP = true; clearTimeout(saveT);
  for (let i = 0; i < 5 && (!i || saveAt); i++) await writeDb().catch(() => {});
  process.exit(0); };
process.on('SIGINT', bye); process.on('SIGTERM', bye);
