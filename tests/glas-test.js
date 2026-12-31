// node tests/glas-test.js [dist/index.html] : the glass surfaces. The ribbon of light lies behind everything and moves with
// the area; with high contrast, "more contrast" or "less transparency" every surface is solid and the ribbon is gone.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),path=require('path');
const URL='file://'+path.resolve(process.argv[2]||path.join(__dirname,'..','dist','index.html'));
let fails=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)fails++};
const state=p=>p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d'),alpha=s=>{const c=getComputedStyle(document.querySelector(s)).backgroundColor;cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return cv.getImageData(0,0,1,1).data[3]/255};
 const a=document.querySelector('.aura');return {ribbon:getComputedStyle(a).display!=='none',panes:['.top','.tools','.side','.frames'].map(alpha),pos:getComputedStyle(a.firstElementChild).transform,touch:getComputedStyle(a).pointerEvents,wide:document.documentElement.scrollWidth-innerWidth}});
const solid=s=>!s.ribbon&&s.panes.every(a=>a===1);
(async()=>{
 const br=introSeen(await chromium.launch());
 for(const scheme of ['dark','light']){
  const ctx=await br.newContext({viewport:{width:1280,height:800},colorScheme:scheme}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#tafel');await p.waitForTimeout(700);
  const a=await state(p);
  ok(a.ribbon&&a.panes.every(x=>x<1),scheme+': the panes let the light through '+a.panes.map(x=>x.toFixed(2)));
  ok(a.touch==='none'&&a.wide<=0,scheme+': the ribbon takes no touch and widens nothing');
  // the switches carry the arc on a marking under the label, which slides (m1.js)
  const arc=s=>p.evaluate(s=>{const e=document.querySelector(s);return getComputedStyle(e).backgroundImage+getComputedStyle(e,'::before').backgroundImage},s);
  for(const s of ['.nav a[aria-current=page]','.tools button[aria-pressed=true]','.seg button[aria-pressed=true]','#f-play'])ok(/radial/.test(await arc(s)),scheme+': stands on the arc of light: '+s);
  ok(!/gradient/.test(await arc('.nav a[aria-current=false]')+await arc('.seg button[aria-pressed=false]')),scheme+': what is not active has no arc');
  await p.evaluate(()=>{location.hash='training'});await p.waitForTimeout(1500);
  const b=await state(p);ok(b.pos!==a.pos,scheme+': the light moves on with the area');
  await p.evaluate(()=>{location.hash='tafel'});await p.waitForTimeout(400);
  await p.evaluate(()=>{document.documentElement.dataset.contrast='high'});await p.waitForTimeout(250);
  ok(solid(await state(p)),scheme+': high contrast: solid surfaces, no ribbon');
  ok(/^linear/.test(await arc('.nav a[aria-current=page]')),scheme+': high contrast: a plain bar instead of the arc');
  await p.evaluate(()=>{delete document.documentElement.dataset.contrast});
  await p.emulateMedia({contrast:'more'});await p.waitForTimeout(250);
  ok(solid(await state(p)),scheme+': more contrast in the system: the same');
  await p.emulateMedia({contrast:null});
  const c=await ctx.newCDPSession(p);await c.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme},{name:'prefers-reduced-transparency',value:'reduce'}]});await p.waitForTimeout(250);
  ok(solid(await state(p)),scheme+': less transparency in the system: the same');
  ok(!errs.length,scheme+': no page errors '+errs.join(' | '));await ctx.close();
 }
 // the glass court: the standard, also for settings from before it; a design picked by hand stays; solid with high contrast
 {const errs=[];let ctx,p;
  // the settings are there before the page starts, in a fresh context each time (a file:// page can lose localStorage on a reload)
  const court=async hud=>{if(ctx)await ctx.close();ctx=await br.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
   if(hud)await p.addInitScript(h=>localStorage.setItem('courtplan.hud',h),JSON.stringify(hud));await p.goto(URL+'#tafel');await p.waitForTimeout(500);
   return p.evaluate(()=>document.documentElement.dataset.courtStyle)};
  const fl=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#board .fl')).fill);
  ok(await court(null)==='glas','court: glass is the standard');
  const f0=await fl();ok(/0\.0\d/.test(f0),'court: the floor lets the light through '+f0);
  await p.evaluate(()=>{document.documentElement.dataset.contrast='high'});ok(await fl()==='rgb(27, 31, 36)','court: solid with high contrast');
  ok(await court({v:1,board:{court:'wood'}})==='glas','court: wood from old settings (it was the standard) becomes glass');
  ok(await court({v:1,board:{court:'kreide'}})==='kreide','court: another design from old settings stays');
  ok(await court({v:1,board:{court:'wood',std:2}})==='wood','court: wood picked since then stays');
  ok(!errs.length,'court: no page errors '+errs.join(' | '));await ctx.close()}
 // less motion: the light jumps, nothing slides in
 const ctx=await br.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'}),p=await ctx.newPage();await p.goto(URL+'#tafel');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.tools')).animationName==='none'&&/^0s/.test(getComputedStyle(document.querySelector('.aura i')).transitionDuration)||getComputedStyle(document.querySelector('.aura i')).transitionProperty==='none'),'less motion: no movement');
 await br.close();console.log(fails?fails+' FAILED':'ALL GLASS CHECKS PASSED');process.exit(fails?1:0);
})();
