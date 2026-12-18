// node dbg3.js seeds...: every anchor candidate of the occlusion case, with its strip conf, explained share and true error
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 for(const s of process.argv.slice(2).map(Number)){const r=await p.evaluate(async s=>{const m=await mk(s,window.CASE==='zone'?(sc=>{CASES._zone&&CASES._zone(sc)}):sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const sc=m.sc,img=m.img;
  const o={model:CL,rm:FM,pal:palOf(sc)},out=[];const PP=VD.prep(img),LL=VF.lineIdx(PP,o.pal),MO=VF.model(FM);
  const run=(im,lv)=>{const r=VD.calibrate(im,{model:o.model,pal:o.pal,cands:6});const c=[];if(r&&r.H)c.push({H:r.H,k1:r.k1||0,s:r.conf});for(const q of (r&&r.cands)||[])c.push(q);return c.map(q=>({...q,lv}))};
  const C=run(img,0).concat(run(VF.half(img),1));
  for(const q of C){const e0=errSum(sc,q.H,q.k1);const r=VF.track(img,{...o,H:q.H,k1:q.k1,corr:Math.round(16*img.width/640)});
   const e1=r.H?errSum(sc,r.H,r.k1):null;const X=r.H?VF.explain(r.H,r.k1||0,PP,LL,MO):{};out.push({ex:X.r&&+X.r.toFixed(2),exa:X.a&&+X.a.toFixed(2),lv:q.lv,s:q.s,e0:+e0.mean.toFixed(1),conf:r.conf,n:r.n,rec:r.rec,rms:r.rms,sIn:r.sIn,e1:e1&&+e1.mean.toFixed(2),seen:r.seen&&r.seen.length})}
  return {s,out}},s);console.log(r.s);for(const x of r.out)console.log(' ',JSON.stringify(x))}
 await b.close()})();
