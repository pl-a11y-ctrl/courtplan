// node tests/datenschutz-test.js – the privacy notice (security concept, measure M4). „Datenschutz“ in the storage window
// opens a notice: where things are kept, that nothing is sent, what GitHub sees when the app loads, export files, how to
// delete everything, names in a club. Closing it leaves the storage window open. On a phone it fits the screen and
// scrolls. In the Claude build the same place says the entries are kept in the Claude account. Serves dist/ and the
// Claude build on http://localhost. Build first with ./build.sh. Ends with ALL PRIVACY CHECKS PASSED, or exit 1.
const {chromium,devices}=require('playwright'),introSeen=require('./intro-seen'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

// dist/ at /, the Claude build at /claude.html
function serve(){return new Promise(res=>{
 const dir=path.join(ROOT,'dist');
 const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const f=u==='/claude.html'?path.join(ROOT,'index.html'):path.join(dir,path.normalize(u));
  if(!(f.startsWith(dir)||u==='/claude.html')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)});
 s.listen(0,()=>res({s,url:`http://localhost:${s.address().port}/`}))})}

// the notice as the person sees it: only the visible text
const seen=p=>p.evaluate(()=>{const d=document.querySelector('#dsdlg');return d&&d.open?d.innerText:''});
const APP=['bleiben auf diesem Gerät','kein Konto','nie hochgeladen','GitHub','IP-Adresse','Export-Datei','Website-Daten','Application Support/Courtplan','Verein'];

async function open(p){
 await p.click('#status');await p.waitForTimeout(300);
 const b=await p.$('#io-ds');
 ok(!!b&&await b.isVisible()&&(await b.innerText()).trim()==='Datenschutz','„Datenschutz“ in the storage window');
 if(b){await b.click();await p.waitForTimeout(300)}
}

(async()=>{
 const {s,url}=await serve(),br=introSeen(await chromium.launch());
 try{
  // 1. the app on a computer
  {const ctx=await br.newContext({viewport:{width:1366,height:860},serviceWorkers:'block'}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.goto(url+'#tafel');await p.waitForTimeout(800);
   await open(p);
   const t=await seen(p);
   ok(!!t,'the notice opens');
   const miss=APP.filter(w=>!t.includes(w));
   ok(!miss.length,'it says where things are kept, what is sent and what GitHub sees '+JSON.stringify(miss));
   ok(!t.includes('Claude-Konto'),'no word about a Claude account in the app');
   const foot=await p.evaluate(()=>{const b=document.querySelector('#dsdlg [data-close-ds]').getBoundingClientRect(),mb=document.querySelector('#dsdlg .mb');
    return {b:Math.round(b.bottom),vh:innerHeight,scroll:mb.scrollHeight>mb.clientHeight?getComputedStyle(mb).overflowY:'fits'}});
   ok(foot.b<=foot.vh&&(foot.scroll==='fits'||foot.scroll==='auto'),'the footer stays in view, the text scrolls '+JSON.stringify(foot));
   const hy=await p.evaluate(()=>[...document.querySelectorAll('#dsdlg .nw')].map(e=>getComputedStyle(e).hyphens));
   ok(hy.length>=2&&hy.every(h=>h==='none'),'addresses and folders are not hyphenated '+JSON.stringify(hy));
   const lab=await p.evaluate(()=>{const d=document.querySelector('#dsdlg'),h=document.getElementById(d.getAttribute('aria-labelledby')||'');return h&&h.textContent});
   ok(lab==='Datenschutz','the window is named by its heading ('+lab+')');
   await p.keyboard.press('Escape');await p.waitForTimeout(300);
   const st=await p.evaluate(()=>[document.querySelector('#dsdlg').open,document.querySelector('#iodlg').open]);
   ok(!st[0]&&st[1],'Escape closes the notice, the storage window stays '+JSON.stringify(st));
   await p.click('#io-ds');await p.waitForTimeout(300);await p.click('#ds-x');await p.waitForTimeout(300);
   ok(!(await p.evaluate(()=>document.querySelector('#dsdlg').open)),'the close button closes it');
   ok(!errs.length,'no page errors '+errs.join(' | '));
   await ctx.close()}
  // 2. the app on a phone: the notice fits and scrolls, its close button can be reached
  {const ctx=await br.newContext({...devices['iPhone 13'],serviceWorkers:'block'}),p=await ctx.newPage();
   await p.goto(url+'#tafel');await p.waitForTimeout(800);
   await open(p);
   const g=await p.evaluate(()=>{const d=document.querySelector('#dsdlg'),r=d.getBoundingClientRect(),x=document.querySelector('#ds-x').getBoundingClientRect(),mb=d.querySelector('.mb');
    return {l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),vw:innerWidth,vh:innerHeight,x:x.top>=0&&x.bottom<=innerHeight,scroll:mb.scrollHeight>mb.clientHeight?getComputedStyle(mb).overflowY:'fits'}});
   ok(g.l>=0&&g.r<=g.vw&&g.t>=0&&g.b<=g.vh+1,'phone: the notice fits on the screen '+JSON.stringify(g));
   ok(g.x&&(g.scroll==='fits'||g.scroll==='auto'),'phone: close button visible, the text scrolls '+JSON.stringify(g));
   await ctx.close()}
  // 3. the Claude build: the entries are kept in the Claude account, nothing about GitHub Pages
  {const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
   await ctx.addInitScript(()=>{window.claude={use:async()=>null}});
   await p.goto(url+'claude.html#tafel');await p.waitForTimeout(800);
   await open(p);
   const t=await seen(p);
   ok(t.includes('Claude-Konto')&&t.includes('nie hochgeladen'),'claude: entries in the Claude account, videos stay on the device');
   ok(!t.includes('GitHub Pages')&&!t.includes('Application Support'),'claude: nothing about GitHub Pages or the Mac app');
   ok(!errs.length,'claude: no page errors '+errs.join(' | '));
   await ctx.close()}
 }catch(e){ok(false,'run: '+e.message.split('\n')[0])}
 await br.close();s.close();
 console.log(fails?`${fails} PRIVACY CHECKS FAILED`:'ALL PRIVACY CHECKS PASSED');process.exit(fails?1:0);
})();
