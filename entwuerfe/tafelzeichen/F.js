const SV_BASE=.36;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ring"/>`:'';
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4)}<circle r="2" class="bl"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5)}<path d="M0-2.8L2.6 2.2H-2.6Z" class="cn"/></g></g>`;
 if(ty==='c')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(6.6)}<circle r="4.2" class="bk"/>${SV_txt(lab,n>1?5:7)}<path d="M-2.3 4H2.3" class="ul"/></g></g>`;
 if(ty==='d')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(8.6)}<circle r="4.2" class="bk"/><g class="crw" transform="rotate(${R(rot)})"><path class="cr" d="M-5.4-.6V-3.6Q-5.4-5.4-3.6-5.4H3.6Q5.4-5.4 5.4-3.6V-.6"/></g>${SV_txt(lab,n>2?4.2:n>1?5.7:7)}</g>${hd}</g>`;
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(6.6)}<circle r="4.2" class="bk"/>${o.wedge?`<path class="fc" d="M4.4-1.9L6.4 0L4.4 1.9" transform="rotate(${R(o.face)})"/>`:''}${SV_txt(lab,n>1?7:9.6)}</g>${hd}</g>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3.6,L*.35),E=trimEnd(d,h*.8);let b;
 const hh=(q=h,f=.3)=>rot(w.at(L),endAngle(w,L),`<path class="ah" d="M0 0L${F2(-q)} ${F2(-q*f)}V${F2(q*f)}Z"/>`);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=`<path d="${P(d)}"/>`;
 else if(k==='screen')b=`<path d="${P(d)}"/>${rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3V3"/>')}`;
 else if(k==='dribble')b=`<path d="${P(SV_wave(E,L-h*.8,0,1,2.7,1))}"/>${hh()}`;
 else if(k==='shot')b=`<path d="${SV_dbl(d,w,L-h,.65)}"/>${hh(h*1.1,.42)}`;
 else if(k==='handoff')b=`<path d="${P(d)}"/>${rot(w.at(L/2),endAngle(w,L),'<path d="M-.8 -2.2V2.2M.8 -2.2V2.2"/>')}`;
 else b=`<path d="${P(E)}"${k==='pass'?' class="ps"':''}/>${hh()}`;
 return SV_line(l,g,sel,alpha,b)};
badgeMarkup=function(fr,T,sel){
 const acts=(fr.lines||[]).filter(l=>ACT.has(l.k)),many=new Set(acts.map(ordOf)).size>1;let s='';
 for(const l of acts){if(!showOrd(many,l.id===sel))continue;const g=lineGeom(l,T);if(!g||g.L<2)continue;
  const [x,y]=walker(g.d).at(g.L*(l.k==='handoff'?.78:l.id===sel?.36:.45));s+=`<g class="ob${g.ft&&g.ft.t==='d'?' d':''}" transform="translate(${R(x)} ${R(y)})"><circle r="2.1"/><text y="1.3">${ordOf(l)}</text></g>`}
 return s};
