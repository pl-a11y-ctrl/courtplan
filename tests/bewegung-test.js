// node tests/bewegung-test.js – motion of the interface: folding parts, sliding choice, play/pause, stacked messages, blocks
// moved by the grip, a figure that swings; the state is always set at once, nothing is left over, and with reduced motion
// nothing moves (build first: sh build.sh). Ends with ALL MOTION CHECKS PASSED, or exit 1.
const path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen');
const URL='file://'+path.join(__dirname,'..','index.html'),SHOTS=process.env.SHOTS;
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const open=async(br,o)=>{const ctx=await br.newContext({viewport:{width:1366,height:860},...o}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(URL+'#tafel');await p.waitForTimeout(600);return {ctx,p,errs}};
const moving=p=>p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&!(a instanceof CSSTransition)).length);
const titles=p=>p.$$eval('.blk .bti',a=>a.map(x=>x.value));
const shot=(p,n)=>SHOTS?p.screenshot({path:path.join(SHOTS,n+'.png')}):null;
async function grip(p,from,dy,held){
 const g=p.locator('.bgrip').nth(from);await g.scrollIntoViewIfNeeded();const r=await g.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(x,y+dy*i/6);await p.waitForTimeout(25)}
 if(held)await held();await p.mouse.up();
}
async function full(br){
 const {ctx,p,errs}=await open(br);
 const fold='details[data-sec=aufstellung]';
 const f=await p.evaluate(s=>{const d=document.querySelector(s),h0=d.offsetHeight;d.querySelector('summary').click();return {open:d.open,h0,h:d.offsetHeight,n:d.getAnimations().length}},fold);
 ok(!f.open&&f.n===1&&f.h>f.h0-20,'fold: closed at once, the panel shrinks from its old height');
 await p.waitForTimeout(500);ok(await p.$eval(fold,d=>!d.getAnimations().length&&!d.style.height&&d.offsetHeight<60),'fold: nothing is left over');
 await p.focus(fold+' summary');await p.keyboard.press('Enter');ok(await p.$eval(fold,d=>d.open),'fold: Enter opens it');
 await p.click('[data-court=full]');await p.waitForTimeout(60);
 ok(await p.$eval('[data-court=full]',b=>b.getAttribute('aria-pressed')==='true'&&b.getAnimations({subtree:true}).some(a=>a.effect.pseudoElement==='::before')),'choice: the marking slides');
 await p.click('[data-court=half]');
 await p.click('#f-play');await p.waitForTimeout(80);
 ok(await p.$eval('#f-play',b=>b.dataset.pp==='pause'&&b.textContent==='Stopp'&&b.querySelectorAll('animate').length===2),'play turns into pause');
 await p.click('#f-play');ok(await p.$eval('#f-play',b=>b.dataset.pp==='play'&&b.textContent==='Abspielen'),'and back');
 // a figure
 const r=await p.locator('#board .tk.o').first().boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
 for(let i=1;i<=6;i++){await p.mouse.move(r.x+r.width/2+i*12,r.y+r.height/2+i*6);await p.waitForTimeout(20)}
 ok(await p.$$eval('#board .tki',a=>a.some(g=>/rotate\(-?[1-9].*scale\(1\.12\)/.test(g.style.transform))),'figure: leans while it is dragged');
 await shot(p,'m-figur');
 await p.mouse.up();await p.waitForTimeout(450);ok(await p.$$eval('#board .tki',a=>a.every(g=>!g.style.transform&&!g.getAnimations().length)),'figure: rests straight after it is let go');
 // blocks
 await p.goto(URL+'#training');await p.waitForTimeout(400);await p.click('#p-tpl2');await p.waitForTimeout(500);
 await p.setViewportSize({width:1366,height:1700});await p.waitForTimeout(200);
 const a=await titles(p),h=await p.$eval('.blk',e=>e.offsetHeight);
 await grip(p,0,h*2.1,()=>shot(p,'m-block'));
 const b=await titles(p);ok(b.join()===[a[1],a[2],a[0],...a.slice(3)].join(),'grip: the first block is now the third');
 await p.waitForTimeout(1000);ok(await p.$$eval('.blk',e=>e.every(x=>!x.style.transform&&!x.classList.contains('drag'))),'grip: nothing is left over');
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.data.v1')).plans[0].blocks[2].title)===a[0],'grip: saved');
 await grip(p,1,6);ok((await titles(p)).join()===b.join(),'grip: a small move changes nothing');
 await grip(p,2,-h*3);ok((await titles(p))[0]===a[0],'grip: and back to the top');
 // at the edge of the window the page scrolls along
 await p.setViewportSize({width:1366,height:860});await p.waitForTimeout(200);
 const y0=await p.evaluate(()=>scrollY),g=await p.locator('.bgrip').nth(1).boundingBox();await p.mouse.move(g.x+9,g.y+9);await p.mouse.down();await p.mouse.move(g.x+9,850,{steps:4});await p.waitForTimeout(700);
 ok(await p.evaluate(()=>scrollY)>y0+80,'grip: the page scrolls at the edge');await p.mouse.up();await p.waitForTimeout(400);
 // messages
 await p.locator('.blk [data-act=del]').nth(0).click();await p.waitForTimeout(100);await p.locator('.blk [data-act=del]').nth(0).click();await p.waitForTimeout(300);
 ok(await p.$$eval('.tgh',e=>e.length===1&&getComputedStyle(e[0]).visibility==='visible'&&e[0].inert&&e[0].getAttribute('aria-hidden')==='true')&&(await p.$$('#toast')).length===1,'messages: the old one lies behind the new one');
 await shot(p,'m-toast');
 await p.waitForTimeout(1600);ok((await p.$$('.tgh')).length===0,'messages: the old one is gone again');
 // a filter in the library
 await p.goto(URL+'#bibliothek');await p.waitForTimeout(900);await p.click('#lf-kind [data-k=play]');await p.waitForTimeout(700);
 ok(await moving(p)===0,'library: all at rest after filtering');
 await p.goto(URL+'#video');await p.waitForTimeout(300);const w=await p.$eval('label.vpick',e=>e.offsetWidth);ok(w<200,'video: the button is as wide as its label ('+w+' px)');
 await shot(p,'m-video');
 ok(!errs.length,'no page errors '+errs.join(' | '));await ctx.close();
}
// the marking under what is active: it glides, stretches on the way, starts where it is when it is turned back, and rests
async function gliding(br){
 const {ctx,p,errs}=await open(br);
 const gl=s=>p.$eval(s,b=>{const c=getComputedStyle(b,'::before');return {n:b.getAnimations({subtree:true}).filter(a=>a.effect.pseudoElement==='::before').length,w:parseFloat(c.width)-b.offsetWidth,h:parseFloat(c.height)-b.offsetHeight}});
 // the change and the look at it in one go, so that a slow computer does not miss the movement
 const at=(sel,act,ms)=>p.evaluate(async([sel,act,ms])=>{const q=s=>document.querySelector(s);if(act[0]==='#')location.hash=act;else q(act).click();
  let b;for(let i=0;i<50;i++){b=q(sel);if(b&&b.getAnimations({subtree:true}).some(a=>a.effect.pseudoElement==='::before'))break;await new Promise(r=>setTimeout(r,4))}
  const A=b?b.getAnimations({subtree:true}).filter(a=>a.effect.pseudoElement==='::before'):[];A.forEach(a=>{a.pause();a.currentTime=ms});const c=getComputedStyle(b,'::before'),o={n:A.length,w:parseFloat(c.width)-b.offsetWidth,h:parseFloat(c.height)-b.offsetHeight};A.forEach(a=>a.play());return o},[sel,act,ms]);
 let g=await at('#tools [data-tool=pass]','#tools [data-tool=pass]'.replace('#tools','.tafel>.tools'),90);ok(g.n===2&&g.h>10,'tools: the marking glides and stretches '+JSON.stringify(g));
 g=await at('.nav a[aria-current=page][href="#training"]','#training',90);ok(g.n===2&&g.w>5,'top bar: the marking glides and stretches '+JSON.stringify(g));
 await p.waitForTimeout(600);g=await gl('.nav a[aria-current=page]');ok(g.n===0&&Math.abs(g.w)<=1&&Math.abs(g.h)<=1,'top bar: it rests under its label '+JSON.stringify(g));
 const t=await p.evaluate(async()=>{const e=()=>document.querySelector('.nav a[aria-current=page]'),x=()=>e().getBoundingClientRect().left+parseFloat(getComputedStyle(e(),'::before').left),
  to=h=>new Promise(r=>{addEventListener('hashchange',r,{once:true});location.hash=h}),hold=ms=>e().getAnimations({subtree:true}).filter(a=>a.effect.pseudoElement==='::before').forEach(a=>{a.pause();a.currentTime=ms});
  await to('tafel');hold(80);const a=x();await to('training');hold(0);return [a,x()]});
 ok(Math.abs(t[0]-t[1])<2,'top bar: turned back on the way it starts where it is '+t);
 await p.evaluate(()=>{location.hash='tafel'});await p.waitForTimeout(600);
 await p.keyboard.press('Control+,');await p.waitForTimeout(600);
 const id=await p.evaluate(()=>{const all=[...document.querySelectorAll('.hseg input:not(:checked)')];if(!all.some(e=>e.checkVisibility({visibilityProperty:true})))all.forEach(e=>{const d=e.closest('details');if(d)d.open=true});const i=all.find(e=>e.checkVisibility({visibilityProperty:true}));if(!i)return '';i.scrollIntoView({block:'center'});return `.hseg input[name="${i.name}"][value="${i.value}"]`});
 await p.evaluate(()=>{window.seen=0;const f=()=>{if(document.getAnimations().some(a=>a.effect.pseudoElement==='::before'&&a.effect.target.closest('.hseg')))window.seen++;requestAnimationFrame(f)};f()});
 ok(!!id,'settings: a choice is there');if(id)await p.click(id);await p.waitForTimeout(600);ok(await p.evaluate(()=>window.seen)>0&&(await gl(id+'+span')).n===0,'settings: the marking glides and rests');
 ok(!errs.length,'gliding: no page errors '+errs.join(' | '));await ctx.close();
}
async function calm(br){
 const {ctx,p,errs}=await open(br,{reducedMotion:'reduce',viewport:{width:1366,height:1700}});
 await p.click('details[data-sec=aufstellung] summary');await p.click('[data-court=full]');await p.waitForTimeout(40);
 await p.click('#tools [data-tool=pass]');await p.click('.nav a[href="#training"]');await p.click('.nav a[href="#tafel"]');const n1=await moving(p);await p.click('#b-save');const n2=await moving(p);await p.click('#save-x');
 await p.goto(URL+'#training');await p.waitForTimeout(300);await p.click('#p-tpl2');await p.waitForTimeout(300);
 const a=await titles(p),h=await p.$eval('.blk',e=>e.offsetHeight);await grip(p,0,h*1.1);const n3=await moving(p);
 ok(n1+n2+n3===0,`reduced motion: nothing moves (${n1}, ${n2}, ${n3})`);ok((await titles(p))[1]===a[0],'reduced motion: the grip works all the same');
 ok(!errs.length,'reduced motion: no page errors '+errs.join(' | '));await ctx.close();
}
(async()=>{const br=require('./uebungen').brett(introSeen(await chromium.launch()));
 for(const [n,f] of [['full',full],['gliding',gliding],['calm',calm]])try{await f(br)}catch(e){ok(false,n+': '+e.message.split('\n')[0])}
 await br.close();console.log(fails?fails+' FAILED':'ALL MOTION CHECKS PASSED');process.exit(fails?1:0)})();
