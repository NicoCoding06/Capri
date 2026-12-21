// Capri · «Condividi su Capri» dall'iPhone (app Scriptable, foglio Condividi)
// Impostazioni dello script (⚙︎ in basso) → Share Sheet Inputs: attiva URLs, Text e Images.
// Da Safari, Foto, Note…: Condividi → Scriptable → Capri Condividi.
//   un link   → «Da leggere»
//   una foto  → una nota con la foto allegata, nel quaderno che scegli (o in Sparsi)
//   un testo  → ticket (scrittura veloce: «pagare bollo venerdì alle 15 !!») oppure nota, a scelta
// Usa la stessa chiave personale del widget: non condividere questo script.

const API = "__URL__/rest/v1/rpc/capri_api";
const FOTO = "__URL__/rest/v1/rpc/capri_foto";
const KEY = "__KEY__";
const TOKEN = "__TOKEN__";
const SITE = "__SITE__";

async function call(body) {
  const r = new Request(API);
  r.method = "POST";
  r.timeoutInterval = 20;
  r.headers = { apikey: KEY, "Content-Type": "application/json", "X-Capri": "1" };
  r.body = JSON.stringify(Object.assign({ p_token: TOKEN }, body));
  const j = await r.loadJSON();
  if (j && (j.message || j.code)) throw new Error(j.message || "errore");
  return j;
}
async function sendPhoto(img, quaderno, testo) {
  const q = "?quaderno=" + encodeURIComponent(quaderno || "") + "&testo=" + encodeURIComponent(testo || "");
  const r = new Request(FOTO + q);
  r.method = "POST";
  r.timeoutInterval = 60;
  r.headers = { apikey: KEY, "Content-Type": "image/jpeg", "X-Capri": "1", "X-Capri-Token": TOKEN };
  r.body = Data.fromJPEG(img, 0.85); // anche le foto HEIC arrivano qui come immagini: le mando in JPEG
  let j = null; try { j = await r.loadJSON(); } catch (e) {}
  const st = r.response && r.response.statusCode;
  if (!j || j.message || (st && st >= 400)) throw new Error((j && j.message) || "errore " + (st || ""));
  return j;
}

function done(msg, ok) {
  const n = new Notification(); n.title = ok ? "Capri ✓" : "Capri"; n.body = msg; n.openURL = SITE + "#oggi"; n.schedule();
  Script.setShortcutOutput(msg);
}
async function choose(title, msg, opts) {
  const a = new Alert(); a.title = title; if (msg) a.message = msg;
  opts.forEach((o) => a.addAction(o)); a.addCancelAction("Annulla");
  return await a.presentSheet();
}
async function askText(title, msg, def) {
  const a = new Alert(); a.title = title; a.message = msg; a.addTextField("(facoltativo)", def || "");
  a.addAction("Avanti"); a.addCancelAction("Annulla");
  return (await a.presentAlert()) === -1 ? null : a.textFieldValue(0);
}

const urls = (args.urls || []).map(String).filter((u) => /^https?:\/\//i.test(u));
const texts = (args.plainTexts || []).map(String).filter((t) => t.trim());
const images = (args.images || []).filter(Boolean);
const shared = args.shortcutParameter ? String(args.shortcutParameter) : "";
let text = texts.concat(shared ? [shared] : []).join("\n").trim();
const inLink = text.match(/https?:\/\/[^\s<>"]+/);
let link = urls[0] || (inLink ? inLink[0] : "");
const rest = text.replace(link, "").trim();

const CANCEL = new Error("annullato");
try {
  if (images.length) {
    let quaderni = [];
    try { quaderni = (await call({ p_action: "riepilogo" })).quaderni || []; } catch (e) {}
    const opts = ["Sparsi"].concat(quaderni);
    const i = await choose("In quale quaderno?", images.length === 1 ? "Una foto" : images.length + " foto", opts);
    if (i < 0) throw CANCEL;
    const caption = await askText("Titolo della nota", "Es. «Lavagna della riunione»", rest);
    if (caption === null) throw CANCEL;
    let n = 0;
    for (const img of images) { await sendPhoto(img, i === 0 ? "" : opts[i], caption); n++; }
    done((n === 1 ? "Foto messa" : n + " foto messe") + " in " + (i === 0 ? "Sparsi" : "«" + opts[i] + "»") + ".", true);
  } else if (link && !rest) {
    const r = await call({ p_action: "aggiungi", p_tipo: "link", p_testo: link, p_src: "condividi" });
    done(r && r.dup ? "Era già in «Da leggere»." : "Salvato in «Da leggere».", true);
  } else if (text) {
    const opts = (link ? ["Da leggere (il link)"] : []).concat(["Ticket", "Nota"]);
    const i = await choose("Condividi su Capri", text.length > 140 ? text.slice(0, 140) + "…" : text, opts);
    if (i < 0) throw CANCEL;
    const what = opts[i];
    if (what.indexOf("Da leggere") === 0) {
      const r = await call({ p_action: "aggiungi", p_tipo: "link", p_testo: link, p_src: "condividi" });
      done(r && r.dup ? "Era già in «Da leggere»." : "Salvato in «Da leggere».", true);
    } else if (what === "Ticket") {
      // la prima riga passa dalla scrittura veloce del server (giorno, ora, urgenza «!!», #categoria)
      const first = await askText("Nuovo ticket", "Puoi aggiungere «domani alle 15», «!!», «#Casa»", (rest || text).split("\n")[0].slice(0, 200));
      if (first === null || !first.trim()) throw CANCEL;
      const r = await call({ p_action: "aggiungi", p_tipo: "ticket", p_testo: first.trim(), p_src: "condividi" });
      done("Ticket " + (r && r.num ? "#" + r.num + " " : "") + "creato: " + first.trim(), true);
    } else {
      await call({ p_action: "aggiungi", p_tipo: "nota", p_testo: text, p_src: "condividi" });
      done("Nota salvata in Sparsi.", true);
    }
  } else {
    done("Non ho ricevuto niente da mettere in Capri: vanno link, testi e foto.", false);
  }
} catch (e) {
  if (e !== CANCEL) done("Non sono riuscito a salvarlo: " + (e.message || e), false);
}
Script.complete();
