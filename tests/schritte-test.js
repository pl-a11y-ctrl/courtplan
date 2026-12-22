// node tests/schritte-test.js – steps of a board can be duplicated and moved (earlier / later). Runs against index.html
// (build first with sh build.sh). Ends with ALL STEP CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),path=require('path');
const URL='file://'+path.join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
(async()=>{
 const br=await chromium.launch(),p=await br.newPage({viewport:{width:1366,height:860}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const step=(x,g)=>({tokens:[{id:'o1',t:'o',n:'1',x,y:60}],lines:[{id:'m',k:'move',c:'o',from:'o1',pts:[[x,60],[x,90]],order:1}],...(g?{guides:g}:{})});
 const board={court:'half',cur:0,frames:[step(20),step(50,['hoop']),step(80)]};
 await p.goto(URL+'#tafel');await p.evaluate(b=>{localStorage.clear();localStorage.setItem('courtplan.board',JSON.stringify(b))},board);await p.reload();await p.waitForTimeout(500);
 const xs=async()=>{await p.waitForTimeout(450);const f=await p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')));return {x:f.frames.map(s=>s.tokens[0].x).join(),cur:f.cur,f}};
 const dis=id=>p.evaluate(id=>document.querySelector(id).disabled,id);
 const thumbs=()=>p.evaluate(()=>[...document.querySelectorAll('#fstrip .fth[data-fi]')].map(b=>b.getAttribute('aria-current')).join());
 ok(await p.locator('#f-dup').count()===1&&await p.locator('#f-left').count()===1&&await p.locator('#f-right').count()===1,'buttons: duplicate, earlier, later');
 ok(await dis('#f-left'),'first step: "earlier" is off');
 // duplicate step 2
 await p.locator('.fth[data-fi="1"]').click();await p.waitForTimeout(100);
 await p.click('#f-dup');let s=await xs();
 ok(s.x==='20,50,50,80'&&s.cur===2,`duplicate: a copy follows the step and is shown (${s.x}, step ${s.cur+1})`);
 ok(JSON.stringify(s.f.frames[1])===JSON.stringify(s.f.frames[2]),'duplicate: the copy is the same, with its guides');
 ok((await thumbs())==='false,false,true,false','strip: the copy is the current thumbnail');
 // independent: move the figure in the copy
 const bb=await p.evaluate(()=>{const s=document.querySelector('#board'),m=s.getScreenCTM(),q=s.createSVGPoint();q.x=50;q.y=60;const r=q.matrixTransform(m);return {x:r.x,y:r.y}});
 await p.keyboard.press('v');await p.mouse.move(bb.x,bb.y);await p.mouse.down();await p.mouse.move(bb.x+30,bb.y+10,{steps:6});await p.mouse.up();
 s=await xs();ok(s.f.frames[1].tokens[0].x===50&&s.f.frames[2].tokens[0].x!==50,'duplicate: the copy is independent of the original');
 // undo
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);await p.keyboard.press('Control+z');s=await xs();
 ok(s.x==='20,50,80'&&s.cur===1,`undo: the copy is gone (${s.x})`);
 await p.keyboard.press('Control+Shift+z');s=await xs();ok(s.x==='20,50,50,80','redo: the copy is back');
 // move
 await p.locator('.fth[data-fi="0"]').click();await p.waitForTimeout(100);
 await p.click('#f-right');s=await xs();ok(s.x==='50,20,50,80'&&s.cur===1,`later: step 1 goes behind step 2 and stays shown (${s.x}, step ${s.cur+1})`);
 await p.click('#f-left');s=await xs();ok(s.x==='20,50,50,80'&&s.cur===0,'earlier: back again');
 ok(await dis('#f-left'),'first step: "earlier" is off again');
 await p.locator('.fth[data-fi="3"]').click();await p.waitForTimeout(100);
 ok(await dis('#f-right')&&!await dis('#f-left'),'last step: "later" is off');
 await p.click('#f-left');s=await xs();ok(s.x==='20,50,80,50'&&s.cur===2,`earlier: the last step moves forward (${s.x})`);
 await p.keyboard.press('Control+z');s=await xs();ok(s.x==='20,50,50,80','undo: the move is taken back');
 await p.reload();await p.waitForTimeout(500);s=await xs();ok(s.x==='20,50,50,80','after a reload the order is kept');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();
 console.log(fails?`${fails} STEP CHECKS FAILED`:'ALL STEP CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
