// Giochi di gruppo: la «sala» (lobby). Nico la apre da Capri, gli altri entrano col QR dal proprio telefono, senza account.
// Gli ospiti vedono SOLO /giochi: nessun dato di Capri passa da qui. La sala sta in memoria: chiusa la sala (o riavviato il server) non resta niente.
// Il codice (96 bit) sta dopo il # del QR: non finisce nei registri e non si indovina. Ogni ospite ha poi il suo cookie, valido solo per /giochi.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { PAROLE } from './parole-impostore.mjs';
import { probabile, scritto, fronte, disegna, mani } from './gioco-base.mjs';
import { NOMI, mossaFinta, attesaFinta } from './giochi-prova.mjs';
import { borsa, astronave, lupus } from './gioco-grandi.mjs';
const ALTRI = { probabile, scritto, fronte, disegna, mani, borsa, astronave, lupus }; // L'impostore sta qui sotto, gli altri nei loro file

export const MAX = 12, ORE = 6;
// 12 fiches diverse: ognuno ha la sua (stessi colori in giochi.html e src/giochi/)
export const COLORI = ['#b3261e', '#1f7a4d', '#27509b', '#6d3b8c', '#a8500f', '#1d6b78', '#8a2c5b', '#3d3a38', '#5b6b1e', '#4a4fb0', '#7a4a2a', '#2f5d50'];
const FERMO = 30 * 60e3; // chi sparisce da mezz'ora libera il posto
const ATTESA = 20e3; // chi si scollega ha 20 secondi per tornare prima che il gioco smetta di aspettarlo
const DITO = 'Il gioco è già andato avanti';

// L'elenco dei giochi sta SOLO qui e viaggia nello stato. min/max = giocatori possibili, da/a = quando rende meglio, ok = già costruito.
export const GIOCHI = [
  { id: 'impostore', nome: 'L’impostore', min: 3, da: 4, a: 8, max: 12, ok: true, cosa: 'Tutti sanno la parola, tranne uno. Scopritelo.' },
  { id: 'probabile', nome: 'Chi è più probabile che…', min: 3, da: 4, a: 10, max: 12, ok: true, mie: 'Vostre domande, una per riga', cosa: 'Votate in segreto chi, tra voi, lo farebbe davvero. Poi chi ha vinto si difende davanti a tutti.' },
  { id: 'scritto', nome: 'Chi l’ha scritto?', min: 3, da: 4, a: 8, max: 12, ok: true, mie: 'Vostre domande, una per riga', cosa: 'Ognuno risponde in segreto. Poi le risposte si leggono ad alta voce e si indovina di chi sono.' },
  { id: 'fronte', nome: 'Fronte alta', min: 2, da: 2, a: 6, max: 12, ok: true, mie: 'Vostre parole, una per riga', cat: fronte.categorie, cosa: 'Uno tiene il telefono in fronte, gli altri suggeriscono. Un minuto a testa.' },
  { id: 'disegna', nome: 'Disegna e indovina', min: 3, da: 4, a: 8, max: 12, ok: true, mie: 'Vostre parole, una per riga', cosa: 'Uno disegna col dito, gli altri scrivono cos’è, senza dirlo ad alta voce. Prima indovini, più prendi.' },
  { id: 'mani', nome: 'Il disegno a più mani', min: 3, da: 4, a: 8, max: 12, ok: true, cosa: 'Testa, busto e gambe: un pezzo a testa, senza sbirciare i vicini. Alla fine si vota.' },
  { id: 'borsa', nome: 'Borsa impazzita', min: 4, da: 5, a: 10, max: 12, ok: true, cosa: 'Comprate e vendete prima del crollo. Uno di voi sa se la voce è vera: può dirlo ad alta voce, o mentire.' },
  { id: 'astronave', nome: 'Astronave nel panico', min: 2, da: 3, a: 6, max: 8, ok: true, cosa: 'Leggete gli ordini a voce: il comando giusto è quasi sempre sul telefono di un altro.' },
  { id: 'lupus', nome: 'Lupus', min: 6, da: 8, a: 12, max: 12, ok: true, cosa: 'Occhi chiusi: una voce chiama i ruoli uno alla volta. Di notte sparisce qualcuno, di giorno si discute e si vota.' },
];
// quanto un gioco va bene in n: 0 = ideale, poi la distanza dall'ideale; Infinity = non si può
const scarto = (g, n) => (n < g.min || n > g.max ? Infinity : n < g.da ? g.da - n : n > g.a ? n - g.a : 0);
// il consiglio è sempre un gioco che si può avviare adesso, meglio se non ancora fatto stasera. Se siete troppo pochi: quello che chiede meno gente
export function consiglia(n, fatti = {}) {
  const veri = GIOCHI.filter((g) => g.ok), volte = (g) => fatti[g.id] || 0, meglio = (a, b) => scarto(a, n) - scarto(b, n) || volte(a) - volte(b);
  const si = veri.filter((g) => scarto(g, n) < Infinity).sort((a, b) => (scarto(a, n) > 0) - (scarto(b, n) > 0) || volte(a) - volte(b) || scarto(a, n) - scarto(b, n) || b.min - a.min);
  const g = si[0] || [...veri].sort((a, b) => a.min - b.min)[0];
  return { id: g.id, manca: Math.max(0, g.min - n), adatti: GIOCHI.filter((x) => scarto(x, n) < Infinity).sort(meglio).map((x) => x.id) };
}
const IMP = GIOCHI[0], CATEGORIE = Object.keys(PAROLE), DUE_DA = 7; // 2 impostori solo da 7 giocatori
const FICHES = { voto: 20, franca: 30, indovina: 20 }; // solo punti finti
const mischia = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function pulisci(s) { // nome: niente caratteri invisibili, di controllo o che girano il testo
  return Array.from(String(s == null ? '' : s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('').trim();
}

const VERO = { ora: () => Date.now(), dopo: (fn, ms) => setTimeout(fn, ms), ogni: (fn, ms) => setInterval(fn, ms), via: (t) => { clearTimeout(t); clearInterval(t); } };

// tempo = l'orologio (il collaudo ne usa uno finto); muta = senza pagina degli ospiti, per il collaudo
export function createGiochi({ dir, sec, send, fail, cookies, tooMany, segna, broadcast, log, tempo: T = VERO, muta = false }) {
  // la partita si disegna con lo stesso codice da Nico e dagli ospiti: i pezzi fra i segni «PARTITA» di src/giochi/ entrano in giochi.html
  const HTML = muta ? '' : (() => {
    const leggi = (f) => fs.readFileSync(path.join(dir, '../src/giochi', f), 'utf8'), pezzo = (f) => leggi(f).split('/*PARTITA*/')[1] + leggi(f.replace('giochi', 'partite'));
    try { return fs.readFileSync(path.join(dir, 'giochi.html'), 'utf8').replace('/*PARTITA-CSS*/', () => pezzo('giochi.css')).replace('/*PARTITA-JS*/', () => pezzo('giochi.js')); }
    catch (e) { log('⚠ Giochi: pagina degli ospiti non leggibile:', e.message); return ''; }
  })();
  const CSP = (() => {
    const m = HTML.match(/<script>([\s\S]*?)<\/script>/), h = m ? createHash('sha256').update(m[1]).digest('base64') : '';
    return `default-src 'none'; script-src 'sha256-${h}'; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  })();
  // { codice, fuori, fine, gg: Map(token → giocatore), punti: Map(id → {nome,col,p}), usate: parole già uscite, gioco, avviso }
  let S = null, V = Date.now(); // V cresce a ogni modifica: chi riceve uno stato più vecchio di quello che ha lo butta
  const now = () => T.ora();
  const cera = (g) => g.host || g.on || now() - g.visto < ATTESA; // collegato, o appena caduto
  const lista = () => [...S.gg.values()].map((g) => ({ id: g.id, nome: g.nome, col: g.col, pronto: g.pronto, on: g.host || g.on, host: !!g.host, ...(g.bot ? { bot: true } : {}) }));
  const dentro = () => [...S.gg.values()].filter((g) => g.host || g.on);
  const chi = (id) => [...S.gg.values()].find((g) => g.id === id);
  const classifica = () => [...S.punti].map(([id, x]) => ({ id, nome: x.nome, col: x.col, p: x.p })).sort((a, b) => b.p - a.p);
  // stato per UN giocatore: tutto ciò che è segreto sta solo in gioco.tu, che riguarda lui e nessun altro
  function stato(g) {
    if (!S) return { aperta: false, v: V };
    const n = dentro().length;
    return { aperta: true, v: V, fuori: S.fuori, fine: S.fine, max: MAX, gg: lista(), n, giochi: GIOCHI, consiglio: consiglia(n, S.fatti), scelta: S.scelta, categorie: CATEGORIE, dueDa: DUE_DA, avviso: S.avviso, punti: classifica(), gioco: S.gioco ? tavolo(S.gioco, g) : null, io: g.id };
  }
  // sala prova: Nico può sedersi al posto di chiunque («come»). Le mosse di gioco partono da quel posto, i comandi del banco restano suoi
  const posto = () => (S && S.prova && chi(S.prova.come)) || (S && S.gg.get('host'));
  function statoNico() {
    const g = posto(), st = stato(g); if (!S) return { ...st, giochi: GIOCHI }; if (!S.prova) return st;
    return { ...st, prova: { tempo: S.prova.tempo, come: g.id, voci: voci(g).filter((v) => v.di !== g.id).map((v) => ({ nome: K.nome(v.di), t: v.t })), guai: S.prova.guai.slice(-3) } };
  }
  // gli ordini dell'astronave si leggono a voce: qui ci sono quelli che riguardano i comandi di g
  function voci(g) { const G = S.gioco; return G && G.tipo === 'astronave' && G.fase === 'gioco' ? [...G.ordini].filter(([, o]) => G.com[o.c].di === g.id).map(([di, o]) => ({ di, n: o.n, c: o.c, v: o.v, t: o.t })) : []; }
  // chi apre il collegamento e non legge riempirebbe la memoria: oltre 1 MB in attesa lo si stacca (il telefono si ricollega da solo)
  const scrivi = (res, o) => { if (res.writableLength > 1e6) { res.destroy(); return; } try { res.write('data: ' + JSON.stringify(o) + '\n\n'); } catch (e) {} };
  function diffondi() {
    V++; if (!S) return;
    for (const g of S.gg.values()) if (g.res.size) { const st = stato(g); for (const r of g.res) scrivi(r, st); }
    broadcast({ eventType: 'GIOCHI', sala: statoNico() }); // ai dispositivi di Nico: solo ciò che può vedere Nico
  }

  // ---------------------------------------------------------------- L'impostore
  // fasi: ruolo → giro (1, 2) → voto → [ultima] → esito. «passo» cambia a ogni fase: un tocco arrivato tardi non ne salta una.
  function tavolo(G, g) {
    if (ALTRI[G.tipo]) return tavolo2(G, g);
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
  // ---------------------------------------------------------------- motore degli altri giochi (gioco-base.mjs, gioco-grandi.mjs)
  // K è tutto ciò che un gioco può usare. «passo» cambia a ogni fase; i tempi scadono da soli e valgono solo per la fase in cui sono nati.
  const def = (id) => GIOCHI.find((x) => x.id === id);
  const vale = (G, p) => S && S.gioco === G && G.passo === p;
  const K = {
    ora: now, caso: (n) => randomInt(n), mischia, err: (c, m) => err(c, m), no: () => { throw err(400, 'richiesta non valida'); }, tardi: () => { throw err(409, DITO); },
    nome: (id) => { const k = S.punti.get(id); return k ? k.nome : '?'; },
    vivi: (G) => [...G.chi.keys()].filter((id) => chi(id)), attesi: (G) => [...G.chi.keys()].filter((id) => { const g = chi(id); return g && cera(g); }),
    tutti: (G, m) => { const a = K.attesi(G); return a.length > 0 && a.every((id) => m.has(id)); },
    // sec = durata; grazia = secondi in più prima di chiudere (per ciò che parte dai telefoni allo scadere)
    fase(G, f, sec = 0, grazia = 0) { fase(G, f); const p = G.passo; T.via(G.t); G.tot = sec * 1000; G.fino = sec ? now() + G.tot : 0; if (sec) G.t = T.dopo(() => { if (vale(G, p)) protetto(G, () => { ALTRI[G.tipo].scaduto(G, K); return true; }); }, (sec + grazia) * 1000); },
    fra(G, sec, fn) { const p = G.passo; T.dopo(() => { if (vale(G, p)) protetto(G, () => { fn(); return true; }); }, sec * 1000).unref(); },
    ogni(G, ms, fn) { const p = G.passo, i = T.ogni(() => { if (!vale(G, p)) return T.via(i); protetto(G, fn); }, ms); i.unref(); },
    pesca(tipo, lista) { let l = lista.filter((x) => !S.usate.has(tipo + ':' + x)); if (!l.length) { for (const x of lista) S.usate.delete(tipo + ':' + x); l = lista; } const x = l[randomInt(l.length)]; S.usate.add(tipo + ':' + x); return x; },
    turno(tipo, ids) { const m = S.turni[tipo] ||= new Map(), min = Math.min(...ids.map((id) => m.get(id) || 0)), l = ids.filter((id) => (m.get(id) || 0) === min), id = l[randomInt(l.length)]; m.set(id, min + 1); return id; },
    fiches(G, id, n) { const k = S.punti.get(id); if (!k || !n) return; k.p += n; G.giu[id] = (G.giu[id] || 0) + n; },
    finisci(G, e) { G.esito = { come: 'fine', giu: G.giu, ...e }; K.fase(G, 'esito'); },
    annulla(G, testo) { G.esito = { come: 'annullato', testo, giu: G.giu }; K.fase(G, 'esito'); },
    tratti(G, m) { m = { passo: G.passo, ...m }; for (const g of S.gg.values()) for (const r of g.res) scrivi(r, { tratti: m }); broadcast({ eventType: 'GIOCHI', tratti: m }); },
  };
  // un errore dentro un timer non deve lasciare la sala bloccata né fermare il server
  function protetto(G, fn) { try { if (fn()) { avanza(); diffondi(); } } catch (e) { log('⚠ Giochi, ' + G.tipo + ':', e.message); if (S && S.gioco === G) { S.gioco = null; S.avviso = 'Qualcosa è andato storto: il round è stato chiuso.'; diffondi(); } } }
  function tavolo2(G, g) {
    const M = ALTRI[G.tipo], d = def(G.tipo), gioca = G.chi.has(g.id), v = M.vista(G, g.id, K), e = G.fase === 'esito' ? G.esito : null;
    return { tipo: G.tipo, nome: d.nome, round: G.round, passo: G.passo, fase: G.fase, min: d.min, resta: G.fino ? Math.max(0, G.fino - now()) : 0, tot: G.tot || 0,
      chi: [...G.chi].map(([id, x]) => { const p = chi(id); return { id, nome: p ? p.nome : x.nome, col: x.col, on: !!p && !!(p.host || p.on) }; }), ...v.pub, esito: e, tu: { ...(gioca ? v.tu : {}), gioca } };
  }
  function avvia2(tipo, b) {
    const M = ALTRI[tipo], d = def(tipo), g = dentro(); if (!d.ok) throw err(409, 'Questo gioco non è ancora pronto');
    if (g.length < d.min) { const m = d.min - g.length; throw err(409, m === 1 ? 'Manca 1 persona' : `Mancano ${m} persone`); }
    if (g.length > d.max) throw err(409, `Si gioca al massimo in ${d.max}`);
    for (const x of g) { const k = S.punti.get(x.id); S.punti.set(x.id, { nome: x.nome, col: x.col, p: k ? k.p : 0 }); }
    if (S.gioco) T.via(S.gioco.t); S.avviso = ''; S.round++; S.fatti[tipo] = (S.fatti[tipo] || 0) + 1; S.scelte = b;
    const G = { tipo, round: S.round, passo: 0, fase: '', chi: new Map(g.map((x) => [x.id, { nome: x.nome, col: x.col }])), giu: {}, esito: null, fino: 0 }; S.gioco = G; M.prepara(G, b, K);
  }
  function uscito2(G, g) {
    const M = ALTRI[G.tipo], d = def(G.tipo); G.chi.delete(g.id);
    if (K.vivi(G).length < (M.resta || d.min)) { S.gioco = null; T.via(G.t); S.avviso = `${g.nome} è fuori dalla sala: per ${d.nome} servono almeno ${d.min} persone.`; return; }
    M.via(G, g.id, K); avanza();
  }
  function mossa2(G, g, b) {
    if (!G.chi.has(g.id)) throw err(409, 'Giochi dal prossimo round'); if (G.fase === 'esito') throw err(409, DITO);
    if (ALTRI[G.tipo].mossa(G, g.id, b, K) === 'zitto') return; const f = G.passo; avanza(); if (G.passo === f && svelta(b)) conCalma(); else diffondi();
  }
  // disegni: troppo grandi per stare nello stato. Ognuno riceve solo quelli che può vedere
  function disegni(g) { const G = S && S.gioco, M = G && ALTRI[G.tipo]; return M && M.disegni && G.chi.has(g.id) ? { passo: G.passo, ...M.disegni(G, g.id) } : {}; }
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
    S.gioco = { tipo: 'impostore', round: S.round, passo: 0, fase: '', giro: 1, cat: c, parola, opz: mischia([parola, ...altre]), aiuto: S.scelte.aiuto,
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
    if (ALTRI[G.tipo]) return G.fase !== 'esito' && ALTRI[G.tipo].controlla(G, K);
    const tutti = (m) => m.size > 0 && inGara(G).every((id) => m.has(id) || !cera(chi(id)));
    if (G.fase === 'ruolo' && tutti(G.visti)) { fase(G, 'giro'); return true; }
    if (G.fase === 'voto' && tutti(G.voti)) { chiudiVoto(G); return true; }
    return false;
  }
  function uscito(g) { // qualcuno ha lasciato la sala a partita in corso
    const G = S.gioco; if (!G || !G.chi.has(g.id) || G.fase === 'esito') return;
    if (ALTRI[G.tipo]) return uscito2(G, g);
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
      const tipo = G ? G.tipo : b.gioco || 'impostore'; if (!def(tipo)) throw err(400, 'Gioco sconosciuto');
      if (ALTRI[tipo]) avvia2(tipo, G ? S.scelte : { cat: b.cat, mie: b.mie, solo: !!b.solo }); else { avvia(G ? S.scelte : b); S.fatti.impostore = (S.fatti.impostore || 0) + 1; }
      return diffondi();
    }
    if (f === 'scegli' && !G) { if (!g.host) throw err(403, 'Sceglie chi ha aperto la sala'); if (!def(b.gioco)) throw err(400, 'Gioco sconosciuto'); S.scelta = b.gioco; return diffondi(); }
    if (!G || b.passo !== G.passo) throw err(409, DITO);
    if (f === 'sala' || f === 'avanti') {
      if (!g.host) throw err(403, 'Decide chi ha aperto la sala');
      if (f === 'sala') { T.via(G.t); S.gioco = null; }
      else if (ALTRI[G.tipo]) { ALTRI[G.tipo].avanti(G, K); avanza(); }
      else if (G.fase === 'ruolo') fase(G, 'giro');
      else if (G.fase === 'giro') { if (G.giro === 1) { G.giro = 2; fase(G, 'giro'); } else fase(G, 'voto'); }
      else if (G.fase === 'voto') chiudiVoto(G);
      else if (G.fase === 'ultima') concludi(G, null);
      else throw err(409, DITO);
      return diffondi();
    }
    if (ALTRI[G.tipo]) return mossa2(G, g, b);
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
  // 15 tocchi ogni 10 secondi; le mosse svelte (tratti del disegno, ordini di borsa, comandi dell'astronave) hanno un conto loro, più largo
  const svelta = (b) => { const M = S && S.gioco && ALTRI[S.gioco.tipo]; return !!(M && b && (M.svelte || []).includes(b.fai)); };
  const troppe = (g, sv) => { const k = sv ? 'sv' : 'az', l = (g[k] || []).filter((t) => t > now() - 10000); g[k] = l; if (l.length >= (sv ? 140 : 15)) return true; l.push(now()); return false; };
  const BANCO = ['avvia', 'avanti', 'sala', 'scegli'];
  function mossaHost(b) { if (!S) throw err(410, 'La sala è chiusa'); const g = b && BANCO.includes(b.fai) ? S.gg.get('host') : posto(); if (troppe(g, svelta(b))) throw err(429, 'Piano! Aspetta qualche secondo'); mossa(g, b); }
  const zitta = (b) => !!b && (b.fai === 'tratto' || b.fai === 'bozza'); // mosse che non cambiano lo stato: basta un ok
  function togli(k, perche) { const g = S.gg.get(k); if (!g) return; S.gg.delete(k); if (perche) saluta(g, perche); T.via(g.t); uscito(g); }

  // ---------------------------------------------------------------- sala prova: i giocatori finti (la testa sta in giochi-prova.mjs)
  function finto() {
    const usati = new Set([...S.gg.values()].map((g) => g.nome)), nome = NOMI.find((n) => !usati.has(n)); if (!nome || S.gg.size >= MAX) throw err(409, 'La sala è piena');
    S.gg.set(randomBytes(24).toString('base64url'), { id: randomBytes(6).toString('hex'), bot: true, nome, col: libero(), pronto: true, on: true, res: new Set(), visto: now(), az: [] }); S.avviso = '';
  }
  const dado = (n) => (S && S.prova && S.prova.caso ? S.prova.caso(n) : randomInt(n));
  function finti() {
    const P = S && S.prova, G = S && S.gioco; if (!G) return;
    for (const g of [...S.gg.values()]) {
      if (S.gioco !== G || !(g.bot || g.host) || !g.on || !G.chi.has(g.id)) continue;
      if (g.host ? !P.auto && !P.come : g.id === P.come) continue; // quel posto lo tiene Nico
      if (P.tempo === 'fermi' && !(g.host && P.auto)) continue;
      let m = g.mem; if (!m || m.passo !== G.passo) m = g.mem = { passo: G.passo, at: now() + attesaFinta(G.tipo, P.tempo === 'veloci', dado) };
      if (now() < m.at) continue; m.at = now() + attesaFinta(G.tipo, P.tempo === 'veloci', dado);
      try {
        const b = P.tempo === 'fermi' ? null : mossaFinta(tavolo(G, g), g.id, m, dado, voci(g));
        if (b) mossa(g, { ...b, passo: G.passo });
        else if (g.host && P.auto && !G.fino && G.fase !== 'esito' && !(G.tipo === 'astronave' && G.fase === 'gioco') && (P.tempo === 'fermi' || !['ruolo', 'voto', 'ultima', 'pronto'].includes(G.fase))) mossa(g, { fai: 'avanti', passo: G.passo });
      } catch (e) { if (e.code !== 409) { const r = `${def(G.tipo) ? def(G.tipo).nome : 'L’impostore'}, ${g.nome}: ${e.message}`; if (P.guai.length < 50 && !P.guai.includes(r)) P.guai.push(r); } }
    }
  }
  function prova(b) { // comandi della sala prova: solo da Nico, solo se la sala è di prova
    if (!S || !S.prova) throw err(409, 'Questa non è una sala prova'); const P = S.prova, G = S.gioco;
    if (b.come !== undefined) { const g = chi(b.come); if (!g || !(g.bot || g.host)) throw err(404, 'Quel posto non c’è'); P.come = g.host ? '' : g.id; g.mem = null; S.gg.get('host').mem = null; }
    if (['fermi', 'normali', 'veloci'].includes(b.tempo)) { P.tempo = b.tempo; for (const g of S.gg.values()) g.mem = g.mem && { ...g.mem, at: 0 }; }
    if (b.piu) finto();
    if (b.rete) { const g = chi(b.rete); if (!g || !g.bot) throw err(404, 'Quel posto non c’è'); g.on = !g.on; g.visto = now(); T.via(g.t); if (!g.on) g.t = T.dopo(() => { if (S && chi(g.id) === g && avanza()) diffondi(); }, ATTESA + 100); }
    if (b.scadi) { if (!G || G.fase === 'esito') throw err(409, 'Non c’è niente da saltare'); if (ALTRI[G.tipo] && G.fino) { T.via(G.t); protetto(G, () => { ALTRI[G.tipo].scaduto(G, K); return true; }); return; }
      if (G.tipo === 'astronave') throw err(409, 'Qui il tempo è quello degli ordini'); return mossa(S.gg.get('host'), { fai: 'avanti', passo: G.passo }); }
    diffondi();
  }

  // mosse svelte: al massimo un aggiornamento ogni 120 ms, anche con dodici dita insieme
  let pigro = 0; const conCalma = () => { if (!pigro) pigro = T.dopo(() => { pigro = 0; diffondi(); }, 120); };
  const grezzo = (o, k, max) => { const l = (o[k] || []).filter((t) => t > now() - 10000); o[k] = l; if (l.length >= max) return true; l.push(now()); return false; };
  const ingressi = {}; // ingressi riusciti per indirizzo: uscire e rientrare non azzera i conti
  T.ogni(() => { for (const k in ingressi) if (!ingressi[k].some((t) => t > now() - 10000)) delete ingressi[k]; }, 60e3).unref();
  function saluta(g, perche) { for (const r of g.res) { scrivi(r, { aperta: false, perche }); try { r.end(); } catch (e) {} } g.res.clear(); T.via(g.t); }
  function apri({ nome, fuori, prova: pr }) { // prova = {bot: quanti}: sala con giocatori finti, solo per Nico
    if (S) chiudi();
    S = { codice: randomBytes(12).toString('base64url'), fuori: !!fuori, fine: now() + (pr ? 2 : ORE) * 3600e3, gg: new Map(), punti: new Map(), usate: new Set(), scelte: {}, scelta: '', fatti: {}, turni: {}, round: 0, passo: 0, gioco: null, avviso: '' };
    S.gg.set('host', { id: 'host', host: true, nome: pulisci(nome) || 'Nico', col: 2, pronto: true, on: true, res: new Set(), visto: now(), az: [] });
    if (pr) { S.prova = { tempo: pr.fermi ? 'fermi' : 'normali', come: '', auto: !!pr.auto, caso: pr.caso, guai: [] }; for (let i = Math.max(1, Math.min(MAX - 1, pr.bot | 0)); i > 0; i--) finto(); const s = S; const t = T.ogni(() => { if (S !== s) return T.via(t); finti(); }, 200); }
    log(pr ? '🎲 Sala prova aperta' : '🎲 Sala giochi aperta' + (pr ? '' : fuori ? ' (anche da fuori)' : ' (solo Wi-Fi di casa)')); diffondi();
  }
  function chiudi() {
    if (!S) return false;
    if (S.gioco) T.via(S.gioco.t);
    for (const g of S.gg.values()) saluta(g, 'chiusa');
    S = null; V++; broadcast({ eventType: 'GIOCHI', sala: stato() }); log('🎲 Sala giochi chiusa'); return true;
  }
  function manda(id) { // Nico fa uscire qualcuno
    if (!S) return;
    for (const [k, g] of S.gg) if (g.id === id && !g.host) { if (S.prova && S.prova.come === id) S.prova.come = ''; togli(k, 'fuori'); diffondi(); return; }
  }
  function giro() { // ogni 20 s: tiene vivi i collegamenti, libera i posti di chi è sparito
    if (!S) return;
    let c = false;
    for (const [k, g] of S.gg) {
      for (const r of g.res) try { r.write(': ok\n\n'); } catch (e) {}
      if (!g.host && !g.bot && !g.on && now() - g.visto > FERMO) { togli(k); c = true; }
    }
    if (avanza() || c) diffondi();
  }
  T.ogni(giro, 20000).unref();

  const libero = (col) => { // la fiche scelta, o la prima libera
    const usati = new Set([...S.gg.values()].map((g) => g.col));
    if (Number.isInteger(col) && col >= 0 && col < COLORI.length && !usati.has(col)) return col;
    return COLORI.findIndex((_, i) => !usati.has(i));
  };
  const giusto = (c) => { const a = Buffer.from(String(c || '')), b = Buffer.from(S.codice); return a.length === b.length && timingSafeEqual(a, b); };
  function corpo(req, max = 2048) { // gli ospiti mandano poche parole: 2 KB bastano, solo i disegni sono più grandi
    return new Promise((ok, ko) => {
      const p = []; let n = 0;
      req.on('data', (d) => { n += d.length; if (n > max) { ko(Object.assign(new Error('troppo grande'), { code: 413 })); req.destroy(); } else p.push(d); });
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
      if (grezzo(ingressi, 'ip ' + ip, 40)) return fail(res, 429, 'Piano! Aspetta qualche secondo');
      if (gia) { if (gia.nome === nome) return send(res, 200, { ok: true }); if (troppe(gia)) return fail(res, 429, 'Piano! Aspetta qualche secondo'); gia.nome = nome; const k = S.punti.get(gia.id); if (k) k.nome = nome; diffondi(); return send(res, 200, { ok: true }); }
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
    if (p === '/giochi/api/disegni' && m === 'GET') { if (grezzo(g, 'dis', 20)) return fail(res, 429, 'Piano! Aspetta qualche secondo'); return send(res, 200, disegni(g)); }
    if (p === '/giochi/api/eventi' && m === 'GET') {
      if (g.res.size >= 3) { const v = g.res.values().next().value; g.res.delete(v); try { v.end(); } catch (e) {} }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...sec });
      res.write('retry: 2000\n\n'); g.res.add(res); T.via(g.t); g.visto = now();
      const era = g.on; g.on = true; scrivi(res, stato(g)); if (!era) diffondi();
      req.on('close', () => {
        g.res.delete(res); g.visto = now(); T.via(g.t);
        // chi blocca il telefono o cambia rete per un attimo non lampeggia: aspetto 5 secondi
        g.t = T.dopo(() => { if (g.res.size || !S || S.gg.get(tok) !== g) return; if (g.on) { g.on = false; diffondi(); }
          g.t = T.dopo(() => { if (S && S.gg.get(tok) === g && avanza()) diffondi(); }, ATTESA - 4900); // non è tornato: il voto non lo aspetta più
        }, 5000);
      });
      return;
    }
    if (m === 'POST') {
      if (p === '/giochi/api/gioco') { // il corpo grande vale solo mentre si disegna; il conto dei tocchi si fa dopo la lettura, perché dipende dalla mossa
        if (grezzo(g, 'gr', 200)) return fail(res, 429, 'Piano! Aspetta qualche secondo'); // prima di leggere: anche solo leggere costa
        const T = S.gioco && S.gioco.tipo, b = await corpo(req, T === 'mani' && S.gioco.fase === 'disegna' ? 120e3 : T === 'disegna' ? 8192 : 2048);
        if (!S || S.gg.get(tok) !== g) return fail(res, 401, 'Non sei in sala');
        if (troppe(g, svelta(b))) return fail(res, 429, 'Piano! Aspetta qualche secondo');
        try { mossa(g, b); } catch (e) { if (!Number.isInteger(e.code)) throw e; return fail(res, e.code, e.message); }
        return send(res, 200, { ok: true });
      }
      if (troppe(g)) return fail(res, 429, 'Piano! Aspetta qualche secondo');
      if (p === '/giochi/api/pronto') { const b = await corpo(req); g.pronto = !!b.si; diffondi(); return send(res, 200, { ok: true }); }
      if (p === '/giochi/api/esci') { togli(tok, 'uscito'); diffondi(); return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': 'capri_gp=; Path=/giochi; Max-Age=0' }); }
    }
    return fail(res, 404, 'non trovato');
  }
  return { ospiti, prova, _sala: () => S, _tavolo: (g) => tavolo(S.gioco, g), _mossa: (g, b) => mossa(g, b), stato: statoNico, mossa: mossaHost, zitta, disegni: () => (S ? disegni(posto()) : {}), apri, chiudi, manda, aperta: () => !!S, scaduta: () => !!S && now() > S.fine, codice: () => (S ? S.codice : '') };
}
