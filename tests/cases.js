// test cases for the field detection (run in eval.html). Each renders a picture with a known camera and compares
// the old detection (calibrate / refine) with the new one (anchor / track). Errors in % of the picture width.
const pct=(sc,px)=>+(px/sc.W*100).toFixed(3);
function sideErr(sc,S){if(!S)return null;let m=-1;for(const id of ['seitenlinie-links','seitenlinie-rechts','seitenlinie-links-2','seitenlinie-rechts-2'])if(S.E[id]&&!S.E[id].vis)m=Math.max(m,S.E[id].max);return m<0?null:pct(sc,m)}
// a camera that sees the zone but neither sideline (zoomed in, behind the basket, from the side)
function zoneCam(sc,seed){const R=rng(seed*131+7),u=(a,b)=>a+(b-a)*R(),{W,Hh}=sc;
 for(let k=0;k<800;k++){const az=u(0,2*Math.PI),d=u(50,200),h=u(25,110),z=[75,29],pos=[z[0]+d*Math.cos(az),z[1]+d*Math.sin(az),h];
  if(pos[1]>230||(pos[0]>-5&&pos[0]<155&&pos[1]>-5&&pos[1]<150))continue;
  const look=[u(58,92),u(8,48)],roll=u(-3,3)*Math.PI/180;
  for(let fov=70;fov>=8;fov-=2){const c=camH({pos,look,fov,W,Hh,roll}),C={H:c.H,k1:0,A:W/Hh},inP=p=>{const q=VM.toImage(C,p);return q&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1};
   let side=false;for(let y=0;y<=140;y+=2)if(inP([0,y])||inP([150,y])){side=true;break}if(side)continue;
   const corners=[[50.5,0],[99.5,0],[50.5,58],[99.5,58]].filter(inP).length;if(corners<3)break;
   // the sidelines must be measurable: within half a picture beyond the border
   let near=false;const ext=p=>{const q=VM.toImage(C,p);return q&&q[0]>-.5&&q[0]<1.5&&q[1]>-.5&&q[1]<1.5};for(let y=0;y<=140;y+=4)if(ext([0,y])||ext([150,y]))near=true;if(!near)break;
   return {...c,pos,look,fov,roll}}}
 return null}
function run4(sc,img,Ht,opt={}){const R=rng(sc.seed*17+3),Hp=jiggle(Ht,R,opt.amt||1),pal=opt.noPal?null:palOf(sc),P=pal?{pal}:{},o={};
 const t=()=>performance.now();let t0;
 if(!opt.noCold){t0=t();const a=VD.calibrate(img,{model:CL,...P});o.oc={...pick(sc,a),ms:Math.round(t()-t0)};
  t0=t();const b=VF.anchor(img,{model:CL,rm:FM,...P,all:1});o.nc={...pick(sc,b),ms:Math.round(t()-t0),via:b.via,ex:b.ex,all:(b.all||[]).map(q=>({c:q.conf0,ex:q.ex,e:+errSum(sc,q.H,q.k1).mean.toFixed(2)}))}}
 t0=t();const c=VD.refine(img,{model:CL,H:Hp,k1:0,gate:8,cam:Math.round(sc.W/20),...P});o.ow={...pick(sc,c),ms:Math.round(t()-t0)};
 t0=t();const d=VF.track(img,{rm:FM,H:Hp,k1:0,...P});o.nw={...pick(sc,d),ms:Math.round(t()-t0),der:d.der,W:d.W,blur:d.blur,bias:d.bias,rms:d.rms,chk:d.chk,mode:d.mode};
 return o}
function pick(sc,r){if(!r||!r.H)return {conf:0,mean:100,max:100,side:null};const S=errSum(sc,r.H,r.k1||0);
 return {conf:+(r.conf||0).toFixed(2),mean:+S.mean.toFixed(3),max:+S.max.toFixed(3),side:sideErr(sc,S),turned:!!S.turned,E:Object.fromEntries(Object.entries(S.E).map(([k,v])=>[k,[pct(sc,v.max),v.vis?1:0,pct(sc,v.nmax)]]))}}
async function mk(seed,mod){const sc=scene(seed,{});sc.W=640;sc.Hh=360;mod&&mod(sc);if(!sc.cam)return null;
 if(!sc.cam.H){const c=sc.cam;sc.cam={...c,...camH({pos:c.pos,look:c.look,fov:c.fov,W:sc.W,Hh:sc.Hh,roll:c.roll||0})}}
 const o=await render(sc);return {sc,img:o.img}}
const CASES={
 // 2: only the zone is in the picture
 async zone(s){const sc0=scene(s,{});sc0.W=640;sc0.Hh=360;const cam=zoneCam(sc0,s);if(!cam)return {s,skip:1};
  const m=await mk(s,sc=>{sc.cam=cam;sc.players=sc.players.slice(0,4)});const o=run4(m.sc,m.img,m.sc.cam.H);return {s,...o}},
 // 3: sidelines hidden over 60 % of their length (bench, advertising boards)
 async occ(s){const m=await mk(s,sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]});const o=run4(m.sc,m.img,m.sc.cam.H);return {s,...o}},
 // 4: one line left out
 async drop(s,id){const m=await mk(s,sc=>{sc.remove=[id,id+'-2']});const o=run4(m.sc,m.img,m.sc.cam.H,{noCold:true});return {s,id,...o}},
 // 5: thick, blurred, smeared, glowing, doubled, compressed lines
 async thick(s,v){const m=await mk(s,sc=>{Object.assign(sc,v);if(v.double==='same')sc.double=sc.lineCol;else if(v.double==='other')sc.double=[40,160,80]});const o=run4(m.sc,m.img,m.sc.cam.H,{noCold:!v.cold});return {s,v,...o}},
 // the anchor alone, with every candidate's numbers: arg {k: plain|occ|zone, order: half|full}
 async anc(s,a){let m;if(a.k==='zone'){const sc0=scene(s,{});sc0.W=640;sc0.Hh=360;const cam=zoneCam(sc0,s);if(!cam)return {s,skip:1};m=await mk(s,sc=>{sc.cam=cam;sc.players=sc.players.slice(0,4)})}
  else m=await mk(s,a.k==='occ'?sc=>{sc.occ=[[-4,25,3,110],[147,30,154,115]]}:undefined);const sc=m.sc,pal=palOf(sc),t0=performance.now();
  const b=VF.anchor(m.img,{model:CL,rm:FM,pal,all:1,order:a.order});
  return {s,k:a.k,order:a.order,nc:{...pick(sc,b),E:undefined,ms:Math.round(performance.now()-t0),via:b.via,ex:b.ex},all:(b.all||[]).map(q=>({c:q.conf0,ex:q.ex,rec:q.rec,n:q.n,rms:q.rms,seen:q.seen,sIn:q.sIn,via:q.via,e:+errSum(sc,q.H,q.k1).mean.toFixed(2)}))}},
 // plain: the scenes as before (no regression)
 async plain(s){const m=await mk(s);const o=run4(m.sc,m.img,m.sc.cam.H);return {s,...o}}
};
