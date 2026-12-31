// node tests/farben-test.js : light and dark in the settings, and own colours of the court: kept apart for the two schemes,
// saved, reset with undo, and taken over from older settings (build first: sh build.sh).
// Ends with ALL COLOUR CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),errs=[];
 const start=async(hud,scheme='light',vp={width:1280,height:900})=>{const c=await br.newContext({viewport:vp,colorScheme:scheme}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto(srv.url+'index.html#tafel');if(hud){await p.evaluate(h=>localStorage.setItem('courtplan.hud',h),JSON.stringify(hud));await p.reload()}await p.waitForTimeout(400);return p};
 const open=async p=>{await p.keyboard.press('Control+,');await p.waitForTimeout(200)};
 const see=p=>p.evaluate(()=>{const c=s=>getComputedStyle(document.querySelector(s));return {fl:c('#board .fl').fill,ln:c('#board .mk').stroke,st:document.documentElement.dataset.courtStyle,sch:c(':root').colorScheme,warn:(document.querySelector('#cd-warn')||{}).textContent}});
 const theme=async(p,v)=>{await p.click(`#cd-tiles label:has([value=${v}])`);await p.waitForTimeout(250)};
 const colour=async(p,k,v)=>{await p.$eval(`#cd-edb [data-cd=${k}]`,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);await p.waitForTimeout(150)};
 let p=await start();await open(p);
 ok(await p.evaluate(()=>!document.querySelector('[name=h-accent],[name=h-court]')&&[...document.querySelectorAll('#cd-tiles input')].map(e=>e.value+(e.checked?'*':'')).join()==='light,dark,system*'),'settings: light, dark and system; no accent, no court designs');
 ok(await p.evaluate(()=>{const v=q=>getComputedStyle(document.querySelector(q+' .fl')).fill;return v('#cd-tiles label:nth-child(1)')==='rgb(233, 237, 241)'&&v('#cd-tiles label:nth-child(2)')==='rgb(27, 31, 36)'}),'settings: the pictures show light and dark');
 await theme(p,'dark');let s=await see(p);ok(s.sch==='dark'&&s.st==='glas','dark: applies at once');
 ok(await p.evaluate(()=>document.activeElement.value==='dark'),'dark: the choice keeps the focus');
 await p.click('#cd-ed>summary');await p.waitForTimeout(400);
 ok(/dunkle/.test(await p.textContent('#cd-edb .info')),'editor: says that the dark colours change');
 const line0=(await see(p)).ln;await colour(p,'lines','#00ff00');s=await see(p);
 ok(s.ln==='rgb(0, 255, 0)'&&s.st==='glas','editor: the lines change, the floor stays glass '+JSON.stringify(s));
 await colour(p,'floor','#203050');s=await see(p);ok(s.fl==='rgb(32, 48, 80)'&&s.st==='eigen','editor: an own floor is solid');
 await theme(p,'light');s=await see(p);ok(s.sch==='light'&&s.st==='glas'&&s.ln!=='rgb(0, 255, 0)','light: keeps its own colours '+JSON.stringify(s));
 ok(/helle/.test(await p.textContent('#cd-edb .info')),'editor: now the light colours');
 await p.click('#cd-edb label:has([data-cd=t3-on])');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>document.querySelector('#cd-edb [data-cd=t3]').disabled&&document.activeElement.dataset.cd==='t3-on'),'editor: the three-point area can go without colour');
 await p.click('#cd-edb label:has([data-cd=t3-on])');await colour(p,'ink','#e9edf0');ok(/Schwer zu erkennen: Angriff/.test((await see(p)).warn),'editor: warns of colours that are hard to see');
 await p.reload();await p.waitForTimeout(400);await open(p);await theme(p,'dark');s=await see(p);ok(s.fl==='rgb(32, 48, 80)'&&s.ln==='rgb(0, 255, 0)','saved: still there after a reload');
 await p.click('#cd-ed>summary');await p.waitForTimeout(400);await p.click('[data-hact=cd-reset]');await p.waitForTimeout(250);s=await see(p);
 ok(s.st==='glas'&&s.ln===line0&&s.sch==='dark'&&!await p.$('[data-hact=cd-reset]'),'reset: the standard again, dark stays');
 await p.click('#toast .tb');await p.waitForTimeout(250);ok((await see(p)).fl==='rgb(32, 48, 80)','reset: undo');
 await theme(p,'system');await p.emulateMedia({colorScheme:'light'});await p.waitForTimeout(300);
 ok((await see(p)).st==='glas'&&/helle/.test(await p.textContent('#cd-edb .info')),'system: the editor follows the device');
 await p.context().close();
 // older settings: own colours were single ones, designs and accents could be picked
 p=await start({v:1,theme:'dark',accent:'blau',board:{court:'myabc1',std:2,mine:[{id:'myabc1',base:'wood',name:'Alt',floor:'#112233',oob:'#445566',paint:null,t3:null,lines:'#ffffff',ink:'#ffffff',def:'#ff9b8f',free:'#9cc7ff',lw:'k',pk:1}]}});
 s=await see(p);ok(s.fl==='rgb(17, 34, 51)'&&s.st==='eigen'&&s.sch==='dark','older settings: own colours stay');
 ok(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--acc-d').trim()==='#f0874f'),'older settings: the accent is orange again');
 await open(p);await p.click('#cd-ed>summary');await p.waitForTimeout(400);await colour(p,'floor','#000000');await theme(p,'light');ok((await see(p)).fl==='rgb(17, 34, 51)','older settings: a change then counts for one scheme only');await p.context().close();
 p=await start({v:1,board:{court:'x',mine:[{id:'mybad',floor:['#111111'],lines:['#zzzzzz','#ffffff'],ink:7}]}});ok((await see(p)).st==='glas','broken settings: the standard');await p.context().close();
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();console.log(fails?fails+' FAILED':'ALL COLOUR CHECKS PASSED');process.exit(fails?1:0);
})();
