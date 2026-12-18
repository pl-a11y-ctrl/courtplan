// node genshots.js OUT seed: a video of four shots (cuts at 2.0, 3.6, 5.6 s): place 1 panning; place 2 zoomed on the
// zone (no sideline in the picture); place 1 again, other angle and zoom; a hand-held camera (small shake). 640x360, 25 fps.
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const OUT=process.argv[2],SEED=+process.argv[3]||5;const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///home/user/courtplan/tests/eval.html');
const fps=25,N=175,Hs=[],cuts=[2,3.6,5.6];
for(let i=0;i<N;i++){const t=i/fps;
 const r=await p.evaluate(async([t,SEED])=>{const sc=scene(SEED,{});sc.W=640;sc.Hh=360;sc.jpeg=.9;const c0=sc.cam;let cam;
  if(t<2){const u=t/2;cam={pos:c0.pos,look:[c0.look[0]+12*u,c0.look[1]-4*u],fov:c0.fov*(1-.1*u),roll:c0.roll||0}}
  else if(t<3.6){const z=zoneCam(sc,SEED);const u=(t-2)/1.6;cam={pos:z.pos,look:[z.look[0]+3*u,z.look[1]],fov:z.fov,roll:z.roll}}
  else if(t<5.6){const u=(t-3.6)/2;cam={pos:c0.pos,look:[c0.look[0]-15+6*u,c0.look[1]+10],fov:c0.fov*.85,roll:c0.roll||0}}
  else{const u=t-5.6,sh=k=>Math.sin(t*(7+k)+k)*.6+Math.sin(t*(13+2*k))*.3;cam={pos:[c0.pos[0]+40+sh(1)*1.5,c0.pos[1]+20+sh(2)*1.5,Math.max(15,c0.pos[2]-10+sh(3))],look:[c0.look[0]+5+sh(4)*1.2,c0.look[1]+sh(5)*1.2],fov:c0.fov*.95,roll:sh(6)*.01}}
  const cc=camH({pos:cam.pos,look:cam.look,fov:cam.fov,W:sc.W,Hh:sc.Hh,roll:cam.roll});sc.cam={...c0,...cc,...cam};
  const o=await render(sc);return {url:o.url,H:cc.H,pos:cam.pos}},[t,SEED]);
 fs.writeFileSync(`${OUT}/f${String(i).padStart(3,'0')}.jpg`,Buffer.from(r.url.split(',')[1],'base64'));Hs.push(r.H);
}
fs.writeFileSync(OUT+'/truth.json',JSON.stringify({W:640,Hh:360,fps,H:Hs,seed:SEED,cuts}));await b.close()})();
