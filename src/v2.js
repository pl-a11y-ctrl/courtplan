// ---------- video: finding the court in a picture. Runs in the worker (and on the page for tests): nothing from outside.
// Input: an RGBA picture {data,width,height} (about 640 px wide) and the floor lines of the half court (board units).
function VDETECT(M){
 const now=()=>(typeof performance!=='undefined'?performance.now():Date.now());
 // --- 1. colours: luma and two chroma channels
 function prep(img){
  const {data,width:w,height:h}=img,n=w*h,Y=new Float32Array(n),U=new Float32Array(n),V=new Float32Array(n),R=new Float32Array(n),G=new Float32Array(n),B=new Float32Array(n);
  for(let i=0,j=0;i<n;i++,j+=4){const r=data[j],g=data[j+1],b=data[j+2],y=.299*r+.587*g+.114*b;Y[i]=y;U[i]=(b-y)*.6;V[i]=(r-y)*.75;R[i]=r;G[i]=g;B[i]=b}
  return {w,h,Y,U,V,R,G,B};
 }
 // --- 2. line pixels: a pixel that differs from both neighbours at distance s (across the line) while those two
 // neighbours look alike. Thin lines of any colour pass; edges between two areas and wide bright patches do not.
 function ridge(P){
  const {w,h,Y,U,V}=P,S=new Float32Array(w*h),O=new Int32Array(w*h),k=w/640,scales=[...new Set([2,4,7].map(s=>Math.max(1,Math.round(s*k))))];
  const cd=(i,j)=>{const a=Y[i]-Y[j],b=U[i]-U[j],c=V[i]-V[j];return Math.sqrt(a*a+b*b+c*c)};
  // O: offset to the two neighbours that gave the strongest answer (the floor on both sides of the line)
  // (v can only beat S[i] when the smaller side difference does: the third difference is skipped otherwise)
  for(const s of scales){const sw=s*w;
   for(let y=0;y<h;y++){const r=y*w;for(let x=s;x<w-s;x++){const i=r+x,m=Math.min(cd(i,i-s),cd(i,i+s));if(m<=S[i])continue;const v=m-.5*cd(i-s,i+s);if(v>S[i]){S[i]=v;O[i]=s}}}
   for(let y=s;y<h-s;y++){const r=y*w;for(let x=0;x<w;x++){const i=r+x,m=Math.min(cd(i,i-sw),cd(i,i+sw));if(m<=S[i])continue;const v=m-.5*cd(i-sw,i+sw);if(v>S[i]){S[i]=v;O[i]=sw}}}}
  P.O=O;
  // threshold from the picture itself: well above the usual texture
  const hist=new Uint32Array(256);for(let i=0;i<S.length;i++)hist[Math.min(255,Math.max(0,S[i]|0))]++;
  let acc=0,med=0;for(let v=0;v<256;v++){acc+=hist[v];if(acc>=S.length/2){med=v;break}}
  return {S,tau:Math.max(16,Math.min(42,3*med+8))};
 }
 // centre of each line: middle of short runs of line pixels across and down (thick near lines become one pixel wide)
 function centres(mask,w,h,maxRun){
  const C=new Uint8Array(w*h);
  for(let y=0;y<h;y++){let x=0;const r=y*w;while(x<w){if(!mask[r+x]){x++;continue}let e=x;while(e<w&&mask[r+e])e++;if(e-x<=maxRun)C[r+((x+e-1)>>1)]=1;x=e}}
  for(let x=0;x<w;x++){let y=0;while(y<h){if(!mask[y*w+x]){y++;continue}let e=y;while(e<h&&mask[e*w+x])e++;if(e-y<=maxRun)C[((y+e-1)>>1)*w+x]=1;y=e}}
  return C;
 }
 // --- 3. colour groups of the line pixels, so that lines of other sports can be set apart. A line pixel mixes the
 // line's colour with the floor's (thin, far lines more so), so the groups go by the direction of the step from the
 // floor beside the line to the line (pixel - floor), which does not depend on how much of the pixel the line covers.
 function contrast(P,i){const o=P.O[i]||1,{Y,U,V}=P,a=i-o,b=i+o;const dy=Y[i]-(Y[a]+Y[b])/2,du=U[i]-(U[a]+U[b])/2,dv=V[i]-(V[a]+V[b])/2,n=Math.hypot(dy,du,dv)||1;return [dy/n,du/n,dv/n,n]}
 // painted lines stand out more than the floor's own texture (wood strips, grain): keep the clearly contrasting centres
 // when there are enough of them; the limit follows the picture's own contrast
 function strong(P,Cm,minC){
  const n=Cm.length,mag=new Float32Array(n),vals=[];for(let i=0;i<n;i++)if(Cm[i]){mag[i]=contrast(P,i)[3];vals.push(mag[i])}
  vals.sort((a,b)=>a-b);const p90=vals.length?vals[Math.floor(vals.length*.9)]:0,T=minC??Math.max(20,Math.min(40,.5*p90));
  const S=new Uint8Array(n);let k=0;for(let i=0;i<n;i++)if(Cm[i]&&mag[i]>=T){S[i]=1;k++}
  return {S,T,n:k,all:vals.length};
 }
 function groups(P,mask,hint){
  const idx=[];for(let i=0;i<mask.length;i++)if(mask[i])idx.push(i);
  const D=idx.map(i=>contrast(P,i)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  if(hint){const keep=idx.filter((_,k)=>dot(D[k],hint)>.8);return [{idx:keep,c:hint}]}
  if(idx.length<60)return [{idx,c:null}];
  const step=Math.max(1,Math.floor(idx.length/5000)),S=[];for(let k=0;k<idx.length;k+=step)S.push(D[k]);
  // farthest-point start, then k-means on the unit sphere
  const C=[S[0].slice()];
  while(C.length<4){let bi=0,bd=-2;for(let k=0;k<S.length;k++){let m=-2;for(const c of C)m=Math.max(m,dot(S[k],c));const d=1-m;if(d>bd){bd=d;bi=k}}if(bd<.25)break;C.push(S[bi].slice())}
  const near=v=>{let b=0,bv=-2;for(let c=0;c<C.length;c++){const d=dot(v,C[c]);if(d>bv){bv=d;b=c}}return b};
  for(let it=0;it<10;it++){const sum=C.map(()=>[0,0,0]);for(const v of S){const t=sum[near(v)];t[0]+=v[0];t[1]+=v[1];t[2]+=v[2]}
   C.forEach((c,k)=>{const t=sum[k],n=Math.hypot(...t);if(n>0){c[0]=t[0]/n;c[1]=t[1]/n;c[2]=t[2]/n}})}
  // directions that are close belong together
  for(let a=0;a<C.length;a++)for(let b=C.length-1;b>a;b--)if(dot(C[a],C[b])>.9){const t=[C[a][0]+C[b][0],C[a][1]+C[b][1],C[a][2]+C[b][2]],n=Math.hypot(...t);C[a]=t.map(x=>x/n);C.splice(b,1)}
  const G=C.map(c=>({idx:[],c}));for(let k=0;k<idx.length;k++)G[near(D[k])].idx.push(idx[k]);
  const big=G.filter(g=>g.idx.length>=Math.max(150,idx.length*.12)).sort((a,b)=>b.idx.length-a.idx.length);
  const out=big.slice(0,3);if(big.length>1)out.push({idx,c:null});return out.length?out:[{idx,c:null}];
 }
 // --- 3b. colours picked with the pipette: pal = {f: floor colours, l: line colour, t: tolerance factor} (RGB).
 // Light in a hall changes the brightness of everything alike (lamps, sun, the camera's exposure): a colour counts
 // as a floor colour when it differs from it only by a common factor (gain), within limits.
 const GMIN=.55,GMAX=1.8;
 const med=a=>{if(!a.length)return 0;const b=Float32Array.from(a).sort();return b[b.length>>1]};
 // distance of (r,g,b) to colour f with the best gain in [lo,hi]; GS.s holds that gain
 const GS={s:1};
 function gd(r,g,b,f,lo=GMIN,hi=GMAX){const ff=f[0]*f[0]+f[1]*f[1]+f[2]*f[2]+1;let s=(r*f[0]+g*f[1]+b*f[2])/ff;s=s<lo?lo:s>hi?hi:s;GS.s=s;const x=r-s*f[0],y=g-s*f[1],z=b-s*f[2];return Math.sqrt(x*x+y*y+z*z)}
 // the colours as they look in this picture. Floor: the median of the pixels that are near a picked floor colour
 // (generous limit), and how much those pixels vary (their limit). Line: changed per channel by the same factors
 // as the floor (warmer or cooler light, other exposure changes both alike).
 function palAdapt(P,pal){
  const {w,h,R,G,B}=P,F=pal.f,K=F.length,T=pal.t||1,st=Math.max(1,Math.round(Math.sqrt(w*h/24000)));
  const L=F.map(()=>({r:[],g:[],b:[]}));let tot=0;
  for(let y=0;y<h;y+=st)for(let x=0;x<w;x+=st){const i=y*w+x,r=R[i],g=G[i],b=B[i];tot++;let bk=-1,bd=60*T;
   // nearer the line colour than the floor colour: not floor (a white line next to a grey floor)
   for(let k=0;k<K;k++){const f=F[k],ff=f[0]*f[0]+f[1]*f[1]+f[2]*f[2]+1,s=(r*f[0]+g*f[1]+b*f[2])/ff;if(s<.5||s>2)continue;const d=Math.hypot(r-s*f[0],g-s*f[1],b-s*f[2]);if(d<bd){bd=d;bk=k}}
   if(bk>=0&&Math.hypot(r-pal.l[0],g-pal.l[1],b-pal.l[2])>Math.hypot(r-F[bk][0],g-F[bk][1],b-F[bk][2])){const o=L[bk];o.r.push(r);o.g.push(g);o.b.push(b)}}
  const f=[],tol=[],q=[],cnt=[];let main=-1,mainN=0;
  for(let k=0;k<K;k++){const o=L[k];cnt.push(o.r.length/Math.max(1,tot));
   if(o.r.length<Math.max(30,tot*.01)){f.push(F[k].slice());tol.push(22*T);q.push(null);continue}
   const c=pal.fix?F[k].slice():[med(o.r),med(o.g),med(o.b)],ds=[],sk=Math.max(1,(o.r.length/2000)|0);
   for(let j=0;j<o.r.length;j+=sk)ds.push(gd(o.r[j],o.g[j],o.b[j],c));
   f.push(c);tol.push(Math.min(40,Math.max(12,2.6*med(ds)))*T);q.push(c.map((v,j)=>Math.min(2,Math.max(.5,(v+4)/(F[k][j]+4)))));
   if(o.r.length>mainN){mainN=o.r.length;main=k}}
  const l=main>=0&&!pal.fix?pal.l.map((v,j)=>Math.min(255,v*q[main][j])):pal.l.slice();
  return {f,l,t:T,tol,share:cnt,floor:mainN/Math.max(1,tot)};
 }
 // line pixels from the colours: a pixel whose colour lies between the floor beside it and the line colour (in the
 // same light), with floor at distance s on both sides across the line, or floor on one side and nothing of the line's
 // colour on the other (a line at the edge of a painted zone). Thin lines, partly covering a pixel, count too.
 function palMask(P,pal0){
  const pal=palAdapt(P,pal0),{w,h,R,G,B}=P,n=w*h,F=pal.f,K=F.length,TL=pal.tol,L=pal.l;
  const FI=new Uint8Array(n),FG=new Float32Array(n);
  for(let i=0;i<n;i++){const r=R[i],g=G[i],b=B[i];let bk=0,bd=1e18,bs=1;
   for(let k=0;k<K;k++){const f=F[k],ff=f[0]*f[0]+f[1]*f[1]+f[2]*f[2]+1,s=(r*f[0]+g*f[1]+b*f[2])/ff;if(s<GMIN||s>GMAX)continue;const x=r-s*f[0],y=g-s*f[1],z=b-s*f[2],d=x*x+y*y+z*z;if(d<TL[k]*TL[k]&&d<bd){bd=d;bk=k+1;bs=s}}
   if(bk){const f=F[bk-1],x=r-L[0],y=g-L[1],z=b-L[2],u=r-f[0],v=g-f[1],q=b-f[2];if(x*x+y*y+z*z<u*u+v*v+q*q)bk=0}
   FI[i]=bk;FG[i]=bs}
  const S=new Float32Array(n),LG=F.map((f,k)=>gd(L[0],L[1],L[2],f,.3,3)<2*TL[k]);
  const test=(i,a,b)=>{
   const fa=FI[a],fb=FI[b];if(!fa&&!fb)return 0;
   let r0,g0,b0,gn;
   if(fa&&fb){r0=(R[a]+R[b])*.5;g0=(G[a]+G[b])*.5;b0=(B[a]+B[b])*.5;gn=(FG[a]+FG[b])*.5}else{const j=fa?a:b;r0=R[j];g0=G[j];b0=B[j];gn=FG[j]}
   const lr=Math.min(255,L[0]*gn)-r0,lg=Math.min(255,L[1]*gn)-g0,lb=Math.min(255,L[2]*gn)-b0,dd=lr*lr+lg*lg+lb*lb;if(dd<324)return 0;
   const cr=R[i]-r0,cg=G[i]-g0,cb=B[i]-b0,al=(cr*lr+cg*lg+cb*lb)/dd;if(al<.38||al>2.5)return 0;
   const er=cr-al*lr,eg=cg-al*lg,eb=cb-al*lb,e=Math.sqrt(er*er+eg*eg+eb*eb),lim=Math.max(14,.45*Math.sqrt(dd)*Math.min(1,al));if(e>lim)return 0;
   const k=(fa||fb)-1;if(!LG[k]&&gd(R[i],G[i],B[i],[r0,g0,b0],.75,1.33)<TL[k])return 0;
   let v=Math.min(1,al)*(1-.5*e/lim);
   if(!(fa&&fb)){const j=fa?b:a,ao=((R[j]-r0)*lr+(G[j]-g0)*lg+(B[j]-b0)*lb)/dd;if(ao>.3)return 0;v*=.8}
   return v};
  for(const s of [...new Set([2,4,7].map(s=>Math.max(1,Math.round(s*w/640))))]){const sw=s*w;
   for(let y=0;y<h;y++){const r=y*w;for(let x=s;x<w-s;x++){const i=r+x,v=test(i,i-s,i+s);if(v>S[i])S[i]=v}}
   for(let y=s;y<h-s;y++){const r=y*w;for(let x=0;x<w;x++){const i=r+x,v=test(i,i-sw,i+sw);if(v>S[i])S[i]=v}}}
  const mask=new Uint8Array(n);let m=0;for(let i=0;i<n;i++)if(S[i]>=.3){mask[i]=1;m++}
  const C=centres(mask,w,h,Math.max(6,Math.round(20*w/640)));let c=0;for(let i=0;i<n;i++)if(C[i])c++;
  return {C,mask,n:c,m,pal};
 }
 // after a good fit: the colours where the board says line and floor. Players stand in the way, so only pixels near
 // the expected colour count and the median decides. A floor area of its own colour that was not picked (a painted
 // zone, the run-off outside the lines) is added as another floor colour.
 function palMeasure(P,Hn,k1,A,model,pal){
  const {w,h,R,G,B}=P,inP=q=>q&&q[0]>=2&&q[1]>=2&&q[0]<w-3&&q[1]<h-3;
  // the line: where it is at least about 2.5 px wide, the pixel of the 3×3 around its middle nearest the line colour
  const lr=[],lg=[],lb=[];
  for(const m of model){const P2=m.pts;for(let j=0;j<P2.length;j++){const p=P2[j],a=P2[Math.max(0,j-1)],b=P2[Math.min(P2.length-1,j+1)],tx=b[0]-a[0],ty=b[1]-a[1],tl=Math.hypot(tx,ty);if(tl<1e-6)continue;
   const q=proj(Hn,k1,A,w,h,p);if(!inP(q))continue;const q2=proj(Hn,k1,A,w,h,[p[0]-ty/tl*.25,p[1]+tx/tl*.25]);if(!q2||Math.hypot(q2[0]-q[0],q2[1]-q[1])<1.1)continue;
   let bi=-1,bd=1e9;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const i=((q[1]|0)+dy)*w+(q[0]|0)+dx,d=Math.hypot(R[i]-pal.l[0],G[i]-pal.l[1],B[i]-pal.l[2]);if(d<bd){bd=d;bi=i}}
   if(gd(R[bi],G[bi],B[bi],pal.l,.5,2)<55){lr.push(R[bi]);lg.push(G[bi]);lb.push(B[bi])}}}
  // the floor: points of the board at least 18 cm from every line, by area
  const pts=[];for(const m of model)for(const p of m.pts)if(p[1]<=141)pts.push(p);
  const cell=4,grid=new Map();for(const p of pts){const k=Math.floor(p[0]/cell)*1000+Math.floor(p[1]/cell);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
  const nearLine=(x,y)=>{const cx=Math.floor(x/cell),cy=Math.floor(y/cell);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=grid.get((cx+i)*1000+cy+j);if(L)for(const p of L)if(Math.hypot(p[0]-x,p[1]-y)<1.8)return true}return false};
  const area=(x,y)=>x<0||x>150||y<0?'oob':x>50.5&&x<99.5&&y<58?'key':(x>9&&x<141&&y<29.9)||Math.hypot(x-75,y-15.75)<67.5?'in3':'out3';
  const A3={oob:[[],[],[]],key:[[],[],[]],in3:[[],[],[]],out3:[[],[],[]]};
  for(let y=-12;y<=139;y+=2.5)for(let x=-12;x<=162;x+=2.5){if(nearLine(x,y))continue;const q=proj(Hn,k1,A,w,h,[x,y]);if(!inP(q))continue;const i=(q[1]|0)*w+(q[0]|0),a=A3[area(x,y)];a[0].push(R[i]);a[1].push(G[i]);a[2].push(B[i])}
  const robust=a=>{if(a[0].length<30)return null;let c=[med(a[0]),med(a[1]),med(a[2])];
   const k=[[],[],[]];for(let i=0;i<a[0].length;i++)if(gd(a[0][i],a[1][i],a[2][i],c)<30){k[0].push(a[0][i]);k[1].push(a[1][i]);k[2].push(a[2][i])}
   return k[0].length>=Math.max(20,a[0].length*.4)?{c:[med(k[0]),med(k[1]),med(k[2])],n:k[0].length}:null};
  const f=pal.f.map(c=>c.slice()),got=f.map(()=>0),add=[];
  for(const nm of ['out3','in3','key','oob']){const r=robust(A3[nm]);if(!r)continue;
   let bk=-1,bd=1e9;f.forEach((c,k)=>{const d=gd(r.c[0],r.c[1],r.c[2],c,.5,2);if(d<bd){bd=d;bk=k}});
   const lim=Math.max(24,2*((pal.tol&&pal.tol[bk])||22));
   if(bk>=0&&bd<lim){if(r.n>got[bk]){f[bk]=r.c;got[bk]=r.n}}
   else if(nm!=='out3'&&f.length+add.length<4&&r.n>=40&&gd(r.c[0],r.c[1],r.c[2],pal.l,.5,2)>40&&!add.some(c=>gd(r.c[0],r.c[1],r.c[2],c,.5,2)<lim))add.push(r.c)}
  return {f:f.map((c,k)=>got[k]?c.map(v=>Math.round(v)):null),add:add.map(c=>c.map(v=>Math.round(v))),l:lr.length>=20?[med(lr),med(lg),med(lb)].map(v=>Math.round(v)):null,nl:lr.length};
 }
 // the pipette: the colour at (x, y) of a picture (a small piece around it is enough). Floor: the median of a patch
 // and how much it varies. Line: lines are thin and a tap is rarely exact, so the pixels around the tap that differ
 // most from the floor decide (the line's middle, not its blurred edge); nearer the tap counts more
 // (a painted zone beside the line must not win).
 function palPick(img,x,y,kind,floor,rad){
  const {data,width:w,height:h}=img,px=[],r=Math.max(2,rad||(kind==='floor'?4:6));x=Math.round(x);y=Math.round(y);
  for(let j=Math.max(0,y-r);j<=Math.min(h-1,y+r);j++)for(let i=Math.max(0,x-r);i<=Math.min(w-1,x+r);i++){const e=Math.hypot(i-x,j-y);if(e>r+.01)continue;const k=(j*w+i)*4;px.push([data[k],data[k+1],data[k+2],e])}
  if(!px.length)return null;
  const mid=L=>[0,1,2].map(k=>Math.round(med(L.map(p=>p[k]))));
  if(kind==='floor'||!floor||!floor.length){const c=mid(px);return {c,spread:+med(px.map(p=>gd(p[0],p[1],p[2],c))).toFixed(1)}}
  const d=px.map(p=>Math.min(...floor.map(f=>gd(p[0],p[1],p[2],f)))-30*p[3]/r),ord=d.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);
  const c=mid(ord.slice(0,Math.max(3,Math.round(px.length*.05))).map(o=>px[o[1]]));
  return {c,contrast:Math.round(Math.min(...floor.map(f=>gd(c[0],c[1],c[2],f))))};
 }
 // for the pipette's preview: which pixels count as line with these colours
 function palView(img,opts){const P=prep(img),M=palMask(P,opts.pal);return {w:P.w,h:P.h,mask:M.mask,n:M.n,m:M.m,f:M.pal.f.map(c=>c.map(v=>Math.round(v))),l:M.pal.l.map(v=>Math.round(v)),floor:M.pal.floor}}
 // --- 4. straight lines: Hough transform on the line centres, then a least-squares fit on the pixels near each peak
 function houghLines(pix,w,h){
  const NT=360,D=Math.ceil(Math.hypot(w,h)),NR=2*D+1,acc=new Uint16Array(NT*NR),cs=new Float32Array(NT),sn=new Float32Array(NT);
  for(let t=0;t<NT;t++){const a=t*Math.PI/NT;cs[t]=Math.cos(a);sn[t]=Math.sin(a)}
  const step=Math.max(1,Math.ceil(pix.length/30000)),X=new Float32Array(pix.length),Yc=new Float32Array(pix.length);
  for(let k=0;k<pix.length;k++){X[k]=pix[k]%w;Yc[k]=(pix[k]/w)|0}
  for(let k=0;k<pix.length;k+=step){const x=X[k],y=Yc[k];for(let t=0;t<NT;t++){acc[t*NR+Math.round(x*cs[t]+y*sn[t])+D]++}}
  const minV=Math.max(14,Math.round(Math.min(w,h)*.04/step)),peaks=[];
  for(let t=0;t<NT;t++)for(let r=0;r<NR;r++){const v=acc[t*NR+r];if(v<minV)continue;let mx=true;
   for(let dt=-2;dt<=2&&mx;dt++)for(let dr=-3;dr<=3;dr++){if(!dt&&!dr)continue;let tt=t+dt,rr=r+dr;if(tt<0){tt+=NT;rr=NR-1-rr}else if(tt>=NT){tt-=NT;rr=NR-1-rr}if(rr<0||rr>=NR)continue;const u=acc[tt*NR+rr];if(u>v||(u===v&&(dt<0||(dt===0&&dr<0)))){mx=false;break}}
   if(mx)peaks.push([v,t,r-D])}
  peaks.sort((a,b)=>b[0]-a[0]);
  const lines=[];
  for(const [v,t,r] of peaks.slice(0,70)){
   let a=cs[t],b=sn[t],c=-r;
   let L=null;for(let it=0;it<3;it++){L=fit(X,Yc,a,b,c,it?1.2:2);if(!L)break;[a,b,c]=L.l}
   if(!L||L.n<12)continue;
   if(lines.some(o=>near(o,L)))continue;if(curved(X,Yc,L,w))continue;lines.push(L);
  }
  return lines.sort((p,q)=>q.n-p.n);
 }
 // pixels within tol of a·x+b·y+c=0: straight-line fit, pieces along it, support
 function fit(X,Yc,a,b,c,tol){
  let sx=0,sy=0,n=0;const sel=[];
  for(let k=0;k<X.length;k++){const d=a*X[k]+b*Yc[k]+c;if(d<=tol&&d>=-tol){sel.push(k);sx+=X[k];sy+=Yc[k];n++}}
  if(n<10)return null;const mx=sx/n,my=sy/n;let xx=0,xy=0,yy=0;
  for(const k of sel){const dx=X[k]-mx,dy=Yc[k]-my;xx+=dx*dx;xy+=dx*dy;yy+=dy*dy}
  const th=.5*Math.atan2(2*xy,xx-yy),dx=Math.cos(th),dy=Math.sin(th),na=-dy,nb=dx,nc=-(na*mx+nb*my);
  // pieces with gaps of at most 12 px; spread-out pixels that only happen to line up are dropped
  const T=sel.map(k=>(X[k]-mx)*dx+(Yc[k]-my)*dy).sort((p,q)=>p-q);let segs=[],s0=T[0],prev=T[0],cnt=1;
  for(let i=1;i<=T.length;i++){const t=T[i];if(i<T.length&&t-prev<=12){prev=t;cnt++;continue}if(prev-s0>=6&&cnt>=6)segs.push([s0,prev,cnt]);if(i<T.length){s0=t;prev=t;cnt=1}}
  if(!segs.length)return null;const nn=segs.reduce((s,g)=>s+g[2],0),t0=segs[0][0],t1=segs[segs.length-1][1],len=Math.max(1,t1-t0);
  if(nn/len<.25)return null;
  return {l:[na,nb,nc],n:nn,p0:[mx+dx*t0,my+dy*t0],p1:[mx+dx*t1,my+dy*t1],d:[dx,dy],len,m:[mx+dx*(t0+t1)/2,my+dy*(t0+t1)/2]};
 }
 // a piece of a circle seen from the side: around the found piece the pixels bend away from the line on one side
 function curved(X,Yc,L,w){
  const [a,b,c]=L.l,[dx,dy]=L.d,m=L.m,half=L.len/2,ext=half+Math.max(L.len*.6,20);let T=[],D=[];
  for(let k=0;k<X.length;k++){const d=a*X[k]+b*Yc[k]+c;if(d>6||d<-6)continue;const t=(X[k]-m[0])*dx+(Yc[k]-m[1])*dy;if(t<-ext||t>ext)continue;T.push(t/ext);D.push(d)}
  if(T.length<15)return false;let keep=T.map(()=>true),cq=0;
  for(let it=0;it<3;it++){
   // least squares d = p + q·t + r·t²
   let n=0,s1=0,s2=0,s3=0,s4=0,y0=0,y1=0,y2=0;for(let i=0;i<T.length;i++){if(!keep[i])continue;const t=T[i],t2=t*t,d=D[i];n++;s1+=t;s2+=t2;s3+=t2*t;s4+=t2*t2;y0+=d;y1+=d*t;y2+=d*t2}
   if(n<12)return false;const Mx=[n,s1,s2,s1,s2,s3,s2,s3,s4],Mi=M.inv(Mx);if(!Mi)return false;
   const p=Mi[0]*y0+Mi[1]*y1+Mi[2]*y2,q=Mi[3]*y0+Mi[4]*y1+Mi[5]*y2,r=Mi[6]*y0+Mi[7]*y1+Mi[8]*y2;cq=r;
   for(let i=0;i<T.length;i++)keep[i]=Math.abs(D[i]-(p+q*T[i]+r*T[i]*T[i]))<1.6}
  // bend at the ends of the looked-at stretch, in pixels
  let out=0;for(let i=0;i<T.length;i++)if(keep[i]&&Math.abs(T[i])>half/ext+.05)out++;
  return out>=6&&Math.abs(cq)>Math.max(1.8,w/400);
 }
 function near(o,L){const cosd=Math.abs(o.l[0]*L.l[0]+o.l[1]*L.l[1]);if(cosd<Math.cos(1.5*Math.PI/180))return false;
  const d=Math.abs(o.l[0]*L.m[0]+o.l[1]*L.m[1]+o.l[2]);return d<3}
 const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
 // --- distance to the nearest line centre, and which pixel that is (two passes, 8 neighbours)
 function feat(C,w,h){
  const n=w*h,DX=new Int16Array(n),DY=new Int16Array(n),Q=new Float64Array(n),BIG=30000;
  for(let i=0;i<n;i++){if(C[i]){DX[i]=0;DY[i]=0;Q[i]=0}else{DX[i]=BIG;DY[i]=BIG;Q[i]=1e12}}
  // neighbour j sits at (ox,oy) from pixel i: the offset to j's nearest line pixel, seen from i (Q: squared distance)
  const tryN=(i,j,ox,oy)=>{if(Q[j]===1e12)return;const x=DX[j]-ox,y=DY[j]-oy,q=x*x+y*y;if(q<Q[i]){DX[i]=x;DY[i]=y;Q[i]=q}};
  for(let y=0;y<h;y++){
   for(let x=0;x<w;x++){const i=y*w+x;if(x>0)tryN(i,i-1,-1,0);if(y>0){tryN(i,i-w,0,-1);if(x>0)tryN(i,i-w-1,-1,-1);if(x<w-1)tryN(i,i-w+1,1,-1)}}
   for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)tryN(i,i+1,1,0)}}
  for(let y=h-1;y>=0;y--){
   for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)tryN(i,i+1,1,0);if(y<h-1){tryN(i,i+w,0,1);if(x<w-1)tryN(i,i+w+1,1,1);if(x>0)tryN(i,i+w-1,-1,1)}}
   for(let x=0;x<w;x++){const i=y*w+x;if(x>0)tryN(i,i-1,-1,0)}}
  // DX/DY point from the pixel to its nearest line pixel: nearest = pixel - (DX,DY)
  const D=new Float32Array(n);for(let i=0;i<n;i++)D[i]=Q[i]===1e12?1e4:Math.sqrt(Q[i]);
  return {D,DX,DY,w,h};
 }
 // --- projecting the board into the picture (pixels), with lens distortion
 function proj(H,k1,A,w,h,p){const q=M.app(H,p[0],p[1]);if(!(q[2]>1e-9))return null;let u=q[0]/q[2],v=q[1]/q[2];if(k1){[u,v]=M.dist1(u,v,k1,A)}return [u*w,v*h]}
 const pxH=(Hn,w,h)=>M.mul([w,0,0,0,h,0,0,0,1],Hn),nH=(Hp,w,h)=>M.unit(M.mul([1/w,0,0,0,1/h,0,0,0,1],Hp));
 // how well the board fits the line centres: share of the visible board samples that lie on a line (soft, delta px)
 function recall(Hn,k1,A,F,S,delta,minN){
  const {w,h,D}=F;let nv=0,hit=0;
  for(const p of S){const q=proj(Hn,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;nv++;const d=D[(q[1]|0)*w+(q[0]|0)];if(d<delta)hit+=1-d/delta}
  return {sc:hit/Math.max(nv,minN),nv,hit};
 }
 // a real camera: some focal length f (principal point in the middle) turns the first two columns of H into two
 // perpendicular directions of equal length. err = how far the best f is from that (0 for a perfect camera)
 function camErr(Hp,f,w,h){const cx=w/2,cy=h/2,a=[(Hp[0]-cx*Hp[6])/f,(Hp[3]-cy*Hp[6])/f,Hp[6]],b=[(Hp[1]-cx*Hp[7])/f,(Hp[4]-cy*Hp[7])/f,Hp[7]];
  const na=Math.hypot(...a),nb=Math.hypot(...b);if(!(na>0&&nb>0))return 9;return 2*Math.abs(na-nb)/(na+nb)+Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(na*nb)}
 function bestF(Hn,w,h){
  const Hp=pxH(Hn,w,h),lo=Math.log(w/2/Math.tan(78*Math.PI/180)),hi=Math.log(w/2/Math.tan(4*Math.PI/180)),N=70;let bi=0,be=Infinity;const E=[];
  for(let i=0;i<=N;i++){const e=camErr(Hp,Math.exp(lo+(hi-lo)*i/N),w,h);E.push(e);if(e<be){be=e;bi=i}}
  let a=lo+(hi-lo)*Math.max(0,bi-1)/N,b=lo+(hi-lo)*Math.min(N,bi+1)/N;const g=.618034;
  for(let it=0;it<30;it++){const x1=b-g*(b-a),x2=a+g*(b-a);if(camErr(Hp,Math.exp(x1),w,h)<camErr(Hp,Math.exp(x2),w,h))b=x2;else a=x1}
  const f=Math.exp((a+b)/2);return {f,err:camErr(Hp,f,w,h)};
 }
 // a real camera: consistent, a sensible field of view and height over the floor
 function plausible(Hn,w,h,tol=.12){
  const {f,err}=bestF(Hn,w,h),fov=2*Math.atan(w/2/f)*180/Math.PI;
  if(err>tol||fov<10||fov>150)return {ok:false,f,err};
  const cam=M.camera({H:Hn},f,w,h);if(!(cam.height>=2.5&&cam.height<=450))return {ok:false,f,err,height:cam.height};
  return {ok:true,f,err,height:cam.height};
 }
 // --- 6. fine fitting: move H so that the board's lines sit on the line centres (iterated closest points)
 function icp(Hn,k1,A,F,S,gates,iters=2){
  const {w,h,DX,DY}=F;let H=Hn,used=0;
  for(const g of gates)for(let it=0;it<iters;it++){
   const a=[],b=[],W=[];
   for(const p of S){const q=proj(H,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;const x=q[0]|0,y=q[1]|0,i=y*w+x;if(DX[i]>=30000)continue;
    const tx=x-DX[i]+.5,ty=y-DY[i]+.5,d=Math.hypot(tx-q[0],ty-q[1]);if(d>g)continue;
    let t=[tx/w,ty/h];if(k1)t=M.undist1(t[0],t[1],k1,A);a.push(p);b.push(t);W.push(d<1.5?1:1.5/d)}
   used=a.length;if(a.length<14)return {H,n:used};
   // a light hold on the current fit, so that one direction of lines alone cannot let it slide
   const anc=hull(a);for(const p of anc){const q=M.app(H,p[0],p[1]);if(q[2]>1e-9){a.push(p);b.push([q[0]/q[2],q[1]/q[2]]);W.push(.15)}}
   const Hn2=M.fromPoints(a,b,W);if(!Hn2)return {H,n:used};H=Hn2}
  return {H,n:used};
 }
 function hull(P){let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
 // per board line: how much of it is seen and found
 function parts(Hn,k1,A,F,model,delta){
  const {w,h,D}=F,out=[];
  for(const m of model){let nv=0,hit=0;for(const p of m.pts){const q=proj(Hn,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;nv++;if(D[(q[1]|0)*w+(q[0]|0)]<delta)hit++}
   out.push({id:m.id,f:m.f,nv,hit,ok:nv>=5&&hit/nv>=.5})}
  return out;
 }
 // P: share of the group's line centres inside the projected half court that lie on a board line; C: share of all the
 // group's centres that the board explains; Cu: the same for the line centres of every colour (so that fits found in
 // different groups can be compared)
 function precision(Hn,k1,A,w,h,idx,idxU,model,delta){
  const R=new Uint8Array(w*h),rr=Math.ceil(delta);
  for(const m of model){let prev=null;for(const p of m.pts){const q=proj(Hn,k1,A,w,h,p);if(q&&prev)drawSeg(R,w,h,prev,q,rr);prev=q}}
  const C={H:Hn,k1,A};let inside=0,on=0,onAll=0;
  for(const i of idx){const near=R[i]===1;if(near)onAll++;const p=M.toCourt(C,[(i%w+.5)/w,(((i/w)|0)+.5)/h]);if(!p||p[0]<-4||p[0]>154||p[1]<-4||p[1]>144)continue;inside++;if(near)on++}
  let onU=0;if(idxU)for(const i of idxU)if(R[i]===1)onU++;
  return {P:inside>20?on/inside:0,C:idx.length?onAll/idx.length:0,Cu:idxU&&idxU.length?onU/idxU.length:0};
 }
 // a thick line (radius r pixels) into a mask
 function drawSeg(R,w,h,a,b,r=0){const n=Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])));if(n>4*(w+h))return;const r2=r*r+.5;
  for(let i=0;i<=n;i++){const x=Math.round(a[0]+(b[0]-a[0])*i/(n||1)),y=Math.round(a[1]+(b[1]-a[1])*i/(n||1));if(x<-r||y<-r||x>=w+r||y>=h+r)continue;
   for(let dy=-r;dy<=r;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-r;dx<=r;dx++){const xx=x+dx;if(xx<0||xx>=w||dx*dx+dy*dy>r2)continue;R[yy*w+xx]=1}}}}
 // --- the board model: every line with a point every `step` units; samples = every stride-th point
 function densify(model,step=2){return model.map(m=>{const pts=[];for(let i=0;i<m.pts.length-1;i++){const a=m.pts[i],b=m.pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let j=0;j<n;j++)pts.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}pts.push(m.pts[m.pts.length-1].slice());return {...m,pts}})}
 function samples(model,stride){const S=[];for(const m of model)for(let i=0;i<m.pts.length;i+=stride)S.push(m.pts[i]);return S}
 // fast first look at a guess: stops early when the first part of the samples finds nothing
 function quick(Hn,F,S,delta){
  const {w,h,D}=F;let nv=0,hit=0;const half=S.length>>1;
  for(let i=0;i<S.length;i++){const p=S[i],X=Hn[0]*p[0]+Hn[1]*p[1]+Hn[2],Y=Hn[3]*p[0]+Hn[4]*p[1]+Hn[5],Z=Hn[6]*p[0]+Hn[7]*p[1]+Hn[8];
   if(i===half&&hit<nv*.12)return {sc:0,nv};
   if(!(Z>1e-9))continue;const x=X/Z*w,y=Y/Z*h;if(x<1||y<1||x>w-2||y>h-2)continue;nv++;const d=D[(y|0)*w+(x|0)];if(d<delta)hit+=1-d/delta}
  return {sc:hit/Math.max(nv,S.length*.2,30),nv};
 }
 const MX=[0,9,50.5,99.5,141,150],MY=[0,58,140];
 // exact homography for 4 point pairs (unit square trick)
 function sq2q(q){const [x0,y0]=q[0],[x1,y1]=q[1],[x2,y2]=q[2],[x3,y3]=q[3],dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
  if(Math.abs(dx3)<1e-12&&Math.abs(dy3)<1e-12)return [x1-x0,x3-x0,x0,y1-y0,y3-y0,y0,0,0,1];
  const det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-12)return null;const g=(dx3*dy2-dx2*dy3)/det,hh=(dx1*dy3-dx3*dy1)/det;
  return [x1-x0+g*x1,x3-x0+hh*x3,x0,y1-y0+g*y1,y3-y0+hh*y3,y0,g,hh,1]}
 function quadH(src,dst){const A=sq2q(dst),B=sq2q(src);if(!A||!B)return null;const Bi=M.inv(B);return Bi?M.mul(A,Bi):null}
 const area=q=>{let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
 function convex(q){let sg=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(z)<1e-9)return false;const s=z>0?1:-1;if(sg&&s!==sg)return false;sg=s}return true}
 const meet=(p,q)=>{const v=cross(p,q);return Math.abs(v[2])>1e-12?[v[0]/v[2],v[1]/v[2]]:null};
 // --- the whole search for one group of line pixels.
 // Two lines that are parallel on the floor meet (in the picture) beyond both their ends, or not at all.
 function away(L,v){if(Math.abs(v[2])<1e-9*Math.hypot(v[0],v[1]))return true;const x=v[0]/v[2],y=v[1]/v[2],t=Math.abs(L.d[0]*(x-L.m[0])+L.d[1]*(y-L.m[1]));return t>L.len/2+6}
 // the picture quadrangle of two such pairs is a floor rectangle seen by a camera with focal length f when the
 // directions K^-1·h1 and K^-1·h2 are perpendicular; their length ratio is then the rectangle's side ratio.
 const FOVS=[15,22,30,38,46,55,64,74,85,97,110,125,140].map(a=>.5/Math.tan(a*Math.PI/360));
 function aspects(Hu,w,h){
  const cx=w/2,cy=h/2,p1=[Hu[0]-cx*Hu[6],Hu[3]-cy*Hu[6]],p2=[Hu[1]-cx*Hu[7],Hu[4]-cy*Hu[7]],z1=Hu[6],z2=Hu[7];
  let lo=Infinity,hi=-Infinity,prev=null;
  for(const k of FOVS){const f=k*w,u1=[p1[0]/f,p1[1]/f,z1],u2=[p2[0]/f,p2[1]/f,z2],n1=Math.hypot(...u1),n2=Math.hypot(...u2),cs=(u1[0]*u2[0]+u1[1]*u2[1]+u1[2]*u2[2])/(n1*n2),a=n1/n2;
   if(Math.abs(cs)<.1||(prev&&prev.cs*cs<0)){lo=Math.min(lo,a,prev&&prev.cs*cs<0?prev.a:a);hi=Math.max(hi,a,prev&&prev.cs*cs<0?prev.a:a)}
   prev={cs,a}}
  return lo<=hi?[Math.log(lo)-.22,Math.log(hi)+.22]:null;
 }
 const UNIT=[[0,0],[1,0],[1,1],[0,1]];
 // model pairs: (a, b, log of the distance) for both directions
 const PAIRS=(()=>{const P=[];for(const [arr,dir] of [[MX,0],[MY,1]])for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++)P.push({a:arr[i],b:arr[j],dir,lg:Math.log(arr[j]-arr[i])});return P})();
 // Two parallel lines and one line across them leave one freedom open, which a camera with a given focal length
 // closes: the pair's vanishing point gives the floor direction along the pair, the crossing line the one across it.
 // li, lj: the pair (picture lines, pixels) with board values va, vb; lk: the line across with value c.
 // pairX: the pair are lines x = const. Gives the pixel homography, or null.
 const nz3=v=>{const s=Math.hypot(...v);return v.map(x=>x/s)},dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function camFromLines(li,lj,lk,f,w,h,pairX,va,vb,c,sd,se){
  const cx=w/2,cy=h/2,v=cross(li,lj),d=nz3([(v[0]-cx*v[2])/f,(v[1]-cy*v[2])/f,v[2]]),lp=l=>[l[0]*f,l[1]*f,l[0]*cx+l[1]*cy+l[2]];
  const Li=lp(li),Lj=lp(lj),Lk=lp(lk),e=nz3(cross(d,Lk));if(!e.every(Number.isFinite))return null;
  const D=d.map(x=>x*sd),E=e.map(x=>x*se),r1=pairX?E:D,r2=pairX?D:E,ri=pairX?r1:r2,rk=pairX?r2:r1;
  const Ai=M.inv([...Li,...Lj,...Lk]);if(!Ai)return null;const b=[-va*dot3(Li,ri),-vb*dot3(Lj,ri),-c*dot3(Lk,rk)];
  const t=[Ai[0]*b[0]+Ai[1]*b[1]+Ai[2]*b[2],Ai[3]*b[0]+Ai[4]*b[1]+Ai[5]*b[2],Ai[6]*b[0]+Ai[7]*b[1]+Ai[8]*b[2]];
  return [f*r1[0]+cx*r1[2],f*r2[0]+cx*r2[2],f*t[0]+cx*t[2],f*r1[1]+cy*r1[2],f*r2[1]+cy*r2[2],f*t[1]+cy*t[2],r1[2],r2[2],t[2]];
 }
 const FOV3=[27,33,39,45,51,57,64,71,79,88,98,110].map(a=>.5/Math.tan(a*Math.PI/360));
 const det3=H=>H[0]*(H[4]*H[8]-H[5]*H[7])-H[1]*(H[3]*H[8]-H[5]*H[6])+H[2]*(H[3]*H[7]-H[4]*H[6]);
 function triples(L,PP,F,S3,S4,keep,stats){
  const {w,h}=F,N=Math.min(L.length,9),cand=[];let n=0,S=S4;
  const one=(i,j,k,kf,pairX,va,vb,c,sd,se)=>{const Hp=camFromLines(L[i].l,L[j].l,L[k].l,kf*w,w,h,pairX,va,vb,c,sd,se);if(!Hp)return null;
   // the corner of line i and line k in front of the camera, and seen from above (not mirrored)
   const P=pairX?[va,c]:[c,va];if(Hp[6]*P[0]+Hp[7]*P[1]+Hp[8]<=0||det3(Hp)<=0)return null;n++;
   const Hn=nH(Hp,w,h),r=quick(Hn,F,S,5);return r.nv<10?null:{Hn,sc:r.sc}};
  for(const [i,j] of PP){if(i>=N||j>=N)continue;
   for(let k=0;k<N;k++){if(k===i||k===j)continue;
    // k crosses both lines of the pair (not parallel to them), near the picture
    const ci=meet(L[i].l,L[k].l),cj=meet(L[j].l,L[k].l);if(!ci||!cj)continue;
    if([ci,cj].some(p=>p[0]<-w*.5||p[0]>w*1.5||p[1]<-h*.5||p[1]>h*1.5))continue;
    const ang=Math.abs(L[i].d[0]*L[k].d[1]-L[i].d[1]*L[k].d[0]);if(ang<.2)continue;
    for(const pairX of [true,false]){const PA=pairX?MX:MY,PB=pairX?MY:MX;
     for(const sd of [1,-1])for(const se of [1,-1])for(let a=0;a<PA.length;a++)for(let b=0;b<PA.length;b++){if(a===b)continue;
      for(const c of PB){let best=null;
       for(const kf of FOV3){const r=one(i,j,k,kf,pairX,PA[a],PA[b],c,sd,se);if(r&&(!best||r.sc>best.sc))best={...r,kf}}
       if(best&&best.sc>=.2)cand.push({i,j,k,pairX,va:PA[a],vb:PA[b],c,sd,se,...best})}}}}}
  // the focal length matters a lot here: look closer around the best ones
  cand.sort((p,q)=>q.sc-p.sc);S=S3;
  for(const C of cand.slice(0,40)){const f0=2*Math.atan(.5/C.kf)*180/Math.PI;let best=C;
   for(let fov=Math.max(14,f0-6);fov<=Math.min(130,f0+6);fov+=.5){const kf=.5/Math.tan(fov*Math.PI/360),r=one(C.i,C.j,C.k,kf,C.pairX,C.va,C.vb,C.c,C.sd,C.se);if(r&&r.sc>best.sc)best={...C,...r,kf}}
   if(best.sc>=.25)keep(best.Hn,best.sc*.97)}
  stats.h3=n;stats.c3=cand.length;
 }
 function search(F,idx,idxU,lines,model,S1,S2,S3,S4,opts,stats){
  const {w,h}=F,A=w/h,L=lines.slice(0,opts.nLines||20),N=L.length;
  const PP=[];
  for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const v=cross(L[i].l,L[j].l);if(away(L[i],v)&&away(L[j],v))PP.push([i,j])}
  const top=[],keep=(H,s)=>{top.push({H,s});if(top.length>400){top.sort((p,q)=>q.s-p.s);top.length=150}};
  let nq=0,nh=0;
  for(let p=0;p<PP.length;p++)for(let q=p+1;q<PP.length;q++){
   const [a1,a2]=PP[p],[b1,b2]=PP[q];if(a1===b1||a1===b2||a2===b1||a2===b2)continue;
   const la=[L[a1].l,L[a2].l],lb=[L[b1].l,L[b2].l];
   const I=[meet(la[0],lb[0]),meet(la[1],lb[0]),meet(la[1],lb[1]),meet(la[0],lb[1])];if(I.some(p=>!p||Math.abs(p[0]-w/2)>20*w||Math.abs(p[1]-h/2)>20*h))continue;
   if(!convex(I))continue;
   const Hu=quadH(UNIT,I);if(!Hu)continue;const as=aspects(Hu,w,h);if(!as)continue;nq++;const sI=Math.sign(area(I));
   // a lines: the first pair (across the unit square's x), b lines: the second
   for(const pa of PAIRS)for(const pb of PAIRS){if(pa.dir===pb.dir)continue;const lg=pa.lg-pb.lg;if(lg<as[0]||lg>as[1])continue;
    for(const ra of [false,true])for(const rb of [false,true]){
     const ma=ra?[pa.b,pa.a]:[pa.a,pa.b],mb=rb?[pb.b,pb.a]:[pb.a,pb.b];
     const pt=(u,v)=>pa.dir===0?[u,v]:[v,u],Q=[pt(ma[0],mb[0]),pt(ma[1],mb[0]),pt(ma[1],mb[1]),pt(ma[0],mb[1])];
     if(Math.sign(area(Q))!==sI)continue;   // mirrored: no camera over the floor sees this
     const Hp=quadH(Q,I);if(!Hp)continue;nh++;
     const Hn=nH(Hp,w,h),r=quick(Hn,F,S3,4);if(r.nv<12||r.sc<.25)continue;keep(Hn,r.sc)}}}
  top.sort((p,q)=>q.s-p.s);
  stats.quads=nq;stats.hyp=nh;
  // the best ones: real camera?, fitted, scored with all samples
  const res=[];finish(top,60);
  // two lines of one direction and only one of the other: only when the quadrangles found nothing convincing
  if(!res.length||Math.max(...res.map(r=>r.R))<.6||opts.always3){top.length=0;triples(L,PP,F,S3,S4,keep,stats);top.sort((p,q)=>q.s-p.s);finish(top,25)}
  function finish(top,lim){const n0=res.length;
  for(const t of top.slice(0,lim)){
   if(res.some(r=>same(r.H0,t.H,w,h,4)))continue;
   const pl=plausible(t.H,w,h);if(!pl.ok)continue;if(courtShare(t.H,0,A)<.06)continue;
   let fit=icp(t.H,0,A,F,S2,[10,5,3],2);if(!M.upright({H:fit.H,A},[75,40],w,h)&&!uprightAny(fit.H,A,w,h))continue;
   const pl2=plausible(fit.H,w,h);if(!pl2.ok||courtShare(fit.H,0,A)<.06)continue;
   const r=recall(fit.H,0,A,F,S1,2.5,60),pc=precision(fit.H,0,A,w,h,idx,idxU,model,2.5);res.push({H0:t.H,H:fit.H,R:r.sc,s:score(r.sc,pc),f:pl2.f});if(res.length-n0>=14)break}}
  res.sort((p,q)=>q.s-p.s);return res;
 }
 // share of the picture that shows the half court (a fit that squeezes the court into a corner explains nothing)
 function courtShare(Hn,k1,A){const C={H:Hn,k1,A};let n=0,k=0;for(let y=.04;y<1;y+=.08)for(let x=.03;x<1;x+=.06){n++;const p=M.toCourt(C,[x,y]);if(p&&p[0]>-3&&p[0]<153&&p[1]>-3&&p[1]<143)k++}return k/n}
 const score=(R,pc)=>.4*R+.2*pc.P+.2*pc.C+.2*pc.Cu;
 function uprightAny(Hn,A,w,h){for(const p of [[75,40],[75,100],[30,20],[120,20],[75,130]]){const q=M.toImage({H:Hn,A},p);if(q&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1)return M.upright({H:Hn,A},p,w,h)}return false}
 // two fits are the same when the court's key points land within tol pixels of each other
 const KEYS=[[0,0],[150,0],[50.5,0],[99.5,0],[50.5,58],[99.5,58],[75,83.25],[0,140],[150,140],[75,122],[9,29.9],[141,29.9]];
 function same(H1,H2,w,h,tol){let n=0,s=0;for(const p of KEYS){const a=proj(H1,0,1,w,h,p),b=proj(H2,0,1,w,h,p);if(!a||!b)continue;if(a[0]<-w*.2||a[0]>w*1.2||a[1]<-h*.2||a[1]>h*1.2)continue;n++;s=Math.max(s,Math.hypot(a[0]-b[0],a[1]-b[1]))}return n>=3&&s<tol*(w/640)}
 // --- the calibration: picture in, H out (normalised picture coordinates), with a confidence
 // with picked colours the line pixels come from them. Should that find too little or no sure fit (badly picked,
 // another hall), the search without colours runs as well and the better result counts.
 function calibrate(img,opts){
  const t0=now(),P=prep(img);
  if(!opts.pal)return calib(P,opts,null,t0);
  const PM=palMask(P,opts.pal),info={n:PM.n,floor:+PM.pal.floor.toFixed(3)};
  if(PM.n>=120){const r=calib(P,opts,PM,t0);r.stats.pal=info;
   r.byPal=true;if(r.ok)r.pal=palMeasure(P,r.H,r.k1,r.A,densify(opts.model),PM.pal);
   if(r.conf>=.75)return r;
   const r2=calib(P,{...opts,pal:null},null,t0);r2.stats.pal={...info,fail:true};return r2.conf>r.conf?r2:r}
  const r=calib(P,{...opts,pal:null},null,t0);r.stats.pal={...info,weak:true};return r;
 }
 function calib(P,opts,PM,t0){
  const stats={},{w,h}=P,A=w/h,model=densify(opts.model),S1=samples(model,1),S2=samples(model,3),S3=samples(model,6),S4=samples(model,10);
  let Cm,G;
  if(PM){Cm=PM.C;G=[{idx:idxOf(Cm),c:null}];stats.groups=1;stats.centres=[PM.n,PM.n]}
  else{const R=ridge(P),mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=R.S[i]>R.tau?1:0;
   const C0=centres(mask,w,h,Math.max(6,Math.round(20*w/640))),SC=strong(P,C0,opts.minContrast);Cm=SC.n>=300||opts.minContrast!=null?SC.S:C0;
   G=groups(P,Cm,opts.lineColor);stats.groups=G.length;stats.tau=R.tau;stats.minContrast=Cm===SC.S?SC.T:0;stats.centres=[SC.n,SC.all]}
  const idxU=[];for(let i=0;i<Cm.length;i++)if(Cm[i])idxU.push(i);
  const KS=opts.lens==='wide'?[-.14,-.3]:[0];
  let best=null;const cands=[],found=[],T=stats.t={pre:now()-t0,feat:0,hough:0,search:0,fin:0},tick=k=>{const n=now();T[k]+=n-T._;T._=n};
  for(const g of G){
   // all line pixels together: only when the colour groups found nothing convincing
   if(!g.c&&found.some(r=>r.R>=.65))continue;
   if(g.idx.length<40)continue;const Cg=new Uint8Array(w*h);for(const i of g.idx)Cg[i]=1;
   T._=now();const F=feat(Cg,w,h);tick('feat');
   // wide-angle lens: look for straight lines in the picture with the distortion taken out (a few guesses of k1);
   // the picture is shrunk by 1-k1 around its middle so that it still fits
   for(const k of KS){
    let idx=g.idx,Fk=F,Tk=null;
    if(k){const s=1-k,Uk=new Uint8Array(w*h);idx=[];Tk=[w/s,0,w*(.5-.5/s),0,h/s,h*(.5-.5/s),0,0,1];
     for(const i of g.idx){const u=M.undist1((i%w+.5)/w,(((i/w)|0)+.5)/h,k,A),x=Math.round(((u[0]-.5)/s+.5)*w-.5),y=Math.round(((u[1]-.5)/s+.5)*h-.5);if(x<0||y<0||x>=w||y>=h)continue;const j=y*w+x;if(!Uk[j]){Uk[j]=1;idx.push(j)}}
     tick('fin');Fk=feat(Uk,w,h);tick('feat')}
    const lines=houghLines(idx,w,h),st={lines:lines.length};tick('hough');
    const res=search(Fk,idx,k?null:idxU,lines,model,S1,S2,S3,S4,opts,st);tick('search');
    // back to the picture: H for undistorted normalised coordinates of the frame
    res.slice(0,5).forEach((r,j)=>found.push({...r,H:Tk?M.unit(M.mul(M.inv(Tk),M.mul([w,0,0,0,h,0,0,0,1],r.H))):r.H,k1:k,g,F,Cg,k:j}));Object.assign(stats,st)}}
  // final fit for the best few overall, and the best of each group
  found.sort((a,b)=>b.s-a.s);T._=now();
  for(const r of found.filter((r,i)=>i<6||r.k===0)){
   const {g,F,Cg}=r;let k1=r.k1||0,H=r.H;
   if(opts.lens==='wide'){let bs=-1;for(const k of [k1-.08,k1-.04,k1,k1+.04,k1+.08]){if(k>0||k<-.45)continue;const f2=icp(r.H,k,A,F,S1,[8,4,2.5],2),sc=recall(f2.H,k,A,F,S1,2.5,60).sc;if(sc>bs){bs=sc;k1=k;H=f2.H}}}
   const fit=icp(H,k1,A,F,S1,[4,2.5,1.8],3);H=fit.H;
   const rc=recall(H,k1,A,F,S1,2.5,60),pc=precision(H,k1,A,w,h,g.idx,idxU,model,2.5),pa=parts(H,k1,A,F,model,3);
   cands.push({gi:G.indexOf(g),H,k1,R:rc.sc,P:pc.P,C:pc.C,Cu:pc.Cu,parts:pa,g:g.c,s:score(rc.sc,pc),F,nvis:rc.nv,share:courtShare(H,k1,A)})}
  tick('fin');delete T._;for(const k in T)T[k]=Math.round(T[k]);
  cands.sort((a,b)=>b.s-a.s);best=cands[0];
  // wide-angle: the lens bend of the winner, more exactly
  if(best&&opts.lens==='wide'){const {F}=best,gi=best.gi;let bs=-1,bk=best.k1,bH=best.H;
   for(let k=best.k1-.04;k<=best.k1+.0401;k+=.01){if(k>0)continue;const f2=icp(best.H,k,A,F,S1,[3,2,1.5],2),sc=recall(f2.H,k,A,F,S1,2,60).sc;if(sc>bs){bs=sc;bk=k;bH=f2.H}}
   const rc=recall(bH,bk,A,F,S1,2.5,60),pc=precision(bH,bk,A,w,h,G[gi].idx,idxU,model,2.5);Object.assign(best,{H:bH,k1:+bk.toFixed(3),R:rc.sc,P:pc.P,C:pc.C,Cu:pc.Cu,parts:parts(bH,bk,A,F,model,3),s:score(rc.sc,pc)})}
  if(!best)return {ok:false,reason:'zu-wenig-linien',conf:0,ms:now()-t0,stats};
  const alt=cands.find(c=>!same(c.H,best.H,w,h,6));
  const okParts=best.parts.filter(p=>p.ok),nl=okParts.filter(p=>p.f==='l').length,nq=okParts.filter(p=>p.f==='q').length,na=okParts.filter(p=>p.f==='a').length;
  const resid=residual(best.H,best.k1,A,best.F,S1);
  const margin=alt?(best.s-alt.s)/Math.max(1e-6,best.s):1;
  // confidence: found share of the board, share of the lines explained, enough different lines, clear winner
  const cl=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
  let conf=cl(best.R,.3,.7)*.5+cl(best.P,.15,.6)*.25+cl(best.C,.1,.5)*.25;
  if(!(nl>=2&&nq>=2)&&!(nl+nq>=3&&na>=1))conf*=.55;
  if(margin<.12)conf*=.6+margin*3.3;
  if(resid>2)conf*=2/resid;
  const pl=plausible(best.H,w,h);if(!pl.ok)conf*=.5;
  const out={ok:conf>=.5,H:best.H,k1:best.k1,A,conf,R:best.R,P:best.P,C:best.C,margin,rms:resid,matched:okParts.map(p=>p.id),f:pl.f,ms:now()-t0,stats,lineColor:best.g,minContrast:stats.minContrast||null};
  if(!out.ok)out.reason=nl+nq<3?'zu-wenig-linien':margin<.12?'mehrdeutig':'unsicher';
  if(opts.cands)out.cands=cands.slice(1,opts.cands).map(c=>({H:c.H,k1:c.k1,s:+c.s.toFixed(3)}));
  return out;
 }
 const idxOf=m=>{const o=[];for(let i=0;i<m.length;i++)if(m[i])o.push(i);return o};
 function residual(Hn,k1,A,F,S){const {w,h,D}=F;let s=0,n=0;for(const p of S){const q=proj(Hn,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;const d=D[(q[1]|0)*w+(q[0]|0)];if(d<3){s+=d*d;n++}}return n?Math.sqrt(s/n):9}
 // --- quick refit from a good starting point (tracking, after dragging a handle): no search
 function refine(img,opts){
  const t0=now(),P=prep(img),{w,h}=P,A=w/h,model=densify(opts.model),S1=samples(model,1);
  let Cm=null,PM=null;
  if(opts.pal){PM=palMask(P,opts.pal);if(PM.n>=80)Cm=PM.C;else PM=null}
  if(!Cm){const R=ridge(P),mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=R.S[i]>R.tau?1:0;
  Cm=centres(mask,w,h,Math.max(6,Math.round(20*w/640)));if(opts.minContrast)Cm=strong(P,Cm,opts.minContrast).S;}
  if(!PM&&opts.lineColor){const c=opts.lineColor;for(let i=0;i<Cm.length;i++)if(Cm[i]){const d=contrast(P,i);if(d[0]*c[0]+d[1]*c[1]+d[2]*c[2]<=.8)Cm[i]=0}}
  const F=feat(Cm,w,h),k1=opts.k1||0;
  // pinned points (dragged by hand) count strongly
  let H=opts.H;const g=opts.gate||8;
  let fit;
  if(opts.camera){if(opts.pinSig&&(opts.pins||[]).length>=4)H=pinSearch(H,k1,A,F,S1,opts.pins,opts.pinSig,opts.tries||400);
   fit=icpCam(H,k1,A,F,S1,opts.gates||[g,g/2,3,2],opts.pins||[],opts.pinW||0,opts.level||0);}
  else if(opts.cam){H=camTrack(H,k1,A,F,S1,opts.cam);fit=opts.free===false?{H,n:0}:icp(H,k1,A,F,S1,[3,2],2)}
  else{if(opts.search)H=shiftSearch(H,k1,A,F,S1,opts.search);fit=icpPins(H,k1,A,F,S1,[g,g/2,3,2],opts.pins||[])}
  const idx=idxOf(Cm),cl=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
  const rate=H=>{const rc=recall(H,k1,A,F,S1,2.5,60),pc=precision(H,k1,A,w,h,idx,null,model,2.5),resid=residual(H,k1,A,F,S1);
   let conf=cl(rc.sc,.3,.7)*.5+cl(pc.P,.15,.6)*.25+cl(pc.C,.1,.5)*.25;if(resid>2)conf*=2/resid;return {H,conf,R:rc.sc,P:pc.P,C:pc.C,rms:resid}};
  let best=rate(fit.H);
  // polish: once the lines are clearly found, they decide and the tapped points only hold the fit in place
  // (a point tapped or dropped a little beside its line comes back onto it)
  if(opts.camera&&opts.polish&&best.conf>=.45){const f2=icpCam(best.H,k1,A,F,S1,[6,4,3,2],opts.pins||[],opts.polish,opts.level||0),b2=rate(f2.H);if(b2.conf>=best.conf-.02)best=b2}
  const out={ok:best.conf>=.5,H:best.H,k1,A,conf:best.conf,R:best.R,P:best.P,C:best.C,rms:best.rms,ms:now()-t0,n:fit.n};
  if(PM){out.byPal=true;if(best.conf>=.5)out.pal=palMeasure(P,best.H,k1,A,model,PM.pal)}
  return out;
 }
 // the camera moved: try shifts and zooms of the whole picture (about its middle) and keep the one whose board
 // lies best on the lines. Closest-point fitting alone slides along long lines and falls behind a quick pan.
 function shiftSearch(Hn,k1,A,F,S1,R){
  const {w,h,D}=F,S=S1.filter((_,i)=>i%3===0),base=[];
  for(const p of S){const q=proj(Hn,k1,A,w,h,p);if(q)base.push(q)}
  if(base.length<20)return Hn;
  const cx=w/2,cy=h/2,score=(s,dx,dy,del)=>{let hit=0;for(const q of base){const x=cx+s*(q[0]-cx)+dx,y=cy+s*(q[1]-cy)+dy;if(x<1||y<1||x>w-2||y>h-2)continue;const d=D[(y|0)*w+(x|0)];if(d<del)hit+=1-d/del}return hit};
  let best=[1,0,0],bs=score(1,0,0,4)*1.02;
  for(let si=-4;si<=4;si++){const s=1+si*.015;for(let dx=-R;dx<=R;dx+=2)for(let dy=-R;dy<=R;dy+=2){const v=score(s,dx,dy,4);if(v>bs){bs=v;best=[s,dx,dy]}}}
  let [s0,x0,y0]=best;bs=score(s0,x0,y0,2);
  for(let si=-2;si<=2;si++){const s=s0+si*.005;for(let dx=x0-2;dx<=x0+2;dx++)for(let dy=y0-2;dy<=y0+2;dy++){const v=score(s,dx,dy,2);if(v>bs){bs=v;best=[s,dx,dy]}}}
  const [s,dx,dy]=best;if(s===1&&!dx&&!dy)return Hn;
  return M.unit(M.mul([s,0,.5-.5*s+dx/w,0,s,.5-.5*s+dy/h,0,0,1],Hn));
 }
 // the camera turned and zoomed but stayed where it was: H' = K(f·z)·R·K(f)⁻¹·H. Four numbers instead of eight,
 // so a partial view of the court cannot let the board slide along its own lines.
 function rotG(f,w,h,p){const [ax,ay,az,lz]=p,th=Math.hypot(ax,ay,az);let R;
  if(th<1e-12)R=[1,0,0,0,1,0,0,0,1];else{const kx=ax/th,ky=ay/th,kz=az/th,c=Math.cos(th),s=Math.sin(th),v=1-c;
   R=[c+kx*kx*v,kx*ky*v-kz*s,kx*kz*v+ky*s,ky*kx*v+kz*s,c+ky*ky*v,ky*kz*v-kx*s,kz*kx*v-ky*s,kz*ky*v+kx*s,c+kz*kz*v]}
  const f1=f*Math.exp(lz);return M.mul([f1,0,w/2,0,f1,h/2,0,0,1],M.mul(R,M.inv([f,0,w/2,0,f,h/2,0,0,1])))}
 function solve4(N,b){const n=4,a=N.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[m][c]))m=r;[a[c],a[m]]=[a[m],a[c]];if(Math.abs(a[c][c])<1e-15)return null;
   for(let r=0;r<n;r++)if(r!==c){const q=a[r][c]/a[c][c];for(let k=c;k<=n;k++)a[r][k]-=q*a[c][k]}}
  return a.map((r,i)=>r[n]/r[i])}
 function camTrack(Hn,k1,A,F,S1,R){
  const {w,h,D,DX,DY}=F,f=bestF(Hn,w,h).f,Hp=pxH(Hn,w,h),Hof=p=>nH(M.mul(rotG(f,w,h,p),Hp),w,h);
  // 1. coarse: turn sideways and up/down and zoom on a grid, scored on the line map
  const S=S1.filter((_,i)=>i%3===0),base=[];for(const p of S){const q=proj(Hn,k1,A,w,h,p);if(q)base.push(q)}
  if(base.length<20)return Hn;
  const score=(G,del)=>{let hit=0;for(const q of base){const z=G[6]*q[0]+G[7]*q[1]+G[8];if(!(z>1e-9))continue;const x=(G[0]*q[0]+G[1]*q[1]+G[2])/z,y=(G[3]*q[0]+G[4]*q[1]+G[5])/z;if(x<1||y<1||x>w-2||y>h-2)continue;const d=D[(y|0)*w+(x|0)];if(d<del)hit+=1-d/del}return hit};
  const a1=1/f;let best=[0,0,0,0],bs=score(rotG(f,w,h,best),4)*1.02;
  for(let zi=-4;zi<=4;zi++)for(let i=-R;i<=R;i+=2)for(let j=-R;j<=R;j+=2){const p=[j*a1,i*a1,0,zi*.015],v=score(rotG(f,w,h,p),4);if(v>bs){bs=v;best=p}}
  {const b0=best.slice();bs=score(rotG(f,w,h,b0),2);for(let zi=-2;zi<=2;zi++)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const p=[b0[0]+j*a1,b0[1]+i*a1,0,b0[3]+zi*.005],v=score(rotG(f,w,h,p),2);if(v>bs){bs=v;best=p}}}
  // 2. fine: closest line points, solved for the four numbers (Gauss-Newton, numeric slopes)
  let p=best;const dl=[.2*a1,.2*a1,.2*a1,.002];
  for(const g of [8,4,3,2])for(let it=0;it<3;it++){
   const H0=Hof(p),P=[],T=[],Wt=[];
   for(const s of S1){const q=proj(H0,k1,A,w,h,s);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;const x=q[0]|0,y=q[1]|0,i=y*w+x;if(DX[i]>=30000)continue;
    const tx=x-DX[i]+.5,ty=y-DY[i]+.5,d=Math.hypot(tx-q[0],ty-q[1]);if(d>g)continue;P.push([s,q]);T.push([tx,ty]);Wt.push(d<1.5?1:1.5/d)}
   if(P.length<14)break;
   const Js=[0,1,2,3].map(k=>{const pk=p.slice();pk[k]+=dl[k];const Hk=Hof(pk);return P.map(([s,q])=>{const r=proj(Hk,k1,A,w,h,s);return r?[(r[0]-q[0])/dl[k],(r[1]-q[1])/dl[k]]:[0,0]})});
   const N=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],b=[0,0,0,0];
   P.forEach(([s,q],n)=>{const e=[q[0]-T[n][0],q[1]-T[n][1]],W=Wt[n];for(let a=0;a<4;a++){b[a]-=W*(Js[a][n][0]*e[0]+Js[a][n][1]*e[1]);for(let c=0;c<4;c++)N[a][c]+=W*(Js[a][n][0]*Js[c][n][0]+Js[a][n][1]*Js[c][n][1])}});
   for(let a=0;a<4;a++)N[a][a]*=1.001;const dp=solve4(N,b);if(!dp||dp.some(v=>!isFinite(v)))break;
   p=p.map((v,k)=>v+dp[k]);if(Math.max(...dp.map((v,k)=>Math.abs(v/dl[k])))<.05)break}
  return Hof(p);
 }
 // closest line points, solved each round for a real camera (fitCam) instead of a free H. Tapped points (pins) hold it:
 // each weighs pinW (or about 5 % of the line points), so the lines set the angle of the floor and the pins keep the
 // fit from sliding onto other lines.
 // tapped points are a few pixels off, and with 4 close points that tilts the far floor a lot. Try the points moved
 // within their likely error (sig, picture pixels) and keep the H whose board lies best on the line centres.
 function pinSearch(Hn,k1,A,F,S1,pins,sig,N){
  const {w,h,D}=F,S=S1.filter((_,i)=>i%2===0),court=pins.map(p=>p.court),base=pins.map(p=>k1?M.undist1(p.img[0],p.img[1],k1,A):p.img);
  const score=H=>{let nv=0,hit=0;for(const p of S){const q=proj(H,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;nv++;const d=D[(q[1]|0)*w+(q[0]|0)];if(d<3)hit+=1-d/3}return hit/Math.max(nv,30)};
  let s=12345;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647},gs=()=>{let t=0;for(let i=0;i<4;i++)t+=rnd();return (t-2)*Math.sqrt(3)};
  let best=Hn,bs=score(Hn);
  for(let n=0;n<N;n++){const img=base.map(b=>[b[0]+gs()*sig/w,b[1]+gs()*sig/h]),H=M.fromPoints(court,img);
   if(!H||!M.upright({H,k1:0,A},court[0],w,h))continue;const v=score(H);if(v>bs){bs=v;best=H}}
  return best;
 }
 function icpCam(Hn,k1,A,F,S,gates,pins,pinW,level){
  const {w,h,DX,DY}=F;let H=Hn,used=0;
  for(const g of gates)for(let it=0;it<2;it++){
   const a=[],b=[],W=[];
   for(const p of S){const q=proj(H,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;const x=q[0]|0,y=q[1]|0,i=y*w+x;if(DX[i]>=30000)continue;
    const tx=x-DX[i]+.5,ty=y-DY[i]+.5,d=Math.hypot(tx-q[0],ty-q[1]);if(d>g)continue;let t=[tx/w,ty/h];if(k1)t=M.undist1(t[0],t[1],k1,A);a.push(p);b.push(t);W.push(d<1.5?1:1.5/d)}
   used=a.length;const wp=pinW||Math.max(4,a.length*.05);
   for(const pn of pins){let t=pn.img;if(k1)t=M.undist1(t[0],t[1],k1,A);a.push(pn.court);b.push(t);W.push(wp)}
   if(a.length<6)break;
   const r=M.fitCam(a,b,W,A,H,level);if(r&&r.H)H=r.H}
  return {H,n:used};
 }
 function icpPins(Hn,k1,A,F,S,gates,pins){
  if(!pins.length)return icp(Hn,k1,A,F,S,gates,2);
  const {w,h,DX,DY}=F;let H=Hn,used=0;
  for(const g of gates)for(let it=0;it<2;it++){
   const a=[],b=[],W=[];
   for(const p of S){const q=proj(H,k1,A,w,h,p);if(!q||q[0]<1||q[1]<1||q[0]>w-2||q[1]>h-2)continue;const x=q[0]|0,y=q[1]|0,i=y*w+x;if(DX[i]>=30000)continue;
    const tx=x-DX[i]+.5,ty=y-DY[i]+.5,d=Math.hypot(tx-q[0],ty-q[1]);if(d>g)continue;let t=[tx/w,ty/h];if(k1)t=M.undist1(t[0],t[1],k1,A);a.push(p);b.push(t);W.push(d<1.5?1:1.5/d)}
   used=a.length;const wp=Math.max(8,a.length*.08);
   for(const pn of pins){let t=pn.img;if(k1)t=M.undist1(t[0],t[1],k1,A);a.push(pn.court);b.push(t);W.push(wp)}
   const Hn2=M.fromPoints(a,b,W);if(Hn2)H=Hn2}
  return {H,n:used};
 }
 return {prep,ridge,centres,strong,groups,contrast,palAdapt,palMask,palMeasure,palView,palPick,gdist:(c,f)=>gd(c[0],c[1],c[2],f),houghLines,feat,calibrate,refine,recall,plausible,bestF,quadH,camFromLines,same,samples,densify,proj};
}
