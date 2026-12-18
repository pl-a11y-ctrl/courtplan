// ---------- video: camera geometry. Runs on the page and in the worker, so it uses nothing from outside itself.
// A calibration C = {H, k1, A}: H (9 numbers, row by row) maps the floor in board units to the picture in
// normalised coordinates (0…1 across and down), k1 is the radial lens distortion, A the picture's width/height.
function VMATH(){
 const mul=(A,B)=>{const C=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return C};
 const inv=m=>{const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C;if(!(Math.abs(det)>1e-300))return null;const k=1/det;
  return [A*k,-(b*i-c*h)*k,(b*f-c*e)*k,B*k,(a*i-c*g)*k,-(a*f-c*d)*k,C*k,-(a*h-b*g)*k,(a*e-b*d)*k]};
 const tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
 const app=(H,x,y)=>[H[0]*x+H[1]*y+H[2],H[3]*x+H[4]*y+H[5],H[6]*x+H[7]*y+H[8]];
 const unit=H=>{let s=0;for(const v of H)s+=v*v;s=Math.sqrt(s)||1;return H.map(v=>v/s)};
 // Jacobi eigen decomposition of a symmetric n×n matrix; the eigenvector of the smallest eigenvalue
 function smallest(M,n){
  const A=M.slice(),V=new Array(n*n).fill(0);for(let i=0;i<n;i++)V[i*n+i]=1;
  for(let sw=0;sw<80;sw++){let off=0,tot=0;for(let p=0;p<n;p++)for(let q=0;q<n;q++){const v=A[p*n+q]*A[p*n+q];tot+=v;if(p!==q)off+=v}if(off<=tot*1e-30)break;
   for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){const apq=A[p*n+q];if(apq===0)continue;
    const th=(A[q*n+q]-A[p*n+p])/(2*apq),t=(th>=0?1:-1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
    for(let k=0;k<n;k++){const x=A[k*n+p],y=A[k*n+q];A[k*n+p]=c*x-s*y;A[k*n+q]=s*x+c*y}
    for(let k=0;k<n;k++){const x=A[p*n+k],y=A[q*n+k];A[p*n+k]=c*x-s*y;A[q*n+k]=s*x+c*y}
    for(let k=0;k<n;k++){const x=V[k*n+p],y=V[k*n+q];V[k*n+p]=c*x-s*y;V[k*n+q]=s*x+c*y}}}
  let b=0;for(let i=1;i<n;i++)if(A[i*n+i]<A[b*n+b])b=i;const v=[];for(let k=0;k<n;k++)v.push(V[k*n+b]);return v;
 }
 // Hartley normalisation: centre the points, mean distance √2
 function nrm(P,W){let sx=0,sy=0,sw=0;for(let i=0;i<P.length;i++){const w=W?W[i]:1;if(!(w>0))continue;sx+=w*P[i][0];sy+=w*P[i][1];sw+=w}
  if(!sw)return [1,0,0,0,1,0,0,0,1];const cx=sx/sw,cy=sy/sw;let d=0;for(let i=0;i<P.length;i++){const w=W?W[i]:1;if(w>0)d+=w*Math.hypot(P[i][0]-cx,P[i][1]-cy)}
  const s=Math.SQRT2/((d/sw)||1);return [s,0,-s*cx,0,s,-s*cy,0,0,1]}
 // direct linear transform for homogeneous 3-vectors: X'[i] ~ G·X[i]
 function dlt(X,Xp,W){
  const M=new Array(81).fill(0);
  for(let i=0;i<X.length;i++){const w=W?W[i]:1;if(!(w>0))continue;const [x,y,z]=X[i],[u,v,t]=Xp[i];
   const r1=[0,0,0,-t*x,-t*y,-t*z,v*x,v*y,v*z],r2=[t*x,t*y,t*z,0,0,0,-u*x,-u*y,-u*z];
   for(let j=0;j<9;j++){const a=r1[j],b=r2[j];if(!a&&!b)continue;for(let k=j;k<9;k++)M[j*9+k]+=w*(a*r1[k]+b*r2[k])}}
  for(let j=0;j<9;j++)for(let k=0;k<j;k++)M[j*9+k]=M[k*9+j];
  return smallest(M,9);
 }
 // keep w > 0 where the floor is seen (the camera looks at the points it was made from)
 function fixSign(H,p){const w=app(H,p[0],p[1])[2];return w<0?H.map(v=>-v):H}
 // homography from point pairs a[i] (board units) -> b[i] (picture), least squares with optional weights
 function fromPoints(a,b,W){
  const n=a.reduce((s,_,i)=>s+((W?W[i]:1)>0?1:0),0);if(n<4)return null;
  const Ta=nrm(a,W),Tb=nrm(b,W),pa=(T,p)=>[T[0]*p[0]+T[2],T[4]*p[1]+T[5],1];
  const Hn=dlt(a.map(p=>pa(Ta,p)),b.map(p=>pa(Tb,p)),W),Tbi=inv(Tb);if(!Tbi)return null;
  let H=unit(mul(mul(Tbi,Hn),Ta));
  let cx=0,cy=0,sw=0;for(let i=0;i<a.length;i++){const w=W?W[i]:1;if(w>0){cx+=w*a[i][0];cy+=w*a[i][1];sw+=w}}
  return fixSign(H,[cx/sw,cy/sw]);
 }
 // homography from line pairs: board lines Lm[i] and picture lines Li[i] (a,b,c with a·x+b·y+c=0).
 // Points map with H, lines with H^-T, so board lines = H^T · picture lines. ref: a board point that is seen.
 function fromLines(Lm,Li,ref,Tm,Ti,W){
  const tl=(T,l)=>{const Ti_=inv(T),m=tr(Ti_);const r=[m[0]*l[0]+m[1]*l[1]+m[2]*l[2],m[3]*l[0]+m[4]*l[1]+m[5]*l[2],m[6]*l[0]+m[7]*l[1]+m[8]*l[2]];const s=Math.hypot(...r)||1;return r.map(v=>v/s)};
  const G=dlt(Li.map(l=>tl(Ti,l)),Lm.map(l=>tl(Tm,l)),W),Hn=tr(G),Tii=inv(Ti);if(!Tii)return null;
  return fixSign(unit(mul(mul(Tii,Hn),Tm)),ref);
 }
 // lens distortion in the normalised picture, radial around the centre (r = 1 in the corners). k1 < 0: barrel, as with
 // wide-angle lenses. Taking it out is explicit, r_u = r_d·(1 − k1·r_d²); putting it in solves that for r_d (Newton)
 const rn=(u,v,A)=>{const s=Math.sqrt(.25*(A*A+1));return [(u-.5)*A/s,(v-.5)/s]};
 function undist1(u,v,k1,A){if(!k1)return [u,v];const [dx,dy]=rn(u,v,A),f=1-k1*(dx*dx+dy*dy);return [.5+(u-.5)*f,.5+(v-.5)*f]}
 function dist1(u,v,k1,A){if(!k1)return [u,v];const [dx,dy]=rn(u,v,A),ru=Math.hypot(dx,dy);if(ru<1e-12)return [u,v];
  let r=ru;for(let i=0;i<30;i++){const g=r-k1*r*r*r-ru,d=1-3*k1*r*r;if(!(Math.abs(d)>1e-9))break;const n=r-g/d;if(!(n>0))break;if(Math.abs(n-r)<1e-14){r=n;break}r=n}
  const k=r/ru;return [.5+(u-.5)*k,.5+(v-.5)*k]}
 // board point -> picture (null behind the camera); picture -> board point (null above the horizon)
 function toImage(C,p){const q=app(C.H,p[0],p[1]);if(!(q[2]>1e-9))return null;return dist1(q[0]/q[2],q[1]/q[2],C.k1||0,C.A||1)}
 function toCourt(C,q){const u=undist1(q[0],q[1],C.k1||0,C.A||1),Hi=C.Hi||(C.Hi=inv(C.H));if(!Hi)return null;const r=app(Hi,u[0],u[1]);if(!(Math.abs(r[2])>1e-12))return null;
  const p=[r[0]/r[2],r[1]/r[2]];return app(C.H,p[0],p[1])[2]>1e-9?p:null}
 // how a small step on the floor shows in the picture (pixels per board unit), and the sign of that mapping
 function jac(C,p,W,Hh){const e=.5,a=toImage(C,p),b=toImage(C,[p[0]+e,p[1]]),c=toImage(C,[p[0],p[1]+e]);if(!a||!b||!c)return null;
  const ux=(b[0]-a[0])*W/e,vx=(b[1]-a[1])*Hh/e,uy=(c[0]-a[0])*W/e,vy=(c[1]-a[1])*Hh/e;return {det:ux*vy-uy*vx,scale:Math.sqrt(Math.abs(ux*vy-uy*vx)),ux,vx,uy,vy}}
 // seen from above, the board is not mirrored: a real camera over the floor keeps det > 0 (x right, y down in both)
 const upright=(C,p,W,Hh)=>{const j=jac(C,p,W,Hh);return !!j&&j.det>0};
 // cut a polygon (closed) or a polyline (open, gives pieces) where the floor leaves the camera's view: keep w >= eps
 function clipW(pts,H,eps,closed){
  const W=p=>H[6]*p[0]+H[7]*p[1]+H[8]-eps,n=pts.length,cut=(a,b,wa,wb)=>{const t=wa/(wa-wb);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  if(closed){const out=[];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],wa=W(a),wb=W(b);if(wa>=0)out.push(a);if((wa>=0)!==(wb>=0))out.push(cut(a,b,wa,wb))}return out}
  const pieces=[];let cur=[];
  for(let i=0;i<n;i++){const a=pts[i],wa=W(a);
   if(wa>=0)cur.push(a);
   if(i<n-1){const b=pts[i+1],wb=W(b);if((wa>=0)!==(wb>=0)){const c=cut(a,b,wa,wb);if(wa>=0){cur.push(c);pieces.push(cur);cur=[]}else cur.push(c)}}}
  if(cur.length>1)pieces.push(cur);return pieces.filter(p=>p.length>1);
 }
 // a safe limit for w: points closer to the horizon would land far outside the picture
 function wEps(C){const c=toCourt(C,[.5,.5]);const w=c?app(C.H,c[0],c[1])[2]:0;return w>0?w*.04:1e-6}
 // focal length (pixels) from two vanishing points of perpendicular floor directions; null if not finite
 function focal(v1,v2,c){if(!v1||!v2)return null;const f2=-((v1[0]-c[0])*(v2[0]-c[0])+(v1[1]-c[1])*(v2[1]-c[1]));return f2>0?Math.sqrt(f2):null}
 // camera position (board units, z = height) from H and a focal length in pixels
 function camera(C,f,W,Hh){
  const S=[W,0,0,0,Hh,0,0,0,1],K=[f,0,W/2,0,f,Hh/2,0,0,1],Ki=inv(K),M=mul(Ki,mul(S,C.H));
  const m1=[M[0],M[3],M[6]],m2=[M[1],M[4],M[7]],m3=[M[2],M[5],M[8]],l=2/(Math.hypot(...m1)+Math.hypot(...m2));
  const r1=m1.map(v=>v*l),r2=m2.map(v=>v*l),t=m3.map(v=>v*l),r3=[r1[1]*r2[2]-r1[2]*r2[1],r1[2]*r2[0]-r1[0]*r2[2],r1[0]*r2[1]-r1[1]*r2[0]];
  // C = -R^T t, R = [r1 r2 r3] as columns
  const c=[-(r1[0]*t[0]+r1[1]*t[1]+r1[2]*t[2]),-(r2[0]*t[0]+r2[1]*t[1]+r2[2]*t[2]),-(r3[0]*t[0]+r3[1]*t[1]+r3[2]*t[2])];
  return {pos:c,height:Math.abs(c[2]),ortho:Math.abs(r1[0]*r2[0]+r1[1]*r2[1]+r1[2]*r2[2])/(Math.hypot(...r1)*Math.hypot(...r2))};
 }
 // ---- a real camera: focal length f, turn R and shift t, principal point in the middle of the picture, square
 // pixels. Measured in picture heights: a picture point is (u·A, v). Such a camera has 7 numbers where a free H has 8;
 // the one it lacks is the one that lets the floor tilt or shear in ways no camera can see it.
 function camErr(Hp,f,cx,cy){const a=[(Hp[0]-cx*Hp[6])/f,(Hp[3]-cy*Hp[6])/f,Hp[6]],b=[(Hp[1]-cx*Hp[7])/f,(Hp[4]-cy*Hp[7])/f,Hp[7]];
  const na=Math.hypot(...a),nb=Math.hypot(...b);if(!(na>0&&nb>0))return 9;return 2*Math.abs(na-nb)/(na+nb)+Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(na*nb)}
 // the focal length that makes H most like a real camera (search over the field of view 8°…156°)
 function focalOf(Hp,A){const cx=A/2,cy=.5,lo=Math.log(A/2/Math.tan(78*Math.PI/180)),hi=Math.log(A/2/Math.tan(4*Math.PI/180)),N=70;let bi=0,be=Infinity;
  for(let i=0;i<=N;i++){const e=camErr(Hp,Math.exp(lo+(hi-lo)*i/N),cx,cy);if(e<be){be=e;bi=i}}
  let a=lo+(hi-lo)*Math.max(0,bi-1)/N,b=lo+(hi-lo)*Math.min(N,bi+1)/N;const g=.618034;
  for(let it=0;it<30;it++){const x1=b-g*(b-a),x2=a+g*(b-a);if(camErr(Hp,Math.exp(x1),cx,cy)<camErr(Hp,Math.exp(x2),cx,cy))b=x2;else a=x1}
  const f=Math.exp((a+b)/2);return {f,err:camErr(Hp,f,cx,cy)}}
 function rodr(v){const th=Math.hypot(v[0],v[1],v[2]);if(th<1e-12)return [1,-v[2],v[1],v[2],1,-v[0],-v[1],v[0],1];
  const x=v[0]/th,y=v[1]/th,z=v[2]/th,c=Math.cos(th),s=Math.sin(th),C=1-c;
  return [c+x*x*C,x*y*C-z*s,x*z*C+y*s,y*x*C+z*s,c+y*y*C,y*z*C-x*s,z*x*C-y*s,z*y*C+x*s,c+z*z*C]}
 function solveN(N,b,n){const a=N.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[m][c]))m=r;[a[c],a[m]]=[a[m],a[c]];if(!(Math.abs(a[c][c])>1e-300))return null;
   for(let r=0;r<n;r++)if(r!==c){const q=a[r][c]/a[c][c];if(q)for(let k=c;k<=n;k++)a[r][k]-=q*a[c][k]}}
  return a.map((r,i)=>r[n]/r[i])}
 // camera from board points a[i] and picture points b[i] (normalised, lens already taken out), weights W, picture
 // width/height A. H0: a first guess (any H through the points). level: how sure we are that the camera was held level
 // (the picture's x axis parallel to the floor), as an angle in radians (0 = no such assumption). Videos are mostly
 // filmed level, and with only 4 points that one assumption steadies the angle of the floor a lot.
 // Gives H, the camera and how far each point stays off.
 function fitCam(a,b,W,A,H0,level=0){
  H0=H0||fromPoints(a,b,W);if(!H0)return null;
  const Hp=[H0[0]*A,H0[1]*A,H0[2]*A,H0[3],H0[4],H0[5],H0[6],H0[7],H0[8]];
  let f0=focalOf(Hp,A).f;if(!(f0>0&&isFinite(f0)))f0=A;
  const Ki=inv([f0,0,A/2,0,f0,.5,0,0,1]),M=mul(Ki,Hp),m1=[M[0],M[3],M[6]],m2=[M[1],M[4],M[7]],m3=[M[2],M[5],M[8]];
  let l=2/(Math.hypot(...m1)+Math.hypot(...m2));
  let cx=0,cy=0,sw=0;a.forEach((p,i)=>{const w=W?W[i]:1;if(w>0){cx+=w*p[0];cy+=w*p[1];sw+=w}});cx/=sw||1;cy/=sw||1;
  if(l*(m1[2]*cx+m2[2]*cy+m3[2])<0)l=-l;
  const nz=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},u1=nz(m1.map(v=>v*l)),u2=nz(m2.map(v=>v*l)),c=nz(u1.map((v,i)=>v+u2[i])),d=nz(u1.map((v,i)=>v-u2[i]));
  const r1=c.map((v,i)=>(v+d[i])/Math.SQRT2),r2=c.map((v,i)=>(v-d[i])/Math.SQRT2),r3=[r1[1]*r2[2]-r1[2]*r2[1],r1[2]*r2[0]-r1[0]*r2[2],r1[0]*r2[1]-r1[1]*r2[0]];
  const R0=[r1[0],r2[0],r3[0],r1[1],r2[1],r3[1],r1[2],r2[2],r3[2]],t0=m3.map(v=>v*l),ts=Math.hypot(...t0)||1;
  const cam=p=>{const R=mul(R0,rodr([p[1],p[2],p[3]])),f=f0*Math.exp(p[0]),t=[t0[0]+ts*p[4],t0[1]+ts*p[5],t0[2]+ts*p[6]];return {R,f,t}};
  const res=p=>{const {R,f,t}=cam(p),r=[];
   for(let i=0;i<a.length;i++){const w=W?W[i]:1;if(!(w>0))continue;const sq=Math.sqrt(w),x=a[i][0],y=a[i][1],X=R[0]*x+R[1]*y+t[0],Y=R[3]*x+R[4]*y+t[1],Z=R[6]*x+R[7]*y+t[2];
    if(!(Z>1e-9)){r.push(sq*10,sq*10);continue}r.push(sq*(f*X/Z+A/2-b[i][0]*A),sq*(f*Y/Z+.5-b[i][1]))}
   r.push(.002*p[0]);
   // level: the camera's right-hand direction has no height component (R[2] = sin of the roll, about); one picture
   // pixel (1/700 of the height) of tapping error weighs as much as `level` of roll
   if(level){let ws=0;for(let i=0;i<a.length;i++)ws=Math.max(ws,W?W[i]:1);r.push(Math.sqrt(ws)*R[2]/level/700)}
   return r};
  const E=r=>r.reduce((s,v)=>s+v*v,0);
  let p=[0,0,0,0,0,0,0],r=res(p),e=E(r),lam=1e-3;const hs=[1e-5,1e-6,1e-6,1e-6,1e-6,1e-6,1e-6];
  for(let it=0;it<80;it++){
   const J=hs.map((h,k)=>{const q=p.slice();q[k]+=h;const rk=res(q);return rk.map((v,j)=>(v-r[j])/h)});
   const N=[],g=[];for(let i=0;i<7;i++){N.push([]);let s=0;for(let j=0;j<r.length;j++)s+=J[i][j]*r[j];g.push(-s);for(let k=0;k<7;k++){let t=0;for(let j=0;j<r.length;j++)t+=J[i][j]*J[k][j];N[i].push(t)}}
   let done=false;
   for(let tries=0;tries<8;tries++){const Nl=N.map((row,i)=>row.map((v,k)=>i===k?v*(1+lam)+1e-12:v)),dp=solveN(Nl,g,7);if(!dp){lam*=10;continue}
    const q=p.map((v,k)=>v+dp[k]),rq=res(q),eq=E(rq);
    if(eq<e){const gain=e-eq;p=q;r=rq;e=eq;lam=Math.max(1e-9,lam/3);if(gain<1e-14*(1+e))done=true;break}lam*=4;if(lam>1e9){done=true;break}}
   if(done)break}
  const {R,f,t}=cam(p),Hc=[f*R[0]+A/2*R[6],f*R[1]+A/2*R[7],f*t[0]+A/2*t[2],f*R[3]+.5*R[6],f*R[4]+.5*R[7],f*t[1]+.5*t[2],R[6],R[7],t[2]];
  const H=fixSign(unit([Hc[0]/A,Hc[1]/A,Hc[2]/A,Hc[3],Hc[4],Hc[5],Hc[6],Hc[7],Hc[8]]),[cx,cy]);
  const off=a.map((q,i)=>{const z=app(H,q[0],q[1]);return z[2]>1e-9?Math.hypot((z[0]/z[2]-b[i][0])*A,z[1]/z[2]-b[i][1]):1e9});
  const pos=[0,1,2].map(j=>-(R[j]*t[0]+R[3+j]*t[1]+R[6+j]*t[2]));
  return {H,f,fov:2*Math.atan(A/2/f)*180/Math.PI,pos,off};
 }
 // the half court turned into the full court board, basket left or right. Both are turns, never mirrors:
 // the board is a view from above, and so is every camera over the floor
 const SIDE={links:[0,1,0,-1,0,150,0,0,1],rechts:[0,-1,280,1,0,0,0,0,1]};
 // H in half-court units -> H for the full court board (side = which basket the half court is)
 const toFull=(H,side)=>{const S=SIDE[side]||SIDE.links;return unit(mul(H,inv(S)))};
 const toHalf=(H,side)=>{const S=SIDE[side]||SIDE.links;return unit(mul(H,S))};
 return {mul,inv,tr,app,unit,smallest,dlt,nrm,fromPoints,fromLines,fixSign,fitCam,focalOf,dist1,undist1,toImage,toCourt,jac,upright,clipW,wEps,focal,camera,SIDE,toFull,toHalf};
}
const VM=VMATH();
