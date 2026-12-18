const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const r=await p.evaluate(async()=>{const SEED=5,sc=scene(SEED,{});sc.W=640;sc.Hh=360;const c0=sc.cam,A=640/360;
  const mkc=(look,fov)=>camH({pos:c0.pos,look,fov,W:640,Hh:360,roll:c0.roll||0});
  const c1=mkc(c0.look,c0.fov),k1=VF.camOf(c1.H,A),C1=VF.posOf(k1);
  const look3=[c0.look[0]-15,c0.look[1]+10],c3=mkc(look3,c0.fov*.85);sc.cam={...c0,...c3,look:look3,fov:c0.fov*.85};const o=await render(sc);
  const k3=VF.camOf(c3.H,A),out={roll:c0.roll,camRoll:Math.asin(k3.R[2])};
  for(const [nm,start] of [['true',k3],['look',VF.lookAt(C1,look3,k3.f)],['look+2',VF.lookAt(C1,[look3[0]+4,look3[1]+4],k3.f*1.05)]]){
   const e0=errSum(sc,VF.HOf(start,A),0).mean;
   const a=VF.track(o.img,{rm:FM,cam:start,C:C1,corr:18,pri:[.3,.12,.12,.12]}),b=VF.track(o.img,{rm:FM,cam:start,corr:18});
   out[nm]={e0:+e0.toFixed(2),rot:[a.conf,a.mode,a.H&&+errSum(sc,a.H,0).mean.toFixed(2),a.n,a.rec],full:[b.conf,b.mode,b.H&&+errSum(sc,b.H,0).mean.toFixed(2),b.n,b.rec]}}
  return out});
 console.log(JSON.stringify(r));await b.close()})();
