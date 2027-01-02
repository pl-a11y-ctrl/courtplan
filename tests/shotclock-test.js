// node tests/shotclock-test.js – the shot clock on the board: place it with the tool or the key C, seconds typed or chosen,
// limits, undo, kept after a reload, counts down while playing, 0 lights the frame, old and broken values, not on a video.
// Build first: sh build.sh. Ends with ALL SHOT CLOCK CHECKS PASSED, or exit 1. SHOTS=DIR writes pictures.
const {chromium}=require('playwright'),serve=require('./serve'),introSeen=require('./intro-seen'),fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// the number the lit bars show, read back from the picture
const SEG=/const SEG7=[\s\S]*?\nconst SEG7ON=.*\n/.exec(fs.readFileSync(path.join(__dirname,'../src/a1.js'),'utf8'))[0];
const READ=`{${SEG} const ON='0123456789'.split('').map(d=>[...SEG7ON[d]].map(i=>SEG7['abcdefg'.indexOf(i)]).join(''));
 window.__read=g=>[...g.querySelectorAll('.sl')].map(p=>ON.indexOf(p.getAttribute('d'))).join('')}`;
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),OUT=process.env.SHOTS;
 for(const [name,page,o] of [['app','dist/index.html',{viewport:{width:1366,height:860}}],['claude','index.html',{viewport:{width:1366,height:860},colorScheme:'dark'}],['phone','dist/index.html',{viewport:{width:375,height:667},hasTouch:true,isMobile:true}]]){
  const c=await br.newContext(o),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await c.addInitScript(READ);
  const T=m=>name+': '+m,W=ms=>p.waitForTimeout(ms),saved=async()=>{await W(450);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')))};
  const show=()=>p.evaluate(()=>{const g=document.querySelector('#layer .tk.s');return g?__read(g):null});
  const at=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#board'),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(s.getScreenCTM());return [r.x,r.y]},[x,y]);
  const board=(n1,n2,extra={})=>({court:'half',cur:0,frames:[{tokens:[{id:'o1',t:'o',n:'1',x:75,y:100},{id:'s',t:'s',n:n1,x:20,y:20}],lines:[{id:'l1',k:'move',from:'o1',pts:[[75,100],[75,60]],order:1}]},{tokens:[{id:'o1',t:'o',n:'1',x:75,y:60},{id:'s',t:'s',n:n2,x:20,y:20}],lines:[]}],...extra});
  const load=async b=>{await p.evaluate(b=>localStorage.setItem('courtplan.board',JSON.stringify(b)),b);await p.reload();await W(900)};
  await p.goto(srv.url+page+'#tafel');await W(500);await load({court:'half',cur:0,frames:[{tokens:[],lines:[]}]});
  // place
  if(name==='phone'){if(!await p.locator('#tools [data-tool=s]').count())await p.tap('#tools .more');await p.locator('[data-tool=s]').last().tap();await p.touchscreen.tap(...await at(40,30))}
  else{await p.keyboard.press('c');ok(await p.$eval('#board',e=>e.dataset.tool)==='s',T('the key C chooses the tool'));await p.mouse.click(...await at(40,30))}
  await W(200);ok(await show()==='24',T('a new clock shows 24'));
  let b=await saved();ok(b.frames[0].tokens.length===1&&b.frames[0].tokens[0].t==='s'&&b.frames[0].tokens[0].n===24,T('it is kept in the board'));
  ok(await p.evaluate(()=>/Shotclock/.test(document.querySelector('#legbody').textContent)),T('it is in the legend'));
  if(name!=='phone'){
   // seconds
   await p.click('#selbody [data-sec="14"]');ok(await show()==='14'&&await p.$eval('#selbody [data-sec="14"]',e=>e.getAttribute('aria-pressed')==='true'&&document.activeElement===e),T('the button 14 sets it and keeps the focus'));
   await p.fill('#s-sec','7');ok(await show()==='7',T('typed: 7'));await p.fill('#s-sec','99');await p.press('#s-sec','Tab');ok(await show()==='24'&&await p.inputValue('#s-sec')==='24',T('99 becomes 24'));
   await p.fill('#s-sec','x');await p.press('#s-sec','Tab');ok(await p.inputValue('#s-sec')==='24',T('letters change nothing'));
   // dragged
   await load(board(24,18));await p.keyboard.press('v');const a=await at(20,20),z=await at(45,40);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...z,{steps:5});await p.mouse.up();
   const t=(await saved()).frames[0].tokens.find(t=>t.id==='s');ok(Math.hypot(t.x-45,t.y-40)<2&&t.n===24,T('dragged to another place'));
   await p.click('#selbody [data-sec="8"]');await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(150);ok(await show()==='24',T('undo brings the seconds back'));
   await p.mouse.click(...z);await p.keyboard.press('Delete');await W(150);ok(await show()===null&&await p.evaluate(()=>/Shotclock entfernt/.test(document.body.textContent)),T('removed, with „Rückgängig“'));
  }
  // playing
  await load(board(24,18));ok(await show()==='24',T('kept after a reload'));
  await p.evaluate(()=>{window.__seen=[];new MutationObserver(()=>{const g=document.querySelector('#layer .tk.s'),v=g&&__read(g);if(v&&__seen[__seen.length-1]!==v)__seen.push(v)}).observe(document.querySelector('#layer'),{childList:true,subtree:true});document.querySelector('#f-play').click()});
  await p.waitForFunction(()=>__seen[__seen.length-1]==='18',null,{timeout:9000}).catch(()=>{});
  const seen=await p.evaluate(()=>__seen);ok(seen.filter((v,i)=>!i||v!==seen[i-1]).join()==='24,23,22,21,20,19,18',T('counts down while playing: '+seen));
  ok(await p.evaluate(()=>[...document.querySelectorAll('.fth')].slice(0,2).map(f=>__read(f.querySelector('.tk.s'))).join())==='24,18',T('the pictures of the steps show their own time'));
  await load(board(8,24));await p.evaluate(()=>{window.__seen=[];new MutationObserver(()=>{const v=__read(document.querySelector('#layer .tk.s'));if(__seen[__seen.length-1]!==v)__seen.push(v)}).observe(document.querySelector('#layer'),{childList:true,subtree:true});document.querySelector('#f-play').click()});
  await p.waitForFunction(()=>__seen[__seen.length-1]==='24',null,{timeout:9000}).catch(()=>{});ok((await p.evaluate(()=>__seen.join()))==='8,24',T('a reset jumps, it does not count up'));
  // 0, and what a broken file could bring
  await load(board(0,0));ok(await show()==='0'&&await p.$eval('#layer .tk.s .tki',e=>e.classList.contains('zero')),T('0 lights the frame'));
  await load(board('<img src=x onerror=alert(1)>',null));ok(await show()==='24'&&!await p.$('#layer img'),T('a broken value becomes 24'));
  await load(board(-5,1e9));ok(await show()==='0',T('below 0 becomes 0'));
  ok(await p.evaluate(()=>!document.querySelector('#vtools [data-tool=s]')),T('no such tool in the video area'));
  if(OUT){await load(board(14,8));if(name!=='phone')await p.mouse.click(...await at(20,20));await W(400);await p.screenshot({path:path.join(OUT,'shotclock-'+name+'.png')})}
  ok(!errs.length,T('no errors '+errs.join(' | ')));await c.close()}
 await br.close();srv.close();console.log(fails?fails+' SHOT CLOCK CHECKS FAILED':'ALL SHOT CLOCK CHECKS PASSED');process.exit(fails?1:0);
})();
