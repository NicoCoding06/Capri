// Giochi di gruppo: la «sala» (lobby). Nico la apre da Capri, gli altri entrano col QR dal proprio telefono, senza account.
// Gli ospiti vedono SOLO /giochi: nessun dato di Capri passa da qui. La sala sta in memoria: chiusa la sala (o riavviato il server) non resta niente.
// Il codice (96 bit) sta dopo il # del QR: non finisce nei registri e non si indovina. Ogni ospite ha poi il suo cookie, valido solo per /giochi.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { PAROLE } from './parole-impostore.mjs';

export const MAX = 12, ORE = 6;
// 12 fiches diverse: ognuno ha la sua (stessi colori in giochi.html e src/giochi/)
export const COLORI = ['#b3261e', '#1f7a4d', '#27509b', '#6d3b8c', '#a8500f', '#1d6b78', '#8a2c5b', '#3d3a38', '#5b6b1e', '#4a4fb0', '#7a4a2a', '#2f5d50'];
const FERMO = 30 * 60e3; // chi sparisce da mezz'ora libera il posto
const ATTESA = 20e3; // chi si scollega ha 20 secondi per tornare prima che il gioco smetta di aspettarlo
const DITO = 'Il gioco è già andato avanti';

// L'elenco dei giochi sta SOLO qui e viaggia nello stato. min/max = giocatori possibili, da/a = quando rende meglio, ok = già costruito.
export const GIOCHI = [
  { id: 'impostore', nome: 'L’impostore', min: 3, da: 4, a: 8, max: 12, ok: true, cosa: 'Tutti sanno la parola, tranne uno. Scopritelo.' },
  { id: 'probabile', nome: 'Chi è più probabile che…', min: 3, da: 4, a: 10, max: 12, cosa: 'Votate chi, tra voi, lo farebbe davvero.' },
  { id: 'scritto', nome: 'Chi l’ha scritto?', min: 3, da: 4, a: 8, max: 12, cosa: 'Risposte anonime: indovinate di chi sono.' },
  { id: 'fronte', nome: 'Fronte alta', min: 2, da: 2, a: 6, max: 12, cosa: 'Il telefono in fronte, gli altri suggeriscono.' },
  { id: 'disegna', nome: 'Disegna e indovina', min: 3, da: 4, a: 8, max: 12, cosa: 'Uno disegna, gli altri indovinano.' },
  { id: 'mani', nome: 'Il disegno a più mani', min: 3, da: 4, a: 8, max: 12, cosa: 'Un pezzo a testa, senza vedere il resto.' },
  { id: 'borsa', nome: 'Borsa impazzita', min: 4, da: 5, a: 10, max: 12, cosa: 'Comprate e vendete prima del crollo.' },
  { id: 'astronave', nome: 'Astronave nel panico', min: 2, da: 3, a: 6, max: 8, cosa: 'Ordini urlati e comandi sul telefono sbagliato.' },
  { id: 'lupus', nome: 'Lupus', min: 6, da: 8, a: 12, max: 12, cosa: 'Lupi e villaggio: di notte sparisce qualcuno.' },
];
// quanto un gioco va bene in n: 0 = ideale, poi la distanza dall'ideale; Infinity = non si può
const scarto = (g, n) => (n < g.min || n > g.max ? Infinity : n < g.da ? g.da - n : n > g.a ? n - g.a : 0);
// il consiglio è sempre un gioco che si può avviare adesso. Se siete troppo pochi: quello che chiede meno gente, con quanti ne mancano
export function consiglia(n) {
  const veri = GIOCHI.filter((g) => g.ok), si = veri.filter((g) => scarto(g, n) < Infinity).sort((a, b) => scarto(a, n) - scarto(b, n) || b.da - a.da);
  const g = si[0] || [...veri].sort((a, b) => a.min - b.min)[0];
  return { id: g.id, manca: Math.max(0, g.min - n), adatti: GIOCHI.filter((x) => scarto(x, n) < Infinity).sort((a, b) => scarto(a, n) - scarto(b, n)).map((x) => x.id) };
}
const IMP = GIOCHI[0], CATEGORIE = Object.keys(PAROLE), DUE_DA = 7; // 2 impostori solo da 7 giocatori
const FICHES = { voto: 20, franca: 30, indovina: 20 }; // solo punti finti
const mischia = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function pulisci(s) { // nome: niente caratteri invisibili, di controllo o che girano il testo
  return Array.from(String(s == null ? '' : s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('').trim();
}

export function createGiochi({ dir, sec, send, fail, cookies, tooMany, segna, broadcast, log }) {
  // la partita si disegna con lo stesso codice da Nico e dagli ospiti: i pezzi fra i segni «PARTITA» di src/giochi/ entrano in giochi.html
  const HTML = (() => {
    const pezzo = (f) => fs.readFileSync(path.join(dir, '../src/giochi', f), 'utf8').split('/*PARTITA*/')[1];
    try { return fs.readFileSync(path.join(dir, 'giochi.html'), 'utf8').replace('/*PARTITA-CSS*/', () => pezzo('giochi.css')).replace('/*PARTITA-JS*/', () => pezzo('giochi.js')); }
    catch (e) { log('⚠ Giochi: pagina degli ospiti non leggibile:', e.message); return ''; }
  })();
  const CSP = (() => {
    const m = HTML.match(/<script>([\s\S]*?)<\/script>/), h = m ? createHash('sha256').update(m[1]).digest('base64') : '';
    return `default-src 'none'; script-src 'sha256-${h}'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  })();
  // { codice, fuori, fine, gg: Map(token → giocatore), punti: Map(id → {nome,col,p}), usate: parole già uscite, gioco, avviso }
  let S = null, V = Date.now(); // V cresce a ogni modifica: chi riceve uno stato più vecchio di quello che ha lo butta
  const now = () => Date.now();
  const cera = (g) => g.host || g.on || now() - g.visto < ATTESA; // collegato, o appena caduto
  const lista = () => [...S.gg.values()].map((g) => ({ id: g.id, nome: g.nome, col: g.col, pronto: g.pronto, on: g.host || g.on, host: !!g.host }));
  const dentro = () => [...S.gg.values()].filter((g) => g.host || g.on);
  const chi = (id) => [...S.gg.values()].find((g) => g.id === id);
  const classifica = () => [...S.punti].map(([id, x]) => ({ id, nome: x.nome, col: x.col, p: x.p })).sort((a, b) => b.p - a.p);
  // stato per UN giocatore: tutto ciò che è segreto sta solo in gioco.tu, che riguarda lui e nessun altro
  function stato(g) {
    if (!S) return { aperta: false, v: V };
    const n = dentro().length;
    return { aperta: true, v: V, fuori: S.fuori, fine: S.fine, max: MAX, gg: lista(), n, giochi: GIOCHI, consiglio: consiglia(n), categorie: CATEGORIE, dueDa: DUE_DA, avviso: S.avviso, punti: classifica(), gioco: S.gioco ? tavolo(S.gioco, g) : null, io: g.id };
  }
  const scrivi = (res, o) => { try { res.write('data: ' + JSON.stringify(o) + '\n\n'); } catch (e) {} };
  function diffondi() {
    V++; if (!S) return;
    for (const g of S.gg.values()) if (g.res.size) { const st = stato(g); for (const r of g.res) scrivi(r, st); }
    broadcast({ eventType: 'GIOCHI', sala: stato(S.gg.get('host')) }); // ai dispositivi di Nico: solo ciò che può vedere Nico
  }

  // ---------------------------------------------------------------- L'impostore
  // fasi: ruolo → giro (1, 2) → voto → [ultima] → esito. «passo» cambia a ogni fase: un tocco arrivato tardi non ne salta una.
  function tavolo(G, g) {
    const io = g.id, gioca = G.chi.has(io), imp = G.imp.includes(io), fine = G.fase === 'esito', solo = G.fase === 'ultima';
    const tu = { gioca };
    if (gioca) {
      Object.assign(tu, { imp, visto: G.visti.has(io), votato: G.voti.has(io) });
      if (!imp) tu.parola = G.parola;
      if (!imp || G.aiuto) tu.cat = G.cat;
      if (solo && G.scoperto === io) { tu.opz = G.opz; tu.cat = G.cat; }
    }
    return { tipo: 'impostore', round: G.round, passo: G.passo, fase: G.fase, giro: G.giro, quanti: G.imp.length, min: IMP.min, fiches: FICHES,
      ordine: G.ordine, chi: [...G.chi].map(([id, x]) => { const v = chi(id); return { id, nome: v ? v.nome : x.nome, col: x.col, on: !!v && !!(v.host || v.on), via: !v }; }),
      visti: G.visti.size, votato: G.fase === 'voto' ? [...G.voti.keys()] : [], scoperto: solo || fine ? G.scoperto : '', esito: fine ? G.esito : null, tu };
  }
  const fase = (G, f) => { G.fase = f; G.passo = ++S.passo; };
  const inGara = (G) => [...G.chi.keys()].filter((id) => chi(id));
  function avvia(b) {
    const g = dentro(), due = b.imp === 2 && g.length >= DUE_DA, cat = CATEGORIE.includes(b.cat) ? b.cat : '';
    if (g.length < IMP.min) { const m = IMP.min - g.length; throw err(409, m === 1 ? 'Manca 1 persona' : `Mancano ${m} persone`); }
    // una parola mai uscita stasera; finite quelle della categoria si ricomincia
    let lib = (cat ? [cat] : CATEGORIE).flatMap((c) => PAROLE[c].filter((p) => !S.usate.has(p)).map((p) => [c, p]));
    if (!lib.length) { for (const c of cat ? [cat] : CATEGORIE) for (const p of PAROLE[c]) S.usate.delete(p); lib = (cat ? [cat] : CATEGORIE).flatMap((c) => PAROLE[c].map((p) => [c, p])); }
    const [c, parola] = lib[randomInt(lib.length)]; S.usate.add(parola);
    // le tre false: prima fra le parole non ancora uscite, così non si scartano a colpo sicuro
    const altre = mischia(PAROLE[c].filter((p) => p !== parola)).sort((x, y) => S.usate.has(x) - S.usate.has(y)).slice(0, 3);
    for (const x of g) { const k = S.punti.get(x.id); S.punti.set(x.id, { nome: x.nome, col: x.col, p: k ? k.p : 0 }); }
    S.avviso = ''; S.round++;
    S.scelte = { cat, aiuto: b.aiuto !== false, imp: due ? 2 : 1 };
    // ordine e impostori sono estratti a parte: chi inizia non dice niente su chi è
    S.gioco = { round: S.round, passo: 0, fase: '', giro: 1, cat: c, parola, opz: mischia([parola, ...altre]), aiuto: S.scelte.aiuto,
      chi: new Map(g.map((x) => [x.id, { nome: x.nome, col: x.col }])), imp: mischia(g.map((x) => x.id)).slice(0, due ? 2 : 1), ordine: mischia(g.map((x) => x.id)), visti: new Set(), voti: new Map(), scoperto: '', esito: null };
    fase(S.gioco, 'ruolo');
  }
  function chiudiVoto(G) {
    const n = new Map(); for (const v of G.voti.values()) n.set(v, (n.get(v) || 0) + 1);
    const top = Math.max(0, ...n.values()), primi = [...n].filter(([, x]) => x === top).map(([id]) => id);
    G.pari = primi.length !== 1; G.eletto = G.pari ? '' : primi[0];
    if (G.imp.includes(G.eletto)) { G.scoperto = G.eletto; fase(G, 'ultima'); } else concludi(G, null);
  }
  function concludi(G, scelta) { // scelta: la parola tentata dall'impostore scoperto (null = nessuna)
    const presa = !!G.scoperto && scelta === G.parola, giu = {};
    for (const id of G.chi.keys()) giu[id] = G.imp.includes(id) ? (id !== G.scoperto ? FICHES.franca : presa ? FICHES.indovina : 0) : G.imp.includes(G.voti.get(id)) ? FICHES.voto : 0;
    for (const id in giu) { const k = S.punti.get(id); if (k) k.p += giu[id]; }
    G.esito = { come: G.scoperto ? (presa ? 'indovina' : 'scoperto') : 'franca', pari: G.pari, eletto: G.eletto, parola: G.parola, cat: G.cat, imp: G.imp, scelta, voti: Object.fromEntries(G.voti), giu };
    fase(G, 'esito');
  }
  function annulla(G, testo) { G.scoperto = ''; G.esito = { come: 'annullato', testo, parola: G.parola, cat: G.cat, imp: G.imp, voti: {}, giu: {} }; fase(G, 'esito'); }
  function avanza() { // dopo ogni voto, uscita o scollegamento: se non manca più nessuno si va avanti da soli
    const G = S && S.gioco; if (!G) return false;
    const tutti = (m) => m.size > 0 && inGara(G).every((id) => m.has(id) || !cera(chi(id)));
    if (G.fase === 'ruolo' && tutti(G.visti)) { fase(G, 'giro'); return true; }
    if (G.fase === 'voto' && tutti(G.voti)) { chiudiVoto(G); return true; }
    return false;
  }
  function uscito(g) { // qualcuno ha lasciato la sala a partita in corso
    const G = S.gioco; if (!G || !G.chi.has(g.id) || G.fase === 'esito') return;
    const rest = inGara(G), imp = G.imp.includes(g.id);
    if (rest.length < IMP.min) { S.gioco = null; S.avviso = `${g.nome} ${imp ? 'era l’impostore ed è' : 'è'} fuori dalla sala. Per continuare servono almeno ${IMP.min} persone.`; return; }
    if (G.fase === 'ultima') { if (g.id === G.scoperto) concludi(G, null); return; } // già scoperto: scappare non salva
    if (imp) return annulla(G, `${g.nome} era l’impostore e ha lasciato la sala. Nessun punto.`);
    if (rest.length <= G.imp.length * 2) return annulla(G, 'Siete rimasti in pochi per due impostori. Nessun punto.');
    G.ordine = G.ordine.filter((x) => x !== g.id); G.visti.delete(g.id); G.voti.delete(g.id);
    for (const [k, v] of G.voti) if (v === g.id) G.voti.delete(k); // chi aveva votato per lui rivota
    G.chi.delete(g.id); avanza();
  }
  const err = (code, m) => Object.assign(new Error(m), { code });
  // una mossa, dagli ospiti (/giochi/api/gioco) o da Nico (/api/giochi {gioco:…}): stessi controlli per tutti
  function mossa(g, b) {
    if (!b || typeof b !== 'object') throw err(400, 'richiesta non valida');
    const G = S.gioco, f = b.fai;
    if (f === 'avvia') {
      if (!g.host) throw err(403, 'Avvia chi ha aperto la sala');
      if (G && (G.fase !== 'esito' || b.passo !== G.passo)) throw err(409, DITO);
      avvia(G ? S.scelte : b); return diffondi();
    }
    if (!G || b.passo !== G.passo) throw err(409, DITO);
    if (f === 'sala' || f === 'avanti') {
      if (!g.host) throw err(403, 'Decide chi ha aperto la sala');
      if (f === 'sala') S.gioco = null;
      else if (G.fase === 'ruolo') fase(G, 'giro');
      else if (G.fase === 'giro') { if (G.giro === 1) { G.giro = 2; fase(G, 'giro'); } else fase(G, 'voto'); }
      else if (G.fase === 'voto') chiudiVoto(G);
      else if (G.fase === 'ultima') concludi(G, null);
      else throw err(409, DITO);
      return diffondi();
    }
    if (!G.chi.has(g.id)) throw err(409, 'Giochi dal prossimo round');
    if (f === 'visto' && G.fase === 'ruolo') G.visti.add(g.id);
    else if (f === 'voto' && G.fase === 'voto') {
      if (typeof b.chi !== 'string' || !G.chi.has(b.chi)) throw err(400, 'Voto non valido');
      if (b.chi === g.id) throw err(400, 'Non puoi votare per te');
      if (G.voti.has(g.id)) throw err(409, 'Hai già votato');
      G.voti.set(g.id, b.chi);
    } else if (f === 'parola' && G.fase === 'ultima' && G.scoperto === g.id) {
      if (typeof b.parola !== 'string' || !G.opz.includes(b.parola)) throw err(400, 'Scelta non valida');
      concludi(G, b.parola);
    } else throw err(400, 'richiesta non valida');
    avanza(); diffondi();
  }
  const troppe = (g) => { g.az = g.az.filter((t) => t > now() - 10000); if (g.az.length >= 15) return true; g.az.push(now()); return false; };
  function mossaHost(b) { if (!S) throw err(410, 'La sala è chiusa'); const g = S.gg.get('host'); if (troppe(g)) throw err(429, 'Piano! Aspetta qualche secondo'); mossa(g, b); }
  function togli(k, perche) { const g = S.gg.get(k); if (!g) return; S.gg.delete(k); if (perche) saluta(g, perche); clearTimeout(g.t); uscito(g); }

  function saluta(g, perche) { for (const r of g.res) { scrivi(r, { aperta: false, perche }); try { r.end(); } catch (e) {} } g.res.clear(); clearTimeout(g.t); }
  function apri({ nome, fuori }) {
    if (S) chiudi();
    S = { codice: randomBytes(12).toString('base64url'), fuori: !!fuori, fine: now() + ORE * 3600e3, gg: new Map(), punti: new Map(), usate: new Set(), scelte: {}, round: 0, passo: 0, gioco: null, avviso: '' };
    S.gg.set('host', { id: 'host', host: true, nome: pulisci(nome) || 'Nico', col: 2, pronto: true, on: true, res: new Set(), visto: now(), az: [] });
    log('🎲 Sala giochi aperta' + (fuori ? ' (anche da fuori)' : ' (solo Wi-Fi di casa)')); diffondi();
  }
  function chiudi() {
    if (!S) return false;
    for (const g of S.gg.values()) saluta(g, 'chiusa');
    S = null; V++; broadcast({ eventType: 'GIOCHI', sala: stato() }); log('🎲 Sala giochi chiusa'); return true;
  }
  function manda(id) { // Nico fa uscire qualcuno
    if (!S) return;
    for (const [k, g] of S.gg) if (g.id === id && !g.host) { togli(k, 'fuori'); diffondi(); return; }
  }
  function giro() { // ogni 20 s: tiene vivi i collegamenti, libera i posti di chi è sparito
    if (!S) return;
    let c = false;
    for (const [k, g] of S.gg) {
      for (const r of g.res) try { r.write(': ok\n\n'); } catch (e) {}
      if (!g.host && !g.on && now() - g.visto > FERMO) { togli(k); c = true; }
    }
    if (avanza() || c) diffondi();
  }
  setInterval(giro, 20000).unref();

  const libero = (col) => { // la fiche scelta, o la prima libera
    const usati = new Set([...S.gg.values()].map((g) => g.col));
    if (Number.isInteger(col) && col >= 0 && col < COLORI.length && !usati.has(col)) return col;
    return COLORI.findIndex((_, i) => !usati.has(i));
  };
  const giusto = (c) => { const a = Buffer.from(String(c || '')), b = Buffer.from(S.codice); return a.length === b.length && timingSafeEqual(a, b); };
  function corpo(req) { // gli ospiti mandano solo poche parole: 2 KB bastano
    return new Promise((ok, ko) => {
      const p = []; let n = 0;
      req.on('data', (d) => { n += d.length; if (n > 2048) { ko(Object.assign(new Error('troppo grande'), { code: 413 })); req.destroy(); } else p.push(d); });
      req.on('end', () => { try { const j = JSON.parse(Buffer.concat(p).toString() || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch (e) { ko(Object.assign(new Error('richiesta non valida'), { code: 400 })); } });
      req.on('error', ko);
    });
  }

  // richieste degli ospiti. interno = arriva da casa o da Tailscale; da internet si passa solo se la sala è aperta anche fuori
  async function ospiti(req, res, u, ip, interno) {
    const p = u.pathname, m = req.method;
    if (!interno && !(S && S.fuori)) return fail(res, 404, 'non trovato');
    if ((p === '/giochi' || p === '/giochi/') && (m === 'GET' || m === 'HEAD')) return send(res, 200, HTML, 'text/html; charset=utf-8', { 'Content-Security-Policy': CSP });
    if (!p.startsWith('/giochi/api/')) return fail(res, 404, 'non trovato');
    if (m !== 'GET' && req.headers['x-capri'] !== '1') return fail(res, 403, 'richiesta non valida');
    if (!S) return fail(res, 410, 'La sala è chiusa');
    const tok = cookies(req).capri_gp, g = tok && tok !== 'host' ? S.gg.get(tok) : null;

    if (p === '/giochi/api/entra' && m === 'POST') {
      const b = await corpo(req);
      if (tooMany('giochi' + ip)) return fail(res, 429, 'Troppi tentativi: aspetta qualche minuto'); // dopo la lettura: tante richieste insieme non lo saltano
      if (!S) return fail(res, 410, 'La sala è chiusa');
      if (!giusto(b.codice)) { segna('giochi' + ip); return fail(res, 403, 'Questo invito non vale più: inquadra di nuovo il QR'); }
      const nome = pulisci(b.nome); if (!nome) return fail(res, 400, 'Scrivi il tuo nome');
      const gia = tok && tok !== 'host' ? S.gg.get(tok) : null;
      if ([...S.gg.values()].some((x) => x !== gia && x.nome.toLowerCase() === nome.toLowerCase())) return fail(res, 409, `C'è già ${nome} in sala: aggiungi un'iniziale`);
      if (gia) { gia.nome = nome; const k = S.punti.get(gia.id); if (k) k.nome = nome; diffondi(); return send(res, 200, { ok: true }); }
      if (S.gg.size >= MAX) return fail(res, 409, 'La sala è piena');
      const t = randomBytes(24).toString('base64url');
      const nuovo = { id: randomBytes(6).toString('hex'), nome, col: libero(b.col), pronto: false, on: true, res: new Set(), visto: now(), az: [] };
      S.gg.set(t, nuovo); S.avviso = '';
      // chi era uscito e rientra con lo stesso nome ritrova le sue fiches
      for (const [id, k] of S.punti) if (!chi(id) && k.nome.toLowerCase() === nome.toLowerCase()) { S.punti.delete(id); S.punti.set(nuovo.id, { nome, col: nuovo.col, p: k.p }); break; }
      diffondi();
      return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': `capri_gp=${t}; HttpOnly; SameSite=Strict; Path=/giochi; Max-Age=${ORE * 3600}${req.lan ? '' : '; Secure'}` });
    }
    if (!g) return fail(res, 401, 'Non sei in sala');
    if (p === '/giochi/api/stato' && m === 'GET') return send(res, 200, stato(g));
    if (p === '/giochi/api/eventi' && m === 'GET') {
      if (g.res.size >= 3) { const v = g.res.values().next().value; g.res.delete(v); try { v.end(); } catch (e) {} }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...sec });
      res.write('retry: 2000\n\n'); g.res.add(res); clearTimeout(g.t); g.visto = now();
      const era = g.on; g.on = true; scrivi(res, stato(g)); if (!era) diffondi();
      req.on('close', () => {
        g.res.delete(res); g.visto = now(); clearTimeout(g.t);
        // chi blocca il telefono o cambia rete per un attimo non lampeggia: aspetto 5 secondi
        g.t = setTimeout(() => { if (g.res.size || !S || S.gg.get(tok) !== g) return; if (g.on) { g.on = false; diffondi(); }
          g.t = setTimeout(() => { if (S && S.gg.get(tok) === g && avanza()) diffondi(); }, ATTESA - 4900); // non è tornato: il voto non lo aspetta più
        }, 5000);
      });
      return;
    }
    if (m === 'POST') {
      if (troppe(g)) return fail(res, 429, 'Piano! Aspetta qualche secondo');
      if (p === '/giochi/api/pronto') { const b = await corpo(req); g.pronto = !!b.si; diffondi(); return send(res, 200, { ok: true }); }
      if (p === '/giochi/api/gioco') {
        const b = await corpo(req);
        if (!S || S.gg.get(tok) !== g) return fail(res, 401, 'Non sei in sala');
        try { mossa(g, b); } catch (e) { if (!e.code) throw e; return fail(res, e.code, e.message); }
        return send(res, 200, { ok: true });
      }
      if (p === '/giochi/api/esci') { togli(tok, 'uscito'); diffondi(); return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': 'capri_gp=; Path=/giochi; Max-Age=0' }); }
    }
    return fail(res, 404, 'non trovato');
  }
  return { ospiti, stato: () => stato(S && S.gg.get('host')), mossa: mossaHost, apri, chiudi, manda, aperta: () => !!S, scaduta: () => !!S && now() > S.fine, codice: () => (S ? S.codice : '') };
}
