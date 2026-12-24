/* stile Tastierina: riquadro in testa a Oggi e miniatura per Impostazioni */
TEMI.tas={n:'Tastierina',d:'Tasti spessi da premere',
  svg:(()=>{const k=(x,y,w,h,f,s,b)=>`<rect x="${x}" y="${y+3}" width="${w}" height="${h}" rx="6" fill="${b||s}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f}" stroke="${s}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 240 130" aria-hidden="true"><defs><pattern id="tas-gr" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="#734F9A"/></pattern></defs><path d="M0 0h240v130H0z" fill="#000"/>${k(14,12,212,46,'#000','#734F9A')}
<path d="M28 27h64" stroke="#965FD4" stroke-width="8" stroke-linecap="round"/><path d="M28 43h42" stroke="#8BD450" stroke-width="4" stroke-linecap="round"/><path d="M112 20v30" stroke="#3F6D4E" stroke-width="2"/><path d="M124 35h26M124 45h16" stroke="#8BD450" stroke-width="5" stroke-linecap="round"/><path fill="url(#tas-gr)" d="M168 19h48v32h-48z"/>
${k(14,72,46,42,'#8BD450','#8BD450','#3F6D4E')}${k(69,72,46,42,'#1D1A2F','#734F9A')}${k(124,72,46,42,'#1D1A2F','#734F9A')}${k(179,72,47,42,'#965FD4','#965FD4','#734F9A')}
<path d="M29 93l6 6 11-12" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M83 87h18M83 98h18M138 87h18M138 98h10" stroke="#8BD450" stroke-width="4" stroke-linecap="round"/><path d="M202 84v18M193 93h18" stroke="#000" stroke-width="4" stroke-linecap="round"/></svg>`;})(),
  oggi(o){
    const n=o.act.length,nl=o.late.length,e=o.ev,t=o.todo[0],when=d=>{const r=relDays(daysTo(d));return r.charAt(0).toUpperCase()+r.slice(1);},gm=d=>{const p=String(d).split('-');return +p[2]+'/'+ +p[1];};
    const conto=`<a class="tv-n" href="#ticket">${n?`${n} ${n===1?'cosa':'cose'} da fare`:'Niente da fare'}${nl?`<b>${nl} ${nl===1?'scaduta':'scadute'}</b>`:''}</a>`;
    const p=e?{a:when(e.date),b:e.time||gm(e.date),c:e.title,f:()=>eventModal(e)}:t&&t.due?{a:when(t.due),b:t.time||gm(t.due),c:t.title,f:()=>ticketModal(t)}:null;
    const tasti=`<div class="tv-k"><button class="btn" type="button" data-quick="voce">${ico('vol')}Ascolta</button><button class="btn" type="button" data-quick="nota">${ico('note')}Nota</button><button class="btn pri" type="button" data-quick="ticket">${ico('plus')}Ticket</button></div>`;
    if(o.lav)return `<section class="tv tv-lav"><h1>${esc(o.data)}</h1>${conto}${p?`<button class="tv-r" type="button" data-oa="${o.A(p.f)}">${esc(p.a)} <b>${esc(p.b)}</b> ${esc(p.c)}</button>`:''}</section>${tasti}`;
    return `<section class="tv"><div class="tv-a"><h1>${esc(o.greet)}${o.name?` <span>${esc(o.name)}</span>`:''}</h1><p class="tv-d">${esc(o.data)}</p>
      <div class="tv-w" aria-hidden="true">${o.giorni.map((g,i)=>`<i class="${i?'':'on'}${g.tk||g.ev?' ha':''}">${esc(g.g.charAt(0).toUpperCase())}</i>`).join('')}</div>${conto}</div>
      ${p?`<button class="tv-b" type="button" data-oa="${o.A(p.f)}"><span>${esc(p.a)}</span><strong>${esc(p.b)}</strong><span class="tv-t">${esc(p.c)}</span></button>`:`<a class="tv-b" href="#calendario"><span>Prossimi giorni</span><strong>Liberi</strong><span class="tv-t">Nessun impegno</span></a>`}
      <div class="tv-p" aria-hidden="true"><svg viewBox="0 0 210 210"><circle cx="105" cy="105" r="101" fill="none" stroke="#965FD4" stroke-width="2"/></svg><div>${nk(nl?'indica':'evviva')}</div></div></section>${tasti}`;
  }};
