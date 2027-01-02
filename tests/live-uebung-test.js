// node tests/live-uebung-test.js – the exercise piece by piece in the running training: forward, back, again, the whole
// run, arrow keys, the timer leaves the piece alone, blocks without an exercise, phone (build first: sh build.sh).
// Ends with ALL LIVE DRILL CHECKS PASSED, or exit 1. SHOTS=<folder> keeps pictures.
const path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen');
const URL='file://'+path.join(__dirname,'..','index.html'),SHOTS=process.env.SHOTS;
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const blk=(id,itemId)=>({id,itemId,title:id,cat:'Passen',minutes:5,note:''});
const empty={id:'leer',kind:'drill',title:'Leer',cat:'Passen',level:'U10',players:'',minutes:5,desc:'',points:['Punkt'],updated:1,diagram:{court:'half',frames:[{tokens:[],lines:[]}]}};
const plan={id:'p1',title:'Test',date:'2026-12-22',start:'18:00',target:90,team:'',focus:'',notes:'',updated:1,
 blocks:[blk('zickzack','t-zickzack'),blk('weave','t-weave'),blk('frei',null),blk('leer','leer')]};
(async()=>{
 const br=introSeen(await chromium.launch());
 try{for(const [name,opt] of [['desktop',{viewport:{width:1366,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],['less motion',{viewport:{width:1366,height:860},reducedMotion:'reduce'}]]){
  const ctx=await br.newContext(opt),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const t=(c,m)=>ok(c,name+': '+m);
  // the data is there before the page starts (a reload on file:// can lose what was just written)
  await p.addInitScript(d=>{localStorage.setItem('courtplan.data.v1',JSON.stringify(d));localStorage.setItem('courtplan.curPlan','"p1"')},{items:[empty,...require('./uebungen')()],plans:[plan]});
  await p.goto(URL+'#training');await p.waitForTimeout(600);
  await p.click('#p-live');await p.waitForTimeout(200);
  const n=()=>p.textContent('#l-dn'),what=()=>p.textContent('#l-dwhat'),pic=()=>p.$eval('#l-svg',e=>e.innerHTML);
  const still=async()=>{let a=await pic();for(let i=0;i<80;i++){await p.waitForTimeout(150);const b=await pic();if(a===b)return b;a=b}return null};
  // one step with two actions: dribble, then shot
  const start=await pic();
  t(await n()==='2 Aktionen'&&await what()==='Ausgangsstellung'&&await p.isDisabled('#l-dprev')&&await p.isDisabled('#l-dagain'),'starts at the beginning');
  await p.click('#l-dnext');t(await n()==='Aktion 1 von 2'&&/Dribb/.test(await what()),'forward: the first action, '+await what());
  const one=await still();t(one&&one!==start,'the figures have moved, then it waits');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/${name}.png`});
  await p.click('#l-toggle');await p.waitForTimeout(400);
  t(await n()==='Aktion 1 von 2'&&await pic()===one,'starting the timer keeps the piece');
  await p.click('#l-dagain');await p.waitForTimeout(100);
  t(name==='less motion'||await pic()!==one,'again: it moves once more');t(await still()===one,'again: it ends at the same picture');
  await p.click('#l-dnext');t(await n()==='Aktion 2 von 2'&&await p.isDisabled('#l-dnext'),'second action, then the end');await still();
  await p.click('#l-dprev');t(await pic()===one,'back: the piece before');
  await p.click('#l-dprev');t(await pic()===start,'back to the beginning');
  t(await p.evaluate(()=>document.activeElement.id)==='l-dnext','the focus stays in the controls');
  await p.keyboard.press('ArrowRight');t(await n()==='Aktion 1 von 2'&&await p.textContent('#l-title')==='zickzack','arrow keys there step through the exercise');
  // with less motion the last action takes only a moment: the page itself notes what the button said
  await p.evaluate(()=>{const b=document.querySelector('#l-dplay');window.said=[];new MutationObserver(()=>window.said.push(b.textContent)).observe(b,{childList:true,subtree:true,characterData:true})});
  await p.click('#l-dplay');t(await p.evaluate(()=>window.said.some(x=>/Stopp/.test(x))),'whole run: can be stopped');
  await p.waitForFunction(()=>/Ablauf/.test(document.querySelector('#l-dplay').textContent),null,{timeout:15000});t(await n()==='Aktion 2 von 2','whole run: to the end');
  await p.click('#l-dplay');await p.waitForTimeout(100);await p.click('#l-dplay');t(await n()==='Aktion 1 von 2'&&/Ablauf/.test(await p.textContent('#l-dplay')),'whole run: from the start again, stopped');
  // several steps
  await p.click('#l-skip');t(await n()==='6 Aktionen','next block: three steps with two actions each');
  for(let i=1;i<=6;i++)await p.click('#l-dnext');
  t(await n()==='Aktion 6 von 6','quick taps go straight on');
  t(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#live').scrollWidth<=innerWidth),'nothing sticks out');
  await p.click('#l-skip');t(!await p.isVisible('#l-diag'),'a block without an exercise has no window');
  await p.click('#l-skip');t(await p.isVisible('#l-pts')&&!await p.isVisible('#l-svg')&&!await p.isVisible('#l-dctl'),'an exercise without a drawing: only the points');
  await p.click('#l-close');await p.waitForTimeout(100);
  t(!errs.length,'no page errors '+errs.join(' | '));await ctx.close();
 }}catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close()}
 console.log(fails?fails+' FAILED':'ALL LIVE DRILL CHECKS PASSED');process.exit(fails?1:0);
})();
