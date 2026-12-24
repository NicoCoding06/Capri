/* Evangelion (24 dic): allarme per i ticket critici scaduti e tre pannelli che «votano» la giornata, dentro il riquadro di Oggi. Mai in «Al lavoro» */
{const K='capri-allarme', /* giorno in cui l'allarme è stato silenziato */
  pl=(n,a,b)=>n+' '+(n===1?a:b),
  allarme=o=>{const L=o.act.filter(t=>(+t.urg||2)===4&&t.due&&daysTo(t.due)<0).sort((a,b)=>String(a.due).localeCompare(String(b.due)));if(!L.length)return '';
    const t=L[0],g=-daysTo(t.due),n=pl(L.length,'ticket critico scaduto','ticket critici scaduti'),apri=o.A(()=>ticketModal(t));
    if(lsGet(K)===isoDay())return `<button class="eva-mu" type="button" data-oa="${apri}"><i aria-hidden="true"></i><span>${n}: ${esc(t.title)}</span></button>`;
    return `<section class="eva-al" aria-label="Allarme: ${n}"><div class="eva-st" aria-hidden="true"><i></i></div><div class="eva-in"><h2>Allarme</h2><p class="eva-n">${n}</p><p class="eva-t"><b>${esc(t.title)}</b><span>${L.length>1?'Il più vecchio, scaduto':'Scaduto'} da ${pl(g,'giorno','giorni')}</span></p><div class="eva-bt"><button type="button" class="si" data-oa="${apri}" aria-label="Apri ${esc(t.title)}">Apri</button><button type="button" data-oa="${o.A(()=>{lsSet(K,isoDay());renderOggi();})}">Silenzia per oggi</button></div></div><div class="eva-st giu" aria-hidden="true"><i></i></div></section>`;},
  /* voto: 2 sì, 1 in corso, 0 no */
  vTicket=o=>{const ok=o.fatti.length,da=o.oggi.length+o.late.length,t=ok+da;return {n:'Ticket',h:'#ticket',d:t?`${ok} di ${t} fatti`:'Niente per oggi',v:!da?2:o.late.length&&ok<t/2?0:1};},
  vImpegni=()=>{const td=isoDay(),ora=new Date().toTimeString().slice(0,5),E=evList().filter(e=>e.date===td),R=E.filter(e=>!e.time||(e.end||e.time)>=ora);
    return {n:'Impegni',h:'#calendario',d:R.length?(R.length===1?'Ne resta 1':`Ne restano ${R.length}`):E.length?'Tutti passati':'Nessuno oggi',v:R.length?1:2};},
  vAllen=()=>{const r={n:'Allenamento',h:'#fitness',d:'Dati in arrivo',v:1};if(!CACHE.fitness)return r;
    const f=ftGet(),td=ftDay(),w=ftWeek(f),oggi=!!(f.log[td]&&f.log[td].ok),serve=f.giorni-w.allen,resta=w.days.filter(d=>d>=td).length;
    r.d=oggi?'Fatto oggi':`${w.allen} di ${f.giorni} questa settimana`;r.v=oggi||serve<=0?2:serve<=resta?1:0;return r;},
  voto=o=>{const V=[vAllen(),vTicket(o),vImpegni()],si=V.filter(x=>x.v===2).length,no=V.filter(x=>!x.v).length,
      [c,t]=si>1?[2,'Giornata a posto']:no>1?[0,'Serve una mano']:[1,'Si può fare'];
    return `<nav class="eva-vo" aria-label="Come va la giornata: ${t}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 20L22 80H78z"/></svg>${V.map((x,i)=>`<a class="eva-p p${i} v${x.v}" href="${x.h}"><span><b>${x.n}</b><small>${x.d}</small></span><em>${['No','In corso','Sì'][x.v]}</em></a>`).join('')}<strong class="eva-ve v${c}">${t}</strong></nav>`;};
  const f=TEMI.eva.oggi;
  TEMI.eva.oggi=o=>{const h=f(o);if(!o||o.lav||lavOn())return h;
    return h.replace('<div class="ev">',m=>m+allarme(o)).replace('</header>',m=>m+voto(o));};}
