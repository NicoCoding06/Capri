// Capri · lettore di email (IMAP) senza librerie esterne.
// Serve a «email → ticket»: il tablet legge una casella dedicata e trasforma le email inoltrate in ticket.
import tls from 'node:tls';
import net from 'node:net';

// ------------------------------------------------------------------ client IMAP minimo
class Imap {
  constructor({ host, port = 993, plain = false, timeout = 30000 }) { Object.assign(this, { host, port, plain, timeout }); this.n = 0; this.buf = Buffer.alloc(0); this.wait = null; }
  connect() {
    return new Promise((ok, ko) => {
      const opt = { host: this.host, port: this.port, servername: this.host };
      this.s = this.plain ? net.connect(opt) : tls.connect(opt);
      this.s.setTimeout(this.timeout, () => this.s.destroy(new Error('il server email non risponde')));
      this.s.on('error', (e) => { if (this.wait) { const w = this.wait; this.wait = null; w.ko(e); } else ko(e); });
      this.s.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); this.pump(); });
      this.greet = { ok, ko };
    });
  }
  // legge la risposta: righe e «letterali» {n}
  pump() {
    if (this.greet) { const i = this.buf.indexOf('\r\n'); if (i < 0) return; const l = this.buf.subarray(0, i).toString(); this.buf = this.buf.subarray(i + 2); const g = this.greet; this.greet = null; /^\* (OK|PREAUTH)/i.test(l) ? g.ok() : g.ko(new Error('saluto IMAP inatteso: ' + l)); }
    while (this.wait) {
      const w = this.wait;
      if (w.lit != null) { if (this.buf.length < w.lit) return; w.parts.push(this.buf.subarray(0, w.lit)); this.buf = this.buf.subarray(w.lit); w.lit = null; continue; }
      const i = this.buf.indexOf('\r\n'); if (i < 0) return;
      const line = this.buf.subarray(0, i).toString('latin1'); this.buf = this.buf.subarray(i + 2);
      const m = line.match(/\{(\d+)\}$/);
      if (m) { w.lines.push(line); w.lit = +m[1]; continue; }
      if (line.startsWith('+') && w.onCont) { w.onCont(); continue; }
      if (line.startsWith(w.tag + ' ')) { this.wait = null; /^\S+ OK/i.test(line) ? w.ok({ lines: w.lines, parts: w.parts, status: line }) : w.ko(new Error(line.replace(/^\S+ (NO|BAD) ?/i, '').replace(/^\[[^\]]*\] ?/, '') || 'comando rifiutato')); continue; }
      w.lines.push(line);
    }
  }
  cmd(c) {
    return new Promise((ok, ko) => { const tag = 'C' + (++this.n); this.wait = { tag, ok, ko, lines: [], parts: [], lit: null }; this.s.write(tag + ' ' + c + '\r\n'); this.pump(); });
  }
  q(s) { return '"' + String(s).replace(/["\\]/g, (c) => '\\' + c) + '"'; }
  // password con lettere accentate o simboli: le mando come «letterale» UTF-8, il modo più sicuro
  loginLit(user, pass) {
    const u = Buffer.from(String(user)), p = Buffer.from(String(pass)), tag = 'C' + (++this.n);
    return new Promise((ok, ko) => {
      let step = 0;
      const send = () => { if (step === 0) this.s.write(`${tag} LOGIN {${u.length}}\r\n`); else if (step === 1) { this.s.write(u); this.s.write(` {${p.length}}\r\n`); } else if (step === 2) { this.s.write(p); this.s.write('\r\n'); } step++; };
      this.wait = { tag, ok, ko, lines: [], parts: [], lit: null, onCont: send };
      send();
    });
  }
  async login(user, pass) { if (/[^\x20-\x7e]/.test(user + pass)) return this.loginLit(user, pass); await this.cmd('LOGIN ' + this.q(user) + ' ' + this.q(pass)); }
  async close() { try { await this.cmd('LOGOUT'); } catch (e) {} try { this.s.end(); } catch (e) {} }
}

// ------------------------------------------------------------------ lettura delle email (MIME)
function decodeText(buf, charset) {
  const cs = String(charset || 'utf-8').toLowerCase().replace(/^(us-)?ascii$/, 'utf-8');
  try { return new TextDecoder(cs === 'latin1' ? 'iso-8859-1' : cs).decode(buf); } catch (e) { return buf.toString('utf8'); }
}
function qp(s, header) {
  if (header) s = s.replace(/_/g, ' ');
  const out = []; s = s.replace(/=\r?\n/g, '');
  for (let i = 0; i < s.length; i++) { if (s[i] === '=' && /^[0-9A-F]{2}$/i.test(s.substr(i + 1, 2))) { out.push(parseInt(s.substr(i + 1, 2), 16)); i += 2; } else out.push(s.charCodeAt(i) & 255); }
  return Buffer.from(out);
}
export function words(s) { // =?utf-8?B?...?= e =?iso-8859-1?Q?...?=
  return String(s || '').replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, cs, enc, t) => decodeText(enc.toUpperCase() === 'B' ? Buffer.from(t, 'base64') : qp(t, true), cs));
}
function headers(raw) {
  const h = {}; raw.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/).forEach((l) => { const i = l.indexOf(':'); if (i > 0) { const k = l.slice(0, i).trim().toLowerCase(); if (!(k in h)) h[k] = l.slice(i + 1).trim(); } });
  return h;
}
function param(v, name) { const m = String(v || '').match(new RegExp(name + '\\*?=\\s*(?:"([^"]*)"|([^;\\s]+))', 'i')); if (!m) return ''; let x = m[1] ?? m[2]; const ext = x.match(/^([^']*)'[^']*'(.*)$/); return ext ? decodeText(Buffer.from(decodeURIComponent(ext[2]), 'latin1'), ext[1]) : words(x); }
function body(buf, h) {
  const te = String(h['content-transfer-encoding'] || '').toLowerCase();
  if (te === 'base64') return Buffer.from(buf.toString('latin1').replace(/[^A-Za-z0-9+/=]/g, ''), 'base64');
  if (te === 'quoted-printable') return qp(buf.toString('latin1'));
  return buf;
}
function walk(buf, out) {
  const i = buf.indexOf('\r\n\r\n') >= 0 ? buf.indexOf('\r\n\r\n') : buf.indexOf('\n\n');
  const sep = buf.indexOf('\r\n\r\n') >= 0 ? 4 : 2;
  const h = headers(buf.subarray(0, i < 0 ? buf.length : i).toString('latin1'));
  const raw = i < 0 ? Buffer.alloc(0) : buf.subarray(i + sep);
  const ct = String(h['content-type'] || 'text/plain').toLowerCase(), type = ct.split(';')[0].trim();
  if (!out.h) out.h = h;
  if (type.startsWith('multipart/')) {
    const b = param(h['content-type'], 'boundary'); if (!b) return out;
    const s = raw.toString('latin1').split('--' + b);
    for (const part of s.slice(1)) { if (part.startsWith('--')) break; walk(Buffer.from(part.replace(/^\r?\n/, ''), 'latin1'), out); }
    return out;
  }
  if (type === 'message/rfc822') { walk(body(raw, h), out); return out; }
  const disp = String(h['content-disposition'] || '').toLowerCase(), name = param(h['content-disposition'], 'filename') || param(h['content-type'], 'name');
  const data = body(raw, h);
  if ((type === 'text/plain' || type === 'text/html') && !/attachment/.test(disp) && !name) {
    const t = decodeText(data, param(h['content-type'], 'charset'));
    if (type === 'text/plain') out.text = out.text ? out.text + '\n' + t : t; else out.html = out.html ? out.html + t : t;
  } else if (data.length) out.files.push({ name: name || ('allegato.' + (type.split('/')[1] || 'bin')), type, data });
  return out;
}
function htmlToText(s) {
  return String(s).replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h\d)>/gi, '\n').replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
}
export function parseMail(buf) {
  const out = walk(buf, { files: [] }), h = out.h || {};
  const from = words(h.from || ''), addr = (from.match(/<([^>]+)>/) || [, from])[1].trim().toLowerCase();
  return { from, addr, subject: words(h.subject || '').trim(), date: h.date || '', id: h['message-id'] || '', text: (out.text || (out.html ? htmlToText(out.html) : '')).replace(/\r/g, '').trim(), files: out.files };
}

// ------------------------------------------------------------------ prende le email non lette
export async function fetchUnread({ host, port, user, pass, plain }, onMail, { max = 20 } = {}) {
  const c = new Imap({ host, port: +port || (plain ? 143 : 993), plain });
  await c.connect();
  try {
    await c.login(user, pass);
    const sel = await c.cmd('SELECT INBOX');
    const total = +((sel.lines.join('\n').match(/\* (\d+) EXISTS/) || [])[1] || 0);
    const r = await c.cmd('UID SEARCH UNSEEN');
    const uids = ((r.lines.find((l) => /^\* SEARCH/i.test(l)) || '').replace(/^\* SEARCH\s*/i, '').trim().split(/\s+/).filter(Boolean)).slice(0, max);
    let n = 0;
    for (const uid of uids) {
      const f = await c.cmd(`UID FETCH ${uid} (BODY.PEEK[])`);
      const raw = f.parts.length ? Buffer.concat(f.parts) : null;
      if (raw) { try { await onMail(parseMail(raw), uid); n++; } catch (e) { /* una email rovinata non ferma le altre */ } }
      await c.cmd(`UID STORE ${uid} +FLAGS (\\Seen)`);
    }
    return { total, read: n, unread: uids.length };
  } finally { await c.close(); }
}
export async function testLogin({ host, port, user, pass, plain }) {
  const c = new Imap({ host, port: +port || (plain ? 143 : 993), plain, timeout: 15000 });
  await c.connect();
  try { await c.login(user, pass); const s = await c.cmd('SELECT INBOX'); return { ok: true, total: +((s.lines.join('\n').match(/\* (\d+) EXISTS/) || [])[1] || 0) }; } finally { await c.close(); }
}
