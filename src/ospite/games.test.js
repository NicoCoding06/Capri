// node games.test.js [semi per livello]  — ogni tavola deve avere una soluzione dimostrata, a ogni livello
const G=require('./games.js'),L=G._L,N=+process.argv[2]||60;let bad=0;
const ok=(c,m)=>{if(!c){bad++;console.log('ERRORE',m)}};
const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);
for(const k of Object.keys(L)){if(process.argv[3]&&process.argv[3]!==k)continue;
 for(let l=1;l<=10;l++){const T=[],X={},add=(n,v)=>(X[n]=X[n]||[]).push(v),n=k==='genoma'?min(N,l>7?40:200):N;
  for(let s=1;s<=n;s++){const t=performance.now(),b=L[k].gen(s*7919+l,l);T.push(performance.now()-t);if(!b){ok(0,k+' L'+l+' seme '+s+' senza tavola');continue}
   if(k==='genoma'){const q=L.genoma.solve(b);add('sonde del risolutore',q);add('margine',b.tries-q);ok(q<=b.tries,`genoma L${l} s${s}: ${q}>${b.tries}`)}
   else ok(L[k].verify(b),`${k} L${l} seme ${s} non risolta`);
   if(k==='vene'){add('sangue',b.blood);add('passi',b.sol.length);add('scarto ingordo',b.gap)}
   if(k==='leucociti'){add('ottimo',b.sol.length);add('turni',b.turns);add('deviazione',b.detour)}
   if(k==='focolaio'){add('soluzioni',b.count);add('ond',b.waves);add('%unica',b.count===1?100:0)}
   if(k==='proteina'){add('ottimo',b.opt)}
   if(k==='mitosi'){add('%unica',b.count===1?100:0);add('colonie',b.cols.length);add('divisioni',b.total);add('nodi',b.nodes)}
   const c=JSON.stringify(L[k].gen(s*7919+l,l));if(s<4)ok(c===JSON.stringify(b),k+' non deterministico');}
  console.log(k.padEnd(10),'L'+l,'n='+n,'gen ms med',avg(T),'max',Math.max(...T).toFixed(0),Object.entries(X).map(([a,v])=>a+' '+avg(v)+' ['+Math.min(...v)+'..'+Math.max(...v)+']').join(' · '))}}
function min(a,b){return a<b?a:b}
console.log(bad?bad+' ERRORI':'TUTTO RISOLVIBILE');process.exit(bad?1:0);
