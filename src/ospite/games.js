// games.js — sei rompicapo d'infezione. Unico globale: Games = {list, start(container,opt), stop()}
// Logica pura (senza DOM) in L: generatori con soluzione dimostrata, usati anche da games.test.js.
const Games=(()=>{'use strict';
const {sin,cos,abs,min,max,floor,ceil,round,hypot,atan2,sqrt,PI}=Math,TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,b)=>{let h=Math.imul((a|0)^0x9E3779B9,668265263)+Math.imul(b|0,374761393)|0;h=Math.imul(h^h>>>13,1274126177);return(h^h>>>16)|0};
const seedOf=s=>typeof s==='number'?s|0:[...String(s)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)|0,0x811c9dc5|0);
const shuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const lv=(l,a)=>a[clamp(round(l)||1,1,10)-1];
const L={};

// ─── GENOMA: codice nascosto; alcuni geni, ignoti, avanzano di una base dopo ogni sonda ───
L.genoma={
 gen(seed,l){const R=rng(mix(seedOf(seed),101)),N=lv(l,[4,4,4,4,4,5,5,5,5,5]),K=lv(l,[5,5,6,6,6,5,6,6,6,7]),U=lv(l,[1,1,1,1,2,1,1,2,2,2]);
  const code=Array.from({length:N},()=>floor(R()*K)),un=shuffle([...Array(N).keys()],R).slice(0,U).sort();
  return{N,K,U,code,un,tries:lv(l,[10,9,9,9,9,9,9,9,9,8])}},
 at:(b,t)=>b.code.map((c,i)=>b.un.includes(i)?(c+t)%b.K:c),
 fb(code,g,K){let e=0,n=0;for(let i=0;i<g.length;i++){const d=(g[i]-code[i]+K)%K;if(!d)e++;else if(d===1||d===K-1)n++}return[e,n]},
 // risolutore: insieme dei segreti coerenti + sonda a massima entropia campionata
 solve(b){const {N,K,U}=b,R=rng(7),sets=[];const rec=(a,i)=>{if(a.length===U){sets.push(a);return}for(;i<N;i++)rec([...a,i],i+1)};rec([],0);
  let C=[];const T=K**N;for(let s=0;s<sets.length;s++)for(let c=0;c<T;c++)C.push(c+T*s);
  const dec=(v,t)=>{let c=v%T;const s=sets[floor(v/T)],o=[];for(let i=0;i<N;i++){o.push(c%K);c=floor(c/K)}for(const i of s)o[i]=(o[i]+t)%K;return o};
  for(let t=0;t<40;t++){const S=[];for(let i=0;i<min(250,C.length);i++)S.push(dec(C[C.length<=250?i:floor(R()*C.length)],t));
   let best=null,bs=1e9;for(let i=0;i<min(40,S.length);i++){const h={};let q=0;for(const x of S){const f=L.genoma.fb(x,S[i],K),k=f[0]*9+f[1];q+=2*(h[k]=(h[k]||0)+1)-1}if(q<bs){bs=q;best=S[i]}}
   const f=L.genoma.fb(L.genoma.at(b,t),best,K);if(f[0]===N)return t+1;C=C.filter(v=>{const x=L.genoma.fb(dec(v,t),best,K);return x[0]===f[0]&&x[1]===f[1]})}
  return 99}
};

// ─── VENE: una sola vena, sangue contato, anticorpi che induriscono il tessuto quando li sfiori ───
// celle: 0 libera, 1 osso, 2 organo, 3 anticorpo
L.vene={
 gen(seed,l){const W=lv(l,[6,6,7,7,7,8,8,8,9,9]),H=lv(l,[7,8,8,9,9,9,10,10,10,11]),no=lv(l,[3,4,4,5,6,6,7,7,8,9]),na=lv(l,[2,3,4,5,6,7,8,9,10,11]),sl=lv(l,[4,3,3,2,2,2,1,1,0,0]);
  let best=null;
  for(let a=0,ok=0;a<900&&ok<4;a++){if(a>300&&best)break;const R=rng(mix(seedOf(seed),202+a*17)),g=new Uint8Array(W*H),val=new Uint8Array(W*H),free=()=>{let i;do i=floor(R()*W*H);while(g[i]||i===st);return i};
   const st=floor(R()*W)+W*(H-1);
   for(let i=0,n=round(W*H*.08);i<n;i++)g[free()]=1;
   const orgs=[];for(let i=0,k=0;i<no&&k<200;k++){const c=free();if(this.dist(W,c,st)<3||orgs.some(o=>this.dist(W,c,o)<2))continue;g[c]=2;orgs.push(c);i++}
   if(orgs.length<no)continue;
   for(let i=0,k=0;i<na-floor(a/150)&&k<200;k++){const c=free();if(this.dist(W,c,st)<2||this.nb(W,H,c).filter(j=>g[j]===2).length>1||this.nb8(W,H,c).some(j=>g[j]===3))continue;g[c]=3;i++}
   for(const o of orgs){const d=[...orgs.filter(x=>x!==o),st].map(x=>this.dist(W,x,o)).sort((x,y)=>x-y);val[o]=max(2,round((d[0]+d[1])/2+R()*3-1.2))}
   const b={W,H,g,val,st,orgs,blood:99},s=this.solve(b,28);if(!s)continue;
   const gr=this.solve(b,1),gap=(gr?min(gr.need-s.need,9):9);if(gap>sl||l<3||a>120)ok++;b.blood=s.need+sl;b.sol=s.path;b.gap=gap;b.need=s.need;
   const q=gap+s.path.length*.12-(l>2&&gap<=sl?50:0);if(!best||q>best.q){best=b;b.q=q}}
  return best},
 dist:(W,a,b)=>abs(a%W-b%W)+abs(floor(a/W)-floor(b/W)),
 nb(W,H,c){const x=c%W,y=floor(c/W),o=[];if(y)o.push(c-W);if(x<W-1)o.push(c+1);if(y<H-1)o.push(c+W);if(x)o.push(c-1);return o},
 nb8(W,H,c){const x=c%W,y=floor(c/W),o=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if((i||j)&&x+i>=0&&x+i<W&&y+j>=0&&y+j<H)o.push(c+i+j*W);return o},
 init(b){return{g:Uint8Array.from(b.g),p:b.st,path:[b.st],fed:0,blood:b.blood}},
 can(b,s,c){return s.blood>0&&this.nb(b.W,b.H,s.p).includes(c)&&(s.g[c]===0||s.g[c]===2)&&c!==b.st},
 // g durante il gioco: 4 vena, 5 indurito, 6 anticorpo sveglio, 7 organo nutrito
 step(b,s,c){const g=s.g,org=g[c]===2;g[c]=org?7:4;s.p=c;s.path.push(c);s.blood--;const woke=[];if(org){s.fed++;s.blood+=b.val[c]}
  for(const a of this.nb(b.W,b.H,c))if(g[a]===3){g[a]=6;woke.push(a);for(const h of this.nb8(b.W,b.H,a))if(g[h]===0&&h!==b.st)g[h]=5}
  return{org,woke}},
 solve(b,beam){const no=b.orgs.length;let layer=[{g:Uint8Array.from(b.g),p:b.st,path:[b.st],bal:0,need:0,fed:0}];const N=b.W*b.H;
  for(let f=0;f<no;f++){const out=new Map();
   for(const s0 of layer){let q=[s0],seen=new Set([s0.p]),arr=0;
    for(let d=0;d<18&&q.length&&arr<9;d++){const nx=[];for(const s of q)for(const c of this.nb(b.W,b.H,s.p)){if(c===b.st||(s.g[c]!==0&&s.g[c]!==2))continue;
      const n={g:s.g.slice(),p:s.p,path:s.path.slice(),fed:s.fed,blood:0},r=this.step(b,n,c);n.bal=s.bal-1;n.need=max(s.need,-n.bal);
      let h=c;for(let i=0;i<N;i++)if(n.g[i]===6)h=Math.imul(h,31)+i|0;if(r.org){n.bal+=b.val[c];arr++;let k=c;for(let i=0;i<N;i++)if(n.g[i]>=4&&n.g[i]!==4)k=Math.imul(k^n.g[i],16777619)+i|0;const o=out.get(k);if(!o||o.need>n.need||o.need===n.need&&o.bal<n.bal)out.set(k,n)}
      else{if(seen.has(h))continue;seen.add(h);nx.push(n)}}q=nx}}
   // un organo murato rende lo stato inutile
   layer=[...out.values()].filter(s=>b.orgs.every(o=>s.g[o]===7||this.nb(b.W,b.H,o).some(c=>s.g[c]===0||s.g[c]===2||c===s.p))).sort((x,y)=>(x.need-x.bal*.25)-(y.need-y.bal*.25)).slice(0,beam);if(!layer.length)return null}
  return layer.reduce((a,s)=>s.need<a.need?s:a)},
 verify(b){const s=this.init(b);for(const c of b.sol.slice(1)){if(!this.can(b,s,c))return false;this.step(b,s,c)}return s.fed===b.orgs.length}
};

// ─── LEUCOCITI: fuga a turni; chi insegue segue regole visibili. M macrofago, S specchio, D dendritica ───
L.leucociti={
 D:[[0,-1],[1,0],[0,1],[-1,0],[0,0]],
 gen(seed,l){const W=lv(l,[6,6,7,7,7,7,8,8,8,8]),H=lv(l,[7,7,8,8,8,9,9,9,9,10]),kinds=lv(l,['M','MS','MS','MD','MSD','MSD','MMS','MSD','MMSD','MMSD']),nr=lv(l,[1,1,2,2,2,2,2,3,3,3]),lo=lv(l,[9,10,12,13,14,15,16,17,18,20]),hi=lo+10;
  let best=null;for(let a=0,good=0;a<60&&good<4;a++){const R=rng(mix(seedOf(seed),303+a*13)),w=new Uint8Array(W*H);
   for(let i=0,n=round(W*H*(.2+R()*.1));i<n;i++)w[floor(R()*W*H)]=1;
   const p=floor(R()*W)+W*(H-1),ex=floor(R()*W);w[p]=w[ex]=0;
   const seen=new Set([p]),q=[p];for(const c of q)for(let d=0;d<4;d++){const n=this.to({W,H,w},c,d);if(n!==c&&!seen.has(n)){seen.add(n);q.push(n)}}
   if(!seen.has(ex)||seen.size<W*H*.6)continue;for(let i=0;i<W*H;i++)if(!seen.has(i))w[i]=1;
   const pool=shuffle([...seen].filter(c=>c!==p&&c!==ex),R),dd=(x,y)=>abs(x%W-y%W)+abs(floor(x/W)-floor(y/W)),rec=[],im=[];
   for(const c of pool){if(rec.length<nr&&dd(c,p)>2&&rec.every(r=>dd(r,c)>2))rec.push(c);else if(im.length<kinds.length&&dd(c,p)>3&&im.every(r=>dd(r,c)>1))im.push(c)}
   if(rec.length<nr||im.length<kinds.length)continue;
   const b={W,H,w,p,ex,rec,im,kinds:[...kinds]},s=this.solve(b,3e4,null,hi+3);if(!s)continue;
   const pl=this.solve({...b,im:[],kinds:[]});b.sol=s;b.turns=ceil(s.length*lv(l,[2,1.9,1.8,1.7,1.6,1.5,1.45,1.4,1.35,1.3]));b.detour=s.length-pl.length;const ok=s.length>=lo&&s.length<=hi,nv=l>2&&this.naive(b);if(ok&&!nv)good++;b.q=(ok?100:0)-(nv?60:0)+b.detour*2-abs(s.length-lo-5)*.5;if(!best||b.q>best.q)best=b}
  return best},
 // giocatore ingenuo: va dritto all'obiettivo evitando solo la morte entro due turni; le tavole che gli riescono vengono scartate
 naive(b){let S=this.init(b);for(let t=0;t<b.turns;t++){const goal=b.rec.filter((_,i)=>!(S.mask>>i&1));if(!goal.length)goal.push(b.ex);const d=new Map(goal.map(x=>[x,0])),q=[...goal],cl=S.c.filter((_,i)=>S.dead[i]);for(const c of q)for(let m=0;m<4;m++){const k=this.to(b,c,m,cl);if(!d.has(k)){d.set(k,d.get(c)+1);q.push(k)}}
   let best=null,bq=1e9;for(let m=0;m<5;m++){const x=this.step(b,S,m);if(x.over===1||m<4&&x.p===S.p)continue;if(x.over===2)return true;const f=(x.mask!==S.mask?-20:0)+(d.get(x.p)??30)+([0,1,2,3,4].every(k=>this.step(b,x,k).over===1)?50:0);if(f<bq){bq=f;best=x}}if(!best)return false;S=best}return false},
 to(b,c,d,cl){const [dx,dy]=this.D[d],x=c%b.W+dx,y=floor(c/b.W)+dy;if(x<0||y<0||x>=b.W||y>=b.H)return c;const n=x+y*b.W;return b.w[n]||cl&&cl.includes(n)?c:n},
 init:b=>({p:b.p,c:b.im.slice(),dead:b.im.map(()=>0),mask:0,over:0}),
 // over: 0 vivo, 1 preso, 2 uscito
 step(b,s,m){const {W}=b,cl=[];for(let i=0;i<s.c.length;i++)if(s.dead[i])cl.push(s.c[i]);
  const p=this.to(b,s.p,m,cl),n={p,c:s.c.slice(),dead:s.dead.slice(),mask:s.mask,over:0,ev:[]};
  for(let i=0;i<s.c.length;i++)if(!s.dead[i]&&s.c[i]===p){n.over=1;return n}
  const r=b.rec.indexOf(p);if(r>=0&&!(n.mask>>r&1)){n.mask|=1<<r;n.ev.push('rec')}
  if(p===b.ex&&n.mask===(1<<b.rec.length)-1){n.over=2;return n}
  const px=p%W,py=floor(p/W);
  for(let i=0;i<s.c.length;i++){if(s.dead[i])continue;const c=s.c[i],x=c%W,y=floor(c/W),dx=px-x,dy=py-y,hd=dx>0?1:3,vd=dy>0?2:0,k=b.kinds[i];
   if(k==='M'){const a=abs(dx)>=abs(dy)?[hd,vd]:[vd,hd];let t=c;if(a[0]===hd?dx:dy)t=this.to(b,c,a[0],cl);if(t===c&&(a[1]===hd?dx:dy))t=this.to(b,c,a[1],cl);n.c[i]=t}
   else if(k==='S')n.c[i]=m===4?c:this.to(b,c,(m+2)%4,cl);
   else if(!dx||!dy){const d=dx?hd:vd;let t=c,see=false;while(t!==p){const u=this.to(b,t,d,cl);if(u===t)break;t=u;if(t===p)see=true}if(see){t=this.to(b,c,d,cl);if(t!==p)t=this.to(b,t,d,cl);n.c[i]=t}}}
  for(let i=0;i<n.c.length;i++)if(!n.dead[i]&&n.c[i]===p){n.over=1;return n}
  const kill=[];for(let i=0;i<n.c.length;i++)for(let j=0;j<i;j++)if(n.c[i]===n.c[j]&&!n.dead[i]&&!n.dead[j])kill.push(i,j);
  for(const i of kill)n.dead[i]=1;if(kill.length)n.ev.push('clot');return n},
 // ricerca in ampiezza su stati compatti: percorso ottimo o null (cap stati, deep mosse)
 solve(b,cap=2e5,from,deep=200){const {W,H,w}=b,N=W*H,I=b.kinds.length,K=I+3,s0=from||this.init(b),full=(1<<b.rec.length)-1,T=new Int16Array(N*5);
  for(let c=0;c<N;c++)for(let d=0;d<5;d++)T[c*5+d]=this.to(b,c,d);
  let cp=4096,S=new Int16Array(cp*K),par=new Int32Array(cp),mvs=new Int8Array(cp),n=1,seen=new Set();S[0]=s0.p;S[1]=s0.mask;S[2]=s0.dead.reduce((a,v,i)=>a|v<<i,0);for(let i=0;i<I;i++)S[3+i]=s0.c[i];par[0]=-1;
  const kind=b.kinds.map(k=>'MSD'.indexOf(k)),nc=new Int16Array(I),rb=new Int8Array(N).fill(-1);b.rec.forEach((c,i)=>rb[c]=i);
  let lo=0,hi=1;const cl=new Uint8Array(N);
  while(lo<hi&&deep-->0){for(let q=lo;q<hi;q++){const o=q*K,p0=S[o],m0=S[o+1],d0=S[o+2];if(d0)for(let i=0;i<I;i++)if(d0>>i&1)cl[S[o+3+i]]=1;
    const to=(c,d)=>{const t=T[c*5+d];return cl[t]?c:t};
    A:for(let m=0;m<5;m++){const p=to(p0,m);if(m<4&&p===p0)continue;for(let i=0;i<I;i++)if(!(d0>>i&1)&&S[o+3+i]===p)continue A;let ms=m0;if(rb[p]>=0)ms|=1<<rb[p];
     if(p===b.ex&&ms===full){const r=[m];for(let u=q;u>0;u=par[u])r.push(mvs[u]);return r.reverse()}
     const px=p%W,py=(p/W)|0;let dd=d0;for(let i=0;i<I;i++){const c=S[o+3+i];nc[i]=c;if(d0>>i&1)continue;const dx=px-c%W,dy=py-((c/W)|0),hd=dx>0?1:3,vd=dy>0?2:0;let t=c;
      if(kind[i]===0){const f=abs(dx)>=abs(dy);if(f?dx:dy)t=to(c,f?hd:vd);if(t===c&&(f?dy:dx))t=to(c,f?vd:hd)}
      else if(kind[i]===1)t=m===4?c:to(c,(m+2)%4);
      else if(!dx||!dy){const d=dx?hd:vd;let u=c,see=false;for(;;){const v=to(u,d);if(v===u)break;u=v;if(u===p){see=true;break}}if(see){t=to(c,d);if(t!==p)t=to(t,d)}}
      if(t===p)continue A;nc[i]=t}
     for(let i=1;i<I;i++)for(let j=0;j<i;j++)if(nc[i]===nc[j]&&!(d0>>i&1)&&!(d0>>j&1))dd|=1<<i|1<<j;
     let k=p*16+ms;for(let i=0;i<I;i++)k=k*256+nc[i]+(dd>>i&1?128:0);if(seen.has(k))continue;seen.add(k);
     if(n>=cap)return null;if(n>=cp){cp*=2;const a=new Int16Array(cp*K);a.set(S);S=a;const e=new Int32Array(cp);e.set(par);par=e;const g=new Int8Array(cp);g.set(mvs);mvs=g}
     const z=n*K;S[z]=p;S[z+1]=ms;S[z+2]=dd;for(let i=0;i<I;i++)S[z+3+i]=nc[i];par[n]=q;mvs[n]=m;n++}
    if(d0)for(let i=0;i<I;i++)if(d0>>i&1)cl[S[o+3+i]]=0}
   lo=hi;hi=n}return null},
 verify(b){let s=this.init(b);for(const m of b.sol){const p=s.p;s=this.step(b,s,m);if(m<4&&s.p===p)return false}return s.over===2&&b.sol.length<=b.turns}
};

// ─── FOCOLAIO: esagoni; una cellula cade con r vicine infette; portatrici valgono 2; i linfonodi cicatrizzano ───
// t: 0 vuoto, 1 comune, 2 portatrice, 3 linfonodo
L.focolaio={
 nbs(W,H,t){const o=[];for(let c=0;c<W*H;c++){const x=c%W,y=floor(c/W),s=y&1,a=[];for(const [i,j] of [[1,0],[-1,0],[s?0:-1,-1],[s?1:0,-1],[s?0:-1,1],[s?1:0,1]])if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H&&t[c+i+j*W])a.push(c+i+j*W);o.push(t[c]?a:[])}return o},
 gen(seed,l){const W=lv(l,[5,5,6,6,6,6,6,6,7,7]),H=lv(l,[5,6,6,6,6,7,7,7,7,8]),k=lv(l,[1,1,2,2,2,2,3,3,3,3]),pc=lv(l,[0,.08,.08,.1,.12,.12,.12,.12,.12,.12]),nl=lv(l,[0,1,1,2,3,3,3,4,4,5]),cap=lv(l,[2,1,2,1,1,1,2,2,1,1]);
  let best=null;for(let a=0;a<60;a++){const R=rng(mix(seedOf(seed),404+a*11)),n=W*H,t=new Uint8Array(n).fill(1);
   for(let i=0;i<n*.07;i++)t[floor(R()*n)]=0;for(let i=0;i<n;i++)if(t[i]&&R()<pc)t[i]=2;
   const nb=this.nbs(W,H,t),al=[];for(let i=0;i<n;i++)if(t[i]&&nb[i].length)al.push(i);else t[i]=0;
   const seeds=shuffle(al.slice(),R).slice(0,k),r=new Uint8Array(n),st=new Int8Array(n).fill(-1),w=new Uint8Array(n),need=new Uint8Array(n);let T=0,cnt=k;
   const fall=(c,T)=>{st[c]=T;for(const j of nb[c])w[j]+=t[c]===2?2:1};for(const c of seeds)fall(c,0);
   while(cnt<al.length){T++;let f=al.filter(c=>st[c]<0&&w[c]>need[c]);if(!f.length)break;let go=f.filter(c=>nb[c].every(j=>st[j]>=0)||R()<.52);if(!go.length)go=[f[floor(R()*f.length)]];
    for(const c of f)if(go.includes(c))r[c]=w[c];else need[c]=w[c];for(const c of go)fall(c,T);cnt+=go.length}
   if(cnt<al.length)continue;
   // le cellule-seme ricevono una resistenza credibile: a volte alta, a volte ingannevolmente bassa
   for(const c of seeds)r[c]=max(1,min(6,w[c]+(R()<.35?1:-floor(R()*3))));
   const can=shuffle(al.filter(c=>st[c]>0&&nb[c].every(j=>st[j]<=st[c])),R);for(const c of can.slice(0,nl))if(t[c]===1)t[c]=3;
   const b={W,H,t,r,nb,al,k,sol:seeds.slice().sort((x,y)=>x-y),waves:T,tries:lv(l,[2,2,3,3,3,3,3,3,3,3])};
   b.count=this.count(b,cap+1);const q=(b.count<=cap?100:0)-b.count+T*.5;if(!best||q>best.q){best=b;b.q=q}if(b.count<=cap&&T>=lv(l,[4,4,5,5,6,6,6,7,7,7]))break}
  return best},
 // onde: elenco per passo di {f:[cadute], s:[cicatrici]}
 run(b,seeds){const n=b.W*b.H,st=new Int8Array(n),w=new Uint8Array(n),waves=[];let f=seeds.slice(),c=0;
  while(f.length){for(const x of f)st[x]=1;c+=f.length;const s=[];for(const x of f)if(b.t[x]===3)for(const j of b.nb[x])if(!st[j]){st[j]=2;s.push(j)}
   waves.push({f,s});const nx=[];for(const x of f)for(const j of b.nb[x])w[j]+=b.t[x]===2?2:1;for(const x of f)for(const j of b.nb[x])if(!st[j]&&w[j]>=b.r[j]&&!nx.includes(j))nx.push(j);f=nx}
  return{waves,n:c,win:c===b.al.length,st}},
 fast(b,seeds,st,w){st.fill(0);w.fill(0);let f=seeds,c=0;const {t,r,nb}=b;while(f.length){for(const x of f)st[x]=1;c+=f.length;const nx=[];
   for(const x of f)if(t[x]===3)for(const j of nb[x])if(!st[j])return false;for(const x of f){const v=t[x]===2?2:1;for(const j of nb[x])w[j]+=v}
   for(const x of f)for(const j of nb[x])if(!st[j]&&w[j]>=r[j]){st[j]=3;nx.push(j)}f=nx}return c===b.al.length},
 count(b,stop=99,out){const {al,k}=b,n=b.W*b.H,st=new Uint8Array(n),w=new Uint8Array(n);let c=0;const rec=(i,a)=>{if(a.length===k){if(this.fast(b,a,st,w)){c++;out&&out.push(a.slice())}return}for(;i<al.length&&c<stop;i++){a.push(al[i]);rec(i+1,a);a.pop()}};rec(0,[]);return c},
 verify(b){return this.run(b,b.sol).win}
};

// ─── PROTEINA: tre anelli girevoli e pieghe lungo i diametri; ogni raggio deve combaciare con il recettore ───
L.proteina={
 perms(S){const P=[];for(let r=0;r<3;r++)for(const d of [1,-1]){const p=[...Array(3*S).keys()];for(let i=0;i<S;i++)p[r*S+(i+d+S)%S]=r*S+i;P.push({p,ring:r,d})}
  for(let s=0;s<S/2;s++){const o=s+S/2,ln=[2*S+s,S+s,s,o,S+o,2*S+o];for(const d of [1,-1]){const p=[...Array(3*S).keys()];for(let i=0;i<6;i++)p[ln[(i+d+6)%6]]=ln[i];P.push({p,axis:s,d,ln})}}return P},
 ap:(s,p)=>{let o='';for(let i=0;i<p.length;i++)o+=s[p[i]];return o},
 gen(seed,l){const S=lv(l,[6,6,6,8,8,8,8,8,8,8]),C=lv(l,[3,3,3,4,4,4,4,4,4,4]),d=lv(l,[2,3,3,3,4,4,5,5,5,6]),sl=lv(l,[2,2,1,2,2,1,2,2,1,1]);
  const P=this.perms(S);for(let a=0;;a++){const R=rng(mix(seedOf(seed),505+a*7)),soc=shuffle(Array.from({length:S},(_,i)=>i%C),R),goal=(soc.join('')).repeat(3);
   let s=goal;const mv=[];while(mv.length<d){const m=floor(R()*P.length),q=mv[mv.length-1];if(q!==undefined&&(q^1)===m)continue;if(mv.length>1&&q===m&&mv[mv.length-2]===m)continue;if(P[m].ring===undefined!==(q===undefined?R()<.5:P[q].ring!==undefined)&&R()<.7)continue;s=this.ap(s,P[m].p);mv.push(m)}
   const sol=this.solve(P,s,goal,d);if(!sol||sol.length<d)continue;return{S,C,soc,goal,start:s,sol,moves:d+sl,opt:d}}},
 solve(P,s,goal,mx){if(s===goal)return[];const A=new Map([[s,null]]),B=new Map([[goal,null]]);let fa=[s],fb=[goal];
  const path=x=>{const o=[];for(let y=x,v;v=A.get(y);y=v[0])o.push(v[1]);o.reverse();for(let y=x,v;v=B.get(y);y=v[0])o.push(v[1]);return o};
  for(let d=1;d<=mx;d++){const fw=fa.length<=fb.length,M=fw?A:B,O=fw?B:A,nx=[];let hit=null;for(const x of fw?fa:fb)for(let m=0;m<P.length;m++){const y=this.ap(x,P[m].p);if(M.has(y))continue;M.set(y,[x,fw?m:m^1]);nx.push(y);if(O.has(y)){hit=y;break}}if(hit)return path(hit);if(fw)fa=nx;else fb=nx}return null},
 verify(b){const P=this.perms(b.S);let s=b.start;for(const m of b.sol)s=this.ap(s,P[m].p);return s===b.goal&&b.sol.length<=b.moves}
};

// ─── MITOSI: ogni colonia raddoppia nella direzione scelta; riempire l'organo esattamente, righe prima della cura ───
L.mitosi={
 SH:[[[0,0]],[[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[1,1]],[[0,0],[0,1],[1,1]],[[1,0],[0,1],[1,1]],[[0,0],[1,1]],[[1,0],[0,1]],[[0,0],[2,0]],[[0,0],[0,2]]],
 // forma = elenco ordinato di celle; il raddoppio copia la forma accanto a sé, spostata del suo ingombro
 dbl(W,H,s,d){let x0=99,x1=0,y0=99,y1=0;for(const c of s){const x=c%W,y=floor(c/W);x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  const dx=d===1?x1-x0+1:d===3?x0-x1-1:0,dy=d===2?y1-y0+1:d===0?y0-y1-1:0;if(x0+dx<0||x1+dx>=W||y0+dy<0||y1+dy>=H)return null;return s.concat(s.map(c=>c+dx+dy*W))},
 gen(seed,l){const W=lv(l,[6,6,7,7,7,8,8,8,9,9]),H=lv(l,[6,7,7,8,9,9,9,10,10,11]),fill=lv(l,[.8,.82,.84,.85,.86,.87,.88,.88,.88,.88]),mc=lv(l,[3,4,5,6,7,8,8,9,10,11]),smax=lv(l,[4,6,8,12,12,12,12,12,12,12]),sl=lv(l,[4,3,3,2,2,2,1,1,1,0]);
  let best=null;let uq=0;for(let a=0;a<60&&uq<8;a++){const R=rng(mix(seedOf(seed),606+a*19)),n=W*H,own=new Int8Array(n).fill(-1),cols=[];let area=0,fail=0;
   while(area<n*fill&&fail<14){let bs=null,bq=-1e9;for(let k=0;k<26;k++){const sh=this.SH[floor(R()*smax)],ox=floor(R()*W),oy=floor(R()*H);let s=[],ok=true;for(const [x,y] of sh){const c=ox+x+(oy+y)*W;if(ox+x>=W||oy+y>=H||own[c]>=0){ok=false;break}s.push(c)}if(!ok)continue;
     const start=s.slice(),seq=[],N=1+floor(R()*(sh.length>2?3:4));for(let q=0;q<N;q++){const o=shuffle([0,1,2,3],R).map(d=>[d,this.dbl(W,H,s,d)]).find(([,v])=>v&&v.every(c=>own[c]<0));if(!o)break;seq.push(o[0]);s=o[1]}
     if(!seq.length)continue;let q=0;const set=new Set(s);for(const c of s)for(const j of L.vene.nb(W,H,c))if(!set.has(j))q+=own[j]>=0?1:-.55;q-=abs(s.length-lv(l,[8,8,7,7,7,7,7,7,7,7]))*.42;if(q>bq){bq=q;bs={start,seq,cells:s}}}
    if(!bs){fail++;continue}for(const c of bs.cells)own[c]=cols.length;area+=bs.cells.length;cols.push(bs)}
   if(cols.length>16||cols.length<3||area<n*.7)continue;
   const org=new Uint8Array(n);for(let i=0;i<n;i++)if(own[i]>=0)org[i]=1;
   const comp=[own.findIndex(v=>v>=0)],sn=new Set(comp);for(const c of comp)for(const j of L.vene.nb(W,H,c))if(org[j]&&!sn.has(j)){sn.add(j);comp.push(j)}if(comp.length<area)continue;
   const b={W,H,org,cols:cols.map(c=>({start:c.start})),sol:cols.map(c=>c.seq),area};b.count=this.count(b,3);if(b.count===1&&cols.length>=mc)uq++;
   const q=(b.count===1?100:0)+min(cols.length-mc,2)*8+Math.log2(b.nodes)*2+area/n*8;if(!best||q>best.q){best=b;b.q=q}}
  this.front(best,l>=3?sl:-1);return best},
 opts(b,i){const bad=new Set();b.cols.forEach((c,j)=>j!==i&&c.start.forEach(x=>bad.add(x)));const out=new Map(),rec=(s,seq)=>{const k=s.slice().sort((x,y)=>x-y).join();const o=out.get(k);if(o)return;out.set(k,{c:s,seq});if(seq.length>=5)return;for(let d=0;d<4;d++){const v=this.dbl(b.W,b.H,s,d);if(v&&v.every(c=>b.org[c]&&!bad.has(c)))rec(v,[...seq,d])}};rec(b.cols[i].start,[]);return[...out.values()]},
 count(b,stop,cap=6e4){const n=b.W*b.H,O=b.cols.map((_,i)=>this.opts(b,i)),by=Array.from({length:n},()=>[]);O.forEach((os,i)=>os.forEach(o=>{o.i=i;for(const c of o.c)by[c].push(o)}));
  const used=new Uint8Array(O.length),oc=new Uint8Array(n);let c=0,it=0;const fit=o=>{if(used[o.i])return false;for(const x of o.c)if(oc[x])return false;return true};
  const rec=()=>{if(++it>cap){c=max(c,2);return}let bc=-1,bn=1e9;for(let x=0;x<n;x++){if(!b.org[x]||oc[x])continue;let k=0;for(const o of by[x])if(fit(o)&&++k>=bn)break;if(k<bn){bn=k;bc=x;if(k<2)break}}
   if(bc<0){if(used.every(v=>v))c++;return}if(!bn)return;for(const o of by[bc]){if(!fit(o))continue;used[o.i]=1;for(const x of o.c)oc[x]=1;rec();used[o.i]=0;for(const x of o.c)oc[x]=0;if(c>=stop||it>cap)return}};rec();b.nodes=it;return c},
 // scadenze di riga: la cura sale dal basso; il ritmo nasce da un ordine di divisioni che funziona davvero
 front(b,sl){const {W,H}=b,need=b.cols.map((c,i)=>{const perms=[];const rec=(a,rest)=>{if(!rest.length){perms.push(a);return}const s=new Set();rest.forEach((d,k)=>{if(s.has(d))return;s.add(d);rec([...a,d],rest.filter((_,j)=>j!==k))})};rec([],b.sol[i]);
    const fin=b.sol[i].reduce((s,d)=>this.dbl(W,H,s,d),c.start).slice().sort((x,y)=>x-y).join();let bst=null;for(const p of perms){let s=c.start,st=[s];for(const d of p){s=s&&this.dbl(W,H,s,d);st.push(s)}if(!s||s.slice().sort((x,y)=>x-y).join()!==fin||!st.every((v,k)=>k<1||v.every(x=>b.org[x])))continue;
     const nd=[];for(let r=0;r<H;r++){const tot=s.filter(x=>x>=r*W).length;nd.push(st.findIndex(v=>v.filter(x=>x>=r*W).length===tot))}const q=nd.reduce((x,y)=>x+y,0);if(!bst||q<bst.q)bst={q,nd,p}}return bst});
  b.sol=need.map(n=>n.p);b.total=b.sol.reduce((s,q)=>s+q.length,0);b.dead=Array.from({length:H},(_,r)=>need.reduce((s,n)=>s+n.nd[r],0));
  b.order=[];const done=need.map(()=>0);for(let r=H-1;r>=0;r--)need.forEach((n,i)=>{while(done[i]<n.nd[r])b.order.push([i,n.p[done[i]++]])});need.forEach((n,i)=>{while(done[i]<n.p.length)b.order.push([i,n.p[done[i]++]])});
  // la cura si muove a blocchi di righe, mai prima di quanto l'ordine consenta
  b.dead=b.dead.map(v=>sl<0?b.total+4:max(2,v+sl));for(let r=H-2;r>=0;r--)b.dead[r]=max(b.dead[r],b.dead[r+1])},
 init:b=>({own:(()=>{const o=new Int8Array(b.W*b.H).fill(-1);b.cols.forEach((c,i)=>c.start.forEach(x=>o[x]=i));return o})(),s:b.cols.map(c=>c.start.slice()),n:0}),
 can(b,s,i,d){const v=this.dbl(b.W,b.H,s.s[i],d);if(!v)return null;const nw=v.slice(s.s[i].length);return nw.every(c=>b.org[c]&&s.own[c]<0)?nw:null},
 step(b,s,i,d){const nw=this.can(b,s,i,d);for(const c of nw)s.own[c]=i;s.s[i]=s.s[i].concat(nw);s.n++;return nw},
 lost(b,s){for(let r=0;r<b.H;r++)if(s.n>=b.dead[r])for(let x=0;x<b.W;x++){const c=x+r*b.W;if(b.org[c]&&s.own[c]<0)return r}return -1},
 full:(b,s)=>s.own.reduce((n,v)=>n+(v>=0),0)===b.area,
 verify(b){const s=this.init(b);for(const [i,d] of b.order){if(!this.can(b,s,i,d))return false;this.step(b,s,i,d);if(!this.full(b,s)&&this.lost(b,s)>=0)return false}return this.full(b,s)}
};

// ═══ Disegno: piccolo pittore software su Uint32, rampe quantizzate e retino ordinato ═══
const RP=s=>Uint32Array.from(s.split(' ').map(h=>{const v=parseInt(h,16);return(255<<24|(v&255)<<16|(v>>8&255)<<8|v>>16)>>>0}));
const FL=['14060a 330a13 5f101d 931b29 c63039 e8685c ffb79c','100814 2a1032 4e1d50 7e336c b05789 d98dab ffd6da','100c06 2c1c0b 563212 885118 b57e2a d9b254 f8e9a6'];
const C={bone:RP('1c110d 402b20 70533d a0815f cbae85 e9d6b0 fff8e0'),cold:RP('08161e 0f2d3b 1c4e60 33798c 60a9b7 a2d9dc f0ffff'),dim:RP('04090c 08151b 0e222b 16343f 224a57 356875 5c94a0'),
 acid:RP('132207 2a470a 4a7610 78a61a aed431 dcf566 fdffd8'),rad:RP('1d0c30 3f1670 6d28b0 9b4be4 c288ff e4c6ff ffffff'),gold:RP('2a1404 5a2c06 94500c cc7e18 f0ac38 ffd878 fff6cc'),
 organ:RP('2a0610 520c1a 861828 b83038 dc5a50 f49078 ffd0b0'),scab:RP('060304 150a09 291512 40231b 5d372a 84553f b08463'),blue:RP('060a24 0e1a4a 1c3484 3058bc 5688e4 94bcfa e0f2ff'),
 rose:RP('2a0a1c 581638 94285c cc4884 ee7cac ffb4d0 fff0f4'),wet:RP('040203 0a0406 13070a 1e0b10 2c1017 3d1720 552430'),gum:RP('060205 10030a 1f0611 360a1a 561326 7e2434 b04a50'),
 serum:RP('0a0a0e 17181f 2b2e36 4a525a 78868a b0bfbd eef6ee'),mold:RP('0b0f0b 1c241a 364531 586a4b 84936a b3bc92 e9ebc9'),flesh:RP(FL[0])};
const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47),NZ=128;let NT=null;
const noise=()=>{if(NT)return NT;NT=new Float32Array(NZ*NZ);const R=rng(5);for(const [f,a] of [[8,.5],[16,.28],[32,.15],[64,.07]]){const g=Array.from({length:f*f},R),s=NZ/f;for(let y=0;y<NZ;y++)for(let x=0;x<NZ;x++){const gx=x/s|0,gy=y/s|0,u=ease(x/s-gx),v=ease(y/s-gy),h=(i,j)=>g[(j%f)*f+i%f];NT[y*NZ+x]+=a*lerp(lerp(h(gx,gy),h(gx+1,gy),u),lerp(h(gx,gy+1),h(gx+1,gy+1),u),v)}}return NT};
const LUT=new Float32Array(120);
// cifre disegnate a mano: 6x9 e 5x7
const DG=['.####.##..####..####..####..####..####..####..##.####.','..##...###..####....##....##....##....##....##..######','.####.##..##....##....##...##...##...##...##....######','#####.....##....##....##.####.....##....##....#######.','...##....###...####..##.##..##.##..#######...##.....##.....##..','########....##....#####.....##....##....####..##.####.','..###..##...##....#####.##..####..####..####..##.####.','######....##....##...##...##....##...##....##....##...','.####.##..####..####..##.####.##..####..####..##.####.','.####.##..####..####..##.#####....##....##...##..###..'].map((d,i)=>{const w=i===4?7:6;return{w,h:d.length/w|0,d}});
class Px{
 constructor(w,h){this.w=w;this.h=h;this.img=new ImageData(w,h);this.b=new Uint32Array(this.img.data.buffer);this.n=noise();this.vg=new Float32Array(w*h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const a=abs(x/w-.5)*2,b=abs(y/h-.5)*2;this.vg[i]=(a**4+b**4)*.2}}
 sh(x,y,v,R){x|=0;y|=0;if(x<0||y<0||x>=this.w||y>=this.h)return;const q=v*7+BY[(y&3)*4+(x&3)]*.9|0;this.b[y*this.w+x]=R[q<0?0:q>6?6:q]}
 dot(x,y,c){x|=0;y|=0;if(x>=0&&y>=0&&x<this.w&&y<this.h)this.b[y*this.w+x]=c}
 // tessuto di fondo: rumore che scorre, venature, vignetta
 tissue(R,t,base=.12,amp=.5,vein=.3){const {w,h,b,n,vg}=this,o1=t*1.6|0,o2=t*2.3|0;for(let y=0,i=0;y<h;y++){const r1=((y+o1)&127)<<7,r2=((y*2+90-o2)&127)<<7,by=(y&3)*4;for(let x=0;x<w;x++,i++){const a=n[r1+(x+(o2>>1)&127)],c=n[r2+(x*2+40&127)],v0=abs(a-.5)*9;let v=base+(a-.5)*amp+(c-.5)*amp*.5+(v0<1?(1-v0)*vein*c:0)-vg[i];const q=v*7+BY[by+(x&3)]*.9|0;b[i]=R[q<0?0:q>6?6:q]}}}
 blob(cx,cy,rx,ry,R,o={}){const {wob=.05,ph=0,t=0,b=0,tex=.22,f,flat=0,line=1,spec=1}=o,m=f?1.5:1.2,{w,h,n}=this,x0=max(0,cx-rx*m|0),x1=min(w-1,ceil(cx+rx*m)),y0=max(0,cy-ry*m|0),y1=min(h-1,ceil(cy+ry*m)),ol=1-1.25/min(rx,ry),tx=(t*3+ph*20)|0,LN=min(rx,ry)>13?120:60,LK=LN/TAU;if(wob||f)for(let i=0;i<LN;i++){const a=(i+.5)/LK-PI;let k=1+wob*(sin(a*3+ph+t*2)+.6*sin(a*5-ph*2-t*1.4));if(f)k*=f(a);LUT[i]=k}
  for(let y=y0;y<=y1;y++){const dy=(y+.5-cy)/ry;for(let x=x0;x<=x1;x++){const dx=(x+.5-cx)/rx,d2=dx*dx+dy*dy;if(d2>m*m)continue;let k=1;if(wob||f){const ax=dx<0?-dx:dx,ay=dy<0?-dy:dy,q=ax>ay?ay/ax:ax/(ay||1e-6);let a=q*(.7854+.273*(1-q));if(ay>ax)a=1.5708-a;if(dx<0)a=PI-a;if(dy<0)a=-a;const li=((a+PI)*LK)|0;k=LUT[li<0?0:li>=LN?LN-1:li]}
   const d=sqrt(d2)/k;if(d>1)continue;if(line&&d>ol){this.b[y*w+x]=R[dx>.5&&dy<.4?1:0];continue}
   const nz=sqrt(1-d*d),l=(-dx*.5-dy*.66)/k+nz*.55;let v=flat?.42+b:.2+l*.6+b;v+=(n[((y*3+tx&127)<<7)+(x*3+(ph*37|0)&127)]-.5)*tex;if(dx>.5&&d>.7)v+=.1;if(spec&&l>.86)v+=.3;const q=v*7+BY[(y&3)*4+(x&3)]*.9|0;this.b[y*w+x]=R[q<0?0:q>6?6:q]}}}
 // tubo vivo lungo una spezzata; r(u) raggio, u in 0..1
 curve(P,r,R,o={}){const {b=0,t=0,tex=.2,line=1,ph=0,out=0}=o;let mr=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<=4;i++)mr=max(mr,r(i/4));mr+=2;for(const q of P){x0=min(x0,q[0]);x1=max(x1,q[0]);y0=min(y0,q[1]);y1=max(y1,q[1])}x0=max(0,x0-mr|0);y0=max(0,y0-mr|0);x1=min(this.w-1,ceil(x1+mr));y1=min(this.h-1,ceil(y1+mr));const n=P.length-1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let bd=1e9,u=0,sx=0,sy=0;for(let i=0;i<n;i++){const A=P[i],B=P[i+1],vx=B[0]-A[0],vy=B[1]-A[1],k=clamp(((x+.5-A[0])*vx+(y+.5-A[1])*vy)/(vx*vx+vy*vy||1)),ex=x+.5-A[0]-vx*k,ey=y+.5-A[1]-vy*k,d=ex*ex+ey*ey;if(d<bd){bd=d;u=(i+k)/n;sx=ex;sy=ey}}
   const rr=r(u),d=sqrt(bd);if(d>rr)continue;if(out||line&&d>rr-1.1){this.b[y*this.w+x]=R[0];continue}const nx=sx/rr,ny=sy/rr,l=-nx*.5-ny*.66+sqrt(max(0,1-nx*nx-ny*ny))*.5;this.sh(x,y,.2+l*.62+b+(this.n[((y*3+(t*5|0)&127)<<7)+(x*3+(ph*31|0)&127)]-.5)*tex+(l>.8?.25:0),R)}}
 line(x0,y0,x1,y1,c){const n=ceil(max(abs(x1-x0),abs(y1-y0)))||1;for(let i=0;i<=n;i++)this.dot(lerp(x0,x1,i/n),lerp(y0,y1,i/n),c)}
 rect(x,y,w,h,c,mask=0){for(let j=max(0,y|0);j<min(this.h,(y|0)+h);j++)for(let i=max(0,x|0);i<min(this.w,(x|0)+w);i++)if(!mask||(i+j&mask)===0)this.b[j*this.w+i]=c}
 // testo a pixel dal font della pagina, con contorno
 text(s,x,y,c,o={}){const g=glyph(String(s),o.s||15),ox=round(x-g.w/2),oy=(y-g.h/2)|0,dk=o.dk??0xff060203;if(!o.bare)for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++)if(g.m[j*g.w+i])for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)this.dot(ox+i+a,oy+j+e,dk);for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++)if(g.m[j*g.w+i])this.dot(ox+i,oy+j,c)}
 num(n,x,y,c,o={}){const S=String(n),_=0;let W=-1;for(const ch of S)W+=DG[+ch].w+1;let ox=round(x-W/2);const oy=round(y-4.5);for(const pass of [0,1]){let X=ox;for(const ch of S){const g=DG[+ch];for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++)if(g.d[j*g.w+i]==='#'){if(pass)this.dot(X+i,oy+j,c);else for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)this.dot(X+i+a,oy+j+e,0xff060203)}X+=g.w+1}}}
 eye(x,y,r,t,ph,lx=0,ly=0,R=C.gold){const bl=sin(t*.9+ph*7)>.985||(t*.31+ph)%1<.03;if(bl){this.line(x-r,y,x+r,y,C.gum[1]);return}for(let j=-r-1;j<=r+1;j++)for(let i=-r-1;i<=r+1;i++){const d=hypot(i,j*1.25);if(d>r+.9)continue;this.dot(x+i,y+j,d>r?0xff080204:R[clamp(5-(i+j)/r*1.2|0,3,6)])}const ex=x+clamp(lx,-1,1)*r*.45,ey=y+clamp(ly,-1,1)*r*.4;for(let j=-(r>>1)-(r>2);j<=(r>>1)+(r>2);j++)this.dot(ex,ey+j,0xff050103);if(r>2){this.dot(ex+1,ey,0xff050103);this.dot(x-r*.4,y-r*.45,0xffffffff)}}
}
let GC=new Map();const glyph=(s,sz)=>{const k=sz+s;let g=GC.get(k);if(g)return g;const c=document.createElement('canvas');c.width=sz*s.length+4;c.height=sz+6;const x=c.getContext('2d',{willReadFrequently:true});x.font=`${sz}px 'Jersey 15','Courier New',monospace`;x.textBaseline='middle';x.fillStyle='#fff';x.fillText(s,2,c.height/2);const d=x.getImageData(0,0,c.width,c.height).data;let a=99,b=0,e=99,f=0;for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(d[(j*c.width+i)*4+3]>110){a=min(a,i);b=max(b,i);e=min(e,j);f=max(f,j)}
 const w=max(1,b-a+1),h=max(1,f-e+1),m=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)m[j*w+i]=d[((j+e)*c.width+i+a)*4+3]>110;g={w,h,m};GC.set(k,g);return g};
const sfx=n=>{try{globalThis.Sfx?.play(n)}catch{}};
const WHITE=0xffd6e6f3,HOT=0xffc8f0ff,RED=0xff5a4aff,TEAL=0xffdcd9a2;

// ═══ Guscio comune: cornice DOM, ciclo di disegno, ripensamenti, esito ═══
const CSS=`.gm{position:absolute;inset:0;display:grid;grid-template:auto minmax(0,1fr) auto auto/minmax(0,1fr);background:#070304;color:#f3e6d6;font:19px/1.15 'Jersey 15',monospace;overflow:hidden;user-select:none;-webkit-user-select:none;z-index:5}
.gm *{box-sizing:border-box}.gm h2{font:400 26px/1 'Jersey 15',monospace;margin:0;flex:1;min-width:0;white-space:nowrap}.gm button{font:400 20px/1 'Jersey 15',monospace;color:#f3e6d6;background:#1e1215;border:2px solid #3a2226;border-radius:0;min-height:44px;min-width:44px;padding:4px 11px;cursor:pointer;touch-action:manipulation}
.gm button:hover{border-color:#8a4c54}.gm button:active{transform:translateY(1px)}.gm button:disabled{opacity:.42;cursor:default}.gm button.go{background:#d8323f;border-color:#d8323f;color:#fff}.gm button.go:hover{border-color:#fff}.gm button.go:disabled{background:#1e1215;border-color:#3a2226}.gm :focus-visible{outline:2px solid #f3e6d6;outline-offset:1px}
.gm-top{display:flex;gap:6px;align-items:center;padding:max(6px,env(safe-area-inset-top)) 8px 6px;background:#140c0e;border-bottom:2px solid #000}.gm-st{display:flex;gap:4px 16px;padding:5px 10px;position:absolute;left:0;right:0;top:0;justify-content:center;flex-wrap:wrap;pointer-events:none;background:#0a0607cc}.gm-st span{color:#b8a196}.gm-st b{font-weight:400;color:#f3e6d6;font-size:23px;line-height:.9;margin-left:4px}.gm-st .hot b{color:#ff7d6e}
.gm-cv{position:relative;overflow:hidden;min-height:0}.gm-cv canvas{position:absolute;left:0;bottom:0;image-rendering:pixelated;touch-action:none;outline-offset:-3px}.gm-msg{min-height:45px;padding:5px 12px;text-align:center;display:grid;place-items:center;color:#d9c6b6;background:#0d0709;border-top:2px solid #000;line-height:1.05;text-wrap:balance}
.gm-bar{display:flex;gap:6px;justify-content:center;padding:6px 8px max(8px,env(safe-area-inset-bottom));background:#140c0e}.gm-bar button{flex:1 1 0;max-width:230px}.gm-ov{position:absolute;inset:0;background:#050203b8;display:grid;place-items:center;padding:12px;z-index:2;overflow:auto}.gm-ov[hidden]{display:none}
.gm-card{background:#140c0e;border:2px solid #5a2a32;padding:16px;max-width:430px;width:100%;display:grid;gap:11px}.gm-card h2{font-size:32px;white-space:normal}.gm-card p{margin:0}.gm-card em{font-style:normal;color:#b8a196}.gm-card ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}.gm-card li{padding-left:15px;position:relative}.gm-card li:before{content:'';position:absolute;left:0;top:6px;width:6px;height:6px;background:#d8323f}.gm-row{display:flex;gap:8px;flex-wrap:wrap}.gm-row button{flex:1 1 130px}
.gm.low .gm-ov{align-items:end;background:linear-gradient(#0000,#050203d8)}@media(min-width:900px){.gm-msg{min-height:38px}}`;
let cur=null;
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
function stop(){const s=cur;cur=null;if(!s)return;s.dead=1;cancelAnimationFrame(s.raf);clearTimeout(s.tm);s.off.forEach(f=>f());s.root.remove()}
function start(box,opt={}){stop();const id=LIST[opt.kind]?opt.kind:Object.keys(LIST)[0],I=LIST[id],lvl=clamp(round(opt.level)||1,1,10);C.flesh=RP(FL[opt.strain|0]||FL[0]);
 const S=cur={off:[],raf:0,tm:0,dead:0},root=S.root=el('div','gm');if(!document.getElementById('gm-css')){const s=el('style');s.id='gm-css';s.textContent=CSS;document.head.append(s)}
 if(getComputedStyle(box).position==='static')box.style.position='relative';
 root.innerHTML=`<div class="gm-top"><h2>${I.n}</h2><button data-g="help">Regole</button><button data-g="quit">Abbandona</button></div><div class="gm-cv"><canvas tabindex="0" role="application" aria-label="${I.n}. ${I.d}"></canvas><div class="gm-st"></div></div><div class="gm-msg" role="status">La coltura cresce.</div><div class="gm-bar"></div><div class="gm-ov" hidden></div>`;box.append(root);
 const $=q=>root.querySelector(q),cv=$('canvas'),cx=cv.getContext('2d'),wrap=$('.gm-cv'),msgE=$('.gm-msg'),stE=$('.gm-st'),bar=$('.gm-bar'),ov=$('.gm-ov'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const on=(t,e,f,o)=>{t.addEventListener(e,f,o);S.off.push(()=>t.removeEventListener(e,f,o))};
 let G=null,P=null,scale=1,T0=performance.now(),last=0,parts=[],shake=0,done=0,ended=0,stack=[],charges=0,maxC=0,chain=0,dirty=1,clock=0,stHTML='';
 const api={rm,lvl,t:()=>clock,say(m){if(msgE.textContent!==m)msgE.textContent=m},hot(){dirty=1},sfx,
  shake(v){if(!rm)shake=max(shake,v)},burst(x,y,n,R,v=1){if(rm)return;for(let i=0;i<n;i++){const a=Math.random()*TAU,s=(20+Math.random()*70)*v;parts.push({x,y,vx:cos(a)*s,vy:sin(a)*s-20*v,l:.4+Math.random()*.7,R,g:1})}if(parts.length>500)parts.splice(0,parts.length-500)},
  commit(){stack.push(G.snap());chain=0;dirty=1},depth:()=>stack.length,
  undo(n=1){if(done||!stack.length||G.busy?.())return false;if(!chain){if(!charges){api.say('Nessun ripensamento rimasto.');sfx('errore');return false}charges--;chain=1}let s;while(n-->0&&stack.length)s=stack.pop();G.restore(s);sfx('scelta');dirty=1;ui();return true},
  // vicolo cieco: se restano ripensamenti si può tornare indietro, altrimenti è finita
  stuck(m){sfx('allarme');if(!stack.length||!(charges||chain))api.end(false,m);else api.say(m+' Puoi solo tornare indietro.');ui()},
  end(win,m,sc){if(done)return;done=1;dirty=1;sfx(win?'vittoria':'sconfitta');api.shake(win?3:5);const score=win?clamp(.55+.45*(sc??(maxC?charges/maxC:1))):clamp((G.progress?.()||0)*.4);S.res={win,score};ui();
   S.tm=setTimeout(()=>card(win),rm?500:win?2100:1500);S.say=m;api.say(m)}};
 const finish=()=>{if(ended)return;ended=1;const r=S.res||{win:false,score:0};stop();opt.onEnd?.(r)};
 const show=(h,low)=>{ov.innerHTML=`<div class="gm-card">${h}</div>`;ov.hidden=false;root.classList.toggle('low',!!low);ov.querySelector('button.go')?.focus({preventScroll:true})};
 const card=win=>{if(S.dead)return;show(`<h2>${win?I.w:'L’ospite ha resistito'}</h2><p>${S.say}</p>${win?`<p><em>Qualità dell’infezione: ${round(S.res.score*100)} su 100</em></p>`:''}<div class="gm-row">${!win&&G.reveal?'<button data-g="reveal">Vedi la soluzione</button>':''}<button class="go" data-g="end">Continua</button></div>`,1)};
 const rules=first=>{show(`<h2>${I.n}</h2><p><em>${I.d}</em></p><ul>${I.r.map(r=>`<li>${r}</li>`).join('')}</ul><button class="go" data-g="close">${first?'Comincia':'Torna al tessuto'}</button>`)};
 function ui(){if(!G)return;const s=G.status(),h=s.map(([n,v,hot])=>`<span class="${hot?'hot':''}">${n}<b>${v}</b></span>`).join('');if(h!==stHTML)stE.innerHTML=stHTML=h;
  const b=[];if(maxC)b.push(['undo','Indietro '+charges,!done&&stack.length&&(charges||chain),0],['reset','Da capo',!done&&stack.length&&(charges||chain),0]);for(const [k,n,ok,go] of G.tools?.()||[])b.push([k,n,ok&&!done,go]);
  const sig=b.map(x=>x[0]).join();if(bar.dataset.s!==sig){bar.dataset.s=sig;bar.innerHTML=b.map(x=>`<button data-g="${x[0]}"></button>`).join('')}[...bar.children].forEach((e,i)=>{if(e.textContent!==b[i][1])e.textContent=b[i][1];e.disabled=!b[i][2];e.className=b[i][3]?'go':''});bar.hidden=!b.length}
 api.ui=ui;
 const fit=()=>{const r=wrap.getBoundingClientRect(),dpr=devicePixelRatio||1,top=stE.offsetHeight||30;if(r.width<20||r.height<20)return;scale=max(1,floor(min(r.width*dpr/236,(r.height-top)*dpr/280)))/dpr;const w=ceil(r.width/scale),h=ceil(r.height/scale);if(!P||P.w!==w||P.h!==h){P=new Px(w,h);cv.width=w;cv.height=h}cv.style.width=w*scale+'px';cv.style.height=h*scale+'px';P.top=ceil(top/scale)+2;G.layout(w,h,P.top);dirty=1};
 const frame=ts=>{if(S.dead)return;S.raf=requestAnimationFrame(frame);const act=dirty||parts.length||shake>.1||G.busy?.();if(rm&&!act)return;if(!act&&ts-last<41)return;const dt=min(.05,(ts-last)/1000);last=ts;if(!rm)clock=(ts-T0)/1000;dirty=0;const t0=performance.now();
  G.draw(P,clock,dt);for(const q of parts){q.l-=dt;q.vy+=150*dt*q.g;q.x+=q.vx*dt;q.y+=q.vy*dt;const c=q.R[clamp(2+q.l*4|0,1,6)];P.dot(q.x,q.y,c);P.dot(q.x+1,q.y,c);if(q.l>.4)P.dot(q.x,q.y+1,q.R[2])}parts=parts.filter(q=>q.l>0);
  let sx=0;if(shake>.1){sx=round((Math.random()-.5)*shake*2);shake*=.86}cx.putImageData(P.img,sx,0);S.ms=performance.now()-t0;if(!done)ui()};
 on(root,'click',e=>{const k=e.target.closest('[data-g]')?.dataset.g;if(!k)return;if(k==='undo')api.undo();else if(k==='reset')api.undo(1e9);else if(k==='help')rules();else if(k==='quit'){if(done)return card(S.res.win);show('<h2>Abbandonare?</h2><p>Il tessuto si richiude e il tentativo conta come fallito.</p><div class="gm-row"><button data-g="close" class="go">Resta</button><button data-g="giveup">Abbandona</button></div>')}
  else if(k==='giveup'){S.res={win:false,score:clamp((G?.progress?.()||0)*.4)};finish()}else if(k==='end')finish();else if(k==='close'){ov.hidden=true;cv.focus({preventScroll:true})}else if(k==='reveal'){ov.hidden=true;stack=[];G.reveal();dirty=1;S.tm=setTimeout(()=>{if(!S.dead)show('<div class="gm-row"><button class="go" data-g="end">Continua</button></div>',1)},G.revealMs||2500)}else if(!done)G.tool?.(k);if(k!=='undo'&&k!=='reset')sfx('click');ui()});
 const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]};let dn=0;
 on(cv,'pointerdown',e=>{if(!G||done||G.busy?.())return;dn=1;try{cv.setPointerCapture(e.pointerId)}catch{}G.down?.(...at(e));dirty=1;ui()});on(cv,'pointermove',e=>{if(!G||done)return;dn?G.move?.(...at(e)):G.hover?.(...at(e));if(dn)dirty=1});const up=e=>{if(!dn)return;dn=0;if(!done)G.up?.(...at(e));dirty=1;ui()};on(cv,'pointerup',up);on(cv,'pointercancel',()=>{dn=0;G?.cancel?.()});
 on(window,'keydown',e=>{e.stopPropagation();if(!G||done||e.ctrlKey||e.metaKey||e.altKey)return;if(!ov.hidden){if(e.key==='Escape'&&ov.querySelector('[data-g=close]'))ov.hidden=true;return}if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '||e.key==='Tab'))return;const k=e.key;if(k==='z'||k==='Backspace'){api.undo();e.preventDefault();return}if(G.busy?.())return;if(G.key?.(k)){e.preventDefault();dirty=1;ui()}},true);
 // generazione fuori dal primo fotogramma, così la cornice appare subito
 S.tm=setTimeout(()=>{if(S.dead)return;const b=S.board=L[id].gen(opt.seed??1,lvl);G=S.G=VIEW[id](b,api);maxC=charges=G.undo||0;S.api=api;ui();api.say(G.hint);fit();const ro=new ResizeObserver(()=>{if(!S.dead)fit()});ro.observe(wrap);S.off.push(()=>ro.disconnect());document.fonts?.ready.then(()=>{GC=new Map();dirty=1});S.raf=requestAnimationFrame(frame);
  let seen=1;try{seen=localStorage.getItem('ospite_gm_'+id);localStorage.setItem('ospite_gm_'+id,'1')}catch{}if(!seen)rules(true);else cv.focus({preventScroll:true})},30)}

const UN=l=>lv(l,[8,7,6,6,5,5,4,4,3,3]);
const LIST={
 genoma:{n:'Genoma instabile',d:'Il codice dell’ospite muta mentre lo leggi.',w:'Codice violato',r:['Trova la sequenza nascosta di basi. Le basi stanno su un anello: l’ultima è vicina alla prima.','Ogni sonda risponde con <b>denti</b> (base giusta al posto giusto) e <b>gocce</b> (al posto c’è una base vicina sull’anello). Non dice quali.','Uno o due geni sono instabili: dopo ogni sonda avanzano di una base sull’anello. Non sai quali.','Tocca l’occhio sopra una colonna per ipotizzare che sia instabile: le vecchie sonde vengono riscritte come varrebbero adesso.']},
 vene:{n:'Vena madre',d:'Un solo vaso, sangue contato, organi affamati.',w:'Tutti gli organi battono per te',r:['Trascina la vena dal cuore e raggiungi tutti gli organi. La vena non può incrociarsi.','Ogni passo costa 1 sangue. Ogni organo ne restituisce quanto indica il numero.','Se passi accanto a un anticorpo, anche solo per arrivare a un organo, si sveglia e indurisce per sempre le caselle libere intorno a sé, anche in diagonale.','Tocca un punto della vena per ritirarla fin lì: costa un ripensamento.']},
 leucociti:{n:'Contro corrente',d:'Il sangue ha i suoi guardiani, e obbediscono a leggi precise.',w:'Sei nel capillare',r:['Prendi i recettori, poi raggiungi il capillare. Muovi tu, poi si muovono loro.','<b>Macrofago</b>, pallido: un passo verso di te lungo la distanza maggiore; se è chiusa, lungo l’altra.','<b>Specchio</b>, azzurro: la mossa opposta alla tua.','<b>Dendritica</b>, dorata: sta ferma, ma se ti vede in linea retta scatta di due.','Due guardiani nella stessa casella diventano un coagulo, che resta come muro.','Trascina, o tocca una casella vicina. Tocca te stesso per attendere, un guardiano per rileggerne la legge.']},
 focolaio:{n:'Focolaio',d:'Poche spore, un tessuto intero. Una sola sequenza lo fa cadere.',w:'Il tessuto è caduto',r:['Scegli dove posare le spore, poi liberale. Devono cadere tutte le cellule, senza cicatrici.','Una cellula cade quando ha intorno tante vicine infette quante ne indica il suo numero. Una spora infetta qualsiasi cellula.','Le <b>portatrici</b>, doppie e verdi, valgono come due vicine infette.','Quando cade un <b>linfonodo</b>, color osso, le sue vicine ancora sane diventano cicatrici.']},
 proteina:{n:'Ripiegamento',d:'Tre anelli di residui e una sola forma che infetta.',w:'La proteina è tua',r:['Porta ogni residuo sul raggio del recettore esterno con la stessa forma e lo stesso colore.','Trascina un anello in cerchio per girarlo di un posto.','Trascina verso il centro, o verso l’esterno, per far scorrere tutto il diametro: chi esce da un capo rientra dall’altro.','Le mosse sono contate, quasi quante la soluzione più breve.']},
 mitosi:{n:'Mitosi',d:'Ogni colonia sa fare una cosa sola: raddoppiare.',w:'L’organo è pieno',r:['Trascina una colonia in una direzione: una sua copia identica le cresce accanto da quel lato.','Riempi tutto l’organo, senza uscire e senza sovrapporre.','I numeri a sinistra sono le scadenze: alla divisione indicata la cura raggiunge quella riga, e ogni vuoto rimasto lì è perso.','Le forme possono incastrarsi. Le divisioni totali sono quasi esatte.']}};
for(const k in LIST)LIST[k].how=LIST[k].r.join(' ').replace(/<[^>]+>/g,'');
const VIEW={};
// quattro/sette basi: forme e colori tutti diversi
const BASES=[[C.organ,a=>.98],[C.cold,a=>.62/cos(((a+PI*2.5)%(TAU/3))-PI/3)*.95],[C.gold,a=>.74/max(abs(cos(a)),abs(sin(a)))],[C.rad,a=>.72+.36*cos(a*5+PI/2)],[C.acid,a=>.72+.34*cos(a*4)],[C.blue,a=>.66/(abs(cos(a))+abs(sin(a)))*1.45],[C.bone,a=>1-.62*max(0,cos(a+.5))**3]];
const residue=(p,x,y,r,k,t,o={})=>{const [R,f]=BASES[k];p.blob(x,y,r,r,R,{f,wob:.03,t,ph:k+x*.1,tex:.14,b:.1,...o});if(k===0){p.blob(x,y,r*.42,r*.42,C.gum,{wob:.08,t,flat:1,spec:0})}else if(r>6)p.dot(x+sin(t*2+k)*1.4,y+cos(t*1.7+k)*1.2,0xff140408)};

VIEW.genoma=(b,api)=>{let g=Array(b.N).fill(0).map((_,i)=>i%b.K),sel=0,hist=[],hyp=Array(b.N).fill(false),geo={},an=0,fly=null,won=false,shown=false,swipe=null;
 const vw=(h,i,j)=>hyp[j]&&!won&&!shown?(h.g[j]+hist.length-i)%b.K:h.g[j];
 const fire=()=>{const c=L.genoma.at(b,hist.length),[e,n]=L.genoma.fb(c,g,b.K);hist.push({g:g.slice(),e,n,born:api.t()});an=1;api.sfx('morso');const {x0,cw,gy}=geo;for(let i=0;i<b.N;i++)api.burst(x0+cw*i,gy,5,BASES[g[i]][0],.6);
  if(e===b.N){won=true;api.end(true,`Sequenza letta in ${hist.length} ${hist.length===1?'sonda':'sonde'} su ${b.tries}.`,(b.tries-hist.length)/b.tries*2);for(let i=0;i<b.N;i++)api.burst(x0+cw*i,gy,40,C.flesh);return}
  if(hist.length>=b.tries){api.end(false,'La cura ha riscritto il genoma prima di te.');return}
  api.sfx(e+n?'goccia':'errore');api.say(`${e} ${e===1?'dente':'denti'}, ${n} ${n===1?'goccia':'gocce'}. ${b.U===1?'Un gene instabile è avanzato':'Due geni instabili sono avanzati'} di una base.`)};
 return{hint:`Componi ${b.N} basi e affonda la sonda. ${b.U===1?'Un gene è instabile.':'Due geni sono instabili.'}`,revealMs:2600,
  layout(w,h,top){const cw=min(34,(min(w,300)-76)/b.N),tw=cw*b.N+66,x0=(w-tw)/2+17+cw/2;geo={w,h,top,cw,x0:round(x0),gy:h-62,py:h-20,pw:min((w-16)/b.K,42),rh:min(24,(h-62-24-top-18)/b.tries)};geo.px=w/2-geo.pw*(b.K-1)/2},
  status:()=>[['Sonde rimaste',b.tries-hist.length,b.tries-hist.length<3],['Instabili',b.U]],tools:()=>[['fire','Affonda la sonda',true,true]],tool(k){if(k==='fire'&&!an)fire()},busy:()=>an>0,
  progress:()=>max(0,...hist.map(h=>(h.e+h.n*.4)/b.N)),reveal(){shown=true;g=L.genoma.at(b,max(0,hist.length-1));api.say('Questo era il codice all’ultima sonda. I geni instabili sono cerchiati.')},
  down(x,y){const {x0,cw,gy,py,px,pw,top}=geo;swipe=null;if(y>py-16){const k=round((x-px)/pw);if(k>=0&&k<b.K){g[sel]=k;sel=(sel+1)%b.N;api.sfx('goccia')}return}const c=round((x-x0)/cw);if(c<0||c>=b.N||abs(x-x0-c*cw)>cw/2)return;if(y>gy-18){sel=c;swipe=[y,g[c]];api.sfx('click')}else{hyp[c]=!hyp[c];api.sfx('scelta');api.say(hyp[c]?'Ipotesi: questo gene è instabile. Le vecchie sonde mostrano le basi come varrebbero adesso.':'Ipotesi tolta.')}},
  move(x,y){if(swipe)g[sel]=(((swipe[1]+round((swipe[0]-y)/14))%b.K)+b.K)%b.K},
  key(k){if(k==='ArrowLeft')sel=(sel+b.N-1)%b.N;else if(k==='ArrowRight')sel=(sel+1)%b.N;else if(k==='ArrowUp')g[sel]=(g[sel]+1)%b.K;else if(k==='ArrowDown')g[sel]=(g[sel]+b.K-1)%b.K;else if(+k>=1&&+k<=b.K){g[sel]=k-1;sel=(sel+1)%b.N}else if(k==='i'||k===' ')hyp[sel]=!hyp[sel];else if(k==='Enter'){if(!an)fire()}else return false;return true},
  draw(p,t,dt){if(an>0)an=max(0,an-dt*2.6);const {w,h,top,cw,x0,gy,py,px,pw,rh}=geo;p.tissue(C.wet,t,.3,.5,.22);const xl=x0-cw*.5-9,xr=x0+cw*(b.N-.5)+3,H=gy-24-top-14,hy=top+16;
   // filamenti laterali vivi
   for(const [x,ph] of [[xl,0],[xr,2]]){const P=[];for(let y=top-6;y<=gy+14;y+=14)P.push([x+sin(y*.05+t*1.1+ph)*2.4,y]);p.curve(P,u=>4+sin(u*30-t*4)*.8,C.flesh,{t,b:.02,ph})}
   // la cura scende dall'alto
   const cl=hist.length-ease(an),fy=hy+cl*(H-rh*0)/b.tries-2;for(let y=top-4;y<fy+6;y++)for(let x=xl+4|0;x<xr-3;x++){const e=fy+sin(x*.3+t*2)*2+sin(x*.13-t)*2;if(y<e)p.sh(x,y,.16+(p.n[((y-t*5&127)<<7)+(x*2&127)]-.35)*.8+(e-y<2?.45:0),C.cold)}
   for(let i=hist.length+1;i<=b.tries;i++){const yy=gy-29-(i-.5)*rh;if(yy<fy+8)break;for(let x=xl+5|0;x<xr-3;x+=3)p.dot(x,yy+sin(x*.2+t*1.4+i),C.flesh[2]);for(let j=0;j<b.N;j++)p.blob(x0+cw*j,yy,2.5,2.5,C.flesh,{b:-.25,spec:0,wob:0})}
   for(let i=0;i<hist.length;i++){const q=hist[i],age=hist.length-1-i,y=gy-29-(age+1-.5)*rh-(-ease(an))*rh*1-0;const yy=y;if(yy<top-8)continue;const r=min(rh*.44,cw*.36,9);p.line(xl+3,yy,xr-3,yy,C.flesh[2]);p.line(xl+3,yy+1,xr-3,yy+1,C.flesh[1]);
     for(let j=0;j<b.N;j++){const v=vw(q,i,j);residue(p,x0+cw*j,yy,r,v,t,{b:hyp[j]?.16:.02});if(hyp[j]&&age&&!won)p.dot(x0+cw*j+r,yy-r+1,HOT)}
     // risposta: denti pieni, gocce vuote
     let z=0;for(;z<q.e+q.n;z++){const X=xr+11+(z%3)*11,Y=yy+(q.e+q.n>3?(z<3?-5:5):0);if(z<q.e){for(let a=0;a<8;a++)p.rect(X-4+a*.5,Y-4+a,round(8-a),1,a<1?0xffffffff:a<5?0xffc8e8f8:0xff7fb0cc);p.dot(X,Y+4,RED)}else p.blob(X,Y+1,4.4,4.4,C.cold,{f:a=>1-.15*max(0,-sin(a)),wob:.04,t,b:.18,tex:0})}
     if(!z)p.line(xr+7,yy,xr+11,yy,C.scab[4])}
   // occhi delle ipotesi
   for(let j=0;j<b.N;j++){const X=x0+cw*j,Y=gy-24;if(shown||won?b.un.includes(j):hyp[j]){p.eye(X,Y,5,t,j,sin(t*1.3+j),.2);if(shown||won)for(let a=0;a<20;a++)p.dot(X+cos(a/20*TAU+t)*16,gy+sin(a/20*TAU+t)*16,HOT)}else{p.line(X-5,Y,X+5,Y,C.flesh[3]);p.line(X-3,Y+1,X+3,Y+1,C.flesh[2]);for(let a=-1;a<2;a++)p.dot(X+a*3,Y+2,C.flesh[2])}}
   // sonda in composizione
   p.curve([[xl-4,gy],[xr+4,gy]],u=>15+sin(u*9+t*2),C.gum,{t,b:-.02});for(let j=0;j<b.N;j++){const X=x0+cw*j,bob=sin(t*2+j)*.8;if(j===sel&&!won&&!shown){const s=min(15,cw/2-1);for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]]){p.line(X+a*s,gy+c*s,X+a*(s-5),gy+c*s,WHITE);p.line(X+a*s,gy+c*s,X+a*s,gy+c*(s-5),WHITE)}}residue(p,X,gy+bob,min(12,cw*.4),g[j],t,{b:won?.3:.1})}
   // anello delle basi
   for(let k=0;k<b.K;k++){const X=px+pw*k;if(k<b.K-1)for(let a=0;a<3;a++)p.dot(X+pw*.5-2+a+((t*3|0)%2),py,C.scab[5]);residue(p,X,py+sin(t*1.5+k)*.7,min(11,pw*.36),k,t)}
   p.line(px,py+15,px+pw*(b.K-1),py+15,C.scab[4]);p.line(px,py+12,px,py+15,C.scab[4]);p.line(px+pw*(b.K-1),py+12,px+pw*(b.K-1),py+15,C.scab[4]);const f=1-(t*.25%1);p.rect(px+pw*(b.K-1)*f-1,py+14,3,3,C.bone[4])}}};

VIEW.vene=(b,api)=>{const N=b.W*b.H;let s=L.vene.init(b),geo={},grow=1,drag=false,wake={},fed={},over=false,ended=false,lay=null,lk='',fr=0;
 const cen=c=>[geo.x+(c%b.W+.5)*geo.s,geo.y+(floor(c/b.W)+.5)*geo.s],hit=(x,y)=>{const i=floor((x-geo.x)/geo.s),j=floor((y-geo.y)/geo.s);return i<0||j<0||i>=b.W||j>=b.H?-1:i+j*b.W};
 const cp=a=>({g:a.g.slice(),p:a.p,path:a.path.slice(),fed:a.fed,blood:a.blood});
 const step=c=>{if(!L.vene.can(b,s,c)){return false}api.commit();const r=L.vene.step(b,s,c);grow=0;api.sfx(r.org?'morso':'carne');if(r.org){fed[c]=api.t();api.burst(...cen(c),26,C.organ);api.shake(1.5)}
  for(const a of r.woke){wake[a]=api.t();api.burst(...cen(a),16,C.cold);api.sfx('allarme');api.say('Un anticorpo si è svegliato: il tessuto intorno è di pietra.')}
  if(s.fed===b.orgs.length){for(const o of b.orgs)api.burst(...cen(o),24,C.flesh);api.end(true,`${s.path.length-1} passi, ${s.blood} di sangue avanzato.`,null);return true}
  if(!L.vene.nb(b.W,b.H,s.p).some(k=>L.vene.can(b,s,k))){drag=false;api.stuck(s.blood<=0?'La vena è secca.':'La vena è murata.')}else if(!r.woke.length)api.say(r.org?`Organo nutrito: +${b.val[c]} sangue.`:`Sangue per ${s.blood} ${s.blood===1?'passo':'passi'}.`);return true};
 return{hint:'Trascina la vena dal cuore. Il numero sugli organi è il sangue che restituiscono.',undo:UN(api.lvl),revealMs:4600,
  layout(w,h,top){const z=floor(min((w-10)/b.W,(h-top-6)/b.H,40));geo={s:z,x:floor((w-z*b.W)/2),y:floor(top+(h-top-z*b.H)/2),w,h}},
  status:()=>[['Sangue',s.blood,s.blood<3],['Organi',s.fed+' / '+b.orgs.length]],snap:()=>cp(s),restore(o){s=cp(o);grow=1},busy:()=>over||grow<1,progress:()=>s.fed/b.orgs.length,
  reveal(){s=L.vene.init(b);over=true;let i=1;const go=()=>{if(i<b.sol.length){L.vene.step(b,s,b.sol[i++]);grow=0}else{over=false;ended=true;this.auto=null}};this.auto=go},
  down(x,y){const c=hit(x,y);if(c<0)return;if(c===s.p){drag=true;return}const k=s.path.lastIndexOf(c);if(k>=0){api.undo(s.path.length-1-k);drag=true;return}if(L.vene.can(b,s,c)){step(c);drag=true}else if(s.g[c]===3)api.say('Anticorpo addormentato. Sfioralo e indurirà le otto caselle intorno, se sono libere.');else if(s.g[c]===2)api.say(`Organo: nutrirlo restituisce ${b.val[c]} di sangue.`)},
  move(x,y){if(!drag)return;const c=hit(x,y);if(c<0||c===s.p)return;const [a,e]=cen(c);if(abs(x-a)>geo.s*.44||abs(y-e)>geo.s*.44)return;if(L.vene.nb(b.W,b.H,s.p).includes(c))step(c)},up(){drag=false},
  key(k){const d={ArrowUp:-b.W,ArrowDown:b.W,ArrowLeft:-1,ArrowRight:1}[k];if(!d)return false;const c=s.p+d;if(L.vene.nb(b.W,b.H,s.p).includes(c)&&!step(c))api.sfx('errore');return true},
  draw(p,t,dt){if(grow<1)grow=min(1,grow+dt*(over?10:9));else if(this.auto)this.auto();const {s:z,x:X0,y:Y0}=geo;const main=p,key=s.path.length+'.'+z+'.'+p.w+'.'+p.h;if(!lay||lay.w!==p.w||lay.h!==p.h)lay=new Px(p.w,p.h);if(key!==lk||++fr%5===0){lk=key;p=lay;
   p.tissue(C.wet,t,.2,.5,.3);
   const dan=new Uint8Array(N);for(let c=0;c<N;c++)if(s.g[c]===3)for(const k of L.vene.nb8(b.W,b.H,c))dan[k]=1;
   for(let c=0;c<N;c++){const g=s.g[c],[x,y]=cen(c),ph=c*.77;
    // pavimento: cellule del derma
    if(g!==5&&g!==1)p.blob(x,y,z*.49,z*.49,C.gum,{f:a=>min(1.22,.96/max(abs(cos(a)),abs(sin(a)))),wob:.02,t:t*.5,ph,b:.02,spec:0,tex:.3});
    if(g===0||g===2){if(dan[c]){for(let j=2;j<z-2;j+=2)for(let i=2+(j&2);i<z-2;i+=4)if(sin(t*1.6+c+i*.2)>-.4)p.dot(x-z/2+i,y-z/2+j,C.dim[4])}else p.blob(x+sin(ph+t*.4)*z*.12,y+cos(ph*2+t*.3)*z*.1,z*.09,z*.08,C.flesh,{spec:0,line:0,b:-.12})}
    if(g===1){p.blob(x-z*.1,y+z*.06,z*.36,z*.38,C.bone,{ph,wob:.13,b:-.1});p.blob(x+z*.2,y-z*.16,z*.24,z*.26,C.bone,{ph:ph+2,wob:.12,b:-.04});p.blob(x-z*.08,y+z*.05,z*.09,z*.11,C.gum,{flat:1,spec:0,wob:.1})}
    if(g===5){const w0=wake[c]||0;p.blob(x,y,z*.5,z*.5,C.cold,{f:a=>min(1.2,.95/max(abs(cos(a)),abs(sin(a))))*(1-.1*abs(sin(a*4+ph))),wob:0,b:-.24,ph,tex:.7,spec:0});p.line(x-z*.3,y+z*.22,x+z*.05,y-z*.1,C.cold[4]);p.line(x+z*.05,y-z*.1,x+z*.28,y-z*.28,C.cold[3]);p.line(x+z*.05,y-z*.1,x+z*.2,y+z*.3,C.cold[1])}}
   p=main}p.b.set(lay.b);
   // cuore
   const [hx,hy]=cen(b.st),bt=max(0,sin(t*5))**6*.12;p.blob(hx,hy,z*.46*(1+bt),z*.44*(1+bt),C.flesh,{f:a=>1-.18*max(0,-sin(a))**8,wob:.05,t,b:.05});p.eye(hx,hy,max(3,z*.17|0),t,1,sin(t*.7),cos(t*.5));
   // vena con peristalsi
   const pa=s.path,n=pa.length;for(const out of [1,0])for(let i=0;i<n;i++){const a=cen(pa[i]),pr=i?cen(pa[i-1]):null,nx=i<n-1?cen(pa[i+1]):null,A=pr?[(a[0]+pr[0])/2,(a[1]+pr[1])/2]:a;let B=nx?[(a[0]+nx[0])/2,(a[1]+nx[1])/2]:a;if(i===n-2&&grow<.5){const k=grow*2;B=[lerp(a[0],B[0],k),lerp(a[1],B[1],k)]}if(i===n-1){if(grow<.5&&i)continue;const k=i?(grow-.5)*2:1;B=[lerp(A[0],a[0],k),lerp(A[1],a[1],k)]}
     const P=[];for(let k=0,m=(pr&&nx&&a[0]*2===pr[0]+nx[0]&&a[1]*2===pr[1]+nx[1])||!pr||!nx?1:4;k<=m;k++){const u=k/m,v=1-u;P.push([v*v*A[0]+2*u*v*a[0]+u*u*B[0],v*v*A[1]+2*u*v*a[1]+u*u*B[1]])}if(i||n>1)p.curve(P,u=>z*.17+max(0,sin((i+u)*1.1-t*6))**3*z*.09-(out?0:1.1),C.flesh,{t,ph:3,b:.04,out,line:0})}
   for(let c=0;c<N;c++){const g=s.g[c],[x,y]=cen(c),ph=c*.77;
    if(g===2||g===7){const f=g===7,k=c%3,pu=1+sin(t*(f?5:2)+ph)*.05+(f?.06:0),R=f?C.flesh:[C.organ,C.rose,C.gold][k];p.blob(x,y,z*.44*pu,z*.42*pu,R,{f:k===0?a=>1-.24*max(0,cos(a))**6:k===1?a=>.88+.12*abs(cos(a*1.5)):a=>.95+.07*cos(a*2+.6),t,ph,b:f?.08:.02,wob:.04});if(!f)p.num(b.val[c],x,y+1,0xffffffff);else{p.eye(x,y,max(2,z*.13|0),t,ph,sin(t+ph),0);for(let a=0;a<5;a++){const q=a/5*TAU+ph;p.curve([[x+cos(q)*z*.36,y+sin(q)*z*.36],[x+cos(q+sin(t*2+a)*.3)*z*.55,y+sin(q+sin(t*2+a)*.3)*z*.55]],u=>1.9-u*1.1,C.flesh,{t})}}}
    if(g===3||g===6){const aw=g===6,k=aw?1:.92+sin(t*1.5+ph)*.05,R=aw?C.cold:C.dim;for(const a of [PI/2,-PI/2-.72,-PI/2+.72]){const e=[x+cos(a)*z*.4*k,y+sin(a)*z*.4*k];p.curve([[x,y],e],u=>z*.1,R,{b:aw?.25:.16});if(a<0)p.blob(e[0],e[1],z*.13,z*.13,R,{t,ph:a,b:aw?.3:.22})}if(aw)p.eye(x,y,max(2,z*.13|0),t,ph,0,0,C.cold);else p.line(x-2,y-1,x+2,y-1,C.dim[0])}}
   // testa: bocca di lampreda e sangue residuo
   if(n&&!over&&!ended){const a=cen(s.p),q=n>1?cen(pa[n-2]):a,k=grow,x=lerp(q[0],a[0],k),y=lerp(q[1],a[1],k);if(n>1&&s.g[s.p]!==7){p.blob(x,y,z*.3,z*.3,C.flesh,{t,wob:.08,b:.1})}p.num(s.blood,x,y+1,s.blood<3?0xff8a9cff:0xffffffff);
     if(grow>=1)for(const c of L.vene.nb(b.W,b.H,s.p))if(L.vene.can(b,s,c)){const [e,f]=cen(c),w=sin(t*5)*1.2;p.rect(lerp(x,e,.62)+w*Math.sign(e-x)-1,lerp(y,f,.62)+w*Math.sign(f-y)-1,3,3,C.flesh[5])}}}}};

VIEW.leucociti=(b,api)=>{const N=b.W*b.H;let s=L.leucociti.init(b),pv=s,k=1,turn=0,geo={},d0=null,dead=false,exA=0,auto=null,fuse={};
 const LAW={M:'Macrofago: un passo verso di te lungo la distanza maggiore; se è chiuso prova l’altra direzione.',S:'Specchio: fa la mossa opposta alla tua, se non trova un muro.',D:'Dendritica: ferma finché non ti vede in linea retta, poi scatta di due caselle.'};
 const cen=c=>[geo.x+(c%b.W+.5)*geo.s,geo.y+(floor(c/b.W)+.5)*geo.s],hit=(x,y)=>{const i=floor((x-geo.x)/geo.s),j=floor((y-geo.y)/geo.s);return i<0||j<0||i>=b.W||j>=b.H?-1:i+j*b.W};
 const cls=()=>s.c.filter((_,i)=>s.dead[i]);
 const go=m=>{if(m<4&&L.leucociti.to(b,s.p,m,cls())===s.p){api.sfx('errore');return}api.commit();pv=s;s=L.leucociti.step(b,s,m);turn++;k=0;api.sfx('carne');after()};
 const after=()=>{const P=cen(s.p);if(s.ev?.includes('rec')){api.sfx('mutazione');api.burst(...P,24,C.acid);api.say(s.mask===(1<<b.rec.length)-1?'Hai tutti i recettori. Il capillare si apre.':'Recettore preso.')}
  if(s.ev?.includes('clot')){api.sfx('morso');api.shake(2);s.c.forEach((c,i)=>{if(s.dead[i]&&!pv.dead[i]){api.burst(...cen(c),20,C.scab);fuse[c]=api.t()}});api.say('Due guardiani si sono fusi in un coagulo.')}
  if(auto)return;if(s.over===2){api.burst(...P,60,C.flesh);api.end(true,`Fuga in ${turn} turni su ${b.turns}.`,(b.turns-turn)/(b.turns-b.sol.length+1)*.6+.4);return}
  if(s.over===1){dead=true;api.burst(...P,34,C.cold);api.shake(4);api.sfx('morso');api.stuck('Preso.');return}if(turn>=b.turns){dead=true;api.stuck('Il tempo è finito: la febbre ha chiuso i vasi.')}else if(!s.ev?.length)api.say(b.turns-turn<6?`Restano ${b.turns-turn} turni.`:'Muovi, poi si muovono loro.')};
 return{hint:'Prima i recettori, poi il capillare in alto. Loro si muovono dopo di te.',undo:UN(api.lvl),get revealMs(){return b.sol.length*230+900},
  layout(w,h,top){const z=floor(min((w-8)/b.W,(h-top-6)/b.H,40));geo={s:z,x:floor((w-z*b.W)/2),y:floor(top+(h-top-z*b.H)/2)}},
  status:()=>[['Turni',b.turns-turn,b.turns-turn<6],['Recettori',b.rec.filter((_,i)=>s.mask>>i&1).length+' / '+b.rec.length]],snap:()=>({s,turn}),restore(o){s=pv=o.s;turn=o.turn;dead=false;k=1;api.say('Un passo indietro nel tempo.')},busy:()=>k<1||!!auto?.length,progress:()=>b.rec.filter((_,i)=>s.mask>>i&1).length/(b.rec.length+1),
  tools:()=>[['wait','Attendi',!dead,0]],tool(){if(!dead&&k>=1)go(4)},reveal(){s=pv=L.leucociti.init(b);dead=false;auto=b.sol.slice()},
  down(x,y){d0=[x,y]},up(x,y){if(!d0||dead)return;const dx=x-d0[0],dy=y-d0[1],c=hit(x,y),z=geo.s;if(hypot(dx,dy)>z*.45){go(abs(dx)>abs(dy)?dx>0?1:3:dy>0?2:0);return}const i=s.c.findIndex((e,j)=>e===c&&!s.dead[j]);const m=[0,1,2,3].find(m=>L.leucociti.to(b,s.p,m,[])===c&&c!==s.p);if(i>=0){api.say(LAW[b.kinds[i]]);return}if(c===s.p)go(4);else if(m!==undefined)go(m);else{const px=s.p%b.W,py=floor(s.p/b.W),ex=c%b.W-px,ey=floor(c/b.W)-py;if(c>=0&&(!ex||!ey))go(ex?ex>0?1:3:ey>0?2:0)}},
  key(q){const m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,' ':4,'.':4}[q];if(m===undefined)return false;if(!dead)go(m);return true},
  draw(p,t,dt){if(k<1)k=min(1,k+dt*(auto?5:7));else if(auto?.length){pv=s;s=L.leucociti.step(b,s,auto.shift());k=0;after()}
   const {s:z}=geo,e=ease(k),full=s.mask===(1<<b.rec.length)-1;exA+=((full?1:0)-exA)*min(1,dt*5);p.tissue(C.flesh,t,.36,.5,.3);
   const op=c=>c>=0&&c<N&&!b.w[c];
   // letto del vaso
   for(let c=0;c<N;c++)if(!b.w[c]){const [x,y]=cen(c),X=c%b.W,l=X&&op(c-1),r=X<b.W-1&&op(c+1),u=op(c-b.W),d=op(c+b.W);for(let j=0;j<z;j++)for(let i=0;i<z;i++){const ex=min(l?99:i,r?99:z-1-i),ey=min(u?99:j,d?99:z-1-j);let q=min(ex,ey);if(ex<5&&ey<5)q=5-hypot(5-ex,5-ey);const wx=x-z/2+i|0,wy=y-z/2+j|0,wb=1.4+sin(wx*.35+wy*.3+t*1.7)*.9;if(q<wb)continue;if(q<wb+1.2){p.dot(wx,wy,C.flesh[0]);continue}if(q<wb+3&&(j<z/2&&!u||i<z/2&&!l)){p.sh(wx,wy,.08,C.gum);continue}const n=p.n[((wy*2-(t*9|0)&127)<<7)+(wx+(t*4|0)&127)];p.sh(wx,wy,.24+(n-.5)*.5+(q<wb+2.4?.14:0)+((c%b.W+floor(c/b.W)&1)?.13:0),C.gum)}
     // griglia appena leggibile: globuli alla deriva
     const f=(t*.35+c*.37)%1,yy=y+z*.5-f*z;if((c*7)%3===0&&(u||f<.6))p.blob(x+sin(c+t)*z*.18,yy,z*.09,z*.06,C.flesh,{b:-.12,spec:0,wob:0});if(r){p.dot(x+z/2,y-1,C.gum[5]);p.dot(x+z/2,y+1,C.gum[5])}if(d){p.dot(x-1,y+z/2,C.gum[5]);p.dot(x+1,y+z/2,C.gum[5])}}
   // capillare d'uscita
   {const [x,y]=cen(b.ex);p.blob(x,y,z*.45,z*.42,C.flesh,{t,wob:.07,b:.06});const a=.1+exA*.24+sin(t*3)*.015;p.blob(x,y,z*a,z*a*.95,C.gum,{flat:1,b:-.35,spec:0,wob:.1,t});for(let i=0;i<10;i++){const q=i/10*TAU+t*.2,r0=z*(a+.02),r1=z*.38;p.line(x+cos(q)*r0,y+sin(q)*r0,x+cos(q)*r1,y+sin(q)*r1,C.flesh[full?5:1])}if(full)for(let i=0;i<5;i++){const q=(t*.8+i/5)%1;p.dot(x+cos(i*2.4+t)*z*.5*(1-q),y+sin(i*2.4+t)*z*.5*(1-q),C.acid[5])}}
   b.rec.forEach((c,i)=>{if(s.mask>>i&1)return;const [x,y0]=cen(c),y=y0+sin(t*2.4+i)*1.5;for(let a=0;a<14;a++){const q=a/14*TAU+t*.5,r=z*(.4+.03*sin(t*4+a));p.sh(x+cos(q)*r,y+sin(q)*r,.5,C.acid)}p.curve([[x,y+z*.3],[x,y]],()=>z*.075,C.acid,{b:.2});for(const m of [-1,1]){p.curve([[x,y],[x+m*z*.2,y-z*.18]],()=>z*.075,C.acid,{b:.2});p.blob(x+m*z*.22,y-z*.22,z*.11,z*.11,C.acid,{b:.3,t})}});
   const pos=(a,c)=>{const A=cen(a),B=cen(c);return[lerp(A[0],B[0],e),lerp(A[1],B[1],e)]},[qx,qy]=pos(pv.p,s.p);
   // coaguli
   s.c.forEach((c,i)=>{if(!s.dead[i]||!(pv.dead[i]||k>=1))return;const [x,y]=cen(c);p.blob(x,y,z*.47,z*.45,C.scab,{ph:c,wob:.12,tex:.8,spec:0,b:-.04});for(let a=0;a<6;a++){const q=a*1.05+c;p.line(x-cos(q)*z*.4,y-sin(q)*z*.36,x+cos(q+.7)*z*.4,y+sin(q+.7)*z*.36,C.scab[a&1?5:3])}});
   // parassita
   if(!dead||s.over!==1||k<.7){const mv=1-abs(e*2-1),dx=cen(s.p)[0]-cen(pv.p)[0],dy=cen(s.p)[1]-cen(pv.p)[1];for(let a=0;a<7;a++){const q=a/7*TAU+sin(t*1.7+a)*.35,l=z*(.44+.07*sin(t*3+a*2));p.curve([[qx+cos(q)*z*.15,qy+sin(q)*z*.15],[qx+cos(q+.25*sin(t*4+a))*l*.7-dx*mv*.15,qy+sin(q+.25*sin(t*4+a))*l*.7-dy*mv*.15],[qx+cos(q+.6*sin(t*3+a))*l-dx*mv*.3,qy+sin(q+.6*sin(t*3+a))*l-dy*mv*.3]],u=>1.9-u*1.1,C.flesh,{b:.12,t})}p.blob(qx,qy,z*.27*(1+mv*.15),z*.27*(1-mv*.1),C.flesh,{t,wob:.08,b:.12});p.eye(qx,qy,max(3,z*.13|0),t,3,Math.sign(dx)||sin(t*.8),Math.sign(dy)||cos(t*.6))}
   s.c.forEach((c,i)=>{if(s.dead[i]&&(pv.dead[i]||k>=1))return;const [x,y]=pos(pv.c[i],c),K=b.kinds[i],lx=Math.sign(qx-x),ly=Math.sign(qy-y);
    if(K==='M'){p.blob(x,y,z*.52,z*.49,C.serum,{f:a=>.86+.16*sin(a*4+t*1.3+i)*sin(a*3-t),wob:.05,t,b:.02,ph:i});p.blob(x-z*.04,y+z*.05,z*.23,z*.19,C.rad,{f:a=>1-.5*max(0,-sin(a+.4))**3,wob:.04,t,b:-.1});for(let a=0;a<4;a++)p.dot(x+cos(a*1.6+t*.5)*z*.3,y+sin(a*1.6+t*.5)*z*.28,C.serum[6]);p.eye(x+lx*z*.1,y-z*.14,max(2,z*.1|0),t,i,lx,ly,C.acid)}
    else if(K==='S'){for(const m of [-1,1])p.blob(x+m*z*.18,y,z*.28,z*.4,C.blue,{wob:.04,t:t*m,ph:1,b:.04});for(let j=-z*.34;j<z*.34;j+=2)p.dot(x,y+j,C.blue[6]);for(const m of [-1,1])p.eye(x+m*z*.18,y-1,max(2,z*.1|0),t,5,-lx,-ly,C.cold)}
    else{const al=(c%b.W===s.p%b.W||floor(c/b.W)===floor(s.p/b.W));for(let a=0;a<8;a++){const q=a/8*TAU+PI/8,l=z*(.44+.05*sin(t*(al?9:1.5)+a*2));p.curve([[x,y],[x+cos(q)*l*.6,y+sin(q)*l*.6],[x+cos(q+.22*sin(t+a))*l,y+sin(q+.22*sin(t+a))*l]],u=>z*.075*(1.15-u),C.gold,{b:.05})}p.blob(x,y,z*.2,z*.2,C.gold,{t,b:.05});p.eye(x,y,max(3,z*.12|0),t,i,lx,ly,C.organ)}})}}};

VIEW.focolaio=(b,api)=>{const N=b.W*b.H;let pick=[],tried=[],left=b.tries,run=null,wt=0,wi=-1,st=new Int8Array(N),when=new Int8Array(N).fill(-1),born={},geo={},cur=b.al[b.al.length>>1],kb=false,shown=false,best=0;
 const cen=c=>{const y=floor(c/b.W);return[geo.x+(c%b.W+(y&1)*.5+.5)*geo.s,geo.y+(y*.866+.56)*geo.s]};
 const hit=(x,y)=>{let r=-1,d=geo.s*.55;for(const c of b.al){const [a,e]=cen(c),q=hypot(a-x,e-y);if(q<d){d=q;r=c}}return r},clear=()=>{run=null;st.fill(0);when.fill(-1);wi=-1};
 const toggle=c=>{if(run&&run.done&&!shown){clear();api.say('Riprova: posa le spore altrove.')}if(run)return;const i=pick.indexOf(c);if(i>=0)pick.splice(i,1);else{if(pick.length>=b.k)pick.shift();pick.push(c)}api.sfx('goccia')};
 const go=()=>{if(run&&!run.done||pick.length<b.k)return;clear();run=L.focolaio.run(b,pick);wi=-1;wt=0;if(!shown){left--;tried.push(pick.slice())}api.say('L’infezione si propaga.');api.sfx('spore')};
 const end=()=>{run.done=true;best=max(best,run.n/b.al.length);if(shown){api.say('Questa sequenza fa cadere tutto.');return}if(run.win){for(const c of b.al)api.burst(...cen(c),7,C.flesh);api.end(true,`${b.al.length} cellule in ${run.waves.length} ondate.`,left/(b.tries-1||1));return}
  const sc=run.st.reduce((n,v)=>n+(v===2),0);if(left<=0)api.end(false,`Cadute ${run.n} cellule su ${b.al.length}. Le altre hanno imparato a riconoscerti.`);else{api.sfx('errore');api.say(`Cadute ${run.n} su ${b.al.length}${sc?`, ${sc} ${sc===1?'cicatrice':'cicatrici'}`:''}. Studia le ondate, poi tocca per riprovare.`)}};
 return{hint:b.k===1?'Una sola spora. Trova la cellula che fa cadere tutte le altre.':`Posa ${b.k} spore, poi liberale. Tutto deve cadere.`,get revealMs(){return 900+b.waves*300},
  layout(w,h,top){const z=floor(min((w-8)/(b.W+.5),(h-top-6)/((b.H-1)*.866+1.12),42));geo={s:z,x:floor((w-z*(b.W+.5))/2),y:floor(top+(h-top-z*((b.H-1)*.866+1.12))/2)}},
  status:()=>[['Tentativi',left,left<2],['Spore',(b.k-pick.length)+' / '+b.k],['Cadute',(run?st.reduce((n,v)=>n+(v===1),0):0)+' / '+b.al.length]],busy:()=>!!run&&!run.done,progress:()=>best,
  tools:()=>run?.done&&!shown?[['again','Riprova',true,true]]:[['go','Libera le spore',pick.length===b.k&&!run,true]],tool(q){if(q==='go')go();if(q==='again'){clear();pick=[];api.say('Posa di nuovo le spore. I segni ricordano i tentativi falliti.')}},_seed(q){pick=q.slice()},reveal(){clear();shown=true;pick=b.sol.slice();go()},
  down(x,y){kb=false;const c=hit(x,y);if(c>=0){toggle(c);cur=c}},
  key(q){const y=floor(cur/b.W),x=cur%b.W,m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[q];if(m){kb=true;let X=x+m[0],Y=y+m[1];while(X>=0&&Y>=0&&X<b.W&&Y<b.H){if(b.t[X+Y*b.W]){cur=X+Y*b.W;break}X+=m[0];Y+=m[1]}return true}if(q===' '){toggle(cur);return true}if(q==='Enter'){if(run?.done){clear();pick=[]}else go();return true}return false},
  draw(p,t,dt){const {s:z}=geo;if(run&&!run.done){wt+=dt;if(wt>(wi<0?.25:max(.14,.34-wi*.012))){wt=0;wi++;const w=run.waves[wi];if(!w)end();else{for(const c of w.f){st[c]=1;when[c]=wi;born[c]=t;api.burst(...cen(c),6,C.flesh,.7)}for(const c of w.s){st[c]=2;born[c]=t;api.burst(...cen(c),5,C.bone,.6)}api.sfx(w.s.length?'errore':wi%2?'goccia':'carne');api.shake(.4+w.f.length*.15)}}}
   p.tissue(C.wet,t,.2,.5,.3);
   for(const c of b.al)if(st[c]===1){const [x,y]=cen(c);p.blob(x,y,z*.62,z*.6,C.flesh,{b:-.16,flat:1,t,ph:c,tex:.9,line:0,spec:0,wob:.05})}
   for(const c of b.al){const [x,y]=cen(c),a=st[c],k=b.t[c],ph=c*1.3,gr=a?clamp((t-(born[c]??-9))*4.5+(api.rm?1:0)):0,hx=q=>min(1.13,.87/cos(((q+PI/6+TAU)%(PI/3))-PI/6));
     if(a===1){const pop=1+sin(gr*PI)*.18;p.blob(x,y,z*.47*pop,z*.47*pop,C.flesh,{f:q=>.9+.1*sin(q*4+t*1.6+ph)*sin(q*3-ph),wob:.06,t,ph,b:-.1+(1-gr)*.45,tex:.75});for(const j of b.nb[c])if(st[j]!==1&&gr>.5){const [u,v]=cen(j),f=.34+.12*sin(t*3+j);p.curve([[lerp(x,u,.38),lerp(y,v,.38)],[lerp(x,u,.38+f*.5)+sin(t*4+c)*1.5,lerp(y,v,.38+f*.5)],[lerp(x,u,.38+f),lerp(y,v,.38+f)+cos(t*3+j)*1.5]],q=>2-q*1.3,C.flesh,{t,b:.08})}}
     else if(a===2){p.blob(x,y,z*.48,z*.48,C.scab,{f:hx,wob:.03,ph,tex:.8,spec:0,b:-.02});for(let i=-2;i<3;i++)p.line(x-z*.25,y+i*z*.12-2,x+z*.25,y+i*z*.12+2,C.scab[i&1?5:2])}
     else{const R=k===2?C.acid:k===3?C.bone:C.cold,br=1+sin(t*1.6+ph)*.02;p.blob(x,y,z*.49*br,z*.49*br,R,{f:hx,wob:.025,t:t*.6,ph,b:-.2,tex:.35,spec:0});if(k===2){for(const m of [-1,1])p.blob(x+m*z*.13+sin(t*2+ph)*.6,y+z*.02,z*.24,z*.3,R,{t,ph:ph+m,b:.02,wob:.07})}else if(k===3){p.blob(x,y,z*.36,z*.36,R,{f:q=>.78+.24*cos(q*6+t*.6),t,ph,b:0,wob:.02})}else p.blob(x+sin(ph+t*.7)*.8,y+cos(ph+t*.6)*.8,z*.29,z*.28,R,{t,ph,b:-.04,wob:.06})}}
   for(const c of b.al){const [x,y]=cen(c),a=st[c],sel=pick.includes(c);if(a===1){if(when[c]>=0&&run?.done)p.num(when[c],x,y,when[c]?0xffb8d8ff:HOT);else p.eye(x,y,max(2,z*.13|0),t,c,sin(t+c),cos(t*.8+c))}else if(!a){if(!sel)p.num(b.r[c],x,y+1,0xffffffff)}
     if(sel&&!a){for(let i=0;i<9;i++){const q=i/9*TAU+t*.4;p.curve([[x+cos(q)*z*.15,y+sin(q)*z*.15],[x+cos(q+.3*sin(t*3+i))*z*.46,y+sin(q+.3*sin(t*3+i))*z*.46]],u=>1.8-u,C.flesh,{b:.15})}p.blob(x,y,z*.25,z*.25,C.flesh,{t,wob:.08,b:.12});p.eye(x,y,max(3,z*.13|0),t,c,0,1)}
     else if(sel||tried.some(q=>q.includes(c))&&!run){p.rect(x-z*.3,y+z*.26,3,3,RED);p.rect(x+z*.3-3,y+z*.26,3,3,RED)}
     if(kb&&c===cur)for(let i=0;i<24;i++){const q=i/24*TAU+t;p.dot(x+cos(q)*z*.47,y+sin(q)*z*.47,WHITE)}}}}};

VIEW.proteina=(b,api)=>{const S=b.S,P=L.proteina.perms(S);let s=b.start,left=b.moves,used=0,an=null,geo={},g0=null,sel=0,kb=false,auto=null,fl=0;
 const ang=i=>-PI/2+i/S*TAU,rad=r=>geo.r[r],good=()=>{let n=0;for(let i=0;i<3*S;i++)n+=s[i]===b.goal[i];return n};
 const go=m=>{if(an)return;if(!auto)api.commit();an={m,from:s,k:0};if(!auto){left--;used++}api.sfx(P[m].ring!==undefined?'carne':'goccia')};
 const land=()=>{s=L.proteina.ap(s,P[an.m].p);an=null;const n=good();if(auto)return;if(s===b.goal){fl=1;for(let i=0;i<3*S;i++){const r=i/S|0,a=ang(i%S);api.burst(geo.cx+cos(a)*rad(r),geo.cy+sin(a)*rad(r),9,BASES[+s[i]][0])}api.end(true,`Ripiegata in ${used} mosse. La via più breve era ${b.opt}.`,left/(b.moves-b.opt||1)*.4+.6);return}
  if(left<=0)api.stuck('Le mosse sono finite.');else api.say(`${n} residui su ${3*S} al loro posto.`)};
 return{hint:'Gira gli anelli in cerchio, fai scorrere i diametri verso il centro.',undo:UN(api.lvl),get revealMs(){return b.sol.length*520+1200},
  layout(w,h,top){const R=min((w/2-3)/1.06,((h-top)/2-3)/1.06,175);geo={cx:round(w/2),cy:round(top+(h-top)/2),R,r:[R*.31,R*.535,R*.76],so:R*.93,q:min(R*.112,R*.31*PI/S*.95)};const pol=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x+.5-geo.cx,dy=y+.5-geo.cy,d=hypot(dx,dy);for(let r=0;r<3;r++)if(abs(d-geo.r[r])<geo.q*.3+3)pol.push([x,y,atan2(dy,dx),d-geo.r[r],r])}geo.pol=pol},
  status:()=>[['Mosse',left,left<2],['A posto',good()+' / '+3*S]],snap:()=>({s,left,used}),restore(o){({s,left,used}=o)},busy:()=>!!an||!!auto?.length,progress:()=>max(0,(good()/(3*S)-.4)/.6),
  reveal(){s=b.start;auto=b.sol.slice()},
  down(x,y){kb=false;const dx=x-geo.cx,dy=y-geo.cy,d=hypot(dx,dy),a=atan2(dy,dx),i=((round((a+PI/2)/TAU*S)%S)+S)%S;let r=0;for(let q=1;q<3;q++)if(abs(d-rad(q))<abs(d-rad(r)))r=q;g0=d>geo.R*1.02||d<geo.r[0]*.45?null:{x,y,r,i,a}},
  move(x,y){if(!g0)return;const dx=x-g0.x,dy=y-g0.y;if(hypot(dx,dy)<geo.R*.13)return;const ra=dx*cos(g0.a)+dy*sin(g0.a),ta=-dx*sin(g0.a)+dy*cos(g0.a);if(left<=0){api.sfx('errore');g0=null;return}if(abs(ta)>abs(ra)){sel=g0.r;go(g0.r*2+(ta>0?0:1))}else{const inw=ra<0,ax=g0.i%(S/2),fst=g0.i<S/2;sel=3+ax;go(6+ax*2+(inw===fst?0:1))}g0=null},up(){g0=null},
  key(k){const n=3+S/2;kb=true;if(k==='ArrowUp')sel=(sel+1)%n;else if(k==='ArrowDown')sel=(sel+n-1)%n;else if(k==='ArrowRight'||k==='ArrowLeft'){if(left>0)go(sel<3?sel*2+(k==='ArrowRight'?0:1):6+(sel-3)*2+(k==='ArrowRight'?0:1))}else return false;return true},
  draw(p,t,dt){if(an){an.k+=dt*(auto?3:5);if(an.k>=1)land()}else if(auto?.length)go(auto.shift());const {cx,cy,R,q}=geo,e=an?ease(clamp(an.k)):0,mv=an&&P[an.m],w=p.w,h=p.h;p.tissue(C.wet,t,.22,.5,.25);
   // cavità
   p.blob(cx,cy,R*.985,R*.985,C.gum,{wob:.008,t:t*.6,flat:1,b:-.3,tex:.35,spec:0});
   const WB=[0,1,2].map(r=>Float32Array.from({length:256},(_,i)=>{const a=i/256*TAU-PI;return sin(a*S+t*1.5+r)*1.2+sin(a*3-t+r*2)*.6})),RO=[0,1,2].map(r=>mv&&mv.ring===r?mv.d*e*TAU/S:0),ON=[0,1,2].map(r=>(kb&&sel===r)||(g0&&g0.r===r));
   for(const [x,y,a,o,r] of geo.pol){const d=o-WB[r][((a+PI)/TAU*256|0)&255],th=q*.27+(ON[r]?1.3:0)+sin(a*S*2-t*3+r*2)*.5,k=d/th;if(k>1||k<-1)continue;if(abs(k)>1-1/th){p.dot(x,y,C.flesh[0]);continue}const nl=-(cos(a)*.5+sin(a)*.66)*k,u=((a-RO[r]+9)*rad(r)*2|0)&127;p.sh(x,y,.22+nl*.5+sqrt(1-k*k)*.2+(p.n[((d*4|0)+r*40+64&127)<<7|u]-.5)*.7+(ON[r]?.18:0),C.flesh)}
   if(kb&&sel>2)for(const m of [0,S/2]){const a=ang(sel-3+m);for(let d=R*.1;d<R*.86;d+=3)p.dot(cx+cos(a)*d,cy+sin(a)*d,WHITE)}
   for(let i=0;i<S;i++){const a=ang(i),c=b.soc[i],ok=[0,1,2].map(r=>s[r*S+i]==c),x=cx+cos(a)*geo.so,y=cy+sin(a)*geo.so;p.blob(x,y,q*1.12,q*1.12,C.scab,{t,ph:i,wob:.06,b:-.05});residue(p,x,y,q*.8,c,t,{b:-.02,spec:0});
     // legami: ponte luminoso tra residui giusti
     let a0=geo.so-q;for(let r=2;r>=0;r--){if(!ok[r]||an)break;const a1=rad(r)+q*.6,R2=BASES[c][0];for(let d=a1;d<a0;d++){const o=sin(d*.9-t*6)*1.6;p.dot(cx+cos(a)*d-sin(a)*o,cy+sin(a)*d+cos(a)*o,R2[5]);p.dot(cx+cos(a)*d+sin(a)*o,cy+sin(a)*d-cos(a)*o,R2[4])}a0=rad(r)-q*.6}}
   for(let i=0;i<3*S;i++){const r=i/S|0,j=i%S;let a=ang(j),d=rad(r),z=1;if(mv){if(mv.ring===r)a+=mv.d*e*TAU/S;else if(mv.ring===undefined){const k=mv.ln.indexOf(i);if(k>=0){const n=k+mv.d,sg=k<3?1:-1,A=[rad(2),rad(1),rad(0),-rad(0),-rad(1),-rad(2)],a0=ang(mv.axis);a=a0;if(n<0||n>5){const u=e<.5?A[k]*(1+e*.5):A[(n+6)%6]*(1+(1-e)*.5);d=u;z=abs(e*2-1)}else d=lerp(A[k],A[n],e)}}}
     if(z>.15)residue(p,cx+cos(a)*d,cy+sin(a)*d,q*z,+s[i],t,{b:s[i]===b.goal[i]&&!an?.14:0})}
   // nucleo
   p.blob(cx,cy,R*.14,R*.14,C.flesh,{t,wob:.09,b:fl?.35:.02});p.eye(cx,cy,max(3,R*.05|0),t,2,sin(t*.7),cos(t*.9))}}};

VIEW.mitosi=(b,api)=>{const COL=[C.gold,C.rad,C.acid,C.rose,C.blue,C.bone,C.serum];let s=L.mitosi.init(b),geo={},sel=-1,d0=null,gh=null,an=null,shown=false,auto=null,lost=-1,safe=-1;
 const cen=c=>[geo.x+(c%b.W+.5)*geo.s,geo.y+(floor(c/b.W)+.5)*geo.s],hit=(x,y)=>{const i=floor((x-geo.x)/geo.s),j=floor((y-geo.y)/geo.s);return i<0||j<0||i>=b.W||j>=b.H?-1:i+j*b.W};
 // colori: due colonie vicine all'inizio non condividono la tinta
 const tint=(()=>{const f=b.cols.map((c,i)=>b.sol[i].reduce((q,d)=>L.mitosi.dbl(b.W,b.H,q,d),c.start)),near=(i,j)=>f[i].some(x=>f[j].some(y=>L.vene.dist(b.W,x,y)<2))||b.cols[i].start.some(x=>b.cols[j].start.some(y=>L.vene.dist(b.W,x,y)<4)),o=[];b.cols.forEach((_,i)=>{const n=Array(7).fill(0);o.forEach((k,j)=>{n[k]+=near(i,j)?10:1});o.push(n.indexOf(min(...n)))});return o})();
 const go=(i,d)=>{if(!L.mitosi.can(b,s,i,d)){api.sfx('errore');api.say('Da quel lato non c’è spazio per una copia intera.');return}if(!auto)api.commit();const nw=L.mitosi.step(b,s,i,d);an={nw:new Set(nw),d,k:0};api.sfx('carne');for(const c of nw)api.burst(...cen(c),3,COL[tint[i]],.6);if(auto)return;
  if(L.mitosi.full(b,s)){for(let c=0;c<b.W*b.H;c++)if(b.org[c])api.burst(...cen(c),6,COL[tint[s.own[c]]]);api.end(true,`Organo riempito in ${s.n} divisioni.`,null);return}
  lost=L.mitosi.lost(b,s);if(lost>=0){api.shake(3);api.stuck('La cura ha raggiunto una riga ancora vuota.');return}
  if(!b.cols.some((_,i)=>[0,1,2,3].some(d=>L.mitosi.can(b,s,i,d)))){api.stuck('Nessuna colonia può più dividersi.');return}const nx=Math.min(...b.dead.filter(v=>v>s.n));api.say(nx<99?`La cura avanza tra ${nx-s.n} ${nx-s.n===1?'divisione':'divisioni'}.`:'')};
 const dir=(x,y)=>{const dx=x-d0[0],dy=y-d0[1];return hypot(dx,dy)<geo.s*.45?-1:abs(dx)>abs(dy)?dx>0?1:3:dy>0?2:0};
 return{hint:'Trascina una colonia: raddoppia da quel lato. Riempi tutto, esattamente.',undo:lv(api.lvl,[12,11,10,9,8,8,7,6,6,5]),get revealMs(){return b.order.length*300+900},
  layout(w,h,top){const z=floor(min((w-24)/(b.W+.6),(h-top-8)/b.H,40));geo={s:z,x:floor((w-z*b.W)/2+8),y:floor(top+(h-top-z*b.H)/2)}},
  status:()=>[['Divisioni',s.n],['Vuoti',b.area-s.own.reduce((n,v)=>n+(v>=0),0)],['Colonie',b.cols.length]],snap:()=>({own:s.own.slice(),s:s.s.slice(),n:s.n}),restore(o){s={own:o.own.slice(),s:o.s.slice(),n:o.n};an=null;lost=-1;api.say('Divisione annullata.')},busy:()=>!!an||!!auto?.length,progress:()=>s.own.reduce((n,v)=>n+(v>=0),0)/b.area,
  _go:go,reveal(){s=L.mitosi.init(b);lost=-1;auto=b.order.slice()},
  down(x,y){const c=hit(x,y);d0=null;gh=null;if(c>=0&&s.own[c]>=0){sel=s.own[c];d0=[x,y];api.sfx('click')}},
  move(x,y){if(!d0)return;const d=dir(x,y);gh=d<0?null:{d,v:L.mitosi.dbl(b.W,b.H,s.s[sel],d)}},cancel(){d0=gh=null},up(x,y){if(d0){const d=dir(x,y);if(d>=0&&lost<0)go(sel,d)}d0=gh=null},
  key(k){const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[k];if(d!==undefined){if(sel<0)sel=0;if(lost<0)go(sel,d);return true}if(k==='Tab'||k==='e'||k==='q'){sel=(sel+(k==='q'?b.cols.length-1:1))%b.cols.length;return true}return false},
  draw(p,t,dt){if(an){an.k+=dt*(auto?5:4.5);if(an.k>=1)an=null}else if(auto?.length)go(...auto.shift());const {s:z,x:X,y:Y}=geo,{W,H}=b;p.tissue(C.flesh,t,.34,.5,.3);const org=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&b.org[x+y*W];
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!org(x,y))continue;const c=x+y*W,own=s.own[c],cu=s.n>=b.dead[y],l=org(x-1,y),r=org(x+1,y),u=org(x,y-1),d=org(x,y+1),bx=X+x*z,by=Y+y*z;
     // cavità umida
     for(let j=0;j<z;j++)for(let i=0;i<z;i++){const wx=bx+i,wy=by+j,wb=1+sin(wx*.4+wy*.3+t*1.5)*.8,q=min(l?99:i,r?99:z-1-i,u?99:j,d?99:z-1-j);if(q<wb)continue;if(q<wb+1){p.dot(wx,wy,C.flesh[0]);continue}if(cu&&own<0){p.sh(wx,wy,.3+(p.n[((wy*3+(t*8|0)&127)<<7)+(wx*3&127)]-.5)*1.1,C.cold);continue}const e=min(i,j),grid=(i===0||j===0)&&((i+j)&3)===0;p.sh(wx,wy,grid?.62:(!u&&j<5||!l&&i<4)?.06:.25+(p.n[((wy*2&127)<<7)+(wx*2+(t*2|0)&127)]-.5)*.5,C.gum)}}
   // colonie: massa continua, contorno solo verso l'esterno
   for(let c=0;c<W*H;c++){const o=s.own[c];if(o<0)continue;const x=c%W,y=floor(c/W),nw=an?.nw.has(c),sm=(i,j)=>x+i>=0&&x+i<W&&y+j>=0&&y+j<H&&s.own[c+i+j*W]===o&&(!an||an.nw.has(c+i+j*W)===!!nw||an.k>.8),l=sm(-1,0),r=sm(1,0),u=sm(0,-1),d=sm(0,1),R=COL[tint[o]],e=nw?ease(clamp(an.k)):1,[dx,dy]=nw?L.leucociti.D[an.d]:[0,0],bx=X+x*z-dx*z*(1-e),by=Y+y*z-dy*z*(1-e),pul=sin(t*2.2+o)*.05,rr=z*.34,on=o===sel;
     for(let j=0;j<z;j++)for(let i=0;i<z;i++){const L0=l?99:i,R0=r?99:z-1-i,U0=u?99:j,D0=d?99:z-1-j,hx=min(L0,R0),vy=min(U0,D0);let q=min(hx,vy)-1;if(hx<rr&&vy<rr)q=min(q,rr-1-hypot(rr-hx,rr-vy));const wx=bx+i|0,wy=by+j|0;q+=sin(wx*.5+wy*.4+t*2.4+o)*.45;if(q<0)continue;if(q<1.1){p.dot(wx,wy,on&&!shown?0xffe8f4ff:R[0]);continue}let v=.36+pul+(p.n[((wy*3+(t*4|0)+o*17&127)<<7)+(wx*3+o*31&127)]-.5)*.55;if(q<4)v+=((U0<5?1:0)+(L0<5?.7:0)-(D0<5?1.1:0)-(R0<5?.6:0))*.2;if(nw)v+=(1-e)*.4;p.sh(wx,wy,v,R)}}
   // occhio al centro delle cellule originarie
   b.cols.forEach((c,i)=>{for(const q of c.start){const [x,y]=cen(q);p.eye(x,y,max(3,z*.17|0),t,i,sin(t*.8+i),cos(t*.6+i),i===sel?C.bone:C.gold)}});
   // anteprima della copia
   if(gh&&sel>=0){const ok=!!L.mitosi.can(b,s,sel,gh.d),D=L.leucociti.D[gh.d],xs=s.s[sel].map(c=>c%W),ys=s.s[sel].map(c=>floor(c/W)),ox=D[0]*(max(...xs)-min(...xs)+1),oy=D[1]*(max(...ys)-min(...ys)+1),R=COL[tint[sel]];for(const c of s.s[sel]){const x=c%W+ox,y=floor(c/W)+oy;for(let j=1;j<z-1;j++)for(let i=1;i<z-1;i++)if((i+j+(t*8|0))%4===0||i<3||j<3||i>z-4||j>z-4)p.dot(X+x*z+i,Y+y*z+j,ok?R[5]:0xff3a28d0)}}
   // scadenze e fronte della cura
   const show=b.dead[0]<b.total+4,cx=X-13;if(show)for(let y=0;y<H;y++){let any=false,emp=false;for(let x=0;x<W;x++)if(b.org[x+y*W]){any=true;if(s.own[x+y*W]<0)emp=true}if(!any)continue;const left=b.dead[y]-s.n,yy=Y+(y+.5)*z;if(left<=0){p.blob(cx,yy,8,z*.42,C.cold,{t,ph:y,wob:.08,b:-.05});if(emp){p.line(cx-3,yy-3,cx+3,yy+3,RED);p.line(cx-3,yy+3,cx+3,yy-3,RED);p.line(cx-2,yy-3,cx+4,yy+3,RED)}}else if(!emp){p.blob(cx,yy,3,3,C.flesh,{t,b:.1})}else p.num(b.dead[y],cx,yy,left<=2?(sin(t*8)>0?0xff6a5aff:0xffc8c8ff):left<=5?0xff70c8ff:0xffb8c8d0)}}}};

return{list:Object.fromEntries(Object.entries(LIST).map(([k,v])=>[k,{n:v.n,d:v.d,how:v.how}])),start,stop,_L:L,get _s(){return cur}}})();
if(typeof module!=='undefined')module.exports=Games;
globalThis.Games=Games;
