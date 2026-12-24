/* Evangelion (24 dic): onde di «sintonia» nel lettore grande e cielo della sera nelle testate. Solo tema Evangelion, mai in «Al lavoro» (ci pensa z-eva-b.css) */
/* data-sera="tramonto|notte" su <html>, dalla stessa ora della striscia di periferia (osPhase, OS.p per le prove) */
function evSera(){const h=document.documentElement,f=osPhase();if(f==='tramonto'||f==='notte'){if(h.dataset.sera!==f)h.dataset.sera=f;}else delete h.dataset.sera;}
/* due onde uguali: la viola oscilla attorno alla verde, sempre meno col procedere del brano (--sf 1 → 0): alla fine coincidono. Niente ascolto dell'audio */
const EV_S={el:null,t:0,v:-1};
function evSin(){const m=$('#mpf');if(!m||m.hidden||document.hidden||!document.documentElement.classList.contains('mpf-on')){clearInterval(EV_S.t);EV_S.t=0;return;}
  if(!EV_S.t)EV_S.t=setInterval(evSin,1000);if(!evOn())return;
  if(!EV_S.el){const P=60;let d='M0 20';for(let i=0;i<40;i++)d+=`q${P/4} ${i%2?26:-26} ${P/2} 0`; /* 20 periodi da 60: il disegno scorre di 5 periodi e ricomincia uguale */
    const s=c=>`<svg class="${c}" viewBox="0 0 1200 40" preserveAspectRatio="none" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`,e=document.createElement('div');
    e.className='ev-sn';e.setAttribute('aria-hidden','true');e.innerHTML=`<div class="ev-so"><div class="ev-sc">${s('ev-s1')}<div class="ev-sf"><div class="ev-sd">${s('ev-s2')}</div></div></div></div><b></b>`;$('#mpf-eq').after(e);EV_S.el=e;}
  const r=$('#mpf-range'),p=Math.max(0,Math.min(1,+r.value/1000)),v=Math.round(p*100);if(v===EV_S.v)return;EV_S.v=v;
  EV_S.el.style.setProperty('--sf',(1-p).toFixed(3));EV_S.el.lastElementChild.textContent=`Sintonia ${v}%`;}
setTimeout(()=>{evSera();setInterval(evSera,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){evSera();evSin();}});
  new MutationObserver(()=>{if(!EV_S.t)evSin();}).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-sk']});},0);
