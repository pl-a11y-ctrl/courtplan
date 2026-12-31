const SV_BASE=.36;
tokenMarkup=function(t,sel,rot=0,o={}){
 const ty=SV_ty(t),a=SV_tk(t,ty,sel),lab=String(t.n??'').slice(0,3),n=lab.length,hd=o.handle?rotHandle(o.face):'';
 const ring=r=>sel?`<circle r="${r}" class="ringg"/><circle r="${r}" class="ring"/>`:'';
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(4)}<circle r="2.4" class="bl"/><circle r="2.4" class="lt"/><path d="M-2.4 0H2.4M0-2.4V2.4M-1.65-1.75Q-.45 0-1.65 1.75M1.65-1.75Q.45 0 1.65 1.75" class="sm"/></g></g>`;
 // from above: a square foot, the cone as rings
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${ring(5.4)}<rect x="-3.2" y="-3.2" width="6.4" height="6.4" rx="1" class="cb"/><circle r="2.5" class="cn"/><circle r="1.75" class="cs"/><circle r=".6" class="ct"/></g></g>`;
 const face=o.face??(ty==='d'?rot+90:-90),r=ty==='d'?9.8:8.4;
 // looking right: shoulders across, arms in front (attack: ready to catch; defence: spread wide)
 const arms=ty==='o'?'<path class="am" d="M-.4-5.9Q3.4-7 5.6-4.2M-.4 5.9Q3.4 7 5.6 4.2"/>':ty==='d'?'<path class="am" d="M-.6-5.6Q1.4-8.7 6-8.3M-.6 5.6Q1.4 8.7 6 8.3"/>':'';
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${ring(r)}<g class="crw" transform="rotate(${R(face)})">${arms}<rect class="sd" x="-2.7" y="-7.1" width="4.6" height="14.2" rx="2.3"/></g><circle r="3.7" class="bd"/>${SV_txt(lab,n>2?3:n>1?3.9:5)}</g>${hd}</g>`};
const SV_taper=(d,a,b)=>{const q=dense?d:d,p=[];for(const x of q)if(!p.length||dist(x,lastPt(p))>1e-6)p.push(x);const L=plen(p);let s=0;const A=[],B2=[];
 p.forEach((x,i)=>{if(i)s+=dist(x,p[i-1]);const u=p[Math.max(0,i-1)],v=p[Math.min(p.length-1,i+1)],m=Math.hypot(v[0]-u[0],v[1]-u[1])||1,hw=(a+(b-a)*s/L)/2,ox=-(v[1]-u[1])/m*hw,oy=(v[0]-u[0])/m*hw;A.push([x[0]+ox,x[1]+oy]);B2.push([x[0]-ox,x[1]-oy])});
 const PP=z=>z.map(c=>F2(c[0])+' '+F2(c[1])).join('L');return `<path class="tp" d="M${PP(A)}L${PP(B2.reverse())}Z"/>`};
lineMarkup=function(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3.6,L*.35);let b;
 const hh=(q=h,f=.5)=>rot(w.at(L),endAngle(w,L),`<path class="ah" d="M0 0L${F2(-q)} ${F2(-q*f)}L${F2(-q*.72)} 0L${F2(-q)} ${F2(q*f)}Z"/>`),E=trimEnd(d,h*.7);
 if(l.zone)b=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')b=`<path d="${P(d)}"/>`;
 else if(k==='screen')b=SV_taper(d,.3,1.1)+rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3.1V3.1"/>');
 else if(k==='dribble')b=SV_taper(SV_wave(E,L-h*.7,0,1.2,3.6,1.2),.3,1)+hh();
 else if(k==='shot')b=`<path d="${SV_dbl(d,w,L-h*.9,.85)}"/>${hh(h*1.15,.62)}`;
 else if(k==='handoff')b=`<path d="${P(d)}"/>${rot(w.at(L/2),endAngle(w,L),'<path d="M-1 -2.5V2.5M1 -2.5V2.5"/>')}`;
 else if(k==='pass')b=`<path d="${P(E)}" class="ps"/>${hh()}`;
 else b=SV_taper(E,.3,1.15)+hh();
 return SV_line(l,g,sel,alpha,b)};
