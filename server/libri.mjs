// Libri (sezione Libri di Capri): legge EPUB, PDF e TXT da una cartella del tablet, senza librerie esterne.
// EPUB = archivio zip: qui c'è un lettore zip minimo (directory centrale + inflate di Node) e un parser
// essenziale di container.xml, OPF, indice (nav.xhtml EPUB 3 o toc.ncx EPUB 2).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';

export const BOOK_EXT = /\.(epub|pdf|txt)$/i;

// ---------------------------------------------------------------- zip
export function zipOpen(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('archivio zip non valido');
  const count = buf.readUInt16LE(e + 10), off = buf.readUInt32LE(e + 16);
  const files = new Map(); let p = off;
  for (let k = 0; k < count && p + 46 <= buf.length; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24);
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nl).toString('utf8');
    files.set(name, { method, csize, size, lho });
    p += 46 + nl + xl + cl;
  }
  const lower = new Map([...files.keys()].map((n) => [n.toLowerCase(), n]));
  return {
    names: () => [...files.keys()],
    size: (n) => { const f = files.get(n) || files.get(lower.get(String(n).toLowerCase())); return f ? f.size : 0; },
    has: (n) => files.has(n) || lower.has(String(n).toLowerCase()),
    read(n) {
      const f = files.get(n) || files.get(lower.get(String(n).toLowerCase()));
      if (!f) return null;
      const h = f.lho; if (buf.readUInt32LE(h) !== 0x04034b50) throw new Error('voce zip rovinata');
      const start = h + 30 + buf.readUInt16LE(h + 26) + buf.readUInt16LE(h + 28), raw = buf.subarray(start, start + f.csize);
      if (f.method === 0) return Buffer.from(raw);
      if (f.method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: 200 * 1048576 });
      throw new Error('compressione zip non supportata');
    },
  };
}

// ---------------------------------------------------------------- xml essenziale
const ent = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const attr = (tag, a) => { const m = tag.match(new RegExp(`\\s${a}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')); return m ? (m[2] ?? m[3]) : null; };
const tags = (xml, name) => xml.match(new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>`, 'gi')) || [];
const inner = (xml, name) => { const m = xml.match(new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, 'i')); return m ? m[1] : ''; };
const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
export function joinPath(base, rel) {
  rel = decodeURIComponent(String(rel || '').split('#')[0]);
  const parts = (rel.startsWith('/') ? rel.slice(1) : dirOf(base) + rel).split('/'), out = [];
  for (const x of parts) { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); }
  return out.join('/');
}

export function epubParse(buf) {
  const z = zipOpen(buf);
  const cont = (z.read('META-INF/container.xml') || Buffer.alloc(0)).toString('utf8');
  let opfPath = attr(tags(cont, 'rootfile')[0] || '', 'full-path');
  if (!opfPath) opfPath = z.names().find((n) => /\.opf$/i.test(n));
  if (!opfPath) throw new Error('EPUB senza OPF');
  const opf = z.read(opfPath).toString('utf8');
  const meta = inner(opf, 'metadata');
  const title = ent(inner(meta, 'title')) || '', author = ent(inner(meta, 'creator')) || '', lang = ent(inner(meta, 'language')) || '';
  const man = new Map();
  for (const t of tags(opf, 'item')) { const id = attr(t, 'id'), href = attr(t, 'href'); if (id && href) man.set(id, { href: joinPath(opfPath, href), type: attr(t, 'media-type') || '', props: attr(t, 'properties') || '' }); }
  const spine = [];
  for (const t of tags(inner(opf, 'spine'), 'itemref')) { const it = man.get(attr(t, 'idref')); if (it && attr(t, 'linear') !== 'no') spine.push(it.href); }
  if (!spine.length) for (const t of tags(inner(opf, 'spine'), 'itemref')) { const it = man.get(attr(t, 'idref')); if (it) spine.push(it.href); }
  // copertina: properties="cover-image" (EPUB 3), <meta name="cover" content="id"> (EPUB 2), oppure un'immagine chiamata cover
  let cover = [...man.values()].find((x) => /cover-image/.test(x.props));
  if (!cover) { const mc = tags(meta, 'meta').find((t) => attr(t, 'name') === 'cover'); if (mc) cover = man.get(attr(mc, 'content')); }
  if (!cover) cover = [...man.values()].find((x) => /^image\//.test(x.type) && /cover/i.test(x.href));
  // indice
  const idx = (href) => spine.indexOf(joinPath('', href));
  let toc = [];
  const nav = [...man.values()].find((x) => /\bnav\b/.test(x.props));
  if (nav && z.has(nav.href)) {
    const x = z.read(nav.href).toString('utf8');
    const navs = x.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi) || [];
    const tocNav = navs.find((n) => /epub:type\s*=\s*["'][^"']*\btoc\b/i.test(n)) || navs[0] || '';
    let depth = 0;
    for (const tok of tocNav.match(/<ol\b[^>]*>|<\/ol>|<a\b[^>]*>[\s\S]*?<\/a>/gi) || []) {
      if (/^<ol/i.test(tok)) depth++; else if (/^<\/ol/i.test(tok)) depth--;
      else { const h = attr(tok, 'href'); if (!h) continue; const full = joinPath(nav.href, h); toc.push({ t: ent(tok), i: idx(full), f: (h.split('#')[1] || ''), d: Math.max(0, depth - 1) }); }
    }
  }
  if (!toc.length) {
    const ncxId = attr(tags(opf, 'spine')[0] || '', 'toc'); const ncx = (ncxId && man.get(ncxId)) || [...man.values()].find((x) => /ncx/.test(x.type));
    if (ncx && z.has(ncx.href)) {
      const x = z.read(ncx.href).toString('utf8'); let depth = 0;
      for (const tok of x.match(/<navPoint\b[^>]*>|<\/navPoint>|<navLabel>[\s\S]*?<\/navLabel>|<content\b[^>]*>/gi) || []) {
        if (/^<navPoint/i.test(tok)) { depth++; toc.push({ t: '', i: -1, f: '', d: depth - 1 }); }
        else if (/^<\/navPoint/i.test(tok)) depth--;
        else if (/^<navLabel/i.test(tok)) { const last = toc[toc.length - 1]; if (last && !last.t) last.t = ent(tok); }
        else { const last = toc[toc.length - 1], h = attr(tok, 'src'); if (last && h && last.i < 0) { last.i = idx(joinPath(ncx.href, h)); last.f = h.split('#')[1] || ''; } }
      }
    }
  }
  toc = toc.filter((x) => x.t && x.i >= 0).slice(0, 2000);
  return { z, title, author, lang, spine, toc, cover: cover && z.has(cover.href) ? cover.href : null, opfPath };
}

// ---------------------------------------------------------------- TXT
export function txtDecode(buf) {
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) buf = buf.subarray(3);
  const s = buf.toString('utf8');
  if (!s.includes('�')) return s;
  return buf.toString('latin1'); // vecchi file di testo (Windows-1252/ISO-8859-1)
}
/* un TXT diviso in capitoli: righe «Capitolo …» / «CHAPTER …» se ci sono, altrimenti blocchi da ~25.000 caratteri */
export function txtChapters(text) {
  text = text.replace(/\r\n?/g, '\n');
  const re = /^(?:capitolo|chapter|parte|part|libro)\s+[\divxlcdm]+\b.*$/gim; const hits = [...text.matchAll(re)];
  let parts = [];
  if (hits.length >= 3) { let last = 0; for (const h of hits) { if (h.index > last) parts.push(text.slice(last, h.index)); last = h.index; } parts.push(text.slice(last)); parts = parts.filter((p) => p.trim()); }
  else { let i = 0; while (i < text.length) { let j = Math.min(text.length, i + 25000); if (j < text.length) { const k = text.indexOf('\n\n', j); j = k > 0 && k - j < 8000 ? k : j; } parts.push(text.slice(i, j)); i = j; } }
  return parts.map((p, n) => { const first = p.trim().split('\n')[0].trim(); return { t: hits.length >= 3 && first.length < 90 ? first : `Parte ${n + 1}`, body: p }; });
}

// ---------------------------------------------------------------- libreria
export function createLibrary({ dirs, cacheFile, coverDir, log = () => {} }) {
  let cache = {}; try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch (e) {}
  const open = new Map(); // id → {parsed, at} (ultimi libri aperti, in memoria)
  let list = null, listAt = 0, scanning = null;
  const idOf = (rel, size) => createHash('sha1').update(rel + '|' + size).digest('hex').slice(0, 16);
  async function walk(root, rel = '', depth = 0, out = []) {
    if (depth > 4) return out; let ents = [];
    try { ents = await fsp.readdir(path.join(root, rel), { withFileTypes: true }); } catch (e) { return out; }
    for (const d of ents) {
      if (d.name.startsWith('.')) continue; const r = rel ? rel + '/' + d.name : d.name;
      if (d.isDirectory()) await walk(root, r, depth + 1, out);
      else if (BOOK_EXT.test(d.name)) out.push({ root, rel: r });
    }
    return out;
  }
  async function scan(force) {
    if (list && !force && Date.now() - listAt < 60000) return list;
    if (scanning) return scanning;
    scanning = (async () => {
      const found = [], seen = new Set();
      for (const root of dirs) for (const f of await walk(root)) {
        const full = path.join(f.root, f.rel); let st; try { st = await fsp.stat(full); } catch (e) { continue; }
        if (st.size < 200) continue;
        const id = idOf(path.basename(f.rel).toLowerCase(), st.size); if (seen.has(id)) continue; seen.add(id);
        const ext = path.extname(f.rel).slice(1).toLowerCase();
        let c = cache[id];
        if (!c || c.mtime !== st.mtimeMs) {
          c = { mtime: st.mtimeMs, title: path.basename(f.rel).replace(BOOK_EXT, '').replace(/[_]+/g, ' ').trim(), author: '', cover: false, parts: 0 };
          if (ext === 'epub') {
            try {
              const b = epubParse(await fsp.readFile(full)); if (b.title) c.title = b.title; c.author = b.author; c.parts = b.spine.length;
              if (b.cover) { const img = b.z.read(b.cover); if (img && img.length < 15 * 1048576) { await fsp.mkdir(coverDir, { recursive: true }); await fsp.writeFile(path.join(coverDir, id), img); c.cover = true; c.coverType = /\.png$/i.test(b.cover) ? 'image/png' : /\.(gif)$/i.test(b.cover) ? 'image/gif' : /\.svg$/i.test(b.cover) ? 'image/svg+xml' : /\.webp$/i.test(b.cover) ? 'image/webp' : 'image/jpeg'; } }
            } catch (e) { c.err = e.message; log('Libro illeggibile:', f.rel, e.message); }
          } else {
            const m = c.title.match(/^(.+?)\s+-\s+(.+)$/); if (m) { c.author = m[1].trim(); c.title = m[2].trim(); }
          }
          cache[id] = c;
        }
        found.push({ id, file: full, rel: f.rel, ext, size: st.size, added: st.mtimeMs, title: c.title, author: c.author, cover: !!c.cover, parts: c.parts || 0, err: c.err || '' });
      }
      found.sort((a, b) => a.title.localeCompare(b.title, 'it'));
      list = found; listAt = Date.now();
      try { await fsp.writeFile(cacheFile, JSON.stringify(cache)); } catch (e) {}
      return found;
    })().finally(() => { scanning = null; });
    return scanning;
  }
  async function find(id) { let l = await scan(false); let b = l.find((x) => x.id === id); if (!b) { l = await scan(true); b = l.find((x) => x.id === id); } return b || null; }
  async function parsed(id) {
    const hit = open.get(id); if (hit) { hit.at = Date.now(); return hit.p; }
    const b = await find(id); if (!b) return null;
    let p;
    if (b.ext === 'epub') { const e = epubParse(await fsp.readFile(b.file)); p = { kind: 'epub', book: b, ...e }; }
    else if (b.ext === 'txt') { const ch = txtChapters(txtDecode(await fsp.readFile(b.file))); p = { kind: 'txt', book: b, title: b.title, author: b.author, chapters: ch, spine: ch.map((_, i) => 'parte-' + i), toc: ch.map((c, i) => ({ t: c.t, i, f: '', d: 0 })) }; }
    else p = { kind: 'pdf', book: b, title: b.title, author: b.author, spine: [], toc: [] };
    open.set(id, { p, at: Date.now() });
    if (open.size > 4) { const old = [...open.entries()].sort((a, c) => a[1].at - c[1].at)[0]; open.delete(old[0]); }
    return p;
  }
  return {
    scan, find, parsed,
    forget(id) { open.delete(id); delete cache[id]; list = null; },
    async index(id) {
      const p = await parsed(id); if (!p) return null;
      return { id, kind: p.kind, lang: p.lang || '', title: p.title || p.book.title, author: p.author || p.book.author, spine: p.spine.map((h, i) => ({ h, i })), toc: p.toc, n: p.spine.length,
        sz: p.spine.map((h, i) => (p.kind === 'txt' ? p.chapters[i].body.length : p.z ? p.z.size(h) : 1)) }; // peso di ogni capitolo, per la percentuale
    },
    async chapter(id, n) {
      const p = await parsed(id); if (!p) return null; n = Math.max(0, Math.min(p.spine.length - 1, n | 0));
      if (p.kind === 'txt') { const c = p.chapters[n]; return { n, href: p.spine[n], kind: 'txt', text: c.body }; }
      if (p.kind !== 'epub') return null;
      const href = p.spine[n], raw = p.z.read(href); return { n, href, kind: 'epub', html: raw ? raw.toString('utf8') : '' };
    },
    async resource(id, rel) {
      const p = await parsed(id); if (!p || p.kind !== 'epub') return null;
      const r = joinPath('', rel); if (!p.z.has(r)) return null; return { name: r, data: p.z.read(r) };
    },
    coverFile: (id) => path.join(coverDir, id),
  };
}
