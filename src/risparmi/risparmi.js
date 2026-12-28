/* ================= RISPARMI (28 dic): lo stipendio diviso in buste, ogni spesa segnata nella sua =================
   Raccolta `risparmi`, importi sempre in centesimi:
   cfg = {giorno, voci:{id:{n,c,o,t:'s'|'r',off}}, fisse:{id:{n,amt,v,g}}}   t: 's' busta di spesa, 'r' soldi messi via
   p-AAAA-MM = {stip, al:{voce:cent}, salta:{fissa:1}}   il mese, che parte dal giorno dello stipendio
   s-<id> = {d,amt,v,t,nome,fx}   una spesa; quelle fisse hanno id s-fx-<fissa>-<mese>, così due dispositivi non la scrivono due volte
   Mai cifre nel Menu: Nico usa Capri anche al lavoro. */
const RS_COL=['#965FD4','#8BD450','#4FA8FF','#FFB01F','#2FC8BE','#FF6FA8','#FF6B4A','#3F6D4E','#C9A27A','#7F8A97'];
const RS_DEF={giorno:1,voci:{fisse:{n:'Spese fisse',c:RS_COL[0],o:0,t:'s'},spesa:{n:'Spesa',c:RS_COL[1],o:1,t:'s'},trasporti:{n:'Trasporti',c:RS_COL[2],o:2,t:'s'},svago:{n:'Svago',c:RS_COL[3],o:3,t:'s'},risparmi:{n:'Risparmi',c:RS_COL[4],o:4,t:'r'}},fisse:{}};
const RSV={k:'',torta:'stip',tutte:false};
const rsMap=()=>CACHE.risparmi||new Map();
const rsCfg=()=>{const c=rsMap().get('cfg')||{};return {giorno:c.giorno||1,voci:clone(c.voci||RS_DEF.voci),fisse:clone(c.fisse||{})};};
const rsEur=c=>{const n=(+c||0)/100;return n.toLocaleString('it-IT',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2,useGrouping:'always'})+' €';};
const rsIn=c=>c?String((c/100).toFixed(c%100?2:0)).replace('.',','):'';
/* «12,50», «12.50», «1.234,50», «1.500» → centesimi; null se non è un importo */
function rsCent(t){t=String(t||'').replace(/[€\s]/g,'');if(!t)return 0;if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');
  return /^\d{1,7}(\.\d{0,2})?$/.test(t)?Math.round(parseFloat(t)*100):null;}
const rsSp=(k,n)=>{const d=new Date(k+'-15T12:00:00');d.setMonth(d.getMonth()+n);return isoDay(d).slice(0,7);};
const rsKey=(day,g)=>+day.slice(8)>=g?day.slice(0,7):rsSp(day.slice(0,7),-1);
const rsDal=(k,g)=>k+'-'+String(g).padStart(2,'0');
const rsAl=(k,g)=>addPeriod(rsDal(rsSp(k,1),g),-1,'g');
const rsGM=d=>new Date(d+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'short'});
const rsVoci=(c,k,sp)=>Object.entries(c.voci).map(([id,v])=>({id,...v})).filter(v=>!v.off||(sp&&sp[v.id])||(k&&k.al&&k.al[v.id])).sort((a,b)=>a.o-b.o);
function rsMese(k,c=rsCfg()){const dal=rsDal(k,c.giorno),al=rsAl(k,c.giorno),p=rsMap().get('p-'+k)||null,L=[];
  for(const [id,x] of rsMap())if(id.startsWith('s-')&&x&&x.d>=dal&&x.d<=al)L.push({id,...x});
  L.sort((a,b)=>b.d.localeCompare(a.d)||(b.created||0)-(a.created||0));const sp={};for(const x of L)sp[x.v]=(sp[x.v]||0)+x.amt;
  return {k,dal,al,p,L,sp,tot:L.reduce((a,x)=>a+x.amt,0),voci:rsVoci(c,p,sp)};}
/* spese fisse: entrano da sole quando arriva il loro giorno, solo nel mese in corso e solo se lo stipendio è già stato diviso */
function rsFisse(){if(!S.ready||!SB)return;const c=rsCfg(),oggi=isoDay(),k=rsKey(oggi,c.giorno),p=rsMap().get('p-'+k);if(!p)return;
  for(const [id,f] of Object.entries(c.fisse)){const did='s-fx-'+id+'-'+k;if(rsMap().has(did)||(p.salta||{})[id]||!c.voci[f.v])continue;
    const m=f.g>=c.giorno?k:rsSp(k,1),last=new Date(+m.slice(0,4),+m.slice(5),0).getDate(),d=m+'-'+String(Math.min(f.g,last)).padStart(2,'0');
    if(d<=oggi)put('risparmi/'+did,{d,amt:f.amt,v:f.v,t:f.n,nome:f.n,fx:id,created:Date.now(),upd:Date.now()});}}
function rsTorta(P){if(!P.length)return '';const tot=P.reduce((a,x)=>a+x.amt,0);let a=-Math.PI/2;
  const pt=t=>(60+56*Math.cos(t)).toFixed(2)+' '+(60+56*Math.sin(t)).toFixed(2);
  const pct=x=>{const n=x.amt/tot*100;return n>0&&n<1?'<1':Math.round(n);};
  return `<div class="rs-tw"><svg class="rs-torta" viewBox="0 0 120 120" role="img" aria-label="${esc(P.map(x=>x.n+' '+pct(x)+'%').join(', '))}">${P.length===1?`<circle cx="60" cy="60" r="56" fill="${esc(P[0].c)}"/>`:P.map(x=>{const b=a+x.amt/tot*2*Math.PI,s=`<path d="M60 60L${pt(a)}A56 56 0 ${b-a>Math.PI?1:0} 1 ${pt(b)}Z" fill="${esc(x.c)}"/>`;a=b;return s;}).join('')}</svg>
    <ul class="rs-leg">${P.map(x=>`<li><i style="background:${esc(x.c)}"></i><span>${esc(x.n)}</span><b>${pct(x)}%</b><em>${rsEur(x.amt)}</em></li>`).join('')}</ul></div>`;}
function renderRisparmi(){const box=$('#rs-main');if(!box||!S.ready)return;rsFisse();
  const c=rsCfg(),ora=rsKey(isoDay(),c.giorno);if(!RSV.k)RSV.k=ora;const m=rsMese(RSV.k,c),p=m.p,al=(p&&p.al)||{};
  const vs=m.voci.filter(v=>v.t!=='r'),vr=m.voci.filter(v=>v.t==='r'),via=vr.reduce((a,v)=>a+(al[v.id]||0),0),bud=vs.reduce((a,v)=>a+(al[v.id]||0),0);
  $('#rs-sum').innerHTML=p?`Restano <b>${rsEur(bud-m.tot)}</b> da spendere`:RSV.k===ora?'Lo stipendio di questo mese è ancora da dividere':'Mese senza stipendio segnato';
  $('#rs-stats').innerHTML=p?[[rsEur(p.stip),'Stipendio'],[rsEur(m.tot),'Speso']].map(([n,l])=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`).join(''):'';
  const busta=v=>{const a=al[v.id]||0,s=m.sp[v.id]||0,r=a-s,q=a?Math.min(100,s/a*100):s?100:0;return `<button type="button" class="rs-b${r<0?' over':''}" data-rsv="${esc(v.id)}" style="--c:${esc(v.c)}" aria-label="${esc(v.n)}: ${r<0?'sforato di '+rsEur(-r):'restano '+rsEur(r)}. Aggiungi una spesa">
      <span class="rs-r"><b>${esc(v.n)}</b><strong>${r<0?'sforato di '+rsEur(-r):'restano '+rsEur(r)}</strong></span><span class="rs-r2"><span class="rs-bar"><i style="width:${q.toFixed(1)}%"></i></span><small>${rsEur(s)} di ${rsEur(a)}</small></span></button>`;};
  const tutto=v=>{let t=0;for(const [id,x] of rsMap())if(id.startsWith('p-')&&x&&x.al)t+=x.al[v.id]||0;return t;};
  const resto=p?p.stip-bud-via:0;
  const P=(RSV.torta==='stip'?[...m.voci.map(v=>({n:v.n,c:v.c,amt:al[v.id]||0})),{n:'Da assegnare',c:'#B9B6C6',amt:Math.max(0,resto)}]:vs.map(v=>({n:v.n,c:v.c,amt:m.sp[v.id]||0}))).filter(x=>x.amt>0);
  const L=RSV.tutte?m.L:m.L.slice(0,8);
  box.innerHTML=`<div class="rs-nav"><button class="btn ghost" type="button" data-rsm="-1" aria-label="Mese prima">‹</button><div><b>${esc(monthLabel(m.k))}</b>${c.giorno>1?`<small>${rsGM(m.dal)} – ${rsGM(m.al)}</small>`:''}</div><button class="btn ghost" type="button" data-rsm="1" aria-label="Mese dopo"${m.k>=rsSp(ora,1)?' disabled':''}>›</button></div>
  <div class="rs-grid"><div class="card rs-buste"><h2>Buste</h2>
    ${p?`${vs.map(busta).join('')}${vr.map(v=>`<div class="rs-b rs-via" style="--c:${esc(v.c)}"><span class="rs-r"><b>${esc(v.n)}</b><strong>${rsEur(al[v.id]||0)} messi via</strong></span>${tutto(v)!==(al[v.id]||0)?`<small>${rsEur(tutto(v))} in tutto</small>`:''}</div>`).join('')}
      ${resto?`<p class="mini rs-resto">${resto>0?`Hai ancora ${rsEur(resto)} da assegnare.`:`Hai assegnato ${rsEur(-resto)} più dello stipendio.`}</p>`:''}
      <button class="btn" type="button" id="rs-dividi">Cambia la divisione</button>`
    :`<p>Scrivi quanto è arrivato e dividilo tra le buste. ${rsPrima(m.k)?'Parti dalla divisione dell\'ultima volta.':'Le voci le puoi cambiare da «Voci e spese fisse».'}</p><button class="btn pri" type="button" id="rs-dividi">Dividi lo stipendio</button>`}</div>
  <div class="card rs-pie"><div class="rs-ph"><h2>Dove vanno</h2><div class="seg" id="rs-tt"><button type="button" data-t="stip" class="${RSV.torta==='stip'?'on':''}" aria-pressed="${RSV.torta==='stip'}">Stipendio</button><button type="button" data-t="sp" class="${RSV.torta==='sp'?'on':''}" aria-pressed="${RSV.torta==='sp'}">Spese</button></div></div>
    ${rsTorta(P)||`<p class="mini">${RSV.torta==='stip'?'La torta compare quando dividi lo stipendio.':'Ancora nessuna spesa in questo mese.'}</p>`}</div>
  <div class="card rs-mov"><h2>Spese del mese</h2>${m.L.length?L.map(x=>{const v=c.voci[x.v]||{n:'Senza voce',c:'#7F8A97'},g=new Date(x.d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'});
      return `<button type="button" class="rs-m" data-rss="${esc(x.id)}"><i style="background:${esc(v.c)}"></i><span><b>${esc(x.t||v.n)}</b><small>${esc([g,x.t?v.n:'',x.fx?'fissa':''].filter(Boolean).join(' · '))}</small></span><strong>${rsEur(x.amt)}</strong></button>`;}).join(''):'<p class="mini">Nessuna spesa segnata. Tocca una busta per aggiungerne una.</p>'}
    ${m.L.length>8?`<button class="btn ghost" type="button" id="rs-tutte">${RSV.tutte?'Mostra meno':'Mostra tutte ('+m.L.length+')'}</button>`:''}</div></div>`;}
/* la divisione da cui partire: il mese più recente prima di questo */
function rsPrima(k){const l=[...rsMap().keys()].filter(x=>x.startsWith('p-')&&x<'p-'+k).sort().pop();return l?rsMap().get(l):null;}
const rsTesta=t=>`<div class="mh"><h2>${t}</h2><button class="x" data-close aria-label="Chiudi">×</button></div>`;
function rsDividi(k){const m=rsMese(k),p=m.p||rsPrima(k)||{stip:0,al:{}},V=m.voci.filter(v=>!v.off||(m.p&&(m.p.al||{})[v.id]));
  openModal(`${rsTesta('Stipendio di '+esc(monthLabel(k).toLowerCase()))}
    <form class="form" id="rf-d" autocomplete="off"><label class="f full"><span>Quanto è arrivato</span><input name="stip" inputmode="decimal" value="${rsIn(p.stip)}" placeholder="0"></label></form>
    <p class="rs-da" id="rs-da" aria-live="polite" aria-atomic="true"></p>
    <div class="rs-dl">${V.map(v=>`<div class="rs-d" style="--c:${esc(v.c)}"><label for="rd-${esc(v.id)}">${esc(v.n)}</label><button type="button" class="btn" data-rpm="-1000" aria-label="${esc(v.n)}: 10 euro in meno">−</button><input id="rd-${esc(v.id)}" data-v="${esc(v.id)}" inputmode="decimal" value="${rsIn((p.al||{})[v.id])}" placeholder="0"><button type="button" class="btn" data-rpm="1000" aria-label="${esc(v.n)}: 10 euro in più">+</button></div>`).join('')}</div>
    <div class="mf"><span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="rs-ok" type="button">Salva</button></div>`);
  const st=$('#rf-d').stip,I=$$('.rs-dl input',DLG);
  const conta=()=>{const s=rsCent(st.value),a=I.map(i=>rsCent(i.value)),ko=s===null||a.includes(null),r=ko?0:s-a.reduce((x,y)=>x+y,0),el=$('#rs-da');el.classList.toggle('no',ko||r<0);
    el.textContent=ko?'Un importo non è scritto bene':r>0?'Da assegnare: '+rsEur(r):r<0?'Hai assegnato '+rsEur(-r)+' di troppo':s?'Tutto assegnato':'Scrivi quanto è arrivato';return {ko,s,a,r};};
  conta();$('#rf-d').onsubmit=e=>e.preventDefault();DLG.querySelector('.rs-dl').addEventListener('input',conta);st.addEventListener('input',conta);
  DLG.querySelector('.rs-dl').addEventListener('click',e=>{const b=e.target.closest('[data-rpm]');if(!b)return;const i=b.parentNode.querySelector('input');i.value=rsIn(Math.max(0,(rsCent(i.value)||0)+ +b.dataset.rpm))||'0';conta();});
  $('#rs-ok').onclick=async()=>{const r=conta();if(r.ko){toast('Controlla gli importi','err');return;}if(!r.s){toast('Scrivi quanto è arrivato','err');st.focus();return;}
    const al={};I.forEach((i,n)=>{if(r.a[n])al[i.dataset.v]=r.a[n];});closeModal();put('risparmi/p-'+k,{...(rsMap().get('p-'+k)||{}),stip:r.s,al,upd:Date.now()});toast('Stipendio diviso','ok');};}
function rsSpesa(x,voce){const isNew=!x,c=rsCfg(),oggi=isoDay(),m=rsMese(RSV.k||rsKey(oggi,c.giorno),c),d=x||{id:'s-'+uid(),d:oggi>=m.dal&&oggi<=m.al?oggi:oggi<m.dal?m.dal:m.al,amt:0,v:voce||lsGet('capri-rs-v'),t:''};
  const V=rsVoci(c).filter(v=>v.t!=='r'&&(!v.off||v.id===d.v));if(!V.some(v=>v.id===d.v))d.v=(V[0]||{}).id;if(!V.length){toast('Aggiungi prima una voce di spesa','err');rsVociModal();return;}
  openModal(`${rsTesta(isNew?'Nuova spesa':'Spesa')}<form class="form" id="rf-s" autocomplete="off">
    <label class="f full"><span>Quanto</span><input class="rs-q" name="amt" inputmode="decimal" value="${rsIn(d.amt)}" placeholder="0,00" ${isNew?'autofocus':''}></label>
    <div class="f full"><span>Da quale busta</span><div class="pick">${V.map(v=>`<label><input type="radio" name="v" value="${esc(v.id)}" ${v.id===d.v?'checked':''}><b><i class="rs-pt" style="background:${esc(v.c)}"></i>${esc(v.n)}</b></label>`).join('')}</div></div>
    <label class="f"><span>Giorno</span><input type="date" name="d" value="${esc(d.d)}"></label><label class="f"><span>Cosa (facoltativo)</span><input name="t" maxlength="80" value="${esc(d.t||'')}" placeholder="Es. benzina"></label></form>
    <div class="mf">${isNew?'':'<button class="btn danger" id="rs-del" type="button">Elimina</button>'}<span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="rs-ok" type="button">${isNew?'Aggiungi':'Salva'}</button></div>`);
  const f=$('#rf-s');f.onsubmit=e=>{e.preventDefault();$('#rs-ok').click();};
  $('#rs-ok').onclick=()=>{const amt=rsCent(f.amt.value),g=f.d.value,v=f.v.value;if(!amt){toast(amt===null?'L\'importo non è scritto bene':'Scrivi quanto hai speso','err');f.amt.focus();return;}if(!/^\d{4}-\d{2}-\d{2}$/.test(g)){toast('Scegli il giorno','err');return;}
    const {id,...o}=d,t=f.t.value.trim();lsSet('capri-rs-v',v);closeModal();put('risparmi/'+id,{...o,d:g,amt,v,t,nome:t||c.voci[v].n,created:o.created||Date.now(),upd:Date.now()});
    const w=rsMese(rsKey(g,c.giorno),c),r=((w.p&&w.p.al||{})[v]||0)-(w.sp[v]||0);toast(!w.p?'Spesa salvata':r<0?`${c.voci[v].n}: sforato di ${rsEur(-r)}`:`${c.voci[v].n}: restano ${rsEur(r)}`,'ok');};
  const del=$('#rs-del');if(del)del.onclick=()=>{if(!armed(del))return;closeModal();
    if(d.fx){const k=d.id.slice(-7),p=rsMap().get('p-'+k);if(p)put('risparmi/p-'+k,{...p,salta:{...(p.salta||{}),[d.fx]:1},upd:Date.now()});} /* tolta a mano: per questo mese non torna */
    dropUndo('risparmi/'+d.id,'Spesa eliminata');};}
function rsVociModal(){const c=rsCfg(),V=()=>Object.entries(c.voci).filter(([,v])=>!v.off).sort((a,b)=>a[1].o-b[1].o);
  const riga=([id,v])=>`<div class="rs-v" data-id="${esc(id)}"><input type="color" value="${esc(v.c)}" aria-label="Colore di ${esc(v.n)}"><input class="n" maxlength="30" value="${esc(v.n)}" placeholder="Nome" aria-label="Nome della voce"><select aria-label="Tipo"><option value="s">Spesa</option><option value="r"${v.t==='r'?' selected':''}>Da parte</option></select><button type="button" class="x" data-via aria-label="Togli ${esc(v.n)}">×</button></div>`;
  const fissa=([id,f])=>`<div class="rs-f" data-id="${esc(id)}"><input class="n" maxlength="40" value="${esc(f.n)}" placeholder="Es. Affitto" aria-label="Nome"><input class="a" inputmode="decimal" value="${rsIn(f.amt)}" placeholder="€" aria-label="Importo"><label>il <input class="g" type="number" min="1" max="31" value="${f.g||1}" aria-label="Giorno del mese"></label><select aria-label="Busta">${V().filter(([,v])=>v.t!=='r').map(([k,v])=>`<option value="${esc(k)}"${k===f.v?' selected':''}>${esc(v.n)}</option>`).join('')}</select><button type="button" class="x" data-via aria-label="Togli ${esc(f.n)}">×</button></div>`;
  const leggi=()=>{$$('.rs-v',DLG).forEach(r=>{const v=c.voci[r.dataset.id];v.n=r.querySelector('.n').value.trim();v.c=r.querySelector('[type=color]').value;v.t=r.querySelector('select').value;});
    $$('.rs-f',DLG).forEach(r=>{const f=c.fisse[r.dataset.id];f.n=r.querySelector('.n').value.trim();f.amt=rsCent(r.querySelector('.a').value);f.g=Math.min(31,Math.max(1,+r.querySelector('.g').value||1));f.v=r.querySelector('select').value;});const g=$('#rs-g');if(g)c.giorno=+g.value;};
  const disegna=()=>{$('#rs-vl').innerHTML=V().map(riga).join('');$('#rs-fl').innerHTML=Object.entries(c.fisse).map(fissa).join('')||'<p class="mini">Affitto, abbonamenti, bollette: si segnano da sole nel loro giorno.</p>';};
  openModal(`${rsTesta('Voci e spese fisse')}<div class="form"><label class="f full"><span>Il mese parte dal giorno</span><select id="rs-g">${Array.from({length:28},(_,i)=>`<option${i+1===c.giorno?' selected':''}>${i+1}</option>`).join('')}</select></label></div>
    <h3 class="rs-h">Voci</h3><div id="rs-vl"></div><button class="btn ghost" type="button" id="rs-pv">${ico('plus')}Voce</button>
    <h3 class="rs-h">Spese fisse</h3><div id="rs-fl"></div><button class="btn ghost" type="button" id="rs-pf">${ico('plus')}Spesa fissa</button>
    <div class="mf"><span class="sp"></span><button class="btn ghost" data-close type="button">Annulla</button><button class="btn pri" id="rs-ok" type="button">Salva</button></div>`);disegna();
  $('#rs-pv').onclick=()=>{leggi();const n=Object.keys(c.voci).length;c.voci[uid()]={n:'',c:RS_COL.find(x=>!V().some(([,v])=>v.c.toLowerCase()===x.toLowerCase()))||RS_COL[n%RS_COL.length],o:Math.max(-1,...Object.values(c.voci).map(v=>v.o))+1,t:'s'};disegna();const l=$$('.rs-v .n',DLG);l[l.length-1].focus();};
  $('#rs-pf').onclick=()=>{leggi();const v=V().filter(([,v])=>v.t!=='r')[0];if(!v){toast('Aggiungi prima una voce di spesa','err');return;}c.fisse[uid()]={n:'',amt:0,g:1,v:v[0]};disegna();const l=$$('.rs-f .n',DLG);l[l.length-1].focus();};
  $('#rs-vl').onclick=e=>{const b=e.target.closest('[data-via]');if(!b)return;leggi();c.voci[b.parentNode.dataset.id].off=true;disegna();}; /* resta nei mesi in cui è servita */
  $('#rs-fl').onclick=e=>{const b=e.target.closest('[data-via]');if(!b)return;leggi();delete c.fisse[b.parentNode.dataset.id];disegna();};
  $('#rs-ok').onclick=()=>{leggi();if(V().some(([,v])=>!v.n)||Object.values(c.fisse).some(f=>!f.n)){toast('Manca un nome','err');return;}if(Object.values(c.fisse).some(f=>!f.amt)){toast('Controlla gli importi delle spese fisse','err');return;}
    if(Object.values(c.fisse).some(f=>!c.voci[f.v]||c.voci[f.v].off||c.voci[f.v].t==='r')){toast('Una spesa fissa non ha più la sua busta: sceglila di nuovo','err');disegna();return;}
    RSV.k='';closeModal();put('risparmi/cfg',{...c,upd:Date.now()});toast('Salvato','ok');};}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest('#v-risparmi'))return;let b;
  if(t.closest('#rs-add'))rsSpesa();else if(t.closest('#rs-voci'))rsVociModal();else if(t.closest('#rs-dividi'))rsDividi(RSV.k);
  else if(t.closest('#rs-tutte')){RSV.tutte=!RSV.tutte;renderRisparmi();}
  else if(b=t.closest('[data-rsm]')){RSV.k=rsSp(RSV.k,+b.dataset.rsm);RSV.tutte=false;renderRisparmi();}
  else if(b=t.closest('#rs-tt [data-t]')){RSV.torta=b.dataset.t;renderRisparmi();}
  else if(b=t.closest('[data-rsv]'))rsSpesa(null,b.dataset.rsv);
  else if(b=t.closest('[data-rss]')){const x=rsMap().get(b.dataset.rss);if(x)rsSpesa({id:b.dataset.rss,...x});}});
SUBS.risparmi=()=>{if(S.view==='risparmi')renderRisparmi();};
