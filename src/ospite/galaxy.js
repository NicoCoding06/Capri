// La mappa galattica: solo disegno. 1 unità di mappa = 1 pixel logico a zoom 1.
// Settori attesi: raggio 55-80; pianeti: size 4-9 (raggio a zoom 1); galassie: raggio 350-700.
// fog(x,y): 1 = buio totale, 0 = visibile. currents: tratto da (x,y) a (x+dx,y+dy); se corto (<=2) è solo una direzione.
const GalaxyMap=(()=>{
const U32=c=>255<<24|c[2]<<16|c[1]<<8|c[0],R32=s=>ramp(s).map(U32);
const sm=(a,b,x)=>ease(clamp((x-a)/(b-a)));
const PM=40,RV=41,RM=42; // pixel già colorato; carne dello sciame rivale e sua membrana
// spazio: 5 tinte per 9 livelli
const SPACE=['020306 03060a 050b11 08131b 0c1f29 123039 1c4a50 336f70 6ba39a','030208 06040e 0b0818 140e26 201638 32224e 4c346a 74548c b48cc0','050204 0a0306 14060a 240a10 3c1018 5c1822 842430 b2404a e88878','02040a 040812 07101f 0c1b32 13294a 1e3d68 30588c 5484b4 9cc4e0','060404 0c0808 160e0c 281a14 42301f 684e30 987848 c8a86c f4dca8'].map(R32);
const DARK=R32('010102 030206 07040d 0c0716 140b22 1f1132');
const BIO={
 umido:['071219 0b1f2a 10303c 174552','16281a 223c22 34532c 4d6c38 72884c a0a672',[90,170,160],.53],
 desertico:['1d1008 2a180c 382212 4a2f1a','3a2010 563218 784a24 9c6632 be8848 deb478',[220,150,90],.36],
 glaciale:['16283a 22405a 356080 5688a4','4c6478 6c889c 90aaba b2c8d2 d2e2e8 f4fafc',[150,200,230],.5],
 morente:['1a0626 3a0c50 6a1a88 a040c8','0e0a12 1a1420 2a2032 3c2e46 54425e 746080',[190,90,190],.42],
 vulcanico:['7a1a04 c03a08 f07018 ffb040','0c0a0c 181416 282024 3a3034 524448 74625e',[240,120,60],.4],
 fungino:['0a1418 10242a 183a3c 22544e','1a1622 2e2438 4a3854 6e5470 98748a c8a4a4',[150,140,180],.44],
 oceanico:['04121e 08243a 0c3c5c 14608a','28402c 40603a 68844c 94a468 c0c08c e4e0b8',[80,160,220],.62],
 abissale:['020408 040a14 081424 0e2238','06080e 0c121c 141e2c 20303e 344a54 507470',[60,110,140],.5]};
for(const k in BIO)BIO[k]={w:ramp(BIO[k][0]),l:ramp(BIO[k][1]),a:BIO[k][2],s:BIO[k][3]};
// rumore ripetibile 256
const N1=new Float32Array(65536),N2=new Float32Array(65536);
(()=>{const g=(s,p)=>{const r=rng(s),a=new Float32Array(p*p);for(let i=0;i<p*p;i++)a[i]=r();return(x,y)=>{const u=x/256*p,v=y/256*p,X=floor(u),Y=floor(v),e=ease(u-X),f=ease(v-Y),q=(i,j)=>a[(j%p)*p+i%p];return lerp(lerp(q(X,Y),q(X+1,Y),e),lerp(q(X,Y+1),q(X+1,Y+1),e),f)}};
 const o=[g(1,4),g(2,9),g(3,19),g(4,41)],d=[g(5,6),g(6,15),g(7,37)];for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i++){const wx=(x+o[2](x,y)*22+256)%256,wy=(y+o[1](x,y)*26+256)%256;N1[i]=o[0](wx,wy)*.46+o[1](wx,wy)*.28+o[2](x,y)*.17+o[3](x,y)*.09;N2[i]=min(1,abs(d[0](wx,y)*2-1)*1.35+abs(d[1](x,wy)*2-1)*.42+abs(d[2](x,y)*2-1)*.16)}})();
// stelle in una piastrella 256
const SPA=new Uint8Array(65536);{const r=rng(77);for(let i=0;i<65536;i++)SPA[i]=r()*256}
const STARS=(()=>{const r=rng(99),o=[];for(let i=0;i<520;i++)o.push({x:r()*[331,277,223][i%3]|0,y:r()*[293,239,317][i%3]|0,W:[331,277,223][i%3],H:[293,239,317][i%3],q:r(),l:i%3,big:r()>.965,c:[(0xffd8d0b0|0),(0xffe8e4dc|0),(0xffb8a890|0),(0xff90b0e0|0),(0xffe0c8a0|0)][r()*5|0],ph:r()*TAU});return o})();
const dim=(c,k)=>255<<24|((c>>>16&255)*k|0)<<16|((c>>>8&255)*k|0)<<8|((c&255)*k|0);
const col3=c=>{if(Array.isArray(c))return c;if(typeof c!=='string')return[130,200,220];if(c[0]==='#'){const h=c.length===4?[...c.slice(1)].map(q=>q+q).join(''):c.slice(1);return hex(h)}const m=c.match(/[\d.]+/g);return m&&m.length>2?m.slice(0,3).map(Number):[130,200,220]};
const ORG={cuore:'cuore',heart:'cuore',polmone:'polmone',lung:'polmone',stomaco:'stomaco',stomach:'stomaco',nervo:'nervo',nerve:'nervo',cervello:'nervo',utero:'utero',grembo:'utero',womb:'utero',fegato:'fegato',liver:'fegato',occhio:'occhio',eye:'occhio',ghiandola:'ghiandola',gland:'ghiandola'};
const FL=M.FLESH,ME=M.MEMB,OG=M.ORGAN,GU=M.GUM,BO=M.BONE,MT=M.METAL,HG=M.HGLOW,AC=M.ACID,BK=M.BLACK,GS0=M.EGG;
const TXW=128,TXH=64,tex=new Map();let texBudget=0;
function planetTex(p){const k=p.seed+'|'+p.biome;let t=tex.get(k);if(t)return t;if(texBudget<=0)return null;texBudget--;
 const f=Geo.field(p.seed),e=new Float32Array(TXW*TXH),d=new Float32Array(TXW*TXH);for(let j=0,i=0;j<TXH;j++){const la=(.5-(j+.5)/TXH)*PI,c=cos(la),y=sin(la);for(let x=0;x<TXW;x++,i++){const lo=(x/TXW-.5)*TAU,X=c*sin(lo),Z=c*cos(lo);e[i]=f.el(X,y,Z);d[i]=f.m(X*7+3,y*7,Z*7)*.6+f.n(X*17,y*17,Z*17+7)*.4}}
 t={e,d};tex.set(k,t);if(tex.size>160)tex.delete(tex.keys().next().value);return t}

class GalaxyMap{
 constructor(w,h){this.resize(w,h);this.K=drawHost.kit;this.fr=0;this.ms=5}
 resize(w,h){w|=0;h|=0;this.w=w;this.h=h;this.b=new Buf(w,h);this.c=new Uint32Array(w*h);this.bg=new Uint32Array(w*h);this.ck='';this.lt=-1;this.cv=document.createElement('canvas');this.cv.width=w;this.cv.height=h;this.cx=this.cv.getContext('2d');this.img=this.cx.createImageData(w,h);this.px=new Uint32Array(this.img.data.buffer);
  this.gs=10;this.gw=ceil(w/this.gs)+2;this.gh=ceil(h/this.gs)+2;const n=this.gw*this.gh;this.gL=new Float32Array(n);this.gV=new Float32Array(n);this.gS=new Float32Array(n);this.gE=new Float32Array(n);this.gF=new Float32Array(n);this.gG=new Float32Array(n);this.fk=''}
 toScreen(x,y,cam){return[(x-cam.x)*cam.zoom+this.w/2,(y-cam.y)*cam.zoom+this.h/2]}
 rad(p,z){const s=(p.size||6)*(p.nest?1.25:1);return max(z<.55?1.8:2.6,s*(z<1?z**.85*1.18:1.18*z**1.02))}
 pick(px,py,cam,model){const z=cam.zoom,D=(x,y)=>{const s=this.toScreen(x,y,cam);return hypot(s[0]-px,s[1]-py)};let best=null,bs=1;const far=z<.5;
  const mv=(L,kind)=>{for(const o of L||[]){const q=this.arc(o),d=D(q[0],q[1])/(far?9:13);if(d<bs){bs=d;best={kind,id:o.id}}}};
  for(const p of model.planets||[]){if(far&&!p.nest&&!p.alarm&&!p.selected)continue;const d=D(p.x,p.y)/max(far?9:15,this.rad(p,z)*1.35+6);if(d<bs){bs=d;best={kind:'planet',id:p.id}}}
  if(!best||bs>.45){mv(model.spores,'spore');mv(model.fleets,'fleet')}
  if(best)return best;bs=1.15;for(const s of model.sectors||[]){const d=D(s.x,s.y)/max(20,s.r*z);if(d<bs){bs=d;best={kind:'sector',id:s.id}}}return best}
 // le spore e le flotte seguono un arco
 arc(o,u=o.u){const dx=o.bx-o.ax,dy=o.by-o.ay,s=((o.id+'').length*7+(+o.id||0))%2?1:-1,k=sin(clamp(u)*PI)*.13*s;return[o.ax+dx*u-dy*k,o.ay+dy*u+dx*k]}

 // ---- campi lenti su griglia larga: luce della galassia, tinte dei territori, nebbia ----
 fields(m,cam,t){
  const{gs,gw,gh,w,h,gL,gV,gS,gE,gF,gG}=this,z=cam.zoom,far=1-sm(.45,1.5,z);gL.fill(0);gV.fill(0);gS.fill(0);gE.fill(0);gG.fill(0);
  const vis=(m.galaxies||[]).filter(g=>hypot(max(0,abs(g.x-cam.x)-w/2/z),max(0,abs(g.y-cam.y)-h/2/z))<g.r*1.5);
  for(let j=0,i=0;j<gh;j++)for(let k=0;k<gw;k++,i++){const X=(k*gs-w/2)/z+cam.x,Y=(j*gs-h/2)/z+cam.y;let L=1.15,V=.35,G=0;
   for(const g of vis){const dx=X-g.x,dy=(Y-g.y)*1.12,d=sqrt(dx*dx+dy*dy)/g.r,a=atan2(dy,dx);if(d>1.6)continue;const s=abs(floor(+g.seed||+g.id||1))%7,arms=2+s%3,tw=(s%2?1:-1)*(3+s*.25),w1=cos(a*arms+Math.log(d+.12)*tw*arms*.62+t*.012+s),core=Math.exp(-d*d*30),disc=max(0,1-d)**.8;
    L+=(core*3+disc*(.3+max(0,w1)**1.6*6.2))*(.3+.7*far);V+=disc*(.35-w1*.5);G+=(core*.55+disc*max(0,w1-.6)*.5)*far}
   gL[i]=L;gV[i]=V;gG[i]=G}
  const spl=(A,x,y,r,v)=>{const X=(x-cam.x)*z+w/2,Y=(y-cam.y)*z+h/2,R=r*z/gs,cx=X/gs,cy=Y/gs;if(cx<-R||cy<-R||cx>gw+R||cy>gh+R)return;for(let j=max(0,ceil(cy-R));j<=min(gh-1,cy+R);j++)for(let k=max(0,ceil(cx-R));k<=min(gw-1,cx+R);k++){const d=1-((k-cx)**2+(j-cy)**2)/(R*R);if(d>0)A[j*gw+k]+=d*d*v}};
  for(const s of m.sectors||[]){if(s.state==='organo')spl(gS,s.x,s.y,s.r*1.7,1.3+sin(t*2.4)*.12);else if(s.state==='mio')spl(gS,s.x,s.y,s.r*1.5,.75)}
  for(const p of m.planets||[]){if(p.owner==='swarm')spl(gS,p.x,p.y,p.nest?95:52,(p.nest?1.5:.8)+sin(t*2.4+p.x*.01)*.1);else if(p.owner==='rival')spl(gV,p.x,p.y,60,1.3);else if(p.owner==='race')spl(gE,p.x,p.y,56,.55+(p.threat||0)*.5);if(p.campaign>0)spl(gS,p.x,p.y,42,.3+p.campaign*.6)}
  for(const c of m.currents||[]){let l=hypot(c.dx,c.dy);const f=l<=2?70/(l||1):1,n=ceil(l*f/22);for(let i=0;i<=n;i++)spl(gL,c.x+c.dx*f*i/n,c.y+c.dy*f*i/n,30,.75)}
  this.fr++;const key=(cam.x*z/6|0)+','+(cam.y*z/6|0)+','+(z*50|0);if(m.fog){if(key!==this.fk||this.fr%24===0){this.fk=key;this.ox=0;this.oy=0;for(let j=0,i=0;j<gh;j++)for(let k=0;k<gw;k++,i++)gF[i]=clamp(+m.fog((k*gs-w/2)/z+cam.x,(j*gs-h/2)/z+cam.y)||0)}}else gF.fill(0)}

 // ---- pianeta: sfera illuminata con la sua geografia ----
 globe(p,X,Y,R,t,o){
  const{w,h}=this,Z=this.b.z,Mt=this.b.m,C=this.c,B=BIO[p.biome]||BIO.umido,T=R>3.2?planetTex(p):null,x0=max(0,floor(X-R*1.22)),x1=min(w-1,ceil(X+R*1.22)),y0=max(0,floor(Y-R*1.22)),y1=min(h-1,ceil(Y+R*1.22)),rot=t*.05*((p.seed%5)*.12+.7)+p.seed,cr=cos(rot),sr=sin(rot),tl=((p.seed*37)%100/100-.5)*.7,ct=cos(tl),st=sin(tl);
  const e=o.eat,RP=o.rv?this.rvF:RAMPS[FL],kn=clamp(.25+(p.known??1)*.9),ash=p.owner==='rasa',lit=p.owner==='race',al=B.a,sd=[cos(p.seed*1.7)*.75,sin(p.seed*2.3)*.6,.45],sl=hypot(...sd),zb=o.z||0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=(x-X)/R,b=(y-Y)/R,r2=a*a+b*b,i=y*w+x,by=BAYER[(y&3)*4+(x&3)];
   if(r2>=1){if(R<3||ash)continue;const q=sqrt(r2),k=max(0,1-(q-1)*R/max(1.4,R*.13))*(.55-a*.45-b*.5)*kn;if(k>by*.9+.45&&Z[i]<zb-3){const u=.35+k*.5;C[i]=e>.75?U32([RP[3][0]*u,RP[3][1]*u,RP[3][2]*u]):U32([al[0]*u,al[1]*u,al[2]*u]);Mt[i]=PM;Z[i]=zb-4}continue}
   const c=sqrt(1-r2);if(zb+c*R<=Z[i])continue;const la=clamp(-.55*a-.62*b+.56*c+.06);let r,g,bl;
   const y2=-b*ct-a*st,x2=a*ct-b*st,u=x2*cr+c*sr,v=-x2*sr+c*cr,ti=T?min(TXH-1,(.5-Math.asin(clamp(y2,-1,1))/PI)*TXH|0)*TXW+((atan2(u,v)/TAU+.5)*TXW|0)%TXW:0,el=T?T.e[ti]:.4+hash(x*.7,y*.7,p.seed)*.3,d=T?T.d[ti]:hash(x,y,p.seed);
   // fronte della carne: parte da un punto e mangia la sfera
   let f=-1;if(e>0){const cs=(u*sd[0]+y2*sd[1]+v*sd[2])/sl;f=e*2.25-.12-(1-cs)-(d-.5)*.5}
   if(f>0){const d2=T?T.d[(ti+1)%(TXW*TXH)]:d,vn=abs(((d*3.1+el*2)%1)-.5);let L=.5+la*3.7+(d-d2)*9+by*.75+sin(t*3-f*6+p.seed)*.35;if(vn<.09)L-=1.5;else if(vn<.17)L+=.8+sin(t*4+el*30)*.4;if(f<.06)L+=1.2;if(L<.8)L=.8+by*.4;const q=RP[L>6?6:L|0];r=q[0];g=q[1];bl=q[2]}
   else{const s=el-B.s;let q;if(ash){const cr2=abs(d*2-1);let L=.6+la*3+(el-.45)*5+by*.7;q=[[10,9,11],[20,18,21],[36,32,36],[56,50,53],[80,72,72],[110,100,96]][clamp(L|0,0,5)];r=q[0];g=q[1];bl=q[2];if(cr2<.08){const k=.6+.4*sin(t*1.6+el*20);r=210*k;g=70*k;bl=18}if(cr2<.13&&cr2>=.08){r*=.3;g*=.3;bl*=.3}}
    else{const ice=abs(y2)>.84-d*.14&&p.biome!=='vulcanico'&&p.biome!=='desertico'&&p.biome!=='morente';q=s<0?B.w[clamp(3+floor(s*26+by*.8),0,3)]:B.l[clamp(floor(s*17+(d-.5)*3+by*.7+(ice?3:0)),0,5)];let m=floor(la*6+by*.9)/6;if(m<.08)m=.08;if(s<0&&la>.9&&p.biome!=='vulcanico')m=1.6;if(p.biome==='vulcanico'&&s<0)m=max(m,.55+.3*sin(t*1.4+d*18));if(p.biome==='morente'&&s<0)m=max(m,.6);r=q[0]*m;g=q[1]*m;bl=q[2]*(m+.03);
     // nuvole
     const cl=T&&B.s>.42?T.d[(ti+(t*1.3|0)+TXW*9)%(TXW*TXH)]:0;if(cl>.63&&la>.1){r=lerp(r,al[0]*la+40,.5);g=lerp(g,al[1]*la+44,.5);bl=lerp(bl,al[2]*la+48,.5)}
     if(lit&&s>0&&d>.52&&hash(ti%TXW,ti/TXW|0,p.seed)>.62){if(la<.38){r=o.cl[0]*.55+110;g=o.cl[1]*.5+80;bl=o.cl[2]*.45+30}else if(R>7){r=r*.5+80;g=g*.5+80;bl=bl*.5+80}}}
    if(f>-.07&&e>.02){const n=hash(x>>0,y>>0,t*6|0);if(n>.86){r=255;g=130+n*70;bl=40}else{r=r*.5+30;g*=.45;bl*=.45}}}
   if(a>.55&&b<.5&&r2>.8&&f<=0){r=r*.5+al[0]*.3;g=g*.5+al[1]*.3;bl=bl*.5+al[2]*.3}
   if(kn<1){const s=(r+g+bl)/3;r=lerp(s*.55,r,kn);g=lerp(s*.6,g,kn);bl=lerp(s*.7+6,bl,kn);if(kn<.45&&((y+(t*5|0))%5===0))r*=.6,g*=.6,bl*=.6}
   C[i]=(255<<24|min(255,bl)<<16|min(255,g)<<8|min(255,r))>>>0;Mt[i]=PM;Z[i]=zb+c*R}}
 dot(x0,y0,z,c){const x=x0|0,y=y0|0;if(x<0||y<0||x>=this.w||y>=this.h)return;const i=y*this.w+x;if(z<=this.b.z[i])return;this.b.z[i]=z;this.b.m[i]=PM;this.c[i]=c}
 line(ax,ay,bx,by,z,c,step=1,ph=0){const n=ceil(max(abs(bx-ax),abs(by-ay)));for(let i=0;i<=n;i++)if(step===1||((i+ph)%step+step)%step<step*.5)this.dot(lerp(ax,bx,i/n),lerp(ay,by,i/n),z,c)}

 // tendine di carne tra due punti dello schermo, con impulsi che viaggiano
 tendon(ax,ay,bx,by,r,t,sd,strands,z,mats=[FL,ME]){const dx=bx-ax,dy=by-ay,L=hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,K=this.K;if(max(ax,bx)<-20||max(ay,by)<-20||min(ax,bx)>this.w+20||min(ay,by)>this.h+20)return;
  const base=(sd%2?1:-1)*L*(.1+(sd%5)*.022);for(let s=0;s<strands;s++){const o=strands>1?s/(strands-1)-.5:0,k=s?.62:1;K.rope((u,q)=>{const e=sin(u*PI),w=sin(u*7+sd+s*2.1-t*.9)*r*1.5*e+sin(u*15-t*1.4+s*3)*r*.5*e,off=base*e+o*r*4.2*sin(u*PI*(2+s%2)+sd+s)+w*(s?1.3:.7);q.x=ax+dx*u+nx*off;q.y=ay+dy*u+ny*off;q.z=z+(s?sin(u*9+s*2)*r:0);const pu=((u*(L/70)-t*(.42+s*.07)+sd*.37+s*.31)%1+1)%1,b=pu<.16?sin(pu/.16*PI):0;q.r=max(.55,r*k*(.62+.75*(2*u-1)**4+b*.75+.1*sin(u*L*.35+s)))},L*1.08,s%3===1?mats[1]:mats[0],{p:7,st:.42},sd+s);
   if(!s&&r>1.2){K.lod(1);for(let j=0;j<floor(L/26);j++){const u=(j+.6)/(L/26),e=sin(u*PI),off=base*e+sin(u*7+sd-t*.9)*r*1.05*e;K.ten(ax+dx*u+nx*off,ay+dy*u+ny*off,z-1,atan2(ny,nx)+(j%2?0:PI)+sin(j*3)*.5,r*(4+j%3*2.4),r*.42,j%2?mats[0]:mats[1],j*2+sd,{curl:sin(j*5)*2,suck:0})}K.lod(0)}}
  // globulo luminoso
  for(let j=0;j<max(1,L/70|0);j++){const u=((t*.42*70/L+j/max(1,L/70|0)+sd*.13)%1+1)%1,e=sin(u*PI),off=base*e;this.b.glow(ax+dx*u+nx*off,ay+dy*u+ny*off,r*4.5,mats[0]===FL?'255,90,60':'190,220,70',.32)}}

 // ---- settore digerito: un organo solo, che batte ----
 organ(kind,X,Y,R,t,sd,zoom){
  const K=this.K,s=R/30,P=new Pen(this.b,X,Y,s,1,14),fq=s<1?s**.7:s**.55,lod=s<.55?1:0;K.begin(P,t,fq,lod);
  const V=(pts,r0,r1,m=OG,zz=12,p=7)=>{const n=pts.length-1;let len=0;for(let i=0;i<n;i++)len+=hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);K.rope((u,q)=>{const x=min(n-.001,u*n),i=x|0,f=x-i,a=pts[i],b=pts[i+1],a0=pts[i-1]||a,b1=pts[i+2]||b,c=(p0,p1,p2,p3)=>.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f*f*f);q.x=c(a0[0],a[0],b[0],b1[0]);q.y=c(a0[1],a[1],b[1],b1[1]);q.z=(a[2]??zz)*(1-f)+(b[2]??zz)*f;q.r=lerp(r0,r1,u)*(1+.16*sin(u*len*.35-t*4+sd))},len,m,{p,w:3,st:.36},sd+pts.length)};
  const L=(ax,ay,bx,by,u,l,m,p,z=0,k=1,bend=0,o)=>K.D(K.G(ax,ay,z,bx,by,z,u,l,bend,0,sd,k),m,{p,w:4,...o}),B=K.blob;
  // radici che escono dall'organo
  const n=lod?6:9;for(let i=0;i<n;i++){const a=i*TAU/n+sd;K.ten(cos(a)*17,sin(a)*17,-9,a,24+(i%3)*9,2.9-(i%3)*.7,i%3?FL:ME,i*1.7+sd,{curl:sin(i*2+sd)*1.7,suck:0,sp:.6})}
  if(kind==='cuore'){const q=(t*.95+sd*.1)%1,b=Math.exp(-(((q-.1)/.055)**2))+.65*Math.exp(-(((q-.33)/.06)**2)),k=1+b*.085,k2=1+Math.exp(-(((q-.97)/.05)**2))*.1;
   V([[-4,-12,4],[-7,-24,2],[2,-34,2],[15,-33,0],[21,-22,-4],[22,-8,-9]],5,3.6,OG,4,3);V([[-12,-8,2],[-15,-20,0],[-15,-34,-2]],4.2,3.4,ME,2,3);V([[3,-12,9],[7,-21,9],[-3,-27,8],[-20,-25,2]],4.4,2.4,FL,8,3);
   L(-9,-16,13,28,[8,15,17.5,15,9,1.5],[8,14,16.5,14,8,1.5],FL,7,0,k,-1.5);L(-15,-10,-1,21,[4,10,11,7,2],[4,9,10,6,2],FL,7,3,k,2);B(-14*k2,-12,9,8.5*k2,7*k2,.5,OG,1,{p:13});B(9,-11*k2,8,8*k2,7*k2,-.5,OG,2,{p:13});
   V([[-5,-9,20],[-1,2,20*k],[4,13,18*k],[12,24,9]],1.7,.6,ME,18);V([[-1,2,20*k],[-9,7,17],[-14,16,10]],1.1,.5,GU,18);V([[2,8,20*k],[10,9,17],[17,15,8]],1.1,.4,ME,18);if(!lod){V([[4,13,19*k],[-2,18,15],[-5,24,8]],.9,.4,GU,17);V([[8,-6,17],[14,1,14],[19,2,8]],.9,.4,GU,16)}
   this.b.glow(X+2*s,Y+4*s,(38+b*12)*s,'255,60,50',.35+b*.4)}
  else if(kind==='polmone'){const q=sin(t*.8+sd),k=1+q*.07;
   for(const e of[-1,1]){const u=[4*k,11*k,14.5*k,16*k,14*k,5],l=[3,5.5*k,7*k,8*k,7*k,3];L(e*8,-23,e*15*k,26,e<0?l:u,e<0?u:l,FL,5,e<0?0:2,1,0,{m2:ME});if(!lod)for(let i=0;i<20;i++){const h=hash(i,sd,e+3),h2=hash(i,sd,e+9),yy=-16+i*2.1,W=8+sin((yy+20)/46*PI)*9,xx=e*(4+h*W*k),br=1+.16*sin(t*.8+sd-h*2);B(xx,yy,13.5-h*6,(1.5+h2*1.7)*k*br,(1.3+h2*1.4)*k*br,h*3,i%4===0?OG:i%2?FL:ME,i,{p:0})}L(e*9,-2,e*17,20,[.5,1,.7],[.5,1,.7],GU,0,17,1,e*3)}
   V([[0,-38,9],[0,-28,9],[0,-17,10]],3.6,3.4,BO,9,3);for(const e of[-1,1]){V([[0,-17,11],[e*6,-9,15],[e*11,1,17],[e*13,13,16]],2.6,.8,OG,14,3);V([[e*7,-8,15],[e*15,-9,14],[e*20,-2,10]],1.3,.5,OG,14);V([[e*11,1,17],[e*6,9,16],[e*8,18,13]],1.1,.5,OG,14)}
   for(let i=0;i<14;i++){const u=(t*.16+i/14)%1,a=hash(i,sd,1);if(q>-.6||u>.3)this.dot(X+(sin(i*3+u*6)*5+(a-.5)*22*u)*s,Y-(38+u*34)*s,-20,dim((0xffd0e8c0|0),(1-u)*.8+.1))}this.b.glow(X,Y,36*s,'255,110,90',.28+q*.08)}
  else if(kind==='stomaco'){const pe=t*1.5;
   V([[17,10,-2],[22,20,-3],[8,27,-1],[-8,24,0],[-21,28,-2],[-25,17,-4],[-17,12,-5],[-28,4,-7]],3.6,2.6,ME,-2,3);
   K.rope((u,q)=>{const a=u;q.x=lerp(-6,-9,min(1,a*4))+(a>.25?sin((a-.25)*2.35)*20-(a-.25)*2:0)+(a>.8?(a-.8)*30:0);q.y=-36+a*62-(a>.72?(a-.72)*92:0);q.z=2;const w=1+.09*sin(a*12-pe*1.8);q.r=(a<.2?3.6+a*6:4.8+sin(clamp((a-.2)/.72)*PI)**.8*12.5)*w},96,FL,{p:13,st:.16},sd);
   {const o=1+sin(t*1.3)*.08;B(-1,1,13,10.5*o,8.5,.25,GU,3);B(-1,1.6,16,8.8*o,6.9,.25,AC,4,{p:0});for(let i=0;i<7;i++){const u=(t*.4+i*.143)%1;P.o(-1+sin(i*4)*6,6-u*8,22+i*.1,(1+i%3*.5)*(1-u*.4),i%2?AC:GU)}for(let i=0;i<4;i++)P.e(-6+i*3.4+sin(t*.7+i)*1.5,3+cos(t*.9+i*2)*2.4,20,1.3,.9,i,i%2?BO:GU)}
   V([[-13,-12,13],[-6,-8,17],[5,-10,15],[13,-4,9]],1.3,.5,ME,14);V([[-12,12,13],[-2,14,17],[9,10,15]],1.2,.5,ME,14);this.b.glow(X-1*s,Y+1*s,30*s,'170,230,50',.5)}
  else if(kind==='nervo'){const k=1+sin(t*1.1)*.02;
   V([[4,14,-3],[3,26,-3],[-3,37,-4],[2,48,-6]],5,2.2,OG,-3,3);L(-25,-3,24,-3,[4,13,18,18,13,4],[4,11,15,15,12,5],GU,13,0,k,0,{f:.8});for(let j=0;j<(lod?6:9);j++){const y=-17+j*(lod?5:3.5),W=25*sqrt(max(0,1-((y+3)/18.5)**2)),pu=t*1.6-j*.7;if(W>3)K.rope((u,q)=>{const x=lerp(-W,W,u)*k;q.x=x;q.y=y+sin(x*.75+j*2.4)*1.9+sin(x*.31+j)*1.1;q.z=3+15*sqrt(max(0,1-(x/27)**2-((y+3)/20)**2))+cos(x*.75+j)*.8;q.r=2.05+.35*sin(x*1.1+j*3)+.25*sin(pu+u*9)},W*2.5,j%3===1?ME:j%3?OG:FL,{p:0,st:.36},sd+j)}V([[-23,2,17],[-10,-2,22],[4,1,23],[23,-4,15]],1,.8,BK,20,0);B(13,13,3,10,7.5,.2,FL,3,{p:3,w:2.4});
   for(let i=0;i<(lod?5:9);i++){const a=-PI+.25+i*(lod?.65:.33)+(i%2)*.1,x0=cos(a)*20,y0=-2+sin(a)*15,l=26+(i%3)*10,e=K.ten(x0,y0,-2,a,l,1.7,i%2?ME:OG,i*1.3,{curl:sin(i*4+sd)*1.3,suck:0,sp:.7});const u=(t*.8+hash(i,sd,2))%1;if(u<.6){const v=u/.6,x=lerp(e[0],x0,v)+sin(v*9+i)*2,y=lerp(e[1],y0,v)+cos(v*8+i)*2;P.o(x,y,8,1.1,HG);P.glow(x,y,8,'150,230,255',.7)}else if(u<.72)P.glow(x0*.7,y0*.7,13,'150,220,255',.7*(1-(u-.6)/.12))}
   this.b.glow(X,Y,34*s,'140,190,255',.3+.12*sin(t*6+sin(t*2)*3))}
  else if(kind==='fegato'){const k=1+sin(t*.9+sd)*.025; // lobi pesanti a cuneo, cistifellea, bile che scorre
   L(-29,2,31,-9,[4,15,17,15,10,2],[5,14,15,10,5,2],ME,5,0,k,0,{m2:FL});L(-27,9,6,13,[4,11,12,9,2],[5,12,13,9,2],FL,5,4,k,0,{m2:ME});L(4,-12,3,17,[1.2,1.5,1.1],[1.2,1.5,1.1],GU,0,17,1,2);
   if(!lod)for(let i=0;i<26;i++){const u=hash(i,sd,1),x=-24+u*48,y=(hash(i,sd,2)-.45)*20*(1-u*.45),q=.5+.5*sin(t*1.7-u*7);B(x,y,14-abs(y)*.35,1.3+q*.7,1+q*.5,u*3,i%3?FL:OG,i,{p:0})}
   L(5,8,13,24,[2,5,6.4,5.4,2],[2,5,6.4,5.4,2],AC,13,9,1+sin(t*1.4)*.05);K.lod(0);V([[8,10,16],[2,2,19],[-8,0,19],[-19,-5,14]],1.5,.5,AC,18,0);V([[2,2,19],[7,-6,17],[17,-9,12]],1.1,.4,AC,18,0);V([[-2,-14,8],[-4,-24,4],[4,-33,0]],4.2,3,OG,4,3);V([[12,24,8],[14,32,6],[6,38,2],[-6,36,-2]],2,1.3,GU,4,3);for(let i=0;i<3;i++){const u=(t*.3+i/3)%1;P.o(12+sin(i*3)*2,30+u*24,10,1.3*(1-u*.5),AC)}this.b.glow(X+9*s,Y+16*s,17*s,'170,230,50',.45);this.b.glow(X,Y,34*s,'190,60,40',.25)}
  else if(kind==='occhio'){const lx=sin(t*.43+sd)*6+sin(t*1.9)*.7,ly=cos(t*.31+sd)*4,bl=(t*.13+sd*.1)%1>.965?.08:.86+.08*sin(t*.7); // un solo occhio enorme che scruta la frontiera
   V([[10,10,-8],[22,20,-9],[24,33,-10],[14,44,-10]],6,2.6,OG,-8,3);for(let i=0;i<(lod?6:12);i++){const a=i*TAU/12+.2;B(cos(a)*20,sin(a)*18,4,7,5,a+1.57,i%3?FL:ME,i,{p:13})}B(0,0,2,21,19.5,0,GU,1);P.e(0,0,8,18.5,17*bl,0,M.EYE);
   for(let i=0;i<(lod?6:14);i++){const a=i*TAU/14+hash(i,sd,1)*.3,z0=22,q=x=>x;if(bl>.5)V([[cos(a)*17,sin(a)*15,z0-8],[cos(a+.12)*13,sin(a+.12)*11.5,z0-1],[cos(a-.1)*(9+i%3),sin(a-.1)*(8+i%3),z0+1.5]],.62,.35,i%2?FL:OG,z0,0)}
   if(bl>.5){P.e(lx,ly,17.5,9.4,9.4*bl,0,GU);P.e(lx,ly,18.6,8.6,8.6*bl,0,M.IRIS);if(!lod)for(let i=0;i<22;i++){const a=i*TAU/22,r=8*(.8+.2*sin(i*5+t*2));P.seg(lx+cos(a)*3.4,ly+sin(a)*3.4,lx+cos(a)*r,ly+sin(a)*r*bl,.45,.3,i%2?M.FIRE:OG,27,26)}const pu=2+.9*sin(t*.9)+(hash(t*2|0,sd,1)>.8?1:0);P.e(lx*1.1,ly*1.1,28,pu,6.6*bl,.06,BK);P.o(lx-3.6,ly-4,30,1.2,GS0)}
   for(let i=0;i<(lod?0:16);i++){const a=-PI+i*PI/15;K.spk(cos(a)*19,sin(a)*17*bl-1,a+sin(t*1.3+i)*.1,6+i%3*2,.9,BO,14,.2)}this.b.glow(X+lx*s,Y+ly*s,28*s,'255,150,50',.38)}
  else if(kind==='ghiandola'){const pu=t*1.2; // grappolo di acini che spremono secreto nei dotti
   V([[0,-30,2],[3,-18,8],[0,-4,12],[-3,10,13],[2,26,8],[0,38,4]],2.6,3.6,OG,8,3);const n1=lod?14:34;for(let i=0;i<n1;i++){const u=(i+.5)/n1,a=i*2.4+sd,d=sqrt(u)*21,x=cos(a)*d,y=sin(a)*d*.95-1,sq=1+.14*sin(pu*1.6-d*.25+i*.4),r=(lod?5.4:4.4-u*1.3)*sq;B(x,y,14*(1-u)+2,r,r*.9,a,i%4===0?OG:i%3?FL:ME,i,{p:i%4?0:13});if(i%5===2)B(x*.98,y,14*(1-u)+2+r*.75,r*.55,r*.5,a,M.FIRE,i+3,{p:0})}
   if(!lod)for(let i=0;i<7;i++){const a=i*.9+sd;V([[cos(a)*20,sin(a)*19,9],[cos(a+.3)*12,sin(a+.3)*12,19],[cos(a+.2)*4,sin(a+.2)*6,21]],.9,1.4,GU,18,3)}
   for(let i=0;i<6;i++){const u=(t*.24+i/6)%1;P.o(sin(i*2+u*4)*3*u,40+u*30,6,1.6*(1-u*.6),M.FIRE)}this.b.glow(X,Y+40*s,14*s,'255,170,60',.5);this.b.glow(X,Y,34*s,'255,140,60',.3)}
  else{const k=1+sin(t*1.25+sd)*.035;
   for(const e of[-1,1]){V([[e*12,-14,1],[e*22,-22,0],[e*31,-16,-1],[e*30,-7,-2]],3,1.8,OG,1,3);for(let i=0;i<5;i++){const a=i*.5-.9;K.ten(e*30,-7,1,e<0?PI-a:a,7,1,ME,i,{suck:0})}B(e*29,-3,-1,4.4,3.8,.3,M.EGG,3,{p:0})}
   L(0,-24,0,28,[8,19,22,18,9,5],[8,19,22,18,9,5],FL,7,0,k);L(0,-17,0,17,[4,12,15,12,4],[4,12,15,12,4],ME,0,6,k,0,{f:1.05});
   B(0,1,14,13.5*k,15*k,0,GU,2,{p:13});for(let i=0;i<(lod?7:13);i++){const n1=lod?7:13,a=i*2.4+sd,d=sqrt((i+.4)/n1)*12,x=cos(a)*d+sin(t*.8+i)*.8,y=1+sin(a)*d*1.12+cos(t*.7+i*2)*.8,r=2.5+hash(i,sd,4)*1.5,z=26-d*.45,q=t*1.1+i*2;P.e(x,y,z,r*1.08,r*1.25,a,OG);P.e(x-r*.12,y-r*.1,z+r*.35,r*.86,r*1,a,ME);
    P.e(x+cos(q)*.4,y+.4,z+r*.8,r*.4,r*.62,sin(t*.9+i)*.8,BK);P.e(x+cos(q)*.4+r*.28,y-r*.35,z+r*.95,r*.33,r*.3,0,BK);if(sin(q*1.7)>.82)P.o(x+cos(q)*.4+r*.36,y-r*.36,z+r*1.4,.45,M.IRIS)}
   for(let i=0;i<5;i++){const a=i*1.26+sd;V([[cos(a)*19,sin(a)*19,12],[cos(a+.4)*15,sin(a+.4)*16,22],[cos(a+.8)*11,sin(a+.8)*12,27],[cos(a+1)*8,sin(a+1)*9,29]],1.5,.4,i%2?ME:FL,20)}
   L(-3,25,1,36,[6,5,6.5],[6,5,6.5],OG,3,4);P.e(1,36,9,4.6,2.2*(1+sin(t*1.7)*.25),0,BK);for(let i=0;i<7;i++){const u=(t*.13+i/7)%1,a=.9+i*.23+sin(t*2+i)*.1;K.ten(1+cos(a)*u*34,37+sin(a)*u*26,6,a+PI,5,1.2,i%2?FL:ME,i,{suck:0,sp:2.4})}this.b.glow(X,Y,34*s,'255,140,100',.36)}
  }

 // ---- nido madre ----
 nest(X,Y,R,t,sd){const K=this.K,s=R/12,P=new Pen(this.b,X,Y,s,1,20);K.begin(P,t,s<1?s**.7:s**.55,s<.45?1:0);const n=s<.45?9:13,br=1+sin(t*2.3)*.05;
  for(let i=0;i<n;i++){const a=i*TAU/n+sin(t*.23+i)*.1+sd,b=i%3;K.ten(cos(a)*8,sin(a)*8,b*4-9,a,(20+b*8+sin(t*.8+i)*2)*(i%2?1:1.15),3.4-b*.75,b===1?ME:FL,i*1.9,{curl:sin(i*2.7)*1.9,hook:b===0?4:0,sp:.75})}
  for(let i=0;i<n;i++){const a=i*TAU/n+.2+sd;K.spk(cos(a)*10,sin(a)*10,a+sin(t*1.2+i)*.07,7+(i%3)*3,1.5,BO,6,.16)}
  for(let i=0;i<10;i++){const a=i*TAU/10+.3;K.blob(cos(a)*9,sin(a)*9,7,4.4*br,3.4*br,a+1.57,i%3?FL:OG,i)}
  K.blob(0,0,8,8.6*br,8.6*br,t*.05,FL,2);const op=.72+sin(t*.6)*.14+(t%7<.25?-.55:0);
  P.e(0,0,13,6.6,6.6*max(.15,op),.15,BK);for(let e=-1;e<2;e+=2)for(let i=0;i<7;i++){const u=-.86+i*.287,v=e*sqrt(1-u*u)*op;K.spk(u*7,v*7,-e*PI/2+u*.5*e,2.9,.75,BO,19)}
  if(op>.35){const lx=sin(t*.5)*1.7+(hash(t*1.1|0,3,1)-.5),ly=cos(t*.37)*1.1;P.e(lx*.5,ly*.5,14.5,4.6,4.4*op,0,M.EYE);P.e(lx,ly,17.4,2.8,2.7*op,0,M.IRIS);P.e(lx*1.15,ly*1.15,19.6,.95+.2*sin(t*3),2.3*op,0,BK)}
  for(let i=0;i<9;i++){const a=t*(.32+i%3*.07)+i*.7,d=25+(i%4)*4,z=sin(a)*20;P.e(cos(a)*d,sin(a)*d*.42,z,1.5,.8,a,i%2?FL:ME);P.o(cos(a)*d+sin(a)*1.6,sin(a)*d*.42-cos(a)*.5,z+.6,.6,AC)}
  this.b.glow(X,Y,R*4.4,'255,50,40',.55+.12*sin(t*2.3));this.b.glow(X,Y,R*1.5,'255,180,60',.35)}

 // ---- installazioni fredde ----
 sat(x,y,z,s,t,i,c){const b=this.b;if(s<.75){this.dot(x,y,z,dim((0xffb0a08c|0),.8));if((t*1.4+i*.37)%1<.3)this.dot(x+1,y,z+1,c);return}
  b.ell(x,y,z,2.1*s,1.1*s,-.3,MT);b.ell(x-3.4*s,y+1*s,z-.5,1.6*s,.75*s,-.3,M.GLASS);b.ell(x+3.4*s,y-1*s,z-.5,1.6*s,.75*s,-.3,M.GLASS);b.ell(x,y-1.6*s,z,.6*s,1.5*s,.2,MT);if((t*1.4+i*.37)%1<.35)this.dot(x+s*.4,y-3*s,z+4,c)}
 race(p,X,Y,R,t,z,ac){const th=p.threat||0,c=U32(ac),b=this.b,n=R<3?1:1+round(th*3),red=(0xff3050ff|0);
  if(R>3.2){ // anello orbitale e pattuglie
   for(let i=0;i<n;i++){const a=t*(.24+i*.05)+i*2.1+p.seed,rr=R*(1.55+i*.22),inc=.32+((p.seed+i)%3)*.12;this.sat(X+cos(a)*rr,Y+sin(a)*rr*inc-cos(a)*rr*.16,sin(a)*R*1.4+(p.zb||0),max(.4,R/16),t,i,i%2?red:c)}
   if(th>.45){const rr=R*1.36,m=floor(rr*5);for(let i=0;i<m;i++){const a=i/m*TAU,on=((i*.5|0)+(t*6|0))%9;if(on>5)continue;const x=X+cos(a)*rr,y=Y+sin(a)*rr*.3-cos(a)*rr*.16;this.dot(x,y,sin(a)*R*1.3+(p.zb||0),on===0?c:(0xff5a4a3a|0))}}
   if(th>.7){const q=(t*.35+p.seed*.1)%1,a0=-2.4+q*1.7;for(let i=0;i<R*3;i++){const a=a0+(i/(R*3)-.5)*1.3,rr=R*1.24;if((i+(t*8|0))%3)this.dot(X+cos(a)*rr,Y+sin(a)*rr,90,dim(c,.55+.4*sin(i*.7+t*4)))}}
  }else if(th>.3&&(t*1.2+p.seed*.17)%1<.4)this.dot(X+R+1,Y-R,90,red);
  if(th>.2&&z>.6)for(let i=0;i<round(th*(z<1.6?2:4));i++){const a=t*.5+i*1.57+p.seed,rr=R*2.1+5+i*2,x=X+cos(a)*rr,y=Y+sin(a)*rr*.62;this.dot(x,y,60,(0xffd8d0c4|0));this.dot(x-(-sin(a))*1.2,y-cos(a)*.8,60,dim(c,.6));if(z>.9)this.dot(x-(-sin(a))*2.4,y-cos(a)*1.6,60,dim(c,.3))}
  if(R>3)b.glow(X-R*.2,Y-R*.2,R*2.1,ac+'',.16+.06*sin(t*2+p.seed))}
 // confine presidiato: boe collegate da una riga di luci che corre; da vicino diventano stazioni con riflettori
 buoys(s,X,Y,R,t,z,hot,ac){const near=z>1.9,n=z<.6?18:near?9:12,c=U32(ac),ph=s.x*.01+s.y*.02+t*.004,cc=hot?(0xff4058f0|0):c,N=max(24,R*(z<.6?.9:1.5)|0);
  for(let i=0;i<N;i++){const u=i/N,a=u*TAU+ph,ch=((u*3-t*.16)%1+1)%1,l=ch<.2?1-ch/.2:0;if(!l&&(i&1))continue;this.dot(X+cos(a)*R,Y+sin(a)*R*.94,-300,dim(cc,.2+l*.75))}
  if(z<.6)return;for(let i=0;i<n;i++){const a=i/n*TAU+ph,x=X+cos(a)*R,y=Y+sin(a)*R*.94;if(x<-30||y<-30||x>this.w+30||y>this.h+30)continue;const bl=(t*1.1+i*.5)%1<.28,b=this.b;
   if(!near){this.dot(x,y,-60,(0xffc8bcae|0));this.dot(x+1,y,-60,(0xff7a6c5c|0));this.dot(x,y+1,-60,(0xff5a4c40|0));this.dot(x-1,y,-60,(0xff7a6c5c|0));if(bl){this.dot(x,y-1,-59,cc);b.glow(x,y,6,hot?'255,90,70':ac+'',.6)}continue}
   // stazione: mozzo, tralicci, pannelli, riflettore che spazza lo spazio
   const k=z*.42,r=a+PI/2,cs=cos(r),sn=sin(r),q=t*.35+i*1.9,dir=a+PI+sin(q)*.9;const L=(24+i%3*8)*k;for(let d=5;d<L;d+=.8){const w=d*.17;for(let e=-w;e<=w;e+=.9){const px=x+cos(dir)*d-sin(dir)*e|0,py=y+sin(dir)*d+cos(dir)*e|0;if(BAYER[(py&3)*4+(px&3)]+.47<(1-d/L)*.5)this.dot(px,py,-310,dim(cc,.5*(1-d/L)+.1))}}
   for(const e of[-1,1]){b.ell(x+cs*e*5*k,y+sn*e*5*k,-61,3.1*k,1.5*k,r,M.GLASS);b.ell(x+cs*e*5*k,y+sn*e*5*k,-60.6,.5*k,1.7*k,r,MT);b.ell(x+cs*e*2*k,y+sn*e*2*k,-60,1.4*k,.55*k,r,MT)}b.ell(x,y,-60,1.7*k,2.3*k,r,MT);b.ell(x-cos(a)*2.4*k,y-sin(a)*2.4*k,-59,1.1*k,.9*k,r,MT);b.ell(x+cos(dir)*2.2*k,y+sin(dir)*2.2*k,-57,.9*k,.9*k,0,HG);b.glow(x+cos(dir)*2*k,y+sin(dir)*2*k,7*k,ac+'',.5);if(bl){this.dot(x+cos(a)*3.4*k,y+sin(a)*3.4*k,-50,(0xff3040ff|0));b.glow(x+cos(a)*3.4*k,y+sin(a)*3.4*k,5*k,'255,70,60',.7)}}}
 rival(X,Y,R,t,sd){const K=this.K,s=R/10;K.begin(new Pen(this.b,X,Y,s,1,16),t,s<1?s**.7:s**.55,s<.5?1:0);const n=s<.5?6:10;for(let i=0;i<n;i++){const a=i*TAU/n+sd;K.ten(cos(a)*8,sin(a)*8,-3+i%2*6,a,13+(i%3)*7,2.3,i%2?RV:RM,i*2,{curl:sin(i*3+sd)*2.4,suck:0,sp:1.2,p:3,w:2.6})}for(let i=0;i<6;i++){const a=i*1.05+sd;K.blob(cos(a)*7,sin(a)*7,6,3.6,2.8,a,i%2?RV:RM,i,{p:1});if(s>.7)K.eye(cos(a)*7,sin(a)*7,9,1.1,i)}this.b.glow(X,Y,R*2.6,'170,220,60',.3)}

 draw(ctx,t,dt,m,cam){
  const{w,h,b,c:C,px}=this,z=cam.zoom,K=this.K,B=b.z,Mt=b.m,S=(x,y)=>[(x-cam.x)*z+w/2,(y-cam.y)*z+h/2],on=(x,y,r)=>x>-r&&y>-r&&x<w+r&&y<h+r;
  texBudget=2;const T0=performance.now(),slow=this.ms>10;this.rs();const ck=cam.x+','+cam.y+','+z;this.still=ck===this.ck;this.ck=ck;if(this.still&&t>=this.lt&&t-this.lt<(this.ms>14?.045:.024)){ctx.drawImage(this.cv,0,0);return}this.lt=t;b.clear();if(!this.still||this.fr%3===0)this.fields(m,cam,t);else this.fr++;
  const{gs,gw,gL,gV,gS,gE,gF,gG}=this,byId=this.ids=new Map();for(const p of m.planets||[])byId.set(p.id,p);const sec=new Map();for(const s of m.sectors||[])sec.set(s.id,s);
  const gAt=(A,x,y)=>{const i=clamp(y/gs|0,0,this.gh-1)*gw+clamp(x/gs|0,0,gw-1);return A[i]};
  // stelle su tre profondità; dove la galassia è fitta se ne accendono di più
  for(const s of STARS){const par=[.12,.24,.42][s.l]*z**.5,ox=((s.x-cam.x*par)%s.W+s.W)%s.W|0,oy=((s.y-cam.y*par)%s.H+s.H)%s.H|0;for(let y=oy;y<h;y+=s.H)for(let x=ox;x<w;x+=s.W){const L=gAt(gL,x,y);if(s.q>.3+L*.2)continue;const k=(.28+s.l*.22)*(.75+.35*sin(t*(1+s.q*2)+s.ph));this.dot(x,y,-1e6,dim(s.c,min(1,k*(s.big?1.7:1))));if(s.big){const q=dim(s.c,k*.5);this.dot(x+1,y,-1e6,q);this.dot(x-1,y,-1e6,q);this.dot(x,y+1,-1e6,q);this.dot(x,y-1,-1e6,q)}}}
  // gas che scorre nelle correnti
  for(const[ci,c]of(m.currents||[]).entries()){let l=hypot(c.dx,c.dy);if(!l)continue;const f=l<=2?70/l:1,dx=c.dx*f,dy=c.dy*f,len=hypot(dx,dy);const[ax,ay]=S(c.x,c.y),[bx,by]=S(c.x+dx,c.y+dy);if(max(ax,bx)<-30||max(ay,by)<-30||min(ax,bx)>w+30||min(ay,by)>h+30)continue;const nx=-dy/len,ny=dx/len,n=min(260,len*z**.8*.75);
   for(let i=0;i<n;i++){const h1=hash(i,ci,1),u=(h1+t*(5+hash(i,ci,2)*9)/len)%1,o=(hash(i,ci,3)+hash(i,ci,4)-1)*17*z,e=sin(u*PI),off=o*(.45+.55*e)+sin(u*len*.07+i*.05+t*.4)*3.4*z,x=lerp(ax,bx,u)+nx*off,y=lerp(ay,by,u)+ny*off,k=(1-abs(o)/(19*z))*(.35+.65*e),tr=1+(k*3.4*min(1.6,z**.5)|0),c0=i%5===0?(0xffd8e0b8|0):i%3?(0xff988c4c|0):(0xffb0986c|0);for(let j=0;j<tr;j++)this.dot(x-dx/len*j*1.25|0,y-dy/len*j*1.25|0,-900000,dim(c0,k*(1-j/tr)*.65+.38))}}
  // legami
  const auto=this.links(m);
  for(const l of auto.concat(m.links||[])){const p=byId.get(l.a),q=byId.get(l.b);if(!p||!q)continue;const[ax,ay]=S(p.x,p.y),[bx,by]=S(q.x,q.y);if(max(ax,bx)<-40||max(ay,by)<-40||min(ax,bx)>w+40||min(ay,by)>h+40)continue;const L=hypot(bx-ax,by-ay)||1,sd=((p.seed||1)*3+(q.seed||2))%97,sw=p.owner==='swarm'&&q.owner==='swarm',rv=p.owner==='rival'&&q.owner==='rival';
   // tunnel di carne: intestino che pulsa, con grumi di biomassa che scorrono da a verso b
   if(l.kind==='tunnel'){const lv=l.lv||1,g=clamp(l.grow??1),R=max(1,(1.35+lv*.75)*z**.75),k=(sd%2?1:-1)*min(.12*L,16*z),nx=-(by-ay)/L,ny=(bx-ax)/L,n=ceil(L*g/max(1,R*.55)),fl=g>=1?l.flow??1:0,C=u=>{const o=sin(u*PI)*k+sin(u*L*.09+sd+t*.5)*R*.5*sin(u*PI);return[lerp(ax,bx,u)+nx*o,lerp(ay,by,u)+ny*o]},G=max(2,L/(22*max(.7,z))|0);b.fib=0;
    for(let i=0;i<=n;i++){const u=i/n*g,[x,y]=C(u);if(x<-9||y<-9||x>w+9||y>h+9)continue;let q=.82+.14*sin(u*L*.5-t*4);if(fl>.02)for(let j=0;j<G;j++){const v=(j/G+t*(.03+.05*fl)*60/max(60,L/max(.5,z)))%1,d=abs(u-v)*L/(R*2.2);if(d<1)q+=(1-d*d)*.75}b.ell(x,y,-44,R*q,R*q,0,i%5===2?ME:FL)}
    if(fl>.02&&z>.5)for(let j=0;j<G;j++){const v=(j/G+t*(.03+.05*fl)*60/max(60,L/max(.5,z)))%1,[x,y]=C(v);b.ell(x-R*.25,y-R*.35,-38,max(.8,R*.55),max(.8,R*.5),0,AC);if(z>.9)b.glow(x,y,R*3,'190,220,80',.35)}
    if(g<1){const[x,y]=C(g);b.ell(x,y,-36,R*1.5,R*1.3,0,FL);for(let i=0;i<4;i++)this.dot(x+cos(t*3+i*1.6)*R*2.4,y+sin(t*3+i*1.6)*R*2.4,-30,(0xff6a5cff|0))}}
   else if(sw||rv||l.kind==='ponte'){const r=sw||rv?max(.62,1.25*z**.8)*(l.kind==='ponte'?1.25:1):max(.55,.7*z**.8);K.begin(new Pen(b,0,0,1,1,0),t,1,z<.7||slow?1:0);this.tendon(ax,ay,bx,by,r,t,sd,z<.6?1:z<1.4||slow?2:3,-50,rv?[RV,RM]:[FL,ME])}
   else if(l.kind==='rotta'){const n=L/3|0,c=U32(col3(p.color));for(let i=0;i<n;i++)if(i%3===0)this.dot(lerp(ax,bx,i/n),lerp(ay,by,i/n),-400,(0xff40382a|0));for(let i=0;i<max(1,L/38|0);i++){const u=(t*.05*(40/L+.4)+i/max(1,L/38|0)+sd*.1)%1,v=i%2?u:1-u,x=lerp(ax,bx,v),y=lerp(ay,by,v);this.dot(x,y,-390,(0xffe8e0d0|0));this.dot(x+(bx-ax)/L*(i%2?-1:1),y+(by-ay)/L*(i%2?-1:1),-390,dim(c,.7));if(z>1)this.dot(x+(bx-ax)/L*(i%2?-2:2),y+(by-ay)/L*(i%2?-2:2),-390,dim(c,.35))}}
   else{const n=L*1.1|0,k=.09*(sd%2?1:-1)*L,nx=-(by-ay)/L,ny=(bx-ax)/L;for(let i=0;i<n;i++){const u=(hash(i,sd,1)+t*(6+hash(i,sd,2)*8)/L)%1,e=sin(u*PI),o=k*e+(hash(i,sd,3)+hash(i,sd,4)-1)*6*z*(.3+e),x=lerp(ax,bx,u)+nx*o,y=lerp(ay,by,u)+ny*o;this.dot(x,y,-8e5,dim(i%4?(0xff8c8048|0):(0xffc8cca0|0),.35+.55*e*hash(i,sd,5)))}}}
  // settori
  const hostile=new Map();for(const p of m.planets||[])if(p.owner==='race'){const o=hostile.get(p.sector)||[0,null];o[0]=max(o[0],p.threat||0);o[1]=o[1]||col3(p.color);hostile.set(p.sector,o)}
  for(const s of m.sectors||[]){const[X,Y]=S(s.x,s.y),R=s.r*z;if(!on(X,Y,R*2+20))continue;
   if(s.state==='organo'){const kd=ORG[(s.organ||'').toLowerCase()]||'cuore';this.organ(kd,X,Y,max(9,R*.62),t+(s.x*.13)%5,(floor(abs(s.x*7+s.y*3))%50),z)}
   else if(hostile.has(s.id)&&s.state!=='mio'){const q=hostile.get(s.id);if(gAt(gF,X,Y)<.85)this.buoys(s,X,Y,R*1.06,t,z,s.state==='fronte',q[1])}}
  // pianeti
  for(const p of m.planets||[]){const[X,Y]=S(p.x,p.y),R=this.rad(p,z);if(!on(X,Y,R*4+20)||gAt(gF,X,Y)>.97)continue;const s=sec.get(p.sector),org=s&&s.state==='organo',ac=col3(p.color),e=p.owner==='swarm'?1:p.owner==='rival'?.95:p.campaign>0?p.campaign:0,big=R>3.2,mir=(p.seed*13)%100/100;
   K.begin(new Pen(b,X,Y,1,1,0),t,R>10?1.25:1,R<5?1:0);
   if(p.nest){this.globe(p,X,Y,R*.95,t,{eat:1,cl:ac});this.nest(X,Y,R*lerp(z<.55?1.75:1.3,.95,sm(1.2,2.8,z)),t,p.seed%6);continue}
   if(org){this.globe(p,X,Y,R*.8,t,{eat:.86,cl:ac});if(s){const[sx,sy]=S(s.x,s.y);K.begin(new Pen(b,0,0,1,1,0),t,1,z<.8?1:0);this.tendon(X,Y,sx,sy,max(.7,1.5*z**.8),t,p.seed%31,z<.8?1:3,-40)}continue}
   // anelli
   if(big&&mir>.74&&p.owner!=='rasa'){const tl=-.35+mir*.5,cs=cos(tl),sn=sin(tl),n=R*15|0,lv=BIO[p.biome]?.l||BIO.umido.l;for(let k=0;k<(R>9?5:3);k++){const rr=R*(1.45+k*(R>9?.11:.18));for(let i=0;i<n;i++){const a=i/n*TAU+t*.02;if(hash(i>>1,k,p.seed)<.28)continue;const x=cos(a)*rr,y=sin(a)*rr*.27,L=2+floor(2.6*hash(i>>2,k,3)+(cos(a)<0?1:0)),q=e>.7&&hash(i>>3,k,p.seed)<.6?RAMPS[FL][clamp(L,1,4)]:lv[clamp(L,1,5)];const sh=sin(a)<0&&cos(a)>.1&&abs(x)<R*1.1?.35:.8;this.dot(X+x*cs-y*sn,Y+x*sn+y*cs,sin(a)*R*1.3,U32(q.map(v=>v*sh)))}}}
   this.globe(p,X,Y,R,t,{eat:e,cl:ac,rv:p.owner==='rival'});
   // lune
   if(big&&mir<.42){const n=mir<.14?2:1;for(let i=0;i<n;i++){const a=t*(.17+i*.06)+p.seed+i*2.4,rr=R*(1.9+i*.55),r=max(1,R*(.2-i*.05));const x=X+cos(a)*rr,y=Y+sin(a)*rr*.34-cos(a)*rr*.12;this.globe({seed:p.seed+91+i,biome:'abissale',owner:'rasa_',known:p.known,size:1},x,y,r,t,{eat:e>.8?.8:0,cl:ac,z:sin(a)*R*2,rv:p.owner==='rival'})}}
   if(p.owner==='race'){p.zb=0;this.race(p,X,Y,R,t,z,ac)}
   if(p.owner==='rival')this.rival(X,Y,R,t,p.seed%6);
   if(e>.12&&p.owner!=='rival'){ // rilievo di carne: escrescenze sull'orlo e viticci che cercano lo spazio
    const n=R<3?0:R<7?5:11,sd=[cos(p.seed*1.7),-sin(p.seed*2.3)],a0=atan2(sd[1],sd[0]),wd=e>=1?PI:PI*e*.9,q=R/9;for(let i=0;i<n;i++){const a=a0+(i/(n-1)-.5)*2*wd,g=min(1,e*1.4)*(1-.45*abs(i/(n-1)-.5)*(e<1?2:0)),br=1+sin(t*2.4+i)*.08;K.blob(cos(a)*R*.86,sin(a)*R*.86,R*.35,2.5*q*g*br,1.9*q*g*br,a+1.57,i%3===2?ME:FL,i+p.seed);if(i%2===0||e>=1&&R>9)K.ten(cos(a)*R*.9,sin(a)*R*.9,(i%3-1)*R*.4,a,R*(.55+(i%4)*.28)*g,1.25*q*g,i%3?FL:ME,i*2.3+p.seed,{curl:sin(i*2+p.seed)*2.2,suck:0})}if(R>8&&e>.5)for(let i=0;i<3;i++){const a=a0+i*1.3-1.2;K.eye(cos(a)*R*.5,sin(a)*R*.45,R*.85,R*.085,i+p.seed)}
    if(p.owner==='swarm'&&R>2.4)b.glow(X,Y,R*2.3,'255,60,50',.2+.08*sin(t*2.4+p.seed))}
   if(p.campaign>0&&p.owner!=='swarm'){ // la guerra vista da lontano: lampi, fuoco, cenere
    const n=R<4?1:4;for(let i=0;i<n;i++){const T=t*1.7+i*.41,k=floor(T),u=T-k,a=hash(k,i,p.seed)*TAU,d=sqrt(hash(k,i,p.seed+1))*R*.8,x=X+cos(a)*d,y=Y+sin(a)*d;if(u<.35){b.ell(x,y,R*1.1,max(.8,R*.13*(1-u*2)),max(.8,R*.13*(1-u*2)),0,M.FIRE);b.glow(x,y,R*.6+3,'255,170,70',(1-u*2.6))}}for(let i=0;i<(R<4?5:16);i++){const u=(t*.22+hash(i,p.seed,3))%1,a=hash(i,p.seed,4)*TAU,d=R*(1+u*1.5);this.dot(X+cos(a+u*.5)*d,Y+sin(a+u*.5)*d*.85,30,u<.35?(0xff3c98ff|0):dim((0xff6a6474|0),1-u*.8))}}
   if(p.owner==='rasa'&&big)for(let i=0;i<16;i++){const a=hash(i,p.seed,1)*TAU+t*(.03+hash(i,p.seed,2)*.05),d=R*(1.15+hash(i,p.seed,5)*.75),x=X+cos(a)*d,y=Y+sin(a)*d*.5;b.ell(x,y,sin(a)*R,max(.75,R*.07*hash(i,2,p.seed)+.3),max(.75,R*.06),a,M.CHAR)}
   if(p.alarm)for(let k=0;k<2;k++){const u=(t*.62+k*.5)%1,rr=R*1.3+4+u*(12+R*.9),n=rr*4|0;for(let i=0;i<n;i++){if((i+k)%4>1&&u>.35)continue;const a=i/n*TAU;this.dot(X+cos(a)*rr,Y+sin(a)*rr,200,dim(u<.25?(0xff70d0ff|0):(0xff2c62ff|0),1-u*.85))}if(!k)b.glow(X,Y,R*2.4+10,'255,120,40',.5*(sin(t*6)*.5+.5))}
   if(p.selected){const rr=R*1.55+5+sin(t*3)*1.1;for(let i=0;i<4;i++){const a=i*PI/2+.785+sin(t*.5)*.12;for(const e2 of[-1,1]){const x=X+cos(a)*rr,y=Y+sin(a)*rr,ea=a+e2*.62;new Pen(b,0,0,1,1,150).tube(x+cos(a)*2,y+sin(a)*2,X+cos(a+e2*.36)*rr*1.13,Y+sin(a+e2*.36)*rr*1.13,X+cos(ea)*rr*.93,Y+sin(ea)*rr*.93,max(.9,min(2,.7+R*.06)),.5,BO,0,0)}}}}
  // spore in viaggio: nuvola con una testa viva e una coda che si sfilaccia
  for(const s of m.spores||[]){const ice=s.kind==='cometa',col=ice?(0xfff0d8a0|0):(0xff48e0b8|0),kk=clamp(z,.6,2);const P=k=>{const q=this.arc(s,k);return S(q[0],q[1])},[X,Y]=P(s.u);if(!on(X,Y,90))continue;const LL=hypot(s.bx-s.ax,s.by-s.ay)*z||1,tl=min(s.u,58*kk/LL),sd=((s.id+'').length*31+(+s.id||7))%89;
   for(let i=0;i<26;i++){const v=(t*.3+i*.3819)%1,g=P(max(0,s.u-tl*v)),sp=(2+v*9)*kk;const x=g[0]+sin(t*2+i*2.4+v*6)*sp*.5+(hash(i,sd,1)-.5)*sp,y=g[1]+cos(t*1.7+i*1.9+v*5)*sp*.4+(hash(i,sd,2)-.5)*sp;if(v<.42){const r=max(.75,(1.7-v*2.6)*kk*(.7+hash(i,sd,3)*.6));b.ell(x,y,40+i*.1,r*1.2,r,i,i%4===0?AC:i%3?FL:ME)}else this.dot(x,y,38,dim(i%3?col:(0xff4048d0|0),1.2-v))}
   const k0=P(max(0,s.u-tl*.05)),a=atan2(Y-k0[1],X-k0[0]);K.begin(new Pen(b,X,Y,kk,1,50),t,1,z<.8?1:0);K.blob(0,0,0,3.4,2.8,a,ice?M.GLASS:FL,sd,ice?{p:0}:NO0);K.blob(cos(a)*1.4,sin(a)*1.4,2,1.8,1.6,a,AC,sd+1,{p:0});for(let i=0;i<(z<.7?4:7);i++)K.ten(-cos(a)*1.5,-sin(a)*1.5,-1+i%3,a+PI+(i-3)*.23,7+(i%3)*4,.95,i%2?FL:ME,i*2,{curl:(i-3)*.35,suck:0,sp:1.8});
   b.glow(X,Y,13*kk,ice?'150,210,255':'180,235,70',.6+.12*sin(t*5));{const e=P(1),f=LL/7|0;for(let i=1;i<f;i++){const u=s.u+(1-s.u)*i/f,q=P(u);if((i+(t*5|0))%3===0)this.dot(q[0],q[1],-350,(0xff2c5c48|0))}}}
  // flotte ostili
  for(const f of m.fleets||[]){const P=u=>{const q=this.arc(f,clamp(u));return S(q[0],q[1])},[X,Y]=P(f.u),kk=clamp(z,.55,2);if(!on(X,Y,60))continue;const p1=P(f.u-.02),p2=P(f.u+.02),a=atan2(p2[1]-p1[1],p2[0]-p1[0]),ca=cos(a),sa=sin(a),LL=hypot(f.bx-f.ax,f.by-f.ay)*z||1;
   for(let i=0,n=LL/4|0;i<n;i++){const u=i/n;if(u<f.u)continue;const q=P(u);if((i-(t*7|0))%4===0)this.dot(q[0],q[1],-340,f.hostile===false?(0xff806030|0):(0xff2838c0|0))}
   const F=[[0,0,1.5],[-7,-5,1],[-7,5,1],[-14,-9.5,.8],[-14,9.5,.8],[-12,0,.95]];F.forEach(([u,v,s0],i)=>{const s=s0*kk*.85,vv=v+sin(t*1.3+i)*.6,x=X+(u*ca-vv*sa)*kk,y=Y+(u*sa+vv*ca)*kk;if(s<.62){this.dot(x,y,70,(0xffd4ccc0|0));this.dot(x-ca,y-sa,70,(0xffe0a050|0));return}
     b.ell(x,y,70,3.4*s,1.15*s,a,MT);b.ell(x-ca*1.6*s,y-sa*1.6*s,70.5,1.5*s,2.5*s,a,MT);b.ell(x+ca*.9*s,y+sa*.9*s,71.4,1*s,.6*s,a,HG);const fl=.7+hash(t*18|0,i,2)*.6;for(let j=0;j<5;j++)this.dot(x-ca*(3.4*s+j*1.1*fl),y-sa*(3.4*s+j*1.1*fl),69,[(0xfffff0d0|0),(0xffffc070|0),(0xffc87830|0),(0xff804818|0),(0xff482c10|0)][j]);if((t*1.6+i*.3)%1<.25)this.dot(x+ca*2*s,y+sa*2*s-1,90,(0xff3040ff|0));b.glow(x-ca*4*s,y-sa*4*s,6*s,'110,180,255',.5)})}
  this.finish(ctx,t,m,cam);this.ms=lerp(this.ms,performance.now()-T0,.06)}

 // legami impliciti tra i pianeti dello sciame nello stesso settore
 links(m){const k=(m.planets||[]).map(p=>p.owner==='swarm'||p.owner==='rival'?p.id:'').join()+(m.links||[]).length;if(k===this.lk)return this.la;this.lk=k;const o=[],have=new Set((m.links||[]).map(l=>[l.a,l.b].sort().join('|'))),g=new Map(),org=new Set((m.sectors||[]).filter(s=>s.state==='organo').map(s=>s.id));for(const p of m.planets||[])if((p.owner==='swarm'||p.owner==='rival')&&!org.has(p.sector)){const q=p.sector+p.owner;if(!g.has(q))g.set(q,[]);g.get(q).push(p)}
  for(const L of g.values()){const In=[L[0]],Out=L.slice(1);while(Out.length){let bd=1e18,bi=0,ba=null;for(const a of In)Out.forEach((q,i)=>{const d=(a.x-q.x)**2+(a.y-q.y)**2;if(d<bd){bd=d;bi=i;ba=a}});const q=Out.splice(bi,1)[0];In.push(q);if(!have.has([ba.id,q.id].sort().join('|')))o.push({a:ba.id,b:q.id,kind:'ponte'})}}
  return this.la=o}

 // rampe correnti, anche impacchettate a 32 bit
 rs(){const s=this._rs=RAMPS.slice(),v=(strain+2)%3;if(this._v!==v){this._v=v;this.rvF=ramp(STRAINS[v].r.replace(/^\S+/,'0c0e04'));this.rvM=ramp(STRAINS[v].m)}s[RV]=this.rvF;s[RM]=this.rvM;const o=this.rp=this.rp||new Uint32Array(448);for(let k=0;k<64;k++)if(s[k])for(let j=0;j<7;j++)o[k*7+j]=U32(s[k][j]);return s}
 // ---- composizione: spazio, corpi, buio ----
 finish(ctx,t,m,cam){
  const{w,h,b,c:C,px,gs,gw,gL,gV,gS,gE,gF,gG}=this,{z:Z,m:Mt,a:A,b:Bn,c:Cn,t:T}=b,z=cam.zoom,sc=z**-.42*1.05,par=.55*z**.58,rs=this.rs(),rp=this.rp,bg=this.bg,still=this.still;EM.set(EMIT);WE.set(WET);TX.set(TEX);WE[RV]=1;TX[RV]=1;TX[RM]=.7;
  const ox=cam.x*par*sc-w/2*sc+5120+t*.35,oy=cam.y*par*sc-h/2*sc+5120,o2=cam.x*par*1.5*sc-w/2*sc+5120-t*.8,p2=cam.y*par*1.5*sc-h/2*sc+5120+t*.5,ig=1/gs,fogOn=!!m.fog,dust=max(0,1-sm(.4,1.15,z))*4.2;
  const lerpG=(G,a,fy)=>G[a]*(1-fy)+G[a+gw]*fy;
  for(let y=0,i=0;y<h;y++){const gy=y*ig,Y=gy|0,fy=gy-Y,n1=((oy+y*sc|0)&255)<<8,n2=((p2+y*sc*1.7|0)&255)<<8,m1=ox*.61+y*sc*.27+900,m2=oy*.61+y*sc*.61+1900,n4=((y*1.3+cam.y*z*.9+t*1.5+9e4|0)&255)<<8,sy=(((y+cam.y*z+9e4)|0)&255)<<8,sx0=(cam.x*z+9e4)|0,old=still&&((y+this.fr)&1),n3=((y*.8+t*3+cam.y*z*.8+9e4|0)&255)<<8,yb=(y&3)*4;
   for(let X=0;X*gs<w;X++){const g0=Y*gw+X,xe=min(w,(X+1)*gs);let L=lerpG(gL,g0,fy),V=lerpG(gV,g0,fy),S=lerpG(gS,g0,fy),E=lerpG(gE,g0,fy),F=lerpG(gF,g0,fy),G=lerpG(gG,g0,fy);const dL=(lerpG(gL,g0+1,fy)-L)*ig,dV=(lerpG(gV,g0+1,fy)-V)*ig,dS=(lerpG(gS,g0+1,fy)-S)*ig,dE=(lerpG(gE,g0+1,fy)-E)*ig,dF=(lerpG(gF,g0+1,fy)-F)*ig,dG=(lerpG(gG,g0+1,fy)-G)*ig;
    for(let x=X*gs;x<xe;x++,i++,L+=dL,V+=dV,S+=dS,E+=dE,F+=dF,G+=dG){
     const k=Mt[i];if(old&&!k){px[i]=bg[i];continue}const by=BAYER[yb+(x&3)];let col;
     let fk=1;if(fogOn&&F>.02){const n=N1[n3|((x*.8+cam.x*z*.8+9e4)&255)],f=F*1.5+(n-.5)*1.5*(F<.98?1:.2)-.32;if(f>0){fk=1-f*1.7-by*.22;if(fk<=0){const rd=N2[n4|((x*1.3+cam.x*z*.9-t*2.2+9e4)&255)],l=clamp((n*4.8-1.05+(rd<.16?(.16-rd)*17*n:0)+by*.8)|0,0,5);px[i]=DARK[l];if(!k)bg[i]=px[i];continue}fk=fk>.8?.85:fk>.55?.62:fk>.28?.4:.2}}
     if(!k){
      const n=N1[n1|((ox+x*sc)&255)]*.56+N1[((x*sc*.61+m1)&255)<<8|((m2-x*sc*.27)&255)]*.44,d=N2[n2|((o2+x*sc*1.7)&255)];const s=S/(1+S*.55);let l=(n-.38)*10.5*(.42+L*.36)*(1-s*.4)+L*.72-.45+E*.5*(.5+n)+by*.85;if(s>.12){const v=d<.075?(.075-d)*34*s:0;l=l*(1-s*.4)+(n-.3)*3.4*s+v;if(l>4.6)l=4.6}else if(d<.2)l-=(.2-d)*7*(.5+L*.32);
      let hu=s*(.75+n*.9)+by*.32>.5?2:E*(.45+n*.8)+by*.3>.5?3:G+by*.45>.62?4:V+(n-.5)*2.4+by*.5>.72?1:0;if(l>3.6)l=3.6+(l-3.6)*.42;l=l<0?0:l>8?8:l|0;if(l>6&&hu!==4)l=6;if(dust&&s<1){const a=SPA[sy|((x+sx0)&255)];if(a<(L-1.1)*dust){l=min(8,l+2+(a&1)+(a&2));if(a%3===0)hu=4}}col=SPACE[hu][l]}
     else if(k===PM)col=C[i];
     else{const a=A[i],bb=Bn[i],c=Cn[i],ti=T[i];let l;if(EM[k])l=2.2+c*3.4+ti*TX[k]+by*.6;else{l=.35+max(0,(-.42*a-.7*bb+.56*c)*.8+.2)*5+ti*TX[k]+by*.55;const zz=Z[i];if(y>1&&Z[i-w-w]-zz>2)l-=.9;if(x>1&&Z[i-2]-zz>2)l-=.6;if(c<.28)l-=.7;if(k===FL||k===ME||k===GU||k===RV||k===RM)l-=.72+max(0,bb)*1.1+(ti>.36?.9:0);if(WE[k]&&-.36*a-.58*bb+.73*c>.982&&ti>-.3)l=5.2+by}
      l=l<0?0:l>6?6:l|0;if(!EM[k]&&a>.5&&bb<.45&&(x===w-1||!Mt[i+1]||Z[i]-Z[i+1]>9)){const p=rs[k][l];col=(255<<24|(p[2]*.45+84)<<16|(p[1]*.45+80)<<8|(p[0]*.45+46))>>>0}else col=rp[k*7+l]}
     px[i]=fk===1?col:(255<<24|((col>>>16&255)*fk)<<16|((col>>>8&255)*fk)<<8|((col&255)*fk))>>>0;if(!k)bg[i]=px[i]}}}
  // ogni tanto, nel buio, qualcosa apre gli occhi
  if(fogOn){const k=t/3.7|0,f=t/3.7-k;for(let i=0;i<5;i++){const x=hash(k,i,31)*w|0,y=hash(k,i,57)*h|0;if(gF[clamp(y/gs|0,0,this.gh-1)*gw+clamp(x/gs|0,0,gw-1)]<.96)continue;const e=sin(clamp(f*1.3-i*.06)*PI);if(e<.35||(f*9+i|0)%7===0)continue;const c=e>.8?(0xff3a4fb0|0):(0xff1c2660|0),s=2+(i&1),q=y*w+x;if(x>2&&x<w-6){px[q]=c;px[q+s]=c;if(e>.8){px[q+1]=(0xff141a40|0);px[q+s+1]=(0xff141a40|0)}}}}
  // bagliori a retino, a gradini
  for(const[gx,gy,r,cs,a]of b.glows){if(a<=.02||gx<-r||gy<-r||gx>w+r||gy>h+r)continue;const f0=1-gF[clamp(gy/gs|0,0,this.gh-1)*gw+clamp(gx/gs|0,0,gw-1)];if(f0<=.1)continue;const c=cs.split(','),R=+c[0],G=+c[1],Bb=+c[2],k=a*f0*.62;for(let y=max(0,ceil(gy-r));y<=min(h-1,gy+r);y++)for(let x=max(0,ceil(gx-r));x<=min(w-1,gx+r);x++){const d=((x-gx)**2+(y-gy)**2)/(r*r);if(d>=1)continue;const e=1-sqrt(d);let v=e*e*k*7+BAYER[(y&3)*4+(x&3)]*.95;v=v|0;if(v<=0)continue;v/=7;const i=y*w+x,p=px[i];px[i]=(255<<24|min(255,(p>>>16&255)+Bb*v)<<16|min(255,(p>>>8&255)+G*v)<<8|min(255,(p&255)+R*v))>>>0}}
  this.cx.putImageData(this.img,0,0);ctx.drawImage(this.cv,0,0)}
}
const EM=new Uint8Array(64),WE=new Uint8Array(64),TX=new Float32Array(64).fill(.7),NO0={},round=Math.round;
return GalaxyMap})();
