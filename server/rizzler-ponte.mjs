// Ponte fra Capri e THE RIZZLER (27 dic). Il gioco è un programma separato (rizzler/rizzler.mjs), chiuso nel «recinto» di Node:
// senza recinto non parte. Verso internet va solo la sua porta, sull'indirizzo …:8443; il login di Capri lì non risponde.
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { randomBytes } from 'node:crypto';

// stato dei Funnel per porta: prima il JSON di Tailscale, altrimenti il testo. null = non si sa
export async function funnelSu(ts, porta) {
  const j = await ts(['funnel', 'status', '--json'], 8000).catch(() => null);
  if (j && j.code === 0) { try { const a = JSON.parse(j.out.slice(j.out.indexOf('{'))); return Object.entries(a.AllowFunnel || {}).some(([k, v]) => v && k.endsWith(':' + porta)); } catch (e) {} }
  const r = await ts(['funnel', 'status'], 8000).catch(() => null); if (!r || r.code !== 0) return null;
  return r.out.split('\n').some((l) => { const m = l.match(/^\s*https:\/\/[^\s:/]+(?::(\d+))?\S*\s+\(Funnel on\)/i); return m && +(m[1] || 443) === porta; });
}

export function createRizzler({ site, dati, porta, gestione, ts, pubOk, indirizzo, log }) {
  const DIR = path.join(dati, 'rizzler'), ACCESO = path.join(dati, 'rizzler-pubblico'), chiave = randomBytes(24).toString('hex'), P = { proc: null, stop: false, perche: '', di: 0, chiuso: false };
  let F; // opzioni del recinto adatte a questa versione di Node
  function recinto() {
    if (F !== undefined) return F; const l = (x) => { try { return fs.realpathSync(x); } catch (e) { return x; } };
    const r = [`--allow-fs-read=${l(path.join(site, 'rizzler'))}`, `--allow-fs-read=${l(path.join(site, 'vendor', 'caratteri'))}`, `--allow-fs-read=${l(DIR)}`, `--allow-fs-write=${l(DIR)}`];
    F = null; for (const base of [['--permission', '--allow-net'], ['--permission'], ['--experimental-permission']]) { // prova vera: dentro il recinto l'archivio di Capri dev'essere illeggibile
      const t = spawnSync(process.execPath, [...base, ...r, '-e', `process.exit(process.permission&&!process.permission.has('fs.read',${JSON.stringify(l(dati))})&&!process.permission.has('child')?0:3)`], { env: ambiente(), timeout: 20000, stdio: 'ignore' });
      if (t.status === 0) { F = [...base, ...r]; break; } }
    return F;
  }
  const ambiente = () => Object.fromEntries(['PREFIX', 'LD_LIBRARY_PATH', 'LD_PRELOAD', 'TMPDIR', 'ANDROID_DATA', 'ANDROID_ROOT'].filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
  function avvia() {
    if (P.stop || P.proc) return; const riprova = () => { if (!P.stop) setTimeout(avvia, Math.min(300e3, 5000 * 2 ** Math.min(6, P.di++))).unref(); };
    try { fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); } catch (e) { P.perche = e.message; return riprova(); }
    const f = recinto(); if (!f) { P.perche = 'La versione di Node sul tablet è troppo vecchia per chiudere il gioco in sicurezza. In Termux scrivi: pkg upgrade nodejs-lts'; log('⚠ The Rizzler:', P.perche); return; }
    const dir = fs.realpathSync(path.join(site, 'rizzler'));
    const cfg = { porta, gestione, chiave, dati: fs.realpathSync(DIR), font: fs.realpathSync(path.join(site, 'vendor', 'caratteri')), vietato: fs.realpathSync(dati), sposta: +process.env.RIZZLER_SPOSTA || 0 };
    const p = P.proc = spawn(process.execPath, [...f, '--max-old-space-size=96', '--disable-warning=ExperimentalWarning', '--disable-warning=SecurityWarning', path.join(dir, 'rizzler.mjs')], { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'], env: { ...ambiente(), RIZZLER_CFG: JSON.stringify(cfg) } });
    const nato = Date.now(); p.stdin.on('error', () => {}); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { const x = String(d).trim(); if (x) log('[rizzler]', x.slice(0, 300)); });
    p.on('error', (e) => { P.perche = e.message; }); p.on('exit', (c) => { P.proc = null; if (P.stop) return; if (Date.now() - nato > 120e3) P.di = 0; log('The Rizzler si è fermato (' + c + '), lo riavvio'); riprova(); });
  }
  async function chiedi(b, url = '/') {
    let r; for (let i = 0; ; i++) { try { r = await fetch(`http://127.0.0.1:${gestione}${url}`, { method: b ? 'POST' : 'GET', headers: { 'x-chiave': chiave }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(6000) }); break; } catch (e) { if (i >= 3 || !(e.cause && e.cause.code === 'ECONNREFUSED')) throw Object.assign(new Error(P.perche || 'Il gioco si sta avviando: riprova fra qualche secondo'), { code: 503 }); await new Promise((ok) => setTimeout(ok, 500)); } }
    if (url.startsWith('/foto/')) return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.errore || 'errore'), { code: r.status }); return j;
  }
  const base = () => { try { return 'https://' + new URL(indirizzo()).hostname + ':8443/'; } catch (e) { return ''; } };
  async function stato(b) {
    const q = await chiedi(b), voluto = fs.existsSync(ACCESO), su = pubOk ? await funnelSu(ts, 8443) : null;
    return { ...q, pub: { puo: pubOk && !!base(), voluto, su, link: base() ? `${base()}#${q.invito}` : '' } };
  }
  async function pubblica(on) {
    if (!pubOk) throw Object.assign(new Error('Si può fare solo dal Capri sul tablet'), { code: 400 });
    if (!on) { try { fs.unlinkSync(ACCESO); } catch (e) {} P.chiuso = true; await ts(['funnel', '--https=8443', 'off']).catch(() => {}); if (await funnelSu(ts, 8443) !== false) throw Object.assign(new Error('Tailscale non ha confermato la chiusura: riprovo da solo ogni minuto'), { code: 502 }); P.chiuso = false; log('🔒 The Rizzler: indirizzo spento'); return; }
    if (!(await chiedi()).recinto) throw Object.assign(new Error('Il recinto di sicurezza non è attivo: non lo apro a internet'), { code: 503 });
    const r = await ts(['funnel', '--bg', '--https=8443', `http://127.0.0.1:${porta}`], 25000), link = (r.out.match(/https:\/\/login\.tailscale\.com\/[^\s"']+/) || [])[0];
    if (r.code !== 0 || link) throw Object.assign(new Error(link ? 'Tailscale chiede il permesso per gli indirizzi pubblici: apri il link, abilitalo e riprova.' : 'Tailscale non è riuscito ad aprire l’indirizzo: ' + (r.out.trim().split('\n').pop() || 'errore ' + r.code)), { code: 502, link });
    P.chiuso = false; fs.writeFileSync(ACCESO, new Date().toISOString() + '\n'); log('🌍 The Rizzler: indirizzo acceso');
  }
  async function giro() { // dopo un riavvio lo riaccende se deve stare acceso; se la chiusura non era riuscita, la ritenta
    if (!pubOk || P.stop) return; const v = fs.existsSync(ACCESO); if (!v && !P.chiuso) return; const su = await funnelSu(ts, 8443); if (v && su === false) await pubblica(true); else if (!v && P.chiuso) await pubblica(false);
  }
  avvia(); setTimeout(() => { giro().catch((e) => log('⚠ The Rizzler:', e.message)); }, 40e3).unref(); setInterval(() => { giro().catch(() => {}); }, 60e3).unref();
  return { stato, pubblica, foto: (id) => (/^[0-9a-f]{12}$/.test(id) ? chiedi(null, '/foto/' + id) : null), copia: () => chiedi(null, '/copia'), ferma: () => { P.stop = true; if (P.proc) { try { P.proc.stdin.end(); P.proc.kill(); } catch (e) {} } } };
}
