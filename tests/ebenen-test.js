// node tests/ebenen-test.js – every figure and every line can be put in the back or in the front (Ebene: Hintergrund /
// Vordergrund) in the selection box. Lines are in the back and figures in the front unless chosen otherwise, which is
// the picture there always was. The drawing order is: figures in the back, lines in the back, figures in the front,
// lines in the front. The editor part runs against index.html (build first with sh build.sh).
// Ends with ALL LAYER CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),serve=require('./serve');
const rd=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const E=new Function(rd('a1.js')+rd('a2.js')+rd('a9.js')+'\nreturn {layerMarkup,normFrame,layerOf,zRank,SAMPLES,ACTIONS,diagramSVG};')();
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

// ---------- the rules
{const L={id:'l',k:'move',pts:[[10,10],[40,10]]},T={id:'t',t:'o',n:'1',x:50,y:50};
 ok(E.layerOf(L,true)==='b'&&E.layerOf(T,false)==='f','default: lines in the back, figures in the front');
 ok(E.layerOf({...L,z:'f'},true)==='f'&&E.layerOf({...T,z:'b'},false)==='b','chosen layer wins');
 ok(E.layerOf({...L,z:'x'},true)==='b'&&E.layerOf({...T,z:7},false)==='f','a wrong value counts as no choice');
 ok([E.zRank(T,false),E.zRank({...T,z:'b'},false),E.zRank(L,true),E.zRank({...L,z:'f'},true)].join()==='2,0,1,3','rank: figure in the front 2, figure in the back 0, line in the back 1, line in the front 3');}

// ---------- the picture: where in the markup each one is drawn
const at=(s,id)=>{const i=s.indexOf(`data-ln="${id}"`),j=s.indexOf(`data-tk="${id}"`);return i>=0?i:j};
const base=()=>({tokens:[{id:'o1',t:'o',n:'1',x:40,y:40},{id:'o2',t:'o',n:'2',x:80,y:40},{id:'k1',t:'k',n:'',x:100,y:40},{id:'b',t:'b',n:'',x:50,y:30,holder:null}],
 lines:[{id:'m1',k:'move',c:'o',from:'o1',pts:[[40,40],[90,90]],order:1},{id:'f1',k:'free',c:'f',pts:[[10,10],[60,20]],order:1}]});
{const s=E.layerMarkup(base());
 ok(/^<g>(?:(?!<\/g><g>)[\s\S])*data-ln[\s\S]*<\/g><g>[\s\S]*data-tk[\s\S]*<\/g>$/.test(s)&&s.indexOf('data-ln="f1"')<s.indexOf('data-tk="o1"'),'default: all lines, then all figures, in two groups as always');
 ok(s.indexOf('data-ln="m1"')<s.indexOf('data-ln="f1"')&&at(s,'k1')<at(s,'o1')&&at(s,'o1')<at(s,'b'),'default: the order among lines and among figures is as it was');}
{const f=base();f.tokens.find(t=>t.id==='o2').z='b';const s=E.layerMarkup(f);
 ok(at(s,'o2')<at(s,'m1')&&at(s,'o2')<at(s,'f1'),'a figure in the back is drawn before (under) the lines');
 ok(Math.max(at(s,'m1'),at(s,'f1'))<Math.min(at(s,'o1'),at(s,'k1'),at(s,'b')),'the other figures stay over the lines');}
{const f=base();f.lines.find(l=>l.id==='m1').z='f';const s=E.layerMarkup(f);
 ok(at(s,'m1')>at(s,'o1')&&at(s,'m1')>at(s,'b')&&at(s,'m1')>at(s,'k1'),'a line in the front is drawn after (over) all figures');
 ok(at(s,'f1')<at(s,'o1'),'the other line stays under the figures');}
{const f=base();f.tokens.find(t=>t.id==='o2').z='b';f.lines.find(l=>l.id==='m1').z='f';const s=E.layerMarkup(f);
 ok([at(s,'o2'),at(s,'f1'),at(s,'o1'),at(s,'m1')].every((x,i,a)=>!i||a[i-1]<x),'all four: figure back, line back, figure front, line front');}
{const f=base();f.tokens.forEach(t=>t.z='f');f.lines.forEach(l=>l.z='b');
 ok(E.layerMarkup(f)===E.layerMarkup(base()),'choosing what is the default anyway changes nothing');}
{const f=base();f.tokens.forEach(t=>t.z='b');f.lines.forEach(l=>l.z='f');const s=E.layerMarkup(f);
 ok(Math.max(at(s,'o1'),at(s,'o2'),at(s,'k1'),at(s,'b'))<Math.min(at(s,'m1'),at(s,'f1')),'everything turned round: figures under, lines over');}
{const f=base();f.tokens[0].z='b';f.tokens[1].z='nope';f.lines[0].z={};f.lines[1].z='f';const n=E.normFrame(JSON.parse(JSON.stringify(f)));
 ok(n.tokens[0].z==='b'&&!('z' in n.tokens[1])&&!('z' in n.lines[0])&&n.lines[1].z==='f','old and foreign data: only "f" and "b" are kept');}
// the built-in plays and actions have no layer: not one of them changes
{let n=0,bad=0;for(const it of [...E.SAMPLES,...E.ACTIONS])for(const f of it.diagram.frames||[]){n++;const g=JSON.parse(JSON.stringify(f));
  if(/"z":/.test(JSON.stringify(g)))bad++}
 ok(n>100&&!bad,`built-in diagrams: no layer set anywhere (${n} steps)`);}

// ---------- the editor
async function editor(){
 let chromium;try{({chromium}=require('playwright'))}catch(e){ok(false,'playwright missing: editor checks not run');return}
 const srv=await serve(),URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch()),ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 // one of every figure and every line, well apart; the lines cross the row of figures nowhere
 const TK=[['o1','o','1',20,125],['d1','d','X1',50,125],['b','b','',80,125],['k1','k','',110,125],['c','c','T',135,125],['s','s',24,20,20]];
 const LN=[['move',104],['dribble',96],['pass',88],['screen',80],['handoff',72],['shot',64],['free',56]];
 const board={court:'half',cur:0,frames:[{tokens:TK.map(([id,t,n,x,y])=>({id,t,n,x,y,...(t==='b'?{holder:null}:{})})),
  lines:LN.map(([k,y])=>({id:'l-'+k,k,c:k==='free'?'f':'o',pts:[[30,y],[100,y]],order:1}))}]};
 await p.goto(URL+'#tafel');await p.evaluate(b=>{localStorage.clear();localStorage.setItem('courtplan.board',JSON.stringify(b))},board);
 await p.reload();await p.waitForTimeout(500);
 const scr=(x,y)=>p.evaluate(([x,y])=>{const s=document.querySelector('#board'),m=s.getScreenCTM(),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(m);return {x:r.x,y:r.y}},[x,y]);
 const stored=async()=>{await p.waitForTimeout(450);return p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.board')).frames[0])};
 const seg=()=>p.evaluate(()=>{const b=document.querySelector('#selbody #s-back'),f=document.querySelector('#selbody #s-front'),box=document.querySelector('#selbox');
  return b&&f&&!box.hidden?{back:b.getAttribute('aria-pressed'),front:f.getAttribute('aria-pressed'),names:b.textContent.trim()+'|'+f.textContent.trim(),group:b.parentElement.getAttribute('aria-label')}:null});
 const before=(a,b)=>p.evaluate(([a,b])=>{const x=document.querySelector(`#layer ${a}`),y=document.querySelector(`#layer ${b}`);return !!x&&!!y&&!!(x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_FOLLOWING)},[a,b]);
 const zOf=(f,id)=>{const o=f.tokens.find(t=>t.id===id)||f.lines.find(l=>l.id===id);return o&&o.z};
 await p.keyboard.press('v');await p.waitForTimeout(100);

 // every figure and every line: choose, see, choose back
 const things=[...TK.map(([id,,,x,y])=>({id,name:'figure '+id,pos:[x,y],line:false})),...LN.map(([k,y])=>({id:'l-'+k,name:'line '+k,pos:[65,y],line:true}))];
 for(const th of things){
  const c=await scr(...th.pos);await p.mouse.click(c.x,c.y);await p.waitForTimeout(150);
  const s0=await seg();
  ok(!!s0&&s0.names==='Hintergrund|Vordergrund'&&s0.group==='Ebene',`${th.name}: the selection box offers Hintergrund / Vordergrund`);if(!s0)continue;
  const dflt=th.line?'back':'front',other=th.line?'front':'back';
  ok(s0[dflt]==='true'&&s0[other]==='false',`${th.name}: shows ${th.line?'Hintergrund':'Vordergrund'} as it is drawn now`);
  await p.click(`#selbody #s-${other}`);await p.waitForTimeout(100);
  const s1=await seg(),f1=await stored();
  ok(s1&&s1[other]==='true'&&s1[dflt]==='false'&&zOf(f1,th.id)===(th.line?'f':'b'),`${th.name}: chosen ${th.line?'Vordergrund':'Hintergrund'}, kept in the board (z=${zOf(f1,th.id)})`);
  await p.click(`#selbody #s-${dflt}`);await p.waitForTimeout(100);
  const f2=await stored();
  ok(zOf(f2,th.id)===undefined&&(await seg())[dflt]==='true',`${th.name}: back to the usual layer, nothing left in the data`);
 }

 // what the choice does to the picture: o1 stands where the move line passes
 // a figure and a line that cover each other: the line runs through the figure o1 and the cone k1
 const cross={court:'half',cur:0,frames:[{tokens:[{id:'o1',t:'o',n:'1',x:60,y:80},{id:'k1',t:'k',n:'',x:100,y:80}],
  lines:[{id:'m',k:'move',c:'o',pts:[[40,80],[120,80]],order:1}]}]};
 await p.evaluate(b=>localStorage.setItem('courtplan.board',JSON.stringify(b)),cross);await p.reload();await p.waitForTimeout(500);
 await p.keyboard.press('v');
 ok(await before('[data-ln="m"]','[data-tk="o1"]'),'the line runs under the figure at first');
 // a figure in the back goes under the line, the other one stays over it; the next step keeps the layer
 let c=await scr(60,80);await p.mouse.click(c.x,c.y);await p.waitForTimeout(150);
 await p.click('#selbody #s-back');await p.waitForTimeout(100);
 ok(await before('[data-tk="o1"]','[data-ln="m"]')&&await before('[data-ln="m"]','[data-tk="k1"]'),'figure in the back: o1 is drawn under the line, the cone still over it');
 await p.waitForTimeout(450);
 const nz=await p.evaluate(()=>{const f=JSON.parse(localStorage.getItem('courtplan.board')).frames[0];return nextFrame(f).tokens.find(t=>t.id==='o1').z});
 ok(nz==='b','"Neuer Schritt": the figure keeps its layer ('+nz+')');
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 ok(await before('[data-ln="m"]','[data-tk="o1"]'),'undo: o1 is over the line again');
 // a line in the front is drawn over both figures
 c=await scr(80,80);await p.mouse.click(c.x,c.y);await p.waitForTimeout(150);
 await p.click('#selbody #s-front');await p.waitForTimeout(100);
 ok(await before('[data-tk="o1"]','[data-ln="m"]')&&await before('[data-tk="k1"]','[data-ln="m"]'),'line in the front: it is now drawn over both figures');
 const stillSel=await p.evaluate(()=>!!document.querySelector('#layer .halo'));ok(stillSel,'the line stays selected after the choice');
 // undo and redo bring the layer back and forth
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 ok(await before('[data-ln="m"]','[data-tk="o1"]'),'undo: the line is under the figures again');
 await p.keyboard.press('Control+Shift+z');await p.waitForTimeout(150);
 ok(await before('[data-tk="o1"]','[data-ln="m"]'),'redo: the line is over them');
 // a reload keeps it
 await p.waitForTimeout(450);await p.reload();await p.waitForTimeout(500);
 ok(await before('[data-tk="o1"]','[data-ln="m"]'),'after a reload the line is still in the front');
 // the legend, the library and the thumbnails draw the same way
 ok(await p.evaluate(()=>{const f={tokens:[{id:'a',t:'o',n:'1',x:50,y:50,z:'b'}],lines:[{id:'x',k:'move',pts:[[10,50],[90,50]],order:1}]};const s=diagramSVG({court:'half',frames:[f]});return s.indexOf('data-tk="a"')<s.indexOf('data-ln="x"')}),'library and thumbnails: the same layers');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();
}
editor().then(()=>{console.log(fails?`${fails} LAYER CHECKS FAILED`:'ALL LAYER CHECKS PASSED');process.exit(fails?1:0)},e=>{console.log('FAIL',e.stack);process.exit(1)});
