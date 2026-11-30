// Capri · podcast: ricerca con Podcast Index (catalogo aperto), lettura dei feed RSS. Nessuna libreria esterna.
import { createHash } from 'node:crypto';

const UA = 'Capri/1.2 ( https://github.com/NicoCoding06/Capri )';
const PI = process.env.CAPRI_PI_URL || 'https://api.podcastindex.org/api/1.0';

export async function searchPodcasts(q, key, secret) {
  const date = String(Math.floor(Date.now() / 1000));
  const auth = createHash('sha1').update(key + secret + date).digest('hex');
  const r = await fetch(`${PI}/search/byterm?q=${encodeURIComponent(q)}&max=20`, { headers: { 'User-Agent': UA, 'X-Auth-Date': date, 'X-Auth-Key': key, Authorization: auth }, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.status === 'false') throw new Error(j.description || 'Podcast Index non risponde (' + r.status + ')');
  return (j.feeds || []).filter((f) => f.url && !f.dead).map((f) => ({ url: f.url, title: f.title || '', author: f.author || f.ownerName || '', img: f.artwork || f.image || '', desc: strip(f.description || '').slice(0, 300), lang: f.language || '', n: f.episodeCount || 0 }));
}

const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ent[e.toLowerCase()] ?? m));
}
export function strip(s) { return decode(decode(String(s || '')).replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); }
function tag(x, name) { const m = x.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? decode(m[1]).trim() : ''; }
function attr(x, name, a) { const m = x.match(new RegExp(`<${name}\\s[^>]*${a}\\s*=\\s*["']([^"']+)["']`, 'i')); return m ? decode(m[1]) : ''; }
function dur(s) { s = String(s || '').trim(); if (!s) return 0; if (/^\d+$/.test(s)) return +s; const p = s.split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); }

export async function readFeed(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('il feed ha risposto ' + r.status);
  const xml = await r.text();
  if (!/<rss|<feed|<channel/i.test(xml.slice(0, 3000))) throw new Error('non è un feed di podcast');
  const head = xml.split(/<item[\s>]/i)[0];
  const show = {
    title: tag(head, 'title'), author: tag(head, 'itunes:author') || tag(head, 'author'),
    img: attr(head, 'itunes:image', 'href') || tag(tag(head, 'image'), 'url'), desc: strip(tag(head, 'description') || tag(head, 'itunes:summary')).slice(0, 600),
  };
  const items = (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, 40).map((it) => {
    const audio = attr(it, 'enclosure', 'url');
    const guid = tag(it, 'guid') || audio;
    return {
      id: createHash('sha1').update(guid || tag(it, 'title')).digest('hex').slice(0, 16),
      title: strip(tag(it, 'title')).slice(0, 300), date: Date.parse(tag(it, 'pubDate')) || 0, audio,
      type: attr(it, 'enclosure', 'type') || 'audio/mpeg', size: +attr(it, 'enclosure', 'length') || 0, dur: dur(tag(it, 'itunes:duration')),
      desc: strip(tag(it, 'content:encoded') || tag(it, 'description') || tag(it, 'itunes:summary')).slice(0, 4000),
    };
  }).filter((e) => /^https?:/i.test(e.audio));
  return { show, items };
}
