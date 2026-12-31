// ---------- razze ospiti ----------
// Espone: makeRace, useRace, drawHost, drawHostPortrait (più le liste di parole usate dagli altri moduli).
const SY1=['Va','Oth','Kre','Il','Zu','Mar','Syn','Eth','Dro','Qua','Vel','Nor','Hy','Ux'],SY2=['ru','la','mi','the','ko','xa','ne','bri','su','da'],SY3=['ni','thi','ri','dar','xi','mori','loti','keti','ssi','voni'];
const PLANS={bipede:['Bipedi','mani agili, corpo fragile'],quadrupede:['Quadrupedi','resistenti e veloci'],fluttuante:['Fluttuanti','sacche di gas, nessun appoggio'],strisciante:['Striscianti','corpo molle e segmentato'],insettoide:['Insettoidi','esoscheletro, sei arti, occhi composti'],mole:['Moli','massa enorme, passo lento, ossa dense']};
const SOC=['Clan rivali tra loro','Impero ereditario','Teocrazia di mercanti','Democrazia mentale','Colonia di esuli','Caste militari'],DOC=['Trincee e logoramento','Ritirate finte e imboscate','Bombardamento dall’orbita','Terra bruciata','Assalti di massa','Quarantena e fuoco'],WEAK=['Acqua contaminata','Generali infiltrabili','Dipendono da un solo mondo','Temono il buio','Non bruciano i loro morti','Panico tra i civili'],CHR=['Vendicativi','Prudenti','Fanatici','Opportunisti','Curiosi','Orgogliosi'];
function hsl(h,s,l){const f=n=>{const k=(n+h/30)%12,a=s*min(l,1-l);return Math.round(255*(l-a*max(-1,min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
const mkRamp=(h,s)=>[.05,.12,.21,.33,.47,.64,.86].map((l,i)=>hsl((h+(i-3)*-5+360)%360,s*(i>4?.8:1),l));

const{makeRace,useRace,drawHost,drawHostPortrait}=(()=>{
// ---- materiali propri: id liberi, dal fondo della tabella ----
const own=n=>{let k=31;while(k>0&&RAMPS[k])k--;RAMPS[k]=ramp('000000 111111 222222 444444 666666 999999 dddddd');M[n]=k;return k};
const round=v=>Math.floor(v+.5),SK=M.SKIN,SU=M.SUIT,S2=own('HSKIN2'),CL=own('HCLOTH'),TR=own('HTRIM'),GL=own('HACCENT'),VE=own('HVEIN');
const FL=M.FLESH,ME=M.MEMB,BO=M.BONE,GU=M.GUM,BK=M.BLACK,MT=M.METAL,GS=M.GLASS;
EMIT[GL]=1;TEX[S2]=.7;TEX[CL]=1;TEX[TR]=.6;TEX[GL]=.5;TEX[VE]=.9;TEX[SK]=.8;TEX[SU]=.8;WET[VE]=1;
RAMPS[VE]=ramp('0c0206 1e040e 3a0818 5e0e22 8c1a2c c03a40 f08070');

// ---- palette scelte a mano: il rosso resta solo alla carne ----
const SKINS=['0a1218 14242e 21404c 356270 548c98 86b8bc c8e4dc','0b1014 1a242c 2f3e48 4c5f68 72868c a2b2b2 dce4dc','0e1010 20241e 383f30 566048 7c8866 a8b28c dce0c0','0d0d18 1b1e36 2e355a 485482 6a7cac 98aad0 d4e0f0','120e16 251d2e 3e334a 5c4e6a 82728e ae9eb4 e2d6de','14120e 2a261c 484030 6c6048 948668 beb090 ece2c4','061414 0c2a28 164642 2a6a60 4a9484 80c0a8 ccecd0','101010 222222 3a3b3c 58595a 7f8080 acaeaa e6e6dc','10120a 242a12 3e481e 5e6c30 86964c b4c07c e6ecbc','0c1016 182230 28384e 3e5674 5c7c9e 8cacc4 d0e4e8'];
const SKIN2S=['0a0a0e 16161e 262630 3a3a48 565666 7e7e8c b8b8be','1a120a 382814 5c4422 846638 b08e58 d8bc88 f6e8c4','06100e 0c201e 143634 205250 34746e 5aa098 a0d4c4','14100e 2c2420 4c403a 706058 968478 beac9c ece0d0','0a0c18 14183a 202860 34408c 5464b4 8896d8 ccd6f6','120a18 28163a 442a5e 644486 8c6cae b89cd0 e8d8f0'];
// abito, tessuto, finiture: accostamenti scelti a mano
const SCH=[
 ['12100e 2c2a26 4c4a42 757265 a19d8b ccc8b2 f6f4e4','060d10 0d1e24 16353c 245058 3a7078 62989c a8ccc8','160c06 38190c 642e14 93491f c2703a e39e68 fbd8b0'],
 ['080b14 121b30 1f2f50 304874 4a6a9a 789cc4 c4dcee','0c0b10 1c1a24 312d3e 4c465c 6e667e 9a92a8 cec8d6','140e06 32240e 5a4218 886628 b89040 e0c070 fff0c0'],
 ['0a0e08 182014 2c3a20 455a2e 667e42 96aa68 d8e0b0','0e0906 21160e 3c281a 5c3e28 805a3c ac8460 dcc0a0','12100c 2e2a20 524a3a 7c725a a69c80 d0c8ac f8f4dc'],
 ['07070b 101118 1d1f2c 303446 4a5068 7c86a0 d0dcec','100b04 281c0a 4a3614 725624 9c7c3a c6a864 ecdcaa','061210 0e302a 1a5648 2c8068 50ac8c 8cd4b4 d8f8e4'],
 ['120c04 2e200a 553c10 84601a b0882c d8b658 f8e6a8','08090c 14161c 242830 393e48 565c68 808894 bcc4cc','0a0e10 1c262a 36464c 566c72 829a9e b6cacb f0fafa'],
 ['0e0812 21122c 3c2050 5c3678 82529e ae84c4 e4ccee','10100e 262622 44443e 69695e 929284 bcbcac eaeadc','180e04 3c260a 6c4814 a07024 d09a3c f0c870 fff4cc'],
 ['060f0c 0e261e 184636 286a50 449270 7cbc98 ccecd4','0e0a08 201610 382820 544034 765e4e a08a76 d4c4b0','140e06 32240e 5a4218 886628 b89040 e0c070 fff0c0'],
 ['0a0e12 18232c 2b3e4c 456074 66889c 98b6c4 dcecf0','14100a 30281a 544730 7c6c4c a4926c ccbc94 f0e6c8','0c1012 222c30 40505a 68808c 98b0b8 c8dadc ffffff'],
 ['140f0a 32261a 594632 866c4e b0946e d6be98 f8ecd0','08081a 12143a 20265e 344084 5064a8 8094cc c4d0ec','160c08 341c12 5c3420 865034 b0744c d8a47a f8dcb8'],
 ['050f12 0a2830 124852 1e6c76 38969c 70c0be c8ecdf','060608 101014 1e1e26 32323e 4c4c5c 747488 b0b0c0','14120a 363018 605830 90864e c0b678 e4dcac fffbe0']];
const ACC=[[110,226,240],[255,186,84],[150,240,150],[200,170,255],[236,240,214],[110,160,255]];
const accRamp=c=>[.2,.31,.46,.64,.82,.98,1.16].map(k=>c.map(v=>min(255,Math.round(v*k+(k>1?(k-1)*150:0)))));

// culture: ognuna ha abito, arma, schiena, copricapo e città propri
const CULT={legione:['blocchi','fucile'],corte:['guglie','alabarda'],clan:['terrazze','arpione'],tecno:['cupole','cannone'],chitina:['alveare','pungiglione'],veli:['torri','incensiere']},CK=Object.keys(CULT);
const HEADS={bipede:['lungo','martello','cono','becco','seppia','teschio','grappolo','fessura'],quadrupede:['lungo','becco','teschio','martello','grappolo','seppia'],fluttuante:['seppia','fessura','grappolo','martello'],strisciante:['lungo','fessura','seppia','cono','becco','grappolo'],insettoide:['mantide','grappolo','cono','mantide'],mole:['teschio','martello','fessura','grappolo','lungo','becco']};
const PK=Object.keys(PLANS);
function makeRace(seed,opt={}){
 const r=rng(seed*7919+13),pick=a=>a[floor(r()*a.length)],R={seed};
 R.name=pick(SY1)+pick(SY2)+pick(SY3);const pl=pick(PK);R.plan=PK.includes(opt.plan)?opt.plan:pl;
 R.cult=pick(CK);if(CK.includes(opt.cult))R.cult=opt.cult;[R.city,R.gun]=CULT[R.cult];
 R.skin=ramp(pick(SKINS));R.skin2=ramp(pick(SKIN2S));{const c=pick(SCH);R.suit=ramp(c[0]);R.cloth=ramp(c[1]);R.trim=ramp(c[2])}
 R.accent=pick(ACC);R.glow=accRamp(R.accent);R.accentCss=`rgb(${R.accent})`;
 R.head=pick(HEADS[R.plan]);R.eyes=2+floor(r()*4);R.crest=pick(['niente','antenne','cresta','corna','barbigli','creste']);
 R.arms=R.plan==='mole'?2:r()<.35?4:2;R.tall=.92+r()*.22;R.fat=.86+r()*.32;R.pat=pick([5,6,1,13,5,6]);R.leg=r()<.5?1:0;R.tail=r()<.4;
 R.org=pick(['braccio','collo','ventre','schiena']);R.mal=floor(r()*4);R.helm=r()<.7;R.var=r();R.v2=r();
 R.soc=pick(SOC);R.doc=pick(DOC);R.weak=pick(WEAK);R.chr=pick(CHR);
 return R}
function useRace(R){RAMPS[SK]=R.skin;RAMPS[SU]=R.suit;RAMPS[S2]=R.skin2;RAMPS[CL]=R.cloth;RAMPS[TR]=R.trim;RAMPS[GL]=R.glow}

// ---- rumori pre-calcolati, ripetibili a 128 ----
const VT=new Float32Array(16384),NT=new Float32Array(16384);
(()=>{const g=(s,p)=>{const r=rng(s),a=new Float32Array(p*p);for(let i=0;i<p*p;i++)a[i]=r();return(x,y)=>{const u=x/128*p,v=y/128*p,X=floor(u),Y=floor(v);let e=u-X,f=v-Y;e=ease(e);f=ease(f);const q=(i,j)=>a[(j%p)*p+i%p];return lerp(lerp(q(X,Y),q(X+1,Y),e),lerp(q(X,Y+1),q(X+1,Y+1),e),f)}};
 const a=g(5,11),b=g(6,26),c=g(7,14),d=g(8,32);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=y*128+x;VT[i]=min(1,abs(a(x,y)*2-1)*1.5+abs(b(x,y)*2-1)*.35);NT[i]=c(x,y)*.68+d(x,y)*.32}})();
const vt=(u,w)=>VT[((w|0)&127)*128+((u|0)&127)],nt=(u,w)=>NT[((w|0)&127)*128+((u|0)&127)];

// ---- stato del disegno corrente ----
let P,R,T=0,I=0,FQ=1,LOD=0;
let cM=0,cP=0,cW=6,c2=0,cI=0,cS=0,cK=1,cH=0; // materiale, trama, passo, materiale 2, infezione locale, seme, resistenza, increspatura
const NO={};
// scrive un punto: trama del materiale, vene, strappi da cui esce la carne
const ST=new Float32Array(1024);for(let i=0;i<1024;i++)ST[i]=sin(i/1024*TAU);const sn=x=>ST[(x*162.9747)&1023];
const PA=new Float64Array(6); // argomenti di put: profondità, normale, coordinate di trama (niente numeri in scatola)
function put(B,i){let zz=PA[0];const a=PA[1],b=PA[2],c=PA[3],u=PA[4],w=PA[5];
 let m=cM,t;const U=u*FQ,W=w*FQ;
 switch(cP){
  case 1:{const q=U/3.2,r=floor(q),fu=q-r,x=W/3.2+(r&1)*.5,fx=x-floor(x);t=fu>.7?-1.5:fx<.2?-1.2:fu<.3?1:.1;break}
  case 2:{const n=nt(U*.55+cS*19,W*2.6+cS*7);t=sn(W*.8+n*6.5+sn(U*.11+cS)*1.3+cH)*(.35+n*1.25)-(n<.33?.5:0)+(hash(U,W,cS)-.5)*.45;break}
  case 3:{const q=U/cW,f=q-floor(q);t=f<.2?-2.1:f<.42?1.1:hash(U,W,cS)*.6-.4;break}
  case 4:{const pw=cW*1.7,q=U/pw+.35,r=floor(q),f=(q-r)*pw,x=W/(pw*1.15)+hash(r,cS,4),X=floor(x),g=(x-X)*pw*1.15,h=hash(r,X,cS);t=f<1||(h>.45&&g<1)?-1.7:f<2?1.1:h*.7-.4+(nt(U*3+cS*9,W*3)-.5)*1.1;if(h<.4&&f>3&&f<4&&g>2&&g<3)t=2;else if(hash(U,W,cS)>.965)t+=1.4;break}
  case 5:if(nt(U*2.3+cS*31,W*2.3+cS*17)>.56)m=c2;t=hash(U/1.4,W/1.4,cS)-.5;break;
  case 6:if(sn(U*.62+nt(U*2+cS*9,W*3)*5)>.45)m=c2;t=hash(U/1.4,W/1.4,cS)-.5;break;
  case 7:t=hash(W/1.15,U/7+hash(W/1.15,3,cS)*3,cS)*1.7-.95;break;
  case 8:t=((floor(U)+floor(W))&1)?.75:-.75;break;
  case 9:{const q=(U+W*.45)/cW,f=q-floor(q);t=f<.2?-1.8:f<.45?.9:hash(U,W,floor(q))*.9-.5;break}
  case 10:{const h=hash(floor(W/1.1),1,cS);t=hash(floor(W/1.1),floor((U+h*7)/3.6),cS)*2.6-1.5;break}
  case 11:{const x=abs(((U/cW)%1+1)%1-.5)*2,y=abs(((W/cW)%1+1)%1-.5)*2,s=x+y;if(s>.82&&s<1.12||s<.3)m=c2;t=sn(W*.8+cH)*.5+hash(U,W,cS)*.5-.25;break}
  case 12:t=((W*1.1|0)&1?-.9:.5)+(((U*1.1)|0)&1?-.4:.3);break;
  case 13:t=sn(U*1.25+nt(U*2+cS*13,W*3.5)*7)*1.15;break;
  default:t=hash(U/1.5,W/1.5,cS)-.5}
 if(cI>.02&&m!==GL){
  const I1=cI*cK,v=vt(U*1.7+cS*29,W*1.7+cS*53),wob=sn(T*2.1+U*.22+cS)*.025;
  if(I1>.42){const n=nt(U*2.1+cS*7,W*2.1+cS*41),q=(I1-.42)*1.3+wob-n+.12;
   if(q>0){m=q<.045?GU:(n*37|0)%5===4?ME:FL;t=hash(W/1.2,U/5+floor(T*3+n*9)*.0,cS)*.95-.62+sn(U*.5-T*4)*.16;zz+=q<.045?-.6:min(1.6,q*5);
    B.z[i]=zz;B.m[i]=m;B.a[i]=a;B.b[i]=b;B.c[i]=c;B.t[i]=t;return}
   if(q>-.05)t-=1.3}
  if(v<(.05+I1*.24)*(.75+(sn(U*.63+W*.44-T*3.14)*.5+.5)*.5)){if(cK>.8||I1>.16){m=VE;t=sn(U*.42+W*.3-T*5.5)*1.5+.2;zz+=.5}else t-=1.7}
  else if(v<.07+I1*.36)t-=.8;
 }
 B.z[i]=zz;B.m[i]=m;B.a[i]=a;B.b[i]=b;B.c[i]=c;B.t[i]=t}
const n01=x=>sin(x*TAU)*.5+.5;

// ---- segmento sagomato: profilo superiore/inferiore lungo un asse, curvabile ----
// asse verso l'alto: u = schiena, l = petto. asse verso destra: u = sopra, l = sotto. asse verso il basso: u = davanti
const G=(ax,ay,az,bx,by,bz,u,l=u,bend=0,iv=0,sd=1,k=1)=>({ax,ay,az,bx,by,bz,u,l,bend,iv,sd,k});
const RR=new Float32Array(1200),CC=new Float32Array(1200);
function pro(a,s,hard){const n=a.length-1;if(LOD)hard=1;let x=s*n,i=x|0;if(i>=n)i=n-1;x-=i;const p=a[i],q=a[i+1];if(hard)return p+(q-p)*x;const o=i?a[i-1]:p,z=i+2<=n?a[i+2]:q;return .5*(2*p+(q-o)*x+(2*o-5*p+4*q-z)*x*x+(3*p-o-3*q+z)*x*x*x)}
// durante drawHost i segmenti si accodano e si disegnano dall'ultimo al primo: ciò che sta sotto viene scartato subito
let QD=null;
function D(g,m,o=NO){
 if(QD){QD.push(g,m,o);return}
 const B=P.b,sc=P.s,f=P.f,ax=P.X(g.ax),ay=P.Y(g.ay),dx=g.bx-g.ax,dy=g.by-g.ay,LB=hypot(dx,dy)||.01,L=LB*sc,tx=dx/LB*f,ty=dy/LB,iw=g.inv?-1:1,nx=-dy/LB*f*iw,ny=dx/LB*iw;
 const s0=o.s0??0,s1=o.s1??1,gr=o.g||0,gk=(o.gk??1)*g.k,hard=o.hard,fl=o.f??1,dz=(o.dz||0)*sc,bv=o.k||0,rag=o.rag||0,v0=o.v0??-2,v1=o.v1??2,iv=o.clean?0:g.iv,ck=o.ck??1;
 if(LOD&&((s1-s0)*L<1.1||LOD>1&&(o.v0!=null||s1-s0<.16)))return;
 const n=clamp(ceil(L*(s1-s0))+2,3,1190),st=L*(s1-s0)/(n-1)||1;let mx=0;const mn=max(.35,.56/sc),sw=iv>.25?(iv-.25)*(hard?.12:.42):0;
 for(let j=0;j<n;j++){const s=s0+(s1-s0)*j/(n-1);let a=max(mn,pro(g.u,s,hard)*gk+gr),b=max(mn,pro(g.l,s,hard)*gk+gr);
  if(sw){a*=1+sw*(sin(s*7+g.sd*2.3)+.55+sin(s*13-T*2.4+g.sd)*.22);b*=1+sw*(sin(s*6+g.sd*4.1)+.55+sin(s*11-T*2.7+g.sd*3)*.22)}
  RR[j]=(a+b)*.5*sc;const c=((b-a)*.5+g.bend*4*s*(1-s))*sc;CC[j]=c;const q=abs(c)+RR[j];if(q>mx)mx=q}
 const bx=P.X(g.bx),by=P.Y(g.by),x0=max(0,ceil(min(ax,bx)-mx)),x1=min(B.w-1,floor(max(ax,bx)+mx)),y0=max(0,ceil(min(ay,by)-mx)),y1=min(B.h-1,floor(max(ay,by)+mx));
 if(x0>x1||y0>y1)return;
 cM=m;cP=o.p||0;cW=o.w||6;c2=o.m2||S2;cI=iv;cS=g.sd+(o.sd||0);cK=ck;cH=o.h||0;
 const Z=B.z,w=B.w,z0=P.z+g.az*sc+dz,zd=(g.bz-g.az)*sc,L0=s0*L,L1=s1*L,is=1/sc;
 for(let y=y0;y<=y1;y++){const ey=y-ay;let xa=x0,xb=x1;
  if(tx>.01||tx<-.01){const p=(L0-ey*ty)/tx+ax,q=(L1-ey*ty)/tx+ax;xa=max(xa,ceil(min(p,q)-.01));xb=min(xb,floor(max(p,q)+.01))}
  if(nx>.01||nx<-.01){const p=(-mx-ey*ny)/nx+ax,q=(mx-ey*ny)/nx+ax;xa=max(xa,ceil(min(p,q)));xb=min(xb,floor(max(p,q)))}
  for(let x=xa;x<=xb;x++){
  const ex=x-ax,al=ex*tx+ey*ty;if(al<L0||al>L1)continue;let j=((al-L0)/st)|0;if(j>=n-1)j=n-2;
  const r=RR[j],d=ex*nx+ey*ny-CC[j];if(d>=r||d<=-r)continue;const v=d/r,i=y*w+x,za=z0+zd*al/L;if(v<v0||v>v1||za+r*fl<=Z[i])continue;
  if(rag&&al>L1-rag*sc*(hash(d*is*.7+40,3,cS)+.25*sin(T*3+d)))continue;
  const nv=bv?v*v*v*(bv>1?v*v:1):v,q=sqrt(1-nv*nv),zz=za+(bv?sqrt(1-v*v*v*v):q)*r*fl;if(zz<=Z[i])continue;
  const j0=j?j-1:0,dr=(RR[j+1]-RR[j0])/((j+1-j0)*st),dc=(CC[j+1]-CC[j0])/((j+1-j0)*st),na=clamp(-(dr+v*dc),-1.6,1.6);
  let a=nv*nx+na*tx,b=nv*ny+na*ty,c=max(.12,q);const l=1/sqrt(a*a+b*b+c*c);
  PA[0]=zz;PA[1]=a*l;PA[2]=b*l;PA[3]=c*l;PA[4]=al*is;PA[5]=v*(1+.3*v*v)*r*is;put(B,i)}}
}
// spina, dente, artiglio
const SPK=[1,.86,.5,.06];
function spk(x,y,a,len,r,m,z=0,cu=0){const e=G(x,y,z,x+cos(a)*len,y+sin(a)*len,z,SPK,SPK,cu*len*.5,0,(r*7|0)+1,r);D(e,m,NO)}
// punto sulla superficie di un segmento: s lungo l'asse, v da -1 (sopra/schiena) a 1
function at(g,s,v,o=1){const dx=g.bx-g.ax,dy=g.by-g.ay,L=hypot(dx,dy)||.01,iw=g.inv?-1:1,nx=-dy/L*iw,ny=dx/L*iw,a=pro(g.u,s)*g.k,b=pro(g.l,s)*g.k,c=(b-a)/2+g.bend*4*s*(1-s),r=(a+b)/2,d=c+v*r;
 return{x:g.ax+dx*s+nx*d*o,y:g.ay+dy*s+ny*d*o,z:g.az+(g.bz-g.az)*s+sqrt(max(0,1-v*v))*r,a:atan2(ny*v,nx*v),r}}
// ---- corda: corpi lunghi e tentacoli, una scia di dischi con trama continua ----
const Q=new Float64Array(4); // x, y, z, r del punto corrente
const SA=new Float64Array(3);
function stamp(){
 const u=SA[0],vx=SA[1],vy=SA[2];
 const B=P.b,sc=P.s,x=P.X(Q[0]),y=P.Y(Q[1]),z=P.z+Q[2]*sc,r=max(.62,Q[3]*sc);
 if(r<.98){const px=round(x),py=round(y);if(px<0||py<0||px>=B.w||py>=B.h)return;const i=py*B.w+px;if(z+r>B.z[i]){PA[0]=z+r;PA[1]=-.2;PA[2]=-.35;PA[3]=.9;PA[4]=u;PA[5]=0;put(B,i)}return}
 if(x<-r||y<-r||x>B.w+r||y>B.h+r)return;
 const x0=max(0,ceil(x-r)),x1=min(B.w-1,floor(x+r)),y0=max(0,ceil(y-r)),y1=min(B.h-1,floor(y+r)),Z=B.z,w=B.w,ir=1/r,f=P.f,is=1/sc;
 for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const a=(px-x)*ir,b=(py-y)*ir,d=a*a+b*b;if(d>=1)continue;const c=sqrt(1-d),zz=z+c*r,i=py*w+px;if(zz<=Z[i])continue;
  const v=-a*f*vy+b*vx,al=a*f*vx+b*vy;PA[0]=zz;PA[1]=a;PA[2]=b;PA[3]=c;PA[4]=u+al*r*is*.4;PA[5]=v*(1+.3*v*v)*r*is;put(B,i)}}
function setm(m,o,iv,sd){cM=m;cP=o.p||0;cW=o.w||6;c2=o.m2||S2;cI=iv;cS=sd;cK=o.ck??1;cH=o.h||0}
// F(t) imposta Q[0],Q[1],Q[2],Q[3]
function rope(F,len,m,o=NO,iv=0,sd=1){setm(m,o,iv,sd);let u=0,px,py;F(0);px=Q[0];py=Q[1];let s=0;
 for(let g=0;s<=1&&g<900;g++){F(s);let vx=Q[0]-px,vy=Q[1]-py;const l=sqrt(vx*vx+vy*vy)||1;if(g)u+=l;vx/=l;vy/=l;px=Q[0];py=Q[1];if(o.w&&o.rid){const q=u*FQ/o.w,h=q-floor(q);Q[3]*=1-o.rid*(h<.25?1-h*4:0)}SA[0]=u;SA[1]=g?vx:1;SA[2]=g?vy:0;stamp();s+=max(.55/P.s,Q[3]*max(o.st||.3,min(.58,.24+Q[3]*P.s*.045)))/len}}
const TX_=new Float32Array(20),TY_=new Float32Array(20);
// tentacolo: angolo iniziale, lunghezza, arricciatura; onde di peristalsi, ventose, uncino
function ten(x,y,z,a,len,r0,m=FL,ph=0,o=NO){
 const n=LOD?8:15,X=TX_,Y=TY_,cu=o.curl??1.2,sp=o.sp||1;X[0]=x;Y[0]=y;let A=a;for(let i=1;i<=n;i++){const u=i/n;A=a+cu*u*u+sin(u*4.6-T*2.3*sp+ph)*.62*u*(o.wv??1)+sin(T*.9*sp+ph*2.1)*.28*u;X[i]=X[i-1]+cos(A)*len/n;Y[i]=Y[i-1]+sin(A)*len/n}
 const tip=o.tip??.32,F=t=>{const q=min(n-.001,t*n),i=q|0,f=q-i;Q[0]=lerp(X[i],X[i+1],f);Q[1]=lerp(Y[i],Y[i+1],f);Q[2]=z+(o.dz||0)*t;Q[3]=(r0*sqrt(1-t*(.55+.45*t))+tip)*(1+.15*sin(t*10-T*4.2*sp+ph)+.06*sin(t*37+ph*3))};
 rope(F,len,m,{p:o.p??(m===FL||m===ME?7:13),w:o.w,st:.34,ck:o.ck,m2:o.m2},o.iv||0,(ph*7|0)+1);
 if(!LOD&&r0*P.s>1.7&&o.suck!==0)for(let i=2;i<n-1;i++){const k=1-i/n,dx=X[i+1]-X[i],dy=Y[i+1]-Y[i],l=hypot(dx,dy)||1,r=r0*k**.72*.8,s=cu>0?1:-1;P.e(X[i]-dy/l*r*s,Y[i]+dx/l*r*s,z+r*.6,max(.45,r*.36),max(.4,r*.28),A,i%2?BO:ME)}
 if(o.hook&&!LOD)spk(X[n],Y[n],A+.4,o.hook,o.hook*.26,BO,z+(o.dz||0)+.5,.25);
 return[X[n],Y[n],A]}
// ---- massa di carne irregolare ----
const BT=new Float32Array(65);
function blob(x,y,z,rx,ry,rot,m=FL,ph=0,o=NO){
 const B=P.b,sc=P.s,X=P.X(x),Y=P.Y(y),z0=P.z+z*sc;rx=max(.7,rx*sc);ry=max(.7,ry*sc);const rz=min(rx,ry),R1=max(rx,ry)*1.3,ro=rot*P.f,cs=cos(ro),sn=sin(ro),x0=max(0,ceil(X-R1)),x1=min(B.w-1,floor(X+R1)),y0=max(0,ceil(Y-R1)),y1=min(B.h-1,floor(Y+R1)),Z=B.z,w=B.w;
 setm(m,{p:o.p??7,m2:o.m2,w:o.w},o.iv||0,(ph*5|0)+3);const q1=ph,q2=ph*2.7+T*1.9,is=1/sc,zt=z0+rz;for(let j=0;j<65;j++){const a=(j/64-.5)*TAU,k=1+.17*sin(a*3+q1)+.1*sin(a*5-q2)+.05*sin(a*9+q2);BT[j]=1/(k*k)}
 for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const dx=px-X,dy=py-Y,u=(dx*cs+dy*sn)/rx,v=(-dx*sn+dy*cs)/ry,d0=u*u+v*v;if(d0>1.7)continue;const i=py*w+px;if(zt<=Z[i])continue;const d=d0*BT[(atan2(v,u)*10.186+32.5)|0];if(d>=1)continue;
  const c=sqrt(1-d),zz=z0+c*rz;if(zz<=Z[i])continue;const n=nt(u*rx*2.2+ph*40+64,v*ry*2.2+64)-nt(u*rx*2.2+ph*40+66,v*ry*2.2+66);let A=u+n*2.2,b=v+n*2.2;const l=1/sqrt(A*A+b*b+(c+.05)*(c+.05));
  PA[0]=zz;PA[1]=(A*cs-b*sn)*l;PA[2]=(A*sn+b*cs)*l;PA[3]=c*l;PA[4]=u*rx*is;PA[5]=v*ry*is;put(B,i)}}
// occhio malato: piccolo, incassato, mai simpatico
function eye(x,y,z,r,ph,o=1){if(r*P.s<.8)return;const bl=(T*.31+ph*.37)%1>.94?.12:1;
 if(r*P.s<1.9){P.o(x,y,z,r*1.25,GU);P.o(x,y,z+r*.6,r*.9,bl<1?FL:M.EYE);if(bl===1&&r*P.s>1.1)P.o(x+cos(T*.7+ph*3)*r*.35,y+sin(T*.9+ph)*r*.3,z+r*1.5,.5/P.s+.05,BK);return}
 P.eye(x,y,z,r,sin(T*.6+ph*2)*2.4+(hash(floor(T*1.7+ph),7,ph*9|0)-.5)*2,bl*o,M.IRIS)}
// occhio della razza: fessura nel buio, si accende dell'accento o si ammala
function reye(x,y,z,r,i,iv,a=0){const px=.5/P.s;P.e(x,y,z,r*1.35+px,r*1.05+px,a,BK);if((T*.27+R.v2*3+i*.02)%1>.965)return;if(iv>.35+i*.06){eye(x,y,z+r*.4,r*1.15,i+R.seed%7);return}P.e(x+r*.15,y,z+r*.9,max(px*1.1,r*.85),max(px*1.1,r*.5),a,GL)}
function maw(x,y,z,rx,ry,rot,n,op=1){const c=cos(rot),s=sin(rot);blob(x,y,z-1,rx*1.35,ry*op+ry*.55,rot,FL,x);P.e(x,y,z+min(rx,ry)*.75,rx,ry*op,rot,BK);P.e(x,y,z+min(rx,ry)*.8,rx*.6,ry*op*.4,rot,GU);
 for(let e=-1;e<2;e+=2)for(let i=0;i<n;i++){const u=-.82+1.64*i/(n-1),v=e*sqrt(1-u*u)*op;spk(x+(u*rx)*c-(v*ry)*s,y+(u*rx)*s+(v*ry)*c,rot-e*PI/2+(hash(i,e+2,3)-.5)*.6,ry*(.55+hash(i,e+5,2)*.5)*(.4+op*.6),ry*.15+.25,BO,z+min(rx,ry)*1.1)}}
const drip=(x,y,z,r,ph,L=9)=>{if(LOD)return;const u=(T*.33+ph)%1,l=u<.7?L*ease(u/.7)*.6:L*.6*(1-(u-.7)/.3);P.tube(x,y,x,y+l*.5,x,y+l,r*.5,.3,ME,z,z);if(u>.68)P.o(x,y+L*.6+((u-.68)/.32)**2*16,z,r*.55,FL)};

// ---- riferimento locale ruotato ----
const fr=(x,y,a,k=1)=>{const c=cos(a)*k,s=sin(a)*k;return(u,v)=>[x+u*c-v*s,y+u*s+v*c]};
const LG=(q,ax,ay,bx,by,z0,z1,u,l,k,bend=0,iv=0,sd=1)=>{const a=q(ax,ay),b=q(bx,by);return G(a[0],a[1],z0,b[0],b[1],z1,u,l||u,bend*k,iv,sd,k)};

// ---- scatti: il corpo non obbedisce più ----
const jk=(i,k=1)=>I<.12?0:(hash(floor(T*7+i*.37),i,3)-.5)*2*(hash(floor(T*1.4+i*.71),i,9)>.6?1:.12)*I*k;
let OX=0,OY=0;const IV=(x,y)=>I<=0?0:clamp(I*1.95+.2*min(1,I*6)-.8*min(1,hypot(x-OX,y-OY)/60));
let ARMED=true,ROLE='soldato',CIV=false,GEN=false,WK=null,FIRE=false,HK=1,segs=[],HEAD=null;
const lamp=(x,y,z,r,g=6,a=.5)=>{P.o(x,y,z,r+.35,BK);P.o(x,y,z+r*.7,r,GL);if(g&&LOD<2)P.glow(x,y,g,R.accent+'',a*(I>.5?.4+.6*(hash(floor(T*13),3,1)>.4):.85+.15*sin(T*3)))};
const pad=(x,y,z,w,h,a,m,o)=>{const q=fr(x,y,a),p=q(-w*.5,h*.15),e=q(w*.55,h*.1);D(G(p[0],p[1],z,e[0],e[1],z,[h*.28,h*.8,h,h*.95,h*.5],[h*.3,h*.55,h*.6,h*.55,h*.35],0,IV(x,y)*(I>0?1:0),w|0,1),m,o)};

// ---- vesti e armature, una per cultura ----
const DRESS={
 legione:{
  torso(g){D(g,CL,{p:8,g:.4,ck:.9,s1:.96});if(CIV){D(g,SU,{p:2,g:1.3,s0:.04,s1:.9,ck:.85});D(g,TR,{s0:.28,s1:.34,g:1.9,k:1});D(g,CL,{p:4,w:5,s0:.4,s1:.82,v0:.05,v1:.95,g:1.7,ck:.8});return}
   D(g,SU,{p:3,w:3.6,s0:.03,s1:.5,g:1.2,k:1,ck:.6});D(g,SU,{p:4,w:7.5,s0:.44,s1:.95,g:2.3,k:1,ck:.58});D(g,TR,{s0:.42,s1:.47,g:2.7,k:1,ck:.5});D(g,TR,{p:3,w:2,s0:.55,s1:.88,v0:-.12,v1:.08,g:2.8,ck:.5});
   const a=at(g,.74,.42,1.1);lamp(a.x,a.y,a.z+2.5,1.1,8,.6)},
  limb(g,k){if(k==='ft')return D(g,SU,{p:3,w:3,g:.8,k:1,ck:.6});D(g,CL,{p:3,w:2.4,g:.3,ck:.9});if(CIV){if(k!=='fa')D(g,SU,{p:2,g:.9,s1:.8,ck:.85});return}
   if(k==='th')D(g,SU,{p:4,w:7,s0:.12,s1:.74,g:1.1,k:1,ck:.6});else if(k==='sh'||k==='mt'){D(g,SU,{p:4,w:8,s0:.1,s1:.95,g:1.1,k:1,ck:.6});D(g,TR,{s0:.04,s1:.2,g:1.9,k:1,ck:.6})}else if(k==='ua')D(g,SU,{p:4,w:6,s0:.3,s1:.8,g:.9,k:1,ck:.6});else D(g,SU,{p:4,w:6,s0:.18,s1:.94,g:1,k:1,ck:.6})},
  shoulder(x,y,z,k){if(CIV)return;for(let i=2;i>=0;i--)pad(x-1+i*.6,y+1+i*2.6,z+3-i*.8,(12-i)*k,(5.6-i*.7)*k,.25,SU,{p:i?0:4,w:6,k:1,ck:.6});pad(x-1,y-1.4*k,z+4,10*k,2*k,.25,TR,{k:1,ck:.5});if(GEN)for(let i=0;i<3;i++)spk(x-5*k+i*4*k,y-4*k,-1.9+i*.25,7*k,1.2,TR,z+2)},
  waist(x,y,k,hem){if(CIV){D(G(x,y-3,3,x+I*2,y+(hem-y)*.55,3,[7*k,8*k,8.6*k],[6.5*k,8*k,9*k],0,IV(x,y),7),SU,{p:2,rag:3,h:sin(T*1.5)*.7,ck:.85});return}
   D(G(x-1,y-2,3,x-1,y+3.5,3,[8*k,8.4*k],[8*k,8.4*k],0,IV(x,y),4),TR,{p:3,w:9,k:1,ck:.6});for(let i=0;i<4;i++){const u=i/3-.5,sx=x+u*13*k;D(G(sx,y+1,5+(i%2),sx+u*5+jk(i+40,2),y+11*k,5,[2.6*k,2.7*k,1.7*k],[2.6*k,2.7*k,1.7*k],0,IV(sx,y+6),i+3),SU,{p:4,w:6,k:1,ck:.6})}},
  neck(x,y,k,z){D(G(x-1,y+3,z,x+.5,y-3.5*k,z,[8*k,7*k,6.2*k],[7*k,6*k,5*k],0,IV(x,y),5),SU,{p:3,w:3,k:1,ck:.6})},
  back(x,y,k){if(CIV){pad(x-5*k,y+8,-7,11*k,7*k,1.45,CL,{p:4,w:5,ck:.7});return}
   D(G(x-5*k,y-7*k,-4,x-6*k,y+15*k,-4,[5*k,6*k,6*k,4*k],[4*k,5*k],0,IV(x-5,y)*.8,8),MT,{p:4,w:6,k:1,ck:.6});for(let i=0;i<2;i++){const X=x-8*k+i*4.5*k;P.seg(X,y-6*k,X-1.5,y-15*k,1.5*k,1.1*k,MT,-5+i,-5+i);P.o(X-1.5,y-15.5*k,-4+i,1.2*k,BK)}P.tube(x-9*k,y-2,x-12*k,y-20*k,x-13*k+sin(T*2.2),y-38*k,.5,.3,MT,-6);P.o(x-13*k+sin(T*2.2),y-38*k,-5,.8,(T*1.1)%1<.25?GL:MT)},
  head(h){if(CIV){D(h.g,SU,{s0:h.s0,s1:lerp(h.s0,h.s1,.55),v1:.1,g:1,k:1,ck:.6});return}
   D(h.g,SU,{p:4,w:7,s0:h.s0,s1:h.s1,g:1.3,k:1,ck:.62});D(h.g,TR,{s0:h.e-.17,s1:h.e+.17,v0:h.ev-.34,v1:h.ev+.34,g:1.8,k:1,ck:.5});D(h.g,I>.5?VE:BK,{s0:h.e-.12,s1:h.e+.14,v0:h.ev-.2,v1:h.ev+.2,g:2.1,clean:1});D(h.g,GL,{s0:h.e-.1,s1:h.e+.12,v0:h.ev-.1,v1:h.ev+.08,g:2.4,clean:1});
   const c=at(h.g,lerp(h.s0,h.s1,.4),-1);for(let i=0;i<(GEN?7:3);i++)spk(c.x-2+i*1.1-(GEN?3:0),c.y+.5,c.a-.7+i*.13,(GEN?9:4)*HK,1,GEN?TR:SU,h.z-1)}},
 corte:{
  torso(g){D(g,CL,{p:2,g:1.1,ck:.88,s1:.97,h:sin(T*1.2)*.5});D(g,SU,{p:CIV?2:11,w:5.5,m2:TR,s0:.02,s1:.9,v0:-.02,v1:.86,g:1.7,ck:.72});if(!CIV){D(g,TR,{p:1,s0:.55,s1:.96,g:1.9,ck:.6,v0:-1,v1:.95});const a=at(g,.72,.5);P.e(a.x,a.y,a.z+2.6,2.6,3.2,0,TR);lamp(a.x,a.y,a.z+4,1.3,9,.6)}D(g,TR,{s0:.1,s1:.18,g:2.2,p:3,w:2,ck:.6})},
  limb(g,k){if(k==='ft')return D(g,TR,{g:.6,ck:.7});if(k==='ua')return D(g,CL,{p:2,g:1.3,ck:.88});if(k==='fa'){D(g,SK,{p:R.pat});D({...g,u:[3,4,5.5,7],l:[3,4.4,7,9.5+sin(T*1.7+g.sd)]},CL,{p:2,s0:0,s1:.72,h:sin(T*1.7+g.sd),ck:.85,rag:1});D({...g,u:[3,4,5.5,7],l:[3,4.4,7,9.5+sin(T*1.7+g.sd)]},TR,{s0:.64,s1:.74,g:.3,ck:.6});return}D(g,CL,{p:9,w:3,g:.4,ck:.88})},
  shoulder(x,y,z,k){pad(x-1,y+2,z+3,12*k,5*k,.3,CIV?CL:SU,{p:CIV?2:11,w:4,m2:TR,ck:.7});if(!CIV)for(let i=0;i<4;i++){const u=i/3;P.tube(x-6*k+u*11*k,y+5*k+sin(u*PI)*1.5,x-6*k+u*11*k,y+7*k,x-6*k+u*11*k+sin(T*2.4+i)*.8,y+9.5*k,.55,.8,TR,z+5)}},
  waist(x,y,k,hem){const sw=sin(T*1.3)*1.6+(WK!=null?sin(WK)*2:0);D(G(x-1,y-4,1,x-3+sw*.6,hem-2,1,[7.5*k,9*k,10.5*k,13*k,17*k],[7*k,9*k,10*k,11*k,13*k],0,IV(x,y),6),CL,{p:2,rag:3.5,h:sw,ck:.86});D(G(x+3,y-3,5,x+5+sw,hem-6,6,[3.4*k,4*k,4.4*k,4.8*k],[3.4*k,4*k,4.4*k,4.8*k],0,IV(x+4,y+4),7),SU,{p:11,w:6,m2:TR,k:1,rag:1.5,h:sw,ck:.72});D(G(x+3,hem-10,5.4,x+5+sw,hem-7,6.4,[4.6*k,4.8*k],[4.6*k,4.8*k],0,IV(x,hem),7),TR,{k:1,ck:.6})},
  neck(x,y,k,z){if(CIV){D(G(x-1,y+2,z,x,y-3*k,z,[6*k,5.5*k],[5*k,4*k],0,IV(x,y),5),TR,{p:3,w:2,ck:.6});return}for(let i=0;i<(GEN?7:5);i++){const a=-2.75+i*.24;P.tube(x-2,y+2,x+cos(a)*8*k,y-4*k,x+cos(a)*(14+(GEN?5:0)-i)*k,y+sin(a)*(13+(GEN?7:0)+i)*k,1.7*k,.5,i%2?TR:SU,z-6-i*.4)}},
  back(x,y,k){if(CIV)return;const c=[x-3*k,y-16*k],n=GEN?11:7,r0=(GEN?16:12)*k;for(let i=0;i<n;i++){const a=-PI*.98+i/(n-1)*PI*.96+sin(T*.7)*.03,l=r0*(i%2?1.05:1.4);P.seg(c[0]+cos(a)*r0*.62,c[1]+sin(a)*r0*.62,c[0]+cos(a)*l,c[1]+sin(a)*l,1.3*k,.3,TR,-11,-11);if(GEN&&i%2)P.o(c[0]+cos(a)*l,c[1]+sin(a)*l,-10,.8,GL)}P.tube(c[0]-r0*.7,c[1],c[0],c[1]-r0*1.5,c[0]+r0*.7,c[1],1*k,1*k,TR,-11)},
  head(h){const g=h.g;if(CIV){D(g,CL,{p:9,w:3,s0:h.s0,s1:lerp(h.s0,h.s1,.45),g:1.3,ck:.85});return}D(g,BO,{s0:h.e-.2,s1:min(1,h.e+.42),v0:h.ev-.75,v1:h.ev+.95,g:1.5,ck:.6});const a=at(g,h.e+.02,h.ev+.05),b=at(g,h.e-.1,h.ev+.05);P.e(a.x,a.y,a.z+1.6,1.6*HK,1*HK,.3,BK);P.o(a.x+.3,a.y,a.z+2.4,.6*HK,I>.45?M.EYE:GL);const m=at(g,min(.98,h.e+.3),h.ev+.55);P.e(m.x,m.y,m.z+1.4,1.3*HK,.4*HK,.5,BK);for(let i=0;i<2;i++){const d=at(g,h.e+.08+i*.1,h.ev+.4+i*.14);P.e(d.x,d.y,d.z+1.5,.5*HK,1.5*HK,0,TR)}
   const t=at(g,lerp(h.s0,h.s1,.45),-1);P.tube(t.x,t.y+1,t.x-3,t.y-7*HK,t.x-7+sin(T*1.4),t.y-(GEN?17:9)*HK,1.6,.3,TR,h.z);D(g,TR,{p:3,w:2,s0:lerp(h.s0,h.s1,.32),s1:lerp(h.s0,h.s1,.5),g:1.4,ck:.6})}},
 clan:{
  torso(g){D(g,SU,{p:0,g:.7,s0:.02,s1:.6,ck:.82});if(CIV){D(g,CL,{p:9,w:4,s0:.05,s1:.9,g:1.2,v0:-1,v1:.4,ck:.85});return}for(let i=0;i<4;i++)D(g,BO,{s0:.5+i*.1,s1:.545+i*.1,v0:-.35,v1:.95,g:1.6-i*.15,ck:.45});D(g,SU,{s0:.46,s1:.95,v0:-1,v1:-.2,g:1.6,p:4,w:6,ck:.7});D(g,TR,{s0:.3,s1:.38,g:1.5,p:9,w:2.5,ck:.7});
   for(let i=0;i<3;i++){const a=at(g,.32,.1+i*.35);P.tube(a.x,a.y,a.x+sin(T*2+i),a.y+4,a.x+sin(T*2+i)*1.6,a.y+6,.4,.4,SU,a.z+2);P.e(a.x+sin(T*2+i)*1.6,a.y+7.6,a.z+3,1.3,1.6,0,BO);P.o(a.x+sin(T*2+i)*1.6+.4,a.y+7.4,a.z+4.2,.45,BK)}},
  limb(g,k){if(k==='ft')return D(g,SU,{p:10,g:.8,ck:.8});D(g,SK,{p:R.pat});if(k==='th')D(g,SU,{p:0,g:.8,s1:.72,ck:.82});else if(k==='sh'||k==='mt'){D(g,SU,{p:10,s0:.25,s1:.98,g:1.3,ck:.8});if(!CIV)D(g,BO,{s0:.08,s1:.8,v0:-1,v1:-.1,g:1.9,ck:.5});for(let i=0;i<3;i++)D(g,TR,{s0:.34+i*.2,s1:.4+i*.2,g:1.8,ck:.6})}else if(k==='fa'){D(g,SU,{p:9,w:2.6,s0:.2,s1:.9,g:.8,ck:.8});if(!CIV)for(let i=0;i<3;i++){const a=at(g,.3+i*.22,1);spk(a.x,a.y,a.a+.5,5,1,BO,a.z)}}},
  shoulder(x,y,z,k){pad(x-2,y+1,z+2,16*k,7*k,.35,CL,{p:10,g:.5,ck:.85});if(!CIV){pad(x,y-1,z+5,9*k,4.6*k,.3,BO,{ck:.5});P.o(x+2.2*k,y-.6*k,z+9.5*k,1.1*k,BK);P.o(x-1.2*k,y-.2*k,z+9.6*k,1*k,BK);for(let i=0;i<2+GEN;i++)spk(x-3*k+i*3.4*k,y-4*k,-2.1+i*.4,(8+GEN*5)*k,1.4,BO,z+3,.2)}},
  waist(x,y,k,hem){const l=(hem-y)*.5;for(let i=0;i<6;i++){const u=i/5-.5,X=x+u*14*k,w=sin(T*1.8+i)*1.2+(WK!=null?sin(WK+i)*2:0);D(G(X,y-1,3+(i%2)*2,X+u*6+w,y+l*(.7+hash(i,R.seed,4)*.5),3+(i%2)*2,[2.4*k,2.8*k,2*k],[2.4*k,2.8*k,2*k],0,IV(X,y+5),i+2),i%2?CL:SU,{p:i%2?10:0,rag:4,ck:.82})}D(G(x-1,y-3,4,x-1,y+1,4,[8*k,8*k],[7.6*k,8*k],0,IV(x,y),3),TR,{p:9,w:3,k:1,ck:.7})},
  neck(x,y,k,z){D(G(x-3,y+7*k,z,x-.5,y-3*k,z,[13*k,12*k,8*k],[10*k,10*k,6*k],0,IV(x,y),9),CL,{p:10,rag:3,ck:.85})},
  back(x,y,k){if(CIV){pad(x-7*k,y+9*k,-6,15*k,7*k,1.4,SU,{p:9,w:4,ck:.75});return}for(let i=0;i<2+GEN;i++){const X=x-6*k-i*3,a=-1.95+i*.22,L=(36+GEN*10-i*7)*k,ex=X+cos(a)*L,ey=y+10+sin(a)*L;P.seg(X,y+10,ex,ey,.9,.7,TR,-9+i,-9+i);P.e(ex,ey-1,-7+i,2.6*k,3*k,0,BO);P.o(ex+1*k,ey-1,-5+i+2*k,.8*k,BK);P.o(ex-.9*k,ey-1,-5+i+2*k,.7*k,BK);const s=sin(T*1.6+i)*3;D(G(ex+1,ey+4,-9+i,ex-5+s,ey+20*k,-9+i,[3,3.4,3.6,2.4],[3,3.4,3.6,2.4],1.5+s*.4,IV(ex,ey+30),i+5),i%2?SU:CL,{p:i%2?6:2,m2:TR,rag:6,h:s,ck:.8})}},
  head(h){if(CIV){D(h.g,TR,{p:9,w:2,s0:lerp(h.s0,h.s1,.3),s1:lerp(h.s0,h.s1,.48),g:.9,ck:.7});return}D(h.g,BO,{s0:h.s0+.02,s1:min(h.s1,h.e+.05),v0:-1,v1:h.ev-.18,g:1.6,ck:.5});const t=at(h.g,lerp(h.s0,h.s1,.5),-1);for(let i=0;i<2;i++)P.tube(t.x-1,t.y+1,t.x-9*HK,t.y-7*HK,t.x-(2+i*6)*HK,t.y-(15+GEN*8)*HK,2*HK,.4,BO,h.z+(i?-5:3));D(h.g,TR,{s0:h.e-.05,s1:h.e+.02,g:1.9,v1:h.ev+.5,ck:.5})}},
 tecno:{
  torso(g){D(g,CL,{p:3,w:2.4,g:.7,ck:.85});D(g,SU,{p:0,g:1.6,s0:CIV?.1:.3,s1:.93,ck:.68});D(g,TR,{s0:.3,s1:.34,g:2.1,k:1,ck:.6});D(g,SU,{p:4,w:9,s0:.46,s1:.84,v0:-.1,v1:.86,g:2.6,k:1,ck:.55});for(let i=0;i<3;i++){const a=at(g,.54+i*.1,.45);P.o(a.x,a.y,a.z+3,.75,(T*1.3+i*.3)%1<.6?GL:BK)}
   if(!CIV&&!LOD){const a=at(g,.5,.8),b=at(g,.9,-.3);P.tube(a.x,a.y,a.x+7,a.y+3,b.x+4,b.y+3,1.1,1.1,CL,a.z+2,b.z+2,.8,T*3)}},
  limb(g,k){if(k==='ft'){D(g,SU,{g:1.4,ck:.65});D(g,TR,{g:1.7,v0:.55,k:1,ck:.6});return}D(g,CL,{p:3,w:2.1,g:.9,ck:.85});D(g,SU,{p:0,s0:.22,s1:.8,g:1.5,ck:.68});D(g,TR,{s0:.76,s1:.86,g:1.9,k:1,ck:.6});if(k==='th'||k==='ua')D(g,GL,{s0:.46,s1:.5,g:1.75,v0:-.5,v1:.3,clean:1})},
  shoulder(x,y,z,k){pad(x-.5,y+2,z+2,10*k,5.4*k,.35,SU,{ck:.66});pad(x-.5,y+5*k,z+2.4,9*k,1.5*k,.35,TR,{k:1,ck:.6})},
  waist(x,y,k){D(G(x-1,y-4,3,x-1,y+5,3,[8*k,9*k,7*k],[8*k,9*k,7*k],0,IV(x,y),3),SU,{p:0,g:.4,ck:.66});for(let i=0;i<(CIV?2:4);i++)pad(x-7*k+i*4.6*k,y+1,8,4*k,2.6*k,1.5,i%2?TR:CL,{k:1,ck:.6})},
  neck(x,y,k,z){D(G(x-1,y+2.5,z,x,y-2.5*k,z,[9*k,8.6*k,7.6*k],[8.4*k,8*k,7*k],0,IV(x,y),5),TR,{p:3,w:2.2,k:1,ck:.6})},
  back(x,y,k){const n=CIV?1:2;for(let i=0;i<n;i++){const X=x-7*k-i*5*k,z=-5+i*3;D(G(X,y-11*k,z,X-1,y+15*k,z,[2*k,4.4*k,4.6*k,4.4*k,2.4*k],[2*k,4.4*k,4.6*k,4.4*k,2.4*k],0,IV(X,y),i+4),i?SU:GS,{p:0,ck:.6});if(!i)for(let j=0;j<4;j++){const u=(T*.4+j*.26)%1;P.o(X+sin(j*3+T)*2,y+12*k-u*20*k,z+4.8*k,.7,GL)}D(G(X,y-3*k,z,X,y,z,[4.8*k,4.8*k],[4.8*k,4.8*k],0,0,1),TR,{k:1,ck:.6});P.tube(X,y-11*k,X+3,y-20*k,x+3*k,y-9*k,1,1,CL,z,6,.7,T*2)}if(!CIV){P.seg(x-9*k,y-9*k,x-10*k,y-27*k,.6,.4,MT,-6,-6);P.e(x-10*k,y-27*k,-5,3.4*k,1.1*k,-.5+sin(T*.8)*.3,MT)}},
  head(h){if(CIV&&R.v2<.5){D(h.g,SU,{s0:h.s0,s1:lerp(h.s0,h.s1,.5),g:1,ck:.66});return}HEAD.dome=1}},
 chitina:{
  torso(g){D(g,SK,{p:R.pat});D(g,SU,{p:3,w:4.6,s0:.02,s1:.97,v0:-1,v1:CIV?-.1:.35,g:1.5,ck:.68});if(!CIV){D(g,SU,{p:1,s0:.48,s1:.94,v0:-.1,v1:.96,g:1.9,ck:.62});for(let i=0;i<5;i++){const a=at(g,.15+i*.18,-1);spk(a.x,a.y,a.a-.35,(5+sin(i*2)*2+GEN*4),1.6,SU,a.z,.2)}}D(g,TR,{p:7,s0:.1,s1:.4,v0:.3,v1:.95,g:.8,ck:.7})},
  limb(g,k){D(g,SK,{p:R.pat});if(k==='ft')return D(g,SU,{p:3,w:2.4,g:.5,v1:.2,ck:.65});if(CIV&&k!=='sh')return;D(g,SU,{p:3,w:5.5,s0:.12,s1:.86,v0:-1,v1:.5,g:1.3,ck:.66});const a=at(g,k==='sh'||k==='mt'?.1:.82,k==='fa'||k==='ua'?1:-1);spk(a.x,a.y,a.a+(k==='fa'?.6:-.5),5.5,1.5,SU,a.z,.2)},
  shoulder(x,y,z,k){pad(x-1,y,z+3,12*k,6*k,.35,SU,{p:3,w:3,ck:.62});if(!CIV)for(let i=0;i<3;i++)spk(x-5*k+i*3.6*k,y-3*k,-2.3+i*.35,(6+i*2+GEN*5)*k,1.5*k,SU,z+3,.25)},
  waist(x,y,k){for(let i=0;i<4;i++){const u=i/3-.5;D(G(x+u*11*k,y-1,4,x+u*17*k,y+9*k,4,[2.8*k,3.2*k,1.2*k],[2.8*k,3.2*k,1.2*k],0,IV(x,y),i+3),SU,{p:3,w:3,ck:.66})}},
  neck(x,y,k,z){D(G(x-3,y+4,z,x-1,y-4*k,z,[9*k,9*k,5*k],[4*k,5*k,4*k],0,IV(x,y),4),SU,{p:3,w:3,ck:.65})},
  back(x,y,k){const o=CIV?0:.08+n01(T*.35)**6*.35;for(let i=0;i<2;i++){const q=fr(x-1,y-5*k,1.95+o*(i?1.6:.7),k),a=q(0,0),b=q(34,0);D(G(a[0],a[1],i?-9:-2,b[0],b[1],i?-9:-2,[2*k,6*k,8*k,7*k,3*k,.5],[2*k,3.5*k,4*k,4*k,2*k,.5],0,IV(x-6,y+8),i+6),SU,{p:7,ck:.6,m2:TR})}if(o>.12)for(let i=0;i<3;i++){const a=2.1+i*.2+sin(T*50+i)*.12;P.seg(x-2,y-3*k,x-2+cos(a)*30*k,y-3*k+sin(a)*30*k,.4,1.1,GS,-6,-6)}},
  head(h){if(CIV)return;D(h.g,SU,{p:3,w:4,s0:h.s0,s1:h.e-.06,v0:-1,v1:.4,g:1.2,ck:.62});const t=at(h.g,lerp(h.s0,h.s1,.35),-.95);for(let i=0;i<(GEN?3:1);i++)P.tube(t.x,t.y+1,t.x-4*HK,t.y-8*HK,t.x+(3-i*8)*HK,t.y-(13+GEN*6-i*2)*HK,2.1*HK,.35,SU,h.z+2-i*4)}},
 veli:{
  torso(g){D(g,CL,{p:9,w:4,g:.9,ck:.88});D(g,SU,{p:2,s0:.4,s1:.98,g:1.8,v0:-1,v1:.5,ck:.82,h:sin(T)*.6});D(g,TR,{p:9,w:2,s0:.24,s1:.33,g:1.8,ck:.75});if(!CIV&&!LOD)for(let i=0;i<4;i++){const a=at(g,.4+i*.06,.2+i*.2),w=sin(T*1.7+i)*1.2;P.tri(a.x-1.2,a.y,a.x+1.2,a.y,a.x-1.2+w,a.y+8,a.z+3,-.3,0,BO);P.tri(a.x+1.2,a.y,a.x-1.2+w,a.y+8,a.x+1.2+w,a.y+8,a.z+3,-.3,0,BO);P.e(a.x+w*.5,a.y+4,a.z+3.6,.35,1.8,0,SU)}},
  limb(g,k){D(g,CL,{p:9,w:3.4,g:k==='ft'?.3:.6,ck:.88});if((k==='fa'||k==='sh')&&!LOD){const a=at(g,.75,1);for(let i=0;i<2;i++)P.tube(a.x,a.y,a.x-3-i,a.y+4,a.x-4-i*2+sin(T*2+i+g.sd)*2,a.y+10+i*3,.8,.4,CL,a.z,a.z,1,T*2+i)}},
  shoulder(x,y,z,k){pad(x-2,y+2,z+1.5,15*k,6*k,.4,SU,{p:2,ck:.82});if(!CIV){pad(x,y+5*k,z+4,9*k,1*k,.5,TR,{ck:.7})}},
  waist(x,y,k,hem){const s=sin(T*1.1)*2+(WK!=null?sin(WK)*2:0);D(G(x-1,y-4,1,x-5+s,hem-4,0,[7*k,8*k,11*k,14*k],[7*k,8*k,8*k,7*k],0,IV(x,y),4),SU,{p:2,rag:10,h:s,ck:.84});D(G(x+2,y-2,5,x+3+s*.6,hem-13,5,[2.6*k,3*k,2.6*k],[2.6*k,3*k,2.6*k],0,IV(x,y+6),8),CL,{p:9,w:3,rag:6,ck:.86})},
  neck(x,y,k,z){D(G(x-3,y+5,z,x-1,y-4*k,z,[11*k,10*k,8*k],[9*k,8*k,5*k],0,IV(x,y),6),SU,{p:2,rag:2,ck:.82})},
  back(x,y,k){if(CIV)return;const s=sin(T*1.25)*.12;P.tube(x-4*k,y+4,x-17*k,y-20*k,x-3*k,y-27*k,1.1,.7,TR,-10);for(let i=0;i<1+GEN;i++){const q=fr(x-3*k-i*9*k,y-(27-i*7)*k,s*(i+1)+PI/2),a=q(4*k,0),b=q(12*k,0);P.seg(...q(0,0),...a,.35,.35,TR,-9,-9);D(G(a[0],a[1],-8,b[0],b[1],-8,[1.6*k,3*k,3*k,1.4*k],[1.6*k,3*k,3*k,1.4*k],0,0,3),TR,{p:12,k:1});P.o(...q(8*k,0),-5,1.7*k,GL);P.glow(...q(8*k,0),13*k,R.accent+'',.6+.15*sin(T*7+i))}},
  head(h){const g=h.g;D(g,SU,{p:2,s0:max(0,h.s0-.02),s1:h.e+.03,g:2.6,v0:-1,v1:1,ck:.82});D(g,SU,{p:2,s0:h.e,s1:min(1,h.e+.16),g:2.9,v0:-1,v1:-.45,ck:.82});if(!CIV){D(g,BK,{s0:h.e+.03,s1:min(1,h.e+.3),v0:-.6,v1:.7,g:.5,clean:1});for(let i=0;i<3;i++){const a=at(g,h.e+.12,-.15+i*.28);P.o(a.x,a.y,a.z+1.4,.65*HK,I>.4+i*.1?M.EYE:GL)}}}}
};
// ---- arti ----
const C=()=>DRESS[R.cult];
const limb=(g,k)=>{D(g,R.cult==='corte'&&k!=='fa'?CL:SK,{p:R.pat});C().limb(g,k);if(I>0)segs.push(g)};
function foot(x,y,z,k,iv,bare){
 if(bare||iv>.6){for(let i=0;i<3;i++){const a=(i-1)*2.1*k;D(G(x-1,y-2.6*k,z+a,x+(5.4+i*.8)*k,y-.8*k,z+a*1.4,[1.7*k,1.5*k,.9*k],[1.5*k,1.4*k,.7*k],-.6*k,iv,i+2),SK,{p:R.pat});spk(x+(5+i*.8)*k,y-1.1*k,.25,(2.6+iv*4)*k,.8*k,BO,z+a*1.4+.5)}return}
 limb(G(x-3.4*k,y-2.1*k,z,x+7*k,y-1.2*k,z,[2*k,3.1*k,2.6*k,1.9*k,.8*k],[1.9*k,2*k,1.2*k,1.2*k,.9*k],0,iv,3),'ft')}
// st: 0 piantigrado, 1 digitigrado, 2 zampa anteriore, 3 colonna
function leg(hx,hy,fx,fy,z,st,k,r=1,bare=R.cult==='clan'||R.cult==='chitina'){
 const iv=IV(hx,hy+8),iv2=IV(fx,fy-8),sd=(z>0?3:7)+st;
 if(st===1){const ax=fx-6.5*k,ay=fy-10.5*k,d=hypot(ax-hx,ay-hy),[kx,ky]=knee(hx,hy,ax,ay,max(d*.54,12*k),max(d*.54,12*k),-1);
  limb(G(hx,hy,z*.6,kx,ky,z,[5.4*r,6.6*r,6*r,4.4*r,3.4*r],[5.6*r,6.6*r,5*r,3.4*r,2.8*r],0,iv,sd),'th');limb(G(kx+.6,ky-1,z,ax,ay+.5,z,[3.2*r,3.8*r,2.9*r,2*r,1.8*r],[3.4*r,4.4*r,3.4*r,2.2*r,2.2*r],0,iv2,sd+1),'sh');limb(G(ax-.8,ay-1.4,z,fx,fy-1.5,z,[2.1*r,1.8*r,1.7*r,2*r],[2.6*r,1.9*r,1.7*r,2*r],0,iv2,sd+2),'mt');foot(fx,fy,z,k*.95*r**.5,iv2,bare);return}
 const ay=fy-3*k,d=hypot(fx-hx,ay-hy),[kx,ky]=knee(hx,hy,fx-1,ay,max(d*.525,9*k),max(d*.525,9*k),st===2?1:-1);
 if(st===3){limb(G(hx,hy,z*.6,kx,ky+1,z,[8*r,9*r,8*r,6.6*r],[8*r,9*r,8*r,6.4*r],0,iv,sd),'th');limb(G(kx,ky-1.5,z,fx-1,ay+1.8,z,[6.4*r,7*r,6*r,6.4*r],[6.2*r,7*r,6*r,6.6*r],0,iv2,sd+1),'sh')}
 else{limb(G(hx,hy,z*.6,kx,ky+1,z,[5*r,6.2*r,5.6*r,4.4*r,3.7*r],[5.2*r,6*r,5*r,4*r,3.2*r],0,iv,sd),'th');limb(G(kx,ky-1.4,z,fx-1,ay+1,z,[3.7*r,3.5*r,3*r,2.4*r,2.2*r],[3.3*r,4.7*r,4.2*r,2.7*r,2.3*r],0,iv2,sd+1),'sh')}
 foot(fx,fy,z,k*(st===3?1.5:1),iv2,bare)}
function hand(x,y,z,a,k,iv,grip){D(G(x-cos(a)*2*k,y-sin(a)*2*k,z,x+cos(a)*3*k,y+sin(a)*3*k,z,[1.5*k,2.3*k,1.8*k],[1.5*k,2.1*k,1.6*k],0,iv,5),SK,{p:R.pat});if(LOD)return;
 for(let i=0;i<4;i++){const b=grip?a+1.5+i*.12:a-.5+i*.36+sin(T*1.6+i+x)*.12+jk(i+60,.5),l=(grip?3:4.6)*k*(1+iv*.9),X=x+cos(a)*2.4*k+(grip?i*1.1-1.6:0),Y=y+sin(a)*2.4*k+(grip?-1.4:(i-1.5)*.8*k);P.tube(X,Y,X+cos(b)*l*.6,Y+sin(b)*l*.6,X+cos(b+.5)*l,Y+sin(b+.5)*l,.95*k,.6*k,iv>.55+i*.1?FL:SK,z+1.4+i*.3);if(iv>.4)spk(X+cos(b+.5)*l,Y+sin(b+.5)*l,b+.6,3.4*iv*k,.6*k,BO,z+2)}}
// braccio; a infezione alta si allunga, si spacca e finisce in artigli o frusta
function arm(sx,sy,hx,hy,z,k,L,i,grip){
 const iv=IV(sx+4,sy+6),mu=ease(clamp((iv-.62)/.3));if(mu>0){hx=lerp(hx,sx+(i%2?15:19)+sin(T*1.3+i*2)*4,mu);hy=lerp(hy,sy+(i%2?21:25)+sin(T*1.7+i)*3,mu);L*=1+mu*.32}
 hx+=jk(i+10,2.4);hy+=jk(i+14,2);const[ex,ey]=knee(sx,sy,hx,hy,L,L,1),r=k*(1+iv*.12);
 limb(G(sx,sy,z*.6,ex,ey,z,[3.6*r,4.1*r,3.4*r,2.6*r],[3.8*r,4*r,3*r,2.5*r],0,iv,i+11),'ua');limb(G(ex,ey-.4,z,hx,hy,z+1,[2.7*r,3.3*r,2.6*r,1.8*r],[2.6*r,3.1*r,2.3*r,1.7*r],0,iv,i+15),'fa');
 const a=atan2(hy-ey,hx-ex);
 if(mu>.5&&(i+R.mal)%2===0){const g=(mu-.5)*2;for(let j=0;j<3;j++)ten(hx,hy,z+j,a-.5+j*.5,(17+j*6)*g*k,1.9*k,j===1?ME:FL,j*2+i,{curl:j-1.4,hook:3.4*k})}
 else if(mu>.5){for(let j=0;j<3;j++)spk(hx,hy,a-.45+j*.42+sin(T*2.2+j)*.12,(15-j*2)*mu*k,1.8*k,BO,z+2+j,.2);blob(hx,hy,z+2,3.6*k,3*k,a,FL,i)}
 else hand(hx,hy,z+1,a,k,iv,grip)}

// ---- armi ----
function gun(x,y,a,z,k=1){
 const fl=ease(clamp((I-.55)/.25));if(I>.86)return;if(FIRE){x-=1.6*k*(hash(floor(T*20),1,2));a-=.03}a+=jk(30,.35)+fl*.5;y+=fl*3;const q=fr(x,y,a,k),L=(ax,ay,bx,by,u,l,dz=0)=>LG(q,ax,ay,bx,by,z+dz,z+dz,u,l,k,0,0,3);let mx=22,my=-1;
 if(R.gun==='fucile'){D(L(-13,2.4,-3,.6,[2.8,2.2,1.6],[2.8,2.2,1.6]),SU,{k:1,p:4,w:5});D(L(-4,0,10,-.8,[2.7,2.9,2.2],[2.6,2.3,2]),MT,{k:1,p:4,w:5,sd:2});D(L(9,-1,17,-1.3,[2.1,1.9],[2.1,1.9]),SU,{k:1,p:3,w:2});D(L(16,-1.4,25,-1.7,[1,.9],[1,.9]),MT,{k:1});D(L(24,-1.7,27,-1.8,[1.6,1.6],[1.6,1.6]),MT,{k:1,p:3,w:1.5});D(L(3,2,5.4,8.5,[1.9,1.7],[1.9,1.7],-.5),MT,{k:1,p:3,w:2});D(L(-1,-3.6,6,-3.9,[1.3,1.3],[1.3,1.3]),BK,{k:1});P.o(...q(6.4,-3.9),z+1,1*k,GL);D(L(0,.2,6,-.1,[.55,.55],[.55,.55],2.9),GL,{});mx=28;my=-1.8}
 else if(R.gun==='alabarda'){D(L(-24,3,30,-1.6,[.95,.95],[.95,.95]),TR,{p:9,w:3});D(L(-28,3.3,-23,3,[.4,1.7,1],[.4,1.7,1]),TR);D(L(27,-1.6,46,-7,[1.4,6.4,6,2.6,.3],[1.4,2,1.6,.8,.3],.6),MT,{p:7,k:1});D(L(27,-1.6,46,-7,[1.4,6.4,6,2.6,.3],[1.4,2,1.6,.8,.3],1.1),GL,{v0:-1,v1:-.74,g:.3});D(L(28,-.8,33,7,[1.4,1.6,.3],[1.4,1.2,.3]),MT,{});lamp(...q(27,-1.6),z+2,1.7*k,10*k,.7);mx=46;my=-7}
 else if(R.gun==='arpione'){D(L(-16,2,27,-1.4,[1.3,1.5,1.2],[1.3,1.5,1.2]),TR,{p:9,w:4});D(L(26,-1.4,43,-3,[1.2,3,1.6,.2],[1.2,3,1.6,.2]),BO,{p:7});for(let i=0;i<3;i++)spk(...q(29+i*3.4,-1.6-i*.3),PI+a+(i%2?.7:-.7),6*k,.8*k,BO,z+.5);D(L(-6,3,6,1.8,[2.6,3.2,2.6],[2.6,3.2,2.6],1),SU,{p:9,w:2});P.tube(...q(6,2),...q(14,11+sin(T*2)*1.5),...q(26,-1),.5*k,.5*k,CL,z+1);mx=43;my=-3}
 else if(R.gun==='cannone'){D(L(-11,.6,7,0,[3,4.6,4.8,4.2],[3,4.4,4.4,3.6]),SU,{p:0,k:1});D(L(-8,.5,-2,.3,[4.9,5],[4.7,4.7]),TR,{k:1,p:3,w:2});D(L(6,0,20,-.4,[3,2.7,2.7],[3,2.7,2.7]),MT,{p:3,w:3.2,k:1});for(let i=0;i<3;i++){const s=(T*2.4+i/3)%1;D(L(8+i*4,0,9.3+i*4,0,[3.2,3.2],[3.2,3.2]),s<.45||FIRE?GL:BK)}D(L(19,-.4,24,-.5,[3,4.2],[3,4.2]),SU,{k:1});P.e(...q(24,-.5),z+3.4*k,1.3*k,3*k,a,BK);D(L(-3,6,6,5.6,[1.2,2.6,2.6,1.2],[1.2,2.6,2.6,1.2],1),GS);mx=25;my=-.5}
 else if(R.gun==='pungiglione'){D(L(-12,1,10,0,[1.6,5,5.4,3.4,2.4],[1.4,3,3.2,2.6,2.2]),SU,{p:3,w:3.6});D(L(9,0,30,-3,[2.6,2,1.2,.3],[2.4,1.8,1,.3]),BO,{p:7});const s=1+sin(T*4.4)*.12;P.e(...q(0,3.4),z+2.4,4.4*k*s,2.6*k*s,a,GL);for(let i=0;i<4;i++)spk(...q(-6+i*4,-4.4),a-1.9,3.4*k,.8*k,SU,z);mx=30;my=-3}
 else{D(L(-12,1,12,-.4,[1.4,2.2,2,1.6],[1.4,2.2,2,1.6]),MT,{p:9,w:4,k:1});D(L(11,-.6,21,-.8,[2,3.8,3.8,2],[2,3.8,3.8,2]),TR,{p:12,k:1});P.o(...q(16,-.7),z+2.6*k,1.6*k,M.FIRE);const f=n01(T*3.1)*.6;P.tube(...q(21,-.8),...q(23.5,-1.6),...q(25+f*2,-3-f*2),1.2*k,.4,M.FIRE,z+1);P.glow(...q(22,-1),9*k,'255,150,50',.5);D(L(-6,6.5,3,6,[1,2.7,2.7,1],[1,2.7,2.7,1],1),TR,{p:3,w:3});P.tube(...q(-8,2),...q(-14,14),...q(-20,4),1,1,CL,z-3);mx=22;my=-1}
 if(FIRE){const[X,Y]=q(mx+1,my),h=hash(floor(T*22),4,1);if(R.gun==='incensiere'){for(let i=0;i<7;i++){const u=(T*2.6+i/7)%1,p=q(mx+u*34,my-u*3+sin(i*5+T*9)*4*u);blob(p[0],p[1],z+2,(2+u*6)*k,(1.6+u*4)*k,a,M.FIRE,i,{p:0})}P.glow(...q(mx+16,my),34*k,'255,130,40',.9)}
  else if(R.gun==='alabarda'){P.tube(X,Y,...q(mx+14,my-6+h*12),...q(mx+28,my+h*6-3),1.2*k,.4,GL,z+3,z+3,3,T*30);P.glow(X,Y,18*k,R.accent+'',1)}
  else{P.e(...q(mx+4,my),z+2,(5+h*3)*k,1.6*k,a,M.FIRE);P.e(...q(mx+2.4,my),z+2,1.6*k,(3+h*2)*k,a,GL);P.glow(X,Y,(15+h*8)*k,R.accent+'',1)}}
 if(fl>0)for(let i=0;i<5;i++)ten(...q(-4+i*3,1),z+3,a+(i%2?-1.4:1.3),(5+i*1.6)*fl*k,1.4*k*fl,i%2?ME:FL,i,{curl:i%2?2.4:-2.4,suck:0})
}

// ---- teste ----
const hd=(g,s0,s1,e,ev)=>({g,s0,s1,e,ev});
function crest(q,h,z,k){
 const m=R.crest,t=s=>at(h.g,s,-1);if(m==='niente')return;
 if(m==='antenne')for(const s of[0,1]){const p=t(lerp(h.s0,h.s1,.75-s*.2));P.tube(p.x,p.y+1,p.x+(4-s*7)*k,p.y-9*k,p.x+(9-s*12)*k+sin(T*2.3+s)*2,p.y-13*k+jk(s+70,3),.9*k,.45*k,S2,z+(s?-4:3));P.o(p.x+(9-s*12)*k+sin(T*2.3+s)*2,p.y-13*k+jk(s+70,3),z+(s?-3:4),1.1*k,I>.5?FL:GL)}
 if(m==='cresta')for(let i=0;i<7;i++){const p=t(h.s0+.05+i*.1);D(G(p.x+1,p.y+2*k,z-2,p.x-(4-i*.3)*k,p.y-(5+sin(i*.9)*4.5+sin(T*1.5+i*.6)*.6)*k,z-2,[1.7*k,1.4*k,.3],[1.7*k,1.4*k,.3],0,IV(p.x,p.y),i),S2,{p:7})}
 if(m==='corna')for(const s of[0,1]){const p=t(lerp(h.s0,h.s1,.6));D(G(p.x,p.y+1.5*k,z+(s?-5:3),p.x-(7+s*3)*k,p.y-13*k,z+(s?-5:3),[2.4*k,2*k,1.2*k,.2],[2.4*k,2*k,1.2*k,.2],(s?3:4.5)*k,0,2),BO,{p:3,w:2.4})}
 if(m==='barbigli')for(let i=0;i<5;i++){const p=q(.55-i*.16,.55+.05*(i%2));ten(p[0],p[1],z+4-i,1.5+i*.1,(8+(i%3)*3)*k,1.1*k,I>.55&&i%2?FL:S2,i*1.7,{curl:.6,p:0,suck:0})}
 if(m==='creste')for(const s of[0,1]){const w=sin(T*1.7+s)*.12,p=at(h.g,lerp(h.s0,h.s1,.45),.1);for(let i=0;i<5;i++){const a=2.3+i*.27+w,l=(12-abs(i-2)*1.6)*k,z1=z+(s?-6:5*k);P.seg(p.x,p.y,p.x+cos(a)*l,p.y+sin(a)*l,.9*k,.4*k,S2,z1,z1);if(i)P.tri(p.x,p.y,p.x+cos(a)*l*.86,p.y+sin(a)*l*.86,p.x+cos(a-.27)*l*.86,p.y+sin(a-.27)*l*.86,P.z*0+z1-.4,-.4,-.2,i%2?SK:S2)}}}
function skull(x,y,z,k,a,iv){ // k = raggio
 const q=fr(x,y,a,k),r=HK,sk={p:R.pat},op=.05+iv*.25+n01(T*.23)**14*.1+max(0,jk(20,.25));let h,g,n=R.eyes;const L=(...v)=>LG(q,v[0],v[1],v[2],v[3],z+(v[8]||0)*k,z+(v[8]||0)*k,v[4],v[5],k,v[6]||0,iv,v[7]||1);
 const E=(g,s,v,w,i,aa=0)=>{const p=at(g,s,v,.95);reye(p.x,p.y,p.z-w*.2,w*k,i,iv,a+aa)};
 const teeth=(g,s0,s1,v,n,l,up)=>{for(let i=0;i<n;i++){const p=at(g,lerp(s0,s1,i/(n-1)),v);spk(p.x,p.y,a+(up?-1.6:1.6)+(hash(i,3,4)-.5)*.4,l*k*(.6+hash(i,1,R.seed)*.7)*(1+iv*.8),.09*k+.2,BO,p.z+.6*k)}};
 switch(R.head){
  case'martello':g=L(-1.45,-.72,1.5,-.42,[.2,.38,.3,.28,.4,.26],[.26,.4,.36,.36,.44,.3],.12,2,.15);{const n=LG(q,-.25,-.6,.2,1,z,z,[.5,.52,.5,.42],[.45,.5,.52,.4],k,0,iv,4);n.inv=1;D(n,SK,sk);const j=L(.1,.55+op,.62,.85+op,[.2,.22,.1],[.2,.2,.1],0,5,.25);P.e(...q(.45,.62),z+.42*k,.3*k,(.08+op)*k,a+.3,BK);D(j,SK,sk);for(let i=0;i<4;i++){const p=q(.3+i*.1,.72);ten(p[0],p[1],z+.5*k,1.4,k*.5,.1*k,S2,i,{suck:0,p:0})}}D(g,SK,sk);D(g,S2,{p:13,v0:-1,v1:-.5,g:.2});h=hd(g,.16,.8,.93,0);E(g,.95,-.1,.2,0);E(g,.07,.1,.17,1);if(n>3)E(g,.72,.25,.12,2);break;
  case'cono':g=L(-1.05,-1.95,.28,.95,[.08,.3,.52,.72,.74,.5],[.08,.24,.4,.56,.62,.42],.12);g.inv=1;D(g,SK,{p:3,w:4.4*r});D(g,S2,{p:13,v0:-1,v1:-.45,g:.15});h=hd(g,.12,.6,.66,.42);for(let i=0;i<n;i++)E(g,.62+i*.07,.55-i*.28,.15-i*.012,i);P.e(...q(.62,.68),z+.5*k,(.1+op*.6)*k,.3*k,a+.1,BK);for(let i=0;i<5;i++){const p=q(.6,.46+i*.1);spk(p[0],p[1],a+.5-i*.15+sin(T*3+i)*.2,.34*k,.08*k,S2,z+.55*k)}break;
  case'becco':g=L(-1,-.3,.62,.05,[.25,.68,.8,.68,.44],[.3,.56,.62,.56,.4]);D(g,SK,sk);D(g,S2,{p:10,s0:.02,s1:.5,v0:-1,v1:.2,g:.3});{const j=L(.2,.32+op*.4,1.15,.5+op*1.5,[.2,.2,.12,.03],[.22,.22,.12,.03],0,3,.05);D(j,S2,{p:3,w:4});P.tube(...q(.3,.3),...q(.8,.3+op),...q(1.05+sin(T*3)*.05,.35+op),.1*k,.05*k,GU,z+.1*k);D(L(.32,-.14,1.62,.52,[.44,.46,.36,.2,.03],[.22,.22,.14,.06,.02],-.14,6,.12),R.v2<.5?BO:S2,{p:7})}h=hd(g,.03,.58,.62,-.12);for(let i=0;i<min(3,n);i++)E(g,.7-i*.13,-.18+i*.3,.19-i*.04,i);break;
  case'seppia':g=L(-1.4,-1.12,.5,.12,[.1,.46,.78,.84,.62],[.08,.34,.6,.72,.6]);D(g,SK,{p:R.pat===3?6:R.pat});h=hd(g,.1,.62,.76,-.02);for(let i=0;i<(LOD?4:8);i++){const p=q(.62-i*.13,.38+.1*(i%2));ten(p[0],p[1],z+(i%2?.55:.2)*k,1.15+i*.13-jk(i,.6),(1.35+(i%3)*.35)*k,(.19-(i%2)*.03)*k,iv>.35+i*.07?FL:i%2?S2:SK,i*1.3,{curl:.9-i*.22,p:3,w:2.2})}E(g,.8,-.1,.24,0,.35);if(n>3)E(g,.68,.3,.12,1);for(let i=0;i<3;i++){const p=at(g,.52+i*.06,.5);P.e(p.x,p.y,p.z,.05*k,.16*k,a+.4,BK)}break;
  case'teschio':g=L(-.95,-.42,.72,.02,[.3,.7,.76,.72,.5],[.3,.5,.5,.44,.42]);{const j=L(-.3,.5+op*.5,.86,.62+op*1.3,[.3,.24,.2,.12],[.3,.34,.28,.12],0,4,.05);D(j,BO,{p:13});P.e(...q(.4,.46+op*.5),z+.5*k,.46*k,(.1+op*.7)*k,a+op,BK);teeth(j,.45,.98,-1,6,.16,1);D(g,BO,{p:13,w:5});teeth(g,.62,1,.95,6,.2)}D(L(.05,-.42,.86,-.12,[.12,.2,.14],[.12,.16,.1],0,3,.55),BO,{p:0});P.e(...q(.42,-.06),z+.62*k,.27*k,.21*k,a+.3,BK);P.e(...q(.82,.16),z+.42*k,.08*k,.14*k,a+.5,BK);h=hd(g,.03,.6,.78,.02);if((T*.23+R.v2)%1<.96)iv>.4?eye(...q(.42,-.06),z+.7*k,.2*k,1):P.o(...q(.46,-.06),z+.8*k,max(.7/P.s,.085*k),GL);D(g,SK,{p:13,s1:.42,g:.25});break;
  case'grappolo':g=L(-1,-.45,.85,.25,[.3,.7,.84,.72,.34],[.3,.6,.72,.62,.34]);D(g,SK,sk);h=hd(g,.02,.5,.72,-.1);{const N=5+n;for(let i=0;i<N;i++)E(g,.58+hash(i,R.seed,1)*.36,-.72+hash(i,R.seed,2)*1.15,.08+hash(i,R.seed,3)*.12,i)}for(let i=0;i<4;i++){const p=q(.7-i*.12,.42+i*.04),s=sin(T*2.4+i*1.4)*.25;P.tube(p[0],p[1],...q(1.05-i*.16,.62+s*.2),...q(.92-i*.22,1.02+s*.4),.12*k,.05*k,i%2?SK:S2,z+(.6-i*.1)*k)}break;
  case'fessura':g=L(-.42,-1.3,.12,1,[.22,.56,.66,.6,.46,.34],[.26,.66,.84,.78,.62,.36]);g.inv=1;D(g,SK,{p:13});D(g,S2,{p:3,w:3.4,v0:-1,v1:-.42,g:.25});h=hd(g,.03,.3,.42,.45);{const p=at(g,.46,.45),bl=(T*.21+R.v2)%1>.96?.1:1;P.e(p.x,p.y,p.z-.12*k,.3*k,.56*k,a+.12,BK);if(iv>.45)eye(p.x,p.y,p.z,.3*k,2);else{P.e(p.x+.03*k,p.y,p.z+.1*k,.19*k*bl,.46*k,a+.12,GL);P.e(p.x+.05*k+sin(T*.7)*.05*k,p.y,p.z+.25*k,max(.45/P.s,.05*k)*bl,.36*k,a+.12,BK)}for(const s of[-1,1])D(LG(q,.28+s*.22,-.92,.3+s*.2,.32,p.z+.1*k,p.z+.1*k,[.06,.12,.06],[.06,.12,.06],k,s*.1,iv,3),SK)}P.e(...q(.42,.72),z+.42*k,.2*k,(.04+op*.5)*k,a+.1,BK);break;
  default:if(R.head==='mantide'){g=L(-.45,-.62,.55,1.12,[.42,.72,.6,.36,.16],[.4,.62,.5,.3,.12]);g.inv=1;D(g,SK,{p:13});h=hd(g,0,.34,.3,.3);for(const s of[1,0]){const p=q(s?.42:-.5,-.5);const e=G(p[0]-.1*k,p[1]-.5*k,z+(s?.45:.1)*k,p[0]+.22*k,p[1]+.52*k,z+(s?.45:.1)*k,[.1*k,.36*k,.34*k,.1*k],[.1*k,.4*k,.36*k,.1*k],0,iv,s+3);D(e,I>.5?GU:S2,{p:12});D(e,GL,{p:12,v0:-.55,v1:-.1,s0:.2,s1:.55+sin(T*.6)*.1,g:.12,clean:1})}for(const s of[0,1]){const m=sin(T*3.2)*.12*(s?1:-1);P.tube(...q(.4+s*.12,.85),...q(.75+s*.15,1.05+m),...q(.5+s*.2,1.4+m),.13*k,.05*k,BO,z+(.3-s*.3)*k)}for(const s of[0,1])P.tube(...q(-.05+s*.2,-1),...q(.4-s*.5,-2),...q(1.3-s*1.6+sin(T*2+s)*.12,-2.3-s*.2),.07*k,.04*k,S2,z+(s?-.2:.3)*k);break}
   g=L(-1.8,-.85,.98,.2,[.12,.46,.7,.74,.6,.4,.17],[.08,.28,.44,.54,.5,.36,.14]);{const j=L(-.2,.46+op*.3,.92,.52+op*1.7,[.18,.2,.13,.05],[.22,.24,.15,.05],0,4,-.05);P.e(...q(.42,.42+op*.4),z+.25*k,.5*k,(.06+op*.6)*k,a+op*.8,BK);D(j,SK,sk);D(g,SK,sk);teeth(g,.66,.97,.98,7,.15);teeth(j,.4,.95,-1,5,.13,1)}D(g,S2,{p:13,v0:-1,v1:-.42,s1:.8,g:.2});h=hd(g,.1,.66,.7,-.16);for(let i=0;i<n;i++)E(g,.68+i*.065,-.3+i*.1,.14-i*.014,i,.35);for(let i=0;i<2;i++){const p=at(g,.95-i*.02,-.25);P.e(p.x-i*2,p.y,p.z+.5,.05*k,.05*k,0,BK)}
 }
 h.z=z;return h}
// la testa si apre: petali di pelle fuori, carne e denti dentro
function flower(x,y,z,k,a,b){
 const o=.9+sin(T*1.15)*.1+max(0,jk(80,.5)),n=6,base=a-1.05;
 for(let i=0;i<n;i++){const front=i%2,sp=((i+.5)/n-.5)*2,an=base+sp*(.35+1.35*b*o)+sin(T*1.7+i*1.9)*.07,L=k*(1.15+1.25*b)*(1+(hash(i,R.seed,7)-.5)*.35),cu=sp*(b*1.15)*k*.42;
  const ex=x+cos(an)*L,ey=y+sin(an)*L,g=G(x+cos(an)*k*.1,y+sin(an)*k*.1,z+(front?.45:-.2)*k,ex,ey,z+(front?.8:-.1)*k,[.3*k,.52*k,.5*k,.34*k,.1*k],[.3*k,.52*k,.5*k,.34*k,.1*k],-cu,.55+.4*b,i+4);
  D(g,front?SK:FL,{p:front?R.pat:7,ck:.95});if(!front||b>.5){D(g,ME,{p:3,w:2.6,s0:.12,s1:.93,gk:.68,dz:front?.5*k:1.2});D(g,GU,{p:7,s0:.1,s1:.75,gk:.22,dz:front?.75*k:2})}
  if(!LOD)for(let j=1;j<5;j++)for(const s of[-1,1]){const p=at(g,.3+j/7,s*.94);spk(p.x,p.y,an-s*(1.05-j*.08)+PI*0,k*(.34-j*.03)*b,.07*k+.2,BO,p.z+(front?.4:.9)*k)}}
 blob(x+cos(a)*k*.1,y+k*.1,z+.3*k,.72*k,.62*k,a,FL,2);P.e(x+cos(base)*k*.28,y+sin(base)*k*.3,z+.75*k,.42*k*b,.34*k*b,base,BK);
 for(let i=0;i<4;i++)ten(x+cos(base)*k*.2,y+sin(base)*k*.2,z+(.8+i*.06)*k,base-.75+i*.5,k*(1.7+(i%2)*.8)*b,.15*k,i%2?ME:GU,i*1.9,{curl:(i-1.5)*.9,sp:1.4,hook:i%2?.3*k:0,suck:0});
 for(let i=0;i<4;i++){const an=base+(i-1.5)*.62;eye(x+cos(an)*k*.46,y+sin(an)*k*.44,z+(1+.05*i)*k,k*(.13+hash(i,R.seed,2)*.08)*b,i)}}
function dome(x,y,r,z){ // casco di vetro: bordo netto, riflessi, interno a retino
 const B=P.b,X=P.X(x),Y=P.Y(y),q=r*P.s,w=B.w,z1=P.z+(z+r*1.3)*P.s;for(let py=max(0,ceil(Y-q));py<=min(B.h-1,Y+q);py++)for(let px=max(0,ceil(X-q));px<=min(w-1,X+q);px++){
  const u=(px-X)/q,v=(py-Y)/q,d=u*u+v*v;if(d>1||v>.8)continue;const i=py*w+px,e=sqrt(d),ang=atan2(v,u);let t=null;
  if(e>1-max(1.3/q,.05))t=ang<-1&&ang>-2.9?1.5:-1;else if(e>.78&&e<.88&&ang<-1.7&&ang>-2.75)t=2.4;else if(e>.68&&e<.73&&ang<-2&&ang>-2.5)t=1.6;else if(e>.8&&ang>-.4&&ang<.7&&(px+py)%2===0)t=-1;else if(v>.35+sin(u*5+T*2)*.04&&(px+py*2)%4===0)t=0;
  if(t===null)continue;B.z[i]=z1;B.m[i]=GS;B.a[i]=u*.9;B.b[i]=v*.9;B.c[i]=.55;B.t[i]=t*3}}
function head(x,y,z,k,a){
 HK=k/8;HEAD={x,y,k,dome:0};x+=jk(1,2);y+=jk(2,1.6);a+=jk(3,.7)+I*.16;const iv=IV(x-3,y+2),b=clamp((I-.76)/.24);
 if(b>.12){flower(x,y,z,k,a,lerp(.45,1,ease(clamp((b-.12)/.8))));return}
 const h=skull(x,y,z,k,a,iv),worn=!CIV&&(R.cult==='veli'||R.cult==='corte'||R.helm||GEN)||CIV&&R.cult==='veli'&&R.v2<.6;
 if(!worn||R.cult==='chitina'||R.cult==='tecno')crest(fr(x,y,a,k),h,z,HK);if(worn||CIV)C().head(h);
 if(HEAD.dome&&I<.6){const g=h.g,r=max(1.35*k,hypot(g.bx-g.ax,g.by-g.ay)*.56);dome((g.ax+g.bx)/2+.08*k,(g.ay+g.by)/2,r,z)}
 if(I>.5){const o=ease(clamp((I-.5)/.26)),n=9;for(let i=0;i<n;i++){const s=.22+i/(n-1)*.72,p=at(h.g,s,-.42+sin(i*1.9)*.16+sin(T*3+i)*.03),w=sin((i+.6)/n*PI)*.17*k*o;P.o(p.x,p.y,p.z-.2*k,w*1.5+.03*k,GU);P.e(p.x,p.y,p.z+w*.7,w*1.3,w*(1+.3*sin(T*4+i)),a,BK);if(i%2&&!LOD)for(const e of[-1,1])spk(p.x,p.y+e*w*1.2,a+e*1.5+PI,w*1.7,.05*k+.15,BO,p.z+w*1.5)}
  for(let i=0;i<3;i++){const p=at(h.g,.4+i*.2,-.4);ten(p.x,p.y,p.z+.1*k,-1.9+i*.5,(.7+i*.25)*k*o,.11*k,i%2?ME:GU,i*2,{curl:i-1,sp:1.7,suck:0})}}
 if(I>.35){const g=ease(clamp((I-.35)/.4)),q=fr(x,y,a,k);for(let i=0;i<4;i++){const p=q(.35+i*.14,.5);if(iv>.4+i*.1)ten(p[0],p[1],z+.6*k,1.2+i*.2,(.8+(i%2)*.8)*k*g,.14*k,i%2?ME:FL,i*2,{curl:i-1.5,suck:0})}
  for(let i=0;i<5;i++){const gg=ease(clamp((iv-.35-i*.09)/.25));if(gg<=0)continue;const p=at(h.g,.12+hash(i,R.seed,21)*.6,-.7+hash(i,R.seed,22)*1.3);blob(p.x,p.y,p.z,(.2+hash(i,R.seed,23)*.24)*k*gg,(.17+hash(i,R.seed,24)*.17)*k*gg,i,FL,i+3);if(i%2)eye(p.x,p.y,p.z+.18*k,.14*k*gg,i)}drip(...q(.75,.65),z+.5*k,.8,.3)}
}
// ---- la carne che esce ----
function grow(k){
 if(I<=.06)return;const S=segs,N=LOD>1?5:LOD?10:k>1.3?25:34,r=rng(R.seed*31+5);
 for(let i=0;i<N;i++){const g=S[floor(r()*S.length)],s=.08+r()*.84,v=(r()*2-1)*.95,q=r(),sz=r(),p=at(g,s,v),iv=IV(p.x,p.y),e=ease(clamp((iv-.24-q*.5)/.22));if(e<=0)continue;
  const ty=(i+R.mal)%7,B=(1.7+sz*sz*4.2)*k*e*(1+sin(T*2.9+i)*.07),z=p.z-.6;
  if(ty<3){blob(p.x,p.y,z,B*1.35,B,r()*3,FL,i);if(sz>.3)blob(p.x+B*.7,p.y+B*.5,z+1,B*.75,B*.62,i,i%2?ME:FL,i+9);if(ty===1&&iv>.55)eye(p.x+sin(T*.5+i)*.4,p.y,z+B*.8,min(2.3*k,B*.5),i);if(ty===2)drip(p.x,p.y+B*.6,z+B*.6,1.1*k,q,12)}
  else if(ty===3||ty===4){const L=(9+sz*17)*k*e;ten(p.x,p.y,z-1,p.a+(q-.5)*.8,L,(1.2+sz*1.5)*k*e,i%3?FL:ME,i*1.3,{curl:(q-.5)*4.4,hook:i%2?3*k*e:0});blob(p.x,p.y,z,B*.8,B*.62,q*3,FL,i)}
  else if(ty===5){for(let j=0;j<4;j++)spk(p.x+(j-1.5)*1.9*k*cos(p.a+1.57),p.y+(j-1.5)*1.9*k*sin(p.a+1.57),p.a+(j-1.5)*.13+sin(T*1.8+i)*.05,(6+sz*7-abs(j-1.5)*1.6)*k*e,1.1*k,BO,z,.22);blob(p.x,p.y,z-.5,B*1.5,B*.8,p.a+1.57,FL,i)}
  else if(iv>.6)maw(p.x,p.y,z,(2.6+sz*3)*k*e,(1.5+sz*1.4)*k*e,q*3,6,.5+n01(T*.33+q)*.5);else blob(p.x,p.y,z,B*1.2,B*.9,q*3,ME,i)}
}
// vene che si allargano dalla ferita: ridipingono solo il corpo già disegnato e ne seguono il rilievo
let WND=null;
function veins(k){if(!WND||LOD>1)return;const B=P.b,sc=P.s,Z=B.z,w=B.w,h=B.h,zr=46*max(1,sc)*k,e=ease(clamp((I-.03)/.3)),n=LOD?5:11,dab=(x,y,r,u)=>{const X=P.X(x),Y=P.Y(y),q=max(.6,r*sc);for(let py=max(0,ceil(Y-q));py<=min(h-1,Y+q);py++)for(let px=max(0,ceil(X-q));px<=min(w-1,X+q);px++){if((px-X)**2+(py-Y)**2>q*q)continue;const i=py*w+px,m=B.m[i];if(!m||m===GL||m===BK||m===FL||m===ME||abs(Z[i]-P.z)>zr)continue;B.m[i]=VE;B.t[i]=sin(u*.5-T*5.5)*1.5-.25}};
 for(let i=0;i<n;i++){let a=i*TAU/n+R.v2*6+hash(i,R.seed,8)*.6,x=WND.x,y=WND.y,u=0;const N=6+i%4,w0=(1.35-.35*(i%3))*k*(.5+.5*e)/max(1,sqrt(sc)*.9);for(let j=0;j<N;j++){const l=(3+hash(i,j,3)*5)*k*e*(1+I*1.3),st=.8/sc;for(let d=0;d<l;d+=st){a+=(nt(x*3+i*30,y*3+60)-.5)*.62*st;x+=cos(a)*st;y+=sin(a)*st;u+=st;dab(x,y,w0*(1-(j+d/l)/N)*(1+.25*sin(T*5-u*.4)),u)}
  if(j%2===1&&!LOD){let c=a+(j%4===1?.95:-.95),X=x,Y=y;for(let d=0;d<l*1.5;d+=st){c+=(nt(X*4+9,Y*4)-.5)*.4*st;X+=cos(c)*st;Y+=sin(c)*st;dab(X,Y,w0*.55*(1-d/l/1.5),u+d)}}}}WND=null}
// ferita da cui è entrato: sempre visibile per prima
function wound(k){if(I<.05||!segs.length)return;let b=null,bd=1e9;for(const g of segs)for(const s of[.2,.5,.8]){const p=at(g,s,-.1),d=hypot(p.x-OX,p.y-OY)-g.az*.2;if(d<bd){bd=d;b=p}}
 const e=ease(clamp((I-.04)/.22)),q=1+sin(T*2.6)*.08;
 WND=b;
 blob(b.x,b.y,b.z-1,(2.2+3.4*e)*k*q,(1.6+2.4*e)*k*q,.4,FL,R.seed);for(let i=0;i<5;i++){const a=i*1.31+R.v2*6,l=(2+e*3.6)*k;blob(b.x+cos(a)*l*.7,b.y+sin(a)*l*.6,b.z-.5,(1+e*1.5)*k,(.9+e)*k,a,i%2?ME:FL,i);if(i%2)ten(b.x+cos(a)*l*.4,b.y+sin(a)*l*.4,b.z+1,a,(3+e*(5+i*2))*k,(.7+e*.5)*k,i%3?FL:ME,i*2.2,{curl:sin(i*3)*2.6,suck:0,sp:1.6})}
 P.e(b.x,b.y,b.z+2.6*k,(1.4+e*1.2)*k,(.5+e*.7)*k,.4,BK);if(e>.6)eye(b.x+1.8*k,b.y-1.6*k,b.z+2.6*k,1.3*k*e,3);drip(b.x,b.y+2*k,b.z+3*k,1.2*k,.4,14)}
// tentacoli grandi dalla schiena
function backGrow(x,y,k,n,a0,L0,da=.42){const g=ease(clamp((I-.36)/.45));if(g<=0)return;blob(x,y,-1,7*k*g,6*k*g,.4,FL,3);for(let i=0;i<n;i++){const e=ease(clamp(g*1.6-i*.14));if(e<=0)continue;ten(x+(i-n/2)*1.8*k,y+(i%2)*2*k,-4+i*2.2,a0+(i-(n-1)/2)*da+jk(i+50,.25),(L0+(i%3)*8)*k*e,(3.4-(i%3)*.6)*k*e,i%4===2?ME:FL,i*1.7+R.v2*6,{curl:i%2?1.5:-1.3,hook:i%3===1?5*k*e:0,dz:i%2?6:-6})}
 if(!LOD)for(let i=0;i<3;i++){const e=ease(clamp(g*1.5-.2-i*.15));if(e>0)spk(x-4*k+i*4.4*k,y,a0-.3+i*.3,(12+i*3)*k*e,1.6*k,BO,1,.2)}}
// piede di carne: alla fine il corpo mette radici
function rootGrow(k,w){const g=ease(clamp((I-.8)/.2));if(g<=0)return;for(let i=0;i<7;i++){const s=i%2?1:-1,x=s*(3+i*2)*k;ten(x,-1.6-(i%3),2+i*2-(i%2)*8,s>0?-.12:PI+.12,(w*.32+(i*5)%9)*k*g,(1.2+(i%3)*.45)*k*g,i%3?FL:ME,i*2,{curl:s*.5,wv:.75,suck:0});blob(x*1.5,-1.4,6-i,(4+i%3*2)*k*g,(1.6+i%2)*k*g,s*.1,i%3===1?GU:FL,i);if(i%2)blob(x*.9,-4-i%3,8,2.6*k*g,2*k*g,i,FL,i+5)}}
function ribs(g,k){const e=ease(clamp((I-.5)/.35));if(e<=0||LOD>1)return;const a=at(g,.6,.35);blob(a.x,a.y,a.z-1,6.5*k*e,9*k*e,.15,FL,7);P.e(a.x+.5,a.y,a.z+4.4*k,3.4*k*e*(1+sin(T*2.2)*.12),6.6*k*e,.12,BK);const hb=1+max(0,sin(T*5.2))*.16;P.e(a.x+.6,a.y+.8*k,a.z+5*k,2.3*k*e*hb,3*k*e*hb,.3,M.HEART);for(let i=0;i<5;i++)for(const s of[-1,1]){const y=a.y-5*k*e+i*2.5*k*e,o=1+sin(T*2.2+i*.3)*.12;P.tube(a.x+s*6.4*k*e,y-1.5,a.x+s*7.4*k*e*o,y+1.4,a.x+s*(1.5+i%2)*k*e*o,y+2.4*k,.95*k,.35,BO,a.z+4*k,a.z+6.2*k)}}

// ---- piani corporei ----
const PLAN={
 bipede(k,H){
  const br=sin(T*1.8)*.5,le=I*7+(CIV?0:1.5),hx0=0,hip=-33*H+I*2,cy=-53*H+I*3.5+br,cx=le*.75+jk(4,1.6);OX={braccio:15,collo:4,ventre:2,schiena:-9}[R.org];OY={braccio:-46,collo:-60,ventre:-38,schiena:-52}[R.org];
  const st=R.leg,f=i=>WK!=null?[(i?2:-1)+cos(WK+i*PI)*10,-max(0,sin(WK+i*PI))*6]:[i?9:-6,0];
  const F1=f(1),F0=f(0);leg(-1,hip,F1[0],F1[1],-9,st,k);
  const g=G(-1,hip+3,0,cx,cy-6,2,[5.5*k,6.4*k,7*k,8.6*k,9*k,5.4*k],[5.4*k,6.6*k,7.4*k,9*k,8*k,3.6*k],-1.2,IV(cx,cy+6),2);
  const sh=cy-1,n=R.arms,hold=ARMED,gx=cx+13,gy=cy+9,hn=i=>hold?(i%2?[gx+13,gy-2]:[gx,gy+2]):CIV?[cx+(i%2?9:12)+sin(T*.9+i*2)*3,cy+(i%2?17:13)+cos(T*.7+i)*3]:[cx+(i%2?13:7)+sin(T*.8+i)*2,cy+(i%2?16:21)];
  C().back(cx,cy+2,k);
  if(n>2)arm(cx-1,sh+9*k,...(CIV?[cx+11,cy+24]:[gx-1,gy+11]),-7,k*.86,11.5*H,3,0);
  arm(cx+1,sh,...hn(1),-10,k,13*H,1,hold);
  D(g,SK,{p:R.pat});C().torso(g);segs.push(g,g,g);C().waist(-.5,hip+1,k,-2);leg(1.5,hip,F0[0],F0[1],8,st,k);
  D(G(cx-.5,cy-4,3,cx+3+I*2,cy-14*H,4,[5.4*k,4.4*k,4*k,4.4*k],[4.6*k,3.6*k,3.2*k,3.6*k],-.6,IV(cx,cy-9),8),SK,{p:R.pat===10?0:13});
  C().neck(cx,cy-7,k,3);head(cx+4+I*3,cy-19.5*H+I*2,6,7.6*k**.5,.08);
  if(hold)gun(gx,gy,CIV?0:-.02+sin(T*1.8)*.01,12,1);
  if(n>2)arm(cx-1,sh+8*k,...(CIV?[cx+14,cy+22]:[gx+5,gy+10]),10,k*.88,11.5*H,2,0);
  arm(cx-3,sh,...hn(0),14,k,13*H,0,hold);C().shoulder(cx-3.5,sh-1.5,12,k*.92);
  if(GEN){const s=sin(T*1.3)*2.4+(WK!=null?sin(WK)*2.4:0);D(G(cx-6,cy-7,-6,cx-17+s,-5,-8,[4*k,6*k,8*k,9.5*k],[6*k,8*k,9*k,8*k],-3,IV(cx-9,cy+16),12),R.cult==='legione'?SU:CL,{p:2,h:s*1.4,rag:R.cult==='clan'||R.cult==='veli'?7:1.5,ck:.86});D(G(cx-6,cy-7,-5.9,cx-17+s,-5,-7.9,[4*k,6*k,8*k,9.5*k],[6*k,8*k,9*k,8*k],-3,IV(cx-9,cy+16),12),TR,{s0:.92,s1:.97,g:.4,ck:.7})}
  if(R.tail){const w=IV(-8,hip);ten(-4,hip+3,-4,2.5,30*H,3*k,w>.6?FL:SK,1,{curl:-1.6,p:w>.6?7:3,w:4,iv:w,tip:.6,suck:0})}
  ribs(g,k);backGrow(cx-6,cy-3,k,6,-2.25,25);rootGrow(k,24)},
 quadrupede(k,H){
  const br=sin(T*1.7)*.6,y=-32*H+br,sag=I*3;OX={braccio:19,collo:18,ventre:0,schiena:-12}[R.org];OY={braccio:-20,collo:-42,ventre:-26,schiena:-40}[R.org];
  const f=(x,i)=>WK!=null?[x+cos(WK+i*PI*.5)*9,-max(0,sin(WK+i*PI*.5))*6]:[x,0],hf=[f(-23,0),f(-17,2),f(16,1),f(22,3)];
  leg(-17,y+2,...hf[0],-11,1,k,1.05);leg(14,y+4,...hf[3],-11,2,k,1);
  D(G(-24,y-4,-1,-42,y+4+sin(T*1.3)*3,-2,[3.4*k,2.6*k,1.6*k,.5],[3.4*k,2.6*k,1.6*k,.5],-4+sin(T*1.9)*3,IV(-32,y),6),SK,{p:3,w:4});
  const g=G(-27,y-1,0,20,y-6+jk(5,2),1,[4*k,10*k,9.6*k,8.6*k,10.5*k,10*k,5*k],[4*k,8*k,8.6*k,10*k,11*k,10*k,5*k],1+sag*.3,IV(0,y),2);
  D(g,SK,{p:R.pat});if(R.pat!==6)D(g,S2,{p:10,v0:-1,v1:-.72,g:.4});segs.push(g,g,g);
  { // bardatura
   const m=R.cult,o=(s0,s1,mat,x)=>D(g,mat,{s0,s1,...x});
   if(CIV){o(.3,.66,CL,{p:2,g:1.1,v0:-1,v1:.45,h:sin(T)*.5,ck:.85});o(.3,.35,TR,{g:1.6,ck:.6});o(.61,.66,TR,{g:1.6,ck:.6});for(const s of[0,1])pad(-6+s*9,y+1,11*k,8*k,8*k,.1,s?SU:CL,{p:s?9:4,w:4,ck:.75})}
   else if(m==='legione'){o(.04,.34,SU,{p:4,w:8,g:1.8,v0:-1,v1:.5,k:1,ck:.6});o(.36,.62,SU,{p:3,w:4,g:1.4,v0:-1,v1:.62,k:1,ck:.6});o(.64,.95,SU,{p:4,w:8,g:2.4,k:1,ck:.58});o(.62,.65,TR,{g:2.8,k:1,ck:.5})}
   else if(m==='corte'){o(.1,.9,CL,{p:2,g:1.4,v0:-1,v1:.8,h:sin(T*1.2),ck:.86});o(.16,.84,SU,{p:11,w:6,m2:TR,g:1.9,v0:-1,v1:.4,ck:.72});o(.16,.84,TR,{g:2.1,v0:.36,v1:.46,p:3,w:2,ck:.6});for(let i=0;i<7;i++){const a=at(g,.18+i*.11,.8);P.tube(a.x,a.y,a.x,a.y+3,a.x+sin(T*2+i)*1.2,a.y+6,.6,.9,TR,a.z+2)}}
   else if(m==='clan'){o(.12,.5,CL,{p:10,g:1.8,v0:-1,v1:.3,rag:0,ck:.84});o(.5,.95,SU,{p:0,g:1.2,v1:.5,ck:.8});for(let i=0;i<5;i++)o(.54+i*.075,.57+i*.075,BO,{g:2-i*.1,v0:-.9,v1:.7,ck:.45});o(.48,.53,TR,{p:9,w:2.4,g:2,ck:.7})}
   else if(m==='tecno'){o(.1,.92,CL,{p:3,w:3,g:.8,ck:.85});o(.36,.68,SU,{p:4,w:10,g:2.3,v0:-1,v1:.5,k:1,ck:.62});o(.7,.93,SU,{p:0,g:1.8,ck:.66});for(let i=0;i<4;i++){const a=at(g,.4+i*.08,.1);P.e(a.x,a.y,a.z+3,1.3,.8,0,(T*.9+i*.25)%1<.6?GL:BK)}}
   else if(m==='chitina'){o(.02,.97,SU,{p:3,w:6.4,g:1.9,v0:-1,v1:.42,ck:.64});for(let i=0;i<8;i++){const a=at(g,.08+i*.115,-1);spk(a.x,a.y,a.a-.5,(6+sin(i*1.4)*2.5+GEN*4)*k,1.7*k,SU,a.z,.2)}}
   else{o(.05,.95,CL,{p:9,w:4.6,g:1,ck:.88});o(.2,.72,SU,{p:2,g:2,v0:-1,v1:.56,h:sin(T)*.8,ck:.8});for(let i=0;i<4;i++){const a=at(g,.24+i*.13,.6),w=sin(T*1.6+i);D(G(a.x,a.y,a.z+1,a.x+w,a.y+9,a.z+1,[1.5,1.6,1.3],[1.5,1.6,1.3],0,IV(a.x,a.y),i),i%2?BO:CL,{p:i%2?0:9,rag:2,ck:.8})}}}
  leg(-14,y+3,...hf[1],10,1,k,1.12);
  const nx=24+I*3+jk(6,2),ny=y-19*H+I*7,ng=G(15,y-4,2,nx,ny+3,4,[8*k,6.6*k,5*k,4.6*k],[9*k,7*k,4.8*k,4.2*k],2,IV(20,y-10),7);D(ng,SK,{p:R.pat});if(R.pat!==6)D(ng,S2,{p:10,v0:-1,v1:-.6,g:.6});segs.push(ng);if(!CIV)D(ng,R.cult==='veli'||R.cult==='corte'?CL:SU,{p:3,w:3.4,s0:.1,s1:.8,g:1.1,k:1,ck:.64});
  C().back(-4,y-(R.cult==='corte'?0:9)*k,k*.85);
  head(nx+2,ny,6,8*k**.5,.22);
  leg(15,y+4,...hf[2],10,2,k,1.08);if(!CIV)pad(14,y-2,13*k,13*k,12*k,1.4,SU,{p:R.cult==='legione'?4:3,w:5,k:1,ck:.6});
  { // braccia piccole sotto il collo, arma da spalla
   const hold=ARMED;arm(20,y+1,hold?34:29+sin(T)*2,hold?y-8:y+8,-3,k*.62,8.5*H,1,hold);if(hold)gun(23,y-17*H+4,-.04+sin(T*1.7)*.012,15*k,1);arm(19,y,hold?25:31+sin(T*1.2)*2,hold?y-10:y+6,15*k,k*.68,8.5*H,0,hold)}
  if(GEN){const s=sin(T*1.4)*2;D(G(6,y-10*k,6,-22+s,y+10*k,12,[3*k,9*k,12*k,13*k],[4*k,7*k,9*k,8*k],2,IV(-8,y),14),CL,{p:2,h:s,rag:3,ck:.85,f:.3})}
  ribs({...g,ax:-4,bx:6,ay:y+12,by:y-14},k*1.1);backGrow(-9,y-8*k,k,7,-1.85,27,.36);rootGrow(k,34)},
 fluttuante(k,H){
  const bob=sin(T*1.15)*2.6,pu=sin(T*1.9),y=-58*H+bob+I*9,x=jk(7,3);OX={braccio:14,collo:9,ventre:0,schiena:-10}[R.org];OY={braccio:-34,collo:-40,ventre:-46,schiena:-74}[R.org];
  for(let i=0;i<(LOD?6:11);i++){const u=i/10-.5,X=x+u*24*k,L=(20+hash(i,R.seed,1)*22)*H,iv=IV(X,y+30),c=iv>.45+(i%4)*.1;ten(X*.8,y+13,(i%2?-7:4)+i*.3,1.57-u*.7,L,(1.5+(i%3)*.8)*k,c?FL:i%3===0?S2:SK,i*1.9,{curl:u*2.2+sin(i*4)*.7,p:c?7:3,w:2.6,iv,tip:.45,suck:c?1:0,hook:c?3:0})}
  // ali a frangia che ondeggiano ai lati
  for(const s of[-1,1])for(let i=0;i<(LOD?6:13);i++){const u=i/12,a=(s<0?PI:0)+s*(-.5+u*1.35),w=sin(T*3.2-u*6+s)*3.2,rx=16*k,ry=13*k,ax=x+cos(a)*rx*.86,ay=y-2+sin(a)*ry*.86,l=(5+sin(u*PI)*8)*k;P.tube(ax,ay,ax+cos(a)*l*.6,ay+sin(a)*l*.6+w*.5,ax+cos(a)*l,ay+sin(a)*l+w,1.6*k,.5,IV(ax,ay)>.6?ME:i%2?S2:SK,s<0?-6:-3)}
  const g=G(x-3,y-19*k,0,x+1.5,y+12*k,1,[3*k,(12+pu*.4)*k,17*k,(18+pu*.7)*k,14*k,8*k],[4*k,(13+pu*.4)*k,18*k,(19+pu*.7)*k,15*k,9*k],0,IV(x,y),2);g.inv=1;
  for(const s of[-1,1]){const l=G(x+s*9*k,y-20*k,-5,x+s*14*k,y+5*k,-4,[2*k,7*k,9*k,7*k,3*k],[2*k,7*k,9*k,7*k,3*k],0,IV(x+s*12,y-6),s+5);D(l,SK,{p:6});segs.push(l)}
  D(g,SK,{p:R.pat});segs.push(g,g,g);
  // costole della campana e organi in trasparenza
  if(LOD<2)for(let i=0;i<6;i++){const v=-.8+i*.32;let px=null;for(let j=0;j<=6;j++){const p=at(g,.05+j*.13,v);if(px&&IV(p.x,p.y)<.75)P.seg(px.x,px.y,p.x,p.y,.9*k,1*k,S2,px.z-.3,p.z-.3);px=p}}
  if(!LOD)for(let i=0;i<6;i++){const p=at(g,.2+hash(i,R.seed,3)*.36,-.5+i*.2),q=n01(T*.45-i*.17);if(IV(p.x,p.y)<.6){P.e(p.x,p.y,p.z+.2,1.7*k,1.3*k,i,q>.55?GL:S2);if(q>.55)P.glow(p.x,p.y,7*k,R.accent+'',q*.35)}}
  const m=R.cult,o=(s0,s1,mat,e)=>D(g,mat,{s0,s1,ck:.62,...e});
  if(CIV){o(.66,.8,CL,{p:2,g:1.2,h:pu,ck:.85});o(.64,.68,TR,{g:1.7});o(.79,.83,TR,{g:1.6})}else if(m==='legione'){o(0,.3,SU,{p:4,w:7,g:2,k:1});o(.29,.33,TR,{g:2.5,k:1});o(.58,.94,SU,{p:4,w:8,g:2,k:1});o(.56,.6,TR,{g:2.6,k:1})}else if(m==='corte'){o(.02,.26,SU,{p:11,w:5,m2:TR,g:1.6});o(.25,.29,TR,{p:3,w:2,g:2.1});o(.6,.98,CL,{p:2,g:2.4,h:pu,rag:3,ck:.84});o(.6,.8,SU,{p:11,w:6,m2:TR,g:2.9});for(let i=0;i<8;i++){const a=at(g,.8,-.85+i*.24);P.tube(a.x,a.y,a.x,a.y+4,a.x+sin(T*2+i)*1.5,a.y+8,.7,1.1,TR,a.z+3)}}
  else if(m==='clan'){o(.55,.8,CL,{p:10,g:1.8,rag:3,ck:.84});for(let i=0;i<4;i++)o(.08+i*.12,.12+i*.12,TR,{p:9,w:2,g:.9});for(let i=0;i<5;i++){const a=at(g,.55,-.8+i*.4);P.e(a.x,a.y,a.z+2,2.2*k,2.7*k,0,BO);P.o(a.x-.8*k,a.y,a.z+4*k,.7*k,BK);P.o(a.x+.9*k,a.y,a.z+4*k,.7*k,BK)}}
  else if(m==='tecno'){o(.56,.92,SU,{p:4,w:9,g:2.2,k:1});o(.5,.54,TR,{g:1.8,k:1});o(.7,.74,GL,{g:2.5,clean:1});o(.02,.16,SU,{g:1.8})}else if(m==='chitina'){o(.02,.5,SU,{p:3,w:6,g:1.7});for(let i=0;i<7;i++){const a=at(g,.08+(i%3)*.12,-1+i*.33);spk(a.x,a.y,-1.57+(a.x-x)*.06,(8+(i%2)*4)*k,1.7*k,SU,a.z*.6)}o(.64,.9,SU,{p:1,g:1.8})}
  else{for(let i=0;i<3;i++)o(.12+i*.24,.24+i*.24,CL,{p:9,w:4,g:.9,ck:.86});o(.6,.96,SU,{p:2,g:2,rag:6,h:pu,ck:.82});for(let i=0;i<5;i++){const a=at(g,.62,-.8+i*.4),w=sin(T*1.5+i)*1.6;D(G(a.x,a.y,a.z+2,a.x+w,a.y+14*k,a.z+2,[1.7,1.8,1.4],[1.7,1.8,1.4],0,IV(a.x,a.y),i),i%2?BO:CL,{rag:3,p:i%2?0:9,ck:.82})}}
  for(const s of[-1,1])for(let i=0;i<3;i++){const p=at(g,.88,s*.6);P.e(p.x+s*2,p.y+2,p.z-3+i,(2.6+pu*.3)*k,2*k,0,i===2?BK:S2)}
  const hy=y+14*k,hold=ARMED,gx=x+14,gy=y+25;
  D(G(x+1,y+9*k,5,x+7,hy+2,8,[6*k,5*k,4.4*k],[6*k,5*k,4.4*k],0,IV(x+4,hy),6),SK,{p:13});
  arm(x+3,hy+1,hold?gx+13:x+18+sin(T*.9)*2,hold?gy-2:hy+14,-5,k*.7,11*H,1,hold);head(x+11,hy+1,9,7.2*k**.5,.06);
  if(hold)gun(gx,gy,sin(T*1.1)*.02,14,1);arm(x+1,hy+3,hold?gx:x+15+cos(T*.8)*2,hold?gy+2:hy+17,15,k*.74,11*H,0,hold);
  if(GEN){for(let i=0;i<5;i++){const a=-PI/2+(i-2)*.42;P.seg(x-3+cos(a)*9*k,y-14*k+sin(a)*7*k,x-3+cos(a)*(20+(i%2)*4)*k,y-14*k+sin(a)*(17+(i%2)*4)*k,1.5*k,.4,TR,-3,-3);if(i%2)P.o(x-3+cos(a)*24*k,y-14*k+sin(a)*21*k,-2,1,GL)}}
  ribs({...g,inv:0,ay:g.by,by:g.ay},k*1.15);backGrow(x-3,y-14*k,k,7,-1.6,24,.46);{const e=ease(clamp((I-.78)/.2));if(e>0)for(let i=0;i<6;i++)ten(x-12+i*5,y+12,3+i,1.57+(i-2.5)*.1,-(y+10)*1.02*e,2.8*k*e,i%2?ME:FL,i*2,{curl:(i-2.5)*.35,wv:.5,hook:4})}},
 strisciante(k,H){
  const br=sin(T*1.6)*.6;OX={braccio:15,collo:8,ventre:-6,schiena:-16}[R.org];OY={braccio:-32,collo:-48,ventre:-10,schiena:-18}[R.org];const wx=WK!=null?1:0,tp=WK??T*1.1;
  const S=t=>{const u=t*1.0;if(u<.62){const v=u/.62;Q[0]=-46+v*50;Q[1]=-(3+sin(v*2.1)*8)*k-max(0,sin(v*7-tp))*(1.2+wx*2.6)-((1-v)**6)*4;Q[2]=v*3;Q[3]=(2.2+sin(min(1,v*1.02)*1.9)*8.4)*k}else{const v=(u-.62)/.38;Q[0]=4+sin(v*2.2)*3.6+v*I*5;Q[1]=(-11*k)-ease(v)*27*H+br*v+I*4*v;Q[2]=3+v*2;Q[3]=(10.1-v*2.6)*k}
   Q[1]+=sin(tp-t*9)*.5;Q[0]+=jk(9,1.2)*t;if(I>.3)Q[3]*=1+(I-.3)*.3*(sin(t*17)+.4)};
  const LEN=92,iv0=IV(-14,-10);
  for(let i=0;i<(LOD?8:18);i++){const t=.05+i*.031;S(t);const w=sin(tp*2-i*.75);D(G(Q[0],Q[1]+Q[3]*.35,Q[2]+Q[3]*.55,Q[0]+1.5+w*2.2,-.6-max(0,w)*1.6,Q[2]+Q[3]*.8,[1.7*k,1.8*k,1.1*k],[1.7*k,1.8*k,1.1*k],w,IV(Q[0],-4),i),i%2?S2:SK,{p:0})}
  rope(S,LEN,SK,{p:R.pat===5?5:3,w:6.2,rid:.13,st:.16},I>.05?iv0:0,2);
  rope(t=>{S(.04+t*.5);Q[1]+=Q[3]*.42;Q[2]+=Q[3]*.5;Q[3]*=.62},50,S2,{p:13,st:.22},iv0,5);
  {const c=R.cult,A=(a,b,m,o,g=1.1,up=1.2)=>rope(t=>{S(a+(b-a)*t);Q[1]-=up*k;Q[2]+=.6;Q[3]=Q[3]*.98+g},(b-a)*LEN,m,{st:.16,ck:.64,...o},iv0,7);
   if(CIV){A(.3,.42,CL,{p:2,ck:.85},.6,.6);A(.3,.32,TR,{},1.1,.6);A(.41,.43,TR,{},1.1,.6)}
   else if(c==='legione')for(let i=0;i<5;i++)A(.1+i*.1,.185+i*.1,SU,{p:4,w:7},.9,1.8);
   else if(c==='chitina'){A(.08,.6,SU,{p:3,w:6.2,rid:.2},.8,2.2);for(let i=0;i<9;i++){S(.1+i*.056);spk(Q[0],Q[1]-Q[3],-2+i*.04,(5+(i%2)*4+GEN*3)*k,1.6*k,SU,Q[2],.2)}}
   else if(c==='corte'){A(.12,.58,CL,{p:2,h:T,ck:.86},.7,1.4);A(.2,.5,SU,{p:11,w:6,m2:TR},.8,2.4);A(.19,.21,TR,{},1.7,2);A(.49,.51,TR,{},1.7,2)}
   else if(c==='clan'){A(.3,.56,CL,{p:10,ck:.84},1,1.8);for(let i=0;i<4;i++)A(.1+i*.05,.12+i*.05,BO,{},.7,1.2)}
   else if(c==='tecno'){for(let i=0;i<3;i++){A(.14+i*.15,.24+i*.15,SU,{},1,1);A(.255+i*.15,.27+i*.15,GL,{},.2,.6)}}
   else{A(.06,.6,CL,{p:9,w:4.4,ck:.88},.5,.4);for(let i=0;i<5;i++){S(.16+i*.09);const w=sin(T*1.4+i)*1.2;D(G(Q[0],Q[1]-Q[3]*.2,Q[2]+Q[3]+1,Q[0]+w,Q[1]+Q[3]*.8,Q[2]+Q[3]+1,[1.8,1.9,1.5],[1.8,1.9,1.5],0,iv0,i),i%2?BO:SU,{p:i%2?0:2,rag:3,ck:.82})}}}
  for(let i=0;i<5;i++){S(.1+i*.11);const gx=Q[0],gy=Q[1],r=Q[3];segs.push(G(gx-5,gy,Q[2],gx+5,gy,Q[2],[r,r],[r*.8,r*.8],0,iv0,i))}
  S(.66);const b=[Q[0],Q[1]];S(.97);const tx=Q[0],ty=Q[1],g=G(b[0],b[1],3,tx+1,ty-3,5,[9*k,9*k,9.6*k,9*k,5*k],[9.4*k,9*k,9.4*k,8*k,4*k],0,IV(8,-34),4);
  C().back(tx-1,ty+4,k*.9);const hold=ARMED,gx=tx+13,gy=ty+9,n=R.arms;arm(tx+2,ty+2,...(hold?[gx+13,gy-2]:[tx+13+sin(T)*2,ty+17]),-7,k*.86,12.5*H,1,hold);if(n>2)arm(tx,ty+11,...(hold?[gx+2,gy+12]:[tx+13,ty+24]),-5,k*.76,11*H,3,0);
  D(g,SK,{p:R.pat});C().torso(g);segs.push(g,g);C().neck(tx,ty-5,k*.95,5);D(G(tx,ty-2,5,tx+4+I*2,ty-12*H,7,[5*k,4.6*k,4.4*k],[5*k,4*k,3.8*k],0,IV(tx,ty-8),6),SK,{p:3,w:3});
  head(tx+5+I*3,ty-15*H+I*2,9,7.8*k**.5,.1);if(hold)gun(gx,gy,sin(T*1.6)*.012,15,1);if(n>2)arm(tx,ty+10,...(hold?[gx+7,gy+11]:[tx+15,ty+22]),12,k*.78,11*H,2,0);arm(tx-2,ty+2,...(hold?[gx,gy+2]:[tx+14+cos(T)*2,ty+14]),16,k*.88,12.5*H,0,hold);C().shoulder(tx-2,ty+.5,14,k*.86);
  if(GEN){const s=sin(T*1.3)*2.4;D(G(tx-5,ty-3,-3,tx-20+s,-9,-5,[4*k,6*k,8*k,9*k],[6*k,8*k,9*k,8*k],-3,IV(tx-9,ty+16),12),CL,{p:2,h:s,rag:3,ck:.86})}
  ribs(g,k);backGrow(tx-6,ty+3,k,5,-2.3,23);{const e=ease(clamp((I-.5)/.4));if(e>0)for(let i=0;i<6;i++){S(.12+i*.085);ten(Q[0],Q[1]-Q[3]*.7,Q[2]+(i%2?4:-3),-1.9+i*.13,(13+(i%3)*8)*k*e,2.4*k*e,i%2?FL:ME,i*2.1,{curl:i%2?1.6:-1.4,hook:i%2?4*k:0})}}rootGrow(k,30)},
 insettoide(k,H){
  const br=sin(T*2.1)*.5,y=-31*H+br+I*2;OX={braccio:16,collo:12,ventre:-18,schiena:-6}[R.org];OY={braccio:-44,collo:-58,ventre:-26,schiena:-44}[R.org];
  const f=(x,i)=>WK!=null?[x+cos(WK+i*2.1)*8,-max(0,sin(WK+i*2.1))*7]:[x+(max(0,sin(T*.9+i*2.3)-.96)*60),-max(0,sin(T*.9+i*2.3)-.96)*90];
  const il=(hx,hy,fx,fy,z,i,r)=>{const iv=IV(fx*.6,-20),d=hypot(fx-hx,fy-hy),[kx,ky]=knee(hx,hy,fx,fy,d*.56,d*.78,fx>hx?-1:1),t=.24,ax=lerp(fx,kx,t),ay=lerp(fy,ky,t);
   limb(G(hx,hy,z*.4,kx,ky,z,[3*r,3.3*r,2.6*r,2*r],[3*r,3.3*r,2.4*r,2*r],0,iv,i),'th');limb(G(kx,ky,z,ax,ay,z,[2.2*r,2.4*r,1.6*r,1.2*r],[2.2*r,2.4*r,1.6*r,1.2*r],0,iv,i+2),'sh');D(G(ax,ay,z,fx,fy-.6,z,[1.3*r,1.1*r,.7*r],[1.3*r,1.1*r,.7*r],-.5,iv,i+3),SK,{p:3,w:2});for(let j=0;j<2;j++)spk(fx,fy-.8,(j?0:PI)+.2,3*r,.6,SU,z);
   if(!LOD)for(let j=0;j<4;j++){const u=.2+j*.2;spk(lerp(kx,ax,u),lerp(ky,ay,u),fx>hx?PI-.6:-.4+.0,2.6*r,.6*r,S2,z)}};
  const ft=[f(-30,0),f(-10,2),f(12,4),f(-24,1),f(-3,3),f(22,5)];
  il(-6,y+1,...ft[3],-13,1,k*.9);il(-2,y,...ft[4],-13,2,k*.9);il(3,y-1,...ft[5],-13,3,k*.9);
  const ab=G(-5,y-3,0,-41,y+9+sin(T*1.4)*2+I*3,-1,[4.6*k,9.4*k,11*k,9.6*k,6*k,1.4],[4.6*k,8*k,9*k,7.6*k,4.6*k,1.2],-3,IV(-22,y+2),4); // asse verso sinistra: u = sotto
  D(ab,SK,{p:3,w:6});D(ab,S2,{p:13,v0:-1,v1:-.45,g:.3});segs.push(ab,ab);
  const m=R.cult;{const o=(mat,e)=>D(ab,mat,{ck:.64,v0:-.35,v1:1,...e});if(CIV){o(CL,{p:2,s0:.2,s1:.5,g:1,ck:.85});o(TR,{s0:.48,s1:.53,g:1.5})}else if(m==='legione'){for(let i=0;i<4;i++)o(SU,{p:4,w:6,s0:.1+i*.19,s1:.27+i*.19,g:1.7-i*.2,k:1})}else if(m==='chitina'){o(SU,{p:3,w:6,g:1.6,s1:.95});for(let i=0;i<5;i++){const a=at(ab,.16+i*.16,1);spk(a.x,a.y,a.a+.4,(6+(i%2)*4)*k,1.6*k,SU,a.z,-.2)}}else if(m==='corte'){o(CL,{p:2,s0:.08,s1:.8,g:1.2,h:sin(T),ck:.86});o(SU,{p:11,w:6,m2:TR,s0:.12,s1:.66,v0:.05,g:1.8});o(TR,{s0:.64,s1:.69,g:2})}else if(m==='clan'){o(CL,{p:10,s0:.06,s1:.5,g:1.6,ck:.84});for(let i=0;i<4;i++)o(BO,{s0:.56+i*.09,s1:.59+i*.09,g:1})}else if(m==='tecno'){o(SU,{s0:.1,s1:.44,g:1.6});o(GL,{s0:.47,s1:.5,g:.8,clean:1});o(SU,{p:4,w:8,s0:.53,s1:.82,g:1.4,k:1})}else{o(CL,{p:9,w:4.4,s1:.92,g:.8,ck:.88});o(SU,{p:2,s0:.1,s1:.4,g:1.8,rag:0,ck:.82})}}
  // elitre e ali
  {const fl=WK!=null?.1:n01(T*.21)**10*.5,o=.06+fl+I*.25;for(let i=0;i<2;i++){const q=fr(1,y-13*k,2.72+o*(i?1.9:.8),k),a=q(0,0),b=q(39,0),z=i?-8:3;if(o>.2)P.tube(a[0],a[1],...q(20,8),b[0],b[1]+sin(T*46+i)*3,2,.6,GS,z-5);const e=G(a[0],a[1],z,b[0],b[1],z,[1.6*k,3*k,3*k,2.4*k,.4],[2*k,6*k,7.4*k,5*k,.6],0,IV(-14,y-12),i+7);D(e,R.v2<.5?S2:SU,{p:7,m2:SK,ck:.7});D(e,TR,{v0:-.15,v1:.02,s0:.05,s1:.9,g:.1,p:3,w:2,ck:.6})}}
  il(-4,y+1,...ft[0],10,4,k);il(0,y,...ft[1],11,5,k);
  const cx=9+I*4+jk(4,1.6),cy=-52*H+I*4+br,g=G(-1,y+2,2,cx,cy-4,4,[7*k,7.6*k,6.4*k,7.6*k,7*k,4*k],[7*k,6.6*k,5.6*k,7.4*k,6.6*k,3*k],-1.5,IV(cx,cy+8),2),hold=ARMED,gx=cx+12,gy=cy+10;
  C().back(cx-1,cy+4,k*.8);arm(cx+1,cy+1,...(hold?[gx+13,gy-2]:[cx+11,cy+15+sin(T)*2]),-7,k*.72,13*H,1,hold);
  D(g,SK,{p:R.pat});C().torso(g);segs.push(g,g,g);il(3,y,...ft[2],12,6,k);D(G(cx,cy-3,4,cx+3,cy-11*H,5,[3*k,2.4*k,2.6*k],[2.6*k,2.2*k,2.4*k],0,IV(cx,cy-7),5),SK,{p:3,w:2.4});C().neck(cx,cy-4,k*.75,4);head(cx+5+I*2,cy-15.5*H+I*2,8,7.4*k**.5,.05);
  if(hold)gun(gx,gy,sin(T*1.8)*.012,13,1);
  // zampa raptoria: piegata, seghettata
  {const s=n01(T*.3)**8*8,a=[cx-1,cy+4],b=[cx+9+s*.4,cy-9-s*.3],e=[cx+17+s,cy+4-s*.4],iv=IV(cx+8,cy);if(iv<.7||I<.9){limb(G(a[0],a[1],15,b[0],b[1],16,[2.6*k,3.6*k,3*k,1.8*k],[2.6*k,3.4*k,2.8*k,1.8*k],0,iv,12),'ua');D(G(b[0],b[1],16.5,e[0],e[1],17,[1.8*k,2.2*k,1.4*k,.3],[1.8*k,2*k,1.2*k,.3],2,iv,13),SU,{p:3,w:3,ck:.6});for(let i=0;i<4;i++)spk(lerp(b[0],e[0],.2+i*.2),lerp(b[1],e[1],.2+i*.2)+1,2.5,2.8*k,.6*k,BO,17)}}
  arm(cx-2,cy+2,...(hold?[gx,gy+2]:[cx+13,cy+12+cos(T)*2]),14,k*.76,13*H,0,hold);C().shoulder(cx-2,cy+.5,13,k*.72);
  if(GEN){const s=sin(T*1.5)*2;D(G(cx-4,cy-2,-2,cx-19+s,y+6,-4,[3*k,5*k,7*k,8*k],[5*k,7*k,8*k,7*k],-2,IV(cx-9,cy+16),12),CL,{p:2,h:s,rag:3,ck:.86})}
  ribs(g,k*.85);{const e=ease(clamp((I-.45)/.4));if(e>0){const a=at(ab,.55,.3);blob(a.x,a.y,a.z-2,10*k*e,8*k*e,.2,FL,4);for(let i=0;i<6;i++){const X=a.x-7*k+i*2.8*k,Y=a.y+(i%2)*4*k-1;blob(X,Y,a.z+4*k,2.7*k*e*(1+sin(T*3+i)*.08),3.2*k*e,.2,M.EGG,i,{p:0});P.e(X+sin(T*2.2+i)*.8,Y+.6,a.z+6.6*k,1*k*e,1.5*k*e,sin(T+i),i%2?M.ORGAN:BK)}}}
  backGrow(cx-7,cy+4,k,5,-2.2,24);rootGrow(k,30)},
 mole(k,H){
  const br=sin(T*1.25)*.9,le=I*5;OX={braccio:26,collo:18,ventre:6,schiena:-10}[R.org];OY={braccio:-36,collo:-66,ventre:-40,schiena:-66}[R.org];
  const w=i=>WK!=null?[cos(WK+i*PI)*8,-max(0,sin(WK+i*PI))*5]:[0,0],a=w(0),b=w(1),hy=-28*H;
  const sx=9+le,sy=-66*H+br+I*4,fist=(x,p,z,i)=>{const X=x+p[0],Y=-4*k+p[1],iv=IV(x,-30),mu=ease(clamp((iv-.6)/.3)),SX=sx+(i?5:0),hx=X,ex=lerp(SX,hx,.5)+(i?6:5.5)*k,ey=lerp(sy,Y,.52),n=i+20;
   limb(G(SX,sy,z*.6,ex,ey,z,[8.6*k,9.4*k,7.4*k,6*k],[9*k,9*k,7*k,6*k],0,iv,n),'ua');limb(G(ex,ey-1.5,z,hx,Y,z+1,[6*k,9.6*k,9.6*k,7*k],[5.6*k,8.6*k,9*k,6.4*k],0,iv,n+3),'fa');
   for(let j=0;j<4;j++){const fx=hx-5*k+j*3.3*k;D(G(fx,Y-1.5*k,z+3+j*.4,fx+1.5*k,Y+3.4*k,z+4+j*.4,[2*k,2.4*k,1.8*k],[2*k,2.4*k,1.8*k],.5,iv,j),SK,{p:13})}
   if(mu>0){for(let j=0;j<4;j++)spk(hx-4*k+j*3.4*k,Y+1,.9-j*.25,(9+j*2)*k*mu,1.8*k,BO,z+7,.2);blob(ex,ey,z+3,9*k*mu,8*k*mu,.3,FL,i+2);maw(ex+1,ey+1,z+9*k*mu,4*k*mu,2.6*k*mu,.6,6,.5+n01(T*.4+i*.3)*.5)}};
  leg(-6,hy,3+b[0],b[1],-13,3,k,1);fist(31,a,-13,1);
  C().back(-10,-58*H,k*1.25);
  const g=G(-6,hy+6,0,sx+4,sy-7,3,[10*k,15*k,18*k,21*k,20*k,14*k,6*k],[10*k,15*k,17*k,16*k,14*k,11*k,5*k],-4,IV(2,-48),2);
  D(g,SK,{p:R.pat});D(g,S2,{p:R.pat===10?13:10,v0:-1,v1:-.7,g:.5});segs.push(g,g,g,g);if(CIV){D(g,CL,{p:0,g:1,s0:.02,s1:.36,ck:.85});D(g,SU,{p:9,w:7,g:1.5,s0:.36,s1:.9,v0:-.05,v1:.3,ck:.8});D(g,TR,{p:3,w:4,s0:.33,s1:.38,g:1.8,ck:.6})}else C().torso(g);
  if(!CIV&&!LOD)for(let i=0;i<3;i++){const p=at(g,.3+i*.1,.55-i*.2);pad(p.x,p.y,p.z+1,8*k,6*k,.15,i%2?CL:SU,{p:4,w:4,k:1,ck:.7})}
  C().waist(-4,hy+1,k*1.55,hy+18);leg(-8,hy,-12+a[0],a[1],10,3,k,1.08);
  D(G(sx,sy-1,6,sx+13,sy+1,8,[11*k,9*k,6*k],[9*k,8*k,5*k],1,IV(16,-66),5),SK,{p:13});C().neck(sx+9,sy+2,k*1.05,7);
  head(sx+17+I*2,sy+1+I*2,11,8.6*k**.5,.2);
  if(ARMED){pad(sx-1,sy-17*k,7,17*k,7*k,0,MT,{p:4,w:6,k:1,ck:.6});gun(sx+6,sy-21*k,-.03+sin(T*1.2)*.012,10,1.45)}
  fist(21,b,15,0);C().shoulder(sx-1,sy-1,17,k*1.75);
  if(GEN){const s=sin(T*1.2)*2;D(G(-6,sy-6,-9,-30+s,-6,-10,[6*k,9*k,11*k,12*k],[8*k,10*k,12*k,10*k],-5,IV(-20,-40),12),CL,{p:2,h:s,rag:3,ck:.86})}
  ribs(g,k*1.5);backGrow(-6,sy+2,k*1.35,7,-2.1,26,.34);rootGrow(k*1.3,34)}
};

function drawHost(pen,race,t,inf=0,st={}){
 P=pen;R=race;T=t+((race.seed*7919)%97)*.13;I=clamp(+inf||0);ROLE=st.role||'soldato';CIV=ROLE==='civile';GEN=ROLE==='generale';WK=st.walk??null;FIRE=!!st.fire&&!CIV;ARMED=!CIV&&I<.86&&!st.disarm;segs.length=0;
 LOD=st.lod??(pen.s<.36?2:pen.s<.62?1:0);FQ=pen.s>=1?pen.s**.55:pen.s**.7;
 const f=pen.b.fib;pen.b.fib=0;useRace(race);QD=[];PLAN[race.plan](race.fat,race.tall);grow(race.plan==='mole'?1.45:race.fat);wound(race.plan==='mole'?1.5:race.fat);{const q=QD;QD=null;for(let i=q.length-3;i>=0;i-=3)D(q[i],q[i+1],q[i+2])}if(I>.02)veins(race.plan==='mole'?1.5:race.fat);pen.b.fib=f;return HEAD}

// ---- ritratto: busto incorniciato per l'interfaccia ----
const NUL={w:0,h:0,z:[],m:[],fib:0,id:0,ell(){},tri(){},glow(){}},PC=new Map();
function anchor(race){if(race._anc)return race._anc;const h=drawHost(new Pen(NUL,0,0,1,1),race,0,0,{role:'generale',lod:2});return race._anc={x:h.x,y:h.y,k:h.k}}
function backdrop(w,h,race){
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),o=im.data,A=race.accent,P5=[[3,5,8],[6,11,15],[10,19,24],[16,31,37],[25,46,52],[38,66,70]].map(p=>p.map((v,i)=>v*.86+A[i]*.02+v*A[i]/255*.25));
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i+=4){const u=(k-w*.5)/w,v=(j-h*.42)/h,by=BAYER[(j&3)*4+(k&3)];let L=5.7-hypot(u*1.25,v)*7.6;const sx=k-w*.5,rib=floor(abs(sx)/(w*.115)),fx=abs(sx)/(w*.115)-rib;if(fx<.1)L-=1.3;else if(fx<.2)L+=.5;const fy=(j/(h*.19))%1;if(fy<.05)L-=1;if(fy>.05&&fy<.09)L+=.35;if(hash(k,j,race.seed)>.985)L-=.8;if(hash(rib*(sx<0?-1:1)+9,floor(j/(h*.19)),race.seed)>.8&&fx>.35&&fx<.7&&fy>.3&&fy<.36)L+=2.2;
  const p=P5[clamp(floor(L+by*1.05),0,5)];o[i]=p[0];o[i+1]=p[1];o[i+2]=p[2];o[i+3]=255}
 x.putImageData(im,0,0);return c}
function drawHostPortrait(cx,race,w,h,t,infection=0,role='generale'){
 w|=0;h|=0;const key=w+'x'+h;let q=PC.get(key);if(!q){q={b:new Buf(w,h),bg:null,seed:null};PC.set(key,q);if(PC.size>6)PC.delete(PC.keys().next().value)}
 if(q.race!==race){q.bg=backdrop(w,h,race);q.race=race}
 const a=anchor(race),b=q.b,I0=clamp(infection),pl=race.plan,z={bipede:1,quadrupede:.95,fluttuante:.7,strisciante:1,insettoide:1.12,mole:.84}[pl],s=min(w,h*.92)/47*z*(1-.16*ease(clamp((I0-.68)/.3)));
 const ox={bipede:3,quadrupede:9,fluttuante:9,strisciante:3,insettoide:2,mole:9}[pl],oy={bipede:4,quadrupede:3,fluttuante:13,strisciante:4,insettoide:5,mole:-1}[pl];
 b.clear();const lx=I0*(pl==='mole'?8:pl==='bipede'||pl==='strisciante'?7:4);
 const pen=new Pen(b,w*.5-(a.x+lx-ox)*s,h*.47-(a.y-oy)*s,s,1);drawHost(pen,race,t,I0,{role,lod:0,disarm:1});
 // cornice metallica, poi la carne che la raggiunge
 const B0=P,F=max(3,min(w,h)*.045);P=new Pen(b,0,0,1,1,160);I=0;FQ=1;const bar=(x0,y0,x1,y1,m,r,o)=>D(G(x0,y0,0,x1,y1,0,[r,r],[r,r],0,0,3),m,{k:1,...o});
 bar(0,F*.35,w,F*.35,MT,F*.75,{p:4,w:11});bar(0,h-1-F*.35,w,h-1-F*.35,MT,F*.75,{p:4,w:11});bar(F*.35,0,F*.35,h,MT,F*.75,{p:4,w:11});bar(w-1-F*.35,0,w-1-F*.35,h,MT,F*.75,{p:4,w:11});
 for(const[X,Y,r]of[[0,0,.785],[w-1,0,2.356],[0,h-1,-.785],[w-1,h-1,-2.356]]){const c=cos(r),n=sin(r);D(G(X-c*2,Y-n*2,F,X+c*F*2.1,Y+n*F*2.1,F,[F*1.5,F*1.4,F*.7],[F*1.5,F*1.4,F*.7],0,0,2),TR,{k:1,p:race.cult==='corte'?11:race.cult==='chitina'?3:race.cult==='veli'?9:4,m2:SU,w:4});P.o(X+c*F*1.3,Y+n*F*1.3,F*2.4,max(.8,F*.26),GL)}
 if(I0>.12){T=t;LOD=0;const n=9;for(let i=0;i<n;i++){const e=ease(clamp((I0-.12-i*.075)/.28));if(e<=0)continue;const side=hash(i,race.seed,5),u=hash(i,race.seed,6),v=[[u*w,h-1,-1.57],[0,h*(.35+u*.65),0],[w-1,h*(.35+u*.65),PI],[u*w,0,1.57]][side<.45?0:side<.68?1:side<.9?2:3];blob(v[0],v[1],F*1.4,F*(1.3+u*1.6)*e,F*(1+u)*e,v[2]+1.57,FL,i);ten(v[0],v[1],F*1.6,v[2]+(u-.5),F*(4+u*5)*e,F*.55*e,i%3?FL:ME,i*2.1,{curl:(u-.5)*5,suck:0});if(i%3===1&&e>.8)eye(v[0]+cos(v[2])*F*.7,v[1]+sin(v[2])*F*.7,F*2.6,F*.6,i)}}
 P=B0;
 cx.drawImage(q.bg,0,0);
 // pulviscolo / spore nella luce
 for(let i=0;i<16;i++){const u=(t*(.02+hash(i,1,2)*.03)+hash(i,3,4))%1,X=(hash(i,5,6)*w+sin(t*.6+i)*5)|0,Y=(h*(1-u))|0;cx.fillStyle=i/16<I0?(i%2?'#c8e060':'#e07050'):'#5c8488';if(hash(i,floor(t*3),1)>.25)cx.fillRect(X,Y,1,1)}
 b.shade([race.accent[0]*.35+40,race.accent[1]*.35+60,race.accent[2]*.35+66]);cx.drawImage(b.cv,0,0);b.drawGlows(cx)}
// attrezzi di carne condivisi con galaxy.js (nessun nuovo nome globale)
const _o={x:0,y:0,z:0,r:1},RX=new Float32Array(92),RY=new Float32Array(92),RZ=new Float32Array(92),RQ=new Float32Array(92);
drawHost.kit={begin(pen,t,fq=1,lod=0){P=pen;T=t;I=0;FQ=fq;LOD=lod},ten,blob,eye,maw,spk,G,D,at,nt,vt,lod(n){LOD=n},
 // percorso campionato ogni pochi pixel, poi interpolato: costa poco anche con molte onde
 rope(f,len,m,o=NO,sd=1){const n=clamp(ceil(len*P.s/4.5),4,90);for(let i=0;i<=n;i++){f(i/n,_o);RX[i]=_o.x;RY[i]=_o.y;RZ[i]=_o.z;RQ[i]=_o.r}
  rope(t=>{const q=t*n;let i=q|0;if(i>=n)i=n-1;const e=q-i;Q[0]=RX[i]+(RX[i+1]-RX[i])*e;Q[1]=RY[i]+(RY[i+1]-RY[i])*e;Q[2]=RZ[i]+(RZ[i+1]-RZ[i])*e;Q[3]=RQ[i]+(RQ[i+1]-RQ[i])*e},len,m,o,0,sd)}};
return{makeRace,useRace,drawHost,drawHostPortrait}
})();
