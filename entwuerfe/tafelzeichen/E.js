const SV_BASE=.36;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ringg"/><circle r="${r}" class="ring"/>`:'',sh=(r,y=1.1)=>`<circle r="${r}" cy="${y}" class="shd"/>`;
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4.4)}${sh(3.3,.8)}<circle r="2.5" class="bl"/><circle r="2.5" class="bv"/><path d="M-2.5 0H2.5M0-2.5V2.5M-1.75-1.8Q-.45 0-1.75 1.8M1.75-1.8Q.45 0 1.75 1.8" class="sm"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5.6)}${sh(4.4,1.3)}<path d="M0-2.9L3 2.3H-3Z" class="cn"/><path d="M0-2.9L3 2.3H-3Z" class="bv cv"/><path d="M0-.9L1.2 1.2H-1.2Z" class="cs"/></g></g>`;
 if(ty==='c')return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(7.4)}${sh(6.2)}<rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.8" class="bd"/><rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.8" class="bv"/><rect x="-3.5" y="-3.5" width="7" height="7" rx="1.1" class="gr"/>${SV_txt(lab,n>1?4:5.2)}</g></g>`;
 // a half round magnet: the round back to the basket, the flat front to the opponent
 if(ty==='d'){const D='M-5.7 2.2V.7A5.7 5.7 0 0 1 5.7 .7V2.2Q5.7 3.7 4.2 3.7H-4.2Q-5.7 3.7-5.7 2.2Z',I='M-4.7 1.9V.7A4.7 4.7 0 0 1 4.7 .7V1.9Q4.7 2.8 3.8 2.8H-3.8Q-4.7 2.8-4.7 1.9Z';
  return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(8)}${sh(6.6)}<g class="crw" transform="rotate(${R(rot)})"><path class="bd" d="${D}"/><path class="gr" d="${I}"/></g>${SV_txt(lab,n>2?3.3:n>1?4.3:5.2)}</g>${hd}</g>`}
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(7.2)}${sh(6.4)}<circle r="4.9" class="bd"/><circle r="4.9" class="bv"/><circle r="3.95" class="gr"/>${o.wedge?`<path class="fc" d="M5.7-1.7L7.9 0L5.7 1.7Z" transform="rotate(${R(o.face)})"/>`:''}${SV_txt(lab,n>1?4.2:5.6)}</g>${hd}</g>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3.1,L*.3);let b;
 const ch=(q=h,f=.68)=>rot(w.at(L-.4),endAngle(w,L),`<path class="ch" d="M${F2(-q)} ${F2(-q*f)}L0 0L${F2(-q*.86)} ${F2(q*f*1.06)}"/>`),E=trimEnd(d,.5);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=`<path d="${P(d)}"/>`;
 else if(k==='screen')b=`<path d="${P(d)}"/>${rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3.2V3.2"/>')}`;
 else if(k==='dribble')b=`<path d="${P(zigPts(E,L-.5,h,1.2))}"/>${ch()}`;
 else if(k==='shot')b=`<path d="${SV_dbl(d,w,L-h*.75,1)}" class="db"/>${ch(h*1.3,.8)}`;
 else if(k==='handoff')b=`<path d="${P(d)}"/>${rot(w.at(L/2),endAngle(w,L),'<path d="M-1.4 -2.7L-1 2.7M1 -2.7L1.4 2.7"/>')}`;
 else b=`<path d="${P(E)}"${k==='pass'?' class="ps"':''}/>${ch()}`;
 return SV_line(l,g,sel,alpha,`<g class="pen">${b}</g>`)};
