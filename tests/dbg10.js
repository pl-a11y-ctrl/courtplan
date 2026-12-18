const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const r=await p.evaluate(async()=>{const SEED=5,sc=scene(SEED,{});sc.W=640;sc.Hh=360;const c0=sc.cam,A=640/360;
  const mkc=(look,fov)=>camH({pos:c0.pos,look,fov,W:640,Hh:360,roll:c0.roll||0});
  const c1=mkc(c0.look,c0.fov),k1=VF.camOf(c1.H,A),C1=VF.posOf(k1);
  const look3=[c0.look[0]-15,c0.look[1]+10],c3=mkc(look3,c0.fov*.85);sc.cam={...c0,...c3,look:look3,fov:c0.fov*.85};const o=await render(sc);
  const k3=VF.camOf(c3.H,A),dbg={};VF.place(o.img,{rm:FM,places:[{id:'k1',C:C1,f:[k1.f,k1.f]}],dbg});const out={true:dbg.score(k3,3)};
  // where does the true camera look (its axis on the floor)?
  const R=k3.R,fw=[R[6],R[7],R[8]],Cc=C1,tt=-Cc[2]/fw[2],L=[Cc[0]+tt*fw[0],Cc[1]+tt*fw[1]];out.axis=L;out.look3=look3;
  for(const rl of [-.06,-.04,-.02,0,.02,.04,.06]){const c=VF.lookAt(C1,L,k3.f,rl);out['r'+rl]=+dbg.score(c,3).toFixed(1)+'/'+errSum(sc,VF.HOf(c,A),0).mean.toFixed(2)}
  return out});
 console.log(JSON.stringify(r));await b.close()})();
