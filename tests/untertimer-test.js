// node tests/untertimer-test.js – sub-timers of a training block: split, minutes and seconds, the block grows with them,
// copied plan, import, and the timer view (runs on by itself, jump, end) (build first: sh build.sh).
// Ends with ALL SUB-TIMER CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
const SHOTS=process.env.SHOTS;let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=introSeen(await chromium.launch());
 try{
  const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#training');await p.waitForTimeout(600);
  await p.click('#p-tpl2');await p.waitForTimeout(400);
  const saved=async()=>{await p.waitForTimeout(900);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.data.v1')).plans[0])};
  const q=s=>p.locator('.blk').first().locator(s),secs=async()=>(await saved()).blocks[0].subs.map(s=>s.sec).join();
  await q('[data-sact=split]').click();
  ok(await secs()==='300,300','split: a 10 minute exercise becomes two parts of 5:00');
  await q('[data-sf=title]').nth(0).fill('Rechte Hand');await q('[data-sf=title]').nth(1).fill('<b>Linke</b>');
  await q('[data-sf=m]').nth(0).fill('2');await q('[data-sf=s]').nth(0).fill('30');
  ok(/2:30 frei/.test(await q('.sbi').textContent()),'free time of the block is shown');
  await q('[data-sact=add]').click();
  ok(await secs()==='150,300,150','add: the new part takes the free time');
  await q('[data-sf=m]').nth(2).fill('4');await q('[data-sf=m]').nth(2).press('Tab');
  let pl=await saved();ok(pl.blocks[0].minutes===12&&await q('[data-f=minutes]').inputValue()==='12','longer parts make the block longer');
  await q('[data-act=dec]').click();await q('[data-act=dec]').click();
  ok(/2:00 länger/.test(await q('.sbi').textContent()),'a block that is too short says so');
  await q('[data-sact=even]').click();ok(await secs()==='200,200,200','equal parts fill the block');
  await q('[data-sact=del]').nth(2).click();ok(await secs()==='200,200','remove a part');
  pl=await saved();
  const txt=await p.evaluate(x=>planText(x),pl);ok(/3:20  Rechte Hand\n\s+3:20  <b>Linke<\/b>/.test(txt),'copied plan lists the parts');
  ok(await p.evaluate(()=>normSubs('x').length===0&&normSubs([null,{sec:-5,title:3},{sec:1e9}]).map(s=>s.sec+s.title).join()==='0,14400'),'bad data is cleaned');
  await p.reload();await p.waitForTimeout(700);
  ok(await q('[data-sf=title]').nth(0).inputValue()==='Rechte Hand','after a reload the parts are still there');
  if(SHOTS)await p.screenshot({path:SHOTS+'/plan.png'});
  // the timer
  const T=s=>p.textContent(s),skip=ms=>p.evaluate(n=>{window.ahead+=n},ms);
  await p.evaluate(()=>{window.ahead=0;const now=Date.now.bind(Date);Date.now=()=>now()+ahead;
   window.tones=0;const P=AudioContext.prototype,f=P.createOscillator;P.createOscillator=function(){tones++;return f.call(this)}});
  await p.click('#p-live');
  ok(await T('#l-time')==='3:20'&&await T('#l-sub')==='Rechte Hand'&&await T('#l-rem')==='Block noch 10:00','timer: starts with the first part');
  ok((await p.$$('#l-subs button')).length===3&&await p.$('#l-subs b b')===null,'timer: parts and the rest of the block are listed');
  await p.click('#l-toggle');await skip(199500);await p.waitForTimeout(1000);
  ok(await T('#l-sub')==='<b>Linke</b>'&&await T('#l-time')==='3:20','timer: goes on to the next part by itself');
  ok(await p.evaluate(()=>tones)===1,'timer: one tone at the change');
  if(SHOTS)await p.screenshot({path:SHOTS+'/live.png'});
  await skip(399500);await p.waitForTimeout(1800);
  ok((await T('#l-time')).startsWith('+0:0')&&await p.$eval('#live',e=>e.classList.contains('over'))&&await p.evaluate(()=>tones)>=4,'timer: after the last part the block is over');
  await p.click('#l-toggle');await p.click('#l-subs [data-lseg="1"]');
  ok(await T('#l-time')==='3:20'&&await T('#l-sub')==='<b>Linke</b>'&&!await p.$eval('#live',e=>e.classList.contains('over')),'timer: a tap jumps to a part');
  await p.click('#l-skip');
  ok(await T('#l-time')==='8:00'&&!await p.isVisible('#l-subs')&&!await p.isVisible('#l-sub'),'timer: a block without parts runs as before');
  await p.click('#l-close');
  // import keeps the parts
  ok(await p.evaluate(()=>{const id=JSON.parse(localStorage.getItem('courtplan.data.v1')).plans[0].id;const d=expData({plans:[id]});return ioPlan(d.plans[0]).blocks[0].subs.map(s=>s.sec).join()==='200,200'}),'export and import keep the parts');
  await p.setViewportSize({width:375,height:740});await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone: nothing sticks out');
  if(SHOTS){await q('.sbs').scrollIntoViewIfNeeded();await p.screenshot({path:SHOTS+'/phone.png'});await p.click('#p-live');await p.waitForTimeout(200);await p.screenshot({path:SHOTS+'/phone-live.png'})}
  ok(!errs.length,'no page errors '+errs.join(' | '));
 }catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL SUB-TIMER CHECKS PASSED');process.exit(fails?1:0);
})();
