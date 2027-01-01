// OSPITE — caste dello sciame. Ogni superficie viene scritta nel Buf del motore insieme a coordinate
// proprie (U,V) e a uno stile; un secondo passaggio (weave) "tesse" su quei pixel il materiale vivo:
// fibre, vene che pulsano, pori, crepe, scaglie. Così la figura si muove in ogni pixel.
// API globale
//  CASTES[id] {n,q,k,...}           PARTS[parte] {n, o:[[id,nome,descrizione,variante1,variante2]]} (nomi di riserva)
//  drawCreature(P,casta,build,t,st) st: look, walk (fase del passo), hit (0..1 attacco), grow{parte:0..1}, infl (0..1 rigonfio),
//                                   em(tipo,x,y) con tipi spore ember acid drool blood steam spark frost, lod 0 pieno · 1 medio · 2 minuscolo
//  creatureBounds(casta,build)      {x0,y0,x1,y1} in unità corporee (0,0 = terra), in memoria per corpo
//  drawThumb(ctx,casta,parte,mutazione,variante,w,h,t)   icona ravvicinata, 1 pixel = 1 unità del contesto
//  CREATURE_FX[tipo] {col,g}        colore e gravità consigliati
const {CASTES,PARTS,drawCreature,creatureBounds,drawThumb,CREATURE_FX,CreatureKit}=(()=>{
// ---------- materiali in più ----------
// Le tabelle del motore hanno 32 posti; hosts.js prende i liberi partendo da 31, qui usiamo solo 19, 24, 25, 26.
Object.assign(M,{FROST:19,SAIL:24,BRAIN:25,CORPSE:26});
RAMPS[M.FROST]=ramp('0c1626 1c3450 3a6488 6c9cbc a4cbdc d8eef4 ffffff');
RAMPS[M.SAIL]=ramp('0a1206 1a2c0c 32501a 588026 8cae3e c6d874 f6f4c0');
RAMPS[M.BRAIN]=ramp('1c0a12 43202c 744252 a86c78 d29a9c ecc4bc fff0e4');
RAMPS[M.CORPSE]=ramp('0c1012 20282a 3c4a48 64726a 929c8c bdc2ac e6e6d2');
TEX[M.FROST]=TEX[M.SAIL]=TEX[M.BRAIN]=TEX[M.CORPSE]=.7;WET[M.BRAIN]=1;
TEX[M.EYE]=.001; // quasi zero: per gli altri moduli non cambia nulla, qui permette di modulare l'ambra

// ---------- tessuti di rumore 256x256 ripetibili ----------
const NT=65536,SM=new Float32Array(NT),FB=new Float32Array(NT),VN=new Float32Array(NT),CE=new Float32Array(NT),CD=new Float32Array(NT),CI=new Float32Array(NT),GR=new Float32Array(NT);
{
 const vn=(x,y,px,py,s)=>{const X=floor(x),Y=floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),h=(a,b)=>hash((a%px+px)%px,(b%py+py)%py,s)*2-1;return lerp(lerp(h(X,Y),h(X+1,Y),u),lerp(h(X,Y+1),h(X+1,Y+1),u),v)};
 const C=15,cx=[],cy=[],ci=[];for(let i=0;i<C*C;i++){cx.push(hash(i,1,91));cy.push(hash(i,2,91));ci.push(hash(i,3,91))}
 for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i++){
  const a=x/256,b=y/256;
  const sx=vn(a*8,b*8,8,8,21)*.85,sy=vn(a*8,b*8,8,8,22)*.85;SM[i]=clamp((vn(a*9+sx,b*9+sy,9,9,1)*.72+vn(a*21+sy*1.3,b*21+sx*1.3,21,21,2)*.4)*1.35,-1,1);
  FB[i]=clamp((vn(a*9,b*74,9,74,3)*.75+vn(a*17,b*118,17,118,4)*.45)*1.35,-1,1);
  const wx=vn(a*11,b*11,11,11,7)*.35,wy=vn(a*11,b*11,11,11,8)*.35;
  VN[i]=max(clamp(1-abs(vn(a*6+wx,b*6+wy,6,6,5))*6.5),clamp(1-abs(vn(a*13+wx,b*13+wy,13,13,6))*6)*.86);
  const X=a*C,Y=b*C,fX=floor(X),fY=floor(Y);let f1=9,f2=9,id=0;
  for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const c=((fY+j+C)%C)*C+(fX+k+C)%C,d=hypot(fX+k+cx[c]-X,fY+j+cy[c]-Y);if(d<f1){f2=f1;f1=d;id=c}else if(d<f2)f2=d}
  CE[i]=f2-f1;CD[i]=f1;CI[i]=ci[id];GR[i]=hash(x,y,17)*2-1;
 }
}
const SN=new Float32Array(4096);for(let i=0;i<4096;i++)SN[i]=Math.sin(i/4096*TAU);
const sn=x=>SN[(x*651.8986469+4194304)&4095];
const at=(u,v)=>((v+8192)&255)<<8|((u+8192)&255);

// ---------- stili di superficie ----------
const FLE=1,BON=2,CHI=3,EMB=4,VET=5,MUF=6,MIM=7,BRI=8,SPE=9,PUS=10,EYS=11,FAC=12,WNG=13,ACI=14,GUT=15,HRT=16,VIS=17,BRN=18,CRY=19,SAI=20,COM=21,SUK=22,EGS=23,ELE=24,LAM=25,COR=26,SHL=27,FIA=28,STO=29,ROO=30,NER=31,MAW=32,PAP=33,CLO=34,SME=35,TON=36,ICE=37,BLA=38,CRU=39,CMP=40,PLA=41,HID=42,SCL=43,FUR=44,ROC=45,JEL=46,FEA=47,INS=48,PNL=49,AMN=50,GLY=51,RAG=52;

const WILD=new Uint8Array(64);for(const s of[HID,SCL,FUR,ROC,JEL,FEA,INS,GLY])WILD[s]=1; // superfici che la nostra carne può invadere
// Tavolozza per singolo Buf: b._pal={indice:rampa} vale solo per quel disegno (clear la azzera, shade la applica e ripristina).
{const c0=Buf.prototype.clear,s0=Buf.prototype.shade;Buf.prototype.clear=function(){this._pal=null;c0.call(this)};
 Buf.prototype.shade=function(...a){const p=this._pal;if(!p)return s0.apply(this,a);const o={};for(const k in p){o[k]=RAMPS[k];RAMPS[k]=p[k]}try{s0.apply(this,a)}finally{for(const k in o)RAMPS[k]=o[k]}}}

// ---------- stato del disegno ----------
let IFX=0,IFS=0,SIG=0,PURE=0;
let SKM=1,SKS=FLE,SKV=0,q=1,HI=0;
let B,gZ,gMt,gA,gBn,gCn,gTt,gU,gV,gS,gG,gK,gHH,bw=0,bh=0,px0=0,py0=0,ps=1,pf=1,pz=0;
let dx0,dy0,dx1,dy1,meas=false,PT='',BX=null,LO=0,T=0,grp=0,bk=4,CUT=2,AMP=0,FLAT=1,NB=1,CAP=1,TXY=null,EMI=null,MIN=.62;
const FX=[];let FN=0; // parametri per occhi, facce e bocche (indice in K)
const QX=new Float64Array(64),QY=new Float64Array(64),QZ=new Float64Array(64),QR=new Float64Array(64);let QN=0,EX=0,EY=0,EA=0;
function side(b){return b._cr||(b._cr={U:new Float32Array(b.w*b.h),V:new Float32Array(b.w*b.h),S:new Uint8Array(b.w*b.h),G:new Uint8Array(b.w*b.h),K:new Uint8Array(b.w*b.h),H:new Float32Array(b.w*b.h)})}
function mbox(x0,y0,x1,y1){for(const k of PT?['all',PT]:['all','base']){const b=BX[k]||(BX[k]=[1e9,1e9,-1e9,-1e9]);b[0]=min(b[0],x0);b[1]=min(b[1],y0);b[2]=max(b[2],x1);b[3]=max(b[3],y1)}}
const dirty=(x0,y0,x1,y1)=>{if(x0<dx0)dx0=x0;if(y0<dy0)dy0=y0;if(x1>dx1)dx1=x1;if(y1>dy1)dy1=y1};
const NORM=new Uint8Array(64);for(const s of[EYS,FAC,MAW,HRT,LAM,EGS,CMP,AMN])NORM[s]=1; // stili che usano U,V normalizzati -1..1

// Ellissoide irregolare; si fonde con ciò che appartiene allo stesso gruppo (grp).
function blob(x,y,z,rx,ry,rot,mat,sty,sd=0){
 if(!(rx>.01&&ry>.01))return;
 const cs0=cos(rot),sn0=sin(rot);
 if(meas){const ex=hypot(rx*cs0,ry*sn0),ey=hypot(rx*sn0,ry*cs0);mbox(x-ex,y-ey,x+ex,y+ey);return}
 const Z=gZ,Mt=gMt,A=gA,Bn=gBn,Cn=gCn,Tt=gTt,U=gU,V=gV,S=gS,G=gG,K=gK;
 const s=ps,X=px0+pf*s*x,Y=py0+s*y,zc=pz+z*s;rx=max(rx*s,MIN);ry=max(ry*s,MIN);
 const am=AMP,g=1+am,ex=hypot(rx*cs0,ry*sn0)*g,ey=hypot(rx*sn0,ry*cs0)*g;
 const x0=max(0,ceil(X-ex)),x1=min(bw-1,floor(X+ex)),y0=max(0,ceil(Y-ey)),y1=min(bh-1,floor(Y+ey));if(x1<x0||y1<y0)return;dirty(x0,y0,x1,y1);
 const rz=min(rx,ry)*FLAT,ztop=zc+rz*(1+am)+(grp?bk*s*.25:0),irx=1/rx,iry=1/ry,n=NORM[sty],kk=bk*s,cut=CUT,f=pf,gr=grp,tx=TXY?TXY[0]:x-sd*37.7,ty=TXY?TXY[1]:y-sd*19.3,ns=sd*53+7,dmax=1/(1-am),kd=sty===SKS&&SKV?SKV:sd;
 for(let py=y0;py<=y1;py++){const dy=py-Y;for(let px=x0,i=py*bw+x0;px<=x1;px++,i++){
  if(Z[i]>=ztop)continue;const dx=(px-X)*f,u=(dx*cs0+dy*sn0)*irx,v=(dy*cs0-dx*sn0)*iry;let d=u*u+v*v,na=0,nb=0;
  if(am){if(d>=dmax)continue;const j=((v*26+ns*3+4096)&255)<<8|((u*26+ns+4096)&255),q=SM[j];d*=1-am*q;if(d<1&&NB){na=(SM[(j+3)&65535]-q)*am*1.6;nb=(SM[(j+768)&65535]-q)*am*1.6}}
  if(d>=1||cut<2&&v>cut+.09*sin(u*9+ns)+.05*sin(u*23+ns))continue;
  const q=sqrt(1-d);let zz=zc+q*rz;const zo=Z[i];let w=1;
  if(gr&&G[i]===gr&&S[i]){const h=.5+.5*(zz-zo)/kk;if(h<=0)continue;if(h<1){w=h;zz=zo+(zz-zo)*h+kk*h*(1-h)}}
  else if(zz<=zo)continue;
  let a=(u-na)*irx,b=(v-nb)*iry,c=q/rz;const l=1/sqrt(a*a+b*b+c*c);a*=l;b*=l;c*=l;let ra=(a*cs0-b*sn0)*f,rb=a*sn0+b*cs0;
  if(w<1){ra=A[i]+(ra-A[i])*w;rb=Bn[i]+(rb-Bn[i])*w;c=Cn[i]+(c-Cn[i])*w}
  Z[i]=zz;A[i]=ra;Bn[i]=rb;Cn[i]=c;if(w<.5)continue;
  Mt[i]=mat;S[i]=sty;G[i]=gr;K[i]=kd;Tt[i]=0;
  if(n){U[i]=u;V[i]=v}else{U[i]=((px-px0)*f/s-tx)*s;V[i]=((py-py0)/s-ty)*s}
 }}
}
// Tubo continuo lungo i nodi Q*: niente perle, coordinate lungo e attorno alla fibra.
function strip(mat,sty,sd=0){
 const n=QN-1;if(C&&!C.air)for(let i=0;i<=n;i++){const g=.6+(QZ[i]>0?QZ[i]*.13:0);if(QY[i]>g)QY[i]=g}EX=QX[n];EY=QY[n];EA=atan2(QY[n]-QY[n-1],QX[n]-QX[n-1]);
 if(meas){for(let i=0;i<=n;i++)mbox(QX[i]-QR[i],QY[i]-QR[i],QX[i]+QR[i],QY[i]+QR[i]);return}
 const Z=gZ,Mt=gMt,A=gA,Bn=gBn,Cn=gCn,Tt=gTt,U=gU,V=gV,S=gS,G=gG,K=gK;
 const s=ps,f=pf,kk=bk*s,gr=grp,kd=sty===SKS&&SKV?SKV:sd;let L=0;
 for(let k=0;k<n;k++){
  const ax=px0+f*s*QX[k],ay=py0+s*QY[k],bx=px0+f*s*QX[k+1],by=py0+s*QY[k+1],r0=max(MIN,QR[k]*s),r1=max(MIN,QR[k+1]*s),z0=pz+QZ[k]*s,z1=pz+QZ[k+1]*s;
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy,il=l2>1e-6?1/l2:0,len=sqrt(l2),dr=r1-r0,dz=z1-z0,R=max(r0,r1);
  const x0=max(0,ceil(min(ax-r0,bx-r1))),x1=min(bw-1,floor(max(ax+r0,bx+r1))),y0=max(0,ceil(min(ay-r0,by-r1))),y1=min(bh-1,floor(max(ay+r0,by+r1)));
  if(x1>=x0&&y1>=y0){dirty(x0,y0,x1,y1);
  // margini ai giunti: quel tanto che basta a chiudere la piega, cappucci pieni solo alle estremità
  let m0=r0,m1=r1;if(l2>1e-6){if(k>0){const px_=f*(QX[k]-QX[k-1]),py_=QY[k]-QY[k-1],l=hypot(px_,py_)||1,c=(px_*dx+py_*dy)/(l*len);if(c>0)m0=min(r0,r0*sqrt(max(0,1-c*c))+1.1)}if(k<n-1){const px_=f*(QX[k+2]-QX[k+1]),py_=QY[k+2]-QY[k+1],l=hypot(px_,py_)||1,c=(px_*dx+py_*dy)/(l*len);if(c>0)m1=min(r1,r1*sqrt(max(0,1-c*c))+1.1)}else if(!CAP)m1=0}
  const RL=R*len,d0=-m0*len,d1=l2+m1*len,flat=l2<=1e-6,ztop=max(z0,z1)+R+(gr?kk*.25:0);
  for(let py=y0;py<=y1;py++){const ey=py-ay;let xa=x0,xb=x1;
   if(!flat){if(dy>1e-3){xa=max(xa,ceil(ax+(dx*ey-RL)/dy));xb=min(xb,floor(ax+(dx*ey+RL)/dy))}else if(dy<-1e-3){xa=max(xa,ceil(ax+(dx*ey+RL)/dy));xb=min(xb,floor(ax+(dx*ey-RL)/dy))}
    const e=ey*dy;if(dx>1e-3){xa=max(xa,ceil(ax+(d0-e)/dx));xb=min(xb,floor(ax+(d1-e)/dx))}else if(dx<-1e-3){xa=max(xa,ceil(ax+(d1-e)/dx));xb=min(xb,floor(ax+(d0-e)/dx))}}
  for(let px=xa,i=py*bw+xa;px<=xb;px++,i++){
   if(Z[i]>=ztop)continue;const ex=px-ax,cr=dx*ey-dy*ex,tt=flat?0:(ex*dx+ey*dy)*il;const t=tt<0?0:tt>1?1:tt,r=r0+dr*t,qx=ex-dx*t,qy=ey-dy*t,d2=qx*qx+qy*qy,r2=r*r;if(d2>=r2)continue;
   const q=sqrt(1-d2/r2);let zz=z0+dz*t+q*r;const zo=Z[i];let w=1;
   if(gr&&G[i]===gr&&S[i]){const h=.5+.5*(zz-zo)/kk;if(h<=0)continue;if(h<1){w=h;zz=zo+(zz-zo)*h+kk*h*(1-h)}}
   else if(zz<=zo)continue;
   let a=qx/r,b=qy/r,c=q;if(w<1){a=A[i]+(a-A[i])*w;b=Bn[i]+(b-Bn[i])*w;c=Cn[i]+(c-Cn[i])*w}
   Z[i]=zz;A[i]=a;Bn[i]=b;Cn[i]=c;if(w<.5)continue;
   const dn=l2>1e-6?min(1,abs(cr)*il*len/r):sqrt(d2)/r;Mt[i]=mat;S[i]=sty;G[i]=gr;K[i]=kd;Tt[i]=0;U[i]=L+len*tt+sd*41;V[i]=(cr*f>0?1:-1)*dn*(1+.35*dn*dn)*r+sd*23;
  }}}
  L+=len;
 }
}
// Triangolo con coordinate (per membrane e cristalli)
function utri(ax,ay,az,au,av,bx,by,bz,bu,bv,cx,cy,cz,cu,cv,nx,ny,mat,sty,sd=0,hole=0){
 if(meas){mbox(min(ax,bx,cx),min(ay,by,cy),max(ax,bx,cx),max(ay,by,cy));return}
 const Z=gZ,Mt=gMt,A=gA,Bn=gBn,Cn=gCn,Tt=gTt,U=gU,V=gV,S=gS,G=gG,K=gK;
 const s=ps,f=pf;ax=px0+f*s*ax;bx=px0+f*s*bx;cx=px0+f*s*cx;ay=py0+s*ay;by=py0+s*by;cy=py0+s*cy;az=pz+az*s;bz=pz+bz*s;cz=pz+cz*s;
 const x0=max(0,floor(min(ax,bx,cx))),x1=min(bw-1,ceil(max(ax,bx,cx))),y0=max(0,floor(min(ay,by,cy))),y1=min(bh-1,ceil(max(ay,by,cy))),D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
 if(abs(D)<.01||x1<x0||y1<y0)return;dirty(x0,y0,x1,y1);const nz=sqrt(max(0,1-nx*nx-ny*ny)),iD=1/D;
 for(let y=y0;y<=y1;y++)for(let x=x0,i=y*bw+x0;x<=x1;x++,i++){
  const p=((by-cy)*(x-cx)+(cx-bx)*(y-cy))*iD,q=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))*iD,r=1-p-q;if(p<-.002||q<-.002||r<-.002)continue;
  const z=p*az+q*bz+r*cz;if(z<=Z[i])continue;const u=p*au+q*bu+r*cu,v=p*av+q*bv+r*cv;
  if(hole){const fr=v-floor(v),e=1-hole*(4*fr*(1-fr))-(SM[at(v*60+sd*31,u*20)]+1)*hole*.22;if(u>e)continue;if(hole>.2&&u>.35&&SM[at(u*70+sd*17,v*46+sd*9)]>.86-hole*.45)continue}
  Z[i]=z;Mt[i]=mat;S[i]=sty;G[i]=0;K[i]=sd;Tt[i]=0;A[i]=nx*f;Bn[i]=ny;Cn[i]=nz;U[i]=u;V[i]=v;
 }
}
// un singolo pixel (mosche, scintille, gocce lontane)
function dot(x,y,z,mat,w=1,h=1){if(meas){mbox(x,y,x,y);return}const Z=gZ,Mt=gMt,A=gA,Bn=gBn,Cn=gCn,Tt=gTt,U=gU,V=gV,S=gS,G=gG,K=gK;const X=Math.round(px0+pf*ps*x),Y=Math.round(py0+ps*y),zz=pz+z*ps;for(let j=0;j<h;j++)for(let k=0;k<w;k++){const a=X+k,b=Y+j;if(a<0||b<0||a>=bw||b>=bh)continue;const i=b*bw+a;if(zz<=Z[i])continue;Z[i]=zz;Mt[i]=mat;S[i]=0;G[i]=0;A[i]=-.3;Bn[i]=-.5;Cn[i]=.8;Tt[i]=0}}

// ---------- costruttori di curve ----------
const nn=(a,b=max(4,a>>1),c=max(3,a>>2))=>LO===2?c:LO===1?b:a;
function bez(ax,ay,bx,by,cx,cy,r0,r1,z0=0,z1=z0,n=9,wob=0,ph=0){n=nn(n);const l=hypot(cx-ax,cy-ay)||1,nx=-(cy-ay)/l,ny=(cx-ax)/l;QN=n+1;for(let i=0;i<=n;i++){const t=i/n,u=1-t,w=wob?sin(t*5+ph)*wob*t:0;QX[i]=u*u*ax+2*u*t*bx+t*t*cx+nx*w;QY[i]=u*u*ay+2*u*t*by+t*t*cy+ny*w;QZ[i]=z0+(z1-z0)*t;QR[i]=r0+(r1-r0)*t}}
// spasmo: scossa improvvisa e breve, indipendente per ogni seme
const spasm=(sd,per=2.7,p=.3)=>{const x=T/per+sd*.377,k=floor(x),f=(x-k)*per;return f<.55&&hash(k,sd*13|0,77)<p?sin(f/.55*PI):0};
// tentacolo a catena: ogni segmento ruota per conto suo
function tent(x,y,a,len,r0,r1,o={}){
 const n=nn(o.n||13),{z0=0,z1=z0,curl=0,wob=.55,spd=1.5,ph=0,mat=SKM,sty=SKS,sd=0,per=.13}=o,sp=LO===2?0:spasm(ph*3.1+sd,3.1,.25),st=len/n;QN=n+1;let X=x,Y=y;
 for(let i=0;i<=n;i++){const u=i/n,an=a+curl*u*u+sin(u*4.1-T*spd+ph)*wob*u+sin(u*8.3-T*spd*1.73+ph*2.3)*wob*.38*u+(sp?sp*sin(u*8-T*26)*.55*u:0);
  QX[i]=X;QY[i]=Y;QZ[i]=z0+(z1-z0)*u;QR[i]=(r0+(r1-r0)*pow(u,.8))*(1+per*sin(u*12-T*3.3+ph));X+=cos(an)*st;Y+=sin(an)*st}
 strip(mat,sty,sd);
}
const pow=Math.pow,pow4=v=>v*v*v*v;
// arto attraverso i punti dati [x,y,z,r] (Catmull-Rom)
function limb(pts,mat,sty,sd=0,sub=4,wv=0,ph=0){sub=LO===2?1:LO===1?2:sub;let n=0;const m=pts.length;
 for(let i=0;i<m-1;i++){const a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(m-1,i+2)];for(let j=0;j<sub+(i===m-2?1:0);j++){const t=j/sub,t2=t*t,t3=t2*t,f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3);
  const w=wv?sin(n*.9-T*2.4+ph)*wv:0;QX[n]=f(0)+w;QY[n]=f(1)+w*.3;QZ[n]=f(2);QR[n]=max(.2,f(3))*(1+.07*sin(n*1.3-T*3.6+ph));n++}}
 QN=n;strip(mat,sty,sd)}
// filamento avvolto attorno all'ultimo arto tracciato
const WX=new Float64Array(64),WY=new Float64Array(64),WZ=new Float64Array(64),WR=new Float64Array(64);
function wrap(r,turns,ph,mat,sty,sd=0){const n=QN;for(let i=0;i<n;i++){WX[i]=QX[i];WY[i]=QY[i];WZ[i]=QZ[i];WR[i]=QR[i]}
 for(let i=0;i<n;i++){const j=min(n-2,i),dx=WX[j+1]-WX[j],dy=WY[j+1]-WY[j],l=hypot(dx,dy)||1,a=i/(n-1)*turns*TAU+ph,c=sin(a)*WR[i]*.95;QX[i]=WX[i]-dy/l*c;QY[i]=WY[i]+dx/l*c;QZ[i]=WZ[i]+cos(a)*WR[i]*.95;QR[i]=r*(1-.5*i/n)}
 strip(mat,sty,sd);QN=n;for(let i=0;i<n;i++){QX[i]=WX[i];QY[i]=WY[i];QZ[i]=WZ[i];QR[i]=WR[i]}EX=WX[n-1];EY=WY[n-1]}
function spike(x,y,a,len,r,z=0,curve=0,mat=M.BONE,sty=BON,sd=0,n=5){const ex=x+cos(a)*len,ey=y+sin(a)*len;bez(x,y,(x+ex)/2-sin(a)*curve*len,(y+ey)/2+cos(a)*curve*len,ex,ey,r,.15,z,z,n);const m=QN-1;for(let i=1;i<m;i++)QR[i]=r*pow(1-i/m,.75);strip(mat,sty,sd)}
const seg=(ax,ay,bx,by,r0,r1,z0,z1,mat,sty,sd=0)=>{bez(ax,ay,(ax+bx)/2,(ay+by)/2,bx,by,r0,r1,z0,z1,3);strip(mat,sty,sd)};
const cord=(ax,ay,bx,by,sag,r,z0,z1,mat,sty,sd=0)=>{bez(ax,ay,(ax+bx)/2+sin(T*1.3+sd)*.6,(ay+by)/2+sag+sin(T*2.1+sd*2)*.5,bx,by,r,r*.8,z0,z1,6);strip(mat,sty,sd)};

const fxi=o=>{const i=FN++%250;FX[i]=o;return i};
// ---------- anatomia ricorrente ----------
function eye(x,y,z,r,look=0,o={}){
 const {ph=x*.7+y*.3,iris=M.EYE,slit=0,lid=1,two=0}=o,k=floor(T*.9+ph*.61),j=hash(k,ph*10|0,5),jl=look+(j-.5)*2.2,bl=(T*.29+ph*.173)%1;
 const op=bl>.955?abs(bl-.9775)/.0225*.9+.02:(.78+.22*hash(k,3,ph*7|0));
 if(LO===2||r*ps<1.1){blob(x,y,z,r*1.25,r*1.25,0,M.GUM,0);blob(x,y,z+r*.7,r*.9,r*.9*max(.3,op),0,M.EYE,0);if(r*ps>1.4)blob(x+cos(jl)*r*.25,y+sin(jl)*r*.2,z+r*1.4,r*.4,r*.45,0,M.BLACK,0);return}
 if(lid){const am=AMP;AMP=.3;blob(x,y,z-r*.25,r*1.55,r*1.4,.3,SKM===M.CAMO?M.FLESH:SKM,SKS===MIM?FLE:SKS,3);AMP=am}
 blob(x,y,z+r*.45,r,r*.96,0,M.EGG,EYS,fxi({lx:cos(jl)*.36*(.4+j*.6),ly:sin(jl)*.3,op,iris,slit,ph,two}));
}
// occhi scuri e umidi in un colpo solo
function face(x,y,z,r,rot,o={}){const {open=.5+.5*sin(T*1.1+x),mat=M.CORPSE,merge=1,ph=x}=o;blob(x,y,z,r*.8,r,rot,mat,FAC,fxi({open:clamp(open),merge,ph,tw:sin(T*.9+ph)*.12}))}
function hand(x,y,a,r,z,o={}){const {mat=M.CORPSE,sty=COR,open=1,ph=x+y}=o;blob(x,y,z,r,r*.8,a,mat,sty);if(LO===2)return;for(let i=0;i<5;i++){const s=(i-2)*.36*open+(i===4?.45:0),c=sin(T*2.3+i*.9+ph)*.35,L=r*(i===4?1.3:2-abs(i-1.5)*.18),b=a+s,x1=x+cos(b)*r*.7,y1=y+sin(b)*r*.7,x2=x1+cos(b+c*.4)*L*.6,y2=y1+sin(b+c*.4)*L*.6;bez(x1,y1,x2,y2,x2+cos(b+c+.5)*L*.5,y2+sin(b+c+.5)*L*.5,r*.3,r*.17,z+.6,z+1,4);strip(mat,sty,i)}}
function arm(x,y,a,len,r,z,o={}){const {mat=M.CORPSE,sty=COR,bend=.9,ph=x,grab=0}=o,s=sin(T*1.7+ph)*.28+spasm(ph,2.3,.4)*.5,ex=x+cos(a+s)*len*.5,ey=y+sin(a+s)*len*.5,b=a+s+bend+sin(T*2.2+ph*2)*.3,hx=ex+cos(b)*len*.5,hy=ey+sin(b)*len*.5;limb([[x,y,z,r*1.15],[(x+ex)/2,(y+ey)/2,z,r*1.05],[ex,ey,z+.5,r*.85],[(ex+hx)/2,(ey+hy)/2,z+1,r*.85],[hx,hy,z+1.5,r*.55]],mat,sty,2,3);hand(hx+cos(b)*r*.7,hy+sin(b)*r*.7,b+grab,r*.95,z+1.5,{mat,sty,ph})}
// attacco: carne rigonfia, bordo lacerato, tendini tirati
function sock(x,y,a,r,z,o={}){
 const g0=grp;grp=1;const am=AMP;AMP=.35;blob(x-cos(a)*r*.35,y-sin(a)*r*.35,z-r*.2,r*1.25,r*1.45,a,SKM,SKS,5);AMP=am;grp=g0;if(LO===2)return;
 blob(x+cos(a)*r*.35,y+sin(a)*r*.35,z+r*.45,r*.55,r*1.12,a,M.GUM,GUT,1);
 if(LO)return;for(let k=0;k<5;k++){const s=(k-2)/2.2,bx=x-sin(a)*r*1.15*s,by=y+cos(a)*r*1.15*s,an=a+s*.5+sin(T*2.6+k+x)*.12;spike(bx,by,an,r*(.95+.5*hash(k,x*3|0,4)),r*.26,z+r*(.75-abs(s)*.4),s*.25,SKM===M.FLESH?M.MEMB:SKM,SKS,k)}
 if(o.sin!==0)for(let k=0;k<3;k++){const s=(k-1)*1.5;cord(x-cos(a)*r*1.6-sin(a)*r*s,y-sin(a)*r*1.6+cos(a)*r*s,x+cos(a)*r*1.3-sin(a)*r*s*.3,y+sin(a)*r*1.3+cos(a)*r*s*.3,0,max(.45,r*.11),z+r*.7,z+r*.8,M.MEMB,FLE,k+2)}
}
// budella che pendono e oscillano
function guts(x,y,x2,y2,sag,r,z,sd=0){const s=sin(T*1.2+sd)*sag*.14;bez(x,y,(x+x2)/2+s,(y+y2)/2+sag*2,x2,y2,r,r*.9,z,z,12);for(let i=0;i<QN;i++)QR[i]*=1+.22*sin(i*1.5-T*4+sd);strip(M.ORGAN,VIS,sd)}
function drool(x,y,z,len,sd=0,mat=M.EGG){if(LO)return;const c=(T*.45+sd*.31)%1,L=len*(.35+c*.75);bez(x,y,x+sin(T*1.7+sd)*.6,y+L*.5,x+sin(T*1.7+sd)*1.1,y+L,.38,.22,z,z,4);strip(mat,SME);blob(x+sin(T*1.7+sd)*1.1*c,y+L*c,z+.4,.55,.8,0,mat,SME)}
function ribs(x,y,w,h,n,z,lean=.25,r=1,o={}){
 FLAT=.12;AMP=.2;blob(x,y,z,w*.6,h*.62,o.rot||0,M.GUM,GUT,2);FLAT=1;AMP=0;for(let k=0;k<n;k++){const u=(k+.5)/n-.5,X=x+u*w*1.08,br=sin(T*2.1+k*.4)*.4;bez(X+h*lean*.5,y-h*.66,X-h*(.2+lean*.6)-br,y+h*.05,X+h*lean*.3,y+h*(.5+.16*hash(k,3,n)),r*1.2,r*.4,z+1.2,z+1.6,7);if(o.broken===k)QN=max(3,QN>>1);strip(M.BONE,BON,k)}
 if(LO===0)for(let k=0;k<n;k++)cord(x-w*.5+w*k/n,y-h*.4,x-w*.4+w*(k+.8)/n,y+h*.35,1,.4,z+2,z+2.4,M.MEMB,FLE,k)}
// spruzzo di viticci all'estremità di un arto
function splay(x,y,a,len,r,n,z,o={}){const {fan=1.9,ph=x,claw=1,flat=0}=o;n=LO===2?2:LO===1?min(3,n):n;for(let i=0;i<n;i++){const u=n>1?i/(n-1)-.5:0,L=len*(.75+.5*hash(i,ph*5|0,6));tent(x,y,a+u*fan,L,r*(1-.25*abs(u)),r*.2,{z0:z,z1:z+(i%2?1.5:-1),curl:flat?-u*fan*.8:u*.9,wob:.4,spd:1.8+i*.13,ph:ph+i*1.9,n:7,sd:i});if(claw&&i%2===0&&LO===0)spike(EX,EY,EA,r*1.5,r*.32,z+1,.2)}}
const KM={mote:'spore',fly:null,psi:'spark',rad:'spark',glint:null,pus:'drool',larva:'drool',smoke:'steam',spit:'drool'}; // solo tipi noti al palcoscenico
const em=(k,x,y)=>{if(EMI&&!meas&&(k=k in KM?KM[k]:k))EMI(k,px0+pf*ps*x,py0+ps*y)};
const chance=(p,k)=>EMI&&!meas&&hash(T*60|0,k,311)<p;
const glow=(x,y,r,c,a)=>{if(!meas)B.glow(px0+pf*ps*x,py0+ps*y,r*ps,c,a)};

// testa in miniatura: i viticci finiscono in copie più piccole della creatura
function mini(x,y,a,r,z,ph){const o=.22+.34*max(0,sin(T*1.7+ph))+HI*.3,c=cos(a),s0=sin(a),g=grp,X=x+c*r*.4,Y=y+s0*r*.4;grp=1;AMP=.15;blob(X,Y,z,r*1.1,r*.85,a,SKM,SKS,3);AMP=0;
 for(const s of[-1,1]){const b=a+s*o,jx=X+c*r*.5-s0*s*r*.38,jy=Y+s0*r*.5+c*s*r*.38,ex=jx+cos(b)*r*1.7,ey=jy+sin(b)*r*1.7;grp=1;bez(jx,jy,(jx+ex)/2-s0*s*r*.3,(jy+ey)/2+c*s*r*.3,ex,ey,r*.44,r*.14,z+.5,z+1,4);strip(SKM,SKS,2);grp=0;if(LO<2)for(let k=0;k<(LO?1:3);k++){const u=.45+k*.26;spike(lerp(jx,ex,u),lerp(jy,ey,u),b-s*1.45,r*.55,max(.4,r*.13),z+r*.4,0,M.BONE,BON,k,2)}}
 grp=g;if(LO<2){blob(X+c*r*.75,Y+s0*r*.75,z+r*.3,r*.5,r*.3,a,M.GUM,0);eye(X+s0*r*.35-c*r*.1,Y-c*r*.35-s0*r*.1,z+r*.7,r*.34,LOOK,{ph,lid:0})}}
// sacca amniotica: membrana tesa, qualcosa di raggomitolato dentro
function amnio(x,y,z,r,rot,k){const p=1+.05*sin(T*1.8+k);AMP=.05;blob(x,y,z,r*.88*p,r*1.1/p,rot,M.EYE,AMN,k);AMP=0;if(LO<2)for(let i=-1;i<2;i++){bez(x+i*r*.4,y-r*1.05,x+i*r*1.05,y,x+i*r*.35,y+r*1.02,max(.45,r*.09),max(.35,r*.05),z,z,6);for(let j=0;j<QN;j++)QZ[j]=z+r*.95*sin(j/(QN-1)*PI)*(i?.72:1);strip(i?M.MEMB:M.ORGAN,i?FLE:VIS,i+k)}}
// ---------- weave: il materiale vivo, una volta per pixel visibile ----------
const FINE=new Uint8Array(64);for(const s of[FLE,PUS,EMB,VET,MUF,MIM,BRI,SPE,STO])FINE[s]=1; // da lontano la trama si infittisce
const PUR=new Uint8Array(64);for(const s of[BON,BLA,PLA,CHI,ROO,MUF,CRU,PAP,COR,NER,ICE,BRN])PUR[s]=1; // nelle bestie sane niente carne nostra
function weave(){
 if(dx1<dx0)return;const Z=gZ,Mt=gMt,A=gA,Bn=gBn,Cn=gCn,Tt=gTt,U=gU,V=gV,S=gS,G=gG,K=gK,HH=gHH;const w=bw,t=T,h1=bh-1,w1=bw-1,lo=LO,iz=1/(ps*sqrt(q)),OG=strain?M.MEMB:M.ORGAN;
 for(let y=dy0;y<=dy1;y++)for(let x=dx0,i=y*w+x;x<=dx1;x++,i++){
  let s=S[i];if(!s)continue;let u=U[i],v=V[i];if(lo===2&&FINE[s]){u*=2.1;v*=2.1}let m=Mt[i],d=0,h=0;
  if(IFX>0&&WILD[s]){const f=s===FEA,uu=f?u*46:u,vv=f?v*30:v,j=at(uu*.85+IFS,vv*.85),e=IFX*1.22-.1-(SM[j]*.5+.5)*.8-(SM[at(uu*1.6+IFS,vv*1.6+t)]*.5+.5)*.2;if(e>0){if(f){u=uu;v=vv}if(e<.035){m=M.GUM;d=-.2;h=3;s=0}else{s=FLE;m=M.FLESH}}else if(e>-.07)d=-1.1}
  const d9=d;const k=K[i],a=A[i],b=Bn[i],c=Cn[i];
  switch(s){
  case FLE:case SUK:case PUS:{
   const w0=SM[at(u*.6,v*.6-t*2.2)],w2=SM[at(u*1.7+90+t*5,v*1.7+40)],f=FB[at(u*.85-t*5+w0*16,v*1.02+w0*13+w2*2)];
   d=f*.85+w0*.6-.42;h=f*1.15+w0*2.2+w2*.9;
   const cw=sn(u*.1+v*.05-t*2.7+w0*3);if(cw>.45){const e=(cw-.45)*1.5;d+=e*.75;h+=e*1.4}
   if(w0>.5){m=OG;d-=.95}else if(w2<-.42)m=M.MEMB;
   if(f>.6&&w2>-.1&&w0<.5){m=M.MEMB;d=.85+f*.5;h+=1.2}
   const vn=VN[at(u*.75+w0*9+40,v*.75+w2*3)];
   if(vn>.58){const p=sn((u+v)*.24-t*7.5+w0*5);h+=1.5;if(p>.35){d=p*1.05;m=M.ORGAN}else{d=-1.35;m=M.MEMB}}
   else if(vn>.4)d-=.5;
   const jj=at(u*1.05+w0*4,v*1.05+7),cd=CD[jj],ci=CI[jj];
   if(ci>.8){const o=.05+.08*sn(t*2.3+ci*60);if(cd<o){m=M.GUM;d=-.6;h-=1.5}else if(cd<o+.12)d+=.9}
   if(SIG){const wv=sn(u*.05-v*.065-t*.8);if(wv>.62){const cn=SM[at(u*.9+t*3,v*.9-t*2)]*2.1+8,fr=abs(cn-(cn|0)-.5);if(fr<.035&&w2>-.3){m=M.IRIS;d=-3.9+(wv-.62)*3.6}else if(fr<.12)d-=1}} // segni che strisciano sotto la pelle
   if(s===SUK&&b>.12&&c>.1){const e=((u%5.6+5.6)%5.6)-2.8,g=(b-.62)*6,r=e*e+g*g*.9;if(r<5.4){if(r<1.3+.7*sn(t*3+u*.18)){m=M.GUM;d=-.3}else{m=M.EGG;d=.1-r*.16;h+=1.5}}}
   if(s===PUS){if(m===M.FLESH&&w0<.15){m=M.MEMB;d+=.35}const j=at(u*.92+w0*2,v*.92+60),pc=CD[j],pi=CI[j],gr=(t*.22+pi*7)%1,R=pi>.62?.16+.3*min(1,gr*1.35)*(gr>.94?.3:1):0;if(pc<R){const e=pc/R;h+=(1-e*e)*7;if(e<.52){m=k===101?M.ACID:e<.22?M.EGG:M.EYE;d=k===101?-.6+e:1-e;if(gr>.9&&e<.3){m=M.GUM;d=-1}}else{m=M.HEART;d=-.7-e*.7}}else if(pc<R+.1){m=M.GUM;d=.4}}
   break}
  case BON:{const uu=u-k*41,f=FB[at(u*.55,v*2.6+k*9)],vn=VN[at(u*.8+k*31,v*1.3)],w0=SM[at(u*1.4,v*2+k*50)];d=f*1.15+w0*.6;h=f*.7;if(vn>.66)d-=2.1;const bl=2.6+w0*3+1.3*sn(t*1.6+k);if(uu<bl){m=uu<bl*.6?M.FLESH:OG;d=-.5+f*.8}else if(uu<bl+1.6)d-=1.4;const sh=sn(uu*.16-t*2.4+k*2);if(sh>.8)d+=.75;
   const dr=FB[at(uu*.6-t*7,v*1.7+k*29)];if(dr>.72){m=M.HEART;d=-1.3}break}
  case BLA:{const uu=u-k*41,f=FB[at(u*.4,v*1.9+k*9)],w0=SM[at(u*1.2,v+k*50)],vn=VN[at(u*.7+k*31,v*.9)];d=f*.8+w0*.45;h=f*.5;if(vn>.72)d-=1.8;if(b>.45)d+=1.5;const st=SM[at(v*1.3+k*29,uu*.8-t*3)];if(st+f*.3>.8){m=M.FLESH;d=-.7}else if(st>.5)d-=1;d-=.35;const sh=sn(uu*.12-t*2.1);if(sh>.86)d+=1;break}
  case PLA:{const uu=u-k*41,w0=SM[at(u*1.1+k*31,v*1.1)],f=FB[at(u*.6+k*9,v*1.3)],ce=CE[at(u*.55+k*17+w0*3,v*.55)];d=f*.7+w0*.8-.55;h=f*.6+w0;if(ce<.055){d=-2.4;h=-1}else if(ce<.1)d+=.7;if(k<100&&uu<6+w0*5+sn(t*1.7+k)*1.5){m=M.FLESH;d=f*.6-.3}const st=SM[at(v*1.2+k*29,uu*.8-t*3)];if(st>.68){m=M.FLESH;d=-.5}else if(st>.5)d-=1;if(sn(uu*.13-t*2+k)>.88)d+=.9;break}
  case CHI:{const w0=SM[at(u*.8+k*31,v*.8)],r=sn(u*.42+v*.16+w0*4+k),j=at(u*1.4,v*1.4+k*13);d=r*.55+w0*.8;h=r*1.1+w0*1.6;if(CD[j]<.17){d-=1.3;h-=1.3}const sh=sn(u*.09-v*.07-t*1.9+w0*2.4+k);if(sh>.72)d+=1.15;if(VN[at(u*.6+k*21,v*.6)]>.78){d-=1.5}
   if(k===101){m=M.CHAR;d+=.9+r*.4;if(CE[at(u*1.3,v*1.3)]<.07){m=M.BONE;d=-1.6}}
   else if(k===102){m=M.GLASS;d+=-.4;if(((x+y)&1)&&SM[at(u*1.2+t*4,v*1.2+77)]>.55){m=M.HEART;d=-1.2}}break}
  case SHL:{const w0=SM[at(u*.7+k*31,v*.7)],r=sn(u*.62+w0*2.4),b2=sn(u*.17+w0*3+k);d=r*.8+w0*.7;h=r*1.7+w0;if(b2>.62){m=k===101?M.EYE:M.BONE;d-=.9}else if(k===102){m=M.CHAR;d+=1}if(VN[at(u*.5+k*21,v*.7)]>.8)d-=1.7;const sh=sn(u*.07+v*.05-t*1.8+w0*2);if(sh>.8)d+=1;const sl=SM[at(u*1.2-t*3,v*1.2+t*2.5+99)];if(sl>.55){m=M.MOLD;d=-.4+sl*.5}break}
  case EMB:{const w0=SM[at(u*.5+t*2,v*.5-t*3)],w2=SM[at(u*1.6,v*1.6)],j=at(u*(k===101?.62:.95)+w2*4,v*(k===101?.62:.95)),ce=CE[j],ci=CI[j],ht=.5+.5*sn(t*1.7+w0*4+ci*5),wd=(k===101?.035:.025)+ht*.055;h=min(ce,.4)*8+w2;
   if(ce<wd){m=M.FIRE;d=-1.6+ht*2.6-ce*7;h-=1}else if(ce<wd+.075){m=M.HEART;d=-2.1+ht*1.1}else{d=ci*1.4-.6+w2*.9;if(k===102&&w0>.2&&b<.2){const fl=FB[at(v*.8+t*16,u*1.2)];if(fl>.25){m=M.FIRE;d=fl*2-1.5}}else if(GR[at(u*1.1,v*1.1+(t*3|0)*7)]>.965)m=M.FIRE}break}
  case VET:{const w0=SM[at(u*.8+t*2.4,v*.8+30)],w2=SM[at(u*1.6-t*3,v*1.6)],vn=VN[at(u*.85+w0*7,v*.85+t*.8)],ck=(x+y)&1,e=1-c;d=w2*.8-.7;h=w2*1.4+w0*1.5;
   if(k===102){const j=at(u*1.25,v*1.25),ci=CI[j],ce=CE[j];d=ci*2.4-1.7+.7*sn(t*1.6+ci*30);if(ce<.08)d=1.5;else if(w0>.45&&e<.4&&ck){m=M.HEART;d=-1.4}h=ci*4}
   else{if(k===101){m=M.CHITIN;d-=.5}if(e<.55){if(w0>.3){if(ck&&w0>.4){m=k===101?M.RAD:M.HEART;d=k===101?-2.4+w0*1.3+sn(t*3+u*.1)*.6:-1.5+w0*.9+sn(t*4+u*.1)*.5}}else if(vn>.5){m=k===101?M.RAD:M.ORGAN;d=sn((u+v)*.2-t*7)>.4?.6:-1.4}else if(w0<-.5&&ck){m=M.BONE;d=-1.2+w2}}else if(e<.72)d+=1;const gl=sn(u*.11-v*.16+w0*2-t*1.1);if(gl>.985&&w2>-.2){m=M.GLASS;d=1.7}}break}
  case MUF:{const w0=SM[at(u*.7,v*.7+t*1.3)],j=at(u*1.9+w0*3+sn(t*1.5+v*.1)*2,v*1.9),cd=CD[j],ci=CI[j],fz=FB[at(v*1.1+t*4,u*1.1)];d=(.5-cd)*2.6+w0*.9+fz*.7;h=(1-cd)*3+w0*2;if(ci>.82){m=M.EGG;d-=1}else if(ci<.14)m=M.SAIL;
   if(k===102){const vn=VN[at(u*.9+w0*5,v*.9)];if(vn>.5){m=M.EYE;d=.3+(sn((u-v)*.2-t*5)>.3?1.5:0);h+=2}else{d-=.9}}else if(VN[at(u+w0*6,v)]>.75){m=M.BONE;d=-.2}if(w0<-.74){m=M.FLESH;d=fz-.3}break}
  case MIM:{const w0=SM[at(u*.8+t*3,v*.8-t*2)],j=at(u*1.25,v*1.25),cd=CD[j],ci=CI[j],wv=sn((k===101?u*.2+v*.1:u*.07+v*.05)-t*(k===101?5:2.6)+w0*3.5),o=.18+.3*(.5+.5*wv);d=(ci-.5)*1.1+w0*.6;h=SM[at(u*1.5,v*1.5)]*2;
   if(k===101){if(wv>.15){m=M.CORPSE;d+=-1.1}else{m=M.CHITIN;d-=.9}if(cd<.2)d-=1}
   else{if(cd<o){d+=1.5*wv+.3;if(ci>.72)m=M.METAL}else d-=.5;if(k===102){if(c>.42&&wv<.93&&VN[at(u*.5+t*3,v*.5)]<.8){m=M.CAMO;d=-2.2+w0}else{m=M.HGLOW;d=-3+wv*1.2}}else if(w0>.72){m=M.FLESH;d=-.6}else if(ci<.12){m=M.SAIL;d-=.6}}break}
  case BRI:{const w0=SM[at(u*.7,v*.7)],nd=FB[at(u*.7+v*.7,v*1.1-u*.8)],w2=SM[at(u*1.6+t*1.2,v*1.6)],cv=w0*.5-b*.75+nd*.3+.1+.12*sn(t*1.1+u*.06);if(cv>0){d=nd*1.3+w2*.6-.2;h=nd*2+w0;const gl=GR[at(u*1.2,v*1.2)];if(gl>.9&&sn(t*4+gl*400)>.3)d=3.2;if(k===102&&CE[at(u*.7,v*.7)]<.08){m=M.HGLOW;d=-2+sn(t*2+w0*5)*1.3}}else{m=cv>-.16?M.BRAIN:M.FLESH;d=nd*.8-.7+(cv>-.07?1.3:0);h=nd-1;if(VN[at(u*.8+w0*8,v*.8)]>.6){m=M.FROST;d=-.7}}break}
  case SPE:{if(k===102){const w0=SM[at(u*.8+t*7,v*.8-t*5)],w2=SM[at(u*.4-t*4,v*.4)];d=sn(w0*5+w2*4+a*5-b*4+t)*2.3;h=w0*3.5;break}const f=k===101?1.05:2.1,j=at(u*f,v*f*1.25),ce=CE[j],ci=CI[j];if(ce<(k===101?.06:.1)){m=ci>.5?M.FLESH:M.METAL;d=-2.2}else{const r=sn(ci*40+t*(1.1+ci)+a*3-b*2);d=r*2.3-.3;h=ci*5;if(ci>.94){m=M.FLESH;d=r*.5}}break}
  case EYS:{const o=FX[k],r2=u*u+v*v,li=o.op*sqrt(max(0,1-u*u*.92));if(abs(v+.08)>li){m=SKM===M.CAMO?M.FLESH:SKM===M.FLESH?M.MEMB:SKM;d=-.35-abs(v)*.4+sn(v*17)*.7;break}
   const px=o.two?abs(u-o.lx)-.27:u-o.lx,py=v-o.ly,di=sqrt(px*px+py*py);d=.25-r2*1.9;h=0;if(v+.08<-li+.24)d-=1.3;
   if(di<.56){m=o.iris;const an=(px*7|0)*3+(py*7|0)*5;d=(di>.43?-1.7:-.1)+((an&3)-1.5)*.35+(v>0?.7:-.5);const pw=.17+.05*sn(t*1.3+o.ph);if(o.slit?abs(o.slit>1?py:px)<pw*sqrt(max(0,1-di*di*3.6)):di<pw+.05){m=M.BLACK;d=0}if(EMIT[m])d*=.6}else{const vn=VN[at(u*26+o.ph*31,v*26)];if(vn>.35&&r2>.25){m=M.ORGAN;d=.3}}
   if(hypot(u+.3,v+.36)<.17){m=M.EGG;d=6}break}
  case FAC:{const o=FX[k],U0=u*1.0+o.tw,r2=u*u+v*v,f=FB[at(u*18+o.ph*20-t*3,v*22)],vn=VN[at(u*24+o.ph*30,v*24)];d=f*.45-.1;h=-max(0,abs(U0)-.1)*2;
   if(o.merge&&r2>.62+f*.22){m=SKM===M.CAMO?M.FLESH:SKM;d=f*1.1-.2;if(r2<.8)d+=.8;break}
   const ex=abs(U0)-.36,ey=v+.2;let e=ex*ex/.05+ey*ey/.026;if(e<1){m=M.BLACK;d=0;if(e<.16&&sn(t*.7+o.ph)>-.2){m=M.EGG;d=.2}}else{if(e<2.1)d-=1.5;if(ey<0&&ey>-.24&&e<3.5)d+=1;
    const nx=U0-.02,ny=v-.1;if(abs(nx)<.055&&ny<.05&&ny>-.3)d+=1.1;if(abs(abs(nx)-.07)<.045&&abs(ny-.05)<.05){m=M.BLACK;d=0}
    const mw=.2+.07*o.open,mh=.05+.27*o.open,my=v-.46-.08*o.open;e=U0*U0/(mw*mw)+my*my/(mh*mh);if(e<1){m=M.BLACK;d=0;if(my<-mh*.55&&(x&1)){m=M.BONE;d=.6}}else if(e<1.9){d-=1;}
    if(abs(abs(U0)-.5)<.09&&v>-.02&&v<.5)d-=1.2;if(vn>.6){m=M.BRAIN;d=-1.4}
    const tr=FB[at(v*20-t*5,u*30+o.ph*10)];if(tr>.74&&v>-.1&&e>1){m=M.HEART;d=-1.6}}break}
  case WNG:{const uu=u*46,vv=v*30,vn=VN[at(uu*1.1+k*31,vv*1.1)],w0=SM[at(uu*1.1-t*8,vv*1.1)],fr=v-floor(v),bl=sn(fr*PI);d=-.2+w0*.7+bl*1.1-u*.7;h=w0*2.4+bl*4;if(vn>.45){d-=1.35;if(sn(uu*.3-t*7)>.45){d+=2;m=M.ORGAN}}if(k===101){m=M.GLASS;d=w0*1.1+bl*.3;if(vn>.35||CE[at(uu*1.6,vv*1.6)]<.1){m=M.CHITIN;d=-.3}}if(k===102)d-=.9;break}
  case RAG:{const uu=u*k,vv=v*k*.4,vn=VN[at(uu*.8+40,vv*.8)],w0=SM[at(uu*.7-t*7,vv*.7+t)],rt=SM[at(uu*.95+90,vv*1.2+30)],fr=v-floor(v),bl=sn(fr*PI),f=FB[at(vv*.5+w0*5,uu*.8)],rp=sn(u*9-t*4.2+w0*1.5);d=(lo===2?.5:-.7)+w0*.6+bl*1-u*.35+f*.4+(rp>.6?rp*.8:0);h=w0*2+bl*4+f;
   if(rt>.5){m=M.CORPSE;d-=1.5-rt*.5;if(rt<.56){m=M.GUM;d=.3}}else if(bl>.5&&rt<-.05&&((x+y)&1)){m=OG;d-=.15}
   if(vn>.5){const p=sn(uu*.16-t*6.5+w0*2);h+=1.5;if(p>.45){m=M.ORGAN;d=p*1.3}else if(m!==M.CORPSE)d-=1.3}
   if(u>.84+w0*.06){if(f>.1)m=M.CORPSE;d-=.5}else if(u<.14+w0*.06){m=M.FLESH;d=f*.7-.3}break}
  case SAI:{const uu=u*52,vv=v*24,vn=VN[at(uu*1.2+k*31,vv*1.2)],w0=SM[at(uu*1.1+t*4,vv*1.4)],fr=v-floor(v),bl=sn(fr*PI);d=w0*.8+bl*1.15-.1+u*.5;h=w0*2+bl*4;const p=sn(uu*.22+t*4+w0*2);if(k===102){m=M.GUM;d+=.1;if(CD[at(uu*.8,vv*.9)]<.3){m=M.EYE;d=-.4+p*.9}else if(vn>.5){m=M.HEART;d=-1.2+max(0,p)*1.6}}else{if(vn>.42){d=p>.4?2.1:-1.4}if(u>.86+w0*.06){m=M.FLESH;d=0}if(u<.12+w0*.08){m=M.MEMB;d=-.4}}break}
  case ACI:{const j=at(u*1.05+sn(t+v*.2)*1.5,v*1.05+t*10),cd=CD[j],ci=CI[j],w0=SM[at(u+t*4,v*.9-t*3)];d=w0*1.1-b*.3-.7;h=w0*2;if(ci>.5&&cd<.36){d=cd>.23?1.7:-.9;h+=2}if(VN[at(u*.7+k*20,v*.7)]>.62){m=M.FLESH;d=-.4;h+=2}break}
  case GUT:{const w0=SM[at(u*1.1+t*3,v*1.1-t*4)],f=FB[at(u-t*4,v+w0*6)];d=w0*1.2+f*.9+.1;h=f*2+w0*2;if(f>.55){m=M.ORGAN;d=-1.7}break}
  case HRT:{const w0=SM[at(u*22+k*13,v*22)],f=FB[at((u+v)*16+w0*10-t*4,(v-u)*24+k*20)],vn=VN[at(u*22+w0*5+k*40,v*22)];d=f*.9+w0*.6-.55;h=f*1.8+w0*2;if(k===101){m=M.CHAR;d+=.5;if(CE[at(u*17,v*17)]<.12){m=M.FIRE;d=sn(t*6+u*4)*1.4-.4}}if(vn>.55){h+=2;if(sn((u-v)*5-t*9)>.2){m=M.ORGAN;d=1.4}else{m=M.GUM;d=1.2}}break}
  case VIS:{const r=sn(u*.75-t*5+SM[at(u,v)]*2),f=FB[at(v*1.2,u*1.4+k*30)],vn=VN[at(u*.9+k*30,v*1.2+t)];d=r*.7+f*.5-.55;h=r*1.7;if(vn>.6){m=M.HEART;d=-1.6}break}
  case TON:{const f=FB[at(u*1.4-t*6,v*1.4)],c2=CD[at(u*2.2,v*2.2)];d=f*.6-.3+(c2<.3?.8:0);h=(c2<.3?1.4:0)+f;if(abs(v-k*23)<.6)d-=1.2;break}
  case BRN:{const w2=SM[at(u*.5+k*30,v*.5)],g=SM[at(u*.95+w2*7+t*.7,v*.95+k*50)],fo=abs(sn(g*6.2)),p=sn(u*.13-v*.1-t*4+w2*4);d=(fo-.6)*2-.35;h=fo*3;if(fo<.3){m=M.GUM;d=.9}else if(p>.72){m=k===102?M.RAD:M.BRAIN;d=k===102?-1:1.6}if(VN[at(u*.7,v*.7)]>.7&&fo>.4){m=M.HEART;d=-.7}break}
  case CRY:{const w0=SM[at(u*50+k*20,v*40)],p=sn(u*7-t*3.4+k);d=w0*1+(VN[at(u*60+k*30,v*50)]>.7?1.8:0)-.5;if(p>.78)d+=1.7;if(u>.9)d+=1;if(u<.13+w0*.07){m=M.FLESH;d=w0}break}
  case COM:{const H=5.6,yy=v/(H*.87),r=floor(yy),xx=u/H+(r&1)*.5,cx=xx-floor(xx)-.5,cy=yy-r-.5,e=max(abs(cx)*2,abs(cy)*1.7+abs(cx)*.7),id=hash(floor(xx),r,k+3),w0=SM[at(u*.8,v*.8+t)];if(e>.74){d=w0*.8+.2;h=2.4;if(w0>.35){m=M.FLESH;d=0}}else if(id>.66){const wr=hypot(cx-.16*sn(t*3+id*40),cy-.13*sn(t*2.4+id*30+1.5708));if(wr<.24){m=M.EGG;d=.9-wr*3}else{m=M.GUM;d=-.6}h=wr<.24?3:0}else if(id>.36||k===102){m=M.EYE;d=.7+sn(t*1.8+id*30)*.9-e;h=1.5;if(k===102)d+=.6}else{m=M.BLACK;d=0}break}
  case EGS:{const o=k,r2=u*u+v*v,an=t*.9+o*1.7,ex=u-.16*sn(t*2+o),ey=v-.14,mr=ex*ex*1.5+ey*ey,vn=VN[at(u*20+o*30,v*20)];d=.1-r2*.5;if(mr<.36){const sp=sn(atan2(ey,ex)*2+an*2+sqrt(mr)*9);m=sp>.1?M.ORGAN:M.HEART;d=sp>.1?-.6:-1.6;if(hypot(ex-.14*sn(an+1.5708),ey+.2)<.13){m=M.BLACK;d=0}}else if(vn>.5){m=M.ORGAN;d=-.2+(sn(u*6-t*7)>.3?1:0)}h=0;break}
  case LAM:{const r2=u*u+v*v,w0=SM[at(u*22+t*9,v*22-t*6)];d=1.3-r2*2.4+w0*1.3+sn(t*2.6+k)*.5;break}
  case ELE:d=1.6*sn(u*.5-t*22+k)+.6;break;
  case FIA:{const f=FB[at(u*.7-t*22,v*1.6+k*20)];d=f*1.8+.4-(u-k*41)*.06;break}
  case COR:{const w0=SM[at(u*.9+k*20,v*.9)],f=FB[at(u*.9-t*2,v*1.3)],vn=VN[at(u*.9+k*30,v*.9)];d=f*.5+w0*.6;h=f+w0;if(k===103){const r=sn(u*1.5+abs(v-69)*.5);d+=r*.9-.2;h+=r*2;if(abs(v-69)<.8)d-=.9}if(vn>.55){m=M.BRAIN;d=-1.6+(sn(u*.3-t*6)>.6?.9:0)}else if(w0>.4){m=M.BRAIN;d=-.7}else if(w0<-.55){m=M.FLESH;d=-.4}break}
  case STO:{const w0=SM[at(u*.5,v*.5+t*1.5)],f=FB[at(u*.8-t*3,v*.9+w0*9)],sx=SM[at(u*1.35+t*7*sn(t*.4+k),v*1.35-t*5)],vn=VN[at(u*.75+k*30,v*.75)];h=max(0,sx)*7+f*.8;d=f*1.0+sx*.9-.4+SM[at(u*2.2,v*2.2+t*3)]*.6;if(sx<-.3){m=OG;d=-1.3}else if(sx>.55)d+=.7;if(k===101&&sx>.25){m=M.BONE;d=-.7+sx}else if(k===101){m=M.EYE;d=-1+f*.6}if(vn>.5){m=M.MEMB;d=sn((u+v)*.2-t*7)>.4?1.4:-1.5;h+=1.5}break}
  case ROO:{const f=FB[at(u*.7,v*1.7+k*20)],w0=SM[at(u*1.1,v*1.3+k*9)],p=sn((u-k*41)*.13+t*4.6);d=-1.75+f*1.5+w0*.7;h=f*2.2+w0;if(p>.86&&f>.25){m=M.SAIL;d=p*.8}else if(p>.7)d+=.9;if(f<-.6&&0){}else if(f<-.6){m=M.FLESH;d=-.3}break}
  case NER:{const p=sn(u*.2-t*13+k*2),f=FB[at(u*1.1-t*6,v*1.5)];d=f*.8-.2;h=f*1.5;if(p>.74){m=M.HGLOW;d=.4+p}else if(f<-.45){m=M.FLESH;d=-.2}break}
  case MAW:{const o=FX[k],r=sqrt(u*u+v*v),an=atan2(v,u),ph=t*o.sp;if(r>.9){m=M.MEMB;d=sn(an*26)*.9+.5;h=3}else if(r<.2*o.op){m=M.BLACK;d=0}else{const q0=(r-.2*o.op)/(.9-.2*o.op),rr=q0*3.02,rg=floor(rr),fr=rr-rg,nT=8+rg*5,tw=abs((((an/TAU*nT+ph*(rg&1?1:-1)+rg*.5)%1)+1)%1-.5)*2;if(tw<fr*.92){m=M.BONE;d=.5+fr*.9-tw}else{m=M.GUM;d=-.3+fr*1.8;if(fr>.85){m=M.ORGAN;d=-.4}}h=fr*2}break}
  case CMP:{const j=at(u*48,v*48),ce=CE[j],ci=CI[j],o=FX[k],gz=hypot(u-o.lx,v-o.ly);if(ce<.1){m=M.GUM;d=-.4}else{d=1.1-gz*1.9+(ci-.5)+.6*sn(t*3+ci*30);if(gz<.24){m=M.BLACK;d=0}}break}
  case PAP:{const w0=SM[at(u*.8+k*20,v*.8)],r=sn(v*.95+w0*3.2+sn(u*.22)*1.6);d=r*.9+w0*.6-.2;h=r*1.6;if(r<-.72)d-=.9;if(k&1&&w0>.3)m=M.EYE;if(sn(u*.3+v*.24-t*5+w0*3)>.86)d+=.8;break}
  case ICE:{const w0=SM[at(u*1.2+k*20,v*1.5)];d=w0*1.2+.2;if(VN[at(u+k*30,v)]>.7)d+=1.7;if(sn(u*.16-t*2.2+k)>.86)d+=1.4;break}
  case CRU:{const w0=SM[at(u*1.4,v*1.4)],ce=CE[at(u*1.1,v*1.1)];d=w0*1.1+.3;h=w0*2;if(ce<.07){m=k===101?M.ACID:M.FIRE;d=sn(t*2+w0*5)*1.2-.8}break}
  case CLO:{const f=FB[at(u*1.2,v*1.2+k*30)];d=f*.9-.4+sn(u*.3+t*2)*.3;break}
  // ---- superfici selvatiche (bestie): i materiali secondari sono gli indici 27..31 della tavolozza del Buf
  case HID:{const w0=SM[at(u*.5+k*17,v*.5)],f=FB[at(v*.8+w0*8,u*.9+w0*6)],r=sn(u*.34+w0*3.5+k),vn=VN[at(u*.6+w0*6+k*9,v*.6)];d=f*.6+w0*.7+r*.5-.3;h=r*2+f*1.2+w0*1.5;if(w0>.34)m=31;else if(SM[at(u*1.4+9,v*1.4+k*5)]>.52){m=29;d-=.2}if(vn>.66){const p=sn((u+v)*.16-t*5+w0*4);h+=1.4;if(p>.4){m=27;d=p*.8}else d-=1.1}if(sn(u*.09+v*.04-t*1.9+w0*2)>.74)d+=.85;if(b>.4)d-=.5;break}
  case SCL:{const H=4.4,yy=v/H,r=floor(yy),fy=yy-r,xx=u/5.6+(r&1)*.5,fx=xx-floor(xx)-.5,id=hash(floor(xx),r,k+5),w0=SM[at(u*.4,v*.4+k*9)],e=abs(fx)*2,tip=1-e*e*.8;if(fy>tip){d=-1.7;h=-1}else{d=(tip-fy)*1.3-.75+(id-.5)*.7+w0*.5;h=(1-fy)*2.4+1}if(w0>.33)m=31;else if(id>.93)m=29;const sh=sn(u*.07-v*.09-t*2.1+w0*2);if(sh>.7)d+=1.1;if(k>=100&&id>.8&&sh>.2){m=28;d=-2+sh*2.2}break}
  case FUR:{const w0=SM[at(u*.7+k*13,v*.7)],w2=SM[at(u*1.5+k*7,v*1.5)],sw=sn(t*1.4+u*.05+v*.03)*2.5,A0=u*.8+v*.55+w0*7+sw,B0=v*1.25-u*.85+w0*9+w2*4,f=FB[at(A0,B0)],f2=FB[at(A0*1.7+60,B0*1.6+k*20+sw)];d=f*.8+f2*.6+w0*.75+w2*.35-.45;h=f*2.6+f2*1.6;if(w0<-.42)m=31;else if(w2>.62)m=29;if(sn(u*.05+v*.07-t*1.5+w0*2)>.8)d+=.8;break}
  case ROC:case GLY:{const w0=SM[at(u*.55+k*21,v*.55)],f=FB[at(u*1.1+k*7,v*1.1)],j=at(u*.5+w0*3+k*30,v*.5),ce=CE[j],ci=CI[j],gl=k>=100,ht=.5+.5*sn(t*1.5+w0*4+ci*9);d=(ci-.5)*1.1+w0*.8+f*.45-.35;h=ci*4+w0*2+f;if(ce<.05){h-=2;if(gl){m=28;d=-2.4+ht*2.6}else d=-2.3}else if(ce<.09)d+=.6;else if(s===ROC&&k!==77&&b<.15&&SM[at(u*.9+k*11,v*.9+50)]+f*.35+((x+y)&1)*.12>.42+b*.5){m=30;d=f*1.3+w0*.5+sn(t*1.6+u*.2)*.35-.95;h+=1.5+f*2}
   if(s===GLY&&ce>.09){const cn=SM[at(u*.9+k*40,v*.9)]*2.3+8,fr=abs(cn-(cn|0)-.5),wv=sn(u*.05+v*.08-t*1.2);if(fr<.06){h-=2;if(wv>.1){m=28;d=-2.2+wv*2}else d=-1.9}}if(SM[at(u*2.1,v*2.1)]>.7)d-=.9;const sh=sn(u*.05+v*.03-t*.9);if(sh>.93)d+=.5;break}
  case JEL:{const e=1-c,w0=SM[at(u*.6+t*3,v*.6-t*4)],vn=VN[at(u*.55+w0*5,v*.55+t)],rg=sn(v*.16-t*2.6+w0*1.4),j=at(u*.9,v*.9+k*20),cd=CD[j],ci=CI[j];d=e*2-1.05+w0*.6+(rg>.6?.8:0);h=w0*1.6;if(e<.5&&((x+y)&1)){m=w0>.2?31:27;d=-1+w0}if(vn>.6){m=29;d=sn((u+v)*.15-t*6)>.3?1.2:-.6}if(cd<.17&&ci>.35){const p=sn(t*2.2-v*.12+ci*7);m=28;d=-1.9+p*1.7}break}
  case FEA:{const uu=u*10,r=floor(uu),fy=uu-r,vv=v*4.5+(r&1)*.5,fx=vv-floor(vv)-.5,id=hash(floor(vv),r,k+9),w0=SM[at(u*50+t*6,v*30)],e=abs(fx)*2,tip=1-e*e*.75;if(fy>tip){d=-1.5;h=-2}else{d=(tip-fy)*1.1-.5+w0*.6-u*.4+(abs(fx)<.07?-.7:0)+(sn(fy*9+e*7)>.5?-.35:0);h=(1-fy)*3}if(u>.72)m=31;else if(u<.3)m=29;if(id>.8&&r>3){const y2=fy-.42,q2=fx*fx*5+y2*y2*5;if(q2<.32){const bl=sn(t*.9+id*60);if(q2<.09){m=16;d=0}else if(bl>-.75){m=28;d=.2-q2*4+bl*.4}}}const sh=sn(u*7-t*2.4+v);if(sh>.85)d+=.8;break}
  case INS:{const w0=SM[at(u*.5+t*4,v*.5-t*5)],j=at(u*3.1+sn(t*1.1+v*.06)*12+w0*12+t*10,v*3.1+sn(t*1.4+u*.05)*12-t*15),cd=CD[j],ci=CI[j],e=.5+w0*.12;if(cd>e){m=16;d=0;h=-2}else{m=ci>.82?29:ci>.45?20:31;d=1.1-cd*4.2+sn(t*24+ci*90)*.6+w0*.9;h=(1-cd)*3.4;if(ci>.93){m=28;d=-1.4+sn(t*9+ci*70)}else if(ci<.12&&cd<.3){m=5;d=.8*sn(t*30+ci*200)}}break}
  case PNL:{const W=11,H=8,xx=u/W+7*k,r=floor(v/H),gx=xx+(r&1)*.37,c0=floor(gx),fx=gx-c0,fy=v/H-r,id=hash(c0,r,k+3),w0=SM[at(u*.8+k*19,v*.8)],st=FB[at(v*.45+k*20,u*1.3)];d=(id-.5)*.7+w0*.4-.1;h=0;if(fx<.09||fy<.13)d-=1.5;else if(fx<.18||fy<.25)d+=.55;if(st>.45&&fy>.2){m=k&1?31:m;d-=.8}if(id>.8-(k>9?.22:0)&&fx>.3&&fx<.82&&fy>.36&&fy<.78){m=28;d=(hash(c0,r,(t*1.7|0)+k)>.12?-.4:-2)+(id-.8)*2}else if(id<.07&&fx>.3&&fy>.4){m=29;d=0}const sw=sn(u*.045+v*.03-t*1.1+k);if(sw>.9&&m!==28)d+=.7;break}
  case AMN:{const tw=.3*sn(t*.6+k)+(sn(t*.9+k*2.3)>.9?.25*sn(t*22):0),cs=1-tw*tw*.5,uu=u*cs-v*tw,vv=v*cs+u*tw,w0=SM[at(u*24+k*17+t*5,v*24-t*4)],vn=VN[at(u*22+k*30,v*22)],r2=u*u+v*v,ra=sqrt((uu+.04)*(uu+.04)+vv*vv),an=atan2(vv,uu+.04),th=an<-1.1?0:.17*(1-max(0,an-.6)*.36),he=(uu-.2)*(uu-.2)+(vv+.36)*(vv+.36);d=-2.5+w0*.9+r2*1.5-(v-u)*.5;if(w0>.16&&((x+y)&1)){m=M.HEART;d=-2}if(he<.075){m=M.ORGAN;d=-.7-he*9+w0*.4;const ex=uu-.29,ey=vv+.36;if(ex*ex+ey*ey<.009){m=M.BLACK;d=0}}else if(abs(ra-.4)<th){m=M.ORGAN;d=-1.1-(ra-.4)*2.5+(sn(an*13)>.35?.8:0)}else if(ra<.3&&((x+y)&1)&&w0>-.1){m=M.HEART;d=-1.6}else if(vn>.58){m=M.HEART;d=sn(u*8+v*5-t*6)>.3?-.2:-1.7}break}
  default:d=d9}
  if(s!==EYS&&s!==LAM&&s!==FIA){const zz=(Z[i]-pz)*iz;d+=zz<-6?-.55:zz>15?.12:(zz-13)*.045;if(b>.35)d-=(b-.35)*.9}
  if(PURE&&m!==Mt[i]&&(m===1||m===15||m===18||m===22||m===24)&&PUR[s])m=Mt[i];
  if(m===9)d-=.7;HH[i]=h;Mt[i]=m;const te=TEX[m];if(te>0){if((m===1||m===18||m===7||m===4)&&d>.36*te)d+=.9;Tt[i]=d/te}else Tt[i]=0;
 }
 // rilievo: la luce segue fibre e vene
 const kb=lo===2?.1:.17;
 for(let y=dy0;y<=dy1;y++)for(let x=dx0,i=y*w+x;x<=dx1;x++,i++){
  const s=S[i];if(!s||NORM[s]&&s!==HRT)continue;const h=HH[i],l=x>0&&S[i-1]===s?HH[i-1]:h,r=x<w1&&S[i+1]===s?HH[i+1]:h,o=y>0&&S[i-w]===s?HH[i-w]:h,n=y<h1&&S[i+w]===s?HH[i+w]:h;
  const a=A[i]-(r-l)*kb,b=Bn[i]-(n-o)*kb,c=Cn[i],q0=1/sqrt(a*a+b*b+c*c+1e-9);A[i]=a*q0;Bn[i]=b*q0;Cn[i]=c*q0;
 }
 for(let y=dy0;y<=dy1;y++){const p=y*w;S.fill(0,p+dx0,p+dx1+1);G.fill(0,p+dx0,p+dx1+1)}
}
// ---------- caste: scheletri ----------
// body [x,y,rx,ry,rot] · head [x,y,r,angolo] · neck [x,y,r] · back [x,y,angolo] · belly [x,y,r] · arm [x,y]
// legs {x,y,f(piede),r,k(verso ginocchio),far,h(altezza ginocchio)} · tend [x,y,a,len,r,z,curl]
const CASTES={
 assalto:{n:'Assalto',q:1,k:1.05,
  body:[[-25,-32,11,8.5,.55],[-10,-38,14,10.5,.12],[9,-47,17,14,-.25],[21,-41,11,11,-.4],[1,-59,9.5,7.5,.35]],
  head:[39,-51,8.6,.1],neck:[22,-46,8.5],back:[[-26,-38,-2.15],[-13,-47,-1.95],[2,-64,-1.75],[16,-59,-1.35]],belly:[-1,-35,10.5],arm:[21,-41],
  legs:[{x:-23,y:-29,f:-35,r:4.6,k:-1},{x:-12,y:-32,f:-14,r:3.9,k:-1,far:1},{x:9,y:-38,f:15,r:4.5,k:1,far:1},{x:17,y:-36,f:30,r:5.6,k:1}],
  tend:[[-33,-34,2.9,30,2.6,-3,-.9],[-31,-31,2.5,23,1.9,4,.8],[-34,-37,3.5,20,1.7,-8,.7],[-3,-62,-2.3,38,2.7,3,-1.6,1],[13,-59,-1.15,30,2.2,-4,1.5,1],[24,-38,1.1,20,1.7,14,-1.2]]},
 corazza:{n:'Corazza',q:1.15,k:1,
  body:[[-24,-29,18,15,.12],[-3,-36,23,19.5,-.05],[21,-31,16,15,.15],[-15,-47,13,9,-.25],[10,-51,12,9,.3],[33,-27,9,10,.1]],
  head:[45,-25,8.8,.18],neck:[31,-28,9],back:[[-28,-46,-2],[-13,-56,-1.8],[5,-60,-1.55],[21,-51,-1.2]],belly:[1,-31,12.5],arm:[31,-26],
  legs:[{x:-26,y:-24,f:-33,r:7.4,k:-1},{x:-14,y:-24,f:-15,r:6.2,k:-1,far:1},{x:2,y:-22,f:0,r:6.6,k:1},{x:15,y:-24,f:16,r:6,k:1,far:1},{x:25,y:-23,f:33,r:7.2,k:1}],
  tend:[[-40,-28,2.6,17,2.6,2,1.1],[-39,-33,3.5,14,2,-5,.8],[-14,-19,1.9,13,1.5,14,.7],[13,-18,1.3,13,1.4,14,-.8],[-7,-18,1.6,12,1.3,16,.9],[-20,-54,-2.4,36,2.8,-2,1.5,1],[17,-56,-1,30,2.4,4,-1.6,1]]},
 infiltra:{n:'Infiltrante',q:.78,k:1.2,
  body:[[-16,-30,10,6.2,.3],[-2,-35,11,6.4,-.02],[11,-39,8.5,6.6,-.35],[-8,-39,6,4.5,-.5]],
  head:[31,-62,6.8,.3],neck:[12,-43,4.2],back:[[-20,-36,-2.2],[-10,-43,-1.9],[1,-42,-1.7],[11,-46,-1.4]],belly:[-1,-32,7.2],arm:[14,-39],
  legs:[{x:-19,y:-30,f:-45,r:2.6,k:1,h:1.3},{x:-11,y:-33,f:-24,r:2.3,k:1,far:1,h:1.35},{x:5,y:-37,f:23,r:2.3,k:-1,far:1,h:1.35},{x:12,y:-37,f:44,r:2.6,k:-1,h:1.3}],
  tend:[[-25,-31,2.9,38,1.7,-2,-1.5],[-24,-29,2.4,25,1.1,3,1],[15,-34,1.4,13,.9,6,.7],[3,-29,1.7,12,.9,6,-.6],[-9,-41,-2.4,24,1.4,3,1.5,1],[4,-41,-1.5,20,1.2,-3,-1.6,1]]},
 supporto:{n:'Supporto',q:1,k:1,
  body:[[1,-25,16,11,0],[-3,-40,14,15,.1],[-9,-60,15.5,13,-.35],[11,-49,8.5,8,.4],[-20,-46,8,9,.2],[-1,-72,9,7,.2]],
  head:[27,-62,7.8,.55],neck:[2,-72,4.9],back:[[-26,-48,-2.75],[-24,-64,-2.4],[-14,-73,-1.9],[-1,-79,-1.45]],belly:[2,-37,12.5],arm:[13,-50],
  legs:[{x:-12,y:-22,f:-32,r:4.3,k:1},{x:-7,y:-20,f:-13,r:3.8,k:1,far:1},{x:-2,y:-18,f:-4,r:4.4,k:-1},{x:6,y:-20,f:12,r:3.8,k:-1,far:1},{x:12,y:-22,f:32,r:4.3,k:-1}],skirt:1,
  tend:[[-14,-20,2.3,26,2.4,8,.9],[14,-20,.8,26,2.4,8,-.9],[8,-18,1.3,20,1.9,13,-.6],[-8,-18,1.9,20,1.9,13,.6],[-27,-50,2.4,18,1.4,4,-1],[17,-46,.6,17,1.3,7,1],[-14,-72,-2.5,32,2.5,3,1.6,1],[-3,-78,-1.2,26,2,-3,-1.5,1]]},
 volatore:{n:'Membrane',q:.84,k:1.1,air:1,
  body:[[1,-50,13,10.5,-.25],[-5,-56,9.5,7,.15],[-11,-41,9.5,8.5,.9],[-16,-32,6.5,7,.5],[11,-47,8.5,8,-.3]],
  head:[23,-53,7.4,.22],neck:[13,-50,6],back:[[-14,-57,-2.45],[-7,-62,-2.05],[2,-62,-1.7],[9,-57,-1.3]],belly:[-3,-41,8.4],arm:[11,-44],
  legs:[{x:-13,y:-33,f:-27,r:2.7,k:1,g:-5},{x:-7,y:-36,f:-9,r:2.4,k:1,far:1,g:-3},{x:2,y:-38,f:8,r:2.4,k:-1,far:1,g:-4},{x:9,y:-39,f:22,r:2.7,k:-1,g:-8}],
  tend:[[-19,-28,2.3,34,2.3,3,.9],[-17,-26,1.9,27,1.7,-4,-.8],[6,-40,1.4,20,1.4,9,.7],[-4,-34,1.7,24,1.5,8,-.6]]},
 sputatore:{n:'Sputatori',q:1.05,k:1,
  body:[[-20,-17,19,15,.08],[2,-20,21,17,-.05],[22,-16,13,12,.2],[-9,-31,16,9,-.1],[10,-31,11,8,.3]],
  head:[37,-17,8.4,.1],neck:[28,-18,8.5],back:[[-32,-26,-2.35],[-20,-36,-2],[7,-38,-1.5],[20,-29,-1.1]],belly:[3,-17,12],arm:[25,-20],
  legs:[{x:-25,y:-13,f:-37,r:5.6,k:-1},{x:-9,y:-13,f:-14,r:4.8,k:-1,far:1},{x:12,y:-13,f:13,r:4.8,k:1,far:1},{x:22,y:-13,f:31,r:5.4,k:1}],
  tend:[[-37,-15,3,22,3.2,-2,.9],[-37,-20,3.5,15,2,4,-.7],[-27,-32,-2.6,25,2.2,3,1.5,1]]},
 colosso:{n:'Colosso',q:1.4,k:.86,
  body:[[-24,-42,17,15,.3],[-6,-56,25,21,-.25],[19,-71,24,19,-.1],[2,-44,18,13,.1],[4,-86,15,10,.25],[33,-68,13,14,.1]],
  head:[50,-62,11,.2],neck:[35,-66,11],back:[[-31,-55,-2.2],[-16,-75,-2],[3,-95,-1.75],[21,-89,-1.35]],belly:[-1,-49,15.5],arm:[34,-62],
  legs:[{x:-25,y:-36,f:-36,r:9.4,k:-1},{x:-12,y:-40,f:-10,r:8,k:-1,far:1},{x:14,y:-60,f:19,r:7.6,k:1,far:1},{x:29,y:-60,f:41,r:11,k:1}],
  tend:[[-40,-45,2.7,30,3.2,-2,1],[-38,-40,2.2,24,2.4,8,-.8],[-6,-32,1.7,17,2,16,.8],[8,-33,1.3,18,2,16,-.7],[-4,-92,-2.4,42,3.6,2,-1.5,1],[15,-92,-.95,34,3,-4,1.6,1],[36,-60,.9,26,2.4,16,.9]]},
 regina:{n:'Regina',q:1.15,k:.72,
  body:[[-62,-20,17,15,.1],[-40,-27,24,22,0],[-12,-28,21,20,.1],[7,-42,13,15,-.3],[14,-62,10,14,.12],[18,-78,9,9,0]],
  head:[31,-88,8.4,.2],neck:[18,-80,6.6],back:[[-52,-42,-2.05],[-36,-50,-1.8],[-18,-49,-1.6],[1,-62,-2.2]],belly:[-34,-27,16],arm:[21,-70],
  legs:[{x:-6,y:-16,f:-12,r:4.6,k:-1},{x:6,y:-32,f:9,r:4.4,k:1,far:1},{x:12,y:-36,f:27,r:5,k:1},{x:16,y:-42,f:42,r:4.2,k:1,far:1}],
  tend:[[21,-58,.6,24,2,8,1],[-20,-10,2.2,16,2,18,.8],[-50,-8,2.6,18,2.2,14,.5]]},
 leviatano:{n:'Leviatano',q:1.45,k:.56,air:1,
  body:[],head:[78,-66,13,.12],neck:[58,-64,13],back:[[-22,-70,-1.9],[-2,-76,-1.75],[20,-82,-1.6],[42,-82,-1.4]],belly:[18,-62,16],arm:[54,-58],
  legs:[{x:-26,y:-50,f:-44,r:4.6,k:1,g:-12},{x:-4,y:-52,f:-14,r:4.2,k:1,far:1,g:-8},{x:20,y:-54,f:16,r:4.6,k:-1,far:1,g:-7},{x:44,y:-54,f:52,r:5.2,k:-1,g:-10}],
  tend:[[-40,-44,2.1,34,2.4,6,.8],[8,-48,1.8,34,2.6,16,-.6],[33,-48,1.5,30,2.4,16,.7],[-60,-50,2.3,28,2,2,.6]]}
};
const LUMPS={};for(const[k,c]of Object.entries(CASTES)){const r=rng(k.length*977+k.charCodeAt(0)*31);LUMPS[k]=Array.from({length:9},(_,i)=>Array.from({length:10},(_,j)=>({a:(j+r()*.8)/10*TAU,d:.45+r()*.55,r:.16+r()*r()*.34,p:r()*TAU,sp:1.3+r()*2})))}
const SKIN={brace:[M.CHAR,EMB],vetro:[M.GLASS,VET],mimetica:[M.CAMO,MIM],muffa:[M.MOLD,MUF],brina:[M.FROST,BRI],specchio:[M.METAL,SPE],pustole:[M.FLESH,PUS]};
let CK='',C=null,MU=null,VR=null,GR_=null,LOOK=0,W=null,INF=0;
const gw=p=>GR_&&GR_[p]!=null?GR_[p]:1,va=p=>VR[p]|0;
const levi=(u,t)=>{const e=1-u,y=-62-cos(u*6.6-t*.9)*22*(.4+e*.8)-max(0,u-.72)*30+max(0,.16-u)*-130;return[lerp(-104,64,u)+sin(u*6.6-t*.9)*7*e+max(0,.12-u)*90,y+sin(t*.8)*2.5,(1.6+16.5*pow(sin(min(1,u*.6+.02)*PI*.98),1.7)*(u>.8?1-(u-.8)*1.1:1))]};
// battito delle ali del volatore: in marcia accelera
const beat=t=>t*(W!=null?7.2:4.6);
function pose(id,t){
 const c=CASTES[id],bob=sin(t*2.1+.6)*1.1*c.q+(W!=null?abs(sin(W))*1.6*c.q:0)-HI*1.2+(id==='volatore'?sin(beat(t)+.9)*3.2:0),o={id,q:c.q,bob,air:c.air,skirt:c.skirt,k:c.k};
 const lean=sin(t*.9)*.8+HI*4*sin(t*9)*.3,py=y=>y+bob*clamp(-y/26),px=(x,y)=>x+lean*clamp(-y/60);
 if(id==='leviatano'){const on=(x)=>levi((x+104)/168,t);
  const f=x=>on(x)[1]+60;o.head=[c.head[0],levi(1,t)[1]-5+sin(t*1.3)*1.5,c.head[2],c.head[3]+sin(t*.9)*.07];const nk=levi(1,t);o.neck=[nk[0],nk[1],13];
  o.back=c.back.map(([x,y,a])=>{const p=on(x);return[x,p[1]-p[2]*.88,a]});const bp=on(c.belly[0]);o.belly=[c.belly[0],bp[1]+3,c.belly[2]];const ap=on(c.arm[0]);o.arm=[c.arm[0],ap[1]+4];
  o.legs=c.legs.map(l=>{const p=on(l.x);return{...l,x:l.x,y:p[1]+p[2]*.55,gy:l.g+f(l.x)*.6}});o.tend=c.tend.map(a=>{const p=on(a[0]);return[a[0],p[1]+p[2]*.6,...a.slice(2)]});o.body=[];o.sk=[.38,.5,.62,.74,.87].map(u=>{const p=levi(u,t);return[p[0],p[1],p[2]*1.25,p[2],0]});return o}
 o.body=c.body.map(([x,y,a,b,r])=>[px(x,y),py(y),a*(1+INF*.12),b*(1+INF*.14),r]);
 o.sk=o.body;o.head=[px(c.head[0],c.head[1])+HI*3,py(c.head[1])+sin(t*1.7)*1.2,c.head[2],c.head[3]+sin(t*1.1)*.07];o.neck=[px(c.neck[0],c.neck[1]),py(c.neck[1]),c.neck[2]];
 o.back=c.back.map(([x,y,a])=>[px(x,y),py(y)-INF*1.5,a]);o.belly=[px(c.belly[0],c.belly[1]),py(c.belly[1]),c.belly[2]*(1+INF*.12)];o.arm=[px(c.arm[0],c.arm[1]),py(c.arm[1])];
 o.legs=c.legs.map(l=>({...l,x:px(l.x,l.y),y:py(l.y),gy:l.g||0}));o.tend=c.tend.map(a=>[px(a[0],a[1]),py(a[1]),...a.slice(2)]);return o;
}
// piede con falcata o assestamento
function foot(l,i,reach=1){const ph=(W??0)+i*PI*.77+(l.far?.4:0);let x=l.f*reach,y=(l.far?-2.5:0)+l.gy;if(C.air){x+=sin(T*1.1+i*1.7)*6;y+=sin(T*1.5+i*2.1)*3;if(W!=null)x-=sin(W+i)*5}else if(W!=null){x+=cos(ph)*8.5*q;y-=max(0,sin(ph))*8*q}else{const c=(T*.23+i*.29)%1;if(c<.09){y-=sin(c/.09*PI)*5*q;x+=sin(c/.09*PI)*2}}return[x,y]}
function legsBase(){
 if(C.air){C.legs.forEach((l,i)=>{const n=LO?1:2;for(let k=0;k<n;k++){tent(l.x+k*4,l.y-3,1.75+(i-1.5)*-.12+k*.4+sin(T*.7+i)*.15,(k?34:50)*(l.far?.85:1)*(C.id==='volatore'?.66:1),l.r*(k?.75:1.15),.6,{z0:l.far?-8:7,z1:l.far?-16:14,curl:(k?-1.3:1.1)*(i%2?1:-.6),wob:.6,spd:1.1+i*.13,ph:i*2.1+k,n:15,sty:SKS===FLE?SUK:SKS,sd:i});if(LO===0)splay(EX,EY,EA,C.id==='volatore'?5:9,C.id==='volatore'?.8:1.3,3,14,{fan:1.6,ph:i+k})}});return}
 C.legs.forEach((l,i)=>{const[fx,fy]=foot(l,i),z=l.far?-15*sqrt(q):12*sqrt(q),dx=fx-l.x,dy=fy-l.y,D=hypot(dx,dy),L=max(D*.56,abs(l.y)*(l.h||.58)),[kx,ky]=knee(l.x,l.y,fx,fy-l.r*.4,L,L*1.02,l.k),r=l.r,s=sin(T*1.7+i*2);
  grp=l.far?2:1;const z0=l.far?-9:z*.35;
  const m=LO===2?1:.74;limb([[l.x,l.y,z0,r*1.45],[lerp(l.x,kx,.45)+s*.5,lerp(l.y,ky,.45)-1,lerp(z0,z,.6),r*1.18*m],[kx,ky,z,r*.95*m],[lerp(kx,fx,.33)-l.k*r*.75,lerp(ky,fy,.3),z,r*.98*m],[lerp(kx,fx,.64)+l.k*r*1.0,lerp(ky,fy,.64),z,r*.8*m],[fx,fy-r*.45,z,r*.72]],SKM,SKS,i,4,.45*q,i*2);
  if(LO<2){wrap(r*.5,1.5,T*.35+i,SKM,SKS,i+1);if(!l.far){wrap(r*.42,1.5,T*.35+i+2.3,SKS===FLE?M.MEMB:SKM,SKS,i+3);if(LO===0){wrap(r*.36,-1.2,i*2-T*.3,SKM,SKS,i+4);wrap(r*.2,-2.6,i*2-T*.5,SKS===FLE?M.ORGAN:SKM,SKS===FLE?VIS:SKS,i+2)}}
   if(LO===0&&!l.far){grp=0;spike(kx,ky,atan2(ky-(l.y+fy)/2,kx-(l.x+fx)/2),r*1.5,r*.42,z+r*.4,.15,M.BONE,BON,i);tent(lerp(l.x,kx,.7),lerp(l.y,ky,.7),PI/2+l.k*.5,r*3,r*.3,r*.08,{z0:z+r*.7,z1:z+r,curl:-l.k,ph:i*3,n:8,sd:i});for(let k=-1;k<2;k++)cord(lerp(l.x,kx,.55)+k*r*.6,lerp(l.y,ky,.55),lerp(kx,fx,.4)+k*r*.4,lerp(ky,fy,.4),k,max(.4,r*.1),z+r*.9,z+r*.8,M.MEMB,FLE,k+5)}}
  grp=0;if(LO===2){bez(fx-r*1.9,fy+r*.1,fx,fy-r*.5,fx+r*2.5,fy+r*.1,r*.3,r*.3,z+1,z+1,3);strip(SKM,SKS,i);return}const n=l.far?4:6;if(C.air)splay(fx,fy-r*.4,PI/2+dx*.006,r*3.2,r*.42,n,z,{fan:1.5,ph:i*3});
  else{splay(fx,fy-r*.3,.02,r*2.6,r*.46,n>>1,z+1,{fan:.5,ph:i*3,flat:1});splay(fx,fy-r*.3,PI-.02,r*2.1,r*.42,n>>1,z+1,{fan:.5,ph:i*3+1,flat:1});if(!l.far&&LO===0)splay(fx,fy-r*.4,1.2,r*1.1,r*.4,2,z+3,{fan:1,ph:i*3+2})}
 });grp=0;
}
function bodyBase(){
 const br=sin(T*2.1)*.03;TXY=[0,C.bob];grp=1;bk=5*q;
 if(C.id==='leviatano'){
  const n=LO===2?9:LO===1?16:30;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,p=levi(u,T);QX[i]=p[0];QY[i]=p[1];QZ[i]=0;QR[i]=p[2]*(1+.05*sin(i*.9-T*3))*(1+INF*.12)}strip(SKM,SKS,0);
  if(LO<2)for(let i=0;i<(LO?14:30);i++){const l=LUMPS.leviatano[i%9][i%10],u=.12+i/30*.86,p=levi(u,T),w=1+sin(T*l.sp+l.p)*.12,R=p[2]*(l.r*1.25+.08)*w;AMP=.3;TXY=null;blob(p[0]+cos(l.a)*3,p[1]+sin(l.a)*p[2]*l.d*.9,p[2]*sqrt(max(0,1-l.d*l.d*.8))*.86,R*1.6,R,l.a,SKM,SKS,i)}
 }else C.body.forEach(([x,y,rx,ry,ro],i)=>{
  const s=1+br*(i%2?1:-1)+.02*sin(T*1.1+i*2),m=min(rx,ry);const sac=C.id==='regina'&&i<3;AMP=LO===2?0:sac?.08:.2;blob(x,y,0,rx*s,ry*s,ro,sac&&SKS===FLE?M.MEMB:SKM,sac&&SKS===FLE?STO:SKS,sac?4:0);
  if(LO===2||sac)return;const L=LUMPS[C.id][i],nl=LO?4:8;NB=0;for(let j=0;j<nl;j++){const l=L[j],w=1+sin(T*l.sp+l.p)*.1+spasm(j+i*9,3.7,.15)*.2,ca=cos(l.a)*rx*l.d,sa=sin(l.a)*ry*l.d,X=x+ca*cos(ro)-sa*sin(ro),Y=y+ca*sin(ro)+sa*cos(ro),R=m*l.r*w;AMP=.28;blob(X,Y,m*sqrt(max(0,1-l.d*l.d))*.9,R*1.35,R,l.a+ro,SKM,SKS,0)}NB=1;
 });
 AMP=0;TXY=null;
 if(LO<2&&(SKS===FLE||SKS===PUS||SKS===EMB)&&C.id!=='leviatano')C.body.forEach(([x,y,rx,ry,ro],i)=>{if(C.id==='regina'&&i<3)return; // fasci di muscolo e tendini in tensione
  const m=min(rx,ry),n=LO?2:7;for(let k=0;k<n;k++){const h=hash(i,k,C.id.length),h2=hash(k,i,5),r2=ro+(h-.5)*1.3,cs=cos(r2),sn=sin(r2),v0=-.72+1.35*(k+.5)/n,tw=sin(T*1.9+k*1.7+i)*.05+spasm(k+i*7,2.9,.25)*.08*sin(T*30),N=nn(9);QN=N+1;
   for(let j=0;j<=N;j++){const u=j/N,e=(u-.5)*2,v=v0+(h2-.5)*.5*e+(1-e*e)*(.14*(h-.5)+tw),w=sqrt(max(0,1-v*v)),x1=e*w*.9*rx,y1=v*ry,zz=sqrt(max(0,1-(e*w*.9)**2-v*v));QX[j]=x+x1*cs-y1*sn;QY[j]=y+x1*sn+y1*cs;QZ[j]=zz*m*.97-.6;QR[j]=(.6+h*1.3)*q*(.45+.75*(1-e*e))*(1+.2*sin(j*1.4-T*4+k))}
   strip(k%3===1&&SKS!==EMB?M.MEMB:SKM,SKS,k)}});
 if(LO<2&&C.id!=='leviatano')C.body.forEach(([x,y,rx,ry,ro],i)=>{const n=LO?2:6;for(let k=0;k<n;k++){const a=-PI*(.06+.88*(k+hash(i,k,8)*.8)/n),X=x+cos(a)*rx*.95,Y=y+sin(a)*ry*.95;if(MU.dorso&&k%2)continue;tent(X,Y,a+(hash(k,i,9)-.6)*.9,(4.5+hash(k,i,2)*8)*q,.85*q,.2,{z0:-1+k%3*3,z1:1+k%3*3,curl:(hash(k,i,4)-.5)*3,wob:.8,spd:2.4+k*.3,ph:k*1.9+i*2.3,n:7,sd:k})}});
 grp=0;
}
function tendrils(){C.tend.forEach(([x,y,a,len,r,z,cu,bk1],i)=>{if(LO===2&&i>1&&!bk1||bk1&&MU.dorso)return;tent(x,y,a,len,r,r*.22,{z0:z*.6,z1:z,curl:cu,wob:.62,spd:1.3+i*.17,ph:i*2.4,sd:i,n:12});if(bk1&&LO<2){mini(EX,EY,EA,r*1.25,z,i*2.3);return}if(LO===0){if(i%3===0)splay(EX,EY,EA,r*3.4,r*.3,3,z,{fan:1.6,ph:i,claw:0});else if(i%3===1)spike(EX,EY,EA,r*2.4,r*.38,z+.5,.3)}})}
// ferita aperta con denti: bocche dove non dovrebbero esserci
function maw(x,y,z,rx,ry,rot,o={}){const {n=6,ph=x,mat=M.BONE}=o,op=.45+.35*sin(T*1.5+ph)+HI*.3,cs=cos(rot),sn=sin(rot),RY=ry*(.35+op);lip(x,y,z,rx*1.3,RY*1.2+ry*.45,rot);pit(x,y,z-.4,rx,RY,rot);pit(x,y,z+.3,rx*.8,RY*.7,rot,M.BLACK,0);if(LO===2)return;
 if(LO<1&&RY>1.6){tent(x-cs*rx*.3,y-sn*rx*.3+RY*.2,rot+.3+sin(T*2+ph)*.4,rx*1.1,RY*.3,RY*.12,{mat:M.ORGAN,sty:TON,z0:z+2.6,z1:z+4,n:7,ph,curl:.6})}
 for(const s of[-1,1])for(let k=0;k<n;k++){const v=-.85+1.7*k/(n-1)+(hash(k,s,ph|0)-.5)*.12,w=sqrt(1-v*v),lx=v*rx,ly=s*RY*w;spike(x+lx*cs-ly*sn,y+lx*sn+ly*cs,rot+s*-PI/2+(hash(k,ph|0,3)-.5)*.5,ry*(.42+.4*hash(k,s,9)),max(.45,ry*.13),z+3,0,mat,BON,k,3)}}
// deformità proprie di ogni casta
// occhi che si aprono dove non dovrebbero, ogni volta in un punto diverso
function wander(n,rr){if(LO===2)return;for(let i=0;i<n;i++){const P=5.5+i*1.7,c=T/P+i*.37,k=floor(c),f=c-k,o=clamp(min(f,1-f)*9-.35);if(o<=0)continue;const b=C.sk[hash(k,i,41)*C.sk.length|0],a=hash(k,i,42)*TAU,d=.25+.5*hash(k,i,43),m=min(b[2],b[3]),X=b[0]+cos(a)*b[2]*d,Y=b[1]+sin(a)*b[3]*d;if(MU.ventre&&hypot(X-C.belly[0],Y-C.belly[1])<C.belly[2]*1.5)continue;const r=rr*(.7+.6*hash(k,i,44))*ease(o),z=m*sqrt(1-d*d)+m*.22+1;blob(X,Y,z-r*.4,r*1.5,r*1.35,.3,M.GUM,GUT,1);blob(X,Y,z+r*.3,r*1.12,r*1.05,hash(k,i,45)*3,M.EGG,EYS,fxi({lx:cos(LOOK+f*9)*.24,ly:sin(f*13)*.22,op:o,iris:i%2?M.IRIS:M.EYE,slit:i%3===1?1:0,two:i%2===0,ph:k+i}))}}
const DEFORM={
 assalto(){const b=C.body;if(LO===2)return;
  ribs(b[1][0]-1,b[1][1]-1,15,14,6,9.5,.5,.95,{broken:4});
  if(!MU.dorso||LO===0)face(b[2][0]+2,b[2][1]-1,13.5,6.4,-.3,{ph:1});
  maw(b[3][0]+1,b[3][1]+7,8.5,6,3,.5,{n:5,ph:2});
  eye(b[4][0]+1,b[4][1]+1,6.5,2.1,LOOK,{ph:3});eye(b[4][0]-4,b[4][1]+3.4,5.5,1.3,LOOK,{ph:7});eye(b[4][0]+5,b[4][1]+4,6,1.1,LOOK,{ph:11});
  if(!MU.ventre)arm(b[2][0]+3,b[2][1]+11,1.5,17,1.7,14,{ph:4,bend:.8});amnio(b[0][0]-1,b[0][1]+4,9,5,.4,2);
  if(!MU.ventre)guts(b[1][0]-6,b[1][1]+9,b[1][0]+9,b[1][1]+11,5,1.7,10,1);drool(b[1][0]+2,b[1][1]+15,11,9,1,M.HEART)},
 corazza(){const b=C.body;
  for(let k=0;k<(LO===2?3:LO?5:13);k++){const u=k/(LO===2?2:LO?4:12),row=k%2,x=lerp(33,-33,u),top=C.bob-39-sin((1-u)*PI)*15,y=top+(row?7:0)+hash(k,1,1)*3,a=PI+.62-u*1.0+(hash(k,2,1)-.5)*.5+sin(T*1.6+k)*.03,L=17+hash(k,3,1)*8,R=4.6+hash(k,4,1)*2.2,z=(row?14:8)+sin((1-u)*PI)*4;
   grp=1;AMP=.2;if(LO<2)blob(x,y,z-3,R*1.2,R*.9,a,SKM,SKS,2);AMP=0;grp=0;bez(x+cos(a+PI)*4,y+sin(a+PI)*4,x+cos(a)*L*.5,y+sin(a)*L*.5-3,x+cos(a)*L,y+sin(a)*L,R,R,z-R*.7,z+2-R*.7,7);const N=QN-1;for(let j=0;j<=N;j++)QR[j]=R*[.62,.95,1,.86,.62,.36,.12][LO?min(6,j*6/N|0):j]*(1+.1*sin(j*5+k));strip(M.BONE,PLA,LO===2?101:k+1)}if(LO===2)return;
  if(!MU.ventre)ribs(b[1][0]-8,b[1][1]+6,17,14,5,17,.35,1.25,{broken:1});face(b[0][0]-4,b[0][1]+2,13.5,6.6,.25,{ph:5});face(b[5][0]-6,b[5][1]-6,10,4.6,-.3,{ph:9});
  maw(b[2][0]+3,b[2][1]+4,14.5,7.5,3.4,-.2,{n:7,ph:4});eye(b[4][0]+6,b[4][1]+3,8.5,1.7,LOOK,{ph:3});eye(b[4][0]+2,b[4][1]+5,9.5,1.1,LOOK,{ph:8});eye(b[3][0]-5,b[3][1]+5,9,1.4,LOOK,{ph:4});
  amnio(b[0][0]+5,b[0][1]+9,17,5.4,.3,3);amnio(b[2][0]-7,b[2][1]+9,17,4.4,-.3,5);arm(b[0][0]-13,b[0][1]+3,2.4,17,2,9,{ph:2});if(LO===0)for(let i=0;i<8;i++)tent(lerp(-32,30,i/7),C.bob-17-hash(i,1,1)*3,1.57+(i-3.5)*.1,9+hash(i,2,2)*6,1.3,.35,{z0:13,z1:16,curl:(i%2?1:-1)*.8,ph:i*1.7,n:8,sd:i})},
 infiltra(){const b=C.body;if(LO===2)return;
  if(!MU.ventre)ribs(b[1][0]+1,b[1][1]+.5,15,11.5,7,6,.35,.62);for(let i=0;i<(LO?4:9);i++){const u=i/8,x=lerp(-22,13,u),y=C.bob-35.5-u*9-sin(u*PI)*3.2;spike(x,y+1,-1.9+u*.4,3.2+sin(u*PI)*2.6,1,2,-.2,M.BONE,BON,i)}
  face(b[0][0]-2,b[0][1]+.5,5.6,4.2,.5,{ph:2});eye(b[2][0]+1,b[2][1]-1,6,1.3,LOOK,{ph:3});eye(b[2][0]-3,b[2][1]-3,5,.9,LOOK,{ph:6});arm(b[0][0]+1,b[0][1]+4,1.9,11,.95,7,{ph:3});if(!MU.ventre)guts(b[1][0]-5,b[1][1]+5,b[1][0]+7,b[1][1]+5,3.4,1,6,2)},
 supporto(){const b=C.body;if(LO===2)return;
  for(let i=0;i<(LO?3:6);i++){const a=2.2+i*.62,R=(2.6+hash(i,1,3)*3)*(1+sin(T*1.6+i*1.3)*.1);AMP=.15;blob(b[2][0]+cos(a)*13.5,b[2][1]+sin(a)*11,4+i%3*2,R*.95,R,a,i%3?M.ORGAN:M.EYE,STO,i);AMP=0;if(i%2===0)amnio(b[2][0]+cos(a+.2)*15,b[2][1]+sin(a+.2)*12,9,R*1.15,a+1.57,i)}
  face(b[2][0]+3,b[2][1]+2,12,6.6,-.2,{ph:3});face(b[4][0]-1,b[4][1]+1,7.5,4.4,.4,{ph:8});face(b[3][0]+3,b[3][1]+1,7.5,3.9,-.5,{ph:12});
  eye(b[5][0]-1,b[5][1]+1,6.5,1.8,LOOK,{ph:4});eye(b[1][0]-7,b[1][1]-6,9.5,1.5,LOOK,{ph:9});if(!MU.ventre)maw(b[1][0]-6,b[1][1]+5,11.5,5,2.6,1.2,{n:5,ph:5});
  guts(b[4][0]-3,b[4][1]+6,b[1][0]-6,b[1][1]+13,6,1.6,10,3);guts(b[3][0]+4,b[3][1]+5,b[0][0]+10,b[0][1]-3,5,1.4,11,4);arm(b[3][0]+4,b[3][1]+4,.9,18,1.6,8,{ph:6})},
 colosso(){const b=C.body;if(LO===2)return;if(!MU.dorso)mini(b[4][0]+9,b[4][1]-5,-.35+sin(T*.8)*.15,6.5,4,3);amnio(b[0][0]+9,b[0][1]+7,17,7.5,.4,4);
  ribs(b[1][0]-6,b[1][1]-3,24,20,6,18,.4,1.7,{broken:2});face(b[2][0]+3,b[2][1]-1,16.5,8.6,-.2,{ph:3});face(b[2][0]-10,b[2][1]+5,15,6.4,.3,{ph:7});face(b[0][0]-2,b[0][1]-1,13,7,.35,{ph:9});face(b[4][0]+4,b[4][1]+1,8.5,5,-.5,{ph:13});
  arm(b[2][0]-3,b[2][1]+11,1.9,24,2.5,17,{ph:4});arm(b[1][0]-17,b[1][1]+7,2.3,23,2.4,14,{ph:8});arm(b[4][0]-7,b[4][1]-4,-2,20,2.2,6,{ph:12});
  eye(b[4][0]-4,b[4][1]+3,9,2.5,LOOK,{ph:2});eye(b[4][0]-9,b[4][1]+5,7.5,1.5,LOOK,{ph:6});eye(b[5][0]+2,b[5][1]-8,9.5,1.8,LOOK,{ph:5});maw(b[5][0]-4,b[5][1]+8,12.5,8,4,.25,{n:7,ph:3});
  if(!MU.ventre){guts(b[3][0]-13,b[3][1]+9,b[3][0]+4,b[3][1]+12,7,2.6,14,1);guts(b[3][0]-2,b[3][1]+11,b[3][0]+13,b[3][1]+8,6,2.1,15,2);drool(b[3][0]+3,b[3][1]+22,16,13,3,M.HEART)}},
 regina(){const b=C.body,n=LO===2?3:LO?5:9;
  // addome: anelli tesi con uova che scorrono verso l'ovopositore
  if(LO<2)for(let i=0;i<7;i++){const x=-74+i*11.5,h=[8,14,19,21,20.5,19.5,17][i];bez(x+3,C.bob*.5-25-h*.92,x-4-sin(T*2+i)*.8,-24,x+4,C.bob*.3-22+h*.82,1.5,1.3,h*.45,h*.42,9);for(let j=0;j<QN;j++)QZ[j]+=h*.5*sin(j/(QN-1)*PI);grp=1;strip(SKM,SKS,i);grp=0}
  if(!MU.ventre)for(let i=0;i<(LO?4:9);i++){const u=((T*.035+i/9)%1),x=lerp(2,-66,u),R=3.6+hash(i,3,3)*2.4,h=sin(u*PI)*.35+.65;if(i%3===1)amnio(x,-24+sin(i*2.4)*10*h,17*h+2,R*1.25,.3,i);else blob(x,-24+sin(i*2.4)*10*h,17*h+2,R*(1+.05*sin(T*3+i)),R*1.15,.3,M.EGG,EGS,i)}
  {const pu=max(0,sin(T*.9)),x=-78,y=-15;limb([[-70,-18,3,9],[-78,-14,4,6.5+pu*1.5],[-86,-9,5,4.4+pu*2],[-92,-6,5,4.2]],SKM,SKS,3,3);blob(-93,-5.6,6,2.4,3.4+pu,.3,M.GUM,GUT,2);if(LO<2){const e=(T*.143)%1;if(e>.35)blob(-94-min(1,(e-.35)*4)*4,-5,7,2.5,2.9,.2,M.EGG,EGS,3);blob(-104,-2.8,3,2.8,2.7,.3,M.EGG,EGS,5);blob(-101,-2.4,7,2.3,2.3,.1,M.EGG,EGS,7);drool(-94,-3,8,3,2)}}
  // radici carnose piantate a terra
  for(let i=0;i<n;i++){const x=lerp(-70,2,i/(n-1)),s=i%2?1:-1;limb([[x,-14,8,3.4],[x+s*3,-7,14,2.8],[x+s*8,-2.2,15,1.9],[x+s*15,-.8,15,1.1],[x+s*(20+hash(i,1,1)*6),0,14,.4]],SKM,SKS,i,3,.3,i)}
  if(LO===2){for(let i=0;i<5;i++)spike(16,-84+C.bob,-2.9+i*.42,22,1.5,-3,.2,M.BONE,BON,i);return}
  // corona di arti: mani, falci e tentacoli a raggiera
  for(let i=0;i<9;i++){const a=-3.5+i*.3+sin(T*1.1+i*1.3)*.07,L=30+hash(i,4,2)*15,sx=b[5][0]-3+cos(a)*4,sy=b[5][1]-3+sin(a)*4,ex=sx+cos(a)*L*.52,ey=sy+sin(a)*L*.52,b2=a+(i<5?.75:-.6)+sin(T*1.6+i)*.15,z=i%2?-7:-3;
   if(i%3===2){arm(sx,sy,a,L*1.05,1.7,z,{ph:i*2,bend:.5});continue}
   limb([[sx,sy,z,2.8],[lerp(sx,ex,.5),lerp(sy,ey,.5),z,2],[ex,ey,z+1,1.9]],SKM,SKS,i,3);if(i%3)tent(ex,ey,b2,L*.75,1.7,.35,{z0:z+1,z1:z+2,curl:-.9,ph:i,sd:i});else spike(ex,ey,b2,L*.72,1.9,z+1,.2,M.BONE,BLA,i,8)}
  ribs(b[4][0]-1,b[4][1],12,17,5,9,.2,.95);face(b[3][0]+1,b[3][1]+1,12.5,6,-.2,{ph:3});face(b[1][0]+9,b[1][1]-11,18.5,6.2,.3,{ph:6});face(b[0][0]+3,b[0][1]-6,12.5,4.8,-.4,{ph:11});arm(b[3][0]+2,b[3][1]+9,1.6,18,1.6,14,{ph:7});arm(b[1][0]-14,b[1][1]+8,2.1,18,1.7,17,{ph:3});
  eye(b[5][0]-1,b[5][1]+2,8.5,1.6,LOOK,{ph:3});eye(b[2][0]+6,b[2][1]-12,14,1.9,LOOK,{ph:9});eye(b[2][0]+1,b[2][1]-15,12,1.2,LOOK,{ph:5});guts(b[3][0]-6,b[3][1]+13,b[3][0]+7,b[3][1]+14,5,1.7,13,2)},
 leviatano(){if(LO===2){for(let i=0;i<4;i++){const p=levi(.4+i*.13,T);blob(p[0],p[1],p[2]*.95,4,2,.2,M.BLACK,0)}return}
  const at_=u=>levi(u,T);
  for(let i=0;i<(LO?6:13);i++){const u=.1+i*.068,p=at_(u),s=.6+p[2]*.055;spike(p[0],p[1]-p[2]*.86,-1.95+sin(T*1.4+i)*.1,(6+hash(i,1,1)*7)*s,1.6*s,3,-.25,M.BONE,BON,i)}
  // pinne lacere
  {const p=at_(.34),q2=at_(.62);for(const[pp,far,L]of[[q2,1,50],[p,0,40],[q2,0,58]]){const z=far?-20:9,b0=1.75+sin(T*1.4+pp[0])*.2;fan(pp[0],pp[1]+pp[2]*.25,[0,1,2,3].map(k=>[b0+k*.36,L*(1-k*.12),2.4-k*.35]),z,SKS===FLE?M.MEMB:SKM,WNG,3,.3,{bone:SKM,bs:SKS,flop:.3})}}
  for(let i=0;i<7;i++){const u=[.36,.47,.56,.64,.73,.82,.9][i];if(MU.ventre&&abs(u-.72)<.14)continue;const p=at_(u);maw(p[0],p[1]+p[2]*(i%2?.36:-.26),p[2]*1.2,p[2]*(.42+.12*(i%3)),p[2]*.24,(hash(i,1,2)-.5)*1.4,{n:LO?4:6,ph:i*2})}
  for(let i=0;i<5;i++){const u=[.42,.52,.6,.78,.86][i],p=at_(u);face(p[0]+2,p[1]+p[2]*(i%2?-.35:.4),p[2]*1.12,p[2]*.38,(hash(i,2,2)-.5)*1.2,{ph:i*3})}
  for(let i=0;i<6;i++){const u=[.3,.44,.5,.67,.7,.94][i],p=at_(u);eye(p[0]-3,p[1]-p[2]*(.3+.3*hash(i,1,3)),p[2]*1.1,1.4+hash(i,2,3)*1.6,LOOK,{ph:i*2.3})}
  for(let i=0;i<(LO?3:9);i++){const u=.2+i*.085,p=at_(u);tent(p[0],p[1]+p[2]*.7,1.75+(hash(i,1,4)-.5)*.5,16+p[2]*(1+hash(i,2,4)),1.1+p[2]*.06,.3,{z0:p[2]*.4,z1:p[2]*.5,curl:.7,ph:i*1.6,sd:i,n:10})}
  {const p=at_(.02);splay(p[0]+2,p[1],PI+sin(T)*.3,30,1.9,5,0,{fan:1.1,ph:3,claw:0})}},
 // due ali di carne lacerata: una viene verso di noi, l'altra passa dietro la testa
 volatore(){const b=C.body,w=beat(T),sx=b[1][0],sy=b[1][1]-1,rag=MU.dorso==='ali'?.86:1;
  for(const far of[0,1]){const f=sin(w-far*.25),lag=cos(w-far*.25);ala(sx+(far?7:-1),sy+(far?1:0),far?1:-1,{L:(far?55:58)*rag,up:LO===2?.3+f*.34:.1+f*.4+HI*.12,lag:lag*.28,len:.82,z:far?(LO===2?-7:-19):(LO===2?-5:-8),n:LO===2?3:4,r:LO===2?4.2:2.9,hip:[b[far?4:3][0]+(far?0:-1),b[far?4:3][1]+(far?2:0)],hole:.17,mat:SKS===FLE||SKS===PUS?M.MEMB:SKM,ph:far*3})}
  if(LO===2)return;
  if(!MU.ventre)ribs(b[0][0]-1,b[0][1]+2,13,11,5,8.5,.4,.75,{broken:3});face(b[2][0]-2,b[2][1]+1,7.5,4.6,.5,{ph:2});eye(b[1][0]+4,b[1][1]+1,7,1.9,LOOK,{ph:3});eye(b[1][0]-1,b[1][1]+3,7.5,1.2,LOOK,{ph:7});eye(b[4][0]+1,b[4][1]-2,7.5,1.3,LOOK,{ph:9});
  amnio(b[3][0]-1,b[3][1]+1,5.5,4.2,.4,2);if(!MU.ventre){guts(b[2][0]+2,b[2][1]+6,b[0][0]+6,b[0][1]+9,4,1.3,8,1);arm(b[4][0]-2,b[4][1]+5,1.3,14,1.2,9,{ph:4,bend:.7})}drool(b[2][0]+4,b[2][1]+8,9,9,1,M.HEART)},
 // mortaio di carne: la carica risale a ondate, la bocca si illumina, rinculo
 sputatore(){const b=C.body,sm=MU.dorso?.66:1,per=3.4,c=(T/per)%1,fire=max(c<.1?1-c/.1:0,HI),ld=clamp((c-.25)/.68),a=(MU.dorso?-1.5:-1.02)+sin(T*.9)*.05,rec=fire*6,bx=b[3][0]+2-cos(a)*rec,by=b[3][1]+4-sin(a)*rec,L=47*sm,r=9.2*sm,n=nn(18,9,5),zz=4;
  grp=1;AMP=LO===2?0:.25;blob(bx-1,by,3,18*sm+2,12*sm+1,-.1,SKM,SKS,3);AMP=0;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,wv=max(0,1-abs(u-((ld*2.6)%1))*5)*(ld>0&&ld<1?.26:0),e=u>.84?(u-.84)*2.3:0;QX[i]=bx+cos(a+.22*u)*L*u+sin(u*3-T*2)*.5;QY[i]=by+sin(a+.22*u)*L*u;QZ[i]=zz+u*2;QR[i]=r*(1.5-.62*sin(min(1,u*1.3)*PI/2)+wv+e+fire*.12+ld*.1)}CAP=0;strip(SKM,SKS,3);CAP=1;grp=0;
  const X=EX,Y=EY,A=EA,R=r*(1.32+ld*.1+fire*.2),nx=-sin(A),ny=cos(A);
  if(LO<2){const px=Array.from(QX.subarray(0,QN)),py=Array.from(QY.subarray(0,QN)),pr=Array.from(QR.subarray(0,QN)),N=px.length;
   for(const u of LO?[.5]:[.3,.5,.7]){const j=round(u*(N-1)),w=pr[j]*1.06;bez(px[j]-nx*w,py[j]-ny*w,px[j]-cos(A)*r*.5,py[j]-sin(A)*r*.5,px[j]+nx*w,py[j]+ny*w,r*.19,r*.19,zz,zz,8);for(let k=0;k<QN;k++)QZ[k]=zz+w*.98*sin(k/(QN-1)*PI);strip(M.BONE,BLA,j)}
   for(let k=0;k<(LO?2:5);k++){const s=(k-2)/2.1;bez(px[1]+nx*pr[1]*s,py[1]+ny*pr[1]*s,px[N>>1]+nx*pr[N>>1]*s*1.05,py[N>>1]+ny*pr[N>>1]*s*1.05,X+nx*R*s*.85,Y+ny*R*s*.85,1.3*sm,.7,zz,zz,8);for(let j=0;j<QN;j++)QZ[j]=zz+r*1.05*sqrt(max(0,1-s*s*.9));strip(k%2?M.MEMB:M.ORGAN,k%2?FLE:VIS,k)}
   if(LO===0)for(let k=0;k<9;k++){const s=(k-4)/4;spike(X+nx*R*s,Y+ny*R*s,A+s*(.75-ld*.9+fire*.5)+sin(T*2.4+k)*.07,r*(.62+.3*hash(k,3,8)),r*.17,zz+r*(k%2?.9:-.5),s*.2,k%2?M.BONE:M.MEMB,k%2?BON:FLE,k,4)}}
  FLAT=.6;blob(X,Y,zz+r*.75,r*.55,R*1.06,A,M.MEMB,SKS===FLE?FLE:SKS,2);blob(X+cos(A)*r*.18,Y+sin(A)*r*.18,zz+r*1.2,r*.42,R*.82,A,M.GUM,GUT,1);blob(X+cos(A)*r*.22,Y+sin(A)*r*.22,zz+r*1.45,r*.34*(.35+.65*ld),R*.66*(.35+.65*ld)+fire*R*.2,A,M.ACID,LAM,2);FLAT=1;
  glow(X,Y,r*(1.7+ld*1.6+fire*2.5),'190,230,60',.25+ld*.5+fire*.6);
  if(fire>.25&&chance(.7,95))em('acid',X+cos(A)*4,Y+sin(A)*4);if(c<.16&&c>.01&&!HI){const d=(c-.01)*per*190;AMP=.15;blob(X+cos(A)*d*.34,Y+sin(A)*d*.34,zz+8,r*.5,r*.42,A,M.ACID,LAM,1);AMP=0}
  // sacche di bile lungo il fianco: si svuotano al colpo, si riempiono con la carica
  const S=[[-31,-12,7.4],[-19,-9,8.6],[-25,-25,6.6],[15,-10,6.4],[-7,-7.5,6.8],[22,-24,5],[3,-27,5.4]];S.forEach(([x,y,R0],i)=>{if(LO===2&&i>2||MU.ventre&&i>2&&i<5)return;const g=R0*(.82+.26*ld+.05*sin(T*2.6+i*1.7)),X1=x,Y1=y+C.bob*.6,z=i>4?15:16+i%3*2;AMP=.07;blob(X1,Y1,z,g,g*.95,0,i%2?M.SAIL:M.EYE,STO,i%2?3:101);AMP=0;if(LO<2){blob(X1-g*.2,Y1-g*.25,z+g*.82,g*.32,g*.3,0,M.ACID,LAM,i);glow(X1,Y1,g*1.9,'180,220,60',.18+.3*ld);if(LO===0)for(const d of[-1,1]){bez(X1+d*g*.5,Y1-g*.95,X1+d*g*.85,Y1,X1+d*g*.35,Y1+g*.95,.9,.5,z,z,6);for(let j=0;j<QN;j++)QZ[j]=z+g*.86*sin(j/(QN-1)*PI);strip(d>0?M.MEMB:M.ORGAN,d>0?FLE:VIS,i)}}});
  if(LO===2)return;
  if(!MU.ventre){face(b[1][0]+5,b[1][1]-3,17,5.4,.2,{ph:3});maw(b[2][0]-2,b[2][1]+5,12,6.5,2.6,.15,{n:6,ph:2});drool(b[2][0]-2,b[2][1]+8,15,8,2,M.ACID)}eye(b[4][0]+7,b[4][1]-1,7.5,1.8,LOOK,{ph:4});eye(b[4][0]+2,b[4][1]+3,8.5,1.2,LOOK,{ph:8});
  cord(b[0][0]-4,b[0][1]-12,bx-2,by-12*sm,-2,1.6,13,10,M.ORGAN,VIS,1);cord(b[2][0]-2,b[2][1]-10,bx+12*sm,by-15*sm,3,1.3,12,11,M.ORGAN,VIS,4)}
};
// ala vera: omero, avambraccio, dita e membrana a brandelli fra le dita e fino al fianco.
// d -1 a sinistra, 1 a destra; up = elevazione in radianti; el/wr impongono gomito e polso; a0,a1 = elevazione della prima e dell'ultima dita
const AX=Array.from({length:10},()=>new Float64Array(14)),AY=Array.from({length:10},()=>new Float64Array(14));
function ala(x,y,d,o={}){const {L=60,up=.5,lag=0,z=-8,n=4,r=3,hip=[x,y+L*.4],hole=.28,mat=M.MEMB,sty=RAG,bm=SKM,bs=SKS,ph=0,claw=1,len=.68,bow=.13}=o,m=LO===2?3:LO===1?4:o.m||6,
  P=(X,Y,e,l)=>[X+d*cos(e)*l,Y-sin(e)*l],E=o.el||P(x,y,up+.6,L*.3),Wr=o.wr||P(E[0],E[1],up-.06-lag*.35,L*.36),a0=o.a0??up+.3-lag,a1=o.a1??up-1.7-lag*.5;
  const cur=(i,ax,ay,bx,by,b)=>{const l=hypot(bx-ax,by-ay)||1,mx=(ax+bx)/2+(by-ay)/l*-d*b*l,my=(ay+by)/2+(bx-ax)/l*d*b*l;for(let j=0;j<=m;j++){const t=j/m,u=1-t;AX[i][j]=u*u*ax+2*u*t*mx+t*t*bx;AY[i][j]=u*u*ay+2*u*t*my+t*t*by}return[mx,my]};
  grp=7;const g0=bk;bk=3;limb([[x-d*r,y+r*.8,z*.5,r*1.7],[lerp(x,E[0],.5),lerp(y,E[1],.5),z+1,r*1.25],[E[0],E[1],z+2,r],[lerp(E[0],Wr[0],.5),lerp(E[1],Wr[1],.5)+r*.3,z+2,r*.9],[Wr[0],Wr[1],z+2.5,r*.7]],bm,bs,3,4,0,ph);if(LO===0){wrap(r*.4,2.6,T*.4+ph,bs===FLE?M.MEMB:bm,bs,2);wrap(r*.22,-4,ph-T*.3,bs===FLE?M.ORGAN:bm,bs===FLE?VIS:bs,3)}grp=0;bk=g0;
  let tip;for(let i=0;i<n;i++){const u=i/(n-1),e=lerp(a0,a1,u)+sin(T*1.7+i*1.3+ph)*.05,l=L*len*(1-.24*u+(i&1?-.05:.03));tip=P(Wr[0],Wr[1],e,l);const c=cur(i,Wr[0],Wr[1],tip[0],tip[1],bow*(1-u*1.5));
   if(LO<2||i<2){bez(Wr[0],Wr[1],c[0],c[1],tip[0],tip[1],r*(.62-.2*u),max(.35,r*.14),z+2,z+2,LO===2?4:9);strip(i%2&&bs===FLE?M.BONE:bm,i%2&&bs===FLE?BON:bs,i+1);if(claw&&LO<2)spike(EX,EY,EA,r*1.5,r*.24,z+2,-d*.3)}}
  if(claw)spike(Wr[0],Wr[1],d>0?-1.1:PI+1.1,r*3.4,r*.6,z+3,d*.3,M.BONE,BLA,3);
  const tp=o.tp||[lerp(hip[0],tip[0],.5),lerp(hip[1],tip[1],.5)+L*.07*(1+.5*sin(T*2.1+ph))];cur(n,E[0],E[1],tp[0],tp[1],-.06);cur(n+1,x-d*r*.5,y+r*.6,hip[0],hip[1],0);if(LO===0){bez(E[0],E[1],lerp(E[0],tp[0],.5),lerp(E[1],tp[1],.5),tp[0],tp[1],r*.34,.3,z+1.4,z+1,7);strip(M.MEMB,FLE,5)}
  const kk=clamp(round(L*len*ps),8,255);for(let i=0;i<=n;i++){const sg=i%2?1:-1,nx=d*(.2*sg-.12)+sin(T*2.3+i+ph)*.14,ny=-.3+.12*sg;for(let j=0;j<m;j++){const u0=j/m,u1=(j+1)/m,A=AX[i],C0=AY[i],D=AX[i+1],E0=AY[i+1];utri(A[j],C0[j],z,u0,i,D[j],E0[j],z,u0,i+.999,A[j+1],C0[j+1],z,u1,i,nx,ny,mat,sty,kk,hole);utri(D[j],E0[j],z,u0,i+.999,D[j+1],E0[j+1],z,u1,i+.999,A[j+1],C0[j+1],z,u1,i,nx,ny,mat,sty,kk,hole)}}
  // brandelli che sventolano dal bordo
  if(LO===0)for(let i=0;i<=n;i++){const X=lerp(AX[i][m],AX[i+1][m],.45)*.76+AX[i][0]*.24,Y=lerp(AY[i][m],AY[i+1][m],.45)*.76+AY[i][0]*.24;tent(X,Y,1.57-d*.5+sin(T*2+i)*.3,L*(.1+.12*hash(i,ph|0,4)),r*.34,.25,{mat:M.MEMB,sty:FLE,z0:z+.6,ph:i*2+ph,n:6,wob:.9,spd:3})}
  return{el:E,wr:Wr,tip}}
// membrana tesa fra dita: rays [angolo,lunghezza,raggio]
const FA=Array.from({length:9},()=>[new Float64Array(12),new Float64Array(12)]);
function fan(x,y,rays,z,mat,sty,sd,hole,o={}){const n=LO===2?2:LO===1?4:8,{bone=M.BONE,bs=BON,flop=0,arc=.16,dz=0,noBone=0}=o,R=rays.length;
 rays.forEach(([a,L,r],i)=>{const w=flop*sin(T*1.9+i*.8)*.4,ex=x+cos(a+w)*L,ey=y+sin(a+w)*L,mx=(x+ex)/2+sin(a)*L*arc,my=(y+ey)/2-cos(a)*L*arc;for(let j=0;j<=n;j++){const t=j/n,u=1-t;FA[i][0][j]=u*u*x+2*u*t*mx+t*t*ex;FA[i][1][j]=u*u*y+2*u*t*my+t*t*ey}
  if(!noBone){bez(x,y,mx,my,ex,ey,r,r*.3,z+1+i*dz,z+1.5+i*dz,8);strip(bone,bs,i+1);if(LO===0&&o.claw)spike(EX,EY,EA,r*2.6,r*.5,z+2,-.3)}});
 for(let i=0;i<R-1;i++){const A0=FA[i],B0=FA[i+1],sg=i%2?1:-1,nx=.18*sg+sin(T*1.7+i)*.12,ny=-.3+.1*sg,za=z+i*dz,zb=z+(i+1)*dz;for(let j=0;j<n;j++){const u0=j/n,u1=(j+1)/n;utri(A0[0][j],A0[1][j],za,u0,i,B0[0][j],B0[1][j],zb,u0,i+.999,A0[0][j+1],A0[1][j+1],za,u1,i,nx,ny,mat,sty,sd,hole);utri(B0[0][j],B0[1][j],zb,u0,i+.999,B0[0][j+1],B0[1][j+1],zb,u1,i+.999,A0[0][j+1],A0[1][j+1],za,u1,i,nx,ny,mat,sty,sd,hole)}}
}
// ---------- testa ----------
let hx=0,hy=0,hr=1,ha=0,hc=1,hs=0;
const hX=(u,v)=>hx+(u*hc-v*hs)*hr,hY=(u,v)=>hy+(u*hs+v*hc)*hr;
const hBlob=(u,v,z,a,b,ro,mat,sty,sd=0)=>blob(hX(u,v),hY(u,v),z*hr,a*hr,b*hr,ha+ro,mat,sty,sd);
const hSpk=(u,v,a,L,r,z,cu=0,mat=M.BONE,sty=BON,sd=0)=>spike(hX(u,v),hY(u,v),ha+a,L*hr,r*hr,z*hr,cu,mat,sty,sd);
const hEye=(u,v,z,r,o={})=>eye(hX(u,v),hY(u,v),z*hr,r*hr*1.22,LOOK,{ph:u*7+v*3+hr,...o});
// mascella: osso ricurvo coperto di carne con fila di denti; ang in locale, side -1 sopra / 1 sotto
function jaw(u,v,a,L,r,side,z,o={}){const {nT=8,tl=.5,cu=.14,sk=1}=o,x=hX(u,v),y=hY(u,v),A0=ha+a,ex=x+cos(A0)*L*hr,ey=y+sin(A0)*L*hr,mx=(x+ex)/2-sin(A0)*side*L*hr*cu,my=(y+ey)/2+cos(A0)*side*L*hr*cu,R=r*hr;
 bez(x,y,mx,my,ex,ey,R,R*.42,z*hr,z*hr,9);for(let i=0;i<QN;i++)QR[i]*=1+.13*sin(i*1.7+side);grp=1;strip(sk?SKM:M.BONE,sk?SKS:BLA,2);grp=0;
 const off=-side*R*.5;bez(x-sin(A0)*off,y+cos(A0)*off,mx-sin(A0)*off,my+cos(A0)*off,ex-sin(A0)*off*.5,ey+cos(A0)*off*.5,R*.62,R*.3,(z+.22)*hr,(z+.22)*hr,7);strip(M.GUM,GUT,3);
 const n=LO===2?2:LO?max(3,nT>>1):nT;for(let k=0;k<n;k++){const t=.16+.84*k/(n-1),w=1-t,X=w*w*x+2*w*t*mx+t*t*ex,Y=w*w*y+2*w*t*my+t*t*ey,h=hash(k,side+2,CK.length),rr=R*(1-.58*t);spike(X-sin(A0)*-side*rr*.55,Y+cos(A0)*-side*rr*.55,A0-side*(1.5+(h-.5)*.5)+.0,tl*hr*(.65+h*.7)*(1-abs(t-.6)*.35),max(.42,tl*hr*.17),(z+.45+(k%2)*.12)*hr,side*.12,M.BONE,BON,k,4)}
 return[ex,ey]}
const cheeks=(u,v0,v1,z,n=4)=>{if(LO)return;for(let k=0;k<n;k++){const t=k/(n-1);cord(hX(u-.1+t*.6,v0),hY(u-.1+t*.6,v0),hX(u-.05+t*.45,v1),hY(u-.05+t*.45,v1),0,max(.4,hr*.07*(1-t*.3)),z*hr,z*hr,k%2?M.MEMB:M.ORGAN,k%2?FLE:VIS,k)}};
const barbels=(u,v,n,L,r=.13,a=1.3,fan1=1.1,o={})=>{n=LO===2?min(2,n):LO===1?min(3,n):n;for(let k=0;k<n;k++){const s=n>1?k/(n-1)-.5:0;tent(hX(u+s*.5,v+abs(s)*.1),hY(u+s*.5,v+abs(s)*.1),ha+a+s*fan1,hr*L*(.7+.6*hash(k,n,3)),hr*r,hr*r*.25,{z0:hr*(.9+k%2*.3),z1:hr*(1+k%3*.3),curl:s*1.4,wob:.7,spd:1.9+k*.21,ph:k*2.1+u,n:9,sd:k,...o})}};
function neck(){const[nx,ny,nr]=C.neck,dx=hx-nx,dy=hy-ny,s=sin(T*1.5)*.8;grp=1;const m=.5;
 limb([[nx-dx*.35,ny-dy*.2,0,nr*1.25],[nx+dx*.25,ny+dy*.3-nr*.12+s,1,nr],[nx+dx*.65,ny+dy*.7-nr*.05,3,lerp(nr,hr,.6)*.78],[hx-hc*hr*.4,hy-hs*hr*.4,4,hr*.82]],SKM,SKS,1,4);
 if(LO===0){wrap(nr*.16,1.4,T*.4,SKS===FLE?M.MEMB:SKM,SKS,2);grp=0;for(let k=0;k<4;k++)cord(nx-2+k*2.2,ny+nr*(.2+k*.16),hX(-.5+k*.12,.1+k*.2),hY(-.5+k*.12,.1+k*.2),1.2,max(.45,hr*.07),nr*.9,hr*.9,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}grp=0}
function skull(sc=1){const q0=sc;grp=1;AMP=LO===2?0:.16;hBlob(0,0,.55,1.12*q0,.86*q0,-.12,SKM,SKS,1);hBlob(-.55,-.42,.5,.72,.58,.5,SKM,SKS,2);if(LO<2){hBlob(.3,-.5,.75,.55,.3,-.25,SKM,SKS,3);hBlob(-.75,.35,.45,.5,.42,.2,SKM,SKS,4);const g=1+sin(T*1.9)*.1;hBlob(-.2,-.8,.35,.36*g,.32*g,0,SKM,SKS,6)}AMP=0;grp=0}
// faringe: una seconda bocca che esce dalla prima
function gullet(u,v,L,r,ph){if(LO===2)return;const c=(T*.21+ph)%1,e=max(HI,c<.34?sin(c/.34*PI):0);if(e<.06)return;const x=hX(u,v),y=hY(u,v),l=hr*L*e,a=ha+.08+sin(T*2.3)*.1*e;bez(x,y,x+cos(a-.2)*l*.5,y+sin(a-.2)*l*.5,x+cos(a)*l,y+sin(a)*l,hr*r*.8,hr*r,hr*.95,hr*1.05,8);for(let i=0;i<QN;i++)QR[i]*=1+.16*sin(i*2.1-T*7);strip(M.ORGAN,VIS,2);const X=EX,Y=EY;FLAT=.35;blob(X+cos(a)*hr*r*.3,Y+sin(a)*hr*r*.3,hr*(1.1+r*.7),hr*r*1.15,hr*r*1.25,a,M.GUM,MAW,fxi({op:.7+.9*e,sp:.9}));FLAT=1;if(LO===0)for(let k=0;k<4;k++)tent(X,Y,a+(k-1.5)*.7,hr*r*2.6,hr*r*.2,.3,{mat:M.ORGAN,sty:TON,z0:hr*1.1,ph:k*2,n:6})}
const HEAD0={
 assalto(){skull();const o=.16+max(0,sin(T*1.3))*.16+HI*.35;jaw(.35,-.2,-.12-o*.3,1.15,.42,-1,.7,{nT:7,tl:.42});jaw(.05,.42,.35+o,1.35,.36,1,.75,{nT:8,tl:.52});cheeks(.3,-.05,.75,1.15);gullet(.45,.12,1.9,.3,.1);hEye(.12,-.38,1.15,.24,{two:1});hEye(-.42,-.3,1.05,.17);hEye(-.12,.1,1.2,.13);barbels(-.1,.75,5,1.9);drool(hX(1,.5),hY(1,.5),hr*1.1,hr*1.2,1)},
 corazza(){skull();hBlob(.55,-.25,.95,.85,.5,.25,M.BONE,BLA,1);hSpk(1.15,-.1,.75,.9,.3,1.1,.2,M.BONE,BLA,2);hSpk(.2,-.6,-.9,.7,.22,.8,-.2);const o=.2+max(0,sin(T*1.1))*.14+HI*.3;jaw(.1,.5,.25+o,1.05,.42,1,.75,{nT:6,tl:.55});cheeks(.2,.1,.85,1.1);gullet(.4,.3,1.4,.3,.5);hEye(.05,-.05,1.35,.2);hEye(-.4,.1,1.15,.15);hEye(-.55,-.3,1,.12);barbels(-.2,.75,4,1.3,.15)},
 infiltra(){skull(.9);face(hX(.42,.05),hY(.42,.05),hr*1.0,hr*1.12,ha-.18,{ph:1,open:.45+.4*sin(T*1.2)});if(LO<2){const c=(T*.19)%1,e=max(HI,c<.4?sin(c/.4*PI):0);if(e>.05){tent(hX(.62,.5),hY(.62,.5),ha+.7,hr*3.6*e,hr*.2,hr*.08,{mat:M.ORGAN,sty:TON,z0:hr*1.7,z1:hr*1.9,wob:.6,spd:3,ph:2,n:11});splay(EX,EY,EA,hr*.8*e,hr*.09,4,hr*1.9,{fan:2,claw:0})}}for(let k=0;k<(LO?2:5);k++)cord(hX(-.7,-.6+k*.35),hY(-.7,-.6+k*.35),hX(.05,-.75+k*.36),hY(.05,-.75+k*.36),0,.5,hr*1,hr*1.5,M.MEMB,FLE,k);barbels(.2,.95,7,2.6,.12,1.45,1.5);hEye(-.55,-.35,1.1,.2);hEye(-.7,.1,1,.14)},
 supporto(){skull(.95);barbels(.75,.15,8,2.2,.17,.75,2);hBlob(.72,.12,1,.42,.5,.2,M.GUM,GUT,1);if(LO<2)for(let k=0;k<6;k++)hSpk(.72+cos(k)*.32,.12+sin(k)*.4,k+PI,.34,.09,1.3,0,M.BONE,BON,k);hEye(.1,-.42,1.1,.22);hEye(-.3,-.55,1,.3);hEye(-.5,-.1,1.1,.16);hEye(-.1,.1,1.25,.12)},
 volatore(){skull(.92);const o=.2+max(0,sin(T*1.6))*.22+HI*.35;for(const[a,s,L]of[[-.3-o,-1,1.75],[.12,1,1.5],[.62+o,1,1.7]])jaw(.3,a*.5,a,L,.3,s,.7,{nT:7,tl:.42,cu:.2});hBlob(.5,.08,.9,.45,.38+o*.3,0,M.GUM,GUT,1);tent(hX(.5,.1),hY(.5,.1),ha+sin(T*2)*.3,hr*1.7,hr*.15,hr*.05,{mat:M.ORGAN,sty:TON,z0:hr*1,z1:hr*1.2,ph:2,n:9});hEye(0,-.42,1.15,.34);hEye(-.5,-.38,1,.22);hEye(.4,-.62,1,.15);for(let k=0;k<(LO===2?0:3);k++)tent(hX(-.5+k*.2,-.7),hY(-.5+k*.2,-.7),-2.3+k*.32+sin(T*1.8+k)*.12,hr*(2.6-k*.5),hr*.13,.3,{z0:hr*.5,z1:hr*.9,curl:-.7,ph:k*2,n:9,sd:k});barbels(-.2,.75,4,1.5,.1)},
 sputatore(){skull(1.08);hBlob(.4,.45,.55,1.15,.62+.1*sin(T*2.2),.1,SKS===FLE?M.MEMB:SKM,SKS===FLE?STO:SKS,3);const o=.12+max(0,sin(T*1.2))*.12+HI*.3;jaw(.1,-.05,-.1-o*.4,1.2,.34,-1,.9,{nT:6,tl:.3});jaw(0,.5,.12+o,1.3,.4,1,.95,{nT:7,tl:.38});drool(hX(1.1,.6),hY(1.1,.6),hr*1.3,hr*1.2,1,M.ACID);drool(hX(.7,.7),hY(.7,.7),hr*1.35,hr*.9,2,M.ACID);hEye(.05,-.7,1.05,.3);hEye(-.5,-.62,1,.24);hEye(.5,-.52,1.1,.17);hEye(-.15,-.25,1.3,.13);barbels(-.3,.85,5,1.1,.14)},
 colosso(){skull(1.05);const o=.12+max(0,sin(T*1.1))*.14+HI*.35;jaw(.3,-.1,-.05-o*.2,.95,.42,-1,.7,{nT:6,tl:.35});jaw(-.05,.5,.12+o,1.35,.46,1,.8,{nT:6,tl:.42});for(const s of[.75,1.02])hSpk(s,.7+o*.5,-1.25,.95,.17,1.35,.2);cheeks(.25,.05,.8,1.25,5);gullet(.5,.35,1.7,.27,.7);hEye(.3,-.28,1.15,.17);hEye(0,-.42,1.1,.24,{two:1});hEye(-.4,-.05,1.05,.13);hEye(-.5,-.62,.9,.17);barbels(-.2,.85,5,1.4);drool(hX(.9,.9),hY(.9,.9),hr*1.3,hr*1.4,2)},
 regina(){grp=1;limb([[hX(.3,.1),hY(.3,.1),4,hr*.7],[hX(-.3,-.3),hY(-.3,-.3),4,hr*.95],[hX(-1.2,-.95),hY(-1.2,-.95),2,hr*.7],[hX(-2.1,-1.9),hY(-2.1,-1.9),0,hr*.28]],SKM,SKS,1,3);grp=0;const o=.15+max(0,sin(T*1.2))*.2+HI*.3;hBlob(.35,-.15,.85,.7,.45,.15,M.BONE,BLA,2);jaw(.4,.05,.1-o*.3,1.1,.26,-1,.8,{nT:8,tl:.4});jaw(.15,.4,.45+o,1.2,.24,1,.8,{nT:8,tl:.45});cheeks(.3,.05,.65,1.1);gullet(.55,.25,1.9,.2,.3);for(let k=0;k<4;k++)hEye(.35-k*.38,-.3-k*.26,1.1,.17-k*.02,{slit:1});barbels(0,.6,6,2.1,.1)},
 leviatano(){skull(1.1);const o=.25+max(0,sin(T*.9))*.2+HI*.35;for(const[a,s,L]of[[-.35-o,-1,1.7],[.55+o,1,1.8]])jaw(.2,s*.35,a,L,.42,s,.7,{nT:9,tl:.55});hBlob(.45,.1,.85,.55,.42+o*.4,0,M.GUM,GUT,1);tent(hX(.4,.1),hY(.4,.1),ha+sin(T*1.7)*.3,hr*1.8,hr*.22,hr*.1,{mat:M.ORGAN,sty:TON,z0:hr*.95,z1:hr*1.1,ph:2,curl:.4,n:9});cheeks(.35,-.35,.6,1.2,5);for(let k=0;k<5;k++)hEye(.15-k*.32,-.45-(k%2)*.2,1.1,.2-k*.02);barbels(-.2,.8,7,2.4,.12)}
};
// ---------- testa: 8 mutazioni ----------
// ogni funzione riceve g (crescita 0..1) e v (variante 0,1,2)
const TESTA={
 fauci(g,v){const o=(.26+max(0,sin(T*1.4))*.26+HI*(.25+.3*abs(sin(T*9))))*g,wet=()=>{tent(hX(.3,.1),hY(.3,.1),ha+sin(T*2)*.18,hr*2.3*g,hr*.27,hr*.1,{mat:M.ORGAN,sty:TON,z0:hr*1,z1:hr*1.25,ph:1,wob:.5,spd:3.2,n:12});if(LO===0)for(const s of[-1,1])tent(EX,EY,EA+s*.5,hr*.6*g,hr*.1,hr*.04,{mat:M.ORGAN,sty:TON,z0:hr*1.25,ph:s,n:5})};
  hBlob(.45,.05,.8,.75*g,.62*g,0,M.GUM,GUT,2);
  if(v===1){for(const[a,s,L]of[[-.95,-1,1.9],[-.3,-1,2.15],[.42,1,2.15],[1.1,1,1.8]])jaw(.35,.1+a*.3,a*(.75+o*.9),L*g,.42,s,.72+(abs(a)<.5?.25:0),{nT:8,tl:.6*g,cu:.2});wet();for(let k=0;k<6;k++)hSpk(.35+cos(k)*.3,.05+sin(k)*.34,k*1.05,.4*g,.1,1.5)}
  else if(v===2){jaw(.05,-.32,-.12-o*.5,1.75*g,.62,-1,.7,{nT:6,tl:.72*g,cu:.05,sk:0});jaw(-.05,.42,.3+o*.6,1.8*g,.66,1,.75,{nT:6,tl:.78*g,cu:.08,sk:0});for(const s of[-1,1])hSpk(1.15,.75*s*.6+(s>0?.35:-.1),s>0?-.95:.75,1.25*g,.24,1.4,s*.2);cheeks(.15,-.35,.75,1.3,6);hSpk(-.1,-.7,-2.2,1*g,.28,.7,-.2,M.BONE,BLA,3)}
  else{jaw(.1,-.32,-.1-o,2.5*g,.52,-1,.7,{nT:11,tl:.68*g});jaw(0,.4,.24+o,2.4*g,.5,1,.75,{nT:11,tl:.7*g});if(LO<2){jaw(.2,-.05,-.02-o*.35,1.3*g,.2,-1,1.05,{nT:6,tl:.3*g,sk:0});jaw(.2,.22,.12+o*.35,1.25*g,.2,1,1.05,{nT:6,tl:.3*g,sk:0})}cheeks(.35,-.4,.7,1.25,6);wet()}
  hEye(-.05,-.62,1.15,.22);hEye(-.5,-.42,1.05,.17);hEye(-.78,-.1,.9,.11);barbels(-.3,.8,4,1.3);drool(hX(1.4,.8),hY(1.4,.8),hr*1.3,hr*1.5,1);drool(hX(.9,.7),hY(.9,.7),hr*1.35,hr,2);if(chance(.05,3))em('drool',hX(1.6,.9),hY(1.6,.9))},
 occhi(g,v){grp=1;AMP=.2;hBlob(.1,-.25,.6,1.3*g,1.22*g,0,SKM,SKS,2);AMP=0;grp=0;
  if(v===1){const n=LO===2?4:9;for(let k=0;k<n;k++){const a=-2.6+k*(LO===2?.75:.37),L=(1.5+hash(k,2,7)*1.5)*hr*g;tent(hX(Math.cos(a)*.5,-.2+sin(a)*.5),hY(cos(a)*.5,-.2+sin(a)*.5),ha+a,L,hr*.2,hr*.12,{z0:hr*.6,z1:hr*(.6+(k%3)*.4),ph:k*2.2,wob:.5,n:9,sd:k,per:.2});eye(EX,EY,hr*(.6+(k%3)*.4),hr*(.25+hash(k,1,7)*.17)*g,LOOK+sin(T*.8+k)*.6,{ph:k*1.3,slit:1,iris:M.EYE})}barbels(.4,.6,4,1.4);return}
  if(v===2){const R=1.12*g;AMP=.12;hBlob(.42,-.2,.7,R*1.22,R*1.18,0,M.GUM,GUT,1);AMP=0;blob(hX(.5,-.2),hY(.5,-.2),hr*1.1,hr*R,hr*R*.98,0,M.IRIS,CMP,fxi({lx:.25*cos(LOOK+sin(T*.7))+.1,ly:.25*sin(LOOK+sin(T*.9)*.6)}));glow(hX(.5,-.2),hY(.5,-.2),hr*2.6,'255,80,20',.5*g);for(let k=0;k<(LO?4:10);k++){const a=k/(LO?4:10)*TAU+.3;if(k%2)hEye(.5+cos(a)*1.32*g,-.2+sin(a)*1.3*g,1.05,.17);else hSpk(.5+cos(a)*1.12*g,-.2+sin(a)*1.12*g,a,.55*g,.14,1.1,.2)}return}
  const E=[[.62,-.2,.54],[-.35,-.8,.42],[.42,-1.05,.36],[-.7,0,.32],[.08,.5,.36],[1.18,.38,.27],[-.95,-.7,.22],[1.28,-.72,.26],[-.38,.62,.2],[.02,-1.48,.2],[.82,.82,.2],[-1.2,-.25,.17],[.02,-.3,.24]];E.forEach(([x,y,r],i)=>{if(LO===2&&i>4)return;hEye(x*g,y*g,1.25+(i%3)*.14,r*g*.86,{ph:i*1.37,slit:i%4===1?1:0,iris:i%5===2?M.HEART:M.EYE})});barbels(.2,.8,4,1.3);if(LO===0)for(let k=0;k<4;k++)cord(hX(-.6+k*.4,-.4),hY(-.6+k*.4,-.4),hX(-.2+k*.42,.45),hY(-.2+k*.42,.45),0,.5,hr*1.5,hr*1.5,M.MEMB,FLE,k)},
 proboscide(g,v){const s=sin(T*1.2)*.1+HI*sin(T*8)*.2;AMP=.2;grp=1;hBlob(-.15,-.4,.8,1.02*g,.86*g,.2,SKM,SKS,3);grp=0;AMP=0;const pump=.5+.5*sin(T*3);
  const lance=(a,L,r,cu,z,sd)=>{const x=hX(.45,.05),y=hY(.45,.05),A0=ha+a,ex=x+cos(A0)*L,ey=y+sin(A0)*L;bez(x,y,x+cos(A0-cu)*L*.6,y+sin(A0-cu)*L*.6,ex,ey,r,.5,z,z+1,26);const n=QN-1;for(let i=0;i<=n;i++){const u=i/n;QR[i]=r*(u<.62?(1-u*.75)*(.72+.42*abs(sin(i*.9))+.1*sin(i*.5-T*6)):.5*(1-u)/.38+.06)}strip(M.CHITIN,CHI,sd);QN=max(3,(QN*.45)|0);const o0=n-QN+1;for(let i=0;i<QN;i++){QX[i]=QX[o0+i];QY[i]=QY[o0+i];QZ[i]=QZ[o0+i]+.6;QR[i]=QR[o0+i]}strip(M.BONE,BON,sd);return[ex,ey]};
  if(v===1){const tips=[];for(const[a,L,z]of[[-.22,3.9,.9],[.18,4.6,1.15],[.62,3.6,1]])tips.push(lance(a+s*(1+a),hr*L*g,hr*.3,.5,hr*z,1));tips.forEach(([x,y],i)=>{blob(x,y,hr*1.3,.8,.8,0,M.ACID,SME);if(chance(.02,20+i))em('acid',x,y)});if(LO<2)for(const s2 of[-.45,.35])hBlob(.15,s2,1.05,.4,.32*(1+pump*.15),0,M.EYE,STO,3)}
  else if(v===2){const x=hX(.4,.05),y=hY(.4,.05),A0=ha+.22+s,L=hr*3.6*g;bez(x,y,x+cos(A0-.15)*L*.5,y+sin(A0-.15)*L*.5,x+cos(A0)*L,y+sin(A0)*L,hr*.62,hr*.16,hr*.95,hr*1.1,12);strip(M.BONE,BLA,2);const nx=-sin(A0),ny=cos(A0);if(LO<2)for(let k=0;k<11;k++){const u=.2+k*.075,w=hr*(.6-.42*u);for(const d of[-1,1])spike(x+cos(A0)*L*u+nx*w*d*.8,y+sin(A0)*L*u+ny*w*d*.8-L*.03,A0+d*(1.9-.2),hr*.5*(1.2-u*.7),hr*.14,hr*1.15,0,M.BONE,BON,k,3)}if(LO<2){const n=12;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,r=hr*(.62-.45*u),c=u*11-T*7;QX[i]=x+cos(A0)*L*u+nx*sin(c)*r;QY[i]=y+sin(A0)*L*u+ny*sin(c)*r-L*.05*sin(u*PI);QZ[i]=hr*1.1+cos(c)*r;QR[i]=hr*.1}strip(M.CHITIN,CHI,3)}hBlob(-.35,-.65,1,.75*(1+pump*.08),.62*(1+pump*.08),.3,M.ACID,ACI,2);glow(hX(-.35,-.65),hY(-.35,-.65),hr*1.8,'150,220,40',.45*g)}
  else{const[x,y]=lance(.24+s,hr*4.6*g,hr*.44,.42,hr*1,1);if(LO<2)for(let k=0;k<4;k++){const u=.68+k*.08;for(const d of[-1,1])spike(lerp(hX(.45,.05),x,u),lerp(hY(.45,.05),y,u)-hr*.62*(1-u)*2.2,ha+.24+PI+d*.6,hr*.42,hr*.08,hr*1.15,0,M.BONE,BON,k,3)}blob(hX(-.15,-.45),hY(-.15,-.45),hr*1.05,hr*.62*(1+pump*.1)*g,hr*.52*(1+pump*.1)*g,.3,M.EYE,STO,2);blob(x,y,hr*1.2,.7,.9,0,M.ACID,SME);if(chance(.05,4))em('acid',x,y)}
  if(LO<2)for(const d of[-1,1])for(let k=0;k<2;k++)spike(hX(.5-k*.2,.5),hY(.5-k*.2,.5),ha+1.0+d*.35+k*.4+sin(T*4+d+k)*.15,hr*(1.2-k*.3)*g,hr*.16,hr*1.2,-.25*d,M.CHITIN,CHI,k);hEye(.12,-.12,1.3,.3);hEye(-.6,-.05,1.15,.18);hEye(-.75,-.45,.95,.13);barbels(-.3,.75,4,1.2)},
 corna(g,v){AMP=.12;hBlob(.35,-.1,.85,1,.82,-.15,M.BONE,PLA,101);AMP=0;hBlob(.68,.02,1.35,.27,.22,.35,M.BLACK,0);blob(hX(.7,.03),hY(.7,.03),hr*1.7,hr*.1,hr*.12,0,M.IRIS,LAM,1);glow(hX(.7,.03),hY(.7,.03),hr*.9,'255,90,20',.6);hBlob(1.18,.22,1.2,.1,.15,.3,M.BLACK,0);hBlob(.12,.12,1.5,.13,.1,.3,M.BLACK,0);
  if(LO<2)for(let k=0;k<7;k++)hSpk(.35+k*.15,.52-k*.02,1.5-k*.08,.42,.1,1.4,0,M.BONE,BON,k);
  if(v===1){for(const far of[1,0]){const z=far?-8:hr*1.35,cx=hX(-.62+far*.3,-.5),cy=hY(-.62,-.5),n=nn(20),R0=hr*1.3*g;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,a=-.35-u*5.4,R=R0*(1-.62*u);QX[i]=cx-hr*.1+cos(a)*R;QY[i]=cy+sin(a)*R+hr*.25*u;QZ[i]=z+u*hr*.9;QR[i]=hr*(.66-.5*u)*(1+.12*sin(i*2.4))*g}strip(M.BONE,BLA,3+far)}hBlob(.55,-.55,1.2,.75*g,.4*g,.2,M.BONE,PLA,103)}
  else if(v===2){const br=(x,y,a,L,r,z,d)=>{const cu=.25*(d%2?1:-1),ex=x+cos(a)*L,ey=y+sin(a)*L,mx=(x+ex)/2-sin(a)*cu*L,my=(y+ey)/2+cos(a)*cu*L;bez(x,y,mx,my,ex,ey,r,r*.55,z,z+1,6);strip(M.BONE,BON,d);if(d<(LO===2?1:3)){br(ex,ey,a-.45-hash(d,z|0,1)*.3,L*.68,r*.58,z+1,d+1);br(ex,ey,a+.5+hash(d,z|0,2)*.3,L*.6,r*.52,z,d+1)}else if(LO===0&&d===3&&hash(ex*3|0,1,1)>.55)tent(ex,ey,PI/2,hr*(.6+hash(ex|0,2,2)*.8),.7,.3,{z0:z,mat:M.MEMB,sty:FLE,n:6,ph:ex})};br(hX(0,-.55),hY(0,-.55),-1.15,hr*1.7*g,hr*.34,hr*1,0);br(hX(-.45,-.5),hY(-.45,-.5),-2.1,hr*1.6*g,hr*.32,-6,1)}
  else for(let k=0;k<(LO===2?4:7);k++){const n=LO===2?4:7,u=k/(n-1),a=-3.0+u*2.35,L=hr*(1.9+sin(u*PI)*1.25+(k%2)*.35)*g,far=k%2;spike(hX(-.7+u*1.25,-.35-sin(u*PI)*.35),hY(-.7+u*1.25,-.35-sin(u*PI)*.35),ha+a,L,hr*.34*(far?.8:1),far?-4:hr*.95,(u-.35)*.42,M.BONE,BON,k,9)}
  if(LO===0)for(let k=0;k<5;k++){const a=-2.9+k*.55;cord(hX(cos(a)*.95,sin(a)*.8),hY(cos(a)*.95,sin(a)*.8),hX(.1+cos(a+.3)*.5,-.15+sin(a+.3)*.5),hY(.1+cos(a+.3)*.5,-.15+sin(a+.3)*.5),0,max(.5,hr*.09),hr*1.1,hr*1.7,SKM===M.FLESH?M.MEMB:SKM,SKS,k)}barbels(-.3,.75,4,1.2)},
 lanterna(g,v){hBlob(.55,.4,.85,1*g,.32+max(0,sin(T*.8))*.14,.12,M.BLACK,0);if(LO<2)for(let k=0;k<9;k++){hSpk(-.3+k*.21,.72+sin(k*.4)*.1,-1.45,(.55+k%2*.5)*g,.08,1.35,0,M.GLASS,ICE,k);if(k%2)hSpk(-.3+k*.21,.16,1.5,.5*g,.07,1.3,0,M.GLASS,ICE,k)}hEye(.3,-.3,1.15,.2,{iris:M.HGLOW});hEye(-.35,-.4,1.05,.13,{iris:M.HGLOW});
  const lure=(a,L,R,z,ph)=>{const x=hX(-.15,-.65),y=hY(-.15,-.65),sw=sin(T*1.1+ph)*.1,ex=x+cos(a+sw)*L*.75+L*.35,ey=y+sin(a+sw)*L;bez(x,y,x+cos(a-.5)*L*.9,y+sin(a-.5)*L*1.15,ex,ey,hr*.24,hr*.09,hr*.6,hr*1,12);strip(SKM,SKS,ph);const e=EY+R*.8,p=.8+.2*sin(T*2.6+ph);
   if(v===2){glow(EX,e+R*1.2,hr*4.2*g,'255,190,110',.85*p);const X=EX+sin(T*1.3)*.8,s=R*1.0;blob(X,e,hr*1.1,s*.5,s*.6,0,M.FIRE,LAM,3);blob(X,e+s*1.35,hr*1.05,s*.52,s*.95,0,M.FIRE,LAM,4);for(const d of[-1,1]){const w=sin(T*2+d)*.25;bez(X+d*s*.4,e+s*.75,X+d*s*1.1,e+s*(.9+w),X+d*s*1.2,e+s*(.2+w*2)+(d>0?0:s),s*.2,s*.13,hr*1,hr*1,5);strip(M.FIRE,LAM,5);bez(X+d*s*.25,e+s*2,X+d*s*.45,e+s*2.7,X+d*s*.35,e+s*3.4,s*.22,s*.12,hr*1,hr*1,4);strip(M.FIRE,LAM,6)}if(LO===0)for(let k=0;k<4;k++)tent(X,e+s*3,PI/2+(k-1.5)*.5,hr*.9,.6,.3,{mat:M.EYE,sty:SME,z0:hr,ph:k,n:6});return}
   AMP=.12;blob(EX,e,z*hr,R*(.95+.1*p),R*1.1,0,M.HGLOW,LAM,ph);AMP=0;glow(EX,e,R*8*g,'70,200,225',.9*p);if(LO===0){for(let k=0;k<5;k++)tent(EX,e+R*.7,PI/2+(k-2)*.45,R*2.2,R*.14,.25,{mat:M.HGLOW,sty:NER,z0:hr*1.1,ph:k+ph,n:7,wob:.8});for(let k=0;k<3;k++){const a2=-2.2+k*.9;cord(EX+cos(a2)*R*.4,e-R*1.1,EX+cos(a2)*R,e+R*.2,0,.5,hr*1.6,hr*1.6,SKM,SKS,k)}}if(chance(.08,30+ph))em('mote',EX,e)};
  if(v===1){lure(-1.9,hr*2.5*g,hr*.34*g,1.1,1);lure(-1.35,hr*3.1*g,hr*.42*g,1.3,3);lure(-.8,hr*2.3*g,hr*.3*g,1.2,5)}else lure(-1.35,hr*3*g,hr*(v===2?.46:.66)*g,1.1,1);barbels(-.35,.8,4,1.5)},
 ventosa(g,v){const M0=(x,y,R,z,sp)=>{AMP=.14;grp=1;blob(x,y,z-R*.55,R*1.28,R*1.24,0,SKM,SKS,4);grp=0;AMP=0;FLAT=.35;blob(x,y,z+R*.55,R*1.08,R*1.04,0,M.GUM,MAW,fxi({op:.8+.7*(.5+.5*sin(T*2.2+x))+HI*.5,sp:sp}));FLAT=1};
  if(v===1){for(const[a,L,R,z,k]of[[-.95,2.1,.62,.6,0],[.75,1.9,.58,1.35,1],[-.08,2.6,.74,1.1,2]]){const A0=ha+a+sin(T*1.3+k*2)*.14;tent(hX(.1,a*.35),hY(.1,a*.35),A0,hr*L*g,hr*.5,hr*.4,{z0:hr*.6,z1:hr*z,ph:k*2,wob:.35,n:10,sd:k});M0(EX+cos(EA)*hr*.2,EY+sin(EA)*hr*.2,hr*R*g,hr*z,.5+k*.2)}hEye(-.3,-.45,1.1,.17);hEye(-.6,-.1,1.05,.13);return}
  const R=(v===2?1.25:1.42)*hr*g;hBlob(.35,0,.5,1.1,1.02,0,SKM,SKS,3);if(v===2)for(let k=0;k<(LO===2?6:LO?9:16);k++){const n=LO===2?6:LO?9:16,a=k/n*TAU+.2;tent(hX(.75,.05)+cos(a)*R*.95,hY(.75,.05)+sin(a)*R*.95,a+.2,R*(1.05+.5*hash(k,1,5)),hr*.2,hr*.05,{z0:hr*.9,z1:hr*1.3,ph:k*1.4,curl:sin(T*.8+k)*.9,wob:.6,n:8,sty:SKS===FLE?SUK:SKS,sd:k})}
  M0(hX(.75,.05),hY(.75,.05),R,hr*.95,.35);if(LO===0&&v!==2)for(let k=0;k<10;k++){const a=k/10*TAU;spike(hX(.75,.05)+cos(a)*R*1.05,hY(.75,.05)+sin(a)*R*1.02,a,R*.3,R*.09,hr*1.2,.2,M.BONE,BON,k,3)}hEye(-.45,-.62,1.2,.18);hEye(-.75,-.25,1.1,.14);hEye(-.6,.3,1.1,.12);drool(hX(.6,1.1),hY(.6,1.1),hr*1.5,hr*1.5,4);barbels(-.4,.8,3,1.2)},
 cervello(g,v){const p=1+pow4(sin(T*2.2))*.05,B2=(u,w,a,b,sd)=>{AMP=.1;hBlob(u,w,.9,a*p*g,b*p*g,-.15,M.BRAIN,BRN,sd);AMP=0};glow(hX(-.1,-1),hY(-.1,-1),hr*3*g,'190,110,255',.4*(1+.4*sin(T*4)));
  if(v===1){B2(-.75,-.95,1.12,.95,1);B2(.55,-1.05,1.0,.9,3);if(LO===0)for(let k=0;k<4;k++)cord(hX(-.3+k*.05,-1.4+k*.32),hY(-.3+k*.05,-1.4+k*.32),hX(.15+k*.05,-1.45+k*.32),hY(.15+k*.05,-1.45+k*.32),1.4,.7,hr*1.9,hr*1.9,M.BRAIN,NER,k)}
  else B2(-.15,-.95,v===2?1.22:1.55,v===2?1.05:1.22,v===2?102:1);
  if(v===2){for(let k=0;k<(LO===2?3:6);k++){const a=-2.95+k*(LO===2?1.2:.52);bez(hX(-.15+cos(a)*1.35,-.6+sin(a)*.4),hY(-.15+cos(a)*1.35,-.6+sin(a)*.4),hX(-.15+cos(a)*1.7,-1.3+sin(a)*1),hY(-.15+cos(a)*1.7,-1.3+sin(a)*1),hX(-.15+cos(a)*.35,-2.25),hY(-.15+cos(a)*.35,-2.25),hr*.17,hr*.09,hr*1.2,hr*2,8);strip(M.BONE,BON,k)}for(const d of[-1,1]){hSpk(-.15+d*.2,-2.1,-1.57+d*.35,2*g,.12,1.4,d*.2,M.BONE,BON,3);blob(EX,EY,hr*1.4,hr*.16,hr*.16,0,M.RAD,LAM,2);glow(EX,EY,hr*1.2,'190,110,255',.8)}if(LO===0&&hash(T*12|0,1,3)<.5){const a=hX(-.4,-3.6),b=hY(-.4,-3.8);for(let k=0;k<6;k++)dot(lerp(a,hX(.2,-3.8),k/5),b+(hash(T*24|0,k,2)-.5)*4,hr*1.5,M.RAD)}}
  if(LO<2){for(let k=0;k<9;k++){const u=-1.35+k*.3,j=hash(k,2,6);hBlob(u,-.42-sin((k+.5)/9*PI)*.12+j*.1,1.25,.22,.2+j*.16,j*2,M.BONE,PLA,100+k)}for(let k=0;k<(LO?2:6);k++)tent(hX(-1.1+k*.4,-.4),hY(-1.1+k*.4,-.4),ha+1.9-k*.12,hr*(.9+k%3*.35),hr*.1,hr*.04,{mat:M.BRAIN,sty:NER,z0:hr*1.4,z1:hr*1.6,ph:k*1.7,n:7,sd:k})}
  hBlob(.75,.35,1,.4,.14+.1*max(0,sin(T*1.1)),.2,M.BLACK,0);hEye(.42,-.05,1.2,.2,{iris:M.RAD});hEye(.82,-.02,1.1,.14,{iris:M.RAD});hEye(-.1,.1,1.25,.12,{iris:M.RAD});barbels(.1,.75,6,1.8,.1);if(chance(.05,8))em('psi',hX(-.2+hash(T*60|0,1,1),-1.9),hY(-.2,-1.9))},
 urlatore(g,v){const sc=.5+.5*sin(T*2.6)+HI*.4,bz=sin(T*42)*.05*sc;
  if(v===2){jaw(0,.45,.6,1.0,.35,1,.7,{nT:5,tl:.4});const x=hX(.1,-.1),y=hY(.1,-.1),A0=ha-.2+sin(T*1.3)*.05,L=hr*2.7*g;bez(x,y,x+cos(A0)*L*.5,y+sin(A0)*L*.5,x+cos(A0)*L,y+sin(A0)*L,hr*.6,hr*1.35*g,hr*.7,hr*.9,12);const n=QN-1;for(let i=0;i<=n;i++){const u=i/n;QR[i]=hr*(.6-.26*sin(u*PI*.75)+pow(u,2.6)*(1.0+bz+sc*.12)*g)}CAP=0;strip(M.BONE,SHL,2);CAP=1;AMP=.06;FLAT=.5;blob(EX,EY,hr*2.0,hr*.62*g,hr*(1.38+bz)*g,A0,M.BONE,BLA,2);blob(EX+cos(A0)*hr*.1,EY+sin(A0)*hr*.1,hr*2.4,hr*.5*g,hr*1.16*g,A0,M.GUM,GUT,2);blob(EX+cos(A0)*hr*.14,EY+sin(A0)*hr*.14,hr*2.8,hr*.27*g,hr*.62*g,A0,M.BLACK,0);FLAT=1;AMP=0;if(LO===0)for(let k=0;k<5;k++)spike(EX+cos(A0+1.57)*hr*(k-2)*.62,EY+sin(A0+1.57)*hr*(k-2)*.62,A0,hr*.5,hr*.13,hr*1.6,0,M.BONE,BON,k);waves(EX+cos(A0)*hr*.5,EY+sin(A0)*hr*.5,A0,hr*1.2,sc)}
  else{jaw(.05,-.4,-.75-sc*.12,1.7*g,.44,-1,.7,{nT:7,tl:.45});jaw(-.1,.25,.95+sc*.14,1.7*g,.42,1,.75,{nT:7,tl:.45});const wd=(.42+sc*.2+bz)*g;AMP=.1;hBlob(.42,.35,.85,wd+.28,1.45*g,-.2,SKM===M.FLESH?M.MEMB:SKM,SKS,2);hBlob(.5,.4,1.15,wd,1.28*g,-.2,M.BLACK,0);AMP=0;const n=LO===2?2:6;for(let k=0;k<n;k++){const s=(k/(n-1)-.5)*1.7;bez(hX(.5-wd*.8,.4+s*.95),hY(.5-wd*.8,.4+s*.95),hX(.55+bz*2,.42+s*.95+bz*4*sin(k*2+T*60)),hY(.55,.42+s*.95+sin(T*55+k)*.05*sc),hX(.5+wd*.8,.36+s*.95),hY(.5+wd*.8,.36+s*.95),hr*.09,hr*.09,hr*1.9,hr*1.9,5);strip(k%2?M.ORGAN:M.MEMB,TON,k)}if(LO<2)for(const d of[-1,1])for(let k=0;k<6;k++)hSpk(.5+d*wd*(1-pow((k-2.5)/3.3,2)*.5),-.65+k*.42,d>0?PI:0,.3,.08,1.75,0,M.BONE,BON,k);
   if(v===1)for(const[u,w,z]of[[-.35,1.15,1.05],[.95,1.35,.95]]){const R=(.72+sc*.42)*g;AMP=.08;hBlob(u,w,z,R*1.05,R,0,M.ORGAN,STO,3);AMP=0;if(LO<2)for(let k=0;k<3;k++)cord(hX(u-R*.8+k*R*.7,w-R*.6),hY(u-R*.8+k*R*.7,w-R*.6),hX(u-R*.7+k*R*.7,w+R*.6),hY(u-R*.7+k*R*.7,w+R*.6),1,.6,(z+R*.8)*hr,(z+R*.8)*hr,M.MEMB,FLE,k)}
   waves(hX(1.2,.1),hY(1.2,.1),ha-.05,hr*1.1,sc)}
  hEye(-.35,-.62,1.1,.17);hEye(-.7,-.3,1,.13);barbels(-.5,.7,3,1.1);if(chance(.1*sc,9))em('spit',hX(1.6,0),hY(1.6,0))}
};
// onde sonore: archi di polvere e vapore, spezzati
function waves(x,y,a,r,sc){if(LO||meas)return;for(let k=0;k<3;k++){const f=(T*1.6+k/3)%1,R=r*(.8+f*2.6),n=26;for(let i=0;i<n;i++){const b=a+(i/(n-1)-.5)*1.5;if(hash(i,k+(T*14|0),5)>(.75-f*.6)*sc+.1)continue;dot(x+cos(b)*R,y+sin(b)*R,2,f<.35?M.BONE:M.CORPSE)}}}
// ---------- dorso: 8 mutazioni ----------
const bk4=()=>LO===2&&C.back.length>4?C.back.slice(0,4):C.back;
const DORSO={
 aculei(g,v){const wv=(i)=>sin(T*1.5+i*1.1)*.05+spasm(i,3.3,.35)*.1*sin(T*40);
  if(v===1){const n=LO===2?9:LO?18:40;for(let k=0;k<n;k++){const u=k/(n-1)*2.999,i=u|0,f=u-i,A0=C.back[i],B0=C.back[i+1],j=hash(k,1,8),far=k%3===0,x=lerp(A0[0],B0[0],f)+(j-.5)*4*q,y=lerp(A0[1],B0[1],f)+j*5*q,a=lerp(A0[2],B0[2],f)+(hash(k,2,8)-.5)*.75+wv(k*.4)*1.5;spike(x,y,a,(20+hash(k,3,8)*17)*q*g,(LO===2?1.1:.95)*q,far?-7:3+j*6,-.1,k%2?M.BONE:M.CHITIN,k%2?BON:CHI,k,5)}if(LO<2)C.back.forEach(([x,y,a],i)=>{grp=1;AMP=.4;blob(x,y+2,3,7*q,4*q,a+PI/2,SKM,SKS,i);AMP=0;grp=0});return}
  if(v===2){bk4().forEach(([x,y,a],i)=>{const L=(27+i%2*9+(i===2?6:0))*q*g,a0=a-.1+wv(i);sock(x,y,a0,4.6*q*g,4);const n=nn(12);QN=n+1;let X=x,Y=y,A0=a0;for(let j=0;j<=n;j++){const u=j/n;QX[j]=X;QY[j]=Y;QZ[j]=6;QR[j]=4*q*g*(1-u*.93)*(1+.08*sin(j*2));A0-=.13;X+=cos(A0)*L/n*1.15;Y+=sin(A0)*L/n*1.15}strip(M.CHITIN,CHI,i);const ex=EX,ey=EY;if(LO<2)for(let k=1;k<5;k++){const j=min(n-1,round(k*n/5.5));spike(QX[j],QY[j],atan2(QY[j+1]-QY[j],QX[j+1]-QX[j])+1.9,6*q*g*(1-k*.13),1.3*q,7,.2,M.BONE,BON,k,3)}blob(ex,ey,7,1.1*q,1.5*q,0,M.ACID,SME);drool(ex,ey,7,9*q,i,M.ACID);glow(ex,ey,7*q,'150,220,40',.5*g);if(chance(.03,40+i))em('acid',ex,ey)});return}
  bk4().forEach(([x,y,a],i)=>{sock(x,y,a,4.2*q*g,2,{sin:0});for(let k=0;k<(LO===2?2:4);k++){const h=hash(i,k,9),far=k===3;spike(x+(k-1.3)*3.4*q,y+(far?1:2),a+(k-1.2)*.2+wv(i+k*.6),(19+h*17-(far?4:0))*q*g,(2.5-h*.6)*q,far?-9:4+k,-.14,k%2?M.CHITIN:M.BONE,k%2?CHI:BON,k+i,8)}})},
 camini(g,v){
  const pipe=(x,y,a,L,r,z,i,o={})=>{const pu=max(0,sin(T*1.8+i*1.6)),sw=sin(T*1.1+i)*.09,a0=a+sw,b1=hash(i,3,3)-.5,ex=x+cos(a0)*L,ey=y+sin(a0)*L;
   limb([[x-cos(a)*3,y-sin(a)*3,z,r*1.55],[x+cos(a+b1*.7)*L*.3,y+sin(a+b1*.7)*L*.3,z,r*(1.05+.2*max(0,sin(T*3+i)))],[x+cos(a-b1*.5)*L*.62,y+sin(a-b1*.5)*L*.62,z+.5,r*(.82+.2*max(0,sin(T*3+i-1)))],[ex-cos(a0)*r*.4,ey-sin(a0)*r*.4,z+1,r*(.95+.18*max(0,sin(T*3+i-2)))]],SKM,SKS,i,4,.3,i);wrap(r*.3,1.3,i*2+T*.3,SKS===FLE?M.MEMB:SKM,SKS,i+2);const A0=a0+.25;
   for(let k=0;k<(LO?1:3);k++){const u=.25+k*.25,X=lerp(x,ex,u),Y=lerp(y,ey,u);bez(X+sin(a)*r,Y-cos(a)*r,X-cos(a)*r*.4,Y+r*.4,X-sin(a)*r,Y+cos(a)*r,r*.17,r*.17,z,z,7);for(let j=0;j<QN;j++)QZ[j]=z+r*1.12*sin(j/(QN-1)*PI);strip(M.BONE,BON,k+i)}
   const RR=r*(1.32+pu*.2);if(LO<2)for(let k=0;k<7;k++){const s=(k-3)/3;spike(ex-sin(A0)*RR*s*.9,ey+cos(A0)*RR*s*.9,A0+s*.55+sin(T*2.4+k+i)*.13,r*(.75+.5*hash(k,i,5)),r*.27,z+r*(k%2?.7:-.4),s*.3,k%2?M.MEMB:SKM,SKS===FLE?FLE:SKS,k,4)}
   FLAT=.6;blob(ex,ey,z+r*.8,r*.62,RR,A0,o.rim||M.MEMB,o.rs||SKS,i);blob(ex+cos(A0)*r*.08,ey+sin(A0)*r*.08,z+r*1.15,r*.46,RR*.78,A0,M.BLACK,0);FLAT=1;blob(ex-cos(A0)*r*.16,ey-sin(A0)*r*.16+r*.1,z+r*1.3,r*.18,RR*.42*(.6+pu*.5),A0,M.SAIL,ACI,i);
   if(LO===0){for(let k=0;k<4;k++)tent(ex+sin(A0)*r*(k-1.5)*.7,ey-cos(A0)*r*(k-1.5)*.7,A0+(k-1.5)*.55,r*1.15,r*.16,.25,{z0:z+3,ph:k*2+i,n:6,wob:.8,mat:M.MEMB,sty:FLE});puff(ex,ey,A0,r,i,o.dust||M.SAIL)}if(pu>.45&&chance(.3,50+i)){em('spore',ex+(hash(T*60|0,i,2)-.5)*r,ey-1)}return pu};
  if(v===1){const n=LO===2?5:10;for(let k=0;k<n;k++){const u=k/(n-1)*2.95,i=u|0,f=u-i,A0=C.back[i],B0=C.back[i+1];pipe(lerp(A0[0],B0[0],f),lerp(A0[1],B0[1],f)+2,lerp(A0[2],B0[2],f)*.6-1.57*.4,(17+15*sin(k*1.9+1)**2)*q*g,2.1*q*g,k%2?-5:5,k,{})}return}
  if(v===2){for(const i of[0,2]){const[x,y,a]=C.back[i],B0=C.back[i+1],X=(x+B0[0])/2,Y=(y+B0[1])/2+2,a0=(a+B0[2])/2,R=(i?10.5:8.5)*q*g,pu=max(0,sin(T*1.5+i));const n=nn(9);QN=n+1;for(let j=0;j<=n;j++){const u=j/n;QX[j]=X+cos(a0)*R*(u*1.5-.4);QY[j]=Y+sin(a0)*R*(u*1.5-.4);QZ[j]=i?3:0;QR[j]=R*(1.15-.58*pow(u,.7))}CAP=0;strip(M.CHAR,CRU,101);CAP=1;const ex=EX,ey=EY;if(LO<2)for(let k=0;k<7;k++){const s=(k-3)/3;spike(ex-sin(a0)*R*.62*s-cos(a0)*3,ey+cos(a0)*R*.62*s-sin(a0)*3,a0+s*.45,(5+hash(k,i,4)*4)*q*g,1.6*q,3+R*.7*(1-abs(s)),0,M.CHAR,CLO,k,4)}FLAT=.6;blob(ex,ey,4,R*.28,R*.6,a0,M.GUM,GUT,2);blob(ex,ey,6,R*.2,R*.46*(1+pu*.12),a0,M.ACID,ACI,3);FLAT=1;glow(ex,ey-R*.5,R*2.6,'150,220,40',(.45+pu*.4)*g);if(LO===0){puff(ex,ey,a0,R*.7,i,M.SAIL);puff(ex,ey,a0,R*.8,i+3,M.ACID)}if(chance(.12+pu*.25,60+i))em('spore',ex+(hash(T*60|0,i,2)-.5)*R,ey-2);cord(X+R,Y+3,X+R*1.6,Y+10,3,1,6,8,M.ACID,ACI,i)}return}
  bk4().forEach(([x,y,a],i)=>{sock(x,y,a,5.2*q*g,i%2?-2:4,{sin:0});pipe(x,y,a*.75-1.57*.25,(16+(i%3)*6)*q*g,4.1*q*g,i%2?-3:5,i)})},
 ali(g,v){const[sx,sy0]=C.back[2],sy=sy0+3,fl=(W!=null?sin(T*9)*.32:sin(T*1.5)*.12)+HI*.25*sin(T*12),sc=(q>1.2?.8:1)*q*g*(C.id==='infiltra'?1.12:1);
  if(v===1){const bz=sin(T*47)*.13+sin(T*31)*.06;for(const far of[1,0])for(const[a,L,w]of[[-2.05,56,.36],[-2.65,46,.32]]){const b=a+(far?.34:0)+bz*(far?-1:1)+fl*.4;fan(sx+(a<-2.3?-5:0),sy,[[b-w,L*.78*sc,.6*q],[b-w*.35,L*sc,1.3*q],[b+w*.45,L*.93*sc,.9*q],[b+w,L*.66*sc,.5*q]],far?-22:-7,M.GLASS,WNG,101,.1,{bone:M.CHITIN,bs:CHI,arc:.09})}sock(sx,sy,-2.2,5.5*q*g,3);sock(sx-7*q,sy+1,-2.6,4.2*q*g,3,{sin:0});return}
  if(v===2){for(const far of[1,0]){const b0=-2.05+(far?.36:0)+fl,L=60*sc,z=far?-22:-5,n=nn(9);const px=[],py=[];bez(sx,sy,sx+cos(b0+.5)*L*.55,sy+sin(b0+.5)*L*.62,sx+cos(b0)*L,sy+sin(b0)*L*.92,3.2*q*g,1.5*q,z+2,z+3,n);const m=QN;for(let i=0;i<m;i++){px.push(QX[i]);py.push(QY[i])}strip(M.BONE,BON,far+1);spike(EX,EY,EA+.6,9*q*g,1.5*q,z+3,.4);if(LO<2)for(let k=0;k<9;k++){const j=min(m-1,1+k*(m-2)/8|0),u=j/(m-1),X=px[j],Y=py[j],len=(15+20*sin(u*2.6+.3))*sc;tent(X,Y,2.35-u*.75+(far?.1:0),len,1.6*q,.35,{mat:k%3===1?M.BONE:M.MEMB,sty:k%3===1?BON:FLE,z0:z+1,z1:z+(k%2?3:-1),ph:k*1.3+far*2,wob:k%3===1?.18:.7,spd:2.1,n:9,sd:k});if(k%3!==1&&LO===0)tent(X+1,Y,2.5-u*.7,len*.62,.9*q,.3,{mat:M.ORGAN,sty:VIS,z0:z+2,ph:k*3+far,wob:.9,n:7,sd:k})}else fan(sx,sy,[[b0,L,2],[b0-.5,L*.7,1]],z,M.MEMB,WNG,2,.4)}sock(sx,sy,-1.9,6*q*g,3);return}
  for(const far of[1,0]){const b=-2.0+(far?.4:0)+fl,z=far?-24:-6;fan(sx,sy,[[b,58*sc,2.9*q],[b-.4*g,57*sc,1.5*q],[b-.78*g,50*sc,1.3*q],[b-1.12*g,41*sc,1.1*q],[b-1.4*g,27*sc,1*q]],z,far?M.GUM:M.MEMB,WNG,far?102:3,.27,{bone:SKM===M.FLESH?M.FLESH:SKM,bs:SKS,claw:1,arc:.2,flop:.12});if(LO===0){spike(sx+cos(b+.12)*34*sc,sy+sin(b+.12)*34*sc,b+.5,9*q*g,1.4*q,z+4,.3)}}sock(sx,sy,-2.1,6*q*g,3)},
 guscio(g,v){const b0=C.back[0],b3=C.back[3];
  if(v===1){const cx=(C.back[1][0]+C.back[2][0])/2-2*q,cy=(C.back[1][1]+C.back[2][1])/2-7*q*g,n=nn(44,22,14),R=17*q*g,wb=sin(T*1.6)*.02;grp=1;AMP=.3;blob(cx,cy+12*q,2,16*q,7*q,.05,SKM,SKS,3);AMP=0;grp=0;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,a=.75-(1-u)*TAU*2.1+wb,r=R*pow(u,1.35)*.98+.4;QX[i]=cx+cos(a)*r*1.08;QY[i]=cy+sin(a)*r;QZ[i]=9*q-(u*u)*8*q;QR[i]=(.9*q+R*.56*pow(u,1.25))*(1+.07*sin(i*1.7))}strip(M.CHITIN,SHL,2);const ex=EX,ey=EY,r=QR[n];blob(ex+r*.5,ey+r*.3,4*q,r*.6,r*.98,.75,M.GUM,GUT,2);if(LO<2){for(let k=0;k<5;k++)tent(ex+r*.6,ey+r*(.7-k*.35),.8-k*.35,r*(1.3+.4*(k%2)),1.7*q,.4,{z0:6*q,z1:9*q,ph:k*1.8,wob:.7,n:9,sd:k});eye(ex+r*.75,ey-r*.05,7*q,2.2*q*g,LOOK,{ph:3});for(let i=4;i<n;i+=(LO?6:4)){const u=i/n,a=.75-(1-u)*TAU*2.1,r2=R*pow(u,1.35)+R*.52*pow(u,1.25);if(u>.52)spike(cx+cos(a)*r2*1.08,cy+sin(a)*r2,a,5.5*q*g*u,1.5*q*u,1,.1,M.BONE,BON,i,3)}}return}
  const n=LO===2?3:LO?4:6;
  if(v===2){const cx=(b0[0]+b3[0])/2,cy=min(C.back[1][1],C.back[2][1])+9*q,W2=(b3[0]-b0[0])*.62+5*q;CUT=.3;AMP=.1;blob(cx,cy,3*q,W2,21*q*g,atan2(b3[1]-b0[1],b3[0]-b0[0])*.6,M.CHITIN,PLA,103);CUT=2;AMP=0;for(let k=0;k<(LO===2?4:9);k++){const u=(k+.5)/(LO===2?4:9),a=-PI+u*PI,x=cx+cos(a)*W2*.72,y=cy+sin(a)*15*q*g+(k%2)*5*q;spike(x,y,a*.8-.32,(11+k%3*4)*q*g,2.6*q,12*q*(1-abs(u-.5)),.05,M.BONE,BON,k,5)}if(LO<2)for(let k=0;k<4;k++){const u=.17+k*.22,a=-PI+u*PI,x=cx+cos(a)*W2*.5,y=cy+sin(a)*8*q*g+1*q,p=max(0,sin(T*1.4+k*1.7));FLAT=.4;blob(x,y,19*q,3.4*q*g,2.9*q*g,a,M.BONE,BLA,k);blob(x,y,20.5*q,2.1*q*g*(1+p*.2),1.8*q*g*(1+p*.2),a,M.BLACK,0);FLAT=1;if(p>.8)glow(x,y,8*q,'255,120,40',.5);if(p>.6&&chance(.2,70+k))em('steam',x,y)}cord(cx-W2*.8,cy+4*q,cx+W2*.8,cy+3*q,6*q,1.3*q,13*q,13*q,M.MEMB,FLE,3);return}
  for(let i=0;i<n;i++){const u=i/(n-1),j=u*2.999,k=j|0,A0=C.back[k],B0=C.back[k+1],x=lerp(A0[0],B0[0],j-k),y=lerp(A0[1],B0[1],j-k),lift=sin(T*1.6-i*.7)*.05,a=lerp(-.62,.42,u)+lift,z=5*q+(n-i)*1.6;
   CUT=.42;AMP=.08;blob(x+2*q,y+8*q,z-6*q,13*q*g,15.5*q*g*(1-abs(u-.5)*.35),a,M.CHITIN,SHL,1);AMP=0;CUT=2;const h=15.5*q*g*(1-abs(u-.5)*.35);bez(x+2*q-12*q*g,y+13*q,x+2*q,y+15*q+2,x+2*q+12*q*g,y+12*q,1.3*q,1*q,z+5*q,z+5*q,7);strip(M.BONE,BLA,i);spike(x+2*q+sin(a)*h*.75,y+8*q-cos(a)*h*.82,a-1.9,8*q*g,2.4*q,z+2*q,-.15,M.CHITIN,CHI,i);if(LO===0)for(let m=0;m<3;m++){const X=x-6*q+m*6*q,Y=y+3*q+hash(i,m,2)*5*q;FLAT=.6;blob(X,Y,z+5*q,1.7*q,1.4*q,0,M.BONE,BLA,m);blob(X,Y,z+6.4*q,.8*q,.7*q,0,M.BLACK,0);FLAT=1}}
  if(LO===0)for(let i=0;i<6;i++){const u=i/5;tent(lerp(b0[0],b3[0],u)-2,lerp(b0[1],b3[1],u)+18*q,1.5+(i-2)*.12,8*q,1.1*q,.3,{z0:16*q,ph:i*2,n:7,sd:i})}},
 cristalli(g,v){
  const crys=(X,Y,a,L,w,z,sd,fl=0)=>{const c=cos(a),s=sin(a),tx=X+c*L,ty=Y+s*L,sx=X+c*L*.68,sy=Y+s*L*.68,P1=[X-s*w,Y+c*w],P2=[X+s*w,Y-c*w],m1=[sx-s*w*.92,sy+c*w*.92],m2=[sx+s*w*.92,sy-c*w*.92],mx=X+s*w*.18,my=Y-c*w*.18,rx=sx+s*w*.18,ry=sy-c*w*.18,u0=fl?.2:0,T3=(p,pu,r,ru,o,ou,nx,ny)=>utri(p[0],p[1],z,pu,sd,r[0],r[1],z,ru,sd+.5,o[0],o[1],z,ou,sd+1,nx,ny,M.RAD,CRY,sd);
   const M0=[mx,my],MR=[rx,ry],TP=[tx,ty];T3(P1,u0,M0,u0,m1,.68,-.72,-.5);T3(M0,u0,MR,.68,m1,.68,-.62,-.42);T3(P2,u0,M0,u0,m2,.68,.85,.1);T3(M0,u0,MR,.68,m2,.68,.9,.2);T3(m1,.68,MR,.68,TP,1,-.35,-.55);T3(m2,.68,MR,.68,TP,1,.8,-.25);
   if(fl){const B1=[X-c*L*.25,Y-s*L*.25];T3(P1,.2,M0,.2,B1,.1,-.6,.3);T3(P2,.2,M0,.2,B1,.1,.8,.5)}glow(X+c*L*.55,Y+s*L*.55,L*.95,'150,80,255',.34*g*(1+.35*sin(T*2.4+sd)))};
  if(v===1){const[x1,y1]=C.back[1],[x2,y2]=C.back[2],x=(x1+x2)/2,y=(y1+y2)/2+6*q,p=sin(T*1.3)*.015;crys(x,y,-1.82+p,58*q*g*(q>1.2?.85:1),10*q*g,5,1);crys(x-9*q,y+1,-2.35-p,30*q*g,5.5*q*g,8,2);crys(x+10*q,y+1,-1.25,25*q*g,4.8*q*g,8,3);crys(x+2*q,y+3,-1.5,19*q*g,4*q*g,14,4);sock(x,y+2,-1.75,8*q*g,4);if(LO===0)for(let k=0;k<4;k++)cord(x+(k-1.5)*6*q,y+6*q,x-3*q+(k-1.5)*2*q,y-(12+k*3)*q,-2,1.1*q,16,13,M.MEMB,FLE,k);if(chance(.1,80))em('rad',x,y-30*q);return}
  if(v===2){bk4().forEach(([x,y,a],i)=>{sock(x,y,a,3.4*q*g,3,{sin:0});for(let k=0;k<(LO===2?3:6);k++)crys(x+(k-2.5)*1.9*q,y+2,a+(k-2.5)*.24+sin(T*1.7+k)*.02,(13+hash(i,k,4)*15)*q*g,1.5*q*g,k%2?6:-4,k+i)});const n=LO===2?3:7;for(let k=0;k<n;k++){const a=T*.55+k*TAU/n,cx=C.back[2][0]-3,cy=C.back[2][1]-15*q,z=sin(a)*24;crys(cx+cos(a)*36*q*g,cy+sin(a)*6*q-sin(T*2+k)*2.5,-1.57+sin(T*.9+k)*.6,9*q*g,2.3*q*g,z,k,1)}if(chance(.15,81))em('rad',C.back[2][0]+(hash(T*60|0,1,1)-.5)*60*q,C.back[2][1]-15*q);return}
  bk4().forEach(([x,y,a],i)=>{const big=i===1||i===2?1.3:1;sock(x,y,a,5*q*g,4,{sin:0});crys(x-3*q,y+4,a-.18,(17+hash(i,1,4)*12)*q*g*big,4*q*g,3,i);crys(x+4*q,y+4,a+.22,(12+hash(i,2,4)*12)*q*g*big,3.3*q*g,8,i+5);crys(x+1*q,y+4,a+.02,(9+hash(i,3,4)*8)*q*g,2.6*q*g,13,i+9);if(LO===0)crys(x+7*q,y+3,a+.55,8*q*g,1.8*q*g,-4,i+12)});if(chance(.08,82))em('rad',C.back[1][0]+hash(T*60|0,1,1)*30*q,C.back[1][1]-14*q)},
 mortaio(g,v){const[x0,y0]=C.back[1],[x1,y1]=C.back[2],x=(x0+x1)/2,y=(y0+y1)/2+4*q;
  const gun=(x,y,a,L,r,per,ph,o={})=>{const c=(T/per+ph)%1,fire=c<.09?1-c/.09:0,ld=clamp((c-.45)/.5),rec=fire*5*q,sx=x-cos(a)*rec,sy=y-sin(a)*rec,n=nn(14);QN=n+1;for(let i=0;i<=n;i++){const u=i/n,b=max(0,1-abs(u-ld*.92)*6)*(c>.45?.34:0);QX[i]=sx+cos(a)*L*u+sin(u*3-T*2)*.4;QY[i]=sy+sin(a)*L*u;QZ[i]=(o.z??5)+u*2;QR[i]=r*(1.28-.42*sin(min(1,u*1.25)*PI*.5)+b+(u>.9?.16:0)+fire*.1)}CAP=0;strip(SKM,SKS,3);CAP=1;const X=EX,Y=EY,zz=(o.z??5);
   if(LO<2)for(let k=0;k<3;k++){const u=.28+k*.24,cx=sx+cos(a)*L*u,cy=sy+sin(a)*L*u,w=r*(1.18-u*.18);bez(cx+sin(a)*w,cy-cos(a)*w,cx-cos(a)*r*.5,cy-sin(a)*r*.5+r*.25,cx-sin(a)*w,cy+cos(a)*w,r*.21,r*.21,zz+r*.55,zz+r*.55,8);for(let j=0;j<QN;j++)QZ[j]=zz+r*(.2+.95*sin(j/(QN-1)*PI));strip(M.BONE,BLA,k+1)}
   FLAT=.7;AMP=.08;const lip=1+.12*sin(T*2.2+ph*9)+fire*.35;blob(X,Y,zz+r*.95,r*.56,r*1.24*lip,a+.12,M.MEMB,SKS,2);AMP=0;blob(X+cos(a)*r*.2,Y+sin(a)*r*.2,zz+r*1.45,r*.42,r*.94*lip,a+.12,o.hot?M.FIRE:M.BLACK,o.hot?LAM:0,3);FLAT=1;if(LO===0)for(let k=0;k<6;k++){const s=(k-2.5)/2.5;spike(X-sin(a)*r*s*1.02,Y+cos(a)*r*s*1.02,a-s*.35*(c>.4&&c<.98?1:-1.2),r*.62,r*.17,zz+r*1.35,0,M.BONE,BON,k,3)}
   if(o.hot)glow(X,Y,r*3.2,'255,110,30',(.55+.25*sin(T*3)+fire)*g);if(fire>0){glow(X+cos(a)*r,Y+sin(a)*r,r*4,o.hot?'255,140,40':'190,220,80',fire);if(chance(.8,90+ph*10))em(o.hot?'ember':'spore',X,Y);puff(X,Y,a,r*1.3,1,o.hot?M.FIRE:M.SAIL)}
   const fly=(c-.04)*per;if(fly>0&&fly<.55&&LO<2){const d=fly*150*q;AMP=.15;blob(X+cos(a)*d*.55,Y+sin(a)*d*.55+fly*fly*60,zz+3,r*.42,r*.42,T*9,o.hot?M.FIRE:M.ORGAN,o.hot?LAM:STO,1);AMP=0}};
  sock(x,y,-1.2,9*q*g,2);
  if(v===1){gun(x-9*q,y,-1.75,25*q*g,4.6*q*g,2.6,0,{z:0});gun(x+8*q,y+1,-.85,25*q*g,4.6*q*g,2.6,.66,{z:2});gun(x,y,-1.28,31*q*g,5.2*q*g,2.6,.33,{z:8})}
  else if(v===2){AMP=.1;blob(x-6*q,y-3*q,7,11*q*g*(1+.05*sin(T*2)),9.5*q*g,-.3,M.EYE,STO,2);AMP=0;glow(x-6*q,y-3*q,16*q,'255,120,30',.4*g);gun(x+4*q,y-3*q,-1.05,21*q*g,9.6*q*g,3.4,.2,{z:6,hot:1})}
  else gun(x,y,-1.12,38*q*g,8*q*g,3.2,.1,{z:5});
  if(LO<2)for(let k=0;k<(LO?3:6);k++){const s=k%2?1:-1;cord(x+s*(13+k)*q,y+(4+k%3*2)*q,x+(5+k*1.4)*q*(s>0?1:.2),y-(8+k*2.6)*q*g,-1,1.2*q,10,13,k%3?M.MEMB:SKM,k%3?FLE:SKS,k)}},
 vela(g,v){const n=LO===2?4:7,cl=(.5+.5*sin(T*.8))*.14,bx=u=>{const j=u*2.999,k=j|0,A0=C.back[k],B0=C.back[k+1];return[lerp(A0[0],B0[0],j-k),lerp(A0[1],B0[1],j-k),lerp(A0[2],B0[2],j-k)]};
  if(v===1){const m=LO===2?4:8;for(let i=0;i<m;i++){const u=(i+.5)/m,[x,y,a]=bx(u),far=i%2,L=(30+15*sin(u*PI)+(far?5:0))*q*g,a0=a+(u-.5)*.6+(far?.12:-.1)+sin(T*1.1+i*1.3)*.09,w=.33+.09*sin(T*.9+i),z=far?-9:4+i;fan(x,y+3,[[a0-w,L*.72,.5*q],[a0-w*.45,L*.95,.4*q],[a0,L*1.03,1.2*q],[a0+w*.45,L*.95,.4*q],[a0+w,L*.72,.5*q]],z,M.SAIL,SAI,i,.05,{bone:M.SAIL,bs:SAI,arc:.12+.05*sin(T+i),noBone:1});bez(x,y+3,x+cos(a0)*L*.5+sin(a0)*L*.13,y+sin(a0)*L*.5-cos(a0)*L*.13,x+cos(a0)*L,y+3+sin(a0)*L,1.5*q,.5,z+1.4,z+1.4,8);strip(SKM,SKS,i);if(LO<2){grp=1;blob(x,y+2,z-1,3.6*q,3*q,a0,SKM,SKS,2);grp=0}}return}
  const layer=(z,mul,off,mat,sty,sd,hole)=>{const rays=[],n2=n,ns=nn(8,4,2),prev=[];for(let i=0;i<n2;i++){const u=i/(n2-1),[x,y,a]=bx(u),L=(15+33*pow(sin((u*.86+.1)*PI),.8))*q*g*mul,a0=lerp(a,-1.65,.5)+(u-.5)*.75+off+sin(T*1.2-i*.6)*(.05+cl*.3),ex=x+cos(a0)*L,ey=y+3+sin(a0)*L;bez(x,y+4,x+cos(a0+.2)*L*.5,y+3+sin(a0+.2)*L*.5,ex,ey,1.9*q*g,.5*q,z+1.5,z+1.5,ns);const X=Array.from(QX.subarray(0,QN)),Y=Array.from(QY.subarray(0,QN));strip(sd===102?M.CHITIN:M.BONE,sd===102?CHI:BON,i);if(LO===0)spike(EX,EY,EA,4*q*g,.7*q,z+1.5);if(prev.length)for(let j=0;j<X.length-1;j++){const w0=j/(X.length-1),w1=(j+1)/(X.length-1),s=i%2?1:-1,nx=.2*s+sin(T*1.6+i)*.14,ny=-.35;utri(prev[0][j],prev[1][j],z,w0,i-1,X[j],Y[j],z,w0,i-.001,prev[0][j+1],prev[1][j+1],z,w1,i-1,nx,ny,mat,sty,sd,hole);utri(X[j],Y[j],z,w0,i-.001,X[j+1],Y[j+1],z,w1,i-.001,prev[0][j+1],prev[1][j+1],z,w1,i-1,nx,ny,mat,sty,sd,hole)}prev[0]=X;prev[1]=Y}};
  if(v===2){layer(-12,.92,-.22,M.GUM,SAI,102,.3);layer(2,1.05,.06,M.GUM,SAI,102,.34);glow(C.back[1][0]+8*q,C.back[1][1]-20*q,30*q,'255,170,60',.3*g)}else layer(0,1.08,0,M.SAIL,SAI,1,.16);if(LO<2)C.back.forEach(([x,y,a],i)=>{grp=1;AMP=.4;blob(x,y+3,2,8*q,4.4*q,a+PI/2,SKM,SKS,i);AMP=0;grp=0})},
 favo(g,v){const[x1,y1]=C.back[1],[x2,y2]=C.back[2],cx=(x1+x2)/2,cy=(y1+y2)/2,fl=(ox,oy,rx,ry,n,big)=>{n=LO===2?3:LO?n>>1:n;for(let k=0;k<n;k++){const sp=1.7+hash(k,1,9)*2.2,a=T*sp*(k%2?1:-1)+k*2.4,x=ox+cos(a)*rx*(.7+.4*sin(T*1.3+k))+sin(T*7+k*3)*1.4,y=oy+sin(a*1.3+k)*ry+cos(T*8+k)*1.2,z=sin(a)*30;dot(x,y,z,M.BLACK,big?2:1,big?2:1);if((T*30+k|0)&1)dot(x+(big?-1:0),y-1.2/ps,z,M.GLASS,big?2:1,1);if(big)dot(x-1.6/ps,y+1/ps,z,M.EYE)}if(chance(.04,95))em('fly',ox,oy)};
  if(v===1){[[-15,-21,8.5,11],[3,-29,10,14],[18,-17,7,9]].forEach(([dx,dy,rx,ry],i)=>{const s=sin(T*1.1+i*1.8)*1.8,X=cx+dx*q*g+s,Y=cy+dy*q*g,z=i===1?7:-3;limb([[cx+dx*.35*q,cy+3,2,3*q],[cx+dx*.9*q,cy-(12)*q*g,z-4,2.2*q],[X+3*q,Y-ry*q*g*1.05,z-2,1.8*q],[X,Y-ry*q*g*.7,z,1.6*q]],SKM,SKS,i,3);AMP=.1;const R=rx*q*g,H2=ry*q*g;const n=nn(8);QN=n+1;for(let j=0;j<=n;j++){const u=j/n;QX[j]=X+s*.4*u;QY[j]=Y-H2*.8+u*H2*1.7;QZ[j]=z;QR[j]=R*(.35+.72*sin(min(1,u*1.12+.08)*PI*.86))}strip(M.CORPSE,PAP,i*2+1);AMP=0;FLAT=.5;blob(X+R*.15,Y+H2*.45,z+R*.95,R*.3,R*.27,0,M.BLACK,0);FLAT=1;if(LO===0)for(let k=0;k<4;k++)cord(X-R*.6+k*R*.4,Y-H2*.75,X-R*.5+k*R*.35,Y-H2*.1,1,.8,z+R*.8,z+R,M.MEMB,FLE,k)});fl(cx,cy-24*q,34*q,20*q,16,1);return}
  const R=(v===2?18:20)*q*g,H2=(v===2?15:17.5)*q*g,cY=cy-4*q*g;grp=1;AMP=.2;blob(cx,cY+4*q,0,R*1.2,H2*.95,.02,SKM,SKS,2);grp=0;AMP=.13;blob(cx,cY,5*q,R*1.02,H2*(1+.02*sin(T*2)),-.05,M.EYE,COM,v===2?102:1);AMP=0;if(LO<2){for(let k=0;k<8;k++){const a=-3.3+k*.52;cord(cx+cos(a)*R*1.12,cY+sin(a)*H2*1.02+2,cx+cos(a+.2)*R*.62,cY+sin(a+.2)*H2*.55,0,1.7*q,5*q,5*q+H2*.72,SKM===M.FLESH?M.MEMB:SKM,SKS,k)}for(let k=0;k<4;k++)drool(cx-R*.6+k*R*.42,cY+H2*.55,5*q+H2*.75,(9+k*3)*q,k,M.EYE)}
  if(v===2){glow(cx,cY,R*1.7,'255,180,60',.4*g);const n=LO===2?3:7;for(let k=0;k<n;k++){const a=-2.9+k*(LO===2?1:.43),r0=.45+.3*(k%2),x=cx+cos(a)*R*r0,y=cY+sin(a)*H2*r0;tent(x,y,a+sin(T*1.3+k)*.3,(9+k%3*4)*q*g,2.2*q,1.7*q,{mat:M.EGG,sty:VIS,z0:5*q+H2*.75,z1:5*q+H2,ph:k*2,wob:.8,n:9,sd:k,per:.22});blob(EX,EY,6*q+H2,1.9*q,1.8*q,0,M.CHITIN,CHI,k);dot(EX+.5,EY,40,M.BLACK)}fl(cx,cY-10*q,27*q,17*q,8,0)}else fl(cx,cY-12*q,33*q,20*q,26,0)}
};
// pulviscolo che esce a sbuffi dalle aperture
function puff(x,y,a,r,sd,mat){if(LO||meas)return;for(let k=0;k<12;k++){const c=(T*.55+k/12+sd*.13)%1,o=hash(k,floor(T*.55+k/12+sd*.13),sd)-.5,d=c*r*6;if(hash(k,T*9|0,3)<c*.8)continue;dot(x+cos(a)*d-sin(a)*o*r*(1+c*3.4)+sin(T*2+k+c*5)*r*.5*c,y+sin(a)*d+cos(a)*o*r*(1+c*3),k%3*4-3,mat)}}
const round=Math.round;
// ---------- arti: 8 mutazioni ----------
const far01=[1,0];
// braccio carnoso dall'attacco del corpo al gomito/polso
function upper(ex,ey,z,r0,r1,far,o={}){const[ax,ay]=C.arm,x=ax-(far?2:4)*q,y=ay+(far?-2:4)*q,mx=lerp(x,ex,.5)+(o.bx??1)*q,my=lerp(y,ey,.5)+(o.by??6)*q;grp=far?2:1;limb([[x,y,z*.35,r0*1.5],[lerp(x,mx,.6),lerp(y,my,.6),z*.7,r0*1.1],[mx,my,z,r0],[ex,ey,z,r1]],SKM,SKS,far+2,4,.3,far*2);if(LO<2){wrap(r0*.4,1.4,T*.4+far,SKS===FLE?M.MEMB:SKM,SKS,far+4);if(LO===0&&!far){wrap(r0*.26,-2,T*-.3,SKS===FLE?M.ORGAN:SKM,SKS===FLE?VIS:SKS,3);grp=0;for(let k=0;k<3;k++)cord(x-3*q+k*2.4*q,y-r0*1.2+k*q,ex-r1+k,ey-r1*.6+k*r1*.6,1,max(.5,.45*q),z+r0,z+r1,M.MEMB,FLE,k)}}grp=0;return[mx,my]}
const cuff=(x,y,a,r,z,mat,sty,sd)=>{if(LO===2)return;for(let k=0;k<5;k++){const s=(k-2)/2;spike(x-sin(a)*r*s,y+cos(a)*r*s,a+s*.35+sin(T*2+k)*.08,r*1.5,r*.32,z+r*(1-abs(s))*.9,0,SKM===M.FLESH?M.MEMB:SKM,SKS,k,4)}};
const ARTI={
 falci:{arms(g,v){const hitA=f=>HI*sin(T*11+f*2)*.6;
  const blade=(x,y,a,L,r,z,mat,sty,sd,o={})=>{const n=nn(16,9,6);QN=n+1;let X=x,Y=y,A0=a;for(let i=0;i<=n;i++){const u=i/n;QX[i]=X;QY[i]=Y;QZ[i]=z+1;QR[i]=r*(u<.12?.75+u*2:1.0-pow((u-.12)/.88,1.7))*(1+(o.nick?.16*sin(i*2.6):0))+.15;A0+=(o.curl??1.5)/n*(.55+u*.9);X+=cos(A0)*L/n;Y+=sin(A0)*L/n}strip(mat,sty,sd);
   if(o.teeth&&LO<2)for(let i=2;i<n-1;i+=1){const an=atan2(QY[i+1]-QY[i],QX[i+1]-QX[i]);spike(QX[i]-sin(an)*QR[i]*.7,QY[i]+cos(an)*QR[i]*.7,an+1.25,r*(1.15-.6*i/n),r*.34,z+2,.15,M.BONE,BON,i,3)}
   if(LO===0){for(let k=0;k<4;k++){const i=k+1;cord(x-r+k,y-r*.5+k*r*.4,QX[i+2],QY[i+2],0,.6*q,z+r*.8,z+r*.7,M.MEMB,FLE,k)}drool(EX,EY,z+1,6*q,sd,M.HEART)}};
  if(v===1){for(const far of far01)for(const lo of[0,1]){const sw=sin(T*1.8+far*1.4+lo)*.14+hitA(far+lo),z=far?-15:17+lo*3,ex=C.arm[0]+(16-lo*7+far*4)*q,ey=C.arm[1]+(far?-11+lo*13:3+lo*12)*q;upper(ex,ey,z,3.4*q,2.5*q,far,{by:5+lo*3});cuff(ex,ey,-.4+sw,3*q,z,0,0);blade(ex,ey,(far?-.75:-.45)+lo*.5+sw,30*q*g,3.1*q*g,z,M.BONE,BLA,far+lo*2,{curl:1.9})}return}
  for(const far of far01){const sw=sin(T*1.8+far*1.4)*.12+hitA(far),z=far?-15:19,ex=C.arm[0]+(15+far*6)*q,ey=C.arm[1]+(far?-8:11)*q;upper(ex,ey,z,4.7*q,3.4*q,far,{by:9});const a0=far?-.8:-.42;cuff(ex,ey,a0+.2+sw,4.4*q,z,0,0);if(v===2)blade(ex,ey,a0+sw,50*q*g,4.6*q*g,z,M.CHITIN,CHI,101,{curl:1.75,teeth:1});else{blade(ex,ey,a0-.08+sw,47*q*g,5*q*g,z,M.BONE,BLA,far+1,{curl:2.7,nick:1});spike(ex-2*q,ey-3*q,-2.2+sw,9*q*g,2.2*q,z,.2,M.BONE,BON,far)}}}},
 tentacoli:{arms(g,v){const n=LO===2?3:v===2?4:6;for(let i=0;i<n;i++){const far=i%2,back=i%3===2,L0=C.legs[0],sx=back?L0.x+2:C.arm[0]-(i>2?9:2)*q,sy=back?L0.y-4*q:C.arm[1]+(i%3-1)*5*q+2*q,dir=back?PI:0,s=sin(T*.8+i*1.7),L=(52+i%3*10)*q*g*(C.id==='infiltra'?1.1:1)*(back?.8:1),r=(v===2?5:4.6)*q,z=far?-15:19,a=dir+(back?1:-1)*(.75-(i%3)*.5+s*.13-(back||far?0:.62))+HI*sin(T*8+i)*.4;
   grp=far?2:1;const sp=spasm(i*3,3.1,.25);const m=nn(18,10,6);QN=m+1;let X=sx,Y=sy;for(let k=0;k<=m;k++){const u=k/m,an=a+(back?-1:1)*(1.75*u-1.9*u*u*u*(i%2?1.3:.2))+sin(u*4.6-T*1.7+i*2)*.5*u+sin(u*9-T*2.9+i)*.22*u+sp*sin(u*8-T*26)*.5*u;QX[k]=X;QY[k]=Y;QZ[k]=lerp(far?-4:4,z,min(1,u*3));QR[k]=(r*(1.25-u*1.05))*(1+.1*sin(u*13-T*3.4+i))+.3;X+=cos(an)*L/m;Y+=sin(an)*L/m}
   const px=Array.from(QX.subarray(0,m+1)),py=Array.from(QY.subarray(0,m+1));strip(SKM,SKS===FLE||SKS===PUS?SUK:SKS,i);grp=0;const ex=EX,ey=EY,ea=EA;if(LO<2&&v!==1&&SKS!==FLE&&SKS!==PUS)for(let k=2;k<m-1;k++){const an=atan2(py[k+1]-py[k],px[k+1]-px[k]);blob(px[k]-sin(an)*r*.3,py[k]+cos(an)*r*.55*(1-k/m*.7),z+r*.6,r*.3*(1.2-k/m),r*.26*(1.2-k/m),0,M.EGG,CLO,k)}
   if(v===1&&LO<2)for(let k=2;k<m;k++){const an=atan2(py[k]-py[k-1],px[k]-px[k-1]),d=k%2?1:-1;spike(px[k],py[k],an+d*(1.1+.2*sin(T*2+k)),(8.5-k*.3)*q*g,1.5*q*(1.2-k/m*.6),z+r*.3,d*.25,M.BONE,BON,k,4)}
   else if(v===2){const o=.45+.4*sin(T*2.4+i*1.7)+HI*.4,R=4.2*q*g;AMP=.15;blob(ex,ey,z,R*1.1,R,ea,SKM,SKS,2);AMP=0;for(let k=0;k<4;k++){const b=ea+(k-1.5)*(.35+o*.5),x2=ex+cos(b)*R*2.3,y2=ey+sin(b)*R*2.3;bez(ex,ey,ex+cos(b+(k-1.5)*.35)*R*1.5,ey+sin(b+(k-1.5)*.35)*R*1.5,x2,y2,R*.42,R*.1,z+1,z+2,6);strip(k%2?M.MEMB:SKM,SKS,k);if(LO===0)for(let w=1;w<4;w++)spike(lerp(ex,x2,w*.28),lerp(ey,y2,w*.28),b+(k<2?1.3:-1.3),R*.5,R*.13,z+3,0,M.BONE,BON,w,3)}blob(ex+cos(ea)*R*.5,ey+sin(ea)*R*.5,z+R*.7,R*.6,R*.65,ea,M.GUM,GUT,1);blob(ex+cos(ea)*R*.7,ey+sin(ea)*R*.7,z+R*1.2,R*.3,R*.34,0,M.BLACK,0)}
   if(LO===0&&v===0){splay(ex,ey,ea,7*q,1*q,3,z,{fan:1.4,ph:i*2,claw:0})}}}},
 ragno:{legs(g,v){const n=LO===2?6:8,L=C.legs,a0=C.id==='regina'?{x:-50,y:-26,f:-58,gy:0}:L[0],b0=L[L.length-1];for(let i=0;i<n;i++){const u=i/(n-1),far=i%2,hx_=lerp(a0.x,b0.x,u),hy_=lerp(a0.y,b0.y,u)-2,ph=(W??0)+i*PI*.77;let fx=lerp(a0.f*1.45,b0.f*1.4,u)+(far?6:-2),fy=(far?-3:0)+(C.air?lerp(a0.gy,b0.gy,u):0);if(C.air){fx=lerp(a0.x-22,b0.x+14,u);fy=hy_+42+sin(T*1.3+i)*4}if(W!=null){fx+=cos(ph)*10*q;fy-=max(0,sin(ph))*9*q}else{const c=(T*.31+i*.23)%1;if(c<.1)fy-=sin(c/.1*PI)*7}
    const r=(v===1?1.7:v===2?3.7:2.8)*q,up=(v===1?1.65:1.3),kx=lerp(hx_,fx,.5)+(fx-hx_)*.16,ky=hy_-(16+10*sin(u*PI)+(far?5:0))*q*g*up*.8,z=far?-16:14,ax=lerp(kx,fx,.72)+(fx-hx_)*.1,ay=lerp(ky,fy,.62);
    if(LO<2){grp=1;AMP=.25;blob(hx_,hy_,far?-4:8,r*2,r*1.7,0,SKM,SKS,3);AMP=0;grp=0}
    const mt=M.CHITIN,ds=v===2?101:i;bez(hx_,hy_,lerp(hx_,kx,.4),lerp(hy_,ky,.85),kx,ky,r*.95,r*.8,z*.6,z,8);for(let j=0;j<QN;j++)QR[j]*=1+.2*sin(j/(QN-1)*PI);strip(mt,CHI,ds);blob(kx,ky,z+.5,r*1.15,r*1.05,0,mt,CHI,ds);bez(kx,ky,lerp(kx,ax,.5)+(fx>hx_?2:-2),lerp(ky,ay,.4),ax,ay,r*.85,r*.6,z,z+1,7);strip(mt,CHI,ds+1>250?1:ds);blob(ax,ay,z+1,r*.78,r*.72,0,mt,CHI,ds);
    if(v===2){const an=atan2(fy-ay,fx-ax),l=hypot(fx-ax,fy-ay);bez(ax,ay,lerp(ax,fx,.5)+(fx>hx_?2.5:-2.5)*q,lerp(ay,fy,.5),fx,fy,r*1.35,.4,z+1,z+2,8);strip(M.BONE,BLA,i);spike(kx,ky,atan2(ky-hy_,kx-hx_)-.1,12*q*g,r*.8,z+1,.1,M.BONE,BLA,i)}
    else{bez(ax,ay,lerp(ax,fx,.5)+(fx>hx_?1.5:-1.5),lerp(ay,fy,.5),fx,fy,r*.6,.35,z+1,z+1,6);strip(mt,CHI,ds);if(v===0)spike(kx,ky,atan2(ky-hy_,kx-hx_)+.2,5*q*g,r*.5,z+1,0,mt,CHI,i,3)}
    if(LO===0)for(let k=0;k<(v===1?9:4);k++){const w=(k+.5)/(v===1?9:4),X=lerp(kx,ax,w),Y=lerp(ky,ay,w),d=k%2?1:-1;spike(X,Y,atan2(ay-ky,ax-kx)+d*1.1+sin(T*3+k+i)*.1,(v===1?6:3.4)*q*g,.5*q,z+1,0,v===1?M.CHAR:mt,CLO,k,3)}
    if(LO===0&&!far)for(let k=0;k<3;k++)cord(hx_+(k-1)*3,hy_+3,lerp(hx_,kx,.35)+(k-1)*1.2,lerp(hy_,ky,.42),0,.7*q,z*.7+3,z+r,M.MEMB,FLE,k)}
   if(LO<2){L.forEach((l,i)=>{tent(l.x,l.y+3,1.6+(i-1.5)*.2,14*q,2*q,.5,{z0:8,z1:10,ph:i*2,n:8,sd:i})})}}},
 pinze:{arms(g,v){const claw=(ex,ey,a,R,z,op,o={})=>{const c=cos(a),s=sin(a),P2=(u,w)=>[ex+(u*c-w*s)*R,ey+(u*s+w*c)*R];const bo=o.bone,mt=bo?M.BONE:M.CHITIN,st=bo?BLA:CHI;
    if(!bo){AMP=.1;const p=P2(.75,0);blob(p[0],p[1],z,R*1.12,R*.92,a-.1,mt,st,2);AMP=0;for(let k=0;k<(LO?2:5);k++){const w=P2(.2+k*.3,-.75-.12*sin(k*2));spike(w[0],w[1],a-1.6+k*.12,R*.42,R*.15,z+2,0,mt,st,k,3)}}
    for(const d of[-1,1]){const L=bo?4.1:2.55,o2=op*d*(d<0?1.25:.9),b=P2(bo?.1:1.15,d*(bo?.12:.42)),m=P2((bo?.1:1.1)+cos(o2+d*.55)*L*.55,d*.4+sin(o2+d*.55)*L*.6),e=P2((bo?.1:1.1)+cos(o2)*L,d*(bo?.1:.35)+sin(o2)*L*.92-d*.1);bez(b[0],b[1],m[0],m[1],e[0],e[1],R*(bo?.42:.55),R*.08,z+(d<0?2:1),z+3,11);for(let j=0;j<QN;j++)QR[j]=R*(bo?.4:.55)*pow(1-j/(QN-1)*.93,.6)*(1+.1*sin(j*2.1));const px=Array.from(QX.subarray(0,QN)),py=Array.from(QY.subarray(0,QN)),pr=Array.from(QR.subarray(0,QN));strip(mt,st,d+2);const nT=LO===2?0:LO?2:bo?7:5;for(let k=0;k<nT;k++){const j=min(px.length-2,1+((k+.6)*(px.length-2)/nT|0)),an=atan2(py[j+1]-py[j],px[j+1]-px[j]);spike(px[j]+sin(an)*pr[j]*.6*d,py[j]-cos(an)*pr[j]*.6*d,an-d*1.45,R*(bo?.3:.42),R*.13,z+4,0,M.BONE,BON,k,3)}}
    if(LO<2){const p=P2(.35,0);blob(P2(1.35,0)[0],P2(1.35,0)[1],z+1,R*.4,R*.42,a,M.GUM,GUT,1);if(LO===0)for(let k=0;k<3;k++){const p0=P2(-.3,(k-1)*.4),p1=P2(1.15,(k-1)*.5);cord(p0[0],p0[1],p1[0],p1[1],0,.7*q,z+R*.95,z+R*.9,M.MEMB,FLE,k)}}};
   for(const far of far01){const z=far?-15:20,op=.22+max(0,sin(T*1.6+far*2))*.4+HI*abs(sin(T*10))*.5,sw=sin(T*1.3+far)*.07;const big=v===1?(far?.62:1.75):1,ex=C.arm[0]+(16+(v===1&&!far?2:0))*q,ey=C.arm[1]+(far?-19:v===1?6:9)*q+sin(T*1.4+far)*2;upper(ex,ey,z,(v===1&&!far?6:4.8)*q,(v===1&&!far?5.4:3.6)*q,far,{by:8});cuff(ex,ey,sw,4.5*q*big**.5,z+1,0,0);claw(ex,ey,(far?-.2:.12)+sw,8.2*q*g*big,z,op,{bone:v===2})}}},
 fruste:{arms(g,v){const arcs=(pts,z)=>{if(LO===2||meas)return;const c=T*14|0;for(let k=0;k<(LO?1:3);k++){if(hash(c,k,z|0)<.45)continue;const p=pts[(hash(c,k,5)*pts.length)|0],p2=pts[(hash(c,k,6)*pts.length)|0];if(!p||!p2||hypot(p[0]-p2[0],p[1]-p2[1])>46*q)continue;const n=9;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,e=sin(u*PI)*6*q;QX[i]=lerp(p[0],p2[0],u)+(hash(c,i,k+7)-.5)*e;QY[i]=lerp(p[1],p2[1],u)+(hash(c,i,k+8)-.5)*e;QZ[i]=26;QR[i]=.3}strip(M.HGLOW,ELE,k);glow(p[0],p[1],10*q,'140,230,255',.8)}};const tips=[];
   const whip=(x,y,a,L,r,z,ph,o={})=>{const n=nn(22,12,7);QN=n+1;let X=x,Y=y;const cr=HI*1.2;for(let k=0;k<=n;k++){const u=k/n,an=a+sin(u*5.6-T*2.7+ph)*1.05*u+sin(u*11-T*4.3+ph*2)*.4*u+.9*u*(ph%2?1:-.4)+cr*sin(u*6-T*14)*u;QX[k]=X;QY[k]=Y;QZ[k]=z+sin(u*6+ph)*2;QR[k]=r*(1.1-u*.85)+.2;X+=cos(an)*L/n;Y+=sin(an)*L/n}for(let k=2;k<=n;k+=4)if(tips.length<40)tips.push([QX[k],QY[k]]);strip(M.BRAIN,NER,ph|0);if(LO<2&&!o.thin){const n2=QN;for(let k=2;k<n2;k+=5)blob(QX[k],QY[k],QZ[k]+.5,QR[k]*1.7,QR[k]*1.45,0,M.BRAIN,NER,k)}return[EX,EY]};
   for(const far of far01){const z=far?-14:19,ex=C.arm[0]+(9+far*3)*q,ey=C.arm[1]+(far?-8:8)*q;upper(ex,ey,z,4.2*q,3.3*q,far,{by:6});cuff(ex,ey,.1,4*q,z,0,0);const n=LO===2?2:v===1?7:v===2?1:3;for(let k=0;k<n;k++){const e=whip(ex,ey,(far?-1.05:-.45)+(n>1?k*(1.7/(n-1)):.35),(v===1?42:v===2?46:58-k*6)*q*g,(v===1?.95:v===2?2.5:1.7)*q,z+k%2*3,k*1.7+far*3+.3,{thin:v===1});
      if(v===2){const R=5.2*q*g,p=.7+.3*sin(T*6+far);AMP=.12;blob(e[0],e[1],z+2,R,R*1.12,0,M.HGLOW,LAM,2);AMP=0;glow(e[0],e[1],R*4.2,'120,220,255',.7*p);if(LO<2)for(let w=0;w<4;w++){const b=w*TAU/4+T*.3;bez(e[0]+cos(b)*R*.3,e[1]-R*1.05,e[0]+cos(b)*R*1.15,e[1],e[0]+cos(b)*R*.3,e[1]+R*1.1,R*.17,R*.12,z+2+sin(b)*R,z+2+sin(b)*R,6);strip(M.CHITIN,CHI,w)}tips.push(e,e)}else{glow(e[0],e[1],7*q,'120,220,255',.6*g);if(LO<2)blob(e[0],e[1],z+3,1.3*q,1.3*q,0,M.HGLOW,LAM,1)}}}
   arcs(tips,1);if(tips.length&&chance(.25,100)){const p=tips[(hash(T*60|0,1,2)*tips.length)|0];em('spark',p[0],p[1])}}},
 martelli:{arms(g,v){for(const far of far01){const z=far?-15:20,c=(T*.28+far*.5)%1,lift=HI?abs(sin(T*7+far)):c<.2?sin(c/.2*PI)*.6:0,R=(v===2?10.5:10)*q*g,ex=C.arm[0]+(19+far*4)*q,ey=C.arm[1]+(9-far*7)*q-lift*22*q,a=.75-lift*1.3;upper(ex,ey,z,5.6*q,3.8*q,far,{by:3,bx:4});const hx2=ex+cos(a)*R*1.0,hy2=ey+sin(a)*R*1.0;cuff(ex,ey,a,4.6*q,z+1,0,0);
    if(v===1){AMP=.12;blob(hx2,hy2,z,R*.88,R*.86,a,M.BONE,PLA,101);AMP=0;const n=LO===2?6:LO?9:18;for(let k=0;k<n;k++){const b=k*2.399,rr=sqrt((k+.5)/n),X=hx2+cos(b)*rr*R*.85,Y=hy2+sin(b)*rr*R*.85;spike(X,Y,b,R*(.35+rr*.5),R*.17,z+R*.85*sqrt(max(0,1-rr*rr))+.5,0,k%3?M.BONE:M.CHITIN,k%3?BON:CHI,k,4)}}
    else if(v===2){AMP=.08;blob(hx2,hy2,z,R*.95,R*1.25,a,M.BONE,PLA,103);AMP=0;for(let k=0;k<4;k++){const s=(k-1.5)*.62,X=hx2+cos(a)*R*.62-sin(a)*R*s,Y=hy2+sin(a)*R*.62+cos(a)*R*s;AMP=.06;blob(X,Y,z+R*.45,R*.52,R*.36,a,M.BONE,PLA,104+k);AMP=0;if(LO===0){cord(X-cos(a)*R*.9,Y-sin(a)*R*.9,X+cos(a)*R*.3,Y+sin(a)*R*.3,0,.8*q,z+R*.9,z+R*.95,M.FIRE,FIA,k)}}glow(hx2,hy2,R*1.8,'255,110,30',.3*g)}
    else{AMP=.32;blob(hx2-cos(a)*R*.2,hy2-sin(a)*R*.2,z,R*1.0,R*.8,a,M.BONE,PLA,101);blob(hx2+cos(a+.5)*R*.55,hy2+sin(a+.5)*R*.55,z+1.5,R*.72,R*.64,a+.8,M.BONE,PLA,102);blob(hx2+cos(a-.8)*R*.6,hy2+sin(a-.8)*R*.6,z+1,R*.62,R*.54,a-.4,M.BONE,PLA,105);AMP=0;if(LO<2)for(let k=0;k<4;k++){const b=a-1.4+k*.9;spike(hx2+cos(b)*R*.85,hy2+sin(b)*R*.85,b,R*.5,R*.24,z+2,.1,M.BONE,BON,k,4)}}
    if(LO===0){for(let k=0;k<4;k++){const s=(k-1.5)*.5;cord(ex-cos(a)*4-sin(a)*R*s*.5,ey-sin(a)*4+cos(a)*R*s*.5,hx2-sin(a)*R*s*1.2,hy2+cos(a)*R*s*1.2,0,1*q,z+4*q,z+R*.92,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}drool(hx2,hy2+R*.8,z+3,8*q,far+3,M.HEART)}}}},
 radici:{legs(g,v){const L=C.legs,rt=(x,y,a,len,r,z,d,sd)=>{const n=nn(9,5,3);QN=n+1;let X=x,Y=y,b=a;for(let i=0;i<=n;i++){const u=i/n;QX[i]=X;QY[i]=C.air?Y:min(Y,.8);QZ[i]=z;QR[i]=r*(1-u*.8)*(1+.12*sin(i*2.3+sd)+.12*max(0,sin(T*3.4+i*.9)));b=a+(hash(i,sd,3)-.5)*.9*u+(cos(a)>0?1:-1)*(C.air?0:(Y<-1?.5*u:-.02))+sin(T*1.2+i*.6+sd)*.06;X+=cos(b)*len/n;Y+=sin(b)*len/n}const p=[2,4,6].map(i=>[QX[min(n,i)],QY[min(n,i)]]);strip(M.BONE,ROO,sd);if(d>0&&LO<2)p.forEach(([x2,y2],i)=>{if(LO&&i)return;rt(x2,y2,a+(i%2?-.55:.6),len*.5,r*.5,z+1,d-1,sd+i+3)});if(v===2&&LO<2&&d>0)p.forEach(([x2,y2],i)=>{for(const s of[-1,1])spike(x2,y2,a+s*1.2,5*q*g,1.1*q,z+1,.2*s,M.BONE,BON,i,3)})};
   L.forEach((l,i)=>{const z=l.far?-14:12,fx=l.f*(v===1?1.25:1.05)+sin(T*.9+i)*.6,gy=C.air?l.gy-6:0,r=max(3,l.r*.85),n=LO===2?1:v===1?3:2;grp=l.far?2:1;for(let k=0;k<n;k++){const s=(k-(n-1)/2)*(v===1?9:4)*q,kx=lerp(l.x,fx+s,.62)+(fx>l.x?1:-1)*(v===1?7:2)*q,ky=lerp(l.y,gy,.35)-(v===1?13*q*g:0);limb([[l.x+s*.25,l.y,z*.3,r*1.5],[lerp(l.x,kx,.6),lerp(l.y,ky,.7)-(v===1?3:0),z*.8,r*1.0],[kx,ky,z,r*.85],[lerp(kx,fx+s,.7),lerp(ky,gy,.55),z,r*.78],[fx+s,gy-r*.5,z,r*(v===1?.6:1)]],k===0&&v!==1&&0?SKM:M.BONE,ROO,i*3+k,4);if(LO===0&&k===0){wrap(r*.35,1.8,i,M.BONE,ROO,i+7);wrap(r*.28,-1.4,i+T*.2,M.MEMB,FLE,i)}}grp=0;
    const m=LO===2?2:LO?3:4;for(let k=0;k<m;k++){const d=k%2?1:-1;rt(fx,gy-r*.6,d>0?.12+k*.05+(C.air?1.1:0):PI-.12-k*.05-(C.air?1.1:0),(17+hash(i,k,5)*13)*q*g*(v===2?1.2:1),r*.62,z+k%3,1,i*7+k)}
    if(LO<2){grp=1;AMP=.4;blob(l.x,l.y-1,z*.5,r*1.7,r*1.5,0,SKM,SKS,3);AMP=0;grp=0;for(let k=0;k<(v===1?5:2);k++)tent(lerp(l.x,fx,.3+k*.12),lerp(l.y,gy,.3)+3,1.57,(8+k*3)*q,.8*q,.25,{mat:M.BONE,sty:ROO,z0:z+2,ph:k+i,wob:.5,n:6,sd:k})}});
   if(v===2){const n=LO===2?3:6;for(let i=0;i<n;i++){const x=lerp(L[0].f-24,L[L.length-1].f+24,i/(n-1)),h=(15+hash(i,2,2)*15)*q*g,d=i%2?1:-1,z=i%3?14:-15,gy=C.air?C.legs[min(3,i%4)].gy+10:0;bez(x,gy+1,x+d*9*q,gy-h*1.25,x+d*17*q+sin(T*1.1+i)*2,gy-h*.35,2.5*q,.7*q,z,z+1,11);const px=Array.from(QX.subarray(0,QN)),py=Array.from(QY.subarray(0,QN));strip(M.CHAR,ROO,i);if(LO<2)for(let k=1;k<px.length-1;k++)spike(px[k],py[k],-1.57+d*(k%2?1.1:-1),5.5*q*g,1.1*q,z+1.5,.2,M.BONE,BON,k,3)}}
   if(chance(.05,110))em('mote',C.belly[0],-2)}},
 mille:{legs(g,v){const L=C.legs,x0=C.id==='regina'?-62:L[0].x-7*q,x1=L[L.length-1].x+7*q,y0=L[0].y,y1=L[L.length-1].y,n=LO===2?7:LO?9:v===2?8:13;if(LO<2)for(let i=0;i<(LO?5:9);i++){const u=i/8,x=lerp(x0,x1,u),y=lerp(y0,y1,u);if(C.id==='leviatano')break;CUT=.55;blob(x,y-2,6,(x1-x0)*.085,6.5*q,.1,v===2?SKM:M.CHITIN,v===2?SKS:CHI,v===1?101:i);CUT=2}
   for(const far of far01)for(let i=0;i<n;i++){const u=(i+(far?.5:0))/(n-1)*.98,sp=W!=null?W*1.2:T*3.2,ph=sp-u*9+(far?PI:0),x=lerp(x0,x1,min(1,u)),yb=C.id==='leviatano'?(p=>p[1]+p[2]*.6)(levi((x+104)/168,T)):lerp(y0,y1,min(1,u)),gnd=C.air?yb+30*q:0,amp=W!=null||C.air?5.5:2.6,z=far?-15:12,h=gnd-yb;
     if(v===2){const s=sin(ph)*amp*.9,hx2=x+(u-.5)*22*q+s,hy2=gnd-2-max(0,cos(ph))*4*q,mx=x+(u-.5)*30*q,my=yb+h*.42,r=1.75*q*sqrt(g);limb([[x,yb,z*.5,r*1.4],[lerp(x,mx,.6),lerp(yb,my,.5),z,r*1.15],[mx,my,z,r*.9],[lerp(mx,hx2,.6),lerp(my,hy2,.6),z,r],[hx2,hy2,z,r*.6]],M.CORPSE,COR,i,3);if(LO<2)hand(hx2,hy2,PI/2-.7+(u-.5)*-.6,1.9*q*g,z+1,{ph:i+far,open:1.15});else blob(hx2,hy2,z,1.7,1,0,M.CORPSE,COR);continue}
     const wid=(v===1?25:15)*q*g,d=u<.5?-1:1,sp2=(u-.5)*2*wid,fx=x+sp2+sin(ph)*amp*q+d*3*q,fy=gnd-max(0,cos(ph))*(v===1?6:3.5)*q,kx=x+sp2*.75+sin(ph)*amp*.5*q+d*4*q,ky=yb+h*(v===1?-.12:.18)-max(0,cos(ph))*2,r=(v===1?1.15:1.75)*q,mt=v===1?(i%2?M.EYE:M.CHAR):M.CHITIN,st=CHI,ds=v===1?i%2:i%9;bez(x,yb,lerp(x,kx,.4),lerp(yb,ky,.9)-1,kx,ky,r*1.2,r*.9,z*.6,z,5);strip(mt,st,ds);bez(kx,ky,kx+d*2.5*q,lerp(ky,fy,.45),fx,fy,r*.95,.35,z,z+.5,6);strip(v===1?mt:LO===2?mt:M.CHITIN,st,ds);if(LO===0&&v!==1)blob(kx,ky,z+.6,r*1.1,r,0,M.CHITIN,CHI,3)}
   if(v===1&&LO<2){for(const d of[-1,1])for(let k=0;k<2;k++){const x=d<0?x0-4:x1+4,y=d<0?y0:y1;tent(x,y,d<0?PI-.4-k*.4:.35+k*.35,34*q*g,1.4*q,.3,{mat:M.EYE,sty:CHI,z0:k*8,ph:k+d,wob:.6,n:12,sd:1})}}
   if(LO===0&&C.id!=='leviatano')for(let i=0;i<6;i++){const u=i/5;tent(lerp(x0,x1,u),lerp(y0,y1,u)+4*q,1.57,9*q,1.2*q,.3,{z0:15,ph:i*2,n:6,sd:i})}}}
};
// ---------- pelle: geometria che accompagna il materiale ----------
// punto sulla superficie del corpo: blob i, angolo a, distanza d dal centro
const onB=(i,a,d)=>{const[x,y,rx,ry,ro]=C.sk[i],m=min(rx,ry),ca=cos(a)*rx*d,sa=sin(a)*ry*d,cs=cos(ro),sn=sin(ro);return[x+ca*cs-sa*sn,y+ca*sn+sa*cs,m*sqrt(max(0,1-d*d)),atan2(ca*sn+sa*cs,ca*cs-sa*sn),m]};
const shin=(f)=>{if(MU.arti==='ragno'||MU.arti==='radici'||MU.arti==='mille'||C.air)return;C.legs.forEach((l,i)=>{if(l.far)return;const[fx,fy]=foot(l,i),D=hypot(fx-l.x,fy-l.y),L=max(D*.56,abs(l.y)*(l.h||.58)),[kx,ky]=knee(l.x,l.y,fx,fy-l.r*.4,L,L*1.02,l.k);f(l,kx,ky,fx,fy,12*sqrt(q),i)})};
const PELLE={
 chitina(g,v){const sd=v===1?101:v===2?102:3,mt=M.CHITIN,pl=(x,y,z,a,b,ro,k)=>{CUT=.35+.2*hash(k,1,1);AMP=.07;FLAT=.7;blob(x,y,z,a*g,b*g,ro,mt,CHI,v?sd:k%9);FLAT=1;AMP=0;CUT=2;if(LO===0){const c=cos(ro),s=sin(ro);bez(x-c*a*.86*g-s*b*.38*g,y-s*a*.86*g+c*b*.38*g,x-s*b*.62*g,y+c*b*.62*g,x+c*a*.86*g-s*b*.38*g,y+s*a*.86*g+c*b*.38*g,.8*q,.6*q,z+b*.42,z+b*.42,6);strip(v===2?M.GLASS:M.BONE,v===2?ICE:BLA,k)}};
  C.sk.forEach(([x,y,rx,ry,ro],i)=>{const n=LO===2?3:LO?4:max(3,round(rx/(3.1*q))),m=min(rx,ry),cs=cos(ro),sn=sin(ro),N=nn(8,5,3),lf=sin(T*1.7-i)*.4;for(let k=0;k<n;k++){const u=.86-1.72*k/(n-1),e=sqrt(1-u*u*.92),end=.42-.3*abs(u)+.14*hash(k,i,2);QN=N+1;for(let j=0;j<=N;j++){const w=j/N,v=lerp(-1.03,end,w)*e,X=u*rx-w*rx*.1,Y=v*ry;QX[j]=x+X*cs-Y*sn;QY[j]=y+X*sn+Y*cs-lf*(1-w);QZ[j]=m*(1.16*sqrt(max(0,1-u*u*.8-v*v*.96))+.08)+k*.35-.6*q;QR[j]=rx/n*1.12*g*(w>.75?1-(w-.75)*2.9:w<.15?.8+w:1)+.2}strip(mt,CHI,v?sd:k%9);
    if(LO===0){spike(QX[N],QY[N],PI/2+.5,3.2*q*g,1.1*q,QZ[N]+1.5,0,v===2?M.GLASS:M.BONE,v===2?ICE:BON,k,3);if(k%2===0)spike(QX[0],QY[0]+1,-1.75-u*-.3,(v===1?8:5)*q*g,1.9*q,2+m*.2,-.12,mt,CHI,v?sd:k,4)}}});
  shin((l,kx,ky,fx,fy,z,i)=>{const r=l.r;for(let k=0;k<3;k++){const u=.12+k*.27,x=lerp(l.x,kx,u*1.05),y=lerp(l.y,ky,u*1.05);pl(x,y,z*.6+u*5+r*.3,r*1.15,r*.95,atan2(ky-l.y,kx-l.x),k+i)}for(let k=0;k<2;k++){const u=.2+k*.3;pl(lerp(kx,fx,u),lerp(ky,fy,u),z+r*.2,r*1.0,r*.85,atan2(fy-ky,fx-kx),k+i+3)}});
  const c=[hx-hc*hr*.35+hs*hr*.62,hy-hs*hr*.35-hc*hr*.62];pl(c[0],c[1],hr*1.15,hr*.92,hr*.55,ha-.25,7);if(LO<2)pl(c[0]-hc*hr*.75,c[1]-hs*hr*.75+hr*.35,hr*.95,hr*.8,hr*.6,ha-.5,8)},
 brace(g,v){C.sk.forEach(([x,y,rx,ry],i)=>glow(x,y,rx*1.75,'255,90,20',.3*g*(1+.22*sin(T*5+i))));
  if(v===1&&LO<2)C.sk.forEach((b,i)=>{for(let k=0;k<(LO?3:6);k++){const p=onB(i,-2.9+k*.75,.35+.5*hash(k,i,2)),R=p[4]*(.3+.2*hash(i,k,3))*g;FLAT=.8;AMP=.35;blob(p[0],p[1],p[2]*.9+R*.25,R*1.15,R*.9,hash(k,i,4)*3,M.CHAR,EMB,3);FLAT=1;AMP=0;}});
  if(LO<2||v===2)C.sk.forEach((b,i)=>{const n=LO===2?2:v===2?(LO?5:9):3;for(let k=0;k<n;k++){const a=-PI*(.1+.8*(k+.5)/n),p=onB(i,a,.96),f=.6+.4*sin(T*9+k*2.3+i)+.35*sin(T*17+k*5),L=(v===2?15:7)*q*g*max(.25,f);tent(p[0],p[1],-1.57+cos(a)*.35+sin(T*3+k)*.15,L,(v===2?2.6:1.5)*q,.2,{mat:M.FIRE,sty:FIA,z0:p[2]+(k%2?2:-3),wob:.6,spd:7,ph:k*2+i*3,n:7,sd:k,per:.2})}});
  if(chance(v===2?.9:.45,120)){const p=onB((hash(T*60|0,1,1)*C.sk.length)|0,-PI*hash(T*60|0,2,1),.9);em('ember',p[0],p[1])}if(chance(.08,121)){const p=onB(1,-1.6,.9);em('smoke',p[0],p[1])}},
 vetro(g,v){const[bx,by,R]=C.belly;glow(bx,by,R*2.6,v===1?'150,70,220':'120,220,230',.2*g);
  if(v===2){C.sk.forEach((b,i)=>{const n=LO===2?2:LO?4:8;for(let k=0;k<n;k++){const p=onB(i,-PI*(.02+.96*k/(n-1)),.9);spike(p[0],p[1],p[3]+(hash(k,i,2)-.5)*.6,(7+hash(k,i,1)*9)*q*g,2*q,p[2]*.8+2,0,M.GLASS,ICE,k,3)}})}
  else if(LO<2){C.sk.forEach((b,i)=>{for(let k=0;k<3;k++){const p=onB(i,-2.4+k*.7,.75),s=1+.12*sin(T*2+k+i);FLAT=.4;blob(p[0],p[1],p[2]+1,b[2]*.17*s,b[3]*.07,p[3]+1.57,M.GLASS,LAM,1);FLAT=1}});guts(bx-R*1.3,by-R*.35,bx+R*1.3,by-R*.3,R*.55,R*.2,R*1.25,2)}
  if(chance(.04,122)){const p=onB(0,-1.5,.9);em('glint',p[0],p[1])}},
 mimetica(g,v){C.sk.forEach((b,i)=>{const n=LO===2?2:LO?3:v===1?7:5;for(let k=0;k<n;k++){const a=-PI*(.05+.9*(k+.5)/n),p=onB(i,a,.92),L=(v===1?11:7.5)*q*g*(.75+.5*hash(k,i,3)),w=sin(T*2.2-k*.9-i)*.35;tent(p[0],p[1],p[3]-.55+w,L,(v===1?2.8:2.3)*q,.3,{z0:p[2]*.5+(k%2?2:-3),wob:.5,spd:2.6,ph:k+i,n:6,curl:-.9})}});if(chance(.05,123)){const p=onB(1,-1,.9);em('mote',p[0],p[1])}},
 muffa(g,v){const mush=(x,y,a,h,R,z,k)=>{const s=sin(T*1.2+k)*.08;bez(x,y,x+cos(a)*h*.5+1,y+sin(a)*h*.5,x+cos(a+s)*h,y+sin(a+s)*h,R*.3,R*.2,z,z+1,5);strip(M.EGG,CLO,k);const X=EX,Y=EY,tl=(a+1.57)*.5+s;CUT=.25;AMP=.06;blob(X,Y,z+1,R,R*.72,tl,k%3===1?M.EYE:k%3?M.MOLD:M.CORPSE,PAP,2+k*2);AMP=0;CUT=2;FLAT=.4;blob(X,Y+R*.16,z+.4,R*.88,R*.2,tl,M.EGG,CLO,k);FLAT=1;if(LO===0)for(let j=0;j<4;j++)dot(X+(j-1.5)*R*.4,Y-R*.42+(j%2)*R*.2,z+R+2,M.EGG)};
  C.sk.forEach((b,i)=>{const n=LO===2?2:v===1?(LO?2:3):(LO?3:6);for(let k=0;k<n;k++){const a=-PI*(.08+.84*(k+hash(i,k,6)*.7)/n),p=onB(i,a,k%3===2?.6:.93),j=hash(i,k,7);if(v===2){tent(p[0],p[1],p[3]*.5-.8,(9+j*9)*q*g,.75*q,.45*q,{mat:M.EYE,sty:SME,z0:p[2]+2,ph:k+i,wob:.5,n:7});blob(EX,EY,p[2]+3,1.9*q*g*(1+.15*sin(T*2+k)),2.2*q*g,0,k%2?M.EYE:M.EGG,STO,3)}else mush(p[0],p[1],-1.57+cos(a)*.5,(v===1?8:4.5)*(1+j*.6)*q*g,(v===1?7.5:3.7)*(.75+j*.5)*q*g,p[2]*.8+2,k+i*2)}
   if(LO===0)for(let k=0;k<(v===2?5:3);k++){const p=onB(i,.35+k*.6,.8);tent(p[0],p[1],1.57,(7+k*3)*q*g,.6*q,.3,{mat:v===2?M.EYE:M.EGG,sty:SME,z0:p[2]+2,ph:k*2+i,n:6})}});if(chance(.18,124)){const p=onB(1,-PI*hash(T*60|0,3,3),.95);em('spore',p[0],p[1])}},
 brina(g,v){C.sk.forEach((b,i)=>{const n=LO===2?3:LO?4:7;for(let k=0;k<n;k++){const dn=k%2,a=dn?.35+2.4*k/n:-PI*(.05+.9*k/n),p=onB(i,a,.9),L=(dn?8+hash(k,i,1)*7:(v===1?14:5)+hash(k,i,1)*(v===1?12:5))*q*g;if(v===2&&!dn)continue;spike(p[0],p[1],dn?1.57:p[3]*.7-.45,L,(dn?1.4:v===1?2.6:1.7)*q,p[2]*.7+2,0,M.FROST,ICE,k,4)}});
  shin((l,kx,ky,fx,fy,z,i)=>{for(let k=0;k<(LO?2:4);k++)spike(lerp(l.x,kx,.3+k*.22),lerp(l.y,ky,.3+k*.22)+l.r*.6,1.57,(5+hash(i,k,3)*5)*q*g,1*q,z+3,0,M.FROST,ICE,k,3)});
  if(LO<2)for(let k=0;k<4;k++)spike(hx-hr*.5+k*hr*.4,hy+hr*.6,1.57,hr*(.5+hash(k,1,1)*.5)*g,hr*.12,hr*1.2,0,M.FROST,ICE,k,3);if(LO===0&&!meas)for(let k=0;k<(v===2?26:10);k++){const c=(T*.4+k*.137)%1,p=onB(k%C.sk.length,PI*hash(k,2,2),1);if(hash(k,T*8|0,2)>c)dot(p[0]+sin(T+k)*4+c*6,p[1]+c*18*q,p[2]+4,M.FROST)}if(chance(v===2?.5:.15,125)){const p=onB(0,.6,1);em('frost',p[0]+hash(T*60|0,1,1)*50*q,p[1])}},
 pustole(g,v){C.sk.forEach((b,i)=>{const n=LO===2?3:LO?4:v===2?4:7;for(let k=0;k<n;k++){const p=onB(i,k*2.4+i,.2+.66*hash(k,i,2)),c=(T*.16+hash(i,k,3))%1,sw=c<.92?.55+c*.5:.95-(c-.92)*6,R=p[4]*(v===2?.36:.25)*(.7+hash(k,i,4)*.6)*g*max(.4,sw),X=p[0],Y=p[1],z=p[2]+.34*p[4]*sqrt(max(0,1-hash(k,i,2)**2));grp=1;AMP=.15;blob(X,Y,z,R*1.45,R*1.35,0,SKM,SKS,3);grp=0;AMP=0;const pop=c>.92;if(v===2){blob(X,Y,z+R*.75,R*.95,R*.9,0,M.HEART,STO,2);blob(X,Y,z+R*1.35,R*.5,R*.45,0,pop?M.BLACK:M.EYE,pop?0:STO,3);if(LO===0)for(let j=0;j<6;j++){const b2=j*1.05+k;spike(X+cos(b2)*R*.8,Y+sin(b2)*R*.8,b2+(pop?0:PI),R*.55,R*.18,z+R*1.5,0,M.MEMB,FLE,j,3)}}else{FLAT=.8;blob(X,Y,z+R*.65,R*.88,R*.85,0,v===1?M.ACID:M.EGG,v===1?ACI:STO,v===1?2:3);FLAT=1;if(LO===0)blob(X-R*.2,Y-R*.2,z+R*1.3,R*.26,R*.24,0,pop?M.BLACK:v===1?M.ACID:M.EYE,pop?0:SME)}
    if(v===1)glow(X,Y,R*3,'150,220,40',.25*g);if(pop&&chance(.5,130+k)){em(v===1?'acid':v===2?'blood':'pus',X,Y)}if(LO===0&&k%2===0)drool(X,Y+R*.6,z+R,7*q,k,v===1?M.ACID:v===2?M.HEART:M.EGG)}})},
 specchio(g,v){if(v===2){if(LO<2)C.sk.forEach((b,i)=>{for(let k=0;k<(LO?2:4);k++){const p=onB(i,.3+k*.7,.95),c=(T*.3+k*.27+i*.4)%1,L=(5+c*12)*q*g;bez(p[0],p[1],p[0]+.5,p[1]+L*.5,p[0],p[1]+L,1.5*q*(1-c*.6),.4,p[2]+1,p[2]+1,5);strip(M.METAL,SPE,102);blob(p[0],p[1]+L,p[2]+1.5,(1.2+c)*q,(1.5+c)*q,0,M.METAL,SPE,102)}for(let k=0;k<3;k++){const p=onB(i,-2.4+k*.8,.8);blob(p[0],p[1]-sin(T*2+k)*1.5,p[2]*.9,b[2]*.24*(1+.15*sin(T*2.4+k*2)),b[3]*.2,p[3],M.METAL,SPE,102)}})}
  else C.sk.forEach((b,i)=>{const n=LO===2?2:LO?4:(v===1?6:8);for(let k=0;k<n;k++){const a=-PI*(k+.5)/n,p=onB(i,a,v===1?.72:.9),L=(v===1?.62:.42)*p[4]*g,t2=p[3]-1.1+sin(T*1.3+k+i)*.12,c=cos(t2),s=sin(t2),w=L*.5,z=p[2]+3,r=sin(T*1.6+k*2+i),X=p[0],Y=p[1];utri(X-s*w,Y+c*w,z,.1,k,X+s*w,Y-c*w,z,.1,k+1,X+c*L,Y+s*L,z+1,.9,k+.5,r*.6-.2,-.5,M.METAL,0,1);utri(X-s*w,Y+c*w,z,.1,k,X+s*w,Y-c*w,z,.1,k+1,X-c*L*.8,Y-s*L*.8,z-1,.9,k+.5,.4-r*.5,.1,M.METAL,0,1)}});
  if(LO<2&&!meas)for(let k=0;k<4;k++){const f=(T*.9+k*.29)%1;if(f>.22)continue;const e=floor(T*.9+k*.29),p=onB(hash(e,k,1)*C.sk.length|0,-PI*hash(e,k,2),.8*hash(e,k,3)),r=sin(f/.22*PI)*3/ps;for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]])if(abs(dx)+abs(dy)<=r*ps)dot(p[0]+dx/ps,p[1]+dy/ps,p[2]+9,M.GLASS);glow(p[0],p[1],7*q,'200,240,255',.7)}}
};
// ---------- ventre: 8 mutazioni ----------
// apertura nella parete: labbra tese, bordo scuro, tendini
const BZ=()=>{const[x,y]=C.belly;let z=C.belly[2]*.9;for(const[a,b,rx,ry,ro]of C.sk){const dx=x-a,dy=y-b,cs=cos(ro),sn=sin(ro),u=(dx*cs+dy*sn)/rx,v=(dy*cs-dx*sn)/ry,d=1-u*u-v*v;if(d>0)z=max(z,min(rx,ry)*sqrt(d))}return z+1.6*q+C.belly[2]*.16};
const lip=(x,y,z,rx,ry,rot,g=1)=>{const g0=grp;grp=g;AMP=.18;FLAT=.4;blob(x,y,z-1.2-.4*min(rx,ry),rx,ry,rot,SKM,SKS,3);FLAT=1;AMP=0;grp=g0};
const pit=(x,y,z,rx,ry,rot,mat=M.GUM,sty=GUT,sd=2)=>{FLAT=.07;AMP=.12;blob(x,y,z+1.7,rx,ry,rot,mat,sty,sd);FLAT=1;AMP=0};
const rim=(x,y,z,rx,ry,rot,o={})=>{lip(x,y,z,rx*1.24,ry*1.22,rot);pit(x,y,z-.4,rx,ry,rot,o.mat||M.GUM);if(LO===0)for(let k=0;k<12;k++){const a=k/12*TAU+.2,c=cos(rot),s=sin(rot),u=cos(a)*rx*1.08,w=sin(a)*ry*1.08;spike(x+u*c-w*s,y+u*s+w*c,a+rot+PI+sin(T*2+k)*.2,rx*(.24+.2*hash(k,1,1)),rx*.1,z+1,.1,k%2?M.MEMB:SKM,k%2?FLE:SKS,k,3)}};
const VENTRE={
 sacca(g,v){const[bx,by,R0]=C.belly,R=R0*g,p=1+sin(T*1.7)*.05,z=BZ();
  const net=(x,y,r,h,zz)=>{if(LO<2)for(let k=-1;k<2;k++){bez(x+k*r*.55,y-h*1.05,x+k*r*1.15,y,x+k*r*.4,y+h*1.02,1.7*q,.7*q,zz,zz,9);for(let j=0;j<QN;j++)QZ[j]=zz+r*(.25+.78*sin(j/(QN-1)*PI)*(k?.8:1));strip(SKM===M.FLESH&&k?M.MEMB:SKM,SKS,k+2)}};
  if(v===1){const P=[[-1.0,.5,.5],[-.35,.95,.62],[.4,.75,.55],[1.0,.4,.45],[.05,.25,.5],[-.6,.05,.36],[.7,-.05,.34]];P.forEach(([u,w,r],i)=>{if(LO===2&&i>4)return;const X=bx+u*R*1.05+sin(T*1.6+i)*.8,Y=by+w*R*1.25,r2=r*R*.95*(1+.07*sin(T*2.4+i*1.7));cord(bx+u*R*.6,by-R*.4,X,Y-r2*.8,0,1.7*q,z*.8,z+i,SKM,SKS,i);blob(X,Y,z+i%3*2,r2,r2*1.2,0,M.ACID,ACI,i+1);if(LO<2){bez(X-r2,Y-r2*.6,X,Y+r2*.2,X+r2,Y-r2*.7,.8*q,.6*q,z+r2,z+r2,5);strip(M.MEMB,FLE,i)}drool(X,Y+r2,z+3,6*q,i,M.ACID)});glow(bx,by+R*.6,R*2.4,'150,220,40',.5*g)}
  else if(v===2){const H=R*1.65,Y=by+R*.85,X=bx+sin(T*1.1)*1.2;AMP=.08;blob(X,Y,z*.7,R*1.35*p,H*.86,.05,M.EYE,ACI,3);AMP=0;net(X,Y,R*1.3,H*.82,z*.75);if(LO<2){blob(X-R*.3,Y+R*.3,z*.7+R*1.05,R*.3,R*.34,.3,M.BONE,FAC,fxi({open:.6,merge:0,ph:1,tw:0}));for(let k=0;k<4;k++)bez(X+R*.1+k*2.4*q,Y+R*.1,X+k*2.6*q-R*.1,Y+R*.35,X+R*.2+k*2.2*q,Y+R*.62,.8*q,.5*q,z*.7+R*1.12,z*.7+R*1.12,5),strip(M.BONE,BLA,k)}const a=-.1+sin(T*1.2)*.18;limb([[X+R*.9,Y,z,R*.42],[X+R*1.7,Y-R*.1,z+2,R*.3],[X+R*1.7+cos(a)*R*.9,Y-R*.1+sin(a)*R*.9,z+3,R*.24]],SKM,SKS,2,4);FLAT=.6;blob(EX,EY,z+4,R*.16,R*.27,a,M.ACID,LAM,1);FLAT=1;if(chance(.4,140))em('acid',EX+2,EY);drool(EX,EY,z+4,11*q,2,M.ACID);glow(X,Y,R*2.6,'235,170,30',.45*g)}
  else{const Y=by+R*.55;AMP=.09;blob(bx,Y,z*.85,R*1.2*p,R*1.08/p,0,M.ACID,ACI,2);AMP=0;net(bx,Y,R*1.12,R*1.02,z*.85);if(LO<2){blob(bx+R*.25,Y+R*.25,z*.85+R*.9,R*.24,R*.28,.4+sin(T),M.BONE,FAC,fxi({open:.7,merge:0,ph:4,tw:0}));for(let k=0;k<3;k++)drool(bx-R*.5+k*R*.5,Y+R*.95,z+R*.4,(8+k*3)*q,k,M.ACID)}glow(bx,Y,R*2.4,'150,220,40',.6*g);if(chance(.2,141))em('acid',bx+(hash(T*60|0,1,1)-.5)*R,Y+R)}
  if(LO===0)for(let k=0;k<6;k++){const a=-2.9+k*.52;cord(bx+cos(a)*R*1.5,by+sin(a)*R*.95,bx+cos(a)*R*.75,by+R*.15+sin(a)*R*.3,0,1*q,z*.7,z*1.35,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}},
 covata(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ();
  const egg=(x,y,r,zz,k)=>{blob(x,y,zz,r*.9*(1+.05*sin(T*3+k)),r*1.15,cos(k*2.4)*.35,M.EGG,EGS,k)};
  if(v===1){const fit=C.air?1:clamp((-by-3)/(R*2.75+5*q),.3,1);for(let s=0;s<(LO===2?3:6);s++){const x0=bx+(s-(LO===2?1:2.5))*R*(LO===2?.8:.48),n=LO===2?2:[3,5,2,4,5,3][s],sw=sin(T*1.3+s*1.4);let X=x0,Y=by+R*.35;for(let k=0;k<n;k++){const r=R*(.38-.04*k-.05*((s+k)%2))*(LO===2?1.25:1)*fit,Y2=Y+r*2.05,X2=x0+sw*(k+1)*1.1;cord(X,Y,X2,Y2-r,0,1.2*q,z+2,z+2,SKM,SKS,s);egg(X2,Y2,r,z+2+s%2*4,k+s*3);X=X2;Y=Y2+r}tent(X,Y,1.57,5*q,.8*q,.3,{z0:z+3,ph:s,n:5})}rim(bx,by+R*.1,z,R*1.35,R*.42,0);return}
  if(v===2){const n=LO===2?3:5;for(let i=0;i<n;i++){const a=i*2.399+.4,d=R*.95*sqrt((i+.35)/n),X=bx+cos(a)*d*1.35,Y=by+R*.3+sin(a)*d*.95,r=R*.44,zz=z+(i%3);lip(X,Y,zz+r*.5,r*1.35,r*1.3,0);FLAT=.15;blob(X,Y,zz+r*.5+1.4,r*1.12,r*1.07,0,M.BRAIN,VIS,i);FLAT=.2;blob(X,Y,zz+r*.55+2,r*.88,r*.84,0,M.GUM,GUT,1);blob(X,Y,zz+r*.75+2,r*.62,r*.58,0,M.BLACK,0);FLAT=1;const c=.5+.5*sin(T*1.2+i*2),b=(i%2?.6:2.4)+sin(T*2+i)*.6;tent(X,Y+r*.2,b,r*(1+c*1.9),r*.4,r*.32,{mat:M.EGG,sty:VIS,z0:zz+r,z1:zz+r*1.9,ph:i*2,wob:.9,spd:3.4,n:9,sd:i,per:.24});blob(EX,EY,zz+r*2,r*.38,r*.36,0,M.CHITIN,CHI,i);if(LO===0){for(let w=-1;w<2;w+=2)spike(EX,EY,EA+w*.5,r*.6,r*.12,zz+r*2.2,-.3*w,M.BONE,BON,i,3);for(let w=0;w<6;w++){const e=w*1.05;spike(X+cos(e)*r*.9,Y+sin(e)*r*.88,e+.3*sin(T*2+w),r*.42,r*.15,zz+r*.9,0,SKM,SKS,w,3)}}}if(chance(.03,142))em('larva',bx,by+R);return}
  lip(bx,by+R*.3,z,R*1.5,R*1.1,0);pit(bx,by+R*.3,z-.5,R*1.25,R*.95,0);const n=LO===2?6:LO?9:14;for(let k=0;k<n;k++){const a=k*2.399,d=sqrt((k+.3)/n)*R*1.18,X=bx+cos(a)*d*1.2,Y=by+R*.35+sin(a)*d*.85;egg(X,Y,(R*.34+hash(k,3,1)*R*.13)*(LO===2?1.3:1),z*1.05+R*.45*(1-d/R/1.3)+k%3,k)}
  if(LO===0){for(let k=0;k<8;k++){const a=k*.8;cord(bx+cos(a)*R*1.6,by+R*.35+sin(a)*R*1.15,bx+cos(a+.5)*R*.6,by+R*.35+sin(a+.5)*R*.45,0,.9*q,z,z*1.05+R*.85,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}drool(bx-R*.4,by+R*1.3,z+4,9*q,1);drool(bx+R*.5,by+R*1.2,z+4,12*q,2)}},
 bocca(g,v){const[bx,by,R0]=C.belly,R=R0*1.12*g,z=BZ(),o=clamp(.55+.4*sin(T*1.6)+HI*.4);
  if(v===2){const Rr=R*1.05;lip(bx,by,z,Rr*1.28,Rr*1.22,0);FLAT=.12;blob(bx,by,z+1.7,Rr,Rr*.97,0,M.GUM,MAW,fxi({op:.6+o*1.7,sp:.5}));FLAT=1;if(LO<2)for(let k=0;k<10;k++){const a=k/10*TAU+T*.12;spike(bx+cos(a)*Rr*1.02,by+sin(a)*Rr*.99,a+PI+.3,Rr*(.42-.14*o),Rr*.1,z+3,.2,M.BONE,BON,k,4)}drool(bx-R*.3,by+Rr,z*1.4,12*q,1,M.HEART);drool(bx+R*.4,by+Rr*.95,z*1.4,9*q,3);return}
  const rot=v===1?.12:1.45+.1*sin(T*.7),W2=R*(v===1?1.55:1.25),H2=R*(v===1?.36+.42*o:.42+.44*o),c=cos(rot),s=sin(rot),P2=(u,w)=>[bx+u*c-w*s,by+u*s+w*c];
  lip(bx,by,z,W2*1.2,H2*1.35+R*.25,rot);pit(bx,by,z-1,W2*1.16,H2*1.2+R*.08,rot,M.BRAIN,VIS);pit(bx,by,z-.2,W2*.98,H2*1.0,rot);pit(bx,by,z+.5,W2*.88,H2*.8,rot,M.BLACK,0);
  const n=LO===2?4:LO?6:10;for(const d of[-1,1])for(let k=0;k<n;k++){const e=-.88+1.76*k/(n-1),w=sqrt(1-e*e),p=P2(e*W2*.98,d*H2*w*1.02),L=R*(.32+.24*hash(k,d+2,3))*(.7+.5*w);spike(p[0],p[1],rot-d*PI/2+(hash(k,d+3,4)-.5)*.35,L,R*.085,z+4,.1*d,M.BONE,BON,k,4);if(LO===0&&k%2){const p2=P2(e*W2*.7,d*H2*w*.62);spike(p2[0],p2[1],rot-d*PI/2,L*.55,R*.06,z+2.5,0,M.BONE,BON,k,3)}}
  const nt=v===1?3:1;for(let k=0;k<nt&&LO<2;k++){const p=P2((k-(nt-1)/2)*W2*.5,H2*.2+(v===1?0:R*.2));tent(p[0],p[1],(v===1?1.2+k*.3:1.0)+sin(T*1.7+k)*.4,R*(v===1?2.1:1.7)*(.7+o*.5),R*(v===1?.15:.2),R*.06,{mat:M.ORGAN,sty:TON,z0:z+3,z1:z+8,ph:k*2,wob:.7,spd:2.6,n:12,sd:k})}
  if(LO===0){for(let k=0;k<5;k++){const a=P2((-.7+k*.35)*W2,-H2*.9),b=P2((-.6+k*.32)*W2,H2*.9);cord(a[0],a[1],b[0],b[1],0,.55*q,z*1.3,z*1.3,k%2?M.MEMB:M.EGG,k%2?FLE:SME,k)}}drool(bx,by+(v===1?H2:W2)*.8,z*1.4,13*q,1);drool(bx+R*.4,by+(v===1?H2:W2)*.6,z*1.4,10*q,2,M.HEART)},
 cuore(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ();
  const heart=(x,y,r,ph,sd,dark)=>{const b1=pow4(max(0,sin(T*3.4+ph))),b2=pow4(max(0,sin(T*3.4+ph-.9)))*.6,b=b1+b2,s=1+b*.17,m=M.HEART;AMP=.07;const G0=grp;grp=7;blob(x,y+r*.1,z*1.1,r*.8*s,r*1.05*s,.35,m,HRT,sd);blob(x-r*.42,y-r*.45,z*1.15,r*.55*s,r*.5*s,.2,m,HRT,sd);blob(x+r*.38,y-r*.5,z*1.1,r*.46*s,r*.46*s,-.3,m,HRT,sd);grp=G0;AMP=0;
    limb([[x+r*.05,y-r*.6,z*1.15,r*.27],[x+r*.25,y-r*1.25,z*1.3,r*.25],[x+r*.95,y-r*1.4,z*1.2,r*.22],[x+r*1.5,y-r*.9,z*.9,r*.17]],M.ORGAN,VIS,1,3);if(LO<2){limb([[x-r*.4,y-r*.7,z*1.15,r*.2],[x-r*.8,y-r*1.25,z*1.15,r*.18],[x-r*1.5,y-r*1.1,z*.9,r*.14]],M.HEART,VIS,2,3);limb([[x-r*.2,y+r*.9,z*1.1,r*.17],[x-r*.5,y+r*1.35,z*1.1,r*.15],[x-r*1.3,y+r*1.2,z*.8,r*.1]],M.ORGAN,VIS,3,3)}glow(x,y,r*3.2,dark?'255,90,20':'255,40,40',(.3+b*.75)*g);return b};
  rim(bx,by,z,R*1.45,R*1.22,0);let b;if(v===1){b=heart(bx-R*.55,by-R*.12,R*.56,0,1);heart(bx+R*.58,by+R*.2,R*.5,1.6,2)}else b=heart(bx,by,R*(v===2?.95:.78),0,v===2?101:1,v===2);
  if(LO<2){const n=v===2?0:LO?3:5;for(let k=0;k<n;k++){const u=k/(n-1)-.5,X=bx+u*R*2.35,br=k===3;bez(X+R*.15,by-R*1.25,X-R*(.5-u*.3),by,X+R*.05,by+R*(br?.1:1.15),1.35*q,.6*q,z*1.75,z*1.7,8);for(let j=0;j<QN;j++)QR[j]*=1+.2*sin(j*2.2);strip(M.BONE,BON,k)}if(v===2)for(let k=0;k<7;k++){const a=k*.9+.3;spike(bx+cos(a)*R*1.35,by+sin(a)*R*1.15,a+PI+.2,R*.62,R*.13,z*1.6,.2,M.CHITIN,CHI,101,5)}for(let k=0;k<4;k++){const a=k*1.6+.5;cord(bx+cos(a)*R*1.4,by+sin(a)*R*1.2,bx+cos(a)*R*.6,by+sin(a)*R*.65,1,.8*q,z,z*1.7,k%2?M.HEART:M.MEMB,k%2?VIS:FLE,k)}}
  if(b>.6&&chance(.35,143))em(v===2?'ember':'blood',bx,by+R*.9);drool(bx+R*.2,by+R*1.1,z*1.5,14*q,1,M.HEART);drool(bx-R*.5,by+R*1.05,z*1.5,9*q,4,M.HEART)},
 sifone(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ(),gy=C.air?by+44*q:-1;
  const hose=(pts,r,sd,z0)=>{const c=T*3.6;limb(pts.map((p,i)=>[p[0]+sin(T*1.1+i*1.2+sd)*1.6*(i>0),p[1]+(i>0&&i<pts.length-1?sin(T*1.4+i+sd)*1.2:0),z0+i*.8,r]),SKM===M.FLESH?M.BRAIN:SKM,SKM===M.FLESH?VIS:SKS,sd,LO===0?5:4);const n=QN;for(let i=0;i<n;i++)QR[i]=r*(.86+.42*pow4(max(0,sin(i*.55+c+sd)))+(LO<2?.14*(i&1):0));strip(SKM===M.FLESH?M.BRAIN:SKM,SKM===M.FLESH?VIS:SKS,sd);const X=EX,Y=EY,A0=EA;if(LO<2)for(let i=1;i<n-1;i+=2){const an=atan2(QY[i+1]-QY[i],QX[i+1]-QX[i]),px=QX[i],py=QY[i],rr=QR[i]*1.02,zz=QZ[i];const sv=n;blob(px,py,zz+rr*.55,r*.2,rr*1.02,an,M.BONE,BLA,i)}return[X,Y,A0]};
  rim(bx,by+R*.15,z,R*.95,R*.85,0);
  const tipT=(X,Y,A0,r,zz,sd)=>{for(let k=0;k<(LO===2?3:7);k++){const s=(k/((LO===2?3:7)-1)-.5)*2;spike(X-sin(A0)*r*s*.9,Y+cos(A0)*r*s*.9,A0+s*.85+sin(T*3+k)*.12,r*1.7,r*.26,zz+r,-s*.35,M.BONE,BON,k,4)}glow(X,Y,r*4,'255,60,40',.3*g);if(LO===0&&!meas)for(let k=0;k<10;k++){const c=1-(T*.8+k*.1)%1,a=k*2.4;dot(X+cos(a)*c*r*4,min(Y+sin(a)*c*r*3,gy+1),zz+4,k%2?M.HEART:M.ORGAN)}};
  if(v===1){const n=LO===2?3:5;for(let k=0;k<n;k++){const u=k/(n-1)-.5,x=bx+u*R*1.3,ex=bx+u*R*6.5+(u?0:R*.8),r=R*.17;const e=hose([[x,by+R*.1,0],[x+u*R*2.2,by+R*.9-6*abs(u),0],[lerp(x,ex,.72),lerp(by,gy,.55),0],[ex,gy-r*2,0]],r,k,z+k%2*3);tipT(e[0],e[1],1.57,r,z+3,k)}return}
  const big=v===2,r=R*(big?.42:.31),dx=big?1:1.25,e=hose([[bx,by+R*.05],[bx+R*.95,by+R*.95],[bx-R*.55,lerp(by,gy,.55)],[bx+R*dx,lerp(by,gy,.72)],[bx+R*(dx+1.3),big?gy-R*1.0:gy-r*1.8]],r,1,z+3);
  if(big){const a=1.05+sin(T*1.2)*.12,Rr=R*.78;AMP=.12;blob(e[0]+R*.25,e[1]+R*.1,z+6,Rr*1.0,Rr*1.1,a,SKM,SKS,3);AMP=0;FLAT=.35;blob(e[0]+R*.45,e[1]+R*.25,z+6+Rr*.75,Rr*.85,Rr*.92,0,M.GUM,MAW,fxi({op:1+.8*sin(T*2.4),sp:.8}));FLAT=1}else tipT(e[0],e[1],1.2,r*1.15,z+7,1);
  if(LO===0)for(let k=0;k<5;k++)cord(bx-R*1.3+k*R*.65,by-R*.7,bx-R*.25+k*R*.12,by+R*.2,0,1*q,z,z*1.6,k%2?M.MEMB:SKM,k%2?FLE:SKS,k);if(chance(.2,144))em('blood',e[0],e[1])},
 bobina(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ(),pu=.5+.5*sin(T*5.2),fl=hash(T*16|0,3,1)>.35?1:.45;
  const zap=(x0,y0,x1,y1,k)=>{if(LO===2||hash(T*13|0,k,7)<.4)return;const n=8;QN=n+1;for(let i=0;i<=n;i++){const u=i/n,e=sin(u*PI)*R*.42;QX[i]=lerp(x0,x1,u)+(hash(T*13|0,i,k)-.5)*e;QY[i]=lerp(y0,y1,u)+(hash(T*13|0,i,k+9)-.5)*e;QZ[i]=z*2.1;QR[i]=.35}strip(M.HGLOW,ELE,k)};
  rim(bx,by,z,R*1.5,R*1.15,0,{mat:M.GUM});
  if(v===1){const n=LO===2?8:nn(26);QN=n+1;for(let i=0;i<=n;i++){const a=i/n*TAU;QX[i]=bx+cos(a)*R*.98;QY[i]=by+sin(a)*R*.9;QZ[i]=z*1.25;QR[i]=R*.27*(LO===2?1:1+.24*(i&1))}strip(M.CHITIN,CHI,4);if(LO<2)for(let k=0;k<13;k++){const a=k/13*TAU+T*.0;const x=bx+cos(a)*R*.98,y=by+sin(a)*R*.9;blob(x,y,z*1.25+R*.2,R*.075,R*.29,a+PI/2+PI/2,k%2?M.EYE:M.BRAIN,k%2?SME:NER,k)}AMP=.1;blob(bx,by,z*1.3,R*.4*(1+pu*.12),R*.38*(1+pu*.12),0,M.HGLOW,LAM,1);AMP=0;for(let k=0;k<4;k++){const a=k*1.6+floor(T*13)*.7;zap(bx,by,bx+cos(a)*R*.95,by+sin(a)*R*.88,k)}glow(bx,by,R*3,'110,215,255',(.55+.4*pu)*fl*g)}
  else if(v===2){const n=LO===2?3:5;for(let k=0;k<n;k++){const u=k/(n-1)-.5,x=bx+u*R*2.35,h=R*(1.35-abs(u)*.8),y1=by-h*.85,y2=by+h*.7,p=.5+.5*sin(T*7-k*1.2);bez(x,y2,x+1,by,x,y1,R*.25,R*.22,z*1.3,z*1.4,LO===2?4:12);for(let i=0;i<QN;i++)QR[i]*=1+.22*(i&1);strip(k%2?M.BRAIN:M.CHITIN,k%2?NER:CHI,k);for(const y of[y1-R*.1,y2+R*.1]){blob(x,y,z*1.45,R*.24*(1+p*.12),R*.26*(1+p*.12),0,M.HGLOW,LAM,k);glow(x,y,R*1.0,'110,215,255',.55*(.4+p)*g)}if(k)zap(x,y1,x-R*2.35/(n-1),y1,k)}}
  else{const n=LO===2?4:LO?6:9;for(let k=0;k<n;k++){const u=k/(n-1)-.5,x=bx+u*R*2.3,h=R*(1.02-1.1*u*u),p=.5+.5*sin(T*9-k*1.15);AMP=.05;blob(x,by,z*1.15+(1-u*u*3)*R*.35,R*(LO===2?.24:.135),h,.14,k%2?M.BRAIN:M.CHITIN,k%2?NER:CHI,k+1);AMP=0;if(k<n-1){const lx=x+R*1.15/(n-1);blob(lx,by,z*1.1+(1-u*u*3)*R*.35,R*.06*(1+p),h*.9,.14,M.HGLOW,LAM,k);}}glow(bx,by,R*2.7,'110,215,255',(.45+.35*pu)*fl*g);for(let k=0;k<3;k++){const s=k%2?1:-1;zap(bx+(hash(T*13|0,k,2)-.5)*R*2,by-R*.9,bx+(hash(T*13|0,k,4)-.5)*R*2.6,by-R*1.55,k)}zap(bx-R*1.2,by+R*.3,bx-R*1.6,by+R*1.5,5);zap(bx+R*1.1,by+R*.4,bx+R*1.5,by+R*1.4,6)}
  if(LO===0)for(let k=0;k<6;k++){const s=k<3?-1:1,w=k%3;tent(bx+s*R*1.25,by+(w-1)*R*.45,s<0?PI:0,R*1.0,R*.08,R*.04,{mat:M.BRAIN,sty:NER,z0:z*1.4,z1:z*1.1,ph:k*2,n:7,wob:.7,sd:k})}if(chance(.2,145))em('spark',bx+(hash(T*60|0,1,1)-.5)*R*2,by-R)},
 stomaco(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ();
  const press=(x,y,rx,ry,zz,n,sd)=>{ // mani e volti che premono da dentro
    if(LO===2)return;for(let i=0;i<n;i++){const c=T*.38+hash(i,sd,1),k=floor(c),f=c-k,e=sin(f*PI),a=hash(k,i,sd+2)*TAU,d=.25+.5*hash(k,i,sd+3),X=x+cos(a)*rx*d,Y=y+sin(a)*ry*d,zs=zz+min(rx,ry)*sqrt(1-d*d)-2.5+e*3.4;if(i%2){const h=R*.3;hand(X,Y,a+sin(T*3+i)*.2,h*.62,zs,{mat:v===1?M.EYE:M.MEMB,sty:FLE,open:1.25,ph:k})}else{grp=1;blob(X,Y,zs-1.5,R*.32,R*.4,0,v===1?M.EYE:M.MEMB,FAC,fxi({open:.4+.6*abs(sin(T*4+i)),merge:1,ph:k,tw:0}));grp=0}}};
  if(v===2){const L=[[-.75,.55,.85,.8],[.65,.75,.95,.9],[-.05,1.35,.8,.62],[1.35,.25,.5,.48]];L.forEach(([u,w,a,b],i)=>{const X=bx+u*R*1.05,Y=min(by+w*R,C.air?1e9:-b*R*.92),p=1+.06*sin(T*1.5+i*1.9);grp=1;AMP=.1;blob(X,Y,z*.8+i*1.5,a*R*p,b*R*1.05,i,i%2?M.MEMB:M.BRAIN,STO,4+i);AMP=0;grp=0;press(X,Y,a*R,b*R,z*.8+i*1.5,2,i);if(LO<2){bez(X-a*R*.8,Y-b*R*.7,X-a*R*.2,Y,X-a*R*.3,Y+b*R*.95,1*q,.5*q,z,z,7);for(let j=0;j<QN;j++)QZ[j]=z*.8+i*1.5+R*.85*b*sin(j/(QN-1)*PI)+.6;strip(M.HEART,VIS,i)}});guts(bx-R*1.3,by-R*.2,bx+R*1.2,by-R*.3,R*.7,R*.2,z*1.6,3);return}
  const Y=min(by+R*.55,C.air?1e9:-R*.95),p=1+.05*sin(T*1.5);AMP=.09;grp=1;blob(bx,Y,z*.7,R*1.55*p,R*1.28/p,.04,v===1?M.EYE:M.MEMB,STO,v===1?101:4);blob(bx-R*.9,Y-R*.5,z*.6,R*.7,R*.62,0,v===1?M.EYE:M.MEMB,STO,v===1?101:5);grp=0;AMP=0;
  if(v===1&&LO<2){const X=bx+R*.1,zz=z*.7+R*1.1,s=sin(T*1.3)*.15;glow(bx,Y,R*2.2,'255,170,60',.4*g);blob(X+R*.45,Y-R*.4,zz,R*.3,R*.36,.5+s,M.BONE,FAC,fxi({open:.8,merge:0,ph:2,tw:0}));bez(X+R*.3,Y-R*.15,X-R*.1,Y+R*.15,X-R*.6,Y+R*.1,R*.08,R*.07,zz,zz,7);strip(M.BONE,BLA,1);for(let k=0;k<5;k++){const a=X+R*(.2-k*.16),b=Y-R*.02+k*R*.03;bez(a,b,a-R*.15,b+R*.3,a+R*.08,b+R*.48,R*.055,R*.03,zz+.5,zz,5);strip(M.BONE,BLA,k)}arm(X+R*.15,Y-R*.05,-2.2+s,R*1.1,R*.075,zz,{mat:M.BONE,sty:BLA,ph:3});blob(X-R*.75,Y+R*.5,zz-3,R*.24,R*.28,-.6,M.BONE,FAC,fxi({open:.3,merge:0,ph:5,tw:0}))}
  press(bx,Y,R*1.5,R*1.2,z*.7,v===1?1:5,1);
  if(LO<2){for(let k=0;k<4;k++){const u=(k-1.5)*.55;bez(bx+u*R*1.2,Y-R*1.1,bx+u*R*1.9,Y,bx+u*R*1.3,Y+R*1.0,1.0*q,.5*q,z,z,8);for(let j=0;j<QN;j++)QZ[j]=z*.7+R*1.2*sqrt(max(0,1-u*u*.9))*sin(j/(QN-1)*PI)+.5;strip(k%2?M.HEART:M.MEMB,k%2?VIS:FLE,k)}for(let k=0;k<6;k++){const a=-2.8+k*.5;cord(bx+cos(a)*R*1.8,Y+sin(a)*R*1.5,bx+cos(a)*R*1.05,Y+sin(a)*R*.7,0,1.3*q,z*.6,z*.7+R*.75,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}}},
 gemello(g,v){const[bx,by,R0]=C.belly,R=R0*g,z=BZ();
  const twin=(x,y,s,rot,ph,arms)=>{const c=cos(rot),sn=sin(rot),P2=(u,w)=>[x+(u*c-w*sn)*s,y+(u*sn+w*c)*s],tw=sin(T*1.4+ph)*.1+spasm(ph+3,2.1,.45)*.2*sin(T*22),t0=P2(0,.05),ch=P2(tw*.6,1.15),nk=P2(tw*1.3,1.85),hd=P2(tw*2.6+.05,2.45);
    grp=1;AMP=.1;blob(t0[0],t0[1],z*.95,s*.78,s*.72,rot,SKM,SKS,3);AMP=0;grp=3;const mt=M.CORPSE;limb([[t0[0],t0[1],z*1.2,s*.66],[lerp(t0[0],ch[0],.5),lerp(t0[1],ch[1],.5),z*1.35,s*.55],[ch[0],ch[1],z*1.5,s*.72],[nk[0],nk[1],z*1.55,s*.27]],mt,COR,103,4);AMP=.1;const sh0=P2(tw*.6,1.4);blob(sh0[0],sh0[1],z*1.5+s*.4,s*1.05,s*.4,rot+tw,mt,COR,3);AMP=0;grp=0;
    if(LO<2){for(let k=0;k<4;k++)for(const d of[-1,1]){const a=P2(d*.08+tw*.4,.55+k*.2),b=P2(d*.6+tw*.4,.42+k*.2);bez(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2+s*.16,b[0],b[1],s*.075,s*.05,z*1.5+s*.78,z*1.5+s*.55,4);strip(M.CORPSE,BLA,k)}for(let k=0;k<6;k++){const a=k*1.05,b=P2(cos(a)*.85,.2+sin(a)*.6),e=P2(cos(a)*.35,.55+sin(a)*.3);cord(b[0],b[1],e[0],e[1],0,s*.11,z*1.4,z*1.5+s*.5,k%2?M.MEMB:SKM,k%2?FLE:SKS,k)}}
    for(const d of arms){const sh=P2(d*.68+tw*.6,1.42);if(v===2&&d>0){limb([[sh[0],sh[1],z*1.6,s*.3],[sh[0]+s*1.0,sh[1]+s*.35,z*1.7,s*.27],[sh[0]+s*1.6,sh[1]-s*.35,z*1.8,s*.22]],SKM,SKS,2,3);spike(EX,EY,.35+sin(T*2.2)*.3,s*2.7,s*.3,z*1.85,.25,M.BONE,BLA,3,9)}else arm(sh[0],sh[1],rot+1.57+d*-1.1+sin(T*1.9+ph+d)*.35,s*2.7,s*.2,z*1.7+d,{ph:ph*3+d*2,bend:d*-.7})}
    if(v===2){blob(hd[0],hd[1],z*1.75,s*.5,s*.6,rot+PI+tw*2,M.BONE,FAC,fxi({open:.15,merge:0,ph:1,tw:0}));glow(hd[0],hd[1],s*1.6,'255,60,30',.35*g);if(LO<2)for(let k=0;k<5;k++){const a=rot+1.57+(k-2)*.45;spike(hd[0]+cos(a)*s*.45,hd[1]+sin(a)*s*.45,a,s*.6,s*.12,z*1.7,0,M.BONE,BON,k,3)}}
    else{face(hd[0],hd[1],z*1.75,s*.62,rot+PI+tw*2.5,{open:.55+.45*sin(T*2.1+ph),merge:0,ph:ph+1});if(LO<2)for(let k=0;k<5;k++)tent(hd[0]+(k-2)*s*.18,hd[1]+s*.45,1.57+(k-2)*.2,s*1.1,s*.05,s*.03,{mat:M.CHAR,sty:CLO,z0:z*1.85,ph:k+ph,wob:.6,n:7,sd:k})}drool(hd[0],hd[1]+s*.3,z*2,s*1.1,ph,M.HEART)};
  const s=R*.82,m=C.air?1:clamp((-by-4)/(s*3.1),.45,1);if(v===1){twin(bx-R*.65,by-R*.1,s*m*.88,.42,1,[-1,1]);twin(bx+R*.7,by+R*.05,s*m*.88,-.5,2.7,[-1,1])}else twin(bx,by-R*.15,s*m*1.15,-.22,1,[-1,1])}
};
// ---------- spora: l'organismo singolo del prologo ----------
// stadio 0 = spora chiusa con ciglia · .3 si crepa e mette radici · .6 verme con un occhio · 1 larva con la prima bocca
let LSt=1;
Object.defineProperty(CASTES,'spora',{enumerable:false,value:{n:'Spora',q:.8,k:1.3,body:[[0,-20,14,12,0]],head:[22,-30,7,.1],neck:[14,-26,6],back:[[-12,-28,-2.1],[-4,-32,-1.8],[4,-34,-1.5],[12,-32,-1.2]],belly:[0,-20,8],arm:[12,-24],legs:[{x:-10,y:-14,f:-16,r:2.4,k:-1},{x:0,y:-13,f:2,r:2.2,k:1,far:1},{x:9,y:-15,f:16,r:2.4,k:1}],tend:[]}});
LUMPS.spora=LUMPS.assalto;
function larva(s){
 const w=(a,b)=>ease(clamp((s-a)/(b-a))),crack=w(.12,.38),slug=w(.3,.62),grown=w(.6,1),bt=sin(T*2.4),R=lerp(8.5,13,slug),fl=(1-w(0,.16)),cy=-R*lerp(1.12,.95,slug)-fl*(9+sin(T*1.3)*3),lean=sin(T*.9)*1.2,cx=lerp(0,-11,slug);
 const F=M.FLESH;C.air=fl>.02;
 // ciglia: battono a onde tutto attorno al guscio
 const nc=LO===2?8:LO?16:34;for(let i=0;i<nc;i++){const a=i/nc*TAU+T*.12*fl,g=1-slug*.75;if(slug>.6&&sin(a)>.2)continue;const L=R*(.75+.45*hash(i,2,3))*g,b=a+sin(T*5-i*.9)*.45;tent(cx+cos(a)*R*.92,cy+sin(a)*R*.92,b,L,.75,.2,{mat:i%4?M.MEMB:F,sty:FLE,z0:(i%3-1)*3,wob:.8,spd:3.2,ph:i*1.3,n:6,sd:i})}
 // nucleo traslucido: qualcosa si muove dentro
 AMP=.06+.1*crack;blob(cx,cy,0,R*(1.02+bt*.025),R*(1-bt*.025),lean*.05,slug>.5?F:M.EYE,slug>.5?FLE:AMN,2);AMP=0;
 if(slug<=.5&&LO<2)for(let i=0;i<5;i++){const a=i*1.26+.3;bez(cx+cos(a)*R*.98,cy+sin(a)*R*.98,cx+cos(a+.7)*R*.45,cy+sin(a+.7)*R*.45,cx+cos(a+1.5)*R*.95,cy+sin(a+1.5)*R*.95,.9,.6,R*.35,R*.35,7);for(let j=0;j<QN;j++)QZ[j]+=R*.55*sin(j/(QN-1)*PI);strip(i%2?M.MEMB:F,FLE,i)}
 glow(cx,cy,R*2.6,'255,120,60',.4*(1-slug)*(.8+.2*sin(T*3)));
 // schegge del guscio che si aprono
 for(let k=0;k<(LO===2?3:7);k++){const a=-2.9+k*.95,o=crack*(1.5+hash(k,1,5)*2)+slug*3.5-1.2,X=cx+cos(a)*(R*.86+o),Y=min(-1.5,cy+sin(a)*(R*.86+o)+slug*5);CUT=.35;FLAT=.5;AMP=.3;blob(X,Y,R*.35+k%2*3,R*.62*(1-slug*.55),R*.5*(1-slug*.55),a+1.57,M.CHAR,PLA,103+k);CUT=2;FLAT=1;AMP=0}
 // radici che cercano il terreno
 if(crack>.2){const n=LO===2?3:6;for(let k=0;k<n;k++){const d=k%2?1:-1,L=(7+k*2.4)*w(.18,.5)*(1-grown*.35);limb([[cx+d*R*.4,cy+R*.6,3,1.9],[cx+d*(R*.7+L*.4),-3,5,1.4],[cx+d*(R*.8+L),-.6,6,.8],[cx+d*(R*.85+L*1.5),0,6,.25]],F,FLE,k,3,.3,k)}}
 if(slug>0){ // verme: collo che si solleva, un occhio solo
  const hx1=lerp(cx+4,17,slug)+lean,hy1=lerp(cy,-31-grown*9,slug)+sin(T*1.6)*1.3,hr1=lerp(3,7.6,slug)+grown*2.2;grp=1;bk=4;limb([[cx-6*slug,cy+2,0,R*.85],[cx+6*slug,cy-1,1,R*.9],[lerp(cx,8,slug),lerp(cy,-22-grown*4,slug),2,R*.66],[hx1-3,hy1+4,3,hr1*.82],[hx1,hy1,4,hr1]],F,FLE,1,4,.4,1);wrap(R*.24,1.6,T*.4,M.MEMB,FLE,2);if(LO===0){wrap(R*.2,-2.2,1-T*.3,F,FLE,4);wrap(R*.12,3.1,2+T*.5,M.ORGAN,VIS,5);for(let i=0;i<9;i++){const l=LUMPS.assalto[i][i],u=i/8;AMP=.3;blob(lerp(cx-7,hx1-3,u)+cos(l.a)*R*.4*slug,lerp(cy,hy1+4,u*u)+sin(l.a)*R*.42*slug,R*.55,R*(.2+l.r*.7)*(1+.12*sin(T*l.sp+l.p)),R*(.16+l.r*.5),l.a,F,FLE,i)}AMP=0}
  if(LO<2)for(let i=0;i<5;i++){const u=i/4,X=lerp(cx-7,10,u),Y=lerp(cy,-21-grown*4,u*u);bez(X-2,Y-R*lerp(.8,.6,u),X-3,Y,X+1,Y+R*lerp(.7,.55,u),.9,.7,4,4,7);for(let j=0;j<QN;j++)QZ[j]=1+R*lerp(.86,.62,u)*sin(j/(QN-1)*PI);strip(M.MEMB,FLE,i)}grp=0;
  // creste, spine molli e copie della testa in cima ai viticci
  if(LO<2){for(let i=0;i<(LO?5:11);i++){const u=i/10,X=lerp(cx-9,hx1-6,u),Y=lerp(cy-R*.8,hy1-5,u*u);if(i%3===1)spike(X,Y+2,-1.9+u*.4+sin(T*1.6+i)*.1,(4+hash(i,1,9)*5)*slug,1.2,2,-.2,M.BONE,BON,i);else tent(X,Y+1,-2+u*.5,(6+hash(i,2,9)*9)*slug,1.1,.25,{z0:1,z1:3,ph:i*1.7,wob:.9,n:7,spd:2.5,sd:i})}
   if(grown>.25)for(const[u,a,L]of[[.15,-2.3,24],[.55,-1.7,19]]){tent(lerp(cx-9,12,u),lerp(cy-R*.7,-34-grown*9,u*u),a,L*grown,2.1,.9,{z0:0,z1:3,curl:u>.3?1.3:-1.1,ph:u*9,n:11,wob:.6});mini(EX,EY,EA,2.5*grown,3,u*7)}}
  // coda con ovopositore
  tent(cx-R*.7,cy+3,PI-.25,16*slug+8*grown,R*.42,.6,{z0:-1,curl:-1.1,ph:2,n:10,sd:3});if(LO<2)spike(EX,EY,EA,4*slug,.9,1,.3);
  if(LO<2){amnio(cx+1,cy+1,R*.72,R*.42*slug,.4,3);if(grown>.3)ribs(4,-20-grown*3,9*grown,9*grown,4,8,.3,.55)}
  // occhio
  const er=lerp(1.5,3.2,slug)*(1-grown*.2);eye(hx1+1,hy1-hr1*.28,4+hr1*.72,er,LOOK,{ph:1,two:grown>.6?1:0});if(grown>.35){eye(hx1-hr1*.55,hy1-hr1*.5,hr1*.8+2,er*.5*grown,LOOK,{ph:5});eye(hx1-hr1*.6,hy1+hr1*.1,hr1*.85+2,er*.4*grown,LOOK,{ph:8})}
  // prima bocca: si apre in petali
  if(grown>0){const o=(.35+.35*sin(T*1.7)+HI*.6)*grown,A0=.28+sin(T*1.1)*.08,mx=hx1+hr1*.55,my=hy1+hr1*.42,n=LO===2?3:5;AMP=.1;blob(mx,my,4+hr1*.55,hr1*.5*grown,hr1*.56*grown,A0,M.GUM,GUT,2);AMP=0;for(let k=0;k<n;k++){const v=(k/(n-1)-.5)*2,a=A0+v*(.45+o),L=hr1*(1.35-.2*abs(v))*grown,x0=mx-sin(A0)*v*hr1*.4,y0=my+cos(A0)*v*hr1*.4;grp=1;bez(x0,y0,x0+cos(a+v*.3)*L*.6,y0+sin(a+v*.3)*L*.6,x0+cos(a-v*.35)*L,y0+sin(a-v*.35)*L,hr1*.27,hr1*.07,6+hr1*.5+k%2,7+hr1*.5,6);strip(F,FLE,k);grp=0;if(LO<2)for(let j=1;j<4;j++)spike(lerp(x0,EX,j*.28),lerp(y0,EY,j*.28),a-(v<0?-1:1)*1.4,hr1*.3,hr1*.08,8+hr1*.6,0,M.BONE,BON,j,3)}if(LO<2){tent(mx,my,A0+sin(T*3)*.3,hr1*1.9*o,hr1*.16,.4,{mat:M.ORGAN,sty:TON,z0:6+hr1*.6,ph:1,n:8,wob:.7});drool(mx+hr1*.6,my+hr1*.6,8+hr1*.5,8,1)}
   // arti ancora vestigiali
   for(const[x,y,a,z]of[[8,-18,.9,9],[1,-15,1.3,10],[10,-22,.5,-7]]){tent(x,y,a+sin(T*1.8+x)*.2,13*grown,1.9,.5,{z0:z,curl:.9,ph:x,n:7,sd:2});if(LO===0)splay(EX,EY,EA,4*grown,.55,3,z,{fan:1.5,ph:x})}
   if(LO<2)for(let k=0;k<5;k++)tent(hx1-hr1*.5+k*1.2,hy1-hr1*.75,-2.1+k*.3,(6+k%2*4)*grown,.8,.25,{z0:3,ph:k*2,n:7,wob:.9,sd:k})}
 }
 if(chance(.05*fl+.02,7))em('spore',cx+(hash(T*60|0,1,2)-.5)*R*2,cy);grp=0}
// ---------- nomi di riserva (quelli ufficiali stanno in core.js) ----------
// [id, nome, descrizione, variante 1, variante 2]
const PARTS={
 testa:{n:'Testa',o:[
  ['fauci','Fauci','Mascelle doppie strappate a un predatore di palude. Divorano il bersaglio e ne recuperano la massa.','Fauci a petalo','Fauci frantumatrici'],
  ['occhi','Grappolo d’occhi','Da una larva degli abissi. Vede ciò che si nasconde.','Occhi peduncolati','Occhio composto'],
  ['proboscide','Proboscide','Da un parassita volante. Inietta spore senza uccidere l’ospite.','Tridente di aghi','Rostro a sega'],
  ['corna','Corona ossea','Da un erbivoro di pianeti pesanti. Sfonda mura e scudi.','Corna d’ariete','Palchi scorticati'],
  ['lanterna','Lanterna','Da un pesce di mondi senza luce. Attira i difensori fuori posizione.','Lanterne multiple','Esca umana'],
  ['ventosa','Ventosa','Bocca di lampreda. Si salda alla preda e la svuota.','Tre bocche','Ventosa a corolla'],
  ['cervello','Cervello esposto','Il cranio ha ceduto. Pensa per tutti quelli che ha intorno.','Doppio encefalo','Gabbia psionica'],
  ['urlatore','Urlatore','Gola spaccata in verticale. Il grido rompe i timpani, poi le ossa.','Sacche di risonanza','Tromba d’osso']]},
 dorso:{n:'Dorso',o:[
  ['aculei','Aculei','Da un rettile dei deserti. Punisce chi combatte da vicino.','Manto di spine','Uncini stillanti'],
  ['camini','Camini di spore','Da un fungo colonia. Infetta lentamente tutto il fronte.','Canne d’organo','Crateri'],
  ['ali','Ali membranose','Da una razza dei cieli. Supera le prime linee.','Ali di vetro','Ali scarnificate'],
  ['guscio','Guscio','Da un crostaceo delle maree. Assorbe i bombardamenti.','Spirale','Cupola fortificata'],
  ['cristalli','Cristalli radianti','Mutazione instabile da pulsar. Potentissima, consuma chi la porta.','Monolite','Schegge sospese'],
  ['mortaio','Mortaio organico','Un canale di muscolo e anelli d’osso. Lancia sacche vive oltre le mura.','Batteria tripla','Mortaio incendiario'],
  ['vela','Vela fotosintetica','Da una foresta che camminava. Si nutre della luce.','Fronde','Vela nera'],
  ['favo','Favo','Celle vive piene di mosche. Lo sciame ne porta un altro.','Nidi di carta','Celle nutrici']]},
 arti:{n:'Arti',o:[
  ['falci','Falci','Da una mantide gigante. Danno enorme, poca difesa.','Quattro falci','Falci seghettate'],
  ['tentacoli','Tentacoli','Da una pianta carnivora. Trascina i vivi nello sciame.','Tentacoli uncinati','Tentacoli mordenti'],
  ['ragno','Zampe di chitina','Da un aracnide di caverna. Scala mura e palazzi.','Zampe filiformi','Zampe a lama'],
  ['pinze','Pinze','Da un predatore corazzato. Stacca le armature dei nemici.','Chela maggiore','Cesoie d’osso'],
  ['fruste','Fruste nervose','Nervi allungati fino a scaricare corrente.','Fascio di nervi','Fruste a condensatore'],
  ['martelli','Martelli d’osso','Ossa saldate in un’unica massa. Abbattono i muri.','Mazze chiodate','Arieti roventi'],
  ['radici','Radici','Arti che affondano nel terreno e bevono.','Radici aeree','Rovi'],
  ['mille','Mille zampe','Una fila di zampe che non si ferma mai.','Scolopendra','Mille mani']]},
 pelle:{n:'Pelle',o:[
  ['chitina','Placche di chitina','Da un insetto di roccia. Ferma i proiettili leggeri.','Chitina ignifuga','Chitina vetrosa'],
  ['brace','Pelle di brace','Da fauna vulcanica. Immune al fuoco, incendia al contatto.','Crosta lavica','Pelle in fiamme'],
  ['vetro','Pelle di vetro','Da un mollusco degli acidi. Devia i raggi, teme gli urti.','Vetro oscuro','Vetro in schegge'],
  ['mimetica','Mimetismo','Da un cacciatore notturno. Lo sciame arriva senza allarme.','Livrea a bande','Velo quasi invisibile'],
  ['muffa','Manto fungino','Da una foresta di funghi. Si rigenera dove c’è umidità.','Grandi cappelli','Muffa melmosa'],
  ['brina','Brina','Da un predatore delle calotte. Gela ciò che tocca.','Aghi di ghiaccio','Bruma gelida'],
  ['pustole','Pustole','Una pelle malata che scoppia addosso a chi colpisce.','Pustole acide','Crateri infetti'],
  ['specchio','Scaglie a specchio','Da un rettile di mondi a due soli. Rimanda la luce delle armi.','Grandi lastre','Mercurio vivo']]},
 ventre:{n:'Ventre',o:[
  ['sacca','Sacca acida','Da una pianta digestiva. Scioglie le fortificazioni.','Grappolo di vesciche','Sacca a getto'],
  ['covata','Covata','Da una regina assimilata. Genera larve durante la battaglia.','Filze d’uova','Tasche di larve'],
  ['bocca','Bocca ventrale','Dalla tua stessa carne. Digerisce i caduti sul posto.','Ghigno a più lingue','Iride dentata'],
  ['cuore','Cuore esposto','Da un titano ferito. Frenesia continua, bersaglio facile.','Due cuori','Cuore di brace'],
  ['sifone','Sifone','Un tubo che cerca il suolo e aspira ciò che trova.','Fascio di sifoni','Sifone a ventosa'],
  ['bobina','Organo elettrico','Dischi vivi impilati, carichi fino a scoccare.','Anello','Pile a colonna'],
  ['stomaco','Secondo stomaco','Gonfio. Qualcosa dentro spinge ancora.','Stomaco trasparente','Stomaci multipli'],
  ['gemello','Gemello parassita','Un ospite assorbito a metà. Muove ancora le braccia.','Gemelli','Gemello armato']]}
};
// colori e moto consigliati per le particelle emesse con st.em
const CREATURE_FX={spore:{col:'#d8e07a',g:-3},ember:{col:'#ffb040',g:-10},acid:{col:'#c8ee48',g:130},drool:{col:'#e8a898',g:130},blood:{col:'#c4242e',g:240},steam:{col:'#8fa8a8',g:-4},spark:{col:'#e4c6ff',g:0},frost:{col:'#d8f4fa',g:8}};
// ---------- API ----------
function bind(P){if(!meas){B=P.b;bw=B.w;bh=B.h;gZ=B.z;gMt=B.m;gA=B.a;gBn=B.b;gCn=B.c;gTt=B.t;const s=side(B);gU=s.U;gV=s.V;gS=s.S;gG=s.G;gK=s.K;gHH=s.H;px0=P.x;py0=P.y;ps=P.s;pf=P.f<0?-1:1;pz=P.z}}
function setup(P,id,build,t,st){
 CK=id;MU=build||{};LSt=st.stage??MU.stage;VR=MU.v||{};T=t;GR_=st.grow||null;LOOK=st.look??0;W=st.walk??null;HI=st.hit===true?1:+st.hit||0;INF=+st.infl||0;EMI=st.em||null;LO=st.lod|0;FN=0;grp=0;AMP=0;CUT=2;TXY=null;PT='';
 q=CASTES[id].q;const sk=SKIN[MU.pelle];SKM=sk?sk[0]:M.FLESH;SKS=sk?sk[1]:FLE;SKV=MU.pelle?100+va('pelle'):0;dx0=dy0=1e9;dx1=dy1=-1e9;
 bind(P);IFX=PURE=0;SIG=SKS===FLE&&LO<2?1:0;
 C=pose(id,t);if(LO===2){if(MU.testa)C.head[2]*=1.32;if(MU.ventre)C.belly[2]*=1.22}[hx,hy,hr,ha]=C.head;hc=cos(ha);hs=sin(ha);
}
function figure(){
 if(CK==='spora')return larva(clamp(+(LSt??1)));
 const mu=MU,run=(p,f)=>{PT=p;f(gw(p),va(p));PT='';grp=0;AMP=0;CUT=2;TXY=null};
 if(mu.arti&&ARTI[mu.arti]?.legs)run('arti',ARTI[mu.arti].legs);else legsBase();
 // prima ciò che sta davanti: i pixel già coperti costano quasi nulla
 if(mu.ventre&&VENTRE[mu.ventre])run('ventre',VENTRE[mu.ventre]);
 if(mu.pelle&&PELLE[mu.pelle])run('pelle',PELLE[mu.pelle]);
 bodyBase();if(LO<2||C.id==='leviatano'||C.id==='regina'||C.id==='corazza'||C.id==='volatore'||C.id==='sputatore')DEFORM[C.id]();tendrils();if(LO<2)wander(LO?2:3,2.5*sqrt(q));
 if(mu.dorso&&DORSO[mu.dorso])run('dorso',DORSO[mu.dorso]);
 if(mu.arti&&ARTI[mu.arti]?.arms)run('arti',ARTI[mu.arti].arms);
 neck();if(mu.testa&&TESTA[mu.testa]){skull(mu.testa==='cervello'?.92:1);run('testa',TESTA[mu.testa])}else HEAD0[C.id]();
}
function drawCreature(P,id,build,t,st={}){
 if(!CASTES[id])return;meas=false;setup(P,id,build,t,st);figure();
 if(!drawCreature.noWeave)weave();
 if(LO<2&&chance(.02,9)){const[x,y]=C.legs.length?[C.belly[0]+(hash(T*60|0,2,2)-.5)*30*q,C.belly[1]+C.belly[2]]:C.belly;em('blood',x,y)}
}
const MC=new Map(),keyOf=(id,b,l)=>id+'|'+(id==='spora'?b?.stage??1:'')+['testa','dorso','arti','pelle','ventre'].map(p=>(b?.[p]||'')+(b?.v?.[p]|0)).join()+l;
function measure(id,build,lod=1){const k=keyOf(id,build,lod);let r=MC.get(k);if(r)return r;meas=true;BX={};
 for(let i=0;i<7;i++){setup(null,id,build,i*1.37+.4,{lod});figure()}meas=false;r=BX;BX=null;if(MC.size>400)MC.clear();MC.set(k,r);return r}
function creatureBounds(id,build){const b=measure(id,build||{}).all;return{x0:floor(b[0]-2),y0:floor(b[1]-3),x1:ceil(b[2]+2),y1:ceil(max(b[3],1)+1)}}
// riquadro della parte in unità corporee, per inquadrare icone e pulsanti
function partFrame(id,build,part){const b=measure(id,build),c=CASTES[id];let r=b[part];if(id==='spora')return b.all;const u=(x,y,a,bb)=>[x-a,y-bb,x+a,y+bb];
 if(part==='testa'){const h=u(c.head[0]+c.head[2]*.4,c.head[1],c.head[2]*2.2,c.head[2]*1.9);r=r?[min(r[0],h[0]),min(r[1],h[1]),max(r[2],h[2]),max(r[3],h[3])]:h}
 else if(part==='ventre'){const h=u(c.belly[0],c.belly[1],c.belly[2]*1.9,c.belly[2]*1.6);r=r?[min(r[0],h[0]),min(r[1],h[1]),max(r[2],h[2]),max(r[3],h[3])]:h}
 else if(part==='pelle'){const h=id==='volatore'?[-36,-84,44,-12]:b.base,cx=(h[0]+h[2])/2+(c.head[0]-(h[0]+h[2])/2)*.35,cy=lerp(h[1],h[3],.42);r=u(cx,cy,(h[2]-h[0])*.3,(h[3]-h[1])*.36)}
 else if(!r){if(part==='dorso'){const X=c.back.map(p=>p[0]),Y=c.back.map(p=>p[1]);r=[min(...X)-8,min(...Y)-16,max(...X)+8,max(...Y)+12]}else{const X=c.legs.map(l=>l.f);r=[min(...X)-10,c.air?-66:-36,max(...X)+10,c.air?-2:3]}}
 return r}
const TB=new Map();
// icona ravvicinata della mutazione, disegnata a pixel interi su w x h
function drawThumb(cx,id,part,mut,variant,w,h,t){
 w=round(w);h=round(h);const k=w+'x'+h;let b=TB.get(k);if(!b){b=new Buf(w,h);TB.set(k,b);if(TB.size>6)TB.delete(TB.keys().next().value)}
 const build={[part]:mut||'',v:{[part]:variant|0}},r=partFrame(id,build,part),rw=r[2]-r[0],rh=r[3]-r[1],s=min(3.4,max(min(w/rw,h/rh)*1.0,max(w/rw,h/rh)*.8)),mx=(r[0]+r[2])/2,my=(r[1]+r[3])/2+(part==='dorso'?rh*.06:0);
 b.clear();drawCreature(new Pen(b,w/2-mx*s,h/2-my*s,s,1),id,build,t,{look:0,lod:s<.55?1:0});b.shade([92,150,150]);
 const g=cx.createRadialGradient(w*.5,h*.4,1,w*.5,h*.45,max(w,h)*.72);g.addColorStop(0,'#2a464a');g.addColorStop(.55,'#122226');g.addColorStop(1,'#060b0d');cx.fillStyle=g;cx.fillRect(0,0,w,h);cx.drawImage(b.cv,0,0);b.drawGlows(cx)}
// ---------- attrezzi per beasts.js: stesse forme, stessa pelle viva ----------
const CreatureKit={
 // begin lega penna e tempo; o: {air (niente schiacciamento a terra), q, look, walk, hit, lod, em, inf 0..1 (carne che invade le superfici selvatiche), seed, pal {indice:rampa}, sig}
 begin(P,t,o={}){CK='bestia';MU={};VR={};GR_=null;T=t;LOOK=o.look??0;W=o.walk??null;HI=o.hit===true?1:+o.hit||0;INF=0;EMI=o.em||null;LO=o.lod|0;FN=0;grp=0;AMP=0;CUT=2;FLAT=1;CAP=1;NB=1;bk=5;TXY=null;PT='';q=o.q||1;SKM=M.FLESH;SKS=FLE;SKV=0;C={air:o.air?1:0,sk:[],legs:[],belly:[0,0,1]};dx0=dy0=1e9;dx1=dy1=-1e9;bind(P);IFX=meas?0:clamp(+o.inf||0);IFS=(o.seed|0)%251;SIG=o.sig?1:0;PURE=o.pure?1:0;if(!meas&&o.pal)B._pal=Object.assign(B._pal||{},o.pal)},
 end(){if(!meas)weave();IFX=PURE=0},
 // cancella ciò che è già disegnato sotto la quota y (corpi che escono dal suolo)
 cutBelow(y){if(meas)return;for(let p=max(0,ceil(py0+y*ps))*bw,n=bw*bh;p<n;p++){gZ[p]=-1e9;gMt[p]=0;gS[p]=0;gG[p]=0}},
 measure(fn,times=[.4,1.8,3.1,4.6,6.2]){const m0=meas;meas=true;BX={};try{for(const t of times)fn(t)}finally{meas=m0}const b=BX.all||[0,0,1,1];BX=null;return{x0:floor(b[0]-2),y0:floor(b[1]-3),x1:ceil(b[2]+2),y1:ceil(b[3]+1)}},
 set(o){if('grp'in o)grp=o.grp;if('amp'in o)AMP=o.amp;if('flat'in o)FLAT=o.flat;if('cut'in o)CUT=o.cut;if('cap'in o)CAP=o.cap;if('bk'in o)bk=o.bk;if('txy'in o)TXY=o.txy;if('nb'in o)NB=o.nb;if('skm'in o)SKM=o.skm;if('sks'in o)SKS=o.sks;if('air'in o)C.air=o.air},
 setQ(n){QN=n},get n(){return QN},get x(){return EX},get y(){return EY},get a(){return EA},get lod(){return LO},get hi(){return HI},get meas(){return meas},get ps(){return ps},
 QX,QY,QZ,QR,nn,blob,strip,utri,dot,bez,tent,limb,wrap,spike,seg,cord,eye,face,hand,arm,sock,guts,drool,ribs,splay,maw,mini,amnio,fan,ala,lip,pit,puff,spasm,em,chance,glow,fxi,
 S:{FLE,BON,CHI,EMB,VET,MUF,BRI,SPE,PUS,EYS,FAC,WNG,ACI,GUT,HRT,VIS,BRN,CRY,SAI,COM,SUK,EGS,ELE,LAM,COR,SHL,FIA,STO,ROO,NER,MAW,PAP,CLO,SME,TON,ICE,BLA,CRU,CMP,PLA,HID,SCL,FUR,ROC,JEL,FEA,INS,PNL,AMN,GLY,RAG}
};
return{CASTES,PARTS,drawCreature,creatureBounds,drawThumb,CREATURE_FX,CreatureKit};
})();
