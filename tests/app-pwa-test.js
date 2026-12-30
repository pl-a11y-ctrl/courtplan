// node tests/app-pwa-test.js – the installable app shell: manifest, icons, installability, offline start, the update message
// (a new version never reloads by itself, „Neu laden“ keeps the draft), „App installieren“, the back button, and no service
// worker in the Claude build. Serves a copy of dist/ (and of the Claude build) on http://localhost with a small Node server.
// Build first with ./build.sh. Ends with ALL APP SHELL CHECKS PASSED, or exit 1.
const {chromium,devices}=require('playwright'),introSeen=require('./intro-seen'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.join(__dirname,'..');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.json':'application/json',
 '.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};

// a copy of a folder, served at http://localhost:<port>/ (the copy can be changed while it is served)
function copyDir(a,b){fs.mkdirSync(b,{recursive:true});for(const f of fs.readdirSync(a)){const s=path.join(a,f),d=path.join(b,f);if(fs.statSync(s).isDirectory())copyDir(s,d);else fs.copyFileSync(s,d)}}
// how long the browser may keep a file without asking (GitHub Pages sends max-age=600)
let CC='no-cache';
function serve(dir){return new Promise(res=>{
 const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const f=path.join(dir,path.normalize(u));if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':CC});fs.createReadStream(f).pipe(r)});
 s.listen(0,()=>res({s,url:`http://localhost:${s.address().port}/`}))})}

async function ctxOf(br,init,opts){const ctx=await br.newContext({viewport:{width:1366,height:860},...(opts||{})});if(init)await ctx.addInitScript(init);
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));return {ctx,p,errs}}
// the page is controlled by its service worker
const swReady=p=>p.evaluate(()=>Promise.race([new Promise(r=>setTimeout(()=>r(false),8000)),navigator.serviceWorker.ready.then(()=>new Promise(r=>{if(navigator.serviceWorker.controller)r(true);else navigator.serviceWorker.addEventListener('controllerchange',()=>r(true),{once:true})}))]));
const go=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(350)};

// 1. manifest, icons, the tags in the page, installability
async function manifest(br,url){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(url+'#tafel');await p.waitForTimeout(600);
 const m=await p.evaluate(()=>fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).catch(()=>null));
 ok(m&&m.name==='Courtplan'&&m.short_name==='Courtplan'&&m.lang==='de','manifest: name, short name, language');
 ok(m&&m.start_url==='./#tafel'&&m.scope==='./'&&m.display==='standalone'&&m.orientation==='any','manifest: start_url ./#tafel, scope ./, standalone, any');
 ok(m&&/^#[0-9a-f]{6}$/i.test(m.theme_color||'')&&/^#[0-9a-f]{6}$/i.test(m.background_color||''),'manifest: theme and background colour');
 const ic=m&&m.icons||[],has=(s,pu)=>ic.find(i=>i.sizes===s&&(pu?String(i.purpose||'').includes(pu):!/maskable/.test(i.purpose||'')));
 ok(has('192x192')&&has('512x512')&&has('512x512','maskable'),'manifest: icons 192, 512 and maskable 512');
 const sizes=await p.evaluate(async L=>{const out={};for(const [k,src] of L){out[k]=await new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('error');i.src=new URL(src,document.baseURI).href})}return out},
  ic.map(i=>[i.src+' '+(i.purpose||''),i.src]));
 ok(ic.length&&ic.every(i=>sizes[i.src+' '+(i.purpose||'')]===i.sizes),'manifest: every icon loads at its size '+JSON.stringify(sizes));
 const tags=await p.evaluate(async()=>{const q=s=>document.querySelector(s),img=h=>new Promise(r=>{if(!h){r('none');return}const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('error');i.src=h});
  return {tc:[...document.querySelectorAll('meta[name=theme-color]')].map(x=>x.media+' '+x.content),cap:(q('meta[name=apple-mobile-web-app-capable]')||{}).content,title:(q('meta[name=apple-mobile-web-app-title]')||{}).content,
   bar:(q('meta[name=apple-mobile-web-app-status-bar-style]')||{}).content,apple:await img(q('link[rel=apple-touch-icon]')&&q('link[rel=apple-touch-icon]').href),fav:await img(q('link[rel=icon]')&&q('link[rel=icon]').href)}});
 ok(tags.tc.length===2&&tags.tc.some(x=>/light/.test(x))&&tags.tc.some(x=>/dark/.test(x)),'page: two theme-color tags, light and dark '+JSON.stringify(tags.tc));
 ok(tags.cap==='yes'&&tags.title==='Courtplan'&&!!tags.bar,'page: iOS tags (capable, title, status bar)');
 ok(tags.apple==='180x180'&&/^\d+x\d+$/.test(tags.fav),'page: apple-touch-icon 180 px and favicon ('+tags.apple+', '+tags.fav+')');
 ok(await swReady(p),'service worker: controls the page');
 const cdp=await ctx.newCDPSession(p);let inst=null;try{inst=(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors}catch(e){inst=[{errorId:e.message}]}
 ok(inst&&inst.length===0,'installable: no installability errors '+JSON.stringify(inst));
 ok(!errs.length,'manifest: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 2. offline: after the first visit everything comes from the device
async function offline(br,url){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(url+'#tafel');await swReady(p);await p.waitForTimeout(500);
 await ctx.setOffline(true);await p.reload();await p.waitForTimeout(900);
 ok(await p.isVisible('#board')&&await p.evaluate(()=>document.querySelectorAll('#board [data-tk]').length>0),'offline: the board starts');
 await go(p,'bibliothek');ok(await p.evaluate(()=>document.querySelectorAll('#lib-grid .card').length>10),'offline: the library works');
 await go(p,'training');ok(await p.evaluate(()=>!!document.querySelector('#tr .plist')),'offline: training works');
 const f=await p.evaluate(async()=>{await Promise.all(['400 16px Barlow','600 16px Barlow','700 16px "Barlow Condensed"'].map(x=>document.fonts.load(x).catch(()=>null)));
  return [...document.fonts].filter(x=>x.status==='loaded').map(x=>x.family+' '+x.weight)});
 ok(f.some(x=>/Barlow 400/.test(x))&&f.some(x=>/Barlow Condensed/.test(x)),'offline: the fonts load from the device '+JSON.stringify(f));
 // a video from the device opens without a connection (the service worker leaves blob: alone)
 await go(p,'video');await p.setInputFiles('#v-file',{name:'test.webm',mimeType:'video/webm',buffer:await makeVideo(br)});await p.waitForTimeout(1500);
 const v=await p.evaluate(()=>{const x=document.querySelector('#vvid');return {rs:x.readyState,w:x.videoWidth,src:(x.currentSrc||x.src||'').slice(0,5)}});
 ok(v.rs>=1&&v.w===640&&v.src==='blob:','offline: a video from the device opens '+JSON.stringify(v));
 ok(!errs.length,'offline: no page errors '+errs.join(' | '));
 await ctx.close();
}
// a short webm made in the browser (nothing from outside)
async function makeVideo(br){
 const p=await br.newPage();await p.goto('about:blank');
 const b64=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');
  const rec=new MediaRecorder(c.captureStream(25),{mimeType:'video/webm'}),parts=[];rec.ondataavailable=e=>parts.push(e.data);
  rec.start();const t0=performance.now();await new Promise(res=>{const f=()=>{const t=performance.now()-t0;g.fillStyle='#c9a26b';g.fillRect(0,0,640,360);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(80+t/50,60,480,240);
   if(t<1200)requestAnimationFrame(f);else res()};f()});rec.stop();await new Promise(r=>rec.onstop=r);
  const buf=await new Blob(parts,{type:'video/webm'}).arrayBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)});
 await p.close();return Buffer.from(b64,'base64');
}

// 3. a new version: a message, never a reload by itself; „Neu laden“ keeps the draft (Review Focus 5)
async function update(br,url,dir){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(url+'#tafel');await p.evaluate(()=>localStorage.clear());await p.reload();await swReady(p);await p.waitForTimeout(500);
 const sw=path.join(dir,'sw.js'),old=fs.readFileSync(sw,'utf8'),id=(old.match(/courtplan-([0-9a-z]+)/)||[])[1];
 ok(!!id,'update: sw.js carries a build id ('+id+')');
 fs.writeFileSync(sw,old.split(id).join(id+'x2'));
 await p.evaluate(()=>{window.__mark=1;return navigator.serviceWorker.getRegistration().then(r=>r&&r.update())});
 const shown=await p.waitForSelector('#upd:not([hidden])',{timeout:10000}).then(()=>true,()=>false);
 ok(shown&&/Neue Version bereit/.test(await p.textContent('#upd')),'update: „Neue Version bereit“ appears');
 await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>window.__mark===1),'update: the app does not reload by itself');
 // a change to the draft just before „Neu laden“
 const n0=await p.evaluate(()=>document.querySelectorAll('#board [data-tk]').length);
 await p.keyboard.press('a');const bb=await p.locator('#board').boundingBox();await p.mouse.click(bb.x+bb.width*.3,bb.y+bb.height*.62);
 await Promise.all([p.waitForEvent('load',{timeout:10000}).catch(()=>null),p.click('#upd-go')]);await p.waitForTimeout(900);
 const n1=await p.evaluate(()=>document.querySelectorAll('#board [data-tk]').length);
 ok(await p.evaluate(()=>window.__mark!==1)&&n1===n0+1,'update: „Neu laden“ reloads and the draft keeps the new player ('+n0+' → '+n1+')');
 const keys=await p.evaluate(()=>caches.keys());
 ok(keys.length===1&&keys[0]==='courtplan-'+id+'x2','update: only the new cache is left '+JSON.stringify(keys));
 ok(!errs.length,'update: no page errors '+errs.join(' | '));
 fs.writeFileSync(sw,old);
 await ctx.close();
}

// 3b. a new version comes from the server even when the browser still keeps the old files in its own cache
async function updateFresh(br,url,dir){
 CC='max-age=600';
 const {ctx,p,errs}=await ctxOf(br);
 const ix=path.join(dir,'index.html'),sw=path.join(dir,'sw.js'),oldI=fs.readFileSync(ix,'utf8'),oldS=fs.readFileSync(sw,'utf8'),id=(oldS.match(/courtplan-([0-9a-z]+)/)||[])[1];
 try{
  await p.goto(url+'#tafel');await swReady(p);await p.waitForTimeout(500);
  fs.writeFileSync(ix,oldI.replace('</body>','<i id="cp-v2" hidden></i></body>'));fs.writeFileSync(sw,oldS.split(id).join(id+'x3'));
  await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()));
  const shown=await p.waitForSelector('#upd:not([hidden])',{timeout:10000}).then(()=>true,()=>false);
  ok(shown,'update (browser cache): „Neue Version bereit“ appears');
  if(shown){await Promise.all([p.waitForEvent('load',{timeout:10000}).catch(()=>null),p.click('#upd-go')]);await p.waitForTimeout(900)}
  ok(await p.evaluate(()=>!!document.getElementById('cp-v2')),'update (browser cache): after „Neu laden“ the new version runs, not the old page from the browser cache');
  ok(!errs.length,'update (browser cache): no page errors '+errs.join(' | '));
 }finally{fs.writeFileSync(ix,oldI);fs.writeFileSync(sw,oldS);CC='no-cache';await ctx.close()}
}

// 4. „App installieren“ in the settings menu: with the browser's install event, on iPhone and iPad as a guide, gone when installed
async function install(br,url){
 const fire=p=>p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__prompted=(window.__prompted||0)+1;return Promise.resolve()};e.userChoice=Promise.resolve({outcome:'accepted',platform:'web'});dispatchEvent(e)});
 const entry=async p=>{if(await p.evaluate(()=>document.querySelector('#hud').hidden)){await p.click('#hud-open');await p.waitForTimeout(300)}return p.isVisible('#hud [data-hact=install]')};
 let {ctx,p,errs}=await ctxOf(br);
 await p.goto(url+'#tafel');await p.waitForTimeout(600);
 ok(!await entry(p),'install: no entry before the browser offers it');await p.keyboard.press('Escape');await p.waitForTimeout(200);
 await fire(p);
 ok(await entry(p),'install: „App installieren“ in the settings once the browser offers it');
 await p.click('#hud [data-hact=install]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>window.__prompted===1),'install: the button opens the browser’s install dialog');
 ok(!errs.length,'install: no page errors '+errs.join(' | '));
 await ctx.close();
 // installed already: no entry
 ({ctx,p,errs}=await ctxOf(br,()=>{const mm=window.matchMedia;window.matchMedia=function(q){if(/display-mode:\s*standalone/.test(q))return {matches:true,media:q,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){},dispatchEvent(){return false}};return mm.call(window,q)}}));
 await p.goto(url+'#tafel');await p.waitForTimeout(600);await fire(p);
 ok(!await entry(p),'install: no entry when the app runs installed');
 await ctx.close();
 // iPhone: a short guide
 ({ctx,p,errs}=await ctxOf(br,null,{...devices['iPhone 13']}));
 await p.goto(url+'#tafel');await p.waitForTimeout(700);
 ok(await entry(p),'install: iPhone shows the entry without an install event');
 await p.tap('#hud [data-hact=install]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>{const d=document.querySelector('#instdlg');return !!(d&&d.open&&/Zum Home-Bildschirm/.test(d.textContent)&&/Teilen/.test(d.textContent))}),'install: iPhone gets the guide „Teilen → Zum Home-Bildschirm“');
 ok(!errs.length,'install iPhone: no page errors '+errs.join(' | '));
 await ctx.close();
}

// 5. the back button closes the top layer first and stays in the area
async function back(br,url){
 const {ctx,p,errs}=await ctxOf(br);
 await p.goto(url+'#tafel');await p.waitForTimeout(600);
 await p.click('#b-save');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>document.querySelector('#savedlg').open),'back: the save window is open');
 await p.goBack();await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!document.querySelector('#savedlg').open&&location.hash==='#tafel'),'back: Zurück closes it and stays on the board');
 await go(p,'bibliothek');await p.click('#lib-grid .card');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.querySelector('#dlg').open),'back: an entry is open');
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 await p.goBack();await p.waitForTimeout(500);
 ok(await p.evaluate(()=>location.hash==='#tafel'),'back: after closing with Esc, Zurück goes to the area before ('+await p.evaluate(()=>location.hash)+')');
 await go(p,'bibliothek');await p.click('#status');await p.waitForTimeout(250);
 await p.goBack();await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!document.querySelector('#iodlg').open&&location.hash==='#bibliothek'),'back: Zurück closes the storage window');
 await p.click('#hud-open');await p.waitForTimeout(250);
 await p.goBack();await p.waitForTimeout(400);
 ok(await p.evaluate(()=>document.querySelector('#hud').hidden&&location.hash==='#bibliothek'),'back: Zurück closes the settings panel');
 // an address change right after closing a layer, before the browser has stepped back, is kept (5 delays around that moment)
 const lost=[];
 for(const ms of [0,1,2,4,8]){
  await go(p,'tafel');await p.click('#hud-open');await p.waitForTimeout(250);
  await p.evaluate(ms=>new Promise(r=>{const b=history.back;history.back=function(){history.back=b;b.call(history);setTimeout(()=>{location.hash='bibliothek';r()},ms)};hudClose()}),ms);
  await p.waitForTimeout(400);
  const at=await p.evaluate(()=>location.hash+' '+document.querySelector('.view.on').id);
  await p.goBack();await p.waitForTimeout(400);
  const bk=await p.evaluate(()=>location.hash);
  if(at!=='#bibliothek v-bibliothek'||bk!=='#tafel')lost.push(ms+' ms: '+at+', back '+bk);
 }
 ok(!lost.length,'back: a change of area right after closing the settings panel is kept, and Zurück leads back '+lost.join(' | '));
 ok(!errs.length,'back: no page errors '+errs.join(' | '));
 await ctx.close();
 // closing a layer (Esc or Zurück) leaves the page where it was: no jump that pushes the board under the top bar
 const P=await ctxOf(br,null,{viewport:{width:430,height:932},hasTouch:true,isMobile:true});
 // after a reload (as after „Neu laden“) the browser keeps a scroll position for the entry and would bring it back on Zurück
 await P.p.goto(url+'#tafel');await P.p.waitForTimeout(600);await P.p.reload();await P.p.waitForTimeout(600);
 await P.p.evaluate(()=>{const s=document.documentElement.style;s.setProperty('--safe-t','47px');s.setProperty('--safe-b','34px');dispatchEvent(new Event('resize'));scrollTo(0,0)});
 await P.p.waitForTimeout(200);
 const sy=()=>P.p.evaluate(()=>scrollY);
 await P.p.locator('#b-save').tap();await P.p.waitForTimeout(250);await P.p.keyboard.press('Escape');await P.p.waitForTimeout(400);
 ok(await sy()===0,'back: closing the save window with Esc keeps the page in place (scrollY '+await sy()+')');
 await P.p.locator('#tools .more').tap();await P.p.waitForTimeout(250);await P.p.goBack();await P.p.waitForTimeout(400);
 ok(await sy()===0,'back: Zurück on the „Weitere“ menu keeps the page in place (scrollY '+await sy()+')');
 await P.ctx.close();
}

// 6. the Claude build never registers a service worker
async function claude(br,url){
 const {ctx,p,errs}=await ctxOf(br,()=>{window.__reg=0;const c=navigator.serviceWorker;if(c){const r=c.register.bind(c);c.register=(...a)=>{window.__reg++;return r(...a)}}});
 await p.goto(url+'index.html#tafel');await p.waitForTimeout(3800);
 ok(await p.evaluate(()=>window.__reg)===0,'claude: no service worker');
 ok(!errs.length,'claude: no page errors '+errs.join(' | '));
 await ctx.close();
}

(async()=>{
 const dist=path.join(ROOT,'dist');
 if(!fs.existsSync(path.join(dist,'index.html'))){console.log('FAIL dist missing – run ./build.sh');process.exit(1)}
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'courtplan-pwa-')),appDir=path.join(tmp,'app'),clDir=path.join(tmp,'claude');
 copyDir(dist,appDir);fs.mkdirSync(clDir);fs.copyFileSync(path.join(ROOT,'index.html'),path.join(clDir,'index.html'));
 const A=await serve(appDir),C=await serve(clDir),br=introSeen(await chromium.launch());
 try{for(const [n,f] of [['manifest',()=>manifest(br,A.url)],['offline',()=>offline(br,A.url)],['update',()=>update(br,A.url,appDir)],['updateFresh',()=>updateFresh(br,A.url,appDir)],['install',()=>install(br,A.url)],['back',()=>back(br,A.url)],['claude',()=>claude(br,C.url)]])
  try{await f()}catch(e){ok(false,n+': '+e.message.split('\n')[0])}}
 finally{await br.close();A.s.close();C.s.close();fs.rmSync(tmp,{recursive:true,force:true})}
 console.log(fails?fails+' FAILED':'ALL APP SHELL CHECKS PASSED');process.exit(fails?1:0);
})();
