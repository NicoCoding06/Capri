// Motore: ogni forma è un ellissoide con profondità; la luce viene ridotta a poche tinte per pixel.
const hex = h => [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
const ramp = s => s.split(' ').map(hex);
const M = {FLESH:1,BONE:2,CHITIN:3,CHAR:4,GLASS:5,MOLD:6,CAMO:7,GUM:8,EYE:9,ACID:10,RAD:11,FIRE:12,METAL:13,EGG:14,HEART:15,BLACK:16,IRIS:17,MEMB:18,SKIN:20,SUIT:21,ORGAN:22,HGLOW:23};
const STRAINS = [
 {n:'Divoratore', r:'14060a 330a13 5f101d 931b29 c63039 e8685c ffb79c', m:'16060a 3a0d16 6b1a24 98323a c25a54 e08e7c ffcdb4'},
 {n:'Sussurro',   r:'100814 2a1032 4e1d50 7e336c b05789 d98dab ffd6da', m:'120a18 2f1740 553064 80508c ab79ac d0a6c8 f7dcec'},
 {n:'Piaga',      r:'100c06 2c1c0b 563212 885118 b57e2a d9b254 f8e9a6', m:'14100a 332410 5c451c 87692e b09248 d2ba72 f3e6b0'}
];
const RAMPS = [];
RAMPS[M.BONE]=ramp('1c110d 402b20 70533d a0815f cbae85 e9d6b0 fff8e0');
RAMPS[M.CHITIN]=ramp('08070c 171320 292338 413a59 645b82 968db0 dcd7ea');
RAMPS[M.CHAR]=ramp('070505 150d0c 271614 3e241d 5b3527 804f38 b8835c');
RAMPS[M.GLASS]=ramp('08161e 0f2d3b 1c4e60 33798c 60a9b7 a2d9dc f0ffff');
RAMPS[M.MOLD]=ramp('0b0f0b 1c241a 364531 586a4b 84936a b3bc92 e9ebc9');
RAMPS[M.CAMO]=ramp('060a0c 0d1719 162629 213a3d 335356 547a79 93b4ae');
RAMPS[M.GUM]=ramp('060205 10030a 1f0611 360a1a 561326 7e2434 b04a50');
RAMPS[M.EYE]=ramp('3a2410 6e4a20 b08030 e4b84c f8df80 fff4c0 ffffff');
RAMPS[M.ACID]=ramp('132207 2a470a 4a7610 78a61a aed431 dcf566 fdffd8');
RAMPS[M.RAD]=ramp('1d0c30 3f1670 6d28b0 9b4be4 c288ff e4c6ff ffffff');
RAMPS[M.FIRE]=ramp('5a1200 8e2200 cc4300 f47214 ffa636 ffdc78 fffcd8');
RAMPS[M.METAL]=ramp('080b0e 141c22 25333d 3b505c 5c7684 8faab5 dcebee');
RAMPS[M.EGG]=ramp('2a1512 57302a 8a5a4c b88a74 d9b59a f0dac0 fffaea');
RAMPS[M.HEART]=ramp('3a0208 6e0610 a80c1a dc1f2a ff4a44 ff8a74 ffd8c0');
RAMPS[M.BLACK]=ramp('020102 020102 040203 060304 0a0506 140a0c 40282c');
RAMPS[M.IRIS]=ramp('4a0a00 861800 c43000 f05a10 ff8a30 ffc060 fff0b0');
RAMPS[M.ORGAN]=ramp('2a0610 520c1a 861828 b83038 dc5a50 f49078 ffd0b0');
RAMPS[M.HGLOW]=ramp('0a3040 0f5068 1a80a0 38b0cc 78dcec b8f6fa ffffff');
const EMIT = new Uint8Array(32); for (const k of [M.ACID,M.RAD,M.FIRE,M.HGLOW,M.IRIS]) EMIT[k]=1;
const WET = new Uint8Array(32); for (const k of [M.FLESH,M.GUM,M.EYE,M.HEART,M.ORGAN,M.GLASS,M.ACID,M.EGG]) WET[k]=1;
const TEX = new Float32Array(32).fill(.7); TEX[M.BONE]=.5; TEX[M.EYE]=0; TEX[M.GLASS]=.3; TEX[M.CHAR]=1.4; TEX[M.MOLD]=1.8; TEX[M.CAMO]=1.5; TEX[M.RAD]=.4; TEX[M.FLESH]=1; TEX[M.BLACK]=0; TEX[M.METAL]=.35;
let strain = 0;
function setStrain(i){strain=i;RAMPS[M.FLESH]=ramp(STRAINS[i].r);RAMPS[M.MEMB]=ramp(STRAINS[i].m)}
setStrain(0);

const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);
const TAU=Math.PI*2, {sin,cos,abs,min,max,floor,ceil,hypot,atan2,sqrt,PI}=Math;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(a,b,c)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};

class Buf{
 constructor(w,h){this.w=w;this.h=h;const n=w*h;this.z=new Float32Array(n);this.a=new Float32Array(n);this.b=new Float32Array(n);this.c=new Float32Array(n);this.t=new Float32Array(n);this.m=new Uint8Array(n);this.id=0;this.glows=[];this.cv=document.createElement('canvas');this.cv.width=w;this.cv.height=h;this.cx=this.cv.getContext('2d');this.img=this.cx.createImageData(w,h)}
 clear(){this.z.fill(-1e9);this.m.fill(0);this.id=0;this.glows.length=0}
 ell(x,y,z,rx,ry,rot,mat){
  const {w,h,z:Z}=this,id=++this.id;rx=max(rx,.75);ry=max(ry,.75);
  const R=max(rx,ry),rz=min(rx,ry),cs=cos(rot),sn=sin(rot);
  const x0=max(0,ceil(x-R)),x1=min(w-1,floor(x+R)),y0=max(0,ceil(y-R)),y1=min(h-1,floor(y+R));
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
   const dx=px-x,dy=py-y,u=(dx*cs+dy*sn)/rx,v=(-dx*sn+dy*cs)/ry,d=u*u+v*v;if(d>=1)continue;
   const q=sqrt(1-d),zz=z+q*rz,i=py*w+px;if(zz<=Z[i])continue;
   let a=u/rx,b=v/ry,c=q/rz;const l=1/hypot(a,b,c);a*=l;b*=l;
   Z[i]=zz;this.m[i]=mat;this.a[i]=a*cs-b*sn;this.b[i]=a*sn+b*cs;this.c[i]=c*l;
   this.t[i]=this.fib?hash(floor((px*this.fx+py*this.fy)/1.4),this.fib,floor(this.ft*7))*.9-.5:hash(floor(u*rx/1.5),floor(v*ry/1.5),id)-.5;
  }}
 tri(ax,ay,bx,by,cx,cy,z,nx,ny,mat){
  const {w,h,z:Z}=this,x0=max(0,floor(min(ax,bx,cx))),x1=min(w-1,ceil(max(ax,bx,cx))),y0=max(0,floor(min(ay,by,cy))),y1=min(h-1,ceil(max(ay,by,cy)));
  const D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(D)<.01)return;const nz=sqrt(max(0,1-nx*nx-ny*ny));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const p=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/D,q=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/D;if(p<0||q<0||p+q>1)continue;
   const i=y*w+x;if(z<=Z[i])continue;Z[i]=z;this.m[i]=mat;this.a[i]=nx;this.b[i]=ny;this.c[i]=nz;this.t[i]=hash(x>>1,y>>1,7)-.5;
  }}
 glow(x,y,r,col,a=1){this.glows.push([x,y,r,col,a])}
 // rim: colore della luce fredda di controluce
 shade(rim=[92,150,150],dim=0,LA=null){
  const {w,h,z:Z,m,a:A,b:B,c:C,t:T}=this,o=this.img.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   const k=m[i],j=i*4;if(!k){o[j+3]=0;continue}
   const a=A[i],b=B[i],c=C[i],by=BAYER[(y&3)*4+(x&3)];let L;
   if(EMIT[k])L=2.2+c*3.4+T[i]*TEX[k]+by*.6;
   else{
    const l=-.42*a-.7*b+.56*c;
    L=.35+max(0,l*.8+.2)*5+T[i]*TEX[k]+by*.55-dim;
    const z=Z[i];
    if(y>1&&Z[i-w-w]-z>2)L-=.9; if(x>1&&Z[i-2]-z>2)L-=.6; if(y<h-1&&x<w-1&&Z[i+w+1]-z>3)L-=.5;
    if(LA)L-=(1-LA[i])*2.7;
    if(c<.28)L-=.7; if(z<-14&&!LA)L-=1;
    if(k===1||k===18||k===7||k===4){L-=.75+max(0,b)*1.1;L+=(T[i]>.36?-.9:0)}
    if(WET[k]&&-.36*a-.58*b+.73*c>.982&&T[i]>-.3)L=k===1?5.2+by:6;
   }
   let q=L<0?0:L>6?6:L|0;const p=RAMPS[k][q];
   if(k===M.CAMO&&((x+y)&1)&&q<4){o[j+3]=0;continue}
   let r=p[0],g=p[1],bl=p[2];
   if(!EMIT[k]&&a>.5&&b<.45&&(x===w-1||Z[i+1]<-1e8||(!LA&&Z[i]-Z[i+1]>9))){r=r*.45+rim[0]*.6;g=g*.45+rim[1]*.6;bl=bl*.45+rim[2]*.6}
   o[j]=r;o[j+1]=g;o[j+2]=bl;o[j+3]=255;
  }
  this.cx.putImageData(this.img,0,0);
 }
 drawGlows(cx){cx.globalCompositeOperation='lighter';for(const[x,y,r,c,a]of this.glows){const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${c},${.55*a})`);g.addColorStop(.4,`rgba(${c},${.2*a})`);g.addColorStop(1,`rgba(${c},0)`);cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2)}cx.globalCompositeOperation='source-over'}
}

// Penna: disegna in coordinate del corpo (0,0 = terra sotto il baricentro)
class Pen{
 constructor(b,x,y,s=1,f=1,z=0){Object.assign(this,{b,x,y,s,f,z})}
 X(x){return this.x+this.f*this.s*x} Y(y){return this.y+this.s*y}
 e(x,y,z,rx,ry,rot,m){this.b.ell(this.X(x),this.Y(y),this.z+z*this.s,rx*this.s,ry*this.s,rot*this.f,m)}
 o(x,y,z,r,m){this.e(x,y,z,r,r,0,m)}
 tri(ax,ay,bx,by,cx,cy,z,nx,ny,m){this.b.tri(this.X(ax),this.Y(ay),this.X(bx),this.Y(by),this.X(cx),this.Y(cy),this.z+z*this.s,nx*this.f,ny,m)}
 glow(x,y,r,c,a){this.b.glow(this.X(x),this.Y(y),r*this.s,c,a)}
 // tubo su curva quadratica
 tube(ax,ay,bx,by,cx,cy,r0,r1,m,z0=0,z1=z0,wob=0,ph=0){
  const len=hypot(bx-ax,by-ay)+hypot(cx-bx,cy-by),n=max(2,min(130,ceil(len*this.s/max(.7,(r0+r1)*.09*this.s))));
  const B=this.b,dl=hypot(cx-ax,cy-ay)||1;B.fib=++B.id;B.fx=-(cy-ay)/dl;B.fy=(cx-ax)/dl*this.f;B.fx*=this.f*this.f;
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,w=wob?sin(t*5+ph)*wob*t:0;let x=u*u*ax+2*u*t*bx+t*t*cx,y=u*u*ay+2*u*t*by+t*t*cy;
   if(w){const dx=cx-ax,dy=cy-ay,l=hypot(dx,dy)||1;x+=-dy/l*w;y+=dx/l*w}
   B.ft=t;this.o(x,y,lerp(z0,z1,t),lerp(r0,r1,t),m)}
  B.fib=0;
 }
 seg(ax,ay,bx,by,r0,r1,m,z0,z1){this.tube(ax,ay,(ax+bx)/2,(ay+by)/2,bx,by,r0,r1,m,z0,z1)}
 spike(x,y,ang,len,r,m,z=0,curve=0){const ex=x+cos(ang)*len,ey=y+sin(ang)*len,mx=(x+ex)/2-sin(ang)*curve*len,my=(y+ey)/2+cos(ang)*curve*len;this.tube(x,y,mx,my,ex,ey,r,.3,m,z,z)}
 eye(x,y,z,r,look,open=1,iris=M.IRIS){
  this.e(x,y,z,r*1.22,r*1.22,0,M.GUM);
  if(open<.25){this.e(x,y,z+r*.7,r,r*.3,0,M.FLESH);return}
  this.e(x,y,z+r*.5,r,r*open,0,M.EYE);
  const lx=cos(look)*r*.32,ly=sin(look)*r*.3;
  this.e(x+lx,y+ly,z+r*1.15,r*.56,r*.56*open,0,iris);
  if(r*this.s>1.6)this.e(x+lx*1.25,y+ly*1.25,z+r*1.6,r*.24,r*.42*open,0,M.BLACK);
 }
}
function knee(hx,hy,fx,fy,l1,l2,dir){const d=clamp(hypot(fx-hx,fy-hy),.1,(l1+l2)*.995),b=atan2(fy-hy,fx-hx),a=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));return[hx+l1*cos(b+dir*a),hy+l1*sin(b+dir*a)]}

function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// riempie w x h con una rampa retinata: fn(x,y) -> 0..1 oppure [0..1, rampa]
function dither(w,h,ram,fn){const c=mkCanvas(w,h),x=c.getContext('2d'),d=x.createImageData(w,h);for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i+=4){let v=fn(k,j),r=ram;if(v.length){r=v[1];v=v[0]}const q=clamp(floor(v*r.length+BAYER[(j&3)*4+(k&3)]*.9),0,r.length-1),p=r[q];d.data[i]=p[0];d.data[i+1]=p[1];d.data[i+2]=p[2];d.data[i+3]=255}x.putImageData(d,0,0);return c}
