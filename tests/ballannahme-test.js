// node tests/ballannahme-test.js – a pass that ends on a team mate's run (Laufweg) of the same order: the ball is caught
// where the runner gets to the end of the pass and from there moves with her, instead of lying there or being brought
// to her afterwards. Lead passes to the end of a run and passes to someone else stay as they were.
// Ends with ALL CATCH CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const {simulate,nextFrame,BOFF,rawPath,walker}=new Function(rd('a1.js')+'\nreturn {simulate,nextFrame,BOFF,rawPath,walker};')();
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hand=p=>[p[0]+BOFF[0],p[1]+BOFF[1]],r1=x=>Math.round(x*10)/10;
// o1 has the ball at (120,110); o2 runs (20,100) -> (60,60) -> (110,40); the pass ends at e
const RUN=[[20,100],[60,60],[110,40]];
function frame(e,o={}){
 return {tokens:[{id:'o1',t:'o',n:'1',x:120,y:110},{id:'o2',t:'o',n:'2',x:20,y:100},...(o.o3?[{id:'o3',t:'o',n:'3',x:64,y:66}]:[]),{id:'d1',t:'d',n:'X1',x:30,y:20},
   {id:'b',t:'b',x:120+BOFF[0],y:110+BOFF[1],holder:'o1'}],
  lines:[{id:'m',k:'move',c:'o',from:'o2',pts:RUN,order:1},{id:'p',k:'pass',c:'o',from:'o1',pts:[[120,110],e],order:o.order||1,...(o.to?{to:o.to}:{})},
   ...(o.extra||[])]};
}
// the run as it is drawn (a smooth curve through RUN) and its point nearest to p, by trying every 0.05 along it
const runW=walker(rawPath({k:'move',pts:RUN}));
const onRun=p=>{let b=null;for(let s=0;s<=runW.L;s+=.05){const q=runW.at(s).slice(0,2);if(!b||d(q,p)<d(b,p))b=q}return b};
// the ball and a player every 2 ms of the step
function track(f,who){const s=simulate(f),r=[];for(let t=0;t<=s.T;t+=2){const m=s.at(t);r.push({t,b:m.b,p:m[who]})}return {T:s.T,r}}
const withHim=x=>d(x.b,hand(x.p))<=.6;

// the pass ends in the middle of the run, and shortly before its end
for(const [name,e] of [['middle of the run',[60,60]],['shortly before the end of the run',[100,44]]]){
 const {r}=track(frame(e),'o2'),c=r.find(withHim);
 ok(!!c,`${name}: o2 catches the ball`);if(!c)continue;
 const q=onRun(e);
 ok(d(c.p,q)<=1,`${name}: she catches it where her run comes closest to the end of the pass (${r1(d(c.p,q))} away, at ${c.t} ms; the pass ends ${r1(d(q,e))} from the run)`);
 const off=r.slice(r.indexOf(c)).filter(x=>!withHim(x));
 ok(!off.length,`${name}: from there on the ball moves with o2 (${off.length} moments apart${off.length?', first at '+off[0].t+' ms':''})`);
 ok(d(r[r.length-1].p,RUN[2])<.1&&withHim(r[r.length-1]),`${name}: she ends her run with the ball`);
 const nb=nextFrame(frame(e)).tokens.find(t=>t.id==='b');
 ok(nb.holder==='o2'&&d([nb.x,nb.y],hand(RUN[2]))<.2,`${name}: next step: o2 has the ball at the end of her run (${nb.holder} ${nb.x},${nb.y})`);
}

// the pass ends at o2 where she starts: the ball cannot fly that fast, so she catches it a little further on her run
{const {r}=track(frame([20,100],{to:'o2'}),'o2'),c=r.find(withHim);
 ok(!!c&&c.t<=520,`pass to the start of the run: caught as soon as the ball can get there (${c&&c.t} ms)`);
 ok(!!c&&r.slice(r.indexOf(c)).every(withHim),'pass to the start of the run: from then on the ball moves with o2');}

// unchanged: a lead pass to the end of the run arrives with her there
{const {T,r}=track(frame(RUN[2],{to:'o2'}),'o2'),c=r.find(withHim);
 ok(!!c&&c.t>=T-10,`lead pass to the end of the run: caught at the end, as before (${c&&c.t} of ${T} ms)`);
 ok(r.filter(x=>x.t<=T-510).every(x=>d(x.b,[120+BOFF[0],110+BOFF[1]])<.1),'lead pass to the end of the run: the ball stays with o1 until it has to go');}

// unchanged: a pass meant for someone else who stands by the run goes to her
{const nb=nextFrame(frame([64,66],{to:'o3',o3:true})).tokens.find(t=>t.id==='b');
 ok(nb.holder==='o3','a pass to o3, who stands by the run, still goes to o3 ('+nb.holder+')');}

// unchanged: a defender's run does not catch the pass
{const f=frame([60,60]);f.lines[0].from='d1';f.lines[0].c='d';f.tokens.find(t=>t.id==='d1').x=20;f.tokens.find(t=>t.id==='d1').y=100;
 f.tokens.find(t=>t.id==='o2').x=140;f.tokens.find(t=>t.id==='o2').y=20;
 const nb=nextFrame(f).tokens.find(t=>t.id==='b');ok(nb.holder!=='d1','a pass on a defender\'s run is not caught by her ('+nb.holder+')');}

// unchanged: a run that comes later (another number) does not catch the pass now
{const nb=nextFrame(frame([60,60],{order:2})).tokens.find(t=>t.id==='b');
 ok(nb.holder!=='o2'||d([nb.x,nb.y],hand([60,60]))<1,'a pass after the run does not pull the ball along it ('+nb.holder+' '+nb.x+','+nb.y+')');}

console.log(fails?`${fails} CATCH CHECKS FAILED`:'ALL CATCH CHECKS PASSED');process.exit(fails?1:0);
