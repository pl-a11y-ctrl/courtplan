// node test.js [--app PATH] – the Mac app: opens Courtplan in a window of its own from the website (here a copy of
// ../dist on http://localhost), keeps it on the computer for starts without internet, shows a page with „Erneut versuchen“
// when the very first start has no internet, sends other addresses to the browser, saves downloads, copies to the
// clipboard, refuses camera and location, and has a German menu without the page's own shortcuts. The introduction shows
// on the first start and not on the second.
// --app: the packaged app (…/Courtplan.app/Contents/MacOS/Courtplan); without it the code in this folder runs.
// Build the web app first (sh ../build.sh). On Linux run it with xvfb-run. Ends with ALL MAC APP CHECKS PASSED, or exit 1.
let pw;try{pw=require('playwright-core')}catch(e){pw=require('playwright')}
const {_electron}=pw,http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const arg=k=>{const i=process.argv.indexOf(k);return i<0?'':process.argv[i+1]||''};
const APP=arg('--app'),DIST=path.join(__dirname,'..','dist');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c){fails++;if(process.env.GITHUB_ACTIONS)console.log('::error::'+m)}};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};

// the website: a server that can be stopped (no internet) and started again on the same port
function site(port){return new Promise(res=>{const socks=new Set();
 const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const f=path.join(DIST,path.normalize(u));if(!f.startsWith(DIST)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)});
 s.on('connection',c=>{socks.add(c);c.on('close',()=>socks.delete(c))});
 s.listen(port||0,'127.0.0.1',()=>res({port:s.address().port,stop:()=>new Promise(r=>{for(const c of socks)c.destroy();s.close(()=>r())})}))})}

async function launch(udd,url){
 const args=APP?[]:[__dirname];args.push('--user-data-dir='+udd);
 if(process.platform==='linux'&&process.getuid&&process.getuid()===0)args.push('--no-sandbox');
 const app=await _electron.launch({executablePath:APP||require('electron'),args,env:{...process.env,COURTPLAN_URL:url}});
 const win=await app.firstWindow(),errs=[];win.on('pageerror',e=>errs.push(e.message));
 return {app,win,errs};
}
const board=w=>w.waitForFunction(()=>document.querySelectorAll('#board [data-tk]').length>0,null,{timeout:15000}).then(()=>true,()=>false);
const swReady=w=>w.evaluate(()=>Promise.race([new Promise(r=>setTimeout(()=>r(false),10000)),navigator.serviceWorker.ready.then(()=>new Promise(r=>{
 if(navigator.serviceWorker.controller)r(true);else navigator.serviceWorker.addEventListener('controllerchange',()=>r(true))}))]));

(async()=>{
 if(!fs.existsSync(path.join(DIST,'index.html'))){console.log('FAIL no ../dist/index.html: run sh ../build.sh first');process.exit(1)}
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'courtplan-mac-')),udd=path.join(tmp,'data'),udd2=path.join(tmp,'data2');
 let web=await site(0);const port=web.port,URL=`http://127.0.0.1:${port}/`;
 try{
  // 1. the first start: the app from the website in its own window, kept on the computer
  let {app,win,errs}=await launch(udd,URL);
  ok(await board(win),'start: the board is there');
  // the introduction on the first start on this computer; „Überspringen“ closes it for good
  const intro=w=>w.evaluate(()=>{const d=document.querySelector('#intro');return !!(d&&d.open)});
  ok(await win.waitForFunction(()=>{const d=document.querySelector('#intro');return !!(d&&d.open)},null,{timeout:8000}).then(()=>true,()=>false),'start: the introduction shows on the first start');
  await win.waitForTimeout(300);await win.click('#in-skip');await win.waitForTimeout(500);
  ok(!await intro(win),'start: „Überspringen“ closes the introduction');
  const wt=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].getTitle());
  ok(wt==='Courtplan','start: the window is called Courtplan ('+wt+')');
  ok(win.url().startsWith(URL)&&/#tafel$/.test(win.url()),'start: it opens the website at the board ('+win.url()+')');
  ok(await swReady(win),'start: the service worker keeps the app on the computer');
  ok(/Auf diesem Gerät gespeichert/.test(await win.textContent('#status')),'start: data are kept on this computer');
  const wp=await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0],p=w.webContents.getLastWebPreferences();
   return {n:BrowserWindow.getAllWindows().length,iso:p.contextIsolation,node:p.nodeIntegration,sb:p.sandbox,min:w.getMinimumSize()}});
  ok(wp.n===1&&wp.iso===true&&wp.node===false&&wp.sb===true,'start: one window, the page has no access to the computer '+JSON.stringify(wp));
  ok(await win.evaluate(()=>typeof require==='undefined'&&typeof process==='undefined'),'start: no Node in the page');
  // 2. the menu: German, and the page keeps Cmd+Z, Cmd+Y, Cmd+S and Cmd+, for itself
  const menu=await app.evaluate(({Menu})=>{const out=[];const walk=(items,d)=>{for(const i of items){out.push({l:i.label,r:i.role||'',a:i.accelerator||'',d});if(i.submenu)walk(i.submenu.items,d+1)}};
   const m=Menu.getApplicationMenu();if(m)walk(m.items,0);return out});
  const top=menu.filter(i=>i.d===0).map(i=>i.l);
  ok(['Bearbeiten','Ansicht','Fenster'].every(l=>top.includes(l))&&(process.platform!=='darwin'||top[0]==='Courtplan'),'menu: German ('+top.join(', ')+')');
  ok(!menu.some(i=>/^(undo|redo)$/i.test(i.r)||/(CmdOrCtrl|Command|Cmd|Ctrl)\+(Z|Y|S|,)$/i.test(i.a)),'menu: no Undo/Redo/Save/Settings shortcut that would take them from the page');
  ok(['copy','paste','cut','selectall'].every(r=>menu.some(i=>i.r.toLowerCase()===r)),'menu: copy, paste, cut and select all for text fields');
  // 3. the clipboard works („Als Text kopieren“), camera and location are refused
  await win.bringToFront();await win.click('#status').catch(()=>{});await win.keyboard.press('Escape');
  const cb=await win.evaluate(()=>navigator.clipboard.writeText('cp-mac-test').then(()=>'ok',e=>e.name));
  ok(cb==='ok'&&await app.evaluate(({clipboard})=>clipboard.readText())==='cp-mac-test','clipboard: text can be copied ('+cb+')');
  const geo=await win.evaluate(()=>new Promise(r=>{const t=setTimeout(()=>r('no answer'),5000);navigator.geolocation.getCurrentPosition(()=>{clearTimeout(t);r('granted')},e=>{clearTimeout(t);r('denied '+e.code)})}));
  ok(/^denied 1$/.test(geo),'permissions: location is refused ('+geo+')');
  // 4. other addresses open in the browser, never in the app
  await app.evaluate(({shell})=>{global.__ext=[];shell.openExternal=u=>{global.__ext.push(u);return Promise.resolve()}});
  await win.evaluate(()=>{window.open('https://example.org/neu','_blank')});await win.waitForTimeout(500);
  await win.evaluate(()=>{location.href='https://example.org/weg'});await win.waitForTimeout(800);
  const ext=await app.evaluate(()=>global.__ext),n=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length);
  ok(ext.includes('https://example.org/neu')&&ext.includes('https://example.org/weg'),'links: other addresses go to the browser '+JSON.stringify(ext));
  ok(n===1&&win.url().startsWith(URL),'links: the app stays on Courtplan ('+n+' window, '+win.url()+')');
  // the output of a presentation is the one second window, as locked up as the first; it goes with „Beenden“
  // (clicked in the page: Playwright still waits for the address refused above)
  const press=s=>win.evaluate(s=>document.querySelector(s).click(),s);
  const [o]=await Promise.all([app.waitForEvent('window'),press('#pr-open')]);await o.waitForSelector('#out-l [data-tk]',{timeout:10000});
  const ow=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().map(w=>{const p=w.webContents.getLastWebPreferences();return p.contextIsolation&&p.sandbox&&!p.nodeIntegration}));
  ok(ow.length===2&&ow.every(Boolean)&&/[?]ausgabe=/.test(o.url()),'presenting: the output opens as a second window');
  await o.evaluate(()=>{window.open(location.href)});await win.evaluate(()=>{window.open(location.pathname+'?x=1')});await win.waitForTimeout(500);
  ok(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length)===2,'presenting: no further window opens');
  await press('#pr-end');await win.waitForTimeout(700);
  ok(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length)===1,'presenting: „Beenden“ closes the output');
  // 5. a download (export of the library) is saved as a file
  const out=path.join(tmp,'export.json');
  await app.evaluate(({session},p)=>{global.__dl=null;session.defaultSession.once('will-download',(e,item)=>{item.setSavePath(p);global.__dl={name:item.getFilename()};
   item.once('done',(ev,state)=>{global.__dl.state=state})})},out);
  await win.evaluate(()=>{location.hash='bibliothek'});await win.waitForTimeout(400);await win.click('#lib-exp');
  let dl=null;for(let i=0;i<40&&!(dl&&dl.state);i++){await win.waitForTimeout(150);dl=await app.evaluate(()=>global.__dl)}
  let data=null;try{data=JSON.parse(fs.readFileSync(out,'utf8'))}catch(e){}
  ok(dl&&dl.state==='completed'&&/^courtplan-\d{4}-\d\d-\d\d\.courtplan\.json$/.test(dl.name)&&data&&data.app==='courtplan','download: the export is saved as a file '+JSON.stringify(dl));
  ok(!errs.length,'start: no page errors '+errs.join(' | '));
  await app.close();

  // 6. without internet: the app starts from the computer
  await web.stop();
  ({app,win,errs}=await launch(udd,URL));
  ok(await board(win),'offline: the app starts without internet');
  await win.waitForTimeout(1200);ok(!await intro(win),'second start: no introduction');
  await win.evaluate(()=>{location.hash='bibliothek'});await win.waitForTimeout(400);
  ok(await win.evaluate(()=>document.querySelectorAll('#lib-grid .card').length>10),'offline: the library is there');
  ok(!errs.length,'offline: no page errors '+errs.join(' | '));
  await app.close();

  // 7. the very first start without internet: a page that says so, and „Erneut versuchen“ once it is back
  ({app,win,errs}=await launch(udd2,URL));
  await win.waitForLoadState().catch(()=>{});await win.waitForTimeout(1500);
  ok(/Internet/.test(await win.textContent('body').catch(()=>''))&&await win.isVisible('text=Erneut versuchen'),'first start offline: a page explains that the first start needs internet');
  web=await site(port);
  await win.click('text=Erneut versuchen');
  ok(await board(win),'first start offline: „Erneut versuchen“ opens Courtplan once the internet is back');
  await app.close();
 }catch(e){ok(false,'run: '+(e&&e.stack||e))}
 finally{await web.stop().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true})}
 console.log(fails?fails+' FAILED':'ALL MAC APP CHECKS PASSED');process.exit(fails?1:0);
})();
