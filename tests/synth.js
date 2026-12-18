// synthetic gym pictures with a known camera (runs in the browser; needs camH/proj3 from cam.js and VM)
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
// floor marking of a whole court in half-court units: the half 0..140 and the other half 140..280 (turned)
function courtSegs(){
 let id='';const L=[],seg=(a,b)=>L.push([a,b,id]),arc=(c,r,a0,a1)=>{const n=Math.max(8,Math.ceil(Math.abs(a1-a0)*r/1.5));for(let i=0;i<n;i++){const t0=a0+(a1-a0)*i/n,t1=a0+(a1-a0)*(i+1)/n;seg([c[0]+r*Math.cos(t0),c[1]+r*Math.sin(t0)],[c[0]+r*Math.cos(t1),c[1]+r*Math.sin(t1)])}};
 const half=()=>{const S=[];const s0=L.length;
  id='grundlinie';seg([0,0],[150,0]);id='seitenlinie-links';seg([0,0],[0,140]);id='seitenlinie-rechts';seg([150,0],[150,140]);id='zone-links';seg([50.5,0],[50.5,58]);id='zone-rechts';seg([99.5,0],[99.5,58]);id='freiwurflinie';seg([50.5,58],[99.5,58]);
  id='dreier-links';seg([9,0],[9,29.9]);id='dreier-rechts';seg([141,0],[141,29.9]);const a3=Math.atan2(29.9-15.75,9-75);id='dreier-bogen';arc([75,15.75],67.5,Math.PI-a3,a3);
  id='freiwurfkreis';arc([75,58],18,0,2*Math.PI);id='no-charge';arc([75,15.75],12.5,0,Math.PI);seg([62.5,0],[62.5,12]);seg([87.5,0],[87.5,12]);
  for(const y of [17.5,27.5,36.5,45.5]){id='markierung-l-'+y;seg([50.5,y],[48.5,y]);id='markierung-r-'+y;seg([99.5,y],[101.5,y])}
  return L.splice(s0)};
 const A=half(),B=half().map(([a,b,n])=>[[150-a[0],280-a[1]],[150-b[0],280-b[1]],n+'-2']);
 L.push(...A,...B);id='mittellinie';seg([0,140],[150,140]);id='mittelkreis';arc([75,140],18,0,2*Math.PI);
 return L;
}
const COURT_SEGS=courtSegs();
function distSeg(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
// grid of segments for quick lookups
function segGrid(segs,cell){const G=new Map(),key=(i,j)=>i*1000+j;
 for(const s of segs){const x0=Math.floor((Math.min(s[0][0],s[1][0])-1)/cell),x1=Math.floor((Math.max(s[0][0],s[1][0])+1)/cell),y0=Math.floor((Math.min(s[0][1],s[1][1])-1)/cell),y1=Math.floor((Math.max(s[0][1],s[1][1])+1)/cell);
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){const k=key(i+100,j+100);if(!G.has(k))G.set(k,[]);G.get(k).push(s)}}
 return p=>{const L=G.get(key(Math.floor(p[0]/cell)+100,Math.floor(p[1]/cell)+100));if(!L)return 1e9;let d=1e9;for(const s of L)d=Math.min(d,distSeg(p,s[0],s[1]));return d}}
// scene description: everything random from one seed
function scene(seed,opt={}){
 const R=rng(seed*7919+13),u=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)];
 const portrait=opt.portrait??R()<.25,W=portrait?360:640,Hh=portrait?640:(R()<.8?360:480);
 let cam=null,tries=0;
 while(!cam&&tries++<400){
  const look=[u(5,145),u(3,110)],d=u(20,250),pitch=u(8,60)*Math.PI/180,h=d*Math.tan(pitch);if(h<10||h>120)continue;
  const az=u(0,2*Math.PI),pos=[look[0]-d*Math.cos(az),look[1]-d*Math.sin(az),h];
  const fov=u(40,110),roll=u(-5,5)*Math.PI/180,c=camH({pos,look,fov,W,Hh,roll});
  // ≥25 % of the half court in the picture
  let vis=0,n=0;for(let x=2;x<150;x+=6)for(let y=2;y<140;y+=6){n++;const q=VM.toImage({H:c.H,k1:opt.k1||0,A:W/Hh},[x,y]);if(q&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1)vis++}
  if(vis/n<.25)continue;
  // the half court fills at least a fifth of the picture (people film the court, not the hall)
  let cov=0,m=0;for(let x=.02;x<1;x+=.04)for(let y=.02;y<1;y+=.04){m++;const p=VM.toCourt({H:c.H,k1:opt.k1||0,A:W/Hh},[x,y]);if(p&&p[0]>=0&&p[0]<=150&&p[1]>=0&&p[1]<=140)cov++}
  if(cov/m<.2)continue;
  cam={...c,pos,look,fov,roll,vis:vis/n,pitch:pitch*180/Math.PI,dist:d,height:h};
 }
 const floorKind=pick(['wood','wood','wood','synthBlue','synthGreen','synthGrey','synthRed']);
 const lineCol=pick([[245,245,245],[245,245,245],[245,245,245],[250,250,240],[30,30,30],[240,200,40],[200,40,40]]);
 const paintKey=R()<.45,keyCol=pick([[180,40,40],[40,70,160],[200,120,40],[40,120,70]]);
 const dis=[];if(R()<.6){const col=pick([[240,200,40],[40,90,200],[200,40,40],[40,160,80],[245,245,245]]);dis.push({kind:'volley',col})}
 if(R()<.35)dis.push({kind:'badminton',col:pick([[40,160,80],[200,40,40],[240,200,40],[30,30,30]])});
 const players=[];const np=opt.noPlayers?0:Math.floor(u(0,11));for(let i=0;i<np;i++)players.push({x:u(5,145),y:u(3,160),c:pick([[200,30,30],[30,30,200],[240,240,240],[20,20,20],[230,180,30]]),skin:pick([[230,190,160],[150,100,70],[90,60,40]])});
 return {seed,W,Hh,cam,floorKind,lineCol,paintKey,keyCol,dis,players,glare:R()<.6,glareN:Math.floor(u(1,5)),glareSeed:R(),blur:u(0,1.1),noise:u(1,7),jpeg:u(.55,.92),
  light:[u(-.25,.25),u(-.25,.25)],k1:opt.k1||0,noCourt:opt.noCourt||null,wall:pick([[150,140,120],[180,180,175],[90,100,120],[200,190,160]])};
}
function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t);
 const a=hash2(xi,yi),b=hash2(xi+1,yi),c=hash2(xi,yi+1),d=hash2(xi+1,yi+1),u=s(xf),v=s(yf);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
// colour of the floor at a board point, with what is painted on it (anti-aliased by the caller's super sampling)
function makeShader(sc){
 const rm=new Set(sc.remove||[]),segs=COURT_SEGS.filter(s=>!rm.has(s[2])),dCourt=segGrid(segs,10),half=.25*(sc.lw||1);
 // a line of another sport 5 cm beside every straight line (centre 1 unit away), and arcs 1 unit wider
 const dDbl=sc.double?segGrid(segs.map(([a,b])=>Math.abs(a[0]-b[0])<1e-6?[[a[0]+1,a[1]],[b[0]+1,b[1]]]:Math.abs(a[1]-b[1])<1e-6?[[a[0],a[1]+1],[b[0],b[1]+1]]:null).filter(Boolean),10):null;
 const volley=[],badm=[];const S=(a,b,L)=>L.push([a,b]);
 for(const d of sc.dis){if(d.kind==='volley'){const x0=30,x1=120,y0=50,y1=230;S([x0,y0],[x1,y0],volley);S([x0,y1],[x1,y1],volley);S([x0,y0],[x0,y1],volley);S([x1,y0],[x1,y1],volley);S([x0,140],[x1,140],volley);S([x0,110],[x1,110],volley);S([x0,170],[x1,170],volley)}
  else{for(const ox of [-2,76]){const x0=ox+6,x1=ox+67,y0=8,y1=142;S([x0,y0],[x1,y0],badm);S([x0,y1],[x1,y1],badm);S([x0,y0],[x0,y1],badm);S([x1,y0],[x1,y1],badm);S([x0,75],[x1,75],badm);S([x0,y0+7.6],[x1,y0+7.6],badm);S([(x0+x1)/2,y0],[(x0+x1)/2,y1],badm)}}}
 const dV=volley.length?segGrid(volley,10):null,dB=badm.length?segGrid(badm,10):null;
 const vCol=sc.dis.find(d=>d.kind==='volley')?.col,bCol=sc.dis.find(d=>d.kind==='badminton')?.col;
 const kind=sc.floorKind,base={wood:[196,150,98],synthBlue:[60,100,150],synthGreen:[70,120,90],synthGrey:[120,120,125],synthRed:[160,70,60]}[kind];
 const nc=sc.noCourt;
 return (x,y)=>{
  // outside the floor: wall / stands
  if(x<-28||x>178||y<-22||y>300)return null;
  let c;
  if(kind==='wood'){const plank=Math.floor(x/1.2),off=hash2(plank,7)*300,board=Math.floor((y+off)/24);const v=hash2(plank,board)*.22-.11,g=(vnoise(x*.8,y*.04+plank*3)-.5)*.12;c=base.map(b=>b*(1+v+g))}
  else{const g=(vnoise(x*.3,y*.3)-.5)*.06;c=base.map(b=>b*(1+g))}
  if(x<0||x>150||y<0||y>280){c=c.map(v=>v*.85)}
  if(nc==='tiles'){const gx=Math.abs(((x%20)+20)%20-10),gy=Math.abs(((y%20)+20)%20-10);if(Math.min(10-gx,10-gy)<.3)c=[230,230,230];return c}
  if(nc==='plain')return c;
  if(!nc){
   if(sc.paintKey&&((x>50.5&&x<99.5&&y>0&&y<58)||(x>50.5&&x<99.5&&y>222&&y<280)))c=sc.keyCol.map((k,i)=>k*.85+c[i]*.15);
   if(dB&&dB([x,y])<.2)c=bCol;
   if(dV&&dV([x,y])<.25)c=vCol;
   if(dDbl&&dDbl([x,y])<.25)c=sc.double;
   if(dCourt([x,y])<half)c=sc.lineCol;
   for(const o of sc.occ||[])if(x>=o[0]&&x<=o[2]&&y>=o[1]&&y<=o[3])c=o[4]||[45,45,52];
  }else if(nc==='volley'){if(dV&&dV([x,y])<.25)c=vCol||[240,240,240]}
  return c;
 };
}
// render: per pixel, through the (distorted) camera onto the floor; 2×2 samples
function render(sc){
 const {W,Hh,cam}=sc,C={H:cam.H,k1:sc.k1,A:W/Hh},sh=makeShader(sc),cv=document.createElement('canvas');cv.width=W;cv.height=Hh;
 const ctx=cv.getContext('2d'),im=ctx.createImageData(W,Hh),d=im.data,R=rng(sc.seed+5);
 const glare=[];if(sc.glare){const G=rng(Math.floor(sc.glareSeed*1e9));for(let i=0;i<sc.glareN;i++)glare.push([G()*150,G()*200,8+G()*25,.25+G()*.45])}
 for(let py=0;py<Hh;py++)for(let px=0;px<W;px++){
  let r=0,g=0,b=0;
  for(const [ox,oy] of [[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){
   const p=VM.toCourt(C,[(px+ox)/W,(py+oy)/Hh]);let c=p?sh(p[0],p[1]):null;
   if(!c){const wy=(py/Hh);c=sc.wall.map(v=>v*(.8+.3*wy));if(((px*7+py*3)>>5)%9===0&&R()<.9)c=c.map(v=>v*.7)}
   else{let L=1+sc.light[0]*(p[0]/150-.5)+sc.light[1]*(p[1]/140-.5);for(const [gx,gy,gr,gi] of glare){const q=Math.hypot(p[0]-gx,p[1]-gy)/gr;if(q<1)L+=gi*(1-q*q)}c=c.map(v=>v*L)}
   r+=c[0];g+=c[1];b+=c[2]}
  const i=(py*W+px)*4;d[i]=r/4;d[i+1]=g/4;d[i+2]=b/4;d[i+3]=255}
 ctx.putImageData(im,0,0);
 // wall structure: a few strong straight edges above the floor (bleachers, doors)
 // players: cylinders standing on the floor
 const P=sc.players.map(p=>({...p,dep:depth(cam,[p.x,p.y,0])})).filter(p=>p.dep>0).sort((a,b)=>b.dep-a.dep);
 for(const p of P){
  const poly=(z0,z1,rad,col)=>{const pts=[];for(let k=0;k<16;k++){const a=k/16*2*Math.PI;for(const z of [z0,z1]){const q=proj3(cam,[p.x+rad*Math.cos(a),p.y+rad*Math.sin(a),-z],W,Hh);if(!q)return;let u=q[0]/W,v=q[1]/Hh;if(sc.k1)[u,v]=VM.dist1(u,v,sc.k1,W/Hh);pts.push([u*W,v*Hh])}}
   const hl=hull2(pts);ctx.fillStyle=`rgb(${col.join(',')})`;ctx.beginPath();hl.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill()};
  poly(0,9,2.2,[30,30,30]);poly(9,16,2.6,p.c);poly(16,19.5,1.2,p.skin);
 }
 // blur, noise, JPEG
 if(sc.bloom){const D=ctx.getImageData(0,0,W,Hh),e=D.data;for(let i=0;i<e.length;i+=4)for(let k=0;k<3;k++)e[i+k]=Math.min(255,e[i+k]*sc.bloom);ctx.putImageData(D,0,0);
  const cb=document.createElement('canvas');cb.width=W;cb.height=Hh;const xb=cb.getContext('2d');xb.filter=`blur(${(3*W/640).toFixed(1)}px)`;xb.drawImage(cv,0,0);const B2=xb.getImageData(0,0,W,Hh).data,D2=ctx.getImageData(0,0,W,Hh),e2=D2.data;
  for(let i=0;i<e2.length;i+=4){const y=(B2[i]+B2[i+1]+B2[i+2])/3;if(y>180){const a=Math.min(.8,(y-180)/75);for(let k=0;k<3;k++)e2[i+k]=Math.max(e2[i+k],e2[i+k]*(1-a)+255*a)}}ctx.putImageData(D2,0,0)}
 if(sc.motion){const cm=document.createElement('canvas');cm.width=W;cm.height=Hh;const xm=cm.getContext('2d'),n=Math.max(2,Math.round(sc.motion)),ang=sc.motionAng||0;xm.globalAlpha=1;
  for(let k=0;k<n;k++){const u=k/(n-1)-.5;xm.globalAlpha=1/(k+1);xm.drawImage(cv,u*sc.motion*Math.cos(ang),u*sc.motion*Math.sin(ang))}ctx.clearRect(0,0,W,Hh);ctx.drawImage(cm,0,0)}
 const c2=document.createElement('canvas');c2.width=W;c2.height=Hh;const x2=c2.getContext('2d');x2.filter=`blur(${sc.blur.toFixed(2)}px)`;x2.drawImage(cv,0,0);
 const im2=x2.getImageData(0,0,W,Hh),e=im2.data;for(let i=0;i<e.length;i+=4){const n=(R()+R()+R()-1.5)*sc.noise*1.4;e[i]+=n;e[i+1]+=n;e[i+2]+=n}
 x2.putImageData(im2,0,0);
 return new Promise(res=>{const url=c2.toDataURL('image/jpeg',sc.jpeg),img=new Image();img.onload=()=>{const c3=document.createElement('canvas');c3.width=W;c3.height=Hh;const x3=c3.getContext('2d');x3.drawImage(img,0,0);res({canvas:c3,img:x3.getImageData(0,0,W,Hh),url})};img.src=url});
}
function depth(cam,X){const r=cam.R[2];return r[0]*X[0]+r[1]*X[1]+r[2]*X[2]+cam.t[2]}
function hull2(P){const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
 for(const q of p.reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
 return lo.slice(0,-1).concat(up.slice(0,-1))}
// error of a found calibration against the truth: mean / max distance of a grid of visible floor points, in % of the width
function keyErr(sc,Hf,k1f){
 const A=sc.W/sc.Hh,T={H:sc.cam.H,k1:sc.k1,A},F={H:Hf,k1:k1f||0,A},rot=[-1,0,150,0,-1,280,0,0,1];
 const one=(Fc)=>{let s=0,n=0,mx=0;for(let x=0;x<=150;x+=10)for(let y=0;y<=140;y+=10){const a=VM.toImage(T,[x,y]);if(!a||a[0]<0||a[0]>1||a[1]<0||a[1]>1)continue;const b=VM.toImage(Fc,[x,y]);const d=b?Math.hypot((a[0]-b[0])*sc.W,(a[1]-b[1])*sc.Hh):sc.W;s+=d;n++;mx=Math.max(mx,d)}return {mean:n?s/n/sc.W*100:100,max:mx/sc.W*100,n}};
 const e=one(F),o=one({H:VM.mul(Hf,rot),k1:k1f||0,A});
 return {...e,other:o.mean};
}
