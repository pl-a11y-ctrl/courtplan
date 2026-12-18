const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 for(const s of process.argv.slice(2).map(Number)){const r=await p.evaluate(async s=>{const m=await mk(s,sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const sc=m.sc,R=rng(sc.seed*17+3),Hp=jiggle(sc.cam.H,R,1);
  const t=VF.track(m.img,{rm:FM,H:Hp,k1:0,pal:palOf(sc)}),t2=VF.track(m.img,{rm:FM,H:Hp,k1:0});const e=t.H?errSum(sc,t.H,0):null,e2=t2.H?errSum(sc,t2.H,0):null;
  return {s,floor:sc.floorKind,line:sc.lineCol,key:sc.paintKey,conf:t.conf,n:t.n,rec:t.rec,rms:t.rms,sIn:t.sIn,seen:t.seen,mean:e&&e.mean,c2:t2.conf,n2:t2.n,rec2:t2.rec,mean2:e2&&e2.mean}},s);console.log(JSON.stringify(r))}
 await b.close()})();
