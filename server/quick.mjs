// Capri · scrittura veloce dei ticket (stessa logica di parseQuick in src/app.js: se cambi una, cambia anche l'altra)
/* scrittura veloce: «pagare bollo venerdì alle 15 !! #Auto» → scadenza, ora, urgenza, categoria e titolo pulito */
const QD_WD=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const QD_MO=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
export function parseQuick(text,cats,base){
  const now=base?new Date(base):new Date();now.setHours(12,0,0,0);
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const add=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return d;};
  let t=' '+String(text||'')+' ',due='',time='',urg=0,cat='',rep='';
  const cut=(re,fn)=>{const m=t.match(re);if(!m)return false;if(fn(m)===false)return false;t=t.replace(m[0],' ');return true;};
  const W='(?=[\\s.,;!?]|$)';
  // urgenza
  cut(/\s(?:urgente|urgentissimo|critic[oa])(?=\s)/i,()=>{urg=4;});
  cut(/\s!{2,}(?=\s)/,()=>{urg=4;})||cut(/\s!(?=\s)/,()=>{urg=urg||3;});
  cut(/\s(?:importante)(?=\s)/i,()=>{urg=urg||3;});
  // categoria
  cut(/\s#([\p{L}\p{N}_-]+)/u,m=>{const c=(cats||[]).find(c=>c.n.toLowerCase()===m[1].toLowerCase());if(!c)return false;cat=c.n;});
  // ripetizione
  cut(/\s(?:ogni|tutti i|tutte le)\s+(giorno|giorni|settimana|settimane|mese|mesi|anno|anni)/i,m=>{rep={giorno:'g1',giorni:'g1',settimana:'s1',settimane:'s1',mese:'m1',mesi:'m1',anno:'a1',anni:'a1'}[m[1].toLowerCase()];});
  // ora
  cut(/\s(?:alle|alle ore|ore|h)\s*(\d{1,2})(?:[:.,](\d{2}))?(?=[\s,;!]|$)/i,m=>{const h=+m[1],mi=+(m[2]||0);if(h>23||mi>59)return false;time=`${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;})
    ||cut(/\s(\d{1,2})[:.](\d{2})(?=\s)/,m=>{const h=+m[1],mi=+m[2];if(h>23||mi>59)return false;time=`${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;});
  cut(/\s(?:a |di )?(mattina|stamattina|pomeriggio|stasera|sera)(?=\s)/i,m=>{const w=m[1].toLowerCase();if(time){const h=+time.slice(0,2);if((/sera/.test(w)&&h>4||w==='pomeriggio'&&h>0)&&h<12)time=(h+12)+time.slice(2);if(/^sta/.test(w))due=iso(now);return;} /* 22 dic: «stasera alle 8» = 20:00 */
    time={mattina:'09:00',stamattina:'09:00',pomeriggio:'15:00',stasera:'20:00',sera:'20:00'}[w];if(/^sta/.test(w))due=due||iso(now);});
  // giorno
  const pre='\\s(?:entro\\s+|per\\s+|il\\s+|la\\s+|lo\\s+|giorno\\s+)?';
  /* 22 dic: prima le date scritte per intero, anche con il giorno davanti: «lunedì 12 gennaio» finiva al lunedì dopo */
  const wd='(?:(?:lunedi|lunedì|martedi|martedì|mercoledi|mercoledì|giovedi|giovedì|venerdi|venerdì|sabato|domenica|lun|mar|mer|gio|ven|sab|dom),?\\s+(?:il\\s+)?)?';
  cut(new RegExp(pre+wd+'(\\d{1,2})\\s+('+QD_MO.join('|')+'|gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)(?:\\s+(\\d{4}))?'+W,'i'),m=>{const mo=QD_MO.findIndex(x=>x.startsWith(m[2].toLowerCase().slice(0,3)));const d=new Date(m[3]?+m[3]:now.getFullYear(),mo,+m[1],12);if(d.getDate()!==+m[1])return false;if(!m[3]&&d<now)d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(new RegExp(pre+wd+'(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?'+W),m=>{let y=m[3]?+m[3]:now.getFullYear();if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1],12);if(d.getMonth()!==+m[2]-1)return false;if(!m[3]&&d<add(-1))d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(new RegExp(pre+'(oggi|stasera|stanotte)'+W,'i'),()=>{due=iso(now);})
  ||cut(new RegExp(pre+'(dopodomani)'+W,'i'),()=>{due=iso(add(2));})
  ||cut(new RegExp(pre+'(domani)'+W,'i'),()=>{due=iso(add(1));})
  ||cut(/\s(?:tra|fra)\s+(\d+|un|una|due|tre)\s+(giorn[oi]|settiman[ae]|mes[ei])(?=\s)/i,m=>{const n={un:1,una:1,due:2,tre:3}[m[1].toLowerCase()]||+m[1];const u=m[2][0].toLowerCase();if(u==='m'){const d=new Date(now.getFullYear(),now.getMonth()+n,1,12);d.setDate(Math.min(now.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));due=iso(d);}else due=iso(add(u==='s'?7*n:n));})
  ||cut(/\s(?:la\s+)?settimana\s+prossima(?=\s)|\s(?:la\s+)?prossima\s+settimana(?=\s)/i,()=>{due=iso(add(((8-now.getDay())%7)||7));})
  ||cut(new RegExp(pre+'(?:prossim[oa]\\s+)?(lunedi|lunedì|martedi|martedì|mercoledi|mercoledì|giovedi|giovedì|venerdi|venerdì|sabato|domenica|lun|mar|mer|gio|ven|sab|dom)(?:\\s+prossim[oa])?'+W,'i'),m=>{const w=m[1].toLowerCase().replace('i','ì').slice(0,3);const k=QD_WD.findIndex(x=>x.slice(0,3)===w.replace('ì','i')||x.startsWith(m[1].toLowerCase().replace(/i$/,'ì')));const idx=k>=0?k:QD_WD.findIndex(x=>x.slice(0,3)===m[1].toLowerCase().slice(0,3));if(idx<0)return false;let n=(idx-now.getDay()+7)%7;if(n===0)n=7;due=iso(add(n));})
  ||cut(new RegExp(pre+'(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?'+W),m=>{let y=m[3]?+m[3]:now.getFullYear();if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1],12);if(d.getMonth()!==+m[2]-1)return false;if(!m[3]&&d<add(-1))d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(/\s(?:entro\s+il|il)\s+(\d{1,2})(?=\s)(?!\s+(?:gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-z]*\s)/i,m=>{const n=+m[1];if(n<1||n>31)return false;for(let k=0;k<4;k++){const d=new Date(now.getFullYear(),now.getMonth()+k,n,12);if(d.getDate()===n&&d>=now){due=iso(d);return;}}return false;});
  if(time&&!due)due=iso(now);
  const title=t.replace(/\s+/g,' ').replace(/\s([,.;])/g,'$1').trim().replace(/[,;:\-–]+$/,'').trim();
  return{title:title?title[0].toUpperCase()+title.slice(1):'',due,time,urg,cat,rep,any:!!(due||time||urg||cat||rep)};
}
