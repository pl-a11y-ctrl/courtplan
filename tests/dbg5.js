// node dbg5.js seed: rules from perfect lines (projected by the true camera) against the true lines: the rule logic alone
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const s=+process.argv[2];const r=await p.evaluate(async s=>{const m=await mk(s,sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const sc=m.sc,img=m.img,w=img.width,h=img.height,A=w/h;
  const Mo=VF.model(FM),c=VF.camOf(sc.cam.H,A),seenL=new Map(),out={};
  const vis=['grundlinie','mittellinie','freiwurflinie','seitenlinie-rechts','zone-links','zone-rechts','freiwurflinie-2','seitenlinie-rechts-2','zone-rechts-2','seitenlinie-links'];
  Mo.lines.forEach((L,li)=>{if(!L.st||L.fam==='H'||!vis.includes(L.id))return;const pts=[];for(const k of L.idx){const S=Mo.S[k],z=VF.pu(c,S.x,S.y,w,h);if(z)pts.push(z)}if(pts.length>=2)seenL.set(li,VF.fitLine(pts))});
  const RL=VF.rules(seenL,Mo,w,h,null);
  for(const L of Mo.lines){if(!L.st||L.fam==='H')continue;const key=L.fam==='L'?'x'+L.x:L.fam==='Q'?'y'+L.y:null;const l=key&&RL[key];if(!l)continue;
   let mx=0,mxin=0;for(const k of L.idx){const S=Mo.S[k],z=VF.pu(c,S.x,S.y,w,h);if(!z)continue;const d=Math.abs(l[0]*z[0]+l[1]*z[1]+l[2]);if(z[0]>-w/2&&z[0]<1.5*w&&z[1]>-h/2&&z[1]<1.5*h)mx=Math.max(mx,d);if(z[0]>0&&z[0]<w&&z[1]>0&&z[1]<h)mxin=Math.max(mxin,d)}
   out[L.id]=[+mx.toFixed(2),+mxin.toFixed(2)]}
  return {w,h,out,keys:Object.keys(RL)}},s);console.log(JSON.stringify(r))
 await b.close()})();
