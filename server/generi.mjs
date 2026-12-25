// Capri · generi musicali: da tag del file e MusicBrainz a una famiglia di genere fissa.
// Le famiglie sono poche e stabili, così playlist e statistiche restano leggibili.

// ordine = priorità: le più specifiche prima (trap prima di hip hop, metal prima di rock…)
export const FAM = [
  { k: 'trap', n: 'Trap e drill', c: '#8b5cf6', re: /\b(trap|drill|phonk|cloud rap|emo rap|rage)\b/ },
  { k: 'hiphop', n: 'Hip hop e rap', c: '#4d8dff', re: /\b(hip ?-?hop|rap|grime|boom ?bap|gangsta|rapper|g-funk|crunk)\b/ },
  { k: 'metal', n: 'Metal', c: '#b0b0b8', re: /\b(metal|metalcore|deathcore|thrash|doom|grindcore|djent|nu metal)\b/ },
  { k: 'punk', n: 'Punk', c: '#ff7a2e', re: /\b(punk|hardcore|emo|pop punk|ska punk|post-hardcore)\b/ },
  { k: 'house', n: 'House e techno', c: '#00e5b0', re: /\b(house|techno|tech house|deep house|uk garage|afro house|minimal techno)\b/ },
  { k: 'elettronica', n: 'Elettronica e dance', c: '#22d3ee', re: /\b(electro\w*|elettro\w*|edm|dance|trance|dubstep|drum ?(and|&|n) ?bass|dnb|jungle|synth\w*|eurodance|disco|idm|hardstyle|future bass|big room|breakbeat|club|rave|electronic)\b/ },
  { k: 'lofi', n: 'Lo-fi e chill', c: '#94a3b8', re: /\b(lo-?fi|chill\w*|ambient|downtempo|new age|meditat\w*|sleep|trip-?hop|chillhop)\b/ },
  { k: 'latin', n: 'Latin e reggaeton', c: '#ffd23f', re: /\b(reggaeton|latin\w*|salsa|bachata|cumbia|dembow|urbano|bossa ?nova|samba|tango|flamenco|merengue)\b/ },
  { k: 'reggae', n: 'Reggae', c: '#3dff9a', re: /\b(reggae|dancehall|ska|dub|rocksteady|afrobeats?|afropop|amapiano)\b/ },
  { k: 'rnb', n: 'R&B e soul', c: '#c084fc', re: /\b(r ?&? ?b|rnb|rhythm (?:and|&) blues|soul|funk|motown|gospel|neo soul|quiet storm|new jack swing)\b/ },
  { k: 'jazz', n: 'Jazz e blues', c: '#e0a458', re: /\b(jazz|blues|swing|bebop|big band|bossa)\b/ },
  { k: 'classica', n: 'Classica', c: '#f5f5f7', re: /\b(classical|classica|lirica|opera|baroque|barocc\w*|symphon\w*|sinfoni\w*|orchestr\w*|chamber|romantic era|contemporary classical|piano solo|neoclassical)\b/ },
  { k: 'colonne', n: 'Colonne sonore', c: '#7dd3fc', re: /\b(soundtrack|score|colonna sonora|colonne sonore|anime|video ?game|musical|showtunes|film|ost)\b/ },
  { k: 'cantautori', n: 'Cantautori', c: '#fb7185', re: /\b(cantautor\w*|singer-?songwriter|canzone d'autore|chanson|musica d'autore)\b/ },
  { k: 'folk', n: 'Folk e country', c: '#a3e635', re: /\b(folk|popolare|country|bluegrass|americana|celtic|acoustic|world)\b/ },
  { k: 'indie', n: 'Indie e alternative', c: '#ffb547', re: /\b(indie\w*|alternative|alt-?rock|shoegaze|post-?rock|dream pop|bedroom pop|grunge|britpop|garage rock|new wave|post-punk)\b/ },
  { k: 'rock', n: 'Rock', c: '#ff2d55', re: /\b(rock|rock ?n ?roll|rock & roll|hard rock|blues rock|prog\w*|psychedelic)\b/ },
  { k: 'pop', n: 'Pop', c: '#ff4fd8', re: /\b(pop|top 40|k-?pop|j-?pop|italo\w*|schlager|cantopop|europop|teen|ballad|adult contemporary|easy listening|musica leggera|italian|vocal)\b/ },
];
const BY = Object.fromEntries(FAM.map((f, i) => [f.k, { ...f, i }]));
export const famList = () => FAM.map(({ k, n, c }) => ({ k, n, c }));

/** Testo libero («Hip-Hop/Rap», «italian trap», «(17)») → chiave di famiglia o ''. */
export function family(raw) {
  const s = String(raw || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[_]+/g, ' ').trim();
  if (!s) return '';
  for (const f of FAM) if (f.re.test(s)) return f.k;
  return '';
}

/** Più etichette pesate [{name,count}] → la famiglia con più peso (a parità, la più specifica). */
export function pickFamily(tags) {
  const w = new Map();
  for (const t of tags || []) {
    const k = family(t.name); if (!k) continue;
    w.set(k, (w.get(k) || 0) + Math.max(1, +t.count || 1));
  }
  if (!w.size) return '';
  return [...w].sort((a, b) => b[1] - a[1] || BY[a[0]].i - BY[b[0]].i)[0][0];
}

/** Artista principale: stessa regola del sito (artMain in src/app.js). */
export const artMain = (a) => String(a || '').split(/\s+(?:feat\.?|ft\.?|featuring)\s+|\s*[,;]\s*|\s+[x×]\s+/i)[0].trim() || 'Artista sconosciuto';
