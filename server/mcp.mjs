// Capri come «connettore» per Claude (Model Context Protocol, trasporto Streamable HTTP, senza librerie).
// Claude manda richieste JSON-RPC 2.0 a POST /mcp/<token>; Capri risponde con JSON semplice.
// Il token è l'unica chiave: chi lo conosce può usare gli strumenti qui sotto, quindi sul tablet ne teniamo solo l'impronta (sha256)
// e Nico può cambiarlo o spegnerlo in qualsiasi momento dal menu ⋯ → Collega a Claude.
import { createHash, timingSafeEqual } from 'node:crypto';

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const AREE = { ticket: 'Ticket', diary: 'Diary', note: 'Note', letture: 'Da leggere' };
const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const STOP = new Set('il lo la i gli le un una uno di a da in con su per tra fra e o ma che chi cosa come quando dove perche mi ti si ci vi del della dei delle al alla ai nel nella sono ho hai ha era cos quale quali qual non piu ho scritto'.split(' '));
export const sha = (t) => createHash('sha256').update(String(t)).digest('hex');
const short = (x, n) => { const s = String(x || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const day = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');

// documenti cercabili, uno per elemento, con il testo già pronto
export function collect(docs, aree) {
  const out = [];
  const on = (k) => aree.includes(k);
  if (on('diary')) for (const [id, d] of Object.entries(docs.diary || {})) if (d) out.push({ k: 'diary', id, t: d.title || 'Appunto', d: d.date || day(d.created), at: d.upd || d.created || 0, x: `${d.title || ''}\n${d.body || ''}\n${(d.tags || []).join(' ')}`, cat: d.cat || '' });
  if (on('note')) for (const [id, d] of Object.entries(docs.note || {})) if (d) out.push({ k: 'note', id, t: d.title || 'Nota', d: day(d.created), at: d.upd || d.created || 0, x: `${d.title || ''}\n${d.body || ''}\n${(d.items || []).map((i) => (i.ok ? '[x] ' : '[ ] ') + i.t).join('\n')}` });
  if (on('ticket')) for (const [id, d] of Object.entries(docs.tickets || {})) if (d) out.push({ k: 'ticket', id, t: d.title || 'Ticket', d: d.due || '', at: d.upd || d.created || 0, stato: d.status, x: `${d.title || ''}\n${d.desc || ''}\n${(d.notes || []).map((n) => n.x).join('\n')}` });
  if (on('letture')) for (const [id, d] of Object.entries(docs.letture || {})) if (d && d.text) out.push({ k: 'letture', id, t: d.title || 'Articolo', d: day(d.at || d.created), at: d.at || d.created || 0, x: `${d.title || ''}\n${String(d.text).slice(0, 6000)}` });
  return out;
}

// ricerca a punteggio (stessa idea di BM25: parole rare e nel titolo contano di più)
export function search(list, q, max = 8) {
  const terms = [...new Set(norm(q).match(/[\p{L}\p{N}]{3,}/gu) || [])].filter((w) => !STOP.has(w));
  if (!terms.length) return [];
  const N = list.length || 1, df = {};
  for (const d of list) { d.n = norm(d.x); for (const w of terms) if (d.n.includes(w)) df[w] = (df[w] || 0) + 1; }
  for (const d of list) {
    let sc = 0;
    for (const w of terms) { const c = d.n.split(w).length - 1; if (c) sc += (1 + Math.log(c)) * Math.log(1 + N / (df[w] || 1)) * (norm(d.t).includes(w) ? 2 : 1); }
    d.sc = sc;
  }
  return list.filter((d) => d.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, max);
}

const TOOLS = [
  { name: 'capri_cerca', scrive: false, description: "Cerca nei dati di Capri di Nico (appunti del Diary, note, ticket, articoli salvati da leggere). Usalo per domande come «cosa ho scritto sui turni?». Restituisce i risultati più pertinenti con un estratto.",
    inputSchema: { type: 'object', properties: { testo: { type: 'string', description: 'Parole da cercare' }, dove: { type: 'string', enum: ['tutto', 'diary', 'note', 'ticket', 'letture'], description: 'Dove cercare (predefinito: tutto)' }, max: { type: 'integer', minimum: 1, maximum: 15 } }, required: ['testo'] } },
  { name: 'capri_recenti', scrive: false, description: 'Elenca appunti del Diary e/o note scritti o modificati negli ultimi giorni, con il testo. Utile per «riassumimi le note della settimana».',
    inputSchema: { type: 'object', properties: { giorni: { type: 'integer', minimum: 1, maximum: 31, description: 'Quanti giorni indietro (predefinito 7)' }, dove: { type: 'string', enum: ['tutto', 'diary', 'note'] } } } },
  { name: 'capri_ticket_aperti', scrive: false, description: 'Elenca i ticket (attività) non ancora completati, con scadenza, ora, urgenza e categoria, ordinati per scadenza.',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'capri_aggiungi_ticket', scrive: true, description: "Crea un ticket (attività da fare) in Capri. Il testo può contenere il giorno e l'ora in italiano («giovedì alle 15», «domani», «entro 12/12»), l'urgenza («urgente», «!») e una #categoria.",
    inputSchema: { type: 'object', properties: { testo: { type: 'string', description: 'Per esempio: «chiamare il fornitore giovedì alle 10, urgente»' }, scadenza: { type: 'string', description: 'Facoltativa, AAAA-MM-GG (vince sul testo)' } }, required: ['testo'] } },
  { name: 'capri_aggiungi_nota', scrive: true, description: 'Salva una nota (sezione Note) oppure un appunto nel Diary di Nico.',
    inputSchema: { type: 'object', properties: { testo: { type: 'string' }, dove: { type: 'string', enum: ['note', 'diary'], description: 'Predefinito: note' }, titolo: { type: 'string', description: 'Solo per il Diary' } }, required: ['testo'] } },
];

export function createMcp({ docs, meta, add, today, log, save }) {
  const cfg = () => (meta().mcp = meta().mcp || { on: false, h: '', scrivi: true, aree: Object.keys(AREE), log: [] });
  const hits = [];
  const okToken = (tok) => {
    const c = cfg(); if (!c.on || !c.h || !/^[\w-]{32,80}$/.test(tok)) return false;
    const a = Buffer.from(sha(tok)), b = Buffer.from(c.h);
    return a.length === b.length && timingSafeEqual(a, b);
  };
  const note = (tool, extra) => { const c = cfg(); c.last = Date.now(); c.log = [{ at: Date.now(), tool, ...extra }, ...(c.log || [])].slice(0, 40); save(); };

  async function call(name, a) {
    const c = cfg(), aree = (c.aree || []).filter((x) => AREE[x]);
    const tool = TOOLS.find((t) => t.name === name);
    if (!tool || (tool.scrive && !c.scrivi)) throw Object.assign(new Error('Strumento non disponibile'), { rpc: -32602 });
    const D = docs();
    if (name === 'capri_cerca') {
      const dove = a.dove && a.dove !== 'tutto' ? [a.dove] : aree;
      if (dove.some((x) => !aree.includes(x))) return `Nico non ha dato accesso a «${AREE[a.dove] || a.dove}».`;
      const r = search(collect(D, dove), String(a.testo || '').slice(0, 300), Math.min(15, +a.max || 8));
      note(name, { n: r.length });
      if (!r.length) return 'Nessun risultato.';
      return r.map((d, i) => `[${i + 1}] ${AREE[d.k]} · ${d.t}${d.d ? ' · ' + d.d : ''}${d.stato ? ' · stato: ' + d.stato : ''}${d.cat ? ' · ' + d.cat : ''}\n${short(d.x, 700)}`).join('\n\n');
    }
    if (name === 'capri_recenti') {
      const g = Math.min(31, Math.max(1, +a.giorni || 7)), from = Date.now() - g * 864e5;
      const want = a.dove && a.dove !== 'tutto' ? [a.dove] : ['diary', 'note'];
      const dove = want.filter((x) => aree.includes(x));
      if (!dove.length) return 'Nico non ha dato accesso a queste sezioni.';
      const r = collect(D, dove).filter((d) => d.at >= from).sort((x, y) => y.at - x.at).slice(0, 30);
      note(name, { n: r.length });
      if (!r.length) return `Niente di nuovo negli ultimi ${g} giorni.`;
      return `Oggi è ${today()}. Ultimi ${g} giorni (${r.length}):\n\n` + r.map((d) => `• ${AREE[d.k]} · ${d.t} · ${day(d.at)}${d.cat ? ' · ' + d.cat : ''}\n${short(d.x, 1500)}`).join('\n\n');
    }
    if (name === 'capri_ticket_aperti') {
      if (!aree.includes('ticket')) return 'Nico non ha dato accesso ai ticket.';
      const U = ['', 'bassa', 'media', 'alta', 'critica'], t0 = today();
      const T = Object.values(D.tickets || {}).filter((t) => t && t.status !== 'fatto').sort((x, y) => String(x.due || '9').localeCompare(String(y.due || '9')) || (y.urg || 2) - (x.urg || 2)).slice(0, 60);
      note(name, { n: T.length });
      if (!T.length) return 'Nessun ticket aperto.';
      return `Oggi è ${t0}. Ticket aperti (${T.length}):\n` + T.map((t) => `- ${t.title}${t.due ? ` · scadenza ${t.due}${t.due < t0 ? ' (SCADUTO)' : ''}` : ''}${t.time ? ' alle ' + t.time : ''} · urgenza ${U[t.urg || 2]}${t.cat ? ' · ' + t.cat : ''}${t.status && t.status !== 'aperto' ? ' · ' + t.status : ''}`).join('\n');
    }
    if (name === 'capri_aggiungi_ticket') {
      const testo = String(a.testo || '').trim().slice(0, 300);
      if (!testo) throw Object.assign(new Error('testo mancante'), { rpc: -32602 });
      const r = await add({ p_tipo: 'ticket', p_testo: testo, p_extra: /^\d{4}-\d{2}-\d{2}$/.test(a.scadenza || '') ? a.scadenza : '', p_src: 'claude' });
      const t = D.tickets && D.tickets[r.id];
      note(name, { id: r.id });
      return `Creato il ticket #${r.num}: «${t ? t.title : testo}»${t && t.due ? ', scadenza ' + t.due : ''}${t && t.time ? ' alle ' + t.time : ''}.`;
    }
    if (name === 'capri_aggiungi_nota') {
      const testo = String(a.testo || '').trim().slice(0, 8000);
      if (!testo) throw Object.assign(new Error('testo mancante'), { rpc: -32602 });
      const dia = a.dove === 'diary';
      const r = await add(dia ? { p_tipo: 'diary', p_testo: String(a.titolo || testo.split('\n')[0]).slice(0, 120), p_extra: a.titolo ? testo : testo.split('\n').slice(1).join('\n'), p_categoria: '' } : { p_tipo: 'nota', p_testo: testo });
      note(name, { id: r.id });
      return dia ? 'Appunto salvato nel Diary.' : 'Nota salvata.';
    }
    return '';
  }

  async function rpc(m) {
    if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return { jsonrpc: '2.0', id: m && m.id != null ? m.id : null, error: { code: -32600, message: 'Richiesta non valida' } };
    if (m.id === undefined || m.id === null) return null; // notifica: nessuna risposta
    const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result });
    if (m.method === 'initialize') {
      const v = m.params && VERSIONS.includes(m.params.protocolVersion) ? m.params.protocolVersion : VERSIONS[0];
      return ok({ protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'capri', title: 'Capri', version: '1.0' },
        instructions: "Capri è l'organizzatore personale di Nico (ticket = attività, Diary = appunti, Note). Rispondi in italiano. Usa capri_cerca prima di rispondere su cose che Nico ha scritto; non inventare contenuti." });
    }
    if (m.method === 'ping') return ok({});
    if (m.method === 'tools/list') {
      const c = cfg();
      return ok({ tools: TOOLS.filter((t) => !t.scrive || c.scrivi).map(({ name, description, inputSchema, scrive }) => ({ name, description, inputSchema, annotations: { readOnlyHint: !scrive, destructiveHint: false, openWorldHint: false } })) });
    }
    if (m.method === 'tools/call') {
      try {
        const text = await call(String(m.params && m.params.name), (m.params && m.params.arguments) || {});
        return ok({ content: [{ type: 'text', text }] });
      } catch (e) {
        if (e.rpc) return { jsonrpc: '2.0', id: m.id, error: { code: e.rpc, message: e.message } };
        log('⚠ Connettore Claude:', e.message);
        return ok({ content: [{ type: 'text', text: 'Errore: ' + e.message }], isError: true });
      }
    }
    return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Metodo sconosciuto' } };
  }

  // gestore HTTP: torna true se ha risposto
  async function handle(req, res, tok, readJson, send) {
    if (!okToken(tok)) { send(res, 404, { error: 'non trovato' }); return; }
    const o = req.headers.origin; // protezione dal «DNS rebinding»: una pagina web non può usare il connettore
    if (o && !/^https:\/\/(claude\.ai|[\w-]+\.claude\.ai|claude\.com)$/.test(o)) { send(res, 403, { error: 'origine non ammessa' }); return; }
    if (req.method !== 'POST') { send(res, 405, { error: 'usa POST' }, undefined, { Allow: 'POST' }); return; }
    const t = Date.now(); while (hits.length && hits[0] < t - 60000) hits.shift();
    if (hits.length >= 60) { send(res, 429, { error: 'troppe richieste, riprova tra un minuto' }); return; }
    hits.push(t);
    let body; try { body = await readJson(req); } catch (e) { send(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON non valido' } }); return; }
    if (Array.isArray(body)) for (let i = 1; i < Math.min(body.length, 20); i++) hits.push(t); // un pacchetto di N richieste conta N
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.slice(0, 20).map(rpc))).filter(Boolean);
      if (!out.length) { res.writeHead(202); res.end(); return; }
      send(res, 200, out); return;
    }
    const r = await rpc(body);
    if (!r) { res.writeHead(202); res.end(); return; }
    send(res, 200, r);
  }

  function status() { const c = cfg(); return { on: !!c.on, attivo: !!c.h, scrivi: c.scrivi !== false, aree: c.aree || [], last: c.last || 0, log: (c.log || []).slice(0, 15) }; }
  function setup(b, newTok) {
    const c = cfg();
    if (b.nuovo) { const t = newTok(); c.h = sha(t); c.on = true; c.log = []; c.last = 0; save(); return { ...status(), token: t }; }
    if (b.spegni) { c.on = false; c.h = ''; save(); return status(); }
    if ('scrivi' in b) c.scrivi = !!b.scrivi;
    if (Array.isArray(b.aree)) c.aree = b.aree.filter((x) => AREE[x]);
    save(); return status();
  }
  return { handle, status, setup, rpc, tools: TOOLS };
}
