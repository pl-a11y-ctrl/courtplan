// node genocc.js OUT seed: 2 s, a slow pan; both sidelines hidden over their whole length (bench, advertising boards),
// so the app has to compute them. 640x360, 25 fps.
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const OUT=process.argv[2],SEED=+process.argv[3]||5;const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///home/user/courtplan/tests/eval.html');
const fps=25,N=50,Hs=[];
for(let i=0;i<N;i++){const t=i/fps;
 const r=await p.evaluate(async([t,SEED])=>{const sc=scene(SEED,{});sc.W=640;sc.Hh=360;sc.jpeg=.9;sc.occ=[[-6,-10,4,150],[146,-10,156,150]];const c0=sc.cam,u=t/2;
  const cam={pos:c0.pos,look:[c0.look[0]+6*u,c0.look[1]-2*u],fov:c0.fov,roll:c0.roll||0};
  const cc=camH({pos:cam.pos,look:cam.look,fov:cam.fov,W:sc.W,Hh:sc.Hh,roll:cam.roll});sc.cam={...c0,...cc,...cam};
  const o=await render(sc);return {url:o.url,H:cc.H}},[t,SEED]);
 fs.writeFileSync(`${OUT}/f${String(i).padStart(3,'0')}.jpg`,Buffer.from(r.url.split(',')[1],'base64'));Hs.push(r.H);
}
fs.writeFileSync(OUT+'/truth.json',JSON.stringify({W:640,Hh:360,fps,H:Hs,seed:SEED}));await b.close()})();
