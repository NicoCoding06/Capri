// Palcoscenico: tela a pixel interi, gesti (trascina, pizzica, tocca), passaggi fra scene, icone delle città.
const Stage=(()=>{
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let el,cv,cx,pins,W=0,H=0,K=1,D=1,buf,scene=null,name='',T=2,last=0,slow=0,fr=0,scaleUp=0,tr=null,noise=null,ps=[],hidden=false;
const scenes={};
function fit(){const r=el.getBoundingClientRect();if(r.width<20||r.height<20)return;D=devicePixelRatio||1;K=max(1,Math.round(r.width*D/(r.width>620?clamp(r.width*.56,360,560):250)))+scaleUp;const w=ceil(r.width*D/K),h=ceil(r.height*D/K);if(w===W&&h===H)return;W=w;H=h;cv.width=W;cv.height=H;cv.style.width=W*K/D+'px';cv.style.height=H*K/D+'px';buf=new Buf(W,H);noise=null;api.W=W;api.H=H;api.buf=buf;scene?.resize?.(W,H);if(still)requestAnimationFrame(()=>frame(0))}
const css=v=>v*K/D;
function frame(dt){if(!scene||!W)return;T+=dt;buf.clear();scene.draw(cx,T,dt);partsDraw(dt);if(tr)dissolve(dt)}
function loop(n){requestAnimationFrame(loop);if(document.hidden||hidden)return;const e=n-last;if(e<30)return;last=n;const dt=min(.1,e/1000);if(still&&!tr){if(n-(loop.k||0)<900)return;loop.k=n}
 const s=performance.now();frame(still?0:dt);const c=performance.now()-s;fr++;slow=slow*.96+min(c,60)*.04;if(slow>27&&fr>140&&scaleUp<2&&!tr){scaleUp++;slow=10;fr=0;W=0;fit()}}
function dissolve(dt){if(!noise||noise.length!==W*H){const n=Geo.noise3(77);noise=new Float32Array(W*H);for(let i=0;i<W*H;i++)noise[i]=n(i%W/17,(i/W|0)/17,2)*.7+n(i%W/5,(i/W|0)/5,4)*.3}
 tr.u+=dt/tr.d;let c=tr.u<.5?tr.u*2:2-tr.u*2;if(tr.u>=.5&&!tr.done){tr.done=1;tr.fn();frame(0);return}
 const im=cx.getImageData(0,0,W,H),o=im.data,FL=RAMPS[M.FLESH];const k=clamp(c)*1.25-.12;for(let i=0;i<noise.length;i++){const v=noise[i]*.62+.19;if(v<k){const j=i*4,e=k-v;const q=e<.03?FL[4]:e<.07?FL[2]:e<.13?FL[1]:FL[0];o[j]=q[0];o[j+1]=q[1];o[j+2]=q[2]}}cx.putImageData(im,0,0);if(tr.u>=1)tr=null}
// particelle
const PC={blood:['#c4242e','#7d101c','#ff6a5c'],spore:['#d8e07a','#9fb04a','#f4f6b8'],ember:['#ffb040','#ff6a18','#fff0b0'],acid:['#c8ee48','#7fae1c'],drool:['#e8a898','#ffd8c8'],steam:['#8fa8a8','#5c7476'],spark:['#e4c6ff','#9b4be4','#ffffff'],frost:['#d8f4fa','#8cc4d4']};
function em(kind,x,y,n=1){for(let i=0;i<n&&ps.length<420;i++){const r=Math.random,k=PC[kind]||PC.blood,p={k:kind,x,y,vx:(r()-.5)*70,vy:-r()*80,l:.5+r()*.6,c:k[floor(r()*k.length)],g:240};
 if(kind==='spore')Object.assign(p,{vx:(r()-.3)*16,vy:-14-r()*20,l:1.6+r()*1.6,g:-3});else if(kind==='ember')Object.assign(p,{vx:(r()-.5)*14,vy:-18-r()*24,l:.8+r(),g:-10});else if(kind==='acid'||kind==='drool')Object.assign(p,{vx:0,vy:4,l:1.4,g:130});else if(kind==='steam')Object.assign(p,{vx:(r()-.5)*8,vy:-10-r()*12,l:1+r(),g:-4});else if(kind==='frost')Object.assign(p,{vx:(r()-.5)*8,vy:3+r()*8,l:1.2+r(),g:6});else if(kind==='spark')Object.assign(p,{l:.2+r()*.3,g:60});ps.push(p)}}
function partsDraw(dt){const fy=scene.floor??H+9;ps=ps.filter(p=>{p.l-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.g>0&&p.y>fy){p.y=fy;p.vx=p.vy=0;p.l-=dt}if(p.l<=0)return false;cx.fillStyle=p.c;cx.fillRect(p.x|0,p.y|0,p.k==='blood'&&p.l>.5?2:1,1);return true})}
// gesti
const P=new Map();let g0=null,moved=0,downT=0,vel=[0,0],lastMove=0;
const loc=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
function gest(){const a=[...P.values()];if(a.length<2)return null;const[p,q]=a;return{d:hypot(p[0]-q[0],p[1]-q[1]),a:atan2(q[1]-p[1],q[0]-p[0]),x:(p[0]+q[0])/2,y:(p[1]+q[1])/2}}
function bind(){
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,loc(e));if(P.size===1){moved=0;downT=e.timeStamp;vel=[0,0];scene.hold?.(true)}else moved=99;g0=gest()});
 cv.addEventListener('pointermove',e=>{const p=loc(e);scene.hover?.(p[0],p[1]);const o=P.get(e.pointerId);if(!o)return;const dx=p[0]-o[0],dy=p[1]-o[1];P.set(e.pointerId,p);if(P.size===1){moved+=hypot(dx,dy);if(moved>3.5){scene.drag?.(dx,dy);const t=max(8,e.timeStamp-lastMove);vel=[lerp(vel[0],dx/t*1000,.45),lerp(vel[1],dy/t*1000,.45)]}lastMove=e.timeStamp}else{const g=gest();if(g&&g0){scene.zoom?.(g.d/(g0.d||1),g.x,g.y);let da=g.a-g0.a;da=atan2(sin(da),cos(da));scene.twist?.(da);scene.drag2?.(g.x-g0.x,g.y-g0.y);g0=g}}});
 const up=e=>{const p=P.get(e.pointerId);P.delete(e.pointerId);g0=gest();if(!p||P.size)return;scene.hold?.(false);if(e.type==='pointerup'&&moved<=3.5&&e.timeStamp-downT<600)scene.tap?.(p[0],p[1]);else if(moved<99&&e.timeStamp-lastMove<90)scene.fling?.(vel[0],vel[1])};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e);scene.zoom?.(Math.exp(-e.deltaY*.0016),p[0],p[1])},{passive:false});
 cv.addEventListener('keydown',e=>{const k={ArrowLeft:[14,0],ArrowRight:[-14,0],ArrowUp:[0,14],ArrowDown:[0,-14]}[e.key];if(k){e.preventDefault();scene.drag?.(...k)}else if(e.key==='+'||e.key==='=')scene.zoom?.(1.25,W/2,H/2);else if(e.key==='-')scene.zoom?.(.8,W/2,H/2)});
}
const api={W:0,H:0,buf:null,still,scenes,em,css,
 init(e){el=e;cv=e.querySelector('canvas');cx=cv.getContext('2d',{willReadFrequently:true});pins=e.querySelector('.pins');bind();new ResizeObserver(fit).observe(el);fit();requestAnimationFrame(loop)},
 // passa a una scena; quick = senza dissolvenza
 next:()=>tr&&!tr.done?tr.name:null,
 upd(n,a){if(tr&&!tr.done&&tr.name===n)Object.assign(tr.arg,a);else if(name===n)scene.update?.(a)},
 go(n,arg,quick){arg=arg||{};const fn=()=>{scene?.leave?.();ps=[];pins.textContent='';name=n;fr=0;scene=scenes[n];api.scene=n;scene.enter?.(arg);scene.resize?.(W,H);api.onScene?.(n)};if(!scene||quick)fn();else if(tr&&!tr.done){Object.assign(tr,{fn,name:n,arg})}else tr={u:0,d:.75,fn,name:n,arg}},
 get slow(){return slow},pinsEl:()=>pins,size:()=>[W,H],pause(v){hidden=v},busy:()=>!!tr,refresh(){if(still)frame(0)}};
return api})();

// ---------- pianeta ----------
Stage.scenes.pianeta=(()=>{
let globe=null,key='',cam={yaw:0,pitch:.15,z:1,R:0,x:0,y:0},tgt=null,vy=0,vp=0,held=false,idle=9,pl=[],data=null;const cache=new Map();
const col=g=>g.state==='rasa'?'rasa':g.state==='presa'?'presa':g.fight>0&&g.flesh>.02?'guerra':g.flesh>.02?'carne':g.inf>.004?'infetta':'sana';
const giants=()=>{const L=[];if(data.mother)L.push({k:'madre',r:data.mother.region});if(data.dragon&&typeof drawDragon==='function')L.push({k:'drago',r:data.dragon.region});if(data.boss&&data.boss.state!=='vinto'&&data.boss.beast)L.push({k:'bestia',r:data.boss.region,b:data.boss.beast,i:0});for(const b of data.beasts||[])L.push({k:'bestia',r:b.region,b,i:1});for(const p of data.places||[])if(p.enemy&&p.state!=='distrutto'&&p.state!=='ignoto')L.push({k:'strutt',lon:p.lon,lat:p.lat,s:p.kind});return L};
const near=()=>{const[w,h]=[Stage.W,Stage.H];cam.R=min(w,h)*.415*cam.z;cam.x=w/2;cam.y=h/2};
function build(){const box=Stage.pinsEl();box.textContent='';pl=[];const add=(o,cls,html,fn)=>{const b=document.createElement('button');b.className='pin '+cls;b.innerHTML=html;b.onclick=fn;box.append(b);pl.push({o,b,cls,t:b.querySelector('span')})};
 data.regions.forEach((g,i)=>add({lon:g.lon,lat:g.lat,g:i,cap:g.cap},'city'+(g.cap?' cap':''),`<i></i><span>${g.name}</span>`,()=>(data.onPin||data.onRegion)?.(i)));
 (data.places||[]).filter(p=>p.state!=='ignoto').forEach(p=>add({lon:p.lon,lat:p.lat,p:p.id},'place'+(p.boss?' boss':p.enemy&&!p.captured?' en':'')+(['esplorato','preso','distrutto'].includes(p.state)&&!p.game?' done':''),`<i></i><span>${p.n}</span>`,()=>data.onPlace?.(p)));
 (data.foci||[]).forEach((f,i)=>add({lon:f.lon,lat:f.lat,f:i},'focus',`<i></i>`+`<span>${data.calm?'':'Focolaio '+(i+1)}</span>`,()=>{}))}
function sync(){const placed=[];for(const p of pl){const s=globe.screen(p.o,cam),vis=s.z>.12&&s.x>4&&s.y>4&&s.x<Stage.W-4&&s.y<Stage.H-4;p.b.style.display=vis?'':'none';if(!vis)continue;const x=Stage.css(s.x),y=Stage.css(s.y);p.b.style.transform=`translate(${x}px,${y}px)`;p.b.style.opacity=clamp((s.z-.1)*5);
  if(p.o.g!=null){const g=data.regions[p.o.g],c=col(g),sel=data.sel===p.o.g;if(p.c!==c+sel+g.mil){p.c=c+sel+g.mil;p.b.className=`pin city ${p.o.cap?'cap ':''}s-${c}${sel?' sel':''}${g.mil>=3?' mil':''}`;p.b.setAttribute('aria-label',`${g.name}${p.o.cap?', capitale':''}: ${data.label?.(g)||c}`)}}
  p.xy=[x,y,s.z]}
 for(const p of [...pl].filter(p=>p.xy&&p.b.style.display!=='none').sort((a,b)=>pri(b)-pri(a))){const w=(p.t.textContent.length*7+18),r=[p.xy[0]-w/2,p.xy[1]+11,w,17],hit=placed.some(q=>r[0]<q[0]+q[2]&&q[0]<r[0]+r[2]&&r[1]<q[1]+q[3]&&q[1]<r[1]+r[3]);p.t.style.visibility=hit||p.xy[2]<.3?'hidden':'';if(!hit)placed.push(r)}}
const pri=p=>(p.o.g!=null&&data.sel===p.o.g?9:0)+(p.o.cap?3:0)+(p.o.g!=null?2:0)+p.xy[2];
return{
 // arg {planet:{seed,biome},race,regions,foci,sel,onRegion,onFocus,label,fx,focus,calm}
 enter(a){data=a;const k=a.planet.seed+a.planet.biome;globe=cache.get(k);if(!globe){globe=new Globe(a.planet,a.race,a.regions);cache.set(k,globe);if(cache.size>4)cache.delete(cache.keys().next().value)}if(key!==k){key=k;const c=a.regions[a.focus??a.mother?.region??a.regions.reduce((b,g,i,r)=>(g.sw||0)+(g.flesh||0)*9>(r[b].sw||0)+(r[b].flesh||0)*9?i:b,0)];cam.yaw=-c.lon-.25;cam.pitch=clamp(c.lat*.7,-.9,.9);cam.z=.35;tgt={z:1}}else if(cam.z>1.8){tgt={z:1}}if(a.focus!=null)this.focus(a.focus);build()},
 update(a){const kk=d=>(d?.foci||[]).length+'|'+(d?.places||[]).map(p=>p.id+p.state).join(),n=kk(data);Object.assign(data,a);if(kk(data)!==n)build()},
 focus(i,z){if(!data||typeof i==='number'&&!data.regions[i])return;const g=typeof i==='number'?data.regions[i]:i;let dy=-g.lon-cam.yaw;dy=atan2(sin(dy),cos(dy));tgt={yaw:cam.yaw+dy,pitch:clamp(g.lat,-1.2,1.2),z:z??(cam.z>1.9?1.15:max(cam.z,1.2))};idle=0;vy=vp=0},
 dive(i,fn){this.focus(i,6);setTimeout(fn,Stage.still?0:260)},
 cam,resize:near,hold(v){held=v;if(v){tgt=null;vy=vp=0}idle=0},
 drag(dx,dy){tgt=null;cam.yaw+=dx/cam.R;cam.pitch=clamp(cam.pitch+dy/cam.R,-1.3,1.3);idle=0},
 fling(x,y){vy=clamp(x/cam.R,-6,6);vp=clamp(y/cam.R,-4,4)},
 zoom(f){tgt=null;cam.z=clamp(cam.z*f,.7,3.4);idle=0},
 tap(x,y){const q=globe.pick(x,y,cam);if(q&&q.region>=0)data.onRegion?.(q.region);else data.onRegion?.(null)},
 draw(cx,t,dt){idle+=dt;if(tgt){const k=1-Math.exp(-dt*5.5);for(const a in tgt)cam[a]+=(tgt[a]-cam[a])*k;if(Object.keys(tgt).every(a=>abs(tgt[a]-cam[a])<.003))tgt=null}else if(!held){cam.yaw+=vy*dt;cam.pitch=clamp(cam.pitch+vp*dt,-1.3,1.3);const f=Math.exp(-dt*2.6);vy*=f;vp*=f;if(idle>7&&data.sel==null&&!Stage.still)cam.yaw+=dt*.055*min(1,(idle-7)/3)}
  near();const b=Stage.buf;const kf=1-Math.exp(-dt*.9);if(!data.vis||data.vis.length!==data.regions.length)data.vis=data.regions.map(g=>g.flesh);else data.regions.forEach((g,i)=>data.vis[i]+=(g.flesh-data.vis[i])*(Stage.still?1:kf));globe.set(data.regions.map((g,i)=>({...g,flesh:data.vis[i]<.002?0:data.vis[i]})),data.foci);data.fx=(data.fx||[]).filter(f=>(f.u+=dt/(f.d||2.2))<1);globe.draw(b,cx,t,cam,{sel:data.sel,fx:data.fx,calm:data.calm,links:!data.calm});b.shade([110,140,150],0,globe.la);cx.drawImage(b.cv,0,0);b.drawGlows(cx);if(typeof drawBeast==='function')try{const L=giants();if(L.length)globe.giants(cx,t,cam,L,data.mlevel||1)}catch(e){console.warn(e)}sync()},out(){tgt={z:.95}},
 leave(){Stage.pinsEl().textContent='';pl=[]},fx(f){if(data)(data.fx??=[]).push({u:0,...f})}
}})();
