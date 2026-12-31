/* ================= GIRI DEL 27 DIC: disegni con dati veri, uguali in tutti gli stili =================
   Le classi di qui stanno dentro contenitori .nk (gli stili non le ritoccano); regole in src/giri/giri.css. */

const hvH=(t,n)=>{let h=11;for(const c of String(t))h=(h*33+c.charCodeAt(0))>>>0;return h%n;}; /* numero fisso da un testo: copertine disegnate */
const hvMin=t=>{const [h,m]=String(t||'').split(':').map(Number);return h*60+(m||0);};

/* ---------- sezioni che Nico tiene nel Menu e nella barra del computer (Impostazioni) ---------- */
const MENU_X=[['calendario','Calendario'],['quaderni','Quaderni'],['libri','Libri'],['musica','Musica'],['fitness','Fitness'],['risparmi','Risparmi'],['rizzler','The Rizzler'],['giochi','Giochi'],['cubo','Cubo'],['ospite','OSPITE']];
const menuOff=()=>new Set(((S.cfg||{}).menuOff||[]).filter(k=>MENU_X.some(m=>m[0]===k)));
function menuNav(){const o=menuOff();document.querySelectorAll('.nav a[data-nav]').forEach(a=>a.classList.toggle('n-off',o.has(a.dataset.nav)));}
async function menuSet(k){const o=menuOff();o.has(k)?o.delete(k):o.add(k);const c={...(S.cfg||{}),...cfg(),menuOff:[...o]};S.cfg=c;menuNav();renderImpostazioni();await put('config/main',c);}

/* ---------- Oggi: linea del giorno. Solo impegni (i ticket con un'ora sono in «Da fare»), il punto in cui sei e il tempo libero in mezzo ---------- */
const orLib=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+m%60+' min':''}`;
function giornoList(){const td=isoDay();return [...evList().filter(e=>e.date===td&&e.time).map(e=>({m:hvMin(e.time),f:e.end?hvMin(e.end):hvMin(e.time)+30,o:e.time,t:e.title,s:[e.end?'fino alle '+e.end:'',e.luogo].filter(Boolean).join(', '),c:cc('#3b82c4'),ev:e}))].sort((a,b)=>a.m-b.m);}
function giornoCard(card,A){const L=giornoList();if(!L.length)return '';const d=new Date(),n=d.getHours()*60+d.getMinutes();let h='',fine=0,messo=false;
  const ora=()=>{messo=true;return `<li class="gl-now"><time>${d.toTimeString().slice(0,5)}</time><span>Adesso</span></li>`;};
  for(const x of L){if(!messo&&n<x.m)h+=ora();const da=Math.max(fine,n);if(x.m-da>=45&&x.m>n&&(fine||messo))h+=`<li class="gl-lib"><span>${orLib(x.m-da)} ${x.m-da>=120||x.m-da<60?'liberi':'libera'}</span></li>`;
    h+=`<li class="${x.f<n?'gl-fu':x.m<=n?'gl-ora':''}" style="--c:${x.c}"><time>${esc(x.o)}</time><button type="button" data-oa="${A(()=>eventModal(x.ev))}"><b>${esc(x.t||'Senza titolo')}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</button></li>`;fine=Math.max(fine,x.f);}
  if(!messo)h+=ora();return card('var(--cpp)','clock','La giornata',null,`<ol class="gl nk">${h}</ol>`);}

/* ---------- Ticket: categorie a colori, con quanti ce ne sono ---------- */
function tCatStrip(act){const el=$('#t-fcat');if(!el)return;const n={};for(const t of act)if(t.cat)n[t.cat]=(n[t.cat]||0)+1;const L=cfg().tcats.filter(c=>n[c.n]||c.n===S.tf.cat);
  el.hidden=L.length<2;const h=L.length<2?'':L.map(c=>`<button type="button" data-tc="${esc(c.n)}" aria-pressed="${S.tf.cat===c.n}" style="--c:${cc(esc(c.c))}">${esc(c.n)}<b>${n[c.n]||0}</b></button>`).join('');if(el._h!==h){const x=el.scrollLeft;el._h=h;el.innerHTML=h;el.scrollLeft=x;}}
{const el=$('#t-fcat');if(el)el.addEventListener('click',e=>{const b=e.target.closest('[data-tc]');if(!b)return;const c=b.dataset.tc;S.tf.cat=S.tf.cat===c?'':c;renderTickets();const x=[...el.children].find(y=>y.dataset.tc===c);if(x)x.focus({preventScroll:true});});}

/* ---------- The Rizzler: due settimane a colpo d'occhio, si vede subito dove manca l'indovinello ---------- */
function rzStrip(s){const h=new Set(s.ind.map(r=>r.giorno));return `<div class="rz-st" role="img" aria-label="Prossimi 14 giorni: ${Array.from({length:14},(_,i)=>rzPiu(s.oggi,i)).filter(d=>h.has(d)).length} con l’indovinello">${Array.from({length:14},(_,i)=>{const d=rzPiu(s.oggi,i);return `<i class="${h.has(d)?'on':''}${i?'':' now'}">${+d.slice(8)}</i>`;}).join('')}</div>`;}

/* ---------- Libri: tempo di lettura al giorno (doc libri/giorni {g:{giorno:minuti}}, ultimi 60) ---------- */
function rdTempo(){const t=Date.now()-(RD.tAt||0);RD.tAt=Date.now();if(t>1500&&t<300000)RD.sec=(RD.sec||0)+t/1000;}
function rdTempoSalva(){if(!(RD.sec>=30))return;const m=RD.sec/60;RD.sec=0;const g={...((lbProg('giorni')||{}).g||{})},d=isoDay();g[d]=Math.round(((g[d]||0)+m)*10)/10;for(const k of Object.keys(g).sort().slice(0,-60))delete g[k];put('libri/giorni',{g});}
function lbGiorni(){const g=(lbProg('giorni')||{}).g||{},D=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-13+i);return isoDay(d);}),v=D.map(d=>Math.round(g[d]||0)),mx=Math.max(20,...v),s=v.slice(-7).reduce((a,b)=>a+b,0);if(!v.some(Boolean))return '';
  let st=0;for(let i=13;i>=0;i--){if(v[i])st++;else if(i<13)break;}
  return `<div class="lb-gg nk"><div><b>${orLib(s)}</b><span>di lettura negli ultimi 7 giorni${st>1?`, ${st} giorni di fila`:''}</span></div><div class="lb-gb" role="img" aria-label="Minuti letti negli ultimi 14 giorni">${D.map((d,i)=>`<i class="${i===13?'now':''}" title="${esc(DAYF.format(new Date(d+'T12:00')))}: ${v[i]} min" style="height:${v[i]?Math.max(8,v[i]/mx*100):4}%"></i>`).join('')}</div></div>`;}

/* ---------- Musica: i brani senza copertina ne hanno una disegnata, sempre la stessa per lo stesso album ---------- */
const ART_C=['#1D1A2F','#8BD450','#965FD4'];
/* fuori dal lettore: tinte delle sezioni stese sulla carta, chiare e scure col tema (28 dic) */
const ART_S=['musica','libri','quaderni','fitness','calendario','oggi','ticket'];
/* lett: nel lettore solo viola e verde */
function muArt(s,lett){if(!s)return ico('music');const h=`var(--hs-${ART_S[hvH(s,ART_S.length)]})`,[a,b,c]=lett?ART_C:[`color-mix(in srgb,${h} 26%,var(--p1))`,h,'var(--ink)'],k=hvH(s+'k',6),r=hvH(s+'r',4)*90;
  const f=[`<circle cx="50" cy="50" r="36" style="fill:${b}"/><circle cx="50" cy="50" r="22" style="fill:${c}"/><circle cx="50" cy="50" r="8" style="fill:${a}"/>`,`<path d="M0 0H50V100H0Z" style="fill:${b}"/><circle cx="50" cy="50" r="26" style="fill:${c}"/>`,`<path d="M0 100A100 100 0 0 1 100 0V100Z" style="fill:${b}"/><path d="M50 100A50 50 0 0 1 100 50V100Z" style="fill:${c}"/>`,
    `<path d="M0 14H100V28H0ZM0 42H100V56H0ZM0 70H100V84H0Z" style="fill:${b}"/><circle cx="68" cy="50" r="20" style="fill:${c}"/>`,`<path d="M0 0L100 100H0Z" style="fill:${b}"/><path d="M50 0H100V50Z" style="fill:${c}"/>`,`<circle cx="0" cy="50" r="46" style="fill:${b}"/><circle cx="100" cy="50" r="46" style="fill:${c}"/>`][k];
  return `<svg class="mu-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" style="fill:${a}"/><g transform="rotate(${r} 50 50)">${f}</g></svg>`;}

/* ---------- Fitness: i record ---------- */
function ftRecord(f){const R=Object.entries(f.corsa||{}).flatMap(([d,l])=>(Array.isArray(l)?l:[]).map(r=>({...r,d})));const O=[],gg=d=>ftDate(d).toLocaleDateString('it-IT',{day:'numeric',month:'short'});
  const lu=R.filter(r=>+r.km).sort((a,b)=>b.km-a.km)[0],ve=R.filter(r=>+r.km>=1&&+r.min).sort((a,b)=>a.min/a.km-b.min/b.km)[0],tot=Object.values(f.log).filter(x=>x&&x.ok).length,km=R.reduce((s,r)=>s+(+r.km||0),0);
  if(lu)O.push([ftKm(lu.km)+' km','Corsa più lunga, '+gg(lu.d)]);if(ve)O.push([ftPace(ve).replace(' al km',''),'Passo migliore al km, '+gg(ve.d)]);if(tot)O.push([tot,plural(tot,'Allenamento in tutto','Allenamenti in tutto')]);if(km)O.push([ftKm(Math.round(km*10)/10)+' km','Corsi in tutto']);
  return O.length?`<h3 class="ft-rh">I tuoi record</h3><dl class="ft-rec nk">${O.map(([n,l])=>`<div><dt>${l}</dt><dd>${n}</dd></div>`).join('')}</dl>`:'';}
