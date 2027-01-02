// ---------- helpers
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const clone=o=>JSON.parse(JSON.stringify(o));
const num=(v,d=0)=>{const n=parseFloat(v);return Number.isFinite(n)?n:d};
const R=n=>Math.round(num(n)*10)/10;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pad=n=>String(n).padStart(2,'0');
const todayStr=()=>{const t=new Date();return `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`};
const parseDate=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const fmtDate=(s,o={weekday:'short',day:'2-digit',month:'2-digit'})=>{const d=parseDate(s);return d?new Intl.DateTimeFormat('de-DE',o).format(d):'Ohne Datum'};
const toMin=s=>{const m=/^(\d\d?):(\d\d)/.exec(s||'');return m?(+m[1])*60+(+m[2]):18*60};
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
// the app's keys in localStorage as the page found them, before this start writes any (a7.js tells a first start by them)
const LS_FOUND=(()=>{try{return Object.keys(localStorage).filter(k=>k.startsWith('courtplan.'))}catch(e){return null}})();
// the output window of a presentation (src/p1.js) shares the storage with the app: it only reads, and the app's keys and the
// window events that would start anything of the app stay without effect there
const OUT=typeof document!=='undefined'&&'out' in document.documentElement.dataset;
if(OUT)for(const e of ['keydown','resize','beforeinstallprompt','dragover','drop'])addEventListener(e,x=>{x.stopImmediatePropagation();if(e[0]==='d')x.preventDefault()},true);
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){if(OUT)return true;try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
function toast(msg,act){
 const t=$('#toast');
 // a message that is still there moves behind the new one and fades
 if(t.classList.contains('on')&&!rmo1()){const g=t.cloneNode(true);g.id='';g.className='tgh';g.setAttribute('aria-hidden','true');g.removeAttribute('role');g.removeAttribute('aria-live');g.inert=true;$$('.tgh').forEach(x=>x.remove());t.before(g);
  const a=mo(g,[{opacity:1,transform:'translate(-50%,0)'},{opacity:.75,transform:'translate(-50%,-12px) scale(.94)',offset:.25},{opacity:.75,transform:'translate(-50%,-12px) scale(.94)',offset:.75},{opacity:0,transform:'translate(-50%,-16px) scale(.9)'}],1500);
  if(a)a.onfinish=()=>g.remove();else g.remove();mo(t,[{transform:'translate(-50%,16px) scale(.97)'},{transform:'translate(-50%,0)'}],320,EASE_BACK)}
 t.innerHTML='<span></span>'+(act?`<button class="tb">${esc(act.label)}</button>`:'');
 t.firstChild.textContent=msg;
 if(act)t.querySelector('button').onclick=()=>{t.classList.remove('on');act.fn()};
 t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),act?6500:2600);
}

// ---------- constants
const CATS=['Aufwärmen','Dribbling','Passen','Korbleger','Wurf','Verteidigung','Rebound','Schnellangriff','Angriff Mann-Mann','Angriff Zone','Einwurf','Spielform','Pause'];
const LEVELS=['U10','U12','U14','U16','U18','Senioren'];
const KIND={drill:'Übung',play:'Spielzug',action:'Action',video:'Video',rule:'Constraint'};
const isRule=it=>!!it&&it.kind==='rule';
// actions (the building blocks of plays) have categories of their own
const ACATS=['Pick & Roll','Blöcke ohne Ball','Übergaben','Schnitte','Post'];
// what cannot be drawn on the board: the video library's own categories, before the usual ones
const VCATS=['Wurftechnik','Beinarbeit','Ballhandling','Athletik','Beweglichkeit'];
// constraints: rules that change an exercise (src/r1.js)
const RCATS=['Regeln','Wertung','Feld & Raum','Zeit','Spielerzahl','Material'];
const normKind=k=>KIND[k]?k:'play';
const catsFor=kind=>kind==='action'?ACATS:kind==='rule'?RCATS:kind==='video'?[...VCATS,...CATS.filter(c=>c!=='Pause')]:CATS;
const COURT={half:{w:150,h:140},full:{w:280,h:150}};
const vb=c=>`-8 -8 ${COURT[c].w+16} ${COURT[c].h+16}`;
const I={
 sel:'<path d="M6 3l12 9.5-5.2.8 3.1 6.1-2.6 1.3-3.1-6.2L6 18z" fill="currentColor"/>',
 o:'<circle cx="12" cy="12" r="8.5"/><text x="12" y="16.3" class="it">1</text>',
 d:'<path d="M3 12Q12 -1 21 12Q12 6 3 12Z" fill="currentColor"/><circle cx="12" cy="16.5" r="4"/>',
 b:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17M6.5 5.8c3 3.3 3 9.1 0 12.4M17.5 5.8c-3 3.3-3 9.1 0 12.4" stroke-width="1.5"/>',
 k:'<path d="M12 4l5.5 13h-11z"/><path d="M4 19.5h16"/>',
 s:'<rect x="2.5" y="5" width="19" height="14" rx="3.2"/><path d="M6.3 9h4v3.1h-4v3.1h4M13.9 9v3.1h4M17.9 9v6.2" stroke-width="1.5"/>',
 c:'<circle cx="12" cy="12" r="8.5"/><text x="12" y="16.3" class="it">T</text>',
 move:'<path d="M4 20C6 12 10 7.5 18 6"/><path d="M14.5 3.2L18.6 6l-3.3 3.8"/>',
 dribble:'<path d="M4 20l.6-3.6 3.2.7.6-3.6 3.2.7.6-3.6 3.2.7.8-3.3"/><path d="M14.6 5.6L18.6 4l-.4 4.3"/>',
 pass:'<path d="M4 20L15.5 8.5" stroke-dasharray="2.8 2.6"/><path d="M12 6.6l7-1.6-1.6 7z" fill="currentColor"/>',
 screen:'<path d="M5 19L15 9"/><path d="M11 5l8 8"/>',
 handoff:'<path d="M4 20L20 4"/><path d="M8.4 10.6l5 5M10.6 8.4l5 5"/>',
 shot:'<path d="M3.6 17.4l11-11M6.6 20.4l11-11"/><path d="M13 4.6l6.5-.1-.1 6.5"/>',
 free:'<path d="M4 17c2-6 5-9 7-6s-1 7 2 7 5-8 7-10"/>',
 undo:'<path d="M9 5L4 10l5 5"/><path d="M4 10h10a6 6 0 0 1 0 12h-4"/>',
 redo:'<path d="M15 5l5 5-5 5"/><path d="M20 10H10a6 6 0 0 0 0 12h4"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 play:'<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
 sound:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
 mute:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
 crop:'<path d="M7 2.5V17h14.5M2.5 7H17v14.5"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 ok:'<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.6"/>',
 save:'<path d="M5 4h11.5L20 7.5V20H5z"/><path d="M8.5 4v5h7V4M8.5 20v-6h8v6"/>',
 prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',
 up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 zone:'<path d="M5 17l3-11 11 3-2 9z" fill="currentColor" fill-opacity=".3"/>',
 grp:'<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
 shield:'<path d="M12 3.5l7 2.8v5.1c0 4.3-2.9 7.7-7 9.1-4.1-1.4-7-4.8-7-9.1V6.3z"/><path d="M9 12.2l2.1 2.1 4-4.1"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
 download:'<path d="M12 4v12M7 11l5 5 5-5M4 16v4h16v-4"/>',
 share:'<path d="M12 14.5V3.5M8 7.5l4-4 4 4"/><path d="M8.5 10H5.5v10.5h13V10h-3"/>',
 scan:'<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 15l3-6 5 2-1 5z"/>',
 pip:'<path d="M14.6 4.6a2.6 2.6 0 0 1 3.7 0l1.1 1.1a2.6 2.6 0 0 1 0 3.7l-2.1 2.1-4.8-4.8z"/><path d="M12.2 7l4.8 4.8M13.4 10.6L6.3 17.7 4 20l2.3-2.3"/><path d="M13.4 10.6l-7.1 7.1H4.6v-1.7l7.1-7.1"/>',
 image:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 16l5-5 4 4 3-3 5 5"/>',
 film:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
 focus:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
 present:'<path d="M3 4.5h18M4.5 4.5V16h15V4.5M12 16v4.5M8.5 20.5h7"/><path d="M10 7.6l4.4 2.6-4.4 2.6z" fill="currentColor"/>',
 note:'<path d="M5 6h14M5 10.5h14M5 15h9"/>',
 still:'<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
 full:'<path d="M13.5 10.5L20 4M15 4h5v5M10.5 13.5L4 20M9 20H4v-5"/>',
 panel:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>',
 more:'<circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/>',
 grip:'<circle cx="9" cy="6" r="1" fill="currentColor"/><circle cx="15" cy="6" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="18" r="1" fill="currentColor"/><circle cx="15" cy="18" r="1" fill="currentColor"/>',
 reset:'<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
 chev:'<path d="M6 9l6 6 6-6"/>'
};
// view settings from the HUD panel (a7.js) that drawing code reads: order numbers at the lines, animation speed
const HUDV={numbers:'auto',speed:1,hund:true,lane:48};
const showOrd=(many,isSel)=>HUDV.numbers==='always'?true:HUDV.numbers==='never'?false:(many||isSel);
const ic=(n,s=22)=>`<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${I[n]||''}</svg>`;
function icons(root=document){$$('[data-ic]:not([data-icd])',root).forEach(el=>{el.insertAdjacentHTML('afterbegin',ic(el.dataset.ic));el.dataset.icd='1'})}

// ---------- geometry
// the point before the first one (or after the last one), so that the curve ends in an even bow: continue the
// parabola through the three end points; with very uneven spacing keep the end point itself (no swinging out)
function endGhost(a,b,c){const r=dist(a,b)/(dist(b,c)||1);return r>.4&&r<2.5?[3*a[0]-3*b[0]+c[0],3*a[1]-3*b[1]+c[1]]:a}
function dense(pts){
 if(pts.length<3)return pts.map(p=>[p[0],p[1]]);
 const out=[],n=pts.length,g0=endGhost(pts[0],pts[1],pts[2]),g1=endGhost(pts[n-1],pts[n-2],pts[n-3]);
 for(let i=0;i<n-1;i++){
  const p0=i?pts[i-1]:g0,p1=pts[i],p2=pts[i+1],p3=i<n-2?pts[i+2]:g1;
  for(let s=0;s<8;s++){const t=s/8,t2=t*t,t3=t2*t;
   out.push([0,1].map(k=>.5*(2*p1[k]+(p2[k]-p0[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(3*p1[k]-p0[k]-3*p2[k]+p3[k])*t3)))}
 }
 out.push([pts[pts.length-1][0],pts[pts.length-1][1]]);
 return out;
}
const plen=d=>{let L=0;for(let i=1;i<d.length;i++)L+=dist(d[i],d[i-1]);return L};
function trimEnd(d,len){
 const o=d.map(p=>p.slice());let rem=len;
 while(o.length>1){const a=o[o.length-2],b=o[o.length-1],s=dist(a,b);
  if(s>rem){const f=(s-rem)/s;o[o.length-1]=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];return o}
  rem-=s;o.pop()}
 return o;
}
const trimStart=(d,len)=>trimEnd(d.slice().reverse(),len).reverse();
function walker(d){
 const cum=[0];for(let i=1;i<d.length;i++)cum.push(cum[i-1]+dist(d[i],d[i-1]));
 const L=cum[cum.length-1];
 return {L,at(s){s=Math.max(0,Math.min(s,L));if(d.length<2)return [d[0][0],d[0][1],1,0];let i=1;while(i<cum.length-1&&cum[i]<s)i++;
  const a=d[i-1],b=d[i],sl=(cum[i]-cum[i-1])||1,f=(s-cum[i-1])/sl;return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])/sl,(b[1]-a[1])/sl]}};
}
// piece of a polyline between two arc lengths
function sub(d,s0,s1){
 const w=walker(d),out=[w.at(s0).slice(0,2)];let c=0;
 for(let i=1;i<d.length;i++){c+=dist(d[i],d[i-1]);if(c>s0+1e-6&&c<s1-1e-6)out.push(d[i])}
 out.push(w.at(s1).slice(0,2));return out;
}
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
// the point of a path nearest to p: how far away, and how far along the path (arc length)
function along(d,p){let b={dd:Infinity,s:0},c=0;for(let i=1;i<d.length;i++){const a=d[i-1],q=d[i],dx=q[0]-a[0],dy=q[1]-a[1],L2=dx*dx+dy*dy,L=Math.sqrt(L2);
 const u=L2?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2)):0,dd=Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);if(dd<b.dd)b={dd,s:c+u*L};c+=L}return b}
function polyDist(p,pts){let m=Infinity;for(let i=0;i<pts.length-1;i++)m=Math.min(m,segDist(p,pts[i],pts[i+1]));return pts.length===1?dist(p,pts[0]):m}
function rdp(pts,eps){
 if(pts.length<3)return pts;
 let dm=0,ix=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const dd=segDist(pts[i],a,b);if(dd>dm){dm=dd;ix=i}}
 if(dm>eps){const l=rdp(pts.slice(0,ix+1),eps),r=rdp(pts.slice(ix),eps);return l.slice(0,-1).concat(r)}
 return [a,b];
}
// assisted bow: a stroke drawn in a bow becomes one gentle, even arc. The bulge is measured from the area between
// stroke and chord (wobble cancels out), capped at BOWMAX of the length; returns null when the stroke is meant straight
const BOWMAX=.2;
function bowOf(raw,min=3){
 const s=raw[0],e=raw[raw.length-1],c=dist(s,e);if(raw.length<3||c<4)return null;
 const ux=(e[0]-s[0])/c,uy=(e[1]-s[1])/c,w=walker(raw),N=40,U=[],D=[];
 for(let i=0;i<=N;i++){const q=w.at(w.L*i/N),dx=q[0]-s[0],dy=q[1]-s[1];U.push((dx*ux+dy*uy)/c);D.push(dy*ux-dx*uy)}
 let A=0,M=0;for(let i=0;i<N;i++){const a=(U[i+1]-U[i])*(D[i]+D[i+1])/2;A+=a;M+=a*(U[i]+U[i+1])/2}
 const h=1.5*A;if(Math.abs(h)<=Math.max(min,c*.07))return null;
 return {r:Math.sign(h)*Math.min(Math.abs(h)/c,BOWMAX),t:Math.max(.35,Math.min(.65,M/A))};
}
// the points of that arc between a and e: start, one point on the bow, end
function bowPts(a,e,b){if(!b)return [a,e];const c=dist(a,e)||1,ux=(e[0]-a[0])/c,uy=(e[1]-a[1])/c,h=b.r*c;
 return [a,[a[0]+(e[0]-a[0])*b.t-uy*h,a[1]+(e[1]-a[1])*b.t+ux*h],e]}
// a stroke clearly bent away from its chord (used to keep curved passes)
// arrows are straight by default; a stroke drawn as a curve keeps only its main bends and becomes a gentle curve
const P=d=>'M'+d.map(p=>R(p[0])+' '+R(p[1])).join('L');
const F2=n=>Math.round(n*100)/100;
const ease=u=>u<.5?2*u*u:1-((2-2*u)**2)/2;
const unease=v=>v<.5?Math.sqrt(v/2):1-Math.sqrt(2*(1-v))/2;

// ---------- symbols: one set of rules for drawing, editing, steps and animation
const PEOPLE=t=>!!t&&(t.t==='o'||t.t==='d'||t.t==='c');
const TRAD=t=>t.t==='b'?2.2:t.t==='k'?3.2:t.t==='s'?5.2:4.3;
const tokPos=t=>[num(t.x),num(t.y)];
const atTok=(p,t)=>!!t&&!!p&&dist(p,tokPos(t))<.6;
const GAP=.8,BOFF=[3.6,-3.6],BESIDE=9.2,PAUSE=300,CATCH=6;
// a ball held by a figure sits on a ring around her, on the side where the user let it go; BOFF is the standard side
// (where a ball is caught, or given with "Hat den Ball", there is no point to go by)
const BRING=Math.hypot(BOFF[0],BOFF[1]);
function ballSpot(h,p){const dx=p[0]-h.x,dy=p[1]-h.y,L=Math.hypot(dx,dy),u=L<.5?[BOFF[0]/BRING,BOFF[1]/BRING]:[dx/L,dy/L];return [R(h.x+u[0]*BRING),R(h.y+u[1]*BRING)]}
const LK=[['move','Laufweg'],['dribble','Dribbling'],['pass','Pass'],['screen','Block'],['handoff','Übergabe'],['shot','Wurf'],['free','Freihand']];
const LKN=Object.fromEntries(LK);
const ACT=new Set(['move','dribble','pass','screen','handoff','shot']);
const MOVERS=new Set(['move','dribble','screen']);
const RUNS=new Set(['move','dribble']);
const BALLK=new Set(['pass','handoff','shot']);
const BASKETS={half:[[75,15.75]],full:[[15.75,75],[264.25,75]]};
// imaginary lines for orientation, chosen for each step (frame.guides): dashed, under the figures, never in the way.
// The fixed ones in half-court units, mirrored onto both halves of the full court; the ball–basket line follows each ball
// and is dotted, so it never reads as the Korb-Korb-Linie when the ball is in the middle.
const GUIDES=[['kk','Korb-Korb-Linie'],['fw','Freiwurflinie verlängert'],['zl','Zonenlinien verlängert'],['bk','Ball-Korb-Linie']];
const GSEG={kk:[[[75,18],[75,140]]],fw:[[[0,58],[50.5,58]],[[99.5,58],[150,58]]],zl:[[[50.5,58],[50.5,140]],[[99.5,58],[99.5,140]]]};
const guidesOf=f=>Array.isArray(f&&f.guides)?GUIDES.map(g=>g[0]).filter(id=>f.guides.includes(id)):[];
function guideMarkup(c,f,pos){
 const ids=guidesOf(f);if(!ids.length)return '';
 const sides=c==='full'?[([x,y])=>[y,x],([x,y])=>[280-y,x]]:[p=>p],seg=(a,b)=>`M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}`;let d='',db='';
 for(const id of ids){
  if(id!=='bk'){for(const m of sides)for(const [a,b] of GSEG[id])d+=seg(m(a),m(b));continue}
  for(const t of Array.isArray(f.tokens)?f.tokens:[]){if(t.t!=='b')continue;
   const p=pos&&pos[t.id]||[num(t.x),num(t.y)];let k=BASKETS[c][0];for(const x of BASKETS[c])if(dist(x,p)<dist(k,p))k=x;
   const L=dist(p,k),rr=CM.rim[2];if(L>rr+.5)db+=seg(p,[k[0]+(p[0]-k[0])*rr/L,k[1]+(p[1]-k[1])*rr/L])}
 }
 return (d?`<path class="gl" d="${d}"/>`:'')+(db?`<path class="gl gb" d="${db}"/>`:'');
}
const ordOf=l=>Math.max(1,Math.min(99,Math.round(num(l.order,1))));
const cleanPts=l=>(Array.isArray(l&&l.pts)?l.pts:[]).filter(p=>Array.isArray(p)).map(p=>[num(p[0]),num(p[1])]);
const lastPt=a=>a[a.length-1];
// the path a symbol follows, before it is trimmed at figures
function rawPath(l,pts=cleanPts(l)){
 if(pts.length<2)return pts;
 const two=[pts[0],lastPt(pts)];
 if(l.k==='handoff'||l.k==='shot'||(l.k==='pass'&&!(l.curved&&pts.length>2)))return two;
 return pts.length>2?dense(pts):two;
}
// visible path: starts at the edge of `from`, ends before `to` or the rim; at least 4 units stay visible
function lineGeom(l,T,rad=TRAD){
 const pts=cleanPts(l);if(pts.length<2)return null;
 let d=rawPath(l,pts);const full=plen(d);if(full<.5)return null;
 if(l.k==='free')return {d,L:full,ft:null,tt:null};
 const ft=T&&l.from!=null?T.get(l.from)||null:null,tt=T&&l.to!=null?T.get(l.to)||null:null;
 // a hand-off that ends on the receiver's run (not at her) goes all the way to that spot on the run
 let a=ft&&atTok(pts[0],ft)?rad(ft)+GAP:0,b=tt&&(l.k!=='handoff'||atTok(lastPt(pts),tt))?rad(tt)+GAP:l.k==='shot'?2.6:0;
 const room=full-4;if(a+b>room){const k=Math.max(0,room)/(a+b);a*=k;b*=k}
 if(a>.01)d=trimStart(d,a);if(b>.01)d=trimEnd(d,b);
 return {d,L:plen(d),ft,tt};
}
function lineColor(l,ft){
 if(l.k==='free')return l.c==='d'?'var(--def)':l.c==='s'?'var(--ln)':'var(--free)';
 if(ft)return ft.t==='d'?'var(--def)':'var(--ln)';
 return l.c==='d'?'var(--def)':l.c==='f'?'var(--free)':'var(--ln)';
}
// a pass to the end of the receiver's own run, and that run
function leadPair(a,b){
 const p=a.k==='pass'?a:b.k==='pass'?b:null;if(!p)return false;const m=p===a?b:a;
 if(m===p||!RUNS.has(m.k)||p.to==null||m.from!==p.to)return false;
 const pe=lastPt(cleanPts(p)),me=lastPt(cleanPts(m));return !!pe&&!!me&&dist(pe,me)<1;
}
// order of a new action: after earlier actions of the same players, after a screen it uses
function autoOrder(prev,l,chain){
 let o=1;const A=new Set([l.from,l.to].filter(x=>x!=null)),lp=cleanPts(l);
 // a hand-off placed on the receiver's run (not at its start) happens during that run: it takes the run's number
 if(l.k==='handoff'&&l.to!=null&&lp.length>1){const e=lastPt(lp);
  for(const m of prev)if(m!==l&&m.k==='move'&&m.from===l.to&&dist(e,cleanPts(m)[0]||e)>.6&&along(rawPath(m),e).dd<.6)return ordOf(m)}
 for(const m of prev){
  if(m===l||!ACT.has(m.k))continue;const mo=ordOf(m);
  if(chain&&m.id===chain){o=Math.max(o,mo+1);continue}
  if((m.from!=null&&A.has(m.from))||(m.to!=null&&A.has(m.to))){o=Math.max(o,leadPair(l,m)?mo:mo+1);continue}
  if(m.k==='screen'&&RUNS.has(l.k)&&l.from!=null&&m.from!==l.from){const e=lastPt(cleanPts(m));if(e&&lp.length>1&&polyDist(e,lp.slice(1))<9)o=Math.max(o,mo+1)}
 }
 return Math.min(o,99);
}

// a step can carry a note (frame.note): plain text, not taken along into a new step
const NOTE_MAX=1000,stepNote=f=>f&&typeof f.note==='string'&&f.note.trim()?f.note.slice(0,NOTE_MAX):'';
// ---------- old data: fill in from/to/holder/order in memory, never written back
function normFrame(f){
 f=f&&typeof f==='object'?f:{};
 const toks=(Array.isArray(f.tokens)?f.tokens:[]).filter(t=>t&&typeof t==='object'&&t.id!=null)
  .map(t=>({...t,id:String(t.id),t:typeof t.t==='string'&&t.t.length===1&&'odbkcs'.includes(t.t)?t.t:'o',x:num(t.x),y:num(t.y)})).map(t=>{if(t.t==='s')t.n=clockSec(t.n);if('col' in t&&!pCol(t))delete t.col;if(typeof t.a==='number'&&isFinite(t.a))t.a=Math.round(t.a*10)/10;else delete t.a;return t});
 for(const t of toks)if(t.z!=='f'&&t.z!=='b')delete t.z;
 const T=new Map(toks.map(t=>[t.id,t]));
 const nearP=(p,r,ex)=>{let best=null,bd=r;for(const t of toks)if(PEOPLE(t)&&t.id!==ex){const dd=dist(tokPos(t),p);if(dd<=bd){bd=dd;best=t}}return best};
 for(const b of toks)if(b.t==='b'){
  if(b.holder===undefined){const p=nearP(tokPos(b),7.5);b.holder=p?p.id:null}
  else if(!PEOPLE(T.get(b.holder)))b.holder=null;
 }
 const lines=(Array.isArray(f.lines)?f.lines:[]).filter(l=>l&&typeof l==='object')
  .map(l=>({...l,id:String(l.id??'l'+uid()),k:LKN[l.k]?l.k:'move',pts:cleanPts(l)})).filter(l=>l.pts.length>1);
 for(const l of lines){if(l.z!=='f'&&l.z!=='b')delete l.z;if(l.steal!==true||l.k!=='move')delete l.steal}
 const legacy=new Set(lines.filter(l=>!('order' in l)));
 for(const l of lines){
  if(!legacy.has(l)){l.order=ordOf(l);if(l.from!=null&&!PEOPLE(T.get(l.from)))delete l.from;if(l.to!=null&&!PEOPLE(T.get(l.to)))delete l.to;continue}
  if(l.k==='free')continue;
  let s=nearP(l.pts[0],6);
  if(!s&&BALLK.has(l.k)){const b=toks.find(x=>x.t==='b'&&x.holder&&dist(tokPos(x),l.pts[0])<6);if(b)s=T.get(b.holder)}
  if(s){l.from=s.id;l.pts[0]=tokPos(s)}
 }
 // old passes: receiver is the player nearest to the end, counted where she stands after her own run
 for(const l of legacy){
  if(l.k!=='pass')continue;
  const e=lastPt(l.pts);let best=null,bd=9,lead=null;
  for(const t of toks){if(!PEOPLE(t)||t.id===l.from)continue;
   const run=lines.find(m=>RUNS.has(m.k)&&m.from===t.id),p=run?lastPt(run.pts):tokPos(t),dd=dist(p,e);
   if(dd<=bd){bd=dd;best=t;lead=run?p:null}}
  if(best){l.to=best.id;l.pts[l.pts.length-1]=(lead||tokPos(best)).slice()}
 }
 const prev=[];for(const l of lines){if(legacy.has(l))l.order=autoOrder(prev,l);prev.push(l)}
 if('guides' in f){const g=guidesOf(f);if(g.length)f.guides=g;else delete f.guides}
 if('note' in f){const n=stepNote(f);if(n)f.note=n;else delete f.note}
 f.tokens=toks;f.lines=lines;return f;
}
const NC=new WeakMap();
function normDiagram(dg){
 if(!dg||typeof dg!=='object')return {court:'half',frames:[normFrame({})]};
 let r=NC.get(dg);if(r)return r;
 const fs=Array.isArray(dg.frames)&&dg.frames.length?dg.frames:[{}];
 r={court:dg.court==='full'?'full':'half',frames:fs.map(f=>normFrame(clone(f&&typeof f==='object'?f:{})))};
 NC.set(dg,r);return r;
}

// ---------- drawing
// floor markings of one half court (FIBA), in board units: the one source for the board drawing and for finding the court in videos
const CM={w:150,h:140,lane:[50.5,99.5,58],ftc:[75,58,18],three:{x:[9,141],y:29.9,c:[75,15.75],r:67.5},nc:{x:[62.5,87.5],y:12,c:[75,15.75],r:12.5},hash:[17.5,27.5,36.5,45.5],cc:[75,140,18],board:[66,84,12],rim:[75,15.75,2.25]};
const MARKS=(({lane:[l0,l1,ly],ftc:[fx,fy,fr],three:t,nc,hash,board:[b0,b1,by],rim:[rx,ry,rr]})=>
 `<path d="M${t.x[0]} 0V${t.y}A${t.r} ${t.r} 0 0 0 ${t.x[1]} ${t.y}V0Z" class="t3"/><rect x="${l0}" y="0" width="${l1-l0}" height="${ly}" class="pt"/><path d="M${fx-fr} ${fy}A${fr} ${fr} 0 0 0 ${fx+fr} ${fy}"/><path d="M${fx-fr} ${fy}A${fr} ${fr} 0 0 1 ${fx+fr} ${fy}" stroke-dasharray="2 1.6"/>`
 +`<path d="M${t.x[0]} 0V${t.y}A${t.r} ${t.r} 0 0 0 ${t.x[1]} ${t.y}V0"/><path d="M${nc.x[0]} ${nc.y}V${nc.c[1]}A${nc.r} ${nc.r} 0 0 0 ${nc.x[1]} ${nc.c[1]}V${nc.y}"/>`
 +hash.map(y=>`<path d="M${l0} ${y}h-1.6M${l1} ${y}h1.6"/>`).join('')+`<path d="M${b0} ${by}H${b1}M${rx} ${by}v1.5" class="bb"/><circle cx="${rx}" cy="${ry}" r="${rr}" class="rim"/>`)(CM);
// the floor lines as polylines (half court units), each with its name and direction: 'l' along the sidelines, 'q' across, 'a' arcs
function courtLines(step=2){
 const {w,h,lane:[l0,l1,ly],ftc,three:t,nc,cc}=CM,out=[];
 const seg=(id,f,a,b)=>out.push({id,f,pts:[a,b]});
 const arc=(id,c,r,a0,a1)=>{const n=Math.max(4,Math.ceil(Math.abs(a1-a0)*r/step)),pts=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)])}out.push({id,f:'a',pts})};
 seg('grundlinie','q',[0,0],[w,0]);seg('mittellinie','q',[0,h],[w,h]);seg('freiwurflinie','q',[l0,ly],[l1,ly]);
 seg('seitenlinie-links','l',[0,0],[0,h]);seg('seitenlinie-rechts','l',[w,0],[w,h]);seg('zone-links','l',[l0,0],[l0,ly]);seg('zone-rechts','l',[l1,0],[l1,ly]);
 seg('dreier-links','l',[t.x[0],0],[t.x[0],t.y]);seg('dreier-rechts','l',[t.x[1],0],[t.x[1],t.y]);
 const a3=Math.atan2(t.y-t.c[1],t.x[0]-t.c[0]);arc('dreier-bogen',t.c,t.r,Math.PI-a3,a3);
 arc('freiwurfkreis',ftc,ftc[2],0,2*Math.PI);arc('no-charge',nc.c,nc.r,0,Math.PI);arc('mittelkreis',[cc[0],cc[1]],cc[2],Math.PI,2*Math.PI);
 return out;
}
// named points of the floor that can be found in a picture (for calibrating by hand)
const COURT_PTS=[['Zone links an der Grundlinie',[50.5,0]],['Zone rechts an der Grundlinie',[99.5,0]],['Freiwurflinie links',[50.5,58]],['Freiwurflinie rechts',[99.5,58]],
 ['Ecke links (Grund- und Seitenlinie)',[0,0]],['Ecke rechts (Grund- und Seitenlinie)',[150,0]],['Dreierlinie links an der Grundlinie',[9,0]],['Dreierlinie rechts an der Grundlinie',[141,0]],
 ['Dreierlinie links, Beginn des Bogens',[9,29.9]],['Dreierlinie rechts, Beginn des Bogens',[141,29.9]],['Freiwurfkreis links an der Freiwurflinie',[57,58]],['Freiwurfkreis rechts an der Freiwurflinie',[93,58]],
 ['Dreierlinie Mitte (Scheitel)',[75,83.25]],['Freiwurfkreis hinten',[75,76]],['Mittellinie links',[0,140]],['Mittellinie rechts',[150,140]],['Mittelkreis links',[57,140]],['Mittelkreis rechts',[93,140]],['Mittelkreis vorne',[75,122]]];
const courtCache={};
function courtMarkup(c){
 if(courtCache[c])return courtCache[c];
 const {w,h}=COURT[c];
 const m=c==='half'
  ?`${MARKS}<path d="M57 140A18 18 0 0 1 93 140Z" class="pt"/><rect width="150" height="140"/>`
  :`<g transform="matrix(0 1 1 0 0 0)">${MARKS}</g><g transform="matrix(0 1 -1 0 280 0)">${MARKS}</g><circle cx="140" cy="75" r="18" class="pt"/><path d="M140 0V150"/><rect width="280" height="150"/>`;
 return courtCache[c]=`<rect x="-8" y="-8" width="${w+16}" height="${h+16}" class="oob"/><rect width="${w}" height="${h}" class="fl"/><rect width="${w}" height="${h}" fill="url(#pk-${c})"/><g class="mk">${m}</g>`;
}
const rot=(p,a,inner)=>`<g transform="translate(${R(p[0])} ${R(p[1])}) rotate(${R(a*180/Math.PI)})">${inner}</g>`;
// direction of the last part of the curve, measured from 3 units before the tip
function endAngle(w,L){const t=w.at(L),q=w.at(Math.max(0,L-Math.min(3,L*.5)));return Math.atan2(t[1]-q[1],t[0]-q[0])}
function head(w,L,h,wf=.433){return rot(w.at(L),endAngle(w,L),`<path class="ah" d="M0 0L${F2(-h)} ${F2(-h*wf)}L${F2(-h)} ${F2(h*wf)}Z"/>`)}
// no arrow head: the handoff has its own mark (two bars across the line)
const NOHEAD=new Set(['handoff']);
// the shot: two lines further apart and a wider head, so that it reads as a double arrow
const SHOT_O=.9,SHOT_H=1.15,SHOT_W=.62;
// zigzag with a whole number of waves; short dribbles get shorter, flatter waves
// the points of the zigzag (s: size factor; the board uses 1, the video floor larger)
function zigPts(d,L,h,s=1){
 const w=walker(d),end=L-h*.8,straight=Math.max(h+.3*s,Math.min(h+2.5*s,L/3)),Lz=L-straight;
 if(Lz<s)return trimEnd(d,h*.8);
 const short=L<8*s,amp=(short?.8:1.3)*s,lmin=(short?1:1.6)*s;
 let n=Math.max(2,Math.round(Lz/(1.9*s)));while(n>2&&Lz/n<lmin)n--;
 const lam=Lz/n,pts=[d[0]];
 for(let j=0;j<2*n;j++){const [x,y,ux,uy]=w.at((j+.5)*lam/2),o=(j%2?-1:1)*amp;pts.push([x-uy*o,y+ux*o])}
 return pts.concat(sub(d,Lz,end));
}
// on the board a dribble is a soft wave with a whole number of swings, straight at both ends; a short one keeps the
// zigzag. (The video floor draws its bands from zigPts.)
function waveBody(d,L,h){
 if(L<9)return P(zigPts(d,L,h));
 const w=walker(d),end=L-h*.8,z=end-1.2,n=Math.max(1,Math.round(z/2.7)),N=n*12,pts=[];
 for(let i=0;i<=N;i++){const s=z*i/N,[x,y,ux,uy]=w.at(s),o=Math.sin(i/12*2*Math.PI)*1.15*Math.min(1,s/1.2,(z-s)/1.2);pts.push([x-uy*o,y+ux*o])}
 return P(pts.concat(sub(d,z,end)));
}
// a screen faces its target, else the nearest opponent at its end, else it stands across the line
function screenAngle(g,T,w){
 const tip=w.at(g.L);let tg=g.tt;
 if(!tg&&T){const opp=g.ft&&g.ft.t==='d'?'o':'d';let bd=6;for(const t of T.values())if(t.t===opp){const dd=dist(tokPos(t),tip);if(dd<bd){bd=dd;tg=t}}}
 return tg&&dist(tokPos(tg),tip)>.5?Math.atan2(num(tg.y)-tip[1],num(tg.x)-tip[0]):endAngle(w,g.L);
}
function lineMarkup(l,sel,T,alpha){
 const g=lineGeom(l,T);if(!g)return '';
 const {d,L}=g,w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3,L*.3);let body;
 if(l.zone)body=`<path d="${P(d)}Z" class="zn"/>`;
 else if(k==='free')body=`<path d="${P(d)}"/>`;
 else if(k==='screen')body=`<path d="${P(d)}"/>${rot(w.at(L),screenAngle(g,T,w),'<path class="bar" d="M0 -3V3"/>')}`;
 else if(k==='dribble')body=`<path d="${waveBody(d,L,h)}"/>${head(w,L,h)}`;
 else if(k==='shot'){const hs=h*SHOT_H,s=d[0],e=w.at(L-hs*.8),ux=e[2],uy=e[3],o=SHOT_O;
  body=`<path d="M${R(s[0]-uy*o)} ${R(s[1]+ux*o)}L${R(e[0]-uy*o)} ${R(e[1]+ux*o)}M${R(s[0]+uy*o)} ${R(s[1]-ux*o)}L${R(e[0]+uy*o)} ${R(e[1]-ux*o)}"/>${head(w,L,hs,SHOT_W)}`}
 else{const nh=NOHEAD.has(k);body=`<path d="${P(nh?d:trimEnd(d,h*.8))}"${k==='pass'?' class="ps"':''}/>`;
  if(k==='handoff')body+=rot(w.at(L/2),endAngle(w,L),'<path d="M-1 -2.6V2.6M1 -2.6V2.6"/>');
  if(!nh)body+=head(w,L,h)}
 const st=`color:${lineColor(l,g.ft)}${alpha!=null&&alpha<1?`;opacity:${alpha.toFixed(2)}`:''}`;
 return `<g class="ln" data-ln="${esc(l.id)}" style="${st}">${sel?`<path d="${P(d)}" class="halo"/>`:''}${body}<path d="${P(d)}" class="hit"/></g>`;
}
// ---------- the same symbols as shapes on the floor (board units), for the video: every body is a band of
// width 0.7·s and every head a triangle, so that the camera's perspective makes them narrower further away
function ribbon(d,hw){
 const q=[];for(const p of d)if(!q.length||dist(p,lastPt(q))>1e-6)q.push(p);const n=q.length;if(n<2)return [];
 const A=[],Bs=[];
 for(let i=0;i<n;i++){
  let tx=0,ty=0;const seg=j=>{const dx=q[j+1][0]-q[j][0],dy=q[j+1][1]-q[j][1],l=Math.hypot(dx,dy)||1;return [dx/l,dy/l]};
  if(i>0){const t=seg(i-1);tx+=t[0];ty+=t[1]}if(i<n-1){const t=seg(i);tx+=t[0];ty+=t[1]}
  const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;let m=1;
  if(i>0&&i<n-1){const t=seg(i);m=Math.min(2,1/Math.max(.5,tx*t[0]+ty*t[1]))}
  const ox=-ty*hw*m,oy=tx*hw*m;A.push([q[i][0]+ox,q[i][1]+oy]);Bs.push([q[i][0]-ox,q[i][1]-oy])}
 return A.concat(Bs.reverse());
}
// a shape drawn in its own frame (x along dir, y across) placed at p
const placed=(p,a,pts)=>{const c=Math.cos(a),s=Math.sin(a);return pts.map(([x,y])=>[p[0]+x*c-y*s,p[1]+x*s+y*c])};
function headTri(w,L,h,wf=.433){return placed(w.at(L),endAngle(w,L),[[0,0],[-h,-h*wf],[-h,h*wf]])}
// frac < 1: only the first part of the symbol (drawing itself on); rad: room kept free around figures
function lineShapes(l,T,s=1,frac=1,rad=TRAD){
 const g=lineGeom(l,T,rad);if(!g)return null;
 let {d,L}=g;const full=L,polys=[],hw=.35*s,out={polys,d:g.d,L:full,ft:g.ft,zone:!!l.zone};
 if(l.zone){if(d.length>2)polys.push(d.map(p=>p.slice()));return out}
 if(frac<1){if(frac<=0)return out;d=sub(d,0,L*frac);L=plen(d);if(L<.3)return out}
 const w=walker(d),k=LKN[l.k]?l.k:'move',h=Math.min(3*s,L*.3),rib=(p,r=hw)=>{const b=ribbon(p,r);if(b.length>2)polys.push(b)};
 if(k==='free')rib(d);
 else if(k==='screen'){rib(d);if(frac>=1)polys.push(placed(w.at(L),screenAngle(g,T,w),[[-.55*s,-3*s],[.55*s,-3*s],[.55*s,3*s],[-.55*s,3*s]]))}
 else if(k==='dribble'){rib(zigPts(d,L,h,s));polys.push(headTri(w,L,h))}
 else if(k==='shot'){const hs=h*SHOT_H,a=d[0],e=w.at(L-hs*.8),o=SHOT_O*s;for(const sg of [1,-1])rib([[a[0]-e[3]*o*sg,a[1]+e[2]*o*sg],[e[0]-e[3]*o*sg,e[1]+e[2]*o*sg]],hw*.8);polys.push(headTri(w,L,hs,SHOT_W))}
 else{const nh=NOHEAD.has(k),body=nh?d:trimEnd(d,h*.8);
  if(k==='pass'){const bl=plen(body),da=2.2*s,ga=1.6*s;for(let x=0;x<bl;x+=da+ga)rib(sub(body,x,Math.min(bl,x+da)))}
  else rib(body);
  if(k==='handoff'){const m=w.at(L/2),a=endAngle(w,L);for(const x of [-s,s])rib(placed(m,a,[[x,-2.6*s],[x,2.6*s]]),hw*.8)}
  if(!nh)polys.push(headTri(w,L,h))}
 return out;
}
// facing: degrees, 0 looks right, 90 looks down (SVG). Only a number is kept.
const normA=x=>{x=((x%360)+360)%360;return x>180?x-360:x};
const hasFace=t=>typeof t.a==='number'&&isFinite(t.a);
// the arrow the user turns a figure with: sits outside the rim, points where the figure looks
const rotHandle=a=>`<g class="rh" data-rot="1" transform="rotate(${R(a)})"><path d="M6 0H11" class="rhh"/><path d="M6.6 0H11" class="rhs"/><path d="M10.6-2.6L15 0L10.6 2.6Z" class="rha"/></g>`;
const faceWedge=a=>`<path class="fc" d="M4.9 0L6.7-1.8V1.8Z" transform="rotate(${R(a)})"/>`;
// a player can have a colour of her own, for example the one of her jersey (token.col). Only these names are kept; the
// colours themselves are in the stylesheet (.pc-*), one for light and one for dark courts.
const PCOL={r:'Rot',b:'Blau',g:'Grün',t:'Türkis',v:'Violett',y:'Gelb',w:'Weiß',s:'Schwarz'};
const pCol=t=>(t.t==='o'||t.t==='d')&&typeof t.col==='string'&&Object.hasOwn(PCOL,t.col)?t.col:'';
const TNAME={o:'Angreifer:in',d:'Verteidiger:in',b:'Ball',k:'Hütchen',c:'Trainer:in',s:'Shotclock'};
// a defender: a crescent whose back looks at the basket, with a small disc for the number in its hollow.
// rot: degrees; 0 is the back up, as in the half court below the basket.
const CRES='M-7.6 2.7Q0 -11.6 7.6 2.7Q0 -6.9 -7.6 2.7Z';
// the round body of a figure: a soft shadow, the disc and the light on it (gradients tk-* in body.html)
const disc=r=>`<circle r="${F2(r+1.3)}" cy=".8" class="shd"/><circle r="${r}" class="bd"/><circle r="${r}" class="gw"/>`;
// digits as on the scoreboard, seven bars in a box of 60 by 100: the timer of the training (a6) and the shot clock
const SEG7=(()=>{const H=y=>`M6.8 ${y}l5.5-5.5h35.4l5.5 5.5-5.5 5.5H12.3z`,V=(x,y)=>`M${x} ${y+1.3}l5.5 5.5v30.9l-5.5 5.5-5.5-5.5V${y+6.8}z`;
 return [H(5.5),V(54.5,5.5),V(54.5,50),H(94.5),V(5.5,50),V(5.5,5.5),H(50)]})(); // a top, b, c, d bottom, e, f, g middle
const SEG7ON=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
// the shot clock: whole seconds from 0 to 24. Each digit is a faint 8 with the lit bars on top; drawn as paths, so it needs
// no font and looks the same in every picture.
const clockSec=n=>{const v=parseInt(n,10);return isFinite(v)?Math.max(0,Math.min(24,v)):24};
function clockMarkup(n){
 const s=String(clockSec(n)).padStart(2,' ');
 const dig=(c,x)=>`<g transform="translate(${x} -3.5) scale(.07) skewX(-6) translate(5)"><path class="sg" d="${SEG7.join('')}"/>${c===' '?'':`<path class="sl" d="${[...SEG7ON[+c]].map(i=>SEG7['abcdefg'.indexOf(i)]).join('')}"/>`}</g>`;
 const box='x="-6.6" y="-4.9" width="13.2" height="9.8" rx="2.2"';
 return `${[.4,.8,1.2].map(d=>`<rect x="${F2(-6.6-d)}" y="${F2(-4.1-d)}" width="${F2(13.2+2*d)}" height="${F2(9.8+2*d)}" rx="${F2(2.2+d)}" class="shd"/>`).join('')}<rect ${box} class="bd"/><rect ${box} class="gw"/>${dig(s[0],-4.75)}${dig(s[1],.3)}`;
}
function tokenMarkup(t,sel,rot=0,o={}){
 const ty=typeof t.t==='string'&&t.t.length===1&&'odbkcs'.includes(t.t)?t.t:'o';
 const pc=pCol(t),a=`class="tk ${ty}${pc?' pc pc-'+pc:''}${sel?' on':''}" data-tk="${esc(t.id)}" transform="translate(${R(t.x)} ${R(t.y)})"`;
 if(ty==='b')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${sel?'<circle r="4.2" class="ring"/>':''}<circle r="2.2" class="bl"/><circle r="2.2" class="lt"/><path d="M-2.2 0H2.2M0-2.2V2.2M-1.5-1.6Q-.4 0-1.5 1.6M1.5-1.6Q.4 0 1.5 1.6" class="sm"/></g></g>`;
 if(ty==='k')return `<g ${a}><g class="tki"><circle r="5" class="hc"/>${sel?'<circle r="4.6" class="ring"/>':''}<path d="M0-3.2L2.7 2.4H-2.7Z" class="cn"/><path d="M-1.2-.4H1.2" class="cs"/><rect x="-3.4" y="2.2" width="6.8" height="1" rx=".3" class="cn"/></g></g>`;
 if(ty==='s')return `<g ${a}><g class="tki${clockSec(t.n)?'':' zero'}"><rect x="-7.4" y="-6" width="14.8" height="12" class="hc"/>${sel?'<rect x="-8.1" y="-6.4" width="16.2" height="12.8" rx="3.6" class="ring"/>':''}${clockMarkup(t.n)}</g></g>`;
 const lab=String(t.n??'').slice(0,3);
 if(ty==='d'){const fs=lab.length>2?2.7:lab.length>1?3.4:4;
  return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${sel?'<circle r="9" class="ring"/>':''}<g class="crw" transform="rotate(${R(rot)})"><path class="ce" d="${CRES}"/><path class="cr" d="${CRES}"/></g>${disc(3.2)}<text y="${F2(fs*.36)}" font-size="${fs}">${esc(lab)}</text></g>${o.handle?rotHandle(o.face):''}</g>`}
 return `<g ${a}><g class="tki"><circle r="6.5" class="hc"/>${sel?'<circle r="6.3" class="ring"/>':''}${disc(4.3)}${o.wedge?faceWedge(o.face):''}<text y="${lab.length>1?1.35:1.7}" font-size="${lab.length>1?3.7:4.8}">${esc(lab)}</text></g>${o.handle?rotHandle(o.face):''}</g>`;
}
// small numbers for the order of actions (only where the order is not all the same)
function badgeMarkup(fr,T,sel){
 const acts=(fr.lines||[]).filter(l=>ACT.has(l.k)),many=new Set(acts.map(ordOf)).size>1;let s='';
 for(const l of acts){if(!showOrd(many,l.id===sel))continue;const g=lineGeom(l,T);if(!g||g.L<2)continue;
  const [x,y,ux,uy]=walker(g.d).at(g.L*.45);
  s+=`<g class="ob" transform="translate(${R(x-uy*2.9)} ${R(y+ux*2.9)})"><circle r="2.1"/><text y="1.1">${ordOf(l)}</text></g>`}
 return s;
}
const ORDER={s:0,k:0,c:1,d:2,o:3,b:4};
// the back of a defender's crescent looks at the nearest basket (without a court it points up)
function defRot(c,p){const K=BASKETS[c];if(!K)return 0;let k=K[0];for(const x of K)if(dist(x,p)<dist(k,p))k=x;
 const a=Math.atan2(k[1]-p[1],k[0]-p[0])*180/Math.PI+90;return a>180?a-360:a}
// where a figure looks: the saved angle, else defenders look away from the nearest basket, attackers at it
function faceOf(t,c,p){if(hasFace(t))return normA(t.a);
 if(!c||!BASKETS[c])return t.t==='d'?90:-90;
 const r=defRot(c,p)-90;return t.t==='d'?normA(r+180):normA(r)}
// a defender who was not turned by hand looks along her run (Laufweg, dribble): on the still picture where the arrow sets
// out, while playing along the path. dirAt: the direction of a path at s, over a short piece of it so that bends are soft
const dirAt=(w,s)=>{const a=w.at(Math.max(0,Math.min(s-2,w.L-4))),b=w.at(Math.min(w.L,Math.max(s+2,4)));return Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI};
function runFace(f,t){
 if(!t||t.t!=='d'||hasFace(t))return null;let best=null;
 for(const l of f&&Array.isArray(f.lines)?f.lines:[])if(RUNS.has(l.k)&&l.from===t.id&&(!best||ordOf(l)<ordOf(best))&&cleanPts(l).length>1)best=l;
 if(!best)return null;const w=walker(rawPath(best));return w.L<.3?null:dirAt(w,0)}
// from angle a to b the short way, u 0 to 1
const turnA=(a,b,u)=>normA(a+normA(b-a)*u);
// the layer of a figure or a line: 'b' (back) or 'f' (front). Without a choice, lines are in the back and figures in the
// front: lines run under the figures. Drawn from bottom to top: figures in the back, lines in the back, figures in the
// front, lines in the front (zRank 0 to 3). Only a choice that differs from the usual one is kept in the data (z).
const layerOf=(o,line)=>o&&(o.z==='f'||o.z==='b')?o.z:line?'b':'f';
const zRank=(o,line)=>(layerOf(o,line)==='f'?2:0)+(line?1:0);
// p: where the figure is while playing: x, y, her angle on a run, and at the end of a step how far she has turned to the
// angle of the next step (without one: the usual look)
function tokMk(t,u,p,o,f){
 if(t.t==='s'&&p&&p[5]!=null)u={...u,n:p[5]};
 if(t.t!=='d'&&t.t!=='o')return tokenMarkup(u,o.sel===t.id);
 const own=faceOf(t,o.court,[num(u.x),num(u.y)]),run=p?p[2]:runFace(f,t);let fa=run==null?own:run;
 if(p&&p[3])fa=turnA(fa,p[4]==null?faceOf({t:t.t},o.court,[num(u.x),num(u.y)]):p[4],p[3]);
 return tokenMarkup(u,o.sel===t.id,t.t==='d'?normA(fa-90):0,{face:fa,wedge:t.t==='o'&&hasFace(t),handle:!!o.handle&&!p})}
function layerMarkup(fr,o={}){
 const toks=Array.isArray(fr.tokens)?fr.tokens:[],T=new Map(toks.map(t=>[t.id,t])),al=o.alpha||{},g=[[],[],[],[]];
 for(const l of Array.isArray(fr.lines)?fr.lines:[])g[zRank(l,true)].push(lineMarkup(l,o.sel===l.id,T,al[l.id]));
 for(const t of [...toks].sort((a,b)=>(ORDER[a.t]??0)-(ORDER[b.t]??0))){const p=o.pos&&o.pos[t.id];const u=p?{...t,x:p[0],y:p[1]}:t;g[zRank(t,false)].push(tokMk(t,u,p,o,fr))}
 const [fb,lb,ff,lf]=g.map(a=>a.join(''));
 // the usual picture is two groups: the lines, then the figures; a group is added only where something was moved there
 return `${o.court?guideMarkup(o.court,fr,o.pos):''}${fb?`<g>${fb}</g>`:''}<g>${lb}</g><g>${ff}</g>${lf?`<g>${lf}</g>`:''}${o.badges?`<g class="obs">${badgeMarkup(fr,T,o.sel)}</g>`:''}`;
}
function diagramSVG(dg,fi=0,small=false){
 const n=normDiagram(dg),f=n.frames[fi]||n.frames[0];
 return `<svg class="dg${small?' sm':''}" viewBox="${vb(n.court)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${courtMarkup(n.court)}${layerMarkup(f,{court:n.court})}</svg>`;
}
// example points of each kind of line, in a 34×14 box: the legend and the tool icons draw the same lines
const LEX={move:[[3,9.5],[17,5],[31,6.5]],dribble:[[3,7],[31,7]],pass:[[3,7],[31,7]],screen:[[3,7],[27,7]],handoff:[[3,7],[31,7]],shot:[[3,7],[33,7]],free:[[3,9],[12,4],[21,9],[31,5]]};
// a tool's icon: the line tools show the line they draw, in the button's colour; the others their symbol.
// The icon draws the legend's line at half length (box 17×7): fewer, larger waves and a clear arrow head at button size.
function toolIcon(id,size){
 if(!LKN[id]||!LEX[id])return ic(id,size);
 const m=lineMarkup({id:'ti-'+id,k:id,c:'o',pts:LEX[id].map(([x,y])=>[x/2,y/2]),order:1},false,null).replace(/ data-ln="[^"]*"/,'').replace(/ style="[^"]*"/,'').replace(/<path d="[^"]*" class="hit"\/>/,'');
 return `<svg class="ti" viewBox="0 0 17 7" aria-hidden="true">${m}</svg>`;
}
function legendHTML(){
 const lines=LK.map(([k,n])=>`<li><svg viewBox="0 0 34 14" class="dg" aria-hidden="true">${lineMarkup({id:'lg-'+k,k,c:k==='free'?'f':'o',pts:LEX[k],order:1},false,null)}</svg>${n.replace('ungs','ungs\u00ad')}</li>`).join('');
 const toks=[['o','1','Angriff'],['d','X1','Verteidigung'],['c','T','Trainer:in'],['b','','Ball'],['k','','Hütchen'],['s','24','Shotclock']].map(([t,n,name])=>`<li><svg viewBox="-8 -8 16 16" class="dg tok" aria-hidden="true">${tokenMarkup({id:'lg-'+t,t,n,x:0,y:0})}</svg>${name}</li>`).join('');
 return `<ul class="leg">${lines}</ul><ul class="leg">${toks}</ul><p class="info">Liegt der Ball an einer Figur, hat sie den Ball. Zahlen an den Linien zeigen die Reihenfolge im Ablauf, gleiche Zahlen laufen gleichzeitig.</p>`;
}

// where a pass comes closest to a run: how far apart (dd), how far along the run (s) and along the pass (u, 0 to 1).
// pos(u) gives the pass at u; the pass is sampled about every half unit
function crossAt(run,pos,L){const n=Math.max(16,Math.min(400,Math.ceil(L*2)));let b={dd:Infinity,s:0,u:0};
 for(let i=0;i<=n;i++){const u=i/n,a=along(run,pos(u));if(a.dd<b.dd-1e-9)b={dd:a.dd,s:a.s,u}}return b}
// a defender's run (Laufweg) that goes through a pass of the same step: the pass it crosses, else null. Only then can
// the run be a steal (Steal: ja); the ball then goes to the defender where she meets it, see simulate
function stealPass(f,l){
 if(!l||l.k!=='move'||!f)return null;const p=(f.tokens||[]).find(t=>t.id===l.from);if(!p||p.t!=='d')return null;
 const d=rawPath(l);if(d.length<2)return null;let best=null;
 for(const m of f.lines||[]){if(m.k!=='pass'||m===l)continue;const e=rawPath(m);if(e.length<2)continue;const w=walker(e);
  const c=crossAt(d,u=>w.at(u*w.L),w.L);if(c.dd<=CATCH&&(!best||c.dd<best.dd))best={m,dd:c.dd}}
 return best&&best.m;
}
// ---------- engine: what happens in one step, used for "Neuer Schritt" and for the animation
function simulate(f){
 const toks=f.tokens||[],T=new Map(toks.map(t=>[t.id,t])),cur={},trk={},BT={},hold={};
 for(const t of toks){cur[t.id]=tokPos(t);trk[t.id]={p0:tokPos(t),segs:[]}}
 const balls=toks.filter(t=>t.t==='b');
 for(const b of balls){const h=PEOPLE(T.get(b.holder))?b.holder:null;hold[b.id]=h;
  BT[b.id]=[h?{t0:0,h,off:[cur[b.id][0]-cur[h][0],cur[b.id][1]-cur[h][1]]}:{t0:0,p:cur[b.id]}]}
 const at=(id,t)=>{const r=trk[id];let p=r.p0;for(const s of r.segs){if(t<s.t0)break;
   if(t<s.t1){const u=ease((t-s.t0)/(s.t1-s.t0));if(s.w){const q=s.w.at(u*s.w.L);return [q[0]+s.o0[0]*(1-u),q[1]+s.o0[1]*(1-u)]}
    return [s.a[0]+(s.b[0]-s.a[0])*u,s.a[1]+(s.b[1]-s.a[1])*u]}
   p=s.e}return p};
 const ballAt=(id,t)=>{let x=BT[id][0];for(const y of BT[id]){if(y.t0<=t)x=y;else break}
  if(x.fly){const u=Math.min(1,Math.max(0,(t-x.t0)/(x.t1-x.t0))),q=x.w.at(u*x.w.L);return [q[0]+x.o0[0]*(1-u)+x.o1[0]*u,q[1]+x.o0[1]*(1-u)+x.o1[1]*u]}
  if(x.h){const q=at(x.h,t);return [q[0]+x.off[0],q[1]+x.off[1]]}return x.p};
 // where a defender looks at time t, if she runs in this step and was not turned by hand; a second run turns her softly
 const faceAt=(x,t)=>{if(x.t!=='d'||hasFace(x))return null;let a=null;
  for(const s of trk[x.id].segs){if(!RUNS.has(s.k)||!s.w)continue;if(a!=null&&t<s.t0)break;
   const d=dirAt(s.w,s.w.L*ease(Math.min(1,Math.max(0,(t-s.t0)/(s.t1-s.t0)))));a=a==null?d:turnA(a,d,Math.min(1,(t-s.t0)/200))}
  return a};
 const lastEnd=id=>{const s=trk[id].segs;return s.length?s[s.length-1].t1:0};
 const lines=(f.lines||[]).filter(l=>ACT.has(l.k)&&cleanPts(l).length>1);
 const orders=[...new Set(lines.map(ordOf))].sort((a,b)=>a-b),groups=[];let t=0;
 for(const o of orders){
  const G=lines.filter(l=>ordOf(l)===o),t0=t;let end=t0;
  // runs, dribbles and screens: along the drawn path; with a target, stop beside it
  for(const l of G){if(!MOVERS.has(l.k))continue;const p=T.get(l.from);if(!PEOPLE(p))continue;
   let d=rawPath(l);if(l.to!=null&&PEOPLE(T.get(l.to)))d=trimEnd(d,Math.min(BESIDE,plen(d)-.5));
   const w=walker(d);if(w.L<.3)continue;
   const s0=Math.max(t0,lastEnd(p.id)),dt=Math.max(800,Math.min(1300,650+6*w.L)),q=cur[p.id];
   trk[p.id].segs.push({t0:s0,t1:s0+dt,w,d,k:l.k,steal:l.k==='move'&&l.steal===true&&p.t==='d',o0:[q[0]-d[0][0],q[1]-d[0][1]],e:lastPt(d).slice()});
   cur[p.id]=lastPt(d).slice();end=Math.max(end,s0+dt)}
  // a pass or hand-off that ends on a team mate's run (Laufweg) of this group is caught there: when she gets to that
  // point (or, if the ball cannot be there so early, a little further on her run), and from then on the ball moves with her
  const catchOn=(rs,e)=>{let best=null;for(const r of rs)for(const s of trk[r.id].segs){if(s.k!=='move'||s.t0<t0||!s.d)continue;
   const a=along(s.d,e);if(a.dd<=CATCH&&(!best||a.dd<best.dd))best={r,dd:a.dd,tc:s.t0+unease(Math.min(1,a.s/s.w.L))*(s.t1-s.t0)}}return best};
  // a hand-off at a team mate herself, or with no one meant, may be caught on a run; one to the receiver herself is not
  const hoCatch=(l,g,r)=>{const e=lastPt(rawPath(l));if(r&&atTok(e,r))return null;
   return catchOn(r?[r]:toks.filter(t=>PEOPLE(t)&&t!==g&&t.t===(g?g.t:'o')),e)};
  // hand-off: the receiver comes to the giver, unless it is placed on her run
  for(const l of G){if(l.k!=='handoff')continue;const g=T.get(l.from),r=T.get(l.to);if(!PEOPLE(g)||!PEOPLE(r)||g===r)continue;
   if(hoCatch(l,g,r))continue;
   const gp=cur[g.id],rp=cur[r.id],L=dist(gp,rp);if(L<BESIDE+.3)continue;
   const e=[gp[0]+(rp[0]-gp[0])/L*BESIDE,gp[1]+(rp[1]-gp[1])/L*BESIDE],s0=Math.max(t0,lastEnd(r.id)),dt=Math.max(700,Math.min(1200,500+6*(L-BESIDE)));
   trk[r.id].segs.push({t0:s0,t1:s0+dt,a:rp.slice(),b:e,e});cur[r.id]=e;end=Math.max(end,s0+dt)}
  // the ball: passes, hand-offs, shots; a lead pass arrives together with the receiver. Where it can be told who is
  // meant, the ball changes hands: a pass that ends near a team mate (where she stands after her own run) goes to her,
  // a pass that starts at the player with the ball is hers, a loose ball lying by the passer is taken along, and
  // passes of one group that build on each other are taken in the order that works. Caught on a run: see catchOn.
  // a loose ball on an attacker's run (Laufweg): she gets control of it as she comes by, and from there it moves with her
  for(const b of balls){if(hold[b.id])continue;const bp=cur[b.id];let best=null;
   for(const p of toks){if(p.t!=='o')continue;for(const s of trk[p.id].segs){if(s.k!=='move'||s.t0<t0||!s.d)continue;
    const a=along(s.d,bp);if(a.dd<=CATCH&&(!best||a.dd<best.dd))best={p,dd:a.dd,tc:s.t0+unease(Math.min(1,a.s/s.w.L))*(s.t1-s.t0)}}}
   if(!best)continue;const ph=BT[b.id],s0=Math.max(t0,ph[ph.length-1].t0,best.tc-150),t1=Math.max(best.tc,s0+60),h=q=>[q[0]+BOFF[0],q[1]+BOFF[1]],tg=h(at(best.p.id,t1));
   ph.push({t0:s0,t1,fly:1,w:walker([bp,[bp[0]+.01,bp[1]]]),o0:[0,0],o1:[tg[0]-bp[0]-.01,tg[1]-bp[1]]});ph.push({t0:t1,h:best.p.id,off:BOFF.slice()});
   hold[b.id]=best.p.id;cur[b.id]=h(cur[best.p.id]);end=Math.max(end,t1)}
  let todo=G.filter(l=>BALLK.has(l.k));
  for(let round=0;round<4&&todo.length;round++){const left=[];
  for(const l of todo){
   const d=rawPath(l);let g=PEOPLE(T.get(l.from))?T.get(l.from):null,b=null;
   if(g)b=balls.find(x=>hold[x.id]===g.id)||balls.find(x=>!hold[x.id]&&dist(cur[x.id],cur[g.id])<9);
   else{b=balls.find(x=>!hold[x.id]&&dist(cur[x.id],d[0])<9);
    if(!b){const hb=balls.find(x=>hold[x.id]&&dist(cur[hold[x.id]],d[0])<6);if(hb){b=hb;g=T.get(hold[hb.id])}}}
   if(!b){left.push(l);continue}
   let r=l.k!=='shot'&&l.to!=null?T.get(l.to):null;if(!(PEOPLE(r)&&r!==g))r=null;
   const ca=l.k==='pass'?catchOn(r?[r]:toks.filter(t=>PEOPLE(t)&&t!==g&&t.t===(g?g.t:'o')),lastPt(d)):l.k==='handoff'?hoCatch(l,g,r):null;if(ca)r=ca.r;
   if(!r&&l.k!=='shot'){const e=lastPt(d),team=g?g.t:'o';let bd=12;
    for(const t of toks){if(!PEOPLE(t)||t===g||t.t!==team)continue;const dd=dist(cur[t.id],e);if(dd<bd){bd=dd;r=t}}}
   const rec=r,hand=q=>[q[0]+BOFF[0],q[1]+BOFF[1]];
   const fd=l.k==='pass'?500:l.k==='shot'?700:350,ph=BT[b.id];
   let s0=t0;
   if(ca){s0=Math.max(t0,ca.tc-fd);
    // a hand-off leaves the giver only once she is where it starts (say, at the end of her dribble)
    if(l.k==='handoff'&&g)for(const s of trk[g.id].segs)if(s.t1>t0&&dist(s.e,d[0])<1)s0=Math.max(s0,s.t1)}
   else if(rec&&(l.k==='handoff'||trk[rec.id].segs.some(s=>s.t1>t0)))s0=Math.max(t0,lastEnd(rec.id)-(l.k==='handoff'?0:fd));
   s0=Math.max(s0,ph[ph.length-1].t0);
   const a=ballAt(b.id,s0),e=lastPt(d),t1=s0+fd;
   // caught on the run: into her hands where she is when the ball arrives; else where she ends up, or the end of the line
   const tg=ca?hand(at(rec.id,t1)):rec?hand(cur[rec.id]):lastPt(d).slice();
   ph.push({t0:s0,t1,fly:1,k:l.k,d,w:walker(d),o0:[a[0]-d[0][0],a[1]-d[0][1]],o1:[tg[0]-e[0],tg[1]-e[1]]});
   ph.push(rec?{t0:t1,h:rec.id,off:BOFF.slice()}:{t0:t1,p:tg});
   hold[b.id]=rec?rec.id:null;cur[b.id]=rec?hand(cur[rec.id]):tg;end=Math.max(end,t1)}
  if(left.length===todo.length)break;todo=left}
  // a steal: a defender's run (Steal: ja) through a pass of this group. The ball flies only up to where she meets it,
  // arrives there together with her, and from then on moves with her; what that ball was to do after it in this group
  // is dropped. A run that is over before the pass is thrown steals nothing
  for(const p of toks){if(p.t!=='d')continue;for(const s of trk[p.id].segs){if(!s.steal||s.used)continue;let best=null;
   for(const b of balls){const ph=BT[b.id];for(let i=0;i<ph.length;i++){const x=ph[i];if(!x.fly||x.k!=='pass'||x.t0<t0||s.t1<x.t0)continue;
    const pos=u=>{const q=x.w.at(u*x.w.L);return [q[0]+x.o0[0]*(1-u)+x.o1[0]*u,q[1]+x.o0[1]*(1-u)+x.o1[1]*u]};
    const c=crossAt(s.d,pos,x.w.L);if(c.dd>CATCH)continue;const tb=x.t0+c.u*(x.t1-x.t0);
    if(!best||tb<best.tb)best={b,i,x,c,tb,tc:s.t0+unease(Math.min(1,c.s/s.w.L))*(s.t1-s.t0)}}}
   if(!best)continue;const {b,i,x,c}=best,ph=BT[b.id],ti=Math.max(best.tc,best.tb,x.t0+80),hand=q=>[q[0]+BOFF[0],q[1]+BOFF[1]];
   const d=sub(x.d,0,c.u*x.w.L),P=lastPt(d),tg=hand(at(p.id,ti));
   ph.splice(i,ph.length-i,{t0:x.t0,t1:ti,fly:1,k:'steal',d,w:walker(d),o0:x.o0.slice(),o1:[tg[0]-P[0],tg[1]-P[1]]},{t0:ti,h:p.id,off:BOFF.slice()});
   hold[b.id]=p.id;cur[b.id]=hand(cur[p.id]);s.used=true;end=Math.max(end,ti)}}
  groups.push({o,t0,t1:end,ids:G.map(l=>l.id)});t=end>t0?end+PAUSE:t0;
 }
 const TT=groups.length?Math.max(...groups.map(g=>g.t1)):0;
 return {T:TT,groups,hold,at(tt){const m={};for(const x of toks){const p=x.t==='b'?ballAt(x.id,tt):at(x.id,tt),a=faceAt(x,tt);m[x.id]=a==null?p:[p[0],p[1],a]}return m}};
}
function nextFrame(f){
 const sim=simulate(f),E=sim.at(sim.T),nf={tokens:clone(f.tokens),lines:[]},g=guidesOf(f);if(g.length)nf.guides=g;
 for(const t of nf.tokens){const e=E[t.id];if(e){t.x=R(e[0]);t.y=R(e[1])}if(t.t==='b')t.holder=sim.hold[t.id]??null}
 return nf;
}
const TURN=400; // ms
// one step to the next: the actions in order, then anything moved by hand settles into place
function transition(A,B){
 const sim=simulate(A),T=sim.T,E=sim.at(T),corr={};let need=false;
 for(const tb of (B&&B.tokens)||[]){const e=E[tb.id];if(!e)continue;const dx=num(tb.x)-e[0],dy=num(tb.y)-e[1];if(Math.hypot(dx,dy)>.3){corr[tb.id]=[dx,dy];need=true}}
 const sd=T?250:0,S=need?(T?700:900):0,end=T+(S?sd+S:0),free=(A.lines||[]).filter(l=>!ACT.has(l.k)).map(l=>l.id);
 // after the last action every defender turns to how she stands in the next step, so that nothing jumps there
 const nx=((B&&B.tokens)||[]).filter(t=>t.t==='d'&&E[t.id]).map(t=>[t.id,hasFace(t)?normA(t.a):runFace(B,t)]);
 // a shot clock that shows less in the next step counts down to it
 const ck=((B&&B.tokens)||[]).filter(t=>t.t==='s'&&E[t.id]).map(t=>[t.id,clockSec((A.tokens.find(x=>x.id===t.id)||{}).n),clockSec(t.n)]).filter(([,a,b])=>b<a);
 return {T,S,end,groups:sim.groups,
  at(t){const m=sim.at(Math.min(t,T));if(S&&t>T+sd){const u=ease(Math.min(1,(t-T-sd)/S));for(const id in corr)if(m[id])m[id]=[m[id][0]+corr[id][0]*u,m[id][1]+corr[id][1]*u,m[id][2]]}
   if(t>end){const u=ease(Math.min(1,(t-end)/TURN));for(const [id,a] of nx)m[id]=[m[id][0],m[id][1],m[id][2],u,a]}
   for(const [id,a,b] of ck){const p=m[id];m[id]=[p[0],p[1],p[2],p[3],p[4],Math.ceil(a-(a-b)*(end?Math.min(1,t/end):1)-1e-9)]}return m},
  alpha(t){const a={};for(const g of sim.groups){const u=Math.min(1,Math.max(0,(t-g.t1)/300));if(u>0)for(const id of g.ids)a[id]=1-.75*u}
   const v=end?Math.min(1,t/end):1;for(const id of free)a[id]=1-.75*v;return a}};
}
function animate(dg,start,draw,done){
 const n=dg.frames.length;if(n<2){done&&done();return ()=>{}}
 let fi=start>=n-1?0:start,t0=null,stop=false,raf=0,tr=null,k=0;
 const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,HOLD=450,STEP=1100;
 const begin=()=>{tr=transition(dg.frames[fi],dg.frames[fi+1]);k=0;t0=null};
 const next=()=>{fi++;draw(fi,null,null);if(fi>=n-1){done&&done();return false}begin();return true};
 begin();draw(fi,null,null);
 const step=ts=>{
  if(stop)return;if(t0==null)t0=ts;const el=(ts-t0)*(HUDV.speed||1);
  if(rm){if(el>=STEP){t0=ts;if(k<tr.groups.length){const g=tr.groups[k++];draw(fi,tr.at(g.t1),tr.alpha(g.t1+300))}else if(!next())return}}
  else if(el<tr.end+HOLD)draw(fi,tr.at(el),tr.alpha(el));
  else if(!next())return;
  raf=requestAnimationFrame(step);
 };
 raf=requestAnimationFrame(step);
 return ()=>{stop=true;cancelAnimationFrame(raf)};
}
// ---------- free notes in an own training block, after the logic of Apple Notes: lines of text, headings, bullets,
// numbers and a checklist; Enter continues a list, Enter on an empty item ends it, Backspace at the start turns it into text.
// A line: {k: t text | h heading | s subheading | ul bullets | ol numbers | cl checklist, x: text, i: indent 0-2 (lists), d: ticked (checklist)}
const NLK=['t','h','s','ul','ol','cl'],NL_LIST=new Set(['ul','ol','cl']);
// sub-timers of a training block: [{title,sec}], at most 30, each up to 4 hours
const RULES_MAX=20,RULE_TEXT=500;
function normRules(a){const s=(v,n)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';return (Array.isArray(a)?a:[]).filter(r=>r&&typeof r==='object'&&s(r.title,200)).slice(0,RULES_MAX).map(r=>({title:s(r.title,200),cat:RCATS.includes(r.cat)?r.cat:RCATS[0],text:s(r.text,RULE_TEXT)}))}
function normSubs(a){return (Array.isArray(a)?a:[]).filter(s=>s&&typeof s==='object').slice(0,30).map(s=>({title:typeof s.title==='string'?s.title.slice(0,100):'',sec:Math.max(0,Math.min(14400,Math.round(num(s.sec))))}))}
const subsOf=b=>normSubs(b&&b.subs);
const subsSum=L=>L.reduce((a,s)=>a+s.sec,0);
const mmss=s=>Math.floor(s/60)+':'+pad(s%60);
// what the timer runs through: the sub-timers, then the rest of the block; without sub-timers none
function subSegs(b){
 const L=subsOf(b).map((s,i)=>({title:s.title||'Teil '+(i+1),sec:s.sec})).filter(s=>s.sec>0);if(!L.length)return L;
 const rest=Math.round(num(b.minutes)*60)-subsSum(L);if(rest>0)L.push({title:'Restzeit',sec:rest});return L;
}
function normLines(a){
 if(!Array.isArray(a))return [];
 return a.slice(0,300).filter(l=>l&&typeof l==='object').map(l=>{
  const k=NLK.includes(l.k)?l.k:'t',o={k,x:String(l.x??'').replace(/[\r\n]+/g,' ').slice(0,1000)},i=Math.round(Number(l.i));
  if(k==='cl'&&l.d===true)o.d=true;
  if(NL_LIST.has(k)&&i>0)o.i=Math.min(2,i);
  return o});
}
// the lines of a block; an old single-line note becomes plain lines
function noteLines(b){
 const L=normLines(b&&b.lines);if(L.length||!b||!b.note)return L;
 return normLines(String(b.note).split(/\r?\n/).map(x=>({k:'t',x})));
}
// the numbers of the numbered lines: they count on in a run at the same indent and start again after text
function noteNums(L){
 const c=[0,0,0],n=[];
 for(const l of L){const i=l.i||0;
  if(l.k==='ol'){c[i]++;for(let j=i+1;j<3;j++)c[j]=0;n.push(c[i])}
  else{n.push(0);if(NL_LIST.has(l.k))for(let j=i;j<3;j++)c[j]=0;else c.fill(0)}}
 return n;
}
// plain text, for the copied plan
function linesText(L){
 const n=noteNums(L);
 return L.map((l,j)=>{const pad='  '.repeat(l.i||0),m=l.k==='ul'?'• ':l.k==='ol'?n[j]+'. ':l.k==='cl'?(l.d?'☑ ':'☐ '):'';return pad+m+l.x});
}
// one line of a note, to read (edit false) or to write (edit true)
function linesHTML(L,edit){
 const n=noteNums(L);if(edit&&!L.length)L=[{k:'t',x:''}];
 return L.map((l,j)=>{
  const mk=l.k==='ul'?'<span class="nm" aria-hidden="true">•</span>':l.k==='ol'?`<span class="nm">${n[j]}.</span>`
   :l.k==='cl'?`<button type="button" class="ck" data-ck="${j}" role="checkbox" aria-checked="${l.d?'true':'false'}" aria-label="Abhaken"></button>`:'';
  const tx=edit?`<textarea class="nlt" rows="1" data-i="${j}" aria-label="Notiz, Zeile ${j+1}"${L.length===1&&!l.x?' placeholder="Notizen: Text, Liste, Checkliste …"':''}>${esc(l.x)}</textarea>`:`<span class="nlx">${esc(l.x)||'&nbsp;'}</span>`;
  return `<div class="nl k-${l.k} in${l.i||0}${l.d?' dn':''}">${mk}${tx}</div>`}).join('');
}
