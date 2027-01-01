// Il pianeta dall'orbita. La superficie è divisa in regioni (una per città): in ognuna la carne copre
// la parte `flesh` partendo dal punto d'origine, quindi avanza e arretra seguendo le regole del gioco.
{
const pow4=v=>v*v*v*v;
const TW=1024,TH=512,GW=256,GH=128,TWM=TW-1;
const PSKIN={
 umido:{water:'06131a 0a1e29 0f303c 194a56',land:'12261b 1c3c24 2b5630 48703a 6e8a4e 9ca874',air:[90,170,160],slow:2.1,cloud:.62},
 desertico:{water:'2a1509 3b1f0e 4e2c15 643c1d',land:'4a2812 6b3e1c 8f5a2a b07638 cc9650 e6be84',air:[230,160,96],slow:1,cloud:.8},
 glaciale:{water:'14283a 20405c 346684 5a90ae',land:'486074 688aa0 8cabbc b0cad4 d2e4ea f6fcff',air:[150,205,240],slow:1.3,cloud:.6},
 morente:{water:'1a0626 3a0c50 6a1a88 a848d4',land:'100b15 1c1523 2b2134 3e3049 584664 786486',air:[205,90,140],slow:1.7,cloud:.85,glow:1},
 vulcanico:{water:'5a0e02 9c2204 e05a0c ffb03a',land:'0c0808 1a1010 2b1a17 412722 5c3a30 80564a',air:[230,100,50],slow:2.4,cloud:.66,glow:1},
 fungino:{water:'10142a 1a2240 283660 3e5488',land:'241630 3a2248 5a3560 83507a a8748e cfa6a4',air:[190,120,200],slow:1.4,cloud:.64},
 oceanico:{water:'04142c 082448 0f3e6c 1c6494',land:'1e3c30 2f5a3c 4c7c4a 7c9c5a b0b478 dcd4a0',air:[110,180,235],slow:1.5,cloud:.58},
 abissale:{water:'020408 040810 08121e 0e2030',land:'060a0e 0c141a 141f28 1e2d38 2c404c 425a66',air:[60,120,140],slow:1.6,cloud:.72}};
const dirOf=Geo.dirOf,dot3=Geo.dot,norm3=a=>{const l=hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const tangents=o=>{const d=o.d;o.tx=norm3([d[2]+.01,0,-d[0]]);o.ty=[d[1]*o.tx[2]-d[2]*o.tx[1],d[2]*o.tx[0]-d[0]*o.tx[2],d[0]*o.tx[1]-d[1]*o.tx[0]];return o};
const cellOf=(lon,lat)=>clamp(floor((.5-lat/PI)*GH),0,GH-1)*GW+((floor((lon/TAU+.5)*GW)%GW)+GW)%GW;

class Globe{
 // planet {seed,biome}, race = aspetto (makeRace), regions = forma della specifica
 constructor(planet,race,regions){
  this.p=planet;this.race=race;const K=this.K={...PSKIN[planet.biome],sea:Geo.BIOMES[planet.biome].sea};this.land=ramp(K.land);this.water=ramp(K.water);
  const N=TW*TH,f=Geo.field(planet.seed),n=f.n,m=f.m,E=this.el=new Float32Array(N),D=this.dt=new Float32Array(N),V=this.vein=new Float32Array(N),C=this.cl=new Float32Array(N);
  for(let j=0,i=0;j<TH;j++){const la=(.5-(j+.5)/TH)*PI,c=cos(la),y=sin(la);for(let k=0;k<TW;k++,i++){const lo=(k/TW-.5)*TAU,x=c*sin(lo),z=c*cos(lo);
   E[i]=f.el(x,y,z);D[i]=m(x*24+3,y*24,z*24)*.65+n(x*52,y*52,z*52+7)*.35;
   V[i]=min(1,abs(m(x*6.5+2,y*6.5+8,z*6.5)*2-1)*1.5+abs(n(x*15,y*15+2,z*15)*2-1)*.45);
   C[i]=m(x*2.6+1,y*5.2+3,z*2.6)*.55+n(x*7+m(x*3,y*3,z*3)*2,y*11,z*7)*.3+m(x*19,y*25,z*19)*.15}}
  const r=rng(planet.seed*31+9);
  this.reg=regions.map(g=>tangents({id:g.id,cap:g.cap,pop:g.popMax||g.pop,lon:g.lon,lat:g.lat,d:dirOf(g.lon,g.lat),tw:Array.from({length:g.cap?15:9},()=>[(r()-.5)*.14,(r()-.5)*.14,.022+r()*r()*.075,r()])}));
  this.owner();
  const Lt=this.lights=new Uint8Array(N);for(const c of this.reg){const cx=(c.lon/TAU+.5)*TW,cy=(.5-c.lat/PI)*TH,cl=max(.3,cos(c.lat));const put=(x,y)=>{x=((floor(x)%TW)+TW)%TW;y=clamp(floor(y),0,TH-1);if(E[y*TW+x]>K.sea-.004)Lt[y*TW+x]=c.id+1};
    for(let k=0;k<420+c.pop*34;k++){const a=r()*TAU,q=r()**1.8*(17+c.pop*1.3);put(cx+cos(a)*q/cl,cy+sin(a)*q)}
    // strade luminose verso i vicini
    for(const o of regions[c.id].near||[]){if(o<c.id)continue;const z=dirOf(regions[o].lon,regions[o].lat);for(let k=0;k<260;k++){const u=k/260,w=norm3([0,1,2].map(i=>lerp(c.d[i],z[i],u)+sin(u*9+c.id*3+i)*.018));if(r()<.5){const lo=atan2(w[0],w[2]),la=Math.asin(w[1]);put((lo/TAU+.5)*TW,(.5-la/PI)*TH)}}}}
  const NP=760;this.pts=Array.from({length:NP},(_,i)=>{const y=1-2*(i+.5)/NP,a=i*2.39996,q=sqrt(1-y*y),d=norm3([q*cos(a)+(r()-.5)*.08,y+(r()-.5)*.08,q*sin(a)+(r()-.5)*.08]),lon=atan2(d[0],d[2]),lat=Math.asin(d[1]);return tangents({d,cell:cellOf(lon,lat),r:.45+r()*r()*1.25,ph:r()*TAU,k:i%4===0,eye:i%43===5,L:.45+r()*1.1,el:r()})});
  this.F=new Float32Array(GW*GH).fill(-1);this.rank=new Float32Array(GW*GH);this.keys=[];this.set(regions,[],true);
 }
 dij(src,lim){const D=new Float64Array(GW*GH).fill(1e9),O=new Int16Array(GW*GH).fill(-1),h=[],K=this.K;
  const push=(d,i)=>{let c=h.push(d,i)/2-1;while(c>0){const p=c-1>>1;if(h[p*2]<=h[c*2])break;for(let q=0;q<2;q++){const s=h[p*2+q];h[p*2+q]=h[c*2+q];h[c*2+q]=s}c=p}};
  const pop=()=>{const d=h[0],i=h[1],b=h.pop(),a=h.pop();if(h.length){h[0]=a;h[1]=b;let c=0;const L=h.length/2;for(;;){let k=c*2+1;if(k>=L)break;if(k+1<L&&h[k*2+2]<h[k*2])k++;if(h[c*2]<=h[k*2])break;for(let q=0;q<2;q++){const s=h[k*2+q];h[k*2+q]=h[c*2+q];h[c*2+q]=s}c=k}}return[d,i]};
  for(const[i,o,d=0]of src)if(d<D[i]){D[i]=d;O[i]=o;push(d,i)}
  while(h.length){const[d,i]=pop();if(d>D[i])continue;const x=i%GW,y=i/GW|0,cl=max(.06,cos((.5-(y+.5)/GH)*PI));
   for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v)continue;const Y=y+v;if(Y<0||Y>=GH)continue;const X=(x+u+GW)%GW,j=Y*GW+X;if(lim&&lim[j]!==lim[i]&&lim!==true)continue;const q=(Y*4+2)*TW+X*4+2,e=this.el[q],c=(e<K.sea?K.slow:e>K.sea+.17?1.7:1)*(.45+this.vein[q]*1.2),nd=d+hypot(u*cl,v)*c;if(nd<D[j]){D[j]=nd;O[j]=O[i];push(nd,j)}}}
  return{D,O}}
 owner(){this.O=this.dij(this.reg.map(c=>[cellOf(c.lon,c.lat),c.id])).O;const O=this.O;this.edge=new Uint8Array(GW*GH);for(let i=0;i<O.length;i++){const x=i%GW,r=i-x+(x+1)%GW,d=i+GW<O.length?i+GW:i;if(O[i]!==O[r]||O[i]!==O[d])this.edge[i]=1}}
 rankOf(id,o){const O=this.O;let s=cellOf(o.lon,o.lat);if(O[s]!==id){let b=1e9,k=s;const sx=s%GW,sy=s/GW|0;for(let i=0;i<O.length;i++)if(O[i]===id){const dx=min(abs(i%GW-sx),GW-abs(i%GW-sx)),dy=(i/GW|0)-sy,q=dx*dx+dy*dy;if(q<b){b=q;k=i}}s=k}
  const{D}=this.dij([[s,id]],O),cells=[];for(let i=0;i<O.length;i++)if(O[i]===id)cells.push(i);cells.sort((a,b)=>D[a]-D[b]);let tot=0;const w=cells.map(i=>{const q=cos((.5-((i/GW|0)+.5)/GH)*PI);tot+=q;return q});let a=0;cells.forEach((i,k)=>{a+=w[k];this.rank[i]=a/tot})}
 set(regions,foci,first){this.R=regions;this.foci=(foci||[]).map(f=>tangents({...f,d:dirOf(f.lon,f.lat)}));let ch=first;
  regions.forEach((g,i)=>{const o=g.origin||g,k=o.lon.toFixed(3)+o.lat.toFixed(3);if(this.keys[i]!==k){this.keys[i]=k;this.rankOf(i,o);ch=true}});
  const fl=regions.map(g=>g.flesh<=0?-1:g.flesh*1.1-.04);if(ch||!this.fl||fl.some((v,i)=>abs(v-this.fl[i])>.0004)){this.fl=fl;const{F,O,rank}=this;for(let i=0;i<F.length;i++){const v=fl[O[i]];F[i]=v<0?-1:v-rank[i]}}}
 fAt(i){return this.F[i]}
 sky(w,h){const s=this.p.seed,a=this.K.air,mk=(k)=>`${[a[0],a[1],a[2]].map(v=>clamp(floor(v*k),0,255).toString(16).padStart(2,'0')).join('')}`,c=dither(w,h,ramp(`030204 050308 ${mk(.055)} ${mk(.09)} ${mk(.14)}`),(x,y)=>.08+.46*max(0,1-hypot((x-w*.82)/w,(y-h*.12)/h)*1.5)+.3*max(0,1-hypot((x-w*.08)/w,(y-h*.94)/h)*1.9)+(this.noise2??=Geo.noise3(s+5))(x/38,y/38,s)*.12);const q=c.getContext('2d');this.stars=Array.from({length:w*h/520|0},(_,i)=>[hash(i,s,1)*w|0,hash(i,s,2)*h|0,hash(i,s,3),i]);for(const[x,y,z]of this.stars){q.fillStyle=z>.93?'#e8e0ee':z>.7?'#8a8494':z>.4?'#544c5c':'#33293a';q.fillRect(x,y,1,1)}return c}
 view(d,cam){const cy=cos(cam.yaw),sy=sin(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch),x=d[0]*cy+d[2]*sy,z=-d[0]*sy+d[2]*cy;return[x,d[1]*cp-z*sp,d[1]*sp+z*cp]}
 screen(o,cam){const v=this.view(o.d||dirOf(o.lon,o.lat),cam);return{x:cam.x+v[0]*cam.R,y:cam.y-v[1]*cam.R,z:v[2]}}
 pick(px,py,cam){const X=(px-cam.x)/cam.R,Y=-(py-cam.y)/cam.R,q=X*X+Y*Y;if(q>=1)return null;const Z=sqrt(1-q),cy=cos(cam.yaw),sy=sin(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch),wy=Y*cp+Z*sp,z1=-Y*sp+Z*cp,lon=atan2(X*cy-z1*sy,X*sy+z1*cy),lat=Math.asin(clamp(wy,-1,1));return{region:this.O[cellOf(lon,lat)],lon,lat}}
 // opt: {sel: regione evidenziata, fx:[{type,from,to,u}], calm:true senza guerra ambientale}
 draw(b,c2,t,cam,opt={}){
  const{w,h}=b,R=cam.R,CX=cam.x,CY=cam.y,cy=cos(cam.yaw),sy=sin(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch),K=this.K,FL=RAMPS[M.FLESH],{el,dt:DT,vein,lights,cl,F,O,edge,land,water,R:G}=this;
  if(!this.img||this.img.width!==w||this.img.height!==h){this.cv=mkCanvas(w,h);this.ix=this.cv.getContext('2d');this.img=this.ix.createImageData(w,h);this.la=new Float32Array(w*h);this.st=this.sky(w,h)}
  const o=this.img.data,LA=this.la,tk=floor(t*7),beat=pow4(sin(t*1.9))*.9,sel=opt.sel??-1,cloudU=floor(t*2.2)&TWM,cT=1-(1-K.cloud)*.72,
   dark=G.map(g=>clamp((g.flesh-.25)*2.2+(g.state==='rasa'?1:0))),sick=G.map(g=>clamp(g.inf)),mil=G.map(g=>g.mil),war=G.map(g=>g.fight>0||g.mil>=3),rz=G.map(g=>g.state==='rasa');
  const i2=1/TAU,ip=1/PI;
  for(let y=0,i=0;y<h;y++){const Y=-(y-CY)/R;for(let x=0;x<w;x++,i++){
   const j=i*4,X=(x-CX)/R,r2=X*X+Y*Y,by=BAYER[(y&3)*4+(x&3)];
   if(r2>=1){b.z[i]=-1e9;if(r2>1.9){o[j+3]=0;LA[i]=.6;continue}const q=sqrt(r2),l=(X*-.62+Y*.6)/q;LA[i]=clamp(.42+l*.6);const a=(1-(q-1)*13)*clamp(.35+l);if(a>by+.52){const u=a*.5;o[j]=K.air[0]*u;o[j+1]=K.air[1]*u;o[j+2]=K.air[2]*u;o[j+3]=255}else o[j+3]=0;continue}
   const Z=sqrt(1-r2);b.z[i]=Z*R;const wy=Y*cp+Z*sp,z1=-Y*sp+Z*cp,wx=X*cy-z1*sy,wz=X*sy+z1*cy;
   const U=atan2(wx,wz)*i2+.5,Vv=.5-Math.asin(wy>1?1:wy<-1?-1:wy)*ip,tx=(U*TW|0)&TWM,ty=min(TH-1,Vv*TH|0),ti=ty*TW+tx;
   let la=X*-.5+Y*.44+Z*.72+.2;la=la<0?0:la>1?1:la;LA[i]=la;
   const gx=(U*GW-.5+GW)%GW,gy=clamp(Vv*GH-.5,0,GH-1.01),gX=gx|0,gY=gy|0,fa=gx-gX,fb=gy-gY,g1=(gX+1)%GW,g0=gY*GW;
   const f0=(F[g0+gX]*(1-fa)+F[g0+g1]*fa)*(1-fb)+(F[g0+GW+gX]*(1-fa)+F[g0+GW+g1]*fa)*fb,d=DT[ti],ve=vein[ti],id=O[(Vv*GH|0)*GW+((U*GW|0)&255)];
   const f=f0-ve*.27+.075;let r,g,bl;
   if(f>0&&f0>-.5){
    const ph=ve*5+f0*34-t*3.1+d*2.5,up=DT[ty>1?ti-TW*2:ti],lf=DT[tx>1?ti-2:ti];let L=.5+la*3.3+(d-up)*9.5+(d-lf)*6.5+by*.75+sin(ph)*.42;
    if(ve<.1)L-=1.5;else if(ve<.19)L+=.35+(sin(f0*46-t*5.2+d*3)>.72?1.7:0)+beat*.4;else if(d>.72&&hash(tx>>1,ty>>1,floor(t*3+d*9))>.7)L-=1.1;
    L-=clamp(f0*1.5-.15,0,1)*.75;if(f<.02)L+=1.5+sin(t*6+d*20)*.6;if(L<.95)L=.95+by*.5;
    const q=FL[L>6?6:L|0];r=q[0];g=q[1];bl=q[2];
   }else{
    const e=el[ti],s=e-K.sea;let q,gl=0;
    if(s<0){let k=3+floor(s*26+by*.8+(K.glow?sin(t*1.4+d*14)*.6:0));k=k<0?0:k>3?3:k;q=water[k];gl=K.glow?.75:0}
    else{let k=floor(s*17+(d-.5)*2.4+by*.7+(abs(wy)>.86-d*.12&&!K.glow?3:0));k=k<0?0:k>5?5:k;q=land[k]}
    const rel=s>0?(e-el[ty>1?ti-TW*2:ti])*16+(e-el[tx>1?ti-2:ti])*11:0;
    let m=floor((la+rel*la)*7+by*.95)/7;m=m<.16?.16:m>1.3?1.3:m;
    if(s<0&&!K.glow){const gz=X*-.36+Y*.36+Z*.86;if(gz>.93&&hash(tx,ty,floor(t*4))>.62-(gz-.93)*6)m=2.1;else if(hash(tx,ty>>1,floor(t*2+d*6))>.965)m*=1.45}
    if(m<gl)m=gl;
    // nubi, con ombra
    const cu=(tx+cloudU)&TWM,cv=cl[ty*TW+cu];if(cv>cT+by*.05){const k=(.24+la*.95)*(cv>cT+.075?1:.72);r=lerp(q[0]*m,205*k+K.air[0]*.12,.86);g=lerp(q[1]*m,212*k+K.air[1]*.12,.86);bl=lerp(q[2]*m,222*k+K.air[2]*.12,.86)}
    else{if(cl[(ty>3?ty-4:ty)*TW+((cu-5)&TWM)]>cT)m*=.62;r=q[0]*m;g=q[1]*m;bl=q[2]*(m+.03)}
    const li=lights[ti];if(li&&dark[li-1]<d+.25){const sk=sick[li-1],fl=hash(tx,ty,floor(t*(2+sk*6)))>.12+sk*.35;if(fl){if(la<.5){const bad=sk>d;r=255;g=bad?70:186+d*54;bl=bad?46:104}else{r=r*.35+118;g=g*.35+110-sk*46;bl=bl*.35+100-sk*46}}}
    if(rz[id]&&d<.62){r*=.35;g*=.3;bl*=.32}
    if(f>-.1&&f0>-.5&&war[id]){const nz=hash(tx>>1,ty>>1,tk);if(nz>.955){r=255;g=130+nz*70;bl=40}else{r=r*.55+20;g*=.45;bl*=.45}}
    if(id===sel||(opt.border&&edge[(Vv*GH|0)*GW+((U*GW|0)&255)])){if(edge[(Vv*GH|0)*GW+((U*GW|0)&255)]){if(((x+y+floor(t*8))&3)<(id===sel?3:1)){r=r*.4+(id===sel?220:80);g=g*.4+(id===sel?200:70);bl=bl*.4+(id===sel?170:74)}}else if(id===sel){r=r*1.1+10;g=g*1.1+8;bl=bl*1.1+8}}
   }
   o[j]=r;o[j+1]=g;o[j+2]=bl;o[j+3]=255}}
  this.ix.putImageData(this.img,0,0);c2.drawImage(this.st,0,0);
  c2.fillStyle='#fff';for(const[x,y,z,k]of this.stars)if(z>.7&&sin(t*(1+z*2)+k)>.93)c2.fillRect(x,y,1,1);
  c2.drawImage(this.cv,0,0);
  // ---- rilievi vivi ----
  const P3=v=>[CX+v[0]*R,CY-v[1]*R,v[2]*R],V=d=>this.view(d,cam),on=(x,y,m=40)=>x>-m&&y>-m&&x<w+m&&y<h+m;
  const add=(d,a,s,c,u)=>[d[0]*s+a.tx[0]*c+a.ty[0]*u,d[1]*s+a.tx[1]*c+a.ty[1]*u,d[2]*s+a.tx[2]*c+a.ty[2]*u];
  const curve=(q,L,w0,th,m,ph,n=16,curl=1)=>{const s1=sin(t*1.3+ph)*.55+cos(ph*3),s2=cos(t*1.1+ph*2)*.55+sin(ph*5),a=P3(V(q.d)),c=P3(V(add(q.d,q,1+L*.75,s1*L*.35,s2*L*.35))),e=P3(V(add(q.d,q,1+L*(.95-curl*.25),(s1*1.1+curl*cos(ph+t*.3))*L*.8,(s2*1.1+curl*sin(ph+t*.3))*L*.8)));
   if(!on(a[0],a[1],R*.5))return e;const k=ceil(clamp(hypot(e[0]-a[0],e[1]-a[1],c[0]-a[0])/max(.8,w0*.35),7,n*3));b.fib=++b.id;b.fx=.7;b.fy=.7;for(let i=0;i<=k;i++){const u=i/k,v=1-u;b.ft=u-t*.35;const wv=sin(u*7-t*3+ph)*L*R*.055*u;const rr=(w0*(1-u)+th*u)*(1+.22*sin(u*11-t*5+ph));b.ell(v*v*a[0]+2*v*u*c[0]+u*u*e[0]+wv,v*v*a[1]+2*v*u*c[1]+u*u*e[1]-wv*.5,v*v*a[2]+2*v*u*c[2]+u*u*e[2],rr,rr,0,m)}b.fib=0;return e};
  const all=G.reduce((s,g)=>s+g.flesh,0)/G.length;
  for(const q of this.pts){const age=F[q.cell]-.05;if(age<=0)continue;const v=V(q.d);if(v[2]<-.35)continue;const s=P3(v);if(!on(s[0],s[1],R*.45))continue;const g=ease(clamp(age/.1)),rr=R*.031*q.r*g*(1+sin(t*2.2+q.ph)*.13)*(1+min(.4,age));
   b.ell(s[0],s[1],s[2],rr*(.4+.6*max(0,v[2])),rr*1.15,atan2(-v[1],v[0]),q.el>.8?M.MEMB:M.FLESH);
   if(q.k){const L=(.05+min(.8,age)*.24)*q.L*g*(1+max(0,all-.7)*1.6);curve(q,L,R*.017*g*(.7+q.r*.5),max(.5,R*.003),q.ph>5?M.MEMB:M.FLESH,q.ph,16,.6+q.r*.5)}
   if(q.eye&&age>.22&&v[2]>.12){const e=R*.03*(.7+q.r*.4)*ease(clamp((age-.22)/.1)),op=(t*.23+q.ph)%1>.95?.1:1,lo=sin(t*.4+q.ph)*3;b.ell(s[0],s[1],s[2]+rr*.5,e*1.35,e*1.2,0,M.FLESH);new Pen(b,s[0]+v[0]*rr*.3,s[1]-v[1]*rr*.3,1,1,s[2]+rr*.7).eye(0,0,0,max(1.3,e*.8),lo,op)}}
  for(const q of this.foci){const g0=G[q.region];if(g0&&g0.state==='rasa')continue;const g=.45+.55*clamp((g0?.flesh||0)*4+(g0?.inf||0)*.5);const v=V(q.d);if(v[2]<-.2)continue;const s=P3(v);if(!on(s[0],s[1]))continue;const k=1+pow4(sin(t*2.1+q.lon))*.22;for(let i=0;i<7;i++)curve(q,(.05+(i%3)*.03+(g0?.flesh||0)*.1)*g,R*.016*g,.5,i%3?M.FLESH:M.MEMB,i*.9+q.lon,12,1.5);b.ell(s[0]+v[0]*R*.015,s[1]-v[1]*R*.015,s[2]+R*.02,R*.032*g*k,R*.032*g*k,0,M.ORGAN);b.ell(s[0]+v[0]*R*.026,s[1]-v[1]*R*.026,s[2]+R*.036,R*.014*g*k,R*.014*g*k,0,M.ACID);if(v[2]>0)b.glow(s[0],s[1],R*.15*k,'190,230,60',.6)}
  // città con cinture militari
  for(const c of this.reg){const g=G[c.id],v=V(c.d);if(v[2]<-.12)continue;const s=P3(v);if(!on(s[0],s[1]))continue;const x=clamp((F[cellOf(c.lon,c.lat)]+.06)*4),big=c.cap?1.3:1,dead=g.state==='rasa';
   c.tw.forEach(([a,u,H,q],i)=>{const H1=H*big*(dead?.18:1-x*.4*q),e0=P3(V(add(c.d,c,.995,a*.8*big,u*.8*big))),e1=P3(V(add(c.d,c,1+H1,a*.8*big,u*.8*big))),n=ceil(max(3,H1*R/1.2)),fat=max(.75,R*.0085*(q>.7?1.6:1));for(let k=0;k<=n;k++){const f=k/n,rr=max(.7,fat*(1-f*.5));b.ell(lerp(e0[0],e1[0],f),lerp(e0[1],e1[1],f),lerp(e0[2],e1[2],f),rr,rr,0,x>f*.9+.08?M.FLESH:dead?M.CHAR:i%3?M.SUIT:M.METAL)}if(x<.4&&i%2&&!dead&&sin(t*2+i*2)>-.6)b.ell(e1[0],e1[1],e1[2]+1,.7,.7,0,M.HGLOW)});
   if(!dead&&g.mil>=2&&x<.95){const n=g.mil>=3?22:14,rr=.115*big;for(let i=0;i<n;i++){const a=i/n*TAU;if(g.mil===2&&i%4===3)continue;const e=P3(V(norm3(add(c.d,c,1,cos(a)*rr,sin(a)*rr))));b.ell(e[0],e[1],e[2]+R*.006,max(.8,R*.008),max(.8,R*.007),0,M.METAL);if((i+floor(t*5))%7===0)b.ell(e[0],e[1],e[2]+R*.015,.8,.8,0,M.HGLOW)}}
   if(v[2]>0&&!dead){if(x<.5)b.glow(s[0],s[1],R*.095*big,'255,190,110',.35);if(g.fight>0||x>.1&&x<.95)b.glow(s[0],s[1],R*.14,'255,90,20',(.35+g.fight*.5)+sin(t*9+c.id)*.2)}
   if(x>.7)for(let i=0;i<4;i++)curve(c,.13*(x-.45),R*.016,.5,M.FLESH,i*1.6+c.lon,14,1.2)}
  // archi
  const arc=(a,z,u,H)=>{const d=clamp(dot3(a,z),-1,1),om=Math.acos(d),so=sin(om)||1,k0=sin((1-u)*om)/so,k1=sin(u*om)/so,H1=1+sin(u*PI)*H*min(1,om);return P3(V([a[0]*k0+z[0]*k1,a[1]*k0+z[1]*k1,a[2]*k0+z[2]*k1].map(v=>v*H1)))};
  if(opt.links)for(const g of G)for(const j of g.near||[]){if(j<g.id)continue;const a=this.reg[g.id].d,z=this.reg[j].d,cut=(g.cut||[]).includes(j)||(G[j].cut||[]).includes(g.id),mineA=g.flesh>.05||g.inf>.05,mineB=G[j].flesh>.05||G[j].inf>.05,hot=opt.sel===g.id||opt.sel===j;const n=26;for(let k=2;k<n-1;k++){const u=k/n;if(cut&&k>10&&k<16)continue;const e=arc(a,z,u,.035);const run=(u*3-t*.55*(mineA&&!mineB?1:mineB&&!mineA?-1:0)+9)%1;const on=mineA||mineB;if(!hot&&!on&&k%3)continue;b.ell(e[0],e[1],e[2]+R*.012,hot?1.1:.8,hot?1.1:.8,0,cut?M.METAL:on?(run<.16?M.HEART:M.MEMB):hot?M.HGLOW:M.METAL)}if(cut)for(const u of[.4,.6]){const e=arc(a,z,u,.05);b.ell(e[0],e[1],e[2]+R*.02,1.6,1.6,0,M.HGLOW)}}
  const dirR=q=>q==null?null:typeof q==='number'?this.reg[q].d:q.d||dirOf(q.lon,q.lat);
  for(const f of opt.fx||[]){const u=f.u,z=dirR(f.to),v=z&&V(z),s=v&&P3(v);
   if(f.type==='spore'){const a=dirR(f.from)||norm3([z[0]-.9,z[1]+1.1,z[2]+.4]),far=f.from==null;for(let k=0;k<18;k++){const q=u*1.15-k*.014;if(q<0||q>1)continue;const e=far?P3(V(z.map((n,i)=>lerp(a[i]*2.6,n,q)))):arc(a,z,q,.5),rr=max(.7,R*.022*(1-k*.05));b.ell(e[0],e[1],e[2],rr,rr,0,k?k>7?M.GUM:M.FLESH:M.ACID);if(!k)b.glow(e[0],e[1],R*.13,'180,225,60',.8)}if(u>.87&&v[2]>0){const q=(u-.87)/.13;b.glow(s[0],s[1],R*.25*(1-q),'190,230,60',1);for(let k=0;k<8;k++){const an=k*.785,rr=R*.09*q;b.ell(s[0]+cos(an)*rr,s[1]+sin(an)*rr*.8,s[2]+R*.03,R*.01*(1-q)+.5,R*.01*(1-q)+.5,0,M.FLESH)}}}
   else if(f.type==='orbita'&&v[2]>0){const e=[s[0]+v[0]*R*.9+6,-6];const q=sin(min(1,u*1.6)*PI);if(q>0)for(let k=0;k<=60;k++)b.ell(lerp(e[0],s[0],k/60),lerp(e[1],s[1],k/60),R*1.5,1.2*q,1.2*q,0,M.HGLOW);b.glow(s[0],s[1],R*.42*q,'150,225,255',1);if(u>.4){const p=(u-.4)/.6,rr=R*.13*sin(p*PI);b.ell(s[0],s[1],s[2]+R*.02,rr,rr*.85,0,M.FIRE)}}
   else if(f.type==='esplosione'&&v[2]>0){const rr=R*.08*sin(u*PI);b.ell(s[0],s[1],s[2]+R*.03,rr,rr,0,M.FIRE);b.glow(s[0],s[1],R*.3*(1-u),'255,150,50',1)}
   else if(v&&v[2]>0){const c={epidemia:'200,230,70',frenesia:'255,40,50',psi:'200,120,255'}[f.type]||'255,120,90';for(let k=0;k<26;k++){const an=k/26*TAU,rr=R*.3*ease(u);b.ell(s[0]+cos(an)*rr,s[1]+sin(an)*rr*.85,s[2]+R*.04,1,1,0,f.type==='epidemia'?M.ACID:f.type==='psi'?M.RAD:M.HEART)}b.glow(s[0],s[1],R*.4,c,1-u)}}
  if(!opt.calm){const guns=this.reg.filter(c=>{const g=G[c.id];return g.mil>=3&&g.flesh<.6&&g.state!=='rasa'}),front=this.pts.filter(q=>abs(F[q.cell]-.05)<.07);
   if(guns.length&&front.length)for(let i=0;i<min(6,guns.length*2);i++){const c0=t*.42+i*.37,s0=floor(c0),u=c0-s0,c=guns[floor(hash(s0,i,3)*guns.length)],z=front[floor(hash(i,s0,8)*front.length)];if(dot3(c.d,z.d)<.1)continue;if(u<.72)for(let k=0;k<6;k++){const e=arc(c.d,z.d,max(0,u/.72-k*.018),.3);b.ell(e[0],e[1],e[2],.8,.8,0,k?M.METAL:M.HGLOW)}else{const v=V(z.d);if(v[2]>0){const s=P3(v),e=(u-.72)/.28,rr=R*.032*sin(e*PI);b.ell(s[0],s[1],s[2]+R*.03,rr,rr,0,M.FIRE);b.glow(s[0],s[1],R*.18*(1-e),'255,150,50',1)}}}
   const lvl=max(0,...G.map(g=>g.state==='presa'||g.state==='rasa'?0:g.mil)),ns=lvl>=4?4:lvl>=3?2:lvl>=2?1:0;for(let i=0;i<ns;i++){const a=t*(.16+i*.02)+i*2.1,inc=.35+i*.3,v=[cos(a)*1.2,sin(a)*sin(inc)*.96,sin(a)*cos(inc)*1.2],s=P3(v);if(!on(s[0],s[1]))continue;const q=max(.9,R*.012);b.ell(s[0],s[1],s[2],q*2.8,q*.9,-.25,M.METAL);b.ell(s[0]-q,s[1]-q*.6,s[2]+1,q,q*.7,0,M.SUIT);b.ell(s[0]-q*2.6,s[1]+q*.7,s[2]+1,.8,.8,0,sin(t*20+i)>0?M.FIRE:M.HGLOW);
    if(lvl>=4&&v[2]>.3&&(t*.5+i*.31)%1<.1&&front.length){const z=front.map(q=>V(q.d)).filter(q=>q[2]>.2)[i];if(z){const e=P3(z);for(let k=0;k<=26;k++)b.ell(lerp(s[0],e[0],k/26),lerp(s[1],e[1],k/26),R*1.3,.7,.7,0,M.HGLOW);b.glow(e[0],e[1],R*.13,'110,220,240',1)}}}}
 }
 // presenze enormi e strutture: ciascuna nella propria tela, perché hanno tavolozze diverse
 giants(cx,t,cam,list,lv=1){const R=cam.R;this.gb??=[];list.map(q=>{const o=q.r!=null?this.reg[q.r]:q;if(!o)return null;const v=this.view(o.d||dirOf(o.lon,o.lat),cam);return v[2]>.05?{q,x:cam.x+v[0]*R,y:cam.y-v[1]*R,z:v[2]}:null}).filter(Boolean).sort((a,b)=>a.z-b.z).slice(-7).forEach((g,i)=>{const{q}=g,H=q.k==='madre'?R*.56:q.k==='drago'?R*.46:q.k==='bestia'?R*.38:R*.21,B=q.k==='madre'?motherBounds(lv):q.k==='drago'?dragonBounds('volo'):q.k==='bestia'?beastBounds(q.b.kind):structBounds(q.s),k=H/((q.k==='drago'?B.y1-B.y0:-B.y0)+4),w=min(320,ceil((B.x1-B.x0)*k)+8),h=min(320,ceil(H)+8);if(g.x+w/2<0||g.y<0||g.x-w/2>cx.canvas.width||g.y-h>cx.canvas.height)return;let b=this.gb[i];if(!b||b.w<w||b.h<h||b.w>w*2.2){b=this.gb[i]=new Buf(w,h)}b.clear();
  const P=new Pen(b,b.w/2-(B.x0+B.x1)/2*k,b.h-3-(q.k==='drago'?B.y1*k:0),k,1);if(q.k==='drago')drawDragon(P,t,{pose:'volo',hp:1,strain,lod:H>80?1:2});else if(q.k==='madre')drawMother(P,t,{p:1,awake:true,level:lv,strain,lod:H>90?1:2});else if(q.k==='bestia')drawBeast(P,q.b,t,q.i,{lod:H>80?1:2,walk:t*1.2});else drawStructure(P,q.s,t,{strain,build:1,lod:H>60?1:2});b.shade([110,140,150],(1-g.z)*1.2);const x=Math.round(g.x-b.w/2+(q.i?R*.1:0)),y=Math.round(g.y-b.h+5-(q.k==='drago'?R*.1+sin(t*1.4)*2:0));cx.fillStyle='rgba(3,2,3,.55)';cx.fillRect(g.x-w*.3|0,g.y|0,w*.6|0,2);cx.drawImage(b.cv,x,y);cx.save();cx.translate(x,y);b.drawGlows(cx);cx.restore()})}
}
globalThis.Globe=Globe;
}
