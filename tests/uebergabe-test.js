// node tests/uebergabe-test.js – a hand-off (Übergabe) placed on a team mate's run (Laufweg): its end snaps onto the run,
// it takes the run's number, and the ball changes hands when the runner comes by that point; from there it moves with
// her. A hand-off to the player herself stays as it was: she comes to the ball. The editor part runs against index.html
// (build first with sh build.sh). Ends with ALL HANDOFF CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),serve=require('./serve');
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const E=new Function(rd('a1.js')+'\nreturn {simulate,nextFrame,autoOrder,BOFF,BESIDE,rawPath,walker,along};')();
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hand=p=>[p[0]+E.BOFF[0],p[1]+E.BOFF[1]],r1=x=>Math.round(x*10)/10;
// o1 has the ball at (90,52); o2 runs (30,100) -> (80,70) -> (130,40) and comes by o1 on the way
const RUN=[[30,100],[80,70],[130,40]],O1=[90,52];
const runD=E.rawPath({k:'move',pts:RUN}),runW=E.walker(runD);
const onRun=p=>{const a=E.along(runD,p);return runW.at(a.s).slice(0,2).map(v=>Math.round(v*10)/10)};
const SPOT=onRun(O1);   // where the run comes closest to o1: the hand-off is placed there
const distRun=p=>E.along(runD,p).dd;
function frame(o={}){
 const g=o.g||O1;
 return {tokens:[{id:'o1',t:'o',n:'1',x:g[0],y:g[1]},{id:'o2',t:'o',n:'2',x:RUN[0][0],y:RUN[0][1]},{id:'d1',t:'d',n:'X1',x:40,y:20},
   {id:'b',t:'b',x:g[0]+E.BOFF[0],y:g[1]+E.BOFF[1],holder:'o1'}],
  lines:[{id:'m',k:'move',c:'o',from:'o2',pts:RUN,order:1},...(o.extra||[]),
   ...(o.no?[]:[{id:'h',k:'handoff',c:'o',from:'o1',pts:[o.hs||O1,o.end||SPOT],order:o.order||1,...(o.to===null?{}:{to:o.to||'o2'})}])]};
}
function track(f){const s=E.simulate(f),r=[];for(let t=0;t<=s.T;t+=2){const m=s.at(t);r.push({t,b:m.b,o1:m.o1,o2:m.o2})}return {T:s.T,r}}
const withO2=x=>d(x.b,hand(x.o2))<=.6,withO1=x=>d(x.b,hand(x.o1))<=.6;

// 1. the hand-off on the run: o2 runs on, gets the ball when she is at the spot, and keeps it
for(const [name,o] of [['hand-off to o2 on her run',{}],['hand-off on the run without a receiver (old data)',{to:null}]]){
 const {r}=track(frame(o)),plain=track(frame({no:true})).r,c=r.find(withO2);
 ok(r.every((x,i)=>d(x.o2,plain[Math.min(i,plain.length-1)].o2)<.01),`${name}: o2 stays on her run, she does not come to o1`);
 ok(!!c,`${name}: o2 gets the ball`);if(!c)continue;
 ok(d(c.o2,SPOT)<=1.2,`${name}: she gets it where the hand-off sits on her run (${r1(d(c.o2,SPOT))} away, at ${c.t} ms)`);
 const off=r.slice(r.indexOf(c)).filter(x=>!withO2(x));
 ok(!off.length,`${name}: from there on the ball moves with o2 (${off.length} moments apart${off.length?', first at '+off[0].t+' ms':''})`);
 ok(r.filter(x=>x.t<=c.t-360).every(withO1),`${name}: until then o1 keeps the ball in her hand`);
 const nb=E.nextFrame(frame(o)).tokens.find(t=>t.id==='b');
 ok(nb.holder==='o2'&&d([nb.x,nb.y],hand(lastRun()))<.2,`${name}: next step: o2 has the ball at the end of her run (${nb.holder} ${nb.x},${nb.y})`);
}
function lastRun(){return RUN[RUN.length-1]}

// 2. the giver dribbles to the spot first: the ball leaves her only when she is there, then goes to o2 on her run
{const D0=[60,24],dr={id:'dr',k:'dribble',c:'o',from:'o1',pts:[D0,O1],order:1};
 const f=frame({g:D0,extra:[dr],hs:O1}),{r}=track(f),s=E.simulate(f);
 const arr=r.find(x=>d(x.o1,O1)<.05),left=r.find(x=>!withO1(x)),c=r.find(withO2);
 ok(!!arr&&!!left&&left.t>=arr.t-4,`dribble into the hand-off: the ball leaves o1 only once she is at the spot (${left&&left.t} ms, there at ${arr&&arr.t} ms)`);
 ok(!!c&&distRun(c.o2)<.05&&r.slice(r.indexOf(c)).every(withO2),`dribble into the hand-off: o2 gets it on her run and keeps it (${c&&c.t} of ${s.T} ms)`);}

// 3. unchanged: a hand-off to the player herself (no run now): she comes to the giver and takes the ball
{const f=frame({no:true});f.lines=[{id:'h',k:'handoff',c:'o',from:'o1',to:'o2',pts:[O1,RUN[0]],order:1}];
 const nf=E.nextFrame(f).tokens,o2=nf.find(t=>t.id==='o2'),b=nf.find(t=>t.id==='b');
 ok(Math.abs(d([o2.x,o2.y],O1)-E.BESIDE)<.3&&b.holder==='o2',`hand-off to o2 herself: she comes to o1 and takes the ball, as before (${r1(d([o2.x,o2.y],O1))} from o1, ball ${b.holder})`);}

// 4. unchanged: a hand-off to o2 herself in the next number: she runs, then comes to o1
{const f=frame({order:2,end:lastRun()}),nf=E.nextFrame(f).tokens,o2=nf.find(t=>t.id==='o2'),b=nf.find(t=>t.id==='b');
 ok(b.holder==='o2','hand-off in the next number: o2 gets the ball ('+b.holder+')');}

// 5. the number: a hand-off on a run takes the run's number, also right after the giver's own dribble
{const run={id:'m',k:'move',from:'o2',pts:RUN,order:2},dr={id:'dr',k:'dribble',from:'o1',pts:[[60,24],O1],order:2};
 const h={id:'h',k:'handoff',from:'o1',to:'o2',pts:[O1,SPOT]};
 ok(E.autoOrder([run,dr],h,'dr')===2,'number: a hand-off on o2\'s run (number 2) right after o1\'s dribble gets number 2 ('+E.autoOrder([run,dr],h,'dr')+')');
 const h2={id:'h2',k:'handoff',from:'o1',to:'o2',pts:[O1,RUN[0]]};
 ok(E.autoOrder([run],h2)===3,'number: a hand-off to o2 herself still comes after her run ('+E.autoOrder([run],h2)+')');}

// ---------- the editor: draw the hand-off, it snaps onto the run; the run changes, the hand-off stays on it
async function editor(){
 let chromium;try{({chromium}=require('playwright'))}catch(e){ok(false,'playwright missing: editor checks not run');return}
 const srv=await serve(),URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch()),ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 const board={court:'half',cur:0,frames:[{tokens:[{id:'o1',t:'o',n:'1',x:O1[0],y:O1[1]},{id:'o2',t:'o',n:'2',x:RUN[0][0],y:RUN[0][1]},{id:'o3',t:'o',n:'3',x:20,y:20},
  {id:'b',t:'b',n:'',x:O1[0]+3.6,y:O1[1]-3.6,holder:'o1'}],lines:[{id:'m',k:'move',c:'o',from:'o2',pts:RUN,order:1}]}]};
 await p.goto(URL+'#tafel');await p.evaluate(b=>{localStorage.clear();localStorage.setItem('courtplan.board',JSON.stringify(b))},board);
 await p.reload();await p.waitForTimeout(500);
 const scr=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#board'),m=s.getScreenCTM(),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(m);return {x:r.x,y:r.y}},[x,y]);
 const saved=async()=>{await p.waitForTimeout(450);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')).frames[0])};
 const runOf=f=>f.lines.find(l=>l.id==='m'),hof=f=>f.lines.find(l=>l.k==='handoff');
 const offRun=(f,q)=>p.evaluate(([m,q])=>{const d=rawPath(m);return along(d,q).dd},[runOf(f),q]);
 const drag=async(a,b,mid)=>{const A=await scr(...a),Bp=await scr(...b);await p.mouse.move(A.x,A.y);await p.mouse.down();
  for(let i=1;i<=12;i++)await p.mouse.move(A.x+(Bp.x-A.x)*i/12,A.y+(Bp.y-A.y)*i/12);if(mid)await mid();await p.mouse.up();await p.waitForTimeout(150)};
 ok(/Laufweg/.test(await p.evaluate(()=>{setTool('handoff');return document.querySelector('#hint').textContent})),'hint: the hand-off tool tells that it snaps onto a run');
 // draw from o1 to a point beside the spot, about 2.5 off the run
 const aim=[SPOT[0]+2,SPOT[1]+1.5];let ring=null;
 await drag(O1,aim,async()=>{ring=await p.evaluate(()=>{const c=document.querySelector('#layer .snapr');return c?[+c.getAttribute('cx'),+c.getAttribute('cy')]:null})});
 let f=await saved(),h=hof(f);
 ok(!!h,'draw: the hand-off is there');if(!h){await br.close();srv.close();return}
 const e=h.pts[h.pts.length-1];
 ok(h.to==='o2','draw: the hand-off goes to o2 ('+h.to+')');
 ok(await offRun(f,e)<=.15,`draw: its end snaps onto the run (${r1(await offRun(f,e))} off; drawn ${r1(await offRun(f,aim))} off)`);
 ok(!!ring&&d(ring,e)<.2,'draw: while drawing, a ring shows where it snaps ('+(ring&&ring.map(r1))+')');
 ok(h.order===runOf(f).order,'draw: it takes the run\'s number ('+h.order+')');
 const tip=await p.evaluate(id=>{const s=document.querySelector(`#layer [data-ln="${id}"] path.hit`).getAttribute('d').split(/[ML]/).filter(Boolean).pop().trim().split(' ').map(Number);return s},h.id);
 ok(d(tip,e)<.2,'draw: the line reaches the run ('+r1(d(tip,e))+' short)');
 const nb=await p.evaluate(f=>nextFrame(f).tokens.find(t=>t.id==='b').holder,f);
 ok(nb==='o2','next step: o2 has the ball ('+nb+')');
 // o2 is moved: her run starts elsewhere, the hand-off stays on it
 await p.keyboard.press('v');await p.waitForTimeout(100);
 await drag(RUN[0],[RUN[0][0]+10,RUN[0][1]-14]);
 f=await saved();h=hof(f);
 ok(runOf(f).pts[0][0]!==RUN[0][0]&&await offRun(f,lastOf(h))<=.15,'o2 moved: the hand-off stays on her run ('+r1(await offRun(f,lastOf(h)))+' off)');
 // the end of the run is pulled away: the hand-off stays on it
 const mid=await scr(...runOf(f).pts[1]);await p.mouse.click(mid.x,mid.y);await p.waitForTimeout(150);
 const end=lastOf(runOf(f));await drag(end,[end[0]+6,end[1]+18]);
 f=await saved();h=hof(f);
 ok(d(lastOf(runOf(f)),end)>5&&await offRun(f,lastOf(h))<=.15,'run end moved: the hand-off stays on the run ('+r1(await offRun(f,lastOf(h)))+' off)');
 // a hand-off dropped onto o3 herself still goes to her
 await p.keyboard.press('u');await p.waitForTimeout(100);
 const f0=await saved();await drag(O1,[21,21]);f=await saved();
 const h3=f.lines.find(l=>l.k==='handoff'&&!f0.lines.some(x=>x.id===l.id));
 ok(!!h3&&h3.to==='o3'&&d(lastOf(h3),[20,20])<.1,'drop on o3: the hand-off goes to her, the end at her ('+(h3&&h3.to)+')');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();
}
const lastOf=l=>l.pts[l.pts.length-1];

editor().then(()=>{console.log(fails?`${fails} HANDOFF CHECKS FAILED`:'ALL HANDOFF CHECKS PASSED');process.exit(fails?1:0)},e=>{console.log('FAIL',e.stack);process.exit(1)});
