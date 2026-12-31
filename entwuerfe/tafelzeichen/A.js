const SV_BASE=.35;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ringg"/><circle r="${r}" class="ring"/>`:'';
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4)}<circle r="2.4" class="bl"/><circle r="2.4" class="lt"/><path d="M-2.4 0H2.4M0-2.4V2.4M-1.65-1.75Q-.45 0-1.65 1.75M1.65-1.75Q.45 0 1.65 1.75" class="sm"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5)}<path d="M-.55-3Q0-3.9 .55-3L2.5 2.2H-2.5Z" class="cn"/><path d="M-1.35-.7H1.35" class="cs"/><path d="M-3.4 2.7H3.4" class="cb"/></g></g>`;
 if(ty==='c')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(6.8)}<rect x="-4.1" y="-4.1" width="8.2" height="8.2" rx="2.3" class="bd"/><rect x="-4.1" y="-4.1" width="8.2" height="8.2" rx="2.3" class="gw"/>${SV_txt(lab,n>1?3.4:4.4)}</g></g>`;
 if(ty==='d')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(8.6)}<g class="crw" transform="rotate(${R(rot)})"><path class="cg" d="${SV_arc(6.1,62)}"/><path class="cr" d="${SV_cres(7,84,1.7)}"/></g><circle r="4" class="bd"/><circle r="4" class="gw"/>${SV_txt(lab,n>2?2.7:n>1?3.5:4.4)}</g>${hd}</g>`;
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(6.7)}<circle r="4.6" class="bd"/><circle r="4.6" class="gw"/>${o.wedge?`<path class="fc" d="${SV_cres(6.5,44,1.15)}" transform="rotate(${R(o.face+90)})"/>`:''}${SV_txt(lab,n>1?3.7:5)}</g>${hd}</g>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(2.7,L*.3);let b;
 const s=d[0],e=lastPt(d),id='lv'+(++SV_n),st=`style="stroke:url(#${id})"`,def=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${R(s[0])}" y1="${R(s[1])}" x2="${R(e[0]+.01)}" y2="${R(e[1])}"><stop stop-color="currentColor" stop-opacity=".5"/><stop offset=".75" stop-color="currentColor"/></linearGradient>`;
 const chev=(hh,f=.62)=>rot(w.at(L),endAngle(w,L),`<path class="ch" d="M${F2(-hh)} ${F2(-hh*f)}L0 0L${F2(-hh)} ${F2(hh*f)}"/>`);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=`<path d="${P(d)}"/>`;
 else if(k==='screen')b=def+`<path d="${P(d)}" ${st}/>${rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3V3"/>')}`;
 else if(k==='dribble')b=def+`<path d="${P(SV_wave(d,L,h,1.05,3.1,.8))}" ${st}/>${chev(h)}`;
 else if(k==='shot')b=def+`<path d="${SV_dbl(d,w,L-h*.62,.75)}" ${st}/>${chev(h*1.25,.72)}`;
 else if(k==='handoff')b=def+`<path d="${P(d)}" ${st}/>${rot(w.at(L/2),endAngle(w,L),'<path d="M-.9 -2.3V2.3M.9 -2.3V2.3"/>')}`;
 else b=def+`<path d="${P(d)}" ${st}${k==='pass'?' class="ps"':''}/>${chev(h)}`;
 return SV_line(l,g,sel,alpha,b)};
