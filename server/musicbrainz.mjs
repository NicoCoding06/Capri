// Capri · MusicBrainz, Cover Art Archive e AcoustID (servizi aperti e gratuiti).
// Ricevono solo titolo e artista (o l'impronta audio) di un brano: nessun dato personale.
import { spawn } from 'node:child_process';

const UA = 'Capri/1.2 ( https://github.com/NicoCoding06/Capri )';
const MB = process.env.CAPRI_MB_URL || 'https://musicbrainz.org/ws/2';
const CAA = process.env.CAPRI_CAA_URL || 'https://coverartarchive.org';
const ACOUSTID = process.env.CAPRI_ACOUSTID_URL || 'https://api.acoustid.org/v2/lookup';

// MusicBrainz chiede al massimo una richiesta al secondo
let last = 0;
async function slow() { const w = last + 1100 - Date.now(); if (w > 0) await new Promise((r) => setTimeout(r, w)); last = Date.now(); }
async function get(url, json = true) {
  await slow();
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: json ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(20000), redirect: 'follow' });
  if (r.status === 503) { await new Promise((x) => setTimeout(x, 3000)); return get(url, json); }
  if (!r.ok) throw new Error('MusicBrainz ' + r.status);
  return json ? r.json() : Buffer.from(await r.arrayBuffer());
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const lq = (s) => String(s || '').replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');

// sceglie la pubblicazione migliore: album ufficiale, la più vecchia (l'originale), con copertina
function pickRelease(rec) {
  const rels = (rec.releases || []).filter((r) => !r.status || r.status === 'Official');
  const score = (r) => { const t = (r['release-group'] || {})['primary-type']; const sec = (r['release-group'] || {})['secondary-types'] || [];
    return (t === 'Album' ? 3 : t === 'EP' ? 2 : t === 'Single' ? 1 : 0) - (sec.includes('Compilation') ? 2 : 0) - (sec.includes('Live') ? 3 : 0); };
  return rels.sort((a, b) => score(b) - score(a) || String(a.date || '9999').localeCompare(String(b.date || '9999')))[0] || (rec.releases || [])[0] || null;
}
export async function findRecording({ t, a, d }) {
  const title = String(t || '').trim(), artist = String(a || '').replace(/artista sconosciuto/i, '').trim();
  if (!title) return null;
  const q = `recording:"${lq(title)}"` + (artist ? ` AND artist:"${lq(artist)}"` : '');
  const j = await get(`${MB}/recording?query=${encodeURIComponent(q)}&fmt=json&limit=8`);
  const nt = norm(title), na = norm(artist);
  const ok = (j.recordings || []).filter((r) => (r.score || 0) >= 70 && norm(r.title) === nt && (!na || norm((r['artist-credit'] || []).map((x) => x.name).join(' ')).includes(na.split(' ')[0])));
  // stessa durata (±8 s) = più probabile che sia proprio quella versione
  ok.sort((x, y) => (d && x.length ? Math.abs(x.length / 1000 - d) : 99) - (d && y.length ? Math.abs(y.length / 1000 - d) : 99) || (y.score || 0) - (x.score || 0));
  const rec = ok[0]; if (!rec) return null;
  const rel = pickRelease(rec);
  return info(rec, rel);
}
function info(rec, rel) {
  return {
    mbid: rec.id, t: rec.title, a: (rec['artist-credit'] || []).map((x) => x.name + (x.joinphrase || '')).join('').trim(),
    al: rel ? rel.title : '', y: rel && rel.date ? String(rel.date).slice(0, 4) : '', release: rel ? rel.id : '', group: rel && rel['release-group'] ? rel['release-group'].id : '',
  };
}
// copertina ufficiale dall'archivio aperto delle copertine (500 px)
export async function coverArt(inf) {
  for (const u of [inf.group && `${CAA}/release-group/${inf.group}/front-500`, inf.release && `${CAA}/release/${inf.release}/front-500`].filter(Boolean)) {
    try { const b = await get(u, false); if (b.length > 2000) return b; } catch (e) { /* nessuna copertina per questa pubblicazione */ }
  }
  return null;
}

// ------------------------------------------------------------------ AcoustID: riconosce un brano dal suono
export function fpcalc(bin, file) {
  return new Promise((ok, ko) => {
    const p = spawn(bin, ['-json', '-length', '120', file], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
    const t = setTimeout(() => { p.kill('SIGKILL'); ko(new Error('impronta troppo lenta')); }, 60000);
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { clearTimeout(t); ko(e); });
    p.on('close', (c) => { clearTimeout(t); try { const j = JSON.parse(out); ok({ duration: Math.round(j.duration), fingerprint: j.fingerprint }); } catch (e) { ko(new Error(err.trim().split('\n').pop() || 'fpcalc non riuscito')); } });
  });
}
let alast = 0;
export async function acoustid(key, fp) {
  const w = alast + 350 - Date.now(); if (w > 0) await new Promise((r) => setTimeout(r, w)); alast = Date.now(); // massimo 3 al secondo
  const body = new URLSearchParams({ client: key, duration: String(fp.duration), fingerprint: fp.fingerprint, meta: 'recordings releasegroups releases compress', format: 'json' });
  const r = await fetch(ACOUSTID, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (j.status !== 'ok') throw new Error(j.error && j.error.message ? 'AcoustID: ' + j.error.message : 'AcoustID non risponde');
  const res = (j.results || []).filter((x) => x.score >= 0.75 && (x.recordings || []).length).sort((a, b) => b.score - a.score)[0];
  if (!res) return null;
  const rec = res.recordings.find((x) => x.title && (x.artists || []).length) || res.recordings[0];
  const groups = rec.releasegroups || [];
  const g = groups.find((x) => x.type === 'Album' && !(x.secondarytypes || []).includes('Compilation')) || groups[0];
  const rel = g && (g.releases || [])[0];
  return {
    score: res.score, mbid: rec.id, t: rec.title || '', a: (rec.artists || []).map((x) => x.name + (x.joinphrase || '')).join('').trim(),
    al: g ? g.title : '', y: rel && rel.date && rel.date.year ? String(rel.date.year) : '', group: g ? g.id : '', release: rel ? rel.id : '',
  };
}

// generi di un artista: etichette (tags) e generi votati dagli utenti di MusicBrainz, una sola ricerca per artista
export async function artistTags(name) {
  const q = encodeURIComponent(`artist:"${lq(name)}"`);
  const j = await get(`${MB}/artist?query=${q}&fmt=json&limit=5`);
  const want = norm(name);
  const a = (j.artists || []).filter((x) => (x.score || 0) >= 85 && (norm(x.name) === want || (x.aliases || []).some((y) => norm(y.name) === want)))[0];
  if (!a) return null;
  let tags = (a.tags || []).map((t) => ({ name: t.name, count: t.count || 1 }));
  if (!tags.length && a.id) { // la ricerca non porta sempre le etichette: chiedo la scheda dell'artista
    try { const d = await get(`${MB}/artist/${a.id}?inc=genres+tags&fmt=json`); tags = [...(d.genres || []), ...(d.tags || [])].map((t) => ({ name: t.name, count: t.count || 1 })); } catch (e) { /* niente */ }
  }
  return { mbid: a.id, name: a.name, country: a.country || '', tags };
}

// scheda di un artista (16 dic, pagine artista): tipo, paese, anni di attività e i suoi «release group» (album, EP, singoli con anno).
// Una ricerca + una o due pagine di elenco: al massimo 3 richieste, sempre a 1 al secondo (slow()).
export async function artistCard(name) {
  const want = norm(name); if (!want) return null;
  const j = await get(`${MB}/artist?query=${encodeURIComponent(`artist:"${lq(name)}"`)}&fmt=json&limit=5`);
  const a = (j.artists || []).filter((x) => (x.score || 0) >= 85 && (norm(x.name) === want || (x.aliases || []).some((y) => norm(y.name) === want)))[0];
  if (!a) return null;
  const ls = a['life-span'] || {}, rg = [];
  for (let off = 0; off < 200; off += 100) {
    const p = await get(`${MB}/release-group?artist=${a.id}&fmt=json&limit=100&offset=${off}`);
    for (const g of p['release-groups'] || []) rg.push({ id: g.id, t: g.title || '', y: String(g['first-release-date'] || '').slice(0, 4), tipo: g['primary-type'] || '', sec: g['secondary-types'] || [] });
    if (rg.length >= (p['release-group-count'] || 0) || !(p['release-groups'] || []).length) break;
  }
  return { mbid: a.id, name: a.name, type: a.type || '', country: a.country || '', area: (a.area || {}).name || '', begin: String(ls.begin || '').slice(0, 4), end: String(ls.end || '').slice(0, 4), ended: !!ls.ended, rg };
}
