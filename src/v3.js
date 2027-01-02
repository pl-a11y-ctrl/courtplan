// ---------- video area: a match video with the board's symbols painted on the floor.
// While the area is open, the editor's board B holds the video's scenes: each scene is a board frame (markers =
// figures, arrows = lines) with a time span t0…t1 in the video. Everything is stored in board units; the
// calibration maps the floor into the picture, so the same objects show on the mini board and in the video.
const VTOOLS=[...TOOLS.filter(t=>t==='|'||!['b','k','s'].includes(t[0])),'|',['zone','Zone','z'],['grp','Szene verschieben','m']];
const VHINT={sel:'Marker und Pfeile antippen und ziehen. Am + in der Mitte biegen, Doppeltipp nimmt einen Punkt weg. Was du zeichnest, gehört zur Szene am Abspielkopf.',
 o:'Auf die Füße einer Angreiferin tippen: Ein Ring mit Nummer erscheint auf dem Boden.',d:'Auf die Füße einer Verteidigerin tippen: Ring mit X-Nummer.',c:'Auf die Füße der Trainerin tippen.',
 zone:'Eine Fläche auf den Boden malen, zum Beispiel einen Raum, der attackiert werden soll.',grp:'Ziehen verschiebt alle Zeichnungen der Szene auf dem Boden. Drehen geht rechts unter „Szene“.'};
const VCOL={y:'#ffd400',r:'#ff3b30',w:'#ffffff',b:'#2f80ff',k:'#161616'},VCN={y:'Gelb',r:'Rot',w:'Weiß',b:'Blau',k:'Schwarz'};
const VSTROKE={S:1.2,M:2,L:3.2};
const VRAD=t=>t.t==='b'?2.2:t.t==='k'?3.2:6.4;
const VS={it:null,url:null,vw:16,vh:9,fps:30,frz:null,done:new Set(),lastT:0,loop:false,cache:new Map(),mode:null,cal:null,ask:null,thumbs:[],tok:0,dl:undefined,
 undo:[],redo:[],drag:null,gen:0,run:false,wid:0,wp:new Map(),cC:null,lc:null,pend:null,want:null,rot:null,exp:null};
const vv=$('#vvid'),vsv=$('#vsvg'),vbd=$('#vboard');
const vDur=()=>Number.isFinite(vv.duration)&&vv.duration>0?vv.duration:(VS.it&&VS.it.media.duration)||0;
const vT=()=>VS.frz?VS.frz.t:vv.currentTime||0;
const fmtT=t=>{t=Math.max(0,t||0);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<9.95?'0':'')+s.toFixed(1).replace('.',',')};
const parseT=s=>{s=String(s).trim().replace(',','.');const m=/^(\d+):(\d+(?:\.\d*)?)$/.exec(s);if(m)return +m[1]*60+(+m[2]);const n=parseFloat(s);return Number.isFinite(n)?n:null};
const onAt=(f,t)=>!!f&&t>=f.t0-.001&&t<=f.t1+.001;
const rmo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));

// ---------- calibration: the floor at time t (board units -> normalised picture), null where it is not known
const LQ=[[50.5,0],[99.5,0],[99.5,58],[50.5,58],[0,0],[150,0],[75,140],[0,140],[150,140]];
function lerpH(a,b,f){
 const src=[],dst=[];
 for(const p of LQ){const qa=VM.app(a,p[0],p[1]),qb=VM.app(b,p[0],p[1]);if(qa[2]>1e-9&&qb[2]>1e-9){src.push(p);dst.push([qa[0]/qa[2]*(1-f)+qb[0]/qb[2]*f,qa[1]/qa[2]*(1-f)+qb[1]/qb[2]*f])}}
 return src.length>=4&&VM.fromPoints(src,dst)||a;
}
function vHalfAt(t){
 const c=VS.it&&VS.it.calib,K=c&&c.keys;if(!K||!K.length)return null;
 if(K.length===1||(c.mode!=='track'&&c.mode!=='scenes'))return K[0].H;
 let i=K.findIndex(k=>k.t>t);
 if(i===0)return t>K[0].t-.3&&K[0].conf>=.5?K[0].H:null;
 if(i<0){const z=K[K.length-1];return t<z.t+.3&&z.conf>=.5?z.H:null}
 const a=K[i-1],b=K[i];
 if(b.cut!=null)return t<b.cut?(a.conf>=.5?a.H:null):(b.conf>=.5?b.H:null);
 if(b.t-a.t>1.2||a.conf<.5||b.conf<.5)return t-a.t<.15&&a.conf>=.5?a.H:b.t-t<.15&&b.conf>=.5?b.H:null;
 return lerpH(a.H,b.H,(t-a.t)/(b.t-a.t));
}
// the picture's mapping for the board's own court (full court: the visible half is the chosen basket's)
function vMakeC(Hh,k1){
 const it=VS.it,H=it.court==='full'?VM.toFull(Hh,it.side):Hh,C={H,k1:k1==null?it.calib.k1||0:k1,A:VS.vw/VS.vh};C.eps=VM.wEps(C);return C;
}
function vCal(t){
 if(!VS.it)return null;const Hh=vHalfAt(t);if(!Hh)return null;
 const c=VS.cC;if(c&&c.Hh===Hh&&c.court===VS.it.court&&c.side===VS.it.side&&c.k1===VS.it.calib.k1&&c.A===VS.vw/VS.vh)return c.C;
 const C=vMakeC(Hh);VS.cC={Hh,court:VS.it.court,side:VS.it.side,k1:VS.it.calib.k1,A:VS.vw/VS.vh,C};return C;
}
const vHalfC=(Hh,k1)=>{const C={H:Hh,k1:k1||0,A:VS.vw/VS.vh};C.eps=VM.wEps(C);return C};
// video pixels per board unit at p
function vScale(C,p){const j=C&&VM.jac(C,p,VS.vw,VS.vh);return j?j.scale:0}
// screen pixels per video pixel
function vK(){const r=vsv.getBoundingClientRect();return Math.min(r.width/VS.vw,r.height/VS.vh)||1}

// ---------- projecting shapes: board units -> video pixels, cut at w = eps first (no mirror images through the picture)
function vDens(q,closed){const o=[],n=q.length;for(let i=0;i<n;i++){const a=q[i];o.push(a);if(!closed&&i===n-1)break;const b=q[(i+1)%n],m=Math.min(40,Math.floor(dist(a,b)/2.5));for(let j=1;j<m;j++)o.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m])}return o}
function vProj(C,pts,closed){
 let q=pts;if(C.k1)q=vDens(q,closed);
 const W=VS.vw,Hh=VS.vh,tp=p=>{const r=VM.toImage(C,p);return r?[r[0]*W,r[1]*Hh]:null};
 if(closed){const o=[];for(const p of VM.clipW(q,C.H,C.eps,true)){const r=tp(p);if(r)o.push(r)}return o.length>2?[o]:[]}
 return VM.clipW(q,C.H,C.eps,false).map(pc=>pc.map(tp).filter(Boolean)).filter(x=>x.length>1);
}
const pd=(ps,close)=>ps.map(p=>'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')+(close?'Z':'')).join('');
const circ=(c,r,n=36)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return [c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]});
// shapes in board units, kept while the line and its figures do not change
function vShapes(l,T,s,frac,tk){
 const key=JSON.stringify(l)+'|'+s+'|'+frac.toFixed(3)+'|'+tk;let g=VS.cache.get(key);
 if(g===undefined){if(VS.cache.size>600)VS.cache.clear();g=lineShapes(l,T,s,frac,VRAD);VS.cache.set(key,g)}
 return g;
}
function vColOf(l,ft){
 if(l.vc&&VCOL[l.vc])return l.vc;
 if(l.zone)return l.c==='d'?'r':'b';
 if(ft)return ft.t==='d'?'r':ft.t==='c'?'w':'y';
 if(l.k==='free')return l.c==='d'?'r':l.c==='s'?'k':'w';
 return l.c==='d'?'r':'y';
}
// an arrow's own time in the video (l.vt = [start, end] in video seconds): it grows on the floor while the player runs
const vHasT=l=>!!(l&&ACT.has(l.k)&&Array.isArray(l.vt)&&l.vt.length===2&&Number.isFinite(l.vt[0])&&Number.isFinite(l.vt[1])&&l.vt[1]>l.vt[0]);
function vTFrac(l,t){const [a,b]=l.vt;if(t<a-1e-4)return 0;if(t>=b||rmo())return 1;return clampN((t-a)/(b-a),0,1)}
const fmtT2=t=>{t=Math.max(0,t||0);const m=Math.floor(t/60),s=Math.round((t-m*60)*100)/100;return m+':'+(s<10?'0':'')+s.toFixed(2).replace('.',',')};
// when each arrow of a scene draws on, in video seconds: its own time, or by its number from the start of the scene
function vTimes(f){
 const rv=num(f.reveal,600)/1000,ords=[...new Set(f.lines.filter(l=>ACT.has(l.k)&&!vHasT(l)).map(ordOf))].sort((a,b)=>a-b);
 return f.lines.filter(l=>ACT.has(l.k)).map(l=>{if(vHasT(l))return {l,a:l.vt[0],b:l.vt[1],own:true};
  if(f.freeze>0||!(rv>0)||rmo())return {l,a:f.t0,b:f.t0,own:false,fz:f.freeze>0};
  const gi=ords.indexOf(ordOf(l));return {l,a:f.t0+gi*rv,b:f.t0+(gi+1)*rv,own:false}});
}
// draw-on: how much of each line shows, measured along the floor; same order groups run together. A scene with a
// freeze frame draws itself on during the freeze only; arrows with their own time follow the video
function vReveal(f,t){
 const rv=num(f.reveal,600),frz=!!(VS.frz&&VS.frz.id===f.id),anim=rv>0&&!rmo()&&(!(f.freeze>0)||frz);
 const ms=frz?performance.now()-VS.frz.at:(t-f.t0)*1000;
 const ords=[...new Set(f.lines.filter(l=>ACT.has(l.k)&&!vHasT(l)).map(ordOf))].sort((a,b)=>a-b);
 return l=>{if(vHasT(l))return vTFrac(l,t);if(!anim)return 1;const gi=ACT.has(l.k)?Math.max(0,ords.indexOf(ordOf(l))):0;return clampN((ms-gi*rv)/rv,0,1)};
}
function vRevealDur(f){const rv=num(f.reveal,600);return rv>0&&!rmo()?Math.max(1,new Set(f.lines.filter(l=>ACT.has(l.k)&&!vHasT(l)).map(ordOf)).size)*rv:0}
// labels stand upright: a small dark plate with the number, scaled with the floor (11…28 px on screen)
function vLabel(at,txt,col,ppuS,k){const fs=clampN(ppuS*4.2,11,28)/k,w=(Math.max(1,txt.length)*.58+.7)*fs,h=fs*1.3;return {x:at[0],y:at[1],w,h,fs,txt,col}}
// everything to draw at time t; k = screen pixels per video pixel. o.edit: the current scene can be picked
function vGeom(t,k,o={}){
 const C=vCal(t);if(!C)return null;
 const s=VSTROKE[(VS.it.style||{}).w]||VSTROKE.M,sc=s/.7,out=[],cur=fr();
 const act=B.frames.filter(f=>onAt(f,t)).sort((a,b)=>(a===cur)-(b===cur));
 for(const f of act){
  const T=tokMap(f),tk=JSON.stringify(f.tokens),edit=!!o.edit&&f===cur,rv=o.reveal?vReveal(f,t):null;
  const lines=f.lines.slice().sort((a,b)=>(b.zone?1:0)-(a.zone?1:0));
  const acts=f.lines.filter(l=>ACT.has(l.k)),many=new Set(acts.map(ordOf)).size>1,mine=out.length;
  for(const l of lines){
   const own=vHasT(l),fr_=rv?rv(l):own?vTFrac(l,t):1,ghost=!o.reveal&&own&&fr_<1;
   // paused: an arrow with its own time shows faintly in full, and the part already run solid
   if(ghost){const g0=vShapes(l,T,sc,1,tk);if(g0){const polys=[];for(const p of g0.polys)polys.push(...vProj(C,p,true));
    out.push({kind:'line',ghost:true,z:zRank(l,true),id:edit?l.id:null,col:VCOL[vColOf(l,g0.ft)],polys,hit:edit?vProj(C,g0.d,false):null,sel:edit&&l.id===selId})}
    if(fr_<=0)continue}
   const g=vShapes(l,T,sc,fr_,tk);if(!g)continue;
   const col=VCOL[vColOf(l,g.ft)],polys=[];for(const p of g.polys)polys.push(...vProj(C,p,true));
   out.push({kind:g.zone?'zone':'line',z:zRank(l,true),id:edit?l.id:null,col,polys,hit:edit&&!g.zone&&!ghost?vProj(C,g.d,false):null,sel:edit&&!ghost&&l.id===selId});
   if(ACT.has(l.k)&&showOrd(many,edit&&l.id===selId)&&fr_>=1&&g.L>2){
    const [x,y,ux,uy]=walker(g.d).at(g.L*.45),off=s*.5+3.2,q=VM.toImage(C,[x-uy*off,y+ux*off]);
    if(q){const P_=[q[0]*VS.vw,q[1]*VS.vh];out.push({kind:'lab',lab:{...vLabel(P_,String(ordOf(l)),'#111',vScale(C,[x,y])*k*.75,k),ord:true}})}}
  }
  for(const x of f.tokens){if(x.t==='s')continue;   // the shot clock belongs to the board, it does not lie on the floor
   const c=[num(x.x),num(x.y)],q=VM.toImage(C,c);if(!q)continue;const P_=[q[0]*VS.vw,q[1]*VS.vh];
   if(x.t==='b'||x.t==='k'){out.push({kind:'tok',z:zRank(x,false),id:edit?x.id:null,col:'#ff7a1a',polys:vProj(C,circ(c,x.t==='b'?1.6:1.3,20),true),c:P_,sel:edit&&x.id===selId});continue}
   const col=VCOL[x.t==='d'?'r':x.t==='c'?'w':'y'],rw=clampN(s*.8,1.2,3),outer=vProj(C,circ(c,6),true),inner=vProj(C,circ(c,6-rw).reverse(),true);
   let my=P_[1],mx=P_[0];if(outer[0]){my=-1e9;for(const p of outer[0])if(p[1]>my){my=p[1];mx=p[0]}}
   const ppuS=vScale(C,c)*k,lab=String(x.n??'').slice(0,3),L=lab&&vLabel([P_[0],my],lab,col,ppuS,k);if(L)L.y+=L.h*.62;
   out.push({kind:'tok',z:zRank(x,false),id:edit?x.id:null,col,polys:outer.concat(inner),c:P_,lab:L,sel:edit&&x.id===selId});
  }
  // figures and lines of this step in their layers (see layerOf); the number labels are drawn last anyway
  out.splice(mine,out.length-mine,...out.slice(mine).sort((a,b)=>(a.z??4)-(b.z??4)));
 }
 return {C,out,s};
}
function vLabSvg(L){if(L.ord)return `<g class="vlab ord"><circle cx="${L.x.toFixed(1)}" cy="${L.y.toFixed(1)}" r="${(L.h*.5).toFixed(1)}"/><text x="${L.x.toFixed(1)}" y="${(L.y+L.fs*.04).toFixed(1)}" font-size="${(L.fs*.9).toFixed(1)}" fill="#111">${esc(L.txt)}</text></g>`;return `<g class="vlab"><rect x="${(L.x-L.w/2).toFixed(1)}" y="${(L.y-L.h/2).toFixed(1)}" width="${L.w.toFixed(1)}" height="${L.h.toFixed(1)}" rx="${(L.h*.32).toFixed(1)}"/><text x="${L.x.toFixed(1)}" y="${(L.y+L.fs*.04).toFixed(1)}" font-size="${L.fs.toFixed(1)}" fill="${L.col}">${esc(L.txt)}</text></g>`}
function vSvg(G,k){
 let s='',labs='';
 for(const it of G.out){
  if(it.kind==='lab'){labs+=vLabSvg(it.lab);continue}
  const d=pd(it.polys,true);
  if(it.kind==='zone'){if(!d)continue;s+=`<g${it.id?` data-ln="${esc(it.id)}"`:''}>${it.sel?`<path class="vsel" d="${d}"/>`:''}<path class="vz" d="${d}" fill="${it.col}" stroke="${it.col}"/></g>`}
  else if(it.kind==='line'){if(!d&&!(it.hit&&it.hit.length))continue;s+=`<g${it.id?` data-ln="${esc(it.id)}"`:''}${it.ghost?' class="vghost"':''}>${it.sel?`<path class="vsel" d="${d}"/>`:''}<path class="vo" d="${d}"/><path class="vf" d="${d}" fill="${it.col}" stroke="${it.col}"/>${it.hit?`<path class="vhit" d="${pd(it.hit,false)}"/>`:''}</g>`}
  else{s+=`<g${it.id?` data-tk="${esc(it.id)}"`:''}>${it.sel&&d?`<path class="vsel" d="${d}" fill-rule="evenodd"/>`:''}${d?`<path class="vo" d="${d}" fill-rule="evenodd"/><path class="vf" d="${d}" fill="${it.col}" stroke="${it.col}" fill-rule="evenodd"/>`:''}${it.id?`<circle class="vthit" cx="${it.c[0].toFixed(1)}" cy="${it.c[1].toFixed(1)}" r="${(24/k).toFixed(1)}"/>`:''}${it.lab?vLabSvg(it.lab):''}</g>`}
 }
 return s+labs;
}
// the same picture on a canvas (stills and video export); q: pixel size of the outlines
function vPaint(x,G,q){
 x.save();x.lineJoin='round';x.lineCap='round';
 const lab=L=>{x.shadowColor='transparent';x.fillStyle=L.ord?'#fff':'rgba(10,12,14,.78)';x.beginPath();if(L.ord)x.arc(L.x,L.y,L.h*.5,0,7);else x.roundRect?x.roundRect(L.x-L.w/2,L.y-L.h/2,L.w,L.h,L.h*.32):x.rect(L.x-L.w/2,L.y-L.h/2,L.w,L.h);x.fill();
  x.fillStyle=L.col;x.font=`700 ${L.fs}px 'Barlow Condensed',Figtree,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(L.txt,L.x,L.y+L.fs*.04)};
 const labs=[];
 for(const it of G.out){
  if(it.kind==='lab'){labs.push(it.lab);continue}
  const d=pd(it.polys,true);if(!d)continue;const p=new Path2D(d),rule=it.kind==='tok'?'evenodd':'nonzero';
  x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=2*q;x.shadowOffsetY=q*.7;
  if(it.kind==='zone'){x.globalAlpha=.3;x.fillStyle=it.col;x.fill(p);x.globalAlpha=1;x.shadowColor='transparent';x.strokeStyle=it.col;x.lineWidth=2*q;x.stroke(p);continue}
  x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2.4*q;x.stroke(p);x.shadowColor='transparent';
  x.globalAlpha=.9;x.fillStyle=it.col;x.fill(p,rule);x.strokeStyle=it.col;x.lineWidth=1.2*q;x.stroke(p);x.globalAlpha=1;
  if(it.lab)labs.push(it.lab);
 }
 labs.forEach(lab);x.restore();
}
// the court lines of the model, for checking and adjusting a calibration (half-court units)
let VCL=null;
function vCourtLines(){
 if(!VCL){VCL=courtLines(2).map(l=>l.pts);}
 const full=VS.it&&VS.it.court==='full';return full?VCL.concat(VCL.map(p=>p.map(([x,y])=>[150-x,280-y]))):VCL;
}
function vCourtSvg(Hh,k1,both){const C=vHalfC(Hh,k1),L=vCourtLines(),A=both&&!(VS.it&&VS.it.court==='full')?L.concat(L.map(p=>p.map(([x,y])=>[150-x,280-y]))):L;return `<path class="vcl" d="${A.map(p=>pd(vProj(C,p,false),false)).join('')}"/>`}
function vHandleSvg(l,T,C,k){
 const g=lineGeom(l,T,VRAD);if(!g)return '';
 const sp=vScale(C,l.pts[0])*k||4,hit=Math.max(3.2,22/sp),{H,A}=handleSpots(l,g,hit),n=l.pts.length,R1=22/k,R2=7/k,R3=R2*.55;
 const at=p=>{const q=VM.toImage(C,p);return q?`transform="translate(${(q[0]*VS.vw).toFixed(1)} ${(q[1]*VS.vh).toFixed(1)})"`:null};
 let s='<g class="hds">';
 for(const [i,p,r] of A){const tr=at(p);if(tr)s+=`<g class="hd add" data-a="${i}" ${tr}><circle r="${(r===hit?R1:R1*.6).toFixed(1)}" class="hh"/><circle r="${R2.toFixed(1)}" class="hv"/><path d="M${-R3} 0H${R3}M0 ${-R3}V${R3}" class="hp"/></g>`}
 for(const [i,p] of H){const tr=at(p);if(tr)s+=`<g class="hd${i>0&&i<n-1?' mid':''}" data-h="${i}" ${tr}><circle r="${R1.toFixed(1)}" class="hh"/><circle r="${R2.toFixed(1)}" class="hv"/></g>`}
 return s+'</g>';
}

// ---------- drawing the video overlay and the mini board
function vDraw(){
 if(!VX||!VS.it)return;
 const t=vT(),k=vK(),playing=!vv.paused||!!VS.frz;let h=`<defs><clipPath id="vclp"><rect width="${VS.vw}" height="${VS.vh}"/></clipPath></defs><g clip-path="url(#vclp)">`;
 if(VS.mode){h+=vCalSvg(k)+'</g>'+vCalHandles(k);vsv.innerHTML=h;vMini();return}
 const G=vGeom(t,k,{edit:!playing,reveal:playing});
 if(G){
  if(VS.flash){const Hh=vHalfAt(t);if(Hh)h+=vCourtSvg(Hh,VS.it.calib.k1)}
  h+=vSvg(G,k);const f=fr(),C=G.C,T=f?tokMap(f):new Map(),sc=G.s/.7;
  if(draft&&draft.pts.length>1&&f){const pp=previewPts(draft),g=lineShapes({...draft,pts:pp,curved:pp.length>2},T,sc,1,VRAD);
   if(g){const col=VCOL[vColOf({k:draft.k,c:'o'},draft.from!=null?T.get(draft.from):null)],d=pd(g.polys.flatMap(p=>vProj(C,p,true)),true);h+=`<path class="vo" d="${d}"/><path class="vf" d="${d}" fill="${col}" stroke="${col}"/>`}}
  if(draft&&draft.tg)h+=`<path class="vsnap" d="${pd(vProj(C,circ(draft.tg.pos,draft.tg.basket?4:draft.tg.run?2.6:6.8),true),true)}"/>`;
  if(VS.drag&&VS.drag.k==='zone'&&VS.drag.pts.length>1)h+=`<path class="vz" d="${pd(vProj(C,VS.drag.pts,true),true)}" fill="${VCOL.b}" stroke="${VCOL.b}"/>`;
  h+='</g>';
  if(!playing&&tool==='sel'&&f){const l=f.lines.find(x=>x.id===selId);if(l&&!l.zone)h+=vHandleSvg(l,T,C,k)}
 }else h+='</g>';
 vsv.innerHTML=h;vMini();
}
function vFov(C){
 const Hi=VM.inv(C.H);if(!Hi)return null;const raw=[],N=24;
 for(let i=0;i<N;i++)raw.push([i/N,0]);for(let i=0;i<N;i++)raw.push([1,i/N]);for(let i=0;i<N;i++)raw.push([1-i/N,1]);for(let i=0;i<N;i++)raw.push([0,1-i/N]);
 const hv=raw.map(([u,v])=>{const q=VM.undist1(u,v,C.k1||0,C.A);return VM.app(Hi,q[0],q[1])});
 const c0=VM.app(Hi,.5,.5),eps=Math.max(1e-12,Math.abs(c0[2])*.02),out=[];
 for(let i=0;i<hv.length;i++){const a=hv[i],b=hv[(i+1)%hv.length];if(a[2]>=eps)out.push(a);if((a[2]>=eps)!==(b[2]>=eps)){const t=(eps-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,eps])}}
 return out.length>2?out.map(p=>[p[0]/p[2],p[1]/p[2]]):null;
}
let vCourtNow='';
function vMini(){
 if(vCourtNow!==B.court){vbd.setAttribute('viewBox',vb(B.court));$('#vcourt').innerHTML=courtMarkup(B.court);vCourtNow=B.court}
 const t=vT(),C=vCal(t),fp=C&&vFov(C);
 $('#vfov').innerHTML=fp?`<path class="fov" d="${P(fp)}Z"/>`:'';
 const cur=fr(),playing=!vv.paused||!!VS.frz;let h='';
 for(const f of B.frames)if(f!==cur&&onAt(f,t))h+=`<g style="pointer-events:none;opacity:.55">${layerMarkup(f,{court:B.court})}</g>`;
 if(cur&&onAt(cur,t)){
  const T=tokMap(cur);h+=layerMarkup(cur,{sel:selId,badges:!playing,court:B.court});
  if(draft&&draft.pts.length>1){const pp=previewPts(draft);h+=lineMarkup({...draft,pts:pp,curved:pp.length>2},false,T)}
  if(draft&&draft.tg)h+=`<circle class="snapr" cx="${R(draft.tg.pos[0])}" cy="${R(draft.tg.pos[1])}" r="${draft.tg.basket?4:draft.tg.run?2.6:6.6}"/>`;
  if(VS.drag&&VS.drag.k==='zone'&&VS.drag.pts.length>1)h+=`<path class="ln" style="color:${VCOL.b}" d="${P(VS.drag.pts)}Z"/>`;
  if(!playing&&tool==='sel'){const l=cur.lines.find(x=>x.id===selId);if(l&&!l.zone)h+=handleMarkup(l,T,ctmPpu(vbd))}
 }
 $('#vlayer').innerHTML=h;
}
function vRender(full){
 if(!VS.it){vShowEmpty();return}
 if(B.cur>=B.frames.length)B.cur=B.frames.length-1;if(B.cur<0)B.cur=0;
 $$('[data-vcourt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vcourt===VS.it.court));
 $$('[data-vw]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vw===((VS.it.style||{}).w||'M')));
 vDraw();vFrames();vSceneBox();
 if(fr())renderSel();else $('#selbox').hidden=true;
 syncUndo();vCalStatus();if(full){$('#v-title').value=VS.it.title||''}vSaveSoon();
}

// ---------- timeline: scenes as clips, thumbnails, play head
const vPps0=()=>{const d=vDur()||1;return Math.max(($('#vtl').clientWidth-20)/d,d>90?14:0,1)};
const vPps=()=>vPps0()*(VS.tlz||1);
// zoom of the timeline (1 = whole video); the time under cx (or the play head) stays where it is on screen
function vZoom(z,cx){
 const el=$('#vtl'),d=vDur()||1,old=vPps(),zmax=Math.max(1,500/vPps0());
 const nz=clampN(z,1,zmax);if(Math.abs(nz-(VS.tlz||1))<1e-3)return;
 const sx=cx!=null?cx:clampN(vT()*old+10-el.scrollLeft,0,el.clientWidth),t=(el.scrollLeft+sx-10)/old;
 VS.tlz=nz;vFrames();el.scrollLeft=Math.max(0,t*vPps()+10-sx);vZoomBtns();
}
function vZoomBtns(){const z=VS.tlz||1;$('#vp-zo').disabled=z<=1;$('#vp-zi').disabled=z>=Math.max(1,500/vPps0())-1e-3}
function vFrames(){
 if(!VS.it)return;
 const d=vDur()||1,W=Math.max($('#vtl').clientWidth-20,d*vPps());$('#vtli').style.width=W+'px';$('#vthumbs').style.width=W+'px';
 const order=B.frames.map((f,i)=>i).sort((a,b)=>B.frames[a].t0-B.frames[b].t0),ends=[],lane={};
 for(const i of order){const f=B.frames[i];let j=ends.findIndex(e=>e<=f.t0+.01);if(j<0){j=ends.length;ends.push(0)}ends[j]=f.t1;lane[i]=j}
 $('#vlanes').style.height=Math.max(1,ends.length)*HUDV.lane+'px';
 $('#vlanes').innerHTML=B.frames.length?B.frames.map((f,i)=>{const x=f.t0/d*100,w=Math.max(.5,(f.t1-f.t0)/d*100),n=f.lines.length+f.tokens.length;
  const st=vSceneStat(f),stn={ok:'Feld sicher',der:'Feld hergeleitet',uns:'Feld unsicher',no:'Feld fehlt'}[st.s];
  return `<button class="vclip" role="listitem" data-si="${i}" aria-current="${i===B.cur}" style="left:${x}%;width:${w}%;top:${lane[i]*HUDV.lane}px" title="${esc(stn+': '+st.t)}" aria-label="Szene ${i+1}: ${fmtT(f.t0)} bis ${fmtT(f.t1)}${f.freeze>0?`, Standbild ${f.freeze} s`:''}, ${n} Zeichnungen, ${esc(stn+': '+st.t)}"><span class="vst s-${st.s}" aria-hidden="true"></span><span class="vch l" data-e="l"></span><span class="vcn">${i+1} · ${fmtT(f.t0)}</span>${f.freeze>0?`<span class="vfz">${f.freeze} s</span>`:''}<span class="vch r" data-e="r"></span></button>`}).join('')
  :'<p class="info" style="margin:0;padding:var(--s13) var(--s5);color:var(--mute)">Noch keine Szene: Pause machen und einfach ins Video zeichnen.</p>';
 vTimesBar();vGaps();vHead();vZoomBtns();vFieldAuto();
}
// under the scenes: one bar per arrow of the selected scene, from where it starts to where it is drawn in full.
// Dashed = automatic (by its number), solid = own time. Pull the bar or its ends; the video shows the frame.
const vRH=()=>matchMedia('(pointer:coarse)').matches?30:22;
function vTimesBar(){
 const box=$('#vtimes'),f=fr(),d=vDur()||1;if(!box)return;
 if(!f||!VS.it){box.innerHTML='';box.style.height='0';return}
 const pps=vPps()||1,minW=12/pps,RH=vRH(),L=vTimes(f).sort((x,y)=>x.a-y.a||ordOf(x.l)-ordOf(y.l)),ends=[];
 for(const x of L){const b=Math.max(x.b,x.a+minW);let j=ends.findIndex(e=>e<=x.a+1e-3);if(j<0){j=ends.length;ends.push(0)}ends[j]=b+2/pps;x.row=j}
 box.style.height=(L.length?ends.length*RH+2:0)+'px';
 box.innerHTML=L.map(x=>{const l=x.l,o=ordOf(l),col=VCOL[vColOf(l,f.tokens.find(t=>t.id===l.from))],nm=LKN[l.k]||'Pfeil';
  const lab=x.own?`${fmtT2(x.a)} bis ${fmtT2(x.b)}`:x.fz?'im Standbild, automatisch':`${fmtT2(x.a)} bis ${fmtT2(x.b)}, automatisch`;
  return `<button class="vtb${x.own?' own':''}${l.id===selId?' sel':''}" data-ln="${esc(l.id)}" style="left:${(x.a/d*100).toFixed(3)}%;width:${(Math.max(0,x.b-x.a)/d*100).toFixed(3)}%;top:${x.row*RH}px;height:${RH-4}px;--c:${col}" aria-label="${esc(nm)} ${o}: ${lab}" title="${esc(nm)} ${o}: ${lab}"><span class="vtbh l" data-e="l"></span><span class="vtbn">${o}</span><span class="vtbh r" data-e="r"></span></button>`}).join('');
}
// on the strip of pictures: where the moving camera's court was lost (drawings hidden there) and where the video cuts
function vGaps(){
 const box=$('#vgaps'),c=VS.it&&VS.it.calib,d=vDur();if(!box)return;
 if(!c||(c.mode!=='track'&&c.mode!=='scenes')||!(d>0)){box.innerHTML='';return}
 const st=Math.max(.04,d/600),G=[];let g0=null;
 for(let t=0;t<=d+1e-6;t+=st){const miss=!vHalfAt(Math.min(t,d-.001));if(miss&&g0==null)g0=t;if(!miss&&g0!=null){G.push([g0,t]);g0=null}}
 if(g0!=null)G.push([g0,d]);
 const msg='Feld hier nicht erkannt. Neu erkennen oder anpassen';
 box.innerHTML=G.map(([a,b])=>`<button class="vgap" data-t="${a.toFixed(2)}" style="left:${a/d*100}%;width:${Math.max(.4,(b-a)/d*100)}%" title="${msg}" aria-label="${msg}: ${fmtT(a)} bis ${fmtT(b)}"></button>`).join('')
  +c.keys.filter(k=>k.cut!=null).map(k=>`<span class="vcut" style="left:${k.cut/d*100}%" title="Schnitt bei ${fmtT(k.cut)}"></span>`).join('');
}
$('#vgaps').addEventListener('click',e=>{const b=e.target.closest('.vgap');if(!b)return;vPause();vSeek(+b.dataset.t+.02);toast('Feld hier nicht erkannt. Neu erkennen oder anpassen')});
function vHead(){const d=vDur()||1,t=vT();$('#vhead').style.left=(t/d*100)+'%';
 if((VS.tlz||1)>1&&!VS.tl&&!VS.tb){const el=$('#vtl'),x=10+t/d*$('#vtli').offsetWidth;if(x<el.scrollLeft+24||x>el.scrollLeft+el.clientWidth-24)el.scrollLeft=Math.max(0,x-el.clientWidth*.3)}const s=$('#vseek');s.max=d.toFixed(2);if(document.activeElement!==s)s.value=t.toFixed(2);$('#vp-time').textContent=HUDV.hund?fmtT2(t)+' / '+fmtT2(d):fmtT(t)+' / '+fmtT(d)}
async function vThumbs(){
 const tok=++VS.tok,d=vDur();if(!(d>0)||!VS.url)return;
 VS.thumbs.forEach(u=>URL.revokeObjectURL(u));VS.thumbs=[];
 const n=Math.min(60,Math.max(1,Math.ceil(d/2))),box=$('#vthumbs');box.innerHTML='';
 const v2=document.createElement('video');v2.muted=true;v2.preload='auto';v2.src=VS.url;
 try{await new Promise((res,rej)=>{v2.onloadeddata=res;v2.onerror=rej;setTimeout(rej,15000)})}catch(e){return}
 const w=96,h=Math.max(20,Math.round(96*VS.vh/VS.vw)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 for(let i=0;i<n;i++){
  if(tok!==VS.tok)return;
  try{await new Promise((res,rej)=>{v2.onseeked=res;v2.onerror=rej;v2.currentTime=Math.min(d-.05,(i+.5)*d/n);setTimeout(res,4000)})}catch(e){break}
  x.drawImage(v2,0,0,w,h);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.6));if(!b||tok!==VS.tok)return;
  const u=URL.createObjectURL(b);VS.thumbs.push(u);const im=new Image();im.alt='';im.src=u;box.appendChild(im);
 }
 v2.removeAttribute('src');v2.load();
}
// scene panel
function vSceneBox(){
 const f=fr(),box=$('#vscene');box.hidden=!f;if(!f)return;
 const ae=document.activeElement;
 if(ae!==$('#vs-t0'))$('#vs-t0').value=fmtT(f.t0);if(ae!==$('#vs-t1'))$('#vs-t1').value=fmtT(f.t1);
 $('#vs-fz').checked=f.freeze>0;$('#vs-fzl').hidden=!(f.freeze>0);if(f.freeze>0){$('#vs-fzd').value=f.freeze;$('#vs-fzv').textContent=f.freeze+' s'}
 $('#vs-rv').value=num(f.reveal,600);$('#vs-rvv').textContent=(num(f.reveal,600)/1000).toFixed(1).replace('.',',')+' s';
 box.querySelector('h3').textContent=`Szene ${B.cur+1} von ${B.frames.length}`;
}
function newScene(t){const d=vDur()||4;let t0=Math.max(0,+t.toFixed(2)),t1=Math.min(d,t0+4);if(t1-t0<1){t0=Math.max(0,t1-4)}return {id:'s'+uid(),t0,t1:+t1.toFixed(2),freeze:0,reveal:600,tokens:[],lines:[]}}
function vEnsureScene(make){
 const t=vT();if(onAt(fr(),t))return true;
 const j=B.frames.findIndex(f=>onAt(f,t));if(j>=0){B.cur=j;selId=null;return true}
 if(!make)return false;
 pushUndo(snap());B.frames.push(newScene(t));B.cur=B.frames.length-1;selId=null;vFrames();vSceneBox();return true;
}

// ---------- playing, freeze frames, keeping the overlay on the frame
function vTick(){
 if(!VS.it)return;
 if(VS.trk&&!VS.trk.bg){vHead();return}
 const t=vv.currentTime||0;
 if(VS.frz){if(performance.now()-VS.frz.at>=VS.frz.dur){VS.frz=null;vPlayBtn();vv.play().catch(()=>{})}}
 else if(!vv.paused){
  for(const f of B.frames)if(f.freeze>0&&!VS.done.has(f.id)&&VS.lastT<f.t0&&t>=f.t0){
   VS.done.add(f.id);vv.pause();VS.frz={id:f.id,t:f.t0,at:performance.now(),dur:Math.max(f.freeze*1000,vRevealDur(f))};vv.currentTime=f.t0;vPlayBtn();break}
  const f=fr();if(VS.loop&&f&&t>=f.t1){vv.currentTime=f.t0;VS.done.delete(f.id);VS.lastT=f.t0-.001}
 }
 if(!VS.frz)VS.lastT=t;
 if(!drag&&!draft&&!VS.drag&&!onAt(fr(),vT())){const j=B.frames.findIndex(f=>onAt(f,vT()));if(j>=0&&j!==B.cur){B.cur=j;selId=null;renderSel();vSceneBox();$$('.vclip').forEach(b=>b.setAttribute('aria-current',+b.dataset.si===B.cur))}}
 vDraw();vHead();
 if(VS.exp)vExpFrame();
}
function vLoop(){
 const g=++VS.gen;
 const go=()=>{if(g!==VS.gen)return;vTick();if(vv.paused&&!VS.frz)return;
  if(!vv.paused&&!VS.frz&&vv.requestVideoFrameCallback)vv.requestVideoFrameCallback((n,m)=>{if(VS.mm&&m.presentedFrames>VS.mm.presentedFrames){const dt=(m.mediaTime-VS.mm.mediaTime)/(m.presentedFrames-VS.mm.presentedFrames);if(dt>.004&&dt<.2)VS.fps=Math.round(1/dt)}VS.mm=m;go()});
  else requestAnimationFrame(go)};
 go();
}
function vPlayBtn(){const on=!vv.paused||!!VS.frz,b=$('#vp-play');if(!b.firstChild||(b.dataset.pp||'play')!==(on?'pause':'play'))setPP(b,on);b.setAttribute('aria-label',on?'Anhalten (Leertaste)':'Abspielen (Leertaste)')}
function vPlay(){
 if(!VS.it)return;if(VS.mode)vCalCancel();
 if(!vv.paused||VS.frz){vPause();return}
 if(vv.ended||vv.currentTime>=vDur()-.05)vv.currentTime=0;
 VS.lastT=(vv.currentTime||0)-.001;{const l=selId&&fr()&&fr().lines.find(x=>x.id===selId);if(!(l&&ACT.has(l.k))){selId=null;renderSel()}}vv.play().then(vLoop,()=>toast('Abspielen nicht möglich'));
}
function vPause(){const z=VS.frz;VS.frz=null;vv.pause();if(z)vv.currentTime=z.t;vPlayBtn();vDraw()}
function vSeek(t){VS.frz=null;const d=vDur();t=clampN(t,0,Math.max(0,d-.001));vv.currentTime=t;for(const f of B.frames)if(f.t0>=t-.001)VS.done.delete(f.id);else VS.done.add(f.id);VS.lastT=t-.001;vPlayBtn();vHead()}
vv.addEventListener('play',()=>{vPlayBtn();vLoop()});
vv.addEventListener('pause',()=>{vPlayBtn();vDraw()});
vv.addEventListener('seeked',()=>{if(vv.paused){vTick()}});
vv.addEventListener('timeupdate',()=>{if(vv.paused)vHead()});
vv.addEventListener('ended',()=>{vPlayBtn()});
addEventListener('resize',()=>{if(VX&&VS.it){vFrames();vDraw()}});

// ---------- pointer input on the video and the mini board
function vEvtUV(e){const m=vsv.getScreenCTM();if(!m)return null;const p=vsv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());return [q.x/VS.vw,q.y/VS.vh]}
function vPt(e){
 const uv=vEvtUV(e);if(!uv||uv[0]<0||uv[1]<0||uv[0]>1||uv[1]>1)return null;
 const C=vCal(vT());if(!C)return null;const p=VM.toCourt(C,uv);if(!p)return null;
 const {w,h}=COURT[B.court];return p[0]<-12||p[1]<-12||p[0]>w+12||p[1]>h+12?null:p;
}
function vPpu(p){const C=vCal(vT());return C?Math.max(.3,vScale(C,p)*vK()):4}
function vDown(e,where){
 if(!VS.it)return false;
 if(!vv.paused||VS.frz)vPause();
 if(where==='v'){if(VS.mode){vCalDown(e);return false}if(!vCal(vT())){toast('Erst das Feld erkennen oder von Hand einmessen');return false}}
 const p=where==='v'?vPt(e):ctmPt(vbd,e);if(!p)return false;
 if(tool==='zone'){vEnsureScene(true);VS.drag={k:'zone',pts:[clampP(p)],el:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();return false}
 if(tool==='grp'){if(!vEnsureScene(false)){toast('Hier gibt es keine Szene zum Verschieben');return false}VS.drag={k:'grp',p0:p,orig:clone(fr()),s:snap(),m:false,el:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();return false}
 if(tool==='sel'){if(!vEnsureScene(false)){selId=null;renderSel();vDraw();return false}return true}
 vEnsureScene(true);return true;
}
function vMove(e,where){
 const D=VS.drag;
 if(!D){if(where==='v'&&e.pointerType==='mouse'){if(VS.mode==='col'){vColMove(e);return}vsv.classList.toggle('nope',!VS.mode&&!!VS.it&&tool!=='sel'&&!vPt(e))}return}
 if(D.k==='cp'){vCalMove(e);return}
 if(D.k==='col'){vColMove(e);return}
 const p=where==='v'?vPt(e):ctmPt(vbd,e);if(!p)return;
 if(D.k==='zone'){const q=clampP(p);if(dist(q,lastPt(D.pts))>1)D.pts.push(q);reqDraw();return}
 if(D.k==='grp'){const dx=p[0]-D.p0[0],dy=p[1]-D.p0[1],f=fr(),o=D.orig;
  f.tokens.forEach((t,i)=>{t.x=R(o.tokens[i].x+dx);t.y=R(o.tokens[i].y+dy)});f.lines.forEach((l,i)=>{l.pts=o.lines[i].pts.map(q=>[R(q[0]+dx),R(q[1]+dy)])});D.m=true;reqDraw()}
}
function vUp(){
 const D=VS.drag;if(!D)return;VS.drag=null;
 if(D.k==='cp'){vCalUp();return}
 if(D.k==='col'){vColUp();return}
 if(D.k==='zone'){const pts=rdp(D.pts,.8);let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-q[0]*p[1]}
  if(pts.length>=3&&Math.abs(a)/2>12)mutate(()=>{fr().lines.push({id:'z'+uid(),k:'free',zone:true,c:'f',order:1,pts:pts.map(q=>[R(q[0]),R(q[1])])})});else vDraw();return}
 if(D.k==='grp'&&D.m){pushUndo(D.s);vRender()}
}
const VSURF={el:vsv,pt:e=>vPt(e),ppu:p=>vPpu(p),snap:p=>22/vPpu(p),down:e=>vDown(e,'v')};
const MSURF={el:vbd,pt:e=>ctmPt(vbd,e),ppu:()=>ctmPpu(vbd),down:e=>vDown(e,'m')};
addSurface(VSURF);addSurface(MSURF);
for(const [el,w] of [[vsv,'v'],[vbd,'m']]){el.addEventListener('pointermove',e=>vMove(e,w));el.addEventListener('pointerup',vUp);el.addEventListener('pointercancel',vUp)}
vsv.addEventListener('pointerleave',()=>vsv.classList.remove('nope'));

// ---------- finding the court: a worker made from the source of the geometry and detection modules
let VW=null,VWbad=false;
function vWorker(){
 if(VW||VWbad)return VW;
 try{
  const src=`${VMATH}\n${VDETECT}\n${VFIELD}\nconst M=VMATH(),D=VDETECT(M),F=VFIELD(M,D);\nonmessage=e=>{const {id,fn,img,opts}=e.data;let r;try{r=(D[fn]?D:F)[fn](img,opts)}catch(err){r={error:String(err&&err.message||err)}}postMessage({id,r})};`;
  VW=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
  VW.onmessage=e=>{const p=VS.wp.get(e.data.id);if(p){VS.wp.delete(e.data.id);p.res(e.data.r)}};
  VW.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();VWbad=true;try{VW.terminate()}catch(_){}VW=null;for(const [id,p] of VS.wp){VS.wp.delete(id);p.local()}};
 }catch(e){VWbad=true;VW=null}
 return VW;
}
const vLocal=()=>VS.D||(VS.D=VDETECT(VM));
const vLocalF=()=>VS.F||(VS.F=VFIELD(VM,vLocal()));
function vWork(fn,img,opts){
 return new Promise((res,rej)=>{
  const local=()=>setTimeout(()=>{try{const o=vLocal();res((o[fn]?o:vLocalF())[fn](img,opts))}catch(e){rej(e)}},40);
  const w=vWorker();if(!w){local();return}
  const id=++VS.wid;VS.wp.set(id,{res,rej,local});w.postMessage({id,fn,img,opts});
 });
}
function vWorkStop(){if(VW){try{VW.terminate()}catch(e){}VW=null}for(const [id,p] of VS.wp){VS.wp.delete(id);p.rej(new Error('abgebrochen'))}}
// the current picture, at most 640 px on its long side
function vGrab(max=640){
 const s=Math.min(1,max/Math.max(VS.vw,VS.vh)),w=Math.max(16,Math.round(VS.vw*s)),h=Math.max(16,Math.round(VS.vh*s)),c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(vv,0,0,w,h);const d=x.getImageData(0,0,w,h);return {data:d.data,width:w,height:h};
}
function vBusy(txt){const b=$('#vbusy');b.hidden=!txt;if(txt)$('#vbusy-t').textContent=txt;else vBusyCols(null)}
async function vDetect(){
 if(!VS.it||!(vv.readyState>=2)){toast('Das Video lädt noch');return}
 vPause();vCalCancel(true);vBusy('Feld wird erkannt…');
 const it=VS.it,lens=$('#v-wide').checked?'wide':'normal',t=vT();
 const pal=vPalOpts();
 let r;try{r=await vWork('calibrate',vGrab(),{model:courtLines(2),lens,...(pal?{pal}:{})})}catch(e){vBusy('');return}
 vBusy('');if(VS.it!==it)return;
 // the picked colours: a floor area of its own colour found on the way (a painted zone) is kept for next time
 const ps=r&&r.stats&&r.stats.pal,by=pal&&r&&r.byPal&&!(ps&&(ps.weak||ps.fail));
 if(pal&&r&&r.pal&&r.pal.add&&r.pal.add.length&&it.calib.pal){const P=it.calib.pal,fa=(P.fa||[]).slice();for(const a of r.pal.add)if(P.f.length+fa.length<4&&![...P.f,...fa].some(c=>vLocal().gdist(a,c)<24))fa.push(a);if(fa.length){P.fa=fa;vPalShow()}}
 if(pal&&ps&&(ps.weak||ps.fail))setTimeout(()=>toast(ps.weak?'Mit deinen Farben waren kaum Linien zu sehen, deshalb ohne Farben gesucht. „Farben ändern“ prüft die Vorschau.':'Mit deinen Farben kein sicheres Ergebnis, deshalb ohne Farben gesucht'),2700);
 // a weak result is still shown for a check: often it is nearly right, and pulling a few handles is quicker than 4 taps
 if(!r||r.error||!r.H||!(r.conf>=.3)){VS.lc=null;toast('Feld nicht erkannt. Bitte 4 Punkte von Hand antippen');vStartPick();return}
 VS.lc=r.conf>=.5?{lineColor:r.lineColor||null,minContrast:r.minContrast||null}:null;
 const key={t:+t.toFixed(2),H:r.H,conf:+r.conf.toFixed(3),src:'auto'};
 if(r.conf>=.8&&it.court==='half'){vSetCal([key],r.k1||0,'static');toast(`Feld erkannt (sicher, ${Math.round(r.conf*100)} %)${by?', mit deinen Farben':''}`);vFlash()}
 else{VS.mode='ask';VS.ask={key,k1:r.k1||0,old:clone(it.calib),low:r.conf<.5};vSetCal([key],r.k1||0,'static',true);vAskBar()}
}
function vSetCal(keys,k1,mode,noSave){const c=VS.it.calib;c.keys=keys;c.k1=+(+k1||0).toFixed(3);c.mode=mode;c.lens=$('#v-wide').checked?'wide':'normal';VS.cC=null;if(!noSave)vSaveSoon();vCalStatus();vGaps();vDraw()}
function vFlash(){VS.flash=performance.now();vDraw();setTimeout(()=>{VS.flash=0;vDraw()},1600)}
function vAskBar(){
 const full=VS.it.court==='full';VS.askExp=false;$('#vask-ok').textContent='Passt';$('#vask-adj').hidden=false;$('#vask').hidden=VS.mode!=='ask';$('#vask-side').hidden=!full;
 $('#vask-t').textContent=VS.ask&&VS.ask.low?'Unsicher erkannt. Liegen die hellblauen Linien auf den Feldlinien? Sonst „Anpassen“ und Griffe ziehen, oder „Verwerfen“ und von Hand einmessen.':full?`Passt das? Die hellblauen Linien sollten auf den Feldlinien liegen. Der Korb im Video ist auf der Tafel ${VS.it.side==='links'?'links':'rechts'}.`:'Passt das? Die hellblauen Linien sollten auf den Feldlinien liegen.';
 vDraw();
}
// calibrating by hand: tap a point, say which one it is; from 4 points on, every handle can be pulled and more points
// can be added. The fit is a real camera (focal length, position, turn), so 4 points cannot tilt the floor anyhow,
// and the court lines then snap onto the floor lines of the picture.
let vPtsC=null;
// points of the whole floor in half-court units (h), where they are on the picker's full-court diagram (b), their name
function vPts(){
 const side=VS.it&&VS.it.court==='full'?VS.it.side:'rechts';if(vPtsC&&vPtsC.side===side)return vPtsC.P;
 const S=VM.SIDE[side],bd=h=>{const q=VM.app(S,h[0],h[1]);return [q[0]/q[2],q[1]/q[2]]},P=[];
 const add=(n,h,far)=>{const b=bd(h),ud=b[1]<75?'oben':'unten',k=b[0]>140?'Rechter Korb':'Linker Korb';
  let m=n.replace(/\b(links|rechts)\b/,ud);
  if(h[1]===140)m=m;else if(/^Mittelkreis vorne/.test(n))m=`Mittelkreis, Seite ${b[0]>140?'rechter':'linker'} Korb`;else m=`${k}: ${m}`;
  P.push({n:m,h,b,far})};
 for(const [n,h] of COURT_PTS)add(n,h,false);
 for(const [n,h] of COURT_PTS)if(h[1]!==140)add(n,[150-h[0],280-h[1]],true);
 P.forEach(p=>{p.mir=P.findIndex(q=>Math.abs(q.h[0]-(150-p.h[0]))<.01&&Math.abs(q.h[1]-p.h[1])<.01)});
 vPtsC={side,P};return P;
}
// floor lines of both halves (the far half helps when it is in the picture)
function vCalModel(){const L=courtLines(2);return L.concat(L.filter(m=>m.id!=='mittellinie').map(m=>({...m,id:m.id+'-2',pts:m.pts.map(([x,y])=>[150-x,280-y])})))}
function vStartPick(){vPause();VS.mode='pick';VS.cal={pins:[],pending:null,H:null,k1:VS.it.calib.k1||0,old:clone(VS.it.calib),fromPick:true,snap:0,bad:-1};$('#vask').hidden=true;vCalBar();vDraw()}
function vStartAdjust(){
 const Hh=VS.mode==='ask'&&VS.ask?(VS.ask.scenes&&vHalfAt(vT())||VS.ask.key.H):vHalfAt(vT());if(!Hh){vStartPick();return}
 const old=VS.mode==='ask'&&VS.ask?VS.ask.old:clone(VS.it.calib);
 vPause();VS.mode='adjust';VS.cal={pins:[],pending:null,H:Hh,k1:VS.it.calib.k1||0,old,snap:0,bad:-1};$('#vask').hidden=true;vCalBar();vDraw();vFieldLook(Hh,VS.cal.k1);
}
function vCalBar(){
 const c=VS.cal,m=VS.mode,bar=$('#vcal');bar.hidden=!(m==='pick'||m==='adjust');if(bar.hidden)return;const P=vPts();
 $('#vcal-t').textContent=c.pending?'Welcher Punkt ist das? Im Plan auswählen.'
  :m==='pick'?`Punkt ${c.pins.length+1} von 4: Tippe auf eine gut sichtbare Ecke oder Kreuzung der Feldlinien, die Punkte möglichst weit auseinander.`
  :c.busy?'Linien werden eingerastet…'
  :c.bad>=0&&c.pins[c.bad]?`„${P[c.pins[c.bad].i].n}“ passt nicht zu den anderen Punkten. Griff genau auf die Stelle ziehen oder den Punkt entfernen.`
  :c.snap>0?'Eingerastet: Die Linien liegen auf dem Boden, das Gitter zeigt seine Neigung. Bei Bedarf Griffe ziehen oder weitere Punkte antippen, dann „Fertig“.'
  :c.snap<0?'Nicht sicher eingerastet. Tippe weitere Punkte an (weit auseinander, z. B. Ecken oder Mittellinie) oder ziehe die Griffe genau auf die Linien.'
  :'Griffe auf die passenden Stellen im Bild ziehen. Die Linien rasten ein. Für weitere Punkte ins Bild tippen.';
 $('#vcal-undo').hidden=!(c.pins.length&&(m==='pick'||c.fromPick));$('#vcal-done').hidden=m!=='adjust';
 const was=!$('#vptpick').hidden;$('#vptpick').hidden=!c.pending;if(c.pending){vPickList();if(!was)$('#vptpick').scrollIntoView({block:'nearest',behavior:rmo()?'auto':'smooth'})}
}
function vPickList(){
 const used=new Set(VS.cal.pins.map(p=>p.i)),P=vPts();
 $('#vptsvg').setAttribute('viewBox','-8 -8 296 166');
 $('#vptsvg').innerHTML=courtMarkup('full')+P.map((p,i)=>`<g class="pp${used.has(i)?' used':''}${p.far?' far':''}" data-pi="${i}"><title>${esc(p.n)}</title><circle cx="${p.b[0].toFixed(2)}" cy="${p.b[1].toFixed(2)}" r="5.2"/></g>`).join('');
 // near half first: most pictures show it
 $('#vplist').innerHTML=P.map((p,i)=>[p,i]).sort((x,y)=>x[0].far-y[0].far).map(([p,i])=>`<button data-pi="${i}"${used.has(i)?' disabled':''}>${esc(p.n)}</button>`).join('');
}
function vCalDown(e){
 if(VS.mode==='col'){vColDown(e);return}
 const uv=vEvtUV(e);if(!uv)return;const c=VS.cal;
 if(VS.mode==='pick'){if(uv[0]<0||uv[1]<0||uv[0]>1||uv[1]>1)return;c.pending=uv;vCalBar();vDraw();return}
 if(VS.mode==='adjust'){const h=e.target.closest('[data-cp]');
  if(!h){if(c.busy||uv[0]<0||uv[1]<0||uv[0]>1||uv[1]>1)return;c.pending=uv;vCalBar();vDraw();return}
  const i=+h.dataset.cp;c.pending=null;$('#vptpick').hidden=true;
  VS.drag={k:'cp',i,H0:c.H,el:vsv};vsv.setPointerCapture(e.pointerId);e.preventDefault();vCalMove(e)}
}
const vUnd=(uv,k1)=>k1?VM.undist1(uv[0],uv[1],k1,VS.vw/VS.vh):uv;
// the camera that fits the pinned points; with fewer than 4 the other points of the last fit hold their places
// (a pulled handle bends the picture of the court smoothly instead of throwing it around)
function vFitPins(H0,pins,k1){
 const P=vPts(),a=[],b=[],W=[];for(const p of pins){a.push(P[p.i].h);b.push(vUnd(p.img,k1));W.push(10)}
 if(H0){const w=pins.length>=4?.1:1;P.forEach((p,i)=>{if(p.far||pins.some(q=>q.i===i))return;const q=VM.app(H0,p.h[0],p.h[1]);if(q[2]>1e-9){a.push(p.h);b.push([q[0]/q[2],q[1]/q[2]]);W.push(w)}})}
 if(a.length<4)return null;
 let r=null;try{r=VM.fitCam(a,b,W,VS.vw/VS.vh,H0,.05)}catch(e){}
 if(r&&r.H&&r.H.every(Number.isFinite))return {H:r.H,cam:true};
 const H=VM.fromPoints(a,b,W);return H?{H,cam:false}:null;
}
const vUpr=(H,k1,h)=>VM.upright({H,k1,A:VS.vw/VS.vh},h,VS.vw,VS.vh);
function vCalMove(e){
 const D=VS.drag,c=VS.cal,uv=vEvtUV(e);if(!D||!uv)return;const q=[clampN(uv[0],0,1),clampN(uv[1],0,1)];
 const j=c.pins.findIndex(p=>p.i===D.i);if(j>=0)c.pins[j].img=q;else c.pins.push({i:D.i,img:q});
 const F=vFitPins(D.H0,c.pins,c.k1);if(F&&vUpr(F.H,c.k1,vPts()[D.i].h)){c.H=F.H;c.snap=0}
 vLoupe(e,q);vDraw();
}
// how far each pin is from where the fitted court puts its point (screen pixels); with 5 points and more a wrong one shows
function vCalCheck(){
 const c=VS.cal;if(!c||!c.H)return;c.bad=-1;if(c.pins.length<5)return;
 const P=vPts(),C=vHalfC(c.H,c.k1),k=vK();let worst=22;
 c.pins.forEach((p,j)=>{const q=VM.toImage(C,P[p.i].h),d=q?Math.hypot((q[0]-p.img[0])*VS.vw,(q[1]-p.img[1])*VS.vh)*k:1e9;if(d>worst){worst=d;c.bad=j}});
}
// line snapping in the worker: the camera fit again, now with the floor lines of the picture; the tapped points may
// move by about a fingertip. Kept only when the lines are clearly found and no pin has to move far.
async function vCalUp(){
 $('#vloupe').hidden=true;const c=VS.cal;if(!c||!c.H)return;
 if(!c.pins.length||!(vv.readyState>=2)){vCalCheck();vCalBar();vDraw();return}
 const it=VS.it,H0=c.H,P=vPts(),img=vGrab(),pins=c.pins.map(p=>({court:P[p.i].h,img:p.img})),sig=clampN(7/vK()*img.width/VS.vw,1.5,10);
 c.busy=true;vCalBar();let r=null;
 try{r=await vWork('refine',img,{model:vCalModel(),H:H0,k1:c.k1,gate:24,camera:true,pins,pinSig:sig,polish:.5,level:.05,gates:[16,8,4,3,2],...(VS.lc||{}),...(vPalOpts()?{pal:vPalOpts()}:{})})}catch(e){}
 if(VS.it!==it||VS.cal!==c)return;c.busy=false;
 if(c.H!==H0){vCalBar();return}
 let ok=false;
 if(r&&r.H&&!r.error&&r.conf>=.45&&r.H.every(Number.isFinite)){
  const C=vHalfC(r.H,c.k1),k=vK();let worst=0;
  for(const p of c.pins){const q=VM.toImage(C,P[p.i].h);worst=Math.max(worst,q?Math.hypot((q[0]-p.img[0])*VS.vw,(q[1]-p.img[1])*VS.vh)*k:1e9)}
  if(worst<30&&c.pins.every(p=>vUpr(r.H,c.k1,P[p.i].h))){ok=true;c.H=r.H;c.conf=r.conf;for(const p of c.pins){const q=VM.toImage(C,P[p.i].h);if(q)p.img=q}}}
 c.snap=ok?1:c.pins.length>=4?-1:0;vCalCheck();vCalBar();vDraw();
}
function vLoupe(e,uv){
 const L=$('#vloupe'),st=$('#vstage').getBoundingClientRect(),x=L.getContext('2d'),z=2.5,S=180;
 L.hidden=false;const k=vK(),src=S/(z*k);x.clearRect(0,0,S,S);
 try{x.drawImage(vv,uv[0]*VS.vw-src/2,uv[1]*VS.vh-src/2,src,src,0,0,S,S)}catch(_){}
 x.strokeStyle='#ffd400';x.lineWidth=2;x.beginPath();x.moveTo(S/2-14,S/2);x.lineTo(S/2+14,S/2);x.moveTo(S/2,S/2-14);x.lineTo(S/2,S/2+14);x.stroke();
 let lx=e.clientX-st.left-75,ly=e.clientY-st.top-190;if(ly<4)ly=e.clientY-st.top+40;L.style.left=clampN(lx,4,st.width-154)+'px';L.style.top=clampN(ly,4,Math.max(4,st.height-154))+'px';
}
// a 1 m grid on the floor while calibrating: the floor's tilt shows at a glance
let VGRID=null;
function vGridSvg(Hh,k1){
 if(!VGRID){VGRID=[];for(let x=0;x<=150;x+=10)VGRID.push([[x,0],[x,280]]);for(let y=0;y<=280;y+=10)VGRID.push([[0,y],[150,y]])}
 const C=vHalfC(Hh,k1);return `<path class="vgrid" d="${VGRID.map(p=>pd(vProj(C,p,false),false)).join('')}"/>`;
}
function vCalSvg(k){
 if(VS.mode==='col')return vColSvg(k);
 const c=VS.cal,m=VS.mode;let s='';
 if(m==='ask'&&VS.ask)return vCourtSvg(VS.ask.scenes&&vHalfAt(vT())||VS.ask.key.H,VS.ask.k1);
 if(c.H&&(m==='adjust'||c.pins.length>=4))s+=vGridSvg(c.H,c.k1)+(c.fd&&m==='adjust'?vCourtSvgFD(c.H,c.k1,c.fd):vCourtSvg(c.H,c.k1,true));
 if(m==='pick'){const r=9/k;for(const [j,p] of c.pins.entries()){const x=p.img[0]*VS.vw,y=p.img[1]*VS.vh;s+=`<g class="cp pin"><circle class="hv" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><text x="${(x+12/k).toFixed(1)}" y="${(y-12/k).toFixed(1)}" style="font-size:${(15/k).toFixed(1)}px">${j+1}</text></g>`}}
 if(c.pending){const x=c.pending[0]*VS.vw,y=c.pending[1]*VS.vh,a=16/k;s+=`<path class="vsnap" d="M${x-a} ${y}H${x+a}M${x} ${y-a}V${y+a}"/><circle class="vsnap" cx="${x}" cy="${y}" r="${(10/k).toFixed(1)}"/>`}
 return s;
}
// handles: pinned points first, then the court's points in the picture, without crowding
function vCalHandles(k){
 if(VS.mode!=='adjust'||!VS.cal.H)return '';const c=VS.cal,C=vHalfC(c.H,c.k1),R1=22/k,R2=8/k,P=vPts(),at=[];let s='';
 const one=(i,u,pin,bad)=>{if(at.some(q=>Math.hypot(q[0]-u[0]*VS.vw,q[1]-u[1]*VS.vh)<R1*1.3))return;at.push([u[0]*VS.vw,u[1]*VS.vh]);
  s+=`<g class="hd cp${pin?' pin':''}${bad?' bad':''}" data-cp="${i}" transform="translate(${(u[0]*VS.vw).toFixed(1)} ${(u[1]*VS.vh).toFixed(1)})"><title>${esc(P[i].n)}</title><circle r="${R1.toFixed(1)}" class="hh"/><circle r="${R2.toFixed(1)}" class="hv"/></g>`};
 c.pins.forEach((p,j)=>one(p.i,p.img,true,j===c.bad));
 P.forEach((p,i)=>{if(c.pins.some(x=>x.i===i))return;const q=VM.toImage(C,p.h);if(!q||q[0]<.01||q[1]<.01||q[0]>.99||q[1]>.99)return;one(i,q,false,false)});
 return s;
}
// three points on one floor line say nothing about the fourth direction
function vCollinear(pins){const P=vPts(),P_=pins.map(p=>P[p.i].h);for(let a=0;a<P_.length;a++)for(let b=a+1;b<P_.length;b++)for(let c=b+1;c<P_.length;c++){const A=P_[a],B_=P_[b],C=P_[c],ar=Math.abs((B_[0]-A[0])*(C[1]-A[1])-(B_[1]-A[1])*(C[0]-A[0]));if(ar<.04*dist(A,B_)*dist(A,C)+1)return true}return false}
// fit the camera to the pins; when the floor would be seen from below, left and right were mixed up: try mirrored names
function vCalFit(H0){
 const c=VS.cal,P=vPts(),ok=F=>F&&c.pins.every(p=>vUpr(F.H,c.k1,P[p.i].h));
 let F=vFitPins(H0,c.pins,c.k1);
 if(!ok(F)&&!H0){const mp=c.pins.map(p=>({...p,i:P[p.i].mir}));
  const F2=mp.every(p=>p.i>=0)&&vFitPins(null,mp,c.k1);
  if(ok(F2)){c.pins=mp;F=F2;toast('Links und rechts waren vertauscht. Die Punkte sind jetzt gespiegelt zugeordnet.')}}
 if(!ok(F)){c.pins.pop();toast('Die Punkte passen nicht zusammen. Ist einer falsch zugeordnet? Bitte den letzten Punkt neu setzen.');return false}
 c.H=F.H;c.snap=0;VS.mode='adjust';vCalUp();return true;
}
function vPickPoint(i){
 const c=VS.cal;if(!c||!c.pending)return;if(c.pins.some(p=>p.i===i))return;
 if(c.pins.length<4&&VS.mode==='pick'&&vCollinear([...c.pins,{i}])){toast('Dieser Punkt liegt mit zwei anderen auf einer Linie. Bitte einen Punkt abseits davon wählen, z. B. an der Freiwurflinie.');return}
 c.pins.push({i,img:c.pending});c.pending=null;$('#vstage').scrollIntoView({block:'nearest',behavior:rmo()?'auto':'smooth'});
 if(VS.mode==='adjust'&&c.pins.length<4){const F=vFitPins(c.H,c.pins,c.k1);if(F&&vUpr(F.H,c.k1,vPts()[i].h))c.H=F.H;vCalUp()}
 else if(c.pins.length>=4)vCalFit(VS.mode==='adjust'?c.H:null);
 vCalBar();vDraw();
}
function vCalUndo(){
 const c=VS.cal;if(!c)return;c.pending=null;c.pins.pop();
 if(VS.mode==='adjust'&&c.fromPick){if(c.pins.length>=4)vCalFit(null);else{VS.mode='pick';c.H=null;c.snap=0;c.bad=-1}}
 vCalBar();vDraw();
}
function vCalDone(){
 if(VS.mode==='ask'&&VS.ask){const a=VS.ask;VS.mode=null;VS.ask=null;$('#vask').hidden=true;if(a.scenes){vCalStatus();vDraw()}else vSetCal([a.key],a.k1,'static');vFlash();toast('Feld übernommen');return}
 const c=VS.cal;if(VS.mode!=='adjust'||!c||!c.H)return;
 VS.mode=null;VS.cal=null;$('#vcal').hidden=true;$('#vptpick').hidden=true;
 const it=VS.it,m=it.calib.mode,K=it.calib.keys;
 if((m==='scenes'||m==='track')&&K.length>1){const t=+vT().toFixed(3),k={t,H:c.H,conf:.95,src:'hand'},pk=K.filter(x=>x.t<=t).pop();if(pk&&pk.pl)k.pl=pk.pl;
  vSetCal(K.filter(x=>Math.abs(x.t-t)>=.05).concat([k]).sort((a,b)=>a.t-b.t),c.k1,'scenes');toast('Bild korrigiert. Die Bilder davor und danach werden neu verfolgt');vFieldFrom(t);return}
 vSetCal([{t:+vT().toFixed(2),H:c.H,conf:Math.max(.9,c.conf||0),src:'manual'}],c.k1,'static');toast('Feld eingemessen');
}
function vCalCancel(quiet){
 if(VS.mode==='col'){vColEnd(false);if(!quiet)toast('Farbwahl abgebrochen');return}
 if(!VS.mode)return;const old=VS.mode==='ask'&&VS.ask?VS.ask.old:VS.cal&&VS.cal.old;
 VS.mode=null;VS.cal=null;VS.ask=null;$('#vcal').hidden=true;$('#vask').hidden=true;$('#vptpick').hidden=true;$('#vloupe').hidden=true;
 if(old&&VS.it){VS.it.calib=old;VS.cC=null}vCalStatus();vDraw();if(!quiet)toast('Einmessen abgebrochen');
}
function vCalStatus(){
 const it=VS.it,el=$('#v-calst');if(!it)return;const K=it.calib.keys,k0=K[0];
 const s=!K.length?'none':k0.src==='manual'||K.every(k=>k.conf>=.8)?'ok':'unsure';el.dataset.s=s;
 el.textContent=!K.length?'Feld nicht erkannt':it.calib.mode==='scenes'?vScenesText():it.calib.mode==='track'?`Feld verfolgt (${K.length} Stellen)`:k0.src==='manual'?'Feld von Hand eingemessen':`Feld erkannt (${Math.round(k0.conf*100)} %)`;
 $('#v-calinfo').textContent=!K.length?'Erkenne das Feld, damit die Zeichnungen auf dem Boden liegen. Klappt das nicht, tippe 4 bekannte Punkte von Hand an.'
  :`Die Zeichnungen liegen auf dem Boden.${it.court==='full'?` Der Korb im Video ist auf der Tafel ${it.side==='links'?'links':'rechts'}.`:''}${it.calib.mode==='scenes'?' Neue Szenen werden von selbst nachanalysiert.':' Für Schwenks, Zoom und Schnitte „Feld erkennen“ wählen: Es prüft jede Szene.'}`;
 $('#v-side').hidden=it.court!=='full'||!K.length;$('#v-adjust').disabled=!K.length;
 $('#v-wide').checked=it.calib.lens==='wide';vPalShow();
}

// ---------- storing: only metadata, calibration and drawings; the video file stays on the device
let vST=0;
function vSaveSoon(){clearTimeout(vST);vST=setTimeout(vSaveNow,600)}
function vSaveNow(){
 clearTimeout(vST);const it=VS.it;if(!it)return;
 if(VX)it.scenes=clone(B.frames);it.updatedAt=Date.now();
 if(JSON.stringify(it).length>240000){if(!VS.big){VS.big=1;toast('Das Video hat zu viele Zeichnungen zum Speichern. Bitte Freihand-Linien reduzieren')}return}
 VS.big=0;put('videos',clone(it));
}
function vRefresh(){const v=$('#vempty');if(v&&!v.hidden&&view==='video')vSavedList()}
function vBoardOf(it){return {court:it.court==='full'?'full':'half',frames:(Array.isArray(it.scenes)?it.scenes:[]).map(f=>({...normFrame(clone(f)),id:f.id||'s'+uid(),t0:num(f.t0),t1:num(f.t1,num(f.t0)+4),freeze:num(f.freeze),reveal:num(f.reveal,600)})),cur:0,editId:null,sampleOf:null,meta:META0()}}
async function vFinger(file){
 const MB=1<<20,a=await file.slice(0,MB).arrayBuffer(),b=file.size>MB?await file.slice(Math.max(MB,file.size-MB)).arrayBuffer():new ArrayBuffer(0),
  u=new Uint8Array(a.byteLength+b.byteLength+16);u.set(new Uint8Array(a),0);u.set(new Uint8Array(b),a.byteLength);new DataView(u.buffer).setFloat64(u.length-8,file.size);
 try{const h=await crypto.subtle.digest('SHA-256',u);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 catch(e){let h=2166136261;for(let i=0;i<u.length;i+=7)h=Math.imul(h^u[i],16777619)>>>0;return 'f'+h.toString(16)+'-'+file.size}
}
function vShowEmpty(){$('#vempty').hidden=false;$('#vmain').hidden=true;vSavedList()}
function vSavedList(){
 const L=S.videos.filter(v=>v&&v.kind==='video').sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
 $('#v-saved').innerHTML=L.length?`<h3>Gespeicherte Videos</h3><ul class="vsl">${L.map(v=>{const n=(v.scenes||[]).length;return `<li><span class="vn"><b>${esc(v.title||'Video')}</b><small>${esc(v.media&&v.media.name||'')} · ${fmtT(v.media&&v.media.duration)} · ${n} ${n===1?'Szene':'Szenen'}${v.calib&&v.calib.keys&&v.calib.keys.length?' · Feld eingemessen':''}</small></span><button class="btn" data-vopen="${esc(v.id)}">Datei wählen und öffnen</button><button class="btn icon ghost" data-vshare="${esc(v.id)}" aria-label="„${esc(v.title||'Video')}“ als Datei teilen" data-tip="Als Datei teilen" data-ic="share"></button><button class="btn icon ghost danger" data-vdel="${esc(v.id)}" aria-label="„${esc(v.title||'Video')}“ löschen" data-ic="trash"></button></li>`}).join('')}</ul><p class="vpriv">Zum Weiterarbeiten wählst du die Videodatei erneut aus. Sie wird nie hochgeladen.</p>`:'';
 icons($('#v-saved'));
}
function vErr(html){const e=$('#v-err');e.hidden=!html;e.innerHTML=html||''}
async function vOpenFile(file){
 if(!file)return;const want=VS.want;VS.want=null;vErr('');
 if(file.type&&!/^video\//.test(file.type)&&!/\.(mp4|m4v|webm|mov|mkv|ogv)$/i.test(file.name)){vErr('Das ist keine Videodatei. Bitte ein Video wählen (MP4 oder WebM).');return}
 const url=URL.createObjectURL(file),probe=document.createElement('video');probe.preload='metadata';probe.muted=true;probe.src=url;
 const ok=await new Promise(res=>{probe.onloadedmetadata=()=>res(probe.videoWidth>0);probe.onerror=()=>res(false);setTimeout(()=>res(false),20000)});
 const meta={w:probe.videoWidth,h:probe.videoHeight,duration:+(probe.duration||0).toFixed(2)};probe.removeAttribute('src');probe.load();
 if(!ok){URL.revokeObjectURL(url);vErr('Dieses Format kann der Browser nicht abspielen. Bitte als MP4 speichern.');return}
 const fp=await vFinger(file);
 let it=want?S.videos.find(v=>v.id===want):S.videos.find(v=>v.media&&v.media.fp===fp);
 if(want&&it&&it.media&&it.media.fp!==fp){
  VS.pend={file,url,fp,meta,it};
  vErr(`Diese Datei passt nicht zu „${esc(it.title||'Video')}“ (anderer Inhalt oder andere Länge). Die Zeichnungen liegen dann womöglich falsch.<div class="row"><button class="btn" id="v-anyway">Trotzdem verwenden</button><button class="btn ghost" id="v-asnew">Als neues Video</button></div>`);return}
 if(!it)it=vNewItem(file,fp,meta);
 vUse(it,file,url,fp,meta);
}
function vNewItem(file,fp,meta){return {id:'v'+uid(),kind:'video',title:file.name.replace(/\.[^.]+$/,'').slice(0,80)||'Video',createdAt:Date.now(),updatedAt:Date.now(),court:'half',standard:'fiba',side:'rechts',
 media:{name:file.name,size:file.size,duration:meta.duration,lastModified:file.lastModified||0,w:meta.w,h:meta.h,fp},calib:{lens:'normal',k1:0,mode:'static',keys:[]},scenes:[],style:{w:'M'}}}
function vUse(it,file,url,fp,meta){
 if(VS.url)URL.revokeObjectURL(VS.url);vPause();vCalCancel(true);
 it=clone(it);it.media={...it.media,name:file.name,size:file.size,lastModified:file.lastModified||0,w:meta.w,h:meta.h,duration:meta.duration,fp};
 it.calib=it.calib||{lens:'normal',k1:0,mode:'static',keys:[]};it.calib.keys=Array.isArray(it.calib.keys)?it.calib.keys:[];it.calib.pal=vPalValid(it.calib.pal);it.style=it.style||{w:'M'};
 VS.it=it;VS.url=url;VS.vw=meta.w;VS.vh=meta.h;VS.cC=null;VS.cache.clear();VS.done.clear();VS.frz=null;VS.lc=null;VS.undo=[];VS.redo=[];
 vsv.setAttribute('viewBox',`0 0 ${meta.w} ${meta.h}`);vv.src=url;vv.playbackRate=+$('#vp-rate').value||1;
 B=vBoardOf(it);undo=[];redo=[];selId=null;vCourtNow='';
 $('#vempty').hidden=true;$('#vmain').hidden=false;vErr('');if(HUDREADY)hudFit();
 vv.addEventListener('loadeddata',()=>{vRender(true);vThumbs()},{once:true});
 vRender(true);vSaveNow();
}
function vClose(){
 vSaveNow();vPause();vCalCancel(true);VS.tok++;if(VS.url)URL.revokeObjectURL(VS.url);
 VS.it=null;VS.url=null;vv.removeAttribute('src');vv.load();B={court:'half',frames:[],cur:0,editId:null,sampleOf:null,meta:META0()};undo=[];redo=[];selId=null;
 $('#vthumbs').innerHTML='';vShowEmpty();
}

// ---------- entering and leaving the area: the editor works on the video's scenes meanwhile
function vEnter(){
 if(VX)return;
 VX={saved:{B,undo,redo,selId,tool}};
 B=VS.it?vBoardOf(VS.it):{court:'half',frames:[],cur:0,editId:null,sampleOf:null,meta:META0()};undo=VS.undo;redo=VS.redo;selId=null;vCourtNow='';
 const sb=$('#selbox');$('#vmain .side').prepend(sb);
 setTool(VTOOLS.some(t=>t[0]===tool)?tool:'sel',true);
 dlGet();
 vFillLib();
 if(VS.it){$('#vempty').hidden=true;$('#vmain').hidden=false;if(HUDREADY)hudFit()}else vShowEmpty();
}
function vLeave(){
 if(!VX)return;
 vPause();vCalCancel(true);if(VS.exp)vExpStop(true);vSaveNow();VS.undo=undo;VS.redo=redo;
 const s=VX.saved;VX=null;B=s.B;undo=s.undo;redo=s.redo;selId=s.selId;
 const sb=$('#selbox');$('#v-tafel .side').prepend(sb);sb.hidden=true;
 setTool(TOOLS.some(t=>t[0]===s.tool)?s.tool:'sel',true);syncUndo();
}
// selection panel additions for the video: colour on the floor, zones
function vSel(body,l,t){
 if(l&&l.zone){body.innerHTML=`<p class="selt">Zone</p><p class="info">Eine Fläche auf dem Boden. Ziehen verschiebt sie.</p>`}
 if(l){const v=l.vc&&VCOL[l.vc]?l.vc:'';const before=body.querySelector('.row');
  const html=`<label>Farbe im Video<select id="s-vc"><option value=""${!v?' selected':''}>Automatisch (${VCN[vColOf({...l,vc:''},fr().tokens.find(x=>x.id===l.from))]})</option>${Object.keys(VCOL).map(c=>`<option value="${c}"${c===v?' selected':''}>${VCN[c]}</option>`).join('')}</select></label>`;
  if(before)before.insertAdjacentHTML('beforebegin',html);else body.insertAdjacentHTML('beforeend',html+'<div class="row"><button class="btn ghost danger" id="s-del" data-ic="trash">Entfernen</button></div>')}
 if(l&&ACT.has(l.k)){const ord=body.querySelector('#s-order'),row=ord&&ord.closest('label')?ord.closest('label').nextElementSibling:[...body.querySelectorAll('.row')].pop();
  const html=`<div class="vtim"><p class="selt">Zeit im Video</p><p class="info" id="s-vtinfo">${vTInfo(l)}</p><div class="row"><button class="btn" id="s-vta" title="Taste I">Beginn hier</button><button class="btn" id="s-vtb" title="Taste O">Ende hier</button><button class="btn ghost" id="s-vtx"${vHasT(l)?'':' hidden'}>Automatisch</button></div><p class="info">Video an die Stelle bringen (Komma / Punkt: Bild für Bild), dann „Beginn hier“ oder „Ende hier“. Geht auch beim Abspielen mit den Tasten I und O, oder den Balken unter der Zeitleiste ziehen.</p></div>`;
  if(row)row.insertAdjacentHTML('beforebegin',html);else body.insertAdjacentHTML('beforeend',html)}
}
function vTInfo(l){const f=fr(),x=f&&vTimes(f).find(q=>q.l===l);if(!x)return '';
 return x.own?`${fmtT2(x.a)} bis ${fmtT2(x.b)}. Der Pfeil wächst mit dem Video.`:x.fz?'Automatisch: im Standbild, nach der Nummer.':`Automatisch nach der Nummer: ${fmtT2(x.a)} bis ${fmtT2(x.b)}.`}
// start (w = 'a') or end ('b') of the selected arrow at the play head; null = automatic again
function vSetT(w){
 const f=fr(),l=f&&selId&&f.lines.find(x=>x.id===selId);if(!l||!ACT.has(l.k))return false;
 const t=+vT().toFixed(2),d=vDur()||t+1,x=vTimes(f).find(q=>q.l===l);
 mutate(()=>{
  if(!w){delete l.vt;return}
  let a=vHasT(l)?l.vt[0]:x.a,b=vHasT(l)?l.vt[1]:x.b;const len=b-a>.05?b-a:1;
  if(w==='a'){a=t;if(b<a+.1)b=Math.min(d,a+len)}else{b=t;if(a>b-.1)a=Math.max(0,b-len)}
  if(a<f.t0){if(f.freeze>0)a=f.t0;else f.t0=+a.toFixed(2)}
  if(b<a+.1)b=a+.1;
  if(b>f.t1-.3)f.t1=+Math.min(Math.max(d,b),b+.5).toFixed(2);
  l.vt=[+a.toFixed(2),+b.toFixed(2)];
 });
 const m=!w?'Zeit wieder automatisch':w==='a'?`Pfeil beginnt bei ${fmtT2(t)}`:`Pfeil ist bei ${fmtT2(t)} fertig`;
 toast(m);
 return true;
}
$('#selbody').addEventListener('click',e=>{if(!VX)return;const b=e.target.closest('#s-vta,#s-vtb,#s-vtx');if(!b)return;vSetT(b.id==='s-vta'?'a':b.id==='s-vtb'?'b':null)});
// the arrow bars under the timeline
$('#vtimes').addEventListener('pointerdown',e=>{
 const bt=e.target.closest('.vtb');if(!bt||e.button>0)return;const f=fr(),l=f&&f.lines.find(x=>x.id===bt.dataset.ln);if(!l)return;
 const x=vTimes(f).find(q=>q.l===l),h=e.target.closest('.vtbh');vPause();
 VS.tb={l,f,m:h?h.dataset.e:'m',x0:e.clientX,a:x.a,b:x.b,t0:vT(),s:snap(),moved:false};
 $('#vtimes').setPointerCapture(e.pointerId);e.preventDefault();
});
function vSnapB(t,D){const pps=vPps()||1,lim=8/pps,f=D.f,c=[0,vDur(),D.t0,f.t0,f.t1];for(const x of vTimes(f))if(x.l!==D.l)c.push(x.a,x.b);let b=t,bd=lim;for(const v of c){const d=Math.abs(v-t);if(d<bd){bd=d;b=v}}return b}
$('#vtimes').addEventListener('pointermove',e=>{
 const D=VS.tb;if(!D)return;const dx=e.clientX-D.x0;if(!D.moved&&Math.abs(dx)<4)return;D.moved=true;
 const dt=dx/(vPps()||1),d=vDur(),f=D.f;let a=D.a,b=D.b,show;
 if(D.m==='l'){a=clampN(vSnapB(D.a+dt,D),0,b-.1);show=a}
 else if(D.m==='r'){b=clampN(vSnapB(Math.max(D.b,D.a+.1)+dt,D),a+.1,d);show=b}
 else{const len=D.b-D.a>.05?D.b-D.a:1;a=clampN(D.a+dt,0,d-len);const sa=vSnapB(a,D),sb=vSnapB(a+len,D);if(sa!==a)a=sa;else if(sb!==a+len)a=sb-len;a=clampN(a,0,d-len);b=a+len;show=a}
 if(a<f.t0){if(f.freeze>0){a=f.t0;if(b<a+.1)b=a+.1}else f.t0=+a.toFixed(2)}
 if(b>f.t1-.3)f.t1=+Math.min(d,b+.5).toFixed(2);
 D.l.vt=[+a.toFixed(2),+b.toFixed(2)];
 // the video follows the end that is pulled, so the frame can be judged right away
 VS.tbT=show;if(!VS.tbR)VS.tbR=requestAnimationFrame(()=>{VS.tbR=0;if(VS.tb)vSeek(VS.tbT);vFrames();vSceneBox();vDraw()});
});
function vTbUp(){
 const D=VS.tb;if(!D)return;VS.tb=null;
 if(D.moved){pushUndo(D.s);if(tool!=='sel')setTool('sel',true);selId=D.l.id;vRender();return}
 if(tool!=='sel')setTool('sel',true);selId=D.l.id;vSeek(D.a+.001);vRender();
}
$('#vtimes').addEventListener('pointerup',vTbUp);$('#vtimes').addEventListener('pointercancel',()=>{VS.tb=null});
$('#vtimes').addEventListener('click',e=>{if(e.detail!==0)return;const bt=e.target.closest('.vtb'),f=fr(),l=bt&&f&&f.lines.find(x=>x.id===bt.dataset.ln);if(!l)return;const x=vTimes(f).find(q=>q.l===l);if(tool!=='sel')setTool('sel');selId=l.id;vPause();vSeek(x.a+.001);vRender()});
$('#vp-zi').addEventListener('click',()=>vZoom((VS.tlz||1)*2));$('#vp-zo').addEventListener('click',()=>vZoom((VS.tlz||1)/2));
$('#vtl').addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=$('#vtl').getBoundingClientRect();vZoom((VS.tlz||1)*Math.exp(-e.deltaY*.01),e.clientX-r.left)},{passive:false});
$('#selbody').addEventListener('change',e=>{if(e.target.id!=='s-vc'||!VX)return;const l=fr()&&fr().lines.find(x=>x.id===selId);if(l)mutate(()=>{if(e.target.value)l.vc=e.target.value;else delete l.vc})});

// ---------- timeline input: clips move and stretch, edges snap to the play head and to other clips
function vSnapT(t,skip){const pps=vPps()||1,lim=8/pps,c=[0,vDur(),vT()];B.frames.forEach((f,i)=>{if(i!==skip)c.push(f.t0,f.t1)});let b=t,bd=lim;for(const x of c){const d=Math.abs(x-t);if(d<bd){bd=d;b=x}}return b}
$('#vlanes').addEventListener('pointerdown',e=>{
 const cl=e.target.closest('.vclip');if(!cl||e.button>0)return;const i=+cl.dataset.si,f=B.frames[i];if(!f)return;
 const h=e.target.closest('.vch');VS.tl={i,f,m:h?h.dataset.e:'m',x0:e.clientX,o:{t0:f.t0,t1:f.t1},s:snap(),moved:false,vt:f.lines.filter(vHasT).map(l=>[l,l.vt.slice()])};
 $('#vlanes').setPointerCapture(e.pointerId);e.preventDefault();
});
$('#vlanes').addEventListener('pointermove',e=>{
 const D=VS.tl;if(!D)return;const dx=e.clientX-D.x0;if(!D.moved&&Math.abs(dx)<4)return;D.moved=true;
 const dt=dx/(vPps()||1),d=vDur(),f=D.f,len=D.o.t1-D.o.t0;
 if(D.m==='l')f.t0=+clampN(vSnapT(D.o.t0+dt,D.i),0,f.t1-.2).toFixed(2);
 else if(D.m==='r')f.t1=+clampN(vSnapT(D.o.t1+dt,D.i),f.t0+.2,d).toFixed(2);
 else{let a=clampN(D.o.t0+dt,0,d-len);const sa=vSnapT(a,D.i),sb=vSnapT(a+len,D.i);if(sa!==a)a=sa;else if(sb!==a+len)a=sb-len;a=clampN(a,0,d-len);f.t0=+a.toFixed(2);f.t1=+(a+len).toFixed(2);
  const dl=f.t0-D.o.t0;for(const [l,v] of D.vt)l.vt=[+(v[0]+dl).toFixed(2),+(v[1]+dl).toFixed(2)]}
 vFrames();vSceneBox();
});
function vTlUp(){
 const D=VS.tl;if(!D)return;VS.tl=null;
 if(D.moved){pushUndo(D.s);vRender();return}
 vPickScene(D.i);
}
$('#vlanes').addEventListener('pointerup',vTlUp);$('#vlanes').addEventListener('pointercancel',()=>{VS.tl=null});
$('#vlanes').addEventListener('click',e=>{if(e.detail!==0)return;const cl=e.target.closest('.vclip');if(cl)vPickScene(+cl.dataset.si)});
function vPickScene(i){const f=B.frames[i];if(!f)return;vPause();B.cur=i;selId=null;if(!onAt(f,vT()))vSeek(f.t0+.001);vRender()}
{let seeking=false;const th=$('#vthumbs'),at=e=>{const r=th.getBoundingClientRect();vPause();vSeek((e.clientX-r.left)/r.width*vDur())};
 th.addEventListener('pointerdown',e=>{seeking=true;th.setPointerCapture(e.pointerId);at(e)});th.addEventListener('pointermove',e=>{if(seeking)at(e)});
 th.addEventListener('pointerup',()=>{seeking=false});th.addEventListener('pointercancel',()=>{seeking=false})}
$('#vseek').addEventListener('input',e=>{vPause();vSeek(+e.target.value)});

// ---------- scene panel
$('#vscene').addEventListener('change',e=>{
 const f=fr();if(!f)return;const id=e.target.id,d=vDur();
 if(id==='vs-t0'||id==='vs-t1'){const t=parseT(e.target.value);if(t==null){vSceneBox();return}
  mutate(()=>{if(id==='vs-t0'){f.t0=+clampN(t,0,Math.max(0,d-.2)).toFixed(2);if(f.t1<f.t0+.2)f.t1=+Math.min(d,f.t0+4).toFixed(2)}else f.t1=+clampN(t,f.t0+.2,d).toFixed(2)})}
 if(id==='vs-fz')mutate(()=>{f.freeze=e.target.checked?(+$('#vs-fzd').value||3):0});
 if(id==='vs-fzd')mutate(()=>{f.freeze=+e.target.value});
 if(id==='vs-rv')mutate(()=>{f.reveal=+e.target.value});
 if(id==='vs-rot'&&VS.rot){pushUndo(VS.rot.s);VS.rot=null;e.target.value=0;vRender()}
});
$('#vscene').addEventListener('input',e=>{
 const f=fr();if(!f)return;const id=e.target.id;
 if(id==='vs-fzd')$('#vs-fzv').textContent=e.target.value+' s';
 if(id==='vs-rv')$('#vs-rvv').textContent=(e.target.value/1000).toFixed(1).replace('.',',')+' s';
 if(id==='vs-rot'){
  if(!VS.rot){const pts=[...f.tokens.map(t=>[t.x,t.y]),...f.lines.flatMap(l=>l.pts)];if(!pts.length)return;
   VS.rot={s:snap(),o:clone(f),c:[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length]}}
  const a=+e.target.value*Math.PI/180,co=Math.cos(a),si=Math.sin(a),{o,c}=VS.rot,rt=p=>[R(c[0]+(p[0]-c[0])*co-(p[1]-c[1])*si),R(c[1]+(p[0]-c[0])*si+(p[1]-c[1])*co)];
  f.tokens.forEach((t,i)=>{const q=rt([o.tokens[i].x,o.tokens[i].y]);t.x=q[0];t.y=q[1]});f.lines.forEach((l,i)=>{l.pts=o.lines[i].pts.map(rt)});vDraw()}
});
$('#vs-del').addEventListener('click',()=>vDelScene());
function vDelScene(){if(!fr())return;mutate(()=>{B.frames.splice(B.cur,1);B.cur=Math.max(0,B.cur-1);selId=null});toast('Szene gelöscht',{label:'Rückgängig',fn:doUndo})}
function vAddScene(){if(!VS.it)return;vPause();const t=vT();mutate(()=>{B.frames.push(newScene(t));B.cur=B.frames.length-1;selId=null});toast('Neue Szene am Abspielkopf: Jetzt ins Video zeichnen')}
// ---------- the court of the video: half or full, which basket
const rot180=f=>{f.tokens.forEach(t=>{t.x=R(280-t.x);t.y=R(150-t.y)});f.lines.forEach(l=>{l.pts=l.pts.map(p=>[R(280-p[0]),R(150-p[1])])})};
function vSetCourt(c){
 const it=VS.it;if(!it||c===it.court)return;
 if(c==='half'&&it.side==='links')B.frames.forEach(rot180);
 setCourt(c);it.court=c;if(c==='full'&&it.side==='links')B.frames.forEach(rot180);
 VS.cC=null;vRender();
 if(c==='full'&&it.calib.keys.length)toast(`Der Korb im Video ist auf der Tafel ${it.side==='links'?'links':'rechts'}. Falls nicht: „Anderer Korb“.`);
}
function vOtherSide(){
 const it=VS.it;if(!it||it.court!=='full')return;
 // after a pass over scenes with several camera places: only the place at the playhead turns (the first one sets the board)
 const c=it.calib,P=c.places||[];
 if(c.mode==='scenes'&&P.length>1&&VS.mode!=='ask'){const t=vT(),k=c.keys.filter(x=>x.t<=t+.05).pop()||c.keys[0],pl=k&&k.pl;
  if(pl&&pl!==P[0].id){c.keys=c.keys.map(x=>x.pl===pl?{...x,H:vRndH(VM.unit(VM.mul(x.H,VROT)))}:x);const p=P.find(q=>q.id===pl);if(p)p.C=[150-p.C[0],280-p.C[1],p.C[2]];
   VS.cC=null;vSaveSoon();vCalStatus();vFrames();vDraw();toast(`Kamera ${pl.slice(1)}: anderer Korb`);return}}
 mutate(()=>{B.frames.forEach(rot180)});it.side=it.side==='links'?'rechts':'links';VS.cC=null;
 if(VS.mode==='ask')vAskBar();vRender();toast(`Korb im Video jetzt ${it.side==='links'?'links':'rechts'} auf der Tafel`);
}

// ---------- library: put a play into the video, and the video's scenes onto the board
function vLibItems(){return [...S.items,...libSamples().filter(s=>!S.items.some(i=>i.id===s.id))].filter(i=>i&&i.diagram)}
function vFillLib(){
 const sel=$('#vl-item'),cur=sel.value,L=vLibItems();
 sel.innerHTML='<option value="">Spielzug wählen…</option>'+L.map(i=>`<option value="${esc(i.id)}"${i.id===cur?' selected':''}>${esc(i.title||'Ohne Titel')}${i.sample?' (Beispiel)':''}</option>`).join('');vFillSteps();
}
function vFillSteps(){const it=findItem($('#vl-item').value),n=it?normDiagram(it.diagram).frames.length:0;$('#vl-step').innerHTML=n?Array.from({length:n},(_,i)=>`<option value="${i}">Schritt ${i+1}</option>`).join(''):'<option value="">–</option>';$('#vl-ins').disabled=!n}
function vInsertPlay(){
 const it=findItem($('#vl-item').value);if(!it||!VS.it)return;const dg=normDiagram(it.diagram),f0=dg.frames[+$('#vl-step').value||0];if(!f0)return;
 const toks=$('#vl-tok').checked,f=clone(f0);
 const map=dg.court===B.court?null:B.court==='full'?(p=>{const S_=VM.SIDE[VS.it.side]||VM.SIDE.rechts,q=VM.app(S_,p[0],p[1]);return [R(q[0]),R(q[1])]}):([X,Y])=>[R(Y),R(Math.min(146,280-X))];
 if(map){f.tokens.forEach(t=>{const q=map([t.x,t.y]);t.x=q[0];t.y=q[1]});f.lines.forEach(l=>{l.pts=l.pts.map(map)})}
 if(!toks){f.tokens=[];f.lines.forEach(l=>{delete l.from;delete l.to})}
 vPause();const sc=newScene(vT());sc.tokens=f.tokens;sc.lines=f.lines;
 mutate(()=>{B.frames.push(sc);B.cur=B.frames.length-1;selId=null});setTool('grp');
 toast('Eingefügt. Mit „Szene verschieben“ auf die echten Positionen ziehen, unter „Szene“ drehen.');
}
function vToBoard(){
 if(!VS.it)return;const sc=B.frames.slice().sort((a,b)=>a.t0-b.t0),fz=sc.filter(f=>f.freeze>0),use=fz.length?fz:fr()?[fr()]:[];
 if(!use.length){toast('Erst eine Szene zeichnen');return}
 const frames=use.map(f=>normFrame({tokens:clone(f.tokens),lines:clone(f.lines).map(l=>{delete l.vc;return l})}));
 const nb={...blank(B.court),frames,meta:{...META0(),title:VS.it.title||''}};
 const s=VX.saved;s.undo.push(JSON.stringify(s.B));if(s.undo.length>80)s.undo.shift();s.redo=[];s.B=nb;s.selId=null;
 location.hash='tafel';
 setTimeout(()=>toast(use.length>1?`${use.length} Standbilder als Schritte in die Tafel übernommen`:'Szene als neuer Entwurf in die Tafel übernommen',{label:'Rückgängig',fn:doUndo}),60);
}

// ---------- saving pictures and videos (only where the viewer allows downloads)
// the app saves files itself (share menu or download); Claude lends its downloads where the viewer allows them
let dlP=null;
function dlGet(){if(!dlP){if(VS.dl===undefined)VS.dl=null;dlP=vDlInit()}return dlP.then(()=>VS.dl)}
async function vDlInit(){
 if(APP_MODE==='app'){VS.dl={save:({filename,data})=>appSave(data,filename)};vExpUI();return}
 for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,150));
 let d=null;try{d=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){d=null}
 VS.dl=d;vExpUI();
}
function vExpUI(){const ok=!!VS.dl;$('#vx-png').hidden=!ok;$('#vx-vid').hidden=!ok||typeof MediaRecorder==='undefined';const inf=$('#vx-info');inf.hidden=ok&&typeof MediaRecorder!=='undefined';
 inf.textContent=!ok?'Speichern ist hier nicht möglich: Diese Ansicht erlaubt keine Downloads. Öffne Courtplan in claude.ai, um Standbilder und Videos zu speichern.':'Dieser Browser kann keine Videos aufnehmen; Standbilder gehen.'}
const vFileName=(ext,t=vT())=>((VS.it&&VS.it.title)||'video').replace(/[\\/:*?"<>|]+/g,'-').slice(0,60)+'-'+fmtT(t).replace(/[:,]/g,'-')+'.'+ext;
function vDlErr(e){const c=e&&e.code;if(c==='declined')return;toast(c==='too_large'?'Die Datei ist zu groß zum Speichern':c==='rate_limited'?'Bitte kurz warten und noch einmal versuchen':c==='host_unavailable'?'Speichern geht hier nicht. Bitte im Browser oder am Computer öffnen':'Speichern nicht möglich');if(c==='unavailable'||c==='not_granted'||c==='capability_disabled'||c==='capability_removed'){VS.dl=null;vExpUI()}}
async function vPng(){
 if(!VS.dl||!VS.it)return;vPause();
 const c=document.createElement('canvas');c.width=VS.vw;c.height=VS.vh;const x=c.getContext('2d');x.drawImage(vv,0,0,c.width,c.height);
 const G=vGeom(vT(),1,{});if(G)vPaint(x,G,Math.max(1,VS.vw/1000));
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob){toast('Bild konnte nicht erstellt werden');return}
 try{await VS.dl.save({filename:vFileName('png'),data:blob});toast('Standbild gespeichert')}catch(e){vDlErr(e)}
}
// video with the drawings: played once in real time into a canvas and recorded
function vExpRange(){if(!B.frames.length)return [0,vDur()];return [Math.max(0,Math.min(...B.frames.map(f=>f.t0))-1),Math.min(vDur(),Math.max(...B.frames.map(f=>f.t1))+1)]}
async function vExpVideo(force){
 if(!VS.dl||!VS.it||VS.exp)return;const [a,b]=vExpRange(),len=b-a+B.frames.reduce((s,f)=>s+(f.freeze>0?f.freeze:0),0);
 if(len>180&&!force){VS.mode=null;$('#vask').hidden=false;$('#vask-side').hidden=true;$('#vask-adj').hidden=true;$('#vask-t').textContent=`Die Aufnahme läuft in Echtzeit und dauert etwa ${Math.ceil(len/60)} Minuten.`;$('#vask-ok').textContent='Aufnehmen';VS.askExp=true;return}
 vPause();vCalCancel(true);
 const sc=Math.min(1,1280/VS.vw),c=document.createElement('canvas');c.width=Math.round(VS.vw*sc/2)*2;c.height=Math.round(VS.vh*sc/2)*2;const x=c.getContext('2d');
 const st=c.captureStream(30);try{const cs=vv.captureStream?vv.captureStream():vv.mozCaptureStream?vv.mozCaptureStream():null;if(cs)cs.getAudioTracks().forEach(t=>st.addTrack(t))}catch(e){}
 const mt=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))||'';
 let rec;try{rec=new MediaRecorder(st,mt?{mimeType:mt,videoBitsPerSecond:6e6}:{})}catch(e){toast('Dieser Browser kann das Video nicht aufnehmen');return}
 const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
 VS.exp={c,x,rec,a,b,sc,len,start:performance.now(),chunks,mt,cancel:false};
 vBusy('Video wird aufgenommen… 0 %');
 vSeek(a);await new Promise(r=>{vv.addEventListener('seeked',r,{once:true});setTimeout(r,3000)});
 if(!VS.exp)return;rec.start(500);VS.lastT=a-.001;vv.play().then(vLoop,()=>vExpStop(true));
}
function vExpFrame(){
 const E=VS.exp;if(!E)return;const {x,c}=E;x.drawImage(vv,0,0,c.width,c.height);
 const G=vGeom(vT(),c.width/VS.vw,{reveal:true});if(G){x.save();x.scale(c.width/VS.vw,c.height/VS.vh);vPaint(x,G,Math.max(1,VS.vw/1000));x.restore()}
 const p=Math.min(99,Math.round((performance.now()-E.start)/1000/Math.max(1,E.len)*100));$('#vbusy-t').textContent=`Video wird aufgenommen… ${p} %`;
 if(!VS.frz&&(vv.currentTime>=E.b||vv.ended))vExpStop(false);
}
function vExpStop(cancel){
 const E=VS.exp;if(!E)return;VS.exp=null;vBusy('');vv.pause();
 E.rec.onstop=async()=>{if(cancel){toast('Aufnahme abgebrochen');return}
  const ext=/mp4/.test(E.mt)?'mp4':'webm',blob=new Blob(E.chunks,{type:E.mt.split(';')[0]||'video/webm'});if(!blob.size){toast('Aufnahme leer. Bitte noch einmal versuchen');return}
  try{await VS.dl.save({filename:vFileName(ext,E.a),data:blob});toast('Video gespeichert')}catch(e){vDlErr(e)}};
 try{E.rec.stop()}catch(e){}
}

// smoothing after the pass: each key's picture positions of floor points are fitted over time with a parabola
// through its neighbours (two on each side, real time gaps). Looking both ways, a steady pan or zoom is followed
// without lag. Only within stretches of good keys between cuts; a key far off two agreeing neighbours is replaced.
function vSmooth(K){
 const pts=LQ.slice(0,7),P=K.map(k=>k.conf<.5?null:pts.map(p=>{const v=VM.app(k.H,p[0],p[1]);return v[2]>1e-9?[v[0]/v[2],v[1]/v[2]]:null})),out=K.map(k=>({...k}));
 const ok=i=>i>=0&&i<K.length&&P[i]&&P[i].every(Boolean),same=(i,j)=>{for(let x=Math.min(i,j)+1;x<=Math.max(i,j);x++)if(K[x].cut!=null)return false;return Math.abs(K[i].t-K[j].t)<=.5*Math.abs(i-j)+.01};
 const px=(u,v)=>Math.hypot((u[0]-v[0])*VS.vw,(u[1]-v[1])*VS.vh);
 // value at t0 of the least-squares polynomial (degree deg) through (t, y)
 const fitAt=(ts,ys,t0,deg)=>{const n=deg+1,N=Array.from({length:n},()=>new Array(n+1).fill(0));
  ts.forEach((t,i)=>{const x=t-t0,pw=[1,x,x*x];for(let a=0;a<n;a++){N[a][n]+=pw[a]*ys[i];for(let c=0;c<n;c++)N[a][c]+=pw[a]*pw[c]}});
  for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(N[r][c])>Math.abs(N[m][c]))m=r;[N[c],N[m]]=[N[m],N[c]];if(Math.abs(N[c][c])<1e-12)return null;for(let r=0;r<n;r++)if(r!==c){const q=N[r][c]/N[c][c];for(let k=c;k<=n;k++)N[r][k]-=q*N[c][k]}}
  return N[0][n]/N[0][0]};
 for(let i=0;i<K.length;i++){
  if(!ok(i))continue;const nb=d=>ok(i+d)&&same(i,i+d);
  if(nb(-1)&&nb(1)){const m=P[i].map((v,j)=>[(P[i-1][j][0]+P[i+1][j][0])/2,(P[i-1][j][1]+P[i+1][j][1])/2]);
   if(Math.max(...m.map((v,j)=>px(v,P[i][j])))>Math.max(12,Math.max(...P[i-1].map((v,j)=>px(v,P[i+1][j]))))){const H=VM.fromPoints(pts,m);if(H){out[i].H=H;continue}}}
  const idx=nb(-2)&&nb(-1)&&nb(1)&&nb(2)?[-2,-1,0,1,2]:nb(-1)&&nb(1)?[-1,0,1]:null;if(!idx)continue;
  const deg=idx.length>3?2:1,ts=idx.map(d=>K[i+d].t),q=pts.map((_,j)=>[0,1].map(c=>fitAt(ts,idx.map(d=>P[i+d][j][c]),K[i].t,deg)));
  // a real jerk of the camera (hand-held) is kept: only small differences are noise
  if(q.some(v=>v.some(x=>x==null||!isFinite(x)))||Math.max(...q.map((v,j)=>px(v,P[i][j])))>2*VS.vw/640)continue;const H=VM.fromPoints(pts,q);if(H)out[i].H=H;
 }
 return out;
}

// ---------- keyboard in the video area (called from the page's key handler)
function vKey(e,k){
 if(!VS.it)return false;
 const btn=/BUTTON|A/.test(e.target.tagName),step=1/(VS.fps||30);
 if(k===' '&&!btn){e.preventDefault();vPlay();return true}
 if(k===','){vPause();vSeek(vT()-step);return true}
 if(k==='.'){vPause();vSeek(vT()+step);return true}
 if((k==='arrowleft'||k==='arrowright')&&!btn){e.preventDefault();vPause();vSeek(vT()+(k==='arrowleft'?-1:1)*(e.shiftKey?1:step));return true}
 if(k==='escape'&&(VS.mode||VS.exp||(VS.trk&&!VS.trk.bg))){if(VS.exp)vExpStop(true);else if(VS.trk&&!VS.trk.bg)VS.trk.stop=true;else vCalCancel();return true}
 if((k==='i'||k==='o')&&vSetT(k==='i'?'a':'b'))return true;
 if((k==='i'||k==='o')&&fr()){const t=+vT().toFixed(2),f=fr();mutate(()=>{if(k==='i'){f.t0=Math.min(t,f.t1-.2)}else{f.t1=Math.max(t,f.t0+.2)}});return true}
 if((k==='delete'||k==='backspace')&&!selId&&fr()){e.preventDefault();vDelScene();return true}
 return false;
}

// ---------- wiring
$('#vtools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b){setTool(b.dataset.tool);if(b.dataset.tool!=='sel'){selId=null;vDraw();renderSel()}}});
$('#v-undo').addEventListener('click',doUndo);$('#v-redo').addEventListener('click',doRedo);
$('#v-file').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';vOpenFile(f)});
{const dz=$('#vdrop');dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
 dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];VS.want=null;vOpenFile(f)})}
$('#vempty').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.vopen){VS.want=b.dataset.vopen;$('#v-file').click()}
 else if(b.dataset.vshare){const it=S.videos.find(v=>v.id===b.dataset.vshare);if(it)expSave(expData({videos:[it.id]}),it.title||'Video')}
 else if(b.dataset.vdel){const it=S.videos.find(v=>v.id===b.dataset.vdel);if(!it)return;drop('videos',it.id);vSavedList();toast(`„${it.title||'Video'}“ gelöscht`,{label:'Rückgängig',fn:()=>{put('videos',it);vSavedList()}})}
 else if(b.id==='v-anyway'&&VS.pend){const p=VS.pend;VS.pend=null;vUse(p.it,p.file,p.url,p.fp,p.meta)}
 else if(b.id==='v-asnew'&&VS.pend){const p=VS.pend;VS.pend=null;vUse(vNewItem(p.file,p.fp,p.meta),p.file,p.url,p.fp,p.meta)}});
vv.addEventListener('error',()=>{if(VS.it&&vv.getAttribute('src'))toast('Dieses Format kann der Browser nicht abspielen. Bitte als MP4 speichern.')});
$('#vp-play').addEventListener('click',vPlay);
$('#vp-back').addEventListener('click',()=>{vPause();vSeek(vT()-1/(VS.fps||30))});$('#vp-fwd').addEventListener('click',()=>{vPause();vSeek(vT()+1/(VS.fps||30))});
$('#vp-rate').addEventListener('change',e=>{vv.playbackRate=+e.target.value||1});
$('#vp-loop').addEventListener('click',e=>{VS.loop=!VS.loop;e.currentTarget.setAttribute('aria-pressed',VS.loop)});
$('#vp-scene').addEventListener('click',vAddScene);
$('#v-detect').addEventListener('click',()=>vFieldGo());$('#v-detect1').addEventListener('click',vDetect);$('#v-manual').addEventListener('click',vStartPick);$('#v-adjust').addEventListener('click',vStartAdjust);
$('#v-track').addEventListener('click',()=>vFieldGo([[0,vDur()]]));$('#v-side').addEventListener('click',vOtherSide);
$('#v-wide').addEventListener('change',e=>{if(VS.it){VS.it.calib.lens=e.target.checked?'wide':'normal';vSaveSoon();if(VS.it.calib.keys.length)toast('Für den Weitwinkel bitte „Feld erkennen“ noch einmal wählen')}});
$$('[data-vcourt]').forEach(b=>b.addEventListener('click',()=>vSetCourt(b.dataset.vcourt)));
$$('[data-vw]').forEach(b=>b.addEventListener('click',()=>{if(!VS.it)return;VS.it.style={...(VS.it.style||{}),w:b.dataset.vw};vRender()}));
$('#vask-ok').addEventListener('click',()=>{if(VS.askExp){VS.askExp=false;$('#vask').hidden=true;$('#vask-adj').hidden=false;$('#vask-ok').textContent='Passt';vExpVideo(true);return}vCalDone()});
$('#vask-adj').addEventListener('click',vStartAdjust);$('#vask-side').addEventListener('click',vOtherSide);
$('#vask-no').addEventListener('click',()=>{if(VS.askExp){VS.askExp=false;$('#vask').hidden=true;$('#vask-adj').hidden=false;$('#vask-ok').textContent='Passt';return}const low=VS.ask&&VS.ask.low;vCalCancel(true);if(low){vStartPick();toast('Bitte 4 Punkte von Hand antippen')}else toast('Verworfen. „Von Hand“ misst das Feld mit 4 Punkten ein')});
$('#vcal-done').addEventListener('click',vCalDone);$('#vcal-x').addEventListener('click',()=>vCalCancel());
$('#vcal-undo').addEventListener('click',vCalUndo);
$('#vptpick').addEventListener('click',e=>{const b=e.target.closest('[data-pi]');if(b&&!b.disabled)vPickPoint(+b.dataset.pi)});
$('#vbusy-x').addEventListener('click',()=>{if(VS.exp)vExpStop(true);else if(VS.trk&&!VS.trk.bg)VS.trk.stop=true;else{vWorkStop();vBusy('')}});
$('#vl-item').addEventListener('change',vFillSteps);$('#vl-ins').addEventListener('click',vInsertPlay);$('#vl-board').addEventListener('click',vToBoard);
$('#vx-png').addEventListener('click',vPng);$('#vx-vid').addEventListener('click',()=>vExpVideo(false));
$('#v-title').addEventListener('input',e=>{if(VS.it){VS.it.title=e.target.value.slice(0,80);vSaveSoon()}});
$('#v-close').addEventListener('click',vClose);
$('#v-del').addEventListener('click',()=>{const it=VS.it;if(!it)return;const keep=clone({...it,scenes:clone(B.frames)});vClose();drop('videos',it.id);vSavedList();toast(`„${it.title||'Video'}“ gelöscht`,{label:'Rückgängig',fn:()=>{put('videos',keep);vSavedList()}})});
vPlayBtn();vExpUI();
