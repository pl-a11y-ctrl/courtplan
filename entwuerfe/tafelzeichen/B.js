const SV_BASE=.36;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ring"/>`:'',sh=r=>`<circle r="${r}" cy=".9" class="shd"/>`;
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4.4)}${sh(3.1)}<circle r="2.45" class="bl"/><path d="M-2.45 0H2.45M0-2.45V2.45M-1.7-1.75Q-.45 0-1.7 1.75M1.7-1.75Q.45 0 1.7 1.75" class="sm"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5.4)}<path d="M0-3.1L2.5 2.3H-2.5Z" class="cn"/><path d="M-1.5.2H1.5" class="cs"/><path d="M-3.5 2.9H3.5" class="cb"/></g></g>`;
 if(ty==='c')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(7)}${sh(6)}<rect x="-4.3" y="-4.3" width="8.6" height="8.6" rx="2.2" class="bd"/>${SV_txt(lab,n>1?4.2:5.6)}</g></g>`;
 if(ty==='d')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(9)}${sh(5.7)}<g class="crw" transform="rotate(${R(rot)})"><path class="cr" d="${SV_arc(6.7,68)}"/></g><circle r="4.5" class="bd"/>${SV_txt(lab,n>2?3.5:n>1?4.5:5.6)}</g>${hd}</g>`;
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(7)}${sh(6.3)}${o.wedge?`<path class="fc" d="M2.6-3.7L7 0L2.6 3.7Z" transform="rotate(${R(o.face)})"/>`:''}<circle r="4.8" class="bd"/>${SV_txt(lab,n>1?4.6:5.8)}</g>${hd}</g>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3.5,L*.35);let b;
 const hh=(q=h,f=.5)=>rot(w.at(L-.3),endAngle(w,L),`<path class="ah" d="M0 0L${F2(-q)} ${F2(-q*f)}L${F2(-q)} ${F2(q*f)}Z"/>`);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=`<path d="${P(d)}"/>`;
 else if(k==='screen')b=`<path d="${P(d)}"/>${rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3.2V3.2"/>')}`;
 else if(k==='dribble')b=`<path d="${P(SV_wave(trimEnd(d,h*.8),L-h*.8,0,1.35,4.2,1.4))}"/>${hh()}`;
 else if(k==='shot')b=`<path d="${SV_dbl(d,w,L-h,1.05)}" class="db"/>${hh(h*1.15,.7)}`;
 else if(k==='handoff')b=`<path d="${P(d)}"/>${rot(w.at(L/2),endAngle(w,L),'<path d="M-1.2 -2.8V2.8M1.2 -2.8V2.8"/>')}`;
 else b=`<path d="${P(trimEnd(d,h*.8))}"${k==='pass'?' class="ps"':''}/>${hh()}`;
 return SV_line(l,g,sel,alpha,b)};
badgeMarkup=function(fr,T,sel){
 const acts=(fr.lines||[]).filter(l=>ACT.has(l.k)),many=new Set(acts.map(ordOf)).size>1;let s='';
 for(const l of acts){if(!showOrd(many,l.id===sel))continue;const g=lineGeom(l,T);if(!g||g.L<2)continue;
  const [x,y]=walker(g.d).at(g.L*(l.k==='handoff'?.78:l.id===sel?.36:.45));s+=`<g class="ob${g.ft&&g.ft.t==='d'?' d':''}" transform="translate(${R(x)} ${R(y)})"><circle r="2.3"/><text y="1.25">${ordOf(l)}</text></g>`}
 return s};
