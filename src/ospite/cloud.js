// Partita che segue il giocatore fra telefono e PC: dentro Capri passa dal suo server (/api/ospite), su Claude dal suo archivio. Altrove resta sul dispositivo.
// Vince l'ultima azione del giocatore: fra due azioni lo stato si ricalcola da solo ed è uguale ovunque.
const Cloud=globalThis.OSPITE_CAPRI?(()=>{
// Capri: un file solo sul tablet. Il server tiene l'ultima azione (stamp) e mette da parte la partita precedente quando se ne comincia un'altra.
const U='../api/ospite',H={'X-Capri':'1','Content-Type':'application/json'},dev=Math.random().toString(36).slice(2),waits=[];
let state='attesa',last=null,cb=null,want=null,busy=null,timer=0,out=false;
const settle=s=>{if(state==='attesa')waits.splice(0).forEach(f=>f());state=s};
async function look(){if(out||document.hidden&&state!=='attesa')return;try{const r=await fetch(U+(last?'?da='+last.stamp:''),{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout?.(12000)});
  if(r.status===401||r.status===404||r.status===405){out=r.status!==401;return settle('assente')}if(!r.ok)return settle('assente');const d=await r.json();settle('pronto');
  if(d&&d.uguale)return want&&flush();if(d&&d.s){last=d;if(d.dev!==dev)cb(d)}if(want)flush()}catch(e){settle('assente')}}
function init(onRemote){cb=onRemote;setTimeout(()=>{if(state==='attesa')settle('assente')},9000);look();setInterval(look,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()});addEventListener('online',look)}
function flush(){clearTimeout(timer);if(busy)return busy;if(!want||state!=='pronto')return Promise.resolve();const w=want;if(last&&last.stamp>=w.stamp){want=null;return Promise.resolve()}
 return busy=(async()=>{try{const body=JSON.stringify({s:w.get(),stamp:w.stamp,born:w.born,dev});const r=await fetch(U,{method:'PUT',headers:H,credentials:'same-origin',body,keepalive:body.length<60000});
  if(r.ok){last={stamp:w.stamp,born:w.born,dev};if(want===w)want=null}else if(r.status===409){want=null;last=null;setTimeout(look,50)}else if(r.status===401)state='assente'}catch(e){}busy=null;if(want){clearTimeout(timer);timer=setTimeout(flush,want===w?15000:2500)}})()}
return{init,get state(){return state},get remote(){return last&&last.s?last:null},ready:()=>state!=='attesa'?Promise.resolve():new Promise(r=>waits.push(r)),
 push(stamp,born,get,now){want={stamp,born,get};clearTimeout(timer);timer=setTimeout(flush,now?0:4000)},flush}})():(()=>{
let doc=null,old=null,state='attesa',last=null,cb=null,want=null,busy=false,timer=0,dev=Math.random().toString(36).slice(2);const waits=[];
const settle=s=>{if(state==='attesa'){state=s;waits.splice(0).forEach(f=>f())}else state=s};
async function init(onRemote){cb=onRemote;setTimeout(()=>{if(state==='attesa')settle('assente')},9000);
 try{if(!globalThis.claude?.use)return settle('assente');const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=db&&user?await user.id():null;if(!id)return settle('assente');
  doc=db.doc(`data/users/${id}/partita`);old=db.doc(`data/users/${id}/precedente`);
  doc.onSnapshot(s=>{if(s.metadata.fromCache)return;last=s.exists?s.data():null;settle('pronto');if(last&&last.dev!==dev)cb(last);else if(want)flush()},()=>{doc=null;settle('assente')})}catch(e){settle('assente')}}
async function flush(){clearTimeout(timer);if(!doc||state!=='pronto'||!want||busy)return;const w=want;if(last&&last.stamp>=w.stamp){want=null;return}busy=true;
 try{const s=w.get();if(s.length<230000){if(last&&last.born!==w.born)await old.set({...last});await doc.set({s,stamp:w.stamp,born:w.born,dev,v:1});last={s,stamp:w.stamp,born:w.born,dev}}if(want===w)want=null}catch(e){}busy=false;if(want)timer=setTimeout(flush,4000)}
return{init,get state(){return state},get remote(){return last},ready:()=>state!=='attesa'?Promise.resolve():new Promise(r=>waits.push(r)),
 push(stamp,born,get,now){want={stamp,born,get};clearTimeout(timer);timer=setTimeout(flush,now?0:2500)},flush}})();
