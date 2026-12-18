// error of a found H against the truth, for every line of the model: the largest distance (px) between where the line
// is and where the found H puts it, over the part in the picture or up to half a picture beyond (ext)
function lineErrs(sc,Hf,k1f,ext=.5){
 const W=sc.W,Hh=sc.Hh,A=W/Hh,T={H:sc.cam.H,k1:sc.k1||0,A},F={H:Hf,k1:k1f||0,A},out={};
 for(const m of FM){let mx=-1,nm=0,s=0,n=0,vis=false;
  for(let i=0;i<m.pts.length-1;i++){const a=m.pts[i],b=m.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L));
   const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;
   for(let j=0;j<=k;j++){const p=[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],t=VM.toImage(T,p);if(!t)continue;const x=t[0]*W,y=t[1]*Hh;
    if(x<-ext*W||x>(1+ext)*W||y<-ext*Hh||y>(1+ext)*Hh)continue;const f=VM.toImage(F,p),d=f?Math.hypot(f[0]*W-x,f[1]*Hh-y):W;
    // across the line only (what a drawn line shows): the offset along the picture normal of the true line
    const t2=VM.toImage(T,[p[0]+.3*ux,p[1]+.3*uy]);let dn=d;if(f&&t2){const tx=t2[0]*W-x,ty=t2[1]*Hh-y,l=Math.hypot(tx,ty)||1;dn=Math.abs(((f[0]*W-x)*-ty+(f[1]*Hh-y)*tx)/l)}
    mx=Math.max(mx,d);nm=Math.max(nm,dn);s+=d;n++;if(x>=0&&x<=W&&y>=0&&y<=Hh)vis=true}}
  if(mx>=0)out[m.id]={max:mx,mean:s/n,vis,nmax:nm}}
 return out;
}
// summary: mean over the lines in the picture, largest over all lines (in and beyond), in % of the width;
// the frame turned by half a court counts too (which basket it is, is asked separately)
function errSum(sc,Hf,k1f){if(!Hf)return null;const rot=[-1,0,150,0,-1,280,0,0,1];
 const one=H=>{const E=lineErrs(sc,H,k1f),v=Object.values(E);const vis=v.filter(e=>e.vis);
  return {mean:vis.length?vis.reduce((s,e)=>s+e.mean,0)/vis.length/sc.W*100:100,max:v.length?Math.max(...v.map(e=>e.max))/sc.W*100:100,E}};
 const a=one(Hf),b=one(VM.mul(Hf,rot));return b.mean<a.mean*.5?{...b,turned:true}:a}
// a small move of the camera between two pictures (as a picture-space similarity about the middle)
function jiggle(H,R,amt=1){const u=(a,b)=>a+(b-a)*R(),s=1+u(-.025,.025)*amt,a=u(-.014,.014)*amt,dx=u(-.015,.015)*amt,dy=u(-.015,.015)*amt,c=Math.cos(a)*s,si=Math.sin(a)*s;
 const S=[c,-si,.5-.5*c+.5*si+dx,si,c,.5-.5*si-.5*c+dy,0,0,1];return VM.unit(VM.mul(S,H))}
// the floor colours a user would pick: the floor's own colour and the line colour
function palOf(sc){const base={wood:[196,150,98],synthBlue:[60,100,150],synthGreen:[70,120,90],synthGrey:[120,120,125],synthRed:[160,70,60]}[sc.floorKind];
 return {f:sc.paintKey?[base,sc.keyCol.map((k,i)=>k*.85+base[i]*.15)]:[base],l:sc.lineCol,t:1}}
