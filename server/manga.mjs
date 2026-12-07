// Manga dentro Capri (sezione Libri → Manga), con l'API pubblica e ufficiale di MangaDex (https://api.mangadex.org/docs/).
// Il sito non contatta mai MangaDex: passa tutto da qui (ricerca, schede, copertine, pagine). I capitoli si possono scaricare sul
// tablet (~/capri-dati/manga/<manga>/<capitolo>/001.jpg …) per leggerli senza rete, ed eliminare quando non servono più.
// Regole di MangaDex rispettate: User-Agent riconoscibile, poche richieste (una alla volta, pausa tra le pagine), niente contenuti per adulti.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const API = (process.env.CAPRI_MANGA_API || 'https://api.mangadex.org').replace(/\/$/, '');
const UP = (process.env.CAPRI_MANGA_UP || 'https://uploads.mangadex.org').replace(/\/$/, '');
const UA = 'Capri/1.0 (lettore personale)';
const RATING = ['safe', 'suggestive'];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const IMG = /^[\w.-]{1,120}\.(jpe?g|png|gif|webp)$/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (o, l) => (o && (o[l] || o.it || o.en || o['ja-ro'] || Object.values(o)[0])) || '';

export function createManga({ dataDir, log, notify }) {
  const DIR = path.join(dataDir, 'manga'); fs.mkdirSync(DIR, { recursive: true });
  const AH = new Map(); // capitolo → {base, hash, files, at}: indirizzo del server immagini, vale qualche minuto
  const Q = { jobs: [], run: false };
  let last = 0;
  async function api(p, ms = 15000) { // al massimo ~4 richieste al secondo verso l'API
    const w = 250 - (Date.now() - last); if (w > 0) await sleep(w); last = Date.now();
    const r = await fetch(API + p, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
    if (r.status === 429) { await sleep(3000); return api(p, ms); }
    if (!r.ok) throw Object.assign(new Error('MangaDex ha risposto ' + r.status), { code: r.status === 404 ? 404 : 502 });
    return r.json();
  }
  const langQ = (l) => (l === 'en' ? ['en'] : l === 'it' ? ['it'] : ['it', 'en']).map((x) => 'translatedLanguage[]=' + x).join('&');
  const rateQ = RATING.map((x) => 'contentRating[]=' + x).join('&');
  function card(m, lang) {
    const a = m.attributes || {}, rel = m.relationships || [];
    const cov = rel.find((r) => r.type === 'cover_art'), au = rel.find((r) => r.type === 'author');
    return { id: m.id, title: pick(a.title, lang) || (a.altTitles || []).map((t) => pick(t, lang)).find(Boolean) || 'Senza titolo',
      desc: String(pick(a.description, lang) || '').slice(0, 1200), status: a.status || '', year: a.year || null,
      cover: cov && cov.attributes && IMG.test(cov.attributes.fileName || '') ? cov.attributes.fileName : '',
      author: (au && au.attributes && au.attributes.name) || '', langs: (a.availableTranslatedLanguage || []).filter((x) => x === 'it' || x === 'en'),
      tags: (a.tags || []).map((t) => pick(t.attributes && t.attributes.name, 'en')).filter(Boolean).slice(0, 6) };
  }
  async function search(q, lang) {
    const base = `/manga?limit=24&includes[]=cover_art&includes[]=author&${rateQ}&${lang === 'en' ? 'availableTranslatedLanguage[]=en' : lang === 'it' ? 'availableTranslatedLanguage[]=it' : ''}`;
    const j = await api(base + (q ? `&title=${encodeURIComponent(q.slice(0, 100))}&order[relevance]=desc` : '&order[followedCount]=desc'));
    return (j.data || []).map((m) => card(m, lang));
  }
  async function serie(id, lang) {
    if (!ID.test(id)) throw Object.assign(new Error('manga non valido'), { code: 400 });
    const m = card((await api(`/manga/${id}?includes[]=cover_art&includes[]=author`)).data, lang);
    const ch = []; let off = 0, tot = 1;
    while (off < tot && off < 3000) { // capitoli a pagine di 500
      const j = await api(`/manga/${id}/feed?limit=500&offset=${off}&${langQ(lang)}&${rateQ}&includeExternalUrl=0&includeEmptyPages=0&includes[]=scanlation_group&order[volume]=asc&order[chapter]=asc`);
      tot = j.total || 0; off += 500;
      for (const c of j.data || []) { const a = c.attributes || {}, g = (c.relationships || []).find((r) => r.type === 'scanlation_group');
        if (a.externalUrl || !a.pages) continue;
        ch.push({ id: c.id, n: a.chapter || '', v: a.volume || '', t: a.title || '', lang: a.translatedLanguage, pages: a.pages, at: Date.parse(a.publishAt || a.readableAt || '') || 0, g: (g && g.attributes && g.attributes.name) || '' }); }
    }
    // stesso numero tradotto da più gruppi: ne tengo uno (italiano prima, poi il più recente)
    const by = new Map();
    for (const c of ch) { const k = c.n || c.id, o = by.get(k); if (!o || (c.lang === 'it' && o.lang !== 'it') || (c.lang === o.lang && c.at > o.at)) by.set(k, c); }
    const num = (c) => { const x = parseFloat(c.n); return isFinite(x) ? x : 1e9; };
    m.chapters = [...by.values()].sort((a, b) => num(a) - num(b) || a.at - b.at);
    m.down = downList(id);
    return m;
  }
  async function atHome(ch) {
    const c = AH.get(ch); if (c && Date.now() - c.at < 10 * 60e3) return c;
    const j = await api('/at-home/server/' + ch);
    const r = { base: j.baseUrl, hash: j.chapter.hash, files: j.chapter.data, small: j.chapter.dataSaver, at: Date.now() };
    if (!/^https:\/\//.test(r.base) && !process.env.CAPRI_MANGA_API) throw new Error('server immagini non valido');
    AH.set(ch, r); return r;
  }
  const chDir = (m, c) => path.join(DIR, m, c);
  function downList(m) {
    const out = {}; try { for (const c of fs.readdirSync(path.join(DIR, m))) { try { const i = JSON.parse(fs.readFileSync(path.join(DIR, m, c, 'info.json'), 'utf8')); if (i.done) out[c] = { pages: i.pages, size: i.size || 0 }; } catch (e) {} } } catch (e) {}
    return out;
  }
  function downAll() {
    const out = []; let tot = 0;
    try { for (const m of fs.readdirSync(DIR)) { if (!ID.test(m)) continue; let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(DIR, m, 'serie.json'), 'utf8')); } catch (e) {}
      const d = downList(m), n = Object.keys(d).length; if (!n) continue; const size = Object.values(d).reduce((s, x) => s + x.size, 0); tot += size;
      out.push({ id: m, title: meta.title || m, cover: meta.cover || '', chapters: n, size, ids: d }); } } catch (e) {}
    return { list: out, size: tot };
  }
  async function getImg(url) {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('immagine ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  }
  // scarica un capitolo: pagine in una cartella temporanea, poi rinominata (niente capitoli a metà)
  async function downloadChapter(job) {
    const ah = await atHome(job.ch), dst = chDir(job.m, job.ch), tmp = dst + '.part';
    await fsp.rm(tmp, { recursive: true, force: true }); await fsp.mkdir(tmp, { recursive: true });
    let size = 0;
    for (let i = 0; i < ah.files.length; i++) {
      if (job.stop) throw new Error('fermato');
      const f = ah.files[i]; if (!IMG.test(f)) continue;
      let buf; try { buf = await getImg(`${ah.base}/data/${ah.hash}/${f}`); } catch (e) { AH.delete(job.ch); await sleep(1500); const a2 = await atHome(job.ch); buf = await getImg(`${a2.base}/data/${a2.hash}/${f}`); }
      await fsp.writeFile(path.join(tmp, String(i + 1).padStart(3, '0') + path.extname(f).toLowerCase()), buf); size += buf.length;
      job.done = i + 1; job.tot = ah.files.length; notify();
      await sleep(120);
    }
    await fsp.writeFile(path.join(tmp, 'info.json'), JSON.stringify({ done: true, pages: ah.files.length, size, at: Date.now(), n: job.n || '' }));
    await fsp.rm(dst, { recursive: true, force: true }); await fsp.rename(tmp, dst);
  }
  async function pump() {
    if (Q.run) return; Q.run = true;
    try { for (;;) { const j = Q.jobs.find((x) => x.st === 'coda'); if (!j) break; j.st = 'scarico'; notify();
      try { await downloadChapter(j); j.st = 'fatto'; } catch (e) { j.st = 'errore'; j.err = e.message; log('⚠ Manga:', e.message); await fsp.rm(chDir(j.m, j.ch) + '.part', { recursive: true, force: true }).catch(() => {}); }
      notify(); } } finally { Q.run = false; }
    Q.jobs = Q.jobs.filter((x) => x.st !== 'fatto' || Date.now() - (x.t || 0) < 60e3).slice(-200);
  }
  function queue(m, chapters, meta) {
    if (!ID.test(m)) throw Object.assign(new Error('manga non valido'), { code: 400 });
    fs.mkdirSync(path.join(DIR, m), { recursive: true });
    if (meta) fs.writeFileSync(path.join(DIR, m, 'serie.json'), JSON.stringify({ title: String(meta.title || '').slice(0, 200), cover: IMG.test(meta.cover || '') ? meta.cover : '' }));
    const have = downList(m); let n = 0;
    for (const c of (chapters || []).slice(0, 300)) { const id = c && c.id; if (!ID.test(id || '') || have[id] || Q.jobs.some((j) => j.ch === id && j.st !== 'errore' && j.st !== 'fatto')) continue;
      Q.jobs.push({ m, ch: id, n: String(c.n || '').slice(0, 12), title: String((meta && meta.title) || '').slice(0, 80), st: 'coda', done: 0, tot: c.pages || 0, t: Date.now() }); n++; }
    notify(); pump(); return n;
  }
  async function remove(m, ch) {
    if (!ID.test(m) || (ch && !ID.test(ch))) throw Object.assign(new Error('non valido'), { code: 400 });
    for (const j of Q.jobs) if (j.m === m && (!ch || j.ch === ch) && (j.st === 'coda' || j.st === 'scarico')) { j.stop = true; if (j.st === 'coda') j.st = 'errore'; }
    await fsp.rm(ch ? chDir(m, ch) : path.join(DIR, m), { recursive: true, force: true });
    notify();
  }
  // una pagina: dal tablet se il capitolo è scaricato, altrimenti presa al momento da MangaDex (lettura in linea, come Mihon)
  async function page(m, ch, n, small) {
    const local = chDir(m, ch);
    try { const f = fs.readdirSync(local).filter((x) => /^\d{3}\./.test(x)).sort()[n - 1]; if (f) return { file: path.join(local, f) }; } catch (e) {}
    const ah = await atHome(ch), list = small ? ah.small : ah.files, f = list[n - 1];
    if (!f || !IMG.test(f)) throw Object.assign(new Error('pagina inesistente'), { code: 404 });
    try { return { buf: await getImg(`${ah.base}/${small ? 'data-saver' : 'data'}/${ah.hash}/${f}`), ext: path.extname(f) }; }
    catch (e) { AH.delete(ch); throw Object.assign(e, { code: 502 }); }
  }
  async function pages(m, ch) { const d = downList(m)[ch]; if (d) return { pages: d.pages, local: true }; const ah = await atHome(ch); return { pages: ah.files.length, local: false }; }
  async function cover(m, file) {
    if (!ID.test(m) || !IMG.test(file)) throw Object.assign(new Error('non valido'), { code: 400 });
    const cache = path.join(DIR, '_copertine', m + '-' + file + '.256.jpg');
    try { return fs.readFileSync(cache); } catch (e) {}
    const buf = await getImg(`${UP}/covers/${m}/${file}.256.jpg`);
    await fsp.mkdir(path.dirname(cache), { recursive: true }); await fsp.writeFile(cache, buf); return buf;
  }
  const state = () => ({ jobs: Q.jobs.map(({ m, ch, n, title, st, done, tot, err }) => ({ m, ch, n, title, st, done, tot, err })) });
  return { search, serie, queue, remove, page, pages, cover, downAll, state, ID };
}
