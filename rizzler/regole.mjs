// THE RIZZLER: regole pure (niente file, niente rete). I punti non si salvano mai: si ricavano ogni volta dai tentativi,
// così se Nico accetta dopo una risposta che era giusta la classifica si sistema da sola.
export const PUNTI = [100, 80, 65], ALTRI = 50, ERRORE = 5, MINIMO = 10, BONUS = [20, 10], BANCO = 100, BLOCCO = 60e3;

const F = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
// giorno e minuti di Roma, qualunque sia il fuso del tablet
export function roma(t) { const p = {}; for (const x of F.formatToParts(t)) p[x.type] = x.value; return { g: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute, s: +p.second }; }
export const piu = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const lunedi = (g) => piu(g, -((new Date(g + 'T12:00:00Z').getUTCDay() + 6) % 7));

// «L'Ombra!» = «ombra»: via accenti, maiuscole, punteggiatura e articolo iniziale
export function semplice(t) {
  const s = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return s.replace(/^(?:e|sono) (?=.)/, '').replace(/^(?:il|lo|la|i|gli|le|l|un|uno|una) (?=.)/, '');
}
function distanzaUno(a, b) { // una lettera sbagliata, in più, in meno, o due vicine scambiate
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export function giusta(risposte, t) {
  const x = semplice(t); if (!x) return false;
  return risposte.some((r) => semplice(r) === x);
}
// a una lettera dalla risposta («specchoi»): non è giusta (potrebbe essere «secchio»), ma non costa niente e si può correggere
export function quasi(risposte, t) { const x = semplice(t); return !giusta(risposte, t) && risposte.some((r) => { const y = semplice(r); return y.length >= 6 && !/\d/.test(x + y) && distanzaUno(x, y); }); }
// indizi a un quarto e a due terzi del tempo, alla mezz'ora: con le 13 escono alle 16 e alle 20
export const oreIndizi = (ora) => { const r = 1440 - ora * 60; return [.27, .64].map((k) => ora * 60 + Math.max(30, Math.round(r * k / 30) * 30)); };
export function fase(r, q) { if (q.g > r.giorno) return 'chiuso'; return q.g === r.giorno && q.m >= r.ora * 60 ? 'aperto' : 'futuro'; }

// chi ha risolto, in ordine, con i punti; errori = quanti per ognuno (anche di chi non ce l'ha fatta)
const FATTI = new WeakMap(); // il conto di un indovinello si rifà solo se cambiano tentativi o risposte: anni di partite restano leggeri anche sul tablet
export function esito(r) {
  const k = r.tent.length + '|' + (r.tent.length ? r.tent[r.tent.length - 1].at + r.tent[0].p : '') + '|' + r.risposte.join('\n'), c = FATTI.get(r); if (c && c.k === k) return c.e;
  const e = conta(r); FATTI.set(r, { k, e }); return e;
}
function conta(r) {
  const errori = {}, ok = new Map(), ore = oreIndizi(r.ora);
  for (const x of [...r.tent].sort((a, b) => a.at - b.at)) { if (ok.has(x.p)) continue; if (giusta(r.risposte, x.t)) ok.set(x.p, x.at); else errori[x.p] = (errori[x.p] || 0) + 1; }
  const chi = [...ok].map(([p, at], i) => {
    const m = roma(at).m; let b = 0; r.indizi.forEach((h, k) => { if (h && m < ore[k]) b += BONUS[k]; });
    return { p, at, posto: i + 1, bonus: b, errori: errori[p] || 0, punti: Math.max(MINIMO, (PUNTI[i] ?? ALTRI) + b - ERRORE * (errori[p] || 0)) };
  });
  return { chi, errori };
}
// classifica fra due giorni compresi; banco = i punti di The Rizzler per gli indovinelli che nessuno ha risolto
export function classifica(ind, gioc, q, da = '', a = '9') {
  const P = new Map(gioc.map((g) => [g.id, { id: g.id, punti: 0, risolti: 0, primi: 0, errori: 0 }])); let banco = 0;
  for (const r of ind) {
    if (r.giorno < da || r.giorno > a) continue; const f = fase(r, q); if (f === 'futuro') continue; const e = esito(r);
    for (const c of e.chi) { const x = P.get(c.p); if (x) { x.punti += c.punti; x.risolti++; if (c.posto === 1) x.primi++; } }
    for (const id in e.errori) { const x = P.get(id); if (x) x.errori += e.errori[id]; }
    if (f === 'chiuso' && !e.chi.length && gioc.length) banco += BANCO;
  }
  return { righe: [...P.values()].sort((x, y) => y.punti - x.punti || y.primi - x.primi || x.errori - y.errori), banco };
}
// indovinelli di fila risolti (quello ancora aperto conta solo se già fatto)
export function serie(ind, id, q) { let n = 0; for (const r of [...ind].sort((a, b) => (a.giorno < b.giorno ? 1 : -1))) { const f = fase(r, q); if (f === 'futuro') continue; if (esito(r).chi.some((c) => c.p === id)) n++; else if (f === 'chiuso') break; } return n; }
