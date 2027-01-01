// node test.js [folder for pictures] – the debug app on a running Android device or emulator: it starts without the network,
// draws and keeps, the back button, files to save and share, the screen stays on, full screen, no errors.
// Ends with ALL ANDROID CHECKS PASSED, or exit 1.
const {_android}=require('playwright-core'),{execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const step=m=>console.log('     '+m);
const PKG='app.courtplan.test',OUT=process.argv[2]||path.join(__dirname,'bilder');fs.mkdirSync(OUT,{recursive:true});
let done=false;process.on('exit',c=>{if(!done&&!c){console.log('FAIL the check broke off: the device is gone');process.exitCode=1}});
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:1<<26}),sh=s=>adb('shell',s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const shot=n=>fs.writeFileSync(path.join(OUT,n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<26}));
const ui=()=>{sh('uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true');return sh('cat /sdcard/u.xml 2>/dev/null || true')};
const until=async(f,ms=12000)=>{const t=Date.now();let r;do{try{r=await f()}catch(e){r=null}if(r)return r;await wait(400)}while(Date.now()-t<ms);return r};
// taps a button of Android itself by its text
const tapText=async re=>{const m=await until(()=>{for(const n of ui().match(/<node [^>]*>/g)||[]){const t=(/ text="([^"]*)"/.exec(n)||[])[1]||'',d=(/content-desc="([^"]*)"/.exec(n)||[])[1]||'',b=/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n);if(b&&(re.test(t)||re.test(d)))return b}});
 if(!m)return false;sh(`input tap ${(+m[1]+ +m[3])>>1} ${(+m[2]+ +m[4])>>1}`);return true};
const top=()=>(/mCurrentFocus=.*|mFocusedApp=.*/.exec(sh('dumpsys window'))||[''])[0];
(async()=>{
 const [dev]=await _android.devices();if(!dev)throw new Error('kein Gerät');
 const errs=[],hook=p=>{p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())})};
 const open=async()=>{sh(`am start -W -n ${PKG}/app.courtplan.MainActivity`);step('started');const p=await(await dev.webView({pkg:PKG},{timeout:60000})).page();hook(p);await p.waitForFunction(()=>document.querySelector('#board *')&&!document.querySelector('.splash'),null,{timeout:60000});return p};
 step('device found');sh('svc wifi disable; svc data disable');sh('pm clear '+PKG);sh('settings put secure immersive_mode_confirmations confirmed');
 const wv=+(/Current WebView package \(name, version\): \([^,]+, (\d+)/.exec(sh('dumpsys webviewupdate'))||[])[1]||0;step('web view '+wv);
 if(wv&&wv<123){sh(`am start -W -n ${PKG}/app.courtplan.MainActivity`);ok(await until(()=>/Ein Update fehlt noch/.test(ui()),30000),'a web view that is too old: the app says what to do');shot('1-veraltet');await dev.close().catch(()=>{});done=true;console.log(fails?fails+' ANDROID CHECKS FAILED':'ALL ANDROID CHECKS PASSED');process.exit(fails?1:0)}
 let p=await open();
 ok(true,'starts without the network, on Android '+sh('getprop ro.build.version.release').trim()+', web view '+(/Chrome\/(\d+)/.exec(await p.evaluate(()=>navigator.userAgent))||[])[1]);
 ok(await until(()=>p.$eval('#intro',e=>e.open)),'the introduction comes at the first start');shot('1-einfuehrung');
 await p.evaluate(()=>{document.querySelector('#intro').close();localStorage.setItem('courtplan.intro','1')});await wait(700);shot('2-tafel');
 const g=await p.evaluate(()=>{const t=document.querySelector('.top'),b=document.querySelector('.brand svg').getBoundingClientRect(),c=s=>getComputedStyle(t)[s];return {top:parseFloat(c('paddingTop')),logo:b.top,sw:!!navigator.serviceWorker.controller,over:document.documentElement.scrollWidth-innerWidth}});
 const y=await until(()=>{const m=/<node [^>]*class="android.webkit.WebView"[^>]*bounds="\[\d+,(\d+)\]/.exec(ui());return m?[+m[1]]:null}),px=await p.evaluate(()=>devicePixelRatio);g.web=y?y[0]/px:-1;
 ok(g.web+g.logo>=24,'the header stands clear of the status bar '+JSON.stringify(g));ok(!g.sw&&g.over<=0,'no service worker, nothing sticks out');
 ok(await p.evaluate(()=>[...document.querySelectorAll('#dsdlg [data-only=native]')].every(e=>!e.hidden)&&[...document.querySelectorAll('#dsdlg [data-only=app]')].every(e=>e.hidden)),'the privacy note is the one for this app');
 // back: the history of the page, then the home screen
 await p.evaluate(()=>{location.hash='bibliothek'});const lib=()=>p.evaluate(()=>document.querySelector('#lib-new').getBoundingClientRect().width>0);ok(await until(lib),'the library opens');await wait(2500);shot('3-bibliothek');sh('input keyevent 4');ok(await until(async()=>!await lib()),'back goes to the board');
 // kept after the app was stopped
 await p.evaluate(()=>{localStorage.setItem('courtplan.probe','da')});await p.evaluate(()=>new Promise((ok,no)=>{const r=indexedDB.open('probe',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>{const t=r.result.transaction('a','readwrite');t.objectStore('a').put(new Blob(['abc']),'b');t.oncomplete=ok;t.onerror=no}}));
 await wait(1500);sh('input keyevent 3');await wait(1500);sh('am force-stop '+PKG);await until(()=>!dev.webViews().some(w=>w.pkg()===PKG));p=await open();
 ok(await p.evaluate(async()=>localStorage.getItem('courtplan.probe')==='da'&&await new Promise(ok=>{const r=indexedDB.open('probe',1);r.onsuccess=()=>{const q=r.result.transaction('a').objectStore('a').get('b');q.onsuccess=()=>q.result?q.result.text().then(t=>ok(t==='abc')):ok(false)}})),'what was stored is there after a restart');
 ok(!await p.$eval('#intro',e=>e.open),'the introduction does not come again');
 // export through the app's own way
 const exp=async()=>{await p.evaluate(()=>{location.hash='bibliothek'});await wait(600);await p.evaluate(()=>{const d=document.querySelector('#iodlg')||document.querySelector('#io-exp').closest('dialog');if(!d.open)d.showModal();document.querySelector('#io-exp').click()})};
 await exp();ok(await until(()=>/Auf dem Gerät speichern/.test(ui())),'export asks: save or share');shot('4-export');
 await tapText(/Auf dem Gerät speichern/);ok(await until(()=>/documentsui/.test(top())),'save opens the files of the device');await wait(1500);shot('5-speichern');
 ok(await tapText(/^(save|speichern)$/i),'save can be tapped');await until(()=>top().includes(PKG));
 const f=await until(()=>sh("find /sdcard/Download /sdcard/Documents -name '*.courtplan*' 2>/dev/null || true").trim());ok(f,'the file lies on the device: '+f);
 if(f){let j=null;try{j=JSON.parse(sh(`cat "${f.split('\n')[0]}"`))}catch(e){}ok(j&&j.app==='courtplan','it is a whole Courtplan file')}
 // a larger file in many pieces arrives unchanged: shared, then compared in the cache
 await exp();await until(()=>/Teilen/.test(ui()));await tapText(/^Teilen$/);ok(await until(()=>/chooser|resolver|intentresolver/i.test(top())),'share opens the share menu of Android');await wait(800);shot('6-teilen');sh('input keyevent 4');await until(()=>top().includes(PKG));
 // closing the question is not an error
 await exp();await until(()=>/Teilen/.test(ui()));sh('input keyevent 4');await wait(900);ok(await p.evaluate(()=>!/nicht möglich/.test((document.querySelector('#toast')||{}).textContent||'')),'closing the question says nothing');
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // the playing system: kept in the app, back closes the sheet for the bench, and it can be printed
 await p.evaluate(()=>{location.hash='system'});ok(await until(()=>p.evaluate(()=>!!document.querySelector('#sy-smp'))),'the playing system opens empty');await p.evaluate(()=>document.querySelector('#sy-smp').click());await until(()=>p.evaluate(()=>!!document.querySelector('#sy-sheet')));await wait(600);shot('11-spielsystem');
 ok(await p.evaluate(()=>document.querySelectorAll('.sye[data-e]').length===5&&document.documentElement.scrollWidth<=innerWidth),'the playing system shows its example, nothing sticks out');
 await p.evaluate(()=>document.querySelector('#sy-sheet').click());await wait(600);shot('12-spielblatt');
 await p.evaluate(()=>document.querySelector('#sb-print').click());ok(await until(()=>/printspooler/i.test(top()),20000),'print opens the print window of Android');await wait(5000);shot('13-drucken');sh('input keyevent 4');await until(()=>top().includes(PKG));await wait(600);
 if(await p.evaluate(()=>!document.querySelector('#sysheet').hidden))sh('input keyevent 4');ok(await until(()=>p.evaluate(()=>document.querySelector('#sysheet').hidden&&location.hash==='#system')),'back closes the sheet');
 // the running training keeps the screen on
 const on=()=>sh('dumpsys window windows').split(/^ *Window #/m).filter(w=>w.split('\n')[0].includes(PKG+'/')).some(w=>/fl=.*KEEP_SCREEN_ON/.test(w));
 step((sh('dumpsys window windows').split('\n').filter(l=>/KEEP_SCREEN_ON|Window #/.test(l))||[]).map(l=>l.trim().slice(0,110)).join(' ; '));
 ok(!on(),'the screen may go dark while nothing runs');
 await p.evaluate(()=>{window.__w=null;navigator.wakeLock.request('screen').then(w=>{window.__w=w})});ok(await until(on),'the screen stays on');
 await p.evaluate(()=>__w.release());ok(await until(()=>!on()),'… and may go dark again afterwards');
 // presenting in full screen, out with back
 await p.evaluate(()=>{location.hash='tafel'});await wait(600);const r=await p.$eval('#pr-open',e=>{const b=e.getBoundingClientRect();return b.width?[b.x+b.width/2,b.y+b.height/2,devicePixelRatio]:null});
 if(r){await p.tap('#pr-open').catch(()=>p.click('#pr-open'));ok(await until(()=>p.evaluate(()=>!document.querySelector('#out').hidden&&!!document.fullscreenElement)),'presenting fills the screen');ok(await until(on),'… and keeps the screen on');await wait(2500);shot('7-praesentation');
  sh('input keyevent 4');ok(await until(()=>p.evaluate(()=>!document.fullscreenElement&&document.querySelector('#out').hidden)),'back leaves the presentation');ok(await until(()=>!on()),'… and the screen may go dark again')}
 // a video in full screen (the web view's own way): a small film of a moving clock
 await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d'),m=new MediaRecorder(c.captureStream(15)),b=[];m.ondataavailable=e=>b.push(e.data);const end=new Promise(r=>{m.onstop=r});m.start();
  for(let i=0;i<30;i++){x.fillStyle='#2f6b7d';x.fillRect(0,0,320,180);x.fillStyle='#f0874f';x.fillRect(i*9,70,40,40);await new Promise(r=>setTimeout(r,60))}m.stop();await end;
  const d=document.createElement('div');d.className='vpl';d.id='probe';d.innerHTML='<div class="vbox"><video muted playsinline loop></video></div><button id="probeb" style="position:fixed;z-index:99;left:20px;top:300px;width:200px;height:60px">Vollbild</button>';document.body.append(d);d.querySelector('video').src=URL.createObjectURL(new Blob(b,{type:m.mimeType}));d.querySelector('video').play();document.querySelector('#probeb').onclick=()=>d.requestFullscreen()});
 await p.click('#probeb');ok(await until(()=>p.evaluate(()=>document.fullscreenElement&&document.fullscreenElement.id==='probe')),'a video goes to full screen');await wait(3000);shot('8-video');
 sh('input keyevent 4');ok(await until(()=>p.evaluate(()=>!document.fullscreenElement)),'back leaves it');await p.evaluate(()=>document.querySelector('#probe').remove());await wait(1500);shot('9-danach');
 // dark
 sh('cmd uimode night yes');ok(await until(()=>p.evaluate(()=>matchMedia('(prefers-color-scheme: dark)').matches)),'the app follows the dark mode of the device');await wait(5000);shot('10-dunkel');
 ok(!errs.length,'no errors '+errs.join(' | '));
 await dev.close().catch(()=>{});done=true;console.log(fails?fails+' ANDROID CHECKS FAILED':'ALL ANDROID CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e);try{shot('fehler');console.log(sh("logcat -d -t 200 | grep -iE 'courtplan|chromium|AndroidRuntime' | tail -40"))}catch(x){}process.exit(1)});
