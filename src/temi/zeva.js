/* Evangelion: onda di completamento e conto alla rovescia a segmenti (24 dic). Solo tema Evangelion, mai in «Al lavoro» */
const evOn=()=>skGet()==='eva'&&!lavOn();
/* onda: cerchi che si allargano dal punto toccato quando un ticket si completa (toggleDone_) */
const EV_P={x:0,y:0,t:0};
document.addEventListener('pointerdown',e=>{EV_P.x=e.clientX;EV_P.y=e.clientY;EV_P.t=Date.now();},{capture:true,passive:true});
function evOnda(el,u){if(!evOn()||calm())return;let {x,y,t}=EV_P;
  if(Date.now()-t>1500){const r=el&&el.getBoundingClientRect();if(!r||!r.width)return;x=r.left+r.width/2;y=r.top+r.height/2;}
  const old=document.querySelector('.ev-on');if(old)old.remove();
  const b=document.createElement('div');b.className='ev-on';b.setAttribute('aria-hidden','true');b.style.cssText=`left:${x}px;top:${y}px;--oc:var(--pr${u||2})`;
  b.innerHTML='<i></i><i></i><i></i><i></i>';document.body.appendChild(b);setTimeout(()=>b.remove(),1500);}
/* Pomodoro: cifre a sette segmenti, i segmenti spenti restano in trasparenza; ultimi 5 minuti rosso (classe .fine da pmTick) */
{const G={a:'M3 4l4-4h16l4 4-4 4H7z',b:'M27 5l4 4v13l-4 4-4-4V9z',c:'M27 28l4 4v13l-4 4-4-4V32z',d:'M3 50l4-4h16l4 4-4 4H7z',e:'M3 28l4 4v13l-4 4-4-4V32z',f:'M3 5l4 4v13l-4 4-4-4V9z',g:'M3 27l4-4h16l4 4-4 4H7z'},
  N=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgcde','abc','abcdefg','abcdfg'];
  TEMI.eva.clock=t=>{let x=0,s='';for(const c of t){if(c===':'){s+=`<g transform="translate(${x} 0)"><circle cx="5" cy="18" r="4"/><circle cx="5" cy="37" r="4"/></g>`;x+=18;}else{s+=`<g transform="translate(${x} 0)">${Object.keys(G).map(k=>`<path d="${G[k]}"${N[+c].includes(k)?'':' class="no"'}/>`).join('')}</g>`;x+=40;}}
    return `<svg viewBox="-3 -2 ${x} 58" aria-hidden="true" stroke-linejoin="round">${s}</svg><span class="sr">${esc(t)}</span>`;};}
