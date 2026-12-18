// strips rejections on a picture with the true camera: node tests/dbg12.js '{"blur":4}' seed
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const v=JSON.parse(process.argv[2]||'{"blur":4}'),s=+(process.argv[3]||1);
 const r=await p.evaluate(async([v,s])=>{const m=await mk(s,sc=>Object.assign(sc,v));const sc=m.sc,pal0=palOf(sc),P=VD.prep(m.img),A=sc.W/sc.Hh,c=VF.camOf(sc.cam.H,A),Mo=VF.model(FM);
  const pa=VD.palAdapt(P,pal0),pal={l:pa.l,tl:Math.max(30,1.6*Math.max(...pa.tol))};const out={w:P.w,pal:pal.l.map(Math.round),lineCol:sc.lineCol};
  for(const [nm,o] of [['pal',{pal,blur:2}],['nopal',{blur:2}]]){const dbg={};const r=VF.strips(P,c,0,Mo,{corr:14,sp:4,...o,dbg});out[nm]={n:r.meas.length,pred:[...r.npred].reduce((a,b)=>a+b,0),dbg,W:r.meas.slice(0,4).map(q=>+q.W.toFixed(1)+'/'+q.we.toFixed(1)),cp:(a=>[.5,.9].map(f=>+a[Math.floor(f*(a.length-1))]?.toFixed(2)))(r.meas.map(q=>Math.abs(q.cp)).sort((x,y)=>x-y))}}
  return out},[v,s]);
 console.log(JSON.stringify(r));await b.close()})();
