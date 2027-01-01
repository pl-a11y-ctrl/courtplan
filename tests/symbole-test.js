// node tests/symbole-test.js – the line symbols: the handoff is its own mark (two bars across the line, no arrow head),
// the defensive slide is gone (no tool, no key, no legend entry; old slide lines load as a Laufweg),
// the shot is a clear double arrow (lines further apart, wider head).
// Checks the board drawing (lineMarkup), the video floor shapes (lineShapes) and the tool icons.
// Runs against index.html (build first with ./build.sh). Ends with ALL SYMBOL CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch()),p=await br.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 try{
  await p.goto(URL+'#tafel');await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{
   const nums=d=>(d.match(/-?\d*\.?\d+/g)||[]).map(Number);
   const board=k=>{const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.innerHTML=lineMarkup({id:'t-'+k,k,c:'o',pts:[[10,20],[40,20]],order:1},false,null);
    const heads=[...g.querySelectorAll('.ah')].map(a=>Math.abs(nums(a.getAttribute('d'))[3]));
    const body=[...g.querySelectorAll('path:not(.hit):not(.halo):not(.ah)')].map(x=>x.getAttribute('d'));
    return {heads,body}};
   const floor=k=>{const o=lineShapes({id:'v-'+k,k,c:'o',pts:[[10,20],[40,20]],order:1},null);
    const tris=o.polys.filter(q=>q.length===3),rib=o.polys.filter(q=>q.length!==3);
    return {tris:tris.map(t=>Math.max(...t.map(q=>q[1]))-Math.min(...t.map(q=>q[1]))),ribY:rib.map(q=>q.reduce((s,x)=>s+x[1],0)/q.length)}};
   const out={};for(const k of ['move','handoff','slide','shot'])out[k]={b:board(k),f:floor(k),icon:toolIcon(k,24)};
   out.legend=document.querySelectorAll('#legbody .leg:first-child li svg').length;
   out.legText=((document.querySelector('#legbody')||{}).textContent||'').replace(/\u00ad/g,'');
   out.slideBtns=document.querySelectorAll('#tools [data-tool=slide],#vtools [data-tool=slide],#tmore [data-tool=slide]').length;
   hudPanel();out.panel=document.querySelector('#hud').innerHTML;
   return out});
  // the board
  ok(r.move.b.heads.length===1,'board: Laufweg keeps its arrow head');
  ok(r.handoff.b.heads.length===0,'board: Übergabe has no arrow head');
  ok(r.handoff.b.body.some(d=>(d.match(/V/g)||[]).length===2),'board: Übergabe shows two bars across the line');
  ok(r.slide.b.heads.length===1&&!r.slide.b.body.some(d=>(d.match(/M/g)||[]).length>=3),'board: an old Verteidigungsschritt line is drawn as a Laufweg');
  const sl=r.shot.b.body[0]?(r.shot.b.body[0].match(/-?\d*\.?\d+/g)||[]).map(Number):[];
  ok(sl.length>=8&&Math.abs(sl[1]-sl[5])>=1.6,'board: Wurf lines at least 1.6 apart ('+(sl.length>=8?Math.abs(sl[1]-sl[5]).toFixed(2):'?')+')');
  ok(r.shot.b.heads.length===1&&r.shot.b.heads[0]>=1.8,'board: Wurf head at least 1.8 wide on each side ('+r.shot.b.heads+')');
  // the video floor
  ok(r.move.f.tris.length===1,'video: Laufweg keeps its arrow head');
  ok(r.handoff.f.tris.length===0,'video: Übergabe has no arrow head');
  ok(r.slide.f.tris.length===1,'video: an old Verteidigungsschritt line is drawn as a Laufweg');
  const ry=r.shot.f.ribY;
  ok(ry.length===2&&Math.abs(ry[0]-ry[1])>=1.6,'video: Wurf lines at least 1.6 apart ('+ry.map(y=>y.toFixed(2))+')');
  ok(r.shot.f.tris.length===1&&r.shot.f.tris[0]>=3.6,'video: Wurf head at least 3.6 wide ('+r.shot.f.tris+')');
  // tool icons and legend follow
  ok(!r.handoff.icon.includes('class="ah"')&&r.shot.icon.includes('class="ah"'),'icons: Übergabe without head, Wurf with head');
  ok(r.legend===7,'legend: seven lines ('+r.legend+')');
  // the defensive slide is gone from every place a tool can be chosen or named
  ok(r.slideBtns===0,'tools: no Verteidigungsschritt in the board or video bar ('+r.slideBtns+')');
  ok(!r.legText.includes('Verteidigungsschritt'),'legend: no Verteidigungsschritt');
  ok(!r.panel.includes('Verteidigungsschritt'),'view panel: no Verteidigungsschritt in the tool list');
  await p.click('#board',{position:{x:5,y:5}}).catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('g');await p.waitForTimeout(100);
  ok(await p.evaluate(()=>document.querySelector('#board').dataset.tool)!=='slide','key g no longer picks a tool');
  // an old saved diagram with a defensive slide still loads; the line becomes a Laufweg
  await p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board')||'null');if(!b)return;b.frames=[{...b.frames[0],lines:[{id:'s1',k:'slide',c:'d',pts:[[50,50],[62,38]],order:1}]}];b.cur=0;localStorage.setItem('courtplan.board',JSON.stringify(b))});
  await p.reload();await p.waitForTimeout(400);
  const old=await p.evaluate(()=>{const g=document.querySelector('#board [data-ln="s1"]');return g?{heads:g.querySelectorAll('.ah').length,kind:(document.querySelector('#s-kind')||{}).value}:null});
  ok(!!old&&old.heads===1,'old diagram: the slide line is kept and drawn as a Laufweg '+JSON.stringify(old));
 }catch(e){ok(false,'crash: '+e.message)}
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();
 console.log(fails?`${fails} SYMBOL CHECKS FAILED`:'ALL SYMBOL CHECKS PASSED');process.exit(fails?1:0);
})();
