// Capri · widget per iPhone (app Scriptable) — stile «Quaderno»: carta, china, giallo e tinte ad acquerello.
// Schermata Home: piccolo, medio, grande. Schermata di blocco: rettangolare, circolare, in linea.
// Mostra: prossimo ticket o appuntamento, ticket scaduti, giorni di fila del Diary, brano in ascolto, frase del giorno.
// Parametro del widget (facoltativo: tieni premuto il widget → Modifica widget → Parameter):
//   vuoto = chiaro/scuro come l'iPhone · «carta» = sempre carta chiara con grana · «notte» = sempre carta scura con grana
// Tocca il widget per aprire Capri.

const API = "__URL__/rest/v1/rpc/capri_api";
const KEY = "__KEY__";
const TOKEN = "__TOKEN__";
const SITE = "__SITE__";

const PARAM = String(args.widgetParameter || "").toLowerCase();
const MODE = /notte|scuro/.test(PARAM) ? "notte" : /carta|chiaro/.test(PARAM) ? "carta" : "auto";
const dyn = (l, d) => MODE === "carta" ? new Color(l) : MODE === "notte" ? new Color(d) : Color.dynamic(new Color(l), new Color(d));
// stesse tinte di src/shell.html (chiaro, scuro)
const C = {
  paper: dyn("#ebe7de", "#1a1917"), paper2: dyn("#e2ddd1", "#22201d"),
  ink: dyn("#1d1c1a", "#ebe7de"), mut: dyn("#5d5952", "#a8a398"),
  py: dyn("#f6d21b", "#f1cc2a"), pyt: dyn("#a57c00", "#f1cc2a"),
  cl: dyn("#5a7fa6", "#93b4d6"), mu: dyn("#8770c2", "#a796db"), qd: dyn("#a9773f", "#d3a56f"),
  pr: { 1: dyn("#3d8a45", "#6cc178"), 2: dyn("#d9a300", "#f0c229"), 3: dyn("#e0621c", "#f2873a"), 4: dyn("#cf2f2f", "#f2615b") }
};
const FRASI = ["Piove piano. Passerà.", "Anche oggi, un passo alla volta.", "Le cose piccole contano lo stesso.", "Il cielo non ha fretta. Nemmeno tu.",
  "Una pagina storta resta una pagina scritta.", "Va bene anche andare piano.", "Non tutto va finito oggi."];

async function load() {
  const r = new Request(API);
  r.method = "POST";
  r.timeoutInterval = 15;
  r.headers = { apikey: KEY, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_token: TOKEN, p_action: "riepilogo" });
  const j = await r.loadJSON();
  if (!j || j.message || j.code) throw new Error((j && j.message) || "risposta non valida");
  return j;
}

function utc(s) { const a = String(s).split("-"); return Date.UTC(+a[0], +a[1] - 1, +a[2]); }
function when(n, time) {
  const t = time ? " · " + time : "";
  return n < -1 ? "scaduto da " + (-n) + " gg" : n === -1 ? "scaduto ieri" : n === 0 ? "oggi" + t : n === 1 ? "domani" + t : "tra " + n + " gg";
}

function summary(d) {
  const today = d.oggi, dd = (s) => Math.round((utc(s) - utc(today)) / 864e5);
  const tk = (d.tickets || []).map((t) => ({ k: "t", title: t.title || "Ticket", n: t.due ? dd(t.due) : null, time: t.time || "", u: +t.urg || 2 }));
  const late = tk.filter((x) => x.n !== null && x.n < 0).sort((a, b) => a.n - b.n || b.u - a.u);
  const ev = (d.eventi || []).map((e) => ({ k: "e", title: e.title || "Appuntamento", n: dd(e.date), time: e.time || "" }));
  const key = (x) => x.n * 1440 + (x.time ? +x.time.slice(0, 2) * 60 + +x.time.slice(3) : (x.k === "e" ? 0 : 1439)) - (x.k === "t" ? x.u * 0.01 : 0);
  const coming = tk.filter((x) => x.n !== null && x.n >= 0).concat(ev.filter((x) => x.n >= 0)).sort((a, b) => key(a) - key(b));
  const nodue = tk.filter((x) => x.n === null).sort((a, b) => b.u - a.u);
  const list = coming.concat(nodue);
  const doy = Math.floor((utc(today) - utc(String(today).slice(0, 4) + "-01-01")) / 864e5);
  return { late, list, next: list[0] || null, open: tk.length, streak: +d.streak || 0, brano: d.brano || null, frase: d.frase || FRASI[(doy || 0) % FRASI.length] };
}

// ---------- disegno a matita
function paperImage(w, h, dark) {
  const dc = new DrawContext(); dc.size = new Size(w, h); dc.opaque = true; dc.respectScreenScale = true;
  dc.setFillColor(new Color(dark ? "#1a1917" : "#ebe7de")); dc.fillRect(new Rect(0, 0, w, h));
  // macchie d'acquerello (giallo in alto a destra, azzurro in basso a sinistra)
  const wash = (x, y, r, hex, a) => { for (let i = 0; i < 7; i++) { const k = r * (1 - i * 0.11); dc.setFillColor(new Color(hex, a)); dc.fillEllipse(new Rect(x - k + i * 2, y - k * 0.8 + i, k * 2, k * 1.6)); } };
  wash(w * 0.92, h * 0.05, Math.min(w, h) * 0.42, dark ? "#f1cc2a" : "#f6d21b", dark ? 0.035 : 0.05);
  wash(w * 0.05, h, Math.min(w, h) * 0.5, dark ? "#93b4d6" : "#5a7fa6", dark ? 0.03 : 0.035);
  // grana della carta
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0, n = Math.round(w * h / 26); i < n; i++) { dc.setFillColor(new Color(dark ? "#ffffff" : "#3c3022", 0.04 + rnd() * 0.07)); const s = 0.6 + rnd() * 1.1; dc.fillEllipse(new Rect(rnd() * w, rnd() * h, s, s)); }
  // righe del quaderno, appena accennate
  dc.setStrokeColor(new Color(dark ? "#ebe7de" : "#1d1c1a", 0.05)); dc.setLineWidth(0.6);
  for (let y = 34; y < h; y += 22) { const p = new Path(); p.move(new Point(10, y)); p.addLine(new Point(w - 10, y + (rnd() - 0.5))); dc.addPath(p); dc.strokePath(); }
  return dc.getImage();
}
// luna gialla a matita (come il logo di Capri)
function moon(sz) {
  const dc = new DrawContext(); dc.size = new Size(sz, sz); dc.opaque = false; dc.respectScreenScale = true;
  const m = sz * 0.08;
  dc.setFillColor(new Color("#f6d21b")); dc.fillEllipse(new Rect(m, m, sz - 2 * m, sz - 2 * m));
  dc.setStrokeColor(new Color("#1d1c1a", 0.85)); dc.setLineWidth(sz * 0.07);
  for (let i = 0; i < 2; i++) dc.strokeEllipse(new Rect(m + i * 0.6, m - i * 0.4, sz - 2 * m - i * 0.8, sz - 2 * m));
  dc.setFillColor(new Color("#1d1c1a", 0.18)); dc.fillEllipse(new Rect(sz * 0.52, sz * 0.3, sz * 0.14, sz * 0.12)); dc.fillEllipse(new Rect(sz * 0.32, sz * 0.56, sz * 0.1, sz * 0.09));
  return dc.getImage();
}

function txt(stack, s, size, color, opt) {
  opt = opt || {};
  const t = stack.addText(String(s));
  t.font = opt.serif ? new Font(opt.bold ? "Georgia-Bold" : opt.it ? "Georgia-Italic" : "Georgia", size)
    : opt.bold ? Font.boldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  t.textColor = color; t.lineLimit = opt.lines || 1; t.minimumScaleFactor = opt.min || 0.7;
  return t;
}
function chip(stack, s, color) {
  const c = stack.addStack(); c.setPadding(1, 6, 1, 6); c.cornerRadius = 7; c.borderWidth = 1; c.borderColor = color;
  txt(c, s, 10, color, { bold: true }); return c;
}
function itemRow(w, x) {
  const r = w.addStack(); r.centerAlignContent(); r.spacing = 5;
  const bar = r.addStack(); bar.size = new Size(3, 15); bar.cornerRadius = 1.5;
  bar.backgroundColor = x.k === "e" ? C.cl : (C.pr[x.u] || C.mut); // appuntamenti in azzurro acquerello, ticket col colore della priorità
  txt(r, (x.k === "e" ? "◷ " : "") + x.title, 13, C.ink, { serif: true });
  r.addSpacer();
  txt(r, x.n === null ? "senza data" : when(x.n, x.time), 11, x.n !== null && x.n < 0 ? C.pr[4] : x.n === 0 ? C.pyt : C.mut, { bold: x.n !== null && x.n <= 0 });
}
function header(w, fam, s) {
  const h = w.addStack(); h.centerAlignContent(); h.spacing = 5;
  const im = h.addImage(moon(36)); im.imageSize = new Size(14, 14);
  txt(h, "Capri", 13, C.ink, { serif: true, bold: true });
  h.addSpacer();
  if (s && s.late.length) chip(h, s.late.length + (s.late.length === 1 ? " scaduto" : " scaduti"), C.pr[4]);
  else if (fam !== "small") txt(h, new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }), 11, C.mut);
}
const streakTxt = (n) => n > 0 ? "✎ " + n + (n === 1 ? " giorno" : " giorni") + " di Diary" : "✎ scrivi una riga nel Diary";

function build(d, err, famIn) {
  const fam = famIn || config.widgetFamily || "medium";
  const w = new ListWidget();
  w.url = SITE + "#oggi";
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const lock = fam.indexOf("accessory") === 0;
  if (!lock) {
    const sz = { small: [170, 170], medium: [364, 170], large: [364, 382], extraLarge: [738, 382] }[fam] || [364, 170];
    if (MODE === "auto") { const g = new LinearGradient(); g.colors = [C.paper, C.paper2]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1); w.backgroundGradient = g; }
    else w.backgroundImage = paperImage(sz[0], sz[1], MODE === "notte");
    w.setPadding(14, 15, 12, 15);
  }
  if (err || !d) {
    if (fam === "accessoryInline") { w.addText("☾ Capri non risponde"); return w; }
    if (fam === "accessoryCircular") { w.addAccessoryWidgetBackground = true; const t = w.addText("☾?"); t.font = Font.boldSystemFont(18); t.centerAlignText(); return w; }
    if (lock) { const t = w.addText("☾ Capri non risponde"); t.font = Font.boldSystemFont(13); const e = w.addText(String(err || "")); e.font = Font.systemFont(10); e.lineLimit = 2; return w; }
    header(w, fam, null); w.addSpacer(8);
    txt(w, "Capri non risponde.", 15, C.ink, { serif: true, it: true });
    w.addSpacer(4);
    txt(w, err ? String(err) : "Nessun dato", 11, C.mut, { lines: 3 });
    w.addSpacer();
    txt(w, "Il tablet è acceso? Tailscale è attivo?", 10, C.pyt, { lines: 2 });
    return w;
  }
  const s = summary(d), nx = s.next;
  const nxTxt = nx ? (nx.k === "e" ? "◷ " : "") + nx.title : "Niente in arrivo";
  const nxWhen = nx ? (nx.n === null ? "senza data" : when(nx.n, nx.time)) : "";

  // ---------- schermata di blocco (i colori li decide l'iPhone)
  if (fam === "accessoryInline") {
    w.addText(s.late.length ? "☾ " + s.late.length + " scaduti" + (nx ? " · " + nx.title : "") : nx ? "☾ " + nx.title + " · " + nxWhen : s.brano ? "♪ " + s.brano.t : "☾ " + s.frase);
    return w;
  }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const late = s.late.length;
    const t = w.addText(String(late || s.streak)); t.font = Font.boldRoundedSystemFont(22); t.centerAlignText(); t.minimumScaleFactor = 0.6;
    const l = w.addText(late ? "scaduti" : "✎ giorni"); l.font = Font.systemFont(9); l.centerAlignText();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const h = w.addText("☾ " + nxTxt); h.font = Font.boldSystemFont(13); h.lineLimit = 1;
    if (nxWhen) { const t = w.addText(nxWhen); t.font = Font.systemFont(11); t.lineLimit = 1; }
    const b = w.addText((s.late.length ? s.late.length + " scaduti · " : "") + "✎ " + s.streak + " gg" + (s.brano ? " · ♪ " + s.brano.t : ""));
    b.font = Font.systemFont(11); b.lineLimit = 1; b.textOpacity = 0.85;
    return w;
  }

  // ---------- Home
  header(w, fam, s);
  w.addSpacer(fam === "small" ? 8 : 6);
  if (fam === "small") {
    txt(w, nx ? (nx.k === "e" ? "appuntamento" : "prossimo ticket") : "tutto fatto", 10, C.mut);
    w.addSpacer(2);
    txt(w, nx ? nx.title : "Niente in arrivo. Respira.", 16, C.ink, { serif: true, bold: true, lines: 3, min: 0.6 });
    if (nxWhen) { w.addSpacer(3); txt(w, nxWhen, 12, nx.n === 0 ? C.pyt : C.mut, { bold: nx.n === 0 }); }
    w.addSpacer();
    txt(w, s.brano ? "♪ " + s.brano.t : streakTxt(s.streak), 11, s.brano ? C.mu : C.qd, { bold: true });
    return w;
  }
  // medio e grande: scaduti in testa, poi i prossimi
  const n = fam === "medium" ? 3 : 8;
  const rows = s.late.slice(0, fam === "medium" ? 1 : 3).concat(s.list).slice(0, n);
  if (!rows.length) txt(w, "Niente in arrivo. Il quaderno è in pace.", 14, C.ink, { serif: true, it: true });
  rows.forEach((x) => { itemRow(w, x); w.addSpacer(fam === "medium" ? 4 : 6); });
  w.addSpacer();
  if (fam !== "medium" && s.brano) {
    const b = w.addStack(); b.centerAlignContent(); b.spacing = 6; b.setPadding(5, 8, 5, 8); b.cornerRadius = 9; b.backgroundColor = dyn("#e3dcef", "#2a2536");
    txt(b, "♪ in ascolto", 10, C.mu, { bold: true }); txt(b, s.brano.t + (s.brano.a ? " — " + s.brano.a : ""), 12, C.ink, { serif: true });
    w.addSpacer(8);
  }
  if (fam !== "medium") {
    const q = w.addStack(); q.spacing = 6; q.centerAlignContent();
    const line = q.addStack(); line.size = new Size(3, 28); line.backgroundColor = C.py; line.cornerRadius = 1.5;
    txt(q, s.frase, 13, C.pyt, { serif: true, it: true, lines: 2 });
    w.addSpacer(8);
  }
  const f = w.addStack(); f.centerAlignContent(); f.spacing = 8;
  txt(f, streakTxt(s.streak), 11, C.qd, { bold: true });
  f.addSpacer();
  if (fam === "medium") txt(f, s.brano ? "♪ " + s.brano.t : s.frase, 11, s.brano ? C.mu : C.pyt, { serif: !s.brano, it: !s.brano });
  else txt(f, s.open + (s.open === 1 ? " ticket aperto" : " ticket aperti"), 11, C.mut);
  return w;
}

let data = null, err = null;
try { data = await load(); } catch (e) { err = String(e.message || e); }

// Avviso se Capri (il tablet) non risponde da più di 20 minuti: una notifica sola, poi un'altra quando torna.
async function watch(ok) {
  if (!config.runsInWidget) return;
  const fm = FileManager.local(), f = fm.joinPath(fm.documentsDirectory(), "capri-stato.json");
  let st = {}; try { st = JSON.parse(fm.readString(f)); } catch (e) {}
  const now = Date.now();
  if (ok) {
    if (st.alerted) { const n = new Notification(); n.title = "Capri è di nuovo raggiungibile"; n.body = "Il tablet risponde di nuovo."; n.openURL = SITE; await n.schedule(); }
    st = { lastOk: now };
  } else {
    st.firstKo = st.firstKo || now;
    if (!st.alerted && now - st.firstKo > 20 * 60000) {
      const n = new Notification(); n.title = "Capri non risponde"; n.body = "Il tablet non risponde da più di 20 minuti. Controlla che sia acceso e che Tailscale sia attivo sull'iPhone."; n.openURL = SITE;
      await n.schedule(); st.alerted = true;
    }
  }
  fm.writeString(f, JSON.stringify(st));
}
try { await watch(!err); } catch (e) {}
if (config.runsInWidget) Script.setWidget(build(data, err));
else {
  // aperto dall'app Scriptable: anteprima della misura che scegli
  const a = new Alert(); a.title = "Capri Widget"; a.message = "Quale anteprima vuoi vedere?";
  ["Piccolo", "Medio", "Grande"].forEach((x) => a.addAction(x)); a.addCancelAction("Chiudi");
  const i = await a.presentSheet();
  if (i >= 0) { const wg = build(data, err, ["small", "medium", "large"][i]); await [() => wg.presentSmall(), () => wg.presentMedium(), () => wg.presentLarge()][i](); }
}
Script.complete();
