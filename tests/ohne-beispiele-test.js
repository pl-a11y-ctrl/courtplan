// node tests/ohne-beispiele-test.js – Courtplan brings no exercises, plays or actions of its own: library, picker and video
// list are empty at first and say what to do; the board starts with five players; the template is a plan in words; someone
// who used an older version keeps the own entries, plans and systems, with the names of the examples they used. Nothing of
// the old examples is left in the built files. Ends with ALL NO SAMPLE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),introSeen=require('./intro-seen'),serve=require('./serve');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
(async()=>{
 for(const f of ['index.html','dist/index.html','dist-konto/index.html']){const x=path.join(__dirname,'..',f);if(fs.existsSync(x))ok(!/Mikan|Zickzack-Dribbling|Pin-Down|Spain Pick|Beispiele anzeigen|Nur meine/.test(fs.readFileSync(x,'utf8')),f+': no example left')}
 const srv=await serve(),br=introSeen(await chromium.launch());
 for(const [name,file] of [['app','dist/index.html'],['Claude','index.html']])try{
  const ctx=await br.newContext({viewport:{width:390,height:844}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(srv.url+file+'#tafel');await p.waitForTimeout(700);
  ok(await p.evaluate(()=>document.querySelectorAll('#board .tk.o').length===5&&!document.querySelector('#board .ln')),name+': the board starts with five players, nothing drawn');
  await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(300);
  ok(await p.locator('.card').count()===0&&/Noch nichts in der Bibliothek/.test(await p.textContent('#lib-grid')),name+': the empty library says what to do');
  if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/leer-${name}.png`});
  await p.click('#lf-board');await p.waitForTimeout(200);ok(await p.evaluate(()=>location.hash)==='#tafel',name+': … and leads to the board');
  await p.evaluate(()=>{location.hash='training'});await p.waitForTimeout(300);await p.click('#p-tpl2');await p.waitForTimeout(300);
  ok(await p.locator('#p-blocks .blk').count()===10&&await p.locator('#p-blocks .thb').count()===0,name+': the template has ten blocks in words');
  await p.click('#p-addlib');await p.waitForTimeout(200);ok(/Noch nichts in der Bibliothek/.test(await p.textContent('#pk-list')),name+': the picker says so too');
  ok(!errs.length,name+': no errors '+errs.join());await ctx.close();
  // an older version's data
  const c2=await br.newContext({viewport:{width:1366,height:860}}),q=await c2.newPage(),e2=[];q.on('pageerror',e=>e2.push(e.message));
  await q.addInitScript(d=>{if(!localStorage.getItem('courtplan.data.v1')){localStorage.setItem('courtplan.data.v1',JSON.stringify(d));localStorage.setItem('courtplan.curPlan','"p1"');localStorage.setItem('courtplan.hud','{"v":1,"theme":"dark","lib":{"samples":true}}')}},
   {items:[...require('./uebungen')()],videos:[],plans:[{id:'p1',title:'Alt',date:'2026-12-01',start:'18:00',target:90,team:'',focus:'',notes:'',updated:1,blocks:[{id:'b1',itemId:'s-layup',title:'Korbleger-Linien',cat:'Korbleger',minutes:10,note:''}]}],
    systems:[{id:'y1',title:'Altes System',active:1,updated:1,entries:[{id:'e1',side:'o',grp:'mann',itemId:'s-horns',title:'',call:'Horns',stat:2,note:'',trig:[{id:'t1',w:'Wechsel',t:'',ref:'i:a-slip'}]}]}]});
  await q.goto(srv.url+file+'#training');await q.waitForTimeout(800);
  ok(/Korbleger-Linien/.test(await q.$eval('#p-blocks',e=>e.textContent+[...e.querySelectorAll('input')].map(i=>i.value).join())),name+': an old plan keeps the name and the time');
  await q.click('#p-live');await q.waitForTimeout(200);ok(await q.textContent('#l-title')==='Korbleger-Linien'&&!await q.isVisible('#l-diag'),name+': … and runs in the hall');await q.click('#l-close');
  await q.evaluate(()=>{location.hash='system'});await q.waitForTimeout(300);await q.click('[data-tab=o]');await q.waitForTimeout(150);ok(/Horns – Pick & Roll/.test(await q.textContent('#sy')),name+': an old system keeps the names of its plays');
  await q.evaluate(()=>{location.hash='bibliothek'});await q.waitForTimeout(300);ok(await q.locator('.card').count()===3,name+': the own entries are all there');
  ok(!e2.length,name+': old data, no errors '+e2.join());await c2.close();
 }catch(e){ok(false,name+': '+e.message.split('\n')[0])}
 await br.close();srv.close();console.log(fails?fails+' NO SAMPLE CHECKS FAILED':'ALL NO SAMPLE CHECKS PASSED');process.exit(fails?1:0);
})();
