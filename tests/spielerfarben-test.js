// node tests/spielerfarben-test.js – a colour for a player, attack or defence: chosen in the selection, in all steps, the
// whole team, undo, new players and set formations keep it, saved and shown everywhere, broken values, readable on both floors.
// Build first: sh build.sh. Ends with ALL PLAYER COLOUR CHECKS PASSED, or exit 1. SHOTS=DIR writes pictures.
const {chromium}=require('playwright'),serve=require('./serve'),introSeen=require('./intro-seen'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const NAMES={r:'Rot',b:'Blau',g:'Grün',t:'Türkis',v:'Violett',y:'Gelb',w:'Weiß',s:'Schwarz'},K=Object.keys(NAMES);
const T=(id,t,n,x,y,o={})=>({id,t,n,x,y,...o});
const two=()=>({court:'half',cur:0,frames:[{tokens:[T('o1','o','1',75,100),T('o2','o','2',40,80),T('d1','d','X1',75,60),T('d2','d','X2',110,80),T('c','c','T',20,120),T('b','b','',79,97,{holder:'o1'})],lines:[{id:'l',k:'move',from:'o1',pts:[[75,100],[60,70]],order:1}]},{tokens:[T('o1','o','1',60,70),T('o2','o','2',40,80),T('d1','d','X1',75,60),T('d2','d','X2',110,80)],lines:[]}]});
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),OUT=process.env.SHOTS;
 const run=async(name,page,o)=>{
  const c=await br.newContext(o),p=await c.newPage(),errs=[],M=m=>name+': '+m;p.on('pageerror',e=>errs.push(e.message));
  const at=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#board'),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(s.getScreenCTM());return [r.x,r.y]},[x,y]);
  const load=async b=>{await p.evaluate(b=>{localStorage.setItem('courtplan.board',JSON.stringify(b))},b);await p.reload();await p.waitForFunction(()=>!document.querySelector('.splash'));await p.waitForTimeout(400);if(!o.hasTouch)await p.keyboard.press('v')};
  const cols=async()=>{await p.waitForTimeout(420);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')).frames.map(f=>f.tokens.filter(t=>'od'.includes(t.t)).map(t=>t.id+(t.col||'-')).join(' ')).join(' | '))};
  const shown=id=>p.evaluate(id=>{const g=document.querySelector(`#layer [data-tk="${id}"]`);return (/pc-(\w)/.exec(g.getAttribute('class'))||[])[1]||''},id);
  const pick=async(x,y)=>{const q=await at(x,y);if(o.hasTouch)await p.touchscreen.tap(...q);else await p.mouse.click(...q);await p.waitForTimeout(150)};
  await p.goto(srv.url+page+'#tafel');await p.waitForTimeout(200);await load(two());
  await pick(72.5,102.5);ok(await p.$$eval('#selbody [data-pc]',b=>b.map(x=>x.getAttribute('aria-label')).join())===['Standard',...Object.values(NAMES)].join(),M('an attacker has nine choices'));
  ok(await p.$eval('#selbody [data-pc=""]',b=>b.getAttribute('aria-pressed')==='true'),M('Standard is chosen at first'));
  if(o.hasTouch){const s=await p.$$eval('#selbody [data-pc]',b=>b.map(x=>x.getBoundingClientRect()).every(r=>!r.width||r.width>=44&&r.height>=44));ok(s,M('big enough to tap'));ok(!errs.length,M('no errors'));await c.close();return}
  await p.click('#selbody [data-pc=b]');ok(await cols()==='o1b o2- d1- d2- | o1b o2- d1- d2-',M('blue for her in all steps: '+await cols()));
  ok(await shown('o1')==='b'&&await p.$eval('#selbody [data-pc=b]',b=>b.getAttribute('aria-pressed')==='true'&&document.activeElement===b&&!!b.querySelector('svg')),M('shown, ticked, keeps the focus'));
  await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Control+z');ok(await cols()==='o1- o2- d1- d2- | o1- o2- d1- d2-',M('one undo takes it back in all steps'));
  await pick(75,60);await p.click('#selbody [data-pc=g]');await p.click('#s-coll-all');ok(await cols()==='o1- o2- d1g d2g | o1- o2- d1g d2g',M('the whole defence'));
  ok(await p.$eval('#s-coll-all',b=>b.disabled),M('the team button rests when all have it'));
  // a new defender and a set formation
  await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('d');await pick(30,40);ok(/d3g/.test(await cols()),M('a new defender wears the team colour'));
  await p.evaluate(()=>{const s=document.querySelectorAll('[data-sec=aufstellung] select');s[1].value=[...s[1].options].find(o=>/Mann|2-3/.test(o.textContent)).value;s[1].dispatchEvent(new Event('change',{bubbles:true}))});
  const f0=(await cols()).split(' | ')[0];ok(f0.split(' ').filter(x=>x[0]==='d').length>1&&f0.split(' ').filter(x=>x[0]==='d').every(x=>x.endsWith('g')),M('a set formation keeps it: '+f0));
  // others have none
  await load(two());await pick(20,120);ok(!await p.$('#selbody [data-pc]'),M('the coach has no colour'));
  // broken values
  const bad=two();bad.frames[0].tokens[0].col='"><img src=x onerror=alert(1)>';bad.frames[0].tokens[1].col='constructor';bad.frames[0].tokens[2].col={};bad.frames[0].tokens[4].col='r';
  await load(bad);ok(!await p.$('#layer img')&&!await p.$('#layer .pc'),M('unknown colours are dropped'));
  // every colour, both teams, both floors
  for(const cs of ['light','dark']){await p.emulateMedia({colorScheme:cs});
   const all={court:'half',cur:0,frames:[{tokens:K.flatMap((k,i)=>[T('o'+i,'o',String(i+1),10+i*18,70,{col:k}),T('d'+i,'d','X'+(i+1),10+i*18,95,{col:k})]),lines:[]}]};await load(all);
   const r=await p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]},lum=c=>{const v=rgb(c).slice(0,3).map(x=>x/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const e=document.createElement('i');e.style.color='var(--floor)';document.body.append(e);const fl=getComputedStyle(e).color;e.remove();
    return [...document.querySelectorAll('#layer .pc')].map(g=>{const q=s=>getComputedStyle(g.querySelector(s)),o=g.classList.contains('o'),k=g.getAttribute('class');return {k,txt:o?cr(q('text').fill,q('.bd').fill):cr(q('text').fill,fl),edge:Math.max(cr(q(o?'.bd':'.cr').fill,fl),cr(q(o?'.bd':'.cr').stroke,fl))}})});
   const low=r.filter(x=>x.txt<4.5||x.edge<3);ok(r.length===16&&!low.length,M(cs+': numbers 4.5:1, outlines 3:1 '+JSON.stringify(low)));
   if(OUT&&name==='app'){const a=await at(-2,58),z=await at(152,106);await p.screenshot({path:path.join(OUT,'farben-'+cs+'.png'),clip:{x:a[0],y:a[1],width:z[0]-a[0],height:z[1]-a[1]}});await pick(10,70);await p.locator('#selbox').screenshot({path:path.join(OUT,'farben-wahl-'+cs+'.png')})}}
  // in the library, on a fresh device
  if(name==='app'){const c2=await br.newContext(o),q=await c2.newPage(),b=two();b.frames[0].tokens[0].col='v';
   await c2.addInitScript(fr=>localStorage.setItem('courtplan.data.v1',JSON.stringify({items:[{id:'u',kind:'play',title:'Bunt',cat:'Angriff Mann-Mann',level:'U14',players:'5',minutes:5,desc:'',points:[],updated:1,diagram:{court:'half',frames:fr}}],plans:[]})),b.frames);
   await q.goto(srv.url+page+'#bibliothek');await q.waitForTimeout(900);ok(await q.locator('.card .tk.o.pc-v').count()===1,M('the library shows it'));await c2.close()}
  ok(!errs.length,M('no errors '+errs.join(' | ')));await c.close()};
 await Promise.all([run('app','dist/index.html',{viewport:{width:1366,height:900},deviceScaleFactor:OUT?2:1}),run('claude','index.html',{viewport:{width:1366,height:900}}),run('phone','dist/index.html',{viewport:{width:375,height:667},hasTouch:true,isMobile:true})]);
 await br.close();srv.close();console.log(fails?fails+' PLAYER COLOUR CHECKS FAILED':'ALL PLAYER COLOUR CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
