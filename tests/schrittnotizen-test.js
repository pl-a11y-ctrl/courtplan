// node tests/schrittnotizen-test.js – notes for a step on the board: typing, changing the step, undo, a new step starts
// without one, saving, the library, the timer view, export and import (also with strange content), computer and phone.
// Runs against index.html; build first with ./build.sh. Ends with ALL STEP NOTE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),fs=require('fs'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// the page as built, with the state of the board readable from the test
const open=(p,url)=>p.route('**/index.html',async r=>{const a=await r.fetch(),b=await a.text(),k='const fr=()=>B.frames[B.cur];';if(b.split(k).length!==2)throw new Error('board state not found');
 await r.fulfill({response:a,body:b.replace(k,()=>k+"window.fr=fr;for(const [n,g] of Object.entries({B:()=>B,S:()=>S,curPlan:()=>curPlan,planById:()=>planById,isVid:()=>isVid}))Object.defineProperty(window,n,{get:g});")})}).then(()=>p.goto(url));
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch());
 await Promise.all([['computer',{viewport:{width:1366,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]].map(async([name,opts])=>{
  const T=(c,m)=>ok(c,name+': '+m);try{
  const ctx=await br.newContext({...opts,acceptDownloads:true}),p=await ctx.newPage(),errs=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('dialog');d.dismiss()});
  const board=async()=>{await p.waitForTimeout(400);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')))},note=()=>p.inputValue('#f-note'),
   dots=()=>p.$$eval('.fth[data-fi]',e=>e.map(x=>getComputedStyle(x,'::after').content!=='none'&&/mit Notiz/.test(x.getAttribute('aria-label'))?1:0).join(''));
  await open(p,srv.url+'index.html#tafel');await p.waitForTimeout(500);
  await p.evaluate(()=>{newBoard();mutate(()=>{fr().tokens.push({id:'o1',t:'o',n:'1',x:75,y:90})})});
  T(await p.$$eval('#f-carry,[data-sec=folgeschritte]',e=>e.length)===0,'the setting for later steps is gone');
  await p.locator('#f-note').scrollIntoViewIfNeeded();T(await p.isVisible('#f-note')&&/Schritt 1/.test(await p.textContent('#n-l')),'the field stands in the side panel');
  await p.click('#f-note');await p.keyboard.type('Tief stehen');await p.keyboard.press('Enter');await p.keyboard.type('Ball sehen');
  T((await board()).frames[0].note==='Tief stehen\nBall sehen'&&await dots()==='1','typed and kept in the draft, a dot on the step');
  T(await p.evaluate(()=>fr().tokens.length)===1,'letters in the field are no tool keys');
  await p.click('#b-undo');T(await note()===''&&await dots()==='0'&&await p.evaluate(()=>fr().tokens.length)===1,'undo takes back the typing in one go, and nothing else');
  await p.click('#b-redo');T(await note()==='Tief stehen\nBall sehen','redo');
  // something else in between: two things to undo
  await p.evaluate(()=>mutate(()=>{fr().tokens[0].x=60}));await p.click('#f-note');await p.keyboard.press('Control+End');await p.keyboard.type('!');
  await p.click('#b-undo');T(await note()==='Tief stehen\nBall sehen'&&await p.evaluate(()=>fr().tokens[0].x)===60,'undo of the second typing leaves the move');
  await p.click('#f-add');await p.waitForTimeout(200);T(await note()===''&&/Schritt 2/.test(await p.textContent('#n-l'))&&await dots()==='10','a new step starts without a note');
  await p.fill('#f-note','Endposition halten');await p.click('#f-prev');T(await note()==='Tief stehen\nBall sehen','each step has its own');
  await p.click('#f-note');await p.keyboard.press('Control+End');await p.keyboard.type('?');await p.click('#f-next');T(await note()==='Endposition halten'&&await dots()==='11','changing the step');
  await p.fill('#f-note','   ');T(!('note' in (await board()).frames[1])&&await dots()==='10','only blanks are no note');await p.fill('#f-note','Endposition halten');
  // the note says where the figures are left: no nudge goes on to later steps any more
  await p.evaluate(()=>localStorage.setItem('courtplan.carry','true'));await board();await p.reload();await p.waitForTimeout(500);
  T(await note()==='Endposition halten','still there after a reload, also with the old setting stored');
  // save, library
  await p.evaluate(()=>{B.meta.title='Notizübung';saveItem(false)});await p.waitForTimeout(300);await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(400);
  await p.locator('#lib-grid .card',{hasText:'Notizübung'}).click();const m=()=>p.textContent('#m-note');
  T(await m()==='Tief stehen\nBall sehen?','library: the note under the drawing');await p.click('#m-next');T(await m()==='Endposition halten','library: it goes along with the step');
  T(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'library: nothing sticks out');await p.keyboard.press('Escape');
  await p.evaluate(L=>L.forEach(o=>put('items',o)),require('./uebungen')());await p.evaluate(()=>openItem('t-horns'));T(await p.$$eval('#m-note',e=>e.length)===0,'library: no empty field without notes');await p.keyboard.press('Escape');
  // the timer view
  await p.evaluate(()=>{location.hash='training'});await p.waitForTimeout(300);await p.evaluate(()=>{newPlan();addToPlan(planById(curPlan),S.items.find(i=>i.title==='Notizübung'));startLive()});await p.waitForTimeout(400);
  T(await p.isVisible('#l-snote')&&await p.textContent('#l-snote')==='Tief stehen\nBall sehen?','timer view: the note of the first step');
  for(let i=0;i<4&&await p.isEnabled('#l-dnext');i++)await p.click('#l-dnext');
  T(await p.textContent('#l-snote')==='Endposition halten','timer view: the last step is shown for its note, though nothing moves in it');
  await p.evaluate(()=>closeLive());
  // export and import
  const J=await p.evaluate(()=>expData({items:[S.items.find(i=>i.title==='Notizübung').id]}));const t=typeof J==='string'?JSON.parse(J):J,F=t.items[0];
  T(F.diagram.frames[1].note==='Endposition halten','export: the notes are in the file');
  const odd=JSON.parse(JSON.stringify(F));odd.id='odd';odd.title='Fremd';odd.diagram.frames[0].note='<img src=x onerror=alert(1)>'+'x'.repeat(3000);odd.diagram.frames[1].note={a:1};t.items.push(odd);
  const c2=await br.newContext(opts),q=await c2.newPage();q.setDefaultTimeout(8000);q.on('pageerror',e=>errs.push(e.message));q.on('dialog',d=>{errs.push('dialog');d.dismiss()});
  await open(q,srv.url+'index.html#bibliothek');await q.waitForTimeout(500);await q.setInputFiles('#imp-file',{name:'a.courtplan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(t))});await q.waitForTimeout(300);await q.click('#io-ok');await q.waitForTimeout(500);
  const L=await q.evaluate(()=>S.items.map(i=>({t:i.title,n:i.diagram.frames.map(f=>f.note)}))),g=x=>L.find(i=>i.t===x).n;
  T(g('Notizübung')[1]==='Endposition halten','import: the notes are back');T(g('Fremd')[0].length===1000&&g('Fremd')[1]===undefined,'import: too long is cut, what is no text is dropped');
  await q.locator('#lib-grid .card',{hasText:'Fremd'}).click();T(await q.$$eval('#m-note img',e=>e.length)===0&&/^<img/.test(await q.textContent('#m-note')),'import: strange content stays text');await c2.close();
  T(!errs.length,'no errors '+errs.join(' | '));await ctx.close();
  }catch(e){T(false,e.message.split('\n').slice(0,3).join(' '))}}));
 await br.close();srv.close();console.log(fails?fails+' FAILED':'ALL STEP NOTE CHECKS PASSED');process.exit(fails?1:0);
})();
