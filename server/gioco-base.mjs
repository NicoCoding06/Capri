// Giochi di domande e disegni. Ogni gioco è un oggetto con gli stessi pezzi; il motore (giochi.mjs) fa il resto: chi c'è, tempi, punti, segreti.
//   prepara(G,b,K)      inizio del round          vista(G,id,K) → {pub, tu}   pub = uguale per tutti, tu = SOLO per quel giocatore
//   mossa(G,id,b,K)     tocco di un giocatore     controlla(G,K) → true se non manca più nessuno e si è andati avanti
//   avanti(G,K)         tocco di Nico             scaduto(G,K)   tempo finito          via(G,id,K)  qualcuno ha lasciato la sala
// Un segreto (parola, autore, ruolo) non deve mai finire in pub prima dello svelamento.
import { PROBABILE, SCRITTO, FRONTE, DISEGNA } from './gioco-parole.mjs';

const pari = (m) => { const n = new Map(); for (const v of m.values()) n.set(v, (n.get(v) || 0) + 1); return n; };
const testo = (s, max) => Array.from((typeof s === 'string' ? s : '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
const mie = (b) => (Array.isArray(b.mie) ? [...new Set(b.mie.slice(0, 300).map((x) => testo(x, 90)).filter(Boolean))] : []);
const fonte = (b, base, max = 90) => { const m = mie(b).filter((x) => x.length <= max); return !m.length ? base : b.solo ? m : [...m, ...base]; };

// ---------------------------------------------------------------- Chi è più probabile che…
export const probabile = {
  prepara(G, b, K) { G.dom = K.pesca('probabile', fonte(b, PROBABILE)); G.voti = new Map(); K.fase(G, 'voto', 60); },
  vista: (G, id) => ({ pub: { dom: G.dom, votato: [...G.voti.keys()] }, tu: { votato: G.voti.has(id) } }),
  mossa(G, id, b, K) {
    if (b.fai !== 'voto' || G.fase !== 'voto') return K.no();
    if (!G.chi.has(b.chi)) throw K.err(400, 'Voto non valido');
    if (G.voti.has(id)) throw K.err(409, 'Hai già votato');
    G.voti.set(id, b.chi);
  },
  controlla(G, K) { if (G.fase !== 'voto' || !K.tutti(G, G.voti)) return false; this.scaduto(G, K); return true; },
  avanti(G, K) { if (G.fase === 'voto') this.scaduto(G, K); else K.tardi(); },
  scaduto(G, K) {
    const n = pari(G.voti), top = Math.max(0, ...n.values()), primi = [...n].filter(([, x]) => x === top).map(([id]) => id);
    for (const [id, v] of G.voti) if (primi.includes(v)) K.fiches(G, id, 10);
    K.finisci(G, { primi, conta: Object.fromEntries(n) });
  },
  via(G, id) { G.voti.delete(id); for (const [k, v] of G.voti) if (v === id) G.voti.delete(k); },
};

// ---------------------------------------------------------------- Chi l'ha scritto?
export const scritto = {
  prepara(G, b, K) { G.dom = K.pesca('scritto', fonte(b, SCRITTO)); G.risp = new Map(); G.fogli = []; G.i = -1; G.voti = new Map(); K.fase(G, 'scrivi', 120); },
  vista(G, id) {
    const f = G.fogli[G.i], pub = { dom: G.dom, scritti: G.fase === 'scrivi' ? [...G.risp.keys()] : [], i: G.i, n: G.fogli.length, votato: G.fase === 'chi' ? [...G.voti.keys()] : [], testo: f ? f.t : '' };
    if (G.fase === 'svela') pub.svela = { chi: f.id, giusti: [...G.voti].filter(([v, x]) => x === f.id && v !== f.id).map(([v]) => v) };
    return { pub, tu: { fatto: G.risp.has(id), mia: G.risp.get(id) || '', mio: !!f && f.id === id, votato: G.voti.has(id) } };
  },
  mossa(G, id, b, K) {
    if (b.fai === 'scrivi' && G.fase === 'scrivi') { const t = testo(b.t, 140); if (!t) throw K.err(400, 'Scrivi qualcosa'); G.risp.set(id, t); return; }
    if (b.fai === 'voto' && G.fase === 'chi') { // vota anche l'autore (non conta): così non si tradisce restando fermo
      if (!G.chi.has(b.chi)) throw K.err(400, 'Voto non valido'); if (G.voti.has(id)) throw K.err(409, 'Hai già votato'); G.voti.set(id, b.chi); return;
    }
    K.no();
  },
  controlla(G, K) {
    if (G.fase === 'scrivi' && K.tutti(G, G.risp)) { this.scaduto(G, K); return true; }
    if (G.fase === 'chi' && K.tutti(G, G.voti)) { this.scaduto(G, K); return true; }
    return false;
  },
  avanti(G, K) { if (G.fase === 'esito') K.tardi(); this.scaduto(G, K); },
  prossima(G, K) { G.i++; G.voti = new Map(); if (G.i >= G.fogli.length) return K.finisci(G, { risp: G.fogli }); K.fase(G, 'chi', 45); },
  scaduto(G, K) {
    if (G.fase === 'scrivi') { G.fogli = K.mischia([...G.risp].map(([id, t]) => ({ id, t }))); if (G.fogli.length < 2) return K.annulla(G, 'Hanno scritto in troppo pochi. Nessun punto.'); return this.prossima(G, K); }
    if (G.fase === 'chi') { const f = G.fogli[G.i]; for (const [v, x] of G.voti) if (v !== f.id) { if (x === f.id) K.fiches(G, v, 10); else K.fiches(G, f.id, 5); } return K.fase(G, 'svela', 7); }
    if (G.fase === 'svela') this.prossima(G, K);
  },
  via(G, id, K) {
    G.risp.delete(id); G.voti.delete(id); for (const [k, v] of G.voti) if (v === id) G.voti.delete(k);
    const ora = G.fogli[G.i], k = G.fogli.findIndex((f) => f.id === id);
    if (k > G.i) G.fogli.splice(k, 1); else if (ora && ora.id === id && G.fase === 'chi') { G.fogli.splice(k, 1); G.i--; this.prossima(G, K); }
  },
};

// ---------------------------------------------------------------- Fronte alta
export const fronte = {
  categorie: Object.keys(FRONTE),
  prepara(G, b, K) {
    G.lui = K.turno('fronte', [...G.chi.keys()]); G.cat = this.categorie.includes(b.cat) ? b.cat : '';
    G.lista = fonte(b, G.cat ? FRONTE[G.cat] : Object.values(FRONTE).flat(), 40); G.n = 0; G.fatte = []; G.passate = []; G.parola = ''; K.fase(G, 'pronto');
  },
  // chi ha il telefono in fronte la parola la riceve: è il suo schermo a mostrarla agli altri
  vista: (G) => ({ pub: { lui: G.lui, cat: G.cat, parola: G.fase === 'gioco' ? G.parola : '', n: G.n, ok: G.fatte.length, fatte: G.fase === 'esito' ? G.fatte : [], passate: G.fase === 'esito' ? G.passate : [] }, tu: {} }),
  mossa(G, id, b, K) {
    if (b.fai === 'via' && G.fase === 'pronto' && id === G.lui) return K.fase(G, 'conto', 4);
    if ((b.fai === 'ok' || b.fai === 'passa') && G.fase === 'gioco' && id !== G.lui) { if (b.n !== G.n) return; (b.fai === 'ok' ? G.fatte : G.passate).push(G.parola); this.nuova(G, K); return; } // due tocchi insieme: vale il primo
    K.no();
  },
  nuova(G, K) { G.n++; G.parola = K.pesca('fronte', G.lista); },
  controlla: () => false,
  avanti(G, K) { if (G.fase === 'pronto') K.fase(G, 'conto', 4); else if (G.fase === 'gioco') this.scaduto(G, K); else K.tardi(); },
  scaduto(G, K) {
    if (G.fase === 'conto') { this.nuova(G, K); return K.fase(G, 'gioco', 60); }
    if (G.fase === 'gioco') { K.fiches(G, G.lui, G.fatte.length * 10); K.finisci(G, { lui: G.lui }); }
  },
  via(G, id, K) { if (id === G.lui) K.annulla(G, `${K.nome(id)} aveva il telefono in fronte e ha lasciato la sala.`); },
};

// ---------------------------------------------------------------- disegno: un tratto è [colore, spessore, x, y, x, y, …] con numeri interi
export const COL_T = 9, SPE_T = 3;
export function tratto(p, minY = 0) {
  if (!Array.isArray(p) || p.length < 4 || p.length > 1202 || p.length % 2) return null;
  if (!p.every((x) => Number.isInteger(x)) || p[0] < 0 || p[0] >= COL_T || p[1] < 0 || p[1] >= SPE_T) return null;
  for (let i = 2; i < p.length; i += 2) if (p[i] < 0 || p[i] > 1000 || p[i + 1] < minY || p[i + 1] > 1000) return null;
  return p;
}
const liscia = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(?:il|lo|la|i|gli|le|l|un|uno|una) /, '');
function dista(a, b) { // quante lettere cambiano fra due parole
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = q; }
  return r[b.length];
}

// ---------------------------------------------------------------- Disegna e indovina
export const disegna = {
  svelte: ['tratto'],
  prepara(G, b, K) {
    G.lui = K.turno('disegna', [...G.chi.keys()]); const l = fonte(b, DISEGNA, 30); G.tre = [...new Set([0, 1, 2].map(() => K.pesca('disegna', l)))];
    G.parola = ''; G.tr = []; G.ks = []; G.num = 0; G.vt = 1; G.giusti = []; G.detti = []; G.quasi = new Map(); G.aiuto = 0; K.fase(G, 'scegli', 20);
  },
  vista(G, id) {
    const pub = { lui: G.lui, giusti: G.giusti, detti: G.detti.slice(-6), vt: G.vt, nt: G.tr.length };
    if (G.parola && G.fase === 'disegna') { const vere = new Set([0, 1].slice(0, G.aiuto)); pub.lettere = Array.from(G.parola).map((c, i) => (/[\p{L}\p{N}]/u.test(c) ? (vere.has(i) ? c : '_') : c)).join(''); }
    const tu = { lui: id === G.lui, giusto: G.giusti.includes(id), quasi: G.quasi.get(id) || 0 };
    if (id === G.lui) { if (G.fase === 'scegli') tu.tre = G.tre; tu.parola = G.parola; } else if (tu.giusto) tu.parola = G.parola;
    return { pub, tu };
  },
  disegni: (G) => ({ vt: G.vt, tr: G.tr }),
  mossa(G, id, b, K) {
    if (id === G.lui) {
      if (b.fai === 'scegli' && G.fase === 'scegli') { if (!Number.isInteger(b.i) || !G.tre[b.i]) throw K.err(400, 'Scelta non valida'); return this.parti(G, G.tre[b.i], K); }
      if (G.fase !== 'disegna') return K.no();
      if (b.fai === 'tratto') {
        const p = tratto(b.p); if (!p || !Number.isInteger(b.k)) throw K.err(400, 'Tratto non valido'); if (G.num + p.length > 60000) throw K.err(409, 'Il foglio è pieno');
        G.num += p.length; G.tr.push(p); G.ks.push(b.k); K.tratti(G, { vt: G.vt, da: G.tr.length - 1, tr: [p] }); return 'zitto';
      }
      if (b.fai === 'annulla' || b.fai === 'pulisci') {
        const k = G.ks[G.ks.length - 1]; if (b.fai === 'pulisci') { G.tr = []; G.ks = []; } else while (G.ks.length && G.ks[G.ks.length - 1] === k) { G.ks.pop(); G.tr.pop(); }
        G.num = G.tr.reduce((s, p) => s + p.length, 0); G.vt++; K.tratti(G, { vt: G.vt, n: G.tr.length }); return 'zitto'; // solo quanti ne restano: il foglio ce l'hanno già
      }
      return K.no();
    }
    if (b.fai !== 'tenta' || G.fase !== 'disegna') return K.no();
    if (G.giusti.includes(id)) throw K.err(409, 'L’hai già indovinata');
    const t = testo(b.t, 40), a = liscia(t), v = liscia(G.parola); if (!a) return;
    if (a === v || (' ' + a + ' ').includes(' ' + v + ' ')) { G.giusti.push(id); return; }
    if (v.length > 4 && dista(a, v) <= 1) { G.quasi.set(id, (G.quasi.get(id) || 0) + 1); return; } // lo sa solo lui: agli altri darebbe la parola
    G.detti.push({ id, t }); if (G.detti.length > 40) G.detti.shift();
  },
  parti(G, w, K) { G.parola = w; K.fase(G, 'disegna', 90); K.fra(G, 45, () => { G.aiuto = 1; }); K.fra(G, 70, () => { G.aiuto = 2; }); },
  controlla(G, K) { if (G.fase !== 'disegna' || !K.attesi(G).filter((x) => x !== G.lui).every((x) => G.giusti.includes(x)) || !G.giusti.length) return false; this.scaduto(G, K); return true; },
  avanti(G, K) { if (G.fase === 'disegna') this.scaduto(G, K); else if (G.fase === 'scegli') this.scaduto(G, K); else K.tardi(); },
  scaduto(G, K) {
    if (G.fase === 'scegli') return this.parti(G, G.tre[0], K);
    if (G.fase !== 'disegna') return;
    G.giusti.forEach((id, i) => K.fiches(G, id, Math.max(10, 30 - 5 * i))); K.fiches(G, G.lui, Math.min(50, G.giusti.length * 10));
    K.finisci(G, { parola: G.parola, lui: G.lui });
  },
  via(G, id, K) { G.giusti = G.giusti.filter((x) => x !== id); if (id === G.lui) K.annulla(G, `${K.nome(id)} stava disegnando e ha lasciato la sala.`); },
};

// ---------------------------------------------------------------- Il disegno a più mani
export const PEZZI = ['la testa', 'il busto', 'le gambe'];
export const mani = {
  prepara(G, b, K) { G.ord = K.mischia([...G.chi.keys()]); G.fogli = G.ord.map(() => [[], [], []]); G.parte = 0; G.fatti = new Set(); G.voti = new Map(); K.fase(G, 'disegna', 75, 4); },
  foglio: (G, id) => { const i = G.ord.indexOf(id); return i < 0 ? -1 : (i + G.parte) % G.ord.length; },
  vista(G, id) {
    return { pub: { parte: G.parte, pezzo: PEZZI[G.parte], fatti: [...G.fatti], fogli: G.fogli.length, votato: [...G.voti.keys()] },
      tu: { fatto: G.fatti.has(id), votato: G.voti.has(id), miei: G.fase === 'disegna' ? [] : G.fogli.map((_, f) => f) } };
  },
  // mentre si disegna arrivano solo gli ultimi segni del pezzo sopra, quelli che toccano il bordo; i fogli interi solo alla fine
  disegni(G, id) {
    if (G.fase !== 'disegna') return { fogli: G.fogli };
    const f = this.foglio(G, id); if (f < 0) return {};
    const guida = [];
    if (G.parte) for (const p of G.fogli[f][G.parte - 1]) { let q = null; for (let i = 2; i < p.length; i += 2) { if (p[i + 1] >= 910) { if (!q) guida.push(q = [p[0], p[1]]); q.push(p[i], p[i + 1] - 1000); } else q = null; } }
    return { guida: guida.map((q) => (q.length === 4 ? [...q, q[2], q[3]] : q)), mio: G.fogli[f][G.parte] };
  },
  mossa(G, id, b, K) {
    if ((b.fai === 'consegna' || b.fai === 'bozza') && G.fase === 'disegna') {
      const f = this.foglio(G, id); if (f < 0) return K.no();
      if (!Array.isArray(b.d) || b.d.length > 600) throw K.err(400, 'Disegno non valido');
      const d = b.d.map((p) => tratto(p)); if (d.some((p) => !p) || d.reduce((s, p) => s + p.length, 0) > 16000) throw K.err(400, 'Disegno troppo grande');
      if (G.fatti.has(id)) { if (b.fai === 'bozza') return 'zitto'; throw K.err(409, 'L’hai già consegnato'); }
      G.fogli[f][G.parte] = d; if (b.fai === 'bozza') return 'zitto'; G.fatti.add(id); return;
    }
    if (b.fai === 'voto' && G.fase === 'voto') { const f = b.f; if (!Number.isInteger(f) || !G.fogli[f]) throw K.err(400, 'Voto non valido'); if (G.voti.has(id)) throw K.err(409, 'Hai già votato'); G.voti.set(id, f); return; }
    K.no();
  },
  controlla(G, K) { if ((G.fase === 'disegna' && K.tutti(G, G.fatti)) || (G.fase === 'voto' && K.tutti(G, G.voti))) { this.scaduto(G, K); return true; } return false; },
  avanti(G, K) { if (G.fase === 'esito') K.tardi(); this.scaduto(G, K); },
  scaduto(G, K) {
    if (G.fase === 'disegna') { G.fatti = new Set(); if (G.parte < 2) { G.parte++; return K.fase(G, 'disegna', 75, 4); } return K.fase(G, 'voto'); }
    const n = pari(G.voti), top = Math.max(0, ...n.values()), primi = [...n].filter(([, x]) => x === top).map(([f]) => f), autori = G.fogli.map((_, f) => PEZZI.map((_, p) => G.ord[(f - p + G.ord.length * 3) % G.ord.length]));
    for (const f of primi) for (const id of new Set(autori[f])) K.fiches(G, id, 10);
    K.finisci(G, { primi, autori, conta: Object.fromEntries(n) });
  },
  via(G, id) { G.fatti.delete(id); G.voti.delete(id); },
};
