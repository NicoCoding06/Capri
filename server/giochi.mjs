// Giochi di gruppo: la «sala» (lobby). Nico la apre da Capri, gli altri entrano col QR dal proprio telefono, senza account.
// Gli ospiti vedono SOLO /giochi: nessun dato di Capri passa da qui. La sala sta in memoria: chiusa la sala (o riavviato il server) non resta niente.
// Il codice (96 bit) sta dopo il # del QR: non finisce nei registri e non si indovina. Ogni ospite ha poi il suo cookie, valido solo per /giochi.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const MAX = 12, ORE = 6;
// 12 fiches diverse: ognuno ha la sua (stessi colori in giochi.html e src/giochi/)
export const COLORI = ['#b3261e', '#1f7a4d', '#27509b', '#6d3b8c', '#a8500f', '#1d6b78', '#8a2c5b', '#3d3a38', '#5b6b1e', '#4a4fb0', '#7a4a2a', '#2f5d50'];
const FERMO = 30 * 60e3; // chi sparisce da mezz'ora libera il posto

export function pulisci(s) { // nome: niente caratteri invisibili, di controllo o che girano il testo
  return Array.from(String(s == null ? '' : s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('').trim();
}

export function createGiochi({ dir, sec, send, fail, cookies, tooMany, segna, broadcast, log }) {
  const HTML = (() => { try { return fs.readFileSync(path.join(dir, 'giochi.html'), 'utf8'); } catch (e) { return ''; } })();
  const CSP = (() => {
    const m = HTML.match(/<script>([\s\S]*?)<\/script>/), h = m ? createHash('sha256').update(m[1]).digest('base64') : '';
    return `default-src 'none'; script-src 'sha256-${h}'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  })();
  let S = null; // { codice, fuori, fine, gg: Map(token → giocatore) }
  const now = () => Date.now();
  const lista = () => [...S.gg.values()].map((g) => ({ id: g.id, nome: g.nome, col: g.col, pronto: g.pronto, on: g.host || g.on, host: !!g.host }));
  const stato = () => (S ? { aperta: true, fuori: S.fuori, fine: S.fine, max: MAX, gg: lista() } : { aperta: false });
  const scrivi = (res, o) => { try { res.write('data: ' + JSON.stringify(o) + '\n\n'); } catch (e) {} };
  function diffondi() {
    if (!S) return;
    const st = stato();
    for (const g of S.gg.values()) for (const r of g.res) scrivi(r, { ...st, io: g.id });
    broadcast({ eventType: 'GIOCHI', sala: st });
  }
  function saluta(g, perche) { for (const r of g.res) { scrivi(r, { aperta: false, perche }); try { r.end(); } catch (e) {} } g.res.clear(); clearTimeout(g.t); }
  function apri({ nome, fuori }) {
    if (S) chiudi();
    S = { codice: randomBytes(12).toString('base64url'), fuori: !!fuori, fine: now() + ORE * 3600e3, gg: new Map() };
    S.gg.set('host', { id: 'host', host: true, nome: pulisci(nome) || 'Nico', col: 2, pronto: true, on: true, res: new Set(), visto: now(), az: [] });
    log('🎲 Sala giochi aperta' + (fuori ? ' (anche da fuori)' : ' (solo Wi-Fi di casa)')); diffondi();
  }
  function chiudi() {
    if (!S) return false;
    for (const g of S.gg.values()) saluta(g, 'chiusa');
    S = null; broadcast({ eventType: 'GIOCHI', sala: { aperta: false } }); log('🎲 Sala giochi chiusa'); return true;
  }
  function manda(id) { // Nico fa uscire qualcuno
    if (!S) return;
    for (const [k, g] of S.gg) if (g.id === id && !g.host) { S.gg.delete(k); saluta(g, 'fuori'); diffondi(); return; }
  }
  function giro() { // ogni 20 s: tiene vivi i collegamenti, libera i posti di chi è sparito
    if (!S) return;
    let c = false;
    for (const [k, g] of S.gg) {
      for (const r of g.res) try { r.write(': ok\n\n'); } catch (e) {}
      if (!g.host && !g.on && now() - g.visto > FERMO) { S.gg.delete(k); c = true; }
    }
    if (c) diffondi();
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
      if (tooMany('giochi' + ip)) return fail(res, 429, 'Troppi tentativi: aspetta qualche minuto');
      const b = await corpo(req);
      if (!S) return fail(res, 410, 'La sala è chiusa');
      if (!giusto(b.codice)) { segna('giochi' + ip); return fail(res, 403, 'Questo invito non vale più: inquadra di nuovo il QR'); }
      const nome = pulisci(b.nome); if (!nome) return fail(res, 400, 'Scrivi il tuo nome');
      const gia = tok && tok !== 'host' ? S.gg.get(tok) : null;
      if ([...S.gg.values()].some((x) => x !== gia && x.nome.toLowerCase() === nome.toLowerCase())) return fail(res, 409, `C'è già ${nome} in sala: aggiungi un'iniziale`);
      if (gia) { gia.nome = nome; diffondi(); return send(res, 200, { ok: true }); }
      if (S.gg.size >= MAX) return fail(res, 409, 'La sala è piena');
      const t = randomBytes(24).toString('base64url');
      S.gg.set(t, { id: randomBytes(6).toString('hex'), nome, col: libero(b.col), pronto: false, on: true, res: new Set(), visto: now(), az: [] });
      diffondi();
      return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': `capri_gp=${t}; HttpOnly; SameSite=Strict; Path=/giochi; Max-Age=${ORE * 3600}${req.lan ? '' : '; Secure'}` });
    }
    if (!g) return fail(res, 401, 'Non sei in sala');
    if (p === '/giochi/api/stato' && m === 'GET') return send(res, 200, { ...stato(), io: g.id });
    if (p === '/giochi/api/eventi' && m === 'GET') {
      if (g.res.size >= 3) { const v = g.res.values().next().value; g.res.delete(v); try { v.end(); } catch (e) {} }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...sec });
      res.write('retry: 2000\n\n'); g.res.add(res); clearTimeout(g.t); g.visto = now();
      const era = g.on; g.on = true; scrivi(res, { ...stato(), io: g.id }); if (!era) diffondi();
      req.on('close', () => {
        g.res.delete(res); g.visto = now(); clearTimeout(g.t);
        // chi blocca il telefono o cambia rete per un attimo non lampeggia: aspetto 5 secondi
        g.t = setTimeout(() => { if (!g.res.size && g.on) { g.on = false; diffondi(); } }, 5000);
      });
      return;
    }
    if (m === 'POST') {
      g.az = g.az.filter((t) => t > now() - 10000); if (g.az.length >= 15) return fail(res, 429, 'Piano! Aspetta qualche secondo'); g.az.push(now());
      if (p === '/giochi/api/pronto') { const b = await corpo(req); g.pronto = !!b.si; diffondi(); return send(res, 200, { ok: true }); }
      if (p === '/giochi/api/esci') { if (S) S.gg.delete(tok); saluta(g, 'uscito'); diffondi(); return send(res, 200, { ok: true }, undefined, { 'Set-Cookie': 'capri_gp=; Path=/giochi; Max-Age=0' }); }
    }
    return fail(res, 404, 'non trovato');
  }
  return { ospiti, stato, apri, chiudi, manda, aperta: () => !!S, scaduta: () => !!S && now() > S.fine, codice: () => (S ? S.codice : '') };
}
