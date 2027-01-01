// node tests/steal-test.js – a defender's run (Laufweg) through a pass: with "Steal: ja" the ball goes to her where she
// meets the pass and moves with her from there; with "Steal: nein", for an attacker's run or a run that misses the pass,
// the pass arrives as before. Ends with ALL STEAL CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),serve=require('./serve');
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const E=new Function(rd('a1.js')+'\nreturn {simulate,nextFrame,normFrame,stealPass,BOFF};')();
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hand=p=>[p[0]+E.BOFF[0],p[1]+E.BOFF[1]];
// o1 passes from left to right to o2; x1 runs from below up through the passing lane
const PASS=[[20,60],[120,60]],RUN=[[70,95],[70,60],[70,25]],X=[70,60];
const frame=(o={})=>({tokens:[{id:'o1',t:'o',n:'1',x:20,y:60},{id:'o2',t:'o',n:'2',x:120,y:60},{id:'x1',t:o.t||'d',n:'X1',x:RUN[0][0],y:RUN[0][1]},
  {id:'b',t:'b',x:20+E.BOFF[0],y:60+E.BOFF[1],holder:'o1'}],
 lines:[{id:'p',k:'pass',c:'o',from:'o1',to:'o2',pts:PASS,order:1},{id:'m',k:o.k||'move',c:'d',from:'x1',pts:o.run||RUN,order:o.order||1,...(o.steal===false?{}:{steal:true})}]});
const track=f=>{const s=E.simulate(f),r=[];for(let t=0;t<=s.T;t+=2){const m=s.at(t);r.push({t,b:m.b,x:m.x1,o2:m.o2})}return {T:s.T,r}};
const withHer=x=>d(x.b,hand(x.x))<=.6;

ok(E.stealPass(frame(),frame().lines[1])?.id==='p','the run crosses the pass: Steal can be chosen');
ok(!E.stealPass(frame({t:'o'}),frame({t:'o'}).lines[1]),'an attacker\'s run: no Steal choice');
ok(!E.stealPass(frame({run:[[70,95],[70,80]]}),frame({run:[[70,95],[70,80]]}).lines[1]),'a run that misses the pass: no Steal choice');
{const {T,r}=track(frame()),c=r.find(withHer);
 ok(!!c,'x1 gets the ball');
 ok(!!c&&c.t<T-100,`on her run, not at its end (${c&&c.t} of ${T} ms)`);
 ok(!!c&&d(c.x,X)<8,`... where she crosses the pass (${c&&Math.round(d(c.x,X))} away)`);
 ok(!!c&&r.slice(r.indexOf(c)).every(withHer),'from there on the ball moves with her');
 ok(r.every(x=>x.b[0]<=X[0]+E.BOFF[0]+1),'the ball never gets past her towards o2');
 const nb=E.nextFrame(frame()).tokens.find(t=>t.id==='b');
 ok(nb.holder==='x1'&&d([nb.x,nb.y],hand(RUN[2]))<.2,`next step: x1 has the ball at the end of her run (${nb.holder})`);}
{const nb=E.nextFrame(frame({steal:false})).tokens.find(t=>t.id==='b');ok(nb.holder==='o2','Steal: nein – o2 catches the pass');}
{const nb=E.nextFrame(frame({t:'o'})).tokens.find(t=>t.id==='b');ok(nb.holder==='o2','an attacker\'s run with steal set takes nothing');}
{const nb=E.nextFrame(frame({order:2})).tokens.find(t=>t.id==='b');ok(nb.holder==='o2','a run that starts after the pass steals nothing');}
{const n=E.normFrame(frame({k:'dribble'}));ok(!('steal' in n.lines[1]),'steal is dropped from lines that are not runs');
 ok(E.normFrame(frame()).lines[1].steal===true,'... and kept on a run');}
{const {r}=track(frame());let mx=0;for(let i=1;i<r.length;i++)mx=Math.max(mx,d(r[i].b,r[i-1].b));
 ok(mx<1.5,`the ball moves smoothly, it never jumps (largest step ${mx.toFixed(2)} in 2 ms)`);}

// ---------- the editor: the choice in the selection box (against index.html, build first with sh build.sh)
async function editor(){
 let chromium;try{({chromium}=require('playwright'))}catch(e){ok(false,'playwright missing: editor checks not run');return}
 const srv=await serve(),br=require('./intro-seen')(await chromium.launch()),p=await (await br.newContext({viewport:{width:1366,height:860}})).newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto(srv.url+'index.html#tafel');
 await p.evaluate(b=>{localStorage.clear();localStorage.setItem('courtplan.board',JSON.stringify(b))},{court:'half',cur:0,frames:[frame({steal:false})]});
 await p.reload();await p.waitForTimeout(500);await p.keyboard.press('v');await p.waitForTimeout(100);
 const scr=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#board'),m=s.getScreenCTM(),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(m);return {x:r.x,y:r.y}},[x,y]);
 const stored=async()=>{await p.waitForTimeout(450);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')).frames[0])};
 const seg=()=>p.evaluate(()=>{const y=document.querySelector('#selbody #s-steal1'),n=document.querySelector('#selbody #s-steal0');
  return y&&n?{yes:y.getAttribute('aria-pressed'),no:n.getAttribute('aria-pressed'),names:y.textContent+'|'+n.textContent,group:y.parentElement.getAttribute('aria-label')}:null});
 const pick=async q=>{const c=await scr(...q);await p.mouse.click(c.x,c.y);await p.waitForTimeout(150)};
 await pick([70,85]);
 const s0=await seg();
 ok(!!s0&&s0.names==='Ja|Nein'&&s0.group==='Steal'&&s0.no==='true','defender\'s run through the pass: the box offers Steal Ja / Nein, Nein at first');
 await p.click('#selbody #s-steal1');
 const f1=await stored();ok(f1.lines.find(l=>l.id==='m').steal===true&&(await seg()).yes==='true','Ja: kept on the run');
 const h=await p.evaluate(f=>nextFrame(f).tokens.find(t=>t.id==='b').holder,f1);ok(h==='x1','Ja: "Neuer Schritt" gives x1 the ball');
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 ok(!('steal' in (await stored()).lines.find(l=>l.id==='m')),'undo takes it back');
 await pick([45,60]);ok(!(await seg()),'the pass itself has no Steal choice');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();
}
editor().then(()=>{console.log(fails?`${fails} STEAL CHECKS FAILED`:'ALL STEAL CHECKS PASSED');process.exit(fails?1:0)},e=>{console.log('FAIL',e.stack);process.exit(1)});
