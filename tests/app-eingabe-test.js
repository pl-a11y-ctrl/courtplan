// node tests/app-eingabe-test.js – layout by space (phone, phone on its side, tablet, PC), the side panel as a sheet
// on tablets, safe areas, no pull-to-refresh, long press, pen and palm, turning the device with open windows.
// Runs against index.html (build first with ./build.sh). Ends with ALL INPUT CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
// on screen: has a size, lies at least partly inside the window, is not hidden
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.closest('[hidden]'))return false;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
 return r.width>0&&r.height>0&&r.right>1&&r.left<innerWidth-1&&r.bottom>1&&r.top<innerHeight-1&&cs.visibility!=='hidden'},s);
const rect=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,r:r.right,b:r.bottom}},s);
const lay=p=>p.evaluate(()=>document.documentElement.dataset.lay);
const txt=async(p,s)=>((await p.locator(s).first().textContent().catch(()=>''))||'').trim();
const sheet=p=>p.evaluate(()=>document.querySelector('#side-tafel').dataset.sheet||'');
const selShown=p=>p.evaluate(()=>!document.querySelector('#selbox').hidden);
async function open(br,w,h,touch){
 const ctx=await br.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);
 return {ctx,p,errs,cdp:await ctx.newCDPSession(p)};
}
// a point on the board, as a share of its width and height
const at=async(p,fx,fy)=>{const r=await rect(p,'#board');return {x:Math.round(r.x+r.w*fx),y:Math.round(r.y+r.h*fy)}};
const pen=(cdp,type,q,b=1)=>cdp.send('Input.dispatchMouseEvent',{type,x:q.x,y:q.y,button:'left',buttons:type==='mouseReleased'?0:b,clickCount:type==='mouseMoved'?0:1,pointerType:'pen'});
const touch=(cdp,type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:q.x,y:q.y,id:7}]});
async function swipe(cdp,a,b,n=6){await touch(cdp,'touchStart',a);for(let i=1;i<=n;i++)await touch(cdp,'touchMove',{x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n});await touch(cdp,'touchEnd',b)}

// 1. the basics: which layout for which size, no pull-to-refresh, safe areas, long press
async function basics(br){
 const {ctx,p,errs}=await open(br,1366,860,false);
 const L=await p.evaluate(()=>typeof layOf==='function'?[layOf(390,844),layOf(844,390),layOf(820,1180),layOf(1180,820),layOf(1133,744),layOf(1366,768)].join(','):'missing');
 ok(L==='phone,phone-l,tab,pc,tab,pc','layout: layOf gives phone,phone-l,tab,pc,tab,pc ('+L+')');
 ok(await lay(p)==='pc','layout: 1366×860 is pc ('+await lay(p)+')');
 await p.setViewportSize({width:900,height:1100});await p.waitForTimeout(300);
 ok(await lay(p)==='tab','layout: 900×1100 is tab after resizing ('+await lay(p)+')');
 await p.setViewportSize({width:1366,height:860});await p.waitForTimeout(300);
 const o=await p.evaluate(()=>[getComputedStyle(document.documentElement).overscrollBehaviorY,getComputedStyle(document.body).overscrollBehaviorY].join(','));
 ok(o==='none,none','page: no pull-to-refresh on html and body ('+o+')');
 ok(await p.evaluate(()=>/viewport-fit=cover/.test(document.querySelector('meta[name=viewport]').content)),'page: viewport-fit=cover');
 const sv=await p.evaluate(()=>['t','r','b','l'].map(k=>getComputedStyle(document.documentElement).getPropertyValue('--safe-'+k).trim()).join(','));
 ok(sv==='0px,0px,0px,0px','page: --safe-t|r|b|l are set, 0 without a notch ('+sv+')');
 ok(await p.evaluate(()=>getComputedStyle(document.body).hyphens==='auto'),'page: long words may break (hyphens:auto)');
 const cm=await p.evaluate(()=>['#board','#vstage'].map(s=>{const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.querySelector(s).dispatchEvent(ev);return ev.defaultPrevented}).join(','));
 ok(cm==='true,true','long press: no context menu on the board and the video ('+cm+')');
 const us=await p.evaluate(()=>['#board','#vstage','#tools','#vtools'].map(s=>getComputedStyle(document.querySelector(s)).userSelect).join(','));
 ok(us==='none,none,none,none','long press: nothing gets marked on board, video and tool bars ('+us+')');
 ok(await p.evaluate(()=>[...document.querySelectorAll('style')].some(s=>/#board[^{}]*\{[^}]*-webkit-touch-callout:\s*none/.test(s.textContent))),'long press: no callout on the board (-webkit-touch-callout:none)');
 ok(!errs.length,'basics: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 2. tablet upright: the side panel is a sheet from the right, opened by a button above the court
async function tablet(br){
 const {ctx,p,errs,cdp}=await open(br,820,1180,true);
 ok(await lay(p)==='tab','tablet: 820×1180 is tab ('+await lay(p)+')');
 ok(!await vis(p,'#side-tafel'),'tablet: side panel not on screen at first');
 ok(await vis(p,'#b-side')&&await txt(p,'#b-side')==='Seitenleiste','tablet: button „Seitenleiste“ above the court ('+await txt(p,'#b-side')+')');
 if(await vis(p,'#b-side')){
  await p.locator('#b-side').tap();await p.waitForTimeout(400);
  const r=await rect(p,'#side-tafel');
  ok(await sheet(p)==='open'&&await vis(p,'#side-tafel')&&r&&r.r<=821&&r.w>=280&&r.w<=420,'tablet: tap opens the sheet at the right, about 320 px wide ('+(r&&Math.round(r.x)+'+'+Math.round(r.w))+')');
  ok(await vis(p,'#legend>summary'),'tablet: the legend is in the sheet');
  const q=await at(p,.2,.5);
  ok(await p.evaluate(q=>!!document.elementFromPoint(q.x,q.y).closest('#board'),q),'tablet: the court stays free at the left while the sheet is open');
  await p.keyboard.press('Escape');await p.waitForTimeout(400);
  ok(await sheet(p)!=='open'&&!await vis(p,'#side-tafel'),'tablet: Esc closes the sheet');
  // a player on the court: selected, the button says „Auswahl“, the sheet does not open by itself
  await p.keyboard.press('a');const t1=await at(p,.3,.5);await p.touchscreen.tap(t1.x,t1.y);await p.waitForTimeout(300);
  ok(await selShown(p)&&await sheet(p)!=='open','tablet: placing a player selects it, the sheet stays closed');
  ok(await txt(p,'#b-side')==='Auswahl','tablet: the button says „Auswahl“ ('+await txt(p,'#b-side')+')');
  await p.locator('#b-side').tap();await p.waitForTimeout(400);
  ok(await sheet(p)==='open'&&await vis(p,'#selbox'),'tablet: tapping „Auswahl“ opens the sheet at the selection');
  // the court can still be used: deselect and select again with the sheet open
  await p.locator('#tools [data-tool=sel]').tap();await p.waitForTimeout(200);
  const e1=await at(p,.15,.2);await p.touchscreen.tap(e1.x,e1.y);await p.waitForTimeout(300);
  ok(!await selShown(p)&&await txt(p,'#b-side')==='Seitenleiste','tablet: a tap on the empty court clears the selection while the sheet is open');
  await p.touchscreen.tap(t1.x,t1.y);await p.waitForTimeout(300);
  ok(await selShown(p),'tablet: a tap on the player selects it while the sheet is open');
  // swipe to the right closes it
  // (from the bare sheet or a line of explanation, away from fields, labels and buttons: a swipe that starts on a slider, a field or a drawing surface is not one)
  const sr=await rect(p,'#side-tafel');
  const sy=sr?await p.evaluate(({x,y0,h})=>{const bare=y=>[-8,0,8].every(d=>{const e=document.elementFromPoint(x,y+d);return !!e&&(e.id==='side-tafel'||e.matches('#side-tafel .sbb,#side-tafel .info'))});
   for(let d=0;d<h/2;d+=6)for(const y of [y0+h/2+d,y0+h/2-d])if(bare(y))return Math.round(y);return Math.round(y0+h/2)},{x:Math.round(sr.x+60),y0:sr.y,h:sr.h}):0;
  if(sr){await swipe(cdp,{x:Math.round(sr.x+60),y:sy},{x:Math.round(sr.x+220),y:sy});await p.waitForTimeout(400)}
  ok(await sheet(p)!=='open','tablet: swiping to the right closes the sheet');
  // something selected at the right: the sheet must not cover it
  await p.keyboard.press('a');const t2=await at(p,.85,.5);await p.touchscreen.tap(t2.x,t2.y);await p.waitForTimeout(300);
  await p.locator('#b-side').tap();await p.waitForTimeout(400);
  const r2=await rect(p,'#side-tafel');
  ok(await sheet(p)==='open'&&r2&&(t2.x<r2.x||t2.x>r2.r),'tablet: the sheet does not cover the selected player ('+(r2&&Math.round(r2.x)+'–'+Math.round(r2.r))+', player at '+t2.x+')');
  // Review Focus 4: turning with the sheet open
  await p.setViewportSize({width:1180,height:820});await p.waitForTimeout(500);
  const r3=await rect(p,'#side-tafel');
  ok(await lay(p)==='pc'&&await sheet(p)!=='open','turn: 1180×820 is pc, no sheet any more ('+await lay(p)+','+await sheet(p)+')');
  ok(await vis(p,'#side-tafel')&&r3&&r3.x>590,'turn: the side panel stands at the right of the court ('+(r3&&Math.round(r3.x))+')');
  ok(!await vis(p,'#b-side'),'turn: no sheet button on pc');
 }
 // the video area has the same button
 await p.setViewportSize({width:820,height:1180});await p.goto(URL+'#video');await p.waitForTimeout(400);
 ok(await p.locator('#vb-side').count()===1,'video: it has a sheet button too');
 ok(!errs.length,'tablet: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 3. phone on its side: the tool bar at the left, the court uses the full height
async function phoneSide(br){
 const {ctx,p,errs}=await open(br,844,390,true);
 ok(await lay(p)==='phone-l','side: 844×390 is phone-l ('+await lay(p)+')');
 const t=await rect(p,'#tools'),b=await rect(p,'#board'),f=await rect(p,'#f-play');
 ok(t&&t.x<10&&t.h>t.w,'side: tool bar at the left, upright ('+(t&&[Math.round(t.x),Math.round(t.w),Math.round(t.h)].join(','))+')');
 ok(b&&b.h>=300&&b.y>=0&&b.b<=390,'side: the court is at least 300 high and fully on screen ('+(b&&[Math.round(b.y),Math.round(b.h)].join(','))+')');
 ok(f&&f.y>=0&&f.b<=390&&f.x>=0&&f.r<=844,'side: „Abspielen“ on screen without scrolling ('+(f&&[Math.round(f.x),Math.round(f.y)].join(','))+')');
 ok(!errs.length,'side: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 4. pen: long press shows the name, a palm on the court while drawing starts no second line
async function pens(br){
 const {ctx,p,errs,cdp}=await open(br,820,1180,true);
 const pb=await rect(p,'#tools [data-tool=pass]');
 if(pb){const q={x:Math.round(pb.x+pb.w/2),y:Math.round(pb.y+pb.h/2)};await pen(cdp,'mousePressed',q);await p.waitForTimeout(750);
  ok(await vis(p,'#tip')&&/Pass/.test(await txt(p,'#tip')),'pen: a long press on „Pass“ shows its name ('+await txt(p,'#tip')+')');
  await pen(cdp,'mouseReleased',q);await p.waitForTimeout(200)}
 else ok(false,'pen: no „Pass“ button in the tool bar');
 await p.keyboard.press('l');await p.waitForTimeout(100);
 // the lines on the court: their ids and their size on screen
 const lines=()=>p.evaluate(()=>{const m={};for(const e of document.querySelectorAll('#layer [data-ln]')){const r=e.getBoundingClientRect(),o=m[e.dataset.ln];
  m[e.dataset.ln]=o?{x:Math.min(o.x,r.left),y:Math.min(o.y,r.top),r:Math.max(o.r,r.right),b:Math.max(o.b,r.bottom)}:{x:r.left,y:r.top,r:r.right,b:r.bottom}}return m});
 const n=async()=>Object.keys(await lines()).length;
 const draw=async(palm)=>{const a=await at(p,.3,.35),b=await at(p,.7,.35);await pen(cdp,'mousePressed',a);
  for(let i=1;i<=10;i++){await pen(cdp,'mouseMoved',{x:a.x+(b.x-a.x)*i/10,y:a.y});
   if(palm&&i===4){const c=await at(p,.5,.8);await touch(cdp,'touchStart',c);await touch(cdp,'touchMove',{x:c.x+60,y:c.y+40});await touch(cdp,'touchMove',{x:c.x+120,y:c.y+60})}
   if(palm&&i===7)await touch(cdp,'touchEnd',{x:0,y:0})}
  await pen(cdp,'mouseReleased',b);await p.waitForTimeout(300)};
 const n0=await n();await draw(false);const n1=await n();
 ok(n1===n0+1,'pen: draws a line like the mouse ('+n0+'→'+n1+')');
 const before=await lines();await draw(true);const after=await lines(),n2=Object.keys(after).length;
 const nid=Object.keys(after).find(k=>!before[k]),l=nid?after[nid]:{x:0,y:0,r:0,b:0},bw=(await rect(p,'#board')).w;
 ok(n2===n1+1&&l.r-l.x>bw*.3&&l.b-l.y<40,'pen: a palm on the court while drawing starts no line and leaves the pen line whole ('+n1+'→'+n2+', line '+Math.round(l.r-l.x)+'×'+Math.round(l.b-l.y)+' px)');
 ok(!errs.length,'pen: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 4b. freehand: a stroke held still for a moment before lifting becomes a straight line from its start; until lifted,
// that line follows the mouse, pen or finger. Drawn and lifted without holding, the stroke stays as it was drawn.
async function holdStraight(br){
 const {ctx,p,errs,cdp}=await open(br,1366,860,true);
 await p.keyboard.press('f');await p.waitForTimeout(100);
 // the newest line on the court, in court units, as saved
 const last=async()=>{await p.waitForTimeout(450);return p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board')||'null'),f=b&&b.frames[b.cur],l=f&&f.lines[f.lines.length-1];return l?{k:l.k,pts:l.pts,n:f.lines.length}:null})}
 const toCourt=q=>p.evaluate(q=>{const pt=new DOMPoint(q.x,q.y).matrixTransform(document.querySelector('#board').getScreenCTM().inverse());return [pt.x,pt.y]},q);
 const wave=(a,i,n,w)=>({x:Math.round(a.x+w*i/n),y:Math.round(a.y+Math.sin(i/n*Math.PI*3)*40)});
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // mouse: a wave, then held still, then lifted
 let a=await at(p,.25,.45);await p.mouse.move(a.x,a.y);await p.mouse.down();
 for(let i=1;i<=16;i++){const q=wave(a,i,16,300);await p.mouse.move(q.x,q.y)}
 let e=wave(a,16,16,300);await p.waitForTimeout(800);await p.mouse.up();
 let l=await last(),A=await toCourt(a),E=await toCourt(e);
 ok(l&&l.k==='free'&&l.pts.length===2&&d(l.pts[0],A)<1.5&&d(l.pts[1],E)<1.5,'hold: mouse – a wave held still at its end becomes a straight line from start to end ('+(l&&l.pts.length)+' points)');
 // mouse: the same wave lifted at once stays a wave
 a=await at(p,.25,.7);await p.mouse.move(a.x,a.y);await p.mouse.down();
 for(let i=1;i<=16;i++){const q=wave(a,i,16,300);await p.mouse.move(q.x,q.y)}
 await p.mouse.up();l=await last();
 ok(l&&l.k==='free'&&l.pts.length>4,'hold: mouse – lifted at once, the wave stays as drawn ('+(l&&l.pts.length)+' points)');
 // pen: held still in the middle, then moved on – the straight line follows to where the pen is lifted
 const n0=l?l.n:0;a=await at(p,.3,.25);await pen(cdp,'mousePressed',a);
 for(let i=1;i<=10;i++){const q=wave(a,i,10,200);await pen(cdp,'mouseMoved',q)}
 await p.waitForTimeout(800);e={x:a.x+350,y:a.y+120};
 for(let i=1;i<=8;i++){const q=wave(a,10,10,200);await pen(cdp,'mouseMoved',{x:Math.round(q.x+(e.x-q.x)*i/8),y:Math.round(q.y+(e.y-q.y)*i/8)})}
 await pen(cdp,'mouseReleased',e);l=await last();A=await toCourt(a);E=await toCourt(e);
 ok(l&&l.n===n0+1&&l.pts.length===2&&d(l.pts[0],A)<1.5&&d(l.pts[1],E)<1.5,'hold: pen – after holding, the straight line follows the pen to where it is lifted ('+(l&&l.pts.length)+' points)');
 // finger: a wave, held still, lifted
 a=await at(p,.55,.25);await touch(cdp,'touchStart',a);
 for(let i=1;i<=12;i++)await touch(cdp,'touchMove',wave(a,i,12,200));
 e=wave(a,12,12,200);await p.waitForTimeout(800);await touch(cdp,'touchEnd',e);
 l=await last();A=await toCourt(a);E=await toCourt(e);
 ok(l&&l.pts.length===2&&d(l.pts[0],A)<1.5&&d(l.pts[1],E)<1.5,'hold: finger – a wave held still becomes a straight line ('+(l&&l.pts.length)+' points)');
 // holding at the very start draws nothing: a tap held still is no line
 const n1=l?l.n:0;a=await at(p,.5,.85);await p.mouse.move(a.x,a.y);await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();l=await last();
 ok(l&&l.n===n1,'hold: pressing and holding without drawing adds no line ('+n1+'→'+(l&&l.n)+')');
 // the hint of the freehand tool says so
 ok(/gerade/.test(await txt(p,'#hint')),'hold: the freehand hint tells about holding still ('+await txt(p,'#hint')+')');
 ok(!errs.length,'hold: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 5. turning a phone: open menus close, the save window stays usable (Review Focus 4)
async function turning(br){
 const {ctx,p,errs}=await open(br,390,844,true);
 ok(await lay(p)==='phone','turn: 390×844 is phone');
 if(await vis(p,'#tools .more')){await p.locator('#tools .more').tap();await p.waitForTimeout(250)}
 ok(await vis(p,'#tmore'),'turn: menu „Weitere“ open');
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);
 ok(!await vis(p,'#tmore'),'turn: turning closes the menu');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
 await p.locator('#b-save').tap();await p.waitForTimeout(300);
 const dlg=async()=>p.evaluate(()=>{const d=document.querySelector('#savedlg'),t=document.querySelector('#f-title'),r=d.getBoundingClientRect(),q=t.getBoundingClientRect(),v=visualViewport;
  return {open:d.open,focus:document.activeElement===t,bottom:Math.round(innerHeight-r.bottom),inView:q.top>=v.offsetTop&&q.bottom<=v.offsetTop+v.height&&q.left>=0&&q.right<=v.width}});
 let d=await dlg();
 ok(d.open&&d.focus&&d.inView&&d.bottom<=1,'turn: save window as a sheet from below, title in view ('+JSON.stringify(d)+')');
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(500);
 d=await dlg();
 ok(d.open&&d.inView&&d.bottom<=1,'turn: on its side the save window stays open as a sheet, the title in view ('+JSON.stringify(d)+')');
 ok(!errs.length,'turn: no page errors '+errs.join(' | '));
 await ctx.close();
}

(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./intro-seen')(await chromium.launch());
 try{for(const f of [basics,tablet,phoneSide,pens,holdStraight,turning]){try{await f(br)}catch(e){ok(false,f.name+': '+e.message.split('\n')[0])}}}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL INPUT CHECKS PASSED');process.exit(fails?1:0);
})();
