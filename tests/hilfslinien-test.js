// node tests/hilfslinien-test.js – imaginary lines for orientation (Korb-Korb-Linie, Freiwurflinie verlängert,
// Zonenlinien verlängert, Ball-Korb-Linie), chosen for each step: shown on the board, in the step pictures and in saved
// plays, taken over by a new step, switched off in a single step, copied to all steps, mirrored on the full court, and
// never in the way of drawing. Runs against index.html (build first with sh build.sh). Ends with ALL GUIDE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const near=(a,b,e=.6)=>Math.abs(a[0]-b[0])<=e&&Math.abs(a[1]-b[1])<=e;
// the segments of the guide path in an element: [[x1,y1],[x2,y2]] each
const segs=(p,sel)=>p.evaluate(sel=>{const g=[...document.querySelectorAll(sel+' .gl')];if(!g.length)return [];
 const n=(g.map(x=>x.getAttribute('d')).join('').match(/-?[\d.]+/g)||[]).map(Number),r=[];for(let i=0;i+3<n.length;i+=4)r.push([[n[i],n[i+1]],[n[i+2],n[i+3]]]);return r},sel);
const has=(S,a,b)=>S.some(([p,q])=>(near(p,a)&&near(q,b))||(near(p,b)&&near(q,a)));
const board=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')||'null'));
const checked=p=>p.evaluate(()=>[...document.querySelectorAll('#guides [data-g]')].filter(x=>x.checked).map(x=>x.dataset.g).join(','));
const tick=async(p,id)=>{await p.click(`#guides [data-g="${id}"]`);await p.waitForTimeout(450)};

(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch());
 try{
  const ctx=await br.newContext({viewport:{width:1366,height:860},deviceScaleFactor:1}),p=await ctx.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
  // start from an empty board with one step (the first start shows an example play)
  await p.evaluate(()=>newBoard());await p.waitForTimeout(450);

  // the section in the side panel
  const names=await p.evaluate(()=>[...document.querySelectorAll('#guides label')].map(l=>l.textContent.trim()).join(' | '));
  ok(names==='Korb-Korb-Linie | Freiwurflinie verlängert | Zonenlinien verlängert | Ball-Korb-Linie','side panel: section „Hilfslinien“ with four lines ('+names+')');
  ok(await p.evaluate(()=>{const s=document.querySelector('#side-tafel [data-sec="hilfslinien"]');return !!s&&s.open&&!s.closest('[hidden]')}),'side panel: the section is open and on screen');
  ok(!(await segs(p,'#layer')).length,'board: no guide at first');

  // one line, then three
  await tick(p,'kk');let S=await segs(p,'#layer');
  ok(has(S,[75,18],[75,140]),'Korb-Korb-Linie: from the rim to the middle line ('+JSON.stringify(S)+')');
  let b=await board(p);ok(JSON.stringify(b.frames[0].guides)==='["kk"]','saved with the step ('+JSON.stringify(b.frames[0].guides)+')');
  await tick(p,'fw');await tick(p,'zl');S=await segs(p,'#layer');
  ok(has(S,[0,58],[50.5,58])&&has(S,[99.5,58],[150,58])&&!has(S,[50.5,58],[99.5,58]),'Freiwurflinie verlängert: both sides out to the sidelines, the real line itself stays as it is');
  ok(has(S,[50.5,58],[50.5,140])&&has(S,[99.5,58],[99.5,140]),'Zonenlinien verlängert: from the free-throw line to the middle line');
  ok(await p.evaluate(()=>{const g=document.querySelector('#layer .gl');return !!g&&getComputedStyle(g).pointerEvents==='none'&&!!getComputedStyle(g).strokeDasharray.match(/\d/)}),'guides are dashed and let every touch through');
  ok(await p.evaluate(()=>{const l=document.querySelector('#layer'),g=l.querySelector('.gl'),f=l.querySelector('[data-tk],[data-ln]');return !!g&&(!f||!!(g.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING))}),'guides lie under the figures and lines');
  ok((await segs(p,'.fth[data-fi="0"]')).length>0,'the picture of the step shows them too');

  // a new step takes them over; switched off there, they stay in step 1
  await p.click('#f-add');await p.waitForTimeout(450);
  ok(await checked(p)==='kk,fw,zl'&&has(await segs(p,'#layer'),[75,18],[75,140]),'new step: takes over the guides ('+await checked(p)+')');
  await tick(p,'kk');
  ok(await checked(p)==='fw,zl'&&!has(await segs(p,'#layer'),[75,18],[75,140]),'step 2: Korb-Korb-Linie switched off only here');
  await p.click('#f-prev');await p.waitForTimeout(300);
  ok(await checked(p)==='kk,fw,zl'&&has(await segs(p,'#layer'),[75,18],[75,140]),'step 1: still has the Korb-Korb-Linie ('+await checked(p)+')');
  b=await board(p);ok(JSON.stringify(b.frames.map(f=>f.guides))==='[["kk","fw","zl"],["fw","zl"]]','saved per step ('+JSON.stringify(b.frames.map(f=>f.guides))+')');

  // only in one step: everything off in step 2
  await p.click('#f-next');await p.waitForTimeout(300);await tick(p,'fw');await tick(p,'zl');
  ok(!(await segs(p,'#layer')).length&&!(await segs(p,'.fth[data-fi="1"]')).length&&(await segs(p,'.fth[data-fi="0"]')).length>0,'only in one step: step 2 shows none, step 1 keeps them');
  b=await board(p);ok(!('guides' in b.frames[1]),'a step without guides saves none');

  // copied to all steps from step 1
  await p.click('#f-prev');await p.waitForTimeout(300);
  ok(await p.isEnabled('#g-all'),'„Für alle Schritte übernehmen“ can be used while steps differ');
  await p.click('#g-all');await p.waitForTimeout(450);b=await board(p);
  ok(JSON.stringify(b.frames.map(f=>f.guides))==='[["kk","fw","zl"],["kk","fw","zl"]]','„Für alle Schritte übernehmen“ gives every step the guides of this one');
  ok(await p.isDisabled('#g-all'),'… and then has nothing left to do');
  await p.keyboard.press('Control+z');await p.waitForTimeout(450);b=await board(p);
  ok(JSON.stringify(b.frames.map(f=>f.guides||[]))==='[["kk","fw","zl"],[]]','undo takes it back');

  // the ball–basket line follows the ball
  await p.selectOption('#pre-o','5-Out');await p.waitForTimeout(450);
  await tick(p,'bk');S=await segs(p,'#layer');
  const ball=await p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board')),t=b.frames[b.cur].tokens.find(x=>x.t==='b');return t?[t.x,t.y]:null});
  const bk=ball&&S.find(([a])=>near(a,ball,.05));
  ok(!!bk&&Math.abs(Math.hypot(bk[1][0]-75,bk[1][1]-15.75)-2.25)<.1,'Ball-Korb-Linie: from the ball to the rim ('+JSON.stringify(ball)+' → '+JSON.stringify(bk&&bk[1])+')');
  // play: the guides of the step stay on, the ball line goes with the ball
  await p.click('#f-play');await p.waitForTimeout(350);
  ok((await segs(p,'#layer')).length>0,'while playing, the guides of the step stay on');
  await p.click('#f-play');await p.waitForTimeout(300);

  // they never get in the way: a run drawn across the Korb-Korb-Linie
  const n0=(await board(p)).frames[(await board(p)).cur].lines.length;
  await p.keyboard.press('l');const r=await p.evaluate(()=>{const s=document.querySelector('#board'),m=s.getScreenCTM(),q=(x,y)=>{const t=new DOMPoint(x,y).matrixTransform(m);return {x:Math.round(t.x),y:Math.round(t.y)}};return [q(60,110),q(90,112)]});
  await p.mouse.move(r[0].x,r[0].y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(r[0].x+(r[1].x-r[0].x)*i/8,r[0].y+(r[1].y-r[0].y)*i/8);await p.mouse.up();await p.waitForTimeout(450);
  ok((await board(p)).frames[(await board(p)).cur].lines.length===n0+1,'drawing across a guide works as before');
  await p.keyboard.press('Escape');

  // full court: mirrored onto both halves
  await p.click('[data-court="full"]');await p.waitForTimeout(450);S=await segs(p,'#layer');
  ok(has(S,[18,75],[140,75])&&has(S,[262,75],[140,75]),'full court: Korb-Korb-Linie from rim to rim');
  ok(has(S,[58,0],[58,50.5])&&has(S,[222,99.5],[222,150])&&has(S,[58,50.5],[140,50.5])&&has(S,[222,99.5],[140,99.5]),'full court: free-throw and lane lines extended on both halves');

  // saved plays and imports: only the known lines, each once
  const g=await p.evaluate(()=>JSON.stringify(normDiagram({court:'half',frames:[{tokens:[],lines:[],guides:['zl','<img src=x onerror=alert(1)>','kk','zl',5]},{tokens:[],lines:[],guides:'kk'}]}).frames.map(f=>f.guides||null)));
  ok(g==='[["kk","zl"],null]','import: unknown entries are dropped, the order is fixed ('+g+')');
  ok(await p.evaluate(()=>/class="gl"/.test(diagramSVG({court:'half',frames:[{tokens:[],lines:[],guides:['kk']}]}))),'library pictures show the guides of a saved play');
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await ctx.close();

  // phone: the section is there below the court
  const ph=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),q=await ph.newPage(),e2=[];q.on('pageerror',e=>e2.push(e.message));
  await q.goto(URL+'#tafel');await q.evaluate(()=>localStorage.clear());await q.reload();await q.waitForTimeout(500);
  await q.locator('#guides [data-g="kk"]').scrollIntoViewIfNeeded();await q.locator('#guides [data-g="kk"]').tap();await q.waitForTimeout(400);
  ok(has(await segs(q,'#layer'),[75,18],[75,140]),'phone: a tap on „Korb-Korb-Linie“ shows it');
  ok(!e2.length,'phone: no page errors '+e2.join(' | '));
  await ph.close();
 }catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL GUIDE CHECKS PASSED');process.exit(fails?1:0);
})();
