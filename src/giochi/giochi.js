/* ================= GIOCHI (24 dic): sezione «Gran Casinò» =================
   Nico apre la sala, il QR porta gli altri su /giochi (server/giochi.html + server/giochi.mjs). Qui c'è la sala di Nico
   e, fra i due segni PARTITA, il disegno della partita: server/giochi.mjs lo mette uguale anche nella pagina degli ospiti
   (quindi lì in mezzo niente funzioni di Capri: né esc, né $, né toast).
   Tema suo, uguale nei quattro stili di Capri: classi gx-… e gi-…, mai .btn/.card/.hero (i temi le ridipingono). */
/*PARTITA*/
const GXC=['#b3261e','#1f7a4d','#27509b','#6d3b8c','#a8500f','#1d6b78','#8a2c5b','#3d3a38','#5b6b1e','#4a4fb0','#7a4a2a','#2f5d50']; /* come COLORI in server/giochi.mjs */
const gxE=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gxChip=g=>`<i class="gx-f" style="--c:${GXC[g.col]||GXC[0]}" aria-hidden="true">${gxE((Array.from(g.nome)[0]||'?').toUpperCase())}</i>`;
const GXI={impostore:'M4 8q8-4 16 0v3q-1 6-5 6-2 0-3-3-1 3-3 3-4 0-5-6ZM7.5 11h2M14.5 11h2',probabile:'M8 21v-7l-2.5-3V7M8 14h7l2-6M10 10V3.5M13 10V4M16 9V5',scritto:'M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3M12 20h8',fronte:'M6 3h12v18H6ZM9 8h6M9 11.5h6M9 15h3',disegna:'M12 3a9 9 0 1 0 0 18q2 0 1.5-2-.8-3 2.5-3 5 0 5-4 0-9-9-9ZM8 9v.1M12 7v.1M16 9v.1M7 13v.1',mani:'M9 3h6v5H9ZM7 9.5h10v5H7ZM8 16h3v5H8ZM13 16h3v5h-3Z',borsa:'M3 20h18M4 15l5-5 4 3 7-9M15 4h5v5',astronave:'M12 2q5 4 5 11l-2 4H9l-2-4q0-7 5-11ZM12 8v3M7 13l-3 4 3 1M17 13l3 4-3 1M10 20h4',lupus:'M4 3l4 4h8l4-4v9l-8 9-8-9ZM8.5 11h.1M15.5 11h.1M10.5 16h3'};
/* il medaglione del gioco: una fiche col suo disegno e il suo colore */
const GXK={impostore:'#b3261e',probabile:'#27509b',scritto:'#1d6b78',fronte:'#a8500f',disegna:'#6d3b8c',mani:'#1f7a4d',borsa:'#5b6b1e',astronave:'#4a4fb0',lupus:'#2b3566'};
const gxMed=(id,cl)=>`<i class="gx-f gx-med${cl?' '+cl:''}" style="--c:${GXK[id]||GXC[0]}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${GXI[id]||''}"/></svg></i>`;
/* podio della serata: i primi tre, se hanno già vinto qualcosa */
const gxPodio=s=>{const t=s.punti.slice(0,3);if(t.length<3||!t[2].p)return '';return `<ol class="gx-pod" aria-hidden="true">${[1,0,2].map(i=>`<li class="p${1+t.filter(x=>x.p>t[i].p).length}">${gxChip(t[i])}<b>${gxE(t[i].nome)}</b><span>${t[i].p}</span></li>`).join('')}</ol>`;};
/* chi ha vinto fiches le vede piovere, una volta sola */
function gxPioggia(){if(matchMedia('(prefers-reduced-motion:reduce)').matches||document.querySelector('.gx-pio'))return;const d=document.createElement('div');d.className='gx-pio';d.setAttribute('aria-hidden','true');
  d.innerHTML=Array.from({length:18},(_,i)=>`<i class="gx-f" style="--c:${GXC[i%GXC.length]};left:${(i*37+11)%96}%;animation-delay:${(i*.11).toFixed(2)}s;width:${26+i%4*8}px;height:${26+i%4*8}px"></i>`).join('');(document.querySelector('#gx')||document.body).append(d);setTimeout(()=>d.remove(),5200);}
const gxPers=n=>n===1?'Manca 1 persona':`Mancano ${n} persone`;
/* gli aggiornamenti arrivano in ogni momento: finché c'è un dito giù non si ridisegna niente, si recupera appena si alza */
const GXD={giu:false,coda:new Map(),t:0};
function gxCalmo(k,fn){if(GXD.giu)GXD.coda.set(k,fn);else fn();}
function gxAlza(){clearTimeout(GXD.t);GXD.t=setTimeout(()=>{GXD.giu=false;const c=[...GXD.coda.values()];GXD.coda.clear();c.forEach(f=>f());},90);}
addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#gx,#sala')){clearTimeout(GXD.t);GXD.giu=true;}},true);
['pointerup','pointercancel','blur'].forEach(k=>addEventListener(k,()=>{if(GXD.giu)gxAlza();},true));
document.addEventListener('visibilitychange',()=>{if(GXD.giu)gxAlza();});
/* riscrive un pezzo solo se è cambiato, e rimette il fuoco dov'era */
function gxMetti(el,h){if(el._h===h)return;const a=document.activeElement;let q='';
  if(a&&a!==el&&el.contains(a))q=['gx','gp','id','v','m'].filter(k=>a.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('');
  el._h=h;el.innerHTML=h;if(q){const b=el.querySelector(q);if(b)b.focus({preventScroll:true});}}
/* posti: chi c'è, più quelli che servono a chiudere la riga da quattro */
const gxPosti=(s,riga)=>{let h=s.gg.map(riga).join('');for(let i=s.gg.length;i<Math.min(s.max,Math.ceil(s.gg.length/4)*4);i++)h+='<li class="gx-lib" aria-hidden="true"><span class="gx-v"></span></li>';return h;};
const gxClass=(s,sotto,piu)=>`<ol class="gi-cl">${s.punti.map(x=>`<li>${gxChip(x)}<span><b>${gxE(x.nome)}</b>${sotto&&sotto(x.id)?`<small>${sotto(x.id)}</small>`:''}</span>${piu&&piu(x.id)?`<em>+${piu(x.id)}</em>`:''}<strong>${x.p}</strong></li>`).join('')}</ol>`;
/* la partita. manda(mossa) → Promise; esci = solo ospiti; extra() = solo Nico, il pannello «Gestisci» */
function gxImpostore(root,o){
  root.className='gp';root.innerHTML='<div class="gi-t"></div><p class="gi-e" role="alert" hidden></p><div class="gi-b"></div><button type="button" class="gi-carta" data-tieni hidden><span class="gi-d">Tieni premuto<small>per vedere la tua parola</small></span><span class="gi-f" aria-live="assertive"></span></button><div class="gi-a"></div><div class="gi-x"></div>';
  const q=c=>root.querySelector(c),T=q('.gi-t'),E=q('.gi-e'),B=q('.gi-b'),C=q('.gi-carta'),A=q('.gi-a'),X=q('.gi-x');
  let s=null,passo=-1,sel='',vista=0,conf='',cT=0,occ=false,err='',gest=false;
  const host=()=>s.gg.find(g=>g.host)||{nome:'Nico'};
  const nome=id=>{const c=s.gioco.chi.find(x=>x.id===id)||s.punti.find(x=>x.id===id);return c?gxE(c.nome):'?';};
  const due=(k,a,b,cl)=>`<button type="button" class="${cl||'gx-l'}" data-gp="${k}" data-due>${conf===k?b:a}</button>`;
  const b=(k,t,no)=>`<button type="button" class="gx-b" data-gp="${k}"${no||occ?' disabled':''}>${t}</button>`;
  function testa(G,tu){let t='',p='';const n=G.chi.length;
    if(G.fase==='ruolo'){t=tu.gioca?'La tua carta':'Round in corso';p=tu.gioca?(G.quanti>1?'Fra voi ci sono due impostori.':'Tutti hanno la stessa parola, tranne uno.'):'Stanno guardando le carte.';}
    else if(G.fase==='giro'){t=G.giro===1?'Primo giro':'Secondo giro';p='A turno, a voce: una parola collegata.';}
    else if(G.fase==='voto'){t=G.quanti>1?'Chi è un impostore?':'Chi è l’impostore?';p=`Hanno votato ${G.votato.length} di ${n}`;}
    else if(G.fase==='ultima'){t=G.scoperto===s.io?'Ti hanno scoperto':`Era ${nome(G.scoperto)}!`;p=G.scoperto===s.io?'Ultima possibilità: qual era la parola?':'Impostore scoperto. Ora prova a indovinare la parola fra quattro.';}
    else{const e=G.esito;t=e.come==='annullato'?'Round annullato':e.come==='scoperto'?'Impostore scoperto':e.come==='indovina'?'Scoperto, ma indovina':G.quanti>1?'La fanno franca':'La fa franca';
      p=e.come==='annullato'?gxE(e.testo):e.come==='franca'?(e.eletto?`Avete accusato ${nome(e.eletto)}, ma non c’entrava.`:Object.keys(e.voti).length?'Parità: nessuno è stato scoperto.':'Non ha votato nessuno.'):e.scelta?`${nome(G.scoperto)} ha scelto «${gxE(e.scelta)}».`:`${nome(G.scoperto)} non ha risposto.`;}
    return `<span class="gi-r">${gxMed('impostore')}L’impostore, round ${G.round}</span><h1>${t}</h1><p role="status">${p}</p>${tu.gioca||G.fase==='esito'?'':`<p class="gi-asp">Entri dal prossimo round</p>`}`;}
  function corpo(G,tu){
    if(G.fase==='giro')return `<ol class="gi-o${G.ordine.length>6?' gi-o2':''}">${G.ordine.map((id,i)=>{const c=G.chi.find(x=>x.id===id);return `<li class="${c.on?'':'via'}${id===s.io?' io':''}"><span>${i+1}</span>${gxChip(c)}<b>${gxE(c.nome)}</b>${!c.on?'<small>Scollegato</small>':i===0?'<small>Inizia</small>':''}</li>`;}).join('')}</ol>`;
    if(G.fase==='voto'){const fatto=!tu.gioca||tu.votato,l=G.chi.filter(c=>fatto||c.id!==s.io);
      return `<div class="gi-g${l.length>6?' gi-g4':''}${l.length===2||l.length===4?' gi-g2':''}"${fatto?'':' role="group" aria-label="Scegli chi votare"'}>${l.map(c=>{const d=`${gxChip(c)}<b>${gxE(c.nome)}</b>${!c.on?'<small>Scollegato</small>':G.votato.includes(c.id)?'<small>Ha votato</small>':''}`,k=(G.votato.includes(c.id)?'ok ':'')+(c.on?'':'via');
        return fatto?`<div class="${k}">${d}</div>`:`<button type="button" class="${k}" data-gp="sel" data-v="${c.id}" aria-pressed="${sel===c.id}">${d}</button>`;}).join('')}</div>`;}
    if(G.fase==='ultima'&&tu.opz)return `<div class="gi-q" role="group" aria-label="Le quattro parole">${tu.opz.map(w=>`<button type="button" data-gp="sel" data-v="${gxE(w)}" aria-pressed="${sel===w}">${gxE(w)}</button>`).join('')}</div>`;
    if(G.fase==='ultima')return `<div class="gi-uno">${gxChip(G.chi.find(c=>c.id===G.scoperto))}</div>`;
    if(G.fase==='esito'){const e=G.esito,F=G.fiches;
      const sotto=id=>{if(e.come==='annullato'||!G.chi.some(c=>c.id===id))return '';const v=e.voti[id]?'ha votato '+nome(e.voti[id]):'non ha votato';return e.imp.includes(id)?'impostore, '+v:v;};
      return `<div class="gi-sv"><div><small>La parola era</small><b>${gxE(e.parola)}</b></div><div><small>${e.imp.length>1?'Gli impostori erano':'L’impostore era'}</small><b>${e.imp.map(nome).join(' e ')}</b></div></div>
        <h2>Classifica della serata</h2>${gxClass(s,sotto,id=>e.giu[id])}
        <p class="gi-reg">Voti un impostore: ${F.voto} fiches. Impostore che la fa franca: ${F.franca}. Scoperto ma indovina la parola: ${F.indovina}.</p>`;}
    return '';}
  function azioni(G,tu){const H=o.host,N=gxE(host().nome);
    if(G.fase==='ruolo'){let h=tu.gioca&&!tu.visto?b('visto',vista===G.round?'Ho visto':'Prima guarda la carta',vista!==G.round):`<p>Hanno visto la carta ${G.visti} di ${G.chi.length}</p>`;
      return h+(H&&tu.visto?due('avanti','Comincia senza aspettare','Tocca ancora: si comincia'):'');}
    if(G.fase==='giro')return H?b('avanti',G.giro===1?'Secondo giro':'Si vota'):`<p>${G.giro===1?`Finito il giro, ${N} fa partire il secondo.`:`Finito il giro, ${N} apre il voto.`}</p>`;
    if(G.fase==='voto'){const c=G.chi.find(x=>x.id===sel);return (tu.gioca&&!tu.votato?b('voto',c?'Vota '+gxE(c.nome):'Scegli chi votare',!c):tu.gioca?'<p>Il tuo voto è segreto fino alla fine.</p>':'')+(H?due('avanti','Chiudi il voto adesso','Tocca ancora: chi manca non vota'):'');}
    if(G.fase==='ultima')return tu.opz?b('parola',sel?'È questa':'Scegli una parola',!sel):H?due('avanti','Vai avanti senza risposta','Tocca ancora: niente risposta'):'';
    const manca=Math.max(0,G.min-s.n),off=s.gg.filter(g=>!g.on).map(g=>gxE(g.nome));
    return H?(off.length?`<p>${off.join(', ')}: telefono scollegato, fuori dal prossimo round.</p>`:'')+b('ancora',manca?gxPers(manca):'Un’altra',manca>0)+'<button type="button" class="gx-b gx-2" data-gp="sala">Torna in sala</button>':`<p>${N} decide se farne un’altra.</p>`;}
  function disegna(){if(!s||!s.gioco)return;const G=s.gioco,tu=G.tu;
    const nuovo=passo!==G.passo;if(nuovo){sel='';conf='';err='';occ=false;}
    if(sel&&G.fase==='voto'&&!G.chi.some(c=>c.id===sel))sel='';
    root.dataset.fase=G.fase;
    gxMetti(T,testa(G,tu));E.hidden=!err;if(E.textContent!==err)E.textContent=err;
    gxMetti(B,corpo(G,tu));B.hidden=!B._h;
    C.hidden=!tu.gioca||G.fase==='esito'||G.fase==='ultima';C.classList.toggle('gi-pic',G.fase!=='ruolo');
    gxMetti(A,azioni(G,tu));A.hidden=!A._h;
    gxMetti(X,o.host?`<button type="button" class="gx-l" data-gp="gest" aria-expanded="${gest}">${gest?'Chiudi la gestione':'Gestisci la partita'}</button>${gest?o.extra(s)+due('sala','Interrompi e torna in sala','Tocca ancora: la partita finisce'):''}`:due('esci','Esci dalla sala','Tocca ancora per uscire'));
    if(nuovo){passo=G.passo;scrollTo(0,0);}}
  const giu=()=>{if(!s||!s.gioco||C.classList.contains('su'))return;const tu=s.gioco.tu;if(!tu.gioca)return;
    C.lastChild.innerHTML=`<small>${tu.imp?'Sei':'La tua parola'}</small><b>${tu.imp?'L’impostore':gxE(tu.parola)}</b><small>${tu.cat?'Categoria: '+gxE(tu.cat):'Categoria segreta'}</small>`;C.classList.add('su');vista=s.gioco.round;};
  const su=()=>{if(!C.classList.contains('su'))return;C.classList.remove('su');C.lastChild.textContent='';gxCalmo(root,disegna);};
  C.addEventListener('pointerdown',e=>{if(e.button)return;giu();});
  C.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); /* niente lente e niente selezione del testo su iPhone */
  C.addEventListener('contextmenu',e=>e.preventDefault());
  C.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();giu();}});
  C.addEventListener('keyup',su);C.addEventListener('blur',su);
  ['pointerup','pointercancel','blur'].forEach(k=>addEventListener(k,su));document.addEventListener('visibilitychange',su);
  root.addEventListener('click',e=>{const t=e.target.closest('[data-gp]');if(!t||!s||!s.gioco||occ)return;const k=t.dataset.gp;
    if(t.hasAttribute('data-due')&&conf!==k){conf=k;clearTimeout(cT);cT=setTimeout(()=>{conf='';gxCalmo(root,disegna);},4000);return disegna();}
    conf='';if(k==='sel'){sel=t.dataset.v;return disegna();}
    if(k==='gest'){gest=!gest;return disegna();}
    if(k==='esci')return o.esci();
    const m={fai:k==='ancora'?'avvia':k,passo:s.gioco.passo};if(k==='voto')m.chi=sel;if(k==='parola')m.parola=sel;
    const p=passo;occ=true;err='';disegna();
    /* 409 = il gioco è già andato avanti: il nuovo stato sta arrivando da solo */
    o.manda(m).catch(x=>{if(p===passo)err=x.message||'Non riesco a collegarmi, riprova';}).then(()=>{occ=false;gxCalmo(root,disegna);});});
  return {mostra(n){s=n;gxCalmo(root,disegna);},via(){passo=-1;vista=0;gest=false;su();}};
}
/*PARTITA*/

const GX={s:null,qr:'',link:'',err:'',busy:false,cap:0,via:'',op:{cat:'',aiuto:true,imp:1,solo:false},tav:null};
const gxMe=()=>{let n=(cfg().name||'').trim();if(!n&&EMAIL)n=cap(EMAIL.split('@')[0].replace(/[._\d]+/g,' ').trim().split(' ')[0]||'');return n||'Nico';};
/* v cresce a ogni modifica: una risposta lenta non riporta indietro la partita */
const gxNuovo=s=>{if(GX.s&&s.v<GX.s.v)return false;GX.s=s;return true;};
function gxSet(j){if(!gxNuovo(j.sala))return;GX.qr=j.qr||'';GX.link=j.link||'';GX.fino=j.fino||0;GX.err='';}
async function gxLoad(zitto){if(!LOCAL)return;try{gxSet(await dlApi('GET','api/giochi'));}catch(e){if(zitto)return;GX.err='Non riesco a leggere la sala: '+errMsg(e);}if(S.view==='giochi')renderGiochi();}
async function gxDo(b){if(GX.busy)return;GX.busy=true;GX.err='';renderGiochi();try{gxSet(await dlApi('POST','api/giochi',b));}catch(e){GX.err=errMsg(e);}GX.busy=false;renderGiochi();}
async function gxMossa(m){const j=await dlApi('POST','api/giochi',{gioco:m});if(j.sala){gxSet(j);renderGiochi();}}
const gxMie=(id,v)=>{const k='capri-gx-'+id;try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v);}catch(e){}return '';}; /* domande e parole di Nico: restano su questo dispositivo */
/* dal server, in tempo reale: chi entra, chi è pronto, come va la partita */
function gxEvent(pl){if(pl.tratti){if(GX.tav)GX.tav.tratti(pl.tratti);return;}const era=GX.s&&GX.s.aperta;if(!gxNuovo(pl.sala))return;if(!pl.sala.aperta){GX.qr=GX.link='';}else if(!GX.qr&&!GX.busy&&!pl.sala.prova){gxLoad();return;}
  if(S.view==='giochi'&&!GX.busy)renderGiochi();else if(S.view==='home'&&era!==pl.sala.aperta)homeSoon();}
/* se il telefono si è addormentato o la rete è caduta, gli eventi persi non tornano: rileggo la sala */
const gxRipassa=()=>{if(S.view==='giochi'&&!document.hidden&&GX.s&&GX.s.aperta&&!GX.busy)gxLoad(true);};
document.addEventListener('visibilitychange',gxRipassa);addEventListener('online',gxRipassa);setInterval(gxRipassa,10000);
/* durante la partita lo schermo di Nico resta acceso (da lì esce la voce): dove manca il Wake Lock, in casa su http, col solito video muto */
let gxVG=false;async function gxVeglia(on){if(on){if(wakeActive())return;gxVG=true;if(wakeApi()){try{WL=await navigator.wakeLock.request('screen');}catch(e){WL=null;}}if(!WL)wakeVideo(true);}else if(gxVG){gxVG=false;if(!wakeWanted())wakeOff();}}
function renderGiochi(){gxCalmo('sala',gxDraw);}
function gxGuscio(el,k,h){if(el._g!==k||!el.firstElementChild){el._g=k;el.innerHTML=h;return true;}return false;}
const gxInv=s=>`${GX.qr?`<img src="${GX.qr}" width="240" height="240" alt="QR per entrare nella sala">`:''}<b>Inquadra per entrare</b><span>${s.fuori?'Funziona anche fuori casa':'Solo dal Wi-Fi di casa'}, fino alle ${new Date(GX.fino||s.fine).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}</span><button class="gx-l" type="button" data-gx="link">Manda il link</button>`;
const gxVia=g=>`<button type="button" class="gx-l" data-gx="via" data-id="${esc(g.id)}">${GX.via===g.id?'Tocca ancora: esce '+esc(g.nome):'Fai uscire '+esc(g.nome)}</button>`;
/* ---------- sala prova (26 dic): giocatori finti sul server (server/giochi-prova.mjs). Da qui Nico si siede al posto di chiunque,
   regola il ritmo, salta le attese, stacca un telefono; il collaudo fa giocare da sole partite intere di tutti i giochi ---------- */
const GXP={n:7,su:false,coll:null,t:0};
async function gxProva(b){try{gxSet(await dlApi('POST','api/giochi',{prova:b}));renderGiochi();}catch(e){toast(errMsg(e),'err');}}
function gxStrum(s){const P=s.prova;if(!P)return '';const io=s.gg.find(g=>g.id===P.come)||s.gg[0],sg=(v,t)=>`<button type="button" data-gx="p-tempo" data-id="${v}" aria-pressed="${P.tempo===v}">${t}</button>`;
  return `<div class="gx-ph"><b>Sala prova</b><span>${io.host?'Sei al tuo posto':'Sei al posto di '+esc(io.nome)}</span><button type="button" class="gx-l" data-gx="p-su" aria-expanded="${GXP.su}">${GXP.su?'Chiudi':'Strumenti'}</button></div>
    <div class="gx-ps" role="group" aria-label="Siediti al posto di">${s.gg.filter(g=>g.bot||g.host).map(g=>`<button type="button" data-gx="p-come" data-id="${esc(g.id)}" aria-pressed="${g.id===io.id}" class="${g.on?'':'via'}">${gxChip(g)}<small>${esc(g.nome)}</small></button>`).join('')}</div>
    ${GXP.su?`<div class="gx-pt"><span id="gx-pl">Giocatori finti</span><div class="gx-sg" role="group" aria-labelledby="gx-pl">${sg('fermi','Fermi')}${sg('normali','Normali')}${sg('veloci','Veloci')}</div>
      <p>${P.tempo==='fermi'?'Non toccano niente: puoi guardare ogni schermata con calma.':'Giocano da soli, vedendo solo quello che vedrebbe il loro telefono.'}</p>
      <div class="gx-pb">${s.gioco&&s.gioco.fase!=='esito'?'<button type="button" class="gx-l" data-gx="p-scadi">Salta alla fase dopo</button>':''}${s.gg.length<s.max?'<button type="button" class="gx-l" data-gx="p-piu">Aggiungi un giocatore</button>':''}${io.host?'':`<button type="button" class="gx-l" data-gx="p-rete" data-id="${esc(io.id)}">${io.on?'Stacca':'Ricollega'} il telefono di ${esc(io.nome)}</button><button type="button" class="gx-l" data-gx="via" data-id="${esc(io.id)}">${GX.via===io.id?'Tocca ancora: esce '+esc(io.nome):'Fai uscire '+esc(io.nome)}</button>`}</div></div>`:''}
    ${P.guai.length?`<p class="gx-err" role="status">Errore trovato: ${P.guai.map(esc).join('; ')}</p>`:''}
    ${P.voci.length?`<div class="gx-vo" role="status"><small>A voce ti chiedono</small>${P.voci.map(v=>`<p><b>${esc(v.nome)}</b> ${esc(v.t)}</p>`).join('')}</div>`:''}`;}
const gxPz=(z,s)=>{const f=z.querySelector('.gx-ps'),x=f?f.scrollLeft:0;gxMetti(z,gxStrum(s));const g=z.querySelector('.gx-ps');if(g&&x)g.scrollLeft=x;}; /* la fila dei posti resta dov'era */
async function gxColl(via){clearTimeout(GXP.t);try{GXP.coll=await dlApi(via?'POST':'GET','api/giochi/collaudo',via?{}:undefined);}catch(e){toast(errMsg(e),'err');return;}
  if(S.view==='giochi')renderGiochi();if(GXP.coll.on)GXP.t=setTimeout(gxColl,700);}
function gxCollHtml(){const C=GXP.coll,bene=C?C.giochi.reduce((a,g)=>a+g.bene,0):0;if(!C||!C.tot)return '';
  return `<div class="gx-cr" role="status"><b>${C.on?`Partite giocate: ${C.fatte} di ${C.tot}`:bene===C.tot?`Tutto a posto: ${C.tot} partite su ${C.tot}`:`${C.tot-bene} ${plural(C.tot-bene,'partita','partite')} con problemi su ${C.tot}`}</b>
    <ul class="gx-el">${C.giochi.map(g=>`<li class="${g.guai.length?'gx-ko':''}"><b>${esc(g.nome)}</b><span>${g.prove<g.tot&&C.on?`${g.prove} di ${g.tot}`:`${g.bene} su ${g.tot}, in ${g.quanti.join(', ').replace(/, (\d+)$/,' e $1')}`}</span>${g.prove<g.tot?'':`<em>${g.guai.length?'Da rivedere':'A posto'}</em>`}${g.guai.map(x=>`<p>${esc(x)}</p>`).join('')}</li>`).join('')}</ul></div>`;}
/* i nove tavoli, da vedere anche prima di aprire la sala */
const gxTavoli=s=>!s||!s.giochi?'':`<div class="gx-tv"><h2>I nostri tavoli</h2><ul>${s.giochi.filter(g=>g.ok).map(g=>`<li>${gxMed(g.id)}<b>${esc(g.nome)}</b><span>${g.min===g.da?'da '+g.da+' a '+g.a:'da '+g.min+', meglio in '+g.da+'-'+g.a}</span></li>`).join('')}</ul></div>`;
const gxProvaCasa=()=>`<div class="gx-ap gx-lab"><h2>Banco di prova</h2><p>Per controllare i giochi da solo: gli altri posti li occupano giocatori finti. Nessuno può vederti e la sala vera non si apre.</p>
    <div class="gx-pn"><label for="gx-pn">Quanti giocatori finti</label><select id="gx-pn">${Array.from({length:11},(_,i)=>`<option${GXP.n===i+1?' selected':''}>${i+1}</option>`).join('')}</select></div>
    <button class="gx-b gx-2" type="button" data-gx="prova"${GX.busy?' disabled':''}>Apri la sala prova</button>
    <button class="gx-l" type="button" data-gx="coll"${GXP.coll&&GXP.coll.on?' disabled':''}>${GXP.coll&&GXP.coll.on?'Collaudo in corso…':'Collauda tutti i giochi'}</button><p>Il collaudo gioca da solo partite intere di ogni gioco, in pochi e in tanti, anche con chi esce o perde la rete.</p>${gxCollHtml()}</div>`;
function gxDraw(){const el=$('#gx');if(!el)return;const s=GX.s;
  const err=GX.err?`<p class="gx-err" role="alert">${esc(GX.err)}</p>`:'';
  if(!s||!s.gioco)gxVeglia(false);
  if(!LOCAL||!s||!s.aperta){el._g='';if(GX.tav){GX.tav.via();GX.tav=null;}}
  if(!LOCAL){el.innerHTML='<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1><p>I giochi funzionano solo dal Capri sul tablet: questa copia non può aprire la sala.</p></div></div>';return;}
  if(!s){el.innerHTML=`<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1>${err||'<p>Accendo le luci…</p>'}</div>${err?'<button class="gx-b" type="button" data-gx="load">Riprova</button>':''}</div>`;return;}
  if(!s.aperta){el.innerHTML=`<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1><p>Apri la sala e fai inquadrare il QR: gli altri entrano dal loro telefono, senza app e senza account.</p></div>${err}
    <div class="gx-ap"><button class="gx-b" type="button" data-gx="fuori"${GX.busy?' disabled':''}>${GX.busy?'Un attimo…':'Apri a tutti'}</button><p>Si entra anche da fuori casa. Capri accende il suo indirizzo pubblico e lo spegne quando chiudi la sala.</p></div>
    <div class="gx-ap"><button class="gx-b gx-2" type="button" data-gx="casa"${GX.busy?' disabled':''}>Solo in casa</button><p>Entra solo chi è collegato al tuo Wi-Fi.</p></div>${gxTavoli(s)}${gxProvaCasa()}</div>`;return;}
  if(s.gioco){if(gxGuscio(el,'partita','<div class="gx-pz"></div><div></div>')||!GX.tav||GX.io!==s.io){if(GX.tav)GX.tav.via();GX.io=s.io;GX.tav=gxTavolo(el.lastElementChild,{host:true,manda:gxMossa,chiedi:()=>dlApi('GET','api/giochi/disegni'),
      extra:x=>`<div class="gi-ges">${GX.qr?`<div class="gx-inv">${gxInv(x)}</div>`:''}<p>Chi entra adesso gioca dal prossimo round.</p>${x.gg.filter(g=>!g.host).map(gxVia).join('')}</div>`});}
    gxPz(el.firstElementChild,s);GX.tav.mostra(s);return;}
  if(GX.tav){GX.tav.via();GX.tav=null;scrollTo(0,0);}
  gxGuscio(el,'sala','<div class="gx-pz"></div><div class="gx-in gx-2c"><div class="gx-te"></div><div class="gx-inv"></div><div class="gx-dx"><div class="gx-ge"></div><div class="gx-palco"><div class="gx-co"></div><div class="gx-av"></div><div class="gx-op"></div></div><div class="gx-al"></div><button class="gx-l gx-ch" type="button" data-gx="chiudi"></button></div></div>');
  const q=c=>el.querySelector(c),n=s.n,k=s.consiglio,per=Object.fromEntries(s.giochi.map(g=>[g.id,g])),scel=per[s.scelta]&&k.adatti.includes(s.scelta)?s.scelta:'',g=per[scel||k.id],P=s.gg.filter(x=>x.on&&x.pronto).length;
  q('.gx-2c').classList.toggle('gx-gia',!k.manca); /* sul telefono, quando si può giocare il gioco viene prima del QR */
  gxMetti(q('.gx-te'),`<h1 class="gx-h">${n===1?'La tua sala':`Siete in ${n}`}</h1>${s.avviso?`<p class="gx-err" role="status">${esc(s.avviso)}</p>`:''}${err}`);
  gxPz(q('.gx-pz'),s);gxMetti(q('.gx-inv'),s.prova&&!GX.qr?'':gxInv(s));q('.gx-inv').hidden=!q('.gx-inv')._h;
  gxMetti(q('.gx-ge'),`<div class="gx-n" role="status"><b>${k.manca?`${gxPers(k.manca)} per cominciare`:'Si può già giocare'}</b><span>${k.manca?n===1?'Per ora ci sei solo tu':'':P===n?'Tutti pronti':`${P} su ${n} ${plural(P,'pronto','pronti')}, ma puoi partire lo stesso`}</span></div>
    <ul class="gx-p">${gxPosti(s,x=>`<li class="${x.on?'':'via '}${x.pronto?'ok':''}">${gxChip(x)}<b>${esc(x.nome)}</b><small>${!x.on?'Scollegato':x.host?'Il banco':GX.via===x.id?'Esce?':x.bot?'Finto':x.pronto?'Pronto':'In sala'}</small>${x.host?'':`<button type="button" class="gx-x${GX.via===x.id?' gx-si':''}" data-gx="via" data-id="${esc(x.id)}" aria-label="${GX.via===x.id?'Conferma: fai':'Fai'} uscire ${esc(x.nome)}"></button>`}</li>`)}</ul>`);
  gxMetti(q('.gx-co'),`<span>${k.manca?'Il primo gioco che potrete fare':scel?'Avete scelto':`Consigliato per voi in ${n}`}</span>${gxMed(g.id,'gx-mg')}<h2>${esc(g.nome)}</h2><p>${esc(g.cosa)}</p><p>Da ${g.min} a ${g.max}, ideale in ${g.da}-${g.a}</p>`);
  const op=GX.op,due=n>=s.dueDa,imp=due?op.imp:1,sg=(c,v,t,si)=>`<button type="button" data-gx="op" data-id="${c}" data-v="${v}" aria-pressed="${si}">${t}</button>`;
  /* le scelte del gioco sul palco: L'impostore ha le sue, gli altri categoria e parole vostre se le prevedono */
  const cate=l=>`<label for="gx-cat">Categoria</label><select id="gx-cat" data-gx="cat"><option value="">Mista</option>${l.map(c=>`<option${op.cat===c?' selected':''}>${esc(c)}</option>`).join('')}</select>`;
  gxMetti(q('.gx-op'),g.id==='impostore'?`${cate(s.categorie)}
    <span id="gx-l1">L’impostore la vede</span><div class="gx-sg" role="group" aria-labelledby="gx-l1">${sg('aiuto',1,'Sì',op.aiuto)}${sg('aiuto',0,'No',!op.aiuto)}</div>
    ${due?`<span id="gx-l2">Impostori</span><div class="gx-sg" role="group" aria-labelledby="gx-l2">${sg('imp',1,'1',imp===1)}${sg('imp',2,'2',imp===2)}</div>`:''}`
    :(g.cat?cate(g.cat):'')+(g.mie?`<label class="gx-tutta" for="gx-mie">${esc(g.mie)}</label><textarea id="gx-mie" data-g="${g.id}" rows="3" spellcheck="false">${esc(gxMie(g.id))}</textarea><span id="gx-l3">Usa</span><div class="gx-sg" role="group" aria-labelledby="gx-l3">${sg('solo',0,'Tutte',!op.solo)}${sg('solo',1,'Solo vostre',op.solo)}</div>`:'')); /* due impostori solo da 7 in su */
  q('.gx-op').hidden=!q('.gx-op')._h;
  gxMetti(q('.gx-av'),`<button type="button" class="gx-b" data-gx="gioca"${k.manca||GX.busy?' disabled':''}>${k.manca?gxPers(k.manca):'Si gioca'}</button>`);
  const altri=s.giochi.filter(x=>x.id!==g.id),riga=x=>`<li class="gx-ri">${gxMed(x.id)}<b>${esc(x.nome)}</b><span>${x.min}+ giocatori, ideale ${x.da}-${x.a}</span>${!x.ok?'<em>In arrivo</em>':k.adatti.includes(x.id)?`<button type="button" class="gx-l" data-gx="scegli" data-id="${x.id}">Scegli</button>`:''}</li>`,
    si=k.adatti.map(i=>per[i]).filter(x=>altri.includes(x)),no=altri.filter(x=>!si.includes(x));
  gxMetti(q('.gx-al'),`${s.punti.some(x=>x.p)?`<h2>Classifica della serata</h2>${gxClass(s)}`:''}${si.length?`<h2>Adatti anche a voi in ${n}</h2><ul class="gx-el">${si.map(riga).join('')}</ul>`:''}${no.length?`<h2>${k.manca?'Quando sarete di più':`Non per ${n} giocatori`}</h2><ul class="gx-el gx-no">${no.map(riga).join('')}</ul>`:''}`);
  gxMetti(q('.gx-ch'),GX.cap>Date.now()?s.prova?'Tocca ancora: la prova finisce':'Tocca ancora: escono tutti':s.prova?'Chiudi la sala prova':'Chiudi la sala');}
$('#gx').addEventListener('change',e=>{if(e.target.id==='gx-cat')GX.op.cat=e.target.value;if(e.target.id==='gx-pn')GXP.n=+e.target.value;});
$('#gx').addEventListener('input',e=>{if(e.target.id==='gx-mie')gxMie(e.target.dataset.g,e.target.value);});
$('#gx').addEventListener('click',async e=>{if(GX.s&&(GX.s.gioco||e.target.closest('[data-gx=gioca]')))gxVeglia(true);const b=e.target.closest('[data-gx]');if(!b)return;const k=b.dataset.gx;
  if(k==='load')gxLoad();else if(k==='fuori'||k==='casa')gxDo({apri:true,fuori:k==='fuori',nome:gxMe()});
  else if(k==='prova')gxDo({apri:true,prova:GXP.n,nome:gxMe()});
  else if(k==='coll')gxColl(true);
  else if(k==='p-su'){GXP.su=!GXP.su;renderGiochi();}
  else if(k==='p-come')gxProva({come:b.dataset.id});else if(k==='p-tempo')gxProva({tempo:b.dataset.id});else if(k==='p-rete')gxProva({rete:b.dataset.id});
  else if(k==='p-scadi')gxProva({scadi:true});else if(k==='p-piu')gxProva({piu:true});
  else if(k==='op'){GX.op[b.dataset.id]=b.dataset.id==='imp'?+b.dataset.v:b.dataset.v==='1';renderGiochi();}
  else if(k==='gioca'){const c=$('#gx-cat');if(c)GX.op.cat=c.value;const s=GX.s,id=s.scelta&&s.consiglio.adatti.includes(s.scelta)?s.scelta:s.consiglio.id;gxDo({gioco:{fai:'avvia',gioco:id,...GX.op,mie:gxMie(id).split('\n').map(x=>x.trim()).filter(Boolean).slice(0,300)}});}
  else if(k==='scegli'){GX.op.cat='';gxMossa({fai:'scegli',gioco:b.dataset.id}).then(()=>{const p=$('#gx .gx-palco');if(p)p.scrollIntoView({block:'center'});}).catch(x=>toast(errMsg(x),'err'));}
  else if(k==='via'){const id=b.dataset.id; /* due tocchi: a metà partita far uscire l'impostore annulla il round */
    if(GX.via!==id){GX.via=id;renderGiochi();setTimeout(()=>{if(GX.via===id){GX.via='';if(S.view==='giochi')renderGiochi();}},4000);return;}
    GX.via='';try{gxSet(await dlApi('POST','api/giochi',{via:id}));renderGiochi();}catch(x){toast(errMsg(x),'err');}}
  else if(k==='chiudi'){if(GX.cap>Date.now()){GX.cap=0;gxDo({chiudi:true});}else{GX.cap=Date.now()+4000;renderGiochi();setTimeout(()=>{if(GX.cap&&S.view==='giochi'){GX.cap=0;renderGiochi();}},4100);}}
  else if(k==='link'){if(navigator.share){try{await navigator.share({title:'Gran Casinò',text:'Entra nella sala giochi',url:GX.link});return;}catch(x){if(x&&x.name==='AbortError')return;}}
    if(await copyText(GX.link))toast('Link copiato','ok');}});
