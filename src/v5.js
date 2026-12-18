// ---------- court lines as strips, one camera for all of them, every line derived from the others (runs in the worker)
// Board units are 10 cm, the half court frame runs 0..150 across and 0..280 along (the far half included).
// A camera is {f, R, t}: R turns board points (x, y, z = 0) into the camera, f in picture heights, the principal point
// in the middle of the picture. Picture points are in pixels of the analysed picture (640 px on the long side).
function VFIELD(M,D){
 const now=()=>(typeof performance!=='undefined'?performance.now():Date.now());
 const nz=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const cl=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
 const med=a=>{if(!a.length)return 0;const s=Float64Array.from(a).sort(),m=s.length>>1;return s.length&1?s[m]:(s[m-1]+s[m])/2};
 function rodr(v){const th=Math.hypot(v[0],v[1],v[2]);if(th<1e-15)return [1,0,0,0,1,0,0,0,1];
  const x=v[0]/th,y=v[1]/th,z=v[2]/th,c=Math.cos(th),s=Math.sin(th),C=1-c;
  return [c+x*x*C,x*y*C-z*s,x*z*C+y*s,y*x*C+z*s,c+y*y*C,y*z*C-x*s,z*x*C-y*s,z*y*C+x*s,c+z*z*C]}
 function solveN(N,b,n){const a=N.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[m][c]))m=r;[a[c],a[m]]=[a[m],a[c]];if(!(Math.abs(a[c][c])>1e-300))return null;
   for(let r=0;r<n;r++)if(r!==c){const q=a[r][c]/a[c][c];if(q)for(let k=c;k<=n;k++)a[r][k]-=q*a[c][k]}}
  return a.map((r,i)=>r[n]/r[i])}
 function invN(N,n){const I=[];for(let k=0;k<n;k++){const e=new Array(n).fill(0);e[k]=1;const c=solveN(N,e,n);if(!c)return null;I.push(c)}return I.map((_,i)=>I.map(c=>c[i]))}

 // --- 1. the model with roles: every line knows its kind, family (L along, Q across, A arc, H mark) and its points,
 // sampled every board unit with the direction along the line (the line is 5 cm wide: half width .25)
 let MC=null;
 function model(rm){
  const key=rm.length+':'+rm.map(m=>m.id).join(',');if(MC&&MC.key===key)return MC;
  const lines=[],S=[];
  for(const m of rm){const li=lines.length,idx=[],P=m.pts;
   for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-9)continue;const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,n=Math.max(1,Math.round(L));
    for(let j=0;j<n+(i===P.length-2?1:0);j++){const u=j/n;idx.push(S.length);S.push({x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,tx,ty,li})}}
   const st=m.f!=='a'&&m.f!=='h',dx=Math.abs(P[P.length-1][0]-P[0][0]),dy=Math.abs(P[P.length-1][1]-P[0][1]);
   const fam=m.f==='h'?'H':m.f==='a'?'A':dx<1e-6?'L':dy<1e-6?'Q':'X';
   lines.push({id:m.id,f:m.f,fam,idx,x:fam==='L'?P[0][0]:null,y:fam==='Q'||fam==='H'?P[0][1]:null,st})}
  return MC={key,lines,S};
 }
 // --- 2. camera <-> H (H: board -> normalised undistorted picture, as everywhere in the app)
 // the app's H gives visible floor points a positive w, so the camera depth comes out positive with l > 0
 function camOf(H,A,at){
  const Hp=[H[0]*A,H[1]*A,H[2]*A,H[3],H[4],H[5],H[6],H[7],H[8]];let f=M.focalOf(Hp,A).f;if(!(f>0&&isFinite(f)))f=A;
  const Ki=M.inv([f,0,A/2,0,f,.5,0,0,1]),Q=M.mul(Ki,Hp),m1=[Q[0],Q[3],Q[6]],m2=[Q[1],Q[4],Q[7]],m3=[Q[2],Q[5],Q[8]];
  let l=2/(Math.hypot(...m1)+Math.hypot(...m2));if(at&&l*(m1[2]*at[0]+m2[2]*at[1]+m3[2])<0)l=-l;
  const u1=nz(m1.map(v=>v*l)),u2=nz(m2.map(v=>v*l)),c=nz(u1.map((v,i)=>v+u2[i])),d=nz(u1.map((v,i)=>v-u2[i]));
  const r1=c.map((v,i)=>(v+d[i])/Math.SQRT2),r2=c.map((v,i)=>(v-d[i])/Math.SQRT2),r3=cross(r1,r2);
  const R=[r1[0],r2[0],r3[0],r1[1],r2[1],r3[1],r1[2],r2[2],r3[2]],t=m3.map(v=>v*l);
  return {f,R,t};
 }
 const posOf=c=>{const R=c.R,t=c.t;return [0,1,2].map(j=>-(R[j]*t[0]+R[3+j]*t[1]+R[6+j]*t[2]))};
 function HOf(c,A){const {f,R,t}=c,Hc=[f*R[0]+A/2*R[6],f*R[1]+A/2*R[7],f*t[0]+A/2*t[2],f*R[3]+.5*R[6],f*R[4]+.5*R[7],f*t[1]+.5*t[2],R[6],R[7],t[2]];
  return M.unit([Hc[0]/A,Hc[1]/A,Hc[2]/A,Hc[3],Hc[4],Hc[5],Hc[6],Hc[7],Hc[8]])}
 // a camera at position C looking at board point L (z = 0), level, with focal length f (picture heights)
 function lookAt(C,L,f,roll){const Cw=[C[0],C[1],C[2]],fw=nz([L[0]-Cw[0],L[1]-Cw[1],-Cw[2]]),U=[0,0,-1];
  // world z points into the floor (the camera has z < 0); right = forward x up, down = forward x right; then the roll
  let r=nz(cross(fw,U)),d=cross(fw,r);if(roll){const cs=Math.cos(roll),sn=Math.sin(roll),r2=r.map((v,i)=>cs*v+sn*d[i]);d=d.map((v,i)=>-sn*r[i]+cs*v);r=r2}
  const R=[r[0],r[1],r[2],d[0],d[1],d[2],fw[0],fw[1],fw[2]];
  return {f,R,t:[0,1,2].map(i=>-(R[i*3]*Cw[0]+R[i*3+1]*Cw[1]+R[i*3+2]*Cw[2]))}}
 // undistorted picture (pixels) of a board point, or null behind the camera
 function pu(c,x,y,w,h){const R=c.R,t=c.t,Z=R[6]*x+R[7]*y+t[2];if(!(Z>1e-6))return null;
  return [(c.f*(R[0]*x+R[1]*y+t[0])/Z+w/h/2)*h,(c.f*(R[3]*x+R[4]*y+t[1])/Z+.5)*h]}
 function pd(c,k1,x,y,w,h){const q=pu(c,x,y,w,h);if(!q||!k1)return q;const A=w/h,d=M.dist1(q[0]/w,q[1]/h,k1,A);return [d[0]*w,d[1]*h]}
 function undist(p,k1,w,h){if(!k1)return p;const u=M.undist1(p[0]/w,p[1]/h,k1,w/h);return [u[0]*w,u[1]*h]}

 // --- 3. one line across: the profile along its normal, both edges of the strip, its middle and its width.
 // s(k) says how much of the line colour a profile point has (0 floor, 1 line); the floor beside the line is taken
 // from the ends of the profile, so a line between two floor colours (a painted zone) works too.
 const GK=[];for(let d=-5;d<=5;d++)GK.push(Math.exp(-d*d/12.5));
 function strips(P,c,k1,Mo,o){
  const {w,h,R,G,B}=P,corr=o.corr||12,sp=o.sp||4,pal=o.pal,out=[],npred=new Int32Array(Mo.lines.length),N=2*corr+1,dbg=o.dbg||{},no=k=>{dbg[k]=(dbg[k]||0)+1};
  // a blurred picture (known from the measured widths): faint lines may be looked for harder
  const bl=(o.blur||0)>=1.5;
  const pr=new Float32Array(N*3),pa=new Float32Array(N*3),s=new Float32Array(N),ds=new Float32Array(N);
  const rgb=(x,y,j)=>{if(x<0||y<0||x>w-1.001||y>h-1.001){pr[j]=pr[j+1]=pr[j+2]=NaN;return}const x0=x|0,y0=y|0,fx=x-x0,fy=y-y0,i=y0*w+x0,a=(1-fx)*(1-fy),b=fx*(1-fy),e=(1-fx)*fy,d=fx*fy;
   pr[j]=a*R[i]+b*R[i+1]+e*R[i+w]+d*R[i+w+1];pr[j+1]=a*G[i]+b*G[i+1]+e*G[i+w]+d*G[i+w+1];pr[j+2]=a*B[i]+b*B[i+1]+e*B[i+w]+d*B[i+w+1]};
  const side=(a,b)=>{const r=[],g=[],bb=[];for(let k=a;k<b;k++){const j=k*3;if(pr[j]===pr[j]){r.push(pr[j]);g.push(pr[j+1]);bb.push(pr[j+2])}}return r.length?[med(r),med(g),med(bb)]:null};
  for(let li=0;li<Mo.lines.length;li++){const L=Mo.lines[li];let last=null;const ec=[],sL=[],sR=[],zb=o.edges!==false&&/^(zone-|freiwurflinie)/.test(L.id);
   for(const si of L.idx){const S=Mo.S[si],p=pd(c,k1,S.x,S.y,w,h);if(!p||p[0]<3||p[1]<3||p[0]>w-4||p[1]>h-4)continue;
    if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<(L.fam==='H'?1:sp))continue;
    const a=pd(c,k1,S.x-.6*S.tx,S.y-.6*S.ty,w,h),b=pd(c,k1,S.x+.6*S.tx,S.y+.6*S.ty,w,h);if(!a||!b)continue;
    const tn=nz([b[0]-a[0],b[1]-a[1]]),n=[-tn[1],tn[0]];
    const e1=pd(c,k1,S.x-.25*S.ty,S.y+.25*S.tx,w,h),e2=pd(c,k1,S.x+.25*S.ty,S.y-.25*S.tx,w,h);if(!e1||!e2)continue;
    const we=Math.abs(n[0]*(e1[0]-e2[0])+n[1]*(e1[1]-e2[1]));last=p;npred[li]++;
    for(let k=0;k<N;k++)rgb(p[0]+(k-corr)*n[0],p[1]+(k-corr)*n[1],k*3);
    const q=Math.max(2,Math.round(N/3)),FL=side(0,q),FR=side(N-q,N);if(!FL||!FR)continue;sL.push(FL);sR.push(FR);
    // the edges of a painted zone: two different floors on either side, the line lies on their border. Real courts often
    // have no line there, or one barely brighter than the wood: the border itself is measured, as a second candidate
    // beside the line pair below (the line check in clean() keeps whichever runs along the line). Only the zone: along
    // the sidelines a board, a bench or a row of people makes the same kind of border
    {const v=[FR[0]-FL[0],FR[1]-FL[1],FR[2]-FL[2]],dLR=Math.hypot(...v);
     if(zb&&dLR>=45){const vv=dLR*dLR,t=new Float32Array(N);let okN=0;for(let k=0;k<N;k++){const j=k*3;if(pr[j]!==pr[j]){t[k]=NaN;continue}okN++;t[k]=((pr[j]-FL[0])*v[0]+(pr[j+1]-FL[1])*v[1]+(pr[j+2]-FL[2])*v[2])/vv}
      let eb=null;const sigE=Math.max(2,corr/2);
      if(okN===N)for(let k=1;k<N;k++){if(!(t[k-1]<.5&&t[k]>=.5))continue;const x=k-1+(.5-t[k-1])/Math.max(1e-6,t[k]-t[k-1]);
       const rise=t[Math.min(N-1,k+2)]-t[Math.max(0,k-3)];if(rise<.55)continue;
       let a=0,na=0,b2=0,nb=0;for(let i=0;i<N;i++){if(i<x){na++;if(t[i]<.5)a++}else{nb++;if(t[i]>=.5)b2++}}if(a<.75*na||b2<.75*nb)continue;
       const cpos=x-corr,sc=Math.min(1,rise)*Math.exp(-cpos*cpos/(2*sigE*sigE));if(!eb||sc>eb.sc)eb={sc,cpos}}
      if(eb&&eb.sc>.05)ec.push({FL,FR,q:{li,si,m:[p[0]+eb.cpos*n[0],p[1]+eb.cpos*n[1]],n,we,W:we,sc:.25,cp:eb.cpos,e:1}})}}
    // the line colour: the picked one, else the profile point farthest from the floor
    let Lc=pal?pal.l:null;const Fm=[(FL[0]+FR[0])/2,(FL[1]+FR[1])/2,(FL[2]+FR[2])/2];
    if(!Lc){let bd=-1,bk=-1;for(let k=0;k<N;k++){const j=k*3;if(pr[j]!==pr[j])continue;const d=Math.hypot(pr[j]-Fm[0],pr[j+1]-Fm[1],pr[j+2]-Fm[2]);if(d>bd){bd=d;bk=k}}if(bk<0||bd<18)continue;Lc=[pr[bk*3],pr[bk*3+1],pr[bk*3+2]]}
    const dir=[Lc[0]-Fm[0],Lc[1]-Fm[1],Lc[2]-Fm[2]],dd=Math.hypot(...dir);if(dd<18){no('dd');continue}const u=dir.map(v=>v/dd);
    const pj=C=>C[0]*u[0]+C[1]*u[1]+C[2]*u[2],base=Math.max(pj(FL),pj(FR)),top=pj(Lc);if(top-base<12){no('top');continue}
    let smax=0;for(let k=0;k<N;k++){const j=k*3;s[k]=pr[j]===pr[j]?(pr[j]*u[0]+pr[j+1]*u[1]+pr[j+2]*u[2]-base)/(top-base):0;if(s[k]>smax)smax=s[k]}
    // a thin line is mixed with the floor and never reaches the pure line colour: scale by what the profile reaches
    // a blurred line reaches even less: how faint may it be? Against the noise of the floor beside it (the profile's ends)
    const noise=()=>{const dv=[];for(const [a,b] of [[0,q],[N-q,N]]){const v=[];for(let k=a;k<b;k++)v.push(s[k]);const m=med(v);for(const x of v)dv.push(Math.abs(x-m))}return 1.4826*med(dv)};
    let weak=bl?Math.min(.2,Math.max(.06,5*noise())):.2;
    // still too faint: smooth the profile (a blurred line is wide, the floor's grain is narrow) and look again
    // (profiles a few px along the line averaged: the line adds up, the grain does not)
    if(smax<weak&&bl){pa.fill(0);let na=0;for(const off of [-6,-3,3,6]){for(let k=0;k<N;k++)rgb(p[0]+off*tn[0]+(k-corr)*n[0],p[1]+off*tn[1]+(k-corr)*n[1],k*3);
      let ok=true;for(let j=0;j<N*3;j++){if(pr[j]!==pr[j]){ok=false;break}}if(!ok)continue;for(let j=0;j<N*3;j++)pa[j]+=pr[j];na++}
     for(let k=0;k<N;k++)rgb(p[0]+(k-corr)*n[0],p[1]+(k-corr)*n[1],k*3);
     if(na){for(let j=0;j<N*3;j++)if(pr[j]===pr[j])pr[j]=(pr[j]+pa[j])/(na+1);for(let k=0;k<N;k++){const j=k*3;s[k]=pr[j]===pr[j]?(pr[j]*u[0]+pr[j+1]*u[1]+pr[j+2]*u[2]-base)/(top-base):0}}
     for(let k=0;k<N;k++){let a=0,ws=0;for(let d=-5;d<=5;d++){const j=k+d;if(j<0||j>=N)continue;const g=GK[d+5];a+=g*s[j];ws+=g}ds[k]=a/ws}
     smax=0;for(let k=0;k<N;k++){s[k]=ds[k];if(s[k]>smax)smax=s[k]}weak=Math.min(.2,Math.max(.04,5*noise()))}
    // with a picked colour a line that stays faint is still taken when it is clearly there (the colour check below decides)
    if(dbg.trace)dbg.trace.push([+smax.toFixed(3),+weak.toFixed(3)]);if(smax<weak&&!(bl&&pal&&smax>=.03&&(top-base)*smax>=6)){no('weak');continue}if(smax<1)for(let k=0;k<N;k++)s[k]/=smax;
    for(let k=1;k<N-1;k++)ds[k]=(s[k+1]-s[k-1])/2;ds[0]=ds[N-1]=0;
    // edge pairs: a rise, then a fall, the right width apart, line colour in between; near the prediction is better
    const wmin=Math.max(.8,.4*we-1),wmax=we*1.6+4*(o.blur||0)+6,sig=Math.max(2,corr/2);let best=null;
    const ups=[],dns=[];for(let k=1;k<N-1;k++){if(ds[k]>.1&&ds[k]>=ds[k-1]&&ds[k]>=ds[k+1])ups.push(k);if(ds[k]<-.1&&ds[k]<=ds[k-1]&&ds[k]<=ds[k+1])dns.push(k)}
    const sub=k=>{const a=ds[k-1],b=ds[k],e=ds[k+1],q=a-2*b+e;return k+(Math.abs(q)>1e-9?Math.max(-.5,Math.min(.5,.5*(a-e)/q)):0)};
    for(const i of ups)for(const j of dns){if(j<=i)continue;const xi=sub(i),xj=sub(j),W=xj-xi;if(W<wmin||W>wmax)continue;
     let pl=0,np=0;for(let k=Math.ceil(xi);k<=Math.floor(xj);k++){pl+=s[k];np++}pl=np?pl/np:s[Math.round((xi+xj)/2)];if(pl<.45)continue;
     const cpos=(xi+xj)/2-corr,sc=Math.min(ds[i],-ds[j])*Math.min(1.2,pl)*Math.exp(-cpos*cpos/(2*sig*sig));if(!best||sc>best.sc)best={sc,cpos,W}}
    if(!best&&we<3){let bk=-1,bv=.6;for(let k=1;k<N-1;k++)if(s[k]>bv&&s[k]>=s[k-1]&&s[k]>=s[k+1]){bv=s[k];bk=k}
     if(bk>0){const a=s[bk-1],b=s[bk],e=s[bk+1],q=a-2*b+e,x=bk+(Math.abs(q)>1e-9?Math.max(-.5,Math.min(.5,.5*(a-e)/q)):0);let W=0;for(let k=0;k<N;k++)if(s[k]>.5)W++;
      const cpos=x-corr;best={sc:.3*bv*Math.exp(-cpos*cpos/(2*sig*sig)),cpos,W}}}
    if(!best||best.sc<.02){no('pair');continue}
    const m=[p[0]+best.cpos*n[0],p[1]+best.cpos*n[1]];
    // the picked line colour: the middle of the strip must look like it (lines of other sports do not)
    if(pal){const j=Math.round(best.cpos+corr)*3;if(j>=0&&j<pr.length&&pr[j]===pr[j]){let al=0,e=1e9;for(const F0 of [FL,FR,Fm]){const v=[pal.l[0]-F0[0],pal.l[1]-F0[1],pal.l[2]-F0[2]],dv=Math.hypot(...v)||1,d0=pr[j]-F0[0],d1=pr[j+1]-F0[1],d2=pr[j+2]-F0[2],a=(d0*v[0]+d1*v[1]+d2*v[2])/(dv*dv),ee=Math.hypot(d0-a*v[0],d1-a*v[1],d2-a*v[2]);if(ee<e){e=ee;al=a}}const amin=bl?Math.min(.2,.4*smax):.2;if(al<amin||e>Math.max(16,.45*dd*Math.min(1,al))){no(al<amin?'al':'e');continue}}}
    out.push({li,si,m,n,we,W:best.W,sc:best.sc,cp:best.cpos})}
   // a border counts only between the line's own two floors, the same on either side as along the whole line (a player
   // or a shadow beside the line makes a border too, but only in a few strips)
   if(ec.length>=3){const m3=A=>[0,1,2].map(i=>med(A.map(c=>c[i]))),cd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),mL=m3(sL),mR=m3(sR),dm=cd(mL,mR);
    if(dm>=45)for(const e of ec)if(cd(e.FL,mL)<=.35*dm&&cd(e.FR,mR)<=.35*dm)out.push(e.q)}}
  return {meas:out,npred};
 }
 // per line, the offsets from the prediction vary smoothly (straight: linearly, arcs: a parabola); points off that
 // (a player's shoe, a line of another sport crossing) are dropped
 function clean(meas,c,k1,Mo,w,h,useCons){
  const by=new Map();for(const q of meas){q.mu=undist(q.m,k1,w,h);const S=Mo.S[q.si],p=pu(c,S.x,S.y,w,h);if(!p)continue;
   const a=pu(c,S.x-.6*S.tx,S.y-.6*S.ty,w,h),b=pu(c,S.x+.6*S.tx,S.y+.6*S.ty,w,h);if(!a||!b)continue;const tn=nz([b[0]-a[0],b[1]-a[1]]);q.nu=[-tn[1],tn[0]];
   q.o=q.nu[0]*(q.mu[0]-p[0])+q.nu[1]*(q.mu[1]-p[1]);q.s=tn[0]*p[0]+tn[1]*p[1];if(!by.has(q.li))by.set(q.li,[]);by.get(q.li).push(q)}
  const keep=[],tol=1.5*Math.max(1,w/640);
  for(const [li,Q] of by){const fm=Mo.lines[li].fam,deg=fm==='A'?2:fm==='H'?0:1,n=deg+1;
   // along the line: straight lines by their place in the picture, arcs by their place on the arc (their tangent turns)
   const X=q=>fm==='A'?q.si:q.s;
   // where the real line is among strays (letters, logos, a paint edge, players): the offsets most strips agree on.
   // Fit through a few points at a time, keep the fit most strips lie close to (real footage: often half are strays)
   const cons=Q=>{if(Q.length<deg+4)return null;let z=li*7919+13;const rnd=k=>{z=(z*16807)%2147483647;return z%k};let bestN=0,bestE=1e9,bestF=null;const seen=new Map();
    const fitK=P=>{const s0=X(P[0]),Nm=Array.from({length:n},()=>new Array(n).fill(0)),bv=new Array(n).fill(0);
     for(const q of P){const x=X(q)-s0,pw=[1,x,x*x];for(let a=0;a<n;a++){bv[a]+=pw[a]*q.o;for(let e=0;e<n;e++)Nm[a][e]+=pw[a]*pw[e]}}for(let a=0;a<n;a++)Nm[a][a]+=1e-9;const cf=solveN(Nm,bv,n);return cf?{s0,cf}:null};
    const off=(F,q)=>{const x=X(q)-F.s0;return Math.abs(q.o-(F.cf[0]+(deg>0?F.cf[1]*x:0)+(deg>1?F.cf[2]*x*x:0)))};
    const tries=deg===0?Q.length:Math.min(300,deg===1?Q.length*(Q.length-1)/2:300);
    for(let t=0;t<tries;t++){let P;if(deg===0)P=[Q[t]];else{const S=new Set();let g=0;while(S.size<n&&g++<50)S.add(rnd(Q.length));if(S.size<n)continue;P=[...S].map(i=>Q[i])}
     if(deg>0){const xs=P.map(X).sort((a,b)=>a-b);let ok=true;for(let k=1;k<xs.length;k++)if(xs[k]-xs[k-1]<1e-6)ok=false;if(!ok)continue}
     const F=fitK(P);if(!F)continue;let cnt=0,e=0;for(const q of Q){const r=off(F,q);if(r<=tol){e+=r;if(seen.get(q.si)!==t){seen.set(q.si,t);cnt++}}}
     if(cnt>bestN||cnt===bestN&&e<bestE){bestN=cnt;bestE=e;bestF=F}}
    return bestF?{n:bestN,inl:Q.filter(q=>off(bestF,q)<=tol)}:null};
   // line pairs and floor borders (q.e) together: whichever runs along the line in most strips (a border that only runs
   // beside the line, a board or a bench, is caught after the camera solve: borderCheck)
   let use=Q.slice();if(useCons!==false){const r=cons(Q);if(r&&r.n>=deg+2)use=r.inl}
   for(let it=0;it<3&&use.length>=deg+2;it++){
    const s0=med(use.map(X)),Nm=Array.from({length:n},()=>new Array(n).fill(0)),bv=new Array(n).fill(0),sc=Math.max(1,...use.map(q=>Math.abs(X(q)-s0)));
    for(const q of use){const x=(X(q)-s0)/sc,pw=[1,x,x*x];for(let a=0;a<n;a++){bv[a]+=pw[a]*q.o;for(let e=0;e<n;e++)Nm[a][e]+=pw[a]*pw[e]}}
    for(let a=0;a<n;a++)Nm[a][a]+=1e-9;const cf=solveN(Nm,bv,n);if(!cf)break;
    const res=Q.map(q=>{const x=(X(q)-s0)/sc;return q.o-(cf[0]+cf[1]*x+(deg>1?cf[2]*x*x:0))});const mad=med(use.map(q=>Math.abs(res[Q.indexOf(q)])))*1.4826,lim=Math.max(1.2,3.5*mad);
    use=Q.filter((q,i)=>Math.abs(res[i])<=lim)}
   // a strip may give a line pair and a border: keep the one nearer the line
   if(use.length>1){const s0=med(use.map(X));let cf=null;if(use.length>=deg+2){const sc2=Math.max(1,...use.map(q=>Math.abs(X(q)-s0))),Nm=Array.from({length:n},()=>new Array(n).fill(0)),bv=new Array(n).fill(0);
     for(const q of use){const x=(X(q)-s0)/sc2,pw=[1,x,x*x];for(let a=0;a<n;a++){bv[a]+=pw[a]*q.o;for(let e=0;e<n;e++)Nm[a][e]+=pw[a]*pw[e]}}for(let a=0;a<n;a++)Nm[a][a]+=1e-9;const c2=solveN(Nm,bv,n);if(c2)cf={c2,sc2}}
    const rs=q=>{if(!cf)return 0;const x=(X(q)-s0)/cf.sc2;return Math.abs(q.o-(cf.c2[0]+cf.c2[1]*x+(deg>1?cf.c2[2]*x*x:0)))};
    const one=new Map();for(const q of use){const o=one.get(q.si);if(!o||rs(q)<rs(o))one.set(q.si,q)}use=[...one.values()]}
   if(use.length>=(fm==='H'?2:3))for(const q of use)keep.push(q)}
  return keep;
 }
 // --- 4. one camera for all measured line points: Levenberg-Marquardt on the distance of each point from its line
 // (across the line only, so a point may slide along it). mode 'rot': the camera stays where it is (C), it turns and
 // zooms; 'full': it may move too. Weak pulls: towards the predicted camera (pri) and towards a level camera.
 function solve(meas,Mo,c0,mode,o,w,h){
  const A=w/h,full=mode!=='rot',np=full?7:4,C0=posOf(c0),ts=Math.hypot(...c0.t)||1;
  const cam=p=>{const f=c0.f*Math.exp(p[0]);if(full){const R=M.mul(c0.R,rodr([p[1],p[2],p[3]]));return {f,R,t:[c0.t[0]+ts*p[4],c0.t[1]+ts*p[5],c0.t[2]+ts*p[6]]}}
   const R=M.mul(rodr([p[1],p[2],p[3]]),c0.R);return {f,R,t:[0,1,2].map(i=>-(R[i*3]*C0[0]+R[i*3+1]*C0[1]+R[i*3+2]*C0[2]))}};
  const pri=o.pri||[.08,.04,.04,.04,.03,.03,.03],lev=o.level==null?.1:o.level;
  const wb=meas.map(q=>Math.min(1.5,.4+q.sc*3)*(q.W>q.we*2.2+3?.5:1));let wt=wb.slice();
  const res=(p,onlyM)=>{const c=cam(p),r=[];
   for(let i=0;i<meas.length;i++){const q=meas[i],S=Mo.S[q.si],z=pu(c,S.x,S.y,w,h);const sw=Math.sqrt(wt[i]);r.push(z?sw*(q.nu[0]*(q.mu[0]-z[0])+q.nu[1]*(q.mu[1]-z[1])):sw*50)}
   if(onlyM)return r;
   for(let k=0;k<np;k++)r.push(p[k]/pri[k]);
   if(lev)r.push(c.R[2]/lev);
   return r};
  const E=r=>r.reduce((s,v)=>s+v*v,0),hs=[1e-5,1e-6,1e-6,1e-6,1e-6,1e-6,1e-6];
  let p=new Array(np).fill(0),J=null;
  const lm=()=>{let r=res(p),e=E(r),lam=1e-3;
   for(let it=0;it<40;it++){J=hs.slice(0,np).map((hh,k)=>{const q=p.slice();q[k]+=hh;const rk=res(q);return rk.map((v,j)=>(v-r[j])/hh)});
    const N=[],g=[];for(let i=0;i<np;i++){N.push([]);let s=0;for(let j=0;j<r.length;j++)s+=J[i][j]*r[j];g.push(-s);for(let k=0;k<np;k++){let t=0;for(let j=0;j<r.length;j++)t+=J[i][j]*J[k][j];N[i].push(t)}}
    let done=false;for(let tr=0;tr<8;tr++){const Nl=N.map((row,i)=>row.map((v,k)=>i===k?v*(1+lam)+1e-12:v)),dp=solveN(Nl,g,np);if(!dp){lam*=10;continue}
     const q=p.map((v,k)=>v+dp[k]),rq=res(q),eq=E(rq);if(eq<e){const gain=e-eq;p=q;r=rq;e=eq;lam=Math.max(1e-9,lam/3);if(gain<1e-10*(1+e))done=true;break}lam*=4;if(lam>1e9){done=true;break}}
    if(done)break}};
  lm();
  // robust: points far off their line count less (Huber), then once more
  for(let round=0;round<2;round++){const r=res(p,true);wt=wb.map((v,i)=>{const a=Math.abs(r[i])/Math.sqrt(wt[i]||1e-9);return v*(a<1.5?1:1.5/a)});lm()}
  const rm=res(p,true),dof=Math.max(1,meas.length-np);let ss=0,sw=0;rm.forEach((v,i)=>{ss+=v*v;sw+=wt[i]});const s2=Math.max(.25,ss/dof*meas.length/Math.max(1e-9,sw));
  // covariance of the camera numbers (from the Jacobian of the measured points and the weak pulls)
  const N=[];for(let i=0;i<np;i++){N.push([]);for(let k=0;k<np;k++){let t=0;for(let j=0;j<J[i].length;j++)t+=J[i][j]*J[k][j];N[i].push(t)}}
  const Ci=invN(N,np),Cov=Ci?Ci.map(r=>r.map(v=>v*s2)):null;
  return {c:cam(p),p,cam,Cov,rms:Math.sqrt(ss/Math.max(1e-9,sw)),np};
 }
 // how far each line can be off (1 sigma, px) where it lies in the picture or up to half a picture beyond it
 function sigmas(F,Mo,w,h){
  const out={},{cam,p,Cov,np}=F;if(!Cov)return out;const hs=[1e-5,1e-6,1e-6,1e-6,1e-6,1e-6,1e-6],cs=[cam(p)];
  for(let k=0;k<np;k++){const q=p.slice();q[k]+=hs[k];cs.push(cam(q))}
  for(const L of Mo.lines){let mx=-1,inPic=false;
   for(let j=0;j<L.idx.length;j+=4){const S=Mo.S[L.idx[j]],z=pu(cs[0],S.x,S.y,w,h);if(!z||z[0]<-w/2||z[0]>1.5*w||z[1]<-h/2||z[1]>1.5*h)continue;
    const a=pu(cs[0],S.x-.6*S.tx,S.y-.6*S.ty,w,h),b=pu(cs[0],S.x+.6*S.tx,S.y+.6*S.ty,w,h);if(!a||!b)continue;const t=nz([b[0]-a[0],b[1]-a[1]]),n=[-t[1],t[0]];
    const g=[];for(let k=0;k<np;k++){const zk=pu(cs[k+1],S.x,S.y,w,h);g.push(zk?(n[0]*(zk[0]-z[0])+n[1]*(zk[1]-z[1]))/hs[k]:0)}
    // 1.6: the errors along one line are not independent (measured on synthetic pictures: with it, 9 of 10 true errors lie within 2 sigma)
    let v=0;for(let a2=0;a2<np;a2++)for(let b2=0;b2<np;b2++)v+=g[a2]*Cov[a2][b2]*g[b2];mx=Math.max(mx,Math.max(.4,1.6*Math.sqrt(Math.max(0,v))));
    if(z[0]>=0&&z[0]<=w&&z[1]>=0&&z[1]<=h)inPic=true}
   if(mx>=0)out[L.id]={s:+mx.toFixed(2),in:inPic}}
  return out;
 }

 // --- 5. the rules: lines from lines, without a camera. Parallel floor lines meet in one vanishing point; along a line
 // the board positions map to the picture by a 1-D projective map, fixed by two points and the vanishing point
 // (cross-ratio). So the sidelines follow from the angle of the zone edges and where they cross the free-throw line.
 const fitLine=pts=>{if(pts.length<2)return null;let mx=0,my=0;for(const p of pts){mx+=p[0];my+=p[1]}mx/=pts.length;my/=pts.length;
  let a=0,b=0,e=0;for(const p of pts){const x=p[0]-mx,y=p[1]-my;a+=x*x;b+=x*y;e+=y*y}const th=.5*Math.atan2(2*b,a-e),d=[Math.cos(th),Math.sin(th)];return nz3([-d[1],d[0],d[1]*mx-d[0]*my])};
 const nz3=l=>{const n=Math.hypot(l[0],l[1])||1;return [l[0]/n,l[1]/n,l[2]/n]};
 // the same with its noise: the centre, the spread along the line, and σ of the offset and of the angle
 const fitLineE=pts=>{const l=fitLine(pts);if(!l)return null;let mx=0,my=0;for(const p of pts){mx+=p[0];my+=p[1]}mx/=pts.length;my/=pts.length;
  let r=0,al=0;for(const p of pts){const d=l[0]*p[0]+l[1]*p[1]+l[2],t=-l[1]*(p[0]-mx)+l[0]*(p[1]-my);r+=d*d;al+=t*t}const n=pts.length;r=Math.sqrt(r/Math.max(1,n-2))+.15;al=Math.sqrt(al/n)||1;
  return {l,m:[mx,my],so:r/Math.sqrt(n),sa:r/(Math.sqrt(n)*al)}};
 // a shaken copy of a line: turned by da about its centre and moved by do
 const shake=(E,da,dof)=>{const th=Math.atan2(E.l[1],E.l[0])+da,a=Math.cos(th),b=Math.sin(th);return [a,b,-(a*E.m[0]+b*E.m[1])+dof]};
 // the meeting point of several lines (least squares), homogeneous
 function vp(Ls,ws){if(Ls.length<2)return null;if(Ls.length===2)return cross(Ls[0],Ls[1]);const N=new Array(9).fill(0);Ls.forEach((l,k)=>{const g=ws?ws[k]:1;for(let i=0;i<3;i++)for(let j=0;j<3;j++)N[i*3+j]+=g*l[i]*l[j]});return M.smallest(N,3)}
 // along a picture line: board coordinate u -> picture point, from points [{u, p}] (≥2) and the vanishing point V (u = ∞)
 function map1(P,V){if(P.length<2||!V)return null;const A=[P[0].p[0],P[0].p[1],1],u0=P[0].u;let sn=0,sd=0;
  for(let i=1;i<P.length;i++){const B=[P[i].p[0],P[i].p[1],1],du=P[i].u-u0;if(Math.abs(du)<1e-9)continue;const bA=cross(B,A),bV=cross(B,V),q=bV[0]*bV[0]+bV[1]*bV[1]+bV[2]*bV[2];sn+=-(bA[0]*bV[0]+bA[1]*bV[1]+bA[2]*bV[2])*du;sd+=du*du*q}
  if(!(sd>0))return null;const k=sn/sd;return u=>{const q=[A[0]+k*(u-u0)*V[0],A[1]+k*(u-u0)*V[1],A[2]+k*(u-u0)*V[2]];return Math.abs(q[2])>1e-12?[q[0]/q[2],q[1]/q[2]]:null}}
 const meetP=(a,b)=>{const v=cross(a,b);return Math.abs(v[2])>1e-12?[v[0]/v[2],v[1]/v[2]]:null};
 // seen straight lines (picture lines from their measured points) -> every straight line of the model by the rules
 function rules(seenL,Mo,w,h,hz,W){
  // W: weight per seen line (1/σ² of its position across the picture); a short far line then counts little
  const wt=li=>W&&W.has(li)?W.get(li):1;
  const LON=[],TRA=[];for(const [li,l] of seenL){const L=Mo.lines[li];if(L.fam==='L')LON.push({x:L.x,l,w:wt(li)});else if(L.fam==='Q')TRA.push({y:L.y,l,w:wt(li)})}
  const out={};if(LON.length<2&&TRA.length<2)return out;
  let VL=LON.length>=2?vp(LON.map(o=>o.l),LON.map(o=>o.w)):null,VQ=TRA.length>=2?vp(TRA.map(o=>o.l),TRA.map(o=>o.w)):null;
  // one vanishing point only: the other lies on the horizon (the floor's vanishing line), level if nothing better is known
  const hzOf=V=>hz||(Math.abs(V[2])>1e-12?[0,1,-V[1]/V[2]]:null);
  if(VL&&!VQ&&TRA.length===1){const z=hzOf(VL);if(z)VQ=cross(TRA[0].l,z)}
  if(VQ&&!VL&&LON.length===1){const z=hzOf(VQ);if(z)VL=cross(LON[0].l,z)}
  const xs=[...new Set(Mo.lines.filter(L=>L.fam==='L').map(L=>L.x))],ys=[...new Set(Mo.lines.filter(L=>L.fam==='Q').map(L=>L.y))];
  // a rule line from its points (each with the weight of the line it came from): through their weighted middle and the
  // vanishing point; without one, through the two farthest points
  const thru=(Q,V)=>{let sw=0,mx=0,my=0;for(const q of Q){sw+=q[2];mx+=q[2]*q[0];my+=q[2]*q[1]}
   if(V&&sw>0)return cross([mx/sw,my/sw,1],V);if(Q.length<2)return null;const a=Q[0],b=Q[Q.length-1];return cross([a[0],a[1],1],[b[0],b[1],1])};
  // longitudinal lines at every x: along each seen transverse line by the 1-D map (crossings with the seen longitudinal ones and V_Q)
  const atX=new Map();if(VQ&&LON.length>=1)for(const T of TRA){const P=LON.map(o=>({u:o.x,p:meetP(T.l,o.l)})).filter(o=>o.p);const f=map1(P,VQ);if(!f)continue;for(const x of xs){const q=f(x);if(q){if(!atX.has(x))atX.set(x,[]);atX.get(x).push([q[0],q[1],T.w])}}}
  for(const x of xs){const Q=atX.get(x);if(!Q)continue;const l=thru(Q,VL);if(l)out['x'+x]=nz3(l)}
  const atY=new Map();if(VL&&TRA.length>=1)for(const G of LON){const P=TRA.map(o=>({u:o.y,p:meetP(G.l,o.l)})).filter(o=>o.p);const f=map1(P,VL);if(!f)continue;for(const y of ys){const q=f(y);if(q){if(!atY.has(y))atY.set(y,[]);atY.get(y).push([q[0],q[1],G.w])}}}
  for(const y of ys){const Q=atY.get(y);if(!Q)continue;const l=thru(Q,VQ);if(l)out['y'+y]=nz3(l)}
  return out;
 }
 // farthest distance (px) between a rule line and the camera's line, over the part in the picture (a little margin)
 function ruleDiff(l,c,L,Mo,w,h){let mx=-1;for(let j=0;j<L.idx.length;j+=4){const S=Mo.S[L.idx[j]],z=pu(c,S.x,S.y,w,h);if(!z||z[0]<-.1*w||z[0]>1.1*w||z[1]<-.1*h||z[1]>1.1*h)continue;mx=Math.max(mx,Math.abs(l[0]*z[0]+l[1]*z[1]+l[2]))}return mx}

 // the colour that most measured line centres share (a medoid: the sample with most others near it), or null
 function lineColour(P,meas){const {w,h,R,G,B}=P,C=[];for(const q of meas){if(q.e)continue;const x=Math.round(q.m[0]),y=Math.round(q.m[1]);if(x<0||y<0||x>=w||y>=h)continue;const i=y*w+x;C.push([R[i],G[i],B[i]])}
  if(C.length<12)return null;const step=Math.max(1,Math.floor(C.length/80));let best=null,bn=0;
  for(let a=0;a<C.length;a+=step){let n=0;for(const b of C)if(Math.hypot(C[a][0]-b[0],C[a][1]-b[1],C[a][2]-b[2])<40)n++;if(n>bn){bn=n;best=C[a]}}
  if(bn<.5*C.length)return null;const near=C.filter(b=>Math.hypot(best[0]-b[0],best[1]-b[1],best[2]-b[2])<40);return [0,1,2].map(k=>med(near.map(b=>b[k])))}
 // a line measured mostly by a floor border must agree with the rest of the picture: a board, a bench or a row of
 // players along a line makes such a border too. The camera from the other lines says where the line lies; a border
 // clearly off it (more than 2 px and 3 sigma) is left out
 function borderCheck(meas,F,Mo,c,mode,so,w,h){
  const nE=new Map(),nA=new Map();for(const q of meas){nA.set(q.li,(nA.get(q.li)||0)+1);if(q.e)nE.set(q.li,(nE.get(q.li)||0)+1)}
  const bl=[...nE].filter(([li,k])=>k>.5*nA.get(li)).map(([li])=>li);if(!bl.length)return {meas,F};
  const rest=meas.filter(q=>!bl.includes(q.li));if(rest.length<8)return {meas,F};
  const FB=solve(rest,Mo,c,mode,so,w,h),sg=sigmas(FB,Mo,w,h),sc=w/640,drop=new Set();
  for(const li of bl){const L=Mo.lines[li];let s=0,n=0;
   for(const q of meas){if(q.li!==li)continue;const S=Mo.S[q.si],z=pu(FB.c,S.x,S.y,w,h);if(!z)continue;s+=q.nu[0]*(q.mu[0]-z[0])+q.nu[1]*(q.mu[1]-z[1]);n++}
   const g=sg[L.id];if(n&&Math.abs(s/n)>Math.max(2*sc,3*(g?g.s:0)))drop.add(li)}
  if(!drop.size)return {meas,F};const m2=meas.filter(q=>!drop.has(q.li));return {meas:m2,F:solve(m2,Mo,c,mode,so,w,h)}}
 // --- 6. one picture: from a predicted camera, measure every line, solve, measure again closer, solve
 function track(img,o){
  const t0=now(),P=D.prep(img),{w,h}=P,A=w/h,Mo=model(o.rm),k1=o.k1||0;
  // picked colours, adapted to this picture's light (returned, so that a pass can follow them)
  let pal=null,paO=null;if(o.pal){const pa=D.palAdapt(P,o.pal);paO={f:pa.f,l:pa.l};pal={l:pa.l,tl:Math.max(30,1.6*Math.max(...pa.tol))}}
  let c=o.cam||camOf(o.H,A),mode=o.C?'rot':'full';
  // a known place: the camera stands exactly there (only turn and zoom are open), else it does not drift away over the keys
  if(o.C){const Cc=posOf(c);if(Math.hypot(Cc[0]-o.C[0],Cc[1]-o.C[1],Cc[2]-o.C[2])>3)mode='full';else{const R=c.R;c={...c,t:[0,1,2].map(i=>-(R[i*3]*o.C[0]+R[i*3+1]*o.C[1]+R[i*3+2]*o.C[2]))}}}
  const sc=w/640;let F=null,meas=[],npred=null,corr=o.corr||Math.round(14*sc),blur=o.blur||0;
  for(const pass of [0,1,2]){
   let r=strips(P,c,k1,Mo,{corr,sp:Math.max(3,4*sc),pal,blur,edges:o.edges});
   // a blurred picture: the lines are wider than any width allowed without knowing the blur, so try with some
   if(pass===0&&!o.blur){const np=r.npred.reduce((a,b)=>a+b,0);for(const b2 of [3,6]){if(r.meas.length>=.3*np)break;const r2=strips(P,c,k1,Mo,{corr,sp:Math.max(3,4*sc),pal,blur:b2*sc,edges:o.edges});if(r2.meas.length>Math.max(1.5*r.meas.length,.25*np)&&med(r2.meas.filter(q=>!q.e).map(q=>q.W-q.we))>=1.5*b2*sc){r=r2;blur=b2*sc}}}
   meas=clean(r.meas,c,k1,Mo,w,h,o.cons);npred=r.npred;
   if(meas.length<8)return {ok:false,conf:0,n:meas.length,ms:now()-t0};
   const pri=pass===0?(o.pri||[.15,.06,.06,.06,.05,.05,.05]):[.3,.15,.15,.15,.1,.1,.1];
   F=solve(meas,Mo,c,mode,{pri,level:o.level},w,h);
   // no picked colours: the court's line colour is learnt from the first pass (the colour most measured lines share),
   // so that lines of other sports beside them (darker, other colour) are not taken in the next passes
   if(!pal&&pass===0){const lc=lineColour(P,meas);if(lc)pal={l:lc,auto:true}}
   // a camera that cannot stay where it was: let it move (hand-held, a dolly)
   if(mode==='rot'&&F.rms>.3*sc){const F2=solve(meas,Mo,c,'full',{pri,level:o.level},w,h);if(F2.rms<F.rms*.75){F=F2;mode='full'}}
   ({meas,F}=borderCheck(meas,F,Mo,c,mode,{pri,level:o.level},w,h));
   // the next pass looks closer, but never so close that a blurred line fills the whole window
   const ws=meas.filter(q=>!q.e).map(q=>q.W-q.we);blur=Math.max(0,med(ws)/2);
   c=F.c;corr=Math.max(Math.round(4*sc),Math.round(2.5*blur+1),Math.min(corr,Math.round(2.5*F.rms+3*sc)))}
  // what was seen, what follows from it, and how sure
  const by=new Map();for(const q of meas){if(!by.has(q.li))by.set(q.li,[]);by.get(q.li).push(q)}
  const seen=[],seenL=new Map(),seenE=new Map(),fams=new Set();
  for(const [li,Q] of by){const L=Mo.lines[li],need=L.fam==='H'?2:Math.max(4,.3*npred[li]);if(Q.length<need)continue;seen.push(L.id);fams.add(L.fam==='H'?'Q':L.fam);if(L.st&&L.fam!=='H'){const E=fitLineE(Q.map(q=>q.mu));if(E){seenE.set(li,E);seenL.set(li,E.l)}}}
  const c2=F.c,Hpx=[c2.f*c2.R[0]+A/2*c2.R[6],c2.f*c2.R[1]+A/2*c2.R[7],c2.f*c2.t[0]+A/2*c2.t[2],c2.f*c2.R[3]+.5*c2.R[6],c2.f*c2.R[4]+.5*c2.R[7],c2.f*c2.t[1]+.5*c2.t[2],c2.R[6],c2.R[7],c2.t[2]].map((v,i)=>i<6?v*h:v);
  const Hi=M.inv(Hpx),hz=Hi?nz3([Hi[6],Hi[7],Hi[8]]):null;
  // a seen line whose own fit leaves the camera's line (an edge beside it, a shadow) would carry its error into the rules: leave it out there
  const bias={};for(const [li,E] of [...seenE]){const L=Mo.lines[li],d=ruleDiff(E.l,F.c,L,Mo,w,h);bias[L.id]=+d.toFixed(1);if(d>Math.max(1.5*sc,4*E.so+.5)){seenE.delete(li);seenL.delete(li)}}
  const bMax=Math.max(0,...Object.values(bias));
  const RW=new Map();for(const [li,E] of seenE)RW.set(li,1/(E.so*E.so+Math.pow(E.sa*w/2,2)));
  const sg=sigmas(F,Mo,w,h),RL=rules(seenL,Mo,w,h,hz,RW),der={},chk={};let sIn=0;
  if(o.dbg){o.dbg.seenL=[...seenL];o.dbg.hz=hz;o.dbg.c=F.c;o.dbg.RW=[...RW]}
  // the rule's own noise: the same rules from slightly shaken seen lines (their fit noise), a fixed sequence
  const RS=[];if(Object.keys(RL).length){let z=12345;const g=()=>{let u=0;for(let k=0;k<4;k++){z=(z*1103515245+12345)&0x7fffffff;u+=z/0x7fffffff}return (u-2)*1.732};
   for(let k=0;k<8;k++){const Ls=new Map();for(const [li,E] of seenE)Ls.set(li,shake(E,g()*E.sa,g()*E.so));RS.push(rules(Ls,Mo,w,h,hz,RW))}}
  for(const L of Mo.lines){const g=sg[L.id];if(!g)continue;let s=g.s;
   // the second way: the rule line (no camera) against the camera's line; only what goes beyond the rule's own noise counts
   const key=L.fam==='L'?'x'+L.x:L.fam==='Q'?'y'+L.y:null,rl=key&&RL[key];if(rl&&!seen.includes(L.id)){const d=ruleDiff(rl,F.c,L,Mo,w,h);
    if(d>=0){let sr=0,nr=0;for(const R2 of RS){const l2=R2[key];if(!l2)continue;const d2=ruleDiff(l2,F.c,L,Mo,w,h);if(d2>=0){sr+=(d2-d)*(d2-d);nr++}}sr=nr?Math.sqrt(sr/nr):d;
     chk[L.id]=+d.toFixed(1);const ex=Math.max(0,d-2*sr-s);if(ex>0)s=Math.hypot(s,ex/2)}}
   // the seen lines' own disagreement with the camera is a floor for every derived one (half of the largest; measured across the line:
   // with it 95-99 % of true errors lie within 2 sigma, without 87-93 %)
   if(!seen.includes(L.id)){s=Math.max(.5,Math.hypot(s,bMax/2));der[L.id]=+s.toFixed(1);if(g.in)sIn=Math.max(sIn,s)}}
  const nIn=meas.length,predN=[...npred].reduce((a,b)=>a+b,0),rec=nIn/Math.max(1,predN);
  const geo=(fams.has('L')&&fams.has('Q'))||(fams.has('A')&&fams.size>=2)?1:fams.has('A')?.7:.45;
  const conf=Math.sqrt(cl(nIn,8,50))*geo*cl(rec,.08,.3)*(F.rms<=1.2*sc?1:1.2*sc/F.rms)*(sIn<=.006*w?1:Math.pow(.006*w/sIn,.7));
  const Cc=posOf(F.c);
  return {ok:conf>=.5,H:HOf(F.c,A),k1,conf:+conf.toFixed(3),rms:+F.rms.toFixed(2),n:nIn,rec:+rec.toFixed(2),seen,der,chk,bias,sIn:+sIn.toFixed(1),
   W:+med(meas.map(q=>q.W)).toFixed(1),blur:+blur.toFixed(1),mode,...(paO?{pal:paO}:{}),cam:{f:F.c.f,C:Cc.map(v=>+v.toFixed(2)),roll:+Math.asin(Math.max(-1,Math.min(1,F.c.R[2]))).toFixed(4)},ms:Math.round(now()-t0)};
 }
 // --- 7. a known camera place: only turn and zoom are open. Look at a grid of board points with a few focal
 // lengths, score each on the line map, then measure the best few properly.
 function place(img,o){
  const t0=now(),P=D.prep(img),{w,h}=P,A=w/h,Mo=model(o.rm);
  const PM=o.pal?D.palMask(P,o.pal):null;let Cm=PM&&PM.n>=80?PM.C:null;
  if(!Cm){const R=D.ridge(P),mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=R.S[i]>R.tau?1:0;Cm=D.centres(mask,w,h,Math.max(6,Math.round(20*w/640)))}
  const Fm=D.feat(Cm,w,h),S=[];for(const L of Mo.lines){if(L.fam==='H')continue;for(let j=0;j<L.idx.length;j+=3)S.push(Mo.S[L.idx[j]])}
  // the share of the court's samples in the picture that lie on a line (a wide view with many lines does not win by number)
  const score=(c,del)=>{let hit=0,n=0;for(const s of S){const z=pd(c,o.k1||0,s.x,s.y,w,h);if(!z||z[0]<1||z[1]<1||z[0]>w-2||z[1]>h-2)continue;n++;const d=Fm.D[(z[1]|0)*w+(z[0]|0)];if(d<del)hit+=1-d/del}return n<20?0:100*hit/n*Math.min(1,n/80)};
  const top=[];
  for(const pl of o.places){const C=pl.C,f0=pl.f||[1,1.6],fs=[];for(let k=0;k<6;k++)fs.push(f0[0]*.8*Math.pow(f0[1]*1.25/(f0[0]*.8),k/5));
   for(let x=-30;x<=180;x+=8)for(let y=-20;y<=290;y+=8)for(const f of fs){const c=lookAt(C,[x,y],f),v=score(c,5);if(v>0)top.push({v,c,pl,x,y,f})}}
  top.sort((a,b)=>b.v-a.v);let best=null;const list=[];
  // the grid is coarse (8 units, several picture widths of a degree): each of the best is refined on a finer grid
  // around it, and only clearly different ones are measured
  const fine=[];for(const T of top.slice(0,30)){let b={...T,r:0};
   for(const [st,del] of [[4,9],[2,5],[1,3]]){b.v=score(b.c,del);let imp=true,it=0;while(imp&&it++<10){imp=false;
    for(const [dx,dy,df,dr] of [[st,0,1,0],[-st,0,1,0],[0,st,1,0],[0,-st,1,0],[0,0,1+.015*st,0],[0,0,1/(1+.015*st),0],[0,0,1,.008*st],[0,0,1,-.008*st]]){
     const x=b.x+dx,y=b.y+dy,f=b.f*df,r=b.r+dr,c=lookAt(T.pl.C,[x,y],f,r),v=score(c,del);if(v>b.v){b={v,c,pl:T.pl,x,y,f,r};imp=true}}}}
   fine.push(b)}
  fine.sort((a,b)=>b.v-a.v);const pick=[];for(const T of fine){if(pick.some(q=>Math.hypot(q.x-T.x,q.y-T.y)<6&&Math.abs(q.f/T.f-1)<.1))continue;pick.push(T);if(pick.length>=8)break}
  if(o.dbg){o.dbg.score=score;o.dbg.pick=pick.map(T=>({v:T.v,x:T.x,y:T.y,f:T.f,H:HOf(T.c,A)}))}
  for(const T of pick){const r=track(img,{...o,cam:T.c,C:T.pl.C,corr:Math.round((o.pcorr||32)*w/640),pri:[.3,.12,.12,.12]});if(r.H){r.place=T.pl.id;r.via='place';list.push(r);if(!best||r.conf>best.conf)best=r}}
  return best?{...best,list,ms:Math.round(now()-t0)}:{ok:false,conf:0,list,ms:Math.round(now()-t0)};
 }
 // --- 8. a picture without anything known: known camera places first, then the search over the whole picture
 // (also on a half-size picture: thick lines become thin, the pyramid), each candidate measured as strips
 function anchor(img,o){
  const t0=now(),A=img.width/img.height,cands=[];let best=null;
  let PL=null;const Mo=model(o.rm);
  // every candidate is checked against the picture: which share of all line pixels does its court explain? A wrong
  // camera can fit a few lines well (strips) and still explain less than the right one. Stands, other sports' lines
  // and the floor's grain stay unexplained for every candidate alike, so the share counts against the best candidate's.
  const all=[];
  const best0=()=>{const mx=Math.max(0,...all.map(r=>r.ex));let b=null;for(const r of all){r.conf=+(r.conf0*cl(r.ex/Math.max(mx,1e-6),.6,.85)*cl(r.ex,.06,.15)).toFixed(3);r.ok=r.conf>=.5;if(!b||r.conf>b.conf)b=r}return b};
  const take=r=>{if(!(r&&r.H))return;if(!PL)PL={P:D.prep(img)};if(!PL.L)PL.L=lineIdx(PL.P,o.pal);r.ex=+explain(r.H,r.k1||0,PL.P,PL.L,Mo).a.toFixed(3);r.conf0=r.conf;all.push(r);best=best0()};
  // every measured view from a known place competes (the share of explained line pixels decides between them)
  if(o.places&&o.places.length){const r=place(img,o);for(const q of r.list||[])take(q);if(best&&best.conf>=.75)return {...best,via:'place',ms:Math.round(now()-t0)}}
  const run=(im,lv)=>{const r=D.calibrate(im,{model:o.model,lens:o.lens,pal:o.pal,cands:6});if(r&&r.H)cands.push({H:r.H,k1:r.k1||0,s:r.conf,lv});for(const q of (r&&r.cands)||[])cands.push({...q,lv});return r};
  // the search on the full picture first, each candidate measured; when none is sure, also on a half-size picture
  // (thick lines become thin there). Measured on the test pictures this order is both surer and quicker.
  // candidates are measured plainly (no consensus line check, no zone borders): both make a wrong candidate look
  // consistent, and a sure wrong anchor is worse than none
  const tryC=(from,n,via)=>{for(const q of cands.slice(from,from+n)){const r=track(img,{...o,H:q.H,k1:q.k1,corr:Math.round(16*img.width/640),edges:false,cons:false});if(r.H){r.via=via;take(r)}}};
  let r0;if(o.order!=='half'){r0=run(img,0);tryC(0,5,'suche');if(!best||best.conf<.75){const n0=cands.length;run(half(img),1);tryC(n0,4,'klein')}}
  else{r0=run(half(img),1);tryC(0,4,'klein');if(!best||best.conf<.75){const n0=cands.length;r0=run(img,0)||r0;tryC(n0,5,'suche')}}
  if(best&&o.all)best={...best,all:all.map(r=>({H:r.H,k1:r.k1,conf0:r.conf0,ex:r.ex,via:r.via,rec:r.rec,n:r.n,rms:r.rms,seen:r.seen&&r.seen.length,sIn:r.sIn}))};
  return best?{...best,ms:Math.round(now()-t0),stats:r0&&r0.stats}:{ok:false,conf:0,ms:Math.round(now()-t0),stats:r0&&r0.stats};
 }
 function lineIdx(P,pal){const {w,h}=P;const PM=pal?D.palMask(P,pal):null;let C=PM&&PM.n>=80?PM.C:null;
  if(!C){const R=D.ridge(P),mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=R.S[i]>R.tau?1:0;C=D.centres(mask,w,h,Math.max(6,Math.round(20*w/640)))}
  const idx=[];for(let i=0;i<C.length;i++)if(C[i])idx.push(i);return {C,idx}}
 function explain(H,k1,P,L,Mo){const {w,h}=P,A=w/h,c=camOf(H,A),Rm=new Uint8Array(w*h),r=3;
  for(const Ln of Mo.lines){if(Ln.fam==='H')continue;let prev=null;for(let j=0;j<Ln.idx.length;j+=2){const S=Mo.S[Ln.idx[j]],q=pd(c,k1,S.x,S.y,w,h);
   if(q&&prev&&Math.hypot(q[0]-prev[0],q[1]-prev[1])<w){const n=Math.ceil(Math.max(Math.abs(q[0]-prev[0]),Math.abs(q[1]-prev[1])));
    for(let k=0;k<=n;k++){const x=Math.round(prev[0]+(q[0]-prev[0])*k/Math.max(1,n)),y=Math.round(prev[1]+(q[1]-prev[1])*k/Math.max(1,n));
     for(let dy=-r;dy<=r;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-r;dx<=r;dx++){const xx=x+dx;if(xx>=0&&xx<w)Rm[yy*w+xx]=1}}}}prev=q}}
  let inside=0,on=0,all=0;const Ci={H,k1,A};
  for(const i of L.idx){all++;const p=M.toCourt(Ci,[(i%w+.5)/w,(((i/w)|0)+.5)/h]);if(!p||p[0]<-4||p[0]>154||p[1]<-4||p[1]>284){continue}inside++;if(Rm[i])on++}
  return {r:inside>30?on/inside:0,a:all>30?on/all:0}}
 function half(img){const w=img.width>>1,h=img.height>>1,d=new Uint8ClampedArray(w*h*4),s=img.data,W=img.width;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4,i=(2*y*W+2*x)*4;for(let k=0;k<4;k++)d[o+k]=(s[i+k]+s[i+4+k]+s[i+W*4+k]+s[i+W*4+4+k])>>2}
  return {width:w,height:h,data:d}}
 return {model,camOf,HOf,posOf,lookAt,pu,pd,strips,clean,solve,sigmas,rules,map1,vp,fitLine,track,place,anchor,half,explain,lineIdx};
}
// the court for the analysis (main thread): both halves (the far one turned), and the marks along the zone (only
// their part outside the zone line, which would otherwise hide them)
function fieldModel(){
 const L=courtLines(2),out=L.concat(L.filter(m=>m.id!=='mittellinie').map(m=>({...m,id:m.id+'-2',pts:m.pts.map(([x,y])=>[150-x,280-y])})));
 const [l0,l1]=CM.lane;
 for(const y of CM.hash){out.push({id:'markierung-l-'+y,f:'h',pts:[[l0-2,y],[l0-.7,y]]},{id:'markierung-r-'+y,f:'h',pts:[[l1+.7,y],[l1+2,y]]},
  {id:'markierung-l-'+y+'-2',f:'h',pts:[[150-l0+.7,280-y],[150-l0+2,280-y]]},{id:'markierung-r-'+y+'-2',f:'h',pts:[[150-l1-2,280-y],[150-l1-.7,280-y]]})}
 return out;
}

// ---------- scene analysis (main thread): cuts, an anchor per camera setting (shot), following forward and back,
// camera places that are found again after a cut. It runs on a second, hidden video, so the visible one keeps its place.
const VROT=[-1,0,150,0,-1,280,0,0,1];
function vAV(){if(VS.av&&VS.av._src===vv.src)return VS.av;const v=document.createElement('video');v.muted=true;v.preload='auto';v.playsInline=true;v.src=vv.src;v._src=vv.src;VS.av=v;return v}
const vAVready=v=>v.readyState>=2?Promise.resolve():new Promise(r=>{const ok=()=>r();v.addEventListener('loadeddata',ok,{once:true});setTimeout(ok,5000)});
const vAVseek=(v,t)=>new Promise(r=>{if(Math.abs(v.currentTime-t)<1e-4&&v.readyState>=2){r();return}v.addEventListener('seeked',r,{once:true});v.currentTime=Math.max(0,Math.min(vDur()-.01,t));setTimeout(r,3000)});
function vAVgrab(v,max){const s=Math.min(1,max/Math.max(VS.vw,VS.vh)),w=Math.max(16,Math.round(VS.vw*s)),h=Math.max(16,Math.round(VS.vh*s)),c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(v,0,0,w,h);const d=x.getImageData(0,0,w,h);return {data:d.data,width:w,height:h}}
// colours relative to the picture's own mean per channel: the light or the exposure changing slowly is no cut
const vHist=img=>{const h=new Float32Array(48),D=img.data,m=[0,0,0];let n=0;for(let i=0;i<D.length;i+=8){m[0]+=D[i];m[1]+=D[i+1];m[2]+=D[i+2];n++}
 const g=m.map(v=>96/Math.max(8,v/Math.max(1,n))),b=v=>Math.min(15,(v)>>4);
 for(let i=0;i<D.length;i+=8){h[b(D[i]*g[0])]++;h[16+b(D[i+1]*g[1])]++;h[32+b(D[i+2]*g[2])]++}let s=0;for(const v of h)s+=v;return h.map(v=>v/s)};
const vL1=(x,y)=>{let s=0;for(let i=0;i<48;i++)s+=Math.abs(x[i]-y[i]);return s};
// a 32 x 18 brightness thumbnail and the mean difference of two (0..1): a cut between two similar views (same floor,
// same light) hardly changes the colours, but it moves everything at once
function vThumb(img){const w=img.width,h=img.height,o=new Float32Array(576),n=new Float32Array(576),D=img.data;
 for(let y=0;y<h;y++){const ty=Math.min(17,(y*18/h)|0);for(let x=0;x<w;x++){const i=(y*w+x)*4,k=ty*32+Math.min(31,(x*32/w)|0);o[k]+=.3*D[i]+.59*D[i+1]+.11*D[i+2];n[k]++}}
 let M=0;for(let k=0;k<576;k++){o[k]/=Math.max(1,n[k]);M+=o[k]}M=128/Math.max(8,M/576);for(let k=0;k<576;k++)o[k]*=M;return o}
const vTD=(a,b)=>{let s=0;for(let i=0;i<576;i++)s+=Math.abs(a[i]-b[i]);return s/576/255};
const vFD=(a,b)=>vL1(a.hs,b.hs)+4*vTD(a.th,b.th);
const vRndH=H=>H.map(v=>+v.toPrecision(7));
// does the picture show more of the far half (y 140..280) than of the near one? (half court: then the frame is turned)
function vFarHalf(H){const C={H,k1:0,A:VS.vw/VS.vh};let n=0,f=0;for(let x=0;x<=150;x+=15)for(let y=5;y<280;y+=10){const q=VM.toImage(C,[x,y]);if(q&&q[0]>=0&&q[0]<=1&&q[1]>=0&&q[1]<=1){if(y<140)n++;else f++}}return f>n}
// what to analyse: every scene with a second around it (merged), or the whole video
function vFieldRanges(){const d=vDur();if(!B.frames.length)return [[0,d]];
 const R=B.frames.map(f=>[Math.max(0,f.t0-1),Math.min(d,f.t1+1)]).sort((a,b)=>a[0]-b[0]),out=[];
 for(const r of R){const l=out[out.length-1];if(l&&r[0]<=l[1]+.4)l[1]=Math.max(l[1],r[1]);else out.push(r.slice())}return out}
// a camera place: the same position (within half a metre, height within 40 cm), maybe seen from the other half's frame
function vPlaceOf(P,r){const C=r.cam.C,near=(p,Q)=>Math.hypot(p.C[0]-Q[0],p.C[1]-Q[1])<5&&Math.abs(p.C[2]-Q[2])<4;
 for(const p of P)if(near(p,C)){p.n++;p.f=[Math.min(p.f[0],r.cam.f),Math.max(p.f[1],r.cam.f)].map(v=>+v.toFixed(3));return {p}}
 const Cr=[150-C[0],280-C[1],C[2]];for(const p of P)if(near(p,Cr)){p.n++;return {p,turn:true}}
 const p={id:'k'+(P.length+1),C:C.map(v=>+v.toFixed(1)),f:[+r.cam.f.toFixed(3),+r.cam.f.toFixed(3)],n:1};P.push(p);return {p,fresh:true}}
// the status of a scene from its keys: sicher, hergeleitet (parts computed, small doubt), unsicher, fehlt
function vSceneStat(f){const c=VS.it&&VS.it.calib,K=c&&c.keys||[];if(!K.length)return {s:'no',t:'Feld nicht erkannt'};
 if(c.mode!=='scenes'&&c.mode!=='track'){const k=K[0];return k.conf>=.8||k.src==='manual'?{s:'ok',t:'Feld erkannt (ein Bild für das ganze Video)'}:{s:'uns',t:'Feld unsicher erkannt'}}
 let I=K.filter(k=>k.t>=f.t0-.11&&k.t<=f.t1+.11);if(!I.length){const a=K.filter(k=>k.t<f.t0).pop(),b=K.find(k=>k.t>f.t1);if(a&&b&&b.t-a.t<=1.2&&b.cut==null)I=[a,b]}
 if(!I.length)return {s:'no',t:'Noch nicht analysiert – „Feld erkennen“ wählen'};
 const bad=I.filter(k=>k.conf<.5).length,du=Math.max(0,...I.map(k=>k.du||0)),cut=I.find(k=>k.cut!=null),lim=.01*640;
 const extra=cut?` · Schnitt bei ${fmtT(cut.cut)}${cut.pl?' – Kamera '+cut.pl.slice(1):''}`:'';
 if(bad===I.length)return {s:'no',t:'Feld in dieser Szene nicht gefunden'+extra};
 if(bad||du>lim||I.some(k=>k.conf<.65))return {s:'uns',t:`Unsicher: ${bad?`an ${bad} von ${I.length} Stellen nicht erkannt`:du>lim?`errechnete Linien bis ± ${Math.round(du*VS.vw/640)} px`:'geringe Sicherheit'}`+extra};
 if(du>=1)return {s:'der',t:`Hergeleitet: nicht sichtbare Linien errechnet (± ${Math.round(du*VS.vw/640)} px)`+extra};
 return {s:'ok',t:'Sicher: die Linien im Bild gemessen'+(du>0?', verdeckte auf unter 1 px genau errechnet':'')+extra};
}
// the whole pass; opt.ranges (default: the scenes), opt.bg (in the background, after a new scene), opt.from (a key by
// hand: follow from there both ways until a sure key or a cut, without touching it)
async function vFieldRun(opt={}){
 const it=VS.it;if(!it||VS.trk||!(vv.readyState>=1))return;
 if(!opt.bg){vPause();vCalCancel(true);vBusy('Feld wird erkannt…')}
 const av=vAV();await vAVready(av);
 const ranges=opt.ranges||vFieldRanges(),step=.2,G=640,model=courtLines(2),rm=fieldModel(),lens=$('#v-wide').checked?'wide':'normal';
 const pal0=vPalOpts();let palT=pal0?clone(pal0):null,palAt=null;const palCut=()=>{if(pal0)palT={...pal0,f:pal0.f.concat(palT.f.slice(pal0.f.length))}};
 const P=(it.calib.places||[]).map(p=>({...p,C:p.C.slice(),f:p.f.slice()})),trk=VS.trk={stop:false,bg:!!opt.bg},K=[],shots=[];
 const tot=ranges.reduce((s,r)=>s+r[1]-r[0],0)||1;let done=0;const t0p=performance.now();
 const prog=(ri,t,a)=>{const p=Math.round(clampN((done+t-a)/tot,0,1)*100);if(opt.bg)$('#v-bgst').textContent=`Neue Szene wird analysiert… ${p} %`;else vBusy(`Feld wird erkannt… ${ranges.length>1?`Abschnitt ${ri+1} von ${ranges.length} · `:''}${p} %`)};
 if(opt.bg){$('#v-bgst').hidden=false;$('#v-bgst').textContent='Neue Szene wird analysiert…'}else{vBusy('Feld wird erkannt… 0 %');vBusyCols(palT)}
 let k1=it.calib.k1||0;
 const placesOpt=()=>P.length?{places:P.map(p=>({id:p.id,C:p.C,f:p.f}))}:{};
 const anchor=async img=>{const r=await vWork('anchor',img,{model,rm,lens,...(palT?{pal:palT}:{}),...placesOpt()});return r};
 const ahead=(t,g0,g1,H)=>{if(!g0||!g1||Math.abs(g1.t-g0.t)>.6)return H;const f=(t-g1.t)/(g1.t-g0.t),Q=LQ.slice(0,7),Pp=Q.map(p=>{const u=VM.app(g0.H,p[0],p[1]),v=VM.app(g1.H,p[0],p[1]);if(!(u[2]>1e-9&&v[2]>1e-9))return null;const x0=u[0]/u[2],y0=u[1]/u[2],x1=v[0]/v[2],y1=v[1]/v[2];return [x1+(x1-x0)*f,y1+(y1-y0)*f]});return Pp.every(Boolean)&&VM.fromPoints(Q,Pp)||H};
 // one result into a key; a sure one also tells where the camera stands
 // one result into a key. Whole court: all keys of a camera place in the place's frame (a search result comes with the
 // visible basket at the board's; turned when the place was first seen from the other half). Half court: the visible
 // basket is always the board's. The camera's position in the key's frame goes with the shot (for turn-only following).
 const full=it.court==='full',turnC=C=>[150-C[0],280-C[1],C[2]];
 const toKey=(r,t,shot,cut)=>{const good=!!(r&&r.H&&!r.error&&r.conf>=.5);let H=good?r.H:null,fl=false;
  if(good&&r.conf>=.8&&r.cam&&!shot.pl){const q=vPlaceOf(P,r);shot.pl=q.p.id;shot.turn=!!q.turn&&full}
  if(good){if(full){if(shot.turn&&r.via&&r.via!=='place')fl=true}else fl=vFarHalf(H);if(fl)H=VM.unit(VM.mul(H,VROT));if(r.cam)shot.cC=fl?turnC(r.cam.C):r.cam.C}
  const k={t:+t.toFixed(3),H:vRndH(H||(shot.last?shot.last.H:it.calib.keys[0]?it.calib.keys[0].H:[1,0,0,0,1,0,0,0,1])),conf:+((r&&r.conf)||0).toFixed(3),src:'scene'};
  if(cut!=null)k.cut=+cut.toFixed(3);if(shot.pl)k.pl=shot.pl;if(good){k.sn=(r.seen||[]).length;k.du=+(r.sIn||0).toFixed(1);if(r.k1!=null)k1=r.k1}
  // the colours follow the light: as much per key as 0.35 per 0.2 s (keys come farther apart when the picture is still)
  if(palT&&good&&r.pal){const dt=palAt==null?.2:Math.abs(t-palAt);palAt=t;palT=vPalMix(palT,r.pal,pal0,1-Math.pow(.65,Math.min(5,Math.max(1,dt/.2))));if(!opt.bg)vBusyCols(palT)}
  return {k,good}};
 const grab1=()=>{const sm=vAVgrab(av,160);return {hs:vHist(sm),th:vThumb(sm)}};
 const grabAt=async t=>{await vAVseek(av,t);return {img:vAVgrab(av,G),...grab1()}};
 // turn-only at a known place, until the camera turns out to move (hand-held): then free for the rest of the shot
 const track=async(img,H,shot)=>{const fix=shot.pl&&shot.cC&&!shot.free,r=await vWork('track',img,{rm,model,H,k1,...(palT?{pal:palT}:{}),...(fix?{C:shot.cC}:{})});if(fix&&r&&r.H&&r.mode==='full')shot.free=true;return r};
 try{
  for(const [ri,[a,b]] of ranges.entries()){
   // the step adapts: a camera that stands still is measured every 1 s, one that moves every 0.2 s. A long step that
   // shows a large change is measured again in short steps from the last key.
   let prevH=null,shot=null,lost=0,g0=null,g1=null,lastT=a,pre=null,tp=a,dt=step;const spRec=[];
   for(let t=a;t<=b+1e-6;){
    if(trk.stop||VS.it!==it)break;
    // the next picture is fetched while the worker measures this one (seeking is the slow part)
    let F0=null;if(pre){const x=await pre.p;if(pre.t===t)F0=x;pre=null}if(!F0)F0=await grabAt(t);let img=F0.img;let cut=null;
    // a cut: the colours jump, or everything moves at once far more than lately; found to the frame by halving, and a
    // change found only by the thumbnail must be sharp (one frame), not a fast pan
    if(prevH){const hd=vL1(F0.hs,prevH.hs),td=vTD(F0.th,prevH.th),rm=spRec.length?spRec.slice().sort((x,y)=>x-y)[spRec.length>>1]:.01;
     if(hd>.3||td>Math.max(.04,3*rm)){const hp=prevH,hc=F0,D0=vFD(hp,hc);let lo=tp,hi=t,ml=hp,mh=hc;
      for(let j=0;j<6&&hi-lo>.03;j++){const m=(lo+hi)/2;await vAVseek(av,m);const fm=grab1();if(vFD(fm,hp)>vFD(fm,hc)){hi=m;mh=fm}else{lo=m;ml=fm}}
      if(hd>.3||vFD(ml,mh)>=.5*D0){
       if(shot&&g1&&lo-lastT>.08){await vAVseek(av,lo);const r=await track(vAVgrab(av,G),ahead(lo,g0,g1,g1.H),shot);const q=toKey(r,lo,shot,null);K.push(q.k)}
       cut=hi}
      await vAVseek(av,t);img=vAVgrab(av,G)}
     if(cut==null){spRec.push(td);if(spRec.length>6)spRec.shift()}else spRec.length=0}
    const back={h:prevH,t:tp};prevH=F0;tp=t;
    if(!shot||cut!=null){if(shot)palCut();shot={t0:cut!=null?cut:t,t1:t,pl:null,sure:false,try:t,last:null,i0:K.length};shots.push(shot);g0=g1=null;lost=0;dt=step}
    const nx=t>=b-1e-6?null:+Math.min(b,t+dt).toFixed(3);if(nx!=null)pre={t:nx,p:grabAt(nx)};
    let r=null,predH=null;
    // nothing sure in this shot yet: look at the whole picture (not more often than every 0.6 s, it is slow)
    if(!shot.last){if(shot.i0===K.length||t-shot.try>=.6){shot.try=t;r=await anchor(img)}}
    else{predH=g0&&g1?ahead(t,g0,g1,g1.H):null;r=await track(img,predH||(g1?g1.H:shot.last.H),shot);
     // lost after a good key (a fast pan): measured again in half the step from that key before anything else
     if(!(r&&r.H&&r.conf>=.5)&&cut==null&&dt>.06&&t-shot.last.t>.06){dt=Math.max(.04,dt/2);prevH=back.h;tp=back.t;t=+(shot.last.t+dt).toFixed(3);continue}
     if(!(r&&r.H&&r.conf>=.5)){lost++;if(lost>=2||(!shot.sure&&t-shot.try>=1)){shot.try=t;const r2=await anchor(img);if(r2&&r2.H&&(r2.conf||0)>((r&&r.conf)||0))r=r2}}
     else if(!shot.sure&&t-shot.try>=1&&r.conf<.7){shot.try=t;const r2=await anchor(img);if(r2&&r2.H&&r2.conf>r.conf+.1)r=r2}}
    const good=!!(r&&r.H&&!r.error&&r.conf>=.5),mv=good&&shot.last&&cut==null?vHDiff(shot.last.H,r.H)/Math.max(.05,t-shot.last.t):null;
    // a long step and the picture moved: back to the last key, short steps
    if(mv!=null&&dt>step+1e-6&&mv*dt>.01*VS.vw){dt=step;prevH=back.h;tp=back.t;t=+(shot.last.t+step).toFixed(3);continue}
    // a jerky camera (hand-held): the picture left the predicted path; measured again in half the step
    const pe=good&&predH&&cut==null?vHDiff(predH,r.H):0;
    if(pe>.006*VS.vw&&dt>.06&&shot.last){dt=Math.max(.04,dt/2);prevH=back.h;tp=back.t;t=+(shot.last.t+dt).toFixed(3);continue}
    const q=toKey(r,t,shot,cut);K.push(q.k);lastT=t;
    if(q.good){lost=0;shot.t1=t;shot.last=q.k;if(q.k.conf>=.7)shot.sure=true;if(cut!=null){g0=null;g1=q.k}else{g0=g1;g1=q.k}
     dt=mv!=null&&mv<.004*VS.vw?Math.min(1,dt*2):pe<.003*VS.vw?Math.min(step,dt*2):Math.min(dt,step)}else{g0=g1=null;dt=step}
    prog(ri,t,a);
    if(nx==null)break;t=+Math.min(b,t+dt).toFixed(3);
   }
   if(pre){await pre.p;pre=null}
   done+=b-a;if(trk.stop||VS.it!==it)break;
  }
  // back from the first sure key of each shot to its start (an anchor found late in the shot)
  if(!trk.stop&&VS.it===it)for(const sh of shots){const I=[];for(let i=sh.i0;i<K.length&&(i===sh.i0||K[i].cut==null);i++)I.push(i);
   const j=I.find(i=>K[i].conf>=.7);if(j==null)continue;
   for(let x=I.indexOf(j)-1;x>=0;x--){if(trk.stop)break;const i=I[x],n1=K[i+1],n2=K[i+2]&&K[i+2].cut==null?K[i+2]:null;if(K[i].conf>=.8)continue;
    await vAVseek(av,K[i].t);const H=n2?ahead(K[i].t,n2,n1,n1.H):n1.H,r=await track(vAVgrab(av,G),H,sh);
    if(r&&r.H&&r.conf>=.5&&r.conf>K[i].conf+.05){const q=toKey(r,K[i].t,sh,K[i].cut);q.k.back=1;K[i]=q.k}}}
 }catch(e){console.error(e);trk.stop=true}
 const stopped=trk.stop;VS.trk=null;if(opt.bg)$('#v-bgst').hidden=true;else{vBusy('')}
 if(VS.it!==it)return;
 if(!K.length){if(!opt.bg)toast(stopped?'Erkennung abgebrochen':'Nichts zu analysieren');return}
 // keys outside the analysed stretches stay (an earlier pass, a key by hand)
 const inR=t=>ranges.some(([a,b])=>t>=a-.01&&t<=b+.01),old=(it.calib.mode==='scenes'||it.calib.mode==='track'?it.calib.keys:[]).filter(k=>!inR(k.t)||k.src==='hand');
 const all=old.concat(K.filter(k=>!old.some(o=>o.src==='hand'&&Math.abs(o.t-k.t)<.05))).sort((x,y)=>x.t-y.t);
 it.calib.places=P.map(({id,C,f,n})=>({id,C,f,n}));
 it.calib.shots=(it.calib.shots||[]).filter(s=>!inR(s.t0)).concat(shots.map(s=>({t0:+s.t0.toFixed(3),t1:+s.t1.toFixed(3),pl:s.pl||null}))).sort((x,y)=>x.t0-y.t0);
 vSetCal(vSmooth(all),k1,'scenes');vFrames();
 const bad=K.filter(k=>k.conf<.5).length,np=new Set(K.map(k=>k.pl).filter(Boolean)).size,sec=((performance.now()-t0p)/1000).toFixed(1).replace('.',',');
 if(!opt.bg)toast((stopped?'Abgebrochen – bis hier erkannt':bad?`Feld erkannt – an ${bad} von ${K.length} Stellen nicht, dort sind die Zeichnungen ausgeblendet`:`Feld in ${B.frames.length>1?'allen Szenen':'der Szene'} erkannt`)+(shots.length>1?` · ${shots.length} Einstellungen${np>1?`, ${np} Kameras`:''}`:'')+(pal0?(palT&&palT.f[0]&&pal0.f[0]&&palT.f[0].some((v,j)=>Math.abs(v-pal0.f[0][j])>12)?' · deine Farben wurden dem Licht nachgeführt':' · mit deinen Farben'):''));
 else toast('Neue Szene analysiert');
}
// a new or longer scene, while the field is known: analyse what is not covered yet, in the background
let vFieldBgT=0;
function vFieldAuto(){clearTimeout(vFieldBgT);vFieldBgT=setTimeout(()=>{const it=VS.it,c=it&&it.calib;if(!c||!c.keys.length||VS.trk||VS.mode||c.mode!=='scenes')return;
 const cov=t=>{const a=c.keys.filter(k=>k.t<=t+.05).pop(),b=c.keys.find(k=>k.t>=t-.05);return a&&b&&b.t-a.t<=1.25};
 const R=vFieldRanges().filter(([a,b])=>{for(let t=a+.3;t<b-.3;t+=.5)if(!cov(t))return true;return false});
 if(R.length)vFieldRun({ranges:R,bg:true})},1500)}
// "Anpassen" and done: the key by hand stays; from it the pass follows again forward and back, up to a cut, another
// key by hand, or a sure key that agrees (the rest was right). Keys that cannot be followed keep their old value.
const vSleep=ms=>new Promise(r=>setTimeout(r,ms));
async function vFieldWait(){if(!VS.trk)return true;if(!VS.trk.bg)return false;VS.trk.stop=true;for(let i=0;i<200&&VS.trk;i++)await vSleep(50);return !VS.trk}
function vHDiff(A,B){let m=0;for(const p of LQ.slice(0,7)){const u=VM.app(A,p[0],p[1]),v=VM.app(B,p[0],p[1]);if(!(u[2]>1e-9&&v[2]>1e-9))return 1e9;m=Math.max(m,Math.hypot((u[0]/u[2]-v[0]/v[2])*VS.vw,(u[1]/u[2]-v[1]/v[2])*VS.vh))}return m}
async function vFieldFrom(t){const it=VS.it,c=it&&it.calib;if(!c||c.mode!=='scenes'||!await vFieldWait())return;
 const K0=c.keys,i0=K0.findIndex(k=>k.src==='hand'&&Math.abs(k.t-t)<.05);if(i0<0)return;
 const av=vAV();await vAVready(av);const rm=fieldModel(),pal=vPalOpts(),k1=c.k1||0,trk=VS.trk={stop:false,bg:true},upd=new Map(),st=$('#v-bgst');
 st.hidden=false;st.textContent='Bilder um die Korrektur werden neu verfolgt…';
 try{for(const dir of [1,-1]){let H=K0[i0].H;
  for(let j=i0+dir;j>=0&&j<K0.length;j+=dir){const k=K0[j];if(trk.stop||VS.it!==it)break;
   if((dir>0?k.cut:K0[j+1].cut)!=null||k.src==='hand')break;
   await vAVseek(av,k.t);const r=await vWork('track',vAVgrab(av,640),{rm,H,k1,...(pal?{pal}:{})});
   if(!(r&&r.H&&r.conf>=.5))break;if(k.conf>=.8&&vHDiff(r.H,k.H)<3)break;
   const q={...k,H:vRndH(r.H),conf:+r.conf.toFixed(3),sn:(r.seen||[]).length,du:+(r.sIn||0).toFixed(1),src:'scene'};delete q.back;upd.set(j,q);H=r.H}}}
 catch(e){console.error(e)}
 VS.trk=null;st.hidden=true;if(VS.it!==it||c.keys!==K0||!upd.size)return;
 vSetCal(vSmooth(K0.map((k,j)=>upd.get(j)||k)),k1,'scenes');vFrames();toast(`${upd.size} Bilder neu verfolgt`)}
// "Feld erkennen" / "Ganzes Video": a background pass gives way first
async function vFieldGo(ranges){if(!VS.it||!(vv.readyState>=2)){toast('Das Video lädt noch');return}
 vBusy('Feld wird erkannt…');if(!await vFieldWait()){vBusy('');return}
 const it=VS.it,old=clone(it.calib),n0=(it.calib.places||[]).length;await vFieldRun(ranges?{ranges}:{});
 if(VS.it!==it||it.calib.mode!=='scenes')return;
 // nothing found anywhere: 4 points by hand at the playhead, the pass then follows from there
 if(!it.calib.keys.some(k=>k.conf>=.5)){toast('Feld nicht erkannt – bitte 4 Punkte von Hand antippen');vStartPick();return}
 // the whole court: which basket the camera shows cannot be told from the floor. The first camera place is asked
 // right away (as before), each further one once, with a hint at its first scene
 const P=it.calib.places||[];if(it.court!=='full'||P.length<=n0)return;
 if(n0===0){const t=vT(),k=it.calib.keys.filter(x=>x.t<=t+.05&&x.conf>=.5).pop()||it.calib.keys.find(x=>x.conf>=.5);
  VS.mode='ask';VS.ask={key:{...k},k1:it.calib.k1||0,old,low:false,scenes:true};vAskBar();vDraw()}
 for(const p of P.slice(Math.max(1,n0))){const sh=(it.calib.shots||[]).find(s=>s.pl===p.id);
  setTimeout(()=>toast(`Kamera ${p.id.slice(1)}${sh?` ab ${fmtT(sh.t0)}`:''}: Liegt der Korb richtig? Sonst dort „Anderer Korb“.`),2800)}}
// the status line: how many scenes are sure, computed, unsure, missing
function vScenesText(){const it=VS.it,c=it.calib;if(!B.frames.length){const sh=(c.shots||[]).length;return `Feld im Video erkannt${sh>1?` (${sh} Einstellungen)`:''}`}
 const n={ok:0,der:0,uns:0,no:0};for(const f of B.frames)n[vSceneStat(f).s]++;
 const p=[n.ok&&`${n.ok} sicher`,n.der&&`${n.der} hergeleitet`,n.uns&&`${n.uns} unsicher`,n.no&&`${n.no} ohne Feld`].filter(Boolean);
 return `Feld in Szenen: ${p.join(', ')}`}
// the lines of the picture at the playhead: measured or computed, for the check in "Anpassen"
async function vFieldLook(H,k1){try{const r=await vWork('track',vGrab(),{rm:fieldModel(),H,k1:k1||0,...(vPalOpts()?{pal:vPalOpts()}:{})});if(r&&r.H&&VS.cal){VS.cal.fd={seen:r.seen||[],der:r.der||{}};vDraw()}}catch(e){}}
function vCourtSvgFD(Hh,k1,fd){const C=vHalfC(Hh,k1),sc=VS.vw/640;let a='',d='',band='';
 for(const m of fieldModel()){const p=pd(vProj(C,m.pts,false),false);if(!p)continue;if(fd.seen.includes(m.id))a+=p;else if(fd.der[m.id]!=null){d+=p;band+=`<path class="vband" d="${p}" style="stroke-width:${Math.max(2,2*fd.der[m.id]*sc).toFixed(1)}px"><title>errechnet, ± ${Math.max(1,Math.round(fd.der[m.id]*sc))} px</title></path>`}}
 return band+`<path class="vcl" d="${a}"/><path class="vcl der" d="${d}"/>`}
