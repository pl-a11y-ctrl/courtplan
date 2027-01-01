// node tests/ladebildschirm-test.js – the loading screen: thin lines draw the logo, it fills with grey, its parts light up, it flies to the
// header; once per opened app, a tap or a key skips it, the chosen light or dark, less motion, the introduction comes after
// it, and it goes away even when the program does not run. Against dist/index.html and index.html; build first with ./build.sh.
const {chromium,devices}=require('playwright'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// notes every frame what the loading screen looks like
const watch=()=>{window.__f=[];const t0=performance.now(),f=()=>{const o=document.querySelector('.splash'),r=document.documentElement;
 if(o&&r.dataset.splash){const l=o.querySelector('.splg').getBoundingClientRect(),p=[...o.querySelectorAll('.sppc')].map(x=>+getComputedStyle(x).opacity),g=+getComputedStyle(o.querySelector('.spof')).opacity,d=Math.max(...[...o.querySelectorAll('.spol path')].map(x=>parseFloat(getComputedStyle(x).strokeDashoffset)));
  __f.push({t:performance.now()-t0,s:r.dataset.splash,x:l.x,y:l.y,w:l.width,p,g,d,bg:getComputedStyle(o.querySelector('.spbg')).backgroundColor})}
 else if(document.body&&window.__f.length&&!window.__end)window.__end=performance.now()-t0;
 requestAnimationFrame(f)};requestAnimationFrame(f)};
const gone=p=>p.waitForFunction(()=>!document.querySelector('.splash')&&!('splash' in document.documentElement.dataset),null,{timeout:9000}).then(()=>true,()=>false);
(async()=>{
 const srv=await serve(),br=await chromium.launch(),U=srv.url+'dist/index.html';
 const open=async(o,url=U,init)=>{const c=await br.newContext({serviceWorkers:'block',...o}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&errs.push(m.text()));
  await c.addInitScript(()=>{if(!window.__first)try{localStorage.setItem('courtplan.intro',localStorage.getItem('courtplan.intro')||'1')}catch(e){}});if(init)await c.addInitScript(init);await c.addInitScript(watch);await p.goto(url);return {c,p,errs}};
 const PC={viewport:{width:1366,height:860}};
 const jobs=[...[['computer',PC],['phone',devices['iPhone 13']],['phone sideways',devices['iPhone 13 landscape']],['tablet',devices['iPad Mini']],['claude',PC,srv.url+'index.html']].map(([n,o,u])=>async()=>{
  const {defaultBrowserType,...opt}=o,{c,p,errs}=await open(opt,u||U);ok(await gone(p),n+': the loading screen goes away');await p.waitForTimeout(100);
  const r=await p.evaluate(()=>{const b=document.querySelector('.brand svg'),q=b.getBoundingClientRect();return {f:__f,end:__end,b:{x:q.x,y:q.y,w:q.width,v:getComputedStyle(b).visibility},iw:innerWidth,ih:innerHeight}}),F=r.f,a=F[0],z=F[F.length-1];
  ok(a.p.every(x=>x===0),n+': it starts without colour');ok(F.some(f=>f.d>.1&&f.d<.9&&f.g===0)&&F.some(f=>f.d<.01&&f.g>.15&&f.p.every(x=>x===0)),n+': lines draw it, then it fills with grey, then comes the colour');ok(Math.abs(a.x+a.w/2-r.iw/2)<1&&Math.abs(a.y+a.w/2-r.ih/2)<1,n+': in the middle');
  ok(F.some(f=>f.p[0]>.9&&f.p[4]<.5)&&F.some(f=>f.p.every(x=>x>.99)),n+': the parts light up one after the other');
  ok(r.b.v==='visible'&&r.b.w>0&&z.w<a.w*.6&&Math.hypot(z.x-r.b.x,z.y-r.b.y)<Math.hypot(a.x-r.b.x,a.y-r.b.y)*.4,n+': it flies to the logo in the header');
  const go=F.find(f=>f.s==='go');ok(r.end-go.t>2600&&r.end-go.t<3900,n+': calm but short, '+Math.round(r.end-go.t)+' ms');
  await p.evaluate(()=>{location.hash='bibliothek';__f.length=0});await p.waitForTimeout(300);ok(await p.evaluate(()=>!__f.length),n+': not when changing pages');
  await p.reload();await p.waitForTimeout(500);ok(await p.evaluate(()=>!__f.length&&!document.querySelector('.splash')),n+': not after a reload');
  ok(!errs.length,n+': no errors '+errs.join(' | '));await c.close()}),
 async()=>{const {c,p}=await open({...PC,colorScheme:'light'},U,()=>localStorage.setItem('courtplan.hud',JSON.stringify({v:1,theme:'dark'})));await gone(p);ok(await p.evaluate(()=>__f.length>3&&__f.slice(0,-1).every(f=>f.bg===__f[0].bg)&&/rgb\(7, 8, 10\)/.test(__f[0].bg)),'dark chosen in the app: dark from the first picture');await c.close()},
 ...['tap','key'].map(k=>async()=>{const {c,p}=await open(PC);await p.waitForFunction(()=>document.documentElement.dataset.splash==='go');if(k==='tap')await p.mouse.click(600,400);else await p.keyboard.press('Shift');
  ok(await p.evaluate(()=>!document.querySelector('.splash')&&getComputedStyle(document.querySelector('.brand svg')).visibility==='visible'),k+': skips it at once');await c.close()}),
 async()=>{const {c,p}=await open({...PC,reducedMotion:'reduce'});await gone(p);ok(await p.evaluate(()=>__f.every(f=>f.p.every(x=>x===1)&&f.x===__f[0].x&&f.w===__f[0].w)&&__f.length>3),'less motion: the logo stands still');await c.close()},
 async()=>{const c=await br.newContext({...PC,serviceWorkers:'block'}),p=await c.newPage();await p.goto(U);ok(!await p.$eval('#intro',e=>e.open),'first start: no introduction yet');await gone(p);ok(await p.waitForSelector('#intro[open]',{timeout:3000}).then(()=>true,()=>false),'first start: the introduction comes after it');await c.close()},
 async()=>{const c=await br.newContext({...PC,serviceWorkers:'block'}),p=await c.newPage();await c.route('**/dist/index.html',async r=>{const x=await r.fetch(),t=await x.text();await r.fulfill({response:x,body:t.replace("const APP_MODE='app'","const APP_MODE='x'")})});await p.goto(U);
  ok(await p.isVisible('.splash'),'program blocked: the loading screen shows');await p.waitForTimeout(4600);ok(!await p.isVisible('.splash'),'program blocked: it goes away by itself');await c.close()}];
 const run=async()=>{while(jobs.length)await jobs.shift()()};await Promise.all([run(),run(),run(),run()]);
 await br.close();srv.close();console.log(fails?`${fails} LOADING SCREEN CHECKS FAILED`:'ALL LOADING SCREEN CHECKS PASSED');process.exit(fails?1:0);
})();
