// node tests/vorschaubild-test.js – the picture of a video drawn on the board: from the video form to the board and back,
// for a link and for a file that is not saved yet; change, cancel, the back button, remove; the person's own draft on the
// board stays; light and dark; export and import. Runs against dist/index.html, computer and phone; build first with ./build.sh.
const {chromium}=require('playwright'),fs=require('fs'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const items=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('courtplan');r.onsuccess=()=>{const q=r.result.transaction('items').objectStore('items').getAll();q.onsuccess=()=>{r.result.close();res(q.result)}}}));
async function video(br){const p=await br.newPage();const b=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d'),rec=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'}),parts=[];
  rec.ondataavailable=e=>parts.push(e.data);rec.start();for(let i=0;i<20;i++){g.fillStyle=`hsl(${i*9} 60% 45%)`;g.fillRect(0,0,640,360);await new Promise(r=>setTimeout(r,50))}rec.stop();await new Promise(r=>rec.onstop=r);
  let s='';for(const x of new Uint8Array(await new Blob(parts).arrayBuffer()))s+=String.fromCharCode(x);return btoa(s)});await p.close();return Buffer.from(b,'base64')}
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),V=await video(br);
 await Promise.all([['computer',{viewport:{width:1366,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]].map(async([name,opts])=>{
  const ctx=await br.newContext({...opts,colorScheme:'light',acceptDownloads:true}),p=await ctx.newPage(),errs=[],T=(c,m)=>ok(c,name+': '+m);
  p.setDefaultTimeout(10000);  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&errs.push(m.text()));
  const card=t=>p.locator('#lib-grid .card',{hasText:t}),draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board'))),
   tap=async(tool,x,y)=>{await p.click(`#tools [data-tool=${tool}]`);const r=await p.$eval('#board',e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]});await p.mouse.click(r[0]+r[2]*x,r[1]+r[3]*y);await p.waitForTimeout(150)},
   form=()=>p.waitForFunction(()=>document.querySelector('#dlg').open&&document.querySelector('#vf-draw')).then(()=>p.waitForTimeout(150));
  // a draft of their own on the board
  await p.goto(srv.url+'dist/index.html#tafel');await p.waitForTimeout(500);await tap('d',.3,.7);await p.waitForTimeout(450);const mine=await draft();
  await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(300);
  // a link: draw its picture
  await p.click('#lib-vid');await p.click('[data-src=link]');await p.fill('#vf-title','Floater');await p.fill('#vf-url','https://www.youtube.com/watch?v=abc');await p.fill('#vf-desc','Weich ablegen');
  await p.click('#vf-draw');await p.waitForTimeout(400);
  T(await p.isVisible('#cvbar')&&/Floater/.test(await p.textContent('#cv-t'))&&await p.isVisible('#board'),'the board opens for the picture');
  T(!await p.isVisible('#b-save')&&!await p.isVisible('#fstrip'),'no steps and no second save there');
  T(await p.$$eval('#layer [data-tk]',e=>e.length)===0,'it starts empty');
  T(await p.evaluate(()=>{const e=document.querySelector('#cvbar').getBoundingClientRect();return e.left>=0&&e.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth}),'the bar fits');
  await p.click('#cv-ok');await p.waitForTimeout(200);T(await p.isVisible('#cvbar'),'an empty board is no picture');
  await tap('o',.5,.5);await tap('d',.6,.4);await p.waitForTimeout(400);
  T(JSON.stringify(await draft())===JSON.stringify(mine),'the own draft is not touched meanwhile');
  await p.click('#cv-ok');await form();
  T(await p.evaluate(()=>location.hash)==='#bibliothek'&&await p.inputValue('#vf-title')==='Floater'&&await p.inputValue('#vf-desc')==='Weich ablegen'&&await p.inputValue('#vf-url')!=='','back in the form, everything still there');
  T(await p.$$eval('#vf-pic svg.dg [data-tk]',e=>e.length)===2,'the form shows the drawing');
  await p.click('#vf-save');await p.waitForTimeout(400);
  let it=(await items(p))[0];T(it.cover.frames.length===1&&it.cover.frames[0].tokens.length===2&&it.thumb==='','saved with the drawing');
  T(await card('Floater').locator('.vthm.vd svg.dg').count()===1&&/YouTube/.test(await card('Floater').locator('.vthm').textContent()),'the card shows it, with the site of the link');
  const fl=()=>card('Floater').locator('.fl').evaluate(e=>getComputedStyle(e).fill),a=await fl();await p.emulateMedia({colorScheme:'dark'});T(await fl()!==a,'light and dark');await p.emulateMedia({colorScheme:'light'});
  // change it, and throw the change away
  await card('Floater').click();T(await p.isVisible('#m-vid .vcov svg'),'the details show it too');await p.click('#m-edit');
  T(/ändern/.test(await p.textContent('#vf-draw')),'the drawing can be changed');await p.click('#vf-draw');await p.waitForTimeout(400);
  T(await p.$$eval('#layer [data-tk]',e=>e.length)===2,'it is on the board again');await tap('d',.3,.3);await p.click('#cv-no');await form();
  T(await p.$$eval('#vf-pic [data-tk]',e=>e.length)===2,'cancel keeps the picture from before');
  // the back button leads to the form and keeps the drawing
  await p.click('#vf-draw');await p.waitForTimeout(400);await tap('d',.3,.3);await p.goBack();await form();
  T(await p.evaluate(()=>location.hash)==='#bibliothek'&&await p.$$eval('#vf-pic [data-tk]',e=>e.length)===3,'the back button goes to the form, with the drawing');
  await p.click('#vf-save');await p.waitForTimeout(400);it=(await items(p))[0];T(it.cover.frames[0].tokens.length===3,'the change is saved');
  // a file that is not saved yet stays chosen
  await p.click('#lib-vid');await p.setInputFiles('#vf-in',{name:'a.webm',mimeType:'video/webm',buffer:V});await p.waitForFunction(()=>{const v=document.querySelector('#vf-prev video');return v&&v.videoWidth===640});await p.waitForTimeout(500);
  T(await p.$$eval('#vf-pic img',e=>e.length)===1,'a file starts with a picture from the video');
  await p.fill('#vf-title','Datei');await p.click('#vf-draw');await p.waitForTimeout(400);await tap('o',.5,.5);await p.keyboard.press('Control+s');await form();
  T(await p.$eval('#vf-prev video',v=>v.videoWidth)===640,'the chosen file is still there');await p.click('#vf-save');await p.waitForTimeout(600);
  it=(await items(p)).find(i=>i.title==='Datei');T(it.cover&&/^data:image/.test(it.thumb)&&it.vid.src==='file','file and drawing saved');
  await card('Datei').click();await p.waitForFunction(()=>{const v=document.querySelector('#m-vid video');return v&&v.videoWidth===640});T(true,'the video plays');
  await p.click('#m-edit');await p.click('#vf-nodraw');T(await p.$$eval('#vf-pic img',e=>e.length)===1,'without the drawing the picture from the video is back');await p.click('#vf-save');await p.waitForTimeout(500);
  T(!(await items(p)).find(i=>i.title==='Datei').cover,'the drawing is removed');
  // the own draft
  await p.evaluate(()=>{location.hash='tafel'});await p.waitForTimeout(600);
  T(JSON.stringify((await draft()).frames)===JSON.stringify(mine.frames)&&await p.isVisible('#b-save')&&!await p.isVisible('#cvbar'),'the own draft is back on the board');
  // export and import
  await p.click('#status').catch(()=>{});const [ex]=await Promise.all([p.waitForEvent('download'),p.click('#io-exp')]),J=JSON.parse(fs.readFileSync(await ex.path(),'utf8'));
  const F=J.items.find(i=>i.title==='Floater');J.items.push({...F,id:'odd',title:'Fremd',cover:{court:'<b>',frames:[{tokens:[{id:'x',t:'o',n:'<img src=x onerror=alert(1)>',x:50,y:50}],lines:[]},{},{}]}},{...F,id:'odd2',title:'Kaputt',cover:'x'});
  const c2=await br.newContext(opts),q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));q.on('dialog',d=>{errs.push('dialog');d.dismiss()});await q.goto(srv.url+'dist/index.html#bibliothek');await q.waitForTimeout(500);
  await q.setInputFiles('#imp-file',{name:'a.courtplan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(J))});await q.waitForTimeout(300);await q.click('#io-ok');await q.waitForTimeout(500);
  const L=await items(q),g=t=>L.find(i=>i.title===t);T(g('Floater').cover.frames[0].tokens.length===3,'the drawing comes along with export and import');
  T(g('Fremd').cover.court==='half'&&g('Fremd').cover.frames.length===1&&!g('Kaputt').cover&&await q.$$eval('#lib-grid img[src=x]',e=>e.length)===0,'a strange drawing is cleaned or dropped');await c2.close();
  T(!errs.length,'no errors '+errs.join(' | '));await ctx.close()}));
 await br.close();srv.close();console.log(fails?fails+' FAILED':'ALL PICTURE CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
