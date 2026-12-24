/* ================= Le partite degli altri giochi (25 dic) =================
   Va uguale nel sito e nella pagina degli ospiti (server/giochi.mjs lo unisce a giochi.html): niente funzioni di Capri, solo gx….
   GXV.<gioco> = {testa(x), corpo(x), sotto(x), azioni(x), carta(x), dopo(x)}: ognuna ridà HTML. x = {s,G,tu,io,host,sel,…aiuti}.
   Il corpo si riscrive solo se cambia: ciò che si muove spesso (chi ha votato, tempi) sta in testa o sotto, così campi e disegni restano fermi. */
/* chi disegna la partita: L'impostore ha il suo tavolo, gli altri quello comune */
function gxTavolo(root,o){let t=null,tipo='';
  return {mostra(s){if(s.gioco.tipo!==tipo){if(t)t.via();tipo=s.gioco.tipo;const d=document.createElement('div');root.replaceChildren(d);t=tipo==='impostore'?gxImpostore(d,o):gxGioco(d,o);}t.mostra(s);},
    tratti(m){if(t&&t.tratti)t.tratti(m);},via(){if(t)t.via();t=null;tipo='';}};}
const GXCOL=['#111111','#d6281f','#f08c1a','#f7d117','#2f9e44','#1c6fd1','#7b3fb5','#8a5a33','#ffffff'],GXSPE=[9,24,64];
/* foglio da disegno: numeri interi 0-1000, uguali su ogni schermo. y0 = quanto si vede sopra il bordo (guida) */
function gxTela(cv,y0){const c=cv.getContext('2d');let k=1;
  const mis=()=>{const w=Math.max(1,Math.round(cv.clientWidth*Math.min(3,devicePixelRatio||1))),h=Math.round(w*(1000+y0)/1000);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}k=w/1000;};
  const uno=(p,dy)=>{c.strokeStyle=c.fillStyle=GXCOL[p[0]]||GXCOL[0];c.lineWidth=GXSPE[p[1]]*k;c.lineCap=c.lineJoin='round';dy=(dy||0)+y0;c.beginPath();c.moveTo(p[2]*k,(p[3]+dy)*k);if(p.length===4)c.lineTo(p[2]*k+.01,(p[3]+dy)*k);for(let i=4;i<p.length;i+=2)c.lineTo(p[i]*k,(p[i+1]+dy)*k);c.stroke();};
  return {mis,uno,vuoto(){mis();c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);},
    punto(e){const r=cv.getBoundingClientRect(),q=1000/r.width;return [Math.max(0,Math.min(1000,Math.round((e.clientX-r.left)*q))),Math.max(0,Math.min(1000,Math.round((e.clientY-r.top)*q-y0)))];}};}
/* dito → tratti. pezzo(p,n): ogni 90 ms il pezzo nuovo del segno numero n (sempre almeno due punti) */
function gxDito(cv,T,stile,pezzo){let att=null,da=0,t=0,n=Math.floor(Math.random()*1e6);
  const manda=()=>{if(!att||da>=att.length)return;const p=stile().concat(da>1?att.slice(da-2):att);if(p.length===4)p.push(p[2],p[3]);da=att.length;pezzo(p,n);};
  cv.addEventListener('pointerdown',e=>{if(e.button||att)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(x){}n++;att=T.punto(e);da=0;T.uno(stile().concat(att));clearInterval(t);t=setInterval(manda,90);});
  cv.addEventListener('pointermove',e=>{if(!att)return;const l=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];for(const q of l.length?l:[e]){const [x,y]=T.punto(q),a=att.length,dx=x-att[a-2],dy=y-att[a-1];if(dx*dx+dy*dy<20)continue;T.uno(stile().concat([att[a-2],att[a-1],x,y]));att.push(x,y);if(att.length-da>400)manda();}});
  const su=()=>{if(!att)return;manda();att=null;clearInterval(t);};['pointerup','pointercancel','lostpointercapture'].forEach(k=>cv.addEventListener(k,su));
  cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});}
const gxMatite=(sel)=>`<div class="gt-mat" role="group" aria-label="Colori">${GXCOL.map((c,i)=>`<button type="button" data-gp="col" data-v="${i}" aria-pressed="${sel.c===i}" aria-label="${['Nero','Rosso','Arancio','Giallo','Verde','Blu','Viola','Marrone','Gomma'][i]}" style="--c:${c}"></button>`).join('')}</div>`;
const gxSpess=(sel)=>`<div class="gt-spe" role="group" aria-label="Spessore">${[10,18,30].map((d,i)=>`<button type="button" data-gp="spe" data-v="${i}" aria-pressed="${sel.w===i}" aria-label="${['Sottile','Medio','Grosso'][i]}"><i style="width:${d}px;height:${d}px"></i></button>`).join('')}<button type="button" data-gp="annulla">Annulla</button><button type="button" data-gp="pulisci" data-due>Pulisci</button></div>`;

function gxGioco(root,o){
  root.className='gp';root.innerHTML='<div class="gi-t"></div><div class="gt-ora" hidden><i></i><b></b></div><p class="gi-e" role="alert" hidden></p><div class="gi-b"></div><button type="button" class="gi-carta" hidden><span class="gi-d">Tieni premuto<small>per vedere il tuo ruolo</small></span><span class="gi-f" aria-live="assertive"></span></button><div class="gi-a"></div><div class="gt-s"></div><div class="gi-x"></div>';
  const q=c=>root.querySelector(c),Z={T:q('.gi-t'),O:q('.gt-ora'),E:q('.gi-e'),B:q('.gi-b'),C:q('.gi-carta'),A:q('.gi-a'),S:q('.gt-s'),X:q('.gi-x')};
  const M={c:0,w:0}; /* matita */
  let s=null,passo=-1,sel='',vista=0,conf='',cT=0,occ=false,err='',gest=false,fine=0,tot=0,ord=null,oraT=0,vivo=true;
  const x={M,root,o,Z,mem:{},
    get s(){return s;},get G(){return s.gioco;},get tu(){return s.gioco.tu;},get io(){return s.io;},get host(){return !!o.host;},get sel(){return sel;},get visto(){return vista===s.gioco.round;},
    H:()=>gxE((s.gg.find(g=>g.host)||{nome:'Nico'}).nome),
    p:id=>s.gioco.chi.find(c=>c.id===id)||s.punti.find(c=>c.id===id)||{id,nome:'?',col:7,on:false},
    nome:id=>id===s.io?'Tu':gxE(x.p(id).nome),chip:id=>gxChip(x.p(id)),
    b:(k,t,no,piu)=>`<button type="button" class="gx-b" data-gp="${k}"${piu||''}${no||occ?' disabled':''}>${t}</button>`,
    m:(m,t,cl,no)=>`<button type="button" class="${cl||'gx-b'}" data-gp="m" data-m="${gxE(JSON.stringify(m))}"${no?' disabled':''}>${t}</button>`,
    due:(k,a,b2)=>`<button type="button" class="gx-l" data-gp="${k}" data-due>${conf===k?b2:a}</button>`,
    fatti:(l,v)=>`${v} ${l.length} su ${s.gioco.chi.length}`,
    griglia(ids,on,sotto){const l=ids.map(i=>x.p(i)).filter(Boolean);return `<div class="gi-g${l.length>6||l.length===4?' gi-g4':''}${l.length===2?' gi-g2':''}"${on?' role="group"':''}>${l.map(c=>{const t=sotto?sotto(c.id):'',d=`${gxChip(c)}<b>${c.id===s.io?'Tu':gxE(c.nome)}</b>${t?`<small>${t}</small>`:''}`;return on?`<button type="button" data-gp="sel" data-v="${c.id}" aria-pressed="${sel===c.id}">${d}</button>`:`<div class="${c.on?'':'via'}">${d}</div>`;}).join('')}</div>`;},
    voto(ids,si){return si?x.b('voto',sel?`Vota ${sel===s.io?'te':gxE(x.p(sel).nome)}`:'Scegli chi votare',!sel):'<p>Voto dato. Aspettiamo gli altri.</p>';},
    chiudi:(a,b2)=>x.host?x.due('avanti',a,b2):'',
    classifica(){return `<h2>Classifica della serata</h2>${gxClass(s,null,id=>s.gioco.esito.giu[id])}`;},
    manda,disegna:()=>disegna(),sceglie:v=>{sel=v;}};
  function manda(m,zitto){return o.manda({...m,passo:s.gioco.passo}).catch(e=>{if(zitto)return;if(e&&e.message)err=e.message;gxCalmo(root,disegna);});}
  function tempo(){clearInterval(oraT);const giro=()=>{const r=Math.max(0,fine-performance.now()),n=Math.ceil(r/1000);Z.O.firstChild.style.transform=`scaleX(${tot?Math.min(1,r/tot):0})`;Z.O.classList.toggle('gt-fretta',r<=10000);const t=n>99?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):String(n);if(Z.O.lastChild.textContent!==t)Z.O.lastChild.textContent=t;
      const V=GXV[s.gioco.tipo];if(V.batte)V.batte(x,r);};if(s.gioco.tot||GXV[s.gioco.tipo].batte){giro();oraT=setInterval(giro,200);}}
  function azioni(){const G=s.gioco,V=GXV[G.tipo];if(G.fase!=='esito')return V.azioni?V.azioni(x)||'':'';
    const manca=Math.max(0,G.min-s.n),off=s.gg.filter(g=>!g.on).map(g=>gxE(g.nome));
    return x.host?(off.length?`<p>${off.join(', ')}: telefono scollegato, fuori dal prossimo round.</p>`:'')+x.b('ancora',manca?gxPers(manca):'Un’altra',manca>0)+'<button type="button" class="gx-b gx-2" data-gp="sala">Cambia gioco</button>':`<p>${x.H()} decide se farne un’altra.</p>`;}
  function disegna(){if(!s||!s.gioco||!vivo)return;const G=s.gioco,V=GXV[G.tipo],tu=G.tu,nuovo=passo!==G.passo;
    if(nuovo){sel='';conf='';err='';occ=false;x.mem={};}
    root.dataset.fase=G.fase;root.dataset.gioco=G.tipo;
    const E=G.esito,annullato=E&&E.come==='annullato',[t,p]=annullato?['Round annullato',gxE(E.testo)]:V.testa(x);
    gxMetti(Z.T,`<span class="gi-r">${gxE(G.nome)}, round ${G.round}</span><h1>${t}</h1>${p?`<p role="status">${p}</p>`:''}${tu.gioca||E?'':'<p class="gi-asp">Entri dal prossimo round</p>'}`);
    Z.O.hidden=!G.tot;Z.E.hidden=!err;if(Z.E.textContent!==err)Z.E.textContent=err;
    gxMetti(Z.B,annullato?x.classifica():V.corpo(x)||'');Z.B.hidden=!Z.B._h;
    const ca=!E&&tu.gioca&&V.carta?V.carta(x):'';Z.C.hidden=!ca;Z.C.classList.toggle('gi-pic',G.fase!=='ruolo');
    gxMetti(Z.A,azioni());Z.A.hidden=!Z.A._h;
    gxMetti(Z.S,!E&&V.sotto?V.sotto(x)||'':'');Z.S.hidden=!Z.S._h;
    gxMetti(Z.X,x.host?`<button type="button" class="gx-l" data-gp="gest" aria-expanded="${gest}">${gest?'Chiudi la gestione':'Gestisci la partita'}</button>${gest?o.extra(s)+x.due('sala','Interrompi e torna in sala','Tocca ancora: la partita finisce'):''}`:x.due('esci','Esci dalla sala','Tocca ancora per uscire'));
    if(nuovo){passo=G.passo;tempo();if(!V.fermo||!V.fermo(G))scrollTo(0,0);}
    if(V.dopo&&!annullato)V.dopo(x,nuovo);}
  const giu=()=>{if(!s||!s.gioco||Z.C.classList.contains('su'))return;const h=GXV[s.gioco.tipo].carta(x);if(!h)return;Z.C.lastChild.innerHTML=h;Z.C.classList.add('su');if(vista!==s.gioco.round)vista=s.gioco.round;};
  const su=()=>{if(!Z.C.classList.contains('su'))return;Z.C.classList.remove('su');Z.C.lastChild.textContent='';gxCalmo(root,disegna);};
  Z.C.addEventListener('pointerdown',e=>{if(!e.button)giu();});Z.C.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});Z.C.addEventListener('contextmenu',e=>e.preventDefault());
  Z.C.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();giu();}});Z.C.addEventListener('keyup',su);Z.C.addEventListener('blur',su);
  const via=['pointerup','pointercancel','blur'];via.forEach(k=>addEventListener(k,su));document.addEventListener('visibilitychange',su);
  const invia=m=>{const p=passo;occ=true;err='';disegna();return o.manda({...m,passo:s.gioco.passo}).then(()=>true,e=>{if(p===passo)err=e.message||'Non riesco a collegarmi, riprova';return false;}).then(ok=>{occ=false;gxCalmo(root,disegna);return ok;});};
  root.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('[data-t]');if(!i||!i.value.trim()||occ)return;const t=i.value,f=e.target.dataset.fai;if(e.target.dataset.vuota!=null){i.value='';manda({fai:f,t});}else{i.blur();invia({fai:f,t});}});
  root.addEventListener('click',e=>{const t=e.target.closest('[data-gp]');if(!t||!s||!s.gioco)return;const k=t.dataset.gp;
    if(k==='m')return void manda(JSON.parse(t.dataset.m)); /* mosse svelte: partono subito e non bloccano */
    if(k==='col'||k==='spe'){M[k==='col'?'c':'w']=+t.dataset.v;return disegna();}
    if(k==='annulla'||k==='pulisci'){if(k==='pulisci'&&conf!==k){conf=k;t.textContent='Sicuro?';clearTimeout(cT);cT=setTimeout(()=>{conf='';if(t.isConnected)t.textContent='Pulisci';},3000);return;}conf='';if(k==='pulisci')t.textContent='Pulisci';return GXV[s.gioco.tipo].gomma(x,k);}
    if(occ)return;
    if(t.hasAttribute('data-due')&&conf!==k){conf=k;clearTimeout(cT);cT=setTimeout(()=>{conf='';gxCalmo(root,disegna);},4000);return disegna();}
    conf='';if(k==='sel'){sel=t.dataset.v;return disegna();}if(k==='gest'){gest=!gest;return disegna();}if(k==='esci')return o.esci();
    if(k==='consegna')return GXV[s.gioco.tipo].consegna(x);
    if(k==='voto')return void invia(GXV[s.gioco.tipo].scelta?GXV[s.gioco.tipo].scelta(sel):{fai:'voto',chi:sel});
    invia(k==='nullo'?{fai:'scelta',chi:''}:{fai:k==='ancora'?'avvia':k});});
  x.invia=invia;
  return {mostra(n){s=n;fine=performance.now()+(n.gioco.resta||0);tot=n.gioco.tot||0;if(n.gioco.passo===passo&&!oraT)tempo();gxCalmo(root,disegna);},
    tratti(m){const V=s&&s.gioco&&GXV[s.gioco.tipo];if(V&&V.tratti&&m.passo===s.gioco.passo)V.tratti(x,m);},
    via(){vivo=false;clearInterval(oraT);su();via.forEach(k=>removeEventListener(k,su));document.removeEventListener('visibilitychange',su);}};
}

const GXV={
probabile:{
  testa(x){const G=x.G;if(G.fase==='voto')return ['Chi di voi…','Votate anche voi stessi, se è il caso. '+x.fatti(G.votato,'Hanno votato')];const e=G.esito;return [e.primi.length===1&&e.primi[0]===x.io?'Sei tu':e.primi.length?e.primi.map(x.nome).join(' e '):'Nessuno',e.primi.length>1?'Parità: siete ugualmente colpevoli.':e.primi.length?'La maggioranza ha deciso.':'Non ha votato nessuno.'];},
  corpo(x){const G=x.G,d=`<div class="gt-dom"><small>Chi è più probabile che</small><b>${gxE(G.dom)}</b></div>`;
    if(G.fase==='voto')return d+x.griglia(G.chi.map(c=>c.id),x.tu.gioca&&!x.tu.votato);
    const c=G.esito.conta,top=Math.max(1,...Object.values(c));return d+`<ol class="gt-bar">${G.chi.map(p=>p.id).filter(i=>c[i]).sort((a,b)=>c[b]-c[a]).map(i=>`<li>${x.chip(i)}<span><b>${x.nome(i)}</b><i style="width:${c[i]/top*100}%"></i></span><em>${c[i]}</em></li>`).join('')}</ol>`+x.classifica()+'<p class="gi-reg">10 fiches a chi ha votato come la maggioranza. I voti restano segreti.</p>';},
  azioni(x){return (x.tu.gioca?x.voto(null,!x.tu.votato):'')+x.chiudi('Chiudi il voto adesso','Tocca ancora: chi manca non vota');}},

scritto:{
  testa(x){const G=x.G;if(G.fase==='scrivi')return ['Rispondi in segreto',x.fatti(G.scritti,'Hanno risposto')];
    if(G.fase==='chi')return ['Chi l’ha scritto?',`Risposta ${G.i+1} di ${G.n}. ${x.fatti(G.votato,'Hanno votato')}`];
    if(G.fase==='svela')return [G.svela.chi===x.io?'Eri tu':x.nome(G.svela.chi),G.svela.giusti.length?`${G.svela.giusti.length===1?'Indovina':'Indovinano'}: ${G.svela.giusti.map(x.nome).join(', ')}`:'Non ci è cascato nessuno: tutti fregati.'];return ['Ecco chi era chi',''];},
  corpo(x){const G=x.G,tu=x.tu,d=`<div class="gt-dom"><small>La domanda</small><b>${gxE(G.dom)}</b></div>`;
    if(G.fase==='scrivi')return d+(tu.gioca?`<form class="gt-form" data-fai="scrivi"><textarea data-t maxlength="140" rows="3" placeholder="La tua risposta" aria-label="La tua risposta"></textarea><button class="gx-b" type="submit">${tu.fatto?'Cambia risposta':'Consegna'}</button></form>`:'');
    if(G.fase==='chi')return `<blockquote class="gt-bigl">${gxE(G.testo)}</blockquote>`+x.griglia(G.chi.map(c=>c.id).filter(i=>i!==x.io||tu.mio),tu.gioca&&!tu.votato);
    if(G.fase==='svela')return `<blockquote class="gt-bigl">${gxE(G.testo)}</blockquote><div class="gi-uno">${x.chip(G.svela.chi)}</div>`;
    return d+`<ul class="gt-risp">${G.esito.risp.map(r=>`<li>${x.chip(r.id)}<span><b>${gxE(r.t)}</b><small>${x.nome(r.id)}</small></span></li>`).join('')}</ul>`+x.classifica()+'<p class="gi-reg">10 fiches a chi indovina l’autore. 5 all’autore per ogni persona ingannata.</p>';},
  azioni(x){const G=x.G,tu=x.tu;if(G.fase==='scrivi')return (tu.fatto?'<p>Risposta consegnata. Puoi ancora cambiarla.</p>':'')+x.chiudi('Vai avanti adesso','Tocca ancora: chi manca salta');
    if(G.fase==='chi')return (tu.mio&&!tu.votato?'<p class="gt-seg">È la tua. Vota lo stesso: il tuo voto non conta, ma fermo daresti nell’occhio.</p>':'')+(tu.gioca?x.voto(null,!tu.votato):'')+x.chiudi('Chiudi il voto adesso','Tocca ancora: chi manca non vota');
    return G.fase==='svela'?x.chiudi('Avanti','Tocca ancora: prossima risposta'):'';}},

fronte:{
  fermo:G=>G.fase==='gioco',
  testa(x){const G=x.G,io=G.lui===x.io;if(G.fase==='pronto')return [io?'Tocca a te':`Tocca a ${x.nome(G.lui)}`,G.cat?'Categoria: '+gxE(G.cat):'Categorie miste'];if(G.fase==='conto')return ['Pronti…',io?'Telefono in fronte, schermo verso gli altri.':`Suggerite a ${x.nome(G.lui)} senza dire la parola.`];
    if(G.fase==='gioco')return [`${G.ok} ${G.ok===1?'indovinata':'indovinate'}`,`Suggerite a ${x.nome(G.lui)} senza dire la parola.`];return [`${G.fatte.length} ${G.fatte.length===1?'indovinata':'indovinate'}`,`Il turno di ${x.nome(G.lui)==='Tu'?'te':x.nome(G.lui)}`];},
  corpo(x){const G=x.G,io=G.lui===x.io;
    if(G.fase==='pronto')return `<div class="gi-uno">${x.chip(G.lui)}</div>${io?'<p>Tieni il telefono in orizzontale sulla fronte, con lo schermo verso gli altri. Hai un minuto. A dire «giusta» o «passa» ci pensano loro.</p>':'<p>Niente parole simili e niente traduzioni. Quando indovina, uno di voi tocca «Giusta».</p>'}`;
    if(G.fase==='conto')return io?'<div class="gt-front"><b>Pronti…</b></div>':'';
    if(G.fase==='gioco')return io?`<div class="gt-front" data-n="${G.n}"><b style="--l:${Math.max(...gxE(G.parola).split(' ').map(w=>w.length),G.parola.length/2)}">${gxE(G.parola)}</b></div>`:`<div class="gt-dom gt-gr"><small>La parola</small><b>${gxE(G.parola)}</b></div>`;
    const l=(t,a,c)=>a.length?`<h2>${t}</h2><p class="gt-par ${c}">${a.map(w=>`<span>${gxE(w)}</span>`).join('')}</p>`:'';return l('Indovinate',G.fatte,'')+l('Passate',G.passate,'gt-no')+x.classifica()+'<p class="gi-reg">10 fiches per ogni parola indovinata. «Un’altra» passa il telefono alla persona dopo.</p>';},
  azioni(x){const G=x.G,io=G.lui===x.io;if(G.fase==='pronto')return io?x.b('via','Sono pronto'):x.chiudi(`Fai partire ${x.nome(G.lui)}`,'Tocca ancora: si parte');
    if(G.fase==='gioco'&&!io&&x.tu.gioca)return `<div class="gt-due">${x.m({fai:'ok',n:G.n},'Giusta','gx-b')}${x.m({fai:'passa',n:G.n},'Passa','gx-b gx-2')}</div>`;return '';}},

disegna:{
  testa(x){const G=x.G,io=x.tu.lui,n=x.nome(G.lui);if(G.fase==='scegli')return [io?'Cosa disegni?':`Disegna ${n}`,io?'Scegli una delle tre parole.':'Sta scegliendo la parola.'];
    if(G.fase==='disegna')return io?[gxE(x.tu.parola),`${G.giusti.length} su ${G.chi.length-1} ${G.giusti.length===1?'ha':'hanno'} indovinato. Niente lettere!`]:x.tu.giusto?['Giusto!',`Era ${gxE(x.tu.parola)}. Non dirlo agli altri.`]:[`<span class="gt-let">${gxE(G.lettere||'')}</span>`,`Disegna ${n}. ${G.giusti.length?G.giusti.map(x.nome).join(', ')+(G.giusti.length===1?' ha':' hanno')+' indovinato.':'Cos’è?'}`];
    return [gxE(G.esito.parola),G.giusti.length?`${G.giusti.length===1?'Indovina':'Indovinano'}: ${G.giusti.map(x.nome).join(', ')}`:'Non ha indovinato nessuno.'];},
  corpo(x){const G=x.G;if(G.fase==='scegli')return x.tu.tre?`<div class="gi-q">${x.tu.tre.map((w,i)=>x.m({fai:'scegli',i},gxE(w),' ')).join('')}</div>`:`<div class="gi-uno">${x.chip(G.lui)}</div>`;
    const io=x.tu.lui&&G.fase==='disegna';return `<canvas class="gt-tela${io?' gt-mia':''}" role="img" aria-label="Il disegno"></canvas>${io?'<div class="gt-att"></div>':G.fase==='disegna'&&x.tu.gioca&&!x.tu.giusto?'<form class="gt-form gt-riga" data-fai="tenta" data-vuota><input data-t maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="Che cos’è?" aria-label="La tua risposta"><button class="gx-b" type="submit">Invia</button></form>':''}${G.fase==='esito'?x.classifica()+'<p class="gi-reg">30 fiches al primo che indovina, poi 25, 20, 15, 10. A chi disegna 10 per ogni persona che indovina, fino a 50.</p>':''}`;},
  sotto(x){const G=x.G;if(G.fase!=='disegna')return '';return (x.tu.quasi&&!x.tu.giusto?`<p class="gt-seg" data-q="${x.tu.quasi}">Ci sei quasi!</p>`:'')+(G.detti.length?`<ul class="gt-detti">${[...G.detti].reverse().map(d=>`<li><b>${x.nome(d.id)}</b> ${gxE(d.t)}</li>`).join('')}</ul>`:'');},
  azioni(x){return x.G.fase==='disegna'?x.chiudi('Svela adesso','Tocca ancora: il round finisce'):'';},
  dopo(x){const G=x.G;if(G.fase==='scegli'){x.D=null;return;}const cv=x.root.querySelector('.gt-tela');if(!cv)return;let D=x.D;
    if(!D||D.r!==G.round)D=x.D={r:G.round,vt:0,tr:[],ks:[],cv:null,ch:false};
    if(D.cv!==cv){D.cv=cv;D.T=gxTela(cv,0);this.tutto(D);
      if(cv.classList.contains('gt-mia'))gxDito(cv,D.T,()=>[x.M.c,x.M.w],(p,k)=>{D.tr.push(p);D.ks.push(k);x.manda({fai:'tratto',k,p},true);});}
    const a=x.root.querySelector('.gt-att');if(a)gxMetti(a,gxMatite(x.M)+gxSpess(x.M));
    const mio=cv.classList.contains('gt-mia');if(mio?(!D.vt&&G.nt>0):(G.vt!==D.vt||G.nt>D.tr.length))this.rileggi(x,D);else if(!D.vt)D.vt=G.vt;},
  tutto(D){D.T.vuoto();for(const p of D.tr)D.T.uno(p);},
  rileggi(x,D){if(D.ch)return;D.ch=true;x.o.chiedi().then(r=>{D.ch=false;if(x.D!==D||!r.tr)return;D.vt=r.vt;D.tr=r.tr;this.tutto(D);}).catch(()=>{setTimeout(()=>{D.ch=false;},1500);});},
  tratti(x,m){const D=x.D;if(!D)return;
    if(m.n!==undefined){if(m.vt<=D.vt)return;if(m.vt!==D.vt+1||m.n>D.tr.length)return this.rileggi(x,D);D.vt=m.vt;D.tr.length=m.n;return this.tutto(D);} /* annulla o pulisci: restano i primi n */
    if(x.tu.lui)return;if(m.vt!==D.vt||m.da>D.tr.length)return this.rileggi(x,D);if(m.da<D.tr.length)return;for(const p of m.tr){D.tr.push(p);D.T.uno(p);}},
  gomma(x,k){x.manda({fai:k});}},

mani:{
  scelta:v=>({fai:'voto',f:+v}),
  testa(x){const G=x.G;if(G.fase==='disegna')return [`Disegna ${G.pezzo}`,`Pezzo ${G.parte+1} di 3. ${x.fatti(G.fatti,'Hanno consegnato')}`];if(G.fase==='voto')return ['I capolavori',`Votate il più bello. ${x.fatti(G.votato,'Hanno votato')}`];return [G.esito.primi.length?'Il preferito':'Nessun voto',G.esito.primi.length>1?'Parità in cima.':''];},
  corpo(x){const G=x.G,tu=x.tu;if(G.fase==='disegna'){if(!tu.gioca)return '';if(tu.fatto)return '<p>Consegnato. Aspettiamo gli altri.</p>';
      return `<p>${G.parte===0?'Fai arrivare il collo fino al bordo in basso: qualcun altro continuerà da lì.':G.parte===1?'Parti dai segni in alto, sono l’attacco del collo. Fai arrivare la vita fino al bordo in basso.':'Parti dai segni in alto e finisci il personaggio.'}</p><canvas class="gt-tela gt-mia" role="img" aria-label="Il tuo foglio"></canvas><div class="gt-att"></div>`;}
    const E=G.esito,l=Array.from({length:G.fogli},(_,i)=>i);if(E)l.sort((a,b)=>(E.conta[b]||0)-(E.conta[a]||0));
    return `<div class="gt-gal">${l.map(f=>{const d=`<canvas data-f="${f}" role="img" aria-label="Disegno ${f+1}"></canvas>`;return E?`<figure class="${E.primi.includes(f)?'gt-top':''}">${d}<figcaption>${E.conta[f]?`<b>${E.conta[f]} ${E.conta[f]===1?'voto':'voti'}</b> `:''}${E.autori[f].map(x.nome).join(', ')}</figcaption></figure>`:tu.gioca&&!tu.votato?`<button type="button" data-gp="sel" data-v="${f}" aria-pressed="${x.sel===String(f)}">${d}</button>`:`<div>${d}</div>`;}).join('')}</div>${E?x.classifica()+'<p class="gi-reg">10 fiches a chi ha disegnato un pezzo del preferito. In parità valgono tutti.</p>':''}`;},
  azioni(x){const G=x.G,tu=x.tu;if(G.fase==='disegna')return (tu.gioca&&!tu.fatto?x.b('consegna','Consegna'):'')+x.chiudi('Chiudi questo pezzo','Tocca ancora: chi manca consegna così');
    if(G.fase==='voto')return (tu.gioca?(tu.votato?'<p>Voto dato. Aspettiamo gli altri.</p>':x.b('voto',x.sel!==''?'Vota questo':'Tocca un disegno',x.sel==='')):'')+x.chiudi('Chiudi il voto adesso','Tocca ancora: chi manca non vota');return '';},
  dopo(x,nuovo){const G=x.G;if(G.fase==='disegna'){const cv=x.root.querySelector('.gt-tela');if(!cv){if(nuovo)x.D=null;return;}
      let D=x.D;if(!D||D.p!==G.passo){D=x.D={p:G.passo,tr:[],ks:[],guida:[],cv:null};x.o.chiedi().then(r=>{if(x.D!==D||r.passo!==D.p)return;D.guida=r.guida||[];if(r.mio&&r.mio.length&&!D.tr.length){D.tr=r.mio;D.ks=r.mio.map((_,i)=>-i);}this.tutto(D);}).catch(()=>{});}
      if(D.cv!==cv){D.cv=cv;D.T=gxTela(cv,G.parte?90:0);D.y0=G.parte?90:0;this.tutto(D);gxDito(cv,D.T,()=>[x.M.c,x.M.w],(p,k)=>{D.tr.push(p);D.ks.push(k);D.sporco=true;});}
      const a=x.root.querySelector('.gt-att');if(a)gxMetti(a,gxMatite(x.M)+gxSpess(x.M));return;}
    if(x.G.fase!=='voto'&&x.G.fase!=='esito')return;const mostra=()=>{x.root.querySelectorAll('canvas[data-f]').forEach(cv=>{const f=x.F&&x.F[cv.dataset.f];if(!f||cv._f===f)return;cv._f=f;const c=cv.getContext('2d'),w=Math.min(700,Math.round(cv.clientWidth*2)),k=w/1000;cv.width=w;cv.height=w*3;c.fillStyle='#fff';c.fillRect(0,0,w,w*3);c.lineCap=c.lineJoin='round';
        f.forEach((pz,n)=>{c.save();c.beginPath();c.rect(0,n*w,w,w);c.clip();for(const p of pz){c.strokeStyle=GXCOL[p[0]];c.lineWidth=GXSPE[p[1]]*k;c.beginPath();c.moveTo(p[2]*k,(p[3]+n*1000)*k);for(let i=4;i<p.length;i+=2)c.lineTo(p[i]*k,(p[i+1]+n*1000)*k);c.stroke();}c.restore();});});};
    if(x.Fr!==G.round){x.Fr=G.round;x.F=null;const leggi=()=>x.o.chiedi().then(r=>{if(r.fogli){x.F=r.fogli;mostra();}}).catch(()=>setTimeout(leggi,1500));leggi();}else mostra();},
  tutto(D){D.T.vuoto();for(const p of D.guida)D.T.uno(p);for(const p of D.tr)D.T.uno(p);if(D.y0){const c=D.cv.getContext('2d'),h=D.y0*D.cv.width/1000;c.save();c.strokeStyle='#8f1224';c.lineWidth=Math.max(1,D.cv.width/400);c.setLineDash([D.cv.width/60,D.cv.width/60]);c.beginPath();c.moveTo(0,h);c.lineTo(D.cv.width,h);c.stroke();c.restore();}},
  gomma(x,k){const D=x.D;if(!D)return;const u=D.ks[D.ks.length-1];if(k==='pulisci'){D.tr=[];D.ks=[];}else while(D.ks.length&&D.ks[D.ks.length-1]===u){D.ks.pop();D.tr.pop();}D.sporco=true;this.tutto(D);},
  /* a tempo scaduto il foglio parte da solo; ogni 6 secondi una bozza, così chi perde la rete non perde il pezzo */
  batte(x,r){const D=x.D,G=x.G;if(!D||G.fase!=='disegna'||D.p!==G.passo||x.tu.fatto||D.via)return;if(r<=0){D.via=true;return this.consegna(x);}if(D.sporco&&performance.now()-(D.boz||0)>6000){D.boz=performance.now();D.sporco=false;x.manda({fai:'bozza',d:D.tr},true);}},
  consegna(x){if(x.D)x.invia({fai:'consegna',d:x.D.tr}).then(ok=>{if(!ok&&x.D)x.D.via=false;});}},

borsa:{
  testa(x){const G=x.G;if(G.fase==='esito'){const [id,v]=G.esito.ricchi[0]||[];return ['Crollo!',!(v>1000)?'Nessuno chiude in guadagno.':id===x.io?'Sei il più ricco di tutti.':`${x.nome(id)} è il più ricco di tutti.`];}
    return [`Giorno ${G.giorno}`,['Mercato tranquillo.','Qualche scricchiolio.','Aria pesante.','Tremano i vetri!'][G.ansia]];},
  corpo(x){const G=x.G,tu=x.tu,E=G.esito;
    const graf=i=>{const h=G.storia[i],a=Math.max(...h,1),b=Math.min(...h),n=Math.max(1,h.length-1);return `<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points="${h.map((v,j)=>`${(j/n*100).toFixed(1)},${(32-(v-b)/Math.max(1,a-b)*30).toFixed(1)}`).join(' ')}"/></svg>`;};
    const t=G.titoli.map((n,i)=>{const m=G.mosse[i];return `<li class="${m<0?'giu':m>0?'su':''}"><div class="gt-tit"><b>${gxE(n)}${tu.gioca&&tu.q[i]?` <small>ne hai ${tu.q[i]}</small>`:''}</b><strong>${G.prezzi[i]}</strong><em>${m?(m>0?'+':'')+m+'%':''}</em>${graf(i)}</div>${E||!tu.gioca?'':`<div class="gt-ord">${[[1,'+1','Compra 1'],[5,'+5','Compra 5'],[99,'Tutto','Compra tutto'],[-1,'−1','Vendi 1'],[-99,'Vendi','Vendi tutto']].map(([k,l,a])=>`<button type="button" data-gp="m" data-m="${gxE(JSON.stringify({fai:'ordine',t:i,q:k}))}" aria-label="${a} di ${gxE(n)}"${k>0?(tu.soldi<G.prezzi[i]?' disabled':''):(tu.q[i]?'':' disabled')} class="${k<0?'gt-v':''}">${l}</button>`).join('')}</div>`}</li>`;}).join('');
    const r=`<ol class="gt-ric">${(E?E.ricchi:G.ricchi).map(([id,v])=>`<li${id===x.io?' class="io"':''}><b>${x.nome(id)}</b> ${v}</li>`).join('')}</ol>`;
    if(E)return `<h2>Monete alla fine</h2>${r}<ul class="gt-bor">${t}</ul>`+x.classifica()+'<p class="gi-reg">Conta chi chiude sopra le 1000 monete di partenza: 40, 25 e 15 fiches ai primi tre, 10 agli altri.</p>';
    return `<div class="gt-dom gt-voce"><small>Voce di corridoio: ${gxE(G.titoli[G.voce.t])} ${G.voce.su?'salirà':'scenderà'}</small><b>${gxE(G.voce.x)}</b>${tu.spia?`<p class="gt-spia">Lo sai solo tu: la voce è <strong>${tu.vera?'vera':'falsa'}</strong>.</p>`:''}</div>${tu.gioca?`<p class="gt-cas"><span>Monete <b>${tu.soldi}</b></span><span>In tutto <b>${tu.vale}</b></span></p>`:''}<ul class="gt-bor">${t}</ul>${r}`;},
  azioni:()=>'',fermo:G=>G.fase==='mercato'},

astronave:{
  fermo:G=>G.fase==='gioco',
  testa(x){const G=x.G;if(G.fase==='pronti')return [`Settore ${G.liv}`,G.liv===1?'Leggi a voce il tuo ordine. Ascolta gli altri e usa i tuoi comandi.':'Comandi nuovi. Si va più veloci.'];if(G.fase==='gioco')return [`Settore ${G.liv}`,''];return [G.esito.vinto?'Salvi!':'Astronave persa',G.esito.liv?`Settori superati: ${G.esito.liv}. Ordini mancati: ${G.persi}.`:'Neanche un settore. Urlate di più.'];},
  corpo(x){const G=x.G,tu=x.tu;if(G.fase==='esito')return x.classifica()+'<p class="gi-reg">10 fiches a testa per ogni settore superato.</p>';
    return `<div class="gt-nave"><div><span>Scafo</span><i class="${G.scafo<=35?'gt-male':''}"><u style="transform:scaleX(${G.scafo/100})"></u></i></div><div><span>Rotta</span><i><u style="transform:scaleX(${Math.min(1,G.fatti/G.serve)})"></u></i></div></div>${tu.gioca&&G.fase==='gioco'?'<div class="gt-ordine"></div>':''}${tu.gioca?`<div class="gt-com">${tu.com.map(c=>`<div><b>${gxE(c.nome)}</b>${c.tipo==='leva'?`<span class="gt-leva" role="group" aria-label="${gxE(c.nome)}">${[0,1,2,3,4].map(v=>`<button type="button" data-gp="m" data-m='{"fai":"comando","c":${c.c},"v":${v}}' aria-pressed="${c.v===v}">${v}</button>`).join('')}</span>`:c.tipo==='inter'?`<button type="button" class="gt-int" data-gp="m" data-m='{"fai":"comando","c":${c.c}}' aria-pressed="${!!c.v}">${c.v?'Acceso':'Spento'}</button>`:`<button type="button" class="gt-tasto" data-gp="m" data-m='{"fai":"comando","c":${c.c}}'>Premi</button>`}</div>`).join('')}</div>`:''}`;},
  dopo(x){const o=x.tu.ord,z=x.root.querySelector('.gt-ordine');if(!z)return;if(o)x.mem.f=performance.now()+o.resta;gxMetti(z,o?`<b>${gxE(o.t)}</b><i><u></u></i>`:'<b>Ascolta gli altri</b>');z.dataset.n=o?o.n:'';this.batte(x);},
  batte(x){const o=x.tu&&x.tu.ord,u=x.root.querySelector('.gt-ordine u');if(o&&u){const k=Math.max(0,Math.min(1,(x.mem.f-performance.now())/o.tot));u.style.transform=`scaleX(${k})`;u.parentNode.classList.toggle('gt-male',k<.35);}}},

lupus:{
  scelta:v=>({fai:'scelta',chi:v}),
  carta(x){const t=x.tu;if(!t.ruolo)return '';return `<small>Sei</small><b>${gxE(t.ruolo)}</b><small>${gxE(t.spiega)}</small>${t.branco&&t.branco.length?`<small class="gt-br">Con te: ${t.branco.map(x.nome).join(', ')}</small>`:''}${(t.note||[]).slice(-3).map(n=>`<small class="gt-br">${gxE(n)}</small>`).join('')}`;},
  testa(x){const G=x.G,tu=x.tu,c=G.cosa,f=tu.gioca&&!tu.vivo?' Tu sei fuori: guarda e non parlare.':'';
    if(G.fase==='ruolo')return ['La tua carta',`Hanno guardato ${G.visti} su ${G.chi.length}`];
    if(G.fase==='notte')return [`Notte ${G.notte}`,(tu.vivo?'In silenzio. Tutti toccano lo schermo.':'Il villaggio dorme.')+f];
    if(G.fase==='giorno')return [c&&c.morto?`${x.nome(c.morto)==='Tu'?'Sei stato sbranato':x.nome(c.morto)+' non c’è più'}`:'Nessun morto','È giorno: parlatene e scoprite i lupi.'+f];
    if(G.fase==='voto')return ['Chi condannate?',`Hanno votato ${G.votato.length} su ${G.vivi.length}.`+f];
    if(G.fase==='verdetto')return [c.morto?`Condannato: ${x.nome(c.morto)}`:'Nessun condannato',(c.morto?c.lupo===undefined?'Cos’era, lo sa solo il medium.':c.lupo?'Era un lupo!':'Non era un lupo.':'Voti pari o troppi astenuti.')+f];
    return [{villaggio:'Vince il villaggio',lupi:'Vincono i lupi',giullare:'Vince il giullare'}[G.esito.chi],{villaggio:'Tutti i lupi sono fuori.',lupi:'Ormai sono in maggioranza.',giullare:'Voleva farsi condannare, e ci siete cascati.'}[G.esito.chi]];},
  corpo(x){const G=x.G,tu=x.tu,E=G.esito,morto=Object.fromEntries(G.morti.map(m=>[m.id,m.come==='sbranato'?'Sbranato':m.come==='condannato'?'Condannato':'Uscito']));
    if(E)return `<ul class="gt-risp">${E.ruoli.map(([id,r])=>`<li class="${morto[id]?'via':''}">${x.chip(id)}<span><b>${x.nome(id)}</b><small>${r}${morto[id]?', '+morto[id].toLowerCase():''}</small></span></li>`).join('')}</ul>`+x.classifica()+'<p class="gi-reg">30 fiches a chi vince, anche se è già fuori. 40 al giullare che si fa condannare.</p>';
    if(G.fase==='ruolo')return '';
    if((G.fase==='notte'||G.fase==='voto')&&tu.puo&&!tu.fatto){const P=Object.fromEntries((tu.prede||[]).map(([a,b])=>[b,x.nome(a)]));return `<p class="gt-seg">${G.fase==='voto'?'Vota chi mandare fuori.':{lupo:'Chi sbranate stanotte?',veggente:'Di chi vuoi scoprire la natura?',guardia:'Chi proteggi stanotte?'}[tu.tipo]||'Chi ti sembra un lupo? È solo una tua impressione, non la vede nessuno.'}</p>`+x.griglia(tu.puo,true,id=>P[id]?'Scelto da '+P[id]:'');}
    const v=G.fase==='verdetto'&&G.cosa.voti?`<ul class="gt-detti">${G.cosa.voti.map(([a,b])=>`<li><b>${x.nome(a)}</b> ${b?'ha votato '+(b===x.io?'te':x.nome(b)):'si è astenuto'}</li>`).join('')}</ul>`:'';
    return x.griglia(G.chi.map(c=>c.id),false,id=>morto[id]||(G.fase==='voto'&&G.votato.includes(id)?'Ha votato':'')).replace(/<div class="(?:via)?">(?=(?:(?!<\/div>).)*<small>(?:Sbranato|Condannato|Uscito))/g,'<div class="via">')+v;},
  azioni(x){const G=x.G,tu=x.tu;
    if(G.fase==='ruolo')return (tu.gioca&&!tu.visto?x.b('visto',x.visto?'Ho visto':'Prima guarda la carta',!x.visto):'')+(x.host&&tu.visto?x.due('avanti','Comincia senza aspettare','Tocca ancora: cala la notte'):'');
    if(G.fase==='notte'||G.fase==='voto'){const V=G.fase==='voto',n=x.sel?gxE(x.p(x.sel).nome):'';return (tu.puo?tu.fatto?'<p>Fatto. Aspettiamo gli altri.</p>':x.b('voto',!x.sel?'Scegli una persona':V?'Vota '+n:'Conferma: '+n,!x.sel)+(V?x.due('nullo','Mi astengo','Tocca ancora: ti astieni'):''):'')+x.chiudi(V?'Chiudi il voto adesso':'Chiudi la notte adesso','Tocca ancora: chi manca non sceglie');}
    if(G.fase==='giorno')return x.host?x.b('avanti','Si vota'):`<p>${x.H()} apre il voto quando siete pronti.</p>`;
    if(G.fase==='verdetto')return x.host?x.b('avanti','Cala la notte'):`<p>${x.H()} fa calare la notte.</p>`;return '';},
  sotto(x){const G=x.G;return G.fase==='ruolo'?`<p>In gioco: ${G.elenco.map(([n,k])=>`${k>1?k+' × ':''}${n}`).join(', ')}.</p>`:'';}},
};
