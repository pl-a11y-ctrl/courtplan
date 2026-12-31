// node tests/videobibliothek-test.js – the video library: a video file or a link as an entry of the library, for what
// cannot be drawn. The file stays on the device (own database), plays after a reload, in the plan and in the live timer;
// cutting (start, end, part of the picture) without touching the file; change, delete with undo, export without the file, import with checks, bad files, no storage, computer and phone.
// Runs against dist/index.html (the app) and index.html (Claude); build first with ./build.sh.
const {chromium}=require('playwright'),fs=require('fs'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
async function makeVideo(br,hue){
 const p=await br.newPage();await p.goto('about:blank');
 const b64=await p.evaluate(async hue=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
  const rec=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'}),parts=[];rec.ondataavailable=e=>parts.push(e.data);
  rec.start();const t0=performance.now();await new Promise(res=>{const f=()=>{const t=performance.now()-t0;g.fillStyle=`hsl(${hue} 60% 45%)`;g.fillRect(0,0,640,360);g.fillStyle='#fff';g.beginPath();g.arc(100+t/4,180,40,0,7);g.fill();
   if(t<1200)requestAnimationFrame(f);else res()};f()});rec.stop();await new Promise(r=>rec.onstop=r);
  const u=new Uint8Array(await new Blob(parts).arrayBuffer());let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s)},hue);
 await p.close();return Buffer.from(b64,'base64');
}
const files=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('courtplan-videos',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onerror=()=>res(-1);
 r.onsuccess=()=>{const q=r.result.transaction('files').objectStore('files').getAllKeys();q.onsuccess=()=>{r.result.close();res(q.result.length)}}}));
const items=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('courtplan');r.onsuccess=()=>{const q=r.result.transaction('items').objectStore('items').getAll();q.onsuccess=()=>{r.result.close();res(q.result)}}}));
const plays=(p,sel)=>p.waitForFunction(s=>{const v=document.querySelector(s);return v&&v.readyState>1&&v.videoWidth===640},sel,{timeout:8000}).then(()=>true,()=>false);
const toast=p=>p.$eval('#toast',e=>e.textContent);
const errText=p=>p.$eval('#vf-err',e=>e.textContent);
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),A=await makeVideo(br,20),B=await makeVideo(br,200);
 const file=(name,buffer,mimeType='video/webm')=>({name,mimeType,buffer});
 // computer and phone at the same time
 await Promise.all([['computer',{viewport:{width:1366,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]].map(async([name,opts])=>{
  const ctx=await br.newContext({...opts,acceptDownloads:true}),p=await ctx.newPage(),errs=[],out=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&errs.push(m.text()));
  p.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith(srv.url))out.push(r.url())});
  const go=async h=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(350)};
  const card=t=>p.locator('#lib-grid .card',{hasText:t});
  await p.goto(srv.url+'dist/index.html#bibliothek');await p.waitForTimeout(500);
  await p.click('#lf-kind [data-k=video]');
  ok(await p.isVisible('#lf-vid'),name+': the filter „Videos“ starts empty and offers to add one');
  ok((await p.$$eval('#lf-cat option',o=>o.map(x=>x.textContent))).includes('Beinarbeit'),name+': the video categories are there');
  // the form asks for what is missing
  await p.click('#lib-vid');await p.click('#vf-save');ok(/zuerst ein Video/.test(await errText(p)),name+': no video, no entry');
  await p.setInputFiles('#vf-in',file('notiz.txt',Buffer.from('x'),'text/plain'));ok(/keine Videodatei/.test(await errText(p)),name+': a text file is refused');
  await p.setInputFiles('#vf-in',file('kaputt.mp4',Buffer.from('not a video'),'video/mp4'));await p.waitForTimeout(500);ok(/nicht abspielen/.test(await errText(p)),name+': a file that does not play is refused');
  await p.setInputFiles('#vf-in',file('stopp.webm',A));ok(await plays(p,'#vf-prev video'),name+': the chosen video shows in the form');await p.waitForTimeout(500);
  await p.click('#vf-save');ok(/Titel/.test(await errText(p)),name+': a title is needed');
  await p.mouse.click(3,3);ok(await p.isVisible('#vf-title'),name+': a tap beside the form does not throw it away');
  await p.fill('#vf-title','Einbeiniger Stopp');await p.selectOption('#vf-cat','Beinarbeit');await p.fill('#vf-points','Knie beugen\nBlick hoch');await p.click('#vf-save');await p.waitForTimeout(600);
  let L=await items(p);ok(L.length===1&&L[0].kind==='video'&&L[0].cat==='Beinarbeit'&&L[0].points.length===2&&L[0].thumb==='',name+': saved, without a picture of its own');
  ok(await files(p)===1,name+': the file lies in its own database');
  const art=l=>l.evaluate(e=>{const s=e.querySelector('.vthm .vca'),r=s&&s.getBoundingClientRect(),q=e.querySelector('.vthm').getBoundingClientRect();return !!s&&!e.querySelector('.vthm img:not(.vca)')&&Math.abs(r.width-q.width)<1&&Math.abs(r.height-q.height)<1&&s.src});
  const beinarbeit=await art(card('Einbeiniger Stopp'));ok(beinarbeit,name+': the card shows the picture of the category, filling the box');
  // every category that can be chosen has a picture of its own; the form shows it and follows the category
  await card('Einbeiniger Stopp').click();await p.click('#m-edit');await plays(p,'#vf-prev video');
  const pics=await p.evaluate(()=>[...document.querySelectorAll('#vf-cat option')].map(o=>{const c=document.querySelector('#vf-cat');c.value=o.value;c.dispatchEvent(new Event('change',{bubbles:true}));return document.querySelector('#vf-pic .vca').src})),shown=await p.evaluate(l=>Promise.all(l.map(s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth===480&&i.naturalHeight===360);i.onerror=()=>r(false);i.src=s}))),pics);
  ok(pics.length===17&&new Set(pics).size===17&&shown.every(Boolean),name+': a different picture for each of the '+pics.length+' categories');
  await p.selectOption('#vf-cat','Beinarbeit');ok(/Beinarbeit/.test(await p.textContent('#vf-pict'))&&!await p.isVisible('#vf-auto'),name+': the form says where the picture comes from');
  // a picture of its own: from a file, back to the category, then from the video
  await p.setInputFiles('#vf-img',file('x.png',Buffer.from('nope'),'image/png'));await p.waitForTimeout(200);ok(/Bild lässt sich nicht/.test(await errText(p))&&await p.locator('#vf-pic .vca').count()===1,name+': a broken picture is refused');
  const png=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=900;c.height=300;const g=c.getContext('2d');g.fillStyle='#c00';g.fillRect(0,0,900,300);return c.toDataURL('image/png').split(',')[1]}),'base64');
  await p.setInputFiles('#vf-img',file('eigenes.png',png,'image/png'));await p.waitForSelector('#vf-pic img:not(.vca)');await p.click('#vf-save');await p.waitForTimeout(500);
  L=await items(p);ok(/^data:image\/jpeg/.test(L[0].thumb)&&L[0].vid.pic==='img'&&await card('Einbeiniger Stopp').locator('.vthm img:not(.vca)').count()===1,name+': a chosen picture is kept and shown');
  await card('Einbeiniger Stopp').click();await p.click('#m-edit');await plays(p,'#vf-prev video');await p.waitForSelector('#vt-a');await p.waitForTimeout(300);
  await p.click('[data-st="a+"]');await p.click('#vf-save');await p.waitForTimeout(500);ok((await items(p))[0].thumb===L[0].thumb,name+': cutting leaves a chosen picture alone');
  await card('Einbeiniger Stopp').click();await p.click('#m-edit');await plays(p,'#vf-prev video');await p.waitForSelector('#vt-a');await p.waitForTimeout(300);await p.click('#vt-reset');
  await p.click('#vf-auto');await p.click('#vf-save');await p.waitForTimeout(500);L=await items(p);ok(L[0].thumb===''&&!L[0].vid.pic&&await art(card('Einbeiniger Stopp'))===beinarbeit,name+': back to the picture of the category');
  await card('Einbeiniger Stopp').click();await p.click('#m-edit');await plays(p,'#vf-prev video');await p.waitForTimeout(300);await p.click('#vf-shot');await p.waitForSelector('#vf-pic img:not(.vca)');await p.click('#vf-save');await p.waitForTimeout(500);
  L=await items(p);ok(/^data:image\/jpeg/.test(L[0].thumb)&&!L[0].vid.pic&&await card('Einbeiniger Stopp').locator('.vthm img:not(.vca)').count()===1,name+': a picture from the video is kept and shown');
  // after a reload
  await p.reload();await p.waitForTimeout(600);await card('Einbeiniger Stopp').click();ok(await plays(p,'#m-vid video'),name+': plays after a reload');
  await p.click('[data-rate="0.25"]');ok(await p.$eval('#m-vid video',v=>v.playbackRate)===.25,name+': slow motion');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#m-vsave')]);ok(fs.readFileSync(await dl.path()).equals(A),name+': the file comes back unchanged');
  // cutting: start, end and part of the picture; the file stays whole, and the cut can be changed or taken back
  await p.click('#m-edit');await plays(p,'#vf-prev video');await p.waitForSelector('#vt-a');await p.waitForTimeout(300);
  const len=await p.$eval('#vf-prev video',v=>v.duration),sld=(id,v)=>p.$eval(id,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
  await sld('#vt-a',.4);await sld('#vt-b',.8);await p.click('[data-st="b+"]');ok(await p.textContent('#vt-at')==='0:00,4'&&await p.textContent('#vt-bt')==='0:00,9',name+': start and end, and fine steps');
  await sld('#vt-a',5);ok(await p.evaluate(()=>+document.querySelector('#vt-a').value<+document.querySelector('#vt-b').value),name+': the start stays before the end');await sld('#vt-a',.4);
  await p.check('#vt-crop');await p.locator('.vbox').scrollIntoViewIfNeeded();
  const bx=await p.locator('#vf-prev .vbox').boundingBox(),cn=await p.locator('.vfr [data-c=rb]').boundingBox();
  await p.mouse.move(cn.x+cn.width-4,cn.y+cn.height-4);await p.mouse.down();await p.mouse.move(bx.x+bx.width*.6,bx.y+bx.height*.7,{steps:4});await p.mouse.up();
  await p.focus('.vfr');await p.keyboard.press('ArrowLeft');await p.click('#vf-save');await p.waitForTimeout(700);
  L=await items(p);const cut=L[0].vid,C=cut.crop||{};ok(cut.from===.4&&Math.abs(cut.to-.9)<.02&&Math.abs(C.x-.13)<.02&&C.w>.38&&C.w<.52&&C.h>.5&&C.h<.68,name+': the cut is saved '+JSON.stringify(cut));
  ok(await files(p)===1&&Math.abs(cut.dur-len)<.05,name+': the file stays as it was');
  const ar=await p.evaluate(src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.width/i.height);i.src=src}),L[0].thumb);ok(Math.abs(ar-640*C.w/(360*C.h))<.05,name+': the small picture is cropped too');
  await card('Einbeiniger Stopp').click();await plays(p,'#m-vid video');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>{const b=document.querySelector('#m-vid .vbox').getBoundingClientRect(),v=document.querySelector('#m-vid video').getBoundingClientRect();return Math.abs(v.width/v.height-640/360)<.03&&v.width>b.width*1.5}),name+': the player shows the part of the picture, undistorted');
  await p.click('#m-vid [data-vp=play]');const seen=await p.evaluate(()=>new Promise(r=>{const v=document.querySelector('#m-vid video'),T=[];const t0=performance.now();const f=()=>{T.push(v.currentTime);performance.now()-t0<1600?requestAnimationFrame(f):r([Math.min(...T),Math.max(...T),T.filter((x,i)=>i&&x<T[i-1]-.2).length,v.paused])};f()}));
  ok(seen[0]>=.35&&seen[1]<1.0&&seen[2]>=1&&!seen[3],name+': only the part plays, again and again '+seen.map(x=>x.toFixed?x.toFixed(2):x));
  await p.uncheck('#m-loop');await p.waitForTimeout(900);ok(await p.$eval('#m-vid video',v=>v.paused&&v.currentTime<1),name+': without repeating it stops at the end of the part');
  await p.click('#m-edit');await plays(p,'#vf-prev video');await p.waitForSelector('.vfr');ok(await p.textContent('#vt-at')==='0:00,4',name+': the cut can be changed');
  await p.click('#vt-reset');await p.click('#vf-save');await p.waitForTimeout(600);L=await items(p);ok(!('from' in L[0].vid)&&!('to' in L[0].vid)&&!('crop' in L[0].vid),name+': and taken back');
  await card('Einbeiniger Stopp').click();await plays(p,'#m-vid video');
  // into a plan and the live timer
  await p.click('#m-newplan');await p.waitForTimeout(500);
  if(name==='computer')ok(await p.locator('#p-blocks .thb .vthm img').count()===1,name+': the plan shows the picture');
  ok(await p.$eval('#p-blocks [data-f=cat]',e=>e.value)==='Beinarbeit',name+': the plan keeps the category');
  await p.click('#p-live');ok(await plays(p,'#l-vid video')&&await p.$eval('#l-vid video',v=>v.muted),name+': the live timer shows the video, without sound');
  await p.evaluate(()=>{document.querySelector('#l-vid video').dataset.same='1'});await p.click('#l-toggle');await p.waitForTimeout(200);
  ok(await p.$eval('#l-vid video',v=>v.dataset.same)==='1'&&!await p.isVisible('#l-svg')&&!await p.isVisible('#l-dctl'),name+': starting the clock leaves the video alone');
  await p.click('#l-close');ok(await p.$$eval('#l-vid video',v=>v.length)===0,name+': the end stops the video');
  // a link
  // on the phone the closed timer first gives back its step of the back button
  await p.waitForFunction(()=>!(history.state&&history.state.cpLayer));await p.waitForTimeout(300);await go('bibliothek');await p.click('#lib-vid');await p.click('[data-src=link]');await p.fill('#vf-title','Wurf von YouTube');
  await p.fill('#vf-url','javascript:alert(1)');await p.click('#vf-save');ok(/Adresse/.test(await errText(p)),name+': only web addresses');
  await p.fill('#vf-url','Schau mal: https://www.youtube.com/watch?v=abc');await p.click('#vf-save');await p.waitForTimeout(400);
  ok(await art(card('Wurf von YouTube'))&&await card('Wurf von YouTube').locator('.vthm>b').textContent()==='YouTube',name+': a link shows the picture of its category and where it leads');
  await card('Wurf von YouTube').click();ok(await p.locator('#m-vid .vpic .vca').count()===1,name+': and when it is open');const a=await p.$eval('#m-vid a',e=>[e.href,e.target,e.rel].join(' '));
  ok(a==='https://www.youtube.com/watch?v=abc _blank noopener noreferrer',name+': the link opens at its own site');
  // change: another file takes the place of the link, and of the old file
  await p.click('#m-edit');ok(await p.inputValue('#vf-url')==='https://www.youtube.com/watch?v=abc',name+': changing starts from what is there');
  await p.click('[data-src=file]');await p.setInputFiles('#vf-in',file('wurf.webm',B));await plays(p,'#vf-prev video');await p.waitForTimeout(400);await p.click('#vf-save');await p.waitForTimeout(500);
  L=await items(p);ok(L.length===2&&L.every(i=>i.vid.src==='file')&&await files(p)===2,name+': a file in place of the link');
  await card('Wurf von YouTube').click();await plays(p,'#m-vid video');await p.click('#m-edit');await plays(p,'#vf-prev video');await p.setInputFiles('#vf-in',file('wurf2.webm',A));await p.waitForTimeout(700);await p.click('#vf-save');await p.waitForTimeout(500);
  ok(await files(p)===2,name+': the replaced file is gone');
  // delete: undo within a few seconds, then the file goes too
  await card('Wurf von YouTube').click();await p.click('#m-del');await p.waitForTimeout(300);await p.click('#toast button');await p.waitForTimeout(300);await card('Wurf von YouTube').click();
  ok(await plays(p,'#m-vid video'),name+': deleted and brought back, with its video');
  await p.click('#m-del');await p.waitForTimeout(9600);ok(await files(p)===1,name+': really deleted, the file is gone as well');
  // the storage window counts it; the export holds no file
  await p.click('#status');ok(/1 Video$/.test(await p.$eval('#io-count',e=>e.textContent)),name+': the storage window counts the video');
  const [ex]=await Promise.all([p.waitForEvent('download'),p.click('#io-exp')]);const txt=fs.readFileSync(await ex.path(),'utf8'),J=JSON.parse(txt);
  ok(J.items.length===1&&J.items[0].vid.name==='stopp.webm'&&txt.length<120000,name+': the export holds the entry');
  // on another device: the entry without the file, then the file again; broken entries stay out
  const c2=await br.newContext({...opts}),q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(srv.url+'dist/index.html#bibliothek');await q.waitForTimeout(500);
  J.items.push({...J.items[0],id:'bad1',vid:{src:'link',url:'javascript:alert(1)'}},{...J.items[0],id:'bad2',vid:null},{...J.items[0],id:'odd',title:'Bild fremd',thumb:'https://example.com/x.png',vid:{...J.items[0].vid,from:-3,to:'x',crop:{x:5,y:0,w:.01,h:'<b>'}}});
  await q.setInputFiles('#imp-file',{name:'a.courtplan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(J))});await q.waitForTimeout(300);
  ok(/^2 Einträge sind/.test(await q.$eval('#io-skip',e=>e.textContent)),name+': broken video entries are skipped');await q.click('#io-ok');await q.waitForTimeout(400);
  ok((await items(q)).find(i=>i.id==='odd').thumb==='',name+': a picture from elsewhere is dropped');
  ok(await items(q).then(l=>{const v=l.find(i=>i.id==='odd').vid;return !v.from&&!v.to&&!v.crop}),name+': a cut that makes no sense is dropped');
  await q.locator('#lib-grid .card',{hasText:'Einbeiniger Stopp'}).click();await q.waitForSelector('[data-refile]',{state:'attached'});ok(!await q.isVisible('#m-vsave')&&!await q.isVisible('#m-vctl'),name+': without the file it says so');
  await q.setInputFiles('[data-refile]',file('stopp.webm',A));ok(await plays(q,'#m-vid video'),name+': the file chosen again plays');await c2.close();
  // no sideways scrolling
  await p.reload();await p.waitForTimeout(400);await p.click('#lib-vid');ok(await p.evaluate(()=>{const d=document.querySelector('#dlg'),b=d.querySelector('.mb');return document.documentElement.scrollWidth<=innerWidth&&d.scrollWidth<=d.clientWidth&&b.scrollWidth<=b.clientWidth}),name+': the form fits the width');
  ok(!errs.length,name+': no errors '+errs.join(' | '));ok(!out.length,name+': nothing is loaded from other addresses '+out.join(' '));await ctx.close();
 }));
 // dropping a video on the library, and a browser without storage for files
 {const ctx=await br.newContext({viewport:{width:1366,height:860}});await ctx.addInitScript(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='courtplan-videos')throw new Error('no');return o.call(this,n,...a)}});
  const p=await ctx.newPage();await p.goto(srv.url+'dist/index.html#bibliothek');await p.waitForTimeout(500);
  await p.evaluate(b64=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),t=new DataTransfer();t.items.add(new File([u],'x.webm',{type:'video/webm'}));document.querySelector('#v-bibliothek').dispatchEvent(new DragEvent('drop',{dataTransfer:t,bubbles:true,cancelable:true}))},A.toString('base64'));
  ok(await plays(p,'#vf-prev video'),'a dropped video opens the form');await p.fill('#vf-title','X');await p.click('#vf-save');await p.waitForTimeout(400);ok(/Link/.test(await errText(p)),'no storage for files: says so, and offers a link');await ctx.close()}
 {const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(srv.url+'index.html#bibliothek');await p.waitForTimeout(4000);
  await p.click('#lib-vid');await p.setInputFiles('#vf-in',file('a.webm',A));await plays(p,'#vf-prev video');await p.fill('#vf-title','In Claude');await p.click('#vf-save');await p.waitForTimeout(500);
  await p.locator('#lib-grid .card',{hasText:'In Claude'}).click();await p.keyboard.press('Escape');await p.waitForTimeout(300);ok(await p.locator('#lib-grid .card',{hasText:'In Claude'}).locator('.vca').evaluate(i=>i.src.startsWith('data:image/webp')&&i.naturalWidth===480),'claude: the picture of the category is inside the file');
  await p.locator('#lib-grid .card',{hasText:'In Claude'}).click();ok(await plays(p,'#m-vid video')&&!errs.length,'claude: a video is saved and plays '+errs.join(' | '));await ctx.close()}
 await br.close();srv.close();console.log(fails?`${fails} FAILED`:'ALL VIDEO LIBRARY CHECKS PASSED');process.exit(fails?1:0);
})();
