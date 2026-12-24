{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o??null));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ico=(n,cls='')=>`<svg${cls?` class="${cls}"`:''}><use href="#i-${n}"/></svg>`;
/* timbri a inchiostro (grafica 18 dic): cornice a matita i-timbro, testo in HTML; storto di qualche grado, sempre uguale per lo stesso testo */
const TBF=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short'}),TBD=new Intl.DateTimeFormat('it-IT',{day:'2-digit',month:'2-digit',year:'2-digit'});
function timbro(t,d,k){let h=7;for(const c of String(t)+d+(k||''))h=(h*31+c.charCodeAt(0))%9973;return`<span class="timbro${k?' tb-'+k:''}" aria-hidden="true" style="--sr:${h%15-9}deg"><svg preserveAspectRatio="none" viewBox="0 0 48 24"><use href="#i-timbro"/></svg><b>${t}</b>${d?`<small>${d}</small>`:''}</span>`;}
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
  dcats:[{n:'Tecnico',c:'#4d8dff'},{n:'Strumenti e software',c:'#22d3ee'},{n:'Processi',c:'var(--og)'},{n:'Persone e clienti',c:'#ff4fd8'},{n:'Errori da evitare',c:'#ff2d55'},{n:'Idee',c:'var(--cpg)'}],
  scats:[{n:'Spesa',c:'#1fe08f'},{n:'Casa e bollette',c:'#4d8dff'},{n:'Trasporti',c:'#ffd60a'},{n:'Ristoranti e bar',c:'#ff8a1f'},{n:'Svago',c:'#ff4fd8'},{n:'Magic',c:'#ff2d55'},{n:'Abbonamenti',c:'#22d3ee'},{n:'Salute',c:'#ff6b6b'},{n:'Abbigliamento',c:'#a78bfa'},{n:'Altro',c:'#9a9aa3'}]
};
/* ---------- tema: automatico (segue il telefono), chiaro (pagina di carta), scuro (notte) ---------- */
const TEMA_L={auto:'automatico',l:'chiaro (carta)',d:'scuro (notte)'};
function temaGet(){try{const t=localStorage.getItem('capri-tema');return t==='l'||t==='d'?t:'auto';}catch(e){return 'auto';}}
/* 24 dic, stile: Evangelion (eva), Tastierina (tas), Ufficio (uff) o Quaderno (qua, quello di prima). Scelto in Impostazioni, vale per dispositivo.
   html[data-sk] accende src/temi/<stile>.css; i tre nuovi sono sempre scuri (nero puro) e stanno sopra le regole di data-th=d.
   «Al lavoro» = html.lav (in Oggi solo i ticket di categoria Lavoro, niente decorazioni); personaggio nascosto = html.nop */
const SK_ALL=['eva','tas','uff','qua'];
function skGet(){try{const s=localStorage.getItem('capri-stile');return SK_ALL.includes(s)?s:'eva';}catch(e){return 'eva';}}
const skNew=()=>skGet()!=='qua',lavOn=()=>document.documentElement.classList.contains('lav'),nopOn=()=>document.documentElement.classList.contains('nop');
function temaApply(){const sk=skGet(),t=sk==='qua'?temaGet():'d',h=document.documentElement;if(sk==='qua')delete h.dataset.sk;else h.dataset.sk=sk;if(t==='auto')delete h.dataset.th;else h.dataset.th=t;
  const dark=t==='d'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  if(h.classList.contains('mpf-on'))return; /* lettore grande aperto: comanda lui (mNight) */
  document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.content=sk!=='qua'?'#000000':dark?'#151514':'#ebe7de';});}
function temaSet(t){try{if(t==='auto')localStorage.removeItem('capri-tema');else localStorage.setItem('capri-tema',t);}catch(e){}temaApply();}
/* cambia stile, «Al lavoro» o personaggio: si ridisegna tutto, senza ricaricare (la musica continua) */
function aspettoSet(k,v){const h=document.documentElement;try{if(k==='stile')localStorage.setItem('capri-stile',v);else if(v)localStorage.setItem(k==='lav'?'capri-lavoro':'capri-nop','1');else localStorage.removeItem(k==='lav'?'capri-lavoro':'capri-nop');}catch(e){}
  if(k!=='stile')h.classList.toggle(k,!!v);temaApply();for(const x in LAZY)if(LAZY[x]&&LAZY[x].f)LAZY[x].dirty=true;OS.k='';skySet(true);S.qDirty=true;route();}
temaApply();try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',temaApply);}catch(e){}
/* colori vivi (categorie, generi, note): mescolati al grigio del tema, così stanno bene su carta e di notte */
/* 16 dic: piccole preferenze del dispositivo (ultime scelte nei moduli); mai errori se localStorage è bloccato */
const lsGet=k=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}},lsSet=(k,v)=>{try{localStorage.setItem(k,String(v));}catch(e){}};
/* nei tre stili nuovi i colori dei dati diventano quelli della palette (lime o viola, sempre lo stesso per lo stesso colore) */
function cc(c){c=String(c||'');if(c&&skNew()&&!c.startsWith('var(')&&!c.startsWith('color-mix')){let n=0;for(const x of c)n=(n*31+x.charCodeAt(0))%997;return n%2?'var(--k-lime)':'var(--k-viola)';}return !c||c.startsWith('var(')||c.startsWith('color-mix')?c:`color-mix(in oklab,${c} 58%,var(--gry))`;}
const URG=[null,{n:'Bassa',c:'var(--pr1)',o:'var(--pro1)'},{n:'Media',c:'var(--pr2)',o:'var(--pro2)'},{n:'Alta',c:'var(--pr3)',o:'var(--pro3)'},{n:'Critica',c:'var(--pr4)',o:'var(--pro4)'}];
const STAT={aperto:'Aperto',corso:'In corso',attesa:'In attesa',fatto:'Completato'};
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
  const bad=kind==='err';if(bad){if(!NETBAD)NETBAD=Date.now();netBar(true,txt);}else if(!bad&&NETBAD&&kind!=='busy'){const was=Date.now()-NETBAD;NETBAD=0;netBar(false);if(was>3000||OFFL.had)toast(OFFL.had?'Sincronizzato':'Di nuovo collegato','ok');OFFL.had=0;}}
function netBar(on,txt){let b=document.getElementById('netbar');document.documentElement.classList.toggle('net-off',!!on);if(!on){if(b){b.classList.add('out');setTimeout(()=>b.remove(),300);}return;}
  if(!b){b=document.createElement('div');b.id='netbar';b.setAttribute('role','status');document.body.append(b);}b.className='';b.innerHTML=`<span class="nb-dot"></span>${esc(txt||'Senza collegamento')}<span class="mut"> · riprovo da solo</span>`;b.onclick=()=>{if(S.ready)pendModal();};}
addEventListener('offline',()=>netBar(true,navigator.onLine?'Collegamento perso':'Sei offline'));addEventListener('online',()=>{if(!NETBAD)netBar(false);});
const OV=$('#ov'),DLG=$('#dlg');let onClose=null;
function openModal(html,{wide=false,close=null,full=false}={}){const pv=PANE.want&&OV.hidden&&paneOk(PANE.want)?PANE.want:'';if(PANE.on)paneClose();if(pv)return paneOpen(pv,html,{wide,close});hintsAway();try{if(!(history.state&&history.state.cm))history.pushState({cm:1},'');}catch(e){}DLG.innerHTML=html;DLG.className='dlg'+(wide?' wide':'')+(full?' full':'');OV.classList.toggle('ov-full',!!full);OV.hidden=false;OV.scrollTop=0;document.body.classList.add('lock');onClose=close;S.redraw=null;const f=DLG.querySelector('[autofocus]');if(f&&matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus(),30);}
function uiAsk(msg,{input=null,ok='OK',cancel='Annulla',danger=false,max=120}={}){return new Promise(res=>{
  const w=document.createElement('div');w.className='uia';w.innerHTML=`<div class="uia-b" role="dialog" aria-modal="true"><p>${esc(msg).replace(/\n/g,'<br>')}</p>${input!==null?`<input class="uia-i" value="${esc(input)}" maxlength="${+max||120}">`:''}<div class="uia-f"><button class="btn ghost" data-r="0" type="button">${esc(cancel)}</button><button class="btn ${danger?'danger':'pri'}" data-r="1" type="button">${esc(ok)}</button></div></div>`;
  document.body.append(w);const i=w.querySelector('.uia-i');setTimeout(()=>{if(i){i.focus();i.select();}else w.querySelector('[data-r="1"]').focus();},40);
  const done=v=>{w.classList.add('out');setTimeout(()=>w.remove(),220);document.removeEventListener('keydown',kd,true);res(v);};
  const kd=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();done(input!==null?null:false);}else if(e.key==='Enter'){e.stopPropagation();e.preventDefault();done(input!==null?i.value:true);}};document.addEventListener('keydown',kd,true);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)done(b.dataset.r==='1'?(input!==null?i.value:true):(input!==null?null:false));else if(e.target===w)done(input!==null?null:false);});});}
const uiConfirm=(msg,o={})=>uiAsk(msg,{ok:/elimin|togli|esci|disattiv/i.test(msg)?'Conferma':'OK',danger:/elimin|togli|esci|disattiv/i.test(msg),...o});
const uiPrompt=(msg,val='',o={})=>uiAsk(msg,{input:val||'',ok:'Salva',...o});
function closeModal(){if(PANE.on){paneClose();return;}if(OV.hidden)return;const c=onClose;onClose=null;try{if(c)c();}catch(e){console.error(e);}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){try{const g=OV.cloneNode(true);g.removeAttribute('id');g.querySelectorAll('[id],[autofocus],[name]').forEach(x=>{x.removeAttribute('id');x.removeAttribute('autofocus');x.removeAttribute('name');});g.querySelectorAll('audio,video').forEach(x=>x.remove());g.classList.add('ov-ghost');g.setAttribute('aria-hidden','true');document.body.append(g);setTimeout(()=>g.remove(),300);}catch(e){}}
  OV.hidden=true;DLG.innerHTML='';document.body.classList.remove('lock');S.redraw=null;
  setTimeout(()=>{if(OV.hidden&&history.state&&history.state.cm){CMBACK=true;history.back();}},0);}
let CMBACK=false;addEventListener('popstate',()=>{if(CMBACK){CMBACK=false;return;}if(!OV.hidden)closeModal();});
DLG.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeModal();});
/* 18 dic: ELENCO + DETTAGLIO. Da 1100 px (PC, tablet orizzontale) Ticket e Quaderni aprono la scheda nel pannello a destra, nella pagina:
   stessi moduli (ticketModal, noteModal, diaryModal, fotoModal), stesso #dlg spostato nel pannello, stesso onClose (salvataggio automatico invariato).
   Aprire un'altra scheda o un'altra finestra chiude prima quella nel pannello con il suo onClose, come closeModal. Sotto 1100 px tutto resta in finestra. */
const PANE={on:false,want:'',v:'',id:''},paneMQ=matchMedia('(min-width:1360px)');
function paneOk(v){return paneMQ.matches&&S.view===v&&!(v==='ticket'&&S.tf&&S.tf.view==='col');}
function paneEmpty(v){return `<div class="spl-e"><svg viewBox="0 0 24 24"><use href="#i-${v==='ticket'?'ticket':'book'}"/></svg><p>${v==='ticket'?'Scegli un ticket dall’elenco':'Scegli una nota o una pagina'}</p><small>Frecce ↑ ↓ per passare al successivo</small></div>`;}
function paneOpen(v,html,{wide=false,close=null}={}){const p=$('#pane-'+v);if(!p)return;hintsAway();p.textContent='';p.append(DLG);DLG.innerHTML=html;DLG.className='dlg in-pane'+(wide?' wide':'');DLG.style.cssText='';DLG.setAttribute('aria-modal','false');
  {try{document.documentElement.classList.toggle('pane-fs',localStorage.getItem('capri-panefs')==='1');}catch(e){}const mh=DLG.querySelector('.mh'),x=mh&&mh.querySelector('.x:not(.pane-fs)');if(x&&!mh.querySelector('.pane-fs')){const b=document.createElement('button');b.type='button';b.className='x pane-fs';b.title='Schermo intero';b.setAttribute('aria-label','Schermo intero');b.setAttribute('aria-pressed',String(document.documentElement.classList.contains('pane-fs')));b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path class="fs-on" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="fs-off" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
    /* 21 dic: «Schermo intero» nel pannello su PC: nasconde elenco e intestazione, la scelta resta ricordata */
    x.before(b);}}
  PANE.on=true;PANE.v=v;onClose=close;S.redraw=null;p.scrollTop=0;const f=PANE.nw&&DLG.querySelector('[autofocus]');if(f&&matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus({preventScroll:true}),30);}
try{if(localStorage.getItem('capri-panefs')==='1')document.documentElement.classList.add('pane-fs');}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest('button.pane-fs');if(!b)return;e.preventDefault();e.stopPropagation();const on=document.documentElement.classList.toggle('pane-fs');$$('button.pane-fs').forEach(x=>x.setAttribute('aria-pressed',String(on)));try{localStorage.setItem('capri-panefs',on?'1':'0');}catch(_){}},true);
function paneClose(){if(!PANE.on)return;const c=onClose;onClose=null;try{if(c)c();}catch(e){console.error(e);}
  PANE.on=false;PANE.snap=null;DLG.innerHTML='';DLG.className='dlg';DLG.style.cssText='';DLG.setAttribute('aria-modal','true');OV.append(DLG);S.redraw=null;
  const p=$('#pane-'+PANE.v);if(p)p.innerHTML=paneEmpty(PANE.v);PANE.id='';paneMark();}
function paneMark(){$$('.pane-on').forEach(x=>x.classList.remove('pane-on'));if(!PANE.on||!PANE.id)return;const id=CSS.escape(PANE.id);
  const c=PANE.v==='ticket'?$(`#t-grid .tk[data-id="${id}"]`):$(`#q-list [data-nid="${id}"],#q-list [data-did="${id}"]`);if(c)c.classList.add('pane-on');}
/* il ticket non ha salvataggio automatico: nel pannello, passando a un'altra scheda, le modifiche non salvate si salvano col suo pulsante (se il titolo manca resta lì) */
function paneSnap(){return $$('input,select,textarea',DLG).map(x=>x.type==='checkbox'||x.type==='radio'?(x.checked?1:0):x.type==='file'?'':x.value).join('\u0001');}
function paneWrap(fn,v){return function(...a){if(PANE.on&&PANE.v==='ticket'&&PANE.snap!=null&&paneSnap()!==PANE.snap){const b=DLG.querySelector('.mf .btn.pri');if(b){b.click();if(PANE.on)return;}}
  PANE.want=v;PANE.nw=!a[0];let r;try{r=fn.apply(this,a);}finally{PANE.want='';}if(PANE.on&&PANE.v===v){PANE.id=(a[0]&&a[0].id)||'';PANE.snap=v==='ticket'?paneSnap():null;paneMark();}return r;};}
function paneSetup(){for(const v of ['ticket','quaderni']){const sec=$('#v-'+v),f=sec&&sec.querySelector(':scope>.filters');if(!f||sec.querySelector('.spl'))continue;
    const w=document.createElement('div'),l=document.createElement('div'),p=document.createElement('aside');w.className='spl';l.className='spl-l';p.className='spl-p';p.id='pane-'+v;p.setAttribute('aria-label','Scheda aperta');p.innerHTML=paneEmpty(v);
    sec.insertBefore(w,f);let n=f;while(n&&n!==w){const nx=n.nextElementSibling;l.append(n);n=nx;}w.append(l,p);
    new MutationObserver(()=>{if(PANE.on)paneMark();}).observe(l,{childList:true,subtree:true});}
  paneSync();topH();{const t=$('.top');if(t&&window.ResizeObserver)new ResizeObserver(topH).observe(t);}}
function topH(){const t=$('.top');let h=t&&/sticky|fixed/.test(getComputedStyle(t).position)?Math.round(t.getBoundingClientRect().height):0;if(h>innerHeight*.5)h=0; /* barra laterale su PC: non occupa spazio in alto */document.documentElement.style.setProperty('--toph',h+'px');}
function paneSync(){for(const v of ['ticket','quaderni']){const s=$('#v-'+v);if(s)s.classList.toggle('split',paneOk(v));}if(PANE.on&&!paneOk(PANE.v))paneClose();}
paneMQ.addEventListener('change',paneSync);addEventListener('hashchange',()=>setTimeout(paneSync,0));
document.addEventListener('click',e=>{if(e.target.closest('#t-view'))setTimeout(paneSync,0);});
/* frecce su/giù: la scheda successiva o precedente dell'elenco (fuori dai campi di testo) */
document.addEventListener('keydown',e=>{if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||e.ctrlKey||e.metaKey||e.altKey||!OV.hidden||!paneOk(S.view))return;const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  const L=$$(S.view==='ticket'?'#t-grid .tk[data-id]':'#q-list [data-nid],#q-list [data-did]').filter(x=>x.offsetParent);if(!L.length)return;let i=L.findIndex(x=>x.classList.contains('pane-on'));
  i=i<0?(e.key==='ArrowDown'?0:L.length-1):i+(e.key==='ArrowDown'?1:-1);if(i<0||i>=L.length)return;e.preventDefault();e.stopPropagation();const c=L[i];c.click();try{c.focus({preventScroll:true});}catch(err){}c.scrollIntoView({block:'nearest'});},true);
document.addEventListener('keydown',e=>{if(OV.hidden&&!(PANE.on&&(DLG.contains(e.target)||!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'')&&!e.target.isContentEditable)))return;if(e.key==='Escape'){e.preventDefault();closeModal();}else if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){const b=DLG.querySelector('.mf .btn.pri');if(b){e.preventDefault();b.click();}}});
function armed(b,label='Conferma'){if(b.dataset.armed)return true;b.dataset.armed='1';const o=b.innerHTML;b.textContent=label;b.classList.add('warn');setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.innerHTML=o;b.classList.remove('warn');}},3500);return false;}
const errMsg=e=>(e&&(e.message||e.error_description||e.code))||'errore';

/* date: usate da ticket ripetuti, ricorrenze e calendario */
const DAYF=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'});
const cap=t=>t?t[0].toUpperCase()+t.slice(1):t;
function addPeriod(day,n,u){const d=new Date(day+'T12:00:00');n=+n||1;if(u==='g')d.setDate(d.getDate()+n);else if(u==='s')d.setDate(d.getDate()+7*n);else{const months=u==='a'?12*n:n;const dd=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+months);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(dd,last));}return isoDay(d);}
const MESI=new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'});
const monthLabel=m=>cap(MESI.format(new Date(m+'-15T12:00:00')));
function saveBlob(name,blob){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
/* ---------- storage (Supabase) ---------- */
let SB=null,UID=null,EMAIL='';
const LOCAL=!!(window.CAPRI_CONFIG&&window.CAPRI_CONFIG.local); /* Capri Server sul tuo dispositivo */
const CACHE={tickets:new Map(),wishlist:new Map(),sheets:new Map(),config:new Map(),spese:new Map(),abbonamenti:new Map(),note:new Map(),diary:new Map(),push:new Map(),pushkeys:new Map(),pushstate:new Map()};
const SUBS={};
const wq={},pend={};let pendN=0;
function emit(coll,noSnap){const fn=SUBS[coll];if(fn)fn([...(CACHE[coll]||new Map()).entries()].map(([id,data])=>({id,data})));if(S.view==='home'&&typeof homeSoon==='function')homeSoon();if(typeof warmViews==='function')warmViews();if(!noSnap)snapSave();}
/* 11 dic: una modifica che non arriva al server per colpa della rete (tablet che si riavvia per l'aggiornamento, Tailscale che cade)
   non si perde più: resta in UNS (percorso → ultimi dati, o cancellazione) e si rimanda da sola appena il server risponde.
   Prima restava solo nella pagina e il ricaricamento dopo il ricollegamento (RESYNC) la cancellava. */
const UNS=new Map();let unsT=0;
/* 21 dic, offline vero. OFFL.on: Capri è partito (o è rimasto) senza server e lavora sull'ultima copia dei dati salvata in IndexedDB («snap»,
   rifatta a ogni caricamento riuscito e a ogni modifica). Le modifiche vanno in UNS e partono da sole quando il server risponde. */
const OFFL={on:false,have:false,snapT:0,had:0,rt:0};
const SNAP_SKIP=new Set(['pushkeys','pushstate']); /* chiavi delle notifiche: restano sul server */
function snapSave(){if(!OFFL.have||!UID)return;clearTimeout(OFFL.snapT);OFFL.snapT=setTimeout(()=>{if(!OFFL.have||!UID)return;const c={};
  for(const k in CACHE){if(SNAP_SKIP.has(k))continue;const m=CACHE[k];if(m&&m.size)c[k]=[...m];}IDB.set('snap',{uid:UID,email:EMAIL,at:Date.now(),c});},3000);}
function cacheFromSnap(sn){for(const k in CACHE)CACHE[k]=new Map();for(const k in sn.c){CACHE[k]=new Map(sn.c[k]);for(const [id,d] of sn.c[k])if(!UNS.has(k+'/'+id))srvSet(k+'/'+id,d);}
  for(const [path,x] of UNS){const[coll,id]=path.split('/');const m=CACHE[coll]=CACHE[coll]||new Map();if(x.del)m.delete(id);else m.set(id,clone(x.d));}}
const netErr=e=>/fetch|network|load|non risponde|timeout|errore 50[234]/i.test(errMsg(e));
/* 21 dic, offline vero: prima di rimandare guardo cosa c'è sul server. Vince la modifica più recente (upd); se il server ha una versione
   più nuova di una nota o di una pagina Diary, la mia non va persa: diventa una copia «(conflitto)». */
/* 22 dic: documenti con più campi (Fitness, ticket, appuntamenti, impostazioni, Mi piace, playlist) cambiati sia qui offline sia altrove: si uniscono
   campo per campo. SRV = ultima versione vista sul server (testo JSON, così nessuno la modifica per sbaglio); ogni modifica in coda si porta dietro
   la sua versione di partenza (j) e le impronte delle mie versioni precedenti (mie). Note e Diary no: lì il testo doppio diventa una copia. */
const SRV=new Map(),SRV_C=new Set(['fitness','tickets','eventi','ricorrenze','config','music','playlists']),srvOk=p=>SRV_C.has(p.split('/')[0])&&p!=='music/plays'&&p!=='music/host';
const srvSet=(p,d)=>{if(srvOk(p)){if(d===undefined)SRV.delete(p);else SRV.set(p,JSON.stringify(d));}};
const imp=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h+':'+t.length;};
function unisci(b,m,t,mia){const J=JSON.stringify,ob=x=>x&&typeof x==='object'&&!Array.isArray(x),pl=x=>Array.isArray(x)&&x.every(y=>typeof y!=='object');
  if(J(m)===J(b)||J(m)===J(t))return t;if(J(t)===J(b))return m;
  if(ob(m)&&ob(t)){const o={},B=ob(b)?b:{};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const v=unisci(B[k],m[k],t[k],mia);if(v!==undefined)o[k]=v;}return o;}
  if(pl(m)&&pl(t)){const B=new Set(pl(b)?b:[]),M=new Set(m),T=new Set(t);return [...t.filter(x=>M.has(x)||!B.has(x)),...m.filter(x=>!T.has(x)&&!B.has(x))];}
  return mia?m:t;}
let unsBusy=null;const txtOf=d=>JSON.stringify([d.title,d.body,d.items,d.rt]);
function unsFlush(){clearTimeout(unsT);unsT=0;if(!SB||!UID||OFFL.on||!UNS.size)return unsBusy||Promise.resolve();if(unsBusy)return unsBusy;
  return unsBusy=(async()=>{const srv={};
    try{for(const c of new Set([...UNS.keys()].map(p=>p.split('/')[0]))){const m=srv[c]=new Map();
      for(let from=0;;from+=1000){const{data,error}=await SB.from('docs').select('coll,id,data').eq('user_id',UID).eq('coll',c).order('id').range(from,from+999);if(error)throw error;for(const r of data)if(r.coll===c)m.set(r.id,r.data);if(data.length<1000)break;}}}
    catch(e){unsLater();syncState();return;} /* senza la versione del server non posso riconoscere i conflitti: riprovo dopo */
    const jobs=[];
    for(const [path,x] of [...UNS]){if(pend[path])continue;const[c,id]=path.split('/');const s=srv[c]&&srv[c].get(id);
      if(s&&!x.del&&x.j){const js=JSON.stringify(s);if(js!==x.j&&js!==JSON.stringify(x.d)&&!(x.mie||[]).includes(imp(js))){const mia=(x.d.upd||0)>=(s.upd||0),u=unisci(JSON.parse(x.j),x.d,s,mia);
        if(u.upd)u.upd=Math.max(+x.d.upd||0,+s.upd||0);x.d=clone(u);x.j=js;(CACHE[c]=CACHE[c]||new Map()).set(id,clone(u));emit(c);}
        jobs.push(queue(path,putFn(path,x.d),x));continue;}
      if(s&&!x.del&&(s.upd||0)>(x.d.upd||0)&&JSON.stringify(s)!==JSON.stringify(x.d)){UNS.delete(path);(CACHE[c]=CACHE[c]||new Map()).set(id,s);emit(c);
        if((c==='note'||c==='diary')&&txtOf(x.d)!==txtOf(s)){
          const cp={...clone(x.d),title:(x.d.title||'Senza titolo')+' (conflitto)',created:Date.now(),upd:Date.now()};delete cp.pin;jobs.push(put(c+'/'+uid(),cp));
          toast(`«${x.d.title||'Senza titolo'}» era cambiata anche altrove: ho tenuto entrambe le versioni`,'err');}
        continue;}
      if(s&&x.del&&(s.upd||0)>(x.at||0)){UNS.delete(path);(CACHE[c]=CACHE[c]||new Map()).set(id,s);emit(c);continue;}
      if(s&&!x.del&&x.b&&s.upd&&s.upd!==x.b&&s.upd!==x.d.upd&&!(x.own||[]).includes(s.upd)&&txtOf(s)!==txtOf(x.d)){ /* 22 dic: la mia è più nuova, ma quella del server non l'avevo vista: la tengo come copia */
        const cp={...clone(s),title:(s.title||'Senza titolo')+' (conflitto)',created:Date.now(),upd:Date.now()};delete cp.pin;jobs.push(put(c+'/'+uid(),cp));
        toast(`«${s.title||'Senza titolo'}» era cambiata anche altrove: ho tenuto entrambe le versioni`,'err');}
      jobs.push(queue(path,x.del?delFn(path):putFn(path,x.d),x));}
    unsSave();await Promise.all(jobs);})().finally(()=>{unsBusy=null;syncState();});}
/* la coda delle modifiche resta anche chiudendo la pagina: IndexedDB (UNS + quelle in volo, che offline falliscono subito) */
const INF=new Map();
/* 22 dic: la coda su disco è una sola per tutte le schede aperte: ognuna riscrive solo le modifiche che conosce (UNS_MY), prima l'ultima cancellava quelle delle altre */
const UNS_MY=new Set();
function unsSave(){if(!UID||typeof IDB==='undefined')return;const u=UID;IDB.run('readwrite',s=>{const g=s.get('uns');g.onsuccess=()=>{const v=g.result,l=new Map(v&&v.uid===u&&Array.isArray(v.l)?v.l.filter(([p])=>!UNS_MY.has(p)):[]);for(const m of [UNS,INF])for(const [p,x] of m)l.set(p,x);s.put({uid:u,l:[...l]},'uns');};});}
/* 22 dic: chiudendo o ricaricando la pagina IndexedDB non fa in tempo a scrivere: le modifiche ancora in viaggio vanno anche in localStorage (scrittura immediata) */
function unsLs(){const m=new Map([...UNS,...INF]);if(!UID||!m.size)return;try{const o=JSON.parse(localStorage.getItem('capri-uns')||'null');if(o&&o.uid===UID)for(const [p,x] of o.l)if(!m.has(p))m.set(p,x);localStorage.setItem('capri-uns',JSON.stringify({uid:UID,l:[...m]}));}catch(e){}}
async function unsLoad(){const v=await IDB.get('uns');let o=null;try{o=JSON.parse(localStorage.getItem('capri-uns')||'null');}catch(e){}
  for(const q of [o,v])if(q&&q.uid===UID&&Array.isArray(q.l))for(const [p,x] of q.l){const h=UNS.get(p);if(!INF.has(p)&&(!h||(x.at||0)>(h.at||0))){UNS.set(p,x);UNS_MY.add(p);}}
  if(o&&o.uid===UID){unsSave();try{localStorage.removeItem('capri-uns');}catch(e){}}}
function unsLater(){if(!unsT&&UNS.size)unsT=setTimeout(()=>{unsT=0;unsFlush();},20000);}
addEventListener('online',()=>{if(OFFL.on)setTimeout(offRetry,800);else if(UNS.size)setTimeout(unsFlush,1500);syncState();});
addEventListener('offline',()=>{if(S.ready)syncState();});
const pendTxt=n=>n===1?'1 modifica in attesa':n+' modifiche in attesa';
function syncState(){const n=UNS.size,off=OFFL.on||!navigator.onLine;if(n)OFFL.had=1;
  if(off&&!pendN)setSync(n?'Offline · '+pendTxt(n):'Offline · tutto salvato qui','err');
  else if(n&&!pendN)setSync('Non salvate · '+pendTxt(n),'err');else if(pendN>0)setSync('Salvataggio…',n?'busy':'warn');else setSync('Sincronizzato','ok');} /* 'busy': mentre riprova non dice «Di nuovo collegato» */
function queue(path,fn,retry){
  pend[path]=(pend[path]||0)+1;pendN++;if(retry){retry.at=retry.at||Date.now();INF.set(path,retry);UNS_MY.add(path);lateSet(path,retry);unsSave();}syncState();
  const p=(wq[path]||Promise.resolve()).then(OFFL.on?()=>{throw new Error('offline');}:fn).then(()=>{UNS.delete(path);if(retry)srvSet(path,retry.del?undefined:retry.d);return true;},e=>{
    const out=LOCAL&&e&&e.status===401; /* 22 dic: sessione scaduta o chiusa da un altro dispositivo: la modifica resta in coda fino al prossimo accesso, prima andava persa */
    if(retry&&(OFFL.on||out||netErr(e))){const first=!UNS.size;UNS.set(path,retry);unsLater();if(first&&!OFFL.on&&navigator.onLine)toast(out?'Sessione scaduta: tengo le modifiche qui. Ricarica la pagina ed entra di nuovo':'Il server non risponde: tengo le modifiche e le salvo appena torna','err');return false;}
    toast('Salvataggio non riuscito: '+errMsg(e),'err');return false;}).finally(()=>{if(INF.get(path)===retry)INF.delete(path);pend[path]--;pendN--;if(retry)unsSave();syncState();});
  wq[path]=p;return p;
}
function put(path,data){
  const[coll,id]=path.split('/');
  if(!SB||!UID){toast('Non sei collegato','err');return Promise.resolve(false);}
  /* b = versione (upd) da cui parte la modifica, own = le mie già in coda: servono a unsFlush per capire se nel frattempo è cambiata altrove */
  const x={d:clone(data),at:Date.now()},q=INF.get(path)||UNS.get(path),was=(CACHE[coll]||new Map()).get(id);
  if(coll==='note'||coll==='diary'){if(q&&!q.del){x.b=q.b;x.own=[...(q.own||[]),q.d.upd].slice(-50);}else if(!q&&was)x.b=was.upd;}
  if(srvOk(path)){x.j=q&&!q.del?q.j:SRV.get(path);if(q&&!q.del)x.mie=[...(q.mie||[]),imp(JSON.stringify(q.d))].slice(-50);}
  (CACHE[coll]=CACHE[coll]||new Map()).set(id,clone(data));emit(coll);
  return queue(path,putFn(path,data),x);
}
function putFn(path,data){const[coll,id]=path.split('/');return async()=>{const{error}=await SB.from('docs').upsert({user_id:UID,coll,id,data,updated_at:new Date().toISOString()});if(error)throw error;};}
function delFn(path){const[coll,id]=path.split('/');return async()=>{const{error}=await SB.from('docs').delete().eq('user_id',UID).eq('coll',coll).eq('id',id);if(error)throw error;};}
const TRASH={tickets:'Ticket',note:'Nota',diary:'Diary',playlists:'Playlist',habits:'Abitudine',letture:'Da leggere',ricorrenze:'Ricorrenza',eventi:'Appuntamento'};
function trashTitle(c,d){d=d||{};return d.title||d.name||d.nome||d.t||(d.text||d.body||'').slice(0,60)||'Senza titolo';}
function drop(path,opt={}){
  const[coll,id]=path.split('/');
  if(!SB||!UID)return Promise.resolve(false);
  if(TRASH[coll]&&!opt.hard&&CACHE[coll]&&CACHE[coll].get(id)){const data=CACHE[coll].get(id);put('cestino/'+coll+'~'+id,{coll,id,data,at:Date.now(),t:trashTitle(coll,data)});}
  if(CACHE[coll])CACHE[coll].delete(id);emit(coll);
  return queue(path,delFn(path),{del:true,at:Date.now()});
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
/* 22 dic: ciò che cambia mentre i dati si stanno ricaricando (salvataggi miei, eventi dal server) è più nuovo della risposta in arrivo:
   resta qui e si rimette sopra. Prima la risposta vecchia lo copriva e la modifica dopo ripartiva dal testo vecchio, cancellandolo. */
const LATE=new Set();function lateSet(path,x){for(const m of LATE)m.set(path,x);}
async function loadAll(){const late=new Map(INF);LATE.add(late);try{await loadAll1(late);}finally{LATE.delete(late);}}
async function loadAll1(late){
  const rows=[];
  for(let from=0;;from+=1000){
    /* 16 dic: la prima pagina può essere già arrivata (richiesta dalla testa della pagina, solo sul tablet): la uso una volta, se ha meno di 15 s */
    const pre=from===0&&LOCAL&&window.CAPRI_PRE;if(pre)window.CAPRI_PRE=null;
    const got=pre&&Date.now()-pre.at<15e3?await pre.p:null;
    const{data,error}=Array.isArray(got)?{data:got,error:null}:await SB.from('docs').select('coll,id,data').eq('user_id',UID).order('coll').order('id').range(from,from+999);
    if(error)throw error;rows.push(...data);if(data.length<1000)break;
  }
  for(const k in CACHE)CACHE[k]=new Map();
  for(const r of rows){(CACHE[r.coll]=CACHE[r.coll]||new Map()).set(r.id,r.data);srvSet(r.coll+'/'+r.id,r.data);}
  for(const [path,x] of [...UNS,...late]){const[coll,id]=path.split('/');const m=CACHE[coll]=CACHE[coll]||new Map();if(x.del)m.delete(id);else m.set(id,clone(x.d));} /* le modifiche non ancora salvate restano visibili */
  authStorage.setItem('capri-visto',String(Date.now())).catch(()=>{});
  OFFL.have=true;LAZY.bulk=true;try{for(const k in CACHE)emit(k);}finally{LAZY.bulk=false;} /* 22 dic: la sezione aperta si ridisegna una volta alla fine, non a ogni raccolta (Oggi: 7 volte) */
  {const L=LAZY[S.view];if(L&&L.dirty){L.dirty=false;L.at=Date.now();L.f();}}
}
function onRealtime(pl){
  if(pl&&pl.eventType==='HELLO'){if(!S.siteVer)S.siteVer=pl.v;else if(pl.v&&pl.v!==S.siteVer&&!S.newVer){S.newVer=true;
    // app del Thor: aggiornamento forzato, si ricarica subito (se non stai leggendo; altrimenti appena chiudi il lettore o torni sull'app)
    if(NATIVE&&!RD.el&&OV.hidden&&!PANE.on){location.reload();return;}
    toast('Capri è stato aggiornato','ok',{label:'Ricarica',fn:()=>location.reload()});}return;}
  if(pl&&pl.eventType==='RESYNC'){clearTimeout(S.rsT);S.rsT=setTimeout(()=>{unsFlush().then(loadAll).then(()=>{if(MU.reach===false)MU.reach=null;}).catch(()=>{});},300);return;}
  if(pl&&pl.eventType==='ALARM'){alarmBanner(pl.run,pl.cur);return;}
  if(pl&&pl.eventType==='RELAY'){duoRecv(pl.m);return;}
  if(pl&&pl.eventType==='REMIND'){toast(`⏰ ${pl.title} · alle ${pl.time}`,'ok',{label:'Apri',fn:()=>{const t=S.tickets.find(x=>x.id===pl.id);if(t)ticketModal(t);}});if(navigator.vibrate)navigator.vibrate([80,60,80]);return;}
  if(pl&&pl.eventType==='PARTY'){partyEvent(pl);return;}
  if(pl&&pl.eventType==='YT'){DL.jobs=pl.jobs||[];dlPlSync();if(pl.covers){const was=DL.cv&&DL.cv.run;DL.cv={...DL.cv,...pl.covers};if(was&&!DL.cv.run)dlCvLoad();}if(pl.ident){const w2=DL.id&&DL.id.run;DL.id={...DL.id,...pl.ident};if(w2&&!DL.id.run)dlIdLoad();}if(pl.nomi){const w3=DL.nm&&DL.nm.run;DL.nm=pl.nomi;if(w3||DL.nm.run)dlNm();}if(pl.generi){DL.gn=pl.generi;dlGn();}dlJobs();dlBadge();dlCv();dlId();return;}
  const r=pl.new&&pl.new.coll?pl.new:pl.old;if(!r||!r.coll)return;
  const path=r.coll+'/'+r.id;if(pend[path]>0)return;
  const m=CACHE[r.coll]=CACHE[r.coll]||new Map();
  if(pl.eventType==='DELETE')m.delete(r.id);else m.set(r.id,pl.new.data);
  lateSet(path,pl.eventType==='DELETE'?{del:true}:{d:pl.new.data});srvSet(path,pl.eventType==='DELETE'?undefined:pl.new.data);
  emit(r.coll,path==='music/host'); /* il segnale del programma musica arriva ogni minuto: non vale una copia intera dei dati */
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
  if(n){renderTickets();if(S.redraw)S.redraw();}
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
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;e.stopPropagation();const a=allAtt().find(x=>x.p===b.dataset.open);if(!a)return;
  if(isImg(a)){const t=S.tickets.find(x=>(x.att||[]).includes(a));const l=(t&&t.att||[a]).filter(isImg);photoView(l,l.indexOf(a));}else openAtt(a);},true);
/* 16 dic: le foto si guardano dentro Capri, a schermo intero: frecce o scorrimento col dito per passare alle altre foto del ticket, Esc per uscire */
function photoView(list,i){const imgs=(list||[]).filter(isImg);if(!imgs.length)return;let k=Math.max(0,Math.min(imgs.length-1,i||0));
  const el=document.createElement('div');el.className='pv';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Foto allegate');
  el.innerHTML=`<img alt=""><button class="pv-x" type="button" aria-label="Chiudi">×</button><button class="pv-p" type="button" aria-label="Foto precedente">‹</button><button class="pv-n" type="button" aria-label="Foto successiva">›</button><div class="pv-b"><span class="pv-c"></span><button class="pv-o" type="button">Apri l'originale</button></div>`;
  document.body.append(el);const img=el.querySelector('img');
  const show=()=>{const a=imgs[k],u=surl(a.p);img.alt=a.name||'Foto';img.src=u||'';
    if(!u&&SB)SB.storage.from(BUCKET).createSignedUrl(a.p,3600).then(({data})=>{if(data&&imgs[k]===a)img.src=data.signedUrl;}).catch(()=>{});
    el.querySelector('.pv-c').textContent=imgs.length>1?`${k+1} di ${imgs.length} · ${a.name||''}`:(a.name||'');el.querySelector('.pv-p').hidden=el.querySelector('.pv-n').hidden=imgs.length<2;};
  const go=dk=>{k=(k+dk+imgs.length)%imgs.length;show();};
  const close=()=>{el.remove();removeEventListener('keydown',kd,true);};
  const kd=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();}else if(e.key==='ArrowLeft'){e.stopImmediatePropagation();go(-1);}else if(e.key==='ArrowRight'){e.stopImmediatePropagation();go(1);}};
  addEventListener('keydown',kd,true);
  el.addEventListener('click',e=>{if(e.target.closest('.pv-x')||e.target===el)close();else if(e.target.closest('.pv-p'))go(-1);else if(e.target.closest('.pv-n'))go(1);else if(e.target.closest('.pv-o'))openAtt(imgs[k]);});
  let sx=null;el.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;},{passive:true});
  el.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>50)go(dx<0?1:-1);});
  show();el.querySelector('.pv-x').focus();}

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
    list=list.map(c=>{const o={n:c.n.trim(),c:c.c};if(c.foto)o.foto=true;if(sc){const b=numIn(c.b);if(b)o.b=Math.abs(b);}return o;}).filter(c=>c.n);
    const names=new Set();for(const c of list){if(names.has(c.n)){toast('Due categorie hanno lo stesso nome','err');return;}names.add(c.n);}
    const ren={};orig.forEach((o,i)=>{if(o&&list[i]&&list[i].n!==o)ren[o]=list[i].n;});
    const next={...(S.cfg||{}),...cfg(),[key]:list};if(sc){const t=numIn($('#cm-tot').value);next.sbudget=t?Math.abs(t):null;}closeModal();
    await put('config/main',next);
    const targets=key==='tcats'?[['tickets',S.tickets]]:key==='wcats'?[['wishlist',S.wish]]:key==='dcats'?[['diary',S.diary]]:[['spese',S.spese],['abbonamenti',S.abb]];
    for(const[coll,arr]of targets)for(const it of arr){if(ren[it.cat]){const b=body(it);b.cat=ren[it.cat];await put(coll+'/'+it.id,b);}}
    if(key==='dcats')for(const n of S.notes)if(n.fald&&ren[n.fald]){const b=body(n);b.fald=ren[n.fald];await put('note/'+n.id,b);} /* 16 dic: rinominare un quaderno sposta anche le sue note */
    toast('Categorie salvate','ok');
  };
}

/* ================= TICKETS ================= */
function daysTo(due){if(!due)return null;const d=new Date(due+'T00:00:00');const t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/864e5);}
function relDays(n){return n===0?'oggi':n===1?'domani':n>1?`tra ${n} giorni`:n===-1?'scaduto ieri':`scaduto da ${-n} giorni`;}
function countdown(t){
  if(t.status==='fatto')return timbro('fatto',t.doneAt?TBF.format(new Date(+t.doneAt)):'','tk');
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
const TSUBO=new Set(); // schede dei ticket con i passi aperti (16 dic)
/* 23 dic: un ticket completato viene barrato a mano (due tratti di penna che seguono il titolo riga per riga) con una macchia d'inchiostro in fondo */
const inkSpot=id=>{let h=7;for(const c of String(id))h=(h*31+c.charCodeAt(0))%9973;return `<i class="ink-m" aria-hidden="true" style="--mr:${h%360}deg;--ms:${(.8+h%5/10).toFixed(1)}"><svg viewBox="0 0 32 32" focusable="false"><circle cx="15.5" cy="16" r="6.6"/><circle cx="20.6" cy="12.4" r="3.4"/><circle cx="10.6" cy="19.6" r="3.6"/><circle cx="19.4" cy="21" r="2.8"/><circle cx="11.4" cy="11.4" r="2.3"/><path d="M21 13.600Q25 9.500 27.200 8.700 26.500 11 22 16zM11 21Q8.500 25.500 5.600 27 6.500 24 8.500 19z"/><circle cx="28.400" cy="7.200" r="1.300"/><circle cx="4.400" cy="28.400" r="1.100"/><circle cx="25.200" cy="22.600" r="1.200"/><circle cx="7.200" cy="8.400" r=".9"/></svg></i>`;};
/* se la pagina va in secondo piano l'attesa finisce subito: il completamento si salva comunque */
const inkWait=ms=>new Promise(r=>{const ok=()=>{clearTimeout(t);document.removeEventListener('visibilitychange',ok);removeEventListener('pagehide',ok);r();},t=setTimeout(ok,ms);document.addEventListener('visibilitychange',ok);addEventListener('pagehide',ok);});
const INKING=new Set(); // completamenti in corso: un doppio tocco non vale due volte
function tCard(t){
  const ul=t.urg||2,u=URG[ul],c=catOf('tcats',t.cat),done=t.status==='fatto';
  const notes=t.notes||[],last=notes[notes.length-1],n=daysTo(t.due);
  return`<article class="tk u${ul}${done?' done':''}" style="--u:${u.c};--uo:${u.o}" data-id="${esc(t.id)}" tabindex="0">
    <div class="tk-h"><div class="tk-tags"><span class="pill">${um(ul)}${u.n}</span>${t.cat?`<span class="chip" style="--c:${cc(esc(c?c.c:'#9a9aa3'))}">${esc(t.cat)}</span>`:''}<span class="st ${esc(t.status)}">${STAT[t.status]||'Aperto'}</span>${t.rep&&REP[t.rep]?`<span class="st rep" title="Si ripete ${REP[t.rep]}">↻ ${REP[t.rep]}</span>`:''}</div>${countdown(t)}</div>
    <h3><span class="tk-ti">${esc(t.title||'Senza titolo')}</span>${done?inkSpot(t.id):''}</h3>
    ${t.sub&&t.sub.length?(()=>{const k=t.sub.filter(x=>x.ok).length,op=TSUBO.has(t.id);return `<button type="button" class="subp" data-act="subs" aria-expanded="${op}" title="${op?'Nascondi':'Mostra'} i passi"><i><b style="width:${k/t.sub.length*100}%"></b></i>${k}/${t.sub.length} passi<span class="subc" aria-hidden="true">${op?'▴':'▾'}</span></button>${op?`<div class="subq">${t.sub.map((x,i)=>`<label class="cl-row${x.ok?' dn':''}"><input type="checkbox" data-tsub="${i}" ${x.ok?'checked':''}><span>${esc(x.x)}</span></label>`).join('')}</div>`:''}`;})():''}
    ${t.desc?`<p class="desc">${esc(t.desc)}</p>`:''}
    <dl class="meta">
      <div><dt>Scadenza</dt><dd class="${!done&&n!==null?(n<0?'late':n<=3?'soon':''):''}">${t.due?fmtDate(t.due)+(t.time?` · ${esc(t.time)}`:''):'Nessuna'}${!done&&n!==null?`<br><span style="font-weight:400">${relDays(n)}</span>`:''}</dd></div>
      <div><dt>Aperto il</dt><dd>${fmtDate(t.created)}<br><span class="mut" style="font-weight:400">#${esc(t.num||'')}</span></dd></div>
      ${done?`<div><dt>Completato</dt><dd>${fmtDate(t.doneAt)}</dd></div>`:`<div${(t.att||[]).length?'':' class="nil"'}><dt>Allegati</dt><dd>${(t.att||[]).length||'Nessuno'}</dd></div>`}
    </dl>
    ${attChips(t.att)}${lkChips(t)}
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
    ['all',act.length,'Ticket attivi','var(--ink)',f.status==='attivi'&&!+f.urg&&!f.late&&!f.soon],
    ['crit',crit,'Critici','var(--u4)',+f.urg===4],
    ['late',late,'Scaduti','var(--u4)',f.late],
    ['soon',soon,'In scadenza (7 giorni)','var(--u3)',f.soon],
    ['done',S.tickets.length-act.length,'Completati','var(--fn)',f.status==='fatto'&&!+f.urg]
  ].map(([k,n,l,c,on])=>`<button class="stat${on?' on':''}" data-st="${k}" style="--c:${cc(c)}"><b>${n}</b><span>${l}</span></button>`).join('');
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
  morphList(g,tGrouped(list));
}
/* 17 dic: in ordine di scadenza l'elenco è diviso in gruppi (Scaduti, Oggi, Prossimi 7 giorni, Più avanti, Senza data),
   ognuno con la sua intestazione che si chiude con un tocco (ricordato su questo dispositivo). Con un solo gruppo niente intestazioni. */
const TGN={late:'Scaduti',today:'Oggi',week:'Prossimi 7 giorni',later:'Più avanti',none:'Senza data',done:'Completati'};
const TGC=new Set((()=>{try{return JSON.parse(localStorage.getItem('capri-tgchiusi')||'[]');}catch(e){return[];}})());
function tGroupOf(t){if(t.status==='fatto')return'done';const n=daysTo(t.due);return n===null?'none':n<0?'late':n===0?'today':n<=7?'week':'later';}
function tGrouped(list){const cards=x=>x.map(t=>({k:t.id,h:tCard(t)}));
  if(S.tf.sort!=='due'||S.tf.status==='fatto')return cards(list);
  const B={};for(const t of list)(B[tGroupOf(t)]=B[tGroupOf(t)]||[]).push(t);
  const ks=Object.keys(TGN).filter(k=>B[k]);if(ks.length<2)return cards(list);
  const out=[];for(const k of ks){const op=!TGC.has(k),n=B[k].length;
    out.push({k:'§'+k,h:`<button type="button" class="tk-gh g-${k}${op?'':' shut'}" data-id="§${k}" data-tg="${k}" aria-expanded="${op}"><b>${TGN[k]}</b><span class="tk-gn">${n}</span><span class="tk-gc" aria-hidden="true">▾</span>${op?'':`<span class="tk-gx">${n===1?'1 ticket nascosto':n+' ticket nascosti'}</span>`}</button>`});
    if(op)out.push(...cards(B[k]));}
  return out;}
$('#t-grid').addEventListener('click',e=>{const h=e.target.closest('[data-tg]');if(!h)return;e.stopPropagation();const k=h.dataset.tg;
  if(TGC.has(k))TGC.delete(k);else TGC.add(k);try{localStorage.setItem('capri-tgchiusi',JSON.stringify([...TGC]));}catch(x){}renderTickets();},true);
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
    return `<section class="kb-c" data-kc="${k}"><h3><span>${l}</span><span>${a.length}</span></h3>${a.map(t=>{const n=daysTo(t.due),sk=t.sub&&t.sub.length?t.sub.filter(x=>x.ok).length:0,sb=t.sub&&t.sub.length?` · ${sk}/${t.sub.length} passi`:'';
      return `<div class="kb-k" draggable="true" data-kid="${esc(t.id)}" style="--u:${URG[t.urg||2].c}" role="button" tabindex="0"><b>${esc(t.title||'Senza titolo')}</b><small>${k==='fatto'?(t.doneAt?'fatto '+relTime(t.doneAt):'fatto'):t.due?relDays(n):'senza scadenza'}${sb}${t.cat?' · '+esc(t.cat):''}</small>${t.sub&&t.sub.length?`<i class="kb-p"><u style="width:${sk/t.sub.length*100}%"></u></i>`:''}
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
    if(k.dataset.nc)return; // appena trascinato col dito: niente apertura
    const mv=e.target.closest('[data-mv]');if(mv){moveTicket(t,mv.dataset.mv);return;}ticketModal(t);},true);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('kb-k')){const t=S.tickets.find(x=>x.id===e.target.dataset.kid);if(t)ticketModal(t);}});}
/* 16 dic: sul telefono il trascinamento del browser non esiste. Tieni premuto un ticket per un attimo (vibra), poi portalo nella colonna:
   ai bordi dello schermo le colonne scorrono da sole. Un movimento prima della pressione lunga resta un normale scorrimento. */
{const g=$('#t-grid');let P=null;
  const over=()=>{const u=document.elementFromPoint(P.cx,P.cy);const c=u&&u.closest('#t-grid .kb-c');$$('#t-grid .kb-c.over').forEach(x=>x!==c&&x.classList.remove('over'));if(c)c.classList.add('over');return c;};
  const loop=()=>{if(!P||!P.on)return;const kb=g.querySelector('.kb'),w=innerWidth;if(kb){const v=P.cx<44?-14:P.cx>w-44?14:0;if(v){kb.scrollLeft+=v;over();}}P.raf=requestAnimationFrame(loop);};
  const end=()=>{const p=P;P=null;if(!p)return null;clearTimeout(p.tm);cancelAnimationFrame(p.raf);if(p.gh)p.gh.remove();p.el.classList.remove('drag');$$('#t-grid .kb-c.over').forEach(c=>c.classList.remove('over'));const kb=g.querySelector('.kb');if(kb)kb.style.scrollSnapType='';return p;};
  g.addEventListener('touchstart',e=>{if(!g.classList.contains('kbw')||e.touches.length>1)return;const k=e.target.closest('.kb-k');if(!k||e.target.closest('[data-mv]'))return;const t0=e.touches[0];
    P={el:k,x:t0.clientX,y:t0.clientY,cx:t0.clientX,cy:t0.clientY,on:false};
    P.tm=setTimeout(()=>{if(!P)return;P.on=true;k.classList.add('drag');try{if(navigator.vibrate)navigator.vibrate(15);}catch(x){}
      const r=k.getBoundingClientRect(),gh=k.cloneNode(true);gh.classList.add('kb-gh');gh.classList.remove('drag');gh.style.cssText+=`;width:${r.width}px;left:${r.left}px;top:${r.top}px`;document.body.append(gh);P.gh=gh;
      const kb=g.querySelector('.kb');if(kb)kb.style.scrollSnapType='none';P.raf=requestAnimationFrame(loop);},420);},{passive:true});
  g.addEventListener('touchmove',e=>{if(!P)return;const t0=e.touches[0];P.cx=t0.clientX;P.cy=t0.clientY;
    if(!P.on){if(Math.hypot(P.cx-P.x,P.cy-P.y)>10)end();return;}
    if(e.cancelable)e.preventDefault();P.gh.style.transform=`translate(${P.cx-P.x}px,${P.cy-P.y}px) rotate(2deg)`;over();},{passive:false});
  g.addEventListener('touchend',e=>{if(!P)return;const on=P.on,col=on?over():null,p=end();if(!on)return;if(e.cancelable)e.preventDefault();
    p.el.dataset.nc='1';setTimeout(()=>{delete p.el.dataset.nc;},500);const t=S.tickets.find(x=>x.id===p.el.dataset.kid);if(col&&t)moveTicket(t,col.dataset.kc);});
  g.addEventListener('touchcancel',()=>end());
  g.addEventListener('contextmenu',e=>{if(e.target.closest('.kb-k')&&g.classList.contains('kbw'))e.preventDefault();});}
$('#t-stats').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const k=b.dataset.st,f=S.tf;
  f.late=false;f.soon=false;f.urg=0;
  if(k==='all')f.status='attivi';else if(k==='crit'){f.status='attivi';f.urg=4;}else if(k==='late'){f.status='attivi';f.late=true;}else if(k==='soon'){f.status='attivi';f.soon=true;}else if(k==='done')f.status='fatto';
  $('#t-urg').value=String(f.urg);$$('#t-status button').forEach(x=>x.classList.toggle('on',x.dataset.v===f.status));renderTickets();});
$('#t-status').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.tf.status=b.dataset.v;S.tf.late=S.tf.soon=false;$$('#t-status button').forEach(x=>x.classList.toggle('on',x===b));renderTickets();});
/* 16 dic: i campi «Cerca» degli elenchi ridisegnano quando smetti di scrivere (150 ms), non a ogni lettera: con centinaia di schede
   ogni ridisegno costava 100-200 ms e le lettere comparivano a scatti. Campo svuotato = subito. */
function afterTyping(e,f){const el=e.target;clearTimeout(el._dt);if(!el.value.trim())f();else el._dt=setTimeout(f,150);}
$('#t-q').addEventListener('input',e=>{S.tf.q=e.target.value.trim();afterTyping(e,()=>renderTickets());});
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
  setTimeout(()=>{if(S.view!==v||!OV.hidden)return;try{if(localStorage.getItem('capri-hint-'+k))return;localStorage.setItem('capri-hint-'+k,'1');}catch(e){}toast('💡 '+msg,'');const t=$('#toasts').lastElementChild;if(t)t._at=Date.now();HINTS[k]=t;},900);}
/* una finestra che si apre toglie i suggerimenti della sezione sotto (sul telefono salivano in alto e coprivano titolo e ×); se erano appena comparsi, torneranno la prossima volta */
function hintsAway(){for(const k in HINTS){const t=HINTS[k];if(!t||!t.isConnected)continue;if(Date.now()-(t._at||0)<3000)try{localStorage.removeItem('capri-hint-'+k);}catch(e){}t.remove();}}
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
  right:{label:'✓ Fatto',c:'var(--cpg)',fn:r=>{const t=S.tickets.find(x=>x.id===r.dataset.id);if(t)toggleDone(t);}},
  left:{label:'Rimanda ›',c:'var(--cpp)',fn:r=>{const t=S.tickets.find(x=>x.id===r.dataset.id);if(t)snoozeSheet(t);}}});
/* 16 dic: i passi si spuntano dalla scheda, senza aprire il ticket (TSUBO = schede con i passi aperti, su questo dispositivo) */
$('#t-grid').addEventListener('change',e=>{const c=e.target.closest('[data-tsub]');if(!c)return;const card=c.closest('.tk');const t=card&&S.tickets.find(x=>x.id===card.dataset.id);if(!t)return;
  const sub=(t.sub||[]).map(x=>({...x}));if(!sub[+c.dataset.tsub])return;sub[+c.dataset.tsub].ok=c.checked;persistTicketPart(t.id,{sub});
  if(c.checked&&sub.every(x=>x.ok)&&t.status!=='fatto')toast('Tutti i passi fatti','ok',{label:'Completa il ticket',fn:()=>{const u=S.tickets.find(x=>x.id===t.id);if(u&&u.status!=='fatto')toggleDone(u);}});});
$('#t-grid').addEventListener('click',e=>{
  if(e.target.closest('[data-stop]')||e.target.closest('.subq'))return;
  const card=e.target.closest('.tk');if(!card)return;const t=S.tickets.find(x=>x.id===card.dataset.id);if(!t)return;
  const act=e.target.closest('[data-act]');
  if(act&&act.dataset.act==='toggle'){toggleDone(t);return;}
  if(act&&act.dataset.act==='snooze'){snoozeSheet(t);return;}
  if(act&&act.dataset.act==='focus'){focusMode(t);return;}
  if(act&&act.dataset.act==='lk'){lkOpen(act.dataset.lk);return;}
  if(act&&act.dataset.act==='subs'){if(TSUBO.has(t.id))TSUBO.delete(t.id);else TSUBO.add(t.id);renderTickets();return;}
  ticketModal(t);
});
$('#t-grid').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('tk')){const t=S.tickets.find(x=>x.id===e.target.dataset.id);if(t)ticketModal(t);}});
async function snooze(t,days){
  const d=new Date();d.setDate(d.getDate()+days);const due=isoDay(d);const b=body(t);
  b.notes=(b.notes||[]).concat({t:Date.now(),x:`Scadenza spostata: ${fmtDate(t.due)} → ${fmtDate(due)}`});b.due=due;b.upd=Date.now();
  if(await put('tickets/'+t.id,b))toast(`#${t.num} spostato a ${days===1?'domani':fmtDate(due)}`,'ok');
}
/* 23 dic: dalla notifica di un ticket (#avviso/ID). Su iPhone le notifiche web non hanno pulsanti: il tocco apre questa scheda, con le stesse azioni */
function avvisoOpen(id,n=0){if(!S.ready){if(n<120)setTimeout(()=>avvisoOpen(id,n+1),250);return;}
  const t=S.tickets.find(x=>x.id===id);if(!t){toast('Questo ticket non c\'è più','err');return;}
  if(!OV.hidden||PANE.on){if($('#tf')){toast(`⏰ ${t.title}`,'ok',{label:'Apri',fn:()=>avvisoSheet(t)});return;}closeModal();}
  avvisoSheet(t);}
function avvisoSheet(t){const fatto=t.status==='fatto',n=daysTo(t.due),k=n>0?n+1:1,d=new Date();d.setDate(d.getDate()+k);
  openModal(`<div class="mh"><h2>${fatto?'Già completato':'⏰ Promemoria'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <p class="av-t">${esc(t.title||'Senza titolo')}</p><p class="mini">#${esc(t.num||'')}${t.due?` · ${esc(fmtDate(t.due))}${t.time?' alle '+esc(t.time):''}`:''}</p>${t.desc?`<p class="av-d">${esc(t.desc.slice(0,240))}${t.desc.length>240?'…':''}</p>`:''}${lkChips(t)}
    <div class="av-b">${fatto?'':`<button class="btn pri" data-av="fatto" type="button">${ico('check')}Fatto</button><button class="btn" data-av="rim" type="button">${ico('clock')}Rimanda a ${k===1?'domani':esc(DAYF.format(d))}</button><button class="btn ghost" data-av="altro" type="button">Altro giorno…</button>`}<button class="btn ghost" data-av="apri" type="button">${ico('open')}Apri il ticket</button></div>`);
  DLG.querySelector('.av-b').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;const a=b.dataset.av,x=S.tickets.find(y=>y.id===t.id);closeModal();if(!x)return;
    if(a==='apri')ticketModal(x);else if(a==='altro')snoozeSheet(x);else if(x.status==='fatto')toast('Era già completato','ok');else if(a==='fatto')toggleDone(x);else snooze(x,k);};
  const l=DLG.querySelector('.lk-cs');if(l)l.onclick=e=>{const b=e.target.closest('[data-lk]');if(b){closeModal();lkOpen(b.dataset.lk);}};}
/* ---------- Ticket e note collegati (23 dic) ----------
   Il legame sta solo nel ticket: links=[{c:'note'|'diary',id}]. Le note lo leggono al contrario, così non può restare a metà.
   Una nota eliminata sparisce dall'elenco e ricompare se la ripristini dal Cestino. */
const lkGet=k=>{const i=k.indexOf('/'),c=k.slice(0,i),id=k.slice(i+1);return (c==='diary'?S.diary:S.notes).find(x=>x.id===id);};
const lkKey=l=>l.c+'/'+l.id;
const lkName=(c,x)=>x.title||(c==='diary'?'Pagina senza titolo':(x.body||'').trim().slice(0,60)||(x.kind==='lista'?'Lista':'Nota senza titolo'));
const lkLive=t=>(t.links||[]).map(l=>({k:lkKey(l),c:l.c,x:lkGet(lkKey(l))})).filter(l=>l.x);
function lkOpen(k){const x=lkGet(k);if(!x){toast('Questa nota non c\'è più','err');return;}if(k.startsWith('diary/'))diaryModal(x);else noteModal(x);}
function lkChips(t){const L=lkLive(t);return L.length?`<div class="lk-cs">${L.slice(0,3).map(l=>`<button type="button" class="lk-c" data-act="lk" data-lk="${esc(l.k)}" title="Apri la nota collegata">${ico(l.c==='diary'?'book':'note')}<span>${esc(lkName(l.c,l.x))}</span></button>`).join('')}${L.length>3?`<span class="mini">+${L.length-3}</span>`:''}</div>`:'';}
const lkOf=(c,id)=>S.tickets.filter(t=>(t.links||[]).some(l=>l.c===c&&l.id===id)).sort((a,b)=>(a.status==='fatto')-(b.status==='fatto')||(b.upd||0)-(a.upd||0));
/* scelta con ricerca: rows=[{k,t,s,q}]; restituisce la chiave o null */
function lkPick(msg,rows,vuoto){return new Promise(res=>{const t0=Date.now(),w=document.createElement('div');w.className='uia';
  w.innerHTML=`<div class="uia-b lk-p" role="dialog" aria-modal="true" aria-label="${esc(msg)}"><p>${esc(msg)}</p><input type="search" class="fs-in" placeholder="Cerca" aria-label="Cerca" autocomplete="off"><div class="rows"></div><div class="uia-f"><button class="btn ghost" data-qx type="button">Annulla</button></div></div>`;
  document.body.append(w);const q=w.querySelector('input'),box=w.querySelector('.rows');
  const draw=()=>{const f=norm(q.value.trim()),L=rows.filter(r=>!f||norm(r.q).includes(f)).slice(0,40);box.innerHTML=L.map(r=>`<button type="button" class="rowi" data-qv="${esc(r.k)}"><span class="t">${esc(r.t)}</span><span class="s">${esc(r.s)}</span></button>`).join('')||`<p class="mini">${f?'Nessun risultato.':esc(vuoto)}</p>`;};
  draw();q.addEventListener('input',draw);try{q.focus({preventScroll:true});}catch(e){}
  const done=v=>{w.classList.add('out');setTimeout(()=>w.remove(),220);document.removeEventListener('keydown',kd,true);res(v);};
  const kd=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();done(null);}};document.addEventListener('keydown',kd,true);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-qv]');if(b)done(b.dataset.qv);else if(e.target.closest('[data-qx]')||(e.target===w&&Date.now()-t0>600))done(null);});});}
const lkPickNota=gia=>lkPick('Quale nota o pagina colleghi?',[...S.notes.map(x=>({c:'note',x})),...S.diary.map(x=>({c:'diary',x}))].filter(l=>!gia.has(l.c+'/'+l.x.id)).sort((a,b)=>(b.x.upd||b.x.created||0)-(a.x.upd||a.x.created||0))
  .map(l=>({k:l.c+'/'+l.x.id,t:lkName(l.c,l.x),s:l.c==='diary'?(l.x.cat||'Diary'):(l.x.fald||'Sparsi'),q:[l.x.title,l.x.body,l.x.cat,l.x.fald,(l.x.items||[]).map(i=>i.t).join(' ')].join(' ')})),'Non hai ancora note.');
/* riquadro «Ticket collegati» in fondo a una nota (c='note') o a una pagina (c='diary'); salva = salva prima la nota, se è nuova */
function lkBack(el,c,id,salva){if(!el)return;const draw=()=>{const L=lkOf(c,id);
    el.innerHTML=`<div class="sh"><h3>Ticket collegati</h3><button class="btn sm ghost" data-lb="+" type="button">${ico('ticket')}Collega un ticket</button></div>`+(L.length?`<div class="lk-l">${L.map(t=>`<div class="lk-r"><button type="button" class="rowi" data-lb="${esc(t.id)}"><span class="t">${esc(t.title||'Senza titolo')}</span><span class="s">${t.status==='fatto'?'✓ completato':t.due?esc(relDays(daysTo(t.due))):'senza scadenza'}</span></button><button class="btn sm ghost" data-lx="${esc(t.id)}" type="button" aria-label="Scollega">×</button></div>`).join('')}</div>`:'');};
  draw();el.onclick=async e=>{const o=e.target.closest('[data-lb]'),x=e.target.closest('[data-lx]');
    const part=(t,links)=>persistTicketPart(t.id,{links});
    if(x){const t=S.tickets.find(y=>y.id===x.dataset.lx);if(t){await part(t,(t.links||[]).filter(l=>!(l.c===c&&l.id===id)));if(el.isConnected)draw();}return;}
    if(!o)return;
    if(o.dataset.lb!=='+'){const t=S.tickets.find(y=>y.id===o.dataset.lb);if(t){closeModal();ticketModal(t);}return;}
    if(salva)salva();if(!lkGet(c+'/'+id)){toast('Scrivi prima qualcosa nella nota','err');return;}
    const gia=new Set(lkOf(c,id).map(t=>t.id)),k=await lkPick('Quale ticket colleghi?',S.tickets.filter(t=>!gia.has(t.id)).sort((a,b)=>(a.status==='fatto')-(b.status==='fatto')||(b.upd||0)-(a.upd||0)).map(t=>({k:t.id,t:t.title||'Senza titolo',s:`#${t.num||''}${t.status==='fatto'?' · ✓':''}`,q:[t.title,t.desc,t.cat,'#'+t.num].join(' ')})),'Non hai ancora ticket.');
    const t=k&&S.tickets.find(y=>y.id===k);if(!t)return;await part(t,[...(t.links||[]),{c,id}]);if(el.isConnected)draw();toast(`Collegata a #${t.num}`,'ok');};}
/* 17 dic: il numero nuovo tiene conto anche dei ticket nel Cestino, così ripristinandone uno non nascono due #N uguali */
function tNextNum(){let m=0;for(const x of S.tickets)m=Math.max(m,+x.num||0);if(CACHE.cestino)for(const x of CACHE.cestino.values())if(x&&x.coll==='tickets'&&x.data)m=Math.max(m,+x.data.num||0);return m+1;}
/* Ticket ricorrenti: completandone uno, se "si ripete", nasce il prossimo con la nuova scadenza */
const REP={g1:'ogni giorno',s1:'ogni settimana',s2:'ogni 2 settimane',m1:'ogni mese',m3:'ogni 3 mesi',m6:'ogni 6 mesi',a1:'ogni anno'};
function nextDue(rep,from){const u=rep[0],n=+rep.slice(1)||1,today=isoDay();let d=addPeriod(from||today,n,u);for(let i=0;d<today&&i<500;i++)d=addPeriod(d,n,u);return d;}
async function spawnNext(b){
  if(!b.rep||!REP[b.rep]||b.repSpawned)return null;
  b.repSpawned=true;const now=Date.now(),num=tNextNum(),id=uid(),due=nextDue(b.rep,b.due);
  const n={title:b.title,cat:b.cat||'',urg:b.urg||2,status:'aperto',due,desc:b.desc||'',att:[],rep:b.rep,
    notes:[{t:now,x:`Ricreato dal ticket #${b.num} (si ripete ${REP[b.rep]}).`}],created:now,upd:now,num,links:b.links&&b.links.length?clone(b.links):undefined};
  await put('tickets/'+id,n);return{num,due,id};
}
async function toggleDone(t,undo){if(INKING.has(t.id))return;INKING.add(t.id);try{await toggleDone_(t,undo);}finally{INKING.delete(t.id);}}
async function toggleDone_(t,undo){
  const b=body(t);const done=t.status!=='fatto';if(undo&&!done)delete b.repSpawned; /* annullato: il ricorrente potrà rinascere */
  if(done&&!calm()){const el=document.querySelector(S.view==='oggi'?`#o-dash .rowc[data-tk="${CSS.escape(t.id)}"]`:`#t-grid .tk[data-id="${CSS.escape(t.id)}"]`),ti=el&&el.querySelector('.tk-ti');
    if(ti){ti.insertAdjacentHTML('afterend',inkSpot(t.id));el.classList.add('inking');await inkWait(620);}}
  {const el=document.querySelector(`#t-grid .tk[data-id="${CSS.escape(t.id)}"]`);if(el&&S.tf.status!=='tutti'){el.classList.add(done?'leave-ok':'leave');await new Promise(r=>setTimeout(r,230));}}
  b.status=done?'fatto':'aperto';b.upd=Date.now();if(done)b.doneAt=Date.now();else delete b.doneAt;
  b.notes=(b.notes||[]).concat({t:Date.now(),x:done?'Ticket completato.':'Ticket riaperto.'});
  const nx=done?await spawnNext(b):null;
  if(done&&navigator.vibrate)navigator.vibrate(15);
  if(done){const due=x=>x.due&&daysTo(x.due)<=0,rest=S.tickets.filter(x=>x.id!==t.id&&x.status!=='fatto'&&(!nx||x.id!==nx.id));
    if(!rest.some(due)&&(due(t)||!rest.length))setTimeout(()=>vgShow('ticket'),450);}
  if(await put('tickets/'+t.id,b))toast(done?`✓ #${t.num} completato`+(nx?` · il prossimo (#${nx.num}) scade il ${fmtDate(nx.due)}`:''):`#${t.num} riaperto`,'ok',done?{label:'Annulla',fn:async()=>{const c=S.tickets.find(x=>x.id===t.id);if(!c||c.status!=='fatto')return;
    /* 17 dic: anche per i ricorrenti; il prossimo appena nato sparisce (senza Cestino) se nessuno l'ha ancora toccato */
    if(nx){const y=S.tickets.find(x=>x.id===nx.id);if(y&&y.status==='aperto')await drop('tickets/'+nx.id,{hard:true});}
    toggleDone(c,!!nx);}}:null);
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
  ||cut(new RegExp(pre+'(lunedi|lunedì|martedi|martedì|mercoledi|mercoledì|giovedi|giovedì|venerdi|venerdì|sabato|domenica|lun|mar|mer|gio|ven|sab|dom)(?:\\s+prossim[oa])?'+W,'i'),m=>{const w=m[1].toLowerCase().replace('i','ì').slice(0,3);const k=QD_WD.findIndex(x=>x.slice(0,3)===w.replace('ì','i')||x.startsWith(m[1].toLowerCase().replace(/i$/,'ì')));const idx=k>=0?k:QD_WD.findIndex(x=>x.slice(0,3)===m[1].toLowerCase().slice(0,3));if(idx<0)return false;let n=(idx-now.getDay()+7)%7;if(n===0)n=7;due=iso(add(n));})
  ||cut(new RegExp(pre+'(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?'+W),m=>{let y=m[3]?+m[3]:now.getFullYear();if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1],12);if(d.getMonth()!==+m[2]-1)return false;if(!m[3]&&d<add(-1))d.setFullYear(d.getFullYear()+1);due=iso(d);})
  ||cut(/\s(?:entro\s+il|il)\s+(\d{1,2})(?=\s)/i,m=>{const n=+m[1];if(n<1||n>31)return false;for(let k=0;k<4;k++){const d=new Date(now.getFullYear(),now.getMonth()+k,n,12);if(d.getDate()===n&&d>=now){due=iso(d);return;}}return false;});
  if(time&&!due)due=iso(now);
  const title=t.replace(/\s+/g,' ').replace(/\s([,.;])/g,'$1').trim().replace(/[,;:\-–]+$/,'').trim();
  return{title:title?title[0].toUpperCase()+title.slice(1):'',due,time,urg,cat,rep,any:!!(due||time||urg||cat||rep)};
}
function ticketModal(t,opt={}){
  const isNew=!t;
  const d=t?clone(t):{id:uid(),title:'',cat:null,urg:2,status:'aperto',due:'',desc:'',att:[],notes:[],created:Date.now()};
  if(isNew&&LOCAL){const r=+lsGet('capri-tk-rem');if(r>0)d.remBefore=r;} /* 16 dic: l'ultimo «Avvisami» scelto */
  d.att=d.att||[];d.notes=d.notes||[];d.sub=d.sub||[];if(isNew&&opt.links)d.links=opt.links;const d0=body(d);d.links=d.links||[];
  const ed={busy:0};
  const cats=cfg().tcats.slice();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'});
  openModal(`<div class="mh">${isNew?'':`<span class="mut">#${esc(d.num)}</span>`}<h2>${isNew?'Nuovo ticket':'Ticket'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  ${isNew?'':'<div class="tk-hd" id="t-hd" aria-live="polite"></div>'}
  <form class="form" id="tf" autocomplete="off">
    <label class="f full"><span>Titolo</span><input name="title" maxlength="200" value="${esc(d.title)}" autofocus required ${isNew?'placeholder="Es. pagare bollo venerdì alle 15 !! #Auto"':''}></label>
    ${isNew?'<div class="qp full" id="t-qp" aria-live="polite"><span class="mini">Scrivi pure in modo naturale: giorno, ora, <b>!</b> o <b>!!</b> per l\'urgenza, <b>#categoria</b>, «ogni settimana».</span></div>':''}
    <div class="f full"><span>Urgenza</span><div class="pick">${[1,2,3,4].map(u=>`<label style="--u:${URG[u].c};--uo:${URG[u].o}"><input type="radio" name="urg" value="${u}" ${(d.urg||2)===u?'checked':''}><b>${um(u)}${URG[u].n}</b></label>`).join('')}</div></div>
    <div class="f full"><span>Macrocategoria${isNew?' <em class="req">scegline una</em>':''}</span><div class="chips" id="t-cat-pick">${cats.map(c=>`<label style="--c:${cc(esc(c.c))}"><input type="radio" name="cat" value="${esc(c.n)}" ${c.n===d.cat?'checked':''}><b>${esc(c.n)}</b></label>`).join('')}<label style="--c:#6f6f7a"><input type="radio" name="cat" value="" ${!isNew&&!d.cat?'checked':''}><b>Nessuna</b></label></div></div>
    <label class="f"><span>Stato</span><select name="status">${Object.entries(STAT).map(([k,v])=>`<option value="${k}" ${d.status===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="f"><span>Scadenza</span><input type="date" name="due" value="${esc(d.due||'')}"></label>
    <label class="f"><span>Ora${LOCAL?' <em class="mut" style="font-style:normal;font-weight:400">(promemoria)</em>':''}</span><input type="time" name="time" value="${esc(d.time||'')}"></label>
    <label class="f"${LOCAL?'':' hidden'}><span>Avvisami</span><select name="remBefore">${[[0,"All'ora esatta"],[10,'10 minuti prima'],[30,'30 minuti prima'],[60,"Un'ora prima"],[1440,'Il giorno prima']].map(([v,l])=>`<option value="${v}" ${(+d.remBefore||0)===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Si ripete</span><select name="rep"><option value="">Mai</option>${Object.entries(REP).map(([k,v])=>`<option value="${k}" ${d.rep===k?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>
    <div class="f full"><span>Scadenza rapida</span><div class="snz" id="t-snz"><button type="button" data-sz="0">Oggi</button><button type="button" data-sz="1">Domani</button><button type="button" data-sz="3">+3 giorni</button><button type="button" data-sz="7">+1 settimana</button><button type="button" data-sz="30">+1 mese</button><button type="button" data-sz="x">Nessuna</button></div></div>
    <label class="f full"><span>Descrizione</span><textarea name="desc" rows="7" placeholder="Tutti i dettagli: contesto, cosa serve, contatti, riferimenti…">${esc(d.desc)}</textarea></label>
  </form>
  <div class="sec"><div class="sh"><h3>Sotto-attività</h3><span class="mini" id="t-subn"></span></div><div class="subl" id="t-sub"></div>
    <div class="note-add"><input id="t-subin" placeholder="Aggiungi un passo e premi Invio" maxlength="200" aria-label="Nuova sotto-attività"><button class="btn" id="t-subadd" type="button">Aggiungi</button></div></div>
  <div class="sec"><div class="sh"><h3>Allegati</h3><span class="att-btns"><label class="btn ghost sm" title="Scatta una foto con la fotocamera del telefono"><span aria-hidden="true">📷</span><input type="file" accept="image/*" capture="environment" hidden id="t-cam">Scatta foto</label><label class="btn ghost sm">${ico('clip')}<input type="file" multiple hidden id="t-file">Allega file</label></span></div>
    <div class="drop" id="t-drop">Trascina qui i file: PDF, foto, documenti, fogli di calcolo, archivi (fino a 50 MB l'uno)</div>
    <div class="attlist" id="t-att"></div></div>
  <div class="sec" id="t-lk"></div>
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
  const dup=$('#t-dup');if(dup)dup.onclick=async()=>{read();const num=tNextNum(),id=uid(),now=Date.now();
    await put('tickets/'+id,{title:d.title+' (copia)',cat:d.cat||'',urg:d.urg||2,status:'aperto',due:d.due||'',time:d.time||undefined,desc:d.desc||'',att:[],sub:d.sub.map(x=>({x:x.x,ok:false})),rep:d.rep||undefined,notes:[{t:now,x:`Copiato dal ticket #${d.num}.`}],links:d.links.length?clone(d.links):undefined,created:now,upd:now,num});
    closeModal();toast(`Creato #${num}, copia di #${d.num}`,'ok',{label:'Apri',fn:()=>{const t=S.tickets.find(x=>x.id===id);if(t)ticketModal(t);}});};
  const drawAtt=()=>{const el=$('#t-att');if(!el)return;el.innerHTML=attRows(d.att,true)+(ed.busy?`<p class="mut small" style="margin:0">Caricamento di ${ed.busy} file…</p>`:'');drawHd();};
  const drawNotes=()=>{const el=$('#t-notes');if(!el)return;el.innerHTML=d.notes.length?d.notes.map((n,i)=>({n,i})).reverse().map(({n,i})=>`<li><time>${fmtTime(n.t)}</time>${esc(n.x)}<button class="btn sm ghost" data-nrm="${i}" aria-label="Elimina aggiornamento" type="button">×</button></li>`).join(''):'<li class="mut small">Ancora nessun aggiornamento.</li>';};
  const drawSub=()=>{const el=$('#t-sub');if(!el)return;el.innerHTML=d.sub.map((x,i)=>`<label class="cl-row${x.ok?' dn':''}"><input type="checkbox" data-si="${i}" ${x.ok?'checked':''}><span>${esc(x.x)}</span><button class="btn sm ghost" data-sr="${i}" type="button" aria-label="Togli">×</button></label>`).join('');
    const n=d.sub.filter(x=>x.ok).length;$('#t-subn').innerHTML=d.sub.length?`<i class="sb-bar"><b style="width:${n/d.sub.length*100}%"></b></i>${n}/${d.sub.length} fatte`:'';drawHd();};
  /* 17 dic: in cima alla scheda il riassunto (urgenza, stato, scadenza, passi, allegati), aggiornato mentre cambi i campi */
  const drawHd=()=>{const el=$('#t-hd'),f=$('#tf');if(!el||!f)return;const fd=new FormData(f),u=+fd.get('urg')||2,st=String(fd.get('status')||'aperto'),due=String(fd.get('due')||''),tm=String(fd.get('time')||''),rp=String(fd.get('rep')||''),n=daysTo(due),k=d.sub.filter(x=>x.ok).length;
    el.innerHTML=`<span class="pill" style="--u:${URG[u].c};--uo:${URG[u].o}">${um(u)}${URG[u].n}</span><span class="st ${esc(st)}">${STAT[st]||'Aperto'}</span>`+
      `<span class="hd-d${st!=='fatto'&&n!==null?(n<0?' late':n<=3?' soon':''):''}">${ico('cal')}${due?esc(fmtDate(due))+(tm?' · '+esc(tm):'')+(st!=='fatto'?` <em>${esc(relDays(n))}</em>`:''):'Senza scadenza'}</span>`+
      (rp&&REP[rp]?`<span class="hd-x">↻ ${esc(REP[rp])}</span>`:'')+(d.sub.length?`<span class="hd-x"><i class="sb-bar"><b style="width:${k/d.sub.length*100}%"></b></i>${k}/${d.sub.length} passi</span>`:'')+(d.att.length?`<span class="hd-x">${ico('clip')}${d.att.length}</span>`:'');};
  if(!isNew)$('#tf').addEventListener('change',drawHd);
  const drawLk=()=>{const el=$('#t-lk');if(!el)return;const L=lkLive(d);el.innerHTML=`<div class="sh"><h3>Note collegate</h3><button class="btn sm ghost" data-lka type="button">${ico('note')}Collega una nota</button></div>`+(L.length?`<div class="lk-l">${L.map(l=>`<div class="lk-r"><button type="button" class="rowi" data-lk="${esc(l.k)}"><span class="t">${esc(lkName(l.c,l.x))}</span><span class="s">${esc(l.c==='diary'?(l.x.cat||'Diary'):(l.x.fald||'Sparsi'))}</span></button><button class="btn sm ghost" data-lkx="${esc(l.k)}" type="button" aria-label="Scollega">×</button></div>`).join('')}</div>`:'<p class="mini">Collega la procedura o gli appunti che servono: li apri da qui con un tocco.</p>');};
  const saveLk=()=>{drawLk();if(!isNew)persistTicketPart(d.id,{links:d.links});};drawLk();
  $('#t-lk').addEventListener('click',async e=>{const o=e.target.closest('[data-lk]'),x=e.target.closest('[data-lkx]');
    if(x){d.links=d.links.filter(l=>lkKey(l)!==x.dataset.lkx);saveLk();return;}
    if(e.target.closest('[data-lka]')){const k=await lkPickNota(new Set(d.links.map(lkKey)));if(!k||!$('#t-lk'))return;const i=k.indexOf('/');d.links.push({c:k.slice(0,i),id:k.slice(i+1)});saveLk();return;}
    if(!o)return;if(isNew){toast('Prima crea il ticket, poi apri la nota da lì','err');return;}
    /* modifiche non salvate: prima salvo il ticket, poi apro la nota */
    read();const js=JSON.stringify,a=body(d);if(['title','desc','urg','cat','status','due','time','rep','remBefore'].some(k=>js(a[k]||'')!==js(d0[k]||''))){$('#t-save').click();if($('#tf'))return;}else closeModal();
    lkOpen(o.dataset.lk);});
  const saveSub=()=>{drawSub();if(!isNew)persistTicketPart(d.id,{sub:d.sub});};
  $('#t-sub').addEventListener('change',e=>{const c=e.target.closest('[data-si]');if(!c)return;d.sub[+c.dataset.si].ok=c.checked;saveSub();});
  $('#t-sub').addEventListener('click',e=>{const b=e.target.closest('[data-sr]');if(!b)return;e.preventDefault();d.sub.splice(+b.dataset.sr,1);saveSub();});
  const addSub=()=>{const i=$('#t-subin'),x=i.value.trim();if(!x)return;d.sub.push({x,ok:false});i.value='';saveSub();i.focus();};
  $('#t-subadd').onclick=addSub;
  /* 16 dic: Invio nel titolo = Crea / Salva (come Ctrl+Invio); se manca la macrocategoria il salvataggio la indica */
  $('#tf [name=title]').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#t-save').click();}});
  $('#t-subin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addSub();}});
  drawAtt();drawNotes();drawSub();S.redraw=drawAtt;
  /* scrittura veloce: riempie i campi mentre scrivi, solo quelli che non hai toccato a mano */
  const QP={p:null,touched:new Set()};
  if(isNew){const f=$('#tf');['due','time','urg','cat','rep'].forEach(n=>f.querySelectorAll(`[name=${n}]`).forEach(el=>el.addEventListener('change',e=>{if(e.isTrusted)QP.touched.add(n);})));
    const ti=f.querySelector('[name=title]'),qp=$('#t-qp');
    /* 17 dic: un solo aggiornamento per fotogramma (rAF), i campi si toccano solo se cambiano e l'anteprima si riscrive solo se diversa:
       a ogni lettera prima si ridisegnava tutta la finestra */
    let qpRaf=0,qpHtml='';const fld={};const fq=n=>fld[n]||(fld[n]=f.querySelector(`[name=${n}]`));
    /* 23 dic: ciò che la scrittura veloce ha messo mentre scrivevi torna com'era quando la parola non vale più
       (es. «dom» → domenica a metà di «domanda»: prima il ticket restava con quella scadenza) */
    const QS={},qv=n=>{const el=fq(n);if(!el)return '';if(el.type==='radio'){const r=f.querySelector(`[name=${n}]:checked`);return r?r.value:'';}return el.value;};
    const put=(n,v)=>{const el=fq(n);if(!el)return;if(el.type==='radio'){if(v===''){const c=f.querySelector(`[name=${n}]:checked`);if(c)c.checked=false;return;}const r=f.querySelector(`[name=${n}][value="${CSS.escape(String(v))}"]`);if(r&&!r.checked)r.checked=true;}else if(el.value!==String(v))el.value=v;};
    const set=(n,v)=>{if(QP.touched.has(n))return;if(v){if(!QS[n])QS[n]={prev:qv(n)};put(n,v);QS[n].val=qv(n);}else if(QS[n]){if(qv(n)===QS[n].val)put(n,QS[n].prev);delete QS[n];}};
    const qpRun=()=>{qpRaf=0;const p=parseQuick(ti.value,cfg().tcats);QP.p=p;
      ['due','time','urg','cat','rep'].forEach(n=>set(n,p.any?p[n]:''));
      let h;if(!p.any)h='<span class="mini">Scrivi pure in modo naturale: giorno, ora, <b>!</b> o <b>!!</b> per l\'urgenza, <b>#categoria</b>, «ogni settimana».</span>';
      else{
        const ch=[];if(p.due)ch.push(`${ico('cal')}${esc(fmtDate(p.due))} · ${esc(relDays(daysTo(p.due)))}`);if(p.time)ch.push(`⏰ ${p.time}`);if(p.urg)ch.push(`<i style="background:${URG[p.urg].c}"></i>${URG[p.urg].n}`);if(p.cat)ch.push('#'+esc(p.cat));if(p.rep)ch.push('↻ '+esc(REP[p.rep]));
        h=`<span class="qp-t"></span>${ch.map(x=>`<span class="qp-c">${x}</span>`).join('')}`;}
      if(h!==qpHtml){qp.innerHTML=h;qpHtml=h;}
      if(p.any){const t=qp.firstChild,tx=`«${p.title||'…'}»`;if(t&&t.textContent!==tx)t.textContent=tx;}};
    QP.flush=()=>{if(qpRaf){cancelAnimationFrame(qpRaf);qpRun();}}; /* prima di salvare: niente lettere rimaste indietro */
    ti.addEventListener('input',()=>{if(!qpRaf)qpRaf=requestAnimationFrame(qpRun);});}
  $('#t-snz').addEventListener('click',e=>{const b=e.target.closest('[data-sz]');if(!b)return;const inp=$('#tf [name=due]');if(b.dataset.sz==='x'){inp.value='';return;}const base=new Date();base.setDate(base.getDate()+(+b.dataset.sz));inp.value=isoDay(base);});
  const read=()=>{if(QP.flush)QP.flush();const fd=new FormData($('#tf'));d.title=String(fd.get('title')||'').trim();d.urg=+fd.get('urg')||2;d.cat=fd.get('cat')===null?null:String(fd.get('cat'));d.status=String(fd.get('status')||'aperto');d.due=String(fd.get('due')||'');d.desc=String(fd.get('desc')||'');d.rep=String(fd.get('rep')||'');if(!d.rep)delete d.rep;d.time=String(fd.get('time')||'');if(!d.time)delete d.time;d.remBefore=+fd.get('remBefore')||0;if(!d.remBefore)delete d.remBefore;if(isNew&&QP.p&&QP.p.any&&QP.p.title)d.title=QP.p.title;};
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
  $('#t-cam').onchange=e=>{addFiles(e.target.files);e.target.value='';};
  if(opt.photo){const ti=$('#tf [name=title]');if(ti&&!ti.value)ti.value='Dalla foto del '+fmtDate(Date.now());addFiles([opt.photo]);setTimeout(()=>{ti.select();},50);}
  const dz=$('#t-drop');
  dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over');});dz.addEventListener('dragleave',()=>dz.classList.remove('over'));dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');addFiles(e.dataTransfer.files);});
  $('#t-att').addEventListener('click',async e=>{
    const op=e.target.closest('[data-op]');if(op){const a=d.att[+op.dataset.op];if(a&&isImg(a))photoView(d.att,d.att.filter(isImg).indexOf(a));else openAtt(a);return;}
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
    const b=body(d);if(!d.links.length)delete b.links;
    if(isNew)b.num=tNextNum();
    const prev=S.tickets.find(x=>x.id===d.id);
    /* 22 dic: salvo solo i campi cambiati qui; quelli cambiati intanto altrove (stato, passi, scadenza dal telefono) restano, prima tornavano indietro */
    if(!isNew&&prev){const cur=body(prev),js=JSON.stringify;for(const k of new Set([...Object.keys(cur),...Object.keys(b)]))if(js(b[k])===js(d0[k])&&js(cur[k])!==js(d0[k])){if(cur[k]===undefined)delete b[k];else b[k]=cur[k];}}
    if(b.status==='fatto'&&!b.doneAt)b.doneAt=Date.now();
    if(b.status!=='fatto')delete b.doneAt;
    if(b.rep&&!b.due&&isNew)b.due=isoDay();
    const nx=b.status==='fatto'&&(!prev||prev.status!=='fatto')?await spawnNext(b):null;
    if(nx)setTimeout(()=>toast(`Il prossimo (#${nx.num}) scade il ${fmtDate(nx.due)}`,'ok'),300);
    if(prev&&prev.status!==b.status)b.notes=(b.notes||[]).concat({t:Date.now(),x:`Stato: ${STAT[prev.status]||'Aperto'} → ${STAT[b.status]}`});
    b.upd=Date.now();
    if(isNew&&LOCAL&&b.time)lsSet('capri-tk-rem',String(b.remBefore||0));
    closeModal();
    if(await put('tickets/'+d.id,b))toast(isNew?`Ticket #${b.num} creato`:'Ticket salvato','ok');
  };
  const del=$('#t-del');
  if(del)del.onclick=async()=>{if(!armed(del,'Conferma eliminazione'))return;const att=d.att.map(a=>a.p);closeModal();await dropUndo('tickets/'+d.id,'Ticket eliminato');};
}

/* ================= NOTE ================= */
S.notes=[];S.nf={f:'tutte',q:'',fald:''};S.spese=[];S.abb=[];S.habits=[]; /* spese, abbonamenti e abitudini tolti (8 dic): vuoti per chi li legge ancora (categorie, riepilogo) */
const NCOL=['#22d3ee','#ffd60a','#ff4fd8','#1fe08f','#ff8a1f','#4d8dff','#a78bfa','#9a9aa3'];
function nFiltered(){
  let a=S.notes.slice();const f=S.nf;
  if(f.fald==='~')a=a.filter(n=>!n.fald);else if(f.fald)a=a.filter(n=>n.fald===f.fald); /* faldoni (16 dic): '~' = Sparsi */
  if(f.f==='pin')a=a.filter(n=>n.pin);else if(f.f==='liste')a=a.filter(n=>n.kind==='lista');
  if(f.q){const q=f.q.toLowerCase();a=a.filter(n=>[n.title,n.body,...(n.items||[]).map(i=>i.t)].join(' ').toLowerCase().includes(q));}
  return a.sort((x,y)=>(!!y.pin-!!x.pin)||(y.upd||0)-(x.upd||0));
}
/* editor semplice delle note (11 dic): grassetto, 4 grandezze, 7 colori. Il testo semplice resta in `body` (ricerca, Oggi, copia,
   ticket, notifiche, server lo usano come prima); la versione formattata sta in `rt`, ripulita da rtClean: solo <b>, <br>, <div>
   e <span class="rc-x rs-n">. Niente HTML preso così com'è: tutto il testo passa da esc(). I colori sono nomi (rc-r…) e il tema
   decide la tinta, così si leggono in chiaro e in scuro. execCommand scrive <font color="#a0000x">: i colori finti fanno da segnaposto. */
const RT_C={n:'#a00000',r:'#a00001',a:'#a00002',g:'#a00003',v:'#a00004',b:'#a00005',p:'#a00006'};
const RT_N={n:'Colore normale',r:'Rosso',a:'Arancio',g:'Giallo',v:'Verde',b:'Blu',p:'Viola'};
/* 16 dic: evidenziatore. Stesso trucco dei colori: hiliteColor scrive style="background-color: rgb(176, 0, x)" e il CSS lo traduce nel tema */
const RT_H={x:'#b00000',g:'#b00001',v:'#b00002',b:'#b00003',r:'#b00004',p:'#b00005',a:'#b00006'};
const RT_HN={x:'Nessun evidenziatore',g:'Giallo',v:'Verde',b:'Azzurro',r:'Rosa',p:'Lilla',a:'Arancio'};
const RT_HEX=Object.fromEntries(Object.entries(RT_C).map(([k,v])=>[v,k]));
const RT_HHEX=Object.fromEntries(Object.entries(RT_H).map(([k,v])=>[v,k]));
const rtHex=v=>{v=String(v||'').trim().toLowerCase();const m=v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);return m?'#'+[m[1],m[2],m[3]].map(x=>(+x).toString(16).padStart(2,'0')).join(''):v;};
let RT_PROBE=null;
function rtColor(v){const h=rtHex(v);if(RT_HEX[h])return RT_HEX[h];
  if(!RT_PROBE){RT_PROBE={};try{const w=document.createElement('span');w.className='rt';w.hidden=true;document.body.append(w);
    for(const k in RT_C){w.innerHTML=`<span class="rc-${k}"></span>`;RT_PROBE[rtHex(getComputedStyle(w.firstChild).color)]=RT_PROBE[rtHex(getComputedStyle(w.firstChild).color)]||k;}w.remove();}catch(e){}setTimeout(()=>{RT_PROBE=null;},3000);}
  return RT_PROBE[h]||'';}
const rtBg=v=>{const k=RT_HHEX[rtHex(v)];return k&&k!=='x'?k:'';};
const RT_CACHE=new Map();
function rtClean(html){
  html=String(html||'');if(RT_CACHE.has(html))return RT_CACHE.get(html);
  const doc=new DOMParser().parseFromString('<div>'+html+'</div>','text/html');
  const walk=n=>{let o='';for(const c of n.childNodes){
    if(c.nodeType===3){o+=esc(c.nodeValue.replace(/​/g,''));continue;}
    if(c.nodeType!==1)continue;const t=c.tagName;
    if(/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|NOSCRIPT|SVG|MATH|HEAD|TITLE|META|LINK|IMG|VIDEO|AUDIO|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA)$/.test(t))continue;
    if(t==='BR'){o+='<br>';continue;}
    if(t==='HR'){o+='<hr>';continue;}
    let inner=walk(c);const st=c.getAttribute('style')||'',cl=c.getAttribute('class')||'';let col='',sz='',bg='';
    const bold=t==='B'||t==='STRONG'||/font-weight\s*:\s*(bold|[6-9]00)/i.test(st);
    const ital=t==='I'||t==='EM'||/font-style\s*:\s*italic/i.test(st);
    const und=t==='U'||t==='INS'||/text-decoration[^;]*underline/i.test(st);
    const str=t==='S'||t==='STRIKE'||t==='DEL'||/text-decoration[^;]*line-through/i.test(st);
    if(t==='FONT'){if(c.getAttribute('color'))col=rtColor(c.getAttribute('color'));const z=+c.getAttribute('size');if(z)sz=z<=2?'1':z===3?'':z<=5?'3':'4';}
    const cm=st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);if(cm)col=rtColor(cm[1])||col;
    const bm=st.match(/background(?:-color)?\s*:\s*([^;]+)/i);if(bm)bg=rtBg(bm[1]);if(t==='MARK')bg=bg||'g';
    const fm=st.match(/font-size\s*:\s*([\d.]+)(px|em|rem)/i);if(fm){const r=fm[2]==='px'?+fm[1]/16:+fm[1];sz=r<.9?'1':r>=1.5?'4':r>=1.15?'3':'';}
    const ck=cl.match(/\brc-([a-z])\b/);if(ck&&RT_C[ck[1]])col=ck[1];const sk=cl.match(/\brs-([134])\b/);if(sk)sz=sk[1];const hk=cl.match(/\brb-([a-z])\b/);if(hk&&RT_H[hk[1]]&&hk[1]!=='x')bg=hk[1];
    if(inner){
      if(/^(CODE|KBD|TT|SAMP)$/.test(t))inner='<code>'+inner+'</code>';
      if(str)inner='<s>'+inner+'</s>';if(und)inner='<u>'+inner+'</u>';if(ital)inner='<i>'+inner+'</i>';if(bold)inner='<b>'+inner+'</b>';
      if(col||sz||bg)inner=`<span class="${[col&&'rc-'+col,sz&&'rs-'+sz,bg&&'rb-'+bg].filter(Boolean).join(' ')}">${inner}</span>`;
      if(t==='A'){const h=String(c.getAttribute('href')||'').trim();if(/^(https?:\/\/|mailto:|tel:)/i.test(h))inner=`<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;}}
    /* blocchi: allineamento da style="text-align" o align="…" */
    const am=(st.match(/text-align\s*:\s*(center|right|justify)/i)||[])[1]||String(c.getAttribute('align')||'').toLowerCase()||(cl.match(/\bra-([crj])\b/)||[])[1]||'';
    const al={center:'c',right:'r',justify:'j',c:'c',r:'r',j:'j'}[am.toLowerCase()]||'';const ac=al?` class="ra-${al}"`:'';
    if(t==='H1'||t==='H2')o+=`<h2${ac}>${inner}</h2>`;
    else if(/^H[3-6]$/.test(t))o+=`<h3${ac}>${inner}</h3>`;
    else if(t==='BLOCKQUOTE')o+=`<blockquote${ac}>${inner||'<br>'}</blockquote>`;
    else if(t==='UL'||t==='OL'){if(inner)o+=`<${t.toLowerCase()}>${inner}</${t.toLowerCase()}>`;}
    else if(t==='LI')o+=`<li${ac}>${inner||'<br>'}</li>`;
    else if(/^(DIV|P|PRE|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|MAIN|FIGURE|TABLE|TR|DD|DT|DL|CENTER)$/.test(t))o+=`<div${t==='CENTER'?' class="ra-c"':ac}>${inner||'<br>'}</div>`;
    else o+=inner;}
    return o;};
  const out=walk(doc.body.firstChild||doc.body);if(RT_CACHE.size>400)RT_CACHE.clear();RT_CACHE.set(html,out);return out;}
/* testo semplice da una versione ripulita: elenchi con • e 1., titoli e citazioni su righe proprie. Va in `body` (ricerca, Oggi, iPhone, server) */
function rtText(h){const doc=new DOMParser().parseFromString('<div>'+String(h||'')+'</div>','text/html');let o='';
  const nl=()=>{if(o&&!o.endsWith('\n'))o+='\n';};
  const walk=(n,ol)=>{for(const c of n.childNodes){if(c.nodeType===3){o+=c.nodeValue;continue;}if(c.nodeType!==1)continue;const t=c.tagName;
    if(t==='BR'){o+='\n';continue;}if(t==='HR'){nl();o+='———\n';continue;}
    if(t==='LI'){nl();o+=ol?(ol.i++)+'. ':'• ';walk(c,null);nl();continue;}
    if(t==='OL'){nl();walk(c,{i:1});nl();continue;}
    if(/^(DIV|H2|H3|BLOCKQUOTE|UL)$/.test(t)){nl();walk(c,null);nl();continue;}
    walk(c,ol);}};
  walk(doc.body.firstChild||doc.body,null);return o.replace(/​/g,'').replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'');}
const RT_OK=new Map(); // 16 dic: il confronto testo/formattazione usava DOMParser per ogni nota a ogni disegno; ora lo ricordo
const rtOk=n=>{if(!(n&&n.rt&&n.kind!=='lista'))return false;const k=n.rt+'\u0000'+(n.body||'');let v=RT_OK.get(k);if(v===undefined){v=rtText(rtClean(n.rt)).replace(/\s/g,'')===String(n.body||'').replace(/\s/g,'');if(RT_OK.size>500)RT_OK.clear();RT_OK.set(k,v);}return v;};
function nCard(n,mini){
  const items=n.items||[],lista=n.kind==='lista',done=items.filter(i=>i.d).length,max=mini?4:12;
  return`<div class="nt" role="button" tabindex="0" data-nid="${esc(n.id)}" style="--c:${cc(esc(n.color||NCOL[0]))}"><h3>${esc(n.title||(lista?'Lista':'Nota'))}${n.pin?'<span class="pin" title="Fissata">●</span>':''}${(n.att||[]).length?`<span class="mic" title="${n.att.length} ${plural(n.att.length,'nota vocale','note vocali')}">🎙</span>`:''}</h3>
  ${lista&&items.length?`<i class="nt-prog"><b style="width:${done/items.length*100}%"></b></i>`:''}${lista?items.map((it,i)=>({it,i})).sort((a,b)=>(a.it.d?1:0)-(b.it.d?1:0)).slice(0,max).map(({it,i})=>`<label class="ck${it.d?' done':''}" data-stop><input type="checkbox" data-ck="${i}" ${it.d?'checked':''}><span>${esc(it.t)}</span></label>`).join('')+(items.length>max?`<small style="margin-top:4px">+ altre ${items.length-max}</small>`:''):n.body?(rtOk(n)?`<div class="nt-rt rt${mini?' mini':''}">${rtClean(n.rt)}</div>`:`<p${mini?' style="-webkit-line-clamp:4"':''}>${esc(n.body)}</p>`):''}
  <small>${fmtTime(n.upd||n.created)}${lista&&items.length?` · ${done}/${items.length} fatte`:''}</small></div>`;
}
function renderNotes(){renderQuaderni();} /* 16 dic: Note e Diary sono una sezione sola, «Quaderni» (sotto, dopo il Diary) */
/* faldoni (16 dic): quaderni = macro categorie del Diary + quelle usate dalle pagine + quaderni rimasti a qualche nota. Dentro: note messe lì alla creazione + pagine della stessa categoria */
function qCats(){const cats=(cfg().dcats||[]).slice();for(const x of S.diary)if(x.cat&&!cats.some(c=>c.n===x.cat))cats.push({n:x.cat,c:x.cat==='Manuale networking'?'#3b82c4':x.cat==='Sviluppo Capri'?'var(--py)':'#9a9aa3'}); /* anche Manuale, Sviluppo Capri e categorie vecchie */
  for(const n of S.notes)if(n.fald&&!cats.some(c=>c.n===n.fald))cats.push({n:n.fald,c:'#9a9aa3'});return cats;}
function nShelf(){const sh=$('#n-shelf');if(!sh)return;const F=S.nf.fald,cats=qCats(),cn=new Map(),cd=new Map();
  for(const n of S.notes)cn.set(n.fald||'',(cn.get(n.fald||'')||0)+1);for(const x of S.diary)cd.set(x.cat||'',(cd.get(x.cat||'')||0)+1); /* conteggi in un giro solo */
  const q=(v,l,c,n,k)=>`<button type="button" class="nq qv-${k}${F===v?' on':''}" data-fald="${esc(v)}" style="--c:${cc(c)}" aria-pressed="${F===v}"><svg class="qc" aria-hidden="true"><use href="#qc-${k}"/></svg><b>${esc(l)}</b><small>${n}</small></button>`;
  sh.innerHTML=q('','Tutte','var(--cl)',S.notes.length+S.diary.length,'tutte')+q('~','Sparsi','var(--py)',(cn.get('')||0)+(cd.get('')||0),'sparsi')+cats.map(c=>q(c.n,c.n,c.c,(cn.get(c.n)||0)+(cd.get(c.n)||0),qCover(c.n))).join('');}
/* aspetto dei quaderni: copertina scelta dal nome (sempre la stessa per lo stesso quaderno) e pagina del Diary come foglio a righe con la data a margine.
   Sotto il testo: quaderno (solo fuori dal suo), tag toccabili (filtrano) e ● se fissata */
function qCover(n){if(qFoto(n))return 'f';let h=7;for(const ch of String(n))h=(h*31+ch.charCodeAt(0))%1000003;return 'abcd'[h%4];}
function qPage(x,c,noCat){const d=new Date(String(x.date||'')+'T12:00'),ok=!isNaN(d),ex=String(x.body||'').replace(/\[!\w+\]/g,'').replace(/^\s*[-*•]\s+/gm,'').replace(/^[\s|:-]+$/gm,' ').replace(/[#>*`=|_~\[\]]+/g,' ').replace(/\s+/g,' ').trim().slice(0,180),tg=dTags(x);
  const meta=[x.pin?'● fissata':'',x.cat&&!noCat?esc(x.cat):'',tg.map(t=>`<span data-tag="${esc(t)}">#${esc(t)}</span>`).join(' ')].filter(Boolean).join(' · ');
  return`<button type="button" class="q-item pagina" data-dyid="${esc(x.id)}" data-did="${esc(x.id)}" data-id="d:${esc(x.id)}"${c?` style="--c:${cc(c)}"`:''}><span class="q-date">${ok?`<b>${d.getDate()}</b>${esc(d.toLocaleDateString('it-IT',{month:'short'}))}<i>${d.getFullYear()}</i>`:''}${ok&&x.date<isoDay(new Date())?timbro(TBD.format(d).replace(/\//g,'.'),'','dy'):''}</span><span class="q-tx"><b>${esc(x.title||'Appunto')}</b>${ex?`<span>${esc(ex)}</span>`:''}${meta?`<small>${meta}</small>`:''}</span></button>`;}
/* sfoglia (grafica 17 dic): al cambio di quaderno o di mese il contenuto nuovo entra con un piccolo scivolamento; solo una classe a tempo, il CSS fa il resto */
function swAnim(el,dir){if(!el)return;el.style.setProperty('--swx',dir||0);el.classList.remove('sw-in');void el.offsetWidth;el.classList.add('sw-in');clearTimeout(el._sw);el._sw=setTimeout(()=>el.classList.remove('sw-in'),650);}
$('#n-shelf').addEventListener('click',e=>{const b=e.target.closest('[data-fald]');if(!b)return;const was=S.nf.fald;S.nf.fald=b.dataset.fald;if(S.nf.f==='leggi')S.nf.f='tutte';renderQuaderni();if(was!==S.nf.fald){swAnim($('#q-head'));swAnim($('#q-list'));}});
/* ---------- leggi dopo: articoli salvati, testo pulito con Readability, senza pubblicità ---------- */
const LT=()=>[...(CACHE.letture||new Map()).entries()].map(([id,d])=>({...d,id})).sort((a,b)=>(a.read?1:0)-(b.read?1:0)||(b.created||0)-(a.created||0));
SUBS.letture=()=>{ltExtract();if(S.view==='quaderni'&&S.nf.f==='leggi')renderNotes();const b=$('#n-leggi');if(b){const n=LT().filter(x=>!x.read&&x.status==='pronto').length;b.textContent='Da leggere'+(n?' · '+n:'');}};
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
  el.innerHTML=`<div class="rd-bar"><button class="btn ghost sm" data-r="x" type="button">‹ Indietro</button><span class="sp"></span><a class="btn ghost sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Originale</a><button class="btn ghost sm" data-r="read" type="button">${x.read?'Da leggere':'✓ Letto'}</button><button class="btn ghost sm danger" data-r="del" type="button" aria-label="Elimina">${ico('trash')}</button><i class="rd-prog"></i></div>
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
    });
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'&&document.getElementById('reader')===el){close();document.removeEventListener('keydown',k);}});
}
function toggleCk(id,i){if(NM_SAVE)NM_SAVE();/* 22 dic: la stessa nota può essere aperta nel pannello con testo non ancora salvato */const n=S.notes.find(x=>x.id===id);if(!n)return;const b=body(n);b.items=b.items||[];if(!b.items[i])return;b.items[i].d=!b.items[i].d;b.upd=Date.now();put('note/'+id,b);}
function onNoteClick(e){
  if(e.target.closest('a[href]'))return; // un collegamento nella nota si apre e basta
  const ck=e.target.closest('[data-ck]');const card=e.target.closest('[data-nid]');if(!card)return;
  if(ck){e.stopPropagation();toggleCk(card.dataset.nid,+ck.dataset.ck);return;}
  if(e.target.closest('[data-stop]'))return;
  const n=S.notes.find(x=>x.id===card.dataset.nid);if(n)noteModal(n);
}
$('#n-q').addEventListener('input',e=>{S.nf.q=e.target.value.trim();afterTyping(e,()=>renderNotes());});
$('#n-filter').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.nf.f=b.dataset.v;renderQuaderni();});
if(LOCAL){const b=$('#n-leggi');if(b)b.hidden=false;}
/* nota aperta: chi la salva se l'app va in sottofondo o si chiude */
let NM_SAVE=null,NM_CUR=null;
const bozzaClear=id=>{try{const b=JSON.parse(localStorage.getItem('capri-bozza-nota')||'null');if(b&&b.id===id)localStorage.removeItem('capri-bozza-nota');}catch(e){}};
addEventListener('pagehide',()=>{if(NM_SAVE)NM_SAVE();unsLs();});addEventListener('pageshow',e=>{if(e.persisted)try{localStorage.removeItem('capri-uns');}catch(x){}});
/* 22 dic: chi scrive in una nota o pagina aperta parte da «base» (com'era all'apertura o all'ultimo mio salvataggio). Se intanto è cambiata altrove
   (telefono e PC aperti insieme), la versione dell'altro dispositivo resta come copia «(conflitto)» invece di sparire sotto la mia */
/* scheda aperta ma senza modifiche mie, cambiata altrove: la riapro con il testo nuovo (così la copia «(conflitto)» serve solo se ho scritto anch'io) */
let ED=null;
function edFresh(coll){const e=ED;if(!e||e.coll!==coll)return;clearTimeout(e.t);e.t=setTimeout(()=>{if(ED!==e||!e.vivo())return; /* dopo, a salvataggi miei già messi in CACHE */
  const c=CACHE[coll]&&CACHE[coll].get(e.id),b=e.base();if(!c||(c.upd||0)===b.upd||txtOf(c)===b.txt||document.querySelector('.uia')||e.sporca())return;
  const box=()=>PANE.on?$('#pane-'+PANE.v):OV,y=box().scrollTop;e.apri({...clone(c),id:e.id});box().scrollTop=y;},0);}
const baseOf=x=>({upd:(x&&x.upd)||0,txt:txtOf(x||{})});
function altrove(coll,id,base,b){const c=CACHE[coll]&&CACHE[coll].get(id);if(!c||(c.upd||0)===base.upd)return;const t=txtOf(c);if(t===base.txt||t===txtOf(b))return;
  const cp={...clone(c),title:(c.title||'Senza titolo')+' (conflitto)',created:Date.now(),upd:Date.now()};delete cp.pin;put(coll+'/'+uid(),cp);toast(`«${c.title||'Senza titolo'}» era cambiata anche altrove: ho tenuto entrambe le versioni`,'err');}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&NM_SAVE)NM_SAVE();});
/* all'avvio: una bozza rimasta nel dispositivo e più nuova della nota sul tablet → proponi di recuperarla */
async function bozzaCheck(){let b;try{b=JSON.parse(localStorage.getItem('capri-bozza-nota')||'null');}catch(e){return;}if(!b||!b.d||NM_SAVE)return;
  if(Date.now()-b.at>30*864e5){localStorage.removeItem('capri-bozza-nota');return;}
  const cur=CACHE.note&&CACHE.note.get(b.id),same=cur&&JSON.stringify(body(cur))===JSON.stringify(b.d);
  if(same||(cur&&(cur.upd||0)>=b.at)||(!b.d.title&&!(b.d.body||'').trim()&&!(b.d.items||[]).length)){localStorage.removeItem('capri-bozza-nota');return;}
  const t=b.d.title||(b.d.body||'').trim().split('\n')[0].slice(0,60)||'senza titolo';
  if(!await uiConfirm(`C'è una nota non salvata (${new Date(b.at).toLocaleDateString('it-IT',{day:'numeric',month:'long'})}, ${new Date(b.at).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}): «${t}». La recupero?`)){localStorage.removeItem('capri-bozza-nota');return;}
  const data={...(cur?body(cur):{created:b.at}),...b.d,upd:Date.now()};if(await put('note/'+b.id,data)!==false){localStorage.removeItem('capri-bozza-nota');toast('Nota recuperata','ok');location.hash='#quaderni';setTimeout(()=>{const n=S.notes.find(x=>x.id===b.id);if(n)noteModal(n);},400);}}
function noteModal(n,kind,fald){
  const isNew=!n;const d=n?clone(n):{id:uid(),title:'',body:'',kind:kind||'testo',items:[],color:NCOL[0],pin:false,created:Date.now(),fald:fald!==undefined?(fald&&fald!=='~'?fald:''):qOpen()}; /* nel quaderno solo se creata dentro un quaderno (o se lo scegli), altrimenti Sparsi */
  d.items=d.items||[];if(d.kind!=='lista')d.kind='testo';d.att=d.att||[]; /* 21 dic: nota senza «kind» (dati vecchi o importati) = testo, come nell'elenco: prima si apriva senza corpo. Campi completati prima di «orig», così aprire e chiudere non la risalva */
  let orig=JSON.stringify(body(d));let deleted=false,base=baseOf(n);
  const RI=p=>`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const tb=(cmd,label,html,x='')=>`<button type="button" ${cmd} title="${label}" aria-label="${label}"${x}>${html}</button>`;
  openModal(`<div class="mh"><h2>${isNew?'Nuova nota':'Nota'}</h2><span class="nm-st" id="nm-st" aria-live="polite"></span><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="nm-doc">
   <input id="nm-title" class="nm-title" placeholder="Titolo" value="${esc(d.title)}" maxlength="140" ${isNew?'autofocus':''} aria-label="Titolo">
   <div class="seg" id="nm-kind" style="justify-self:start"><button data-v="testo" type="button">Testo</button><button data-v="lista" type="button">Lista con spunte</button></div>
   <div class="nm-txt"><div class="nm-tb rt"><div class="rt-bar" id="nm-rt" role="toolbar" aria-label="Formattazione">
     <span class="rt-g">${tb('data-cmd="undo"','Annulla (Ctrl+Z)',RI('<path d="M7 5 3 9l4 4"/><path d="M3 9h9a4.5 4.5 0 0 1 0 9h-2"/>'))}${tb('data-cmd="redo"','Ripeti (Ctrl+Y)',RI('<path d="m13 5 4 4-4 4"/><path d="M17 9H8a4.5 4.5 0 0 0 0 9h2"/>'))}</span>
     <span class="rt-g">${tb('data-pop="st"','Stile del paragrafo','<span class="rt-dd">Stile</span>')}${tb('data-pop="sz"','Grandezza del testo','<span class="rt-dd"><small>A</small>A</span>')}</span>
     <span class="rt-g">${tb('data-cmd="bold"','Grassetto (Ctrl+B)','<b>G</b>')}${tb('data-cmd="italic"','Corsivo (Ctrl+I)','<i style="font-family:var(--serif)">C</i>')}${tb('data-cmd="underline"','Sottolineato (Ctrl+U)','<u>S</u>')}${tb('data-cmd="strikeThrough"','Barrato','<s>ab</s>')}</span>
     <span class="rt-g">${tb('data-pop="co"','Colore del testo','<span class="rt-A">A<i id="nm-coi"></i></span>')}${tb('data-pop="hl"','Evidenziatore',RI('<path d="m11.5 3.5 5 5L9 16H4v-5z"/><path d="m9.5 5.5 5 5"/>'))}</span>
     <span class="rt-g">${tb('data-cmd="insertUnorderedList"','Elenco puntato (scrivi «- » a inizio riga)',RI('<circle cx="4" cy="5" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="10" r="1.3" fill="currentColor" stroke="none"/><circle cx="4" cy="15" r="1.3" fill="currentColor" stroke="none"/><path d="M8 5h9M8 10h9M8 15h9"/>'))}${tb('data-cmd="insertOrderedList"','Elenco numerato (scrivi «1. » a inizio riga)',RI('<path d="M3 3.5h1.5V8M2.8 8h3.4M3 12.5c.4-.8 2.8-.9 2.8.6 0 1.2-2.8 2.2-2.8 3.4h2.9" stroke-width="1.3"/><path d="M9 6h8M9 14h8"/>'))}${tb('data-cmd="quote"','Citazione (scrivi «> » a inizio riga)','<span class="rt-q">❝</span>')}${tb('data-pop="al"','Allineamento',RI('<path d="M3 5h14M5.5 9h9M3 13h14M5.5 17h9"/>'))}</span>
     <span class="rt-g">${tb('data-cmd="link"','Collegamento (Ctrl+K)',RI('<path d="M8.5 11.5a3.3 3.3 0 0 0 4.7 0l2.6-2.6a3.3 3.3 0 0 0-4.7-4.7L10 5.3"/><path d="M11.5 8.5a3.3 3.3 0 0 0-4.7 0l-2.6 2.6a3.3 3.3 0 0 0 4.7 4.7l1.1-1.1"/>'))}${tb('data-cmd="insertHorizontalRule"','Linea di separazione',RI('<path d="M3 10h14"/><path d="M3 5h2M3 15h2M15 5h2M15 15h2" stroke-width="1.2"/>'))}${tb('data-cmd="clear"','Pulisci formattazione',RI('<path d="M4 4h10M9 4 6 16"/><path d="m12 12 5 5M17 12l-5 5"/>'))}</span>
    </div><div class="rt-pop" id="nm-pop" hidden></div></div>
   <div id="nm-body" class="rt-ed rt" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true" data-ph="Scrivi qui… (- elenco, 1. numeri, # titolo, > citazione)" aria-label="Testo della nota">${rtOk(d)?rtClean(d.rt):esc(d.body)}</div>
   <div class="nm-wc" id="nm-wc"></div></div>
   <div id="nm-list"></div>
   <div class="f nm-q"><span>Quaderno</span><div class="nm-qr" style="display:flex;gap:8px;align-items:center"><select id="nm-fald" data-id="${esc(d.id)}" aria-label="Quaderno della nota" style="flex:1;min-width:0">${qOpts(d.fald,true)}</select><button class="btn sm ghost" id="nm-mv" type="button">Sposta in…</button></div></div>
   <div class="f"><span>Colore</span><div class="swatches">${NCOL.map(c=>`<label><input type="radio" name="nc" value="${c}" ${c===d.color?'checked':''}><i style="--c:${cc(c)}"></i></label>`).join('')}</div></div>
   <div class="nv" id="nm-voice"></div>
   <label class="f row"><input type="checkbox" id="nm-pin" ${d.pin?'checked':''}><span>Fissa in alto e nella pagina Oggi</span></label>
  </div>
  <div class="nm-tools"><button class="btn sm ghost" id="nm-tk" type="button">${ico('ticket')}Crea un ticket</button><button class="btn sm ghost" id="nm-cp" type="button">Copia testo</button><button class="btn sm ghost" id="nm-clr" type="button">Togli le spuntate</button></div>
  <div class="sec" id="nm-lk"></div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="nm-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`,{wide:true,full:true,close:()=>{clearTimeout(nmT);if(!deleted&&NM_CUR===nmAC)saveN();NM_SAVE=null;NM_CUR=null;nmAC.abort();}});
  /* salvataggio automatico (11 dic): bozza nel dispositivo a ogni tasto, salvataggio sul tablet 1,5 s dopo l'ultimo tasto e quando esci dall'app */
  /* 11 dic, correzione: gli ascoltatori stanno su DLG, che resta lo stesso per tutte le finestre. Senza toglierli, la nota chiusa
     continuava a sentire i tasti della finestra successiva e si salvava con il suo testo (note doppie, note sovrascritte).
     nmAC li toglie alla chiusura; NM_CUR dice qual è la nota aperta adesso: le altre non leggono e non salvano più niente. */
  const nmAC=new AbortController();NM_CUR=nmAC;const mine=()=>NM_CUR===nmAC&&!deleted&&!!$('#nm-title');
  let nmT=0;NM_SAVE=()=>{if(mine())saveN();};
  ED={coll:'note',id:d.id,vivo:mine,base:()=>base,sporca:()=>{read();return !!V.rec||JSON.stringify(body(d))!==orig;},apri:x=>noteModal(x)};
  /* 16 dic: Invio nel titolo porta al testo (o alla prima voce della lista) */
  $('#nm-title').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();const x=d.kind==='lista'?$('#nm-list [type=text]'):$('#nm-body');if(x)x.focus();},{signal:nmAC.signal});
  const nmSt=t=>{const e=$('#nm-st');if(e&&NM_CUR===nmAC)e.textContent=t;};
  const nmTouch=()=>{if(NM_CUR!==nmAC){nmAC.abort();return;}if(!mine())return;nmSt('Modifiche…');try{read();localStorage.setItem('capri-bozza-nota',JSON.stringify({id:d.id,at:Date.now(),d:body(d)}));}catch(e){}clearTimeout(nmT);nmT=setTimeout(()=>{if(mine())saveN();},1500);};
  const sig={signal:nmAC.signal};DLG.addEventListener('input',nmTouch,sig);DLG.addEventListener('change',nmTouch,sig);DLG.addEventListener('click',e=>{if(e.target.closest('#nm-list'))setTimeout(nmTouch,0);},sig);
  /* 16 dic: editor più completo. I comandi sono quelli del browser (execCommand), il risultato viene sempre ripulito da rtClean al salvataggio */
  {const ed=$('#nm-body'),bar=$('#nm-rt'),pop=$('#nm-pop'),tbw=DLG.querySelector('.nm-tb');let rng=null;
   const mh=DLG.querySelector('.mh');const setH=()=>{if(mh)DLG.style.setProperty('--mhh',mh.offsetHeight+'px');};setH();addEventListener('resize',setH,sig);
   const exec=(c,v)=>{try{document.execCommand('styleWithCSS',false,false);}catch(x){}try{return document.execCommand(c,false,v);}catch(x){return false;}};
   try{document.execCommand('defaultParagraphSeparator',false,'div');}catch(x){}
   const restore=()=>{ed.focus();if(rng&&ed.contains(rng.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(rng);}};
   const blockNow=()=>{try{return String(document.queryCommandValue('formatBlock')||'').toLowerCase();}catch(e){return'';}};
   const STATE=['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'];
   const upBar=()=>{const mine=document.activeElement===ed;STATE.forEach(c=>{let on=false;try{on=mine&&document.queryCommandState(c);}catch(e){}const b=bar.querySelector(`[data-cmd="${c}"]`);if(b)b.classList.toggle('on',on);});
     const q=bar.querySelector('[data-cmd="quote"]');if(q)q.classList.toggle('on',mine&&blockNow()==='blockquote');};
   /* 16 dic: conteggio parole e stato dei pulsanti NON a ogni lettera: innerText e queryCommandState costringono il browser a ricalcolare
      la pagina. Le parole si contano quando ti fermi un attimo (300 ms), i pulsanti una volta per fotogramma */
   const wc0=()=>{const o=$('#nm-wc');if(!o||!ed.isConnected)return;const t=(ed.innerText||'').trim();const w=t?t.split(/\s+/).length:0;o.textContent=w?`${w} ${w===1?'parola':'parole'} · ${t.replace(/\s/g,'').length} caratteri`:'';};wc0();
   let wcT=0,ubR=0;const wc=()=>{clearTimeout(wcT);wcT=setTimeout(wc0,300);};
   document.addEventListener('selectionchange',()=>{if(NM_CUR!==nmAC)return;const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode))rng=s.getRangeAt(0).cloneRange();
     if(!ubR)ubR=requestAnimationFrame(()=>{ubR=0;if(NM_CUR===nmAC&&ed.isConnected)upBar();});},sig);
   /* la barra non deve togliere la selezione dal testo: niente fuoco ai pulsanti */
   ['pointerdown','mousedown'].forEach(ev=>tbw.addEventListener(ev,e=>{if(e.target.closest('button'))e.preventDefault();}));
   const POP={
     st:`<button type="button" data-blk="h2" class="pp-h2">Titolo</button><button type="button" data-blk="h3" class="pp-h3">Sottotitolo</button><button type="button" data-blk="div">Testo normale</button><button type="button" data-blk="blockquote" class="pp-q">❝ Citazione</button>`,
     sz:[['2','Piccolo',12],['3','Normale',15],['5','Grande',19],['6','Molto grande',23]].map(([v,l,px])=>`<button type="button" data-rs="${v}" title="${l}" aria-label="Testo ${l.toLowerCase()}"><span style="font-size:${px}px">A</span> <small>${l}</small></button>`).join(''),
     co:Object.keys(RT_C).map(k=>`<button type="button" class="rt-dot rc-${k}" data-rc="${k}" title="${RT_N[k]}" aria-label="${RT_N[k]}"></button>`).join(''),
     hl:Object.keys(RT_H).map(k=>`<button type="button" class="rt-hl rb-${k}" data-rh="${k}" title="${RT_HN[k]}" aria-label="${RT_HN[k]}">${k==='x'?'✕':'ab'}</button>`).join(''),
     al:[['justifyLeft','A sinistra','M3 5h14M3 9h9M3 13h14M3 17h9'],['justifyCenter','Al centro','M3 5h14M5.5 9h9M3 13h14M5.5 17h9'],['justifyRight','A destra','M3 5h14M8 9h9M3 13h14M8 17h9'],['justifyFull','Giustificato','M3 5h14M3 9h14M3 13h14M3 17h14']].map(([c,l,d])=>`<button type="button" data-al="${c}" title="${l}" aria-label="${l}">${RI(`<path d="${d}"/>`)} <small>${l}</small></button>`).join('')};
   const closePop=()=>{pop.hidden=true;pop.dataset.k='';bar.querySelectorAll('[data-pop]').forEach(x=>x.classList.remove('on'));};
   const after=()=>{nmTouch();upBar();wc();};
   const addLink=async()=>{const sel=rng&&!rng.collapsed?rng.toString().trim():'';const keep=rng&&rng.cloneRange();
     let u=await uiPrompt('Indirizzo del collegamento',/^(https?:\/\/|www\.)/i.test(sel)?sel:'https://',{max:600,ok:'Inserisci'});if(u==null)return;u=u.trim();if(!u||/^https?:\/\/$/i.test(u))return;
     if(!/^(https?:\/\/|mailto:|tel:)/i.test(u))u='https://'+u.replace(/^\/+/,'');rng=keep;restore();
     if(rng&&!rng.collapsed)exec('createLink',u);else exec('insertHTML',`<a href="${esc(u)}">${esc(u)}</a>&nbsp;`);after();};
   bar.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
     if(b.dataset.pop){const k=b.dataset.pop,open=!pop.hidden&&pop.dataset.k===k;closePop();if(!open){pop.innerHTML=POP[k];pop.dataset.k=k;pop.hidden=false;b.classList.add('on');}return;}
     closePop();const c=b.dataset.cmd;if(c==='link'){await addLink();return;}
     restore();
     if(c==='clear'){exec('removeFormat');exec('unlink');if(/^(h2|h3|blockquote)$/.test(blockNow()))exec('formatBlock','div');}
     else if(c==='quote')exec('formatBlock',blockNow()==='blockquote'?'div':'blockquote');
     else exec(c);
     after();});
   pop.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;restore();
     if(b.dataset.blk)exec('formatBlock',b.dataset.blk);
     else if(b.dataset.rs)exec('fontSize',b.dataset.rs);
     else if(b.dataset.rc){exec('foreColor',RT_C[b.dataset.rc]);const i=$('#nm-coi');if(i)i.className='rc-'+b.dataset.rc;}
     else if(b.dataset.rh){if(!exec('hiliteColor',RT_H[b.dataset.rh]))exec('backColor',RT_H[b.dataset.rh]);}
     else if(b.dataset.al)exec(b.dataset.al);
     closePop();after();});
   ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();addLink();}
     else if(e.key==='Escape'&&!pop.hidden){e.stopPropagation();closePop();}
     else if(e.key==='Enter'&&!e.shiftKey&&/^(blockquote|h2|h3)$/.test(blockNow())){const s=getSelection();let b=s.anchorNode;while(b&&b!==ed&&!/^(BLOCKQUOTE|H2|H3)$/.test(b.nodeName))b=b.parentNode;
       if(b&&b!==ed&&!(b.textContent||'').trim()){e.preventDefault();exec('formatBlock','div');after();}}}); // Invio su una riga vuota esce dalla citazione
   /* scorciatoie a inizio riga: «- » o «* » elenco, «1. » numeri, «# » titolo, «## » sottotitolo, «> » citazione */
   ed.addEventListener('input',e=>{wc();if(e.inputType!=='insertText'||(e.data!==' '&&e.data!==' '))return;const s=getSelection();if(!s.rangeCount)return;
     const n=s.anchorNode,off=s.anchorOffset;if(!n||n.nodeType!==3||!ed.contains(n))return;
     const m=n.nodeValue.slice(0,off).match(/^[\s ]*(-|\*|•|1[.)]|#{1,2}|>)[\s ]$/);if(!m)return;
     for(let p=n;p&&p!==ed;p=p.parentNode){if(/^(DIV|LI|H2|H3|BLOCKQUOTE|P)$/.test(p.nodeName))break;let q=p.previousSibling;while(q){if((q.textContent||'').trim()||q.nodeName==='BR')return;q=q.previousSibling;}}
     if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('li'))return;
     /* prima trasformo la riga (con il segno ancora dentro, così il cursore resta lì), poi tolgo il segno con un «cancella» annullabile */
     const k=m[1],len=m[0].length;if(k==='#')exec('formatBlock','h2');else if(k==='##')exec('formatBlock','h3');else if(k==='>')exec('formatBlock','blockquote');else exec(/^1/.test(k)?'insertOrderedList':'insertUnorderedList');
     const s2=getSelection();let blk=s2.anchorNode;while(blk&&blk!==ed&&!/^(DIV|LI|H2|H3|BLOCKQUOTE|P)$/.test(blk.nodeName))blk=blk.parentNode;
     const tw=document.createTreeWalker(blk&&blk!==ed?blk:ed,NodeFilter.SHOW_TEXT);let t0=tw.nextNode();while(t0&&!t0.nodeValue.length)t0=tw.nextNode();
     if(t0&&/^[\s\u00a0]*(-|\*|•|1[.)]|#{1,2}|>)[\s\u00a0]/.test(t0.nodeValue)){const r=document.createRange();r.setStart(t0,0);r.setEnd(t0,Math.min(len,t0.nodeValue.length));s2.removeAllRanges();s2.addRange(r);exec('delete');}
     after();});
   /* incollando arriva solo il testo: niente immagini, link o stili di altri siti */
   ed.addEventListener('paste',e=>{const t=e.clipboardData&&e.clipboardData.getData('text/plain');if(t==null)return;e.preventDefault();document.execCommand('insertText',false,t);});
   ed.addEventListener('drop',e=>{const t=e.dataTransfer&&e.dataTransfer.getData('text/plain');e.preventDefault();if(t)document.execCommand('insertText',false,t);});}
  const noteText=()=>{read();return (d.title?d.title+'\n\n':'')+(d.kind==='lista'?d.items.map(i=>(i.d?'☑ ':'☐ ')+i.t).join('\n'):d.body);};
  $('#nm-cp').onclick=()=>copyText(noteText());
  $('#nm-clr').onclick=()=>{read();const n0=d.items.length;d.items=d.items.filter(i=>!i.d);if(!d.items.length)d.items=[{t:'',d:false}];drawList();toast(`${n0-d.items.filter(i=>i.t).length} ${plural(n0-d.items.filter(i=>i.t).length,'elemento tolto','elementi tolti')}`,'ok');};
  $('#nm-tk').onclick=()=>{read();const p=parseQuick(d.title||'',cfg().tcats);const desc=d.kind==='lista'?d.items.filter(i=>!i.d).map(i=>'- '+i.t).join('\n'):d.body;const sub=d.kind==='lista'?d.items.filter(i=>!i.d).map(i=>({x:i.t,ok:false})):[];
    closeModal();ticketModal(null,{links:[{c:'note',id:d.id}]});setTimeout(()=>{const f=$('#tf');if(!f)return;const ti=f.querySelector('[name=title]');ti.value=d.title||'Dalla nota';ti.dispatchEvent(new Event('input'));f.querySelector('[name=desc]').value=desc;if(sub.length){const inp=$('#t-subin');sub.forEach(x=>{inp.value=x.x;$('#t-subadd').click();});}},60);};
  lkBack($('#nm-lk'),'note',d.id,()=>{if(mine())saveN();});
  const syncTools=()=>{$('#nm-clr').hidden=d.kind!=='lista';};syncTools();$('#nm-kind').addEventListener('click',()=>setTimeout(syncTools,0));
  const read=()=>{d.title=$('#nm-title').value.trim();const ed=$('#nm-body');if(d.kind==='lista'){delete d.rt;}else{const h=rtClean(ed.innerHTML);d.body=rtText(h);if(/<(?!\/?(div|br)>)/.test(h))d.rt=h;else delete d.rt;}d.color=(DLG.querySelector('[name=nc]:checked')||{}).value||d.color;d.pin=$('#nm-pin').checked;{const q=$('#nm-fald');if(q&&(q.value||d.fald))d.fald=q.value;}
    d.items=$$('#nm-list .cl-row').map(r=>({t:r.querySelector('[type=text]').value.trim(),d:r.querySelector('[type=checkbox]').checked})).filter(i=>i.t);};
  const drawList=()=>{$('#nm-list').innerHTML=d.items.map((it,i)=>`<div class="cl-row"><input type="checkbox" ${it.d?'checked':''} aria-label="Fatto"><input type="text" value="${esc(it.t)}" placeholder="Elemento"><button class="btn sm ghost" data-rm="${i}" type="button" aria-label="Rimuovi">×</button></div>`).join('')+`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" id="nm-add" type="button">${ico('plus')}Aggiungi elemento</button>${d.items.some(i=>i.d)?'<button class="btn ghost sm" id="nm-clean" type="button">Togli quelli fatti</button>':''}</div>`;};
  const setKind=k=>{if(d.kind!==k){read();if(k==='lista'&&!d.items.length&&d.body.trim()){d.items=d.body.split('\n').map(t=>t.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).map(t=>({t,d:false}));d.body='';delete d.rt;$('#nm-body').innerHTML='';}
      else if(k==='testo'&&!d.body.trim()&&d.items.length){d.body=d.items.map(i=>'- '+i.t).join('\n');d.items=[];$('#nm-body').textContent=d.body;}}
    d.kind=k;$$('#nm-kind button').forEach(b=>b.classList.toggle('on',b.dataset.v===k));$('.nm-txt').hidden=k!=='testo';$('#nm-list').hidden=k!=='lista';if(k==='lista'){if(!d.items.length)d.items=[{t:'',d:false}];drawList();}};
  setKind(d.kind);
  /* note vocali: registrate dal microfono, salvate come allegati della nota */
  d.att=d.att||[];const V={rec:null,chunks:[],t0:0,iv:0,busy:false};
  const drawV=async()=>{const el=$('#nm-voice');if(!el)return;const can=!!(navigator.mediaDevices&&window.MediaRecorder&&isSecureContext);
    el.innerHTML=`${d.att.map((a,i)=>`<div class="nv-row"><audio controls preload="none" data-va="${i}"></audio><button class="btn sm ghost" data-vr="${i}" type="button" aria-label="Elimina registrazione">×</button></div>`).join('')}
      ${can?`<div><button class="btn sm nv-rec${V.rec?' on':''}" id="nm-rec" type="button">${ico('mic')}${V.rec?'Ferma ('+Math.round((Date.now()-V.t0)/1000)+' s)':V.busy?'Salvo…':'Registra una nota vocale'}</button></div>`:(d.att.length?'':'<p class="mini" style="margin:0">Le note vocali si registrano dall\'indirizzo con il lucchetto (Tailscale).</p>')}`;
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
    const js=JSON.stringify(b);if(js===orig){bozzaClear(d.id);if(!isNew||b.title||b.body)nmSt('Salvato ✓');return;}
    orig=js;b.upd=Date.now();altrove('note',d.id,base,b);base=baseOf(b);nmSt('Salvo…');put('note/'+d.id,b).then(ok=>{if(ok!==false){bozzaClear(d.id);nmSt('Salvato ✓ '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}));}else nmSt('Salvata nel dispositivo, invio appena possibile');});
  }
  const del=$('#nm-del');if(del)del.onclick=async()=>{if(!armed(del))return;deleted=true;if(!calm()){DLG.classList.add('tp-crum');await new Promise(r=>setTimeout(r,320));}closeModal();await dropUndo('note/'+d.id,'Nota eliminata');};
  $('#nm-mv').onclick=async()=>{const s=$('#nm-fald');const v=await qPick('Sposta la nota in…',s.value);if(v==null||!s.isConnected||v===s.value)return;qSetSel(s,v);toast(`Nota in «${v||'Sparsi'}»`,'ok');};
}
/* ---------- Quaderni: creare e spostare (16 dic) ----------
   Regola di Nico: una nota entra in un quaderno solo se lo scegli quando la crei (o la sposti dopo), altrimenti resta in «Sparsi».
   I dati non cambiano raccolta: la nota ha il campo `fald`, la pagina del Diary il campo `cat`. */
const qOpen=()=>(S.view==='quaderni'||S.view==='note')&&S.nf.fald&&S.nf.fald!=='~'?S.nf.fald:''; /* quaderno aperto adesso, solo se sei nella sezione */
function qBooks(){const L=(cfg().dcats||[]).map(c=>({n:c.n,c:c.c})),add=(n,c)=>{if(n&&!L.some(x=>x.n===n))L.push({n,c});};
  for(const x of S.diary)add(x.cat,x.cat===MAN_CAT?'#3b82c4':x.cat===DEV_CAT?'var(--py)':'#9a9aa3');for(const n of S.notes)add(n.fald,'#9a9aa3');return L;}
function qOpts(cur,sparsi){const L=qBooks();if(cur&&!L.some(c=>c.n===cur))L.push({n:cur});
  return (sparsi?`<option value=""${cur?'':' selected'}>Sparsi</option>`:'')+L.map(c=>`<option value="${esc(c.n)}"${c.n===cur?' selected':''}>${esc(c.n)}</option>`).join('');}
/* nel modulo aperto: cambia la scelta e avvisa con «change», così il salvataggio automatico della nota fa il resto */
function qSetSel(s,v){if(![...s.options].some(o=>o.value===v)){const o=document.createElement('option');o.value=v;o.textContent=v;s.append(o);}s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));}
function qSetCat(v){const r=[...DLG.querySelectorAll('[name=dcat]')].find(x=>x.value===v);if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));}}
/* scelta del quaderno in una finestrella sopra a tutto (anche sopra il modulo della nota, che resta aperto sotto) */
function qPick(msg,cur,{sparsi=true}={}){return new Promise(res=>{const t0=Date.now(),w=document.createElement('div');w.className='uia';
  const row=(v,l,c)=>`<button type="button" class="rowi${v===cur?' on':''}" data-qv="${esc(v)}" style="--c:${cc(c)}"${v===cur?' aria-current="true"':''}><span class="dot"></span><span class="t">${esc(l)}</span><span class="s">${v===cur?'qui adesso':''}</span></button>`;
  w.innerHTML=`<div class="uia-b" role="dialog" aria-modal="true" aria-label="${esc(msg)}"><p>${esc(msg)}</p><div class="rows" style="max-height:min(55vh,420px);overflow:auto">${(sparsi?row('','Sparsi','#9a9aa3'):'')+qBooks().map(c=>row(c.n,c.n,c.c)).join('')}</div><div class="uia-f"><button class="btn ghost" data-qx type="button">Annulla</button></div></div>`;
  document.body.append(w);try{const s=getSelection();if(s)s.removeAllRanges();}catch(e){}
  setTimeout(()=>{const b=w.querySelector('[aria-current]')||w.querySelector('[data-qv]');if(b)b.focus({preventScroll:true});},40);
  const done=v=>{w.classList.add('out');setTimeout(()=>w.remove(),220);document.removeEventListener('keydown',kd,true);res(v);};
  const kd=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();done(null);}};document.addEventListener('keydown',kd,true);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-qv]');if(b)done(b.dataset.qv);else if(e.target.closest('[data-qx]')||(e.target===w&&Date.now()-t0>600))done(null);});});}
/* qNew: kind 'testo' | 'lista' | 'pagina'; fald = nome del quaderno ('' o '~' = Sparsi per le note, ultima categoria per le pagine) */
function qNew(kind,fald){const f=fald&&fald!=='~'?fald:'';if(kind==='fotobook')return fotoBook();if(kind==='uscita'||kind==='visita'||(kind==='pagina'&&qFoto(f)))return fotoModal(null,f||undefined,kind==='visita');if(kind==='pagina')return diaryModal(null,f||undefined);return noteModal(null,kind==='lista'?'lista':'testo',f);}
/* qMove: tipo 'nota' | 'pagina'; fald '' o '~' = Sparsi (per una pagina: senza quaderno). Con «Annulla» nell'avviso */
function qMove(tipo,id,fald){const v=fald&&fald!=='~'?fald:'',nota=tipo==='nota'||tipo==='note';
  if(!OV.hidden){const s=nota?$('#nm-fald'):$('#dm-cat');if(s&&s.dataset.id===id){if(nota)qSetSel(s,v);else if(v)qSetCat(v);return Promise.resolve(true);}} /* è aperta nel modulo: cambia lì, salva lui */
  const x=nota?S.notes.find(n=>n.id===id):S.diary.find(n=>n.id===id);if(!x)return Promise.resolve(false);
  const k=nota?'fald':'cat',old=x[k]||'';if(old===v)return Promise.resolve(true);
  const b=body(x);b[k]=v;b.upd=Date.now(); /* upd: il server non rimette al suo posto una pagina del Manuale o dello Sviluppo spostata da Nico */
  const p=put((nota?'note/':'diary/')+id,b);toast(`${nota?'Nota':'Pagina'} in «${v||(nota?'Sparsi':'nessun quaderno')}»`,'ok',{label:'Annulla',fn:()=>qMove(tipo,id,old)});return p;}
async function qMoveAsk(tipo,id){const nota=tipo==='nota'||tipo==='note',x=nota?S.notes.find(n=>n.id===id):S.diary.find(n=>n.id===id);if(!x)return false;
  const t=String(x.title||(nota?(x.body||'').trim().split('\n')[0]:'')||(nota?'Nota':'Pagina')).slice(0,40);
  const v=await qPick(`Sposta «${t}» in…`,nota?(x.fald||''):(x.cat||''),{sparsi:nota});if(v==null)return false;return qMove(tipo,id,v);}
/* «+» della sezione: Nota / Lista / Pagina, nel quaderno aperto */
function qAdd(fald){const f=fald===undefined?(S.nf.fald||''):fald,real=f&&f!=='~'?f:'',pg=real||(c=>c&&cfg().dcats.some(y=>y.n===c)?c:'')(lsGet('capri-dy-cat'));
  openModal(`<div class="mh"><h2>${real?`Nuovo in «${esc(real)}»`:'Nuovo'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="quick">
    <button style="--c:var(--nt)" data-qk="testo" type="button">${ico('note')}Nota<span>${real?'Un appunto in questo quaderno':'Un appunto veloce, in Sparsi'}</span></button>
    <button style="--c:var(--nt)" data-qk="lista" type="button">${ico('note')}Lista<span>Con le spunte${real?'':', in Sparsi'}</span></button>
    ${qFoto(real)?`<button style="--c:var(--dy)" data-qk="uscita" type="button">${ico('book')}Uscita<span>Un posto fotografato: foto, luce, sensazione</span></button>
    <button style="--c:var(--dy)" data-qk="visita" type="button">${ico('check')}Posto da visitare<span>Da spuntare quando ci sei stato</span></button>`:`<button style="--c:var(--dy)" data-qk="pagina" type="button">${ico('book')}Pagina<span>${pg?`Nel quaderno «${esc(pg)}»`:'Una cosa imparata, con data e tag'}</span></button>`}
    ${(cfg().dcats||[]).some(c=>c.foto)?'':`<button style="--c:var(--gry)" data-qk="fotobook" type="button">${ico('book')}Quaderno fotografico<span>Spazi liminali: uscite con foto e posti da visitare</span></button>`}
  </div>`);
  DLG.querySelector('.quick').addEventListener('click',e=>{const b=e.target.closest('[data-qk]');if(!b)return;closeModal();qNew(b.dataset.qk,real);});}
/* ===== 17 dic: quaderno fotografico degli spazi liminali. È un quaderno del Diary con foto:true in config.dcats (copertina qc-f).
   Ogni uscita è una pagina del diary con le foto in att e i dati in foto:{ora,luce,luogo,lat,lng}; i «Posti da visitare» sono pagine dello stesso
   quaderno con foto:{visita:true,fatto}. Nessuna raccolta nuova e nessuna mappa caricata da fuori: solo un link «Apri in Mappe». ===== */
const FO_LUCE=['alba','giorno','tramonto','sera','notte','nebbia','pioggia','luce artificiale'],FO={foc:0};
function qFoto(n){return!!n&&(cfg().dcats||[]).some(c=>c.n===n&&c.foto);}
const foPos=f=>f&&typeof f.lat==='number'&&typeof f.lng==='number'?`${f.lat}, ${f.lng}`:'';
const foMaps=f=>{const q=foPos(f)||(f&&f.luogo)||'';return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):'';};
/* foto delle pagine: indirizzi chiesti tutti insieme e messi nelle <img data-p> ancora vuote */
function foUrls(root){if(!root||!SB)return;const need=new Set();
  for(const i of root.querySelectorAll('img[data-p]')){if(i.getAttribute('src'))continue;const c=URLS.get(i.dataset.p);if(c&&c.url&&c.exp>Date.now())i.src=c.url;else need.add(i.dataset.p);}
  if(!need.size)return;SB.storage.from(BUCKET).createSignedUrls([...need],3600).then(({data})=>{for(const d of data||[]){if(!d||!d.signedUrl||!d.path)continue;URLS.set(d.path,{url:d.signedUrl,exp:Date.now()+3300e3});
    for(const i of root.querySelectorAll('img[data-p]'))if(i.dataset.p===d.path&&!i.getAttribute('src'))i.src=d.signedUrl;}}).catch(()=>{});}
/* barra del quaderno fotografico (sopra l'elenco): Provino | Da visitare | Elenco, e per il provino l'aspetto delle foto */
function fotoBar(on){const b=$('#fo-bar');if(!b)return'';if(!on){b.hidden=true;b.innerHTML='';return'';}
  const t=lsGet('capri-fo-tab')||'album',m=lsGet('capri-fo-look')||'bn',seg=(id,k,L,v)=>`<div class="seg" id="${id}">${L.map(([x,l])=>`<button type="button" data-${k}="${x}" class="${v===x?'on':''}" aria-pressed="${v===x}">${l}</button>`).join('')}</div>`;
  b.hidden=false;b.innerHTML=seg('fo-tab','fot',[['album','Provino'],['visita','Da visitare'],['tutto','Elenco']],t)+(t==='album'?seg('fo-look','fol',[['bn','B/N'],['ret','Retino'],['col','Colore']],m):'')
    +`<button class="btn pri sm" type="button" data-foadd="${t==='visita'?'visita':'uscita'}">${ico('plus')}${t==='visita'?'Posto':'Uscita'}</button>`;return t;}
function foAlbum(g){const F=S.nf.fald,look=lsGet('capri-fo-look')||'bn';
  const L=S.diary.filter(x=>x.cat===F&&!(x.foto&&x.foto.visita)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String((b.foto||{}).ora||'').localeCompare(String((a.foto||{}).ora||''))||(b.created||0)-(a.created||0));
  if(!L.length){g.innerHTML=`<div class="empty">${emptyBot('note')}<b>Nessuna uscita, per ora</b>Ogni pagina di questo quaderno è un posto: foto, luce, sensazione e dove si trova.<button class="btn pri sm" type="button" data-foadd="uscita">Nuova uscita</button></div>`;return;}
  g.innerHTML=`<div class="fo-sheet fo-${look}">${L.map((x,i)=>{const im=(x.att||[]).filter(isImg),a=im[0],fo=x.foto||{},d=new Date(String(x.date||'')+'T12:00');
    const sub=[isNaN(d)?'':d.toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'numeric'}),fo.ora||'',fo.luce||''].filter(Boolean).map(esc).join(' · ');
    return`<button type="button" class="fo-fr" data-did="${esc(x.id)}"><span class="fo-ph">${a?`<img data-p="${esc(a.p)}" alt="${esc(x.title||'Foto')}" loading="lazy">`:'<i>senza foto</i>'}${im.length>1?`<em>+${im.length-1}</em>`:''}</span><span class="fo-n">${String(L.length-i).padStart(2,'0')}A</span><b>${esc(x.title||'Senza nome')}</b>${sub?`<small>${sub}</small>`:''}</button>`;}).join('')}</div>`;
  foUrls(g);}
function foVisita(g){const F=S.nf.fald,L=S.diary.filter(x=>x.cat===F&&x.foto&&x.foto.visita).sort((a,b)=>(a.foto.fatto?1:0)-(b.foto.fatto?1:0)||(b.created||0)-(a.created||0));
  g.innerHTML=`<div class="fo-add"><input id="fo-new" placeholder="Un posto da vedere: es. sottopasso della stazione" aria-label="Nuovo posto da visitare" maxlength="160"><button class="btn" type="button" id="fo-go">${ico('plus')}Aggiungi</button></div>
  <div class="fo-vis">${L.length?L.map(x=>{const fo=x.foto,mp=foMaps(fo),w=fo.luogo||foPos(fo);
    return`<div class="fo-v${fo.fatto?' done':''}"><input type="checkbox" data-fock="${esc(x.id)}" ${fo.fatto?'checked':''} aria-label="Visitato: ${esc(x.title||'posto')}"><button type="button" class="fo-vt" data-did="${esc(x.id)}"><b>${esc(x.title||'Posto')}</b>${x.body?`<span>${esc(String(x.body).slice(0,160))}</span>`:''}${w?`<small>${esc(w)}</small>`:''}</button>${mp?`<a class="btn ghost sm" href="${esc(mp)}" target="_blank" rel="noopener">Apri in Mappe</a>`:''}</div>`;}).join(''):'<p class="mini">Nessun posto in lista. Scrivi qui sopra un posto che vuoi fotografare.</p>'}</div>`;
  const go=()=>{const i=$('#fo-new'),t=i.value.trim();if(!t)return;i.value='';FO.foc=1;const now=Date.now();put('diary/'+uid(),{title:t,body:'',cat:F,tags:[],date:isoDay(),pin:false,created:now,upd:now,foto:{visita:true,fatto:false}});};
  $('#fo-go').onclick=go;$('#fo-new').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}});
  if(FO.foc){FO.foc=0;$('#fo-new').focus();}}
$('#fo-bar').addEventListener('click',e=>{const t=e.target.closest('[data-fot]'),l=e.target.closest('[data-fol]'),a=e.target.closest('[data-foadd]');
  if(a){fotoModal(null,S.nf.fald,a.dataset.foadd==='visita');return;}
  if(t){lsSet('capri-fo-tab',t.dataset.fot);renderQuaderni();swAnim($('#q-list'));}
  else if(l){lsSet('capri-fo-look',l.dataset.fol);const s=$('.fo-sheet');if(s)s.className='fo-sheet fo-'+l.dataset.fol;fotoBar(true);}});
$('#q-list').addEventListener('change',e=>{const c=e.target.closest('[data-fock]');if(!c)return;const x=S.diary.find(y=>y.id===c.dataset.fock);if(!x)return;
  const b=body(x);b.foto={...(b.foto||{}),fatto:c.checked};b.upd=Date.now();put('diary/'+x.id,b);});
/* «+ Quaderno fotografico»: crea il quaderno (una volta) e lo apre */
async function fotoBook(){const name='Spazi liminali',L=(cfg().dcats||[]).slice();let n=name,k=2;while(L.some(c=>c.n===n&&!c.foto))n=`${name} ${k++}`;
  if(!L.some(c=>c.n===n)){L.push({n,c:'#6f7a86',foto:true});await put('config/main',{...(S.cfg||{}),...cfg(),dcats:L});}
  S.nf.fald=n;S.nf.f='tutte';lsSet('capri-fo-tab','album');renderQuaderni();swAnim($('#q-head'));swAnim($('#q-list'));}
/* scheda di un'uscita (o di un posto da visitare): foto, nome, data e ora, luce, sensazione, posizione. Si salva da sola alla chiusura e a ogni foto caricata */
function fotoModal(x,cat,visita){const isNew=!x;
  const d=x?clone(x):{id:uid(),title:'',body:'',cat:cat||((cfg().dcats||[]).find(c=>c.foto)||{}).n||'',tags:[],date:isoDay(),pin:false,created:Date.now(),foto:visita?{visita:true,fatto:false}:{ora:new Date().toTimeString().slice(0,5),luce:''}};
  d.foto={...(d.foto||{})};d.att=(d.att||[]).slice();d.tags=d.tags||[];const vis=!!d.foto.visita;let last=JSON.stringify(body(d)),deleted=false,open=true,busy=0,made=!isNew,base=baseOf(x);const gone=[];
  openModal(`<div class="mh"><h2>${vis?(isNew?'Nuovo posto da visitare':'Posto da visitare'):(isNew?'Nuova uscita':'Uscita')}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="fo-form">
    <input id="fo-title" placeholder="${vis?'Dove vuoi andare?':'Nome del posto. Es. Parcheggio vuoto dietro al centro commerciale'}" value="${esc(d.title)}" maxlength="160" style="font-size:20px;font-weight:700" aria-label="Nome del posto" ${isNew?'autofocus':''}>
    ${vis?`<label class="f row"><input type="checkbox" id="fo-done" ${d.foto.fatto?'checked':''}><span>Ci sono stato</span></label>`:`
    <div class="sec"><div class="sh"><h3>Foto</h3><span class="att-btns"><label class="btn ghost sm" title="Scatta una foto con la fotocamera"><span aria-hidden="true">📷</span><input type="file" accept="image/*" capture="environment" hidden id="fo-cam">Scatta</label><label class="btn ghost sm">${ico('clip')}<input type="file" accept="image/*" multiple hidden id="fo-file">Scegli foto</label></span></div><div class="fo-pics" id="fo-pics"></div></div>
    <div class="form"><label class="f"><span>Data</span><input type="date" id="fo-date" value="${esc(d.date||isoDay())}"></label><label class="f"><span>Ora</span><input type="time" id="fo-ora" value="${esc(d.foto.ora||'')}"></label></div>
    <div class="f"><span>Luce</span><div class="chips" id="fo-luce">${FO_LUCE.map(l=>`<label style="--c:var(--gry)"><input type="radio" name="foluce" value="${l}" ${d.foto.luce===l?'checked':''}><b>${l}</b></label>`).join('')}</div></div>`}
    <label class="f"><span>${vis?'Nota':'Sensazione'}</span><textarea id="fo-body" rows="${vis?3:5}" placeholder="${vis?'Perché ti attira, quando andarci, con che luce…':'Cosa si sentiva lì: silenzio, ronzio delle luci, déjà vu…'}">${esc(d.body)}</textarea></label>
    <div class="f"><span>Posizione</span><div class="fo-pos"><input id="fo-luogo" placeholder="Luogo, scritto a mano" value="${esc(d.foto.luogo||'')}" maxlength="120" aria-label="Luogo"><input id="fo-ll" placeholder="Coordinate: 43.82, 7.78" value="${esc(foPos(d.foto))}" inputmode="decimal" aria-label="Coordinate"><button class="btn ghost sm" type="button" id="fo-gps">📍 Qui</button><a class="btn ghost sm" id="fo-map" target="_blank" rel="noopener" hidden>Apri in Mappe</a></div></div>
  </div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="fo-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`,{wide:true,close:()=>{if(!deleted)save();open=false;if(NM_SAVE===sv)NM_SAVE=null;}});
  const sv=()=>{if(open&&$('#fo-title'))save();};NM_SAVE=sv;
  const ll=()=>{const m=String($('#fo-ll').value).match(/(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)/);if(!m)return null;const a=+m[1].replace(',','.'),b=+m[2].replace(',','.');return Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null;};
  const read=()=>{if(!open||!$('#fo-title'))return;const f=d.foto;d.title=$('#fo-title').value.trim();d.body=$('#fo-body').value;f.luogo=$('#fo-luogo').value.trim();if(!f.luogo)delete f.luogo;
    const p=ll();if(p){f.lat=p[0];f.lng=p[1];}else{delete f.lat;delete f.lng;}
    if(vis)f.fatto=$('#fo-done').checked;else{d.date=$('#fo-date').value||isoDay();f.ora=$('#fo-ora').value||'';f.luce=(DLG.querySelector('[name=foluce]:checked')||{}).value||'';}};
  function save(){if(deleted)return;read();const b=body(d);if(!made&&!b.title&&!b.body.trim()&&!b.att.length)return;const j=JSON.stringify(b);if(j===last)return;last=j;b.upd=Date.now();
    const first=!made;made=true;const rm=gone.splice(0);altrove('diary',d.id,base,b);base=baseOf(b);put('diary/'+d.id,b).then(ok=>{if(ok&&rm.length)removeStored(rm);if(ok&&first)toast(vis?'Posto aggiunto':'Uscita salvata','ok');});}
  const upMap=()=>{const a=$('#fo-map');if(!a)return;const p=ll(),u=foMaps(p?{lat:p[0],lng:p[1]}:{luogo:$('#fo-luogo').value.trim()});a.hidden=!u;if(u)a.href=u;};
  ['input','change'].forEach(ev=>{$('#fo-ll').addEventListener(ev,upMap);$('#fo-luogo').addEventListener(ev,upMap);});upMap();
  $('#fo-gps').onclick=()=>{if(!navigator.geolocation){toast('Posizione non disponibile su questo browser','err');return;}const b=$('#fo-gps');b.disabled=true;
    navigator.geolocation.getCurrentPosition(p=>{b.disabled=false;if(!open)return;$('#fo-ll').value=`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`;upMap();toast('Posizione presa','ok');},
      ()=>{b.disabled=false;toast('Posizione non concessa: scrivila a mano','err');},{timeout:15000,enableHighAccuracy:true,maximumAge:60000});};
  $('#fo-title').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#fo-body').focus();}});
  const del=$('#fo-del');if(del)del.onclick=async()=>{if(!armed(del))return;deleted=true;closeModal();await dropUndo('diary/'+d.id,vis?'Posto tolto':'Uscita eliminata');};
  if(vis)return;
  const pics=()=>{const w=open&&$('#fo-pics');if(!w)return;const im=d.att.filter(isImg);
    w.innerHTML=im.map((a,i)=>`<span class="fo-pic"><button type="button" data-fov="${i}" aria-label="Guarda la foto"><img data-p="${esc(a.p)}" alt=""></button><button type="button" class="fo-rm" data-form="${i}" aria-label="Togli la foto">×</button></span>`).join('')
      +(busy?`<span class="fo-pic fo-up">carico ${busy}…</span>`:'')+(!im.length&&!busy?'<p class="mini" style="margin:0">Nessuna foto: scattala adesso o sceglila dalla galleria.</p>':'');foUrls(w);};
  pics();
  const add=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){if(!/^image\//.test(f.type||'')){toast(`${f.name}: non è una foto`,'err');continue;}busy++;pics();
      try{d.att.push(await uploadFile(f));}catch(er){toast('Foto non caricata: '+errMsg(er),'err');}busy--;pics();save();}};
  $('#fo-cam').addEventListener('change',add);$('#fo-file').addEventListener('change',add);
  $('#fo-pics').addEventListener('click',e=>{const im=d.att.filter(isImg),v=e.target.closest('[data-fov]'),r=e.target.closest('[data-form]');
    if(v)photoView(im,+v.dataset.fov);else if(r){const a=im[+r.dataset.form];if(!a)return;d.att.splice(d.att.indexOf(a),1);gone.push(a.p);pics();}});
}
/* spostare dalla scheda: pressione lunga col dito o tasto destro su una nota o una pagina; oppure un pulsante con data-qmove="nota:ID" / "pagina:ID" */
{const LP={t:0,at:0,x:0,y:0,sw:0};
 const card=e=>{const c=e.target.closest&&e.target.closest('[data-nid],[data-did],[data-dyid]');return c&&!c.closest('#dlg,.uia')?c:null;};
 const ask=c=>c.dataset.nid?qMoveAsk('nota',c.dataset.nid):qMoveAsk('pagina',c.dataset.did||c.dataset.dyid);
 const stop=()=>{clearTimeout(LP.t);LP.t=0;};
 document.addEventListener('pointerdown',e=>{stop();if(e.pointerType!=='touch')return;const c=card(e);if(!c)return;LP.x=e.clientX;LP.y=e.clientY;
   LP.t=setTimeout(()=>{LP.t=0;if(Date.now()-LP.at<1500)return;LP.at=LP.sw=Date.now();try{navigator.vibrate&&navigator.vibrate(12);}catch(_){}ask(c);},520);},{passive:true});
 document.addEventListener('pointermove',e=>{if(LP.t&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>10)stop();},{passive:true});
 document.addEventListener('pointerup',stop,{passive:true});document.addEventListener('pointercancel',stop,{passive:true});addEventListener('scroll',stop,{passive:true,capture:true});
 /* il tocco lungo non deve anche aprire la nota quando alzi il dito */
 document.addEventListener('click',e=>{if(LP.sw&&Date.now()-LP.sw<900&&!e.target.closest('.uia')){LP.sw=0;e.preventDefault();e.stopPropagation();}},true);
 document.addEventListener('contextmenu',e=>{const c=card(e);if(!c)return;e.preventDefault();if(Date.now()-LP.at<1500)return;LP.at=Date.now();ask(c);});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-qmove]');if(!b)return;e.preventDefault();e.stopPropagation();const v=b.dataset.qmove,i=v.indexOf(':');qMoveAsk(v.slice(0,i),v.slice(i+1));},true);}
/* ---------- modalità Focus: un ticket, un timer da 25 minuti, niente distrazioni ---------- */
function focusMode(t){
  const F={left:25*60,run:false,brk:false,iv:0,rounds:0};const d=clone(t);d.sub=d.sub||[];
  const el=document.createElement('div');el.className='focus';el.id='focus';document.body.appendChild(el);document.body.classList.add('lock');
  const draw=()=>{const m=String(Math.floor(F.left/60)).padStart(2,'0'),s=String(F.left%60).padStart(2,'0');
    el.innerHTML=`<div class="focus-in"><p class="cp-line" style="margin:0">${F.brk?'Pausa':'Concentrazione'} · giro ${F.rounds+1}</p><div class="focus-t">${esc(d.title||'Senza titolo')}</div>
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
  <div id="fs-res"><p class="mini" style="margin-top:12px">Scrivi almeno due lettere.</p></div>`,{wide:true});
  // anche sul telefono: chi apre la ricerca vuole scrivere. Il focus va dato subito, dentro il tocco, altrimenti iPhone non apre la tastiera
  try{$('#fs-q').focus({preventScroll:true});}catch(e){}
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
/* ---------- un anno fa oggi ---------- */
function yearAgo(){const t=isoDay(),md=t.slice(5);return S.diary.filter(x=>{if(dAuto(x))return false;const d=String(x.date||'').slice(0,10);return d.slice(5)===md&&d<t;}).sort((a,b)=>String(b.date).localeCompare(String(a.date)));}
/* ---------- Claude: connettore (Capri dentro l'app Claude) e mascotte con Claude ---------- */
/* Indirizzo pubblico (menu ⋯): Capri raggiungibile da tutto internet per un tempo scelto, con password + codice a 6 cifre */
async function pubModal(){
  const call=async(b)=>{const r=await fetch('api/pubblico',{method:b?'POST':'GET',headers:{'X-Capri':'1',...(b?{'Content-Type':'application/json'}:{})},body:b?JSON.stringify(b):undefined,cache:'no-store'});
    let j={};try{j=await r.json();}catch(e){}if(!r.ok)throw Object.assign(new Error(j.message||('errore '+r.status)),{link:j.link||''});return j;};
  let st;try{st=await call();}catch(e){toast(errMsg(e),'err');return;}
  let dur=(()=>{try{return localStorage.getItem('capri-pub-ore')||'2';}catch(e){return '2';}})();
  const D=[['1','1 ora'],['2','2 ore'],['8','8 ore'],['24','24 ore'],['sempre','Sempre']];
  const until=t=>{const d=new Date(t),oggi=new Date().toDateString()===d.toDateString();return (oggi?'oggi':'domani')+' alle '+d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});};
  openModal(`<div class="mh"><h2>Indirizzo pubblico</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div id="pb-b"></div>`);
  const draw=(st,err)=>{const b=$('#pb-b');if(!b)return;
    const pub=st.on===true||(st.on===null&&(st.sempre||st.until));
    b.innerHTML=`<p class="pb-st ${pub?'on':''}"><i></i><span>${pub?(st.sempre?'Raggiungibile da <b>tutti</b>, sempre':st.until?`Raggiungibile da <b>tutti</b> fino a ${until(st.until)}`:'Raggiungibile da <b>tutti</b>'):'Solo dai tuoi dispositivi (casa e Tailscale)'}</span></p>
      ${st.url?`<div class="pb-url"><code>${esc(st.url)}</code><button class="btn sm" id="pb-cp" type="button">Copia</button></div>`:'<p class="mut small">Indirizzo non ancora noto: riavvia Capri sul tablet.</p>'}
      ${!st.ok?'<p class="note-box">Si accende solo dal Capri del tablet (Capri Server in Termux).</p>':!st.tfa?`<div class="note-box"><b>Prima serve la verifica in due passaggi.</b><br>Da internet Capri chiede sempre password <i>e</i> codice a 6 cifre: senza codice nessuno potrebbe entrare, neanche tu.<div style="margin-top:10px"><button class="btn sm pri" id="pb-2fa" type="button">${ico('lock')}Attivala adesso</button></div></div>`:`
      <p class="mini" style="margin:14px 0 6px">${pub?'Cambia la durata':'Per quanto tempo?'}</p>
      <div class="pb-d" role="radiogroup">${D.map(([k,l])=>`<button type="button" role="radio" aria-checked="${dur===k}" class="${dur===k?'on':''}" data-pd="${k}">${l}</button>`).join('')}</div>
      <div class="pb-a"><button class="btn pri" id="pb-on" type="button">${ico('logo')}${pub?'Aggiorna':'Rendi raggiungibile'}</button>${pub?`<button class="btn danger" id="pb-off" type="button">Chiudi adesso</button>`:''}</div>`}
      ${err?`<div class="note-box pb-err">${esc(err.message)}${err.link?`<div style="margin-top:8px"><a class="btn sm" href="${esc(err.link)}" target="_blank" rel="noopener">Apri Tailscale</a></div>`:''}</div>`:''}
      <p class="mini mut" style="margin-top:14px">Chi apre l'indirizzo da internet deve conoscere la tua password e il codice a 6 cifre dell'app di autenticazione. Con «a tempo» si richiude da solo; «Sempre» resta acceso anche dopo i riavvii.</p>`;
    const cp=$('#pb-cp');if(cp)cp.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(st.url).then(()=>toast('Indirizzo copiato','ok'),()=>toast('Non riesco a copiare','err'));
    const f2=$('#pb-2fa');if(f2)f2.onclick=()=>{closeModal();securityModal();};
    b.querySelectorAll('[data-pd]').forEach(x=>x.onclick=()=>{dur=x.dataset.pd;try{localStorage.setItem('capri-pub-ore',dur);}catch(e){}b.querySelectorAll('[data-pd]').forEach(y=>{y.classList.toggle('on',y===x);y.setAttribute('aria-checked',y===x);});});
    const on=$('#pb-on');if(on)on.onclick=async()=>{if(dur==='sempre'&&!await uiConfirm('Capri resterà raggiungibile da internet finché non lo chiudi (sempre con password e codice). Vuoi continuare?'))return;
      on.disabled=true;on.textContent='Apro…';try{draw(await call(dur==='sempre'?{sempre:true}:{ore:+dur}));toast('Capri è raggiungibile da tutti','ok');}catch(e){draw(st,e);}};
    const off=$('#pb-off');if(off)off.onclick=async()=>{off.disabled=true;try{draw(await call({off:true}));toast('Indirizzo pubblico chiuso','ok');}catch(e){draw(st,e);}};};
  draw(st);}
async function claudeModal(){let m={};try{m=await dlApi('GET','api/mcp');}catch(e){toast(errMsg(e),'err');return;}
  const A={ticket:'Ticket',diary:'Diary',note:'Note',letture:'Da leggere'};
  const logH=l=>(l||[]).length?`<ul class="mini" style="margin:6px 0 0;padding-left:18px">${l.slice(0,8).map(x=>`<li>${esc(fmtTime(x.at))} · ${esc(String(x.tool).replace('capri_','').replace('_',' '))}${x.n!=null?` (${x.n} risultati)`:''}</li>`).join('')}</ul>`:'<p class="mini" style="margin:6px 0 0">Claude non l\'ha ancora usato.</p>';
  openModal(`<div class="mh"><h2>Claude</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="note-box"><b>Capri dentro l'app Claude (connettore)</b>
    <p class="mini" style="margin:6px 0 10px">Dall'app Claude potrai dire «mettimi un ticket per giovedì», «cosa ho scritto nel Diary sui turni?», «riassumimi le note della settimana».
    <b>Attenzione:</b> ciò che Claude legge (i risultati di una ricerca, le note della settimana…) esce dal tablet e passa dai server di Anthropic, come ogni messaggio che scrivi a Claude. Scegli tu le sezioni.</p>
    <div id="cl-mcp"></div></div>
`,{wide:true});
  const draw=(st,tok)=>{const el=$('#cl-mcp');if(!el)return;const url=st.url?`${st.url.replace(/\/$/,'')}/mcp/${tok||'…'}`:'';
    el.innerHTML=!st.attivo?`<button class="btn pri" id="cl-new" type="button">${ico('plus')}Crea il collegamento</button>`
    :`${tok?`<p class="mini" style="margin:0 0 6px"><b>Copia ora questo indirizzo:</b> per sicurezza non lo potrai più rivedere (se lo perdi, creane uno nuovo).</p>
      <div style="display:flex;gap:8px"><input readonly id="cl-url" value="${esc(url||'(prima attiva «capri ovunque» sul tablet)')}" style="flex:1;font-family:ui-monospace,monospace;font-size:13px"><button class="btn" id="cl-copy" type="button">Copia</button></div>
      <p class="mini" style="margin:8px 0 0">Poi nell'app Claude: <b>Impostazioni → Connettori → Aggiungi connettore personalizzato</b>, nome «Capri», incolla l'indirizzo.${st.funnel?'':' <span style="color:var(--cpp)">Claude lo raggiunge da internet: sul tablet scrivi <code>capri ovunque</code>.</span>'}</p>`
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
  el.innerHTML=`<div class="fz-bar"><span class="fz-tag">Modalità focus</span><span class="fz-clock">${hh}<i>:</i>${mm}</span><span class="fz-date">${esc(DAYF.format(now))}</span><span class="sp"></span>${rotBtn('btn ghost sm fz-rot')}<button class="btn ghost sm" data-bc="x" type="button">Esci</button></div>
  <div class="fz-main${on?'':' idle'}">
    <section class="fz-pm">${on?pmHtml(true):`<div class="fz-start"><p class="cp-line" style="margin:0">Nessun timer attivo</p><button class="btn pri fz-go" data-pm="go" type="button">${ico('timer')}Avvia un pomodoro · ${st.set.w} min</button><span class="mini">🍅 ${pmToday(st)} oggi</span></div>`}</section>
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
const PM_PH={w:['Focus','var(--cpp)','var(--cpp)'],s:['Pausa breve','var(--cpg)','var(--cpg)'],l:['Pausa lunga','var(--cpb)','var(--cpb)']};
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
    ${L.length?`<div class="lb-tools fbar"><label class="srch"><svg><use href="#i-search"/></svg><input id="lb-q" type="search" placeholder="Cerca titolo o autore" value="${esc(LB.q)}" aria-label="Cerca libri"></label><span class="mini fb-n">${F.length} ${plural(F.length,'libro','libri')}</span></div>
    <div class="lb-grid">${F.map(b=>{const p=lbProg(b.id),v=pc(p);return `<button class="lb-b" data-lb="${b.id}" type="button" title="${esc(b.title)}">${lbCover(b)}${p&&p.fin?timbro('letto','','lb'):v?`<span class="lb-bar abs"><i style="width:${v}%"></i></span>`:''}<b>${esc(b.title)}</b><small>${esc(b.author||b.ext.toUpperCase())}</small></button>`;}).join('')}</div>`
    :LB.err?`<div class="empty lb-empty">${emptyBot('search')}<h3>Non riesco a leggere la cartella dei libri</h3><p><button class="btn" id="lb-retry" type="button">Riprova</button></p></div>`:`<div class="empty lb-empty">${emptyBot('libri')}<h3>Nessun libro, per ora</h3><p>Copia i libri nella cartella <b>${esc(LB.dir||'Libri')}</b> del tablet, oppure tocca «Aggiungi libri» e scegli i file da questo dispositivo.</p><p class="mini">Formati: EPUB (il migliore), TXT e PDF.</p></div>`}`;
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
async function rdNext(){if(RD.busy)return;if(RD.pdf){const st=pdfSpread()?2:1;if(RD.cap+st<=RD.idx.n-1)await rdGo(RD.cap+st);else{toast('Fine del libro 📖','ok');rdSaveNow(true);vgShow('libro');}return;}if(RD.page<RD.pages-1)rdShow(RD.page+1);else if(RD.cap<RD.idx.n-1)await rdGo(RD.cap+1,{});else{toast('Fine del libro 📖','ok');rdSaveNow(true);vgShow('libro');}}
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
  // nessun controller collegato: il giro si ferma (prima girava 60 volte al secondo per niente); riparte con «gamepadconnected»
  if(!pads.length){GP.on=false;return;}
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
      :`<div class="du-wait">${emptyBot()}<p class="cp-line">In attesa dello schermo di sopra…</p><p>Apri Capri sullo <b>schermo di sopra</b> e scegli un libro: qui compariranno i comandi.</p><p class="mini">Oppure scegline uno da <b>Libreria</b>: si apre sopra.</p><button class="btn sm" data-dc="tab" data-v="libri" type="button">Libreria</button></div>`;}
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
/* app per AYN Thor: indirizzo della sua release, non «latest» (che può passare a un'altra app, es. il Guardiano) */
const THOR_APK='https://github.com/NicoCoding06/Capri/releases/download/thor-app/capri-thor.apk';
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
    <div class="inst-b">${isAndroid()?`<div class="inst-apk"><b>🎮 App Capri per AYN Thor</b><span class="mini">Si collega da sola al tablet sulla rete di casa, apre il libro sopra e i comandi sotto, legge il joystick. Niente Tailscale né flag.</span><a class="btn pri" href="${THOR_APK}" target="_blank" rel="noopener">${ico('down')}Scarica l'app (APK)</a><span class="mini">Poi aprila e consenti a Chrome di «installare app sconosciute».</span></div><h3 class="inst-h">Oppure come web app</h3>`:''}${body}${isAndroid()?`<p class="mini">Sull'AYN Thor: dopo l'installazione tieni premuta l'icona di Capri → <i>Screen Launch</i> per scegliere su quale schermo aprirla. Tenendola premuta trovi anche le scorciatoie <b>Libri</b>, <b>Modalità focus</b> e <b>Schermo di sotto</b>.</p>`:''}</div>`);
  DLG.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.cp);toast('Copiato','ok');}catch(e){uiPrompt?uiPrompt('Copia da qui',b.dataset.cp):toast(b.dataset.cp,'ok');}});}
/* su Android, la prima volta che apri Capri nel browser, un promemoria con il pulsante per installarla */
setTimeout(()=>{try{if(NATIVE||!isAndroid()||isStandalone()||localStorage.getItem('capri-inst-hint'))return;localStorage.setItem('capri-inst-hint','1');toast('Vuoi Capri come app, senza barra dell\'indirizzo?','ok',{label:'Come fare',fn:installModal});}catch(e){}},6000);

/* ================= OGGI ================= */
let OACT=[];
/* 16 dic: Menu iniziale. All'apertura Capri chiede dove andare, come la schermata principale di un'app: un riquadro grande per sezione,
   ognuno con l'informazione che serve prima di entrare. Il riquadro con qualcosa di urgente diventa tutto giallo. */
let HOME_T=0;const homeSoon=()=>{clearTimeout(HOME_T);HOME_T=setTimeout(()=>{if(S.view==='home')renderHome();},250);};
function renderHome(){const el=$('#h-main');if(!el)return;
  const c=cfg();let name=(c.name||'').trim();if(!name&&EMAIL){name=EMAIL.split('@')[0].replace(/[._\d]+/g,' ').trim().split(' ')[0]||'';name=cap(name);}
  const h=new Date().getHours(),greet=h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera',td=isoDay(),nowHM=new Date().toTimeString().slice(0,5);
  const T=[];const add=(href,ico_,n,sub,extra={})=>T.push({href,ico:ico_,n,sub,...extra});
  if(!S.ready){el.innerHTML=`<div class="hm-top"><p class="kicker">${esc(DAYF.format(new Date()))}</p><h1>${greet}${name?', '+esc(name):''}</h1><p class="hm-q">Dove andiamo?</p></div><div class="hm-grid">${'<div class="hm-t skel"></div>'.repeat(8)}</div>`;return;}
  const act=S.tickets.filter(t=>t.status!=='fatto'),late=act.filter(t=>t.due&&daysTo(t.due)<0).length,today=act.filter(t=>t.due===td).length;
  const evs=evList().filter(e=>e.date>td||(e.date===td&&(!e.time||(e.end||e.time)>=nowHM))).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||'')));
  const ne=evs[0],neToday=ne&&ne.date===td;
  add('#oggi','home','Oggi',[today?`${today} ${plural(today,'ticket scade','ticket scadono')} oggi`:'',neToday?`${ne.time||''} ${ne.title}`.trim():''].filter(Boolean).join(' · ')||'Il riepilogo della giornata');
  add('#ticket','ticket','Ticket',act.length?`${act.length} ${plural(act.length,'aperto','aperti')}${late?`, ${late} ${plural(late,'scaduto','scaduti')}`:''}`:'Niente da fare: goditela',{badge:late||'',bad:!!late,hot:late>0,nw:'ticket'});
  add('#calendario','cal','Calendario',ne?`${neToday?'Oggi':relDays(daysTo(ne.date)).replace(/^tra /,'Tra ')}: ${ne.title}${ne.time?' alle '+ne.time:''}`:'Nessun appuntamento in arrivo',{hot:!!(neToday&&ne.time&&ne.time>=nowHM&&(()=>{const [hh,mm]=ne.time.split(':').map(Number);const m=hh*60+mm-(new Date().getHours()*60+new Date().getMinutes());return m<=60;})()),nw:'evento'});
  /* 16 dic: un riquadro solo per Note e Diary, i «Quaderni» */
  {const pins=S.notes.filter(n=>n.pin).length,dl=S.diary.filter(x=>!dAuto(x)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0],n=dl?-daysTo(dl.date):0;
  add('#quaderni','book','Quaderni',[S.notes.length?`${S.notes.length} ${plural(S.notes.length,'nota','note')}${pins?`, ${pins} ${plural(pins,'fissata','fissate')}`:''}`:'',dl?(n<=0?'pagina di oggi scritta':`ultima pagina ${n===1?'ieri':n+' giorni fa'}`):''].filter(Boolean).join(' · ')||'Note, liste e pagine',{nw:'quaderni'});}
  const bk=[...(CACHE.libri||new Map()).values()].filter(x=>x&&x.t&&(x.pct||0)<99).sort((a,b)=>(b.at||0)-(a.at||0))[0];
  add('#libri','books','Libri',bk?`Stai leggendo «${bk.t}»${(bk.pct||0)>=1?' · '+Math.round(bk.pct)+'%':''}`:'La tua libreria');
  const cur=MU.qi>=0&&MU.queue[MU.qi]&&MU.by&&MU.by[MU.queue[MU.qi]],play=cur&&AU.src&&!AU.paused;
  add('#musica','music','Musica',cur?`${play?'▶ ':'⏸ '}${cur.t}${cur.a?' · '+cur.a:''}`:'Metti su qualcosa');
  {let fs='Allenamento di 30 minuti';try{const f=ftGet(),w=ftWeek(f);fs=(f.log[td]&&f.log[td].ok?'Fatto oggi ✓':'Oggi scheda '+ftNextScheda(f))+` · ${w.allen}/${f.giorni} in settimana`;}catch(e){}add('#fitness','gym','Fitness',fs);}
  add('#impostazioni','gear','Impostazioni','Tema, Al lavoro, personaggio');
  el.innerHTML=`<div class="hm-top"><p class="kicker">${esc(DAYF.format(new Date()))}</p><h1>${greet}${name?', '+esc(name):''}</h1><p class="hm-q">Dove andiamo?</p>
    <button class="hm-find" type="button" id="hm-find">${ico('search')}Cerca in tutto Capri</button></div>
    <nav class="hm-grid" aria-label="Sezioni di Capri">${T.map(t=>`<div class="hm-c${t.nw?' np':''}"><a class="hm-t${t.hot?' hot':''}" href="${t.href}" data-s="${t.href.slice(1)}"><span class="hm-i">${ico(t.ico)}</span><b>${t.n}</b><small>${esc(t.sub)}</small>${t.badge?`<em class="${t.bad?'bad':''}">${t.badge}</em>`:''}</a>${t.nw?`<button class="hm-nw" type="button" data-nw="${t.nw}" aria-label="${NEWK[t.nw][0]}" title="${NEWK[t.nw][0]}${PCK()?' ('+NEWK[t.nw][1]+')':''}">${ico('plus')}</button>`:''}</div>`).join('')}</nav>
    <button class="hm-nk" id="hm-nk" type="button" aria-label="Cambia posa alla mascotte">${nk(nkMenu())}</button>
    <p class="hm-foot">Tocca la luna in alto per tornare qui da ogni sezione.</p>`;
  const f=$('#hm-find');if(f)f.onclick=()=>{const b=$('#find-btn');if(b)b.click();};
  const mk=$('#hm-nk');if(mk)mk.onclick=()=>{NKH=NKL[(NKL.indexOf(NKH)+1)%NKL.length];mk.innerHTML=nk(NKH,'pop');};}
/* 16 dic: «+» nei riquadri del Menu iniziale: apre subito il modulo, senza passare dalla sezione (un tocco invece di due o tre).
   Il «+» è fratello del collegamento, non dentro: il tocco non attiva anche il riquadro. NEWK = nome e tasto (computer). */
const NEWK={quaderni:['Nuova nota, lista o pagina','Shift N / D'],ticket:['Nuovo ticket','N'],nota:['Nuova nota','Shift N'],evento:['Nuovo appuntamento','E'],diary:['Nuovo appunto nel Diary','D']};
const PCK=()=>matchMedia('(pointer:fine)').matches;
$('#h-main').addEventListener('click',e=>{const b=e.target.closest('[data-nw]');if(!b)return;e.preventDefault();if(b.dataset.nw==='quaderni')qAdd('');else quickAdd(b.dataset.nw);});
/* ---------- stili: ogni file di src/temi/*.js registra TEMI.<stile>={n,d,svg,oggi(o)}; oggi() disegna il riquadro in testa a Oggi (#o-tema) ---------- */
const TEMI={qua:{n:'Quaderno',d:'Il Capri di prima: carta, matita e giallo',svg:'<svg viewBox="0 0 240 130" aria-hidden="true"><rect width="240" height="130" fill="#151514"/><g fill="none" stroke="#ebe7de" stroke-width="2"><rect x="18" y="16" width="204" height="44"/><rect x="18" y="72" width="96" height="42"/><rect x="126" y="72" width="96" height="42"/></g><circle cx="196" cy="34" r="12" fill="#f1cc2a"/><circle cx="202" cy="30" r="10" fill="#151514"/><path d="M32 34h70M32 46h44M32 88h50M140 88h50" stroke="#ebe7de" stroke-width="4"/></svg>'}};
/*TEMI*/
function temaOggi(d){const el=$('#o-tema'),T=TEMI[skGet()];if(!el)return;const h=T&&T.oggi?T.oggi(d):'';el.hidden=!h;el.innerHTML=h||'';}
function renderImpostazioni(){const el=$('#im-main');if(!el)return;const k=skGet();
  const sw=(id,n,d,on)=>`<button class="im-sw" type="button" role="switch" aria-checked="${on}" data-im="${id}"><span><b>${n}</b><small>${d}</small></span><i class="im-lv" aria-hidden="true"></i></button>`;
  el.innerHTML=`<h2 class="im-h">Tema</h2><div class="im-t">${SK_ALL.map(x=>{const T=TEMI[x];return T?`<button class="im-c" type="button" data-sk="${x}" aria-pressed="${x===k}"><span class="im-a">${T.svg}</span><span class="im-l"><b>${T.n}</b><small>${T.d}</small></span>${x===k?'<em>In uso</em>':''}</button>`:'';}).join('')}</div>
    <h2 class="im-h">Uso</h2><div class="im-u">${sw('lav','Al lavoro','In Oggi solo i ticket di categoria Lavoro, senza decorazioni',lavOn())}${sw('nop','Personaggio visibile','Se lo nascondi sparisce da tutte le sezioni',!nopOn())}${skNew()?'':`<button class="btn" type="button" id="im-cs">${ico('moon')}<span>Chiaro o scuro: ${TEMA_L[temaGet()]}</span></button>`}</div>
    <h2 class="im-h">Altro</h2><div class="im-u"><button class="btn" type="button" id="im-menu">${ico('menu')}Notifiche, copie, sicurezza e account</button></div><div class="im-nk" aria-hidden="true">${nk('fermo')}</div>`;
  const cs=$('#im-cs');if(cs)cs.onclick=()=>{const o=['auto','l','d'];temaSet(o[(o.indexOf(temaGet())+1)%3]);renderImpostazioni();};
  $('#im-menu').onclick=()=>$('#menu-btn').click();}
$('#im-main').addEventListener('click',e=>{const c=e.target.closest('.im-c[data-sk]');if(c){if(c.dataset.sk!==skGet())aspettoSet('stile',c.dataset.sk);const n=$(`#im-main [data-sk="${c.dataset.sk}"]`);if(n)n.focus({preventScroll:true});return;}
  const s=e.target.closest('[data-im]');if(s){const k=s.dataset.im;aspettoSet(k,k==='lav'?!lavOn():!nopOn());const n=$(`#im-main [data-im="${k}"]`);if(n)n.focus({preventScroll:true});}});
function renderOggi(){
  osDraw();if(!S.ready)return;
  OACT=[];const A=fn=>{OACT.push(fn);return OACT.length-1;};
  const c=cfg();let name=(c.name||'').trim();
  if(!name&&EMAIL){name=EMAIL.split('@')[0].replace(/[._\d]+/g,' ').trim().split(' ')[0]||'';name=cap(name);}
  const h=new Date().getHours();const greet=h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera';
  $('#o-hi').textContent=name?`${greet}, ${name}`:greet;
  {const u=$('#o-art use');if(u)u.setAttribute('href',h>=19||h<6?'#i-moon':'#i-home');}
  /* 24 dic, «Al lavoro»: in Oggi restano i ticket di categoria Lavoro (S.lavTutti = mostrati tutti fino alla prossima apertura) */
  const lavF=lavOn()&&!S.lavTutti?(t=>/^lavoro$/i.test(t.cat||'')):(()=>true),tutti=S.tickets.filter(lavF),nasc=S.tickets.filter(t=>t.status!=='fatto'&&!lavF(t)).length;
  const act=tutti.filter(t=>t.status!=='fatto');
  const late=act.filter(t=>t.due&&daysTo(t.due)<0),soonT=act.filter(t=>t.due&&daysTo(t.due)>=0&&daysTo(t.due)<=1);
  const al=[];
  late.sort((a,b)=>Date.parse(a.due)-Date.parse(b.due)).slice(0,3).forEach(t=>al.push({c:'var(--u4)',u:URG[t.urg||2].c,t:`<b>${esc(t.title)}</b>`,s:relDays(daysTo(t.due)),a:A(()=>ticketModal(t))}));
  if(late.length>3)al.push({c:'var(--u4)',t:`Altri ${late.length-3} ticket scaduti`,s:'vedi tutti',a:A(()=>{S.tf={...S.tf,status:'attivi',late:true,soon:false,urg:0};location.hash='#ticket';})});
  soonT.forEach(t=>al.push({c:'var(--u3)',u:URG[t.urg||2].c,t:`<b>${esc(t.title)}</b>`,s:'scade '+relDays(daysTo(t.due)),a:A(()=>ticketModal(t))}));
  {const nowHM=new Date().toTimeString().slice(0,5),td=isoDay(),dm=new Date();dm.setDate(dm.getDate()+1);const tm=isoDay(dm);
    evList().filter(e=>(e.date===td&&(!e.time||(e.end||e.time)>=nowHM))||(e.date===tm&&new Date().getHours()>=18)).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||''))).slice(0,4).reverse()
      .forEach(e=>al.unshift({c:'#3b82c4',t:`📅 <b>${esc(e.title)}</b>${e.luogo?` · ${esc(e.luogo)}`:''}`,s:(e.date===td?'oggi ':'domani ')+evWhen(e),a:A(()=>eventModal(e))}));}
  if(!(CACHE.push&&CACHE.push.size)&&!(S.cfg&&S.cfg.notifHide))al.push({c:'var(--wt)',t:'Ricevi ogni giorno il riepilogo dei ticket sul telefono',s:'Attiva notifiche',a:A(()=>notifModal())});
  /* ticket: banda del colore della priorità, pallino del colore della scadenza (rosso scaduto, arancio vicino) */
  if(skNew())for(let i=al.length;i--;)if(al[i].u||/ticket scaduti$/.test(al[i].t))al.splice(i,1); /* nei tre stili nuovi i ticket sono già nel riquadro e in «Da fare» */
  /* 23 dic: sul telefono i primi 3 avvisi, gli altri con un tocco (restano comunque anche in «Da fare») */
  if(!S.alAll&&al.length>4&&matchMedia('(max-width:699px)').matches){const n=al.length-3;al.splice(3,n,{more:1,c:'var(--mut)',t:`Altri ${n} avvisi`,s:'',a:A(()=>{S.alAll=true;renderOggi();})});}
  $('#o-alerts').innerHTML=al.map(x=>x.more?`<button class="alert al-more" data-oa="${x.a}"><span class="t">${x.t}</span></button>`:`<button class="alert${x.u?' al-tk':''}" style="--c:${x.u||cc(x.c)}" data-oa="${x.a}"><span class="dot" style="--c:${cc(x.c)}"></span><span class="t">${x.t}</span><span class="s">${esc(x.s)}</span></button>`).join('');
  const parts=[];
  parts.push(act.length?`hai <b>${act.length} ${plural(act.length,'ticket aperto','ticket aperti')}</b>${late.length?` (${late.length} ${plural(late.length,'scaduto','scaduti')})`:''}`:'non hai ticket aperti');
  $('#o-sum').innerHTML=cap(parts.slice(0,-1).join(', ')+(parts.length>1?' e ':'')+parts[parts.length-1])+'.';
  const todo=act.slice().sort((a,b)=>(a.due?Date.parse(a.due):9e15)-(b.due?Date.parse(b.due):9e15)||String(a.time||'99').localeCompare(String(b.time||'99'))||(b.urg||2)-(a.urg||2)).slice(0,6);
  /* giro 14: ogni scheda di Oggi si chiude toccando il titolo (resta solo la riga del titolo); la scelta è ricordata su questo dispositivo */
  const shut=oShut(),card=(cl,icon,title,link,inner)=>{const k=icon+':'+String(title).replace(/<[^>]+>/g,'').trim().split(/\s+/)[0];return `<div class="card${shut.has(k)?' shut':''}" style="--c:${cc(cl)}" data-ok="${esc(k)}"><h2>${ico(icon)}${title}${link?`<a href="${link[0]}">${link[1]} →</a>`:''}<button class="o-fold" type="button" aria-label="Chiudi o apri la scheda" aria-expanded="${!shut.has(k)}"></button></h2>${inner}</div>`;};
  const cTodo=card('var(--tk)','ticket','Da fare',['#ticket','Tutti'],todo.length?`<div class="rows">${todo.map(t=>{const n=daysTo(t.due);return`<div class="rowc" data-tk="${esc(t.id)}"><button class="ckb" data-oa="${A(()=>toggleDone(t))}" title="Segna come completato" aria-label="Completa ${esc(t.title)}" style="--c:${URG[t.urg||2].c}"></button><button class="rowi" data-oa="${A(()=>ticketModal(t))}" style="--c:${URG[t.urg||2].c}"><span class="dot"></span><span class="t">${t.time&&n!==null&&n<=1?`<b class="tm">${esc(t.time)}</b> `:''}<span class="tk-ti">${esc(t.title)}</span></span><span class="s${n!==null&&n<0?' late':n!==null&&n<=3?' soon':''}">${t.due?relDays(n):'senza scadenza'}</span></button></div>`;}).join('')}</div>`:`<p class="mini">Niente da fare. Goditela!</p>`);
  const pins=S.notes.filter(n=>n.pin).sort((a,b)=>(b.upd||0)-(a.upd||0)).slice(0,3);
  const cNotes=card('var(--nt)','note','Note fissate',['#note','Tutte'],pins.length?`<div class="onotes">${pins.map(n=>nCard(n,true)).join('')}</div>`:`<p class="mini">Fissa una nota per vederla qui.</p><button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>noteModal(null))}">${ico('plus')}Nuova nota</button>`);
  const dl=S.diary.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.created||0)-(a.created||0)).slice(0,3),stk=dStreak();
  const cDiary=card('var(--dy)','book','Diary',['#diary','Apri'],(dl.length?`<div class="rows">${dl.map(x=>`<button class="rowi" data-oa="${A(()=>diaryModal(x))}" style="--c:${cc(esc(dcatCol(x.cat)))}"><span class="dot"></span><span class="t">${esc(x.title||'Senza titolo')}</span><span class="s">${esc(relDays(daysTo(x.date)).replace('scaduto da','').replace('scaduto ieri','ieri').replace(/^ /,'')).replace(/^(\d+) giorni$/,'$1 giorni fa')}</span></button>`).join('')}</div>`:`<p class="mini">Cosa hai imparato oggi al lavoro?</p>`)+`${stk>1?`<p class="mini" style="margin-top:10px">🔥 ${stk} giorni di fila</p>`:''}<button class="btn sm ghost" style="margin-top:12px;width:100%" data-oa="${A(()=>diaryModal(null))}">${ico('plus')}Nuovo appunto</button>`);
  const ya=yearAgo();
  const cYa=ya.length?card('var(--cpp)','book','Un anno fa oggi',null,ya.slice(0,3).map(x=>`<button class="rowi yago" data-oa="${A(()=>diaryModal(x))}" style="text-align:left;width:100%;background:none;border:0;color:inherit"><b>${esc(x.title||'Appunto')}</b><small>${esc(String(x.date).slice(0,4))} · ${esc(CapriDigest.plain(x.body).slice(0,90))}</small></button>`).join('')):'';
  /* layout (18 dic): su PC/tablet cruscotto a 3 colonne; le schede piccole (pomodoro, meteo, tablet) stanno impilate in .o-mini a destra, le altre in .o-main (2 colonne).
     Sotto i 1000 px .o-mini/.o-main sono display:contents: l'ordine resta quello di prima */
  if(skNew()){const td=isoDay(),nowHM=new Date().toTimeString().slice(0,5),fatti=tutti.filter(t=>t.status==='fatto'&&t.doneAt&&isoDay(new Date(+t.doneAt))===td);
    const evs=evList().filter(e=>e.date>td||(e.date===td&&(!e.time||(e.end||e.time)>=nowHM))).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||'')));
    temaOggi({name,greet,data:DAYF.format(new Date()),lav:lavOn(),act,late,todo,fatti,oggi:act.filter(t=>t.due===td),urg:[4,3,2,1].map(u=>({u,n:URG[u].n,da:act.filter(t=>(t.urg||2)===u).length,ok:fatti.filter(t=>(t.urg||2)===u).length})),
      giorni:[0,1,2,3,4,5,6].map(i=>{const d=new Date();d.setDate(d.getDate()+i);const k=isoDay(d);return {k,g:d.toLocaleDateString('it-IT',{weekday:'short'}),n:d.getDate(),tk:act.filter(t=>t.due===k).length,ev:evList().filter(e=>e.date===k).length};}),ev:evs[0]||null,A});}
  else temaOggi(null);
  {const x=$('#o-lav');if(x)x.remove();if(nasc||S.lavTutti&&lavOn()){const b=document.createElement('button');b.id='o-lav';b.type='button';b.className='o-lav';b.textContent=nasc?`${nasc} ticket personali nascosti. Mostra`:'Nascondi i ticket personali';b.onclick=()=>{S.lavTutti=!S.lavTutti;renderOggi();};$('#o-alerts').after(b);}}
  $('#o-dash').innerHTML=notaOggi(A)+`<div class="o-mini">${pmCard(card)+meteoCard(card,A)+tabCard(card,A)}</div><div class="o-main">${settCard(card)+cTodo+ricCard(card,A)+cYa+reviewCard(card,A)+cDiary+cNotes}</div>`;
}
/* ================= MOMENTI (17 dic): buongiorno, buonanotte, la tua settimana, Capri che ti nota ================= */
const momCfg=()=>{const m=(S.cfg&&S.cfg.momenti)||{};return {bg:{on:true,at:'07:30',...m.bg},bn:{on:true,at:'22:00',...m.bn},dom:{on:true,at:'20:00',...m.dom},nota:{on:true,...m.nota}};};
/* la pagina della sera: titolo con la data, una riga basta */
function seraOpen(n=0){if(!S.ready){if(n<60)setTimeout(()=>seraOpen(n+1),300);return;}
  const t=new Date().toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});diaryModal(null,undefined,{title:'Sera di '+t});}
const NOTA_FR={dy:n=>`${n<=3?'Tre':n} giorni senza Diary. Anche una riga storta va bene.`,tk:n=>`Settimana piena: ${n} ticket chiusi. Qualcuno dovrebbe dirtelo, quindi te lo dico io.`,
  rain:'Stasera piove. Una musica lenta, magari?',ft:'Quattro giorni senza allenamento. Il corpo se lo ricorda, ma sa aspettare.',late:n=>`${n} ticket scaduti ti guardano. Scegline uno, solo uno.`,
  calm:'Niente scaduto, niente di urgente. Oggi puoi anche guardare fuori dalla finestra.'};
/* al massimo una riga al giorno; la stessa osservazione non torna il giorno dopo; × la nasconde fino a domani */
function notaOggi(A){
  if(momCfg().nota.on===false)return '';
  const td=isoDay();let st={};try{st=JSON.parse(lsGet('capri-nota'))||{};}catch(e){}
  if(st.d===td&&st.x)return '';
  const rules=[];
  const dys=S.diary.filter(x=>!dAuto(x)&&x.date).map(x=>x.date).sort();const lastD=dys[dys.length-1];
  if(lastD&&daysTo(lastD)<=-3)rules.push(['dy',NOTA_FR.dy(-daysTo(lastD)),'Scrivi una riga',()=>seraOpen()]);
  const late=S.tickets.filter(t=>t.status!=='fatto'&&t.due&&daysTo(t.due)<0).length;
  if(late>=3)rules.push(['late',NOTA_FR.late(late),'Vedi',()=>{S.tf={...S.tf,status:'attivi',late:true,soon:false,urg:0};location.hash='#ticket';}]);
  const wk=Date.now()-7*864e5,closed=S.tickets.filter(t=>t.status==='fatto'&&(+t.doneAt||0)>=wk).length;
  if(closed>=5)rules.push(['tk',NOTA_FR.tk(closed)]);
  {const h=MT.data&&MT.data.hourly,now=new Date().getHours();if(LOCAL&&h&&h.time&&now<22){const td2=isoDay();let rain=false;h.time.forEach((x,i)=>{const hr=+String(x).slice(11,13);if(String(x).slice(0,10)===td2&&hr>=Math.max(18,now)&&hr<=23&&(h.precipitation_probability[i]||0)>=60)rain=true;});
    if(rain)rules.push(['rain',NOTA_FR.rain,'Metti musica',()=>{location.hash='#musica';}]);}}
  {const f=ftGet();const ks=Object.keys(f.log).filter(d=>f.log[d]&&f.log[d].ok).sort();const l=ks[ks.length-1];if(!f._new&&l&&daysTo(l)<=-4)rules.push(['ft',NOTA_FR.ft,'Fitness',()=>{location.hash='#fitness';}]);}
  if(!late&&new Date().getDate()%3===0&&!S.tickets.some(t=>t.status!=='fatto'&&(t.urg||2)>=4))rules.push(['calm',NOTA_FR.calm]);
  let r=st.d===td?rules.find(x=>x[0]===st.k):null;
  if(!r&&st.d!==td){r=rules.find(x=>x[0]!==st.k)||null;lsSet('capri-nota',JSON.stringify({d:td,k:r?r[0]:''}));}
  if(!r)return '';
  return `<div class="o-nota"><svg class="o-nv" aria-hidden="true"><use href="#i-logo"/></svg><span>${esc(r[1])}</span>${r[2]?`<button class="btn sm ghost" data-oa="${A(r[3])}">${esc(r[2])}</button>`:''}<button class="x" aria-label="Nascondi fino a domani" data-oa="${A(()=>{lsSet('capri-nota',JSON.stringify({d:td,k:r[0],x:1}));renderOggi();})}">×</button></div>`;
}
const SETT_FR=['Una settimana è passata. Qualcosa l\'hai lasciato dietro, qualcosa te lo porti.','Le settimane si somigliano solo da lontano.','Hai fatto più di quanto ricordi.','Non tutto è andato come volevi. Ma sei arrivato fin qui.','Sette giorni, sette pagine di cielo diverso.'];
/* domenica: la settimana che finisce; lunedì: quella appena finita */
function settCard(card){
  const g=new Date().getDay();if((g!==0&&g!==1)||momCfg().dom.on===false)return '';
  const off=g===1?-1:0,f=ftGet(),w=ftWeek(f,off),from=ftDate(w.days[0]).getTime(),to=ftDate(w.days[6]).getTime()+864e5;
  const closed=S.tickets.filter(t=>t.status==='fatto'&&(+t.doneAt||0)>=from&&(+t.doneAt||0)<to).length;
  const bk=[...(CACHE.libri||new Map()).values()].filter(x=>x&&x.t&&(+x.at||0)>=from&&(+x.at||0)<to).sort((a,b)=>(b.at||0)-(a.at||0))[0];
  const pw=(mPlays().pw||{})[w.days[0]]||{},top=Object.entries(pw).sort((a,b)=>b[1]-a[1])[0],tr=top&&MU.by&&MU.by[top[0]];
  const rows=[['✅',closed,closed===1?'ticket chiuso':'ticket chiusi'],['🏋',w.allen+'/'+f.giorni,'allenamenti'],['🏃',ftKm(w.km)+' km','di corsa']];
  const fr=SETT_FR[Math.floor(from/864e5/7)%SETT_FR.length];
  return card('var(--cpp)','star',g===1?'La settimana scorsa':'La tua settimana',null,`<div class="sett">${rows.map(r=>`<div><i>${r[0]}</i><b>${esc(String(r[1]))}</b><span>${esc(r[2])}</span></div>`).join('')}</div>
    ${bk?`<p class="mini">📖 ${esc(bk.t)} · ${Math.round(+bk.pct||0)}%</p>`:''}${tr?`<p class="mini">🎵 ${esc(tr.t||'')}${tr.a?' · '+esc(tr.a):''} (${top[1]} ascolti)</p>`:''}<p class="sett-fr">${esc(fr)}</p>`);
}
$('#v-oggi').addEventListener('click',e=>{
  if(e.target.closest('.onotes')){onNoteClick(e);return;}
  const b=e.target.closest('[data-oa]');if(b){const f=OACT[+b.dataset.oa];if(f)f();return;}
  const q=e.target.closest('[data-quick]');if(q)quickAdd(q.dataset.quick);
});
function quickAdd(k){if(k==='voce'){speakMorning();return;}if(k==='ticket')ticketModal(null);else if(k==='nota')qNew('testo','~');else if(k==='lista')qNew('lista','~');else if(k==='evento')eventModal(null);else if(k==='diary'||k==='pagina')qNew('pagina','');} /* dal Menu e da Aggiungi: nota in Sparsi, pagina nell'ultima categoria */
$('#add-btn').onclick=()=>{const kq=k=>PCK()?`<kbd class="q-k">${NEWK[k][1]}</kbd>`:'';
  openModal(`<div class="mh"><h2>Aggiungi</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div class="quick">
    <button style="--c:var(--tk)" data-q="ticket">${ico('ticket')}Ticket${kq('ticket')}<span>Qualcosa da fare, con scadenza</span></button>
    <button style="--c:${cc('#3b82c4')}" data-q="evento">${ico('cal')}Appuntamento${kq('evento')}<span>Dentista, riunione, cena</span></button>
    <button style="--c:var(--nt)" data-q="nota">${ico('note')}Nota${kq('nota')}<span>Un appunto veloce</span></button>
    <button style="--c:var(--nt)" data-q="lista">${ico('note')}Lista<span>Spesa, cose da comprare…</span></button>
    <button style="--c:var(--dy)" data-q="diary">${ico('book')}Diary${kq('diary')}<span>Una cosa imparata al lavoro</span></button>
    <button style="--c:#ffb020" data-q="ric">${ico('star')}Ricorrenza<span>Compleanno, anniversario</span></button>
    ${LOCAL?`<button style="--c:#3aa0ff" data-q="link">${ico('note')}Da leggere<span>Salva un articolo per dopo</span></button>`:''}
  </div>`);
  DLG.querySelector('.quick').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const k=b.dataset.q;closeModal();if(k==='ric')ricModal(null);else if(k==='link'){location.hash='#quaderni';setTimeout(()=>{const b=$('#n-leggi')||$('#n-filter [data-v=leggi]');if(b)b.click();setTimeout(()=>{const i=$('#lt-url');if(i)i.focus();},150);},150);}else if(k==='diary')diaryModal(null);else quickAdd(k);});
};

/* ================= METEO (Open-Meteo, chiesto dal tablet) ================= */
const WMO={0:['☀️','Sereno'],1:['🌤️','Quasi sereno'],2:['⛅','Parz. nuvoloso'],3:['☁️','Nuvoloso'],45:['🌫️','Nebbia'],48:['🌫️','Nebbia'],51:['🌦️','Pioviggine'],53:['🌦️','Pioviggine'],55:['🌦️','Pioviggine'],56:['🌧️','Pioggia gelata'],57:['🌧️','Pioggia gelata'],61:['🌧️','Pioggia debole'],63:['🌧️','Pioggia'],65:['🌧️','Pioggia forte'],66:['🌧️','Pioggia gelata'],67:['🌧️','Pioggia gelata'],71:['🌨️','Neve debole'],73:['🌨️','Neve'],75:['❄️','Neve forte'],77:['🌨️','Nevischio'],80:['🌦️','Rovesci'],81:['🌧️','Rovesci'],82:['⛈️','Rovesci forti'],85:['🌨️','Rovesci di neve'],86:['❄️','Neve forte'],95:['⛈️','Temporale'],96:['⛈️','Temporale e grandine'],99:['⛈️','Temporale e grandine']};
const wmo=(c,night)=>{const w=WMO[c]||['🌡️','—'];return night&&c<=1?['🌙',w[1]]:w;};
const MT={data:null,at:0,busy:false,err:'',tried:0};
async function meteoLoad(force){if(!LOCAL||!cfg().meteo||MT.busy)return;if(!force&&Date.now()-(MT.tried||0)<15*6e4)return;MT.busy=true;MT.tried=Date.now();
  try{const j=await dlApi('GET','api/meteo'+(force?'?forza=1':''));MT.data=j.data;MT.at=Date.now();MT.err='';}catch(e){MT.err=errMsg(e);}MT.busy=false;renderOggi();skySet();}
/* ---------- Cielo (16 dic sera): sfondo animato discreto dietro alle schede ----------
   Si sceglie dal meteo attuale (se la città è impostata e il dato ha meno di 3 ore), altrimenti dalla stagione:
   inverno neve, primavera petali, estate pulviscolo (di sera lucciole), autunno foglie; pioggia, nuvole, stelle di notte.
   Pochi elementi (10-20), mossi solo con transform/opacity in CSS; spento in modalità leggera, fermo con «riduci movimento»,
   in pausa a pagina nascosta. Menu ⋯ → Sfondo animato lo spegne (localStorage «capri-cielo»). */
const SKY={k:'',el:null};
const SKY_SEA={inverno:'neve',primavera:'petali',estate:'pulviscolo',autunno:'foglie'};
function skyOn(){try{return localStorage.getItem('capri-cielo')!=='off';}catch(e){return true;}}
function skySeason(d=new Date()){const m=d.getMonth();return m===11||m<2?'inverno':m<5?'primavera':m<8?'estate':'autunno';}
function skyCur(){return MT.data&&MT.data.current&&Date.now()-MT.at<3*36e5?MT.data.current:null;}
function skyWx(cu){const c=+cu.weather_code;return (c>=51&&c<=67)||(c>=80&&c<=82)||c>=95?'pioggia':(c>=71&&c<=77)||c===85||c===86?'neve':c>=2?'nuvole':'';}
function skyKind(){const d=new Date(),sea=skySeason(d),h=d.getHours();let night=h<7||h>=19;
  const cu=skyCur();
  if(cu){if(cu.is_day===0||cu.is_day===1)night=cu.is_day===0;
    const w=skyWx(cu);if(w)return w;
    if(night)return sea==='estate'?'lucciole':'stelle';
    return sea==='inverno'?'pulviscolo':SKY_SEA[sea];}   // sereno d'inverno: niente neve finta, solo pulviscolo freddo
  if(night&&sea==='estate')return 'lucciole';
  return SKY_SEA[sea];}
function skyItems(k){const r=(a,b)=>a+Math.random()*(b-a),f=(v,n=1)=>+v.toFixed(n),L=[];
  const add=(n,fn)=>{for(let i=0;i<n;i++)L.push(fn(i,n));};
  const st=(o)=>Object.entries(o).map(([a,v])=>`--${a}:${v}`).join(';');
  const it=(cls,sym,o)=>{const d=o.d;o.dl=f(-Math.random()*d)+'s';o.d=d+'s';return `<i class="${cls}" style="${st(o)}"><b${sym?'':' class="g"'}>${sym?`<svg viewBox="0 0 ${sym==='cloud'?'48 24':'24 24'}"><use href="#sk-${sym}"/></svg>`:''}</b></i>`;};
  const xs=(i,n)=>f((i+r(.1,.9))/n*100)+'%';   // sparsi su tutta la larghezza, senza mucchi
  if(k==='neve')add(16,(i,n)=>it('fall sway','flake',{x:xs(i,n),s:f(r(10,18),0)+'px',d:f(r(16,28)),dx:f(r(-8,8))+'vw',sw:f(r(3,6))+'s',o:f(r(.45,.8),2),c:'var(--sk-snow)'}));
  if(k==='petali')add(12,(i,n)=>it('fall sway','petal',{x:xs(i,n),s:f(r(13,20),0)+'px',d:f(r(18,30)),dx:f(r(8,24))+'vw',sw:f(r(2.5,4.5))+'s',o:f(r(.55,.85),2),c:'var(--sk-petal)'}));
  if(k==='foglie')add(10,(i,n)=>it('fall spin','leaf',{x:xs(i,n),s:f(r(17,26),0)+'px',d:f(r(16,26)),dx:f(r(-14,14))+'vw',sw:f(r(2.2,3.8))+'s',o:f(r(.55,.85),2),c:i%2?'var(--sk-leaf2)':'var(--sk-leaf1)'}));
  if(k==='pioggia')add(18,(i,n)=>it('rain','drop',{x:f((i+r(.1,.9))/n*130)+'%',s:f(r(14,24),0)+'px',d:f(r(1.1,1.9),2),o:f(r(.3,.55),2),c:'var(--sk-rain)'}));
  if(k==='nuvole')add(5,(i,n)=>it('drift','cloud',{y:f(r(3,60))+'%',s:f(r(110,220),0)+'px',d:f(r(90,160)),o:f(r(.35,.6),2),c:'var(--sk-cloud)'}));
  if(k==='stelle')add(12,(i,n)=>it('still tw','star',{x:xs(i,n),y:f(r(3,55))+'%',s:f(r(9,15),0)+'px',d:1,sw:f(r(2.5,5))+'s',o:f(r(.5,.9),2),c:'var(--sk-star)'}));
  if(k==='pulviscolo')add(14,(i,n)=>it('rise tw','',{x:xs(i,n),s:f(r(7,11),0)+'px',d:f(r(30,50)),dx:f(r(-10,10))+'vw',sw:f(r(3,6))+'s',o:f(r(.45,.8),2),c:'var(--sk-mote)'}));
  if(k==='lucciole')add(12,(i,n)=>it('wander tw','',{x:xs(i,n),y:f(r(15,95))+'%',s:f(r(10,16),0)+'px',d:f(r(14,24)),sw:f(r(1.6,3))+'s',o:f(r(.6,.95),2),c:'var(--sk-fly)'}));
  return L.join('');}
function skySet(force,prova){document.documentElement.dataset.sea=skySeason();
  if(prova)SKY.p=prova;const k=SKY.p||(skyOn()?skyKind():'');if(k===SKY.k&&!force)return;SKY.k=k;
  if(!k){if(SKY.el){SKY.el.remove();SKY.el=null;}return;}
  if(!SKY.el){SKY.el=document.createElement('div');SKY.el.id='sky';SKY.el.setAttribute('aria-hidden','true');document.body.prepend(SKY.el);}
  SKY.el.dataset.k=k;SKY.el.classList.toggle('zz',document.hidden);SKY.el.innerHTML=skyItems(k);}
/* 17 dic: striscia di periferia in cima a Oggi, come la vignetta d'apertura di una pagina di diario.
   Fase del giorno dall'alba/tramonto del meteo (se c'è, altrimenti una tabella per mese) e tempo da skyWx (pioggia, neve, nuvole).
   Un solo SVG fatto di simboli a matita (os-…, luna i-logo, sole i-sun, nuvole sk-cloud); tinte dalle variabili in CSS (.os[data-f], .os[data-w]).
   Si ridisegna solo quando cambiano fase o tempo. Pioggia e neve si muovono in un velo HTML sopra (.os-fx: solo transform). */
const OS={k:'',p:null};   // OS.p = {h:ora,w:tempo} solo per le prove
const OS_SR=[7.8,7.4,6.8,6.9,6.2,5.6,5.8,6.3,7,7.6,7.2,7.7],OS_SS=[17,17.6,18.3,19.9,20.4,20.9,20.8,20.2,19.3,18.4,16.9,16.7];
function osPhase(){const d=new Date(),p=OS.p||{};let h=p.h!=null?+p.h:d.getHours()+d.getMinutes()/60,sr=OS_SR[d.getMonth()],ss=OS_SS[d.getMonth()];
  const dy=MT.data&&MT.data.daily,hh=t=>{const m=/T(\d\d):(\d\d)/.exec(t||'');return m?+m[1]+m[2]/60:null;};
  if(dy&&dy.sunrise&&dy.time&&dy.time[0]===isoDay(d)){sr=hh(dy.sunrise[0])||sr;ss=hh(dy.sunset[0])||ss;}
  return h<sr-.5||h>=ss+.6?'notte':h<sr+2.2?'mattino':h>=ss-1.2?'tramonto':'giorno';}
/* osBuild: la stessa periferia per la striscia di Oggi e per la scena del lettore grande (big). In big il cielo (luna/sole, stelle, nuvole)
   sta fuori dall'SVG, in HTML, così può muoversi; le finestre si dividono in due strati (fisse e «che si accendono piano»), sotto ai tratti. */
function osWx(){const cu=skyCur();return OS.p&&OS.p.w!=null?OS.p.w:cu?skyWx(cu):'';}
/* 23 dic: la città che vive con te. Nella striscia di Oggi (non nella scena della musica) ogni ticket chiuso oggi accende una finestra:
   OS_SLOT = tutte le finestre [x,y,largo,alto], prima quelle al centro (sul telefono i lati sono tagliati), in un ordine che cambia ogni giorno.
   A mezzanotte si ricomincia dal buio. Dall'8 dicembre al 6 gennaio, lucine sui fili. */
const OS_SLOT=(()=>{const L=[],G=112,add=(x,s,W)=>W.forEach(([a,b,w,h])=>L.push([x+a*s/48,G-s+b*s/48,w*s/48,h*s/48]));
  const PW=[];for(const y of [10.8,20,28.8,38])for(const x of [14.1,21.9,29.8])if(!(y===38&&x===21.9))PW.push([x,y,4.5,5]);
  const CW=[[30,31,6,6],[12.4,31,5,5]];
  add(14,84,PW);add(104,60,CW);add(272,66,CW);add(398,92,PW);add(500,58,CW);add(746,64,CW);add(822,80,PW);return L;})();
const osClosed=()=>{const d=new Date();d.setHours(0,0,0,0);return S.tickets.filter(t=>t.status==='fatto'&&(+t.doneAt||0)>=+d).length;};
const osXmas=()=>{const d=new Date(),m=d.getMonth(),g=d.getDate();return OS.p&&OS.p.xm!=null?OS.p.xm:(m===11&&g>=8)||(m===0&&g<=6);};
function osLit(n,from){let h=0;for(const c of isoDay())h=(h*31+c.charCodeAt(0))%99991;const rnd=()=>(h=(h*137+29)%99991)/99991;
  const A=OS_SLOT.map(q=>({q,k:(q[0]>215&&q[0]<745?0:1)+rnd()*.99})).sort((a,b)=>a.k-b.k);
  return A.slice(0,n).map(({q},i)=>{const [x,y,w,h2]=q,nu=i>=from;
    return `<g class="os-my${nu?' nu':''}"${nu?` style="animation-delay:${Math.min(i-from,6)*.18+.35}s"`:''}><rect class="os-al" x="${(x-2.5).toFixed(1)}" y="${(y-2.5).toFixed(1)}" width="${(w+5).toFixed(1)}" height="${(h2+5).toFixed(1)}" rx="3"/><rect class="os-wm" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h2.toFixed(1)}"/></g>`;}).join('');}
function osBuild(f,w,big,my){
  const u=(id,x,y,wd,ht,c)=>`<use href="#${id}" x="${x}" y="${y}" width="${wd}" height="${ht}"${c?` class="${c}"`:''}/>`;
  const G=112,night=f==='notte',dusk=f==='tramonto',lit=night||dusk,clear=!w,P=[];
  /* cielo: sole o luna, stelle, nuvole */
  if(!big){
  if(night&&clear){[[300,22,9],[352,48,6],[470,16,7],[540,40,5],[760,26,8],[120,30,6],[880,14,6],[610,62,5]].forEach(([x,y,s])=>P.push(u('sk-star',x,y,s*2,s*2,'os-st')));}
  if(night&&w!=='pioggia')P.push(u('i-logo',500,10,40,40,'os-moon'));
  if(!night&&clear){const [x,y,z]=f==='mattino'?[322,40,46]:f==='tramonto'?[505,40,46]:[505,4,42];P.push(u('i-sun',x,y,z,z,'os-sun'));P.unshift(`<circle class="os-sd" cx="${x+z/2}" cy="${y+z/2}" r="${(z*.22).toFixed(1)}"/>`);}
  if(w)[[60,6,120],[300,16,150],[520,2,130],[700,20,160],[860,4,120]].forEach(([x,y,s],i)=>P.push(u('sk-cloud',x,y,s,s/2,'os-cl'+(i%2?' b':''))));}
  /* periferia: luci prima dei tratti, così i tratti restano sopra */
  const L=[],L2=[];
  const win=(i,r)=>(big&&i%2?L2:L).push(r);
  const pal=(x,s)=>{P.push(u('os-palazzo',x,G-s,s,s));if(lit&&my==null)[[14,20],[29.5,11],[21.8,29],[29.5,38],[14,38]].forEach(([wx,wy],i)=>{if(big||(x+i*7)%3!==1)win(i+x,`<rect class="os-win" x="${(x+wx*s/48).toFixed(1)}" y="${(G-s+wy*s/48).toFixed(1)}" width="${(4.5*s/48).toFixed(1)}" height="${(5*s/48).toFixed(1)}"/>`);});};
  const casa=(x,s,on)=>{P.push(u('os-casa',x,G-s,s,s));if(lit&&my==null&&(on||big))win(on?0:1,`<rect class="os-win" x="${(x+30*s/48).toFixed(1)}" y="${(G-s+31*s/48).toFixed(1)}" width="${(6*s/48).toFixed(1)}" height="${(6*s/48).toFixed(1)}"/>`);};
  const lamp=(x,s)=>{P.push(u('os-lamp',x,G-s,s/2,s));if(night||(big&&dusk)){const lx=x+17.6*s/48,ly=G-s+9.5*s/48;L.push(`<path class="os-cone" d="M${(lx-3).toFixed(1)} ${ly.toFixed(1)}L${(lx-26).toFixed(1)} ${G}H${(lx+26).toFixed(1)}L${(lx+3).toFixed(1)} ${ly.toFixed(1)}z"/><circle class="os-glow" cx="${lx.toFixed(1)}" cy="${(ly+1).toFixed(1)}" r="11"/>`);}};
  const palo=(x,s)=>{P.push(u('os-palo',x,G-s,s/2,s));return [x+5*s/48,x+19*s/48,G-s+6*s/48];};
  pal(14,84);casa(104,60,1);const p1=palo(176,104);P.push(u('os-albero',232,G-70,35,70));casa(272,66);lamp(352,92);pal(398,92);
  casa(500,58,1);const p2=palo(566,104);P.push(u('os-recinto',612,G-18,54,18),u('os-recinto',664,G-18,54,18));lamp(712,92);casa(746,64,1);pal(822,80);const p3=palo(906,104);
  /* fili tra i pali: un po' cadenti */
  const wire=(a,b,y,sag)=>`M${a.toFixed(1)} ${y.toFixed(1)}Q${((a+b)/2).toFixed(1)} ${(y+sag).toFixed(1)} ${b.toFixed(1)} ${(y+.6).toFixed(1)}`;
  const W=[wire(-20,p1[0],p1[2]+4,10),wire(p1[1],p2[0],p1[2],22),wire(p1[1],p2[0],p1[2]+4,26),wire(p2[1],p3[0],p2[2],18),wire(p2[1],p3[0],p2[2]+4,22),wire(p3[1],980,p3[2],8)].join('');
  const sv=x=>`<svg viewBox="0 0 960 120" preserveAspectRatio="xMidYMax slice" focusable="false">${x}</svg>`;
  const ink=`<g class="os-ink">${P.join('')}<path class="os-wire" d="${W}"/>`
    +`<path class="os-gr" d="M-10 ${G}.4C120 ${G-1}.2 240 ${G+1} 380 ${G}.2S640 ${G-.8} 760 ${G}.6S900 ${G}.1 970 ${G}.3"/></g>`;
  const fx=w==='pioggia'||w==='neve';
  /* lucine: appese ai due fili bassi, lungo la stessa curva */
  let xm='';if(!big&&osXmas()){const C=['var(--py)','var(--pr4)','var(--wc-sky)','var(--pr1)'];let i=0;
    for(const [a,b,y,sag] of [[p1[1],p2[0],p1[2]+4,26],[p2[1],p3[0],p2[2]+4,22]]){const n=Math.round((b-a)/19);
      for(let k=1;k<n;k++){const t=k/n,X=a+(b-a)*t,Y=(1-t)*(1-t)*y+2*t*(1-t)*(y+sag)+t*t*(y+.6)+3.2,c=C[i++%4];
        xm+=`${lit?`<circle class="os-xa" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5.5" style="fill:${c}"/>`:''}<circle class="os-xm" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="2.1" style="fill:${c}"/>`;}}}
  if(!big)return sv(L.join('')+(my||'')+ink+xm)+(fx?'<i class="os-fx"></i>':'');
  return {ground:sv(L.join(''))+(L2.length?`<div class="mos-lt">${sv(L2.join(''))}</div>`:'')+sv(ink),fx};}
function osDraw(){const el=$('#o-strip');if(!el)return;
  const f=osPhase(),w=osWx(),n=S.ready?Math.min(osClosed(),OS_SLOT.length):0,k=[f,w,n,osXmas(),isoDay()].join('|');if(k===OS.k)return;
  const from=OS.n==null||calm()?n:Math.min(OS.n,n);OS.k=k;if(S.ready)OS.n=n;
  el.dataset.f=f;el.dataset.w=w||'sereno';el.title=n?(n===1?'Una finestra accesa: hai chiuso un ticket oggi':`${n} finestre accese: i ticket chiusi oggi`):'';
  el.innerHTML=osBuild(f,w,false,osLit(n,from));}
function skyTick(){if(S.view==='oggi')osDraw();if(S.ready&&LOCAL&&cfg().meteo&&(!MT.data||Date.now()-MT.at>30*6e4))meteoLoad();skySet();}
document.addEventListener('visibilitychange',()=>{if(SKY.el)SKY.el.classList.toggle('zz',document.hidden);if(!document.hidden)skySet();});
skySet();setTimeout(skyTick,4000);setInterval(skyTick,10*6e4);
/* 16 dic: riquadro «Tablet» in Oggi: batteria, spazio, ultima copia notturna, ultimo aggiornamento. Gli stessi dati della finestra
   «Stato del tablet» (api/stato/tablet), richiesti al massimo ogni 5 minuti. Un valore preoccupante diventa rosso. */
const TS={at:0,data:null,busy:false,err:''};
async function tsLoad(){if(!LOCAL||TS.busy)return;TS.busy=true;
  try{const r=await fetch('api/stato/tablet',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);TS.data=await r.json();TS.err='';}
  catch(e){TS.err='Il tablet non risponde';}TS.at=Date.now();TS.busy=false;renderOggi();} /* 19 dic: sempre: se Oggi è nascosta, renderOggi la segna «da rifare» (prima restava lo scheletro grigio) */
function tabCard(card,A){if(!LOCAL)return '';const j=TS.data;
  if(!TS.busy&&(!TS.at||Date.now()-TS.at>5*6e4))setTimeout(tsLoad,0);
  if(!j)return card('#7f8c99','gear','Tablet',null,TS.err?`<p class="mini">${esc(TS.err)}</p>`:'<div class="skel" style="height:74px"></div>');
  const b=j.batteria,d=j.disco,bk=j.backup&&j.backup.ultimo,ag=j.aggiornamento||{},u=ag.ultimo;
  const bd=bk?-daysTo(bk):null,hm=t=>new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
  const uDay=u&&u.at?(isoDay(new Date(u.at))===isoDay()?'oggi alle '+hm(u.at):relDays(daysTo(isoDay(new Date(u.at)))).replace('scaduto da ','').replace('scaduto ieri','ieri')):'';
  const tile=(k,v,sub,bad,pct)=>`<div class="tb-t${bad?' bad':''}"><small>${k}</small><b>${v}</b>${pct!=null?`<i><u style="width:${Math.max(2,Math.min(100,pct))}%"></u></i>`:''}<span>${sub}</span></div>`;
  const used=d?Math.round((1-d.libero/d.totale)*100):null;
  const tiles=tile('Batteria',b?b.pct+'%':'—',b?(b.carica?'⚡ in carica':'a batteria'):'serve Termux:API',b&&b.pct<20&&!b.carica,b?b.pct:null)
    +tile('Spazio libero',d?fmtB(d.libero):'—',d?`usato il ${used}% di ${fmtB(d.totale)}`:'',d&&d.libero<2*1073741824,used)
    +tile('Copia notturna',bk?(bd<=0?'oggi':bd===1?'ieri':bd+' giorni fa'):'mai',bk?bk.split('-').reverse().join('/'):'nessuna copia',!bk||bd>=2)
    +tile('Aggiornamento',u?(u.ok?'✓ ':'✗ ')+(ag.versione||''):(ag.versione||'—'),ag.inCorso?'in corso…':ag.nuova?'nuova versione in arrivo':u?uDay:(ag.on?'automatico acceso':'automatico spento'),u&&!u.ok);
  return card('#7f8c99','gear','Tablet',null,`<button class="tb-g" type="button" data-oa="${A(()=>tabletModal())}" aria-label="Apri lo stato completo del tablet">${tiles}</button>`);}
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
  return card('var(--og)','star','Ricorrenze',null,`<div class="rows">${L.map(({r,d,n})=>{const a=ricAge(r,d);return `<button class="rowi" data-oa="${A(()=>ricModal(r))}" style="--c:${cc(n===0?'var(--cpp)':'var(--og)')}"><span class="dot"></span><span class="t">${RIC_ICO[r.tipo||'compleanno']} <b>${esc(r.nome)}</b>${a?` · ${a} anni`:''}</span><span class="s">${n===0?'oggi! 🎉':n===1?'domani':'tra '+n+' giorni'}</span></button>`;}).join('')}</div><button class="btn sm ghost" style="margin-top:10px" data-oa="${A(()=>ricAll())}" type="button">Tutte le ricorrenze</button>`);}
function ricAll(){const L=ricList().map(r=>({r,d:ricNext(r)})).sort((a,b)=>a.d.localeCompare(b.d));
  openModal(`<div class="mh"><h2>🎂 Ricorrenze</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">Ti avviso in Oggi, nel calendario e con una notifica alle 9 (anche qualche giorno prima, se vuoi).</p>
    <div class="rows" id="ric-l">${L.length?L.map(({r,d},i)=>{const n=daysTo(d),a=ricAge(r,d);return `<button class="rowi" data-ri="${i}" style="--c:#ffb020" type="button"><span class="dot"></span><span class="t">${RIC_ICO[r.tipo||'compleanno']} ${esc(r.nome)}${a?` · ${a} anni`:''}</span><span class="s">${esc(new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long'}).format(new Date(d+'T12:00')))} · ${n===0?'oggi':n===1?'domani':'tra '+n+' gg'}</span></button>`;}).join(''):'<p class="empty-s">Nessuna ricorrenza: aggiungi il primo compleanno.</p>'}</div>
    <div class="mf"><span class="sp"></span><button class="btn pri" id="ric-new" type="button">${ico('plus')}Aggiungi</button></div>`);
  $('#ric-l').onclick=e=>{const b=e.target.closest('[data-ri]');if(b)ricModal(L[+b.dataset.ri].r);};$('#ric-new').onclick=()=>ricModal(null);}
/* 16 dic: appuntamenti veri nel calendario (raccolta «eventi»): data, ora di inizio e fine (o tutto il giorno), luogo, note,
   e un avviso sul telefono quanto prima vuoi. L'avviso lo manda il tablet (reminderTick), quindi funziona anche a sito chiuso. */
const EV_AV=[[-1,'Nessun avviso'],[0,"All'ora dell'appuntamento"],[5,'5 minuti prima'],[10,'10 minuti prima'],[15,'15 minuti prima'],[30,'30 minuti prima'],[60,"Un'ora prima"],[120,'Due ore prima'],[1440,'Il giorno prima']];
const evList=()=>[...(CACHE.eventi||new Map()).entries()].map(([id,x])=>({id,...x})).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||''));
const evWhen=e=>e.time?(e.end?`${e.time}–${e.end}`:e.time):'tutto il giorno';
function eventModal(e,day){const isNew=!e;const lav=lsGet('capri-ev-av'),d=e?{...e}:{id:uid(),title:'',date:day||isoDay(),time:'',end:'',luogo:'',note:'',avviso:LOCAL?(lav!==''&&EV_AV.some(x=>x[0]===+lav)?+lav:30):-1};
  const allDay=!d.time;
  openModal(`<div class="mh"><h2>${isNew?'Nuovo appuntamento':'Appuntamento'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <form class="form" id="ef" autocomplete="off">
      <label class="f full"><span>Cosa</span><input name="title" maxlength="140" value="${esc(d.title)}" placeholder="Es. Dentista, riunione con Andrea, cena" ${isNew?'autofocus':''} required></label>
      <label class="f"><span>Giorno</span><input type="date" name="date" value="${esc(d.date)}" required></label>
      <label class="f row ev-ad"><input type="checkbox" name="allday" ${allDay?'checked':''}><span>Tutto il giorno</span></label>
      <label class="f ev-t"${allDay?' hidden':''}><span>Dalle</span><input type="time" name="time" value="${esc(d.time||'')}"></label>
      <label class="f ev-t"${allDay?' hidden':''}><span>Alle <em class="mut" style="font-style:normal;font-weight:400">(facoltativo)</em></span><input type="time" name="end" value="${esc(d.end||'')}"></label>
      <label class="f full"><span>Dove <em class="mut" style="font-style:normal;font-weight:400">(facoltativo)</em></span><input name="luogo" maxlength="160" value="${esc(d.luogo||'')}" placeholder="Indirizzo o nome del posto"></label>
      <label class="f full"${LOCAL?'':' hidden'}><span>Avvisami sul telefono</span><select name="avviso">${EV_AV.map(([v,l])=>`<option value="${v}" ${(d.avviso==null?-1:+d.avviso)===v?'selected':''}>${v===1440&&allDay?'Il giorno prima, alle 9':v>=0&&allDay&&v<1440?(v===0?'Il giorno stesso, alle 9':l):l}</option>`).join('')}</select></label>
      <label class="f full"><span>Note</span><textarea name="note" rows="3" maxlength="2000" placeholder="Cosa portare, a chi chiedere, numero di telefono…">${esc(d.note||'')}</textarea></label>
    </form>
    ${LOCAL?'<p class="mini" style="margin:0">L\'avviso arriva sui dispositivi dove hai attivato le notifiche di Capri (menu ⋯ → Notifiche).</p>':''}
    <div class="mf">${isNew?'':'<button class="btn danger" id="ef-del" type="button">Elimina</button>'}<span class="sp"></span>${d.luogo?`<a class="btn ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.luogo)}" target="_blank" rel="noopener noreferrer">Mappa</a>`:''}<button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="ef-ok" type="button">${isNew?'Aggiungi':'Salva'}</button></div>`);
  const f=$('#ef');f.allday.onchange=()=>{$$('#ef .ev-t').forEach(x=>x.hidden=f.allday.checked);if(!f.allday.checked&&!f.time.value){f.time.value='09:00';}};
  $('#ef-ok').onclick=async()=>{const title=f.title.value.trim(),date=f.date.value;if(!title){toast('Scrivi cosa devi fare','err');f.title.focus();return;}if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Scegli il giorno','err');return;}
    const time=f.allday.checked?'':f.time.value,end=f.allday.checked?'':f.end.value;
    if(time&&end&&end<=time){toast('L\'ora di fine viene prima di quella di inizio','err');return;}
    if(isNew&&LOCAL)lsSet('capri-ev-av',f.avviso.value); /* 16 dic: il prossimo appuntamento parte con lo stesso avviso */
    await put('eventi/'+d.id,{title,date,time,end:time?end:'',luogo:f.luogo.value.trim(),note:f.note.value.trim(),avviso:LOCAL?+f.avviso.value:-1,created:d.created||Date.now(),upd:Date.now()});
    closeModal();toast(isNew?'Appuntamento aggiunto':'Appuntamento salvato','ok');};
  f.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.tagName==='INPUT'){ev.preventDefault();$('#ef-ok').click();}});
  const del=$('#ef-del');if(del)del.onclick=async()=>{if(!armed(del))return;closeModal();await dropUndo('eventi/'+d.id,'Appuntamento eliminato');};}
SUBS.eventi=()=>{if(S.view==='oggi')renderOggi();if(S.view==='calendario')renderCal();};
function ricModal(r){const isNew=!r;const d=r?{...r}:{id:uid(),nome:'',d:'',tipo:'compleanno',prima:1};const yy=d.d&&+d.d.slice(0,4)>1900?d.d.slice(0,4):'';
  openModal(`<div class="mh"><h2>${isNew?'Nuova ricorrenza':'Ricorrenza'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
    <form class="form" id="rf"><label class="f full"><span>Chi o cosa</span><input name="nome" maxlength="80" value="${esc(d.nome)}" placeholder="Es. Mamma, Anniversario con Giulia" autofocus required></label>
    <div class="f full"><span>Tipo</span><div class="pick">${Object.entries({compleanno:'🎂 Compleanno',anniversario:'💍 Anniversario',altro:'📌 Altro'}).map(([k,l])=>`<label><input type="radio" name="tipo" value="${k}" ${d.tipo===k?'checked':''}><b>${l}</b></label>`).join('')}</div></div>
    <label class="f"><span>Giorno e mese</span><input type="date" name="d" value="${esc(d.d?(yy||'2000')+d.d.slice(4):'')}" required></label>
    <label class="f"><span>Anno <em class="mut" style="font-style:normal;font-weight:400">(se lo sai, per gli anni)</em></span><input name="y" inputmode="numeric" maxlength="4" value="${esc(yy)}" placeholder="Es. 1965"></label>
    <label class="f full"><span>Avvisami anche</span><select name="prima">${[[0,'Solo il giorno stesso'],[1,'Il giorno prima'],[3,'3 giorni prima'],[7,'Una settimana prima']].map(([v,l])=>`<option value="${v}" ${(+d.prima||0)===v?'selected':''}>${l}</option>`).join('')}</select></label></form>
    <div class="mf">${isNew?'':'<button class="btn ghost danger" id="rf-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="rf-ok" type="button">Salva</button></div>`);
  $('#rf').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('#rf-ok').click();}}); /* 16 dic: Invio salva, come negli appuntamenti */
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
    <div class="st-cat">${Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,n])=>{const c=catOf('tcats',k);return `<div><span>${esc(k)}</span><i style="--w:${n/cmx*100}%;--c:${cc(esc(c?c.c:'#9a9aa3'))}"></i><b>${n}</b></div>`;}).join('')||'<p class="mini">Nessun ticket aperto 🎉</p>'}</div>
    <h3 class="st-h">Il giorno in cui chiudi di più: <b style="color:var(--cpg)">${['lunedì','martedì','mercoledì','giovedì','venerdì','sabato','domenica'][best]}</b></h3>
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
const notifData=()=>({tickets:S.tickets,abb:[],spese:[],diary:S.diary,habits:[],cfg:{name:cfg().name}});
async function testNotif(slot){
  const sl=slot||CapriDigest.slots(notifCfg())[0];
  const p=CapriDigest.forSlot(sl,notifData(),new Date())||{title:'Capri',body:'Oggi questa notifica non partirebbe: non c\'è niente da segnalare ✨'};
  try{const reg=await swReady();await reg.showNotification(p.title,{body:p.body,icon:'icon-192.png',badge:'badge-96.png',tag:'capri-test-'+(sl.id||''),data:{url:p.url||'./#oggi'}});toast('Anteprima inviata','ok');}
  catch(e){toast('Anteprima non riuscita: '+errMsg(e),'err');}
}
/* ---------- Editor notifiche (21 dic): modelli delle push (usati dal server, server/notifiche.mjs) e aspetto degli avvisi dentro Capri ----------
   config/main.notifiche = {tpl:{bg:{t,b},…} (vuoto = predefinito), ui:{sz:s|m|l, col:''|giallo|lavanda|salvia|rosa|cielo|sabbia|china, pos:basso|alto}} */
const NTUI_COL=[['','Carta'],['giallo','Giallo'],['lavanda','Lavanda'],['salvia','Salvia'],['rosa','Rosa'],['cielo','Cielo'],['sabbia','Sabbia'],['china','China']];
const ntUi=()=>{const u=(S.cfg&&S.cfg.notifiche&&S.cfg.notifiche.ui)||{};return {sz:['s','m','l'].includes(u.sz)?u.sz:'m',col:NTUI_COL.some(c=>c[0]===u.col)?u.col:'',pos:u.pos==='alto'?'alto':'basso'};};
function ntUiApply(u){const h=document.documentElement;h.dataset.ntsz=u.sz;h.dataset.ntpos=u.pos;if(u.col)h.dataset.ntcol=u.col;else delete h.dataset.ntcol;try{localStorage.setItem('capri-ntui',JSON.stringify(u));}catch(e){}}
try{const u=JSON.parse(localStorage.getItem('capri-ntui')||'null');if(u&&u.sz)ntUiApply(u);}catch(e){}
const NT_EMO=['☕️','🌙','🗞','⏰','📅','🎂','🔔','✨','🌤','🎫','📌','💬'];
const NT_EMO_RE=/^(?:[\u2600-\u27BF]|[\uD83C-\uD83E][\uDC00-\uDFFF])\uFE0F?\s*/;
function ntEditor(root,on){
  const ui=ntUi(),saved=clone((S.cfg&&S.cfg.notifiche&&S.cfg.notifiche.tpl)||{});let T=null,k='bg',last='t',pt=0,seq=0;
  const tp=x=>saved[x]||(saved[x]={t:'',b:''});
  const cur=()=>({t:tp(k).t||T[k].t,b:tp(k).b||T[k].b});
  root.innerHTML=`<h3 id="nte-h">Editor notifiche</h3>
  <p class="nte-sys">Sul telefono grandezza e colore delle notifiche li decide il sistema (iPhone o Android): da qui scegli l'emoji iniziale e il testo. Grandezza, colore e posizione valgono per gli avvisi dentro Capri.</p>
  <div class="nte-body">${LOCAL?'<p class="mini">Carico i modelli…</p>':'<p class="mini">I modelli delle notifiche si cambiano dal tablet: aprilo da casa o con Tailscale.</p>'}</div>
  <h4>Avvisi dentro Capri</h4>
  <div class="nte-ui">
    <div class="nte-row"><span>Grandezza</span><div class="seg nte-seg" data-u="sz">${[['s','Piccola'],['m','Media'],['l','Grande']].map(([v,n])=>`<button type="button" data-v="${v}" aria-pressed="${ui.sz===v}">${n}</button>`).join('')}</div></div>
    <div class="nte-row"><span>Colore</span><div class="nte-col" data-u="col">${NTUI_COL.map(([v,n])=>`<button type="button" class="nte-sw" data-v="${v}" data-c="${v||'carta'}" aria-pressed="${ui.col===v}" title="${n}" aria-label="${n}"></button>`).join('')}</div></div>
    <div class="nte-row"><span>Posizione</span><div class="seg nte-seg" data-u="pos">${[['basso','In basso'],['alto','In alto']].map(([v,n])=>`<button type="button" data-v="${v}" aria-pressed="${ui.pos===v}">${n}</button>`).join('')}</div></div>
  </div>`;
  root.querySelector('.nte-ui').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const g=b.parentElement.dataset.u;ui[g]=b.dataset.v;
    b.parentElement.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));ntUiApply(ui);
    $$('#toasts .toast').forEach(x=>x.remove());toast(g==='sz'?'Così sarà grande un avviso':g==='col'?'Così sarà colorato un avviso':'Gli avvisi compariranno qui','ok');});
  const body=root.querySelector('.nte-body');
  const prev=()=>{clearTimeout(pt);pt=setTimeout(async()=>{const my=++seq,el=root.querySelector('#nte-prev');if(!el)return;const c=cur();
    try{const j=await dlApi('POST','api/notifiche/prova',{k,t:c.t,b:c.b,invia:false});if(my!==seq)return;
      el.innerHTML=`<div class="np-app"><svg><use href="#i-logo"/></svg><span>CAPRI</span><small>adesso</small></div><b>${esc(j.payload.title)}</b><p>${esc(j.payload.body)}</p>`;}
    catch(er){if(my===seq)el.innerHTML=`<p class="mini" style="margin:0">Anteprima non disponibile: ${esc(errMsg(er))}</p>`;}},220);};
  const draw=()=>{const d=T[k],c=cur();
    body.innerHTML=`<div class="nte-tabs" role="tablist">${Object.entries(T).map(([x,v])=>`<button type="button" role="tab" data-k="${x}" aria-selected="${x===k}">${esc(v.n)}${(tp(x).t||tp(x).b)?' <i>•</i>':''}</button>`).join('')}</div>
    <div class="nte-emo" aria-label="Emoji iniziale del titolo">${NT_EMO.map(m=>`<button type="button" data-emo="${m}">${m}</button>`).join('')}<button type="button" data-emo="" title="Senza emoji">∅</button></div>
    <label class="nte-f">Titolo <small id="nte-tc"></small><input id="nte-t" maxlength="160" value="${esc(c.t)}" autocomplete="off"></label>
    <label class="nte-f">Testo <small id="nte-bc"></small><textarea id="nte-b" rows="6" maxlength="800">${esc(c.b)}</textarea></label>
    <p class="mini nte-warn" id="nte-warn" hidden></p>
    <p class="mini nte-hint">Tocca un segnaposto per inserirlo: si riempie con i dati veri. Una riga (o un pezzo tra «·») con segnaposto vuoti sparisce. Testo semplice, titolo fino a 80 caratteri, testo fino a 400; se resta vuoto si usa il predefinito.</p>
    <div class="nte-ph">${Object.entries(d.v).map(([v,h])=>`<button type="button" data-ph="${v}" title="${esc(h)}"><b>{${v}}</b><small>${esc(h)}</small></button>`).join('')}</div>
    <div class="notif-prev" id="nte-prev"><p class="mini" style="margin:0">Anteprima…</p></div>
    <div class="nte-act"><button class="btn sm ghost" type="button" id="nte-reset">Ripristina predefinito</button><span class="sp"></span><button class="btn sm" type="button" id="nte-try">${ico('bell')}Prova</button></div>`;
    cnt();prev();};
  const cnt=()=>{const t=$('#nte-t'),b=$('#nte-b');if(!t)return;$('#nte-tc').textContent=t.value.length+'/80';$('#nte-bc').textContent=b.value.length+'/400';
    $('#nte-tc').classList.toggle('over',t.value.length>160);$('#nte-bc').classList.toggle('over',b.value.length>800);
    const bad=[...new Set((t.value+'\n'+b.value).match(/\{[^{}\s]{1,24}\}/g)||[])].filter(x=>!(x.slice(1,-1) in T[k].v)),w=$('#nte-warn');
    w.hidden=!bad.length;w.textContent=bad.length?'Segnaposto che Capri non conosce (verranno tolti): '+bad.join(' '):'';};
  const store=()=>{const t=$('#nte-t').value,b=$('#nte-b').value;tp(k).t=t===T[k].t?'':t;tp(k).b=b===T[k].b?'':b;cnt();prev();};
  body.addEventListener('input',e=>{if(e.target.id==='nte-t'||e.target.id==='nte-b')store();});
  body.addEventListener('focusin',e=>{if(e.target.id==='nte-t')last='t';if(e.target.id==='nte-b')last='b';});
  body.addEventListener('click',async e=>{
    const tab=e.target.closest('[data-k]');if(tab){k=tab.dataset.k;draw();return;}
    const ph=e.target.closest('[data-ph]');if(ph){const f=$(last==='t'?'#nte-t':'#nte-b'),s='{'+ph.dataset.ph+'}',a=f.selectionStart??f.value.length,z=f.selectionEnd??a;
      f.value=f.value.slice(0,a)+s+f.value.slice(z);f.focus();try{f.setSelectionRange(a+s.length,a+s.length);}catch(er){}store();return;}
    const em=e.target.closest('[data-emo]');if(em){const f=$('#nte-t');f.value=(em.dataset.emo?em.dataset.emo+' ':'')+f.value.replace(NT_EMO_RE,'');store();return;}
    if(e.target.closest('#nte-reset')){saved[k]={t:'',b:''};draw();toast('Ripristinato il testo predefinito','ok');return;}
    const tr=e.target.closest('#nte-try');if(tr){tr.disabled=true;const c=cur();
      try{const j=await dlApi('POST','api/notifiche/prova',{k,t:c.t,b:c.b,invia:!!on});
        if(on)toast(j.sent?'Prova inviata al telefono':'Nessun dispositivo iscritto',j.sent?'ok':'err');
        else{const reg=await swReady();await reg.showNotification(j.payload.title,{body:j.payload.body,icon:'icon-192.png',badge:'badge-96.png',tag:'capri-prova-'+k,data:{url:j.payload.url}});}}
      catch(er){toast('Prova non riuscita: '+errMsg(er),'err');}tr.disabled=false;}});
  if(LOCAL)dlApi('GET','api/notifiche/tipi').then(j=>{T=j.tipi;for(const x of Object.keys(j.tpl||{}))if(!saved[x])saved[x]=j.tpl[x];draw();}).catch(er=>{body.innerHTML=`<p class="mini">Modelli non disponibili: ${esc(errMsg(er))}</p>`;});
  return {value:()=>{const tpl={};for(const [x,v] of Object.entries(saved))if(v&&(v.t||v.b))tpl[x]={t:String(v.t||'').slice(0,160),b:String(v.b||'').slice(0,800)};return {tpl,ui:{...ui}};}};
}
function notifModal(){
  const on=pushOnHere(),devs=CACHE.push?CACHE.push.size:0,needInstall=isIOS&&!standalone();
  let list=clone(CapriDigest.slots(notifCfg())).map((x,i)=>({id:x.id||('s'+(i+1)),h:+x.h||0,kind:x.kind||'riepilogo',days:Array.isArray(x.days)?x.days:CapriDigest.ALL.slice(),title:x.title||'',text:x.text||''}));
  let sel=0,keepUi=false;
  openModal(`<div class="mh"><h2>Notifiche</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">Decidi quante notifiche ricevere, a che ora, in quali giorni e cosa devono dirti. Le notifiche con i ticket o le scadenze partono solo se c'è qualcosa da segnalare.</p>
  ${needInstall?`<div class="note-box" style="margin-bottom:14px;border-color:var(--u2)"><b>Prima un passaggio su iPhone</b><br>Le notifiche funzionano solo dall'app installata: in Safari tocca Condividi → “Aggiungi alla schermata Home”, poi apri Capri dall'icona e torna qui.</div>`:''}
  <div class="mom" id="mom"><h3>Momenti</h3>${[['bg','☕️ Buongiorno','meteo, una frase, ticket di oggi, primo appuntamento, scheda Fitness'],['bn','🌙 Buonanotte','«com\'è andata?»: apre una pagina del Diary già pronta (non parte se hai già scritto)'],['dom','🗞 Domenica sera','la tua settimana: notifica e vignetta in Oggi (domenica e lunedì)'],['nota','💬 Capri ti nota','una riga al giorno in Oggi, al massimo']].map(([k,t,d])=>{const m=momCfg()[k];return `<label class="mom-r"><input type="checkbox" data-mk="${k}" ${m.on!==false?'checked':''}><span><b>${t}</b><small>${esc(d)}</small></span>${m.at&&LOCAL?`<input type="time" data-mt="${k}" value="${esc(m.at)}" aria-label="Ora">`:''}${m.at&&LOCAL?`<button class="btn sm ghost" type="button" data-mp="${k}">Prova</button>`:''}</label>`;}).join('')}</div>
  <h3 style="margin:18px 0 8px;font-size:15px">Riepiloghi</h3>
  <div id="sl-list" class="slots"></div>
  <button class="btn ghost sm" id="sl-add" type="button" style="margin-top:10px">${ico('plus')}Aggiungi una notifica</button>
  <h3 style="margin:20px 0 8px;font-size:15px">Anteprima</h3>
  <div class="notif-prev" id="sl-prev"></div>
  <section class="nte" id="nte" aria-labelledby="nte-h"></section>
  <p class="mini" style="margin-top:10px">${on?'✅ Attive su questo dispositivo.':'Non ancora attive su questo dispositivo.'}${devs?` Dispositivi iscritti: ${devs}.`:''} Possono arrivare con qualche minuto di ritardo rispetto all'ora scelta.</p>
  <div class="mf">${on?'<button class="btn danger" id="nt-off" type="button">Disattiva qui</button><button class="btn ghost" id="nt-test" type="button">Prova sul telefono</button>':''}<span class="sp"></span><button class="btn pri" id="nt-on" type="button">${on?'Salva':'Salva e attiva'}</button></div>`,{wide:true,close:()=>{if(!keepUi)ntUiApply(ntUi());}});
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
  draw();const NE=ntEditor($('#nte'),on);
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
    const mom=momCfg();$$('#mom [data-mk]').forEach(i=>{mom[i.dataset.mk].on=i.checked;});$$('#mom [data-mt]').forEach(i=>{if(/^\d{2}:\d{2}$/.test(i.value))mom[i.dataset.mt].at=i.value;});
    await put('config/main',{...(S.cfg||{}),momenti:mom,notifiche:(keepUi=true,NE.value()),notify:{...notifCfg(),on:true,weeklyAdded:true,slots:list.map(x=>({id:x.id,h:x.h,kind:x.kind,days:x.days,...(x.kind==='custom'?{title:x.title.trim(),text:x.text.trim()}:{})}))}});
    return true;
  };
  $('#nt-on').onclick=async()=>{const b=$('#nt-on');b.disabled=true;if(!await saveCfg()){b.disabled=false;return;}
    if(!on){b.textContent='Attivazione…';const ok=await enableNotif();if(ok){toast('Notifiche attive ✨','ok');closeModal();setTimeout(()=>testNotif(list[0]),400);renderOggi();return;}b.disabled=false;b.textContent='Salva e attiva';return;}
    closeModal();toast('Notifiche salvate','ok');};
  const t=$('#nt-test');if(t)t.onclick=()=>testNotif(list[sel]||list[0]);
  $('#mom').addEventListener('click',async e=>{const b=e.target.closest('[data-mp]');if(!b)return;e.preventDefault();b.disabled=true;
    try{const j=await dlApi('POST','api/momenti/prova',{k:b.dataset.mp,invia:on});if(on)toast(j.sent?'Inviata':'Nessun dispositivo iscritto','ok');else{const reg=await swReady();await reg.showNotification(j.payload.title,{body:j.payload.body,icon:'icon-192.png',badge:'badge-96.png',tag:'capri-test-'+b.dataset.mp,data:{url:j.payload.url}});}}
    catch(er){toast('Prova non riuscita: '+errMsg(er),'err');}b.disabled=false;});
  const off=$('#nt-off');if(off)off.onclick=async()=>{if(!armed(off))return;await disableNotif();closeModal();toast('Notifiche disattivate su questo dispositivo','ok');renderOggi();};
}

/* ================= DIARY ================= */
S.diary=[];S.df={cat:'',q:'',tag:''};
const dcatCol=n=>(cfg().dcats.find(c=>c.n===n)||{}).c||'#9a9aa3';
function inl(s){return s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/==([^=\s][^=]*)==/g,'<mark>$1</mark>').replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');}
const DEV_CAT='Sviluppo Capri'; // categoria del Diary con le spiegazioni passo passo delle modifiche (docs/diario/)
const MAN_CAT='Manuale networking'; // manuali importati da docs/manuali/ (15 dic)
const dAuto=x=>!!(x&&(x.dev||x.man)); // appunti scritti da Capri, non da Nico: fuori dalle statistiche
/* 15 dic: diagrammi disegnati da Capri dentro il testo (niente immagini da fuori, si adattano a chiaro/scuro).
   ```schema  una riga = una fila: [riquadro]  (nuvola)  {evidenziato}  [[a;b;c]] gruppo in colonna, frecce -->  <-->  --testo-->  ==tunnel==>  --x--> (bloccato);
              «[PC|192.168.1.10]» = due righe; «v testo» = freccia in giù tra le file.
   ```pila    «Titolo | descrizione» (con gli spazi attorno a |) = strati uno sopra l'altro.
   ```campi   «valore | spiegazione» = striscia a pezzi colorati con la legenda sotto.
   In tutti: «!colore» in fondo (rosso arancio giallo verde blu viola grigio marrone; «!arancio+bianco» = a righe). Il testo passa da esc(). */
const MD_COLS={rosso:'r',arancio:'a',giallo:'g',verde:'v',blu:'b',viola:'p',grigio:'n',marrone:'m'};
function mdCol(t){const m=String(t).match(/\s*!([a-z]+)(\+bianco)?\s*$/i);const k=m&&MD_COLS[m[1].toLowerCase()];return k?[t.slice(0,m.index),' mc-'+k+(m[2]?' mc-st':'')]:[t,''];}
function mdNode(t,kind){const[x,c]=mdCol(t.trim());const p=x.split('|');return`<span class="dg-n dg-${kind}${c}"><b>${inl(esc(p[0].trim()))}</b>${p.slice(1).map(y=>`<small>${inl(esc(y.trim()))}</small>`).join('')}</span>`;}
const MD_DRAW={
  schema(src){
    const RX=/\[\[([^\]]*)\]\]|\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\}|(<?)(--|==)(?:([^<>\[\]{}()\-=][^<>\[\]{}()]*?)\6)?(>?)/g;
    return'<div class="dg" role="img">'+src.split('\n').filter(l=>l.trim()).map(l=>{
      const v=l.match(/^\s*([v^])(?:\s+(.*))?$/);if(v)return`<div class="dg-v${v[1]==='^'?' up':''}"><i></i>${v[2]?`<span>${inl(esc(v[2]))}</span>`:''}</div>`;
      let o='',m,nn=0;RX.lastIndex=0;
      while((m=RX.exec(l))){
        if(m[1]!==undefined||m[2]!==undefined||m[3]!==undefined||m[4]!==undefined)nn++;
        if(m[1]!==undefined)o+='<span class="dg-g">'+m[1].split(';').filter(x=>x.trim()).map(x=>mdNode(x,'box')).join('')+'</span>';else if(m[2]!==undefined)o+=mdNode(m[2],'box');else if(m[3]!==undefined)o+=mdNode(m[3],'cloud');else if(m[4]!==undefined)o+=mdNode(m[4],'hi');
        else{const lab=(m[7]||'').trim(),x=/^x$/i.test(lab);o+=`<span class="dg-a${m[5]?' l':''}${m[8]?' r':''}${m[6]==='=='?' t':''}${x?' x':''}">${lab&&!x?`<i>${inl(esc(lab))}</i>`:x?'<i>✕</i>':''}<u></u></span>`;}}
      return`<div class="dg-r${nn>2?' dg-lg':''}">${o}</div>`;}).join('')+'</div>';}, /* dg-lg: catena di 3 o più riquadri, sul telefono va in verticale */
  pila(src){return'<div class="pl">'+src.split('\n').filter(l=>l.trim()).map(l=>{const[x,c]=mdCol(l);const p=x.split(/\s\|\s/);return`<div class="pl-r${c}"><b>${inl(esc(p[0].trim()))}</b>${p[1]!==undefined?`<span>${inl(esc(p.slice(1).join(' | ').trim()))}</span>`:''}</div>`;}).join('')+'</div>';},
  campi(src){const R=src.split('\n').filter(l=>l.trim()).map(l=>{const[x,c]=mdCol(l);const m=x.match(/\s\|\s/);const i=m?m.index:-1;return{v:(i<0?x:x.slice(0,i)).trim(),d:i<0?'':x.slice(i+3).trim(),c:c||' mc-n'};});
    return`<div class="cp"><div class="cp-s">${R.map(r=>`<span class="cp-g${r.c}"><code>${esc(r.v)}</code></span>`).join('')}</div><ul class="cp-l">${R.filter(r=>r.d).map(r=>`<li><i class="${r.c.trim()}"></i><code>${esc(r.v)}</code> ${inl(esc(r.d))}</li>`).join('')}</ul></div>`;}
};
/* 16 dic: md è una funzione pura (stesso testo → stesso HTML): tengo in memoria gli ultimi risultati.
   Il Diary ridisegnava a ogni ingresso le anteprime di tutte le pagine, compresi tabelle e diagrammi dei manuali. */
const MD_MEMO=new Map();
function md(t){t=String(t||'');const k=MD_MEMO.get(t);if(k!==undefined)return k;const h=mdRaw(t);if(MD_MEMO.size>400)MD_MEMO.clear();MD_MEMO.set(t,h);return h;}
function mdRaw(t){
  /* 15 dic: oltre a liste, titoli e codice, il Diary sa disegnare quello che serve a un manuale:
     «## » titolo di sezione, «### » sottotitolo, «> » riquadro (nota, attenzione), tabelle con «|» («\\|» = barra dentro una cella), «---» linea. Tutto passa da esc(). */
  return String(t||'').split('```').map((b,i)=>{
    if(i%2){const lg=(b.match(/^([\w-]*)\n/)||[])[1]||'',src=b.replace(/^[\w-]*\n/,'').replace(/\n$/,'');if(MD_DRAW[lg])return MD_DRAW[lg](src);return`<pre><code>${esc(src)}</code></pre>`;}
    let out='',list='',quote=[],table=[];
    const flushQ=()=>{if(!quote.length)return;const k=quote[0].match(/^\s*\[!(nota|attenzione|consiglio|esempio)\]\s*(.*)$/i);let cls='',tt='';
      if(k){const t=k[1].toLowerCase();cls=' class="co co-'+t+'"';tt='<p class="co-t">'+(k[2]?inl(k[2]):{nota:'Nota',attenzione:'Attenzione',consiglio:'Consiglio',esempio:'Esempio'}[t])+'</p>';quote=quote.slice(1);}
      out+='<blockquote'+cls+'>'+tt+quote.map(q=>q.trim()?'<p>'+inl(q)+'</p>':'').join('')+'</blockquote>';quote=[];};
    const cells=r=>r.trim().replace(/\\\|/g,'\u0001').replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>inl(c.trim().replace(/\u0001/g,'|')));
    const flushT=()=>{if(!table.length)return;const rows=table.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r));const sep=table.length>1&&/^\s*\|?\s*:?-{2,}/.test(table[1]);
      const head=sep?rows.shift():null;out+='<div class="md-tw"><table>'+(head?'<thead><tr>'+cells(head).map(c=>'<th>'+c+'</th>').join('')+'</tr></thead>':'')+'<tbody>'+rows.map(r=>'<tr>'+cells(r).map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';table=[];};
    const closeList=()=>{if(list){out+=`</${list}>`;list='';}};
    for(const l of esc(b).split('\n')){
      const q=l.match(/^\s*&gt;\s?(.*)$/);if(q){closeList();flushT();quote.push(q[1]);continue;}flushQ();
      if(/^\s*\|.*\|\s*$/.test(l)){closeList();table.push(l);continue;}flushT();
      const m=l.match(/^\s*[-*•]\s+(.*)$/),o=!m&&l.match(/^\s*\d{1,3}[.)]\s+(.*)$/);
      if(m||o){const t=m?'ul':'ol';if(list!==t){closeList();out+=`<${t}>`;list=t;}out+='<li>'+inl((m||o)[1])+'</li>';continue;}
      closeList();
      if(/^\s*(-{3,}|\*{3,})\s*$/.test(l)){out+='<hr>';continue;}
      const h=l.match(/^(#{1,3})\s+(.*)$/);
      if(h){out+=(h[1].length===3?'<h5>':'<h4>')+inl(h[2])+(h[1].length===3?'</h5>':'</h4>');continue;}
      if(l.trim())out+='<p>'+inl(l)+'</p>';
    }
    closeList();flushQ();flushT();return out;
  }).join('');
}
const dTags=x=>(x.tags||[]).filter(Boolean);
function dStreak(){
  const days=new Set(S.diary.filter(x=>!dAuto(x)).map(x=>x.date).filter(Boolean));let n=0;const d=new Date();
  if(!days.has(isoDay(d)))d.setDate(d.getDate()-1);
  while(days.has(isoDay(d))){n++;d.setDate(d.getDate()-1);}
  return n;
}
/* pagine del quaderno aperto (S.nf.fald: '' tutte, '~' senza categoria), con ricerca e tag */
function dFiltered(){
  const F=S.nf.fald,tag=S.df.tag,q=(S.nf.q||'').toLowerCase();let a=S.diary.slice();
  if(F==='~')a=a.filter(x=>!x.cat);else if(F)a=a.filter(x=>x.cat===F);
  if(tag)a=a.filter(x=>dTags(x).includes(tag));
  if(q)a=a.filter(x=>[x.title,x.body,x.cat,...dTags(x)].join(' ').toLowerCase().includes(q));
  return a.sort((x,y)=>(!!y.pin-!!x.pin)||String(y.date||'').localeCompare(String(x.date||''))||(y.created||0)-(x.created||0));
}
function renderDiary(){renderQuaderni();} /* 16 dic: il Diary è dentro i Quaderni */
/* statistiche del Diary (riquadro richiudibile dei Quaderni): si calcolano solo a riquadro aperto */
function dyStats(){const all=S.diary,now=new Date(),wk=new Date(now);wk.setDate(now.getDate()-6);const wks=isoDay(wk);
  const week=all.filter(x=>!dAuto(x)&&String(x.date||'')>=wks).length,streak=dStreak();
  const used=new Set(all.map(x=>x.cat).filter(Boolean)).size;
  $('#dy-stats').innerHTML=[[all.length,'Pagine in totale','var(--dy)'],[week,'Negli ultimi 7 giorni','var(--ink)'],[streak,streak===1?'Giorno di fila':'Giorni di fila','var(--cpg)'],[used,'Quaderni usati','var(--mut)']].map(([n,l,c])=>`<div class="stat static" style="--c:${cc(c)}"><b>${n}</b><span>${l}</span></div>`).join('');
  const last=all.filter(x=>!dAuto(x)).sort((a,b)=>(b.created||0)-(a.created||0))[0];
  $('#dy-sum').innerHTML=all.length?`${week?`Negli ultimi 7 giorni hai annotato <b>${week} ${plural(week,'cosa','cose')}</b>.`:'Questa settimana non hai ancora annotato niente.'}${last?` L'ultima: <b>${esc(last.title||'senza titolo')}</b>${last.cat?` in ${esc(last.cat)}`:''}.`:''}`:'Annota quello che impari al lavoro: comandi, procedure, consigli, errori da non ripetere. Tutto diviso per quaderni e sempre ricercabile.';}

/* ================= QUADERNI (16 dic): Note e Diary in una sezione sola =================
   Quaderno aperto = S.nf.fald ('' tutti, '~' sparsi, nome). Filtro = S.nf.f (tutte, note, pagine, pin, liste, leggi). Ricerca = S.nf.q. Tag di una pagina = S.df.tag.
   I dati non cambiano raccolta: note in `note` (campo fald), pagine in `diary` (campo cat). Elenco unico in ordine di data, fissate prima. */
/* data di una pagina come momento: l'ora di creazione se è dello stesso giorno, altrimenti mezzogiorno della sua data */
const qPgTs=x=>{const d=String(x.date||''),c=x.created||0;if(c&&isoDay(new Date(c))===d)return c;const t=Date.parse(d+'T12:00:00');return isNaN(t)?c:t;};
function qItems(){const f=S.nf.f,tag=S.df.tag;
  const ns=f==='pagine'||tag?[]:nFiltered().map(n=>({t:'n',k:n.id,x:n,pin:n.pin?1:0,ts:n.upd||n.created||0}));
  const ps=f==='note'||f==='liste'?[]:dFiltered().filter(x=>f!=='pin'||x.pin).map(x=>({t:'d',k:'d:'+x.id,x,pin:x.pin?1:0,ts:qPgTs(x)}));
  return ns.concat(ps).sort((a,b)=>(b.pin-a.pin)||(b.ts-a.ts));}
/* righe dell'elenco: «Fissate» e un titolo per mese (come nel Diary). La chiave serve a morphList per non rifare le schede uguali */
function qRows(items){const out=[];let cur='',pinH=false;
  for(const it of items){if(it.pin){if(!pinH){pinH=true;out.push({k:'m:pin',h:'<h2 class="dy-m" data-id="m:pin">Fissate</h2>'});}out.push(it);continue;}
    const m=it.ts?isoDay(new Date(it.ts)).slice(0,7):'';if(m&&m!==cur){cur=m;out.push({k:'m:'+m,h:`<h2 class="dy-m" data-id="m:${esc(m)}">${esc(monthLabel(m))}</h2>`});}out.push(it);}
  return out;}
const qHtml=r=>r.h||(r.h=r.t==='n'?nCard(r.x).replace('class="nt','class="q-item nota nt'):qPage(r.x,dcatCol(r.x.cat),!!S.nf.fald&&S.nf.fald!=='~'));
function qHead(){const h=$('#q-head');if(!h)return;const F=S.nf.fald;
  const nn=F==='~'?S.notes.filter(n=>!n.fald).length:F?S.notes.filter(n=>n.fald===F).length:S.notes.length;
  const np=F==='~'?S.diary.filter(x=>!x.cat).length:F?S.diary.filter(x=>x.cat===F).length:S.diary.length;
  const c=F==='~'?'var(--py)':F?(qCats().find(x=>x.n===F)||{}).c:'var(--cl)',k=F==='~'?'sparsi':F?qCover(F):'tutte';h.style.setProperty('--c',cc(c||'var(--gry)'));
  h.innerHTML=`<svg class="qc" aria-hidden="true"><use href="#qc-${k}"/></svg><b>${esc(F==='~'?'Sparsi':F||'Tutti i quaderni')}</b><small>${nn} ${plural(nn,'nota','note')} · ${np} ${plural(np,'pagina','pagine')}</small><button class="btn ghost sm ic-m" id="q-cm" type="button" aria-label="Gestisci i quaderni" title="Gestisci i quaderni">${ico('tag')}<span class="bl">Gestisci</span></button>`;}
const QL={L:[],i:0,io:null,key:'',fald:''};
function renderQuaderni(){
  const g=$('#q-list');if(!g)return;const f=S.nf.f;
  $$('#n-filter button').forEach(b=>{const on=b.dataset.v===f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  const pn=S.notes.filter(n=>n.pin).length;
  $('#n-sum').innerHTML=S.notes.length||S.diary.length?`${S.notes.length} ${plural(S.notes.length,'nota','note')} e ${S.diary.length} ${plural(S.diary.length,'pagina','pagine')}${pn?`; ${pn} ${plural(pn,'nota fissata','note fissate')} anche in Oggi`:''}. Si salvano da sole mentre scrivi.`:'Appunti, liste e pagine di quello che impari, divisi per quaderni. Si salvano da sole.';
  $('#dy-tagf').innerHTML=S.df.tag?`<button class="tag on" type="button" data-untag>#${esc(S.df.tag)} ×</button>`:'';
  if($('#q-stats').open)dyStats();
  if(!S.ready)return;nShelf();qHead();
  {const sh=$('#n-shelf'),on=sh&&sh.querySelector('.nq.on'); /* quaderno aperto da codice e fuori dallo scaffale (telefono): lo porto in vista, senza muovere la pagina */
    if(QL.fald!==S.nf.fald&&on&&sh.offsetParent){QL.fald=S.nf.fald;const r=on.getBoundingClientRect(),q=sh.getBoundingClientRect();if(r.left<q.left||r.right>q.right)sh.scrollLeft+=r.left-q.left-(q.width-r.width)/2;}}
  {const ft=fotoBar(qFoto(S.nf.fald)&&f==='tutte'&&!S.nf.q&&!S.df.tag); /* quaderno fotografico: provino o posti da visitare al posto dell'elenco */
    if(ft==='album'||ft==='visita'){QL.key='';QL.L=[];QL.i=0;if(QL.io)QL.io.disconnect();g.classList.remove('ltw');g.dataset.mk='';return ft==='album'?foAlbum(g):foVisita(g);}}
  if(f==='leggi'&&LOCAL){QL.key='';QL.L=[];QL.i=0;if(QL.io)QL.io.disconnect();g.classList.add('ltw');g.dataset.mk='';return renderLetture(g);}g.classList.remove('ltw');
  const rows=qRows(qItems()),key=[S.nf.fald,f,S.nf.q,S.df.tag].join('\u0001'),keep=key===QL.key?QL.i:0;QL.key=key;
  if(!rows.length){QL.L=[];QL.i=0;if(QL.io)QL.io.disconnect();g.dataset.mk='';const any=S.notes.length||S.diary.length,flt=S.nf.q||S.df.tag||f!=='tutte';
    g.innerHTML=!any?`<div class="empty">${emptyBot('note')}<b>I quaderni sono vuoti</b>Scrivi una nota, una lista o una pagina.<button class="btn pri sm" type="button" data-qplus>Nuova</button></div>`
      :flt?`<div class="empty">${emptyBot('search')}<b>Niente trovato</b>Cambia filtro o ricerca.</div>`
      :`<div class="empty">${emptyBot('note')}<b>Quaderno vuoto</b>Una nota entra qui solo se la crei da questo quaderno.<button class="btn pri sm" type="button" data-qplus>Scrivi qui</button></div>`;return;}
  /* si disegnano le prime 14 righe (o quante ne vedevi già, se è cambiato solo un dato): le altre arrivano a blocchi scorrendo */
  QL.L=rows;QL.i=Math.min(rows.length,Math.max(14,keep));
  morphList(g,rows.slice(0,QL.i).map(r=>({k:r.k,h:qHtml(r)})));qSent();
}
function qMore(n){if(QL.i>=QL.L.length)return false;const g=$('#q-list'),s=$('#q-more'),e=Math.min(QL.L.length,QL.i+n),tpl=document.createElement('template');
  for(const r of QL.L.slice(QL.i,e)){const h=qHtml(r);tpl.innerHTML=h;const el=tpl.content.firstElementChild;if(!el)continue;el._h=h;g.insertBefore(el,s&&s.parentNode===g?s:null);}
  QL.i=e;qSent();return true;}
/* per tornare a un punto lontano (scorrimento ricordato): aggiunge blocchi finché la pagina è abbastanza lunga */
function qFill(y){let k=0;while(k++<40&&document.documentElement.scrollHeight<y+innerHeight*2&&qMore(14));}
function qSent(){const g=$('#q-list');let s=$('#q-more');if(QL.i>=QL.L.length){if(s)s.remove();if(QL.io)QL.io.disconnect();return;}
  if(!s){s=document.createElement('div');s.id='q-more';s.className='dy-more';s.setAttribute('aria-hidden','true');}g.append(s);
  if(!('IntersectionObserver' in window)){qMore(QL.L.length);return;}
  if(!QL.io)QL.io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))qMore(14);},{rootMargin:'1500px 0px'});QL.io.disconnect();QL.io.observe(s);}
$('#q-new').onclick=()=>qAdd(); /* «+»: Nota / Lista / Pagina nel quaderno aperto */
$('#q-head').addEventListener('click',e=>{if(e.target.closest('#q-cm'))catManager('dcats');});
$('#q-stats').open=lsGet('capri-q-stats')==='1';
$('#q-stats').addEventListener('toggle',()=>{const o=$('#q-stats').open;lsSet('capri-q-stats',o?'1':'');if(o)dyStats();});
$('#dy-tagf').addEventListener('click',e=>{if(e.target.closest('[data-untag]')){S.df.tag='';renderQuaderni();}});
$('#q-list').addEventListener('click',e=>{
  if(e.target.closest('[data-qplus]')){qAdd();return;}
  {const a=e.target.closest('[data-foadd]');if(a){fotoModal(null,S.nf.fald,a.dataset.foadd==='visita');return;}}
  if(e.target.closest('[data-nid]')){onNoteClick(e);return;}
  const t=e.target.closest('[data-tag]');if(t){e.stopPropagation();S.df.tag=t.dataset.tag;renderQuaderni();scrollTo(0,0);return;}
  if(e.target.closest('a'))return;
  const c=e.target.closest('[data-did]');if(!c)return;const x=S.diary.find(y=>y.id===c.dataset.did);if(x)diaryModal(x);
});
$('#q-list').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const d=e.target.dataset||{};
  if(d.nid){const n=S.notes.find(x=>x.id===d.nid);if(n)noteModal(n);}else if(d.did){const x=S.diary.find(y=>y.id===d.did);if(x)diaryModal(x);}});
/* esporta il Diary (quello che vedi, con i filtri) in un file Markdown */
function diaryExport(){const L=dFiltered().slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));if(!L.length){toast('Niente da esportare','err');return;}
  const txt=`# ${S.nf.fald&&S.nf.fald!=='~'?S.nf.fald:'Diary'}\n\nEsportato il ${fmtDate(Date.now())} · ${L.length} ${plural(L.length,'appunto','appunti')}\n\n`+L.map(x=>`## ${x.title||'Appunto'}\n\n_${fmtDate(x.date)}${x.cat?' · '+x.cat:''}${(x.tags||[]).length?' · '+x.tags.map(t=>'#'+t).join(' '):''}_\n\n${x.body||''}\n`).join('\n---\n\n');
  saveBlob(`diary-${isoDay()}.md`,new Blob([txt],{type:'text/markdown;charset=utf-8'}));toast('Diary esportato','ok');}
$('#dy-exp').onclick=()=>diaryExport();
function diaryModal(x,cat,pre){if(x&&x.foto)return fotoModal(x);if(!x&&!pre&&qFoto(cat))return fotoModal(null,cat);
  const isNew=!x;
  const d=x?clone(x):{...(pre||{}),id:uid(),title:(pre&&pre.title)||'',body:'',cat:cat&&cat!=='~'?cat:(c=>c&&cfg().dcats.some(y=>y.n===c)?c:'')(lsGet('capri-dy-cat')),tags:[],date:isoDay(),pin:false,created:Date.now()}; /* 16 dic: nuova pagina nel quaderno scelto, altrimenti con l'ultima macrocategoria usata */
  d.tags=d.tags||[];let orig=JSON.stringify(body(d)),deleted=false,base=baseOf(x),nuova=isNew;
  const cats=qBooks();if(d.cat&&!cats.some(c=>c.n===d.cat))cats.push({n:d.cat,c:'#9a9aa3'}); /* quaderni: macro categorie + quelle usate dalle pagine */
  const allTags=[...new Set(S.diary.flatMap(dTags))].sort();
  openModal(`<div class="mh"><h2>${isNew?'Nuovo appunto':'Appunto'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <div style="display:grid;gap:14px">
    <input id="dm-title" placeholder="Cosa hai imparato? Es. Come si fa il rebase su Git" value="${esc(d.title)}" maxlength="160" style="font-size:20px;font-weight:700" ${isNew?'autofocus':''} aria-label="Titolo">
    <div class="f"><span>Quaderno</span><div class="chips" id="dm-cat" data-id="${esc(d.id)}">${cats.map(c=>`<label style="--c:${cc(esc(c.c))}"><input type="radio" name="dcat" value="${esc(c.n)}" ${c.n===d.cat?'checked':''}><b>${esc(c.n)}</b></label>`).join('')}</div></div>
    <div class="form"><label class="f"><span>Data</span><input type="date" id="dm-date" value="${esc(d.date||isoDay())}"></label>
      <label class="f two"><span>Tag (separati da virgola)</span><input id="dm-tags" list="dm-tl" value="${esc(d.tags.join(', '))}" placeholder="es. git, excel, cliente-rossi"><datalist id="dm-tl">${allTags.map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label></div>
    <div class="seg" id="dm-mode" style="justify-self:start"><button data-v="w" type="button" class="on">Scrivi</button><button data-v="p" type="button">Anteprima</button></div>
    <textarea id="dm-body" rows="12" placeholder="Scrivi qui i dettagli. Puoi usare **grassetto**, \`codice\`, elenchi con - e blocchi di codice tra \`\`\`">${esc(d.body)}</textarea>
    <div class="rd-wrap"><aside class="rd-l" id="dm-side" aria-label="Informazioni sulla pagina"></aside><div id="dm-prev" class="md dy-prev" hidden></div><nav class="rd-toc" id="dm-toc" aria-label="Indice del capitolo"></nav></div>
    <label class="f row"><input type="checkbox" id="dm-pin" ${d.pin?'checked':''}><span>Fissa in alto</span></label>
    <div class="sec" id="dm-lk"></div>
  </div>
  <div class="mf">${isNew?'':'<button class="btn danger" id="dm-del" type="button">Elimina</button>'}<button class="btn ghost" id="dm-mv" type="button">Sposta in…</button><span class="sp"></span><button class="btn pri" data-close type="button">Fatto</button></div>`,{wide:true,close:()=>{if(!deleted)save();if(NM_SAVE===sv)NM_SAVE=null;}});
  const sv=()=>{if(!deleted&&$('#dm-body'))save();};NM_SAVE=sv;ED={coll:'diary',id:d.id,vivo:()=>!deleted&&NM_SAVE===sv&&!!$('#dm-body'),base:()=>base,sporca:()=>{read();return JSON.stringify(body(d))!==orig;},apri:y=>diaryModal(y)}; /* 22 dic: come le note, si salva anche uscendo dall'app o ricaricando: prima una pagina lunga andava persa */
  lkBack($('#dm-lk'),'diary',d.id,sv);
  $('#dm-mv').onclick=async()=>{const r=DLG.querySelector('[name=dcat]:checked');const v=await qPick('Sposta la pagina in…',r?r.value:'',{sparsi:false});if(!v||!$('#dm-cat'))return;qSetCat(v);toast(`Pagina in «${v}»`,'ok');};
  const read=()=>{d.title=$('#dm-title').value.trim();d.body=$('#dm-body').value;d.cat=(DLG.querySelector('[name=dcat]:checked')||{}).value||'';d.date=$('#dm-date').value||isoDay();
    d.tags=[...new Set($('#dm-tags').value.split(',').map(t=>t.trim().replace(/^#/,'').toLowerCase()).filter(Boolean))];d.pin=$('#dm-pin').checked;};
  $('#dm-title').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#dm-body').focus();}}); /* 16 dic: Invio nel titolo porta al testo */
  $('#dm-mode').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('#dm-mode button').forEach(x=>x.classList.toggle('on',x===b));const p=b.dataset.v==='p';
    if(p){$('#dm-prev').innerHTML=md($('#dm-body').value)||'<p class="mini">Niente da mostrare.</p>';dmMargins();}$('#dm-body').hidden=p;$('#dm-prev').hidden=!p;DLG.classList.toggle('dm-pv',p);});
  /* lettura (18 dic): colonna di ~70 caratteri; su PC a sinistra data, quaderno e tag, a destra l'indice dei titoli (cliccabile) */
  function dmMargins(){read();const pv=$('#dm-prev'),hs=[...pv.querySelectorAll('h2,h3,h4,h5')],w=String(d.body||'').trim().split(/\s+/).filter(Boolean).length,qc=cats.find(c=>c.n===d.cat);
    $('#dm-side').innerHTML=`<p class="rd-k">Data</p><p class="rd-v">${esc(fmtDate(d.date))}</p>${d.cat?`<p class="rd-k">Quaderno</p><p class="rd-v rd-q" style="--c:${cc(esc(qc?qc.c:'#9a9aa3'))}">${esc(d.cat)}</p>`:''}`
      +(d.tags.length?`<p class="rd-k">Tag</p><p class="rd-v rd-tags">${d.tags.map(t=>`<span>#${esc(t)}</span>`).join(' ')}</p>`:'')+`<p class="rd-k">Lettura</p><p class="rd-v">${w} ${plural(w,'parola','parole')} · ${Math.max(1,Math.round(w/200))} min</p>`;
    $('#dm-toc').innerHTML=hs.length>1?`<p class="rd-k">In questa pagina</p>${hs.map((h,i)=>`<button type="button" class="rd-t rd-${h.tagName.toLowerCase()}" data-h="${i}">${esc(h.textContent)}</button>`).join('')}`:'';
    $('#dm-toc').onclick=e=>{const b=e.target.closest('[data-h]');if(b&&hs[+b.dataset.h])hs[+b.dataset.h].scrollIntoView({behavior:'smooth',block:'start'});};}
  $('#dm-mode').addEventListener('click',()=>DLG.classList.toggle('dm-read',!!((d.cat===DEV_CAT||d.cat===MAN_CAT)&&$('#dm-body').hidden)));
  if(!isNew&&(d.cat===DEV_CAT||d.cat===MAN_CAT))DLG.querySelector('#dm-mode [data-v=p]').click(); // le spiegazioni dello sviluppo si aprono già da leggere: solo titolo e testo
  function save(){read();const b=body(d);if(isNew&&!b.title&&!b.body.trim())return;const js=JSON.stringify(b);if(js===orig)return;orig=js;b.upd=Date.now();if(isNew)lsSet('capri-dy-cat',b.cat||'');altrove('diary',d.id,base,b);base=baseOf(b);const primo=nuova;nuova=false;put('diary/'+d.id,b).then(ok=>{if(ok&&primo)toast('Appunto salvato','ok');});}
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
const MU={sort:(()=>{try{return localStorage.getItem('capri-mu-sort')||'artista'}catch(e){return 'artista'}})(),per:(()=>{try{return localStorage.getItem('capri-mu-per')||'tutto'}catch(e){return 'tutto'}})(),tab:'brani',q:'',sel:null,lib:[],by:{},libAt:0,libHost:'',limit:200,queue:[],orig:[],qi:-1,shuffle:false,repeat:'off',from:'',errs:0,arAsk:new Set(),sigs:new Map(),lists:{},reach:null,err:'',seeking:false,stKey:''};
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
  MU.lib=(MU.raw||[]).filter(t=>!gone[t.i]&&!(fx[t.i]&&fx[t.i].hide)).map(t=>{const f=fx[t.i];let x=f&&f.t?{...t,t:f.t,a:f.a||t.a,aa:'',al:f.al||t.al,y:f.y||t.y,fixed:f.src}:t;if(f&&f.sg)x={...x,sg:1,fixed:x.fixed||f.src};return muTidy(x);});MU.libAt=j.at||0;MU.by={};const ac={};
  const ak=t=>(t.al||'')+'\u0001'+(t.aa||t.a||'').toLowerCase();
  for(const t of MU.lib){MU.by[t.i]=t;if(t.pic&&t.al&&!ac[ak(t)])ac[ak(t)]=t.i;}
  for(const t of MU.lib)t.cv=t.pic?t.i:(t.al&&ac[ak(t)])||'';dlPlSync();}
/* libHost prima di muSetLib: all'avvio muSetLib si ferma in dlPlSync (DL non esiste ancora) e la riga dopo non veniva mai eseguita */
try{const c=JSON.parse(localStorage.getItem('capri-mlib')||'null');if(c&&c.tracks){MU.libHost=c.host||'';muSetLib(c);}}catch(e){}
async function muLoadLib(force){
  const h=muHost();if(!h||!h.url||Date.now()-(+h.at||0)>150000){if(S.view==='musica')renderMusic();return;}
  if(!force&&MU.libHost===h.url&&MU.libAt&&h.info&&h.info.lib===MU.libAt&&MU.reach)return;
  if(MU.loading)return;MU.loading=true;
  /* 16 dic: chiedo la libreria dicendo quale versione ho già (If-None-Match). Se è la stessa il tablet risponde 304:
     niente download, niente JSON da leggere, niente copia in localStorage e niente elenco ridisegnato a ogni apertura */
  const have=MU.libHost===h.url&&MU.libAt&&MU.lib.length?MU.libAt:0,wasOn=muOnline();let same=false;
  try{const r=await fetch(muUrl('library'),{cache:'no-store',headers:have?{'If-None-Match':`"lib-${have}"`}:{}});
    if(r.status===304)same=true;
    else{if(!r.ok)throw new Error(r.status===403?'la chiave non coincide: riscarica il programma sul PC':r.status===502?'la musica si sta avviando, riprovo…':'il dispositivo ha risposto '+r.status);
      const j=await r.json();same=!!have&&j.at===have&&MU.libHost===h.url;
      if(!same){muSetLib(j);MU.libHost=h.url;try{localStorage.setItem('capri-mlib',JSON.stringify({...j,host:h.url}));}catch(e){}}}
    MU.reach=true;MU.err='';}
  catch(e){MU.reach=false;MU.err=/fetch|network|load/i.test(errMsg(e))?'il dispositivo non risponde':errMsg(e);clearTimeout(MU.retryT);MU.retryT=setTimeout(()=>muLoadLib(true),8000);}
  MU.loading=false;if(S.view==='musica'){if(same&&muOnline()===wasOn)muStatus();else renderMusic();}mUI();
}
SUBS.music=()=>{const h=muHost(),fxv=Object.values((((CACHE.music&&CACHE.music.get('meta'))||{}).ids)||{}),fxk=fxv.length+':'+fxv.reduce((m,x)=>Math.max(m,+(x&&x.at)||0),0),lk=[...muLikes()].join(),st=[muOnline(),h&&h.url,h&&h.info&&h.info.lib,muKey(),'',Object.keys(muDeleted()).join(),fxk,(((CACHE.music&&CACHE.music.get('generi'))||{}).at||0),(((CACHE.music&&CACHE.music.get('artisti'))||{}).at||0),(((CACHE.music&&CACHE.music.get('pulizia'))||{}).at||0)].join('|');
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
/* 17 dic: un solo osservatore per tutte le copertine; la ricerca fra quelle già viste (CVOK) si fa quando la riga diventa visibile, non per tutte le righe aggiunte */
const muIO='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const el=e.target;muIO.unobserve(el);if(el.dataset.cvd)continue;
  const u=CVOK.size&&CVOK.get(el.dataset.cv+'|'+cvW(el));if(u){el.dataset.cvd=1;cvPut(el,u);}else muFillCover(el);}},{rootMargin:'300px'}):null;
/* copertine: miniature dal tablet (160 px nelle liste, 480 px nelle copertine grandi), al massimo 4 alla volta e solo 1 mentre parte un brano,
   così l'audio ha sempre la precedenza sul collegamento */
const muCvUrl=(id,w)=>{const u=muUrl('c',id);return u?u+'&w='+w:'';};
const CVQ={q:[],n:0};
/* copertine già viste (giro 10): quando un elenco si ridisegna (un «mi piace», un aggiornamento dal tablet) quelle già caricate
   tornano SUBITO, prese dalla memoria del browser, invece di ripassare dalla coda: niente più lampeggio icona → copertina */
const CVOK=new Map();
// grandezza della miniatura decisa dal posto in cui sta (schede, testata, lettore = grande), senza misurare: misurare obbligava il browser a ricalcolare tutta la pagina
const cvW=el=>el.closest('.mu-card,.mu-head,.mpf-cv,.mu-grid')||(devicePixelRatio||1)>4?480:160;
function cvPut(el,u){const im=new Image();im.decoding='async';im.alt='';im.src=u;el.textContent='';el.append(im);}
/* brano senza copertina nel lettore grande: una vignetta con didascalia, luna e periferia al posto della nota grigia */
const cvPanel=t=>`<span class="cv-pan"><span class="cv-cap"><b>${esc(t.t||'')}</b><i>${esc(t.a||'')}</i></span><svg class="cv-moon" aria-hidden="true"><use href="#i-logo"/></svg></span>`;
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
  /* le prime 24 subito (niente lampeggio icona → copertina in cima), le altre quando si vedono (muIO) */
  const hit=CVOK.size?els.slice(0,24).map(el=>CVOK.get(el.dataset.cv+'|'+cvW(el))):[];
  els.forEach((el,i)=>{const u=hit[i];if(u){el.dataset.cvd=1;cvPut(el,u);}else if(muIO)muIO.observe(el);else muFillCover(el);});}
const cvId=list=>{const t=list.find(x=>x.cv);return t?t.cv:'';};
const mcv=(id,cls='')=>`<span class="mcv ${cls}"${id?` data-cv="${id}"`:''}>${ico('music')}</span>`;

/* ---------- raggruppamenti ---------- */
/* 18 dic: album come quelli veri. Stesso album anche con «(Deluxe)», «- Single», maiuscole diverse o un ospite «feat.» nell'artista;
   l'artista dell'album è quello principale. Se MusicBrainz conosce l'album (music/artisti, scheda dell'artista) uso titolo, anno e tipo veri.
   Un brano da solo che è un singolo (album = titolo, «- Single», o singolo per MusicBrainz) va in «Singoli» dell'artista, non in un album finto. */
const alNorm=s=>norm(s).replace(/\s*[-–]\s*(single|ep)\s*$/,'').replace(/[(\[][^)\]]*\b(deluxe|edition|edizione|remaster(ed)?|expanded|anniversary|bonus|explicit|clean|single|ep|feat|ft)\b[^)\]]*[)\]]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const MUALN=new WeakMap();
const muAlN=t=>{let x=MUALN.get(t);if(x===undefined){x=t.al?alNorm(t.al):'';MUALN.set(t,x);}return x;};
const arDoc=()=>((CACHE.music&&CACHE.music.get('artisti'))||{}).art||{};
const RGTIPO={Album:'Album',EP:'EP',Single:'Singolo',Broadcast:'Trasmissione',Other:'Altro'};
function muAlbums(list,opt){const m=new Map(),sg=new Map(),AD=arDoc();
  const toSg=(ak,a,trs)=>{if(!sg.has(ak))sg.set(ak,{k:'\u0002'+ak,al:'Singoli',a,tr:[],single:true,tipo:'Singoli'});sg.get(ak).tr.push(...trs);};
  for(const t of list){const a=artMain(t.aa||t.a),ak=a.toLowerCase(),an=t.sg?'':muAlN(t);
    if(!an){toSg(ak,a,[t]);continue;}
    const k=an+'\u0001'+ak;if(!m.has(k))m.set(k,{k,an,ak,a,tr:[],nm:new Map()});const g=m.get(k);g.tr.push(t);
    const raw=String(t.al).replace(/\s*[-–]\s*(single|ep)\s*$/i,'').trim();g.nm.set(raw,(g.nm.get(raw)||0)+1);}
  const out=[];
  for(const g of m.values()){const rg=((AD[g.ak]||{}).rg||[]).find(x=>alNorm(x.t)===g.an);
    g.al=rg?rg.t:[...g.nm].sort((p,q)=>q[1]-p[1]||p[0].length-q[0].length)[0][0];delete g.nm;
    if(rg){const sec=rg.sec||[];g.y=rg.y||'';g.tipo=sec.includes('Live')?'Live':sec.includes('Compilation')?'Raccolta':RGTIPO[rg.tipo]||'';g.mb=rg.id;}
    const t0=g.tr[0];
    if(g.tr.length===1&&(rg?rg.tipo==='Single':(g.an===alNorm(t0.t)||/[-–]\s*single\s*$/i.test(t0.al))))toSg(g.ak,g.a,g.tr);else out.push(g);}
  for(const a of out){a.tr.sort((x,y)=>(x.dn||0)-(y.dn||0)||(x.n||0)-(y.n||0)||x.t.localeCompare(y.t));a.y=a.y||(a.tr.find(t=>t.y)||{}).y||'';a.cv=cvId(a.tr);}
  out.sort((x,y)=>x.a.localeCompare(y.a,'it')||x.al.localeCompare(y.al,'it'));
  if(!(opt&&opt.singles))return out;
  for(const a of sg.values()){a.tr.sort((x,y)=>x.t.localeCompare(y.t,'it'));a.y='';a.cv=cvId(a.tr);}
  return out.concat([...sg.values()]);}
/* scheda MusicBrainz dell'artista: chiesta al tablet una volta per sessione, solo se manca (il tablet la tiene 90 giorni) */
function muArAsk(a){if(!LOCAL)return;const k=artMain(a).toLowerCase();if(/^artista sconosciuto$/.test(k)||arDoc()[k]||MU.arAsk.has(k))return;MU.arAsk.add(k);dlApi('POST','api/artisti',{a}).catch(()=>{});}
const muRegion=c=>{try{return new Intl.DisplayNames(['it'],{type:'region'}).of(c)||c;}catch(e){return c;}};
/* ---------- 18 dic: pulizia della libreria ----------
   Trova doppioni (stesso titolo+artista, durata entro 4 s), nomi scritti male, album di un solo brano che forse è un singolo, brani senza copertina.
   Ogni proposta si applica o si ignora una per una; le correzioni vanno in music/meta (per id brano), le proposte ignorate in music/pulizia.
   Nascondere un doppione NON lo cancella: resta sul tablet e si ripristina da qui. */
const muClNo=()=>((CACHE.music&&CACHE.music.get('pulizia'))||{}).no||{};
const tCase=x=>x.toLowerCase().replace(/(^|[\s(\[\-"'/])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());
function muCleanFind(){const no=muClNo(),out={dup:[],nm:[],sg:[],cv:[]};
  for(const g of muDups()){const tr=g.map(i=>MU.by[i]).filter(Boolean),k=tr[0];for(const t of tr.slice(1))if((!t.d||!k.d||Math.abs(t.d-k.d)<=4)&&!no['d:'+t.i])out.dup.push({t,keep:k});}
  for(const t of MU.lib){if(no['n:'+t.i])continue;let nt=String(t.t).replace(/\s{2,}/g,' ').trim(),na=String(t.a||'').replace(/\s{2,}/g,' ').trim();const why=[];
    if(nt!==t.t||na!==t.a)why.push('spazi doppi');
    const unk=!na||/artista sconosciuto/i.test(na),mm=nt.match(/^(.+?)\s+[-–]\s+(.+)$/);
    if(mm&&(unk||norm(mm[1])===norm(na)||norm(mm[2])===norm(na))){if(!unk&&norm(mm[2])===norm(na))nt=mm[1].trim();else{if(unk){na=mm[1].trim();if(na===na.toUpperCase()&&/\p{Lu}{3}/u.test(na))na=tCase(na);}nt=mm[2].trim();}why.push('«Artista - Titolo» nel titolo');}
    if(/\p{Lu}{4}/u.test(nt)&&nt===nt.toUpperCase()&&nt.length>4){nt=tCase(nt);why.push('titolo tutto maiuscolo');}
    if(na.length>=8&&/\s/.test(na)&&/\p{Lu}{4}/u.test(na)&&na===na.toUpperCase()){na=tCase(na);why.push('artista tutto maiuscolo');}
    if(why.length&&(nt!==t.t||na!==t.a))out.nm.push({t,to:{t:nt,a:na},why});}
  for(const a of muAlbums(MU.lib))if(a.tr.length===1&&a.tipo!=='Album'&&a.tipo!=='Raccolta'&&a.tipo!=='Live'&&!no['s:'+a.tr[0].i])out.sg.push({t:a.tr[0],al:a.al});
  out.cv=MU.lib.filter(t=>!t.cv);return out;}
async function muMetaSet(id,patch,drop){const ids={...(((CACHE.music&&CACHE.music.get('meta'))||{}).ids||{})},old=ids[id]||{},raw=(MU.raw||[]).find(x=>x.i===id)||{};
  const x={...old,...patch,at:Date.now()};for(const k of drop||[])delete x[k];
  if(x.t&&!old.t){x.al=x.al||raw.al||'';x.y=x.y||raw.y||'';}
  if(!x.t&&!x.hide&&!x.sg)delete ids[id];else ids[id]={...x,src:old.src||(x.t?'pulizia':'capri')};
  await put('music/meta',{ids});}
async function muClIgnore(key){const d=(CACHE.music&&CACHE.music.get('pulizia'))||{};await put('music/pulizia',{no:{...(d.no||{}),[key]:Date.now()},at:Date.now()});}
function muCleanHtml(A){const f=muCleanFind(),fx=((CACHE.music&&CACHE.music.get('meta'))||{}).ids||{},hid=Object.keys(fx).filter(i=>fx[i]&&fx[i].hide);
  const raw=new Map((MU.raw||[]).map(t=>[t.i,t]));
  const it=(title,sub,ok,okL,ign)=>`<div class="cl-it"><div class="cl-tx"><b>${title}</b><small>${sub}</small></div><div class="cl-bt">${ok?`<button class="btn sm pri" type="button" data-ma="${A(async()=>{try{await ok();toast('Fatto','ok');}catch(e){toast(errMsg(e),'err');}})}">${okL}</button>`:''}${ign?`<button class="btn sm ghost" type="button" data-ma="${A(()=>muClIgnore(ign))}">Ignora</button>`:''}</div></div>`;
  const sec=(t,n,body,note='')=>`<section class="cl-sec"><h3 class="mu-sh">${t} <small>${n?n:'tutto a posto'}</small></h3>${note}${body}</section>`;
  const cap=(list,fn,n=60)=>list.slice(0,n).map(fn).join('')+(list.length>n?`<p class="mini">… e altri ${list.length-n}${n<60?'':': sistema questi e compariranno'}.</p>`:'');
  const d=t=>t.d?' · '+fmtDur(t.d):'';
  return sec('Doppioni',f.dup.length,cap(f.dup,x=>it(esc(x.t.t)+' — '+esc(x.t.a),`Uguale a un altro brano (${esc(x.keep.al||'senza album')}${d(x.keep)}); questa copia: ${esc(x.t.al||'senza album')}${d(x.t)}`,()=>muMetaSet(x.t.i,{hide:1}),'Nascondi la copia','d:'+x.t.i)),'<p class="mini">Nascondere non cancella il file: lo togli solo dagli elenchi di Capri.</p>')+
    sec('Nomi da sistemare',f.nm.length,cap(f.nm,x=>it(esc(x.t.t)+' — '+esc(x.t.a),`${esc(x.why.join(', '))} → <b>${esc(x.to.t)}</b> — ${esc(x.to.a)}`,()=>muMetaSet(x.t.i,{t:x.to.t,a:x.to.a}),'Correggi','n:'+x.t.i)))+
    sec('Forse sono singoli',f.sg.length,cap(f.sg,x=>it(esc(x.t.t)+' — '+esc(x.t.a),`Unico brano dell'album «${esc(x.al)}»: lo sposto in «Singoli» dell'artista`,()=>muMetaSet(x.t.i,{sg:1}),'Sposta in Singoli','s:'+x.t.i)))+
    sec('Senza copertina',f.cv.length,cap(f.cv,x=>it(esc(x.t)+' — '+esc(x.a),esc(x.al||'senza album'),null,'',''),8)+(f.cv.length&&LOCAL?`<p><button class="btn" type="button" data-ma="${A(async()=>{try{await dlApi('POST','api/covers',{});toast('Cerco le copertine mancanti sul tablet','ok');}catch(e){toast(errMsg(e),'err');}})}">${ico('search')}Cerca le copertine mancanti</button></p>`:''))+
    (hid.length?sec('Nascosti',hid.length,hid.map(i=>{const t=raw.get(i)||{};return it(esc(t.t||'Brano')+' — '+esc(t.a||''),esc(t.al||'senza album')+d(t),()=>muMetaSet(i,{},['hide']),'Ripristina','');}).join('')):'')+
    (Object.keys(muClNo()).length?`<p><button class="btn ghost sm" type="button" data-ma="${A(()=>put('music/pulizia',{no:{},at:Date.now()}))}">Mostra di nuovo le proposte ignorate (${Object.keys(muClNo()).length})</button></p>`:'')+
    (LOCAL?`<p class="mini">Album veri: Capri chiede a MusicBrainz la scheda di ogni artista (una richiesta al secondo, tenuta 90 giorni). <button class="btn ghost sm" type="button" data-ma="${A(async()=>{try{const j=await dlApi('POST','api/artisti',{tutti:true});toast(j.n?`Cerco ${j.n} ${plural(j.n,'artista','artisti')} su MusicBrainz`:'Schede già aggiornate','ok');}catch(e){toast(errMsg(e),'err');}})}">Aggiorna tutte le schede</button></p>`:'');}
/* album (o «Singoli») in cui sta un brano */
const muAlbumOf=t=>{const ak=artMain(t.aa||t.a).toLowerCase();return muAlbums(MU.lib.filter(x=>artMain(x.aa||x.a).toLowerCase()===ak),{singles:true}).find(g=>g.tr.some(x=>x.i===t.i));};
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
/* con una ricerca e l'ordine predefinito: prima i titoli che iniziano con le parole cercate, poi titoli che le contengono, poi artista, poi album */
/* 16 dic: testo «normalizzato» (minuscole, senza accenti) di ogni brano preparato una volta sola e tenuto finché il brano non cambia:
   prima a ogni lettera digitata si rifaceva normalize() su titolo, artista e album di tutta la libreria */
const MUHAY=new WeakMap();
const muHay=t=>{let h=MUHAY.get(t);if(!h){h={all:norm(t.t+' '+t.a+' '+t.al+' '+(t.aa||'')),ti:norm(t.t),ar:norm(t.a+' '+(t.aa||''))};MUHAY.set(t,h);}return h;};
function muRank(list){const q=norm(MU.q).trim();if(!q)return list;const sc=t=>{const h=muHay(t),ti=h.ti,ar=h.ar;return ti===q?0:ti.startsWith(q)?1:ti.includes(q)?2:ar.startsWith(q)?3:ar.includes(q)?4:5;};
  return list.map((t,i)=>[sc(t),i,t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);}
function muFilter(list){list=muPer(list);const q=norm(MU.q).trim();if(!q)return list;const w=q.split(/\s+/);return list.filter(t=>{const h=muHay(t).all;return w.every(x=>h.includes(x));});}

/* ---------- vista ---------- */
function muStatus(){
  const h=muHost(),on=muOnline(),n=MU.lib.length,key=muKey();
  const sum=$('#mu-sum'),acts=$('#mu-acts');if(!sum)return;
  if(!key||!h){sum.innerHTML='Ascolta qui, anche dal telefono, le canzoni che hai sul PC.';
    acts.innerHTML=`<button class="btn pri" data-ma="${MACT.push(muSetupModal)-1}">${ico('plus')}Collega un dispositivo</button>`;return;}
  if(on){sum.innerHTML=`<span class="mu-st on"><i></i>${esc((h.info&&h.info.name)||'Dispositivo')} acceso</span> · ${n.toLocaleString('it-IT')} ${plural(n,'brano','brani')}${MU.loading?' · aggiorno…':''}${OFF.msg?' · '+esc(OFF.msg):''}`;}
  else sum.innerHTML=`<span class="mu-st"><i></i>Nessun dispositivo acceso</span>${OFF.ids().size?` · ${OFF.ids().size} ${plural(OFF.ids().size,'brano','brani')} sul telefono`:''}${h.at?` · ultimo segnale da ${esc((h.info&&h.info.name)||'dispositivo')} ${esc(ago(+h.at))}`:''}${MU.err&&h.url?' · '+esc(MU.err):''}${n?` · vedi la libreria, ma per ascoltare serve il tablet (o il PC) acceso con Capri Musica`:''}`;
  acts.innerHTML=`<div class="mu-acts">${on&&n?`<button class="btn pri" data-ma="${MACT.push(()=>mPlayList(muFilter(MU.lib).map(t=>t.i),0,'Tutti i brani'))-1}"><svg><use href="#i-mplay"/></svg>Riproduci</button><button class="btn ic-m" aria-label="Casuale" data-ma="${MACT.push(()=>{MU.shuffle=true;const ids=muFilter(MU.lib).map(t=>t.i);mPlayList(ids,Math.floor(Math.random()*ids.length),'Tutti i brani');})-1}"><svg><use href="#i-shuffle"/></svg><span class="bl">Casuale</span></button>`:`<button class="btn" data-ma="${MACT.push(()=>{MU.reach=null;muLoadLib(true);})-1}">${ico('refresh')}Riprova</button>`}
    ${n?`<button class="btn ic-m${MSEL.on?' pri':''}" data-ma="${MACT.push(()=>mselToggleMode(!MSEL.on))-1}" aria-label="${MSEL.on?'Fine':'Seleziona'}">${ico('check')}<span class="bl">${MSEL.on?'Fine':'Seleziona'}</span></button>`:''}
    ${LOCAL&&n?`<button class="btn${PT.on?' pri':' ic-m'}" data-ma="${MACT.push(partyModal)-1}" aria-label="Festa">🎉<span class="bl"> ${PT.on?'Festa · '+esc(PT.code):'Festa'}</span></button>`:''}
    <button class="btn ghost" data-ma="${MACT.push(muSetupModal)-1}" aria-label="Impostazioni del collegamento">${ico('menu')}</button></div>`;
}
/* ---------- Scarica musica (solo Capri sul tablet): il tablet cerca su YouTube e scarica con yt-dlp ---------- */
const DL={jobs:[],ok:true,dir:'',res:[],draft:'',busy:false,pl:(()=>{try{return localStorage.getItem('capri-dl-pl')||'';}catch(e){return '';}})()};
/* scaricate «in una playlist»: quando il brano compare nella libreria lo aggiungo una volta sola (jid ricordati in capri-dl-pld) */
let DLPLB=0;
function dlPlSync(){const js=(DL.jobs||[]).filter(j=>j.pl&&j.st==='fatto');if(!js.length||DLPLB)return;let done;try{done=new Set(JSON.parse(localStorage.getItem('capri-dl-pld')||'[]'));}catch(e){done=new Set();}
  const add={};for(const j of js){if(done.has(j.jid))continue;const pl=(CACHE.playlists||new Map()).get(j.pl);if(!pl){done.add(j.jid);continue;}const tr=dlTrack(j);if(!tr)continue;(add[j.pl]=add[j.pl]||[]).push(tr.i);done.add(j.jid);}
  const ks=Object.keys(add);try{localStorage.setItem('capri-dl-pld',JSON.stringify([...done].slice(-400)));}catch(e){}if(!ks.length)return;
  DLPLB=1;(async()=>{for(const k of ks){const pl=CACHE.playlists.get(k);if(!pl)continue;const ids=(pl.ids||[]).filter(x=>!add[k].includes(x)).concat(add[k]);try{await put('playlists/'+k,{...pl,ids,upd:Date.now()});toast(`${add[k].length===1?'Aggiunta':'Aggiunte '+add[k].length} a “${pl.name}”`,'ok');}catch(e){}}DLPLB=0;})();}
function dlPlSel(nw){const ps=muPls();if(nw&&!ps.some(p=>p.id===nw.id))ps.push(nw);const v=DL.pl&&ps.some(p=>p.id===DL.pl)?DL.pl:'';return `<label class="dl-pl"><span>${ico('heart')}Poi mettile in</span><select id="dl-pl" aria-label="Metti le canzoni scaricate in una playlist"><option value="">nessuna playlist</option>${ps.map(p=>`<option value="${esc(p.id)}"${v===p.id?' selected':''}>${esc(p.name)}</option>`).join('')}<option value="+">+ nuova playlist…</option></select></label>`;}
async function dlPlPick(sel){let v=sel.value,nw=null;if(v==='+'){const n=await uiPrompt('Nome della nuova playlist','');if(n&&n.trim()){v=uid();nw={id:v,name:n.trim()};await put('playlists/'+v,{name:nw.name,ids:[],created:Date.now(),upd:Date.now()});}else v=DL.pl||'';}
  DL.pl=v;try{localStorage.setItem('capri-dl-pl',v);}catch(e){}const w=$('.dl-pl');if(w){w.outerHTML=dlPlSel(nw);const s2=$('#dl-pl');if(s2)s2.onchange=()=>dlPlPick(s2);}}
const dlApi=async(m,u,b)=>{const r=await fetch(u,{method:m,headers:{'X-Capri':'1',...(b?{'Content-Type':'application/json'}:{})},body:b?JSON.stringify(b):undefined,cache:'no-store'});let j=null;try{j=await r.json();}catch(e){}if(!r.ok)throw new Error((j&&j.message)||('errore '+r.status));return j;};
const dlDur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
/* da Brani o dalla pagina di un artista: apre Scarica con la ricerca già fatta */
function dlFind(q){if(!LOCAL||!q)return;MU.tab='scarica';MU.sel=null;DL.draft=q;DL.res=[];renderMusic();scrollTo(0,0);setTimeout(()=>{const b=$('#dl-find');if(b)b.click();},60);}
function dlRender(body){
  body.innerHTML=`<div class="dl">
    <div class="dl-box dl-in"><div class="dl-ttl"><span class="kicker">Da YouTube al tablet</span><h3>Scarica musica</h3></div>
      <p class="mini">Una canzone per riga, meglio «Artista - Titolo». Il tablet trova l'audio ufficiale e lo aggiunge alla tua musica, anche a pagina chiusa.</p>
      <textarea id="dl-in" class="dl-note" placeholder="Coldplay - Yellow&#10;Daft Punk - One More Time&#10;Lucio Battisti - Emozioni" aria-label="Canzoni da scaricare" spellcheck="false">${esc(DL.draft)}</textarea>
      <div class="dl-dup" id="dl-dup" hidden></div>
      ${dlPlSel()}
      <div class="dl-row"><button class="btn pri" id="dl-go" type="button">${ico('down')}<span id="dl-gol">Scarica</span></button><button class="btn" id="dl-find" type="button">${ico('search')}<span class="bl">Cerca e scegli</span></button><button class="btn ghost ic-m" id="dl-paste" type="button" aria-label="Incolla">${ico('clip')}<span class="bl">Incolla</span></button><span class="mini" id="dl-msg"></span></div></div>
    <div id="dl-res" class="dl-res"></div>
    <div id="dl-jobs"></div>
    <details class="dl-tools"${DL.toolsOpen?' open':''}><summary><span>${ico('gear')}Sistema la libreria</span><small>copertine · nomi · generi · riconosci</small></summary>
      <div class="dl-tg"><div class="dl-box" id="dl-cv"></div><div class="dl-box" id="dl-nm"></div><div class="dl-box" id="dl-gn"></div><div class="dl-box" id="dl-id"></div></div>
    </details>
  </div>`;
  const inp=$('#dl-in');
  const cnt=()=>{const n=inp.value.split('\n').map(x=>x.trim()).filter(Boolean).length,l=$('#dl-gol');if(l)l.textContent=n>1?`Scarica ${n} canzoni`:n?'Scarica la canzone':'Scarica';};
  let dT=0;const dup=()=>{const el=$('#dl-dup');if(!el)return;const d=dlDups(inp.value);el.hidden=!d.length;if(!d.length)return;
    el.innerHTML=`<span>${d.length===1?'Questa ce l\'hai già':'Queste ce le hai già'}: ${d.slice(0,4).map(x=>`<b>${esc(x.t.t)}</b> <i>· ${esc(x.t.a)}</i>`).join(', ')}${d.length>4?` e altre ${d.length-4}`:''}.</span><button class="btn ghost sm" id="dl-dupx" type="button">Togli dalla lista</button>`;
    $('#dl-dupx').onclick=()=>{const rm=new Set(d.map(x=>x.n));inp.value=inp.value.split('\n').filter((_,i)=>!rm.has(i)).join('\n').replace(/\n{2,}/g,'\n').trim();DL.draft=inp.value;cnt();dup();};};
  {const ps=$('#dl-pl');if(ps)ps.onchange=()=>dlPlPick(ps);}
  inp.oninput=()=>{DL.draft=inp.value;cnt();clearTimeout(dT);dT=setTimeout(dup,250);};cnt();dup();
  $('.dl-tools').ontoggle=e=>{DL.toolsOpen=e.target.open;};
  const msg=t=>{const m=$('#dl-msg');if(m)m.textContent=t||'';};
  $('#dl-paste').onclick=async()=>{try{const t=await navigator.clipboard.readText();if(t){inp.value=(inp.value.trim()?inp.value.trim()+'\n':'')+t.trim();DL.draft=inp.value;cnt();}}catch(e){inp.focus();toast('Tieni premuto nel riquadro e scegli «Incolla»');}};
  $('#dl-go').onclick=async()=>{const t=inp.value.trim();if(!t){inp.focus();return;}const b=$('#dl-go');b.disabled=true;
    try{await dlApi('POST','api/yt/download',{testo:t,pl:DL.pl||''});DL.draft='';inp.value='';cnt();DL.res=[];dlResults();msg('');toast('Aggiunte alla coda','ok');}catch(e){msg(errMsg(e));}b.disabled=false;dlLoad();};
  $('#dl-find').onclick=async()=>{const q=inp.value.trim().split(/\n/)[0].trim();if(!q){inp.focus();return;}const b=$('#dl-find');b.disabled=true;msg('Cerco «'+q+'»…');
    try{DL.res=await dlApi('GET','api/yt/search?q='+encodeURIComponent(q));msg(DL.res.length?'':'Nessun risultato');}catch(e){DL.res=[];msg(errMsg(e));}b.disabled=false;dlResults();};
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
  const off=r=>/ - Topic$/i.test(r.ch||'')||/official audio|audio ufficiale|\(audio\)/i.test(r.title||'');
  /* già nella libreria? tutte le parole di titolo e artista di un tuo brano compaiono nel titolo (o nel canale) del video */
  const have=r=>!!dlHave((r.title||'')+' '+(r.ch||'').replace(/ - Topic$/i,''));
  el.innerHTML=DL.res.length?`<div class="dl-h"><b>Risultati</b><button class="btn ghost sm" id="dl-rx" type="button">Chiudi</button></div><div class="dl-rg">`+DL.res.map((r,i)=>`<div class="dlr"><div class="dlr-th"><img src="api/yt/thumb/${esc(r.id)}" alt="" loading="lazy">${r.dur?`<em>${dlDur(r.dur)}</em>`:''}${off(r)?'<i>audio ufficiale</i>':''}</div><div class="dlr-tx"><b>${esc(r.title)}</b><small>${esc(r.ch)}</small>${have(r)?'<span class="dlr-have">ce l\'hai già</span>':''}</div><button class="btn sm" data-dlr="${i}" type="button">${ico('down')}Scarica</button></div>`).join('')+'</div>':'';
  const x=$('#dl-rx');if(x)x.onclick=()=>{DL.res=[];dlResults();};
  el.querySelectorAll('[data-dlr]').forEach(b=>b.onclick=async()=>{const r=DL.res[+b.dataset.dlr];b.disabled=true;try{await dlApi('POST','api/yt/download',{id:r.id,title:r.title,ch:r.ch,pl:DL.pl||''});b.innerHTML=ico('check')+'In coda';}catch(e){toast(errMsg(e),'err');b.disabled=false;}});
}
const DLST={coda:'In coda',cerco:'Cerco…',scarico:'Scarico',converto:'Preparo l\'mp3…',fatto:'Pronta',errore:'Non riuscita'};
/* la canzone appena scaricata nella libreria: file nuovo (data del file vicina alla fine del download) con il titolo più simile */
function dlTrack(j){if(!j.end||!MU.lib||!MU.lib.length)return null;const w=x=>new Set(String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\(.*?\)|\[.*?\]/g,' ').split(/[^a-z0-9]+/).filter(v=>v.length>1));
  const jw=w((j.title||'')+' '+(j.ch||'').replace(/ - Topic$/i,''));let best=null,bs=0;
  for(const t of MU.lib){if(!t.m||Math.abs(t.m*1000-j.end)>10*60e3)continue;const tw=w(t.t+' '+t.a);let k=0;tw.forEach(v=>{if(jw.has(v))k++;});const sc=k/Math.max(1,tw.size);if(sc>bs){bs=sc;best=t;}}
  return bs>=.5?best:null;}
/* righe del foglio che sono già nella libreria: tutte le parole della riga (almeno 2) stanno in «titolo + artista» di un brano */
function dlHave(text){dlDups('');const W=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(v=>v.length>1);const w=new Set(W(text));if(!DL.libW)return null;
  for(const x of DL.libW.l){if(x.w.size<2)continue;let ok=true;for(const v of x.w)if(!w.has(v)){ok=false;break;}if(ok)return x.t;}return null;}
function dlDups(text){const L=MU.lib||[];if(!L.length)return[];const W=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(feat|ft|official|audio|video|lyrics?|testo)\b/g,' ').split(/[^a-z0-9]+/).filter(v=>v.length>1);
  if(!DL.libW||DL.libW.n!==L.length){DL.libW={n:L.length,l:L.map(t=>({t,w:new Set(W(t.t+' '+t.a))}))};}
  const out=[];String(text||'').split('\n').forEach((line,n)=>{const w=W(line);if(w.length<2||/^https?:/i.test(line.trim()))return;const hit=DL.libW.l.find(x=>w.every(v=>x.w.has(v)));if(hit)out.push({n,line,t:hit.t});});return out;}
/* anteprime di YouTube che non arrivano (tablet senza rete, video tolto): niente icona dell'immagine rotta, resta il retino */
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.closest('.dlj-th,.dlr-th'))t.classList.add('nope');},true);
/* con «Dettagli» il messaggio tecnico tra parentesi è già lì sotto: nella scheda resta solo la frase chiara */
/* tempo che manca: ritmo degli ultimi download finiti (intervalli tra le fine, ultima ora), per quelli ancora in coda o in corso */
function dlEta(left){const T=Date.now(),e=DL.jobs.filter(j=>j.end&&j.st!=='coda').map(j=>+j.end).filter(x=>T-x<3600e3).sort((a,b)=>a-b);if(e.length<2)return '';
  const gaps=[];for(let i=1;i<e.length;i++){const g=e[i]-e[i-1];if(g>2e3&&g<15*60e3)gaps.push(g);}if(!gaps.length)return '';gaps.sort((a,b)=>a-b);
  const med=gaps[gaps.length>>1],m=Math.round(med*left/60e3);return m<1?'manca meno di un minuto':`mancano circa ${m} min`;}
const dlErrShort=j=>{const e=String(j.err||'errore'),c=j.det?e.replace(/\s*\([\s\S]*\)\s*$/,''):e;return c||e;};
const ucf=x=>(x=String(x||''))&&x.charAt(0).toUpperCase()+x.slice(1);
function dlCard(j){const act=j.st==='scarico'||j.st==='converto'||j.st==='cerco',tr=j.st==='fatto'?dlTrack(j):null;
  return `<div class="dlj-th">${j.id?`<img src="api/yt/thumb/${esc(j.id)}" alt="" loading="lazy">`:'<span class="ph"></span>'}<i class="dlj-st st-${esc(j.st)}">${j.st==='fatto'?ico('check'):j.st==='errore'?'!':''}</i></div>
    <div class="dlj-tx"><b>${esc(j.title||j.q)}</b><small${j.st==='errore'?' class="dl-err"':''}>${j.st==='errore'?esc(ucf(dlErrShort(j))):j.note?esc(j.note):esc(j.ch||(j.q&&j.title!==j.q?j.q:''))}</small>
    ${j.st==='errore'&&j.det?`<details class="dl-det"><summary>Dettagli</summary><pre>${esc(j.det)}</pre><button class="btn ghost sm" data-dlcp="${esc(j.jid)}" type="button">${ico('note')}Copia per Claude</button></details>`:''}
    ${act||j.st==='coda'?`<div class="bar${j.st==='cerco'||j.st==='converto'||j.st==='coda'?' run':''}"><i style="width:${j.st==='scarico'?Math.max(3,j.pct||0):j.st==='converto'?100:j.st==='coda'?0:12}%"></i></div>`:''}</div>
    <div class="dlj-r">${j.st==='errore'?`<button class="btn sm" data-dlx="${esc(j.jid)}" type="button">${ico('refresh')}<span class="bl">Riprova</span></button>`:tr?`<button class="btn sm" data-dlp="${esc(tr.i)}" type="button">${ico('mplay')}<span class="bl">Ascolta</span></button>`:`<span class="st${j.st==='fatto'?' ok':''}">${DLST[j.st]||esc(j.st)}${j.st==='scarico'?` <span class="pc">${j.pct||0}%</span>`:''}</span>`}</div>`;}
function dlSig(j){return [j.st,j.title,j.q,j.err,j.note,j.id,j.det?1:0,j.st==='fatto'?(dlTrack(j)||{}).i:''].join('|');}
/* numerino sulla scheda «Scarica»: quante canzoni stanno ancora scaricando */
function dlBadge(){const t=$('#mu-tab-dl');if(!t)return;const n=DL.jobs.filter(j=>!['fatto','errore'].includes(j.st)).length;let b=t.querySelector('em');
  if(!n){if(b)b.remove();return;}if(!b){b=document.createElement('em');b.className='tab-n';t.appendChild(b);}b.textContent=n;}
function dlJobs(){const el=$('#dl-jobs');if(!el)return;
  if(!DL.ok){el.innerHTML=`<div class="mu-empty">${emptyBot()}<b>Manca yt-dlp sul tablet</b>In Termux scrivi <code>capri aggiorna</code>: lo installa insieme a tutto il resto.</div>`;el._b=0;return;}
  const J=[...DL.jobs].reverse();
  if(!J.length){el.innerHTML=`<p class="mini dl-where">Le canzoni finiscono in <code>${esc(DL.dir||'Music/Capri')}</code> e compaiono in Brani dopo pochi secondi.</p>`;el._b=0;return;}
  const n=k=>J.filter(j=>j.st===k).length,fin=n('fatto'),ko=n('errore'),run=J.length-fin-ko;
  const tot=J.length,pct=Math.round(J.reduce((a,j)=>a+(j.st==='fatto'||j.st==='errore'?100:j.st==='scarico'?(j.pct||0)*.9:j.st==='converto'?95:0),0)/tot);
  if(!el._b){el.innerHTML=`<div class="dl-sum"><div class="dl-sum-t"><b>Download</b><span id="dl-sumx"></span></div><div class="dl-tot"><i id="dl-totb"></i></div><div class="dl-sum-a" id="dl-suma"></div></div><div class="dl-jobs" id="dl-list"></div>`;el._b=1;
    el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
      if(b.id==='dl-clr'){try{await dlApi('POST','api/yt/clear',{});}catch(x){toast(errMsg(x),'err');}return;}
      if(b.id==='dl-rall'){b.disabled=true;for(const j of DL.jobs.filter(x=>x.st==='errore')){try{await dlApi('POST','api/yt/retry',{jid:j.jid,nuova:true});}catch(x){}}return;}
      if(b.dataset.dlx){b.disabled=true;try{await dlApi('POST','api/yt/retry',{jid:b.dataset.dlx,nuova:true});}catch(x){toast(errMsg(x),'err');b.disabled=false;}return;}
      if(b.dataset.dlp){const id=b.dataset.dlp;if(MU.by&&MU.by[id])mPlayList([id],0,'Appena scaricata');return;}
      if(b.dataset.dlcp){const j=DL.jobs.find(x=>x.jid===b.dataset.dlcp);if(!j)return;const t=`Download non riuscito: ${j.title||j.q}\n${j.err||''}\n${j.det||''}`;
        navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>toast('Copiato: incollalo a Claude','ok'),()=>toast('Non riesco a copiare','err'));}});}
  $('#dl-sumx').textContent=[run&&`${run} in corso`,fin&&`${fin} ${fin===1?'pronta':'pronte'}`,ko&&`${ko} non ${ko===1?'riuscita':'riuscite'}`,run&&dlEta(run)].filter(Boolean).join(' · ');
  $('#dl-totb').style.width=pct+'%';$('.dl-tot').classList.toggle('done',!run);
  const sa=$('#dl-suma'),sig=`${ko}|${fin+ko}`;if(sa._s!==sig){sa._s=sig;sa.innerHTML=`${ko?`<button class="btn sm" id="dl-rall" type="button">${ico('refresh')}Riprova ${ko>1?'le '+ko:'quella'} non riuscit${ko>1?'e':'a'}</button>`:''}${fin+ko?`<button class="btn ghost sm" id="dl-clr" type="button">Togli le finite</button>`:''}`;}
  const list=$('#dl-list'),seen=new Set();
  J.forEach((j,i)=>{seen.add(j.jid);let c=list.querySelector(`[data-jid="${CSS.escape(j.jid)}"]`);
    if(!c){c=document.createElement('div');c.className='dlj';c.dataset.jid=j.jid;}
    const sg=dlSig(j);if(c._s!==sg){c._s=sg;c.className='dlj st-'+j.st;c.innerHTML=dlCard(j);}
    else{const bi=c.querySelector('.bar i');if(bi&&j.st==='scarico')bi.style.width=Math.max(3,j.pct||0)+'%';const pc=c.querySelector('.pc');if(pc)pc.textContent=(j.pct||0)+'%';}
    if(list.children[i]!==c)list.insertBefore(c,list.children[i]||null);});
  [...list.children].forEach(c=>{if(!seen.has(c.dataset.jid))c.remove();});
}
async function dlLoad(){try{const j=await dlApi('GET','api/yt/jobs');DL.jobs=j.jobs||[];DL.ok=j.ok;DL.dir=j.dir||'';dlJobs();dlBadge();dlPlSync();}catch(e){}}
/* ---------- Frasi della sezione (malinconiche, scritte per Capri) e la nuvoletta (mascotte senza nome) ---------- */
const CPL={
  oggi:['Un giorno alla volta, va bene così.','Anche oggi il cielo è grigio chiaro.','Piano. Nessuno ti corre dietro.','Il caffè si fredda, i pensieri no.','Se va storto, domani si ricomincia.'],
  ticket:['Le cose da fare non scappano. Purtroppo.','Una alla volta, senza fretta.','Spunta qualcosa e respira.','Anche un passo piccolo è un passo.'],
  diary:['Scrivi, prima che diventi nebbia.','Le parole restano quando il resto passa.','Qui puoi essere sincero.'],
  musica:['Metti le cuffie e lascia fuori il mondo.','Una canzone per la strada di casa.','Il volume giusto per non pensare.'],
  calendario:['I giorni passano anche se non li guardi.','Ogni casella è una piccola promessa.','Il tempo va piano, poi tutto insieme.'],
  note:['Pensieri sparsi, appoggiati qui.','Scarabocchi che un giorno serviranno.','Meglio scriverlo che dimenticarlo.'],
  libri:['Un capitolo e poi a dormire. Forse.','Le pagine aspettano, pazienti.','Leggere è stare altrove per un po\'.'],
};
const CPBIT=['…ciao.','Piove piano. Passerà.','Tutto salvato. Anche i pensieri storti.','Hai bevuto un po\' d\'acqua?','Una goccia alla volta, come te.','È già sera? Ah, no.','Va tutto bene. Più o meno.','Se ti serve, sono qui nell\'angolo.'];
function cpLines(){const d=new Date(),k=d.getFullYear()*400+d.getMonth()*31+d.getDate();
  Object.entries(CPL).forEach(([v,L],i)=>{const h=document.querySelector(`#v-${v} .hero-top>div:first-child h1`);if(!h)return;let p=h.parentNode.querySelector('.cp-line');
    if(!p){p=document.createElement('p');p.className='cp-line';h.after(p);}p.textContent=L[(k+i)%L.length];});}
let cpT=0,cpN=0;
function cpSay(t){const b=$('#cp-say');if(!b)return;b.textContent=t;b.classList.add('on');clearTimeout(cpT);cpT=setTimeout(()=>b.classList.remove('on'),3800);}
document.querySelectorAll('.cp-bot').forEach(bot=>bot.addEventListener('click',()=>{bot.classList.add('zap');setTimeout(()=>bot.classList.remove('zap'),700);nkParla(bot,2600);
  if(bot.closest('#gate'))return;cpSay(CPBIT[(cpN++ + new Date().getMinutes())%CPBIT.length]);}));
cpLines();
/* ---------- Vignette dei momenti importanti (scene originali a matita: periferia, cielo, luna, la nuvoletta senza nome) ---------- */
const VGL={
  ticket:['Finito, per oggi. Il resto può aspettare domani.','Tutto spuntato. Fuori, i lampioni si accendono lo stesso.','Niente più da fare. Che strana, questa leggerezza.','La lista è vuota. La stanza, un po\' meno silenziosa.'],
  fitness:['Il fiato torna piano, come la sera sulle case.','Fatto. Le gambe stanche dicono che c\'eri.','Un altro giorno in cui non ti sei arreso.','Sudato e un po\' più leggero. Basta così.'],
  libro:['L\'ultima pagina lascia sempre un po\' di silenzio.','Finito. Le persone del libro restano lì, ad aspettare qualcuno.','Chiudi il libro. Il mondo è un po\' diverso, o forse no.','Un\'altra storia è passata di qui. Grazie di averla accompagnata.'],
};
/* ---------- La mascotte (24 dic): gli sprite disegnati da Nico, separati in strati animabili ----------
   Un file per posa in mascotte/<posa>.webp (tutti i pezzi vicini), con le misure qui in NKF: w,h = posa; W,H = file; t = riquadro della testa;
   l = strati [tipo,x,y,largo,alto,xFile,yFile(,pernoX,pernoY)]. Tipi: z sfondo · c corpo · m mano · g gambe · w bianco degli occhi · p pupille · q pupille ruotate
   (lo scarabocchio «vive») · t testa · l palpebre · f effetti (cuori, stelle, lineette). Si muovono solo gli strati, con transform/opacity. Non ridisegnare: sono i suoi. */
const NKF={"fermo2":{"w":472,"h":540,"W":476,"H":995,"t":[35,31,414,302],"l":[["c",26,22,421,496,0,0],["w",234,111,163,118,0,781],["p",246,126,141,94,331,781],["q",246,126,141,94,0,901],["t",28,24,394,281,0,498,265,237],["l",234,111,164,118,165,781]]},"cammina":{"w":464,"h":520,"W":468,"H":956,"t":[35,34,415,299],"l":[["c",25,25,416,473,0,0],["w",216,112,191,113,0,752],["p",232,127,158,89,0,867],["q",232,127,158,89,160,867],["t",28,27,395,275,0,475,271,240],["l",216,112,191,113,193,752]]},"fermo":{"w":432,"h":520,"W":436,"H":942,"t":[32,31,383,291],"l":[["c",23,24,387,474,0,0],["w",178,119,195,102,0,748],["p",198,123,158,90,0,852],["q",198,123,158,90,160,852],["t",25,24,366,270,0,476,257,234],["l",178,119,195,102,197,748]]},"fermo3":{"w":460,"h":528,"W":464,"H":956,"t":[32,32,410,300],"l":[["c",24,25,414,480,0,0],["w",208,126,194,97,0,762],["p",229,127,158,95,0,861],["q",229,127,158,95,160,861],["t",25,25,393,278,0,482,281,230],["l",208,126,194,97,196,762]]},"passo":{"w":432,"h":520,"W":436,"H":935,"t":[32,32,399,289],"l":[["c",25,24,384,474,0,0],["w",180,120,181,101,0,745],["p",197,120,153,87,0,848],["q",197,120,153,87,155,848],["t",25,25,382,267,0,476,246,232],["l",180,120,181,101,183,745]]},"marcia":{"w":440,"h":524,"W":444,"H":1075,"t":[33,33,380,282],"l":[["c",25,25,392,476,0,0],["m",242,293,52,47,310,989,275,308],["g",138,320,248,141,0,744,278,377],["w",175,109,197,100,0,887],["p",195,114,153,86,0,989],["q",195,114,153,86,155,989],["t",26,26,362,264,0,478,246,227],["l",175,109,197,100,199,887]]},"gratta":{"w":448,"h":512,"W":452,"H":933,"t":[32,32,418,294],"l":[["c",24,24,402,465,0,0],["m",122,270,57,61,320,846,145,318],["w",234,129,179,103,0,741],["p",255,136,158,87,0,846],["q",255,136,158,87,160,846],["t",25,25,401,272,0,467,236,250],["l",234,129,179,103,181,741]]},"ehi":{"w":532,"h":516,"W":536,"H":946,"t":[34,33,421,315],"l":[["c",25,25,404,467,0,0],["w",204,121,193,97,0,763],["p",222,127,157,84,0,862],["q",222,127,157,84,159,862],["t",27,26,402,292,0,469,251,266],["l",204,121,193,97,195,763],["f",444,82,65,187,404,469]]},"accucciato":{"w":464,"h":504,"W":468,"H":922,"t":[66,32,430,285],"l":[["c",23,24,417,457,0,0],["w",227,134,196,101,0,724],["p",245,135,156,95,0,827],["q",245,135,156,95,158,827],["t",59,25,379,263,0,459,227,238],["l",227,134,196,101,198,724]]},"attesa":{"w":516,"h":524,"W":520,"H":921,"t":[32,45,403,296],"l":[["c",24,38,390,461,0,0],["w",204,121,191,100,0,727],["p",221,122,153,92,0,829],["q",221,122,153,92,155,829],["t",25,39,386,262,0,463,235,250],["l",204,121,191,100,193,727],["f",449,26,42,128,388,463]]},"seduto":{"w":456,"h":496,"W":460,"H":926,"t":[34,31,417,301],"l":[["c",25,23,409,449,0,0],["w",227,121,182,101,0,733],["p",240,124,148,90,0,836],["q",240,124,148,90,150,836],["t",27,24,398,280,0,451,273,243],["l",227,121,182,101,184,733]]},"aterra":{"w":472,"h":452,"W":476,"H":772,"t":[136,31,437,244],"l":[["c",129,22,320,405,0,0],["w",259,105,170,75,0,632],["p",284,111,138,63,0,709],["q",284,111,138,63,140,709],["t",129,24,316,223,0,407,307,203],["l",259,105,170,75,172,632],["f",24,110,69,32,280,709]]},"urla":{"w":452,"h":568,"W":456,"H":1088,"t":[36,34,417,358],"l":[["c",25,26,402,517,0,0],["m",100,472,82,69,0,1019,127,488],["m",233,345,84,36,84,1019,279,377],["w",173,145,236,80,0,855],["p",194,145,182,80,238,855],["q",194,145,182,80,0,937],["t",29,27,396,334,0,519,273,284],["l",173,145,236,80,184,937]]},"soffia2":{"w":452,"h":540,"W":456,"H":755,"t":[30,31,420,284],"l":[["c",29,30,393,487,0,0],["t",23,24,405,266,0,489,236,193]]},"cotto":{"w":516,"h":548,"W":520,"H":1046,"t":[35,34,419,378],"l":[["c",26,26,401,498,0,0],["w",180,132,223,102,0,856],["p",200,135,180,86,0,960],["q",200,135,180,86,182,960],["t",28,27,399,354,0,500,242,312],["l",180,132,223,102,225,856],["f",416,41,74,135,401,500]]},"irritato":{"w":456,"h":528,"W":460,"H":853,"t":[32,33,374,305],"l":[["c",23,25,361,479,0,0],["w",179,157,181,48,0,765],["p",205,158,137,38,0,815],["q",205,158,137,38,139,815],["t",25,26,357,282,0,481,212,253],["l",179,157,181,48,183,765],["f",347,29,84,96,359,481]]},"evviva":{"w":512,"h":524,"W":516,"H":1072,"t":[33,34,403,330],"l":[["c",26,26,464,473,0,0],["m",35,224,108,101,0,782,131,305],["m",387,208,90,103,387,475,401,292],["w",195,127,202,94,110,782],["p",217,127,163,91,204,885],["q",217,127,163,91,0,981],["t",26,28,385,305,0,475,234,266],["l",195,127,202,94,0,885]]},"mani":{"w":488,"h":528,"W":492,"H":786,"t":[42,36,433,337],"l":[["c",22,33,444,473,0,0],["t",35,29,406,311,0,475,254,247]]},"evviva2":{"w":520,"h":520,"W":524,"H":943,"t":[34,43,404,294],"l":[["c",26,35,453,461,0,0],["m",43,212,112,115,0,725,139,305],["m",378,158,96,129,387,463,406,278],["w",226,124,170,115,114,725],["p",226,133,158,101,0,842],["q",226,133,158,101,160,842],["t",27,36,385,260,0,463,264,212],["l",226,124,170,115,286,725],["f",416,25,81,96,320,842]]},"scettico":{"w":428,"h":504,"W":432,"H":879,"t":[35,32,396,319],"l":[["c",26,25,379,455,0,0],["w",190,166,192,61,0,756],["p",217,166,158,60,0,819],["q",217,166,158,60,160,819],["t",28,25,376,297,0,457,233,280],["l",190,166,192,61,194,756]]},"soffia":{"w":428,"h":484,"W":432,"H":826,"t":[34,31,393,302],"l":[["c",24,24,379,436,0,0],["w",164,183,177,53,0,721],["p",181,185,156,50,0,776],["q",181,185,156,50,158,776],["t",27,24,374,281,0,438,237,258],["l",164,183,177,53,179,721]]},"annoiato":{"w":552,"h":480,"W":556,"H":802,"t":[157,137,521,359],"l":[["c",132,128,397,330,0,0],["w",304,268,181,33,183,566],["p",323,269,162,32,0,770],["q",323,269,162,32,164,770],["t",150,130,379,232,0,332,355,307],["l",304,268,181,33,366,566],["f",24,23,181,202,0,566]]},"dorme":{"w":992,"h":428,"W":996,"H":478,"t":[86,131,419,308],"l":[["c",25,130,945,276,0,0],["g",599,178,294,200,0,278,654,279],["t",79,124,343,187,296,278,278,278],["f",678,24,244,132,641,278]]},"aura":{"w":684,"h":612,"W":688,"H":1362,"t":[150,140,520,415],"l":[["z",30,30,623,552,0,0],["c",143,133,379,442,0,554],["w",297,290,188,77,387,998],["p",323,302,146,58,190,1285],["q",323,302,146,58,338,1285],["t",143,133,385,285,0,998,359,318],["l",297,290,188,77,0,1285]]},"vinco":{"w":1016,"h":604,"W":1020,"H":1285,"t":[334,66,972,517],"l":[["c",21,24,961,557,0,0],["w",624,297,270,98,371,1022],["p",629,301,245,77,0,1208],["q",629,301,245,77,247,1208],["t",327,59,653,461,0,559,660,347],["l",624,297,270,98,643,1022],["f",66,66,369,184,0,1022]]},"clip":{"w":940,"h":612,"W":944,"H":956,"t":[493,74,909,386],"l":[["c",197,67,720,523,0,0],["w",667,204,221,97,0,859],["p",684,206,186,85,446,859],["q",684,206,186,85,634,859],["t",486,67,431,322,437,525,690,321],["l",667,204,221,97,223,859],["f",26,24,435,332,0,525]]},"cosa":{"w":496,"h":604,"W":500,"H":1302,"t":[32,108,385,395],"l":[["c",24,100,441,479,0,0],["w",186,192,195,94,0,1118],["p",205,198,159,88,0,1214],["q",205,198,159,88,161,1214],["t",25,101,368,297,0,819,235,318],["l",186,192,195,94,197,1118],["f",271,23,195,336,0,481]]},"serio":{"w":552,"h":576,"W":556,"H":1088,"t":[33,33,521,394],"l":[["c",24,24,506,529,0,0],["w",280,178,227,99,0,904],["p",292,181,196,83,0,1005],["q",292,181,196,83,198,1005],["t",26,26,503,371,0,531,297,327],["l",280,178,227,99,229,904]]},"cupo":{"w":844,"h":564,"W":848,"H":1164,"t":[69,32,726,444],"l":[["c",25,23,760,519,0,0],["w",429,207,259,116,0,945],["p",432,221,232,101,522,945],["q",432,221,232,101,0,1063],["t",67,25,662,422,0,521,409,229],["l",429,207,259,116,261,945]]},"posa":{"w":492,"h":540,"W":496,"H":753,"t":[87,33,459,289],"l":[["c",24,32,437,485,0,0],["t",80,26,387,266,0,487,324,233]]},"foglio":{"w":416,"h":540,"W":420,"H":909,"t":[37,33,382,331],"l":[["c",29,25,362,490,0,0],["w",186,187,177,53,0,802],["p",206,187,151,52,0,857],["q",206,187,151,52,153,857],["t",30,26,360,308,0,492,217,264],["l",186,187,177,53,179,802]]},"trama":{"w":440,"h":520,"W":444,"H":931,"t":[31,38,375,285],"l":[["c",24,29,394,466,0,0],["w",156,127,207,99,0,732],["p",178,128,174,98,0,833],["q",178,128,174,98,176,833],["t",24,31,359,262,0,468,228,255],["l",156,127,207,99,209,732]]},"spavaldo":{"w":520,"h":568,"W":524,"H":981,"t":[31,33,388,297],"l":[["c",23,25,473,518,0,0],["w",183,118,193,92,0,801],["p",203,123,146,86,0,895],["q",203,123,146,86,148,895],["t",24,26,372,279,0,520,232,255],["l",183,118,193,92,195,801]]},"boh":{"w":608,"h":532,"W":612,"H":905,"t":[75,36,417,280],"l":[["c",23,28,514,479,0,0],["m",54,239,95,104,445,481,125,335],["m",425,221,85,96,0,737,442,297],["w",217,133,190,75,87,737],["p",256,135,134,70,471,737],["q",256,135,134,70,0,835],["t",68,29,357,254,0,481,240,244],["l",217,133,190,75,279,737],["f",498,24,84,133,359,481]]},"nuca":{"w":396,"h":524,"W":400,"H":921,"t":[34,33,356,271],"l":[["c",26,24,347,475,0,0],["w",152,88,196,104,0,728],["p",179,96,150,87,0,834],["q",179,96,150,87,152,834],["t",27,26,337,249,0,477,242,219],["l",152,88,196,104,198,728]]},"canta":{"w":676,"h":520,"W":680,"H":979,"t":[32,33,355,292],"l":[["c",24,26,484,471,0,0],["m",39,184,103,96,0,805,139,243],["m",382,175,102,110,536,473,415,232],["w",174,85,175,86,105,805],["p",196,85,151,76,459,805],["q",196,85,151,76,0,903],["t",25,26,338,269,196,473,224,203],["l",174,85,175,86,282,805],["f",446,47,194,330,0,473]]},"legge":{"w":484,"h":500,"W":488,"H":822,"t":[53,34,443,296],"l":[["c",25,26,434,450,0,0],["w",310,145,117,96,0,726],["p",328,154,85,83,238,726],["q",328,154,85,83,325,726],["t",46,27,405,272,0,452,243,226],["l",310,145,117,96,119,726]]},"tablet":{"w":460,"h":508,"W":464,"H":816,"t":[34,32,400,295],"l":[["c",26,24,407,458,0,0],["w",183,189,190,41,0,735],["p",212,189,152,38,0,778],["q",212,189,152,38,154,778],["t",27,25,381,273,0,460,250,224],["l",183,189,190,41,192,735],["f",391,177,18,25,308,778]]},"scatto":{"w":632,"h":540,"W":636,"H":876,"t":[219,63,591,311],"l":[["c",23,56,586,460,0,0],["m",522,325,81,79,0,721,545,357],["w",421,196,153,76,83,721],["p",445,197,129,74,393,721],["q",445,197,129,74,0,802],["t",213,57,386,257,0,462,402,259],["l",421,196,153,76,238,721],["f",90,33,183,241,388,462]]},"indica":{"w":580,"h":500,"W":584,"H":859,"t":[130,33,414,263],"l":[["c",122,26,435,452,0,0],["m",462,143,93,100,412,454,475,193],["m",214,229,58,53,145,783,238,273],["w",242,118,164,82,0,699],["p",263,118,143,76,332,699],["q",263,118,143,76,0,783],["t",123,27,299,243,0,454,290,220],["l",242,118,164,82,166,699],["f",25,117,109,104,301,454]]},"calcio":{"w":464,"h":488,"W":468,"H":1065,"t":[39,32,329,257],"l":[["c",30,24,411,439,0,0],["m",43,247,60,68,406,983,98,290],["g",229,128,181,298,0,441,318,265],["w",158,86,158,82,307,741],["p",185,86,121,73,160,983],["q",185,86,121,73,283,983],["t",32,25,305,240,0,741,195,205],["l",158,86,158,82,0,983]]},"balla":{"w":432,"h":472,"W":436,"H":855,"t":[31,33,326,263],"l":[["c",23,25,377,425,0,0],["m",309,117,72,93,346,674,316,201],["w",147,108,171,96,0,674],["p",173,115,126,83,0,772],["q",173,115,126,83,128,772],["t",24,26,310,245,0,427,229,201],["l",147,108,171,96,173,674]]},"balla2":{"w":452,"h":432,"W":456,"H":807,"t":[32,31,287,231],"l":[["c",31,30,397,380,0,0],["m",310,76,88,63,0,744,346,120],["m",156,135,110,69,257,598,256,168],["g",150,231,255,144,0,598,260,305],["t",25,24,270,214,0,382,174,149]]},"amore":{"w":404,"h":532,"W":408,"H":824,"t":[38,105,372,329],"l":[["c",30,97,350,410,0,0],["w",209,196,154,55,134,648],["p",233,197,119,43,156,769],["q",233,197,119,43,277,769],["t",31,98,349,234,0,412,223,275],["l",209,196,154,55,0,769],["f",23,25,132,119,0,648]]},"porta":{"w":416,"h":544,"W":420,"H":886,"t":[44,71,294,343],"l":[["c",22,25,389,497,0,0],["w",129,169,157,103,257,499],["p",154,174,126,95,159,783],["q",154,174,126,95,287,783],["t",42,64,255,282,0,499,166,221],["l",129,169,157,103,0,783]]},"cade":{"w":852,"h":480,"W":856,"H":887,"t":[163,34,506,255],"l":[["c",33,25,690,432,0,0],["m",192,242,65,62,662,802,257,270],["w",319,115,179,85,0,802],["p",343,116,148,82,362,802],["q",343,116,148,82,512,802],["t",156,27,357,236,0,434,358,207],["l",319,115,179,85,181,802],["f",34,289,780,128,0,672]]},"primo":{"w":852,"h":476,"W":856,"H":856,"t":[30,33,780,445],"l":[["c",23,26,804,427,0,0],["t",23,26,764,427,0,429,570,239]]},"ginocchia":{"w":472,"h":480,"W":476,"H":878,"t":[41,33,394,291],"l":[["c",24,26,423,429,0,0],["w",188,113,190,87,0,705],["p",212,114,151,84,0,794],["q",212,114,151,84,153,794],["t",34,26,368,272,0,431,222,244],["l",188,113,190,87,192,705]]},"brilla":{"w":528,"h":496,"W":532,"H":1183,"t":[88,33,425,287],"l":[["c",79,25,354,445,0,0],["w",233,96,187,86,0,1013],["p",270,96,142,82,378,1013],["q",270,96,142,82,0,1101],["t",81,26,352,264,0,747,272,254],["l",233,96,187,86,189,1013],["f",27,54,475,298,0,447]]},"insu":{"w":408,"h":468,"W":412,"H":728,"t":[35,31,373,329],"l":[["c",33,30,351,414,0,0],["t",28,24,353,312,0,416,214,288]]},"steso":{"w":780,"h":440,"W":784,"H":840,"t":[43,150,399,407],"l":[["c",25,24,730,391,0,0],["g",461,98,273,294,0,393,583,204],["w",61,247,150,151,0,689],["p",62,248,149,150,306,689],["q",62,248,149,150,457,689],["t",38,143,364,272,275,393,251,269],["l",59,247,152,151,152,689]]},"gira":{"w":648,"h":444,"W":652,"H":1209,"t":[173,58,512,309],"l":[["c",46,34,570,379,0,0],["g",320,220,223,187,353,718,408,344],["w",315,117,189,113,0,981],["p",338,117,166,113,191,981],["q",338,117,166,113,359,981],["t",166,51,351,261,0,718,362,224],["l",315,117,189,113,0,1096],["f",27,60,596,335,0,381]]},"beve":{"w":380,"h":428,"W":384,"H":617,"t":[32,34,349,261],"l":[["c",31,27,326,378,0,0],["t",25,27,332,237,0,380,231,197]]},"la":{"w":596,"h":468,"W":600,"H":832,"t":[89,34,435,274],"l":[["c",22,26,551,420,0,0],["m",459,147,110,113,363,422,478,218],["w",248,143,179,81,0,674],["p",268,144,145,75,362,674],["q",268,144,145,75,0,757],["t",82,27,361,250,0,422,289,231],["l",248,143,179,81,181,674]]},"lingua":{"w":504,"h":472,"W":508,"H":978,"t":[31,37,437,346],"l":[["c",23,27,458,422,0,0],["w",215,107,210,126,0,745],["p",225,113,184,105,0,873],["q",225,113,184,105,186,873],["t",24,30,421,319,0,424,306,263],["l",214,107,211,126,212,745]]},"rabbia":{"w":556,"h":464,"W":560,"H":1054,"t":[120,33,446,265],"l":[["c",46,25,462,417,0,0],["w",265,120,176,88,0,885],["p",283,127,141,79,356,885],["q",283,127,141,79,0,975],["t",113,26,341,242,0,419,275,227],["l",265,120,176,88,178,885],["f",112,29,417,220,0,663]]},"piange":{"w":480,"h":444,"W":484,"H":1037,"t":[48,35,376,273],"l":[["c",39,27,416,394,0,0],["m",293,169,81,111,344,661,332,276],["m",107,210,58,65,0,915,140,276],["w",192,106,176,63,60,915],["p",208,106,158,55,0,982],["q",208,106,158,55,160,982],["t",41,28,342,252,0,661,225,185],["l",192,106,176,63,238,915],["f",132,147,259,263,0,396]]},"giu":{"w":512,"h":456,"W":516,"H":556,"t":[90,157,325,377],"l":[["c",57,120,431,310,0,0],["t",83,141,249,244,0,312,234,292],["f",88,338,14,15,251,312]]},"nuvolo":{"w":440,"h":456,"W":444,"H":726,"t":[32,141,318,331],"l":[["c",23,58,395,374,0,0],["w",160,205,151,72,0,581],["p",185,205,124,71,306,581],["q",185,205,124,71,0,655],["t",25,134,301,203,0,376,190,302],["l",160,205,151,72,153,581],["f",138,28,137,102,303,376]]},"ansia":{"w":556,"h":444,"W":560,"H":1066,"t":[114,35,481,346],"l":[["c",105,26,395,395,0,0],["w",295,150,178,67,0,936],["p",319,156,154,61,360,936],["q",319,156,154,61,0,1005],["t",107,28,382,321,0,397,332,262],["l",295,150,178,67,180,936],["f",26,36,506,214,0,720]]},"spia":{"w":484,"h":424,"W":488,"H":821,"t":[35,43,388,301],"l":[["c",27,34,435,366,0,0],["w",210,130,171,90,0,643],["p",227,134,152,86,0,735],["q",227,134,152,86,154,735],["t",29,36,367,273,0,368,235,217],["l",210,130,171,90,173,643]]},"panico":{"w":676,"h":468,"W":680,"H":1164,"t":[167,62,507,359],"l":[["c",32,54,595,391,0,397],["m",470,179,123,147,357,790,490,315],["m",96,221,127,113,482,790,170,315],["w",304,158,166,65,0,1099],["p",329,161,137,56,336,1099],["q",329,161,137,56,475,1099],["t",160,55,355,307,0,790,347,249],["l",304,158,166,65,168,1099],["f",30,26,621,395,0,0]]},"relax":{"w":676,"h":368,"W":680,"H":695,"t":[36,31,311,277],"l":[["c",27,23,625,320,0,0],["g",374,144,211,194,291,322,461,241],["w",146,97,157,115,504,322],["p",172,105,126,102,159,580],["q",172,105,126,102,287,580],["t",30,24,289,256,0,322,192,203],["l",146,97,157,115,0,580]]},"dritto":{"w":360,"h":476,"W":364,"H":792,"t":[33,34,323,234],"l":[["c",25,26,309,425,0,0],["w",142,103,174,75,0,641],["p",165,103,133,74,0,718],["q",165,103,133,74,135,718],["t",26,27,305,212,0,427,210,201],["l",142,103,174,75,176,641]]},"capriola":{"w":524,"h":396,"W":528,"H":468,"t":[241,231,330,342],"l":[["c",24,25,475,346,0,0],["t",239,229,99,120,0,348,271,272]]},"punta":{"w":464,"h":380,"W":468,"H":630,"t":[33,33,298,232],"l":[["c",25,26,415,330,0,0],["w",134,87,160,82,282,332],["p",153,88,127,77,162,548],["q",153,88,127,77,291,548],["t",26,26,280,214,0,332,194,178],["l",134,87,160,82,0,548]]},"figo":{"w":440,"h":376,"W":444,"H":558,"t":[31,32,388,258],"l":[["c",30,31,385,320,0,0],["t",24,25,371,236,0,322,258,173]]},"indica2":{"w":384,"h":368,"W":388,"H":671,"t":[31,33,313,213],"l":[["c",23,26,338,318,0,0],["w",145,95,161,79,0,517],["p",165,98,125,73,0,598],["q",165,98,125,73,127,598],["t",24,26,297,195,0,320,213,176],["l",145,95,161,79,163,517]]},"corre":{"w":548,"h":372,"W":552,"H":796,"t":[240,30,509,224],"l":[["c",71,23,452,327,0,0],["g",179,180,239,169,0,571,268,246],["w",332,101,139,64,241,571],["p",333,105,123,54,0,742],["q",333,105,123,54,125,742],["t",233,23,284,209,146,329,400,168],["l",332,101,139,64,382,571],["f",64,37,144,240,0,329]]},"schermo":{"w":412,"h":356,"W":416,"H":546,"t":[31,30,318,255],"l":[["c",30,29,359,304,0,0],["t",24,23,302,240,0,306,180,151]]},"dice":{"w":812,"h":380,"W":816,"H":482,"t":[32,31,347,243],"l":[["c",23,23,339,334,0,0],["w",178,131,146,62,166,336],["p",197,142,113,51,462,336],["q",197,142,113,51,577,336],["t",25,24,330,225,341,0,242,178],["l",178,131,146,62,314,336],["f",623,42,164,146,0,336]]},"idea":{"w":452,"h":392,"W":456,"H":715,"t":[32,31,334,222],"l":[["c",24,24,405,345,0,0],["m",357,130,47,58,128,641,367,159],["w",167,96,161,84,0,555],["p",190,104,126,74,326,555],["q",190,104,126,74,0,641],["t",25,24,317,206,0,347,225,187],["l",167,96,161,84,163,555]]},"crolla":{"w":516,"h":292,"W":520,"H":491,"t":[45,54,302,211],"l":[["c",23,41,468,228,0,0],["t",38,47,272,167,0,230,191,188],["f",64,40,423,92,0,399]]},"ok":{"w":460,"h":436,"W":464,"H":784,"t":[34,34,401,254],"l":[["c",27,25,410,388,0,0],["m",106,176,77,95,383,390,168,260],["w",194,109,189,81,0,627],["p",216,116,155,74,0,710],["q",216,116,155,74,157,710],["t",28,27,381,235,0,390,224,201],["l",194,109,189,81,191,627]]},"shock":{"w":488,"h":416,"W":492,"H":863,"t":[35,32,438,314],"l":[["c",26,23,435,367,0,0],["w",184,114,212,113,0,662],["p",200,124,182,86,0,777],["q",200,124,182,86,184,777],["t",28,25,418,291,0,369,275,260],["l",184,114,212,113,214,662]]},"sedia":{"w":392,"h":408,"W":396,"H":656,"t":[32,30,319,216],"l":[["c",24,22,344,363,0,0],["w",167,109,143,46,0,568],["p",183,115,125,40,0,616],["q",183,115,125,40,127,616],["t",25,23,302,201,0,365,199,172],["l",167,109,143,46,145,568]]},"pensa":{"w":408,"h":400,"W":412,"H":774,"t":[30,33,314,280],"l":[["c",22,26,364,352,0,0],["w",159,95,141,84,0,618],["p",183,102,109,70,286,618],["q",183,102,109,70,0,704],["t",23,26,299,262,0,354,203,201],["l",159,95,141,84,143,618]]},"calcetto":{"w":624,"h":448,"W":628,"H":946,"t":[114,66,449,290],"l":[["c",95,58,492,378,0,0],["g",336,254,207,160,352,621,419,354],["w",269,171,130,89,0,857],["p",290,178,102,81,264,857],["q",290,178,102,81,368,857],["t",107,59,350,234,0,621,315,228],["l",269,171,130,89,132,857],["f",26,26,573,239,0,380]]},"abbraccio":{"w":560,"h":388,"W":564,"H":731,"t":[55,32,429,259],"l":[["c",26,25,510,339,0,0],["m",430,159,96,96,391,341,435,237],["w",253,104,171,78,0,580],["p",274,108,138,71,346,580],["q",274,108,138,71,0,660],["t",48,25,389,237,0,341,232,212],["l",253,104,171,78,173,580],["f",310,27,21,19,140,660]]},"sbircia":{"w":604,"h":384,"W":608,"H":706,"t":[77,34,435,305],"l":[["c",23,26,557,336,0,0],["w",256,148,161,85,375,338],["p",259,149,136,71,163,621],["q",259,149,136,71,301,621],["t",70,27,373,281,0,338,264,259],["l",256,148,161,85,0,621]]},"pancia":{"w":576,"h":376,"W":580,"H":689,"t":[144,32,543,277],"l":[["c",21,31,530,320,0,0],["m",408,273,99,72,184,582,407,301],["g",49,244,182,107,0,582,152,309],["t",137,25,414,258,0,322,376,224]]},"spalle":{"w":364,"h":348,"W":368,"H":482,"t":[30,30,263,201],"l":[["c",29,29,311,297,0,0],["t",23,23,248,183,0,299,179,187]]},"sdraiato":{"w":584,"h":340,"W":588,"H":695,"t":[33,33,365,245],"l":[["c",25,26,538,293,0,0],["g",373,155,150,162,349,295,446,221],["w",186,119,154,87,0,519],["p",195,119,142,87,156,519],["q",195,119,142,87,300,519],["t",26,26,347,222,0,295,204,202],["l",186,119,154,87,0,608],["f",436,83,51,50,156,608]]}};
/* movimento di tutto il corpo (an), degli effetti (fx), fotogrammi alternati (seq, ms) */
const NKA={cammina:{seq:['cammina','fermo','passo','fermo'],ms:720,an:'passo'},evviva:{seq:['evviva','evviva2'],ms:640,an:'salta',fx:'stella'},evviva2:{an:'salta',fx:'stella'},balla:{seq:['balla','balla2','calcio','indica2'],ms:1920,an:'balla'},soffia:{seq:['soffia','soffia2'],ms:900,an:'trema'},
  balla2:{an:'balla'},calcio:{an:'balla'},marcia:{an:'passo'},ehi:{an:'balzo',fx:'scatto'},attesa:{fx:'scatto'},cotto:{an:'dondola',fx:'cuore'},urla:{an:'trema'},irritato:{an:'trema',fx:'scatto'},mani:{an:'trema'},annoiato:{fx:'nuvolo'},dorme:{an:'dorme',fx:'zeta'},crolla:{an:'dorme',fx:'scatto'},
  vinco:{},clip:{fx:'fumetto',an:'balzo'},cupo:{an:'fermo'},cosa:{an:'balzo',fx:'scatto'},aura:{an:'fluttua'},spavaldo:{an:'passo'},indica:{an:'balzo',fx:'stella'},scatto:{an:'corre',fx:'vento'},corre:{an:'corre',fx:'vento'},boh:{fx:'scatto',an:'dondola'},canta:{an:'dondola',fx:'raggi'},
  cade:{an:'dondola',fx:'scatto'},steso:{an:'dorme'},gira:{an:'trema',fx:'vento'},brilla:{fx:'stella'},amore:{fx:'cuore'},porta:{an:'fermo'},ansia:{an:'trema',fx:'goccia'},rabbia:{an:'trema',fx:'scatto'},lingua:{an:'dondola'},piange:{an:'trema',fx:'goccia'},giu:{an:'dorme',fx:'scatto'},nuvolo:{fx:'nuvolo'},
  panico:{an:'trema',fx:'raggi'},relax:{an:'dorme'},figo:{an:'dondola'},capriola:{an:'capriola'},dice:{fx:'fumetto'},abbraccio:{an:'dondola'},pancia:{an:'dorme'},sdraiato:{an:'dorme',fx:'cuore'},calcetto:{an:'dondola',fx:'cuore'},spalle:{an:'passo'},shock:{an:'trema'},scettico:{},serio:{}};
const nkP=v=>+v.toFixed(2)+'%';
/* un fotogramma: strati con posizioni in % di un riquadro B×A (così pose diverse stanno nella stessa scala, coi piedi alla stessa altezza) */
function nkFr(p,B,A,fx,cl){const f=NKF[p],ox=(B-f.w)/2,oy=A-f.h,u=`url(mascotte/${p}.webp?n3)`;let H='',T='',tp='50% 60%';
  for(const [k,x,y,w,h,ax,ay,px,py] of f.l){
    const s=`left:${nkP((x+ox)/B*100)};top:${nkP((y+oy)/A*100)};width:${nkP(w/B*100)};height:${nkP(h/A*100)};background:${u} ${nkP(f.W>w?ax/(f.W-w)*100:0)} ${nkP(f.H>h?ay/(f.H-h)*100:0)}/${nkP(f.W/w*100)} ${nkP(f.H/h*100)} no-repeat`,
      o=px!=null?`;transform-origin:${nkP((px-x)/w*100)} ${nkP((py-y)/h*100)}`:'';
    if(k==='t')tp=nkP((px+ox)/B*100)+' '+nkP((py+oy)/A*100);
    const e=`<i class="nk-${k}${k==='f'&&fx?' fx-'+fx:''}" style="${s}${k==='t'?'':o}"></i>`;
    if('wpqtl'.includes(k))T+=e;else H+=k==='f'?'\u0001'+e:e;}
  const [a,b='']=H.split('\u0001');return `<span class="nk-fr${cl||''}">${a}<span class="nk-h" style="transform-origin:${tp}">${T}</span>${b}</span>`;}
function nk(p,cl){if(!NKF[p])p='fermo';const o=NKA[p]||{},S=o.seq||[p],B=Math.max(...S.map(n=>NKF[n].w)),A=Math.max(...S.map(n=>NKF[n].h)),
    box=B>=A?`width:100%;height:${nkP(A/B*100)}`:`height:100%;width:${nkP(B/A*100)}`;
  return `<span class="nk ${cl||''}" data-p="${p}" aria-hidden="true"><span class="nk-bx" style="${box}"><span class="nk-w nk-an-${o.an||'respira'}">${S.map((n,i)=>nkFr(n,B,A,(NKA[n]||o).fx||o.fx,S.length>1?` sq sq${S.length}" style="animation-duration:${o.ms}ms;animation-delay:${Math.round(-o.ms*(S.length-i)/S.length)}ms`:'')).join('')}</span></span></span>`;}
/* reagisce: per un attimo cambia posa (di solito «ehi!») e poi torna com'era */
function nkParla(el,ms=1500,p='ehi'){const n=el&&el.querySelector('.nk');if(!n)return;const was=el.dataset.nk||n.dataset.p;el.dataset.nk=was;el.innerHTML=nk(p,'pop');clearTimeout(el._nk);el._nk=setTimeout(()=>{delete el.dataset.nk;if(el.isConnected)el.innerHTML=nk(was,'pop');},ms);}
const NKM={search:'boh',ticket:'figo',note:'pensa',libri:'legge',fit:'calcio',mus:'canta',ok:'evviva',err:'piange'};
/* Menu: posa del giorno, ogni tocco mostra la successiva (di notte dorme) */
const NKL=['cammina','evviva','steso','figo','balla','aura','legge','calcetto','capriola','cosa','canta','beve','dorme','ginocchia','cotto','indica','corre','annoiato','boh','brilla','pancia','rabbia','sedia','abbraccio','panico','sdraiato','lingua','soffia','vinco','spavaldo','relax','gratta','ansia','tablet','amore','ok','urla','accucciato','nuvolo','pensa','sbircia','shock',
  'marcia','idea','scatto','piange','insu','foglio','trama','irritato','porta','cade','schermo','mani','seduto','punta','serio','gira','nuca','posa','aterra','la','crolla','spia','dritto','scettico','giu','cupo','primo','spalle','dice','clip'];let NKH='';
const nkMenu=()=>{const h=new Date().getHours();return NKH||(NKH=h>=23||h<7?'dorme':NKL[Math.floor(Date.now()/864e5)%NKL.length]);};
/* Oggi: chi c'è in piedi nella periferia, secondo l'ora */
const nkOggi=()=>{const h=new Date().getHours();return h<7||h>=23?'dorme':h<10?'soffia':h<13?'attesa':h<15?'beve':h<19?'cammina':'fermo';};
/* Lettore: posa scelta dal brano */
const NKS={calmo:['ginocchia','steso','pancia','sdraiato','sedia','relax','beve','pensa','legge','brilla'],mosso:['evviva','balla','canta','calcetto','aura','indica','figo','corre']};
function nkBrano(id,mosso){let h=5;for(const c of String(id))h=(h*31+c.charCodeAt(0))%9973;const L=NKS[mosso?'mosso':'calmo'];return L[h%L.length];}
/* La scia di nuvolette parte sempre dalla testa: il punto si calcola dal riquadro della testa (NKF.t) di ogni posa. Se la testa è a sinistra la posa si specchia,
   così sta dalla parte della scia. La nuvoletta piccola sta in un riquadro che si muove come il corpo. */
function nkScena(p){const o=NKA[p]||{},S=o.seq||[p],f=NKF[p],B=Math.max(...S.map(n=>NKF[n].w)),A=Math.max(...S.map(n=>NKF[n].h)),M=Math.max(A,B),el=$('#mpf-cv'),[x0,y0,x1,y1]=f.t;
  const ox=(M-B)/2+(B-f.w)/2,oy=M-f.h,mid=(x0+x1)/2/f.w,sp=mid<.42&&f.w>f.h*1.05;$('#mpf-nk').innerHTML=nk(p,sp?'spec':'');
  const hx=(sp?M-(ox+x0):ox+x1)/M*100,hy=100-(oy+y0+(y1-y0)*.2)/M*100,cx=Math.min(hx+3,103),cy=hy+3,L=5,k=.475,X=L+cx*k,Y=cy*k,ax=Math.max(X+17,60),ay=Math.min(35,Math.max(30,Y+3)),V={cx,cy,ax,ay,bx:X+(ax-X)*.42,by:Y+(ay-Y)*.42-.6};
  for(const i in V)el.style.setProperty('--'+i,V[i].toFixed(2));$('#mpf-tr .nk-w').className='nk-w nk-an-'+(o.an==='capriola'?'fermo':o.an||'respira');}
document.querySelectorAll('.cp-bot').forEach(b=>{b.innerHTML=nk(b.closest('#gate')?'ehi':nkOggi());});
const vgS=(id,st)=>`<svg style="${st}"><use href="#${id}"/></svg>`;
const vgCl=(st,p)=>`<span class="vg-cl" style="${st}">${nk(p)}</span>`;
const VGK={ticket:'Per oggi è tutto',fitness:'Allenamento fatto',libro:'Libro finito'};
const VGSC={
  ticket:()=>vgS('i-logo','right:8%;top:8px;width:30px;height:30px')+vgS('vg-stella','left:22%;top:14px;width:9px;height:9px')+vgS('vg-stella','right:30%;top:30px;width:7px;height:7px')
    +vgS('vg-palazzo','left:4%;bottom:9px;width:66px;height:66px')+vgS('vg-casa','left:27%;bottom:9px;width:44px;height:44px')+vgS('vg-palo','right:12%;bottom:9px;width:70px;height:70px')+vgCl('left:44%;bottom:7px;width:104px;height:104px','evviva'),
  fitness:()=>vgS('i-logo','left:8%;top:9px;width:26px;height:26px')+vgS('vg-stella','left:30%;top:22px;width:7px;height:7px')
    +vgS('vg-lampione','right:8%;bottom:9px;width:78px;height:78px')+vgS('vg-palazzo','left:5%;bottom:9px;width:54px;height:54px')+vgS('vg-palo','left:24%;bottom:9px;width:60px;height:60px')+vgCl('left:42%;bottom:7px;width:106px;height:106px','aura'),
  libro:()=>vgS('i-logo','right:9%;top:9px;width:28px;height:28px')+vgS('vg-stella','left:12%;top:16px;width:8px;height:8px')+vgS('vg-stella','right:28%;top:38px;width:6px;height:6px')
    +vgS('vg-casa','left:5%;bottom:9px;width:52px;height:52px')+vgCl('left:32%;bottom:4px;width:108px;height:108px','legge')+vgS('vg-palo','right:6%;bottom:9px;width:56px;height:56px'),
};
function vgShow(kind){const L=VGL[kind];if(!L)return;const td=isoDay();
  try{const k='capri-vg-'+kind;if(localStorage.getItem(k)===td)return;localStorage.setItem(k,td);}catch(e){} /* al massimo una volta al giorno per evento */
  const old=document.querySelector('.vg');if(old)old.remove();
  const w=document.createElement('div');w.className='vg';w.setAttribute('role','status');w.title='Tocca per chiudere';
  w.innerHTML=`<div class="vg-sc" aria-hidden="true">${VGSC[kind]()}</div><p class="vg-k">${VGK[kind]}</p><p class="vg-t">${esc(L[Math.floor(Date.now()/864e5)%L.length])}</p>`;
  document.body.append(w);let t=0;const close=()=>{clearTimeout(t);w.classList.add('out');setTimeout(()=>w.remove(),320);};
  w.addEventListener('click',close);t=setTimeout(close,5500);}
/* ---------- Icone animate al tocco: si anima l'elemento che contiene il disegno, mai dentro l'SVG ---------- */
const calm=()=>document.documentElement.classList.contains('lite')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function tap(el,c){if(!el||calm())return;el.classList.remove(c);void el.offsetWidth;el.classList.add(c);clearTimeout(el._tpT);el._tpT=setTimeout(()=>el.classList.remove(c),900);}
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;
  if(t.closest('.brand')){tap($('.brand .lg-w'),'tp-wob');return;}
  const q=t.closest('.nav [data-nav="quaderni"]');if(q){tap(q.querySelector('svg'),'tp-open');return;}
  const k=t.closest('.ckb,#t-grid [data-act="toggle"]');if(k)tap(k,'tp-hop');},{capture:true,passive:true});
function renderMusic(){
  if(!S.ready)return;MACT=[];MU.lists={};muStatus();
  $$('#mu-tabs [data-mt]').forEach(b=>b.classList.toggle('on',b.dataset.mt===MU.tab));
  const body=$('#mu-body'),L=muLikes(),on=muOnline(),A=fn=>MACT.push(fn)-1;
  if(MU.tab==='scarica'){if(LOCAL)return dlRender(body);MU.tab='brani';}
  if(MU.tab==='podcast')MU.tab='brani';
  if(!MU.lib.length&&MU.tab!=='playlist'){
    body.innerHTML=!muKey()||!muHost()?`<div class="mu-empty">${emptyBot()}<b>Collega il tuo PC</b>Un piccolo programma sul PC legge la cartella Musica e la fa ascoltare qui, anche fuori casa. Funziona quando il PC è acceso.<br><br><button class="btn pri" data-ma="${A(muSetupModal)}">Collega un dispositivo</button></div>`
      :on?`<div class="mu-empty">${emptyBot('mus')}<b>${MU.loading?'Carico la libreria…':'Nessun brano trovato'}</b>${MU.loading?'':'Controlla la cartella scelta sul PC (mp3, m4a, flac, ogg, wav).'}</div>`
      :`<div class="mu-empty">${emptyBot()}<b>Nessun dispositivo acceso</b>Accendi il tablet con Capri Musica aperto in Termux: la libreria comparirà qui entro un minuto.</div>`;
    return;}
  const artBtn=x=>`<button data-ma="${A(()=>{MU.sel={k:'artist',id:x.a};MU.limit=200;renderMusic();scrollTo(0,0);})}">${mcv(x.cv)}<b>${esc(x.a)}</b><span>${x.tr.length} ${plural(x.tr.length,'brano','brani')}</span></button>`;
  const rowH=(t,i,ctx,numbered,cur)=>`<div class="mr${t.i===cur?' cur':''}${on?'':' off'}${MSEL.on&&MSEL.ids.has(t.i)?' pk':''}" data-mr="${i}" data-ctx="${ctx}"><span class="mn">${t.i===cur&&!AU.paused?'♪':numbered&&t.n?t.n:i+1}</span>${mcv(t.cv)}<span class="mt"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></span><span class="mal">${esc(t.al)}</span><span class="md2">${t.d?fmtDur(t.d):''}</span><button class="mi${L.has(t.i)?' liked':''}" data-like="${t.i}" aria-label="Mi piace"><svg><use href="#i-heart"/></svg></button><button class="mi" data-more="${t.i}" aria-label="Altro">⋯</button></div>`;
  const rows=(list,ctx,numbered)=>{MU.lists[ctx]=list.map(t=>t.i);const cur=MU.queue[MU.qi];const shown=list.slice(0,MU.limit);
    return `<div class="mu-list">${shown.map((t,i)=>rowH(t,i,ctx,numbered,cur)).join('')}</div>
      ${list.length>shown.length?`<button class="btn ghost mu-more" data-mm="${ctx}" data-num="${numbered?1:0}" type="button">Mostra altri ${Math.min(200,list.length-shown.length)} (${list.length-shown.length} in tutto)</button>`:''}`;};
  /* altri brani: aggiunti in fondo all'elenco quando ti avvicini (o tocchi il pulsante), senza ridisegnare tutta la pagina */
  const moreRows=btn=>{const ctx=btn.dataset.mm,ids=MU.lists[ctx]||[],ul=btn.previousElementSibling;if(!ul||!ul.classList.contains('mu-list'))return;const n=ul.children.length,cur=MU.queue[MU.qi];
    const add=ids.slice(n,n+200).map(id=>MU.by[id]).filter(Boolean);ul.insertAdjacentHTML('beforeend',add.map((t,k)=>rowH(t,n+k,ctx,btn.dataset.num==='1',cur)).join(''));MU.limit=Math.max(MU.limit,n+add.length);muCovers(ul);
    const left=ids.length-n-add.length;if(left<=0)btn.remove();else btn.textContent=`Mostra altri ${Math.min(200,left)} (${left} in tutto)`;};
  const head=(cv,kick,title,sub,ids,from,extra='')=>`<button class="btn ghost sm mu-back" data-ma="${A(()=>{MU.sel=null;MU.limit=200;renderMusic();scrollTo(0,0);})}">‹ Indietro</button>
    <div class="mu-head">${mcv(cv)}<div><p class="mini">${esc(kick)}</p><h2>${esc(title)}</h2><p>${sub}</p><div class="mu-acts">${on&&ids.length?`<button class="btn pri" data-ma="${A(()=>{MU.shuffle=false;mPlayList(ids,0,from);})}"><svg><use href="#i-mplay"/></svg>Riproduci</button><button class="btn" data-ma="${A(()=>{MU.shuffle=true;mPlayList(ids,Math.floor(Math.random()*ids.length),from);})}"><svg><use href="#i-shuffle"/></svg>Casuale</button>`:''}${extra}</div></div></div>`;
  const tot=list=>{const s=list.reduce((a,t)=>a+(+t.d||0),0);return `${list.length} ${plural(list.length,'brano','brani')}${s?' · '+(s>=3600?Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min':Math.round(s/60)+' min'):''}`;};
  let html='';const sel=MU.sel;
  if(sel&&sel.k==='album'){const a=muAlbums(MU.lib,{singles:true}).find(x=>x.k===sel.id);if(!a){MU.sel=null;return renderMusic();}muArAsk(a.a);
    const arB=`<button class="btn ghost" type="button" data-ma="${A(()=>{const x=muArtists(MU.lib).find(y=>y.a.toLowerCase()===a.a.toLowerCase());MU.sel={k:'artist',id:x?x.a:a.a};MU.limit=200;renderMusic();scrollTo(0,0);})}">${ico('music')}${esc(a.a)}</button>`;
    html=head(a.cv,a.single?'Singoli':a.tipo||'Album',a.single?'Singoli di '+a.a:a.al,`${esc(a.a)}${a.y?' · '+esc(a.y):''} · ${tot(a.tr)}`,a.tr.map(t=>t.i),a.single?'Singoli · '+a.a:a.al,arB)+rows(a.tr,'sel',!a.single);}
  else if(sel&&sel.k==='artist'){const ar=muArtists(MU.lib).find(x=>x.a===sel.id);if(!ar){MU.sel=null;return renderMusic();}
    /* 18 dic: pagina artista più ricca: scheda da MusicBrainz (tipo, paese, anni), album in ordine di anno con il tipo, i tuoi più ascoltati, link esterno */
    const ak=artMain(ar.a).toLowerCase(),ai=arDoc()[ak]||null;muArAsk(ar.a);
    const als=muAlbums(ar.tr.filter(t=>artMain(t.a).toLowerCase()===ak),{singles:true}).sort((x,y)=>(x.single?1:0)-(y.single?1:0)||String(x.y||'9999').localeCompare(String(y.y||'9999'))||x.al.localeCompare(y.al,'it'));
    const pp=mPlays().ids||{},top=ar.tr.filter(t=>(pp[t.i]||[0])[0]>0).sort((x,y)=>pp[y.i][0]-pp[x.i][0]).slice(0,5);
    const info=ai&&ai.mbid?[{Group:'Gruppo',Person:'Solista',Orchestra:'Orchestra',Choir:'Coro'}[ai.type]||'',ai.country?muRegion(ai.country):ai.area||'',
      ai.begin?(ai.type==='Person'?'classe '+ai.begin+(ai.end?' – '+ai.end:''):ai.begin+' – '+(ai.ended?ai.end||'?':'oggi')):'',ai.nAlb?ai.nAlb+' '+plural(ai.nAlb,'album','album')+' in discografia':''].filter(Boolean).join(' · '):'';
    const mbL=ai&&ai.mbid?`<a class="btn ghost" href="https://musicbrainz.org/artist/${encodeURIComponent(ai.mbid)}" target="_blank" rel="noopener noreferrer">MusicBrainz ↗</a>`:'';
    const ag=((gDoc().art||{})[artMain(ar.a).toLowerCase()]||{}),gb=LOCAL?`<button class="btn ghost" data-ma="${A(()=>genrePick({artista:ar.a,title:ar.a,cur:ag.g}))}"><i class="gn-dot" style="--c:${cc(esc(gFam(ag.g).c))}"></i>${ag.g?esc(gFam(ag.g).n):'Scegli il genere'}${ag.src==='ia'?' <small>(stimato)</small>':''}</button>`:'';
    const nal=als.filter(a=>!a.single).length;
    html=head(ar.cv,'Artista',ar.a,(info?esc(info)+'<br>':LOCAL&&!ai&&MU.arAsk.has(ak)?'<small class="mini">Cerco la scheda su MusicBrainz…</small><br>':'')+`${tot(ar.tr)} · ${nal} ${plural(nal,'album','album')}`,ar.tr.map(t=>t.i),ar.a,`<button class="btn ghost" data-ma="${A(()=>muRadioSeed('artist',ar.a))}" type="button" title="Suoi brani e di artisti simili, in ordine sempre nuovo">${ico('shuffle')}Radio</button>`+gb+(LOCAL?`<button class="btn" data-ma="${A(()=>dlFind(ar.a))}" type="button">${ico('down')}<span class="bl">Altri suoi brani</span></button>`:'')+mbL)+(als.length>1||als.length&&!als[0].single?`<h3 class="mu-sh">Album e singoli</h3><div class="mu-grid" style="margin-bottom:18px">${als.map(a=>albumCard(a,A,true)).join('')}</div>`:'')+(top.length>=2&&ar.tr.length>5?`<h3 class="mu-sh">I tuoi più ascoltati</h3>`+rows(top,'top')+'<h3 class="mu-sh" style="margin-top:18px">Tutti i brani</h3>':'')+rows(ar.tr,'sel');}
  else if(sel&&sel.k==='trash'){const del=muDeleted(),ids=Object.keys(del).sort((a,b)=>(del[b].at||0)-(del[a].at||0));
    html=`<button class="btn ghost sm mu-back" data-ma="${A(()=>{MU.sel=null;renderMusic();})}">‹ Indietro</button><div class="mu-head"><div><p class="mini">Eliminati da Capri</p><h2>Cestino</h2><p>${ids.length} ${plural(ids.length,'brano','brani')} · dopo 30 giorni spariscono per sempre dai dispositivi</p></div></div>`+
      (ids.length?`<div class="mu-list">${ids.map(i=>{const x=del[i];const left=Math.max(0,30-Math.floor((Date.now()-(x.at||0))/864e5));return `<div class="mr" style="cursor:default">${mcv('')}<span class="mt"><b>${esc(x.t||'Brano')}</b><span>${esc(x.a||'')}${x.al?' · '+esc(x.al):''}</span></span><span class="mal">${left?`ancora ${left} ${plural(left,'giorno','giorni')}`:'in eliminazione'}</span><span class="md2"></span><button class="btn sm ghost" style="grid-column:span 2" data-ma="${A(()=>muRestore(i))}">Ripristina</button></div>`;}).join('')}</div>`:'<div class="mu-empty">Il cestino è vuoto.</div>');}
  else if(sel&&sel.k==='pulizia'){html=head('','Musica','Pulizia della libreria','Proposte da confermare una per una. Si salvano come info di Capri: i file sul tablet non vengono mai toccati né cancellati.',[],'','')+muCleanHtml(A);}
  else if(sel&&sel.k==='stats'){html=head('','Musica','Statistiche','Quanto ascolti, cosa e quando',[], '','')+muStatsHtml();}
  else if(sel&&sel.k==='genre'){const g=muGenres(MU.lib).find(x=>x.k===sel.id);if(!g){MU.sel=null;return renderMusic();}
    const p=mPlays().ids||{},tr=[...g.tr].sort((a,b)=>((p[b.i]||[0])[0]-(p[a.i]||[0])[0])||String(a.a).localeCompare(String(b.a),'it'));
    const extra=`<button class="btn ghost" data-ma="${A(()=>muRadioSeed('genre',g.k))}" type="button" title="Brani di questo genere, mai due dello stesso artista di fila">${ico('shuffle')}Radio</button><button class="btn ghost" data-ma="${A(async()=>{const name=await uiPrompt('Nome della playlist',g.n);if(!name||!name.trim())return;await put('playlists/'+uid(),{name:name.trim(),ids:tr.map(t=>t.i),created:Date.now(),upd:Date.now()});toast('Playlist creata con '+tr.length+' brani','ok');})}">Salva come playlist</button>`;
    const arts=muArtists(tr).slice(0,12);
    html=head(cvId(tr),'Genere',g.n,tot(tr)+` · ${arts.length>=12?'tanti':arts.length} ${plural(arts.length,'artista','artisti')}`,tr.map(t=>t.i),'Genere: '+g.n,extra)+
      `<p class="mini gn-arts">${arts.map(x=>`<button class="tag" type="button" data-ma="${A(()=>{MU.sel={k:'artist',id:x.a};MU.limit=200;renderMusic();scrollTo(0,0);})}">${esc(x.a)}</button>`).join('')}</p>`+rows(tr,'sel');}
  else if(sel&&sel.k==='auto'){const a=MUAUTO[sel.id];if(!a){MU.sel=null;return renderMusic();}const tr=a.ids().map(i=>MU.by[i]).filter(Boolean);
    const extra=sel.id==='offline'&&tr.length?`<button class="btn ghost" data-ma="${A(async()=>{if(await uiConfirm('Togliere dal telefono tutti i brani salvati?'))OFF.remove(tr.map(t=>t.i));})}">Togli dal telefono</button>`:sel.id==='dups'&&tr.length?`<button class="btn ghost" data-ma="${A(()=>{mselToggleMode(true);muDups().forEach(g=>g.slice(1).forEach(i=>MSEL.ids.add(i)));renderMusic();mselBar();})}">${ico('check')}Seleziona le copie</button>`:'';
    const empty={added:'Nessun brano aggiunto negli ultimi 30 giorni.',top:'Ascolta un po\' di musica: qui compariranno le più suonate.',never:'Hai ascoltato tutto!',offline:'Nessun brano salvato. Apri «Mi piace» o una playlist e tocca «Salva sul telefono».',dups:'Nessun doppione trovato.'}[sel.id];
    html=head(tr.length?cvId(tr):'',a.kick,a.name,tot(tr)+(sel.id==='dups'&&tr.length?' · tieni la prima di ogni gruppo (la più pesante, di solito la qualità migliore)':''),tr.map(t=>t.i),a.name,extra)+(tr.length?rows(tr,'sel'):`<div class="mu-empty">${empty}</div>`);}
  else if(sel&&sel.k==='fy'){const m=muForYou().find(x=>x.id===sel.id);if(!m){MU.sel=null;return renderMusic();}const tr=m.ids.map(i=>MU.by[i]).filter(Boolean);
    const extra=`<button class="btn ghost" data-ma="${A(async()=>{const name=await uiPrompt('Nome della playlist',m.kind==='scopri'?'Scoperte del '+muWeek().split('-').reverse().slice(0,2).join('/'):m.name+' · '+m.tag);if(!name||!name.trim())return;await put('playlists/'+uid(),{name:name.trim(),ids:tr.map(t=>t.i),created:Date.now(),upd:Date.now()});toast('Playlist creata con '+tr.length+' brani','ok');})}" type="button">${ico('plus')}Salva come playlist</button>`;
    html=head(cvId(tr),m.kind==='scopri'?'Fatto per te · ogni lunedì':'Fatto per te · ogni giorno',m.kind==='scopri'?m.name:m.name+' · '+m.tag,esc(m.sub)+' · '+tot(tr),tr.map(t=>t.i),m.kind==='scopri'?m.name:m.name+' · '+m.tag,extra)+rows(tr,'sel');}
  else if(sel&&sel.k==='pl'){const pl=sel.id==='likes'?{id:'likes',name:'Mi piace',ids:[...L].reverse()}:sel.id==='recent'?{id:'recent',name:'Ascoltati di recente',ids:mRecent()}:muPls().find(x=>x.id===sel.id);
    if(!pl){MU.sel=null;return renderMusic();}const tr=(pl.ids||[]).map(i=>MU.by[i]).filter(Boolean);
    const offB=OFF.ok()&&tr.length?(()=>{const have=OFF.ids(),miss=tr.filter(t=>!have.has(t.i)).length;return miss?`<button class="btn ghost" data-ma="${A(()=>OFF.add(tr.map(t=>t.i)))}">${ico('down')}Salva sul telefono (${miss})</button>`:`<button class="btn ghost" data-ma="${A(()=>OFF.remove(tr.map(t=>t.i)))}">${ico('check')}Salvata sul telefono</button>`;})():'';
    const extra=offB+(pl.id!=='likes'&&pl.id!=='recent'?`${tr.length>1?`<button class="btn ghost" data-ma="${A(()=>plReorder(pl))}">Riordina</button>`:''}<button class="btn ghost" data-ma="${A(()=>plRename(pl))}">Rinomina</button><button class="btn ghost danger" data-ma="${A(()=>plDelete(pl))}">Elimina</button>`:'');
    html=head(tr.length?cvId(tr):'',pl.id==='likes'?'Raccolta':'Playlist',pl.name,tot(tr)+((pl.ids||[]).length>tr.length?` · ${(pl.ids||[]).length-tr.length} non più sul PC`:''),tr.map(t=>t.i),pl.name,extra)+(tr.length?rows(tr,'sel'):'<div class="mu-empty">Ancora vuota: tocca ⋯ su un brano per aggiungerlo.</div>');}
  else if(MU.tab==='brani'){let list=muFilter(MU.lib);const gens=muGenres(MU.lib);if(MU.gen&&!gens.some(g=>g.k===MU.gen))MU.gen='';if(MU.gen)list=list.filter(t=>muGenre(t.i)===MU.gen);if(MU.lk)list=list.filter(t=>L.has(t.i));const pp=mPlays().ids||{};if(MU.sort==='ascolti')list=[...list].sort((a,b)=>((pp[b.i]||[0])[0]-(pp[a.i]||[0])[0])||((pp[b.i]||[0,0])[1]-(pp[a.i]||[0,0])[1]));else if(MU.sort==='ultimi')list=[...list].sort((a,b)=>((pp[b.i]||[0,0])[1]||0)-((pp[a.i]||[0,0])[1]||0));else if(MU.sort==='recenti')list=[...list].sort((a,b)=>(+b.m||0)-(+a.m||0));else if(MU.sort==='titolo')list=[...list].sort((a,b)=>a.t.localeCompare(b.t,'it'));else if(MU.q.trim())list=muRank(list);
    const ch=(k,v,l)=>`<button class="mf-c${MU[k]===v?' on':''}" data-ma="${A(()=>{MU[k]=v;MU.limit=200;try{localStorage.setItem('capri-mu-'+k,v);}catch(e){}renderMusic();})}" type="button">${l}</button>`;
    const act=[MU.lk?'Mi piace':'',MU.sort!=='artista'?{recenti:'Aggiunte di recente',titolo:'Titolo',ascolti:'Più ascoltati',ultimi:'Ascoltati di recente'}[MU.sort]:'',MU.per!=='tutto'?(MUPER.find(x=>x[0]===MU.per)||[,''])[1]:'',MU.gen?((gens.find(g=>g.k===MU.gen)||{}).n||''):''].filter(Boolean);
    /* telefono: le tre righe di filtri si aprono dal pulsante «Filtri», che riassume quelli attivi */
    const bar=`<div class="mu-filts${MU.fopen?' open':''}"><button class="mf-c mu-ftog${act.length?' act':''}" type="button" aria-expanded="${!!MU.fopen}" data-ma="${A(()=>{MU.fopen=!MU.fopen;const f=$('#mu-body .mu-filts');if(f){f.classList.toggle('open',MU.fopen);f.querySelector('.mu-ftog').setAttribute('aria-expanded',String(MU.fopen));}})}"><svg><use href="#i-filt"/></svg>Filtri${act.length?`<em>${esc(act.join(' · '))}</em>`:''}</button><div class="mu-filt"><span class="mini">Mostra</span>${ch('lk','','Tutti')}${ch('lk','1',ico('heart')+'Solo Mi piace'+(L.size?` <small>${L.size}</small>`:''))}</div><div class="mu-filt"><span class="mini">Ordina</span>${ch('sort','artista','Artista')}${ch('sort','recenti','Aggiunte di recente')}${ch('sort','titolo','Titolo')}${ch('sort','ascolti','Più ascoltati')}${ch('sort','ultimi','Ascoltati di recente')}</div><div class="mu-filt"><span class="mini">Aggiunte</span>${MUPER.map(([v,l])=>ch('per',v,l)).join('')}</div>${gens.length>1?`<div class="mu-filt"><span class="mini">Genere</span>${ch('gen','','Tutti')}${gens.map(g=>ch('gen',g.k,esc(g.n))).join('')}</div>`:''}</div>`;
    html=bar+(list.length?rows(list,'all'):`<div class="mu-empty">${emptyBot('search')}${MU.lk?'Nessun brano con il cuore'+(MU.q||MU.gen||MU.per!=='tutto'?' tra quelli filtrati':'')+': tocca ♡ su una riga per aggiungerlo.':MU.per!=='tutto'?'Nessun brano aggiunto in questo periodo'+(MU.q?` per “${esc(MU.q)}”`:'')+'.':`Nessun brano per “${esc(MU.q)}”.`}${LOCAL&&MU.q?`<p style="margin:14px 0 0"><button class="btn pri sm" data-ma="${A(()=>dlFind(MU.q))}" type="button">${ico('search')}Cercala su YouTube</button></p>`:''}</div>`);}
  else if(MU.tab==='album'){const als=muAlbums(muFilter(MU.lib));html=als.length?`<div class="mu-grid">${als.slice(0,MU.limit).map(a=>albumCard(a,A)).join('')}</div>${als.length>MU.limit?`<button class="btn ghost mu-more" data-mg="1" type="button">Mostra altri ${Math.min(200,als.length-MU.limit)} album</button>`:''}`:'<div class="mu-empty">Nessun album.</div>';MU.alsNow=als;}
  else if(MU.tab==='artisti'){const ars=muArtists(muFilter(MU.lib));MU.arsNow=ars;html=`<div class="mu-list mu-art">${ars.slice(0,MU.limit).map(artBtn).join('')}</div>${ars.length>MU.limit?`<button class="btn ghost mu-more" data-mga="1" type="button">Mostra altri ${Math.min(200,ars.length-MU.limit)} artisti</button>`:''}`;}
  else{const pls=muPls(),rec=mRecent(),rad=muRadioSuggest(),fy=muForYou(),rt=rec.map(i=>MU.by[i]).filter(Boolean).slice(0,14);
    /* 17 dic: Home a scaffali come Spotify: «Fatti per te» e «Ascoltati di recente» in righe che scorrono di lato */
    html=(fy.length?`<section class="mu-shelf"><h3>Fatti per te <small>mix che cambiano ogni giorno</small></h3><div class="mu-row">${fy.map(m=>muFyCard(m,A)).join('')}</div></section>`:'')+
      (rt.length?`<section class="mu-shelf"><h3>Ascoltati di recente</h3><div class="mu-row">${rt.map((t,k)=>`<button class="mu-card" type="button" data-ma="${A(()=>{MU.shuffle=false;mPlayList(rt.map(x=>x.i),k,'Ascoltati di recente');})}">${mcv(t.cv)}<b>${esc(t.t)}</b><span>${esc(t.a)}</span></button>`).join('')}</div></section>`:'')+
      (rad.length?`<div class="mu-rad"><h3>${ico('shuffle')}Radio <small>un tocco e parte</small></h3><div class="mu-radl">${rad.map(r=>`<button class="mu-rc${r.kind==='genre'?' gen':''}" type="button" style="--c:${cc(esc(r.c||'#7a6cff'))}" data-ma="${A(()=>muRadioSeed(r.kind,r.key))}">${r.kind==='artist'?mcv(r.cv):`<span class="mcv mu-auto gn-cv" style="--c:${cc(esc(r.c||'#7a6cff'))}"><b>${esc(r.label)}</b></span>`}<span class="mu-rt"><b>${esc(r.label)}</b><small>${r.kind==='artist'?'Radio dell\'artista':'Radio del genere'}</small></span><i aria-hidden="true">▶</i></button>`).join('')}</div></div>`:'')+`${fy.length||rt.length?'<h3 class="mu-sh">Le tue raccolte</h3>':''}<div class="mu-grid">${[{id:'likes',name:'Mi piace',ids:[...L]},...(rec.length?[{id:'recent',name:'Ascoltati di recente',ids:rec}]:[]),...pls].map(pl=>{const tr=(pl.ids||[]).map(i=>MU.by[i]).filter(Boolean);
      return `<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'pl',id:pl.id};MU.limit=200;renderMusic();scrollTo(0,0);})}">${pl.id==='likes'?`<span class="mcv mu-auto mu-auto-likes">${ico('heart')}</span>`:mcv(cvId(tr))}<b>${esc(pl.name)}</b><span>${tr.length} ${plural(tr.length,'brano','brani')}</span></button>`;}).join('')}
      ${Object.entries(MUAUTO).map(([k,a])=>{const n=a.ids().length;if(!n&&(k==='dups'||k==='offline'||k==='risc'||k==='mese'))return'';return `<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'auto',id:k};MU.limit=200;renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto mu-auto-${k}">${ico({added:'plus',top:'star',never:'search',offline:'down',dups:'grid',risc:'repeat',mese:'heart'}[k])}</span><b>${a.name}</b><span>${n} ${plural(n,'brano','brani')}</span></button>`;}).join('')}
      ${LOCAL?(()=>{const al=(CACHE.music&&CACHE.music.get('alarm'))||{};return `<button class="mu-card" data-ma="${A(alarmModal)}"><span class="mcv mu-auto mu-auto-alarm">${ico('bell')}</span><b>Sveglia</b><span>${al.on?'Alle '+esc(al.ora||'07:00'):'Spenta'}</span></button>`;})():''}
      <button class="mu-card" data-ma="${A(()=>{MU.sel={k:'pulizia'};renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto mu-auto-stats">${ico('check')}</span><b>Pulizia</b><span>Doppioni, nomi, copertine</span></button>
      <button class="mu-card" data-ma="${A(()=>{MU.sel={k:'stats'};renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto mu-auto-stats">${ico('chart')}</span><b>Statistiche</b><span>Cosa ascolti di più</span></button>
      ${muGenres(MU.lib).filter(g=>g.tr.length>=2).map(g=>`<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'genre',id:g.k};MU.limit=200;renderMusic();scrollTo(0,0);})}"><span class="mcv mu-auto gn-cv" style="--c:${cc(esc(g.c))}"><b>${esc(g.n)}</b></span><b>${esc(g.n)}</b><span>${g.tr.length} ${plural(g.tr.length,'brano','brani')}</span></button>`).join('')}
      <button class="mu-card" data-ma="${A(()=>plNew())}"><span class="mcv" style="background:var(--p2)">${ico('plus')}</span><b>Nuova playlist</b><span>Crea una raccolta</span></button>
      ${Object.keys(muDeleted()).length?`<button class="mu-card" data-ma="${A(()=>{MU.sel={k:'trash'};renderMusic();scrollTo(0,0);})}"><span class="mcv" style="background:var(--p2)">${ico('trash')}</span><b>Cestino</b><span>${Object.keys(muDeleted()).length} eliminati</span></button>`:''}</div>`;}
  body.innerHTML=html;muCovers(body);
  /* artisti: prima se ne vedevano solo i primi 200 e gli altri si trovavano solo cercando; ora si aggiungono scorrendo */
  const moreArts=btn=>{const g=btn.previousElementSibling,ars=MU.arsNow||[];if(!g||!g.classList.contains('mu-art'))return;const n=g.children.length,add=ars.slice(n,n+200);
    g.insertAdjacentHTML('beforeend',add.map(artBtn).join(''));MU.limit=Math.max(MU.limit,n+add.length);muCovers(g);const left=ars.length-n-add.length;if(left<=0)btn.remove();else btn.textContent=`Mostra altri ${Math.min(200,left)} artisti`;};
  body.querySelectorAll('.mu-more[data-mga]').forEach(btn=>{btn.onclick=()=>moreArts(btn);if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(!btn.isConnected){io.disconnect();return;}if(es.some(e=>e.isIntersecting))requestAnimationFrame(()=>moreArts(btn));},{rootMargin:'600px 0px'});io.observe(btn);}});
  /* album: stessa idea dei brani, schede aggiunte in fondo alla griglia */
  const moreCards=btn=>{const g=btn.previousElementSibling,als=MU.alsNow||[];if(!g||!g.classList.contains('mu-grid'))return;const n=g.children.length,add=als.slice(n,n+200);
    g.insertAdjacentHTML('beforeend',add.map(a=>albumCard(a,A)).join(''));MU.limit=Math.max(MU.limit,n+add.length);muCovers(g);const left=als.length-n-add.length;if(left<=0)btn.remove();else btn.textContent=`Mostra altri ${Math.min(200,left)} album`;};
  body.querySelectorAll('.mu-more[data-mg]').forEach(btn=>{btn.onclick=()=>moreCards(btn);if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(!btn.isConnected){io.disconnect();return;}if(es.some(e=>e.isIntersecting))requestAnimationFrame(()=>moreCards(btn));},{rootMargin:'600px 0px'});io.observe(btn);}});
  body.querySelectorAll('.mu-more[data-mm]').forEach(btn=>{btn.onclick=()=>moreRows(btn);if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(!btn.isConnected){io.disconnect();return;}if(es.some(e=>e.isIntersecting))requestAnimationFrame(()=>moreRows(btn));},{rootMargin:'600px 0px'});io.observe(btn);}});
}
function albumCard(a,A,inArt){const ids=a.tr.map(t=>t.i);return `<div class="mu-card" role="button" tabindex="0" data-ma="${A(()=>{MU.sel={k:'album',id:a.k};MU.limit=200;renderMusic();scrollTo(0,0);})}">${mcv(a.cv)}<b>${esc(a.al)}</b><span>${inArt?esc(a.single?a.tr.length+' '+plural(a.tr.length,'brano','brani'):a.tipo||'Album'):esc(a.a)}${a.y?' · '+esc(a.y):''}</span>${muOnline()?`<button class="mu-fab" type="button" aria-label="Riproduci ${esc(a.al)}" data-ma="${A(()=>{MU.shuffle=false;mPlayList(ids,0,a.al);})}"><svg><use href="#i-mplay"/></svg></button>`:''}</div>`;}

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
    else if(m==='album'){const g=muAlbumOf(t);MU.sel={k:'album',id:g?g.k:''};MU.limit=200;location.hash='#musica';renderMusic();scrollTo(0,0);mClose();}
    else if(m==='artist'){const ak=artMain(t.a).toLowerCase(),x=muArtists(MU.lib).find(y=>y.a.toLowerCase()===ak);MU.sel={k:'artist',id:x?x.a:artMain(t.a)};MU.limit=200;location.hash='#musica';renderMusic();scrollTo(0,0);mClose();}});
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
  const pm={...(p.pm||{})};pm[mo]={...(pm[mo]||{})};const wkK=isoDay(ftMonday()),pw={...(p.pw||{})};pw[wkK]={...(pw[wkK]||{})}; // 17 dic: ascolti della settimana per «La tua settimana» // 16 dic: ascolti per brano nel mese, per «Preferite del mese» (tengo 3 mesi)
  for(const[id,n]of Object.entries(q)){const o=ids[id]||[0,0];ids[id]=[o[0]+n,Date.now()];days[today]=(days[today]||0)+n;const t=MU.by[id];if(t){const a=(t.aa||t.a||'').trim()||'Artista sconosciuto';art[a]=(art[a]||0)+n;}
    const g=muGenre(id);if(g)gm[mo][g]=(gm[mo][g]||0)+n;pm[mo][id]=(pm[mo][id]||0)+n;pw[wkK][id]=(pw[wkK][id]||0)+n;}
  const keep=Object.keys(days).sort().slice(-800);const d2={};keep.forEach(k=>d2[k]=days[k]);
  const gk=Object.keys(gm).sort().slice(-36),gm2={};gk.forEach(k=>gm2[k]=gm[k]);
  const pk=Object.keys(pm).sort().slice(-3),pm2={};pk.forEach(k=>pm2[k]=pm[k]);
  const wq=Object.keys(pw).sort().slice(-3),pw2={};wq.forEach(k=>pw2[k]=pw[k]);
  await put('music/plays',{ids,days:d2,art,gm:gm2,pm:pm2,pw:pw2,upd:Date.now()});}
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
const GEN_DEF=[['trap','Trap e drill','#8b5cf6'],['hiphop','Hip hop e rap','#4d8dff'],['metal','Metal','#b0b0b8'],['punk','Punk','#ff7a2e'],['house','House e techno','#00e5b0'],['elettronica','Elettronica e dance','#22d3ee'],['lofi','Lo-fi e chill','#94a3b8'],['latin','Latin e reggaeton','#ffd23f'],['reggae','Reggae','var(--cpg)'],['rnb','R&B e soul','#c084fc'],['jazz','Jazz e blues','#e0a458'],['classica','Classica','#f5f5f7'],['colonne','Colonne sonore','#7dd3fc'],['cantautori','Cantautori','#fb7185'],['folk','Folk e country','#a3e635'],['indie','Indie e alternative','var(--og)'],['rock','Rock','#ff2d55'],['pop','Pop','#ff4fd8']].map(([k,n,c])=>({k,n,c}));
const gDoc=()=>((CACHE.music&&CACHE.music.get('generi'))||{});
const gFams=()=>{const f=gDoc().fam;return Array.isArray(f)&&f.length?f:GEN_DEF;};
const gFam=k=>gFams().find(f=>f.k===k)||{k,n:k||'Senza genere',c:'#55555c'};
const muGenre=id=>(gDoc().ids||{})[id]||'';
try{MU.gen=localStorage.getItem('capri-mu-gen')||'';MU.lk=localStorage.getItem('capri-mu-lk')||'';}catch(e){MU.gen='';MU.lk='';}
/* brani per genere, dal più numeroso */
function muGenres(list){const m=new Map();for(const t of list){const g=muGenre(t.i);if(!g)continue;if(!m.has(g))m.set(g,[]);m.get(g).push(t);}
  return [...m].map(([k,tr])=>({...gFam(k),tr})).sort((a,b)=>b.tr.length-a.tr.length);}
/* scegli il genere a mano per un artista o un brano (vuoto = torna automatico) */
function genrePick({artista,id,title,cur}){
  openModal(`<div class="mh"><h2>Genere</h2><button class="x" data-close aria-label="Chiudi">×</button></div><p class="mini" style="margin-top:0">${esc(title||'')}${artista?' · vale per tutti i suoi brani':''}</p>
    <div class="gn-pick">${gFams().map(f=>`<button class="btn${f.k===cur?' on':''}" data-gk="${esc(f.k)}" type="button" style="--c:${cc(esc(f.c))}"><i></i>${esc(f.n)}</button>`).join('')}</div>
    <div class="mf"><button class="btn ghost" data-gk="" type="button">Torna automatico</button><span class="sp"></span><button class="btn pri" data-close type="button">Chiudi</button></div>`);
  DLG.querySelectorAll('[data-gk]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await dlApi('POST','api/generi',{artista,id,g:b.dataset.gk});closeModal();toast(b.dataset.gk?'Genere: '+gFam(b.dataset.gk).n:'Genere di nuovo automatico','ok');}catch(e){toast(errMsg(e),'err');b.disabled=false;}});}
const MUAUTO={
  added:{name:'Aggiunte di recente',kick:'Ultimi 30 giorni',ids:()=>MU.lib.filter(t=>(+t.m||0)>=Date.now()/1000-30*86400).sort((a,b)=>(+b.m||0)-(+a.m||0)).map(t=>t.i)},
  top:{name:'Più ascoltate',kick:'Le tue preferite di sempre',ids:()=>{const p=mPlays().ids||{};return Object.keys(p).filter(i=>MU.by[i]).sort((a,b)=>p[b][0]-p[a][0]||p[b][1]-p[a][1]).slice(0,100);}},
  never:{name:'Mai ascoltate',kick:'Da scoprire',ids:()=>{const p=mPlays().ids||{};return MU.lib.filter(t=>!p[t.i]).map(t=>t.i);}},
  offline:{name:'Sul telefono',kick:'Si sentono anche senza tablet',ids:()=>[...OFF.ids()].filter(i=>MU.by[i])},
  dups:{name:'Doppioni',kick:'Stesso titolo e artista',ids:()=>muDups().flat()},
  /* 16 dic: brani che ascoltavi tanto e che non suoni da più di due mesi */
  risc:{name:'Riscoperte',kick:'Ti piacevano tanto, poi le hai lasciate',ids:()=>{const p=mPlays().ids||{},cut=Date.now()-60*864e5;return Object.keys(p).filter(i=>MU.by[i]&&p[i][0]>=4&&(p[i][1]||0)<cut).sort((a,b)=>p[b][0]-p[a][0]).slice(0,100);}},
  /* 16 dic: le più ascoltate di questo mese (all'inizio del mese conta anche il mese prima) */
  mese:{name:'Preferite del mese',kick:'Quello che ascolti di più adesso',ids:()=>{const pm=mPlays().pm||{},mo=isoDay().slice(0,7),ks=Object.keys(pm).sort(),c={...(pm[mo]||{})};
    if(Object.keys(c).length<15){const pr=ks.filter(k=>k<mo).pop();if(pr)for(const[i,n]of Object.entries(pm[pr]))c[i]=(c[i]||0)+n*.5;}
    return Object.keys(c).filter(i=>MU.by[i]&&c[i]>=2).sort((a,b)=>c[b]-c[a]).slice(0,50);}},
};
const dupKey=t=>norm(String(t.aa||t.a||''))+'|'+norm(String(t.t||'')).replace(/\s*[\(\[][^\)\]]*(official|audio|video|lyrics?|testo|remaster|hd|hq|4k)[^\)\]]*[\)\]]/gi,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function muDups(){const g={};for(const t of MU.lib){const k=dupKey(t);(g[k]=g[k]||[]).push(t);}return Object.values(g).filter(x=>x.length>1).map(x=>x.sort((a,b)=>(+b.s||0)-(+a.s||0)).map(t=>t.i));}
/* 16 dic: radio da un artista (due brani suoi, uno di artisti dello stesso genere) o da un genere intero.
   Più ascolti un brano, più facilmente esce; l'ordine è casuale ogni volta. Finita, continua la riproduzione automatica. */
function muRadioSeed(kind,key){const p=mPlays().ids||{},w=i=>Math.random()*(1+Math.log1p((p[i]||[0])[0])*.35),ord=a=>[...new Set(a)].map(i=>[w(i),i]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
  let list=[],label='';
  if(kind==='artist'){const a=norm(key),mine=MU.lib.filter(t=>norm(t.aa||t.a||'')===a);if(!mine.length){toast('Nessun brano di questo artista','err');return;}
    const gs=new Set(mine.map(t=>muGenre(t.i)).filter(Boolean)),sim=MU.lib.filter(t=>norm(t.aa||t.a||'')!==a&&gs.has(muGenre(t.i)));
    const A1=ord(mine.map(t=>t.i)),B1=ord(sim.map(t=>t.i));let i=0,j=0;while(list.length<60&&(i<A1.length||j<B1.length)){if(i<A1.length)list.push(A1[i++]);if(i<A1.length&&list.length<60)list.push(A1[i++]);if(j<B1.length&&list.length<60)list.push(B1[j++]);}
    label='Radio di '+key;}
  else{const g=muGenres(MU.lib).find(x=>x.k===key);if(!g||!g.tr.length){toast('Nessun brano di questo genere','err');return;}
    const o=ord(g.tr.map(t=>t.i)),by=id=>norm((MU.by[id]||{}).aa||(MU.by[id]||{}).a||'');
    /* mai due brani dello stesso artista di fila, se si può evitare */
    const rest=o.slice(0,80);while(rest.length&&list.length<60){const k=rest.findIndex(id=>!list.length||by(id)!==by(list[list.length-1]));list.push(rest.splice(k<0?0:k,1)[0]);}
    label='Radio '+g.n;}
  MU.shuffle=false;mPlayList(list,0,label);toast(label+': '+list.length+' brani','ok');}
/* le radio proposte in Musica: gli artisti e i generi che ascolti di più (se non ci sono ascolti, i più presenti in libreria) */
function muRadioSuggest(){const pl=mPlays(),art=pl.art||{},out=[],seen=new Set();
  const arts=muArtists(MU.lib).filter(x=>x.a&&x.a!=='Artista sconosciuto'&&x.tr.length>=3);
  arts.map(x=>[x,(art[x.a]||0)*10+x.tr.length]).sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([x])=>{out.push({kind:'artist',key:x.a,label:x.a,cv:x.cv});});
  const gsum={};for(const m of Object.values(pl.gm||{}))for(const[g,n]of Object.entries(m))gsum[g]=(gsum[g]||0)+n;
  const gs=muGenres(MU.lib).filter(g=>g.tr.length>=5);
  gs.map(g=>[g,(gsum[g.k]||0)*10+g.tr.length]).sort((a,b)=>b[1]-a[1]).forEach(([g])=>{const n=g.n;if(seen.has(n)||out.filter(x=>x.kind==='genre').length>=4)return;seen.add(n);out.push({kind:'genre',key:g.k,label:n,c:g.c});});
  return out;}
/* 17 dic: «Fatti per te» come i Daily Mix e le Scoperte della settimana di Spotify, ma solo con la libreria e gli ascolti di Capri.
   Il caso è «a seme» (giorno o settimana): la stessa mattina il mix resta uguale, il giorno dopo cambia. */
function muRng(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const muWeek=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return isoDay(d);}; // lunedì della settimana
function muForYou(){const key=isoDay()+'|'+MU.lib.length+'|'+!!mPlays().ids+'|'+Object.keys(gDoc().ids||{}).length; // stabile per tutto il giorno, anche mentre ascoltiif(MU._fy&&MU._fy.k===key)return MU._fy.v;
  const p=mPlays().ids||{},n=i=>(p[i]||[0])[0],art=t=>norm(t.aa||t.a||''),out=[];
  /* mai due brani dello stesso artista di fila, se si può evitare */
  const spread=ids=>{const rest=ids.slice(),r=[];while(rest.length){const k=rest.findIndex(id=>!r.length||art(MU.by[id])!==art(MU.by[r[r.length-1]]));r.push(rest.splice(k<0?0:k,1)[0]);}return r;};
  const names=tr=>{const c={};tr.forEach(t=>{const a=(t.aa||t.a||'').trim();if(a&&a!=='Artista sconosciuto')c[a]=(c[a]||0)+n(t.i)+1;});const a=Object.keys(c).sort((x,y)=>c[y]-c[x]);return a.length>2?a.slice(0,2).join(', ')+' e altri':a.join(' e ');};
  /* un mix: 2/3 brani che ascolti già (più ascolti = più probabile), 1/3 dello stesso gruppo che suoni poco o mai */
  const mix=(tr,rnd)=>{const fav=tr.filter(t=>n(t.i)>0).map(t=>[rnd()*(1+Math.log1p(n(t.i))),t.i]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]),
      fresh=tr.filter(t=>n(t.i)<=1).map(t=>[rnd(),t.i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(i=>!fav.slice(0,34).includes(i));
    const r=[];let i=0,j=0;while(r.length<50&&(i<fav.length||j<fresh.length)){for(let k=0;k<2&&i<fav.length&&r.length<50;k++)r.push(fav[i++]);if(j<fresh.length&&r.length<50)r.push(fresh[j++]);}
    return spread(r);};
  const day=muRng('mix'+isoDay());
  /* gruppi: i generi che ascolti di più; senza generi, gli artisti più ascoltati con i brani aggiunti nello stesso periodo */
  const gsum={};for(const m of Object.values(mPlays().gm||{}))for(const[g,v]of Object.entries(m))gsum[g]=(gsum[g]||0)+v;
  const gs=muGenres(MU.lib).filter(g=>g.tr.length>=8).sort((a,b)=>((gsum[b.k]||0)*10+b.tr.length)-((gsum[a.k]||0)*10+a.tr.length)).slice(0,4);
  if(gs.length>=2)gs.forEach(g=>out.push({id:'mix'+out.length,kind:'mix',tag:g.n,c:g.c,ids:mix(g.tr,day)}));
  else{const A=mPlays().art||{};muArtists(MU.lib).filter(x=>x.a&&x.a!=='Artista sconosciuto'&&x.tr.length>=3).sort((a,b)=>((A[b.a]||0)*10+b.tr.length)-((A[a.a]||0)*10+a.tr.length)).slice(0,4).forEach(x=>{
      const ms=x.tr.map(t=>+t.m||0),lo=Math.min(...ms)-60*86400,hi=Math.max(...ms)+60*86400,mine=new Set(x.tr.map(t=>t.i));
      const near=MU.lib.filter(t=>!mine.has(t.i)&&(+t.m||0)>=lo&&(+t.m||0)<=hi);out.push({id:'mix'+out.length,kind:'mix',tag:x.a,c:'',ids:mix([...x.tr,...near.slice(0,120)],day)});});}
  out.forEach((m,k)=>{m.name='Mix giornaliero '+(k+1);m.sub=names(m.ids.slice(0,25).map(i=>MU.by[i]).filter(Boolean));});
  /* Scoperte della settimana: brani mai (o una volta sola) ascoltati, prima quelli dei generi e degli artisti che ti piacciono */
  const wk=muRng('scopri'+muWeek()),gw={},aw=mPlays().art||{},gt=Object.values(gsum).reduce((a,b)=>a+b,0)||1;for(const[g,v]of Object.entries(gsum))gw[g]=v/gt;
  const cand=MU.lib.filter(t=>n(t.i)<=1&&!(MU.bad&&MU.bad.has(t.i)));
  const sc=cand.map(t=>[wk()*(1+(gw[muGenre(t.i)]||0)*3+((aw[(t.aa||t.a||'').trim()]||0)>0?.8:0))-n(t.i)*.3,t.i]).sort((a,b)=>b[0]-a[0]).slice(0,30).map(x=>x[1]);
  if(sc.length>=5)out.push({id:'scopri',kind:'scopri',name:'Scoperte della settimana',tag:'Si rinnova il lunedì',c:'',ids:spread(sc),sub:'Brani tuoi che non ascolti quasi mai'});
  MU._fy={k:key,v:out};return out;}
function muFyCard(m,A){const tr=m.ids.map(i=>MU.by[i]).filter(Boolean);
  return `<button class="mu-card mu-fy" type="button" data-ma="${A(()=>{MU.sel={k:'fy',id:m.id};MU.limit=200;renderMusic();scrollTo(0,0);})}"><span class="mcv mu-mix${m.kind==='scopri'?' sc':''}"${m.c?` style="--c:${cc(esc(m.c))}"`:''}>${mcv(cvId(tr))}<i>${m.kind==='scopri'?ico('search'):esc(m.name.replace(/\D+/g,''))}</i><em>${esc(m.kind==='scopri'?'Scoperte':m.tag)}</em></span><b>${esc(m.name)}</b><span>${esc(m.sub||'')}</span></button>`;}
/* radio: parte da un brano e continua con lo stesso artista, lo stesso album e quelli aggiunti nello stesso periodo */
function muRadio(id){const s0=MU.by[id];if(!s0)return;const art=norm(s0.aa||s0.a||''),al=norm(s0.al||''),m=+s0.m||0,p=mPlays().ids||{};
  const score=t=>(norm(t.aa||t.a||'')===art?5:0)+(al&&norm(t.al||'')===al?3:0)+(Math.abs((+t.m||0)-m)<45*86400?2:0)+((p[t.i]||[0])[0]>2?1:0)+Math.random()*2.5;
  const pool=MU.lib.filter(t=>t.i!==id).map(t=>[score(t),t.i]).sort((a,b)=>b[0]-a[0]).slice(0,60).map(x=>x[1]);
  MU.shuffle=false;mPlayList([id,...shuffleArr(pool.slice(0,15)),...shuffleArr(pool.slice(15))],0,'Radio da «'+s0.t+'»');}
/* riproduzione automatica (come Spotify): finita la coda, aggiungo brani simili all'ultimo ascoltato (stesso punteggio della radio),
   evitando quelli suonati da poco. Si spegne dalla coda (localStorage capri-mu-auto = off). */
const muAutoOn=()=>{try{return localStorage.getItem('capri-mu-auto')!=='off';}catch(e){return true;}};
function mAutoMore(){const id=MU.queue[MU.qi],s0=MU.by[id];if(!s0||!MU.lib.length)return false;const recent=new Set(MU.queue.slice(-150));
  const art=norm(s0.aa||s0.a||''),al=norm(s0.al||''),m=+s0.m||0,p=mPlays().ids||{};
  const score=t=>(norm(t.aa||t.a||'')===art?5:0)+(al&&norm(t.al||'')===al?3:0)+(Math.abs((+t.m||0)-m)<45*86400?2:0)+((p[t.i]||[0])[0]>2?1:0)+Math.random()*2.5;
  const pool=MU.lib.filter(t=>!recent.has(t.i)&&!(MU.bad&&MU.bad.has(t.i))).map(t=>[score(t),t.i]).sort((a,b)=>b[0]-a[0]).slice(0,40).map(x=>x[1]);
  if(!pool.length)return false;const add=shuffleArr(pool).slice(0,20);MU.queue.push(...add);if(MU.orig)MU.orig.push(...add);MU.from='Simili a «'+s0.t+'»';return true;}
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
      ${partyIsMine()?'<p class="mini" style="text-align:center">Le canzoni chieste finiscono nella coda di <b>questo dispositivo</b>, una dopo l\'altra dopo quella che suona.</p>':'<p class="mini" style="text-align:center;color:var(--cpp)">La musica della festa suona su un altro dispositivo. Per farla suonare qui, spegni e riaccendi la festa da questo.</p>'}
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
    <p class="gn-love">Il genere che ascolti di più è <b style="color:${cc(esc(gFam(top[0][0]).c))}">${esc(gFam(top[0][0]).n)}</b>: ${pct(top[0][1])}% dei tuoi ascolti.</p>
    ${top.slice(0,8).map(([g,n])=>`<div class="ms-a"><span>${esc(gFam(g).n)}</span><i style="width:${n/mx*100}%;background:${cc(esc(gFam(g).c))}"></i><b>${pct(n)}%</b></div>`).join('')}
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
  if(!tot)return `<div class="mu-empty">${emptyBot()}<b>Ancora nessun ascolto</b>Capri conta un brano dopo 30 secondi di ascolto. Torna qui tra qualche giorno.</div>`;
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
  /* 20 dic: il tocco su ▶ ripara davvero. Prima, in attesa della rete o con il brano «in riproduzione» ma muto (collegamento morto),
     ▶ chiedeva solo al browser di continuare sulla stessa connessione e bisognava chiudere e riaprire l'app. Ora riapro il brano dal punto giusto. */
  if(REC.on){const pos=REC.pos||MU.lastPos||0;recStop();mLoad(true,pos);mWatch();return;}
  if(mStuck()){mLoad(true,MU.lastPos||AU.currentTime||0);mWatch();return;}
  if(!AU.src||AU.error||(AU.paused&&(Date.now()-(MU.loadedAt||0)>4*3600e3||AU.readyState<2))){mLoad(true,AU.src&&!AU.error?AU.currentTime:(MU.lastPos||MU.restorePos||0));MU.restorePos=0;return;}
  if(AU.paused){const p=AU.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='NotAllowedError')muTapToPlay();else mLoad(true,AU.currentTime);});mWatch();}else AU.pause();}
/* il brano avanza davvero? MU.progAt = ultima volta che il tempo è andato avanti */
function mStuck(){return !!(MU.loadedId&&!AU.paused&&Date.now()-(MU.progAt||0)>5000&&Date.now()-(MU.loadedAt||0)>5000);}
/* dopo un ▶ (o un salto di brano): se entro 8 s non suona niente, riapro il brano dallo stesso punto invece di restare muto */
function mWatch(){clearTimeout(MU.wT);const id=MU.loadedId;MU.wT=setTimeout(()=>{if(MU.loadedId===id&&!REC.on&&mStuck()&&document.visibilityState==='visible')mLoad(true,MU.lastPos||0);},8000);}
function mNext(auto){if(!MU.queue.length)return;
  if(auto&&MU.repeat==='one'){AU.currentTime=0;AU.play().catch(()=>{});return;}
  if(auto&&MU.bad&&MU.bad.size){let j=MU.qi+1;while(j<MU.queue.length&&MU.bad.has(MU.queue[j]))j++;if(j<MU.queue.length&&j>MU.qi+1){MU.qi=j-1;}}
  if(MU.qi<MU.queue.length-1)MU.qi++;else if(MU.repeat==='all'||!auto){MU.qi=0;MU.uqEnd=-1;}else if(muAutoOn()&&mAutoMore()){MU.qi++;toast('Fine della coda: continuo con brani simili','ok');}else{AU.pause();AU.currentTime=0;mUI();return;}
  mLoad(true);mWatch();}
function mPrev(){if(AU.currentTime>3){AU.currentTime=0;return;}if(MU.qi>0)MU.qi--;else if(MU.repeat==='all')MU.qi=MU.queue.length-1;mLoad(true);}
function mShuffle(){MU.shuffle=!MU.shuffle;const cur=MU.queue[MU.qi];
  if(MU.queue.length){const n=uqN(),uq=MU.queue.slice(MU.qi+1,MU.qi+1+n);
    if(MU.shuffle){const rest=MU.queue.slice(MU.qi+1+n).concat(MU.queue.slice(0,MU.qi));MU.queue=[cur,...uq,...shuffleArr(rest)];MU.qi=0;}
    else{const base=MU.orig.slice();for(const x of uq){const k=base.indexOf(x);if(k>=0)base.splice(k,1);}const ci=Math.max(0,base.indexOf(cur));MU.queue=base.slice(0,ci+1).concat(uq,base.slice(ci+1));MU.qi=ci;}
    MU.uqEnd=n?MU.qi+n:-1;}
  mSave();mUI();if(!$('#mpf-q').hidden)mQueue();toast(MU.shuffle?'Casuale attivo':'Casuale spento','ok');}
function mRepeat(){MU.repeat=MU.repeat==='off'?'all':MU.repeat==='all'?'one':'off';mSave();mUI();toast(MU.repeat==='off'?'Ripetizione spenta':MU.repeat==='all'?'Ripeti la coda':'Ripeti il brano','ok');}
/* 22 dic: code oltre 2000 brani: salvo i 2000 intorno a quello in corso. Prima salvavo i primi 2000 e, più avanti nell'elenco, riaprendo Capri ▶ non faceva niente */
function mSave(){try{const w=(l,i)=>l.length>2000?Math.max(0,Math.min(i-200,l.length-2000)):0,a=w(MU.queue,MU.qi),o=w(MU.orig,MU.orig.length>2000?MU.orig.indexOf(MU.queue[MU.qi]):0);
  localStorage.setItem('capri-mstate',JSON.stringify({queue:MU.queue.slice(a,a+2000),orig:MU.orig.slice(o,o+2000),qi:MU.qi-a,uqEnd:Math.max(-1,(MU.uqEnd??-1)-a),pos:Math.floor(AU.currentTime||0),shuffle:MU.shuffle,repeat:MU.repeat,from:MU.from,vol:AU.volume}));}catch(e){}}
try{const st=JSON.parse(localStorage.getItem('capri-mstate')||'null');if(st&&Array.isArray(st.queue)){Object.assign(MU,{queue:st.queue,orig:st.orig||st.queue,qi:st.qi??-1,uqEnd:st.uqEnd??-1,shuffle:!!st.shuffle,repeat:st.repeat||'off',from:st.from||''});MU.restorePos=st.pos||0;if(st.vol!=null)AU.volume=st.vol;}}catch(e){}
function mSession(t){if(!('mediaSession' in navigator))return;mSessionActions();try{const cu=t.cv?muCvUrl(t.cv,480):'';
  navigator.mediaSession.metadata=new MediaMetadata({title:t.t,artist:t.a,album:t.al||'',artwork:cu?[{src:cu,sizes:'512x512',type:'image/jpeg'}]:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});
  /* 16 dic: la vignetta (canvas 512×512 + PNG) costava decine di ms proprio tra il tocco e il primo suono: la disegno dopo che il brano è partito */
  if(!cu){const go=()=>{if(MU.queue[MU.qi]!==t.i)return;mArt(t).then(u=>{if(u&&MU.queue[MU.qi]===t.i)navigator.mediaSession.metadata=new MediaMetadata({title:t.t,artist:t.a,album:t.al||'',artwork:[{src:u,sizes:'512x512',type:'image/png'}]});}).catch(()=>{});};
    if(ARTC.has(t.i)||(!AU.paused&&AU.readyState>=3))go();else AU.addEventListener('playing',()=>setTimeout(go,200),{once:true});}}catch(e){}}
/* copertina per la schermata di blocco dei brani senza copertina: la stessa vignetta del lettore (cvPanel) disegnata su un canvas 512×512.
   Colori fissi del tema chiaro (la schermata di blocco non conosce il nostro tema); ultime 8 tenute in memoria come blob: */
const ARTC=new Map();
function mArt(t){if(ARTC.has(t.i))return Promise.resolve(ARTC.get(t.i));
  return new Promise(res=>{try{const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
    g.fillStyle='#ebe7de';g.fillRect(0,0,S,S);
    g.fillStyle='rgba(29,28,26,.14)';for(let y=4;y<S;y+=9)for(let x=(y/9|0)%2?8:4;x<S;x+=9){g.beginPath();g.arc(x,y,1.6,0,7);g.fill();}
    g.strokeStyle='#1d1c1a';g.lineWidth=3;g.lineJoin='round';g.lineCap='round';
    // periferia: case e pali in fondo
    g.fillStyle='#ebe7de';let x=-10;const hs=[70,110,58,140,84,62,120,76];let k=0;while(x<S){const w=48+(k*37%40),h=hs[k%hs.length];g.fillRect(x,S-h,w,h);g.strokeRect(x,S-h,w,h);
      for(let wy=S-h+16;wy<S-18;wy+=26)for(let wx=x+10;wx<x+w-14;wx+=18)g.strokeRect(wx,wy,8,10);x+=w+6+(k*13%18);k++;}
    g.beginPath();g.moveTo(0,S-150);g.quadraticCurveTo(S/2,S-128,S,S-152);g.lineWidth=1.6;g.stroke();g.lineWidth=3;
    // luna gialla
    g.save();g.translate(S*.75,S*.6);g.rotate(-.25);g.beginPath();g.arc(0,0,50,0,Math.PI*2);g.arc(23,-13,43,0,Math.PI*2,true);g.fillStyle='#f0c229';g.fill('evenodd');
    g.beginPath();g.arc(0,0,50,.9,5.4);g.stroke();g.restore();
    // didascalia
    const fit=(txt,max,font)=>{g.font=font;const w=txt.split(' '),L=[];let cur='';for(const v of w){const tt=cur?cur+' '+v:v;if(g.measureText(tt).width>max&&cur){L.push(cur);cur=v;}else cur=tt;}if(cur)L.push(cur);return L.slice(0,3);};
    const tl=fit(t.t||'',300,'700 38px "DM Sans",sans-serif'),al=(t.a||'').slice(0,40),bh=24+tl.length*46+(al?52:0);
    g.save();g.translate(40,40);g.rotate(.012);g.fillStyle='#1d1c1a';g.fillRect(7,7,350,bh);g.fillStyle='#faf8f3';g.fillRect(0,0,350,bh);g.strokeRect(0,0,350,bh);
    g.fillStyle='#1d1c1a';g.font='700 38px "DM Sans",sans-serif';tl.forEach((l,i)=>g.fillText(l,22,58+i*46));
    if(al){g.font='26px "DM Sans",sans-serif';g.fillStyle='#5f5b53';g.fillText(al,22,58+tl.length*46+4);}g.restore();
    c.toBlob(b=>{if(!b)return res('');const u=URL.createObjectURL(b);ARTC.set(t.i,u);if(ARTC.size>8){const [k0,u0]=ARTC.entries().next().value;ARTC.delete(k0);URL.revokeObjectURL(u0);}res(u);},'image/png');}catch(e){res('');}});}
/* iPhone a volte dimentica i gestori quando cambia brano: li registro di nuovo a ogni brano (vedi mSession) */
function mSessionActions(){if(!('mediaSession' in navigator))return;const ms=navigator.mediaSession,set=(a,f)=>{try{ms.setActionHandler(a,f);}catch(e){}};
  set('play',()=>{/* dal blocco schermo: riprendi subito lo stesso brano, senza passare da mToggle (che a volte ricarica) */if(AU.src&&!AU.error&&AU.paused){const p=AU.play();if(p&&p.catch)p.catch(()=>mToggle());}else if(AU.paused)mToggle();});set('pause',()=>{if(!AU.paused)AU.pause();});set('stop',()=>{AU.pause();});set('nexttrack',()=>mNext());set('previoustrack',()=>mPrev());
  set('seekto',d=>{if(d.seekTime!=null)AU.currentTime=d.seekTime;});/* niente ±10 s: con questi gestori iPhone e Android mostrano i salti di 10 secondi al posto di «brano precedente/successivo» */
  set('seekbackward',null);set('seekforward',null);}
mSessionActions();AU.addEventListener('playing',mSessionActions);
const icoUse=(el,name)=>{const u=el&&el.querySelector('use');if(u)u.setAttribute('href','#'+name);};
$('#mpf-sleep').onclick=()=>sleepModal();
window.capriTest=()=>({NKF,NKL,NKS,nk,muForYou,muSetLib,muLikes,CACHE,qNew,qMove,qAdd,qBooks,LAZY,AU,MU,MUAUTO,muRadioSuggest,muRadioSeed,mPlays,mCountFlush,muRadio,sleepSet,OFF,MSEL,DL,dlPlSync,muPls,mArt,ftGet,ftSave,isoDay,SKY,skySet,skyKind,OS,osDraw}); /* per le prove automatiche */
setInterval(()=>{const e=$('#mpf-sl');if(!e)return;e.textContent=SLEEP.eot?'fine':SLEEP.end?Math.max(1,Math.ceil((SLEEP.end-Date.now())/60000))+'′':'';},10000);
/* sfondo del lettore grande: la copertina ridotta a 8×8 pixel in un canvas e poi allargata dal browser è già «sfocata»
   (sfumature morbide) senza il filtro blur(50px) a tutto schermo, che sui telefoni costava centinaia di millisecondi all'apertura */
let MBG=0,MBGOFF=null;
/* MBGOFF: lo sfondo è nascosto dal tema (lettore «vignetta»); lo chiedo una volta sola: getComputedStyle a ogni brano obbligava a ricalcolare gli stili della pagina */
function mBg(cv){const bg=$('#mpf-bg'),k=++MBG;if(MBGOFF===null)MBGOFF=getComputedStyle(bg).display==='none';if(!cv||MBGOFF){if(bg.style.backgroundImage!=='none')bg.style.backgroundImage='none';return;} // lettore «vignetta»: sfondo di carta, niente colore della copertina
  const u=muCvUrl(cv,160),im=new Image();im.decoding='async';
  im.onload=()=>{if(k!==MBG)return;try{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext("2d");x.drawImage(im,0,0,8,8);
    const d=x.getImageData(0,0,8,8),p=d.data;for(let i=0;i<p.length;i+=4){const m=(p[i]+p[i+1]+p[i+2])/3;for(let j=0;j<3;j++)p[i+j]=Math.max(0,Math.min(255,(m+(p[i+j]-m)*1.5)*.5));}
    x.putImageData(d,0,0);bg.classList.add('cnv');bg.style.backgroundImage=`url(${c.toDataURL()})`;}
    catch(e){bg.classList.remove('cnv');bg.style.backgroundImage=`url("${u}")`;}};
  im.onerror=()=>{if(k===MBG)bg.style.backgroundImage='none';};im.src=u;}
const NKRE=/rock|metal|punk|dance|elettr|electr|techno|house|hip|rap|drum|edm|trap|reggaeton|ska|funk|disco/i;
function mUI(){
  const id=MU.queue[MU.qi],t=MU.by[id],mp=$('#mp');const show=!!t;mp.hidden=!show;document.body.classList.toggle('has-mp',show);if(!t)return;
  const L=muLikes(),playing=!AU.paused&&!AU.ended;
  if(mp.dataset.id!==id){mp.dataset.id=id;
    for(const [c,tt,a] of [['#mp-cv','#mp-t','#mp-a'],['#mpf-ci','#mpf-t','#mpf-a']]){$(tt).textContent=t.t;$(a).textContent=t.a+(t.al?' · '+t.al:'');const cv=$(c);cv.innerHTML=c==='#mpf-ci'?cvPanel(t):ico('music');delete cv.dataset.cvd;if(t.cv){cv.dataset.cv=t.cv;muFillCover(cv);}else delete cv.dataset.cv;}
    mBg(t.cv);nkScena(nkBrano(id,NKRE.test(muGenre(id)||'')));
    document.title=`${t.t} · ${t.a} — Capri`;}
  $('#mpf').classList.toggle('playing',playing);$('#mpf').classList.toggle('energico',NKRE.test(muGenre(MU.queue[MU.qi]||'')));
  for(const b of ['#mp-play','#mpf-play']){icoUse($(b),playing?'i-mpause':'i-mplay');$(b).setAttribute('aria-label',playing?'Pausa':'Riproduci');}
  for(const b of ['#mp-like','#mpf-like'])$(b).classList.toggle('liked',L.has(id));
  for(const b of ['#mp-shuf','#mpf-shuf'])$(b).classList.toggle('on',MU.shuffle);
  for(const b of ['#mp-rep','#mpf-rep']){$(b).classList.toggle('on',MU.repeat!=='off');$(b).classList.toggle('one',MU.repeat==='one');}
  $('#mpf-from').textContent=MU.from?`Da: ${MU.from}`:'In riproduzione';
  mNextLine();
  if('mediaSession' in navigator)try{navigator.mediaSession.playbackState=playing?'playing':'paused';}catch(e){}
  if(!$('#mpf-q').hidden)mQueue();
  if(!$('#mpf-ly').hidden&&LY.id!==MU.queue[MU.qi])lyLoad();
  $$('#mu-body .mr').forEach(r=>{const ctx=MU.lists[r.dataset.ctx];const rid=ctx&&ctx[+r.dataset.mr];r.classList.toggle('cur',rid===id);});
}
/* sotto la barra: quale brano viene dopo (tocca per vedere la coda) */
function mNextLine(){const b=$('#mpf-upnext');if(!b)return;const n=MU.queue.length;let j=MU.qi+1;
  if(MU.repeat==='one')j=MU.qi;else if(j>=n)j=MU.repeat==='all'?0:-1;const t=j>=0?MU.by[MU.queue[j]]:null;
  if(!t||n<2&&MU.repeat!=='one'){b.hidden=true;return;}b.hidden=false;const k=t.i+'|'+MU.repeat;if(b._k===k)return;b._k=k;
  b.innerHTML=`<span>Dopo:</span><b>${esc(t.t)}</b><span>· ${esc(t.a)}</span>`;b.setAttribute('aria-label','Dopo: '+t.t+', '+t.a+'. Apri la coda');}
/* 11 dic: mentre suona, mTime gira 4 volte al secondo. Scrive solo ciò che cambia davvero (i minuti:secondi una volta al secondo),
   salta il lettore grande quando è chiuso e muove la barretta del telefono con transform (niente ricalcolo della pagina) */
const MTS={};const mTxt=(sel,v)=>{if(MTS[sel]!==v){MTS[sel]=v;$(sel).textContent=v;}};
function mTime(){
  if(MU.seeking)return;const d=AU.duration||(MU.by[MU.queue[MU.qi]]||{}).d||0,c=AU.currentTime||0,p=d?Math.min(100,c/d*100):0,big=!$('#mpf').hidden;
  for(const [r,cu,du] of big?[['#mp-range','#mp-cur','#mp-dur'],['#mpf-range','#mpf-cur','#mpf-dur']]:[['#mp-range','#mp-cur','#mp-dur']]){const el=$(r),v=Math.round(p*10);if(+el.value!==v||MTS[r]!==v){MTS[r]=v;el.value=v;el.style.setProperty('--p',p+'%');}mTxt(cu,fmtDur(c));mTxt(du,fmtDur(d));}
  $('#mp-prog i').style.transform=`scaleX(${p/100})`;
  const sec=Math.floor(c);if('mediaSession' in navigator&&d&&isFinite(d)&&(MTS.ms!==sec||MTS.md!==d)){MTS.ms=sec;MTS.md=d;try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(c,d),playbackRate:AU.playbackRate||1});}catch(e){}}
}
AU.addEventListener('timeupdate',()=>{mTime();const s=Math.floor(AU.currentTime);if(s%10===0&&MU.svS!==s){MU.svS=s;mSave();}
  if(AU.currentTime>30&&MU.countSrc!==AU.src&&MU.loadedId===MU.queue[MU.qi]){MU.countSrc=AU.src;mCount(MU.loadedId);}});
{let tpSrc='';AU.addEventListener('playing',()=>{if(AU.src===tpSrc)return;tpSrc=AU.src;tap($('.nav [data-nav="musica"] svg'),'tp-pulse');});}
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
function mEnd(){if(MU.loadedId&&MU.countSrc!==AU.src&&AU.duration<=30){MU.countSrc=AU.src;mCount(MU.loadedId);}if(SLEEP.eot){SLEEP.eot=false;AU.pause();mUI();return;}mNext(true);}
AU.addEventListener('ended',mEnd);
/* ---------- il brano dopo anche con Capri in sottofondo (iPhone) ----------
   Quando un brano arriva alla fine «naturale» mentre Capri è in sottofondo (navigatore aperto, schermo bloccato), iPhone chiude la
   sessione audio della pagina e non la lascia riaprire finché Capri non torna in primo piano: il brano dopo restava fermo.
   Trucco: l'audio è sempre in loop, quindi non «finisce» mai e la sessione resta aperta. Quando il brano riparte da 0:00 da solo
   capiamo che è finito e passiamo al successivo come prima. Gli spostamenti fatti da noi (indietro, barra, ripresa) passano dal
   setter di currentTime qui sotto e vengono segnati in MU.userSeek, così non vengono scambiati per una fine. */
AU.loop=true;MU.lastT=0;MU.userSeek=0;MU.wrapAt=0;
{const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
  Object.defineProperty(AU,'currentTime',{configurable:true,get(){return d.get.call(this);},set(v){MU.userSeek=Date.now();d.set.call(this,v);}});}
function mWrapCheck(c){const d=AU.duration,last=MU.lastT;
  if(!(d>4&&isFinite(d))||last<d-Math.min(8,d/3)||c>last-1||Date.now()-MU.userSeek<1500||Date.now()-MU.wrapAt<1500)return false;
  MU.wrapAt=Date.now();MU.lastT=0;if(MU.repeat==='one'){MU.countSrc='';return true;}mEnd();return true;}
AU.addEventListener('seeking',()=>{if(AU.currentTime<1)mWrapCheck(AU.currentTime);});
AU.addEventListener('timeupdate',()=>{const c=AU.currentTime;if(!mWrapCheck(c))MU.lastT=c;});
AU.addEventListener('loadstart',()=>{MU.lastT=0;});
/* brani cortissimi (≤ 4 s): niente trucco del loop, altrimenti si ripeterebbero per sempre; li chiude 'ended' */
AU.addEventListener('loadedmetadata',()=>{const d=AU.duration;AU.loop=!(isFinite(d)&&d>0&&d<=4)||MU.repeat==='one';});
/* ---------- musica che non si ferma: ripresa dopo un buco di rete ----------
   Prima: dopo ~30 s senza rete il browser dava errore, Capri riprovava UNA volta e poi saltava brani o si fermava a 0:00
   (bisognava ricaricare la pagina). Ora distinguo «manca la rete/il tablet» da «questo file non va»: nel primo caso aspetto
   la rete e riparto dallo stesso punto, senza saltare niente. */
const tabletOk=()=>LOCAL?fetch('api/session',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8000)}).then(r=>r.status<500).catch(()=>false) /* 20 dic: config.js passava dal service worker, che senza rete rispondeva con la copia salvata («il tablet c'è») */
  :fetch('config.js',{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.ok).catch(()=>false);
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(REC.on){REC.n=Math.min(REC.n,2);recTry();}
  else if(mStuck()){const id=MU.loadedId,pos=MU.lastPos||0;setTimeout(()=>{if(MU.loadedId===id&&mStuck())mLoad(true,pos);},1200);}}); /* 20 dic: riaprendo Capri la musica bloccata riparte da sola */
AU.addEventListener('timeupdate',()=>{const c=AU.currentTime;if(c!==MU.progT){MU.progT=c;MU.progAt=Date.now();}if(c>0&&MU.loadedId===MU.queue[MU.qi])MU.lastPos=c;});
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
  el.insertAdjacentHTML('beforeend',`<label class="q-auto"><input type="checkbox" id="q-auto"${muAutoOn()?' checked':''}><span>Alla fine della coda continua con brani simili</span></label>`);
  $('#q-auto').onchange=e=>{try{localStorage.setItem('capri-mu-auto',e.target.checked?'on':'off');}catch(err){}};
  muCovers(el);
  function qRow(id,i,cur){const t=MU.by[id];if(!t)return'';return `<div class="mr${cur?' cur':''}" data-qi="${i}">${mcv(t.cv)}<span class="mt"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></span>${cur?'':`<button class="mi" data-qrm="${i}" aria-label="Togli dalla coda">×</button><span class="q-grip" aria-label="Trascina per spostare" title="Trascina per spostare">≡</span>`}</div>`;}}
function mOpen(){const f=$('#mpf');clearTimeout(f._ct);f.classList.remove('closing');f.hidden=false;document.body.style.overflow='hidden';mUI();mTime();mNight(true);if(wlWant())wlReq();else wlUI();}
/* il lettore grande scende con un'animazione breve (salvo modalità leggera / riduci movimento); se lo stavi trascinando parte da lì */
function mClose(){const f=$('#mpf');document.body.style.overflow='';if(f.hidden||f.classList.contains('closing'))return;wlRel();mNight(false);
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
/* lettore grande sempre «notte» (19 dic): anche la barra del telefono si fa scura finché è aperto; chiudendo torna quella del tema */
function mNight(on){document.documentElement.classList.toggle('mpf-on',on);if(on)document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.content='#000000';});else temaApply();} /* stesso nero di #mpf.dk: nessuna fascia in alto */
/* occhietto (19 dic): Screen Wake Lock, lo schermo non va in standby finché il lettore grande è aperto. La scelta resta (capri-occhio)
   e si riattiva da sola alla prossima apertura; se la pagina torna visibile la richiede di nuovo. Senza l'API lo dice, non finge. */
const MWL={s:null,busy:false};
const wlApi=()=>!!(navigator.wakeLock&&navigator.wakeLock.request);
function wlWant(){try{return localStorage.getItem('capri-occhio')==='1';}catch(e){return false;}}
function wlUI(){const b=$('#mpf-eye');if(!b)return;const on=!!(MWL.s&&!MWL.s.released);b.classList.toggle('on',on);b.classList.toggle('na',!wlApi());b.setAttribute('aria-pressed',on?'true':'false');
  icoUse(b,on?'i-eye':'i-eye-off');b.title=!wlApi()?'Questo browser non lo permette':on?'Lo schermo resta acceso (tocca per spegnere)':'Tieni lo schermo acceso';}
async function wlReq(){if(!wlApi()||$('#mpf').hidden||document.visibilityState!=='visible'){wlUI();return false;}if(MWL.s&&!MWL.s.released){wlUI();return true;}if(MWL.busy)return false;MWL.busy=true;
  try{const s=await navigator.wakeLock.request('screen');MWL.s=s;s.addEventListener('release',()=>{if(MWL.s===s)MWL.s=null;wlUI();});
    if($('#mpf').hidden||!wlWant())wlRel();}catch(e){MWL.s=null;}finally{MWL.busy=false;}wlUI();return !!MWL.s;}
function wlRel(){const s=MWL.s;MWL.s=null;if(s&&!s.released)s.release().catch(()=>{});wlUI();}
$('#mpf-eye').onclick=async()=>{if(!wlApi()){toast('Questo browser non lo permette','err');wlUI();return;}
  const on=!wlWant();try{if(on)localStorage.setItem('capri-occhio','1');else localStorage.removeItem('capri-occhio');}catch(e){}
  if(!on){wlRel();toast('Lo schermo torna a spegnersi da solo','ok');return;}
  if(await wlReq())toast('Lo schermo resta acceso finché il lettore è aperto','ok');else toast('Per ora lo schermo non può restare acceso (batteria bassa?)','err');};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wlWant()&&!$('#mpf').hidden)wlReq();});
/* barre dell'equalizzatore: create una volta, ognuna con altezze e tempi suoi (numeri fissi pseudo-casuali, niente Web Audio) */
{const eq=$('#mpf-eq');if(eq){let r=7;const R=()=>(r=r*16807%2147483647)/2147483647;const n=28,f=document.createDocumentFragment();
  for(let i=0;i<n;i++){const b=document.createElement('i'),c=1-Math.abs(i-(n-1)/2)/n*.9,hi=Math.min(1,.45+R()*.6*c+.15);
    b.style.setProperty('--h',(.18+R()*.3).toFixed(2));b.style.setProperty('--lo',(.08+R()*.14).toFixed(2));b.style.setProperty('--mi',(.25+R()*.5).toFixed(2));b.style.setProperty('--hi',hi.toFixed(2));
    b.style.setProperty('--d',(.38+R()*.62).toFixed(2)+'s');b.style.setProperty('--dl',(-R()*1.6).toFixed(2)+'s');f.appendChild(b);}
  eq.appendChild(f);}}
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
  if(!LOCAL){el.innerHTML=lyMsg('I testi arrivano dal tablet: disponibili con Capri Server.');return;}
  el.innerHTML=lyMsg('Cerco il testo…');
  try{let j=!force&&LY.cache.get(id);if(!j){j=await dlApi('GET',`api/testi/${encodeURIComponent(id)}?`+new URLSearchParams({t:t.t,a:t.a||'',al:t.al||'',d:Math.round(t.d||AU.duration||0)})+(force?'&rifai=1':''));LY.cache.set(id,j);}
    if(LY.id!==id)return;
    if(j.inst){el.innerHTML=lyMsg('Brano strumentale: qui niente parole, solo musica.');return;}
    if(!j.found){el.innerHTML=lyMsg('Testo non trovato per questo brano.',1);$('#ly-re').onclick=()=>{LY.cache.delete(id);lyLoad(true);};return;}
    LY.lines=lyParse(j.synced);LY.plain=j.plain||'';
    el.innerHTML=LY.lines.length?LY.lines.map((l,i)=>`<button class="ly-l" data-ly="${i}" type="button">${esc(l.x||'♪')}</button>`).join(''):`<div class="ly-plain">${esc(LY.plain)}</div>`;
    el.scrollTop=0;lyTick();
  }catch(e){el.innerHTML=lyMsg(errMsg(e),1);const b=$('#ly-re');if(b)b.onclick=()=>lyLoad(true);}}
/* messaggio del pannello testi: la nuvoletta, una frase e (se serve) «Riprova» */
function lyMsg(x,re){x=String(x||'');return `<div class="ly-msg">${emptyBot()}<p>${esc(x.charAt(0).toUpperCase()+x.slice(1))}</p>${re?'<button class="btn sm" id="ly-re" type="button">Riprova</button>':''}</div>`;}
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
  const cvEl=$('#mpf-nu');let lastTap=0;
  f.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest('input,button,.mpf-q,.mpf-ly'))return;d={x:e.clientX,y:e.clientY,id:e.pointerId,dy:0,dx:0,ax:null,cv:!!e.target.closest('.mk-sc')};},{passive:true});
  f.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(d.ax===null&&Math.hypot(dx,dy)>10)d.ax=d.cv&&Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
    if(d.ax==='x'){d.dx=dx;cvEl.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`;cvEl.style.opacity=String(1-Math.min(.6,Math.abs(dx)/400));return;}
    if(d.ax==='y'){d.dy=Math.max(0,dy);top.style.transform=`translateY(${d.dy}px)`;top.style.opacity=String(1-Math.min(.5,d.dy/500));}});
  const fend=e=>{if(!d||e.pointerId!==d.id)return;const {dy,dx,ax,cv}=d;d=null;
    if(ax==='x'){cvEl.classList.add('swx');const go=Math.abs(dx)>70;cvEl.style.transform=go?`translateX(${dx<0?-120:120}%) rotate(${dx<0?-8:8}deg)`:'';cvEl.style.opacity=go?'0':'';
      setTimeout(()=>{if(go){dx<0?mNext():mPrev();cvEl.style.transition='none';cvEl.style.transform=`translateX(${dx<0?40:-40}%)`;cvEl.style.opacity='0';void cvEl.offsetWidth;cvEl.style.transition='';}
        cvEl.style.transform='';cvEl.style.opacity='';setTimeout(()=>{cvEl.classList.remove('swx');},240);},go?200:0);return;}
    if(!ax&&cv&&e.type==='pointerup'){const now=Date.now();if(now-lastTap<320){lastTap=0;const id=MU.queue[MU.qi];if(id&&!muLikes().has(id))muLike(id);mBoom();}else lastTap=now;return;}
    top.style.transition='transform .28s cubic-bezier(.2,.8,.2,1),opacity .28s';top.style.transform='';top.style.opacity='';setTimeout(()=>{top.style.transition='';},300);if(dy>120)mClose();};
  f.addEventListener('pointerup',fend);f.addEventListener('pointercancel',fend);
})();
$('#mpf-cv').addEventListener('dblclick',()=>{const id=MU.queue[MU.qi];if(id&&!muLikes().has(id))muLike(id);mBoom();});
/* doppio tocco sulla copertina: un cuore che scoppia, come un effetto disegnato nei fumetti */
function mBoom(){const m=$('#mpf .mpf-main');if(!m||FX.lite)return;const b=document.createElement('span');b.className='mpf-boom';b.innerHTML='<svg><use href="#i-heart"/></svg>';m.appendChild(b);setTimeout(()=>b.remove(),760);if(navigator.vibrate)navigator.vibrate(12);}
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
  el.addEventListener('input',()=>{MU.seeking=true;const d=AU.duration||0;el.style.setProperty('--p',el.value/10+'%');mTxt(r==='#mp-range'?'#mp-cur':'#mpf-cur',fmtDur(d*el.value/1000));
    if(r==='#mpf-range'){const tp=$('#mpf-tip'),w=el.offsetWidth;tp.hidden=false;tp.textContent=fmtDur(d*el.value/1000);tp.style.left=Math.max(24,Math.min(w-24,9+(w-18)*el.value/1000))+'px';}});
  el.addEventListener('change',()=>{const d=AU.duration||0;if(d)AU.currentTime=d*el.value/1000;MU.seeking=false;mTime();$('#mpf-tip').hidden=true;});
  el.addEventListener('pointerup',()=>{setTimeout(()=>{$('#mpf-tip').hidden=true;},350);});}
$('#mpf-upnext').onclick=()=>mPane('q'); /* 20 dic: la riga «Dopo:» aveva lo stesso id del tasto ⏭, che così restava senza comando */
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
    add(k.due,{k:'t',o:0,c,late:k.due<t,l:(k.time?k.time+' ':'')+(k.title||'Ticket'),s:'#'+(k.num||''),a:()=>ticketModal(k)});
    if(k.rep&&REP[k.rep]){let d=k.due;for(let i=0;i<60;i++){d=addPeriod(d,+k.rep.slice(1)||1,k.rep[0]);if(d>to)break;add(d,{k:'t',o:0,c,ghost:true,l:'↻ '+(k.title||'Ticket'),s:'si ripete',a:()=>ticketModal(k)});}}}
  for(const e of evList())add(e.date,{k:'e',o:-2,c:'#3b82c4',t:e.time||'',l:(e.time?e.time+' ':'')+(e.title||'Appuntamento'),s:[!e.time||e.end?evWhen(e):'',e.luogo].filter(Boolean).join(' · '),a:()=>eventModal(e)});
  for(const r of ricList()){const md=r.d.slice(5);for(let y=+from.slice(0,4);y<=+to.slice(0,4);y++){const d=`${y}-${md}`;const an=ricAge(r,d);add(d,{k:'r',o:-1,c:'var(--og)',l:`${RIC_ICO[r.tipo||'compleanno']} ${r.nome}`,s:an?an+' anni':'',a:()=>ricModal(r)});}}
  for(const d in ev)ev[d].sort((a,b)=>a.o-b.o||String(a.t||'').localeCompare(String(b.t||''))||(b.late?1:0)-(a.late?1:0));
  return ev;
}
function renderCal(){
  if(!S.ready)return;CACT=[];const A=fn=>{CACT.push(fn);return CACT.length-1;};
  const [y,m]=S.calMonth.split('-').map(Number),first=new Date(y,m-1,1),start=new Date(first);start.setDate(1-((first.getDay()+6)%7));
  const days=Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return isoDay(d);});
  const last=days[35].slice(0,7)===S.calMonth?42:35,grid=days.slice(0,last),t=isoDay();
  const ev=calEvents(grid[0],grid[grid.length-1]);
  $('#c-title').textContent=MONTHF.format(first);
  $('#c-grid').innerHTML=DAYS.map(d=>`<div class="dow">${d}</div>`).join('')+grid.map(d=>{
    const e=ev[d]||[],out=d.slice(0,7)!==S.calMonth;
    return`<button class="cday${out?' out':''}${d===t?' today':''}${d===S.calSel?' sel':''}" data-cd="${d}" type="button" aria-label="${esc(DAYF.format(new Date(d+'T12:00')))}${e.length?`, ${e.length} ${plural(e.length,'evento','eventi')}`:''}">
      <span class="n">${+d.slice(8)}</span>
      ${e.slice(0,3).map(x=>`<span class="cev${x.ghost?' ghost':''}${x.late?' late':''}" style="--c:${x.k==='t'?x.c:cc(x.c)}">${esc(x.l)}</span>`).join('')}${e.length>3?`<span class="cmore">+${e.length-3}</span>`:''}
      ${e.length?`<span class="cdots">${e.slice(0,4).map(x=>`<i class="${x.late?'late':''}" style="--c:${x.k==='t'?x.c:cc(x.c)}"></i>`).join('')}</span>`:''}</button>`;}).join('');
  const inMonth=Object.entries(ev).filter(([d])=>d.slice(0,7)===S.calMonth),nT=inMonth.reduce((s,[,e])=>s+e.filter(x=>x.k==='t'&&!x.ghost).length,0),nP=inMonth.reduce((s,[,e])=>s+e.filter(x=>x.k==='p').length,0);
  const nR=inMonth.reduce((s2,[,e])=>s2+e.filter(x=>x.k==='r').length,0),nE=inMonth.reduce((s2,[,e])=>s2+e.filter(x=>x.k==='e').length,0);
  $('#c-sum').innerHTML=`In ${esc(MONTHF.format(first).split(' ')[0])}: ${nE?`<b>${nE}</b> ${plural(nE,'appuntamento','appuntamenti')}, `:''}<b>${nT}</b> ${plural(nT,'ticket in scadenza','ticket in scadenza')}${nR?` e <b>${nR}</b> ${plural(nR,'ricorrenza','ricorrenze')}`:''}.`;
  // giorno scelto
  const sd=S.calSel,se=calEvents(sd,sd)[sd]||[];
  const rows=se.map(x=>`<button class="rowi${x.k==='t'?' al-tk':''}" data-ca="${A(x.a)}" style="--c:${x.k==='t'?x.c:cc(x.c)}"><span class="dot"></span><span class="t">${esc(x.l)}</span><span class="s">${esc(x.late?'scaduto · '+x.s:x.s)}</span></button>`);
  const rel=daysTo(sd);
  $('#c-day').innerHTML=`<h2>${ico('cal')}<span style="text-transform:capitalize">${esc(DAYF.format(new Date(sd+'T12:00')))}</span></h2>
    <p class="mini" style="margin:-8px 0 12px">${rel===0?'Oggi':rel===1?'Domani':rel===-1?'Ieri':rel>0?`Tra ${rel} giorni`:`${-rel} giorni fa`}</p>
    ${rows.length?`<div class="rows">${rows.join('')}</div>`:'<p class="mini">Niente in questo giorno.</p>'}
    ${sd>=t?`<button class="btn sm pri" style="margin-top:12px;width:100%" data-ca="${A(()=>eventModal(null,sd))}">${ico('cal')}Appuntamento in questo giorno</button>`:''}
    ${sd>=t?`<button class="btn sm ghost" style="margin-top:8px;width:100%" data-ca="${A(()=>{ticketModal(null);setTimeout(()=>{const i=$('#tf [name=due]');if(i)i.value=sd;},30);})}">${ico('plus')}Ticket con scadenza in questo giorno</button>`:''}`;
  calAgenda(A,t);
  renderCalSync();
}
/* agenda (18 dic): i prossimi 14 giorni (ticket, appuntamenti, ricorrenze; niente Diary/Note) e, sul telefono, la striscia di 3 settimane da lunedì */
function calAgenda(A,t){
  const end=new Date(t+'T12:00');end.setDate(end.getDate()+13);const to=isoDay(end),ev=calEvents(t,to),dd=Object.keys(ev).sort();
  const when=d=>{const n=daysTo(d);return n===0?'oggi':n===1?'domani':`tra ${n} giorni`;};
  const ag=$('#c-agenda');
  if(ag)ag.innerHTML=`<h2>${ico('cal')}Prossimi giorni</h2>`+(dd.length?`<div class="ag-l">${dd.map(d=>`<button class="ag-d${d===t?' today':''}" type="button" data-ca="${A(()=>calPick(d))}">${esc(DAYF.format(new Date(d+'T12:00')))}<small>${when(d)}</small></button>
    <div class="rows">${ev[d].map(x=>`<button class="rowi${x.k==='t'?' al-tk':''}${x.ghost?' ghost':''}" data-ca="${A(x.a)}" style="--c:${x.k==='t'?x.c:cc(x.c)}"><span class="dot"></span><span class="t">${esc(x.l)}</span><span class="s">${esc(x.s)}</span></button>`).join('')}</div>`).join('')}</div>`
    :'<p class="mini">Niente nei prossimi 14 giorni.</p>');
  const wk=$('#c-week');if(!wk)return;
  const st=new Date(t+'T12:00');st.setDate(st.getDate()-((st.getDay()+6)%7));
  const days=Array.from({length:21},(_,i)=>{const d=new Date(st);d.setDate(st.getDate()+i);return isoDay(d);}),wev=calEvents(days[0],days[20]);
  wk.innerHTML=days.map((d,i)=>{const e=wev[d]||[],dt=new Date(d+'T12:00');return `<button type="button" role="listitem" class="${i&&i%7===0?'wk1':''}${d===t?' today':''}${d===S.calSel?' sel':''}${d<t?' past':''}" data-ca="${A(()=>calPick(d))}" aria-label="${esc(DAYF.format(dt))}${e.length?`, ${e.length} ${plural(e.length,'evento','eventi')}`:''}"><i>${DAYS[(dt.getDay()+6)%7]}</i><b>${dt.getDate()}</b><span class="cdots">${e.slice(0,3).map(x=>`<i class="${x.late?'late':''}" style="--c:${x.k==='t'?x.c:cc(x.c)}"></i>`).join('')}</span></button>`;}).join('');
  const sel=wk.querySelector('.sel');if(sel&&!wk.dataset.done){wk.dataset.done=1;requestAnimationFrame(()=>{wk.scrollLeft=Math.max(0,sel.offsetLeft-wk.offsetLeft-60);});}
}
function calPick(d){S.calSel=d;if(d.slice(0,7)!==S.calMonth)S.calMonth=d.slice(0,7);renderCal();
  if(matchMedia('(max-width:1000px)').matches)$('#c-day').scrollIntoView({behavior:'smooth',block:'nearest'});}
$('#c-mtog').onclick=()=>{const w=$('#v-calendario .cal-wrap'),on=!w.classList.contains('mopen');w.classList.toggle('mopen',on);const b=$('#c-mtog');b.setAttribute('aria-expanded',String(on));b.textContent=on?'Chiudi il mese':'Mese intero';};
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
/* 23 dic: sul telefono, con la sola striscia delle prossime settimane, ‹ › cambiavano solo il riepilogo: ora aprono anche il mese che mostrano */
const calShift=n=>{const [y,m]=S.calMonth.split('-').map(Number);const d=new Date(y,m-1+n,1);S.calMonth=isoDay(d).slice(0,7);const w=$('#v-calendario .cal-wrap');if(w&&!w.classList.contains('mopen')&&matchMedia('(max-width:699px)').matches)$('#c-mtog').onclick();renderCal();swAnim($('#c-grid'),n);swAnim($('#c-title'),n);};
$('#c-prev').onclick=()=>calShift(-1);$('#c-next').onclick=()=>calShift(1);$('#c-today').onclick=()=>{S.calMonth=isoDay().slice(0,7);S.calSel=isoDay();renderCal();};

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
    try{await SB.auth.signOut({scope:'global'});}catch(e){}await escoDavvero();location.reload();};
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
  const todo=want.filter(([f])=>!n[f]);if(!todo.length)return;
  const sl=clone(CapriDigest.slots(n)),flags={};
  for(const [f,slot] of todo){flags[f]=true;if(!sl.some(x=>x.kind===slot.kind)&&sl.length<8)sl.push(slot);}
  await put('config/main',{...S.cfg,notify:{...n,...flags,slots:sl}});
}

/* ================= CONDIVIDI SU CAPRI (21 dic) =================
   App installata su Android/PC: il foglio «Condividi» manda a ./condividi, il service worker tiene ciò che arriva nella cache
   «capri-condividi» e apre #condividi. Qui scegli dove va: link → «Da leggere», foto → nota con allegato in un quaderno (o Sparsi),
   testo → ticket (scrittura veloce) o nota. Si salva con le solite API (sessione + X-Capri); la cache si cancella subito dopo la lettura. */
const SHC='capri-condividi';
async function shareIn(n){
  /* 21 dic: se Capri non è pronta entro ~60 s smetto di aspettare e svuoto la cache delle cose condivise */
  if(!S.ready){if((n||0)<150){setTimeout(()=>shareIn((n||0)+1),400);return;}try{await caches.delete(SHC);}catch(e){}return;}
  let m=null;const files=[];
  try{const c=await caches.open(SHC),r=await c.match('meta');if(r){m=await r.json();for(let i=0;i<(m.files||[]).length;i++){const x=await c.match('f/'+i);if(x){const b=await x.blob();files.push(new File([b],m.files[i].name||('foto-'+(i+1)+'.jpg'),{type:m.files[i].type||b.type}));}}}await caches.delete(SHC);}catch(e){}
  if(m&&m.at&&Date.now()-m.at>10*60e3)m=null; /* più vecchio di 10 minuti: lo ignoro (potrebbe arrivare da un sito esterno) */
  if(!m){toast('Non è arrivato niente da condividere','err');return;}
  for(const k of ['title','text'])m[k]=String(m[k]||'').replace(/\r\n?/g,'\n'); /* 22 dic: il modulo arriva con a capo \r\n: nella nota ogni riga diventava doppia */
  const txt=[m.title,m.text].filter(Boolean).join('\n').trim(),lk=(String(m.url||'')+' '+String(m.text||'')).match(/https?:\/\/[^\s<>"]+/),link=lk?lk[0]:'';
  const imgs=files.filter(f=>/^image\//.test(f.type)),plain=txt.replace(link,'').trim();
  const opt=qCats().filter(c=>c.n!=='Manuale networking').map(c=>`<option value="${esc(c.n)}">${esc(c.n)}</option>`).join('');
  const urls=imgs.map(f=>URL.createObjectURL(f));
  openModal(`<div class="mh"><h2>Condividi su Capri</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  ${imgs.length?`<div class="sec"><div class="sh"><h3>${imgs.length===1?'Una foto':imgs.length+' foto'}</h3></div><div class="fo-pics">${urls.map(u=>`<img src="${esc(u)}" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:8px;margin:0 6px 6px 0">`).join('')}</div>
    <label class="f" style="margin-top:10px"><span>Quaderno</span><select id="sh-q"><option value="">Sparsi</option>${opt}</select></label>
    <label class="f" style="margin-top:10px"><span>Titolo</span><input id="sh-t" maxlength="120" value="${esc((plain||m.title||'').split('\n')[0].slice(0,120))}" placeholder="Foto"></label>
    <button class="btn pri" type="button" id="sh-foto" style="margin-top:8px">Metti nel quaderno</button></div>`:''}
  ${link?`<div class="sec"><div class="sh"><h3>Link</h3></div><p class="mini" style="word-break:break-all">${esc(link)}</p><button class="btn ${imgs.length?'':'pri'}" type="button" id="sh-link">Salva in «Da leggere»</button></div>`:''}
  ${plain&&!imgs.length?`<div class="sec"><div class="sh"><h3>Testo</h3></div><p class="mini" style="white-space:pre-wrap">${esc(plain.slice(0,600))}</p><div class="ip-b"><button class="btn" type="button" id="sh-tk">Fai un ticket</button><button class="btn" type="button" id="sh-nota">Fai una nota</button></div></div>`:''}
  ${!imgs.length&&!link&&!plain?'<p class="mini">Questo tipo di contenuto non si può ancora mettere in Capri: per ora vanno link, testi e foto.</p>':''}
  <div class="mf"><span class="sp"></span><button class="btn ghost" type="button" data-close>Chiudi</button></div>`,{close:()=>urls.forEach(u=>URL.revokeObjectURL(u))});
  const sl=$('#sh-link');if(sl)sl.onclick=async()=>{sl.disabled=true;try{const j=await dlApi('POST','api/letture',{url:link});toast(j&&j.dup?'Era già in «Da leggere»':'Salvato in «Da leggere»','ok');sl.textContent='Salvato ✓';}catch(e){sl.disabled=false;toast(errMsg(e),'err');}};
  const fill=(sel,v)=>{const x=$(sel);if(x){x.value=v;x.dispatchEvent(new Event('input'));}};
  const tk=$('#sh-tk');if(tk)tk.onclick=()=>{const L=plain.split('\n'),t=L[0].slice(0,200),rest=L.slice(1).join('\n').trim();closeModal();ticketModal(null);
    setTimeout(()=>{const f=$('#tf');if(!f)return;fill('#tf [name=title]',t);const d=f.querySelector('[name=desc]');if(d)d.value=rest+(link?(rest?'\n':'')+link:'');},60);};
  const nt=$('#sh-nota');if(nt)nt.onclick=()=>{closeModal();noteModal(null,'testo','~');setTimeout(()=>{const ti=$('#nm-title'),b=$('#nm-body');const dt=m.title&&m.title!==plain;if(ti&&dt)ti.value=m.title.slice(0,120);if(b){b.textContent='';(dt&&m.title.length<=120&&plain.startsWith(m.title+'\n')?plain.slice(m.title.length+1):plain).split('\n').forEach((r,i)=>{if(i)b.append(document.createElement('br'));b.append(r);});if(link){b.append(document.createElement('br'),link);}b.dispatchEvent(new Event('input'));}},60);};
  const fo=$('#sh-foto');if(fo)fo.onclick=async()=>{fo.disabled=true;fo.textContent='Carico…';
    try{const att=[];for(const f of imgs)att.push(await uploadFile(f));const q=$('#sh-q').value,now=Date.now(),id=uid();
      const d={title:$('#sh-t').value.trim()||'Foto',body:link||'',kind:'testo',items:[],color:NCOL[0],pin:false,att,created:now,upd:now};if(q)d.fald=q;
      if(await put('note/'+id,d)===false)throw new Error('non salvata');closeModal();toast('Foto messa in '+(q?'«'+q+'»':'Sparsi'),'ok');}
    catch(e){fo.disabled=false;fo.textContent='Metti nel quaderno';toast('Non riesco a salvare la foto: '+errMsg(e),'err');}};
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
  Promise.all(['capri_api.sql','capri-widget.js','capri-aggiungi.js','capri-condividi.js'].map(f=>getF(f).catch(()=>{})));
  const step=(n,t,body)=>`<div class="ip-step"><div class="ip-n">${n}</div><div><b>${t}</b>${body}</div></div>`;
  openModal(`<div class="mh"><h2>Siri e widget iPhone</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin:0 0 14px">Con l'app gratuita Scriptable vedi ticket urgenti e spese sulla schermata Home o di blocco, e aggiungi cose a voce: “Ehi Siri, Capri” → “spesa 12,50 pizza”.</p>
  <div class="ip">
  ${step(1,LOCAL?'Tieni acceso Tailscale sull\'iPhone':'Attiva l\'ingresso per l\'iPhone (una volta sola)',(LOCAL?`<p>Widget e Siri parlano direttamente con il tuo dispositivo: funzionano quando sull'iPhone è attiva l'app Tailscale (anche fuori casa).</p>`:`<p>Copia il codice, apri il <a href="${SUPA_SQL()}" target="_blank" rel="noopener">SQL Editor di Supabase</a>, incollalo e premi <b>Run</b>.</p>`)+`
    <div class="ip-b">${LOCAL?'':'<button class="btn sm" type="button" data-cp="capri_api.sql">Copia codice SQL</button>'}<button class="btn sm ghost" type="button" id="ip-check">Verifica collegamento</button></div><p class="mini" id="ip-res"></p>`)}
  ${step(2,'Installa Scriptable e incolla i due script',`<p>Scarica <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noopener">Scriptable</a>. Per ogni script: tocca <b>+</b>, incolla, poi tocca il titolo in alto e chiamalo come indicato.</p>
    <div class="ip-b"><button class="btn sm" type="button" data-cp="capri-widget.js">Copia script “Capri Widget”</button><button class="btn sm" type="button" data-cp="capri-aggiungi.js">Copia script “Capri Aggiungi”</button>${LOCAL?'<button class="btn sm" type="button" data-cp="capri-condividi.js">Copia script “Capri Condividi”</button>':''}</div>${LOCAL?'<p class="mini">«Capri Condividi»: in Scriptable apri le impostazioni dello script (icona ⚙︎) → <b>Share Sheet Inputs</b> → attiva URLs, Text e Images. Poi da qualsiasi app: Condividi → Scriptable → Capri Condividi.</p>':''}`)}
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
  <p class="mut small" style="margin-top:0">Collegato come <b style="color:var(--ink)">${esc(EMAIL)}</b></p>
  <div class="menu">
    <div style="display:flex;gap:8px"><input id="m-name" placeholder="Come ti chiamo?" value="${esc(cfg().name)}" maxlength="30" aria-label="Il tuo nome"><button class="btn ic-m" id="m-name-ok" type="button" aria-label="Salva nome">${ico('check')}<span class="bl">Salva nome</span></button></div>
    <button class="btn" id="m-notif" type="button">${ico('bell')}Notifiche giornaliere</button>
    <button class="btn" id="m-tema" type="button">${ico('gear')}<span>Impostazioni e tema: ${TEMI[skGet()].n}</span></button>
    <button class="btn" id="m-sky" type="button">${ico('star')}<span>Sfondo animato: ${skyOn()?'sì':'no'}</span></button>
    <button class="btn" id="m-trash" type="button">${ico('trash')}Cestino${CACHE.cestino&&CACHE.cestino.size?` <span class="mut">(${CACHE.cestino.size})</span>`:''}</button>
    ${NATIVE||matchMedia('(pointer:coarse)').matches?`<button class="btn" id="m-rot" type="button">${ROT_SVG}Rotazione schermo: ${ROT_L[rotGet()]}</button>`:''}
    <button class="btn" id="m-fx" type="button">${ico('chart')}Fluidità: ${FX.lite?'modalità leggera':'completa'}${FX.mode==='auto'?' (automatica)':''}</button>
    ${NATIVE?'':`<button class="btn" id="m-inst" type="button">${ico('down')}Installa Capri come app</button>`}
    ${NATIVE?'':`<a class="btn" id="m-thor" href="${THOR_APK}" target="_blank" rel="noopener">${ico('down')}Scarica l'app per AYN Thor (APK)</a>`}
    <button class="btn" id="m-ios" type="button">${ico('play')}Siri e widget iPhone</button>
    <button class="btn" id="m-bc" type="button">${ico('timer')}Modalità focus (Pomodoro e ticket)</button>
    ${LOCAL?`<button class="btn" id="m-claude" type="button">${ico('masc')}Claude (connettore)</button><button class="btn" id="m-keys" type="button">${ico('lock')}Servizi aperti (AcoustID)</button>`:''}
    ${LOCAL?`<button class="btn" id="m-pub" type="button">${ico('logo')}Indirizzo pubblico</button>`:''}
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
  $('#m-tema').onclick=()=>{closeModal();location.hash='#impostazioni';};
  $('#m-sky').onclick=()=>{const on=!skyOn();try{if(on)localStorage.removeItem('capri-cielo');else localStorage.setItem('capri-cielo','off');}catch(e){}skySet(true);$('#m-sky span').textContent='Sfondo animato: '+(on?'sì':'no');};
  $('#m-trash').onclick=()=>{closeModal();trashModal();};
  $('#m-ios').onclick=()=>{closeModal();iphoneModal();};
  {const mi=$('#m-inst');if(mi)mi.onclick=()=>{closeModal();installModal();};const mr=$('#m-rot');if(mr)mr.onclick=()=>{closeModal();rotModal();};}
  $('#m-fx').onclick=()=>{closeModal();fxModal();};
  $('#m-sec').onclick=()=>{closeModal();securityModal();};
  {const mp=$('#m-pub');if(mp)mp.onclick=()=>{closeModal();pubModal();};}
  if(LOCAL){fetch('api/stato',{cache:'no-store'}).then(r=>r.json()).then(j=>{const t=$('#m-bk-t');const c=$('#m-casa');if(c){c.innerHTML=(j.casa?`A casa, senza VPN: <a href="${esc(j.casa)}">${esc(j.casa.replace(/^http:\/\//,'').replace(/\/$/,''))}</a>`:'')+(j.url&&location.protocol!=='https:'?`<br>Fuori casa (Tailscale): <a href="${esc(j.url)}">${esc(j.url.replace(/^https:\/\//,'').replace(/\/$/,''))}</a>`:'');}
    if(t&&j.backup)t.textContent=` in “${j.backup.dir.split('/').slice(-2).join('/')}”${j.backup.ultimo?' (ultima: '+j.backup.ultimo.split('-').reverse().join('/')+')':''}`;}).catch(()=>{});
    $('#m-st').onclick=()=>tabletModal();
    $('#m-bkdl').onclick=()=>bkDownloadModal();
    $('#m-bk').onclick=async()=>{const b=$('#m-bk');b.disabled=true;try{const r=await fetch('api/backup',{method:'POST',headers:{'X-Capri':'1'}});if(!r.ok)throw new Error('errore '+r.status);toast('Copia di sicurezza fatta','ok');}catch(e){toast('Non riuscita: '+errMsg(e),'err');}b.disabled=false;};}
  else $('#m-beat').onclick=async()=>{const b=$('#m-beat');b.disabled=true;try{await beat();$('#m-beat-t').textContent=beatText();toast('Segnale inviato: Supabase resta attivo','ok');}catch(e){toast('Non riuscito: '+errMsg(e),'err');}b.disabled=false;};
  $('#m-bc').onclick=()=>{closeModal();bachecaOpen();};
  if($('#m-claude'))$('#m-claude').onclick=()=>{closeModal();claudeModal();};
  if($('#m-keys'))$('#m-keys').onclick=()=>{closeModal();keysModal();};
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
  $('#m-out').onclick=async()=>{await SB.auth.signOut();await escoDavvero();location.reload();};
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
    <p class="mini" style="margin-top:0">La <b>modalità leggera</b> toglie bagliori, ombre, sfocature e animazioni continue e cambia sezione all'istante. ${FX.lite?`Ora è <b style="color:var(--cpg)">attiva</b>${FX.why?' ('+esc(FX.why)+')':''}.`:'Ora è spenta: transizioni morbide tra le sezioni.'}</p>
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
/* ---------- Fitness: 30 minuti a corpo libero, progressione ogni 2 settimane, obiettivo di corsa, registro ----------
   Dati in coll fitness, doc stato: {start 'AAAA-MM-GG', giorni (allenamenti a settimana), km (obiettivo corsa settimanale),
   log {'AAAA-MM-GG':{min,scheda,giri,ok}}, avvii {'AAAA-MM-GG':n}, corsa {'AAAA-MM-GG':[{km,min}]}}.
   La sessione in corso vive in localStorage capri-fit-run (sopravvive a una ricarica della pagina). */
const FT_MAX_AVVII=3,FT_DUR=30*60,FT_WARM=180,FT_COOL=120,FT_REST=25; /* 9 dic pomeriggio: Nico l'ha trovato leggero → recupero da 40 a 25 s e ripetizioni di base più alte */
const FT_EX={
  push:{n:'Piegamenti',b:14,how:'Mani sotto le spalle, corpo dritto come una tavola. Petto quasi a terra, poi spingi. Troppo duri? Ginocchia a terra.'},
  squat:{n:'Squat con salto',b:15,how:'Scendi in squat (cosce parallele al pavimento), poi salta più in alto che puoi e atterra morbido, già pronto per la ripetizione dopo.'},
  dpush:{n:'Piegamenti con piedi rialzati',b:10,how:'Piedi su una sedia o sul divano: lavorano di più la parte alta del petto e le spalle.'},
  lunge:{n:'Affondi saltati',b:10,pl:'per gamba',how:'Parti in affondo, salta e cambia gamba in aria, atterra di nuovo in affondo. Il ginocchio dietro sfiora il pavimento.'},
  dip:{n:'Dip tra due sedie',b:12,how:'Mani sul bordo di una sedia ben ferma dietro di te: scendi piegando i gomiti a 90° e risali. Tricipiti.'},
  burpee:{n:'Burpee',b:10,how:'Giù, gambe indietro, piegamento, gambe avanti, salto in alto. Il più intenso: tieni il tuo ritmo.'},
  plank:{n:'Plank',t:1,b:60,how:'Sugli avambracci, corpo dritto, addome stretto. Non lasciare cadere i fianchi.'},
  pike:{n:'Piegamenti a V (pike)',b:10,how:'Fianchi in alto, corpo a V rovesciata: porta la testa verso il pavimento e spingi. Spalle.'},
  bulg:{n:'Squat bulgaro',b:12,pl:'per gamba',how:'Piede dietro appoggiato su una sedia, scendi con la gamba davanti fino a 90°.'},
  diamond:{n:'Piegamenti stretti',b:10,how:'Mani vicine sotto il petto, gomiti lungo i fianchi. Tricipiti e petto.'},
  bridge:{n:'Ponte a una gamba',b:12,pl:'per gamba',how:'Sdraiato, un piede a terra e l\'altra gamba tesa in alto: alza i fianchi stringendo il gluteo, un secondo su, poi giù piano.'},
  sup:{n:'Superman',b:16,how:'A pancia in giù, alza insieme braccia e gambe e tieni un secondo. Schiena e dorsali.'},
  climb:{n:'Mountain climber',b:40,pl:'in tutto',how:'In posizione di piegamento porta le ginocchia al petto, alternandole veloce.'},
  bici:{n:'Crunch a bicicletta',b:30,pl:'in tutto',how:'Gomito verso il ginocchio opposto, alternando. Addominali e obliqui.'}};
const FT_SCHEDE={A:{n:'Spinta e gambe',ex:['push','squat','dpush','lunge','dip','burpee','plank']},B:{n:'Spalle, schiena, gambe e addome',ex:['pike','bulg','diamond','bridge','burpee','sup','climb','bici']}};
const FT_WARMUP=[['Jumping jack',45],['Cerchi con le braccia',30],['Corsa sul posto',45],['Squat lenti',30],['Piegamenti facili',30]];
const FT_COOLDOWN=[['Allunga il petto contro una porta',30],['Allunga le cosce (tallone al gluteo)',30],['Allunga i polpacci',30],['Respira piano, a terra',30]];
const ftDay=(d=new Date())=>isoDay(d);
const ftDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
function ftGet(){const d=(CACHE.fitness&&CACHE.fitness.get('stato'))||{};return {start:d.start||ftDay(),giorni:d.giorni||4,km:d.km||6,log:d.log||{},avvii:d.avvii||{},corsa:d.corsa||{},_new:!d.start};}
function ftSave(f){const {_new,...d}=f;return put('fitness/stato',d);}
/* livello: +1 ogni 14 giorni dall'inizio del programma → +3 ripetizioni (+5 secondi per gli esercizi a tempo) */
function ftLevel(f=ftGet()){const days=Math.floor((ftDate(ftDay())-ftDate(f.start))/864e5);return {lv:Math.max(0,Math.floor(days/14)),next:14-(((days%14)+14)%14)};}
const ftReps=(k,lv)=>{const e=FT_EX[k];return e.t?e.b+5*lv:e.b+3*lv;};
const ftAmt=(k,lv)=>{const e=FT_EX[k],r=ftReps(k,lv);return e.t?r+' secondi':r+(e.pl?' '+e.pl:' ripetizioni');};
function ftNextScheda(f=ftGet()){const ks=Object.keys(f.log).sort();for(let i=ks.length-1;i>=0;i--){const l=f.log[ks[i]];if(l&&l.scheda)return ks[i]===ftDay()?l.scheda:(l.scheda==='A'?'B':'A');}return 'A';}
const ftMonday=(d=new Date())=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x;};
function ftWeek(f=ftGet(),off=0){const m=ftMonday();m.setDate(m.getDate()+7*off);const days=[...Array(7)].map((_,i)=>{const x=new Date(m);x.setDate(m.getDate()+i);return ftDay(x);});
  return {days,allen:days.filter(d=>f.log[d]&&f.log[d].ok).length,km:days.reduce((s,d)=>s+(f.corsa[d]||[]).reduce((a,r)=>a+(+r.km||0),0),0)};}
const ftKm=n=>(Math.round(n*10)/10).toLocaleString('it-IT');

/* ---- schermata della sezione ---- */
function renderFitness(){const box=$('#ft-main');if(!box||!S.ready)return; /* prima che i dati siano caricati non disegno (e soprattutto non salvo) */const f=ftGet(),{lv,next}=ftLevel(f),oggi=ftDay(),sc=ftNextScheda(f),S1=FT_SCHEDE[sc];
  const w=ftWeek(f),av=f.avvii[oggi]||0,fatto=f.log[oggi]&&f.log[oggi].ok,run=ftRunGet();
  const last=Object.keys(f.log).filter(d=>f.log[d].ok).sort().pop(),lastTxt=last?(last===oggi?'oggi':(()=>{const n=Math.round((ftDate(oggi)-ftDate(last))/864e5);return n===1?'ieri':n+' giorni fa';})()):'mai';
  let streak=0;for(let k=0;k<52;k++){const x=ftWeek(f,-k);if(x.allen>=f.giorni)streak++;else if(k>0||x.days[6]<oggi)break;}
  $('#ft-sum').innerHTML=`Questa settimana <b>${w.allen}/${f.giorni}</b> allenamenti · corsa <b>${ftKm(w.km)}/${ftKm(f.km)} km</b>`;
  $('#ft-stats').innerHTML=[[w.allen+'/'+f.giorni,'Allenamenti della settimana'],[ftKm(w.km)+' km','Corsa della settimana'],['Livello '+(lv+1),next===14&&lv?'aumentato oggi':'+3 ripetizioni tra '+next+(next===1?' giorno':' giorni')],[streak,'Settimane complete di fila'],[lastTxt,'Ultimo allenamento']]
    .map(([n,l])=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');
  box.innerHTML=`<div class="ft-grid">
  <div class="card ft-today"><h2>${ico('gym')}Allenamento di oggi <span class="ft-tag">Scheda ${sc}</span></h2>
    <p class="mini">${esc(S1.n)} · 30 minuti: 3 di riscaldamento, il circuito ripetuto finché c'è tempo, 2 di allungamento. Recupero di ${FT_REST} secondi tra un esercizio e l'altro.</p>
    <ol class="ft-ex">${S1.ex.map(k=>`<li><svg class="fx" aria-hidden="true"><use href="#fx-${k}"/></svg><b>${esc(FT_EX[k].n)}</b><span>${ftAmt(k,lv)}</span></li>`).join('')}</ol>
    ${run?`<button class="btn pri ft-go" id="ft-resume" type="button">${ico('play')}Riprendi l'allenamento</button>`:fatto?`<p class="ft-done">${ico('check')}Fatto anche oggi. Bravo.</p>${av<FT_MAX_AVVII?`<button class="btn" id="ft-go" type="button">${ico('play')}Allenati ancora</button>`:`<p class="mini">Il timer si può avviare al massimo ${FT_MAX_AVVII} volte al giorno: per oggi basta così.</p>`}`
      :av>=FT_MAX_AVVII?`<p class="note-box">Hai già avviato il timer ${FT_MAX_AVVII} volte oggi: si riparte domani.</p>`:`<button class="btn pri ft-go" id="ft-go" type="button">${ico('play')}Inizia: 30 minuti</button>`}
    <p class="mini mut">Avvii del timer oggi: ${av}/${FT_MAX_AVVII}. Se senti dolore (non fatica, dolore) fermati.</p></div>
  <div class="card ft-run-card"><h2>${ico('repeat')}Corsa della settimana</h2>
    <div class="ft-bar"><i style="width:${Math.min(100,Math.round(w.km/f.km*100))}%"></i></div>
    <p class="ft-big"><b>${ftKm(w.km)}</b> di ${ftKm(f.km)} km${w.km>=f.km?' · obiettivo raggiunto':''}</p>
    <ul class="ft-runs">${w.days.filter(d=>(f.corsa[d]||[]).length).map(d=>(f.corsa[d]).map((r,i)=>`<li><span>${ftDate(d).toLocaleDateString('it-IT',{weekday:'short',day:'numeric'})}</span><b>${ftKm(r.km)} km</b>${r.min?`<span>${r.min} min · ${ftPace(r)}</span>`:''}<button class="x" data-ftdel="${d}|${i}" type="button" aria-label="Togli questa corsa">×</button></li>`).join('')).join('')||'<li class="mut">Nessuna corsa questa settimana.</li>'}</ul>
    <button class="btn" id="ft-addrun" type="button">${ico('plus')}Aggiungi una corsa</button>
    <p class="mini mut">Parti piano: corri a un ritmo in cui riesci ancora a parlare. 2 o 3 uscite brevi valgono più di una lunga.</p></div>
  <div class="card ft-log"><h2>${ico('cal')}Registro</h2>${ftHeat(f)}
    <p class="ft-leg"><span><i class="on"></i>allenato</span><span><i class="run"></i>corsa</span><span><i class="miss"></i>non allenato</span><span><i class="today"></i>oggi</span></p>
    <p class="mini">${ftMissText(f)}</p></div>
  <div class="card ft-chart"><h2>${ico('chart')}Progressi settimana per settimana</h2>${ftChart(f)}</div>
  <div class="card ft-prog"><h2>${ico('chart')}Progressione</h2>
    <p>Ogni 2 settimane ogni esercizio sale di <b>3 ripetizioni</b> (quelli a tempo di 5 secondi). Sei al <b>livello ${lv+1}</b>: ${next===14&&lv?'le ripetizioni sono salite proprio oggi':next===14?'il prossimo aumento arriva tra 2 settimane':`il prossimo aumento è tra ${next} ${next===1?'giorno':'giorni'}`}.</p>
    <div class="ft-prow"><button class="btn sm" id="ft-down" type="button"${lv?'':' disabled'}>Troppo duro: torna indietro di un livello</button><button class="btn sm" id="ft-set" type="button">${ico('gear')}Obiettivi</button></div></div>
  </div>`;
  const go=$('#ft-go');if(go)go.onclick=ftStart;const rs=$('#ft-resume');if(rs)rs.onclick=()=>ftOpen();
  $('#ft-addrun').onclick=ftRunModal;$('#ft-set').onclick=ftSetModal;
  $('#ft-down').onclick=async()=>{if(!await uiConfirm('Torno indietro di un livello? Le ripetizioni calano di 3 e il conto delle 2 settimane riparte.'))return;const g=ftGet(),d=ftDate(g.start);d.setDate(d.getDate()+14);g.start=ftDay(d);await ftSave(g);toast('Livello abbassato','ok');};
  box.querySelectorAll('[data-ftdel]').forEach(b=>b.onclick=async()=>{const [d,i]=b.dataset.ftdel.split('|');const g=ftGet();(g.corsa[d]||[]).splice(+i,1);if(!g.corsa[d].length)delete g.corsa[d];await ftSave(g);});
  if(run&&ftEl(run)>=FT_DUR)ftOpen(); /* finito mentre la schermata era ridotta: chiudo e segno */
  if(f._new)ftSave(f); /* il primo giorno in cui apri la sezione diventa l'inizio del programma */
}
const ftPace=r=>{if(!r.km||!r.min)return '';const p=r.min/r.km,m=Math.floor(p),s=Math.round((p-m)*60);return `${m}:${String(s).padStart(2,'0')} al km`;};
/* 16 dic: grafico delle ultime 12 settimane: allenamenti e km di corsa, con la linea tratteggiata dell'obiettivo.
   Una settimana che raggiunge l'obiettivo diventa verde; quella in corso ha il bordo. Sotto, il confronto tra le ultime 4 settimane e le 4 prima. */
function ftChart(f){const W=[];for(let k=11;k>=0;k--){const w=ftWeek(f,-k);W.push({d:w.days[0],a:w.allen,km:+w.km||0});}
  const lab=d=>{const x=ftDate(d);return x.getDate()+'/'+(x.getMonth()+1);};
  const bars=(key,goal,fmt,cls)=>{const max=Math.max(goal,...W.map(x=>x[key]),1)*1.12;
    return `<div class="ftc ${cls}" role="img" aria-label="${cls==='km'?'Chilometri':'Allenamenti'} delle ultime 12 settimane">${goal?`<div class="ftc-g" style="bottom:${goal/max*100}%"><span>obiettivo ${fmt(goal)}</span></div>`:''}${W.map((x,i)=>`<div class="ftc-c${i===11?' now':''}"><i${goal&&x[key]>=goal?' class="ok"':''} style="height:${x[key]?Math.max(3,x[key]/max*100):0}%">${x[key]?`<b>${fmt(x[key])}</b>`:''}</i><small>${i%3===2||i===11?(i===11?'ora':lab(x.d)):''}</small></div>`).join('')}</div>`;};
  const avg=(a,key)=>a.reduce((s,x)=>s+x[key],0)/a.length,r4=W.slice(8),p4=W.slice(4,8);
  const tr=(key,fmt,u)=>{const a=avg(r4,key),b=avg(p4,key);if(!a&&!b)return '';const d=a-b;return `${fmt(a)} ${u} a settimana${Math.abs(d)>=.05?` <span class="${d>0?'up':'dn'}">${d>0?'▲':'▼'} ${fmt(Math.abs(d))}</span>`:''}`;};
  const fa=n=>String(Math.round(n*10)/10).replace('.',','),t1=tr('a',fa,'allenamenti'),t2=tr('km',x=>ftKm(x),'km');
  return `<div class="ftc-h"><b>Allenamenti</b><span class="mini">obiettivo ${f.giorni} a settimana</span></div>${bars('a',f.giorni,n=>String(n),'al')}
    <div class="ftc-h"><b>Corsa</b><span class="mini">obiettivo ${ftKm(f.km)} km</span></div>${bars('km',f.km,x=>ftKm(x),'km')}
    ${t1||t2?`<p class="ft-trend">Ultime 4 settimane: ${[t1,t2].filter(Boolean).join(' · ')} <span class="mini">(rispetto alle 4 prima)</span></p>`:'<p class="mini">Il grafico si riempie settimana dopo settimana.</p>'}`;}
/* mappa delle ultime 12 settimane: righe = giorni della settimana, colonne = settimane */
function ftHeat(f){const m=ftMonday();m.setDate(m.getDate()-7*11);const oggi=ftDay();let h='<div class="ft-heat" role="img" aria-label="Giorni di allenamento delle ultime 12 settimane">';
  for(let c=0;c<12;c++){for(let r=0;r<7;r++){const x=new Date(m);x.setDate(m.getDate()+c*7+r);const d=ftDay(x),fut=d>oggi,on=f.log[d]&&f.log[d].ok,run=(f.corsa[d]||[]).length,pre=d<f.start&&!on&&!run;
    h+=`<i class="${fut?'fut':on?'on':pre?'pre':'miss'}${run?' run':''}${d===oggi?' today':''}" title="${DAYF.format(x)}${on?' · allenato':''}${run?' · corsa':''}"></i>`;}}
  return h+'</div><div class="ft-heat-d"><span>lun</span><span>mer</span><span>ven</span><span>dom</span></div>';}
function ftMissText(f){const oggi=ftDay(),w=ftWeek(f),passati=w.days.filter(d=>d<oggi&&d>=f.start),fatti=passati.filter(d=>f.log[d]&&f.log[d].ok).length,rest=w.days.filter(d=>d>=oggi).length,serve=Math.max(0,f.giorni-w.allen);
  if(!serve)return `Settimana completa: ${w.allen} allenamenti su ${f.giorni}.`;
  const tot=Object.keys(f.log).filter(d=>f.log[d].ok).length;
  const salt=passati.length-fatti,p=[];if(tot)p.push(`Da quando hai iniziato: ${tot} ${tot===1?'allenamento':'allenamenti'}.`);
  if(salt)p.push(`Questa settimana hai saltato ${salt} ${salt===1?'giorno':'giorni'}.`);
  p.push(`Per l'obiettivo ne mancano ${serve} ${serve===1?'allenamento':'allenamenti'} e ${rest===1?'resta 1 giorno':'restano '+rest+' giorni'}${serve>rest?': questa settimana non ci si arriva, va bene ripartire dalla prossima':''}.`);return p.join(' ');}
async function ftRunModal(){openModal(`<div class="mh"><h2>Aggiungi una corsa</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form id="ft-rf"><label>Giorno<input type="date" name="d" value="${ftDay()}" max="${ftDay()}" required></label>
  <div class="row2"><label>Chilometri<input name="km" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" required placeholder="3"></label><label>Minuti (facoltativo)<input name="min" type="number" inputmode="numeric" min="1" max="600" step="1" placeholder="20"></label></div>
  <div class="dlg-foot"><button class="btn pri" type="submit">Salva</button></div></form>`);
  $('#ft-rf').onsubmit=async e=>{e.preventDefault();const F=e.target,km=+String(F.km.value).replace(',','.'),min=Math.round(+F.min.value)||0,d=F.d.value;if(!(km>0)||!/^\d{4}-\d\d-\d\d$/.test(d))return;
    const g=ftGet();(g.corsa[d]=g.corsa[d]||[]).push(min?{km,min}:{km});await ftSave(g);closeModal();toast(`Corsa di ${ftKm(km)} km salvata`,'ok');};}
async function ftSetModal(){const f=ftGet();openModal(`<div class="mh"><h2>Obiettivi</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <form id="ft-sf"><label>Allenamenti a settimana<input name="g" type="number" min="1" max="7" value="${f.giorni}" required></label>
  <label>Obiettivo di corsa a settimana (km)<input name="km" type="number" inputmode="decimal" min="1" max="100" step="0.5" value="${f.km}" required></label>
  <p class="mini mut">Programma iniziato il ${ftDate(f.start).toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})}.</p>
  <div class="dlg-foot"><button class="btn pri" type="submit">Salva</button></div></form>`);
  $('#ft-sf').onsubmit=async e=>{e.preventDefault();const g=ftGet();g.giorni=Math.min(7,Math.max(1,Math.round(+e.target.g.value)||4));g.km=Math.min(100,Math.max(1,+String(e.target.km.value).replace(',','.')||6));await ftSave(g);closeModal();toast('Obiettivi salvati','ok');};}
SUBS.fitness=()=>{if(S.view==='fitness')renderFitness();if(FTR.el)ftDraw();};

/* ---- la sessione di 30 minuti ---- */
const FTR={el:null,iv:0,wl:null};
const ftRunGet=()=>{try{const r=JSON.parse(localStorage.getItem('capri-fit-run')||'null');return r&&r.day===ftDay()?r:null;}catch(e){return null;}};
const ftRunSet=r=>{try{r?localStorage.setItem('capri-fit-run',JSON.stringify(r)):localStorage.removeItem('capri-fit-run');}catch(e){}};
const ftEl=r=>Math.floor(((r.paused||Date.now())-r.at-r.pt)/1000); /* secondi di allenamento (le pause non contano) */
async function ftStart(){const f=ftGet(),d=ftDay(),n=f.avvii[d]||0;
  if(n>=FT_MAX_AVVII){toast(`Hai già avviato il timer ${FT_MAX_AVVII} volte oggi`,'err');return;}
  f.avvii={...f.avvii,[d]:n+1};for(const k of Object.keys(f.avvii))if(k<ftDay(new Date(Date.now()-30*864e5)))delete f.avvii[k];
  await ftSave(f);ftRunSet({day:d,at:Date.now(),pt:0,paused:0,scheda:ftNextScheda(f),lv:ftLevel(f).lv,step:0,restTo:0,exAt:0,giri:0});pmAudio();ftOpen();}
async function ftOpen(){if(FTR.el){ftDraw();return;}if(!ftRunGet())return;FTR.end=false;
  const el=document.createElement('div');el.className='ftr';el.id='ftr';FTR.el=el;document.body.appendChild(el);document.body.classList.add('lock');
  try{history.pushState({ft:1},'');}catch(e){} /* 17 dic: il tasto indietro riduce il timer invece di cambiare sezione sotto */
  try{if('wakeLock' in navigator)FTR.wl=await navigator.wakeLock.request('screen');}catch(e){}if(!FTR.wl)wakeVideo(true);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-ft]');if(!b)return;const a=b.dataset.ft,r=ftRunGet();if(!r)return ftClose();
    if(a==='done'){ftRest(r);}else if(a==='skip'){if(r.restTo){r.restTo=0;ftNext(r);}else ftRest(r);}
    else if(a==='pause'){if(r.paused){r.pt+=Date.now()-r.paused;if(r.restTo)r.restTo+=Date.now()-r.paused;if(r.exAt)r.exAt+=Date.now()-r.paused;r.paused=0;}else r.paused=Date.now();ftRunSet(r);ftDraw();}
    else if(a==='stop')ftStop(false);else if(a==='min')ftClose();});
  FTR.iv=setInterval(ftDraw,250);ftDraw();}
function ftClose(silent){if(!FTR.el)return;FTR.end=false;clearInterval(FTR.iv);FTR.el.remove();FTR.el=null;document.body.classList.remove('lock');try{FTR.wl&&FTR.wl.release();}catch(e){}FTR.wl=null;if(!wakeWanted())wakeVideo(false);
  if(silent!==true&&history.state&&history.state.ft){try{CMBACK=true;history.back();}catch(e){}}
  if(S.view==='fitness')renderFitness();}
addEventListener('popstate',()=>{if(!FTR.el||(history.state&&history.state.ft)||!OV.hidden)return;
  const q=document.querySelector('.uia:not(.out)');if(q){try{history.pushState({ft:1},'');}catch(e){}const c=q.querySelector('[data-r="0"]');if(c)c.click();return;} /* indietro con «Termino adesso?» aperto: chiude la domanda, non il timer */
  ftClose(true);});
document.addEventListener('visibilitychange',async()=>{if(FTR.el&&document.visibilityState==='visible'&&'wakeLock' in navigator){try{FTR.wl=await navigator.wakeLock.request('screen');}catch(e){}}});
function ftRest(r){r.restTo=Date.now()+FT_REST*1000;r.exAt=0;ftRunSet(r);pmBeep(true);ftDraw();}
function ftNext(r){r.step++;r.restTo=0;r.exAt=0;const n=FT_SCHEDE[r.scheda].ex.length;if(r.step%n===0)r.giri++;ftRunSet(r);pmBeep(false);ftDraw();}
async function ftStop(fine){const r=ftRunGet();if(!r){ftClose();return;}const sec=Math.min(FT_DUR,ftEl(r));
  if(!fine&&!await uiConfirm(sec>=15*60?`Termino adesso? Con ${Math.round(sec/60)} minuti l'allenamento conta comunque.`:`Termino adesso? Sotto i 15 minuti l'allenamento non viene segnato (questo avvio resta contato).`))return;
  FTR.end=true;ftRunSet(null);clearInterval(FTR.iv);const ok=sec>=15*60;
  if(ok){const f=ftGet(),prev=f.log[r.day];f.log={...f.log,[r.day]:{ok:true,scheda:r.scheda,min:Math.max(Math.round(sec/60),(prev&&prev.min)||0),giri:Math.max(r.giri+(r.step%FT_SCHEDE[r.scheda].ex.length?1:0),(prev&&prev.giri)||0)}};await ftSave(f);}
  if(FTR.el)FTR.el.innerHTML=`<div class="ftr-end">${emptyBot(ok?'ok':'ticket')}<h2>${ok?'Allenamento fatto':'Allenamento interrotto'}</h2><p>${ok?`${Math.round(sec/60)} minuti, scheda ${r.scheda}. Domani ${r.scheda==='A'?'tocca alla B':'tocca alla A'} (o riposo).`:'Va bene così: anche fermarsi fa parte del programma.'}</p><button class="btn pri" data-ft="min" type="button">Chiudi</button></div>`;
  if(ok){pmBeep(true);vgShow('fitness');}}
function ftDraw(){const el=FTR.el;if(!el||FTR.end)return;const r=ftRunGet();if(!r){if(!el.querySelector('.ftr-end'))ftClose();return;}
  const sec=ftEl(r),left=Math.max(0,FT_DUR-sec);if(left<=0){ftStop(true);return;}
  const S1=FT_SCHEDE[r.scheda],n=S1.ex.length,mm=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;let phase,body;
  if(sec<FT_WARM){let t=sec,i=0;while(i<FT_WARMUP.length-1&&t>=FT_WARMUP[i][1]){t-=FT_WARMUP[i][1];i++;}const[w,d]=FT_WARMUP[i];
    phase='Riscaldamento';body=`<p class="ftr-k">${i+1} di ${FT_WARMUP.length}</p><h2 class="ftr-n">${esc(w)}</h2><p class="ftr-big">${mm(Math.max(0,d-t))}</p><p class="ftr-how">Muoviti con calma: il circuito parte da solo tra ${mm(FT_WARM-sec)}.</p>`;}
  else if(left<=FT_COOL){let t=FT_COOL-left,i=0;while(i<FT_COOLDOWN.length-1&&t>=FT_COOLDOWN[i][1]){t-=FT_COOLDOWN[i][1];i++;}const[w,d]=FT_COOLDOWN[i];
    phase='Allungamento';body=`<p class="ftr-k">Ultimi 2 minuti</p><h2 class="ftr-n">${esc(w)}</h2><p class="ftr-big">${mm(Math.max(0,d-t))}</p><p class="ftr-how">Respira lento. Hai quasi finito.</p>`;}
  else{const k=S1.ex[r.step%n],E=FT_EX[k],nx=FT_EX[S1.ex[(r.step+1)%n]],giro=Math.floor(r.step/n)+1;
    if(r.restTo){const rl=Math.ceil((r.restTo-(r.paused||Date.now()))/1000);if(rl<=0&&!r.paused){ftNext(r);return;}
      phase='Recupero';body=`<p class="ftr-k">Giro ${giro} · poi: ${esc(nx.n)}</p><svg class="fx ftr-fx sm" aria-hidden="true"><use href="#fx-${S1.ex[(r.step+1)%n]}"/></svg><p class="ftr-big ftr-rest">${Math.max(0,rl)}</p><p class="ftr-how">${esc(ftAmt(S1.ex[(r.step+1)%n],r.lv))} di ${esc(nx.n.toLowerCase())}. Bevi un sorso d'acqua.</p>`;}
    else{if(E.t&&!r.exAt){r.exAt=Date.now();ftRunSet(r);}const tl=E.t?Math.ceil((r.exAt+ftReps(k,r.lv)*1000-(r.paused||Date.now()))/1000):0;if(E.t&&tl<=0&&!r.paused){ftRest(r);return;}
      phase='Circuito';body=`<p class="ftr-k">Giro ${giro} · esercizio ${r.step%n+1} di ${n}</p><svg class="fx ftr-fx" aria-hidden="true"><use href="#fx-${k}"/></svg><h2 class="ftr-n">${esc(E.n)}</h2><p class="ftr-big">${E.t?mm(Math.max(0,tl)):'× '+ftReps(k,r.lv)}</p>${E.pl&&!E.t?`<p class="ftr-k">${esc(E.pl)}</p>`:''}<p class="ftr-how">${esc(E.how)}</p>`;}}
  const prog=Math.min(100,sec/FT_DUR*100),circ=sec>=FT_WARM&&left>FT_COOL&&!r.restTo;
  const sig=[phase,body,!!r.paused,circ].join('|'),top=`<div class="ftr-top"><span class="ftr-ph">${phase}${r.paused?' · in pausa':''}</span><b class="ftr-clock">${mm(left)}</b><span class="ftr-sc">Scheda ${r.scheda}</span></div><div class="ftr-bar"><i style="width:${prog.toFixed(2)}%"></i></div>`;
  if(el._sig===sig){const c=el.querySelector('.ftr-clock');if(c)c.textContent=mm(left);const b=el.querySelector('.ftr-bar i');if(b)b.style.width=prog.toFixed(2)+'%';return;} /* stesso momento: aggiorno solo orologio e barra */
  el._sig=sig;el.innerHTML=`${top}<div class="ftr-body${r.paused?' paused':''}">${body}</div>
    <div class="ftr-act">${circ?`<button class="btn pri ftr-done" data-ft="done" type="button">${ico('check')}Fatto</button>`:''}${r.restTo?`<button class="btn" data-ft="skip" type="button">Salta il recupero</button>`:circ?`<button class="btn" data-ft="skip" type="button">Salta</button>`:''}
      <button class="btn" data-ft="pause" type="button">${r.paused?ico('play')+'Riprendi':ico('mpause')+'Pausa'}</button></div>
    <div class="ftr-foot"><button class="btn ghost sm" data-ft="min" type="button">Riduci (il timer continua)</button><button class="btn ghost sm" data-ft="stop" type="button">Termina</button></div>`;}

const VIEWS=['home','oggi','ticket','quaderni','libri','musica','fitness','calendario','impostazioni']; /* Finanze e Wishlist tolte su richiesta: i dati di spese, abbonamenti, fogli e wishlist restano salvati */
const HALIAS={};
function route(){
  setTimeout(paneSync,0);
  let hh=location.hash.slice(1);
  const qs=/(^|[?&])casuale\b/.test(location.search);
  if(hh==='casuale'||hh==='musica-casuale'||qs){hh='musica';try{history.replaceState(null,'',location.pathname+'#musica');}catch(e){}muAutoShuffle();}
  /* 16 dic: Note e Diary sono i Quaderni. I vecchi indirizzi (notifiche, iPhone, segnalibri) portano lì; #diary apre «Tutte» */
  if(hh==='note'||hh==='diary'){if(hh==='diary'){S.nf.fald='';S.nf.f='tutte';S.df.tag='';S.qDirty=true;}hh='quaderni';try{history.replaceState(null,'',location.pathname+location.search+'#quaderni');}catch(e){}}
  if(hh==='condividi'){hh='oggi';try{history.replaceState(null,'',location.pathname+location.search+'#oggi');}catch(e){}shareIn();} /* 21 dic: da «Condividi» (share_target) */
  if(hh.startsWith('avviso/')){const id=decodeURIComponent(hh.slice(7));hh='oggi';try{history.replaceState(null,'',location.pathname+location.search+'#oggi');}catch(e){}setTimeout(()=>avvisoOpen(id),60);} /* 23 dic: dalla notifica di un ticket */
  if(hh==='sera'){hh='quaderni';try{history.replaceState(null,'',location.pathname+location.search+'#quaderni');}catch(e){}seraOpen();} /* 17 dic: dalla notifica della buonanotte */
  let v=hh;if(HALIAS[hh]){v=HALIAS[hh][0];S.fsub=HALIAS[hh][1];}
  if(MSEL.on&&v!=='musica'){MSEL.on=false;MSEL.ids.clear();document.body.classList.remove('msel');mselBar();}
  if(!hh||hh==='capri'||hh==='menu')v='home'; // 16 dic: all'apertura il Menu chiede dove andare
  else if(hh==='mascotte'||hh==='voce'||hh==='assistente')v='oggi'; // l'assistente è stato tolto (8 dic)
  if(hh==='sotto'){v='libri';setTimeout(()=>{if(S.ready)duoOpen();},0);}
  else if(DUO.el)duoClose();
  if(BC.el&&hh!=='bacheca'&&hh!=='focus')bachecaClose();
  if(hh==='bacheca'||hh==='focus'){v=S.view&&VIEWS.includes(S.view)?S.view:'oggi';setTimeout(bachecaOpen,0);}
  if(!VIEWS.includes(v))v='home';
  const prevV=document.body.dataset.pv,vt=!!prevV&&prevV!==v&&S.ready&&fxVT();
  if(prevV&&prevV!==v)SCR[prevV]={y:scrollY,at:Date.now()}; /* ricordo dove eri arrivato nella sezione che lasci */
  if(prevV&&prevV!==v)for(const k in HINTS){const t=HINTS[k];if(t&&t.isConnected)t.remove();} /* i suggerimenti valgono per la sezione che lasci */
  S.view=v;document.body.dataset.v=v;
  const swap=()=>{
  VIEWS.forEach(x=>{$('#v-'+x).hidden=x!==v;});
  $$('[data-nav]').forEach(a=>{a.classList.toggle('on',a.dataset.nav===v);if(a.dataset.nav===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  navMenuOn();
  document.body.dataset.pv=v;if(prevV!==v&&!vt){const el=$('#v-'+v);el.classList.add('enter'); /* la sezione era nascosta: l'animazione d'ingresso riparte da sola, senza forzare un'impaginazione (void offsetWidth costava ~10 ms) */clearTimeout(el._et);el._et=setTimeout(()=>el.classList.remove('enter'),900);}
  if(v==='ticket'&&LAZY.ticket&&LAZY.ticket.dirty)renderTickets();
  // Oggi, Note e Diary si ridisegnano all'ingresso solo se nel frattempo è cambiato qualcosa (o dopo un minuto, per orari e saluti)
  const fresh=k=>LAZY[k]&&!LAZY[k].dirty&&LAZY[k].at&&(k==='oggi'?Date.now()-LAZY[k].at<60e3:isoDay(new Date(LAZY[k].at))===isoDay()); // 16 dic: Note e Diary non hanno orari: si ridisegnano solo se cambia qualcosa o il giorno
  if(v==='home')renderHome();else if(v==='oggi'){if(!fresh('oggi'))renderOggi();}else if(v==='quaderni'){if(S.qDirty||!fresh('quaderni')){S.qDirty=false;renderQuaderni();}}else if(v==='calendario')renderCal();else if(v==='musica'){muLoadLib();renderMusic();}else if(v==='libri'){renderLibri();gpStart();}else if(v==='fitness')renderFitness();else if(v==='impostazioni')renderImpostazioni();
  try{if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});}catch(e){}
  requestAnimationFrame(()=>navPill()); // misura dopo il disegno: dentro il cambio di sezione obbligava a ricalcolare la pagina due volte
  const sp=SCR[v],sy=sp&&Date.now()-sp.at<15*60e3?sp.y:0;TOPH.skip=performance.now()+400;document.body.classList.remove('top-hide');if(v==='quaderni'&&sy)qFill(sy);scrollTo(0,sy);};
  /* transizione nativa: la vecchia sezione scivola via, la nuova entra dal lato giusto (barra e lettore restano fermi) */
  if(vt){document.documentElement.dataset.vtd=VIEWS.indexOf(v)<VIEWS.indexOf(prevV)?'b':'f';try{const t=document.startViewTransition(swap);/* cambi di sezione ravvicinati: la transizione saltata non è un errore */t.ready.catch(()=>{});t.finished.catch(()=>{});}catch(e){swap();}}else swap();
}
addEventListener('hashchange',route);
/* scorrimento ricordato per sezione (15 minuti): tornando a Musica ritrovi il punto dell'elenco dove eri.
   Toccare di nuovo la sezione in cui sei: torna in cima (e in Musica, se eri dentro un artista/album/playlist, torna all'elenco). */
const SCR={};
/* ================= DESIGN (8 dic) =================
   - stati vuoti con la mascotte Bit (al posto dell'icona) e il pulsante giusto
   - pillola della barra delle sezioni che scivola da una voce all'altra
   - macchia d'inchiostro dal punto toccato sui pulsanti + vibrazione breve su Android */
function emptyBot(k){return `<span class="eb">${nk(NKM[k]||'seduto')}</span>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-empty]');if(!b)return;const k=b.dataset.empty;
  if(k==='tfreset'){S.tf={status:S.tf.status,cat:'',urg:0,q:'',sort:S.tf.sort,late:false,soon:false,view:S.tf.view};const q=$('#t-q');if(q)q.value='';['#t-cat','#t-urg'].forEach(x=>{const el=$(x);if(el)el.value=x==='#t-urg'?'0':'';});renderTickets();}
  else if(k==='ticket')ticketModal();else if(k==='nota')noteModal();else if(k==='diary')diaryModal();});
/* 23 dic: sul telefono la barra ha cinque voci; nelle sezioni che si aprono dal Menu (Libri, Fitness, Calendario) resta segnato il Menu */
function navMenuOn(){const h=$('.nav [data-nav=home]'),a=$(`.nav [data-nav="${S.view}"]`);if(h&&a)h.classList.toggle('on',S.view==='home'||getComputedStyle(a).display==='none');}
/* 23 dic: «Altro» nelle intestazioni del telefono: mostra i pulsanti usati di rado */
document.addEventListener('click',e=>{const b=e.target.closest('.h-more');if(!b)return;b.setAttribute('aria-expanded',String(b.closest('.hero').classList.toggle('open')));});
function navPill(instant){const nav=$('.nav');if(!nav)return;let p=nav.querySelector('.nav-pill');if(!p){p=document.createElement('i');p.className='nav-pill';p.setAttribute('aria-hidden','true');nav.prepend(p);}
  const a=nav.querySelector('a.on');if(!a||!a.offsetParent){p.style.opacity='0';return;}
  if(instant||!p.dataset.ok)p.style.transition='none';
  p.style.width=a.offsetWidth+'px';p.style.height=a.offsetHeight+'px';p.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;p.style.opacity='1';
  if(instant||!p.dataset.ok){p.offsetWidth;p.style.transition='';p.dataset.ok=1;}}
addEventListener('resize',()=>{navMenuOn();navPill(true);},{passive:true});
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
{let y0=-1,acc=0,tk=0;const mq=matchMedia('(max-width:699px)'); /* 16 dic: y0 parte da -1 e non da scrollY: leggerlo qui, mentre la pagina si apre, obbligava il browser a impaginare tutto una volta in più */
  addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;const y=scrollY,d=y0<0?0:y-y0;y0=y;
    if(!mq.matches||y<80||!OV.hidden||performance.now()<TOPH.skip){if(y<80||!mq.matches)document.body.classList.remove('top-hide');acc=0;return;}
    acc=(d*acc>0?acc:0)+d;
    if(acc>28)document.body.classList.add('top-hide');else if(acc<-14)document.body.classList.remove('top-hide');});},{passive:true});}
/* 18 dic: barra laterale da PC comprimibile (scelta ricordata) e intestazione compatta scorrendo (classe a soglia, una sola misura quando cambia) */
const SBQ=matchMedia('(min-width:1100px) and (min-height:501px)');
{const t=$('#sb-tog');const lab=()=>t.setAttribute('aria-label',document.documentElement.classList.contains('sb-mini')?'Allarga la barra laterale':'Comprimi la barra laterale');
  if(t){lab();t.addEventListener('click',()=>{const on=document.documentElement.classList.toggle('sb-mini');lsSet('capri-sb',on?'mini':'');lab();});}}
{let cur=null,tk=0;const mq=matchMedia('(min-width:700px)');
  const off=()=>{if(cur){cur.classList.remove('hmin');cur.style.removeProperty('--hgap');cur.style.removeProperty('--hth');document.documentElement.style.removeProperty('--hmh');cur=null;}};
  const tick=()=>{tk=0;const v=S.view&&document.getElementById('v-'+S.view),h=mq.matches&&v&&!v.hidden?v.querySelector(':scope>.hero'):null;
    if(h!==cur&&cur)off();if(!h)return;const y=scrollY;
    if(cur){if(y<cur._hy)off();return;}
    const th=SBQ.matches?0:Math.max(0,($('.top')||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom),r=h.getBoundingClientRect();
    if(r.bottom>th+60||r.height<120)return;
    const full=r.height;h.classList.add('hmin');h.style.setProperty('--hth',th+'px');const mini=h.offsetHeight;h.style.setProperty('--hgap',Math.max(0,full-mini)+'px');document.documentElement.style.setProperty('--hmh',mini+'px'); /* barra filtri e pannello di dettaglio restano sotto la striscia, non coperti */
    h._hy=y+r.bottom-th-100;cur=h;};
  addEventListener('scroll',()=>{if(!tk)tk=requestAnimationFrame(tick);},{passive:true});
  addEventListener('resize',()=>off(),{passive:true});addEventListener('hashchange',()=>off());}
document.addEventListener('click',e=>{const a=e.target.closest('[data-nav]');if(!a||a.dataset.nav!==S.view||e.ctrlKey||e.metaKey)return;e.preventDefault();
  if(scrollY>8){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
  if(S.view==='musica'&&MU.sel){MU.sel=null;MU.limit=200;renderMusic();}});
/* le sezioni nascoste non si ridisegnano a ogni modifica: si segnano «da rifare» e si aggiornano quando le apri (meno lavoro = niente scatti) */
const LAZY={};
{const wrap=(v,f)=>{LAZY[v]={f,dirty:false};return function(){if(LAZY.bulk||(S.view&&S.view!==v)){LAZY[v].dirty=true;return;}LAZY[v].dirty=false;LAZY[v].at=Date.now();return f.apply(this,arguments);};};
  renderTickets=wrap('ticket',renderTickets);renderOggi=wrap('oggi',renderOggi);renderQuaderni=wrap('quaderni',renderQuaderni);} /* renderNotes e renderDiary chiamano renderQuaderni */
/* 16 dic: quando il telefono è libero preparo le sezioni nascoste rimaste «da rifare», una per volta: entrandoci sono già pronte.
   requestIdleCallback dove c'è (Chrome, Android), altrimenti un piccolo ritardo (Safari). Mai durante un trascinamento o con una finestra aperta. */
const idle=(fn,t)=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:t}):setTimeout(()=>fn({timeRemaining:()=>16}),Math.min(t,400));
let WARM_T=0;
function warmViews(){clearTimeout(WARM_T);WARM_T=setTimeout(()=>{const step=()=>{if(!S.ready)return;const v=['oggi','ticket','quaderni'].find(k=>LAZY[k]&&LAZY[k].dirty&&S.view!==k);if(!v)return;
    idle(dl=>{if(!LAZY[v].dirty||S.view===v||!OV.hidden){if(LAZY[v].dirty)warmViews();return;}if(dl.timeRemaining&&dl.timeRemaining()<6&&!dl.didTimeout){step();return;}
      try{LAZY[v].dirty=false;LAZY[v].at=Date.now();LAZY[v].f();}catch(e){LAZY[v].dirty=true;}step();},3000);};step();},1200);} /* chiamo la funzione vera (f), non quella «rimandata»: S.view resta quello reale, quindi niente suggerimenti a schermo per sezioni nascoste */
/* scorciatoie da tastiera (computer) */
document.addEventListener('keydown',e=>{if(!OV.hidden||e.ctrlKey||e.metaKey||e.altKey||(PANE.on&&DLG.contains(e.target)))return;const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;if(!S.ready)return;
  const k=e.key;const go=h=>{e.preventDefault();location.hash=h;};
  if(k==='0')go('#home');else if(k==='1')go('#oggi');else if(k==='2')go('#ticket');else if(k==='3')go('#quaderni');else if(k==='4')go('#libri');else if(k==='5')go('#musica');else if(k==='6')go('#calendario');
  else if((k==='n'||k==='N')&&e.shiftKey){e.preventDefault();noteModal(null);}else if(k==='n'||k==='N'){e.preventDefault();ticketModal(null);}
  else if(k==='e'||k==='E'){e.preventDefault();eventModal(null);}else if(k==='d'||k==='D'){e.preventDefault();diaryModal(null);}else if(k==='/'){e.preventDefault();findModal();}
  else if(k==='a'||k==='A'){e.preventDefault();$('#add-btn').click();}
  else if(k===' '&&MU.qi>=0&&AU.src){e.preventDefault();mToggle();}else if(k==='ArrowRight'&&e.shiftKey&&MU.qi>=0){mNext();}else if(k==='ArrowLeft'&&e.shiftKey&&MU.qi>=0){mPrev();}
  else if(k==='?'){e.preventDefault();openModal(`<div class="mh"><h2>Scorciatoie</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div class="kbs">${[['0','Menu iniziale'],['1 … 6','Oggi, Ticket, Quaderni, Libri, Musica, Calendario'],['N','Nuovo ticket'],['Shift N','Nuova nota'],['E','Nuovo appuntamento'],['D','Nuova pagina nei Quaderni'],['A','Aggiungi (menu +)'],['/ oppure Ctrl K','Cerca in tutto Capri'],['Spazio','Play / pausa'],['Shift ← →','Brano precedente / successivo'],['Ctrl Invio','Salva la finestra aperta'],['Esc','Chiudi la finestra'],['?','Questo elenco']].map(([a,b])=>`<div><kbd>${a}</kbd><span>${b}</span></div>`).join('')}</div>`);}});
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

SUBS.tickets=docs=>{S.tickets=docs.map(d=>({...clone(d.data),id:d.id}));S.loaded.t=1;renderTickets();renderOggi();if(BC.el)bachecaDraw();};
SUBS.config=docs=>{const m=docs.find(d=>d.id==='main');S.cfg=m?clone(m.data):null;ntUiApply(ntUi());renderTickets();renderOggi();};
SUBS.push=()=>{renderOggi();};
SUBS.diary=docs=>{S.diary=docs.map(d=>({...clone(d.data),id:d.id}));renderDiary();renderOggi();edFresh('diary');};
SUBS.calfeed=()=>{if(S.view==='calendario')renderCal();};SUBS.calstate=SUBS.calfeed;
SUBS.note=docs=>{S.notes=docs.map(d=>({...clone(d.data),id:d.id}));renderNotes();renderOggi();edFresh('note');};

const gate=$('#gate');
function gateShow(mode,msg){bootEnd();gate.hidden=false;if(mode==='login')try{localStorage.removeItem('capri-pre');}catch(e){}$('#g-login').hidden=mode!=='login';$('#g-mfa').hidden=mode!=='mfa';if(mode==='mfa')setTimeout(()=>$('#g-code').focus(),50);$('#g-setup').hidden=mode!=='setup';$('#g-msg').textContent=msg||'';$('#g-msg').hidden=!msg;}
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
$('#g-mfa-out').onclick=async()=>{try{await SB.auth.signOut();}catch(e){}await escoDavvero();location.reload();};
/* 17 dic: fine della schermata di avvio (#boot in shell.html). Se non si vedeva ancora la tolgo e basta; se si vedeva smette subito di
   bloccare i tocchi e sfuma: resta al più ~0,4 s in più perché la luna finisca di salire, mai oltre 1 s dai dati pronti. */
function bootEnd(){const b=document.getElementById('boot');if(!b||b._end)return;b._end=1;const o=+getComputedStyle(b).opacity;if(!(o>.05)){b.remove();return;}
  b.style.pointerEvents='none';b.style.opacity=o;b.style.animation='none';void b.offsetWidth;b.style.transition='opacity .45s';
  setTimeout(()=>{b.style.opacity='0';setTimeout(()=>b.remove(),500);},o<.9?380:120);}
async function start(session){
  UID=session.user.id;EMAIL=session.user.email||'';gate.hidden=true;if(!S.ready)setSync('Caricamento…','warn');
  const wasOff=OFFL.on;OFFL.on=false;await unsLoad();
  try{await loadAll();clearInterval(OFFL.rt);syncState();if(UNS.size)setTimeout(unsFlush,300);}
  catch(e){if(netErr(e)&&(wasOff||await offlineStart())){OFFL.on=true;syncState();return;}setSync('Archivio non raggiungibile','err');showErr(e);S.loaded={t:1,w:1,s:1};S.ready=true;bootEnd();renderTickets();renderOggi();renderQuaderni();return;}
  $('#errbar').hidden=true;try{if(LOCAL)localStorage.setItem('capri-pre','1');else localStorage.removeItem('capri-pre');}catch(e){} /* la prossima apertura chiede i dati in anticipo (vedi la testa di shell.html) */
  S.loaded={t:1,w:1,s:1};S.ready=true;bootEnd();setTimeout(bozzaCheck,900);if(S.view==='home')renderHome();warmViews();renderOggi();renderQuaderni();if(S.view==='calendario')renderCal();if(S.view==='musica'){muLoadLib();renderMusic();} /* 23 dic: aprendo Capri direttamente lì (segnalibro, notifica) restavano vuoti */
  if(S.view==='fitness')renderFitness();if(LB.err){LB.err='';LB.list=null;}if(S.view==='libri')renderLibri();if(location.hash==='#sotto')duoOpen();if(BC.el)bachecaDraw();setTimeout(trashPurge,5000);
  addWeekly().catch(()=>{});
  mUI();if(S.view==='musica'){muLoadLib();renderMusic();}else if(muHost())muLoadLib();
  if(!LOCAL){const h=lastBeat();if(!h||Date.now()-h.at>6*3600e3)beat().catch(()=>{});}
  movedBanner();
  try{SB.channel('docs-'+UID).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'user_id=eq.'+UID},onRealtime).subscribe();}catch(e){}
  let lastLoad=Date.now();
  // versione nuova sul tablet: quando torni sulla pagina, se non suona musica e non c'è una finestra aperta, ricarico da solo
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.newVer&&(NATIVE?!RD.el:AU.paused&&!PANE.on&&!document.querySelector('.ov:not([hidden]),.uia')))location.reload();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastLoad>20000&&!pendN){lastLoad=Date.now();loadAll().catch(()=>{});}});
}
/* 21 dic: avvio senza server (rete assente, tablet spento): l'ultima copia da IndexedDB, subito, senza fermarsi al login */
/* 23 dic: «Esci» cancella anche la copia offline. Prima restava sul dispositivo e, col server spento, Capri si riapriva da sola con tutti i dati senza chiedere l'accesso.
   Le modifiche non ancora arrivate al server restano in coda (se ci sono) e partono al prossimo accesso. */
async function escoDavvero(){OFFL.have=false;clearTimeout(OFFL.snapT);lsSet('capri-uscita',String(Date.now()));await IDB.del('snap');if(!UNS.size&&!INF.size)await IDB.del('uns');await authStorage.removeItem('capri-login-at');await authStorage.removeItem('capri-visto');}
addEventListener('storage',e=>{if(e.key==='capri-uscita'&&e.newValue){OFFL.have=false;clearTimeout(OFFL.snapT);IDB.del('snap');}}); /* «Esci» in un'altra scheda: questa non riscrive più la copia */
async function offlineStart(){const sn=await IDB.get('snap');if(!sn||!sn.c||(UID&&sn.uid!==UID))return false;
  const at=await vistoAt();if(at&&Date.now()-at>OFF_TTL)return false;
  UID=sn.uid;EMAIL=EMAIL||sn.email||'';OFFL.on=true;await unsLoad();cacheFromSnap(sn);OFFL.have=true;gate.hidden=true;$('#errbar').hidden=true;
  for(const k in CACHE)emit(k);
  S.loaded={t:1,w:1,s:1};S.ready=true;bootEnd();if(S.view==='home')renderHome();warmViews();renderOggi();renderQuaderni();if(S.view==='fitness')renderFitness();if(S.view==='calendario')renderCal();if(S.view==='musica')renderMusic();
  try{mUI();}catch(e){}syncState();
  toast(`Offline: vedi la copia di ${relTime(sn.at)}. Quello che cambi parte appena torna il collegamento`,'err');
  clearInterval(OFFL.rt);OFFL.rt=setInterval(offRetry,15000);return true;}
async function offRetry(force){if(!OFFL.on||OFFL.busy||(!force&&!navigator.onLine))return;OFFL.busy=1;
  try{const{data,error}=await SB.auth.getSession();const ses=data&&data.session;
    const at=ses?await loginAt():0,old=at&&Date.now()-at>LOGIN_TTL;if(old)try{await SB.auth.signOut();}catch(e){}
    if(ses&&!old)await proceed(ses);
    else if(!error){clearInterval(OFFL.rt);OFFL.on=false;S.ready=false;gateShow('login','La sessione è scaduta: entra di nuovo. Le modifiche fatte offline restano su questo dispositivo e partono dopo l’accesso.');}}
  catch(e){}OFFL.busy=0;syncState();}
const PQ_N={fitness:'Fitness',config:'Impostazioni',cestino:'Cestino',pomodoro:'Pomodoro',music:'Musica',libri:'Libri'};
function pendModal(){const L=[...new Map([...INF,...UNS])].sort((a,b)=>(b[1].at||0)-(a[1].at||0)),off=OFFL.on||!navigator.onLine;
  openModal(`<div class="mh"><h2>${off?'Offline':'In attesa del server'}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>
  <p class="mini" style="margin-top:0">${off?'Capri lavora sull’ultima copia salvata su questo dispositivo. ':''}${L.length?`${L.length===1?'Questa modifica è':'Queste '+L.length+' modifiche sono'} al sicuro qui e ${L.length===1?'parte':'partono'} da sole appena il server risponde.`:'Nessuna modifica in attesa: è tutto salvato.'}</p>
  <div id="pq-l">${L.map(([p,x])=>{const[c,id]=p.split('/');const d=x.del?((CACHE.cestino&&CACHE.cestino.get(c+'~'+id))||{}).data:x.d;
    return `<div class="tr-r"><div><small>${esc(TRASH[c]||PQ_N[c]||c)} · ${x.del?'eliminazione':'modifica'} · ${relTime(x.at||Date.now())}</small><b>${esc(trashTitle(c,d))}</b></div></div>`;}).join('')}</div>
  <div class="mf"><span class="sp"></span><button class="btn ghost" data-close type="button">Chiudi</button><button class="btn pri" id="pq-go" type="button">Riprova ora</button></div>`);
  $('#pq-go').onclick=async()=>{const b=$('#pq-go');b.disabled=true;b.textContent='Riprovo…';
    if(OFFL.on)await offRetry(true);else await unsFlush();await sleep(300);
    if(!$('#pq-go'))return;closeModal();if(UNS.size||OFFL.on)toast(OFFL.on||!navigator.onLine?'Ancora offline: riprovo da solo':'Il server non risponde ancora: riprovo da solo','err');else toast('Sincronizzato','ok');};}
/* ---------- stato del tablet e copia cifrata (solo Capri Server) ---------- */
const fmtB=b=>b==null?'—':b>=1073741824?(b/1073741824).toFixed(1).replace('.',',')+' GB':b>=1048576?Math.round(b/1048576)+' MB':Math.max(1,Math.round(b/1024))+' KB';
async function tabletModal(){
  openModal(`<div class="mh"><h2>Stato del tablet</h2><button class="x" data-close aria-label="Chiudi">×</button></div><div id="tb-st"><p class="mini">Chiedo al tablet…</p></div><div class="mf"><span class="sp"></span><button class="btn pri" data-close type="button">Chiudi</button></div>`);
  try{const j=await (await fetch('api/stato/tablet',{cache:'no-store'})).json();const el=$('#tb-st');if(!el)return;
    const b=j.batteria,d=j.disco,row=(k,v,c)=>`<div class="tb-r"><span>${k}</span><b${c?` style="color:${c}"`:''}>${v}</b></div>`;
    const upd=Math.floor((j.ora-j.acceso)/60000),up=upd<60?upd+' min':upd<2880?Math.floor(upd/60)+' ore':Math.floor(upd/1440)+' giorni';
    el.innerHTML=`<div class="tb">${row('Batteria',b?`${b.pct}%${b.carica?' · in carica':''}`:'— <span class="mini">(installa l\'app Termux:API per vederla)</span>',b&&b.pct<20&&!b.carica?'var(--cpp)':'')}
      ${row('Spazio libero',d?`${fmtB(d.libero)} su ${fmtB(d.totale)}`:'—',d&&d.libero<2*1073741824?'var(--cpp)':'')}
      ${row('Acceso da',up)}${row('Musica',j.musica.ok?`✓ ${j.musica.brani.toLocaleString('it-IT')} brani`:'✗ non risponde',j.musica.ok?'var(--cpg)':'var(--cpp)')}
      ${row('Dati',`${j.dati.elementi.toLocaleString('it-IT')} elementi · ${fmtB(j.dati.peso)} + allegati ${fmtB(j.dati.allegati)}`)}
      ${row('Ultima copia',j.backup.ultimo?j.backup.ultimo.split('-').reverse().join('/'):'mai','')}
      ${row('Scarica musica',j.yt&&j.ffmpeg?'✓ pronto'+(j.ytv?' · yt-dlp '+esc(j.ytv):''):'✗ manca '+(!j.yt?'yt-dlp':'ffmpeg'),j.yt&&j.ffmpeg?'':'var(--cpp)')}
      ${row('Versione',`server ${esc(j.server)}${j.build?' · aggiornato il '+esc(j.build):''}`)}
      ${j.guardiano?row('Capri Guardiano',j.guardiano.visto&&j.ora-j.guardiano.visto<5*60e3?'✓ veglia sul server':'✗ non installato o fermo',j.guardiano.visto&&j.ora-j.guardiano.visto<5*60e3?'var(--cpg)':'var(--og)'):''}
      ${j.aggiornamento?row('Aggiornamento automatico',`${j.aggiornamento.on?'✓ acceso':'spento'}${j.aggiornamento.inCorso?' · in corso…':j.aggiornamento.nuova?` · nuova versione ${esc(j.aggiornamento.nuova)}${j.aggiornamento.attesa?' (aspetto: '+esc(j.aggiornamento.attesa)+')':''}`:''}`,j.aggiornamento.on?'var(--cpg)':''):''}
      ${j.aggiornamento&&j.aggiornamento.ultimo?row('Ultimo aggiornamento',`${new Date(j.aggiornamento.ultimo.at).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · ${esc(j.aggiornamento.ultimo.msg)}`,j.aggiornamento.ultimo.ok?'':'var(--cpp)'):''}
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
  d.style.cssText='position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:90;max-width:min(560px,calc(100vw - 24px));border-color:var(--cpg);box-shadow:3px 3px 0 var(--ink)';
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
$('#sync').addEventListener('click',()=>{const s=$('#sync');if(S.ready&&(UNS.size||INF.size||OFFL.on||!navigator.onLine)){pendModal();return;}if(s.classList.contains('err')&&$('#errbar').hidden===false){$('#errbar').scrollIntoView({block:'center'});}else toast(s.title||'');});
const IDB={p:null,open(){return this.p=this.p||new Promise(res=>{try{const r=indexedDB.open('capri',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}});},
  async run(mode,fn){const db=await this.open();if(!db)return null;return new Promise(res=>{try{const tx=db.transaction('kv',mode);const q=fn(tx.objectStore('kv'));tx.oncomplete=()=>res(q&&q.result!==undefined?q.result:null);tx.onerror=()=>res(null);}catch(e){res(null);}});},
  get(k){return this.run('readonly',s=>s.get(k));},set(k,v){return this.run('readwrite',s=>s.put(v,k));},del(k){return this.run('readwrite',s=>s.delete(k));}};
const authStorage={
  async getItem(k){let v=null;try{v=localStorage.getItem(k);}catch(e){}if(v==null){v=await IDB.get(k);if(v!=null)try{localStorage.setItem(k,v);}catch(e){}}return v;},
  async setItem(k,v){try{localStorage.setItem(k,v);}catch(e){}await IDB.set(k,v);},
  async removeItem(k){try{localStorage.removeItem(k);}catch(e){}await IDB.del(k);}
};
const LOGIN_TTL=48*3600e3;
/* 24 dic: la copia offline si apre fino a 7 giorni dopo l'ultimo collegamento riuscito al server ('capri-visto'); appena il server risponde valgono di nuovo le 48 ore */
const OFF_TTL=7*864e5;
async function vistoAt(){const v=await authStorage.getItem('capri-visto');return Math.max(v?+v:0,await loginAt());}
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
  for(let i=0;i<3&&!session;i++){let down=false;try{const{data,error}=await SB.auth.getSession();session=data&&data.session;if(!session&&!error)break;if(error&&netErr(error))down=true;}catch(e){down=true;}
    if(!session&&down&&await offlineStart()){setTimeout(offRetry,3000);return;} /* server muto ma sessione nota: si parte dalla copia salvata */
    if(!session)await sleep(1200);}
  if(session){
    const at=await loginAt();
    if(at&&Date.now()-at>LOGIN_TTL){try{await SB.auth.signOut();}catch(e){}gateShow('login','Sono passate 48 ore dall’ultimo accesso: entra di nuovo.');return;}
    if(!at)await authStorage.setItem('capri-login-at',String(Date.now()));
    proceed(session);
  }else gateShow('login','');
}
ticketModal=paneWrap(ticketModal,'ticket');noteModal=paneWrap(noteModal,'quaderni');diaryModal=paneWrap(diaryModal,'quaderni');fotoModal=paneWrap(fotoModal,'quaderni');paneSetup();
boot();
}

