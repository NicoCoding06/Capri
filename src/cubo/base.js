/* ================= CUBO: regole =================
   Un blocco di dadi [x,y,z]; ogni casella ha posizione (coordinate centrate, passo 2) e faccia. Stato = un numero per casella: colore (0-5), +8 se è una stella.
   Niente schermo qui dentro: lo usano il gioco (cubo.js) e la taratura dei traguardi. */
function cuboModello(L){
  const d=L.d,K=L.k||3,S=[],ix=new Map(),key=(p,m,s)=>p.join()+'|'+m+s,facce=[[],[],[],[],[],[]],file=[];
  for(let m=0;m<3;m++)for(const s of [-1,1]){const u=(m+1)%3,v=(m+2)%3,F=facce[m*2+(s>0?1:0)];
    for(let i=0;i<d[u];i++)for(let j=0;j<d[v];j++){const p=[0,0,0];p[m]=s*(d[m]-1);p[u]=2*i-d[u]+1;p[v]=2*j-d[v]+1;ix.set(key(p,m,s),S.length);F.push(S.length);S.push({p,m,s});}
    const q=(i,j)=>F[i*d[v]+j];
    if(d[v]>2)for(let i=0;i<d[u];i++)file.push(Array.from({length:d[v]},(_,j)=>q(i,j)));
    if(d[u]>2)for(let j=0;j<d[v];j++)file.push(Array.from({length:d[u]},(_,i)=>q(i,j)));}
  const passo=a=>d[(a+1)%3]===d[(a+2)%3]?1:2; /* gli strati non quadrati fanno solo mezzo giro */
  const gira=(q,a,n)=>{q=q.slice();const b=(a+1)%3,c=(a+2)%3;for(;n>0;n--)[q[b],q[c]]=[-q[c],q[b]];return q;};
  const strato=(p,a)=>(p[a]+d[a]-1)/2;
  const manda=(x,a,n)=>{const e=[0,0,0];e[x.m]=x.s;const f=gira(e,a,n),m=f.findIndex(Boolean);return ix.get(key(gira(x.p,a,n),m,f[m]));};
  /* strati che girano insieme a (a,i): [[strato,verso]…], null se è bloccato */
  const insieme=(a,i)=>{if((L.f||[]).some(f=>f[0]===a&&f[1]===i))return null;
    const g=(L.l||[]).find(l=>l[0]===a&&l[1].some(x=>x[0]===i));if(!g)return [[i,1]];const s=g[1].find(x=>x[0]===i)[1];return g[1].map(x=>[x[0],x[1]*s]);};
  const perm=new Map();
  function permuta(a,i,k){const id=a+','+i+','+k;let P=perm.get(id);if(P)return P;const g=insieme(a,i),n=passo(a);P=Int16Array.from(S,(_,q)=>q);
    S.forEach((x,q)=>{const y=g.find(z=>z[0]===strato(x.p,a));if(y)P[manda(x,a,n===2?2:(k*y[1]+4)%4)]=q;});perm.set(id,P);return P;}
  const muovi=(st,m)=>{const P=permuta(m[0],m[1],m[2]),r=new st.constructor(st.length);for(let q=0;q<r.length;q++)r[q]=st[P[q]];return r;};
  const mosse=[];for(let a=0;a<3;a++)for(let i=0;i<d[a];i++){const g=insieme(a,i);if(!g||g.some(x=>x[0]<i))continue;for(const k of passo(a)===2?[1]:[1,-1])mosse.push([a,i,k]);}
  /* combinazioni: L.k (3 o 4) o più caselle uguali di seguito sulla stessa faccia */
  function trova(st){let r=null;for(const f of file)for(let i=0;i<=f.length-K;){const c=st[f[i]]&7;let j=i+1;while(j<f.length&&(st[f[j]]&7)===c)j++;if(j-i>=K)(r||(r=[])).push(f.slice(i,j));i=j;}return r;}
  const VAL=K===3?[0,0,0,30,60,100]:[0,0,0,0,50,100];
  /* valore, caselle da ricolorare e nuove stelle (una in più del necessario, o due file che si incrociano). Una stella dentro una combinazione prende tutta la faccia */
  function conta(st,g){let punti=0;const via=new Set(),st2=[];for(const r of g){punti+=VAL[r.length]||100;if(r.length>K)st2.push(r[1]);for(const q of r){if(via.has(q))st2.push(q);via.add(q);}}
    let nova=0;for(const q of [...via])if(st[q]&8){nova++;for(const z of facce[S[q].m*2+(S[q].s>0?1:0)])if(!via.has(z)){via.add(z);punti+=10;}}
    return {punti,via,stelle:st2,nova};}
  const cambia=(st,c,rnd)=>{for(const q of c.via){const v=st[q]&7;let n=rnd()*(L.c-1)|0;if(n>=v)n++;st[q]=n;}for(const q of c.stelle)st[q]|=8;};
  const viva=st=>mosse.some(m=>trova(muovi(st,m)));
  function nuovo(rnd){for(let g=0;;g++){const st=new Uint8Array(S.length);for(let q=0;q<st.length;q++)st[q]=rnd()*L.c|0;
      for(let r,k=0;(r=trova(st))&&k<200;k++)st[r[0][1]]=rnd()*L.c|0;if(!trova(st)&&(viva(st)||g>40))return st;}}
  return {d,S,facce,passo,insieme,permuta,muovi,mosse,trova,conta,cambia,viva,nuovo,strato};
}
/* serie: ogni mossa che fa punti alza il moltiplicatore, fino a ×5; due mosse a vuoto di fila lo azzerano. Così girare a caso rende poco */
const cuboMolt=s=>Math.min(5,Math.max(1,s));
const cuboSerie=(z,ok)=>ok?{n:z.n+1,v:0}:z.v?{n:0,v:0}:{n:z.n,v:1};
/* un giocatore finto e distratto (guarda 5 mosse a caso e ne fa una ogni 1,7 s): quanti punti al secondo rende questo cubo */
function cuboResa(B,rnd,sec,occhio){let st=B.nuovo(rnd),p=0,z={n:0,v:0};for(let t=0;t<sec*1000;t+=1700){let best=null,bv=-1;for(let k=0;k<(occhio||5);k++){const n=B.muovi(st,B.mosse[rnd()*B.mosse.length|0]),g=B.trova(n),v=g?B.conta(n,g).punti:0;if(v>bv){bv=v;best=n;}}
    st=best;z=cuboSerie(z,bv>0);for(let c=0,g;c<12&&(g=B.trova(st));c++){const x=B.conta(st,g);p+=x.punti*cuboMolt(z.n)*(c+1);B.cambia(st,x,rnd);}if(!B.viva(st))st=B.nuovo(rnd);}return p/sec;}
/* livello n: forma, colori, vincoli e tempo a caso; il traguardo si misura sul cubo uscito, così è sempre alla portata ma sale col numero */
function cuboLivello(n,rnd){const pesca=a=>a[rnd()*a.length|0],L={n};
  const forme=[[3,3,3]];if(n>1)forme.push([3,4,3],[4,3,4]);if(n>3)forme.push([4,4,4],[4,4,4],[3,5,3]);if(n>6)forme.push([5,5,5],[5,3,5],[4,5,4],[3,4,5]);
  L.d=n===1?forme[0]:pesca(forme);L.c=n<3?5:6;L.k=Math.max(...L.d)>3&&(L.d.includes(5)||L.d.join()==='4,4,4'||rnd()<.4)?4:3;if(L.k===4)L.c=n<8?4:pesca([4,5]);
  if(n>2&&rnd()<Math.min(.75,.25+n*.04)){const ax=[0,1,2].sort(()=>rnd()-.5).slice(0,n>9?2:1),v=n>5&&rnd()<.5?-1:1;
    if(rnd()<.45)L.f=ax.map(a=>[a,rnd()*L.d[a]|0]);else{const largo=rnd()<.5;L.l=ax.map(a=>[a,[[0,1],[largo?1:L.d[a]-1,v]]]);L.lt=largo?'v':'e';}}
  const B=cuboModello(L);L.t=n===1?75:pesca([45,60,60,75,90]);let r=0;for(let i=0;i<16;i++)r+=cuboResa(B,rnd,60)/16;
  L.p=Math.max(200,Math.round(r*L.t*Math.min(1.5,.5+n*.05)/50)*50);return {L,B};}
