// node dbg6.js seed: the rule for the far baseline from the measured seen lines, leaving each one out in turn
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.error('PAGEERR',e.message));await p.goto('file://'+__dirname+'/eval.html');
 const s=+process.argv[2],key=process.argv[3]||'y280';const r=await p.evaluate(async ([s,key])=>{const m=await mk(s,sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const sc=m.sc,img=m.img,w=img.width,h=img.height,A=w/h;
  const Mo=VF.model(FM),dbg={};const r=VF.track(img,{rm:FM,H:sc.cam.H,k1:0,pal:palOf(sc),dbg});const c=VF.camOf(sc.cam.H,A);
  const L=Mo.lines.find(L=>(L.fam==='L'?'x'+L.x:'y'+L.y)===key);
  const diff=l=>{let mx=0;for(const k of L.idx){const S=Mo.S[k],z=VF.pu(c,S.x,S.y,w,h);if(!z||z[0]<0||z[0]>w||z[1]<0||z[1]>h)continue;mx=Math.max(mx,Math.abs(l[0]*z[0]+l[1]*z[1]+l[2]))}return +mx.toFixed(1)};
  const all=new Map(dbg.seenL),out={all:diff(VF.rules(all,Mo,w,h,dbg.hz,new Map(dbg.RW))[key]||[0,0,1e9]),nohz:diff(VF.rules(all,Mo,w,h,null)[key]||[0,0,1e9])};
  for(const [li] of all){const M2=new Map(all);M2.delete(li);const R=VF.rules(M2,Mo,w,h,dbg.hz,new Map(dbg.RW))[key];out['-'+Mo.lines[li].id]=R?diff(R):null}
  // perfect lines for the same set
  const P=new Map();for(const [li] of all){const Ln=Mo.lines[li],pts=[];for(const k of Ln.idx){const S=Mo.S[k],z=VF.pu(c,S.x,S.y,w,h);if(z)pts.push(z)}P.set(li,VF.fitLine(pts))}
  out.perfect=diff(VF.rules(P,Mo,w,h,dbg.hz)[key]||[0,0,1e9]);out.perfectNoHz=diff(VF.rules(P,Mo,w,h,null)[key]||[0,0,1e9]);
  return out},[s,key]);console.log(JSON.stringify(r))
 await b.close()})();
