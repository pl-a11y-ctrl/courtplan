const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const r=await p.evaluate(async()=>{const SEED=5,sc=scene(SEED,{});sc.W=640;sc.Hh=360;const c0=sc.cam,A=640/360;
  const mkc=(look,fov)=>camH({pos:c0.pos,look,fov,W:640,Hh:360,roll:c0.roll||0});
  const c1=mkc(c0.look,c0.fov),k1=VF.camOf(c1.H,A),C1=VF.posOf(k1);
  const look3=[c0.look[0]-15,c0.look[1]+10],c3=mkc(look3,c0.fov*.85);sc.cam={...c0,...c3,look:look3,fov:c0.fov*.85};const o=await render(sc);
  const k3=VF.camOf(c3.H,A),dbg={};const pl=VF.place(o.img,{rm:FM,places:[{id:'k1',C:C1,f:[k1.f,k1.f]}],dbg,sm:'sqrt'});
  return {conf:pl.conf,err:pl.H?+errSum(sc,pl.H,0).mean.toFixed(2):null,look3,true5:dbg.score(k3,5),true3:dbg.score(k3,3),pick:dbg.pick.map(q=>({v:+q.v.toFixed(1),x:q.x,y:q.y,f:+q.f.toFixed(2),e:+errSum(sc,q.H,0).mean.toFixed(1)}))}});
 console.log(JSON.stringify(r));await b.close()})();
