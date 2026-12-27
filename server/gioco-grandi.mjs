// I tre giochi grandi: Borsa impazzita, Astronave nel panico, Lupus. Stessi pezzi degli altri (vedi gioco-base.mjs).
const caso = (K, a, b) => a + K.caso(b - a + 1); // intero fra a e b, compresi

// ---------------------------------------------------------------- Borsa impazzita
export const TITOLI = ['Nonna Spaziale', 'Cactus Online', 'Pizza Atomica', 'Ombrelli Riuniti'];
const NOTIZIE = [
  [['Una nonna atterra su Marte con le lasagne', 'Il pilota è la nipote, e ha la patente'], ['Le lasagne congelano in orbita', 'La nonna vuole tornare a casa']],
  [['I cactus rilassano: lo dice un cactus', 'Tutti vogliono un cactus da abbraccio'], ['Consegnati mille cactus nel posto sbagliato', 'Un cliente ha abbracciato il cactus']],
  [['La pizza atomica cuoce in un secondo', 'Il re di un piccolo regno ne ordina diecimila'], ['La pizza atomica brilla al buio', 'Trovato ananas nella ricetta segreta']],
  [['Previste sei settimane di pioggia', 'L’ombrello con le gambe ti segue da solo'], ['Sole fino a marzo', 'Gli ombrelli con le gambe sono scappati']],
];
const CASSA = 1000, GIORNO = 15;
export const borsa = {
  svelte: ['ordine'],
  prepara(G, b, K) {
    G.prezzi = TITOLI.map(() => caso(K, 80, 120)); G.storia = G.prezzi.map((p) => [p]); G.conti = new Map([...G.chi.keys()].map((id) => [id, { s: CASSA, q: [0, 0, 0, 0] }]));
    G.giorno = 0; G.ultimo = caso(K, 7, 11); G.spinta = [0, 0, 0, 0]; G.mosse = TITOLI.map(() => 0); this.apre(G, K);
  },
  apre(G, K) {
    G.giorno++; const t = K.caso(4), su = K.caso(2) === 0; G.voce = { t, su, x: NOTIZIE[t][su ? 0 : 1][K.caso(2)], vera: K.caso(100) < 65 };
    G.spia = K.turno('spia', K.vivi(G)); // a turno, uno solo sa se la voce è vera
    const d = G.ultimo - G.giorno; G.ansia = Math.max(0, Math.min(3, (d <= 1 ? 3 : d <= 3 ? 2 : d <= 5 ? 1 : 0) + (K.caso(4) === 0 ? caso(K, -1, 1) : 0))); // ogni tanto si sbaglia
    K.fase(G, 'mercato', GIORNO);
  },
  vale: (G, c) => c.s + c.q.reduce((s, n, i) => s + n * G.prezzi[i], 0),
  vista(G, id) {
    const c = G.conti.get(id), fine = G.fase === 'esito';
    return { pub: { titoli: TITOLI, prezzi: G.prezzi, storia: G.storia, mosse: G.mosse, giorno: G.giorno, voce: { t: G.voce.t, su: G.voce.su, x: G.voce.x }, ansia: G.ansia, ricchi: [...G.conti].filter(([k]) => G.chi.has(k)).map(([k, x]) => [k, this.vale(G, x)]).sort((a, b) => b[1] - a[1]) },
      tu: { soldi: c ? c.s : 0, q: c ? c.q : [0, 0, 0, 0], vale: c ? this.vale(G, c) : 0, ...(id === G.spia && !fine ? { spia: true, vera: G.voce.vera } : {}) } };
  },
  mossa(G, id, b, K) {
    if (b.fai !== 'ordine' || G.fase !== 'mercato') return K.no();
    const c = G.conti.get(id), t = b.t; let q = b.q; if (!c || !Number.isInteger(t) || !TITOLI[t] || !Number.isInteger(q) || !q || Math.abs(q) > 99) throw K.err(400, 'Ordine non valido');
    const p = G.prezzi[t]; q = q > 0 ? Math.min(q, Math.floor(c.s / p)) : Math.max(q, -c.q[t]);
    if (!q) throw K.err(409, b.q > 0 ? 'Non hai abbastanza monete' : 'Non ne hai da vendere');
    c.s -= q * p; c.q[t] += q; G.spinta[t] += q;
  },
  controlla: () => false,
  avanti(G, K) { if (G.fase !== 'mercato') K.tardi(); this.scaduto(G, K); },
  scaduto(G, K) {
    const crollo = G.giorno >= G.ultimo, n = Math.max(1, G.chi.size);
    G.prezzi = G.prezzi.map((p, i) => {
      let k = crollo ? caso(K, 8, 25) / 100 : 1 + caso(K, -5, 12) / 100 + Math.max(-0.2, Math.min(0.2, G.spinta[i] / (n * 12)));
      if (!crollo && G.voce.t === i) k += (G.voce.su === G.voce.vera ? 1 : -1) * caso(K, 18, 38) / 100;
      const x = Math.max(5, Math.min(999, Math.round(p * k))); G.mosse[i] = Math.round((x / p - 1) * 100); return x;
    });
    G.prezzi.forEach((p, i) => G.storia[i].push(p)); G.spinta = [0, 0, 0, 0];
    if (!crollo) return this.apre(G, K);
    const r = [...G.conti].filter(([k]) => G.chi.has(k)).map(([k, x]) => [k, this.vale(G, x)]).sort((a, b) => b[1] - a[1]);
    r.forEach(([k, v]) => { const pos = r.filter((x) => x[1] > v).length; if (v > CASSA) K.fiches(G, k, [40, 25, 15][pos] || 10); }); // chi non ha mai comprato resta a 1000: niente fiches
    K.finisci(G, { ricchi: r });
  },
  via(G, id) { G.conti.delete(id); },
};

// ---------------------------------------------------------------- Astronave nel panico
const COSE = 'Frullatore,Tostapane,Ombrello,Criceto,Rubinetto,Ventaglio,Lampadario,Citofono,Annaffiatoio,Cannone,Portellone,Termosifone,Campanello,Gommone,Asciugacapelli,Clacson,Tombino,Carillon,Cavatappi,Imbuto,Materasso,Pistone,Radar,Semaforo'.split(',');
const COME = 'quantico,di scorta,lunare,a pedali,segreto,del nonno,turbo,gravitazionale,all’aglio,sospetto,tascabile,nucleare,bagnato,gassoso,di velluto,elettrico,invisibile,antipanico,stellare,rumoroso'.split(',');
export const LIVELLI = 8;
export const astronave = {
  svelte: ['comando'],
  prepara(G, b, K) { G.liv = 0; G.scafo = 100; G.persi = 0; G.fatti = 0; G.ordini = new Map(); G.com = []; this.sale(G, K); },
  sale(G, K) {
    G.liv++; G.fatti = 0; const ids = K.vivi(G); G.serve = 4 + ids.length * 2 + G.liv; G.secondi = Math.max(8, 19 - G.liv * 1.5 - (ids.length > 4 ? 0 : 1));
    const c = K.mischia(COSE), d = K.mischia(COME); let n = 0; G.com = [];
    for (const id of ids) for (const tipo of K.mischia(['leva', 'inter', 'tasto', G.liv > 2 ? 'leva' : 'inter'])) { G.com.push({ c: n, di: id, tipo, nome: `${c[n % c.length]} ${d[(n * 7 + Math.floor(n / c.length)) % d.length]}`, v: tipo === 'leva' ? K.caso(5) : tipo === 'inter' ? K.caso(2) : 0 }); n++; }
    G.ordini = new Map(); K.fase(G, 'pronti', 5);
  },
  ordine(G, id, K) { // un comando di chi è collegato, quasi sempre di un altro, che non sia già chiesto
    const usati = new Set([...G.ordini.values()].map((o) => o.c)), su = new Set(K.attesi(G)), liberi = G.com.filter((x) => su.has(x.di) && !usati.has(x.c)), altri = liberi.filter((x) => x.di !== id);
    const l = altri.length && K.caso(10) < 8 ? altri : liberi; if (!l.length) { G.ordini.delete(id); return; }
    const x = l[K.caso(l.length)]; let v = 1; if (x.tipo === 'leva') { v = K.caso(4); if (v >= x.v) v++; } else if (x.tipo === 'inter') v = x.v ? 0 : 1;
    const sec = G.secondi + K.caso(3); G.ordini.set(id, { n: ++G.nord, c: x.c, v, fino: K.ora() + sec * 1000, tot: sec * 1000, t: x.tipo === 'leva' ? `${x.nome}: a ${v}` : x.tipo === 'inter' ? `${v ? 'Accendi' : 'Spegni'}: ${x.nome}` : `Premi: ${x.nome}` });
  },
  vista(G, id, K) {
    const o = G.ordini.get(id);
    return { pub: { liv: G.liv, scafo: G.scafo, fatti: G.fatti, serve: G.serve, persi: G.persi }, tu: { com: G.com.filter((x) => x.di === id).map(({ c, tipo, nome, v }) => ({ c, tipo, nome, v })), ...(o && G.fase === 'gioco' ? { ord: { n: o.n, t: o.t, resta: Math.max(0, o.fino - K.ora()), tot: o.tot } } : {}) } };
  },
  mossa(G, id, b, K) {
    if (b.fai !== 'comando' || G.fase !== 'gioco') return K.no();
    const x = G.com[b.c]; if (!x || x.di !== id) throw K.err(400, 'Comando non valido');
    if (x.tipo === 'leva') { if (!Number.isInteger(b.v) || b.v < 0 || b.v > 4) throw K.err(400, 'Comando non valido'); x.v = b.v; } else if (x.tipo === 'inter') x.v = x.v ? 0 : 1;
    for (const [k, o] of G.ordini) if (o.c === x.c && (x.tipo === 'tasto' || o.v === x.v)) { G.fatti++; if (G.fatti >= G.serve) return this.salto(G, K); this.ordine(G, k, K); break; }
  },
  salto(G, K) { for (const id of K.vivi(G)) K.fiches(G, id, 10); if (G.liv >= LIVELLI) return K.finisci(G, { vinto: true, liv: G.liv }); G.scafo = Math.min(100, G.scafo + 25); this.sale(G, K); },
  controlla: () => false,
  avanti(G, K) { if (G.fase !== 'pronti') K.tardi(); this.scaduto(G, K); },
  scaduto(G, K) {
    if (G.fase !== 'pronti') return; G.nord = G.nord || 0; K.fase(G, 'gioco');
    for (const id of K.attesi(G)) this.ordine(G, id, K);
    K.ogni(G, 300, () => { let c = false; const t = K.ora();
      for (const id of K.attesi(G)) if (!G.ordini.has(id)) { this.ordine(G, id, K); c = c || G.ordini.has(id); }
      for (const [id, o] of [...G.ordini]) { if (!K.attesi(G).includes(id)) { G.ordini.delete(id); c = true; continue; }
        if (o.fino > t) continue; c = true; G.persi++; G.scafo = Math.max(0, G.scafo - (K.vivi(G).length > 4 ? 8 : 12)); if (!G.scafo) { K.finisci(G, { vinto: false, liv: G.liv - 1 }); return true; } this.ordine(G, id, K); }
      return c; });
  },
  via(G, id, K) { G.com.forEach((x) => { if (x.di === id) x.di = ''; }); G.ordini.delete(id); for (const [k, o] of [...G.ordini]) if (!G.com[o.c].di) this.ordine(G, k, K); },
};

// ---------------------------------------------------------------- Lupus
const RUOLI = {
  lupo: ['Lupo', 'Quando la voce ti chiama, scegli con il branco chi sbranare. Di giorno fai finta di niente.'],
  veggente: ['Veggente', 'Ogni notte scopri se una persona è un lupo.'],
  guardia: ['Guardia', 'Ogni notte proteggi una persona dai lupi, mai la stessa due volte di fila.'],
  medium: ['Medium', 'Ogni notte, dalla seconda, scopri se il condannato era un lupo.'],
  giullare: ['Giullare', 'Vinci da solo se ti fai condannare dal villaggio.'],
  villico: ['Villico', 'Di notte dormi a occhi chiusi. Di giorno trova i lupi e falli condannare.'],
};
// La notte (27 dic): una voce chiama i ruoli uno alla volta. Chi è chiamato apre gli occhi, decide e conferma sul telefono, poi li richiude.
// Si chiamano sempre tutti i ruoli della partita, anche se chi l'aveva è già fuori: altrimenti la voce svelerebbe chi è morto. Per lo stesso motivo ogni turno dura almeno MINIMO.
const TURNI = {
  lupo: { sec: 75, uno: ['Lupo, apri gli occhi. Scegli chi sbranare e conferma sul telefono.', 'Lupo, chiudi gli occhi.'], piu: ['Lupi, aprite gli occhi. Decidete in silenzio chi sbranare, poi confermate tutti sul telefono.', 'Lupi, chiudete gli occhi.'] },
  guardia: { sec: 45, uno: ['Guardia, apri gli occhi. Scegli chi proteggere stanotte e conferma sul telefono.', 'Guardia, chiudi gli occhi.'] },
  veggente: { sec: 45, uno: ['Veggente, apri gli occhi. Scegli di chi vuoi scoprire la natura e guarda il telefono.', 'Veggente, chiudi gli occhi.'] },
  medium: { sec: 30, uno: ['Medium, apri gli occhi. Sul telefono scopri chi era il condannato.', 'Medium, chiudi gli occhi.'] },
};
const MINIMO = 9, CADE = 11, RICHIUDE = 5; // secondi
export function ruoli(n) { // cambiano con quanti siete
  const r = ['veggente', 'guardia']; for (let i = 0; i < (n <= 6 ? 1 : n <= 9 ? 2 : 3); i++) r.push('lupo'); if (n >= 8) r.push('medium'); if (n >= 9) r.push('giullare');
  while (r.length < n) r.push('villico'); return r;
}
export const lupus = {
  resta: 3, // si comincia in 6, ma se qualcuno esce si continua
  prepara(G, b, K) {
    const ids = [...G.chi.keys()], r = K.mischia(ruoli(ids.length)); G.ruolo = new Map(ids.map((id, i) => [id, r[i]])); G.vivi = new Set(ids); G.visti = new Set(); G.scelte = new Map(); G.note = new Map(ids.map((id) => [id, []])); G.ok = new Set(); G.turno = null; G.coda = []; G.condannato = '';
    G.notte = 0; G.ultima = ''; G.morti = []; G.svela = !r.includes('medium'); G.cosa = null; // ordine fisso: quello di assegnazione direbbe a tutti il ruolo di chi ha aperto la sala
    G.elenco = Object.keys(RUOLI).filter((k) => r.includes(k)).map((k) => [RUOLI[k][0], r.filter((x) => x === k).length]); K.fase(G, 'ruolo');
  },
  vista(G, id, K) {
    const io = G.ruolo.get(id), vivo = G.vivi.has(id), pub = { vivi: [...G.vivi], morti: G.morti, notte: G.notte, cosa: G.cosa, elenco: G.elenco, visti: G.visti.size, turno: G.fase === 'notte' ? G.turno : null, dice: this.dice(G, K), votato: G.fase === 'voto' ? [...G.scelte.keys()] : [] };
    const tu = { vivo }; if (!io) return { pub, tu };
    Object.assign(tu, { ruolo: RUOLI[io][0], tipo: io, spiega: RUOLI[io][1], visto: G.visti.has(id), fatto: G.scelte.has(id), note: G.note.get(id) });
    if (io === 'lupo') { tu.branco = [...G.ruolo].filter(([k, x]) => x === 'lupo' && k !== id).map(([k]) => k); if (this.tocca(G, id)) tu.prede = tu.branco.filter((k) => G.scelte.has(k)).map((k) => [k, G.scelte.get(k)]); }
    if (this.tocca(G, id)) { // solo il telefono di chi è stato chiamato si accende
      tu.sveglio = true; tu.fatto = this.pronto(G, id); tu.mia = G.scelte.get(id) || '';
      if (io === 'medium') tu.esito = G.condannato ? { id: G.condannato, lupo: G.ruolo.get(G.condannato) === 'lupo' } : { id: '' };
      else if (io === 'veggente' && tu.mia) tu.esito = { id: tu.mia, lupo: G.ruolo.get(tu.mia) === 'lupo' };
      else tu.puo = this.puo(G, id);
    }
    if (vivo && G.fase === 'voto') tu.puo = [...G.vivi].filter((x) => x !== id);
    return { pub, tu };
  },
  tocca: (G, id) => G.fase === 'notte' && !!G.turno && G.turno.m === 'apri' && G.vivi.has(id) && G.ruolo.get(id) === G.turno.k,
  // ha finito? I lupi solo quando il branco collegato vuole la stessa preda; veggente e medium quando hanno letto la risposta
  pronto(G, id) { const k = G.turno.k; return k === 'veggente' || k === 'medium' ? G.ok.has(id) : G.scelte.has(id); },
  dice(G, K) { // ciò che la voce legge a tutti: solo cose che sanno tutti
    const c = G.cosa, n = (id) => K.nome(id), alba = () => (c && c.tipo === 'alba' ? (c.morto ? `Si fa giorno. Aprite tutti gli occhi. Stanotte i lupi hanno sbranato ${n(c.morto)}.` : 'Si fa giorno. Aprite tutti gli occhi. Stanotte non è morto nessuno.') : '');
    const voto = () => (c && c.tipo === 'voto' ? (c.morto ? `Il villaggio ha condannato ${n(c.morto)}.${c.lupo === undefined ? '' : c.lupo ? ' Era un lupo.' : ' Non era un lupo.'}` : 'Nessuno è stato condannato.') : '');
    if (G.fase === 'ruolo') return 'Guardate in segreto la vostra carta, poi confermate.';
    if (G.fase === 'notte') { const t = G.turno, d = TURNI[t.k], f = d && (d.piu && t.piu ? d.piu : d.uno); return t.m === 'sonno' ? 'Cala la notte. Telefono in mano, schermo verso di voi. Chiudete tutti gli occhi.' : f[t.m === 'apri' ? 0 : 1]; }
    if (G.fase === 'giorno') return alba() + (c && c.morto ? ` ${n(c.morto)}, da adesso puoi guardare tutto, ma non dire niente.` : '') + ' Chi è il lupo? Parlatene.'; if (G.fase === 'voto') return 'Basta parlare, si vota. Scegliete sul telefono, senza dirlo.'; if (G.fase === 'verdetto') return voto();
    if (G.fase === 'esito' && G.esito.chi) return `${alba() || voto()} ${{ villaggio: 'Vince il villaggio!', lupi: 'Vincono i lupi!', giullare: 'Vince il giullare!' }[G.esito.chi]}`.trim();
    return '';
  },
  puo(G, id) { const io = G.ruolo.get(id); return [...G.vivi].filter((x) => (io === 'guardia' ? x !== G.ultima : x !== id) && !(io === 'lupo' && G.ruolo.get(x) === 'lupo')); },
  mossa(G, id, b, K) {
    if (b.fai === 'visto' && G.fase === 'ruolo') { G.visti.add(id); return; }
    const notte = G.fase === 'notte', io = G.ruolo.get(id);
    if (b.fai === 'visto' && notte && this.tocca(G, id) && (io === 'medium' || (io === 'veggente' && G.scelte.has(id)))) { G.ok.add(id); return; }
    if (b.fai !== 'scelta' || !['notte', 'voto'].includes(G.fase)) return K.no();
    if (!G.vivi.has(id)) throw K.err(409, 'Sei fuori dal gioco'); if (notte && (!this.tocca(G, id) || io === 'medium')) throw K.err(409, 'Non tocca a te: occhi chiusi');
    if (G.scelte.has(id) && !(notte && io === 'lupo')) throw K.err(409, 'Hai già scelto'); // i lupi possono cambiare idea finché non sono d'accordo
    const puo = notte ? this.puo(G, id) : [...G.vivi].filter((x) => x !== id);
    if (!(b.chi === '' && G.fase === 'voto') && !puo.includes(b.chi)) throw K.err(400, 'Scelta non valida');
    G.scelte.set(id, b.chi);
    if (notte && io === 'veggente') G.note.get(id).push(`${K.nome(b.chi)} ${G.ruolo.get(b.chi) === 'lupo' ? 'è un lupo' : 'non è un lupo'}`);
  },
  tuttiVivi(G, K) { const a = K.attesi(G).filter((x) => G.vivi.has(x)); return a.length > 0 && a.every((x) => G.scelte.has(x)); },
  controlla(G, K) {
    if (G.fase === 'ruolo' && K.tutti(G, G.visti)) { this.avanti(G, K); return true; }
    if (G.fase === 'voto' && this.tuttiVivi(G, K)) { this.scaduto(G, K); return true; }
    if (G.fase === 'notte' && G.turno.m === 'apri' && this.deciso(G, K)) {
      const manca = G.apre + G.minimo - K.ora(); if (manca <= 0) { this.scaduto(G, K); return true; }
      if (!G.attesa) { G.attesa = true; K.fra(G, manca / 1000 + .05, () => { G.attesa = false; }); } // allo scadere del minimo si ricontrolla da solo
    }
    return false;
  },
  avanti(G, K) { if (G.fase === 'ruolo' || G.fase === 'verdetto') return this.buio(G, K); if (['notte', 'giorno', 'voto'].includes(G.fase)) return this.scaduto(G, K); K.tardi(); },
  buio(G, K) {
    G.notte++; G.scelte = new Map(); G.ok = new Set(); G.cosa = null; const r = [...G.ruolo.values()];
    G.coda = Object.keys(TURNI).filter((k) => r.includes(k) && (k !== 'medium' || G.notte > 1)); G.turno = { m: 'sonno' }; K.fase(G, 'notte', CADE);
  },
  deciso(G, K) { // chi è chiamato ha finito? Senza nessuno (è fuori, o ha il telefono scollegato) si aspetta il tempo, come se ci fosse
    const a = K.attesi(G).filter((x) => this.tocca(G, x)); if (!a.length || !a.every((x) => this.pronto(G, x))) return false;
    return G.turno.k !== 'lupo' || new Set(a.map((x) => G.scelte.get(x))).size === 1;
  },
  chiama(G, K) {
    const k = G.coda.shift(); if (!k) return this.alba(G, K); const l = [...G.ruolo].filter(([, r]) => r === k), c = [...G.vivi].some((x) => G.ruolo.get(x) === k);
    G.turno = { m: 'apri', k, piu: l.length > 1 }; G.apre = K.ora(); G.minimo = (MINIMO + K.caso(4)) * 1000; G.attesa = false;
    if (k === 'medium' && G.condannato) for (const [x] of l) if (G.vivi.has(x)) G.note.get(x).push(`${K.nome(G.condannato)} ${G.ruolo.get(G.condannato) === 'lupo' ? 'era un lupo' : 'non era un lupo'}`);
    K.fase(G, 'notte', TURNI[k].sec); if (!c) K.fra(G, MINIMO + 2 + K.caso(10), () => this.scaduto(G, K));
  },
  alba(G, K) {
    G.turno = null; const [prede] = this.piu(G, (k) => G.ruolo.get(k) === 'lupo', K), preda = prede.length ? prede[K.caso(prede.length)] : ''; let salvo = ''; G.ultima = '';
    for (const [k, v] of G.scelte) if (G.ruolo.get(k) === 'guardia') { salvo = v; G.ultima = v; }
    const morto = preda && preda !== salvo ? preda : ''; if (morto) { G.vivi.delete(morto); G.morti.push({ id: morto, come: 'sbranato' }); }
    G.cosa = { tipo: 'alba', morto }; if (!this.vince(G, K)) K.fase(G, 'giorno', 240);
  },
  via(G, id, K) { if (!G.vivi.has(id)) return; G.vivi.delete(id); G.scelte.delete(id); G.ok.delete(id); for (const [k, v] of G.scelte) if (v === id) G.scelte.delete(k); G.morti.push({ id, come: 'uscito' }); this.vince(G, K); },
  piu(G, chi, K) { const n = new Map(); for (const [k, v] of G.scelte) if (chi(k) && v) n.set(v, (n.get(v) || 0) + 1); const top = Math.max(0, ...n.values()); return [[...n].filter(([, x]) => x === top).map(([k]) => k), n]; },
  scaduto(G, K) {
    if (G.fase === 'giorno') { G.scelte = new Map(); return K.fase(G, 'voto', 75); }
    if (G.fase === 'notte') { if (G.turno.m !== 'apri') return this.chiama(G, K); G.turno = { ...G.turno, m: 'chiudi' }; return K.fase(G, 'notte', RICHIUDE); }
    if (G.fase === 'voto') {
      const [primi, n] = this.piu(G, () => true, K), nulli = [...G.scelte.values()].filter((v) => !v).length, eletto = primi.length === 1 && n.get(primi[0]) > nulli ? primi[0] : '';
      G.cosa = { tipo: 'voto', morto: eletto, voti: [...G.scelte] }; G.condannato = eletto;
      if (eletto) { const era = G.ruolo.get(eletto) === 'lupo'; G.vivi.delete(eletto); G.morti.push({ id: eletto, come: 'condannato' }); if (G.svela) G.cosa.lupo = era;
        if (G.ruolo.get(eletto) === 'giullare') return this.fine(G, 'giullare', K, eletto); }
      if (!this.vince(G, K)) K.fase(G, 'verdetto');
    }
  },
  vince(G, K) { const l = [...G.vivi].filter((x) => G.ruolo.get(x) === 'lupo').length, a = G.vivi.size - l; if (!l) { this.fine(G, 'villaggio', K); return true; } if (l >= a) { this.fine(G, 'lupi', K); return true; } return false; },
  fine(G, chi, K, solo) {
    for (const [id, r] of G.ruolo) if (G.chi.has(id) && (solo ? id === solo : chi === 'lupi' ? r === 'lupo' : r !== 'lupo' && r !== 'giullare')) K.fiches(G, id, solo ? 40 : 30);
    K.finisci(G, { chi, cosa: G.cosa, ruoli: [...G.ruolo].map(([id, r]) => [id, RUOLI[r][0]]) });
  },
};
