// OSPITE — la città vista dall'alto. Mondo vero in 3D (mappa di altezze a 2 celle per unità), camera ortografica inclinata,
// ogni pixel esce da una tavolozza quantizzata: materiale x tinta di luce x livello. Il buffer di profondità è la quota:
// con una camera inclinata, a parità di pixel, il punto più alto è sempre il più vicino.
// Uso: cv=new CityView(w,h,{seed,name,cap,biome,race}); cv.draw(ctx,t,dt,st,cam,builds)
//  cam={x,y,zoom:1..4,yaw}, x,y in unità dal centro (raggio della città 128). cv.home([st]) cv.pan(cam,dx,dy) cv.zoomAt(cam,f,px,py)
//  cv.focus(cam,'fronte'|'centro'|'porto'|'lab'|...) cv.clampCam(cam) cv.pick(px,py,cam). Pixel sempre quelli della tela logica.
//  st facoltativi: sw (sciame), order, castes:['spora'..], stage, origin+lat+lon, places:[{id,kind,n,d,state}], mother (bool|{level,p,awake}),
//  beast (oggetto bestia), cure 0..4, coex (bool). pick -> anche kind 'luogo' {place} e 'bestia' {beast}
//  Terza ondata, tutti facoltativi: people {pop,inf,free,revolt,porters}, nests [{i,unit,n,p,fed,state,hp}], units {casta:n, ospiti:n}, foes {truppa:n}|null,
//  dragon {carico}|null, builds [{i,kind,p,done,hp,mut,n}], wild [{mut,n,kind,taken,unit}], faunaMut {unità:mut}; in units anche berserk e f_*. Senza questi campi la vista è quella di prima. cv.focus(cam,'nido',i) inquadra il nido i. pick -> anche 'nido' {nest}, 'rivolta', 'portatore', 'drago'
//  st.fx: {type,u,x,y}: x,y tra -1 e 1 = frazione del raggio; 0,0 = sul fronte (o al centro se non c'è carne). st.night (0..1) forza l'ora.
(()=>{
const {round,pow,log,exp,sign}=Math;
const W=384,HW=192,RES=2,N1=W*RES,CR=128;           // lato del mondo (unità), celle fini, raggio della città
const TH=55*PI/180,ST=sin(TH),CT=cos(TH);            // inclinazione della camera
const SUNT=1.35,SKEW=.36;                            // pendenza del sole e deriva delle ombre
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const pick=(r,a)=>a[floor(r()*a.length)];

// ---------- materiali ----------
const K={VOID:0,GND:1,GND2:2,ROCK:3,ROAD:4,WALK:5,PLAZA:6,WATER:7,LAVA:8,VEG:9,VEG2:10,WA:11,RA:12,WB:13,RB:14,TRIM:15,METAL:16,GLASS:17,WIN:18,GLOW:19,DARK:20,PLANT:21,CONC:22,HAZ:23,CLOTH:24,SAND:25,RUB:26,CHAR:27,ASH:28,EMBER:29,FLESH:30,MEMB:31,BONE:32,ACID:33,RA2:34,GUM:35,REDL:36,AWN1:37,AWN2:38,PAINT:39,SKIN:40,SUIT:41,CIV1:42,CIV2:43,CIV3:44,MIL:45,VISOR:46,MED:47,PALE:48,EYE:49,EGG:50,FIRE:51,SMOKE:52,SHAD:53,CAR1:54,CAR2:55,LAMP:56,CHIT:57,BARK:58,DEADF:59,HALO:60,WINB:61,COLD:62,WINR:63};
const NM=64;
const EMI=new Uint8Array(NM);for(const k of[K.LAVA,K.WIN,K.GLOW,K.EMBER,K.REDL,K.FIRE,K.LAMP,K.VISOR,K.ACID,K.WINB,K.COLD,K.WINR])EMI[k]=1;
// 0 fermo, 1 carne, 2 acqua, 3 lava, 4 finestra, 5 acido, 6 brace, 7 luce, 8 carne morta
const ANI=new Uint8Array(NM);ANI[K.FLESH]=ANI[K.MEMB]=ANI[K.GUM]=1;ANI[K.WATER]=2;ANI[K.LAVA]=3;ANI[K.WIN]=ANI[K.WINB]=ANI[K.WINR]=4;ANI[K.ACID]=5;ANI[K.EMBER]=6;ANI[K.GLOW]=ANI[K.LAMP]=ANI[K.COLD]=7;ANI[K.REDL]=9;

const hue2=(h,s,l)=>{h=((h%360)+360)%360;s=clamp(s);l=clamp(l);const f=n=>{const k=(n+h/30)%12,a=s*min(l,1-l);return 255*(l-a*max(-1,min(k-3,9-k,1)))};return[f(0),f(8),f(4)]};
const turn=(a,b,k)=>{let d=((b-a+540)%360)-180;return a+d*k};
// otto toni: ombre che scivolano verso il blu petrolio, luci verso il caldo
const LV=[.028,.062,.112,.178,.262,.372,.52,.72];
const mk=(h,s,l=1,sh=1)=>LV.map((v,i)=>{const d=(3.5-i)/3.5;return hue2(d>0?turn(h,212,d*.34*sh):turn(h,48,-d*.3*sh),s*(i<2?1.1:i>5?.82:1),clamp(v*l*(i>5?(l>1?1/sqrt(l):1):1),0,.93))});
const mh=s=>s.split(' ').map(h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]);
// architettura: una sola famiglia di materiale per razza più un accento raro. Il rosso saturo resta alla carne.
// [tinta, saturazione, chiarezza | accento: tinta, sat | bagliore | finestre]
const PAL=[[178,.2,1.02,34,.5,'ffb347','ffcf7a'],[36,.22,1.16,226,.36,'5fe0e8','ffe2a0'],[258,.18,.92,176,.42,'7dff9a','b8f0c8'],[28,.24,1,204,.4,'6fd8ff','ffc890'],[74,.18,1,42,.5,'ffb04c','ffe08a'],[208,.17,1.14,48,.46,'a8c4ff','fff0c0'],[152,.18,.98,272,.32,'ffe25a','e0ffb0'],[222,.12,.94,162,.4,'d6ecff','ffd9a0']];
// biomi: suolo, suolo2, roccia, verde, verde2, acqua, nebbia, tinta del giorno, tinta della notte, forza del sole, luce media
const BIO={
 umido:{g:[104,0.24,.8],g2:[74,0.272,.86],k:[150,0.112,.85],v:[118,0.317,.9],v2:[84,0.331,1.02],w:'04100f 0a1f1f 113235 1b4a4a 2c6660 4a8a78 7cb498 c8e8c8',fog:[120,168,148],day:[.94,1.04,.98],sun:.92,amb:.15,mist:.55,rain:1},
 desertico:{g:[34,0.368,1.18],g2:[24,0.352,1.05],k:[16,0.336,.95],v:[72,0.216,.85],v2:[44,0.259,.95],w:'0a1210 122420 1c3c38 2c5a50 487e68 74a684 a8cca0 e8f0cc',fog:[214,164,108],day:[1.1,.98,.84],sun:1.15,amb:.3,mist:.18,dust:1},
 glaciale:{g:[204,0.16,1.6],g2:[198,0.208,1.38],k:[214,0.192,.95],v:[180,0.144,1.05],v2:[196,0.216,1.3],w:'081420 102a3e 1a4460 2a6484 4488a6 74b0c8 b0d8e6 f0fcff',fog:[180,210,228],day:[.9,1,1.14],sun:.95,amb:.25,mist:.35,snow:1},
 morente:{g:[282,0.104,.78],g2:[318,0.136,.72],k:[262,0.128,.66],v:[298,0.173,.86],v2:[272,0.36,1.1],w:'0c0414 1c0a2c 341450 521f80 7a36b4 a85cdc d094f4 f4dcff',fog:[136,92,150],day:[1.02,.8,.95],sun:.55,amb:-.2,mist:.4,ash:1},
 vulcanico:{g:[14,0.112,.62],g2:[24,0.144,.5],k:[8,0.128,.5],v:[26,0.23,.75],v2:[46,0.302,.95],w:'',lava:1,fog:[150,92,70],day:[1.08,.9,.82],sun:.62,amb:-.05,mist:.35,ember:1},
 fungino:{g:[52,0.192,.76],g2:[168,0.16,.72],k:[262,0.096,.74],v:[290,0.259,1],v2:[36,0.374,1.12],w:'060a14 0e1a2a 163046 1f4c62 32707c 58988e 94c4a4 daf0c4',fog:[150,150,120],day:[1,.98,.94],sun:.75,amb:.05,mist:.6,spore:1},
 oceanico:{g:[46,0.24,1.2],g2:[90,0.24,1],k:[196,0.144,.95],v:[132,0.288,.9],v2:[88,0.317,1.05],w:'03101c 08223a 0e3a58 165a78 26809a 4aaab4 8cd4cc e6fcf0',fog:[156,204,214],day:[.95,1.03,1.08],sun:1.05,amb:.25,mist:.3},
 abissale:{g:[216,0.24,.6],g2:[238,0.208,.56],k:[226,0.192,.54],v:[184,0.374,.86],v2:[306,0.317,.9],w:'01040a 030a18 061630 0a2850 124474 1f6c9a 48a4c0 b4f0f0',fog:[40,90,128],day:[.72,.92,1.18],sun:.35,amb:.15,mist:.4,deep:1}};

// ---------- rumore condiviso (tasselli 256x256) ----------
let NT,WL,WR,WH;
function noises(){if(NT)return;const r=rng(9173),n=65536;NT=new Float32Array(n);WL=new Float32Array(n);WR=new Float32Array(n);WH=new Float32Array(n);
 let amp=.5;for(const c of[32,16,8,4]){const g=256/c,G=Float32Array.from({length:g*g},r);for(let y=0;y<256;y++){const fy=y/c,Y=fy|0,b=ease(fy-Y),y0=Y*g,y1=((Y+1)%g)*g;for(let x=0;x<256;x++){const fx=x/c,X=fx|0,a=ease(fx-X),X1=(X+1)%g;NT[y<<8|x]+=amp*((G[y0+X]*(1-a)+G[y0+X1]*a)*(1-b)+(G[y1+X]*(1-a)+G[y1+X1]*a)*b)}}amp*=.55}
 for(let i=0;i<n;i++)NT[i]=clamp((NT[i]/.99-.5)*1.5+.5);
 // cellule: rigonfiamenti di carne e creste fra l'uno e l'altro
 const c=16,g=16,P=[];for(let i=0;i<g*g;i++)P.push(r(),r());
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const X=x/c|0,Y=y/c|0,wx=x+(NT[y<<8|x]-.5)*9,wy=y+(NT[x<<8|y]-.5)*9;let d1=1e9,d2=1e9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const gx=X+u,gy=Y+v,k=(((gy+g)%g)*g+(gx+g)%g)*2,dx=(gx+P[k])*c-wx,dy=((gy+P[k+1])*c-wy)*1.35,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
  d1=sqrt(d1);d2=sqrt(d2);WH[y<<8|x]=clamp(1-d1/13);WR[y<<8|x]=clamp((d2-d1)/5)}
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y<<8|x,a=WH[y<<8|(x+1&255)]-WH[y<<8|(x+255&255)],b=WH[((y+1&255)<<8)|x]-WH[((y+255&255)<<8)|x];WL[i]=clamp(a*7+b*3.2+(NT[(y*3&255)<<8|(x*3&255)]-.5)*1.5,-1.4,1.5)-(1-WR[i])*1.7+WH[i]*.7}
}
const nb=(x,y)=>{const X=floor(x),Y=floor(y),a=x-X,b=y-Y,x0=X&255,x1=X+1&255,y0=(Y&255)<<8,y1=(Y+1&255)<<8;return(NT[y0|x0]*(1-a)+NT[y0|x1]*a)*(1-b)+(NT[y1|x0]*(1-a)+NT[y1|x1]*a)*b};

// sfocatura a scatola, separabile, sul posto
const box=(F,r)=>{const n=N1,k=1/(2*r+1),T=new Float32Array(n*n),S=new Float32Array(n);for(let y=0;y<n;y++){const o=y*n;let s=0;for(let x=-r;x<=r;x++)s+=F[o+max(0,x)];for(let x=0;x<n;x++){T[o+x]=s*k;s+=F[o+min(n-1,x+r+1)]-F[o+max(0,x-r)]}}
 for(let y=-r;y<=r;y++){const o=max(0,y)*n;for(let x=0;x<n;x++)S[x]+=T[o+x]}for(let y=0;y<n;y++){const o=y*n,a=min(n-1,y+r+1)*n,c=max(0,y-r)*n;for(let x=0;x<n;x++){F[o+x]=S[x]*k;S[x]+=T[a+x]-T[c+x]}}};
// ---------- generazione ----------
const FAMS=['torri','cupole','guglie','blocchi','alveari','terrazze','gusci','canne'];
const PIANI=['radiale','organica','terrazze','canali','cratere','alveare'];
const NOMI={casa:['Abitazioni','Nidiate comuni','Celle familiari','Dormitori'],torre:['Torre abitata','Uffici del censo','Archivio civico','Corporazione dei pesi'],landmark:['Palazzo','Trono','Grande Madre'],tempio:['Tempio'],lab:['Laboratorio'],caserma:['Caserma'],porto:['Porto orbitale'],serra:['Serre'],raffineria:['Raffineria'],ospedale:['Ospedale'],reattore:['Reattore'],mercato:['Mercato']};

class Gen{
 constructor(v){this.v=v;const n=N1*N1;this.H=new Float32Array(n);this.MT=new Uint8Array(n);this.SID=new Uint16Array(n);this.A=new Uint8Array(n);this.U=new Uint8Array(n);this.EG=new Uint8Array(n);this.LI=new Uint8Array(n);this.RD=new Uint8Array(n).fill(255);this.oc=new Uint8Array(W*W);this.sol=[{mw:K.GND,pat:0,b:0,z0:0}];this.B=[null];this.lamps=[];this.nodes=[];this.edges=[];this.canals=[];this.props=[];this.emit=[]}
 // ---- strade ----
 node(x,y,rr=5){for(const n of this.nodes)if(hypot(n.x-x,n.y-y)<rr)return n;const n={x,y,i:this.nodes.length,e:[]};this.nodes.push(n);return n}
 edge(a,b,w){if(a===b||a.e.some(e=>e.a===b||e.b===b))return;const e={a,b,w,l:hypot(a.x-b.x,a.y-b.y),i:this.edges.length};a.e.push(e);b.e.push(e);this.edges.push(e)}
 roads(){const r=this.r,v=this.v,P=v.plan,c0=v.cap?31:26;let warp=5,sw=0;const wp=(x,y,k=warp)=>[HW+x+(nb(x*.35+40,y*.35)-.5)*k*2*min(1,hypot(x,y)/30),HW+y+(nb(x*.35,y*.35+90)-.5)*k*2*min(1,hypot(x,y)/30)];
  if(P==='alveare'){const s=21,ax=r()*3;for(let q=-9;q<=9;q++)for(let k=-9;k<=9;k++){const cx=s*1.5*q*1.0,cy=s*sqrt(3)*(k+q/2),R=hypot(cx,cy);if(R>CR-4)continue;const c=[];for(let j=0;j<6;j++){const a=j*PI/3,x=cx+cos(a)*s,y=cy+sin(a)*s;if(hypot(x,y)<c0*.75){c.push(null);continue}c.push(this.node(...wp(x,y,3.5)))}for(let j=0;j<6;j++){const a=c[j],b=c[(j+1)%6];if(!a||!b||r()<.1)continue;const mx=(a.x+b.x)/2-HW,my=(a.y+b.y)/2-HW,big=abs(((atan2(my,mx)+ax)/(TAU/6)%1+1)%1-.5)<.1;this.edge(a,b,big?3.4:1.9)}}
   const m=16,ring=[];for(let j=0;j<m;j++){const a=j/m*TAU;ring.push(this.node(HW+cos(a)*c0,HW+sin(a)*c0,4))}for(let j=0;j<m;j++)this.edge(ring[j],ring[(j+1)%m],3.2);
   for(let j=0;j<m;j++){let best=null,bd=22;for(const n of this.nodes)if(!ring.includes(n)){const d=hypot(n.x-ring[j].x,n.y-ring[j].y);if(d<bd){bd=d;best=n}}if(best)this.edge(ring[j],best,2.2)}
  }else if(P==='canali'){const rot=r()*TAU,cs=cos(rot),sn=sin(rot),bend=(r()-.5)*.012,m=(u,v)=>{const x=u+v*v*bend,y=v;return wp(x*cs-y*sn,x*sn+y*cs,4)},su=37,sv=33,G={};
   for(let i=-4;i<=4;i++)for(let j=-5;j<=5;j++){const u=(i+.5)*su,w=j*sv+(i&1?6:0);if(hypot(u,w)>CR+4||hypot(u,w)<c0*.8)continue;G[i+','+j]=this.node(...m(u,w))}
   for(let i=-5;i<=5;i++)for(let j=-6;j<=6;j++){const a=G[i+','+j];if(!a)continue;const b=G[(i+1)+','+j],c=G[i+','+(j+1)];if(b&&(i!==-1||j%2===0||r()<.3)&&r()>.08)this.edge(a,b,j===0||j===3?3.4:2);if(c)this.edge(a,c,i===-1||i===2?3.4:2.1)}
   const ring=[],mm=14;for(let j=0;j<mm;j++){const a=j/mm*TAU;ring.push(this.node(HW+cos(a)*c0,HW+sin(a)*c0,7))}for(let j=0;j<mm;j++)this.edge(ring[j],ring[(j+1)%mm],3);for(const n of ring){let best=null,bd=26;for(const q of this.nodes)if(!ring.includes(q)){const d=hypot(n.x-q.x,n.y-q.y);if(d<bd){bd=d;best=q}}if(best)this.edge(n,best,2.2)}
   for(const i of[-3,-2,1,3]){const pl=[];for(let w=-192;w<=192;w+=12)pl.push(m(i*su,w));this.canals.push({p:pl,w:i===1?6.5:4.6})}
  }else{const ns=P==='radiale'?6+floor(r()*3):P==='cratere'?5+floor(r()*2):5+floor(r()*3);warp=P==='organica'?17:P==='radiale'?2.5:6;sw=P==='organica'?(r()<.5?-1:1)*.0065:P==='cratere'?.011:P==='terrazze'?.002:0;
   const rings=P==='cratere'?[c0,60,93,125]:P==='organica'?[c0,57,88,122]:[c0,60,93,125],off=r()*TAU,ang=[];for(let s=0;s<ns;s++)ang.push(off+(s+(P==='organica'?(r()-.5)*.55:0))/ns*TAU);
   const at=(R,a)=>wp(cos(a+sw*R)*R,sin(a+sw*R)*R),grid=[];
   rings.forEach((R,k)=>{const row=[];for(let s=0;s<ns;s++){const a0=ang[s],a1=s+1<ns?ang[s+1]:ang[0]+TAU,q=max(2,round((a1-a0)*R/17)),sec=[];for(let j=0;j<q;j++)sec.push(this.node(...at(R,a0+(a1-a0)*j/q)));row.push(sec)}grid.push(row);
    const fl=row.flat();for(let j=0;j<fl.length;j++)if(k===0||r()>(P==='organica'?.16:.07))this.edge(fl[j],fl[(j+1)%fl.length],k===0||k===2?3.3:2.1)});
   for(let k=0;k+1<rings.length;k++)for(let s=0;s<ns;s++){const a=grid[k][s],b=grid[k+1][s],link=(p,q,w,am)=>{const m=this.node(...at((rings[k]+rings[k+1])/2,am));this.edge(p,m,w);this.edge(m,q,w)};const a1=s+1<ns?ang[s+1]:ang[0]+TAU;
     link(a[0],b[0],3.6,ang[s]);if(k>0)for(let j=2;j<b.length-1;j+=3){const fr=j/b.length,p=a[min(a.length-1,round(fr*a.length))];if(p!==a[0])link(p,b[j],1.6,ang[s]+(a1-ang[s])*fr)}}
  }
  // porte: strade che escono verso l'orizzonte
  const g0=r()*TAU;this.gates=[];for(let g=0;g<4;g++){const a=g0+g*TAU/4+(r()-.5)*.6;let best=null,bs=-1e9;for(const n of this.nodes){const s=(n.x-HW)*cos(a)+(n.y-HW)*sin(a)-abs(-(n.x-HW)*sin(a)+(n.y-HW)*cos(a))*.8;if(s>bs){bs=s;best=n}}let p=best;for(let R=hypot(p.x-HW,p.y-HW)+17;R<190;R+=17){const b=a+(nb(R*.8,g*50)-.5)*.5,q=this.node(HW+cos(b)*R,HW+sin(b)*R,3);this.edge(p,q,3.3);p=q}p.exit=1;this.gates.push(p)}
 }
 dist(list,arr,scale){const S=RES;for(const[ax,ay,bx,by,w]of list){const m=w+8,x0=max(0,(min(ax,bx)-m)*S|0),x1=min(N1-1,(max(ax,bx)+m)*S|0),y0=max(0,(min(ay,by)-m)*S|0),y1=min(N1-1,(max(ay,by)+m)*S|0),dx=bx-ax,dy=by-ay,L=1/(dx*dx+dy*dy||1);
   for(let y=y0;y<=y1;y++){const py=(y+.5)/S-ay;let i=y*N1+x0;for(let x=x0;x<=x1;x++,i++){const px=(x+.5)/S-ax;let t=(px*dx+py*dy)*L;t=t<0?0:t>1?1:t;const ex=px-dx*t,ey=py-dy*t,q=(sqrt(ex*ex+ey*ey)-w)*scale+64;if(q<arr[i])arr[i]=q<0?0:q}}}}
 // ---- terreno ----
 terrain(){const{H,MT,RD,oc}=this,v=this.v,B=v.B0,P=v.plan,sd=v.seed;const WD=new Uint8Array(N1*N1).fill(255);
  this.dist(this.edges.map(e=>[e.a.x,e.a.y,e.b.x,e.b.y,e.w]),RD,8);
  if(this.canals.length)this.dist(this.canals.flatMap(c=>c.p.slice(1).map((q,i)=>[...c.p[i],...q,c.w])),WD,8);
  const wet=v.biome==='oceanico'?.52:v.biome==='umido'?.4:v.biome==='glaciale'?.34:v.biome==='vulcanico'?.36:v.biome==='abissale'?.24:v.biome==='fungino'?.33:v.biome==='morente'?.3:.16,WM=B.lava?K.LAVA:K.WATER;
  const oN=(sd*37)&255,oM=(sd*91)&255,hill=v.biome==='desertico'?13:v.biome==='vulcanico'?20:v.biome==='glaciale'?15:10,cq=HW;
  // quota larga su griglia da 4 unità
  const g=98,E=new Float32Array(g*g),F=new Float32Array(g*g),IN=new Float32Array(g*g);
  for(let y=0;y<g;y++)for(let x=0;x<g;x++){const X=x*4,Y=y*4,R=hypot(X-HW,Y-HW),q=y*g+x,edge=R+(nb(X*.4+oN,Y*.4)-.5)*22;IN[q]=edge;
   F[q]=nb(X*.32+oM,Y*.32+oN)*.72+nb(X*.95+9,Y*.95+oM)*.28;
   E[q]=P==='terrazze'?clamp((121-R)/23,0,4):P==='cratere'?clamp((R-38)/23,0,4.3)*(1-smooth(146,184,R)):0}
  const er=new Float32Array(g),fr=new Float32Array(g),ir=new Float32Array(g),nat=v.biome==='oceanico';
  for(let y=0,i=0;y<N1;y++){const fy=y/8,Y=fy|0,b=fy-Y;for(let x=0;x<g;x++){const q=Y*g+x;er[x]=E[q]*(1-b)+E[q+g]*b;fr[x]=F[q]*(1-b)+F[q+g]*b;ir[x]=IN[q]*(1-b)+IN[q+g]*b}
   for(let x=0;x<N1;x++,i++){const fx=x/8,X=fx|0,a=fx-X,el=er[X]*(1-a)+er[X+1]*a,f=fr[X]*(1-a)+fr[X+1]*a,ins=ir[X]*(1-a)+ir[X+1]*a,rd=RD[i]-64,n=NT[(y+oN&255)<<8|(x+oM&255)],n2=NT[(y*3+oM&255)<<8|(x*3&255)];
    let z=0,m;
    // terrazze: gradini netti, rampe dolci sulle strade
    if(el>0){const k=floor(el),q=el-k,wd=rd<24?.55:.1;z=(k+(q<.5-wd/2?0:q>.5+wd/2?1:smooth(.5-wd/2,.5+wd/2,q)))*5.4;if(rd>=24&&q>.45&&q<.5)z+=.8}
    const out=ins>CR+4;
    if(rd<0){m=K.ROAD;const s=rd/8;z+=.0;
      if(rd<-23&&((x+y*2)%22+22)%22<8)m=K.WALK;else if(rd>-4)z+=.15}
    else if(rd<11&&ins<CR+22){m=K.WALK;z+=.75}
    else if(!out){m=n>.6?K.GND:K.PLAZA;if(m===K.PLAZA){z+=.35;if((x&15)===0||(y&15)===0)z-=.08}else z+=n2*.9;}
    else{// natura
      const w=smooth(CR+4,CR+44,ins),h=f-wet;
      if(h<0){m=WM;z-=1.6+min(2.5,-h*20);if(h>-.025)m=v.biome==='glaciale'?K.GND:K.GND2}
      else{z+=w*(h*h*hill*3.2+h*hill)+n*1.6*w;m=n2+f>1.08?K.GND2:K.GND;
       if(v.biome==='desertico'){const d=((x*.4+y+f*150+n*10)%17)/17;z+=w*d*2.2;m=d>.75?K.GND2:K.GND}
       if(h>.2&&n>.4||h>.3){m=K.ROCK;z+=w*(5+n*6+(n2>.55?1.6:0))}
       if(B.lava&&abs(f-n*.18-.46)<.012){m=K.LAVA;z-=1.4}
       if(v.biome==='glaciale'&&abs(n-.5)<.018&&h<.1){m=K.WATER;z-=.6}}}
    if(WD[i]<64+34&&P==='canali'){const wd=WD[i]-64;if(rd<6){if(rd>-6){z+=1.2;m=K.WALK}else z+=.7}else if(wd<0){z=-3.2;m=WM}else if(wd<9){z+=1;m=K.WALK}else if(m===K.PLAZA||m===K.GND)m=K.WALK}
    if(nat&&!out&&ins>CR-14&&rd>30&&f<.5&&m!==K.WATER){m=ins>CR-10?K.WATER:K.WALK;z=ins>CR-10?-2.6:.9}
    H[i]=z;MT[i]=m;
    if(!(x&1)&&!(y&1)){const q=(y>>1)*W+(x>>1);oc[q]=rd<12?2:(m===WM||WD[i]<64+14)?3:0}}}
  this.WD=WD}
 gz(x,y){const X=clamp(x*RES|0,0,N1-1),Y=clamp(y*RES|0,0,N1-1);return this.H[Y*N1+X]}
 // ---- solidi ----
 solid(o){const{H,MT,SID,A,U,EG}=this;const{x,y,rot=0,a,b=a,sh=0,n=6,k=.3,z0,h,pr=0,p=1,mt=K.RA,mw=K.WA,pat=1,bid,rim=0,tx=0,c2=K.TRIM,cut=0}=o;
  const sid=this.sol.length;this.sol.push({mw,pat,b:bid,z0,sm:pr===1||pr===2||pr===8||pr===9||pr===3?1:0});const R=max(a,b)*(sh===3?1+k:sh===1?1.4:1.05)+.5,S=RES,cs=cos(rot),sn=sin(rot),x0=max(0,(x-R)*S|0),x1=min(N1-1,(x+R)*S|0),y0=max(0,(y-R)*S|0),y1=min(N1-1,(y+R)*S|0),ms=min(a,b),sd=bid*17+sid;
  const nx=[],ny=[];if(sh===2)for(let j=0;j<n;j++){nx.push(cos((j+.5)/n*TAU));ny.push(sin((j+.5)/n*TAU))}const ap=sh===2?cos(PI/n):1;
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const dx=(px+.5)/S-x,dy=(py+.5)/S-y,lx=dx*cs+dy*sn,ly=-dx*sn+dy*cs;let u=lx/a,w=ly/b,d,an,uu;
   if(sh===0){d=sqrt(u*u+w*w);if(d>1)continue;an=atan2(w/b,u/a);uu=atan2(w,u)*ms}
   else if(sh===1){const au=abs(u),aw=abs(w);if(au>1||aw>1)continue;const c=(1-au)*a+(1-aw)*b;if(c<ms*.28)continue;if((1-au)*a<(1-aw)*b){d=au;an=u>0?0:PI;uu=ly}else{d=aw;an=w>0?PI/2:-PI/2;uu=lx}if(c<ms*.5){an=atan2(w>0?1:-1,u>0?1:-1);uu=(lx-ly)*.7}}
   else if(sh===2){d=-1;let bj=0;for(let j=0;j<n;j++){const q=(u*nx[j]+w*ny[j]);if(q>d){d=q;bj=j}}d/=ap;if(d>1)continue;an=(bj+.5)/n*TAU;uu=-lx*ny[bj]+ly*nx[bj]}
   else{const t=atan2(w,u),q=1+k*cos(t*n);d=sqrt(u*u+w*w)/q;if(d>1)continue;an=t+k*n*sin(t*n)*.5;uu=t*ms*1.4}
   if(cut&&d<cut)continue;
   let z,m=mt;const i=py*N1+px,e=(1-d)*ms;
   switch(pr){
    case 0:z=h;if(rim&&e<.95)z+=rim;break;
    case 1:z=h*sqrt(max(0,1-d*d));break;
    case 2:z=h*pow(1-d,p);break;
    case 3:{const q=abs(w);z=h*sqrt(max(0,1-q*q))*(abs(u)>.86?.86:1);break}
    case 4:z=h*(d>.72?1:.25+.75*pow(d/.72,2.5));break;
    case 5:{const s=min(p-1,floor((1-d)*p*1.02));z=h*(s+1)/p;const f2=(1-d)*p*1.02-s;if(f2<.22&&s<p-1){z+=.7;m=c2}else if(f2>.75&&s<p-1&&tx===5)m=K.PLANT;break}
    case 6:{let t=(atan2(w,u)/TAU+1)%1;const q=log(1/(d+.05))*.9+t;const s=floor(q);z=h*clamp((s-t+1.2)/3.6,.12,1)*(1-.12*(q-s));if(q-s<.12)z+=.8;break}
    case 7:z=h*(1-max(abs(u)*(a>b?.55:1),abs(w)*(a>b?1:.55)));break;
    case 8:{const s=(u*.5+.5)*p,f2=s-floor(s);z=h*sqrt(max(0,1-w*w))*pow(max(0,1-u*u*.82),.6)*(.84+.16*f2);if(f2<.13)m=c2;else if(f2>.9)z-=.7;break}
    case 9:z=h*(1-pow(d,3))*(.86+.3*nb(px*.7+sd*9,py*.7));break}
   // tessiture di tetto
   const hv=hash(px,py,sd);
   switch(tx){
    case 1:{const q=((an-rot+TAU)/TAU*(o.q||12))%1;if(q<.16||q>.84){z+=.45;if(d>.2)m=c2}break}
    case 2:if(((d*ms/1.7)%1)<.3){z+=.4;m=c2}break;
    case 3:{if(e>1.3){const gx=floor((lx+99)/2.6),gy=floor((ly+99)/2.6),q=hash(gx,gy,sd),fx=((lx+99)/2.6)%1,fy2=((ly+99)/2.6)%1;if(q<.16&&fx>.2&&fy2>.2){z+=.9+q*8;m=q<.05?K.GLOW:K.METAL}else if(q>.93&&fx>.2&&fy2>.2){z-=.4;m=K.DARK}else if(fx<.2||fy2<.2)z-=.3}break}
    case 4:{const row=floor((lx+99)/1.9),q=((ly+99+(row&1)*1.1)/2.2)%1,f2=((lx+99)/1.9)%1;z+=f2*.75;if(q<.16||f2<.2)z-=.45;break}
    case 5:if(e>1.1&&pr!==5){m=hv<.18?K.VEG2:K.PLANT;z+=hv*1.1}break;
    case 6:if(e>1.2){m=K.WATER;z-=.7}break;
    case 7:if(e>1){const fx=((lx+99)/1.8)%1,fy2=((ly+99)/2.4)%1;if(fx>.25&&fy2>.25)m=K.GLOW;else z+=.35}break;
    case 8:{const q=d*ms;if(abs(q-ms*.62)<.45||(abs(ly)<.45&&abs(lx)<ms*.35)||(abs(lx)<.45&&abs(ly)<ms*.35))m=K.PAINT;else if(e<1.2&&(floor(uu/1.6)&1))m=K.HAZ;break}
    case 9:if(abs(w)<.13){z+=1;m=c2}else if(((lx+99)/2.2)%1<.2)z+=.45;break;
    case 10:if(d<.24){z-=.6;m=K.GLOW}else if(d<.36){z+=.6;m=c2}break;
    case 11:if(d<.62){z-=h*(.2+.25*(1-d));m=d<.4?(o.g2||K.DARK):K.DARK}break;
    case 12:{if(d<.16)m=K.GLOW;else{const q=((an-rot+TAU)/TAU*(o.q||8))%1;if(q<.12||q>.88){z+=.5;m=c2}else if(abs(d-.6)<.05){z+=.3;m=c2}}break}
    case 13:{const fx=((lx+99)/3)%1,fy2=((ly+99)/3)%1;if(fx<.17||fy2<.17){z+=.4;m=K.TRIM}else m=hv<.3?K.VEG2:hv<.85?K.PLANT:K.GLASS;break}
    case 14:{const q=((an+TAU)*3+d*9)%1;if(q<.3){m=c2;z+=.3}break}}
   z+=z0;if(z<=H[i])continue;H[i]=z;MT[i]=m;SID[i]=sid;A[i]=((an+rot)/TAU*256+512)&255;U[i]=(uu*4+128)&255;EG[i]=min(255,e*16)}
  return sid}
 free(x,y,rot,a,b,m=0){const cs=cos(rot),sn=sin(rot),oc=this.oc;for(let v=-b;v<=b+.01;v+=min(2,b))for(let u=-a;u<=a+.01;u+=min(2,a)){if(m&&(u*u)/(a*a)+(v*v)/(b*b)>1.05)continue;const X=x+u*cs-v*sn|0,Y=y+u*sn+v*cs|0;if(X<2||Y<2||X>=W-2||Y>=W-2||oc[Y*W+X])return false}return true}
 take(x,y,rot,a,b,m=0,val=1){const R=hypot(a,b)+1,cs=cos(rot),sn=sin(rot);for(let Y=max(0,y-R|0);Y<=min(W-1,y+R);Y++)for(let X=max(0,x-R|0);X<=min(W-1,x+R);X++){const dx=X-x,dy=Y-y,u=(dx*cs+dy*sn)/a,w=(-dx*sn+dy*cs)/b;if(m?u*u+w*w<1:abs(u)<1&&abs(w)<1)this.oc[Y*W+X]=val}}
 bld(x,y,rot,a,b,h,kind,f){const id=this.B.length,z0=this.gz(x,y),B={id,x,y,rot,a,b,h,z0,kind,fam:f,r:rng(this.v.seed*131+id*977),name:'',top:h,q:hash(id,this.v.seed,3)};this.B.push(B);return B}
 // famiglie architettoniche: ogni edificio è un piccolo complesso di volumi
 make(B,f){const{x,y,rot,a,b,h,z0,id,r}=B,S=o=>this.solid({z0,bid:id,rot,...o}),big=min(a,b)>5.5,alt=r()<.35,acc=B.q<.13,RM=acc?K.RA2:alt?K.RB:K.RA,R2=acc?K.RA:RM,WM2=alt?K.WB:K.WA,cs=cos(rot),sn=sin(rot),L=(u,w)=>[x+u*cs-w*sn,y+u*sn+w*cs],G=K.GLOW;
  const at=(u,w,o)=>{const[X,Y]=L(u,w);return S({x:X,y:Y,...o})};
  switch(f){
  case'torri':{S({x,y,a,b,sh:1,h:h*.2,rim:.7,mt:K.PLAZA,mw:K.WB,pat:2,tx:0});const m=min(a,b),t=big?4:3;let q=.82,hh=0;for(let k=0;k<t;k++){hh=h*[.52,.78,.93,1][k+(4-t)];S({x,y,a:m*q,sh:k%2?2:0,n:8,h:hh,rim:.8,mt:k===t-1?RM:R2,mw:WM2,pat:k%2?1:5,tx:k===t-1?10:0});q*=.74}
   if(big)for(let k=0;k<3;k++){const an=k*2.1+r(),d=m*.72;at(cos(an)*d,sin(an)*d,{a:m*.3,h:h*(.32+r()*.3),mt:RM,mw:WM2,pat:1,tx:10,rim:.5})}
   if(a>b*1.35)for(const s of[-1,1])at(s*(a-m*.42),0,{a:m*.42,b:m*.6,h:h*(.35+r()*.2),mt:RM,mw:WM2,pat:1,pr:1});if(big&&r()<.6)this.mast(x,y,z0+h,5+r()*7);break}
  case'cupole':{const m=min(a,b);S({x,y,a,b,h:h*.16,sh:0,rim:.6,mt:K.PLAZA,mw:K.WB,pat:6,tx:2});S({x,y,a:m*.8,h:h*.42,sh:2,n:10,mt:K.TRIM,mw:WM2,pat:6});S({x,y,a:m*.72,h:h*.55,z0:z0+h*.4,pr:1,mt:RM,mw:RM,pat:0,tx:12,q:big?12:8});
   const c=big?4:2;for(let k=0;k<c;k++){const an=k/c*TAU+.4,q=m*(.3+.08*(k&1));at(cos(an)*(a-q)*.96,sin(an)*(b-q)*.96,{a:q,h:h*(.28+.12*(k&1)),pr:1,mt:k&1?R2:RM,mw:WM2,pat:0,tx:k&1?10:1,q:6})}break}
  case'guglie':{const m=min(a,b),c=big?3:1,WM2=RM;S({x,y,a:a*.95,b:b*.95,sh:3,n:7,k:.12,h:h*.12,mt:K.PLAZA,mw:K.WB,pat:6,tx:0});S({x,y,a:m*.66,sh:3,n:5,k:.28,h,pr:2,p:.95,mt:RM,mw:WM2,pat:5,tx:1,q:5});S({x,y,a:m*.42,sh:2,n:5,h:h*.42,mt:R2,mw:WM2,pat:5});for(let k=0;k<c;k++){const an=k/c*TAU+r(),d=.62;at(cos(an)*a*d,sin(an)*b*d,{a:m*(.3+r()*.12),sh:3,n:4,k:.25,rot:rot+an,h:h*(.3+r()*.4),pr:2,p:1.1,mt:k&1?R2:RM,mw:WM2,pat:5,tx:1,q:4})}break}
  case'blocchi':{const s=big?min(a,b)*.5:min(a,b)*.7,nx=max(1,round(a/s*.6)),ny=max(1,round(b/s*.6));let k=0;for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){const u=i*s*1.72+(j&1)*s*.86,w=j*s*1.5;if(abs(u)>a-s*.6||abs(w)>b-s*.6)continue;const c=1-hypot(u/a,w/b)*.62,hh=h*c*(.55+.45*r());at(u,w,{a:s*.99,sh:2,n:6,rot:rot+PI/6,h:hh,rim:.8,mt:k%3===1?R2:RM,mw:k%2?WM2:K.WA,pat:k%3?2:1,tx:[0,3,0,10,0,5][k*7%6]});k++}break}
  case'alveari':{const m=min(a,b);S({x,y,a,b,h:h*.34,pr:9,mt:WM2,mw:WM2,pat:3,tx:0});const c=big?4:2;for(let k=0;k<c;k++){const an=k*2.4,d=k?.45:0,q=m*(k?.34+r()*.14:.6),hh=h*(k?.4+r()*.35:1);at(cos(an)*a*d,sin(an)*b*d,{a:q,b:q*(.85+r()*.2),h:hh,pr:9,mt:k&1?K.RB:WM2,mw:k&1?K.WB:WM2,pat:3,tx:11,g2:k%2?K.DARK:G})}break}
  case'terrazze':{const st=big?4:3;S({x,y,a,b,sh:r()<.6?1:2,n:8,h,pr:5,p:st,mt:RM,mw:WM2,pat:6,tx:5});const m=min(a,b)/st;S({x,y,a:m*.9,b:m*.9,sh:1,h:h*1.22,mt:K.TRIM,mw:WM2,pat:5,tx:big?6:10,rim:.5});if(big)for(const s of[-1,1])at(s*a*.62,0,{a:a*.3,b:1.5,sh:1,h:h*.62,pr:7,mt:K.TRIM,mw:K.TRIM,pat:0});break}
  case'gusci':{S({x,y,a,b,sh:0,h:h*.14,mt:K.WALK,mw:K.WB,pat:6,rim:.4});S({x,y,a:a*.95,b:b*.82,h:h*.8,pr:8,p:max(4,round(a/1.7)),mt:RM,mw:WM2,pat:4,c2:K.TRIM});at(-a*.55,0,{a:a*.32,b:b*.5,h:h,pr:8,p:4,mt:R2,mw:WM2,pat:4,c2:K.TRIM});if(big){at(a*.55,b*.5,{a:b*.28,h:h*.45,pr:1,mt:K.RB,mw:WM2,pat:0,tx:10});at(a*.55,-b*.5,{a:b*.28,h:h*.45,pr:1,mt:K.RB,mw:WM2,pat:0,tx:10})}break}
  default:{// canne
   const m=min(a,b),q=m*(big?.42:.56),c=big?6:3;S({x,y,a,b,sh:1,h:h*.16,mt:K.WALK,mw:K.WB,pat:2,rim:.5,tx:3});for(let k=0;k<c;k++){const an=k*2.4,d=sqrt(k/c)*.74;const hh=h*(1-d*.75)*(.8+.3*r());at(cos(an)*a*d,sin(an)*b*d,{a:q*(1-.25*d),h:hh,rim:.9,mt:k%3?RM:R2,mw:k%3===1?K.WB:WM2,pat:1,tx:k%2?11:10,g2:G})}}
  }}
 mast(x,y,z,h){const i=(y*RES|0)*N1+(x*RES|0);if(i<0||i>=N1*N1)return;this.H[i]=z+h;this.MT[i]=K.REDL;const s=this.sol.length;this.sol.push({mw:K.METAL,pat:0,b:this.sol[this.SID[i]].b,z0:z});this.SID[i]=s}
 lamp(x,y,c=K.LAMP,h=6.5,rad=10,s=1){const X=x*RES|0,Y=y*RES|0,i=Y*N1+X;if(X<1||Y<1||X>=N1-1||Y>=N1-1)return;const z=this.H[i];if(h){const sid=this.sol.length;this.sol.push({mw:K.METAL,pat:0,b:0,z0:z});this.H[i]=z+h;this.MT[i]=c;this.SID[i]=sid;this.A[i]=0}this.light(x,y,rad,s,c===K.LAMP?0:1);this.lamps.push({x,y,z:z+h,c})}
 // luce fissa cotta nel terreno: 7 bit di forza, 1 di colore (0 calda, 1 bagliore della razza)
 light(x,y,rad,s,col){const S=RES,x0=max(0,(x-rad)*S|0),x1=min(N1-1,(x+rad)*S|0),y0=max(0,(y-rad)*S|0),y1=min(N1-1,(y+rad)*S|0),LI=this.LI;for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const dx=(X+.5)/S-x,dy=(Y+.5)/S-y,d=1-sqrt(dx*dx+dy*dy)/rad;if(d<=0)continue;const i=Y*N1+X,o=LI[i]&127,q=min(127,o+d*d*(3-2*d)*110*s);LI[i]=(q<<0&127)|((d*s*110>o?col:LI[i]>>7)<<7)}}
 // ---- luoghi riconoscibili ----
 special(kind,B){const{x,y,rot,a,b,z0,id,r}=B,S=o=>this.solid({z0,bid:id,rot,...o}),cs=cos(rot),sn=sin(rot),at=(u,w,o)=>S({x:x+u*cs-w*sn,y:y+u*sn+w*cs,...o}),P=(u,w)=>[x+u*cs-w*sn,y+u*sn+w*cs];
  switch(kind){
  case'porto':{at(0,0,{a,b,sh:1,h:1.8,rim:.3,mt:K.CONC,mw:K.CONC,pat:9,tx:3});B.pads=[];for(const[u,w,q]of[[-a*.42,-b*.3,b*.52],[a*.3,b*.28,b*.6]]){at(u,w,{a:q,h:3,mt:K.WALK,mw:K.METAL,pat:2,tx:8});B.pads.push([...P(u,w),q]);for(let k=0;k<8;k++){const an=k/8*TAU,[lx,ly]=P(u+cos(an)*q*.93,w+sin(an)*q*.93);this.lamps.push({x:lx,y:ly,z:z0+3.6,c:K.GLOW,pad:1})}this.light(...P(u,w),q*1.3,.6,1)}
   at(a*.72,-b*.62,{a:3.4,h:17,sh:2,n:8,mt:K.TRIM,mw:K.METAL,pat:2,tx:12,q:6});at(a*.72,-b*.62,{a:4.6,h:2.2,z0:z0+13,sh:2,n:8,mt:K.GLASS,mw:K.WIN,pat:0,tx:2});for(let k=0;k<4;k++)at(-a*.8+k*4.2,b*.72,{a:1.9,h:5+k%2*1.5,pr:1,mt:K.METAL,mw:K.METAL,pat:8,tx:1,q:6});at(-a*.1,-b*.8,{a:a*.4,b:2.6,sh:1,h:6,pr:3,mt:K.RA,mw:K.WB,pat:2,tx:9});break}
  case'serra':{const n=max(2,floor(b*2/6.4));at(0,0,{a,b,sh:1,h:.9,mt:K.PLAZA,mw:K.WALK,pat:0});for(let k=0;k<n;k++)at(0,(k-(n-1)/2)*6.4,{a:a*.93,b:2.85,sh:1,h:4.6,pr:3,mt:K.PLANT,mw:K.GLASS,pat:7,tx:13});for(let k=0;k<n;k++)this.light(...P(0,(k-(n-1)/2)*6.4),a*.8,.5,1);break}
  case'raffineria':{at(0,0,{a,b,sh:1,h:.8,mt:K.CONC,mw:K.CONC,pat:0,tx:3});for(let k=0;k<5;k++){const u=-a*.68+(k%3)*a*.58,w=k<3?-b*.5:b*.5,q=b*(k%2?.3:.38);at(u,w,{a:q,h:6+k%2*3,mt:K.RB,mw:K.METAL,pat:8,tx:1,q:8});at(u,w,{a:q*.94,h:2.6,z0:z0+6+k%2*3,pr:1,mt:K.RB,mw:K.METAL,pat:8,tx:1,q:8});}
   for(let k=0;k<3;k++)at(0,-b*.12+k*1.7,{a:a*.95,b:.5,sh:1,h:2.6+k*.5,mt:k===1?K.RA2:K.METAL,mw:K.METAL,pat:8});for(let k=0;k<2;k++)at(a*(.18+k*.4),-b*.02,{a:.5,b:b*.8,sh:1,h:3.4,mt:K.METAL,mw:K.METAL,pat:8});
   for(const[u,w,hh]of[[a*.72,b*.62,26],[a*.45,b*.72,21]]){at(u,w,{a:2.4,h:3,sh:2,n:8,mt:K.METAL,mw:K.METAL,pat:8});at(u,w,{a:1.25,h:hh,mt:K.DARK,mw:K.WB,pat:8});const[X,Y]=P(u,w);this.emit.push({x:X,y:Y,z:z0+hh,k:'fiamma',b:id});this.light(X,Y,16,.5,0)}break}
  case'lab':{at(0,0,{a,b,sh:2,n:6,h:3,rim:.5,mt:K.PAINT,mw:K.PAINT,pat:2,tx:3});at(0,0,{a:a*.78,b:b*.78,sh:2,n:6,h:7.5,cut:.52,mt:K.PAINT,mw:K.PAINT,pat:2,rim:.5,tx:7});at(0,0,{a:a*.42,b:b*.42,h:6.5,pr:1,mt:K.GLASS,mw:K.GLASS,pat:7,tx:12,q:8});for(let k=0;k<3;k++){const an=k/3*TAU+.5;at(cos(an)*a*.72,sin(an)*b*.72,{a:2.3,h:12,mt:K.COLD,mw:K.PAINT,pat:5,rim:.6,tx:10});}this.light(x,y,a*1.5,.7,1);this.mast(...P(a*.7,0),z0+7,9);break}
  case'caserma':{at(0,0,{a,b,sh:1,h:.7,mt:K.CONC,mw:K.CONC,pat:0,tx:3});at(0,0,{a,b,sh:1,h:5,cut:.86,mt:K.CONC,mw:K.MIL,pat:9});for(const u of[-1,1])for(const w of[-1,1]){at(u*a*.86,w*b*.86,{a:2.6,sh:2,n:6,h:9.5,mt:K.MIL,mw:K.MIL,pat:9,rim:.8,tx:10});}at(-a*.3,-b*.35,{a:a*.4,b:b*.24,sh:1,h:7,mt:K.MIL,mw:K.MIL,pat:9,tx:3,rim:.5});at(-a*.3,b*.38,{a:a*.4,b:b*.22,h:5,sh:1,pr:3,mt:K.MIL,mw:K.MIL,pat:4,tx:9});at(a*.45,0,{a:min(a,b)*.34,h:1.3,mt:K.WALK,mw:K.HAZ,tx:8});break}
  case'tempio':{const m=min(a,b);S({x,y,a:m,sh:3,n:8,k:.1,h:9,pr:5,p:4,mt:K.TRIM,mw:K.WB,pat:6,tx:0,c2:K.RA2});S({x,y,a:m*.5,sh:2,n:8,h:19,cut:.62,mt:K.TRIM,mw:K.WA,pat:5,rim:.7});S({x,y,a:m*.3,h:14,pr:1,mt:K.GLOW,mw:K.GLOW,pat:0,tx:1,c2:K.TRIM,q:6});for(let k=0;k<8;k++){const an=(k+.5)/8*TAU;at(cos(an)*m*.86,sin(an)*m*.86,{a:.95,sh:2,n:4,h:13,pr:0,mt:K.GLOW,mw:K.TRIM,pat:0})}this.light(x,y,m*1.7,.9,1);break}
  case'ospedale':{at(0,0,{a,b,sh:1,h:1,mt:K.WALK,mw:K.WALK,pat:0});at(0,0,{a:a*.92,b:b*.34,sh:1,h:9,mt:K.PAINT,mw:K.PAINT,pat:2,rim:.6});at(0,0,{a:a*.3,b:b*.92,sh:1,h:11,mt:K.PAINT,mw:K.PAINT,pat:2,rim:.6});at(0,0,{a:a*.16,b:b*.5,sh:1,h:11.9,mt:K.COLD,mw:K.PAINT,pat:0});at(0,0,{a:a*.42,b:b*.17,sh:1,h:11.9,mt:K.COLD,mw:K.PAINT,pat:0});at(a*.68,b*.68,{a:b*.26,h:2,mt:K.CONC,mw:K.CONC,tx:8});this.light(x,y,a*1.3,.6,1);break}
  case'reattore':{at(0,0,{a,b,sh:1,h:.9,mt:K.CONC,mw:K.CONC,tx:3});for(const u of[-1,1]){at(u*a*.5,-b*.2,{a:b*.56,h:15,mt:K.WALK,mw:K.CONC,pat:8,tx:11,g2:K.GLOW});const[X,Y]=P(u*a*.5,-b*.2);this.emit.push({x:X,y:Y,z:z0+15,k:'vapore',b:id})}at(0,b*.62,{a:a*.8,b:b*.24,sh:1,h:7,mt:K.RB,mw:K.WB,pat:2,tx:7});for(let k=0;k<5;k++)at(-a*.7+k*a*.35,b*.24,{a:1.1,h:6,mt:K.COLD,mw:K.METAL,pat:8});this.light(x,y,a*1.2,.5,1);break}
  case'mercato':{at(0,0,{a,b,sh:2,n:8,h:.7,mt:K.PLAZA,mw:K.WALK,tx:2});for(let k=0;k<15;k++){const an=k*2.4,d=.2+sqrt(k/15)*.72,s=1.9+r()*.8;at(cos(an)*a*d,sin(an)*b*d,{a:s*1.25,b:s,sh:1,rot:rot+(k&1)*1.57,h:2.5+r(),pr:7,mt:[K.AWN1,K.AWN2,K.TRIM,K.AWN2][k%4],mw:[K.AWN1,K.AWN2,K.TRIM,K.AWN2][k%4],pat:0,tx:0});if(k%4===0)this.light(...P(cos(an)*a*d,sin(an)*b*d),7,.9,0)}break}
  }}
 landmark(cap){const v=this.v,x=HW,y=HW,q=cap?24:18,B=this.bld(x,y,this.r()*TAU,q,q,cap?66:44,cap?'landmark':'tempio',v.fam),z0=B.z0,S=o=>this.solid({z0,bid:B.id,rot:B.rot,x,y,...o}),n=cap?12:8;
  S({a:q,sh:2,n:n,h:1.6,mt:K.PLAZA,mw:K.TRIM,pat:0,tx:2});S({a:q*.8,sh:2,n:n,h:3.2,mt:K.WALK,mw:K.TRIM,pat:6,tx:1,q:n});
  for(let k=0;k<n;k++){const an=(k+.5)/n*TAU+B.rot,X=x+cos(an)*q*.9,Y=y+sin(an)*q*.9;this.solid({z0,bid:B.id,rot:an,x:X,y:Y,a:cap?1.5:1.2,sh:2,n:4,h:cap?(k%2?17:11):9,mt:K.GLOW,mw:K.TRIM,pat:5});this.light(X,Y,9,.8,1)}
  const b2=(o)=>{const B2={...B,...o};this.make(B2,v.fam)};const F=v.fam;
  if(cap){// il cuore della capitale: la famiglia della razza portata alla scala di un monumento
   if(F==='torri'||F==='canne'){S({a:q*.62,h:18,sh:2,n:12,pr:5,p:3,mt:K.RA,mw:K.WA,pat:1,tx:5});S({a:q*.38,h:44,sh:0,rim:1,mt:K.RA2,mw:K.WA,pat:5,tx:2});S({a:q*.27,h:58,sh:2,n:8,rim:1,mt:K.RA,mw:K.WB,pat:1,tx:12,q:8});for(let k=0;k<6;k++){const an=k/6*TAU+B.rot;this.solid({z0,bid:B.id,rot:an,x:x+cos(an)*q*.52,y:y+sin(an)*q*.52,a:q*.13,h:26+k%2*9,rim:.7,mt:K.RA,mw:K.WA,pat:1,tx:10})}this.mast(x,y,z0+58,14)}
   else if(F==='cupole'||F==='gusci'){S({a:q*.68,h:13,sh:2,n:12,mt:K.TRIM,mw:K.WA,pat:6,rim:.8});S({a:q*.6,z0:z0+12,h:24,pr:1,mt:K.RA,mw:K.RA,pat:4,tx:12,q:12});for(let k=0;k<6;k++){const an=k/6*TAU+B.rot;this.solid({z0,bid:B.id,rot:an,x:x+cos(an)*q*.62,y:y+sin(an)*q*.62,a:q*.2,h:19,pr:1,mt:K.RA2,mw:K.WA,pat:0,tx:1,q:6})}S({a:2.6,h:50,sh:2,n:6,mt:K.GLOW,mw:K.TRIM,pat:5});this.mast(x,y,z0+50,10)}
   else if(F==='guglie'||F==='blocchi'){S({a:q*.7,h:12,sh:3,n:6,k:.14,pr:5,p:3,mt:K.RA2,mw:K.WB,pat:6});S({a:q*.44,h:70,sh:3,n:6,k:.2,pr:2,p:.85,mt:K.RA,mw:K.RA,pat:5,tx:1,q:6});for(let k=0;k<6;k++){const an=k/6*TAU+B.rot+.26;this.solid({z0,bid:B.id,rot:an,x:x+cos(an)*q*.5,y:y+sin(an)*q*.5,a:q*.17,sh:F==='guglie'?3:2,n:F==='guglie'?4:6,k:.2,h:36-k%2*10,pr:F==='guglie'?2:0,p:1,rim:.8,mt:k%2?K.RA2:K.RA,mw:F==='guglie'?(k%2?K.RA2:K.RA):K.WA,pat:5,tx:F==='guglie'?1:3})}}
   else{S({a:q*.72,h:42,sh:2,n:8,pr:5,p:6,mt:K.RA,mw:K.WA,pat:6,tx:5});S({a:q*.24,h:52,sh:2,n:8,mt:K.TRIM,mw:K.WB,pat:3,tx:11,g2:K.GLOW});for(let k=0;k<4;k++){const an=k/4*TAU+B.rot;this.solid({z0,bid:B.id,rot:an,x:x+cos(an)*q*.42,y:y+sin(an)*q*.42,a:q*.42,b:1.8,sh:1,h:30,pr:7,mt:K.TRIM,mw:K.TRIM,pat:0})}this.mast(x,y,z0+52,8)}
   this.light(x,y,q*1.6,.8,1)}
  else b2({a:q*.62,b:q*.62,h:36,kind:'tempio'});
  this.take(x,y,0,q+1,q+1,1);B.name=cap?pick(this.r,NOMI.landmark)+' di '+v.name:'Santuario di '+v.name;return B}
 build(){const v=this.v,r=this.r=rng(v.seed*7919+v.race.seed*31+11);this.roads();this.terrain();this.land=this.landmark(v.cap);
  const dir=(x,y)=>{const f=(X,Y)=>this.RD[(clamp(Y,0,W-1)*RES|0)*N1+(clamp(X,0,W-1)*RES|0)];return atan2(f(x,y+2)-f(x,y-2),f(x+2,y)-f(x-2,y))+PI/2};
  // luoghi speciali: per prima cosa, con posto garantito
  const want=[['porto',19,14,96,20],['caserma',13,11,78,22],['lab',10,10,66,22],['ospedale',11,9,56,24],['reattore',12,10,98,18],['raffineria',14,11,100,18],['serra',12,10,88,24],['mercato',10,10,58,20],['serra',11,7,104,16],['tempio',9,9,74,26],['raffineria',11,9,106,14]];
  for(const[k,a,b,R0,dr]of want){if(!v.cap&&(k==='reattore'&&r()<.3))continue;for(let t=0;t<900;t++){const an=r()*TAU,R=R0+(r()-.5)*2*(dr+t*.05),x=HW+cos(an)*R,y=HW+sin(an)*R,s=t>600?.72:t>300?.86:1,rot=dir(x,y);if(R>CR+8||!this.free(x,y,rot,a*s,b*s))continue;
    const h0=this.gz(x,y);if(abs(this.gz(x+a*.7,y)-h0)>5.8||abs(this.gz(x,y+b*.7)-h0)>5.8)continue;const B=this.bld(x,y,rot,a*s,b*s,12,k,v.fam);this.flat(x,y,rot,a*s,b*s,h0);this.special(k,B);this.take(x,y,rot,a*s+1,b*s+1);B.name=NOMI[k][0];break}}
  // tessuto urbano: dal grande al piccolo, finché non resta che un vicolo
  const cls=[[600,11,15.5],[2600,8,11.5],[2600,5.2,8],[1500,3.6,5],[700,2,3]];
  for(const[tries,lo,hi]of cls)for(let t=0;t<tries;t++){const an=r()*TAU,R=sqrt(r())*(CR+4),x=HW+cos(an)*R,y=HW+sin(an)*R,oc=this.oc[(y|0)*W+(x|0)];if(oc)continue;const c=1-R/CR;let a=lerp(lo,hi,r()),b=a*(.62+.38*r());if(a>10&&R>90&&r()<.5)continue;const rot=dir(x,y);if(!this.free(x,y,rot,a,b,1))continue;
    const tall=a<3.2?3+r()*4.5:(7+a*1.3)*(.6+c*1.5)*(.55+r()*.95)*(v.cap?1.12:1),f=r()<.72?v.fam:v.fam2,B=this.bld(x,y,rot,a,b,min(tall,50),a<3.2?'capanno':tall>22?'torre':'casa',f);
    if(a<3.2)this.hut(B,f);else this.make(B,f);this.take(x,y,rot,a+.5,b+.5,1);B.name=B.kind==='capanno'?'Deposito':pick(B.r,NOMI[B.kind==='torre'?'torre':'casa']);
    if(a>4&&r()<.8){const p=[x+cos(rot)*(a+.6),y+sin(rot)*(a+.6)];this.light(p[0],p[1],6,.55,r()<.6?0:1)}if(tall>20&&r()<.5)this.emit.push({x,y,z:B.z0+B.h,k:'fumo',b:B.id})}
  this.fill();this.s0=this.sol.length;this.arrive();this.milit();this.finish()}
 // la carne entra da un altro lato: si rifà solo ciò che ne dipende
 reorigin(oa){this.v.o.oa=oa;this.sol.length=this.s0;this.r=rng(this.v.seed*7919+5);this.arrive();this.milit();const L=this.L;for(const k of['AR','FH','PH','MV','MO','MM','MS','MA'])L[k]=this[k];this.tab();L.mw=this.sMw;L.ready=0;L.busy=0;L.row=0;L.st=0}
 flat(x,y,rot,a,b,z){const S=RES,R=hypot(a,b),cs=cos(rot),sn=sin(rot);for(let Y=max(0,(y-R)*S|0);Y<=min(N1-1,(y+R)*S);Y++)for(let X=max(0,(x-R)*S|0);X<=min(N1-1,(x+R)*S);X++){const dx=(X+.5)/S-x,dy=(Y+.5)/S-y;if(abs(dx*cs+dy*sn)<a+.5&&abs(-dx*sn+dy*cs)<b+.5){const i=Y*N1+X;this.H[i]=z;this.MT[i]=K.WALK}}}
 hut(B,f){const{x,y,rot,a,b,h,z0,id,r}=B,S=o=>this.solid({z0,bid:id,rot,x,y,...o}),q=floor(r()*4),mt=[K.RA,K.RB,K.WB,K.RA][q],round_=f==='cupole'||f==='alveari'||f==='canne';
  if(round_){S({a:b,h:h*.6,mt,mw:K.WA,pat:6});S({a:b*.95,z0:z0+h*.55,h:b*.8,pr:1,mt,mw:mt,tx:1,q:5})}else if(f==='guglie'||f==='gusci')S({a,b,sh:f==='gusci'?0:2,n:5,h:h*1.1,pr:f==='gusci'?8:2,p:f==='gusci'?4:.7,mt,mw:K.WA,pat:4,tx:f==='gusci'?0:1,q:5});else{S({a,b,sh:f==='blocchi'?2:1,n:6,h:h*.8,mt,mw:K.WB,pat:2,rim:.5,tx:0});if(r()<.5)S({a:a*.45,b:b*.45,sh:1,h:h*1.15,mt:K.METAL,mw:K.METAL,tx:10})}}
 // lampioni, verde, massi, relitti
 fill(){const r=this.r,v=this.v,B=v.B0,{H,MT}=this;
  for(const e of this.edges){const n=max(1,round(e.l/(e.w>3?19:30)));const nx=-(e.b.y-e.a.y)/e.l,ny=(e.b.x-e.a.x)/e.l,R=hypot((e.a.x+e.b.x)/2-HW,(e.a.y+e.b.y)/2-HW);if(R>CR+22)continue;for(let k=0;k<n;k++){if(r()<.2)continue;const t=(k+.5)/n,s=(k+e.i)%2?1:-1,x=lerp(e.a.x,e.b.x,t)+nx*s*(e.w+1.1),y=lerp(e.a.y,e.b.y,t)+ny*s*(e.w+1.1);this.lamp(x,y,v.coldLamp?K.COLD:K.LAMP,e.w>3?6.5:5,e.w>3?12:9,.95)}}
  const plant=(x,y,s,k)=>{const o={x,y,z0:this.gz(x,y),bid:0,rot:r()*TAU,pat:0};
   if(k==='albero'){this.solid({...o,a:s,b:s*.86,h:s*1.75,pr:9,mt:r()<.5?K.VEG:K.VEG2,mw:K.VEG,sh:3,n:5+floor(r()*3),k:.16,tx:4,cut:0})}
   else if(k==='fungo'){this.solid({...o,a:s*.3,h:s*2,mt:K.PALE,mw:K.PALE});this.solid({...o,z0:o.z0+s*1.35,a:s,b:s*.9,h:s*.75,pr:1,mt:r()<.6?K.VEG:K.VEG2,mw:K.PALE,tx:r()<.5?10:14,c2:K.PALE})}
   else if(k==='corallo'){for(let j=0;j<5;j++){const a=j*1.26+r(),d=s*.55;this.solid({...o,x:x+cos(a)*d,y:y+sin(a)*d,a:s*.3,h:s*(1+r()*1.6),mt:j%2?K.VEG:K.VEG2,mw:j%2?K.VEG:K.VEG2,tx:10})}if(r()<.4)this.light(x,y,s*3.6,.7,1)}
   else if(k==='cristallo'){for(let j=0;j<4;j++){const a=j*1.6+r(),d=s*.45;this.solid({...o,x:x+cos(a)*d,y:y+sin(a)*d,rot:a,a:s*.42,sh:2,n:5,h:s*(1.2+r()*2.2),pr:2,p:.6,mt:K.VEG2,mw:K.VEG2})}if(r()<.5)this.light(x,y,s*3.2,.6,1)}
   else if(k==='secco'){for(let j=0;j<5;j++){const a=j*1.26+r();for(let q=0;q<s*1.6;q+=.5){const X=(x+cos(a)*q)*RES|0,Y=(y+sin(a)*q)*RES|0,i=Y*N1+X;if(i>0&&i<N1*N1){const z=o.z0+s*1.5+q*.6;if(z>H[i]){H[i]=z;MT[i]=K.BARK;this.SID[i]=0}}}}}
   else if(k==='cactus'){this.solid({...o,a:s*.4,h:s*2.2,mt:K.VEG,mw:K.VEG,tx:1,q:6});for(const j of[0,2.6])this.solid({...o,x:x+cos(j)*s*.8,y:y+sin(j)*s*.8,a:s*.28,h:s*1.5,mt:K.VEG,mw:K.VEG})}
   else if(k==='abete'){this.solid({...o,a:s*.9,sh:3,n:7,k:.2,h:s*2.6,pr:2,p:.9,mt:K.VEG,mw:K.VEG,tx:2,c2:K.VEG2})}
   else this.solid({...o,a:s,b:s*.7,sh:3,n:4,k:.18,h:s*.9,pr:9,mt:K.ROCK,mw:K.ROCK})};
  const kinds={umido:['albero','albero','albero','fungo'],desertico:['cactus','masso','masso','secco'],glaciale:['abete','abete','masso','cristallo'],morente:['secco','cristallo','masso','secco'],vulcanico:['masso','secco','masso','masso'],fungino:['fungo','fungo','fungo','albero'],oceanico:['albero','albero','corallo','albero'],abissale:['corallo','corallo','corallo','cristallo']}[v.biome]||['albero'];
  const dens=v.biome==='desertico'||v.biome==='vulcanico'?1500:2600;
  for(let t=0;t<dens;t++){const x=4+r()*(W-8),y=4+r()*(W-8),R=hypot(x-HW,y-HW);if(this.oc[(y|0)*W+(x|0)])continue;const inn=R<CR+4;if(!inn&&(nb(x*.9,y*.9+40)<.42||R>184))continue;const s=inn?1.2+r()*1.5:1.6+r()*r()*(v.biome==='fungino'?6.5:3.6),k=pick(r,kinds);if(inn&&k==='masso')continue;if(!this.free(x,y,0,s,s,1))continue;plant(x,y,s,k);this.take(x,y,0,s+.4,s+.4,1,4)}
 }
 // ---- la carne: quando raggiunge ogni punto ----
 arrive(){const r=this.r,g=HW,n=g*g,v=this.v,oa=v.o.oa??r()*TAU,R0=CR*(.86+r()*.2);this.ox=HW+cos(oa)*R0;this.oy=HW+sin(oa)*R0;this.oa=oa;
  const C=new Float32Array(n),D=new Float32Array(n).fill(1e9);for(let y=0;y<g;y++)for(let x=0;x<g;x++){const o=this.oc[(y*2)*W+x*2],v1=abs(nb(x*1.15+20,y*1.15+70)*2-1),v2=abs(nb(x*2.6+90,y*2.6)*2-1);C[y*g+x]=(o===2?.75:o===1?1.55:o===3?1.7:1)*(.32+min(1,v1*2.1)*.85+min(1,v2*2)*.35)}
  const hp=new Int32Array(n*4),hk=new Float32Array(n*4);let m=0;const push=(k,i)=>{let c=m++;while(c>0){const p=c-1>>1;if(hk[p]<=k)break;hk[c]=hk[p];hp[c]=hp[p];c=p}hk[c]=k;hp[c]=i};
  const s=(this.oy/2|0)*g+(this.ox/2|0);D[s]=0;push(0,s);while(m){const d=hk[0],i=hp[0];m--;if(m){const k=hk[m],q=hp[m];let c=0;for(;;){let a=c*2+1;if(a>=m)break;if(a+1<m&&hk[a+1]<hk[a])a++;if(k<=hk[a])break;hk[c]=hk[a];hp[c]=hp[a];c=a}hk[c]=k;hp[c]=q}if(d>D[i])continue;const x=i%g,y=i/g|0;
   for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v)continue;const X=x+u,Y=y+v;if(X<0||Y<0||X>=g||Y>=g)continue;const j=Y*g+X,nd=d+C[j]*(u&&v?1.414:1);if(nd<D[j]){D[j]=nd;push(nd,j)}}}
  // resa in quota di superficie: con carne = 0.5 è coperta metà della città
  const vals=[];for(let y=0;y<g;y+=2)for(let x=0;x<g;x+=2)if(hypot(x*2-HW,y*2-HW)<CR+14)vals.push(D[y*g+x]);vals.sort((a,b)=>a-b);const mx=vals[vals.length-1],T=new Float32Array(1025);for(let k=0,j=0;k<=1024;k++){const q=k/1024*mx;while(j<vals.length&&vals[j]<=q)j++;T[k]=j/vals.length}
  this.ar=D.map(d=>{const q=min(1023.99,d/mx*1024),k=q|0;return d>mx?1+(d/mx-1)*.8:lerp(T[k],T[k+1],q-k)});
  // a grana fine: tentacoli che corrono avanti al fronte
  const A=this.AR=new Float32Array(N1*N1),F=this.FH=new Uint8Array(N1*N1),PH=this.PH=new Uint8Array(N1*N1),ar=this.ar;
  for(let y=0,i=0;y<N1;y++){const fy=min(g-1.001,y/4),Y=fy|0,b=fy-Y;for(let x=0;x<N1;x++,i++){const fx=min(g-1.001,x/4),X=fx|0,a=fx-X,q=Y*g+X,e=(ar[q]*(1-a)+ar[q+1]*a)*(1-b)+(ar[q+g]*(1-a)+ar[q+g+1]*a)*b,n=NT[(y&255)<<8|x&255],n2=NT[((x*2+y+99)&255)<<8|(y*2-x&255)],v=max(1-abs(n-.5)*13,(1-abs(n2-.5)*9)*.7),l=WH[((y+40)&255)<<8|(x&255)];
    PH[i]=(e*900)&255;A[i]=e+.02-(v>0?v*.075:0)-(l-.4)*.05+(n2-.5)*.03;const big=nb(x*.55+7,y*.55+31);const L2=WH[(((y>>1)+70)&255)<<8|((x>>1)+20&255)],vr=max(0,1-abs(n-.5)*13);F[i]=clamp((L2*L2*6.2+l*l*1.5+max(0,big-.5)*10+vr*1.9+.3)*8,0,255)}}
  box(F,3);
  // guglie di carne
  this.spires=[];for(let t=0;t<900&&this.spires.length<54;t++){const an=r()*TAU,R=sqrt(r())*(CR+20),x=HW+cos(an)*R,y=HW+sin(an)*R;if(this.spires.some(s=>hypot(s.x-x,s.y-y)<19))continue;const s={x,y,h:10+r()*r()*21,q:2.6+r()*2.4,ar:this.arAt(x,y)};this.spires.push(s);const Rr=s.q*2;for(let Y=max(0,(y-Rr)*RES|0);Y<min(N1,(y+Rr)*RES);Y++)for(let X=max(0,(x-Rr)*RES|0);X<min(N1,(x+Rr)*RES);X++){const dx=(X+.5)/RES-x,dy=(Y+.5)/RES-y,th=atan2(dy,dx),d=hypot(dx,dy)/Rr/(1+.22*sin(th*5+R));if(d<1){const j=Y*N1+X;F[j]=max(F[j],min(255,s.h*8*pow(1-d,1.7)))}}}
 }
 arAt(x,y){const g=HW,X=clamp(x/2|0,0,g-1),Y=clamp(y/2|0,0,g-1);return this.ar[Y*g+X]}
 // ---- strati militari: ogni cella sa a quale livello di allarme emerge dal suolo ----
 ov(x,y,rot,a,b,h,m,thr,o={}){const{sh=0,pat=9,mw=m,pr=0,wet=0,over=0,tx=0}=o,sid=this.sol.length;this.sol.push({mw,pat,b:0,z0:this.gz(x,y),mil:1});const S=RES,R=hypot(a,b)+.5,cs=cos(rot),sn=sin(rot);for(let Y=max(0,(y-R)*S|0);Y<=min(N1-1,(y+R)*S);Y++)for(let X=max(0,(x-R)*S|0);X<=min(N1-1,(x+R)*S);X++){const dx=(X+.5)/S-x,dy=(Y+.5)/S-y,u=(dx*cs+dy*sn)/a,w=(-dx*sn+dy*cs)/b,au=abs(u),aw=abs(w);if(sh?u*u+w*w>1:au>1||aw>1)continue;const i=Y*N1+X,q=this.oc[(Y>>1)*W+(X>>1)];if(!over&&(q===1||(q===3&&!wet)))continue;
   let z=h,mm=m;if(pr===3)z=h*sqrt(max(0,1-w*w));if(pr===7)z=h*(1-aw*.8);if(tx===1&&(floor(((u*a)+99)/1.4)&1))mm=K.HAZ;if(tx===2&&(aw>.72||au>.9))mm=K.CONC;if(tx===3&&((au<.12&&aw<.5)||(aw<.16&&au<.36)))mm=K.COLD;if(tx===4&&((au*a*1.3+99)%1<.25))z-=.4;
   const hq=clamp(128+z*4,0,255);if(this.MV[i]&&this.MO[i]>=hq&&h>0)continue;this.MV[i]=round(thr*50);this.MO[i]=hq;this.MM[i]=mm;this.MS[i]=sid;{const f=(1-au)*a<(1-aw)*b;this.MA[i]=(((f?(u>0?0:PI):(w>0?PI/2:-PI/2))+rot)/TAU*256+512)&255}}}
 milit(){const n=N1*N1,r=this.r;this.MV=new Uint8Array(n);this.MO=new Uint8Array(n);this.MM=new Uint8Array(n);this.MS=new Uint16Array(n);this.MA=new Uint8Array(n);this.flood=[];this.check=[];this.tents=[];this.guns=[];this.shields=[];this.tanks=[];
  const inC=(x,y,m=10)=>hypot(x-HW,y-HW)<CR+m,roadAt=(x,y)=>this.RD[(clamp(y,0,W-1)*RES|0)*N1+(clamp(x,0,W-1)*RES|0)]<66;
  const arc=(cx,cy,R,thr,full)=>{const st=2.2,m=TAU*R/st|0;let last=-99;for(let k=0;k<m;k++){const a=k/m*TAU,x=cx+cos(a)*R,y=cy+sin(a)*R;if(!inC(x,y)||x<4||y<4||x>W-4||y>W-4)continue;const oc=this.oc[(y|0)*W+(x|0)];if(oc===1)continue;const t=thr+hash(k,R|0,3)*.35;
     const A4=4.5*st/R,run=roadAt(x,y)&&roadAt(cx+cos(a+A4)*R,cy+sin(a+A4)*R)&&roadAt(cx+cos(a-A4)*R,cy+sin(a-A4)*R);if(roadAt(x,y)&&!run){this.ov(x,y,a+PI/2,1.3,.55,2.2,K.HAZ,thr-.1,{tx:1,pat:0});if(k-last>9&&hash(k,2,R|0)<.35)this.check.push({x,y,a,thr})}
     else{this.ov(x,y,a+PI/2,1.25,1,6.4,K.CONC,t,{tx:2,mw:K.CONC});if(k-last>=11){last=k;this.ov(x,y,a,1.9,1.9,11,K.MIL,t,{mw:K.MIL,tx:2});this.flood.push({x,y,z:this.gz(x,y)+11.5,a,ph:hash(k,7,1)*6,thr:t+.15,ar:this.arAt(x,y)})}}}};
  arc(this.ox,this.oy,72,1.75);arc(this.ox,this.oy,128,2.55);arc(HW,HW,this.v.cap?46:42,3.35);
  // posti di blocco agli incroci
  const big=this.nodes.filter(q=>q.e.length>2&&q.e.some(e=>e.w>3)&&inC(q.x,q.y,0)).sort((a,b)=>hash(a.i,3,9)-hash(b.i,3,9)).slice(0,14);
  big.forEach((q,j)=>{const e=q.e.find(e=>e.w>3),o=e.a===q?e.b:e.a,a=atan2(o.y-q.y,o.x-q.x),t=.35+j*.075;for(const s of[-1,1]){const d=5.5+(s>0?2.6:0),x=q.x+cos(a)*d-sin(a)*s*e.w*.52,y=q.y+sin(a)*d+cos(a)*s*e.w*.52;this.ov(x,y,a+PI/2,e.w*.42,.5,1.7,K.HAZ,t,{tx:1,pat:0})}const x=q.x+cos(a)*7-sin(a)*(e.w+1.4),y=q.y+sin(a)*7+cos(a)*(e.w+1.4);this.ov(x,y,a,1.5,1.3,3.6,K.MIL,t+.1,{over:0,mw:K.MIL});this.check.push({x:q.x+cos(a)*6.5,y:q.y+sin(a)*6.5,a:a+PI/2,thr:t,n:q,e});this.flood.push({x,y,z:this.gz(x,y)+7,a,ph:j,thr:1+j*.05,ar:this.arAt(x,y),small:1})});
  const spot=(a,b,ok)=>{for(let t=0;t<700;t++){const an=r()*TAU,R=24+r()*(CR-10),x=HW+cos(an)*R,y=HW+sin(an)*R,o=r()*TAU;const X=x|0,Y=y|0;if(!ok(x,y))continue;let f=1;const cs=cos(o),sn=sin(o);for(let v=-b;v<=b&&f;v+=1.5)for(let u=-a;u<=a;u+=1.5){const q=this.oc[clamp(y+u*sn+v*cs|0,0,W-1)*W+clamp(x+u*cs-v*sn|0,0,W-1)];if(q===1||q===3||q===2){f=0;break}}if(f)return{x,y,rot:o}}return null};
  const away=(x,y)=>this.arAt(x,y);
  // ospedali da campo
  for(let k=0;k<5;k++){const s=spot(5.5,4,(x,y)=>away(x,y)>.3&&!this.tents.some(q=>hypot(q.x-x,q.y-y)<34))||spot(3,3,(x,y)=>away(x,y)>.25);if(!s)continue;const t=1.6+k*.16;for(let j=-1;j<=1;j++)this.ov(s.x-sin(s.rot)*j*3.1,s.y+cos(s.rot)*j*3.1,s.rot,3.9,1.35,3.4,K.MED,t+abs(j)*.1,{pr:3,pat:0,tx:3,mw:K.MED});this.tents.push({...s,thr:t});this.flood.push({x:s.x+4,y:s.y+4,z:this.gz(s.x,s.y)+7,a:0,ph:k,thr:t+.2,ar:away(s.x,s.y),small:1})}
  // trincee a zig-zag davanti alla seconda cerchia
  for(const[R,t]of[[118,2.7],[134,3]])for(let k=0;k<TAU*R/2;k++){const a=k/(TAU*R/2)*TAU,q=R+(abs((k%16)-8)-4)*.9,x=this.ox+cos(a)*q,y=this.oy+sin(a)*q;if(!inC(x,y,16)||roadAt(x,y))continue;const o=this.oc[clamp(y|0,0,W-1)*W+clamp(x|0,0,W-1)];if(o===1||o===3)continue;this.ov(x,y,a+PI/2,1.4,2.1,1.5,K.SAND,t+hash(k>>3,1,1)*.4,{sh:1,pat:0,tx:4});this.ov(x,y,a+PI/2,1.5,.95,-2.6,K.DARK,t+hash(k>>3,1,1)*.4,{pat:0})}
  // piazzole d'artiglieria, lontane dal focolaio
  for(let k=0;k<5;k++){const s=spot(3.4,3.4,(x,y)=>away(x,y)>.62&&!this.guns.some(q=>hypot(q.x-x,q.y-y)<20));if(!s)continue;const t=3.2+k*.2;for(let j=0;j<14;j++){const a=j/14*TAU;this.ov(s.x+cos(a)*3.5,s.y+sin(a)*3.5,a+PI/2,.95,.6,1.6,K.SAND,t,{sh:1,pat:0,tx:4})}this.guns.push({x:s.x,y:s.y,thr:t+.1,ph:k*1.7,ar:away(s.x,s.y),a:0})}
  // cupole di quarantena
  const near=this.B.filter(b=>b&&b.kind!=='capanno'&&!b.pads&&b!==this.land).sort((a,b)=>hash(a.id,5,5)-hash(b.id,5,5));for(const b of near){if(this.shields.length>=4)break;const q=this.arAt(b.x,b.y);if(q<.12||q>.75||this.shields.some(s=>hypot(s.x-b.x,s.y-b.y)<44))continue;this.shields.push({x:b.x,y:b.y,z:b.z0,r:max(13,hypot(b.a,b.b)*1.25,b.h*.8),thr:2.15+this.shields.length*.3,ar:q,b:b.id})}
 }
 finish(){const n=N1*N1;this.RR=this.RD.map((v,i)=>v<55?2+min(6,(55-v)/3|0):v<64&&!this.SID[i]?1:0);this.HB=this.H.slice();box(this.HB,3);this.tab();
  const L1={N:N1,S:RES,H:this.H,MT:this.MT,SID:this.SID,A:this.A,U:this.U,EG:this.EG,LI:this.LI,AR:this.AR,HB:this.HB,FH:this.FH,PH:this.PH,RR:this.RR,MV:this.MV,MO:this.MO,MM:this.MM,MS:this.MS,MA:this.MA};
  for(const L of[L1]){const c=L.N*L.N;L.Z=new Float32Array(c);L.M=new Uint8Array(c);L.CL=new Float32Array(c);L.SH=new Float32Array(c);L.NL=new Float32Array(c);L.GS=0;L.CB=new Float32Array(97*97);L.CS=new Float32Array(97*97);L.TP=new Uint32Array(c);L.TS=new Float32Array(c);L.TI=new Uint8Array(c);L.row=0;L.ready=0;const E=L.ED=new Uint8Array(c);for(let y=0,i=0;y<L.N;y++)for(let x=0;x<L.N;x++,i++){const dx=x/L.S-HW,dy=y/L.S-HW,d=dx*dx+dy*dy;if(d>22500)E[i]=min(255,(sqrt(d)-150)*4.6)}}
  this.L=L1}
 tab(){const so=this.sol,m=so.length,sMw=new Uint8Array(m),sP=new Uint8Array(m),sS=new Uint8Array(m),sB=new Uint16Array(m),sZ=new Float32Array(m);so.forEach((s,i)=>{sMw[i]=s.mw;sP[i]=s.pat;sS[i]=s.sm||0;sB[i]=s.b;sZ[i]=s.z0});
  for(const q of this.nodes)q.ar=this.arAt(q.x,q.y);for(const b of this.B)if(b){b.ar=this.arAt(b.x,b.y)}this.sMw=sMw;this.sP=sP;this.sS=sS;this.sB=sB;this.sZ=sZ}
}
// ---------- vista ----------
const SUN=[-.66,-.24,.71],DROP=hypot(1,SKEW)*SUNT;
const WLT=Float32Array.from({length:256},(_,a)=>-(-0)+cos(a/256*TAU)*SUN[0]*1.35+sin(a/256*TAU)*SUN[1]*1.35);
const TXN=new Float32Array(NM).fill(.18);for(const[k,v]of[[K.GND,.55],[K.GND2,.55],[K.ROCK,.9],[K.VEG,.8],[K.VEG2,.8],[K.PLANT,.9],[K.RUB,1.8],[K.CHAR,1.4],[K.ASH,1.2],[K.PAINT,.25],[K.GLASS,.3],[K.ROAD,.16],[K.WALK,.14],[K.PLAZA,.2],[K.METAL,.35],[K.BARK,1],[K.SAND,1]])TXN[k]=v;
const BIAS=new Float32Array(NM);BIAS[K.ROAD]=-.75;BIAS[K.WALK]=-.55;BIAS[K.PLAZA]=-.6;BIAS[K.TRIM]=.25;BIAS[K.DARK]=-1.5;BIAS[K.GND]=-.5;BIAS[K.GND2]=-.45;BIAS[K.CHAR]=-.2;
const FLE=new Uint8Array(NM);for(const k of[K.FLESH,K.MEMB,K.GUM,K.DEADF])FLE[k]=1;
// cella impacchettata: materiale 6 bit, luce propria 8, sole 8, lampade 7+1
const pack=(m,ga,gs,li)=>{let a=(ga+4)*21|0,b=gs*55|0;a=a<0?0:a>232?232:a;b=b<0?0:b>255?255:b;return m|a<<6|b<<14|li<<22};
const BLD=[K.WA,K.RA,K.WB,K.RB,K.RA2,K.TRIM];for(const k of BLD)BIAS[k]+=.95;BIAS[K.TRIM]=.5;BIAS[K.PAINT]=-.75;BIAS[K.CONC]=-.35;BIAS[K.METAL]=-.2;
class CityView{
 constructor(w,h,o){noises();const s=o.seed|0,R=o.race||{seed:1,plan:'bipede'};this.o=o;this.seed=s;this.race=R;this.cap=!!o.cap;this.name=o.name||'';this.biome=BIO[o.biome]?o.biome:'umido';this.B0=BIO[this.biome];
  const r=rng(s*193+R.seed*7+5),rf=rng(R.seed*331+17),rc=R.city==='alveare'?'alveari':R.city,ci=['torri','cupole','guglie','blocchi'].indexOf(rc);
  this.fam=FAMS.includes(o.fam)?o.fam:FAMS.includes(rc)?(rf()<.6||ci<0?rc:FAMS[ci+4]):FAMS[floor(rf()*8)];const f2=FAMS[floor(rf()*8)];this.fam2=f2===this.fam?FAMS[(FAMS.indexOf(f2)+3)%8]:f2;
  const bp={oceanico:'canali',vulcanico:'cratere',desertico:'terrazze',fungino:'alveare',umido:'organica'}[this.biome];this.plan=PIANI.includes(o.plan)?o.plan:r()<.4&&bp?bp:PIANI[floor(r()*6)];
  this.pal=PAL[o.pal??floor(rf()*8)];this.coldLamp=rf()<.4;
  this.G=new Gen(this);this.G.build();this.B=this.G.B;this.L=this.G.L;
  const n=this.B.length;this.dmg=new Float32Array(n);this.burn=new Float32Array(n);this.powr=new Float32Array(n).fill(1);this.bz=new Float32Array(n);this.cl=new Float32Array(n);this.bh=new Float32Array(n);for(const b of this.B)if(b){this.bz[b.id]=b.z0;b.h1=hash(b.id,s,1);b.h2=hash(b.id,s,2);b.h3=hash(b.id,s,4);this.cl[b.id]=b.h1<.34?1:.2+b.h2*.45;this.bh[b.id]=b.h}this.sik=new Float32Array(n);this.gone=new Float32Array(n);
  this.e={F:-.12,flesh:0,mil:0,rasa:0,inf:0,fight:0,maxF:-.12,panic:0,pop:1,rip:0};this.fresh=1;this.lut=new Uint32Array(NM*64);this.palette();this.now=0;
  if(this.initLife)this.initLife();this.resize(w,h)}
 resize(w,h){w|=0;h|=0;if(this.w===w&&this.h===h)return;this.w=w;this.h=h;const n=w*h;this.cv=document.createElement('canvas');this.cv.width=w;this.cv.height=h;this.cx=this.cv.getContext('2d');this.img=this.cx.createImageData(w,h);this.O=new Uint32Array(this.img.data.buffer);
  this.Gi=new Int32Array(n);this.Gz=new Float32Array(n);this.Gw=new Uint8Array(n);this.GK=new Uint32Array(n);this.GT=new Uint16Array(n);this.GP=new Uint8Array(n);this.Zb=new Float32Array(n);
  this.dw=(w>>2)+3;this.dh=(h>>2)+3;this.DF=new Float32Array(this.dw*this.dh);this.DC=new Float32Array(this.dw*this.dh);this.key=''}
 // pixel per unità a zoom 1: sulle tele piccole la città non rimpicciolisce mai fino a diventare rumore
 base(){return max(1.36,min(this.w,this.h)/250)}
 clampCam(c){c.zoom=clamp(c.zoom||1,1,4);c.yaw=c.yaw||0;const pp=this.base()*c.zoom,lim=max(12,CR+14-.72*min(this.w/2/pp,this.h/2/pp/ST)),d=hypot(c.x=c.x||0,c.y=c.y||0);if(d>lim){c.x*=lim/d;c.y*=lim/d}return c}
 // ---- tavolozza ----
 palette(){const lp=(p,q,k)=>[0,1,2].map(i=>p[i]+(q[i]-p[i])*k);const B=this.B0,P=this.pal,R=this.race,M_=[];const f=(k,r)=>M_[k]=r,m=(k,a)=>f(k,mk(...a));
  const h6=s=>[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16)],glow=(s,l=1)=>{const c=h6(s);return[.12,.24,.4,.6,.82,1,1.12,1.3].map((v,i)=>c.map(q=>min(255,q*v*l+(i>5?(i-5)*46:0))))};
  f(0,mh('020304 04070a 070c10 0a1218 0e1820 121f28 162630 1a2c38'));m(K.GND,B.g);m(K.GND2,B.g2);m(K.ROCK,B.k);m(K.VEG,B.v);m(K.VEG2,B.v2);
  const g=B.g,cold=(a,s,l)=>[turn(g[0],214,.85),s*.9,l*(this.biome==='glaciale'?1.15:this.biome==='abissale'?.85:1)];m(K.ROAD,cold(0,.14,.6));m(K.WALK,cold(0,.11,.92));m(K.PLAZA,[turn(P[0],g[0],.5),.14,.74]);
  f(K.WATER,mh(B.w||'100404 200806 380e06 5c1a08 8a2c0a b84a10 e0801c ffc050'));f(K.LAVA,mh('2a0602 5a0e02 961e02 d24204 f47a10 ffae2c ffdc6a fff6c0'));
  m(K.WA,[P[0]-4,P[1]*.9,P[2]*1.12,.55]);m(K.RA,[P[0]+6,P[1]*1.35,P[2]*1.12,.55]);m(K.WB,[P[0]-10,P[1]*1.1,P[2]*.92,.55]);m(K.RB,[P[0]+14,P[1]*1.2,P[2]*.95,.55]);m(K.TRIM,[P[0]+8,P[1]*.6,P[2]*1.32]);m(K.RA2,[P[3],P[4],.98]);
  f(K.METAL,mh('05090c 0f171d 1c2932 2e414d 48606e 6d8794 9cb3bd d6e6ea'));m(K.GLASS,[178,.34,1.1]);f(K.DARK,mh('030406 05070a 080b0f 0c1117 111820 18212b 212c38 2c3a48'));m(K.PLANT,[112,.36,.88]);
  f(K.CONC,mh('0a0e10 161c1f 262f32 3a4548 525f61 727f7e 9aa59f ccd2c6'));f(K.HAZ,mh('1c1204 3a2608 64420c 966412 c48a1a e4b032 f6d468 fff2b8'));m(K.CLOTH,[60,.14,1.1]);f(K.SAND,mh('120e08 241c10 3c301c 584828 786438 9c8450 c0a874 e4d2a4'));
  m(K.RUB,[24,.14,.78]);f(K.CHAR,mh('040303 0a0707 130d0c 1f1614 2e211d 43312a 5e473c 846656'));f(K.ASH,mh('0a090b 151317 232026 35313a 4c4752 6a646e 908a92 bcb6ba'));
  f(K.WINR,glow('ff2a1c',1.05));f(K.WIN,glow(P[6]));f(K.WINB,glow(P[5]));f(K.GLOW,glow(P[5]));f(K.LAMP,glow('ffc070'));f(K.COLD,glow('7fe6f2'));f(K.REDL,glow('ff3a2a'));f(K.EMBER,mh('140504 300a04 64180a a83410 e06a1c ffa03a ffd070 fff0c0'));f(K.FIRE,mh('5a1200 8e2200 cc4300 f47214 ffa636 ffdc78 fff2b0 ffffff'));f(K.ACID,mh('132207 2a470a 4a7610 6a9418 8eb428 b4d43c dcf566 fdffd8'));
  m(K.AWN1,[P[3],P[4],1.15]);m(K.AWN2,[P[0]+8,P[1],1.2]);f(K.PAINT,mh('141a1e 26303a 3c4a56 586a76 7c8e98 a4b2b8 ccd6d6 f4f8f2'));f(K.MED,mh('161c20 2a343a 46545a 68787c 909e9e b8c2be dce2da ffffff'));
  const calm=(c,k0)=>{const y=(c[0]*.35+c[1]*.5+c[2]*.15),k=c[0]>c[1]*1.35&&c[0]>c[2]*1.2?k0*.55:k0;return c.map(v=>y+(v-y)*k)},r8=(a,l=1)=>a&&a.length>6?[a[0],a[1],lp(a[1],a[2],.6),a[2],a[3],lp(a[3],a[4],.6),lp(a[4],a[5],.6),lp(a[5],a[6],.6)].map(c=>calm(c,.7).map(v=>min(255,v*l+10*l))):mk(180,.2);
  const sl=R.skin&&R.skin[4]?(R.skin[4][0]+R.skin[4][1]+R.skin[4][2])/3:120;f(K.SKIN,r8(R.skin,min(1.25,122/max(60,sl))));f(K.SUIT,r8(R.suit,1.1));m(K.CIV1,[P[0]+8,.2,1.02]);m(K.CIV2,[P[3],P[4]*.8,1]);m(K.CIV3,[P[0]+180,.16,.8]);f(K.MIL,mh('0a1012 131d20 20303a 304650 44626e 5c8088 86aab0 c4dedc'));f(K.VISOR,glow('8cf4ff'));f(K.PALE,mh('1a1214 2e2226 4c3a3e 6c585a 8e7a72 ac9a8a c8baa6 e8dfcc'));f(K.SMOKE,mh('08080a 101114 1a1b20 26282e 34373e 464a52 5c6068 767a80'));f(K.SHAD,mh('010203 020305 030508 05070b 070a0f 090d13 0c1118 10161e'));m(K.CAR1,[P[3],P[4]*.55,.85]);m(K.CAR2,[P[0],.12,1.05]);m(K.BARK,[20,.18,.8]);f(K.HALO,glow('ffd8a0'));
  const ac=(Array.isArray(R.accent)?R.accent:String(R.accent||'').split(',')).map(Number);if(ac.length===3&&ac.every(v=>v>=0)&&!(ac[0]>170&&ac[1]<130)){const x=ac.map(v=>max(0,min(255,v|0)).toString(16).padStart(2,'0')).join('');f(K.GLOW,glow(x));f(K.WINB,glow(x))}
  this.P8=M_;this.fleshPal()}
 // la carne segue il ceppo scelto dal giocatore
 fleshPal(){const e=a=>[a[0],a[1],a[2],a[3],a[4],a[5],a[5].map((v,i)=>(v+a[6][i])/2),a[6]],P=this.P8;this.fk=RAMPS[M.FLESH];P[K.FLESH]=e(RAMPS[M.FLESH]);P[K.MEMB]=e(RAMPS[M.MEMB]);P[K.BONE]=e(RAMPS[M.BONE]);P[K.GUM]=e(RAMPS[M.GUM]);P[K.CHIT]=e(RAMPS[M.CHITIN]);P[K.EYE]=e(RAMPS[M.EYE]);P[K.EGG]=e(RAMPS[M.EGG]);P[K.DEADF]=RAMPS[M.FLESH].concat([[0,0,0]]).slice(0,8).map((c,i)=>{const a=RAMPS[M.FLESH][min(6,i)],g=(a[0]+a[1]+a[2])/3;return[g*.62+a[0]*.16,g*.52+a[1]*.1,g*.5+a[2]*.1]})}
 // tinte: 0 luce ambiente, 1 lampioni, 2 bagliore della razza, 3 fuoco, 4 foschia, 5 riflettori
 tint(){const T=this.lut,B=this.B0,n=this.night,d=B.day,P=this.P8,gl=P[K.GLOW][5],mx=[[lerp(d[0],.66,n),lerp(d[1],.82,n),lerp(d[2],1.16,n)],[1.22,.98,.66],[.55+gl[0]/420,.55+gl[1]/420,.55+gl[2]/420],[1.55,.86,.45],null,[1.02,1.12,1.16]],fo=B.fog.map((v,i)=>v*lerp(1,[.36,.48,.62][i],n));
  if(this.fk!==RAMPS[M.FLESH])this.fleshPal();
  for(let m=0;m<NM;m++){const p=P[m];if(!p)continue;for(let q=0;q<6;q++){const x=mx[q]||mx[0];for(let l=0;l<8;l++){let[r,g,b]=p[l]||p[p.length-1];if(!EMI[m]||q===4){r*=x[0];g*=x[1];b*=x[2]}if(q===4){r+=(fo[0]-r)*.3;g+=(fo[1]-g)*.3;b+=(fo[2]-b)*.3}T[m<<6|q<<3|l]=0xff000000|(b>255?255:b|0)<<16|(g>255?255:g|0)<<8|(r>255?255:r|0)}}}}
 // ---- composizione delle altezze: rovine, mura, carne, ombre. A fasce, così il lavoro si spalma sui fotogrammi ----
 compose(L,y0,y1){const{N,S,H,MT,SID,EG,AR,RR,FH,HB,MV,MO,MM,MS,Z,M:MM2,CL,SH,NL,CS}=L,e=this.e,F=e.F,mil=e.mil*50,dmg=this.dmg,burn=this.burn,bz=this.bz,cl=this.cl,si=e.si||0,SKR=this.sk,sik=this.sik,gone=this.gone,{sB,sS}=this.G,ES=L.ES||(L.ES=new Uint16Array(N*N)),q2=S===2?1:2,drop=DROP/S,ras=e.rasa,CT_=ras>0?(L.CR||this.craters(L)):null,mF=e.maxF,sh=S===2?3:2,own=e.own>0?ease(e.own):0,NS=own>0?(L.NS||this.nestH(L)):null,nq=(this.cap?40:32)*S,ny0=HW*S-nq,ny1=HW*S+nq,nw9=nq*2,landId=this.G.land.id;
  for(let y=y0;y<y1;y++){let i=y*N;const ty=(y*q2&255)<<8,ty3=(y*3&255)<<8,cy=(y>>sh)*97;for(let x=0;x<N;x++,i++){
    const h=H[i],sid=SID[i],b=sB[sid],tx=x*q2;let z=h,m=MT[i],es=sid;const n=NT[ty|tx&255],n3=NT[ty3|(tx*3&255)];
    if(b&&gone[b]>0){const g=gone[b],z0=bz[b];z=lerp(h,min(h,z0+.5+(((x&7)===0||(y&7)===0)?-.12:0)),g);if(g>.5)m=K.PLAZA}else if(b){const g=dmg[b];if(g>.003){const z0=bz[b],k=clamp(g*1.4-n*.4);const f=EG[i]<17?.1+.95*clamp((n-.32)*2.2)*(.65+.5*n3):.03+.16*n,tz=z0+min((h-z0)*f+n3*1.6,20+n*14);z=h+(tz-h)*k*k*(3-2*k);if(k>.22+n3*.3)m=burn[b]>n3*.9?(n>.62?K.ASH:n3>.72&&burn[b]>.6?K.EMBER:K.CHAR):n3>.66?MT[i]:K.RUB}}
    const mv=MV[i];if(mv&&mil>mv){const k=min(1,(mil-mv)/16),o=(MO[i]-128)/4;if(o<0)z+=o*k;else z=max(z,h+o*k);m=MM[i];es=MS[i]}
    if(ras>0){z+=CT_[i]*ras;if(b){if(n3*.8+.1<ras)m=EG[i]<17?(n3>.35?K.PLAZA:K.ASH):n3>.55?K.RUB:n3>.3?K.CHAR:n>.55&&n3<.12?K.EMBER:K.ASH}else if(n3*.8+.1<ras&&m!==K.WATER&&m!==K.LAVA)m=RR[i]?(n>.5?K.ASH:K.CHAR):n>.66?K.ASH:n>.52&&n<.545&&n3>.4?K.EMBER:n3>.6?K.RUB:K.CHAR}
    if(own>0&&y>=ny0&&y<ny1&&x>=ny0&&x<ny1){const h9=NS[(y-ny0)*nw9+x-ny0];if(h9>0){const g9=h9*own;if(b&&z>bz[b])z=lerp(z,min(z,bz[b]+2+h9*.4),own);z+=g9}}
    const f=F-AR[i];
    if(f>0){const g=b?z-bz[b]:0,k=f>.09?1:f*11.1,cb=own>0&&b===landId?1:cl[b],c=b?min(f*170*(.6+n3*.8),cb<1?cb*this.bh[b]*(.8+n3*.4):1e3)+n*7*k:1e3;CL[i]=(b?bz[b]:z)+c;
     if(g<=c){const a=FH[i]*.125,w=k*k*(3-2*k),w2=f>.2?.9:f*4.5;if(b||z<h-.01){const t=max(b?bz[b]:-3,HB[i]-(h-z));z+=(t-z)*w2}z+=a*w*(b?.6:1);
      m=ras>.5?K.DEADF:f<.022&&e.rip>.3&&n3>.35?(n3>.62?K.EMBER:K.CHAR):K.FLESH;
      if(m===K.FLESH){const wr=WR[(((y*q2>>1)+70)&255)<<8|((x*q2>>1)+20&255)];const nL=NT[(((y*q2>>1)+33)&255)<<8|((x*q2>>1)+90&255)];const rr=b?0:RR[i];if(rr){if(rr>1){m=n3>.45&&rr>4?K.MEMB:K.FLESH;z+=w*(sqrt(rr-1.5)*1.05-a*.55)}else{m=n3<.72?K.GUM:K.FLESH;z-=a*w*.75}}else if(!b&&nL<.17+n3*.03&&a<4){m=K.ACID;z-=a*w*.8}else if(wr<.1)m=K.GUM;else if(abs(n-.5)<.034)m=K.MEMB;else if(n3>.86&&n>.62)m=K.MEMB}}
     else if(mv&&es!==sid);}
    else{CL[i]=-99;if(AR[i]<mF&&n3>.22&&!b&&m!==K.WATER&&m!==K.LAVA)m=n>.66?K.ASH:K.CHAR;else if(si>0&&es===sid&&m!==K.WATER&&m!==K.LAVA){if(b){if(sik[b]>.05&&n<(.2+.36*si)*sik[b]&&m!==K.GLOW)m=n3>.62?K.MEMB:K.FLESH}else{const q=(si-SKR[(y>>3)*96+(x>>3)])*6-(n3-.5)*.9;if(q>0){const k=(q>1?1:q)*(.55+si*si*1.5),vn=abs(NT[(((y>>1)+77)&255)<<8|((x>>1)+31&255)]-.5);if(RR[i]){if(vn<.03*k)m=K.GUM;else if(vn<.05*k&&n3>.45)m=K.FLESH}else if(vn<.055*k||n3<.2*k)m=n3>.5?K.MEMB:K.FLESH}}}}
    Z[i]=z;MM2[i]=m;ES[i]=es;
    // ombra portata dal sole, propagata da sinistra
    const j=i-1-(((x*SKEW|0)!==((x-1)*SKEW|0))?N:0);if(x>0&&j>=0){const a=SH[j],c=Z[j];SH[i]=(a>c?a:c)-drop;let gx=(z-Z[i-1])*S,gy=y?(z-Z[i-N])*S:0;const lm=sS[es]?14:3.2;if(gx>lm||gx<-lm)gx=0;if(gy>lm||gy<-lm)gy=0;NL[i]=(.66*gx+.24*gy+.71)/sqrt(1+gx*gx+gy*gy)}else{SH[i]=-99;NL[i]=.71}
    CS[cy+(x>>sh)]+=z}}
 }
 // il nido: lobi intrecciati attorno a un cratere, con radici che si allargano
 nestH(L){const{S}=L,q=(this.cap?40:32)*S,w=q*2,A=L.NS=new Float32Array(w*w),r=rng(this.seed+4),R=this.cap?25:20,lb=[];for(let k=0;k<9;k++){const a=k/9*TAU+r()*.4,d=R*(.42+r()*.2);lb.push([cos(a)*d,sin(a)*d,R*(.42+r()*.16),R*(.62+r()*.3)])}lb.push([0,0,R*.75,R*.95]);const rt=Array.from({length:11},(_,k)=>k/11*TAU+r()*.35);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const X=(x-q)/S,Y=(y-q)/S,d=hypot(X,Y);if(d>q/S)continue;let h=0;for(const l of lb){const u=1-((X-l[0])**2+(Y-l[1])**2)/(l[2]*l[2]);if(u>0)h=max(h,l[3]*sqrt(u))}
   const th=atan2(Y,X)+sin(d*.22)*.22;for(const a of rt){let da=th-a;da-=TAU*round(da/TAU);const wd=1.2+max(0,1-d/(q/S))*2.4,u=1-(da*d/wd)**2;if(u>0&&d>R*.5)h=max(h,sqrt(u)*(wd*1.3+max(0,1-(d-R*.5)/(R*.9))*R*.5))}
   const c=d/(R*.27);if(c<1.6)h=c<1?R*.84:max(h,R*(1.12-.1*(c-1))+sin(th*9)*.8);A[y*w+x]=h>0?h*smooth(q/S,q/S-7,d)+nb(X*3+50,Y*3+50)*1.2:0}return A}
 craters(L){const{N,S}=L,C=L.CR=new Float32Array(N*N),r=rng(this.seed*77+1),l=[[HW,HW,46,1]];for(let k=0;k<15;k++){const a=r()*TAU,R=30+r()*(CR-14);l.push([HW+cos(a)*R,HW+sin(a)*R,12+r()*r()*26,.8])}
  for(const[x,y,q]of l){const R=q*1.6;for(let Y=max(0,(y-R)*S|0);Y<min(N,(y+R)*S);Y++)for(let X=max(0,(x-R)*S|0);X<min(N,(x+R)*S);X++){const dx=X/S-x,dy=Y/S-y,d=hypot(dx,dy)/q*(1+(nb(X/S*2.4,Y/S*2.4)-.5)*.3);if(d<1.6){const v=d<1?-(1-d*d)*q*.42+q*.16*pow(d,6):q*.16*pow(max(0,(1.6-d)/.6),1.6);C[Y*N+X]+=v}}}return C}
 blurAO(L){const C=L.CS,B=L.CB,k=L.S===2?64:16;for(let y=0;y<96;y++)for(let x=0;x<96;x++){let s=0,c=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>95||Y>95)continue;s+=C[Y*97+X];c++}B[y*97+x]=s/(c*k)}for(let i=0;i<97;i++){B[i*97+96]=B[i*97+95];B[96*97+i]=B[95*97+i]}C.fill(0)}
 full(L){L.CS.fill(0);this.compose(L,0,L.N);this.blurAO(L);this.bake(L,0,L.N);L.st=0;L.row=0;L.ready=1;L.ver=this.ver;this.gdirty=1}
 // ---- marcia dei raggi: colonna per colonna, da vicino a lontano ----
 march(L){const{w,h,Gi,Gz,Gw}=this,{N,S,Z}=L,{ppu,cx,cy,rx,ry,fx,fy}=this.V,PC=ppu*CT,ds=1/(ppu*ST),ZM=78,s0=-(h/2/ppu+ZM*CT)/ST,n0=ceil((h/ppu+ZM*CT+9*CT)/ST/ds)+2,thr=ds*1.7,b0=h/2-ppu*s0*ST,px1=1.02/PC;
  const dx=fx*ds*S,dy=fy*ds*S;
  for(let sx=0;sx<w;sx++){const o=(sx+.5-w/2)/ppu;let x=(cx+o*rx+s0*fx)*S,y=(cy+o*ry+s0*fy)*S,yb=h,bs=b0,pz=0;
   for(let k=0;k<n0;k++,x+=dx,y+=dy,bs-=1){let i=-1,z=-1;if(x>=0&&y>=0&&x<N&&y<N){i=(y|0)*N+(x|0);z=Z[i]}
    const yt=bs-z*PC;if(yt<yb-.5){let t=ceil(yt-.5);if(t<0)t=0;
      if(z-pz>thr){for(let r=yb-1;r>=t;r--){const p=r*w+sx;let q=(bs-r-.5)/PC;Gi[p]=i;if(q>=z-px1){Gz[p]=z;Gw[p]=0}else{Gz[p]=q;Gw[p]=1}}}
      else for(let r=yb-1;r>=t;r--){const p=r*w+sx;Gi[p]=i;Gz[p]=z;Gw[p]=0}
      yb=t;if(yb<=0)break}
    pz=z}
   for(let r=yb-1;r>=0;r--){const p=r*w+sx;Gi[p]=-1;Gz[p]=-9;Gw[p]=0}}
 }
 // ---- luce fissa di ogni cella vista da sopra: sole, occlusione, lampioni, foschia ai margini ----
 bake(L,y0,y1){const{N,S,Z,M:MT,ES,LI,NL,SH,CB,TP,TS,TI,ED}=L,{sB}=this.G,bz=this.bz,land=this.G.land.id,ras=this.e.rasa,CR9=ras>0?L.CR:null,q=1/(4*S),is2=S===2?1:2;
  for(let y=y0;y<y1;y++){let i=y*N;const cyy=max(0,(y+.5)*q-.5),ay=cyy|0,v=cyy-ay,o=ay*97;for(let x=0;x<N;x++,i++){const m=MT[i],z=Z[i],zg=bz[sB[ES[i]]]||0,cxx=x*q-.5,ax=cxx<0?0:cxx|0,u=cxx<0?0:cxx-ax,k=o+ax,cb=(CB[k]*(1-u)+CB[k+1]*u)*(1-v)+(CB[k+97]*(1-u)+CB[k+98]*u)*v;
   let ao=(cb-z)*.085;ao=ao<0?ao*.12:ao>1.25?1.25:ao;if(ao<-.5)ao=-.5;const sh=z-SH[i],lit=sh>.6?1:sh<-.2?0:(sh+.2)*1.25,nl=NL[i],li=LI[i];let gs=nl<0?0:nl*lit*3.5,ga=1.7+nl*.55-ao+(hash(x,y,5)-.5)*.75*TXN[m]+BIAS[m]+(FLE[m]?-1.05-(TXN[m]*(hash(x,y,5)-.5)*.45)+nl*.75+min(1,max(0,z-zg)*.03)-max(0,ao)*.9+(NT[((y*is2>>1)&255)<<8|((x*is2>>1)&255)]-.5)*1.5:0),lz=FLE[m]||m===K.CHAR||m===K.ASH?(li&127)*.12:li&127;
   if(lz){const b=sB[ES[i]];if(b&&!EMI[m]){const g=z-bz[b];const hq=b===land?44:12;lz*=g>hq?0:1-g/hq}}
   if(CR9)ga+=ras*(max(-1.6,CR9[i]*.13)+.35);const e=ED[i];if(e){ga-=e*.0125;gs*=e>200?.2:1-e*.004}TS[i]=gs;const ti=TI[i]=lz|(li&128);TP[i]=pack(m,ga,gs,ti)}}}
 // ---- dal raggio al materiale: si rifà solo quando la camera o le altezze cambiano ----
 prep(L){const{w,h,Gi,Gz,Gw,GK,GT,GP}=this,{N,S,M:MT,ES,SID,A,MA,U,TP,TI,SH,CL,PH,CB,Z,ED}=L,G=this.G,{sMw,sP,sB,sZ,sS}=G,land=G.land.id,sc=2/S,is=1/S,FV=this.FV||(this.FV=new Float32Array(256)),powr=this.powr,dmg=this.dmg,burn=this.burn,sd=this.seed,rasa=this.e.rasa,bz=this.bz,nw=w*(h-1),fr=v=>v-floor(v);for(let a=0;a<256;a++){const c=-(cos(a/256*TAU)*this.V.fx+sin(a/256*TAU)*this.V.fy);FV[a]=c>0?c*1.25:0}
  // per colonne: lungo un muro la cella resta la stessa e metà del lavoro si riusa
  let ci=-2,y=0,x=0,li=0,hs=0,cb=0,sid=0,mil=false,a=0,wl=0,b=0,z0=0,uu=0,shz=0,m0=0,ga0=0,pt=0,dm=0,bn=0,e=0,tm=0,cl_=0,ph_=0,sk_=0;const sik=this.sik;
  for(let sx=0;sx<w;sx++)for(let p=sx,n=w*h;p<n;p+=w){const i=Gi[p];if(i<0){GK[p]=117<<6;continue}
   if(!Gw[p]){let k=TP[i];const m=k&63;if(p<nw&&Gw[p+w]){if(!sS[ES[i]])k+=S===2?1024:512}else if(p>w&&Gz[p-w]<Gz[p]-2.5)k+=S===2?640:320;GK[p]=k;
    if(ANI[m]){const y=i/N|0,x=i-y*N;GT[p]=(y*(FLE[m]?1:sc)&255)<<8|(x*(FLE[m]?1:sc)&255);GP[p]=FLE[m]?PH[i]:(i*7)&255}continue}
   if(i!==ci){ci=i;y=i/N|0;x=i-y*N;li=TI[i];hs=hash(x,y,5)-.5;cb=CB[(y*is*.25|0)*97+(x*is*.25|0)];sid=ES[i];mil=sid!==SID[i];a=mil?MA[i]:A[i];wl=WLT[a];b=sB[sid];z0=b?bz[b]:sZ[sid];uu=(U[i]-128)*.25;shz=SH[i];m0=sMw[sid];ga0=1.75+FV[a]+wl*.45+hs*.35*TXN[m0]+BIAS[m0]*.5;pt=sP[sid];dm=dmg[b];bn=burn[b];sk_=sik[b];e=ED[i];tm=MT[i];cl_=CL[i];ph_=PH[i]}
   const z=Gz[p],sh=z-shz,lit=sh>.6?1:sh<-.2?0:(sh+.2)*1.25,vv=z-z0;let lz=li&127,m=m0,ao=(cb-z)*.07;ao=ao<0?0:ao>1.1?1.1:ao;let gs=wl>0?wl*lit*3.5:0,ga=ga0-ao*.8+(vv<35?vv*.02:.7);
   if(cl_>-90&&z<cl_-hash(x,z*2|0,9)*2||sk_>.05&&NT[((vv*2.4|0)&255)<<8|((uu*2.4+a*5|0)&255)]<(.24+.36*this.e.si)*sk_*(1-vv*.012)){{const k=NT[((x*5+y*5)&255)<<8|(z*.8&255)];m=k>.7?K.MEMB:k<.3?K.GUM:K.FLESH}GT[p]=((z*1.6|0)&255)<<8|((uu*5+a|0)&255);GP[p]=(ph_-z*3)&255;ga-=1.15-min(.9,vv*.03);gs*=.8}
   else{let W_=0;
    if(!b&&!mil&&sid===0){m=tm===K.TRIM?K.TRIM:K.ROCK;if(fr(z/2.2)<.22)ga-=.5}
    switch(pt){
     case 1:{const c=fr(uu/2.7),f=fr(vv/3.1);if(c<.24)ga+=.4;else if(c>.84)ga-=.45;else if(f>.35&&f<.8)W_=1;break}
     case 2:{const f=fr(vv/3.4),c=fr(uu/1.7);if(f<.2)ga+=.4;else if(f>.45&&f<.86&&c>.22)W_=1;break}
     case 3:{const r_=floor(vv/3),f=vv/3-r_-.5,c=fr(uu/3.2+(r_&1)*.5)-.5,d=f*f*1.1+c*c;if(d<.085)W_=1;else if(d<.15)ga+=.35;break}
     case 4:{const r_=floor(vv/2),f=vv/2-r_,c=fr(uu/2.4+(r_&1)*.5)-.5;ga+=(f-.4)*.8-(abs(c)>.42?.4:0);if(f>.3&&f<.7&&abs(c)<.16&&(r_&1))W_=1;break}
     case 5:{const c=fr(uu/3.6);if(c>.42&&c<.62&&vv>1.5&&fr(vv/7)<.82)W_=1;else if(c<.2)ga+=.35;else if(c>.8)ga-=.35;break}
     case 6:{const c=fr(uu/3)-.5;if(vv<3.4&&vv>.2&&c*c*10+(vv>1.9?(vv-1.9)*(vv-1.9)*.5:0)<.62)W_=1;else if(fr((vv+.2)/2)<.17)ga-=.35;else if(vv>3.4&&fr(vv/3.6)>.35&&fr(vv/3.6)<.7&&abs(c)<.16)W_=1;break}
     case 7:{if(fr(uu/2)<.18||fr(vv/1.9)<.16){m=K.TRIM;ga+=.4}else{m=hs>.05?K.PLANT:K.GLASS;ga+=.5}break}
     case 8:{const f=fr(vv/2.4);ga+=sin(uu*1.1)*.4;if(f<.16)ga+=.9;else if(f<.3)ga-=.8;if(hash(floor(uu),7,sid)<.1)ga-=.6;break}
     case 9:{if(fr(uu/3)<.09||fr((vv+1)/3)<.09)ga-=.9;if(mil&&z>Z[i]-1.1&&fr((uu+z)/1.6)<.5)m=K.HAZ;break}}
    if(W_){const id=hash(floor(uu/(pt===5?3.6:1.7))+(a>>5)*9,floor(vv/3.2)+sid*7,sd);if(sk_>.3&&dm<.4){if(id<.24*sk_){m=K.WINR;GP[p]=id*999&255;GT[p]=0;ga=5.2+id*5}else{m=K.DARK;ga-=.2}}else if(id<powr[b]*(dm>.4?0:1-dm*2.5)*(.05+.2*this.night)){m=id*97%1<.14?K.WINB:K.WIN;GP[p]=id*999&255;GT[p]=0;ga=3.2+id*3}else{if(dm>.4)m=K.DARK;else ga-=.62}}
    if(vv<1.1)ga-=.5;
    if(dm>.2&&hash(x,floor(z),3)<dm*.8){m=bn>.4&&hs<.25?K.CHAR:K.RUB;ga-=bn*.3}
    if(rasa>.3&&hs+.5<rasa*.55)m=hs>-.1?K.RUB:K.CHAR}
   const hq=b===land?44:12;lz*=vv>hq?0:vv<0?1:1-vv/hq;if(e){ga-=e*.0125;gs*=e>200?.2:1-e*.004}
   GK[p]=pack(m,ga,gs,(lz&127)|(li&128))}
 }
 setView(cam){const{w,h}=this,z=clamp(cam.zoom||1,1,4),ppu=this.base()*z,c=cos(cam.yaw||0),s=sin(cam.yaw||0);this.V={ppu,cx:HW+(cam.x||0),cy:HW+(cam.y||0),rx:c,ry:s,fx:s,fy:-c,zoom:z};return this.L}
 // ---- fotogramma ----
 draw(ctx,t,dt,st,cam,builds){
  st=st||{};dt=clamp(dt||.016,0,.1);this.t=t;this.dt=dt;this.st=st;this.builds=builds||{};if(this._home){const q=this._home;this._home=null;if(cam===q.c&&JSON.stringify(cam)===q.k){this.frame(cam,st);this.clampCam(cam)}}this.origin(st);this.now=1;this.sim(st,dt,t);
  const L=this.setView(cam),V=this.V,key=[V.ppu,V.cx,V.cy,cam.yaw,L.N].join();let moved=key!==this.key;this.LL=L;
  // lavoro di fondo sulle altezze
  if(!L.ready||this.jump){this.full(L);this.jump=0}
  else if(L.busy||L.ver!==this.ver||L.pv!==this.pver){if(!L.busy){L.busy=1;L.st=0;L.v2=this.ver;L.p2=this.pver;L.row=0;L.CS.fill(0)}const k=L.S===2?40:32,y1=min(L.N,L.row+k);if(L.st)this.bake(L,L.row,y1);else this.compose(L,L.row,y1);L.row=y1;if(y1>=L.N&&!L.st){this.blurAO(L);L.st=1;L.row=0}else if(y1>=L.N){L.st=0;L.busy=0;L.ver=L.v2;L.pv=L.p2;this.gdirty=1}}
  this.mov=moved;if(moved||this.gdirty){this.key=key;this.gdirty=0;this.march(L);this.prep(L)}
  // giorno e notte
  const ph=(t/260+hash(this.seed,3,3))%1,B=this.B0;this.night=st.night!=null?st.night:B.deep?.9:smooth(.14,.36,abs(ph-.5))*.78;if(!((this.fn=(this.fn||0)+1)%5)||this.fk!==RAMPS[M.FLESH]||abs(this.night-(this.n0??9))>.02){this.n0=this.night;this.tint()}
  if(this.life)this.life(t,dt);
  this.shade(t);
  if(this.after)this.after(t,dt);
  this.cx.putImageData(this.img,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(this.cv,0,0);
 }
 shade(t){const{w,h,O,GK,GT,GP,DF,DC,dw,lut}=this,B=this.B0,n=this.night,sun=B.sun*(1-n*.7)*1.14,amb=B.amb+.22-n*.3,nk=(.35+n*.65)/127,by=BAYER,mist=B.mist*(.8+.3*n),k1=t*3.1|0,k2=t*2.3|0,k3=t*5|0,fx=t*4|0,wob=sin(t*.9)*5|0,beat=pow(.5+.5*sin(t*2.7),3),T2=t*40|0;
  const zi=this.V.ppu,mu=max(1,round(3/zi)),g2k=this.LL.S===2?.2:.07,camx=(this.V.cx*zi|0),camy=(this.V.cy*zi|0);
  for(let y=0,p=0;y<h;y++){const yr=(y&3)<<2,dj=(y>>2)*dw,dj2=((y+2)>>2)*dw,fy=(((y-camy)*mu>>1)&255)<<8;for(let x=0;x<w;x++,p++){
    const k=GK[p],m=k&63,b=by[yr|x&3];let L=(k>>6&255)*.047619-4,tn=0;const li=k>>>22,a=ANI[m];
    if(!a){L+=amb+(k>>14&255)*.0181818*sun}
    else if(a===1){const q=GT[p],ty=q>>8,tx=q&255,g=WL[((ty+k1)&255)<<8|((tx+wob)&255)]*.42+WL[((ty*2-k2)&255)<<8|((tx*2+k3)&255)]*g2k,s=((GP[p]-T2)&255);L+=(m===K.MEMB?.35:m===K.GUM?-.5:0)+amb*.6+n*.4+(k>>14&255)*.0181818*(sun*.8+.12)+g*(m===K.GUM?.6:1)+(s<34?(1-s/34)*(m===K.MEMB?1.9:.55):0)+beat*.3;if(g>.92&&L>2.6&&b>.0)L+=1.7}
    else if(a===2){const q=GT[p],ty=q>>8,tx=q&255,g=NT[((ty*2+k1)&255)<<8|((tx+k2)&255)]+NT[((ty-k3)&255)<<8|((tx*2-k1)&255)];L=L*.55+amb+(k>>14&255)*.0181818*sun*.45+(g-1)*2.1+(g>1.52?1.3:0)-.3}
    else if(a===3){const q=GT[p],g=NT[((q>>8)+(k1>>1)&255)<<8|((q&255)+k2&255)];L=.6+g*5.2+beat*.4;if(g<.5)L-=1.2}
    else if(a===4){const s=GP[p];L=L*.55+n*2.6+.5-(s<6&&((k3*7+s)%11<3)?2.4:0)}
    else if(a===5){const q=GT[p],g=NT[((q>>8)*2+k1&255)<<8|((q&255)*2+k3&255)];L=.7+g*3.7+(g>.72?1.3:0)}
    else if(a===6){const q=GT[p],g=NT[((q>>8)*3+k3&255)<<8|((q&255)*3+GP[p]&255)];L=.4+g*g*5.6}
    else if(a===7)L=3.6+n*1.9+sin(t*2+GP[p])*.25;
    else if(a===9)L=(T2+GP[p]*9&63)<14?6.5:2;
    if(li>127?1:li){const s=(li&127)*nk;L+=s*2.7;if(s>b*.6+.42)tn=li>127?2:1}
    const c=dj2+((x+(b>0?2:0))>>2)-((b<-.2?1:0)*0),fi=DF[c],co=DC[c];
    if(co>.04){L+=co*2.4;if(co>b*.6+.4)tn=5}if(fi>.04){L+=fi*2.6;if(fi>b*.7+.36)tn=3}
    if(!tn){const f=NT[((fy>>8)+(k2>>1)&255)<<8|((x+camx)*mu>>1)+fx*.5&255];if(f*mist+b*.16>.46)tn=4}
    L+=b*.36;O[p]=lut[m<<6|tn<<3|(L<0?0:L>7?7:L|0)]}}
 }
}
// ---------- figurine: sagome minuscole disegnate per la misura esatta in pixel ----------
// codice pixel = materiale*8 + livello + 1
const SPR=new Map();
function paint(h,fn){const W2=max(5,ceil(h*1.7)|1),H2=ceil(h*1.35)+1,a=new Uint16Array(W2*H2),cx=(W2-1)/2;
 const P={el(x,y,rx,ry,m,b=0){const X=cx+x*h,Y=y*h,RX=max(.56,rx*h),RY=max(.56,ry*h);for(let j=max(0,floor(Y-RY));j<=min(H2-1,ceil(Y+RY));j++)for(let i=max(0,floor(X-RX));i<=min(W2-1,ceil(X+RX));i++){const u=(i-X)/RX,v=(j+.5-Y)/RY;if(u*u+v*v>1)continue;a[(H2-1-j)*W2+i]=m*8+clamp(floor(4.3+b+v*1.5-u*1.1),0,7)+1}},
  ln(x0,y0,x1,y1,r,m,b=0){const n=max(1,ceil(hypot(x1-x0,y1-y0)*h*1.4));for(let k=0;k<=n;k++)P.el(lerp(x0,x1,k/n),lerp(y0,y1,k/n),r,r,m,b)}};
 fn(P);return{w:W2,h:H2,a}}
// ruoli nuovi: 23-24 berserk, 16-17 in rivolta (umani), 18 portatore carico, 19 portatore vuoto, 20 ospite armato, 21 agente con scudo, 22 servente contraereo
// ruoli: 0-2 civili, 3-4 infetti, 5 fante, 6 lanciafiamme, 7 medico, 8 marionetta, 9 caduto, 10-12 infiltrati (quasi normali), 13-15 guariti
function sprite(plan,role,fr,h){const key=plan+'|'+(role*4096+fr*256+h);let s=SPR.get(key);if(s)return s;
 const cured=role>12&&role<16,mild=role>9&&role<13,por=role===18||role===19,inf=role===3||role===4||role===8||role===20,sol=role>=5&&role<=7||role===21||role===22,S=inf||role>22?K.PALE:K.SKIN,C=sol?(role===7?K.MED:K.MIL):role===9?K.SUIT:[K.CIV1,K.CIV2,K.CIV3,K.CIV2,K.CIV1,0,0,0,K.SUIT,0,K.CIV1,K.CIV2,K.CIV3,K.CIV1,K.CIV2,K.CIV3,K.HAZ,K.AWN1,K.SUIT,K.SUIT,K.SUIT,K.MIL,K.MIL,K.CIV1,K.CIV2][role],F=K.FLESH,q=fr/4*TAU,sw=sin(q),cw=cos(q),j=inf?[0,.07,-.05,.04][fr]:mild?[0,.05,0,-.04][fr]:0;
 s=paint(h,P=>{const{el,ln}=P;
  if(role===9){el(0,.1,.42,.12,C,-1);el(.3,.12,.12,.1,S,-1);el(-.1,.1,.2,.09,K.GUM,.6);return}
  let hx,hy,tx=0,ty=.6;
  if(por&&(plan==='bipede'||plan==='mole')){ln(-.06,.36,-.06+sw*.15,0,.06,S,-.5);ln(.06,.36,.06-sw*.15,0,.06,S,-1.2);el(.02,.44,.16,.16,C);el(.12,.56,.18,.11,C,.5);ln(.2,.56,.26+sw*.06,.3,.045,S);el(.31,.62,.12,.11,S,.5);tx=.02;ty=.52;hx=.31;hy=.62}else
  if(plan==='quadrupede'){for(const[x,k]of[[-.26,0],[-.16,1],[.16,1],[.26,0]])ln(x,.4,x+(k?sw:-sw)*.13,0,.045,S,k?-1.4:-.3);el(-.02+j,.5,.36,.17,S);el(-.04+j,.57,.25,.13,C,.4);ln(.26+j,.55,.4+j,.8,.07,S);hx=.44+j;hy=.86;el(hx,hy,.13,.1,S,.5);ln(-.36,.52,-.5,.35+cw*.06,.03,S);ty=.6}
  else if(plan==='fluttuante'){const b=.08+cw*.04;const n_=h<11?1:2,sp=h<11?.2:.1;for(let k=-n_;k<=n_;k++)ln(k*sp*.8,.5+b,k*sp*1.1+sin(q+k)*.07,.14+b+abs(k)*.08,.025,k&1?C:S,-1.5);el(j,.72+b,h<11?.26:.29,h<11?.17:.23,S,.2);el(j,.64+b,.24,.08,C,-.2);hx=.1+j;hy=.78+b;el(hx,hy,.07,.07,sol?K.VISOR:K.GLOW);ty=.7}
  else if(plan==='strisciante'){for(let k=0;k<5;k++)el(-.42+k*.13+j*.5,.13+(k===4?.08:0)+sin(q+k*1.4)*.035,.12,.12,k&1?C:S,-.2);ln(.12,.2,.2+j,.6,.12,S);el(.2+j,.5,.13,.16,C,.3);hx=.26+j;hy=.8;el(hx,hy,.13,.12,S,.5);tx=.18;ty=.5}
  else if(plan==='insettoide'){for(let k=0;k<3;k++)for(const z of[0,1]){const x=-.1+k*.1,f=x+(k-1)*.24+(z^k&1?sw:-sw)*.08;ln(x,.42,x+(k-1)*.17,.56,.025,S,-.6-z);ln(x+(k-1)*.17,.56,f,0,.025,S,-.6-z)}el(-.28+j,.42,.21,.15,C);el(-.32+j,.47,.12,.07,C,1);el(.02+j,.47,.14,.13,S);el(.03+j,.53,.12,.09,C,.7);hx=.24+j;hy=.58;el(hx,hy,.11,.1,S,.6);ln(hx+.05,hy+.08,hx+.18,hy+.28,.02,S);ty=.5}
  else if(plan==='mole'){ln(-.15,.3,-.16+sw*.12,0,.085,S,-.6);ln(.13,.3,.15-sw*.12,0,.085,S,-1.4);ln(.3,.62,.4-sw*.08,.2,.07,S,-1);el(j,.5,.25,.24,C,-.5);el(j-.02,.66,.31,.16,S,.3);el(j-.04,.6,.2,.13,C,.5);ln(-.31,.64,-.4+sw*.08,.18,.08,S,.2);hx=.16+j;hy=.85;el(hx,hy,.11,.09,S,1);ty=.55}
  else{ln(-.05,.4,-.05+sw*.17,0,.055,S,-.5);ln(.05,.4,.05-sw*.17,0,.055,S,-1.3);el(j,.56,.15,.21,C);el(j-.02,.66,.17,.09,C,.7);ln(-.13+j,.66,-.18-sw*.12,.38,.04,S);ln(.13+j,.66,.17+sw*.12,.4,.04,S,-.6);hx=.03+j*1.4;hy=.89;el(hx,hy,.12,.12,S,.6)}
  if(sol){const m=role===7?K.MED:K.MIL;if(plan!=='fluttuante'){el(hx-.01,hy+.05,.15,.1,m,1);el(hx+.09,hy-.01,.05,.045,K.VISOR,1.5)}
   if(role===7){el(tx-.02,ty,.05,.1,K.COLD);el(tx-.02,ty,.1,.045,K.COLD)}else if(role===6){el(tx-.19,ty+.06,.09,.17,K.HAZ,.4);ln(tx,ty-.08,tx+.42,ty-.04,.035,K.METAL,1);el(tx+.46,ty-.04,.05,.05,K.FIRE,1)}else if(role<20){ln(tx-.06,ty-.04,tx+.4,ty+.02,.035,K.METAL,1.6);el(tx-.15,ty+.05,.06,.12,K.MIL,-1)}}
  if(role===16||role===17){const up=role===16?.05*cw:.12*sw;ln(tx+.1,ty+.06,tx+.24,ty+.38+up,.045,S,.5);if(role===16){ln(tx+.24,ty+.34+up,tx+.3,ty+.56+up,.035,K.BARK,.5);el(tx+.31,ty+.66+up,.09,.11,K.FIRE,1.4+cw*.5)}else{ln(tx+.2,ty+.42+up,tx+.46,ty+.54+up,.04,K.METAL,1);el(tx-.02,ty+.02,.15,.05,K.REDL,0)}}
  if(role===18){const q=cw*.02;el(tx-.16,ty+.27+q,.31,.25,F,.6);el(tx-.26,ty+.36+q,.13,.11,K.MEMB,1.2);el(tx-.02,ty+.2+q,.1,.1,K.GUM,.8);ln(tx-.4,ty+.1,tx+.12,ty+.34+q,.03,K.MEMB,1);ln(hx-.02,hy+.06,tx-.1,ty+.42+q,.03,S,.3)}
  if(role===19){el(tx-.12,ty+.13,.12,.06,F,-.6)}
  if(role===20){el(hx,hy+.06,.15,.08,K.BONE,.6);ln(tx-.08,ty-.02,tx+.44,ty+.05,.05,K.METAL,1);el(tx+.46,ty+.05,.04,.05,K.ACID,1)}
  if(role>22){const k=role===23?1:-1;ln(tx+.06,ty+.08,tx+.42,ty+.16+sw*.2*k,.05,S,.9);ln(tx+.42,ty+.16+sw*.2*k,tx+.6,ty-.06+sw*.26*k,.045,K.DARK,2);ln(tx-.06,ty+.06,tx-.34,ty-.1-sw*.2*k,.05,S,.2);ln(tx-.34,ty-.1-sw*.2*k,tx-.44,ty-.36,.04,K.DARK,2);ln(hx-.06,hy-.02,tx-.04,ty-.12,.03,K.DARK,1);el(tx-.14,ty+.12,.13,.1,K.PALE,.3);el(tx-.18,ty+.16,.05,.05,F,.5);el(hx+.07,hy,.045,.04,K.EMBER,1.5)}
  if(role===21){el(tx+.3,ty-.1,.1,.34,K.GLASS,1.6);el(tx+.3,ty-.1,.05,.06,K.MED,2)}
  if(cured){el(tx,ty,.13,.06,K.MED,1);el(hx,hy+.06,.12,.05,K.COLD,-1)}
  else if(mild){el(hx-.05,hy+.03,.055,.05,F,.6);if(h>6)el(tx-.06,ty+.1,.05,.05,F,.4);if(h>10)ln(tx-.06,ty+.08,tx-.16,ty-.08,.025,F,.3)}
  else if(role<3&&plan!=='fluttuante')el(hx+.06,hy+.01,.03,.03,K.GLOW,-.5);
  if(inf){const r=rng(role*91+plan.length);el(tx-.13+j,ty+.2,.17,.15,F,.7);for(let k=0;k<(role===8?7:6);k++)el(tx+j+(r()-.5)*.42,ty+(r()-.45)*.44,.06+r()*.08,.06+r()*.07,k%4===3?K.GUM:F,.7);el(hx-.03,hy+.05,.12,.1,F,1);ln(tx+j,ty+.1,tx-.36,ty+.22+[0,.14,-.06,.1][fr],.028,F,.4);if(role===4||role===8)ln(tx+j,ty,tx+.36,ty+.05+[.1,-.05,.16,0][fr],.03,F,.8);if(role===8){ln(hx-.04,hy+.08,hx-.12,hy+.34,.03,K.MEMB,.6);el(hx+.05,hy,.04,.04,K.EYE,2)}}
 });if(SPR.size>1500)SPR.clear();SPR.set(key,s);return s}
// ---------- modelli a voxel: mezzi, tende, cannoni ----------
function vox(l,w,h,vs,fn){const a=new Uint16Array(l*w*h);for(let z=0;z<h;z++)for(let y=0;y<w;y++)for(let x=0;x<l;x++){const m=fn(x,y,z,abs(y-(w-1)/2)/(w/2),x/(l-1));if(m)a[(z*w+y)*l+x]=m}
 const o=new Uint16Array(a.length);for(let i=0;i<a.length;i++)if(a[i]){const z=i/(l*w)|0,y=(i/l|0)%w,x=i%l,up=z===h-1||!a[i+l*w],e=x===0||y===0||!a[i-1];o[i]=a[i]*8+1+(clamp((up?4.1:2.2)+(e?.6:0)+(z/h)*.6+(up?(hash(x>>1,y>>1,l+h)-.5)*1.1-(x%6===3?.8:0):(hash(x,z,l)-.5)*.6),0,7)|0)}
 let top=0;for(let i=0;i<o.length;i++)if(o[i])top=i/(l*w)|0;return{l,w,h:top+1,vs,a:o,r:hypot(l,w)/2*vs}}
const VX={};
function models(){if(VX.car)return;const car=(m,l=11)=>vox(l,6,4,.5,(x,y,z,v,u)=>z===0?(v<.7&&(x===2||x===l-3)?K.DARK:v<.8?K.METAL:0):z===1?(u<.06&&v>.6?K.DARK:u>.94&&v>.4?K.LAMP:v>.98?0:m):z===2?(u>.2&&u<.75&&v<.8?(v>.55||u<.32||u>.64?K.GLASS:m):0):z===3&&u>.32&&u<.62&&v<.5?m:0);
 VX.car=[car(K.CAR1),car(K.CAR2),car(K.CIV2,14),car(K.CIV3,9)];
 VX.truck=vox(15,7,7,.5,(x,y,z,v,u)=>z===0?(x%5===1?K.DARK:v<.7?K.METAL:0):u>.74?(z<4&&v<.9?(z===3&&v<.7?K.GLASS:K.MIL):0):z<5+(v<.5?1:0)&&v<1?(z>3?K.CLOTH:K.MIL):0);
 VX.ambu=vox(13,7,6,.5,(x,y,z,v,u)=>z===0?(x%5===1?K.DARK:v<.7?K.METAL:0):u>.78?(z<3&&v<.9?K.GLASS:0):z<5&&v<1?(z===4&&((abs(x-5)<1&&v<.6)||(v<.2&&abs(x-5)<3))?K.COLD:K.MED):z===5&&x===9&&v<.4?K.REDL:0);
 VX.tank=vox(19,13,5,.5,(x,y,z,v,u)=>{const tr=v>.6;if(tr)return z<3&&(z<2||(u>.03&&u<.97))?(x%3===1?K.METAL:K.DARK):0;if(z<3)return K.MIL;if(z===3)return u>.08&&u<.92?(x<4?K.DARK:x===14||v>.45?K.CONC:K.MIL):0;return 0});
 VX.turret=vox(25,9,6,.5,(x,y,z,v,u)=>{const d=hypot((x-6)/5.6,(y-4)/4.4);if(z<5&&d<1-max(0,z-2)*.16)return z===4&&hypot(x-4.5,y-4)<1.6?K.HAZ:z<1?K.DARK:z===4?K.PAINT:K.MIL;if((z===2||z===3)&&x>10&&v<.3)return x>22?K.DARK:x>18?K.CONC:K.METAL;return 0});
 VX.gun=vox(21,9,8,.5,(x,y,z,v,u)=>{if(z<2&&x<11&&v<.9)return z?K.MIL:K.DARK;const e=2+(x-5)*.34;if(x>4&&abs(z-e)<1.2&&v<.3)return x>18?K.DARK:K.METAL;if(z<5&&x>4&&x<9&&v>.35&&v<.7)return K.MIL;return 0});
 VX.tenda=vox(15,11,7,.5,(x,y,z,v,u)=>{const r=5.4*sqrt(max(0,1-pow(z/6.6,2))),c=abs(y-5);if(c>r)return 0;if(x===0||x===14)return c<1.6&&z<4?K.DARK:K.PAINT;if(z>=4&&(abs(x-7)<1.2&&c<3.4||c<.8&&abs(x-7)<3.6))return K.COLD;return x%5===0?K.PAINT:K.MED});
 VX.gunship=vox(27,23,7,.6,(x,y,z,v,u)=>{const c=abs(y-11);if(c<=2.6-max(0,u-.8)*9&&u>.12&&z>0&&z<5)return u>.74&&z>2?K.GLASS:z===1&&u>.6?K.DARK:K.MIL;if(z===3&&x>9&&x<16&&c<9)return K.METAL;if(z>1&&z<5&&c>7&&c<11&&x>7&&x<18)return z===4&&x>9&&x<16&&c>7.5&&c<10.5?K.DARK:K.MIL;if(c<1&&u<=.14&&z>1)return K.METAL;if(c<4&&u<.06&&z===5)return K.HAZ;return 0});
 VX.shuttle=vox(31,19,9,.62,(x,y,z,v,u)=>{const c=abs(y-9),r=4.6*sqrt(max(0,1-pow(abs(u-.5)*2,4)));if(c<r&&z>0&&z<7-c*.5)return u>.86&&z>2?K.GLASS:z===5&&c<1?K.CAR2:(x%7===3?K.METAL:K.PAINT);if(z===2&&u<.55&&c<9.5-u*9)return K.CAR2;if(u<.12&&c<3&&z>1&&z<6)return K.DARK;return 0});
}
// ---------- vita: stato, abitanti, esercito ----------
Object.assign(CityView.prototype,{
 initLife(){models();const r=this.rl=rng(this.seed*57+3),G=this.G,V=G.nodes.filter(n=>n.e.length);this.V_=V;
  // celle della città ordinate per ora d'arrivo: da qui si leggono i punti del fronte
  for(const n of V)n.port=1e9;const port=this.B.find(b=>b&&b.pads);this.pads=[];if(port){this.pads=port.pads.map((p,i)=>({x:p[0],y:p[1],q:p[2],z:port.z0+3.2,t:i*7+2,ph:i}));let b=V[0];for(const n of V)if(hypot(n.x-port.x,n.y-port.y)<hypot(b.x-port.x,b.y-port.y))b=n;b.port=0;const q=[b];while(q.length){const n=q.shift();for(const e of n.e){const o=e.a===n?e.b:e.a,d=n.port+e.l;if(d<o.port-.01){o.port=d;q.push(o)}}}}
  const mkA=(k,i,m)=>({k,i,h:r(),h2:r(),h3:r(),o:0,x:0,y:0,z:0,d:0,v:3.4+r()*2.4,ph:r()*4,f:1,on:0,wait:0,st:0,tt:0,hit:0,rank:(i+.5)/m,ux:1,uy:0});
  const A=(k,n)=>Array.from({length:n},(_,i)=>mkA(k,i,n));this.civ=A('civ',400);this.sol=A('sol',120);this.cars=A('car',44);this.tanks=A('tank',8);this.larv=A('larva',70);this.crea=A('crea',14);
  const cast=['assalto','infiltra','assalto','supporto','corazza','infiltra','colosso','assalto','supporto','infiltra','corazza','assalto','infiltra','supporto'];this.crea.forEach((a,i)=>{a.caste=a.caste0=cast[i];a.cz=0;a.v=2+r()*1.6});this.tanks.forEach(a=>{a.v=2;a.ta=r()*6});
  for(const a of this.civ)a.o=.9+r()*.55;for(const a of this.sol)a.o=(r()-.5)*1.7;for(const a of this.cars){a.o=.42;a.v=11+r()*8}for(const a of this.tanks)a.o=(r()-.5)*.6;for(const a of this.larv)a.o=(r()-.5)*2;for(const a of this.crea)a.o=(r()-.5)*.8;
  this.sol.forEach(a=>{const q=a.i%14;a.role=q===3||q===9?6:q===6?7:5;a.sq=a.i/4|0});
  this.link();
  this.pt=Array.from({length:620},()=>({l:0}));this.pi=0;this.shots=[];this.boom=[];this.sites=new Map();this.pods=null;this.orb=null;this.dead=Array.from({length:90},()=>({on:0}));this.di=0;this.ships=Array.from({length:4},(_,i)=>({i,a:i*1.7,x:HW,y:HW,z:0,ang:0,g:0}));this.lastOrb=0},
 arAt(x,y){return this.G.arAt(x,y)},
 zAt(x,y){const L=this.L,X=x*L.S|0,Y=y*L.S|0;return X<0||Y<0||X>=L.N||Y>=L.N?0:L.Z[Y*L.N+X]},
 grad(x,y,d=7){const gx=this.arAt(x-d,y)-this.arAt(x+d,y),gy=this.arAt(x,y-d)-this.arAt(x,y+d),l=hypot(gx,gy)||1;return[gx/l,gy/l]},
 // punto del fronte: k sposta avanti (+) o dentro la carne (-)
 front(k=0){const c=this.cells,ar=this.G.ar,F=this.e.F+k;let a=0,b=c.length-1;while(a<b){const m=a+b>>1;if(ar[c[m]]<F)a=m+1;else b=m}const i=c[clamp(a+floor((Math.random()-.5)*260),0,c.length-1)];return[(i%HW)*2+Math.random()*2,(i/HW|0)*2+Math.random()*2]},
 // ---- lo stato vero scivola verso quello richiesto: niente salti ----
 sim(st,dt,t){const e=this.e,cx_=!!st.coex,own=!cx_&&(st.state==='presa'||(st.flesh||0)>.85),ras=st.state==='rasa',pop=st.popMax?clamp((st.pop??1)/st.popMax):1,G=this.G;
  const T={flesh:cx_?min(.05,st.flesh||0):clamp(st.flesh||0),mil:clamp(st.mil||0,0,cx_?.2:5),inf:cx_?.22:clamp(st.inf||0),si:ras?0:cx_?.3:clamp(st.inf||0),coex:cx_?1:0,cure:cx_?0:clamp(+st.cure?.stage||+st.cure||0,0,4),fight:clamp(st.fight||0),pop:ras?0:cx_?max(pop,.6):pop,rasa:ras?1:0,own:own?1:0,rip:st.state==='ripresa'?1:0,gar:st.garMax?clamp((st.garrison??1)/st.garMax):1,fort:st.fort||0},first=this.fresh;{const p=st.people;if(p&&p.pop>0&&!cx_&&!ras){T.si=clamp(p.inf/p.pop);T.inf=clamp((p.free??p.inf)/p.pop)}}
  const go=(k,sp)=>{const d=T[k]-(e[k]||0);e[k]=first?T[k]:(e[k]||0)+sign(d)*min(abs(d),max(abs(d)*1.2,sp*.25)*dt,sp*dt)};go('flesh',.07);go('mil',.45);go('inf',.2);go('si',.12);go('coex',.3);go('cure',.6);go('fight',.5);go('pop',.12);go('rasa',.12);go('own',.12);go('rip',.4);go('gar',.3);go('fort',.3);
  e.F=-.12+e.flesh*1.12+max(0,e.flesh-.85)*2;
  if(first){e.maxF=e.F+(e.rip?.22:0);this.lf=[]}e.maxF=max(e.maxF,e.F);if(!first&&e.mil<1&&!e.rasa)e.maxF=max(e.F,e.maxF-dt*.004);
  const gone_=this.gone,gc=this.siteStep(st,dt);let ch=gc,pc=0;for(const b of this.B){if(!b)continue;const i=b.id,f=e.F-b.ar;let g=0,bu=0,pw=1;
   if(f>.05){const k=smooth(.08,.32,f);g=(b.h1<.7?.06+b.h2*.12:.4+.5*b.h2)*k;pw=0}else if(f>-.02)pw=.2;
   if(b===G.land&&e.own>.3)g=max(g,.72);
   const war=max(0,e.mil-3)/2;if(war>0&&f<.05){const nr=clamp(1-abs(f)/.26),q=war*(.25+.75*nr)*(.35+.65*e.fight);if(b.h3<q*.75&&b!==G.land){g=max(g,.55+.45*b.h2);bu=1}}
   if(e.rip>.2&&f<.06&&b.ar<e.maxF&&b.h1<.6){g=max(g,.7);bu=1}
   if(e.rasa>0){g=max(g,clamp(e.rasa*1.6-b.h1*.5));bu=1;pw=0}
   if(e.mil>2.7)pw=min(pw,1-.55*smooth(2.7,4,e.mil));if(e.mil>4.4&&b.h2<.6)pw=0;const sk_=e.si>0&&e.own<.9?clamp((e.si-b.sk)*7+.1)*(1-e.own)*(e.coex>.5?.45:1):0;this.sik[i]=sk_;pw=min(pw,1-sk_*.9);if(b.crush&&!gone_[i]){g=max(g,.8);bu=max(bu,.3)}if(b.site){const d=this.sites.get(b.site);if(d&&d.on&&d.p.state==='distrutto')bu=.6;g=0}if(e.own>.5)pw=min(pw,b.h2<.12?.35:0);
   const d0=this.dmg[i],sp=g>d0?.22:.012,nd=first?g:d0+sign(g-d0)*min(abs(g-d0),sp*dt);if(nd-d0>.0005&&!first&&Math.random()<dt*3)this.puff(b.x+(Math.random()-.5)*b.a*2,b.y+(Math.random()-.5)*b.b*2,b.z0+2,'polvere',0,0,3);ch+=abs(nd-d0)*(b.a*b.b*.01);this.dmg[i]=nd;
   const b0=this.burn[i],nb2=first?bu:b0+(bu>b0?min(bu-b0,dt*.5):-min(b0-bu,dt*.004));if(bu>.5&&b0<.5&&nb2>=.5)b.fire=30+b.h1*40;if(first)b.fire=bu&&!e.rasa?10+b.h2*50:0;if(b.fire>0)b.fire-=dt*(e.mil>3.5&&e.fight>.3?.25:1);this.burn[i]=nb2;
   const p0=this.powr[i],np=first?pw:p0+sign(pw-p0)*min(abs(pw-p0),dt*.25);pc+=abs(np-p0);this.powr[i]=np}
  if(first){this.fresh=0;this.jump=1;this.ver=(this.ver||0)+1;this.pver=(this.pver||0)+1;this.acc=0;this.pacc=0;this.lf=[e.F,e.mil,e.rasa,e.maxF,e.own,e.si];this.place();return}
  const l=this.lf;this.acc+=ch;this.pacc+=pc;
  if(abs(e.F-l[0])>.0016||abs(e.mil-l[1])>.012||abs(e.rasa-l[2])>.012||abs(e.maxF-l[3])>.02||abs(e.own-l[4])>.015||abs(e.si-l[5])>.02||this.acc>.03){this.ver++;this.lf=[e.F,e.mil,e.rasa,e.maxF,e.own,e.si];this.acc=0}if(this.pacc>1.2){this.pacc=0;this.pver++}},
 // ---- collocazione iniziale coerente con lo stato ----
 spawn(a,lo=-9,hi=9,sk=0){const V=this.V_,R=Math.random;let n=V[0];for(let k=0;k<24;k++){n=V[floor(R()*V.length)];if(n.ar>lo&&n.ar<hi&&hypot(n.x-HW,n.y-HW)<CR+6&&(!sk||k>16||(n.sk<this.e.si+.04)===(sk>0)))break}const e=n.e[floor(R()*n.e.length)];a.n=n;a.m=e.a===n?e.b:e.a;a.E=e;a.d=R()*e.l;a.wait=0;a.st=0;a.grow=0;const p=this.lane(a);a.x=p[0];a.y=p[1]},
 lane(a){const e=a.E,n=a.n,m=a.m,u=a.d/e.l,ux=(m.x-n.x)/e.l,uy=(m.y-n.y)/e.l,q=a.o*(e.w+(a.k==='civ'?.9:0));return[lerp(n.x,m.x,u)-uy*q,lerp(n.y,m.y,u)+ux*q,ux,uy]},
 place(){const F=this.e.F;this.sw1=0;this.now2=0;this.big=null;for(const b of this.B)if(b)b.crush=0;for(const a of this.civ)this.spawn(a,F+.02,9,this.e.si>.02?(a.h<this.e.inf?1:-1):0);for(const a of this.sol)this.spawn(a,F+.03,this.e.mil>1.4&&this.e.flesh>.015?F+.3:9);for(const a of this.cars)this.spawn(a,F+.05);for(const a of this.tanks)this.spawn(a,F+.05,F+.4);for(const a of this.larv)this.spawn(a,-9,F);for(const l of[this.civ,this.sol,this.cars,this.tanks,this.larv,this.crea])for(const a of l){a.grow=1;a.on=0;a.inf=0;a.q=0}for(const c of this.chk)c.q.length=0;for(const d of this.dead)d.on=0;this.shots.length=0;this.boom.length=0},
 // avanza lungo la strada; ai nodi sceglie
 step(a,sp,dt,ch){a.d+=sp*dt;let g=0;while(a.d>=a.E.l&&g++<4){const n=a.m;a.d-=a.E.l;const o=ch(a,n,a.n)||a.n;a.n=n;a.E=n.e.find(e=>e.a===o||e.b===o)||n.e[0];a.m=a.E.a===n?a.E.b:a.E.a}
  const p=this.lane(a),k=min(1,dt*(a.k==='car'?5:4));a.x+=(p[0]-a.x)*k;a.y+=(p[1]-a.y)*k;a.ux=p[2];a.uy=p[3]},
 turn(a){const n=a.n;a.n=a.m;a.m=n;a.d=a.E.l-a.d},
 seek(a,tar,sp,dt,tol=.02){const c=this.arAt(a.x,a.y),d=tar-c;if(abs(d)<tol){a.hold=1;const p=this.lane(a);a.x+=(p[0]-a.x)*min(1,dt*4);a.y+=(p[1]-a.y)*min(1,dt*4);return}a.hold=0;const up=a.m.ar>a.n.ar;if((d>0)!==up&&Math.random()<dt*3)this.turn(a);this.step(a,sp*(abs(d)>.15?1.35:1),dt,(q,n,bk)=>{let b=null,bs=1e9;for(const e of n.e){const o=e.a===n?e.b:e.a;if(o.exit)continue;const s=abs(o.ar-tar)+(o===bk?.05:0)+Math.random()*.03;if(s<bs){bs=s;b=o}}return b})},
 puff(x,y,z,k,vx=0,vy=0,vz=0,s=1){const p=this.pt[this.pi=(this.pi+1)%this.pt.length];p.x=x;p.y=y;p.z=z;p.k=k;p.vx=vx;p.vy=vy;p.vz=vz;p.s=s;p.l=p.L={pezzo:1.5,croce:1.1,cura:1.3,acido:.6,fumo:3.4,fuoco:.55,brace:1.8,polvere:1.6,vapore:3,sangue:.5,spora:4,scintilla:.35,fiamma:.4,nero:4.2}[k]||1;return p},
 blast(x,y,s=1,k=0){const R=Math.random,z=this.zAt(x,y);this.boom.push({x,y,z,s,t:0,k});for(let i=0;i<7*s;i++){const a=R()*TAU;this.puff(x,y,z+1,'fuoco',cos(a)*7*s*R(),sin(a)*7*s*R(),4+R()*9*s,s);if(i%2)this.puff(x+cos(a)*2*s,y+sin(a)*2*s,z+2,i%4===1?'nero':'polvere',cos(a)*3,sin(a)*3,3+R()*4,s);this.puff(x,y,z+1,'scintilla',cos(a)*22*R(),sin(a)*22*R(),8+R()*16)}},
 shoot(x,y,z,tx,ty,tz,k=0){if(this.shots.length<90)this.shots.push({x,y,z,tx,ty,tz,t:0,k,L:hypot(tx-x,ty-y)/(k===2?34:k===1?46:90)+.02})},
 life(t,dt){const e=this.e,F=e.F,R=Math.random,o_=this.st.order;this.act_=(this.st.sw||0)>.3&&(o_==='assalta'||o_==='assedia'||o_==='divora'||o_==='fortifica')&&e.own<.5&&e.coex<.5;const fl=(e.flesh>.015||this.act_)&&e.coex<.5,war=e.mil>1.4&&fl,own=e.own>.5;this.DF.fill(0);this.DC.fill(0);this.roster(t,dt,war,own);const N=this.nw;
  // --- abitanti ---
  const infN=e.inf,curf=smooth(2.6,3.4,e.mil)*.55*(1-smooth(4.3,4.8,e.mil));for(const c of this.chk){c.on=e.mil>c.thr+.15&&c.n.ar>F+.04;if(c.q.length&&(c.t-=dt)<0){c.t=1+R()*1.1;const a=c.q.shift();a.st=0;a.pass=t+14}if(!c.on)for(const a of c.q.splice(0))a.st=0}
  for(const a of this.civ){const want=a.rank<max(e.pop*(1-curf),own?.3:0,e.pop>0&&infN>.2?.12:0)&&e.rasa<.3,wi=a.h<infN||own;
   if(!a.on){if(want&&a.grow===1){a.on=1;a.inf=wi?1:0}else if(want&&R()<dt*.7){a.on=1;this.spawn(a,F+.03,9,e.si>.02?(wi?1:-1):0);a.inf=wi?1:0}else a.grow=0;continue}
   a.grow=min(1,a.grow+dt*1.5);
   if(a.st===3){a.tt-=dt;if(a.tt<=0){a.on=0;a.grow=0;a.st=0;this.corpse(a)}continue}if(a.st===4)continue;
   if(!want&&R()<dt*.25){a.on=0;a.grow=0;if(a.st===2){const i=a.q.q.indexOf(a);if(i>=0)a.q.q.splice(i,1)}continue}
   if(wi&&!a.inf){a.inf=.001;a.tt=2+a.h2*3}else if(!wi&&a.inf&&R()<dt*.2){a.on=0;a.grow=0;a.inf=0;continue}
   if(a.inf>0&&a.inf<1){a.inf=min(1,a.inf+dt/(a.tt||2));a.x+=(R()-.5)*dt*4;a.mv=0;continue}
   const c=this.arAt(a.x,a.y);
   if(a.inf>=1){// infetti: a scatti, a branchi; in guerra corrono verso i vivi
    const jerk=sin(t*(1.7+a.h2)+a.h3*20)>.55?0:1;a.mv=jerk;a.st=0;
    if(own)this.step(a,2.1*jerk+.4,dt,(q,n,bk)=>this.pack(q,n,bk,t));
    else if(war&&a.h3<.42){this.seek(a,F+.04+a.h2*.13,(5+a.h2*5)*(jerk*.7+.3),dt,.015);a.run=1}
    else if(a.pl&&a.pl!==a&&a.pl.on&&a.pl.inf>=1&&hypot(a.pl.x-a.x,a.pl.y-a.y)<46){a.run=0;const L=a.pl,k=a.pk*2.1,D=2.2+(a.pk&1)*1.7,tx=L.x+cos(k)*D,ty=L.y+sin(k)*D,dx=tx-a.x,dy=ty-a.y,d=hypot(dx,dy)||1,v=min(d,(d>9?7:3.4)*(jerk*.8+.2)*dt)/d;a.x+=dx*v;a.y+=dy*v;a.mv=d>1&&jerk?1:0;if(d>1){a.ux=dx/d;a.uy=dy/d}}
    else{a.run=0;this.step(a,(1.6+a.h2*1.5)*(jerk||a.h3<.3?1:0),dt,(q,n,bk)=>this.pack(q,n,bk,t))}
    continue}
   if(F>c+.012){a.st=3;a.tt=1.1;for(let k=0;k<3;k++)this.puff(a.x,a.y,this.zAt(a.x,a.y)+2,'sangue',(R()-.5)*8,(R()-.5)*8,6);continue}
   const near=c-F<.13&&fl;a.run=near||a.scare>t?1:0;
   if(a.st===2){// in coda al posto di blocco
    const c2=a.q,i=c2.q.indexOf(a);if(i<0){a.st=0;continue}const tx=c2.x-cos(c2.a+PI/2)*(i*2.1+1.6)+cos(c2.a)*1.2,ty=c2.y-sin(c2.a+PI/2)*(i*2.1+1.6)+sin(c2.a)*1.2,dx=tx-a.x,dy=ty-a.y,d=hypot(dx,dy);if(d>.3){const v=min(d,4*dt)/d;a.x+=dx*v;a.y+=dy*v;a.ux=dx/d;a.uy=dy/d;a.mv=1}else a.mv=0;if(near){c2.q.splice(i,1);a.st=0}continue}
   if(a.wait>0&&!a.run){a.wait-=dt;a.mv=0;continue}a.mv=1;
   if(near&&a.m.ar<a.n.ar&&a.m.ar<c&&R()<dt*5)this.turn(a);
   this.step(a,a.v*(a.run?2.3+a.h2:1),dt,(q,n,bk)=>{
    if(q.run||e.mil>4.3){let b=null,bs=1e9;for(const E of n.e){const o=E.a===n?E.b:E.a,s=(e.mil>4.3&&!near?o.port*.02:0)-o.ar*3+R()*.25+(o===bk?.3:0)+(o.exit?.2:0);if(s<bs){bs=s;b=o}}return b}
    if(n.chk&&n.chk.on&&n.chk.q.length<8&&!(q.pass>t)&&q.h2<.75){const k=n.chk;if(!k.q.length)k.t=1.5;k.q.push(q);q.q=k;q.st=2}
    if(R()<.12+(n.e.length>3?.12:0))q.wait=1.5+R()*7;
    const c=n.e.filter(E=>{const o=E.a===n?E.b:E.a;return o!==bk&&!o.exit&&o.ar>F+.08});if(!c.length)return bk;const E=c[floor(R()*c.length)];return E.a===n?E.b:E.a})}
  if((this.pkt=(this.pkt||0)-dt)<0){this.pkt=2.5;const il=this.civ.filter(a=>a.on&&a.inf>=1);for(const a of il)a.ky=(a.x/34|0)*9+(a.y/34|0);il.sort((a,b)=>a.ky-b.ky);let L=null,k=0;for(const a of il){if(!L||k>6||a.ky!==L.ky){L=a;k=0}a.pl=L;a.pk=k++}}
  // gli infetti si gettano sui vicini
  for(let k=0;k<26;k++){const a=this.civ[floor(R()*400)],b=this.civ[floor(R()*400)];if(!a.on||!b.on||a.inf<1||b.inf>0||b.st>1)continue;if(abs(a.x-b.x)<7&&abs(a.y-b.y)<7&&(infN>.5||fl)){b.scare=t+4;a.hit=t+.7;if(R()<.25)this.puff(b.x,b.y,this.zAt(b.x,b.y)+3,'sangue',(R()-.5)*6,(R()-.5)*6,5)}}
  // --- soldati ---
  const sn=e.mil<.25?0:min(1,(.1+e.mil*.2)*(.35+.65*e.gar))*(own?0:1)*(1-e.rasa);
  for(const a of this.sol){const want=N&&N.f?N.sol[a.i]&&!own&&e.rasa<.3:a.rank<sn&&(a.role!==6||e.mil>2.3)&&(a.role!==7||e.mil>1.4);if(!a.on){if(want&&a.grow===1)a.on=1;else if(want&&R()<dt*.6){a.on=1;this.spawn(a,F+.12,war?F+.4:9)}else a.grow=0;continue}
   a.grow=min(1,a.grow+dt*1.5);if(a.st===4)continue;if(a.st===3){a.tt-=dt;if(a.tt<=0){a.on=0;a.grow=0;a.st=0;this.corpse(a)}continue}if(!want){a.on=0;a.grow=0;continue}
   const c=this.arAt(a.x,a.y);if(F>c+.01){if(!N){a.st=3;a.tt=1;continue}if((a.fcd=(a.fcd||0)-dt)<0){a.fcd=.35;this.hurt(a,.3);if(a.st===3)continue}}if(N&&a.stg>t){a.mv=0;continue}if(N&&N.bt&&this.duel(a,t,dt))continue;
   if(war){const tar=max(F,-.01)+(a.role===6?.035:a.role===7?.2:.05)+a.h2*(a.role===6?.03:.11);this.seek(a,tar,6.5,dt,.022);a.mv=!a.hold;const g=this.grad(a.x,a.y),d=c-F;
    if(a.hold){a.ux=g[0];a.uy=g[1]}
    if(d<.24&&(a.cd=(a.cd??a.h*2)-dt)<0){const z=this.zAt(a.x,a.y)+3.4;if(a.role===5){a.burst=(a.burst||3)-1;a.cd=a.burst>0?.11:.7+R()*1.8;if(a.burst<=0)a.burst=2+floor(R()*4);const L=8+R()*14,sx=(R()-.5)*7,tx=a.x+g[0]*L-g[1]*sx,ty=a.y+g[1]*L+g[0]*sx;this.shoot(a.x,a.y,z,tx,ty,this.zAt(tx,ty)+1.5);a.fire=t+.07}
     else if(a.role===6&&d<.12){a.cd=.035;const L=.8+R()*.4;this.puff(a.x+g[0]*2.4,a.y+g[1]*2.4,z-.6,'fiamma',g[0]*26*L+(R()-.5)*6,g[1]*26*L+(R()-.5)*6,(R()-.3)*3);a.fire=t+.1;if((a.ft=(a.ft??3)-.035)<0){a.cd=1.2+R()*1.5;a.ft=1.5+R()*2.5}}}}
   else{const L=this.sol[a.sq*4];if(a!==L&&L.on&&L.E&&e.mil<2.9){const j=a.i%4,tx=L.x-L.ux*j*2.6+(j&1?1:-1)*.9*L.uy,ty=L.y-L.uy*j*2.6-(j&1?1:-1)*.9*L.ux,dx=tx-a.x,dy=ty-a.y,d=hypot(dx,dy);if(d>40){a.x=tx;a.y=ty}else if(d>.4){const v=min(d,5.6*dt)/d;a.x+=dx*v;a.y+=dy*v;a.ux=dx/d;a.uy=dy/d;a.mv=1}else a.mv=0}
    else{a.mv=1;const ck=e.mil>1&&a.sq%3&&this.chk.length?this.chk[a.sq%this.chk.length]:null;if(ck&&ck.on&&hypot(ck.x-a.x,ck.y-a.y)<9){a.mv=0;a.ux=cos(t*.4+a.h*6);a.uy=sin(t*.4+a.h*6)}else this.step(a,3.6,dt,(q,n,bk)=>{const c=n.e.map(E=>E.a===n?E.b:E.a).filter(o=>o!==bk&&!o.exit&&o.ar>F+.06);return c[floor(R()*c.length)]})}
    if(infN>.15&&e.mil>1&&R()<dt*.25){const b=this.civ[floor(R()*400)];if(b.on&&b.inf>=1&&hypot(b.x-a.x,b.y-a.y)<30){this.shoot(a.x,a.y,this.zAt(a.x,a.y)+3.4,b.x,b.y,this.zAt(b.x,b.y)+2);a.fire=t+.08;if(N)this.hurt(b,.4);else{b.st=3;b.tt=.5}this.puff(b.x,b.y,this.zAt(b.x,b.y)+3,'sangue',0,0,5)}}}}
  this.war(t,dt,war,own)},
 pack(a,n,bk,t){let b=null,bs=9;const p=a.h2*9|0;for(const E of n.e){const o=E.a===n?E.b:E.a;if(o.exit)continue;const s=hash(o.i,p,(t/22|0))+(o===bk?.8:0)+(o.sk<this.e.si?0:.6);if(s<bs){bs=s;b=o}}return b},
 corpse(a){const d=this.dead[this.di=(this.di+1)%this.dead.length];d.on=1;d.x=a.x;d.y=a.y;d.t=0;d.f=a.f},
});
// ---------- guerra: mezzi, creature, artiglieria, tentacoli, particelle ----------
Object.assign(CityView.prototype,{
 lt(x,y,z,r,a,cold){const V=this.V,dx=x-V.cx,dy=y-V.cy,X=this.w/2+V.ppu*(dx*V.rx+dy*V.ry),Y=this.h/2-V.ppu*((dx*V.fx+dy*V.fy)*ST+z*CT),q=r*V.ppu;if(X<-q||Y<-q||X>this.w+q||Y>this.h+q)return;const D=cold?this.DC:this.DF,dw=this.dw,rx=max(1.2,q/4),ry=max(1,q*ST/4),cx=X/4,cy=Y/4;for(let j=max(0,ceil(cy-ry));j<=min(this.dh-1,cy+ry);j++)for(let i=max(0,ceil(cx-rx));i<=min(dw-1,cx+rx);i++){const u=(i-cx)/rx,v=(j-cy)/ry,d=1-u*u-v*v;if(d>0){const k=j*dw+i,o=D[k]+a*d;D[k]=o>1.6?1.6:o}}},
 near(list,x,y,r,n){let b=null,bd=r*r;for(let k=0;k<n;k++){const a=list[floor(Math.random()*list.length)];if(!a.on||a.st>2||a.inf>=1)continue;const d=(a.x-x)*(a.x-x)+(a.y-y)*(a.y-y);if(d<bd){bd=d;b=a}}return b},
 war(t,dt,war,own){const e=this.e,F=e.F,R=Math.random,fl=(e.flesh>.015||this.act_)&&e.coex<.5,G=this.G,rnd=(q,n,bk)=>{const c=n.e.map(E=>E.a===n?E.b:E.a).filter(o=>o!==bk&&(!o.exit||q.k==='car')&&o.ar>F+.07);return c[floor(R()*c.length)]};
  const cw=e.rasa>.2?0:max(e.pop*max(.05,1-e.mil/3)*(1-e.own)*(1-.85*min(1,e.si)),e.mil>1.2&&!own?.18:0);
  for(const a of this.cars){const want=a.rank<cw;a.mil=e.mil>1.2&&(a.rank<.18);if(!a.on){if(want&&a.grow===1)a.on=1;else if(want&&R()<dt*.6){a.on=1;this.spawn(a,F+.08)}else a.grow=0;continue}a.grow=min(1,a.grow+dt);if(!want&&R()<dt*.4){a.on=0;a.grow=0;continue}
   if(F>this.arAt(a.x,a.y)+.005){a.on=0;a.grow=0;this.blast(a.x,a.y,.5);continue}
   let v=a.v;if(a.m.chk&&a.m.chk.on&&a.E.l-a.d<9)v*=.25;if(e.mil>3)v*=.8;this.step(a,v,dt,rnd)}
  const tn=own?0:clamp((e.mil-2.6)/2)*(1-e.rasa)*(.4+.6*e.gar);const N=this.nw;for(const a of this.tanks){if(a.st===5){if((a.tt-=dt)<0){a.st=0;a.on=0;a.grow=0}else if(R()<dt*5)this.puff(a.x+(R()-.5)*3,a.y+(R()-.5)*3,this.zAt(a.x,a.y)+3,R()<.4?'fuoco':'nero',0,0,5,.8);continue}const want=N&&N.f?a.i<N.tk&&!own&&e.rasa<.3:a.rank<tn;if(!a.on){if(want&&a.grow===1)a.on=1;else if(want&&R()<dt*.3){a.on=1;this.spawn(a,F+.2,F+.6)}else a.grow=0;continue}a.grow=min(1,a.grow+dt*.7);if(!want){a.on=0;a.grow=0;continue}
   const c=this.arAt(a.x,a.y);if(F>c+.01){if(!N){a.on=0;a.grow=0;this.blast(a.x,a.y,1.1);continue}if((a.fcd=(a.fcd||0)-dt)<0){a.fcd=.5;this.hurt(a,.5);if(a.st===5)continue}}
   if(fl)this.seek(a,F+.06+a.h*.08,2.6,dt,.025);else this.step(a,1.6,dt,rnd);const g=fl?this.grad(a.x,a.y):[a.ux,a.uy];let d=atan2(g[1],g[0])-a.ta;d=atan2(sin(d),cos(d));a.ta+=clamp(d,-dt,dt);
   const bd=atan2(a.uy,a.ux),b0=a.ba??bd;a.ba=b0+atan2(sin(bd-b0),cos(bd-b0))*min(1,dt*2);
   if(fl&&c-F<.2&&abs(d)<.25&&(a.cd=(a.cd??R()*3)-dt)<0){a.cd=2.6+R()*2.6;a.fire=t+.12;const z=this.zAt(a.x,a.y)+3,L=16+R()*10,q=[a.x+cos(a.ta)*L,a.y+sin(a.ta)*L];this.shoot(a.x+cos(a.ta)*6,a.y+sin(a.ta)*6,z,q[0],q[1],this.zAt(q[0],q[1]),1);this.puff(a.x+cos(a.ta)*6,a.y+sin(a.ta)*6,z,'polvere',cos(a.ta)*5,sin(a.ta)*5,1)}}
  // larve e creature
  const ln=e.rasa>.4?0:clamp(e.flesh*1.7);for(const a of this.larv){const want=a.rank<ln&&fl;if(!a.on){if(want&&a.grow===1)a.on=1;else if(want&&R()<dt){a.on=1;this.spawn(a,-9,F-.01)}else a.grow=0;continue}a.grow=min(1,a.grow+dt);if(!want||F<this.arAt(a.x,a.y)-.05){a.on=0;a.grow=0;continue}const v=(3+a.h*4)*(sin(t*5+a.ph*9)>-.3?1:.1);if(own||a.h<.5)this.step(a,v,dt,(q,n,bk)=>{const c=n.e.map(E=>E.a===n?E.b:E.a).filter(o=>!o.exit&&o.ar<F+.02);return c[floor(R()*c.length)]});else this.seek(a,F-.02-a.h2*.08,v,dt,.01)}
  this.swarm(t,dt,war,own);
  // baricentro del fronte
  if(fl&&(!this.fc||(this.fct=(this.fct||0)-dt)<0)){this.fct=.5;let x=0,y=0;const q=this.front(0);this.fcT=this.fcT?[lerp(this.fcT[0],q[0],.25),lerp(this.fcT[1],q[1],.25)]:q;this.fc??=[...this.fcT]}if(this.fc&&this.fcT){this.fc[0]+=(this.fcT[0]-this.fc[0])*dt*.4;this.fc[1]+=(this.fcT[1]-this.fc[1])*dt*.4}
  const sh=own?0:e.mil>4.6?4:e.mil>4?2:e.mil>3.4?1:0;for(const s of this.ships){const on=s.i<sh&&(this.fc||0);s.g=clamp(s.g+(on?dt*.35:-dt*.35));if(s.g<=0||!this.fc)continue;s.a+=dt*(.32+s.i*.05)*(s.i&1?-1:1);const q=30+s.i*9+sin(t*.4+s.i)*6,x=this.fc[0]+cos(s.a)*q+(1-ease(s.g))*150*cos(s.i*2.4),y=this.fc[1]+sin(s.a)*q*.8+(1-ease(s.g))*150*sin(s.i*2.4),vx=x-s.x,vy=y-s.y;s.x=x;s.y=y;s.z=40+sin(t*1.1+s.i*2)*2.5;const an=atan2(this.fc[1]-y,this.fc[0]-x);s.ang=an;
   if(s.g>.8&&fl&&(s.cd=(s.cd??2)-dt)<0){s.n=(s.n||14)-1;s.cd=s.n>0?.07:1.6+R()*2;if(s.n<=0)s.n=10+floor(R()*12);if(s.n===5&&R()<.5){const p=this.front(-.05);this.shoot(s.x,s.y,s.z-1,p[0],p[1],this.zAt(p[0],p[1]),1)}const L=16+s.n*1.1,tx=s.x+cos(an)*L+(R()-.5)*3,ty=s.y+sin(an)*L+(R()-.5)*3;this.shoot(s.x+cos(an)*5,s.y+sin(an)*5,s.z-1,tx,ty,this.zAt(tx,ty));s.fire=t+.05}}
  // artiglieria e bombardamento orbitale
  let gn_=0;for(const g of G.guns){g.on=N&&N.f?!own&&g.ar>F+.02&&e.rasa<.2&&gn_++<N.gn:!own&&e.mil>g.thr+.15&&g.ar>F+.02&&e.rasa<.2;if(!g.on||!fl)continue;if((g.cd=(g.cd??g.ph)-dt)<0){g.cd=2.8+R()*3.5;const p=N&&N.bt&&this.aimUs(g.x,g.y,120)||this.front(-.03-R()*.12);g.a=atan2(p[1]-g.y,p[0]-g.x);g.fire=t+.14;this.shoot(g.x+cos(g.a)*4,g.y+sin(g.a)*4,this.zAt(g.x,g.y)+4,p[0],p[1],this.zAt(p[0],p[1]),2);for(let k=0;k<4;k++)this.puff(g.x+cos(g.a)*5,g.y+sin(g.a)*5,5,'polvere',cos(g.a)*7+R()*3,sin(g.a)*7,3)}}
  if(e.mil>4.8&&!own&&fl&&t-this.lastOrb>11){this.lastOrb=t+R()*4;const p=this.front(-.08);this.orb={x:p[0],y:p[1],u:0}}
  if(this.orb&&(this.orb.u+=dt/3.4)>1)this.orb=null;
  for(const f of[this.orb,...(this.st.fx||[]).filter(f=>f&&f.type==='orbita')])if(f&&f.u>.42&&f.u<.8){const p=this.fxAt(f);if(R()<dt*7)this.blast(p[0]+(R()-.5)*14,p[1]+(R()-.5)*14,1+R())}
  for(const f of this.st.fx||[])if(f&&(f.type==='esplosione'||f.type==='bomba')&&!f._b){f._b=1;const p=this.fxAt(f);for(let k=0;k<4;k++)this.blast(p[0]+(R()-.5)*12,p[1]+(R()-.5)*12,1.5)}
  // tentacoli al fronte
  for(const q of this.tent){const c=F-(q.ar??9),ok=fl&&!own&&c>.004&&c<.13&&e.rasa<.3;q.g=clamp(q.g+(ok||q.T?dt*.9:-dt*1.2));if(q.g<=0&&fl&&!own&&R()<dt*.8*min(1,e.flesh*6)){const p=this.front(-.02);q.x=p[0];q.y=p[1];q.ar=this.arAt(p[0],p[1]);q.T=null}
   if(q.T){q.tt+=dt;const T=q.T;if(q.tt>.4&&T.st!==4){if(N&&T.hp!=null&&T.hp>.45&&T.k==='sol'){this.hurt(T,.4);q.T=null;q.g*=.5;continue}T.st=4;this.puff(T.x,T.y,this.zAt(T.x,T.y)+3,'sangue',0,0,7)}if(q.tt>2){T.st=0;T.on=0;T.grow=0;q.T=null;for(let k=0;k<3;k++)this.puff(q.x,q.y,this.zAt(q.x,q.y)+3,'sangue',(R()-.5)*8,(R()-.5)*8,6)}}
   else if(q.g>.8&&ok&&R()<dt*1.3){const T=this.near(R()<.6?this.sol:this.civ,q.x,q.y,15,60);if(T&&!T.gr){q.T=T;q.tt=0}}}
  // incendi, camini
  for(const m of G.emit){if(this.dmg[m.b]>.3||this.powr[m.b]<.3&&m.k!=='fiamma'||this.powr[m.b]<.1)continue;if(R()<dt*(m.k==='fiamma'?16:2.6))this.puff(m.x+(R()-.5),m.y+(R()-.5),m.z,m.k==='fiamma'?'fuoco':m.k,0,0,m.k==='fiamma'?8:3.4,m.k==='fiamma'?.7:.8);if(m.k==='fiamma')this.lt(m.x,m.y,m.z,8,.5+.2*sin(t*17+m.x))}
  for(const b of this.B)if(b&&b.fire>0){const s=min(1,b.fire*.2),q=min(b.a,b.b);this.lt(b.x,b.y,b.z0+4,q*2.3,s*(.62+.2*sin(t*13+b.id)+.12*sin(t*29+b.id*3)));if(R()<dt*(4+q)*s){const x=b.x+(R()-.5)*q*1.6,y=b.y+(R()-.5)*q*1.6;this.puff(x,y,this.zAt(x,y)+.5,'fuoco',0,0,6+R()*5,.6+R()*.6)}if(R()<dt*2.4*s)this.puff(b.x+(R()-.5)*q,b.y+(R()-.5)*q,b.z0+6,'nero',0,0,5,1);if(R()<dt*2)this.puff(b.x+(R()-.5)*q,b.y+(R()-.5)*q,b.z0+4,'brace',(R()-.5)*3,(R()-.5)*3,7)}
  if(e.rip>.2||e.mil>3.8&&fl)for(let k=0;k<(e.rip>.2?4:1);k++)if(R()<dt*14){const p=this.front(.004);this.puff(p[0],p[1],this.zAt(p[0],p[1])+.6,'fuoco',0,0,5,.8);if(R()<.35)this.puff(p[0],p[1],3,R()<.4?'nero':'brace',0,0,6);this.lt(p[0],p[1],2,9,.9)}
  if(e.rasa>.3)for(let k=0;k<9;k++){const a=k*2.4,q=22+k*11,x=HW+cos(a)*q,y=HW+sin(a)*q;if(R()<dt*2.6)this.puff(x+(R()-.5)*4,y+(R()-.5)*4,this.zAt(x,y)+1,'nero',0,0,6.5,1.2);this.lt(x,y,2,9,.32+.14*sin(t*7+k*3)+.1*sin(t*17+k));if(R()<dt*3)this.puff(x+(R()-.5)*5,y+(R()-.5)*5,this.zAt(x,y)+.5,'fuoco',0,0,5,.8)}
  if(e.rasa>.3&&R()<dt*9){const a=R()*TAU,q=sqrt(R())*CR,x=HW+cos(a)*q,y=HW+sin(a)*q;this.puff(x,y,this.zAt(x,y),R()<.5?'nero':'brace',0,0,4)}
  if(own&&R()<dt*8){const a=R()*TAU,q=R()*30;this.puff(HW+cos(a)*q,HW+sin(a)*q,18+R()*10,'spora',cos(a)*2,sin(a)*2,2.5)}
  if(e.own>.1&&e.rasa<.4){const q=this.cap?25:20;this.lt(HW,HW,q,q*1.25,(.16+.24*(this.nl||0))*e.own)}
  // colpi, esplosioni, particelle
  for(let k=this.shots.length-1;k>=0;k--){const s=this.shots[k];s.t+=dt;if(s.t>=s.L){this.shots.splice(k,1);if(s.k>2||s.w){this.land(s,F)}else if(s.k===0){if(R()<.6)this.puff(s.tx,s.ty,s.tz,F>this.arAt(s.tx,s.ty)?'sangue':'scintilla',(R()-.5)*7,(R()-.5)*7,6)}else{this.blast(s.tx,s.ty,s.k===2?1.35:.8);if(N)this.area(s.tx,s.ty,s.k===2?10:6.5,s.k===2?.42:.34,0)}}}
  for(let k=this.boom.length-1;k>=0;k--){const b=this.boom[k];b.t+=dt;const l=1-b.t/.55;if(l<=0){this.boom.splice(k,1);continue}this.lt(b.x,b.y,b.z+2,22*b.s,1.5*l*l)}
  for(const p of this.pt){if(p.l<=0)continue;p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;switch(p.k){case'fumo':case'nero':case'vapore':p.x+=dt*1.6;p.vx*=1-dt;p.vy*=1-dt;break;case'polvere':p.vx*=1-dt*3;p.vy*=1-dt*3;p.vz*=1-dt*2;break;case'sangue':case'scintilla':case'acido':p.vz-=34*dt;break;case'pezzo':p.vz-=34*dt;if(p.z<(p.g??(p.g=this.zAt(p.x,p.y)))+.3&&p.vz<0){p.z=p.g+.3;p.vz*=-.3;p.vx*=.4;p.vy*=.4}break;case'fiamma':p.vx*=1-dt*2;p.vy*=1-dt*2;p.vz+=9*dt;break;case'brace':p.vx+=(R()-.5)*20*dt;p.x+=dt*2;break}}
  // riflettori: il cono cerca, poi si pianta sul fronte
  const nk=.35+this.night*.65;this.beams=[];for(const f of G.flood){if(e.mil<f.thr||f.ar<F+.01||own||e.rasa>.3)continue;let a;const g=fl?this.grad(f.x,f.y):[cos(f.a),sin(f.a)];a=atan2(g[1],g[0])+sin(t*(.35+(f.ph%1)*.25)+f.ph)*(f.small?1.4:.75);const L=(f.small?8:15)+sin(t*.5+f.ph*2)*4,x=f.x+cos(a)*L,y=f.y+sin(a)*L,z=this.zAt(x,y),q=f.small?3.4:5;this.lt(x,y,z,q,1.15*nk,1);if(!f.small||this.V.zoom>1.7)this.beams.push(f.x,f.y,f.z,x,y,z,q)}
  // navette
  for(const p of this.pads){const b=this.B.find(b=>b&&b.pads),ev=e.mil>4.3,live=this.dmg[b.id]<.3&&F<this.arAt(p.x,p.y)&&e.rasa<.2&&(ev||e.mil<2.2);const T=ev?11:26+p.ph*9;p.t+=dt;const u=(p.t%T)/T;p.show=live||p.h>.5&&p.show?1:0;p.h=u<.55?0:u<.78?pow((u-.55)/.23,2)*95:pow((1-u)/.22,2)*95;if(!live&&p.h<1)p.show=0;if(p.show&&u>.5&&p.h<40){this.lt(p.x,p.y,p.z,p.q*1.6,.7,1);if(R()<dt*14)this.puff(p.x+(R()-.5)*4,p.y+(R()-.5)*4,p.z+p.h*.6,'polvere',(R()-.5)*16,(R()-.5)*16,1)}}
  for(const d of this.dead)if(d.on&&((d.t+=dt)>25||F>this.arAt(d.x,d.y)+.04))d.on=0},
 fxAt(f){if(f._p)return f._p;if(!f.x&&!f.y)f._p=this.e.flesh>.01&&this.e.own<.5?this.front(-.03):[HW,HW];else f._p=[HW+(abs(f.x)<=1?f.x*CR:f.x),HW+(abs(f.y)<=1?f.y*CR:f.y)];return f._p},
});
// ---------- disegno di tutto ciò che si muove, con profondità vera ----------
let O,Zb,w_,h_,LU,PP,CX_,CY_,RX_,RY_,FX_,FY_,PC_,SX=0,SY=0,TN=0,LO=0,TK=0,CV;
const pj=(x,y,z)=>{const a=x-CX_,b=y-CY_;SX=w_/2+PP*(a*RX_+b*RY_);SY=h_/2-PP*((a*FX_+b*FY_)*ST+z*CT)};
const col=(m,l)=>{if(!EMI[m])l+=LO;return LU[m<<6|(EMI[m]?0:TN<<3)|(l<0?0:l>7?7:l|0)]};
const mix2=(p,c)=>{O[p]=0xff000000|((O[p]&0xfefefe)>>>1)+((c&0xfefefe)>>>1)};
const add3=(p,r,g,b)=>{const c=O[p];let R=(c&255)+r,G=(c>>8&255)+g,B=(c>>16&255)+b;O[p]=0xff000000|(B>255?255:B)<<16|(G>255?255:G)<<8|(R>255?255:R)};
const dark=p=>{const c=O[p];O[p]=0xff000000|((c>>>1)&0x7f7f7f)};
const shadow=(sx,sy,rx,ry,z)=>{for(let y=max(0,ceil(sy-ry));y<=min(h_-1,sy+ry);y++)for(let x=max(0,ceil(sx-rx));x<=min(w_-1,sx+rx);x++){const u=(x-sx)/rx,v=(y-sy)/ry,p=y*w_+x;if(u*u+v*v<=1&&Zb[p]<z+1.5&&Zb[p]>z-3)dark(p)}};
const light=(x,y)=>{const L=CV.LL,X=x*L.S|0,Y=y*L.S|0;TN=0;LO=CV.lo0;if(X<0||Y<0||X>=L.N||Y>=L.N)return;const i=Y*L.N+X,li=L.TI[i],q=(li&127)/127*CV.nk0;LO+=min(1,L.TS[i]*.3)*CV.sun0;if(q>.12){LO+=q*2.6;if(q>.3)TN=li>127?2:1}const cx=SX>>2,cy=SY>>2;if(cx>=0&&cy>=0&&cx<CV.dw&&cy<CV.dh){const k=cy*CV.dw+cx,f=CV.DF[k],c=CV.DC[k];if(c>.2){LO+=c*2;TN=5}if(f>.2){LO+=f*2;TN=3}}LO=LO<-1.1?-1.1:LO>1.25?1.25:LO};
const blit=(s,sx,sy,z,fl,grow=1,tol=1)=>{const{w,h,a}=s,x0=round(sx)-(w>>1),y0=round(sy)-h+1,n=h-ceil(h*grow),q=round(LO);for(let j=n;j<h;j++){const y=y0+j;if(y<0||y>=h_)continue;const zz=z+(h-1-j)/PC_+tol;for(let i=0;i<w;i++){const c=a[j*w+(fl?w-1-i:i)];if(!c)continue;const x=x0+i;if(x<0||x>=w_)continue;const p=y*w_+x;if(Zb[p]>zz)continue;const m=(c-1)>>3;let l=(c-1)&7;if(!EMI[m]){l+=q;l=l<0?0:l>7?7:l;O[p]=LU[m<<6|TN<<3|l]}else O[p]=LU[m<<6|l];Zb[p]=zz}}};
// massa ombreggiata; la grana scorre sulla superficie
const ball=(x,y,z,r,m,b=0,sq=1,tx=1)=>{pj(x,y,z);const R=max(.7,r*PP),Ry=R*sq;if(SX<-R||SY<-R||SX>w_+R||SY>h_+R)return;const e=EMI[m];for(let j=max(0,ceil(SY-Ry));j<=min(h_-1,SY+Ry);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(SY-j)/Ry,d=u*u+v*v;if(d>1)continue;const q=sqrt(1-d),zz=z+(v*CT+q*ST)*r,p=j*w_+i;if(zz<=Zb[p])continue;Zb[p]=zz;let l=2.5-u*1.4+v*1.5+q*1.1+b;if(tx)l+=WL[((j*3+TK)&255)<<8|(i*3-(TK>>1)&255)]*.6*tx;l+=BAYER[(j&3)<<2|i&3]*.6;O[p]=col(m,l)}};
const tube=(x0,y0,z0,x1,y1,z1,x2,y2,z2,r0,r1,m,b=0)=>{const n=max(3,min(60,ceil((hypot(x1-x0,y1-y0,z1-z0)+hypot(x2-x1,y2-y1,z2-z1))*PP/max(1,(r0+r1)*.45*PP))));for(let k=0;k<=n;k++){const t=k/n,u=1-t,a=u*u,c=2*u*t,d=t*t;ball(a*x0+c*x1+d*x2,a*y0+c*y1+d*y2,a*z0+c*z1+d*z2,r0+(r1-r0)*t,m,b)}};
const lineZ=(x0,y0,z0,x1,y1,z1,c,add)=>{pj(x0,y0,z0);const a=SX,b=SY;pj(x1,y1,z1);const n=min(400,ceil(max(abs(SX-a),abs(SY-b)))+1);for(let k=0;k<=n;k++){const t=k/n,x=a+(SX-a)*t|0,y=b+(SY-b)*t|0;if(x<0||y<0||x>=w_||y>=h_)continue;const p=y*w_+x;if(Zb[p]>z0+(z1-z0)*t+1)continue;if(add)mix2(p,c);else O[p]=c}};
const voxd=(M_,x,y,z,ang,grow=1,sc=1)=>{pj(x,y,z);const vs=M_.vs*sc,R=M_.r*sc+vs,H=M_.h*vs*grow,rx=R*PP+1,ry=R*PP*ST+1,hp=H*PC_;if(SX<-rx||SX>w_+rx||SY<-ry||SY-hp>h_+ry)return;const{l,w,h,a}=M_,cs=cos(ang),sn=sin(ang),q=round(LO),kz=vs*grow,n=max(1,ceil(hp));for(let j=max(0,floor(SY-ry-hp));j<=min(h_-1,SY+ry);j++)for(let i=max(0,ceil(SX-rx));i<=min(w_-1,SX+rx);i++){const p=j*w_+i,dx=(i+.5-SX)/PP;for(let k=n-1;k>=0;k--){const hz=(k+.5)/PC_,s=(SY-j-.5-k-.5)/(PP*ST),X=dx*RX_+s*FX_,Y=dx*RY_+s*FY_,u=(X*cs+Y*sn)/vs+l/2,v=(-X*sn+Y*cs)/vs+w/2;if(u<0||v<0||u>=l||v>=w)continue;const f=hz/kz|0;if(f>=h)continue;const c=a[(f*w+(v|0))*l+(u|0)];if(!c)continue;const zz=z+hz+.6;if(Zb[p]>zz)break;Zb[p]=zz;const m=(c-1)>>3;let L=(c-1)&7;if(EMI[m])O[p]=LU[m<<6|(L<4?5:L)];else{L+=q;O[p]=LU[m<<6|TN<<3|(L<0?0:L>7?7:L)]}break}}};
const MATK={civ:0,inf:3,sol:5};
Object.assign(CityView.prototype,{
 after(t,dt){this.jobs=[];CV=this;O=this.O;Zb=this.Zb;Zb.set(this.Gz);w_=this.w;h_=this.h;LU=this.lut;const V=this.V,e=this.e,F=e.F,n=this.night,B0=this.B0;PP=V.ppu;CX_=V.cx;CY_=V.cy;RX_=V.rx;RY_=V.ry;FX_=V.fx;FY_=V.fy;PC_=PP*CT;TK=t*9|0;
  this.lo0=B0.amb*.5-n*.75+.35;this.nk0=.3+n*.6;this.sun0=1-n;const own=e.own,plan=this.race.plan||'bipede',hp=round(clamp(4.9+(PP-1)*2.9,5,18)*(plan==='mole'&&PP>1.4?1.2:plan==='insettoide'||plan==='strisciante'?.95:1)),vis=(m)=>SX>-m&&SY>-m&&SX<w_+m&&SY<h_+m;
  // caduti
  for(const d of this.dead)if(d.on){const z=this.zAt(d.x,d.y);pj(d.x,d.y,z);if(!vis(8))continue;light(d.x,d.y);blit(sprite(plan,9,0,max(5,hp-1)),SX,SY,z,d.f<0)}
  this.marks(t);if(this.nw)this.ground(t);
  // organi della carne
  if(F>-.1){const dead=e.rasa>.4;for(const o of this.org){const g=ease(clamp((F-o.ar-.03)/.13));if(g<=0||dead)continue;const z=this.zAt(o.x,o.y);pj(o.x,o.y,z);if(!vis(14*PP))continue;light(o.x,o.y);LO+=.3;this.organ(o,g,t,z,PP)}}
  if(own>.02&&e.rasa<.5)this.nest(t,own);
  for(const q of this.tent)if(q.g>.02){const z=this.zAt(q.x,q.y);pj(q.x,q.y,z);if(!vis(24*PP))continue;light(q.x,q.y);LO=min(LO,.35);const L=ease(q.g)*(11+q.h*7),a=t*(.7+q.h*.4)+q.ph;let tx=q.x+cos(a)*L*.55,ty=q.y+sin(a*1.3)*L*.55,tz=z+L*(.75+.2*sin(a*1.7));if(q.T){const T=q.T,Tz=this.zAt(T.x,T.y)+2;const k=q.tt<.4?ease(q.tt/.4):1;if(q.tt<.4){tx=lerp(tx,T.x,k);ty=lerp(ty,T.y,k);tz=lerp(tz,Tz,k)}else{const u=(q.tt-.4)/1.6,ar=sin(u*PI);tx=lerp(T.x,q.x,ease(u));ty=lerp(T.y,q.y,ease(u));tz=lerp(Tz,z,u)+ar*13;T.hx=tx;T.hy=ty;T.hz=tz}}
    const mx=q.x+sin(a*2)*2.5,my=q.y+cos(a*2)*2.5,mz=z+L*1.1,N_=max(14,min(64,L*PP*1.5|0)),r0=1.35*q.g+.25;for(let k=0;k<5;k++){const c=k*1.26+q.ph;tube(q.x+cos(c)*r0*2.6,q.y+sin(c)*r0*2.6,z-.4,q.x+cos(c)*r0*1.5,q.y+sin(c)*r0*1.5,z+.6,q.x,q.y,z+r0*2,r0*.5,r0*.7,K.FLESH,-.5)}
    // corpo a segmenti: anelli, solco scuro, ventose e uncini lungo la curva
    for(let k=0;k<=N_;k++){const u=k/N_,v=1-u,A=v*v,B=2*u*v,D=u*u,w=sin(u*7-t*3.4+q.ph)*u*1.1,X=A*q.x+B*mx+D*tx+w,Y=A*q.y+B*my+D*ty+w*.6,Z=A*z+B*mz+D*tz,r=(r0*(1-u*.82)+.12)*(1+.13*sin(u*46-t*6));ball(X,Y,Z,r,k%5===0?K.GUM:k%5===2?K.MEMB:K.FLESH,k%5===0?-.4:-.15,1,.8);if(PP>1.5&&k>N_*.25&&k%4===1){const o=r*.95;ball(X-FX_*o*.5+RX_*o*.7*(k&2?1:-1)*.5,Y-FY_*o*.5+RY_*o*.7*(k&2?1:-1)*.5,Z+o*.35,.13+r*.24,k%3?K.EGG:K.BONE,-.4,1,0)}}
    for(const s of[-1,0,1])tube(tx,ty,tz,tx+RX_*s*.8,ty+RY_*s*.8,tz+.4,tx+RX_*s*1.1-FX_*.8,ty+RY_*s*1.1-FY_*.8,tz-1.2,.24,.08,K.BONE,.3)}
  // mezzi
  for(const a of this.cars)if(a.on){const z=this.zAt(a.x,a.y);pj(a.x,a.y,z);if(!vis(10*PP))continue;light(a.x,a.y);const M_=a.mil?(a.i%3===0?VX.ambu:VX.truck):VX.car[a.i&3];let d=atan2(a.uy,a.ux);a.ba=a.ba==null?d:a.ba+atan2(sin(d-a.ba),cos(d-a.ba))*min(1,dt*7);shadow(SX+PP*.6,SY+.5,M_.r*PP*.95,M_.r*PP*.55,z);voxd(M_,a.x,a.y,z+.4,a.ba,1,(a.mil?1.05:.86)*a.grow+.01);if(n>.3&&PP<9){const q=a.x+cos(a.ba)*6,r=a.y+sin(a.ba)*6;this.spot(q,r,z,2.6)}}
  for(const a of this.tanks)if(a.on){const z=this.zAt(a.x,a.y);pj(a.x,a.y,z);if(!vis(14*PP))continue;a.sx=SX;a.sy=SY;a.vz=1;light(a.x,a.y);shadow(SX+PP,SY+.5,5.4*PP,3.4*PP,z);const s=.98*a.grow+.01;if(a.st===5)LO-=2.6;if(a.stg>t)LO+=.8;voxd(VX.tank,a.x,a.y,z+.2,a.ba||0,1,s);if(a.st===5){voxd(VX.turret,a.x+cos(a.ta+1)*4,a.y+sin(a.ta+1)*4,z+.4,a.ta+1.3,1,s*.9);continue}voxd(VX.turret,a.x+cos(a.ta)*1.6,a.y+sin(a.ta)*1.6,z+2.2,a.ta,1,s);if(a.fire>t)this.flash(a.x+cos(a.ta)*8,a.y+sin(a.ta)*8,z+3,3.2)}
  for(const g of this.G.guns)if(g.on){const z=this.zAt(g.x,g.y);pj(g.x,g.y,z);if(!vis(12*PP))continue;light(g.x,g.y);shadow(SX,SY,4*PP,2.6*PP,z);voxd(VX.gun,g.x,g.y,z,g.a,1,1.1);if(g.fire>t)this.flash(g.x+cos(g.a)*6,g.y+sin(g.a)*6,z+7,4.4)}
  for(const p of this.pads)if(p.show){pj(p.x,p.y,p.z+p.h);light(p.x,p.y);if(vis(16*PP)){const a=p.ph*2+1;pj(p.x,p.y,p.z);shadow(SX+p.h*.4*PP,SY+p.h*.12*PP,7*PP,4.6*PP,p.z);voxd(VX.shuttle,p.x,p.y,p.z+p.h,a,1,1);if(p.h>.1)for(const s of[-1,1]){this.flash(p.x-cos(a)*8-sin(a)*s*2,p.y-sin(a)*8+cos(a)*s*2,p.z+p.h+1,1.6,K.COLD)}}}
  // folla
  const few=PP<1.25,fr=(a,sp)=>floor(t*sp+a.ph)&3,big=hp>7;const fig=(a,role,f,hp_=hp)=>{const held=a.st===4&&a.hz!=null,z=held?a.hz-2:this.zAt(a.x,a.y),x=held?a.hx:a.x,y=held?a.hy:a.y;pj(x,y,z);if(a.stg>t)SX+=sin(t*46+a.ph*7)*1.3;a.sx=SX;a.sy=SY;a.vz=0;if(!vis(12))return 0;light(x,y);LO=min(.75,LO-.12);const fl=a.ux*RX_+a.uy*RY_<0;a.f=fl?-1:1;const s=sprite(plan,role,f,hp_);if(!held){shadow(SX+.6,SY,max(1.6,hp_*.3),max(.8,hp_*.13),z);blit(s,SX,SY,z,fl,min(1,a.grow)*(a.st===3?max(.25,a.tt):1),1.1)}else blit(s,SX,SY+2,z,fl,1,2);a.vz=1;return 1};
  for(const a of this.civ)if(a.on&&(!few||a.i%5<3)){const i=a.inf>=1;const wr_=e.flesh>.015||e.mil>1.6,ri=e.coex<.5&&(this.nw&&this.st.people&&own<.5?e.mil>1.4&&e.flesh>.015&&a.run||a.hit>t:wr_||a.hit>t||a.h3<.2+e.inf*1.4)?3+(a.i&1):10+a.i%3;let r=own>.5&&i?8:i?ri:a.inf>0?((t*9+a.ph*3|0)&1?ri:a.i%3):e.cure>1.5&&a.h3<.13*e.cure?13+a.i%3:a.i%3,f=i?(hash(floor(t*(a.run?9:5)+a.ph*7),a.i,1)<.35?floor(hash(floor(t*11),a.i,2)*4):fr(a,a.run?9:4)):a.mv===0?0:fr(a,a.run?11:5.5);fig(a,r,f);if(i&&PP>1.4&&a.hit>t&&((t*12|0)&1))ball(a.x,a.y,this.zAt(a.x,a.y)+3,.7,K.FLESH,1)}
  for(const a of this.sol)if(a.on){if(!fig(a,a.role,a.mv?fr(a,7):0))continue;if(a.fire>t&&a.st!==4){const z=this.zAt(a.x,a.y)+3.4;this.flash(a.x+a.ux*3,a.y+a.uy*3,z,a.role===6?1.1:.95)}}
  if(e.cure>.4)this.queues(t,fig);if(this.nw)this.people(t,dt,fig,hp,vis);
  // larve
  for(const a of this.larv)if(a.on){const z=this.zAt(a.x,a.y);pj(a.x,a.y,z);if(!vis(8))continue;light(a.x,a.y);LO+=.9;const q=(.55+a.h2*.35)*a.grow;for(let k=0;k<4;k++){const s=sin(t*9+a.ph*5-k*1.2);ball(a.x-a.ux*k*q*1.3-a.uy*s*.35,a.y-a.uy*k*q*1.3+a.ux*s*.35,z+.3+max(0,s)*.4,q*(k===0?1.05:1-k*.17),k&1?K.FLESH:K.MEMB,1.1,1,.4)}if(PP>1.7)ball(a.x+a.ux*q,a.y+a.uy*q,z+.5,.3,K.CHIT,0,1,0)}
  this.beasts(t,dt,own);
  // gunship: prima le ombre, poi i mezzi
  for(const s of this.ships)if(s.g>0){const z=this.zAt(s.x,s.y);pj(s.x+s.z*.42,s.y+s.z*.15,z);if(vis(12*PP)){const q=SX,r=SY;shadow(q,r,7*PP,3*PP,z);shadow(q,r,3.4*PP,5*PP,z)}pj(s.x,s.y,s.z);if(!vis(16*PP))continue;TN=0;LO=this.lo0+.5;voxd(VX.gunship,s.x,s.y,s.z,s.ang,1,1);for(const k of[-1,1])this.flash(s.x-sin(s.ang)*k*5.4,s.y+cos(s.ang)*k*5.4,s.z-1,1.3,K.COLD);if((t*3+s.i*1.3)%2<.25)this.flash(s.x-cos(s.ang)*7,s.y-sin(s.ang)*7,s.z+2,1.4,K.REDL);if(s.fire>t)this.flash(s.x+cos(s.ang)*8,s.y+sin(s.ang)*8,s.z-1,2)}
  // colpi
  for(const s of this.shots){const k=s.t/s.L,k0=max(0,k-(s.k?.12:.35));if(s.k>2)this.drawShot(s,k,k0,t);else if(s.k===2){const H=u=>lerp(s.z,s.tz,u)+sin(u*PI)*42;lineZ(lerp(s.x,s.tx,k0),lerp(s.y,s.ty,k0),H(k0),lerp(s.x,s.tx,k),lerp(s.y,s.ty,k),H(k),LU[K.FIRE<<6|5]);this.flash(lerp(s.x,s.tx,k),lerp(s.y,s.ty,k),H(k),.9)}else lineZ(lerp(s.x,s.tx,k0),lerp(s.y,s.ty,k0),lerp(s.z,s.tz,k0),lerp(s.x,s.tx,k),lerp(s.y,s.ty,k),lerp(s.z,s.tz,k),LU[(s.k?K.FIRE:K.VISOR)<<6|6])}
  if(this.nw)this.sky(t,dt);this.particles(t);
  for(const b of this.boom){const k=b.t/.55;if(k<.3)this.flash(b.x,b.y,b.z+2,8*b.s*(1-k*2));else this.ring(b.x,b.y,b.z+1,10*b.s*k+2,.7,150*(1-k),110*(1-k),50*(1-k))}
  this.domes(t);this.cones(t);this.fxs(t);this.weather(t)},
 spot(x,y,z,r){pj(x,y,z);const R=r*PP,Q=R*ST;for(let j=max(0,ceil(SY-Q));j<=min(h_-1,SY+Q);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(j-SY)/Q,d=1-u*u-v*v,p=j*w_+i;if(d>0&&abs(Zb[p]-z)<3&&d>BAYER[(j&3)<<2|i&3]*.7+.3)add3(p,34,30,18)}},
 flash(x,y,z,r,m=K.FIRE){pj(x,y,z);const R=max(1,r*PP);for(let j=max(0,ceil(SY-R));j<=min(h_-1,SY+R);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(j-SY)/R,a=atan2(v,u),d=sqrt(u*u+v*v)*(r>4?1.05+(NT[((a*20|0)+TK*7&255)<<8|(TK*3&255)]-.5)*1.1:1.1-.35*cos(a*5+x+TK)),p=j*w_+i;if(d>1||Zb[p]>z+3+r)continue;if(d<.62)O[p]=LU[m<<6|(d<.3?7:d<.45?6:5)];else if(((i+j)&1)===0)mix2(p,LU[m<<6|4])}},
 ring(x,y,z,r,wd,R,G,B){pj(x,y,z);const q=r*PP,Q=q*ST,k=max(1.2,wd*PP)/q;for(let j=max(0,ceil(SY-Q));j<=min(h_-1,SY+Q);j++)for(let i=max(0,ceil(SX-q));i<=min(w_-1,SX+q);i++){const u=(i-SX)/q,v=(j-SY)/Q,d=sqrt(u*u+v*v);if(d<=1&&d>1-k*(1+BAYER[(j&3)<<2|i&3]))add3(j*w_+i,R|0,G|0,B|0)}},
 // ---- organi ----
 organ(o,g,t,z,PP){const s=o.s*g,{x,y,ph}=o;switch(o.k){
  case'occhio':{const r=1.5*s,bl=(t*.23+ph)%1>.95?.15:1,a=t*.3+ph+sin(t*.7+ph)*1.4;for(let k=0;k<5;k++){const q=k*1.26+ph;ball(x+cos(q)*r*.95,y+sin(q)*r*.95,z+.1*r,r*.62,k&1?K.GUM:K.FLESH,-.1,.8)}if(bl<1){ball(x,y,z+r*.35,r,K.FLESH,.5,.8);break}ball(x,y,z+r*.5,r,K.EYE,-.5,1,.15);const u=r*.62,lx=cos(a)*r*.36,ly=sin(a)*r*.26,X=x-FX_*CT*u+RX_*lx+FX_*ly*ST,Y=y-FY_*CT*u+RY_*lx+FY_*ly*ST,Z=z+r*.5+ST*u+ly*CT;ball(X,Y,Z,r*.52,K.EMBER,.9,1,0);ball(X-FX_*CT*r*.3,Y-FY_*CT*r*.3,Z+ST*r*.3,r*.3,K.DARK,-4,1.5,0);break}
  case'bocca':{const r=(2.5+.5*sin(t*1.6+ph))*s,op=.62+.3*sin(t*1.6+ph);for(let k=0;k<13;k++){const q=k/13*TAU+.2,w=1+.14*sin(k*2.7+ph);ball(x+cos(q)*r*w,y+sin(q)*r*w*.8,z+.5+.3*sin(k*5),r*.34,k%4===1?K.MEMB:K.FLESH,.25,.9)}pj(x,y,z+.5);{const R=r*PP*.82,Q=R*ST*.8;for(let j=max(0,ceil(SY-Q));j<=min(h_-1,SY+Q);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(j-SY)/Q,d=u*u+v*v,p=j*w_+i;if(d<1&&Zb[p]<z+1.6+r*.2){O[p]=col(d<.45*op?K.GUM:K.FLESH,d<.45*op?1.2:1.4+v*.8);Zb[p]=z+.2}}}for(let k=0;k<7;k++){const q=k/7*TAU+ph,c=cos(q),n=sin(q)*.8,i=.62-.18*op;tube(x+c*r*.88,y+n*r*.88,z+.9,x+c*r*.75,y+n*r*.75,z+1.1,x+c*r*i,y+n*r*i,z+.6,.26*s,.1,K.BONE,.2)}break}
  case'baccello':{const u=1+.09*sin(t*2.2+ph),r=1.45*s*u;ball(x,y,z+r*.7,r,K.MEMB,.3,1.25);ball(x-r*.35,y+r*.2,z+r*1.15,r*.45,K.EGG,.9,1.1,.3);ball(x+r*.3*sin(t*1.7+ph),y,z+r*1.05,r*.34,K.GUM,.8);for(let k=0;k<4;k++){const q=k*1.57+ph;tube(x+cos(q)*r*1.25,y+sin(q)*r*1.25,z,x+cos(q)*r*1.1,y+sin(q)*r*1.1,z+r,x+cos(q)*r*.4,y+sin(q)*r*.4,z+r*1.75,.42*s,.2,K.FLESH,.4)}break}
  case'costole':{const n=5,a=ph,c=cos(a),d=sin(a);for(let k=0;k<n;k++){const q=(k-2)*2.3*s,L=(8.5-abs(k-2)*1.5)*s*(1+.03*sin(t*1.4+k));for(const i of[-1,1])tube(x+c*q-d*i*L*.55,y+d*q+c*i*L*.55,z,x+c*q-d*i*L*.85,y+d*q+c*i*L*.85,z+L*.9,x+c*q-d*i*L*.08,y+d*q+c*i*L*.08,z+L,.55*s,.16,K.BONE,-.1)}break}
  case'guglia':{const L=o.h*.5*g;for(let k=0;k<4;k++){const q=k*1.6+ph,a=q+sin(t*.8+k+ph)*.5,b=L*(.45+.2*(k&1));tube(x,y,z-1.2,x+cos(a)*b*.5,y+sin(a)*b*.5,z+b*.9,x+cos(a+.6*sin(t*1.1+k))*b*1.25,y+sin(a+.6*sin(t*1.1+k))*b*1.25,z+b*(.7+.3*sin(t+k)),.8*g,.22,K.FLESH,.3)}ball(x,y,z,1.3*g,K.MEMB,1);break}
  default:{const c=o.b?3:5;for(let k=0;k<c;k++){const q=k*1.26+ph,L=(2.6+((k*37+ph*10|0)%5)*.7)*s,w=sin(t*2.1+k*1.7+ph)*1.3;tube(x+cos(q)*s,y+sin(q)*s,z,x+cos(q)*s*1.6,y+sin(q)*s*1.6,z+L*.7,x+cos(q)*s*2+w,y+sin(q)*s*2+w*.6,z+L,.48*s,.18,k%3?K.FLESH:K.MEMB,.5)}}}},
 // ---- il nido al centro della città presa ----
 nest(t,g0){const g=ease(g0),x=HW,y=HW,R=this.cap?25:20,z=this.zAt(x,y),bt=pow(.5+.5*sin(t*2.7),3);pj(x,y,z);if(SX<-60*PP||SX>w_+60*PP||SY<-60*PP||SY>h_+70*PP)return;const r=rng(this.seed+9);light(x+R,y+R);TN=0;const lo=LO+.35;
  // corna d'osso che si chiudono sull'apertura
  for(let k=0;k<9;k++){const a=k/9*TAU+.2,q=R*.62,s=sin(t*.9+k*1.9)*.14+((k*37%10)/10-.45)*.7,X=x+cos(a)*q,Y=y+sin(a)*q,Z=this.zAt(X,Y)-2,h=R*(.5+(k*7%5)*.17)*g;LO=lo;tube(X,Y,Z,x+cos(a-s*.6)*q*(1.45+(k*3%4)*.16),y+sin(a-s*.6)*q*(1.45+(k*3%4)*.16),Z+h*.8,x+cos(a+s)*q*.72,y+sin(a+s)*q*.72,Z+h*1.45,R*.052*g,R*.01,K.BONE,.1);for(let c=0;c<4;c++)ball(X-FX_*R*.05+cos(c*1.57)*R*.05,Y-FY_*R*.05+sin(c*1.57)*R*.05,Z+R*.07,R*.085*g,c&1?K.MEMB:K.FLESH,-.3)}
  // tentacoli alti
  for(let k=0;k<7;k++){const a=k/7*TAU+.55,q=R*1.05,X=x+cos(a)*q,Y=y+sin(a)*q,Z=this.zAt(X,Y)-1,L=R*(1+.35*(k&1))*g,w=t*.7+k*2;tube(X,Y,Z,X+cos(a)*L*.4+sin(w)*3,Y+sin(a)*L*.4,Z+L*1.1,X+cos(a+sin(w)*.7)*L*.75,Y+sin(a+sin(w)*.7)*L*.75,Z+L*(.75+.35*sin(w*1.3)),R*.085*g,.4,K.FLESH,.3)}
  // la gola che pulsa
  this.nl=bt;const zt=z+1,Q0=R*.27;pj(x,y,zt);{const Q=Q0*PP;for(let j=max(0,ceil(SY-Q*ST));j<=min(h_-1,SY+Q*ST);j++)for(let i=max(0,ceil(SX-Q));i<=min(w_-1,SX+Q);i++){const u=(i-SX)/Q,v=(j-SY)/(Q*ST),d=u*u+v*v,p=j*w_+i;if(d<1&&Zb[p]<zt+2){const nz=WL[((j*2-TK)&255)<<8|(i*2+TK&255)];O[p]=LU[K.EMBER<<6|clamp(1.6+(1-d)*2.6+bt*2+nz*.7+BAYER[(j&3)<<2|i&3],0,7)|0]}}}
  for(let k=0;k<14;k++){const a=k/14*TAU+sin(t*.5)*.1,q=Q0*(1.02-.16*bt);LO=lo+bt*.6;const X=x+cos(a)*q,Y=y+sin(a)*q,Z=z+R*.26;tube(X,Y,Z,x+cos(a)*q*.75,y+sin(a)*q*.75,Z+1.5,x+cos(a)*q*.45,y+sin(a)*q*.45,Z-2,.8*g,.2,K.BONE,1.2)}
  for(let k=0;k<11;k++){const a=k*2.4+.7,d=R*(.5+.075*k),X=x+cos(a)*d,Y=y+sin(a)*d;LO=lo;this.organ({x:X,y:Y,k:k%3===1?'baccello':'occhio',s:R*(.075-.002*k),ph:k*1.7},g,t,this.zAt(X,Y),PP)}},
 // ---- fumo, fuoco, sangue: retinati ----
 particles(t){const n=this.night;for(const p of this.pt){if(p.l<=0)continue;pj(p.x,p.y,p.z);if(SX<-20||SY<-20||SX>w_+20||SY>h_+20)continue;const u=1-p.l/p.L,k=p.k;if(k==='pezzo'||k==='croce'||k==='cura'||k==='acido'){this.bit(p,u);continue}if(k==='sangue'||k==='scintilla'||k==='brace'||k==='spora'){const x=SX|0,y=SY|0;if(x<0||y<0||x>=w_||y>=h_)continue;const q=y*w_+x;if(Zb[q]>p.z+1.5)continue;const m=k==='sangue'?K.FLESH:k==='spora'?K.MEMB:K.EMBER,c=k==='spora'?col(m,5):LU[m<<6|(k==='sangue'?4:6-u*2.6|0)];if(k!=='brace'||((t*9+p.x*7)&3)!==0){O[q]=c;if((PP>1.7||k==='sangue')&&x+1<w_)O[q+1]=c;if(PP>3&&y+1<h_){O[q+w_]=c}}continue}
   let R,m,l,a;if(k==='fuoco'||k==='fiamma'){R=(k==='fiamma'?.6+u*2.6:1.5*(1-u*.5))*p.s;m=K.FIRE;l=6.8-u*5.4;a=1-u*u}else{R=(k==='nero'?1.5+u*4.6:k==='fumo'?.9+u*2.9:k==='vapore'?1.6+u*4.4:1.2+u*3)*p.s;m=k==='nero'?K.SMOKE:k==='polvere'?K.RUB:K.SMOKE;l=(k==='nero'?1.2:k==='fumo'?3.6:k==='vapore'?6:3.4)+u*1.3-n*1.4;a=(k==='nero'?.8:k==='vapore'?.5:.55)*(1-u)*(k==='polvere'?1.1:1)}
   const q=max(1,R*PP),em=EMI[m],lx=SX>>2,ly=SY>>2;let tn=0;if(!em&&lx>=0&&ly>=0&&lx<this.dw&&ly<this.dh&&this.DF[ly*this.dw+lx]>.3){tn=3;l+=1.2}const s=p.x*13|0;for(let j=max(0,ceil(SY-q));j<=min(h_-1,SY+q);j++)for(let i=max(0,ceil(SX-q));i<=min(w_-1,SX+q);i++){const x=(i-SX)/q,y=(j-SY)/q,d=x*x+y*y;if(d>1)continue;const nz=NT[((j*4+s+TK)&255)<<8|((i*4-s)&255)];if((1-d)*a*(.5+nz)*1.25<BAYER[(j&3)<<2|i&3]+.5)continue;const o=j*w_+i;if(Zb[o]>p.z+R)continue;const L=l+(nz-.5)*2.4-(x+y)*.8*(em?0:1);O[o]=LU[m<<6|tn<<3|(L<0?0:L>7?7:L|0)]}}},
 // ---- scudi di quarantena ----
 domes(t){const e=this.e;for(const s of this.G.shields){const g=clamp((e.mil-s.thr)/.35)*clamp((s.ar-e.F+.03)/.05)*(1-e.own)*(1-e.rasa);s.g=g;if(g<=.01)continue;pj(s.x,s.y,s.z);const R=s.r*PP;if(SX<-R||SY<-R||SX>w_+R||SY>h_+R*2)continue;const hx=max(2.6,R/6.5);for(let j=max(0,ceil(SY-R));j<=min(h_-1,SY+R);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(SY-j)/R,d=u*u+v*v;if(d>1)continue;const q=sqrt(1-d),z=(v*CT+q*ST),gy=v*ST-q*CT;if(z<0){continue}const p=j*w_+i;if(Zb[p]>s.z+z*s.r+.5)continue;const a=atan2(gy,u)*4.2,b=z*5.2,rw=floor(b),fa=a*1.6+(rw&1)*.5,fx=abs(fa-floor(fa)-.5),fy=b-rw,edge=q<.2||z<.05,hex_=fx>.42||fy<.13,sw=abs(((z*1.0-t*.22)%1+1)%1-.5)<.04,k=(edge?1:hex_?.5:sw?.5:.12)*g;if(k>BAYER[(j&3)<<2|i&3]*.5+.25){add3(p,edge?70:24,edge?150:66,edge?160:78)}else if(((i+j)&1)&&k>.05)add3(p,4,16,20)}}},
 cones(t){const b=this.beams,k=.35+this.night*.65;for(let c=0;c<b.length;c+=7){pj(b[c],b[c+1],b[c+2]);const x0=SX,y0=SY,z0=b[c+2];pj(b[c+3],b[c+4],b[c+5]);const x1=SX,y1=SY,q=b[c+6]*PP,n=ceil(hypot(x1-x0,y1-y0));if(n>w_*2||(x0<-40&&x1<-40)||(x0>w_+40&&x1>w_+40))continue;const nx=-(y1-y0)/n,ny=(x1-x0)/n,seen=x0>-9&&y0>-9;for(let i=0;i<=n;i++){const u=i/n,W=.7+q*u*.9,cx=lerp(x0,x1,u),cy=lerp(y0,y1,u),z=lerp(z0,b[c+5],u),A=(1-u*.72)*k;for(let v=-W;v<=W;v+=1){const x=cx+nx*v|0,y=cy+ny*v|0;if(x<0||y<0||x>=w_||y>=h_)continue;const p=y*w_+x;if(Zb[p]>z+2)continue;if(A*(1-abs(v)/(W+.5))>BAYER[(y&3)<<2|x&3]*.8+.42)add3(p,20,30,32)}}if(seen)this.flash(b[c],b[c+1],b[c+2],.9,K.COLD)}},
 // ---- eventi singoli richiesti dall'interfaccia: tutto è funzione di u ----
 fxs(t){const L=[...(this.st.fx||[])];if(this.orb)L.push({type:'orbita',u:this.orb.u,_p:[this.orb.x,this.orb.y]});for(const f of L){if(!f||f.u==null)continue;const[x,y]=this.fxAt(f),z=this.zAt(x,y),u=clamp(f.u),out=1-u;switch(f.type){
  case'orbita':{if(u<.42){const k=u/.42;this.ring(x,y,z+.5,22*(1.15-k*.75),.6,190*k,40*k,30*k);this.ring(x,y,z+.5,8,.5,200*((t*8&1)),30,20);const q=((t*10)&1);if(q)lineZ(x,y,z,x,y,190,LU[K.REDL<<6|4],1)}else{const k=(u-.42)/.58,A=k<.62?1:1-(k-.62)/.38,W=(2.6+sin(t*40)*.4)*A*PP;pj(x,y,z);const X=SX,Y=SY;for(let j=0;j<=min(h_-1,Y);j++)for(let i=max(0,ceil(X-W*2.4));i<=min(w_-1,X+W*2.4);i++){const d=abs(i-X)/W,p=j*w_+i;if(Zb[p]>z+(Y-j)/PC_+2)continue;if(d<.55)O[p]=0xffffffff;else if(d<1)O[p]=LU[K.FIRE<<6|6];else if((2.4-d)/1.4>BAYER[(j&3)<<2|i&3]+.55)add3(p,150*A|0,90*A|0,50*A|0)}this.flash(x,y,z+1,11*A+3);this.ring(x,y,z+1,14+k*62,1.6,230*(1-k),130*(1-k),60*(1-k));this.lt(x,y,z,60,1.6*A)}break}
  case'spore':case'spora':{const n=170;for(let k=0;k<n;k++){const h=hash(k,3,1),a=hash(k,3,2)*TAU,q=sqrt(hash(k,3,3))*44,v=clamp(u*1.7-h*.7);if(v<=0||v>=1&&h<.5)continue;const px=x+cos(a+v)*q,py=y+sin(a+v)*q,pz=z+(1-v)*(1-v)*120+1,c=col(k%5?K.MEMB:K.EGG,5.5);pj(px,py,pz);const X=SX|0,Y=SY|0;if(X<0||Y<0||X>=w_-1||Y>=h_-1)continue;const p=Y*w_+X;if(Zb[p]>pz+3)continue;O[p]=c;if(k%3===0||PP>2){O[p+1]=c;O[p+w_]=col(K.FLESH,3)}if(v<1&&Y>1)mix2(p-w_,c)}if(u>.45)this.ring(x,y,z+1,(u-.45)*70,1.2,90*out,30*out,40*out);break}
  case'epidemia':{for(let k=0;k<3;k++){const v=u*1.25-k*.13;if(v>0&&v<1)this.ring(x,y,z+1,8+v*120,2.2,46*(1-v)+14,96*(1-v),26*(1-v))}for(const a of this.civ)if(a.on&&a.vz&&abs(hypot(a.x-x,a.y-y)-(8+u*150))<8)this.flash(a.x,a.y,this.zAt(a.x,a.y)+5,1.3,K.ACID);break}
  case'frenesia':{const b=.5+.5*sin(t*16);for(let k=0;k<2;k++){const v=(u*2+k*.5)%1;this.ring(x,y,z+1,6+v*95,2.4,190*(1-v)*out,20,34*(1-v))}const p0=(out*70*b)|0;if(p0>3){const G=this.GK;for(let p=0;p<G.length;p++)if(FLE[G[p]&63]&&(p&1))add3(p,p0,p0>>3,p0>>3)}break}
  case'esplosione':case'bomba':this.ring(x,y,z+1,6+u*48,1.6,220*out,130*out,50*out);break;
  default:{const h=hash(String(f.type||'').length*31+(String(f.type||' ').charCodeAt(0)||1),7,7),c=hue2(h*360,.7,.5);for(let k=0;k<2;k++){const v=u-k*.16;if(v>0)this.ring(x,y,z+1,5+v*80,1.8,c[0]*out,c[1]*out,c[2]*out)}}}}},
 weather(t){const B=this.B0,A=w_*h_/62500,D=(n,vx,vy,fn)=>{for(let k=0;k<n*A;k++){const a=hash(k,1,11),b=hash(k,2,11),s=.6+.8*hash(k,3,11),x=(((a*w_+t*vx*s+sin(t*.8+k)*4-(this.V.cx*RX_+this.V.cy*RY_)*PP*.0)%w_)+w_)%w_|0,y=(((b*h_+t*vy*s)%h_)+h_)%h_|0;fn(x,y,y*w_+x,k,s)}};
  if(B.rain)D(70,-26,150,(x,y,p)=>{for(let q=0;q<4;q++){const i=p-q*w_+(q>>1);if(i>=0)add3(i,16,26,28)}});
  if(B.snow)D(90,12,20,(x,y,p,k)=>{add3(p,120,130,140);if(k%4===0&&x+1<w_)add3(p+1,70,80,90)});
  if(B.ash)D(46,9,11,(x,y,p,k)=>add3(p,46,36,52));if(B.dust)D(40,46,5,(x,y,p,k)=>{add3(p,40,28,12);if(x+1<w_)add3(p+1,24,16,6)});
  if(B.ember)D(26,10,-22,(x,y,p,k)=>{if((t*7+k&7)!==0)O[p]=LU[K.EMBER<<6|5]});if(B.spore)D(44,6,-7,(x,y,p,k)=>add3(p,70,66,30));if(B.deep)D(50,4,-5,(x,y,p,k)=>add3(p,k%5?10:20,k%5?34:90,k%5?44:100))},
});
// ---------- camera e tocco ----------
const DESC={casa:'Case piene. Dormono, mangiano, si toccano.',torre:'Troppi piani, poche uscite.',capanno:'Attrezzi e scorte. Nessuno di guardia.',landmark:'Il centro del potere. Quando cadrà lo vedranno tutti.',tempio:'Ci vengono a centinaia, spalla contro spalla.',lab:'Qui studiano ciò che non capiscono. Presto studieranno te.',caserma:'Le armi della città escono da qui.',porto:'L’unica via di fuga dal pianeta.',serra:'Umidità costante, luce, cibo. Un buon grembo.',raffineria:'Combustibile per i lanciafiamme.',ospedale:'I primi malati arrivano sempre qui.',reattore:'Dà luce alla città. Senza, resta il buio.',mercato:'Corpi vicini, aria ferma.'};
Object.assign(CityView.prototype,{
 pan(cam,dx,dy){const p=this.base()*clamp(cam.zoom||1,1,4),c=cos(cam.yaw||0),s=sin(cam.yaw||0),a=-dx/p,b=dy/(p*ST);cam.x=(cam.x||0)+a*c+b*s;cam.y=(cam.y||0)+a*s-b*c;return this.clampCam(cam)},
 // il punto sotto le dita resta fermo
 zoomAt(cam,f,px,py){const z0=clamp(cam.zoom||1,1,4),z1=clamp(z0*f,1,4),k=this.base(),dx=(px??this.w/2)-this.w/2,dy=(py??this.h/2)-this.h/2,q=1/(k*z0)-1/(k*z1),c=cos(cam.yaw||0),s=sin(cam.yaw||0),a=dx*q,b=-dy*q/ST;cam.zoom=z1;cam.x=(cam.x||0)+a*c+b*s;cam.y=(cam.y||0)+a*s-b*c;return this.clampCam(cam)},
 // inquadratura iniziale: verso il fronte se c'è carne, altrimenti il cuore della città. Senza stato, si corregge al primo disegno
 home(st){const c={x:0,y:0,zoom:this.hz(),yaw:.6};st=st||(this.now?this.st:null);if(st){this.frame(c,st)}else this._home={c,k:JSON.stringify(c)};return this.clampCam(c)},
 hz(){return clamp((min(this.w,this.h)<300?2.35:2.25)/this.base(),1,4)},
 frame(c,st){this.origin(st);const G=this.G,o=st.order,cx=!!st.coex,f=cx?0:clamp(st.flesh||0);this.act_=(st.sw||0)>.3&&!!o&&!cx&&f<.86;c.yaw=atan2(HW-G.ox,-(HW-G.oy))+.35;if(st.state==='rasa'||cx)return c;if(f>=.86||st.state==='presa'){c.zoom=this.hz()*.92;return c}
  if(f<.012&&!this.act_&&(st.nests||[]).length){const q=this.nestAt(st.nests[0].i??0);if(q){c.x=q.x-HW;c.y=q.y-HW;return c}}
  const p=this.spot(f,st.inf||0);if(st.sw>0&&st.sw<1.6)c.zoom=min(4,this.hz()*1.35);if(p[0]===HW&&p[1]===HW)return c;const F=max(-.12+f*1.12,.02),k=f<.012&&!this.act_?0:7,g=this.grad(p[0],p[1],9);c.x=p[0]-g[0]*k-HW;c.y=p[1]-g[1]*k-HW;return c},
 focus(cam,kind,i){const q_=kind==='nido'&&i!=null?this.nestAt(i):null,b=q_?q_:kind==='fronte'||!kind?null:this.B.find(b=>b&&b.kind===kind)||(kind==='nido'||kind==='centro'?this.G.land:null);if(b){cam.x=b.x-HW;cam.y=b.y-HW;cam.zoom=max(cam.zoom||1,2.2)}else this.frame(cam,this.st||{});return this.clampCam(cam)},
 pick(px,py,cam){if(!this.V)return null;px|=0;py|=0;if(px<0||py<0||px>=this.w||py>=this.h)return null;const e=this.e,race=this.race.name||'ospite',R=5+this.V.ppu*1.5;let b=null,bd=R*R;const tr=(l,k,up)=>{for(const a of l||[])if(a.on&&a.vz){const dx=a.sx-px,dy=a.sy-up-py,d=(dx*dx+dy*dy)*(k==='c'?.25:1);if(d<bd){bd=d;b=a}}};tr(this.civ,'p',3);tr(this.sol,'p',3);tr(this.crea,'c',8);const N_=this.pick2(px,py,tr,b=>0,bd);if(N_&&(N_.top||!b||N_.d<bd))return N_.r;
  const r=(kind,name,text)=>({kind,name,text}),g=this.big;
  if(g&&g.g>.3&&abs(px-g.sx)<g.iw*.32&&py<g.sy+4&&py>g.sy-g.ih*.8)return g.m?r('alieno','Madre','La Madre. Dove passa, la città si apre.'):{...r('bestia',g.b.name||'Bestia',(g.b.name||'La bestia')+(g.b.state==='selvaggio'?': non appartiene a nessuno. Per ora.':': adesso è parte di te.')),beast:g.b};
  if(!b)for(const s of this.sites.values())if(s.on&&s.vz&&abs(px-s.sx)<s.r*this.V.ppu*.95&&py<s.sy+s.r*this.V.ppu*.6&&py>s.sy-24*this.V.ppu)return{...r('luogo',s.p.n||'Luogo',(s.p.n||'Luogo')+'. '+(s.p.state==='distrutto'?'Ne resta il cratere.':s.p.d||'')),place:s.p};
  for(const m of this.med)if(m.g>.5&&!b){const V=this.V,dx=m.x-V.cx,dy=m.y-V.cy,X=this.w/2+V.ppu*(dx*V.rx+dy*V.ry),Y=this.h/2-V.ppu*((dx*V.fx+dy*V.fy)*ST+4*CT);if(hypot(X-px,Y-py)<7*V.ppu)return r('militare','Presidio medico',e.cure>2.5?'Presidio medico: chi entra infetto ne esce guarito.':'Presidio medico: provano la cura su chi è in fila.')}
  if(b){if(b.k==='crea'&&this.nw&&this.nw.u)return this.sayUnit(b);if(b.k==='sol'&&this.nw&&this.nw.f){const q=this.sayFoe(b);if(q)return q}if(b.k==='crea'){const n=(typeof CASTES!=='undefined'&&CASTES[b.caste]?.n)||{assalto:'Assalto',corazza:'Corazza',infiltra:'Infiltrante',supporto:'Supporto',colosso:'Colosso'}[b.caste]||b.caste;return r('alieno',n,n+'. Parte di te. '+(e.own>.5?'Pattuglia ciò che è già tuo.':'Spinge il fronte in avanti.'))}
   if(b.k==='sol'){const n=b.role===6?'Lanciafiamme':b.role===7?'Medico militare':'Fante';return r('militare',n,n+(b.role===6?': brucia la carne prima che metta radici.':b.role===7?': separa i sani dagli altri. Sbaglia spesso.':e.mil<1.5?': di ronda. Non sa ancora cosa cerca.':': tiene la linea, per ora.'))}
   if(b.inf>=1)return e.own>.5?r('infetto','Marionetta','Marionetta: un tempo '+race+'. Ora porta biomassa al nido.'):r('infetto','Infetto',e.mil<1?'Infetto. Cammina con gli altri e nessuno lo guarda.':'Infetto: cerca il contatto.');
   if(b.inf>0)return r('infetto','Contagiato','Contagiato da poco: la carne sta cambiando.');return r('cittadino','Cittadino',b.st===2?'In coda al posto di blocco: aspetta un controllo che non troverà nulla.':b.run?'Fugge. Non sa ancora dove.':e.coex>.5?'Cittadino '+race+'. Divide la strada con te e abbassa gli occhi.':e.cure>1.5&&b.h3<.13*e.cure?'Guarito. Porta la benda e ti riconosce.':'Cittadino '+race+'. Sano.')}
  const i=this.Gi[py*this.w+px],L=this.LL;if(i<0||!L)return r('terreno','Orizzonte','Oltre la città il terreno si perde nella foschia.');const x=(i%L.N)/L.S,y=(i/L.N|0)/L.S,id=this.G.sB[L.SID[i]],m=L.M[i];
  if(e.own>.4&&hypot(x-HW,y-HW)<20)return r('nido','Nido','Nido centrale: la città respira da qui.');
  for(const s of this.G.shields)if(s.g>.5&&hypot(s.x-x,s.y-y)<s.r)return r('militare','Cupola di quarantena','Cupola di quarantena: chi è dentro non uscirà.');
  if(FLE[m]&&this.G.AR[i]>e.F)return id?r('edificio',this.B[id].name,this.B[id].name+'. Quartiere malato: finestre buie, qualcosa cresce sui muri.'):r('terreno','Macchie','Macchie scure tra le pietre: il quartiere è malato.');
  if(FLE[m]||m===K.BONE||m===K.ACID)return r('terreno',m===K.ACID?'Pozza digestiva':'Carne',m===K.ACID?'Pozza digestiva: scioglie ciò che ci cade dentro.':id?('Sotto la carne c’è ancora qualcosa: '+this.B[id].name+'.'):'Carne viva. Avanza da sola.');
  const ms=L.ES&&L.ES[i]!==L.SID[i];if(ms)return r('militare',m===K.MED||m===K.COLD?'Ospedale da campo':'Fortificazione',m===K.MED||m===K.COLD?'Ospedale da campo: tende piene di gente che non guarirà.':m===K.SAND||m===K.DARK?'Trincea: scavata in fretta, contro qualcosa che passa sotto.':m===K.HAZ?'Posto di blocco.':'Muro di quarantena.');
  if(id&&this.sik[id]>.4)return r('edificio',this.B[id].name,this.B[id].name+'. Dentro sono quasi tutti tuoi.');
  if(id){const B=this.B[id],d=this.dmg[id];return r('edificio',B.name,B.name+'. '+(d>.5?(this.burn[id]>.5?'Restano muri anneriti e cenere calda.':'Restano solo i muri.'):this.powr[id]<.25&&e.mil>.5?'Senza luce, porte sbarrate.':DESC[B.kind]||''))}
  const t={[K.WATER]:['Acqua','Acqua: porta lontano tutto ciò che ci metti.'],[K.LAVA]:['Lava','Lava: nemmeno la carne la attraversa volentieri.'],[K.ROAD]:['Strada',e.mil>2.9?'Strada: coprifuoco.':'Strada.'],[K.CHAR]:['Terra bruciata','Terra bruciata: qui hanno già provato a fermarti.'],[K.ASH]:['Cenere','Cenere.'],[K.VEG]:['Vegetazione','Flora locale.'],[K.VEG2]:['Vegetazione','Flora locale.']}[m]||['Terreno','Terreno '+({umido:'umido',desertico:'arido',glaciale:'ghiacciato',morente:'contaminato',vulcanico:'vulcanico',fungino:'coperto di micelio',oceanico:'salmastro',abissale:'senza luce'}[this.biome])+'.'];return r('terreno',t[0],t[1])}
});
// ---------- lo sciame agli ordini, quartieri malati, cure, luoghi, presenze gigantesche ----------
const ENEMY=['arca','cannone','fabbrica','cupola','torre','argine','santuario','cantiere'],SWST=['fossa','guglia','nervo_s','digestore','ossario','serra','vene','cripta','specchio_s','alveare_s','pozzo','coro_s','occhio_s','placenta'];
const hs_=s=>{let h=7;for(const c of String(s))h=Math.imul(h,31)+c.charCodeAt(0)|0;return h};
const RIMC=[222,196,168],INK=0xff09040a;
// contorno d'inchiostro e filo di luce: la bestia si stacca anche dalla carne
const finish=(b,im,n)=>{const w=b.w,h=b.h,s=new Uint32Array(b.img.data.buffer),k0=1-n*.3;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const c=s[i];if(!(c>>>24)){im[i]=(x+1<w&&s[i+1]>>>24)||(x&&s[i-1]>>>24)||(y+1<h&&s[i+w]>>>24)||(y&&s[i-w]>>>24)?INK:0;continue}
  let r=c&255,g=c>>8&255,l=c>>16&255;r=r*1.14+5;g=g*1.12+5;l=l*1.12+7;const up=!y||!(s[i-w]>>>24),rt=x+1>=w||!(s[i+1]>>>24);if(up||rt){const q=up?.5:.26;r+=(RIMC[0]*k0-r)*q;g+=(RIMC[1]*k0-g)*q;l+=(RIMC[2]*k0-l)*q}im[i]=0xff000000|(l>255?255:l)<<16|(g>255?255:g)<<8|(r>255?255:r)}};
// la carne attorno a chi la calpesta si fa più scura
const halo=(sx,sy,rx,ry,z)=>{for(let y=max(0,ceil(sy-ry));y<=min(h_-1,sy+ry);y++)for(let x=max(0,ceil(sx-rx));x<=min(w_-1,sx+rx);x++){const u=(x-sx)/rx,v=(y-sy)/ry,d=u*u+v*v,p=y*w_+x;if(d>1||Zb[p]>z+9||Zb[p]<z-9)continue;if(d<.42||1-d>BAYER[(y&3)<<2|x&3]*.6+.42)dark(p)}};
// stacco per lo sciame: un secondo giro d'ombra fuori dal contorno e una velatura chiara dentro. Il valore 1 vuol dire «scurisci ciò che c'è»
const part=(im,w,h)=>{const E=[];for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const c=im[i];if(!c){if(x+1<w&&im[i+1]===INK||x&&im[i-1]===INK||y+1<h&&im[i+w]===INK||y&&im[i-w]===INK)E.push(i)}else if(c!==INK&&y<h*.62){const k=.17*(1-y/h/.62)+.05,r=c&255,g=c>>8&255,b=c>>16&255;im[i]=0xff000000|(b+(190-b)*k|0)<<16|(g+(205-g)*k|0)<<8|(r+(235-r)*k|0)}}for(const i of E)im[i]=1};
Object.assign(CityView.prototype,{
 // ---- tutto ciò che dipende dal punto d'ingresso della carne ----
 link(){const G=this.G,r=rng(this.seed*57+91),g=96;for(const n of G.nodes)n.chk=null;
  const c=[];for(let y=20;y<172;y++)for(let x=20;x<172;x++)if(hypot(x-96,y-96)<CR/2+2)c.push(y*HW+x);c.sort((a,b)=>G.ar[a]-G.ar[b]);this.cells=Int32Array.from(c);
  // rango di contagio: quartieri interi, in ordine; la quota malata della città è esattamente st.inf
  const v=new Float32Array(g*g).fill(9),q=[];for(let y=0;y<g;y++)for(let x=0;x<g;x++){const X=x*4+2,Y=y*4+2;if(hypot(X-HW,Y-HW)>CR+10)continue;const i=y*g+x;v[i]=nb(X*1.05+this.seed%97*3,Y*1.05+11)+.34*G.arAt(X,Y);q.push(i)}q.sort((a,b)=>v[a]-v[b]);this.sk=new Float32Array(g*g).fill(3);q.forEach((i,k)=>this.sk[i]=k/q.length);
  this.skc=[HW+(q[0]%g*4-HW)*.7,HW+((q[0]/g|0)*4-HW)*.7];for(const n of G.nodes)n.sk=this.skAt(n.x,n.y);for(const b of this.B)if(b)b.sk=clamp(this.skAt(b.x,b.y)+(b.h1-.5)*.08,.004,.97);
  this.chk=G.check.filter(c=>c.n).map(c=>({...c,q:[],t:0}));for(const c of this.chk)c.n.chk=c;if(this.civ)for(const a of this.civ)if(a.st===2){a.st=0;a.q=0}
  this.org=[];const occ=[];for(let t=0;t<5000&&this.org.length<230;t++){const a=r()*TAU,R=sqrt(r())*(CR+26),x=HW+cos(a)*R,y=HW+sin(a)*R;if(occ.some(q=>abs(q[0]-x)+abs(q[1]-y)<8))continue;occ.push([x,y]);const u=r(),on=G.oc[(y|0)*W+(x|0)];this.org.push({x,y,ar:G.arAt(x,y),k:u<.2?'occhio':u<.36?'bocca':u<.58?'baccello':u<.645?'costole':'ciglia',s:.75+r()*r()*1.1,ph:r()*9,b:on===1})}
  for(const s of G.spires)this.org.push({...s,k:'guglia',ph:r()*9});
  this.tent=Array.from({length:16},(_,i)=>({i,x:0,y:0,ph:r()*9,on:0,g:0,T:null,tt:0,h:r()}));
  // auto abbandonate di traverso
  const big=G.edges.filter(e=>e.l>9&&!e.a.exit&&!e.b.exit&&hypot(e.a.x-HW,e.a.y-HW)<CR);this.wreck=[];for(let k=0;k<44&&big.length;k++){const e=big[floor(r()*big.length)],u=.15+r()*.7,x=lerp(e.a.x,e.b.x,u)+(r()-.5)*e.w,y=lerp(e.a.y,e.b.y,u)+(r()-.5)*e.w;this.wreck.push({x,y,a:atan2(e.b.y-e.a.y,e.b.x-e.a.x)+(r()-.5)*2,sk:min(.96,this.skAt(x,y)+.03),ar:G.arAt(x,y),m:k&3,i:k})}
  // presidi medici: agli incroci, con la fila lungo la strada
  this.med=[];for(const n of [...G.nodes].filter(n=>n.e.length>2&&!n.exit&&hypot(n.x-HW,n.y-HW)<CR-14).sort((a,b)=>hash(a.i,5,this.seed)-hash(b.i,5,this.seed))){if(this.med.length>9)break;if(this.med.some(m=>hypot(m.x-n.x,m.y-n.y)<34))continue;const e=n.e.slice().sort((a,b)=>b.w*9+b.l-a.w*9-a.l)[0],o=e.a===n?e.b:e.a,a=atan2(o.y-n.y,o.x-n.x);this.med.push({x:n.x+cos(a)*3,y:n.y+sin(a)*3,a,ar:n.ar,g:0,i:this.med.length,l:min(e.l-2,15)})}
  this.vents=[];this.spn=[];this.spk='';this.ap=null},
 skAt(x,y){return this.sk[clamp(y/4|0,0,95)*96+clamp(x/4|0,0,95)]},
 // lato d'ingresso dalle coordinate della regione
 origin(st){const o=st&&st.origin;if(!o||st.lat==null||this.o.oa!=null&&this.oset==null)return;const dx=atan2(sin(o.lon-st.lon),cos(o.lon-st.lon))*cos(st.lat),dy=-(o.lat-st.lat);if(hypot(dx,dy)<.012)return;const a=atan2(dy,dx);if(this.oset!=null&&(abs(atan2(sin(a-this.oset),cos(a-this.oset)))<.12||this.e.flesh>.01))return;this.oset=a;if(abs(atan2(sin(a-this.G.oa),cos(a-this.G.oa)))<.12)return;this.G.reorigin(a);this.link();this.jump=1;if(!this.now)this.fresh=1},
 open(x,y){const q=this.G.oc[clamp(y|0,0,W-1)*W+clamp(x|0,0,W-1)];return q===0||q===2},
 // punto dell'azione: dove il fronte guarda la città
 spot(f,si){const own=f>.86,c=this.cells,ar=this.G.ar;if(own||this.e.coex>.5)return[HW,HW];if(f<.012&&!this.act_&&si>.02)return this.skc;const F=max(-.12+f*1.12,.02);let x=0,y=0,n=0;const L=[];for(let k=0;k<c.length;k+=3){const v=ar[c[k]]-F;if(v>-.045&&v<.05){const X=(c[k]%HW)*2,Y=(c[k]/HW|0)*2;x+=X;y+=Y;n++;if(v>-.01&&v<.03)L.push(X,Y)}}if(!n)return[HW,HW];x=lerp(x/n,HW,.12);y=lerp(y/n,HW,.12);let b=[x,y],bd=1e9;for(let k=0;k<L.length;k+=2){const d=hypot(L[k]-x,L[k+1]-y)+(this.open(L[k],L[k+1])?0:9);if(d<bd){bd=d;b=[L[k],L[k+1]]}}return b},
 // bersaglio per una creatura: suolo libero, in vista, lontano dalle altre
 goal(a,lo,hi,rad,wall){const R=Math.random,P=this.ap,V=this.V;let b=null,bs=1e9;for(let k=0;k<26;k++){const an=R()*TAU,q=sqrt(R())*rad,x=P[0]+cos(an)*q,y=P[1]+sin(an)*q;if(!this.open(x,y))continue;const c=this.arAt(x,y);let s=(c<lo?lo-c:c>hi?c-hi:0)*160+R()*6;for(const o of this.crea)if(o!==a&&o.on&&o.T){const d=hypot(o.T[0]-x,o.T[1]-y);if(d<17)s+=(17-d)*1.7}
   const g_=this.big;if(g_&&g_.g>.2){const d=hypot(g_.x-x,g_.y-y);if(d<24)s+=(24-d)*1.8}
   if(wall&&![[3,0],[-3,0],[0,3],[0,-3]].some(d=>this.G.oc[clamp(y+d[1]|0,0,W-1)*W+clamp(x+d[0]|0,0,W-1)]===1))s+=12;
   if(V&&this.Gz){const dx=x-V.cx,dy=y-V.cy,X=this.w/2+V.ppu*(dx*V.rx+dy*V.ry)|0,Y=this.h/2-V.ppu*((dx*V.fx+dy*V.fy)*ST+(this.zAt(x,y)+5)*CT)|0;if(X>=0&&Y>=0&&X<this.w&&Y<this.h){if(this.Gz[Y*this.w+X]>this.zAt(x,y)+9)s+=22}else s+=7}
   if(s<bs){bs=s;b=[x,y]}}return b||[P[0],P[1]]},
 count(st,e,own){const sw=st.sw;if(e.rasa>.4)return 0;if(e.coex>.5)return 8;if(sw==null)return own?13:e.flesh>.015?round(clamp((e.flesh-.02)*1.3,0,.7)*14)+1:0;if(st.order==='dormi')return 0;let n=sw<.12?0:sw<1.6?1:min(14,round(1.2+sqrt(sw)*1.5+4*sw/(sw+(st.garrison||0)+.01)));if(own)n=max(n,10);return st.order==='infiltra'?min(n,8):n},
 swarm(t,dt,war,own){const e=this.e,F=e.F,F0=max(F,.02),st=this.st,R=Math.random,o=own||e.coex>.5?'':st.order||'',gar=e.mil>.2;
  if(!this.sw1)this.ap=null;if(!this.ap||(this.apt-=dt)<0){this.apt=.8;const q=this.spot(e.flesh,e.si);this.apT=q;if(!this.ap||hypot(this.ap[0]-q[0],this.ap[1]-q[1])>70)this.ap=[...q]}for(const k of[0,1])this.ap[k]+=(this.apT[k]-this.ap[k])*min(1,dt*.5);
  const P=this.ap,G0=this.grad(P[0],P[1],9),n=this.count(st,e,own),cl=st.castes,first=!this.sw1;this.sw1=1;
  const T=a=>{switch(o){case'assalta':return this.goal(a,F0+.004,F0+.075,40);case'assedia':{const an=a.i/max(1,n)*TAU+t*.05+R()*.2;let b=null;const cx=P[0]-G0[0]*19,cy=P[1]-G0[1]*19;for(let q=30;q<44;q+=2){const x=cx+cos(an)*q,y=cy+sin(an)*q;if(this.open(x,y)){b=[x,y];break}}return b||this.goal(a,F0-.03,F0+.06,42)}case'infiltra':return this.goal(a,-1,2,42,1);case'caccia':{const g=this.big;if(!g)return this.goal(a,F0-.03,F0+.05,40);const an=a.i/max(1,n)*TAU+R()*.5,q=25+R()*8;return[g.x+cos(an)*q,g.y+sin(an)*q]}case'divora':return this.goal(a,F0-.05,F0+.03,34);case'fortifica':return this.goal(a,F0-.075,F0-.01,40);case'semina':return this.goal(a,F0-.08,F0,32);default:return own?this.goal(a,-1,2,62):e.coex>.5?this.goal(a,-1,2,52):this.goal(a,F0-.05,F0+.02,42)}};
  const sp={assalta:11,assedia:5,infiltra:7.5,divora:5}[o]||(own?3.4:e.coex>.5?2.4:4.2);
  if(this.nw&&this.nw.u)this.troop(t,dt,{T,sp,o,own,war,G0,F0,first,P});else for(const a of this.crea){const want=a.i<n&&a.i<14;if(!a.on){if(want&&(first||a.grow===1||R()<dt*1.6)){a.on=1;a.T=T(a);const q=first||a.grow===1?a.T:[a.T[0]+G0[0]*12,a.T[1]+G0[1]*12];if(!first&&a.grow!==1)a.grow=0;a.x=q[0];a.y=q[1];a.cz=this.zAt(a.x,a.y);a.tt=R()*2;a.hold=1;a.hit=0;a.ux=-G0[0];a.uy=-G0[1];a.im=null;a.sink=0;for(let k=0;k<3;k++)this.puff(a.x,a.y,1,'polvere',(R()-.5)*6,(R()-.5)*6,2)}else a.grow=0;continue}
   const c=o==='infiltra'?'infiltra':cl&&cl.length&&(typeof CASTES==='undefined'||CASTES[cl[a.i%cl.length]])?cl[a.i%cl.length]:a.caste0;if(c!==a.caste){a.caste=c;a.im=null}
   if(!want||a.sink){a.grow-=dt*1.4;if(a.grow<=0){a.grow=0;if(!want){a.on=0;continue}a.sink=0;const q=T(a);a.T=q;a.x=q[0];a.y=q[1];a.cz=this.zAt(a.x,a.y);a.tt=1+R()*2;a.hold=1}}else a.grow=min(1,a.grow+dt*1.2);
   a.cz+=(this.zAt(a.x,a.y)-a.cz)*min(1,dt*7);const dx=a.T[0]-a.x,dy=a.T[1]-a.y,d=hypot(dx,dy);
   if(a.hold){a.tt-=dt;const att=o==='assalta'||o==='caccia'||o==='divora'||o==='assedia'&&a.i%3===0&&gar||!o&&war&&!own&&e.coex<.5;a.hit=att?1:0;if(o==='caccia'&&this.big){const g=this.big,q=hypot(g.x-a.x,g.y-a.y)||1;a.ux=(g.x-a.x)/q;a.uy=(g.y-a.y)/q}else if(o&&!own){const g=this.grad(a.x,a.y,6);a.ux=-g[0];a.uy=-g[1]}
    if(att&&R()<dt*2.6){const s=this.near(o==='divora'?this.civ:this.sol,a.x,a.y,14,50)||this.near(this.civ,a.x,a.y,9,24);if(s){s.st=3;s.tt=.35;for(let k=0;k<4;k++)this.puff(s.x,s.y,this.zAt(s.x,s.y)+3,'sangue',(R()-.5)*12,(R()-.5)*12,8)}}
    if(o==='divora'){if(R()<dt*7)this.puff(a.x+a.ux*5+(R()-.5)*3,a.y+a.uy*5+(R()-.5)*3,a.cz+2.5,'sangue',(R()-.5)*9,(R()-.5)*9,6);if(R()<dt*.5)this.corpse({x:a.x+a.ux*6+(R()-.5)*4,y:a.y+a.uy*6+(R()-.5)*4,f:1})}
    else if(o==='assalta'&&R()<dt*3)this.puff(a.x+a.ux*6,a.y+a.uy*6,a.cz+3,R()<.5?'scintilla':'sangue',(R()-.5)*12,(R()-.5)*12,7);
    if(a.tt<=0){if(o==='infiltra'&&R()<.5){a.sink=1;a.tt=9;for(let k=0;k<2;k++)this.puff(a.x,a.y,a.cz,'polvere')}else{a.T=T(a);a.hold=0}}}
   else if(d<1.2){a.hold=1;a.tt={assalta:1.2+R()*1.6,assedia:5+R()*4,infiltra:.8+R()*1.5,divora:5+R()*5,fortifica:7+R()*6,caccia:2+R()*2}[o]||2.5+R()*4}
   else{const v=min(d,sp*(.8+a.h*.5)*dt)/d;a.x+=dx*v;a.y+=dy*v;a.ux=dx/d;a.uy=dy/d;a.hit=0;a.wk=(a.wk||a.h*6)+d*v*.5}
   if(!own&&R()<dt*2){const s=this.near(this.civ,a.x,a.y,16,30);if(s){if(e.coex>.5){if(!s.wait)s.wait=1.5}else if(o!=='infiltra')s.scare=t+4}}}
  // ordini che cambiano il suolo
  const gd=(L,on)=>{for(const p of L)p.g=clamp(p.g+(on?dt*.7:-dt*.9))};const key=o+(e.F*60|0)+'|'+(P[0]/14|0)+'|'+(P[1]/14|0);
  const wantV=(o==='dormi'&&(st.sw||0)>.1||e.coex>.5)&&!own&&e.rasa<.3,wantS=o==='fortifica'&&e.rasa<.3,wantP=o==='semina'&&e.rasa<.3;
  if(wantV&&!this.vents.length)for(let k=0;k<11;k++){const q=this.goal(null,F0-.06,F0+.03,42);if(!this.vents.some(v=>hypot(v.x-q[0],v.y-q[1])<8))this.vents.push({x:q[0],y:q[1],g:0,ph:R()*9,s:.8+R()*.5})}gd(this.vents,wantV);if(!wantV&&this.vents.every(v=>v.g<=0))this.vents=[];
  if(wantS&&this.spk!==key){this.spk=key;const c=this.cells,ar=this.G.ar,L=[];for(let k=0;k<c.length&&L.length<34;k++){const i=c[(k*37)%c.length];if(abs(ar[i]-F0-.004)>.012)continue;const x=(i%HW)*2,y=(i/HW|0)*2;if(hypot(x-P[0],y-P[1])>54||L.some(s=>hypot(s.x-x,s.y-y)<5))continue;const g=this.grad(x,y,6),old=this.spn.find(s=>hypot(s.x-x,s.y-y)<4);L.push(old||{x,y,g:0,ux:-g[0],uy:-g[1],ph:R()*9,s:.8+R()*.6})}this.spn=L}gd(this.spn,wantS);
  this.pods??=Array.from({length:5},(_,i)=>({i,x:0,y:0,g:0,u:i/5}));if(wantP&&this.pods[0].g<=0)for(const p of this.pods){const q=this.goal(null,F0-.07,F0+.01,30);p.x=q[0];p.y=q[1]}gd(this.pods,wantP);for(const p of this.pods)if(p.g>0){p.u+=dt*.11;if(p.u>1)p.u=0;if(p.u>.72&&R()<dt*20){const k=(p.u-.72)/.28;this.puff(p.x,p.y,k*k*130+3,R()<.6?'spora':'vapore',(R()-.5)*5,(R()-.5)*5,-4,.6)}}
  this.giant(t,dt,own);for(const m of this.med){const k=[0,2,5,8,10][clamp(e.cure+.5|0,0,4)];m.g=clamp(m.g+((e.cure>.4&&m.i<k&&m.ar>F+.05&&e.rasa<.2&&!own)?dt*.8:-dt));if(m.g>.1)this.lt(m.x,m.y,1,13,.5*m.g,1)}},
 // ---- la Madre, o una bestia: passa e la città si apre ----
 giant(t,dt,own){const st=this.st,R=Math.random,K1=st.mother?'madre':st.beast&&st.beast.state!=='morto'?'b'+st.beast.kind:'';let g=this.big;if(K1&&(!g||g.k!==K1)){const P=this.ap,G0=this.grad(P[0],P[1],9);g=this.big={k:K1,x:P[0]+G0[0]*8,y:P[1]+G0[1]*8,g:this.sw2===K1?1:0,T:null,ux:-G0[0],uy:-G0[1],wk:0,tt:0,z:0};g.z=this.zAt(g.x,g.y);if(!this.now2)g.g=1}this.now2=1;if(!g)return;if(K1){if(st.mother)g.m=typeof st.mother==='object'?st.mother:{level:st.motherLevel||1,p:1,awake:true};else g.b=st.beast}g.g=clamp(g.g+(K1?dt*.5:-dt*.6));if(g.g<=0&&!K1){this.big=null;return}
  if(!g.T||(g.tt-=dt)<0){const a=R()*TAU,q=5+R()*15;g.T=[clamp(this.ap[0]+cos(a)*q,40,W-40),clamp(this.ap[1]+sin(a)*q,40,W-40)];g.tt=9+R()*6}
  const dx=g.T[0]-g.x,dy=g.T[1]-g.y,d=hypot(dx,dy);g.hold=d<2;if(!g.hold){const v=min(d,(g.m?3.6:4.4)*dt)/d;g.x+=dx*v;g.y+=dy*v;g.ux=dx/d;g.uy=dy/d;g.wk+=d*v*.35}let z=1e9;for(const q of[0,1.6,3.1,4.7])z=min(z,this.zAt(g.x+cos(q)*4,g.y+sin(q)*4));g.z+=(z-g.z)*min(1,dt*3);
  const calm=g.b&&g.b.state==='selvaggio'&&!st.fight;if((g.ct=(g.ct||0)-dt)<0){g.ct=.35;const r=g.m?17:11;for(const b of this.B)if(b&&!b.crush&&b!==this.G.land&&!b.site&&hypot(b.x-g.x,b.y-g.y)<r+min(b.a,b.b)*.6&&!calm){b.crush=1;this.blast(b.x,b.y,.7);for(let k=0;k<8;k++)this.puff(b.x+(R()-.5)*b.a*2,b.y+(R()-.5)*b.b*2,b.z0+3+R()*6,'polvere',(R()-.5)*12,(R()-.5)*12,5,1.6)}
   for(const L of[this.civ,this.sol])for(let k=0;k<4;k++){const s=this.near(L,g.x,g.y,r+16,60);if(s&&!calm){if(hypot(s.x-g.x,s.y-g.y)<r&&this.nw&&s.k==='sol')this.hurt(s,.55);else if(hypot(s.x-g.x,s.y-g.y)<r){s.st=3;s.tt=.3;this.puff(s.x,s.y,3,'sangue',0,0,7)}else s.scare=t+5}}}
  if(!g.hold&&R()<dt*9)this.puff(g.x+(R()-.5)*14,g.y+(R()-.5)*14,g.z+1,'polvere',(R()-.5)*8,(R()-.5)*8,2,1.3)},
 bounds(f,...a){let b=null;try{b=f(...a)}catch(e){}if(!b)return null;if(Array.isArray(b))return b.length>3?{x0:b[0],y0:b[1],x1:b[2],y1:b[3]}:{x0:-b[0]/2,y0:-b[1],x1:b[0]/2,y1:6};if(b.x0!=null)return b;if(b.minX!=null)return{x0:b.minX,y0:b.minY,x1:b.maxX,y1:b.maxY};if(b.w)return{x0:b.x??-b.w/2,y0:b.y??-b.h,x1:(b.x??-b.w/2)+b.w,y1:(b.y??-b.h)+b.h};return null},
 // disegna con una Penna in una tela a parte; la tela resta finché il turno successivo non la rinnova
 sheet(o,B0,hpx,every,t,fn){const s=max(.1,round(hpx/(B0.y1-B0.y0)*40)/40),m=3,w=ceil((B0.x1-B0.x0)*s)+m*2,h=ceil((B0.y1-B0.y0)*s)+m*2,k=w+'x'+h;o.ax=-B0.x0*s+m;o.ay=-B0.y0*s+m;if(o.im&&o.ik===k&&t-o.imt<every||o.im&&o.ik===k&&this.heavy>0)return o.full;const M_=this.bufs||(this.bufs=new Map());let b=M_.get(k);if(!b){if(M_.size>5)M_.delete(M_.keys().next().value);b=new Buf(w,h);M_.set(k,b)}this.heavy=(this.heavy||0)+1;b.clear();fn(new Pen(b,o.ax,o.ay,s,1,0),s);b.shade([92,150,150],this.night*.5);if(!o.im||o.ik!==k)o.im=new Uint32Array(w*h);finish(b,o.im,this.night);if(o.sep)part(o.im,w,h);if(o.wild){const im=o.im;for(let i=0;i<im.length;i++){const c=im[i];if(c&&c!==INK){const r=c&255,g=c>>8&255,l=c>>16&255;im[i]=0xff000000|(l*.5+r*.42|0)<<16|(r*.6+g*.4|0)<<8|(l*.45+g*.5|0)}}}o.ik=k;o.iw=w;o.ih=h;o.imt=t;let c=0;for(let i=3;i<o.im.length&&c<9;i+=5)if(o.im[i])c++;return o.full=c>8?1:0},
 stamp(o,sx,sy,z,fl,grow,tol,cut=0,dim=0,hot=0){const{im,iw:w,ih:h}=o,x0=round(sx)-round(fl?w-o.ax:o.ax),y0=round(sy)-round(o.ay),gy=h*(1-grow)|0;for(let j=0;j<h-gy;j++){const y=y0+j+gy;if(y<0||y>=h_)continue;const zz=z+max(0,sy-y)/PC_+tol;for(let i=0;i<w;i++){const c=im[j*w+(fl?w-1-i:i)];if(!c)continue;const x=x0+i;if(x<0||x>=w_)continue;const p=y*w_+x;if(Zb[p]>zz)continue;if(c===1){const v=O[p];O[p]=0xff000000|((v>>>2)&0x3f3f3f)+((v>>>3)&0x1f1f1f);continue}if(cut>.2||dim||hot){let q=c;if(cut>.2&&c!==INK){const n=hash((fl?w-1-i:i)>>2,(j+gy)>>2,7);if(n<(cut-.2)*.16)continue;if(n<cut*.42)q=((i+j)&1)?0xff1c0a3c:0xff2c1670}if(dim)q=0xff000000|((q>>>1)&0x7f7f7f)+((q>>>3)&0x1f1f1f);if(hot&&q!==INK)q=0xff000000|((q>>>1)&0x7f7f7f)+0x40506a;O[p]=q}else O[p]=c;Zb[p]=zz-tol}}},
 beasts(t,dt,own){this.heavy=0;if(this.nw&&this.nw.u){this.troopDraw(t,own);if(!this.big)return}if(typeof Buf==='undefined'||typeof Pen==='undefined')return;const e=this.e,dc=typeof drawCreature==='function',vis=[],hp=clamp((this.crea.reduce((n,a)=>n+a.on,0)>8?12.4:14)*PP,22,120),BB={x0:-80,y0:-112,x1:92,y1:8};this.ci=(this.ci||0)+1;
  if(dc&&!(this.nw&&this.nw.u))for(const a of this.crea){if(!a.on||a.grow<=0)continue;pj(a.x,a.y,a.cz);a.sx=SX;a.sy=SY;a.vz=0;if(SX<-50*PP||SX>w_+50*PP||SY<-9||SY>h_+50*PP)continue;a.vz=1;vis.push(a)}
  const small=this.mov||this.slow,lim=small?0:1;let left=0;for(let k=0;k<vis.length;k++){const a=vis[(this.ci+k)%vis.length],q=a.caste==='infiltra'?1.5:a.caste==='colosso'||a.caste==='leviatano'?1.95:a.caste==='spora'?(vis.length<3?3.1:2.2):1.7;if(a.im&&t-a.imt<.1||left>lim)continue;left++;this.heavy=0;try{this.sheet(a,BB,hp*q,0,t,(P,s)=>drawCreature(P,a.caste,this.builds[a.caste]||{},t+a.ph*3,{walk:a.hold?undefined:a.wk,look:sin(t*.6+a.ph),hit:a.hit?1:0,lod:s<.46?2:s<.7?1:0,stage:this.st.stage}))}catch(er){if(!this.warned){this.warned=1;console.warn('città: creatura non disegnabile',er.message)}a.im=null;a.on=0}}this.heavy=left;
  const inf_=this.st.order==='infiltra'&&!own;
  for(const a of vis){if(!a.im)continue;const v=a.ux*RX_+a.uy*RY_,fl=v<-.05?1:v>.05?0:a.fl||0;a.fl=fl;const r=hp*.5*a.grow,on=e.F>this.arAt(a.x,a.y);if(vis.length===1&&!own){const u=(t*.45)%1;this.ring(a.x,a.y,a.cz+.5,5+u*7,.5,130*(1-u),46*(1-u),40*(1-u))}if(on)halo(a.sx,a.sy-r*.35,r*1.5,r*.95,a.cz);shadow(a.sx+r*.12,a.sy-1,r*1.15,r*.4,a.cz);this.stamp(a,a.sx,a.sy,a.cz,fl,a.grow,5);if(inf_&&a.grow<.9)this.ring(a.x,a.y,a.cz+.4,3.4,.5,70,16,20)}
  const g=this.big;if(!g||g.g<=0)return;pj(g.x,g.y,g.z);const sx=SX,sy=SY;g.sx=sx;g.sy=sy;if(sx<-90*PP||sx>w_+90*PP||sy<-20*PP||sy>h_+90*PP)return;const H=min(h_*.62,(g.m?44:36)*PP)*(g.m?1+.05*min(5,g.m.level||1):1);let ok=0;
  try{if(g.m&&typeof drawMother==='function'){const L=g.m.level||1,b=this.bounds(motherBounds,L)||{x0:-150,y0:-220,x1:150,y1:12};ok=this.sheet(g,b,H,.1,t,(P,s)=>drawMother(P,t,{p:g.m.p??1,level:L,awake:g.m.awake??true,strain:typeof strain==='number'?strain:0,lod:2}))}
   else if(g.b&&typeof drawBeast==='function'){const b=this.bounds(beastBounds,g.b.kind)||{x0:-130,y0:-170,x1:130,y1:12};ok=this.sheet(g,b,H,.1,t,(P,s)=>drawBeast(P,g.b,t,g.b.state==='selvaggio'?0:g.b.inf??1,{look:sin(t*.4),walk:g.hold?undefined:g.wk,hit:this.st.fight>.2?1:0,lod:2}))}}catch(er){ok=0;if(!this.warn2){this.warn2=1;console.warn('città: gigante non disegnabile',er.message)}}
  if(!ok)g.wild=g.b&&g.b.state==='selvaggio';if(!ok&&dc)try{ok=this.sheet(g,{x0:-85,y0:-115,x1:95,y1:8},H,.1,t,P=>drawCreature(P,typeof CASTES!=='undefined'&&CASTES[g.m?'regina':'leviatano']?(g.m?'regina':'leviatano'):'colosso',this.builds.colosso||{},t,{walk:g.hold?undefined:g.wk,look:sin(t*.4),hit:1,lod:1}))}catch(er){}
  if(!ok||!g.im)return;const r=H*.45*g.g;halo(sx,sy-r*.25,r*1.35,r*.7,g.z);shadow(sx,sy-1,r*1.05,r*.42,g.z);this.stamp(g,sx,sy,g.z,g.ux*RX_+g.uy*RY_<0,ease(g.g),14)},
 // ---- segni a terra e strutture: prima della folla ----
 marks(t){const e=this.e,F=e.F,vis=m=>SX>-m&&SY>-m&&SX<w_+m&&SY<h_+m;
  for(const w of this.wreck){const g=clamp((e.si-w.sk)*7)*(1-e.own)*(1-e.coex)*(1-e.rasa);if(g<=.02||F>w.ar+.02)continue;const z=this.zAt(w.x,w.y);pj(w.x,w.y,z);if(!vis(10*PP))continue;light(w.x,w.y);const M_=VX.car[w.m];
   for(let k=0;k<26*g;k++){const u=k/26,q=w.a+1.4+sin(u*5+w.i)*.5,X=w.x+cos(q)*u*9+(hash(k,w.i,4)-.5)*1.6,Y=w.y+sin(q)*u*9+(hash(k,w.i,5)-.5)*1.6;pj(X,Y,z);const x=SX|0,y=SY|0;if(x<0||y<0||x>=w_||y>=h_)continue;const p=y*w_+x;if(Zb[p]>z+2.5)continue;O[p]=LU[K.FLESH<<6|TN<<3|(k%3?1:2)];if(x+1<w_)O[p+1]=LU[K.FLESH<<6|TN<<3|1]}
   pj(w.x,w.y,z);shadow(SX,SY+.5,M_.r*PP*.9,M_.r*PP*.5,z);voxd(M_,w.x,w.y,z+.4,w.a,1,.9*g+.01);if(w.i%4===0&&Math.random()<this.dt*1.5)this.puff(w.x,w.y,z+2,'nero',0,0,4,.7)}
  for(const m of this.med)if(m.g>.02){const z=this.zAt(m.x,m.y);pj(m.x,m.y,z);if(!vis(24*PP))continue;light(m.x,m.y);LO=max(LO,0)+.5;const g=ease(m.g);{const R=8.5*PP*g,Q=R*ST;for(let j=max(0,ceil(SY-Q));j<=min(h_-1,SY+Q);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(j-SY)/Q,d=u*u+v*v,p=j*w_+i;if(d<1&&abs(Zb[p]-z)<2.4)O[p]=d>.84?LU[K.COLD<<6|4]:LU[K.MED<<6|TN<<3|clamp(3+LO+BAYER[(j&3)<<2|i&3]*.8,1,6)|0]}}pj(m.x,m.y,z);shadow(SX+PP,SY,6*PP,3.6*PP,z);voxd(VX.tenda,m.x,m.y,z,m.a+PI/2,g,1.25)}
  for(const v of this.vents)if(v.g>.02){const z=this.zAt(v.x,v.y);pj(v.x,v.y,z);if(!vis(9*PP))continue;light(v.x,v.y);LO+=.3;const op=sin(t*.6+v.ph)>-.55;halo(SX,SY,5*PP,2.8*PP,z);if(op)this.organ({x:v.x,y:v.y,k:'occhio',s:v.s*1.6,ph:v.ph},ease(v.g),t,z-.5,PP);else for(let k=0;k<5;k++)ball(v.x+cos(k*1.26)*1.1,v.y+sin(k*1.26)*1.1,z,.7,K.GUM,.4);if(e.coex<.5&&Math.random()<this.dt*1.4)this.puff(v.x,v.y,z+1,'vapore',0,0,3.4,.55)}
  for(const s of this.spn)if(s.g>.02){const z=this.zAt(s.x,s.y);pj(s.x,s.y,z);if(!vis(12*PP))continue;light(s.x,s.y);LO+=.15;const g=ease(s.g)*s.s,px=-s.uy,py=s.ux;for(let k=-1;k<2;k++)ball(s.x+px*k*2,s.y+py*k*2,z+.8,1.9*g,k?K.FLESH:K.MEMB,-.2,1,1);for(let k=0;k<4;k++){const q=(k-1.5)*1.5,L=(7.5+(k*7%3)*2.2)*g*(1+.04*sin(t*2+k+s.ph)),X=s.x+px*q,Y=s.y+py*q;tube(X,Y,z,X+s.ux*L*.25,Y+s.uy*L*.25,z+L*.7,X+s.ux*L*.75,Y+s.uy*L*.75,z+L,.72*g,.14,K.BONE,.4)}}
  for(const p of this.pods)if(p.g>.02){const z=this.zAt(p.x,p.y);pj(p.x,p.y,z);if(!vis(150*PP))continue;light(p.x,p.y);LO+=.4;const u=p.u,sw=u<.72?ease(u/.72):0,g=ease(p.g);halo(SX,SY,7*PP,4*PP,z);for(let k=0;k<7;k++){const q=k*.9,o=u<.72?.9:1.9;tube(p.x+cos(q)*3.2*g,p.y+sin(q)*3.2*g,z,p.x+cos(q)*3.8*g*o,p.y+sin(q)*3.8*g*o,z+3.6*g,p.x+cos(q)*1.8*o*g,p.y+sin(q)*1.8*o*g,z+6.6*g/o,.95*g,.25,k&1?K.FLESH:K.MEMB,.2)}if(sw>0){ball(p.x,p.y,z+3.4*sw,3*sw*g*(1+.05*sin(t*9)),K.EGG,.2,1.2);ball(p.x-.8,p.y,z+4.6*sw,1.2*sw*g,K.FLESH,1)}else if(u>=.72){const k=(u-.72)/.28,Z=z+4+k*k*130;for(let q=0;q<5;q++)ball(p.x+sin(t*8+q)*.5,p.y,Z-q*2.4,2.4-q*.42,q?K.MEMB:K.EGG,.6,1.2)}}
  this.places(t)},
 // ---- luoghi ----
 sitesOf(st){const L=(st.places||[]).filter(p=>p&&p.state!=='ignoto').slice(0,6),M_=this.sites||(this.sites=new Map());for(const p of L){let s=M_.get(p.id);if(!s){const free=this.B.filter(b=>b&&!b.site&&b!==this.G.land&&(b.kind==='casa'||b.kind==='torre')&&min(b.a,b.b)>6.4&&hypot(b.x-HW,b.y-HW)<100).sort((a,b)=>hash(hs_(p.id),a.id,1)*70+hypot(a.x-HW,a.y-HW)-hash(hs_(p.id),b.id,1)*70-hypot(b.x-HW,b.y-HW));const b=free[0];if(!b)continue;s={b,x:b.x,y:b.y,r:max(9,min(b.a,b.b)*1.25),g:this.now?0:1,ph:hash(hs_(p.id),2,2)*9};b.site=p.id;M_.set(p.id,s);this.gone[b.id]=s.g;b.name=p.n;this.gch=1}s.p=p;s.on=1}for(const[k,s]of M_)if(!L.includes(s.p))s.on=0},
 siteStep(st,dt){this.sitesOf(st);let ch=this.gch||0;this.gch=0;ch+=this.nestStep(st,dt);for(const s of this.sites.values()){const g=this.gone[s.b.id];if(g<1){const n=min(1,g+dt*.5);this.gone[s.b.id]=n;s.g=n;ch+=.02}}return ch},
 places(t){if(!this.sites)return;for(const s of this.sites.values()){if(!s.on)continue;const p=s.p,z=this.bz[s.b.id]+.4;pj(s.x,s.y,z);s.sx=SX;s.sy=SY;s.vz=0;if(SX<-30*PP||SX>w_+30*PP||SY<-9*PP||SY>h_+44*PP)continue;light(s.x,s.y);LO=max(LO,-.3)+.25;s.vz=1;if(p.state==='distrutto'){ball(s.x,s.y,z,3,K.CHAR,-.5);ball(s.x+4,s.y+1,z,2,K.RUB,-.5);if(Math.random()<this.dt*4)this.puff(s.x+(Math.random()-.5)*8,s.y+(Math.random()-.5)*8,z+1,'nero',0,0,5,1);continue}
   const g=ease(s.g),str=ENEMY.includes(p.kind)||SWST.includes(p.kind);if(p.state==='visto'&&(!p.can||p.can.ok!==false))this.ring(s.x,s.y,z,s.r+2+((t*.5)%1)*5,.6,90*(1-(t*.5)%1),80*(1-(t*.5)%1),50);let ok=0;
   if(str&&typeof drawStructure==='function')try{const b=this.bounds(structBounds,p.kind)||{x0:-70,y0:-120,x1:70,y1:14};const sx=SX,sy=SY;ok=this.sheet(s,b,min(h_*.5,30*PP),.22,t+s.ph,P=>drawStructure(P,p.kind,t,{strain:typeof strain==='number'?strain:0,build:1,lod:2}));if(ok&&s.im){shadow(sx+PP*2,sy,s.r*PP*1.1,s.r*PP*.6,z);this.stamp(s,sx,sy+s.r*PP*.25,z,0,g,9)}}catch(er){ok=0;if(!this.warn3){this.warn3=1;console.warn('città: struttura non disegnabile',er.message)}}
   if(!ok){shadow(SX+PP*2,SY,s.r*PP,s.r*PP*.6,z);this.fallP(p.kind,s,t,z,g)}
   if(p.state==='preso')for(let k=0;k<3;k++){const a=k*2.1+s.ph;this.organ({x:s.x+cos(a)*s.r*.9,y:s.y+sin(a)*s.r*.9,k:k?'ciglia':'occhio',s:1.2,ph:a},1,t,z,PP)}}},
 // forme di riserva, disegnate nel mondo
 fallP(k,s,t,z,g){const{x,y}=s,r=s.r*.82,at=(a,d)=>[x+cos(a)*d,y+sin(a)*d],pil=(a,d,h,w,m,b=0)=>{const[X,Y]=at(a,d);tube(X,Y,z,X,Y,z+h*g*.5,X,Y,z+h*g,w,w*.8,m,b)},cir=(h,d,w,m,n=16,b=0)=>{for(let q=0;q<n;q++){const[X,Y]=at(q/n*TAU,d);ball(X,Y,z+h*g,w,m,b,1,.2)}},dome=(R,m,b=0,sq=.8)=>{ball(x,y,z,R*g,m,b,1,.15)};
  switch(k){
  case'cannone':cir(1,r*.9,2,K.CONC,14);voxd(VX.gun,x,y,z+2,t*.06+s.ph,1,3.1*g+.01);ball(x,y,z+22*g,1.1,K.REDL,sin(t*4)*3,1,0);break;
  case'cupola':cir(.8,r,1.4,K.PAINT,18);dome(r*.92,K.MED,.3);for(let q=0;q<6;q++)tube(...at(q*1.047,r*.95),z,...at(q*1.047,r*.8),z+r*.75*g,x,y,z+r*.98*g,.5,.4,K.COLD,-1);break;
  case'arca':dome(r*.8,K.METAL,.2);for(let q=0;q<8;q++)tube(...at(q*.785,r),z,...at(q*.785,r),z+r*g,x,y,z+r*1.15*g,.9,.7,K.CONC,.2);ball(x,y,z+r*1.2*g,1.8,K.GLOW,1,1,0);break;
  case'fabbrica':for(let q=0;q<5;q++){pil(q*1.256,r*.62,11+q%2*5,2.7,K.PAINT);const[X,Y]=at(q*1.256,r*.62);ball(X,Y,z+(12.5+q%2*5)*g,2.5,K.COLD,1,1,0)}pil(0,0,22,1.7,K.METAL);if(Math.random()<this.dt*4)this.puff(x,y,z+23,'vapore',0,0,5,1);break;
  case'torre':pil(0,0,34,1.5,K.METAL,.3);for(let q=0;q<3;q++)pil(q*2.09,3.4,15,.8,K.CONC);for(let q=0;q<3;q++)cir(15+q*8,4.6-q,.6,q&1?K.COLD:K.PAINT,12);for(let q=0;q<2;q++){const u=(t*.55+q*.5)%1;this.ring(x,y,z+30*g,3+u*20,.5,30*(1-u),110*(1-u),120*(1-u))}break;
  case'argine':for(let q=0;q<11;q++){const X=x+(q-5)*2.5*RX_,Y=y+(q-5)*2.5*RY_;ball(X,Y,z+1.4,2.2,K.CONC,-.2);ball(X,Y,z+(4+2.2*sin(t*9+q*2))*g,1.5,K.FIRE,1.5);if(Math.random()<this.dt*3)this.puff(X,Y,z+5,'fuoco',0,0,9,1)}this.lt(x,y,z,24,.8);break;
  case'santuario':case'coro_s':for(let q=0;q<8;q++){pil(q*.785,r*.85,12,1,K.TRIM,.2);const[X,Y]=at(q*.785,r*.85);ball(X,Y,z+13*g,1.2,K.GLOW,.5,1,0)}ball(x,y,z+5+sin(t)*.6,3.2,K.GLOW,.4,1,.2);break;
  case'cantiere':for(const q of[-1,1])tube(x-r*.8*RX_+q*4*FX_,y-r*.8*RY_+q*4*FY_,z,x+q*4*FX_,y+q*4*FY_,z+26*g,x+r*.8*RX_+q*4*FX_,y+r*.8*RY_+q*4*FY_,z,1,1,K.HAZ,.2);voxd(VX.tank,x,y,z,s.ph,g,1.5);voxd(VX.turret,x,y,z+3.4,s.ph+sin(t*.4)*.5,g,1.5);break;
  case'obelisco':for(let q=0;q<9;q++)ball(x,y,z+q*3.1*g,2.6-q*.22,K.DARK,1,1.5,.2);for(let q=0;q<5;q++)ball(x-FX_*2.2,y-FY_*2.2,z+(4+q*4)*g,.6,K.GLOW,sin(t*2-q)*2,1,0);cir(.5,r*.8,.9,K.ROCK,10);break;
  case'relitto':voxd(VX.shuttle,x,y,z-.6,s.ph,1,1.15);ball(x+3,y+2,z,2.6,K.RUB);if(Math.random()<this.dt*2)this.puff(x,y,z+5,'nero',0,0,4,1);break;
  case'tana':case'cratere':case'miniera':case'pozzo_a':case'pozzo':case'fossa':{for(let q=0;q<13;q++){const[X,Y]=at(q*.483,r*.85);ball(X,Y,z+.6+hash(q,3,3)*1.6,2.1+hash(q,4,4)*.9,k==='fossa'?K.FLESH:K.ROCK,-.1)}pj(x,y,z);const R=r*.72*PP,Q=R*ST;for(let j=max(0,ceil(SY-Q));j<=min(h_-1,SY+Q);j++)for(let i=max(0,ceil(SX-R));i<=min(w_-1,SX+R);i++){const u=(i-SX)/R,v=(j-SY)/Q,p=j*w_+i;if(u*u+v*v<1&&Zb[p]<z+1.6)O[p]=LU[K.DARK<<6|(v>.4?1:0)]}if(k==='tana'||k==='fossa')for(const q of[-1,1])ball(x+RX_*q*1.7,y+RY_*q*1.7,z+.5,.8,K.EMBER,sin(t*.7+s.ph)>-.7?2.5:-3,.6,0);break}
  case'sorgente':case'cisterna':case'giardino':cir(.8,r*.85,1.5,K.TRIM,18);cir(.3,r*.45,2.4,k==='giardino'?K.PLANT:K.WATER,8,1.5);ball(x,y,z,3,k==='giardino'?K.VEG2:K.WATER,1.6,.6);if(k!=='giardino'&&Math.random()<this.dt*6)this.puff(x,y,z+2,'vapore',0,0,5,.5);break;
  case'specola':case'laboratorio_ab':case'biblioteca':pil(0,0,5,r*.6,K.CONC);ball(x,y,z+5*g,r*.62,K.METAL,0,1,.2);pil(.6,2,17,.8,K.TRIM);ball(x-FX_*4,y-FY_*4,z+8*g,1.4,K.GLOW,sin(t*1.7)*1.5,1,0);break;
  case'rovina':case'necropoli':for(let q=0;q<11;q++)pil(q*.571,r*(q&1?.88:.5),3+hash(q,8,s.b.id)*9,1.1,q%3?K.ROCK:K.TRIM);break;
  default:{// strutture dello sciame
   for(let q=0;q<6;q++){const a=q*1.047+s.ph;tube(...at(a,r*.9),z,...at(a,r*.75),z+9*g,...at(a+.5,r*.18),z+(17+q%3*4)*g,2.1*g,.7,q&1?K.MEMB:K.FLESH,0)}ball(x,y,z+4,4.6*g*(1+.05*sin(t*2.4)),K.FLESH,.2);this.organ({x:x-FX_*3,y:y-FY_*3,k:'occhio',s:2.1,ph:s.ph},1,t,z+8*g,PP)}}},
 // fila davanti ai presidi: avanza di un passo alla volta, poi si torna a casa con la benda
 queues(t,fig){for(const m of this.med)if(m.g>.5){const n=min(8,m.l/2|0),c=cos(m.a),d=sin(m.a),u=(t*.22+m.i*.4)%1,k0=(t*.22+m.i*.4|0);for(let k=0;k<n;k++){const D=7.5+(k+1-ease(min(1,u*3)))*2,id=k0+k+m.i*50;fig({x:m.x+c*D-d*1.6,y:m.y+d*D+c*1.6,ux:-c,uy:-d,grow:m.g,ph:0,st:0},id%3,u<.33?(t*6|0)&3:0)}
   fig({x:m.x+c*5.6+d*1.4,y:m.y+d*5.6-c*1.4,ux:c,uy:d,grow:1,ph:0,st:0},7,(t*2|0)&1);const q=6+u*13;fig({x:m.x-c*q*.5+d*3,y:m.y-d*q*.5-c*3,ux:-c,uy:-d,grow:1-u*u,ph:0,st:0},13+(k0+m.i)%3,(t*6|0)&3)}}
});
// ---------- terza ondata: popolo, nidi, sciame per caste, truppe con ferite proprie, drago ----------
const UNOME={assalto:'Falciatore',corazza:'Portatore di guscio',infiltra:'Sussurrante',supporto:'Nutrice',volatore:'Membrana',sputatore:'Sputatore',colosso:'Colosso',regina:'Regina',leviatano:'Leviatano',spora:'Spora',f_branco:'Predatore infetto',f_ali:'Ala infetta',f_mole:'Bestione infetto',f_guscio:'Corazzato infetto',f_veleno:'Velenoso infetto',f_scavo:'Scavatore infetto'};
const FLY={volatore:1,f_ali:1},SPIT={sputatore:1,f_veleno:1},BIG={colosso:1,regina:1,leviatano:1,f_mole:1},TANK={corazza:1,f_guscio:1,f_mole:1},FMUT={f_branco:'fauci',f_ali:'ali',f_mole:'martelli',f_guscio:'guscio',f_veleno:'pustole',f_scavo:'mille'},FSZ={f_branco:10.5,f_ali:14,f_mole:20,f_guscio:13,f_veleno:12,f_scavo:13};
const UTOUGH={assalto:1,corazza:3.4,infiltra:.7,supporto:1,volatore:.9,sputatore:.7,colosso:6,regina:7,leviatano:9,f_branco:.9,f_ali:.9,f_mole:5,f_guscio:3.4,f_veleno:1,f_scavo:1.5};
const UCAP={assalto:10,corazza:5,infiltra:5,supporto:4,volatore:7,sputatore:5,colosso:3,regina:1,leviatano:1,f_branco:7,f_ali:5,f_mole:3,f_guscio:4,f_veleno:4,f_scavo:4},UMAX=24;
const USIZE={infiltra:1.5,colosso:1.95,leviatano:1.95,regina:1.95,volatore:1.45,sputatore:1.6};
const FAMEP={attivo:1,fame:0,ferito:.5};
const caste_=c=>typeof CASTES==='undefined'||CASTES[c]?c:c==='volatore'?'infiltra':c==='sputatore'?'supporto':'assalto';
const alive=a=>a.on&&a.st!==3&&a.st!==4&&a.st!==5;
const sumv=o=>{let s=0;for(const k in o||{})s+=+o[k]||0;return s};
Object.assign(CityView.prototype,{
 // posto stabile del nido i: un isolato per nido, scelto solo da seme e indice
 nestAt(i){const S=this.nsp||(this.nsp=[]);i=clamp(i|0,0,15);while(S.length<=i){const k=S.length,sd=this.seed*31+k*17;let b=null,bs=1e9;for(const q of this.B){if(!q||q===this.G.land||q.pads||S.some(s=>s.b===q)||(this.bsp||[]).some(s=>s.b===q)||!(q.kind==='casa'||q.kind==='torre'))continue;const m=min(q.a,q.b),d=hypot(q.x-HW,q.y-HW);if(m<4.4||d>88||d<20)continue;let s=hash(q.id,sd,5)*40+abs(m-7.5)*4+d*.28;for(const o of S){const u=hypot(o.x-q.x,o.y-q.y);if(u<34)s+=(34-u)*9}for(const o of this.B)if(o&&o!==q){const u=hypot(o.x-q.x,o.y-q.y)-max(o.a,o.b)-m;if(u<9)s+=(9-u)*(o===this.G.land?3:min(2,(o.h||8)*.06))}if(s<bs){bs=s;b=q}}if(!b){const a=k*2.4;S.push({b:null,x:HW+cos(a)*40,y:HW+sin(a)*40,r:7});continue}
   S.push({b,x:b.x,y:b.y,r:max(6.5,min(b.a,b.b)*1.05)})}return S[i]},
 // cantiere dei nidi: l'edificio si svuota, la carne prende il suo posto
 nestStep(st,dt){const L=Array.isArray(st.nests)?st.nests.slice(0,12):[],M_=this.nm||(this.nm=new Map());let ch=this.buildStep(st,dt);if(!L.length&&!M_.size)return ch;
  for(const q of L){if(!q)continue;const i=q.i??L.indexOf(q);let n=M_.get(i);if(!n){const p=this.nestAt(i);if(p.b&&p.b.site&&p.b.site!=='nido'+i){p.b=null}n={i,x:p.x,y:p.y,r:p.r,b:p.b,g:this.fresh?1:0,act:1,ph:hash(this.seed,i,9)*9,k:'nido',on:1,dth:0,pul:0,bo:0,hp:1};if(p.b){p.b.site='nido'+i;if(this.fresh){this.gone[p.b.id]=1;ch=1}}M_.set(i,n)}
   if(n.q&&n.q.unit===q.unit&&(n.q.p||0)>.55&&(q.p||0)<(n.q.p||0)-.35)n.bo=1.4;n.q={unit:q.unit,p:q.p,fed:q.fed,state:q.state,hp:q.hp,n:q.n,i};n.src=q;n.seen=this.fn_=(this.fn_||0)}
  for(const[i,n]of M_){const on=L.some((q,k)=>q&&(q.i??k)===i);n.g=clamp(n.g+(on?dt*.45:-dt*.5));const a=FAMEP[n.q.state]??1;n.act+=(a-n.act)*min(1,dt*2);n.hp+=((n.q.hp??1)-n.hp)*min(1,dt*2);n.pul=max(0,n.pul-dt*1.2);
   if(n.b){const g=this.gone[n.b.id];if(g<1){const v=min(1,g+dt*.6);this.gone[n.b.id]=v;ch+=.02;if(Math.random()<dt*9)this.puff(n.x+(Math.random()-.5)*n.r*2,n.y+(Math.random()-.5)*n.r*2,3+Math.random()*7,'polvere',0,0,3,1.4)}}
   if(!on&&n.g<=0)M_.delete(i)}return ch},
 // ---- quanti attori servono: numeri veri -> figure, con tetti ----
 roster(t,dt,war,own){const st=this.st,e=this.e,has=st.wild&&st.wild.length||st.builds&&st.builds.length||st.people||st.nests||st.units||st.foes||st.dragon;if(!has){if(this.nw){this.nw=null;this.shots=this.shots.filter(s=>s.k<3&&!s.w);for(const a of this.crea)if(a.i>13)a.on=0;for(const l of[this.sol,this.crea,this.tanks])for(const a of l){a.hp=1;a.cz=a.cz||0;if(a.st===3||a.st===5){a.st=0;a.on=0;a.grow=0}}}return}
  let N=this.nw;const R=Math.random,F=e.F,calm=e.rasa>.3||e.coex>.5;
  if(!N){const r=rng(this.seed*71+5);while(this.crea.length<UMAX){const i=this.crea.length,a={...this.crea[0],i,caste:'assalto',caste0:'assalto',on:0,grow:0,h:r(),h2:r(),h3:r(),ph:r()*4,im:null,T:null,st:0,cz:0};this.crea.push(a)}
   const mk=(k,n,p)=>Array.from({length:n},(_,i)=>({k,i,h:r(),h2:r(),h3:r(),o:(r()-.5)*1.5,x:HW,y:HW,z:0,d:0,v:3.4+r()*2.4,ph:r()*4,f:1,on:0,wait:0,st:0,tt:0,grow:0,ux:1,uy:0,hp:1,...p}));
   N=this.nw={rio:mk('rio',48),pol:mk('pol',24),por:mk('por',36),osp:mk('osp',18),aa:mk('aa',5,{k:'aa',ta:0,o:.2}),ber:mk('ber',64),hot:[],rt:[],list:Array(UMAX).fill(null),sol:new Uint8Array(this.sol.length),fires:[],pud:[],foe:[],us:[],fr:new Map(),bir:[],tg:0,first:1,rk:''};
   for(const l of[this.sol,this.tanks,this.crea])for(const a of l)a.hp=1}
  N.first=N.seen?0:1;N.seen=1;N.calm=calm;const P=st.people,U=st.units,f=st.foes,land=!calm;N.u=!!U;N.f=!!f&&!calm;
  // unità: una figura per caste presenti, poi a radice del numero
  if(U){const D={};let tot=0;for(const c in U){const m=+U[c]||0;if(c==='ospiti'||c==='berserk'||m<.05||e.rasa>.4)continue;const k=min(UCAP[c]||4,max(1,round(.5+1.3*sqrt(c==='colosso'||c==='f_mole'?m*.5:m))));D[c]=k;tot+=k}if(st.order==='dormi'&&!own)for(const c in D)D[c]=min(1,D[c]);
   while(tot>UMAX){let b=null;for(const c in D)if(!b||D[c]>D[b])b=c;D[b]--;tot--}
   const L=N.list,left={...D};for(let i=0;i<UMAX;i++){const c=L[i];if(c&&left[c]>0)left[c]--;else L[i]=null}for(const c in left)for(let i=0;i<UMAX&&left[c]>0;i++)if(!L[i]&&(!this.crea[i].on||N.first)){L[i]=c;left[c]--}
   const m=+U.ospiti||0;N.os=m<.05||e.rasa>.4?0:min(18,round(2+2.4*sqrt(m)))}else N.os=0;const bk=U&&+U.berserk||0;N.nb=bk>.02&&e.rasa<.4&&!own&&!calm?min(64,round(10+13*sqrt(bk))):0;
  // truppe: in pace poche e di ronda, in guerra tutte
  if(N.f){const q=clamp(.22+e.mil*.3+(N.bt?.5:0)),fa=min(76,round((3+6.5*sqrt(+f.fanti||0))*q))*((+f.fanti||0)>.02),me=(+f.medici||0)>.02?min(9,max(1,round((1+2*sqrt(f.medici))*q))):0,key=fa+'|'+me+(e.mil>2.3);if(N.sk!==key){N.sk=key;let a=fa,b=me;N.sol.fill(0);for(const s of this.sol){if(s.role===7){if(b-->0)N.sol[s.i]=1}else if((s.role!==6||e.mil>2.3)&&a-->0)N.sol[s.i]=1}}
   const arm=e.mil>.7||N.bt?1:0,k=(v,a,c)=>(+v||0)>.02?min(c,max(1,round(a*sqrt(v)))):0;N.tk=arm*k(f.blindati,1.25,7);N.gn=arm*k(f.artiglieria,1.1,5);N.na=arm*k(f.contraerea,1.2,5)}else N.na=0;
  N.nu=U?sumv(U)-(+U.berserk||0):0;N.cq=N.f&&U&&N.nu>.05&&sumv(f)>.02&&!own&&!calm&&st.order!=='dormi'&&st.order!=='infiltra'&&st.order!=='semina'&&(war||this.act_||(st.fight||0)>.12)?1:0;N.bt=N.cq||N.nb?1:0;
  // schiere in campo: chi può colpire chi
  if((N.tg-=dt)<0){N.tg=.25;const A=N.foe,B=N.us;A.length=B.length=0;if(N.f||N.hot.length||N.nb)for(const l of[this.sol,this.tanks,N.aa])for(const a of l)if(alive(a))A.push(a);for(const a of this.crea)if(N.u&&alive(a)&&a.grow>.5)B.push(a);for(const a of N.osp)if(alive(a))B.push(a);for(const a of N.ber)if(alive(a))B.push(a)}
  // centro d'interesse quando non c'è ancora un fronte
  const n0=this.nm&&this.nm.values().next().value,fx=e.flesh>.015||this.act_?this.ap:n0?[n0.x,n0.y]:e.si>.02?this.skc:[HW,HW];N.foc=fx||[HW,HW];
  const pop=P?max(1e-6,P.pop||0):1,sh=v=>P&&v>0?clamp(v/pop):0;N.nr=calm||own?0:sh(P?.revolt)>.0005?min(48,round(5+62*sqrt(sh(P.revolt)))):0;N.np=e.rasa>.3||e.coex>.5?0:sh(P?.porters)>.0005?min(36,round(4+50*sqrt(sh(P.porters)))):0;
  this.porters(t,dt);this.riot(t,dt);this.guests(t,dt,war,own);this.flak(t,dt,own);this.dragonStep(t,dt);this.nestLife(t,dt);this.berserk(t,dt,war);this.wilds(t,dt);this.buildLife(t,dt);
  for(let k=N.fires.length-1;k>=0;k--){const q=N.fires[k];q.t-=dt;if(q.t<=0){N.fires.splice(k,1);continue}const s=min(1,q.t*.4)*q.s;this.lt(q.x,q.y,q.z+1,4*q.s+2.5,s*(.3+.1*sin(t*13+q.x)+.06*sin(t*29)));if(R()<dt*9)this.puff(q.x+(R()-.5)*1.8*q.s,q.y+(R()-.5)*1.8*q.s,q.z+.4,'fuoco',0,0,5+R()*3,.42*q.s+.14);if(R()<dt*1.5)this.puff(q.x,q.y,q.z+3.5,'nero',0,0,5.5,.55*q.s)}
  for(let k=N.pud.length-1;k>=0;k--)if((N.pud[k].t-=dt)<0)N.pud.splice(k,1)},
 blaze(x,y,T=6,s=1){const L=this.nw.fires;if(L.length>13)L.shift();L.push({x,y,z:this.zAt(x,y),t:T,s})},
 puddle(x,y,k,r,T=4){const L=this.nw.pud;if(L.length>21)L.shift();L.push({x,y,k,r,t:T,T})},
 // ---- ferite: ognuno ha le sue ----
 hurt(a,q,dx=0,dy=0){if(!alive(a))return;const R=Math.random,mec=a.k==='tank'||a.k==='aa',z=(a.z_||(a.k==='crea'?a.cz:this.zAt(a.x,a.y)))+(a.k==='crea'?6:3),h0=a.hp??1,to=a.k==='crea'?UTOUGH[a.caste]||1:mec?3.2:a.k==='osp'?1.25:a.k==='ber'?.42:1;a.hp=h0-q/to;if(q>.2)a.hot=this.t+.07;a.stg=this.t+(mec?.12:a.k==='crea'&&to>2?.14:.3);if(!mec){a.x+=dx*.5;a.y+=dy*.5}
  for(let k=0;k<(a.k==='crea'?4:2);k++)this.puff(a.x,a.y,z,mec?'scintilla':'sangue',(R()-.5)*11,(R()-.5)*11,6+R()*4);
  if((h0>.66&&a.hp<=.66)||(h0>.33&&a.hp<=.33))this.chunk(a.x,a.y,z,mec?K.METAL:a.k==='crea'?(TANK[a.caste]?K.CHIT:K.FLESH):a.k==='sol'||a.k==='pol'?K.MIL:K.FLESH,a.k==='crea'||mec?4:2);
  if(a.hp<=0){a.hp=a.k==='crea'||a.k==='osp'?0:1;if(mec){this.blast(a.x,a.y,1);this.chunk(a.x,a.y,z,K.METAL,6);a.st=5;a.tt=7;a.ba??=0;return}a.st=3;a.tt=a.k==='crea'?1.1:.9;this.chunk(a.x,a.y,z,a.k==='crea'?K.FLESH:K.GUM,a.k==='crea'?7:2);if(a.k==='crea'){this.puddle(a.x,a.y,'carne',4.5,6);a.rt=this.t+2.5+R()*3}}},
 chunk(x,y,z,m,n){const R=Math.random;for(let k=0;k<n;k++){const p=this.puff(x,y,z,'pezzo',(R()-.5)*15,(R()-.5)*15,8+R()*9,.5+R()*.5);p.m=m;p.g=undefined}},
 area(x,y,r,q,foe){for(const a of foe?this.nw.foe:this.nw.us){if(!alive(a)||a.air>6)continue;const d=hypot(a.x-x,a.y-y);if(d<r){const k=1-d/r*.6;this.hurt(a,q*k,(a.x-x)/(d||1)*3,(a.y-y)/(d||1)*3)}}if(!foe)return;for(const a of this.nw.pol)if(alive(a)&&hypot(a.x-x,a.y-y)<r)this.hurt(a,q*.7)},
 // il più vicino; i gusci pesano meno, così i colpi vanno a loro
 pickT(L,x,y,r,w){let b=null,bd=r;for(const a of L){if(!alive(a))continue;const d=hypot(a.x-x,a.y-y);if(d>r)continue;const s=d*(w?w(a):1);if(s<bd){bd=s;b=a}}return b},
 aimUs(x,y,r){const b=this.pickT(this.nw.us,x,y,r,a=>a.air>6?9:.4+(a.i*7%5)*.2);return b?[b.x+(Math.random()-.5)*5,b.y+(Math.random()-.5)*5]:null},
 fire(a,z,b,k,q,o={}){if(this.shots.length>=90)return;const R=Math.random,tx=b.x+(R()-.5)*(o.sp||1.6),ty=b.y+(R()-.5)*(o.sp||1.6),tz=(b.z_??this.zAt(b.x,b.y))+(b.k==='crea'?5:2);const s={x:a.x,y:a.y,z,tx,ty,tz,t:0,k,w:k===3||k===5||k===6?null:b,q,L:hypot(tx-a.x,ty-a.y)/({3:27,5:21,6:30,7:120}[k]||90)+(k===3||k===5?.35:k===6?1.1:.02)};this.shots.push(s);return s},
 land(s,F){const R=Math.random,b=s.w;if(b){if(alive(b)&&hypot(b.x-s.tx,b.y-s.ty)<6){this.hurt(b,s.q,(s.tx-s.x)*.01,(s.ty-s.y)*.01)}else if(s.k!==7)this.puff(s.tx,s.ty,s.tz,'scintilla',0,0,5);if(s.k===7&&R()<.5)this.puff(s.tx+(R()-.5)*6,s.ty+(R()-.5)*6,s.tz+(R()-.5)*5,'nero',0,0,0,.45);return}
  if(s.k===3){this.puddle(s.tx,s.ty,'acido',6.5,3.6);this.boom.length<12&&this.boom.push({x:s.tx,y:s.ty,z:s.tz-1.5,s:.55,t:.18,k:3});for(let k=0;k<11;k++){const a=R()*TAU,v=6+R()*9;this.puff(s.tx,s.ty,s.tz,'acido',cos(a)*v,sin(a)*v,7+R()*8)}this.area(s.tx,s.ty,8,s.q,1)}
  else if(s.k===5){this.blaze(s.tx,s.ty,4+R()*3,.7);this.puff(s.tx,s.ty,s.tz,'fuoco',0,0,6,1)}
  else if(s.k===6){this.chunk(s.tx,s.ty,s.tz+1,K.FLESH,7);this.puddle(s.tx,s.ty,'carne',6,7);for(let k=0;k<8;k++){const a=R()*TAU;this.puff(s.tx,s.ty,s.tz+1,'sangue',cos(a)*12,sin(a)*12,9)}this.area(s.tx,s.ty,7,.35,1)}},
 // soldato che ha qualcuno davanti: mira a lui. Vero = ha pensato lui a tutto
 duel(a,t,dt){const N=this.nw,R=Math.random;if(a.role===7){if((a.cd=(a.cd??a.h*2)-dt)<0){a.cd=.9+R();const b=this.pickT(this.sol,a.x,a.y,16,s=>(s.hp??1)>.95?9:1);if(b&&(b.hp??1)<.95){b.hp=min(1,b.hp+.34);const z=this.zAt(b.x,b.y)+6;for(let k=0;k<2;k++)this.puff(b.x+k-.5,b.y,z+k,'croce',0,0,4)}}return 0}
  if((a.tc=(a.tc||a.h*.5)-dt)<0){a.tc=.5+R()*.4;a.tg=this.pickT(N.us,a.x,a.y,a.role===6?13:33,b=>b.bur>.5?99:TANK[b.caste]?.45:b.air>6?1.9:b.caste==='colosso'?.6:b.k==='ber'?.85:1)}const b=a.tg;if(!b||!alive(b))return 0;
  const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1;if(d>38){a.tg=null;return 0}a.mv=0;a.ux=dx/d;a.uy=dy/d;if(d<9){a.x-=a.ux*dt*4;a.y-=a.uy*dt*4;a.mv=1}
  if((a.cd=(a.cd??a.h*2)-dt)<0){const z=this.zAt(a.x,a.y)+3.4;if(a.role===6){a.cd=.05;this.puff(a.x+a.ux*2.4,a.y+a.uy*2.4,z-.6,'fiamma',a.ux*25+(R()-.5)*6,a.uy*25+(R()-.5)*6,(R()-.3)*3);a.fire=t+.1;if(R()<.16)this.hurt(b,.12);if((a.ft=(a.ft??2)-.05)<0){a.cd=1.5+R();a.ft=1.4+R()*2}}else{a.burst=(a.burst||3)-1;a.cd=a.burst>0?.12:.8+R()*1.7;if(a.burst<=0)a.burst=2+floor(R()*3);this.fire(a,z,b,4,.085,{sp:2.4});this.shots.length&&(this.shots[this.shots.length-1].foe=1);a.fire=t+.07}}return 1},
 // ---- portatori: colonne che vanno dagli edifici al nido e tornano vuote ----
 routes(){const N=this.nw,A=[];for(const n of(this.nm||new Map()).values())if(n.q.state!=='fame'&&n.g>.3)A.push(n);const dep=A.length?null:{x:N.foc[0],y:N.foc[1],i:'d',r:3},key=A.map(n=>n.i).join()+(dep?'d'+(dep.x/30|0)+'|'+(dep.y/30|0):'');if(key===N.rk)return;N.rk=key;
  const C=N.rc||(N.rc=new Map()),V=this.V_,mk=n=>{let b=V[0],bd=1e9;for(const v of V){const d=hypot(v.x-n.x,v.y-n.y);if(!v.exit&&d<bd){bd=d;b=v}}const D=new Map([[b,0]]),par=new Map(),q=[b];while(q.length){const v=q.shift();for(const e of v.e){const o=e.a===v?e.b:e.a,d=D.get(v)+e.l;if(d<110&&d<(D.get(o)??1e9)-.01){D.set(o,d);par.set(o,v);q.push(o)}}}
   const S=[];for(const h of this.B){if(!h||h.site||h===this.G.land||min(h.a,h.b)<3)continue;if(hypot(h.x-n.x,h.y-n.y)>62)continue;let v=null,vd=14+max(h.a,h.b);for(const w of D.keys()){const d=hypot(w.x-h.x,w.y-h.y);if(d<vd){vd=d;v=w}}if(!v||v===b)continue;const L=D.get(v);if(L<14||L>62)continue;S.push({h,v,L,s:hash(h.id,this.seed,7)*26+abs(L-34)})}S.sort((a,b)=>a.s-b.s);const out=[];
   for(const s of S){if(out.length>2)break;if(out.some(o=>hypot(o.h.x-s.h.x,o.h.y-s.h.y)<24))continue;const p=[],dx=s.v.x-s.h.x,dy=s.v.y-s.h.y,l=hypot(dx,dy)||1,e=min(l-1,min(s.h.a,s.h.b)+.8);p.push([s.h.x+dx/l*e,s.h.y+dy/l*e]);let v=s.v,g=0;while(v&&g++<40){p.push([v.x,v.y]);v=par.get(v)}const z=p[p.length-1],ex=n.x-z[0],ey=n.y-z[1],el=hypot(ex,ey)||1;if(el>n.r)p.push([n.x-ex/el*n.r*.95,n.y-ey/el*n.r*.95]);let T=0;const c=[0];for(let k=1;k<p.length;k++)c.push(T+=hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));if(T>10)out.push({h:s.h,p,c,T,n,u:hash(s.h.id,3,3)*40})}return out};
  const key2=n=>n.i+':'+(n.x|0)+','+(n.y|0);N.rt=[];for(const n of dep?[dep]:A){let r=C.get(key2(n));if(!r){r=mk(n);C.set(key2(n),r)}for(const q of r)q.n=n;N.rt.push(r)}N.dep=dep&&N.rt[0]&&N.rt[0].length?dep:null;N.rl=[];for(let k=0;k<3;k++)for(const r of N.rt)if(r[k])N.rl.push(r[k])},
 along(r,s,side){const c=r.c;s=clamp(s,0,r.T);let k=1;while(k<c.length-1&&c[k]<s)k++;const a=r.p[k-1],b=r.p[k],l=c[k]-c[k-1]||1,u=(s-c[k-1])/l,ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;return[lerp(a[0],b[0],u)-uy*side,lerp(a[1],b[1],u)+ux*side,ux,uy]},
 porters(t,dt){const N=this.nw,R=Math.random;if(!N.np&&!N.por.some(a=>a.on))return;if((N.rct=(N.rct||0)-dt)<0){N.rct=.6;this.routes()}const L=N.rl||[],nl=min(L.length,max(1,ceil(N.np/5)));
  for(const a of N.por){if(!nl||a.i>=N.np){a.grow-=dt*1.2;if(a.grow<=0){a.grow=0;a.on=0}if(!nl)continue}const r=L[a.i%max(1,nl)];if(!r)continue;const k=a.i/nl|0,cnt=ceil(N.np/nl),gap=min(4.3,2*r.T/max(1,cnt)),sp=3.5;let s=((t*sp+r.u-k*gap)%(2*r.T)+2*r.T)%(2*r.T);const back=s>r.T;if(a.i<N.np){if(a.r!==r){a.grow=N.first?1:0;a.r=r}a.on=1;a.grow=min(1,a.grow+dt)}
   if(back&&a.ld===1&&r.n.q){r.n.pul=1;for(let q=0;q<3;q++)this.puff(a.x,a.y,this.zAt(a.x,a.y)+4,'sangue',(R()-.5)*6,(R()-.5)*6,7)}a.ld=back?0:1;const u=back?2*r.T-s:s,p=this.along(r,u,back?-1.5:1.3+sin(k*2.3)*.25);a.x=p[0];a.y=p[1];a.ux=back?-p[2]:p[2];a.uy=back?-p[3]:p[3];a.mv=1;a.fd=min(1,u/2.5+.05)}},
 // ---- rivolta: persone, non mostri ----
 riot(t,dt){const N=this.nw,R=Math.random,F=this.e.F,ng=N.nr?clamp(ceil(N.nr/8),1,6):0,H=N.hot;
  while(H.length<ng){const g=H.length,taken=H.map(h=>h.n);let b=null,bs=1e9;for(const n of this.V_){if(n.exit||n.e.length<2||n.ar<F+.05||hypot(n.x-HW,n.y-HW)>CR-8||taken.includes(n))continue;let s=hash(n.i,this.seed,g+(N.hs||0)*7)*30+max(0,hypot(n.x-N.foc[0],n.y-N.foc[1])-16)*(g<3?1.1:.4)-min(4,n.e.length)*4;for(const q of taken)s+=max(0,27-hypot(q.x-n.x,q.y-n.y))*3;for(const q of(this.nm||new Map()).values())s+=max(0,17-hypot(q.x-n.x,q.y-n.y))*4;if(s<bs){bs=s;b=n}}if(!b)break;
    const e=b.e.slice().sort((p,q)=>q.w*8+q.l-p.w*8-p.l)[0],o=e.a===b?e.b:e.a,a=atan2(o.y-b.y,o.x-b.x);H.push({n:b,x:b.x,y:b.y,a,ux:cos(a),uy:sin(a),g,run:g%2===1,T:R()*9,life:45+R()*30,car:{f:N.first?1:0,x:b.x-cos(a)*1+sin(a)*3.4,y:b.y-sin(a)*1-cos(a)*3.4,a:a+.6+R(),t:N.first?-30:3+R()*3,m:floor(R()*4)}})}
  if(H.length>ng)H.length=ng;if(!ng){for(const a of N.rio)if(a.on){a.grow-=dt;if(a.grow<=0){a.on=0;a.grow=0}}for(const a of N.pol)a.on=0;return}
  for(const h of H){h.T+=dt;h.life-=dt;if(h.n.ar<F+.02||h.life<0&&!h.run){N.hs=(N.hs||0)+1;const k=H.indexOf(h);H.splice(k,1);for(const a of N.rio)if(a.i%ng===k)a.hm=null;break}
   const q=h.T%11;h.ch=!h.run&&q>6&&q<8.6?sin((q-6)/2.6*PI):0;const c=h.car;if(c){c.t-=dt;if(c.t<=0&&c.f<1){c.f=min(1,c.f+dt*1.3);if(c.f>=1){this.blaze(c.x,c.y,16,1.1);this.puff(c.x,c.y,this.zAt(c.x,c.y)+2,'polvere',0,0,3,1.4)}}if(c.f>=1&&R()<dt*.09)this.blaze(c.x,c.y,10,1);if(c.f>=1&&N.first)this.blaze(c.x,c.y,14,1.1);c.on=1}}
  for(const a of N.rio){const g=a.i%ng,h=H[g],want=a.i<N.nr&&h;if(a.st===3){a.tt-=dt;if(a.tt<=0){this.corpse(a);a.on=0;a.grow=0;a.st=0;a.wait=3+R()*4}continue}
   if(!a.on){if((a.wait-=dt)>0||!want)continue;a.on=1;a.hp=1;a.grow=N.first?1:0;a.hm=null;a.stg=0}if(!want){a.grow-=dt*1.2;if(a.grow<=0){a.on=0;a.grow=0}continue}a.grow=min(1,a.grow+dt*1.5);
   const k=a.i/ng|0,lead=N.rio[g];
   if(a.hm!==h){a.hm=h;a.E=null;const u=h.run?0:R()*4;a.x=h.x-h.ux*(4+u)+(R()-.5)*6;a.y=h.y-h.uy*(4+u)+(R()-.5)*6;if(h.run){a.n=h.n;a.E=h.n.e[0];a.m=a.E.a===h.n?a.E.b:a.E.a;a.d=0;a.o=0;a.k='rio'}}
   if(a.stg>t){a.mv=0;continue}
   if(h.run){const stop=h.T%15>10.5;if(a===lead||!lead.on){if(!stop){this.step(a,7.4,dt,(q,n,bk)=>{let b=null,bs=9;for(const E of n.e){const o=E.a===n?E.b:E.a;if(o.exit||o.ar<F+.05)continue;const s=R()+(o===bk?1.2:0)+hypot(o.x-N.foc[0],o.y-N.foc[1])*.011;if(s<bs){bs=s;b=o}}return b});a.mv=1}else a.mv=0;h.x=a.x;h.y=a.y;h.ux=a.ux;h.uy=a.uy;
      if(stop&&!h.was){const q=3.2;h.car={x:a.x-a.uy*q+a.ux*3,y:a.y+a.ux*q+a.uy*3,a:atan2(a.uy,a.ux)+.5,f:0,t:1.3,m:floor(R()*4),on:1}}h.was=stop}
     else{const rw=ceil(k/2),sd=(k&1?1:-1)*(1.1+(k%3)*.35);let tx,ty;if(stop&&h.car){const q=k/6*TAU+a.h;tx=h.car.x+cos(q)*(3.6+a.h2*2.4);ty=h.car.y+sin(q)*(3.6+a.h2*2.4)}else{tx=lead.x-lead.ux*rw*2.5-lead.uy*sd;ty=lead.y-lead.uy*rw*2.5+lead.ux*sd}this.walkTo(a,tx,ty,stop?6:9.5,dt,stop&&h.car)}
     if(stop&&R()<dt*.16){const q=R()*TAU;this.fire({x:a.x,y:a.y},this.zAt(a.x,a.y)+4,{x:a.x+cos(q)*11,y:a.y+sin(q)*11},5,0)}}
   else{const pc=!h.car||h.car.f>=1,push=!pc&&k<4,lat=((k*37%10)/10-.45)*12+sin(t*.7+a.ph*3)*.8,dp=1.5+(k%4)*2.3+sin(t*1.3+a.ph*5)*1,f=h.ch*(8.2-(k%3))-dp;let tx=h.x+h.ux*f-h.uy*lat,ty=h.y+h.uy*f+h.ux*lat;if(push){const q=h.car;tx=q.x-h.uy*(k-1.5)*1.1-h.ux*2.3;ty=q.y+h.ux*(k-1.5)*1.1-h.uy*2.3}this.walkTo(a,tx,ty,h.ch?10:5,dt,push?h.car:{x:h.x+h.ux*14,y:h.y+h.uy*14});
     if(!h.ch&&!push&&R()<dt*.13){const q=N.pol.find(p=>p.h_===h&&alive(p)&&R()<.5)||{x:h.x+h.ux*(11+R()*5),y:h.y+h.uy*(11+R()*5)};this.fire({x:a.x,y:a.y},this.zAt(a.x,a.y)+4,{x:q.x,y:q.y,k:'x'},5,0)}
     if(h.ch>.7&&R()<dt*1.6){const p=N.pol.find(p=>p.h_===h&&alive(p)&&hypot(p.x-a.x,p.y-a.y)<5);if(p)this.hurt(p,.22,h.ux,h.uy)}}}
  // schieramento della polizia: quattro scudi per scontro
  const has=!N.f||sumv(this.st.foes)>.02;for(const a of N.pol){const h=H[a.i>>2],on=has&&h&&!h.run;if(a.st===3){a.tt-=dt;if(a.tt<=0){this.corpse(a);a.on=0;a.grow=0;a.st=0;a.wait=5+R()*3}continue}if(!on){a.on=0;continue}if(!a.on){if((a.wait-=dt)>0)continue;a.on=1;a.hp=1;a.grow=N.first?1:.1;a.h_=null}a.grow=min(1,a.grow+dt*1.5);const k=(a.i&3)-1.5,tx=h.x+h.ux*(9.5+abs(k)*.5)-h.uy*k*2.3,ty=h.y+h.uy*(9.5+abs(k)*.5)+h.ux*k*2.3;if(a.h_!==h){a.h_=h;a.x=tx+h.ux*(N.first?0:9);a.y=ty+h.uy*(N.first?0:9)}if(a.stg>t)continue;this.walkTo(a,tx,ty,4,dt,{x:h.x-h.ux*9,y:h.y-h.uy*9});
   if(h.ch>.6&&R()<dt*1.5){const b=this.pickT(N.rio,a.x,a.y,5);if(b)this.hurt(b,.36,h.ux*-2,h.uy*-2)}else if(!h.ch&&R()<dt*.07){const b=this.pickT(N.rio,a.x,a.y,20,()=>R());if(b){for(let q=0;q<4;q++)this.puff(b.x+(R()-.5)*4,b.y+(R()-.5)*4,2,'vapore',0,0,1,.7);a.fire=t+.08}}}},
 walkTo(a,tx,ty,v,dt,look){const dx=tx-a.x,dy=ty-a.y,d=hypot(dx,dy);if(d>.45){const q=min(d,v*dt*(a.hp<.5?.6:1))/d;a.x+=dx*q;a.y+=dy*q;a.ux=dx/d;a.uy=dy/d;a.mv=1;return 0}a.mv=0;if(look){const lx=look.x-a.x,ly=look.y-a.y,l=hypot(lx,ly)||1;a.ux=lx/l;a.uy=ly/l}return 1},
 // ---- reggimento di ospiti: infetti in armi, in squadre ----
 guests(t,dt,war,own){const N=this.nw,R=Math.random,e=this.e,F=e.F,hid=e.flesh<.015&&!this.act_;for(const a of N.osp){if(a.st===3){a.tt-=dt;if(a.tt<=0){this.corpse(a);a.on=0;a.grow=0;a.st=0;a.wait=3+R()*3}continue}if(a.i>=N.os){if(a.on){a.grow-=dt;if(a.grow<=0){a.on=0;a.grow=0}}continue}
   if(!a.on){if((a.wait-=dt)>0)continue;a.on=1;a.hp=1;a.grow=N.first?1:0;a.stg=0;if(hid||own)this.spawn(a,-9,9);else this.spawn(a,F-.09,F+.01);a.grow=N.first?1:0;if(hid){let b=this.V_[0],bd=1e9;for(const v of this.V_){const d=hypot(v.x-N.foc[0],v.y-N.foc[1])+hash(v.i,a.i>>2,4)*26;if(d<bd&&!v.exit){bd=d;b=v}}a.n=b;a.E=b.e[0];a.m=a.E.a===b?a.E.b:a.E.a;a.d=R()*a.E.l;a.x=b.x;a.y=b.y}}
   a.grow=min(1,a.grow+dt*1.4);if(a.stg>t){a.mv=0;continue}
   if(N.cq){if((a.tc=(a.tc||a.h*.5)-dt)<0){a.tc=.6;a.tg=this.pickT(N.foe,a.x,a.y,31)}const b=a.tg;if(b&&alive(b)){const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1;a.ux=dx/d;a.uy=dy/d;a.mv=0;if((a.cd=(a.cd??a.h*2)-dt)<0){a.burst=(a.burst||3)-1;a.cd=a.burst>0?.13:.9+R()*1.3;if(a.burst<=0)a.burst=3;this.fire(a,this.zAt(a.x,a.y)+3.4,b,4,.13);a.fire=t+.07}continue}}
   if(!own&&!hid&&!N.calm){this.seek(a,max(F,.02)+.005+a.h2*.035,6.6,dt,.02);a.mv=!a.hold;if(a.hold){const g=this.grad(a.x,a.y);a.ux=-g[0];a.uy=-g[1]}}
   else{const L=N.osp[(a.i>>2)*4];if(a!==L&&L.on&&L.E){const j=a.i&3;this.walkTo(a,L.x-L.ux*j*2.5+L.uy*(j&1?.9:-.9),L.y-L.uy*j*2.5-L.ux*(j&1?.9:-.9),5.6,dt)}else{a.mv=1;this.step(a,3.2,dt,(q,n,bk)=>{const c=n.e.map(E=>E.a===n?E.b:E.a).filter(o=>o!==bk&&!o.exit&&(!hid||hypot(o.x-N.foc[0],o.y-N.foc[1])<52));return c[floor(R()*c.length)]})}}}},
 // ---- contraerea: guarda sempre in alto ----
 flak(t,dt,own){const N=this.nw,R=Math.random,F=this.e.F;for(const a of N.aa){const want=a.i<N.na&&!own;if(a.st===5){a.tt-=dt;if(R()<dt*5)this.puff(a.x,a.y,this.zAt(a.x,a.y)+3,R()<.4?'fuoco':'nero',0,0,5,.7);if(a.tt<0){a.st=0;a.on=0;a.grow=0}continue}if(!want){a.on=0;a.grow=0;continue}if(!a.on){if(!N.first&&R()>dt*.5)continue;a.on=1;a.hp=1;this.spawn(a,F+.07,F+.34);if(this.e.flesh<.015&&!this.act_)for(let k=0;k<12&&hypot(a.x-N.foc[0],a.y-N.foc[1])>50;k++)this.spawn(a,F+.05,9);a.grow=N.first?1:0;a.ba=atan2(a.uy,a.ux)}a.grow=min(1,a.grow+dt);
   const c=this.arAt(a.x,a.y);if(F>c){if((a.fcd=(a.fcd||0)-dt)<0){a.fcd=.5;this.hurt(a,.5)}if(a.st===5)continue}if(this.e.flesh>.015||this.act_)this.seek(a,F+.11+a.h*.1,2.6,dt,.03);const bd=atan2(a.uy,a.ux);a.ba+=atan2(sin(bd-a.ba),cos(bd-a.ba))*min(1,dt*2);
   if((a.tc=(a.tc||0)-dt)<0){a.tc=.5;a.tg=null;let bd_=72;if(N.dr&&N.dr.g>.6&&hypot(N.dr.x-a.x,N.dr.y-a.y)<90)a.tg=N.dr;if(!a.tg||a.i&1)for(const u of this.crea)if(N.u&&alive(u)&&u.air>6){const d=hypot(u.x-a.x,u.y-a.y);if(d<bd_){bd_=d;a.tg=u}}}
   const b=a.tg&&(a.tg===N.dr||alive(a.tg))?a.tg:null,w=b?atan2(b.y-a.y,b.x-a.x):a.h*6+sin(t*.35+a.i*2)*1.6,d=atan2(sin(w-a.ta),cos(w-a.ta));a.ta+=clamp(d,-dt*2.2,dt*2.2);
   if(b&&abs(d)<.35&&(a.cd=(a.cd??R())-dt)<0){a.burst=(a.burst||8)-1;a.cd=a.burst>0?.085:.9+R()*.9;if(a.burst<=0)a.burst=6+floor(R()*6);const z=this.zAt(a.x,a.y)+6.5,s=this.fire({x:a.x+cos(a.ta)*2.4,y:a.y+sin(a.ta)*2.4},z,b,7,.1,{sp:6});if(s)s.tz+=(R()-.5)*5;a.fire=t+.06}}},
 // ---- lo sciame, caste per caste ----
 troop(t,dt,q){const{o,own,war,G0,F0,first,P}=q,N=this.nw,e=this.e,R=Math.random,hid=e.flesh<.015&&!this.act_&&!own&&e.coex<.5,nl=hid&&this.nm?[...this.nm.values()]:[],fr=o==='assalta'||o==='divora'||!o&&war||o==='assedia';
  const near=(x,y,r)=>{let b=[x,y];for(let k=0;k<14;k++){const a=R()*TAU,d=r*(.55+R()*.5),X=x+cos(a)*d,Y=y+sin(a)*d;if(this.open(X,Y)){b=[X,Y];if(!this.crea.some(c=>c.on&&c.T&&hypot(c.T[0]-X,c.T[1]-Y)<7))break}}return b};
  const T=a=>{const c=a.caste;if(nl.length){const n=nl[a.i%nl.length];if(FLY[c]){const w=R()*TAU;return[n.x+cos(w)*(9+R()*20),n.y+sin(w)*(9+R()*20)]}return near(n.x,n.y,n.r+17+(a.i%3)*5)}
   if(FLY[c]){const w=R()*TAU,r=10+R()*(own?60:26),k=fr?-13:0;return[P[0]+G0[0]*k+cos(w)*r,P[1]+G0[1]*k+sin(w)*r]}
   if(fr&&!own&&e.coex<.5)switch(c){case'corazza':case'f_guscio':return this.goal(a,F0+.035,F0+.1,38);case'colosso':case'f_mole':return this.goal(a,F0+.01,F0+.08,38);case'supporto':return this.goal(a,F0-.085,F0-.03,36);case'sputatore':case'f_veleno':return this.goal(a,F0-.07,F0-.015,36);case'infiltra':case'f_scavo':return this.goal(a,F0+.02,F0+.16,42);case'assalto':case'f_branco':return this.goal(a,F0+.004,F0+.08,40)}return q.T(a)};
  const reach={assalto:12,corazza:11,infiltra:10,supporto:26,volatore:17,sputatore:50,colosso:15,regina:16,leviatano:20,f_branco:12,f_ali:17,f_mole:15,f_guscio:11,f_veleno:38,f_scavo:12},hit={assalto:.34,corazza:.28,infiltra:.3,volatore:.34,colosso:.7,regina:.6,leviatano:.8,f_branco:.32,f_ali:.32,f_mole:.7,f_guscio:.3,f_scavo:.5};
  for(const a of this.crea){const c=N.list[a.i];
   if(!a.on){if(!c||!(N.first||first||!(a.rt>t)&&R()<dt*2.4))continue;a.caste=c;a.on=1;a.st=0;a.hp=1;a.stg=0;a.im=null;a.sink=0;a.hit=0;a.cd=R();a.tt=R()*2;a.wk=a.h*6;a.T=null;a.ux=-G0[0];a.uy=-G0[1];a.air=0;let n=null;if(!N.first&&!first&&!(a.rt>0))for(const m of(this.nm||new Map()).values())if(m.q.unit===c&&(!n||m.bo>n.bo))n=m;
     if(n){a.x=n.x;a.y=n.y;a.cz=this.zAt(n.x,n.y)+2;a.grow=.05;a.born=1.5;a.hold=0;a.T=near(n.x,n.y,n.r+6);n.bo=0;this.hatch(n)}
     else{a.T=T(a);const f=first||N.first,p=f?a.T:[a.T[0]+G0[0]*13,a.T[1]+G0[1]*13];a.x=p[0];a.y=p[1];a.cz=this.zAt(a.x,a.y);a.hold=f?1:0;a.grow=f?1:0;a.born=0;a.tt=f?R()*2:0}a.rt=0;continue}
   if(a.st===3){a.tt-=dt;a.grow=max(0,a.tt/1.1);if(R()<dt*10)this.puff(a.x+(R()-.5)*4,a.y+(R()-.5)*4,a.cz+3,'sangue',(R()-.5)*8,(R()-.5)*8,5);if(a.tt<=0){a.on=0;a.grow=0;a.st=0}continue}
   if(c!==a.caste){a.grow-=dt*1.3;if(a.grow<=0){a.grow=0;a.on=0}continue}
   if(a.sink){a.grow-=dt*1.4;if(a.grow<=0){a.grow=0;a.sink=0;a.T=T(a);a.x=a.T[0];a.y=a.T[1];a.cz=this.zAt(a.x,a.y);a.hold=1;a.tt=1+R()*2}}else a.grow=min(1,a.grow+dt*(a.born>0?.7:1.2));if(a.born>0){a.born-=dt;if(a.born>.9)continue}
   const fly=FLY[a.caste],dig=a.caste==='f_scavo',zt=this.zAt(a.x,a.y),air=fly?max(15,zt+9-this.bzAt(a))+sin(t*1.7+a.ph*5)*1.6:0;a.air=fly?(a.air||0)+(air-(a.air||0))*min(1,dt*1.6):0;a.cz+=((fly?0:zt)-a.cz)*min(1,dt*7);a.z_=a.cz+(a.air||0);a.hp=min(1,(a.hp??1)+dt*.012);
   if(a.stg>t&&(UTOUGH[a.caste]||1)<3){a.hit=0;continue}if(!a.T)a.T=T(a);
   // combattimento proprio
   if(dig){const w=a.hold||a.hit?0:1;if(a.bur>.5&&!w){for(let k=0;k<9;k++){const q=R()*TAU;this.puff(a.x+cos(q)*2,a.y+sin(q)*2,zt+1,'polvere',cos(q)*8,sin(q)*8,5+R()*6,1)}this.chunk(a.x,a.y,zt+1,K.RUB,5)}a.bur=clamp((a.bur||0)+(w?dt*2.5:-dt*4));if(a.bur>.5){if(R()<dt*12)this.puff(a.x,a.y,zt+.5,'polvere',(R()-.5)*5,(R()-.5)*5,2,.7);if((a.mt=(a.mt||0)-dt)<0){a.mt=.22;this.puddle(a.x,a.y,'terra',2.6,5)}}}
   const at=N.cq&&c!=='supporto';if(at&&(a.tc=(a.tc||0)-dt)<0){a.tc=.45+R()*.3;const r=reach[a.caste]||12;if(SPIT[a.caste]){let b=null,bs=0;for(let k=0;k<9;k++){const v=N.foe[floor(R()*N.foe.length)];if(!v||!alive(v))continue;const d=hypot(v.x-a.x,v.y-a.y);if(d>r||d<9)continue;let m=1;for(const w of N.foe)if(w!==v&&abs(w.x-v.x)<8&&abs(w.y-v.y)<8)m++;if(m>bs){bs=m;b=v}}a.tg=b}else a.tg=this.pickT(N.foe,a.x,a.y,r*1.9,fly?b=>b.k==='aa'?.5:1:BIG[a.caste]?b=>b.k==='tank'||b.k==='aa'?.6:1:null)}
   const b=at&&a.tg&&alive(a.tg)?a.tg:null;
   if(b){const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1,r=reach[a.caste]||12;a.ux=dx/d;a.uy=dy/d;if(d>r*.62&&!SPIT[a.caste]){const v=(fly?15:a.caste==='f_mole'?17:a.caste==='f_branco'?16:a.caste==='f_guscio'||a.caste==='corazza'||a.caste==='colosso'?6:12)*dt/d;if(a.caste==='f_mole'&&R()<dt*14)this.puff(a.x,a.y,a.cz+1,'polvere',-a.ux*5,-a.uy*5,2,1.1);const nx=a.x+dx*v,ny=a.y+dy*v;if(fly||dig||this.open(nx,ny)||a.caste==='f_mole'&&this.ram(nx,ny)){a.x=nx;a.y=ny;a.wk+=d*v*.5;a.hold=0}else a.tg=null}else a.hold=1;a.hit=1;
     if(a.hold&&(a.cd-=dt)<0){if(SPIT[a.caste]){a.cd=2+R()*1.2;this.fire(a,a.cz+(a.caste==='f_veleno'?5:9),b,3,.62,{sp:3})}else{a.cd=fly?1.1+R()*.6:.55+R()*.5;a.lun=t+.22;if(BIG[a.caste]){this.area(a.x+a.ux*9,a.y+a.uy*9,8,hit[a.caste],1);this.puff(a.x+a.ux*9,a.y+a.uy*9,1,'polvere',0,0,3,1.6);a.cd+=.8}else this.hurt(b,hit[a.caste]||.3,a.ux,a.uy)}}
     a.dv=fly?clamp((a.dv||0)+(d<r?dt*2:-dt*2)):0;continue}
   a.dv=max(0,(a.dv||0)-dt*2);
   if(a.caste==='supporto'&&(a.cd-=dt)<0){a.cd=.5;let w=null,wh=.94;for(const u of N.us)if(u!==a&&alive(u)&&(u.hp??1)<wh&&hypot(u.x-a.x,u.y-a.y)<34){wh=u.hp;w=u}a.he=w;if(w){w.hp=min(1,w.hp+.11);a.hu=t+.55;for(let k=0;k<2;k++)this.puff(w.x+(R()-.5)*4,w.y+(R()-.5)*4,(w.z_??this.zAt(w.x,w.y))+4,'cura',0,0,4)}}
   const dx=a.T[0]-a.x,dy=a.T[1]-a.y,d=hypot(dx,dy);a.hit=0;
   if(a.hold&&!fly){a.tt-=dt;if(!own&&e.coex<.5&&!hid){const g=this.grad(a.x,a.y,6);a.ux=-g[0];a.uy=-g[1]}if(o==='divora'&&R()<dt*5)this.puff(a.x+a.ux*5,a.y+a.uy*5,a.cz+2.5,'sangue',(R()-.5)*9,(R()-.5)*9,6);if(a.tt<=0){if(a.caste==='infiltra'&&o==='infiltra'&&R()<.5)a.sink=1;else{a.T=T(a);a.hold=0}}}
   else if(d<1.4){a.hold=1;a.tt=hid?4+R()*6:1.5+R()*3.5;if(fly){a.hold=0;a.T=T(a)}}
   else{const v=min(d,(fly?9.5:hid?3:q.sp)*(.8+a.h*.4)*(a.hp<.45?.6:1)*dt)/d;a.x+=dx*v;a.y+=dy*v;const k=min(1,dt*(fly?2.4:9));a.ux+=(dx/d-a.ux)*k;a.uy+=(dy/d-a.uy)*k;a.wk=(a.wk||0)+d*v*.5;a.hold=0}
   if(!own&&!hid&&R()<dt*1.5){const s=this.near(this.civ,a.x,a.y,16,30);if(s)s.scare=t+4}}},
 bzAt(a){return a.cz||0},
 hatch(n){const R=Math.random;n.pul=1;n.hat=this.t;for(let k=0;k<16;k++){const a=R()*TAU;this.puff(n.x,n.y,this.zAt(n.x,n.y)+7,'sangue',cos(a)*9,sin(a)*9,9+R()*8)}this.chunk(n.x,n.y,this.zAt(n.x,n.y)+7,K.MEMB,6);this.puddle(n.x,n.y,'carne',n.r+3,5)},
 nestLife(t,dt){const N=this.nw,R=Math.random;if(!this.nm)return;for(const n of this.nm.values()){const z=this.zAt(n.x,n.y);if(n.act>.6)this.lt(n.x,n.y,z+2,n.r*1.6,n.g*(.05+.04*sin(t*2.6+n.ph)+.07*n.pul));if(n.q.state==='ferito'){if(R()<dt*4)this.puff(n.x+(R()-.5)*n.r,n.y+(R()-.5)*n.r,z+5,'sangue',(R()-.5)*9,(R()-.5)*9,7);if(R()<dt*1.6)this.puff(n.x+(R()-.5)*n.r,n.y+(R()-.5)*n.r,z+6,'nero',0,0,4,.8)}else if(n.q.state!=='fame'&&R()<dt*.8)this.puff(n.x,n.y,z+12,'vapore',0,0,3,.5);
    if(n.bo>0&&(n.bo-=dt)<=0){n.bo=0;this.hatch(n);if(N.bir.length<4&&n.q.unit){const a=R()*TAU;let T=[n.x+cos(a)*(n.r+14),n.y+sin(a)*(n.r+14)];for(let k=0;k<12;k++){const w=R()*TAU,X=n.x+cos(w)*(n.r+12),Y=n.y+sin(w)*(n.r+12);if(this.open(X,Y)){T=[X,Y];break}}N.bir.push({k:'crea',caste:n.q.unit,x:n.x,y:n.y,T,t:0,ph:n.ph,hp:1,cz:z,air:0,wk:0,ux:1,uy:0,on:1,st:0,grow:.05,bb:1})}}}
  for(let k=N.bir.length-1;k>=0;k--){const a=N.bir[k];a.t+=dt;if(a.t>4.6){N.bir.splice(k,1);continue}a.grow=a.t<1.2?ease(a.t/1.2):clamp((4.6-a.t)/.8);if(a.t>.9){const dx=a.T[0]-a.x,dy=a.T[1]-a.y,d=hypot(dx,dy)||1;if(d>.5){const v=min(d,5.5*dt)/d;a.x+=dx*v;a.y+=dy*v;a.ux=dx/d;a.uy=dy/d;a.wk+=d*v*.5}}a.cz+=(this.zAt(a.x,a.y)-a.cz)*min(1,dt*6);if(FLY[a.caste])a.air=max(0,a.t-1)*6}},
 // ---- drago: un otto largo sopra i tetti ----
 dragonStep(t,dt){const N=this.nw,D=this.st.dragon,R=Math.random;let d=N.dr;if(!D&&!d)return;if(D&&!d)d=N.dr={k:'drago',g:N.first?1:0,w:hash(this.seed,8,8)*6,x:HW,y:HW,ux:1,uy:0,cd:1,hp:1};if(D)d.q=D;d.g=clamp(d.g+(D?dt*.3:-dt*.3));if(d.g<=0&&!D){N.dr=null;return}d.w+=dt*.27;const c=N.foc,o=1+(1-ease(d.g))*3.4,x=c[0]+sin(d.w)*44*o,y=c[1]+sin(d.w*2)*21*o,vx=cos(d.w)*44,vy=cos(d.w*2)*42,l=hypot(vx,vy)||1;d.cx??=c[0];d.cy??=c[1];d.cx+=(c[0]-d.cx)*min(1,dt*.3);d.cy+=(c[1]-d.cy)*min(1,dt*.3);d.x=x-c[0]+d.cx;d.y=y-c[1]+d.cy;d.ux=vx/l;d.uy=vy/l;d.z=36+sin(t*.9)*2.5;d.z_=d.z;
  if(d.g>.7&&!this.e.rasa&&(d.cd-=dt)<0){if(d.q.carico==='carne'){d.cd=.8+R()*1.1;const s=this.fire({x:d.x-d.ux*3,y:d.y-d.uy*3},d.z-3,{x:d.x+d.ux*6+(R()-.5)*14,y:d.y+d.uy*6+(R()-.5)*14,k:'x'},6,0);if(s)s.tz=this.zAt(s.tx,s.ty)+.5}else{d.cd=.05;for(let k=0;k<2;k++)this.puff(d.x+(R()-.5)*14,d.y+(R()-.5)*14,d.z-3,'spora',(R()-.5)*3,(R()-.5)*3,-8-R()*3,1)}}},
});
// ---------- disegno della terza ondata ----------
const aam=()=>VX.aa||(VX.aa=vox(15,9,5,.5,(x,y,z,v,u)=>{if(v>.6)return z<2?(x%3===1?K.METAL:K.DARK):0;if(z<3)return K.MIL;if(z===3)return u>.15&&u<.85?(hypot(x-6,y-4)<2.6?K.HAZ:K.PAINT):0;return 0}),VX.flip=VX.car.map(m=>{const a=new Uint16Array(m.a.length),n=m.l*m.w,H=a.length/n;for(let z=0;z<m.h;z++)a.set(m.a.subarray(z*n,z*n+n),(m.h-1-z)*n);return{...m,a}}),VX.aa);
// macchia a terra dal bordo irregolare
const blotch=(x,y,z,r,m,lv,k,s=0)=>{pj(x,y,z);const Q=r*PP,E=Q*ST,cx=SX,cy=SY;for(let j=max(0,ceil(cy-E));j<=min(h_-1,cy+E);j++)for(let i=max(0,ceil(cx-Q));i<=min(w_-1,cx+Q);i++){const u=(i-cx)/Q,v=(j-cy)/E,d=sqrt(u*u+v*v);if(d>1)continue;const p=j*w_+i;if(Zb[p]>z+2||Zb[p]<z-3)continue;const a=atan2(v,u),n=NT[((a*14+s*9|0)&255)<<8|((s*31|0)&255)],q=WL[((j*3/PP+s*17|0)&255)<<8|(i*3/PP-(TK>>1)&255)];if(d>(.58+.42*n)*k)continue;const L=lv+LO+q*.8+(1-d)*.7+BAYER[(j&3)<<2|i&3]*.7;O[p]=LU[m<<6|(EMI[m]?0:TN<<3)|(L<0?0:L>7?7:L|0)]}};
Object.assign(CityView.prototype,{
 visP(m){return SX>-m&&SY>-m&&SX<w_+m&&SY<h_+m},
 // nidi e macchie: sotto la folla
 ground(t){const N=this.nw;aam();for(const q of N.pud){const z=this.zAt(q.x,q.y);pj(q.x,q.y,z);if(!this.visP(q.r*PP+4))continue;light(q.x,q.y);const k=min(1,q.t/q.T*2.2)*min(1,(q.T-q.t)*9+.3);if(q.k==='acido'){blotch(q.x,q.y,z,q.r,K.ACID,1.6,k,q.x)}else if(q.k==='terra')blotch(q.x,q.y,z,q.r,K.RUB,1.2,k,q.x);else blotch(q.x,q.y,z,q.r,K.FLESH,.6,k,q.x)}
  if(this.nm)for(const n of this.nm.values()){if(n.g<=.02)continue;const g=ease(n.g),z=this.zAt(n.x,n.y);pj(n.x,n.y,z);n.sx=SX;n.sy=SY;n.vz=0;if(!this.visP(34*PP))continue;n.vz=1;const sad=1-n.act,be=.5+.5*sin(t*2.6+n.ph);light(n.x,n.y);const lo=LO+.25-sad*1.1;LO=lo;blotch(n.x,n.y,z,(n.r+8)*g,K.FLESH,.9,1,n.i+2);
    // radici: strisciano nelle strade attorno
    for(let k=0;k<8;k++){const a=k/8*TAU+hash(n.i,k,3)*.6,L=(n.r+7+hash(n.i,k,4)*10)*g,a2=a+(hash(n.i,k,5)-.5)*1.3,x1=n.x+cos(a)*L*.55,y1=n.y+sin(a)*L*.55,x2=n.x+cos(a2)*L,y2=n.y+sin(a2)*L,w=(1.15+hash(n.i,k,6)*.7)*(1-.25*sad);LO=lo+(n.act>.5?max(0,sin(t*2.6+n.ph-k*.8))*.5:0);tube(n.x+cos(a)*n.r*.5,n.y+sin(a)*n.r*.5,z+1.2,x1,y1,this.zAt(x1,y1)*.3+z*.7+.9,x2,y2,z+.1,w,.3,k%3?K.FLESH:K.MEMB,-.1)}
    LO=lo;this.nestBody(n,t,z,g,be)}
  this.buildDraw(t);if(N.dep&&N.np){const d=N.dep,z=this.zAt(d.x,d.y);pj(d.x,d.y,z);if(this.visP(12*PP)){light(d.x,d.y);blotch(d.x,d.y,z,7,K.FLESH,.9,1,3);for(let k=0;k<7;k++){const a=k*2.4,q=k?2.1:0;ball(d.x+cos(a)*q,d.y+sin(a)*q,z+(k?.8:2.2),k?1.5:2.1,k%3?K.FLESH:K.MEMB,.2)}}}},
 nestBody(n,t,z,g,be){const q=n.q,u=caste_(q.unit),sx=n.sx,sy=n.sy,H=max(30,(n.r*1.8+20)*PP);if(typeof drawSpawner==='function'&&typeof Buf!=='undefined'){n.un=q.unit;this.jobs.push({o:n,ev:n.act>.5?.26:.9,f:()=>{const b=this.bounds(spawnerBounds,q.unit)||{x0:-80,y0:-120,x1:80,y1:12};n.im&&n.ut!==q.unit&&(n.im=null);n.ut=q.unit;this.sheet(n,b,min(H,h_*.55),0,t,P=>drawSpawner(P,q.unit,t+n.ph,{hp:n.hp,fed:q.fed??(q.state==='fame'?0:1),stage:clamp(q.p??0),strain:typeof strain==='number'?strain:0,lod:2}))}})
    if(n.im){halo(sx,sy-2,n.iw*.42,n.iw*.2,z);this.stamp(n,sx,sy+n.r*PP*.3,z,0,g,10,n.hp<.7?(1-n.hp)*.5:0,n.act<.5?1:0);if(q.state==='fame')return;if(n.pul>.05)this.ring(n.x,n.y,z+.5,n.r+(1-n.pul)*9,.8,120*n.pul,40*n.pul,34*n.pul);return}}
  // bozzolo di riserva: un uovo fra costole d'osso, pieno quanto manca alla nascita
  const p=clamp(q.p??.4),w=n.act>.5?1+.06*be:.84,r=n.r*.74*g*w,lo=LO,dx=-FX_,dy=-FY_;ball(n.x,n.y,z+r*.9,r,K.MEMB,-.2,1.25);ball(n.x+dx*r*.45,n.y+dy*r*.45,z+r*.9,r*(.45+.3*p),n.act>.5?K.EGG:K.GUM,n.act>.5?.3+be*.6:-.6,1.2,.4);
  for(let k=0;k<7;k++){const a=k/7*TAU+.3,c=cos(a),s=sin(a);tube(n.x+c*r*1.5,n.y+s*r*1.5,z,n.x+c*r*1.45,n.y+s*r*1.45,z+r*1.5,n.x+c*r*.3,n.y+s*r*.3,z+r*(2.5+.2*(k&1)),.75*g,.25,k&1?K.BONE:K.FLESH,0)}LO=lo;if(n.act>.5&&p>.5)ball(n.x+dx*r*.9+RX_*r*.15*sin(t*3),n.y+dy*r*.9+RY_*r*.15*sin(t*3),z+r*.8,r*.22,K.GUM,.6)},
 // ---- persone ----
 people(t,dt,fig,hp,vis){const N=this.nw,fr=(a,s)=>floor(t*s+a.ph)&3,ph=max(hp,7);
  for(const h of N.hot){const c=h.car;if(!c||!c.on)continue;const z=this.zAt(c.x,c.y);pj(c.x,c.y,z);c.sx=SX;c.sy=SY;c.vz=0;if(!vis(10*PP))continue;c.vz=1;light(c.x,c.y);const f=c.f,sh=f<=0&&c.t<2?sin(t*22)*.07:0,hop=sin(clamp(f)*PI)*3.2,M_=VX.car[c.m];shadow(SX,SY+.5,M_.r*PP*.95,M_.r*PP*.5,z);if(f>=1)LO-=.9;voxd(f>.5?VX.flip[c.m]:M_,c.x,c.y,z+.3+hop,c.a+sh+f*.7,1,1.02)}
  for(const a of N.por)if(a.on){const g=a.grow;a.grow=g*a.fd;fig(a,a.ld?18:19,fr(a,a.ld?4.5:6.5),ph+1);a.grow=g}
  for(const a of N.rio)if(a.on){const r=a.i%3===0?16:a.i%3===1?17:a.i%2?1:0;if(fig(a,r,a.mv?fr(a,11):fr(a,3.4+a.h*2),ph)&&r===16&&a.st!==3){const q=(t*12+a.i|0)&1;this.flash(a.x+RX_*1.1*a.f,a.y+RY_*1.1*a.f,this.zAt(a.x,a.y)+ph/PC_*1.02,.42+q*.16)}}
  for(const a of N.pol)if(a.on){fig(a,21,a.mv?fr(a,7):0,ph);if(a.fire>t)this.flash(a.x+a.ux*3,a.y+a.uy*3,this.zAt(a.x,a.y)+3.4,.9)}
  this.berDraw(t,fig,ph);this.wildDraw(t);
  for(const a of N.osp)if(a.on&&fig(a,20,a.mv?fr(a,8):0,ph+1)&&a.fire>t&&a.st!==3)this.flash(a.x+a.ux*3.2,a.y+a.uy*3.2,this.zAt(a.x,a.y)+3.4,.9,K.ACID);
  for(const a of N.aa)if(a.on){const z=this.zAt(a.x,a.y);pj(a.x,a.y,z);a.sx=SX;a.sy=SY;a.vz=0;if(!vis(14*PP))continue;a.vz=1;light(a.x,a.y);shadow(SX+PP*.6,SY+.5,4.6*PP,3*PP,z);if(a.st===5)LO-=2.6;if(a.stg>t)LO+=.8;voxd(aam(),a.x,a.y,z+.2,a.ba||0,1,1.05*a.grow+.01);if(a.st===5)continue;const c=cos(a.ta),s=sin(a.ta),re=a.fire>t?.7:0;ball(a.x,a.y,z+3,1.5,K.MIL,.2,1,0);for(const k of[-1,1]){const X=a.x-s*k*1.1,Y=a.y+c*k*1.1;tube(X,Y,z+3,X+c*(1.6-re),Y+s*(1.6-re),z+6.2-re,X+c*(3.4-re),Y+s*(3.4-re),z+9.6-re,.42,.3,K.METAL,.9)}if(a.fire>t)this.flash(a.x+c*3.6,a.y+s*3.6,z+10,1.5);if(PP>1.6)tube(a.x-c*2.4,a.y-s*2.4,z+2,a.x-c*2.4,a.y-s*2.4,z+4.5,a.x-c*2.6-s,a.y-s*2.6+c,z+5.6,.25,.7,K.COLD,-.5)}},
 // ---- fotogrammi dello sciame, condivisi fra chi è della stessa casta ----
 frame_(c,pose,i,hpx,t){const N=this.nw,key=c+pose+i;let f=N.fr.get(key);if(!f){f={im:null,k:'',sep:1};N.fr.set(key,f)}const k=(this.mov&&f.im?f.hx:hpx)+'|'+(this.night*4|0)+'|'+this.bk_;if(f.k!==k&&!(f.im&&this.mov)&&!f.qd){f.qd=1;this.jobs.push({o:f,ev:f.im?.6:.02,f:()=>{f.qd=0;f.k=k;f.hx=hpx;f.ik='';const cb=caste_(c),wk=pose==='w'?i/6*TAU:undefined,hit=pose==='a'?[.15,.6,1,.7][i]:0;
    if(c.slice(0,2)==='f_'&&typeof drawFauna==='function'){const m=this.mutOf(c);this.sheet(f,this.boxOf('fauna',m),this.fitH('fauna',m,hpx),0,t,(P,s)=>drawFauna(P,m,pose==='w'?i*.17:3.1+i*.16,{infetto:1,walk:wk,hit,lod:s<.46?2:1,strain:typeof strain==='number'?strain:0,hp:1}));return}
    const bd=this.builds[c]||this.builds[cb]||{},wide=cb==='volatore'||cb==='sputatore'||cb==='colosso'||cb==='leviatano'||cb==='regina',BB=wide&&typeof creatureBounds==='function'?creatureBounds(cb,bd):{x0:-80,y0:-112,x1:92,y1:8},per=FLY[c]?.873:1.1;this.sheet(f,BB,wide?min(round(hpx*(BB.y1-BB.y0)/(cb==='volatore'?118:126)),h_*.6):hpx,0,t,(P,s)=>drawCreature(P,cb,bd,pose==='w'?i/6*per:3.1+i*.16,{walk:wk,look:0,hit,lod:s<.46?2:1,stage:this.st.stage}))}})}
  if(f.im)return f;for(let q=0;q<6;q++){const g=N.fr.get(c+pose+q)||N.fr.get(c+'w'+q);if(g&&g.im)return g}return N.fr.get(c+'i0')?.im?N.fr.get(c+'i0'):null},
 troopDraw(t,own){const N=this.nw,V=[],dc=typeof drawCreature==='function'&&typeof Buf!=='undefined';if(!dc)return;const nc=N.list.reduce((n,c)=>n+(c?1:0),0),hp=clamp((nc>12?9.2:nc>5?10:this.nm&&this.nm.size?10:12.5)*PP,18,110);if(!(this.bkn=(this.bkn||0)-1>0?this.bkn-1:0)){this.bkn=40;this.bk_=JSON.stringify(this.builds).length+(typeof strain==='number'?strain*1000:0)+JSON.stringify(this.builds).split('').reduce((h,c)=>h*31+c.charCodeAt(0)|0,0)}
  for(const l of[this.crea,N.bir])for(const a of l){if(!a.on||a.grow<=.02)continue;const up=a.air?a.air*(1-.45*(a.dv||0)*(.5+.5*sin(t*5+a.ph*4))):0;let x=a.x,y=a.y;if(a.lun>t){const k=sin((a.lun-t)/.22*PI)*2.2;x+=a.ux*k;y+=a.uy*k}pj(x,y,a.cz);a.gx=SX;a.gy=SY;const sx=SX,sy=SY;a.up=up;a.sx=sx;a.sy=sy-up*PC_;a.vz=0;if(sx<-40*PP||sx>w_+40*PP||a.sy<-9||a.sy>h_+40*PP)continue;a.vz=1;V.push(a)}
  V.sort((a,b)=>(a.up>4?1:0)-(b.up>4?1:0));
  for(const a of V){if(a.bur>.5){this.mound(a,t);continue}const c=a.caste,mv=!a.hold||a.bb,pose=FLY[c]?'w':a.hit&&!mv?'a':mv?'w':'i',i=pose==='w'?(FLY[c]?floor(t*6/(c==='volatore'?.873:1.05)+a.ph*6)%6:((floor((a.wk||0)/TAU*6)%6)+6)%6):(q=>q>3?6-q:q)(floor(t*(pose==='a'?9:5)+a.ph*6)%6),f=this.frame_(c,pose,i,round(FSZ[c]?hp*FSZ[c]*.13:hp*(USIZE[c]||1.7)),t),v=a.ux*RX_+a.uy*RY_,fl=v<-.08?1:v>.08?0:a.fl||0;a.fl=fl;if(!f)continue;const r=hp*.5*a.grow*(c==='colosso'?1.35:c==='infiltra'?.8:1);light(a.x,a.y);let sx=a.sx,sy=a.sy;const hu=a.stg>t;if(hu){sx+=sin(t*52+a.ph)*1.7;sy+=abs(sin(t*40))*.8}
   if(a.up>4){pj(a.x+a.up*.42,a.y+a.up*.15,this.zAt(a.x+a.up*.42,a.y+a.up*.15));const gx=SX,gy=SY;this.shade_(gx,gy,r*1.5,r*.55,.9);this.stamp(f,sx,sy,a.cz+a.up,fl,a.grow,9,(1-(a.hp??1)),0,a.hot>t)}
   else{if(this.e.F>this.arAt(a.x,a.y)){halo(sx,sy-r*.35,r*1.75,r*1.1,a.cz)};shadow(sx+r*.12,sy-1,r*1.1,r*.38,a.cz);this.stamp(f,sx,sy,a.cz+a.up,fl,a.st===3?max(.12,a.grow):a.grow,5,(1-(a.hp??1)),0,a.hot>t)}
   if(a.hu>t&&a.he&&alive(a.he)){const b=a.he,bz=(b.z_??this.zAt(b.x,b.y))+4,w=sin(t*8)*2;for(let k=1;k<9;k++){const u=k/9;ball(lerp(a.x,b.x,u)+sin(u*9+t*9)*.5,lerp(a.y,b.y,u),lerp(a.cz+8,bz,u)+sin(u*PI)*(5+w),.42,K.EGG,.8+sin(u*9-t*14),1,0)}}
   if((a.hp??1)<.5&&a.st!==3&&Math.random()<this.dt*5)this.puff(a.x,a.y,a.cz+a.up+4,'sangue',0,0,2)}},
 // ombra che passa anche sui tetti
 shade_(cx,cy,rx,ry,k){for(let j=max(0,ceil(cy-ry));j<=min(h_-1,cy+ry);j++)for(let i=max(0,ceil(cx-rx));i<=min(w_-1,cx+rx);i++){const u=(i-cx)/rx,v=(j-cy)/ry,d=u*u+v*v;if(d<1&&(1-d)*1.7*k>BAYER[(j&3)<<2|i&3]+.5)dark(j*w_+i)}},
 // ---- cielo: il drago, sopra ogni altra cosa ----
 sky(t,dt){const N=this.nw,d=N.dr;if(d&&d.g>0){const z0=this.zAt(HW,HW),fl=.5+.5*sin(t*4.2),sx0=d.x+d.z*.42,sy0=d.y+d.z*.15;pj(sx0,sy0,2);const gx=SX,gy=SY;if(SX>-60*PP&&SY>-60*PP&&SX<w_+60*PP&&SY<h_+60*PP){const wx=(-d.uy*RX_+d.ux*RY_),wy=-(-d.uy*FX_+d.ux*FY_)*ST,bx=d.ux*RX_+d.uy*RY_,by=-(d.ux*FX_+d.uy*FY_)*ST,S=15*PP,W=S*(.75+.35*fl),n=1/(bx*wy-by*wx||1e-3),E=S*1.5,e2=S*1.3;for(let j=max(0,ceil(gy-e2));j<=min(h_-1,gy+e2);j++)for(let i=max(0,ceil(gx-E));i<=min(w_-1,gx+E);i++){const X=i-gx,Y=j-gy,a=(X*wy-Y*wx)*n/S,b=abs((bx*Y-by*X)*n/W);if(b>1||abs(a)>1.15)continue;const w=b<.14?1.1*(1-b*2):0,bo=abs(a)<w*(a<0?1:.85)*(1-(a<-.3?(b*6):0)),wi=a<.42-b*.34&&a>-.3-.12*abs(sin(b*9.5))+b*.16;if(bo||wi)dark(j*w_+i)}}
   pj(d.x,d.y,d.z);const sx=SX,sy=SY;d.sx=sx;d.sy=sy;d.vz=1;const H=clamp(40*PP,46,h_*.5);if(sx>-70*PP&&sx<w_+70*PP&&sy>-50*PP&&sy<h_+60*PP){const dd=typeof drawDragon==='function',n=8,i=floor(t*9)%n,I=i,F=N.df||(N.df=[]),f=F[I]||(F[I]={im:null}),k=(this.mov&&f.hx||round(H))+'|'+(this.night*3|0);if(f.k!==k&&!f.qd&&!(f.im&&this.mov)&&typeof Buf!=='undefined'){f.qd=1;this.jobs.push({o:f,ev:f.im?.5:.01,f:()=>{f.qd=0;f.k=k;f.hx=round(H);f.ik='';const tt=this.dper?I/n*this.dper:I*.1;if(dd){const b=this.bounds(dragonBounds,'volo')||{x0:-170,y0:-150,x1:170,y1:60};this.sheet(f,b,round(H),0,t,P=>drawDragon(P,tt,{pose:'volo',hp:d.q.hp??1,strain:typeof strain==='number'?strain:0,p:1,lod:2}))}else if(typeof drawCreature==='function'){const c=CASTES.volatore?'volatore':'leviatano';this.sheet(f,{x0:-110,y0:-122,x1:110,y1:10},round(H),0,t,P=>drawCreature(P,c,this.builds.volatore||{},tt,{walk:I/n*TAU,lod:1}))}f.cy=f.im?(f.ih*.5):0}})}
     const q=f.im?f:F.find(x=>x&&x.im);if(q){const ay=q.ay;q.ay=q.ih*.55;const ax=q.ax;q.ax=q.iw*.5;TN=0;this.stamp(q,sx,sy,d.z+30,d.ux*RX_+d.uy*RY_<0,1,40);q.ay=ay;q.ax=ax;d.iw=q.iw;d.ih=q.ih}}}
  this.work(t)},
 // un lavoro pesante per fotogramma, due se c'è tempo: prima chi non ha ancora un'immagine
 work(t){const J=this.jobs;if(!J.length)return;const now=typeof performance!=='undefined'?()=>performance.now():()=>0,a=now(),pr=j=>!j.o.im?1e6:(t-(j.o.imt||0))/j.ev,lim=this.mov||this.slow?0:1;J.sort((p,q)=>pr(q)-pr(p));let n=0;for(const j of J){const u=pr(j),miss=u>=1e6;if(n>=(miss?4:1)||u<1||n&&now()-a>3.2||n>=lim&&!miss){j.o.qd=0;continue}n++;this.heavy=0;const b_=now();try{j.f()}catch(er){j.o.qd=0;if(!this.warn5){this.warn5=1;console.warn('città: disegno non riuscito',er.message)}}if(globalThis.JT)JT.push([j.o.k==='nido'?'nido'+j.o.iw+'x'+j.o.ih:(j.o.k||'')+j.o.iw+'x'+j.o.ih,now()-b_])}J.length=0},
 drawShot(s,k,k0,t){const X=u=>lerp(s.x,s.tx,u),Y=u=>lerp(s.y,s.ty,u);if(s.k===4||s.k===7){const c=LU[(s.k===7?K.FIRE:s.foe?K.VISOR:K.ACID)<<6|(s.k===7?7:6)];k0=max(0,k-(s.k===7?.11:.3));lineZ(X(k0),Y(k0),lerp(s.z,s.tz,k0)+1,X(k),Y(k),lerp(s.z,s.tz,k)+1,c);return}
  const H=s.k===6?u=>lerp(s.z,s.tz,u*u):u=>lerp(s.z,s.tz,u)+sin(u*PI)*(s.k===3?17:7),z=H(k);TN=0;LO=this.lo0+.5;if(s.k===3){for(let q=3;q>=0;q--){const u=max(0,k-q*.05);ball(X(u),Y(u),H(u),1.5-q*.32,K.ACID,q?0:1.4,1,0)}pj(X(k),Y(k),this.zAt(X(k),Y(k)));shadow(SX,SY,1.6*PP,.8*PP,this.zAt(X(k),Y(k)))}
  else if(s.k===5){this.flash(X(k),Y(k),z,.75);if(Math.random()<.3)this.puff(X(k),Y(k),z,'scintilla',0,0,0)}
  else{for(let q=2;q>=0;q--){const u=max(0,k-q*.05);ball(X(u)+sin(q*2)*.5,Y(u),H(u),2.1-q*.5,q&1?K.MEMB:K.FLESH,.5,1,.6)}}},
 // brandelli, croci, cure, gocce d'acido: pochi pixel netti
 bit(p,u){const x=SX|0,y=SY|0,s=p.k==='pezzo'?max(1,round(p.s*PP*.62)):1,put=(i,j,c)=>{if(i<0||j<0||i>=w_||j>=h_)return;const q=j*w_+i;if(Zb[q]<p.z+3)O[q]=c};if(p.k==='pezzo'){if(u>.8&&(TK&1))return;for(let j=0;j<s;j++)for(let i=0;i<s;i++)put(x+i,y-j,LU[p.m<<6|(j===s-1?4:2)]);return}
  const c=LU[(p.k==='croce'?K.COLD:p.k==='cura'?K.EGG:K.ACID)<<6|(u<.5?6:4)];if(p.k==='acido'){put(x,y,c);if(PP>1.7)put(x+1,y,c);return}const r=PP>1.9?2:1;for(let k=-r;k<=r;k++){put(x+k,y,c);put(x,y+k,c)}if(p.k==='croce'&&r>1)for(let k=-1;k<2;k++){put(x+k,y,0xffffffff);put(x,y+k,0xffffffff)}},
 // ---- tocco: una frase, che cos'è e che cosa fa ----
 sayUnit(a){const c=a.caste,N=this.nw,sp=c.slice(0,2)==='f_'&&(this.st.wild||[]).find(w=>w&&(w.unit===c||w.mut===this.mutOf(c))),n=sp?sp.n+(/a$/.test(sp.n.split(' ')[0])?' infetta':' infetto'):UNOME[c]||c,e=this.e,hp=a.hp??1,w=hp<.4?' Perde pezzi, ma resta in piedi.':hp<.75?(c==='supporto'||c==='volatore'||c==='regina'||c==='f_ali'||sp&&/a$/.test(sp.n.split(' ')[0])?' È ferita.':' È ferito.'):'',own=e.own>.5,hid=e.flesh<.015&&!this.act_;let d;
  if(a.born>0||a.bb)d='appena uscito dal nido, si unisce allo Sciame';else if(own)d='fa la guardia alla città presa';else if(hid)d='aspetta vicino al nido, nascosto';else if(!N.cq)d=FLY[c]?'gira sopra i tetti e guarda':c==='supporto'?'segue lo Sciame e tiene viva la carne':'tiene il fronte dello Sciame';
  else d={assalto:a.hit?'fa a pezzi chi ha davanti':'corre verso la linea nemica',corazza:'sta davanti e prende i colpi per gli altri',infiltra:'passa dietro le linee e colpisce alle spalle',supporto:a.hu>this.t?'sta ricucendo un’altra unità':'resta dietro e cerca feriti da curare',volatore:a.tg?'si getta dall’alto sui soldati':'vola oltre le mura, lontano dalla contraerea',sputatore:'lancia acido che scoppia dove i nemici sono fitti',colosso:'schiaccia muri e mezzi',regina:'guida lo Sciame da vicino',leviatano:'copre la città con il corpo',f_branco:a.tg?'azzanna in branco chi resta isolato':'corre col branco lungo il fronte',f_ali:a.tg?'piomba dall’alto sui soldati':'vola oltre le mura, lontano dalla contraerea',f_mole:'carica a testa bassa e rompe i muri',f_guscio:'sta davanti e para i colpi',f_veleno:'sputa veleno dove i nemici sono fitti',f_scavo:a.bur>.5?'passa sotto le mura, scavando':'è uscito dal terreno e colpisce da sotto'}[c]||'combatte per lo Sciame';
  return{kind:'alieno',name:n,text:n+': '+d+'.'+w,caste:c}},
 sayFoe(b){const r=(n,t)=>({kind:'militare',name:n,text:n+': '+t}),N=this.nw,hp=b.hp??1,f=hp<.5?' È ferito.':'';if(b.k==='tank')return r('Blindato',b.st===5?'distrutto, brucia ancora.':'spara contro lo Sciame da lontano.'+(hp<.5?' Fuma.':''));if(b.k==='aa')return r('Contraerea',b.st===5?'distrutta. Il cielo è più libero.':b.tg?(b.tg===N.dr?'spara al drago.':'spara alle tue Membrane.'):'scruta il cielo. Colpisce solo chi vola.');if(b.k==='gun')return r('Artiglieria','bombarda da lontano e colpisce tutti quelli che stanno vicini.');if(b.k==='pol')return r('Agente','tiene gli scudi davanti ai rivoltosi. Crede siano solo cittadini.'+f);
  if(!N.bt)return null;return b.role===7?r('Medico militare','rimette in piedi i soldati feriti.'+f):b.role===6?r('Lanciafiamme','brucia chi si avvicina.'+f):r('Fante',(b.tg?'spara a ciò che vede arrivare.':'tiene la linea.')+f)},
 pick2(px,py,tr,_,bd0){const N=this.nw;if(!N)return null;const pp=this.V.ppu;let b=null,bd=(5+pp*1.5)**2;const see=(L,up,k=1)=>{for(const a of L)if(a.on&&a.vz){const dx=a.sx-px,dy=a.sy-up-py,d=(dx*dx+dy*dy)*k;if(d<bd){bd=d;b=a}}};const d=N.dr;if(d&&d.vz&&d.iw&&abs(px-d.sx)<d.iw*.36&&abs(py-d.sy)<d.ih*.34)return{top:1,r:{kind:'drago',name:'Drago parassita',text:'Drago parassita: vola sopra i tetti e lascia cadere '+(d.q.carico==='carne'?'carne, che nutre lo Sciame.':'spore, che infettano chi le respira.')}};
  see(N.bir,8,.3);see(N.por,3);see(N.rio,3);see(N.pol,3);see(N.osp,3);see(N.ber,4);see(N.wld||[],5,.3);see(N.aa,4,.2);see(this.tanks,4,.2);if(b){if(b.k==='crea')return{d:bd,r:this.sayUnit(b)};if(b.k==='tank'||b.k==='aa'||b.k==='pol')return{d:bd,r:this.sayFoe(b)};
   if(b.k==='por')return{d:bd,r:{kind:'portatore',name:'Portatore',text:b.ld?'Portatore: un infetto che porta biomassa '+(b.r&&b.r.n.q?'al nido.':'al mucchio: non c’è un nido da nutrire.'):'Portatore: torna a mani vuote a cercare altra biomassa.'}};
   if(b.k==='ber')return{d:bd,r:{kind:'alieno',name:'Berserk',text:'Berserk: un infetto fuori controllo, si getta sui soldati finché non cade. Dura poco.'}};if(b.k==='fauna')return{d:bd,r:this.sayWild(b)};
   if(b.k==='osp')return{d:bd,r:{kind:'alieno',name:'Ospite armato',text:'Ospite armato: reggimento di un pianeta già tuo, '+(N.bt?'combatte accanto allo Sciame.':'marcia in squadra e aspetta ordini.')}};
   return{d:bd,r:{kind:'rivolta',name:'Rivoltoso',text:b.hm&&b.hm.run?'Rivoltoso: corre col suo gruppo e rovescia le auto. Da fuori sembra rabbia umana.':'Rivoltoso: affronta la polizia e logora la guarnigione.'+(this.e.mil<2?' Nessuno sospetta di te.':'')}}}
  {const q=this.pick3(px,py,pp,b?bd:(5+pp*1.5)**2);if(q)return q}
  for(const g of this.G.guns)if(g.on&&N.f){pj_(this,g.x,g.y,this.zAt(g.x,g.y)+3);if(hypot(PX-px,PY-py)<5*pp)return{d:0,top:1,r:this.sayFoe({k:'gun'})}}
  for(const h of N.hot){const c=h.car;if(c&&c.vz&&hypot(c.sx-px,c.sy-3-py)<4*pp)return{d:0,top:1,r:{kind:'rivolta',name:'Auto rovesciata',text:c.f>=1?'Auto rovesciata: brucia in mezzo alla strada, la rivolta è qui.':'La stanno rovesciando per farne una barricata.'}}}
  if(this.nm)for(const n of this.nm.values())if(n.vz&&abs(px-n.sx)<n.r*pp*1.05&&py<n.sy+n.r*pp*.7&&py>n.sy-(n.im?n.ih*.85:n.r*2.2*pp)){const q=n.q,u={assalto:'Falciatori',corazza:'Portatori di guscio',infiltra:'Sussurranti',supporto:'Nutrici',volatore:'Membrane',sputatore:'Sputatori',colosso:'Colossi'}[q.unit]||'unità';return{d:0,top:0,r:{kind:'nido',name:'Nido di '+u,text:'Nido di '+u+': '+(q.state==='fame'?'ha fame, nessun portatore arriva. Dorme e non partorisce.':q.state==='ferito'?'è ferito e sanguina, ma cresce ancora.':(q.p||0)>.8?'sta per partorire.':'mangia ciò che i portatori gli portano e cresce la prossima unità.'),nest:n.src}}}
  return null},
});
let PX=0,PY=0;const pj_=(cv,x,y,z)=>{const V=cv.V,dx=x-V.cx,dy=y-V.cy;PX=cv.w/2+V.ppu*(dx*V.rx+dy*V.ry);PY=cv.h/2-V.ppu*((dx*V.fx+dy*V.fy)*ST+z*CT)};

// ---------- seconda aggiunta: berserk, fauna e flora del posto, strutture di città ----------
const CBN={ventre:['Ventre','digerisce ciò che i portatori raccolgono, così ogni carico vale di più.'],torre:['Torre delle spore','soffia spore verso le città vicine.'],ghiandola:['Ghiandola acida','cola acido che rode mura e guarnigione.'],spine:['Spine','tengono lontano chi attacca e proteggono lo Sciame.'],voce:['Voce','sussurra alla città: il morale cala e la rivolta cresce.'],velo:['Velo','copre la città di nebbia e l’allarme sale più piano.'],placenta_c:['Placenta','nutre i nidi vicini, che partoriscono prima e si riparano.'],nervo:['Nervo','porta un ordine in più allo Sciame.'],occhi:['Occhi','guardano le truppe nemiche, qui e nelle città vicine.'],flora:['Giardino infetto','cresce e lavora per te.']};
const mark_=()=>{const c=globalThis.Core;return typeof Core!=='undefined'?Core:c};
Object.assign(CityView.prototype,{
 mutOf(u){const q=this.st.faunaMut;return q&&q[u]||(this.st.wild||[]).find(w=>w&&w.unit===u)?.mut||FMUT[u]},
 kindOf(w){if(w.unit)return w.unit;const q=this.st.faunaMut;for(const k in q||{})if(q[k]===w.mut)return k;const C=mark_();return C?.DATA?.faunaOf?.[w.mut]||{ali:'f_ali',guscio:'f_guscio',chitina:'f_guscio',pinze:'f_guscio',corna:'f_mole',martelli:'f_mole',pustole:'f_veleno',mille:'f_scavo',brace:'f_scavo'}[w.mut]||'f_branco'},
 boxOf(k,m){const M_=this.bxs||(this.bxs=new Map()),key=k+m;let b=M_.get(key);if(!b){const f=k==='fauna'?typeof faunaBounds==='function'&&faunaBounds:k==='flora'?typeof floraBounds==='function'&&floraBounds:k==='ber'?typeof berserkBounds==='function'&&berserkBounds:typeof cityBBounds==='function'&&cityBBounds;b=f&&this.bounds(f,k==='ber'?this.race:m)||{x0:-60,y0:-80,x1:60,y1:8};M_.set(key,b)}return b},
 // altezza in pixel tale che bestie larghe e bestie alte occupino la stessa area
 fitH(k,m,S){const b=this.boxOf(k,m),w=b.x1-b.x0,h=b.y1-b.y0;return max(9,round(min(S*sqrt(h/w)*1.12,S*1.5)))},
 // il bestione rompe il muro che ha davanti, uno ogni tanto
 ram(x,y){if((this.rmt||0)>this.t)return 0;for(const b of this.B)if(b&&!b.crush&&!b.site&&b!==this.G.land&&hypot(b.x-x,b.y-y)<max(b.a,b.b)+1.5){this.rmt=this.t+7;b.crush=1;this.blast(b.x,b.y,.6);for(let k=0;k<8;k++)this.puff(b.x+(Math.random()-.5)*b.a*2,b.y+(Math.random()-.5)*b.b*2,b.z0+3,'polvere',(Math.random()-.5)*12,(Math.random()-.5)*12,5,1.5);return 1}return 0},
 mound(a,t){pj(a.x,a.y,a.cz);light(a.x,a.y);for(let k=3;k>=0;k--){const x=a.x-a.ux*k*1.7,y=a.y-a.uy*k*1.7;ball(x,y,this.zAt(x,y)+.1,(1.9-k*.35)*(1+.1*sin(t*11+k)),k&1?K.ROCK:K.RUB,.2,.8,1.3)}a.sy=SY;a.vz=1},
 // ---- berserk: una massa che corre e cade ----
 berserk(t,dt,war){const N=this.nw,R=Math.random,F=this.e.F,nb=N.nb,ng=nb?max(1,ceil(nb/13)):0;if(!nb&&!N.ber.some(a=>a.on))return;const G=N.bg||(N.bg=[]);
  for(let g=0;g<ng;g++){const q=G[g]||(G[g]={t:0,x:HW,y:HW});if((q.t-=dt)<0||q.b&&!alive(q.b)){q.t=3+R()*3;let b=null,bs=1e9;for(let k=0;k<12&&N.foe.length;k++){const c=N.foe[floor(R()*N.foe.length)];if(!alive(c))continue;const d=hypot(c.x-N.foc[0],c.y-N.foc[1])+R()*30;if(d<bs){bs=d;b=c}}for(const p of N.pol)if(alive(p)&&R()<.3&&!b)b=p;q.b=b;const k=!b&&this.chk.find(c=>c.on&&R()<.6);q.p=k||null}const b=q.b||q.p;q.gx=b?b.x:N.foc[0]+cos(g*2.4+t*.06)*26;q.gy=b?b.y:N.foc[1]+sin(g*2.4+t*.06)*26}
  for(const a of N.ber){const q=G[a.i%max(1,ng)];if(a.st===3){a.tt-=dt;if(a.tt<=0){this.corpse(a);a.on=0;a.grow=0;a.st=0;a.wait=.6+R()*2.4}continue}
   if(a.i>=nb||!q){if(a.on){a.grow-=dt;if(a.grow<=0){a.on=0;a.grow=0}}continue}
   if(!a.on){if((a.wait-=dt)>0)continue;a.on=1;a.hp=1;a.stg=0;a.jt=0;const k=a.i%max(1,ng);if(!(q.sx&&q.st>t)){let n=this.V_[0],bs=1e9;for(const v of this.V_){if(v.exit)continue;const d=hypot(v.x-q.gx,v.y-q.gy),s=abs(d-(N.first?17:36))+hash(v.i,k,floor(t/9))*16+(war?max(0,v.ar-F-.02)*60:0);if(s<bs){bs=s;n=v}}q.sx=n.x;q.sy=n.y;q.st=t+7}a.x=q.sx+(R()-.5)*9;a.y=q.sy+(R()-.5)*9;a.ux=1;a.uy=0;a.grow=N.first?1:.2;a.cd=R()}
   a.grow=min(1,a.grow+dt*2);if(a.stg>t&&a.h>.4){a.mv=0;continue}
   if((a.tc=(a.tc||a.h*.4)-dt)<0){a.tc=.4+R()*.3;a.tg=this.pickT(N.foe,a.x,a.y,24)||this.pickT(N.pol,a.x,a.y,24)}const b=a.tg&&alive(a.tg)?a.tg:null,tx=b?b.x:q.gx+(a.h2-.5)*9,ty=b?b.y:q.gy+(a.h3-.5)*9,dx=tx-a.x,dy=ty-a.y,d=hypot(dx,dy)||1;
   if(d<2.8){a.mv=1;a.lx=sin(t*14+a.ph*5);if(b){if((a.cd-=dt)<0){a.cd=.35+R()*.4;a.lun=t+.15;this.hurt(b,b.k==='tank'||b.k==='aa'?.16:.15,a.ux*.4,a.uy*.4);if(R()<.28)this.hurt(a,.3)}}else if(R()<dt*3){const z=this.zAt(a.x,a.y)+2;this.puff(a.x,a.y,z,'scintilla',(R()-.5)*8,(R()-.5)*8,5);if(R()<.2)this.hurt(a,.3)}continue}
   // corsa scomposta: scarti di lato, inciampi, chi trova un muro lo costeggia
   if((a.jt-=dt)<0){a.jt=.18+R()*.5;a.ja=(R()-.5)*1.5;a.js=R()<.08?0:.75+R()*.6;if(a.sl&&R()<.4)a.sl=0}let an=atan2(dy,dx)+a.ja*(d>7?1:.3)+(a.sl||0);const v=10.5*a.js*(a.hp<.5?.7:1)*dt;let nx=a.x+cos(an)*v,ny=a.y+sin(an)*v;if(!this.open(nx,ny)&&this.open(a.x,a.y)){a.sl=(a.h<.5?1:-1)*1.45;an=atan2(dy,dx)+a.sl;nx=a.x+cos(an)*v;ny=a.y+sin(an)*v;if(!this.open(nx,ny)){nx=a.x-cos(an)*v;ny=a.y-sin(an)*v;a.sl=-a.sl}}a.x=nx;a.y=ny;a.ux=cos(an);a.uy=sin(an);a.mv=a.js?1:0;
   if(R()<dt*1.2){const s=this.near(this.civ,a.x,a.y,14,12);if(s)s.scare=t+4}}},
 berDraw(t,fig,ph){const N=this.nw,S=round(ph*1.45),art=typeof drawBerserk==='function'&&typeof Buf!=='undefined'&&S>=15;for(const a of N.ber){if(!a.on)continue;const fast=floor(t*13+a.ph*3)&3;if(!art||a.st===3){fig(a,23+(a.i&1),a.mv?fast:0,ph+2);continue}
   const v=a.i&3,key='bz'+v+fast;let f=N.fr.get(key);if(!f){f={im:null,k:'',sep:1};N.fr.set(key,f)}const k=S+'|'+(this.night*4|0);if(f.k!==k&&!(f.im&&this.mov)&&!f.qd){f.qd=1;this.jobs.push({o:f,ev:f.im?.6:.02,f:()=>{f.qd=0;f.k=k;f.ik='';const b=this.boxOf('ber');this.sheet(f,b,S,0,t,P=>drawBerserk(P,v*7+3,fast*.21,{walk:fast/4*TAU,hit:fast&1?.6:0,hp:1,lod:2,strain:typeof strain==='number'?strain:0,race:this.race}))}})}
   if(!f.im){fig(a,23+(a.i&1),fast,ph+2);continue}const z=this.zAt(a.x,a.y);pj(a.x,a.y,z);let sx=SX,sy=SY;a.sx=sx;a.sy=sy;a.vz=0;if(!this.visP(12))continue;a.vz=1;if(a.lun>t){sx+=(a.ux*RX_+a.uy*RY_)*2;sy-=1}if(a.stg>t)sx+=sin(t*50)*1.4;light(a.x,a.y);shadow(sx+.6,sy,S*.28,S*.12,z);this.stamp(f,sx,sy,z,a.ux*RX_+a.uy*RY_<0,a.grow,2,1-(a.hp??1),0,0)}},
 // ---- animali del posto: pascolano ai margini, scappano dalla guerra ----
 wilds(t,dt){const N=this.nw,R=Math.random,W_=(this.st.wild||[]).filter(w=>w&&w.mut).slice(0,4),key=W_.map(w=>w.mut+w.kind).join();
  if(N.wk!==key){N.wk=key;N.wld=[];N.flo=[];W_.forEach((w,j)=>{const r=rng(this.seed*13+hs_(w.mut)),base=atan2(N.foc[1]-HW,N.foc[0]-HW)+(j-.5*(W_.length-1))*.75+(r()-.5)*.3;let hx=0,hy=0,bs=1e9;for(let k=0;k<40;k++){const a=base+(r()-.5)*.8,d=CR-20+r()*26,x=HW+cos(a)*d,y=HW+sin(a)*d,m=this.matAt(x,y),s=(this.open(x,y)?0:50)+(m===K.WATER||m===K.LAVA?90:0)+(m===K.ROAD?20:0)+abs(d-CR+6)*.7;if(s<bs){bs=s;hx=x;hy=y}}w={...w};
    if(w.kind==='flora'){for(let k=0,g=0;k<8&&g<60;g++){const a=r()*TAU,d=k?sqrt(r())*20:0,x=hx+cos(a)*d,y=hy+sin(a)*d,m=this.matAt(x,y);if(k&&(!this.open(x,y)||m===K.ROAD||m===K.WATER||m===K.LAVA||N.flo.some(f=>hypot(f.x-x,f.y-y)<4.5)))continue;N.flo.push({k:'flora',on:1,w,mut:w.mut,x,y,s:k?.7+r()*.5:1.35,ph:r()*9,i:k++})}}
    else{const u=this.kindOf(w),n={f_branco:4,f_ali:3,f_mole:2,f_guscio:3,f_veleno:4,f_scavo:3}[u]||4;for(let k=0;k<n;k++)N.wld.push({k:'fauna',on:1,w,u,mut:w.mut,x:hx+cos(k*1.7)*9,y:hy+sin(k*1.7)*9,hx,hy,tx:hx+cos(k*1.7)*9,ty:hy+sin(k*1.7)*9,tt:r()*4,ph:r()*6,wk:r()*6,ux:r()<.5?1:-1,uy:.2,hold:1,air:u==='f_ali'?13+r()*5:0,bur:0,h:r(),i:k})}})}
  for(const w of W_)for(const l of[N.wld,N.flo])for(const a of l)if(a.mut===w.mut)a.w=w;
  if((N.wt=(N.wt||0)-dt)<0){N.wt=.5;for(const a of N.wld){let f=0,d0=34;if(N.bt)for(const l of[N.us,N.foe])for(const b of l){const d=hypot(b.x-a.x,b.y-a.y);if(d<d0){d0=d;f=b}}const near=!a.w.taken&&f||this.e.F>this.arAt(a.x,a.y)-.02&&!a.w.taken;a.fear=near?t+3:a.fear||0;if(near){const k=atan2(a.y-HW,a.x-HW)+(a.h-.5)*.7,q=min(HW-22,hypot(a.x-HW,a.y-HW)+28);a.tx=HW+cos(k)*q;a.ty=HW+sin(k)*q;a.hold=0}}}
  for(const a of N.wld){const run=a.fear>t,fl=a.u==='f_ali',dx=a.tx-a.x,dy=a.ty-a.y,d=hypot(dx,dy);
   if(a.hold&&!fl){a.tt-=dt;if(a.tt<=0){for(let k=0;k<8;k++){const q=R()*TAU,r=5+R()*15,x=a.hx+cos(q)*r,y=a.hy+sin(q)*r,m=this.matAt(x,y);a.tx=x;a.ty=y;if(this.open(x,y)&&m!==K.WATER&&m!==K.LAVA&&!N.wld.some(o=>o!==a&&hypot(o.tx-x,o.ty-y)<9))break}a.hold=0}}
   else if(d<1){if(fl){const q=R()*TAU,r=8+R()*20;a.tx=a.hx+cos(q)*r;a.ty=a.hy+sin(q)*r}else{a.hold=1;a.tt=3+R()*6}}
   else{const v=min(d,(run?13:fl?7:a.u==='f_branco'?3.4:a.u==='f_mole'||a.u==='f_guscio'?1.5:2.3)*dt)/d,k=min(1,dt*(fl?2:7));a.x+=dx*v;a.y+=dy*v;a.ux+=(dx/d-a.ux)*k;a.uy+=(dy/d-a.uy)*k;a.wk+=d*v*.7}
   if(a.u==='f_scavo'){const b=a.hold?0:1;a.bur=clamp(a.bur+(b?dt*1.6:-dt*2));if(a.bur>.5&&R()<dt*5)this.puff(a.x,a.y,this.zAt(a.x,a.y)+.5,'polvere',(R()-.5)*4,(R()-.5)*4,2,.6)}a.cz=this.zAt(a.x,a.y)}},
 matAt(x,y){const L=this.L,X=x*L.S|0,Y=y*L.S|0;return X<0||Y<0||X>=L.N||Y>=L.N?0:L.M[Y*L.N+X]},
 wildDraw(t){const N=this.nw,hp=clamp(10*PP,16,90);for(const a of N.wld||[]){pj(a.x,a.y,a.cz||0);const gx=SX,gy=SY;a.sx=gx;a.sy=gy-a.air*PC_;a.vz=0;if(!this.visP(24*PP))continue;a.vz=1;if(a.bur>.5){this.mound(a,t);continue}light(a.x,a.y);const inf=a.w.taken?1:0,fl=a.ux*RX_+a.uy*RY_<0?1:0,mv=!a.hold||a.u==='f_ali',S=round(hp*FSZ[a.u]*.105);
   if(typeof drawFauna==='function'&&typeof Buf!=='undefined'){const pose=mv?'w':'i',i=mv?a.u==='f_ali'?floor(t*5.5+a.ph*6)%6:((floor(a.wk/TAU*6)%6)+6)%6:(q=>q>3?6-q:q)(floor(t*3+a.ph*6)%6),f=this.frameW(a.mut,inf,pose,i,S,t);if(f){const r=S*.34;if(a.air)this.shade_(gx+a.air*.42*PP*.7,gy+2,r*1.3,r*.5,.9);else shadow(gx+r*.1,gy-1,r*1.1,r*.4,a.cz);this.stamp(f,a.sx,a.sy,a.cz+a.air,fl,1,4)}continue}
   // riserva: corpo, testa, zampe; con la carne addosso se è infetto
   const q=FSZ[a.u]*.13,z=a.cz+a.air,m=inf?K.FLESH:K.BARK,b=sin(a.wk*2)*.2,X=a.x,Y=a.y,ux=a.ux,uy=a.uy;shadow(gx,gy,q*1.7*PP,q*.8*PP,a.cz);if(a.air){const w=sin(t*7+a.ph)*1.6;for(const s of[-1,1])tube(X,Y,z,X-uy*s*q*1.8,Y+ux*s*q*1.8,z+w*.7,X-uy*s*q*3.2,Y+ux*s*q*3.2,z+w,.5*q,.18,m,.3)}else for(const s of[-1,1])for(const k of[-.7,.7])ball(X+ux*k*q-uy*s*q*.5,Y+uy*k*q+ux*s*q*.5,z+.3,q*.32,m,-.8);ball(X,Y,z+q+b,q,m,.2,.85);ball(X+ux*q*.3,Y+uy*q*.3,z+q*1.15+b,q*.8,inf?K.MEMB:K.ROCK,.3,.8);ball(X+ux*q*1.3,Y+uy*q*1.3,z+q*1.05+b,q*.5,m,.8);if(inf)ball(X-ux*q*.4,Y-uy*q*.4,z+q*1.9,q*.4,K.GUM,.8)}
  // flora a ciuffi
  for(const f of N.flo||[]){const z=this.zAt(f.x,f.y);pj(f.x,f.y,z);f.sx=SX;f.sy=SY;f.vz=0;if(this.e.F>this.arAt(f.x,f.y)+.1&&!f.w.taken||!this.visP(14*PP))continue;f.vz=1;this.plant(f.mut,f.w.taken?1:0,f.x,f.y,z,7.2*f.s,f.ph,t)}},
 frameW(m,inf,pose,i,S,t){const N=this.nw,b=m+inf,key='W'+b+pose+i;let f=N.fr.get(key);if(!f){f={im:null,k:'',sep:inf};N.fr.set(key,f)}const k=S+'|'+(this.night*4|0);if(f.k!==k&&!(f.im&&this.mov)&&!f.qd){f.qd=1;this.jobs.push({o:f,ev:f.im?.8:.03,f:()=>{f.qd=0;f.k=k;f.ik='';this.sheet(f,this.boxOf('fauna',m),this.fitH('fauna',m,S),0,t,(P,s)=>drawFauna(P,m,pose==='w'?i*.17:2+i*.2,{infetto:inf,walk:pose==='w'?i/6*TAU:undefined,hit:0,lod:s<.4?2:1,strain:typeof strain==='number'?strain:0,hp:1}))}})}if(f.im)return f;for(let q=0;q<6;q++)for(const p of['w','i']){const g=N.fr.get('W'+b+p+q);if(g&&g.im)return g}return null},
 // una pianta alta h unità; i fotogrammi sono condivisi e vanno avanti e indietro
 plant(m,inf,x,y,z,h,ph,t,cut=0){const N=this.nw;light(x,y);const sx=SX,sy=SY;if(typeof drawFlora==='function'&&typeof Buf!=='undefined'){const q=floor(t*2.4+ph*3)%6,i=q>3?6-q:q,S=round(h*PP*1.5/4)*4,key='P'+m+inf+(S>50?'g':'')+i;let f=N.fr.get(key);if(!f){f={im:null,k:'',sep:inf};N.fr.set(key,f)}const k=S+'|'+(this.night*4|0);if((!f.im||abs(f.hs-S)>S*.3||f.k.split('|')[1]!==k.split('|')[1])&&f.k!==k&&!(f.im&&this.mov)&&!f.qd){f.qd=1;this.jobs.push({o:f,ev:f.im?.9:.04,f:()=>{f.qd=0;f.k=k;f.hs=S;f.ik='';this.sheet(f,this.boxOf('flora',m),this.fitH('flora',m,S),0,t,P=>drawFlora(P,m,i*.32+1,{infetto:inf,lod:2,strain:typeof strain==='number'?strain:0,hp:1}))}})}let g=f.im?f:null;for(let w=0;w<4&&!g;w++){const o=N.fr.get(key.slice(0,-1)+w);if(o&&o.im)g=o}if(g){shadow(sx+1,sy,S*.3,S*.12,z);this.stamp(g,sx,sy,z,ph*10&1,1,4,cut)}return}
  const s=h/7;for(let k=0;k<5;k++){const a=k*1.26+ph,w=sin(t*1.3+k+ph)*.5,L=(3.4+(k*7%3)*1.3)*s;tube(x,y,z,x+cos(a)*s*1.2,y+sin(a)*s*1.2,z+L*.7,x+cos(a)*s*2+w,y+sin(a)*s*2,z+L,.5*s,.2,inf?(k&1?K.MEMB:K.FLESH):(k&1?K.VEG2:K.PLANT),.3);ball(x+cos(a)*s*2+w,y+sin(a)*s*2,z+L,.75*s,inf?K.EGG:K.GLOW,inf?.2:-1,1,.2)}},
 sayWild(a){const w=a.w,n=w.n||'Animale',f=/a$/.test(n.split(' ')[0]);if(a.k==='flora')return{kind:'flora',name:n,text:n+': '+(w.taken?'pianta di questo mondo, ormai infetta. Qui puoi farne un giardino.':'pianta di questo mondo, ancora sana.'),wild:w};if(w.taken)return{kind:'fauna',name:n,text:n+': '+(f?'infetta':'infetto')+', vive ai margini e aspetta un nido che lo moltiplichi.'.replace('lo m',f?'la m':'lo m'),wild:w};return{kind:'fauna',name:n,text:n+': animale di questo mondo, '+(f?'sana':'sano')+'. '+(a.fear>this.t?'Scappa dalla battaglia.':a.u==='f_ali'?'Plana ai margini della città.':a.u==='f_scavo'?'Scava ai margini della città.':'Pascola ai margini della città.'),wild:w}},
 // ---- strutture di città: isolati propri, mai quelli dei nidi ----
 lotAt(i){this.nestAt(7);const S=this.bsp||(this.bsp=[]);i=clamp(i|0,0,7);while(S.length<=i){const k=S.length,sd=this.seed*37+k*23+5,Z=[...this.nsp.slice(0,8),...S];let b=null,bs=1e9;for(const q of this.B){if(!q||q===this.G.land||q.pads||q.site||Z.some(s=>s.b===q)||!(q.kind==='casa'||q.kind==='torre'))continue;const m=min(q.a,q.b),d=hypot(q.x-HW,q.y-HW);if(m<4||d>84||d<16)continue;let s=hash(q.id,sd,6)*36+abs(m-7)*4+abs(d-42)*.3;Z.forEach((o,n)=>{const u=hypot(o.x-q.x,o.y-q.y),w=n<3?36:n<8?25:36;if(u<w)s+=(w-u)*(n<3||n>7?9:5)});for(const o of this.B)if(o&&o!==q){const u=hypot(o.x-q.x,o.y-q.y)-max(o.a,o.b)-m;if(u<7)s+=(7-u)*(o===this.G.land?3:min(2,(o.h||8)*.05))}if(s<bs){bs=s;b=q}}if(!b){const a=k*2.1+1;S.push({b:null,x:HW+cos(a)*52,y:HW+sin(a)*52,r:7});continue}S.push({b,x:b.x,y:b.y,r:max(6.5,min(b.a,b.b)*1.05)})}return S[i]},
 buildStep(st,dt){const L=Array.isArray(st.builds)?st.builds.slice(0,6):[],M_=this.cm||(this.cm=new Map());let ch=0;if(!L.length&&!M_.size)return 0;L.forEach((q,k)=>{if(!q)return;const i=q.i??k;let n=M_.get(i);if(!n||n.kind!==q.kind){const p=this.lotAt(i);n={i,kind:q.kind,x:p.x,y:p.y,r:p.r,b:p.b,g:this.fresh?1:0,p:this.fresh?(q.done?1:q.p||0):0,ph:hash(this.seed,i,19)*9,hp:q.hp??1,k:'cbuild',cd:0};if(p.b){p.b.site='cb'+i;if(this.fresh){this.gone[p.b.id]=1;ch=1}}M_.set(i,n)}n.q=q});
  for(const[i,n]of M_){const on=L.some((q,k)=>q&&(q.i??k)===i);n.g=clamp(n.g+(on?dt*.5:-dt*.5));const p=n.q.done?1:clamp(n.q.p||0);n.p+=(p-n.p)*min(1,dt*1.5);n.hp+=((n.q.hp??1)-n.hp)*min(1,dt*2);if(n.b){const g=this.gone[n.b.id];if(g<1){const v=min(1,g+dt*.6);this.gone[n.b.id]=v;ch+=.02;if(Math.random()<dt*9)this.puff(n.x+(Math.random()-.5)*n.r*2,n.y+(Math.random()-.5)*n.r*2,3+Math.random()*7,'polvere',0,0,3,1.4)}}if(!on&&n.g<=0)M_.delete(i)}return ch},
 buildLife(t,dt){if(!this.cm)return;const N=this.nw,R=Math.random;for(const n of this.cm.values()){const z=this.zAt(n.x,n.y),r=n.r,S=n.p>.97?n.g:0,rx=(R()-.5)*r*1.3,ry=(R()-.5)*r*1.3;if(n.hp<.6){if(R()<dt*4)this.puff(n.x+rx,n.y+ry,z+6,'sangue',(R()-.5)*9,(R()-.5)*9,6);if(R()<dt*1.8)this.puff(n.x+rx,n.y+ry,z+8,'nero',0,0,4.5,.8)}if(n.p<.97){if(R()<dt*3)this.puff(n.x+rx,n.y+ry,z+2+n.p*10,'sangue',(R()-.5)*4,(R()-.5)*4,4);continue}if(S<.9)continue;
   switch(n.kind){case'torre':if(R()<dt*26)this.puff(n.x+(R()-.5)*3,n.y+(R()-.5)*3,z+22,'spora',5+R()*5,(R()-.5)*7,2+R()*3);if(R()<dt*1.5)this.puff(n.x,n.y,z+22,'vapore',5,0,2,.9);break;
   case'ghiandola':if(R()<dt*7)this.puff(n.x+rx,n.y+ry,z+7,'acido',(R()-.5)*14,(R()-.5)*14,5);if((n.cd-=dt)<0){n.cd=1.1;const a=n.ph+floor(R()*3)*2.1,q=r*(.9+R()*.9);this.puddle(n.x+cos(a)*q,n.y+sin(a)*q,'acido',3+R()*2,4.5);if(R()<.5)this.puff(n.x+cos(a)*q,n.y+sin(a)*q,z+1,'vapore',0,0,3,.5)}break;
   case'velo':if(R()<dt*5){const a=R()*TAU,q=R()*r*3.4;this.puff(n.x+cos(a)*q,n.y+sin(a)*q,z+1+R()*3,'vapore',(R()-.5)*3,(R()-.5)*3,.5,1.9)}break;
   case'placenta_c':this.lt(n.x,n.y,z+3,r*1.5,.07+.06*sin(t*2.4));if(R()<dt*3)this.puff(n.x+rx,n.y+ry,z+8,'cura',0,0,4);if(this.nm&&(n.cd-=dt)<0){n.cd=1.6;for(const m of this.nm.values())if(hypot(m.x-n.x,m.y-n.y)<70)this.puff(m.x+(R()-.5)*6,m.y+(R()-.5)*6,this.zAt(m.x,m.y)+10,'cura',0,0,4)}break;
   case'ventre':if(R()<dt*1.6)this.puff(n.x+rx*.5,n.y+ry*.5,z+10,'vapore',0,0,3.5,.7);if(R()<dt*2)this.puff(n.x+rx,n.y+ry,z+6,'sangue',(R()-.5)*5,(R()-.5)*5,4);break;
   case'nervo':if(R()<dt*3)this.puff(n.x+rx*.4,n.y+ry*.4,z+12,'scintilla',(R()-.5)*9,(R()-.5)*9,6);break;
   case'flora':if(R()<dt*5){const a=R()*TAU,q=R()*r*1.8;this.puff(n.x+cos(a)*q,n.y+sin(a)*q,z+3,'spora',(R()-.5)*4,(R()-.5)*4,2)}break}}},
 buildDraw(t){if(!this.cm)return;const N=this.nw;for(const n of this.cm.values()){if(n.g<=.02)continue;const z=this.zAt(n.x,n.y);pj(n.x,n.y,z);const sx=SX,sy=SY;n.sx=sx;n.sy=sy;n.vz=0;if(!this.visP(40*PP))continue;n.vz=1;const g=ease(n.g),p=clamp(.28+.72*n.p),gar=n.kind==='flora',r=n.r;light(n.x,n.y);const lo=LO+.1;LO=lo;blotch(n.x,n.y,z,(r+(gar?15:5))*g*(gar?p:1),K.FLESH,gar?.2:.7,1,n.i+11);
   if(n.kind==='spine'){for(let k=0;k<12;k++){const a=k/12*TAU+n.ph,q=(r+4)*g,X=n.x+cos(a)*q,Y=n.y+sin(a)*q,h=(5.5+(k*5%3)*1.8)*p;LO=lo;tube(X,Y,z-.3,X+cos(a)*1.4,Y+sin(a)*1.4,z+h*.6,X+cos(a)*(4.4+k%2),Y+sin(a)*(4.4+k%2),z+h,.85,.14,K.BONE,.2)}}
   if(n.kind==='nervo'&&n.p>.9&&this.nm)for(const m of this.nm.values()){if(hypot(m.x-n.x,m.y-n.y)>80)continue;const mz=this.zAt(m.x,m.y);for(let k=0;k<14;k++){const u=k/14,x=lerp(n.x,m.x,u)+sin(u*9+n.ph)*2.2*sin(u*PI),y=lerp(n.y,m.y,u)+cos(u*8+n.ph)*2.2*sin(u*PI),h=this.zAt(x,y);LO=lo;ball(x,y,h+.2,.55,K.FLESH,-.4,1,0)}const u=(t*.45+m.i*.3)%1,x=lerp(n.x,m.x,u)+sin(u*9+n.ph)*2.2*sin(u*PI),y=lerp(n.y,m.y,u)+cos(u*8+n.ph)*2.2*sin(u*PI);this.flash(x,y,this.zAt(x,y)+1,1.1,K.GLOW)}
   if(n.kind==='voce'&&n.p>.9)for(let k=0;k<3;k++){const u=(t*.42+k/3)%1;this.ring(n.x,n.y,z+9,r*.6+u*24,1.1,120*(1-u),40*(1-u),84*(1-u))}
   if(n.kind==='occhi'&&n.p>.9)for(let k=0;k<5;k++){const a=k/5*TAU+n.ph;LO=lo+.2;this.organ({x:n.x+cos(a)*(r+2.5),y:n.y+sin(a)*(r+2.5),k:'occhio',s:1.1,ph:n.ph+k},g,t,z,PP)}
   if(gar){const m=n.q.mut||(this.st.wild||[]).find(w=>w&&w.kind==='flora')?.mut||'radici',L=n.pl||(n.pl=Array.from({length:10},(_,k)=>{const a=k*2.4+n.ph,d=k?5+sqrt(k/10)*(r+6):0;return{x:n.x+cos(a)*d,y:n.y+sin(a)*d,s:k?.75+hash(n.i,k,8)*.5:2.1,ph:hash(n.i,k,9)*9}}).filter((q,k)=>!k||this.open(q.x,q.y)||hypot(q.x-n.x,q.y-n.y)<r).sort((a,b)=>(a.x-b.x)*FX_*-1+(a.y-b.y)*-FY_||0));for(const q of[...L].sort((a,b)=>(b.x*FX_+b.y*FY_)-(a.x*FX_+a.y*FY_))){const Z=this.zAt(q.x,q.y);pj(q.x,q.y,Z);this.plant(m,1,q.x,q.y,Z,8.5*q.s*p*g,q.ph,t,n.hp<.6?1-n.hp:0)}n.ih=30*PP;continue}
   const H=min((r*1.7+20)*PP,h_*.55);if(typeof drawCityB==='function'&&typeof Buf!=='undefined'){this.jobs.push({o:n,ev:.3,f:()=>{this.sheet(n,this.boxOf('cityb',n.kind),H,0,t,P=>drawCityB(P,n.kind,t+n.ph,{stage:n.p,hp:n.hp,strain:typeof strain==='number'?strain:0,lod:2}))}});if(n.im){halo(sx,sy-2,n.iw*.4,n.iw*.19,z);pj(n.x,n.y,z);this.stamp(n,sx,sy+r*PP*.3,z,0,g,9,n.hp<.7?(1-n.hp)*.5:0);continue}}
   shadow(sx+PP*2,sy,r*PP,r*PP*.6,z);LO=lo;this.fallP('sciame',{x:n.x,y:n.y,r,ph:n.ph,b:{id:n.i}},t,z,g*p);n.ih=24*PP}},
 pick3(px,py,pp,bd){const N=this.nw;if(this.cm)for(const n of this.cm.values())if(n.vz&&abs(px-n.sx)<n.r*pp*(n.kind==='flora'?1.7:1)&&py<n.sy+n.r*pp*.7&&py>n.sy-(n.ih||20*pp)*.85){const c=CBN[n.kind]||[n.kind,''],m=n.q.n||c[0],w=n.hp<.5?' Ha danni gravi e sanguina.':'';return{d:0,r:{kind:'struttura',name:m,text:m+': '+(n.p<.97?'sta ancora crescendo, '+round(n.p*100)+'%.':c[1])+w,build:n.q}}}
  for(const f of N.flo||[])if(f.vz&&abs(px-f.sx)<4*pp*f.s&&py<f.sy+2*pp&&py>f.sy-8*pp*f.s)return{d:0,r:this.sayWild(f)};return null},
});

CityView.sprite=sprite;
globalThis.CityView=CityView;
})();
