// node tests/schritte-test.js – steps on the board: duplicate and move, from the menu beside the strip (also with the
// keyboard) and by dragging in the strip (mouse at once, finger after a short hold); undo; a tap still only chooses a step.
// Build first with ./build.sh. Ends with ALL STEP CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// the page as built, with the state of the board readable from the test
const open=(p,url)=>p.route('**/index.html',async r=>{const a=await r.fetch(),b=await a.text(),k='const fr=()=>B.frames[B.cur];';if(b.split(k).length!==2)throw new Error('board state not found');
 await r.fulfill({response:a,body:b.replace(k,()=>k+"window.fr=fr;for(const [n,g] of Object.entries({B:()=>B,S:()=>S,curPlan:()=>curPlan,libSamples:()=>libSamples,isVid:()=>isVid}))Object.defineProperty(window,n,{get:g});")})}).then(()=>p.goto(url));
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch());
 await Promise.all([['computer',{viewport:{width:1366,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],['calm',{viewport:{width:1366,height:860},reducedMotion:'reduce'}]].map(async([name,opts])=>{
  const T=(c,m)=>ok(c,name+': '+m);try{
  const ctx=await br.newContext(opts),p=await ctx.newPage(),errs=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
  // the notes name the steps, so the order can be read
  const ord=()=>p.evaluate(()=>B.frames.map(f=>f.note||'-').join('')+B.cur),menu=async k=>{await p.click('#f-more');await p.click(`#tmore [data-step=${k}]`)};
  await open(p,srv.url+'index.html#tafel');await p.waitForTimeout(500);
  await p.evaluate(()=>{newBoard();mutate(()=>{const t=x=>[{id:'o1',t:'o',n:'1',x,y:90}];B.frames=[...'ABCD'].map((n,i)=>({tokens:t(30+i*20),lines:i?[]:[{id:'l1',k:'move',pts:[[30,90],[50,60]],from:'o1',order:1}],note:n}));B.cur=0})});
  T(await ord()==='ABCD0','four steps');
  T(await p.evaluate(()=>{const t=s=>Math.round(document.querySelector(s).getBoundingClientRect().top),d=document.querySelector('#f-del'),r=document.querySelector('#f-more').getBoundingClientRect();return t('#f-prev')===t('#f-more')&&(!d.offsetWidth||t('#f-more')===t('#f-del'))&&r.right<=innerWidth}),'the controls stand in one row');
  await p.click('#f-more');T(await p.isVisible('#tmore')&&await p.isDisabled('#tmore [data-step=left]')&&await p.isEnabled('#tmore [data-step=right]'),'menu: the first step cannot go further to the front');
  T(await p.evaluate(()=>{const r=document.querySelector('#tmore').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}),'menu: fits the screen');
  await p.click('#f-more');T(!await p.isVisible('#tmore'),'menu: a second tap closes it');
  await menu('dup');T(await ord()==='AABCD1','duplicate: a copy right behind, and it is shown');
  T(await p.evaluate(()=>JSON.stringify(B.frames[0])===JSON.stringify(B.frames[1])&&B.frames[0]!==B.frames[1]&&B.frames[1].lines.length===1),'duplicate: with figures, lines and note');
  await p.evaluate(()=>mutate(()=>{fr().tokens[0].x=99}));T(await p.evaluate(()=>B.frames[0].tokens[0].x)===30,'duplicate: a change in the copy leaves the first one alone');
  await p.click('#b-undo');await p.click('#b-undo');T(await ord()==='ABCD0','undo takes the copy away');
  await menu('right');T(await ord()==='BACD1','move: one place to the back, it stays the shown one');await menu('right');await menu('left');T(await ord()==='BACD1','move: back and forth');
  await p.click('#b-undo');await p.click('#b-undo');await p.click('#b-undo');T(await ord()==='ABCD0','undo: the old order');
  await menu('del');T(await ord()==='BCD0','menu: delete');await p.click('#b-undo');T(await ord()==='ABCD0','undo brings it back');
  await p.focus('#f-more');await p.keyboard.press('Enter');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
  T(await ord()==='BACD1'&&await p.evaluate(()=>document.activeElement.id)==='f-more','keyboard: moved from the menu, the focus is back on the button');await p.click('#b-undo');
  // dragging
  const at=async i=>{const r=await p.locator(`.fth[data-fi="${i}"]`).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
  await p.locator('#fstrip').scrollIntoViewIfNeeded();await p.evaluate(()=>{document.querySelector('#fstrip').scrollLeft=0});
  if(name==='phone'){
   const cdp=await ctx.newCDPSession(p),t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
   let a=await at(0),b=await at(2);await t('touchStart',...a);await p.waitForTimeout(450);for(let i=1;i<=8;i++){await t('touchMove',a[0]+(b[0]+8-a[0])*i/8,a[1]);await p.waitForTimeout(25)}await p.waitForTimeout(120);await t('touchEnd');await p.waitForTimeout(400);
   T(await ord()==='BCAD2','finger: held and dragged to the third place');await p.click('#b-undo');
   await p.evaluate(()=>{document.querySelector('#fstrip').scrollLeft=0});a=await at(2);await t('touchStart',...a);for(let i=1;i<=8;i++){await t('touchMove',a[0]-i*18,a[1]);await p.waitForTimeout(16)}await t('touchEnd');await p.waitForTimeout(500);
   T(await ord()==='ABCD0'&&await p.$eval('#fstrip',e=>e.scrollLeft)>20,'finger: a quick swipe scrolls and moves nothing');
   await p.evaluate(()=>{document.querySelector('#fstrip').scrollLeft=0});await p.waitForTimeout(100);await p.tap('.fth[data-fi="1"]');T(await ord()==='ABCD1','finger: a tap only chooses the step');
  }else{
   const a=await at(0),b=await at(2);await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(a[0]+(b[0]+8-a[0])*i/8,a[1]);await p.waitForTimeout(20)}await p.waitForTimeout(60);
   T(await p.$$eval('.fth[data-fi]',e=>e.filter(x=>/translateX\(-/.test(x.style.transform)).length)===2,'mouse: the others make room');await p.mouse.up();await p.waitForTimeout(400);
   T(await ord()==='BCAD2','mouse: dragged to the third place');T(await p.$$eval('.fth',e=>e.every(x=>!x.style.transform&&!x.classList.contains('drag'))),'mouse: nothing is left over');
   await p.click('#b-undo');await p.click('.fth[data-fi="3"]');T(await ord()==='ABCD3','mouse: a click only chooses the step');
   const c=await at(3);await p.mouse.move(...c);await p.mouse.down();await p.mouse.move(c[0]-10,c[1]);await p.waitForTimeout(60);await p.mouse.up();await p.waitForTimeout(150);T(await ord()==='ABCD3','mouse: a small move changes nothing');
  }
  await p.waitForTimeout(400);const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')).frames.map(f=>f.note).join(''));T(s==='ABCD','the draft keeps the order');
  T(!errs.length,'no errors '+errs.join(' | '));await ctx.close();
  }catch(e){T(false,e.message.split('\n').slice(0,3).join(' '))}}));
 await br.close();srv.close();console.log(fails?fails+' FAILED':'ALL STEP CHECKS PASSED');process.exit(fails?1:0);
})();
