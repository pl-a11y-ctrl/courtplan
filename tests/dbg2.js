const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 for(const s of process.argv.slice(2).map(Number)){const r=await p.evaluate(async s=>{const m=await mk(s,sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const sc=m.sc;
  const P=VD.prep(m.img),pa=VD.palAdapt(P,palOf(sc)),c=VF.camOf(sc.cam.H,sc.W/sc.Hh),dbg={};const r=VF.strips(P,c,0,VF.model(FM),{corr:14,pal:{l:pa.l},dbg});
  return {s,pal:palOf(sc),ad:{f:pa.f.map(x=>x.map(Math.round)),l:pa.l.map(Math.round),tol:pa.tol},n:r.meas.length,dbg}},s);console.log(JSON.stringify(r))}
 await b.close()})();
