// node tests/uhr-test.js : the clock of the live timer, drawn in seven segments. The lit segments show the time that the
// text for screen readers says; it fits its column at every length; no glow and no ghost segments with high contrast; no
// movement with less motion (build first: sh build.sh). Ends with ALL CLOCK CHECKS PASSED, or exit 1.
const path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen');
const URL='file://'+path.join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// reads the time back from the lamps
const read=()=>{const M={abcdef:0,bc:1,abdeg:2,abcdg:3,bcfg:4,acdfg:5,acdefg:6,abc:7,abcdefg:8,abcdfg:9},e=document.querySelector('#l-time');
 const seen=[...e.querySelectorAll('svg')].filter(s=>!s.classList.contains('off')).map(s=>s.classList.contains('p')?'+':s.classList.contains('c')?':':M[[...s.querySelectorAll('path')].map((q,j)=>q.classList.contains('on')?'abcdefg'[j]:'').join('')]).join('');
 const r=[...e.querySelectorAll('svg:not(.off)')].map(s=>s.getBoundingClientRect()),c=e.getBoundingClientRect();
 return {seen,text:e.textContent,h:r[0].height,fits:Math.min(...r.map(q=>q.left))>=c.left-1&&Math.max(...r.map(q=>q.right))<=c.right+1,wide:document.querySelector('#live').scrollWidth-document.querySelector('#live').clientWidth}};
(async()=>{
 const br=introSeen(await chromium.launch());
 for(const [n,w,h] of [['PC',1280,800],['Beamer',1920,1080],['Handy',390,844],['Handy klein',320,568],['Handy quer',800,360]]){
  const ctx=await br.newContext({viewport:{width:w,height:h}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#training');await p.waitForTimeout(300);await p.evaluate(()=>{fromTemplate();startLive()});await p.waitForTimeout(400);
  const a=await p.evaluate(read);ok(a.seen==='10:00'&&a.text==='10:00',`${n}: starts with 10:00 (${a.seen}, ${a.text})`);
  await p.evaluate(()=>{for(let i=0;i<9999;i++)clearInterval(i)});
  for(const t of ['9:59','12:34','56:07','8:00','+0:01','+10:28','100:00','+123:45']){
   await p.evaluate(t=>clockShow(t),t);await p.waitForTimeout(330);const s=await p.evaluate(read);
   ok(s.seen===t&&s.text===t&&s.fits&&s.wide<=0&&s.h>=60,`${n}: ${t} shows and fits (${s.seen}, ${Math.round(s.h)} px)`)}
  ok(!errs.length,n+': no page errors '+errs.join(' | '));await ctx.close()}
 const p=await(await br.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'})).newPage();
 await p.goto(URL+'#training');await p.waitForTimeout(300);await p.evaluate(()=>{fromTemplate();startLive()});await p.click('#l-toggle');await p.waitForTimeout(1600);
 const r=await p.evaluate(read);ok(/^9:5\d$/.test(r.seen)&&r.seen===r.text,'start: the clock counts down ('+r.seen+')');
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.cd path')).transitionDuration==='0s'||getComputedStyle(document.querySelector('.cd path')).transitionProperty==='none'),'less motion: the digits change at once');
 await p.evaluate(()=>{document.documentElement.dataset.contrast='high'});
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.cd')).filter==='none'&&getComputedStyle(document.querySelector('.cd svg:not(.off) path:not(.on)')||document.querySelector('.cd .n path:not(.on)')).fillOpacity==='0'),'high contrast: no glow, no ghost segments');
 await br.close();console.log(fails?fails+' FAILED':'ALL CLOCK CHECKS PASSED');process.exit(fails?1:0);
})();
