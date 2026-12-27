// Sala prova (26 dic): giocatori finti per provare i giochi da soli, e il collaudo automatico di tutti i giochi.
// Un giocatore finto riceve SOLO lo stato che riceverebbe il suo telefono (tavolo) e risponde con le stesse mosse, dagli stessi controlli.
import { DISEGNA } from './gioco-parole.mjs';

export const NOMI = ['Marta', 'Luca', 'Giulia', 'Teo', 'Irene', 'Sandro', 'Bea', 'Dario', 'Olga', 'Nino', 'Pia', 'Elia', 'Rosa', 'Ugo'];
const RISPOSTE = ['Dormire fino a tardi', 'Non lo dico neanche sotto tortura', 'La pizza fredda a colazione', 'Mia zia, senza dubbio', 'Un criceto con la patente', 'Parlare con le piante', 'Tutto, tranne i broccoli', 'Quella volta al mare', 'Ho perso le chiavi. Di nuovo.', 'Il campanello dei vicini', 'Una giacca gialla', 'Il lunedì mattina', 'Cantare in ascensore', 'Un piano perfetto, quasi'];

// un segno ondulato da (x,y) a (X,Y), numeri interi come quelli del dito
function segno(caso, col, spe, x, y, X, Y) { const p = [col, spe]; for (let i = 0; i <= 12; i++) p.push(Math.max(0, Math.min(1000, Math.round(x + (X - x) * i / 12 + caso(40) - 20))), Math.max(0, Math.min(1000, Math.round(y + (Y - y) * i / 12)))); return p; }
function tondo(caso, col, spe, x, y, r) { const p = [col, spe]; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; p.push(Math.round(x + Math.cos(a) * r + caso(12)), Math.round(y + Math.sin(a) * r + caso(12))); } return p; }
const PEZZO = [
  (k) => [tondo(k, k(8), 1, 500, 480, 230), tondo(k, 0, 1, 420, 430, 24), tondo(k, 0, 1, 580, 430, 24), segno(k, 1, 1, 410, 590, 590, 600), segno(k, 0, 1, 470, 710, 470, 1000), segno(k, 0, 1, 530, 710, 530, 1000)],
  (k) => { const c = k(8); return [segno(k, c, 1, 470, 0, 300, 220), segno(k, c, 1, 530, 0, 700, 220), segno(k, c, 1, 300, 220, 420, 1000), segno(k, c, 1, 700, 220, 580, 1000), segno(k, 0, 1, 300, 220, 120, 640), segno(k, 0, 1, 700, 220, 880, 640)]; },
  (k) => { const c = k(8); return [segno(k, c, 1, 420, 0, 360, 860), segno(k, c, 1, 580, 0, 640, 860), segno(k, 0, 2, 360, 870, 220, 890), segno(k, 0, 2, 640, 870, 780, 890)]; },
];

// La mossa di un giocatore finto, o null se non tocca a lui. G = tavolo visto da lui, mem = appunti suoi per questa fase (si azzera a ogni passo),
// caso(n) = intero a caso, voci = ordini dell'astronave detti a voce che riguardano i suoi comandi.
export function mossaFinta(G, io, mem, caso, voci = []) {
  const tu = G.tu, uno = (l) => l[caso(l.length)], altri = G.chi.filter((c) => c.id !== io && !c.via).map((c) => c.id), F = G.fase;
  if (!tu.gioca || F === 'esito') return null;
  if (G.tipo === 'impostore') {
    if (F === 'ruolo' && !tu.visto) return { fai: 'visto' };
    if (F === 'voto' && !tu.votato && altri.length) return { fai: 'voto', chi: uno(altri) };
    if (F === 'ultima' && tu.opz) return { fai: 'parola', parola: uno(tu.opz) };
  } else if (G.tipo === 'probabile') {
    if (F === 'voto' && !tu.votato) return { fai: 'voto', chi: uno([...altri, io]) };
  } else if (G.tipo === 'scritto') {
    if (F === 'scrivi' && !tu.fatto) return { fai: 'scrivi', t: uno(RISPOSTE) };
    if (F === 'chi' && !tu.votato) return { fai: 'voto', chi: uno(altri.length ? altri : [io]) };
  } else if (G.tipo === 'fronte') {
    if (F === 'pronto' && G.lui === io) return { fai: 'via' };
    if (F === 'gioco' && G.lui !== io) { // tocca uno solo, a turno; se era il posto di Nico e lui non tocca, dopo un po' ci pensa un altro
      const l = G.chi.filter((c) => c.id !== G.lui && c.on); if (mem.n !== G.n) { mem.n = G.n; mem.w = 0; }
      if (l.length && l[G.n % l.length].id !== io && ++mem.w < 4) return null; return { fai: caso(4) ? 'ok' : 'passa', n: G.n }; }
  } else if (G.tipo === 'disegna') {
    if (F === 'scegli' && tu.tre) return { fai: 'scegli', i: caso(tu.tre.length) };
    if (F === 'disegna' && tu.lui) { mem.k = (mem.k || 0) + 1; if (mem.k > 14) return null; if (mem.k === 6) return { fai: 'annulla' };
      return { fai: 'tratto', k: mem.k, p: caso(2) ? tondo(caso, caso(8), caso(2), 150 + caso(700), 150 + caso(700), 40 + caso(100)) : segno(caso, caso(8), caso(2), caso(1000), caso(1000), caso(1000), caso(1000)) }; }
    if (F === 'disegna' && !tu.giusto && G.lettere) { // prova le parole che stanno nei trattini che vede
      mem.dette ||= new Set(); const re = new RegExp('^' + Array.from(G.lettere).map((c) => (c === '_' ? '[\\p{L}\\p{N}]' : c.replace(/[^\p{L}\p{N} ]/gu, '.'))).join('') + '$', 'u');
      const l = DISEGNA.filter((w) => re.test(w) && !mem.dette.has(w)); if (!l.length) return null; const t = uno(l); mem.dette.add(t); return { fai: 'tenta', t }; }
  } else if (G.tipo === 'mani') {
    if (F === 'disegna' && !tu.fatto) return { fai: 'consegna', d: PEZZO[G.parte](caso) };
    if (F === 'voto' && !tu.votato) return { fai: 'voto', f: caso(G.fogli) };
  } else if (G.tipo === 'borsa') {
    if (F !== 'mercato' || (mem.k = (mem.k || 0) + 1) > 4) return null;
    const ho = tu.q.map((q, i) => [q, i]).filter(([q]) => q), su = tu.spia ? (tu.vera ? G.voce.su : !G.voce.su) : G.voce.su;
    if (ho.length && (G.ansia >= 2 || !caso(4))) return { fai: 'ordine', t: uno(ho)[1], q: G.ansia >= 2 ? -99 : -1 };
    const t = su ? G.voce.t : caso(4); if (G.ansia < 3 && tu.soldi >= G.prezzi[t]) return { fai: 'ordine', t, q: uno([1, 5]) };
  } else if (G.tipo === 'astronave') {
    if (F !== 'gioco') return null; mem.fatti ||= new Set(); const v = voci.find((x) => !mem.fatti.has(x.n)); if (!v) return null; mem.fatti.add(v.n);
    return { fai: 'comando', c: v.c, v: v.v };
  } else if (G.tipo === 'lupus') {
    if (F === 'ruolo' && !tu.visto) return { fai: 'visto' };
    if (F === 'notte' && tu.esito && !tu.fatto) return { fai: 'visto' }; // veggente e medium: letto il responso
    if (F === 'notte' && tu.sveglio && tu.mia && tu.puo && tu.prede) { // il branco non è d'accordo: chi viene dopo si adegua al primo
      const p = [[io, tu.mia], ...tu.prede].sort((a, b) => (a[0] < b[0] ? -1 : 1))[0][1]; return p !== tu.mia ? { fai: 'scelta', chi: p } : null; }
    if ((F === 'notte' || F === 'voto') && tu.puo && !tu.fatto) {
      if (F === 'notte' && tu.prede && tu.prede.length && caso(3)) return { fai: 'scelta', chi: tu.prede[0][1] };
      const noti = (tu.note || []).filter((n) => / è un lupo$/.test(n)).map((n) => n.replace(/ è un lupo$/, '')), lupo = G.chi.find((c) => noti.includes(c.nome) && tu.puo.includes(c.id));
      if (F === 'voto' && lupo) return { fai: 'scelta', chi: lupo.id };
      if (F === 'voto' && (!tu.puo.length || !caso(9))) return { fai: 'scelta', chi: '' };
      return tu.puo.length ? { fai: 'scelta', chi: uno(tu.puo) } : null;
    }
  }
  return null;
}
// dopo quanto tocca lo schermo, in millisecondi (v = veloci)
export function attesaFinta(tipo, v, caso) { const [a, b] = tipo === 'astronave' ? [1200, 2600] : tipo === 'borsa' ? [1200, 3000] : tipo === 'disegna' ? [1500, 5500] : tipo === 'fronte' ? [2500, 5000] : [1800, 6500]; return Math.round((a + caso(b - a)) * (v ? .22 : 1)); }

// ---------------------------------------------------------------- collaudo: partite intere con un orologio finto, senza aspettare
function orologio() {
  let t = Date.now(), n = 0; const c = new Map();
  const metti = (fn, ms, ogni) => { const id = ++n; c.set(id, { t: t + ms, fn, ogni }); return { id, unref() {} }; };
  return { ora: () => t, dopo: (fn, ms) => metti(fn, ms || 0, 0), ogni: (fn, ms) => metti(fn, ms, ms), via: (h) => { if (h) c.delete(h.id); },
    passo() { let k = 0, m = Infinity; for (const [id, x] of c) if (x.t < m) { m = x.t; k = id; } if (!k) return false; const x = c.get(k); t = Math.max(t, x.t); if (x.ogni) x.t = t + x.ogni; else c.delete(k); x.fn(); return true; } };
}
const CASI = { normale: 'tutti giocano', fermi: 'nessuno tocca niente', rete: 'un telefono perde la rete', esce: 'qualcuno esce a metà' };
const LIMITE = 90 * 60e3; // una partita che dopo un'ora e mezza (finta) non è finita è bloccata
const BRUTTE = [null, {}, { fai: 'voto', chi: 'nessuno' }, { fai: 'voto', f: 999 }, { fai: 'scelta', chi: 7 }, { fai: 'ordine', t: 9, q: 1.5 }, { fai: 'comando', c: -1 }, { fai: 'consegna', d: 'x' }, { fai: 'tratto', p: [1, 2], k: 'a' }, { fai: 'parola', parola: {} }, { fai: 'avanti' }, { fai: '__proto__' }];

function partita(crea, gioco, n, come, caso, giochi) {
  const T = orologio(), guai = new Set(), broadcast = () => {}; let righe = [];
  const E = crea({ tempo: T, muta: true, sec: {}, broadcast, log: (...a) => righe.push(a.join(' ')) });
  E.apri({ nome: 'Nico', fuori: false, prova: { bot: n - 1, auto: true, fermi: come === 'fermi', caso: (x) => caso(x) } });
  const S = E._sala(), ids = () => [...S.gg.values()], host = S.gg.get('host'), inizio = T.ora();
  const fatto = (x) => guai.add(x), prova = (fn, cosa) => { try { fn(); } catch (e) { if (!Number.isInteger(e.code)) fatto(`${cosa}: ${e.message}`); else return e; } };
  const prima = () => new Map([...S.punti].map(([id, x]) => [id, x.p]));
  let p0 = prima(), passo = -1, disturbo = inizio + 3000 + caso(40000), mandato = false;
  const partiti = prova(() => E.mossa({ fai: 'avvia', gioco, cat: '', mie: [] }), 'avvio'); if (partiti) return [`non parte in ${n}: ${partiti.message}`];
  const guarda = () => { // a ogni fase: segreti, stato leggibile, mosse sbagliate respinte senza errori interni
    const G = S.gioco; if (!G || G.passo === passo) return; passo = G.passo;
    const viste = ids().filter((g) => G.chi.has(g.id)).map((g) => ({ g, t: E._tavolo(g) }));
    for (const { g, t } of viste) {
      const { tu, ...pub } = t, j = JSON.stringify(pub), tutto = JSON.stringify(t);
      if (G.fase === 'esito') continue;
      if (gioco === 'impostore' && (j.includes(`"${G.parola}"`) && G.fase !== 'ultima' || G.imp.includes(g.id) && G.fase !== 'ultima' && tutto.includes(`"${G.parola}"`))) fatto('la parola segreta arriva a chi non deve saperla');
      if (gioco === 'disegna' && G.parola && JSON.stringify({ ...pub, detti: 0 }).includes(`"${G.parola}"`)) fatto('la parola da disegnare si vede sui telefoni di tutti');
      if (gioco === 'scritto' && G.fase === 'chi' && pub.svela) fatto('si vede in anticipo chi ha scritto');
      if (gioco === 'lupus' && /"(Lupo|Veggente|Guardia)"/.test(JSON.stringify({ ...pub, elenco: 0, chi: 0 }))) fatto('i ruoli si vedono sui telefoni di tutti');
      if (gioco === 'lupus' && G.fase === 'notte') { // si accende solo il telefono di chi è chiamato, e nessuno vede le scelte degli altri
        const suo = G.turno.m === 'apri' && G.vivi.has(g.id) && G.ruolo.get(g.id) === G.turno.k; if (!!tu.sveglio !== suo) fatto('si sveglia la persona sbagliata');
        if (!suo && (tu.puo || tu.prede || tu.esito)) fatto('chi dorme vede qualcosa della notte'); if ('fatti' in pub || 'prede' in pub) fatto('si vede chi si muove di notte'); }
      if (gioco === 'borsa' && 'vera' in pub.voce) fatto('tutti vedono se la voce è vera');
    }
    const ospite = ids().find((g) => !g.host);
    if (ospite && come === 'normale') for (const b of BRUTTE) { prova(() => E._mossa(ospite, b && { ...b, passo: G.passo }), 'mossa sbagliata ' + JSON.stringify(b)); if (S.gioco !== G || G.passo !== passo) { fatto('una mossa sbagliata ha cambiato la partita'); break; } }
  };
  const gira = (fine) => {
    const da = T.ora(); let giri = 0;
    while (S.gioco && S.gioco.fase !== 'esito') {
      guarda();
      if (come === 'fermi' && S.gioco.notte > 3) return false; // Lupus con tutti fermi: notti e giorni si susseguono da soli, va bene così
      if (T.ora() - da > LIMITE || ++giri > 200000) { fatto(`si blocca in «${S.gioco.fase}»`); return false; }
      if (fine && !mandato && T.ora() > disturbo) { const l = ids().filter((g) => !g.host), b = l[caso(l.length)]; mandato = true;
        if (come === 'esce') { E.manda(b.id); if (n > 6 && l.length > 1) { const c = ids().find((g) => !g.host); T.dopo(() => E.manda(c.id), 9000); } }
        if (come === 'rete') { E.prova({ rete: b.id }); T.dopo(() => { if (ids().includes(b)) E.prova({ rete: b.id }); }, 60000); } continue; }
      try { T.passo(); } catch (e) { fatto('errore: ' + e.message); return false; }
    }
    return true;
  };
  if (gira(true)) {
    const G = S.gioco;
    if (G) {
      const e = G.esito || {}, giu = e.giu || {}; guarda();
      for (const [id, x] of S.punti) if (ids().some((g) => g.id === id) && x.p - (p0.get(id) || 0) !== (giu[id] || 0)) fatto('le fiches non tornano');
      if (Object.values(giu).some((v) => !Number.isInteger(v) || v < 0)) fatto('fiches non valide');
      const def = giochi.find((g) => g.id === gioco), d = ids().filter((g) => g.host || g.on).length;
      if (come === 'normale') { // un secondo round e poi la sala
        if (d >= def.min) { p0 = prima(); const no = prova(() => E.mossa({ fai: 'avvia', passo: G.passo }), 'secondo round'); if (!S.gioco || S.gioco === G) fatto('il secondo round non parte' + (no ? ': ' + no.message : '')); else gira(false); }
        if (S.gioco) prova(() => E.mossa({ fai: 'sala', passo: S.gioco.passo }), 'ritorno in sala'); if (S.gioco) fatto('non si torna in sala');
      }
    } else if (come !== 'esce' && !righe.some((r) => r.startsWith('⚠'))) fatto('la partita è sparita');
  }
  for (const r of righe) if (r.startsWith('⚠')) fatto(r.slice(2));
  for (const r of S.prova.guai) fatto(r);
  E.chiudi(); return [...guai];
}

// tutte le combinazioni: ogni gioco, con pochi, giusti e tanti, nei quattro casi. Cede il passo a ogni partita: Capri intanto risponde.
export function collaudo(crea, giochi, caso, log = () => {}) {
  const R = { on: false, fatte: 0, tot: 0, inizio: 0, fine: 0, giochi: [] };
  async function via() {
    if (R.on) return; const lista = [];
    R.giochi = giochi.filter((g) => g.ok).map((g) => { const nn = [...new Set([g.min, g.min + 1, Math.round((g.da + g.a) / 2), g.a, g.max])].filter((n) => n <= g.max).sort((a, b) => a - b); const x = { id: g.id, nome: g.nome, prove: 0, bene: 0, tot: 0, quanti: nn, guai: [] };
      for (const n of nn) for (const c in CASI) { lista.push([x, n, c]); x.tot++; } return x; });
    Object.assign(R, { on: true, fatte: 0, tot: lista.length, inizio: Date.now(), fine: 0 });
    for (const [x, n, c] of lista) {
      await new Promise((ok) => setTimeout(ok, 4));
      let g; try { g = partita(crea, x.id, n, c, caso, giochi); } catch (e) { g = ['errore: ' + e.message]; }
      x.prove++; R.fatte++; if (!g.length) x.bene++; for (const m of g) if (x.guai.length < 12) x.guai.push(`In ${n}, ${CASI[c]}: ${m}`);
    }
    R.on = false; R.fine = Date.now(); log(`🎲 Collaudo giochi: ${R.giochi.reduce((s, x) => s + x.bene, 0)} partite a posto su ${R.tot}`);
  }
  return { via, stato: () => R };
}
