/* ================= CUBO: il gioco =================
   cuboMonta(root,{leggi,salva,esci}) disegna tutto dentro root. Classi cu-…; colori dalle variabili di Capri.
   Fluidità: una tela per il cubo e una per punti e schegge, ridisegnate solo quando serve; tessere dello stesso colore riempite insieme in un colpo solo;
   se il telefono non sta dietro cala da sola la nitidezza (`misuraFps`); ogni gesto chiude al volo il giro precedente e le combinazioni non fermano mai il dito. */
const CUBO_C=[[246,241,228],[245,203,40],[58,130,220],[70,168,92],[222,64,58],[156,98,220]],CUBO_G=['●','▲','■','◆','✚','✕'];
function cuboMonta(root,o){
  const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  root.innerHTML=`<div class="cu"><div class="cu-t">${o.esci?`<button type="button" class="cu-b" data-cu="esci" aria-label="Torna al Menu">${ic('M15 5l-7 7 7 7')}</button>`:''}<h1 class="cu-nm"></h1><button type="button" class="cu-b" data-cu="pausa" aria-label="Pausa">${ic('M8 5v14M16 5v14')}</button></div>
    <div class="cu-pt"><b class="cu-m">0</b><span class="cu-mn"></span><b class="cu-te"></b></div>
    <div class="cu-ba"><i class="cu-bp"></i></div><div class="cu-ba cu-tt"><i class="cu-bt"></i></div>
    <p class="cu-r"></p><div class="cu-w"><canvas class="cu-c" aria-label="Il cubo: trascina una fila per girarla, trascina fuori per ruotare la vista"></canvas><canvas class="cu-y" aria-hidden="true"></canvas></div>
    <p class="cu-av" role="status"></p><div class="cu-se" aria-hidden="true"><b></b><span><i></i><i></i><i></i><i></i><i></i></span></div>
    <div class="cu-v" role="dialog" aria-label="Partita ferma" hidden></div></div>`;
  const q=s=>root.querySelector(s),C=q('.cu-c'),X=C.getContext('2d'),C2=q('.cu-y'),Y=C2.getContext('2d'),V=q('.cu-v'),E={m:q('.cu-m'),te:q('.cu-te'),bp:q('.cu-bp'),bt:q('.cu-bt'),av:q('.cu-av'),se:q('.cu-se')};
  const dati=Object.assign({l:1,max:1,punti:0,serie:0,segni:0},o.leggi()||{}),salva=()=>{dati.upd=Date.now();o.salva({...dati});};
  const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=Math.random;
  let L,B,st,T=null,R,vg=[0,0],P1=null,raf=0,ult=0,W=0,H=0,dpr=1,avT=0,scossa=0,sporco=true,vivo=true;
  let punti=0,vis=0,z={n:0,v:0},record=0,resta=0,fase='pronto',pend=0,catena=0,aT,aV,voli=[],schegge=[],ultT=0,secV=-1;
  /* ---- vettori ---- */
  const mul=(A,Z)=>A.map(r=>[0,1,2].map(j=>r[0]*Z[0][j]+r[1]*Z[1][j]+r[2]*Z[2][j]));
  const rx=t=>[[1,0,0],[0,Math.cos(t),-Math.sin(t)],[0,Math.sin(t),Math.cos(t)]],ry=t=>[[Math.cos(t),0,Math.sin(t)],[0,1,0],[-Math.sin(t),0,Math.cos(t)]];
  const ruota=(p,a,c,s)=>{const b=(a+1)%3,d=(a+2)%3,r=[p[0],p[1],p[2]];r[b]=p[b]*c-p[d]*s;r[d]=p[b]*s+p[d]*c;return r;};
  let K=null;const camera=()=>{const r=Math.hypot(...B.d),D=r*4.2;K={D,k:Math.min(W,H)*.462/r,x:W/2,y:H/2};};
  const pro=p=>{const x=R[0][0]*p[0]+R[0][1]*p[1]+R[0][2]*p[2],y=R[1][0]*p[0]+R[1][1]*p[1]+R[1][2]*p[2],w=R[2][0]*p[0]+R[2][1]*p[1]+R[2][2]*p[2],f=K.D/(K.D-w)*K.k;return [K.x+x*f,K.y-y*f];};
  /* tinte già pronte per 24 gradi di luce: niente stringhe nuove a ogni fotogramma. SU = piano della tessera, GIU = il suo spessore */
  const rampa=(a,b)=>CUBO_C.map(c=>Array.from({length:25},(_,i)=>`rgb(${c.map(v=>v*(a+b*i/24)|0)})`)),SU=rampa(.68,.32),GIU=rampa(.36,.2);
  const corpo='#0d0d0c',DUR=quieto?1:340;
  const stellina=(g,x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*k,y+Math.sin(a)*k);}g.closePath();};
  /* piano di una faccia già in coordinate di chi guarda: ogni punto (x,y,rilievo) costa poche somme e non crea niente in memoria */
  const N=new Float64Array(9);let A=0,Z=0;
  function piano(m,a,c,s){for(let k=0;k<3;k++){const e=[0,0,0];e[(m+1+k)%3]=1;const v=s?ruota(e,a,c,s):e;for(let i=0;i<3;i++)N[k*3+i]=R[i][0]*v[0]+R[i][1]*v[1]+R[i][2]*v[2];}} /* k: 0 = u, 1 = v, 2 = normale */
  const pt=(x,y,w)=>{const f=K.D/(K.D-(x*N[2]+y*N[5]+w*N[8]))*K.k;A=K.x+(x*N[0]+y*N[3]+w*N[6])*f;Z=K.y-(x*N[1]+y*N[4]+w*N[7])*f;};
  const quadro4=(g,u0,u1,v0,v1,w)=>{pt(u0,v0,w);g.moveTo(A,Z);pt(u1,v0,w);g.lineTo(A,Z);pt(u1,v1,w);g.lineTo(A,Z);pt(u0,v1,w);g.lineTo(A,Z);g.closePath();};
  const curva=(g,cx,cy,x,y,w)=>{pt(cx,cy,w);const a=A,b=Z;pt(x,y,w);g.quadraticCurveTo(a,b,A,Z);};
  const tessera=(g,x,y,b,w)=>{const r=b*.3,i=b-r;pt(x-i,y-b,w);g.moveTo(A,Z);pt(x+i,y-b,w);g.lineTo(A,Z);curva(g,x+b,y-b,x+b,y-i,w);pt(x+b,y+i,w);g.lineTo(A,Z);curva(g,x+b,y+b,x+i,y+b,w);pt(x-i,y+b,w);g.lineTo(A,Z);curva(g,x-b,y+b,x-b,y+i,w);pt(x-b,y-i,w);g.lineTo(A,Z);curva(g,x-b,y-b,x-i,y-b,w);g.closePath();};
  /* ---- ogni gruppo di strati è una scatola convessa; si dipingono dal più lontano al più vicino lungo l'asse del giro ---- */
  const LQ=[[],[],[],[],[],[]],LB=[[],[],[],[],[],[]];
  function dipingi(ora){
    const g=X,d=B.d,a=T?T.a:0,eye=[R[2][0]*K.D,R[2][1]*K.D,R[2][2]*K.D],fette=[];let mosso=false;
    for(let i=0;i<d[a];i++){const y=T&&T.g.find(x=>x[0]===i),an=y?T.ang*y[1]:0,u=fette[fette.length-1];if(u&&u.an===an)u.b=i;else fette.push({a:i,b:i,an});}
    const lim=i=>2*i-d[a],ord=[];let i=0,j=fette.length-1;while(i<j)ord.push(eye[a]>lim(fette[i].b+1)?fette[i++]:fette[j--]);ord.push(fette[i]);
    g.lineJoin='round';
    for(const F of ord){const c=Math.cos(F.an),s=Math.sin(F.an),e=ruota(eye,a,c,-s),lo=lim(F.a),hi=lim(F.b+1);
      for(let m=0;m<3;m++)for(let sg=-1;sg<2;sg+=2){const est=sg*(m===a?(sg>0?hi:-lo):d[m]);if((e[m]-est)*sg<=0)continue;
        const u=(m+1)%3,v=(m+2)%3,u0=u===a?lo:-d[u],u1=u===a?hi:d[u],v0=v===a?lo:-d[v],v1=v===a?hi:d[v],su=est+sg*.13;
        piano(m,a,c,s);g.fillStyle=g.strokeStyle=corpo;g.lineWidth=K.k*.3;g.beginPath();quadro4(g,u0,u1,v0,v1,est);g.fill();g.stroke();
        if(m===a&&(sg>0?F.b!==d[a]-1:F.a!==0))continue;
        const luce=Math.max(0,Math.min(24,Math.round((.42+sg*(N[8]*.42+N[7]*.3-N[6]*.12))*24)));
        let segni=null,bianchi=null,fasce=null;
        for(const q of B.facce[m*2+(sg>0?1:0)]){const S=B.S[q],la=(S.p[a]+d[a]-1)/2;if(la<F.a||la>F.b)continue;
          let col=st[q]&7,b=.86,stella=st[q]&8;
          if(aT[q]){const t=(ora-aT[q])/DUR;if(t>=1)aT[q]=0;else{mosso=true;if(t<.42){col=aV[q]&7;stella=aV[q]&8;const w=Math.max(0,t/.42);b=.86*(1+.1*Math.sin(w*Math.PI)-.75*w*w);(bianchi||(bianchi=[])).push(S,b,w);}else{const w=(t-.42)/.58,r=1-w;b=.86*(1-r*r*r)*(1+.14*Math.sin(w*Math.PI));}}}
          if(b>.05){LQ[col].push(S);LB[col].push(b);if(stella||dati.segni)(segni||(segni=[])).push(S,b,stella?-1:col);}
          if(L.f&&!F.an)for(const f of L.f)if(f[0]!==m&&B.strato(S.p,f[0])===f[1])(fasce||(fasce=[])).push(S,f[0]===u);}
        for(let k=0;k<2;k++)for(let col=0;col<6;col++){const Q=LQ[col];if(!Q.length)continue;g.beginPath();for(let n=0;n<Q.length;n++)tessera(g,Q[n].p[u],Q[n].p[v],k?LB[col][n]*.94:LB[col][n],k?su:est);g.fillStyle=(k?SU:GIU)[col][luce];g.fill();}
        for(let col=0;col<6;col++)LQ[col].length=LB[col].length=0;
        if(bianchi){g.fillStyle='#fff';for(let n=0;n<bianchi.length;n+=3){g.globalAlpha=bianchi[n+2];g.beginPath();tessera(g,bianchi[n].p[u],bianchi[n].p[v],bianchi[n+1]*.94,su);g.fill();}g.globalAlpha=1;}
        /* riflesso: una sola sfumatura, calcolata sulla faccia intera così non cambia quando si divide in strati */
        {let y0=1e9,y1=-1e9;for(let n=0;n<4;n++){pt(n&1?d[u]:-d[u],n&2?d[v]:-d[v],est);y0=Math.min(y0,Z);y1=Math.max(y1,Z);}const G=g.createLinearGradient(0,y0,0,y1);G.addColorStop(0,'rgba(255,255,255,.16)');G.addColorStop(.5,'rgba(255,255,255,0)');G.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=G;g.beginPath();quadro4(g,u0,u1,v0,v1,su);g.fill();}
        if(fasce){g.strokeStyle=corpo;g.lineWidth=K.k*.2;g.beginPath();for(let n=0;n<fasce.length;n+=2){const p=fasce[n].p,du=fasce[n+1]?0:1,dv=1-du;pt(p[u]-du,p[v]-dv,su);g.moveTo(A,Z);pt(p[u]+du,p[v]+dv,su);g.lineTo(A,Z);}g.stroke();}
        if(segni)for(let n=0;n<segni.length;n+=3){pt(segni[n].p[u],segni[n].p[v],su);if(segni[n+2]<0){stellina(g,A,Z,K.k*.62*segni[n+1]/.86);g.fillStyle='#fff';g.strokeStyle='#141312';g.lineWidth=K.k*.13;g.stroke();g.fill();}
          else{g.fillStyle='rgba(20,19,18,.7)';g.font=`${K.k*.9}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(CUBO_G[segni[n+2]],A,Z);}}
      }}
    return mosso;
  }
  /* quale casella sta sotto il dito (a cubo fermo) */
  function tocca(x,y){for(let m=0;m<3;m++)for(let sg=-1;sg<2;sg+=2){const e=R[2][m]*K.D*sg;if(e<=B.d[m])continue;piano(m,0,1,0);const u=(m+1)%3,v=(m+2)%3,w=sg*B.d[m];
      for(const q of B.facce[m*2+(sg>0?1:0)]){const p=B.S[q].p;let s=0,ok=true,ax=0,ay=0;for(let n=0;n<5&&ok;n++){const c=n%4;pt(p[u]+(c===1||c===2?1:-1),p[v]+(c>1?1:-1),w);if(n){const z=(A-ax)*(y-ay)-(Z-ay)*(x-ax);if(z&&s&&Math.sign(z)!==s)ok=false;else if(z)s=Math.sign(z);}ax=A;ay=Z;}if(ok)return q;}}
    return null;}
  /* nitidezza: se per mezzo secondo i fotogrammi saltano si scende di un gradino; se non serve a niente (es. risparmio energetico) si torna su e non ci si riprova */
  const NIT=[2.5,2,1.5];let nit=0,fN=0,fS=0,prima=0,fisso=false;
  function misuraFps(dt){if(fisso||dt>120)return;fS+=dt;if(++fN<30)return;const m=fS/fN;fN=fS=0;if(prima){if(m>prima*.9){nit--;fisso=true;misura();}prima=0;return;}if(m>21&&nit<2){prima=m;nit++;misura();}}
  function misura(){const r=C.getBoundingClientRect();if(!r.width)return;dpr=Math.min(NIT[nit],devicePixelRatio||1);W=r.width;H=r.height;for(const c of [C,C2]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);}const z=Math.min(W,H);C.style.background=`radial-gradient(${z*.4}px ${z*.075}px at 50% calc(50% + ${z*.43}px),rgba(0,0,0,.4),transparent)`;camera();pieno=true;sporco=true;chiedi();}
  let corre=false,pieno=false;
  function quadro(t){raf=0;if(!vivo||!W)return;if(corre)misuraFps(t-ult);const dt=Math.min(40,Math.max(1,t-ult));ult=t;let vai=false;
    if(T&&!T.dito){ /* molla smorzata: parte alla velocità del dito e si ferma senza rimbalzi */
      const w=.034,x=T.ang-T.fine,b=T.v+w*x,k=Math.exp(-w*dt);T.ang=T.fine+(x+b*dt)*k;T.v=(b-w*(x+b*dt))*k;sporco=true;if(quieto||Math.abs(T.ang-T.fine)<.015)chiudi();}
    if(!P1&&Math.abs(vg[0])+Math.abs(vg[1])>.0002){R=mul(rx(vg[1]*dt),mul(ry(vg[0]*dt),R));const f=Math.exp(-dt/220);vg[0]*=f;vg[1]*=f;sporco=vai=true;}
    if(pend&&!T&&t>=pend){pend=0;combina(t);sporco=true;}
    if(scossa>0){scossa-=dt;sporco=vai=true;}
    if(vis!==punti){vis+=Math.max(1,Math.ceil((punti-vis)*.18));if(vis>punti)vis=punti;E.m.textContent=vis.toLocaleString('it-IT');vai=true;}
    if(sporco){sporco=false;X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,W,H);if(scossa>0)X.translate(Math.sin(scossa/14)*5*scossa/220,0);if(dipingi(t))sporco=vai=true;}
    if(voli.length||schegge.length||pieno){pieno=false;const g=Y;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
      schegge=schegge.filter(s=>t-s.t<520);for(const s of schegge){const w=(t-s.t)/520,r=s.r*(1-w*.6);g.globalAlpha=1-w;g.fillStyle=s.c;g.fillRect(s.x+s.vx*w-r/2,s.y+s.vy*w+60*w*w-r/2,r,r);}
      voli=voli.filter(s=>t-s.t<900);for(const s of voli){const w=Math.max(0,(t-s.t)/900),r=w<.12?.6+w*3.4:1;g.globalAlpha=w<.6?1:(1-w)/.4;g.drawImage(s.im,s.x-s.im.w*r/2,s.y-46*w-s.im.h*r/2,s.im.w*r,s.im.h*r);}
      g.globalAlpha=1;if(voli.length||schegge.length)vai=true;}
    corre=!!(T||pend||vai||sporco);if(T&&!T.dito||pend||vai||sporco)chiedi();}
  /* la scritta «+150» si disegna una volta sola e poi si sposta come immagine */
  function scritta(s,r){const c=document.createElement('canvas'),k=Math.min(2,dpr),w=r*.62*s.length+r,h=r*1.5;c.width=w*k;c.height=h*k;c.w=w;c.h=h;const g=c.getContext('2d');g.scale(k,k);g.font=`700 ${r}px "DM Sans",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=r*.2;g.strokeStyle='#0d0d0c';g.fillStyle='#fff';g.strokeText(s,w/2,h/2);g.fillText(s,w/2,h/2);return c;}
  const chiedi=()=>{if(!raf&&vivo)raf=requestAnimationFrame(quadro);};
  /* ---- mosse e punti ---- */
  function chiudi(){if(!T)return;const t=T,u=B.passo(t.a)*Math.PI/2;T=null;let k=Math.round(t.fine/u);const n=B.passo(t.a)===2?2:4;k=((k%n)+n)%n;if(k===3)k=-1;sporco=true;if(!k)return;
    const m=[t.a,t.i,k<0?-1:1];for(let j=0;j<Math.abs(k);j++){st=B.muovi(st,m);aT=B.muovi(aT,m);aV=B.muovi(aV,m);}
    if(fase==='pronto'){fase='gioco';ultT=performance.now();E.av.textContent='';}
    pend=0;catena=0;const ok=!!B.trova(st);z=cuboSerie(z,ok);record=Math.max(record,z.n);serie();if(ok)combina(performance.now());}
  function combina(t){const g=B.trova(st);
    if(!g){catena=0;if(!B.viva(st)){aV=st;st=B.nuovo(rnd);aT.fill(t);avviso('Nessuna mossa utile: colori nuovi');chiedi();}return;}
    if(fase!=='gioco')return;catena++;const c=B.conta(st,g),p=Math.round(c.punti*cuboMolt(z.n)*catena);
    aV=aV.slice();let x=0,y=0,k=0;
    for(const q of c.via){aV[q]=st[q];aT[q]=t;}
    B.cambia(st,c,rnd);if(!K)camera();
    for(const r of g)for(const q of r){const a=pro(B.S[q].p);/* solo se la faccia guarda verso di noi */const S=B.S[q],lz=R[2][S.m]*S.s;if(lz<.08)continue;x+=a[0];y+=a[1];k++;
      if(!quieto&&schegge.length<60)for(let i=0;i<3;i++){const an=rnd()*6.3,v=30+rnd()*55;schegge.push({t,x:a[0],y:a[1],vx:Math.cos(an)*v,vy:Math.sin(an)*v,r:4+rnd()*5,c:SU[aV[q]&7][24]});}}
    voli.push({t,x:k?x/k:W/2,y:k?y/k:H*.14,im:scritta('+'+p,Math.min(46,24+p/14))});
    if(c.nova)avviso('Stella! Tutta la faccia');else if(catena>1)avviso('Catena ×'+catena);
    punti+=p;E.bp.style.transform=`scaleX(${Math.min(1,punti/L.p)})`;pend=t+DUR+60;chiedi();if(punti>=L.p)fine(true);}
  function gira(m){chiudi();if(fase!=='pronto'&&fase!=='gioco')return;T={a:m[0],i:m[1],g:B.insieme(m[0],m[1]),ang:0,v:0,fine:m[2]*B.passo(m[0])*Math.PI/2};ult=performance.now();chiedi();}
  function serie(){const m=cuboMolt(z.n);E.se.firstChild.textContent='×'+m;E.se.classList.toggle('su',m>1);E.se.querySelectorAll('i').forEach((e,i)=>e.className=i<m&&z.n?'si':'');}
  function avviso(t){E.av.textContent=t;clearTimeout(avT);avT=setTimeout(()=>E.av.textContent='',1800);}
  /* ---- tempo ---- */
  function tic(){const t=performance.now();if(fase==='gioco'){resta-=t-ultT;if(resta<=0){resta=0;fine(false);}orologio();}ultT=t;}
  function orologio(){E.bt.style.transform=`scaleX(${resta/L.t/1000})`;const s=Math.ceil(resta/1000);if(s!==secV){secV=s;E.te.textContent=(s/60|0)+':'+String(s%60).padStart(2,'0');q('.cu').classList.toggle('corto',s<=10);}}
  const st3=n=>`<span class="cu-ss" role="img" aria-label="${n} stelle su 3">${[0,1,2].map(i=>`<svg class="${i<n?'si':''}" viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8Z"/></svg>`).join('')}</span>`;
  const num=n=>n.toLocaleString('it-IT'),bt=(k,t,si)=>`<button type="button" class="cu-b${si?' cu-si':''}" data-cu="${k}">${t}</button>`;
  function pannello(h,dopo){V.innerHTML=`<div>${h}</div>`;const su=()=>{V.hidden=false;const b=V.querySelector('.cu-si');if(b)b.focus({preventScroll:true});};if(dopo)setTimeout(()=>{if(vivo&&fase===dopo)su();},700);else su();}
  function fine(ok){if(T&&T.dito){T.dito=false;T.fine=0;T.v=0;}P1=null;fase=ok?'vinto':'perso';dati.punti=Math.max(dati.punti,punti);dati.serie=Math.max(dati.serie,record);const f=resta/L.t/1000,n=L.n,s=f>.4?3:f>.18?2:1;
    if(ok){dati.l=n+1;dati.max=Math.max(dati.max,n+1);}salva();chiedi();
    pannello(ok?`${st3(s)}<h2>Livello ${n} superato</h2><p>${num(punti)} punti con ${Math.ceil(resta/1000)} secondi avanzati. Serie più lunga: ${record}.</p>${bt('avanti','Livello '+(n+1),1)}`
      :`<h2>Tempo scaduto</h2><p>${num(punti)} punti su ${num(L.p)}. Serie più lunga: ${record}.</p>${bt('avanti','Riprova con un cubo nuovo',1)}`,fase);}
  function pausa(){if(fase!=='gioco'&&fase!=='pronto')return;chiudi();tic();if(fase==='vinto'||fase==='perso')return;const p=fase;fase='pausa';pausa.p=p;q('.cu').classList.add('ferma');
    pannello(`<h2>In pausa</h2><p>Metti in fila colori uguali su una faccia: ogni combinazione dà punti e cambia i colori. Mosse buone di seguito alzano il moltiplicatore fino a ×5, due a vuoto lo azzerano. Una combinazione più lunga del necessario, o due che si incrociano, lascia una stella: usala per prendere tutta la faccia.</p>
      <p>Livello massimo ${dati.max}, record ${num(dati.punti)} punti, serie ${dati.serie}.</p><label class="cu-sg"><input type="checkbox" data-cu="segni"${dati.segni?' checked':''}> Mostra un segno su ogni colore</label>${bt('riprendi','Riprendi',1)}${bt('avanti','Cambia cubo')}${dati.l>1?bt('capo','Riparti dal livello 1'):''}`);}
  const frase=()=>{const f=[`${L.k===4?'Quattro':'Tre'} uguali in fila`];if(L.f)f.push(L.f.length>1?'Gli strati con la fascia sono bloccati':'Lo strato con la fascia è bloccato');
    if(L.l)f.push((L.lt==='v'?'Alcuni strati vicini girano insieme':'Alcuni strati esterni girano insieme')+(L.l[0][1][1][1]<0?', al contrario':''));return f.join('. ');};
  function nuova(){const n=dati.l,x=cuboLivello(n,rnd);L=x.L;B=x.B;st=B.nuovo(rnd);aT=new Float64Array(st.length);aV=st.slice();T=null;P1=null;pend=0;catena=0;punti=vis=0;z={n:0,v:0};record=0;resta=L.t*1000;secV=-1;voli=[];schegge=[];vg=[0,0];fase='pronto';
    R=mul(rx(.52),ry(-.72));if(!quieto)vg=[.0006,0];V.hidden=true;q('.cu').classList.remove('ferma');q('.cu-nm').textContent='Livello '+n;q('.cu-mn').textContent=`su ${num(L.p)}`;E.m.textContent='0';E.bp.style.transform='scaleX(0)';q('.cu-r').textContent=frase();E.av.textContent=n<3?'Il tempo parte alla prima mossa':'';clearTimeout(avT);serie();orologio();misura();ult=performance.now();}
  root.onclick=e=>{const b=e.target.closest('[data-cu]');if(!b)return;const k=b.dataset.cu;
    if(k==='esci'){pausa();o.esci();}else if(k==='pausa')pausa();else if(k==='riprendi'){fase=pausa.p;ultT=performance.now();V.hidden=true;q('.cu').classList.remove('ferma');sporco=true;chiedi();}
    else if(k==='avanti')nuova();else if(k==='capo'){dati.l=1;salva();nuova();}else if(k==='segni'){dati.segni=b.checked?1:0;salva();}};
  /* ---- dita ---- */
  C.onpointerdown=e=>{if(P1){if(P1.g==='giro'&&T){T.dito=false;T.fine=0;T.v=0;}P1=null;chiedi();return;}if(T)chiudi();chiedi();
    try{C.setPointerCapture(e.pointerId);}catch(_){}
    const r=C.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const h=fase==='pronto'||fase==='gioco'?tocca(x,y):null;
    vg=[0,0];P1={id:e.pointerId,x,y,ux:x,uy:y,h,g:h===null?'vista':'',ut:e.timeStamp,v:0,r};};
  C.onpointermove=e=>{const p=P1;if(!p||e.pointerId!==p.id)return;const x=e.clientX-p.r.left,y=e.clientY-p.r.top,dx=x-p.x,dy=y-p.y,dt=Math.max(1,e.timeStamp-p.ut);
    if(p.g==='vista'){const s=.0085;R=mul(rx((y-p.uy)*s),mul(ry((x-p.ux)*s),R));vg=[vg[0]*.5+(x-p.ux)*s/dt*.5,vg[1]*.5+(y-p.uy)*s/dt*.5];sporco=true;}
    else if(!p.g&&Math.hypot(dx,dy)>5){const S=B.S[p.h],m=S.m,o=S.p.slice();o[m]=S.s*B.d[m];const A=pro(o);let best=null;
      for(const a of [(m+1)%3,(m+2)%3]){const t=3-a-m,sg=S.s*(m===(a+1)%3?1:-1),w=o.slice();w[t]+=sg;const Z=pro(w),vx=Z[0]-A[0],vy=Z[1]-A[1],l=Math.hypot(vx,vy)||1,f=Math.abs(dx*vx+dy*vy)/l;if(!best||f>best.f)best={f,a,vx:vx/l/l/B.d[m],vy:vy/l/l/B.d[m]};}
      const i=B.strato(S.p,best.a),g=B.insieme(best.a,i);
      if(!g){p.g='no';scossa=quieto?0:220;avviso('Questo strato è bloccato');chiedi();return;}
      p.g='giro';p.vx=best.vx;p.vy=best.vy;T={a:best.a,i,g,ang:0,fine:0,v:0,dito:true};}
    if(p.g==='giro'&&T){const an=(x-p.x)*p.vx+(y-p.y)*p.vy;p.v=p.v*.4+(an-T.ang)/dt*.6;T.ang=an;sporco=true;}
    p.ux=x;p.uy=y;p.ut=e.timeStamp;chiedi();};
  const su=e=>{const p=P1;if(!p||e.pointerId!==p.id)return;P1=null;if(p.g==='giro'&&T){const u=B.passo(T.a)*Math.PI/2,fermo=e.timeStamp-p.ut>90;let k=Math.round(T.ang/u);
      /* un colpetto basta: conta la velocità, non quanta strada fa il dito */
      if(!k&&((!fermo&&Math.abs(p.v)>.0018&&p.v*T.ang>0)||Math.abs(T.ang)>u*.25))k=Math.sign(T.ang);if(e.type!=='pointerup')k=0;T.dito=false;T.fine=k*u;T.v=fermo?0:Math.max(-.03,Math.min(.03,p.v));}
    if(p.g==='vista'&&e.timeStamp-p.ut>90)vg=[0,0];ult=performance.now();chiedi();};
  C.onpointerup=C.onpointercancel=su;
  const oro=setInterval(tic,100),nasc=()=>{if(document.hidden&&fase==='gioco')pausa();};document.addEventListener('visibilitychange',nasc);
  const ro=new ResizeObserver(misura);ro.observe(C.parentNode);nuova();
  /* dati arrivati da un altro dispositivo: si tiene il meglio; il livello cambia solo a partita non iniziata */
  const aggiorna=()=>{const x=o.leggi();if(!x)return;for(const k of ['max','punti','serie'])dati[k]=Math.max(dati[k],x[k]||0);if((x.upd||0)>(dati.upd||0)){dati.upd=x.upd;dati.segni=x.segni;if(x.l!==dati.l){dati.l=x.l;if(fase==='pronto')nuova();}}};
  return {nuova,pausa,aggiorna,prova:()=>({st,B,L,tocca,z,punti,nit,resta,fase,gira,T,dati}),mettiTempo:v=>{resta=v;},chiudi:()=>{vivo=false;clearInterval(oro);ro.disconnect();document.removeEventListener('visibilitychange',nasc);}};
}
