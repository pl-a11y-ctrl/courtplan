// node tests/app-daten-test.js – the app keeps its data on the device: IndexedDB with localStorage as the fallback,
// a one-time move from localStorage, more than 5 MB, a full disk, no IndexedDB at all, the status text, persistent storage;
// export and import as a file (preview, undo, bad files, samples, the board draft, drag and drop, sharing), downloads without Claude.
// Runs against dist/index.html (the app) and index.html (Claude); build first with ./build.sh.
// Ends with ALL DATA CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let APP,CLAUDE; // dist/index.html and index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const LSK='courtplan.data.v1';
// a short test video, recorded in the browser
async function makeVideo(br){
 const p=await br.newPage();await p.goto('about:blank');
 const b64=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
  const rec=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'}),parts=[];rec.ondataavailable=e=>parts.push(e.data);
  rec.start();const t0=performance.now();await new Promise(res=>{const f=()=>{const t=performance.now()-t0;g.fillStyle='#c9a26b';g.fillRect(0,0,640,360);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(80+t/50,60,480,240);
   if(t<1200)requestAnimationFrame(f);else res()};f()});rec.stop();await new Promise(r=>rec.onstop=r);
  const buf=await new Blob(parts,{type:'video/webm'}).arrayBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)});
 await p.close();return Buffer.from(b64,'base64');
}
const item=(i,big)=>({id:'it'+i,kind:'drill',title:'Eintrag '+i,cat:'',level:'',players:'',minutes:10,desc:big?'Beschreibung '.repeat(7700):'',points:[],diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:1700000000000+i});
const plan={id:'pl1',title:'Plan Eins',date:'2026-12-18',start:'18:00',team:'',target:90,focus:'',notes:'',blocks:[],updated:1700000000000};
const video={id:'vid1',kind:'video',title:'Video Eins',createdAt:1,updatedAt:1,court:'half',standard:'fiba',side:'rechts',media:{name:'a.mp4',size:1,duration:10,lastModified:0,w:640,h:360,fp:'x'},calib:{lens:'normal',k1:0,mode:'static',keys:[]},scenes:[],style:{w:'M'}};
// what IndexedDB holds (only after the app has made the database)
const idb=p=>p.evaluate(()=>new Promise(res=>{if(!window.indexedDB){res(null);return}
 const r=indexedDB.open('courtplan');r.onerror=()=>res(null);
 r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains('items')){db.close();res({});return}
  const t=db.transaction(['items','plans','videos','meta']),o={};
  for(const s of ['items','plans','videos']){const q=t.objectStore(s).count();q.onsuccess=()=>{o[s]=q.result}}
  const m=t.objectStore('meta').get('migrated');m.onsuccess=()=>{o.migrated=m.result};
  t.oncomplete=()=>{db.close();res(o)}}}));
const libTitles=async p=>{await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(400);return p.$$eval('#lib-grid .card',c=>c.map(x=>x.textContent).filter(t=>/Eintrag \d+/.test(t)).length)};
const status=p=>p.evaluate(()=>document.querySelector('#status').textContent.trim());
async function ctxOf(br,init,opts){const ctx=await br.newContext({viewport:{width:1366,height:860},...(opts||{})});if(init)await ctx.addInitScript(init);const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));return {ctx,p,errs}}
async function saveBoard(p,title){
 await p.evaluate(()=>{location.hash='tafel'});await p.waitForTimeout(300);
 await p.click('#b-save');await p.waitForTimeout(150);await p.fill('#f-title',title);await p.click('#f-save');await p.waitForTimeout(500);
}

// 1. the first start of the app moves the data from localStorage to IndexedDB, and keeps the old copy
async function migrate(br){
 // the old data is there before the app's first start (as left by an earlier version that kept everything in localStorage)
 const seed=JSON.stringify({items:[item(1),item(2),item(3)],plans:[plan],videos:[video]});
 const {ctx,p,errs}=await ctxOf(br,new Function(`if(!localStorage.getItem('__seeded')){localStorage.clear();localStorage.setItem('${LSK}',${JSON.stringify(seed)});localStorage.setItem('__seeded','1')}`));
 await p.goto(APP+'#tafel');await p.waitForTimeout(1200);
 ok(await libTitles(p)===3,'move: the library shows the 3 own entries');
 const d=await idb(p);
 ok(d&&d.items===3&&d.plans===1&&d.videos===1,'move: IndexedDB holds 3 entries, 1 plan, 1 video ('+JSON.stringify(d)+')');
 ok(d&&d.migrated===true,'move: marked as moved');
 ok(await p.evaluate(k=>!!localStorage.getItem(k),LSK),'move: the old copy in localStorage stays');
 // a second start reads IndexedDB and does not move again
 await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));d.items.push({id:'it9',kind:'drill',title:'Eintrag 9',diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:1});localStorage.setItem(k,JSON.stringify(d))},LSK);
 await p.reload();await p.waitForTimeout(1200);
 ok(await libTitles(p)===3,'move: a second start reads IndexedDB, not the old copy ('+await libTitles(p)+')');
 // a change goes to IndexedDB and survives a reload
 await saveBoard(p,'Eintrag 4');await p.reload();await p.waitForTimeout(1200);
 ok(await libTitles(p)===4&&(await idb(p)).items===4,'move: a new entry is kept after a reload');
 await p.evaluate(()=>drop('items','it1'));await p.waitForTimeout(300);await p.reload();await p.waitForTimeout(1200);
 ok(await libTitles(p)===3&&(await idb(p)).items===3,'move: a deleted entry stays deleted after a reload');
 ok(!errs.length,'move: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 2. more than localStorage could hold (about 5 MB)
async function big(br){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(APP+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1000);
 const size=await p.evaluate(()=>JSON.stringify({desc:'Beschreibung '.repeat(7700)}).length);
 await p.evaluate(()=>{for(let i=1;i<=60;i++)put('items',{id:'it'+i,kind:'drill',title:'Eintrag '+i,cat:'',level:'',players:'',minutes:10,desc:'Beschreibung '.repeat(7700),points:[],diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:Date.now()})});
 await p.waitForTimeout(2500);await p.reload();await p.waitForTimeout(2000);
 const n=await libTitles(p),d=await idb(p);
 ok(n===60&&d&&d.items===60,'big: 60 entries of '+Math.round(size/1000)+' KB ('+Math.round(size*60/1e6)+' MB) are all there after a reload ('+n+', '+(d&&d.items)+')');
 ok(!errs.length,'big: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 3. the disk is full: the person is told
async function full(br){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(APP+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1000);
 await p.evaluate(()=>{IDBObjectStore.prototype.put=function(){throw new DOMException('Der Speicher ist voll','QuotaExceededError')}});
 await saveBoard(p,'Voll');await p.waitForTimeout(300);
 const t=await p.evaluate(()=>document.querySelector('#toast').textContent);
 ok(/fehlgeschlagen/.test(t),'full: a message says saving failed ('+t.trim()+')');
 ok(await p.evaluate(()=>{const b=document.querySelector('#toast .tb');return b&&b.textContent.trim()})==='Exportieren','full: the message has a button „Exportieren“');
 ok(!errs.length,'full: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 4. no IndexedDB (private mode of some browsers): everything as before through localStorage (Review Focus 3)
async function noIdb(br){
 const {ctx,p,errs}=await ctxOf(br,()=>{Object.defineProperty(window,'indexedDB',{get:()=>undefined,configurable:true})});
 await p.goto(APP+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(1000);
 await saveBoard(p,'Eintrag 7');await p.reload();await p.waitForTimeout(1000);
 ok(await libTitles(p)===1,'no IndexedDB: the entry is kept in localStorage');
 ok(await status(p)==='Auf diesem Gerät gespeichert','no IndexedDB: status „Auf diesem Gerät gespeichert“ ('+await status(p)+')');
 ok(!errs.length,'no IndexedDB: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 5. the status text: the app says at once where the data is; the Claude build is unchanged
async function stat(br){
 let {ctx,p,errs}=await ctxOf(br,()=>{window.__persist=0;if(navigator.storage)navigator.storage.persist=()=>{window.__persist++;return Promise.resolve(true)}});
 await p.goto(APP+'#tafel');await p.waitForTimeout(450);
 ok(await status(p)==='Auf diesem Gerät gespeichert','status: the app says „Auf diesem Gerät gespeichert“ within 500 ms ('+await status(p)+')');
 await saveBoard(p,'Eintrag 5');
 ok(await p.evaluate(()=>window.__persist)>=1,'status: after the first save the app asks to keep its storage (navigator.storage.persist)');
 ok(!errs.length,'status: no page errors '+errs.join(' | '));
 await ctx.close();
 ({ctx,p,errs}=await ctxOf(br));
 await p.goto(CLAUDE+'#tafel');await p.waitForTimeout(3800);
 ok(await status(p)==='Nur in diesem Browser gespeichert','status: the Claude build without an account still says „Nur in diesem Browser gespeichert“ ('+await status(p)+')');
 await saveBoard(p,'Eintrag 6');
 ok(await p.evaluate(k=>/Eintrag 6/.test(localStorage.getItem(k)||''),LSK),'status: the Claude build keeps saving to localStorage');
 ok(!errs.length,'claude: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 6. a database „courtplan“ that exists without the app's stores (made by something else) is repaired, not fatal
async function repair(br){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(APP+'#tafel');await p.evaluate(()=>new Promise(r=>{localStorage.clear();const d=indexedDB.deleteDatabase('courtplan');d.onsuccess=d.onerror=()=>{const o=indexedDB.open('courtplan',1);o.onsuccess=()=>{o.result.close();r()}}}));
 await p.reload();await p.waitForTimeout(1200);
 await saveBoard(p,'Eintrag 8');await p.reload();await p.waitForTimeout(1200);
 const d=await idb(p);
 ok(await libTitles(p)===1&&d&&d.items===1,'repair: a database without stores gets them, the entry is kept ('+JSON.stringify(d)+')');
 ok(!errs.length,'repair: no page errors '+errs.join(' | '));
 await ctx.close();
}


// ---------- export and import
const fs=require('fs');
// every list in IndexedDB as id → title
const idbAll=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('courtplan');r.onsuccess=()=>{const db=r.result,t=db.transaction(['items','plans','videos']),o={};
 for(const s of ['items','plans','videos']){const q=t.objectStore(s).getAll();q.onsuccess=()=>{o[s]=Object.fromEntries(q.result.map(x=>[x.id,x.title]))}}
 t.oncomplete=()=>{db.close();res(o)}}}));
const dl=async(p,click)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:6000}),click()]);return {name:d.suggestedFilename(),text:fs.readFileSync(await d.path(),'utf8')}};
const go=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(350)};
async function freshApp(br,init,opts){const {ctx,p,errs}=await ctxOf(br,init,opts);await p.goto(APP+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(900);return {ctx,p,errs}}
const seedPut=(p,c,list)=>p.evaluate(([c,l])=>{for(const o of l)put(c,o)},[c,list]).then(()=>p.waitForTimeout(250));
// import a file through the „Importieren“ button and its file picker
async function impFile(p,name,text){await go(p,'bibliothek');const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}),p.click('#lib-imp')]);
 await fc.setFiles({name,mimeType:'application/json',buffer:Buffer.isBuffer(text)?text:Buffer.from(text)});await p.waitForTimeout(400)}
const dlgOpen=p=>p.evaluate(()=>{const d=document.querySelector('#iodlg');return !!(d&&d.open)});
const ioText=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e&&!e.hidden&&e.getClientRects().length?e.textContent.trim():''},sel);
const fileOf=(items,plans=[],videos=[],extra={})=>JSON.stringify({app:'courtplan',format:1,exported:new Date().toISOString(),items,plans,videos,...extra});
const pl=(id,title,itemIds)=>({...plan,id,title,blocks:itemIds.map((x,i)=>({id:'b'+i,itemId:x,title:'Block '+i,cat:'Spielform',minutes:10,note:''}))});
const it=(id,title,updated,extra={})=>({...item(0),id,title,updated,...extra});

// 7. export everything, empty the device, import again: the same library (and no samples in the file)
async function roundTrip(br){
 const {ctx,p,errs}=await freshApp(br);
 await seedPut(p,'items',[it('it1','Eintrag 1',1),it('it2','Eintrag 2',2),it('it3','Altes Beispiel',3,{sample:true})]);
 await seedPut(p,'plans',[pl('pl1','Plan Eins',['it1'])]);await seedPut(p,'videos',[video]);
 await go(p,'bibliothek');
 const f=await dl(p,()=>p.click('#lib-exp')).catch(e=>({name:'',text:'null',err:e.message}));
 let d=null;try{d=JSON.parse(f.text)}catch(e){}
 ok(/^courtplan-\d{4}-\d{2}-\d{2}\.courtplan\.json$/.test(f.name),'export: file name courtplan-JJJJ-MM-TT.courtplan.json ('+f.name+(f.err?' '+f.err.split('\n')[0]:'')+')');
 ok(d&&d.app==='courtplan'&&d.format===1&&!isNaN(Date.parse(d.exported)),'export: head app, format 1, exported');
 ok(d&&d.items.map(x=>x.id).sort().join()==='it1,it2'&&d.plans.length===1&&d.videos.length===1,'export: own entries, plan and video; no sample ('+(d&&d.items.map(x=>x.id))+')');
 ok(d&&!d.items.some(x=>x.sample)&&!JSON.stringify(d).includes('s-horns'),'export: no samples of the app in the file');
 // the status window: storage in use, last export, both buttons
 await p.click('#status');await p.waitForTimeout(300);
 const w=await ioText(p,'#iodlg');
 ok(await dlgOpen(p)&&/Belegt/.test(w)&&/Letzter Export/.test(w)&&!/Noch nie/.test(w)&&await p.isVisible('#io-exp')&&await p.isVisible('#io-imp'),'status window: storage in use, last export, Exportieren and Importieren ('+w.slice(0,160)+')');
 await p.keyboard.press('Escape');await p.waitForTimeout(150);
 ok(!await dlgOpen(p),'status window: Escape closes it');
 // empty the device completely
 await p.evaluate(()=>new Promise(r=>{localStorage.clear();const q=indexedDB.deleteDatabase('courtplan');q.onsuccess=q.onerror=q.onblocked=()=>r()}));
 await p.reload();await p.waitForTimeout(900);
 ok(await libTitles(p)===0,'round trip: the device is empty before the import');
 await impFile(p,f.name||'x.courtplan.json',f.text);
 ok(await dlgOpen(p)&&/2 neu|4 neu/.test(await ioText(p,'#io-sum')),'round trip: the preview counts the new entries ('+await ioText(p,'#io-sum')+')');
 await p.click('#io-ok').catch(()=>{});await p.waitForTimeout(500);
 const a=await idbAll(p);
 ok(a.items.it1==='Eintrag 1'&&a.items.it2==='Eintrag 2'&&!a.items.it3&&a.plans.pl1==='Plan Eins'&&a.videos.vid1==='Video Eins','round trip: same ids and titles after the import ('+JSON.stringify(a)+')');
 ok(!errs.length,'round trip: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 8. the preview counts, the default takes the newer state, „Rückgängig“ restores everything, „Alles als Kopie“ adds copies
async function preview(br){
 const {ctx,p,errs}=await freshApp(br);
 await seedPut(p,'items',[it('it1','Alt A',10),it('it2','Alt B',50)]);
 const file=fileOf([it('it1','Neu A',20),it('it2','Neu B',30),it('it3','Neu C',5),it('s-horns','Beispiel',99,{sample:true}),it('x9','Altes Beispiel',99,{sample:true})]);
 await impFile(p,'a.courtplan.json',file);
 const sum=await ioText(p,'#io-sum');
 ok(/1 neu/.test(sum)&&/2 schon da/.test(sum)&&/1 davon in der Datei neuer/.test(sum),'preview: „1 neu · 2 schon da (1 davon in der Datei neuer)“ ('+sum+')');
 ok(await p.isVisible('#io-ok')&&await p.isVisible('#io-copy')&&await p.isVisible('#io-cancel'),'preview: Übernehmen, Alles als Kopie hinzufügen, Abbrechen');
 await p.click('#io-ok').catch(()=>{});await p.waitForTimeout(500);
 let a=await idbAll(p);
 ok(a.items.it1==='Neu A'&&a.items.it2==='Alt B'&&a.items.it3==='Neu C'&&!a.items.x9&&!a.items['s-horns'],'apply: new ones added, the newer state wins, samples dropped ('+JSON.stringify(a.items)+')');
 const tb=await p.evaluate(()=>{const b=document.querySelector('#toast .tb');return b&&b.textContent.trim()});
 ok(tb==='Rückgängig','apply: the message has „Rückgängig“ ('+tb+')');
 await p.click('#toast .tb').catch(()=>{});await p.waitForTimeout(500);
 a=await idbAll(p);
 ok(a.items.it1==='Alt A'&&a.items.it2==='Alt B'&&!a.items.it3&&Object.keys(a.items).length===2,'undo: the state before is back ('+JSON.stringify(a.items)+')');
 await impFile(p,'a.courtplan.json',file);await p.click('#io-copy').catch(()=>{});await p.waitForTimeout(500);
 a=await idbAll(p);
 ok(Object.keys(a.items).length===5&&a.items.it1==='Alt A'&&Object.values(a.items).filter(t=>/Neu A/.test(t)).length===1,'copy: three copies added, nothing replaced ('+JSON.stringify(a.items)+')');
 await impFile(p,'a.courtplan.json',file);await p.click('#io-cancel').catch(()=>{});await p.waitForTimeout(300);
 ok(!await dlgOpen(p)&&Object.keys((await idbAll(p)).items).length===5,'cancel: nothing changes');
 ok(!errs.length,'preview: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 9. broken, foreign, newer and too large files give a clear message and change nothing (Review Focus 1)
async function badFiles(br){
 const {ctx,p,errs}=await freshApp(br);
 await seedPut(p,'items',[it('it1','Eintrag 1',1)]);
 const cases=[['kaputt.json','{"app":"courtplan","items":[',/keine Courtplan-Datei|beschädigt|lesen/],['fremd.json','{"app":"andere","format":1,"items":[]}',/keine Courtplan-Datei/],
  ['neu.courtplan.json',JSON.stringify({app:'courtplan',format:2,exported:'2030-01-01T00:00:00Z',items:[it('it5','Zukunft',1)],plans:[],videos:[]}),/neueren/],
  ['gross.courtplan.json',Buffer.alloc(21*1024*1024,32),/zu groß/],
  ['beispiele.courtplan.json',fileOf([it('s-horns','Beispiel',1,{sample:true})]),/keine Einträge|nichts/i]];
 for(const [n,t,re] of cases){
  await impFile(p,n,t);const m=await ioText(p,'#io-msg');
  ok(re.test(m)&&!await p.isVisible('#io-ok'),'bad file '+n+': message, no „Übernehmen“ ('+m+')');
  await p.keyboard.press('Escape');await p.waitForTimeout(150);
 }
 const a=await idbAll(p);
 ok(Object.keys(a.items).join()==='it1'&&a.items.it1==='Eintrag 1','bad files: nothing changed ('+JSON.stringify(a.items)+')');
 ok(!errs.length,'bad files: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 10. an import replaces the entry that is open on the board: the draft stays as it is (Review Focus 2)
async function boardOpen(br){
 const {ctx,p,errs}=await freshApp(br);
 await saveBoard(p,'Auf der Tafel');
 const before=await p.evaluate(()=>localStorage.getItem('courtplan.board'));
 const id=JSON.parse(before).editId;
 await impFile(p,'a.courtplan.json',fileOf([it(id,'Aus der Datei',Date.now()+1e7)]));
 await p.click('#io-ok').catch(()=>{});await p.waitForTimeout(500);
 ok((await idbAll(p)).items[id]==='Aus der Datei','board open: the import replaced the entry');
 await go(p,'tafel');
 ok(await p.evaluate(()=>localStorage.getItem('courtplan.board'))===before&&/Eigener Eintrag/.test(await p.textContent('#ed-info')),'board open: the draft on the board is unchanged');
 ok(!errs.length,'board open: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 11. a file dropped on the library opens the preview
async function dropFile(br){
 const {ctx,p,errs}=await freshApp(br);
 await go(p,'bibliothek');
 const dt=await p.evaluateHandle(t=>{const d=new DataTransfer();d.items.add(new File([t],'z.courtplan.json',{type:'application/json'}));return d},fileOf([it('it7','Gezogen',1)]));
 await p.dispatchEvent('#lib-grid','dragover',{dataTransfer:dt});await p.dispatchEvent('#lib-grid','drop',{dataTransfer:dt});await p.waitForTimeout(400);
 ok(await dlgOpen(p)&&/1 neu/.test(await ioText(p,'#io-sum')),'drop: the preview opens ('+await ioText(p,'#io-sum')+')');
 ok(!errs.length,'drop: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 12. one entry, one plan (with its own exercises), one video as a file of its own
async function single(br){
 const {ctx,p,errs}=await freshApp(br);
 await seedPut(p,'items',[it('it1','Eintrag 1',1),it('it2','Eintrag 2',2)]);
 await seedPut(p,'plans',[pl('pl1','Plan Eins',['it1','s-horns'])]);await seedPut(p,'videos',[video]);
 await go(p,'bibliothek');await p.click('#lib-grid .card[data-open="it2"]');await p.waitForTimeout(300);
 let f=await dl(p,()=>p.click('#m-share')).catch(e=>({name:'',text:'null'}));let d=JSON.parse(f.text);
 ok(f.name==='Eintrag 2.courtplan.json'&&d&&d.items.map(x=>x.id).join()==='it2'&&!d.plans.length&&!d.videos.length,'single: „Als Datei teilen“ in the entry ('+f.name+')');
 // (closing the entry takes its history entry back a moment later; wait, or that step undoes the switch to training)
 await p.keyboard.press('Escape');await p.waitForTimeout(300);await go(p,'training');
 f=await dl(p,()=>p.click('#p-share')).catch(e=>({name:'',text:'null'}));d=JSON.parse(f.text);
 ok(f.name==='Plan Eins.courtplan.json'&&d&&d.plans.map(x=>x.id).join()==='pl1'&&d.items.map(x=>x.id).join()==='it1','single: a plan takes its own exercises along, not the samples ('+f.name+' '+(d&&d.items.map(x=>x.id))+')');
 await go(p,'video');
 f=await dl(p,()=>p.click('[data-vshare="vid1"]')).catch(e=>({name:'',text:'null'}));d=JSON.parse(f.text);
 ok(f.name==='Video Eins.courtplan.json'&&d&&d.videos.map(x=>x.id).join()==='vid1'&&!d.items.length,'single: a video from the list ('+f.name+')');
 ok(!errs.length,'single: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 13. on phones and tablets the file goes to the share menu
async function shareMenu(br){
 const {ctx,p,errs}=await freshApp(br,()=>{window.__shared=null;navigator.canShare=d=>!!(d&&d.files&&d.files.length);navigator.share=d=>{window.__shared=d.files.map(f=>f.name+'|'+f.type);return Promise.resolve()}},{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await seedPut(p,'items',[it('it1','Eintrag 1',1)]);await go(p,'bibliothek');
 let got=false;p.on('download',()=>{got=true});
 await p.click('#lib-exp').catch(()=>{});await p.waitForTimeout(500);
 const s=await p.evaluate(()=>window.__shared);
 ok(s&&s.length===1&&/\.courtplan\.json\|/.test(s[0])&&!got,'share: the share menu gets the file, no download ('+JSON.stringify(s)+')');
 ok(!errs.length,'share: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 14. pictures from a video without Claude: buttons shown, the download arrives, no hint to claude.ai
async function videoDl(br,vid){
 const {ctx,p,errs}=await freshApp(br);
 await go(p,'video');await p.setInputFiles('#v-file',{name:'test.webm',mimeType:'video/webm',buffer:vid});await p.waitForTimeout(1500);
 const st=await p.evaluate(()=>({png:!document.querySelector('#vx-png').hidden,info:document.querySelector('#vx-info').hidden?'':document.querySelector('#vx-info').textContent}));
 ok(st.png&&!/claude\.ai/.test(st.info),'video: „Standbild“ is offered, no hint to claude.ai ('+JSON.stringify(st)+')');
 const f=await dl(p,()=>p.click('#vx-png')).catch(e=>({name:''}));
 ok(/\.png$/.test(f.name),'video: the still picture is downloaded ('+f.name+')');
 ok(!errs.length,'video: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 15. the Claude build: export through Claude's downloads, import into the browser or account
async function claudeIO(br){
 const {ctx,p,errs}=await ctxOf(br,()=>{window.__saved=[];window.claude={use:async n=>n==='downloads'?{save:async o=>{window.__saved.push(o.filename+'|'+(o.data&&o.data.size))}}:null}});
 await p.goto(CLAUDE+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(3800);
 await seedPut(p,'items',[it('it1','Eintrag 1',1)]);await go(p,'bibliothek');
 await p.click('#lib-exp').catch(()=>{});await p.waitForTimeout(800);
 const s=await p.evaluate(()=>window.__saved);
 ok(s.length===1&&/^courtplan-.*\.courtplan\.json\|\d+$/.test(s[0]),'claude: export goes through Claude’s downloads ('+JSON.stringify(s)+')');
 await impFile(p,'a.courtplan.json',fileOf([it('it8','Aus der App',1)]));await p.click('#io-ok').catch(()=>{});await p.waitForTimeout(400);
 ok(await p.evaluate(k=>/Aus der App/.test(localStorage.getItem(k)||''),LSK),'claude: import works and is kept');
 ok(!errs.length,'claude io: no page errors '+errs.join(' | '));
 await ctx.close();
}

(async()=>{
 const srv=await serve();APP=srv.url+'dist/index.html';CLAUDE=srv.url+'index.html';
 const br=introSeen(await chromium.launch());
 const only=process.argv.includes('--io');
 try{const vid=await makeVideo(br);
  for(const f of [...(only?[]:[migrate,big,full,noIdb,stat,repair]),roundTrip,preview,badFiles,boardOpen,dropFile,single,shareMenu,()=>videoDl(br,vid),claudeIO]){try{await f(br)}catch(e){ok(false,f.name+': '+e.message.split('\n')[0])}}}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL DATA CHECKS PASSED');process.exit(fails?1:0);
})();
