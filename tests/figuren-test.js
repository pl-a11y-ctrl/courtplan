// node tests/figuren-test.js – the defence as a crescent (back to the basket, number in a small disc, turns with the
// figure, same everywhere), and the ball fixed freely to a figure: it sits on the rim of the figure on the side where
// the user let it go, and keeps that side through dragging, playing and new steps.
// Part 1 reads the drawing and the engine straight from src/a1.js, part 2 runs the board (build first: sh build.sh).
// Ends with ALL FIGURE CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const A=new Function(rd('a1.js')+'\nreturn {tokenMarkup,layerMarkup,legendHTML,ballSpot,simulate,nextFrame,transition,BOFF,ic,normDiagram};')();
const {tokenMarkup,layerMarkup,legendHTML,ballSpot,simulate,nextFrame,transition,BOFF,ic,normDiagram}=A;
const near=(a,b,e=.15)=>Math.abs(a-b)<=e,d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const turn=(a,b)=>{const x=(((a-b)%360)+540)%360-180;return Math.abs(x)};   // difference of two angles in degrees

// ---------- 1. the drawing
{
 const o=tokenMarkup({id:'o1',t:'o',n:'1',x:10,y:20}),c=tokenMarkup({id:'c',t:'c',n:'T',x:10,y:20}),dd=tokenMarkup({id:'d1',t:'d',n:'X1',x:10,y:20});
 ok(/<circle r="4\.3" class="bd"\/>/.test(o)&&!/class="cr"/.test(o),'offence: still the circle');
 ok(/<circle r="4\.3" class="bd"\/>/.test(c)&&!/class="cr"/.test(c),'trainer: still the circle');
 ok(/class="cr"/.test(dd)&&!/<circle r="4\.3" class="bd"\/>/.test(dd),'defence: a crescent, no full circle of the offence size');
 const disc=dd.match(/<circle r="([\d.]+)" class="bd"\/>/);
 ok(!!disc&&+disc[1]>2.4&&+disc[1]<4,'defence: a small number disc in the hollow ('+(disc&&disc[1])+')');
 ok(/>X1<\/text>/.test(dd),'defence: the number X1 is on it');
 ok(/class="hc"/.test(dd)&&/<circle r="6\.5" class="hc"\/>/.test(dd),'defence: touch radius at least as before (6.5)');
 ok(/class="crw" transform="rotate\(0\)"/.test(dd),'defence: without a court, the back points up');
 ok(/class="cr"/.test(legendHTML()),'legend: the defence is shown as a crescent');
}
// the angle comes from where the figure is, relative to the nearest basket: the back looks at it
{
 const rot=(court,t,pos)=>{const f={tokens:[{id:'d1',t:'d',n:'X1',x:t[0],y:t[1]}],lines:[]},h=layerMarkup(f,{court,pos});const m=h.match(/class="crw" transform="rotate\((-?[\d.]+)\)"/);return m?+m[1]:null};
 // half court: the basket is at (75, 15.75), up
 ok(turn(rot('half',[75,100]),0)<1.5,'half court: below the basket the back points up ('+rot('half',[75,100])+')');
 ok(turn(rot('half',[140,16]),-90)<1.5,'half court: right of the basket the back points left ('+rot('half',[140,16])+')');
 ok(turn(rot('half',[10,16]),90)<1.5,'half court: left of the basket the back points right ('+rot('half',[10,16])+')');
 ok(turn(rot('half',[75,6]),180)<1.5,'half court: behind the basket the back points down ('+rot('half',[75,6])+')');
 ok(turn(rot('half',[140,40]),-69.5)<1.5,'half court: slanted, the angle is continuous ('+rot('half',[140,40])+')');
 // moving: the angle follows the position that is passed in while playing, not the stored one
 ok(turn(rot('half',[140,16],{d1:[75,100]}),0)<1.5,'playing: the angle follows the moving position ('+rot('half',[140,16],{d1:[75,100]})+')');
 // full court: the nearer of the two baskets (15.75, 75) and (264.25, 75)
 ok(turn(rot('full',[30,75]),-90)<1.5,'full court: by the left basket the back points left ('+rot('full',[30,75])+')');
 ok(turn(rot('full',[250,75]),90)<1.5,'full court: by the right basket the back points right ('+rot('full',[250,75])+')');
 ok(turn(rot('full',[100,40]),247.4)<1.5,'full court: the nearer basket counts ('+rot('full',[100,40])+')');
 ok(rot(undefined,[140,16])===0,'no court given: back up ('+rot(undefined,[140,16])+')');
}

// a defender who was not turned by hand looks where her run goes
{
 const d1={id:'d1',t:'d',n:'X1',x:75,y:60},run=(pts,o=1,k='move',from='d1')=>({id:'l'+o+k,k,from,order:o,pts}),F=(t,...lines)=>({tokens:[t],lines});
 const look=(f,pos)=>{const m=layerMarkup(f,{court:'half',pos}).match(/class="crw" transform="rotate\((-?[\d.]+)\)"/);return +m[1]+90},is=(a,b,m)=>ok(turn(a,b)<2,m+' ('+a+')');
 const right=F(d1,run([[75,60],[115,60]]));
 is(look(right),0,'run to the right: she looks right, not away from the basket');is(look(F(d1,run([[75,60],[75,30]]))),-90,'run to the basket: she looks at it');
 is(look(F(d1,run([[75,60],[45,60]],1,'dribble'))),180,'dribble: the same');
 is(look(F({...d1,a:45},run([[75,60],[115,60]]))),45,'turned by hand: that stays, with a run too');
 is(look(F(d1,run([[75,60],[115,60]],1,'screen'))),90,'a screen is no run');is(look(F(d1,run([[75,60],[115,60]],1,'move','o9'))),90,"someone else's run turns her not");
 is(look(F(d1,run([[75,60],[75,100]],2),run([[75,60],[115,60]],1))),0,'two runs: the first one counts on the still picture');
 ok(!/class="fc"/.test(layerMarkup({tokens:[{id:'d1',t:'o',n:'1',x:75,y:60}],lines:right.lines},{court:'half'})),'attackers: as before, no wedge from a run');
 // a bend: along the path while playing
 const bend=F(d1,run([[75,60],[115,60]],1),run([[115,60],[115,100]],2)),s=simulate(bend);
 is(look(bend,s.at(0)),0,'playing: first run');is(look(bend,s.at(s.T)),90,'playing: at the end the direction of the last run');
 // into the next step: she turns to how she stands there, without a jump
 for(const [n,nf] of [['the usual look',nextFrame(right)],['turned by hand',(()=>{const f=nextFrame(right);f.tokens[0].a=-45;return f})()],['a new run',(()=>{const f=nextFrame(right);f.lines.push(run([[115,60],[115,90]]));return f})()]]){
  const tr=transition(right,nf);is(look(right,tr.at(tr.end)),0,'step change, '+n+': the run ends in its direction');
  ok(turn(look(right,tr.at(tr.end+450)),look(nf))<2,'step change, '+n+': turned to the next step ('+look(nf)+')')}
 ok(!('a' in nextFrame(right).tokens[0]),'a new step: nothing is stored, the automatic goes on');
}

// ---------- 2. the ball on its figure (engine)
{
 const s=ballSpot({x:50,y:50},[46,54]),L=Math.hypot(BOFF[0],BOFF[1]);
 ok(near(s[0],46.4)&&near(s[1],53.6),'ball spot: on the side where it was let go ('+s+')');
 ok(near(d2(s,[50,50]),L,.1),'ball spot: always the distance of the standard spot ('+d2(s,[50,50]).toFixed(2)+' of '+L.toFixed(2)+')');
 const r=ballSpot({x:50,y:50},[60,50]);ok(near(r[0],50+L,.1)&&near(r[1],50),'ball spot: straight right ('+r+')');
 for(const q of [[50,50],[50.2,50.1]]){const b=ballSpot({x:50,y:50},q);ok(near(b[0],50+BOFF[0])&&near(b[1],50+BOFF[1]),'ball spot: let go on the middle gives the standard side ('+q+' → '+b+')')}
 // played and carried on: the side stays
 const off=[-5.1,0],f={tokens:[{id:'o1',t:'o',n:'1',x:50,y:50},{id:'b',t:'b',x:50+off[0],y:50+off[1],holder:'o1'}],lines:[{id:'m',k:'move',c:'o',from:'o1',pts:[[50,50],[70,40],[90,50]],order:1}]};
 const sim=simulate(f),T=sim.T,at=t=>{const m=sim.at(t);return [m.b[0]-m.o1[0],m.b[1]-m.o1[1]]};
 ok([T*.3,T*.6,T].every(t=>d2(at(t),off)<.05),'playing: the ball keeps its side of the figure all the way');
 const nb=nextFrame(f).tokens,b=nb.find(t=>t.id==='b'),o=nb.find(t=>t.id==='o1');
 ok(b.holder==='o1'&&near(b.x-o.x,off[0],.15)&&near(b.y-o.y,off[1],.15),'next step: the ball keeps its side ('+(b.x-o.x).toFixed(1)+','+(b.y-o.y).toFixed(1)+')');
}

// ---------- facing direction: a saved angle a (0 looks right, 90 down); defenders turn their crescent, attackers get a wedge
{
 const lay=(t,o={})=>layerMarkup({tokens:[t],lines:[]},o);
 const rotOf=h=>{const m=h.match(/class="crw" transform="rotate\((-?[\d.]+)\)"/);return m?+m[1]:null};
 ok(rotOf(lay({id:'d1',t:'d',n:'X1',x:10,y:20,a:0}))===-90,'facing: a defender looking right has the crescent turned by -90');
 ok(rotOf(lay({id:'d1',t:'d',n:'X1',x:10,y:20,a:90}))===0,'facing: looking down is the old default (0)');
 ok(rotOf(lay({id:'d1',t:'d',n:'X1',x:75,y:60,a:180},{court:'half'}))===90,'facing: a saved angle beats the basket automatic');
 ok(!/class="fc"/.test(lay({id:'o1',t:'o',n:'1',x:10,y:20})),'facing: an attacker without a saved angle has no wedge');
 const w=lay({id:'o1',t:'o',n:'1',x:10,y:20,a:45});ok(/class="fc"[^>]*rotate\(45\)/.test(w)||/rotate\(45\)[^>]*class="fc"/.test(w),'facing: an attacker with an angle gets a wedge at 45');
 ok(!/data-rot/.test(lay({id:'o1',t:'o',n:'1',x:10,y:20}))&&!/data-rot/.test(lay({id:'d1',t:'d',n:'1',x:10,y:20},{court:'half'})),'facing: no arrow in pictures, thumbnails or the legend');
 const hm=lay({id:'o1',t:'o',n:'1',x:75,y:60},{court:'half',handle:true});
 ok(/data-rot/.test(hm)&&/class="rh"[^>]*rotate\(-90\)/.test(hm),'facing: with the handle option the arrow points at the basket by default (up)');
 ok(/class="rh"[^>]*rotate\(90\)/.test(lay({id:'d1',t:'d',n:'1',x:75,y:60},{court:'half',handle:true})),'facing: a defender looks away from the basket by default (down)');
 ok(!/data-rot/.test(lay({id:'b',t:'b',x:10,y:20},{handle:true}))&&!/data-rot/.test(lay({id:'c',t:'c',n:'T',x:10,y:20},{handle:true})),'facing: ball and trainer have no arrow');
 const dg=normDiagram({court:'half',frames:[{tokens:[{id:'o1',t:'o',n:'1',x:1,y:2,a:'<x>'},{id:'o2',t:'o',n:'2',x:1,y:2,a:30.04},{id:'o3',t:'o',n:'3',x:1,y:2,a:Infinity}],lines:[]}]});
 const tk=dg.frames[0].tokens;ok(!('a' in tk[0])&&tk[1].a===30&&!('a' in tk[2]),'facing: import keeps only a real number for a');
}

// ---------- 3. the board
const board=p=>p.waitForTimeout(450).then(()=>p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board'));return {court:b.court,cur:b.cur,frames:b.frames}}));
const scr=(p,x,y)=>p.evaluate(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.querySelector('#board').getScreenCTM());return {x:q.x,y:q.y}},[x,y]);
const fresh=async(p)=>{await p.goto(URL+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);await p.evaluate(()=>newBoard());await p.waitForTimeout(400)};
const tok=(S,id,f=S.cur)=>S.frames[f].tokens.find(t=>t.id===id);
const pen=(cdp,type,q)=>cdp.send('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,pointerType:'pen'});
(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=introSeen(await chromium.launch());
 try{
  const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[],cdp=await ctx.newCDPSession(p);
  p.on('pageerror',e=>errs.push(e.message));
  await fresh(p);
  const click=async(x,y)=>{const q=await scr(p,x,y);await p.mouse.click(q.x,q.y)};
  const drag=async(a,b)=>{const A=await scr(p,a[0],a[1]),Q=await scr(p,b[0],b[1]);await p.mouse.move(A.x,A.y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(A.x+(Q.x-A.x)*i/8,A.y+(Q.y-A.y)*i/8);await p.mouse.up()};
  const rel=(S,id='b',h='o1')=>{const b=tok(S,id),o=tok(S,h);return [b.x-o.x,b.y-o.y]};
  const L=Math.hypot(BOFF[0],BOFF[1]);

  // a figure and a ball put down at its lower left
  await p.keyboard.press('a');await click(75,90);
  await p.keyboard.press('b');await click(71,93);
  let S=await board(p),b=tok(S,'b');
  ok(b&&b.holder==='o1','ball: put on a figure, it belongs to her ('+(b&&b.holder)+')');
  let r=rel(S);ok(r[0]<-3&&r[1]>2&&near(Math.hypot(r[0],r[1]),L,.2),'ball: sits at her lower left, where it was put, on the rim ('+r.map(x=>x.toFixed(1))+')');
  // let go on her lower right by dragging it round
  await p.keyboard.press('v');
  await drag([b.x,b.y],[79,93]);S=await board(p);b=tok(S,'b');r=rel(S);
  ok(b.holder==='o1'&&r[0]>3&&r[1]>2&&near(Math.hypot(r[0],r[1]),L,.2),'ball: dragged round to her lower right, it stays on the rim there ('+r.map(x=>x.toFixed(1))+')');
  // she is dragged: the ball keeps its side
  const side=r;await drag([73,88],[93,78]);S=await board(p);r=rel(S);
  ok(tok(S,'o1').x>90&&near(r[0],side[0],.3)&&near(r[1],side[1],.3),'figure dragged: the ball goes along on the same side ('+r.map(x=>x.toFixed(1))+')');
  // far away from everybody: free again
  await drag([tok(S,'b').x,tok(S,'b').y],[20,20]);S=await board(p);b=tok(S,'b');
  ok(!b.holder&&near(b.x,20,1)&&near(b.y,20,1),'ball: let go far from every figure, it is free again ('+b.holder+' '+b.x+','+b.y+')');
  // „Hat den Ball“: no point to go by, the standard side
  await click(tok(S,'o1').x,tok(S,'o1').y-1.5);await p.waitForTimeout(200);await p.check('#s-ball');S=await board(p);r=rel(S);
  ok(tok(S,'b').holder==='o1'&&near(r[0],BOFF[0])&&near(r[1],BOFF[1]),'„Hat den Ball“: the standard side, right above ('+r.map(x=>x.toFixed(1))+')');
  // dragged to her left, then a new step: the side stays, also with the next player holding it
  await p.keyboard.press('v');const o1=tok(S,'o1');await drag([tok(S,'b').x,tok(S,'b').y],[o1.x-5,o1.y]);S=await board(p);r=rel(S);
  ok(r[0]<-4&&Math.abs(r[1])<1.2,'ball: now on her left ('+r.map(x=>x.toFixed(1))+')');
  await p.click('#f-add');await p.waitForTimeout(450);S=await board(p);const r2=rel(S);
  ok(S.cur===1&&tok(S,'b').holder==='o1'&&near(r2[0],r[0],.3)&&near(r2[1],r[1],.3),'new step: the ball keeps its side ('+r2.map(x=>x.toFixed(1))+')');
  // a pen does the same
  await p.keyboard.press('a');await click(30,60);await p.keyboard.press('b');
  const pq=await scr(p,26,63);await pen(cdp,'mousePressed',pq);await pen(cdp,'mouseReleased',pq);S=await board(p);
  const bs=S.frames[S.cur].tokens.filter(t=>t.t==='b'),mine=bs.find(t=>t.holder==='o2');
  ok(!!mine&&mine.x<tok(S,'o2').x-2&&mine.y>tok(S,'o2').y+1,'pen: a ball put at the lower left of a figure sits there ('+(mine&&mine.x+','+mine.y)+')');

  // the defence on the board
  await fresh(p);
  await p.keyboard.press('d');await click(140,40);
  ok(await p.evaluate(()=>document.querySelectorAll('#layer .tk.d .cr').length)===1,'board: the defender is a crescent');
  ok(await p.evaluate(()=>+document.querySelector('#layer .tk.d circle.bd').getAttribute('r'))<4,'board: with a small number disc');
  const angle=()=>p.evaluate(()=>{const g=document.querySelector('#layer .tk.d .crw');const m=g&&g.getAttribute('transform').match(/rotate\((-?[\d.]+)\)/);return m?+m[1]:null});
  ok(turn(await angle(),-69.5)<1.5,'board: the back looks at the basket ('+await angle()+')');
  await p.keyboard.press('v');await drag([140,40],[75,100]);
  ok(turn(await angle(),0)<1.5,'board: dragged below the basket the crescent turns with her, back up ('+await angle()+')');
  const lit=()=>p.evaluate(()=>['.shd','.gw'].map(c=>{const e=document.querySelector('#layer .tk.d '+c),s=getComputedStyle(e),u=/#([\w-]+)/.exec(s.fill);return s.display!=='none'&&!!u&&!!document.getElementById(u[1])}));
  ok((await lit()).every(Boolean),'board: figures have light and shadow, their gradients exist');
  await p.evaluate(()=>{document.documentElement.dataset.contrast='high'});ok(!(await lit()).some(Boolean),'high contrast: plain figures');await p.evaluate(()=>{delete document.documentElement.dataset.contrast});
  ok(await p.evaluate(()=>document.querySelectorAll('#legbody .tk.d .cr').length)===1,'legend: crescent');
  ok(await p.evaluate(()=>document.querySelectorAll('#fstrip .fth svg .tk.d .cr').length)>=1,'step pictures: crescent');
  ok(await p.evaluate(()=>/class="cr"/.test(cdTile(cdGet('glas')))),'court colours: the preview shows the crescent too');
  const icd=await p.evaluate(()=>document.querySelector('#tools [data-tool="d"]').innerHTML),ico=await p.evaluate(()=>document.querySelector('#tools [data-tool="o"]').innerHTML);
  ok(icd!==ico&&!/r="8\.5"/.test(icd),'tool bar: the defence button shows a crescent, not a circle');
  await p.click('[data-court="full"]');await p.waitForTimeout(450);
  const t=(await board(p)),dd=tok(t,'d1');
  ok(turn(await angle(),Math.atan2(75-dd.y,(dd.x>140?264.25:15.75)-dd.x)*180/Math.PI+90)<1.5,'full court: turns to the nearer basket ('+await angle()+')');
  ok(!errs.length,'board: no page errors '+errs.join(' | '));

  // facing direction: the arrow shows on hover, dragging it turns the figure
  await p.evaluate(()=>{document.activeElement.blur();setTool('sel')});await p.mouse.move(5,5);
  await fresh(p);await p.keyboard.press('a');await click(75,90);S=await board(p);await p.evaluate(()=>{document.activeElement.blur();setTool('sel')});await p.waitForTimeout(100);
  const o1f=tok(S,'o1',S.cur);const fp=await scr(p,o1f.x,o1f.y);
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#board .tk.o .rh')).display)==='block','facing: a selected figure shows the arrow');
  await click(20,30);await p.mouse.move(5,5);await p.waitForTimeout(100);
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#board .tk.o .rh')).display)==='none','facing: no arrow while nothing is hovered');
  await p.mouse.move(fp.x,fp.y);await p.waitForTimeout(150);
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#board .tk.o .rh')).display)==='block','facing: hovering a figure shows the arrow');
  const hp=await p.evaluate(()=>{const r=document.querySelector('#board .tk.o .rha').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
  await p.mouse.move(hp.x,hp.y);await p.mouse.down();
  const fq=await scr(p,o1f.x+12,o1f.y+12);for(let i=1;i<=6;i++)await p.mouse.move(hp.x+(fq.x-hp.x)*i/6,hp.y+(fq.y-hp.y)*i/6);await p.mouse.up();
  S=await board(p);ok(near(tok(S,'o1').a,45,6),'facing: dragging the arrow to the lower right turns the figure to about 45 ('+tok(S,'o1').a+')');
  ok(near(tok(S,'o1').x,o1f.x,.01)&&near(tok(S,'o1').y,o1f.y,.01),'facing: the figure stays where it is');
  await p.click('#f-add');await p.waitForTimeout(450);S=await board(p);ok(near(tok(S,'o1').a,45,6),'facing: a new step keeps the angle');
  await p.keyboard.press('v');await click(tok(S,'o1').x,tok(S,'o1').y+1);await p.waitForTimeout(250);
  await p.click('#s-face');S=await board(p);ok(tok(S,'o1').a===undefined,'facing: „Blickrichtung automatisch“ resets the angle');
  await p.evaluate(()=>doUndo());S=await board(p);ok(near(tok(S,'o1').a,45,6),'facing: undo brings the angle back');
  await ctx.close();

  // a finger
  const ph=await br.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),q=await ph.newPage(),e2=[];q.on('pageerror',e=>e2.push(e.message));
  await fresh(q);
  const tap=async(x,y)=>{const s=await scr(q,x,y);await q.touchscreen.tap(s.x,s.y)};
  await q.keyboard.press('a');await tap(75,90);await q.keyboard.press('b');await tap(79,87);
  S=await board(q);const fb=tok(S,'b'),fo=tok(S,'o1');
  ok(!!fb&&fb.holder==='o1'&&fb.x>fo.x+2&&fb.y<fo.y-2,'finger: a ball put at the upper right of a figure sits there ('+(fb&&(fb.x-fo.x).toFixed(1)+','+(fb&&(fb.y-fo.y).toFixed(1)))+')');
  ok(!e2.length,'finger: no page errors '+e2.join(' | '));
  await ph.close();
 }catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL FIGURE CHECKS PASSED');process.exit(fails?1:0);
})();
