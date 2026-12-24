/* ================= GIOCHI (24 dic): sezione «Gran Casinò» =================
   Nico apre la sala, il QR porta gli altri su /giochi (server/giochi.html + server/giochi.mjs). Qui c'è solo la parte di Nico.
   Tema suo, uguale nei quattro stili di Capri: classi gx-…, mai .btn/.card/.hero (i temi le ridipingono). */
const GX={s:null,qr:'',link:'',err:'',busy:false,cap:0};
const GXC=['#b3261e','#1f7a4d','#27509b','#6d3b8c','#a8500f','#1d6b78','#8a2c5b','#3d3a38','#5b6b1e','#4a4fb0','#7a4a2a','#2f5d50']; /* come COLORI in server/giochi.mjs */
const gxMe=()=>{let n=(cfg().name||'').trim();if(!n&&EMAIL)n=cap(EMAIL.split('@')[0].replace(/[._\d]+/g,' ').trim().split(' ')[0]||'');return n||'Nico';};
function gxSet(j){GX.s=j.sala;GX.qr=j.qr||'';GX.link=j.link||'';GX.fino=j.fino||0;GX.err='';}
async function gxLoad(){if(!LOCAL)return;try{gxSet(await dlApi('GET','api/giochi'));}catch(e){GX.err='Non riesco a leggere la sala: '+errMsg(e);}if(S.view==='giochi')renderGiochi();}
async function gxDo(b){if(GX.busy)return;GX.busy=true;GX.err='';renderGiochi();try{gxSet(await dlApi('POST','api/giochi',b));}catch(e){GX.err=errMsg(e);}GX.busy=false;renderGiochi();}
/* dal server, in tempo reale: chi entra, chi è pronto, chi esce */
function gxEvent(pl){const era=GX.s&&GX.s.aperta;GX.s=pl.sala;if(!pl.sala.aperta){GX.qr=GX.link='';}else if(!GX.qr&&!GX.busy){gxLoad();return;}
  if(S.view==='giochi'&&!GX.busy)renderGiochi();else if(S.view==='home'&&era!==pl.sala.aperta)homeSoon();}
const gxChip=(g)=>`<i class="gx-f" style="--c:${GXC[g.col]||GXC[0]}" aria-hidden="true">${esc(Array.from(g.nome)[0].toUpperCase())}</i>`;
function renderGiochi(){const el=$('#gx');if(!el)return;const s=GX.s;
  const err=GX.err?`<p class="gx-err" role="alert">${esc(GX.err)}</p>`:'';
  if(!LOCAL){el.innerHTML='<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1><p>I giochi funzionano solo dal Capri sul tablet: questa copia non può aprire la sala.</p></div></div>';return;}
  if(!s){el.innerHTML=`<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1>${err||'<p>Accendo le luci…</p>'}</div>${err?'<button class="gx-b" type="button" data-gx="load">Riprova</button>':''}</div>`;return;}
  if(!s.aperta){el.innerHTML=`<div class="gx-in"><div class="gx-gran"><h1>Gran<br>Casinò</h1><p>Apri la sala e fai inquadrare il QR: gli altri entrano dal loro telefono, senza app e senza account.</p></div>${err}
    <div class="gx-ap"><button class="gx-b" type="button" data-gx="fuori"${GX.busy?' disabled':''}>${GX.busy?'Un attimo…':'Apri a tutti'}</button><p>Si entra anche da fuori casa. Capri accende il suo indirizzo pubblico e lo spegne quando chiudi la sala.</p></div>
    <div class="gx-ap"><button class="gx-b gx-2" type="button" data-gx="casa"${GX.busy?' disabled':''}>Solo in casa</button><p>Entra solo chi è collegato al tuo Wi-Fi.</p></div></div>`;return;}
  const n=s.gg.length,P=s.gg.filter(g=>g.pronto&&g.on).length;
  const posti=s.gg.map(g=>`<li class="${g.on?'':'via '}${g.pronto?'ok':''}">${gxChip(g)}<b>${esc(g.nome)}</b><small>${!g.on?'Scollegato':g.host?'Il banco':g.pronto?'Pronto':'In sala'}</small>${g.host?'':`<button type="button" class="gx-x" data-gx="via" data-id="${esc(g.id)}" aria-label="Fai uscire ${esc(g.nome)}"></button>`}</li>`);
  for(let i=n;i<Math.min(s.max,Math.max(8,Math.ceil((n+1)/4)*4));i++)posti.push('<li><span class="gx-v"></span><small>Libero</small></li>');
  const ore=t=>new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}),y=el.querySelector('.gx-2c')?scrollY:null;
  el.innerHTML=`<div class="gx-in gx-2c"><h1 class="gx-h">La tua sala</h1>${err}
    <div class="gx-inv">${GX.qr?`<img src="${GX.qr}" width="240" height="240" alt="QR per entrare nella sala">`:''}<b>Inquadra per entrare</b><span>${s.fuori?'Funziona anche fuori casa':'Solo dal Wi-Fi di casa'}, fino alle ${ore(GX.fino||s.fine)}</span><button class="gx-l" type="button" data-gx="link">Manda il link</button></div>
    <div class="gx-dx"><p class="gx-n" role="status">${n===1?'Non è ancora arrivato nessuno':`${n} in sala, ${P===n?'tutti pronti':P+' '+plural(P,'pronto','pronti')}`}</p><ul class="gx-p">${posti.join('')}</ul>
    <div class="gx-palco"><span>In arrivo sul palco</span><strong>L’impostore sarà il primo gioco</strong></div>
    <button class="gx-l gx-ch" type="button" data-gx="chiudi">${GX.cap>Date.now()?'Tocca ancora: escono tutti':'Chiudi la sala'}</button></div></div>`;
  if(y!==null&&scrollY!==y)scrollTo(0,y);}
$('#gx').addEventListener('click',async e=>{const b=e.target.closest('[data-gx]');if(!b)return;const k=b.dataset.gx;
  if(k==='load')gxLoad();else if(k==='fuori'||k==='casa')gxDo({apri:true,fuori:k==='fuori',nome:gxMe()});
  else if(k==='via'){try{gxSet(await dlApi('POST','api/giochi',{via:b.dataset.id}));renderGiochi();}catch(x){toast(errMsg(x),'err');}}
  else if(k==='chiudi'){if(GX.cap>Date.now()){GX.cap=0;gxDo({chiudi:true});}else{GX.cap=Date.now()+4000;renderGiochi();const c=$('#gx .gx-ch');if(c)c.focus({preventScroll:true});setTimeout(()=>{if(GX.cap&&S.view==='giochi'){GX.cap=0;renderGiochi();}},4100);}}
  else if(k==='link'){if(navigator.share){try{await navigator.share({title:'Gran Casinò',text:'Entra nella sala giochi',url:GX.link});return;}catch(x){if(x&&x.name==='AbortError')return;}}
    if(await copyText(GX.link))toast('Link copiato','ok');}});
