// node tests/geraete-test.js [--file PATH] [--quick] [--only NAME] [--shots DIR] [--prefix P] [--json PATH]
// Checks the layout on phones, tablets and computers, upright and on the side, light and dark, with the presets
// "Standard" and "Spielfeldrand": nothing cut off, covered, too small for a finger or under the notch / home bar,
// no sideways scrolling, no text running out of its box, no page errors; turning the device keeps the state.
// Default file: dist/index.html when it exists, else index.html. Ends with ALL DEVICE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve'),path=require('path'),fs=require('fs');
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:(process.argv[i+1]||d)},has=k=>process.argv.includes(k);
const ROOT=path.join(__dirname,'..'),DIST=path.join(ROOT,'dist','index.html');
const FILE=path.resolve(arg('--file',fs.existsSync(DIST)?DIST:path.join(ROOT,'index.html')));
let URL=/^https?:/.test(arg('--file',''))?arg('--file',''):''; // a file is served on http://localhost, see below
const QUICK=has('--quick'),ONLY=arg('--only',''),SHOTS=arg('--shots',''),PREFIX=arg('--prefix',''),JSONOUT=arg('--json','');

// name, width, height (upright), touch, insets upright, insets on the side
const N0={t:0,r:0,b:0,l:0},NOTCH={t:47,r:0,b:34,l:0},NOTCH_Q={t:0,r:47,b:21,l:47},HOME={t:0,r:0,b:20,l:0};
const DEVICES=[
 ['iPhone SE',375,667,true,N0,N0],['iPhone 15',393,852,true,NOTCH,NOTCH_Q],['iPhone 15 Pro Max',430,932,true,NOTCH,NOTCH_Q],
 ['Pixel 7',412,915,true,N0,N0],['Android klein',360,800,true,N0,N0],
 ['iPad mini',744,1133,true,HOME,HOME],['iPad Air',820,1180,true,HOME,HOME],['iPad Pro 12.9',1024,1366,true,HOME,HOME],['Android-Tablet',800,1280,true,N0,N0],
 ['PC 1280',1280,720,false],['PC 1366',1366,768,false],['PC 1536',1536,864,false],['PC 1440',1440,900,false],['PC 1920',1920,1080,false],['PC 2560',2560,1440,false],['PC-Zoom-200',960,540,false],
].map(([name,w,h,touch,ins,insQ])=>({name,w,h,touch,ins:ins||N0,insQ:insQ||N0,pc:!touch}));
const QUICKSET=['iPhone SE','iPhone 15','iPad mini','iPad Air','PC 1366','PC 1920'];
const SHOTSET=['iPhone 15','iPad Air','PC 1366'];

let fails=0;const report=[],sum={};
const note=(combo,issues)=>{if(!issues.length)return;fails++;report.push({combo,issues});
 for(const i of issues){const k=i.split(' ')[0];sum[k]=(sum[k]||0)+1}
 console.log('FAIL',combo+':',issues.slice(0,8).join(' | ')+(issues.length>8?` | … (${issues.length-8} more)`:''))};

// runs in the page: everything a person could tap must be on screen, uncovered, big enough and outside the insets
const AUDIT=o=>{
 const W=innerWidth,H=innerHeight,out=[];
 const desc=el=>{if(!el||!el.tagName)return '?';let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;else if(typeof el.className==='string'&&el.className.trim())s+='.'+el.className.trim().split(/\s+/).slice(0,2).join('.');
  const t=(el.getAttribute('aria-label')||(el.dataset&&el.dataset.tool)||el.textContent||'').trim().replace(/\s+/g,' ').slice(0,18);return s+(t?'«'+t+'»':'')};
 const vis=el=>{if(!el.checkVisibility||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;const r=el.getBoundingClientRect();return r.width>1&&r.height>1};
 const scroller=(el,ax)=>{for(let p=el.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){const cs=getComputedStyle(p),ov=ax==='x'?cs.overflowX:cs.overflowY;
  if((ov==='auto'||ov==='scroll')&&(ax==='x'?p.scrollWidth>p.clientWidth+1:p.scrollHeight>p.clientHeight+1))return p}return null};
 const fixedish=el=>{for(let p=el;p&&p!==document.documentElement;p=p.parentElement){const cs=getComputedStyle(p),ps=cs.position;
  if(p.id==='live'&&p.scrollHeight>p.clientHeight+1)return false; // the timer fills the screen: taller than it, it scrolls like a page
  // sticky only counts when it sticks to the top or the bottom (a slider that only sticks sideways scrolls with the page)
  if(ps==='fixed'||(ps==='sticky'&&(cs.top!=='auto'||cs.bottom!=='auto')))return true;if(p.tagName==='DIALOG'&&p.open)return true}return false};
 const de=document.documentElement;if(de.scrollWidth>W+1)out.push(`hscroll ${de.scrollWidth}>${W}`);
 const dlgs=[...document.querySelectorAll('dialog[open]')],scope=dlgs.length?dlgs[dlgs.length-1]:document.querySelector('#live:not([hidden])')||document;
 const LAYER='#tmore,#tip,#toast,.hint,[data-sheet=open],dialog[open],#hud:not([hidden])';
 // scrolled away inside a scrolling box (a strip of steps, a list): not on screen, so neither covered nor under an inset
 const away=el=>{const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;for(let p=el.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){const cs=getComputedStyle(p);
  if(/auto|scroll|hidden/.test(cs.overflowX+cs.overflowY)&&(p.scrollWidth>p.clientWidth+1||p.scrollHeight>p.clientHeight+1)){const q=p.getBoundingClientRect();if(cx<q.left||cx>q.right||cy<q.top||cy>q.bottom)return true}}return false};
 const SEL='button,a[href],input:not([type=hidden]),select,textarea,[role=button],[tabindex]:not([tabindex="-1"])';
 for(const el of scope.querySelectorAll(SEL)){   // .nlt: the lines of a note lie under each other like text
  if(!vis(el)||el.closest('[inert],[hidden]'))continue;
  const r=el.getBoundingClientRect(),lab=el.closest('label'),m=lab?lab.getBoundingClientRect():r;
  if(!scroller(el,'x')&&(r.left<-.5||r.right>W+.5))out.push(`outside-x ${desc(el)} ${Math.round(r.left)}..${Math.round(r.right)}/${W}`);
  const fx=fixedish(el),gone=away(el);
  if(fx&&!scroller(el,'y')&&(r.top<-.5||r.bottom>H+.5))out.push(`outside-y ${desc(el)} ${Math.round(r.top)}..${Math.round(r.bottom)}/${H}`);
  // a row cut off at the edge of its scrolling list: only the part that shows counts
  const sc=scroller(el,'y'),sq=sc&&sc.getBoundingClientRect(),vt=sq?Math.max(r.top,sq.top):r.top,vb=sq?Math.min(r.bottom,sq.bottom):r.bottom;
  if(fx&&!gone&&r.bottom>0&&r.top<H&&(vt<o.t-.5||vb>H-o.b+.5||r.left<o.l-.5||r.right>W-o.r+.5))out.push(`inset ${desc(el)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  if(!gone&&cx>o.l&&cx<W-o.r&&cy>o.t&&cy<H-o.b&&!scroller(el,'y')){const hit=document.elementFromPoint(cx,cy);
   // content of a scrolling page that sits behind a fixed bar can be scrolled out from under it: not covered
   const under=hit&&!fx&&fixedish(hit)&&document.documentElement.scrollHeight-innerHeight-scrollY>=H-cy;
   if(hit&&hit!==el&&!el.contains(hit)&&!(lab&&lab.contains(hit))&&!(hit.closest(LAYER)&&!el.closest(LAYER))&&!under)out.push(`covered ${desc(el)} by ${desc(hit)}`)}
  if(o.touch&&!el.disabled&&!el.matches('.nlt')&&(m.width<43.5||m.height<43.5))out.push(`small ${desc(el)} ${Math.round(m.width)}x${Math.round(m.height)}`);
 }
 for(const el of scope.querySelectorAll('button,label,h1,h2,h3,p,a,dt,dd,li,th,td,summary,span,small')){
  if(!vis(el)||el.clientWidth<=0||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  const cs=getComputedStyle(el);if(cs.overflowX==='auto'||cs.overflowX==='scroll'||cs.textOverflow==='ellipsis')continue;
  if(el.scrollWidth>el.clientWidth+1)out.push(`text ${desc(el)} ${el.scrollWidth}>${el.clientWidth}`)}
 return [...new Set(out)];
};
// the court (or video), the tool bar and "Abspielen" can be seen without scrolling
const STAGE=o=>{const W=innerWidth,H=innerHeight,out=[],v=location.hash.slice(1)||'tafel';
 const ids=v==='video'?['#vstage','#vtools']:['#board','#tools','#f-play'];
 // a tool bar is judged by its buttons: its background may reach the edge of the screen (spec 5.2)
 const box=el=>{if(!el.matches('.tools'))return el.getBoundingClientRect();const c=el.getBoundingClientRect();let l=1e9,t=1e9,r=-1e9,b=-1e9;
  for(const x of el.querySelectorAll(':scope>button')){const q=x.getBoundingClientRect();if(q.width<1||q.right<=c.left||q.left>=c.right||q.bottom<=c.top||q.top>=c.bottom)continue;l=Math.min(l,q.left);t=Math.min(t,q.top);r=Math.max(r,q.right);b=Math.max(b,q.bottom)}
  return r<l?c:{left:l,top:t,right:r,bottom:b,width:r-l,height:b-t}};
 for(const s of ids){const el=document.querySelector(s);if(!el){out.push('missing '+s);continue}const r=box(el);
  if(r.width<2||r.height<2){out.push('stage-hidden '+s);continue}
  if(r.left<o.l-.5||r.top<o.t-.5||r.right>W-o.r+.5||r.bottom>H-o.b+.5)out.push(`stage-cut ${s} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)} in ${W}x${H}`);
  else if(s!=='#tools'&&s!=='#vtools'){const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(hit&&hit!==el&&!el.contains(hit)&&!hit.closest('#tip,#toast,.hint'))out.push(`stage-covered ${s} by ${hit.tagName.toLowerCase()}${hit.id?'#'+hit.id:''}`)}}
 return out};

async function makeVideo(br){
 const p=await br.newPage();await p.goto('about:blank');
 const b64=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
  const rec=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'}),parts=[];rec.ondataavailable=e=>parts.push(e.data);
  rec.start();const t0=performance.now();await new Promise(res=>{const f=()=>{const t=performance.now()-t0;g.fillStyle='#c9a26b';g.fillRect(0,0,640,360);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(80+t/50,60,480,240);
   if(t<1200)requestAnimationFrame(f);else res()};f()});rec.stop();await new Promise(r=>rec.onstop=r);
  const buf=await new Blob(parts,{type:'video/webm'}).arrayBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)});
 await p.close();return Buffer.from(b64,'base64');
}

async function job(br,d,q,preset,video){
 const W=q?Math.max(d.w,d.h):d.w,H=q?Math.min(d.w,d.h):d.h,ins=q?d.insQ:d.ins,lage=q||d.pc?'quer':'hochkant';
 const ctx=await br.newContext({viewport:{width:W,height:H},hasTouch:d.touch,isMobile:d.touch,deviceScaleFactor:1});
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 // a real device knows its insets before the first layout: set them, then let the page lay itself out again
 const setIns=()=>p.evaluate(i=>{const s=document.documentElement.style;for(const k of ['t','r','b','l'])s.setProperty('--safe-'+k,i[k]+'px');dispatchEvent(new Event('resize'))},ins);
 const o={...ins,touch:d.touch};
 const go=async h=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(350)};
 await p.goto(URL+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);await setIns();
 if(preset==='Spielfeldrand'){await p.click('#hud-open');await p.waitForTimeout(250);await p.click('#hud .hpre label:has([data-preset=rand])');await p.waitForTimeout(250);await p.click('#hud-open').catch(()=>p.keyboard.press('Escape'));await p.waitForTimeout(250)}
 const tap=async s=>{const l=p.locator(s).first();if(!await l.count()||!await l.isVisible())return false;if(d.touch)await l.tap();else await l.click();await p.waitForTimeout(250);return true};
 // windows slide in: measure them where they come to rest, however slow the machine is
 const settled=()=>p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect&&a.effect.getComputedTiming().endTime<Infinity).map(a=>a.finished.catch(()=>0))).then(()=>0));
 const esc=async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(200)};
 for(const theme of ['light','dark']){
  await p.emulateMedia({colorScheme:theme});await p.waitForTimeout(150);
  const tag=`${d.name} ${lage} ${theme==='light'?'hell':'dunkel'} ${preset}`;
  const check=async(view,extra=[])=>{await settled();const a=await p.evaluate(AUDIT,o);note(`${tag} ${view}`,[...extra,...a])};
  await go('tafel');await p.evaluate(()=>scrollTo(0,0));
  if(SHOTS&&theme==='light'&&preset==='Standard'&&SHOTSET.includes(d.name))await p.screenshot({path:path.join(SHOTS,`${PREFIX}${d.name.replace(/\s+/g,'-').toLowerCase()}-${lage}.png`)});
  await check('Tafel',await p.evaluate(STAGE,o));
  // a line chosen
  const pt=await p.evaluate(()=>{const h=document.querySelector('#board [data-ln] .hit');if(!h)return null;const L=h.getTotalLength(),q=h.getPointAtLength(L/2),m=h.getScreenCTM();return {x:m.a*q.x+m.c*q.y+m.e,y:m.b*q.x+m.d*q.y+m.f}});
  if(pt){if(d.touch)await p.touchscreen.tap(pt.x,pt.y);else await p.mouse.click(pt.x,pt.y);await p.waitForTimeout(300);await check('Tafel mit Auswahl');await esc()}
  if(await tap('#b-save')){await check('Speichern-Fenster');await esc()}
  if(await tap('#tools .more')){await check('Menü Weitere');await esc()}
  if(await tap('#hud-open')){await check('Ansicht anpassen');await esc();if(await p.locator('#hud:not([hidden])').count())await tap('#hud-open')}
  // empty at first, then with own entries
  await go('bibliothek');if(theme==='light'){await check('Bibliothek leer');await p.evaluate(L=>{L.forEach(o=>put('items',o));renderLib()},require('./uebungen')());await p.waitForTimeout(150)}
  await check('Bibliothek');
  // the storage window and the import preview (App task 5)
  if(await tap('#status')){await check('Speicher-Fenster');await esc()}
  if(await p.locator('#imp-file').count()){await p.setInputFiles('#imp-file',{name:'a.courtplan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'courtplan',format:1,exported:'2026-12-18T10:00:00Z',items:[{id:'g1',kind:'play',title:'Geräte-Prüfung',diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:1}],plans:[],videos:[]}))});
   await p.waitForTimeout(400);await check('Import-Vorschau');await esc()}
  await go('training');await check('Training');
  // constraints: on a block, the choice, a new one, the timer
  if(await p.locator('#p-tpl2').count())await tap('#p-tpl2');
  if(await tap('.blk [data-radd]')){for(const n of [0,13])if(await p.locator(`[data-rt="${n}"]`).getAttribute('aria-pressed')==='false')await tap(`[data-rt="${n}"]`);await check('Constraints wählen');await tap('#rl-new');await check('Neuer Constraint');await tap('#dlg [data-close]');await check('Training mit Constraints');
   if(await tap('#p-live')){await check('Timer mit Constraints');await tap('#l-close')}}
  // the playing system: empty, then the example with its four parts, the windows and the sheet
  await go('system');if(await tap('#sy-smp'))await p.waitForTimeout(150);
  for(const t of ['d','t','g','o']){await tap(`#sy [data-tab=${t}]`);await check('Spielsystem '+t)}
  if(await tap('#sy [data-edit]')){await check('Spielsystem Eintrag');await esc()}
  if(await tap('#sy [data-add]')){await check('Spielsystem Auswahl');await esc()}
  if(await tap('#sy-sheet')){await check('Spielblatt');await esc()}
  if(video&&theme==='light'){await go('video');await p.setInputFiles('#v-file',{name:'test.webm',mimeType:'video/webm',buffer:video});
   await p.waitForSelector('#vmain:not([hidden])',{timeout:8000}).catch(()=>{});await p.waitForTimeout(900);
   await check('Video',await p.evaluate(STAGE,o))}
 }
 // turning the device keeps the state
 if(d.touch&&preset==='Standard'){
  await p.emulateMedia({colorScheme:'light'});await go('tafel');await p.keyboard.press('p');await tap('#f-next');
  const st=()=>p.evaluate(()=>({tool:document.querySelector('#board').dataset.tool,step:document.querySelector('#f-count').textContent}));
  const s0=await st();
  for(const [w,h,i,l] of [[H,W,q?d.ins:d.insQ,q?'hochkant':'quer'],[W,H,ins,lage]]){
   await p.setViewportSize({width:w,height:h});await p.evaluate(i=>{const s=document.documentElement.style;for(const k of ['t','r','b','l'])s.setProperty('--safe-'+k,i[k]+'px');dispatchEvent(new Event('resize'))},i);await p.waitForTimeout(500);
   const s1=await st(),x=[];if(s1.tool!==s0.tool||s1.step!==s0.step)x.push(`state ${JSON.stringify(s0)}→${JSON.stringify(s1)}`);
   x.push(...await p.evaluate(STAGE,{...i,touch:true}),...await p.evaluate(AUDIT,{...i,touch:true}));note(`${d.name} gedreht nach ${l}`,x)}
 }
 if(errs.length)note(`${d.name} ${lage} ${preset}`,errs.map(e=>'pageerror '+e.slice(0,120)));
 await ctx.close();
}

(async()=>{
 if(!URL&&!fs.existsSync(FILE)){console.log('FAIL file missing '+FILE);process.exit(1)}
 const srv=URL?null:await serve(path.dirname(FILE));if(srv)URL=srv.url+encodeURIComponent(path.basename(FILE));
 console.log('file',srv?FILE:URL);if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
 const br=require('./uebungen').brett(introSeen(await chromium.launch())),video=await makeVideo(br).catch(()=>null);
 const jobs=[];
 for(const d of DEVICES){if(QUICK&&!QUICKSET.includes(d.name))continue;if(ONLY&&!d.name.toLowerCase().includes(ONLY.toLowerCase()))continue;
  for(const q of d.pc?[false]:[false,true])for(const preset of d.pc?['Standard']:['Standard','Spielfeldrand'])jobs.push([d,q,preset])}
 let i=0;const worker=async()=>{while(i<jobs.length){const [d,q,pr]=jobs[i++];try{await job(br,d,q,pr,pr==='Standard'?video:null)}catch(e){note(`${d.name} ${q?'quer':'hochkant'} ${pr}`,['crash '+e.message.split('\n')[0].slice(0,160)])}}};
 await Promise.all([worker(),worker(),worker(),worker()]);
 await br.close();if(srv)srv.close();
 if(JSONOUT)fs.writeFileSync(JSONOUT,JSON.stringify({sum,report},null,1));
 console.log('summary',JSON.stringify(sum),'combinations failing:',fails,'of jobs',jobs.length);
 console.log(fails?`${fails} DEVICE CHECKS FAILED`:'ALL DEVICE CHECKS PASSED');process.exit(fails?1:0);
})();
