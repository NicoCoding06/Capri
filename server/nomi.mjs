// Capri · pulizia dei nomi dei brani. Prima regole semplici (sicure e veloci), poi, se è attiva, l'IA locale per i casi dubbi.
// Non tocca i file: le correzioni finiscono in music/meta come quelle del riconoscimento.

const JUNK = [
  'official\\s*(music\\s*)?(video|audio|visuali[sz]er|lyric\\s*video|clip)?', 'video\\s*ufficiale', 'audio\\s*ufficiale', 'videoclip(\\s*ufficiale)?',
  'lyrics?(\\s*video)?', 'testo', 'con\\s*testo', 'audio', 'video', 'visuali[sz]er', 'hd', 'hq', '4k', '1080p', '720p', 'full\\s*(song|album)',
  'explicit', 'clean', 'free\\s*download', 'out\\s*now', 'prod\\.?\\s*by[^)\\]]*', 'official',
];
const JUNK_RE = new RegExp(`\\s*[\\(\\[【](?:${JUNK.join('|')})[^\\)\\]】]*[\\)\\]】]`, 'gi');
const TAIL_RE = /\s*(?:[|｜]|\/\/)\s*(?:official|video|audio|lyrics?|testo|hd)\b.*$/i; // «Titolo | Official Video»
const UNKNOWN = /^(artista sconosciuto|unknown( artist)?|sconosciuto|various|vari)$/i;

const tidy = (s) => String(s || '').replace(/_/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-–—.]+|[\s\-–—.]+$/g, '').trim();
const cleanArtist = (a) => tidy(String(a || '').replace(/\s*-\s*topic$/i, '').replace(/vevo$/i, '').replace(/\s*(official|ufficiale)$/i, ''));

export function cleanTitle(t) {
  let s = String(t || '');
  s = s.replace(/\.(mp3|m4a|flac|ogg|opus|wav|aac|webm)$/i, '');
  s = s.replace(/^\s*(?:track\s*)?\d{1,3}\s*[-–.)_]\s*(?=\S)/i, ''); // «01 - Titolo», «03. Titolo»
  for (let i = 0; i < 3; i++) s = s.replace(JUNK_RE, '');
  s = s.replace(TAIL_RE, '').replace(/\s*\(\s*\)|\s*\[\s*\]/g, '');
  return tidy(s);
}

// regole: restituisce {t,a} pulito e quanto è sicuro (alto = basta la regola, basso = meglio chiedere all'IA)
export function ruleClean(tr) {
  const a0 = String(tr.a || ''), t0 = String(tr.t || '');
  let a = UNKNOWN.test(a0.trim()) ? '' : cleanArtist(a0), t = cleanTitle(t0), dubbio = false;
  // «Artista - Titolo» dentro il titolo
  const m = t.match(/^(.{1,60}?)\s+[-–—]\s+(.{1,120})$/);
  if (m) {
    const [, x, y] = m;
    if (!a) { a = cleanArtist(x); t = cleanTitle(y); dubbio = true; } // potrebbe essere «Titolo - Artista»
    else if (x.toLowerCase().replace(/\s/g, '') === a.toLowerCase().replace(/\s/g, '')) t = cleanTitle(y);
    else if (y.toLowerCase().replace(/\s/g, '') === a.toLowerCase().replace(/\s/g, '')) t = cleanTitle(x);
    else { a = cleanArtist(x); t = cleanTitle(y); dubbio = true; } // il canale non coincide: di solito è un ricaricamento con «Artista vero - Titolo»
  }
  if (/^[a-z0-9\s]+$/.test(t) && t.length > 3) t = t.replace(/\b\w/g, (c) => c.toUpperCase()); // tutto minuscolo
  if (!t) t = t0;
  return { t, a: a || a0, dubbio };
}

export const IA_PROMPT = 'Ricevi il nome disordinato di una canzone (preso da un file o da YouTube). Rispondi con DUE righe esatte:\nTITOLO: il titolo della canzone\nARTISTA: l\'artista (con eventuali «feat.»)\nTogli scritte come Official Video, Lyrics, HD, numeri di traccia. Usa solo parole presenti nel testo ricevuto, non inventare nulla. Se l\'artista non c\'è scrivi ARTISTA: ?';

// l'IA può solo riordinare e tagliare: ogni parola che propone deve esserci già nel nome originale
const words = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
export function parseIA(out, tr) {
  const T = (out.match(/TITOLO:\s*(.+)/i) || [])[1], A = (out.match(/ARTISTA:\s*(.+)/i) || [])[1];
  if (!T) return null;
  const src = new Set(words(`${tr.a} ${tr.t}`)), ok = (s) => words(s).every((w) => src.has(w) || /^(feat|ft)$/.test(w));
  const t = cleanTitle(T), a = A && !/^\?|^nessun/i.test(A.trim()) ? cleanArtist(A) : '';
  if (!t || !ok(t) || (a && !ok(a))) return null;
  return { t, a };
}
