// node tests/actions-test.js – the type "Action" in the library.
// Runs against index.html (build first with ./build.sh). Ends with ALL ACTION CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

async function ui(br){
 const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push('pageerror '+e.message));
 await p.goto(URL+'#bibliothek');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(400);
 const btn=p.locator('#lf-kind [data-k="action"]');
 ok(await btn.count()===1&&(await btn.textContent()).trim()==='Actions','library: type filter "Actions"');
 // an own action: type and category in the save form
 await p.goto(URL+'#tafel');await p.waitForTimeout(300);await p.click('#b-save');await p.click('#f-new');await p.click('#b-save');
 const hasAction=await p.locator('#f-kind option[value="action"]').count();
 ok(hasAction===1,'save form: type "Action"');
 if(hasAction){
  await p.selectOption('#f-kind','action');await p.waitForTimeout(50);
  const cats=await p.$$eval('#f-cat option',o=>o.map(x=>x.textContent));
  ok(cats.join('|')==='Pick & Roll|Blöcke ohne Ball|Übergaben|Schnitte|Post','save form: categories of the type Action '+cats.join('|'));
  await p.fill('#f-title','Test-Action');await p.click('#f-save');await p.waitForTimeout(200);
  await p.goto(URL+'#bibliothek');await p.waitForTimeout(200);
  await p.click('#lf-kind [data-k="action"]');await p.waitForTimeout(100);
  const card=p.locator('#lib-grid .card',{hasText:'Test-Action'});
  ok(await card.count()===1,'library: own action under "Actions"');
  ok(await card.count()===1&&(await card.locator('.k').textContent()).trim()==='Action · Pick & Roll','card: "Action · Pick & Roll"');
  // open it on the board again: still an action with its category
  if(await card.count()===1){await card.click();await p.waitForTimeout(150);await p.click('#m-board');await p.waitForTimeout(200);
   ok(await p.inputValue('#f-kind')==='action'&&await p.inputValue('#f-cat')==='Pick & Roll','reopened copy: type Action, category Pick & Roll')}
  // a category of another type is dropped when the filter switches to actions
  await p.goto(URL+'#bibliothek');await p.waitForTimeout(200);
  await p.click('#lf-kind [data-k="all"]');await p.selectOption('#lf-cat','Wurf');await p.click('#lf-kind [data-k="action"]');await p.waitForTimeout(100);
  ok(await p.inputValue('#lf-cat')==='','category filter "Wurf" resets on "Actions"');
  // the actions filter shows the own action and nothing else; search finds it
  const shown=()=>p.$$eval('#lib-grid [data-open]',b=>b.length);
  ok(await shown()===1,'filter "Actions": the own action only');
  for(const [q,n] of [['test-act',1],['Pin-Down',0]]){await p.fill('#lf-q',q);await p.waitForTimeout(100);ok(await shown()===n,`search "${q}": ${n}`)}
  await p.fill('#lf-q','');await p.waitForTimeout(100);
  // into a new training plan: the block keeps the category
  await p.click('#lib-grid .card:has-text("Test-Action")');await p.waitForTimeout(150);await p.click('#m-newplan');await p.waitForTimeout(300);
  const bc=await p.$$eval('#v-training select[data-f="cat"]',s=>s.map(x=>x.value));
  ok(bc.includes('Pick & Roll'),'training plan: block category Pick & Roll '+bc.join('|'));
 }
 // an old draft of a drill loads with the drill categories
 await p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board'));b.meta={...b.meta,kind:'drill',cat:'Dribbling'};localStorage.setItem('courtplan.board',JSON.stringify(b))});
 await p.goto(URL+'#tafel');await p.reload();await p.waitForTimeout(300);
 const dc=await p.$$eval('#f-cat option',o=>o.map(x=>x.textContent));
 ok(await p.inputValue('#f-kind')==='drill'&&await p.inputValue('#f-cat')==='Dribbling'&&dc.includes('Dribbling')&&!dc.includes('Post'),'old drill draft: type and category kept');
 ok(!errs.length,'no page errors '+errs.join(' '));
 await ctx.close();
 // phone: the type buttons fit
 const ph=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}),q=await ph.newPage();
 await q.goto(URL+'#bibliothek');await q.waitForTimeout(300);
 const sw=await q.evaluate(()=>document.documentElement.scrollWidth);
 ok(sw<=390,'phone 390 px: no sideways scrolling ('+sw+' px)');
 await ph.close();
}

(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch());
 try{await ui(br)}catch(e){ok(false,'ui run: '+e.message)}
 await br.close();srv.close();
 console.log(fails?`${fails} ACTION CHECKS FAILED`:'ALL ACTION CHECKS PASSED');process.exit(fails?1:0);
})();
