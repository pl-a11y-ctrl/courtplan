// node tests/hud-ueberarbeitung-test.js – the reworked HUD: save window, tool icons and names, hint on tool change,
// phone tool bar, shorter view panel. Runs against index.html (build first with ./build.sh).
// Ends with ALL HUD CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const fresh=async(p,hash)=>{await p.goto(URL+hash);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(400)};
const secs=p=>p.$$eval('#side-tafel>[data-sec]',s=>s.map(x=>x.dataset.sec).join(','));
const isOpen=p=>p.evaluate(()=>!!document.querySelector('#savedlg')?.open);
const active=p=>p.evaluate(()=>document.activeElement&&document.activeElement.id);

// 1. saving lives in its own window; the side panel keeps what drawing needs
async function saveDlg(br){
 const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await fresh(p,'#tafel');
 ok(await p.locator('#side-tafel [data-sec=speichern]').count()===0,'save: no save section in the side panel');
 ok(await secs(p)==='legend,aufstellung,hilfslinien,notiz','save: side sections legend,aufstellung,hilfslinien,notiz ('+await secs(p)+')');
 const b=p.locator('.bhead #b-save');
 ok(await b.count()===1&&await b.isVisible()&&(await b.textContent()).trim()==='Speichern','save: button "Speichern" above the court');
 if(await b.count()){
  await b.click();await p.waitForTimeout(150);
  ok(await isOpen(p)&&await active(p)==='f-title','save: window open, focus on the title');
  ok(await p.evaluate(()=>{const m=document.querySelector('#save-more');return !!m&&!m.open&&!!m.querySelector('#f-desc')}),'save: more details closed, description inside');
  await p.keyboard.press('Escape');await p.waitForTimeout(150);
  ok(!await isOpen(p)&&await active(p)==='b-save','save: Esc closes, focus back on the button');
  await p.click('#board',{position:{x:5,y:5}}).catch(()=>{});await p.keyboard.press('Control+s');await p.waitForTimeout(150);
  ok(await isOpen(p),'save: Ctrl+S opens the window');
  await p.fill('#f-title','');await p.click('#f-save');await p.waitForTimeout(150);
  ok(await isOpen(p)&&await active(p)==='f-title','save: empty title keeps the window open');
  await p.fill('#f-title','HUD-Test');await p.click('#f-save');await p.waitForTimeout(200);
  ok(!await isOpen(p),'save: saving closes the window');
  await p.goto(URL+'#bibliothek');await p.waitForTimeout(200);
  ok(await p.locator('#lib-grid .card',{hasText:'HUD-Test'}).count()===1,'save: saved item in the library');
 }
 // an old view setting that still lists the save section
 await p.goto(URL+'#tafel');
 await p.evaluate(()=>localStorage.setItem('courtplan.hud',JSON.stringify({v:1,side:{tafel:{order:['speichern','legend','aufstellung','folgeschritte'],closed:['legend','folgeschritte']}}})));
 await p.reload();await p.waitForTimeout(300);
 ok(await secs(p)==='legend,aufstellung,hilfslinien,notiz'&&await p.$eval('[data-sec=notiz]',e=>e.open),'save: old setting with sections that are gone loads, the new ones after Aufstellung ('+await secs(p)+')');
 // a draft with a title typed earlier shows it in the window
 await p.evaluate(()=>{const b=JSON.parse(localStorage.getItem('courtplan.board'));b.meta.title='Mein Entwurf';localStorage.setItem('courtplan.board',JSON.stringify(b))});
 await p.reload();await p.waitForTimeout(300);
 if(await p.locator('#b-save').count()){await p.click('#b-save');await p.waitForTimeout(150)}
 ok(await p.inputValue('#f-title')==='Mein Entwurf','save: draft title shows in the window');
 await p.keyboard.press('Escape');
 // the video area keeps its own saving
 await p.goto(URL+'#video');await p.waitForTimeout(200);await p.keyboard.press('Control+s');await p.waitForTimeout(150);
 ok(!await isOpen(p),'save: Ctrl+S in the video area does not open the board window');
 ok(!errs.length,'save: no page errors '+errs.join(' | '));
 await ctx.close();
 // phone: a sheet from below
 const ph=await br.newContext({viewport:{width:390,height:844},hasTouch:true}),q=await ph.newPage();
 await fresh(q,'#tafel');
 if(await q.locator('#b-save').count()){await q.click('#b-save');await q.waitForTimeout(250)}
 const r=await q.evaluate(()=>{const d=document.querySelector('#savedlg');if(!d||!d.open)return null;const b=d.getBoundingClientRect();return {b:b.bottom,w:b.width,t:b.top}});
 ok(!!r&&Math.abs(r.b-844)<=1&&r.w<=390&&r.t>=84,'save: phone sheet from below '+JSON.stringify(r));
 await ph.close();
}

// 2. the line tools show the line they draw; their name shows on pointing (mouse) and on a long press (touch)
async function toolIcons(br){
 const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await fresh(p,'#tafel');
 const K=['move','dribble','pass','screen','handoff','shot','free'];
 const ic=await p.evaluate(K=>K.map(k=>{const s=document.querySelector(`#tools [data-tool=${k}] svg.ti`);return s?{h:s.innerHTML,w:s.getBoundingClientRect().width}:null}),K);
 ok(ic.every(Boolean),'icons: every line tool has a line icon ('+ic.map((x,i)=>x?'':K[i]).filter(Boolean).join(',')+')');
 ok(ic.every(Boolean)&&new Set(ic.map(x=>x.h)).size===7,'icons: the seven line icons differ');
 ok(ic.every(x=>x&&x.w>=28),'icons: line icons at least 28 px wide at size 48 ('+ic.map(x=>x&&Math.round(x.w)).join(',')+')');
 ok(await p.locator('#tools [data-tool][title]').count()===0,'icons: no title tooltips on tool buttons');
 const tip=()=>p.evaluate(()=>{const t=document.querySelector('#tip');return t&&!t.hidden&&t.getBoundingClientRect().width>0?t.textContent:null});
 await p.hover('#tools [data-tool=move]');await p.waitForTimeout(450);
 const t1=await tip();
 ok(!!t1&&t1.includes('Laufweg')&&/\bL\b/.test(t1),'tip: pointing at Laufweg shows name and key ('+t1+')');
 ok(await p.getAttribute('#tip','role')==='tooltip','tip: role tooltip');
 await p.mouse.move(700,500);await p.waitForTimeout(150);
 ok(await tip()===null,'tip: hides when the pointer leaves');
 await p.hover('#tools [data-tool=pass]');await p.waitForTimeout(450);await p.click('#tools [data-tool=pass]');await p.waitForTimeout(100);
 ok(await tip()===null,'tip: hides on click');
 await p.mouse.move(700,500);await p.waitForTimeout(100);
 await p.dispatchEvent('#tools [data-tool=pass]','pointerdown',{pointerType:'touch',isPrimary:true,button:0,buttons:1});
 await p.waitForTimeout(250);
 ok(await tip()===null,'tip: a short touch shows nothing yet');
 await p.waitForTimeout(400);
 const t2=await tip();
 ok(!!t2&&t2.includes('Pass'),'tip: long press shows the name ('+t2+')');
 await p.dispatchEvent('#tools [data-tool=pass]','pointerup',{pointerType:'touch',isPrimary:true,button:0});
 await p.waitForTimeout(100);
 ok(await tip()===null,'tip: hides when the finger lifts');
 ok(await p.locator('#legbody .leg').first().locator('li svg').count()===7,'legend: seven lines (no Verteidigungsschritt)');
 // the more menu and the video bar use the same icons
 ok(await p.locator('#vtools [data-tool=pass] svg.ti').count()===1,'icons: video bar uses the line icons too');
 ok(!errs.length,'icons: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 3. the hint shows only when the tool changes, over the court, and goes again; the step bar is slimmer
async function hint(br){
 const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 const shown=id=>p.evaluate(id=>{const e=document.getElementById(id);if(!e)return false;const c=getComputedStyle(e),r=e.getBoundingClientRect();
  return c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>.5&&r.width>0&&r.height>0},id);
 const by=()=>p.evaluate(()=>Math.round(document.querySelector('#board').getBoundingClientRect().top));
 await fresh(p,'#tafel');
 ok(!await shown('hint'),'hint: not shown after loading');
 const y0=await by();
 await p.keyboard.press('p');await p.waitForTimeout(300);
 ok(await shown('hint'),'hint: shows when the tool changes');
 ok((await p.textContent('#hint')).trim().startsWith('Pass:'),'hint: names the new tool');
 ok(await by()===y0,'hint: the court does not move ('+y0+' → '+await by()+')');
 const ov=await p.evaluate(()=>{const h=document.querySelector('#hint').getBoundingClientRect(),b=document.querySelector('#board').getBoundingClientRect();return h.top>=b.top-1&&h.bottom<=b.bottom&&h.left>=b.left-1&&h.right<=b.right+1});
 ok(ov,'hint: lies over the court');
 ok(await p.evaluate(()=>{const h=document.querySelector('#hint').getBoundingClientRect(),e=document.elementFromPoint(h.left+h.width/2,h.top+h.height/2);return !!(e&&e.closest('#board'))}),'hint: lets clicks through to the court');
 await p.keyboard.press('p');await p.waitForTimeout(100);
 await p.waitForTimeout(4400);
 ok(!await shown('hint'),'hint: gone after about 4 seconds');
 await p.keyboard.press('l');await p.waitForTimeout(250);
 {const h=await p.evaluate(()=>{const r=document.querySelector('#hint').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
  await p.mouse.move(h[0],h[1]);await p.waitForTimeout(4600);
  ok(await shown('hint'),'hint: a mouse resting on it keeps it open');
  await p.mouse.move(5,400);await p.waitForTimeout(900);
  ok(!await shown('hint'),'hint: goes once the mouse leaves')}
 await p.keyboard.press('Shift+F');await p.waitForTimeout(200);await p.keyboard.press('l');await p.waitForTimeout(300);
 ok(!await shown('hint'),'hint: none in focus mode');
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 // switched off in the view settings
 await p.evaluate(()=>localStorage.setItem('courtplan.hud',JSON.stringify({v:1,board:{hint:false}})));
 await p.reload();await p.waitForTimeout(400);await p.keyboard.press('p');await p.waitForTimeout(300);
 ok(!await shown('hint'),'hint: none when switched off');
 // the delete-step button is a small icon button
 await fresh(p,'#tafel');
 const d=await p.evaluate(()=>{const b=document.querySelector('#f-del');return {t:b.textContent.trim(),l:b.getAttribute('aria-label'),w:b.getBoundingClientRect().width,n:document.querySelectorAll('.fth[data-fi]').length}});
 ok(d.t===''&&d.l==='Schritt löschen'&&d.w<=48,'step bar: delete is an icon button '+JSON.stringify(d));
 await p.click('#f-del');await p.waitForTimeout(200);
 const n2=await p.evaluate(()=>document.querySelectorAll('.fth[data-fi]').length),tt=await p.textContent('#toast');
 ok(n2===d.n-1&&tt.includes('Schritt gelöscht')&&tt.includes('Rückgängig'),'step bar: delete removes a step and offers undo ('+d.n+'→'+n2+')');
 // the video area: its hint follows the same rule
 await p.goto(URL+'#video');await p.waitForTimeout(300);
 ok(!await shown('vhint'),'video hint: not shown without a change');
 ok(!errs.length,'hint: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 4. phone: the tool bar fits one row and the rest goes to "⋯ Weitere"; court, step bar and tools fit without scrolling
async function phone(br){
 const ctx=await br.newContext({viewport:{width:390,height:844},hasTouch:true}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await fresh(p,'#tafel');
 const m=await p.evaluate(()=>{const t=document.querySelector('#tools');return {sw:t.scrollWidth,cw:t.clientWidth,more:!!t.querySelector('.more'),n:t.querySelectorAll('[data-tool]').length}});
 ok(m.sw<=m.cw+1,'phone: tool bar not cut off ('+m.sw+'/'+m.cw+')');
 ok(m.more,'phone: "Weitere" holds the tools that do not fit ('+m.n+' in the bar)');
 {const ids=await p.$$eval('#tools [data-tool]',b=>b.map(x=>x.dataset.tool));
  ok(['sel','move','pass','dribble'].every(k=>ids.includes(k)),'phone: the drawing tools stay in the bar ('+ids.join(',')+')');
  const all=['sel','o','d','b','k','c','s','move','dribble','pass','screen','handoff','shot','free'];
  ok(ids.every((k,i)=>!i||all.indexOf(ids[i-1])<all.indexOf(k)),'phone: the bar keeps the usual order')}
 if(m.more){await p.tap('#tools .more');await p.waitForTimeout(200);
  ok(await p.locator('#tmore [data-tool=free]').count()===1,'phone: the menu lists Freihand');
  await p.tap('#tmore [data-tool=free]');await p.waitForTimeout(200);
  ok(await p.evaluate(()=>document.querySelector('#board').dataset.tool)==='free','phone: a tool from the menu is chosen');
  ok(await p.evaluate(()=>document.querySelector('#tools .more').classList.contains('on')),'phone: "Weitere" shows the chosen tool')}
 const v=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();const b=r('#board'),f=r('#f-play'),t=r('#tools');return {b:[Math.round(b.top),Math.round(b.bottom)],f:[Math.round(f.top),Math.round(f.bottom)],t:Math.round(t.top),sy:scrollY}});
 ok(v.sy===0&&v.b[0]>=0&&v.b[1]<=v.t,'phone: the whole court is visible above the tools '+JSON.stringify(v));
 ok(v.f[0]>=0&&v.f[1]<=v.t,'phone: "Abspielen" is visible above the tools');
 {const r=await p.evaluate(()=>{const t=s=>Math.round(document.querySelector(s).getBoundingClientRect().top);return [t('#f-prev'),t('#f-play'),t('#f-more')]});
  ok(r[0]===r[1]&&r[1]===r[2],'phone: step controls in one row '+r);
  ok((await p.textContent('#f-count')).includes('Schritt'),'phone: the step count still names the step for screen readers')}
 const hud=await p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.hud')||'null'));
 ok(!(hud&&hud.tools&&hud.tools.tafel&&hud.tools.tafel.hidden&&hud.tools.tafel.hidden.length),'phone: the view settings stay unchanged');
 ok(!errs.length,'phone: no page errors '+errs.join(' | '));
 await ctx.close();
 // wide screen: every tool in the bar
 const c2=await br.newContext({viewport:{width:1366,height:860}}),q=await c2.newPage();
 await fresh(q,'#tafel');
 ok(await q.locator('#tools [data-tool]').count()===14&&await q.locator('#tools .more').count()===0,'desktop: all 14 tools, no "Weitere"');
 await c2.close();
}

// 5. "Ansicht anpassen" starts short: the common settings on top, the rest folded in "Weitere Einstellungen"
async function panel(br){
 const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await fresh(p,'#tafel');
 await p.keyboard.press('Control+,');await p.waitForTimeout(250);
 const f=await p.evaluate(()=>{const a=document.activeElement;return {open:!document.querySelector('#hud').hidden,id:a&&a.id,ol:a&&getComputedStyle(a).outlineStyle}});
 ok(f.open&&f.id==='hud-h'&&f.ol==='none','panel: opens with the heading focused, no ring '+JSON.stringify(f));
 const st=await p.evaluate(()=>{const m=document.querySelector('#hud-more'),q=s=>document.querySelector('#hud '+s);
  return {more:!!m,open:m&&m.open,sum:m&&m.querySelector('summary').textContent,
   top:['[data-k=theme]','#cd-ed','[data-k=density]','[data-k=font]','[data-k="tools.pos"]','[data-k="side.pos"]','[data-preset=standard]'].map(s=>!!q(s)&&!(m&&m.contains(q(s)))),
   inside:['[data-k=contrast]','[data-k="tools.size"]','#hl-tools','#hl-secs','[data-k="board.numbers"]','[data-k="steps.strip"]','[data-k="video.tl"]','[data-k=_focus]'].map(s=>!!(m&&q(s)&&m.contains(q(s))))}});
 ok(st.more&&!st.open,'panel: "Weitere Einstellungen" starts folded');
 ok(st.more&&st.sum.includes('Weitere Einstellungen'),'panel: folded part is called "Weitere Einstellungen"');
 ok(st.top.every(Boolean),'panel: preset, colours, density, font and the places of the bars stay on top '+st.top);
 ok(st.inside.every(Boolean),'panel: the rest is in "Weitere Einstellungen" '+st.inside);
 if(st.more){
  await p.click('#hud-more>summary');await p.waitForTimeout(150);
  await p.click('#hud-more label:has([data-k=contrast])');await p.waitForTimeout(200);
  ok(await p.evaluate(()=>document.querySelector('#hud-more').open),'panel: stays unfolded after a change in it');
  ok(await p.evaluate(()=>document.documentElement.dataset.contrast==='high'),'panel: the change applies');
 }
 await p.click('#hud .hpre label:has([data-preset=minimal])');await p.waitForTimeout(150);
 ok((await p.textContent('#hud-state'))==='Aktiv: Minimal','panel: presets still work');
 ok(await p.evaluate(()=>{const l=document.querySelector('#hud [data-k="board.hint"]');return !!l&&l.closest('label').textContent.includes('Werkzeugwechsel')}),'panel: the hint switch describes the new hint');
 ok(!errs.length,'panel: no page errors '+errs.join(' | '));
 await ctx.close();
}

(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=require('./uebungen').brett(require('./intro-seen')(await chromium.launch()));
 try{await saveDlg(br);await toolIcons(br);await hint(br);await phone(br);await panel(br)}
 catch(e){ok(false,'crash: '+e.message)}
 await br.close();srv.close();
 console.log(fails?`${fails} HUD CHECKS FAILED`:'ALL HUD CHECKS PASSED');process.exit(fails?1:0);
})();
