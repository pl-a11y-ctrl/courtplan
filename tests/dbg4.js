// node dbg4.js case seed: track from the true camera (jiggled slightly) and print seen, derived sigma and rule check per line, with true errors
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const [cs,s]=process.argv.slice(2);const r=await p.evaluate(async ([cs,s])=>{const occ=sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]};const m=await mk(+s,cs==='occ'?occ:()=>{});const sc=m.sc,img=m.img;
  const r=VF.track(img,{rm:FM,H:sc.cam.H,k1:0,pal:palOf(sc)});const e=errSum(sc,r.H,r.k1);return {conf:r.conf,sIn:r.sIn,rec:r.rec,n:r.n,seen:r.seen,der:r.der,chk:r.chk,E:e.E,bias:r.bias}},[cs,s]);
 console.log("conf",r.conf,"sIn",r.sIn,"rec",r.rec,"n",r.n,JSON.stringify(r.bias));
 for(const id of Object.keys(r.E))console.log(id.padEnd(22),r.seen.includes(id)?'seen':'    ','der',r.der[id]??'-','chk',r.chk[id]??'-','err%',r.E[id][0],'inPic',r.E[id][1]);
 await b.close()})();
