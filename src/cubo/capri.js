/* CUBO dentro Capri (30 dic, #cubo): progressi nel doc cubo/stato, partita in pausa quando si esce dalla sezione */
let CUB=null;
function renderCubo(){const r=$('#cubo');if(!r||!S.ready||CUB)return;
  CUB=cuboMonta(r,{leggi:()=>{const x=CACHE.cubo&&CACHE.cubo.get('stato');return x?clone(x):null;},salva:d=>put('cubo/stato',d),esci:()=>{location.hash='#home';}});}
/* lo scorrimento fra sezioni e il «tira giù per aggiornare» non devono rubare il dito al cubo */
['touchstart','touchmove'].forEach(k=>$('#v-cubo').addEventListener(k,e=>e.stopPropagation(),{passive:true}));
addEventListener('hashchange',()=>{if(CUB&&location.hash!=='#cubo')CUB.pausa();});
SUBS.cubo=()=>{if(CUB)CUB.aggiorna();};
