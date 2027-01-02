// node tests/spielsystem-test.js – the area „Spielsystem“: an older database gets its new list without losing anything;
// a system with plays from the library, rules, triggers, status, order, roles; a play drawn for a group; the sheet for the
// bench and on paper; sharing, import, copies; deleted library entries; the Claude build. Build first: sh build.sh.
// Ends with ALL SYSTEM CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve'),fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const play={id:'own1',kind:'play',title:'Mein Spielzug',cat:'Angriff Zone',level:'U14',players:'5',minutes:10,desc:'',points:[],diagram:{court:'half',frames:[{tokens:[{id:'o1',t:'o',n:'1',x:75,y:96}],lines:[]}]},updated:1700000000000};
const plan={id:'pl1',title:'Plan',date:'2026-02-03',start:'18:00',team:'',target:90,focus:'',notes:'',blocks:[{id:'b1',itemId:'own1',title:'Mein Spielzug',cat:'Angriff Zone',minutes:10,note:''}],updated:1};
// every system in the database of the app
const stored=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('courtplan');q.onsuccess=()=>{const d=q.result,t=d.transaction(['items','plans','systems']),o={v:d.version};for(const s of ['items','plans','systems'])t.objectStore(s).getAll().onsuccess=e=>{o[s]=e.target.result};t.oncomplete=()=>{d.close();r(o)}}}));
const open=async(br,url,opt={})=>{const c=await br.newContext({viewport:{width:1280,height:900},acceptDownloads:true,...opt}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.errs=errs;await p.goto(url);await p.waitForTimeout(600);return p};
const T=(p,s)=>p.locator(s).innerText();
const dlg0=p=>p.waitForFunction(()=>!document.querySelector('#dlg').open);

async function main(br,url){
 // a database as the version before left it: three lists, no „systems“
 const c=await br.newContext({viewport:{width:1280,height:900},acceptDownloads:true}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url.replace('index.html','fonts/fonts.css'));
 await p.evaluate(([i,l])=>new Promise(r=>{const q=indexedDB.open('courtplan',1);q.onupgradeneeded=()=>{const d=q.result;for(const c of ['items','plans','videos'])d.createObjectStore(c,{keyPath:'id'});d.createObjectStore('meta').put(true,'migrated');const t=q.transaction;for(const o of i)t.objectStore('items').put(o);t.objectStore('plans').put(l)};q.onsuccess=()=>{q.result.close();r()}}),[[play,...require('./uebungen')()],plan]);
 await p.goto(url+'#system');await p.waitForTimeout(700);
 let d=await stored(p);ok(d.v===2&&d.items.length===4&&d.plans.length===1&&d.systems.length===0,'older database: the new list is there, entries and plans are kept');
 ok(/Noch kein Spielsystem/.test(await T(p,'#sy')),'empty: says what the area is for');
 // a new system starts with its name
 await p.click('#sy-new2');ok(await p.evaluate(()=>document.activeElement.id)==='sy-title','new: the name can be typed at once');
 await p.keyboard.type('U14 Test');await p.fill('[data-yf=principles]','Tempo\n\nErst Zone');await p.fill('[data-role="0"][data-s=o]','Aufbau');
 ok(await p.locator('.syprin li').count()===2&&/U14 Test/.test(await T(p,'.sylist')),'principles and name show at once');
 // a play from the library: what goes with the group comes first
 await p.click('[data-tab=o]');await p.click('.syfree [data-add=zone]');
 const first=await T(p,'#pk-list li:first-child b');ok(first==='Mein Spielzug','picker: the category that fits comes first ('+first+')');
 ok(!/Übung ·/.test(await T(p,'#pk-list')),'picker: no exercises');
 await p.click('#pk-list [data-add=own1]');await p.fill('#pk-q','horns');await p.click('#pk-list [data-add=t-horns]');await p.click('#dlg [data-close]');await dlg0(p);await p.waitForTimeout(100);
 ok(await p.locator('.sye[data-e]').count()===2&&/Zuletzt eingeplant: 03\.02\./.test(await T(p,'#sy')),'linked: two rows, and when it was last in a plan');
 // call and triggers
 await p.click('.sye:first-child [data-edit]');await p.fill('[data-ef=call]','Zone');await p.click('[data-sug="Ballgewinn"]');
 ok(await p.evaluate(()=>document.activeElement.dataset.tf)==='t','suggestion: fills „Wenn“, then „Dann“ is next');
 await p.keyboard.type('schnell nach vorn');await p.click('#sy-tadd');await p.selectOption('#sy-tl li:nth-child(2) [data-tf=ref]','i:t-horns');
 ok(/Horns Test/.test(await p.inputValue('#sy-tl li:nth-child(2) [data-tf=t]')),'link: brings its title along');
 await p.fill('#sy-tl li:nth-child(2) [data-tf=w]','sie wechseln');await p.click('#sy-tadd');await p.click('#dlg .pri[data-close]');await dlg0(p);await p.waitForTimeout(100);
 ok(await p.locator('.sye:first-child .sywd').count()===2,'triggers: the empty one is gone, two show in the row');
 ok(await p.evaluate(()=>document.activeElement.dataset.k||'').then(k=>k[0]==='m'),'the focus is back on the button of the entry');
 await p.click('.sylk');ok(await p.locator('#dlg #m-play').count()===1,'the answer opens the action from the library');await p.click('#dlg [data-close]');await dlg0(p);
 // status and order
 await p.selectOption('.sye:first-child [data-stat]','2');ok(/Sitzt/.test(await T(p,'.sye:first-child .systat span')),'status: changed in the row');
 const order=()=>p.$$eval('.sye[data-e] h3',e=>e.map(x=>x.textContent[0]).join(''));
 const o0=await order();await p.focus('.sye:first-child .bgrip');await p.keyboard.press('ArrowDown');await p.waitForTimeout(450);ok(await order()===[...o0].reverse().join(''),'order: arrow keys on the grip');
 ok(await p.evaluate(()=>document.activeElement.className)==='bgrip','order: the focus stays on the grip');
 const g=await p.locator('.sye:first-child .bgrip').boundingBox(),r2=await p.locator('.sye:nth-child(2)').boundingBox();
 await p.mouse.move(g.x+9,g.y+9);await p.mouse.down();await p.mouse.move(g.x+9,r2.y+r2.height,{steps:6});await p.waitForTimeout(150);await p.mouse.up();await p.waitForTimeout(450);ok(await order()===o0,'order: dragged by the grip');
 // a rule; an empty one leaves nothing
 await p.click('[data-tab=d]');await p.click('.syfree [data-add=pnr]');await p.click('#sy-prule');await p.fill('#sy-et','Nach außen drängen');await p.keyboard.press('Escape');await dlg0(p);
 await p.click('[data-rule=pnr]');await p.keyboard.press('Escape');await dlg0(p);await p.waitForTimeout(100);ok(await p.locator('.sye[data-e]').count()===1,'rule: one is there, the empty one is not');
 await p.click('[data-edit]');await p.selectOption('[data-ef=grp]','d:press');await p.keyboard.press('Escape');await dlg0(p);await p.waitForTimeout(100);ok(/^Presse/.test(await T(p,'.sypane')),'rule: moved to another group');
 await p.click('[data-tab=t]');await p.click('[data-gen=o]');await p.click('[data-sug="letzter Angriff"]');await p.keyboard.type('Horns');await p.keyboard.press('Escape');await dlg0(p);await p.waitForTimeout(100);
 ok(/Gilt immer[\s\S]*letzter Angriff[\s\S]*Ballgewinn/.test(await T(p,'#sy')),'all triggers in one place');
 // drawn for a group
 await p.click('[data-tab=o]');await p.click('.syfree [data-add=press]');await p.click('#sy-pdraw');await p.waitForTimeout(400);
 await p.reload();await p.waitForTimeout(700);await p.click('#b-save');ok(/Spielsystem/.test(await T(p,'#ed-info')),'draw: the save window says where the play goes, also after a reload');
 await p.fill('#f-title','Pressbrecher');await p.click('#f-save');await p.waitForTimeout(300);await p.evaluate(()=>{if(document.querySelector('#savedlg').open)document.querySelector('#save-x').click();location.hash='system'});await p.waitForTimeout(400);
 ok(/Gegen Presse[\s\S]*Pressbrecher/.test(await T(p,'#sy')),'draw: the saved play stands in its group');
 await p.reload();await p.waitForTimeout(700);d=await stored(p);const y=d.systems[0];
 ok(d.systems.length===1&&y.title==='U14 Test'&&y.entries.length===4&&y.roles[0].o==='Aufbau'&&y.trig.o.length===1&&y.updated>0,'kept: everything is in the database after a reload');
 // the sheet
 await p.click('#sy-sheet');ok(/Zone[\s\S]*Mein Spielzug[\s\S]*Nach außen drängen/.test(await T(p,'#sysheet')),'sheet: call, title and the defence');
 await p.emulateMedia({media:'print',colorScheme:'dark'});
 const pr=await p.evaluate(()=>({top:getComputedStyle(document.querySelector('.top')).display,bg:getComputedStyle(document.body).backgroundColor,ink:getComputedStyle(document.querySelector('.sybig')).color,no:getComputedStyle(document.querySelector('.syno')).display,fade:getComputedStyle(document.querySelector('#sysheet')).animationName}));
 ok(pr.top==='none'&&pr.no==='none'&&pr.fade==='none'&&pr.bg==='rgb(255, 255, 255)'&&/^rgb\((\d|[1-4]\d), /.test(pr.ink),'paper: only the sheet, dark on white '+JSON.stringify(pr));
 if(process.env.SHOTS)fs.writeFileSync(process.env.SHOTS+'/blatt.pdf',await p.pdf({format:'A4'}));
 await p.emulateMedia({media:'screen'});await p.keyboard.press('Escape');ok(await p.locator('#sysheet').isHidden()&&await p.evaluate(()=>document.activeElement.id)==='sy-sheet','sheet: Escape closes it');
 await p.click('#sy-sheet');await p.goBack();await p.waitForTimeout(200);ok(await p.locator('#sysheet').isHidden()&&p.url().endsWith('#system'),'sheet: Zurück closes it');
 // shared: takes the own plays along; comes back as a copy with its own links
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#sy-share')]),txt=fs.readFileSync(await dl.path(),'utf8'),f=JSON.parse(txt);
 ok(f.systems.length===1&&f.items.map(i=>i.title).sort().join()==='Horns Test,Mein Spielzug,Pressbrecher'&&!f.plans.length,'share: the system with its plays, no plans');
 const imp=async(btn,t=txt)=>{await p.setInputFiles('#imp-file',{name:'a.courtplan.json',mimeType:'application/json',buffer:Buffer.from(t)});await p.waitForTimeout(300);const s=await T(p,'#iodlg');if(btn)await p.click(btn);await p.waitForTimeout(300);return s};
 ok(/1 Spielsystem/.test(await imp('#io-copy')),'import: the preview names the system');d=await stored(p);const cp=d.systems.find(s=>s.id!==y.id),ids=cp.entries.map(e=>e.itemId);
 ok(cp.title==='U14 Test (Kopie)'&&!ids.includes('own1')&&!ids.includes('t-horns')&&ids.filter(Boolean).every(i=>d.items.some(x=>x.id===i)),'copy: links go to the copied plays');
 ok(/Aktuell\s+U14 Test\s/.test(await T(p,'.sylist')),'copy: does not take the place of the current system');
 await imp('#io-ok',JSON.stringify({app:'courtplan',format:1,items:[],plans:[],videos:[],systems:[{id:'bad',title:5,entries:[{id:'x',side:'__proto__',grp:'a'},{id:'e1',side:'d',grp:'post',title:'Vorne',stat:9,trig:'no'},null],trig:7,roles:'x',active:9e15}]}));
 d=await stored(p);const b=d.systems.find(s=>s.id==='bad');ok(b&&b.entries.length===1&&b.entries[0].stat===0&&b.roles.length===5&&b.active===0,'import: broken parts are left out');
 // gone from the library
 await p.evaluate(()=>document.querySelector('.sylist [aria-current=true]').click());await p.click('.thb[data-view=own1]');await p.click('#m-del');await p.waitForTimeout(300);
 ok(/Mein Spielzug[\s\S]*Nicht mehr in der Bibliothek/.test(await T(p,'#sy')),'library entry deleted: title and triggers stay, with a note');
 // delete and take back
 await p.click('#sy-del');await p.waitForTimeout(200);ok((await stored(p)).systems.length===2,'delete');await p.click('#toast button');await p.waitForTimeout(300);
 ok((await stored(p)).systems.length===3&&/Aktuell\s+U14 Test\s/.test(await T(p,'.sylist')),'delete: taken back, and current again');
 ok(!errs.length,'no page errors '+errs.join(' | '));await c.close();
}
async function claude(br,url){
 const p=await open(br,url+'#system');await p.click('#sy-smp');await p.waitForTimeout(300);
 ok(await p.locator('.sye[data-e]').count()===5,'Claude build: the example is there');
 await p.click('#sy-sheet');ok(await p.locator('#sb-print').count()===0&&await p.locator('#sb-copy').count()===1,'Claude build: no print button, printing is not possible there');
 await p.reload();await p.waitForTimeout(600);ok(await p.locator('.sye[data-e]').count()===5,'Claude build: kept in the browser');ok(!p.errs.length,'Claude build: no page errors '+p.errs.join());
}
(async()=>{const srv=await serve(),br=introSeen(await chromium.launch());
 await Promise.all([main(br,srv.url+'dist/index.html'),claude(br,srv.url+'index.html')].map(x=>x.catch(e=>ok(false,'run: '+e.message.split('\n').slice(0,4).join(' ')))));
 await br.close();srv.close();console.log(fails?`${fails} SYSTEM CHECKS FAILED`:'ALL SYSTEM CHECKS PASSED');process.exit(fails?1:0)})();
