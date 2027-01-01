// node tests/store-app-test.js – what the page does differently inside the store app (src/n1.js), with a stand-in for the
// native side: files go over in pieces and arrive whole, closing the question is no error, the screen stays on, the colours
// of the status bar, the privacy note, no service worker, no install hint. And in the browser nothing of that happens.
// The real app is checked by mobil/test.js. Build first: sh build.sh. Ends with ALL STORE APP CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),serve=require('./serve'),introSeen=require('./intro-seen');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const fake=()=>{const F={};window.__n=[];window.__say=true;window.__out=null;
 window.Capacitor={isNativePlatform:()=>true,nativePromise:async(p,m,o)=>{__n.push([p,m,m==='dateiTeil'?o.daten.length:o]);
  if(m==='dateiStart'){F[1]={...o,b:[]};return {id:'1'}}
  if(m==='dateiTeil'){const s=atob(o.daten);F[o.id].b.push(Uint8Array.from(s,c=>c.charCodeAt(0)));return {}}
  if(m==='dateiFertig'){window.__out={name:F[o.id].name,typ:F[o.id].typ,blob:new Blob(F[o.id].b)};return {ok:__say}}
  return {}}}};
(async()=>{
 const srv=await serve(),br=introSeen(await chromium.launch()),U=srv.url+'dist/index.html';
 const open=async(native,o={})=>{const c=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'light',...(native?{userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 7 Build/BP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/133.0.0.0 Mobile Safari/537.36'}:{}),...o}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security/.test(m.text())&&errs.push(m.text()));
  if(native)await c.addInitScript(fake);await c.addInitScript(()=>{const S=navigator.serviceWorker;window.__sw=0;if(S)S.register=()=>{window.__sw++;return Promise.reject()}});await p.goto(U+'#tafel');await p.waitForTimeout(600);return {c,p,errs}};
 const calls=(p,m)=>p.evaluate(m=>__n.filter(x=>x[1]===m).map(x=>x[2]),m);
 {const {c,p,errs}=await open(true);
  ok(await p.evaluate(()=>__sw===0),'no service worker');
  ok(JSON.stringify((await calls(p,'farbe')).pop())==='{"dunkel":false,"leiste":false}','light: dark signs in the status bar');
  await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(150);ok((await calls(p,'farbe')).pop().dunkel===true,'dark: light signs');await p.emulateMedia({colorScheme:'light'});await p.waitForTimeout(150);
  const sys=d=>p.evaluate(d=>{dispatchEvent(Object.assign(new Event('geraetDunkel'),{dunkel:d}));return getComputedStyle(document.documentElement).colorScheme},d);
  ok(await sys(true)==='dark','the app says the device turned dark: the page follows');await p.waitForTimeout(100);ok((await calls(p,'farbe')).pop().dunkel===true,'… and so do the bars');ok(await sys(false)==='light','… and back');await p.waitForTimeout(100);
  await p.evaluate(()=>{document.querySelector('#live').hidden=false});await p.waitForTimeout(100);ok(JSON.stringify((await calls(p,'farbe')).pop())==='{"dunkel":false,"leiste":true}','the running training: always light signs');await p.evaluate(()=>{document.querySelector('#live').hidden=true});
  const only=await p.evaluate(()=>[...document.querySelectorAll('#dsdlg [data-only]')].map(e=>[e.dataset.only,e.hidden]));ok(only.every(([k,h])=>h===(k!=='native'))&&only.some(x=>x[0]==='native'),'the privacy note is the one for the store app');
  const w=await p.evaluate(async()=>{const a=await navigator.wakeLock.request('screen'),b=await navigator.wakeLock.request('screen');await a.release();await a.release();const mid=__n.filter(x=>x[1]==='wach').length;await b.release();return [mid,__n.filter(x=>x[1]==='wach').map(x=>x[2].an)]});ok(w[0]===1&&w[1].join()==='true,false','the screen stays on until the last one lets go');
  await p.evaluate(()=>{document.querySelector('#iodlg').showModal();document.querySelector('#io-exp').click()});await p.waitForFunction(()=>__out);
  const o=await p.evaluate(async()=>({name:__out.name,typ:__out.typ,j:JSON.parse(await __out.blob.text())}));ok(/\.courtplan\.json$/.test(o.name)&&o.typ==='application/json'&&o.j.app==='courtplan','an export arrives whole: '+o.name);
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#pr-open').click()});await p.waitForTimeout(200);ok(await p.evaluate(()=>!document.querySelector('#out').hidden&&!!document.fullscreenElement&&__n.filter(x=>x[1]==='vollbild').pop()[2].an),'presenting hides the bars of Android');
  await p.evaluate(()=>document.querySelector('#out-end').click());await p.waitForTimeout(200);ok(await p.evaluate(()=>document.querySelector('#out').hidden&&!document.fullscreenElement&&!__n.filter(x=>x[1]==='vollbild').pop()[2].an&&!__n.filter(x=>x[1]==='wach').pop()[2].an),'… and brings them back, the screen may go dark');
  // declined: not a word
  await p.evaluate(()=>{__say=false;document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#toast').textContent='';document.querySelector('#iodlg').showModal();document.querySelector('#io-exp').click()});await p.waitForTimeout(400);ok(!await p.evaluate(()=>/nicht möglich/.test(document.querySelector('#toast').textContent)),'closing the question is not an error');
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());location.hash='system'});await p.waitForTimeout(300);await p.tap('#sy-smp');await p.tap('#sy-sheet');await p.tap('#sb-print');ok((await calls(p,'drucken')).length===1,'the sheet for the bench is printed by Android');
  ok(!errs.length,'no errors '+errs.join(' | '));await c.close()}
 {// a file larger than several pieces: an own exercise with a very long text, through the same export
  const {c,p}=await open(true),T=await p.evaluate(()=>{let t='';for(let i=0;t.length<2400000;i++)t+=i.toString(36)+'ü ';return t});
  await c.close();const c2=await br.newContext({viewport:{width:390,height:844}}),q=await c2.newPage();await c2.addInitScript(fake);
  await c2.addInitScript(t=>localStorage.setItem('courtplan.data.v1',JSON.stringify({items:[{id:'lang',kind:'drill',title:'Lang',cat:'Passen',level:'U10',players:'',minutes:5,desc:t,points:['a'],updated:1,diagram:{court:'half',frames:[{tokens:[],lines:[]}]}}],plans:[]})),T);
  await q.goto(U+'#bibliothek');await q.waitForTimeout(800);await q.evaluate(()=>{document.querySelector('#iodlg').showModal();document.querySelector('#io-exp').click()});await q.waitForFunction(()=>__out,null,{timeout:20000});
  const r=await q.evaluate(async()=>({d:JSON.parse(await __out.blob.text()).items.find(i=>i.id==='lang').desc,n:__n.filter(x=>x[1]==='dateiTeil').length}));
  ok(r.n>2&&r.d.length>1e6&&T.startsWith(r.d.slice(0,1e6)),'a large file in '+r.n+' pieces arrives unchanged ('+r.d.length+' signs)');await c2.close()}
 {const {c,p,errs}=await open(false);ok(await p.evaluate(()=>__sw===1&&!window.Capacitor),'in the browser: the service worker as before');ok(await p.evaluate(()=>[...document.querySelectorAll('#dsdlg [data-only]')].every(e=>e.hidden===(e.dataset.only!=='app'))),'in the browser: the privacy note as before');ok(!errs.length,'in the browser: no errors '+errs.join());await c.close()}
 await br.close();srv.close();console.log(fails?fails+' STORE APP CHECKS FAILED':'ALL STORE APP CHECKS PASSED');process.exit(fails?1:0);
})();
