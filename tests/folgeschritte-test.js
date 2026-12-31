// node tests/folgeschritte-test.js – the setting „Kleine Änderungen in Folgeschritte“ (off by default): a small nudge or
// turn of a figure in one step is made in the later steps too; big moves are not; undo takes it all back (build first: sh build.sh).
// Ends with ALL CARRY CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const near=(a,b,e=.15)=>Math.abs(a-b)<=e;
const board=p=>p.waitForTimeout(450).then(()=>p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board'));return {cur:b.cur,frames:b.frames}}));
const scr=(p,x,y)=>p.evaluate(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.querySelector('#board').getScreenCTM());return {x:q.x,y:q.y}},[x,y]);
const tok=(S,f,id='o1')=>S.frames[f].tokens.find(t=>t.id===id);
(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=introSeen(await chromium.launch());
 try{
  const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);await p.evaluate(()=>newBoard());await p.waitForTimeout(300);
  const drag=async(a,b)=>{const A=await scr(p,a[0],a[1]),Q=await scr(p,b[0],b[1]);await p.mouse.move(A.x,A.y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(A.x+(Q.x-A.x)*i/8,A.y+(Q.y-A.y)*i/8);await p.mouse.up()};
  await p.keyboard.press('a');const c=await scr(p,75,90);await p.mouse.click(c.x,c.y);
  await p.click('#f-add');await p.waitForTimeout(300);await p.click('#f-add');await p.waitForTimeout(300);
  await p.click('#f-prev');await p.click('#f-prev');await p.waitForTimeout(300);
  await p.evaluate(()=>{document.activeElement.blur();setTool('sel')});
  ok(!(await p.isChecked('#f-carry',{timeout:2000}).catch(()=>false)),'setting: off by default');
  let S=await board(p);ok(S.cur===0&&S.frames.length===3,'setup: three steps, on the first');
  // off: a nudge stays in its step
  await drag([75,90],[78,90]);S=await board(p);
  ok(near(tok(S,0).x,78,.3)&&near(tok(S,1).x,75,.01)&&near(tok(S,2).x,75,.01),'off: the nudge stays in step 1 ('+S.frames.map(f=>f.tokens[0].x)+')');
  await p.evaluate(()=>doUndo());
  // on
  await p.evaluate(()=>{document.querySelector('[data-sec="folgeschritte"]').open=true});await p.check('#f-carry');
  await drag([75,90],[78,92]);S=await board(p);
  ok([0,1,2].every(i=>near(tok(S,i).x,78,.3)&&near(tok(S,i).y,92,.3)),'on: a small nudge is made in all later steps ('+S.frames.map(f=>f.tokens[0].x+','+f.tokens[0].y)+')');
  await p.evaluate(()=>doUndo());S=await board(p);
  ok([0,1,2].every(i=>near(tok(S,i).x,75,.01)),'undo takes it back in every step');
  await drag([75,90],[100,90]);S=await board(p);
  ok(near(tok(S,0).x,100,.3)&&near(tok(S,1).x,75,.01),'a big move is not carried ('+S.frames.map(f=>f.tokens[0].x)+')');
  await p.evaluate(()=>doUndo());
  // a small turn
  await p.mouse.click(5,5);await p.mouse.move((await scr(p,75,90)).x,(await scr(p,75,90)).y);await p.waitForTimeout(150);
  const hp=await p.evaluate(()=>{const r=document.querySelector('#board .tk.o .rha').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
  const fq=await scr(p,75+12*Math.cos(-70*Math.PI/180),90+12*Math.sin(-70*Math.PI/180));
  await p.mouse.move(hp.x,hp.y);await p.mouse.down();await p.mouse.move((hp.x+fq.x)/2,(hp.y+fq.y)/2);await p.mouse.move(fq.x,fq.y);await p.mouse.up();
  S=await board(p);const a0=tok(S,0).a;
  ok(typeof a0==='number'&&near(a0,-70,6)&&[1,2].every(i=>near(tok(S,i).a,a0,6)),'on: a small turn (-90 to -70) is made in later steps ('+S.frames.map(f=>f.tokens[0].a)+')');
  await p.reload();await p.waitForTimeout(500);
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.carry'))===true&&document.querySelector('#f-carry').checked),'setting is kept after a reload');
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await ctx.close();
 }catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL CARRY CHECKS PASSED');process.exit(fails?1:0);
})();
