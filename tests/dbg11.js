// why track gives no result on blurred pictures: node tests/dbg11.js '{"blur":4}' seed
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));p.on('console',m=>console.log('LOG',m.text().slice(0,300)));await p.goto('file://'+__dirname+'/eval.html');
 const v=JSON.parse(process.argv[2]||'{"blur":4}'),s=+(process.argv[3]||1);
 const r=await p.evaluate(async([v,s])=>{const m=await mk(s,sc=>Object.assign(sc,v));const sc=m.sc,R=rng(sc.seed*17+3),Hp=jiggle(sc.cam.H,R,1),pal=palOf(sc);
  const out={};for(const [nm,P] of [['pal',{pal}],['nopal',{}],['truth',{pal,H:sc.cam.H}]]){const dbg={};let d;try{d=VF.track(m.img,{rm:FM,H:Hp,k1:0,...P,dbg})}catch(e){out[nm]='ERR '+e.message;continue}
   out[nm]=d?{ok:d.ok,H:!!d.H,conf:d.conf,rms:d.rms,n:d.n,rec:d.rec,W:d.W,blur:d.blur,mode:d.mode,why:d.why,err:d.H?errSum(sc,d.H,d.k1||0).mean.toFixed(3):null,seen:(d.seen||[]).length}:null}
  return out},[v,s]);
 console.log(JSON.stringify(r,null,1));await b.close()})();
