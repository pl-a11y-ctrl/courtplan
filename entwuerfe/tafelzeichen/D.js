const SV_BASE=.35;
// light: a wide faint stroke under a thin bright one
const SV_gl=(d,c='')=>`<path d="${d}" class="gA ${c}"/><path d="${d}" class="gB ${c}"/>`;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ringg"/><circle r="${r}" class="ring"/>`:'';
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4.6)}<circle r="3" class="gO"/><circle r="2.1" class="bl"/><path d="M-2.1 0H2.1M0-2.1V2.1M-1.45-1.5Q-.4 0-1.45 1.5M1.45-1.5Q.4 0 1.45 1.5" class="sm"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5.4)}<g class="cn">${SV_gl('M-2.9 2.4L0-3L2.9 2.4')}${SV_gl('M-1.2 2.4H1.2')}</g></g></g>`;
 if(ty==='c')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(7.2)}<circle r="4.6" class="bd"/>${SV_gl('M-4.2-1.6V-2.4Q-4.2-4.2-2.4-4.2H-1.6M1.6-4.2H2.4Q4.2-4.2 4.2-2.4V-1.6M4.2 1.6V2.4Q4.2 4.2 2.4 4.2H1.6M-1.6 4.2H-2.4Q-4.2 4.2-4.2 2.4V1.6')}${SV_txt(lab,n>1?3.4:4.6)}</g></g>`;
 if(ty==='d')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(9)}<circle r="4.6" class="bd"/><g class="crw" transform="rotate(${R(rot)})">${SV_gl(SV_arc(4.9,88))}${SV_gl(SV_arc(6.9,56))}</g>${SV_txt(lab,n>2?3:n>1?4:4.8)}</g>${hd}</g>`;
 // the ring opens where the figure looks
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(6.9)}<circle r="4.7" class="bd"/><g transform="rotate(${R((o.face??-90)-90)})">${SV_gl('M-3.02 3.6A4.7 4.7 0 1 1 3.02 3.6')}</g>${SV_txt(lab,n>1?4.2:5.6)}</g>${hd}</g>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3.4,L*.35),E=trimEnd(d,h*.75);let b;
 const hh=(q=h,f=.36)=>rot(w.at(L),endAngle(w,L),`<path class="ah" d="M0 0L${F2(-q)} ${F2(-q*f)}Q${F2(-q*.7)} 0 ${F2(-q)} ${F2(q*f)}Z"/>`);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=SV_gl(P(d));
 else if(k==='screen')b=SV_gl(P(d))+rot(w.at(L),screenAngle(g,T,w),SV_gl('M0 -3V3','bar'));
 else if(k==='dribble')b=SV_gl(P(SV_wave(E,L-h*.75,0,1.15,3.3,1)))+hh();
 else if(k==='shot')b=SV_gl(SV_dbl(d,w,L-h*.95,.8))+hh(h*1.2,.5);
 else if(k==='handoff')b=SV_gl(P(d))+rot(w.at(L/2),endAngle(w,L),SV_gl('M-.95 -2.4V2.4M.95 -2.4V2.4'));
 else b=`<path d="${P(E)}" class="gA"/><path d="${P(E)}" class="gB${k==='pass'?' ps':''}"/>`+hh();
 return SV_line(l,g,sel,alpha,b)};
