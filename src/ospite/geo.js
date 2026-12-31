// Geografia pura (niente DOM): usata da regole, mappamondo e vista città. Stesso seme = stesso pianeta.
(function(root){
const TAU=Math.PI*2,PI=Math.PI,{floor,sin,cos,abs,sqrt,asin,acos,atan2,max,min}=Math;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function noise3(seed){const g=new Float32Array(4096),r=rng(seed);for(let i=0;i<4096;i++)g[i]=r();const at=(x,y,z)=>g[((x&15)<<8)|((y&15)<<4)|(z&15)],l=(p,q,t)=>p+(q-p)*t;
 return(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z);let a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
  return l(l(l(at(X,Y,Z),at(X+1,Y,Z),a),l(at(X,Y+1,Z),at(X+1,Y+1,Z),a),b),l(l(at(X,Y,Z+1),at(X+1,Y,Z+1),a),l(at(X,Y+1,Z+1),at(X+1,Y+1,Z+1),a),b),c)}}
// biomi: sea = quota del mare/bassopiano; luce, umid, temp, grav, rad da 0 a 1
const BIOMES={
 umido:{n:'umido',sea:.53,luce:.35,umid:.95,temp:.6,rad:.1},
 desertico:{n:'desertico',sea:.36,luce:.95,umid:.08,temp:.85,rad:.25},
 glaciale:{n:'glaciale',sea:.5,luce:.4,umid:.5,temp:.05,rad:.15},
 morente:{n:'morente',sea:.42,luce:.1,umid:.15,temp:.4,rad:.95},
 vulcanico:{n:'vulcanico',sea:.45,luce:.3,umid:.2,temp:1,rad:.4},
 fungino:{n:'fungino',sea:.44,luce:.2,umid:.85,temp:.5,rad:.35},
 oceanico:{n:'oceanico',sea:.6,luce:.7,umid:1,temp:.5,rad:.05},
 abissale:{n:'abissale',sea:.5,luce:.0,umid:.6,temp:.2,rad:.3}};
const dirOf=(lon,lat)=>[cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cache=new Map();
function field(seed){let f=cache.get(seed);if(!f){const n=noise3(seed*17+1),m=noise3(seed*17+2);f={n,m,el:(x,y,z)=>n(x*1.7+5,y*1.7+5,z*1.7+5)*.52+n(x*3.9+9,y*3.9,z*3.9)*.27+n(x*8.5,y*8.5+4,z*8.5)*.14+m(x*19,y*19,z*19)*.07};cache.set(seed,f);if(cache.size>40)cache.delete(cache.keys().next().value)}return f}
const S1=['Va','Oth','Kre','Il','Zu','Mar','Syn','Eth','Dro','Qua','Vel','Nor','Hy','Ux','Bae','Tir','Gol','Aph'],S2=['ra','thel','mor','una','ix','os','ane','urr','eda','oth','ium','ka'];
// n città su terraferma, ben distanziate. La prima è la capitale.
function cities(seed,biome,n){const B=BIOMES[biome],f=field(seed),r=rng(seed*733+3),out=[],used=new Set();
 for(let t=0;out.length<n&&t<9000;t++){const lon=(r()-.5)*TAU,lat=asin((r()*2-1)*.82),d=dirOf(lon,lat),e=f.el(...d),lax=t>5000;if(!lax&&(e<B.sea+.012||e>B.sea+.22))continue;if(lax&&e<B.sea-.02&&t<8000)continue;const gap=t<2500?.42:t<5000?.62:.8;if(out.some(c=>dot(c.d,d)>gap))continue;
  let nm;do nm=S1[floor(r()*S1.length)]+S2[floor(r()*S2.length)];while(used.has(nm));used.add(nm);out.push({id:out.length,name:nm,lon,lat,d,cap:false,pop:+(1.2+r()*13).toFixed(1)})}
 out[0].cap=true;out[0].pop=+(out[0].pop+10).toFixed(1);
 // vicini: i 2-4 più prossimi, simmetrico, grafo connesso
 const ang=(a,b)=>acos(max(-1,min(1,dot(a.d,b.d))));for(const c of out)c.near=[];const link=(a,b)=>{if(a!==b&&!a.near.includes(b.id)){a.near.push(b.id);b.near.push(a.id)}};
 for(const c of out)[...out].filter(o=>o!==c).sort((a,b)=>ang(c,a)-ang(c,b)).slice(0,2).forEach(o=>link(c,o));
 for(;;){const seen=new Set([0]),q=[0];while(q.length)for(const k of out[q.pop()].near)if(!seen.has(k)){seen.add(k);q.push(k)}if(seen.size===out.length)break;let best=null;for(const a of out)if(seen.has(a.id))for(const b of out)if(!seen.has(b.id)){const g=ang(a,b);if(!best||g<best[0])best=[g,a,b]}link(best[1],best[2])}
 return out}
const Geo={BIOMES,rng,noise3,field,cities,dirOf,dot};
if(typeof module!=='undefined')module.exports=Geo;root.Geo=Geo;
})(typeof globalThis!=='undefined'?globalThis:this);
