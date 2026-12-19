// node tests/losball-test.js – a run (Laufweg) of an attacker that goes through a loose ball: she gets control of it on
// her run, and from there the ball moves with her. Defenders, other runs' numbers and runs that miss the ball change nothing.
// Ends with ALL LOOSE BALL CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const E=new Function(rd('a1.js')+'\nreturn {simulate,nextFrame,BOFF};')();
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hand=p=>[p[0]+E.BOFF[0],p[1]+E.BOFF[1]];
const RUN=[[20,100],[60,70],[110,40]],BALL=[62,69];   // the ball lies on the run
const frame=(o={})=>({tokens:[{id:'o2',t:o.t||'o',n:'2',x:20,y:100},{id:'b',t:'b',x:o.ball?o.ball[0]:BALL[0],y:o.ball?o.ball[1]:BALL[1],holder:null}],
 lines:[{id:'m',k:o.k||'move',c:'o',from:'o2',pts:RUN,order:1}]});
const track=f=>{const s=E.simulate(f),r=[];for(let t=0;t<=s.T;t+=2){const m=s.at(t);r.push({t,b:m.b,p:m.o2})}return {T:s.T,r}};
const withHer=x=>d(x.b,hand(x.p))<=.6;

{const {T,r}=track(frame()),c=r.find(withHer);
 ok(!!c,'o2 gets the ball');
 ok(!!c&&c.t<T-100,`she gets it on her run, not at its end (${c&&c.t} of ${T} ms)`);
 ok(!!c&&d(c.p,BALL)<8,`... where the ball lies (${c&&Math.round(d(c.p,BALL))} away)`);
 ok(r.filter(x=>x.t<(c?c.t-250:0)).every(x=>d(x.b,BALL)<.1),'before that the ball lies still');
 ok(!!c&&r.slice(r.indexOf(c)).every(withHer),'from there on the ball moves with her');
 const nb=E.nextFrame(frame()).tokens.find(t=>t.id==='b');
 ok(nb.holder==='o2'&&d([nb.x,nb.y],hand(RUN[2]))<.2,`next step: o2 has the ball at the end of her run (${nb.holder})`);}
{const nb=E.nextFrame(frame({ball:[100,120]})).tokens.find(t=>t.id==='b');
 ok(nb.holder===null&&d([nb.x,nb.y],[100,120])<.1,'a ball far from the run stays loose');}
{const nb=E.nextFrame(frame({t:'d'})).tokens.find(t=>t.id==='b');
 ok(nb.holder===null,'a defender\'s run does not take the ball');}
{const nb=E.nextFrame(frame({k:'screen'})).tokens.find(t=>t.id==='b');
 ok(nb.holder===null,'a screen does not take the ball');}
console.log(fails?`${fails} LOOSE BALL CHECKS FAILED`:'ALL LOOSE BALL CHECKS PASSED');process.exit(fails?1:0);
