// node dbg7.js: place() on shot 3 of the four-shot video (seed 5): camera place from shot 1, then the turned view
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const r=await p.evaluate(async()=>{const SEED=5,sc=scene(SEED,{});sc.W=640;sc.Hh=360;const c0=sc.cam,A=640/360;
  const mkc=(look,fov)=>camH({pos:c0.pos,look,fov,W:640,Hh:360,roll:c0.roll||0});
  const c1=mkc(c0.look,c0.fov),k1=VF.camOf(c1.H,A),C1=VF.posOf(k1);
  const look3=[c0.look[0]-15,c0.look[1]+10],c3=mkc(look3,c0.fov*.85);sc.cam={...c0,...c3,look:look3,fov:c0.fov*.85};const o=await render(sc);
  const k3=VF.camOf(c3.H,A),C3=VF.posOf(k3);
  const L=VF.lookAt(C1,look3,k3.f),HL=VF.HOf(L,A),e=errSum(sc,HL,0);
  const pl=VF.place(o.img,{rm:FM,places:[{id:'k1',C:C1,f:[k1.f,k1.f]}],pcorr:32}),ep=pl.H?errSum(sc,pl.H,0):null;
  const an=VF.anchor(o.img,{model:CL,rm:FM,places:[{id:'k1',C:C1,f:[k1.f,k1.f]}],pcorr:32}),ea=an.H?errSum(sc,an.H,0):null;
  return {pos:c0.pos,C1,C3,f1:k1.f,f3:k3.f,lookErr:+e.mean.toFixed(2),place:{conf:pl.conf,err:ep&&+ep.mean.toFixed(2),cam:pl.cam},anchor:{conf:an.conf,via:an.via,err:ea&&+ea.mean.toFixed(2)}}});
 console.log(JSON.stringify(r));await b.close()})();
