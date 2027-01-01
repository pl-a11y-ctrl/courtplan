// node tests/onboarding-test.js – the introduction on the very first start of the app: 4 cards (a 5th to install the app
// where that is possible), shown exactly once, never to someone who used the app before, never in the Claude build.
// Skip, Escape, the back button and „Loslegen“ close it and count as seen; the address stays as it was. A file the app
// was opened with comes first. Without storage it shows at most once per page. „Ansicht anpassen“ → „Einführung ansehen“
// opens it again. Card 2 plays a real small board; with reduced motion it stands still. It fits phones (also on their
// side), tablets and computers, light and dark, outside the notch, without scrolling. Serves dist/ and the Claude build
// on http://localhost. Build first with ./build.sh. Ends with ALL ONBOARDING CHECKS PASSED, or exit 1.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const KEY='courtplan.intro';

// dist/ at /, the Claude build at /claude.html
function serve(){return new Promise(res=>{
 const dir=path.join(ROOT,'dist');
 const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const f=u==='/claude.html'?path.join(ROOT,'index.html'):path.join(dir,path.normalize(u));
  if(!(f.startsWith(dir)||u==='/claude.html')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)});
 s.listen(0,()=>res({s,url:`http://localhost:${s.address().port}/`}))})}

// counts each time the introduction opens, policy violations and animation frames
function watch(){
 window.__intro=0;window.__csp=[];window.__raf=0;
 const sm=HTMLDialogElement.prototype.showModal;
 HTMLDialogElement.prototype.showModal=function(){if(this.id==='intro')window.__intro++;return sm.call(this)};
 document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.effectiveDirective+' '+e.blockedURI));
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>{window.__raf++;return raf(f)};
}

let br,url,host;const allCsp=[],foreign=[];
async function ctxOf(o={},init,claude){
 const ctx=await br.newContext({viewport:{width:1366,height:860},...o});
 await ctx.addInitScript(watch);if(init)await ctx.addInitScript(init);
 // the Claude build loads its fonts from Google: only the app must stay on its own site
 if(!claude)ctx.on('request',q=>{const u=new URL(q.url());if(/^https?:$/.test(u.protocol)&&u.host!==host)foreign.push(q.url())});
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 return {ctx,p,errs,done:async()=>{try{allCsp.push(...await p.evaluate(()=>window.__csp||[]))}catch(e){}await ctx.close()}};
}
const isOpen=p=>p.evaluate(()=>{const d=document.querySelector('#intro');return !!(d&&d.open)});
const opens=p=>p.evaluate(()=>window.__intro);
const flag=p=>p.evaluate(k=>{try{return localStorage.getItem(k)}catch(e){return 'blocked'}},KEY);
const waitOpen=p=>p.waitForFunction(()=>{const d=document.querySelector('#intro');return !!(d&&d.open)},null,{timeout:6000}).then(()=>true,()=>false);
// the card on show: its place, how many there are, its heading, what the status says, where the focus is
const cur=p=>p.evaluate(()=>{const d=document.querySelector('#intro');if(!d||!d.open)return null;
 const cs=[...d.querySelectorAll('.in-card')],c=d.querySelector('.in-card.on'),h=c&&c.querySelector('h2');if(!c||!h)return null;
 const vis=b=>{const e=d.querySelector(b);return !!e&&!e.hidden&&e.offsetParent!==null};
 return {i:cs.indexOf(c),n:cs.length,h:h.textContent.trim(),live:(d.querySelector('#in-live')||{}).textContent||'',
  focus:document.activeElement===h,lab:d.getAttribute('aria-labelledby')===h.id,hgt:Math.round(d.getBoundingClientRect().height),
  next:(d.querySelector('#in-next')||{}).textContent.trim(),back:vis('#in-back'),skip:vis('#in-skip'),later:vis('#in-later'),
  others:cs.filter(x=>x!==c).every(x=>x.inert&&getComputedStyle(x).visibility==='hidden')}});
const start=async(p,hash='#tafel')=>{await p.goto(url+hash);await p.waitForLoadState('load')};
const settle=p=>p.waitForTimeout(1500);
const toCard=async(p,i)=>{for(let k=0;k<8;k++){const c=await cur(p);if(!c||c.i===i)return;await p.click(c.i<i?'#in-next':'#in-back');await p.waitForTimeout(300)}};
const histClean=p=>p.evaluate(()=>!(history.state&&history.state.cpLayer));

(async()=>{
 const sv=await serve();url=sv.url;host=new URL(url).host;br=require('./intro-seen').noSplash(await chromium.launch());
 try{
  // 1. the first start
  {const {p,errs,done}=await ctxOf();await start(p);
   ok(await waitOpen(p),'first start: the introduction opens');
   const c=await cur(p);
   ok(c&&c.i===0&&c.h==='Willkommen bei Courtplan','first start: card 1 „Willkommen bei Courtplan“ '+JSON.stringify(c&&c.h));
   ok(c&&c.n===4,'first start: 4 cards in Chromium without an install offer '+(c&&c.n));
   ok(await flag(p)==='1','first start: the mark is set as soon as it shows');
   ok(await p.evaluate(()=>document.querySelector('#v-tafel.on')&&document.querySelectorAll('#board [data-tk]').length>0),'first start: the board is drawn behind it');
   await settle(p);ok(await opens(p)===1,'first start: it opened exactly once');
   // 2. turning the cards
   ok(c&&!c.back&&c.skip&&c.next==='Weiter','card 1: no „Zurück“, „Überspringen“ and „Weiter“');
   const hs=[c&&c.hgt];
   await p.click('#in-next');await p.waitForTimeout(400);let d=await cur(p);
   ok(d&&d.i===1&&/Schritt 2 von 4/.test(d.live)&&d.focus&&d.lab,'„Weiter“: card 2, „Schritt 2 von 4“, focus on its heading, named after it '+JSON.stringify(d));
   ok(d&&d.others,'only the card on show can be seen and reached');
   hs.push(d&&d.hgt);
   await p.click('#in-back');await p.waitForTimeout(400);d=await cur(p);ok(d&&d.i===0&&d.focus,'„Zurück“: card 1 again');
   await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);d=await cur(p);ok(d&&d.i===1,'arrow right: card 2');
   await p.keyboard.press('ArrowLeft');await p.waitForTimeout(400);d=await cur(p);ok(d&&d.i===0,'arrow left: card 1');
   await p.keyboard.press('ArrowRight');await p.waitForTimeout(350);await p.keyboard.press('ArrowRight');await p.waitForTimeout(350);
   d=await cur(p);hs.push(d&&d.hgt);await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);d=await cur(p);hs.push(d&&d.hgt);
   ok(d&&d.i===3&&d.next==='Loslegen'&&!d.skip&&d.back,'last card: „Loslegen“, no „Überspringen“ '+JSON.stringify(d&&{next:d.next,skip:d.skip}));
   ok(hs.every(Number.isFinite)&&Math.max(...hs)-Math.min(...hs)<=1,'all cards have the same height '+hs.join(','));
   await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);ok((await cur(p)||{}).i===3,'arrow right on the last card does not close it');
   ok(errs.length===0,'first start: no page errors '+errs.join(' | '));await done()}

  // 3. the ways to close it; each counts as seen
  for(const [name,how] of [
   ['„Überspringen“',async p=>p.click('#in-skip')],
   ['Escape',async p=>p.keyboard.press('Escape')],
   ['the back button',async p=>p.evaluate(()=>history.back())],
   ['a click beside it',async p=>p.mouse.click(8,8)],
   ['„Loslegen“',async p=>{await toCard(p,3);await p.click('#in-next')}]]){
   const {p,errs,done}=await ctxOf();await start(p);await waitOpen(p);await p.waitForTimeout(300);
   await how(p);await p.waitForTimeout(700);
   ok(!await isOpen(p)&&await flag(p)==='1',name+': closes it and it counts as seen');
   ok(await p.evaluate(()=>location.hash)==='#tafel'&&await histClean(p),name+': the address stays and no layer is left in the history');
   await p.reload();await settle(p);ok(!await isOpen(p)&&await opens(p)===0,name+': not again after a reload');
   ok(errs.length===0,name+': no page errors '+errs.join(' | '));await done()}

  // 4. someone used the app before, without the mark: it never shows, and the mark is set
  for(const [name,seed] of [
   ['a draft on the board',()=>localStorage.setItem('courtplan.board','null')],
   ['own view settings',()=>localStorage.setItem('courtplan.hud','{}')],
   ['the old library',()=>localStorage.setItem('courtplan.data.v1',JSON.stringify({items:[{id:'it9',kind:'drill',title:'Eintrag 9',diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:1}],plans:[],videos:[]}))]]){
   const {p,errs,done}=await ctxOf({},`if(!sessionStorage.getItem('__seeded')){sessionStorage.setItem('__seeded','1');localStorage.clear();(${seed})()}`);
   await start(p);await settle(p);
   ok(!await isOpen(p)&&await opens(p)===0,'used before ('+name+'): no introduction');
   ok(await flag(p)==='1','used before ('+name+'): the mark is set');
   ok(errs.length===0,'used before ('+name+'): no page errors '+errs.join(' | '));await done()}
  {// an own entry in the device storage, nothing in localStorage
   // the draft is written when the page goes, so localStorage is emptied before the next load, not before the reload
   const {p,errs,done}=await ctxOf({},`const s=sessionStorage.getItem('__noflag');if(!s)try{localStorage.setItem('${KEY}','1')}catch(e){}
    else if(s==='1'){localStorage.clear();sessionStorage.setItem('__noflag','2')}`);
   await start(p);await settle(p);
   await p.evaluate(()=>put('items',{id:'own1',kind:'drill',title:'Eigene Übung',diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:Date.now()}));
   await p.waitForTimeout(800);
   await p.evaluate(()=>sessionStorage.setItem('__noflag','1'));await p.reload();await settle(p);
   ok(!await isOpen(p)&&await opens(p)===0,'used before (an own entry on the device): no introduction');
   ok(await flag(p)==='1','used before (an own entry on the device): the mark is set');
   ok(errs.length===0,'used before (own entry): no page errors '+errs.join(' | '));await done()}

  // 5. opened at another place
  for(const h of ['#bibliothek','#training']){
   const {p,errs,done}=await ctxOf();await start(p,h);
   ok(await waitOpen(p)&&await p.evaluate(h=>document.querySelector('#v-'+h.slice(1)+'.on')!==null,h),h+': it lies over that view');
   await p.waitForTimeout(300);await p.click('#in-skip');await p.waitForTimeout(600);
   ok(!await isOpen(p)&&await p.evaluate(()=>location.hash)===h&&await histClean(p),h+': the address is the same 600 ms after closing');
   ok(errs.length===0,h+': no page errors '+errs.join(' | '));await done()}

  // 6. the app was opened with a file
  {const file=JSON.stringify({app:'courtplan',format:1,exported:new Date().toISOString(),items:[{id:'f1',kind:'drill',title:'Aus der Datei',diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:1}],plans:[],videos:[]});
   const {p,errs,done}=await ctxOf({},`if(!sessionStorage.getItem('__nofile'))Object.defineProperty(window,'launchQueue',{configurable:true,value:{setConsumer(cb){setTimeout(()=>cb({files:[{getFile:async()=>new File([${JSON.stringify(file)}],'zug.courtplan.json',{type:'application/json'})}]}),30)}}})`);
   await start(p);await settle(p);
   ok(await p.evaluate(()=>{const d=document.querySelector('#iodlg');return d.open&&!document.querySelector('#io-prev').hidden}),'file: the import preview shows');
   ok(!await isOpen(p)&&await opens(p)===0,'file: no introduction');
   ok(await flag(p)!=='1','file: it does not count as seen');
   await p.evaluate(()=>{document.querySelector('#iodlg').close();sessionStorage.setItem('__nofile','1')});await p.waitForTimeout(500);
   await p.reload();ok(await waitOpen(p),'file: the next start without a file shows the introduction');
   ok(errs.length===0,'file: no page errors '+errs.join(' | '));await done()}

  // 7. no storage at all
  {const {p,errs,done}=await ctxOf({},()=>{const no=()=>{throw new DOMException('blocked','SecurityError')};Storage.prototype.getItem=no;Storage.prototype.setItem=no});
   await start(p);ok(await waitOpen(p),'no storage: the introduction shows');
   await p.waitForTimeout(300);await p.click('#in-skip');await p.waitForTimeout(500);
   for(const h of ['#bibliothek','#training','#video','#tafel']){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(500)}
   ok(!await isOpen(p)&&await opens(p)===1,'no storage: not again on the way through every view');
   ok(errs.length===0,'no storage: no page errors '+errs.join(' | '));await done()}

  // 8. the privacy notice from card 4
  {const {p,errs,done}=await ctxOf();await start(p);await waitOpen(p);await toCard(p,3);
   await p.click('#in-ds');await p.waitForTimeout(400);
   ok(await p.evaluate(()=>document.querySelector('#dsdlg').open&&document.querySelector('#intro').open),'„Datenschutz“: the notice opens over the introduction');
   await p.click('#dsdlg [data-close-ds]');await p.waitForTimeout(500);let c=await cur(p);
   ok(c&&c.i===3&&!await p.evaluate(()=>document.querySelector('#dsdlg').open),'„Zurück“ in the notice: card 4 again');
   await p.click('#in-ds');await p.waitForTimeout(400);await p.keyboard.press('Escape');await p.waitForTimeout(500);c=await cur(p);
   ok(c&&c.i===3,'Escape in the notice closes only the notice');
   ok(errs.length===0,'privacy: no page errors '+errs.join(' | '));await done()}

  // 9. installing: on an iPhone a 5th card, and none in the installed app
  {const {p,errs,done}=await ctxOf({...devices['iPhone 13']});await start(p);await waitOpen(p);
   let c=await cur(p);ok(c&&c.n===5&&/Schritt 1 von 5/.test(c.live),'iPhone: 5 cards '+(c&&c.n));
   await toCard(p,4);c=await cur(p);
   ok(c&&c.h==='Als App installieren'&&c.next==='Installieren'&&c.later,'card 5: „Als App installieren“ with „Installieren“ and „Später“');
   await p.click('#in-next');await p.waitForTimeout(700);
   ok(!await isOpen(p)&&await p.evaluate(()=>document.querySelector('#instdlg').open)&&await flag(p)==='1','„Installieren“: the introduction closes, the guide for iPhone opens');
   ok(errs.length===0,'install: no page errors '+errs.join(' | '));await done()}
  {const {p,done}=await ctxOf({...devices['iPhone 13']},()=>{Object.defineProperty(Navigator.prototype,'standalone',{configurable:true,get:()=>true})});
   await start(p);await waitOpen(p);const c=await cur(p);ok(c&&c.n===4,'installed app: no card 5 '+(c&&c.n));await done()}

  // 10. seeing it again
  {const {p,errs,done}=await ctxOf();await start(p);await waitOpen(p);await p.waitForTimeout(300);await p.click('#in-skip');await p.waitForTimeout(600);
   await p.click('#hud-open');await p.waitForTimeout(300);const b=await p.$('#hud [data-hact="intro"]');
   ok(!!b&&(await b.innerText()).trim()==='Einführung ansehen','„Ansicht anpassen“: „Einführung ansehen“');
   if(b){await b.click();await p.waitForTimeout(500)}
   const c=await cur(p);ok(c&&c.i===0&&await p.evaluate(()=>document.querySelector('#hud').hidden),'„Einführung ansehen“: closes the panel, card 1');
   ok(await opens(p)===2&&await flag(p)==='1','„Einführung ansehen“: the mark stays as it was');
   await p.keyboard.press('Escape');await p.waitForTimeout(600);ok(!await isOpen(p),'and it closes again');
   ok(errs.length===0,'again: no page errors '+errs.join(' | '));await done()}

  // 11. the board on card 2 plays only while it is on show; with reduced motion it stands still
  {const {p,errs,done}=await ctxOf();await start(p);await waitOpen(p);await toCard(p,1);
   const art=()=>p.evaluate(()=>{const s=document.querySelector('#intro .in-card.on .in-art svg');return s?s.innerHTML:''});
   const a1=await art();await p.waitForTimeout(900);const a2=await art();
   ok(a1.length>0&&a1!==a2,'card 2: a small board that plays');
   ok(await p.evaluate(()=>document.querySelectorAll('#intro .in-card.on .in-art svg [data-tk]').length>=2),'card 2: with players on it');
   await p.click('#in-next');await p.waitForTimeout(500);
   const b0=await p.evaluate(()=>document.querySelectorAll('#intro .in-card')[1].querySelector('.in-art svg').innerHTML);
   const r0=await p.evaluate(()=>window.__raf);await p.waitForTimeout(1000);
   const b1=await p.evaluate(()=>document.querySelectorAll('#intro .in-card')[1].querySelector('.in-art svg').innerHTML);
   ok(b0===b1&&await p.evaluate(()=>window.__raf)-r0<=2,'card 3: the board of card 2 stopped');
   await toCard(p,1);await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(600);
   const r1=await p.evaluate(()=>window.__raf);await p.waitForTimeout(1000);
   ok(await p.evaluate(()=>window.__raf)-r1<=2,'closed while it played: no animation frames any more');
   ok(errs.length===0,'board: no page errors '+errs.join(' | '));await done()}
  {const {p,done}=await ctxOf({reducedMotion:'reduce'});await start(p);await waitOpen(p);await toCard(p,1);await p.waitForTimeout(300);
   const art=()=>p.evaluate(()=>{const s=document.querySelector('#intro .in-card.on .in-art svg');return s?s.innerHTML:''});
   const a1=await art();await p.waitForTimeout(1500);
   ok(a1.length>0&&a1===await art(),'reduced motion: the board stands still');
   ok(await p.evaluate(()=>document.querySelectorAll('#intro .in-card.on .in-art svg [data-tk]').length>=2&&/marker|<path/.test(document.querySelector('#intro .in-card.on .in-art svg').innerHTML)),'reduced motion: players and lines are shown');
   ok(await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&document.querySelector('#intro').contains(a.effect&&a.effect.target)).length===0),'reduced motion: nothing moves in the introduction');
   await done()}

  // swiping on a touch screen
  {const {ctx,p,done}=await ctxOf({...devices['iPhone 13']});await start(p);await waitOpen(p);await p.waitForTimeout(300);
   const cdp=await ctx.newCDPSession(p),r=await p.evaluate(()=>{const b=document.querySelector('#intro .in-card.on').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/3}});
   const swipe=async dx=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});
    for(let k=1;k<=6;k++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x+dx*k/6,y:r.y+2}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(450)};
   await swipe(-120);ok((await cur(p)||{}).i===1,'swipe left: the next card');
   await swipe(120);ok((await cur(p)||{}).i===0,'swipe right: back');
   await swipe(-20);ok((await cur(p)||{}).i===0,'a short movement does not turn the card');
   await p.touchscreen.tap(195,16);await p.waitForTimeout(400);ok(await isOpen(p),'phone: a tap beside the sheet does not close it');
   await done()}

  // 12. how it fits, on every card, light and dark
  const DEV=[['iPhone SE',375,667,1,{}],['iPhone 13',390,844,1,{t:47,b:34}],['phone on its side',844,390,1,{r:47,b:21,l:47}],
   ['small Android',360,800,1,{}],['iPad Air',820,1180,1,{}],['iPad Air on its side',1180,820,1,{}],['PC 1366',1366,768,0,{}],['PC 1920',1920,1080,0,{}]];
  for(const [name,w,h,touch,ins] of DEV)for(const scheme of ['light','dark']){
   const {p,errs,done}=await ctxOf({viewport:{width:w,height:h},hasTouch:!!touch,isMobile:!!touch,colorScheme:scheme});
   await start(p);const shown=await waitOpen(p);
   await p.evaluate(i=>{const s=document.documentElement.style;for(const k of ['t','r','b','l'])s.setProperty('--safe-'+k,(i[k]||0)+'px');dispatchEvent(new Event('resize'))},ins);
   await p.waitForTimeout(400);const bad=[];const n=shown?(await cur(p)||{n:0}).n:0;
   for(let i=0;i<n;i++){await toCard(p,i);await p.waitForTimeout(250);
    const r=await p.evaluate(([touch,ins])=>{const d=document.querySelector('#intro'),W=innerWidth,H=innerHeight,out=[];
     const R=d.getBoundingClientRect();if(R.left<-1||R.top<-1||R.right>W+1||R.bottom>H+1)out.push('dialog out of view');
     for(const e of [d,...d.querySelectorAll('*')]){const cs=getComputedStyle(e);if(/(auto|scroll)/.test(cs.overflowY)&&e.scrollHeight>e.clientHeight+1)out.push('scrolls: '+(e.id||e.className))}
     const c=d.querySelector('.in-card.on'),items=[...d.querySelectorAll('button')].filter(b=>!b.hidden&&b.offsetParent&&!b.closest('.in-card:not(.on)'));
     for(const b of [...items,c.querySelector('h2')]){const q=b.getBoundingClientRect(),nm=b.id||b.textContent.trim();
      if(q.left<(ins.l||0)-1||q.top<(ins.t||0)-1||q.right>W-(ins.r||0)+1||q.bottom>H-(ins.b||0)+1)out.push('in the edge: '+nm);
      if(b.tagName==='BUTTON'){const t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(!t||!b.contains(t))out.push('covered: '+nm);
       if(touch&&(q.width<44||q.height<44))out.push('small: '+nm+' '+Math.round(q.width)+'×'+Math.round(q.height))}}
     for(const e of c.querySelectorAll('h2,p'))if(e.scrollWidth>e.clientWidth+1)out.push('text runs out: '+e.textContent.slice(0,20));
     const h2=c.querySelector('h2');if(!/Figtree/.test(getComputedStyle(h2).fontFamily)||!document.fonts.check('500 20px Figtree'))out.push('heading font');
     if(document.documentElement.dataset.lay==='phone-l'){const a=c.querySelector('.in-art').getBoundingClientRect();if(a.right>h2.getBoundingClientRect().left+1)out.push('phone-l: picture and text not side by side')}
     return out},[touch,ins]);
    if(r.length)bad.push('card '+(i+1)+': '+r.join(', '))}
   ok(shown&&n>=4&&bad.length===0,`${name} ${w}×${h} ${scheme}: fits on all ${n} cards`+(bad.length?' – '+bad.join(' | '):''));
   ok(errs.length===0,`${name} ${scheme}: no page errors `+errs.join(' | '));await done()}

  // 14. the Claude build shows no introduction and has no button for it
  {const {p,errs,done}=await ctxOf({},()=>{window.claude={use:async()=>null}},true);await p.goto(url+'claude.html#tafel');await p.waitForTimeout(4500);
   ok(!await isOpen(p)&&await opens(p)===0,'Claude build: no introduction');
   await p.click('#hud-open');await p.waitForTimeout(300);ok(!await p.$('#hud [data-hact="intro"]'),'Claude build: no „Einführung ansehen“');
   ok(errs.length===0,'Claude build: no page errors '+errs.join(' | '));await done()}

  // 13. the policy
  ok(allCsp.length===0,'no policy violations '+allCsp.slice(0,5).join(' | '));
  ok(foreign.length===0,'no requests to other sites '+foreign.slice(0,5).join(' | '));
 }catch(e){ok(false,'run: '+(e&&e.stack||e))}
 finally{await br.close();sv.s.close()}
 console.log(fails?fails+' ONBOARDING CHECKS FAILED':'ALL ONBOARDING CHECKS PASSED');process.exit(fails?1:0);
})();
