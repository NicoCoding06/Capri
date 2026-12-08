{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o??null));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const safeUrl=u=>/^https?:\/\//i.test(String(u||''))?String(u):'#';
const ico=(n,cls='')=>`<svg${cls?` class="${cls}"`:''}><use href="#i-${n}"/></svg>`;
const EUR=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'});
const eur=n=>typeof n==='number'&&isFinite(n)?EUR.format(n):'—';
const DFMT=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short',year:'numeric'});
const TFMT=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const toDate=v=>typeof v==='number'?new Date(v):new Date(String(v).length===10?v+'T12:00:00':v);
const fmtDate=v=>{if(!v)return'—';const d=toDate(v);return isNaN(d)?'—':DFMT.format(d);};
const fmtTime=v=>{if(!v)return'';const d=toDate(v);return isNaN(d)?'':TFMT.format(d);};
const isoDay=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmtSize=b=>!b?'':b<1024?b+' B':b<1048576?Math.round(b/1024)+' KB':(b/1048576).toFixed(1).replace('.',',')+' MB';
const extOf=n=>{const m=String(n||'').match(/\.([a-z0-9]{1,6})$/i);return m?m[1].toLowerCase():'file';};
const numIn=v=>{if(v===''||v==null)return null;return FX.parseNum(v);};
const plural=(n,a,b)=>n===1?a:b;
{const t=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(new Date());$$('[data-today]').forEach(e=>e.textContent=t[0].toUpperCase()+t.slice(1));}

const DEF={
  tcats:[{n:'Lavoro',c:'#4d8dff'},{n:'Casa',c:'#1fe08f'},{n:'Personale',c:'#ff4fd8'},{n:'Burocrazia',c:'#ffd60a'},{n:'Salute',c:'#ff6b6b'}],
  wcats:[{n:'Magic: The Gathering',c:'#ff8a1f'},{n:'Tech',c:'#4d8dff'},{n:'Videogiochi',c:'#a3ff12'},{n:'Casa',c:'#1fe08f'},{n:'Abbigliamento',c:'#ff4fd8'},{n:'Altro',c:'#9a9aa3'}],
  dcats:[{n:'Tecnico',c:'#4d8dff'},{n:'Strumenti e software',c:'#22d3ee'},{n:'Processi',c:'#ffb547'},{n:'Persone e clienti',c:'#ff4fd8'},{n:'Errori da evitare',c:'#ff2d55'},{n:'Idee',c:'#3dff9a'}],
  scats:[{n:'Spesa',c:'#1fe08f'},{n:'Casa e bollette',c:'#4d8dff'},{n:'Trasporti',c:'#ffd60a'},{n:'Ristoranti e bar',c:'#ff8a1f'},{n:'Svago',c:'#ff4fd8'},{n:'Magic',c:'#ff2d55'},{n:'Abbonamenti',c:'#22d3ee'},{n:'Salute',c:'#ff6b6b'},{n:'Abbigliamento',c:'#a78bfa'},{n:'Altro',c:'#9a9aa3'}]
};
const URG=[null,{n:'Bassa',c:'var(--u1)'},{n:'Media',c:'var(--u2)'},{n:'Alta',c:'var(--u3)'},{n:'Critica',c:'var(--u4)'}];
const STAT={aperto:'Aperto',corso:'In corso',attesa:'In attesa',fatto:'Completato'};
const PRIO=[null,{n:'Alta',c:'var(--u4)'},{n:'Media',c:'var(--u2)'},{n:'Bassa',c:'var(--u1)'}];
const um=u=>`<span class="um" aria-hidden="true">${[1,2,3,4].map(i=>`<i${i<=u?' class="on"':''}></i>`).join('')}</span>`;

const S={tickets:[],wish:[],sheets:[],cfg:null,loaded:{t:0,w:0,s:0},view:'ticket',
  tf:{status:'attivi',cat:'',urg:0,q:'',sort:'due',late:false,soon:false},
  wf:{status:'voglio',cat:'',q:'',sort:'prio'},
  as:null,g:{c:0,r:0,c2:0,r2:0},ed:null,redraw:null};
const cfg=()=>({tcats:(S.cfg&&S.cfg.tcats)||DEF.tcats,wcats:(S.cfg&&S.cfg.wcats)||DEF.wcats,scats:(S.cfg&&S.cfg.scats)||DEF.scats,dcats:(S.cfg&&S.cfg.dcats)||DEF.dcats,sbudget:(S.cfg&&S.cfg.sbudget)||null,name:(S.cfg&&S.cfg.name)||'',meteo:(S.cfg&&S.cfg.meteo)||null});
const catOf=(list,n)=>cfg()[list].find(c=>c.n===n);

/* ---------- ui helpers ---------- */
function toast(msg,kind='',act=null){const t=document.createElement('div');t.className='toast '+kind;t.textContent=msg;
  if(act){const b=document.createElement('button');b.type='button';b.className='toast-act';b.textContent=act.label;b.onclick=()=>{t.remove();act.fn();};t.append(b);}
  $('#toasts').append(t);setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),260);},act?7000:4800);}
let NETBAD=0;
function setSync(txt,kind){const s=$('#sync');s.textContent=txt;s.className='sync '+(kind||'');s.title=txt;
  const bad=kind==='err';if(bad&&!NETBAD){NETBAD=Date.now();netBar(true,txt);}else if(!bad&&NETBAD&&kind!=='busy'){const was=Date.now()-NETBAD;NETBAD=0;netBar(false);if(was>3000)toast('Di nuovo collegato','ok');}}
function netBar(on,txt){let b=document.getElementById('netbar');if(!on){if(b){b.classList.add('out');setTimeout(()=>b.remove(),300);}return;}
  if(!b){b=document.createElement('div');b.id='netbar';b.setAttribute('role','status');document.body.append(b);}b.className='';b.innerHTML=`<span class="nb-dot"></span>${esc(txt||'Senza collegamento')}<span class="mut"> · riprovo da solo</span>`;}
addEventListener('offline',()=>netBar(true,navigator.onLine?'Collegamento perso':'Sei offline'));addEventListener('online',()=>{if(!NETBAD)netBar(false);});
const OV=$('#ov'),DLG=$('#dlg');let onClose=null;
function openModal(html,{wide=false,close=null}={}){try{if(!(history.state&&history.state.cm))history.pushState({cm:1},'');}catch(e){}DLG.innerHTML=html;DLG.className='dlg'+(wide?' wide':'');OV.hidden=false;OV.scrollTop=0;document.body.classList.add('lock');onClose=close;S.redraw=null;const f=DLG.querySelector('[autofocus]');if(f&&matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus(),30);}
function uiAsk(msg,{input=null,ok='OK',cancel='Annulla',danger=false}={}){return new Promise(res=>{
  const w=document.createElement('div');w.className='uia';w.innerHTML=`<div class="uia-b" role="dialog" aria-modal="true"><p>${esc(msg).replace(/\n/g,'<br>')}</p>${input!==null?`<input class="uia-i" value="${esc(input)}" maxlength="120">`:''}<div class="uia-f"><button class="btn ghost" data-r="0" type="button">${esc(cancel)}</button><button class="btn ${danger?'danger':'pri'}" data-r="1" type="button">${esc(ok)}</button></div></div>`;
  document.body.append(w);const i=w.querySelector('.uia-i');setTimeout(()=>{if(i){i.focus();i.select();}else w.querySelector('[data-r="1"]').focus();},40);
  const done=v=>{w.classList.add('out');setTimeout(()=>w.remove(),220);document.removeEventListener('keydown',kd,true);res(v);};
  const kd=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();done(input!==null?null:false);}else if(e.key==='Enter'){e.stopPropagation();e.preventDefault();done(input!==null?i.value:true);}};document.addEventListener('keydown',kd,true);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)done(b.dataset.r==='1'?(input!==null?i.value:true):(input!==null?null:false));else if(e.target===w)done(input!==null?null:false);});});}
const uiConfirm=(msg,o={})=>uiAsk(msg,{ok:/elimin|togli|esci|disattiv/i.test(msg)?'Conferma':'OK',danger:/elimin|togli|esci|disattiv/i.test(msg),...o});
const uiPrompt=(msg,val='',o={})=>uiAsk(msg,{input:val||'',ok:'Salva',...o});
function closeModal(){if(OV.hidden)return;const c=onClose;onClose=null;try{if(c)c();}catch(e){console.error(e);}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){try{const g=OV.cloneNode(true);g.removeAttribute('id');g.querySelectorAll('[id],[autofocus],[name]').forEach(x=>{x.removeAttribute('id');x.removeAttribute('autofocus');x.removeAttribute('name');});g.querySelectorAll('audio,video').forEach(x=>x.remove());g.classList.add('ov-ghost');g.setAttribute('aria-hidden','true');document.body.append(g);setTimeout(()=>g.remove(),300);}catch(e){}}
  OV.hidden=true;DLG.innerHTML='';document.body.classList.remove('lock');S.redraw=null;
  setTimeout(()=>{if(OV.hidden&&history.state&&history.state.cm){CMBACK=true;history.back();}},0);}
let CMBACK=false;addEventListener('popstate',()=>{if(CMBACK){CMBACK=false;return;}if(!OV.hidden)closeModal();});
DLG.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeModal();});
document.addEventListener('keydown',e=>{if(OV.hidden)return;if(e.key==='Escape'){e.preventDefault();closeModal();}else if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){const b=DLG.querySelector('.mf .btn.pri');if(b){e.preventDefault();b.click();}}});
function armed(b,label='Conferma'){if(b.dataset.armed)return true;b.dataset.armed='1';const o=b.innerHTML;b.textContent=label;b.classList.add('warn');setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.innerHTML=o;b.classList.remove('warn');}},3500);return false;}
const errMsg=e=>(e&&(e.message||e.error_description||e.code))||'errore';

/* ---------- storage (Supabase) ---------- */
let SB=null,UID=null,EMAIL='';
const LOCAL=!!(window.CAPRI_CONFIG&&window.CAPRI_CONFIG.local); /* Capri Server sul tuo dispositivo */
const CACHE={tickets:new Map(),wishlist:new Map(),sheets:new Map(),config:new Map(),spese:new Map(),abbonamenti:new Map(),note:new Map(),diary:new Map(),push:new Map(),pushkeys:new Map(),pushstate:new Map()};
const SUBS={};
const wq={},pend={};let pendN=0;
function emit(coll){const fn=SUBS[coll];if(fn)fn([...(CACHE[coll]||new Map()).entries()].map(([id,data])=>({id,data})));}
function syncState(){if(pendN>0)setSync('Salvataggio…','warn');else setSync('Sincronizzato','ok');}
function queue(path,fn){
  pend[path]=(pend[path]||0)+1;pendN++;syncState();
  const p=(wq[path]||Promise.resolve()).then(fn).then(()=>true,e=>{toast('Salvataggio non riuscito: '+errMsg(e),'err');return false;}).finally(()=>{pend[path]--;pendN--;syncState();});
  wq[path]=p;return p;
}
function put(path,data){
  const[coll,id]=path.split('/');
  if(!SB||!UID){toast('Non sei collegato','err');return Promise.resolve(false);}
  (CACHE[coll]=CACHE[coll]||new Map()).set(id,clone(data));emit(coll);
  return queue(path,async()=>{const{error}=await SB.from('docs').upsert({user_id:UID,coll,id,data,updated_at:new Date().toISOString()});if(error)throw error;});
}
const TRASH={tickets:'Ticket',note:'Nota',diary:'Diary',playlists:'Playlist',habits:'Abitudine',letture:'Da leggere',ricorrenze:'Ricorrenza'};
function trashTitle(c,d){d=d||{};return d.title||d.name||d.nome||d.t||(d.text||d.body||'').slice(0,60)||'Senza titolo';}
function drop(path,opt={}){
  const[coll,id]=path.split('/');
  if(!SB||!UID)return Promise.resolve(false);
  if(TRASH[coll]&&!opt.hard&&CACHE[coll]&&CACHE[coll].get(id)){const data=CACHE[coll].get(id);put('cestino/'+coll+'~'+id,{coll,id,data,at:Date.now(),t:trashTitle(coll,data)});}
  if(CACHE[coll])CACHE[coll].delete(id);emit(coll);
  return queue(path,async()=>{const{error}=await SB.from('docs').delete().eq('user_id',UID).eq('coll',coll).eq('id',id);if(error)throw error;});
}
/* elimina con «Annulla» per qualche secondo; resta comunque nel cestino per 30 giorni */
async function dropUndo(path,msg){const[coll,id]=path.split('/');const ok=await drop(path);if(ok!==false)toast(msg,'ok',{label:'Annulla',fn:()=>trashRestore(coll+'~'+id)});return ok;}
async function trashRestore(key){const x=CACHE.cestino&&CACHE.cestino.get(key);if(!x){toast('Non è più nel cestino','err');return;}
  await put(x.coll+'/'+x.id,x.data);await drop('cestino/'+key);toast(`${TRASH[x.coll]||'Elemento'} ripristinato`,'ok');}
function trashPurge(){const m=CACHE.cestino;if(!m)return;const cut=Date.now()-30*864e5;
  for(const [k,x] of [...m]){if((x.at||0)<cut){if(x.coll==='tickets'&&x.data&&x.data.att)removeStored(x.data.att.map(a=>a.p));drop('cestino/'+k);}}}
function trashModal(){const L=[...(CACHE.cestino||new Map()).entries()].map(([k,x])=>({k,...x})).sort((a,b)=>b.at-a.at);
  openModal(`<div class="mh"><h2>${ico('trash')} Cestino</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <p class="mini" style="margin-top:0">Ticket, note, appunti, playlist e abitudini eliminati restano qui 30 giorni, poi spariscono da soli.</p>
    <div id="tr-l">${L.length?L.map(x=>{const left=Math.max(0,30-Math.floor((Date.now()-x.at)/864e5));return `<div class="tr-r"><div><small>${esc(TRASH[x.coll]||x.coll)} · ${relTime(x.at)} · ancora ${left} ${plural(left,'giorno','giorni')}</small><b>${esc(x.t||'Senza titolo')}</b></div><button class="btn sm" data-trr="${esc(x.k)}" type="button">Ripristina</button><button class="btn sm ghost danger" data-trd="${esc(x.k)}" type="button" aria-label="Elimina per sempre">${ico('trash')}</button></div>`;}).join(''):'<p class="empty-s">Il cestino è vuoto.</p>'}</div>
    ${L.length?`<div class="mf"><button class="btn ghost danger" id="tr-all" type="button">Svuota il cestino</button><span class="sp"></span><button class="btn" data-close type="button">Chiudi</button></div>`:''}`);
  $('#tr-l').addEventListener('click',async e=>{const r=e.target.closest('[data-trr]'),d=e.target.closest('[data-trd]');
    if(r){await trashRestore(r.dataset.trr);trashModal();}
    if(d){if(!armed(d,'Sicuro?'))return;const x=CACHE.cestino.get(d.dataset.trd);if(x&&x.coll==='tickets'&&x.data&&x.data.att)removeStored(x.data.att.map(a=>a.p));await drop('cestino/'+d.dataset.trd);trashModal();}});
  const all=$('#tr-all');if(all)all.onclick=async()=>{if(!armed(all,'Conferma: elimina tutto per sempre'))return;for(const x of L){if(x.coll==='tickets'&&x.data&&x.data.att)removeStored(x.data.att.map(a=>a.p));await drop('cestino/'+x.k);}closeModal();toast('Cestino svuotato','ok');};
}
function relTime(ms){const m=Math.round((Date.now()-ms)/6e4);if(m<1)return 'adesso';if(m<60)return `${m} min fa`;const h=Math.round(m/60);if(h<24)return `${h} ${plural(h,'ora','ore')} fa`;const d=Math.round(h/24);return d===1?'ieri':`${d} giorni fa`;}
async function loadAll(){
  const rows=[];
  for(let from=0;;from+=1000){
    const{data,error}=await SB.from('docs').select('coll,id,data').eq('user_id',UID).order('coll').order('id').range(from,from+999);
    if(error)throw error;rows.push(...data);if(data.length<1000)break;
  }
  for(const k in CACHE)CACHE[k]=new Map();
  for(const r of rows){(CACHE[r.coll]=CACHE[r.coll]||new Map()).set(r.id,r.data);}
  for(const k in CACHE)emit(k);
}
function onRealtime(pl){
  if(pl&&pl.eventType==='HELLO'){if(!S.siteVer)S.siteVer=pl.v;else if(pl.v&&pl.v!==S.siteVer&&!S.newVer){S.newVer=true;
    // app del Thor: aggiornamento forzato, si ricarica subito (se non stai leggendo; altrimenti appena chiudi il lettore o torni sull'app)
    if(NATIVE&&!RD.el&&OV.hidden){location.reload();return;}
    toast('Capri è stato aggiornato','ok',{label:'Ricarica',fn:()=>location.reload()});}return;}
  if(pl&&pl.eventType==='RESYNC'){clearTimeout(S.rsT);S.rsT=setTimeout(()=>{loadAll().then(()=>{if(MU.reach===false)MU.reach=null;}).catch(()=>{});},300);return;}
  if(pl&&pl.eventType==='ALARM'){alarmBanner(pl.run,pl.cur);return;}
  if(pl&&pl.eventType==='RELAY'){duoRecv(pl.m);return;}
  if(pl&&pl.eventType==='REMIND'){toast(`⏰ ${pl.title} · alle ${pl.time}`,'ok',{label:'Apri',fn:()=>{const t=S.tickets.find(x=>x.id===pl.id);if(t)ticketModal(t);}});if(navigator.vibrate)navigator.vibrate([80,60,80]);return;}
  if(pl&&pl.eventType==='PARTY'){partyEvent(pl);return;}
  if(pl&&pl.eventType==='YT'){DL.jobs=pl.jobs||[];if(pl.covers){const was=DL.cv&&DL.cv.run;DL.cv={...DL.cv,...pl.covers};if(was&&!DL.cv.run)dlCvLoad();}if(pl.ident){const w2=DL.id&&DL.id.run;DL.id={...DL.id,...pl.ident};if(w2&&!DL.id.run)dlIdLoad();}if(pl.nomi){const w3=DL.nm&&DL.nm.run;DL.nm=pl.nomi;if(w3||DL.nm.run)dlNm();}if(pl.generi){DL.gn=pl.generi;dlGn();}dlJobs();dlCv();dlId();return;}
  const r=pl.new&&pl.new.coll?pl.new:pl.old;if(!r||!r.coll)return;
  const path=r.coll+'/'+r.id;if(pend[path]>0)return;
  const m=CACHE[r.coll]=CACHE[r.coll]||new Map();
  if(pl.eventType==='DELETE')m.delete(r.id);else m.set(r.id,pl.new.data);
  emit(r.coll);
}
const body=o=>{const b=clone(o);delete b.id;return b;};

/* ---------- attachments (Supabase Storage) ---------- */
const BUCKET='allegati';
const URLS=new Map();const urlQ=new Set();let urlT=null;
function surl(p){if(!p)return'';const c=URLS.get(p);if(c&&c.exp>Date.now())return c.url;urlQ.add(p);clearTimeout(urlT);urlT=setTimeout(fetchUrls,40);return'';}
async function fetchUrls(){
  const ps=[...urlQ];urlQ.clear();if(!ps.length||!SB)return;
  ps.forEach(p=>URLS.set(p,{url:'',exp:Date.now()+30e3}));
  const{data,error}=await SB.storage.from(BUCKET).createSignedUrls(ps,3600);
  if(error||!data)return;let n=0;
  for(const d of data){if(d&&d.signedUrl&&d.path){URLS.set(d.path,{url:d.signedUrl,exp:Date.now()+3300e3});n++;}}
  if(n){renderTickets();renderWish();if(S.redraw)S.redraw();}
}
const isImg=a=>/^image\//.test(a.type||'')||/^(png|jpe?g|gif|webp|avif|bmp|svg)$/.test(extOf(a.name));
async function uploadFile(f){
  if(!SB||!UID)throw new Error('non sei collegato');
  if(f.size>50*1048576)throw new Error('file troppo grande (massimo 50 MB)');
  const safe=(f.name||'file').normalize('NFKD').replace(/[^\w.\-]+/g,'_').replace(/_+/g,'_').slice(-80);
  const p=`${UID}/${uid()}-${safe}`;
  const{error}=await SB.storage.from(BUCKET).upload(p,f,{contentType:f.type||'application/octet-stream',upsert:false});
  if(error)throw error;
  return{p,name:f.name,size:f.size,type:f.type||'',at:Date.now()};
}
async function downloadAtt(a){
  try{
    const{data,error}=await SB.storage.from(BUCKET).createSignedUrl(a.p,600,{download:a.name});if(error)throw error;
    const l=document.createElement('a');l.href=data.signedUrl;l.download=a.name;l.rel='noopener';document.body.append(l);l.click();l.remove();
  }catch(e){toast('Download non riuscito: '+errMsg(e),'err');}
}
async function openAtt(a){
  const w=window.open('','_blank');
  try{const{data,error}=await SB.storage.from(BUCKET).createSignedUrl(a.p,3600);if(error)throw error;if(w)w.location.href=data.signedUrl;else location.href=data.signedUrl;}
  catch(e){if(w)w.close();toast('Apertura non riuscita: '+errMsg(e),'err');}
}
function removeStored(paths){paths=paths.filter(Boolean);if(paths.length&&SB)SB.storage.from(BUCKET).remove(paths).catch(()=>{});}
const allAtt=()=>S.tickets.flatMap(t=>t.att||[]);
function attChips(list){
  if(!list||!list.length)return'';
  const imgs=list.filter(isImg),rest=list.filter(a=>!isImg(a));
  return(imgs.length?`<div class="thumbs">${imgs.map(a=>{const u=surl(a.p);return`<button class="file" style="padding:0;border:0;background:none" data-open="${esc(a.p)}" data-stop title="${esc(a.name)}">${u?`<img src="${esc(u)}" alt="${esc(a.name)}" loading="lazy">`:'<span class="ph"></span>'}</button>`;}).join('')}</div>`:'')
    +(rest.length?`<div class="files">${rest.map(a=>`<button class="file" data-open="${esc(a.p)}" data-stop title="Apri ${esc(a.name)}">${ico('clip')}${esc(a.name)}</button>`).join('')}</div>`:'');
}
function attRows(list,editable){
  if(!list.length)return'<p class="mut small" style="margin:0">Nessun allegato.</p>';
  return list.map((a,i)=>{const u=isImg(a)?surl(a.p):'';return`<div class="att">${isImg(a)&&u?`<img src="${esc(u)}" alt="">`:`<span class="ext">${esc(extOf(a.name))}</span>`}
    <div class="an"><b>${esc(a.name)}</b><small>${[fmtSize(a.size),a.at?fmtDate(a.at):''].filter(Boolean).join(' · ')}</small></div>
    <div class="aa"><button class="btn sm ghost" data-op="${i}" type="button">Apri</button><button class="btn sm ghost" data-dl="${i}" type="button">Scarica</button>${editable?`<button class="btn sm danger" data-rm="${i}" type="button">Rimuovi</button>`:''}</div></div>`;}).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;e.stopPropagation();const a=allAtt().find(x=>x.p===b.dataset.open);if(a)openAtt(a);},true);

/* ---------- categories manager ---------- */
function catManager(key){
  const title=key==='tcats'?'Macrocategorie dei ticket':key==='wcats'?'Categorie della wishlist':key==='dcats'?'Macrocategorie del Diary':'Categorie e budget delle spese';const sc=key==='scats';
  const orig=cfg()[key].map(c=>c.n);let list=clone(cfg()[key]);
  const draw=()=>{$('#cm-list').innerHTML=list.map((c,i)=>`<div class="catrow"><input type="color" value="${esc(c.c)}" data-i="${i}" data-k="c" aria-label="Colore"><input value="${esc(c.n)}" data-i="${i}" data-k="n" maxlength="40" aria-label="Nome">${sc?`<input value="${c.b!=null&&c.b!==''?esc(String(c.b).replace('.',',')):''}" data-i="${i}" data-k="b" inputmode="decimal" placeholder="Budget €/mese" aria-label="Budget mensile" style="max-width:150px">`:''}<button class="btn sm danger" data-del="${i}" aria-label="Elimina" type="button">×</button></div>`).join('');};
  openModal(`<div class="mh"><h2>${title}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    ${sc?`<label class="f" style="margin-bottom:14px"><span>Budget mensile totale (se lo lasci vuoto è la somma dei budget delle categorie)</span><input id="cm-tot" inputmode="decimal" value="${cfg().sbudget?esc(String(cfg().sbudget).replace('.',',')):''}" placeholder="Es. 1200"></label>`:''}
    <div id="cm-list"></div><button class="btn ghost" id="cm-add" type="button">${ico('plus')}Aggiungi categoria</button>
    <p class="mut small">Rinominando una categoria, tutti gli elementi che la usano vengono aggiornati.</p>
    <div class="mf"><span class="sp"></span><button class="btn ghost" data-close>Annulla</button><button class="btn pri" id="cm-save">Salva</button></div>`);
  draw();
  $('#cm-list').addEventListener('input',e=>{const i=e.target.dataset.i;if(i!==undefined)list[+i][e.target.dataset.k]=e.target.value;});
  $('#cm-list').addEventListener('click',e=>{const d=e.target.closest('[data-del]');if(d){list.splice(+d.dataset.del,1);orig.splice(+d.dataset.del,1);draw();}});
  $('#cm-add').onclick=()=>{list.push({n:'Nuova categoria',c:'#9a9aa3'});orig.push('');draw();};
  $('#cm-save').onclick=async()=>{
    list=list.map(c=>{const o={n:c.n.trim(),c:c.c};if(sc){const b=numIn(c.b);if(b)o.b=Math.abs(b);}return o;}).filter(c=>c.n);
    const names=new Set();for(const c of list){if(names.has(c.n)){toast('Due categorie hanno lo stesso nome','err');return;}names.add(c.n);}
    const ren={};orig.forEach((o,i)=>{if(o&&list[i]&&list[i].n!==o)ren[o]=list[i].n;});
    const next={...(S.cfg||{}),...cfg(),[key]:list};if(sc){const t=numIn($('#cm-tot').value);next.sbudget=t?Math.abs(t):null;}closeModal();
    await put('config/main',next);
    const targets=key==='tcats'?[['tickets',S.tickets]]:key==='wcats'?[['wishlist',S.wish]]:key==='dcats'?[['diary',S.diary]]:[['spese',S.spese],['abbonamenti',S.abb]];
    for(const[coll,arr]of targets)for(const it of arr){if(ren[it.cat]){const b=body(it);b.cat=ren[it.cat];await put(coll+'/'+it.id,b);}}
    toast('Categorie salvate','ok');
  };
}

/* ================= TICKETS ================= */
function daysTo(due){if(!due)return null;const d=new Date(due+'T00:00:00');const t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/864e5);}
function relDays(n){return n===0?'oggi':n===1?'domani':n>1?`tra ${n} giorni`:n===-1?'scaduto ieri':`scaduto da ${-n} giorni`;}
function countdown(t){
  if(t.status==='fatto')return`<div class="cd ok"><b>✓</b><small>fatto</small></div>`;
  const n=daysTo(t.due);if(n===null)return'';
  if(n<0)return`<div class="cd late"><b>${-n}g</b><small>scaduto</small></div>`;
  if(n===0)return`<div class="cd late"><b>Oggi</b><small>scadenza</small></div>`;
  return`<div class="cd${n<=3?' soon':''}"><b>${n}g</b><small>${n===1?'domani':'mancanti'}</small></div>`;
}
function tFiltered(){
  const f=S.tf;let a=S.tickets.slice();
  if(f.status==='attivi')a=a.filter(t=>t.status!=='fatto');else if(f.status==='fatto')a=a.filter(t=>t.status==='fatto');
  if(f.cat)a=a.filter(t=>t.cat===f.cat);
  if(+f.urg)a=a.filter(t=>(t.urg||2)===+f.urg);
  if(f.late)a=a.filter(t=>t.status!=='fatto'&&t.due&&daysTo(t.due)<0);
  if(f.soon)a=a.filter(t=>t.status!=='fatto'&&t.due&&daysTo(t.due)>=0&&daysTo(t.due)<=7);
  if(f.q){const q=f.q.toLowerCase();a=a.filter(t=>[t.title,t.desc,t.cat,'#'+t.num,...(t.notes||[]).map(n=>n.x),...(t.att||[]).map(x=>x.name)].join(' ').toLowerCase().includes(q));}
  const due=t=>t.due?Date.parse(t.due):9e15;
  const cmp={due:(x,y)=>due(x)-due(y)||(y.urg||2)-(x.urg||2),urg:(x,y)=>(y.urg||2)-(x.urg||2)||due(x)-due(y),new:(x,y)=>(y.created||0)-(x.created||0),upd:(x,y)=>(y.upd||0)-(x.upd||0)};
  if(f.status==='fatto'&&f.sort==='due')a.sort((x,y)=>(y.doneAt||0)-(x.doneAt||0));else a.sort(cmp[f.sort]||cmp.due);
  return a;
}
function tCard(t){
  const ul=t.urg||2,u=URG[ul],c=catOf('tcats',t.cat),done=t.status==='fatto';
  const notes=t.notes||[],last=notes[notes.length-1],n=daysTo(t.due);
  return`<article class="tk${done?' done':''}" style="--u:${u.c}" data-id="${esc(t.id)}" tabindex="0">
    <div class="tk-h"><div class="tk-tags"><span class="pill">${um(ul)}${u.n}</span>${t.cat?`<span class="chip" style="--c:${esc(c?c.c:'#9a9aa3')}">${esc(t.cat)}</span>`:''}<span class="st ${esc(t.status)}">${STAT[t.status]||'Aperto'}</span>${t.rep&&REP[t.rep]?`<span class="st rep" title="Si ripete ${REP[t.rep]}">↻ ${REP[t.rep]}</span>`:''}</div>${countdown(t)}</div>
    <h3>${esc(t.title||'Senza titolo')}</h3>
    ${t.sub&&t.sub.length?(()=>{const k=t.sub.filter(x=>x.ok).length;return `<span class="subp"><i><b style="width:${k/t.sub.length*100}%"></b></i>${k}/${t.sub.length} passi</span>`;})():''}
    ${t.desc?`<p class="desc">${esc(t.desc)}</p>`:''}
    <dl class="meta">
      <div><dt>Scadenza</dt><dd class="${!done&&n!==null?(n<0?'late':n<=3?'soon':''):''}">${t.due?fmtDate(t.due)+(t.time?` · ${esc(t.time)}`:''):'Nessuna'}${!done&&n!==null?`<br><span style="font-weight:400">${relDays(n)}</span>`:''}</dd></div>
      <div><dt>Aperto il</dt><dd>${fmtDate(t.created)}<br><span class="mut" style="font-weight:400">#${esc(t.num||'')}</span></dd></div>
      ${done?`<div><dt>Completato</dt><dd>${fmtDate(t.doneAt)}</dd></div>`:`<div><dt>Allegati</dt><dd>${(t.att||[]).length||'Nessuno'}</dd></div>`}
    </dl>
    ${attChips(t.att)}
    ${last?`<div class="lastnote"><time>${fmtTime(last.t)}${notes.length>1?` · ${notes.length} aggiornamenti`:''}</time>${esc(last.x)}</div>`:''}
    <div class="tk-f"><button class="btn ic-m sm ghost" data-act="open" aria-label="Apri">${ico('open')}<span class="bl">Apri</span></button>${!done&&n!==null&&n<=0?`<button class="btn sm ghost ic-m" data-act="snooze" title="Sposta la scadenza" aria-label="Rimanda">${ico('clock')}<span class="bl">Rimanda</span></button>`:''}${done?'':`<button class="btn sm ghost ic-m" data-act="focus" title="Lavoraci adesso, senza distrazioni" aria-label="Focus">${ico('timer')}<span class="bl">Focus</span></button>`}<button class="btn sm ${done?'ghost':'ok'}" data-act="toggle">${done?ico('refresh')+'Riapri':ico('check')+'Completa'}</button></div>
  </article>`;
}
function renderTickets(){try{tFoldUpd();}catch(e){}if(S.view==='ticket'&&matchMedia('(pointer:coarse)').matches&&S.tickets.some(t=>t.status!=='fatto'))hintOnce('tkswipe','Scorri un ticket a destra per completarlo, a sinistra per rimandarlo');
  const sel=$('#t-cat');const cv=S.tf.cat;
  sel.innerHTML='<option value="">Tutte le categorie</option>'+cfg().tcats.map(c=>`<option ${c.n===cv?'selected':''}>${esc(c.n)}</option>`).join('');
  const act=S.tickets.filter(t=>t.status!=='fatto');
  const crit=act.filter(t=>(t.urg||2)===4).length,late=act.filter(t=>t.due&&daysTo(t.due)<0).length,soon=act.filter(t=>t.due&&daysTo(t.due)>=0&&daysTo(t.due)<=7).length;
  const f=S.tf;
  $('#t-stats').innerHTML=[
    ['all',act.length,'Ticket attivi','#fff',f.status==='attivi'&&!+f.urg&&!f.late&&!f.soon],
    ['crit',crit,'Critici','var(--u4)',+f.urg===4],
    ['late',late,'Scaduti','var(--u4)',f.late],
    ['soon',soon,'In scadenza (7 giorni)','var(--u3)',f.soon],
    ['done',S.tickets.length-act.length,'Completati','var(--fn)',f.status==='fatto'&&!+f.urg]
  ].map(([k,n,l,c,on])=>`<button class="stat${on?' on':''}" data-st="${k}" style="--c:${c}"><b>${n}</b><span>${l}</span></button>`).join('');
  if(!S.loaded.t)return;
  const next=act.filter(t=>t.due).sort((a,b)=>Date.parse(a.due)-Date.parse(b.due))[0];
  $('#t-sum').innerHTML=!S.tickets.length?'Qui tieni traccia di tutto ciò che devi fare, con urgenza, scadenze e allegati.':
    act.length?`Hai <b>${act.length} ${plural(act.length,'ticket attivo','ticket attivi')}</b>${crit?`, ${crit} ${plural(crit,'critico','critici')}`:''}${late?` e ${late} ${plural(late,'scaduto','scaduti')}`:''}.${next?` Il prossimo è <b>${esc(next.title)}</b>, ${relDays(daysTo(next.due))}.`:''}`:'Nessun ticket aperto. Tutto fatto!';
  const g=$('#t-grid');const list=tFiltered();
  if(!list.length){
    g.innerHTML=S.tickets.length?`<div class="empty">${emptyBot('search')}<b>Nessun ticket con questi filtri</b>Cambia i filtri qui sopra per vedere gli altri.<button class="btn sm" type="button" data-empty="tfreset">Togli i filtri</button></div>`:`<div class="empty">${emptyBot('ticket')}<b>Nessun ticket, per ora</b>Apri il primo: titolo, categoria, urgenza, scadenza, descrizione e allegati.<button class="btn pri sm" type="button" data-empty="ticket">Nuovo ticket</button></div>`;
    g.dataset.mk='';return;
  }
  if(S.tf.view==='col'){g.classList.add('kbw');g.innerHTML=kanbanHtml();g.dataset.mk='';return;}
  g.classList.remove('kbw');
  morphList(g,list.map(t=>({k:t.id,h:tCard(t)})));
}
/* aggiornamento «a chiave» (giro 11): invece di ricostruire tutto l'elenco a ogni modifica, tiene le schede uguali a prima,
   sostituisce solo quelle cambiate e sposta quelle che hanno cambiato posto. Niente salti, niente animazioni ripartite,
   e il browser ridisegna solo ciò che è davvero diverso. Ogni elemento ricorda l'HTML da cui è nato (_h) per il confronto. */
function morphList(g,items){
  if(g.dataset.mk!=='1'){g.innerHTML=items.map(x=>x.h).join('');[...g.children].forEach((el,i)=>{if(items[i])el._h=items[i].h;});g.dataset.mk='1';return;}
  const old=new Map();for(const el of [...g.children]){const k=el.dataset.id||el.dataset.nid;if(k&&!old.has(k))old.set(k,el);else el.remove();}
  const tpl=document.createElement('template');let prev=null;
  for(const x of items){let el=old.get(x.k);
    if(el&&el._h===x.h)old.delete(x.k);
    else{tpl.innerHTML=x.h;const n=tpl.content.firstElementChild;if(!n)continue;n._h=x.h;if(el){el.replaceWith(n);old.delete(x.k);}el=n;}
    const want=prev?prev.nextElementSibling:g.firstElementChild;if(want!==el)g.insertBefore(el,want);prev=el;}
  old.forEach(el=>el.remove());}
const KBC=[['aperto','Aperto'],['corso','In corso'],['attesa','In attesa'],['fatto','Fatto']];
function kanbanHtml(){const f=S.tf,q=norm(f.q||'');
  const ok=t=>(!f.cat||t.cat===f.cat)&&(!+f.urg||(t.urg||2)===+f.urg)&&(!q||norm(t.title+' '+(t.desc||'')).includes(q));
  return `<div class="kb">${KBC.map(([k,l],ci)=>{let a=S.tickets.filter(t=>(t.status||'aperto')===k&&ok(t));
    if(k==='fatto')a=a.sort((x,y)=>(y.doneAt||0)-(x.doneAt||0)).slice(0,12);else a=a.sort((x,y)=>(x.due?Date.parse(x.due):9e15)-(y.due?Date.parse(y.due):9e15)||(y.urg||2)-(x.urg||2));
    return `<section class="kb-c" data-kc="${k}"><h3><span>${l}</span><span>${a.length}</span></h3>${a.map(t=>{const n=daysTo(t.due),sb=t.sub&&t.sub.length?` · ${t.sub.filter(x=>x.ok).length}/${t.sub.length}`:'';
      return `<div class="kb-k" draggable="true" data-kid="${esc(t.id)}" style="--u:${URG[t.urg||2].c}" role="button" tabindex="0"><b>${esc(t.title||'Senza titolo')}</b><small>${t.due?relDays(n):'senza scadenza'}${sb}${t.cat?' · '+esc(t.cat):''}</small>
        <div class="kb-mv">${ci>0?`<button type="button" data-mv="${KBC[ci-1][0]}" aria-label="Sposta in ${KBC[ci-1][1]}">‹ ${KBC[ci-1][1]}</button>`:''}${ci<KBC.length-1?`<button type="button" data-mv="${KBC[ci+1][0]}" aria-label="Sposta in ${KBC[ci+1][1]}">${KBC[ci+1][1]} ›</button>`:''}</div></div>`;}).join('')}</section>`;}).join('')}</div>`;}
async function moveTicket(t,st){if(!t||(t.status||'aperto')===st)return;
  if(st==='fatto'||(t.status==='fatto')){return toggleDone(t);}
  const b=body(t);b.notes=(b.notes||[]).concat({t:Date.now(),x:`Stato: ${STAT[t.status]||'Aperto'} → ${STAT[st]}`});b.status=st;b.upd=Date.now();await put('tickets/'+t.id,b);}
$('#t-view').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tf.view=b.dataset.v;try{localStorage.setItem('capri-tview',S.tf.view);}catch(err){}$$('#t-view button').forEach(x=>x.classList.toggle('on',x===b));renderTickets();});
try{const v=localStorage.getItem('capri-tview');if(v==='col'){S.tf.view='col';$$('#t-view button').forEach(x=>x.classList.toggle('on',x.dataset.v==='col'));}}catch(e){}
{const g=$('#t-grid');let dragId=null;
  g.addEventListener('dragstart',e=>{const k=e.target.closest('.kb-k');if(!k)return;dragId=k.dataset.kid;k.classList.add('drag');try{e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move';}catch(x){}});
  g.addEventListener('dragend',e=>{const k=e.target.closest('.kb-k');if(k)k.classList.remove('drag');$$('#t-grid .kb-c.over').forEach(c=>c.classList.remove('over'));});
  g.addEventListener('dragover',e=>{const c=e.target.closest('.kb-c');if(!c)return;e.preventDefault();$$('#t-grid .kb-c.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over');});
  g.addEventListener('drop',e=>{const c=e.target.closest('.kb-c');if(!c)return;e.preventDefault();c.classList.remove('over');const t=S.tickets.find(x=>x.id===dragId);dragId=null;if(t)moveTicket(t,c.dataset.kc);});
  g.addEventListener('click',e=>{if(!g.classList.contains('kbw'))return;const k=e.target.closest('.kb-k');if(!k)return;e.stopImmediatePropagation();const t=S.tickets.find(x=>x.id===k.dataset.kid);if(!t)return;
    const mv=e.target.closest('[data-mv]');if(mv){moveTicket(t,mv.dataset.mv);return;}ticketModal(t);},true);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('kb-k')){const t=S.tickets.find(x=>x.id===e.target.dataset.kid);if(t)ticketModal(t);}});}
$('#t-stats').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const k=b.dataset.st,f=S.tf;
  f.late=false;f.soon=false;f.urg=0;
  if(k==='all')f.status='attivi';else if(k==='crit'){f.status='attivi';f.urg=4;}else if(k==='late'){f.status='attivi';f.late=true;}else if(k==='soon'){f.status='attivi';f.soon=true;}else if(k==='done')f.status='fatto';
  $('#t-urg').value=String(f.urg);$$('#t-status button').forEach(x=>x.classList.toggle('on',x.dataset.v===f.status));renderTickets();});
$('#t-status').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tf.status=b.dataset.v;S.tf.late=S.tf.soon=false;$$('#t-status button').forEach(x=>x.classList.toggle('on',x===b));renderTickets();});
$('#t-q').addEventListener('input',e=>{S.tf.q=e.target.value.trim();renderTickets();});
$('#t-cat').addEventListener('change',e=>{S.tf.cat=e.target.value;renderTickets();});
$('#t-urg').addEventListener('change',e=>{S.tf.urg=+e.target.value;renderTickets();});
/* telefono: i filtri meno usati dietro un pulsante «Filtri» con il numero di quelli attivi (su schermi grandi resta tutto visibile) */
function filtFold(box,hide,active){if(!box)return()=>{};const b=document.createElement('button');b.type='button';b.className='btn ghost f-more';b.setAttribute('aria-expanded','false');
  b.innerHTML='<svg><use href="#i-filt"/></svg><span>Filtri</span><i></i>';box.classList.add('fold');
  hide.forEach(s=>{const e=box.querySelector(s);if(e)e.classList.add('f-x');});
  const srch=box.querySelector('.srch');if(srch)srch.after(b);else box.append(b);
  const upd=()=>{const n=active();b.querySelector('i').textContent=n?String(n):'';b.classList.toggle('on',n>0);};
  b.onclick=()=>{const o=box.classList.toggle('open');b.setAttribute('aria-expanded',String(o));};
  box.addEventListener('change',upd);box.addEventListener('click',()=>setTimeout(upd,0));upd();return upd;}
const tFoldUpd=filtFold($('#v-ticket .filters'),['#t-view','#t-cat','#t-urg','#t-sort'],()=>(S.tf.cat?1:0)+(+S.tf.urg?1:0)+(S.tf.sort!=='due'?1:0)+(S.tf.view==='col'?1:0));
$('#t-sort').addEventListener('change',e=>{S.tf.sort=e.target.value;try{localStorage.setItem('capri-tsort',S.tf.sort);}catch(err){}renderTickets();});
try{const v=localStorage.getItem('capri-tsort');if(v){S.tf.sort=v;$('#t-sort').value=v;}}catch(e){}
$('#t-new').onclick=()=>ticketModal(null);
$('#t-photo input').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)ticketModal(null,{photo:f});};
$('#t-cats').onclick=()=>catManager('tcats');
/* gesti generici per gli elenchi (telefono): trascina a destra o a sinistra una riga per un'azione veloce */
let SWIPED=0;
function swipeRows(root,sel,acts){let S2=null;
  root.addEventListener('pointerdown',e=>{if(e.button>0||e.pointerType==='mouse'&&!acts.mouse)return;const r=e.target.closest(sel);if(!r||e.target.closest('button,a,input,select,textarea,label'))return;S2={r,x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,on:false};},{passive:true});
  root.addEventListener('pointermove',e=>{if(!S2||e.pointerId!==S2.id)return;const dx=e.clientX-S2.x,dy=e.clientY-S2.y;
    if(!S2.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){S2=null;return;}
      if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.6&&(dx>0?acts.right:acts.left)){S2.on=true;S2.r.classList.add('swr');try{S2.r.setPointerCapture(e.pointerId);}catch(_){}}else return;}
    const a=S2.dx>0?acts.right:acts.left;S2.dx=Math.max(acts.left?-170:0,Math.min(acts.right?170:0,dx));
    S2.r.style.transform=`translateX(${S2.dx}px)`;const side=S2.dx>0?'r':'l',ac=S2.dx>0?acts.right:acts.left;
    S2.r.dataset.sw=side;S2.r.style.setProperty('--swc',ac?ac.c:'transparent');S2.r.dataset.swl=ac?ac.label:'';
    const ok=Math.abs(S2.dx)>90;if(ok!==S2.ok){S2.ok=ok;S2.r.classList.toggle('swr-ok',ok);if(ok&&navigator.vibrate)navigator.vibrate(10);}});
  const end=e=>{if(!S2||e.pointerId!==S2.id)return;const s=S2;S2=null;if(!s.on)return;SWIPED=Date.now();
    s.r.classList.add('swr-back');s.r.style.transform='';setTimeout(()=>{s.r.classList.remove('swr','swr-ok','swr-back');delete s.r.dataset.sw;},280);
    if(Math.abs(s.dx)>90){const a=s.dx>0?acts.right:acts.left;if(a){hintDone('tkswipe');a.fn(s.r);}}};
  root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);
  root.addEventListener('click',e=>{if(Date.now()-SWIPED<450){e.stopPropagation();e.preventDefault();}},true);
}
/* suggerimenti che compaiono una sola volta, per far scoprire i gesti */
/* hai già usato il gesto: il suggerimento non serve più (lo segno come visto e tolgo quello sullo schermo) */
function hintDone(k){try{localStorage.setItem('capri-hint-'+k,'1');}catch(e){}const t=HINTS[k];if(t&&t.isConnected){t.classList.add('out');setTimeout(()=>t.remove(),260);}}
const HINTS={};
function hintOnce(k,msg){const v=S.view;try{if(localStorage.getItem('capri-hint-'+k))return;}catch(e){return;}
  // il suggerimento compare solo se sei ancora nella sezione a cui si riferisce (altrimenti riprova la prossima volta)
  // …e non sopra una finestra aperta (copriva i campi del nuovo ticket)
  setTimeout(()=>{if(S.view!==v||!OV.hidden)return;try{if(localStorage.getItem('capri-hint-'+k))return;localStorage.setItem('capri-hint-'+k,'1');}catch(e){}toast('💡 '+msg,'');HINTS[k]=$('#toasts').lastElementChild;},900);}
/* rimanda un ticket: scelte rapide */
function snoozeSheet(t){const d0=new Date(),wd=d0.getDay(),mon=((8-wd)%7)||7,sat=((6-wd+7)%7)||7;
  const opts=[[1,'Domani'],[2,'Dopodomani'],[sat,'Sabato'],[mon,'Lunedì prossimo'],[7,'Tra una settimana'],[30,'Tra un mese']];
  openModal(`<div class="mh"><h2>Rimanda #${esc(t.num)}</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">${esc(t.title)}</p>
    <div class="sz-grid">${opts.map(([n,l])=>{const d=new Date();d.setDate(d.getDate()+n);return `<button class="btn" data-zz="${n}" type="button"><b>${l}</b><small>${esc(DAYF.format(d))}</small></button>`;}).join('')}</div>
    <label class="f" style="margin-top:12px"><span>Oppure scegli il giorno</span><input type="date" id="zz-d" min="${isoDay()}"></label>`);
  DLG.querySelectorAll('[data-zz]').forEach(b=>b.onclick=()=>{closeModal();snooze(t,+b.dataset.zz);});
  $('#zz-d').onchange=e=>{const v=e.target.value;if(!v)return;closeModal();snooze(t,daysTo(v));};
}
swipeRows($('#t-grid'),'.tk',{
  right:{label:'✓ Fatto',c:'#3dff9a',fn:r=>{const t=S.tickets.find(x=>x.id===r.dataset.id);if(t)toggleDone(t);}},
  left:{label:'Rimanda ›',c:'#ff2e93',fn:r=>{const t=S.tickets.find(x=>x.id===r.dataset.id);if(t)snoozeSheet(t);}}});
$('#t-grid').addEventListener('click',e=>{
  if(e.target.closest('[data-stop]'))return;
  const card=e.target.closest('.tk');if(!card)return;const t=S.tickets.find(x=>x.id===card.dataset.id);if(!t)return;
  const act=e.target.closest('[data-act]');
  if(act&&act.dataset.act==='toggle'){toggleDone(t);return;}
  if(act&&act.dataset.act==='snooze'){snoozeSheet(t);return;}
  if(act&&act.dataset.act==='focus'){focusMode(t);return;}
  ticketModal(t);
});
$('#t-grid').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('tk')){const t=S.tickets.find(x=>x.id===e.target.dataset.id);if(t)ticketModal(t);}});
async function snooze(t,days){
  const d=new Date();d.setDate(d.getDate()+days);const due=isoDay(d);const b=body(t);
  b.notes=(b.notes||[]).concat({t:Date.now(),x:`Scadenza spostata: ${fmtDate(t.due)} → ${fmtDate(due)}`});b.due=due;b.upd=Date.now();
  if(await put('tickets/'+t.id,b))toast(`#${t.num} spostato a ${days===1?'domani':fmtDate(due)}`,'ok');
}
/* Ticket ricorrenti: completandone uno, se "si ripete", nasce il prossimo con la nuova scadenza */
const REP={g1:'ogni giorno',s1:'ogni settimana',s2:'ogni 2 settimane',m1:'ogni mese',m3:'ogni 3 mesi',m6:'ogni 6 mesi',a1:'ogni anno'};
function nextDue(rep,from){const u=rep[0],n=+rep.slice(1)||1,today=isoDay();let d=addPeriod(from||today,n,u);for(let i=0;d<today&&i<500;i++)d=addPeriod(d,n,u);return d;}
async function spawnNext(b){
  if(!b.rep||!REP[b.rep]||b.repSpawned)return null;
  b.repSpawned=true;const now=Date.now(),num=Math.max(0,...S.tickets.map(x=>+x.num||0))+1,id=uid(),due=nextDue(b.rep,b.due);
  const n={title:b.title,cat:b.cat||'',urg:b.urg||2,status:'aperto',due,desc:b.desc||'',att:[],rep:b.rep,
    notes:[{t:now,x:`Ricreato dal ticket #${b.num} (si ripete ${REP[b.rep]}).`}],created:now,upd:now,num};
  await put('tickets/'+id,n);return{num,due};
}
async function toggleDone(t){
  const b=body(t);const done=t.status!=='fatto';
  {const el=document.querySelector(`#t-grid .tk[data-id="${CSS.escape(t.id)}"]`);if(el&&S.tf.status!=='tutti'){el.classList.add(done?'leave-ok':'leave');await new Promise(r=>setTimeout(r,230));}}
  b.status=done?'fatto':'aperto';b.upd=Date.now();if(done)b.doneAt=Date.now();else delete b.doneAt;
  b.notes=(b.notes||[]).concat({t:Date.now(),x:done?'Ticket completato.':'Ticket riaperto.'});
  const nx=done?await spawnNext(b):null;
  if(done&&navigator.vibrate)navigator.vibrate(15);
  if(await put('tickets/'+t.id,b))toast(done?`✓ #${t.num} completato`+(nx?` · il prossimo (#${nx.num}) scade il ${fmtDate(nx.due)}`:''):`#${t.num} riaperto`,'ok',done&&!nx?{label:'Annulla',fn:()=>{const c=S.tickets.find(x=>x.id===t.id);if(c&&c.status==='fatto')toggleDone(c);}}:null);
}
function persistTicketPart(id,part){
  const base=S.tickets.find(t=>t.id===id);if(!base)return Promise.resolve(false);
  return put('tickets/'+id,{...body(base),...clone(part),upd:Date.now()});
}
/* scrittura veloce: «pagare bollo venerdì alle 15 !! #Auto» → scadenza, ora, urgenza, categoria e titolo pulito */
const QD_WD=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const QD_MO=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
function parseQuick(text,cats,base){
  const now=base?new Date(base):new Date();now.setHours(12,0,0,0);
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const add=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return d;};
  let t=' '+String(text||'')+' ',due='',time='',urg=0,cat='',rep='';const hit=[];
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
  cut(/\s(?:alle|alle ore|ore|h)\s*(\d{1,2})(?:[:.](\d{2}))?(?=[\s,;!]|$)/i,m=>{const h=+m[1],mi=+(m[2]||0);if(h>23||mi>59)return false;time=`${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;})
    ||cut(/\s(\d{1,2})[:.](\d{2})(?=\s)/,m=>{const h=+m[1],mi=+m[2];if(h>23||mi>59)return false;time=`${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;});
  cut(/\s(?:a |di )?(mattina|stamattina|pomeriggio|stasera|sera)(?=\s)/i,m=>{if(time)return false;time={mattina:'09:00',stamattina:'09:00',pomeriggio:'15:00',stasera:'20:00',sera:'20:00'}[m[1].toLowerCase()];if(/sta/.test(m[1]))due=due||iso(now);});
  // giorno
  const pre='\\s(?:entro\\s+|per\\s+|il\\s+|la\\s+|lo\\s+|giorno\\s+)?';
  cut(new RegExp(pre+'(oggi|stasera|stanotte)'+W,'i'),()=>{due=iso(now);})
  ||cut(new RegExp(pre+'(dopodomani)'+W,'i'),()=>{due=iso(add(2));})
  ||cut(new RegExp(pre+'(domani)'+W,'i'),()=>{due=iso(add(1));})
  ||cut(/\s(?:tra|fra)\s+(\d+|un|una|due|tre)\s+(giorn[oi]|settiman[ae]|mes[ei])(?=\s)/i,m=>{const n={un:1,una:1,due:2,tre:3}[m[1].toLowerCase()]||+m[1];const u=m[2][0].toLowerCase();if(u==='m'){const d=new Date(now);d.setMonth(d.getMonth()+n);due=iso(d);}else due=iso(add(u==='s'?7*n:n));})
  ||cut(/\s(?:la\s+)?settimana\s+prossima(?=\s)|\s(?:la\s+)?prossima\s+settimana(?=\s)/i,()=>{due=iso(add(((8-now.getDay())%7)||7));})
  ||cut(new RegExp(pre+'(lunedi|lunedì|martedi|martedì|mercoledi|mercoledì|giovedi|giovedì|venerdi|venerdì|sabato|domenica|lun|mar|mer|gio|ven|sab|dom)(?:\\s+prossim[oa])?'+W,'i'),m=>{const w=m[1].toLowerCase().replace('i','ì').slice(0,3);const k=QD_WD.findIndex(x=>x.slice(0,3)===w.replace('ì','i')||x.startsWith(m[1].toLowerCase().replace(/i$/,'ì')));const idx=k>=0?k:QD_WD.findIndex(x=>x.slice(0,3)===m[1].toLowerCase().slice(0,3));if(idx<0)return false;let n=(idx-now.getDay()+7)%7;if(n===0)n=7;due=iso(add(n));})
  ||cut(new RegExp(pre+'(\\d{1,2})\\s+('+QD_MO.join('|')+'|gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)(?:\\s+(\\d{4}))?'+W,'i'),m=>{const mo=QD_MO.findIndex(x=>x.startsWith(m[2].toLowerCase().slice(0,3)));const d=new Date(m[3]?+m[3]:now.getFullYear(),mo,+m[1],12);if(d.getDate()!==+m[1])return false;if(!m[3]&&d<now)d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(new RegExp(pre+'(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?'+W),m=>{let y=m[3]?+m[3]:now.getFullYear();if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1],12);if(d.getMonth()!==+m[2]-1)return false;if(!m[3]&&d<add(-1))d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(/\s(?:entro\s+il|il)\s+(\d{1,2})(?=\s)/i,m=>{const n=+m[1];if(n<1||n>31)return false;const d=new Date(now);d.setDate(n);if(d.getDate()!==n)return false;if(d<now)d.setMonth(d.getMonth()+1);due=iso(d);});
  if(time&&!due)due=iso(now);
  const title=t.replace(/\s+/g,' ').replace(/\s([,.;])/g,'$1').trim().replace(/[,;:\-–]+$/,'').trim();
  return{title:title?title[0].toUpperCase()+title.slice(1):'',due,time,urg,cat,rep,any:!!(due||time||urg||cat||rep)};
}
function ticketModal(t,opt={}){
  const isNew=!t;
  const d=t?clone(t):{id:uid(),title:'',cat:null,urg:2,status:'aperto',due:'',desc:'',att:[],notes:[],created:Date.now()};
  d.att=d.att||[];d.notes=d.notes||[];d.sub=d.sub||[];
  const ed={busy:0};
  const cats=cfg().tcats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  openModal(`<div class="mh">${isNew?'':`<span class="mut">#${esc(d.num)}</span>`}<h2>${isNew?'Nuovo ticket':'Ticket'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form class="form" id="tf" autocomplete="off">
    <label class="f full"><span>Titolo</span><input name="title" maxlength="200" value="${esc(d.title)}" autofocus required ${isNew?'placeholder="Es. pagare bollo venerdì alle 15 !! #Auto"':''}></label>
    ${isNew?'<div class="qp full" id="t-qp" aria-live="polite"><span class="mini">Scrivi pure in modo naturale: giorno, ora, <b>!</b> o <b>!!</b> per l\'urgenza, <b>#categoria</b>, «ogni settimana».</span></div>':''}
    <div class="f full"><span>Urgenza</span><div class="pick">${[1,2,3,4].map(u=>`<label style="--u:${URG[u].c}"><input type="radio" name="urg" value="${u}" ${(d.urg||2)===u?'checked':''}><b>${um(u)}${URG[u].n}</b></label>`).join('')}</div></div>
    <div class="f full"><span>Macrocategoria${isNew?' <em class="req">scegline una</em>':''}</span><div class="chips" id="t-cat-pick">${cats.map(c=>`<label style="--c:${esc(c.c)}"><input type="radio" name="cat" value="${esc(c.n)}" ${c.n===d.cat?'checked':''}><b>${esc(c.n)}</b></label>`).join('')}<label style="--c:#6f6f7a"><input type="radio" name="cat" value="" ${!isNew&&!d.cat?'checked':''}><b>Nessuna</b></label></div></div>
    <label class="f"><span>Stato</span><select name="status">${Object.entries(STAT).map(([k,v])=>`<option value="${k}" ${d.status===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="f"><span>Scadenza</span><input type="date" name="due" value="${esc(d.due||'')}"></label>
    <label class="f"><span>Ora${LOCAL?' <em class="mut" style="font-style:normal;font-weight:400">(promemoria)</em>':''}</span><input type="time" name="time" value="${esc(d.time||'')}"></label>
    <label class="f"${LOCAL?'':' hidden'}><span>Avvisami</span><select name="remBefore">${[[0,"All'ora esatta"],[10,'10 minuti prima'],[30,'30 minuti prima'],[60,"Un'ora prima"],[1440,'Il giorno prima']].map(([v,l])=>`<option value="${v}" ${(+d.remBefore||0)===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Si ripete</span><select name="rep"><option value="">Mai</option>${Object.entries(REP).map(([k,v])=>`<option value="${k}" ${d.rep===k?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>
    <div class="f full"><span>Scadenza rapida</span><div class="snz" id="t-snz"><button type="button" data-sz="0">Oggi</button><button type="button" data-sz="1">Domani</button><button type="button" data-sz="3">+3 giorni</button><button type="button" data-sz="7">+1 settimana</button><button type="button" data-sz="30">+1 mese</button><button type="button" data-sz="x">Nessuna</button></div></div>
    <label class="f full"><span>Descrizione</span><textarea name="desc" rows="7" placeholder="Tutti i dettagli: contesto, cosa serve, contatti, riferimenti…">${esc(d.desc)}</textarea></label>
  </form>
  <div class="sec"><div class="sh"><h3>Sotto-attività</h3><span class="mini" id="t-subn"></span>${AI.ok?'<button class="btn sm ghost ia-b" id="t-iasub" type="button">✦ Suggerisci i passi</button>':''}</div><div id="t-iaprop"></div><div class="subl" id="t-sub"></div>
    <div class="note-add"><input id="t-subin" placeholder="Aggiungi un passo e premi Invio" maxlength="200" aria-label="Nuova sotto-attività"><button class="btn" id="t-subadd" type="button">Aggiungi</button></div></div>
  <div class="sec"><div class="sh"><h3>Allegati</h3><label class="btn ghost sm">${ico('clip')}<input type="file" multiple hidden id="t-file">Allega file</label></div>
    <div class="drop" id="t-drop">Trascina qui i file: PDF, foto, documenti, fogli di calcolo, archivi (fino a 50 MB l'uno)</div>
    <div class="attlist" id="t-att"></div></div>
  <div class="sec"><h3>Aggiornamenti</h3><div class="note-add" style="margin-top:10px"><textarea id="t-note" rows="2" placeholder="Scrivi un aggiornamento, una telefonata fatta, un passo successivo…"></textarea><button class="btn" id="t-addnote" type="button">Aggiungi</button></div><ol class="notes" id="t-notes"></ol></div>
  <div class="nm-tools" style="margin-top:6px">${isNew?'':'<button class="btn sm ghost" id="t-dup" type="button">Duplica</button>'}<button class="btn sm ghost" id="t-tpl" type="button">Salva come modello</button></div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="t-del" type="button">Elimina ticket</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="t-save" type="button">${isNew?'Crea ticket':'Salva modifiche'}</button></div>`,{wide:true});
  /* modelli: ticket che ripeti spesso (stessi passi, categoria, descrizione) */
  const tpls=[...(CACHE.modelli||new Map()).entries()].map(([id,x])=>({id,...x})).sort((a,b)=>(b.used||0)-(a.used||0));
  if(isNew&&tpls.length&&!opt.photo){const tp=document.createElement('div');tp.className='f full tpl-row';tp.innerHTML=`<span>Da un modello</span><div class="chips">${tpls.slice(0,12).map(x=>`<button type="button" class="tpl-c" data-tpl="${esc(x.id)}">${esc(x.name)}<i data-tpld="${esc(x.id)}" aria-label="Elimina il modello">×</i></button>`).join('')}</div>`;
    $('#tf').prepend(tp);tp.addEventListener('click',async e=>{const dl=e.target.closest('[data-tpld]');if(dl){e.stopPropagation();const x=tpls.find(y=>y.id===dl.dataset.tpld);if(x&&await uiConfirm(`Eliminare il modello «${x.name}»?`)){await drop('modelli/'+x.id);dl.closest('.tpl-c').remove();}return;}const b=e.target.closest('[data-tpl]');if(!b)return;const x=tpls.find(y=>y.id===b.dataset.tpl);if(!x)return;const f=$('#tf');
      f.querySelector('[name=title]').value=x.title||'';f.querySelector('[name=desc]').value=x.desc||'';const u=f.querySelector(`[name=urg][value="${x.urg||2}"]`);if(u)u.checked=true;
      const c=f.querySelector(`[name=cat][value="${CSS.escape(x.cat||'')}"]`);if(c)c.checked=true;if(x.rep)f.querySelector('[name=rep]').value=x.rep;d.sub=(x.sub||[]).map(y=>({x:y,ok:false}));drawSub();
      put('modelli/'+x.id,{...body(x),used:(x.used||0)+1});tp.querySelectorAll('.tpl-c').forEach(y=>y.classList.toggle('on',y===b));toast(`Modello «${x.name}» applicato: aggiungi la scadenza se serve`,'ok');});}
  $('#t-tpl').onclick=async()=>{read();if(!d.title){toast('Scrivi prima il titolo','err');return;}const name=await uiPrompt('Nome del modello',d.title);if(!name||!name.trim())return;
    await put('modelli/'+uid(),{name:name.trim(),title:d.title,desc:d.desc||'',cat:d.cat||'',urg:d.urg||2,rep:d.rep||'',sub:d.sub.map(x=>x.x),created:Date.now()});toast(`Modello «${name.trim()}» salvato: lo trovi in «Nuovo ticket»`,'ok');};
  const dup=$('#t-dup');if(dup)dup.onclick=async()=>{read();const num=Math.max(0,...S.tickets.map(x=>+x.num||0))+1,id=uid(),now=Date.now();
    await put('tickets/'+id,{title:d.title+' (copia)',cat:d.cat||'',urg:d.urg||2,status:'aperto',due:d.due||'',time:d.time||undefined,desc:d.desc||'',att:[],sub:d.sub.map(x=>({x:x.x,ok:false})),rep:d.rep||undefined,notes:[{t:now,x:`Copiato dal ticket #${d.num}.`}],created:now,upd:now,num});
    closeModal();toast(`Creato #${num}, copia di #${d.num}`,'ok',{label:'Apri',fn:()=>{const t=S.tickets.find(x=>x.id===id);if(t)ticketModal(t);}});};
  const drawAtt=()=>{const el=$('#t-att');if(!el)return;el.innerHTML=attRows(d.att,true)+(ed.busy?`<p class="mut small" style="margin:0">Caricamento di ${ed.busy} file…</p>`:'');};
  const drawNotes=()=>{const el=$('#t-notes');if(!el)return;el.innerHTML=d.notes.length?d.notes.map((n,i)=>({n,i})).reverse().map(({n,i})=>`<li><time>${fmtTime(n.t)}</time>${esc(n.x)}<button class="btn sm ghost" data-nrm="${i}" aria-label="Elimina aggiornamento" type="button">×</button></li>`).join(''):'<li class="mut small">Ancora nessun aggiornamento.</li>';};
  const drawSub=()=>{const el=$('#t-sub');if(!el)return;el.innerHTML=d.sub.map((x,i)=>`<label class="cl-row${x.ok?' dn':''}"><input type="checkbox" data-si="${i}" ${x.ok?'checked':''}><span>${esc(x.x)}</span><button class="btn sm ghost" data-sr="${i}" type="button" aria-label="Togli">×</button></label>`).join('');
    const n=d.sub.filter(x=>x.ok).length;$('#t-subn').textContent=d.sub.length?`${n}/${d.sub.length} fatte`:'';};
  const saveSub=()=>{drawSub();if(!isNew)persistTicketPart(d.id,{sub:d.sub});};
  $('#t-sub').addEventListener('change',e=>{const c=e.target.closest('[data-si]');if(!c)return;d.sub[+c.dataset.si].ok=c.checked;saveSub();});
  $('#t-sub').addEventListener('click',e=>{const b=e.target.closest('[data-sr]');if(!b)return;e.preventDefault();d.sub.splice(+b.dataset.sr,1);saveSub();});
  const addSub=()=>{const i=$('#t-subin'),x=i.value.trim();if(!x)return;d.sub.push({x,ok:false});i.value='';saveSub();i.focus();};
  $('#t-subadd').onclick=addSub;
  const ias=$('#t-iasub');if(ias)ias.onclick=async()=>{read();if(!d.title){toast('Scrivi prima il titolo','err');return;}const j=await iaDo(ias,'passi',d.title+(d.desc?'\n'+d.desc:''));if(!j||!j.passi||!j.passi.length){if(j)toast('Nessun passo suggerito','err');return;}
    const pr=$('#t-iaprop');pr.innerHTML=`<div class="ia-prop">${j.passi.map((x,i)=>`<label><input type="checkbox" checked data-pp="${i}"><span>${esc(x)}</span></label>`).join('')}<div><button class="btn sm pri" id="t-ppok" type="button">Aggiungi quelli scelti</button> <button class="btn sm ghost" id="t-ppno" type="button">Lascia stare</button></div></div>`;
    $('#t-ppok').onclick=()=>{pr.querySelectorAll('[data-pp]').forEach(c=>{if(c.checked)d.sub.push({x:j.passi[+c.dataset.pp],ok:false});});pr.innerHTML='';saveSub();};$('#t-ppno').onclick=()=>{pr.innerHTML='';};};$('#t-subin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addSub();}});
  drawAtt();drawNotes();drawSub();S.redraw=drawAtt;
  /* scrittura veloce: riempie i campi mentre scrivi, solo quelli che non hai toccato a mano */
  const QP={p:null,touched:new Set()};
  if(isNew){const f=$('#tf');['due','time','urg','cat','rep'].forEach(n=>f.querySelectorAll(`[name=${n}]`).forEach(el=>el.addEventListener('change',e=>{if(e.isTrusted)QP.touched.add(n);})));
    const ti=f.querySelector('[name=title]'),qp=$('#t-qp');
    ti.addEventListener('input',()=>{const p=parseQuick(ti.value,cfg().tcats);QP.p=p;
      if(!p.any){qp.innerHTML='<span class="mini">Scrivi pure in modo naturale: giorno, ora, <b>!</b> o <b>!!</b> per l\'urgenza, <b>#categoria</b>, «ogni settimana».</span>';return;}
      const set=(n,v)=>{if(QP.touched.has(n))return;const el=f.querySelector(`[name=${n}]`);if(!el)return;if(el.type==='radio'){const r=f.querySelector(`[name=${n}][value="${CSS.escape(String(v))}"]`);if(r)r.checked=true;}else el.value=v;};
      if(p.due)set('due',p.due);if(p.time)set('time',p.time);if(p.urg)set('urg',p.urg);if(p.cat)set('cat',p.cat);if(p.rep)set('rep',p.rep);
      const ch=[];if(p.due)ch.push(`${ico('cal')}${esc(fmtDate(p.due))} · ${esc(relDays(daysTo(p.due)))}`);if(p.time)ch.push(`⏰ ${p.time}`);if(p.urg)ch.push(`<i style="background:${URG[p.urg].c}"></i>${URG[p.urg].n}`);if(p.cat)ch.push('#'+esc(p.cat));if(p.rep)ch.push('↻ '+esc(REP[p.rep]));
      qp.innerHTML=`<span class="qp-t">«${esc(p.title||'…')}»</span>${ch.map(x=>`<span class="qp-c">${x}</span>`).join('')}`;});}
  $('#t-snz').addEventListener('click',e=>{const b=e.target.closest('[data-sz]');if(!b)return;const inp=$('#tf [name=due]');if(b.dataset.sz==='x'){inp.value='';return;}const base=new Date();base.setDate(base.getDate()+(+b.dataset.sz));inp.value=isoDay(base);});
  const read=()=>{const fd=new FormData($('#tf'));d.title=String(fd.get('title')||'').trim();d.urg=+fd.get('urg')||2;d.cat=fd.get('cat')===null?null:String(fd.get('cat'));d.status=String(fd.get('status')||'aperto');d.due=String(fd.get('due')||'');d.desc=String(fd.get('desc')||'');d.rep=String(fd.get('rep')||'');if(!d.rep)delete d.rep;d.time=String(fd.get('time')||'');if(!d.time)delete d.time;d.remBefore=+fd.get('remBefore')||0;if(!d.remBefore)delete d.remBefore;if(isNew&&QP.p&&QP.p.any&&QP.p.title)d.title=QP.p.title;};
  async function addFiles(files){
    files=[...files];if(!files.length)return;
    ed.busy+=files.length;drawAtt();
    for(const f of files){
      try{const a=await uploadFile(f);d.att.push(a);if(!isNew)await persistTicketPart(d.id,{att:d.att});}
      catch(e){toast(f.name+': '+errMsg(e),'err');}
      ed.busy--;drawAtt();
    }
  }
  $('#t-file').onchange=e=>{addFiles(e.target.files);e.target.value='';};
  if(opt.photo){const ti=$('#tf [name=title]');if(ti&&!ti.value)ti.value='Dalla foto del '+fmtDate(Date.now());addFiles([opt.photo]);setTimeout(()=>{ti.select();},50);}
  const dz=$('#t-drop');
  dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over');});dz.addEventListener('dragleave',()=>dz.classList.remove('over'));dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');addFiles(e.dataTransfer.files);});
  $('#t-att').addEventListener('click',async e=>{
    const op=e.target.closest('[data-op]');if(op){openAtt(d.att[+op.dataset.op]);return;}
    const dl=e.target.closest('[data-dl]');if(dl){downloadAtt(d.att[+dl.dataset.dl]);return;}
    const rm=e.target.closest('[data-rm]');if(rm){if(!armed(rm))return;const a=d.att[+rm.dataset.rm];d.att.splice(+rm.dataset.rm,1);drawAtt();
      if(!isNew)await persistTicketPart(d.id,{att:d.att});removeStored([a.p]);}
  });
  $('#t-addnote').onclick=async()=>{const x=$('#t-note').value.trim();if(!x)return;d.notes.push({t:Date.now(),x});$('#t-note').value='';drawNotes();if(!isNew)await persistTicketPart(d.id,{notes:d.notes});};
  $('#t-notes').addEventListener('click',async e=>{const b=e.target.closest('[data-nrm]');if(!b)return;if(!armed(b,'Elimina'))return;d.notes.splice(+b.dataset.nrm,1);drawNotes();if(!isNew)await persistTicketPart(d.id,{notes:d.notes});});
  $('#t-save').onclick=async()=>{
    read();if(!d.title){toast('Il ticket ha bisogno di un titolo','err');$('#tf [name=title]').focus();return;}
    if(d.cat===null){toast('Scegli la macrocategoria (o “Nessuna”)','err');const p=$('#t-cat-pick');p.classList.add('need');p.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>p.classList.remove('need'),1600);return;}
    if(ed.busy){toast('Attendi la fine del caricamento degli allegati','err');return;}
    const b=body(d);
    if(isNew)b.num=Math.max(0,...S.tickets.map(x=>+x.num||0))+1;
    const prev=S.tickets.find(x=>x.id===d.id);
    if(b.status==='fatto'&&!b.doneAt)b.doneAt=Date.now();
    if(b.status!=='fatto')delete b.doneAt;
    if(b.rep&&!b.due&&isNew)b.due=isoDay();
    const nx=b.status==='fatto'&&(!prev||prev.status!=='fatto')?await spawnNext(b):null;
    if(nx)setTimeout(()=>toast(`Il prossimo (#${nx.num}) scade il ${fmtDate(nx.due)}`,'ok'),300);
    if(prev&&prev.status!==b.status)b.notes=(b.notes||[]).concat({t:Date.now(),x:`Stato: ${STAT[prev.status]||'Aperto'} → ${STAT[b.status]}`});
    b.upd=Date.now();
    closeModal();
    if(await put('tickets/'+d.id,b))toast(isNew?`Ticket #${b.num} creato`:'Ticket salvato','ok');
  };
  const del=$('#t-del');
  if(del)del.onclick=async()=>{if(!armed(del,'Conferma eliminazione'))return;const att=d.att.map(a=>a.p);closeModal();await dropUndo('tickets/'+d.id,'Ticket eliminato');};
}

/* ================= WISHLIST ================= */
const priceOf=w=>typeof w.price==='number'?w.price:((w.hist||[]).length?w.hist[w.hist.length-1].p:null);
function wDelta(w){const h=w.hist||[];if(h.length<2)return null;const a=h[h.length-2].p,b=h[h.length-1].p;return a?(b-a)/a:null;}
let sparkN=0;
function spark(h){
  if(!h||h.length<2)return'';
  const ps=h.map(x=>x.p),mn=Math.min(...ps),mx=Math.max(...ps),rg=mx-mn||1;
  const pts=h.map((x,i)=>`${(i/(h.length-1)*100).toFixed(2)},${(44-(x.p-mn)/rg*36).toFixed(2)}`).join(' ');
  const dn=ps[ps.length-1]<ps[0],up=ps[ps.length-1]>ps[0],col=dn?'var(--u1)':up?'var(--u4)':'var(--wl)',id='sg'+(++sparkN);
  return`<svg class="spark" viewBox="0 0 100 48" preserveAspectRatio="none" aria-label="Andamento del prezzo" style="color:${col}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,48 ${pts} 100,48" fill="url(#${id})"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return u;}};
function wFiltered(){
  const f=S.wf;let a=S.wish.slice();
  if(f.status!=='tutti')a=a.filter(w=>(w.status||'voglio')===f.status);
  if(f.cat)a=a.filter(w=>w.cat===f.cat);
  if(f.q){const q=f.q.toLowerCase();a=a.filter(w=>[w.name,w.cat,w.note,w.deck,...(w.links||[])].join(' ').toLowerCase().includes(q));}
  const P=w=>priceOf(w)??-1;
  const cmp={prio:(x,y)=>(x.prio||2)-(y.prio||2)||(y.created||0)-(x.created||0),pd:(x,y)=>P(y)*(y.qty||1)-P(x)*(x.qty||1),pa:(x,y)=>(P(x)<0?9e15:P(x)*(x.qty||1))-(P(y)<0?9e15:P(y)*(y.qty||1)),var:(x,y)=>(wDelta(x)??0)-(wDelta(y)??0),new:(x,y)=>(y.created||0)-(x.created||0)};
  a.sort(cmp[f.sort]||cmp.prio);return a;
}
function wCard(w){
  const c=catOf('wcats',w.cat),col=c?c.c:'#9a9aa3',h=w.hist||[],last=h[h.length-1];
  const p=priceOf(w),qty=w.qty||1,dl=wDelta(w),got=w.status==='preso';
  const under=!got&&w.target&&p!=null&&p<=w.target;
  const initials=String(w.name||'?').split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  const pr=PRIO[w.prio||2],img=w.img?surl(w.img):'';
  const goal=!got&&w.target&&p!=null?Math.min(100,w.target/p*100):null;
  return`<article class="wi${got?' preso':''}" style="--c:${esc(col)}" data-id="${esc(w.id)}">
    <div class="wimg" data-act="edit">${img?`<img src="${esc(img)}" alt="" loading="lazy">`:`<span class="ini">${esc(initials)}</span>`}<span class="prio p${w.prio||2}">Priorità ${pr.n.toLowerCase()}</span>${got?'<span class="gotbadge">Preso</span>':w.mtg?'<span class="autob">Prezzo automatico</span>':''}</div>
    <div class="wb">
      <div class="wtop">${w.cat?`<span class="chip" style="--c:${esc(col)}">${esc(w.cat)}</span>`:''}${under?'<span class="badge">Sotto obiettivo</span>':''}</div>
      <h3>${esc(w.name||'Senza nome')}</h3>
      ${got?`<div class="wprice"><b>${eur(w.paid)}</b><small>pagato${w.gotAt?' il '+fmtDate(w.gotAt):''}</small></div>`:
      `<div class="wprice"><b>${p!=null?eur(p):'—'}</b>${dl!==null?`<span class="delta ${dl<0?'down':dl>0?'up':'flat'}">${dl<0?'▼':dl>0?'▲':'='} ${Math.abs(dl*100).toFixed(1).replace('.',',')}%</span>`:''}${qty>1&&p!=null?`<small>× ${qty} = ${eur(p*qty)}</small>`:''}</div>`}
      ${got?'':spark(h)}
      ${goal!==null?`<div class="goal"><div class="goal-bar"><i style="width:${goal.toFixed(1)}%"></i></div><span>Obiettivo ${eur(w.target)} · ${p<=w.target?'raggiunto':'mancano '+eur(p-w.target)}</span></div>`:''}
      <div class="wmeta">${last?`Prezzo del ${fmtDate(last.d)} · ${last.s==='auto'?(last.src||'automatico'):'inserito a mano'}`:(got?'':'Prezzo non ancora registrato')}</div>
      ${w.pnote&&!got?`<div class="wmeta">${esc(w.pnote)}</div>`:''}
      ${w.note?`<div class="wnote">${esc(w.note)}</div>`:''}
      ${(w.links||[]).length?`<div class="files">${w.links.map(u=>`<a class="file" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join('')}</div>`:''}
      <div class="wf">${got?'':`<button class="btn sm ghost" data-act="price">${w.mtg?ico('refresh'):''}Prezzo</button>`}<button class="btn sm ghost" data-act="edit">Modifica</button><button class="btn sm ${got?'ghost':'ok'}" data-act="got">${got?'Rimetti':'Preso!'}</button></div>
    </div></article>`;
}
function renderWish(){
  sparkN=0;
  const sel=$('#w-cat'),cv=S.wf.cat;
  sel.innerHTML='<option value="">Tutte le categorie</option>'+cfg().wcats.map(c=>`<option ${c.n===cv?'selected':''}>${esc(c.n)}</option>`).join('');
  const want=S.wish.filter(w=>(w.status||'voglio')==='voglio'),got=S.wish.filter(w=>w.status==='preso');
  const tot=want.reduce((s,w)=>s+(priceOf(w)||0)*(w.qty||1),0);
  const under=want.filter(w=>w.target&&priceOf(w)!=null&&priceOf(w)<=w.target).length;
  const down=want.filter(w=>(wDelta(w)??0)<0).length;
  const spent=got.reduce((s,w)=>s+(+w.paid||0),0);
  $('#w-stats').innerHTML=[[eur(tot),'Valore della wishlist','var(--wl)'],[want.length,'Desideri attivi','#fff'],[under,'Sotto il prezzo obiettivo','var(--u1)'],[down,'Prezzi in calo','var(--u1)'],[eur(spent),'Speso per i desideri presi','var(--mut)']]
    .map(([n,l,c])=>`<div class="stat static" style="--c:${c}"><b>${n}</b><span>${l}</span></div>`).join('');
  $('#w-refresh').hidden=!want.some(w=>w.mtg);
  if(!S.loaded.w)return;
  $('#w-sum').innerHTML=want.length?`<b>${want.length} ${plural(want.length,'desiderio','desideri')}</b> per un valore di <b>${eur(tot)}</b>.${under?` ${under} ${plural(under,'è sotto','sono sotto')} il prezzo obiettivo.`:''} Le carte e i mazzi Magic si aggiornano da soli con i prezzi Cardmarket via Scryfall.`:'Aggiungi quello che vuoi comprare: Capri ne segue il prezzo nel tempo. Carte e mazzi Magic si aggiornano da soli.';
  const g=$('#w-grid');const list=wFiltered();
  if(!list.length){g.innerHTML=S.wish.length?`<div class="empty">${emptyBot('search')}<b>Niente con questi filtri</b>Cambia i filtri qui sopra.</div>`:`<div class="empty">${emptyBot('star')}<b>La wishlist è vuota</b>Aggiungi un desiderio con il suo link: una carta Magic, un mazzo, un gadget.</div>`;return;}
  g.innerHTML=list.map(wCard).join('');
}
$('#w-status').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.wf.status=b.dataset.v;$$('#w-status button').forEach(x=>x.classList.toggle('on',x===b));renderWish();});
$('#w-q').addEventListener('input',e=>{S.wf.q=e.target.value.trim();renderWish();});
$('#w-cat').addEventListener('change',e=>{S.wf.cat=e.target.value;renderWish();});
$('#w-sort').addEventListener('change',e=>{S.wf.sort=e.target.value;try{localStorage.setItem('capri-wsort',S.wf.sort);}catch(err){}renderWish();});
try{const v=localStorage.getItem('capri-wsort');if(v){S.wf.sort=v;$('#w-sort').value=v;}}catch(e){}
$('#w-new').onclick=()=>wishModal(null);
$('#w-cats').onclick=()=>catManager('wcats');
$('#w-refresh').onclick=()=>autoPrices(true);
$('#w-grid').addEventListener('click',e=>{
  if(e.target.closest('a'))return;
  const card=e.target.closest('.wi');if(!card)return;const w=S.wish.find(x=>x.id===card.dataset.id);if(!w)return;
  const act=e.target.closest('[data-act]');if(!act)return;
  if(act.dataset.act==='got')gotModal(w);else if(act.dataset.act==='price')priceModal(w);else wishModal(w);
});
/* --- Scryfall (Magic prices) --- */
const SF='https://api.scryfall.com';
let sfLast=0;
async function sfFetch(url,opt={}){const wait=Math.max(0,sfLast+120-Date.now());if(wait)await sleep(wait);sfLast=Date.now();
  const r=await fetch(url,{...opt,headers:{Accept:'application/json',...(opt.headers||{})}});let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok)throw new Error((j&&j.details)||'Scryfall non risponde ('+r.status+')');return j;}
async function sfCard(w){
  const link=(w.links||[]).map(u=>u.match(/scryfall\.com\/card\/([^/]+)\/([^/?#]+)/)).find(Boolean);
  let url;
  if(link)url=`${SF}/cards/${link[1]}/${encodeURIComponent(decodeURIComponent(link[2]))}`;
  else{const q=new URLSearchParams({fuzzy:w.sfname||w.name});if(w.sfset)q.set('set',w.sfset.toLowerCase());url=`${SF}/cards/named?${q}`;}
  const j=await sfFetch(url);
  const pr=j.prices||{};const v=w.foil?pr.eur_foil:(pr.eur??pr.eur_foil);
  if(v==null)throw new Error('nessun prezzo in euro per questa stampa');
  return{p:Math.round(+v*100)/100,src:'Cardmarket (Scryfall)',note:`${j.name} · ${j.set_name}${w.foil?' · foil':''}`};
}
function parseDeck(txt){
  const out=new Map();
  for(let l of String(txt||'').split('\n')){
    l=l.trim();if(!l||/^(\/\/|#)/.test(l)||/^(sideboard|deck|commander|companion|maybeboard|mainboard)\s*:?\s*$/i.test(l))continue;
    let m=l.match(/^(\d+)\s*x?\s+(.+)$/i);let q=1,name=l;if(m){q=+m[1];name=m[2];}
    let set=null;const ms=name.match(/^(.*?)\s+\(([A-Za-z0-9]{2,6})\)(?:\s+\S+)?(?:\s+\*F\*)?$/);if(ms){name=ms[1];set=ms[2].toLowerCase();}
    name=name.replace(/\s+\*F\*$/,'').trim();
    const k=name.toLowerCase()+'|'+(set||'');const x=out.get(k);if(x)x.q+=q;else out.set(k,{q,name,set});
  }
  return[...out.values()];
}
async function sfDeck(w){
  const items=parseDeck(w.deck);if(!items.length)throw new Error('la lista carte è vuota');
  let tot=0,count=0;const miss=[];
  for(let i=0;i<items.length;i+=75){
    const chunk=items.slice(i,i+75);
    const j=await sfFetch(SF+'/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:chunk.map(x=>x.set?{name:x.name,set:x.set}:{name:x.name})})});
    const by=new Map();for(const c of j.data||[]){by.set(c.name.toLowerCase(),c);by.set(c.name.split(' // ')[0].toLowerCase(),c);}
    for(const x of chunk){const c=by.get(x.name.toLowerCase());const v=c&&c.prices?(c.prices.eur??c.prices.eur_foil):null;count+=x.q;if(v==null)miss.push(x.name);else tot+=x.q*+v;}
  }
  return{p:Math.round(tot*100)/100,src:'Cardmarket (Scryfall)',note:`${count} carte${miss.length?` · senza prezzo: ${miss.slice(0,3).join(', ')}${miss.length>3?` e altre ${miss.length-3}`:''}`:''}`};
}
async function refreshPrice(w,quiet){
  const cur=()=>S.wish.find(x=>x.id===w.id)||w;
  try{
    const r=w.mtg==='deck'?await sfDeck(w):await sfCard(w);
    const b=body(cur());const day=isoDay();
    b.hist=(b.hist||[]).filter(h=>!(h.d===day&&h.s==='auto'));b.hist.push({d:day,p:r.p,s:'auto',src:r.src});
    b.hist.sort((a,c)=>a.d<c.d?-1:a.d>c.d?1:0);b.hist=b.hist.slice(-365);
    b.price=b.hist[b.hist.length-1].p;b.pnote=r.note;b.pupd=Date.now();
    await put('wishlist/'+w.id,b);return true;
  }catch(e){
    if(!quiet)toast(w.name+': '+errMsg(e),'err');
    const b=body(cur());b.pnote='Prezzo automatico non trovato: '+errMsg(e);b.pupd=Date.now();await put('wishlist/'+w.id,b);return false;
  }
}
let autoRan=false,autoBusy=false;
async function autoPrices(force){
  if(autoBusy)return;
  const today=isoDay();
  const list=S.wish.filter(w=>w.mtg&&(w.status||'voglio')==='voglio'&&(force||!w.pupd||isoDay(new Date(w.pupd))!==today));
  if(!list.length){if(force)toast('Nessuna carta o mazzo Magic con prezzo automatico');return;}
  autoBusy=true;const btn=$('#w-refresh');btn.disabled=true;let ok=0;
  for(const w of list){if(await refreshPrice(w,true))ok++;}
  autoBusy=false;btn.disabled=false;
  if(force||ok<list.length)toast(`Prezzi aggiornati: ${ok} su ${list.length}`,ok===list.length?'ok':'err');
}
function priceModal(w){
  const h=w.hist||[];
  openModal(`<div class="mh"><h2>Prezzo</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p style="margin-top:0"><b>${esc(w.name)}</b><br><span class="mut small">Ultimo prezzo: ${eur(priceOf(w))}${h.length?' del '+fmtDate(h[h.length-1].d):''}</span></p>
  ${w.mtg?`<button class="btn ok" id="p-auto" type="button" style="width:100%;margin-bottom:12px">${ico('refresh')}Aggiorna ora da Scryfall</button>`:''}
  ${(w.links||[]).length?`<div class="files" style="margin-bottom:12px">${w.links.map(u=>`<a class="file" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">Controlla su ${esc(host(u))}</a>`).join('')}</div>`:''}
  <label class="f"><span>Prezzo di oggi per un pezzo (€)</span><input id="p-val" inputmode="decimal" placeholder="Es. 24,90" autofocus></label>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close>Annulla</button><button class="btn pri" id="p-ok">Registra prezzo</button></div>`);
  const a=$('#p-auto');if(a)a.onclick=async()=>{a.disabled=true;a.textContent='Aggiornamento…';const ok=await refreshPrice(w);closeModal();if(ok)toast('Prezzo aggiornato','ok');};
  $('#p-ok').onclick=async()=>{const p=numIn($('#p-val').value);if(p===null||p<0){toast('Scrivi un prezzo valido, es. 12,50','err');return;}
    const b=body(S.wish.find(x=>x.id===w.id)||w);const day=isoDay();b.hist=(b.hist||[]).filter(x=>!(x.d===day&&x.s!=='auto'));b.hist.push({d:day,p,s:'manuale'});b.hist.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0);b.price=b.hist[b.hist.length-1].p;
    closeModal();if(await put('wishlist/'+w.id,b))toast('Prezzo registrato','ok');};
}
function gotModal(w){
  if(w.status==='preso'){const b=body(w);b.status='voglio';delete b.paid;delete b.gotAt;put('wishlist/'+w.id,b).then(ok=>ok&&toast('Rimesso in lista','ok'));return;}
  const p=priceOf(w);
  openModal(`<div class="mh"><h2>Preso!</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p style="margin-top:0">${esc(w.name)}</p>
  <div class="form"><label class="f two"><span>Quanto l'hai pagato in totale (€)</span><input id="g-paid" inputmode="decimal" value="${p!=null?String(+(p*(w.qty||1)).toFixed(2)).replace('.',','):''}" autofocus></label><label class="f"><span>Data</span><input type="date" id="g-day" value="${isoDay()}"></label></div>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close>Annulla</button><button class="btn pri" id="g-ok">Segna come preso</button></div>`);
  $('#g-ok').onclick=async()=>{const b=body(w);b.status='preso';b.paid=numIn($('#g-paid').value);b.gotAt=$('#g-day').value||isoDay();closeModal();if(await put('wishlist/'+w.id,b))toast('Segnato come preso','ok');};
}
function wishModal(w){
  const isNew=!w;
  const d=w?clone(w):{id:uid(),name:'',cat:S.wf.cat||(cfg().wcats[0]?cfg().wcats[0].n:''),prio:2,qty:1,target:null,links:[],note:'',deck:'',mtg:'',hist:[],status:'voglio',created:Date.now()};
  d.hist=d.hist||[];d.links=d.links||[];d.mtg=d.mtg||'';
  const cats=cfg().wcats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  const ed={busy:0};
  openModal(`<div class="mh"><h2>${isNew?'Nuovo desiderio':'Desiderio'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form class="form" id="wf" autocomplete="off">
    <label class="f full"><span>Nome</span><input name="name" maxlength="200" value="${esc(d.name)}" placeholder="Es. Ragavan, Nimble Pilferer · Mazzo Commander Atraxa · cuffie…" autofocus></label>
    <label class="f"><span>Categoria</span><select name="cat"><option value="">Nessuna</option>${cats.map(c=>`<option ${c.n===d.cat?'selected':''}>${esc(c.n)}</option>`).join('')}</select></label>
    <label class="f"><span>Quantità</span><input name="qty" type="number" min="1" step="1" value="${esc(d.qty||1)}"></label>
    <label class="f"><span>Prezzo obiettivo (€)</span><input name="target" inputmode="decimal" value="${d.target!=null?esc(String(d.target).replace('.',',')):''}" placeholder="Opzionale"></label>
    <div class="f full"><span>Priorità</span><div class="pick three">${[1,2,3].map(p=>`<label style="--u:${PRIO[p].c}"><input type="radio" name="prio" value="${p}" ${(d.prio||2)===p?'checked':''}><b>${PRIO[p].n}</b></label>`).join('')}</div></div>
    <label class="f full"><span>Link (uno per riga: negozio, Cardmarket, Scryfall, Amazon…)</span><textarea name="links" rows="3" placeholder="https://www.cardmarket.com/it/Magic/Products/…">${esc(d.links.join('\n'))}</textarea></label>
    <label class="f full"><span>Prezzo automatico Magic (prezzi Cardmarket tramite Scryfall)</span><select name="mtg" id="w-mtg"><option value="">No, lo inserisco io</option><option value="card" ${d.mtg==='card'?'selected':''}>Sì, è una carta singola</option><option value="deck" ${d.mtg==='deck'?'selected':''}>Sì, è un mazzo (somma della lista carte)</option></select></label>
    <label class="f two" data-m="card"><span>Nome della carta in inglese (se diverso dal nome sopra)</span><input name="sfname" value="${esc(d.sfname||'')}" placeholder="Es. Ragavan, Nimble Pilferer"></label>
    <label class="f" data-m="card"><span>Codice set (opzionale)</span><input name="sfset" value="${esc(d.sfset||'')}" placeholder="Es. MH2" maxlength="6"></label>
    <label class="f row full" data-m="card"><input type="checkbox" name="foil" ${d.foil?'checked':''}><span>Versione foil</span></label>
    <label class="f full" data-m="deck"><span>Lista carte, una per riga (es. “4 Lightning Bolt” oppure “1 Sol Ring (C21) 263”)</span><textarea name="deck" rows="7" placeholder="Incolla qui la lista esportata da Moxfield, Archidekt, MTGA…">${esc(d.deck||'')}</textarea></label>
    <label class="f full"><span>Note</span><textarea name="note" rows="2" placeholder="Edizione, lingua, condizioni, taglia…">${esc(d.note||'')}</textarea></label>
  </form>
  <div class="sec"><div class="sh"><h3>Storico prezzi</h3></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><input id="w-pr" inputmode="decimal" placeholder="Prezzo unitario di oggi (€)" style="flex:1 1 200px;width:auto"><button class="btn" id="w-addp" type="button">Registra prezzo</button></div>
    <div class="hist" id="w-hist"></div></div>
  <div class="sec"><div class="sh"><h3>Immagine</h3><label class="btn ghost sm"><input type="file" accept="image/*" hidden id="w-img">Carica immagine</label></div><div id="w-imgv"></div></div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="w-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="w-save" type="button">${isNew?'Aggiungi':'Salva modifiche'}</button></div>`,{wide:true});
  const showM=()=>{const m=$('#w-mtg').value;$$('[data-m]',DLG).forEach(el=>el.hidden=el.dataset.m!==m);};showM();$('#w-mtg').onchange=showM;
  const drawHist=()=>{$('#w-hist').innerHTML=d.hist.length?d.hist.map((h,i)=>({h,i})).reverse().map(({h,i})=>`<div><span>${fmtDate(h.d)}</span><span class="mut">${h.s==='auto'?esc(h.src||'automatico'):'a mano'}</span><b>${eur(h.p)}</b><button class="btn sm ghost" data-hrm="${i}" aria-label="Elimina" type="button">×</button></div>`).join(''):'<p class="mut small" style="margin:0">Nessun prezzo registrato.</p>';};
  const drawImg=()=>{const el=$('#w-imgv');if(!el)return;const u=d.img?surl(d.img):'';el.innerHTML=ed.busy?'<p class="mut small">Caricamento…</p>':d.img?`<div class="att">${u?`<img src="${esc(u)}" alt="">`:'<span class="ext">img</span>'}<div class="an"><b>Immagine attuale</b></div><div class="aa"><button class="btn sm danger" id="w-imgrm" type="button">Rimuovi</button></div></div>`:'<p class="mut small" style="margin:0">Nessuna immagine: la scheda mostra le iniziali.</p>';
    const rm=$('#w-imgrm');if(rm)rm.onclick=()=>{ed.oldImg=ed.oldImg||d.img;d.img=null;drawImg();};};
  drawHist();drawImg();S.redraw=drawImg;
  $('#w-addp').onclick=()=>{const p=numIn($('#w-pr').value);if(p===null||p<0){toast('Scrivi un prezzo valido, es. 12,50','err');return;}const day=isoDay();d.hist=d.hist.filter(h=>!(h.d===day&&h.s!=='auto'));d.hist.push({d:day,p,s:'manuale'});d.hist.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);$('#w-pr').value='';drawHist();};
  $('#w-hist').addEventListener('click',e=>{const b=e.target.closest('[data-hrm]');if(!b)return;d.hist.splice(+b.dataset.hrm,1);drawHist();});
  $('#w-img').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/^image\//.test(f.type)){toast('Scegli un\'immagine','err');return;}ed.busy=1;drawImg();try{const a=await uploadFile(f);if(d.img)ed.oldImg=ed.oldImg||d.img;d.img=a.p;}catch(err){toast('Immagine non caricata: '+errMsg(err),'err');}ed.busy=0;drawImg();};
  $('#w-save').onclick=async()=>{
    const fd=new FormData($('#wf'));
    d.name=String(fd.get('name')||'').trim();if(!d.name){toast('Dai un nome al desiderio','err');return;}
    if(ed.busy){toast('Attendi il caricamento dell\'immagine','err');return;}
    d.cat=String(fd.get('cat')||'');d.qty=Math.max(1,parseInt(fd.get('qty'),10)||1);d.target=numIn(fd.get('target'));d.prio=+fd.get('prio')||2;
    d.links=String(fd.get('links')||'').split(/\s*\n\s*/).map(s=>s.trim()).filter(Boolean).map(s=>/^https?:\/\//i.test(s)?s:'https://'+s);
    d.note=String(fd.get('note')||'').trim();d.mtg=String(fd.get('mtg')||'');
    d.sfname=String(fd.get('sfname')||'').trim();d.sfset=String(fd.get('sfset')||'').trim();d.foil=!!fd.get('foil');d.deck=String(fd.get('deck')||'').trim();
    if(d.mtg==='deck'&&!d.deck){toast('Incolla la lista delle carte del mazzo','err');return;}
    d.price=d.hist.length?d.hist[d.hist.length-1].p:null;
    const prev=S.wish.find(x=>x.id===d.id);const keyChanged=!prev||['mtg','sfname','sfset','foil','deck','name'].some(k=>(prev[k]||'')!==(d[k]||''))||(prev.links||[]).join()!==d.links.join();
    if(keyChanged)delete d.pupd;
    d.upd=Date.now();
    const b=body(d);closeModal();
    if(ed.oldImg&&ed.oldImg!==d.img)removeStored([ed.oldImg]);
    if(await put('wishlist/'+d.id,b)){toast(isNew?'Aggiunto alla wishlist':'Salvato','ok');if(d.mtg&&keyChanged){const ok=await refreshPrice({...b,id:d.id});if(ok)toast('Prezzo Magic aggiornato','ok');}}
  };
  const del=$('#w-del');if(del)del.onclick=async()=>{if(!armed(del,'Conferma eliminazione'))return;const img=d.img;closeModal();if(await drop('wishlist/'+d.id)){toast('Eliminato','ok');removeStored([img]);}};
}

/* ================= FINANZE ================= */
const GW=$('#f-wrap'),GT=$('#f-grid'),FI=$('#f-input');
const N2=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const PCT=new Intl.NumberFormat('it-IT',{style:'percent',maximumFractionDigits:2});
const GEN=new Intl.NumberFormat('it-IT',{maximumFractionDigits:10});
const serialDate=n=>{const d=new Date(Date.UTC(1899,11,30)+Math.round(n)*864e5);return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear();};
function fmtVal(v,f){
  if(v===null||v===undefined)return'';
  if(FX.isErr(v))return v.err;
  if(typeof v==='boolean')return v?'VERO':'FALSO';
  if(typeof v==='number'){switch(f){case'eur':return EUR.format(v);case'pct':return PCT.format(v);case'num':return N2.format(v);case'date':return serialDate(v);default:return Math.abs(v)>=1e15?v.toExponential(4):GEN.format(v);}}
  return String(v);
}
const sheet=()=>S.sheets.find(s=>s.id===S.as)||null;
const key=(c,r)=>FX.colName(c)+(r+1);
const rawAt=(sh,c,r)=>{const x=sh.cells[key(c,r)];return x&&x.v!=null?String(x.v):'';};
const selR=()=>({c1:Math.min(S.g.c,S.g.c2),c2:Math.max(S.g.c,S.g.c2),r1:Math.min(S.g.r,S.g.r2),r2:Math.max(S.g.r,S.g.r2)});
const tdAt=(c,r)=>{const row=GT.rows[r+1];return row?row.cells[c+1]:null;};
const dirty=new Set(),inflight=new Set();let saveT=null;
function markDirty(id){dirty.add(id);clearTimeout(saveT);saveT=setTimeout(flushSheets,700);setSync('Salvataggio…','warn');}
async function flushSheets(){
  const ids=[...dirty];dirty.clear();
  for(const id of ids){const s=S.sheets.find(x=>x.id===id);if(!s)continue;inflight.add(id);await put('sheets/'+id,body(s));inflight.delete(id);}
}
addEventListener('pagehide',()=>{if(dirty.size)flushSheets();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty.size){clearTimeout(saveT);flushSheets();}});
const UNDO=[];
function pushUndo(ids){UNDO.push(ids.map(id=>{const s=S.sheets.find(x=>x.id===id);return s?{id,j:JSON.stringify({cells:s.cells,rows:s.rows,cols:s.cols,cw:s.cw||{}})}:null;}).filter(Boolean));if(UNDO.length>80)UNDO.shift();}
function undo(){const u=UNDO.pop();if(!u){toast('Niente da annullare');return;}for(const x of u){const s=S.sheets.find(y=>y.id===x.id);if(!s)continue;Object.assign(s,JSON.parse(x.j));markDirty(s.id);}renderGrid();}
function onSheets(docs){
  const list=[];
  for(const d of docs){
    const loc=S.sheets.find(x=>x.id===d.id);
    if(loc&&(dirty.has(d.id)||inflight.has(d.id)||pend['sheets/'+d.id]>0)){list.push(loc);continue;}
    const s=clone(d.data);s.id=d.id;s.cells=s.cells||{};s.rows=s.rows||40;s.cols=s.cols||12;s.cw=s.cw||{};list.push(s);
  }
  for(const loc of S.sheets){if(!list.includes(loc)&&(dirty.has(loc.id)||inflight.has(loc.id)))list.push(loc);}
  list.sort((a,b)=>(a.ord||0)-(b.ord||0)||String(a.name).localeCompare(String(b.name)));
  S.sheets=list;S.loaded.s=1;
  if(!list.some(s=>s.id===S.as))S.as=list[0]?list[0].id:null;
  renderTabs();
  if(S.ed)S.needRender=true;else if(S.view==='finanze'&&S.fsub==='fogli')renderFin();
}
function renderTabs(){
  const t=$('#f-tabs');
  const n=S.sheets.length;
  if(!n){t.innerHTML='';return;}
  t.innerHTML=S.sheets.map(s=>`<button class="tab${s.id===S.as?' on':''}" data-sid="${esc(s.id)}">${ico('sheet')}${esc(s.name)}</button>`).join('')+`<button class="tab more" id="f-sheetmenu" title="Rinomina, duplica, scarica o elimina il foglio" aria-label="Opzioni foglio">${ico('menu')}</button>`;
}
$('#f-tabs').addEventListener('click',e=>{
  if(e.target.closest('#f-sheetmenu')){sheetMenu();return;}
  const b=e.target.closest('[data-sid]');if(!b)return;if(S.ed)commitEdit(0,0);
  if(b.dataset.sid===S.as){sheetMenu();return;}
  S.as=b.dataset.sid;S.g={c:0,r:0,c2:0,r2:0};renderTabs();renderGrid();
});
function uniqueName(base){let n=base,i=2;const has=x=>S.sheets.some(s=>s.name.toLowerCase()===x.toLowerCase());while(has(n))n=base+' '+(i++);return n;}
function newSheet(name,src){
  const ord=Math.max(0,...S.sheets.map(s=>s.ord||0))+1;
  const s={id:uid(),name:uniqueName(name||'Foglio '+(S.sheets.length+1)),ord,rows:src?src.rows:40,cols:src?src.cols:12,cw:src?clone(src.cw||{}):{},cells:src?clone(src.cells):{}};
  S.sheets.push(s);S.as=s.id;S.g={c:0,r:0,c2:0,r2:0};renderTabs();renderGrid();markDirty(s.id);
}
function sheetCsv(sh){
  const ctx=FX.makeCtx(S.sheets);let maxR=-1,maxC=-1;
  for(const k in sh.cells){const m=k.match(/^([A-Z]+)(\d+)$/);if(!m||sh.cells[k].v==null||sh.cells[k].v==='')continue;maxR=Math.max(maxR,+m[2]-1);maxC=Math.max(maxC,FX.colIdx(m[1]));}
  const NF=new Intl.NumberFormat('it-IT',{useGrouping:false,maximumFractionDigits:10});
  const rows=[];for(let r=0;r<=maxR;r++){const row=[];for(let c=0;c<=maxC;c++){const cell=sh.cells[key(c,r)];let v=cell&&cell.v!=null&&cell.v!==''?ctx.value(sh,c,r):'';
    let s=typeof v==='number'?NF.format(v):FX.isErr(v)?v.err:typeof v==='boolean'?(v?'VERO':'FALSO'):String(v??'');if(/[;"\n]/.test(s))s='"'+s.replace(/"/g,'""')+'"';row.push(s);}rows.push(row.join(';'));}
  return'﻿'+rows.join('\r\n');
}
function saveBlob(name,blob){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
function sheetMenu(){
  const sh=sheet();if(!sh)return;
  openModal(`<div class="mh"><h2>Foglio</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <label class="f"><span>Nome</span><input id="sm-name" value="${esc(sh.name)}" maxlength="40" autofocus></label>
  <p class="mut small">Le formule degli altri fogli che puntano a questo vengono aggiornate quando lo rinomini.</p>
  <div class="mf"><button class="btn danger" id="sm-del">Elimina foglio</button><button class="btn ghost" id="sm-dup">Duplica</button><button class="btn ghost" id="sm-csv">Scarica per Excel (CSV)</button><span class="sp"></span><button class="btn pri" id="sm-ok">Rinomina</button></div>`);
  $('#sm-ok').onclick=()=>{
    const nn=$('#sm-name').value.trim().replace(/[!'"]/g,'');if(!nn){toast('Il nome non può essere vuoto','err');return;}
    if(nn===sh.name){closeModal();return;}
    if(S.sheets.some(s=>s!==sh&&s.name.toLowerCase()===nn.toLowerCase())){toast('Esiste già un foglio con questo nome','err');return;}
    pushUndo(S.sheets.map(s=>s.id));
    for(const s of S.sheets){let ch=false;for(const k in s.cells){const c=s.cells[k];if(typeof c.v==='string'&&c.v[0]==='='){const nv=FX.renameSheet(c.v,sh.name,nn);if(nv!==c.v){c.v=nv;ch=true;}}}if(ch)markDirty(s.id);}
    sh.name=nn;markDirty(sh.id);closeModal();renderTabs();renderGrid();
  };
  $('#sm-dup').onclick=()=>{closeModal();newSheet(sh.name+' copia',sh);};
  $('#sm-csv').onclick=()=>{saveBlob(sh.name.replace(/[^\w\- ]+/g,'_')+'.csv',new Blob([sheetCsv(sh)],{type:'text/csv;charset=utf-8'}));closeModal();};
  const del=$('#sm-del');del.onclick=async()=>{if(!armed(del,'Conferma eliminazione'))return;closeModal();const id=sh.id;S.sheets=S.sheets.filter(s=>s.id!==id);dirty.delete(id);S.as=S.sheets[0]?S.sheets[0].id:null;renderTabs();renderGrid();if(await drop('sheets/'+id))toast('Foglio eliminato','ok');};
}
function renderGrid(){
  S.needRender=false;
  const sh=sheet();
  if(!sh){
    GT.style.width='';
    GT.innerHTML=`<tbody><tr><td style="height:auto;white-space:normal;padding:56px 24px;text-align:center;cursor:default;border:0;color:var(--mut)">${S.loaded.s?`<b style="color:#fff;font-size:19px;display:block">Nessun foglio</b>Premi “Nuovo foglio” per iniziare.`:'Caricamento…'}</td></tr></tbody>`;
    $('#f-stat').innerHTML='';return;
  }
  const ctx=FX.makeCtx(S.sheets);S.ctx=ctx;
  const R=sh.rows,C=sh.cols,s=selR();
  let w=46,h='<thead><tr><th class="corner" data-all="1"></th>';
  for(let c=0;c<C;c++){const cw=+(sh.cw&&sh.cw[c])||110;w+=cw;h+=`<th data-col="${c}" style="width:${cw}px">${FX.colName(c)}<i class="rz" data-rz="${c}"></i></th>`;}
  h+='</tr></thead><tbody>';
  for(let r=0;r<R;r++){
    h+=`<tr><th data-row="${r}">${r+1}</th>`;
    for(let c=0;c<C;c++){
      const cell=sh.cells[FX.colName(c)+(r+1)];let txt='',cls='';
      if(cell&&cell.v!=null&&cell.v!==''){const v=ctx.value(sh,c,r);txt=fmtVal(v,cell.f);
        if(typeof v==='number'){cls='n';if(v<0&&!cell.k)cls+=' neg';}else if(FX.isErr(v))cls='e';else if(typeof v==='boolean')cls='n';}
      if(cell&&cell.b)cls+=' b';
      if(c>=s.c1&&c<=s.c2&&r>=s.r1&&r<=s.r2)cls+=' sel';
      if(c===S.g.c&&r===S.g.r)cls+=' cur';
      h+=`<td data-c="${c}" data-r="${r}"${cls?` class="${cls.trim()}"`:''}${cell&&cell.k?` style="color:${esc(cell.k)}"`:''}>${esc(txt)}</td>`;
    }
    h+='</tr>';
  }
  GT.innerHTML=h+'</tbody>';GT.style.width=w+'px';
  paintHeads();updateBar();updateStat();paintTools();
}
function paintHeads(){
  $$('th.hl',GT).forEach(t=>t.classList.remove('hl'));const s=selR();
  for(let c=s.c1;c<=s.c2;c++){const t=GT.rows[0]&&GT.rows[0].cells[c+1];if(t)t.classList.add('hl');}
  for(let r=s.r1;r<=s.r2;r++){const t=GT.rows[r+1]&&GT.rows[r+1].cells[0];if(t)t.classList.add('hl');}
}
function paintTools(){
  const sh=sheet();if(!sh)return;const x=sh.cells[key(S.g.c,S.g.r)]||{};
  $$('#f-tools [data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===(x.f||'gen')));
  $('#f-tools [data-t=bold]').classList.toggle('on',!!x.b);
}
function paintSel(){
  if(!sheet())return;
  $$('td.sel,td.cur',GT).forEach(t=>t.classList.remove('sel','cur'));
  const s=selR();
  for(let r=s.r1;r<=s.r2;r++)for(let c=s.c1;c<=s.c2;c++){const t=tdAt(c,r);if(t)t.classList.add('sel');}
  const t=tdAt(S.g.c,S.g.r);if(t)t.classList.add('cur');
  paintHeads();updateBar();updateStat();paintTools();
}
function updateBar(){
  const sh=sheet();if(!sh)return;const s=selR();
  $('#f-addr').textContent=s.c1===s.c2&&s.r1===s.r2?key(s.c1,s.r1):key(s.c1,s.r1)+':'+key(s.c2,s.r2);
  if(!S.ed)FI.value=rawAt(sh,S.g.c,S.g.r);
}
function updateStat(){
  const sh=sheet(),ctx=S.ctx;if(!sh||!ctx)return;const s=selR();const nums=[];let cnt=0;
  if((s.c2-s.c1+1)*(s.r2-s.r1+1)>20000){$('#f-stat').innerHTML='';return;}
  for(let r=s.r1;r<=s.r2;r++)for(let c=s.c1;c<=s.c2;c++){const cell=sh.cells[key(c,r)];if(!cell||cell.v==null||cell.v==='')continue;cnt++;const v=ctx.value(sh,c,r);if(typeof v==='number')nums.push(v);}
  const fm=(sh.cells[key(S.g.c,S.g.r)]||{}).f;const F=v=>fmtVal(v,fm==='eur'||fm==='pct'||fm==='num'?fm:'num');
  if(!nums.length){$('#f-stat').innerHTML=cnt>1?`<span>Conteggio <b>${cnt}</b></span>`:'<span>Doppio clic (o doppio tocco) su una cella per modificarla · scrivi “=” per iniziare una formula</span>';return;}
  const sum=nums.reduce((a,b)=>a+b,0);
  $('#f-stat').innerHTML=`<span>Somma <b>${F(sum)}</b></span><span>Media <b>${F(sum/nums.length)}</b></span><span>Min <b>${F(Math.min(...nums))}</b></span><span>Max <b>${F(Math.max(...nums))}</b></span><span>Conteggio <b>${cnt}</b></span>`;
}
function grow(sh,r,c){let ch=false;if(r>=sh.rows){sh.rows=r+10;ch=true;}if(c>=sh.cols){sh.cols=c+1;ch=true;}if(ch)markDirty(sh.id);return ch;}
function move(dc,dr,ext){
  const sh=sheet();if(!sh)return;
  if(ext){S.g.c2=clamp(S.g.c2+dc,0,sh.cols-1);S.g.r2=clamp(S.g.r2+dr,0,sh.rows-1);paintSel();}
  else{const nc=Math.max(0,S.g.c+dc),nr=Math.max(0,S.g.r+dr);S.g={c:nc,r:nr,c2:nc,r2:nr};if(grow(sh,nr,nc))renderGrid();else paintSel();}
  const t=tdAt(ext?S.g.c2:S.g.c,ext?S.g.r2:S.g.r);if(t)t.scrollIntoView({block:'nearest',inline:'nearest'});
}
function setCellRaw(c,r,v){
  const sh=sheet();const k=key(c,r);const cur=sh.cells[k];const old=cur&&cur.v!=null?String(cur.v):'';
  if(old===v)return false;
  pushUndo([sh.id]);
  if(v===''){if(cur){delete cur.v;if(!cur.f&&!cur.b&&!cur.k)delete sh.cells[k];}}
  else{sh.cells[k]={...(cur||{}),v};if(v[0]!=='='&&!sh.cells[k].f){if(/€/.test(v)&&FX.parseNum(v)!==null)sh.cells[k].f='eur';else if(/%\s*$/.test(v)&&FX.parseNum(v)!==null)sh.cells[k].f='pct';}}
  markDirty(sh.id);return true;
}
function startEdit(init){
  const sh=sheet();if(!sh||S.ed)return;
  const td=tdAt(S.g.c,S.g.r);if(!td)return;
  S.g.c2=S.g.c;S.g.r2=S.g.r;paintSel();
  const raw=init!==undefined?init:rawAt(sh,S.g.c,S.g.r);
  const inp=document.createElement('input');inp.className='cedit';inp.value=raw;inp.spellcheck=false;inp.autocomplete='off';inp.setAttribute('aria-label','Modifica cella '+key(S.g.c,S.g.r));
  td.appendChild(inp);inp.focus({preventScroll:true});inp.setSelectionRange(inp.value.length,inp.value.length);
  S.ed={el:inp,c:S.g.c,r:S.g.r,from:'cell'};FI.value=raw;
  inp.addEventListener('input',()=>{FI.value=inp.value;S.pick=null;});
  inp.addEventListener('keydown',edKey);
  inp.addEventListener('blur',()=>setTimeout(()=>{if(S.ed&&S.ed.el===inp&&document.activeElement!==inp)commitEdit(0,0,true);},0));
}
function edKey(e){
  if(e.key==='Enter'){e.preventDefault();commitEdit(0,e.shiftKey?-1:1);}
  else if(e.key==='Tab'){e.preventDefault();commitEdit(e.shiftKey?-1:1,0);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelEdit();}
}
function commitEdit(dc,dr,noFocus){
  const ed=S.ed;if(!ed)return;S.ed=null;S.pick=null;
  const v=ed.el.value;
  if(ed.from==='cell')ed.el.remove();else FI.blur();
  setCellRaw(ed.c,ed.r,v.trim()===''?'':v);
  S.g={c:ed.c,r:ed.r,c2:ed.c,r2:ed.r};
  renderGrid();
  if(dc||dr)move(dc,dr);
  if(!noFocus)GW.focus({preventScroll:true});
}
function cancelEdit(){const ed=S.ed;if(!ed)return;S.ed=null;S.pick=null;if(ed.from==='cell')ed.el.remove();else FI.blur();if(S.needRender)renderGrid();else paintSel();GW.focus({preventScroll:true});}
FI.addEventListener('focus',()=>{
  if(!sheet()){FI.blur();return;}
  if(S.ed&&S.ed.from==='cell'){const v=S.ed.el.value;S.ed.el.remove();S.ed={el:FI,c:S.ed.c,r:S.ed.r,from:'bar'};FI.value=v;return;}
  if(!S.ed){S.g.c2=S.g.c;S.g.r2=S.g.r;paintSel();S.ed={el:FI,c:S.g.c,r:S.g.r,from:'bar'};}
});
FI.addEventListener('input',()=>{S.pick=null;});
FI.addEventListener('keydown',edKey);
FI.addEventListener('blur',()=>setTimeout(()=>{if(S.ed&&S.ed.el===FI&&document.activeElement!==FI)commitEdit(0,0,true);},0));
function insertRef(c,r){
  const el=S.ed.el;const a=el.selectionStart??el.value.length,b=el.selectionEnd??a;const t=key(c,r);
  el.setRangeText(t,a,b,'end');S.pick={c,r,start:a,end:a+t.length};
  if(S.ed.from==='cell')FI.value=el.value;
  hiliteRef(c,r,c,r);
}
function extendPick(c,r){
  const p=S.pick,el=S.ed.el;if(!p)return;
  const a=key(Math.min(p.c,c),Math.min(p.r,r)),b=key(Math.max(p.c,c),Math.max(p.r,r));const t=a===b?a:a+':'+b;
  el.setRangeText(t,p.start,p.end,'end');p.end=p.start+t.length;
  if(S.ed.from==='cell')FI.value=el.value;
  hiliteRef(p.c,p.r,c,r);
}
function hiliteRef(c1,r1,c2,r2){$$('td.ref',GT).forEach(t=>t.classList.remove('ref'));for(let r=Math.min(r1,r2);r<=Math.max(r1,r2);r++)for(let c=Math.min(c1,c2);c<=Math.max(c1,c2);c++){const t=tdAt(c,r);if(t)t.classList.add('ref');}}
let drag=null;
GT.addEventListener('pointerdown',e=>{
  const sh=sheet();if(!sh)return;
  if(e.target.classList.contains('rz')){startResize(e);return;}
  const td=e.target.closest('td[data-c]'),th=e.target.closest('th');
  if(td){
    const c=+td.dataset.c,r=+td.dataset.r;
    if(S.ed&&S.ed.from==='cell'&&S.ed.c===c&&S.ed.r===r)return;
    if(S.ed&&S.ed.el.value.trim().startsWith('=')){e.preventDefault();insertRef(c,r);drag={pick:true};return;}
    const touch=e.pointerType!=='mouse';
    if(S.ed)commitEdit(0,0,true);
    if(touch&&!e.shiftKey&&c===S.g.c&&r===S.g.r&&S.g.c2===c&&S.g.r2===r){startEdit();return;}
    if(e.shiftKey){S.g.c2=c;S.g.r2=r;}else S.g={c,r,c2:c,r2:r};
    paintSel();
    if(!touch){e.preventDefault();drag={sel:true};GW.focus({preventScroll:true});}
  }else if(th){
    if(S.ed)commitEdit(0,0,true);
    if(th.dataset.col!==undefined){const c=+th.dataset.col;S.g={c,r:0,c2:c,r2:sh.rows-1};}
    else if(th.dataset.row!==undefined){const r=+th.dataset.row;S.g={c:0,r,c2:sh.cols-1,r2:r};}
    else if(th.dataset.all){S.g={c:0,r:0,c2:sh.cols-1,r2:sh.rows-1};}
    paintSel();if(e.pointerType==='mouse'){e.preventDefault();GW.focus({preventScroll:true});}
  }
});
GT.addEventListener('pointermove',e=>{
  if(!drag)return;const td=e.target.closest('td[data-c]');if(!td)return;const c=+td.dataset.c,r=+td.dataset.r;
  if(drag.pick&&S.ed)extendPick(c,r);
  else if(drag.sel&&(S.g.c2!==c||S.g.r2!==r)){S.g.c2=c;S.g.r2=r;paintSel();}
});
addEventListener('pointerup',()=>{drag=null;});
GT.addEventListener('dblclick',e=>{const td=e.target.closest('td[data-c]');if(td&&!S.ed)startEdit();});
GW.addEventListener('keydown',e=>{
  if(S.ed||e.target!==GW)return;const sh=sheet();if(!sh)return;
  const k=e.key,mod=e.ctrlKey||e.metaKey;
  if(mod&&k.toLowerCase()==='z'){e.preventDefault();undo();return;}
  if(mod&&k.toLowerCase()==='b'){e.preventDefault();tool('bold');return;}
  if(mod||e.altKey)return;
  const mv={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[k];
  if(mv){e.preventDefault();move(mv[0],mv[1],e.shiftKey);return;}
  if(k==='Enter'){e.preventDefault();move(0,e.shiftKey?-1:1);return;}
  if(k==='Tab'){e.preventDefault();move(e.shiftKey?-1:1,0);return;}
  if(k==='F2'){e.preventDefault();startEdit();return;}
  if(k==='Delete'||k==='Backspace'){e.preventDefault();tool('clear');return;}
  if(k.length===1){e.preventDefault();startEdit(k);}
});
document.addEventListener('copy',e=>{
  if(S.view!=='finanze'||S.ed||document.activeElement!==GW)return;const sh=sheet();if(!sh)return;
  const s=selR(),rows=[],cells=[];
  for(let r=s.r1;r<=s.r2;r++){const row=[],cr=[];for(let c=s.c1;c<=s.c2;c++){row.push(rawAt(sh,c,r));cr.push(clone(sh.cells[key(c,r)]||null));}rows.push(row);cells.push(cr);}
  const txt=rows.map(r=>r.join('\t')).join('\n');
  e.clipboardData.setData('text/plain',txt);e.preventDefault();
  S.clip={txt,rows,cells,c:s.c1,r:s.r1};toast('Copiato');
});
document.addEventListener('paste',e=>{
  if(S.view!=='finanze'||S.ed||document.activeElement!==GW)return;const sh=sheet();if(!sh)return;
  const txt=(e.clipboardData&&e.clipboardData.getData('text/plain'))||'';if(!txt)return;e.preventDefault();
  const internal=S.clip&&S.clip.txt===txt;
  const rows=internal?S.clip.rows:txt.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(l=>l.split('\t'));
  const s=selR();const single=rows.length===1&&rows[0].length===1;
  const H=single?s.r2-s.r1+1:rows.length,W=single?s.c2-s.c1+1:Math.max(...rows.map(r=>r.length));
  pushUndo([sh.id]);grow(sh,s.r1+H-1,s.c1+W-1);
  for(let i=0;i<H;i++)for(let j=0;j<W;j++){
    const si=single?0:i,sj=single?0:j;let raw=(rows[si]||[])[sj];if(raw===undefined)continue;
    const tc=s.c1+j,tr=s.r1+i,k=key(tc,tr);
    let cell=internal?clone(S.clip.cells[si][sj])||{}:{...(sh.cells[k]||{})};
    if(internal&&raw.startsWith('='))raw=FX.shift(raw,tr-(S.clip.r+si),tc-(S.clip.c+sj));
    if(raw==='')delete cell.v;else cell.v=raw;
    if(cell.v===undefined&&!cell.f&&!cell.b&&!cell.k)delete sh.cells[k];else sh.cells[k]=cell;
  }
  S.g.c2=s.c1+W-1;S.g.r2=s.r1+H-1;markDirty(sh.id);renderGrid();
});
function forSel(fn){const s=selR();for(let r=s.r1;r<=s.r2;r++)for(let c=s.c1;c<=s.c2;c++)fn(c,r,key(c,r));}
function structural(axis,delta){
  const sh=sheet();const k=axis==='r'?Math.min(S.g.r,S.g.r2):Math.min(S.g.c,S.g.c2);
  if(delta<0&&(axis==='r'?sh.rows:sh.cols)<=1)return;
  pushUndo(S.sheets.map(s=>s.id));
  const nm=sh.name.toLowerCase();
  for(const s of S.sheets){let ch=false;for(const kk in s.cells){const cell=s.cells[kk];if(typeof cell.v==='string'&&cell.v[0]==='='){const nv=FX.restructure(cell.v,axis,k,delta,ref=>ref?ref.toLowerCase()===nm:s.id===sh.id);if(nv!==cell.v){cell.v=nv;ch=true;}}}if(ch&&s.id!==sh.id)markDirty(s.id);}
  const nc={};
  for(const kk in sh.cells){const m=kk.match(/^([A-Z]+)(\d+)$/);if(!m)continue;let c=FX.colIdx(m[1]),r=+m[2]-1;let p=axis==='r'?r:c;
    if(delta<0&&p===k)continue;if(delta>0&&p>=k)p++;else if(delta<0&&p>k)p--;
    if(axis==='r')r=p;else c=p;nc[key(c,r)]=sh.cells[kk];}
  sh.cells=nc;
  if(axis==='r')sh.rows=Math.max(1,sh.rows+delta);
  else{sh.cols=Math.max(1,sh.cols+delta);const cw={};for(const i in sh.cw||{}){let p=+i;if(delta<0&&p===k)continue;if(delta>0&&p>=k)p++;else if(delta<0&&p>k)p--;cw[p]=sh.cw[i];}sh.cw=cw;}
  S.g={c:Math.min(S.g.c,sh.cols-1),r:Math.min(S.g.r,sh.rows-1)};S.g.c2=S.g.c;S.g.r2=S.g.r;
  markDirty(sh.id);renderGrid();
}
function chartSel(){
  const sh=sheet(),ctx=S.ctx;if(!sh||!ctx)return;const s=selR();const rows=[];let fm=null;
  for(let r=s.r1;r<=s.r2;r++){
    const vals=[];for(let c=s.c1;c<=s.c2;c++)vals.push({c,v:ctx.value(sh,c,r)});
    const nums=vals.filter(x=>typeof x.v==='number');if(!nums.length)continue;
    const n=nums[nums.length-1];if(fm===null)fm=(sh.cells[key(n.c,r)]||{}).f||'';
    const lab=vals.find(x=>typeof x.v==='string'&&x.v.trim());
    let label=lab?lab.v:'';if(!label&&s.c1>0){const a=ctx.value(sh,0,r);label=typeof a==='string'?a:'';}
    rows.push({label:label||'Riga '+(r+1),val:n.v});
  }
  if(!rows.length){toast('Seleziona celle con dei numeri (e se vuoi le etichette a sinistra), poi premi Grafico','err');return;}
  const mx=Math.max(...rows.map(r=>Math.abs(r.val)))||1,tot=rows.reduce((a,r)=>a+r.val,0),F=v=>fmtVal(v,fm||'num');
  openModal(`<div class="mh"><h2>Grafico</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mut small" style="margin-top:0">${esc(sh.name)} · ${key(s.c1,s.r1)}:${key(s.c2,s.r2)} · totale <b style="color:#fff">${F(tot)}</b></p>
  <div class="bars">${rows.map(r=>`<div class="bar"><span class="bl" title="${esc(r.label)}">${esc(r.label)}</span><div class="bt"><i class="${r.val<0?'neg':''}" style="width:${(Math.abs(r.val)/mx*100).toFixed(2)}%"></i></div><b>${F(r.val)}</b></div>`).join('')}</div>`,{wide:true});
}
function tool(t,arg){
  const sh=sheet();if(!sh)return;if(S.ed)commitEdit(0,0,true);
  const s=selR();
  if(t==='undo'){undo();return;}
  if(t==='chart'){chartSel();return;}
  if(t==='rowins')return structural('r',1);if(t==='rowdel')return structural('r',-1);
  if(t==='colins')return structural('c',1);if(t==='coldel')return structural('c',-1);
  pushUndo([sh.id]);
  if(t==='fmt')forSel((c,r,k)=>{const x=sh.cells[k]||{};if(arg==='gen')delete x.f;else x.f=arg;if(Object.keys(x).length)sh.cells[k]=x;});
  else if(t==='bold'){const on=!(sh.cells[key(S.g.c,S.g.r)]||{}).b;forSel((c,r,k)=>{const x=sh.cells[k]||{};if(on)x.b=true;else delete x.b;if(Object.keys(x).length)sh.cells[k]=x;else delete sh.cells[k];});}
  else if(t==='color')forSel((c,r,k)=>{const x=sh.cells[k]||{};if(arg)x.k=arg;else delete x.k;if(Object.keys(x).length)sh.cells[k]=x;else delete sh.cells[k];});
  else if(t==='clear')forSel((c,r,k)=>{const x=sh.cells[k];if(!x)return;delete x.v;if(!x.f&&!x.b&&!x.k)delete sh.cells[k];});
  else if(t==='filldown'||t==='fillright'){
    const down=t==='filldown';
    if(down?s.r1===s.r2:s.c1===s.c2){UNDO.pop();toast(down?'Seleziona la cella da copiare e le celle sotto (trascina o Maiusc+clic)':'Seleziona la cella da copiare e le celle a destra');return;}
    if(down){for(let c=s.c1;c<=s.c2;c++){const src=sh.cells[key(c,s.r1)];for(let r=s.r1+1;r<=s.r2;r++){const k=key(c,r);if(!src){delete sh.cells[k];continue;}const x=clone(src);if(typeof x.v==='string'&&x.v[0]==='=')x.v=FX.shift(x.v,r-s.r1,0);sh.cells[k]=x;}}}
    else{for(let r=s.r1;r<=s.r2;r++){const src=sh.cells[key(s.c1,r)];for(let c=s.c1+1;c<=s.c2;c++){const k=key(c,r);if(!src){delete sh.cells[k];continue;}const x=clone(src);if(typeof x.v==='string'&&x.v[0]==='=')x.v=FX.shift(x.v,0,c-s.c1);sh.cells[k]=x;}}}
  }
  markDirty(sh.id);renderGrid();
}
$('#f-tools').addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
$('#f-tools').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.f)tool('fmt',b.dataset.f);else if(b.dataset.k!==undefined)tool('color',b.dataset.k);else if(b.dataset.t)tool(b.dataset.t);
  if(matchMedia('(pointer:fine)').matches&&b.dataset.t!=='chart')GW.focus({preventScroll:true});
});
function startResize(e){
  e.preventDefault();e.stopPropagation();const c=+e.target.dataset.rz;const th=e.target.parentElement;const sx=e.clientX,sw=th.offsetWidth,tw=GT.offsetWidth;let w=sw;
  const mv=ev=>{w=Math.max(48,sw+ev.clientX-sx);th.style.width=w+'px';GT.style.width=(tw+w-sw)+'px';};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);const sh=sheet();if(!sh)return;pushUndo([sh.id]);sh.cw=sh.cw||{};sh.cw[c]=Math.round(w);markDirty(sh.id);};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);
}
const FNHELP=[
  ['SOMMA · SUM','=SOMMA(B2:B10)','Somma i numeri'],['MEDIA · AVERAGE','=MEDIA(B2:B10)','Media aritmetica'],['MIN · MAX','=MAX(B2:B10)','Valore minimo o massimo'],
  ['MEDIANA · MEDIAN','=MEDIANA(B2:B10)','Valore centrale'],['CONTA.NUMERI · COUNT','=CONTA.NUMERI(B2:B30)','Quanti numeri ci sono'],['CONTA.VALORI · COUNTA','=CONTA.VALORI(A2:A20)','Quante celle non vuote'],
  ['SE · IF','=SE(B5>1000;"Alto";"Ok")','Condizione: se vero…, altrimenti…'],['SE.ERRORE · IFERROR','=SE.ERRORE(B2/B3;0)','Sostituisce un errore'],['E · O · NON','=E(B2>0;C2>0)','Logica AND, OR, NOT'],
  ['SOMMA.SE · SUMIF','=SOMMA.SE(A2:A30;"Spesa";B2:B30)','Somma solo dove il criterio è vero (anche ">100", "Sp*")'],['CONTA.SE · COUNTIF','=CONTA.SE(B2:B30;">50")','Conta dove il criterio è vero'],['MEDIA.SE · AVERAGEIF','=MEDIA.SE(A2:A30;"Svago";B2:B30)','Media condizionata'],
  ['MATR.SOMMA.PRODOTTO · SUMPRODUCT','=MATR.SOMMA.PRODOTTO(B2:B5;C2:C5)','Somma dei prodotti riga per riga'],['CERCA.VERT · VLOOKUP','=CERCA.VERT("Affitto";A2:B20;2;FALSO)','Cerca nella prima colonna e restituisce un valore'],
  ['ARROTONDA · ROUND','=ARROTONDA(B2;2)','Arrotonda ai decimali (anche .PER.ECC e .PER.DIF)'],['INT · ASS · RADQ','=ASS(B2)','Intero, valore assoluto, radice'],['POTENZA · RESTO','=POTENZA(1,05;10)','Potenza e resto della divisione'],
  ['RATA · PMT','=RATA(3%/12;240;-150000)','Rata di un prestito o mutuo'],['VAL.FUT · FV','=VAL.FUT(4%/12;120;-200)','Valore futuro di un risparmio periodico'],
  ['OGGI · TODAY','=OGGI()','Data di oggi (usa il formato Data)'],['CONCATENA · &','="Totale: "&B10','Unisce testi'],['LUNGHEZZA · MAIUSC · MINUSC','=MAIUSC(A2)','Funzioni sul testo'],
];
const showHelp=()=>openModal(`<div class="mh"><h2>Funzioni e formule</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <ul class="tips"><li>Una formula inizia con <b>=</b>. Operatori: + − * / ^ e % (es. <b>=B2*22%</b>), confronti = &lt;&gt; &lt; &gt; &lt;= &gt;=.</li>
  <li>Separa gli argomenti con <b>;</b> (come in Excel italiano) o con la virgola. Con il punto e virgola puoi scrivere i decimali con la virgola: <b>=ARROTONDA(2,345;2)</b>.</li>
  <li>Mentre scrivi una formula, <b>clicca o trascina sulle celle</b> per inserirne il riferimento.</li>
  <li><b>$</b> blocca colonna o riga quando copi o usi “Riempi” (es. <b>=B2/$B$10</b>).</li>
  <li>Riferimenti ad altri fogli: <b>=Entrate!B4</b> oppure <b>='Spese casa'!B4</b>.</li>
  <li>Copia e incolla (Ctrl/⌘+C, V) spostano le formule come in Excel; Ctrl/⌘+Z annulla; puoi incollare righe copiate da Excel o Google Fogli.</li>
  <li>Seleziona etichette e numeri e premi <b>Grafico</b> per vederli a barre. Dal menu ⋯ del foglio lo scarichi per Excel.</li></ul>
  <div class="fnlist">${FNHELP.map(([n,x,d])=>`<div><span><code>${esc(n)}</code><br><span class="mut small">${esc(d)}</span></span><span>${esc(x)}</span></div>`).join('')}</div>`,{wide:true});

/* ================= SPESE ================= */
const MESI=new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'});
const DAYF=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'});
const cap=t=>t?t[0].toUpperCase()+t.slice(1):t;
const monthLabel=m=>cap(MESI.format(new Date(m+'-15T12:00:00')));
const monthName=m=>new Intl.DateTimeFormat('it-IT',{month:'long'}).format(new Date(m+'-15T12:00:00'));
const shiftMonth=(m,d)=>{const[y,mo]=m.split('-').map(Number);const x=new Date(y,mo-1+d,15);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0');};
const thisMonth=()=>isoDay().slice(0,7);
S.month=thisMonth();S.fsub=(()=>{try{return localStorage.getItem('capri-fsub')||'spese';}catch(e){return'spese';}})();S.spese=[];S.abb=[];S.notes=[];S.nf={f:'tutte',q:''};
const scatOf=n=>cfg().scats.find(c=>c.n===n);
const scol=n=>(scatOf(n)||{}).c||'#9a9aa3';
const spOfMonth=m=>S.spese.filter(x=>String(x.d||'').startsWith(m));
const total=a=>a.reduce((s,x)=>s+(+x.amt||0),0);
function byCat(list){const m=new Map();for(const x of list){const k=x.cat||'Altro';m.set(k,(m.get(k)||0)+(+x.amt||0));}return m;}
const totBudget=()=>{const c=cfg();if(c.sbudget)return +c.sbudget;const b=c.scats.reduce((s,x)=>s+(+x.b||0),0);return b||null;};
function spesaModal(x){
  const isNew=!x;const d=x?clone(x):{id:uid(),d:isoDay(),amt:null,cat:(cfg().scats[0]||{n:'Altro'}).n,note:'',at:Date.now()};
  const cats=cfg().scats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  openModal(`<div class="mh"><h2>${isNew?'Nuova spesa':'Spesa'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form id="spf" autocomplete="off" style="display:grid;gap:16px">
   <input class="amt" name="amt" inputmode="decimal" placeholder="0,00 €" value="${d.amt!=null?esc(String(d.amt).replace('.',',')):''}" autofocus aria-label="Importo in euro">
   <div class="f"><span>Categoria</span><div class="chips">${cats.map(c=>`<label style="--c:${esc(c.c)}"><input type="radio" name="cat" value="${esc(c.n)}" ${c.n===d.cat?'checked':''}><b>${esc(c.n)}</b></label>`).join('')}</div></div>
   <div class="form"><label class="f two"><span>Nota (facoltativa)</span><input name="note" maxlength="120" value="${esc(d.note||'')}" placeholder="Es. Esselunga, pizza con amici…"></label><label class="f"><span>Data</span><input type="date" name="d" value="${esc(d.d)}"></label></div>
  </form>
  <div class="mf">${isNew?'':'<button class="btn danger" id="sp-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="sp-ok" type="button">${isNew?'Aggiungi spesa':'Salva'}</button></div>`);
  if(isNew&&!matchMedia('(pointer:fine)').matches)setTimeout(()=>$('#spf [name=amt]')&&$('#spf [name=amt]').focus(),60);
  const save=async()=>{
    const fd=new FormData($('#spf'));const amt=numIn(fd.get('amt'));
    if(amt===null||amt===0){toast('Scrivi l\'importo, es. 12,50','err');$('#spf [name=amt]').focus();return;}
    d.amt=Math.round(Math.abs(amt)*100)/100;d.cat=String(fd.get('cat')||'Altro');d.note=String(fd.get('note')||'').trim();d.d=String(fd.get('d')||isoDay());
    closeModal();if(await put('spese/'+d.id,body(d)))toast(`${eur(d.amt)} · ${d.cat}`,'ok');
  };
  $('#sp-ok').onclick=save;
  $('#spf').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();save();}});
  const del=$('#sp-del');if(del)del.onclick=async()=>{if(!armed(del))return;closeModal();if(await drop('spese/'+d.id))toast('Spesa eliminata','ok');};
}
function cbarsHtml(list,limit){
  const m=byCat(list);const cats=cfg().scats;
  let rows=[...m.entries()].map(([n,v])=>({n,v,b:+(scatOf(n)||{}).b||0}));
  if(!limit)for(const c of cats)if(+c.b&&!m.has(c.n))rows.push({n:c.n,v:0,b:+c.b});
  rows.sort((a,b)=>b.v-a.v);if(limit)rows=rows.slice(0,limit);
  if(!rows.length)return'';
  const M=Math.max(...rows.map(r=>Math.max(r.v,r.b)))||1;
  return rows.map(r=>`<div class="cbar" style="--c:${esc(scol(r.n))}"><span class="bl" title="${esc(r.n)}">${esc(r.n)}${r.b?`<small>budget ${eur(r.b)}</small>`:''}</span><div class="bt"><i class="${r.b&&r.v>r.b?'over':''}" style="width:${(r.v/M*100).toFixed(1)}%"></i></div><b>${eur(r.v)}</b></div>`).join('');
}
function renderSpese(){
  const list=spOfMonth(S.month);
  $('#s-month').textContent=monthLabel(S.month);
  $('#s-next').disabled=S.month>=thisMonth();
  $('#s-cbars').innerHTML=cbarsHtml(list)||`<p class="mini">Nessuna spesa a ${monthName(S.month)}.</p>`;
  const ms=[];for(let i=5;i>=0;i--)ms.push(shiftMonth(S.month,-i));
  const tots=ms.map(m=>total(spOfMonth(m)));const mx=Math.max(...tots)||1;
  $('#s-trend').innerHTML=ms.map((m,i)=>`<div class="${m===S.month?'cur':''}" data-m="${m}" title="${esc(monthLabel(m))}"><b>${tots[i]?eur(tots[i]).replace(/,\d\d\s/,' '):''}</b><i style="height:${(tots[i]/mx*100).toFixed(1)}%"></i><span>${esc(monthName(m).slice(0,3))}</span></div>`).join('');
  const sorted=list.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d))||(b.at||0)-(a.at||0));
  const days=new Map();for(const x of sorted){if(!days.has(x.d))days.set(x.d,[]);days.get(x.d).push(x);}
  $('#s-list').innerHTML=sorted.length?[...days.entries()].map(([d,xs])=>`<div class="dayh"><span>${esc(cap(DAYF.format(new Date(d+'T12:00:00'))))}</span><span>${eur(total(xs))}</span></div><div class="rows">${xs.map(x=>`<button class="rowi" data-sp="${esc(x.id)}" style="--c:${esc(scol(x.cat))}"><span class="dot"></span><span class="t">${esc(x.note||x.cat)}</span><span class="s">${x.note?esc(x.cat):''}</span><span class="a">${eur(+x.amt)}</span></button>`).join('')}</div>`).join(''):
    `<div class="empty">${emptyBot('wallet')}<b>Nessuna spesa registrata a ${esc(monthName(S.month))}</b>Premi “Spesa” (o il + in alto, da qualsiasi pagina) e registrala in due tocchi.</div>`;
}
$('#s-prev').onclick=()=>{S.month=shiftMonth(S.month,-1);renderFin();};
$('#s-next').onclick=()=>{if(S.month<thisMonth()){S.month=shiftMonth(S.month,1);renderFin();}};
$('#s-trend').addEventListener('click',e=>{const d=e.target.closest('[data-m]');if(d){S.month=d.dataset.m;renderFin();}});
$('#s-list').addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(!b)return;const x=S.spese.find(y=>y.id===b.dataset.sp);if(x)spesaModal(x);});
$('#s-cats').onclick=()=>catManager('scats');
function monthToSheet(){
  const list=spOfMonth(S.month).sort((a,b)=>String(a.d).localeCompare(String(b.d)));
  if(!list.length){toast('Nessuna spesa in questo mese','err');return;}
  const cells={};const q=s=>String(s).replace(/"/g,'""');
  cells.A1={v:'Spese di '+monthName(S.month)+' '+S.month.slice(0,4),b:true};
  ['Data','Categoria','Nota','Importo'].forEach((h,i)=>cells[FX.colName(i)+'3']={v:h,b:true});
  list.forEach((x,i)=>{const r=4+i;const[y,m,dd]=String(x.d).split('-');cells['A'+r]={v:`${dd}/${m}/${y}`};cells['B'+r]={v:x.cat||'Altro'};if(x.note)cells['C'+r]={v:x.note};cells['D'+r]={v:String(x.amt),f:'eur'};});
  const last=3+list.length,tr=last+1;
  cells['C'+tr]={v:'Totale',b:true};cells['D'+tr]={v:`=SOMMA(D4:D${last})`,f:'eur',b:true,k:'#1fe08f'};
  cells.F3={v:'Categoria',b:true};cells.G3={v:'Totale',b:true};
  [...byCat(list).keys()].forEach((c,i)=>{cells['F'+(4+i)]={v:c};cells['G'+(4+i)]={v:`=SOMMA.SE(B4:B${last};"${q(c)}";D4:D${last})`,f:'eur'};});
  S.fsub='fogli';history.replaceState(null,'','#fogli');
  newSheet('Spese '+monthLabel(S.month),{rows:Math.max(40,tr+10),cols:12,cw:{0:110,1:160,2:230,3:120,5:170,6:120},cells});
  renderFin();toast('Foglio creato: puoi aggiungere formule e colonne','ok');
}
/* ================= ABBONAMENTI E SCADENZE ================= */
const UNITS={g:['giorno','giorni'],s:['settimana','settimane'],m:['mese','mesi'],a:['anno','anni']};
const perLabel=x=>{const n=+x.n||1,u=UNITS[x.u||'m']||UNITS.m;return n===1?'ogni '+u[0]:`ogni ${n} ${u[1]}`;};
function addPeriod(day,n,u){const d=new Date(day+'T12:00:00');n=+n||1;if(u==='g')d.setDate(d.getDate()+n);else if(u==='s')d.setDate(d.getDate()+7*n);else{const months=u==='a'?12*n:n;const dd=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+months);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(dd,last));}return isoDay(d);}
const monthly=x=>{const a=+x.amt||0,n=+x.n||1;switch(x.u||'m'){case'g':return a*365/12/n;case's':return a*52/12/n;case'a':return a/12/n;default:return a/n;}};
const abActive=()=>S.abb.filter(x=>x.active!==false&&x.next);
function cdChip(n){if(n===null)return'';if(n<0)return`<div class="cd late"><b>${-n}g</b><small>scaduto</small></div>`;if(n===0)return`<div class="cd late"><b>Oggi</b><small>scade</small></div>`;return`<div class="cd${n<=7?' soon':''}"><b>${n}g</b><small>${n===1?'domani':'mancanti'}</small></div>`;}
function abbModal(x){
  const isNew=!x;const d=x?clone(x):{id:uid(),kind:'abb',name:'',amt:null,n:1,u:'m',next:'',cat:'Abbonamenti',remind:7,note:'',active:true,created:Date.now()};
  const cats=cfg().scats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  openModal(`<div class="mh"><h2>${isNew?'Nuovo abbonamento o scadenza':esc(d.name)}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form class="form" id="abf" autocomplete="off">
    <div class="f full"><span>Tipo</span><div class="pick" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label style="--u:var(--og)"><input type="radio" name="kind" value="abb" ${d.kind!=='doc'?'checked':''}><b>Pagamento ricorrente</b></label><label style="--u:var(--tk)"><input type="radio" name="kind" value="doc" ${d.kind==='doc'?'checked':''}><b>Scadenza (documento, revisione…)</b></label></div></div>
    <label class="f two"><span>Nome</span><input name="name" maxlength="80" value="${esc(d.name)}" placeholder="Es. Netflix, palestra, bollo auto, passaporto" autofocus></label>
    <label class="f"><span>Importo (€)</span><input name="amt" inputmode="decimal" value="${d.amt!=null?esc(String(d.amt).replace('.',',')):''}" placeholder="Facoltativo"></label>
    <label class="f"><span>Si ripete ogni</span><input name="n" type="number" min="1" step="1" value="${esc(d.n||1)}"></label>
    <label class="f"><span>&nbsp;</span><select name="u">${Object.entries(UNITS).map(([k,v])=>`<option value="${k}" ${d.u===k?'selected':''}>${v[1]}</option>`).join('')}</select></label>
    <label class="f"><span>Prossima scadenza</span><input type="date" name="next" value="${esc(d.next||'')}" required></label>
    <label class="f"><span>Categoria</span><select name="cat">${cats.map(c=>`<option ${c.n===d.cat?'selected':''}>${esc(c.n)}</option>`).join('')}</select></label>
    <label class="f"><span>Avvisami giorni prima</span><input name="remind" type="number" min="0" max="365" value="${esc(d.remind??7)}"></label>
    <label class="f row"><input type="checkbox" name="active" ${d.active!==false?'checked':''}><span>Attivo</span></label>
    <label class="f full"><span>Note</span><textarea name="note" rows="2" placeholder="Es. disdetta entro 30 giorni, codice cliente…">${esc(d.note||'')}</textarea></label>
  </form>
  <div class="mf">${isNew?'':'<button class="btn danger" id="ab-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="ab-ok" type="button">${isNew?'Aggiungi':'Salva'}</button></div>`,{wide:true});
  $$('#abf [name=kind]').forEach(r=>r.onchange=()=>{if(r.checked&&r.value==='doc'&&isNew){$('#abf [name=u]').value='a';}});
  $('#ab-ok').onclick=async()=>{
    const fd=new FormData($('#abf'));d.name=String(fd.get('name')||'').trim();d.next=String(fd.get('next')||'');
    if(!d.name){toast('Dai un nome','err');return;}if(!d.next){toast('Indica la prossima scadenza','err');return;}
    d.kind=String(fd.get('kind')||'abb');d.amt=numIn(fd.get('amt'));if(d.amt!=null)d.amt=Math.abs(d.amt);d.n=Math.max(1,parseInt(fd.get('n'),10)||1);d.u=String(fd.get('u')||'m');
    d.cat=String(fd.get('cat')||'');d.remind=Math.max(0,parseInt(fd.get('remind'),10)||0);d.active=!!fd.get('active');d.note=String(fd.get('note')||'').trim();d.upd=Date.now();
    closeModal();if(await put('abbonamenti/'+d.id,body(d)))toast(isNew?'Aggiunto':'Salvato','ok');
  };
  const del=$('#ab-del');if(del)del.onclick=async()=>{if(!armed(del))return;closeModal();if(await drop('abbonamenti/'+d.id))toast('Eliminato','ok');};
}
function payModal(x){
  const doc=x.kind==='doc',nx=addPeriod(x.next,x.n,x.u);
  openModal(`<div class="mh"><h2>${doc?'Rinnovato':'Pagato'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p style="margin-top:0"><b>${esc(x.name)}</b>${x.amt?` · ${eur(+x.amt)}`:''}<br><span class="mut small">La prossima scadenza diventa il <b style="color:#fff">${fmtDate(nx)}</b> (${perLabel(x)}).</span></p>
  <div class="form"><label class="f"><span>${doc?'Rinnovato il':'Pagato il'}</span><input type="date" id="py-d" value="${isoDay()}"></label>
  ${x.amt?`<label class="f row two"><input type="checkbox" id="py-sp" checked><span>Registra ${eur(+x.amt)} nelle spese (${esc(x.cat||'Altro')})</span></label>`:''}</div>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close>Annulla</button><button class="btn pri" id="py-ok">Conferma</button></div>`);
  $('#py-ok').onclick=async()=>{
    const day=$('#py-d').value||isoDay();const reg=$('#py-sp')&&$('#py-sp').checked;
    const b=body(S.abb.find(y=>y.id===x.id)||x);b.next=nx;b.last=day;b.upd=Date.now();closeModal();
    await put('abbonamenti/'+x.id,b);
    if(reg)await put('spese/'+uid(),{d:day,amt:+x.amt,cat:x.cat||'Altro',note:x.name,at:Date.now(),from:x.id});
    toast(`${x.name}: prossima scadenza ${fmtDate(nx)}`,'ok');
  };
}
function renderAbb(){
  const list=S.abb.slice().sort((a,b)=>((a.active===false)-(b.active===false))||String(a.next||'9').localeCompare(String(b.next||'9')));
  $('#a-list').innerHTML=list.length?list.map(x=>{const n=x.active===false?null:daysTo(x.next);const c=scol(x.cat);
    return`<div class="ab${x.active===false?' off':''}" data-ab="${esc(x.id)}">${cdChip(n)}<div class="ai"><b>${esc(x.name)}</b><span>${x.kind==='doc'?'Scadenza':'Pagamento'} ${perLabel(x)} · prossima ${fmtDate(x.next)}${x.cat?` · <span style="color:${esc(c)}">${esc(x.cat)}</span>`:''}${x.active===false?' · in pausa':''}</span>${x.note?`<span style="display:block">${esc(x.note)}</span>`:''}</div>
    ${x.amt?`<div class="aa2"><b>${eur(+x.amt)}</b><span>${perLabel(x)}${(x.u||'m')!=='m'||(+x.n||1)!==1?` · ${eur(monthly(x))}/mese`:''}</span></div>`:''}
    <div class="acts">${x.active===false?'':`<button class="btn sm ok" data-pay>${x.kind==='doc'?'Rinnovato':'Pagato'}</button>`}<button class="btn sm ghost" data-edit>Modifica</button></div></div>`;}).join(''):
    `<div class="empty">${emptyBot('repeat')}<b>Nessun abbonamento o scadenza</b>Aggiungi Netflix, palestra, assicurazione, bollo, revisione, passaporto…: Capri ti avvisa prima che scadano e ti dice quanto spendi al mese.</div>`;
}
$('#a-list').addEventListener('click',e=>{const row=e.target.closest('[data-ab]');if(!row)return;const x=S.abb.find(y=>y.id===row.dataset.ab);if(!x)return;if(e.target.closest('[data-pay]'))payModal(x);else abbModal(x);});
/* ================= FINANZE (hub) ================= */
function renderFin(){
  const sub=S.fsub;
  $$('#f-sub button').forEach(b=>b.classList.toggle('on',b.dataset.v===sub));
  $('#fp-spese').hidden=sub!=='spese';$('#fp-abb').hidden=sub!=='abb';$('#fp-fogli').hidden=sub!=='fogli';
  const A=$('#f-actions'),ST=$('#f-stats'),SU=$('#f-sum');
  const stat=a=>a.map(([n,l,c])=>`<div class="stat static" style="--c:${c}"><b>${n}</b><span>${l}</span></div>`).join('');
  if(sub==='spese'){
    A.innerHTML=`<button class="btn ghost" data-fa="tosheet">${ico('sheet')}Foglio del mese</button><button class="btn pri" data-fa="spesa">${ico('plus')}Spesa</button>`;
    const list=spOfMonth(S.month),tot=total(list),bud=totBudget(),cur=S.month===thisMonth();
    const[y,mo]=S.month.split('-').map(Number);const dim=new Date(y,mo,0).getDate();const days=cur?new Date().getDate():dim;
    const top=[...byCat(list).entries()].sort((a,b)=>b[1]-a[1])[0];
    SU.innerHTML=list.length?`A ${esc(monthName(S.month))} ${cur?'hai speso':'avevi speso'} <b>${eur(tot)}</b>${bud?` su un budget di ${eur(bud)}`:''}.${top?` La voce più grande è <b>${esc(top[0])}</b> (${eur(top[1])}).`:''}`:'Registra le spese al volo e guarda dove vanno i tuoi soldi, mese per mese.';
    ST.innerHTML=stat([[eur(tot),'Speso a '+monthName(S.month),'var(--fn)'],[bud?eur(Math.abs(bud-tot)):'—',bud?(tot>bud?'Oltre il budget':'Restano nel budget'):'Budget non impostato',bud&&tot>bud?'var(--u4)':'#fff'],[eur(tot/Math.max(1,days)),'Media al giorno','#fff'],[list.length,'Spese registrate','var(--mut)']]);
    renderSpese();
  }else if(sub==='abb'){
    A.innerHTML=`<button class="btn pri" data-fa="abb">${ico('plus')}Aggiungi</button>`;
    const act=abActive();const mt=act.reduce((s,x)=>s+monthly(x),0);
    const soon=act.filter(x=>{const n=daysTo(x.next);return n>=0&&n<=30;}).length,late=act.filter(x=>daysTo(x.next)<0).length;
    const nx=act.slice().sort((a,b)=>a.next.localeCompare(b.next))[0];
    SU.innerHTML=act.length?`${act.length} tra abbonamenti e scadenze attive.${nx?` La prossima è <b>${esc(nx.name)}</b>, ${relDays(daysTo(nx.next)).replace('scaduto','scaduta')}.`:''}`:'Abbonamenti, bollette fisse e scadenze di documenti: Capri ti avvisa prima e calcola quanto spendi.';
    ST.innerHTML=stat([[eur(mt),'Costo al mese','var(--og)'],[eur(mt*12),'Costo all\'anno','#fff'],[soon,'In scadenza entro 30 giorni','var(--u3)'],[late,'Scaduti','var(--u4)']]);
    renderAbb();
  }else{
    A.innerHTML=`<button class="btn ghost" data-fa="help">${ico('help')}Funzioni e formule</button><button class="btn pri" data-fa="sheet">${ico('plus')}Nuovo foglio</button>`;
    const n=S.sheets.length;ST.innerHTML='';
    SU.innerHTML=n?`${n} ${plural(n,'foglio','fogli')} di calcolo. Scrivi valori e formule direttamente nelle celle: si ricalcola tutto mentre scrivi.`:'Crea un foglio e scrivi valori e formule come in Excel: SOMMA, SE, CERCA.VERT, RATA e molte altre.';
    renderTabs();if(!S.ed)renderGrid();
  }
}
$('#f-actions').addEventListener('click',e=>{const b=e.target.closest('[data-fa]');if(!b)return;const a=b.dataset.fa;
  if(a==='spesa')spesaModal();else if(a==='abb')abbModal();else if(a==='sheet')newSheet();else if(a==='help')showHelp();else if(a==='tosheet')monthToSheet();});
$('#f-sub').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(S.ed)commitEdit(0,0,true);S.fsub=b.dataset.v;try{localStorage.setItem('capri-fsub',S.fsub);}catch(err){}history.replaceState(null,'','#'+({spese:'spese',abb:'abbonamenti',fogli:'fogli'}[S.fsub]));renderFin();});
/* ================= NOTE ================= */
const NCOL=['#22d3ee','#ffd60a','#ff4fd8','#1fe08f','#ff8a1f','#4d8dff','#a78bfa','#9a9aa3'];
function nFiltered(){
  let a=S.notes.slice();const f=S.nf;
  if(f.f==='pin')a=a.filter(n=>n.pin);else if(f.f==='liste')a=a.filter(n=>n.kind==='lista');
  if(f.q){const q=f.q.toLowerCase();a=a.filter(n=>[n.title,n.body,...(n.items||[]).map(i=>i.t)].join(' ').toLowerCase().includes(q));}
  return a.sort((x,y)=>(!!y.pin-!!x.pin)||(y.upd||0)-(x.upd||0));
}
function nCard(n,mini){
  const items=n.items||[],lista=n.kind==='lista',done=items.filter(i=>i.d).length,max=mini?4:12;
  return`<div class="nt" role="button" tabindex="0" data-nid="${esc(n.id)}" style="--c:${esc(n.color||NCOL[0])}"><h3>${esc(n.title||(lista?'Lista':'Nota'))}${n.pin?'<span class="pin" title="Fissata">●</span>':''}${(n.att||[]).length?`<span class="mic" title="${n.att.length} ${plural(n.att.length,'nota vocale','note vocali')}">🎙</span>`:''}</h3>
  ${lista&&items.length?`<i class="nt-prog"><b style="width:${done/items.length*100}%"></b></i>`:''}${lista?items.map((it,i)=>({it,i})).sort((a,b)=>(a.it.d?1:0)-(b.it.d?1:0)).slice(0,max).map(({it,i})=>`<label class="ck${it.d?' done':''}" data-stop><input type="checkbox" data-ck="${i}" ${it.d?'checked':''}><span>${esc(it.t)}</span></label>`).join('')+(items.length>max?`<small style="margin-top:4px">+ altre ${items.length-max}</small>`:''):n.body?`<p${mini?' style="-webkit-line-clamp:4"':''}>${esc(n.body)}</p>`:''}
  <small>${fmtTime(n.upd||n.created)}${lista&&items.length?` · ${done}/${items.length} fatte`:''}</small></div>`;
}
function renderNotes(){
  const g=$('#n-grid');if(S.nf.f==='leggi'&&LOCAL){g.classList.add('ltw');g.dataset.mk='';return renderLetture(g);}g.classList.remove('ltw');const list=nFiltered();
  $('#n-sum').innerHTML=S.notes.length?`${S.notes.length} ${plural(S.notes.length,'nota','note')}${S.notes.some(n=>n.pin)?`, ${S.notes.filter(n=>n.pin).length} fissate in alto e nella pagina Oggi`:''}. Si salvano da sole mentre scrivi.`:'Appunti, idee e liste (anche quella della spesa). Si salvano da sole.';
  if(!S.ready)return;
  if(list.length)return morphList(g,list.map(n=>({k:n.id,h:nCard(n)})));g.dataset.mk='';
  g.innerHTML=(S.notes.length?`<div class="empty">${emptyBot('search')}<b>Nessuna nota trovata</b></div>`:`<div class="empty">${emptyBot('note')}<b>Nessuna nota</b>Scrivi un appunto o una lista.<button class="btn pri sm" type="button" data-empty="nota">Nuova nota</button></div>`);
}
/* ---------- intelligenza artificiale locale (llama.cpp sul tablet): stato ---------- */
const AI={ok:false,stato:null};
/* IA locale: chiamata unica con stato «sto pensando» sul pulsante */
async function iaDo(btn,tipo,testo,extra={}){if(btn){btn.disabled=true;btn.dataset.lbl=btn.innerHTML;btn.innerHTML='<span class="ia-spin"></span>Bit pensa…';btn.classList.add('ia-busy');}
  try{return await dlApi('POST','api/ia/fai',{tipo,testo,...extra});}catch(e){toast(errMsg(e),'err');return null;}
  finally{if(btn){btn.disabled=false;btn.innerHTML=btn.dataset.lbl;btn.classList.remove('ia-busy');}}}
/* migliora / riassumi un testo in un campo, con «Annulla» */
function iaTextTools(area,box){if(!AI.ok||!area||!box)return;box.innerHTML=`<button class="btn sm ghost ia-b" data-ia="migliora" type="button">✦ Migliora il testo</button><button class="btn sm ghost ia-b" data-ia="riassumi" type="button">✦ Riassumi</button>`;
  box.addEventListener('click',async e=>{const b=e.target.closest('[data-ia]');if(!b)return;const before=area.value;if(before.trim().length<20){toast('Scrivi almeno qualche riga','err');return;}
    const j=await iaDo(b,b.dataset.ia,before);if(!j||!j.testo)return;
    if(b.dataset.ia==='migliora'){area.value=j.testo;area.dispatchEvent(new Event('input'));toast('Testo migliorato','ok',{label:'Annulla',fn:()=>{area.value=before;area.dispatchEvent(new Event('input'));}});}
    else{area.value=`> In breve: ${j.testo}\n\n${before}`;area.dispatchEvent(new Event('input'));toast('Riassunto aggiunto in cima','ok',{label:'Annulla',fn:()=>{area.value=before;}});}});}
/* chiedi ai tuoi appunti */
function askModal(q0=''){openModal(`<div class="mh"><h2>✦ Chiedi a Capri</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin-top:0">Fai una domanda: Bit cerca nei tuoi appunti del Diary, nelle note, nei ticket e negli articoli salvati, e risponde citando dove l'ha trovato. Tutto resta sul tablet.</p>
  <div class="note-add"><input id="ask-q" placeholder="Es. come avevo risolto il problema della VPN?" value="${esc(q0)}" autofocus><button class="btn pri" id="ask-go" type="button">Chiedi</button></div><div id="ask-r"></div>`);
  const go=async()=>{const q=$('#ask-q').value.trim();if(q.length<3)return;const r=$('#ask-r');r.innerHTML='<div class="ia-think"><span class="ia-spin"></span>Bit sta leggendo i tuoi appunti… (sul tablet ci vuole un po\')</div>';
    const j=await iaDo($('#ask-go'),'chiedi',q);if(!$('#ask-r'))return;if(!j){r.innerHTML='';return;}
    r.innerHTML=`<div class="ia-ans">${esc(j.testo).replace(/\[(\d)\]/g,'<sup>[$1]</sup>')}</div>${(j.fonti||[]).length?`<h3 class="st-h">Dove l'ho trovato</h3><div class="rows">${j.fonti.map(f=>`<button class="rowi" data-af="${f.n}" style="--c:#5b1bff" type="button"><span class="dot"></span><span class="t"><sup>[${f.n}]</sup> ${esc(f.t)}</span><span class="s">${esc(f.k)}</span></button>`).join('')}</div>`:''}`;
    r.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{const f=j.fonti.find(x=>x.n===+b.dataset.af);if(!f)return;closeModal();
      if(f.k==='Ticket'){const t=S.tickets.find(x=>x.id===f.id);if(t)ticketModal(t);}else if(f.k==='Diary'){const x=S.diary.find(y=>y.id===f.id);if(x)diaryModal(x);}else if(f.k==='Nota'){const n=S.notes.find(y=>y.id===f.id);if(n)noteModal(n);}else location.hash=f.ref;});};
  $('#ask-go').onclick=go;$('#ask-q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}});if(q0)go();}
/* piano del giorno */
async function iaPlan(btn){const j=await iaDo(btn,'piano','');if(j)renderOggi();}
if(LOCAL)setTimeout(()=>fetch('api/ia',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j){AI.ok=!!j.pronta;AI.stato=j;if(AI.ok&&S.view==='oggi')renderOggi();}}).catch(()=>{}),2000);
async function iaWeekNow(){toast('Bit sta scrivendo il riepilogo… (sul tablet ci vuole un minuto)','ok');try{await dlApi('POST','api/ia/settimana');}catch(e){toast(errMsg(e),'err');}}
SUBS.ia=()=>{if(S.view==='oggi')renderOggi();};
/* ---------- leggi dopo: articoli salvati, testo pulito con Readability, senza pubblicità ---------- */
const LT=()=>[...(CACHE.letture||new Map()).entries()].map(([id,d])=>({...d,id})).sort((a,b)=>(a.read?1:0)-(b.read?1:0)||(b.created||0)-(a.created||0));
SUBS.letture=()=>{ltExtract();if(S.view==='note'&&S.nf.f==='leggi')renderNotes();const b=$('#n-leggi');if(b){const n=LT().filter(x=>!x.read&&x.status==='pronto').length;b.textContent='Da leggere'+(n?' · '+n:'');}};
function renderLetture(g){const L=LT(),q=norm(S.nf.q||'');const list=q?L.filter(x=>norm([x.title,x.site,x.text].join(' ')).includes(q)):L;
  $('#n-sum').innerHTML=L.length?`${L.filter(x=>!x.read).length} da leggere · ${L.filter(x=>x.read).length} letti. Il testo è salvato sul tablet, senza pubblicità.`:'Salva qui gli articoli da leggere con calma: il tablet scarica il testo e lo pulisce da pubblicità e distrazioni.';
  g.innerHTML=`<div class="lt-add"><input id="lt-url" type="url" inputmode="url" placeholder="Incolla un link e premi Invio" aria-label="Link da salvare"><button class="btn pri" id="lt-go" type="button">${ico('plus')}Salva</button></div>
  <div class="lt-list">${list.length?list.map(x=>{const min=x.words?Math.max(1,Math.round(x.words/220)):0,st=x.status==='pronto'?(x.read?'letto':min+' min'):x.status==='errore'?'non riuscito':'scarico…';
    return `<button class="lt${x.read?' read':''}" data-lt="${esc(x.id)}" type="button"><div><b>${esc(x.title||x.url)}</b><small>${esc(x.site||'')}${x.byline?' · '+esc(x.byline):''}${x.hl&&x.hl.length?` · ${x.hl.length} ${plural(x.hl.length,'evidenziazione','evidenziazioni')}`:''}</small>${x.excerpt?`<p>${esc(x.excerpt)}</p>`:x.err?`<p>${esc(x.err)}</p>`:''}</div><span class="st${x.status==='errore'?' err':''}">${st}</span></button>`;}).join(''):`<div class="empty">${emptyBot('book')}<b>Niente da leggere</b>Incolla un link qui sopra, oppure da iPhone dì a Siri «Capri leggi» con un link copiato.</div>`}</div>`;
  const go=async()=>{const i=$('#lt-url'),u=i.value.trim();if(!u)return;try{const j=await dlApi('POST','api/letture',{url:/^https?:\/\//i.test(u)?u:'https://'+u});i.value='';toast(j.dup?'Era già salvato':'Salvato: lo preparo per la lettura','ok');}catch(e){toast(errMsg(e),'err');}};
  $('#lt-go').onclick=go;$('#lt-url').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}});
  g.querySelectorAll('[data-lt]').forEach(b=>b.onclick=async()=>{const x=LT().find(y=>y.id===b.dataset.lt);if(!x)return;if(x.status==='pronto')readerOpen(x);else if(x.status==='errore'){if(await uiConfirm(`Non sono riuscito a scaricarlo (${x.err||'errore'}). Aprire il sito originale?`))window.open(x.url,'_blank','noopener');}else toast('Ancora in preparazione…','');});
}
/* testo pulito: solo tag sicuri, niente script, immagini esterne o stili */
const LT_OK=new Set(['P','H1','H2','H3','H4','H5','UL','OL','LI','BLOCKQUOTE','PRE','CODE','EM','STRONG','B','I','A','BR','HR','FIGURE','FIGCAPTION','TABLE','THEAD','TBODY','TR','TD','TH','SUP','SUB','SPAN','DIV','SECTION','ARTICLE','SMALL','MARK','DL','DT','DD']);
function ltClean(html){const tpl=document.createElement('template');tpl.innerHTML=html;
  const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===1){if(!LT_OK.has(c.tagName)){if(/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|SVG|IMG|PICTURE|VIDEO|AUDIO|SOURCE|NOSCRIPT|LINK|META)$/.test(c.tagName))c.remove();else{walk(c);c.replaceWith(...c.childNodes);}continue;}
      for(const a of [...c.attributes]){if(c.tagName==='A'&&a.name==='href'&&/^https?:/i.test(a.value))continue;c.removeAttribute(a.name);}
      if(c.tagName==='A'){c.setAttribute('target','_blank');c.setAttribute('rel','noopener noreferrer');}walk(c);}else if(c.nodeType!==3)c.remove();}};
  walk(tpl.content);return tpl.innerHTML.replace(/(<(div|span|section|article)>\s*<\/\2>)/g,'');}
let ltBusy=false;
async function ltExtract(){if(!LOCAL||ltBusy)return;const todo=LT().filter(x=>x.status==='da-estrarre');if(!todo.length)return;
  if(!window.Readability){try{await loadJs('vendor/readability.js');}catch(e){return;}if(ltBusy)return;}ltBusy=true;
  for(const x of todo){try{const r=await fetch('api/letture/raw/'+x.id,{cache:'no-store'});if(!r.ok)throw new Error('pagina non trovata');const html=await r.text();
      const doc=new DOMParser().parseFromString(html,'text/html');const base=doc.createElement('base');base.href=x.final||x.url;doc.head.prepend(base);
      const art=new Readability(doc,{charThreshold:300}).parse();if(!art||!art.content)throw new Error('non sono riuscito a trovare il testo dell\'articolo');
      const clean=ltClean(art.content),text=(art.textContent||'').replace(/\s+/g,' ').trim();
      await put('letture/'+x.id,{...body(x),status:'pronto',title:(art.title||x.title||'').trim().slice(0,300),byline:(art.byline||'').trim().slice(0,120),site:(art.siteName||x.site||'').slice(0,80),excerpt:(art.excerpt||text.slice(0,200)).slice(0,300),html:clean.slice(0,600000),text:text.slice(0,200000),words:text.split(' ').length,upd:Date.now()});
      fetch('api/letture/raw/'+x.id,{method:'DELETE',headers:{'X-Capri':'1'}}).catch(()=>{});}
    catch(e){await put('letture/'+x.id,{...body(x),status:'errore',err:errMsg(e),upd:Date.now()});}}
  ltBusy=false;}
function readerOpen(x){
  const el=document.createElement('div');el.className='rd';el.id='reader';document.body.appendChild(el);document.body.classList.add('lock');
  el.innerHTML=`<div class="rd-bar"><button class="btn ghost sm" data-r="x" type="button">‹ Indietro</button><span class="sp"></span>${AI.ok?`<button class="btn ghost sm" data-r="ai" type="button">✦ Riassumi</button>`:''}<a class="btn ghost sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Originale</a><button class="btn ghost sm" data-r="read" type="button">${x.read?'Da leggere':'✓ Letto'}</button><button class="btn ghost sm danger" data-r="del" type="button" aria-label="Elimina">${ico('trash')}</button><i class="rd-prog"></i></div>
    <article class="rd-in"><h1 class="rd-t">${esc(x.title||'')}</h1><div class="rd-meta">${esc(x.site||'')}${x.byline?' · '+esc(x.byline):''}${x.words?` · ${Math.max(1,Math.round(x.words/220))} min di lettura`:''}</div>${x.sum?`<div class="rd-sum"><b>In breve</b><br>${esc(x.sum).replace(/\n/g,'<br>')}</div>`:'<div class="rd-sum" hidden></div>'}<div class="rd-body">${x.html||''}</div></article>
    <button class="btn pri sm rd-hl" id="rd-hl" type="button">✎ Salva nel Diary</button>`;
  const close=()=>{const pos=el.scrollTop/(el.scrollHeight-el.clientHeight||1);put('letture/'+x.id,{...body(LT().find(y=>y.id===x.id)||x),pos,upd:Date.now()});el.remove();document.body.classList.remove('lock');document.removeEventListener('selectionchange',sel);};
  setTimeout(()=>{if(x.pos)el.scrollTop=x.pos*(el.scrollHeight-el.clientHeight);},50);
  el.addEventListener('scroll',()=>{const p=el.querySelector('.rd-prog');if(p)p.style.width=Math.min(100,el.scrollTop/(el.scrollHeight-el.clientHeight||1)*100)+'%';});
  const hl=el.querySelector('#rd-hl');let quote='';
  const sel=()=>{const s=getSelection(),t=s&&String(s).trim();if(!t||t.length<8||!el.contains(s.anchorNode)){hl.classList.remove('on');return;}quote=t.slice(0,1200);const r=s.getRangeAt(0).getBoundingClientRect();hl.style.left=Math.max(90,Math.min(innerWidth-90,r.left+r.width/2))+'px';hl.style.top=Math.max(70,r.top)+'px';hl.classList.add('on');};
  document.addEventListener('selectionchange',sel);
  hl.addEventListener('click',async()=>{if(!quote)return;const cur=LT().find(y=>y.id===x.id)||x;const id=uid(),ms=Date.now();
    await put('diary/'+id,{title:quote.slice(0,90)+(quote.length>90?'…':''),body:`> ${quote.replace(/\n/g,'\n> ')}\n\nDa «${cur.title}» (${cur.site||''}) · ${cur.url}`,cat:'Letture',tags:['letture'],date:isoDay(),pin:false,created:ms,upd:ms});
    await put('letture/'+x.id,{...body(cur),hl:[...(cur.hl||[]),{x:quote.slice(0,300),at:ms}],upd:ms});getSelection().removeAllRanges();hl.classList.remove('on');toast('Salvato nel Diary','ok');});
  el.querySelector('.rd-bar').addEventListener('click',async e=>{const b=e.target.closest('[data-r]');if(!b)return;const a=b.dataset.r,cur=LT().find(y=>y.id===x.id)||x;
    if(a==='x')close();
    else if(a==='read'){await put('letture/'+x.id,{...body(cur),read:!cur.read,upd:Date.now()});close();}
    else if(a==='del'){if(!armed(b,'Elimina'))return;close();await dropUndo('letture/'+x.id,'Eliminato');}
    else if(a==='ai'){b.disabled=true;b.textContent='✦ Riassumo…';try{const j=await dlApi('POST','api/ia/riassumi',{id:x.id});const box=el.querySelector('.rd-sum');box.hidden=false;box.innerHTML='<b>In breve</b><br>'+esc(j.sum).replace(/\n/g,'<br>');b.textContent='✦ Fatto';}catch(err){toast(errMsg(err),'err');b.disabled=false;b.textContent='✦ Riassumi';}}});
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&document.getElementById('reader')===el){close();document.removeEventListener('keydown',k);}});
}
function toggleCk(id,i){const n=S.notes.find(x=>x.id===id);if(!n)return;const b=body(n);b.items=b.items||[];if(!b.items[i])return;b.items[i].d=!b.items[i].d;b.upd=Date.now();put('note/'+id,b);}
function onNoteClick(e){
  const ck=e.target.closest('[data-ck]');const card=e.target.closest('[data-nid]');if(!card)return;
  if(ck){e.stopPropagation();toggleCk(card.dataset.nid,+ck.dataset.ck);return;}
  if(e.target.closest('[data-stop]'))return;
  const n=S.notes.find(x=>x.id===card.dataset.nid);if(n)noteModal(n);
}
$('#n-grid').addEventListener('click',onNoteClick);
$('#n-grid').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.nid){const n=S.notes.find(x=>x.id===e.target.dataset.nid);if(n)noteModal(n);}});
$('#n-new').onclick=()=>noteModal(null);
$('#n-q').addEventListener('input',e=>{S.nf.q=e.target.value.trim();renderNotes();});
$('#n-filter').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.nf.f=b.dataset.v;$$('#n-filter button').forEach(x=>x.classList.toggle('on',x===b));renderNotes();});
if(LOCAL){const b=$('#n-leggi');if(b)b.hidden=false;}
function noteModal(n,kind){
  const isNew=!n;const d=n?clone(n):{id:uid(),title:'',body:'',kind:kind||'testo',items:[],color:NCOL[0],pin:false,created:Date.now()};
  d.items=d.items||[];const orig=JSON.stringify(body(d));let deleted=false;
  openModal(`<div class="mh"><h2>${isNew?'Nuova nota':'Nota'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div style="display:grid;gap:14px">
   <input id="nm-title" placeholder="Titolo" value="${esc(d.title)}" maxlength="140" style="font-size:20px;font-weight:700" ${isNew?'autofocus':''} aria-label="Titolo">
   <div class="seg" id="nm-kind" style="justify-self:start"><button data-v="testo" type="button">Testo</button><button data-v="lista" type="button">Lista con spunte</button></div>
   <textarea id="nm-body" rows="11" placeholder="Scrivi qui…" aria-label="Testo della nota">${esc(d.body)}</textarea>
   <div id="nm-list"></div>
   <div class="f"><span>Colore</span><div class="swatches">${NCOL.map(c=>`<label><input type="radio" name="nc" value="${c}" ${c===d.color?'checked':''}><i style="--c:${c}"></i></label>`).join('')}</div></div>
   <div class="nv" id="nm-voice"></div>
   <label class="f row"><input type="checkbox" id="nm-pin" ${d.pin?'checked':''}><span>Fissa in alto e nella pagina Oggi</span></label>
  </div>
  <div class="nm-tools"><span id="nm-ia" style="display:contents"></span><button class="btn sm ghost" id="nm-tk" type="button">${ico('ticket')}Crea un ticket</button><button class="btn sm ghost" id="nm-cp" type="button">Copia testo</button><button class="btn sm ghost" id="nm-clr" type="button">Togli le spuntate</button></div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="nm-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`,{wide:true,close:()=>{if(!deleted)saveN();}});
  const noteText=()=>{read();return (d.title?d.title+'\n\n':'')+(d.kind==='lista'?d.items.map(i=>(i.d?'☑ ':'☐ ')+i.t).join('\n'):d.body);};
  $('#nm-cp').onclick=()=>copyText(noteText());
  $('#nm-clr').onclick=()=>{read();const n0=d.items.length;d.items=d.items.filter(i=>!i.d);if(!d.items.length)d.items=[{t:'',d:false}];drawList();toast(`${n0-d.items.filter(i=>i.t).length} ${plural(n0-d.items.filter(i=>i.t).length,'elemento tolto','elementi tolti')}`,'ok');};
  $('#nm-tk').onclick=()=>{read();const p=parseQuick(d.title||'',cfg().tcats);const desc=d.kind==='lista'?d.items.filter(i=>!i.d).map(i=>'- '+i.t).join('\n'):d.body;const sub=d.kind==='lista'?d.items.filter(i=>!i.d).map(i=>({x:i.t,ok:false})):[];
    closeModal();ticketModal(null);setTimeout(()=>{const f=$('#tf');if(!f)return;const ti=f.querySelector('[name=title]');ti.value=d.title||'Dalla nota';ti.dispatchEvent(new Event('input'));f.querySelector('[name=desc]').value=desc;if(sub.length){const inp=$('#t-subin');sub.forEach(x=>{inp.value=x.x;$('#t-subadd').click();});}},60);};
  iaTextTools($('#nm-body'),$('#nm-ia'));
  const syncTools=()=>{$('#nm-clr').hidden=d.kind!=='lista';const ia=$('#nm-ia');if(ia)ia.hidden=d.kind==='lista';};syncTools();$('#nm-kind').addEventListener('click',()=>setTimeout(syncTools,0));
  const read=()=>{d.title=$('#nm-title').value.trim();d.body=$('#nm-body').value;d.color=(DLG.querySelector('[name=nc]:checked')||{}).value||d.color;d.pin=$('#nm-pin').checked;
    d.items=$$('#nm-list .cl-row').map(r=>({t:r.querySelector('[type=text]').value.trim(),d:r.querySelector('[type=checkbox]').checked})).filter(i=>i.t);};
  const drawList=()=>{$('#nm-list').innerHTML=d.items.map((it,i)=>`<div class="cl-row"><input type="checkbox" ${it.d?'checked':''} aria-label="Fatto"><input type="text" value="${esc(it.t)}" placeholder="Elemento"><button class="btn sm ghost" data-rm="${i}" type="button" aria-label="Rimuovi">×</button></div>`).join('')+`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" id="nm-add" type="button">${ico('plus')}Aggiungi elemento</button>${d.items.some(i=>i.d)?'<button class="btn ghost sm" id="nm-clean" type="button">Togli quelli fatti</button>':''}</div>`;};
  const setKind=k=>{if(d.kind!==k){read();if(k==='lista'&&!d.items.length&&d.body.trim()){d.items=d.body.split('\n').map(t=>t.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).map(t=>({t,d:false}));d.body='';$('#nm-body').value='';}
      else if(k==='testo'&&!d.body.trim()&&d.items.length){d.body=d.items.map(i=>'- '+i.t).join('\n');d.items=[];$('#nm-body').value=d.body;}}
    d.kind=k;$$('#nm-kind button').forEach(b=>b.classList.toggle('on',b.dataset.v===k));$('#nm-body').hidden=k!=='testo';$('#nm-list').hidden=k!=='lista';if(k==='lista'){if(!d.items.length)d.items=[{t:'',d:false}];drawList();}};
  setKind(d.kind);
  /* note vocali: registrate dal microfono, salvate come allegati della nota */
  d.att=d.att||[];const V={rec:null,chunks:[],t0:0,iv:0,busy:false};
  const drawV=async()=>{const el=$('#nm-voice');if(!el)return;const can=!!(navigator.mediaDevices&&window.MediaRecorder&&isSecureContext);
    el.innerHTML=`${d.att.map((a,i)=>`<div class="nv-row"><audio controls preload="none" data-va="${i}"></audio><button class="btn sm ghost" data-vr="${i}" type="button" aria-label="Elimina registrazione">×</button></div>`).join('')}
      ${can?`<div><button class="btn sm nv-rec${V.rec?' on':''}" id="nm-rec" type="button">${ico('bell')}${V.rec?'Ferma ('+Math.round((Date.now()-V.t0)/1000)+' s)':V.busy?'Salvo…':'Registra una nota vocale'}</button></div>`:(d.att.length?'':'<p class="mini" style="margin:0">Le note vocali si registrano dall\'indirizzo con il lucchetto (Tailscale).</p>')}`;
    if(d.att.length){try{const{data}=await SB.storage.from('allegati').createSignedUrls(d.att.map(a=>a.p),3600);(data||[]).forEach((x,i)=>{const a=el.querySelector(`[data-va="${i}"]`);if(a&&x.signedUrl)a.src=x.signedUrl;});}catch(e){}}};
  $('#nm-voice').addEventListener('click',async e=>{
    const rm=e.target.closest('[data-vr]');if(rm){if(!armed(rm,'Elimina'))return;const a=d.att.splice(+rm.dataset.vr,1)[0];if(!isNew)await put('note/'+d.id,{...body(d),upd:Date.now()});removeStored([a.p]);drawV();return;}
    if(!e.target.closest('#nm-rec'))return;
    if(V.rec){V.rec.stop();return;}
    try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x))||'';
      V.rec=new MediaRecorder(st,mt?{mimeType:mt}:{});V.chunks=[];V.t0=Date.now();V.iv=setInterval(drawV,1000);
      V.rec.ondataavailable=ev=>{if(ev.data.size)V.chunks.push(ev.data);};
      V.rec.onstop=async()=>{clearInterval(V.iv);st.getTracks().forEach(x=>x.stop());const type=V.rec.mimeType||'audio/webm';V.rec=null;V.busy=true;drawV();
        try{const ext=/mp4/.test(type)?'m4a':'webm',f=new File(V.chunks,`nota-vocale-${new Date().toISOString().slice(0,16).replace(/[-:T]/g,'')}.${ext}`,{type});
          const a=await uploadFile(f);d.att.push(a);if(!isNew)await put('note/'+d.id,{...body(d),upd:Date.now()});toast('Nota vocale salvata','ok');}
        catch(x){toast('Registrazione non salvata: '+errMsg(x),'err');}V.busy=false;drawV();};
      V.rec.start();drawV();}
    catch(x){toast('Microfono non disponibile: '+errMsg(x),'err');}});
  drawV();
  $('#nm-kind').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setKind(b.dataset.v);});
  $('#nm-list').addEventListener('click',e=>{const rm=e.target.closest('[data-rm]');if(rm){read();d.items.splice(+rm.dataset.rm,1);drawList();return;}
    if(e.target.closest('#nm-clean')){read();d.items=d.items.filter(i=>!i.d);if(!d.items.length)d.items=[{t:'',d:false}];drawList();return;}
    if(e.target.closest('#nm-add')){read();d.items.push({t:'',d:false});drawList();const ins=$$('#nm-list [type=text]');ins[ins.length-1].focus();}});
  $('#nm-list').addEventListener('change',e=>{if(e.target.type==='checkbox'){read();drawList();}});
  $('#nm-list').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.type==='text'){e.preventDefault();read();const rows=$$('#nm-list .cl-row');const idx=rows.indexOf(e.target.closest('.cl-row'));const all=$$('#nm-list .cl-row').map(r=>({t:r.querySelector('[type=text]').value.trim(),d:r.querySelector('[type=checkbox]').checked}));all.splice(idx+1,0,{t:'',d:false});d.items=all;drawList();const ins=$$('#nm-list [type=text]');if(ins[idx+1])ins[idx+1].focus();}});
  function saveN(){
    read();const b=body(d);if(V.rec)try{V.rec.stop();}catch(e){}
    if(isNew&&!b.title&&!b.body.trim()&&!b.items.length&&!(b.att||[]).length)return;
    if(JSON.stringify(b)===orig)return;
    b.upd=Date.now();put('note/'+d.id,b);
  }
  const del=$('#nm-del');if(del)del.onclick=async()=>{if(!armed(del))return;deleted=true;closeModal();await dropUndo('note/'+d.id,'Nota eliminata');};
}
/* ---------- modalità Focus: un ticket, un timer da 25 minuti, niente distrazioni ---------- */
function focusMode(t){
  const F={left:25*60,run:false,brk:false,iv:0,rounds:0};const d=clone(t);d.sub=d.sub||[];
  const el=document.createElement('div');el.className='focus';el.id='focus';document.body.appendChild(el);document.body.classList.add('lock');
  const draw=()=>{const m=String(Math.floor(F.left/60)).padStart(2,'0'),s=String(F.left%60).padStart(2,'0');
    el.innerHTML=`<div class="focus-in"><p class="cp-line" style="margin:0">${F.brk?'pausa':'focus'} · giro ${F.rounds+1}</p><div class="focus-t">${esc(d.title||'Senza titolo')}</div>
      <div class="focus-clock${F.brk?' brk':''}" role="timer" aria-live="off">${m}:${s}</div>
      <div class="focus-row"><button class="btn pri" data-f="go" type="button">${ico(F.run?'mpause':'play')}${F.run?'Pausa':'Avvia'}</button><button class="btn" data-f="reset" type="button">${ico('refresh')}Ricomincia</button>${muOnline()?`<button class="btn" data-f="music" type="button">${ico('music')}Musica</button>`:''}</div>
      ${d.sub.length?`<div class="subl">${d.sub.map((x,i)=>`<label class="cl-row${x.ok?' dn':''}"><input type="checkbox" data-fi="${i}" ${x.ok?'checked':''}><span>${esc(x.x)}</span><span></span></label>`).join('')}</div>`:''}
      <div class="focus-row"><button class="btn ok" data-f="done" type="button">✓ Ticket completato</button><button class="btn ghost" data-f="x" type="button">Esci</button></div></div>`;};
  const tick=()=>{F.left--;if(F.left<=0){clearInterval(F.iv);F.run=false;
      try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}
      if(!F.brk){F.rounds++;F.brk=true;F.left=5*60;toast('Bravo! 5 minuti di pausa','ok');}else{F.brk=false;F.left=25*60;toast('Pausa finita: si riparte','ok');}
      try{const n='Notification' in window&&Notification.permission==='granted'&&SWR;if(n)SWR.showNotification('Capri · Focus',{body:F.brk?'Giro finito: pausa di 5 minuti':'Pausa finita',tag:'capri-focus'});}catch(e){}}
    draw();};
  const close=()=>{clearInterval(F.iv);el.remove();document.body.classList.remove('lock');document.removeEventListener('keydown',esc_);};
  const esc_=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',esc_);
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-f]');if(!b)return;const a=b.dataset.f;
    if(a==='go'){F.run=!F.run;clearInterval(F.iv);if(F.run)F.iv=setInterval(tick,1000);draw();}
    else if(a==='reset'){clearInterval(F.iv);F.run=false;F.left=F.brk?5*60:25*60;draw();}
    else if(a==='music'){const ids=MU.lib.map(x=>x.i);if(ids.length){MU.shuffle=true;mPlayList(ids,Math.floor(Math.random()*ids.length),'Focus');}}
    else if(a==='done'){close();const cur=S.tickets.find(x=>x.id===t.id);if(cur&&cur.status!=='fatto')toggleDone(cur);}
    else if(a==='x')close();});
  el.addEventListener('change',e=>{const c=e.target.closest('[data-fi]');if(!c)return;d.sub[+c.dataset.fi].ok=c.checked;persistTicketPart(t.id,{sub:d.sub});draw();});
  draw();
}
/* ---------- ricerca unica: ticket, diary, note e musica ---------- */
function findModal(){
  openModal(`<div class="mh"><h2>Cerca in Capri</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <input class="fs-in" id="fs-q" type="search" placeholder="Ticket, diary, note, canzoni…" autocomplete="off" autofocus aria-label="Cerca">
  ${AI.ok?'<button class="btn sm ghost ia-b" id="fs-ask" type="button" style="margin-top:10px">✦ Chiedi a Bit invece di cercare</button>':''}
  <div id="fs-res"><p class="mini" style="margin-top:12px">Scrivi almeno due lettere.</p></div>`,{wide:true});
  // anche sul telefono: chi apre la ricerca vuole scrivere. Il focus va dato subito, dentro il tocco, altrimenti iPhone non apre la tastiera
  try{$('#fs-q').focus({preventScroll:true});}catch(e){}
  const fa=$('#fs-ask');if(fa)fa.onclick=()=>{const v=$('#fs-q').value.trim();closeModal();askModal(v);};
  const q=$('#fs-q');let T=0,ACT=[];
  const hl=(s,w)=>{s=String(s||'');const i=norm(s).indexOf(w);if(i<0)return esc(s.slice(0,140));const a=Math.max(0,i-40);return (a?'…':'')+esc(s.slice(a,i))+'<mark>'+esc(s.slice(i,i+w.length))+'</mark>'+esc(s.slice(i+w.length,i+w.length+90));};
  const run=()=>{const w=norm(q.value.trim());const el=$('#fs-res');if(!el)return;ACT=[];if(w.length<2){el.innerHTML='<p class="mini" style="margin-top:12px">Scrivi almeno due lettere.</p>';return;}
    const has=(...x)=>norm(x.join(' ')).includes(w);const A2=f=>{ACT.push(f);return ACT.length-1;};
    const tk=S.tickets.filter(t=>has(t.title,t.desc,(t.notes||[]).map(n=>n.x).join(' '),(t.sub||[]).map(x=>x.x).join(' '),(t.att||[]).map(a=>a.n||a.name).join(' '))).slice(0,15);
    const dy=S.diary.filter(x=>has(x.title,x.body,x.cat,(x.tags||[]).join(' '))).slice(0,15);
    const nt=S.notes.filter(n=>has(n.title,n.body,(n.items||[]).map(i=>i.t).join(' '))).slice(0,15);
    const mu=MU.lib.filter(t=>has(t.t,t.a,t.al)).slice(0,10);
    const grp=(title,list,row)=>list.length?`<div class="fs-g"><h4>${title} · ${list.length}</h4>${list.map(row).join('')}</div>`:'';
    const html=grp('Ticket',tk,t=>`<button class="fs-r" data-fr="${A2(()=>{closeModal();ticketModal(t);})}"><b>${t.status==='fatto'?'✓ ':''}${hl(t.title,w)}</b><small>#${esc(t.num||'')} · ${hl([t.desc,(t.notes||[]).map(n=>n.x).join(' · ')].filter(Boolean).join(' · ')||STAT[t.status]||'',w)}</small></button>`)
      +grp('Diary',dy,x=>`<button class="fs-r" data-fr="${A2(()=>{closeModal();diaryModal(x);})}"><b>${hl(x.title||'Appunto',w)}</b><small>${esc(String(x.date||'').split('-').reverse().join('/'))} · ${hl(CapriDigest.plain(x.body),w)}</small></button>`)
      +grp('Note',nt,n=>`<button class="fs-r" data-fr="${A2(()=>{closeModal();noteModal(n);})}"><b>${hl(n.title||(n.kind==='lista'?'Lista':'Nota'),w)}</b><small>${hl(n.body||(n.items||[]).map(i=>i.t).join(' · '),w)}</small></button>`)
      +grp('Musica',mu,t=>`<button class="fs-r" data-fr="${A2(()=>{closeModal();mPlayList([t.i],0,'Ricerca');})}"><b>♪ ${hl(t.t,w)}</b><small>${hl(t.a+(t.al?' · '+t.al:''),w)}</small></button>`);
    el.innerHTML=html||`<p class="mini" style="margin-top:12px">Niente per «${esc(q.value.trim())}».</p>`;};
  q.addEventListener('input',()=>{clearTimeout(T);T=setTimeout(run,120);});
  $('#fs-res').addEventListener('click',e=>{const b=e.target.closest('[data-fr]');if(b){const f=ACT[+b.dataset.fr];if(f)f();}});
}
$('#find-btn').onclick=findModal;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&S.ready){e.preventDefault();findModal();}});
/* ---------- riepilogo del giorno a voce ---------- */
function morningText(){const t=isoDay(),act=S.tickets.filter(x=>x.status!=='fatto');
  const late=act.filter(x=>x.due&&x.due<t),tod=act.filter(x=>x.due===t),tom=act.filter(x=>x.due&&daysTo(x.due)===1),crit=act.filter(x=>(x.urg||2)===4&&!(x.due&&x.due<=t));
  const h=new Date().getHours(),name=(cfg().name||'').trim();const p=[`${h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera'}${name?' '+name:''}.`];
  p.push(act.length?`Hai ${act.length} ${plural(act.length,'ticket aperto','ticket aperti')}.`:'Non hai ticket aperti.');
  if(late.length)p.push(`${late.length} ${plural(late.length,'è scaduto','sono scaduti')}: ${late.slice(0,3).map(x=>x.title).join(', ')}.`);
  if(tod.length)p.push(`Oggi ${plural(tod.length,'scade','scadono')}: ${tod.slice(0,4).map(x=>x.title).join(', ')}.`);
  if(tom.length)p.push(`Domani: ${tom.slice(0,3).map(x=>x.title).join(', ')}.`);
  if(crit.length)p.push(`Critici: ${crit.slice(0,3).map(x=>x.title).join(', ')}.`);
  const hl=CapriDigest.habitsLeft(S.habits||[],t);if(hl.length)p.push(`Abitudini da fare oggi: ${hl.map(x=>x.name).join(', ')}.`);
  const rv=CapriDigest.reviewQueue(S.diary,t);if(rv.length)p.push(`Hai ${rv.length} ${plural(rv.length,'appunto','appunti')} del diary da ripassare.`);
  return p.join(' ');}
function speakMorning(){if(!('speechSynthesis' in window)){toast('Questo browser non sa leggere ad alta voce','err');return;}
  const ss=speechSynthesis;if(ss.speaking){ss.cancel();return;}
  const u=new SpeechSynthesisUtterance(morningText());u.lang='it-IT';u.rate=1.02;const v=ss.getVoices().find(x=>/^it/i.test(x.lang));if(v)u.voice=v;ss.speak(u);}
/* ==================================================================================================
   MASCOTTE · assistente vocale di Capri. Tocchi, parli, Whisper sul tablet trascrive, Capri esegue.
   Comandi riconosciuti qui (subito, senza IA): musica, sezioni, ticket, note, Pomodoro, meteo, riepilogo.
   ================================================================================================== */
const MC={el:null,st:'idle',rec:null,voce:null,busy:false,poll:null,shown:false};
const mcAuto=()=>{try{return localStorage.getItem('capri-mc-start')!=='0';}catch(e){return true;}};
const mcN=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’`]/g,"'").replace(/[^a-z0-9' &]+/g,' ').replace(/\s+/g,' ').trim();
/* la mascotte: il microchip del logo con gli occhi */
function mcSvg(){return `<svg class="mc-svg" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="mcg" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#14382a"/><stop offset="1" stop-color="#07110c"/></radialGradient></defs>
  <g class="mc-pins" stroke="currentColor" stroke-width="5" stroke-linecap="round">${[38,60,82].map(v=>`<path d="M${v} 10v12M${v} 98v12M10 ${v}h12M98 ${v}h12"/>`).join('')}</g>
  <rect class="mc-body" x="22" y="22" width="76" height="76" rx="14" fill="url(#mcg)" stroke="currentColor" stroke-width="5"/>
  <g class="mc-face"><g class="mc-eyes"><rect class="mc-eye" x="41" y="44" width="11" height="17" rx="5.5" fill="currentColor"/><rect class="mc-eye" x="68" y="44" width="11" height="17" rx="5.5" fill="currentColor"/></g>
  <path class="mc-mouth" d="M47 72q13 10 26 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><ellipse class="mc-o" cx="60" cy="75" rx="7" ry="6" fill="currentColor"/></g></svg>`;}
/* ===== l'assistente: una netrunner olografica (personaggio ORIGINALE di Capri, non copiato da serie o giochi) =====
   busto stilizzato: capelli a caschetto asimmetrico rosa→viola→verde, visore HUD verde con riga che scorre, auricolare con luce,
   tatuaggio a circuito sullo zigomo, giacca col chip «C». Le classi mc-eye / mc-mouth / mc-o riusano gli stati esistenti
   (ascolto = visore rosa e bocca che segue la voce, pensa = la riga del visore corre, parla = bocca animata). */
function mcAvatar(){return `<svg class="mc-svg av" viewBox="0 0 120 120" aria-hidden="true"><defs>
  <linearGradient id="avh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2e93"/><stop offset=".55" stop-color="#a64dff"/><stop offset="1" stop-color="#3dff9a"/></linearGradient>
  <linearGradient id="avs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2140"/><stop offset="1" stop-color="#171124"/></linearGradient>
  <linearGradient id="avj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1428"/><stop offset="1" stop-color="#0b0810"/></linearGradient>
  <clipPath id="avv"><path d="M37 41h46l-2 11q-21 5-42 0z"/></clipPath></defs>
  <path class="av-hb" d="M29 56C26 30 42 13 61 13c21 0 35 15 32 42l3 25c-7-3-11-9-12-17H36c-1 8-5 14-11 17z" fill="url(#avh)" opacity=".92"/>
  <path d="M15 120c3-17 18-27 45-27s42 10 45 27z" fill="url(#avj)" stroke="#ff2e93" stroke-width="1.6"/>
  <path d="M46 94l14 12 14-12" fill="none" stroke="#3dff9a" stroke-width="1.6"/>
  <rect x="78" y="103" width="9" height="9" rx="1.5" fill="#0b0810" stroke="#3dff9a" stroke-width="1.3"/><path d="M84.5 105.6a3 3 0 1 0 0 3.8" fill="none" stroke="#3dff9a" stroke-width="1.2"/>
  <rect x="52" y="76" width="16" height="19" rx="5" fill="url(#avs)"/>
  <path d="M40 45c0-14 9-22 20-22s20 8 20 22c0 17-9 31-20 33-11-2-20-16-20-33z" fill="url(#avs)" stroke="#ff2e93" stroke-opacity=".55" stroke-width="1.2"/>
  <path class="av-tat" d="M43 59h4l2 3h5M45 64h3" fill="none" stroke="#3dff9a" stroke-width="1" stroke-linecap="round" opacity=".85"/><circle cx="55" cy="62" r="1" fill="#3dff9a"/>
  <g class="mc-eyes"><rect class="mc-eye" x="46" y="45" width="8" height="4.5" rx="2.2" fill="currentColor"/><rect class="mc-eye" x="66" y="45" width="8" height="4.5" rx="2.2" fill="currentColor"/></g>
  <path class="av-visor" d="M37 41h46l-2 11q-21 5-42 0z" fill="#3dff9a" fill-opacity=".16" stroke="#3dff9a" stroke-width="1.5"/>
  <g clip-path="url(#avv)"><rect class="av-scan" x="36" y="40" width="4" height="14" fill="#3dff9a" opacity=".75"/></g>
  <path class="mc-mouth" d="M54 67q6 3.5 12 0" fill="none" stroke="#ff2e93" stroke-width="2" stroke-linecap="round"/><ellipse class="mc-o" cx="60" cy="68" rx="3.6" ry="2.6" fill="#ff2e93"/>
  <path class="av-hf" d="M37 44c0-17 13-27 30-25 9 1 15 6 17 13-9-5-19-4-27 3-6 5-10 9-20 14z" fill="url(#avh)"/>
  <path d="M82 34c4 9 4 22-1 33-1-11-3-19-7-25z" fill="url(#avh)" opacity=".95"/>
  <circle cx="82" cy="50" r="3.6" fill="#0b0810" stroke="#3dff9a" stroke-width="1.2"/><circle class="av-led" cx="82" cy="50" r="1.3" fill="#ff2e93"/>
  <g class="av-holo" stroke="#3dff9a" stroke-opacity=".08" stroke-width=".6">${[20,28,36,56,72,84].map(y=>`<path d="M18 ${y}h84"/>`).join('')}</g></svg>`;}
/* carattere: ironica da strada. Frasi originali, scelte a caso, aggiunte a volte alle risposte (mai sui messaggi d'errore lunghi) */
const MC_TONE={
  saluti:['Ehi. Il tablet ronzava, ero io.','Bentornato. Dimmi cosa scassiamo oggi.','Rieccoti. I ticket non si chiudono da soli, sai?','Sono qui. Più sveglia di te, a occhio.','Connessione stabile, umore pure. Spara.'],
  musica:['Alza il volume.','Bella scelta, quasi quanto le mie.','Cuffie su, mondo fuori.','Se balli, non lo dirò a nessuno.'],
  fatto:['Fatto.','Segnato. Niente scuse dopo.','Archiviato nella mia memoria. E nella tua, spero.','Ricevuto, capo.'],
  boh:['Non ho afferrato. Riprova con meno poesia e più verbi.','Segnale disturbato: ripetimelo in modo semplice.','Questa non l\'ho capita. Prova con «metti la trap» o «vai ai ticket».']};
const mcPickL=a=>a[Math.floor(Math.random()*a.length)];
function mcTone(r){if(!r||!r.say||r.tone===false)return r;const s=r.say;
  if(/^Non ho capito/.test(s))return{...r,say:mcPickL(MC_TONE.boh)};
  if(s.length>140||/non (trovo|vedo|riesco)|errore|storto/i.test(s))return r;
  if(Math.random()<.55){if(/^(Parto con|Ho messo in coda|Ecco|Playlist|Album|«)/.test(s))return{...r,say:s+' '+mcPickL(MC_TONE.musica)};
    if(/^(Ho (creato|aggiunto|salvato)|Nuovo ticket|Ticket|Nota|Ok|Pomodoro)/i.test(s))return{...r,say:mcPickL(MC_TONE.fatto)+' '+s};}
  return r;}
function mcState(st){MC.st=st;if(MC.el)MC.el.dataset.st=st;const b=$('.brand svg');if(b)b.dataset.st=st;
  const s=MC.el&&MC.el.querySelector('.mc-status');if(s)s.textContent={listen:'Ti ascolto…',think:MC.busy?'Sto capendo…':'',talk:'',err:''}[st]||'';}
/* la conversazione: le ultime battute restano a schermo come in una chat */
function mcLog(who,text){MC.log=(MC.log||[]).concat({who,text,at:Date.now()}).slice(-8);const box=MC.el&&MC.el.querySelector('.mc-chat');if(!box)return;
  box.innerHTML=MC.log.map((m,i)=>`<p class="mc-b ${m.who}${i===MC.log.length-1?' new':''}">${esc(m.text)}</p>`).join('');box.scrollTop=box.scrollHeight;}
function mcSay(text,speak=true){mcLog('capri',text);
  if(!speak||!('speechSynthesis' in window))return Promise.resolve();
  return new Promise(ok=>{try{const ss=speechSynthesis;ss.cancel();const u=new SpeechSynthesisUtterance(text.replace(/[«»]/g,''));u.lang='it-IT';u.rate=1.06;
    const v=ss.getVoices().find(x=>/^it/i.test(x.lang)&&/google|alice|federica|elsa|luca/i.test(x.name))||ss.getVoices().find(x=>/^it/i.test(x.lang));if(v)u.voice=v;
    u.onstart=()=>mcState('talk');u.onend=u.onerror=()=>{if(MC.st==='talk')mcState('idle');ok();};ss.speak(u);setTimeout(ok,Math.min(9000,600+text.length*70));}catch(e){ok();}});}
function mcHint(text){const s=MC.el&&MC.el.querySelector('.mc-status');if(s)s.textContent=text;}
function mcGreet(){const h=new Date().getHours(),name=(cfg().name||'').trim(),n=name?', '+name:'';
  const ora=h<6?['Ancora sveglio'+n+'? Rispetto.','Le tre di notte sono la mia ora preferita. Che serve?']:h<12?['Buongiorno'+n+'. Caffè fatto? Io sono già carica.','Mattina'+n+'. Vediamo cosa c\'è da sistemare.']:h<18?['Ehi'+n+'. Pausa o lavoro?','Ciao'+n+'. Dimmi tutto, ho banda libera.']:['Buonasera'+n+'. Giornata lunga?','Sera'+n+'. Musica, ticket o tutti e due?'];
  return mcPickL(Math.random()<.5?ora:MC_TONE.saluti);}
async function mcVoce(){if(!LOCAL)return null;try{MC.voce=await dlApi('GET','api/voce');}catch(e){MC.voce=null;}return MC.voce;}
function mcSetup(){const box=MC.el&&MC.el.querySelector('.mc-setup');if(!box)return;const v=MC.voce;clearTimeout(MC.poll);
  if(!LOCAL){box.innerHTML='<p class="mini">La voce funziona con Capri sul tablet. Qui puoi scrivere i comandi.</p>';return;}
  if(!v){box.innerHTML='';return;}
  if(v.pronta){box.innerHTML=`<div class="seg mc-mod" role="group" aria-label="Precisione della voce"><button type="button" data-mod="base" class="${v.mod==='base'?'on':''}">Veloce</button><button type="button" data-mod="small" class="${v.mod==='small'?'on':''}">Precisa</button><button type="button" data-mod="turbo" class="${v.mod==='turbo'?'on':''}">Massima</button></div><span class="mini mc-ms">${v.misura?'Misuro la velocità del tablet (una volta sola)…':v.ultimo>=100?`ultima frase in ${(v.ultimo/1000).toFixed(1)} s`:''}</span>`+(window.isSecureContext?'':'<p class="mini">🔒 Il microfono funziona solo con l\'indirizzo con il lucchetto (https://…ts.net). Qui puoi scrivere i comandi.</p>');
    box.querySelectorAll('[data-mod]').forEach(b=>b.onclick=async()=>{if(b.classList.contains('on'))return;
      if(b.dataset.mod==='turbo'&&!await uiConfirm('«Massima» usa Whisper large-v3-turbo: capisce l\'italiano molto meglio, ma è un download di 550 MB, usa circa 1 GB di memoria del tablet ed è circa 3 volte più lento di «Precisa». Lo provo?'))return;
      try{MC.voce=await dlApi('POST','api/voce',{modello:b.dataset.mod});}catch(e){toast(errMsg(e),'err');}mcSetup();});
    if(v.misura)MC.poll=setTimeout(async()=>{await mcVoce();mcSetup();},4000);return;}
  if(v.installo||v.scarico){box.innerHTML=`<p class="mini">Preparo la voce sul tablet${v.installo?`: ${esc(v.installo.step)}…`:''}${v.scarico?` · modello ${v.scarico.pct}% (${v.scarico.mb} MB)`:''}</p><div class="dlb"><i style="width:${v.scarico?v.scarico.pct:12}%"></i></div><p class="mini">La prima volta può servire qualche minuto: intanto puoi usare Capri, continua da solo.</p>`;
    MC.poll=setTimeout(async()=>{await mcVoce();mcSetup();if(MC.voce&&MC.voce.pronta)dlApi('POST','api/voce',{scalda:true}).catch(()=>{});},2500);return;}
  box.innerHTML=`<p class="mini">Per capirti uso <b>Whisper</b> sul tablet: la tua voce non esce di casa. Va scaricato una volta (${Math.round((v.peso||6e7)/1e6)} MB${v.whisper?'':' più il programma, che il tablet prepara da solo'}).${v.err?` <br>Ultimo errore: ${esc(v.err)}`:''}</p><button class="btn pri" type="button" id="mc-on">Attiva la voce</button>`;
  $('#mc-on').onclick=async()=>{try{MC.voce=await dlApi('POST','api/voce',{attiva:true});}catch(e){toast(errMsg(e),'err');}mcSetup();};}
/* schede in basso: cosa sta succedendo adesso (musica, prossimo ticket, Pomodoro, meteo) */
function mcCards(){const box=MC.el&&MC.el.querySelector('.mc-cards');if(!box)return;const out=[];
  const cur=MU.by&&MU.by[MU.queue[MU.qi]];
  if(cur){const cv=cur.cv?muCvUrl(cur.cv,160):'';out.push(`<button class="mc-card mc-music" type="button" data-mcc="music"><span class="mc-cv"${cv?` style="background-image:url('${esc(cv)}')"`:''}>${cv?'':ico('music')}</span><span><small>${AU.paused?'In pausa':'Sta suonando'}</small><b>${esc(cur.t)}</b><em>${esc(cur.a||'')}</em></span><i class="mc-pp">${ico(AU.paused?'mplay':'mpause')}</i></button>`);}
  const act=(S.tickets||[]).filter(t=>t.status!=='fatto').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||(b.urg||2)-(a.urg||2));
  if(act[0]){const t=act[0],d=t.due?daysTo(t.due):null;out.push(`<button class="mc-card" type="button" data-mcc="tk:${esc(t.id)}"><span class="mc-ic" style="--c:var(--u${t.urg||2})">${ico('ticket')}</span><span><small>${d==null?'Prossimo ticket':d<0?'Scaduto':d===0?'Scade oggi':d===1?'Domani':'Tra '+d+' giorni'}</small><b>${esc(t.title)}</b><em>${act.length} ${plural(act.length,'aperto','aperti')}</em></span></button>`);}
  try{const st=pmGet();if(st.run){const l=pmLeft(st);out.push(`<button class="mc-card" type="button" data-mcc="pm"><span class="mc-ic" style="--c:#ff5a5a">${ico('timer')}</span><span><small>Pomodoro · ${st.ph==='w'?'concentrazione':'pausa'}</small><b>${String(Math.floor(l/60)).padStart(2,'0')}:${String(l%60).padStart(2,'0')}</b></span></button>`);}}catch(e){}
  const d=MT.data;if(d&&d.current&&cfg().meteo){const w=wmo(d.current.weather_code,d.current.is_day===0);out.push(`<button class="mc-card" type="button" data-mcc="wx"><span class="mc-ic mc-emo">${w[0]}</span><span><small>${esc(cfg().meteo.name||'Meteo')}</small><b>${Math.round(d.current.temperature_2m)}°</b><em>${esc(w[1])}</em></span></button>`);}else if(LOCAL&&cfg().meteo)meteoLoad();
  box.innerHTML=out.join('');box.hidden=!out.length;}
function mcClock(){const c=MC.el&&MC.el.querySelector('.mc-clock');if(!c)return;const n=new Date();
  c.innerHTML=`<b>${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}</b><span>${esc(new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(n))}</span>`;}
function mcMount(){if(MC.el)return;const host=$('#v-capri');if(!host)return;const el=document.createElement('div');el.className='mc';el.id='mc';el.dataset.st='idle';
  el.innerHTML=`<div class="mc-bg" aria-hidden="true"><i></i></div>
    <div class="mc-clock"></div>
    <div class="mc-stage"><span class="mc-orbit o1"></span><span class="mc-orbit o2"></span><button class="mc-bot" type="button" aria-label="Tocca e parla">${mcAvatar()}<span class="mc-ring"></span></button><span class="mc-floor"></span></div>
    <p class="mc-status" aria-live="polite"></p>
    <div class="mc-chat" aria-live="polite"></div>
    <div class="mc-cards" hidden></div>
    <div class="mc-chips">${['Metti un po\' di musica','Cosa devo fare oggi?','Avvia un Pomodoro','Vai ai ticket','Che tempo fa?','Nuovo ticket domani alle 9…'].map(c=>`<button class="tag" type="button">${esc(c)}</button>`).join('')}</div>
    <form class="mc-dock" autocomplete="off"><input name="q" placeholder="Scrivi o tocca il microfono" enterkeyhint="go" aria-label="Scrivi un comando"><button class="mc-mic" type="button" aria-label="Parla">${ico('mic')}</button></form>
    <div class="mc-foot"><div class="mc-setup"></div><label class="mc-opt mini"><input type="checkbox" ${mcAuto()?'checked':''}> Apri Capri da qui</label></div>`;
  host.appendChild(el);MC.el=el;
  el.querySelector('.mc-bot').onclick=()=>mcTap();el.querySelector('.mc-mic').onclick=()=>mcTap();
  el.querySelector('.mc-dock').onsubmit=e=>{e.preventDefault();const i=e.target.q;const t=i.value.trim();if(!t)return;i.value='';i.blur();mcUnlock();mcDo(t);};
  el.querySelector('.mc-chips').onclick=e=>{const b=e.target.closest('.tag');if(!b)return;const t=b.textContent;if(t.endsWith('…')){const i=el.querySelector('.mc-dock input');i.value=t.slice(0,-1);i.focus();return;}mcUnlock();mcDo(t);};
  el.querySelector('.mc-cards').onclick=e=>{const b=e.target.closest('[data-mcc]');if(!b)return;const k=b.dataset.mcc;
    if(k==='music'){if(e.target.closest('.mc-pp')){mToggle();setTimeout(mcCards,300);}else mOpen();}
    else if(k.startsWith('tk:')){const t=S.tickets.find(x=>x.id===k.slice(3));if(t)ticketModal(t);}else if(k==='pm')location.hash='#oggi';else if(k==='wx')meteoModal();};
  el.querySelector('.mc-opt input').onchange=e=>{try{localStorage.setItem('capri-mc-start',e.target.checked?'1':'0');}catch(x){}};
  ['play','pause','loadedmetadata'].forEach(ev=>AU.addEventListener(ev,()=>{if(S.view==='capri')mcCards();}));
  mcSay(mcGreet(),false);}
/* entrare nella schermata dell'assistente */
function mcEnter(){mcMount();if(!MC.el)return;mcState(MC.rec?'listen':'idle');mcClock();mcCards();clearInterval(MC.tick);MC.tick=setInterval(()=>{if(S.view!=='capri'){clearInterval(MC.tick);return;}mcClock();mcCards();},15000);
  if(!UID)return; // prima del login: niente richieste (risponderebbero 401); mcEnter viene richiamata dopo l'accesso
  mcVoce().then(()=>mcSetup());
  dlApi('GET','api/claude').then(r=>{MC.cl=r;}).catch(()=>{});
  if(MC.pending){MC.pending=false;setTimeout(mcTap,60);}}
function mascOpen(listen){if(!LOCAL)return;if(S.view==='capri'&&MC.el){if(listen)mcTap();return;}MC.pending=!!listen;location.hash='#capri';}
function mascClose(){mcStop(true);clearTimeout(MC.poll);try{speechSynthesis.cancel();}catch(e){}mcState('idle');}
/* iPhone: audio e voce partono solo dentro un tocco. Li «sblocco» subito, così dopo la trascrizione possono suonare. */
let MC_SIL=null;
function mcUnlock(){try{if('speechSynthesis' in window){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}}catch(e){}
  try{if(AU.paused){if(!AU.src){if(!MC_SIL)MC_SIL=URL.createObjectURL(mcWav(new Float32Array(1600),16000));AU.src=MC_SIL;}AU.muted=true;const p=AU.play();const back=()=>{AU.pause();AU.muted=false;if(AU.src===MC_SIL)AU.removeAttribute('src');};if(p&&p.then)p.then(back,back);else back();}}catch(e){}}
function mcTap(){if(!MC.el)return;if(MC.busy)return;if(MC.rec){mcStop(false);return;}mcUnlock();
  if(LOCAL&&!MC.voce){mcVoce().then(v=>{mcSetup();if(v&&v.pronta)mcTap();});return;}
  if(!LOCAL||!MC.voce||!MC.voce.pronta){mcHint(MC.voce&&!MC.voce.pronta?'Prima attiva la voce qui sotto: intanto puoi scrivermi.':'Scrivimi cosa vuoi fare.');const i=MC.el.querySelector('.mc-dock input');if(i)i.focus();return;}
  if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){mcHint('Qui il microfono non c\'è: apri Capri con l\'indirizzo con il lucchetto. Intanto scrivimi.');return;}
  // Whisper si accende mentre parli: il caricamento del modello avviene durante la frase, non dopo (e non occupa memoria se non usi la voce)
  if(!MC.warmAt||Date.now()-MC.warmAt>5*6e4){MC.warmAt=Date.now();dlApi('POST','api/voce',{scalda:true}).catch(()=>{});}
  mcListen();}
/* registrazione: Web Audio, si ferma da sola quando smetti di parlare */
async function mcListen(){let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:false}});}
  catch(e){mcHint(e&&e.name==='NotAllowedError'?'Non ho il permesso del microfono: consentilo nelle impostazioni del browser.':'Non riesco ad aprire il microfono.');return;}
  const C=window.AudioContext||window.webkitAudioContext,ac=new C();try{await ac.resume();}catch(e){}
  // pezzi da 2048 campioni (~45 ms): il rumore di fondo è il pezzo più silenzioso visto finora, la voce è almeno 3 volte tanto.
  // Così funziona anche se inizi a parlare subito dopo il tocco. Si ferma dopo 1 s di silenzio (al massimo 10 s: Whisper guarda 10 s).
  const src=ac.createMediaStreamSource(stream),pr=ac.createScriptProcessor(2048,1,1),bufs=[],rms=[],t0=performance.now();let speech=false,loud=0,floor=1,run=0,first=-1,t1=0;
  MC.rec={stream,ac,src,pr,bufs,rms,rate:ac.sampleRate,speech:()=>speech,first:()=>first};mcState('listen');
  pr.onaudioprocess=e=>{if(!MC.rec)return;const d=e.inputBuffer.getChannelData(0);bufs.push(new Float32Array(d));let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];const r=Math.sqrt(s/d.length),now=performance.now();rms.push(r);
    if(r>1e-4)floor=Math.min(floor,r);const thr=Math.max(.008,Math.min(.06,floor*3.2));
    if(MC.el)MC.el.style.setProperty('--lv',Math.min(1,r/(thr*4)).toFixed(2));
    if(r>thr){run++;if(run>=2){if(!speech){first=bufs.length-run;t1=now;}speech=true;loud=now;}}else run=0;
    if((speech&&now-loud>1000)||(!speech&&now-t0>7000)||(speech&&now-t1>9300)||now-t0>15000)mcStop(false);};
  src.connect(pr);pr.connect(ac.destination);}
function mcStop(cancel){const r=MC.rec;if(!r)return;MC.rec=null;try{r.pr.disconnect();r.src.disconnect();r.stream.getTracks().forEach(t=>t.stop());r.ac.close();}catch(e){}
  if(MC.el)MC.el.style.setProperty('--lv',0);if(cancel){mcState('idle');return;}
  if(!r.speech()){mcState('idle');mcHint('Non ti ho sentito: tocca e riprova.');return;}
  // tengo da ~0,3 s prima della voce alla fine (meno silenzio = meno frasi inventate da Whisper) e porto il volume a un livello pieno
  const from=Math.max(0,r.first()-Math.ceil(.3*r.rate/2048)),parts=r.bufs.slice(from);let n=0;for(const b of parts)n+=b.length;const all=new Float32Array(n);let o=0;for(const b of parts){all.set(b,o);o+=b.length;}
  // volume: porto la voce a un livello medio costante (RMS ≈ -20 dB) senza far tagliare i picchi; un colpo secco non abbassa più tutta la frase
  let pk=0,sq=0;for(let i=0;i<all.length;i++){const v=Math.abs(all[i]);if(v>pk)pk=v;sq+=v*v;}const rms=Math.sqrt(sq/Math.max(1,all.length));
  if(pk>0){const g=Math.max(.5,Math.min(10,.1/Math.max(rms,1e-4),.95/pk));for(let i=0;i<all.length;i++)all[i]*=g;}
  mcState('think');
  mcResample(all,r.rate).then(x=>{const pad=new Float32Array(Math.round(.25*16000)),out=new Float32Array(x.length+pad.length*2);out.set(x,pad.length);mcSend(mcWav(out,16000));});}
/* da 48 kHz a 16 kHz con il ricampionatore del browser (filtro anti-aliasing vero) e un passa-alto a 80 Hz che toglie rimbombo e vibrazioni.
   Prima: media mobile + un campione ogni 3, che lasciava «ripiegare» i suoni acuti dentro la voce e ammorbidiva s, z, t (importanti in italiano). */
async function mcResample(x,from){try{const n=Math.ceil(x.length*16000/from),oc=new OfflineAudioContext(1,n,16000),b=oc.createBuffer(1,x.length,from);b.copyToChannel(x,0);
  const s=oc.createBufferSource();s.buffer=b;const hp=oc.createBiquadFilter();hp.type='highpass';hp.frequency.value=80;hp.Q.value=.7;s.connect(hp);hp.connect(oc.destination);s.start();
  return (await oc.startRendering()).getChannelData(0);}catch(e){return mcDown(x,from,16000);}}
/* da 48 kHz a 16 kHz: filtro passa-basso semplice (media mobile) e poi un campione ogni 3, con interpolazione se il rapporto non è intero */
function mcDown(x,from,to){if(from===to)return x;const k=from/to,n=Math.floor(x.length/k),y=new Float32Array(n),w=Math.max(1,Math.round(k));
  const sm=new Float32Array(x.length);let acc=0;for(let i=0;i<x.length;i++){acc+=x[i];if(i>=w)acc-=x[i-w];sm[i]=acc/Math.min(i+1,w);}
  for(let i=0;i<n;i++){const p=i*k,a=Math.floor(p),f=p-a;y[i]=sm[a]*(1-f)+(sm[Math.min(a+1,sm.length-1)]||0)*f;}return y;}
function mcWav(x,rate){const b=new ArrayBuffer(44+x.length*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+x.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,x[i]))*32767,true);return new Blob([b],{type:'audio/wav'});}
async function mcSend(wav){MC.busy=true;mcState('think');const t0=Date.now();
  try{const r=await fetch('api/voce/ascolta',{method:'POST',credentials:'same-origin',headers:{'X-Capri':'1','Content-Type':'audio/wav'},body:wav});const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.message||j.error||'Il tablet non ha capito ('+r.status+')');
    MC.busy=false;if(MC.voce)MC.voce.ultimo=j.ms||Date.now()-t0;const ms=MC.el&&MC.el.querySelector('.mc-ms');if(ms)ms.textContent=`ultima frase in ${((j.ms||Date.now()-t0)/1000).toFixed(1)} s`;
    if(!j.testo){mcState('idle');mcHint('Non ho capito le parole: riprova un po\' più vicino.');return;}
    await mcDo(mcFix(j.testo));}
  catch(e){MC.busy=false;mcState('err');mcSay(errMsg(e),false);setTimeout(()=>{if(MC.st==='err')mcState('idle');},2500);}}
/* Whisper scrive i nomi come li sente («sfera e basta», «tiket»): li riporto alla grafia giusta confrontandoli con le parole che Capri conosce
   (artisti, playlist, album, generi, sezioni e comandi). Solo se sono molto simili (≥ 80%) e lunghi almeno 5 lettere. */
const mcNorm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function mcLev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
function mcVocab(){if(MC.vocab&&MC.vocab.n===MU.lib.length+muPls().length)return MC.vocab.m;const m=new Map(),add=w=>{w=String(w||'').trim();const k=mcNorm(w);if(k.length>=4&&!m.has(k))m.set(k,w);};
  for(const t of MU.lib){add(artMain(t.a));add(t.al);}muPls().forEach(p=>add(p.name));gFams().forEach(g=>add(g.n||g.name));
  MC.vocab={n:MU.lib.length+muPls().length,m};return m;}
function mcFix(text){
  // solo nei comandi per la musica («metti …», «suona …»): un ticket o una nota dettati restano parola per parola come li hai detti
  const mm=String(text||'').match(/^(\s*(?:metti(?:mi)?|suona(?:mi)?|riproduci|fammi (?:sentire|ascoltare)|voglio (?:sentire|ascoltare)|ascolt\w*|play|fai partire|vorrei (?:sentire|ascoltare))\b\s*)(.*)$/i);
  if(!mm||!MU.lib||!MU.lib.length)return text;return mm[1]+mcFixWords(mm[2]);}
function mcFixWords(text){const words=String(text||'').trim().split(/\s+/).filter(Boolean);if(!words.length)return text;const V=mcVocab(),out=[];
  for(let i=0;i<words.length;){let best=null;
    for(let n=Math.min(4,words.length-i);n>=1;n--){const span=words.slice(i,i+n).join(' '),k=mcNorm(span);if(k.length<5)continue;
      if(V.has(k)){best={n,w:V.get(k)};break;}
      for(const[vk,vw]of V){if(Math.abs(vk.length-k.length)>2)continue;const sim=1-mcLev(k,vk)/Math.max(k.length,vk.length);if(sim>=.8&&(!best||sim>best.sim))best={n,w:vw,sim};}
      if(best)break;}
    if(best){const tail=(words[i+best.n-1].match(/[.,!?;:]+$/)||[''])[0];out.push(best.w+tail);i+=best.n;}else{out.push(words[i]);i++;}}
  return out.join(' ');}
async function mcDo(text){mcLog('me',text.trim());MC.busy=true;mcState('think');
  let r;try{r=await mcRun(text);}catch(e){r={say:'Qualcosa è andato storto: '+errMsg(e)};}
  r=mcTone(r);MC.busy=false;mcState('idle');mcCards();await mcSay(r.say,true);}

/* ---------- capire il comando ---------- */
const MC_SEC=[['oggi',/\b(oggi|home|pagina iniziale|inizio|riepilogo di oggi)\b/],['ticket',/\b(tick\w*|tiket\w*|attivita|cose da fare|compiti)\b/],['diary',/\b(diary|diario|dairy|daily)\b/],
  ['note',/\b(note|nota|appunti)\b/],['libri',/\b(libri|libro|lettura|biblioteca|e ?reader)\b/],['musica',/\b(musica|player|canzoni|brani)\b/],['calendario',/\b(calendario|agenda)\b/],['focus',/\b(focus|concentrazione)\b/]];
const MC_GEN={trap:'trap',drill:'trap',rap:'hiphop','hip hop':'hiphop',hiphop:'hiphop',pop:'pop',rock:'rock',metal:'metal',punk:'punk',indie:'indie',alternative:'indie',
  elettronica:'elettronica',elettronic:'elettronica',dance:'elettronica',edm:'elettronica',house:'house',techno:'house',chill:'lofi','lo fi':'lofi',lofi:'lofi',rilassante:'lofi',tranquill:'lofi',
  reggaeton:'latin',latin:'latin',latina:'latin',reggae:'reggae','r&b':'rnb','r e b':'rnb',rnb:'rnb',soul:'rnb',jazz:'jazz',blues:'jazz',classica:'classica',colonne:'colonne',soundtrack:'colonne',cantautor:'cantautori',folk:'folk',country:'folk'};
/* somiglianza tra due testi (0..1): uguali, uno dentro l'altro, coppie di lettere in comune */
function mcSim(a,b){a=mcN(a);b=mcN(b);if(!a||!b)return 0;if(a===b)return 1;const A=a.replace(/ /g,''),B=b.replace(/ /g,'');if(A===B)return .97;
  if(B.length>=4&&(A.includes(B)||B.includes(A)))return .85*Math.min(A.length,B.length)/Math.max(A.length,B.length)+.1;
  const bg=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m.set(k,(m.get(k)||0)+1);}return m;};const x=bg(A),y=bg(B);let c=0;for(const[k,n]of x)c+=Math.min(n,y.get(k)||0);return 2*c/Math.max(1,A.length-1+B.length-1);}
async function mcRun(raw,depth=0){const t=mcN(raw);if(!t)return{say:'Non ho sentito niente.'};
  if(/^(ciao|ehi|hey|salve|buongiorno|buonasera)( capri)?$/.test(t))return{say:mcGreet()};
  if(/^(grazie|grazie mille|perfetto|ok grazie)/.test(t))return{say:'Di niente!',close:1200};
  if(/^(niente|nulla|annulla|lascia stare|chiudi|esci)$/.test(t))return{say:'Va bene.',close:600};
  // Pomodoro
  if(/pomodoro|timer di concentrazione/.test(t)){const st=pmGet();
    if(/\b(ferma|stop|pausa|metti in pausa|interrompi)\b/.test(t)){if(st.run)pmAct('go');return{say:'Pomodoro in pausa.'};}
    if(/\b(azzera|ricomincia|reset)\b/.test(t)){pmAct('reset');return{say:'Pomodoro azzerato.'};}
    if(!st.run)pmAct('go');const m=Math.round(pmLeft(pmGet())/60);return{say:`Pomodoro partito: ${m} minuti di ${st.ph==='w'?'concentrazione':'pausa'}. Ti avviso io.`,close:2500};}
  // musica: comandi del lettore
  const short=t.split(' ').length<=4;
  if(short&&/^(pausa|metti in pausa|ferma( la musica| tutto)?|stop|basta( musica)?|silenzio|zitto)$/.test(t)){if(!AU.paused)AU.pause();return{say:'Musica in pausa.',close:900};}
  if(short&&/^(riprendi|continua|play|fai ripartire|riparti|rimetti la musica)( la musica)?$/.test(t)){if(MU.queue.length&&AU.paused){mToggle();return{say:'Riparto.',close:900};}}
  if(short&&/^(prossima|salta|avanti|successiva|next|cambia( canzone)?|la prossima|prossimo brano|un altra)$/.test(t)){if(!MU.queue.length)return{say:'Non sta suonando niente.'};mNext();return{say:'Ecco la prossima.',close:900};}
  if(short&&/^(precedente|quella di prima|la precedente|brano precedente)$/.test(t)){if(!MU.queue.length)return{say:'Non sta suonando niente.'};mPrev();return{say:'Torno a quella di prima.',close:900};}
  if(/\b(che canzone|cosa sta suonando|che brano|chi canta)\b/.test(t)){const c=MU.by[MU.queue[MU.qi]];return{say:c&&!AU.paused?`Sta suonando «${c.t}» di ${c.a||'artista sconosciuto'}.`:'Non sta suonando niente.'};}
  // ticket e note
  let m=raw.trim().match(/^(?:nuovo ticket|crea(?:mi)? (?:un )?ticket|aggiungi (?:un )?ticket|ricordami(?: di)?|segnami(?: di)?|devo)\s*[:,]?\s+(.{3,})$/i);
  if(m)return await mcTicket(m[1]);
  m=raw.trim().match(/^(?:nuova nota|prendi nota(?: che| di)?|scrivi (?:una )?nota|annota(?: che)?|aggiungi (?:una )?nota)\s*[:,]?\s+(.{2,})$/i);
  if(m){const x=m[1].trim(),id=uid(),now=Date.now();const title=x.length>60?x.slice(0,57).replace(/\s\S*$/,'')+'…':x;
    await put('note/'+id,{title:title[0].toUpperCase()+title.slice(1),body:x.length>60?x:'',kind:'testo',items:[],color:NCOL[0],pin:false,created:now,upd:now});return{say:'Nota salvata.'};}
  // meteo e giornata
  if(/\b(che tempo|meteo|piove|pioggia|temperatura|fa freddo|fa caldo|ombrello)\b/.test(t))return mcMeteo();
  if(/\b(cosa (devo fare|ho da fare|c'e)|riepilogo|programma di oggi|come e messa la giornata|leggimi|la mia giornata|impegni)\b/.test(t))return{say:morningText()};
  // musica: cosa suonare
  m=t.match(/^(?:metti(?:mi)?|suona(?:mi)?|riproduci|fammi (?:sentire|ascoltare)|voglio (?:sentire|ascoltare)|ascolt(?:a|iamo|are)|play|fai partire|parti con|vorrei (?:sentire|ascoltare))\b\s*(.*)$/);
  if(m)return await mcMusic(m[1]);
  // sezioni
  const nav=/\b(vai|apri|aprimi|portami|mostra(?:mi)?|fammi vedere|torna|passa)\b/.test(t)||t.split(' ').length<=2;
  if(nav){if(/\b(statistiche)\b/.test(t)&&/\b(music|ascolt|generi)/.test(t)){location.hash='#musica';setTimeout(()=>{MU.sel={k:'stats'};renderMusic();},50);return{say:'Ecco le tue statistiche di ascolto.',close:1200};}
    if(/\bcestino\b/.test(t)){mascClose();trashModal();return{say:'Ecco il cestino.'};}
    for(const[k,rx]of MC_SEC)if(rx.test(t)){if(k==='focus'){mascClose();bachecaOpen();return{say:'Modalità focus.'};}location.hash='#'+k;
      return{say:{oggi:'Ecco la tua giornata.',ticket:'Ecco i tuoi ticket.',diary:'Ecco il Diary.',note:'Ecco le note.',libri:'Ecco i tuoi libri.',musica:'Ecco la musica.',calendario:'Ecco il calendario.'}[k],close:900};}}
  // «la trap», «sfera ebbasta»: se somiglia a musica, la suono
  const guess=mcPick(t);if(guess&&guess.score>=.8)return await mcMusic(t);
  // il motore locale non ha capito: se Nico ha acceso «Chiedi a Claude», giro SOLO questa frase a Claude, che la traduce in un comando
  if(!depth&&MC.cl&&MC.cl.on&&MC.cl.chiave){mcHint('Chiedo a Claude…');
    try{const r=await dlApi('POST','api/claude',{testo:raw.trim(),ctx:mcClaudeCtx()});
      if(r.comando){mcLog('cl','→ '+r.comando);const x=await mcRun(r.comando,1);if(!/^Non ho capito/.test(x.say||''))return x;}
      if(r.risposta)return{say:r.risposta};}
    catch(e){return{say:'Claude non risponde: '+errMsg(e)};}}
  return{say:`Non ho capito «${raw.trim()}». Prova con «metti la trap» o «vai ai ticket».`};}
/* contesto minimo per Claude: solo nomi di generi, playlist e artisti più ascoltati (niente ticket, appunti o note) */
function mcClaudeCtx(){const art=mPlays().art||{};
  return{generi:gFams().map(g=>g.n||g.name||g.k).filter(Boolean),playlist:muPls().map(p=>p.name).filter(Boolean),artisti:Object.entries(art).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0])};}
async function mcTicket(text){const p=parseQuick(text.trim(),cfg().tcats);const now=Date.now(),id=uid(),num=Math.max(0,...S.tickets.map(x=>+x.num||0))+1;
  const title=p.title||text.trim();
  await put('tickets/'+id,{title,cat:p.cat||'',urg:p.urg||2,status:'aperto',due:p.due||'',time:p.time||undefined,desc:'',att:[],rep:p.rep||undefined,sub:[],notes:[{t:now,x:'Creato a voce con la mascotte.'}],created:now,upd:now,num});
  const quando=p.due?` per ${p.due===isoDay()?'oggi':daysTo(p.due)===1?'domani':fmtDate(p.due)}${p.time?' alle '+p.time:''}`:'';
  return{say:`Fatto: ticket ${num}, «${title}»${quando}.`};}
function mcMeteo(){const c=cfg();if(!c.meteo)return{say:'Prima scegli la tua città nella card Meteo di Oggi.'};const d=MT.data;if(!d){meteoLoad(true);return{say:'Sto chiedendo il meteo: riprova tra un attimo.'};}
  const cu=d.current||{},dy=d.daily||{},w=wmo(cu.weather_code);const pp=(dy.precipitation_probability_max||[])[0];
  return{say:`A ${c.meteo.name||'casa'} adesso ${String(w[1]).toLowerCase()}, ${Math.round(cu.temperature_2m)} gradi. Oggi tra ${Math.round((dy.temperature_2m_min||[0])[0])} e ${Math.round((dy.temperature_2m_max||[0])[0])}${pp>=40?`, pioggia probabile al ${pp} per cento: prendi l'ombrello`:''}.`};}
/* trova cosa suonare: genere, playlist, artista, album o brano più somigliante */
function mcPick(q){q=mcN(q).replace(/^(?:(?:un po'? ?di|un po|un pochino di|qualcosa di|della|del|dei|degli|delle|di|la|le|il|lo|i|gli|l'|un|una|po)\s+)+/,'').trim();
  const kind=/\bplaylist\b/.test(q)?'pl':/\balbum\b/.test(q)?'al':/\b(canzone|brano|pezzo)\b/.test(q)?'tr':'';
  q=q.replace(/\b(la |le )?(playlist|album|canzone|canzoni|brano|brani|pezzi|pezzo|musica|delle canzoni|roba)\b/g,' ').replace(/^(di|del|della|dei|degli|delle|da|dal|dalla)\s+/,'').replace(/\s+/g,' ').trim();
  if(!q)return null;const out=[];
  for(const[w,k]of Object.entries(MC_GEN))if(new RegExp('(^| )'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(q)&&q.split(' ').length<=3)out.push({type:'genre',k,name:gFam(k).n,score:.95+(q===w?.04:0)});
  for(const g of muGenres(MU.lib))out.push({type:'genre',k:g.k,name:g.n,score:mcSim(q,g.n)*.97});
  for(const p of muPls())out.push({type:'pl',p,name:p.name,score:mcSim(q,p.name)+(kind==='pl'?.08:0)});
  for(const a of muArtists(MU.lib))out.push({type:'art',a,name:a.a,score:mcSim(q,a.a)+(kind?-.02:.02)});
  if(kind==='al'||q.split(' ').length>=2)for(const a of muAlbums(MU.lib))out.push({type:'al',x:a,name:a.al,score:mcSim(q,a.al)-.03+(kind==='al'?.08:0)});
  for(const tr of MU.lib)out.push({type:'tr',t:tr,name:tr.t,score:Math.max(mcSim(q,tr.t),mcSim(q,tr.t+' '+tr.a)-.02)-.05+(kind==='tr'?.08:0)});
  out.sort((a,b)=>b.score-a.score);return out[0]||null;}
/* «voglio ascoltare qualcosa di Massimo Pericolo»: N brani a caso (5 se non dici un numero) di quell'artista o genere.
   Se sta già suonando qualcosa vanno in coda (dopo quelli che avevi già messo); altrimenti partono subito. */
const MC_NUM={un:1,uno:1,una:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,nove:9,dieci:10,quindici:15,venti:20};
function mcCount(nq){const m=nq.match(/\b(\d{1,2}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti)\s+(?:brani|brano|canzoni|canzone|pezzi|pezzo|tracce)\b/);
  if(!m)return 5;const n=MC_NUM[m[1]]||parseInt(m[1],10);return Math.max(1,Math.min(30,n||5));}
function mcSome(pool,n,label){const cur=MU.queue[MU.qi],pick=shuffleArr(pool.filter(i=>MU.by[i]&&i!==cur)).slice(0,n);if(!pick.length)return null;
  const playing=MU.qi>=0&&!AU.paused;
  if(playing){pick.forEach(id=>mQAdd(id,false,true));return{n:pick.length,queued:true};}
  MU.shuffle=false;mPlayList(pick,0,label);return{n:pick.length,queued:false};}
async function mcMusic(q){if(!MU.lib.length){try{await muLoadLib();}catch(e){}}if(!MU.lib.length)return{say:'Non vedo la musica del tablet in questo momento.'};
  const nq=mcN(q);const p=mPlays().ids||{},byPlays=(a)=>[...a].sort((x,y)=>((p[y.i]||[0])[0]-(p[x.i]||[0])[0]));
  if(!nq||/^(qualcosa|musica|un po'? ?di musica|la mia musica|a caso|casuale|random|quello che vuoi|tu)$/.test(nq.replace(/^(un po'? ?di |della |di )/,''))){MU.shuffle=true;mPlayList(MU.lib.map(t=>t.i),Math.floor(Math.random()*MU.lib.length),'Mascotte');return{say:'Musica in casuale!',close:1800};}
  if(/\b(preferit[ei]|che mi piacciono|mi piace)\b/.test(nq)){const lk=[...muLikes()].filter(i=>MU.by[i]);if(lk.length){MU.shuffle=true;mPlayList(lk,0,'Preferiti');return{say:'Ecco i tuoi preferiti.',close:1800};}}
  if(/\b(piu ascoltat[ei]|le solite|top)\b/.test(nq)){const top=byPlays(MU.lib).slice(0,50).map(t=>t.i);MU.shuffle=true;mPlayList(top,0,'Più ascoltate');return{say:'Le tue più ascoltate.',close:1800};}
  const b=mcPick(q);if(!b||b.score<.55)return{say:`Non trovo «${q}» nella tua musica.`};
  const N=mcCount(nq),some=(pool,lab,nome)=>{const r=mcSome(pool,N,lab);if(!r)return{say:`Non trovo brani di ${nome}.`};const br=r.n===1?'un brano':r.n+' brani';return{say:r.queued?`Ho messo in coda ${br} di ${nome}.`:`Parto con ${br} di ${nome}.`,close:1800};};
  if(b.type==='genre'){const g=muGenres(MU.lib).find(x=>x.k===b.k);if(!g)return{say:`Non hai ancora brani di ${gFam(b.k).n}.`};return some(g.tr.map(t=>t.i),'Genere: '+g.n,g.n);}
  if(b.type==='pl'){const ids=(b.p.ids||[]).filter(i=>MU.by[i]);if(!ids.length)return{say:`La playlist ${b.p.name} è vuota.`};MU.shuffle=/casual|a caso|mescol/.test(nq);mPlayList(ids,0,b.p.name);return{say:`Playlist ${b.p.name}.`,close:1800};}
  if(b.type==='art')return some(b.a.tr.map(t=>t.i),b.a.a,b.a.a);
  if(b.type==='al'){MU.shuffle=false;mPlayList(b.x.tr.map(t=>t.i),0,b.x.al);return{say:`Album ${b.x.al}.`,close:1800};}
  const art=muArtists(MU.lib).find(a=>a.tr.some(x=>x.i===b.t.i)),rest=art?shuffleArr(art.tr.filter(x=>x.i!==b.t.i).map(x=>x.i)):[];MU.shuffle=false;mPlayList([b.t.i,...rest],0,art?art.a:'Mascotte');
  return{say:`«${b.t.t}» di ${b.t.a||'artista sconosciuto'}.`,close:1800};}
/* logo in alto = mascotte: un tocco e ascolta */
if(LOCAL){const u=document.querySelector('.brand svg use');if(u)u.setAttribute('href','#i-masc');const br=document.querySelector('.brand');if(br){br.title='Tocca la mascotte per parlarle';br.setAttribute('href','#capri');}const nc=document.querySelector('[data-nav=capri]');if(nc)nc.hidden=false;}
document.addEventListener('click',e=>{const s=e.target.closest('.brand svg');if(!s||!LOCAL)return;e.preventDefault();e.stopPropagation();if(S.view==='capri')mcTap();else location.hash='#capri';},true);
/* ---------- un anno fa oggi ---------- */
function yearAgo(){const t=isoDay(),md=t.slice(5);return S.diary.filter(x=>{const d=String(x.date||'').slice(0,10);return d.slice(5)===md&&d<t;}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));}
/* ---------- mappa delle abitudini (ultime 17 settimane) ---------- */
function habitHeat(){const hs=hList().filter(h=>!h.archived);if(!hs.length)return'';const t=isoDay(),end=new Date(t+'T12:00'),start=new Date(end);start.setDate(end.getDate()-7*16-((end.getDay()+6)%7));
  const cells=[];for(let d=new Date(start);cells.length<17*7;d.setDate(d.getDate()+1)){const k=isoDay(d);if(k>t){cells.push('<i class="fut"></i>');continue;}
    const on=hs.filter(h=>CapriDigest.habitOn(h,k)&&(!h.created||k>=isoDay(new Date(+h.created)))),dn=on.filter(h=>(h.done||{})[k]).length;const r=on.length?dn/on.length:0;
    cells.push(`<i class="${r>=1?'l3':r>=.5?'l2':r>0?'l1':''}" title="${k.split('-').reverse().join('/')}: ${dn}/${on.length}"></i>`);}
  return `<div class="hm" aria-label="Abitudini nelle ultime 17 settimane">${cells.join('')}</div>`;}
/* ---------- email → ticket (il tablet legge una casella dedicata) ---------- */
/* ---------- Claude: connettore (Capri dentro l'app Claude) e mascotte con Claude ---------- */
async function claudeModal(){let m={},c={};try{[m,c]=await Promise.all([dlApi('GET','api/mcp'),dlApi('GET','api/claude')]);}catch(e){toast(errMsg(e),'err');return;}
  const A={ticket:'Ticket',diary:'Diary',note:'Note',letture:'Da leggere'};
  const logH=l=>(l||[]).length?`<ul class="mini" style="margin:6px 0 0;padding-left:18px">${l.slice(0,8).map(x=>`<li>${esc(fmtTime(x.at))} · ${esc(String(x.tool).replace('capri_','').replace('_',' '))}${x.n!=null?` (${x.n} risultati)`:''}</li>`).join('')}</ul>`:'<p class="mini" style="margin:6px 0 0">Claude non l\'ha ancora usato.</p>';
  openModal(`<div class="mh"><h2>Claude</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="note-box"><b>1 · Capri dentro l'app Claude (connettore)</b>
    <p class="mini" style="margin:6px 0 10px">Dall'app Claude potrai dire «mettimi un ticket per giovedì», «cosa ho scritto nel Diary sui turni?», «riassumimi le note della settimana».
    <b>Attenzione:</b> ciò che Claude legge (i risultati di una ricerca, le note della settimana…) esce dal tablet e passa dai server di Anthropic, come ogni messaggio che scrivi a Claude. Scegli tu le sezioni.</p>
    <div id="cl-mcp"></div></div>
  <div class="note-box" style="margin-top:12px"><b>2 · Mascotte con Claude</b>
    <p class="mini" style="margin:6px 0 10px">Quando la mascotte non capisce una frase, la manda a Claude, che la trasforma in un comando (per esempio «metti qualcosa per studiare» → «metti la playlist Studio»).
    Parte solo la frase non capita, più i nomi di generi, playlist e artisti più ascoltati: niente ticket, appunti o note. Serve una chiave API di Anthropic (a pagamento, si crea su console.anthropic.com): resta sul tablet e non torna più al sito.</p>
    <label class="f row"><input type="checkbox" id="cl-on" ${c.on?'checked':''}><span>Chiedi a Claude le frasi che la mascotte non capisce</span></label>
    <label class="f full" style="margin-top:8px"><span>Chiave API ${c.chiave?'(già salvata: lascia vuoto per tenerla, scrivi «-» per toglierla)':''}</span><input id="cl-key" type="password" autocomplete="new-password" placeholder="${c.chiave?'••••••••':'sk-ant-…'}"></label>
    <p class="mini" id="cl-st" style="margin:8px 0 0">${c.tot?`Frasi girate a Claude finora: ${c.tot}${c.oggi?` (oggi ${c.oggi})`:''}.`:''}</p>
    <div class="mf"><span class="sp"></span><button class="btn pri" id="cl-save" type="button">Salva</button></div></div>`,{wide:true});
  const draw=(st,tok)=>{const el=$('#cl-mcp');if(!el)return;const url=st.url?`${st.url.replace(/\/$/,'')}/mcp/${tok||'…'}`:'';
    el.innerHTML=!st.attivo?`<button class="btn pri" id="cl-new" type="button">${ico('plus')}Crea il collegamento</button>`
    :`${tok?`<p class="mini" style="margin:0 0 6px"><b>Copia ora questo indirizzo:</b> per sicurezza non lo potrai più rivedere (se lo perdi, creane uno nuovo).</p>
      <div style="display:flex;gap:8px"><input readonly id="cl-url" value="${esc(url||'(prima attiva «capri ovunque» sul tablet)')}" style="flex:1;font-family:ui-monospace,monospace;font-size:13px"><button class="btn" id="cl-copy" type="button">Copia</button></div>
      <p class="mini" style="margin:8px 0 0">Poi nell'app Claude: <b>Impostazioni → Connettori → Aggiungi connettore personalizzato</b>, nome «Capri», incolla l'indirizzo.${st.funnel?'':' <span style="color:#ff2e93">Claude lo raggiunge da internet: sul tablet scrivi <code>capri ovunque</code>.</span>'}</p>`
      :`<p class="mini" style="margin:0">Collegamento attivo${st.last?` · ultimo uso ${esc(fmtTime(st.last))}`:''}.</p>`}
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin:10px 0">${Object.entries(A).map(([k,n])=>`<label class="f row" style="margin:0"><input type="checkbox" data-area="${k}" ${st.aree.includes(k)?'checked':''}><span>${n}</span></label>`).join('')}</div>
      <label class="f row"><input type="checkbox" id="cl-w" ${st.scrivi?'checked':''}><span>Claude può aggiungere ticket e note</span></label>
      <b class="mini" style="display:block;margin-top:10px">Ultimi usi</b>${logH(st.log)}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn ghost" id="cl-off" type="button">Scollega</button><button class="btn ghost" id="cl-new" type="button">Nuovo indirizzo</button></div>`;
    const nw=$('#cl-new');if(nw)nw.onclick=async()=>{if(st.attivo&&!await uiConfirm('Il vecchio indirizzo smetterà di funzionare: dovrai incollare quello nuovo in Claude.'))return;try{const r=await dlApi('POST','api/mcp',{nuovo:true});draw(r,r.token);}catch(e){toast(errMsg(e),'err');}};
    const off=$('#cl-off');if(off)off.onclick=async()=>{if(!await uiConfirm('Scollego Claude? L\'indirizzo smetterà di funzionare subito.'))return;try{draw(await dlApi('POST','api/mcp',{spegni:true}));}catch(e){toast(errMsg(e),'err');}};
    const cp=$('#cl-copy');if(cp)cp.onclick=()=>{const i=$('#cl-url');i.select();navigator.clipboard?.writeText(i.value).then(()=>toast('Copiato','ok'),()=>document.execCommand('copy'));};
    const upd=async()=>{try{const r=await dlApi('POST','api/mcp',{scrivi:$('#cl-w').checked,aree:[...el.querySelectorAll('[data-area]')].filter(x=>x.checked).map(x=>x.dataset.area)});st.aree=r.aree;st.scrivi=r.scrivi;}catch(e){toast(errMsg(e),'err');}};
    el.querySelectorAll('[data-area]').forEach(x=>x.onchange=upd);const w=$('#cl-w');if(w)w.onchange=upd;};
  draw(m);
  $('#cl-save').onclick=async()=>{const st=$('#cl-st');try{const k=$('#cl-key').value.trim();if(k)await dlApi('POST','api/chiavi',{anthropic:k});
    const r=await dlApi('POST','api/claude',{on:$('#cl-on').checked});MC.cl=r;
    if(r.on&&!r.chiave){st.innerHTML='<span style="color:#ff2e93">Manca la chiave API: senza, la mascotte non può chiedere a Claude.</span>';return;}
    closeModal();toast(r.on?'Mascotte collegata a Claude':'Salvato','ok');}catch(e){st.innerHTML=`<span style="color:#ff2e93">${esc(errMsg(e))}</span>`;}};}
async function mailModal(){let c={};try{c=await dlApi('GET','api/mail');}catch(e){toast(errMsg(e),'err');return;}
  openModal(`<div class="mh"><h2>Email → ticket</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:-6px 0 12px">Crea una <b>casella email nuova solo per Capri</b> (per esempio un Gmail gratuito). Quando inoltri un'email a quell'indirizzo, il tablet la trasforma in un ticket con gli allegati. Valgono solo le email che arrivano dai tuoi indirizzi qui sotto: le altre vengono ignorate.</p>
  <form class="form" id="mf" autocomplete="off">
    <label class="f row"><input type="checkbox" name="on" ${c.on?'checked':''}><span>Attivo: controlla la casella ogni ${c.every||3} minuti</span></label>
    <label class="f"><span>Server IMAP</span><input name="host" value="${esc(c.host||'imap.gmail.com')}" placeholder="imap.gmail.com"></label>
    <label class="f"><span>Porta</span><input name="port" type="number" value="${+c.port||993}"></label>
    <label class="f full"><span>Indirizzo della casella di Capri</span><input name="user" type="email" value="${esc(c.user||'')}" placeholder="capri.nico.ticket@gmail.com"></label>
    <label class="f full"><span>Password per le app ${c.hasPass?'(già salvata: lascia vuoto per non cambiarla)':''}</span><input name="pass" type="password" autocomplete="new-password" placeholder="${c.hasPass?'••••••••':'16 lettere, da Google → Sicurezza → Password per le app'}"></label>
    <label class="f full"><span>I tuoi indirizzi autorizzati (uno per riga)</span><textarea name="allow" rows="3">${esc((c.allow||[]).join('\n'))}</textarea></label>
  </form>
  <div class="note-box" style="margin-top:12px"><b>Come scrivere l'oggetto</b><br><span class="mini">Diventa il titolo del ticket. Aggiungi <code>urgente</code> o <code>!!</code> per «critica», <code>!</code> per «alta», <code>oggi</code>, <code>domani</code> o <code>entro 15/12</code> per la scadenza, <code>#Lavoro</code> per la categoria. Il testo diventa la descrizione.</span></div>
  <p class="mini" id="mm-st" style="margin:12px 0 0">${c.last?`Ultimo controllo: ${esc(fmtTime(c.last))}.`:''}${c.err?` <span style="color:#ff2e93">Errore: ${esc(c.err)}</span>`:''}</p>
  <div class="mf"><button class="btn ghost" id="mm-test" type="button">Prova l'accesso</button><button class="btn ghost" id="mm-now" type="button">Controlla ora</button><span class="sp"></span><button class="btn pri" id="mm-ok" type="button">Salva</button></div>`,{wide:true});
  const read=()=>{const f=$('#mf');return{on:f.on.checked,host:f.host.value.trim(),port:+f.port.value||993,user:f.user.value.trim(),pass:f.pass.value,allow:f.allow.value.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)};};
  const st=t=>{const e=$('#mm-st');if(e)e.innerHTML=t;};
  $('#mm-test').onclick=async()=>{st('Provo ad accedere…');try{const r=await dlApi('POST','api/mail',{prova:true,...read()});st(`✓ Accesso riuscito: nella casella ci sono ${r.total} email.`);}catch(e){st(`<span style="color:#ff2e93">${esc(errMsg(e))}</span>`);}};
  $('#mm-ok').onclick=async()=>{try{await dlApi('POST','api/mail',read());closeModal();toast('Impostazioni salvate','ok');}catch(e){st(`<span style="color:#ff2e93">${esc(errMsg(e))}</span>`);}};
  $('#mm-now').onclick=async()=>{st('Controllo la casella…');try{await dlApi('POST','api/mail',read());const r=await dlApi('POST','api/mail',{ora:true});st(`✓ Controllate ${r.unread||0} email nuove. Ticket creati finora: ${r.made||0}.`);}catch(e){st(`<span style="color:#ff2e93">${esc(errMsg(e))}</span>`);}};
}
/* ---------- IA locale: impostazioni e scaricamento del modello ---------- */
async function iaModal(){let st={};try{st=await dlApi('GET','api/ia');}catch(e){toast(errMsg(e),'err');return;}
  const draw=()=>{const el=$('#ia-b');if(!el)return;const gb=(st.peso/1e9).toFixed(1).replace('.',',');
    el.innerHTML=!st.llama?`<p>Sul tablet manca ancora <b>llama.cpp</b>, il programma che fa funzionare l'IA. In Termux scrivi <code>capri aggiorna</code>: si installa da solo, poi torna qui.</p>`
      :st.scarico?`<p>Scarico il modello: <b>${st.scarico.pct}%</b> (${st.scarico.mb} MB di circa ${Math.round(st.peso/1048576)}). Puoi chiudere: continua sul tablet.</p><div class="dlj" style="background:none;border:0;padding:0;grid-template-columns:1fr"><div class="bar"><i style="width:${Math.max(2,st.scarico.pct)}%"></i></div></div>`
      :!st.modello?`<p>Un piccolo modello di intelligenza artificiale gira <b>sul tablet</b>: niente cloud, i tuoi testi non escono mai di casa. Serve a:</p><ul class="mini" style="margin:0 0 10px;padding-left:18px"><li>riassumere gli articoli di «Leggi dopo»;</li><li>dare un titolo chiaro e un riassunto ai ticket che arrivano dalle email;</li><li>scriverti ogni lunedì il riepilogo della settimana, nella pagina Oggi.</li></ul><p class="mini">Modello: ${esc(st.nome)}, licenza aperta, circa ${gb} GB da scaricare una volta sola (meglio con il Wi-Fi). Sul tablet è lento: un riassunto richiede da qualche secondo a un minuto.</p>${st.err?`<p style="color:#ff2e93">Ultimo tentativo: ${esc(st.err)}</p>`:''}`
      :`<p>✓ IA locale ${st.on?'<b>attiva</b>':'spenta'}${st.accesa?' · in funzione adesso':''}.</p>
        <label class="f row"><input type="checkbox" id="ia-on" ${st.on?'checked':''}><span>Attiva</span></label>
        <label class="f row"><input type="checkbox" id="ia-em" ${st.email?'checked':''}><span>Titolo e riassunto per i ticket dalle email lunghe</span></label>
        <label class="f row"><input type="checkbox" id="ia-wk" ${st.settimana?'checked':''}><span>Riepilogo della settimana ogni lunedì</span></label>`;
    const ft=$('#ia-f');if(ft)ft.innerHTML=!st.llama?'':st.scarico?'':!st.modello?`<span class="sp"></span><button class="btn pri" id="ia-dl" type="button">${ico('down')}Scarica e attiva (${gb} GB)</button>`
      :`<button class="btn ghost danger" id="ia-rm" type="button">Elimina il modello</button><span class="sp"></span><button class="btn pri" id="ia-ok" type="button">Salva</button>`;
    const dl=$('#ia-dl');if(dl)dl.onclick=async()=>{try{st=await dlApi('POST','api/ia',{scarica:true});st=await dlApi('GET','api/ia');draw();}catch(e){toast(errMsg(e),'err');}};
    const rm=$('#ia-rm');if(rm)rm.onclick=async()=>{if(!armed(rm,'Conferma'))return;await dlApi('POST','api/ia',{elimina:true});st=await dlApi('GET','api/ia');AI.ok=false;draw();};
    const ok=$('#ia-ok');if(ok)ok.onclick=async()=>{await dlApi('POST','api/ia',{on:$('#ia-on').checked,email:$('#ia-em').checked,settimana:$('#ia-wk').checked});AI.ok=$('#ia-on').checked;closeModal();toast('Impostazioni salvate','ok');};};
  openModal(`<div class="mh"><h2>✦ IA locale</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div id="ia-b"></div><div class="mf" id="ia-f"></div>`);
  draw();const iv=setInterval(async()=>{if(!$('#ia-b')){clearInterval(iv);return;}if(st.scarico){try{st=await dlApi('GET','api/ia');AI.ok=!!st.pronta;draw();}catch(e){}}},2000);
}
/* ---------- chiavi dei servizi aperti (restano sul tablet, mai mostrate) ---------- */
async function keysModal(){let k={};try{k=await dlApi('GET','api/chiavi');}catch(e){}
  openModal(`<div class="mh"><h2>Servizi aperti</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:-6px 0 12px">AcoustID, servizio gratuito e aperto, chiede una chiave personale (si crea in un minuto). Le chiavi restano sul tablet e non vengono mai mostrate di nuovo.</p>
  <form class="form" id="kf" autocomplete="off">
    <div class="f full"><span><b>AcoustID</b> ${k.acoustid?'✓ impostata':''} · riconosce i brani dal suono</span><input name="acoustid" placeholder="${k.acoustid?'•••••• (lascia vuoto per non cambiarla)':'Chiave dell\'applicazione'}"><small class="mini">Su acoustid.org accedi, poi «My applications» → «Register a new application» (nome: Capri) e copia la «API key».</small></div>
  </form>
  <div class="mf">${k.acoustid?'<button class="btn ghost danger" id="kf-del" type="button">Togli le chiavi</button>':''}<span class="sp"></span><button class="btn pri" id="kf-ok" type="button">Salva</button></div>`);
  $('#kf-ok').onclick=async()=>{const f=$('#kf');try{await dlApi('POST','api/chiavi',{acoustid:f.acoustid.value});closeModal();toast('Chiavi salvate sul tablet','ok');}catch(e){toast(errMsg(e),'err');}};
  const d=$('#kf-del');if(d)d.onclick=async()=>{if(!armed(d,'Conferma'))return;await dlApi('POST','api/chiavi',{acoustid:'-'});closeModal();toast('Chiavi tolte','ok');};
}
/* ---------- modalità focus (ex bacheca): solo il Pomodoro e i ticket da fare, nient'altro. Si apre dal menu ⋯, da Oggi o con #focus ---------- */
const BC={el:null,iv:0,wl:null,auto:()=>{try{return localStorage.getItem('capri-bc-auto')==='1';}catch(e){return false;}}};
async function bachecaOpen(){
  if(BC.el){bachecaDraw();return;}
  const el=document.createElement('div');el.className='bc fz';el.id='bacheca';BC.el=el;document.body.appendChild(el);document.body.classList.add('lock');
  BC.fs=false;try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement){await document.documentElement.requestFullscreen({navigationUI:'hide'});BC.fs=true;}}catch(e){}
  try{if('wakeLock' in navigator)BC.wl=await navigator.wakeLock.request('screen');}catch(e){}
  if(!BC.wl)wakeVideo(true);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-bc]');if(!b)return;const a=b.dataset.bc;
    if(a==='x')bachecaClose();
    else if(a==='done'){const t=S.tickets.find(x=>x.id===b.dataset.id);if(t){b.closest('.fz-tk').classList.add('gone');setTimeout(()=>toggleDone(t),260);}}
    else if(a==='open'){const t=S.tickets.find(x=>x.id===b.dataset.id);if(t)ticketModal(t);}
    else if(a==='auto'){try{localStorage.setItem('capri-bc-auto',BC.auto()?'0':'1');}catch(x){}bachecaDraw();toast(BC.auto()?'La modalità focus si aprirà da sola quando questo dispositivo è in carica':'Apertura automatica spenta','ok');}});
  BC.iv=setInterval(bachecaDraw,30000);bachecaDraw();
  try{history.replaceState(null,'',location.pathname+location.search+'#focus');}catch(e){}
}
function bachecaClose(){if(!BC.el)return;clearInterval(BC.iv);BC.el.remove();BC.el=null;BC.fs=false;document.body.classList.remove('lock');
  try{BC.wl&&BC.wl.release();}catch(e){}BC.wl=null;if(!wakeWanted())wakeVideo(false);try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}
  if(/^#(bacheca|focus)$/.test(location.hash))location.hash='#'+(S.view||'oggi');}
document.addEventListener('visibilitychange',async()=>{if(BC.el&&document.visibilityState==='visible'&&'wakeLock' in navigator){try{BC.wl=await navigator.wakeLock.request('screen');}catch(e){}}});
document.addEventListener('keydown',e=>{if(BC.el&&e.key==='Escape'&&!document.querySelector('.ov:not([hidden])'))bachecaClose();});
/* con lo schermo intero il primo Esc lo consuma il browser: se esci dallo schermo intero (non su Android in carica) chiudo anche la modalità focus */
document.addEventListener('fullscreenchange',()=>{if(BC.el&&BC.fs&&!document.fullscreenElement&&matchMedia('(pointer:fine)').matches)bachecaClose();});
/* i ticket della modalità focus: prima quelli «in corso», poi scaduti, critici, in scadenza, poi gli altri per scadenza */
function fzTickets(){const act=S.tickets.filter(x=>x.status!=='fatto'),dd=x=>x.due?daysTo(x.due):null;
  const score=x=>{const n=dd(x);return (x.status==='corso'?0:n!==null&&n<0?1:(x.urg||2)===4?2:n!==null&&n<=1?3:(x.urg||2)===3?4:n!==null&&n<=7?5:6);};
  return act.sort((a,b)=>score(a)-score(b)||(dd(a)??999)-(dd(b)??999)||(b.urg||2)-(a.urg||2)).slice(0,8);}
function bachecaDraw(){const el=BC.el;if(!el||!S.ready)return;
  const now=new Date(),hh=String(now.getHours()).padStart(2,'0'),mm=String(now.getMinutes()).padStart(2,'0');
  el.classList.toggle('night',now.getHours()>=23||now.getHours()<7);
  const act=S.tickets.filter(x=>x.status!=='fatto'),tk=fzTickets(),dd=x=>x.due?daysTo(x.due):null,on=pmActive(),st=pmGet();
  el.innerHTML=`<div class="fz-bar"><span class="fz-tag">// FOCUS</span><span class="fz-clock">${hh}<i>:</i>${mm}</span><span class="fz-date">${esc(DAYF.format(now))}</span><span class="sp"></span>${rotBtn('btn ghost sm fz-rot')}<button class="btn ghost sm" data-bc="x" type="button">Esci</button></div>
  <div class="fz-main${on?'':' idle'}">
    <section class="fz-pm">${on?pmHtml(true):`<div class="fz-start"><p class="cp-line" style="margin:0">nessun timer attivo</p><button class="btn pri fz-go" data-pm="go" type="button">${ico('timer')}Avvia un pomodoro · ${st.set.w} min</button><span class="mini">🍅 ${pmToday(st)} oggi</span></div>`}</section>
    <section class="fz-list"><h3><span>Da fare</span><span>${act.length} ${plural(act.length,'aperto','aperti')}</span></h3>
      ${tk.length?tk.map(x=>{const n=dd(x),u=URG[x.urg||2].c;return `<div class="fz-tk${n!==null&&n<0?' late':''}${x.status==='corso'?' now':''}" style="--u:${u}"><button class="fz-ck" data-bc="done" data-id="${esc(x.id)}" type="button" aria-label="Completa ${esc(x.title||'ticket')}"></button><button class="fz-t" data-bc="open" data-id="${esc(x.id)}" type="button"><b>${esc(x.title||'Ticket')}</b><em>${x.status==='corso'?'in corso · ':''}${n===null?(x.urg||2)===4?'critico':'senza scadenza':relDays(n)}${x.time&&n!==null&&n<=1?' · '+esc(x.time):''}</em></button></div>`;}).join(''):`<p class="bc-empty">Niente da fare. Goditi la calma ✨</p>`}
      ${act.length>tk.length?`<p class="mini" style="margin:10px 0 0">+ altri ${act.length-tk.length}</p>`:''}</section></div>
  <button class="fz-auto" data-bc="auto" type="button">${BC.auto()?'✓ Si apre da sola quando questo dispositivo è in carica':'Aprila da sola quando questo dispositivo è in carica'}</button>`;
}
/* apertura automatica quando il dispositivo è in carica (Chrome su Android) */
if(navigator.getBattery){navigator.getBattery().then(b=>{const chk=()=>{if(!BC.auto()||!S.ready)return;if(b.charging&&!BC.el&&!document.querySelector('dialog[open],.focus'))bachecaOpen();};
  b.addEventListener('chargingchange',chk);setInterval(chk,60000);setTimeout(chk,4000);}).catch(()=>{});}
/* ================= POMODORO (sezione Oggi + modalità focus) =================
   Stato condiviso in docs pomodoro/stato, così il timer è lo stesso su PC, iPhone e tablet.
   {ph:'w'|'s'|'l', run, end (ms, se in corso), left (s, se fermo), n (giri di lavoro fatti nel ciclo),
    set:{w,s,l,every,auto,sound}, log:{'AAAA-MM-GG':pomodori finiti}}
   pmAdvance è deterministico (usa solo end): il server (server/capri-server.mjs, pomodoroTick) fa lo stesso passaggio
   e manda la notifica push; se lo fanno entrambi scrivono gli stessi dati. Tenerli uguali. */
const PM_DEF={w:25,s:5,l:15,every:4,auto:false,sound:true};
const PM_PH={w:['Focus','var(--cpp)','#ff2e93'],s:['Pausa breve','var(--cpg)','#3dff9a'],l:['Pausa lunga','var(--cpb)','#43b3ff']};
const PM_C=2*Math.PI*54;
const romeDay=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
function pmGet(){const d=(CACHE.pomodoro&&CACHE.pomodoro.get('stato'))||{};const set={...PM_DEF,...(d.set||{})};
  const st={ph:PM_PH[d.ph]?d.ph:'w',run:!!d.run&&+d.end>0,end:+d.end||0,n:+d.n||0,set,log:d.log||{}};st.left=d.left!=null?+d.left:set[st.ph]*60;return st;}
const pmDur=st=>Math.max(1,+st.set[st.ph]||PM_DEF[st.ph])*60;
function pmAdvance(st){const s={...st,log:{...st.log}},endAt=s.end;
  if(s.ph==='w'){const k=romeDay(endAt);s.log[k]=(s.log[k]||0)+1;s.n++;if(s.n>=s.set.every){s.ph='l';s.n=0;}else s.ph='s';}else s.ph='w';
  const dur=pmDur(s);if(s.set.auto){s.run=true;s.end=endAt+dur*1000;}else{s.run=false;s.end=0;s.left=dur;}return s;}
function pmLeft(st){return st.run?Math.max(0,Math.ceil((st.end-Date.now())/1000)):st.left;}
function pmSave(st){const keep={};const cut=romeDay(Date.now()-60*864e5);for(const k in st.log)if(k>=cut)keep[k]=st.log[k];
  return put('pomodoro/stato',{ph:st.ph,run:st.run,end:st.run?st.end:0,left:st.run?null:st.left,n:st.n,set:st.set,log:keep,upd:Date.now()});}
const pmFmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const pmToday=st=>(st||pmGet()).log[romeDay(Date.now())]||0;
const pmActive=()=>{const st=pmGet();return st.run||st.left<pmDur(st)||st.ph!=='w';};
/* suono: tre bip sintetizzati (niente file); su iPhone l'audio si sblocca al primo tocco su Avvia */
let PMA=null;
function pmAudio(){try{if(!PMA){const C=window.AudioContext||window.webkitAudioContext;if(C)PMA=new C();}if(PMA&&PMA.state==='suspended')PMA.resume();}catch(e){}return PMA;}
function pmBeep(brk){const a=pmAudio();if(!a)return;const t0=a.currentTime+.05;const notes=brk?[660,880,1320]:[1320,880,660];
  notes.forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f;const t=t0+i*.22;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.2);});}
function pmFinished(prev,st){const toBrk=prev.ph==='w';
  if(st.set.sound)pmBeep(toBrk);try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}
  toast(toBrk?(st.ph==='l'?`🍅 Pomodoro finito! Ti meriti ${st.set.l} minuti di pausa lunga`:`🍅 Pomodoro finito: ${st.set.s} minuti di pausa`):'Pausa finita: si torna a lavorare','ok');
  document.querySelectorAll('.pm').forEach(el=>{el.classList.remove('pm-glitch');void el.offsetWidth;el.classList.add('pm-glitch');});
  /* fuori dal tablet (GitHub Pages) la notifica la manda il sito; in locale la manda il server a tutti i dispositivi */
  if(!LOCAL&&document.hidden){try{if('Notification' in window&&Notification.permission==='granted'&&SWR)SWR.showNotification('Capri · Pomodoro',{body:toBrk?'Pomodoro finito: pausa!':'Pausa finita: si riparte',tag:'capri-pomodoro',icon:'icon-192.png',badge:'badge-96.png'});}catch(e){}}}
let PM_SEEN=null;
function pmTick(){let st=pmGet();
  if(st.run&&st.end<=Date.now()&&SB&&UID&&!(LOCAL&&document.hidden)){let i=0;while(st.run&&st.end<=Date.now()&&i++<50)st=pmAdvance(st);pmSave(st);}
  const sv=PM_SEEN;if(sv&&sv.run&&sv.end<=Date.now()+2000&&(st.ph!==sv.ph||st.end!==sv.end)&&Date.now()-sv.end<90000)pmFinished(sv,st);
  PM_SEEN={ph:st.ph,run:st.run,end:st.end};
  const left=pmLeft(st),dur=pmDur(st),p=Math.min(1,Math.max(0,1-left/dur)),[lab]=PM_PH[st.ph];
  document.querySelectorAll('[data-pm-clock]').forEach(e=>{const t=pmFmt(left);if(e.textContent!==t)e.textContent=t;});
  document.querySelectorAll('[data-pm-ring]').forEach(e=>e.style.strokeDashoffset=(PM_C*p).toFixed(2));
  document.querySelectorAll('.pm').forEach(e=>{e.classList.toggle('run',st.run);e.dataset.ph=st.ph;});
  const base=document.title.replace(/^[▶⏸] \d\d:\d\d [^·]*· /,'');
  const want=st.run?`▶ ${pmFmt(left)} ${lab} · ${base}`:base;if(document.title!==want)document.title=want;}
setInterval(pmTick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pmTick();});
function pmAct(a){let st=pmGet();pmAudio();
  if(a==='go'){if(st.run){st.left=pmLeft(st);st.run=false;st.end=0;}else{st.run=true;st.end=Date.now()+st.left*1000;}}
  else if(a==='reset'){st.run=false;st.end=0;st.left=pmDur(st);}
  else if(a==='skip'){if(st.ph==='w'){st.n++;if(st.n>=st.set.every){st.ph='l';st.n=0;}else st.ph='s';}else st.ph='w';st.run=false;st.end=0;st.left=pmDur(st);}
  else if(a==='zero'){st={...st,ph:'w',n:0,run:false,end:0};st.left=pmDur(st);}
  else if(a==='set'){pmSettings();return;}
  else if(a==='focus'){bachecaOpen();return;}
  PM_SEEN={ph:st.ph,run:st.run,end:st.end};pmSave(st).then(pmTick);pmTick();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b)return;e.preventDefault();e.stopPropagation();pmAct(b.dataset.pm);},true);
function pmHtml(big){const st=pmGet(),left=pmLeft(st),dur=pmDur(st),p=Math.min(1,Math.max(0,1-left/dur)),[lab]=PM_PH[st.ph],today=pmToday(st);
  const dots=Array.from({length:st.set.every},(_,i)=>`<i class="${i<st.n?'y':''}${i===st.n&&st.ph==='w'?' cur':''}"></i>`).join('');
  return `<div class="pm${big?' pm-big':''}${st.run?' run':''}" data-ph="${st.ph}">
    <div class="pm-dial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="pm-tr" cx="60" cy="60" r="54"/><circle class="pm-tk" cx="60" cy="60" r="59.5"/><circle class="pm-rg" data-pm-ring cx="60" cy="60" r="54" stroke-dasharray="${PM_C.toFixed(2)}" style="stroke-dashoffset:${(PM_C*p).toFixed(2)}"/></svg>
      <div class="pm-mid"><span class="pm-ph">${esc(lab)}</span><span class="pm-clock" data-pm-clock role="timer" aria-live="off">${pmFmt(left)}</span><span class="pm-dots" aria-label="${st.n} su ${st.set.every} prima della pausa lunga">${dots}</span></div></div>
    <div class="pm-ctl">
      <button class="pm-b pm-go" data-pm="go" type="button" aria-label="${st.run?'Pausa':'Avvia'}">${ico(st.run?'mpause':'mplay')}<span>${st.run?'Pausa':left<dur?'Riprendi':'Avvia'}</span></button>
      <button class="pm-b" data-pm="reset" type="button" title="Ricomincia questa fase" aria-label="Ricomincia">${ico('refresh')}</button>
      <button class="pm-b" data-pm="skip" type="button" title="${st.ph==='w'?'Passa alla pausa':'Salta la pausa'}" aria-label="Salta">${ico('mnext')}</button>
      ${big?'':`<button class="pm-b" data-pm="set" type="button" title="Impostazioni" aria-label="Impostazioni">${ico('gear')}</button>`}
    </div>
    <p class="pm-foot"><span>🍅 <b>${today}</b> ${plural(today,'pomodoro','pomodori')} oggi</span>${big?'':`<button class="pm-fo" data-pm="focus" type="button">Modalità focus →</button>`}</p></div>`;}
function pmCard(card){const sh=oShut().has('pomodoro');return `<div class="card pm-card${sh?' shut':''}" style="--c:var(--cpp)" data-ok="pomodoro"><h2>${ico('timer')}Pomodoro<span class="pm-cfg">${pmGet().set.w}/${pmGet().set.s}</span><button class="o-fold" type="button" aria-label="Chiudi o apri la scheda" aria-expanded="${!sh}"></button></h2>${pmHtml(false)}</div>`;}
function pmSettings(){const st=pmGet(),s=st.set;
  const num=(k,lab,min,max)=>`<label class="f"><span>${lab}</span><input type="number" inputmode="numeric" name="${k}" min="${min}" max="${max}" value="${s[k]}" required></label>`;
  openModal(`<div class="mh"><h2>${ico('timer')} Pomodoro</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <form class="form" id="pmf">${num('w','Focus (minuti)',1,180)}${num('s','Pausa breve (minuti)',1,60)}${num('l','Pausa lunga (minuti)',1,90)}${num('every','Pausa lunga ogni … pomodori',2,12)}
      <label class="f row full"><input type="checkbox" name="auto" ${s.auto?'checked':''}><span>Fai partire da sola la fase successiva</span></label>
      <label class="f row full"><input type="checkbox" name="sound" ${s.sound?'checked':''}><span>Suono a fine fase</span></label></form>
    <p class="mini">${LOCAL?'A fine fase arriva anche una notifica sui dispositivi con le notifiche attive.':''} Il timer è lo stesso su tutti i dispositivi: lo avvii dal PC e lo vedi sull'iPhone.</p>
    <div class="mf"><button class="btn ghost" id="pm-zero" type="button">Azzera il ciclo</button><button class="btn ghost" id="pm-test" type="button">Prova il suono</button><span class="sp"></span><button class="btn pri" id="pm-ok" type="button">Salva</button></div>`);
  $('#pm-test').onclick=()=>pmBeep(true);
  $('#pm-zero').onclick=()=>{closeModal();pmAct('zero');toast('Ciclo azzerato','ok');};
  $('#pm-ok').onclick=()=>{const f=new FormData($('#pmf'));const n=(k,a,b)=>Math.min(b,Math.max(a,Math.round(+f.get(k)||PM_DEF[k])));
    const set={w:n('w',1,180),s:n('s',1,60),l:n('l',1,90),every:n('every',2,12),auto:!!f.get('auto'),sound:!!f.get('sound')};
    let cur=pmGet();const fresh=!cur.run&&cur.left===pmDur(cur);cur={...cur,set};if(fresh)cur.left=pmDur(cur);if(cur.n>=set.every)cur.n=0;
    closeModal();PM_SEEN={ph:cur.ph,run:cur.run,end:cur.end};pmSave(cur).then(pmTick);toast('Pomodoro aggiornato','ok');};}
SUBS.pomodoro=()=>{if(S.view==='oggi')renderOggi();if(BC.el)bachecaDraw();pmTick();};

/* ================= LIBRI: biblioteca e lettore (EPUB, TXT; i PDF si aprono col lettore del dispositivo) =================
   I file stanno sul tablet (cartella Libri, vedi server/libri.mjs). Avanzamento in coll `libri/<id>` {cap, pct, tot, at, t, a},
   così riprendi dallo stesso punto su ogni dispositivo. Impostazioni di lettura per dispositivo (localStorage `capri-rd`).
   Doppio schermo (AYN Thor): sopra il libro, sotto la finestra `#sotto` (telecomando, indice, libreria, focus). Vedi DUO. */
const LB={list:null,dir:'',busy:false,q:'',err:''};
const RDSET_DEF={fs:20,lh:1.6,font:'serif',th:'nero',mg:1,two:true};
const rdSet=()=>{try{return {...RDSET_DEF,...JSON.parse(localStorage.getItem('capri-rd')||'{}')};}catch(e){return {...RDSET_DEF};}};
const rdSetSave=s=>{try{localStorage.setItem('capri-rd',JSON.stringify(s));}catch(e){}};
const lbProg=id=>(CACHE.libri&&CACHE.libri.get(id))||null;
async function lbLoad(force){if(!LOCAL||LB.busy)return;LB.busy=true;if(S.view==='libri')renderLibri();
  try{const j=await dlApi('GET','api/libri'+(force?'?rileggi=1':''));LB.list=j.libri||[];LB.dir=j.dir||'';LB.err='';}catch(e){LB.err=errMsg(e);}
  LB.busy=false;if(S.view==='libri')renderLibri();if(DUO.el)duoDraw();}
const lbCover=(b,cls='')=>b.cover?`<img class="lb-cv ${cls}" src="api/libri/${b.id}/copertina" alt="" loading="lazy">`:`<div class="lb-cv lb-gen ${cls}" style="--h:${[...b.id].reduce((a,c)=>a+c.charCodeAt(0),0)%360}"><b>${esc(b.title.slice(0,60))}</b><small>${esc(b.author||'')}</small><i>${esc(b.ext.toUpperCase())}</i></div>`;
function renderLibri(){
  const box=$('#lb-main');if(!box)return;
  if(!LOCAL){$('#lb-sum').textContent='I libri vivono sul tablet: apri Capri dal tablet o tramite Tailscale.';box.innerHTML='<div class="empty"><h3>Libri disponibili solo con Capri sul tablet</h3></div>';return;}
  if(!LB.list&&!LB.err){$('#lb-sum').innerHTML='Cerco i libri sul tablet…';box.innerHTML='<div class="lb-skel">'+'<i></i>'.repeat(6)+'</div>';lbLoad(false);return;}
  const L=LB.list||[],q=LB.q.trim().toLowerCase(),F=q?L.filter(b=>(b.title+' '+b.author).toLowerCase().includes(q)):L;
  const reading=L.map(b=>({b,p:lbProg(b.id)})).filter(x=>x.p&&!x.p.fin&&x.p.at).sort((a,b)=>b.p.at-a.p.at).slice(0,4);
  $('#lb-sum').innerHTML=LB.err?`<span style="color:var(--u4)">${esc(LB.err)}</span>`:L.length?`<b>${L.length}</b> ${plural(L.length,'libro','libri')} nella cartella <b>${esc(LB.dir)}</b>${reading.length?` · ne stai leggendo <b>${reading.length}</b>`:''}.`:`La cartella <b>${esc(LB.dir||'Libri')}</b> è vuota: aggiungi i tuoi EPUB, PDF o TXT.`;
  const pc=p=>p?Math.round((p.tot||0)*100):0;
  const gpKeep=(()=>{const f=box.querySelector('.gp-f');return f?[f.dataset.lb,f.classList.contains('lb-ct')]:null;})();
  box.innerHTML=`${reading.length?`<h2 class="lb-h">Continua a leggere</h2><div class="lb-cont">${reading.map(({b,p})=>`<button class="lb-ct" data-lb="${b.id}" type="button">${lbCover(b)}<div><b>${esc(b.title)}</b><small>${esc(b.author||'')}</small><span class="lb-bar"><i style="width:${pc(p)}%"></i></span><em>${pc(p)}% · ${relTime(p.at)}</em></div></button>`).join('')}</div>`:''}
    ${L.length?`<div class="lb-tools"><input id="lb-q" type="search" placeholder="Cerca titolo o autore" value="${esc(LB.q)}" aria-label="Cerca libri"><span class="mini">${F.length} ${plural(F.length,'libro','libri')}</span></div>
    <div class="lb-grid">${F.map(b=>{const p=lbProg(b.id),v=pc(p);return `<button class="lb-b" data-lb="${b.id}" type="button" title="${esc(b.title)}">${lbCover(b)}${p&&p.fin?'<span class="lb-ok">✓ letto</span>':v?`<span class="lb-bar abs"><i style="width:${v}%"></i></span>`:''}<b>${esc(b.title)}</b><small>${esc(b.author||b.ext.toUpperCase())}</small></button>`;}).join('')}</div>`
    :LB.err?`<div class="empty lb-empty"><h3>Non riesco a leggere la cartella dei libri</h3><p><button class="btn" id="lb-retry" type="button">Riprova</button></p></div>`:`<div class="empty lb-empty"><h3>Nessun libro, per ora</h3><p>Copia i libri nella cartella <b>${esc(LB.dir||'Libri')}</b> del tablet, oppure tocca «Aggiungi libri» e scegli i file da questo dispositivo.</p><p class="mini">Formati: EPUB (il migliore), TXT e PDF.</p></div>`}`;
  if(gpKeep){const f=box.querySelector(`${gpKeep[1]?'.lb-ct':'.lb-b'}[data-lb="${gpKeep[0]}"]`);if(f)f.classList.add('gp-f');}
  const rt=$('#lb-retry');if(rt)rt.onclick=()=>{LB.err='';LB.list=null;lbLoad(true);};
  const qi=$('#lb-q');if(qi)qi.oninput=()=>{LB.q=qi.value;const pos=qi.selectionStart;renderLibri();const n=$('#lb-q');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(e){}}};
}
$('#v-libri').addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(b){rdOpen(b.dataset.lb);return;}});
$('#lb-add').onclick=()=>$('#lb-file').click();
$('#lb-scan').onclick=()=>{LB.list=null;lbLoad(true);};
$('#lb-duo').onclick=()=>duoSetup();
$('#lb-file').onchange=async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;let ok=0;
  for(const [i,f] of files.entries()){toast(`Carico «${f.name}» (${i+1}/${files.length})…`,'ok');
    try{const r=await fetch('api/libri/carica?nome='+encodeURIComponent(f.name),{method:'POST',headers:{'X-Capri':'1'},body:f});if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.message||r.statusText);}ok++;}
    catch(x){toast(`«${f.name}»: ${errMsg(x)}`,'err');}}
  if(ok)toast(`${ok} ${plural(ok,'libro aggiunto','libri aggiunti')} alla cartella del tablet`,'ok');LB.list=null;lbLoad(true);};
SUBS.libri=()=>{if(S.view==='libri'&&LB.list)renderLibri();if(DUO.el&&DUO.tab==='libri')duoDraw();};


/* ---------- lettore ---------- */
const RD={el:null,id:null,book:null,idx:null,cap:0,page:0,pages:1,html:'',ui:false,saveT:0,lastPad:0,keyT:0,frag:'',busy:false};
async function rdOpen(id,at){
  const b=(LB.list||[]).find(x=>x.id===id);
  if(RD.el)rdClose(true);
  if(!LB.list&&LOCAL)await lbLoad(false);
  const bb=(LB.list||[]).find(x=>x.id===id)||b;let idx;RD.pdf=null;
  try{if(bb&&bb.ext==='pdf')idx=await pdfIndex(id,bb);else idx=await dlApi('GET','api/libri/'+id+'/indice');}catch(e){toast('Libro non apribile: '+errMsg(e),'err');return;}
  if(!idx.n){toast('Questo libro non ha pagine leggibili','err');return;}
  RD.cap=-1;RD.html='';RD.page=0;RD.pages=1;RD.id=id;RD.book=(LB.list||[]).find(x=>x.id===id)||b||{id,title:idx.title,author:idx.author,ext:idx.kind};RD.idx=idx;RD.ui=false;
  const el=document.createElement('div');el.className='bk';el.id='bk';RD.el=el;document.body.append(el);document.body.classList.add('lock');
  el.innerHTML=`<div class="bk-top"><button class="bk-i" data-rd="x" type="button" aria-label="Chiudi il libro">←</button><div class="bk-tt"><b>${esc(idx.title||RD.book.title)}</b><small id="bk-ch"></small></div>
      ${rotBtn('bk-i bk-rot')}<button class="bk-i" data-rd="toc" type="button" aria-label="Indice">☰</button><button class="bk-i" data-rd="aa" type="button" aria-label="Aspetto">Aa</button></div>
    <div class="bk-in" id="bk-in"><div class="bk-flow" id="bk-flow"></div></div>
    <div class="bk-bot"><input type="range" id="bk-sl" min="0" max="${idx.n-1}" step="1" value="0" aria-label="Capitolo"><span id="bk-pc"></span></div>
    <div class="bk-run" id="bk-run"></div><div class="bk-pg" id="bk-pg"></div><div class="bk-load" id="bk-load"><i></i></div>`;
  rdApplySet();
  try{history.pushState({rd:1},'');}catch(e){}
  try{if('wakeLock' in navigator)RD.wl=await navigator.wakeLock.request('screen');}catch(e){}
  const p=at||lbProg(id)||{};await rdGo(Math.min(idx.n-1,p.cap||0),{pct:p.pct||0});
  rdWire();gpStart();duoSend({t:'state',s:rdState(true)});
  try{if(!localStorage.getItem('capri-bk-hint')){localStorage.setItem('capri-bk-hint','1');toast('Tocca a destra o a sinistra per girare pagina, al centro per il menu','ok');}}catch(e){}
}
function rdClose(silent){if(!RD.el)return;if(NATIVE&&S.newVer)setTimeout(()=>location.reload(),300);rdSaveNow();try{RD.pdf&&RD.pdf.destroy();}catch(e){}RD.pdf=null;RD.el.remove();RD.el=null;document.body.classList.remove('lock');try{RD.wl&&RD.wl.release();}catch(e){}RD.wl=null;
  if(!silent&&history.state&&history.state.rd){try{CMBACK=true;history.back();}catch(e){}}
  duoSend({t:'state',s:null});if(S.view==='libri')renderLibri();gpCheck();}
addEventListener('popstate',()=>{if(RD.el&&!(history.state&&history.state.rd)&&OV.hidden)rdClose(true);});
function rdApplySet(){if(!RD.el)return;const s=rdSet();const el=RD.el;el.dataset.th=s.th;
  el.style.setProperty('--rfs',s.fs+'px');el.style.setProperty('--rlh',s.lh);el.style.setProperty('--rff',s.font==='sans'?'Helvetica Neue,Helvetica,Arial,sans-serif':s.font==='mono'?'ui-monospace,Menlo,monospace':'Iowan Old Style,Palatino Linotype,Palatino,Georgia,Book Antiqua,serif');
  el.style.setProperty('--rmg',['3%','6%','10%'][s.mg]||'6%');el.classList.toggle('duo-on',duoPeer());}
/* carica il capitolo n e si posiziona: {pct} frazione del capitolo, {last} ultima pagina, {frag} ancora */
async function rdGo(n,o={}){if(!RD.el||RD.busy)return;RD.busy=true;const load=$('#bk-load');if(load)load.classList.add('on');
  try{if(RD.pdf){await pdfShow(n);return;}
    if(n!==RD.cap||!RD.html){const c=await dlApi('GET','api/libri/'+RD.id+'/cap/'+n);RD.cap=c.n;RD.html=c.kind==='txt'?txtHtml(c.text):epubClean(c.html,c.href);}
    const flow=$('#bk-flow');flow.innerHTML=RD.html;flow.scrollTop=0;
    await rdLayout();
    let pg=0;if(o.last)pg=RD.pages-1;else if(o.frag){pg=rdFragPage(o.frag);}else if(o.pct)pg=Math.min(RD.pages-1,Math.floor(o.pct*RD.pages+1e-6));
    rdShow(pg,true);
    flow.querySelectorAll('img').forEach(im=>{if(!im.complete)im.addEventListener('load',()=>rdRelayout(),{once:true});});
  }catch(e){toast('Capitolo non caricato: '+errMsg(e),'err');}
  finally{RD.busy=false;if(load)load.classList.remove('on');}}
function rdFragPage(f){const t=document.getElementById('rdx-'+f);if(!t)return 0;const fl=$('#bk-flow'),st=RD.step||1;const x=t.getBoundingClientRect().left-fl.getBoundingClientRect().left;return Math.max(0,Math.min(RD.pages-1,Math.floor((x+4)/st)));}
async function rdLayout(){const inn=$('#bk-in'),fl=$('#bk-flow');if(!inn||!fl)return;const s=rdSet();
  const W=inn.clientWidth,H=inn.clientHeight,two=s.two&&(W>=820&&W>H*1.15||W>=600&&W>H*1.45),G=two?Math.round(W*.06):Math.round(Math.max(24,W*.08));
  fl.style.width=W+'px';fl.style.height=H+'px';fl.style.textAlign=(two?(W-G)/2:W)<430?'left':'justify';fl.lang=(RD.idx&&RD.idx.lang)||'it';fl.style.columnWidth=two?((W-G)/2)+'px':W+'px';fl.style.columnCount=two?2:1;fl.style.columnGap=G+'px';
  RD.el.style.setProperty('--rdh',(H-4)+'px');RD.step=W+G;fl.style.transform='translateX(0)';
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  RD.pages=Math.max(1,Math.round((fl.scrollWidth+G)/RD.step));}
let RDRL=0;function rdRelayout(){clearTimeout(RDRL);RDRL=setTimeout(async()=>{if(!RD.el)return;if(RD.pdf){RD.busy=false;rdGo(RD.cap);return;}const pct=RD.pages>1?RD.page/RD.pages:0;await rdLayout();rdShow(Math.min(RD.pages-1,Math.floor(pct*RD.pages+1e-6)),true);},120);}
addEventListener('resize',()=>{if(RD.el)rdRelayout();});
function rdShow(pg,instant){const fl=$('#bk-flow');if(!fl)return;RD.page=Math.max(0,Math.min(RD.pages-1,pg));
  fl.style.transition=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'none':'transform .28s cubic-bezier(.2,.7,.2,1)';
  fl.style.transform=`translateX(${-RD.page*RD.step}px)`;
  const n=RD.idx.n,tot=(RD.cap+(RD.pages>1?RD.page/(RD.pages-1):1)*.999)/n;RD.tot=Math.min(1,tot);
  const chT=rdChapTitle();$('#bk-ch').textContent=chT;$('#bk-run').textContent=chT;$('#bk-sl').value=RD.cap;
  $('#bk-pc').textContent=`${Math.round(RD.tot*100)}%`;
  $('#bk-pg').textContent=`${RD.page+1}/${RD.pages}${n>1?` · cap. ${RD.cap+1}/${n}`:''}`;
  rdSaveSoon();duoSend({t:'pos',s:rdState(false)});}
function rdChapTitle(){const t=(RD.idx.toc||[]).filter(x=>x.i<=RD.cap);return t.length?t[t.length-1].t:RD.pdf?`Pagina ${RD.cap+1}`:`Capitolo ${RD.cap+1}`;}
function rdState(full){if(!RD.el)return null;const b=RD.book||{};const s={pdf:!!RD.pdf,id:RD.id,title:RD.idx.title||b.title,author:RD.idx.author||b.author||'',cover:!!b.cover,cap:RD.cap,n:RD.idx.n,page:RD.page,pages:RD.pages,tot:RD.tot||0,ch:rdChapTitle(),set:rdSet()};if(full)s.toc=(RD.idx.toc||[]).slice(0,600);return s;}
async function rdNext(){if(RD.busy)return;if(RD.pdf){const st=pdfSpread()?2:1;if(RD.cap+st<=RD.idx.n-1)await rdGo(RD.cap+st);else{toast('Fine del libro 📖','ok');rdSaveNow(true);}return;}if(RD.page<RD.pages-1)rdShow(RD.page+1);else if(RD.cap<RD.idx.n-1)await rdGo(RD.cap+1,{});else{toast('Fine del libro 📖','ok');rdSaveNow(true);}}
async function rdPrev(){if(RD.busy)return;if(RD.pdf){if(RD.cap>0)await rdGo(Math.max(0,RD.cap-(pdfSpread()?2:1)));return;}if(RD.page>0)rdShow(RD.page-1);else if(RD.cap>0)await rdGo(RD.cap-1,{last:true});}
function rdSaveSoon(){clearTimeout(RD.saveT);RD.saveT=setTimeout(()=>rdSaveNow(),900);}
function rdSaveNow(fin){clearTimeout(RD.saveT);if(!RD.id||!RD.idx)return;const b=RD.book||{},old=lbProg(RD.id)||{};
  const d={cap:RD.cap,pct:RD.pages>1?RD.page/RD.pages:0,tot:fin?1:RD.tot||0,at:Date.now(),t:RD.idx.title||b.title||'',a:RD.idx.author||b.author||'',fin:fin?true:(RD.tot>=.995?old.fin||false:false)};
  if(old.cap===d.cap&&Math.abs((old.pct||0)-d.pct)<1e-6&&!fin&&Date.now()-(old.at||0)<60000)return;put('libri/'+RD.id,d);}
const RDACT={next:rdNext,prev:rdPrev,chNext:()=>{if(RD.cap<RD.idx.n-1)rdGo(RD.cap+1,{});},chPrev:()=>rdGo(Math.max(0,RD.page>0?RD.cap:RD.cap-1),{}),
  ui:()=>rdUi(),back:()=>{if(!OV.hidden)closeModal();else if(RD.ui)rdUi(false);else rdClose();},toc:()=>{if(OV.hidden)rdToc();else closeModal();},aa:()=>{if(OV.hidden)rdAa();else closeModal();},
  fsUp:()=>rdFs(1),fsDown:()=>rdFs(-1),theme:()=>{const s=rdSet();s.th={nero:'seppia',seppia:'carta',carta:'nero'}[s.th]||'nero';rdSetSave(s);rdApplySet();duoSend({t:'pos',s:rdState(false)});}};
function rdFs(d){if(RD.pdf){RD.pz=Math.max(1,Math.min(3,(RD.pz||1)+(d>0?.25:-.25)));rdGo(RD.cap);return;}const s=rdSet();s.fs=Math.max(13,Math.min(36,s.fs+d));rdSetSave(s);rdApplySet();rdRelayout();duoSend({t:'pos',s:rdState(false)});}
function rdUi(on){RD.ui=on===undefined?!RD.ui:on;RD.el.classList.toggle('ui',RD.ui);}
function rdWire(){const el=RD.el,inn=$('#bk-in');
  el.addEventListener('click',e=>{const b=e.target.closest('[data-rd]');if(b){const a=b.dataset.rd;if(a==='x')rdClose();else if(a==='toc')rdToc();else if(a==='aa')rdAa();return;}
    const go=e.target.closest('[data-go]');if(go){e.preventDefault();rdGo(+go.dataset.go,{frag:go.dataset.f||''});return;}
    if(e.target.closest('a[href^="http"]'))return;
    if(!inn.contains(e.target))return;const r=inn.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
    if(x<.3)rdPrev();else if(x>.7)rdNext();else rdUi();});
  $('#bk-sl').addEventListener('change',e=>rdGo(+e.target.value,{}));
  let sx=0,sy=0,st=0;inn.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;st=Date.now();},{passive:true});
  inn.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3&&Date.now()-st<700){e.preventDefault();dx<0?rdNext():rdPrev();}},{passive:false});
  let wt=0;el.addEventListener('wheel',e=>{if(!OV.hidden)return;e.preventDefault();if(Date.now()-wt<350)return;wt=Date.now();(e.deltaY||e.deltaX)>0?rdNext():rdPrev();},{passive:false});}
/* tastiera (e D-pad del Thor quando arriva come frecce): se arriva anche dal Gamepad API vince quello, niente pagine doppie */
addEventListener('keydown',e=>{const on=RD.el||DUO.el||(S.view==='libri'&&!BC.el&&gpLibActive());if(!on||!OV.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
  const btn={ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15,Enter:0,Escape:1}[e.key];
  const map={PageDown:'next',' ':'next',PageUp:'prev','+':'fsUp','=':'fsUp','-':'fsDown',t:'toc',i:'toc',m:'ui'};
  const a=btn==null?map[e.key]:null;
  if(btn==null&&!a){if((RD.el||DUO.el)&&e.key.length===1)e.stopImmediatePropagation();return;}
  if(!RD.el&&!DUO.el&&btn==null)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(Date.now()-RD.lastPad<350)return;clearTimeout(RD.keyT);RD.keyT=setTimeout(()=>{if(Date.now()-RD.lastPad<350)return;btn!=null?padBtn(btn):padAct(a);},/^Arrow/.test(e.key)?70:0);},true);
function padAct(a){if(DUO.el&&!RD.el){duoCmd(a);return;}const f=RDACT[a];if(f&&RD.el)f();}
/* un tasto del joystick (indici del gamepad standard) a seconda di cosa c'è sullo schermo:
   lettore → GP_MAP; schermo di sotto → comandi o, nelle liste, spostamento con la croce e A per scegliere; Libri → griglia dei libri */
const DIRS={12:'up',13:'down',14:'left',15:'right'};
function padBtn(i){
  if(RD.el){const a=GP_MAP[i];if(a)padAct(a);return;}
  if(DUO.el){const list=DUO.tab==='libri'||DUO.tab==='indice'||DUO.tab==='aspetto'||DUO.tab==='focus';
    if(i===9||i===5&&list){duoTab(1);return;}if(i===8||i===4&&list){duoTab(-1);return;}
    if(list){if(DIRS[i]){gpMove(DUO.el.querySelector('.du-body'),DIRS[i]);return;}if(i===0){gpPick(DUO.el.querySelector('.du-body'));return;}if(i===1){DUO.tab='leggi';duoDraw();return;}return;}
    const a=GP_MAP[i];if(a)padAct(a);return;}
  if(S.view==='libri'){const box=$('#lb-main');if(DIRS[i])gpMove(box,DIRS[i]);else if(i===0)gpPick(box);else if(i===1){const f=box.querySelector('.gp-f');if(f){f.classList.remove('gp-f');f.blur();}}}}
function duoTab(d){const T=['leggi','libri','indice','focus'];let k=T.indexOf(DUO.tab);if(k<0)k=0;DUO.tab=T[(k+d+T.length)%T.length];duoDraw();}
/* navigazione «spaziale» con la croce: va all'elemento più vicino nella direzione scelta */
function gpItems(box){return box?[...box.querySelectorAll('button,[data-lb]')].filter(x=>x.offsetParent&&!x.disabled):[];}
function gpMove(box,dir){const L=gpItems(box);if(!L.length)return;let cur=box.querySelector('.gp-f');
  if(!cur||!L.includes(cur)){cur=box.querySelector('.on')||L[0];if(cur&&L.includes(cur)){gpSet(box,cur);return;}}
  const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bd=1e9;
  for(const x of L){if(x===cur)continue;const q=x.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy;
    const ok=dir==='up'?dy<-4:dir==='down'?dy>4:dir==='left'?dx<-4:dx>4;if(!ok)continue;
    const main=dir==='up'||dir==='down'?Math.abs(dy):Math.abs(dx),side=dir==='up'||dir==='down'?Math.abs(dx):Math.abs(dy);const d=main+side*2.2;if(d<bd){bd=d;best=x;}}
  if(best)gpSet(box,best);}
function gpSet(box,x){box.querySelectorAll('.gp-f').forEach(e=>e.classList.remove('gp-f'));x.classList.add('gp-f');try{x.focus({preventScroll:true});}catch(e){}x.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});}
function gpPick(box){const f=box&&box.querySelector('.gp-f');if(f)f.click();else{const L=gpItems(box);if(L[0])gpSet(box,L[0]);}}
const gpLibActive=()=>!!(navigator.getGamepads&&[...navigator.getGamepads()].some(Boolean))||!!document.querySelector('#lb-main .gp-f');
function rdToc(){const toc=RD.idx.toc||[];const cur=(()=>{let k=-1;toc.forEach((x,i)=>{if(x.i<=RD.cap)k=i;});return k;})();
  openModal(`<div class="mh"><h2>Indice</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="bk-toc">${toc.length?toc.map((x,k)=>`<button class="rowi${k===cur?' on':''}" data-ti="${k}" type="button" style="padding-left:${12+Math.min(4,x.d)*16}px"><span class="t">${esc(x.t)}</span></button>`).join(''):Array.from({length:RD.idx.n},(_,i)=>`<button class="rowi${i===RD.cap?' on':''}" data-ci="${i}" type="button"><span class="t">Parte ${i+1}</span></button>`).join('')}</div>`);
  const box=DLG.querySelector('.bk-toc');const on=box.querySelector('.on');if(on)setTimeout(()=>on.scrollIntoView({block:'center'}),40);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-ti],[data-ci]');if(!b)return;closeModal();if(b.dataset.ti){const x=toc[+b.dataset.ti];rdGo(x.i,{frag:x.f});}else rdGo(+b.dataset.ci,{});});}
function rdAa(){const s=rdSet();const seg=(k,opts)=>`<div class="seg bk-seg" data-k="${k}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${String(s[k])===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
  openModal(`<div class="mh"><h2>Aspetto</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="form"><label class="f full"><span>Grandezza del testo · <b id="aa-fs">${s.fs}</b></span><input type="range" min="13" max="36" value="${s.fs}" id="aa-r"></label>
      <div class="f full"><span>Carattere</span>${seg('font',[['serif','Libro'],['sans','Helvetica'],['mono','Mono']])}</div>
      <div class="f full"><span>Tema</span>${seg('th',[['nero','Nero OLED'],['seppia','Seppia'],['carta','Carta']])}</div>
      <div class="f full"><span>Interlinea</span>${seg('lh',[['1.4','Stretta'],['1.6','Normale'],['1.85','Ampia']])}</div>
      <div class="f full"><span>Margini</span>${seg('mg',[['0','Piccoli'],['1','Medi'],['2','Grandi']])}</div>
      <label class="f row full"><input type="checkbox" id="aa-two" ${s.two?'checked':''}><span>Due pagine affiancate sugli schermi larghi</span></label></div>
    <p class="mini">Comandi: tocca a destra/sinistra o scorri · frecce e D-pad · <b>A</b>/<b>R1</b> avanti, <b>L1</b> indietro · <b>L2</b>/<b>R2</b> capitolo · <b>X</b> indice · <b>Y</b> aspetto · <b>B</b> esci · levetta destra su/giù: testo più grande o piccolo · <b>Select</b> tema.</p>`);
  const upd=fn=>{const n=rdSet();fn(n);rdSetSave(n);rdApplySet();rdRelayout();duoSend({t:'pos',s:rdState(false)});};
  $('#aa-r').oninput=e=>{$('#aa-fs').textContent=e.target.value;upd(n=>n.fs=+e.target.value);};
  $('#aa-two').onchange=e=>upd(n=>n.two=e.target.checked);
  DLG.querySelectorAll('.bk-seg').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;g.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));const k=g.dataset.k;upd(n=>n[k]=k==='lh'?+b.dataset.v:k==='mg'?+b.dataset.v:b.dataset.v);}));}
/* PDF con pdf.js (vendor/pdf.min.mjs, Mozilla, Apache 2.0): pagina intera adattata allo schermo, due pagine affiancate sugli schermi larghi.
   «cap» = numero di pagina; A+/A− (o la levetta destra) ingrandiscono e si scorre la pagina. Caricato solo quando apri un PDF. */
let PDFJS=null;
async function pdfLib(){if(PDFJS)return PDFJS;const m=await import('./vendor/pdf.min.mjs');m.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.mjs';PDFJS=m;return m;}
async function pdfIndex(id,b){toast('Apro il PDF…','ok');const m=await pdfLib();const doc=await m.getDocument({url:'api/libri/'+id+'/file',withCredentials:true,disableRange:true,isEvalSupported:false,standardFontDataUrl:'vendor/pdf-fonts/'}).promise;
  RD.pdf=doc;RD.pz=1;let toc=[];
  try{const out=await doc.getOutline();const walk=async(items,d)=>{for(const it of items||[]){if(toc.length>800)return;let i=-1;try{let dest=it.dest;if(typeof dest==='string')dest=await doc.getDestination(dest);if(dest&&dest[0])i=await doc.getPageIndex(dest[0]);}catch(e){}
    if(i>=0)toc.push({t:String(it.title||'').trim()||('Pagina '+(i+1)),i,f:'',d});if(it.items&&it.items.length&&d<3)await walk(it.items,d+1);}};await walk(out,0);}catch(e){}
  let title=b.title,author=b.author||'';try{const md=await doc.getMetadata();if(md&&md.info){if(md.info.Title&&String(md.info.Title).trim().length>2)title=String(md.info.Title).trim();if(md.info.Author)author=String(md.info.Author).trim();}}catch(e){}
  return {id,kind:'pdf',title,author,toc,n:doc.numPages,spine:[]};}
const pdfSpread=()=>{const inn=$('#bk-in');if(!inn)return false;const s=rdSet(),W=inn.clientWidth,H=inn.clientHeight;return s.two&&(RD.pz||1)===1&&(W>=820&&W>H*1.15||W>=600&&W>H*1.45);};
async function pdfShow(n){const inn=$('#bk-in'),fl=$('#bk-flow');const spread=pdfSpread();
  if(spread&&n%2===1&&n>0)n--; /* le coppie partono dalle pagine pari (1-2, 3-4…) come in un libro aperto */
  RD.cap=Math.max(0,Math.min(RD.idx.n-1,n));RD.page=0;RD.pages=1;
  const W=inn.clientWidth,H=inn.clientHeight,gap=spread?Math.round(W*.02):0,nums=spread&&RD.cap+1<RD.idx.n?[RD.cap,RD.cap+1]:[RD.cap];
  const dpr=Math.min(3,window.devicePixelRatio||1),zoom=RD.pz||1;
  fl.style.cssText='';fl.className='bk-flow bk-pdf'+(zoom>1?' zoom':'');
  const canv=[];
  for(const i of nums){const pg=await RD.pdf.getPage(i+1);const v1=pg.getViewport({scale:1});
    const boxW=(W-gap*(nums.length-1))/nums.length;let sc=Math.min(boxW/v1.width,H/v1.height);if(zoom>1)sc=(W/v1.width)*zoom*.98;
    const v=pg.getViewport({scale:sc*dpr});const c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=Math.floor(v.width/dpr)+'px';c.style.height=Math.floor(v.height/dpr)+'px';
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;canv.push(c);}
  fl.replaceChildren(...canv);fl.style.gap=gap+'px';inn.scrollTop=0;
  const n2=RD.idx.n,last=nums[nums.length-1];RD.tot=n2>1?last/(n2-1):1;
  $('#bk-ch').textContent=rdChapTitle();$('#bk-run').textContent='';$('#bk-sl').value=RD.cap;$('#bk-pc').textContent=Math.round(RD.tot*100)+'%';
  $('#bk-pg').textContent=`${nums.map(x=>x+1).join('–')} / ${n2}`;
  rdSaveSoon();duoSend({t:'pos',s:rdState(false)});}
/* pulizia dell'XHTML del libro: niente script, stili o oggetti esterni; immagini dal server; link interni → capitoli */
function epubClean(src,href){src=String(src||'').replace(/<script\b[\s\S]*?<\/script>/gi,'').replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'');let doc=new DOMParser().parseFromString(src,'application/xhtml+xml');if(doc.querySelector('parsererror'))doc=new DOMParser().parseFromString(src,'text/html');
  const body=doc.body||doc.querySelector('body')||doc.documentElement;const dir=href.includes('/')?href.slice(0,href.lastIndexOf('/')+1):'';
  const res=p=>{try{const u=new URL(p,'http://x/'+dir);return decodeURIComponent(u.pathname.slice(1));}catch(e){return p;}};
  body.querySelectorAll('script,style,link,meta,iframe,object,embed,form,input,button,textarea,select,audio,video,noscript,base,frame,frameset,applet').forEach(x=>x.remove());
  const spine=(RD.idx&&RD.idx.spine||[]).map(x=>x.h);
  body.querySelectorAll('*').forEach(el=>{for(const a of [...el.attributes]){const n=a.name.toLowerCase();if(n.startsWith('on')||n==='style'||n==='srcset')el.removeAttribute(a.name);}
    if(el.id)el.id='rdx-'+el.id;const nm=el.getAttribute('name');if(nm&&el.localName==='a'&&!el.id)el.id='rdx-'+nm;
    const tag=el.localName;
    if(tag==='img'){const s=el.getAttribute('src');if(s&&!/^(data:|https?:)/i.test(s))el.setAttribute('src','api/libri/'+RD.id+'/res?p='+encodeURIComponent(res(s)));else if(s&&/^https?:/i.test(s))el.removeAttribute('src');el.setAttribute('loading','lazy');el.removeAttribute('width');el.removeAttribute('height');}
    if(tag==='image'){const s=el.getAttribute('xlink:href')||el.getAttribute('href');if(s){const v='api/libri/'+RD.id+'/res?p='+encodeURIComponent(res(s));el.setAttribute('href',v);el.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',v);}}
    if(tag==='a'){const h=el.getAttribute('href');if(h&&/^(https?:|mailto:)/i.test(h)){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');}
      else if(h){el.removeAttribute('href');const [p,f]=h.split('#');const target=p?res(p):href;const i=spine.indexOf(target);if(i>=0){el.dataset.go=i;if(f)el.dataset.f=f;el.setAttribute('role','link');el.tabIndex=0;}}}});
  return body.innerHTML;}
function txtHtml(t){const blocks=/\n\s*\n/.test(t)?t.split(/\n\s*\n+/):t.split('\n');return blocks.map(b=>b.trim()).filter(Boolean).map((b,i)=>i===0&&b.length<90&&!/[.!?]$/.test(b)?`<h2>${esc(b)}</h2>`:`<p>${esc(b).replace(/\n/g,'<br>')}</p>`).join('');}

/* ---------- joystick (Gamepad API; il controller del Thor si presenta come gamepad standard) ---------- */
const GP={on:false,prev:{},held:{},ax:{}};
const GP_MAP={0:'next',1:'back',2:'toc',3:'aa',4:'prev',5:'next',6:'chPrev',7:'chNext',8:'theme',9:'ui',12:'prev',13:'next',14:'prev',15:'next'};
function gpCheck(){if(!RD.el&&!DUO.el&&S.view!=='libri')GP.on=false;}
function gpStart(){if(GP.on||!navigator.getGamepads||NATIVE)return;GP.on=true;requestAnimationFrame(gpLoop);}
addEventListener('gamepadconnected',()=>{if(RD.el||DUO.el||S.view==='libri')gpStart();});
const GP_REP=new Set([4,5,12,13,14,15]);
function gpLoop(){if(!GP.on)return;if(!RD.el&&!DUO.el&&S.view!=='libri'){GP.on=false;return;}
  let pads=[];try{pads=[...navigator.getGamepads()].filter(Boolean);}catch(e){}
  const now=performance.now();
  if(document.visibilityState==='visible'&&document.hasFocus()&&OV.hidden)for(const p of pads){
    p.buttons.forEach((b,i)=>{const k=p.index+':'+i,down=b.pressed||b.value>.5;
      if(down&&!GP.prev[k]){GP.held[k]=now+420;RD.lastPad=Date.now();clearTimeout(RD.keyT);padBtn(i);}
      else if(down&&GP_REP.has(i)&&now>GP.held[k]){GP.held[k]=now+170;RD.lastPad=Date.now();padBtn(i);}
      GP.prev[k]=down;});
    /* levette: in lettura la sinistra gira pagina e la destra cambia la grandezza del testo; nelle liste la sinistra fa da croce */
    const lists=!RD.el;const stick=(i,neg,pos,rep)=>{const v=p.axes[i]||0,k=p.index+':a'+i,st=v>.6?1:v<-.6?-1:0;
      if(st&&st!==GP.ax[k]){RD.lastPad=Date.now();(st>0?pos:neg)();GP.ax[k+'t']=now+450;}else if(st&&rep&&now>(GP.ax[k+'t']||0)){GP.ax[k+'t']=now+180;(st>0?pos:neg)();}GP.ax[k]=st;};
    if(lists){stick(0,()=>padBtn(14),()=>padBtn(15),true);stick(1,()=>padBtn(12),()=>padBtn(13),true);}
    else{stick(0,()=>padAct('prev'),()=>padAct('next'),true);stick(3,()=>padAct('fsUp'),()=>padAct('fsDown'),false);}}
  else if(!OV.hidden&&RD.el)for(const p of pads){p.buttons.forEach((b,i)=>{const k=p.index+':'+i,down=b.pressed||b.value>.5;if(down&&!GP.prev[k]&&(i===1||i===2||i===3))closeModal();GP.prev[k]=down;});}
  requestAnimationFrame(gpLoop);}

/* ---------- blocco rotazione: nell'app per il Thor lo fa Android (window.CapriApp, per ogni schermo); nel browser prova lo Screen
   Orientation API, che funziona solo con Capri installata e a schermo intero. Pulsante rapido (data-rot) = Automatica ↔ Bloccata così. ---------- */
const ROT_L={auto:'Automatica',lock:'Bloccata così',land:'Sempre orizzontale',port:'Sempre verticale'};
const ROT_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.3-6.4L21 8"/><path d="M21 3v5h-5"/><rect x="8" y="12" width="8" height="7" rx="1.5"/><path d="M10 12v-1.5a2 2 0 0 1 4 0V12"/></svg>';
function rotGet(){try{if(window.CapriApp)return CapriApp.getRotation()||'auto';}catch(e){}try{return localStorage.getItem('capri-rot')||'auto';}catch(e){return 'auto';}}
async function rotSet(m,quiet){if(!ROT_L[m])m='auto';
  if(window.CapriApp){try{CapriApp.setRotation(m);}catch(e){}}
  else{const so=screen.orientation;
    try{if(!so||!so.lock)throw 0;if(m==='auto')so.unlock();else await so.lock(m==='lock'?so.type:m==='land'?'landscape':'portrait');}
    catch(e){if(!quiet)toast(m==='auto'?'Rotazione automatica':'Il browser blocca la rotazione solo con Capri installata come app a schermo intero','err');if(m!=='auto')return;}
    try{localStorage.setItem('capri-rot',m);}catch(e){}}
  document.querySelectorAll('[data-rot]').forEach(x=>{x.classList.toggle('on',m!=='auto');x.title='Rotazione: '+ROT_L[m];});
  if(!quiet)toast((m==='auto'?'🔄 ':'🔒 ')+'Rotazione: '+ROT_L[m],'ok');}
const rotBtn=(cls='')=>`<button class="${cls}${rotGet()!=='auto'?' on':''}" data-rot type="button" aria-label="Blocca la rotazione" title="Rotazione: ${ROT_L[rotGet()]}">${ROT_SVG}</button>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-rot]');if(!b)return;e.preventDefault();e.stopPropagation();rotSet(rotGet()==='auto'?'lock':'auto');},true);
function rotModal(){const cur=rotGet();
  openModal(`<div class="mh"><h2>${ROT_SVG} Rotazione schermo</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="rot-l">${Object.entries(ROT_L).map(([k,l])=>`<button class="rowi${k===cur?' on':''}" data-rm="${k}" type="button"><span class="t">${l}</span>${k===cur?'<span class="s">✓</span>':''}</button>`).join('')}</div>
    <p class="mini">${window.CapriApp?'Vale per questo schermo: sul Thor sopra e sotto hanno ognuno la sua impostazione.':'Nel browser funziona solo con Capri installata come app a schermo intero.'} C'è anche il pulsante rapido col lucchetto nel lettore e nello schermo di sotto.</p>`);
  DLG.querySelector('.rot-l').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;closeModal();rotSet(b.dataset.rm);});}
if(!window.CapriApp&&rotGet()!=='auto')setTimeout(()=>rotSet(rotGet(),true),1500);
/* ---------- app Capri per AYN Thor (android/): i tasti arrivano dall'app con window.capriPad(i), stessi numeri del gamepad standard;
   100/101 = levetta destra su/giù. Restituisce true se il sito ha usato il tasto (altrimenti l'app fa «indietro» o scorre). ---------- */
const NATIVE=/CapriThor\//.test(navigator.userAgent);
window.capriReady=()=>!!S.ready;
window.capriPad=i=>{RD.lastPad=Date.now();
  if(!OV.hidden){if(i===1||i===9){closeModal();return true;}return false;}
  if(i===100||i===101){if(RD.el){padAct(i===100?'fsUp':'fsDown');return true;}return false;}
  if(RD.el||DUO.el){padBtn(i);return true;}
  if(BC.el){if(i===1){bachecaClose();return true;}return false;}
  if(S.view==='libri'){const box=$('#lb-main');if(i===1&&!(box&&box.querySelector('.gp-f')))return false;padBtn(i);return true;}
  return false;};
window.capriBack=()=>{if(!OV.hidden){closeModal();return true;}if(RD.el){rdClose();return true;}if(BC.el){bachecaClose();return true;}
  if(DUO.el){if(DUO.tab!=='leggi'){DUO.tab='leggi';duoDraw();}return true;}return false;};
if(NATIVE)document.documentElement.classList.add('native');
/* ---------- doppio schermo (AYN Thor): finestra di sopra = libro, finestra di sotto = #sotto ----------
   Messaggi {t:'hello'|'state'|'pos'|'cmd', k:chiave, from, mid}: BroadcastChannel tra finestre dello stesso browser
   e /api/relay (SSE RELAY) tra app diverse. Solo le finestre con la stessa chiave (`capri-duo`) si parlano. */
const DUO={el:null,st:null,seen:0,peerAt:0,me:Math.random().toString(36).slice(2,10),mids:new Set(),tab:'leggi',bc:null};
const duoKey=()=>{try{let k=localStorage.getItem('capri-duo');if(!k){k=String(Math.floor(1000+Math.random()*9000));localStorage.setItem('capri-duo',k);}return k;}catch(e){return '0000';}};
const duoPeer=()=>Date.now()-DUO.peerAt<45000;
try{DUO.bc=new BroadcastChannel('capri-duo');DUO.bc.onmessage=e=>duoRecv(e.data);}catch(e){}
function duoSend(m){if(!DUO.el&&!RD.el)return;if(!DUO.el&&!duoPeer()&&m.t!=='state')return;
  m={...m,k:duoKey(),from:DUO.me,mid:Math.random().toString(36).slice(2)};DUO.mids.add(m.mid);
  try{DUO.bc&&DUO.bc.postMessage(m);}catch(e){}
  if(LOCAL)fetch('api/relay',{method:'POST',headers:{'X-Capri':'1','Content-Type':'application/json'},body:JSON.stringify({m})}).catch(()=>{});}
function duoRecv(m){if(!m||m.from===DUO.me||m.k!==duoKey()||DUO.mids.has(m.mid))return;DUO.mids.add(m.mid);if(DUO.mids.size>400)DUO.mids=new Set([...DUO.mids].slice(-200));
  if(DUO.el){if(m.t==='state'||m.t==='pos'){DUO.seen=Date.now();const was=DUO.st&&DUO.st.id;if(m.t==='state')DUO.st=m.s;else if(DUO.st&&m.s&&m.s.id===DUO.st.id)DUO.st={...DUO.st,...m.s};else if(m.s){DUO.st=m.s;duoSend({t:'hello'});}else DUO.st=null;
    if(m.t==='state'||DUO.tab==='leggi'||DUO.tab==='aspetto'||(DUO.st&&DUO.st.id)!==was)duoDraw();else{const d=DUO.el.querySelector('.du-dot');if(d)d.classList.add('on');}}return;}
  /* finestra di sopra */
  DUO.peerAt=Date.now();if(RD.el)RD.el.classList.add('duo-on');
  if(m.t==='hello'){duoSend({t:'state',s:rdState(true)});return;}
  if(m.t==='ping')return;
  if(m.t==='cmd'){const a=m.a;
    if(a==='open'){rdOpen(m.v);return;}
    if(!RD.el)return;
    if(a==='goto'){rdGo(+m.v,{frag:m.f||''});return;}
    if(a==='close'){rdClose();return;}
    if(a==='set'){const s=rdSet();Object.assign(s,m.v||{});rdSetSave(s);rdApplySet();rdRelayout();return;}
    const f=RDACT[a];if(f&&!['toc','aa','back'].includes(a))f();}}
function duoCmd(a,v,f){if(a==='toc'){DUO.tab='indice';duoDraw();return;}if(a==='aa'){DUO.tab='aspetto';duoDraw();return;}if(a==='back'){if(DUO.tab!=='leggi'){DUO.tab='leggi';duoDraw();}return;}if(a==='ui')return;
  duoSend({t:'cmd',a,v,f});const b=DUO.el&&DUO.el.querySelector(`[data-dc="${a}"]`);if(b){b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');}}
function duoOpen(){if(DUO.el)return;
  try{if(navigator.getBattery)navigator.getBattery().then(b=>{const up=()=>{DUO.bat=`${b.charging?'⚡':'🔋'}${Math.round(b.level*100)}%`;const e=document.getElementById('du-bat');if(e)e.textContent=DUO.bat;};up();b.addEventListener('levelchange',up);b.addEventListener('chargingchange',up);}).catch(()=>{});}catch(e){}const el=document.createElement('div');el.className='duo';DUO.el=el;document.body.append(el);document.body.classList.add('lock');
  try{if('wakeLock' in navigator)navigator.wakeLock.request('screen').then(w=>DUO.wl=w).catch(()=>{});}catch(e){}
  el.addEventListener('click',e=>{const b=e.target.closest('[data-dc]');if(!b)return;const a=b.dataset.dc;
    if(a==='tab'){DUO.tab=b.dataset.v;duoDraw();return;}
    if(a==='open'){duoCmd('open',b.dataset.v);DUO.tab='leggi';duoDraw();return;}
    if(a==='goto'){duoCmd('goto',+b.dataset.v,b.dataset.f||'');DUO.tab='leggi';duoDraw();return;}
    if(a==='set'){const k=b.dataset.k,cur=(DUO.st&&DUO.st.set)||rdSet();let v=b.dataset.v;if(k==='fs')v=Math.max(13,Math.min(36,(cur.fs||20)+(+v)));duoCmd('set',{[k]:v});return;}
    if(a==='exit'){duoClose();return;}if(a==='key'){duoSetup();return;}
    duoCmd(a);});
  duoSend({t:'hello'});DUO.iv=setInterval(()=>{duoSend({t:Date.now()-DUO.seen>20000?'hello':'ping'});duoDraw(true);},10000);duoDraw();gpStart();if(!LB.list)lbLoad(false);}
function duoClose(){if(!DUO.el)return;clearInterval(DUO.iv);DUO.el.remove();DUO.el=null;document.body.classList.remove('lock');try{DUO.wl&&DUO.wl.release();}catch(e){}if(location.hash==='#sotto')location.hash='#libri';}
function duoDraw(tick){const el=DUO.el;if(!el)return;const s=DUO.st,live=!!s&&Date.now()-DUO.seen<60000,now=new Date();
  const clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  if(tick&&el.dataset.tab===DUO.tab){const c=el.querySelector('.du-clock');if(c)c.textContent=clock;const d=el.querySelector('.du-dot');if(d)d.classList.toggle('on',live);return;}
  el.dataset.tab=DUO.tab;
  const tabs=[['leggi','Lettura'],['libri','Libreria'],['indice','Indice'],['focus','Focus']];
  const head=`<div class="du-head"><span class="du-dot${live?' on':''}" title="${live?'Collegato allo schermo di sopra':'Schermo di sopra non collegato'}"></span><span class="du-clock">${clock}</span><span class="du-bat" id="du-bat">${DUO.bat||''}</span><span class="du-pm">${pmGet().run?'🍅 <b data-pm-clock>'+pmFmt(pmLeft(pmGet()))+'</b>':''}</span><span class="sp"></span>${rotBtn('du-x du-rot')}<button class="du-x" data-dc="key" type="button" title="Collegamento">#${esc(duoKey())}</button><button class="du-x" data-dc="exit" type="button" aria-label="Esci">✕</button></div>`;
  const nav=`<div class="du-tabs">${tabs.map(([k,l])=>`<button class="${DUO.tab===k?'on':''}" data-dc="tab" data-v="${k}" type="button">${l}</button>`).join('')}</div>`;
  let body='';
  if(DUO.tab==='leggi'){
    body=live?`<div class="du-book">${s.cover?`<img class="du-cv" src="api/libri/${s.id}/copertina" alt="">`:'<div class="du-cv lb-gen" style="--h:300"><b>📖</b></div>'}<div class="du-bt"><b>${esc(s.title)}</b><small>${esc(s.ch||'')}</small>
      <div class="du-prog"><span class="lb-bar"><i style="width:${Math.round((s.tot||0)*100)}%"></i></span><em>${Math.round((s.tot||0)*100)}% · ${s.pdf?`pag. ${s.cap+1}/${s.n}`:`pag. ${s.page+1}/${s.pages} · cap. ${s.cap+1}/${s.n}`}</em>${!s.pdf&&s.pages-s.page>1?`<em class="du-left"><i>${s.pages-s.page-1}</i> ${plural(s.pages-s.page-1,'pagina','pagine')} alla fine del capitolo</em>`:''}</div></div></div>
      <div class="du-pad"><button class="du-big" data-dc="prev" type="button" aria-label="Pagina precedente">‹</button><button class="du-big pri" data-dc="next" type="button" aria-label="Pagina successiva">›</button></div>
      <div class="du-row"><button data-dc="chPrev" type="button">« Cap.</button><button data-dc="set" data-k="fs" data-v="-1" type="button">A−</button><button data-dc="set" data-k="fs" data-v="1" type="button">A+</button><button data-dc="tab" data-v="aspetto" type="button">Aa</button><button data-dc="chNext" type="button">Cap. »</button></div>`
      :`<div class="du-wait"><p class="cp-line">// in attesa dello schermo di sopra</p><p>Apri Capri sullo <b>schermo di sopra</b> e scegli un libro: qui compariranno i comandi.</p><p class="mini">Oppure scegline uno da <b>Libreria</b>: si apre sopra.</p><button class="btn sm" data-dc="tab" data-v="libri" type="button">Libreria</button></div>`;}
  else if(DUO.tab==='libri'){const L=LB.list||[];body=L.length?`<div class="du-lib">${L.map(b=>{const p=lbProg(b.id);return `<button data-dc="open" data-v="${b.id}" type="button" class="${s&&s.id===b.id?'on':''}">${lbCover(b)}<span class="lb-bar abs"><i style="width:${p?Math.round((p.tot||0)*100):0}%"></i></span><small>${esc(b.title)}</small></button>`;}).join('')}</div>`:`<p class="du-wait">${LB.busy?'Cerco i libri…':'Nessun libro nella cartella del tablet.'}</p>`;}
  else if(DUO.tab==='indice'){const toc=(s&&s.toc)||[];let cur=-1;toc.forEach((x,i)=>{if(x.i<=(s?s.cap:0))cur=i;});
    body=live?`<div class="du-toc">${toc.length?toc.map((x,k)=>`<button class="${k===cur?'on':''}" data-dc="goto" data-v="${x.i}" data-f="${esc(x.f||'')}" type="button" style="padding-left:${10+Math.min(4,x.d)*14}px">${esc(x.t)}</button>`).join(''):Array.from({length:s.n},(_,i)=>`<button class="${i===s.cap?'on':''}" data-dc="goto" data-v="${i}" type="button">Parte ${i+1}</button>`).join('')}</div>`:'<p class="du-wait">Apri un libro sullo schermo di sopra per vedere l\'indice.</p>';}
  else if(DUO.tab==='aspetto'){const st=(s&&s.set)||rdSet();const o=(k,v,l)=>`<button class="${String(st[k])===String(v)?'on':''}" data-dc="set" data-k="${k}" data-v="${v}" type="button">${l}</button>`;
    body=`<div class="du-aa"><div><span>Testo</span><button data-dc="set" data-k="fs" data-v="-1" type="button">A−</button><b>${st.fs}</b><button data-dc="set" data-k="fs" data-v="1" type="button">A+</button></div>
      <div><span>Carattere</span>${o('font','serif','Libro')}${o('font','sans','Helvetica')}${o('font','mono','Mono')}</div>
      <div><span>Tema</span>${o('th','nero','Nero')}${o('th','seppia','Seppia')}${o('th','carta','Carta')}</div>
      <div><span>Margini</span>${o('mg','0','S')}${o('mg','1','M')}${o('mg','2','L')}</div></div>`;}
  else if(DUO.tab==='focus'){const tk=fzTickets().slice(0,5);body=`<div class="du-focus">${pmHtml(false)}<div class="du-tk">${tk.map(x=>`<div class="fz-tk" style="--u:${URG[x.urg||2].c}"><i class="du-u"></i><span>${esc(x.title||'Ticket')}</span></div>`).join('')||'<p class="mini">Niente da fare ✨</p>'}</div></div>`;}
  const pad=navigator.getGamepads&&[...navigator.getGamepads()].some(Boolean);
  el.innerHTML=head+`<div class="du-body">${body}</div>`+(pad&&DUO.tab!=='leggi'?'<p class="du-hint">✚ sposta · Ⓐ scegli · Ⓑ lettura · Start schede</p>':'')+nav;}
function duoSetup(){const k=duoKey();
  openModal(`<div class="mh"><h2>Doppio schermo · AYN Thor</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="duo-help">
      <p><b>Sopra</b> leggi il libro, <b>sotto</b> hai pagina avanti/indietro, indice, libreria, aspetto e Pomodoro. Il joystick funziona su entrambi.</p>
      <ol><li>Sullo <b>schermo di sopra</b> apri Capri come sempre (meglio l'app installata) e vai in <b>Libri</b>.</li>
        <li>Sullo <b>schermo di sotto</b> apri Capri in un'altra finestra (per esempio Chrome: tieni premuta l'icona → <i>Screen Launch</i> → <i>Bottom Screen</i>) e tocca qui sotto <b>«Questa finestra è lo schermo di sotto»</b>, oppure apri l'indirizzo con <code>#sotto</code> in fondo.</li>
        <li>Le due finestre si collegano da sole se usano lo stesso browser. Se usi due browser diversi, scrivi in entrambe lo stesso codice qui sotto.</li></ol>
      <label class="f"><span>Codice di collegamento</span><input id="duo-k" inputmode="numeric" maxlength="8" value="${esc(k)}"></label>
      <p class="mini">Con il collegamento attivo, sopra il libro va a tutto schermo senza pulsanti. Suggerimento: nel menu AYN imposta <i>Focus</i> su <i>Auto</i>, così i tasti vanno allo schermo che hai toccato per ultimo.</p></div>
    <div class="mf"><button class="btn" id="duo-save" type="button">Salva codice</button><span class="sp"></span><button class="btn pri" id="duo-go" type="button">Questa finestra è lo schermo di sotto</button></div>`);
  const save=()=>{const v=($('#duo-k').value||'').replace(/\D/g,'').slice(0,8);if(v){try{localStorage.setItem('capri-duo',v);}catch(e){}}};
  $('#duo-save').onclick=()=>{save();closeModal();toast('Codice salvato','ok');if(DUO.el){duoSend({t:'hello'});duoDraw();}};
  $('#duo-go').onclick=()=>{save();closeModal();location.hash='#sotto';};}

/* ================= INSTALLA COME APP =================
   Android/Chrome installa una web app vera (senza barra dell'indirizzo) solo da un indirizzo https: dall'indirizzo di casa
   (http://192.168…:8081) offre solo «Crea scorciatoia», che si apre come una scheda del browser. Qui si spiega come fare. */
let BIP=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;});
addEventListener('appinstalled',()=>{BIP=null;toast('Capri installata: aprila dall\'icona nella schermata Home','ok');});
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const isAndroid=()=>/Android/i.test(navigator.userAgent);
async function installModal(){
  if(isStandalone()||NATIVE){toast('Stai già usando Capri come app ✨','ok');return;}
  if(BIP){try{BIP.prompt();const r=await BIP.userChoice;if(r&&r.outcome==='accepted')BIP=null;}catch(e){}return;}
  let ts='';if(LOCAL){try{const j=await (await fetch('api/stato',{cache:'no-store'})).json();ts=j.url||'';}catch(e){}}
  const http=!isSecureContext,org=location.origin;
  const body=isIOS?`<ol class="inst"><li>Tocca il pulsante <b>Condividi</b> di Safari (il quadrato con la freccia).</li><li>Scegli <b>Aggiungi alla schermata Home</b> e poi <b>Aggiungi</b>.</li></ol>`
    :http?`<p>Stai usando l'indirizzo di casa <code>${esc(org)}</code>, che non ha il lucchetto (https). Da qui Chrome per Android crea solo una <b>scorciatoia</b>, che si apre come una scheda con la barra dell'indirizzo: è per questo che non vedi «Installa app». Senza lucchetto non vanno nemmeno il joystick e lo schermo sempre acceso.</p>
      <h3 class="inst-h">Modo consigliato: indirizzo Tailscale</h3>
      <ol class="inst"><li>Installa l'app <b>Tailscale</b> su questo dispositivo ed entra con il tuo account (lo stesso del tablet).</li>
        <li>Apri ${ts?`<a href="${esc(ts)}">${esc(ts.replace(/^https:\/\//,'').replace(/\/$/,''))}</a>`:'l\'indirizzo Tailscale di Capri (menu ⋯, «Fuori casa»)'} in Chrome.</li>
        <li>Menu <b>⋮</b> di Chrome → <b>Aggiungi a schermata Home</b> → <b>Installa</b> (non «Crea scorciatoia»).</li></ol>
      <h3 class="inst-h">Senza Tailscale, solo a casa</h3>
      <ol class="inst"><li>In Chrome apri <code>chrome://flags/#unsafely-treat-insecure-origin-as-secure</code> (copiala e incollala nella barra).</li>
        <li>Metti <b>Enabled</b> e nel riquadro scrivi <code>${esc(org)}</code>.</li><li>Tocca <b>Relaunch</b>, riapri Capri e dal menu ⋮ scegli <b>Aggiungi a schermata Home</b> → <b>Installa</b>.</li></ol>
      <div class="inst-cp"><button class="btn" data-cp="chrome://flags/#unsafely-treat-insecure-origin-as-secure" type="button">Copia l'indirizzo dei flag</button><button class="btn" data-cp="${esc(org)}" type="button">Copia ${esc(org.replace(/^http:\/\//,''))}</button></div>`
    :`<ol class="inst"><li>Apri il menu <b>⋮</b> di Chrome (in alto a destra).</li><li>Tocca <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b> → <b>Installa</b>.<br><span class="mini">Se ti propone solo «Crea scorciatoia», ricarica la pagina, aspetta qualche secondo e riprova: Chrome deve prima scaricare il service worker.</span></li></ol>`;
  openModal(`<div class="mh"><h2>${ico('down')} Installa Capri</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="inst-b">${isAndroid()?`<div class="inst-apk"><b>🎮 App Capri per AYN Thor</b><span class="mini">Si collega da sola al tablet sulla rete di casa, apre il libro sopra e i comandi sotto, legge il joystick. Niente Tailscale né flag.</span><a class="btn pri" href="https://github.com/NicoCoding06/Capri/releases/latest/download/capri-thor.apk" target="_blank" rel="noopener">${ico('down')}Scarica l'app (APK)</a><span class="mini">Poi aprila e consenti a Chrome di «installare app sconosciute».</span></div><h3 class="inst-h">Oppure come web app</h3>`:''}${body}${isAndroid()?`<p class="mini">Sull'AYN Thor: dopo l'installazione tieni premuta l'icona di Capri → <i>Screen Launch</i> per scegliere su quale schermo aprirla. Tenendola premuta trovi anche le scorciatoie <b>Libri</b>, <b>Modalità focus</b> e <b>Schermo di sotto</b>.</p>`:''}</div>`);
  DLG.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.cp);toast('Copiato','ok');}catch(e){uiPrompt?uiPrompt('Copia da qui',b.dataset.cp):toast(b.dataset.cp,'ok');}});}
/* su Android, la prima volta che apri Capri nel browser, un promemoria con il pulsante per installarla */
setTimeout(()=>{try{if(NATIVE||!isAndroid()||isStandalone()||localStorage.getItem('capri-inst-hint'))return;localStorage.setItem('capri-inst-hint','1');toast('Vuoi Capri come app, senza barra dell\'indirizzo?','ok',{label:'Come fare',fn:installModal});}catch(e){}},6000);

/* ================= OGGI ================= */
let OACT=[];
function renderOggi(){
  if(!S.ready)return;
  OACT=[];const A=fn=>{OACT.push(fn);return OACT.length-1;};
  const c=cfg();let name=(c.name||'').trim();
  if(!name&&EMAIL){name=EMAIL.split('@')[0].replace(/[._\d]+/g,' ').trim().split(' ')[0]||'';name=cap(name);}
  const h=new Date().getHours();const greet=h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera';
  $('#o-hi').textContent=name?`${greet}, ${name}`:greet;
  {const u=$('#o-art use');if(u)u.setAttribute('href',h>=19||h<6?'#i-moon':'#i-home');}
  const act=S.tickets.filter(t=>t.status!=='fatto');
  const late=act.filter(t=>t.due&&daysTo(t.due)<0),soonT=act.filter(t=>t.due&&daysTo(t.due)>=0&&daysTo(t.due)<=1);
  const mList=spOfMonth(thisMonth()),mTot=total(mList),bud=totBudget();
  const abs=abActive().map(x=>({x,n:daysTo(x.next)})).sort((a,b)=>a.n-b.n);
  const due7=abs.filter(a=>a.n>=0&&a.n<=7);
  const al=[];
  late.sort((a,b)=>Date.parse(a.due)-Date.parse(b.due)).slice(0,3).forEach(t=>al.push({c:'var(--u4)',t:`<b>${esc(t.title)}</b>`,s:relDays(daysTo(t.due)),a:A(()=>ticketModal(t))}));
  if(late.length>3)al.push({c:'var(--u4)',t:`Altri ${late.length-3} ticket scaduti`,s:'vedi tutti',a:A(()=>{S.tf={...S.tf,status:'attivi',late:true,soon:false,urg:0};location.hash='#ticket';})});
  soonT.forEach(t=>al.push({c:'var(--u3)',t:`<b>${esc(t.title)}</b>`,s:'scade '+relDays(daysTo(t.due)),a:A(()=>ticketModal(t))}));
  if(!(CACHE.push&&CACHE.push.size)&&!(S.cfg&&S.cfg.notifHide))al.push({c:'var(--wt)',t:'Ricevi ogni giorno il riepilogo dei ticket sul telefono',s:'Attiva notifiche',a:A(()=>notifModal())});
  $('#o-alerts').innerHTML=al.map(x=>`<button class="alert" style="--c:${x.c}" data-oa="${x.a}"><span class="dot" style="--c:${x.c}"></span><span class="t">${x.t}</span><span class="s">${esc(x.s)}</span></button>`).join('');
  const parts=[];
  parts.push(act.length?`hai <b>${act.length} ${plural(act.length,'ticket aperto','ticket aperti')}</b>${late.length?` (${late.length} ${plural(late.length,'scaduto','scaduti')})`:''}`:'non hai ticket aperti');
  if(due7.length)parts.push(`<b>${due7.length} ${plural(due7.length,'scadenza','scadenze')}</b> nei prossimi 7 giorni`);
  $('#o-sum').innerHTML=cap(parts.slice(0,-1).join(', ')+(parts.length>1?' e ':'')+parts[parts.length-1])+'.';
  const todo=act.slice().sort((a,b)=>(a.due?Date.parse(a.due):9e15)-(b.due?Date.parse(b.due):9e15)||String(a.time||'99').localeCompare(String(b.time||'99'))||(b.urg||2)-(a.urg||2)).slice(0,6);
  /* giro 14: ogni scheda di Oggi si chiude toccando il titolo (resta solo la riga del titolo); la scelta è ricordata su questo dispositivo */
  const shut=oShut(),card=(cl,icon,title,link,inner)=>{const k=icon+':'+String(title).replace(/<[^>]+>/g,'').trim().split(/\s+/)[0];return `<div class="card${shut.has(k)?' shut':''}" style="--c:${cl}" data-ok="${esc(k)}"><h2>${ico(icon)}${title}${link?`<a href="${link[0]}">${link[1]} →</a>`:''}<button class="o-fold" type="button" aria-label="Chiudi o apri la scheda" aria-expanded="${!shut.has(k)}"></button></h2>${inner}</div>`;};
  const cTodo=card('var(--tk)','ticket','Da fare',['#ticket','Tutti'],todo.length?`<div class="rows">${todo.map(t=>{const n=daysTo(t.due);return`<div class="rowc"><button class="ckb" data-oa="${A(()=>toggleDone(t))}" title="Segna come completato" aria-label="Completa ${esc(t.title)}" style="--c:${URG[t.urg||2].c}"></button><button class="rowi" data-oa="${A(()=>ticketModal(t))}" style="--c:${URG[t.urg||2].c}"><span class="dot"></span><span class="t">${t.time&&n!==null&&n<=1?`<b class="tm">${esc(t.time)}</b> `:''}${esc(t.title)}</span><span class="s${n!==null&&n<0?' late':n!==null&&n<=3?' soon':''}">${t.due?relDays(n):'senza scadenza'}</span></button></div>`;}).join('')}</div>`:`<p class="mini">Niente da fare. Goditela!</p>`);
  const pct=bud?Math.min(100,mTot/bud*100):0;
  const cMoney=card('var(--fn)','wallet','Spese di '+monthName(thisMonth()),['#spese','Dettagli'],`<div class="big">${eur(mTot)}</div>${bud?`<div class="prog"><i class="${mTot>bud?'over':''}" style="width:${pct.toFixed(1)}%"></i></div><p class="mini">${mTot>bud?`Oltre il budget di ${eur(mTot-bud)}`:`Restano ${eur(bud-mTot)} su ${eur(bud)}`}</p>`:`<p class="mini">${mList.length} ${plural(mList.length,'spesa','spese')} registrate · imposta un budget da Categorie e budget</p>`}<div class="rows" style="margin-top:12px">${cbarsHtml(mList,4)}</div><button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>spesaModal())}">${ico('plus')}Aggiungi spesa</button>`);
  const up=abs.filter(a=>a.n<=45).slice(0,6);
  const cNext=card('var(--og)','repeat','In arrivo',['#abbonamenti','Tutti'],up.length?`<div class="rows">${up.map(({x,n})=>`<button class="rowi" data-oa="${A(()=>payModal(x))}" style="--c:${n<0?'var(--u4)':n<=7?'var(--u3)':'var(--og)'}"><span class="dot"></span><span class="t">${esc(x.name)}</span><span class="s">${n<0?'scaduto':relDays(n)}</span>${x.amt?`<span class="a">${eur(+x.amt)}</span>`:''}</button>`).join('')}</div>`:`<p class="mini">Nessuna scadenza nei prossimi 45 giorni.</p><button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>abbModal())}">${ico('plus')}Aggiungi abbonamento o scadenza</button>`);
  const wl=S.wish.filter(w=>(w.status||'voglio')==='voglio');
  const deals=wl.filter(w=>(w.target&&priceOf(w)!=null&&priceOf(w)<=w.target)||(wDelta(w)??0)<0);
  const show=(deals.length?deals:wl.slice().sort((a,b)=>(a.prio||2)-(b.prio||2))).slice(0,4);
  const cWish=card('var(--wl)','star',deals.length?'Occasioni in wishlist':'Wishlist',['#wishlist','Apri'],show.length?`<div class="rows">${show.map(w=>{const dl=wDelta(w);return`<button class="rowi" data-oa="${A(()=>{location.hash='#wishlist';})}" style="--c:${esc((catOf('wcats',w.cat)||{}).c||'#9a9aa3')}"><span class="dot"></span><span class="t">${esc(w.name)}</span>${dl!==null&&dl!==0?`<span class="s" style="color:${dl<0?'var(--u1)':'var(--u4)'}">${dl<0?'▼':'▲'} ${Math.abs(dl*100).toFixed(0)}%</span>`:''}<span class="a">${eur(priceOf(w))}</span></button>`;}).join('')}</div>`:`<p class="mini">La wishlist è vuota.</p>`);
  const pins=S.notes.filter(n=>n.pin).sort((a,b)=>(b.upd||0)-(a.upd||0)).slice(0,3);
  const cNotes=card('var(--nt)','note','Note fissate',['#note','Tutte'],pins.length?`<div class="onotes">${pins.map(n=>nCard(n,true)).join('')}</div>`:`<p class="mini">Fissa una nota per vederla qui.</p><button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>noteModal(null))}">${ico('plus')}Nuova nota</button>`);
  const dl=S.diary.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.created||0)-(a.created||0)).slice(0,3),stk=dStreak();
  const cDiary=card('var(--dy)','book','Diary',['#diary','Apri'],(dl.length?`<div class="rows">${dl.map(x=>`<button class="rowi" data-oa="${A(()=>diaryModal(x))}" style="--c:${esc(dcatCol(x.cat))}"><span class="dot"></span><span class="t">${esc(x.title||'Senza titolo')}</span><span class="s">${esc(relDays(daysTo(x.date)).replace('scaduto da','').replace('scaduto ieri','ieri').replace(/^ /,'')).replace(/^(\d+) giorni$/,'$1 giorni fa')}</span></button>`).join('')}</div>`:`<p class="mini">Cosa hai imparato oggi al lavoro?</p>`)+`${stk>1?`<p class="mini" style="margin-top:10px">🔥 ${stk} giorni di fila</p>`:''}<button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>diaryModal(null))}">${ico('plus')}Nuovo appunto</button>`);
  const ya=yearAgo();
  const cYa=ya.length?card('var(--cpp)','book','Un anno fa oggi',null,ya.slice(0,3).map(x=>`<button class="rowi yago" data-oa="${A(()=>diaryModal(x))}" style="text-align:left;width:100%;background:none;border:0;color:inherit"><b>${esc(x.title||'Appunto')}</b><small>${esc(String(x.date).slice(0,4))} · ${esc(CapriDigest.plain(x.body).slice(0,90))}</small></button>`).join('')):'';
  const wk=(CACHE.ia&&CACHE.ia.get('settimana'))||null,mon=(()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return isoDay(d);})();
  const cWk=LOCAL&&(wk&&wk.week===mon||AI.ok&&new Date().getDay()===1)?card('#5b1bff','star','La tua settimana',null,wk&&wk.week===mon?`<p style="margin:0;white-space:pre-wrap">${esc(wk.text)}</p><p class="mini" style="margin:10px 0 0">Scritto da Bit con l'IA locale · <button class="btn ghost sm" data-oa="${A(()=>iaWeekNow())}" type="button">Riscrivi</button></p>`:`<p class="mini">Il riepilogo della settimana non è ancora pronto.</p><button class="btn sm" data-oa="${A(()=>iaWeekNow())}" type="button">✦ Scrivilo adesso</button>`):'';
  const pl=(CACHE.ia&&CACHE.ia.get('piano'))||null,plOk=pl&&pl.day===isoDay();
  const cPlan=LOCAL&&AI.ok&&act.length?card('#5b1bff','star','Il piano di oggi',null,plOk?`<div class="ia-plan">${esc(pl.text).replace(/^(\d)\./gm,'<b class="ia-n">$1</b>')}</div><div class="ia-foot"><span class="mini">Scelto da Bit con l'IA locale</span><span class="sp"></span><button class="btn ghost sm" data-oa="${A(()=>iaPlan(document.activeElement))}" type="button">Rifallo</button><button class="btn ghost sm ia-b" data-oa="${A(()=>askModal())}" type="button">✦ Chiedi</button></div>`:`<p class="mini" style="margin-top:0">Bit guarda i tuoi ${act.length} ticket aperti e ti dice da quali partire oggi.</p><button class="btn sm" data-oa="${A(()=>iaPlan(document.activeElement))}" type="button">✦ Fammi il piano</button>`):'';
  $('#o-dash').innerHTML=pmCard(card)+meteoCard(card,A)+cPlan+cTodo+ricCard(card,A)+cWk+cYa+habitsCard(card,A)+reviewCard(card,A)+cDiary+cNotes;
}
$('#v-oggi').addEventListener('click',e=>{
  if(e.target.closest('.onotes')){onNoteClick(e);return;}
  const b=e.target.closest('[data-oa]');if(b){const f=OACT[+b.dataset.oa];if(f)f();return;}
  const q=e.target.closest('[data-quick]');if(q)quickAdd(q.dataset.quick);
});
function quickAdd(k){if(k==='voce'){speakMorning();return;}if(k==='spesa')spesaModal();else if(k==='ticket')ticketModal(null);else if(k==='nota')noteModal(null);else if(k==='lista')noteModal(null,'lista');else if(k==='abb')abbModal();}
$('#add-btn').onclick=()=>{
  openModal(`<div class="mh"><h2>Aggiungi</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="quick">
    <button style="--c:var(--tk)" data-q="ticket">${ico('ticket')}Ticket<span>Qualcosa da fare, con scadenza</span></button>
    <button style="--c:var(--nt)" data-q="nota">${ico('note')}Nota<span>Un appunto veloce</span></button>
    <button style="--c:var(--nt)" data-q="lista">${ico('note')}Lista<span>Spesa, cose da comprare…</span></button>
    <button style="--c:var(--dy)" data-q="diary">${ico('book')}Diary<span>Una cosa imparata al lavoro</span></button>
    ${AI.ok?`<button style="--c:#5b1bff" data-q="ask">✦ Chiedi a Capri<span>Domande sui tuoi appunti</span></button>`:''}
    <button style="--c:#ffb020" data-q="ric">${ico('star')}Ricorrenza<span>Compleanno, anniversario</span></button>
    ${LOCAL?`<button style="--c:#3aa0ff" data-q="link">${ico('note')}Da leggere<span>Salva un articolo per dopo</span></button>`:''}
  </div>`);
  DLG.querySelector('.quick').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const k=b.dataset.q;closeModal();if(k==='ask')askModal();else if(k==='ric')ricModal(null);else if(k==='link'){location.hash='#note';setTimeout(()=>{const b=$('#n-leggi')||$('#n-filter [data-v=leggi]');if(b)b.click();setTimeout(()=>{const i=$('#lt-url');if(i)i.focus();},150);},150);}else if(k==='wish')wishModal(null);else if(k==='diary')diaryModal(null);else if(k==='habit')habitModal(null);else quickAdd(k);});
};

/* ================= METEO (Open-Meteo, chiesto dal tablet) ================= */
const WMO={0:['☀️','Sereno'],1:['🌤️','Quasi sereno'],2:['⛅','Parz. nuvoloso'],3:['☁️','Nuvoloso'],45:['🌫️','Nebbia'],48:['🌫️','Nebbia'],51:['🌦️','Pioviggine'],53:['🌦️','Pioviggine'],55:['🌦️','Pioviggine'],56:['🌧️','Pioggia gelata'],57:['🌧️','Pioggia gelata'],61:['🌧️','Pioggia debole'],63:['🌧️','Pioggia'],65:['🌧️','Pioggia forte'],66:['🌧️','Pioggia gelata'],67:['🌧️','Pioggia gelata'],71:['🌨️','Neve debole'],73:['🌨️','Neve'],75:['❄️','Neve forte'],77:['🌨️','Nevischio'],80:['🌦️','Rovesci'],81:['🌧️','Rovesci'],82:['⛈️','Rovesci forti'],85:['🌨️','Rovesci di neve'],86:['❄️','Neve forte'],95:['⛈️','Temporale'],96:['⛈️','Temporale e grandine'],99:['⛈️','Temporale e grandine']};
const wmo=(c,night)=>{const w=WMO[c]||['🌡️','—'];return night&&c<=1?['🌙',w[1]]:w;};
const MT={data:null,at:0,busy:false,err:'',tried:0};
async function meteoLoad(force){if(!LOCAL||!cfg().meteo||MT.busy)return;if(!force&&Date.now()-(MT.tried||0)<15*6e4)return;MT.busy=true;MT.tried=Date.now();
  try{const j=await dlApi('GET','api/meteo'+(force?'?forza=1':''));MT.data=j.data;MT.at=Date.now();MT.err='';}catch(e){MT.err=errMsg(e);}MT.busy=false;if(S.view==='oggi')renderOggi();}
function meteoCard(card,A){if(!LOCAL)return '';const c=cfg();
  if(!c.meteo)return card('#3aa0ff','sun','Meteo',null,`<p class="mini" style="margin-top:0">Vedi il tempo di oggi e domani, con l'avviso di pioggia anche nel riepilogo del mattino.</p><button class="btn sm" data-oa="${A(()=>meteoModal())}" type="button">Imposta la città</button>`);
  const d=MT.data;if(!d){if(!MT.busy&&!MT.err)setTimeout(()=>meteoLoad(),0);return card('#3aa0ff','sun','Meteo · '+esc(c.meteo.name||''),null,MT.err?`<p class="mini">${esc(MT.err)}</p><button class="btn sm ghost" data-oa="${A(()=>meteoLoad(true))}" type="button">Riprova</button>`:'<div class="skel" style="height:90px"></div>');}
  if(Date.now()-MT.at>15*6e4)setTimeout(()=>meteoLoad(),0);
  const cu=d.current||{},dy=d.daily||{},hr=d.hourly||{},w=wmo(cu.weather_code,cu.is_day===0),nowH=new Date().toISOString().slice(0,13);
  const hi=Math.max(0,(hr.time||[]).findIndex(t=>t.slice(0,13)>=`${isoDay()}T${String(new Date().getHours()).padStart(2,'0')}`));
  const hrs=(hr.time||[]).slice(hi,hi+12).map((t,i)=>{const k=hi+i,pp=hr.precipitation_probability[k];return `<div class="mh-h"><small>${i?t.slice(11,13):'Ora'}</small><span>${wmo(hr.weather_code[k],+t.slice(11,13)<7||+t.slice(11,13)>19)[0]}</span><b>${Math.round(hr.temperature_2m[k])}°</b>${pp>=20?`<i style="--p:${pp}%">${pp}%</i>`:'<i></i>'}</div>`;}).join('');
  const days=(dy.time||[]).slice(0,3).map((t,i)=>`<div class="md-d"><b>${i===0?'Oggi':i===1?'Domani':esc(new Intl.DateTimeFormat('it-IT',{weekday:'short'}).format(new Date(t+'T12:00')))}</b><span>${wmo(dy.weather_code[i])[0]}</span><small>${Math.round(dy.temperature_2m_min[i])}° / <b>${Math.round(dy.temperature_2m_max[i])}°</b></small>${dy.precipitation_probability_max[i]>=30?`<small class="rain">☔ ${dy.precipitation_probability_max[i]}%</small>`:'<small>&nbsp;</small>'}</div>`).join('');
  const rain=dy.precipitation_probability_max&&dy.precipitation_probability_max[0]>=50;
  return card('#3aa0ff','sun','Meteo · '+esc(c.meteo.name||''),null,`<div class="mt-now"><span class="mt-ic">${w[0]}</span><div><div class="mt-t">${Math.round(cu.temperature_2m)}°</div><small>${esc(w[1])} · percepita ${Math.round(cu.apparent_temperature)}° · vento ${Math.round(cu.wind_speed_10m)} km/h</small></div><button class="btn sm ghost mt-set" data-oa="${A(()=>meteoModal())}" type="button" aria-label="Cambia città">${ico('gear')}</button></div>
    ${rain?`<p class="mt-rain">☔ Oggi probabile pioggia: prendi l'ombrello.</p>`:''}<div class="mt-hrs">${hrs}</div><div class="mt-days">${days}</div>`);
}
function meteoModal(){const c=cfg();
  openModal(`<div class="mh"><h2>Meteo</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <p class="mini" style="margin-top:0">Le previsioni arrivano da Open-Meteo, un servizio libero: le chiede il tablet, solo con le coordinate della città.</p>
    <button class="btn" id="mt-gps" type="button">📍 Usa la mia posizione</button>
    <label class="f" style="margin-top:12px"><span>Oppure cerca la città</span><input id="mt-q" placeholder="Es. Milano" value="${esc(c.meteo&&c.meteo.name||'')}"></label><div id="mt-r" class="rows" style="margin-top:8px"></div>
    ${c.meteo?'<div class="mf"><button class="btn ghost danger" id="mt-off" type="button">Togli il meteo</button><span class="sp"></span><button class="btn" data-close type="button">Chiudi</button></div>':''}`);
  const save=async(m)=>{await put('config/main',{...(S.cfg||{}),...cfg(),meteo:m});MT.data=null;MT.tried=0;MT.err='';closeModal();toast('Meteo impostato: '+(m?m.name:'spento'),'ok');if(m)meteoLoad(true);};
  let tm;$('#mt-q').oninput=e=>{clearTimeout(tm);tm=setTimeout(async()=>{const q=e.target.value.trim();if(q.length<2)return;try{const j=await dlApi('GET','api/meteo/cerca?q='+encodeURIComponent(q));
    $('#mt-r').innerHTML=j.results.map((x,i)=>`<button class="rowi" data-mi="${i}" style="--c:#3aa0ff" type="button"><span class="dot"></span><span class="t">${esc(x.name)}</span><span class="s">${esc(x.area)}</span></button>`).join('')||'<p class="mini">Nessuna città trovata.</p>';
    $('#mt-r').onclick=ev=>{const b=ev.target.closest('[data-mi]');if(b){const x=j.results[+b.dataset.mi];save({name:x.name,lat:x.lat,lon:x.lon});}};}catch(err){toast(errMsg(err),'err');}},350);};
  $('#mt-gps').onclick=()=>{if(!navigator.geolocation){toast('Posizione non disponibile su questo browser','err');return;}
    navigator.geolocation.getCurrentPosition(p=>save({name:'La mia posizione',lat:+p.coords.latitude.toFixed(3),lon:+p.coords.longitude.toFixed(3)}),()=>toast('Posizione non concessa: cerca la città','err'),{timeout:12000});};
  const off=$('#mt-off');if(off)off.onclick=()=>save(null);
}

/* ================= RICORRENZE: compleanni, anniversari, date da ricordare ================= */
const RIC_ICO={compleanno:'🎂',anniversario:'💍',altro:'📌'};
const ricList=()=>[...(CACHE.ricorrenze||new Map()).entries()].map(([id,x])=>({id,...x})).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.d||''));
function ricNext(r){const t=isoDay(),y=+t.slice(0,4);let d=`${y}-${r.d.slice(5)}`;if(r.d.slice(5)==='02-29'&&!(y%4===0&&(y%100||y%400===0)))d=`${y}-02-28`;if(d<t)d=`${y+1}-${r.d.slice(5)}`;return d;}
function ricAge(r,d){const y0=+r.d.slice(0,4);return y0>1900?+d.slice(0,4)-y0:0;}
function ricCard(card,A){const L=ricList().map(r=>({r,d:ricNext(r)})).map(x=>({...x,n:daysTo(x.d)})).filter(x=>x.n<=30).sort((a,b)=>a.n-b.n).slice(0,4);
  if(!L.length)return '';
  return card('#ffb020','star','Ricorrenze',null,`<div class="rows">${L.map(({r,d,n})=>{const a=ricAge(r,d);return `<button class="rowi" data-oa="${A(()=>ricModal(r))}" style="--c:${n===0?'#ff2e93':'#ffb020'}"><span class="dot"></span><span class="t">${RIC_ICO[r.tipo||'compleanno']} <b>${esc(r.nome)}</b>${a?` · ${a} anni`:''}</span><span class="s">${n===0?'oggi! 🎉':n===1?'domani':'tra '+n+' giorni'}</span></button>`;}).join('')}</div><button class="btn sm ghost" style="margin-top:10px" data-oa="${A(()=>ricAll())}" type="button">Tutte le ricorrenze</button>`);}
function ricAll(){const L=ricList().map(r=>({r,d:ricNext(r)})).sort((a,b)=>a.d.localeCompare(b.d));
  openModal(`<div class="mh"><h2>🎂 Ricorrenze</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">Ti avviso in Oggi, nel calendario e con una notifica alle 9 (anche qualche giorno prima, se vuoi).</p>
    <div class="rows" id="ric-l">${L.length?L.map(({r,d},i)=>{const n=daysTo(d),a=ricAge(r,d);return `<button class="rowi" data-ri="${i}" style="--c:#ffb020" type="button"><span class="dot"></span><span class="t">${RIC_ICO[r.tipo||'compleanno']} ${esc(r.nome)}${a?` · ${a} anni`:''}</span><span class="s">${esc(new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long'}).format(new Date(d+'T12:00')))} · ${n===0?'oggi':n===1?'domani':'tra '+n+' gg'}</span></button>`;}).join(''):'<p class="empty-s">Nessuna ricorrenza: aggiungi il primo compleanno.</p>'}</div>
    <div class="mf"><span class="sp"></span><button class="btn pri" id="ric-new" type="button">${ico('plus')}Aggiungi</button></div>`);
  $('#ric-l').onclick=e=>{const b=e.target.closest('[data-ri]');if(b)ricModal(L[+b.dataset.ri].r);};$('#ric-new').onclick=()=>ricModal(null);}
function ricModal(r){const isNew=!r;const d=r?{...r}:{id:uid(),nome:'',d:'',tipo:'compleanno',prima:1};const yy=d.d&&+d.d.slice(0,4)>1900?d.d.slice(0,4):'';
  openModal(`<div class="mh"><h2>${isNew?'Nuova ricorrenza':'Ricorrenza'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <form class="form" id="rf"><label class="f full"><span>Chi o cosa</span><input name="nome" maxlength="80" value="${esc(d.nome)}" placeholder="Es. Mamma, Anniversario con Giulia" autofocus required></label>
    <div class="f full"><span>Tipo</span><div class="pick">${Object.entries({compleanno:'🎂 Compleanno',anniversario:'💍 Anniversario',altro:'📌 Altro'}).map(([k,l])=>`<label><input type="radio" name="tipo" value="${k}" ${d.tipo===k?'checked':''}><b>${l}</b></label>`).join('')}</div></div>
    <label class="f"><span>Giorno e mese</span><input type="date" name="d" value="${esc(d.d?(yy||'2000')+d.d.slice(4):'')}" required></label>
    <label class="f"><span>Anno <em class="mut" style="font-style:normal;font-weight:400">(se lo sai, per gli anni)</em></span><input name="y" inputmode="numeric" maxlength="4" value="${esc(yy)}" placeholder="Es. 1965"></label>
    <label class="f full"><span>Avvisami anche</span><select name="prima">${[[0,'Solo il giorno stesso'],[1,'Il giorno prima'],[3,'3 giorni prima'],[7,'Una settimana prima']].map(([v,l])=>`<option value="${v}" ${(+d.prima||0)===v?'selected':''}>${l}</option>`).join('')}</select></label></form>
    <div class="mf">${isNew?'':'<button class="btn ghost danger" id="rf-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="rf-ok" type="button">Salva</button></div>`);
  $('#rf-ok').onclick=async()=>{const f=new FormData($('#rf')),nome=String(f.get('nome')||'').trim(),dd=String(f.get('d')||''),y=String(f.get('y')||'').trim();
    if(!nome||!dd){toast('Scrivi il nome e scegli il giorno','err');return;}
    const full=(/^\d{4}$/.test(y)&&+y>1900?y:'0000')+dd.slice(4);
    await put('ricorrenze/'+d.id,{nome,d:full,tipo:String(f.get('tipo')||'compleanno'),prima:+f.get('prima')||0,upd:Date.now()});closeModal();toast('Ricorrenza salvata','ok');};
  const del=$('#rf-del');if(del)del.onclick=async()=>{if(!armed(del))return;closeModal();await dropUndo('ricorrenze/'+d.id,'Ricorrenza eliminata');};
}
SUBS.ricorrenze=()=>{if(S.view==='oggi')renderOggi();if(S.view==='calendario')renderCal();};

/* ================= STATISTICHE DEI TICKET ================= */
function ticketStats(){const T=S.tickets,now=Date.now(),wk=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getTime();};
  const W=[];const w0=wk(now);for(let i=11;i>=0;i--){const st=w0-i*7*864e5;W.push({st,done:T.filter(t=>t.doneAt&&t.doneAt>=st&&t.doneAt<st+7*864e5).length,made:T.filter(t=>t.created>=st&&t.created<st+7*864e5).length});}
  const mx=Math.max(1,...W.map(w=>Math.max(w.done,w.made)));
  const open=T.filter(t=>t.status!=='fatto'),done=T.filter(t=>t.status==='fatto'&&t.doneAt&&t.created);
  const avg=done.length?done.reduce((s,t)=>s+(t.doneAt-t.created),0)/done.length/864e5:0;
  const m30=T.filter(t=>t.doneAt&&now-t.doneAt<30*864e5).length,late=open.filter(t=>t.due&&daysTo(t.due)<0).length,onTime=done.filter(t=>t.due).length?Math.round(done.filter(t=>t.due&&isoDay(new Date(t.doneAt))<=t.due).length/done.filter(t=>t.due).length*100):null;
  const cats={};for(const t of open){const k=t.cat||'Senza categoria';cats[k]=(cats[k]||0)+1;}const cmx=Math.max(1,...Object.values(cats));
  const oldest=open.slice().sort((a,b)=>a.created-b.created).slice(0,3);
  const day=[0,0,0,0,0,0,0];for(const t of T)if(t.doneAt)day[(new Date(t.doneAt).getDay()+6)%7]++;const dmx=Math.max(1,...day),best=day.indexOf(Math.max(...day));
  openModal(`<div class="mh"><h2>${ico('chart')} Statistiche</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <div class="st-k"><div><b>${m30}</b><small>completati in 30 giorni</small></div><div><b>${avg?avg<1?'<1':Math.round(avg):'–'}</b><small>giorni in media per chiuderne uno</small></div><div><b>${onTime!=null?onTime+'%':'–'}</b><small>chiusi entro la scadenza</small></div><div><b class="${late?'bad':''}">${late}</b><small>scaduti adesso</small></div></div>
    <h3 class="st-h">Ultime 12 settimane <span class="st-leg"><i class="a"></i>completati <i class="b"></i>creati</span></h3>
    <div class="st-bars">${W.map((w,i)=>`<div class="st-c" title="Settimana del ${fmtDate(w.st)}: ${w.done} completati, ${w.made} creati"><div class="st-p"><i class="b" style="height:${w.made/mx*100}%"></i><i class="a" style="height:${w.done/mx*100}%;animation-delay:${i*35}ms"></i></div><small>${i===11?'ora':new Date(w.st).getDate()}</small></div>`).join('')}</div>
    <h3 class="st-h">Aperti per categoria</h3>
    <div class="st-cat">${Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,n])=>{const c=catOf('tcats',k);return `<div><span>${esc(k)}</span><i style="--w:${n/cmx*100}%;--c:${esc(c?c.c:'#9a9aa3')}"></i><b>${n}</b></div>`;}).join('')||'<p class="mini">Nessun ticket aperto 🎉</p>'}</div>
    <h3 class="st-h">Il giorno in cui chiudi di più: <b style="color:#3dff9a">${['lunedì','martedì','mercoledì','giovedì','venerdì','sabato','domenica'][best]}</b></h3>
    <div class="st-dow">${day.map((n,i)=>`<div><i style="height:${n/dmx*100}%"></i><small>${'LMMGVSD'[i]}</small></div>`).join('')}</div>
    ${oldest.length?`<h3 class="st-h">Aperti da più tempo</h3><div class="rows">${oldest.map(t=>`<button class="rowi" data-sto="${esc(t.id)}" style="--c:${URG[t.urg||2].c}" type="button"><span class="dot"></span><span class="t">${esc(t.title)}</span><span class="s">da ${Math.round((now-t.created)/864e5)} giorni</span></button>`).join('')}</div>`:''}`);
  DLG.querySelectorAll('[data-sto]').forEach(b=>b.onclick=()=>{const t=S.tickets.find(x=>x.id===b.dataset.sto);if(t)ticketModal(t);});
}
$('#t-statsb').onclick=()=>ticketStats();

/* ================= NOTIFICHE ================= */
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let SWR=null;
if('serviceWorker' in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('sw.js',{scope:'./'}).then(r=>{SWR=r;}).catch(()=>{});}
try{if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});}catch(e){}
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
const sha=async s=>b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const notifCfg=()=>({on:true,...((S.cfg&&S.cfg.notify)||{})});
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const myPushId=()=>{try{return localStorage.getItem('capri-push-id')||'';}catch(e){return'';}};
const pushOnHere=()=>pushSupported()&&Notification.permission==='granted'&&!!myPushId()&&CACHE.push&&CACHE.push.has(myPushId());
async function vapidKeys(){
  const m=CACHE.pushkeys&&CACHE.pushkeys.get('vapid');
  if(m&&m.publicKey&&m.privateKey)return m;
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const pub=b64u(await crypto.subtle.exportKey('raw',kp.publicKey));
  const jwk=await crypto.subtle.exportKey('jwk',kp.privateKey);
  const k={publicKey:pub,privateKey:jwk.d,subject:'mailto:'+(EMAIL||'capri@example.com'),created:Date.now()};
  await put('pushkeys/vapid',k);return k;
}
async function swReady(){if(SWR)return SWR;return Promise.race([navigator.serviceWorker.ready,sleep(8000).then(()=>{throw new Error('service worker non pronto');})]);}
async function enableNotif(){
  if(!pushSupported()){toast(isIOS&&!standalone()?'Su iPhone le notifiche funzionano solo aprendo Capri dall\'icona nella schermata Home.':'Questo browser non supporta le notifiche push.','err');return false;}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('Permesso non concesso. Puoi attivarlo da Impostazioni → Notifiche → Capri.','err');return false;}
  try{
    const reg=await swReady();const k=await vapidKeys();
    let sub=await reg.pushManager.getSubscription();
    if(sub){const cur=sub.options&&sub.options.applicationServerKey?b64u(sub.options.applicationServerKey):null;if(cur&&cur!==k.publicKey){await sub.unsubscribe();sub=null;}}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub64(k.publicKey)});
    const j=sub.toJSON();const id=(await sha(j.endpoint)).slice(0,24);
    await put('push/'+id,{sub:j,dev:isIOS?'iPhone':(navigator.userAgentData&&navigator.userAgentData.platform)||'Browser',at:Date.now()});
    try{localStorage.setItem('capri-push-id',id);}catch(e){}
    {const cur=(S.cfg&&S.cfg.notify)||{};if(cur.on===false)await put('config/main',{...(S.cfg||{}),notify:{...cur,on:true}});}
    return true;
  }catch(e){toast('Attivazione non riuscita: '+errMsg(e),'err');return false;}
}
async function disableNotif(){
  try{const reg=await swReady();const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();}catch(e){}
  const id=myPushId();if(id)await drop('push/'+id);try{localStorage.removeItem('capri-push-id');}catch(e){}
}
const DAYS=['L','M','M','G','V','S','D'];
const notifData=()=>({tickets:S.tickets,abb:S.abb,spese:S.spese,diary:S.diary,habits:hList(),cfg:{name:cfg().name,scats:cfg().scats,sbudget:cfg().sbudget}});
function previewDigest(){const sl=CapriDigest.slots(notifCfg())[0];return CapriDigest.forSlot(sl,notifData(),new Date());}
async function testNotif(slot){
  const sl=slot||CapriDigest.slots(notifCfg())[0];
  const p=CapriDigest.forSlot(sl,notifData(),new Date())||{title:'Capri',body:'Oggi questa notifica non partirebbe: non c\'è niente da segnalare ✨'};
  try{const reg=await swReady();await reg.showNotification(p.title,{body:p.body,icon:'icon-192.png',badge:'badge-96.png',tag:'capri-test-'+(sl.id||''),data:{url:p.url||'./#oggi'}});toast('Anteprima inviata','ok');}
  catch(e){toast('Anteprima non riuscita: '+errMsg(e),'err');}
}
function notifModal(){
  const on=pushOnHere(),devs=CACHE.push?CACHE.push.size:0,needInstall=isIOS&&!standalone();
  let list=clone(CapriDigest.slots(notifCfg())).map((x,i)=>({id:x.id||('s'+(i+1)),h:+x.h||0,kind:x.kind||'riepilogo',days:Array.isArray(x.days)?x.days:CapriDigest.ALL.slice(),title:x.title||'',text:x.text||''}));
  let sel=0;
  openModal(`<div class="mh"><h2>Notifiche</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">Decidi quante notifiche ricevere, a che ora, in quali giorni e cosa devono dirti. Le notifiche con i ticket o le scadenze partono solo se c'è qualcosa da segnalare.</p>
  ${needInstall?`<div class="note-box" style="margin-bottom:14px;border-color:var(--u2)"><b>Prima un passaggio su iPhone</b><br>Le notifiche funzionano solo dall'app installata: in Safari tocca Condividi → “Aggiungi alla schermata Home”, poi apri Capri dall'icona e torna qui.</div>`:''}
  <div id="sl-list" class="slots"></div>
  <button class="btn ghost sm" id="sl-add" type="button" style="margin-top:10px">${ico('plus')}Aggiungi una notifica</button>
  <h3 style="margin:20px 0 8px;font-size:15px">Anteprima</h3>
  <div class="notif-prev" id="sl-prev"></div>
  <p class="mini" style="margin-top:10px">${on?'✅ Attive su questo dispositivo.':'Non ancora attive su questo dispositivo.'}${devs?` Dispositivi iscritti: ${devs}.`:''} Possono arrivare con qualche minuto di ritardo rispetto all'ora scelta.</p>
  <div class="mf">${on?'<button class="btn danger" id="nt-off" type="button">Disattiva qui</button><button class="btn ghost" id="nt-test" type="button">Prova sul telefono</button>':''}<span class="sp"></span><button class="btn pri" id="nt-on" type="button">${on?'Salva':'Salva e attiva'}</button></div>`,{wide:true});
  const kindOpts=k=>Object.entries(CapriDigest.KINDS).map(([v,n])=>`<option value="${v}" ${k===v?'selected':''}>${esc(n)}</option>`).join('');
  const drawPrev=()=>{const sl=list[sel]||list[0];const el=$('#sl-prev');if(!el)return;if(!sl){el.innerHTML='<p class="mini" style="margin:0">Nessuna notifica impostata: non riceverai niente.</p>';return;}
    const p=CapriDigest.forSlot(sl,notifData(),new Date());
    el.innerHTML=`<div class="np-app"><svg><use href="#i-logo"/></svg><span>CAPRI</span><small>${String(sl.h).padStart(2,'0')}:00</small></div>`+(p?`<b>${esc(p.title)}</b><p>${esc(p.body)}</p>`:`<p class="mini" style="margin:0">Oggi questa non partirebbe: non c'è niente da segnalare ✨</p>`);};
  const draw=()=>{
    $('#sl-list').innerHTML=list.map((x,i)=>`<div class="slot${i===sel?' on':''}" data-i="${i}">
      <div class="sl-top"><select class="sl-h" aria-label="Ora">${Array.from({length:24},(_,h)=>`<option value="${h}" ${x.h===h?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('')}</select>
      <select class="sl-k" aria-label="Contenuto">${kindOpts(x.kind)}</select>
      <button class="btn sm ghost sl-del" type="button" aria-label="Elimina questa notifica">×</button></div>
      <div class="sl-days" role="group" aria-label="Giorni">${DAYS.map((d,j)=>`<button type="button" class="${x.days.includes(j)?'on':''}" data-d="${j}" aria-pressed="${x.days.includes(j)}">${d}</button>`).join('')}</div>
      ${x.kind==='custom'?`<div class="sl-c"><input class="sl-t" maxlength="60" placeholder="Titolo, es. 💧 Pausa acqua" value="${esc(x.title)}"><input class="sl-x" maxlength="160" placeholder="Testo, es. Bevi un bicchiere d'acqua" value="${esc(x.text)}"></div>`:''}
    </div>`).join('')||'<p class="mini">Nessuna notifica. Aggiungine una qui sotto.</p>';
    $('#sl-add').hidden=list.length>=8;drawPrev();
  };
  draw();
  const row=e=>{const r=e.target.closest('.slot');return r?+r.dataset.i:-1;};
  $('#sl-list').addEventListener('change',e=>{const i=row(e);if(i<0)return;sel=i;const x=list[i];
    if(e.target.classList.contains('sl-h'))x.h=+e.target.value;
    if(e.target.classList.contains('sl-k')){x.kind=e.target.value;draw();return;}
    drawPrev();$$('#sl-list .slot').forEach((r,j)=>r.classList.toggle('on',j===sel));});
  $('#sl-list').addEventListener('input',e=>{const i=row(e);if(i<0)return;sel=i;const x=list[i];if(e.target.classList.contains('sl-t'))x.title=e.target.value;if(e.target.classList.contains('sl-x'))x.text=e.target.value;drawPrev();});
  $('#sl-list').addEventListener('click',e=>{const i=row(e);if(i<0)return;
    if(e.target.closest('.sl-del')){list.splice(i,1);sel=Math.max(0,Math.min(sel,list.length-1));draw();return;}
    const d=e.target.closest('[data-d]');if(d){const x=list[i],j=+d.dataset.d;x.days=x.days.includes(j)?x.days.filter(k=>k!==j):[...x.days,j].sort();if(!x.days.length){x.days=[j];toast('Serve almeno un giorno','err');}}
    if(sel!==i||d){sel=i;draw();}});
  $('#sl-add').onclick=()=>{const used=new Set(list.map(x=>x.h));let h=[8,13,18,21,10,15,20,12].find(v=>!used.has(v));if(h===undefined)h=9;list.push({id:'s'+uid().slice(-6),h,kind:list.length?'custom':'riepilogo',days:CapriDigest.ALL.slice(),title:'',text:''});sel=list.length-1;draw();};
  const saveCfg=async()=>{
    for(const x of list)if(x.kind==='custom'&&!x.title.trim()&&!x.text.trim()){toast('Scrivi il testo del messaggio personale','err');return false;}
    list.sort((a,b)=>a.h-b.h);
    await put('config/main',{...(S.cfg||{}),notify:{...notifCfg(),on:true,weeklyAdded:true,slots:list.map(x=>({id:x.id,h:x.h,kind:x.kind,days:x.days,...(x.kind==='custom'?{title:x.title.trim(),text:x.text.trim()}:{})}))}});
    return true;
  };
  $('#nt-on').onclick=async()=>{const b=$('#nt-on');b.disabled=true;if(!await saveCfg()){b.disabled=false;return;}
    if(!on){b.textContent='Attivazione…';const ok=await enableNotif();if(ok){toast('Notifiche attive ✨','ok');closeModal();setTimeout(()=>testNotif(list[0]),400);renderOggi();return;}b.disabled=false;b.textContent='Salva e attiva';return;}
    closeModal();toast('Notifiche salvate','ok');};
  const t=$('#nt-test');if(t)t.onclick=()=>testNotif(list[sel]||list[0]);
  const off=$('#nt-off');if(off)off.onclick=async()=>{if(!armed(off))return;await disableNotif();closeModal();toast('Notifiche disattivate su questo dispositivo','ok');renderOggi();};
}

/* ================= DIARY ================= */
S.diary=[];S.df={cat:'',q:'',tag:''};
const dcatCol=n=>(cfg().dcats.find(c=>c.n===n)||{}).c||'#9a9aa3';
function inl(s){return s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');}
const DEV_CAT='Sviluppo Capri'; // categoria del Diary con le spiegazioni passo passo delle modifiche (docs/diario/)
function md(t){
  return String(t||'').split('```').map((b,i)=>{
    if(i%2)return`<pre><code>${esc(b.replace(/^[\w-]*\n/,'').replace(/\n$/,''))}</code></pre>`;
    let out='',list='';
    for(const l of esc(b).split('\n')){
      const m=l.match(/^\s*[-*•]\s+(.*)$/),o=!m&&l.match(/^\s*\d{1,3}[.)]\s+(.*)$/);
      if(m||o){const t=m?'ul':'ol';if(list!==t){if(list)out+=`</${list}>`;out+=`<${t}>`;list=t;}out+='<li>'+inl((m||o)[1])+'</li>';continue;}
      if(list){out+=`</${list}>`;list='';}
      const h=l.match(/^#{1,3}\s+(.*)$/);
      if(h){out+='<h4>'+inl(h[1])+'</h4>';continue;}
      if(l.trim())out+='<p>'+inl(l)+'</p>';
    }
    if(list)out+=`</${list}>`;return out;
  }).join('');
}
const dTags=x=>(x.tags||[]).filter(Boolean);
function dStreak(){
  const days=new Set(S.diary.map(x=>x.date).filter(Boolean));let n=0;const d=new Date();
  if(!days.has(isoDay(d)))d.setDate(d.getDate()-1);
  while(days.has(isoDay(d))){n++;d.setDate(d.getDate()-1);}
  return n;
}
function dFiltered(){
  const f=S.df;let a=S.diary.slice();
  if(f.cat)a=a.filter(x=>x.cat===f.cat);
  if(f.tag)a=a.filter(x=>dTags(x).includes(f.tag));
  if(f.q){const q=f.q.toLowerCase();a=a.filter(x=>[x.title,x.body,x.cat,...dTags(x)].join(' ').toLowerCase().includes(q));}
  return a.sort((x,y)=>(!!y.pin-!!x.pin)||String(y.date||'').localeCompare(String(x.date||''))||(y.created||0)-(x.created||0));
}
/* anteprima della card: la card mostra al massimo 240 px, quindi preparo solo l'inizio del testo (le pagine lunghe del diario
   dello sviluppo facevano costruire e impaginare decine di migliaia di caratteri invisibili) */
function dyPrev(b){b=String(b||'');if(b.length<=900)return b;const L=b.split('\n'),out=[];let n=0;
  for(const l of L){out.push(l);n+=l.length+1;if(n>900)break;}
  if(out.filter(l=>/^\s*```/.test(l)).length%2)out.push('```');return out.join('\n');}
function dyCard(x){
  const c=dcatCol(x.cat),tags=dTags(x);
  return`<article class="dy" style="--c:${esc(c)}" data-did="${esc(x.id)}" tabindex="0">
    <div class="dy-h">${x.cat?`<span class="chip" style="--c:${esc(c)}">${esc(x.cat)}</span>`:''}<time>${fmtDate(x.date)}</time>${x.pin?'<span class="pin" title="Fissato">●</span>':''}</div>
    <h3>${esc(x.title||'Senza titolo')}</h3>
    ${x.body?`<div class="dy-body md">${md(dyPrev(x.body))}</div>`:''}
    ${tags.length?`<div class="dy-tags">${tags.map(t=>`<button class="tag" type="button" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>`:''}
  </article>`;
}
function renderDiary(){
  const all=S.diary,now=new Date(),wk=new Date(now);wk.setDate(now.getDate()-6);const wks=isoDay(wk);
  const week=all.filter(x=>String(x.date||'')>=wks).length,streak=dStreak();
  const used=new Set(all.map(x=>x.cat).filter(Boolean)).size;
  $('#dy-stats').innerHTML=[[all.length,'Appunti in totale','var(--dy)'],[week,'Negli ultimi 7 giorni','#fff'],[streak,streak===1?'Giorno di fila':'Giorni di fila','var(--cpg)'],[used,'Categorie usate','var(--mut)']].map(([n,l,c])=>`<div class="stat static" style="--c:${c}"><b>${n}</b><span>${l}</span></div>`).join('');
  const last=all.slice().sort((a,b)=>(b.created||0)-(a.created||0))[0];
  $('#dy-sum').innerHTML=all.length?`${week?`Negli ultimi 7 giorni hai annotato <b>${week} ${plural(week,'cosa','cose')}</b>.`:'Questa settimana non hai ancora annotato niente.'}${last?` L'ultima: <b>${esc(last.title||'senza titolo')}</b>${last.cat?` in ${esc(last.cat)}`:''}.`:''}`:'Annota quello che impari al lavoro: comandi, procedure, consigli, errori da non ripetere. Tutto diviso per macrocategorie e sempre ricercabile.';
  const counts=new Map();all.forEach(x=>counts.set(x.cat||'',(counts.get(x.cat||'')||0)+1));
  const cats=cfg().dcats.slice();for(const k of counts.keys())if(k&&!cats.some(c=>c.n===k))cats.push({n:k,c:'#9a9aa3'});
  $('#dy-cats').innerHTML=`<button class="dc${!S.df.cat?' on':''}" data-dc="" style="--c:var(--dy)"><i></i><span>Tutte</span><b>${all.length}</b></button>`+cats.map(c=>`<button class="dc${S.df.cat===c.n?' on':''}" data-dc="${esc(c.n)}" style="--c:${esc(c.c)}"><i></i><span>${esc(c.n)}</span><b>${counts.get(c.n)||0}</b></button>`).join('')+`<button class="dc dc-m" id="dy-cm" type="button">${ico('tag')}<span>Gestisci categorie</span></button>`;
  $('#dy-tagf').innerHTML=S.df.tag?`<button class="tag on" type="button" data-untag>#${esc(S.df.tag)} ×</button>`:'';
  if(!S.ready)return;
  const list=dFiltered();const g=$('#dy-list');
  if(!list.length){g.innerHTML=all.length?`<div class="empty">${emptyBot('search')}<b>Nessun appunto trovato</b>Cambia categoria o ricerca.</div>`:`<div class="empty">${emptyBot('book')}<b>Il diario è vuoto</b>Scrivi la prima cosa che hai imparato oggi.<button class="btn pri sm" type="button" data-empty="diary">Nuovo appunto</button></div>`;return;}
  let cur='';const parts=[];
  const pins=list.filter(x=>x.pin),rest=list.filter(x=>!x.pin);
  pins.forEach((x,i)=>parts.push((i?'':`<h2 class="dy-m">Fissati</h2>`)+dyCard(x)));
  for(const x of rest){const m=String(x.date||'').slice(0,7);let h='';if(m&&m!==cur){cur=m;h=`<h2 class="dy-m">${esc(monthLabel(m))}</h2>`;}parts.push(h+dyCard(x));}
  /* giro 17: si disegnano i primi 12 appunti, gli altri arrivano a blocchi di 12 quando ti avvicini alla fine (1500 px prima):
     aprire il Diary non costruisce più decine di appunti lunghi che non vedi */
  DYL.parts=parts;DYL.i=Math.min(parts.length,12);g.innerHTML=parts.slice(0,DYL.i).join('');dySent();
}
const DYL={parts:[],i:0,io:null};
function dyMore(n){if(DYL.i>=DYL.parts.length)return false;const e=Math.min(DYL.parts.length,DYL.i+n),s=$('#dy-more');const h=DYL.parts.slice(DYL.i,e).join('');DYL.i=e;
  if(s)s.insertAdjacentHTML('beforebegin',h);else $('#dy-list').insertAdjacentHTML('beforeend',h);dySent();return true;}
/* per tornare a un punto lontano (scorrimento ricordato): aggiunge blocchi finché la pagina è abbastanza lunga */
function dyFill(y){let k=0;while(k++<40&&document.documentElement.scrollHeight<y+innerHeight*2&&dyMore(12));}
function dySent(){const g=$('#dy-list');let s=$('#dy-more');if(DYL.i>=DYL.parts.length){if(s)s.remove();return;}
  if(!s){s=document.createElement('div');s.id='dy-more';s.className='dy-more';s.setAttribute('aria-hidden','true');}g.append(s);
  if(!('IntersectionObserver' in window)){dyMore(DYL.parts.length);return;}
  if(!DYL.io)DYL.io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))dyMore(12);},{rootMargin:'1500px 0px'});DYL.io.disconnect();DYL.io.observe(s);}
$('#dy-cats').addEventListener('click',e=>{if(e.target.closest('#dy-cm')){catManager('dcats');return;}const b=e.target.closest('[data-dc]');if(!b)return;S.df.cat=b.dataset.dc;renderDiary();});
$('#dy-q').addEventListener('input',e=>{S.df.q=e.target.value.trim();renderDiary();});
$('#dy-tagf').addEventListener('click',e=>{if(e.target.closest('[data-untag]')){S.df.tag='';renderDiary();}});
$('#dy-list').addEventListener('click',e=>{
  const t=e.target.closest('[data-tag]');if(t){e.stopPropagation();S.df.tag=t.dataset.tag;renderDiary();scrollTo(0,0);return;}
  if(e.target.closest('a'))return;
  const c=e.target.closest('[data-did]');if(!c)return;const x=S.diary.find(y=>y.id===c.dataset.did);if(x)diaryModal(x);
});
$('#dy-list').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.did){const x=S.diary.find(y=>y.id===e.target.dataset.did);if(x)diaryModal(x);}});
/* esporta il Diary (quello che vedi, con i filtri) in un file Markdown */
function diaryExport(){const L=dFiltered().slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));if(!L.length){toast('Niente da esportare','err');return;}
  const txt=`# Diary\n\nEsportato il ${fmtDate(Date.now())} · ${L.length} ${plural(L.length,'appunto','appunti')}\n\n`+L.map(x=>`## ${x.title||'Appunto'}\n\n_${fmtDate(x.date)}${x.cat?' · '+x.cat:''}${(x.tags||[]).length?' · '+x.tags.map(t=>'#'+t).join(' '):''}_\n\n${x.body||''}\n`).join('\n---\n\n');
  saveBlob(`diary-${isoDay()}.md`,new Blob([txt],{type:'text/markdown;charset=utf-8'}));toast('Diary esportato','ok');}
$('#dy-exp').onclick=()=>diaryExport();
$('#dy-new').onclick=()=>diaryModal(null);
function diaryModal(x){
  const isNew=!x;
  const d=x?clone(x):{id:uid(),title:'',body:'',cat:'',tags:[],date:isoDay(),pin:false,created:Date.now()};
  d.tags=d.tags||[];const orig=JSON.stringify(body(d));let deleted=false;
  const cats=cfg().dcats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  const allTags=[...new Set(S.diary.flatMap(dTags))].sort();
  openModal(`<div class="mh"><h2>${isNew?'Nuovo appunto':'Appunto'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div style="display:grid;gap:14px">
    <input id="dm-title" placeholder="Cosa hai imparato? Es. Come si fa il rebase su Git" value="${esc(d.title)}" maxlength="160" style="font-size:20px;font-weight:700" ${isNew?'autofocus':''} aria-label="Titolo">
    <div class="f"><span>Macrocategoria</span><div class="chips" id="dm-cat">${cats.map(c=>`<label style="--c:${esc(c.c)}"><input type="radio" name="dcat" value="${esc(c.n)}" ${c.n===d.cat?'checked':''}><b>${esc(c.n)}</b></label>`).join('')}</div></div>
    <div class="form"><label class="f"><span>Data</span><input type="date" id="dm-date" value="${esc(d.date||isoDay())}"></label>
      <label class="f two"><span>Tag (separati da virgola)</span><input id="dm-tags" list="dm-tl" value="${esc(d.tags.join(', '))}" placeholder="es. git, excel, cliente-rossi"><datalist id="dm-tl">${allTags.map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label></div>
    <div class="seg" id="dm-mode" style="justify-self:start"><button data-v="w" type="button" class="on">Scrivi</button><button data-v="p" type="button">Anteprima</button></div>
    <textarea id="dm-body" rows="12" placeholder="Scrivi qui i dettagli. Puoi usare **grassetto**, \`codice\`, elenchi con - e blocchi di codice tra \`\`\`">${esc(d.body)}</textarea>
    <div id="dm-prev" class="md dy-prev" hidden></div>
    ${AI.ok?'<div class="nm-tools" style="margin-top:-4px"><span id="dm-ia" style="display:contents"></span><button class="btn sm ghost ia-b" id="dm-tagia" type="button">✦ Suggerisci tag</button></div>':''}
    <label class="f row"><input type="checkbox" id="dm-pin" ${d.pin?'checked':''}><span>Fissa in alto</span></label>
  </div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="dm-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`,{wide:true,close:()=>{if(!deleted)save();}});
  const read=()=>{d.title=$('#dm-title').value.trim();d.body=$('#dm-body').value;d.cat=(DLG.querySelector('[name=dcat]:checked')||{}).value||'';d.date=$('#dm-date').value||isoDay();
    d.tags=[...new Set($('#dm-tags').value.split(',').map(t=>t.trim().replace(/^#/,'').toLowerCase()).filter(Boolean))];d.pin=$('#dm-pin').checked;};
  iaTextTools($('#dm-body'),$('#dm-ia'));
  const tgb=$('#dm-tagia');if(tgb)tgb.onclick=async()=>{const t=($('#dm-title').value+'\n'+$('#dm-body').value).trim();if(t.length<15){toast('Scrivi prima l\'appunto','err');return;}const j=await iaDo(tgb,'tag',t);if(!j||!j.tag||!j.tag.length)return;
    const cur=$('#dm-tags').value.split(',').map(x=>x.trim()).filter(Boolean);$('#dm-tags').value=[...new Set(cur.concat(j.tag))].join(', ');toast('Tag suggeriti: '+j.tag.join(', '),'ok');};
  $('#dm-mode').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('#dm-mode button').forEach(x=>x.classList.toggle('on',x===b));const p=b.dataset.v==='p';
    if(p){$('#dm-prev').innerHTML=md($('#dm-body').value)||'<p class="mini">Niente da mostrare.</p>';}$('#dm-body').hidden=p;$('#dm-prev').hidden=!p;});
  $('#dm-mode').addEventListener('click',()=>DLG.classList.toggle('dm-read',!!(d.cat===DEV_CAT&&$('#dm-body').hidden)));
  if(!isNew&&d.cat===DEV_CAT)DLG.querySelector('#dm-mode [data-v=p]').click(); // le spiegazioni dello sviluppo si aprono già da leggere: solo titolo e testo
  function save(){read();const b=body(d);if(isNew&&!b.title&&!b.body.trim())return;if(JSON.stringify(b)===orig)return;b.upd=Date.now();put('diary/'+d.id,b).then(ok=>{if(ok&&isNew)toast('Appunto salvato','ok');});}
  const del=$('#dm-del');if(del)del.onclick=async()=>{if(!armed(del))return;deleted=true;closeModal();await dropUndo('diary/'+d.id,'Appunto eliminato');};
}

/* ================= PC SVEGLIO (Screen Wake Lock) ================= */
let WL=null;
const touchOnly=()=>matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches;
const wakeWanted=()=>{try{const v=localStorage.getItem('capri-wake');return v===null?!touchOnly():v==='1';}catch(e){return!touchOnly();}};
/* senza https (es. a casa con l'indirizzo http del tablet) il browser non offre il Wake Lock: in quel caso un video muto
   e invisibile in riproduzione continua tiene acceso lo schermo (stesso trucco di NoSleep.js) */
let WV=null;
const wakeApi=()=>'wakeLock' in navigator;
function wakeVideo(on){if(!on){if(WV){WV.pause();WV.remove();WV=null;}return false;}
  if(!WV){WV=document.createElement('video');WV.src='vendor/sveglio.mp4';WV.muted=true;WV.loop=true;WV.playsInline=true;WV.setAttribute('playsinline','');WV.setAttribute('aria-hidden','true');
    WV.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';document.body.append(WV);
    WV.addEventListener('timeupdate',()=>{if(WV&&WV.currentTime>3)WV.currentTime=0.1;});}
  const p=WV.play();if(p&&p.catch)p.catch(()=>{});return !WV.paused;}
const wakeActive=()=>!!(WL&&!WL.released)||!!(WV&&!WV.paused);
function paintWake(){const on=wakeActive();document.body.classList.toggle('awake',on);const b=$('.brand');if(b)b.title=on?'Capri sta tenendo sveglio il computer':'';}
async function wakeOn(){
  if(!wakeWanted()||document.visibilityState!=='visible'||wakeActive()){paintWake();return;}
  if(wakeApi()){try{WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',paintWake);}catch(e){WL=null;}}
  if(!WL)wakeVideo(true);
  paintWake();
}
async function wakeOff(){try{if(WL)await WL.release();}catch(e){}WL=null;wakeVideo(false);paintWake();}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wakeOn();});
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(wakeWanted()&&!wakeActive())wakeOn();},{passive:true}));
setInterval(()=>{if(wakeWanted()&&document.visibilityState==='visible'&&!wakeActive())wakeOn();},30000);
wakeOn();

/* ================= MUSICA: player per i brani del PC ================= */
/* SHA-256 e HMAC sincroni: le firme si calcolano subito, così su iPhone il tocco avvia l'audio senza attese */
const SHA_K=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
function sha256(bytes){
  const l=bytes.length,n=((l+9+63)>>6)<<6,m=new Uint8Array(n);m.set(bytes);m[l]=0x80;const dv=new DataView(m.buffer);dv.setUint32(n-4,l*8>>>0);dv.setUint32(n-8,Math.floor(l/0x20000000));
  const H=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),W=new Uint32Array(64),r=(x,k)=>(x>>>k)|(x<<(32-k));
  for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)W[i]=dv.getUint32(o+i*4);
    for(let i=16;i<64;i++){const a=W[i-15],b=W[i-2];W[i]=(W[i-16]+(r(a,7)^r(a,18)^(a>>>3))+W[i-7]+(r(b,17)^r(b,19)^(b>>>10)))>>>0;}
    let [a,b,c,d,e,f,g,h]=H;
    for(let i=0;i<64;i++){const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+SHA_K[i]+W[i])>>>0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
    H[0]+=a;H[1]+=b;H[2]+=c;H[3]+=d;H[4]+=e;H[5]+=f;H[6]+=g;H[7]+=h;}
  const out=new Uint8Array(32),ov=new DataView(out.buffer);H.forEach((v,i)=>ov.setUint32(i*4,v));return out;
}
function hmac256(key,msg){const enc=new TextEncoder();let k=enc.encode(key);if(k.length>64)k=sha256(k);const kb=new Uint8Array(64);kb.set(k);
  const ip=kb.map(x=>x^0x36),op=kb.map(x=>x^0x5c),m=enc.encode(msg),a=new Uint8Array(64+m.length);a.set(ip);a.set(m,64);const ih=sha256(a),b=new Uint8Array(96);b.set(op);b.set(ih,64);return sha256(b);}

const REC={on:false,id:null,pos:0,n:0,t:null,toast:false};
const MU={sort:(()=>{try{return localStorage.getItem('capri-mu-sort')||'artista'}catch(e){return 'artista'}})(),per:(()=>{try{return localStorage.getItem('capri-mu-per')||'tutto'}catch(e){return 'tutto'}})(),tab:'brani',q:'',sel:null,lib:[],by:{},libAt:0,libHost:'',limit:200,queue:[],orig:[],qi:-1,shuffle:false,repeat:'off',from:'',errs:0,sigs:new Map(),lists:{},reach:null,err:'',seeking:false,stKey:''};
const AU=new Audio();AU.preload='metadata';
let MACT=[];
const muDoc=id=>(CACHE.music&&CACHE.music.get(id))||null;
const muHost=()=>muDoc('host');
const muKey=()=>{const d=muDoc('key');return d&&d.key&&d.key.length>=32?d.key:'';};
const muOnline=()=>{const h=muHost();if(!(h&&h.url))return false;if(LOCAL)return MU.reach!==false&&navigator.onLine!==false&&Date.now()-(+h.at||0)<30*6e4;return Date.now()-(+h.at||0)<150000&&MU.reach!==false;};
if(LOCAL)document.addEventListener('visibilitychange',()=>{if(!document.hidden&&MU.reach===false){MU.reach=null;mUI();}});
const muLikes=()=>new Set((muDoc('likes')||{}).ids||[]);
const muPls=()=>[...((CACHE.playlists||new Map()).entries())].map(([id,d])=>({...d,id})).sort((a,b)=>(a.created||0)-(b.created||0));
const fmtDur=s=>{s=Math.max(0,Math.round(+s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`;};
const norm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function muSig(what){const k=muKey();if(!k)return'';const e=Math.ceil(Date.now()/1000/21600)*21600+21600,ck=what+'.'+e;
  let q=MU.sigs.get(ck);if(!q){q=`e=${e}&s=${b64u(hmac256(k,ck).buffer).slice(0,32)}`;if(MU.sigs.size>4000)MU.sigs.clear();MU.sigs.set(ck,q);}return q;}
function muUrl(kind,id){const h=muHost();if(!h||!h.url)return'';const q=muSig(id?kind+'.'+id:kind);return q?`${h.url}/${id?kind+'/'+id:kind}?${q}`:'';}
const muDeleted=()=>((muDoc('deleted')||{}).ids)||{};
/* ritocco solo per come si vede (i dati e i file restano uguali): «Artista - Titolo [Video]» → «Titolo», «A;B» → «A, B» */
const MU_JUNK=/\s*[\(\[](?:official[^\)\]]*|video(?: ufficiale)?|audio(?: ufficiale)?|lyrics?(?: video)?|testo|visuali[sz]er|hd|hq|4k|explicit)[\)\]]/gi;
function muTidy(t){let a=String(t.a||'').replace(/\s*;\s*/g,', ').replace(/\s*-\s*topic$/i,''),x=String(t.t||'').replace(MU_JUNK,'').trim();
  const m=a.split(/,\s*/)[0].toLowerCase();if(m&&x.toLowerCase().startsWith(m+' - '))x=x.slice(m.length+3).trim();
  x=x.replace(/\s*\[(feat\.?[^\]]*)\]/i,' ($1)');
  return x===t.t&&a===t.a?t:{...t,t:x||t.t,a:a||t.a,aa:t.aa?String(t.aa).replace(/\s*;\s*/g,', '):t.aa};}
function muSetLib(j){const gone=muDeleted();if(j.tracks!==MU.lib)MU.raw=Array.isArray(j.tracks)?j.tracks:[];const fx=((CACHE.music&&CACHE.music.get('meta'))||{}).ids||{};
  MU.lib=(MU.raw||[]).filter(t=>!gone[t.i]).map(t=>{const f=fx[t.i];return muTidy(f&&f.t?{...t,t:f.t,a:f.a||t.a,aa:'',al:f.al||t.al,y:f.y||t.y,fixed:f.src}:t);});MU.libAt=j.at||0;MU.by={};const ac={};
  const ak=t=>(t.al||'')+'\u0001'+(t.aa||t.a||'').toLowerCase();
  for(const t of MU.lib){MU.by[t.i]=t;if(t.pic&&t.al&&!ac[ak(t)])ac[ak(t)]=t.i;}
  for(const t of MU.lib)t.cv=t.pic?t.i:(t.al&&ac[ak(t)])||'';}
try{const c=JSON.parse(localStorage.getItem('capri-mlib')||'null');if(c&&c.tracks){muSetLib(c);MU.libHost=c.host||'';}}catch(e){}
async function muLoadLib(force){
  const h=muHost();if(!h||!h.url||Date.now()-(+h.at||0)>150000){if(S.view==='musica')renderMusic();return;}
  if(!force&&MU.libHost===h.url&&MU.libAt&&h.info&&h.info.lib===MU.libAt&&MU.reach)return;
  if(MU.loading)return;MU.loading=true;
  try{const r=await fetch(muUrl('library'),{cache:'no-store'});if(!r.ok)throw new Error(r.status===403?'la chiave non coincide: riscarica il programma sul PC':r.status===502?'la musica si sta avviando, riprovo…':'il dispositivo ha risposto '+r.status);
    const j=await r.json();muSetLib(j);MU.libHost=h.url;MU.reach=true;MU.err='';try{localStorage.setItem('capri-mlib',JSON.stringify({...j,host:h.url}));}catch(e){}}
  catch(e){MU.reach=false;MU.err=/fetch|network|load/i.test(errMsg(e))?'il dispositivo non risponde':errMsg(e);clearTimeout(MU.retryT);MU.retryT=setTimeout(()=>muLoadLib(true),8000);}
  MU.loading=false;if(S.view==='musica')renderMusic();mUI();
}
SUBS.music=()=>{const h=muHost(),fxk=Object.keys((((CACHE.music&&CACHE.music.get('meta'))||{}).ids)||{}).length,lk=[...muLikes()].join(),st=[muOnline(),h&&h.url,h&&h.info&&h.info.lib,muKey(),'',Object.keys(muDeleted()).join(),fxk,(((CACHE.music&&CACHE.music.get('generi'))||{}).at||0)].join('|');
  if(MU.stKey&&MU.stKey.split('|')[6]!==String(fxk)&&MU.raw)muSetLib({tracks:MU.raw,at:MU.libAt});
  /* solo i «mi piace» sono cambiati (giro 12): aggiorno i cuori al loro posto invece di ridisegnare l'elenco intero;
     ridisegno solo se stai guardando proprio «Mi piace» o la pagina delle playlist (dove c'è il conteggio) */
  if(st===MU.stKey&&lk!==MU.lkKey){MU.lkKey=lk;const L=muLikes();$$('[data-like]').forEach(b=>b.classList.toggle('liked',L.has(b.dataset.like)));
    if(S.view==='musica'&&((MU.sel&&MU.sel.k==='pl'&&MU.sel.id==='likes')||(!MU.sel&&MU.tab==='playlist')))renderMusic();mUI();return;}
  MU.lkKey=lk;
  if(st===MU.stKey){muStatus();return;}const hostChanged=!MU.stKey||MU.stKey.split('|')[1]!==String(h&&h.url);MU.stKey=st;
  if(hostChanged)MU.reach=null;muLoadLib();if(S.view==='musica')renderMusic();mUI();};
SUBS.playlists=()=>{if(S.view==='musica')renderMusic();};

/* ---------- copertine (caricate solo quando si vedono) ---------- */
const muIO='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;muIO.unobserve(e.target);muFillCover(e.target);}},{rootMargin:'300px'}):null;
/* copertine: miniature dal tablet (160 px nelle liste, 480 px nelle copertine grandi), al massimo 4 alla volta e solo 1 mentre parte un brano,
   così l'audio ha sempre la precedenza sul collegamento */
const muCvUrl=(id,w)=>{const u=muUrl('c',id);return u?u+'&w='+w:'';};
const CVQ={q:[],n:0};
/* copertine già viste (giro 10): quando un elenco si ridisegna (un «mi piace», un aggiornamento dal tablet) quelle già caricate
   tornano SUBITO, prese dalla memoria del browser, invece di ripassare dalla coda: niente più lampeggio icona → copertina */
const CVOK=new Map();
const cvW=el=>(el.offsetWidth||48)*(devicePixelRatio||1)>220?480:160;
function cvPut(el,u){const im=new Image();im.decoding='async';im.alt='';im.src=u;el.textContent='';el.append(im);}
function muFillCover(el){const id=el.dataset.cv;if(!id||el.dataset.cvd)return;el.dataset.cvd=1;CVQ.q.push(el);cvPump();}
function cvPump(){const max=MU.aLoading?1:4;
  while(CVQ.n<max&&CVQ.q.length){const el=CVQ.q.shift();if(!el.isConnected)continue;const w=cvW(el),u=muCvUrl(el.dataset.cv,w);if(!u)continue;
    CVQ.n++;const im=new Image();im.decoding='async';im.alt='';const done=()=>{CVQ.n--;cvPump();};im.onload=()=>{el.textContent='';el.append(im);CVOK.set(el.dataset.cv+'|'+w,u);if(CVOK.size>3000)CVOK.delete(CVOK.keys().next().value);done();};im.onerror=done;im.src=u;}}
/* «sto caricando»: se il brano non parte entro 0,25 s un anello gira attorno al pulsante play (mini lettore e lettore grande),
   così il tocco ha sempre una risposta anche con la rete lenta; sparisce appena il suono parte o metti in pausa */
{let bt=0;const on=()=>{clearTimeout(bt);bt=setTimeout(()=>{if(!AU.paused||MU.wantPlay)document.body.classList.add('mbuf');},250);};
  const off=()=>{clearTimeout(bt);document.body.classList.remove('mbuf');};
  AU.addEventListener('waiting',on);AU.addEventListener('loadstart',()=>{if(MU.wantPlay)on();});
  ['playing','pause','error','emptied','ended'].forEach(e=>AU.addEventListener(e,off));
  const P=AU.play.bind(AU);AU.play=function(){MU.wantPlay=true;const r=P();if(r&&r.then)r.then(()=>{MU.wantPlay=false;},()=>{MU.wantPlay=false;off();});else MU.wantPlay=false;if(AU.readyState<3)on();return r;};}
AU.addEventListener('loadstart',()=>{MU.aLoading=true;clearTimeout(MU.aLT);MU.aLT=setTimeout(()=>{MU.aLoading=false;cvPump();},6000);});
['canplay','playing','error','abort'].forEach(ev=>AU.addEventListener(ev,()=>{if(MU.aLoading){MU.aLoading=false;clearTimeout(MU.aLT);cvPump();}}));
function muCovers(root){const els=[...root.querySelectorAll('[data-cv]:not([data-cvd])')];
  /* prima tutte le misure, poi tutte le modifiche: alternarle costringerebbe il browser a ricalcolare l'impaginazione a ogni riga */
  const hit=CVOK.size?els.map(el=>CVOK.get(el.dataset.cv+'|'+cvW(el))):[];
  els.forEach((el,i)=>{const u=hit[i];if(u){el.dataset.cvd=1;cvPut(el,u);}else if(muIO)muIO.observe(el);else muFillCover(el);});}
const cvId=list=>{const t=list.find(x=>x.cv);return t?t.cv:'';};
const mcv=(id,cls='')=>`<span class="mcv ${cls}"${id?` data-cv="${id}"`:''}>${ico('music')}</span>`;

/* ---------- raggruppamenti ---------- */
function muAlbums(list){const m=new Map();for(const t of list){const art=t.aa||t.a||'';const k=(t.al||'(senza album)')+'\u0001'+art.toLowerCase();if(!m.has(k))m.set(k,{k,al:t.al||'Senza album',a:art,tr:[]});m.get(k).tr.push(t);}
  const out=[...m.values()];for(const a of out){a.tr.sort((x,y)=>(x.dn||0)-(y.dn||0)||(x.n||0)-(y.n||0)||x.t.localeCompare(y.t));a.y=(a.tr.find(t=>t.y)||{}).y||'';a.cv=cvId(a.tr);}
  return out.sort((x,y)=>x.a.localeCompare(y.a,'it')||x.al.localeCompare(y.al,'it'));}
/* artisti: «A, B», «A feat. B», «A x B» contano come A; maiuscole e minuscole non separano più lo stesso artista.
   Nella pagina di un artista ci sono anche i brani dove compare come ospite. */
const artMain=a=>String(a||'').split(/\s+(?:feat\.?|ft\.?|featuring)\s+|\s*[,;]\s*|\s+[x×]\s+/i)[0].trim()||'Artista sconosciuto';
function muArtists(list){const m=new Map(),name=new Map();
  for(const t of list){const a=artMain(t.a),k=a.toLowerCase();if(!m.has(k)){m.set(k,{a,tr:[],ospite:[]});name.set(k,new Map());}m.get(k).tr.push(t);const c=name.get(k);c.set(a,(c.get(a)||0)+1);}
  for(const [k,x] of m){x.a=[...name.get(k)].sort((p,q)=>q[1]-p[1])[0][0];}
  const fe=list.filter(t=>/\b(feat|ft)\b|,|\s[x×]\s/i.test(t.a+' '+t.t));
  if(fe.length){const rx=[...m].filter(([k])=>k.length>2).map(([k,x])=>[k,x,new RegExp('(^|[^\\p{L}])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\p{L}])','u')]);
    for(const t of fe){const txt=(t.a+' '+t.t).toLowerCase(),own=artMain(t.a).toLowerCase();for(const [k,x,r] of rx)if(k!==own&&r.test(txt))x.ospite.push(t);}}
  return [...m.values()].map(x=>({...x,tr:x.tr.concat(x.ospite)})).map(x=>({...x,cv:cvId(x.tr)})).sort((x,y)=>x.a.localeCompare(y.a,'it'));}
/* data di aggiunta = quando il file è arrivato nella cartella (t.m, in secondi) */
const MUPER=[['tutto','Sempre'],['1','Oggi'],['7','7 giorni'],['30','30 giorni'],['90','3 mesi'],['365','1 anno']];
const muPer=list=>{const d=+MU.per||0;if(!d)return list;const lim=Date.now()/1000-d*86400;return list.filter(t=>(+t.m||0)>=lim);};
function muFilter(list){list=muPer(list);const q=norm(MU.q).trim();if(!q)return list;const w=q.split(/\s+/);return list.filter(t=>{const h=norm(t.t+' '+t.a+' '+t.al+' '+(t.aa||''));return w.every(x=>h.includes(x));});}

/* ---------- vista ---------- */
function muStatus(){
  const h=muHost(),on=muOnline(),n=MU.lib.length,key=muKey();
  const sum=$('#mu-sum'),acts=$('#mu-acts');if(!sum)return;
  if(!key||!h){sum.innerHTML='Ascolta qui, anche dal telefono, le canzoni che hai sul PC.';
    acts.innerHTML=`<button class="btn pri" data-ma="${MACT.push(muSetupModal)-1}">${ico('plus')}Collega un dispositivo</button>`;return;}
  if(on){sum.innerHTML=`<span class="mu-st on"><i></i>${esc((h.info&&h.info.name)||'Dispositivo')} acceso</span> · ${n.toLocaleString('it-IT')} ${plural(n,'brano','brani')}${MU.loading?' · aggiorno…':''}${OFF.msg?' · '+esc(OFF.msg):''}`;}
  else sum.innerHTML=`<span class="mu-st"><i></i>Nessun dispositivo acceso</span>${OFF.ids().size?` · ${OFF.ids().size} ${plural(OFF.ids().size,'brano','brani')} sul telefono`:''}${h.at?` · ultimo segnale da ${esc((h.info&&h.info.name)||'dispositivo')} ${esc(ago(+h.at))}`:''}${MU.err&&h.url?' · '+esc(MU.err):''}${n?` · vedi la libreria, ma per ascoltare serve il tablet (o il PC) acceso con Capri Musica`:''}`;
  acts.innerHTML=`<div class="mu-acts">${on&&n?`<button class="btn pri" data-ma="${MACT.push(()=>mPlayList(muFilter(MU.lib).map(t=>t.i),0,'Tutti i brani'))-1}"><svg><use href="#i-mplay"/></svg>Riproduci</button><button class="btn" data-ma="${MACT.push(()=>{MU.shuffle=true;const ids=muFilter(MU.lib).map(t=>t.i);mPlayList(ids,Math.floor(Math.random()*ids.length),'Tutti i brani');})-1}"><svg><use href="#i-shuffle"/></svg>Casuale</button>`:`<button class="btn" data-ma="${MACT.push(()=>{MU.reach=null;muLoadLib(true);})-1}">${ico('refresh')}Riprova</button>`}
    ${n?`<button class="btn ic-m${MSEL.on?' pri':''}" data-ma="${MACT.push(()=>mselToggleMode(!MSEL.on))-1}" aria-label="${MSEL.on?'Fine':'Seleziona'}">${ico('check')}<span class="bl">${MSEL.on?'Fine':'Seleziona'}</span></button>`:''}
    ${LOCAL&&n?`<button class="btn${PT.on?' pri':' ic-m'}" data-ma="${MACT.push(partyModal)-1}" aria-label="Festa">🎉<span class="bl"> ${PT.on?'Festa · '+esc(PT.code):'Festa'}</span></button>`:''}
    <button class="btn ghost" data-ma="${MACT.push(muSetupModal)-1}" aria-label="Impostazioni del collegamento">${ico('menu')}</button></div>`;
}
/* ---------- Scarica musica (solo Capri sul tablet): il tablet cerca su YouTube e scarica con yt-dlp ---------- */
const DL={jobs:[],ok:true,dir:'',res:[],draft:'',busy:false};
const dlApi=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'X-Capri':'1',...(b?{'Content-Type':'application/json'}:{})},body:b?JSON.stringify(b):undefined,cache:'no-store'});let j=null;try{j=await r.json();}catch(e){}if(!r.ok)throw new Error((j&&j.message)||('errore '+r.status));return j;};
const dlDur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
function dlRender(body){
  body.innerHTML=`<div class="dl">
    <div class="dl-box"><h3>Scarica musica</h3>
      <p class="mini">Scrivi o incolla le canzoni, <b>una per riga</b> (meglio «Artista - Titolo»). Il tablet le cerca su YouTube, sceglie la versione audio ufficiale e le aggiunge alla tua musica. Puoi chiudere la pagina: continua da solo.</p>
      <textarea id="dl-in" placeholder="Coldplay - Yellow&#10;Daft Punk - One More Time&#10;Lucio Battisti - Emozioni" aria-label="Canzoni da scaricare">${esc(DL.draft)}</textarea>
      <div class="dl-row"><button class="btn pri" id="dl-go" type="button">${ico('down')}Scarica tutte</button><button class="btn" id="dl-find" type="button">${ico('search')}Cerca e scegli</button><span class="mini" id="dl-msg"></span></div></div>
    <div class="dl-box" id="dl-cv"></div>
    <div class="dl-box" id="dl-nm"></div>
    <div class="dl-box" id="dl-gn"></div>
    <div class="dl-box" id="dl-id"></div>
    <div id="dl-res" class="dl-res"></div>
    <div id="dl-jobs"></div>
  </div>`;
  const inp=$('#dl-in');inp.oninput=()=>{DL.draft=inp.value;};
  const msg=t=>{const m=$('#dl-msg');if(m)m.textContent=t||'';};
  $('#dl-go').onclick=async()=>{const t=inp.value.trim();if(!t){inp.focus();return;}const b=$('#dl-go');b.disabled=true;
    try{await dlApi('POST','api/yt/download',{testo:t});DL.draft='';inp.value='';DL.res=[];dlResults();msg('');toast('Aggiunte alla coda','ok');}catch(e){msg(errMsg(e));}b.disabled=false;dlLoad();};
  $('#dl-find').onclick=async()=>{const q=inp.value.trim().split(/\n/)[0].trim();if(!q){inp.focus();return;}const b=$('#dl-find');b.disabled=true;msg('Cerco «'+q+'»…');
    try{DL.res=await dlApi('GET','api/yt/search?q='+encodeURIComponent(q));msg(DL.res.length?'Tocca quella giusta per scaricarla':'Nessun risultato');}catch(e){DL.res=[];msg(errMsg(e));}b.disabled=false;dlResults();};
  dlResults();dlJobs();dlLoad();dlCv();dlCvLoad();dlNm();dlNmLoad();dlGn();dlGnLoad();dlId();dlIdLoad();
}
function dlId(){const el=$('#dl-id');if(!el)return;const c=DL.id||{};
  if(c.run){const pct=c.tot?Math.round(c.done/c.tot*100):0;el.innerHTML=`<h3>Riconosci i brani</h3><p class="mini">Ascolto e riconosco: ${c.done} di ${c.tot} · ${c.found} riconosciuti</p><div class="dlj" style="grid-template-columns:minmax(0,1fr) auto;background:none;border:0;padding:0"><div><small>${esc(c.cur||'')}</small><div class="bar"><i style="width:${Math.max(3,pct)}%"></i></div></div><button class="btn sm" id="dl-id-stop" type="button">Ferma</button></div>`;}
  else{const n=c.senza;el.innerHTML=`<h3>Riconosci i brani</h3><p class="mini">${n==null?'Controllo la libreria…':n?`<b>${n} ${plural(n,'brano','brani')}</b> senza titolo o artista nei dati del file (per esempio «track01»).`:'Tutti i brani hanno titolo e artista.'}
    ${c.fpcalc&&c.key?' Capri ascolta qualche secondo di ogni brano e lo riconosce con AcoustID, poi prende titolo, artista, album e anno da MusicBrainz.':c.fpcalc?' Per riconoscerli dal suono serve una chiave gratuita di AcoustID (menu ⋯ → Servizi aperti); senza, provo con il nome del file.':' Su questo tablet manca il programma per l\'impronta audio: provo con il nome del file su MusicBrainz.'}
    I file non vengono modificati: le correzioni si vedono solo in Capri.</p>
    <div class="dl-row" style="margin-top:0">${n?`<button class="btn pri" id="dl-id-go" type="button">${ico('search')}Riconosci</button>`:''}<button class="btn ghost sm" id="dl-id-all" type="button">Controlla anche quelli con i dati</button></div>`;}
  const st=$('#dl-id-stop');if(st)st.onclick=()=>dlApi('POST','api/riconosci',{stop:true}).catch(e=>toast(errMsg(e),'err'));
  const go=$('#dl-id-go');if(go)go.onclick=async()=>{go.disabled=true;try{await dlApi('POST','api/riconosci',{});}catch(e){toast(errMsg(e),'err');go.disabled=false;}};
  const al=$('#dl-id-all');if(al)al.onclick=async()=>{if(!await uiConfirm('Controllo tutta la libreria con MusicBrainz? Con molti brani ci vuole tempo (circa un secondo a brano).'))return;try{await dlApi('POST','api/riconosci',{tutti:true});}catch(e){toast(errMsg(e),'err');}};
}
/* generi: il tablet li riconosce da solo; qui si vede l'avanzamento e si può rifare tutto */
async function dlGnLoad(){try{DL.gn=await dlApi('GET','api/generi');dlGn();}catch(e){}}
function dlGn(){const el=$('#dl-gn');if(!el)return;const c=DL.gn||{},gs=muGenres(MU.lib),n=gs.reduce((a,g)=>a+g.tr.length,0);
  if(c.run){const pct=c.tot?Math.round(c.done/c.tot*100):0;el.innerHTML=`<h3>Generi</h3><p class="mini">Riconosco il genere degli artisti: ${c.done} di ${c.tot}${c.cur?` · ora «${esc(c.cur)}»`:''}</p><div class="dlj" style="grid-template-columns:minmax(0,1fr) auto;background:none;border:0;padding:0"><div class="dlb"><i style="width:${pct}%"></i></div><button class="btn ghost sm" id="dl-gn-stop" type="button">Ferma</button></div>`;}
  else el.innerHTML=`<h3>Generi</h3><p class="mini">${n?`<b>${n} di ${MU.lib.length} brani</b> hanno un genere, in ${gs.length} ${plural(gs.length,'genere','generi')}. `:''}Capri usa il genere scritto nel file; se manca chiede a MusicBrainz il genere dell'artista${c.iaOk?' e, se non lo trova, lo stima con l\'IA del tablet':''}. I brani nuovi vengono classificati da soli. Per correggere: pagina dell'artista → pulsante del genere, oppure ⋯ → Modifica info su un brano.</p>
    ${c.fine?`<p class="mini">Ultimo giro: ${c.mb} da MusicBrainz, ${c.ia} stimati dall'IA, ${c.tag} dai tag${c.nulla?`, ${c.nulla} senza risposta`:''}.</p>`:''}
    <div class="dl-row" style="margin-top:0"><button class="btn pri" id="dl-gn-go" type="button">${ico('search')}Classifica i nuovi</button><button class="btn ghost sm" id="dl-gn-all" type="button">Rifai tutto (tieni le mie scelte)</button></div>`;
  const st=$('#dl-gn-stop');if(st)st.onclick=()=>dlApi('POST','api/generi',{stop:true}).catch(()=>{});
  const go=$('#dl-gn-go');if(go)go.onclick=async()=>{go.disabled=true;try{DL.gn=await dlApi('POST','api/generi',{});dlGn();}catch(e){toast(errMsg(e),'err');go.disabled=false;}};
  const al=$('#dl-gn-all');if(al)al.onclick=async()=>{if(!await uiConfirm('Ricontrollo il genere di tutti gli artisti? Con MusicBrainz ci vuole circa un secondo ad artista.'))return;try{DL.gn=await dlApi('POST','api/generi',{rifai:true});dlGn();}catch(e){toast(errMsg(e),'err');}};
}
/* pulizia dei nomi: propone, tu controlli e applichi (i file restano com'erano) */
const nmUndo=c=>c.undo&&c.undo.n?`<button class="btn ghost sm" id="dl-nm-undo" type="button">Annulla l'ultima pulizia (${c.undo.n} ${plural(c.undo.n,'brano','brani')}, ${new Date(c.undo.at).toLocaleDateString('it-IT',{day:'numeric',month:'short'})})</button>`:'';
function dlNm(){const el=$('#dl-nm');if(!el)return;const c=DL.nm||{},L=c.list||[];DL.nmOff=DL.nmOff||{};
  if(c.run){const pct=c.tot?Math.round(c.done/c.tot*100):0;el.innerHTML=`<h3>Pulisci i nomi</h3><p class="mini">Controllo ${c.done} di ${c.tot}${c.ia?` · ${c.ia} sistemati dall'IA`:''}${c.cur?` · Bit pensa a «${esc(c.cur)}»`:''}</p><div class="dlj" style="grid-template-columns:minmax(0,1fr) auto;background:none;border:0;padding:0"><div class="bar"><i style="width:${Math.max(3,pct)}%"></i></div><button class="btn sm" id="dl-nm-stop" type="button">Ferma</button></div>`;}
  else if(L.length){const sel=L.filter(x=>!DL.nmOff[x.i]).length;
    el.innerHTML=`<h3>Pulisci i nomi</h3><p class="mini"><b>${L.length} ${plural(L.length,'proposta','proposte')}</b>. Correggi se serve, togli la spunta a quelle che non ti convincono, poi applica.</p>
    <div class="nm-l">${L.map(x=>`<div class="nm-r${DL.nmOff[x.i]?' off':''}"><input type="checkbox" data-nmk="${esc(x.i)}" ${DL.nmOff[x.i]?'':'checked'} aria-label="Applica"><div><s>${esc(x.da.a)} · ${esc(x.da.t)}</s>
      <div class="nm-in"><input data-nmt="${esc(x.i)}" value="${esc(x.a.t)}" aria-label="Titolo"><input data-nma="${esc(x.i)}" value="${esc(x.a.a)}" aria-label="Artista"></div>
      ${x.src==='ia'?'<small class="nm-b">✦ IA</small>':x.dubbio?'<small class="nm-b warn">da controllare</small>':''}</div></div>`).join('')}</div>
    <div class="dl-row"><button class="btn pri" id="dl-nm-ok" type="button">Applica ${sel}</button><button class="btn ghost sm" id="dl-nm-re" type="button">${ico('refresh')}Ricontrolla</button>${nmUndo(c)}</div>`;}
  else el.innerHTML=`<h3>Pulisci i nomi</h3><p class="mini">Sistema i nomi disordinati dei brani, tipo «Artista - Titolo (Official Video) [HD]» o «01 - track_name», e gli artisti: «Sfera Ebbasta, Shiva» diventa artista «Sfera Ebbasta» con «(feat. Shiva)» nel titolo, e lo stesso artista scritto in modi diversi si unisce. ${c.iaOk?'Per i casi dubbi chiede all\'IA locale, che può solo riordinare le parole, non inventarne.':'Con l\'IA locale attiva (menu ⋯) risolve anche i casi dubbi.'} I file non vengono toccati.${c.at&&!c.run?' Ultimo controllo: nessun nome da sistemare.':''}</p><div class="dl-row" style="margin-top:0"><button class="btn pri" id="dl-nm-go" type="button">${ico('search')}Cerca i nomi da sistemare</button>${nmUndo(c)}</div>`;
  const go=$('#dl-nm-go')||$('#dl-nm-re');if(go)go.onclick=async()=>{go.disabled=true;try{DL.nm=await dlApi('POST','api/nomi',{});DL.nmOff={};dlNm();}catch(e){toast(errMsg(e),'err');go.disabled=false;}};
  const st=$('#dl-nm-stop');if(st)st.onclick=()=>dlApi('POST','api/nomi',{stop:true}).catch(()=>{});
  const un=$('#dl-nm-undo');if(un)un.onclick=async()=>{if(!armed(un,'Conferma'))return;try{await dlApi('POST','api/nomi',{annulla:true});toast('Nomi tornati come prima','ok');dlNmLoad();}catch(e){toast(errMsg(e),'err');}};
  el.querySelectorAll('[data-nmk]').forEach(b=>b.onchange=()=>{DL.nmOff[b.dataset.nmk]=!b.checked;b.closest('.nm-r').classList.toggle('off',!b.checked);const n=L.filter(x=>!DL.nmOff[x.i]).length,k=$('#dl-nm-ok');if(k)k.textContent='Applica '+n;});
  const ok=$('#dl-nm-ok');if(ok)ok.onclick=async()=>{const ap=L.filter(x=>!DL.nmOff[x.i]).map(x=>({i:x.i,t:el.querySelector(`[data-nmt="${CSS.escape(x.i)}"]`).value,a:el.querySelector(`[data-nma="${CSS.escape(x.i)}"]`).value}));
    if(!ap.length)return;ok.disabled=true;try{const j=await dlApi('POST','api/nomi',{applica:ap});toast(`${j.n} ${plural(j.n,'nome sistemato','nomi sistemati')}`,'ok');await dlNmLoad();}catch(e){toast(errMsg(e),'err');ok.disabled=false;}};
}
async function dlNmLoad(){try{DL.nm=await dlApi('GET','api/nomi');dlNm();}catch(e){}}
async function dlIdLoad(){try{DL.id=await dlApi('GET','api/riconosci');dlId();}catch(e){}}
function dlCv(){const el=$('#dl-cv');if(!el)return;const c=DL.cv||{};
  if(c.run){const pct=c.tot?Math.round(c.done/c.tot*100):0;
    el.innerHTML=`<h3>Copertine</h3><p class="mini">Cerco le copertine: ${c.done} di ${c.tot} · ${c.found} trovate</p><div class="dlj" style="grid-template-columns:minmax(0,1fr) auto;background:none;border:0;padding:0"><div><small>${esc(c.cur||'')}</small><div class="bar"><i style="width:${Math.max(3,pct)}%"></i></div></div><button class="btn sm" id="dl-cv-stop" type="button">Ferma</button></div>`;}
  else{const m=c.missing;
    el.innerHTML=`<h3>Copertine</h3><p class="mini">${m==null?'Controllo quali brani non hanno la copertina…':m?`<b>${m} ${plural(m,'brano','brani')}</b> senza copertina. Capri cerca prima la copertina ufficiale su MusicBrainz (l'enciclopedia libera della musica) e, se non c'è, usa l'immagine del video su YouTube. I file musicali non vengono modificati.`:'Tutti i brani hanno una copertina.'}${c.found&&c.at?` Ultima ricerca: ${c.found} trovate${c.src?` (${c.src.mb} da MusicBrainz, ${c.src.yt} da YouTube)`:''}.`:''}</p>
      <div class="dl-row" style="margin-top:0">${m?`<button class="btn pri" id="dl-cv-go" type="button">${ico('search')}Cerca le copertine</button>`:''}<button class="btn ghost sm" id="dl-cv-redo" type="button">Rifai anche quelle già trovate da Capri</button></div>`;}
  const st=$('#dl-cv-stop');if(st)st.onclick=()=>dlApi('POST','api/covers',{stop:true}).catch(e=>toast(errMsg(e),'err'));
  const go=$('#dl-cv-go');if(go)go.onclick=async()=>{go.disabled=true;try{await dlApi('POST','api/covers',{});}catch(e){toast(errMsg(e),'err');go.disabled=false;}};
  const rd=$('#dl-cv-redo');if(rd)rd.onclick=async()=>{rd.disabled=true;try{await dlApi('POST','api/covers',{rifai:true});}catch(e){toast(errMsg(e),'err');rd.disabled=false;}};
}
async function dlCvLoad(){try{DL.cv=await dlApi('GET','api/covers');dlCv();}catch(e){}}
function dlResults(){const el=$('#dl-res');if(!el)return;
  el.innerHTML=DL.res.length?`<div class="dl-h"><b>Risultati</b><button class="btn ghost sm" id="dl-rx" type="button">Chiudi</button></div>`+DL.res.map((r,i)=>`<div class="dlj"><img src="api/yt/thumb/${esc(r.id)}" alt="" loading="lazy"><div><b>${esc(r.title)}</b><small>${esc(r.ch)}${r.dur?' · '+dlDur(r.dur):''}</small></div><button class="btn sm" data-dlr="${i}" type="button">${ico('down')}Scarica</button></div>`).join(''):'';
  const x=$('#dl-rx');if(x)x.onclick=()=>{DL.res=[];dlResults();};
  el.querySelectorAll('[data-dlr]').forEach(b=>b.onclick=async()=>{const r=DL.res[+b.dataset.dlr];b.disabled=true;try{await dlApi('POST','api/yt/download',{id:r.id,title:r.title,ch:r.ch});b.innerHTML='In coda';}catch(e){toast(errMsg(e),'err');b.disabled=false;}});
}
const DLST={coda:'In coda',cerco:'Cerco…',scarico:'Scarico',converto:'Preparo…',fatto:'✓ Scaricata',errore:'Non riuscita'};
function dlJobs(){const el=$('#dl-jobs');if(!el)return;
  if(!DL.ok){el.innerHTML=`<div class="mu-empty"><b>Manca yt-dlp sul tablet</b>In Termux scrivi <code>capri aggiorna</code>: lo installa insieme a tutto il resto.</div>`;return;}
  const J=[...DL.jobs].reverse();
  if(!J.length){el.innerHTML=`<p class="mini" style="margin:0 2px">Le canzoni scaricate finiscono in <code>${esc(DL.dir||'Music/Capri')}</code> e compaiono in Brani entro pochi secondi.</p>`;return;}
  const fin=J.filter(j=>j.st==='fatto'||j.st==='errore').length;
  el.innerHTML=`<div class="dl-h"><b>Download</b>${fin?`<button class="btn ghost sm" id="dl-clr" type="button">Togli i finiti</button>`:''}</div><div class="dl-jobs">${J.map(j=>{const act=j.st==='scarico'||j.st==='converto'||j.st==='cerco';
    return `<div class="dlj">${j.id?`<img src="api/yt/thumb/${esc(j.id)}" alt="" loading="lazy">`:'<span class="ph"></span>'}<div><b>${esc(j.title||j.q)}</b><small>${j.st==='errore'?esc(j.err||'errore'):j.note?esc(j.note):esc(j.ch||(j.q&&j.title!==j.q?j.q:''))}</small>${act?`<div class="bar"><i style="width:${j.st==='scarico'?Math.max(3,j.pct||0):j.st==='converto'?100:8}%"></i></div>`:''}</div>
      <div>${j.st==='errore'?`<button class="btn sm" data-dlx="${esc(j.jid)}" type="button">${ico('refresh')}Riprova</button>`:`<span class="st${j.st==='fatto'?' ok':''}">${DLST[j.st]||j.st}${j.st==='scarico'?' '+(j.pct||0)+'%':''}</span>`}</div></div>`;}).join('')}</div>`;
  const c=$('#dl-clr');if(c)c.onclick=async()=>{try{await dlApi('POST','api/yt/clear',{});}catch(e){toast(errMsg(e),'err');}};
  el.querySelectorAll('[data-dlx]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await dlApi('POST','api/yt/retry',{jid:b.dataset.dlx,nuova:true});}catch(e){toast(errMsg(e),'err');b.disabled=false;}});
}
async function dlLoad(){try{const j=await dlApi('GET','api/yt/jobs');DL.jobs=j.jobs||[];DL.ok=j.ok;DL.dir=j.dir||'';dlJobs();}catch(e){}}
/* ---------- Tocco cyberpunk: frasi originali per sezione e «Bit», la mascotte a pixel ---------- */
const CPL={
  oggi:['Sistemi online. Neon accesi.','Il chip è caldo, la giornata pure.','Nessun daemon in vista: si parte.','Connessione stabile. Tu un po\' meno?','La città non dorme. Tu sì, ogni tanto.'],
  ticket:['Ogni ticket chiuso è un firewall in meno.','Lavori in coda. Il deck è pronto.','Priorità alta, caffeina pure.','Un problema alla volta, a 60 fps.'],
  wishlist:['Cromature in attesa di crediti.','Desideri salvati in memoria non volatile.','Prima il prezzo, poi l\'upgrade.'],
  finanze:['Ogni credito lascia una traccia.','Conta i crediti prima che lo faccia qualcun altro.','Il bilancio non mente. Quasi mai.'],
  diary:['La memoria è il backup migliore.','Scrivi adesso: i ricordi si frammentano.','Log personale, cifratura emotiva.'],
  musica:['Volume su, città in sottofondo.','Colonna sonora per le corse notturne.','Bassi profondi, pensieri leggeri.'],
  calendario:['Il tempo è l\'unica risorsa senza mercato nero.','Scadenze sincronizzate con la rete.','Il futuro è già in agenda.'],
  note:['Frammenti di dati, ordinati a mano.','Appunti volanti nella rete.','Pensieri in RAM: salvali prima del riavvio.'],
};
const CPBIT=['Bip. Sono Bit, vivo nel chip.','Tutto sincronizzato, capo.','Ho fatto il backup? Sì. Due volte.','Niente glitch qui. Quasi.','Ricordati di bere acqua, netrunner.','Se mi tocchi ancora vado in overclock.','Ping… pong. Sei ancora connesso.','Neon carichi al 100%.'];
function cpLines(){const d=new Date(),k=d.getFullYear()*400+d.getMonth()*31+d.getDate();
  Object.entries(CPL).forEach(([v,L],i)=>{const h=document.querySelector(`#v-${v} .hero-top>div:first-child h1`);if(!h)return;let p=h.parentNode.querySelector('.cp-line');
    if(!p){p=document.createElement('p');p.className='cp-line';h.after(p);}p.textContent=L[(k+i)%L.length];});}
let cpT=0,cpN=0;
function cpSay(t){const b=$('#cp-say');if(!b)return;b.textContent=t;b.classList.add('on');clearTimeout(cpT);cpT=setTimeout(()=>b.classList.remove('on'),3800);}
document.querySelectorAll('.cp-bot').forEach(bot=>bot.addEventListener('click',()=>{bot.classList.add('zap');setTimeout(()=>bot.classList.remove('zap'),700);
  if(bot.closest('#gate'))return;cpSay(CPBIT[(cpN++ + new Date().getMinutes())%CPBIT.length]);}));
cpLines();
function renderMusic(){
  if(!S.ready)return;MACT=[];MU.lists={};muStatus();
  $$('#mu-tabs [data-mt]').forEach(b=>b.classList.toggle('on',b.dataset.mt===MU.tab));
  const body=$('#mu-body'),L=muLikes(),on=muOnline(),A=fn=>MACT.push(fn)-1;
  if(MU.tab==='scarica'){if(LOCAL)return dlRender(body);MU.tab='brani';}
  if(MU.tab==='podcast')MU.tab='brani';
  if(!MU.lib.length&&MU.tab!=='playlist'){
    body.innerHTML=!muKey()||!muHost()?`<div class="mu-empty"><b>Collega il tuo PC</b>Un piccolo programma sul PC legge la cartella Musica e la fa ascoltare qui, anche fuori casa. Funziona quando il PC è acceso.<br><br><button class="btn pri" data-ma="${A(muSetupModal)}">Collega un dispositivo</button></div>`
      :on?`<div class="mu-empty"><b>${MU.loading?'Carico la libreria…':'Nessun brano trovato'}</b>${MU.loading?'':'Controlla la cartella scelta sul PC (mp3, m4a, flac, ogg, wav).'}</div>`
      :`<div class="mu-empty"><b>Nessun dispositivo acceso</b>Accendi il tablet con Capri Musica aperto in Termux: la libreria comparirà qui entro un minuto.</div>`;
    return;}
  const rows=(list,ctx,numbered)=>{MU.lists[ctx]=list.map(t=>t.i);const cur=MU.queue[MU.qi];const shown=list.slice(0,MU.limit);
    return `<div class="mu-list">${shown.map((t,i)=>`<div class="mr${t.i===cur?' cur':''}${on?'':' off'}${MSEL.on&&MSEL.ids.has(t.i)?' pk':''}" data-mr="${i}" data-ctx="${ctx}"><span class="mn">${t.i===cur&&!AU.paused?'♪':numbered&&t.n?t.n:i+1}</span>${mcv(t.cv)}<span class="mt"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></span><span class="mal">${esc(t.al)}</span><span class="md2">${t.d?fmtDur(t.d):''}</span><button class="mi${L.has(t.i)?' liked':''}" data-like="${t.i}" aria-label="Mi piace"><svg><use href="#i-heart"/></svg></button><button class="mi" data-more="${t.i}" aria-label="Altro">⋯</button></div>`).join('')}</div>
      ${list.length>shown.length?`<button class="btn ghost mu-more" data-ma="${A(()=>{MU.limit+=400;renderMusic();})}">Mostra altri ${Math.min(400,list.length-shown.length)} (${list.length-shown.length} in tutto)</button>`:''}`;};
  const head=(cv,kick,title,sub,ids,from,extra='')=>`<button class="btn ghost sm mu-back" data-ma="${A(()=>{MU.sel=null;MU.limit=200;renderMusic();scrollTo(0,0);})}">‹ Indietro</button>
    <div class="mu-head">${mcv(cv)}<div><p class="mini">${esc(kick)}</p><h2>${esc(title)}</h2><p>${sub}</p><div class="mu-acts">${on&&ids.length?`<button class="btn pri" data-ma="${A(()=>{MU.shuffle=false;mPlayList(ids,0,from);})}"><svg><use href="#i-mplay"/></svg>Riproduci</button><button class="btn" data-ma="${A(()=>{MU.shuffle=true;mPlayList(ids,Math.floor(Math.random()*ids.length),from);})}"><svg><use href="#i-shuffle"/></svg>Casuale</button>`:''}${extra}</div></div></div>`;
  const tot=list=>{const s=list.reduce((a,t)=>a+(+t.d||0),0);return `${list.length} ${plural(list.length,'brano','brani')}${s?' · '+(s>=3600?Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min':Math.round(s/60)+' min'):''}`;};
  let html='';const sel=MU.sel;
  if(sel&&sel.k==='album'){const a=muAlbums(MU.lib).find(x=>x.k===sel.id);if(!a){MU.sel=null;return renderMusic();}
    html=head(a.cv,'Album',a.al,`${esc(a.a)}${a.y?' · '+esc(a.y):''} · ${tot(a.tr)}`,a.tr.map(t=>t.i),a.al)+rows(a.tr,'sel',true);}
  else if(sel&&sel.k==='artist'){const ar=muArtists(MU.lib).find(x=>x.a===sel.id);if(!ar){MU.sel=null;return renderMusic();}
    const als=muAlbums(ar.tr);
    const ag=((gDoc().art||{})[artMain(ar.a).toLowerCase()]||{}),gb=LOCAL?`<button class="btn ghost" data-ma="${A(()=>genrePick({artista:ar.a,title:ar.a,cur:ag.g}))}"><i class="gn-dot" style="--c:${esc(gFam(ag.g).c)}"></i>${ag.g?esc(gFam(ag.g).n):'Scegli il genere'}${ag.src==='ia'?' <small>(stimato)</small>':''}</button>`:'';
    html=head(ar.cv,'Artista',ar.a,`${tot(ar.tr)} · ${als.length} ${plural(als.length,'album','album')}`,ar.tr.map(t=>t.i),ar.a,gb)+(als.length>1?`<div class="mu-grid" style="margin-bottom:18px">${als.map(a=>albumCard(a,A)).join('')}</div>`:'')+rows(ar.tr,'sel');}
  else if(sel&&sel.k==='trash'){const del=muDeleted(),ids=Object.keys(del).sort((a,b)=>(del[b].at||0)-(del[a].at||0));
    html=`<button class="btn ghost sm mu-back" data-ma="${A(()=>{MU.sel=null;renderMusic();})}">‹ Indietro</button><div class="mu-head"><div><p class="mini">Eliminati da Capri</p><h2>Cestino</h2><p>${ids.length} ${plural(ids.length,'brano','brani')} · dopo 30 giorni spariscono per sempre dai dispositivi</p></div></div>`+
      (ids.length?`<div class="mu-list">${ids.map(i=>{const x=del[i];const left=Math.max(0,30-Math.floor((Date.now()-(x.at||0))/864e5));return `<div class="mr" style="cursor:default">${mcv('')}<span class="mt"><b>${esc(x.t||'Brano')}</b><span>${esc(x.a||'')}${x.al?' · '+esc(x.al):''}</span></span><span class="mal">${left?`ancora ${left} ${plural(left,'giorno','giorni')}`:'in eliminazione'}</span><span class="md2"></span><button class="btn sm ghost" style="grid-column:span 2" data-ma="${A(()=>muRestore(i))}">Ripristina</button></div>`;}).join('')}</div>`:'<div class="mu-empty">Il cestino è vuoto.</div>');}
  else if(sel&&sel.k==='stats'){html=head('','Musica','Statistiche','Quanto ascolti, cosa e quando',[], '','')+muStatsHtml();}
  else if(sel&&sel.k==='genre'){const g=muGenres(MU.lib).find(x=>x.k===sel.id);if(!g){MU.sel=null;return renderMusic();}
    const p=mPlays().ids||{},tr=[...g.tr].sort((a,b)=>((p[b.i]||[0])[0]-(p[a.i]||[0])[0])||String(a.a).localeCompare(String(b.a),'it'));
    const extra=`<button class="btn ghost" data-ma="${A(async()=>{const name=await uiPrompt('Nome della playlist',g.n);if(!name||!name.trim())return;await put('playlists/'+uid(),{name:name.trim(),ids:tr.map(t=>t.i),created:Date.now(),upd:Date.now()});toast('Playlist creata con '+tr.length+' brani','ok');})}">Salva come playlist</button>`;
    const arts=muArtists(tr).slice(0,12);
    html=head(cvId(tr),'Genere',g.n,tot(tr)+` · ${arts.length>=12?'tanti':arts.length} ${plural(arts.length,'artista','artisti')}`,tr.map(t=>t.i),'Genere: '+g.n,extra)+
      `<p class="mini gn-arts">${arts.map(x=>`<button class="tag" type="button" data-ma="${A(()=>{MU.sel={k:'artist',id:x.a};MU.limit=200;renderMusic();scrollTo(0,0);})}">${esc(x.a)}</button>`).join('')}</p>`+rows(tr,'sel');}
  else if(sel&&sel.k==='auto'){const a=MUAUTO[sel.id];if(!a){MU.sel=null;return renderMusic();}const tr=a.ids().map(i=>MU.by[i]).filter(Boolean);
    const extra=sel.id==='offline'&&tr.length?`<button class="btn ghost" data-ma="${A(async()=>{if(await uiConfirm('Togliere dal telefono tutti i brani salvati?'))OFF.remove(tr.map(t=>t.i));})}">Togli dal telefono</button>`:sel.id==='dups'&&tr.length?`<button class="btn ghost" data-ma="${A(()=>{mselToggleMode(true);muDups().forEach(g=>g.slice(1).forEach(i=>MSEL.ids.add(i)));renderMusic();mselBar();})}">${ico('check')}Seleziona le copie</button>`:'';
    const empty={added:'Nessun brano aggiunto negli ultimi 30 giorni.',top:'Ascolta un po\' di musica: qui compariranno le più suonate.',never:'Hai ascoltato tutto!',offline:'Nessun brano salvato. Apri «Mi piace» o una playlist e tocca «Salva sul telefono».',dups:'Nessun doppione trovato.'}[sel.id];
    html=head(tr.length?cvId(tr):'',a.kick,a.name,tot(tr)+(sel.id==='dups'&&tr.length?' · tieni la prima di ogni gruppo (la più pesante, di solito la qualità migliore)':''),tr.map(t=>t.i),a.name,extra)+(tr.length?rows(tr,'sel'):`<div class="mu-empty">${empty}</div>`);}
  else if(sel&&sel.k==='pl'){const pl=sel.id==='likes'?{id:'likes',name:'Mi piace',ids:[...L].reverse()}:sel.id==='recent'?{id:'recent',name:'Ascoltati di recente',ids:mRecent()}:muPls().find(x=>x.id===sel.id);
    if(!pl){MU.sel=null;return renderMusic();}const tr=(pl.ids||[]).map(i=>MU.by[i]).filter(Boolean);
    const offB=OFF.ok()&&tr.length?(()=>{const have=OFF.ids(),miss=tr.filter(t=>!have.has(t.i)).length;return miss?`<button class="btn ghost" data-ma="${A(()=>OFF.add(tr.map(t=>t.i)))}">${ico('down')}Salva sul telefono (${miss})</button>`:`<button class="btn ghost" data-ma="${A(()=>OFF.remove(tr.map(t=>t.i)))}">${ico('check')}Salvata sul telefono</button>`;})():'';
    const extra=offB+(pl.id!=='likes'&&pl.id!=='recent'?`${tr.length>1?`<button class="btn ghost" data-ma="${A(()=>plReorder(pl))}">Riordina</button>`:''}<button class="btn ghost" data-ma="${A(()=>plRename(pl))}">Rinomina</button><button class="btn ghost danger" data-ma="${A(()=>plDelete(pl))}">Elimina</button>`:'');
    html=head(tr.length?cvId(tr):'',pl.id==='likes'?'Raccolta':'Playlist',pl.name,tot(tr)+((pl.ids||[]).length>tr.length?` · ${(pl.ids||[]).length-tr.length} non più sul PC`:''),tr.map(t=>t.i),pl.name,extra)+(tr.length?rows(tr,'sel'):'<div class="mu-empty">Ancora vuota: tocca ⋯ su un brano per aggiungerlo.</div>');}
  else if(MU.tab==='brani'){let list=muFilter(MU.lib);const gens=muGenres(MU.lib);if(MU.gen&&!gens.some(g=>g.k===MU.gen))MU.gen='';if(MU.gen)list=list.filter(t=>muGenre(t.i)===MU.gen);if(MU.sort==='recenti')list=[...list].sort((a,b)=>(+b.m||0)-(+a.m||0));else if(MU.sort==='titolo')list=[...list].sort((a,b)=>a.t.localeCompare(b.t,'it'));
    const ch=(k,v,l)=>`<button class="mf-c${MU[k]===v?' on':''}" data-ma="${A(()=>{MU[k]=v;MU.limit=200;try{localStorage.setItem('capri-mu-'+k,v);}catch(e){}renderMusic();})}" type="button">${l}</button>`;
    const act=[MU.sort!=='artista'?{recenti:'Aggiunte di recente',titolo:'Titolo'}[MU.sort]:'',MU.per!=='tutto'?(MUPER.find(x=>x[0]===MU.per)||[,''])[1]:'',MU.gen?((gens.find(g=>g.k===MU.gen)||{}).n||''):''].filter(Boolean);
    /* telefono: le tre righe di filtri si aprono dal pulsante «Filtri», che riassume quelli attivi */
    const bar=`<div class="mu-filts${MU.fopen?' open':''}"><button class="mf-c mu-ftog${act.length?' act':''}" type="button" aria-expanded="${!!MU.fopen}" data-ma="${A(()=>{MU.fopen=!MU.fopen;const f=$('#mu-body .mu-filts');if(f){f.classList.toggle('open',MU.fopen);f.querySelector('.mu-ftog').setAttribute('aria-expanded',String(MU.fopen));}})}"><svg><use href="#i-filt"/></svg>Filtri${act.length?`<em>${esc(act.join(' · '))}</em>`:''}</button><div class="mu-filt"><span class="mini">Ordina</span>${ch('sort','artista','Artista')}${ch('sort','recenti','Aggiunte di recente')}${ch('sort','titolo','Titolo')}</div><div class="mu-filt"><span class="mini">Aggiunte</span>${MUPER.map(([v,l])=>ch('per',v,l)).join('')}</div>${gens.length>1?`<div class="mu-filt"><span class="mini">Genere</span>${ch('gen','','Tutti')}${gens.map(g=>ch('gen',g.k,esc(g.n))).join('')}</div>`:''}</div>`;
    html=bar+(list.length?rows(list,'all'):`<div class="mu-empty">${MU.per!=='tutto'?'Nessun brano aggiunto in questo periodo'+(MU.q?` per “${esc(MU.q)}”`:'')+'.':`Nessun brano per “${esc(MU.q)}”.`}</div>`);}
  else if(MU.tab==='album'){const als=muAlbums(muFilter(MU.lib));html=als.length?`<div class="mu-grid">${als.slice(0,MU.limit).map(a=>albumCard(a,A)).join('')}</div>${als.length>MU.limit?`<button class="btn ghost mu-more" data-ma="${A(()=>{MU.limit+=400;renderMusic();})}">Mostra altri</button>`:''}`:'<div class="mu-empty">Nessun album.</div>';}
  else if(MU.tab==='artisti'){const ars=muArtists(muFilter(MU.lib));html=`<div class="mu-list mu-art">${ars.slice(0,MU.limit).map(x=>`<button data-ma="${A(()=>{MU.sel={k:'artist',id:x.a};MU.limit=200;renderMusic();scrollTo(0,0);})}">${mcv(x.cv)}<b>${esc(x.a)}</b><span>${x.tr.length} ${plural(x.tr.length,'brano','brani')}</span></button>`).join('')}</div>`;}
  else{const pls=muPls(),rec=mRecent();
    html=`<div class="mu-grid">${[{id:'likes',name:'Mi piace',ids:[...L]},...(rec.length?[{id:'recent',name:'Ascoltati di recente',ids:rec}]:[]),...pls].map(pl=>{const tr=(pl.ids||[]).map(i=>MU.by[i]).filter(Boolean);
      return `<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'pl',id:pl.id};MU.limit=200;renderMusic();scrollTo(0,0);})}">${pl.id==='likes'?`<span class="mcv" style="background:linear-gradient(135deg,var(--cpp),#5b1bff);color:#fff">${ico('heart')}</span>`:mcv(cvId(tr))}<b>${esc(pl.name)}</b><span>${tr.length} ${plural(tr.length,'brano','brani')}</span></button>`;}).join('')}
      ${Object.entries(MUAUTO).map(([k,a])=>{const n=a.ids().length;if(!n&&(k==='dups'||k==='offline'))return'';return `<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'auto',id:k};MU.limit=200;renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto mu-auto-${k}">${ico({added:'plus',top:'star',never:'search',offline:'down',dups:'grid'}[k])}</span><b>${a.name}</b><span>${n} ${plural(n,'brano','brani')}</span></button>`;}).join('')}
      ${LOCAL?(()=>{const al=(CACHE.music&&CACHE.music.get('alarm'))||{};return `<button class="mu-card" data-ma="${A(alarmModal)}"><span class="mcv mu-auto mu-auto-alarm">${ico('bell')}</span><b>Sveglia</b><span>${al.on?'Alle '+esc(al.ora||'07:00'):'Spenta'}</span></button>`;})():''}
      <button class="mu-card" data-ma="${A(()=>{MU.sel={k:'stats'};renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto mu-auto-stats">${ico('chart')}</span><b>Statistiche</b><span>Cosa ascolti di più</span></button>
      ${muGenres(MU.lib).filter(g=>g.tr.length>=2).map(g=>`<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'genre',id:g.k};MU.limit=200;renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto gn-cv" style="--c:${esc(g.c)}"><b>${esc(g.n)}</b></span><b>${esc(g.n)}</b><span>${g.tr.length} ${plural(g.tr.length,'brano','brani')}</span></button>`).join('')}
      <button class="mu-card" data-ma="${A(()=>plNew())}"><span class="mcv" style="background:var(--p2)">${ico('plus')}</span><b>Nuova playlist</b><span>Crea una raccolta</span></button>
      ${Object.keys(muDeleted()).length?`<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'trash'};renderMusic();scrollTo(0,0);})}"><span class="mcv" style="background:var(--p2)">${ico('trash')}</span><b>Cestino</b><span>${Object.keys(muDeleted()).length} eliminati</span></button>`:''}</div>`;}
  body.innerHTML=html;muCovers(body);
}
function albumCard(a,A){const ids=a.tr.map(t=>t.i);return `<div class="mu-card" role="button" tabindex="0" data-ma="${A(()=>{MU.sel={k:'album',id:a.k};MU.limit=200;renderMusic();scrollTo(0,0);})}">${mcv(a.cv)}<b>${esc(a.al)}</b><span>${esc(a.a)}${a.y?' · '+esc(a.y):''}</span>${muOnline()?`<button class="mu-fab" type="button" aria-label="Riproduci ${esc(a.al)}" data-ma="${A(()=>{MU.shuffle=false;mPlayList(ids,0,a.al);})}"><svg><use href="#i-mplay"/></svg></button>`:''}</div>`;}

/* ---------- playlist e mi piace ---------- */
async function muLike(id){const L=muLikes();if(L.has(id))L.delete(id);else L.add(id);await put('music/likes',{ids:[...L]});mUI();}
function plNew(addId){
  openModal(`<div class="mh"><h2>Nuova playlist</h2><button class="x" data-close aria-label="Chiudi">×</button></div><form class="form" id="plf"><label class="f full"><span>Nome</span><input name="n" maxlength="60" required autofocus placeholder="Es. Per correre"></label></form>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="pl-ok" type="button">Crea</button></div>`);
  const go=async()=>{const n=$('#plf [name=n]').value.trim();if(!n)return;const id=uid();closeModal();await put('playlists/'+id,{name:n,ids:addId?[addId]:[],created:Date.now(),upd:Date.now()});toast(addId?`Aggiunto a “${n}”`:'Playlist creata','ok');};
  $('#pl-ok').onclick=go;$('#plf').onsubmit=e=>{e.preventDefault();go();};
}
async function plRename(pl){const n=await uiPrompt('Nuovo nome',pl.name);if(n&&n.trim())put('playlists/'+pl.id,{...body(pl),name:n.trim(),upd:Date.now()});}
async function plDelete(pl){MU.sel=null;await dropUndo('playlists/'+pl.id,'Playlist eliminata');}
async function plAdd(pl,id){const ids=(pl.ids||[]).filter(x=>x!==id).concat(id);await put('playlists/'+pl.id,{...body(pl),ids,upd:Date.now()});toast(`Aggiunto a “${pl.name}”`,'ok');}
async function plRemove(pl,id){await put('playlists/'+pl.id,{...body(pl),ids:(pl.ids||[]).filter(x=>x!==id),upd:Date.now()});}
function muMore(id){const t=MU.by[id];if(!t)return;const sel=MU.sel,pl=sel&&sel.k==='pl'&&sel.id!=='likes'&&sel.id!=='recent'?muPls().find(x=>x.id===sel.id):null;
  openModal(`<div class="mh"><h2 style="font-size:18px">${esc(t.t)}</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin:-8px 0 14px">${esc(t.a)}${t.al?' · '+esc(t.al):''}</p>
  <div class="mu-menu"><button data-m="radio">${ico('shuffle')}Radio da questo brano</button><button data-m="next">${ico('mnext')}Riproduci dopo questo</button><button data-m="queue">${ico('queue')}Aggiungi in coda</button>
  ${muPls().map(p=>`<button data-pl="${esc(p.id)}">${ico('plus')}Aggiungi a “${esc(p.name)}”</button>`).join('')}<button data-m="newpl">${ico('plus')}Nuova playlist con questo brano</button>
  ${pl?`<button data-m="rmpl">${ico('queue')}Togli da “${esc(pl.name)}”</button>`:''}${t.al?`<button data-m="album">${ico('music')}Vai all'album</button>`:''}<button data-m="artist">${ico('music')}Vai all'artista</button><button data-m="edit">${ico('note')}Modifica info</button>
  <button data-m="del" class="mu-del">${ico('trash')}Elimina dal dispositivo</button></div>`);
  DLG.querySelector('.mu-menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const m=b.dataset.m;closeModal();
    if(b.dataset.pl){const p=muPls().find(x=>x.id===b.dataset.pl);if(p)plAdd(p,id);}
    else if(m==='queue'){mQAdd(id);}
    else if(m==='edit'){muEdit(id);}
    else if(m==='next'){mQAdd(id,true);}
    else if(m==='del')muDelete(id);
    else if(m==='radio')muRadio(id);
    else if(m==='newpl')plNew(id);else if(m==='rmpl')plRemove(pl,id);
    else if(m==='album'){MU.sel={k:'album',id:(t.al||'(senza album)')+'\u0001'+(t.aa||t.a||'').toLowerCase()};MU.limit=200;location.hash='#musica';renderMusic();scrollTo(0,0);mClose();}
    else if(m==='artist'){MU.sel={k:'artist',id:t.a||'Artista sconosciuto'};MU.limit=200;location.hash='#musica';renderMusic();scrollTo(0,0);mClose();}});
}
/* ---------- eliminare brani (cestino di 30 giorni su ogni dispositivo) ---------- */
async function muDelete(id){
  const t=MU.by[id];if(!t)return;
  if(!await uiConfirm(`Eliminare «${t.t}» di ${t.a}?\n\nVerrà tolto dalla cartella della musica su PC e tablet. Per 30 giorni lo puoi ripristinare da Musica → Playlist → Cestino.`))return;
  const qi=MU.queue.indexOf(id);
  if(qi>=0){const cur=qi===MU.qi;MU.queue.splice(qi,1);MU.orig=MU.orig.filter(x=>x!==id);if(qi<=(MU.uqEnd??-1))MU.uqEnd--;if(qi<MU.qi)MU.qi--;
    if(cur){AU.pause();AU.removeAttribute('src');try{AU.load();}catch(e){}if(MU.qi>=MU.queue.length)MU.qi=MU.queue.length-1;if(MU.queue.length&&MU.qi>=0)mLoad(true);}mSave();}
  const del={...muDeleted()},lim=Date.now()-60*864e5;for(const k in del)if((del[k].at||0)<lim)delete del[k];
  del[id]={at:Date.now(),t:t.t,a:t.a,al:t.al||''};
  if(!await put('music/deleted',{ids:del}))return;
  muSetLib({tracks:MU.lib,at:MU.libAt});renderMusic();mUI();
  toast(`«${t.t}» eliminato`,'ok');
  if(muOnline())fetch(muUrl('del',id),{cache:'no-store'}).catch(()=>{});
}
async function muDeleteMany(ids){
  ids=ids.filter(id=>MU.by[id]);if(!ids.length)return false;
  const n=ids.length;
  if(!await uiConfirm(`Eliminare ${n} ${plural(n,'brano','brani')}?\n\n${ids.slice(0,6).map(id=>'• '+MU.by[id].t+' — '+MU.by[id].a).join('\n')}${n>6?`\n…e altri ${n-6}`:''}\n\nVerranno tolti dalla cartella della musica. Per 30 giorni li puoi ripristinare da Musica → Playlist → Cestino.`))return false;
  const gone=new Set(ids);
  if(MU.queue.some(x=>gone.has(x))){const cur=MU.queue[MU.qi];MU.queue=MU.queue.filter(x=>!gone.has(x));MU.orig=MU.orig.filter(x=>!gone.has(x));
    if(gone.has(cur)){AU.pause();AU.removeAttribute('src');try{AU.load();}catch(e){}MU.qi=Math.min(MU.qi,MU.queue.length-1);if(MU.queue.length&&MU.qi>=0)mLoad(true);}else MU.qi=MU.queue.indexOf(cur);mSave();}
  const del={...muDeleted()},lim=Date.now()-60*864e5;for(const k in del)if((del[k].at||0)<lim)delete del[k];
  for(const id of ids){const t=MU.by[id];del[id]={at:Date.now(),t:t.t,a:t.a,al:t.al||''};}
  if(!await put('music/deleted',{ids:del}))return false;
  muSetLib({tracks:MU.lib,at:MU.libAt});mUI();
  toast(`${n} ${plural(n,'brano eliminato','brani eliminati')}`,'ok');
  if(muOnline())for(const id of ids)fetch(muUrl('del',id),{cache:'no-store'}).catch(()=>{});
  return true;
}
/* ---------- selezione multipla ---------- */
const MSEL={on:false,ids:new Set()};
function mselToggleMode(on){MSEL.on=on;MSEL.ids.clear();document.body.classList.toggle('msel',on);renderMusic();mselBar();}
function mselBar(){let b=$('#msel-bar');
  if(!MSEL.on){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='msel-bar';b.className='msel-bar';document.body.appendChild(b);
    b.addEventListener('click',async e=>{const x=e.target.closest('[data-ms]');if(!x)return;const a=x.dataset.ms,ids=[...MSEL.ids];
      if(a==='x')return mselToggleMode(false);
      if(a==='all'){const vis=[...document.querySelectorAll('#mu-body [data-mr]')].map(r=>(MU.lists[r.dataset.ctx]||[])[+r.dataset.mr]).filter(Boolean);const allOn=vis.every(i=>MSEL.ids.has(i));vis.forEach(i=>allOn?MSEL.ids.delete(i):MSEL.ids.add(i));renderMusic();return mselBar();}
      if(!ids.length){toast('Tocca i brani da selezionare','');return;}
      if(a==='del'){if(await muDeleteMany(ids))mselToggleMode(false);}
      else if(a==='queue'){if(MU.qi<0)mPlayList(ids,0,'Selezione');else{MU.queue.push(...ids);MU.orig.push(...ids);mSave();mUI();toast(`${ids.length} in coda`,'ok');}mselToggleMode(false);}
      else if(a==='pl'){mselPlaylist(ids);}});}
  const n=MSEL.ids.size;
  b.innerHTML=`<span class="msel-n"><b>${n}</b><span class="lw"> ${plural(n,'selezionato','selezionati')}</span></span><button class="btn ghost sm" data-ms="all" type="button">Tutti</button>
    <button class="btn sm" data-ms="queue" type="button" aria-label="Aggiungi in coda" ${n?'':'disabled'}>${ico('queue')}In coda</button><button class="btn sm" data-ms="pl" type="button" aria-label="Aggiungi a una playlist" ${n?'':'disabled'}>${ico('plus')}Playlist</button>
    <button class="btn sm mu-del" data-ms="del" type="button" ${n?'':'disabled'}>${ico('trash')}Elimina</button><button class="btn ghost sm" data-ms="x" type="button" aria-label="Esci dalla selezione">Annulla</button>`;
}
function mselPlaylist(ids){
  openModal(`<div class="mh"><h2>Aggiungi ${ids.length} ${plural(ids.length,'brano','brani')}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="mu-menu">${muPls().map(p=>`<button data-pl="${esc(p.id)}">${ico('plus')}${esc(p.name)}</button>`).join('')}<button data-pl="">${ico('plus')}Nuova playlist</button></div>`);
  DLG.querySelector('.mu-menu').addEventListener('click',async e=>{const b=e.target.closest('[data-pl]');if(!b)return;closeModal();
    let p=b.dataset.pl?muPls().find(x=>x.id===b.dataset.pl):null;
    if(!p){const name=await uiPrompt('Nome della nuova playlist');if(!name||!name.trim())return;const id='pl'+Date.now().toString(36);p={id,name:name.trim(),ids:[],created:Date.now()};}
    const all=(p.ids||[]).filter(x=>!ids.includes(x)).concat(ids);
    await put('playlists/'+p.id,{...body(p),ids:all,upd:Date.now()});toast(`${ids.length} aggiunti a “${p.name}”`,'ok');mselToggleMode(false);});
}
async function muRestore(id){
  const del={...muDeleted()};const x=del[id];delete del[id];
  if(!await put('music/deleted',{ids:del}))return;
  toast(`«${(x&&x.t)||'Brano'}» ripristinato`,'ok');
  if(muOnline())fetch(muUrl('restore',id),{cache:'no-store'}).then(()=>setTimeout(()=>muLoadLib(true),2500)).catch(()=>{});
  renderMusic();
}
const mRecent=()=>{try{return JSON.parse(localStorage.getItem('capri-mrecent')||'[]');}catch(e){return[];}};
function mPushRecent(id){try{const r=mRecent().filter(x=>x!==id);r.unshift(id);localStorage.setItem('capri-mrecent',JSON.stringify(r.slice(0,50)));}catch(e){}}

/* ---------- ascolti (conteggio, per playlist automatiche e statistiche) ---------- */
const mPlays=()=>((CACHE.music&&CACHE.music.get('plays'))||{});
let mCountT=0,mCountQ={};
function mCount(id){if(!id)return;mCountQ[id]=(mCountQ[id]||0)+1;clearTimeout(mCountT);mCountT=setTimeout(mCountFlush,4000);}
async function mCountFlush(){const q=mCountQ;mCountQ={};if(!Object.keys(q).length)return;
  const p=mPlays(),ids={...(p.ids||{})},days={...(p.days||{})},art={...(p.art||{})},today=isoDay();
  const gm={...(p.gm||{})},mo=today.slice(0,7);gm[mo]={...(gm[mo]||{})};
  for(const[id,n]of Object.entries(q)){const o=ids[id]||[0,0];ids[id]=[o[0]+n,Date.now()];days[today]=(days[today]||0)+n;const t=MU.by[id];if(t){const a=(t.aa||t.a||'').trim()||'Artista sconosciuto';art[a]=(art[a]||0)+n;}
    const g=muGenre(id);if(g)gm[mo][g]=(gm[mo][g]||0)+n;}
  const keep=Object.keys(days).sort().slice(-800);const d2={};keep.forEach(k=>d2[k]=days[k]);
  const gk=Object.keys(gm).sort().slice(-36),gm2={};gk.forEach(k=>gm2[k]=gm[k]);
  await put('music/plays',{ids,days:d2,art,gm:gm2,upd:Date.now()});}
/* ---------- brani salvati sul telefono (ascolto senza tablet) ---------- */
const OFF={
  ok:()=>!!(window.caches&&window.isSecureContext),
  ids(){try{return new Set(JSON.parse(localStorage.getItem('capri-offline')||'[]'));}catch(e){return new Set();}},
  save(set){try{localStorage.setItem('capri-offline',JSON.stringify([...set]));}catch(e){}},
  key:id=>new URL('offline-music/'+id,location.href).href,
  urls:{},
  async url(id){if(!OFF.ok())return null;if(OFF.urls[id])return OFF.urls[id];try{const c=await caches.open('capri-offline');const r=await c.match(OFF.key(id));if(!r)return null;const u=URL.createObjectURL(await r.blob());OFF.urls[id]=u;return u;}catch(e){return null;}},
  busy:false,stop:false,
  async add(ids){
    if(!OFF.ok()){toast('Per salvare sul telefono apri Capri dall\'indirizzo con il lucchetto (Tailscale)','err');return;}
    if(!muOnline()){toast('Serve il tablet acceso per salvare i brani','err');return;}
    if(OFF.busy)return;OFF.busy=true;OFF.stop=false;const have=OFF.ids(),todo=ids.filter(i=>!have.has(i)&&MU.by[i]);let n=0,bytes=0;
    try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();}catch(e){}
    const c=await caches.open('capri-offline');
    for(const id of todo){if(OFF.stop)break;OFF.msg=`Salvo sul telefono ${n+1} di ${todo.length}…`;muStatus();
      try{const r=await fetch(muUrl('a',id),{cache:'no-store'});if(!r.ok||r.status===206)throw new Error('errore '+r.status);const b=await r.blob();bytes+=b.size;
        await c.put(OFF.key(id),new Response(b,{headers:{'Content-Type':b.type||'audio/mpeg'}}));have.add(id);OFF.save(have);n++;}
      catch(e){if(/quota/i.test(String(e&&e.name)+String(e&&e.message))){toast('Spazio del telefono esaurito per Capri','err');break;}}}
    OFF.busy=false;OFF.msg='';muStatus();renderMusic();toast(`${n} ${plural(n,'brano salvato','brani salvati')} sul telefono (${fmtB(bytes)})`,'ok');
  },
  async remove(ids){const have=OFF.ids();try{const c=await caches.open('capri-offline');for(const id of ids){await c.delete(OFF.key(id));have.delete(id);if(OFF.urls[id]){URL.revokeObjectURL(OFF.urls[id]);delete OFF.urls[id];}}}catch(e){}OFF.save(have);renderMusic();}
};
/* ---------- playlist automatiche ---------- */
/* ---------- generi (calcolati dal tablet: tag del file, MusicBrainz, IA locale; scelte a mano) ---------- */
const GEN_DEF=[['trap','Trap e drill','#8b5cf6'],['hiphop','Hip hop e rap','#4d8dff'],['metal','Metal','#b0b0b8'],['punk','Punk','#ff7a2e'],['house','House e techno','#00e5b0'],['elettronica','Elettronica e dance','#22d3ee'],['lofi','Lo-fi e chill','#94a3b8'],['latin','Latin e reggaeton','#ffd23f'],['reggae','Reggae','#3dff9a'],['rnb','R&B e soul','#c084fc'],['jazz','Jazz e blues','#e0a458'],['classica','Classica','#f5f5f7'],['colonne','Colonne sonore','#7dd3fc'],['cantautori','Cantautori','#fb7185'],['folk','Folk e country','#a3e635'],['indie','Indie e alternative','#ffb547'],['rock','Rock','#ff2d55'],['pop','Pop','#ff4fd8']].map(([k,n,c])=>({k,n,c}));
const gDoc=()=>((CACHE.music&&CACHE.music.get('generi'))||{});
const gFams=()=>{const f=gDoc().fam;return Array.isArray(f)&&f.length?f:GEN_DEF;};
const gFam=k=>gFams().find(f=>f.k===k)||{k,n:k||'Senza genere',c:'#55555c'};
const muGenre=id=>(gDoc().ids||{})[id]||'';
try{MU.gen=localStorage.getItem('capri-mu-gen')||'';}catch(e){MU.gen='';}
/* brani per genere, dal più numeroso */
function muGenres(list){const m=new Map();for(const t of list){const g=muGenre(t.i);if(!g)continue;if(!m.has(g))m.set(g,[]);m.get(g).push(t);}
  return [...m].map(([k,tr])=>({...gFam(k),tr})).sort((a,b)=>b.tr.length-a.tr.length);}
/* scegli il genere a mano per un artista o un brano (vuoto = torna automatico) */
function genrePick({artista,id,title,cur}){
  openModal(`<div class="mh"><h2>Genere</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">${esc(title||'')}${artista?' · vale per tutti i suoi brani':''}</p>
    <div class="gn-pick">${gFams().map(f=>`<button class="btn${f.k===cur?' on':''}" data-gk="${esc(f.k)}" type="button" style="--c:${esc(f.c)}"><i></i>${esc(f.n)}</button>`).join('')}</div>
    <div class="mf"><button class="btn ghost" data-gk="" type="button">Torna automatico</button><span class="sp"></span><button class="btn pri" data-close type="button">Chiudi</button></div>`);
  DLG.querySelectorAll('[data-gk]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await dlApi('POST','api/generi',{artista,id,g:b.dataset.gk});closeModal();toast(b.dataset.gk?'Genere: '+gFam(b.dataset.gk).n:'Genere di nuovo automatico','ok');}catch(e){toast(errMsg(e),'err');b.disabled=false;}});}
const MUAUTO={
  added:{name:'Aggiunte di recente',kick:'Ultimi 30 giorni',ids:()=>MU.lib.filter(t=>(+t.m||0)>=Date.now()/1000-30*86400).sort((a,b)=>(+b.m||0)-(+a.m||0)).map(t=>t.i)},
  top:{name:'Più ascoltate',kick:'Le tue preferite di sempre',ids:()=>{const p=mPlays().ids||{};return Object.keys(p).filter(i=>MU.by[i]).sort((a,b)=>p[b][0]-p[a][0]||p[b][1]-p[a][1]).slice(0,100);}},
  never:{name:'Mai ascoltate',kick:'Da scoprire',ids:()=>{const p=mPlays().ids||{};return MU.lib.filter(t=>!p[t.i]).map(t=>t.i);}},
  offline:{name:'Sul telefono',kick:'Si sentono anche senza tablet',ids:()=>[...OFF.ids()].filter(i=>MU.by[i])},
  dups:{name:'Doppioni',kick:'Stesso titolo e artista',ids:()=>muDups().flat()},
};
const dupKey=t=>norm(String(t.aa||t.a||''))+'|'+norm(String(t.t||'')).replace(/\s*[\(\[][^\)\]]*(official|audio|video|lyrics?|testo|remaster|hd|hq|4k)[^\)\]]*[\)\]]/gi,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function muDups(){const g={};for(const t of MU.lib){const k=dupKey(t);(g[k]=g[k]||[]).push(t);}return Object.values(g).filter(x=>x.length>1).map(x=>x.sort((a,b)=>(+b.s||0)-(+a.s||0)).map(t=>t.i));}
/* radio: parte da un brano e continua con lo stesso artista, lo stesso album e quelli aggiunti nello stesso periodo */
function muRadio(id){const s0=MU.by[id];if(!s0)return;const art=norm(s0.aa||s0.a||''),al=norm(s0.al||''),m=+s0.m||0,p=mPlays().ids||{};
  const score=t=>(norm(t.aa||t.a||'')===art?5:0)+(al&&norm(t.al||'')===al?3:0)+(Math.abs((+t.m||0)-m)<45*86400?2:0)+((p[t.i]||[0])[0]>2?1:0)+Math.random()*2.5;
  const pool=MU.lib.filter(t=>t.i!==id).map(t=>[score(t),t.i]).sort((a,b)=>b[0]-a[0]).slice(0,60).map(x=>x[1]);
  MU.shuffle=false;mPlayList([id,...shuffleArr(pool.slice(0,15)),...shuffleArr(pool.slice(15))],0,'Radio da «'+s0.t+'»');}
/* ---------- spegnimento programmato ---------- */
const SLEEP={t:0,end:0,eot:false};
function sleepSet(min){clearTimeout(SLEEP.t);SLEEP.eot=false;SLEEP.end=0;
  if(min==='eot'){SLEEP.eot=true;toast('La musica si ferma alla fine di questo brano','ok');}
  else if(min){SLEEP.end=Date.now()+min*60000;SLEEP.t=setTimeout(()=>{fadeStop();},min*60000);toast(`La musica si ferma tra ${min} minuti`,'ok');}
  else toast('Spegnimento programmato tolto','ok');const e=$('#mpf-sl');if(e)e.textContent=SLEEP.eot?'fine':SLEEP.end?min+'′':'';mUI();}
function fadeStop(){const v0=AU.volume;let k=0;const iv=setInterval(()=>{k++;AU.volume=Math.max(0,v0*(1-k/20));if(k>=20){clearInterval(iv);AU.pause();AU.volume=v0;SLEEP.end=0;mUI();}},150);}
function sleepModal(){const left=SLEEP.end?Math.ceil((SLEEP.end-Date.now())/60000):0;
  openModal(`<div class="mh"><h2>Spegnimento programmato</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  ${left||SLEEP.eot?`<p class="mini" style="margin:-6px 0 12px">Attivo: ${SLEEP.eot?'alla fine del brano':`tra ${left} min`}.</p>`:''}
  <div class="mu-menu">${[15,30,45,60,90].map(m=>`<button data-sl="${m}">${ico('moon')}Tra ${m} minuti</button>`).join('')}<button data-sl="eot">${ico('moon')}Alla fine del brano</button>${left||SLEEP.eot?`<button data-sl="0">${ico('refresh')}Togli</button>`:''}</div>`);
  DLG.querySelector('.mu-menu').addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(!b)return;closeModal();const v=b.dataset.sl;sleepSet(v==='eot'?'eot':+v);});}
/* ---------- sveglia con la musica (suona il tablet) ---------- */
const DOWS=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
function alarmModal(){const c={on:false,ora:'07:00',days:[0,1,2,3,4],src:'likes',min:30,vol:9,...((CACHE.music&&CACHE.music.get('alarm'))||{})};
  const srcs=[['likes','Mi piace'],['added','Aggiunte di recente'],['top','Più ascoltate'],['all','Tutta la musica'],...muPls().map(p=>[p.id,p.name])];
  openModal(`<div class="mh"><h2>Sveglia con la musica</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:-6px 0 14px">Suona il <b>tablet</b>, dal suo altoparlante, con il volume che sale piano. Serve l'app Termux:API sul tablet. Tienilo in carica vicino al letto.</p>
  <form class="form" id="alf"><label class="f row"><input type="checkbox" name="on" ${c.on?'checked':''}><span>Sveglia attiva</span></label>
    <label class="f"><span>Ora</span><input type="time" name="ora" value="${esc(c.ora)}" required></label>
    <label class="f"><span>Dura al massimo</span><select name="min">${[10,20,30,45,60].map(m=>`<option value="${m}"${+c.min===m?' selected':''}>${m} minuti</option>`).join('')}</select></label>
    <div class="f full"><span>Giorni</span><div class="al-days">${DOWS.map((d,i)=>`<label><input type="checkbox" name="d" value="${i}" ${c.days.includes(i)?'checked':''}><b>${d}</b></label>`).join('')}</div></div>
    <label class="f"><span>Musica</span><select name="src">${srcs.map(([v,l])=>`<option value="${esc(v)}"${c.src===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="f"><span>Volume finale</span><input type="range" name="vol" min="2" max="15" value="${+c.vol||9}"></label></form>
  <div class="mf"><button class="btn ghost" id="al-test" type="button">${ico('play')}Prova 1 minuto</button><span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="al-ok" type="button">Salva</button></div>`);
  const read=()=>{const f=$('#alf');return{on:f.on.checked,ora:f.ora.value||'07:00',min:+f.min.value,src:f.src.value,vol:+f.vol.value,days:[...f.querySelectorAll('[name=d]:checked')].map(x=>+x.value)};};
  $('#al-ok').onclick=async()=>{const v=read();if(await put('music/alarm',{...v,upd:Date.now()})){closeModal();toast(v.on?`Sveglia alle ${v.ora}${v.days.length===7?' tutti i giorni':v.days.length?' ('+v.days.map(i=>DOWS[i]).join(', ')+')':''}`:'Sveglia spenta','ok');renderMusic();}};
  $('#al-test').onclick=async()=>{try{await dlApi('POST','api/sveglia',{prova:true,cfg:read()});toast('Il tablet suona per un minuto','ok');}catch(e){toast(errMsg(e),'err');}};
}
function alarmBanner(run,cur){let b=$('#al-bn');if(!run){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='al-bn';b.className='al-bn';document.body.appendChild(b);b.addEventListener('click',e=>{if(e.target.closest('[data-alstop]')){dlApi('POST','api/sveglia',{stop:true}).catch(()=>{});b.remove();}});}
  b.innerHTML=`${ico('bell')}<span><b>Sveglia</b>${cur?' · '+esc(cur):''}</span><button class="btn sm pri" data-alstop type="button">Ferma</button>`;}
if(LOCAL)setTimeout(()=>fetch('api/sveglia',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.run)alarmBanner(true,j.cur);}).catch(()=>{}),3000);
/* ---------- modalità festa: gli ospiti chiedono canzoni dal loro telefono ---------- */
const PT={on:false,code:'',host:'',url:'',after:0};
const myHostId=(()=>{try{let v=localStorage.getItem('capri-host-id');if(!v){v='h'+Math.random().toString(36).slice(2,10);localStorage.setItem('capri-host-id',v);}return v;}catch(e){return 'h-'+Date.now();}})();
const partyIsMine=()=>PT.on&&PT.host===myHostId;
function partyEvent(pl){
  if(pl.on===false){const was=PT.on;Object.assign(PT,{on:false,code:'',host:''});if(was)toast('Modalità festa finita','ok');renderMusic();return;}
  if(pl.code){Object.assign(PT,{on:true,code:pl.code,host:pl.host});renderMusic();}
  if(pl.add&&partyIsMine()){const id=pl.add.id;if(!MU.by[id])return;
    if(MU.qi<0||!MU.queue.length){mPlayList([id],0,'Festa');}
    else{const at=Math.min(MU.queue.length,MU.qi+1+PT.after);MU.queue.splice(at,0,id);MU.orig.push(id);PT.after++;mSave();mUI();if(!$('#mpf-q').hidden)mQueue();}
    toast(`🎉 ${pl.add.by?pl.add.by+' ha chiesto':'Richiesta'}: ${pl.add.t}`,'ok');}
}
function partyNow(){if(!partyIsMine())return;const t=MU.by[MU.queue[MU.qi]];
  fetch('api/festa',{method:'POST',headers:{'X-Capri':'1','Content-Type':'application/json'},body:JSON.stringify({host:myHostId,ora:t&&!AU.paused?{i:t.i,t:t.t,a:t.a,pic:t.pic}:null})}).catch(()=>{});}
async function partyModal(){let st={};try{st=await dlApi('GET','api/festa');}catch(e){}Object.assign(PT,{on:!!st.on,code:st.code||'',host:st.host||'',url:st.url||''});
  const draw=()=>{const lan=PT.url;
    DLG.querySelector('#pt-b').innerHTML=PT.on?`<div class="pt-code">${esc(PT.code)}</div>
      <p style="text-align:center;margin:0 0 14px">Gli ospiti, collegati al <b>Wi-Fi di casa</b>, aprono<br><b class="pt-url">${esc(lan||'http://<indirizzo del tablet>:8081/festa')}</b><br>e scrivono questo codice.</p>
      ${partyIsMine()?'<p class="mini" style="text-align:center">Le canzoni chieste finiscono nella coda di <b>questo dispositivo</b>, una dopo l\'altra dopo quella che suona.</p>':'<p class="mini" style="text-align:center;color:#ff2e93">La musica della festa suona su un altro dispositivo. Per farla suonare qui, spegni e riaccendi la festa da questo.</p>'}
      ${(st.req||[]).length?`<div class="pt-req"><b>Chieste finora</b>${st.req.slice(-8).reverse().map(r=>`<div>${esc(r.t)} <span class="mini">${r.by?'· '+esc(r.by):''}</span></div>`).join('')}</div>`:''}`
      :`<p style="margin:0 0 6px">Chi è a casa tua può chiedere canzoni dal proprio telefono: apre una pagina sul Wi-Fi, scrive un codice e sceglie dalla tua musica. Non vede nient'altro di Capri.</p><p class="mini">La festa dura al massimo 8 ore. Le canzoni suonano su questo dispositivo.</p>`;
    DLG.querySelector('#pt-go').textContent=PT.on?'Finisci la festa':'Inizia la festa';};
  openModal(`<div class="mh"><h2>🎉 Modalità festa</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div id="pt-b"></div>
  <div class="mf">${PT.on?'<button class="btn ghost" id="pt-copy" type="button">Copia l\'indirizzo</button>':''}<span class="sp"></span><button class="btn pri" id="pt-go" type="button"></button></div>`);
  draw();
  $('#pt-go').onclick=async()=>{try{const j=await dlApi('POST','api/festa',{on:!PT.on,host:myHostId});Object.assign(PT,{on:!!j.on,code:j.code||'',host:j.on?myHostId:'',url:j.url||PT.url});PT.after=0;
      if(PT.on){partyNow();closeModal();partyModal();}else{closeModal();toast('Festa finita','ok');}renderMusic();}catch(e){toast(errMsg(e),'err');}};
  const cp=$('#pt-copy');if(cp)cp.onclick=async()=>{if(await copyText(PT.url+'?c='+PT.code))toast('Indirizzo copiato','ok');};
}
if(LOCAL)setTimeout(()=>fetch('api/festa',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.on)Object.assign(PT,{on:true,code:j.code,host:j.host,url:j.url||''});}).catch(()=>{}),2500);
AU.addEventListener('play',partyNow);AU.addEventListener('pause',partyNow);
/* ---------- statistiche ---------- */
/* I tuoi generi: quanto ascolti di ogni genere, cosa ascolti ultimamente, cosa c'è in libreria ma suona poco */
function muGenreStats(){const p=mPlays(),ids=p.ids||{},gm=p.gm||{};const lib=muGenres(MU.lib);if(!lib.length)return'';
  const all={},rec={},lim=Date.now()-30*864e5;let tot=0,rtot=0;
  for(const[id,[n,last]]of Object.entries(ids)){const g=muGenre(id);if(!g)continue;all[g]=(all[g]||0)+n;tot+=n;if(last>=lim){rec[g]=(rec[g]||0)+n;rtot+=n;}}
  const mo=isoDay().slice(0,7);if(gm[mo]){for(const k in rec)delete rec[k];rtot=0;for(const[g,n]of Object.entries(gm[mo])){rec[g]=n;rtot+=n;}} // il mese in corso, se registrato, è più preciso
  if(!tot)return `<div class="ms-c"><h3>I tuoi generi</h3><p class="mini">Nella tua libreria: ${lib.slice(0,4).map(g=>`<b>${esc(g.n)}</b> (${g.tr.length})`).join(', ')}. Ascolta un po' e qui vedrai quali preferisci.</p></div>`;
  const top=Object.entries(all).sort((a,b)=>b[1]-a[1]),mx=top[0][1],pct=n=>Math.round(n/tot*100);
  const rTop=Object.entries(rec).sort((a,b)=>b[1]-a[1])[0];
  const libN=MU.lib.length,neglect=lib.filter(g=>g.tr.length/libN>=.12&&(all[g.k]||0)/tot<.04)[0];
  // in crescita: quota di questo mese rispetto ai mesi prima
  const months=Object.keys(gm).sort(),prev={};let ptot=0;for(const m of months)if(m<mo)for(const[g,n]of Object.entries(gm[m])){prev[g]=(prev[g]||0)+n;ptot+=n;}
  const up=rtot>=15&&ptot>=15?Object.entries(rec).map(([g,n])=>[g,n/rtot-(prev[g]||0)/ptot]).sort((a,b)=>b[1]-a[1])[0]:null;
  return `<div class="ms-c gn-st"><h3>I tuoi generi</h3>
    <p class="gn-love">Il genere che ascolti di più è <b style="color:${esc(gFam(top[0][0]).c)}">${esc(gFam(top[0][0]).n)}</b>: ${pct(top[0][1])}% dei tuoi ascolti.</p>
    ${top.slice(0,8).map(([g,n])=>`<div class="ms-a"><span>${esc(gFam(g).n)}</span><i style="width:${n/mx*100}%;background:${esc(gFam(g).c)}"></i><b>${pct(n)}%</b></div>`).join('')}
    <ul class="gn-notes">${rTop&&rTop[0]!==top[0][0]?`<li>Ultimamente però ascolti soprattutto <b>${esc(gFam(rTop[0]).n)}</b>.</li>`:''}
      ${up&&up[1]>.08?`<li>In crescita questo mese: <b>${esc(gFam(up[0]).n)}</b> (+${Math.round(up[1]*100)} punti).</li>`:''}
      ${neglect?`<li>Hai ${neglect.tr.length} brani di <b>${esc(neglect.n)}</b> ma li ascolti poco: <button class="tag" type="button" data-ma-gen="${esc(neglect.k)}">riascoltali</button></li>`:''}</ul></div>`;}
function muStatsHtml(){const p=mPlays(),ids=p.ids||{},days=p.days||{},art=p.art||{};const tot=Object.values(days).reduce((a,b)=>a+b,0);
  const d0=new Date(),sum=n=>{let x=0;for(let i=0;i<n;i++){const d=new Date(d0);d.setDate(d.getDate()-i);x+=days[isoDay(d)]||0;}return x;};
  const yr=String(d0.getFullYear()),yTot=Object.entries(days).filter(([k])=>k.startsWith(yr)).reduce((a,[,v])=>a+v,0);
  const top=Object.keys(ids).filter(i=>MU.by[i]).sort((a,b)=>ids[b][0]-ids[a][0]).slice(0,10);
  const ta=Object.entries(art).sort((a,b)=>b[1]-a[1]).slice(0,8);const maxA=ta.length?ta[0][1]:1;
  const wk=[];for(let i=27;i>=0;i--){const d=new Date(d0);d.setDate(d.getDate()-i);const k=isoDay(d);wk.push([k,days[k]||0]);}const maxD=Math.max(1,...wk.map(x=>x[1]));
  const bestDay=Object.entries(days).sort((a,b)=>b[1]-a[1])[0];
  const box=(n,l)=>`<div class="ms-k"><b>${n.toLocaleString('it-IT')}</b><span>${l}</span></div>`;
  if(!tot)return `<div class="mu-empty"><b>Ancora nessun ascolto</b>Capri conta un brano dopo 30 secondi di ascolto. Torna qui tra qualche giorno.</div>`;
  return `<div class="ms">${d0.getMonth()===11?`<div class="ms-yr"><span class="mini">Il tuo ${yr} in musica</span><b>${yTot.toLocaleString('it-IT')} ascolti</b>${ta[0]?`<span>Artista dell'anno: <b>${esc(ta[0][0])}</b></span>`:''}${top[0]?`<span>Brano dell'anno: <b>${esc(MU.by[top[0]].t)}</b></span>`:''}</div>`:''}
    <div class="ms-ks">${box(sum(7),'ascolti in 7 giorni')}${box(sum(30),'in 30 giorni')}${box(yTot,'nel '+yr)}${box(Object.keys(ids).length,'brani diversi')}</div>
    <div class="ms-c"><h3>Ultime 4 settimane</h3><div class="ms-bars">${wk.map(([k,v])=>`<i style="height:${Math.max(3,v/maxD*100)}%" title="${k.split('-').reverse().join('/')}: ${v}"></i>`).join('')}</div>${bestDay?`<p class="mini">Giorno record: ${bestDay[0].split('-').reverse().join('/')} con ${bestDay[1]} ${plural(bestDay[1],'ascolto','ascolti')}.</p>`:''}</div>
    ${muGenreStats()}
    <div class="ms-c"><h3>Artisti più ascoltati</h3>${ta.map(([a,v])=>`<div class="ms-a"><span>${esc(a)}</span><i style="width:${v/maxA*100}%"></i><b>${v}</b></div>`).join('')}</div>
    <div class="ms-c"><h3>Brani più ascoltati</h3><ol class="ms-t">${top.map(i=>`<li><b>${esc(MU.by[i].t)}</b> <span>${esc(MU.by[i].a)} · ${ids[i][0]} ${plural(ids[i][0],'volta','volte')}</span></li>`).join('')}</ol></div></div>`;}
/* ---------- riproduzione ---------- */
function shuffleArr(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function mPlayList(ids,start,from){
  if(!ids.length)return;
  if(!muOnline()){const off=OFF.ids();ids=ids.filter(i=>off.has(i));if(!ids.length){toast('Il tablet non è raggiungibile e questi brani non sono salvati sul telefono','err');return;}start=0;toast('Senza tablet: suono i brani salvati sul telefono','ok');}
  MU.orig=ids.slice();MU.from=from||'';MU.uqEnd=-1;start=Math.max(0,Math.min(start||0,ids.length-1));
  if(MU.shuffle){const first=ids[start],rest=shuffleArr(ids.filter((_,j)=>j!==start));MU.queue=[first,...rest];MU.qi=0;}else{MU.queue=ids.slice();MU.qi=start;}
  MU.errs=0;mLoad(true);
}
async function mLoad(play,pos){
  const id=MU.queue[MU.qi],t=MU.by[id];if(!t){mUI();return;}
  if(REC.on&&REC.id!==id)recStop();if(id!==MU.loadedId)MU.lastPos=0;
  let u=null;
  if(OFF.ids().has(id)&&(!muOnline()||OFF.prefer)){u=await OFF.url(id);}
  if(!u)u=muUrl('a',id);
  if(!u){const ou=await OFF.url(id);if(ou)u=ou;else{toast('Il tablet non è collegato','err');return;}}
  if(MU.queue[MU.qi]!==id)return;
  MU.loadedId=id;AU.src=u;if(pos)AU.addEventListener('loadedmetadata',()=>{try{AU.currentTime=pos;}catch(e){}},{once:true});
  MU.loadedAt=Date.now();
  if(play){const p=AU.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='NotAllowedError')muTapToPlay();});}
  mPushRecent(id);mSession(t);mUI();mSave();
}
function mToggle(){if(MU.qi<0||!MU.queue.length){const ids=muFilter(MU.lib).map(t=>t.i);if(ids.length)mPlayList(ids,0,'Tutti i brani');return;}
  if(REC.on){REC.n=Math.min(REC.n,2);recTry();return;} // in attesa della rete: il tocco su ▶ riprova subito
  if(!AU.src||AU.error||(AU.paused&&Date.now()-(MU.loadedAt||0)>4*3600e3)){mLoad(true,AU.src&&!AU.error?AU.currentTime:(MU.lastPos||MU.restorePos||0));MU.restorePos=0;return;}
  if(AU.paused){const p=AU.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='NotAllowedError')muTapToPlay();else mLoad(true,AU.currentTime);});}else AU.pause();}
function mNext(auto){if(!MU.queue.length)return;
  if(auto&&MU.repeat==='one'){AU.currentTime=0;AU.play().catch(()=>{});return;}
  if(auto&&MU.bad&&MU.bad.size){let j=MU.qi+1;while(j<MU.queue.length&&MU.bad.has(MU.queue[j]))j++;if(j<MU.queue.length&&j>MU.qi+1){MU.qi=j-1;}}
  if(MU.qi<MU.queue.length-1)MU.qi++;else if(MU.repeat==='all'||!auto){MU.qi=0;MU.uqEnd=-1;}else{AU.pause();AU.currentTime=0;mUI();return;}
  mLoad(true);}
function mPrev(){if(AU.currentTime>3){AU.currentTime=0;return;}if(MU.qi>0)MU.qi--;else if(MU.repeat==='all')MU.qi=MU.queue.length-1;mLoad(true);}
function mShuffle(){MU.shuffle=!MU.shuffle;const cur=MU.queue[MU.qi];
  if(MU.queue.length){const n=uqN(),uq=MU.queue.slice(MU.qi+1,MU.qi+1+n);
    if(MU.shuffle){const rest=MU.queue.slice(MU.qi+1+n).concat(MU.queue.slice(0,MU.qi));MU.queue=[cur,...uq,...shuffleArr(rest)];MU.qi=0;}
    else{const base=MU.orig.slice();for(const x of uq){const k=base.indexOf(x);if(k>=0)base.splice(k,1);}const ci=Math.max(0,base.indexOf(cur));MU.queue=base.slice(0,ci+1).concat(uq,base.slice(ci+1));MU.qi=ci;}
    MU.uqEnd=n?MU.qi+n:-1;}
  mSave();mUI();if(!$('#mpf-q').hidden)mQueue();toast(MU.shuffle?'Casuale attivo':'Casuale spento','ok');}
function mRepeat(){MU.repeat=MU.repeat==='off'?'all':MU.repeat==='all'?'one':'off';mSave();mUI();toast(MU.repeat==='off'?'Ripetizione spenta':MU.repeat==='all'?'Ripeti la coda':'Ripeti il brano','ok');}
function mSave(){try{localStorage.setItem('capri-mstate',JSON.stringify({queue:MU.queue.slice(0,2000),orig:MU.orig.slice(0,2000),qi:MU.qi,uqEnd:MU.uqEnd??-1,pos:Math.floor(AU.currentTime||0),shuffle:MU.shuffle,repeat:MU.repeat,from:MU.from,vol:AU.volume}));}catch(e){}}
try{const st=JSON.parse(localStorage.getItem('capri-mstate')||'null');if(st&&Array.isArray(st.queue)){Object.assign(MU,{queue:st.queue,orig:st.orig||st.queue,qi:st.qi??-1,uqEnd:st.uqEnd??-1,shuffle:!!st.shuffle,repeat:st.repeat||'off',from:st.from||''});MU.restorePos=st.pos||0;if(st.vol!=null)AU.volume=st.vol;}}catch(e){}
function mSession(t){if(!('mediaSession' in navigator))return;mSessionActions();try{const cu=t.cv?muCvUrl(t.cv,480):'';
  navigator.mediaSession.metadata=new MediaMetadata({title:t.t,artist:t.a,album:t.al||'',artwork:cu?[{src:cu,sizes:'512x512',type:'image/jpeg'}]:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});}catch(e){}}
/* iPhone a volte dimentica i gestori quando cambia brano: li registro di nuovo a ogni brano (vedi mSession) */
function mSessionActions(){if(!('mediaSession' in navigator))return;const ms=navigator.mediaSession,set=(a,f)=>{try{ms.setActionHandler(a,f);}catch(e){}};
  set('play',()=>mToggle());set('pause',()=>AU.pause());set('nexttrack',()=>mNext());set('previoustrack',()=>mPrev());
  set('seekto',d=>{if(d.seekTime!=null)AU.currentTime=d.seekTime;});/* niente ±10 s: con questi gestori iPhone e Android mostrano i salti di 10 secondi al posto di «brano precedente/successivo» */
  set('seekbackward',null);set('seekforward',null);}
mSessionActions();AU.addEventListener('playing',mSessionActions);
const icoUse=(el,name)=>{const u=el&&el.querySelector('use');if(u)u.setAttribute('href','#'+name);};
$('#mpf-sleep').onclick=()=>sleepModal();
window.capriTest=()=>({AU,MU,mPlays,mCountFlush,muRadio,sleepSet,OFF,MSEL}); /* per le prove automatiche */
setInterval(()=>{const e=$('#mpf-sl');if(!e)return;e.textContent=SLEEP.eot?'fine':SLEEP.end?Math.max(1,Math.ceil((SLEEP.end-Date.now())/60000))+'′':'';},10000);
/* sfondo del lettore grande: la copertina ridotta a 8×8 pixel in un canvas e poi allargata dal browser è già «sfocata»
   (sfumature morbide) senza il filtro blur(50px) a tutto schermo, che sui telefoni costava centinaia di millisecondi all'apertura */
let MBG=0;
function mBg(cv){const bg=$('#mpf-bg'),k=++MBG;if(!cv){bg.style.backgroundImage='none';return;}
  const u=muCvUrl(cv,160),im=new Image();im.decoding='async';
  im.onload=()=>{if(k!==MBG)return;try{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext("2d");x.drawImage(im,0,0,8,8);
    const d=x.getImageData(0,0,8,8),p=d.data;for(let i=0;i<p.length;i+=4){const m=(p[i]+p[i+1]+p[i+2])/3;for(let j=0;j<3;j++)p[i+j]=Math.max(0,Math.min(255,(m+(p[i+j]-m)*1.5)*.5));}
    x.putImageData(d,0,0);bg.classList.add('cnv');bg.style.backgroundImage=`url(${c.toDataURL()})`;}
    catch(e){bg.classList.remove('cnv');bg.style.backgroundImage=`url("${u}")`;}};
  im.onerror=()=>{if(k===MBG)bg.style.backgroundImage='none';};im.src=u;}
function mUI(){
  const id=MU.queue[MU.qi],t=MU.by[id],mp=$('#mp');const show=!!t;mp.hidden=!show;document.body.classList.toggle('has-mp',show);if(!t)return;
  const L=muLikes(),playing=!AU.paused&&!AU.ended;
  if(mp.dataset.id!==id){mp.dataset.id=id;
    for(const [c,tt,a] of [['#mp-cv','#mp-t','#mp-a'],['#mpf-cv','#mpf-t','#mpf-a']]){$(tt).textContent=t.t;$(a).textContent=t.a+(t.al?' · '+t.al:'');const cv=$(c);cv.innerHTML=ico('music');delete cv.dataset.cvd;if(t.cv){cv.dataset.cv=t.cv;muFillCover(cv);}else delete cv.dataset.cv;}
    mBg(t.cv);
    document.title=`${t.t} · ${t.a} — Capri`;}
  for(const b of ['#mp-play','#mpf-play']){icoUse($(b),playing?'i-mpause':'i-mplay');$(b).setAttribute('aria-label',playing?'Pausa':'Riproduci');}
  for(const b of ['#mp-like','#mpf-like'])$(b).classList.toggle('liked',L.has(id));
  for(const b of ['#mp-shuf','#mpf-shuf'])$(b).classList.toggle('on',MU.shuffle);
  for(const b of ['#mp-rep','#mpf-rep']){$(b).classList.toggle('on',MU.repeat!=='off');$(b).classList.toggle('one',MU.repeat==='one');}
  $('#mpf-from').textContent=MU.from?`Da: ${MU.from}`:'In riproduzione';
  if('mediaSession' in navigator)try{navigator.mediaSession.playbackState=playing?'playing':'paused';}catch(e){}
  if(!$('#mpf-q').hidden)mQueue();
  if(!$('#mpf-ly').hidden&&LY.id!==MU.queue[MU.qi])lyLoad();
  $$('#mu-body .mr').forEach(r=>{const ctx=MU.lists[r.dataset.ctx];const rid=ctx&&ctx[+r.dataset.mr];r.classList.toggle('cur',rid===id);});
}
function mTime(){
  if(MU.seeking)return;const d=AU.duration||(MU.by[MU.queue[MU.qi]]||{}).d||0,c=AU.currentTime||0,p=d?Math.min(100,c/d*100):0;
  for(const [r,cu,du] of [['#mp-range','#mp-cur','#mp-dur'],['#mpf-range','#mpf-cur','#mpf-dur']]){const el=$(r);el.value=Math.round(p*10);el.style.setProperty('--p',p+'%');$(cu).textContent=fmtDur(c);$(du).textContent=fmtDur(d);}
  $('#mp-prog i').style.width=p+'%';
  if('mediaSession' in navigator&&d&&isFinite(d))try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(c,d),playbackRate:AU.playbackRate||1});}catch(e){}
}
AU.addEventListener('timeupdate',()=>{mTime();if(Math.floor(AU.currentTime)%10===0)mSave();
  if(AU.currentTime>30&&MU.countSrc!==AU.src&&MU.loadedId===MU.queue[MU.qi]){MU.countSrc=AU.src;mCount(MU.loadedId);}});
AU.addEventListener('play',mUI);AU.addEventListener('pause',()=>{mUI();mSave();});AU.addEventListener('loadedmetadata',mTime);
AU.addEventListener('playing',()=>{MU.errs=0;MU.retryId=null;MU.reach=true;const g=$('#mu-go');if(g)g.hidden=true;});
/* il brano dopo parte subito: mentre suona quello attuale chiedo al tablet l'inizio del prossimo (il file resta «caldo») */
/* giro 16: l'inizio di un brano si chiede in anticipo (resta nella cache del browser, vedi giro 15):
   il successivo in coda 1,5 s dopo che quello attuale è partito (prima 5 s: chi salta subito non ne approfittava).
   Niente anticipo al tocco di una riga: la richiesta vera partirebbe insieme e i due download si intralcerebbero. */
function mPrefetch(id){if(!id||MU.pf.has(id)||!muOnline()||OFF.ids().has(id))return;MU.pf.add(id);if(MU.pf.size>40)MU.pf.delete(MU.pf.values().next().value);
  const u=muUrl('a',id);if(u)fetch(u,{headers:{Range:'bytes=0-262143'},credentials:'same-origin'}).then(r=>r.arrayBuffer()).catch(()=>{MU.pf.delete(id);});}
MU.pf=new Set();
AU.addEventListener('playing',()=>{clearTimeout(MU.pfT);MU.pfT=setTimeout(()=>mPrefetch(MU.queue[MU.qi+1]),1500);}); /* senza no-store: l'inizio del brano resta nella cache del browser */
AU.addEventListener('ended',()=>{if(MU.loadedId&&MU.countSrc!==AU.src&&AU.duration<=30){MU.countSrc=AU.src;mCount(MU.loadedId);}if(SLEEP.eot){SLEEP.eot=false;mUI();return;}mNext(true);});
/* ---------- musica che non si ferma: ripresa dopo un buco di rete ----------
   Prima: dopo ~30 s senza rete il browser dava errore, Capri riprovava UNA volta e poi saltava brani o si fermava a 0:00
   (bisognava ricaricare la pagina). Ora distinguo «manca la rete/il tablet» da «questo file non va»: nel primo caso aspetto
   la rete e riparto dallo stesso punto, senza saltare niente. */
const tabletOk=()=>fetch('config.js',{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.ok).catch(()=>false);
function recStop(){REC.on=false;clearTimeout(REC.t);REC.n=0;}
function recStart(id,pos){if(!REC.on){const same=REC.id===id&&Date.now()-(REC.last||0)<60e3;REC.on=true;REC.id=id;REC.pos=pos;if(!same){REC.n=0;REC.toast=false;}MU.reach=false;muStatus();mUI();}
  if(!REC.toast){REC.toast=true;toast('Collegamento con il tablet perso: riprendo da solo appena torna','');}recLater();}
function recLater(){clearTimeout(REC.t);const d=[2,3,5,8,12,20,30][Math.min(REC.n,6)]*1000;REC.t=setTimeout(recTry,d);}
async function recTry(){if(!REC.on)return;REC.n++;
  if(REC.n>40){recStop();toast('Il tablet non risponde da molto: tocca ▶ quando torna','err');mUI();return;} // ~20 minuti
  if(MU.queue[MU.qi]!==REC.id){recStop();return;}
  if(!(await tabletOk())){recLater();return;}
  MU.reach=null;const pos=REC.pos;REC.on=false;REC.last=Date.now();clearTimeout(REC.t);mLoad(true,pos);}
['online','focus'].forEach(ev=>addEventListener(ev,()=>{if(REC.on){REC.n=Math.min(REC.n,2);recTry();}}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&REC.on){REC.n=Math.min(REC.n,2);recTry();}});
AU.addEventListener('timeupdate',()=>{if(AU.currentTime>0&&MU.loadedId===MU.queue[MU.qi])MU.lastPos=AU.currentTime;});
AU.addEventListener('playing',()=>{if(REC.on)recStop();REC.toast=false;});
/* buffering bloccato da più di 12 s (rete cambiata, collegamento «zombie»): non aspetto il timeout del browser (~30 s) */
const stallKick=()=>{clearTimeout(MU.stT);if(AU.paused)return;MU.stT=setTimeout(async()=>{if(AU.paused||AU.readyState>=3||REC.on)return;
  const id=MU.loadedId,pos=MU.lastPos||AU.currentTime||0;if(await tabletOk()){if(MU.loadedId===id&&!AU.paused&&AU.readyState<3)mLoad(true,pos);}else recStart(id,pos);},12000);};
AU.addEventListener('waiting',stallKick);AU.addEventListener('stalled',stallKick);
['playing','pause','canplay','seeked','emptied'].forEach(ev=>AU.addEventListener(ev,()=>clearTimeout(MU.stT)));
AU.addEventListener('error',async()=>{if(!AU.src||AU.src===location.href||AU.src.startsWith('blob:'))return;
  const id=MU.loadedId,pos=MU.lastPos||AU.currentTime||0;if(!id)return;
  // prima domanda: il tablet risponde? Se no, non è colpa del brano: aspetto la rete
  if(!navigator.onLine||!(await tabletOk())){recStart(id,pos);return;}
  // il tablet c'è: chiedo 2 byte del brano per capire se il link è scaduto (403) o se il file stesso è rovinato (risponde, ma non si legge)
  let st=0;try{st=(await fetch(AU.src,{headers:{Range:'bytes=0-1'},cache:'no-store',signal:AbortSignal.timeout(5000)})).status;}catch(e){}
  if(MU.loadedId!==id)return; // nel frattempo hai scelto un altro brano
  if(!st||st===502||st===503||st===504){recStart(id,pos);return;} // il programma musica del tablet si sta riavviando: aspetto, non salto
  if(!(st===200||st===206)&&MU.retryId!==id){MU.retryId=id;MU.reach=null;mLoad(true,pos);return;} // link scaduto: riprovo subito con uno nuovo
  MU.bad.add(id);MU.errs++;
  if(MU.errs>=4){toast('Non riesco a riprodurre questi brani: controlla la cartella musica del tablet','err');mUI();return;}
  const t=MU.by[id];toast(`«${(t&&t.t)||'Brano'}» non si riesce a leggere: passo al successivo`,'err');mNext(true);});
/* brani rovinati (il file c'è ma il browser non lo legge): in questa sessione li salto senza riprovarli */
MU.bad=new Set();
function mQueue(){const el=$('#mpf-q'),L=muLikes();const n=uqN(),up=MU.queue.slice(MU.qi+1,MU.qi+101),mine=up.slice(0,n),rest=up.slice(n);
  el.innerHTML=`<h3>In riproduzione</h3>${qRow(MU.queue[MU.qi],MU.qi,true)}<h3 class="q-h"><span>${n?'In coda':'Prossimi'+(MU.from?' · '+esc(MU.from):'')}</span>${up.length?`<span><button class="btn ghost sm" id="q-save" type="button">Salva come playlist</button><button class="btn ghost sm" id="q-clear" type="button">Svuota</button></span>`:''}</h3>
  <div id="q-up">${mine.map((id,j)=>qRow(id,MU.qi+1+j)).join('')}${n?`<h3 class="q-sep" data-sep>Prossimi${MU.from?' da: '+esc(MU.from):''}</h3>`:''}${rest.map((id,j)=>qRow(id,MU.qi+1+n+j)).join('')}${up.length?'':'<p class="mini" style="padding:0 6px">Fine della coda. Trascina un brano a sinistra o usa «Aggiungi in coda» per metterlo qui.</p>'}</div>`;
  muCovers(el);
  function qRow(id,i,cur){const t=MU.by[id];if(!t)return'';return `<div class="mr${cur?' cur':''}" data-qi="${i}">${mcv(t.cv)}<span class="mt"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></span>${cur?'':`<button class="mi" data-qrm="${i}" aria-label="Togli dalla coda">×</button><span class="q-grip" aria-label="Trascina per spostare" title="Trascina per spostare">≡</span>`}</div>`;}}
function mOpen(){const f=$('#mpf');clearTimeout(f._ct);f.classList.remove('closing');f.hidden=false;document.body.style.overflow='hidden';mUI();mTime();}
/* il lettore grande scende con un'animazione breve (salvo modalità leggera / riduci movimento); se lo stavi trascinando parte da lì */
function mClose(){const f=$('#mpf');document.body.style.overflow='';if(f.hidden||f.classList.contains('closing'))return;
  if(FX.lite||matchMedia('(prefers-reduced-motion: reduce)').matches){f.hidden=true;return;}
  f.classList.add('closing');clearTimeout(f._ct);f._ct=setTimeout(()=>{f.hidden=true;f.classList.remove('closing');const t=$('#mpf .mpf-in');t.style.transform='';t.style.opacity='';},240);}

/* coda come su Spotify: i brani che metti in coda suonano subito dopo quello in corso, nell'ordine in cui li aggiungi
   (il 1° dopo il brano attuale, il 2° dopo il 1°…), prima del resto dell'elenco. MU.uqEnd = posizione dell'ultimo aggiunto. */
const uqN=()=>Math.max(0,(MU.uqEnd??-1)-MU.qi);
function mQAdd(id,first,quiet){if(MU.qi<0){mPlayList([id],0,'');return;}
  const n=uqN(),at=first?MU.qi+1:MU.qi+1+n;MU.queue.splice(at,0,id);MU.uqEnd=MU.qi+n+1;
  const oi=MU.orig.indexOf(MU.queue[MU.qi]);MU.orig.splice(oi<0?MU.orig.length:Math.min(MU.orig.length,oi+1+(first?0:n)),0,id);
  mSave();mUI();if(!$('#mpf-q').hidden)mQueue();if(quiet)return;const t=MU.by[id];toast(first?`Suonerà subito dopo: ${t?t.t:'brano'}`:`In coda (${n+1}°): ${t?t.t:'brano'}`,'ok');}
/* trascina un brano verso sinistra per metterlo in coda (come su Spotify); in verticale la pagina scorre normalmente */
let SWJUST=0;
(function(){let S=null;const root=$('#v-musica');
  root.addEventListener('pointerdown',e=>{if(MSEL.on||e.button>0)return;const r=e.target.closest('#mu-body .mu-list [data-mr]');if(!r||e.target.closest('button'))return;
    S={r,x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,on:false};},{passive:true});
  root.addEventListener('pointermove',e=>{if(!S||e.pointerId!==S.id)return;const dx=e.clientX-S.x,dy=e.clientY-S.y;
    if(!S.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){S=null;return;}
      if(dx<-12&&Math.abs(dx)>Math.abs(dy)*1.5){S.on=true;S.r.classList.add('sw');try{S.r.setPointerCapture(e.pointerId);}catch(_){}}else return;}
    S.dx=Math.max(-150,Math.min(0,dx));S.r.style.transform=`translateX(${S.dx}px)`;
    const ok=S.dx<-80;if(ok!==S.ok){S.ok=ok;S.r.classList.toggle('sw-ok',ok);if(ok&&navigator.vibrate)navigator.vibrate(10);}});
  const end=e=>{if(!S||e.pointerId!==S.id)return;const s=S;S=null;if(!s.on)return;SWJUST=Date.now();
    s.r.classList.add('sw-back');s.r.style.transform='';setTimeout(()=>s.r.classList.remove('sw','sw-ok','sw-back'),260);
    if(s.dx<-80){const id=(MU.lists[s.r.dataset.ctx]||[])[+s.r.dataset.mr];if(id)mQAdd(id);}};
  root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);
})();

/* ---------- eventi ---------- */
$('#v-musica').addEventListener('click',e=>{
  if(Date.now()-SWJUST<450){e.stopPropagation();return;}
  const lk=e.target.closest('[data-like]');if(lk){e.stopPropagation();muLike(lk.dataset.like);return;}
  const mo=e.target.closest('[data-more]');if(mo){e.stopPropagation();muMore(mo.dataset.more);return;}
  const gq=e.target.closest('[data-ma-gen]');if(gq){e.stopPropagation();MU.sel={k:'genre',id:gq.dataset.maGen};MU.limit=200;renderMusic();scrollTo(0,0);return;}
  const a=e.target.closest('[data-ma]');if(a){e.stopPropagation();const f=MACT[+a.dataset.ma];if(f)f();return;}
  const r=e.target.closest('[data-mr]');if(r){const ids=MU.lists[r.dataset.ctx]||[],i=+r.dataset.mr;
    if(MSEL.on){const id=ids[i];if(!id)return;MSEL.ids.has(id)?MSEL.ids.delete(id):MSEL.ids.add(id);r.classList.toggle('pk',MSEL.ids.has(id));mselBar();return;}
    if(MU.queue[MU.qi]===ids[i]&&AU.src){mToggle();return;}
    const from=MU.sel?($('#mu-body h2')||{}).textContent:({brani:'Tutti i brani'})[MU.tab]||'';mPlayList(ids,i,from);}
});
$('#v-musica').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.mu-card[role=button]')){e.preventDefault();e.target.click();}});
if(LOCAL){for(const x of ['#mu-tab-dl']){const t=$(x);if(t)t.hidden=false;}}
$('#mu-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-mt]');if(!b)return;MU.tab=b.dataset.mt;MU.sel=null;MU.limit=200;renderMusic();});
let muQT;$('#mu-q').addEventListener('input',e=>{clearTimeout(muQT);muQT=setTimeout(()=>{MU.q=e.target.value;MU.sel=null;MU.limit=200;if(MU.tab==='playlist')MU.tab='brani';renderMusic();},140);});
$('#mp-play').onclick=$('#mpf-play').onclick=()=>mToggle();
$('#mp-next').onclick=$('#mpf-next').onclick=()=>mNext();
$('#mp-prev').onclick=$('#mpf-prev').onclick=()=>mPrev();
$('#mp-shuf').onclick=$('#mpf-shuf').onclick=()=>mShuffle();
$('#mp-rep').onclick=$('#mpf-rep').onclick=()=>mRepeat();
$('#mp-like').onclick=$('#mpf-like').onclick=()=>{const id=MU.queue[MU.qi];if(id)muLike(id);};
$('#mp-del').onclick=$('#mpf-del').onclick=()=>{const id=MU.queue[MU.qi];if(id)muDelete(id);};
$('#mp-open').onclick=mOpen;$('#mpf-close').onclick=mClose;
$('#mp-q').onclick=()=>{mOpen();$('#mpf-q').hidden=false;$('#mpf-cv').hidden=true;mQueue();};
$('#mpf-qbtn').onclick=()=>mPane($('#mpf-q').hidden?'q':'cv');
$('#mpf-lyr').onclick=()=>mPane($('#mpf-ly').hidden?'ly':'cv');
/* pannello centrale del lettore: copertina, coda o testo */
function mPane(w){$('#mpf-cv').hidden=w!=='cv';$('#mpf-q').hidden=w!=='q';$('#mpf-ly').hidden=w!=='ly';$('#mpf-qbtn').classList.toggle('on',w==='q');$('#mpf-lyr').classList.toggle('on',w==='ly');if(w==='q')mQueue();if(w==='ly')lyLoad();}
/* ---------- testi sincronizzati (LRCLIB, via tablet; salvati sul tablet) ---------- */
const LY={id:null,lines:[],plain:'',cur:-1,cache:new Map()};
function lyParse(lrc){const out=[];for(const ln of String(lrc||'').split(/\r?\n/)){const ts=[...ln.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];const tx=ln.replace(/\[[^\]]*\]/g,'').trim();for(const m of ts)out.push({t:+m[1]*60+ +m[2],x:tx});}return out.sort((a,b)=>a.t-b.t);}
async function lyLoad(force){const el=$('#mpf-ly'),id=MU.queue[MU.qi],t=MU.by[id];if(!el||!t)return;if(!force&&LY.id===id&&el.childElementCount)return;
  LY.id=id;LY.cur=-1;LY.lines=[];LY.plain='';
  if(!LOCAL){el.innerHTML='<p class="ly-msg">I testi arrivano dal tablet: disponibili con Capri Server.</p>';return;}
  el.innerHTML='<p class="ly-msg">Cerco il testo…</p>';
  try{let j=!force&&LY.cache.get(id);if(!j){j=await dlApi('GET',`api/testi/${encodeURIComponent(id)}?`+new URLSearchParams({t:t.t,a:t.a||'',al:t.al||'',d:Math.round(t.d||AU.duration||0)})+(force?'&rifai=1':''));LY.cache.set(id,j);}
    if(LY.id!==id)return;
    if(j.inst){el.innerHTML='<p class="ly-msg">🎵 Brano strumentale</p>';return;}
    if(!j.found){el.innerHTML=`<p class="ly-msg">Testo non trovato per questo brano.<br><button class="btn sm ghost" id="ly-re" type="button" style="margin-top:10px">Riprova</button></p>`;$('#ly-re').onclick=()=>{LY.cache.delete(id);lyLoad(true);};return;}
    LY.lines=lyParse(j.synced);LY.plain=j.plain||'';
    el.innerHTML=LY.lines.length?LY.lines.map((l,i)=>`<button class="ly-l" data-ly="${i}" type="button">${esc(l.x||'♪')}</button>`).join(''):`<div class="ly-plain">${esc(LY.plain)}</div>`;
    el.scrollTop=0;lyTick();
  }catch(e){el.innerHTML=`<p class="ly-msg">${esc(errMsg(e))}</p>`;}}
function lyTick(){const el=$('#mpf-ly');if(!el||el.hidden||!LY.lines.length||$('#mpf').hidden)return;const c=(AU.currentTime||0)+.25;let k=-1;for(let i=0;i<LY.lines.length;i++){if(LY.lines[i].t<=c)k=i;else break;}
  if(k===LY.cur)return;LY.cur=k;el.querySelectorAll('.ly-l').forEach((b,i)=>{b.classList.toggle('on',i===k);b.classList.toggle('past',i<k);});
  const on=el.querySelector('.ly-l.on');if(on)el.scrollTo({top:on.offsetTop-el.clientHeight*0.38,behavior:'smooth'});}
$('#mpf-ly').addEventListener('click',e=>{const b=e.target.closest('[data-ly]');if(!b)return;const l=LY.lines[+b.dataset.ly];if(l){AU.currentTime=Math.max(0,l.t-.05);if(AU.paused)mToggle();LY.cur=-2;lyTick();}});
AU.addEventListener('timeupdate',lyTick);
/* gesti: sul mini lettore scorri a sinistra/destra per cambiare brano; trascina in giù il lettore grande per chiuderlo */
(function(){let g=null;const mp=$('#mp-open');
  mp.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;g={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};},{passive:true});
  mp.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x;const dy=e.clientY-g.y;if(!g.moved&&dy<-28&&Math.abs(dy)>Math.abs(dx)*1.3){g=null;mp.dataset.noclick=Date.now();mOpen();return;} /* verso l'alto = apre il lettore grande */if(Math.abs(dx)>8){g.moved=true;mp.style.transform=`translateX(${Math.max(-90,Math.min(90,dx))}px)`;mp.style.opacity=String(1-Math.min(.6,Math.abs(dx)/200));}});
  const end=e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,was=g.moved;g=null;mp.style.transition='transform .25s,opacity .25s';mp.style.transform='';mp.style.opacity='';setTimeout(()=>{mp.style.transition='';},260);
    if(was){SWJUST=Date.now();mp.dataset.noclick=Date.now();if(dx<-60)mNext();else if(dx>60)mPrev();}};
  mp.addEventListener('pointerup',end);mp.addEventListener('pointercancel',end);
  mp.addEventListener('click',e=>{if(Date.now()-(+mp.dataset.noclick||0)<450){e.stopImmediatePropagation();e.preventDefault();}},true);
  let d=null;const f=$('#mpf'),top=$('#mpf .mpf-in');
  f.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest('input,button,.mpf-q,.mpf-ly'))return;d={y:e.clientY,id:e.pointerId,dy:0};},{passive:true});
  f.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;d.dy=Math.max(0,e.clientY-d.y);top.style.transform=`translateY(${d.dy}px)`;top.style.opacity=String(1-Math.min(.5,d.dy/500));});
  const fend=e=>{if(!d||e.pointerId!==d.id)return;const dy=d.dy;d=null;top.style.transition='transform .28s cubic-bezier(.2,.8,.2,1),opacity .28s';top.style.transform='';top.style.opacity='';setTimeout(()=>{top.style.transition='';},300);if(dy>120)mClose();};
  f.addEventListener('pointerup',fend);f.addEventListener('pointercancel',fend);
})();
/* trascina per riordinare (playlist): maniglia ≡, funziona con dito e mouse */
function dragSort(box,onDone){let st=null;
  box.addEventListener('pointerdown',e=>{const g=e.target.closest('.ds-grip');if(!g)return;const row=g.closest('.ds-row');e.preventDefault();
    const rows=[...box.querySelectorAll('.ds-row')];st={row,id:e.pointerId,y:e.clientY,h:row.offsetHeight+6,from:rows.indexOf(row),to:rows.indexOf(row),rows};row.classList.add('drag');try{row.setPointerCapture(e.pointerId);}catch(_){}});
  box.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const dy=e.clientY-st.y;st.row.style.transform=`translateY(${dy}px)`;
    const to=Math.max(0,Math.min(st.rows.length-1,st.from+Math.round(dy/st.h)));if(to!==st.to){st.to=to;if(navigator.vibrate)navigator.vibrate(5);}
    st.rows.forEach((r,i)=>{if(r===st.row)return;let sh=0;if(st.from<st.to&&i>st.from&&i<=st.to)sh=-st.h;if(st.from>st.to&&i<st.from&&i>=st.to)sh=st.h;r.style.transition='transform .18s';r.style.transform=sh?`translateY(${sh}px)`:'';});});
  const end=e=>{if(!st||e.pointerId!==st.id)return;const s2=st;st=null;s2.rows.forEach(r=>{r.style.transform='';r.style.transition='';});s2.row.classList.remove('drag');if(s2.to!==s2.from)onDone(s2.from,s2.to);};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);}
function plReorder(pl){const draw=()=>{const tr=(pl.ids||[]).map(i=>MU.by[i]).filter(Boolean);
  $('#pr-l').innerHTML=tr.map(t=>`<div class="ds-row" data-i="${esc(t.i)}"><span class="ds-grip" aria-label="Trascina">≡</span><div style="flex:1;min-width:0"><b>${esc(t.t)}</b><small>${esc(t.a)}</small></div></div>`).join('');};
  openModal(`<div class="mh"><h2>Riordina “${esc(pl.name)}”</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">Trascina la maniglia ≡ per spostare i brani. Si salva da solo.</p><div id="pr-l"></div>
    <div class="mf"><button class="btn ghost" id="pr-az" type="button">Ordina A→Z</button><span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`);
  draw();dragSort($('#pr-l'),(a,b)=>{const ids=[...$('#pr-l').querySelectorAll('.ds-row')].map(r=>r.dataset.i);const [x]=ids.splice(a,1);ids.splice(b,0,x);const other=(pl.ids||[]).filter(i=>!MU.by[i]);pl.ids=ids.concat(other);put('playlists/'+pl.id,{...body(pl),ids:pl.ids,upd:Date.now()});draw();});
  $('#pr-az').onclick=()=>{pl.ids=(pl.ids||[]).slice().sort((x,y)=>((MU.by[x]||{}).t||'').localeCompare((MU.by[y]||{}).t||'','it'));put('playlists/'+pl.id,{...body(pl),ids:pl.ids,upd:Date.now()});draw();};}
/* modifica a mano titolo, artista e album (i file restano com'erano) */
function muEdit(id){const t=MU.by[id];if(!t)return;
  openModal(`<div class="mh"><h2>Modifica info</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">Cambia come Capri mostra il brano. Il file sul tablet non viene toccato.</p>
    <form class="form" id="me-f"><label class="f full"><span>Titolo</span><input name="t" value="${esc(t.t)}" maxlength="200" required autofocus></label><label class="f full"><span>Artista</span><input name="a" value="${esc(t.a||'')}" maxlength="200"></label>
    <label class="f"><span>Album</span><input name="al" value="${esc(t.al||'')}" maxlength="200"></label><label class="f"><span>Anno</span><input name="y" value="${esc(t.y||'')}" inputmode="numeric" maxlength="4"></label>
    ${LOCAL?(()=>{const man=(gDoc().man||{})[id]||'',g=muGenre(id);return `<label class="f full"><span>Genere</span><select name="g"><option value="">Automatico${g&&!man?' ('+esc(gFam(g).n)+')':''}</option>${gFams().map(f=>`<option value="${esc(f.k)}"${f.k===man?' selected':''}>${esc(f.n)}</option>`).join('')}</select></label>`;})():''}</form>
    <div class="mf">${t.fixed?'<button class="btn ghost" id="me-orig" type="button">Torna ai dati del file</button>':''}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="me-ok" type="button">Salva</button></div>`);
  const cur=()=>({...(((CACHE.music&&CACHE.music.get('meta'))||{}).ids||{})});
  $('#me-ok').onclick=async()=>{const f=new FormData($('#me-f')),x={t:String(f.get('t')||'').trim(),a:String(f.get('a')||'').trim(),al:String(f.get('al')||'').trim(),y:String(f.get('y')||'').trim()};if(!x.t){toast('Il titolo non può essere vuoto','err');return;}
    const ids=cur();ids[id]={...(ids[id]||{}),...x,src:'manuale',at:Date.now()};await put('music/meta',{ids});
    const gs=$('#me-f').g;if(gs&&gs.value!==((gDoc().man||{})[id]||''))try{await dlApi('POST','api/generi',{id,g:gs.value});}catch(e){toast('Genere non salvato: '+errMsg(e),'err');}
    closeModal();toast('Info aggiornate','ok');};
  const o=$('#me-orig');if(o)o.onclick=async()=>{const ids=cur();delete ids[id];await put('music/meta',{ids});closeModal();toast('Tornato ai dati del file','ok');};}
/* salva la coda come playlist */
async function queueToPl(){const ids=MU.queue.slice(Math.max(0,MU.qi));if(!ids.length)return;const name=await uiPrompt('Nome della playlist',`Coda del ${new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short'}).format(new Date())}`);if(!name||!name.trim())return;
  const id=uid();await put('playlists/'+id,{name:name.trim(),ids:[...new Set(ids)],created:Date.now(),upd:Date.now()});toast(`Playlist «${name.trim()}» creata con ${new Set(ids).size} brani`,'ok');}
/* riordinare la coda trascinando (dito o mouse) dalla maniglia ≡ */
{const box=$('#mpf-q');let drag=null;
  box.addEventListener('pointerdown',e=>{const g=e.target.closest('.q-grip');if(!g)return;const row=g.closest('[data-qi]');if(!row)return;e.preventDefault();
    drag={row,id:e.pointerId};row.classList.add('q-drag');try{g.setPointerCapture(e.pointerId);}catch(x){}});
  box.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const list=$('#q-up');if(!list)return;
    const rows=[...list.children].filter(r=>r!==drag.row&&(r.matches('[data-qi]')||r.matches('[data-sep]')));let before=null;
    for(const r of rows){const b=r.getBoundingClientRect();if(e.clientY<b.top+b.height/2){before=r;break;}}
    if(before)list.insertBefore(drag.row,before);else list.appendChild(drag.row);
    const lb=list.getBoundingClientRect();if(e.clientY<lb.top+30)box.scrollTop-=12;else if(e.clientY>box.getBoundingClientRect().bottom-30)box.scrollTop+=12;});
  const end=e=>{if(!drag||(e&&e.pointerId!==drag.id))return;drag.row.classList.remove('q-drag');drag=null;
    const kids=[...$('#q-up').children],sep=kids.findIndex(r=>r.matches('[data-sep]'));const rowsEl=kids.filter(r=>r.matches('[data-qi]'));
    const order=rowsEl.map(r=>MU.queue[+r.dataset.qi]);const rest=MU.queue.slice(MU.qi+1+order.length);
    if(sep>=0)MU.uqEnd=MU.qi+kids.slice(0,sep).filter(r=>r.matches('[data-qi]')).length;
    MU.queue=MU.queue.slice(0,MU.qi+1).concat(order,rest);mSave();mQueue();};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);}
$('#mpf-q').addEventListener('click',e=>{if(e.target.closest('#q-save')){queueToPl();return;}if(e.target.closest('#q-clear')){const n=uqN();if(n){const gone=MU.queue.splice(MU.qi+1,n);for(const x of gone){const k=MU.orig.lastIndexOf(x);if(k>=0)MU.orig.splice(k,1);}MU.uqEnd=-1;mSave();mQueue();toast('Tolti i brani messi in coda','ok');return;}MU.queue=MU.queue.slice(0,MU.qi+1);MU.orig=MU.queue.slice();MU.uqEnd=-1;mSave();mQueue();toast('Coda svuotata','ok');return;}
  if(e.target.closest('.q-grip'))return;
  const rm=e.target.closest('[data-qrm]');if(rm){const r=+rm.dataset.qrm;MU.queue.splice(r,1);if(r<=(MU.uqEnd??-1))MU.uqEnd--;mSave();mQueue();return;}
  const r=e.target.closest('[data-qi]');if(r&&+r.dataset.qi!==MU.qi){MU.qi=+r.dataset.qi;mLoad(true);}});
for(const r of ['#mp-range','#mpf-range']){const el=$(r);
  el.addEventListener('input',()=>{MU.seeking=true;const d=AU.duration||0;el.style.setProperty('--p',el.value/10+'%');$(r==='#mp-range'?'#mp-cur':'#mpf-cur').textContent=fmtDur(d*el.value/1000);});
  el.addEventListener('change',()=>{const d=AU.duration||0;if(d)AU.currentTime=d*el.value/1000;MU.seeking=false;mTime();});}
$('#mp-vol').value=Math.round(AU.volume*100);$('#mp-vol').style.setProperty('--p',AU.volume*100+'%');
$('#mp-vol').addEventListener('input',e=>{AU.volume=e.target.value/100;e.target.style.setProperty('--p',e.target.value+'%');mSave();});
document.addEventListener('keydown',e=>{if($('#mp').hidden||e.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('.ov:not([hidden])'))return;
  if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();mToggle();}else if(e.key==='Escape'&&!$('#mpf').hidden)mClose();});
setInterval(()=>{if(S.ready&&muHost())SUBS.music();},30000);

/* ---------- comando vocale: apre Capri e parte la musica in casuale ---------- */
let muAutoRun=0;
async function muAutoShuffle(){
  const run=++muAutoRun,t0=Date.now();
  while(Date.now()-t0<25000){
    if(run!==muAutoRun)return;
    if(S.ready&&muOnline()&&MU.lib.length&&MU.reach)break;
    if(S.ready&&muHost()&&!MU.loading&&MU.reach!==true)muLoadLib(true);
    await new Promise(r=>setTimeout(r,500));
  }
  if(!(S.ready&&muOnline()&&MU.lib.length)){toast('Nessun dispositivo acceso con la musica: accendi il tablet','err');return;}
  if(!AU.paused&&MU.queue.length)return;
  const ids=MU.lib.map(t=>t.i);MU.shuffle=true;mPlayList(ids,Math.floor(Math.random()*ids.length),'Casuale');
  setTimeout(()=>{if(AU.paused)muTapToPlay();},900);
}
function muTapToPlay(){
  let o=$('#mu-go');if(!o){o=document.createElement('button');o.id='mu-go';o.type='button';document.body.append(o);}
  const t=MU.by[MU.queue[MU.qi]]||{};
  o.innerHTML=`<span class="mu-go-b"><svg><use href="#i-mplay"/></svg></span><b>Tocca per partire</b><span>${esc(t.t||'')}${t.a?' · '+esc(t.a):''}</span>${MU.from==='Casuale'?`<em>Casuale su ${MU.lib.length.toLocaleString('it-IT')} brani</em>`:''}`;
  o.hidden=false;
  o.onclick=()=>{o.hidden=true;const p=AU.play();if(p&&p.catch)p.catch(()=>mLoad(true));};
}

/* ---------- collegare il PC ---------- */
async function muNewKey(){const b=crypto.getRandomValues(new Uint8Array(24));const k='mk_'+b64u(b.buffer);await put('music/key',{key:k,created:Date.now()});return k;}
const muVoiceHtml=()=>`  <details class="ip-more" style="margin-top:14px" open><summary><b>Comando vocale: “Ehi Siri, Musica Capri”</b> apre Capri e fa partire la musica in casuale.</summary>
    <div class="ip" style="margin-top:12px">
      <div class="ip-step"><div class="ip-n">1</div><div><b>Copia il link</b><p>Usa il primo se Capri è sulla schermata Home come app (consigliato), il secondo per aprirlo in Safari.</p>
        <div class="ip-b"><button class="btn sm pri" type="button" data-vl="webapp">Link per l'app sulla Home</button><button class="btn sm ghost" type="button" data-vl="https">Link per Safari</button></div></div></div>
      <div class="ip-step"><div class="ip-n">2</div><div><b>Crea il comando</b><p>App <b>Comandi</b> → <b>+</b> → cerca l'azione <b>Apri URL</b> e incolla il link. In alto rinomina il comando <b>Musica Capri</b> e tocca Fine.</p></div></div>
      <div class="ip-step"><div class="ip-n">3</div><div><b>Usalo</b><p>Di' <b>“Ehi Siri, Musica Capri”</b> (o tocca il comando). Capri si apre e parte la musica in casuale; se l'iPhone chiede un tocco per l'audio, compare un grande ▶: basta toccare lo schermo.</p></div></div>
    </div>
  </details>`;
function muVoiceWire(){DLG.querySelectorAll('[data-vl]').forEach(b=>b.onclick=async()=>{const u=SITE_URL()+'?casuale#casuale',l=b.dataset.vl==='webapp'?u.replace(/^https:\/\//,'webapp://'):u;
    if(await copyText(l))toast('Link copiato: incollalo nell\'azione “Apri URL”','ok');else prompt('Copia questo link:',l);});}
async function muLocalModal(){
  openModal(`<div class="mh"><h2>La tua musica</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">La musica arriva dal dispositivo dove gira Capri, attraverso la tua rete privata Tailscale: niente cloud e niente collegamenti pubblici.</p>
  <div class="ip">
    <div class="ip-step"><div class="ip-n">✓</div><div><b>Stato</b><p id="mu-lst">${muOnline()?'✅ Collegata.':'Controllo…'}</p></div></div>
    <div class="ip-step"><div class="ip-n">♪</div><div><b>Aggiungere canzoni</b><p>Copiale in qualsiasi cartella del tablet (Music, Download, File audio…): Capri le trova da solo entro qualche minuto e salta chat, registrazioni e suonerie.</p></div></div>
  </div>
  ${muVoiceHtml()}
  <div class="mf"><span class="sp"></span><button class="btn pri" type="button" data-close>Chiudi</button></div>`,{wide:true});
  muVoiceWire();
  try{const j=await (await fetch('api/stato',{cache:'no-store'})).json();const el=$('#mu-lst');const h=muHost()||{},n=h.info&&h.info.tracks;
    if(el)el.innerHTML=j.musica?`✅ Collegata${n?': '+n+' brani':''}. Cartella: <code>${esc(j.cartellaMusica)}</code>`:`⚠ Il programma della musica non risponde. Cartella: <code>${esc(j.cartellaMusica)}</code>. Riavvia Capri sul tablet; se non basta, controlla che Termux abbia il permesso per i file.`;}
  catch(e){const el=$('#mu-lst');if(el)el.textContent='Non riesco a leggere lo stato: '+errMsg(e);}
}
async function muSetupModal(){
  if(LOCAL)return muLocalModal();
  let key=muKey();
  openModal(`<div class="mh"><h2>Collega un dispositivo</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">Un piccolo programma sul PC legge la cartella della musica e la fa ascoltare qui, anche dal telefono fuori casa. Ogni brano passa da un collegamento cifrato e protetto dalla tua chiave personale.</p>
  <div class="ip">
    <div class="ip-step"><div class="ip-n">1</div><div><b>Attiva l'ingresso su Supabase (una volta sola)</b><p>Copia il codice, apri il <a href="${SUPA_SQL()}" target="_blank" rel="noopener">SQL Editor</a>, incollalo e premi <b>Run</b>.</p>
      <div class="ip-b"><button class="btn sm" type="button" id="mu-sql">Copia codice SQL</button><button class="btn sm ghost" type="button" id="mu-chk">Verifica</button></div><p class="mini" id="mu-chk-r"></p></div></div>
    <div class="ip-step"><div class="ip-n">2</div><div><b>Serve Python (gratis)</b><p>Se non ce l'hai, scaricalo da <a href="https://www.python.org/downloads/" target="_blank" rel="noopener">python.org</a>. Durante l'installazione spunta <b>“Add python.exe to PATH”</b>.</p></div></div>
    <div class="ip-step"><div class="ip-n">3</div><div><b>Scarica e apri Capri Musica sul PC</b><p>Mettilo in una cartella tua (per esempio Documenti) e aprilo con doppio clic. La prima volta ti chiede la cartella della musica (Invio = Musica) e se partire da solo quando accendi il PC (Invio = sì).</p>
      <div class="ip-b"><button class="btn sm pri" type="button" id="mu-dl">Scarica capri-musica.py</button></div></div></div>
    <div class="ip-step"><div class="ip-n">4</div><div><b>Fatto</b><p id="mu-wait">${muOnline()?'✅ Il PC è collegato.':'In attesa del PC… appena il programma è acceso compare qui (entro un minuto).'}</p></div></div>
  </div>
  <details class="ip-more" style="margin-top:14px" open><summary><b>Comando vocale: “Ehi Siri, Musica Capri”</b> apre Capri e fa partire la musica in casuale.</summary>
    <div class="ip" style="margin-top:12px">
      <div class="ip-step"><div class="ip-n">1</div><div><b>Copia il link</b><p>Usa il primo se Capri è sulla schermata Home come app (consigliato), il secondo per aprirlo in Safari.</p>
        <div class="ip-b"><button class="btn sm pri" type="button" data-vl="webapp">Link per l'app sulla Home</button><button class="btn sm ghost" type="button" data-vl="https">Link per Safari</button></div></div></div>
      <div class="ip-step"><div class="ip-n">2</div><div><b>Crea il comando</b><p>App <b>Comandi</b> → <b>+</b> → cerca l'azione <b>Apri URL</b> e incolla il link. In alto rinomina il comando <b>Musica Capri</b> e tocca Fine.</p></div></div>
      <div class="ip-step"><div class="ip-n">3</div><div><b>Usalo</b><p>Di' <b>“Ehi Siri, Musica Capri”</b> (o tocca il comando). Capri si apre e parte la musica in casuale; se l'iPhone chiede un tocco per l'audio, compare un grande ▶: basta toccare lo schermo.</p></div></div>
    </div>
  </details>
  <details class="ip-more" style="margin-top:14px"><summary><b>Hai un tablet Android da lasciare acceso?</b> Può fare da “PC” al posto suo (consuma molto meno).</summary>
    <div class="ip" style="margin-top:12px">
      <div class="ip-step"><div class="ip-n">1</div><div><b>Installa Termux e Termux:Boot</b><p>Dal tablet, da F-Droid: <a href="https://f-droid.org/packages/com.termux/" target="_blank" rel="noopener">Termux</a> e <a href="https://f-droid.org/packages/com.termux.boot/" target="_blank" rel="noopener">Termux:Boot</a> (apri Termux:Boot una volta, così parte da solo all'accensione).</p></div></div>
      <div class="ip-step"><div class="ip-n">2</div><div><b>Copia le canzoni</b><p>Va bene ovunque siano sul tablet (Music, Download…): il programma le trova da solo e salta chat, registrazioni e suonerie.</p></div></div>
      <div class="ip-step"><div class="ip-n">3</div><div><b>Incolla un comando in Termux</b><p>Copia, incolla in Termux e premi Invio. Quando Android chiede il permesso per i file, tocca <b>Consenti</b>.</p>
        <div class="ip-b"><button class="btn sm pri" type="button" id="mu-android">Copia il comando per Android</button></div></div></div>
      <div class="ip-step"><div class="ip-n">4</div><div><b>Non farlo addormentare</b><p>Impostazioni di Android → App → Termux → Batteria → <b>Senza restrizioni</b>. Lascia il tablet in carica.</p></div></div>
    </div>
    <p class="mini">Se PC e tablet sono accesi insieme, risponde il primo; se si spegne, subentra l'altro entro pochi minuti.</p>
  </details>
  <div class="note-box" style="margin-top:14px">Il PC deve essere acceso e il programma aperto (se hai scelto l'avvio automatico parte da solo, senza finestre). Usa il collegamento gratuito di Cloudflare: non serve aprire porte del router. Per cambiare la cartella della musica: riapri il file e, appena parte, premi il tasto C.</div>
  <div class="mf">${key?'<button class="btn danger ghost sm" id="mu-regen" type="button">Cambia chiave</button>':''}<span class="sp"></span><button class="btn pri" type="button" data-close>Chiudi</button></div>`,{wide:true});
  let sql='';fetch('musica/capri_music.sql',{cache:'no-store'}).then(r=>r.text()).then(t=>sql=t).catch(()=>{});
  $('#mu-sql').onclick=async()=>{if(!sql){try{sql=await (await fetch('musica/capri_music.sql',{cache:'no-store'})).text();}catch(e){toast('Non riesco a leggere il file','err');return;}}if(await copyText(sql))toast('Copiato: incollalo nel SQL Editor','ok');else toast('Copia non riuscita','err');};
  $('#mu-chk').onclick=async()=>{const r=$('#mu-chk-r');r.textContent='Verifico…';const{error}=await SB.rpc('capri_music',{p_key:'x'.repeat(40)});const m=error?(error.message||''):'';
    r.textContent=/chiave non valida/i.test(m)?'✅ Ingresso attivo.':/capri_music|PGRST202|schema cache|not find/i.test(m+(error&&error.code))?'Non ancora attivo: esegui prima il codice SQL.':'Risposta inattesa: '+m;};
  $('#mu-dl').onclick=async()=>{const b=$('#mu-dl');b.disabled=true;try{if(!key)key=await muNewKey();const r=await fetch('musica/capri-musica.py',{cache:'no-store'});if(!r.ok)throw new Error('file non trovato');
    const C=getCfg()||{};let txt=await r.text();const set=(name,v)=>{txt=txt.replace(name+' = "__'+name.replace('SUPA_','').replace('MUSIC_KEY','MUSICKEY')+'__"',name+' = '+JSON.stringify(v));};
    set('SUPA_URL',C.url||'');set('SUPA_KEY',C.key||'');set('MUSIC_KEY',key);set('SITE',SITE_URL());
    if(/= "__[A-Z]+__"/.test(txt))throw new Error('modello del programma non riconosciuto');
    saveBlob('capri-musica.py',new Blob([txt],{type:'text/x-python'}));toast('Scaricato: aprilo sul PC','ok');}catch(e){toast('Errore: '+errMsg(e),'err');}b.disabled=false;};
  muVoiceWire();
  $('#mu-android').onclick=async()=>{try{if(!key)key=await muNewKey();const C=getCfg()||{},q=v=>"'"+String(v).replace(/'/g,"'\\''")+"'";
    const cmd=`pkg install -y python cloudflared && termux-setup-storage; curl -fsSL ${q(SITE_URL()+'musica/capri-musica.py')} -o ~/capri-musica.py && python ~/capri-musica.py --chiave ${q(key)} --supabase ${q(C.url||'')} --pk ${q(C.key||'')} --sito ${q(SITE_URL())} --cartella ~/storage/shared --imposta-avvio`;
    if(await copyText(cmd))toast('Comando copiato: incollalo in Termux sul tablet','ok');else{prompt('Copia questo comando:',cmd);}}catch(e){toast('Errore: '+errMsg(e),'err');}};
  const rg=$('#mu-regen');if(rg)rg.onclick=async()=>{if(!await uiConfirm('Il programma già installato smetterà di funzionare finché non riscarichi e riapri il nuovo file. Continuare?'))return;key=await muNewKey();MU.sigs.clear();toast('Nuova chiave: riscarica il programma','ok');};
  const iv=setInterval(()=>{const w=$('#mu-wait');if(!w){clearInterval(iv);return;}if(muOnline())w.textContent='✅ Il PC è collegato: chiudi e goditi la musica.';},3000);
}

/* ================= CALENDARIO ================= */
S.calMonth=isoDay().slice(0,7);S.calSel=isoDay();let CACT=[];
const MONTHF=new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'});
function calEvents(from,to){
  const ev={},add=(d,e)=>{if(d>=from&&d<=to)(ev[d]=ev[d]||[]).push(e);},t=isoDay();
  for(const k of S.tickets){if(k.status==='fatto'||!k.due)continue;const c=URG[k.urg||2].c;
    add(k.due,{k:'t',o:0,c:k.due<t?'var(--u4)':c,late:k.due<t,l:(k.time?k.time+' ':'')+(k.title||'Ticket'),s:'#'+(k.num||''),a:()=>ticketModal(k)});
    if(k.rep&&REP[k.rep]){let d=k.due;for(let i=0;i<60;i++){d=addPeriod(d,+k.rep.slice(1)||1,k.rep[0]);if(d>to)break;add(d,{k:'t',o:0,c,ghost:true,l:'↻ '+(k.title||'Ticket'),s:'si ripete',a:()=>ticketModal(k)});}}}
  for(const x of []){if(x.active===false||!x.next)continue;let d=x.next; /* pagamenti nascosti: Finanze tolta */
    for(let i=0;i<400&&d<=to;i++){add(d,{k:'p',o:1,c:'var(--og)',l:(x.kind==='doc'?'📄 ':'💳 ')+x.name,s:x.amt?eur(+x.amt):'',a:()=>payModal(x)});if(x.kind==='doc')break;d=addPeriod(d,x.n,x.u||'m');}}
  for(const x of S.diary){const d=String(x.date||'').slice(0,10);if(d)add(d,{k:'d',o:2,c:'var(--dy)',l:'📒 '+(x.title||'Appunto'),s:'',a:()=>diaryModal(x)});}
  for(const r of ricList()){const md=r.d.slice(5);for(let y=+from.slice(0,4);y<=+to.slice(0,4);y++){const d=`${y}-${md}`;const an=ricAge(r,d);add(d,{k:'r',o:-1,c:'#ffb020',l:`${RIC_ICO[r.tipo||'compleanno']} ${r.nome}`,s:an?an+' anni':'',a:()=>ricModal(r)});}}
  for(const d in ev)ev[d].sort((a,b)=>a.o-b.o||(b.late?1:0)-(a.late?1:0));
  return ev;
}
function renderCal(){
  if(!S.ready)return;CACT=[];const A=fn=>{CACT.push(fn);return CACT.length-1;};
  const [y,m]=S.calMonth.split('-').map(Number),first=new Date(y,m-1,1),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));
  const days=Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return isoDay(d);});
  const last=days[35].slice(0,7)===S.calMonth?42:35,grid=days.slice(0,last),t=isoDay();
  const ev=calEvents(grid[0],grid[grid.length-1]),hs=hList();
  $('#c-title').textContent=MONTHF.format(first);
  $('#c-grid').innerHTML=DAYS.map(d=>`<div class="dow">${d}</div>`).join('')+grid.map(d=>{
    const e=ev[d]||[],out=d.slice(0,7)!==S.calMonth;
    const hOn=d<=t?hs.filter(h=>CapriDigest.habitOn(h,d)):[],hDone=hOn.filter(h=>(h.done||{})[d]).length;
    return`<button class="cday${out?' out':''}${d===t?' today':''}${d===S.calSel?' sel':''}" data-cd="${d}" type="button" aria-label="${esc(DAYF.format(new Date(d+'T12:00')))}${e.length?`, ${e.length} ${plural(e.length,'evento','eventi')}`:''}">
      <span class="n">${+d.slice(8)}</span>${hOn.length&&hDone?`<span class="chab${hDone===hOn.length?' full':''}" title="Abitudini ${hDone}/${hOn.length}"></span>`:''}
      ${e.slice(0,3).map(x=>`<span class="cev${x.ghost?' ghost':''}${x.late?' late':''}" style="--c:${x.c}">${esc(x.l)}</span>`).join('')}${e.length>3?`<span class="cmore">+${e.length-3}</span>`:''}
      ${e.length?`<span class="cdots">${e.slice(0,4).map(x=>`<i style="--c:${x.c}"></i>`).join('')}</span>`:''}</button>`;}).join('');
  const inMonth=Object.entries(ev).filter(([d])=>d.slice(0,7)===S.calMonth),nT=inMonth.reduce((s,[,e])=>s+e.filter(x=>x.k==='t'&&!x.ghost).length,0),nP=inMonth.reduce((s,[,e])=>s+e.filter(x=>x.k==='p').length,0);
  const nR=inMonth.reduce((s2,[,e])=>s2+e.filter(x=>x.k==='r').length,0);
  $('#c-sum').innerHTML=`In ${esc(MONTHF.format(first).split(' ')[0])}: <b>${nT}</b> ${plural(nT,'ticket in scadenza','ticket in scadenza')}${nR?` e <b>${nR}</b> ${plural(nR,'ricorrenza','ricorrenze')}`:''}.`;
  // giorno scelto
  const sd=S.calSel,se=calEvents(sd,sd)[sd]||[],sp=S.spese.filter(x=>x.d===sd),spT=sp.reduce((s,x)=>s+(+x.amt||0),0);
  const hOn=sd<=t?hs.filter(h=>CapriDigest.habitOn(h,sd)):[],hDone=hOn.filter(h=>(h.done||{})[sd]);
  const rows=se.map(x=>`<button class="rowi" data-ca="${A(x.a)}" style="--c:${x.c}"><span class="dot"></span><span class="t">${esc(x.l)}</span><span class="s">${esc(x.s)}</span></button>`);
  if(sp.length)rows.push(`<a class="rowi" href="#spese" style="--c:var(--fn)"><span class="dot"></span><span class="t">${sp.length} ${plural(sp.length,'spesa','spese')}</span><span class="s">${eur(spT)}</span></a>`);
  if(hOn.length)rows.push(`<div class="rowi" style="--c:var(--cpg);cursor:default"><span class="dot"></span><span class="t">Abitudini ${hDone.length}/${hOn.length}</span><span class="s">${hDone.map(h=>esc(h.emoji||'•')).join(' ')}</span></div>`);
  const rel=daysTo(sd);
  $('#c-day').innerHTML=`<h2>${ico('cal')}<span style="text-transform:capitalize">${esc(DAYF.format(new Date(sd+'T12:00')))}</span></h2>
    <p class="mini" style="margin:-8px 0 12px">${rel===0?'Oggi':rel===1?'Domani':rel===-1?'Ieri':rel>0?`Tra ${rel} giorni`:`${-rel} giorni fa`}</p>
    ${rows.length?`<div class="rows">${rows.join('')}</div>`:'<p class="mini">Niente in questo giorno.</p>'}
    ${sd>=t?`<button class="btn sm ghost" style="margin-top:12px;width:100%" data-ca="${A(()=>{ticketModal(null);setTimeout(()=>{const i=$('#tf [name=due]');if(i)i.value=sd;},30);})}">${ico('plus')}Ticket con scadenza in questo giorno</button>`:''}`;
  renderCalSync();
}
function calFeedUrl(){const f=CACHE.calfeed&&CACHE.calfeed.get('main');const C=getCfg()||{};return f&&f.token?(LOCAL?`${location.origin}/cal/${f.token}.ics`:C.url?`${C.url}/storage/v1/object/public/calendario/${f.token}.ics`:''):'';}
function renderCalSync(){
  const el=$('#c-sync');if(!el)return;const url=calFeedUrl(),st=CACHE.calstate&&CACHE.calstate.get('main');
  const ready=st&&st.at&&url&&st.file===url.split('/').pop();
  el.innerHTML=`<h2>${ico('cal')}Calendario dell'iPhone</h2><div class="csync">
    ${url?`<p class="mini" style="margin-top:-6px">${ready?`✅ Aggiornato ${esc(ago(st.at))} · ${st.events} eventi. L'iPhone lo ricontrolla da solo.`:'⏳ Il link sarà pronto entro un\'ora (lo prepara il controllo automatico orario).'}</p>
      <p class="mini">Dall'iPhone tocca <b>Aggiungi al Calendario</b> e conferma con “Abbonati”. Compaiono ticket con scadenza e pagamenti, sempre aggiornati.</p>
      <div class="ip-b"><a class="btn sm pri" href="${esc(url.replace(/^https:/,'webcal:'))}">Aggiungi al Calendario</a><button class="btn sm" type="button" data-ca="${CACT.push(async()=>{if(await copyText(url))toast('Link copiato','ok');})-1}">Copia link</button></div>
      <p class="mini" style="margin-top:12px">Il link è privato: chi lo ha può vedere titoli e date. <button class="btn sm ghost" type="button" data-ca="${CACT.push(()=>calNewToken(true))-1}">Cambia link</button></p>`
    :`<p class="mini" style="margin-top:-6px">Vedi scadenze dei ticket e pagamenti direttamente nel Calendario dell'iPhone (o di Google, Outlook…), aggiornati ogni ora.</p>
      <button class="btn sm pri" type="button" style="margin-top:10px" data-ca="${CACT.push(()=>calNewToken(false))-1}">Crea il link privato</button>`}</div>`;
}
const ago=ms=>{const m=Math.round((Date.now()-ms)/60000);return m<1?'adesso':m<60?`${m} min fa`:m<1440?`${Math.round(m/60)} ${plural(Math.round(m/60),'ora','ore')} fa`:`${Math.round(m/1440)} ${plural(Math.round(m/1440),'giorno','giorni')} fa`;};
async function calNewToken(again){
  if(again&&!await uiConfirm('Il vecchio link smette di funzionare: sull\'iPhone dovrai abbonarti di nuovo. Continuare?'))return;
  const old=CACHE.calfeed&&CACHE.calfeed.get('main');const b=crypto.getRandomValues(new Uint8Array(24));
  const token='cal_'+b64u(b.buffer);const prev=[...((old&&old.prev)||[]),...(old&&old.token?[old.token]:[])].slice(-5);
  if(await put('calfeed/main',{token,prev,created:Date.now()}))toast(again?'Nuovo link creato: pronto entro un\'ora':'Link creato: sarà pronto entro un\'ora','ok');renderCal();
}
$('#c-grid').addEventListener('click',e=>{const b=e.target.closest('[data-cd]');if(!b)return;S.calSel=b.dataset.cd;if(S.calSel.slice(0,7)!==S.calMonth)S.calMonth=S.calSel.slice(0,7);renderCal();
  if(matchMedia('(max-width:1000px)').matches)$('#c-day').scrollIntoView({behavior:'smooth',block:'start'});});
$('#v-calendario').addEventListener('click',e=>{const b=e.target.closest('[data-ca]');if(b){const f=CACT[+b.dataset.ca];if(f)f();}});
const calShift=n=>{const [y,m]=S.calMonth.split('-').map(Number);const d=new Date(y,m-1+n,1);S.calMonth=isoDay(d).slice(0,7);renderCal();};
$('#c-prev').onclick=()=>calShift(-1);$('#c-next').onclick=()=>calShift(1);$('#c-today').onclick=()=>{S.calMonth=isoDay().slice(0,7);S.calSel=isoDay();renderCal();};

/* ================= ABITUDINI ================= */
S.habits=[];
const HCOL=['#3dff9a','#ff2e93','#43b3ff','#ffb547','#b794ff','#22d3ee','#ffd60a'];
const HEMO=['💧','📚','🏃','🧘','💪','🥗','😴','🚭','🎸','🧠','✍️','🌱','💊','🧹','🇬🇧','📵'];
/* abitudini tolte su richiesta: i dati restano, ma non compaiono più da nessuna parte */
const HABITS_OFF=true;
const hList=()=>HABITS_OFF?[]:S.habits.filter(h=>!h.archived).sort((a,b)=>(a.order??a.created??0)-(b.order??b.created??0));
async function habitToggle(h,day=isoDay()){
  const cur=S.habits.find(x=>x.id===h.id)||h;const b=body(cur);b.done={...(b.done||{})};
  if(b.done[day])delete b.done[day];else b.done[day]=1;b.upd=Date.now();await put('habits/'+h.id,b);
  if(b.done[day]){const st=CapriDigest.habitStreak(b,isoDay());if([3,7,14,21,30,50,100,200,365].includes(st))toast(`🔥 ${cur.name}: ${st} giorni di fila!`,'ok');
    else if(!CapriDigest.habitsLeft(hList().map(x=>x.id===h.id?b:x),isoDay()).length&&hList().length>1)toast('Tutte le abitudini di oggi fatte ✨','ok');}
}
function last7(h){const t=isoDay();return Array.from({length:7},(_,i)=>CapriDigest.addDays(t,i-6)).map(d=>({d,on:CapriDigest.habitOn(h,d),done:!!(h.done||{})[d]}));}
function habitsCard(card,A){if(HABITS_OFF)return '';
  const hs=hList(),t=isoDay();
  if(!hs.length)return card('var(--cpg)','check','Abitudini',null,`<p class="mini">Piccole cose da fare ogni giorno: bere acqua, leggere, allenarti. Le spunti qui e vedi quanti giorni di fila le porti avanti.</p><button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>habitModal(null))}">${ico('plus')}Prima abitudine</button>`);
  const today=hs.filter(h=>CapriDigest.habitOn(h,t)),done=today.filter(h=>(h.done||{})[t]).length;
  const rows=hs.map(h=>{const on=CapriDigest.habitOn(h,t),dn=!!(h.done||{})[t],st=CapriDigest.habitStreak(h,t);
    return`<div class="hrow${dn?' done':''}${on?'':' rest'}" style="--c:${esc(h.color||HCOL[0])}"><button class="hck" data-oa="${A(()=>habitToggle(h))}" aria-pressed="${dn}" aria-label="${esc(h.name)}">${dn?'✓':''}</button>
      <button class="hname" data-oa="${A(()=>habitModal(h))}"><span class="he">${esc(h.emoji||'•')}</span><b>${esc(h.name)}</b>${on?'':'<em>oggi riposo</em>'}</button>
      <span class="h7" aria-hidden="true">${last7(h).map(x=>`<i class="${x.done?'y':x.on?(x.d===t?'t':'n'):'o'}"></i>`).join('')}</span><span class="hst" title="Giorni di fila">${st?'🔥'+st:''}</span></div>`;}).join('');
  return card('var(--cpg)','check',`Abitudini<span class="hprog">${done}/${today.length}</span>`,null,`<div class="hl">${rows}</div><p class="mini" style="margin:14px 0 6px">Ultime 17 settimane</p>${habitHeat()}<button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>habitModal(null))}">${ico('plus')}Nuova abitudine</button>`);
}
function habitModal(h){
  const isNew=!h;const d=h?clone(h):{id:uid(),name:'',emoji:'💧',color:HCOL[hList().length%HCOL.length],days:CapriDigest.ALL.slice(),done:{},created:Date.now()};
  d.days=Array.isArray(d.days)&&d.days.length?d.days:CapriDigest.ALL.slice();
  const st=isNew?0:CapriDigest.habitStreak(d,isoDay()),tot=Object.keys(d.done||{}).length;
  openModal(`<div class="mh"><h2>${isNew?'Nuova abitudine':'Abitudine'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form class="form" id="hf" autocomplete="off">
    <label class="f full"><span>Nome</span><input name="name" maxlength="60" value="${esc(d.name)}" placeholder="Es. Bere 2 litri d'acqua" autofocus required></label>
    <div class="f full"><span>Simbolo</span><div class="emo" id="h-emo">${HEMO.map(e=>`<button type="button" class="${e===d.emoji?'on':''}" data-e="${e}">${e}</button>`).join('')}<input id="h-emo-x" maxlength="4" placeholder="Altro" value="${HEMO.includes(d.emoji)?'':esc(d.emoji||'')}" aria-label="Altro simbolo"></div></div>
    <div class="f full"><span>Colore</span><div class="swatches">${HCOL.map(c=>`<label><input type="radio" name="hc" value="${c}" ${c===d.color?'checked':''}><i style="--c:${c}"></i></label>`).join('')}</div></div>
    <div class="f full"><span>In quali giorni</span><div class="sl-days" id="h-days">${DAYS.map((x,j)=>`<button type="button" class="${d.days.includes(j)?'on':''}" data-d="${j}" aria-pressed="${d.days.includes(j)}">${x}</button>`).join('')}</div></div>
  </form>
  ${isNew?'':`<p class="mini">🔥 ${st} ${plural(st,'giorno','giorni')} di fila · fatta ${tot} ${plural(tot,'volta','volte')} in tutto. Puoi spuntare anche ieri: <button class="btn sm ghost" type="button" id="h-yday">${(d.done||{})[CapriDigest.addDays(isoDay(),-1)]?'Togli ieri':'Segna fatta ieri'}</button></p>`}
  <div class="mf">${isNew?'':'<button class="btn danger" id="h-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="h-save" type="button">${isNew?'Aggiungi':'Salva'}</button></div>`);
  $('#h-emo').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;d.emoji=b.dataset.e;$('#h-emo-x').value='';$$('#h-emo [data-e]').forEach(x=>x.classList.toggle('on',x===b));});
  $('#h-days').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const j=+b.dataset.d;d.days=d.days.includes(j)?d.days.filter(x=>x!==j):d.days.concat(j).sort();b.classList.toggle('on');b.setAttribute('aria-pressed',d.days.includes(j));});
  const yb=$('#h-yday');if(yb)yb.onclick=async()=>{await habitToggle(d,CapriDigest.addDays(isoDay(),-1));closeModal();};
  const del=$('#h-del');if(del)del.onclick=async()=>{if(!armed(del,'Conferma'))return;closeModal();await dropUndo('habits/'+d.id,'Abitudine eliminata');};
  $('#h-save').onclick=async()=>{
    const fd=new FormData($('#hf'));d.name=String(fd.get('name')||'').trim();if(!d.name){toast('Dai un nome all\'abitudine','err');return;}
    const ex=$('#h-emo-x').value.trim();if(ex)d.emoji=ex;d.color=String(fd.get('hc')||d.color);if(!d.days.length){toast('Scegli almeno un giorno','err');return;}
    const cur=S.habits.find(x=>x.id===d.id);if(cur)d.done=cur.done||{};d.upd=Date.now();
    closeModal();await put('habits/'+d.id,body(d));toast(isNew?'Abitudine aggiunta':'Salvata','ok');if(isNew)addWeekly().catch(()=>{});
  };
}

/* ================= RIPASSO DEL DIARY ================= */
function reviewCard(card,A){
  const q=CapriDigest.reviewQueue(S.diary,isoDay());if(!q.length)return'';
  const x=q[0],n=(x.rev&&x.rev.n)||0;
  return card('var(--dy)','book','Da ripassare',null,`<p class="mini" style="margin:-6px 0 10px">${n?`Ripasso n. ${n+1}`:'Primo ripasso'} · scritto il ${fmtDate(x.date)}${q.length>1?` · altri ${q.length-1} in coda`:''}</p>
    <div class="rv">${x.title?`<b>${esc(x.title)}</b>`:''}<div class="md rv-b">${md(x.body||'')}</div></div>
    <div class="rv-a"><button class="btn sm ok" data-oa="${A(()=>reviewDone(x,true))}">✓ Me lo ricordo</button><button class="btn sm ghost" data-oa="${A(()=>reviewDone(x,false))}">Rivedilo domani</button><button class="btn sm ghost" data-oa="${A(()=>diaryModal(x))}">Apri</button></div>`);
}
async function reviewDone(x,ok){
  const t=isoDay(),R=CapriDigest.REV,n=ok?((x.rev&&x.rev.n)||0)+1:0,days=ok?R[Math.min(n,R.length-1)]:1;
  const cur=S.diary.find(y=>y.id===x.id)||x;const b=body(cur);b.rev={n,next:CapriDigest.addDays(t,days),last:t};
  if(await put('diary/'+x.id,b))toast(ok?`Bene! Torna tra ${days} giorni`:'Lo rivedi domani','ok');
}

/* ================= SICUREZZA DELL'ACCOUNT ================= */
async function securityModal(){
  const at=await loginAt();const until=at?new Date(at+LOGIN_TTL):null;
  let f=null,mfaErr='',org=null;try{f=await totpFactor();}catch(e){mfaErr=errMsg(e);}
  if(LOCAL)try{const r=await fetch('api/2fa',{credentials:'same-origin',cache:'no-store'});if(r.ok)org=await r.json();}catch(e){}
  openModal(`<div class="mh"><h2>Sicurezza</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="sec">
    ${LOCAL?`<div class="sec-row"><div><b>Chi può entrare</b><p class="mini">Capri è sul tablet. Dal Wi-Fi di casa e dai dispositivi con Tailscale basta la password; ${org&&org.funnel?'con l\'indirizzo unico, da qualsiasi altra rete servono anche il codice a 6 cifre (e senza la verifica in due passaggi da lì non si entra affatto)':'da altre reti si entra solo se accendi l\'indirizzo unico (comando <code>capri ovunque</code>) e la verifica in due passaggi'}.</p></div></div>
    <div class="sec-row"><div><b>Verifica in due passaggi (da internet)</b><p class="mini">${f?'✅ Attiva: da casa e con Tailscale basta la password; da qualsiasi altra rete servono password e codice di 6 cifre.':'Serve per aprire Capri da qualsiasi rete con lo stesso indirizzo, anche senza Tailscale: oltre alla password chiede un codice di 6 cifre da un\'app come Google Authenticator, Authy o Password di iPhone.'}${org?` <br>Adesso sei collegato da: <b>${esc({lan:'Wi-Fi di casa',tailnet:'Tailscale',casa:'rete di casa',internet:'internet',locale:'tablet'}[org.origine]||org.origine)}</b>.`:''}${mfaErr?' ('+esc(mfaErr)+')':''}</p></div>
      ${f?'<button class="btn sm danger" id="sc-mfa-off" type="button">Disattiva</button>':'<button class="btn sm pri" id="sc-mfa-on" type="button">Attiva</button>'}</div>
    <div id="sc-enroll"></div>`:`    <div class="sec-row"><div><b>Verifica in due passaggi</b><p class="mini">${f?'✅ Attiva: per entrare servono password e codice dell\'app di autenticazione.':'Oltre alla password, chiede un codice di 6 cifre da un\'app come Google Authenticator, Authy o Password di iPhone.'}${mfaErr?' ('+esc(mfaErr)+')':''}</p></div>
      ${f?'<button class="btn sm danger" id="sc-mfa-off" type="button">Disattiva</button>':'<button class="btn sm pri" id="sc-mfa-on" type="button">Attiva</button>'}</div>
    <div id="sc-enroll"></div>
    ${f?`<div class="sec-row"><div><b>Rendila obbligatoria anche per il database</b><p class="mini">Senza il codice, il database rifiuta ogni richiesta, anche fuori dal sito. Copia il codice, incollalo nel <a href="${SUPA_SQL()}" target="_blank" rel="noopener">SQL Editor di Supabase</a> e premi Run. Widget, Siri e notifiche continuano a funzionare.</p></div><button class="btn sm" data-sqlcp type="button">Copia SQL</button></div>`:''}
    <div class="sec-row"><div style="flex:1"><b>Face ID / impronta</b><p class="mini">Entri con il volto o l'impronta invece della password. La chiave resta nel portachiavi del dispositivo (con iCloud vale anche sugli altri tuoi dispositivi Apple).</p><div class="pk-list" id="sc-pk-list"></div></div>
      <button class="btn sm pri" id="sc-pk-add" type="button"${pkSupported()?'':' disabled title="Questo browser non lo supporta"'}>Aggiungi questo dispositivo</button></div>
`}
    <form class="sec-row" id="sc-pw"><div style="flex:1"><b>Cambia password</b><p class="mini">Almeno 10 caratteri. Meglio una frase lunga.</p>
      <div class="sec-pw"><input type="password" id="sc-p1" autocomplete="new-password" placeholder="Nuova password" minlength="10" required><input type="password" id="sc-p2" autocomplete="new-password" placeholder="Ripetila" minlength="10" required></div></div>
      <button class="btn sm" type="submit">Salva</button></form>
    <div class="sec-row"><div><b>Esci da tutti i dispositivi</b><p class="mini">Utile se hai usato un computer non tuo o hai perso il telefono. ${until?`Su questo dispositivo l'accesso scade il ${until.toLocaleDateString('it-IT',{day:'numeric',month:'long'})} alle ${until.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}.`:''}</p></div><button class="btn sm danger" id="sc-out" type="button">Esci ovunque</button></div>
  </div>`,{wide:true});
  const drawPk=async()=>{const el=$('#sc-pk-list');if(!el)return;
    try{const{data,error}=await SB.auth.passkey.list();if(error)throw error;const l=Array.isArray(data)?data:(data&&(data.passkeys||data.items))||[];
      el.innerHTML=l.length?l.map(k=>`<div>🔑<span><b>${esc(k.friendly_name||'Passkey')}</b><br><span class="mini">aggiunta il ${fmtDate(k.created_at)}${k.last_used_at?` · usata ${esc(ago(Date.parse(k.last_used_at)))}`:''}</span></span><button class="btn sm ghost" type="button" data-pkdel="${esc(k.id)}">Rimuovi</button></div>`).join(''):'<p class="mini" style="margin:0">Nessun dispositivo collegato.</p>';}
    catch(e){el.innerHTML=`<p class="mini" style="margin:0">${esc(pkErr(e)||errMsg(e))}</p>`;}};
  drawPk();
  if($('#sc-pk-list'))$('#sc-pk-list').addEventListener('click',async e=>{const b=e.target.closest('[data-pkdel]');if(!b||!armed(b,'Conferma'))return;
    const{error}=await SB.auth.passkey.delete({passkeyId:b.dataset.pkdel});if(error){toast('Non riuscito: '+errMsg(error),'err');return;}toast('Dispositivo rimosso','ok');drawPk();});
  if($('#sc-pk-add'))$('#sc-pk-add').onclick=async()=>{const b=$('#sc-pk-add');b.disabled=true;
    try{const{data,error}=await SB.auth.registerPasskey();if(error)throw error;
      const id=data&&(data.id||(data.passkey&&data.passkey.id));if(id)try{await SB.auth.passkey.update({passkeyId:id,friendlyName:pkName()+' · '+new Date().toLocaleDateString('it-IT')});}catch(e){}
      try{localStorage.setItem('capri-passkey','1');}catch(e){}toast('Fatto: la prossima volta entri con Face ID','ok');drawPk();}
    catch(e){const m=pkErr(e);if(m)toast(m,'err');}b.disabled=false;};
  const on=$('#sc-mfa-on');
  if(on)on.onclick=async()=>{on.disabled=true;
    try{const old=await SB.auth.mfa.listFactors();for(const x of((old.data&&(old.data.all||old.data.totp))||[]).filter(x=>x.status!=='verified'&&(x.factor_type||'totp')==='totp'))await SB.auth.mfa.unenroll({factorId:x.id});
      const{data,error}=await SB.auth.mfa.enroll({factorType:'totp',friendlyName:'Capri '+new Date().toISOString().slice(0,10)});if(error)throw error;
      const qr=String(data.totp.qr_code||'');const src=/^data:image\/svg\+xml/.test(qr)?qr:'data:image/svg+xml;utf-8,'+encodeURIComponent(qr);
      $('#sc-enroll').innerHTML=`<div class="sec-qr"><img src="${esc(src)}" alt="Codice QR da inquadrare con l'app di autenticazione"><div>
        <p class="mini" style="margin-top:0">1. Apri l'app di autenticazione e inquadra il codice QR. Sull'iPhone puoi anche tenere premuto il codice segreto qui sotto e copiarlo.</p>
        <code class="sec-secret">${esc(data.totp.secret)}</code>
        ${data.totp.uri?`<a class="btn sm" style="margin-top:8px" href="${esc(data.totp.uri)}">Apri nell'app di autenticazione (dal telefono)</a>`:''}
        <p class="mini">2. Scrivi il codice di 6 cifre che compare nell'app.</p>
        <div class="sec-pw"><input id="sc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456"><button class="btn sm pri" id="sc-verify" type="button">Conferma</button></div></div></div>`;
      on.hidden=true;
      $('#sc-verify').onclick=async()=>{try{const r=await SB.auth.mfa.challengeAndVerify({factorId:data.id,code:$('#sc-code').value.replace(/\s/g,'')});if(r.error)throw r.error;toast('Verifica in due passaggi attiva','ok');securityModal();}
        catch(e){toast('Codice non valido: riprova con quello nuovo','err');}};
    }catch(e){toast('Non riesco ad attivarla: '+errMsg(e),'err');on.disabled=false;}};
  const off=$('#sc-mfa-off');
  if(off)off.onclick=async()=>{if(!await uiConfirm(LOCAL?'Disattivare la verifica in due passaggi? Da internet senza Tailscale non si potrà più entrare.':'Disattivare la verifica in due passaggi? Per entrare basterà di nuovo la sola password.'))return;
    try{const{error}=await SB.auth.mfa.unenroll({factorId:f.id});if(error)throw error;toast('Verifica in due passaggi disattivata','ok');securityModal();}catch(e){toast('Non riuscito: '+errMsg(e),'err');}};
  const cp=DLG.querySelector('[data-sqlcp]');
  if(cp)cp.onclick=async()=>{try{const r=await fetch('sicurezza.sql',{cache:'no-store'});if(!r.ok)throw new Error('file non trovato');if(await copyText(await r.text()))toast('Copiato: incollalo nel SQL Editor','ok');else toast('Copia non riuscita','err');}catch(e){toast('Errore: '+errMsg(e),'err');}};
  $('#sc-pw').onsubmit=async e=>{e.preventDefault();const p1=$('#sc-p1').value,p2=$('#sc-p2').value;
    if(p1.length<10){toast('Serve una password di almeno 10 caratteri','err');return;}if(p1!==p2){toast('Le due password non coincidono','err');return;}
    const{error}=await SB.auth.updateUser({password:p1});
    if(error){toast(/reauth|recent/i.test(error.message)?'Per sicurezza Supabase chiede di rientrare: esci, rientra e riprova.':'Non riuscito: '+errMsg(error),'err');return;}
    $('#sc-p1').value=$('#sc-p2').value='';toast('Password cambiata','ok');};
  $('#sc-out').onclick=async()=>{if(!await uiConfirm('Esci da Capri su tutti i dispositivi, compreso questo?'))return;
    try{await SB.auth.signOut({scope:'global'});}catch(e){}await authStorage.removeItem('capri-login-at');location.reload();};
}

/* ================= SUPABASE SVEGLIO (contro la pausa del piano gratuito) ================= */
const lastBeat=()=>{const d=CACHE.heartbeat&&CACHE.heartbeat.get('main');return d&&d.at?d:null;};
async function beat(){await put('heartbeat/main',{at:Date.now(),from:'sito'});await SB.from('docs').select('id').eq('coll','heartbeat').range(0,0);}
function beatText(){const h=lastBeat();if(!h)return'Nessun segnale ancora registrato.';const m=Math.round((Date.now()-h.at)/60000);
  const t=m<1?'adesso':m<60?`${m} min fa`:m<1440?`${Math.round(m/60)} ${plural(Math.round(m/60),'ora','ore')} fa`:`${Math.round(m/1440)} ${plural(Math.round(m/1440),'giorno','giorni')} fa`;
  return `Ultimo segnale ${t} (${h.from==='github'?'automatico, ogni ora':'da questo sito'}).`;}

/* ================= RIEPILOGO SETTIMANALE (una volta sola) ================= */
async function addWeekly(){
  if(!S.cfg)return;const n=notifCfg();
  const want=[['weeklyAdded',{id:'sw',h:9,kind:'settimana',days:[0]}],['reviewAdded',{id:'rv',h:18,kind:'ripasso',days:CapriDigest.ALL.slice()}]];
  if(!HABITS_OFF&&S.habits.some(h=>!h.archived))want.push(['habitsAdded',{id:'hb',h:21,kind:'abitudini',days:CapriDigest.ALL.slice()}]);
  const todo=want.filter(([f])=>!n[f]);if(!todo.length)return;
  const sl=clone(CapriDigest.slots(n)),flags={};
  for(const [f,slot] of todo){flags[f]=true;if(!sl.some(x=>x.kind===slot.kind)&&sl.length<8)sl.push(slot);}
  await put('config/main',{...S.cfg,notify:{...n,...flags,slots:sl}});
}

/* ================= iPHONE: widget e Siri (Scriptable) ================= */
const SITE_URL=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const SUPA_SQL=()=>{const m=String((getCfg()||{}).url||'').match(/https:\/\/([a-z0-9]+)\.supabase\.co/);return m?`https://supabase.com/dashboard/project/${m[1]}/sql/new`:'https://supabase.com/dashboard';};
function apiToken(){const d=CACHE.apitoken&&CACHE.apitoken.get('main');return d&&d.token&&d.token.length>=32?d.token:'';}
async function newToken(){const b=crypto.getRandomValues(new Uint8Array(24));const t='cap_'+b64u(b.buffer);await put('apitoken/main',{token:t,created:Date.now()});return t;}
async function copyText(txt){
  try{await navigator.clipboard.writeText(txt);return true;}catch(e){}
  const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(ta);ta.select();ta.setSelectionRange(0,txt.length);
  let ok=false;try{ok=document.execCommand('copy');}catch(e){}ta.remove();return ok;
}
async function iphoneModal(){
  let tok=apiToken();
  if(!tok){try{tok=await newToken();}catch(e){toast('Non riesco a creare la chiave: '+errMsg(e),'err');return;}}
  const C=getCfg()||{};const files={};
  const fill=s=>s.split('__URL__').join(C.url||'').split('__KEY__').join(C.key||'').split('__TOKEN__').join(tok).split('__SITE__').join(SITE_URL());
  const getF=async f=>{if(!files[f]){const r=await fetch('iphone/'+f,{cache:'no-store'});if(!r.ok)throw new Error('file '+f+' non trovato');files[f]=await r.text();}return f.endsWith('.sql')?files[f]:fill(files[f]);};
  Promise.all(['capri_api.sql','capri-widget.js','capri-aggiungi.js'].map(f=>getF(f).catch(()=>{})));
  const step=(n,t,body)=>`<div class="ip-step"><div class="ip-n">${n}</div><div><b>${t}</b>${body}</div></div>`;
  openModal(`<div class="mh"><h2>Siri e widget iPhone</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">Con l'app gratuita Scriptable vedi ticket urgenti e spese sulla schermata Home o di blocco, e aggiungi cose a voce: “Ehi Siri, Capri” → “spesa 12,50 pizza”.</p>
  <div class="ip">
  ${step(1,LOCAL?'Tieni acceso Tailscale sull\'iPhone':'Attiva l\'ingresso per l\'iPhone (una volta sola)',(LOCAL?`<p>Widget e Siri parlano direttamente con il tuo dispositivo: funzionano quando sull'iPhone è attiva l'app Tailscale (anche fuori casa).</p>`:`<p>Copia il codice, apri il <a href="${SUPA_SQL()}" target="_blank" rel="noopener">SQL Editor di Supabase</a>, incollalo e premi <b>Run</b>.</p>`)+`
    <div class="ip-b">${LOCAL?'':'<button class="btn sm" type="button" data-cp="capri_api.sql">Copia codice SQL</button>'}<button class="btn sm ghost" type="button" id="ip-check">Verifica collegamento</button></div><p class="mini" id="ip-res"></p>`)}
  ${step(2,'Installa Scriptable e incolla i due script',`<p>Scarica <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noopener">Scriptable</a>. Per ogni script: tocca <b>+</b>, incolla, poi tocca il titolo in alto e chiamalo come indicato.</p>
    <div class="ip-b"><button class="btn sm" type="button" data-cp="capri-widget.js">Copia script “Capri Widget”</button><button class="btn sm" type="button" data-cp="capri-aggiungi.js">Copia script “Capri Aggiungi”</button></div>`)}
  ${step(3,'Aggiungi il widget',`<p><b>Home:</b> tieni premuto su uno spazio vuoto → <b>Modifica</b> → <b>Aggiungi widget</b> → Scriptable → scegli la misura → tocca il widget → Script: <b>Capri Widget</b>.<br><b>Schermata di blocco:</b> tienila premuta → <b>Personalizza</b> → Schermata di blocco → tocca l'area dei widget → Scriptable → poi scegli <b>Capri Widget</b> allo stesso modo.</p>`)}
  ${step(4,'Crea il comando Siri',`<p>Apri <b>Comandi</b> → <b>+</b> → aggiungi l'azione <b>Detta testo</b>, poi l'azione di Scriptable <b>Run Script</b>: scegli <b>Capri Aggiungi</b> e come parametro (Parameter) il <b>Testo dettato</b>. Chiama il comando <b>Capri</b>.</p>
    <p class="mini">Prova a dire: “spesa 12,50 pizza” · “ho speso 30 euro di benzina” · “ticket chiamare il commercialista domani urgente” · “nota comprare le batterie” · “diario il rebase si fa con git rebase -i”.</p>`)}
  </div>
  <div class="note-box" style="margin-top:14px">La chiave personale è già dentro gli script: non condividerli. Se la rigeneri, ricopia i due script su Scriptable.</div>
  <div class="mf"><button class="btn danger ghost sm" id="ip-regen" type="button">Rigenera chiave</button><span class="sp"></span><button class="btn pri" type="button" data-close>Fatto</button></div>`,{wide:true});
  DLG.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{
    const f=b.dataset.cp;let txt;try{txt=await getF(f);}catch(e){toast('Non riesco a leggere lo script: '+errMsg(e),'err');return;}
    if(await copyText(txt)){toast('Copiato: ora incollalo','ok');b.classList.add('ok');}
    else{toast('Copia non riuscita: scarico il file','err');saveBlob(f,new Blob([txt],{type:'text/plain'}));}
  });
  $('#ip-check').onclick=async()=>{const r=$('#ip-res');r.textContent='Verifico…';
    try{const {data,error}=await SB.rpc('capri_api',{p_token:apiToken(),p_action:'riepilogo'});if(error)throw error;
      r.innerHTML=`✅ Funziona: ${(data.tickets||[]).length} ticket aperti, ${(data.spese||[]).length} spese questo mese.`;}
    catch(e){const m=errMsg(e);r.textContent=/capri_api|PGRST202|function|schema cache/i.test(m+(e&&e.code))?(LOCAL?'Non funziona: '+m:'Non ancora attivo: esegui prima il codice SQL su Supabase.'):'Non funziona: '+m;}};
  $('#ip-regen').onclick=async()=>{if(!await uiConfirm('La vecchia chiave smette di funzionare e dovrai ricopiare i due script. Continuare?'))return;
    try{tok=await newToken();toast('Nuova chiave creata: ricopia i due script','ok');}catch(e){toast('Errore: '+errMsg(e),'err');}};
}

/* ================= MENU: backup, install, logout ================= */
function backupData(){
  const out={app:'capri',version:1,exported:new Date().toISOString()};
  for(const k in CACHE){if(/^(push|apitoken|heartbeat)/.test(k))continue;out[k]=[...CACHE[k].entries()].map(([id,data])=>({id,data}));}
  return out;
}
$('#menu-btn').onclick=()=>{
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  openModal(`<div class="mh"><h2>Capri</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mut small" style="margin-top:0">Collegato come <b style="color:#fff">${esc(EMAIL)}</b></p>
  <div class="menu">
    <div style="display:flex;gap:8px"><input id="m-name" placeholder="Come ti chiamo?" value="${esc(cfg().name)}" maxlength="30" aria-label="Il tuo nome"><button class="btn ic-m" id="m-name-ok" type="button" aria-label="Salva nome">${ico('check')}<span class="bl">Salva nome</span></button></div>
    <button class="btn" id="m-notif" type="button">${ico('bell')}Notifiche giornaliere</button>
    <button class="btn" id="m-trash" type="button">${ico('trash')}Cestino${CACHE.cestino&&CACHE.cestino.size?` <span class="mut">(${CACHE.cestino.size})</span>`:''}</button>
    ${NATIVE||matchMedia('(pointer:coarse)').matches?`<button class="btn" id="m-rot" type="button">${ROT_SVG}Rotazione schermo: ${ROT_L[rotGet()]}</button>`:''}
    <button class="btn" id="m-fx" type="button">${ico('chart')}Fluidità: ${FX.lite?'modalità leggera':'completa'}${FX.mode==='auto'?' (automatica)':''}</button>
    ${NATIVE?'':`<button class="btn" id="m-inst" type="button">${ico('down')}Installa Capri come app</button>`}
    <button class="btn" id="m-ios" type="button">${ico('play')}Siri e widget iPhone</button>
    <button class="btn" id="m-bc" type="button">${ico('timer')}Modalità focus (Pomodoro e ticket)</button>
    ${LOCAL?`<button class="btn" id="m-ia" type="button">✦ IA locale (sul tablet)</button><button class="btn" id="m-mail" type="button">${ico('ticket')}Email → ticket</button><button class="btn" id="m-claude" type="button">✳ Claude (connettore e mascotte)</button><button class="btn" id="m-keys" type="button">${ico('lock')}Servizi aperti (AcoustID)</button>`:''}
    <button class="btn" id="m-sec" type="button">${ico('lock')}Sicurezza dell'account</button>
    ${LOCAL?`<div class="note-box"><b>I tuoi dati sono a casa tua</b><br><span class="mini">Capri vive sul tuo dispositivo: nessun cloud. Ogni notte fa una copia di sicurezza<span id="m-bk-t"></span>.</span><span class="mini" id="m-casa" style="display:block;margin-top:6px"></span>
      <div style="margin-top:10px"><button class="btn sm" id="m-bk" type="button">${ico('refresh')}Fai una copia adesso</button> <button class="btn sm" id="m-st" type="button">${ico('chart')}Stato del tablet</button> <button class="btn sm" id="m-bkdl" type="button">${ico('down')}Scarica copia cifrata</button></div></div>`:`<div class="note-box"><b>Database sveglio</b><br><span id="m-beat-t">${esc(beatText())}</span><br><span class="mini">Supabase gratuito va in pausa dopo una settimana senza attività: Capri manda un segnale ogni ora e ogni volta che lo apri.</span>
      <div style="margin-top:10px"><button class="btn sm" id="m-beat" type="button">${ico('refresh')}Manda un segnale adesso</button></div></div>`}
    <button class="btn" id="m-wake" type="button">${ico('logo')}<span>${wakeWanted()?'Schermo sempre acceso: sì':'Schermo sempre acceso: no'}</span></button>
    <button class="btn" id="m-exp" type="button">Scarica backup completo (file .json)</button>
    <label class="btn" style="cursor:pointer"><input type="file" accept=".json,application/json" hidden id="m-imp">Ripristina da un backup</label>
    <div class="note-box"><b>Installa come app</b><br>${ios?'In Safari tocca Condividi, poi “Aggiungi alla schermata Home”.':'Nel menu del browser (⋮) scegli “Installa app” o “Aggiungi a schermata Home”.'} Capri si aprirà a schermo intero con la sua icona.</div>
    <div class="note-box">${LOCAL?'Il backup scaricato contiene ticket, wishlist, spese, abbonamenti, note, fogli e impostazioni; gli allegati sono nella copia notturna sul dispositivo.':'Gli allegati restano nel tuo archivio Supabase: il backup contiene ticket, wishlist, spese, abbonamenti, note, fogli e impostazioni.'}</div>
    <button class="btn danger" id="m-out" type="button">Esci</button>
  </div>`);
  $('#m-name-ok').onclick=async()=>{const n=$('#m-name').value.trim();await put('config/main',{...(S.cfg||{}),...cfg(),name:n});toast('Nome salvato','ok');renderOggi();};
  $('#m-notif').onclick=()=>{closeModal();notifModal();};
  $('#m-trash').onclick=()=>{closeModal();trashModal();};
  $('#m-ios').onclick=()=>{closeModal();iphoneModal();};
  {const mi=$('#m-inst');if(mi)mi.onclick=()=>{closeModal();installModal();};const mr=$('#m-rot');if(mr)mr.onclick=()=>{closeModal();rotModal();};}
  $('#m-fx').onclick=()=>{closeModal();fxModal();};
  $('#m-sec').onclick=()=>{closeModal();securityModal();};
  if(LOCAL){fetch('api/stato',{cache:'no-store'}).then(r=>r.json()).then(j=>{const t=$('#m-bk-t');const c=$('#m-casa');if(c){const tsu=location.protocol==='https:'?location.origin+'/':'';c.innerHTML=(j.casa?`A casa, senza VPN: <a href="${esc(j.casa)}">${esc(j.casa.replace(/^http:\/\//,'').replace(/\/$/,''))}</a>`:'')+(j.url&&location.protocol!=='https:'?`<br>Fuori casa (Tailscale): <a href="${esc(j.url)}">${esc(j.url.replace(/^https:\/\//,'').replace(/\/$/,''))}</a>`:'');}
    if(t&&j.backup)t.textContent=` in “${j.backup.dir.split('/').slice(-2).join('/')}”${j.backup.ultimo?' (ultima: '+j.backup.ultimo.split('-').reverse().join('/')+')':''}`;}).catch(()=>{});
    $('#m-st').onclick=()=>tabletModal();
    $('#m-bkdl').onclick=()=>bkDownloadModal();
    $('#m-bk').onclick=async()=>{const b=$('#m-bk');b.disabled=true;try{const r=await fetch('api/backup',{method:'POST',headers:{'X-Capri':'1'}});if(!r.ok)throw new Error('errore '+r.status);toast('Copia di sicurezza fatta','ok');}catch(e){toast('Non riuscita: '+errMsg(e),'err');}b.disabled=false;};}
  else $('#m-beat').onclick=async()=>{const b=$('#m-beat');b.disabled=true;try{await beat();$('#m-beat-t').textContent=beatText();toast('Segnale inviato: Supabase resta attivo','ok');}catch(e){toast('Non riuscito: '+errMsg(e),'err');}b.disabled=false;};
  $('#m-bc').onclick=()=>{closeModal();bachecaOpen();};
  if($('#m-mail'))$('#m-mail').onclick=()=>{closeModal();mailModal();};
  if($('#m-claude'))$('#m-claude').onclick=()=>{closeModal();claudeModal();};
  if($('#m-keys'))$('#m-keys').onclick=()=>{closeModal();keysModal();};
  if($('#m-ia'))$('#m-ia').onclick=()=>{closeModal();iaModal();};
  $('#m-wake').onclick=async()=>{
    const on=!wakeWanted();try{localStorage.setItem('capri-wake',on?'1':'0');}catch(e){}if(on)await wakeOn();else await wakeOff();
    $('#m-wake span').textContent=on?'Schermo sempre acceso: sì':'Schermo sempre acceso: no';toast(on?(wakeActive()?'Lo schermo resterà acceso finché Capri è aperto in primo piano':'Attivo: parte appena tocchi la pagina'):'Lo schermo può tornare in standby','ok');};
  $('#m-exp').onclick=()=>{saveBlob(`capri-backup-${isoDay()}.json`,new Blob([JSON.stringify(backupData(),null,1)],{type:'application/json'}));toast('Backup scaricato','ok');};
  $('#m-imp').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    let j;try{j=JSON.parse(await f.text());}catch(err){toast('File di backup non valido','err');return;}
    if(!j||j.app!=='capri'){toast('Questo non è un backup di Capri','err');return;}
    closeModal();let n=0;
    for(const coll of ['config','tickets','wishlist','sheets','spese','abbonamenti','note','diary','habits','playlists'])for(const d of j[coll]||[]){if(d&&d.id&&d.data){await put(coll+'/'+d.id,d.data);n++;}}
    toast(`Ripristinati ${n} elementi`,'ok');
  };
  $('#m-out').onclick=async()=>{await SB.auth.signOut();await authStorage.removeItem('capri-login-at');location.reload();};
};

/* ================= FLUIDITÀ (8 dic): modalità leggera, transizioni tra sezioni, registro degli scatti =================
   FX.lite = niente ombre luminose, sfocature e animazioni continue (classe «lite» su <html>).
   Il registro misura i fotogrammi solo mentre tocchi/scorri (1,6 s dopo ogni gesto): a riposo non costa niente. */
const FX={mode:'auto',lite:false,why:'',f:0,s:0,j:0,ev:[],act:'avvio',until:0,raf:0,lastT:0,sentAt:0,loaf:false};
try{FX.mode=localStorage.getItem('capri-lite')||'auto';}catch(e){}
const fxRead=()=>{try{return JSON.parse(localStorage.getItem('capri-fx')||'{}')||{};}catch(e){return{};}};
const fxWrite=o=>{try{localStorage.setItem('capri-fx',JSON.stringify(o));}catch(e){}};
function fxDev(){let d='';try{d=localStorage.getItem('capri-dev')||'';if(!d){d=Math.random().toString(36).slice(2,12);localStorage.setItem('capri-dev',d);}}catch(e){d='x';}return d;}
function fxDevName(){const u=navigator.userAgent;return /CapriThor\//.test(u)?'AYN Thor (app)':/iphone/i.test(u)?'iPhone':/ipad/i.test(u)?'iPad':/android/i.test(u)?(/mobile/i.test(u)?'Telefono Android':'Tablet Android'):/mac/i.test(u)?'Mac':/windows/i.test(u)?'PC Windows':'Browser';}
/* indizi di un dispositivo poco potente: prima quelli che il browser dichiara, poi quanto misurato nei giorni scorsi */
function fxWeak(){const n=navigator,ios=/iphone|ipad|ipod/i.test(n.userAgent);
  if(n.connection&&n.connection.saveData)return 'risparmio dati attivo';
  if(n.deviceMemory&&n.deviceMemory<=2)return 'poca memoria ('+n.deviceMemory+' GB)';
  if(!ios&&n.hardwareConcurrency&&n.hardwareConcurrency<=4&&matchMedia('(pointer:coarse)').matches)return 'processore con '+n.hardwareConcurrency+' core';
  return fxRead().auto||'';}
function fxApply(){const w=FX.mode==='auto'?fxWeak():'';FX.lite=FX.mode==='on'||(FX.mode==='auto'&&!!w);
  FX.why=FX.mode==='on'?'scelta da te':FX.mode==='off'?'':w;document.documentElement.classList.toggle('lite',FX.lite);}
fxApply();
/* transizioni native tra le sezioni (View Transitions: Chrome 111+, Safari 18+); spente in modalità leggera e con «riduci movimento» */
/* 8 dic: sui telefoni (dito, non mouse) le transizioni sono spente salvo scelta: il cambio di sezione è istantaneo, più reattivo.
   capri-vt = auto | on | off (menu ⋯ → Fluidità) */
const fxVTpref=()=>{try{return localStorage.getItem('capri-vt')||'auto';}catch(e){return 'auto';}};
const fxVT=()=>{const p=fxVTpref();if(p==='off'||(p==='auto'&&matchMedia('(pointer:coarse)').matches))return false;return !!document.startViewTransition&&!FX.lite&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;};
/* ---- registro degli scatti ---- */
function fxWhat(t){if(!t||!t.closest)return '';const n=t.closest('[id],[data-nav],[data-act],button,a,.mr,.tk,.nt,.dy,.card');if(!n)return '';
  if(n.dataset.nav)return 'menu '+n.dataset.nav;if(n.id)return '#'+n.id;const c=(n.className&&typeof n.className==='string'?n.className.split(' ')[0]:'')||n.tagName.toLowerCase();
  const tx=(n.getAttribute('aria-label')||n.textContent||'').trim().replace(/\s+/g,' ').slice(0,18);return c+(tx?' «'+tx+'»':'');}
function fxKick(a){if(a)FX.act=a;const t=performance.now();FX.until=t+1600;if(!FX.raf){FX.lastT=t;FX.raf=requestAnimationFrame(fxFrame);}}
function fxFrame(t){FX.raf=0;if(document.hidden){FX.lastT=0;return;}
  if(FX.lastT){const d=t-FX.lastT;if(d>0){FX.f++;if(d>50)FX.s++;if(d>150&&!FX.loaf)fxJank(d,'');}}
  FX.lastT=t;if(t<FX.until)FX.raf=requestAnimationFrame(fxFrame);}
function fxJank(ms,fn){FX.j++;const e={at:Date.now(),ms:Math.round(ms),v:S.view||'',a:FX.act+(OV.hidden?'':' (finestra)'),fn:fn||'',l:FX.lite?1:0};
  FX.ev.push(e);if(FX.ev.length>40)FX.ev.shift();}
addEventListener('pointerdown',e=>fxKick('tocco '+fxWhat(e.target)),{capture:true,passive:true});
addEventListener('keydown',e=>fxKick('tasto '+e.key),{capture:true,passive:true});
addEventListener('scroll',()=>fxKick(FX.until>performance.now()&&/^scorri/.test(FX.act)?'':'scorri '+(OV.hidden?(S.view||''):'finestra')),{capture:true,passive:true});
addEventListener('hashchange',()=>fxKick('sezione '+location.hash.slice(1)));
/* Chrome sa dire anche QUALE funzione ha bloccato il fotogramma (Long Animation Frames) */
try{if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){FX.loaf=true;
  new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.duration<150||document.hidden)continue;
    const sc=[...(e.scripts||[])].sort((a,b)=>b.duration-a.duration)[0];
    fxJank(e.duration,sc?((sc.sourceFunctionName||'')+(sc.invoker?' ← '+sc.invoker:'')).slice(0,60):'');}}).observe({type:'long-animation-frame'});}}catch(e){FX.loaf=false;}
/* ogni minuto (e quando esci dall'app) le misure finiscono nel telefono; ogni 5 minuti anche sul tablet */
function fxFlush(force){if(!FX.f&&!FX.ev.length)return;const o=fxRead(),d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  o.days=(o.days||[]).filter(x=>x.d);let row=o.days.find(x=>x.d===k&&!!x.l===FX.lite);if(!row){row={d:k,f:0,s:0,j:0,l:FX.lite?1:0};o.days.push(row);}
  row.f+=FX.f;row.s+=FX.s;row.j+=FX.j;FX.f=FX.s=FX.j=0;o.days=o.days.slice(-20);
  o.ev=(o.ev||[]).concat(FX.ev).slice(-80);FX.ev=[];
  /* decisione automatica: negli ultimi giorni SENZA modalità leggera, più del 12% di fotogrammi persi o tanti scatti evidenti */
  if(!o.auto){const nl=o.days.filter(x=>!x.l).slice(-4),f=nl.reduce((a,x)=>a+x.f,0),s=nl.reduce((a,x)=>a+x.s,0),j=nl.reduce((a,x)=>a+x.j,0);
    if(f>=900&&(s/f>.12||j/f>.012)){o.auto='scatti misurati ('+Math.round(s/f*100)+'% di fotogrammi persi)';
      if(FX.mode==='auto'&&!FX.lite){fxWrite(o);fxApply();toast('Modalità leggera attivata: questo dispositivo perdeva molti fotogrammi. Menu ⋯ → Fluidità per cambiarla','ok');}}}
  fxWrite(o);
  if(LOCAL&&S.ready&&(force||Date.now()-FX.sentAt>5*60e3)){FX.sentAt=Date.now();
    fetch('api/perf',{method:'POST',keepalive:true,headers:{'X-Capri':'1','Content-Type':'application/json'},
      body:JSON.stringify({dev:fxDev(),nome:fxDevName(),ua:navigator.userAgent,lite:FX.lite,mode:FX.mode,scr:innerWidth+'×'+innerHeight,days:o.days,ev:o.ev})}).catch(()=>{});}}
setInterval(()=>{if(!document.hidden)fxFlush(false);},60e3);
document.addEventListener('visibilitychange',()=>{if(document.hidden)fxFlush(true);});
function fxSum(days){const f=days.reduce((a,x)=>a+x.f,0),s=days.reduce((a,x)=>a+x.s,0),j=days.reduce((a,x)=>a+x.j,0);return{f,s,j,p:String(f?Math.round(s/f*1000)/10:0).replace('.',',')};}
function fxTop(ev){const g={};for(const e of ev){const k=e.v+' · '+(e.a||'?').replace(/ «.*»/,'');const x=g[k]||(g[k]={k,n:0,max:0,fn:''});x.n++;if(e.ms>x.max){x.max=e.ms;x.fn=e.fn||x.fn;}}
  return Object.values(g).sort((a,b)=>b.n-a.n||b.max-a.max).slice(0,6);}
function fxReport(name,o){const sm=fxSum((o.days||[]).slice(-7));const t=fxTop(o.ev||[]);
  return `${name}${o.scr?' ('+o.scr+')':''}: ${sm.f} fotogrammi misurati, ${sm.p}% persi, ${sm.j} scatti evidenti`+(t.length?'\n'+t.map(x=>`- ${x.k}: ${x.n}× (fino a ${x.max} ms)${x.fn?' · '+x.fn:''}`).join('\n'):'');}
const FX_L={auto:'Automatica',on:'Sempre leggera',off:'Sempre completa'};
async function fxModal(){fxFlush(true);const o=fxRead(),sm=fxSum((o.days||[]).slice(-7)),top=fxTop(o.ev||[]);
  openModal(`<div class="mh"><h2>Fluidità</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <p class="mini" style="margin-top:0">La <b>modalità leggera</b> toglie bagliori, ombre, sfocature e animazioni continue e cambia sezione all'istante. ${FX.lite?`Ora è <b style="color:#3dff9a">attiva</b>${FX.why?' ('+esc(FX.why)+')':''}.`:'Ora è spenta: transizioni morbide tra le sezioni.'}</p>
    <div class="mini" style="margin:10px 0 6px">Transizioni tra le sezioni${matchMedia('(pointer:coarse)').matches?' (sul telefono, in automatico, spente: il cambio è istantaneo)':''}</div>
    <div class="seg" id="fx-vt" style="margin-bottom:12px">${[['auto','Automatiche'],['on','Sempre'],['off','Mai']].map(([k,l])=>`<button type="button" data-vt="${k}" class="${fxVTpref()===k?'on':''}">${l}</button>`).join('')}</div>
    <div class="rot-l" id="fx-m">${Object.entries(FX_L).map(([k,l])=>`<button class="rowi${k===FX.mode?' on':''}" data-fm="${k}" type="button"><span class="t">${l}</span>${k===FX.mode?'<span class="s">✓</span>':''}</button>`).join('')}</div>
    <div class="note-box" style="margin-top:12px"><b>Questo dispositivo (${esc(fxDevName())}), ultimi 7 giorni</b><br>
      <span class="mini">${sm.f?`${sm.f} fotogrammi misurati mentre lo usavi · <b>${sm.p}%</b> persi · <b>${sm.j}</b> ${sm.j===1?'scatto evidente':'scatti evidenti'} (oltre 0,15 s)`:'Ancora nessuna misura: usa Capri normalmente, il registro lavora da solo.'}</span>
      ${top.length?`<div class="mini" style="margin-top:8px">Dove si inceppa di più:</div><ul class="mini fx-top">${top.map(x=>`<li>${esc(x.k)} · ${x.n}× · fino a ${x.max} ms</li>`).join('')}</ul>`:''}</div>
    <div id="fx-oth"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sm" id="fx-cp" type="button">Copia rapporto</button><button class="btn sm ghost" id="fx-rs" type="button">Azzera le misure</button></div>
    <p class="mini">Le misure restano sul telefono${LOCAL?' e sul tablet (file a parte, fuori dalle copie)':''}. Incolla il rapporto a Claude per sapere cosa sistemare.</p>`);
  DLG.querySelector('#fx-vt').addEventListener('click',e=>{const b=e.target.closest('[data-vt]');if(!b)return;try{localStorage.setItem('capri-vt',b.dataset.vt);}catch(_){}$$('#fx-vt button').forEach(x=>x.classList.toggle('on',x===b));});
  DLG.querySelector('#fx-m').addEventListener('click',e=>{const b=e.target.closest('[data-fm]');if(!b)return;FX.mode=b.dataset.fm;try{localStorage.setItem('capri-lite',FX.mode);}catch(e){}fxApply();closeModal();fxModal();});
  let others=[];
  $('#fx-cp').onclick=async()=>{const txt=['Rapporto fluidità Capri '+new Date().toLocaleString('it-IT'),fxReport(fxDevName()+(FX.lite?' [leggera]':''),{...o,scr:innerWidth+'×'+innerHeight}),...others.map(([,x])=>fxReport(x.nome+(x.lite?' [leggera]':''),x))].join('\n\n');
    try{await navigator.clipboard.writeText(txt);toast('Rapporto copiato','ok');}catch(e){uiPrompt('Copia da qui',txt);}};
  $('#fx-rs').onclick=async()=>{if(!await uiConfirm('Azzero le misure di questo dispositivo? Anche la scelta automatica della modalità leggera ripartirà da capo.'))return;fxWrite({});FX.ev=[];FX.f=FX.s=FX.j=0;fxApply();closeModal();toast('Misure azzerate','ok');};
  if(LOCAL){try{const all=await dlApi('GET','api/perf');const me=fxDev();others=Object.entries(all||{}).filter(([k])=>k!==me);const el=$('#fx-oth');
    if(el&&others.length)el.innerHTML=`<div class="note-box" style="margin-top:10px"><b>Gli altri dispositivi</b>${others.map(([,x])=>{const s=fxSum((x.days||[]).slice(-7));return `<div class="mini" style="margin-top:6px">${esc(x.nome||'?')}${x.lite?' · leggera':''}: ${s.f?`${s.p}% persi, ${s.j} scatti`:'nessuna misura'} <span class="mut">(${esc(new Date(x.at).toLocaleDateString('it-IT'))})</span></div>`;}).join('')}</div>`;}catch(e){}}}

/* ================= ROUTER + BOOT ================= */
const VIEWS=['capri','oggi','ticket','diary','note','libri','musica','calendario']; /* Finanze e Wishlist tolte su richiesta: i dati di spese, abbonamenti, fogli e wishlist restano salvati */
const HALIAS={};
function route(){
  let hh=location.hash.slice(1);
  const qs=/(^|[?&])casuale\b/.test(location.search);
  if(hh==='casuale'||hh==='musica-casuale'||qs){hh='musica';try{history.replaceState(null,'',location.pathname+'#musica');}catch(e){}muAutoShuffle();}
  let v=hh;if(HALIAS[hh]){v=HALIAS[hh][0];S.fsub=HALIAS[hh][1];}
  if(MSEL.on&&v!=='musica'){MSEL.on=false;MSEL.ids.clear();document.body.classList.remove('msel');mselBar();}
  if(hh==='mascotte'||hh==='voce'||hh==='assistente')v='capri';
  if(!hh)v=LOCAL&&mcAuto()?'capri':'oggi'; // la prima schermata è l'assistente
  if(v==='capri'&&!LOCAL)v='oggi';
  if(hh==='sotto'){v='libri';setTimeout(()=>{if(S.ready)duoOpen();},0);}
  else if(DUO.el)duoClose();
  if(BC.el&&hh!=='bacheca'&&hh!=='focus')bachecaClose();
  if(hh==='bacheca'||hh==='focus'){v=S.view&&VIEWS.includes(S.view)?S.view:'oggi';setTimeout(bachecaOpen,0);}
  if(!VIEWS.includes(v))v=LOCAL&&mcAuto()?'capri':'oggi';
  if(S.view==='capri'&&v!=='capri'&&MC.rec)mcStop(true);
  if(S.ed&&!(v==='finanze'&&S.fsub==='fogli'))commitEdit(0,0,true);
  const prevV=document.body.dataset.pv,vt=!!prevV&&prevV!==v&&S.ready&&fxVT();
  if(prevV&&prevV!==v)SCR[prevV]={y:scrollY,at:Date.now()}; /* ricordo dove eri arrivato nella sezione che lasci */
  if(prevV&&prevV!==v)for(const k in HINTS){const t=HINTS[k];if(t&&t.isConnected)t.remove();} /* i suggerimenti valgono per la sezione che lasci */
  S.view=v;document.body.dataset.v=v;
  const swap=()=>{
  VIEWS.forEach(x=>{$('#v-'+x).hidden=x!==v;});
  $$('[data-nav]').forEach(a=>{a.classList.toggle('on',a.dataset.nav===v);if(a.dataset.nav===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.body.dataset.pv=v;if(prevV!==v&&!vt){const el=$('#v-'+v);el.classList.add('enter'); /* la sezione era nascosta: l'animazione d'ingresso riparte da sola, senza forzare un'impaginazione (void offsetWidth costava ~10 ms) */clearTimeout(el._et);el._et=setTimeout(()=>el.classList.remove('enter'),900);}
  if(v==='ticket'&&LAZY.ticket&&LAZY.ticket.dirty)renderTickets();
  if(v==='capri')mcEnter();
  // Oggi, Note e Diary si ridisegnano all'ingresso solo se nel frattempo è cambiato qualcosa (o dopo un minuto, per orari e saluti)
  const fresh=k=>LAZY[k]&&!LAZY[k].dirty&&LAZY[k].at&&Date.now()-LAZY[k].at<60e3;
  if(v==='finanze')renderFin();else if(v==='oggi'){if(!fresh('oggi'))renderOggi();}else if(v==='note'){if(!fresh('note'))renderNotes();}else if(v==='diary'){if(!fresh('diary'))renderDiary();}else if(v==='calendario')renderCal();else if(v==='musica'){muLoadLib();renderMusic();}else if(v==='libri'){renderLibri();gpStart();}
  try{if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});}catch(e){}
  navPill();
  const sp=SCR[v],sy=sp&&Date.now()-sp.at<15*60e3?sp.y:0;TOPH.skip=performance.now()+400;document.body.classList.remove('top-hide');if(v==='diary'&&sy)dyFill(sy);scrollTo(0,sy);};
  /* transizione nativa: la vecchia sezione scivola via, la nuova entra dal lato giusto (barra e lettore restano fermi) */
  if(vt){document.documentElement.dataset.vtd=VIEWS.indexOf(v)<VIEWS.indexOf(prevV)?'b':'f';try{document.startViewTransition(swap);}catch(e){swap();}}else swap();
}
addEventListener('hashchange',route);
/* scorrimento ricordato per sezione (15 minuti): tornando a Musica ritrovi il punto dell'elenco dove eri.
   Toccare di nuovo la sezione in cui sei: torna in cima (e in Musica, se eri dentro un artista/album/playlist, torna all'elenco). */
const SCR={};
/* ================= DESIGN (8 dic) =================
   - stati vuoti con la mascotte Bit (al posto dell'icona) e il pulsante giusto
   - pillola della barra delle sezioni che scivola da una voce all'altra
   - lampo neon dal punto toccato sui pulsanti + vibrazione breve su Android */
function emptyBot(k){return `<span class="eb${k==='search'?' cerca':''}">${mcSvg()}</span>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-empty]');if(!b)return;const k=b.dataset.empty;
  if(k==='tfreset'){S.tf={status:S.tf.status,cat:'',urg:0,q:'',sort:S.tf.sort,late:false,soon:false,view:S.tf.view};const q=$('#t-q');if(q)q.value='';['#t-cat','#t-urg'].forEach(x=>{const el=$(x);if(el)el.value=x==='#t-urg'?'0':'';});renderTickets();}
  else if(k==='ticket')ticketModal();else if(k==='nota')noteModal();else if(k==='diary')diaryModal();});
function navPill(instant){const nav=$('.nav');if(!nav)return;let p=nav.querySelector('.nav-pill');if(!p){p=document.createElement('i');p.className='nav-pill';p.setAttribute('aria-hidden','true');nav.prepend(p);}
  const a=nav.querySelector('a.on');if(!a||!a.offsetParent){p.style.opacity='0';return;}
  if(instant||!p.dataset.ok)p.style.transition='none';
  p.style.width=a.offsetWidth+'px';p.style.height=a.offsetHeight+'px';p.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;p.style.opacity='1';
  if(instant||!p.dataset.ok){p.offsetWidth;p.style.transition='';p.dataset.ok=1;}}
addEventListener('resize',()=>navPill(true),{passive:true});
const VIB=/android/i.test(navigator.userAgent)&&'vibrate' in navigator;
document.addEventListener('pointerdown',e=>{if(FX.lite||e.button>0)return;const b=e.target.closest('.btn,.ibtn,.nav a,.rowi,.seg button,.mp-b');if(!b||b.disabled)return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2.2,i=document.createElement('span');i.className='rip';
  i.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.classList.add('rp-on');b.append(i);
  setTimeout(()=>{i.remove();if(!b.querySelector('.rip'))b.classList.remove('rp-on');},520);},{passive:true});
document.addEventListener('click',e=>{if(VIB&&e.target.closest('.nav a,[data-like],.mp-play,.btn.pri,.btn.ok,[data-empty]'))try{navigator.vibrate(8);}catch(_){}},{passive:true});
const oShut=()=>{try{return new Set(JSON.parse(localStorage.getItem('capri-oggi-chiuse')||'[]'));}catch(e){return new Set();}};
document.addEventListener('click',e=>{const h=e.target.closest('#o-dash .card>h2');if(!h||e.target.closest('a,button:not(.o-fold),input,select'))return;
  const c=h.parentElement,k=c.dataset.ok;if(!k)return;const s=oShut(),on=!c.classList.toggle('shut');if(on)s.delete(k);else s.add(k);
  const b=h.querySelector('.o-fold');if(b)b.setAttribute('aria-expanded',String(on));try{localStorage.setItem('capri-oggi-chiuse',JSON.stringify([...s]));}catch(_){}});
/* telefono (giro 8): scorri col dito di lato sul contenuto per passare alla sezione vicina (stesso ordine della barra in basso).
   Non parte da: bordi dello schermo (gesto «indietro» del telefono), elenchi che scorrono di lato, ticket e brani (hanno i loro gesti),
   campi di testo, finestre e lettore aperti. Il contenuto segue un po' il dito, poi la transizione fa il resto. */
{let g=null;const mq=matchMedia('(max-width:699px) and (pointer:coarse)');
  const hsc=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){if(e.scrollWidth>e.clientWidth+2){const o=getComputedStyle(e).overflowX;if(o==='auto'||o==='scroll')return true;}}return false;};
  const order=()=>$$('.nav [data-nav]').filter(a=>a.offsetParent).map(a=>a.dataset.nav);
  addEventListener('touchstart',e=>{g=null;if(!mq.matches||e.touches.length!==1||!OV.hidden||!$('#mpf').hidden||document.body.classList.contains('lock')||RD.el||DUO.el||BC.el)return;
    const t=e.touches[0];if(t.clientX<24||t.clientX>innerWidth-24)return;const tg=e.target;
    if(!tg.closest||!tg.closest('main')||tg.closest('.tk,.mr,[data-mr],.kbw,input,textarea,select,[contenteditable],[data-noswipe],.mc-dock')||hsc(tg))return;
    g={x:t.clientX,y:t.clientY,t:performance.now(),on:false,v:$('#v-'+S.view)};},{passive:true});
  addEventListener('touchmove',e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){g=null;return;}if(Math.abs(dx)>16&&Math.abs(dx)>Math.abs(dy)*2)g.on=true;else return;}
    g.dx=dx;if(g.v&&!FX.lite){g.v.style.transform=`translateX(${dx*.3}px)`;g.v.style.opacity=String(1-Math.min(.35,Math.abs(dx)/700));}},{passive:true});
  const back=v=>{if(!v)return;v.style.transition='transform .2s,opacity .2s';v.style.transform='';v.style.opacity='';setTimeout(()=>{v.style.transition='';},220);};
  const end=()=>{if(!g)return;const k=g;g=null;if(!k.on)return;const v=k.v;
    const dx=k.dx||0,vel=Math.abs(dx)/Math.max(1,performance.now()-k.t),o=order(),i=o.indexOf(S.view),j=i+(dx<0?1:-1);
    if(!(Math.abs(dx)>80||(Math.abs(dx)>45&&vel>.45))||i<0||j<0||j>=o.length)return back(v);
    /* la transizione fotografa la sezione ancora spostata dal dito e la fa uscire da lì; poi tolgo lo spostamento (ormai è nascosta) */
    location.hash='#'+o[j];setTimeout(()=>{if(v){v.style.transform='';v.style.opacity='';}},60);};
  addEventListener('touchend',end,{passive:true});addEventListener('touchcancel',()=>{if(g&&g.v){g.v.style.transform='';g.v.style.opacity='';}g=null;},{passive:true});}
/* telefono: la barra in alto si nasconde mentre scorri in giù e torna appena scorri un po' in su (più spazio per i contenuti) */
const TOPH={skip:0};
{let y0=scrollY,acc=0,tk=0;const mq=matchMedia('(max-width:699px)');
  addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;const y=scrollY,d=y-y0;y0=y;
    if(!mq.matches||y<80||!OV.hidden||performance.now()<TOPH.skip){if(y<80||!mq.matches)document.body.classList.remove('top-hide');acc=0;return;}
    acc=(d*acc>0?acc:0)+d;
    if(acc>28)document.body.classList.add('top-hide');else if(acc<-14)document.body.classList.remove('top-hide');});},{passive:true});}
document.addEventListener('click',e=>{const a=e.target.closest('[data-nav]');if(!a||a.dataset.nav!==S.view||e.ctrlKey||e.metaKey)return;e.preventDefault();
  if(scrollY>8){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
  if(S.view==='musica'&&MU.sel){MU.sel=null;MU.limit=200;renderMusic();}});
/* le sezioni nascoste non si ridisegnano a ogni modifica: si segnano «da rifare» e si aggiornano quando le apri (meno lavoro = niente scatti) */
const LAZY={};
{const wrap=(v,f)=>{LAZY[v]={f,dirty:false};return function(){if(S.view&&S.view!==v){LAZY[v].dirty=true;return;}LAZY[v].dirty=false;LAZY[v].at=Date.now();return f.apply(this,arguments);};};
  renderTickets=wrap('ticket',renderTickets);renderOggi=wrap('oggi',renderOggi);renderNotes=wrap('note',renderNotes);renderDiary=wrap('diary',renderDiary);}
/* scorciatoie da tastiera (computer) */
document.addEventListener('keydown',e=>{if(!OV.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;if(!S.ready)return;
  const k=e.key;const go=h=>{e.preventDefault();location.hash=h;};
  if(k==='1')go('#oggi');else if(k==='2')go('#ticket');else if(k==='3')go('#diary');else if(k==='4')go('#note');else if(k==='5')go('#musica');else if(k==='6')go('#calendario');
  else if(k==='n'||k==='N'){e.preventDefault();ticketModal(null);}else if(k==='/'){e.preventDefault();findModal();}
  else if(k==='a'||k==='A'){e.preventDefault();$('#add-btn').click();}
  else if(k===' '&&MU.qi>=0&&AU.src){e.preventDefault();mToggle();}else if(k==='ArrowRight'&&e.shiftKey&&MU.qi>=0){mNext();}else if(k==='ArrowLeft'&&e.shiftKey&&MU.qi>=0){mPrev();}
  else if(k==='?'){e.preventDefault();openModal(`<div class="mh"><h2>Scorciatoie</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div class="kbs">${[['1 … 6','Oggi, Ticket, Diary, Note, Musica, Calendario'],['N','Nuovo ticket'],['A','Aggiungi (menu +)'],['/ oppure Ctrl K','Cerca in tutto Capri'],['Spazio','Play / pausa'],['Shift ← →','Brano precedente / successivo'],['Ctrl Invio','Salva la finestra aperta'],['Esc','Chiudi la finestra'],['?','Questo elenco']].map(([a,b])=>`<div><kbd>${a}</kbd><span>${b}</span></div>`).join('')}</div>`);}});
/* trascina in giù per aggiornare (telefono) */
(function(){let y0=null,dy=0,el=null;const can=()=>(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)&&OV.hidden&&scrollY<=0&&$('#mpf').hidden&&!document.body.classList.contains('lock');
  addEventListener('touchstart',e=>{if(!can()||e.touches.length>1||e.target.closest('.mpf-in,input,textarea,.mu-list .mr.sw,.swr'))return;y0=e.touches[0].clientY;dy=0;},{passive:true});
  addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy<=0||scrollY>0){if(el)el.style.transform='translate(-50%,-60px)';return;}
    if(!el){el=document.createElement('div');el.id='ptr';el.innerHTML='<svg><use href="#i-refresh"/></svg>';document.body.append(el);}
    const p=Math.min(1,dy/110);el.style.transform=`translate(-50%,${-60+Math.min(dy*.55,80)}px) rotate(${dy*2.2}deg)`;el.style.opacity=String(p);el.classList.toggle('ok',dy>110);},{passive:true});
  addEventListener('touchend',async()=>{if(y0==null)return;const ok=dy>110&&scrollY<=0;y0=null;const e2=el;el=null;if(!e2)return;
    if(!ok){e2.style.transition='transform .25s,opacity .25s';e2.style.transform='translate(-50%,-60px)';e2.style.opacity='0';setTimeout(()=>e2.remove(),260);return;}
    e2.classList.add('spin');e2.style.transform='translate(-50%,24px)';if(navigator.vibrate)navigator.vibrate(12);
    try{if(!pendN)await loadAll();if(S.view==='musica')await muLoadLib(true);if(S.view==='oggi'&&typeof meteoLoad==='function')meteoLoad(true);}catch(err){toast('Aggiornamento non riuscito: '+errMsg(err),'err');}
    setTimeout(()=>{e2.style.transition='transform .3s,opacity .3s';e2.style.transform='translate(-50%,-60px)';e2.style.opacity='0';setTimeout(()=>e2.remove(),320);},350);});
})();
/* trascina in giù l'intestazione di una finestra (telefono) per chiuderla */
(function(){let st=null;
  OV.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!matchMedia('(max-width:700px)').matches)return;const h=e.target.closest('.dlg>.mh');if(!h||e.target.closest('button,input,a'))return;st={y:e.clientY,id:e.pointerId,dy:0};try{h.setPointerCapture(e.pointerId);}catch(_){}});
  OV.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;st.dy=Math.max(0,e.clientY-st.y);DLG.style.transform=`translateY(${st.dy}px)`;DLG.style.transition='none';});
  const end=e=>{if(!st||e.pointerId!==st.id)return;const dy=st.dy;st=null;DLG.style.transition='';DLG.style.transform='';if(dy>110)closeModal();};
  OV.addEventListener('pointerup',end);OV.addEventListener('pointercancel',end);})();
/* iPhone: se il comando vocale riporta in primo piano l'app già aperta, ricontrolla l'indirizzo */
const recheckCasuale=()=>{if(/casuale/.test(location.hash+location.search))route();};
addEventListener('pageshow',recheckCasuale);document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheckCasuale();});
route();

const finRefresh=()=>{if(S.view==='finanze'&&S.fsub!=='fogli')renderFin();};
SUBS.tickets=docs=>{S.tickets=docs.map(d=>({...clone(d.data),id:d.id}));S.loaded.t=1;renderTickets();renderOggi();if(BC.el)bachecaDraw();};
SUBS.wishlist=docs=>{S.wish=docs.map(d=>({...clone(d.data),id:d.id}));S.loaded.w=1;renderWish();renderOggi();};
SUBS.sheets=onSheets;
SUBS.config=docs=>{const m=docs.find(d=>d.id==='main');S.cfg=m?clone(m.data):null;renderTickets();renderWish();renderOggi();finRefresh();};
SUBS.spese=docs=>{S.spese=docs.map(d=>({...clone(d.data),id:d.id}));renderOggi();finRefresh();};
SUBS.abbonamenti=docs=>{S.abb=docs.map(d=>({...clone(d.data),id:d.id}));renderOggi();finRefresh();};
SUBS.push=()=>{renderOggi();};
SUBS.diary=docs=>{S.diary=docs.map(d=>({...clone(d.data),id:d.id}));renderDiary();renderOggi();};
SUBS.habits=docs=>{S.habits=docs.map(d=>({...clone(d.data),id:d.id}));renderOggi();};
SUBS.calfeed=()=>{if(S.view==='calendario')renderCal();};SUBS.calstate=SUBS.calfeed;
SUBS.note=docs=>{S.notes=docs.map(d=>({...clone(d.data),id:d.id}));renderNotes();renderOggi();};

const gate=$('#gate');
function gateShow(mode,msg){gate.hidden=false;$('#g-login').hidden=mode!=='login';$('#g-mfa').hidden=mode!=='mfa';if(mode==='mfa')setTimeout(()=>$('#g-code').focus(),50);$('#g-setup').hidden=mode!=='setup';$('#g-msg').textContent=msg||'';$('#g-msg').hidden=!msg;}
function getCfg(){
  const c=window.CAPRI_CONFIG||{};
  if(c.local||(c.url&&c.key))return c;
  try{const j=JSON.parse(localStorage.getItem('capri-config')||'null');if(j&&j.url&&j.key)return j;}catch(e){}
  return null;
}
$('#g-setup').addEventListener('submit',e=>{e.preventDefault();const url=$('#g-url').value.trim().replace(/\/+$/,''),key=$('#g-key').value.trim();
  if(!/^https:\/\/[\w.-]+\.supabase\.(co|in)$/.test(url)){$('#g-err2').textContent='L’URL deve essere tipo https://xxxx.supabase.co';return;}
  try{localStorage.setItem('capri-config',JSON.stringify({url,key}));}catch(err){}location.reload();});
$('#g-login').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('#g-go');b.disabled=true;b.textContent='Accesso…';$('#g-err').textContent='';
  const{data,error}=await SB.auth.signInWithPassword({email:$('#g-email').value.trim(),password:$('#g-pass').value});
  b.disabled=false;b.textContent='Entra';
  if(error){$('#g-err').textContent=/invalid/i.test(error.message)?'Email o password non corrette.':'Accesso non riuscito: '+error.message;return;}
  await authStorage.setItem('capri-login-at',String(Date.now()));
  proceed(data.session);
});
/* Verifica in due passaggi (TOTP): se l'account ha un'app di autenticazione collegata, serve anche il codice */
async function mfaState(){try{const{data,error}=await SB.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;return data||{};}catch(e){return{};}}
async function proceed(session){const a=await mfaState();if(a.nextLevel==='aal2'&&a.currentLevel!=='aal2'){gateShow('mfa','');return;}start(session);}
async function totpFactor(){const{data,error}=await SB.auth.mfa.listFactors();if(error)throw error;return((data&&data.totp)||[]).find(f=>f.status==='verified')||null;}
$('#g-mfa').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('#g-go3');b.disabled=true;b.textContent='Verifico…';$('#g-err3').textContent='';
  try{const f=await totpFactor();if(!f)throw new Error('nessuna app collegata');
    const{error}=await SB.auth.mfa.challengeAndVerify({factorId:f.id,code:$('#g-code').value.replace(/\s/g,'')});if(error)throw error;
    const{data}=await SB.auth.getSession();$('#g-code').value='';start(data.session);}
  catch(err){$('#g-err3').textContent=/invalid|expired|code/i.test(errMsg(err))?'Codice non valido o scaduto: riprova con quello nuovo.':'Verifica non riuscita: '+errMsg(err);}
  b.disabled=false;b.textContent='Verifica';
});
/* Face ID / impronta: passkey di Supabase (le chiavi restano nel portachiavi del telefono) */
const pkSupported=()=>!LOCAL&&!!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.get);
const pkHere=()=>{try{return localStorage.getItem('capri-passkey')==='1';}catch(e){return false;}};
const pkName=()=>isIOS?(/ipad/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&!/iphone/i.test(navigator.userAgent)?'iPad':'iPhone'):/mac/i.test(navigator.platform||'')?'Mac':/android/i.test(navigator.userAgent)?'Android':/win/i.test(navigator.platform||'')?'PC Windows':'Browser';
const pkErr=e=>{const m=errMsg(e);return/NotAllowed|abort|cancel/i.test((e&&e.name)||'')||/NotAllowed|aborted|cancel/i.test(m)?'':/disabled|not enabled|passkey.*(off|not)|404|not found/i.test(m)?'L\'accesso con Face ID non è ancora attivo su Supabase (Authentication → Passkeys).':m;};
if(pkSupported()){const b=$('#g-pk');b.hidden=false;if(pkHere()){b.classList.add('lead','pri');b.classList.remove('ghost');$('#g-go').classList.replace('pri','ghost');}
  b.onclick=async()=>{b.disabled=true;$('#g-err').textContent='';
    try{const{data,error}=await SB.auth.signInWithPasskey();if(error)throw error;const ses=(data&&data.session)||(await SB.auth.getSession()).data.session;if(!ses)throw new Error('accesso non riuscito');
      try{localStorage.setItem('capri-passkey','1');}catch(e){}await authStorage.setItem('capri-login-at',String(Date.now()));proceed(ses);}
    catch(e){const m=pkErr(e);if(m)$('#g-err').textContent=m;}b.disabled=false;};}
$('#g-mfa-out').onclick=async()=>{try{await SB.auth.signOut();}catch(e){}await authStorage.removeItem('capri-login-at');location.reload();};
async function start(session){
  UID=session.user.id;EMAIL=session.user.email||'';gate.hidden=true;setSync('Caricamento…','warn');
  try{await loadAll();syncState();}
  catch(e){setSync('Archivio non raggiungibile','err');showErr(e);S.loaded={t:1,w:1,s:1};S.ready=true;renderTickets();renderWish();renderOggi();renderNotes();renderDiary();if(S.view==='finanze')renderFin();return;}
  $('#errbar').hidden=true;
  S.loaded={t:1,w:1,s:1};S.ready=true;renderOggi();renderNotes();renderDiary();if(S.view==='finanze')renderFin();if(LB.err){LB.err='';LB.list=null;}if(S.view==='libri')renderLibri();if(location.hash==='#sotto')duoOpen();if(BC.el)bachecaDraw();setTimeout(trashPurge,5000);if(S.view==='capri')mcEnter();
  addWeekly().catch(()=>{});
  mUI();if(S.view==='musica'){muLoadLib();renderMusic();}else if(muHost())muLoadLib();
  if(!LOCAL){const h=lastBeat();if(!h||Date.now()-h.at>6*3600e3)beat().catch(()=>{});}
  movedBanner();
  try{SB.channel('docs-'+UID).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'user_id=eq.'+UID},onRealtime).subscribe();}catch(e){}
  let lastLoad=Date.now();
  // versione nuova sul tablet: quando torni sulla pagina, se non suona musica e non c'è una finestra aperta, ricarico da solo
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.newVer&&(NATIVE?!RD.el:AU.paused&&!document.querySelector('.ov:not([hidden]),.uia')))location.reload();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastLoad>20000&&!pendN&&!dirty.size&&!S.ed){lastLoad=Date.now();loadAll().catch(()=>{});}});
  setTimeout(()=>{if(!autoRan){autoRan=true;autoPrices(false);}},1200);
}
/* ---------- stato del tablet e copia cifrata (solo Capri Server) ---------- */
const fmtB=b=>b==null?'—':b>=1073741824?(b/1073741824).toFixed(1).replace('.',',')+' GB':b>=1048576?Math.round(b/1048576)+' MB':Math.max(1,Math.round(b/1024))+' KB';
async function tabletModal(){
  openModal(`<div class="mh"><h2>Stato del tablet</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div id="tb-st"><p class="mini">Chiedo al tablet…</p></div><div class="mf"><span class="sp"></span><button class="btn pri" data-close type="button">Chiudi</button></div>`);
  try{const j=await (await fetch('api/stato/tablet',{cache:'no-store'})).json();const el=$('#tb-st');if(!el)return;
    const b=j.batteria,d=j.disco,row=(k,v,c)=>`<div class="tb-r"><span>${k}</span><b${c?` style="color:${c}"`:''}>${v}</b></div>`;
    const upd=Math.floor((j.ora-j.acceso)/60000),up=upd<60?upd+' min':upd<2880?Math.floor(upd/60)+' ore':Math.floor(upd/1440)+' giorni';
    el.innerHTML=`<div class="tb">${row('Batteria',b?`${b.pct}%${b.carica?' · in carica':''}`:'— <span class="mini">(installa l\'app Termux:API per vederla)</span>',b&&b.pct<20&&!b.carica?'#ff2e93':'')}
      ${row('Spazio libero',d?`${fmtB(d.libero)} su ${fmtB(d.totale)}`:'—',d&&d.libero<2*1073741824?'#ff2e93':'')}
      ${row('Acceso da',up)}${row('Musica',j.musica.ok?`✓ ${j.musica.brani.toLocaleString('it-IT')} brani`:'✗ non risponde',j.musica.ok?'#3dff9a':'#ff2e93')}
      ${row('Dati',`${j.dati.elementi.toLocaleString('it-IT')} elementi · ${fmtB(j.dati.peso)} + allegati ${fmtB(j.dati.allegati)}`)}
      ${row('Ultima copia',j.backup.ultimo?j.backup.ultimo.split('-').reverse().join('/'):'mai','')}
      ${row('Scarica musica',j.yt&&j.ffmpeg?'✓ pronto':'✗ manca '+(!j.yt?'yt-dlp':'ffmpeg'),j.yt&&j.ffmpeg?'':'#ff2e93')}
      ${row('Versione',`server ${esc(j.server)}${j.build?' · aggiornato il '+esc(j.build):''}`)}
      ${j.guardiano?row('Capri Guardiano',j.guardiano.visto&&j.ora-j.guardiano.visto<5*60e3?'✓ veglia sul server':'✗ non installato o fermo',j.guardiano.visto&&j.ora-j.guardiano.visto<5*60e3?'#3dff9a':'#ffb547'):''}
      ${j.aggiornamento?row('Aggiornamento automatico',`${j.aggiornamento.on?'✓ acceso':'spento'}${j.aggiornamento.inCorso?' · in corso…':j.aggiornamento.nuova?` · nuova versione ${esc(j.aggiornamento.nuova)}${j.aggiornamento.attesa?' (aspetto: '+esc(j.aggiornamento.attesa)+')':''}`:''}`,j.aggiornamento.on?'#3dff9a':''):''}
      ${j.aggiornamento&&j.aggiornamento.ultimo?row('Ultimo aggiornamento',`${new Date(j.aggiornamento.ultimo.at).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · ${esc(j.aggiornamento.ultimo.msg)}`,j.aggiornamento.ultimo.ok?'':'#ff2e93'):''}
      ${j.ovunque!=null?row('Indirizzo unico',j.ovunque?'✓ acceso (casa e fuori)':'spento (fuori casa solo con Tailscale)'):''}</div>
      ${(j.spegnimenti||[]).length?`<h4 style="margin:16px 0 6px">Spento di recente</h4><div class="tb">${j.spegnimenti.slice(0,6).map(d=>row(new Date(d.da).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),`${d.min<120?d.min+' min':Math.round(d.min/60)+' ore'} · ${esc(d.causa)}`)).join('')}</div>`:''}
      ${(j.guardiano&&j.guardiano.eventi||[]).length?`<h4 style="margin:16px 0 6px">Interventi del Guardiano</h4><div class="tb">${j.guardiano.eventi.slice(0,5).map(e=>row(new Date(e.at).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),esc(e.t))).join('')}</div>`:''}
      ${j.aggiornamento?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn ghost" id="tb-upon" type="button">${j.aggiornamento.on?'Spegni':'Accendi'} l'aggiornamento automatico</button><button class="btn ghost" id="tb-upnow" type="button">Cerca aggiornamenti ora</button></div>
      <p class="mini" style="margin-top:6px">Ogni ora (dalle 8 alle 23) il tablet controlla se c'è una versione nuova e si aggiorna da solo quando non ascolti musica. Se la versione nuova non parte, rimette quella di prima.</p>`:''}
      <p class="mini" style="margin-top:12px">Se qualcosa si ferma, il tablet lo riavvia da solo entro due minuti. In Termux: <code>capri diagnosi</code>.</p>`;
    const uo=$('#tb-upon');if(uo)uo.onclick=async()=>{try{await dlApi('POST','api/aggiornamento',{on:!j.aggiornamento.on});closeModal();tabletModal();}catch(e){toast(errMsg(e),'err');}};
    const un=$('#tb-upnow');if(un)un.onclick=async()=>{un.disabled=true;un.textContent='Controllo…';try{const r=await dlApi('POST','api/aggiornamento',{ora:true});
      toast(r.inCorso?'Aggiornamento partito: Capri si riavvia tra poco':r.nuova?'Nuova versione trovata':'Hai già l\'ultima versione','ok');closeModal();}catch(e){toast(errMsg(e),'err');un.disabled=false;}};}
  catch(e){const el=$('#tb-st');if(el)el.innerHTML=`<p>Il tablet non risponde: ${esc(errMsg(e))}</p>`;}
}
function bkDownloadModal(){
  openModal(`<div class="mh"><h2>Copia cifrata</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 12px">Scarica su questo dispositivo una copia di <b>tutto</b> (dati, allegati, copertine), chiusa con una password che scegli adesso. Tienila sul PC o su una chiavetta: se il tablet si rompe la rimetti con <code>capri ripristina &lt;file&gt;</code>. Senza la password nessuno può aprirla, nemmeno tu: non dimenticarla.</p>
  <form class="form" id="bkf"><label class="f full"><span>Password della copia (almeno 8 caratteri)</span><input type="password" name="p" minlength="8" required autocomplete="new-password"></label>
  <label class="f full"><span>Ripetila</span><input type="password" name="p2" minlength="8" required autocomplete="new-password"></label></form>
  <p class="gerr" id="bk-err"></p>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="bk-go" type="button">${ico('down')}Scarica</button></div>`);
  $('#bk-go').onclick=async()=>{const f=$('#bkf'),p=f.p.value,e=$('#bk-err');if(p.length<8){e.textContent='Almeno 8 caratteri.';return;}if(p!==f.p2.value){e.textContent='Le due password non coincidono.';return;}
    const b=$('#bk-go');b.disabled=true;b.textContent='Preparo la copia…';
    try{const r=await fetch('api/backup/scarica',{method:'POST',headers:{'X-Capri':'1','Content-Type':'application/json'},body:JSON.stringify({password:p})});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).message||'errore '+r.status);
      const bl=await r.blob(),u=URL.createObjectURL(bl),a=document.createElement('a');a.href=u;a.download=`capri-${new Date().toISOString().slice(0,10)}.capri`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},4000);
      closeModal();toast(`Copia scaricata (${fmtB(bl.size)})`,'ok');}
    catch(x){e.textContent=errMsg(x);b.disabled=false;b.innerHTML=ico('down')+'Scarica';}};
}
/* Dopo il trasloco sul tablet il vecchio sito avvisa dove si trova Capri adesso */
function movedBanner(){const m=!LOCAL&&(S.cfg||{}).migratedLocal;if(!m||$('#moved'))return;
  const d=document.createElement('div');d.id='moved';d.className='note-box';
  d.style.cssText='position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(560px,calc(100vw - 24px));border-color:#3dff9a;box-shadow:0 0 24px rgba(61,255,154,.25)';
  d.innerHTML=`<b>Capri ora vive sul tuo tablet</b><br><span class="mini">Questa è la vecchia copia nel cloud e non si aggiorna più. ${m.url?`Apri <a href="${esc(m.url)}">${esc(m.url.replace(/^https:\/\//,''))}</a> (con Tailscale acceso).`:'Apri il nuovo indirizzo con Tailscale acceso.'}</span>`;
  document.body.appendChild(d);}
function showErr(e){
  const code=(e&&e.code)||'',msg=errMsg(e);let hint='';
  if(code==='42P01'||code==='PGRST205'||/does not exist|schema cache/i.test(msg))hint='La tabella dei dati non esiste: esegui il file setup.sql nel SQL Editor di Supabase.';
  else if(code==='42501'||/permission denied/i.test(msg))hint='Mancano i permessi sulla tabella: esegui di nuovo il file setup.sql aggiornato nel SQL Editor di Supabase.';
  else if(/fetch|network|load failed/i.test(msg))hint='Connessione assente, oppure il progetto Supabase è in pausa: riattivalo dalla sua dashboard.';
  else hint='Controlla che il progetto Supabase sia attivo e che setup.sql sia stato eseguito.';
  const b=$('#errbar');b.hidden=false;b.querySelector('.t').innerHTML=`<b>Non riesco a leggere i tuoi dati.</b> ${esc(hint)}<br><span class="mut small">Dettaglio tecnico: ${esc(msg)}${code?' ('+esc(code)+')':''}</span>`;
}
$('#errbar-retry').onclick=async()=>{const b=$('#errbar-retry');b.disabled=true;b.textContent='Riprovo…';try{await loadAll();$('#errbar').hidden=true;syncState();toast('Dati caricati','ok');}catch(e){showErr(e);}b.disabled=false;b.textContent='Riprova';};
$('#sync').addEventListener('click',()=>{const s=$('#sync');if(s.classList.contains('err')&&$('#errbar').hidden===false){$('#errbar').scrollIntoView({block:'center'});}else toast(s.title||'');});
const IDB={p:null,open(){return this.p=this.p||new Promise(res=>{try{const r=indexedDB.open('capri',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}});},
  async run(mode,fn){const db=await this.open();if(!db)return null;return new Promise(res=>{try{const tx=db.transaction('kv',mode);const q=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(q&&q.result!==undefined?q.result:null);tx.onerror=()=>res(null);}catch(e){res(null);}});},
  get(k){return this.run('readonly',s=>s.get(k));},set(k,v){return this.run('readwrite',s=>s.put(v,k));},del(k){return this.run('readwrite',s=>s.delete(k));}};
const authStorage={
  async getItem(k){let v=null;try{v=localStorage.getItem(k);}catch(e){}if(v==null){v=await IDB.get(k);if(v!=null)try{localStorage.setItem(k,v);}catch(e){}}return v;},
  async setItem(k,v){try{localStorage.setItem(k,v);}catch(e){}await IDB.set(k,v);},
  async removeItem(k){try{localStorage.removeItem(k);}catch(e){}await IDB.del(k);}
};
const LOGIN_TTL=48*3600e3;
async function loginAt(){const v=await authStorage.getItem('capri-login-at');return v?+v:0;}
/* carica uno script solo quando serve (Supabase solo per la versione su GitHub Pages, Readability solo per «Da leggere») */
const JSL={};function loadJs(src){return JSL[src]||(JSL[src]=new Promise((ok,ko)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{delete JSL[src];ko(new Error('script non caricato'));};document.head.append(e);}));}
async function boot(){
  const C=getCfg();
  if(!C){gateShow('setup','');return;}
  if(LOCAL)SB=window.CapriLocal.createClient();
  else{if(!window.supabase)await loadJs('vendor/supabase.js').catch(()=>{});
    if(!window.supabase||!window.supabase.createClient){gateShow('',"Non riesco a caricare i componenti di Capri: controlla la connessione e ricarica la pagina.");return;}
  SB=window.supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'capri-auth',storage:authStorage,experimental:{passkey:true}}});}
  let session=null;
  for(let i=0;i<3&&!session;i++){try{const{data,error}=await SB.auth.getSession();session=data&&data.session;if(!session&&!error)break;}catch(e){}if(!session)await sleep(1200);}
  if(session){
    const at=await loginAt();
    if(at&&Date.now()-at>LOGIN_TTL){try{await SB.auth.signOut();}catch(e){}gateShow('login','Sono passate 48 ore dall’ultimo accesso: entra di nuovo.');return;}
    if(!at)await authStorage.setItem('capri-login-at',String(Date.now()));
    proceed(session);
  }else gateShow('login','');
}
boot();
}

