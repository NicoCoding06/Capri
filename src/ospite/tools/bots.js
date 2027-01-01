// Giocatori automatici per il bilanciamento. Uso:
//   node tools/bots.js full [giorni] [semi]     partite intere, tutte le politiche
//   node tools/bots.js arena [L] [n]            campagne singole a livello L con corpi a caso
//   node tools/bots.js muts [n]                 contributo di ogni mutazione alla vittoria
//   node tools/bots.js perks|powers|tactics|orders [n] [L]   scarto dalla media con quel solo elemento (o senza, per gli ordini)
//   node tools/bots.js novice [n]               prima campagna di un giocatore nuovo
// SEEDB=numero cambia i semi.
'use strict';
const Core=require('../core.js'),D=Core.DATA,X=Core._,H=3600e3;
const rng=s=>{const o={rs:s|0};return()=>X.rnd(o)};
const {alive,mineR}=X;
const ok=(G,a,t)=>Core.act(G,a,t).ok;
const A=(G,c,region,order,t,to)=>(!order||order!==BAN)&&Core.act(G,{type:'ordine',camp:c.id,region,order,to},t).ok;
const legal=(G,c,r,o)=>o!==BAN&&X.canOrder(G,c,{region:r,order:o})===null;

// ---------------------------------------------------------------- politiche dentro la campagna
const SITEV={laboratorio:1.5,caserma:1.7,capitale:1.1,spazioporto:1.35,centrale:1.25,antenna:1.2,granai:1.15,ospedale:1.05,tempio:1.15};
function clearOrders(G,c,t,keep){for(const g of c.R)if(g.order&&!keep(g))A(G,c,g.id,null,t)}
const camp={
 // a caso
 random(G,c,t,r){if(!c.pend&&r()<.15){const g=Math.floor(r()*c.R.length),u=X.SPAWN.concat(X.FUN)[Math.floor(r()*13)],k=Math.floor(r()*6);ok(G,k===4?{type:'berserk',camp:c.id,region:g,q:.1+r()*.4}:k===5?{type:'costruisci_citta',camp:c.id,region:g,kind:Object.keys(D.cityB)[Math.floor(r()*10)]}:k===0?{type:'nido',camp:c.id,region:g,unit:u}:k===1?{type:'sacrifica',camp:c.id,region:g,q:.05+r()*.6}:k===2?{type:'lavori',camp:c.id,region:g,r:r()*.5,p:r()*.5}:{type:'volonta',camp:c.id,will:['nascondi','cresci','guerra'][Math.floor(r()*3)]},t)}if(c.pend)return ok(G,{type:'svolta',camp:c.id,opt:Math.floor(r()*3)},t)||ok(G,{type:'svolta',camp:c.id,opt:1},t);
  if(r()<.25){const g=c.R[Math.floor(r()*c.R.length)],o=['infiltra','assalta','assedia','divora','dormi','fortifica','semina','sobilla'][Math.floor(r()*8)];if(!A(G,c,g.id,o,t,Math.floor(r()*c.R.length)))A(G,c,g.id,null,t)}
  if(r()<.04){const p=c.pow[Math.floor(r()*c.pow.length)];if(p)ok(G,{type:'potere',camp:c.id,power:p.id,region:Math.floor(r()*c.R.length)},t)}
  if(r()<.01)ok(G,{type:'tattica',camp:c.id,tactic:Object.keys(D.tactics)[Math.floor(r()*7)]},t)},
 // assalta sempre il primo raggiungibile
 greedy(G,c,t){if(c.pend)return ok(G,{type:'svolta',camp:c.id,opt:0},t)||ok(G,{type:'svolta',camp:c.id,opt:1},t)||ok(G,{type:'svolta',camp:c.id,opt:2},t);
  for(let k=0;k<4;k++){const used=c.R.filter(g=>g.order).length;if(used>=X.attOf(G,c))break;const g=c.R.filter(g=>!g.order&&!mineR(g)&&alive(g)&&legal(G,c,g.id,'assalta')).sort((a,b)=>b.sw-a.sw)[0];if(!g||!A(G,c,g.id,'assalta',t))break}
  for(const p of c.pow)if(p.cd<=0){const g=c.R.filter(g=>g.order==='assalta').sort((a,b)=>b.sw-a.sw)[0];ok(G,{type:'potere',camp:c.id,power:p.id,region:g?g.id:0},t)}},
 // solo infiltrazione
 infil(G,c,t){if(c.pend)return ok(G,{type:'svolta',camp:c.id,opt:1},t)||ok(G,{type:'svolta',camp:c.id,opt:0},t)||ok(G,{type:'svolta',camp:c.id,opt:2},t);
  for(const g of c.R)if(g.order&&(g.inf>.93||mineR(g)))A(G,c,g.id,null,t);
  for(let k=0;k<4;k++){const used=c.R.filter(g=>g.order).length;if(used>=X.attOf(G,c))break;const g=c.R.filter(g=>!g.order&&!mineR(g)&&alive(g)&&g.inf<.9&&legal(G,c,g.id,'infiltra')).sort((a,b)=>b.inf-a.inf)[0];if(!g||!A(G,c,g.id,'infiltra',t))break}},
 // giocatore nuovo ma sensato: segue la proposta, infetta finché non lo scoprono, poi assalta dove ha più massa; risponde alle svolte a caso
 novice(G,c,t,r){if(!c.pend&&due(c,'nid',12))naive(G,c,t,r);if(c.pend)return ok(G,{type:'svolta',camp:c.id,opt:Math.floor(r()*3)},t)||ok(G,{type:'svolta',camp:c.id,opt:1},t);const war=c.alert>25||c.phase>0||c.R.some(g=>g.inf>.6);for(const g of c.R)if(g.order&&(mineR(g)||(g.order==='infiltra'&&war)||(g.order==='assalta'&&g.sw<g.garrison*.5)||(g.order==='fortifica'&&g.purge<=0)))A(G,c,g.id,null,t);for(const g of c.R)if(g.purge>0&&g.garrison>g.sw&&g.flesh>.2&&g.order!=='fortifica')A(G,c,g.id,'fortifica',t);for(let k=0;k<3;k++){if(c.R.filter(g=>g.order).length>=X.attOf(G,c))break;const o=war?'assalta':'infiltra',g=c.R.filter(g=>!g.order&&!mineR(g)&&alive(g)&&legal(G,c,g.id,o)).sort((a,b)=>war?(b.sw-b.garrison)-(a.sw-a.garrison):b.inf-a.inf)[0];if(!g||!A(G,c,g.id,o,t))break}if(r()<.05){const g=c.R.filter(g=>g.order).sort((a,b)=>b.sw-a.sw)[0],p=c.pow[Math.floor(r()*c.pow.length)];if(g&&p)ok(G,{type:'potere',camp:c.id,power:p.id,region:g.id},t)}},
 idle(G,c,t){if(c.pend)smartEvent(G,c,t,{})},
 smart(G,c,t,r,o){o=o||{};if(!o.noNests&&!c.pend&&due(c,'nid',5)){if(o.mono){const a=X.autoNests(G,c);for(const[g,n]of X.nestsOf(c))n.u=o.mono}else{X.autoNests(G,c);if(due(c,'ret',30))X.retune(G,c)}if(!o.noBuild&&due(c,'bld',15))X.autoBuild(G,c);if(!o.noBers&&c.alert>50&&due(c,'ber',25)){const g=c.R.filter(g=>alive(g)&&g.inf>.3&&g.garrison>1&&!X.berErr(G,c,g)).sort((a,b)=>X.infN(b)-X.infN(a))[0];if(g)ok(G,{type:'berserk',camp:c.id,region:g.id,q:.25},t)}}smartCamp(G,c,t,o)}};
// nidi di un giocatore nuovo: uno ogni tanto, dove ci sono più infetti, unità scelta a caso fra quelle viste
function naive(G,c,t,r){const top=c.R.filter(g=>alive(g)).sort((a,b)=>X.infN(b)-X.infN(a))[0],n=X.nestsOf(c).length,k=X.nestCost(G,c);if(c.bio<k&&!n&&top.inf>.1)ok(G,{type:'sacrifica',camp:c.id,region:top.id,q:.3},t);if(c.bio>=k&&n<4)ok(G,{type:'nido',camp:c.id,region:top.id,unit:X.SPAWN[Math.floor(r()*6)]},t);if(c.alert>35&&c.will!=='guerra'&&r()<.3)ok(G,{type:'volonta',camp:c.id,will:'guerra'},t)}
const memo=new WeakMap(),due=(c,k,n)=>{let m=memo.get(c);if(!m)memo.set(c,m={});if(m[k]!==undefined&&c.step-m[k]<n)return false;m[k]=c.step;return true};
function threatOf(c,g){let m=g.garrison;for(const j of g.near){const q=c.R[j];if(!mineR(q)&&alive(q))m+=q.garrison*.4}return m}
// giocatore competente: guarda ciò che vedrebbe un umano (guarnigioni toccate, allarme, ricerca, dottrina)
let BAN=null;
function smartCamp(G,c,t,o){BAN=o.ban||null;const R=Core.race(G,c.rid),f=X.F(c.L),att=X.attOf(G,c),kn=(G.rc[c.rid]||{}).kn||{};
 if(c.pend)return smartEvent(G,c,t,o);
 // tattica
 const force=X.swTot(c),k=c.k,E=g=>g.garrison*k.Q*(.45+.55*g.morale)*(.72+.085*g.milF)*k.vul/k.hp*(1+1.0*g.fort/(1+k.siege*.9)),S=g=>g.sw*k.atk;
 if(!o.noTac&&c.step-c.tacT>=30&&due(c,'tac',28)){const cur=c.tactic;let best=cur,bv=-1;const quiet=o.quiet&&c.alert<40;for(const id in D.tactics){const T1=D.tactics[id];let v=0;for(const q of Core.T){let e=1;v+=c.s.atk[q]*(T1.mul[q]||1)*k.eff[q]}v*=(1+(T1.vs[R.doc]||0))/Math.pow(T1.loss,.7)*Math.pow(T1.agg,.3);if(quiet)v*=T1.inf/T1.know;if(v>bv){bv=v;best=id}}const cv=(()=>{const T1=D.tactics[cur];let v=0;for(const q of Core.T)v+=c.s.atk[q]*(T1.mul[q]||1)*k.eff[q];v*=(1+(T1.vs[R.doc]||0))/Math.pow(T1.loss,.7)*Math.pow(T1.agg,.3);if(quiet)v*=T1.inf/T1.know;return v})();if(best!==cur&&bv>cv*1.12)ok(G,{type:'tattica',camp:c.id,tactic:best},t)}
 // piano: silenzio finché conviene, poi colpo
 const infM=c.R.reduce((a,g)=>a+(alive(g)?Math.max(g.inf,mineR(g)?1:0):0),0)/c.R.length;
 const silent=(o.plan||(k.inf>.75&&(c.flags.plan!=='war')?'mix':'war'));
 const war=silent==='war'||c.alert>34||c.phase>0||infM>.5;
 const want=[];const it=c.en.intents;
 for(const g of c.R){if(!alive(g))continue;const p=S(g),e=E(g),near=g.near.some(j=>c.R[j].sw>1.5);
  const target=it.some(i=>i.r===g.id&&(i.seen)&&(i.k==='contro'||i.k==='caccia'||i.k==='incursione'));
  if((g.purge>0||target)&&g.sw>1&&g.flesh>.1&&e>.25*p)want.push([g,'fortifica',2.2+g.flesh]);
  if(mineR(g))continue;
  if(!o.noSob&&g.inf>.42&&g.garrison>2&&war&&legal(G,c,g.id,'sobilla')&&(g.inf>.6||c.alert>45))A(G,c,g.id,'sobilla',t);
  const sv=(SITEV[g.site]||1)*(g.cap&&R.soc==='impero'?1.4:1);
  let pull=0;for(const j of g.near){const q=c.R[j];if(q.sw>1&&!q.order&&!(c.cuts[g.id<j?g.id+'-'+j:j+'-'+g.id]>c.step))pull+=Math.max(0,q.sw-q.garrison*.5-1)}
  const pw=(g.sw+pull*.7)*k.atk;
  if(war&&legal(G,c,g.id,'assalta')){const ratio=pw/(e+.8);const trap=g.trap>c.step;if(trap&&g.sw>1&&!o.naive)want.push([g,'assedia',1.8*sv]);else if(ratio>.95)want.push([g,'assalta',(1.1+Math.min(1.2,ratio*.35))*sv+g.flesh*1.2]);else if(ratio>.4&&g.sw+pull>1.5)want.push([g,'assedia',(.8+ratio*.5)*sv+(g.order==='assedia'?.3:0)])}
  if(legal(G,c,g.id,'infiltra')&&g.inf<.88&&!(war&&g.garrison<1)){want.push([g,'infiltra',((war?.55:1.7)*Math.min(1.3,k.inf)+(g.inf>.05?.35:0)+(g.inf>.3?.2:0))*(war?1:sv)*(g.site==='ospedale'&&!war?.8:1)])}}
 if(BAN!=='divora'&&(o.eat||force<c.sent*.55))for(const g of c.R)if(mineR(g)&&g.garrison<.5&&g.pop>g.popMax*.3&&g.purge<=0)want.push([g,'divora',o.eat?1.5:.9]);
 if(BAN!=='dormi'&&o.sleep&&!war)for(const g of c.R)if(g.sw>1&&g.know>.12&&g.inf<.6)want.push([g,'dormi',1.6]);
 want.sort((a,b)=>b[2]-a[2]);const pick=new Map();for(const w of want){if(pick.size>=att)break;if(!pick.has(w[0].id))pick.set(w[0].id,w)}
 const chg=c.R.some(g=>g.order&&!pick.has(g.id))||[...pick.values()].some(w=>w[0].order!==w[1]);
 if(chg){clearOrders(G,c,t,g=>pick.has(g.id)&&pick.get(g.id)[1]===g.order);for(const w of pick.values())if(w[0].order!==w[1])A(G,c,w[0].id,w[1],t)}
 if(!o.noPow)smartPower(G,c,t,E,S,war);
 if(war&&!o.noSem&&due(c,'sem',24)){const g=c.R.filter(q=>q.sw>c.sent*.35).sort((a,b)=>b.sw-a.sw)[0];if(g&&g.garrison<g.sw*.2){const to=c.R.filter(q=>alive(q)&&q.sw<.5&&!g.near.includes(q.id)&&!mineR(q)&&E(q)<g.sw*k.atk*.2).sort((a,b)=>a.know-b.know)[0];if(to&&!g.near.some(j=>!mineR(c.R[j])&&alive(c.R[j])))A(G,c,g.id,'semina',t,to.id)}}
 wave2(G,c,t,o,k);
 // rinforzi e ritirata
 const ct=X.control(c);if(!o.noReinf&&c.step>50&&!G.sp.some(s=>s.camp===c.id)&&!c.pend&&(c.rf||0)<4&&due(c,'rf',18)){const need=c.sent*.8-force;if(need>4&&(ct>.12||infM>.2)){const fr=takeForce(G,Math.min(need+3,X.portata(G)*.55),G.strain,o.build);if(X.massOf(fr)>=4&&ok(G,{type:'rinforza',camp:c.id,force:fr,rotta:'corrente'},t))c.rf=(c.rf||0)+1}}
 if(!o.noRet&&c.step>80&&force<c.sent*.16&&ct<.35&&infM<.35)ok(G,{type:'ritira',camp:c.id},t)}
function wave2(G,c,t,o,k){if(o.noNew||c.pend)return;
 if(due(c,'luo',9))for(const L of X.placesOf(G,Core.planet(G,c.pid)))if(!L.enemy&&L.kind!=='cratere'&&!c.pend)ok(G,{type:'esplora',place:L.id},t);
 if(c.en.cure.v>1.8&&G.res.gen>22)ok(G,{type:'deriva',camp:c.id},t);
 const Z=c.boss;if(Z&&Z.seen&&Z.st!=='vinto'&&c.phase>0){const g=c.R[Z.r];if(g.order!=='caccia'&&g.garrison<1.5&&g.sw*k.atk>9*X.F(c.L)*Math.max(.4,Z.hp))A(G,c,g.id,'caccia',t)}
 if(G.madre&&!G.madre.dep&&!c.prologo&&c.alert>55&&c.phase<2){const g=c.R.filter(g=>!mineR(g)&&alive(g)&&g.garrison>4*X.F(c.L)).sort((a,b)=>b.garrison-a.garrison)[0];if(g)ok(G,{type:'scatena',camp:c.id,region:g.id},t)}}
function smartPower(G,c,t,E,S,war){const P=(id,region)=>ok(G,{type:'potere',camp:c.id,power:id,region},t);const as=c.R.filter(g=>g.order==='assalta'&&g.garrison>1).sort((a,b)=>b.garrison-a.garrison)[0],big=c.R.filter(g=>!mineR(g)&&alive(g)&&g.garrison>1).sort((a,b)=>b.garrison-a.garrison)[0],hot=c.R.filter(g=>g.purge>0&&g.sw>1).sort((a,b)=>b.sw-a.sw)[0];
 if(G.con<14&&!due(c,'pw',7))return;
 for(const p of c.pow){if(p.cd>0)continue;switch(p.id){case'risveglio':{const g=c.R.filter(g=>!mineR(g)&&g.inf>.4&&g.garrison>2).sort((a,b)=>b.garrison*b.inf-a.garrison*a.inf)[0];if(g&&war)P('risveglio',g.id);break}
  case'generale':{const g=c.R.filter(g=>!mineR(g)&&g.inf>.22&&g.garrison>4).sort((a,b)=>b.garrison-a.garrison)[0];if(g)P('generale',g.id);break}
  case'nebbia':{const g=hot||as||c.R.filter(g=>g.order==='infiltra'&&g.know>.15)[0];if(g)P('nebbia',g.id);break}case'grido':if(as)P('grido',as.id);break;case'fame':if(as&&as.sw>2)P('fame',as.id);break;case'sanguisuga':if(as&&as.sw>1)P('sanguisuga',as.id);break;case'pioggia':if(as)P('pioggia',as.id);break;case'carestia':if(as)P('carestia',as.id);break;
  case'bozzolo':if(hot)P('bozzolo',hot.id);break;case'parto':if(c.bio>60*X.F(c.L)*.8||c.bio>c.sent*2)P('parto');break;case'muda':if(c.en.study>.55)P('muda');break;case'incubo':if(c.alert>35)P('incubo');break;case'eclissi':if(c.alert>25)P('eclissi');break;case'scisma':if(war)P('scisma');break;case'cenere':if(big&&G.res.rad>=12&&big.garrison>5)P('cenere',big.id);break;
  case'marcia':{const g=c.R.filter(g=>g.dead>4&&g.sw>.6).sort((a,b)=>b.dead-a.dead)[0];if(g)P('marcia',g.id);break}case'vene':if(as)P('vene',as.id);break;case'falso':{const g=c.R.filter(g=>!mineR(g)&&g.sw<.3&&g.inf<.1).sort((a,b)=>a.garrison-b.garrison)[0];if(g&&c.alert>12)P('falso',g.id);break}case'cordone':if(as)P('cordone',as.id);break;case'tregua':if(c.alert>40)P('tregua');break;case'occhi':if(c.alert>40)P('occhi');break}}}
// svolte: prova ogni opzione su una copia? No: euristica umana, con la preferenza segnata qui
const EVP={primo_ricordo:[1,0,2],medico:[0,1,2],treno:[0,1,2],generale:[1,0,2],cisterna:[0,2,1],rifugio:[1,0,2],campione:[0,1,2],processione:[2,1,0],disertori:[0,2,1],pioggia:[1,0,2],sabbia:[1,2,0],gelo:[0,1,2],eruzione:[1,0,2],buio:[1,0,2],ponte:[2,1,0],scienziata:[0,1,2],richiamo:[1,0,2],malattia:[1,2,0],maschere:[1,0,2],mercato:[0,2,1],faida:[0,1,2],trono:[0,1,2],voto:[2,1,0],flotta:[1,2,0],quartiere:[0,1,2],antenna:[0,2,1],forche:[1,0,2],predatore:[2,1,0],galleria:[0,1,2],prototipo:[1,0,2],immune:[1,0,2],bastione:[1,0,2],bicchieri:[0,2,1],resa:[0,2,1],soccorso:[0,1,2],digiuno:[0,1,2],nebbia:[0,1],colonna:[1,0,2],partigiani:[0,2,1],eco:[0,2,1],lontano:[0,1,2],miniera:[1,2,0],veglia:[0,1],bambole:[1,0,2],convoglio:[1,0,2],sciame_figli:[1,0,2],carovana:[0,1],orologio:[1,0,2]};
function smartEvent(G,c,t,o){const pr=o.evRand?[0,1,2]:EVP[c.pend.k]||[0,1,2];for(const i of pr)if(ok(G,{type:'svolta',camp:c.id,opt:i},t))return true;return ok(G,{type:'svolta',camp:c.id,opt:2},t)||ok(G,{type:'svolta',camp:c.id,opt:1},t)||ok(G,{type:'svolta',camp:c.id,opt:0},t)}
function takeForce(G,m,strain,build){const w=build||{0:{assalto:.52,corazza:.2,infiltra:.12,supporto:.16},1:{assalto:.28,corazza:.22,infiltra:.32,supporto:.18},2:{assalto:.38,corazza:.2,infiltra:.18,supporto:.24}}[strain],f={};let left=m;for(const c in w){const n=Math.min(G.army[c]||0,Math.floor(m*w[c]/D.castes[c].mass));if(n>0){f[c]=n;left-=n*D.castes[c].mass}}for(const c of['regina','colosso','assalto','corazza','supporto','infiltra'])while((G.army[c]||0)>(f[c]||0)&&left>=D.castes[c].mass&&!(D.castes[c].uniq&&f[c])){f[c]=(f[c]||0)+1;left-=D.castes[c].mass}return f}
module.exports={camp,smartCamp,takeForce,rng,EVP,arena:o=>arena(o),randomBody:(a,b)=>randomBody(a,b),prologue:(...a)=>prologue(...a)};

// ---------------------------------------------------------------- arena: una campagna isolata
function arena(o){ // o: L, seed, strain, body(rand) -> imposta genoma, policy, force, tactic
 const t0=1e12,G=X.skipPro(Core.newGame({seed:o.seed,strain:o.strain,now:t0})),r=rng(o.seed*31+7);G.res={bio:1e5,acq:1e5,min:1e5,gen:1e4,rad:200};
 // trova un pianeta del livello voluto
 let P=null;const L=o.L,cand=[];for(let g=0;g<12&&cand.length<14;g++)for(let s=0;s<8;s++)for(const id of Core.sector(G,g,s).planets){const q=Core.planet(G,id);if(!q.wild&&Math.abs(q.L-L)<.45&&!!q.apex===!!o.apex)cand.push(q)}
 P=cand[Math.floor(r()*cand.length)];
 if(o.pid)P=Core.planet(G,o.pid);if(!P)return null;G.nest=P.id.replace(/\d$/,d=>d==='0'?'1':'0');G.pl={[G.nest]:{own:1,host:null,kn:3,integ:1}};G.gMax=P.g;G.con=300;G.conB=Math.min(60,L*18);
 const por=30*(1+.42*L);G.porB=por-X.portata(G)+0;const Lf=Math.min(1,L/4);
 if(o.setup)o.setup(G,r,L);G.rv++;for(const c of Core.CASTES)G.army[c]=D.castes[c].uniq?0:4000;
 const force=o.force?o.force(G,por,r):takeForce(G,por,o.strain);
 let tac=o.tactic;if(!tac)tac=o.policy==='random'?Object.keys(D.tactics)[Math.floor(r()*7)]:Core.suggest(G,P.id).tactic;
 const sg=Core.suggest(G,P.id);const pw=o.powers||(o.policy==='random'?G.pw.slice(0,3):sg.powers);const lr=X.powerRatio(G,P,force,tac,2);
 X.newCampaign(G,{to:P.id,rid:P.rid,force,foci:sg.foci,tactic:tac,powers:pw.slice(0,3),loss:.08,rotta:'corrente'},[]);for(const k in G.army)G.army[k]=k==='colosso'?0:Math.round(por*.4);const c=G.camps[0];c.pace=60e3;if(o.auto){c.auto=o.auto;for(const p of c.pow)p.auto=1}c.next=t0+c.pace;let t=t0,n=0,pends=0;
 while(!c.over&&n<2600){if(c.pend)pends++;camp[o.policy](G,c,t,r,o.opt);if(c.over)break;t+=c.pace*(c.pend?0:(o.every||2))+(c.pend?1:0);Core.advance(G,t);n++;if(G.over)break}
 return{res:c.over||'stallo',steps:c.step,pends,P,R:Core.race(G,P.rid),G,c,lr,alert:c.flags.maxA,integ:c.R.reduce((a,g)=>a+g.pop,0)/c.R.reduce((a,g)=>a+g.popMax,0)}}
// corpo a caso ragionevole: riempie slot in base al livello
function randomBody(slotsPer,maxRar){return(G,r,L)=>{const ids=Object.keys(D.muts);for(const m of ids)G.gx.found[m]={ad:L>1.5&&r()<.5?1+Math.floor(r()*2):0,xp:{},n:0};for(const c of['assalto','corazza','infiltra','supporto','colosso']){const C=G.gx.castes[c];for(const p of Core.PARTS){C.b[p]='';C.slots[p]=0}const ps=Core.PARTS.slice().sort(()=>r()-.5);for(let i=0;i<slotsPer(L);i++){const p=ps[i%5],l=ids.filter(m=>D.muts[m].part===p&&D.muts[m].rar<=maxRar(L));C.slots[p]=Math.max(...[1,maxRar(L)]);C.b[p]=l[Math.floor(r()*l.length)]}}}}

// ---------------------------------------------------------------- partita intera
const MIN=60e3;
const PERKP=['catena','sangue_immemore','presagio','memoria_ossea','carne_prestata','soccorso','parto','voce_multipla','radici_profonde','cangiante','fame_lucida','lingua_madre','osmosi','eresia','volto_caro','doppio_cuore','debito','lutto','patto','riflesso','ultimo_ospite','pozzi_neri','nidi_sospesi','bocca_muta','esodo','dimenticati','notte_lunga','occhio_di_tutti','fossa_comune','sonno_condiviso','allattamento','marea_fredda'];
const POWP=['incubo','generale','muda','scisma','bozzolo','nebbia','sanguisuga','fame','grido','eclissi','parto','risveglio','marcia','pioggia','vene','tregua','carestia','falso','cordone','cenere','occhi','trapianto'];
const ORGP=['nervo','utero','polmone','stomaco','ghiandola','cuore','utero','nervo'];
function targets(G){const seen=new Set(),out=[];for(const id in G.pl)if(G.pl[id].own){const p=Core.planet(G,id);for(let g=Math.max(0,p.g-1);g<=p.g+1;g++)for(let s=0;s<8;s++){const S=Core.sector(G,g,s);if(Math.hypot(S.x-p.x,S.y-p.y)>42)continue;for(const q of S.planets)if(!seen.has(q)){seen.add(q);if(!(G.pl[q]&&G.pl[q].own)&&!G.camps.some(c=>c.pid===q)&&!G.sp.some(x=>x.to===q))out.push(Core.planet(G,q))}}}return out}
function decide(G,t,pol,r){for(const p of G.pend.slice()){if(p.type==='nido'&&pol!=='random'&&t-p.t0<30*H&&X.massOf(G.army)*X.quality(G,G.army)<p.s*1.06)continue;const v=X.DEC[p.type].v(G,p);let o=0;
  if(pol==='random')o=Math.floor(r()*v.opts.length);
  else if(p.type==='ospiti'){const h=Core.view.head(G);const nc=Object.values(G.pl).filter(d=>d.host==='coex').length;o=G.pl[p.p].integ<=.35?0:h.res.con.load<h.res.con.max*.42?1:nc<4?2:0}
  else if(p.type==='bestia')o=X.massOf(G.army)>X.portata(G)*.6?1:2;
  else if(p.type==='bottino'){let b=0,bv=-1;p.m.forEach((m,i)=>{const q=D.muts[m].rar;if(q>bv){bv=q;b=i}});o=b}
  else if(p.type==='potere'){let b=99;p.o.forEach((k,i)=>{const q=POWP.indexOf(k);if(q<b){b=q;o=i}})}
  else if(p.type==='organo'){const k=ORGP[Object.keys(G.org).length%ORGP.length];o=Object.keys(D.organs).indexOf(k)}
  else if(p.type==='nido'){const m=X.massOf(G.army)*X.quality(G,G.army);o=m>p.s*1.03?0:G.res.bio>=(v.opts[2].k||{}).bio&&p.round<4?2:p.round<4&&Object.values(G.pl).filter(d=>d.own&&!d.dig).length>1?1:0}
  else if(p.type==='scisma')o=G.res.bio>=v.opts[1].k.bio?1:2;
  else if(p.type==='adatta'){let b=-9;[1,2].forEach((k,i)=>{const s=D.muts[p.m].var[k].st;let q=0;for(const z in s.ct||{})q+=s.ct[z]*1.2;for(const z in s.atk||{})q+=s.atk[z];for(const z of['hp','gro','inf','reg','hold','siege','ste'])q+=(s[z]||0)*.6;if(q>b){b=q;o=i}})}
  if(!ok(G,{type:'decidi',id:p.id,opt:o},t))for(let i=v.opts.length-1;i>=0;i--)if(ok(G,{type:'decidi',id:p.id,opt:i},t))break;if(G.over)return}}
function graftBest(G,t,tgt,arche){ // migliora un innesto per volta rispetto al bersaglio
 const f=takeForce(G,X.portata(G),G.strain),ref=Object.keys(f).length?f:{assalto:10,corazza:5,infiltra:5,supporto:5};const val=()=>{let b=0;for(const q of tgt)b+=Math.max(...['tagli','muro','nube','mente','marea'].map(z=>X.powerRatio(G,q,ref,z,2)));return b};let best=null,bv=val()*1.04;
 for(const c of['assalto','corazza','infiltra','supporto','colosso','regina']){if(!ref[c])continue;const C=G.gx.castes[c];for(const p of Core.PARTS){if(!C.slots[p])continue;const old=C.b[p];for(const m in G.gx.found){const M=D.muts[m];if(M.part!==p||M.rar>C.slots[p]||m===old||(arche&&!arche(M)))continue;C.b[p]=m;const x=val();C.b[p]=old;if(x>bv&&Core.can(G,{type:'innesta',caste:c,part:p,mut:m}).ok){bv=x;best={type:'innesta',caste:c,part:p,mut:m}}}}}
 return best?ok(G,best,t):false}
function manage(G,t,pol,r,mem){if(G.over){const ks=Object.keys(G.gx.found).sort((a,b)=>D.muts[b].rar-D.muts[a].rar).slice(0,G.over.keep);ok(G,{type:'rinascita',strain:G.strain,keep:ks},t);mem.def=(mem.def||0)+1;return}
 decide(G,t,pol,r);if(G.over)return;const strat={random:0,greedy:1,infil:1,abuser:2,smart:2,casual:2}[pol];
 if(pol==='random'){for(let i=0;i<3;i++){const ty=['genera','innesta','apri','campiona','sonda','colonizza','perk','placa','distilla','irradia','minaccia','presidia'][Math.floor(r()*12)],cs=Core.CASTES[Math.floor(r()*5)],pt=Core.PARTS[Math.floor(r()*5)],tg=targets(G),pl=tg.length?tg[Math.floor(r()*tg.length)].id:'0.0.1';ok(G,{type:ty,caste:cs,n:1+Math.floor(r()*8),part:pt,mut:Object.keys(G.gx.found)[Math.floor(r()*Object.keys(G.gx.found).length)],planet:pl,kind:r()<.5?'flora':'fauna',id:Object.keys(G.pk)[0],on:r()<.6,resp:'resisti'},t)}}
 // minacce
 if(strat)for(const th of G.th.slice()){const pd=X.planetDef(G,th.p);if(th.type==='rivolta'){ok(G,{type:'placa',planet:th.p},t);continue}if(strat===2){const need=th.s*1.18-pd.tot;if(need>0&&th.eta-t<3*H){const f=takeForce(G,Math.min(X.massOf(G.army)*.7,need/Math.max(.6,X.quality(G,{assalto:1,corazza:1}))),G.strain,{corazza:.5,assalto:.4,supporto:.1});if(X.massOf(f)>2&&X.massOf(f)*.8+pd.tot>th.s*.9)ok(G,{type:'presidia',planet:th.p,force:f},t);else if(G.pl[th.p].host==='vivo')ok(G,{type:'minaccia',id:th.id,resp:'divora'},t)}}}
 if(strat===2)for(const id in G.pl){const d=G.pl[id];if(d.own&&!d.dig&&d.host==='vivo'&&d.unrest>62&&G.con>16)ok(G,{type:'placa',planet:id},t);if(d.own&&d.guard&&X.massOf(d.guard)>0&&!G.th.some(q=>q.p===id))ok(G,{type:'richiama',planet:id},t)}
 // perk
 if(strat){const know=Object.keys(G.pk).sort((a,b)=>PERKP.indexOf(a)-PERKP.indexOf(b));if(strat===2)for(const h in D.hybrids){const q=D.hybrids[h];if(!G.hy[h]&&G.pk[q.a]&&G.pk[q.b]&&G.res.gen>60)ok(G,{type:'fondi',a:q.a,b:q.b},t)}const wish=Object.keys(G.hy).concat(know.filter(k=>!Object.keys(G.hy).some(h=>D.hybrids[h].a===k||D.hybrids[h].b===k)));const mx=Core.view.genome(G).perkMax;const w=wish.slice(0,mx);if(w.some(k=>!G.pkOn.includes(k))){for(const k of G.pkOn.slice())if(!w.includes(k)&&G.pkOn.length>=mx){ok(G,{type:'perk',id:k,on:false},t);break}for(const k of w)if(!G.pkOn.includes(k))ok(G,{type:'perk',id:k,on:true},t)}}
 const tg=targets(G).filter(q=>Core.can(G,{type:'campiona',planet:q.id,kind:'fauna'}).err!=='Troppo lontano.');
 if(strat){
  for(const q of tg)if(q.wild)ok(G,{type:'colonizza',planet:q.id},t);
  const foes=tg.filter(q=>!q.wild).sort((a,b)=>a.L-b.L);
  if(strat===2)for(const q of foes.slice(0,3))if(((G.pl[q.id]||{}).kn||0)<2&&G.res.bio>120)ok(G,{type:'sonda',planet:q.id},t);
  if(strat===2&&pol!=='abuser'&&G.res.bio>200)for(const q of tg.concat(Object.keys(G.pl).filter(i=>G.pl[i].own).map(i=>Core.planet(G,i)))){const d=G.pl[q.id]||{};const s=q.species.find(x=>!G.gx.found[x.mut]&&!(d.got||[]).includes(x.id)&&!(d.ext||[]).includes(x.id));if(s&&ok(G,{type:'campiona',planet:q.id,kind:s.kind},t))break}
  // corpo
  const cara=M=>pol==='abuser'?M.tags.includes('carne'):true;
  if(strat===2&&foes.length)for(let i=0;i<2;i++)if(!graftBest(G,t,foes.slice(0,2),pol==='abuser'?cara:null))break;
  if(G.res.bio>260*X.F(G.st.maxL)){const l=[];for(const c of['assalto','corazza','infiltra','supporto'])for(const p of Core.PARTS){const z=G.gx.castes[c].slots[p];if(z<3)l.push([z*3+({assalto:0,corazza:.4,infiltra:.6,supporto:.5}[c]),{type:z?'allarga':'apri',caste:c,part:p}])}l.sort((a,b)=>a[0]-b[0]);for(const x of l)if(ok(G,x[1],t))break}
  if(strat===2&&G.res.gen>90)ok(G,{type:'distilla'},t);if(strat===2&&pol!=='abuser'&&G.res.rad>30)ok(G,{type:'irradia'},t);
  // seconda ondata: tessuti, Madre, bestie
  if(strat===2&&G.res.bio>700){const pl=Object.keys(G.pl).filter(i=>G.pl[i].own),W=['fossa','cripta','coro_s','digestore','occhio_s','guglia','placenta','ossario','vene','nervo_s','specchio_s'];for(const k of W)if(!pl.some(i=>(G.pl[i].st||[]).some(x=>x.k===k))){if(pl.some(i=>ok(G,{type:'costruisci',planet:i,kind:k},t)))break}}
  if(strat===2&&G.madre&&G.res.bio>900)for(const q of['bio','acq','min','gen','rad'])ok(G,{type:'nutri',res:q,n:Math.max(1,Math.round(G.res[q]*(q==='gen'?.25:.3)))},t);
  // terza ondata: ospiti, tunnel, drago
  if(strat===2){const mineP=Object.keys(G.pl).filter(i=>G.pl[i].own&&!G.pl[i].dig);for(const i of mineP){const d=G.pl[i];if(d.host==='vivo'&&!d.oj)ok(G,{type:'ospiti_lavori',planet:i,l:.3,c:.15},t)}
   if(G.res.bio>400)for(const i of mineP)if(i!==G.nest&&!(G.tun||[]).some(x=>x.a===i)&&ok(G,{type:'tunnel',from:i,to:G.nest},t))break;for(const x of G.tun||[])if(G.res.bio>900)ok(G,{type:'tunnel_allarga',id:x.id},t);
   if(G.res.bio>2200&&!(G.drg||[]).length)ok(G,{type:'drago_uovo',planet:G.nest},t);for(const x of G.drg||[]){if(x.st==='uovo'&&G.res.bio>1500)ok(G,{type:'drago_nutri',id:x.id,n:300},t);if(x.st==='pronto'){const c=G.camps.find(c=>!c.pend&&c.alert>40);if(c)ok(G,{type:'drago_vola',id:x.id,to:c.pid,carico:'spore'},t)||ok(G,{type:'drago_vola',id:x.id,to:c.pid,carico:'carne'},t)}}}
  // truppe
  const por=X.portata(G);let have=X.massOf(G.army);for(const q of G.q)have+=q.n*D.castes[q.c].mass;const w={0:{assalto:.52,corazza:.2,infiltra:.12,supporto:.16},1:{assalto:.28,corazza:.22,infiltra:.32,supporto:.18},2:{assalto:.38,corazza:.2,infiltra:.18,supporto:.24}}[G.strain];const want=por*(1.25+.35*Math.min(3,G.camps.length)),room=Math.min(want-have,por*.6);if(room>3&&G.q.length<4)for(const c in w){const n=Math.max(1,Math.round(room*w[c]/D.castes[c].mass));if(!ok(G,{type:'genera',caste:c,n},t))ok(G,{type:'genera',caste:c,n:Math.max(1,n>>1)},t)}
  if(strat===2&&G.unl.regina&&!G.army.regina&&!G.camps.some(c=>c.force.regina)&&G.res.gen>120)ok(G,{type:'genera',caste:'regina',n:1},t);
  // lancio
  for(const q of foes.slice(0,8)){if(G.camps.length+G.sp.filter(s=>s.kind==='campagna').length>=Core.view.head(G).camps.max)break;const kn=(G.pl[q.id]||{}).kn||(q.id==='0.0.1'?2:0);if(strat===2&&kn<2&&!G.pl[q.id]?.riv)continue;const s=Core.suggest(G,q.id);if(!s)continue;const m=X.massOf(s.force);if(m<por*.85)continue;const lv=X.powerRatio(G,q,s.force,s.tactic,2);if(strat===2&&lv<(mem.th||.42)&&!(t-(mem.last||0)>14*H))continue;if(pol==='infil')s.tactic='silenzio';if(pol==='greedy')s.tactic='marea';if(pol==='abuser')s.tactic='muro';const bs=G.beasts.filter(b=>b.state==='infetto'||b.state==='ferito'&&b.ready<=t).slice(0,1).map(b=>b.id);if(strat===2&&bs.length)s.beasts=bs;if(strat===2)s.reg=Core.view.regiments(G).filter(x=>x.ok&&x.mass>4).slice(0,2).map(x=>x.planet);s.powers=G.pw.slice().filter(p=>p!=='cenere'||G.res.rad>20).sort((a,b)=>POWP.indexOf(a)-POWP.indexOf(b)).slice(0,3);if(ok(G,Object.assign({type:'lancia'},s),t)){mem.last=t;mem.lr=mem.lr||{};mem.lr[q.id]=lv}}}
 else if(r()<.3){const f=tg.filter(q=>!q.wild);if(f.length){const q=f[Math.floor(r()*f.length)],fc={};for(const c in G.army)if(G.army[c])fc[c]=Math.floor(r()*G.army[c]);ok(G,{type:'lancia',planet:q.id,force:fc,foci:[Math.floor(r()*q.n)],tactic:Object.keys(D.tactics)[Math.floor(r()*7)],powers:G.pw.slice(0,3),rotta:'corrente'},t)}}}
function campTick(G,t,pol,r,every){for(const c of G.camps.slice()){if(c.over)continue;const p={random:'random',greedy:'greedy',infil:'infil',abuser:'smart',smart:'smart',casual:'smart'}[pol];if(p==='smart'&&every>12&&c.auto!=='guida'){ok(G,{type:'istinto_campo',camp:c.id,auto:'guida'},t);for(const q of c.pow)ok(G,{type:'riflesso',camp:c.id,power:q.id,on:true},t)}camp[p](G,c,t,r,pol==='abuser'?{noTac:1}:{});if(G.over)return}}
function full(o){const t0=o.t0||1767225600000,G=X.skipPro(Core.newGame({seed:o.seed,strain:o.strain,now:t0})),r=rng(o.seed*17+3),mem={},end=t0+o.days*24*H,ms={};let t=t0,n=0,lastM=0;const L=[];let hist=0;
 while(t<end){const el=t-t0,hr=(el/H)%24,act=o.policy==='casual'?false:el<2.2*H||(hr<1)||(hr>5&&hr<6)||(hr>11&&hr<12.5);const night=el>2.2*H&&hr>15;let pace=1e9;for(const c of G.camps)pace=Math.min(pace,c.pace);const step=act?Math.min(5*MIN,Math.max(5e3,pace===1e9?8e3:pace*2.1)):night?9*H*(1-(hr-15)/9)+1e3:(o.policy==='casual'&&el<1*H?20e3:2*H);
  t=Math.min(end,t+step);n++;const w0=G.st.vinte;Core.advance(G,t);campTick(G,t,o.policy,r,step/(pace===1e9?1e12:pace));if(t-lastM>(act?25e3:0)||G.over){lastM=t;manage(G,t,o.policy,r,mem);campTick(G,t,o.policy,r,step/(pace===1e9?1e12:pace))}
  if(G.st.vinte!==w0&&!ms['v'+G.st.vinte])ms['v'+G.st.vinte]=+((t-t0)/H).toFixed(2);if(!ms.org&&G.st.organi)ms.org=+((t-t0)/H).toFixed(1);if(!ms.apex&&G.st.apicali)ms.apex=+((t-t0)/H).toFixed(1);
  for(const h of G.hist)if(!h._s&&!(h.t<=hist)){L.push({L:h.L,res:h.res,lr:mem.lr&&mem.lr[h.pid],h:(h.t-t0)/H,ms:h.ms,rid:h.rid,run:G.run,steps:h.steps})}if(G.hist.length)hist=Math.max(hist,G.hist[G.hist.length-1].t);
  if(o.check)o.check(G,t)}
 return{G,L,ms,n,mem}}
module.exports.full=full;module.exports.manage=manage;
module.exports.arena=arena;module.exports.randomBody=randomBody;


const SB=+process.env.SEEDB||5000;
function contrib(mode,n,L){const base=(G,r)=>{randomBody(()=>2,()=>3)(G,r,L);const b=G.gx.castes.assalto;for(const c of['corazza','infiltra','supporto'])for(const p of Core.PARTS){G.gx.castes[c].b[p]=b.b[p];G.gx.castes[c].slots[p]=b.slots[p]}G.con=60;G.st.maxL=L};
 const run=(i,o,f)=>{const q=arena(Object.assign({L:L+(i%3-1)*.6,seed:SB+i*11,strain:i%3,policy:'smart',setup:(G,r)=>{base(G,r);if(f)f(G,r)}},o));return q&&q.res==='vinta'?1:0};const out=[];
 if(mode==='muts'){const T={};let w=0;for(let i=0;i<n;i++){let b;const v=run(i,{},G=>{b=Object.values(G.gx.castes.assalto.b).filter(Boolean)});w+=v;for(const m of b){(T[m]=T[m]||[0,0])[0]+=v;T[m][1]++}}console.log('media',(100*w/n).toFixed(0)+'%',n);for(const m in T)out.push([m,100*(T[m][0]/T[m][1]-w/n),T[m][1]])}
 else{const m=Math.max(12,Math.round(n/10)),av=o=>{let w=0;for(let i=0;i<m;i++)w+=run(i,o[0],o[1]);return 100*w/m};const b0=av(mode==='powers'?[{powers:[]}]:mode==='tactics'?[{}]:[{}]);console.log('base',b0.toFixed(0)+'%',m);
  if(mode==='perks')for(const k in D.perks)out.push([k,av([{},G=>{G.pk[k]={lv:2};G.pkOn=[k]}])-b0,m]);if(mode==='powers')for(const k in D.powers)out.push([k,av([{powers:[k]}])-b0,m]);if(mode==='tactics')for(const k in D.tactics)out.push([k,av([{tactic:k,opt:{noTac:1}}])-b0,m]);
  if(mode==='orders')for(const k of Object.keys(D.orders))out.push(['senza '+k,av([{opt:{ban:k}}])-b0,m]);out.push(['molto divora',av([{opt:{eat:1}}])-b0,m]);out.push(['molto dormi',av([{opt:{sleep:1}}])-b0,m])}
 console.log(out.sort((a,b)=>b[1]-a[1]).map(o=>`${o[0]} ${o[1]>=0?'+':''}${o[1].toFixed(0)}(${o[2]})`).join('  '))}
// prologo di un giocatore nuovo: cade in periferia, segue ciò che si sblocca
function prologue(G,t0,r,pol,log){let t=t0,falls=0,first=null;const geo=Core.view.head(G).prologo.regions;while(falls<5){falls++;const f=geo.filter(g=>!g.cap);ok(G,{type:'cadi',region:f[Math.floor(r()*f.length)].id},t);const c=G.camps[0];let k=0;while(c&&!c.over&&k++<2500){t+=5000;Core.advance(G,t);if(!c.over)(pol||camp.novice)(G,c,t,r);if(log)log(c)}if(first===null)first=c.over==='vinta';if(c.over==='vinta'||k>=2500)break}return{win:first?1:0,falls,t}}
module.exports.prologue=prologue;
if(require.main===module){for(const a of process.argv.filter(a=>/^K\./.test(a)))X.K[a.slice(2).split('=')[0]]=+a.split('=')[1];const[,,mode='full',a1,a2,a3]=process.argv;
 if(mode==='full'){const days=+a1||3,seeds=+a2||3,pols=(a3||'random,greedy,infil,abuser,smart,casual').split(',');for(const pol of pols){const B={};let own=0,def=0,org=0,apx=0,muts=0;const T0=Date.now(),mm=[],z={b:0,m:0,p:0,pt:0};let maxB=0;for(let i=0;i<seeds;i++){const q=full({seed:11+i*37,strain:i%3,policy:pol,days});for(const l of q.L){const k=l.L<1?'0':l.L<2?'1':l.L<3?'2':l.L<4?'3':l.L<5?'4':'5+';(B[k]=B[k]||[0,0,0])[1]++;if(l.res==='vinta')B[k][0]++;B[k][2]+=l.ms/H}own+=Object.values(q.G.pl).filter(p=>p.own).length;def+=q.mem.def||0;org+=Object.keys(q.G.org).length;apx+=q.G.st.apicali;muts+=Object.keys(q.G.gx.found).length;mm.push(q.ms.v1+'/'+q.ms.v4+'/'+(q.ms.org||'-')+'/'+(q.ms.apex||'-'));maxB=Math.max(maxB,JSON.stringify(q.G).length);z.b+=q.G.st.bestie||0;z.m+=q.G.madre?q.G.madre.n:0;z.p+=q.G.pw.length;z.pt+=q.G.st.patti||0}
   console.log(pol.padEnd(7),`${days}g x${seeds}`,'| pianeti',(own/seeds).toFixed(1),'organi',(org/seeds).toFixed(1),'apicali',(apx/seeds).toFixed(1),'mutazioni',(muts/seeds).toFixed(0),'poteri',(z.p/seeds).toFixed(0),'bestie',(z.b/seeds).toFixed(1),'Madre',(z.m/seeds).toFixed(1),'patti',(z.pt/seeds).toFixed(1),'sconfitte totali',def,'|',Object.keys(B).sort().map(k=>`L${k} ${B[k][0]}/${B[k][1]} (${(B[k][2]/B[k][1]).toFixed(1)}h)`).join('  '),'| ore v1/v4/organo/apicale',mm.join(' '),'| KB',(maxB/1024).toFixed(0),'s',((Date.now()-T0)/1000).toFixed(0))}}
 else if(['muts','perks','powers','tactics','orders'].includes(mode))contrib(mode,+a1||300,+a2||2);
 else if(mode==='novice'){for(const s of[0,1,2]){let w=0,n=+a1||40,ms=0,tries=0;for(let i=0;i<n;i++){let t=1e12;const G=Core.newGame({seed:SB+i*31,strain:s,now:t}),r=rng(i*9+1);const q=prologue(G,t,r);w+=q.win;tries+=q.falls;ms+=q.t-t}console.log(D.strains[s].n,Math.round(100*w/n)+'% prologo vinto alla prima caduta, durata',Math.round(ms/n/6e4),'min, cadute',(tries/n).toFixed(2))}}
 else if(mode==='arena'){const L=+a1||1,n=+a2||20;for(const pol of['random','greedy','infil','smart']){let w=0,m=0;for(let i=0;i<n;i++){const q=arena({L,seed:100+i*7,strain:i%3,policy:pol,setup:randomBody(L=>Math.min(5,1+Math.round(L*.9)),L=>L<1?1:2)});if(q){m++;w+=q.res==='vinta'}}console.log(pol,'L'+L,Math.round(100*w/m)+'%')}}}
