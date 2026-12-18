// synthetic pinhole camera over the floor: x east, y south, z down (right-handed); camera above the floor has z < 0
function camH(o){
 const {pos:[cx,cy,h],look:[tx,ty],fov,W,Hh,roll=0}=o,C=[cx,cy,-h];
 const nz=v=>{const s=Math.hypot(...v);return v.map(x=>x/s)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const f=nz([tx-C[0],ty-C[1],0-C[2]]),U=[0,0,-1];let r=nz(cr(f,U)),d=cr(f,r);
 if(roll){const c=Math.cos(roll),s=Math.sin(roll),r2=r.map((v,i)=>c*v+s*d[i]),d2=d.map((v,i)=>-s*r[i]+c*v);r=r2;d=d2}
 const fpx=(W/2)/Math.tan(fov*Math.PI/360);
 const R=[r,d,f],t=R.map(row=>-(row[0]*C[0]+row[1]*C[1]+row[2]*C[2]));
 // pixel homography K [R0 R1 t], then normalised by the picture size
 const K=[fpx,0,W/2,0,fpx,Hh/2,0,0,1],M=[R[0][0],R[0][1],t[0],R[1][0],R[1][1],t[1],R[2][0],R[2][1],t[2]];
 const mul=(A,B)=>{const Cc=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)Cc[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return Cc};
 const Hp=mul(K,M),S=[1/W,0,0,0,1/Hh,0,0,0,1];return {H:mul(S,Hp),f:fpx,C,R,t,K};
}
// 3D point (board units, z down) -> pixel, or null behind the camera
function proj3(cam,X,W,Hh){const R=cam.R,c=R.map((row,i)=>row[0]*X[0]+row[1]*X[1]+row[2]*X[2]+cam.t[i]);if(c[2]<=1e-6)return null;return [cam.f*c[0]/c[2]+W/2,cam.f*c[1]/c[2]+Hh/2]}
if(typeof module!=='undefined')module.exports={camH,proj3};
