/* ================= GIRI DEL 27 DIC: disegni con dati veri, uguali in tutti gli stili =================
   Le classi di qui stanno dentro contenitori .nk (gli stili non le ritoccano); regole in src/giri/giri.css. */

/* ---------- Menu: ogni riquadro ha un piccolo disegno che dice come stanno le cose, prima di leggere ---------- */
const hvH=(t,n)=>{let h=11;for(const c of String(t))h=(h*33+c.charCodeAt(0))>>>0;return h%n;};
const hvMin=t=>{const [h,m]=String(t||'').split(':').map(Number);return h*60+(m||0);};
function hmViz(k){let x='';try{
  if(k==='oggi'){const td=isoDay(),d=new Date(),p=m=>Math.max(0,Math.min(100,(m-360)/10.8)),now=p(d.getHours()*60+d.getMinutes());
    const ev=evList().filter(e=>e.date===td&&e.time).map(e=>[hvMin(e.time),'#3b82c4']),tk=S.tickets.filter(t=>t.status!=='fatto'&&t.due===td&&t.time).map(t=>[hvMin(t.time),URG[t.urg||2].c]);
    x=`<span class="hv-d"><i style="width:${now}%"></i>${[...ev,...tk].map(([m,c])=>`<u style="left:${p(m)}%;--c:${cc(c)}"></u>`).join('')}<b style="left:${now}%"></b></span>`;}
  else if(k==='ticket'){const a=S.tickets.filter(t=>t.status!=='fatto');x=`<span class="hv-t">${[4,3,2,1].map(u=>{const n=a.filter(t=>(t.urg||2)===u).length;return n?`<i style="flex:${n};--c:${cc(URG[u].c)}">${n}</i>`:'';}).join('')||'<i class="z"></i>'}</span>`;}
  else if(k==='calendario'){const a=isoDay(),e=new Date();e.setDate(e.getDate()+6);const ev=calEvents(a,isoDay(e));x=`<span class="hv-c">${[0,1,2,3,4,5,6].map(i=>{const d=new Date();d.setDate(d.getDate()+i);const l=ev[isoDay(d)]||[];return `<i class="${i?'':'now'}">${l.slice(0,3).map(y=>`<u style="--c:${y.k==='t'?y.c:cc(y.c)}"></u>`).join('')}</i>`;}).join('')}</span>`;}
  else if(k==='quaderni'){const l=[...S.notes.map(n=>({id:n.id,u:n.upd||0,c:n.color||'#22D3EE'})),...S.diary.filter(y=>!dAuto(y)).map(y=>({id:y.id,u:y.upd||y.created||0,c:dcatCol(y.cat)}))].sort((a,b)=>b.u-a.u).slice(0,10);x=`<span class="hv-q">${l.map(y=>`<i style="height:${58+hvH(y.id,5)*10}%;--c:${cc(esc(y.c))}"></i>`).join('')}</span>`;}
  else if(k==='libri'){const b=[...(CACHE.libri||new Map()).values()].filter(y=>y&&y.t&&!y.fin).sort((p,q)=>(q.at||0)-(p.at||0))[0];x=b?`<span class="hv-l"><i style="width:${Math.round((b.tot||0)*100)}%"></i><em>${Math.round((b.tot||0)*100)}%</em></span>`:`<span class="hv-q g">${[7,9,6,8,10,7,9,8].map(h=>`<i style="height:${h*10}%"></i>`).join('')}</span>`;}
  else if(k==='musica'){const c=MU.qi>=0&&MU.queue[MU.qi]&&MU.by&&MU.by[MU.queue[MU.qi]],s=c?c.t:'capri',on=c&&AU.src&&!AU.paused;x=`<span class="hv-m${on?' on':''}">${Array.from({length:16},(_,i)=>`<i style="height:${22+hvH(s+i,8)*11}%;animation-delay:-${i*.13}s"></i>`).join('')}</span>`;}
  else if(k==='fitness'){const f=ftGet(),w=ftWeek(f),t=ftDay();x=`<span class="hv-f">${w.days.map(d=>`<i class="${f.log[d]&&f.log[d].ok?'on':''}${(f.corsa[d]||[]).length?' run':''}${d===t?' now':''}"></i>`).join('')}</span>`;}
  else if(k==='risparmi'){const c=rsCfg(),m=rsMese(rsKey(isoDay(),c.giorno),c),al=(m.p&&m.p.al)||{},l=m.voci.filter(v=>al[v.id]),t=l.reduce((a,v)=>a+al[v.id],0);let g=0;x=`<span class="hv-p"><i style="background:${t?`conic-gradient(${l.map(v=>{const a=g;g+=al[v.id]/t*100;return `${esc(v.c)} ${a.toFixed(1)}% ${g.toFixed(1)}%`;}).join(',')})`:'currentColor'}"></i></span>`;}
  else if(k==='impostazioni')x=`<span class="hv-s">${SK_ALL.map(s=>`<i class="${s}${s===skGet()?' on':''}"></i>`).join('')}</span>`;
  else if(k==='rizzler')x=`<span class="hv-r">${[...'RIZZLER'].map((c,i)=>`<i style="transform:rotate(${[-8,6,-5,9,-7,5,-6][i]}deg)">${c}</i>`).join('')}</span>`;
  else if(k==='giochi')x=`<span class="hv-g">${['#245ca8','#b3262e','#1f7a48','#6d3f9c','#b85a14'].map(c=>`<i style="--c:${c}"></i>`).join('')}</span>`;
  }catch(e){}return x?`<span class="hv nk" aria-hidden="true">${x}</span>`:'';}

/* ---------- sezioni che Nico tiene nel Menu e nella barra del computer (Impostazioni) ---------- */
const MENU_X=[['calendario','Calendario'],['quaderni','Quaderni'],['libri','Libri'],['musica','Musica'],['fitness','Fitness'],['risparmi','Risparmi'],['rizzler','The Rizzler'],['giochi','Giochi']];
const menuOff=()=>new Set(((S.cfg||{}).menuOff||[]).filter(k=>MENU_X.some(m=>m[0]===k)));
function menuNav(){const o=menuOff();document.querySelectorAll('.nav a[data-nav]').forEach(a=>a.classList.toggle('n-off',o.has(a.dataset.nav)));}
async function menuSet(k){const o=menuOff();o.has(k)?o.delete(k):o.add(k);const c={...(S.cfg||{}),...cfg(),menuOff:[...o]};S.cfg=c;menuNav();renderImpostazioni();await put('config/main',c);}

/* ---------- Oggi: linea del giorno. Impegni e ticket con un'ora, il punto in cui sei e il tempo libero in mezzo ---------- */
const orLib=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+m%60+' min':''}`;
function giornoList(){const td=isoDay();return [...evList().filter(e=>e.date===td&&e.time).map(e=>({m:hvMin(e.time),f:e.end?hvMin(e.end):hvMin(e.time)+30,o:e.time,t:e.title,s:[e.end?'fino alle '+e.end:'',e.luogo].filter(Boolean).join(', '),c:cc('#3b82c4'),ev:e})),
  ...S.tickets.filter(t=>t.status!=='fatto'&&t.due===td&&t.time&&(!lavOn()||S.lavTutti||t.cat==='Lavoro')).map(t=>({m:hvMin(t.time),f:hvMin(t.time),o:t.time,t:t.title,s:'Ticket '+URG[t.urg||2].n.toLowerCase(),c:URG[t.urg||2].c,tk:t}))].sort((a,b)=>a.m-b.m);}
function giornoCard(card,A){const L=giornoList();if(!L.length)return '';const d=new Date(),n=d.getHours()*60+d.getMinutes();let h='',fine=0,messo=false;
  const ora=()=>{messo=true;return `<li class="gl-now"><time>${d.toTimeString().slice(0,5)}</time><span>Adesso</span></li>`;};
  for(const x of L){if(!messo&&n<x.m)h+=ora();const da=Math.max(fine,n);if(x.m-da>=45&&x.m>n&&(fine||messo))h+=`<li class="gl-lib"><span>${orLib(x.m-da)} ${x.m-da>=120||x.m-da<60?'liberi':'libera'}</span></li>`;
    h+=`<li class="${x.f<n?'gl-fu':x.m<=n?'gl-ora':''}" style="--c:${x.c}"><time>${esc(x.o)}</time><button type="button" data-oa="${A(()=>x.ev?eventModal(x.ev):ticketModal(x.tk))}"><b>${esc(x.t||'Senza titolo')}</b>${x.s?`<small>${esc(x.s)}</small>`:''}</button></li>`;fine=Math.max(fine,x.f);}
  if(!messo)h+=ora();return card('var(--cpp)','clock','La giornata',null,`<ol class="gl nk">${h}</ol>`);}

/* ---------- Ticket: categorie a colori, con quanti ce ne sono ---------- */
function tCatStrip(act){const el=$('#t-fcat');if(!el)return;const n={};for(const t of act)if(t.cat)n[t.cat]=(n[t.cat]||0)+1;const L=cfg().tcats.filter(c=>n[c.n]||c.n===S.tf.cat);
  el.hidden=L.length<2;const h=L.length<2?'':L.map(c=>`<button type="button" data-tc="${esc(c.n)}" aria-pressed="${S.tf.cat===c.n}" style="--c:${cc(esc(c.c))}">${esc(c.n)}<b>${n[c.n]||0}</b></button>`).join('');if(el._h!==h){const x=el.scrollLeft;el._h=h;el.innerHTML=h;el.scrollLeft=x;}}
{const el=$('#t-fcat');if(el)el.addEventListener('click',e=>{const b=e.target.closest('[data-tc]');if(!b)return;const c=b.dataset.tc;S.tf.cat=S.tf.cat===c?'':c;renderTickets();const x=[...el.children].find(y=>y.dataset.tc===c);if(x)x.focus({preventScroll:true});});}

/* ---------- Quaderni: riprendi da dove avevi lasciato (l'ultima cosa toccata negli ultimi 5 giorni, solo nell'elenco intero) ---------- */
function qRiprendi(){const el=$('#q-rip');if(!el)return;const f=S.nf,L=f.f==='tutte'&&!f.q&&!S.df.tag&&!f.fald?[...S.notes.map(n=>({u:+n.upd||0,t:n.title,b:n.body,c:n.color||'',o:()=>noteModal(n)})),...S.diary.filter(x=>!dAuto(x)).map(x=>({u:+x.upd||+x.created||0,t:x.title,b:x.body,c:dcatCol(x.cat),o:()=>diaryModal(x)}))].sort((a,b)=>b.u-a.u):[],x=L[0];
  if(!x||!(Date.now()-x.u<5*864e5)){el.innerHTML='';return;}
  const t=x.t||String(x.b||'').split('\n').find(Boolean)||'Senza titolo';el.innerHTML=`<button type="button"${x.c?` style="--c:${cc(esc(x.c))}"`:''}>${ico('note')}<span><small>Riprendi a scrivere, ${esc(relTime(x.u))}</small><b>${esc(t.slice(0,90))}</b></span></button>`;el.firstChild.onclick=x.o;}

/* ---------- The Rizzler: due settimane a colpo d'occhio, si vede subito dove manca l'indovinello ---------- */
function rzStrip(s){const h=new Set(s.ind.map(r=>r.giorno));return `<div class="rz-st" role="img" aria-label="Prossimi 14 giorni: ${Array.from({length:14},(_,i)=>rzPiu(s.oggi,i)).filter(d=>h.has(d)).length} con l’indovinello">${Array.from({length:14},(_,i)=>{const d=rzPiu(s.oggi,i);return `<i class="${h.has(d)?'on':''}${i?'':' now'}">${+d.slice(8)}</i>`;}).join('')}</div>`;}

/* ---------- Libri: tempo di lettura al giorno (doc libri/giorni {g:{giorno:minuti}}, ultimi 60) ---------- */
function rdTempo(){const t=Date.now()-(RD.tAt||0);RD.tAt=Date.now();if(t>1500&&t<300000)RD.sec=(RD.sec||0)+t/1000;}
function rdTempoSalva(){if(!(RD.sec>=30))return;const m=RD.sec/60;RD.sec=0;const g={...((lbProg('giorni')||{}).g||{})},d=isoDay();g[d]=Math.round(((g[d]||0)+m)*10)/10;for(const k of Object.keys(g).sort().slice(0,-60))delete g[k];put('libri/giorni',{g});}
function lbGiorni(){const g=(lbProg('giorni')||{}).g||{},D=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-13+i);return isoDay(d);}),v=D.map(d=>Math.round(g[d]||0)),mx=Math.max(20,...v),s=v.slice(-7).reduce((a,b)=>a+b,0);if(!v.some(Boolean))return '';
  let st=0;for(let i=13;i>=0;i--){if(v[i])st++;else if(i<13)break;}
  return `<div class="lb-gg nk"><div><b>${orLib(s)}</b><span>di lettura negli ultimi 7 giorni${st>1?`, ${st} giorni di fila`:''}</span></div><div class="lb-gb" role="img" aria-label="Minuti letti negli ultimi 14 giorni">${D.map((d,i)=>`<i class="${i===13?'now':''}" title="${esc(DAYF.format(new Date(d+'T12:00')))}: ${v[i]} min" style="height:${v[i]?Math.max(8,v[i]/mx*100):4}%"></i>`).join('')}</div></div>`;}

/* ---------- Musica: i brani senza copertina ne hanno una disegnata, sempre la stessa per lo stesso album ---------- */
const ART_C=[['#1D1A2F','#8BD450','#965FD4'],['#965FD4','#1D1A2F','#fff'],['#8BD450','#1D1A2F','#fff'],['#FF6FA8','#1D1A2F','#fff'],['#4FA8FF','#1D1A2F','#fff'],['#FFB01F','#1D1A2F','#fff'],['#FF5A52','#1D1A2F','#fff'],['#5FE0B5','#1D1A2F','#734F9A']];
/* lett: nel lettore solo viola e verde */
function muArt(s,lett){if(!s)return ico('music');const [a,b,c]=ART_C[lett?0:hvH(s,ART_C.length)],k=hvH(s+'k',6),r=hvH(s+'r',4)*90;
  const f=[`<circle cx="50" cy="50" r="36" fill="${b}"/><circle cx="50" cy="50" r="22" fill="${c}"/><circle cx="50" cy="50" r="8" fill="${a}"/>`,`<path d="M0 0H50V100H0Z" fill="${b}"/><circle cx="50" cy="50" r="26" fill="${c}"/>`,`<path d="M0 100A100 100 0 0 1 100 0V100Z" fill="${b}"/><path d="M50 100A50 50 0 0 1 100 50V100Z" fill="${c}"/>`,
    `<path d="M0 14H100V28H0ZM0 42H100V56H0ZM0 70H100V84H0Z" fill="${b}"/><circle cx="68" cy="50" r="20" fill="${c}"/>`,`<path d="M0 0L100 100H0Z" fill="${b}"/><path d="M50 0H100V50Z" fill="${c}"/>`,`<circle cx="0" cy="50" r="46" fill="${b}"/><circle cx="100" cy="50" r="46" fill="${c}"/>`][k];
  return `<svg class="mu-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${a}"/><g transform="rotate(${r} 50 50)">${f}</g></svg>`;}

/* ---------- Fitness: i record ---------- */
function ftRecord(f){const R=Object.entries(f.corsa||{}).flatMap(([d,l])=>(Array.isArray(l)?l:[]).map(r=>({...r,d})));const O=[],gg=d=>ftDate(d).toLocaleDateString('it-IT',{day:'numeric',month:'short'});
  const lu=R.filter(r=>+r.km).sort((a,b)=>b.km-a.km)[0],ve=R.filter(r=>+r.km>=1&&+r.min).sort((a,b)=>a.min/a.km-b.min/b.km)[0],tot=Object.values(f.log).filter(x=>x&&x.ok).length,km=R.reduce((s,r)=>s+(+r.km||0),0);
  if(lu)O.push([ftKm(lu.km)+' km','Corsa più lunga, '+gg(lu.d)]);if(ve)O.push([ftPace(ve).replace(' al km',''),'Passo migliore al km, '+gg(ve.d)]);if(tot)O.push([tot,plural(tot,'Allenamento in tutto','Allenamenti in tutto')]);if(km)O.push([ftKm(Math.round(km*10)/10)+' km','Corsi in tutto']);
  return O.length?`<h3 class="ft-rh">I tuoi record</h3><dl class="ft-rec nk">${O.map(([n,l])=>`<div><dt>${l}</dt><dd>${n}</dd></div>`).join('')}</dl>`:'';}
