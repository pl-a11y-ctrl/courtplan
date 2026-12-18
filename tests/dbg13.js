const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/eval.html');
 const v=JSON.parse(process.argv[2]||'{"blur":4}'),s=+(process.argv[3]||1);
 const r=await p.evaluate(async([v,s])=>{const m=await mk(s,sc=>Object.assign(sc,v));const sc=m.sc,P=VD.prep(m.img),A=sc.W/sc.Hh,c=VF.camOf(sc.cam.H,A),Mo=VF.model(FM);
  const pa=VD.palAdapt(P,palOf(sc)),pal={l:pa.l,tl:30};const dbg={trace:[]};VF.strips(P,c,0,Mo,{corr:14,sp:4,pal,blur:2,dbg});
  const T=dbg.trace,q=(a,f)=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(f*(a.length-1))]};
  return {pal:pal.l.map(Math.round),n:T.length,smax:[.1,.25,.5,.75,.9].map(f=>q(T.map(t=>t[0]),f)),weak:[.1,.5,.9].map(f=>q(T.map(t=>t[1]),f))}},[v,s]);
 console.log(JSON.stringify(r));await b.close()})();
