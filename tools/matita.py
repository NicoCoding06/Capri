"""Ridisegna i simboli SVG di Capri come tratti a matita (linea che trema un po', chiusure che non combaciano).
Uso (serve Playwright con Chrome): python3 tools/matita.py src/shell.html nuovi.html uscita.json  -> json {id: '<symbol ...>...</symbol>'}
nuovi.html contiene i simboli nuovi o cambiati disegnati 'puliti'; poi si sostituiscono in src/shell.html."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright

JS = r"""
(syms) => {
 const NS='http://www.w3.org/2000/svg';
 function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return ()=>((s=s*16807%2147483647)-1)/2147483646;}
 function hash(str){let h=7;for(const c of str)h=(h*31+c.charCodeAt(0))%1000003;return h;}
 const out={};
 for(const [id,html] of syms){
   const host=document.createElement('div');host.innerHTML=html;document.body.appendChild(host);
   const sym=host.querySelector('symbol');const vb=sym.getAttribute('viewBox');const W=+vb.split(/\s+/)[2];const K=W/24;
   const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',vb);svg.setAttribute('width',W);svg.setAttribute('height',W);
   svg.innerHTML=sym.innerHTML;document.body.appendChild(svg);
   const R=rng(hash(id)+11);
   const parts=[];
   const geoms=[...svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon')];
   for(const g of geoms){
     const cs=getComputedStyle(g);const fill=cs.fill,stroke=cs.stroke;const sw=parseFloat(cs.strokeWidth)||0;
     const hasFill=fill&&fill!=='none'&&!/rgba\(0, 0, 0, 0\)/.test(fill);const hasStroke=stroke&&stroke!=='none'&&sw>0;
     let L=0;try{L=g.getTotalLength();}catch(e){}
     const keepAttrs=['class'].map(a=>g.getAttribute(a)?` ${a}="${g.getAttribute(a)}"`:'').join('');
     if(!L||(hasFill&&!hasStroke&&L<14*K)){parts.push(g.outerHTML.replace(/ xmlns="[^"]*"/,''));continue;}
     // campiona il tracciato e lo divide nei sottotracciati (salti)
     const step=0.35*K;const pts=[];for(let d=0;d<=L;d+=step){const p=g.getPointAtLength(d);pts.push([p.x,p.y]);}
     const pe=g.getPointAtLength(L);pts.push([pe.x,pe.y]);
     const subs=[];let cur=[pts[0]];
     for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])>step*2.2){subs.push(cur);cur=[b];}else cur.push(b);}
     subs.push(cur);
     const rough=(sp,amp,seedOff,sp2=2.3)=>{const dec=K>1.2?10:10;
       if(sp.length<2)return '';
       const r=rng(hash(id)+seedOff);
       let len=0;const acc=[0];for(let i=1;i<sp.length;i++){len+=Math.hypot(sp[i][0]-sp[i-1][0],sp[i][1]-sp[i-1][1]);acc.push(len);}
       const closed=len>4*K&&Math.hypot(sp[0][0]-sp[sp.length-1][0],sp[0][1]-sp[sp.length-1][1])<step*1.5;
       let P=sp.slice();let A=acc.slice();
       if(closed){ // il tratto continua un po' oltre il punto di partenza, come una mano che chiude il giro
         const ov=Math.min(2.4*K,len*0.12);for(let i=1;i<sp.length&&acc[i]<ov;i++){P.push(sp[i]);A.push(len+acc[i]);}
       }
       const f1=2*Math.PI/((6+r()*5)*K),f2=2*Math.PI/((2.6+r()*1.6)*K),p1=r()*6.3,p2=r()*6.3;
       const tot=A[A.length-1];
       const spacing=sp2*K;const res=[];let next=0;
       // angoli: dove il tracciato gira di colpo teniamo un punto, così le forme restano riconoscibili
       const ang=i=>{const a=P[Math.max(0,i-2)],b=P[i],c=P[Math.min(P.length-1,i+2)];const t1=Math.atan2(b[1]-a[1],b[0]-a[0]),t2=Math.atan2(c[1]-b[1],c[0]-b[0]);let d=Math.abs(t2-t1);if(d>Math.PI)d=2*Math.PI-d;return d;};
       const corner=P.map((_,i)=>i>1&&i<P.length-2&&ang(i)>0.6&&ang(i)>=ang(i-1)&&ang(i)>=ang(i+1));
       for(let i=0;i<P.length;i++){
         const last=i===P.length-1;
         if(!corner[i]&&!last&&A[i]+1e-6<next)continue;
         if(!corner[i]&&!last&&res.length&&A[i]-(next-spacing)<spacing*0.45)continue;
         next=A[i]+spacing;
         const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let nx=-(b[1]-a[1]),ny=b[0]-a[0];const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
         let o=amp*(Math.sin(A[i]*f1+p1)*.65+Math.sin(A[i]*f2+p2)*.35);
         if(closed){o+=amp*0.9*(A[i]/tot-0.5);}   // la fine non torna esattamente sull'inizio
         res.push([P[i][0]+nx*o,P[i][1]+ny*o]);
       }
       if(res.length<2)return '';
       const f=v=>(Math.round(v*dec)/dec).toString().replace(/^0\./,'.').replace(/^-0\./,'-.');
       let d=`M${f(res[0][0])} ${f(res[0][1])}`;
       if(res.length===2){return d+`L${f(res[1][0])} ${f(res[1][1])}`;}
       for(let i=0;i<res.length-1;i++){ // Catmull-Rom -> Bezier
         const p0=res[Math.max(0,i-1)],p1_=res[i],p2_=res[i+1],p3=res[Math.min(res.length-1,i+2)];
         const c1=[p1_[0]+(p2_[0]-p0[0])/6,p1_[1]+(p2_[1]-p0[1])/6],c2=[p2_[0]-(p3[0]-p1_[0])/6,p2_[1]-(p3[1]-p1_[1])/6];
         d+=`C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2_[0])} ${f(p2_[1])}`;
       }
       return d;
     };
     const amp=0.42*K;
     const d1=subs.map((sp,i)=>rough(sp,amp,100+i*13)).join('');
     if(hasFill){
       // forma piena: contorno tremolante riempito + una seconda linea leggera
       const dz=subs.map((sp,i)=>rough(sp,amp*.6,100+i*13)+'Z').join('');
       parts.push(`<path${keepAttrs} fill="currentColor" d="${dz}"/>`);
       if(hasStroke)parts.push(`<path fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" d="${d1}"/>`);
       continue;
     }
     parts.push(`<path${keepAttrs} fill="none" stroke="currentColor" stroke-width="${+(sw*0.95).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" d="${d1}"/>`);
     // seconda passata più leggera sui tratti lunghi: l'effetto «ripassato a matita»
     const long=subs.filter(sp=>sp.length*step>9*K);
     if(long.length&&/logo|masc|sb-art/.test(id)){const d2=long.map((sp,i)=>rough(sp,amp*1.25,900+i*7,3.4)).join('');
       parts.push(`<path fill="none" stroke="currentColor" stroke-width="${+(sw*0.5).toFixed(2)}" stroke-opacity=".45" stroke-linecap="round" d="${d2}"/>`);}
   }
   out[id]=`<symbol id="${id}" viewBox="${vb}">${parts.join('')}</symbol>`;
   svg.remove();host.remove();
 }
 return out;
}
"""

async def main():
    shell, extra, dest = sys.argv[1:4]
    s = open(shell).read() + open(extra).read()
    syms = {}
    for m in re.finditer(r'<symbol id="([^"]+)"[^>]*>.*?</symbol>', s, re.S):
        syms[m.group(1)] = m.group(0)   # gli ultimi (extra) vincono
    nuovi = set(re.findall(r'<symbol id="([^"]+)"', open(extra).read()))
    if nuovi: syms = {k: v for k, v in syms.items() if k in nuovi}   # i simboli già a matita non si ripassano
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page()
        await pg.set_content('<html><body></body></html>')
        out = await pg.evaluate(JS, list(syms.items()))
        await br.close()
    json.dump(out, open(dest, 'w'))
    print(len(out), 'simboli,', sum(len(v) for v in out.values()), 'byte (prima', sum(len(v) for v in syms.values()), ')')
asyncio.run(main())
