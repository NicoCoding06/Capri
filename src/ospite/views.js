// Scene del palcoscenico oltre al pianeta: galassia, città, nido (corpo delle caste), cella (razza ospite)
const COLD=ramp('040607 080c0e 0d1518 132124 1b2e31 274245 385859 517371 74968e'),CELLR=ramp('040609 080c12 0d141d 14202c 1e3040 2c4659 406276 5c8597 8cb0ba'),BLOODR=ramp('0a0405 180609 2b0a10 440f18 621722 86242c'),NESTR=ramp('070304 120508 200910 330d18 4a1220 64182a 7e2234 9a3040 b84a50');
// nest: cavità di carne; cell: contenitore di una razza prigioniera
function roomBG(w,h,gy,kind,seed=3){
 const cx=w*.5,cy=gy*.5,R=min(w*.38,gy*.5),r=rng(seed*7+(kind==='cell'?5:3)),n=Geo.noise3(seed+40),stain=Array.from({length:9},()=>[r()*w,gy+4+r()*(h-gy-6),8+r()*26,2+r()*4]),cell=kind==='cell';
 const c=dither(w,h,cell?CELLR:COLD,(x,y)=>{const dx=x-cx,dy=y-cy,d=hypot(dx,dy),nz=n(x/9,y/9,1)-.5,nf=n(x/3,y/3,5)-.5;let v;
  if(y<gy){v=.19-.13*abs(dx)/(w*.5)+.09*(1-y/gy)+nz*.05+nf*.035;const pw=cell?26:38,px=((x-cx+w*4)%pw+pw)%pw,py=(y+floor((x-cx+w*4)/pw)%2*19)%38;if(px<1||py<1)v-=.1;else if(px<2||py<2)v+=.05;if((px>3&&px<5||px>pw-5&&px<pw-3)&&(py>3&&py<5||py>34&&py<36))v+=.08;
   if(cell){const tw=w*.27;if(abs(dx)<tw&&y>gy*.05){const u=abs(dx)/tw;v=.6-.46*u*u*u-.2*abs(y-gy*.42)/gy+nz*.05;if(abs(dx)>tw-2)v=.74;if(dx>-tw*.84&&dx<-tw*.74)v+=.15;if(dx>tw*.62&&dx<tw*.66)v+=.09;if(y<gy*.11||y>gy-8)v=(y%4<1)?.08:.3-.12*u;}}
   else{const a=atan2(dy,dx),wob=n(cos(a)*2+4,sin(a)*2+4,2)*9;if(d<R+wob-4){v=.76-.46*(d/R)*(d/R)-.12*(dy/R)+nz*.07;const m=abs(((x-cx)%24+24)%24-12);if(m>11.1||abs(((y-cy)%30+30)%30-15)>14.2)v-=.26;}else if(d<R+wob)v=.06}
   const pil=min(x,w-1-x),pw2=w*.09;if(pil<pw2){v=.05+.13*sin(pil/pw2*PI)+nf*.04;if(y%26<2)v+=.07}if(y<9)v=y%5<1?.18:.07;
  }else{const u=(y-gy)/(h-gy);v=.3*(1-u*.7)-.2*abs(dx)/(w*.5)+nf*.05;if(y-gy<2)v=.37-.2*abs(dx)/(w*.5);const vx=dx/(1+u*1.7);if(((vx%22)+22)%22<1)v-=.09;if([0,5,13,26,44].includes(y-gy-3))v-=.08;for(const[sx,sy,a,b]of stain){const e=((x-sx)/a)**2+((y-sy)/b)**2;if(e<1)return[.8-e*.55+nf*.3,BLOODR]}}
  return clamp(v)});return c}
function fleshFrame(w,h,gy,r){const T=[],B=[];for(let i=0;i<11;i++){const l=i%2,x=l?r()*w*.19:w-r()*w*.19;T.push({x,L:gy*(.18+r()*.55),s:l?1:-1,r:3+r()*3.5,p:r()*9,b:r()*14})}for(let i=0;i<34;i++){const l=i%2,u=r();B.push({x:l?u*u*w*.24:w-u*u*w*.24,y:i<20?-1+r()*5:gy+1+r()*4,rx:3+r()*7,ry:2.5+r()*4,p:r()*9})}return{T,B}}
function drawFrame(b,F,t){const P=new Pen(b,0,0,1,1,-30);for(const q of F.T)P.tube(q.x,-3,q.x+q.s*6+sin(t*.7+q.p)*3,q.L*.5,q.x+q.s*q.b+sin(t*.9+q.p)*6,q.L,q.r,.7,M.FLESH,0,0,3,t*1.6+q.p);for(const q of F.B)P.e(q.x,q.y,q.p%4,q.rx*(1+sin(t*1.8+q.p)*.07),q.ry*(1+sin(t*1.8+q.p+1)*.1),0,M.FLESH)}
function floorShadow(cx,x,y,r){cx.fillStyle='rgba(2,2,3,.62)';for(let j=-4;j<=4;j++){const w=r*sqrt(1-(j/5)**2);cx.fillRect(x-w|0,y+j|0,w*2|0,1)}}

// ---- corpo di una casta: arg {caste,build,strain,onTap}
Stage.scenes.sciame=(()=>{let a={},bg,fr,look=0,grow={},lash=null,o={x:0,y:0,s:1},s0=null,gy=0;
 return{enter(x){a=x;s0=null;if(a.strain!=null)setStrain(a.strain)},leave(){if(a.home!=null)setStrain(a.home)},update(x){if((x.strain??x.home??strain)!==strain)setStrain(x.strain??x.home);a.strain=undefined;if(x.caste&&x.caste!==a.caste){s0=null;grow={}}Object.assign(a,x)},grow(p){grow[p]=0;Stage.em('blood',Stage.W*.5,gy*.6,34)},
 resize(w,h){gy=floor(h*.83);bg=roomBG(w,h,gy,'nest',3);fr=fleshFrame(w,h,gy,rng(8));s0=null},
 hover(x,y){look=atan2(y-Stage.H*.4,x-Stage.W*.6)},tap(x,y){look=atan2(y-Stage.H*.4,x-Stage.W*.6);if(!Stage.still)lash={x,y,u:0};a.onTap?.()},drag(){},
 draw(cx,t,dt){const b=Stage.buf,W=Stage.W,H=Stage.H;cx.drawImage(bg,0,0);const B=creatureBounds(a.caste,a.build),bw=B.x1-B.x0,bh=-B.y0+2,s=min(W*.9/bw,(gy-4)/bh,3.2);const x=W/2-(B.x0+B.x1)/2*s,y=gy+(H-gy)*.36,k=s0?min(1,dt*6):1;if(!s0)s0={x,y,s};s0.x+=(x-s0.x)*k;s0.y+=(y-s0.y)*k;s0.s+=(s-s0.s)*k;Stage.scenes.sciame.floor=s0.y+3;
  const G={};for(const p in PARTS){const g=grow[p];if(g==null)G[p]=1;else{grow[p]=g+dt*1.4;const u=min(1,g);G[p]=u<1?max(.05,1+2.4*(u-1)**3+1.4*(u-1)**2):1;if(u>=1)delete grow[p]}}
  floorShadow(cx,s0.x+(B.x0+B.x1)/2*s0.s,s0.y,bw*.36*s0.s);drawFrame(b,fr,t);const P=new Pen(b,s0.x,s0.y,s0.s,1);drawCreature(P,a.caste,a.build,t,{look,grow:G,em:Stage.em,stage:a.stage??.5+.5*sin(t*.4),lod:Stage.slow>19?1:0});
  if(lash){lash.u+=dt*2.4;const u=lash.u;if(u>=1)lash=null;else{const e=sin(min(1,u)*PI),bx=0,by=-34,tx=(lash.x-s0.x)/s0.s,ty=(lash.y-s0.y)/s0.s;P.tube(bx,by,(bx+tx)/2,min(by,ty)-20,lerp(bx,tx,e),lerp(by,ty,e),4,1.3,M.FLESH,18,24,5,t*9);P.spike(lerp(bx,tx,e),lerp(by,ty,e),atan2(ty-by,tx-bx),8,2,M.BONE,25);if(u>.42&&!lash.h){lash.h=1;Stage.em('blood',lash.x,lash.y,18)}}}
  b.shade();cx.drawImage(b.cv,0,0);b.drawGlows(cx)}}})();

// ---- creature enormi: la Madre o una bestia. arg {mode:'madre'|'bestie',mother,beast,strain}
Stage.scenes.colosso=(()=>{let a={},bg,fr,gy=0,look=0,z=null;return{enter(x){a=x;z=null},update(x){if(x.mode!==a.mode||x.beast?.id!==a.beast?.id||x.drago?.state!==a.drago?.state)z=null;Object.assign(a,x)},resize(w,h){gy=floor(h*.86);bg=roomBG(w,h,gy,'nest',11);fr=fleshFrame(w,h,gy,rng(21));z=null},hover(x,y){look=atan2(y-Stage.H*.4,x-Stage.W*.6)},drag(){},tap(x,y){look=atan2(y-Stage.H*.4,x-Stage.W*.6);Stage.em('blood',x,y,14);Sfx.play('carne')},
 draw(cx,t,dt){const b=Stage.buf,W=Stage.W,H=Stage.H,M1=a.mode==='madre',DR=a.mode==='drago',ps=DR?(a.drago.state==='uovo'?'uovo':'terra'):'',B=DR?dragonBounds(ps):M1?motherBounds(a.mother?.level||1):beastBounds(a.beast.kind),bw=B.x1-B.x0,bh=-B.y0+2,s=min(W*.96/bw,(gy-3)/bh),x=W/2-(B.x0+B.x1)/2*s,y=gy+(H-gy)*.42;Stage.scenes.colosso.floor=y+3;cx.drawImage(bg,0,0);floorShadow(cx,W/2,y,bw*.4*s);drawFrame(b,fr,t);const P=new Pen(b,x,y,s,1);if(DR)drawDragon(P,t,{pose:ps,hp:a.drago.hp,p:a.drago.p,strain:a.strain,look,em:Stage.em,lod:Stage.slow>20?1:0});else if(M1)drawMother(P,t,{p:a.mother?.p||0,level:a.mother?.level||1,awake:!!a.mother?.awake,strain:a.strain,look,em:Stage.em,lod:Stage.slow>20?1:0});else drawBeast(P,a.beast,t,a.beast.state==='selvaggio'?0:1,{look,em:Stage.em,lod:Stage.slow>20?1:0});b.shade();cx.drawImage(b.cv,0,0);b.drawGlows(cx)}}})();

// ---- cella: arg {race, inf}
Stage.scenes.ospiti=(()=>{let a={},bg,fr,gy=0,inf=0;return{enter(x){a=x;inf=x.inf||0;useRace(a.race)},update(x){Object.assign(a,x);useRace(a.race)},resize(w,h){gy=floor(h*.84);bg=roomBG(w,h,gy,'cell',7);fr=fleshFrame(w,h,gy,rng(5))},drag(){},tap(x,y){Stage.em('blood',x,y,8)},
 draw(cx,t,dt){const b=Stage.buf,W=Stage.W,H=Stage.H,s=min(W/118,gy/104),x=W*.5-2*s,y=gy+(H-gy)*.34;Stage.scenes.ospiti.floor=y+3;inf+=((a.inf||0)-inf)*min(1,dt*3);cx.drawImage(bg,0,0);floorShadow(cx,x,y,28*s);drawFrame(b,fr,t);drawHost(new Pen(b,x,y,s),a.race,t,inf,{role:'soldato',lod:0});if(inf>.5&&Math.random()<dt*2)Stage.em('blood',x+(Math.random()-.5)*20*s,y-40*s);b.shade([120,170,190]);cx.drawImage(b.cv,0,0);b.drawGlows(cx)}}})();

// ---- galassia: arg {model,onPick,focus,labels(cam)->[{x,y,t,c}]}
Stage.scenes.galassia=(()=>{let gm,a={},cam={x:0,y:0,zoom:1},tgt=null,vx=0,vy=0,held=0,els=[],first=true;
 let db=null;
 // draghi in viaggio: sagoma che batte le ali lungo la rotta, tratteggio davanti
 const draghi=(cx,t,L)=>{for(const d of L){const P=u=>{const q=gm.arc?gm.arc(d,u):[lerp(d.ax,d.bx,u),lerp(d.ay,d.by,u)];return gm.toScreen(q[0],q[1],cam)},q=P(d.u),n=P(min(1,d.u+.02)),sx=n[0]<q[0]?-1:1;cx.fillStyle='#b9da4a';for(let i=1;i<14;i++){const u=d.u+(1-d.u)*i/14,g=P(u);if((i+(t*4|0))%3===0)cx.fillRect(g[0]|0,g[1]|0,1,1)}
  if(typeof drawDragon!=='function'){cx.fillStyle='#d8323f';cx.fillRect(q[0]-2|0,q[1]-2|0,5,4);continue}if(q[0]<-60||q[1]<-60||q[0]>Stage.W+60||q[1]>Stage.H+60)continue;const B=dragonBounds('volo'),k=clamp(30+22*cam.zoom,34,76)/(B.x1-B.x0),w=ceil((B.x1-B.x0)*k)+8,h=ceil((B.y1-B.y0)*k)+8;if(!db||db.w!==w||db.h!==h)db=new Buf(w,h);db.clear();drawDragon(new Pen(db,w/2-(B.x0+B.x1)/2*k,4-B.y0*k,k,1),t,{pose:'volo',hp:d.hp,strain,lod:2});db.shade([150,120,140]);cx.save();cx.translate(q[0]|0,(q[1]|0)+(sin(t*1.6)*2|0));if(sx<0)cx.scale(-1,1);cx.drawImage(db.cv,-w/2|0,-h/2|0);cx.restore()}};
 const unit=()=>{const p=gm.toScreen(0,0,cam),q=gm.toScreen(100,0,cam);return hypot(q[0]-p[0],q[1]-p[1])/100||1};
 return{cam,enter(x){a=x;gm??=new GalaxyMap(max(8,Stage.W),max(8,Stage.H));els=[];if(first&&a.focus){cam.x=a.focus.x;cam.y=a.focus.y;first=false}else if(a.focus)this.focus(a.focus)},update(x){Object.assign(a,x)},focus(p,z){tgt={x:p.x,y:p.y,zoom:z||max(cam.zoom,1.05)}},
 resize(w,h){gm?.resize(w,h)},hold(v){held=v;if(v){tgt=null;vx=vy=0}},drag(dx,dy){tgt=null;const u=unit();cam.x-=dx/u;cam.y-=dy/u},drag2(dx,dy){this.drag(dx,dy)},fling(x,y){const u=unit();vx=-x/u;vy=-y/u},
 zoom(f,x,y){tgt=null;const u0=unit(),z=clamp(cam.zoom*f,.35,3);cam.zoom=z;const u1=unit(),dx=x-Stage.W/2,dy=y-Stage.H/2;cam.x+=dx/u0-dx/u1;cam.y+=dy/u0-dy/u1},
 tap(x,y){a.onPick?.(gm.pick(x,y,cam,a.model))},view(){const u=unit(),w=Stage.W/u/2,h=Stage.H/u/2;return{x0:cam.x-w,y0:cam.y-h,x1:cam.x+w,y1:cam.y+h}},
 draw(cx,t,dt){if(tgt){const k=1-Math.exp(-dt*5);for(const q in tgt)cam[q]+=(tgt[q]-cam[q])*k;if(abs(tgt.x-cam.x)+abs(tgt.y-cam.y)<.5&&abs(tgt.zoom-cam.zoom)<.01)tgt=null}else if(!held){cam.x+=vx*dt;cam.y+=vy*dt;const f=Math.exp(-dt*4);vx*=f;vy*=f}
  a.tick?.(this.view(),cam);gm.draw(cx,t,dt,a.model,cam);if(a.model.drakes?.length)draghi(cx,t,a.model.drakes);
  const L=a.labels?.(cam)||[],box=Stage.pinsEl();while(els.length<L.length){const e=document.createElement('div');box.append(e);els.push(e)}const placed=[];els.forEach((e,i)=>{const l=L[i];if(!l){e.style.display='none';return}const p=gm.toScreen(l.x,l.y,cam),x=Stage.css(p[0]),y=Stage.css(p[1])+(l.dy||0),w=l.t.length*7.4+10,r=[x-w/2,y,w,16],bad=p[0]<-20||p[1]<-10||p[0]>Stage.W+20||p[1]>Stage.H+4||placed.some(q=>r[0]<q[0]+q[2]&&q[0]<r[0]+r[2]&&r[1]<q[1]+q[3]&&q[1]<r[1]+r[3]);if(bad){e.style.display='none';return}placed.push(r);e.style.display='';if(e.textContent!==l.t)e.textContent=l.t;const c='lbl '+(l.c||'');if(e.className!==c)e.className=c;e.style.transform=`translate(calc(${x.toFixed(1)}px - 50%),${y.toFixed(1)}px)`})},
 leave(){els=[]}}})();

// ---- città: arg {key,info,region()->regione,builds,onPick,fx}
Stage.scenes.citta=(()=>{let cv,a={},cam,tip=null,key='',z0=0;const cache=new Map();
 const mk=()=>{const w=max(60,Stage.W),h=max(60,Stage.H);cv=cache.get(a.key);if(!cv){cv=new CityView(w,h,a.info);cache.set(a.key,cv);if(cache.size>2)cache.delete(cache.keys().next().value)}cv.resize(w,h);cam=cv.home?cv.home(a.region()):{x:0,y:0,zoom:1.4,yaw:.6};z0=1};
 return{get cam(){return cam},enter(x){a=x;a.fx??=[];mk();const e=document.createElement('div');e.className='lbl';e.style.display='none';Stage.pinsEl().append(e);tip={e,l:0}},update(x){Object.assign(a,x)},resize(w,h){if(cv&&w>40)cv.resize(w,h)},
 drag(dx,dy){cv.pan?.(cam,dx,dy);cv.clampCam?.(cam);tip.l=0},drag2(dx,dy){this.drag(dx,dy)},zoom(f,x,y){if(!cam)return;if(cv.zoomAt)cv.zoomAt(cam,f,x,y);else cam.zoom=clamp(cam.zoom*f,1,4);cv.clampCam?.(cam);tip.l=0;if(f<.97&&cam.zoom<=1.01){z0-=.12;if(z0<0)a.onExit?.()}else if(f>1)z0=1},twist(d){if(cam)cam.yaw+=d},turn(d){if(cam)cam.yaw+=d},
 tap(x,y){const p=cv.pick?.(x,y,cam);if(!p)return;tip.l=3.2;tip.e.textContent=p.text||p.name||'';const X=clamp(Stage.css(x),70,Stage.css(Stage.W)-70),Y=max(4,Stage.css(y)-30);tip.e.style.cssText=`transform:translate(calc(${X}px - 50%),${Y}px);white-space:normal;max-width:220px;text-align:center`;a.onPick?.(p)},
 fx(f){a.fx.push({u:0,x:0,y:0,...f})},
 draw(cx,t,dt){const g=a.region();a.fx=a.fx.filter(f=>(f.u+=dt/(f.d||2.5))<1);cv.draw(cx,t,dt,{...g,fx:a.fx},cam,a.builds);if(tip.l>0){tip.l-=dt;if(tip.l<=0)tip.e.style.display='none'}}}})();
