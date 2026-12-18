const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const v=JSON.parse(process.argv[2]||'{"blur":4}'),s=+(process.argv[3]||1);
 const r=await p.evaluate(async([v,s])=>{const m=await mk(s,sc=>Object.assign(sc,v));const sc=m.sc,P=VD.prep(m.img),A=sc.W/sc.Hh,c=VF.camOf(sc.cam.H,A),Mo=VF.model(FM);
  const pa=VD.palAdapt(P,palOf(sc)),pal={l:pa.l,tl:Math.max(30,1.6*Math.max(...pa.tol))};const out={P:[P.w,P.h],pal:pal.l.map(Math.round),tl:pal.tl};
  for(const b of [0,3,6]){const dbg={};const r=VF.strips(P,c,0,Mo,{corr:14,sp:4,pal,blur:b,dbg});const cl=VF.clean(r.meas,c,0,Mo,P.w,P.h);out['b'+b]={raw:r.meas.length,clean:cl.length,dbg}}
  return out},[v,s]);
 console.log(JSON.stringify(r));await b.close()})();
