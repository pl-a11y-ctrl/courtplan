// node tests/constraints-test.js – constraints: writing own ones, choosing them for a block of a training, library, timer,
// copied plan, file, broken values (build first: sh build.sh; SHOTS=DIR writes pictures).
// Ends with ALL CONSTRAINT CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve'),path=require('path');
const SHOTS=process.env.SHOTS;let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch());
 const run=async(name,page,o)=>{
  const M=m=>name+': '+m,ctx=await br.newContext({...o,acceptDownloads:true}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const shot=async n=>{if(!SHOTS)return;await p.waitForTimeout(400);await p.screenshot({path:path.join(SHOTS,`constraints-${name}-${n}.png`)})};
  await p.goto(srv.url+page+'#training');await p.waitForFunction(()=>!document.querySelector('.splash'));await p.waitForTimeout(300);
  await p.click('#p-tpl2');await p.waitForTimeout(300);
  const blk=i=>p.locator('.blk').nth(i),rules=i=>blk(i).locator('.rll li'),tx=async l=>(await l.allTextContents()).map(s=>s.trim());
  // ideas
  await blk(1).locator('[data-radd]').click();
  const add=t=>p.locator('#rl-list li',{hasText:t}).locator('button');
  await add('Höchstens 2 Dribblings').click();await add('Überzahl 3 gegen 2').click();
  ok(await rules(1).count()===2&&await add('Höchstens 2 Dribblings').getAttribute('aria-pressed')==='true',M('two ideas go into the block'));
  await add('Überzahl 3 gegen 2').click();ok(await rules(1).count()===1,M('a second tap takes one out again'));await add('Überzahl 3 gegen 2').click();
  // typed
  await p.fill('#rl-q','überzahl');ok(await p.locator('#rl-list li').count()===1,M('search finds one'));
  await p.fill('#rl-q','Nur <b>Bodenpässe</b>');await p.press('#rl-q','Enter');
  ok((await tx(rules(1)))[2]==='Nur <b>Bodenpässe</b>'&&!await blk(1).locator('.rll b b').count(),M('a typed rule goes in, as text'));
  await shot('wahl');
  // own one
  await p.click('#rl-new');await p.click('#rl-save');ok(/Regel/.test(await p.textContent('#rl-err')),M('an empty rule is not saved'));
  await p.fill('#rl-t','Zone verboten');await p.selectOption('#rl-c','Feld & Raum');await p.fill('#rl-d','Verstoß: Ballwechsel.');await shot('neu');await p.click('#rl-save');
  ok(await rules(1).count()===4&&(await tx(p.locator('#rl-list h3'))).join()==='Nur in diesem Block,Eigene,Vorschläge',M('an own one is saved and in the block'));
  await p.locator('#dlg .mf [data-close]').click();await shot('block');
  // remove and undo
  await rules(1).nth(0).locator('[data-rdel]').click();ok(await rules(1).count()===3,M('removed'));
  await p.click('#toast .tb');ok(/^Höchstens 2/.test((await tx(rules(1)))[0]),M('undo puts it back in its place'));
  ok(await rules(0).count()===0,M('other blocks have none'));
  const text=await p.evaluate(()=>planText(expData().plans[0]));ok(/Constraint: Zone verboten – Verstoß: Ballwechsel\./.test(text),M('the copied plan has them'));
  // timer
  await p.click('#p-live');ok(await p.locator('#l-rules').isHidden(),M('timer: a block without'));await p.click('#l-skip');
  ok(await p.locator('#l-rules li').count()===4&&await p.locator('#l-rules').isVisible(),M('timer: shown under the title'));await shot('timer');await p.click('#l-close');await p.waitForTimeout(400);
  // library
  await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(300);await p.click('#lf-kind [data-k=rule]');await p.waitForTimeout(300);
  ok(await p.locator('.card').count()===1,M('library: own ones have their tab'));await shot('bibliothek');
  await p.click('.card');await shot('eintrag');await p.click('#rl-ed');await p.fill('#rl-t','Zone gesperrt');await p.click('#rl-save');
  await p.selectOption('#rl-b',{index:0});await p.click('#rl-in');await p.click('#toast .tb');await p.waitForTimeout(400);
  ok((await tx(rules(0)))[0].startsWith('Zone gesperrt')&&(await tx(rules(1)))[3].startsWith('Zone verboten'),M('library: into a block; a plan keeps its copy when the entry changes'));
  await p.click('#p-addlib');ok(!/Zone/.test(await p.textContent('#pk-list')),M('the choice of exercises has no constraints'));await p.keyboard.press('Escape');
  await p.click('#p-dup');await p.waitForTimeout(300);ok(await rules(1).count()===4,M('a duplicated plan has them'));
  // file there and back, broken values
  const io=await p.evaluate(()=>{const d=JSON.parse(JSON.stringify(expData())),r=d.items.find(i=>i.kind==='rule'),pl=ioPlan(d.plans[0]),bad=ioPlan({...d.plans[0],blocks:[{title:'x',rules:[null,3,{title:7},{title:' '},{title:'a'.repeat(900),cat:'<i>',text:{}},...Array(40).fill({title:'z'})]},{title:'y',rules:'nein'}]});
   return {r:ioItem(r),n:pl.blocks[1].rules.length,bad:bad.blocks[0].rules,y:'rules' in bad.blocks[1],drill:ioItem({id:'q',kind:'drill',title:'ohne Zeichnung'})}}).catch(e=>({e:e.message}));
  ok(io.r&&io.r.kind==='rule'&&io.r.title==='Zone gesperrt'&&!('diagram' in io.r)&&io.n===4,M('file: entry and plan come back whole '+(io.e||'')));
  ok(io.bad&&io.bad.length===20&&io.bad[0].title.length===200&&io.bad[0].cat==='Regeln'&&io.bad[0].text===''&&io.y===false&&io.drill===null,M('file: broken values dropped'));
  // stays after a reload
  await p.waitForTimeout(900);await p.reload();await p.waitForTimeout(900);ok(await rules(1).count()===4,M('still there after a reload'));
  // delete
  await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(300);await p.click('#lf-kind [data-k=rule]');await p.waitForTimeout(300);await p.click('.card');await p.click('#rl-rm');await p.waitForTimeout(300);
  ok(await p.locator('#lf-rule').isVisible(),M('deleted: the tab explains what constraints are'));await p.click('#lf-rule');ok(await p.locator('#rl-t').isVisible(),M('and leads to a new one'));
  ok(!errs.length,M('no errors '+errs.join(' | ')));await ctx.close();
 };
 try{
  await run('claude','index.html',{viewport:{width:1366,height:860}});
  await run('handy','dist/index.html',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark'});
 }finally{await br.close();srv.close&&srv.close()}
 console.log(fails?fails+' CHECKS FAILED':'ALL CONSTRAINT CHECKS PASSED');process.exit(fails?1:0);
})();
