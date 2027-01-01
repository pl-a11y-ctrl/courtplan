// node tests/actions-test.js – the type "Action" in the library (ui) and the fixed actions themselves (data).
// Runs against index.html (build first with ./build.sh). Ends with ALL ACTION CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),path=require('path'),serve=require('./serve');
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
  // the actions filter shows all 37 examples and the own action; search finds an action by its English and its German name
  const shown=()=>p.$$eval('#lib-grid [data-open]',b=>b.map(x=>x.dataset.open));
  const ids=await shown();
  ok(ids.filter(i=>i.startsWith('a-')).length===37&&ids.some(i=>!i.startsWith('a-')),'filter "Actions": 37 examples plus own actions ('+ids.length+' cards)');
  for(const s of ['Pin-Down','Block zum Ball']){await p.fill('#lf-q',s);await p.waitForTimeout(100);const f=await shown();ok(f.includes('a-pindown'),`search "${s}" finds a-pindown (${f.join(' ')})`)}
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

// the fixed actions: complete, inside the court, the ball always with the right player, each step following from the last
const OLD=['s-mikan','s-zigzag','s-weave','s-shell','s-closeout','s-2v1','s-boxout','s-world','s-layup','s-3v3','s-horns','s-5out','s-box','s-zone'];
const EXPECT={'Pick & Roll':10,'Blöcke ohne Ball':12,'Übergaben':4,'Schnitte':8,'Post':3};
function data(){
 const fs=require('fs'),rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
 let A;try{A=new Function(rd('a1.js')+'\n'+rd('a2.js')+'\n'+rd('a9.js')+'\nreturn {SAMPLES,ACATS,LEVELS,nextFrame,normDiagram};')()}
 catch(e){ok(false,'load a1, a2, a9: '+e.message);return}
 const {SAMPLES,ACATS,LEVELS,nextFrame}=A,acts=SAMPLES.filter(s=>s.kind==='action');
 ok(OLD.every((id,i)=>SAMPLES[i]&&SAMPLES[i].id===id)&&SAMPLES.filter(s=>s.kind!=='action').length===OLD.length,'the 14 old examples unchanged, in front');
 for(const [c,n] of Object.entries(EXPECT)){const k=acts.filter(a=>a.cat===c).length;ok(k===n,`${c}: ${n} actions (${k})`)}
 ok(acts.length===37,`37 actions in all (${acts.length})`);
 const ids=acts.map(a=>a.id);ok(new Set(ids).size===ids.length&&ids.every(i=>/^a-[a-z0-9-]+$/.test(i)),'ids unique, a-…');
 ok(new Set(acts.map(a=>a.title)).size===acts.length,'titles unique');
 const IN=(x,y)=>x>=-4&&x<=154&&y>=-4&&y<=144,BALL=new Set(['pass','handoff','shot']);
 for(const a of acts){const bad=[],f0=a.diagram&&a.diagram.frames||[];
  if(!a.sample)bad.push('not marked as example');
  if(!ACATS.includes(a.cat))bad.push('category '+a.cat);if(!LEVELS.includes(a.level))bad.push('level '+a.level);
  if(!/^\S.* – \S/.test(a.title||''))bad.push('title "English – Deutsch"');if(!String(a.desc||'').trim())bad.push('description');
  if(!(a.points&&a.points.length>=3&&a.points.length<=4))bad.push('3 to 4 coaching points');if(!String(a.players||'').trim())bad.push('players');
  if(a.diagram.court!=='half')bad.push('half court');if(!(f0.length>=2&&f0.length<=4))bad.push('2 to 4 steps');
  f0.forEach((f,i)=>{const T=new Map(f.tokens.map(t=>[t.id,t])),ball=f.tokens.find(t=>t.t==='b');let hold=ball?ball.holder:null;
   for(const t of f.tokens)if(!IN(t.x,t.y))bad.push(`step ${i+1}: ${t.id} outside`);
   const L=[...f.lines].sort((p,q)=>(p.order||1)-(q.order||1));
   for(const l of L){if(!T.has(l.from))bad.push(`step ${i+1}: ${l.id} from ${l.from}?`);
    if(l.pts.some(p=>!IN(p[0],p[1])))bad.push(`step ${i+1}: ${l.id} outside`);
    if((l.k==='pass'||l.k==='handoff')&&!T.has(l.to))bad.push(`step ${i+1}: ${l.k} to ${l.to}?`);
    if(l.k==='dribble'||BALL.has(l.k)){if(l.from!==hold)bad.push(`step ${i+1}: ${l.k} by ${l.from}, ball with ${hold}`);if(BALL.has(l.k))hold=l.k==='shot'?null:l.to}}
   const nf=nextFrame(f),nb=nf.tokens.find(t=>t.t==='b');
   if(L.some(l=>l.k==='pass'||l.k==='handoff')&&nb&&nb.holder!==hold&&hold!=null)bad.push(`step ${i+1}: afterwards the ball is with ${nb.holder}, not ${hold}`);
   for(const t of nf.tokens)if(!IN(t.x,t.y))bad.push(`after step ${i+1}: ${t.id} outside`);
   const nx=f0[i+1];if(nx)for(const t of nx.tokens){const e=nf.tokens.find(u=>u.id===t.id);
    if(!e||Math.hypot(e.x-t.x,e.y-t.y)>.3||(t.t==='b'&&e.holder!==t.holder)){bad.push(`step ${i+2}: ${t.id} does not follow from step ${i+1}`);break}}});
  ok(!bad.length,`${a.id}: ${bad.length?bad.join('; '):'ok'}`)}
}

(async()=>{
 data();
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch());
 try{await ui(br)}catch(e){ok(false,'ui run: '+e.message)}
 await br.close();srv.close();
 console.log(fails?`${fails} ACTION CHECKS FAILED`:'ALL ACTION CHECKS PASSED');process.exit(fails?1:0);
})();
