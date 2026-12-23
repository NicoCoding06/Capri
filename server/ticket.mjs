// Azioni sui ticket dai pulsanti delle notifiche (23 dic): «Fatto» e «Rimanda». Funzioni pure, provate senza server.
// Stesse regole del sito (toggleDone, spawnNext, nextDue, snooze in src/app.js): tenerle uguali.
export const REP = { g1: 'ogni giorno', s1: 'ogni settimana', s2: 'ogni 2 settimane', m1: 'ogni mese', m3: 'ogni 3 mesi', m6: 'ogni 6 mesi', a1: 'ogni anno' };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addPeriod(day, n, u) {
  const d = new Date(day + 'T12:00:00'); n = +n || 1;
  if (u === 'g') d.setDate(d.getDate() + n); else if (u === 's') d.setDate(d.getDate() + 7 * n);
  else { const dd = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + (u === 'a' ? 12 * n : n)); d.setDate(Math.min(dd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  return iso(d);
}
export function nextDue(rep, from, today) {
  const u = rep[0], n = +rep.slice(1) || 1; let d = addPeriod(from || today, n, u);
  for (let i = 0; d < today && i < 500; i++) d = addPeriod(d, n, u);
  return d;
}
const dmy = (s) => String(s || '').split('-').reverse().join('/');
// il giorno dopo la scadenza (o dopo oggi, se è già passata): con «Il giorno prima» l'avviso arriva quando manca ancora un giorno
export const dopo = (due, today) => addPeriod(due > today ? due : today, 1, 'g');

// t = ticket com'è adesso, a = 'fatto' | 'rimanda', due = scadenza scritta nella notifica. Restituisce null se non c'è niente da fare
// (già completato, o già spostato da un altro dispositivo: due tocchi non lo spostano due volte), altrimenti { t, nuovo? }
export function azione(t, a, due, { today, now, num }) {
  if (!t || t.status === 'fatto') return null;
  const b = structuredClone(t); b.upd = now; b.notes = Array.isArray(b.notes) ? b.notes : [];
  if (a === 'rimanda') {
    if (!due || t.due !== due) return null;
    b.due = dopo(due, today); b.notes.push({ t: now, x: `Scadenza spostata dalla notifica: ${dmy(due)} → ${dmy(b.due)}` });
    return { t: b };
  }
  if (a !== 'fatto' || (due && t.due !== due)) return null;
  b.status = 'fatto'; b.doneAt = now; b.notes.push({ t: now, x: 'Ticket completato dalla notifica.' });
  let nuovo = null;
  if (b.rep && REP[b.rep] && !b.repSpawned) {
    b.repSpawned = true;
    nuovo = { title: b.title, cat: b.cat || '', urg: b.urg || 2, status: 'aperto', due: nextDue(b.rep, b.due, today), desc: b.desc || '', att: [], rep: b.rep,
      notes: [{ t: now, x: `Ricreato dal ticket #${b.num} (si ripete ${REP[b.rep]}).` }], created: now, upd: now, num };
    if (b.links && b.links.length) nuovo.links = structuredClone(b.links);
  }
  return { t: b, nuovo };
}
