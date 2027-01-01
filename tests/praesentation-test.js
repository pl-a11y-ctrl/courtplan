// node tests/praesentation-test.js [--shots DIR] – presenting: a second window shows only the court, as large as it can be,
// and the note of the step; the first window stays the board. Runs the app (dist/) with two real windows on http://localhost.
// Ends with ALL PRESENTATION CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
const SHOTS=(i=>i<0?'':process.argv[i+1])(process.argv.indexOf('--shots'));
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const tk=(id,t,n,x,y,m={})=>({id,t,n,x,y,...m});
const F0={tokens:[tk('o1','o','1',75,100),tk('o2','o','2',120,70),tk('d1','d','X1',75,80),tk('b','b','',80,100,{holder:'o1'})],lines:[{id:'l1',k:'pass',from:'o1',to:'o2',order:1,c:'o',pts:[[75,100],[120,70]]},{id:'l2',k:'move',from:'o1',order:2,c:'o',pts:[[75,100],[40,50]]}],note:'Erst der Pass,\ndann schneiden.'};
const F1={tokens:[tk('o1','o','1',40,50),tk('o2','o','2',120,70),tk('d1','d','X1',75,80),tk('b','b','',118,70,{holder:'o2'})],lines:[]};
const BOARD={court:'half',frames:[F0,F1],cur:0};
const LONG=('Der Ball geht nach außen, dann schneidet die Spielerin hart zum Korb und sucht den Blickkontakt. '.repeat(12)).slice(0,1000);
const W=ms=>new Promise(r=>setTimeout(r,ms));
// what the output shows
const see=o=>o.evaluate(()=>{const q=s=>document.querySelector(s),r=e=>{const b=e.getBoundingClientRect();return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}},n=q('#out-note');
 const vis=[...document.body.querySelectorAll('*')].filter(e=>e.getClientRects().length&&!e.closest('#out')&&!e.closest('svg'));
 return {court:r(q('#out-svg')),note:n.hidden?null:{...r(n),x:n.textContent,f:parseFloat(getComputedStyle(n).fontSize),cut:n.scrollHeight>n.clientHeight+1||n.scrollWidth>n.clientWidth+1},
  tk:Object.fromEntries([...document.querySelectorAll('#out-l [data-tk]')].map(e=>[e.dataset.tk,e.getAttribute('transform')])),ln:document.querySelectorAll('#out-l [data-ln]').length,
  lines:q('#out-l').innerHTML.length,edit:document.querySelectorAll('#out .rh,#out .hd,#out .on,#out .snapr,#out button:not([id^=out-])').length,btn:[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).length,
  other:vis.length,W:innerWidth,H:innerHeight,vb:q('#out-svg').getAttribute('viewBox'),sx:document.documentElement.scrollWidth>innerWidth,sy:document.documentElement.scrollHeight>innerHeight}});
const until=async(f,ms=4000)=>{const t=Date.now();for(;;){const v=await f().catch(()=>false);if(v||Date.now()-t>ms)return v;await W(50)}};

async function open(br,url,opt={},board=BOARD){
 const ctx=await br.newContext({viewport:{width:1366,height:860},...opt}),p=await ctx.newPage(),errs=[];
 ctx.on('page',x=>x.on('pageerror',e=>errs.push('output: '+e.message)));p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url+'#tafel');await p.evaluate(b=>{localStorage.setItem('courtplan.board',JSON.stringify(b))},board);await p.reload();await p.waitForSelector('#board [data-tk]',{timeout:8000});await W(300);
 return {ctx,p,errs};
}
const present=async p=>{const [o]=await Promise.all([p.waitForEvent('popup'),p.click('#pr-open')]);await o.waitForSelector('#out-l [data-tk]');await W(350);return o};
const at=(p,x,y)=>p.evaluate(([x,y])=>{const b=document.querySelector('#board'),m=b.getScreenCTM();return [m.a*x+m.e,m.d*y+m.f]},[x,y]);

async function work(br,url){
 const {ctx,p,errs}=await open(br,url);
 ok(await p.isVisible('#pr-open')&&!await p.isVisible('#prbar'),'board: „Präsentieren“ is there, the bar is not');
 const o=await present(p);let s=await see(o);
 ok(Object.keys(s.tk).length===4&&s.ln===2,'output: figures and lines are there');
 ok(s.other===0&&s.btn===0&&!s.sx&&!s.sy,'output: nothing but the court and the note, no button, no scrolling '+JSON.stringify([s.other,s.btn]));
 ok(s.note&&s.note.x===F0.note,'output: the note of the step');
 ok(await p.isVisible('#prbar')&&await p.getAttribute('#pr-open','aria-pressed')==='true','board: the bar shows that it presents');
 if(SHOTS){await p.screenshot({path:SHOTS+'/meins.png'});await o.screenshot({path:SHOTS+'/ausgabe.png'})}
 // selecting shows handles on the board only
 let [x,y]=await at(p,75,80);await p.mouse.click(x,y);await W(200);s=await see(o);
 ok(await p.isVisible('#selbox')&&s.edit===0,'output: no selection, no handles');
 // dragging is seen before it ends
 await p.mouse.move(x,y);await p.mouse.down();const [x2,y2]=await at(p,100,110);await p.mouse.move((x+x2)/2,(y+y2)/2,{steps:3});await p.mouse.move(x2,y2,{steps:3});
 const was=s.tk.d1;ok(await until(async()=>(await see(o)).tk.d1!==was),'output: a figure moves while it is dragged');ok((await see(o)).edit===0,'output: no handles while dragging');await p.mouse.up();await W(150);
 await p.keyboard.press('Control+z');ok(await until(async()=>(await see(o)).tk.d1===was),'output: undo arrives');
 // drawing is seen before it ends
 const size=(await see(o)).lines;await p.keyboard.press('f');[x,y]=await at(p,20,110);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+60,y+10,{steps:4});await p.mouse.move(x+90,y-10,{steps:4});
 const mid=await until(async()=>{const n=await see(o);return n.lines>size+20&&n});ok(mid&&await p.evaluate(()=>!!document.querySelector('#board').dataset.tool),'output: a line shows while it is drawn');
 await p.mouse.up();ok(await until(async()=>(await see(o)).ln===3),'output: the finished line stays');await p.keyboard.press('Control+z');await p.keyboard.press('Escape');
 // the note while typing
 await p.evaluate(()=>{const n=document.querySelector('#f-note');n.closest('details')&&(n.closest('details').open=true)});
 await p.fill('#f-note','Neue Notiz');ok(await until(async()=>{const n=(await see(o)).note;return n&&n.x==='Neue Notiz'}),'output: the note follows the typing');
 // notes off: the court gets the room
 const w0=(await see(o)).court;await p.click('#pr-notes');ok(await until(async()=>!(await see(o)).note),'notes off: gone');await W(400);const w1=(await see(o)).court;
 ok(w1.w>=w0.w-1&&Math.abs((w1.l+w1.r)/2-(await see(o)).W/2)<2,'notes off: the court is in the middle and no smaller');await p.click('#pr-notes');await until(async()=>!!(await see(o)).note);
 // frozen picture
 await p.click('#pr-hold');await p.fill('#f-note','Geheim');await W(300);ok((await see(o)).note.x==='Neue Notiz','still picture: changes stay here');
 await o.reload();await o.waitForSelector('#out-l [data-tk]');ok((await see(o)).note.x==='Neue Notiz','still picture: also after the output was reloaded');
 await p.click('#pr-hold');ok(await until(async()=>(await see(o)).note.x==='Geheim'),'still picture over: the change arrives');
 // steps and playing: the court keeps its place though the second step has no note
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('ArrowRight');ok(await until(async()=>!(await see(o)).note),'next step: no note');await p.keyboard.press('ArrowLeft');await until(async()=>!!(await see(o)).note);await W(500);
 await o.evaluate(()=>{window.S=[];const l=document.querySelector('#out-l'),c=document.querySelector('#out-svg');new MutationObserver(()=>{const t=l.querySelector('[data-tk=o1]');S.push([t&&t.getAttribute('transform'),Math.round(c.clientWidth),l.querySelectorAll('.obs').length])}).observe(l,{childList:true})});
 await p.click('#f-play');await W(200);await p.waitForFunction(()=>document.querySelector('#f-play').dataset.pp==='play',null,{timeout:15000});await W(200);
 const S=await o.evaluate(()=>S),run=S.slice(0,-1);
 ok(new Set(S.map(a=>a[0])).size>12,'playing: the run is seen moving ('+new Set(S.map(a=>a[0])).size+' places)');ok(new Set(run.map(a=>a[1])).size===1,'playing: the court keeps its size');ok(run.every(a=>!a[2]),'playing: no order numbers');
 // what is not the board never shows
 const before=await see(o);await p.click('.nav a[href="#bibliothek"]');await W(300);ok(JSON.stringify((await see(o)).tk)===JSON.stringify(before.tk)&&!await p.isVisible('#pr-open')&&await p.isVisible('#prbar'),'library: the last picture stays, „Beenden“ stays within reach');
 await p.evaluate(()=>{location.hash='video'});await W(400);ok(JSON.stringify((await see(o)).tk)===JSON.stringify(before.tk),'video: the last picture stays');
 await p.evaluate(()=>{location.hash='tafel'});await W(300);
 // both windows share the storage: the output writes nothing, whatever happens in it
 const store=()=>o.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await W(500);const s0=await store();
 await o.keyboard.press('Control+z');await o.keyboard.press('Shift+F');await o.keyboard.press('Delete');await o.evaluate(()=>{location.hash='bibliothek'});await o.setViewportSize({width:900,height:700});await W(500);
 ok(await store()===s0&&(await see(o)).other===0,'output: keys, address and size change nothing and write nothing');
 const w=await ctx.newPage();await w.goto(url+'?ausgabe=zzz');await W(500);const ws=await w.evaluate(()=>{localStorage.clear();document.dispatchEvent(new Event('visibilitychange'));return 1});await w.close();
 ok(ws===1,'an output without a board opens');await p.reload();
 ok(await until(()=>p.isVisible('#prbar')),'the board was reloaded: it finds its output again');
 // foreign and broken messages
 const bad=await o.evaluate(async()=>{const c=new BroadcastChannel('courtplan-ausgabe-'+new URLSearchParams(location.search).get('ausgabe'));window.X=0;
  for(const m of [null,1,'x',{},{v:1,t:'s'},{v:1,t:'s',f:{tokens:'x',lines:7},all:{},cur:{},hud:[]},{v:1,t:'s',cur:0,f:{tokens:[{id:'"><img src=x onerror=X=1>',t:'o',n:'<img src=x onerror=X=1>',x:'a',y:null}],lines:[{k:'zz',pts:[[1],[2]]}],note:'<img src=x onerror=X=1>'},all:['<b>'],hud:{v:1,theme:'x"',board:{tokenScale:'9;x'}}},{v:1,t:'p',cur:0,pos:{a:'x',b:[NaN,1]},alpha:{a:'x'}},{v:1,t:'p',cur:0,pos:null},{v:2,t:'end'}])c.postMessage(m);
  await new Promise(r=>setTimeout(r,500));return {x:window.X,img:document.querySelectorAll('#out img').length,nan:/NaN|undefined/.test(document.querySelector('#out-l').innerHTML)}});
 ok(!bad.x&&!bad.img&&!bad.nan,'output: foreign and broken messages do nothing '+JSON.stringify(bad));
 await p.evaluate(()=>{document.querySelector('#f-add').click()});ok(await until(async()=>Object.keys((await see(o)).tk).length===4||Object.keys((await see(o)).tk).length>1),'output: afterwards it follows again');
 // full screen with a click over here
 await p.click('#pr-end');ok(await until(async()=>o.isClosed())&&!await p.isVisible('#prbar'),'„Beenden“ closes the output');
 // closed by hand
 const o2=await present(p);await o2.close();ok(await until(()=>p.evaluate(()=>document.querySelector('#prbar').hidden),5000),'the output was closed by hand: the board notices');
 const o3=await present(p);ok((await see(o3)).tk&&!o3.isClosed(),'presenting again works');
 const n=ctx.pages().length;await p.click('#pr-open');await W(300);ok(ctx.pages().length===n,'a second click opens no second output');
 await p.click('#pr-end');ok(!errs.length,'no page errors '+errs.join(' | '));await ctx.close();
}
// the picture drawn for a video is not the team's business
async function cover(br,url){
 const {ctx,p,errs}=await open(br,url);const o=await present(p),a=JSON.stringify((await see(o)).tk);
 const did=await p.evaluate(()=>{location.hash='bibliothek';return new Promise(r=>setTimeout(()=>{const b=document.querySelector('#lib-vid');r(!!b&&(b.click(),true))},400))});
 if(did){await W(300);const d=await p.$('#vf-draw');if(d){await d.click();await W(500);const [x,y]=await at(p,75,60);await p.keyboard.press('1');await p.mouse.click(x,y);await W(300);
  ok(await p.evaluate(()=>'cv' in document.documentElement.dataset)&&JSON.stringify((await see(o)).tk)===a,'cover picture of a video: the output keeps the board')}else ok(false,'cover picture: no draw button')}
 else ok(false,'cover picture: no way to a new video');
 ok(!errs.length,'cover: no page errors '+errs.join(' | '));await ctx.close();
}
// every size: nothing cut, the court as large as it can be
async function sizes(br,url){
 for(const [court,note,name] of [['half','','ohne'],['half','Kurz und klar.','kurz'],['half',LONG,'lang'],['full','','ganz-ohne'],['full',LONG,'ganz-lang'],['half','Zeile\n'.repeat(165),'viele Zeilen']]){
  const dark=name==='lang'||name==='ganz-ohne',{ctx,p,errs}=await open(br,url,{colorScheme:dark?'dark':'light'},{court,frames:[{...F0,note}],cur:0}),o=await present(p),r=court==='half'?166/156:296/166;
  for(const [w,h] of [[1920,1080],[3840,2160],[1024,768],[1080,1920]]){
   await o.setViewportSize({width:w,height:h});await W(450);const s=await see(o),c=s.court,n=s.note,t=`${name} ${w}x${h}: `,min=Math.min(w,h);
   const inn=b=>b.l>=-1&&b.t>=-1&&b.r<=w+1&&b.b<=h+1,full=Math.min(w-16,(h-16)*r);
   ok(inn(c)&&Math.abs(c.w/c.h-r)<.01&&!s.sx&&!s.sy,t+'the whole court, not distorted');
   if(!n)ok(c.w>=full-2,t+`the court fills the screen (${Math.round(c.w)} of ${Math.round(full)})`);
   else{const apart=w>=h?n.l>=c.r-1:n.t>=c.b-1;ok(inn(n)&&!n.cut&&apart,t+'the note is whole and beside or under the court');
    ok(n.f>=min*.0253,t+`large enough to read (${n.f.toFixed(0)} px)`);
    ok(c.w>=full*(name==='kurz'?.74:.49),t+`the court stays large (${Math.round(100*c.w/full)} %)`)}
   if(SHOTS&&w!==3840)await o.screenshot({path:`${SHOTS}/${name}-${w}.png`});
  }
  ok(!errs.length,name+': no page errors '+errs.join(' | '));await ctx.close();
 }
}
// the look of the board goes along; a blocked window; a device that has no second window
async function rest(br,url){
 {const {ctx,p,errs}=await open(br,url);await p.evaluate(()=>{localStorage.setItem('courtplan.hud',JSON.stringify({v:1,theme:'dark',contrast:true,board:{tokenScale:1.2,numbers:'always',court:'glas',mine:[]}}))});await p.reload();await p.waitForSelector('#board [data-tk]',{timeout:8000});const o=await present(p);
  const l=await o.evaluate(()=>{const d=document.documentElement;return [d.dataset.theme,d.dataset.contrast,d.style.getPropertyValue('--tok')].join()});ok(l==='dark,high,1.2','look: dark, contrast and size of the figures go along ('+l+')');
  await p.setViewportSize({width:900,height:700});await W(300);ok(await p.evaluate(()=>{const t=document.querySelector('.top');return t.scrollWidth<=t.clientWidth&&[...document.querySelectorAll('#prbar .btn:not([hidden])')].every(b=>b.getBoundingClientRect().right<=innerWidth)}),'small window: the bar fits');
  ok(!errs.length,'look: no page errors '+errs.join(' | '));await ctx.close()}
 {const {ctx,p,errs}=await open(br,url);await p.evaluate(()=>{window.open=()=>null});await p.click('#pr-open');await W(300);
  ok(/blockiert/.test(await p.textContent('#toast'))&&!await p.isVisible('#prbar'),'blocked window: it says so');await p.click('#toast .tb');await W(400);ok(await p.isVisible('#out-svg'),'blocked window: shown here instead');ok(!errs.length,'blocked: no page errors '+errs.join(' | '));await ctx.close()}
 for(const [name,w,h] of [['phone',390,844],['phone on its side',844,390],['small phone',360,640]]){const {ctx,p,errs}=await open(br,url,{viewport:{width:w,height:h},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'});
  const row=await p.evaluate(()=>{const b=document.querySelector('.brand').getBoundingClientRect();return [...document.querySelectorAll('.hr .btn:not([hidden])')].filter(x=>x.getClientRects().length).every(x=>{const r=x.getBoundingClientRect();return r.top<b.bottom&&r.bottom>b.top&&r.width>=44&&r.height>=44&&r.right<=innerWidth})});ok(row,name+': the header keeps its one row');
  await p.tap('#pr-open');await W(500);let s=await see(p);ok(ctx.pages().length===1&&s.court.w>100&&s.note&&!s.note.cut,name+': court and note on this device');
  if(SHOTS)await p.screenshot({path:`${SHOTS}/${name.replace(/ /g,'-')}.png`});
  const sw=(a,b)=>p.evaluate(([a,b])=>{const o=document.querySelector('#out'),f=(t,x)=>o.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:200,bubbles:true}));f('pointerdown',a);f('pointerup',b)},[a,b]);
  await sw(300,100);await W(400);ok(!(await see(p)).note&&/2 \/ 2/.test(await p.textContent('#out-n')),name+': swiping goes to the next step');await sw(100,300);await W(400);ok(!!(await see(p)).note,name+': and back');
  const t=await p.$$eval('#out-ctl .btn',a=>a.filter(b=>b.getClientRects().length).every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth}));ok(t,name+': buttons large enough');
  await p.tap('#out-end');await W(300);ok(!await p.isVisible('#out')&&await p.isVisible('#board')&&!await p.evaluate(()=>document.querySelector('body>main').inert),name+': „Beenden“ leads back to the board');
  ok(!errs.length,name+': no page errors '+errs.join(' | '));await ctx.close()}
 {const {ctx,p}=await open(br,url.replace('dist/',''));ok(!await p.isVisible('#pr-open'),'in Claude: no button, a second window cannot open there');await ctx.close()}
}
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),url=srv.url+'dist/index.html';
 const run=(n,f)=>f(br,url).catch(e=>ok(false,n+': '+(e&&e.stack||e)));
 try{await Promise.all([run('work',work),run('cover',cover),run('rest',rest)]);await run('sizes',sizes)}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL PRESENTATION CHECKS PASSED');process.exit(fails?1:0);
})();
