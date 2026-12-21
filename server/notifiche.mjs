// Editor delle notifiche (21 dic): modelli di titolo e testo per ogni notifica push, salvati in config/main.notifiche.tpl.
// I segnaposto {nome}, {ora}… si riempiono con i dati veri. Regole:
// - una riga (o un pezzo di riga separato da « · ») che ha solo segnaposto vuoti sparisce, così «📍 {luogo}» non resta a metà;
// - «, {nome}» con il nome vuoto perde anche la virgola;
// - modello vuoto, troppo lungo o che produce un testo vuoto → si usa il predefinito (mai notifiche vuote).
// Solo testo semplice: niente HTML, niente caratteri di controllo.

export const NT_MAXT = 80, NT_MAXB = 400;

// segnaposto comuni a tutti i tipi
const COM = { nome: 'il tuo nome', ora: 'ora attuale (21:40)', data: 'data di oggi (lunedì 21 dicembre)' };

export const NT_TIPI = {
  bg: { n: '☕️ Buongiorno', t: '☕️ Buongiorno, {nome}', b: '{meteo}\n{frase}\n🎫 In scadenza oggi: {ticket_elenco}\n📅 {appuntamento}\n🏋 {scheda}',
    v: { meteo: 'meteo di oggi', frase: 'frase del giorno', ticket_oggi: 'quanti ticket scadono oggi', ticket_elenco: 'i ticket di oggi (fino a 3)', primo_ticket: 'il primo ticket di oggi',
      appuntamento: 'primo appuntamento di oggi', scheda: 'allenamento di oggi', giorni_diary: 'giorni di fila nel Diary' } },
  bn: { n: '🌙 Buonanotte', t: '🌙 Com\'è andata oggi?', b: 'Una riga basta. {serie}',
    v: { serie: '«🔥 3 giorni di fila…» oppure «La pagina è già pronta.»', giorni_diary: 'giorni di fila nel Diary', domani: 'giorni di fila se scrivi stasera', ticket_oggi: 'ticket ancora aperti con scadenza oggi' } },
  dom: { n: '🗞 Domenica sera', t: '🗞 La tua settimana', b: '✅ {ticket_chiusi}\n🏋 {allenamenti} allenamenti · 🏃 {km} km\n📖 {libro}\n{frase}',
    v: { ticket_chiusi: '«3 ticket chiusi» negli ultimi 7 giorni', allenamenti: 'allenamenti fatti / obiettivo', km: 'km di corsa della settimana', libro: 'libro letto in settimana', frase: 'frase della domenica', giorni_diary: 'giorni di fila nel Diary' } },
  tk: { n: '⏰ Promemoria ticket', t: '⏰ {titolo}', b: '{quando} · {descrizione}',
    v: { titolo: 'titolo del ticket', quando: '«Tra 15 minuti (alle 09:00)» o «Adesso, alle 09:00»', scadenza: 'ora del ticket (09:00)', descrizione: 'descrizione (corta)', priorita: 'priorità' } },
  ev: { n: '📅 Appuntamento', t: '📅 {titolo}', b: '{quando} · 📍 {luogo} · {note}',
    v: { titolo: 'nome dell\'appuntamento', quando: '«Tra 1 ora (alle 15:00)», «Oggi, tutto il giorno»…', inizio: 'ora dell\'appuntamento', luogo: 'luogo', note: 'note (corte)' } },
  ric: { n: '🎂 Ricorrenza', t: '{icona} {chi}', b: '{quando} · {anni}',
    v: { chi: 'nome della persona o della ricorrenza', icona: '🎂, 💍 o 📌 secondo il tipo', quando: '«Oggi» o «Tra 3 giorni»', anni: '«compie 30 anni»' } },
};
for (const x of Object.values(NT_TIPI)) x.v = { ...COM, ...x.v };

// testo semplice: niente tag, niente caratteri di controllo (tranne a capo), spazi in fila ridotti
export const ntClean = (s, max) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/\r/g, '').slice(0, max);

const PH = /\{([a-z_]{1,20})\}/g;
function fill(tpl, vars) {
  const val = (k) => (vars[k] == null ? '' : String(vars[k]).trim());
  const lines = [];
  for (const line of String(tpl).split('\n')) {
    const segs = [];
    for (const seg of line.split(' · ')) {
      const keys = [...seg.matchAll(PH)].map((m) => m[1]).filter((k) => k in vars); // un segnaposto sconosciuto sparisce (l'editor lo segnala)
      if (keys.length && keys.every((k) => !val(k))) continue; // pezzo con soli segnaposto vuoti
      const out = seg.replace(/,\s*\{([a-z_]{1,20})\}/g, (m, k) => (val(k) ? ', ' + val(k) : '')).replace(PH, (m, k) => val(k)).trim();
      if (out) segs.push(out);
    }
    const l = segs.join(' · ').replace(/[ \t]+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim(); // «Ehi {nome}, …» senza nome → «Ehi, …»
    if (l) lines.push(l);
  }
  return lines.join('\n');
}
const okTpl = (s, max) => typeof s === 'string' && s.trim() && s.length <= max * 2;

// k = tipo, vars = valori, tpl = {t, b} scelti da Nico (anche bozza non salvata). Restituisce {title, body} mai vuoti
export function ntRender(k, vars, tpl) {
  const d = NT_TIPI[k]; if (!d) return null; tpl = tpl || {};
  let title = okTpl(tpl.t, NT_MAXT) ? ntClean(fill(tpl.t, vars), NT_MAXT).trim() : '';
  let body = okTpl(tpl.b, NT_MAXB) ? ntClean(fill(tpl.b, vars), NT_MAXB).trim() : '';
  if (!title) title = ntClean(fill(d.t, vars), NT_MAXT).trim() || d.n;
  if (!body) body = ntClean(fill(d.b, vars), NT_MAXB).trim() || 'Capri';
  return { title, body };
}

// modelli salvati, ripuliti (per il salvataggio dal sito)
export function ntTplOf(conf) {
  const n = ((conf || {}).notifiche || {}).tpl || {}, o = {};
  for (const k of Object.keys(NT_TIPI)) { const x = n[k]; if (x && typeof x === 'object') o[k] = { t: typeof x.t === 'string' ? x.t.slice(0, NT_MAXT * 2) : '', b: typeof x.b === 'string' ? x.b.slice(0, NT_MAXB * 2) : '' }; }
  return o;
}
