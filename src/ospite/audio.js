// Suono: sintesi pura WebAudio, nessun file. Spento finché il giocatore non lo accende.
// Sfx.init() al primo tocco · enable(bool) · ambient(scena|null, 0..1) · play(nome, {vol, pan, when, rate})
// Scene: galassia pianeta citta sciame ospiti. Per la città l'intensità è la militarizzazione.
// Nomi: click scelta conferma indietro errore apri | carne morso battito goccia mutazione innesto occhio | allarme svolta sirena sparo esplosione artiglieria spore arrivo | vittoria sconfitta organo sussurro
const Sfx=(()=>{
const R=(a,b)=>a+Math.random()*(b-a),Z=1e-4,pick=a=>a[Math.random()*a.length|0];
const ALIAS={ui:'click',select:'scelta',confirm:'conferma',back:'indietro',deny:'errore',error:'errore',open:'apri',flesh:'carne',bite:'morso',heartbeat:'battito',heart:'battito',drip:'goccia',mutation:'mutazione',mutate:'mutazione',growth:'mutazione',alarm:'allarme',siren:'sirena',gunfire:'sparo',gun:'sparo',explosion:'esplosione',spore:'spore',launch:'spore',lancio:'spore',victory:'vittoria',defeat:'sconfitta',boom:'artiglieria',whisper:'sussurro'};

// Il motore lavora su qualsiasi contesto: anche OfflineAudioContext, così si può misurare.
function engine(c,dest){
 const sr=c.sampleRate,master=c.createGain(),lim=c.createDynamicsCompressor(),fx=c.createGain(),amb=c.createGain(),wet=c.createGain(),rev=c.createConvolver(),hp=c.createBiquadFilter();
 lim.threshold.value=-16;lim.knee.value=10;lim.ratio.value=10;lim.attack.value=.004;lim.release.value=.22;hp.type='highpass';hp.frequency.value=24;master.gain.value=.62;fx.gain.value=.9;amb.gain.value=.55;wet.gain.value=.5;
 fx.connect(master);amb.connect(master);wet.connect(rev);rev.connect(master);master.connect(hp);hp.connect(lim);lim.connect(dest);
 // rumore bruno e bianco, ad anello senza giunta
 const noise=(sec,brown)=>{const n=sr*sec|0,x=sr*.4|0,b=c.createBuffer(1,n,sr),d=b.getChannelData(0),t=new Float32Array(n+x);let l=0,m=0;for(let i=0;i<n+x;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;t[i]=l*3.2}else t[i]=w*.5}for(let i=0;i<n;i++){const k=i<x?i/x:1;d[i]=k<1?t[i]*Math.sqrt(k)+t[n+i]*Math.sqrt(1-k):t[i];m+=d[i]}m/=n;for(let i=0;i<n;i++)d[i]-=m;return b};
 const WN=noise(2.3),BN=noise(6.1,1);
 {const n=sr*1.5|0,b=c.createBuffer(2,n,sr);for(let h=0;h<2;h++){const d=b.getChannelData(h);let l=0;for(let i=0;i<n;i++){const u=i/n,k=.5*(1-u)**2+.05;l+=((Math.random()*2-1)-l)*k;d[i]=l*(1-u)**2.6*Math.min(1,i/(sr*.012))}}rev.buffer=b}
 let voices=0;const osc=(type,f,t,dur)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(t+dur+.06);voices++;o.onended=()=>{voices--;o.disconnect()};return o},
  nz=(t,dur,rate=1,b=WN)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.setValueAtTime(rate,t);s.start(t,Math.random()*2);s.stop(t+dur+.06);voices++;s.onended=()=>{voices--;s.disconnect()};return s},
  flt=(type,f,q,t)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);b.Q.value=q;return b},
  env=(t,a,pk,d,hold=0)=>{const g=c.createGain(),p=g.gain;p.setValueAtTime(0,t);p.linearRampToValueAtTime(pk,t+a);if(hold)p.setValueAtTime(pk,t+a+hold);p.exponentialRampToValueAtTime(Math.max(Z,pk*.001),t+a+hold+d);p.linearRampToValueAtTime(0,t+a+hold+d+.03);return g},
  chain=(...n)=>{for(let i=1;i<n.length;i++)n[i-1].connect(n[i]);return n[n.length-1]},
  bus=o=>{const g=c.createGain();g.gain.value=o.vol??1;let n=g;if(c.createStereoPanner){n=c.createStereoPanner();n.pan.value=o.pan||0;g.connect(n)}n.connect(o.amb?amb:fx);if(o.rev!==0){const s=c.createGain();s.gain.value=o.rev??.25;n.connect(s);s.connect(wet)}return g};
 // --- mattoni ---
 const bubble=(o,t,f=R(180,420),v=.2,d=R(.03,.07),up=R(1.7,3))=>{const s=osc('sine',f,t,d+.05);s.frequency.exponentialRampToValueAtTime(f*up,t+d);chain(s,env(t,.004,v,d),o)},
  slurp=(o,t,d=.16,v=.3,f0=R(300,700),f1=R(180,1500))=>{const s=nz(t,d+.05,R(.5,.9)),b=flt('bandpass',f0,R(3,7),t);b.frequency.exponentialRampToValueAtTime(f1,t+d*.6);b.frequency.exponentialRampToValueAtTime(f0*.6,t+d);chain(s,b,flt('lowpass',2600,.5,t),env(t,d*.3,v*2.1,d*.7),o)},
  thump=(o,t,f=70,v=.5,d=.18)=>{const s=osc('sine',f,t,d+.05);s.frequency.exponentialRampToValueAtTime(f*.52,t+d);chain(s,env(t,.007,v,d),o)},
  squelch=(o,t,k=1,v=1)=>{const n=3+k*3|0;for(let i=0;i<n;i++){const u=t+R(0,.12+k*.2);bubble(o,u,R(140,520),R(.04,.13)*v);if(i%2)slurp(o,u,R(.05,.14),R(.12,.3)*v)}},
  heart=(o,t,v=.5,r=1)=>{thump(o,t,64*r,v,.15);chain(nz(t,.09,.4),flt('lowpass',190,.6,t),env(t,.006,v*.5,.08),o);thump(o,t+.27/r,52*r,v*.68,.19)},
  crack=(o,t,v=.2,f=R(700,1900))=>{chain(nz(t,.04,R(.7,1.4)),flt('bandpass',f,R(2,6),t),env(t,.002,v,R(.015,.05)),o)},
  creak=(o,t,d=.5,v=.12)=>{const s=osc('sawtooth',R(26,44),t,d+.05);s.frequency.linearRampToValueAtTime(R(46,88),t+d*.7);s.frequency.linearRampToValueAtTime(R(24,40),t+d);const b=flt('bandpass',R(420,900),7,t);b.frequency.linearRampToValueAtTime(R(500,1300),t+d);chain(s,b,flt('lowpass',2200,.5,t),env(t,d*.4,v*2.2,d*.6),o)},
  shot=(o,t,v=.2,f=900)=>{const b=flt('lowpass',f*2.4,.7,t);b.frequency.exponentialRampToValueAtTime(f*.3,t+.07);chain(nz(t,.12,R(.8,1.1)),b,env(t,.002,v,.085),o);thump(o,t,110,v*.7,.05)},
  boom=(o,t,v=.6,d=1.4,f=1500)=>{const b=flt('lowpass',f,.6,t);b.frequency.exponentialRampToValueAtTime(70,t+d*.8);chain(nz(t,d+.1,.7),b,env(t,.012,v,d),o);const s=osc('sine',78,t,d*.8);s.frequency.exponentialRampToValueAtTime(27,t+d*.6);chain(s,env(t,.01,v*.9,d*.7),o)},
  pad=(o,t,f,v,a,h,d,type='triangle',cut=700)=>{const s=osc(type,f,t,a+h+d+.1),s2=osc(type,f*1.006,t,a+h+d+.1),l=flt('lowpass',cut*.4,.7,t);l.frequency.linearRampToValueAtTime(cut,t+a);l.frequency.linearRampToValueAtTime(cut*.35,t+a+h+d);const e=env(t,a,v,d,h);s.connect(l);s2.connect(l);chain(l,e,o)},
  siren=(o,t,v=.05,cyc=3,kind=0)=>{const d=cyc*(kind?1.1:2.6),s=osc('triangle',kind?520:430,t,d+.3),l=flt('bandpass',780,.9,t);for(let i=0;i<cyc;i++){const u=t+i*(kind?1.1:2.6);if(kind){s.frequency.setValueAtTime(620,u);s.frequency.linearRampToValueAtTime(622,u+.5);s.frequency.linearRampToValueAtTime(466,u+.56);s.frequency.linearRampToValueAtTime(468,u+1.05)}else{s.frequency.linearRampToValueAtTime(760,u+1.3);s.frequency.linearRampToValueAtTime(430,u+2.6)}}chain(s,l,flt('lowpass',1150,.5,t),env(t,.7,v,.8,Math.max(.1,d-1.5)),o)},
  call=(o,t,v=.06)=>{const f=R(90,170),d=R(2.2,4),s=osc('sine',f,t,d+.1);s.frequency.linearRampToValueAtTime(f*R(1.2,1.6),t+d*.35);s.frequency.exponentialRampToValueAtTime(f*R(.5,.75),t+d);const h=osc('triangle',f*2.01,t,d+.1);h.frequency.linearRampToValueAtTime(f*2.7,t+d*.35);h.frequency.exponentialRampToValueAtTime(f*1.2,t+d);const g=c.createGain();g.gain.value=.25;chain(h,g);const e=env(t,d*.35,v,d*.65);s.connect(e);g.connect(e);e.connect(o)};
 // --- colpi singoli ---
 const S={
  click:(o,t)=>{bubble(o,t,R(250,300),.2,.035,.5);chain(nz(t,.03,.8),flt('lowpass',1500,.7,t),env(t,.002,.09,.018),o)},
  scelta:(o,t)=>{bubble(o,t,210,.2,.06,1.9);bubble(o,t+.045,330,.12,.05,1.5);slurp(o,t,.07,.09,500,900)},
  conferma:(o,t)=>{thump(o,t,110,.3,.12);bubble(o,t+.03,190,.2,.08,2.2);slurp(o,t+.02,.16,.18,300,1100);bubble(o,t+.12,300,.1,.06,1.8)},
  indietro:(o,t)=>{bubble(o,t,360,.17,.07,.42);slurp(o,t,.08,.08,800,260)},
  errore:(o,t)=>{for(const u of[0,.12]){const s=osc('triangle',98,t+u,.16);s.frequency.linearRampToValueAtTime(82,t+u+.1);chain(s,flt('lowpass',420,2,t),env(t+u,.008,.3,.1),o)}crack(o,t,.05,700)},
  apri:(o,t)=>{slurp(o,t,.3,.26,220,1200);squelch(o,t+.05,.8,.8);thump(o,t+.02,80,.22,.2)},
  carne:(o,t)=>{squelch(o,t,1.3);slurp(o,t,.22,.34,260,800)},
  morso:(o,t)=>{crack(o,t,.24);crack(o,t+.03,.18);thump(o,t,95,.35,.1);slurp(o,t+.05,.2,.36,350,700);squelch(o,t+.1,1.2);crack(o,t+.17,.12,1100)},
  battito:(o,t)=>heart(o,t,.55),
  goccia:(o,t)=>{bubble(o,t,R(480,760),.12,.05,R(1.6,2.2));bubble(o,t+.07,R(700,900),.04,.04)},
  occhio:(o,t)=>{slurp(o,t,.09,.16,700,1500);bubble(o,t+.05,420,.09,.04)},
  mutazione:(o,t)=>{const s=osc('sine',38,t,1.7);s.frequency.exponentialRampToValueAtTime(92,t+1.35);chain(s,env(t,.9,.34,.6),o);for(let i=0;i<4;i++)creak(o,t+i*.3+R(0,.1),R(.25,.5),.06+i*.02);for(let i=0;i<9;i++){const u=(i/9)**.7*1.25;squelch(o,t+u,.3,.35+i*.06);if(i%2)crack(o,t+u,.05+i*.012)}slurp(o,t+1.2,.32,.4,300,1500);thump(o,t+1.3,88,.42,.24);squelch(o,t+1.34,1.5,.9)},
  innesto:(o,t)=>{crack(o,t,.18);creak(o,t+.04,.3,.1);slurp(o,t+.12,.26,.36,260,1000);squelch(o,t+.2,1.2,.9);thump(o,t+.3,76,.34,.2)},
  allarme:(o,t)=>{for(let i=0;i<3;i++){const u=t+i*.52;for(const f of[98,104,147]){const s=osc('sawtooth',f,u,.44);s.frequency.linearRampToValueAtTime(f*.95,u+.4);const l=flt('lowpass',240,3,u);l.frequency.linearRampToValueAtTime(950,u+.09);l.frequency.exponentialRampToValueAtTime(220,u+.38);chain(s,l,env(u,.03,.11,.3),o)}thump(o,u,62,.34,.2)}const n=osc('sine',1240,t,1.6);n.frequency.exponentialRampToValueAtTime(560,t+1.5);chain(n,env(t,.12,.018,1.3),o)},
  svolta:(o,t)=>{heart(o,t,.5);heart(o,t+.8,.6);pad(o,t+.1,73.4,.13,.9,.3,1.4);pad(o,t+.1,77.8,.09,1.1,.3,1.2);call(o,t+.5,.05)},
  sirena:(o,t)=>siren(o,t,.12,2,0),
  sparo:(o,t)=>{const n=3+Math.random()*4|0,r=R(.07,.1);for(let i=0;i<n;i++)shot(o,t+i*r+R(0,.008),.2)},
  artiglieria:(o,t)=>boom(o,t,.4,1.9,600),
  esplosione:(o,t)=>{boom(o,t,.62,1.5);crack(o,t,.24,1200);for(let i=0;i<9;i++)crack(o,t+.12+R(0,.9)*(i/9+.2),R(.02,.08))},
  spore:(o,t)=>{thump(o,t,82,.5,.28);const b=flt('bandpass',240,1.3,t);b.frequency.exponentialRampToValueAtTime(1700,t+.45);b.frequency.exponentialRampToValueAtTime(320,t+1.7);chain(nz(t,1.9,.8),b,flt('lowpass',2400,.5,t),env(t,.22,.42,1.45),o);squelch(o,t,1.4,.9);for(let i=0;i<12;i++)bubble(o,t+.15+i*.1+R(0,.06),R(300,700)*(1+i*.05),.07*(1-i/13));const s=osc('triangle',98,t,1.5);s.frequency.exponentialRampToValueAtTime(260,t+1.3);chain(s,flt('lowpass',600,1,t),env(t,.3,.1,1.1),o)},
  arrivo:(o,t)=>{for(let i=0;i<5;i++){const u=t+i*.13+R(0,.07);slurp(o,u,.1,.13,1200,300);thump(o,u+.07,R(70,100),.24,.12);squelch(o,u+.08,.4,.7)}},
  organo:(o,t)=>{heart(o,t,.6,.8);heart(o,t+1.1,.7,.8);heart(o,t+2.2,.8,.8);pad(o,t,55,.17,1.6,.7,1.6);pad(o,t+.4,82.4,.1,1.6,.6,1.4);pad(o,t+.8,110,.07,1.5,.5,1.3);creak(o,t+.6,.9,.08);squelch(o,t+1.2,2,.8)},
  sussurro:(o,t)=>{for(let i=0;i<7;i++){const u=t+i*.11+R(0,.05),b=flt('bandpass',R(900,2300),5,u);chain(nz(u,.12,R(.8,1.2)),b,env(u,.03,.55,.07),o)}},
  vittoria:(o,t)=>{[[73.4,.17,0],[110,.13,.15],[146.8,.11,.3],[220,.07,.7],[293.7,.045,1.1],[329.6,.03,1.5]].forEach(([f,v,d])=>pad(o,t+d,f,v,1.1,1.1,2.1,'triangle',1000));for(let i=0;i<5;i++)heart(o,t+i*.72,.36+i*.06,1+i*.02);slurp(o,t+.1,.5,.22,200,900);for(let i=0;i<10;i++)bubble(o,t+1.2+i*.17,R(300,800),.05);boom(o,t+1.1,.22,1.8,500)},
  sconfitta:(o,t)=>{for(const[f,v]of[[220,.05],[207,.05],[146.8,.09],[98,.13]]){const s=osc('sawtooth',f,t,3.9);s.frequency.exponentialRampToValueAtTime(f*.37,t+3.4);const l=flt('lowpass',1000,1,t);l.frequency.exponentialRampToValueAtTime(110,t+3.4);chain(s,l,env(t,.25,v,3.1,.3),o)}boom(o,t,.4,2.4,800);let u=t+.5;[.8,.95,1.25,0].forEach((d,i)=>{heart(o,u,.5-i*.1,1-i*.07);u+=d});slurp(o,t+.2,.7,.25,900,180)}
 };
 function play(n,o={}){n=ALIAS[n]||n;const f=S[n];if(!f||voices>150)return 0;f(bus(o),(o.when??c.currentTime)+.012,o);return 1}

 // --- ambienti: letto continuo + eventi radi e casuali ---
 const lfo=(f,depth,param,t)=>{const l=c.createOscillator(),g=c.createGain();l.frequency.value=f;g.gain.value=depth;l.connect(g);g.connect(param);l.start(t);return l};
 function scene(name){
  const t=c.currentTime,out=c.createGain(),live=[],lv=[];out.gain.value=0;out.connect(amb);const send=c.createGain();send.gain.value=.22;out.connect(send);send.connect(wet);
  const drone=(f,v,type='sine',cut=300,lf=.05,det=.35)=>{const g=c.createGain(),l=flt('lowpass',cut,.8,t);v*=f<50?.2:f<90?.3:.42;g.gain.value=v;for(const k of[-det,det]){const o=c.createOscillator();o.type=type;o.frequency.value=f+k;o.connect(l);o.start(t);live.push(o)}live.push(lfo(lf,v*.4,g.gain,t));chain(l,g,out);return g},
   wind=(f,q,v,lf=.07,rate=1,b=BN,type='bandpass')=>{const s=c.createBufferSource(),l=flt(type,f,q,t),g=c.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=rate;v*=.7;s.start(t,Math.random()*2);g.gain.value=v;live.push(s,lfo(lf,f*.35,l.frequency,t),lfo(lf*1.7,v*.4,g.gain,t));chain(s,l,g,out);return g},
   dyn=(g,fn)=>lv.push([g.gain,fn]);
  const E=[],ev=(gap,fn)=>E.push({gap,fn,next:null}); // gap(i) secondi medi, Infinity = muto
  const B=(v,pan=R(-.7,.7),rev=.6)=>bus({amb:1,vol:v,pan,rev});
  if(name==='galassia'){drone(36.7,.3,'sine',200,.031);drone(55,.13,'triangle',170,.043);drone(110,.04,'triangle',380,.027,.6);wind(420,.7,.1,.041,.5);
   for(const f of[587,880]){const g=drone(f,.0035,'sine',2400,R(.05,.11),.8)}ev(i=>17-6*i,(u)=>call(B(.8),u,.05));ev(i=>i>.05?1.5-.45*i:1e9,(u,i)=>heart(B(.12+.4*i,0,.35),u,.3,.9));ev(()=>29,u=>pad(B(.8),u,pick([110,123.5,146.8]),.02,3,1,4))}
  else if(name==='pianeta'){drone(43.6,.24,'sine',190,.04);drone(130.8,.03,'triangle',420,.033,.5);drone(65.4,.09,'triangle',210,.05);wind(300,.6,.2,.06,.8);const w=wind(760,1.2,.05,.09,1);dyn(w,i=>.04+.05*i);ev(i=>i>.1?8-6*i:1e9,(u,i)=>boom(B(.1+.22*i),u,.4,2.2,340));ev(i=>i>.35?15-8*i:1e9,(u,i)=>{const o=B(.12*i+.05);for(let k=0;k<4+i*5;k++)shot(o,u+k*R(.08,.13),.14,420)});ev(()=>21,u=>call(B(.6),u,.035))}
  else if(name==='citta'){drone(50,.09,'triangle',160,.05,.15);drone(100,.02,'triangle',330,.07,.2);const cr=wind(520,.9,.12,.13,1.1);dyn(cr,i=>Math.max(.01,.11*(1-i*1.25)));const wr=wind(170,.7,.05,.05,.6);dyn(wr,i=>.03+.2*i);const fr=wind(1500,.6,0,.31,.7,WN);dyn(fr,i=>i>.6?(i-.6)*.03:0);
   ev(i=>i<.55?5+i*14:1e9,(u)=>{const o=B(.1);for(let k=0;k<3;k++)bubble(o,u+k*R(.1,.3),R(180,330),.05,R(.08,.16),R(.8,1.2))});
   ev(i=>i>.25?16-8*i:1e9,(u,i)=>siren(B(.16+.22*i,R(-.8,.8),.9),u,.1,2+(Math.random()*2|0),Math.random()<.35?1:0));
   ev(i=>i>.45?9.5-8*i:1e9,(u,i)=>{const o=B(.14+.3*i,R(-.9,.9),.7),n=3+Math.random()*8|0,r=R(.075,.12);for(let k=0;k<n;k++)shot(o,u+k*r+R(0,.012),R(.12,.2),R(600,950))});
   ev(i=>i>.65?10-7.5*i:1e9,(u,i)=>boom(B(.2+.3*i,R(-.8,.8),.8),u,.42,R(1.3,2.3),R(260,560)));ev(i=>i>.8?14:1e9,u=>pad(B(.5,0,.5),u,58,.05,1.6,1.4,1.6,'sawtooth',230))}
  else if(name==='sciame'){drone(41.2,.26,'sine',170,.06);drone(61.9,.08,'triangle',190,.08,.7);drone(123.6,.03,'triangle',360,.05,.8);const br=wind(260,1,.14,.21,.6);dyn(br,i=>.11+.08*i);ev(i=>1.45-.55*i,(u,i)=>heart(B(.3+.35*i,0,.25),u,.42));ev(i=>4.2-1.8*i,(u,i)=>squelch(B(.18+.16*i),u,R(.4,1.3),.8));ev(()=>3.4,u=>S.goccia(B(R(.12,.3),R(-.9,.9),.9),u));ev(()=>12,u=>creak(B(.28),u,R(.5,1.1),.1));ev(()=>19,u=>call(B(.7),u,.045))}
  else{drone(60,.05,'triangle',240,.09,.12);drone(47,.18,'sine',160,.05);const hum=drone(120,.012,'sawtooth',420,.17,.1);dyn(hum,i=>.006*(1-i*.6));wind(900,1.4,.03,.07,1);const br=wind(430,2.2,.03,.27,.7);dyn(br,i=>.03+.09*i);ev(i=>i>.08?1.35-.5*i:1e9,(u,i)=>heart(B(.08+.4*i,0,.3),u,.4,1.05));ev(()=>13,u=>{const f=R(150,260),o=osc('triangle',f,u,1.6);o.frequency.linearRampToValueAtTime(f*.93,u+1.4);chain(o,flt('bandpass',f*3,6,u),env(u,.4,.1,1),B(.25,R(-.8,.8),1))});ev(i=>i>.3?7-4*i:1e9,(u,i)=>squelch(B(.12+.25*i),u,1,.8));ev(i=>i>.55?11:1e9,(u,i)=>S.sussurro(B(.12*i,R(-.6,.6),1),u))}
  let inten=0;
  return{name,set(i,k=1.2){inten=Math.min(1,Math.max(0,i||0));for(const[p,f]of lv)p.setTargetAtTime(f(inten),c.currentTime,k)},
   up(s=2.6){const g=out.gain,n=c.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(1,n+s)},
   down(s=1.8){const g=out.gain,n=c.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(0,n+s);for(const o of live)try{o.stop(n+s+.1)}catch(e){}E.length=0;if(live[0])live[0].onended=()=>{out.disconnect();send.disconnect()}},
   events(a,b){if(voices>110)return;for(const e of E){const g=e.gap(inten);if(g>1e6){e.next=null;continue}if(e.next===null)e.next=a+g*R(.15,1);if(e.next>a+g*1.5)e.next=a+g*R(.5,1.2);let n=0;while(e.next<b&&n++<40){if(e.next>=a-.05)e.fn(Math.max(a,e.next),inten);e.next+=g<1.6?g*R(.985,1.015):g*R(.55,1.5)}}}}}
 return{c,play,scene,master,names:Object.keys(S),get voices(){return voices}}}

// ---- parte viva: un solo contesto, sospeso del tutto quando non serve ----
let ctx=null,E=null,on=false,want=null,inten=0,cur=null,timer=0,stopT=0,horizon=0,ready=false;
const AC=()=>globalThis.AudioContext||globalThis.webkitAudioContext,hidden=()=>typeof document!=='undefined'&&document.hidden;
function pump(){if(!on||!cur||!ctx||ctx.state!=='running')return;const n=ctx.currentTime;if(horizon<n)horizon=n+.02;const b=n+1.1;if(b>horizon){cur.events(horizon,b);horizon=b}}
function run(){if(!E||!on||hidden())return;clearTimeout(stopT);const go=()=>{if(!on||hidden())return;const g=E.master.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(Math.min(g.value,.62),n);g.linearRampToValueAtTime(.62,n+.5);if(want&&(!cur||cur.name!==want)){cur?.down();cur=E.scene(want);cur.set(inten,.05);cur.up()}clearInterval(timer);timer=setInterval(pump,450);pump()};
 const p=ctx.state==='running'?null:ctx.resume();p&&p.then?p.then(go,()=>{}):go()}
function halt(kill){clearInterval(timer);timer=0;if(!E)return;const g=E.master.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(0,n+.18);if(kill&&cur){cur.down(.2);cur=null}clearTimeout(stopT);stopT=setTimeout(()=>{if((!on||hidden())&&ctx.state==='running')ctx.suspend()},kill?420:240)}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>hidden()?halt(false):on&&run());addEventListener('pagehide',()=>halt(false))}
return{
 get enabled(){return on},get running(){return!!ctx&&ctx.state==='running'},get voices(){return E?E.voices:0},
 // da chiamare dentro un gesto: su iPhone il contesto nasce muto altrimenti
 init(){ready=true;if(on)this.enable(true)},
 enable(v){on=!!v;if(!on){halt(true);return false}if(!ready)return true;if(!ctx){const A=AC();if(!A)return on=false;try{ctx=new A({latencyHint:'balanced',sampleRate:24000})}catch(e){ctx=new A()}E=engine(ctx,ctx.destination);E.master.gain.value=0}run();return true},
 ambient(name,intensity=0){want=name||null;inten=Math.min(1,Math.max(0,+intensity||0));if(!on||!E||ctx.state!=='running')return;if(!want){cur?.down();cur=null;return}if(cur&&cur.name===want){cur.set(inten);return}cur?.down();cur=E.scene(want);cur.set(inten,.05);cur.up();horizon=0;pump()},
 play(name,opts){if(!on||!E||hidden()||ctx.state!=='running')return false;return!!E.play(name,opts)},
 names:()=>E?E.names:[],_engine:engine}
})();
