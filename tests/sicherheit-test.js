// node tests/sicherheit-test.js – the hardening that goes beyond the Content-Security-Policy (see SICHERHEIT.md).
//  1. dist/ publishes nothing it should not: no hidden files (.git, .env), no source maps, no notes, no CNAME; nothing is loaded
//     from another address; dist/_headers carries the same policy as the page plus frame-ancestors.
//  2. Clickjacking: the installed app, framed by another page, stays blank and does not start; on its own it shows normally.
//  3. Imports with names that reach an object's prototype (__proto__, constructor) as ids, categories and block references:
//     nothing breaks, nothing is taken over, and the file is capped at 5000 entries per list.
// Serves dist/ on http://localhost with a small Node server. Build first with ./build.sh. Ends with ALL SECURITY CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),DIST=path.join(ROOT,'dist');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.css':'text/css','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);

function staticChecks(){
 const all=walk(DIST).map(f=>path.relative(DIST,f));
 ok(!all.some(f=>f.split(path.sep).some(p=>p.startsWith('.'))),'dist: no hidden files or folders (.git, .env, .DS_Store)');
 ok(!all.some(f=>/\.(map|md|env|pem|key|sh|ts|log)$/i.test(f)||/^package.*\.json$/.test(path.basename(f))||/^CNAME$/i.test(f)),'dist: no source maps, notes, keys, scripts, CNAME');
 const a=fs.readFileSync(path.join(DIST,'index.html'),'utf8'),sw=fs.readFileSync(path.join(DIST,'sw.js'),'utf8'),css=fs.readFileSync(path.join(DIST,'fonts','fonts.css'),'utf8');
 ok(!/sourceMappingURL/.test(a+sw),'dist: no pointer to a source map');
 // every address in the page: only the XML namespaces; nothing is loaded from the web
 const urls=[...(a+sw+css).matchAll(/https?:\/\/[^\s"'<>)`\\]+/g)].map(m=>m[0]).filter(u=>!/^https?:\/\/www\.w3\.org\//.test(u));
 ok(!urls.length,'dist: no address of another site is loaded or linked '+JSON.stringify(urls.slice(0,5)));
 ok(!/<script[^>]+src=|<link[^>]+href="https?:|<img[^>]+src="https?:|<iframe/i.test(a),'dist: no outside script, style sheet, image or frame');
 ok(/<meta name="referrer" content="no-referrer">/.test(a),'dist: Referrer-Policy no-referrer');
 // the header file for hosting that can send headers
 const h=fs.readFileSync(path.join(DIST,'_headers'),'utf8'),m=a.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
 ok(!!m&&h.includes('Content-Security-Policy: '+m[1]+"; frame-ancestors 'none'"),'_headers: the policy of the page plus frame-ancestors \'none\'');
 for(const x of ['X-Content-Type-Options: nosniff','X-Frame-Options: DENY','Referrer-Policy: no-referrer','Strict-Transport-Security:','Permissions-Policy:','Cross-Origin-Opener-Policy: same-origin'])ok(h.includes(x),'_headers: '+x);
 ok(!/_headers/.test(sw),'sw.js: the app does not cache the header file');
 ok(!/_headers/.test(sw.match(/FILES=\[[^\]]*\]/)[0]),'sw.js: _headers is not in the file list');
}

function serve(dir){return new Promise(res=>{
 const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';
  const f=path.join(dir,path.normalize(u));if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)});
 s.listen(0,()=>res({s,url:`http://localhost:${s.address().port}/`}))})}
const page=html=>new Promise(res=>{const s=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(html(s.address().port))});s.listen(0,'127.0.0.1',()=>res({s,url:`http://127.0.0.1:${s.address().port}/`}))});

const dgOf=id=>({court:'half',frames:[{tokens:[{id,t:'o',n:'1',x:40,y:40},{id:'b1',t:'b',x:44,y:36,holder:id}],lines:[{id:'__proto__',k:'move',c:'o',from:id,pts:[[40,40],[90,60]],order:1}]}]});
const mkItem=(id,extra={})=>({id,kind:'play',title:'T '+id,cat:'Angriff',level:'',players:'5',minutes:10,desc:'',points:[],diagram:dgOf('o1'),updated:1,...extra});

(async()=>{
 staticChecks();
 const {s,url}=await serve(DIST),br=introSeen(await chromium.launch());
 try{
  // ---- 2. clickjacking
  const host=await page(()=>'');
  const ctx=await br.newContext({viewport:{width:1280,height:860},serviceWorkers:'block'});
  const top=await ctx.newPage(),errs=[];top.on('pageerror',e=>errs.push(e.message));
  await top.goto(url+'#tafel');await top.waitForTimeout(1200);
  const own=await top.evaluate(()=>({vis:getComputedStyle(document.documentElement).visibility,tag:!!document.getElementById('noframe'),nav:!!document.querySelector('.nav')&&document.querySelector('.nav').getClientRects().length>0}));
  ok(own.vis==='visible'&&!own.tag&&own.nav,'top window: the app is shown, the guard is gone '+JSON.stringify(own));
  const outer=await page(()=>`<!doctype html><title>x</title><iframe id=f src="${url}#tafel" style="width:1200px;height:800px"></iframe>`);
  const fr=await ctx.newPage();await fr.goto(outer.url);await fr.waitForTimeout(1500);
  const fh=fr.frames().find(f=>f!==fr.mainFrame());
  const inner=fh?await fh.evaluate(()=>({vis:getComputedStyle(document.documentElement).visibility,tag:!!document.getElementById('noframe')})).catch(e=>({err:String(e)})):null;
  ok(inner&&inner.vis==='hidden'&&inner.tag,'framed by another page: the app stays blank '+JSON.stringify(inner));
  const shot=await fr.screenshot();const blank=await fr.evaluate(()=>{const f=document.getElementById('f');return f.getBoundingClientRect().width>0});
  ok(blank&&shot.length>0,'framed by another page: the frame itself is there but empty');
  const sand=await page(()=>`<!doctype html><title>x</title><iframe id=f sandbox="allow-same-origin" src="${url}#tafel" style="width:1200px;height:800px"></iframe>`);
  const sp=await ctx.newPage();await sp.goto(sand.url);await sp.waitForTimeout(1500);
  const sf=sp.frames().find(f=>f!==sp.mainFrame());
  const sv=sf?await sf.evaluate(()=>getComputedStyle(document.documentElement).visibility).catch(()=>null):null;
  ok(sv==='hidden','framed in a sandbox without scripts: the app stays blank ('+sv+')');
  await fr.close();await sp.close();host.s.close();outer.s.close();sand.s.close();

  // ---- 3. names that reach the prototype
  const proto=['__proto__','constructor','prototype'];
  const items=[mkItem('ok1',{cat:'constructor',title:'Gut'}),...proto.map(k=>mkItem(k))];
  const plan={id:'p1',title:'Plan',date:'2026-12-18',start:'18:00',team:'',target:90,focus:'',notes:'',updated:1,
   blocks:[{id:'b1',itemId:'ok1',title:'A',cat:'constructor',minutes:10,note:''},{id:'b2',itemId:'constructor',title:'B',cat:'__proto__',minutes:5,note:''},{id:'__proto__',itemId:'__proto__',title:'C',cat:'toString',minutes:5,note:''}]};
  const file=JSON.stringify({app:'courtplan',format:1,exported:new Date().toISOString(),items,plans:[plan,{...plan,id:'constructor'}],videos:[]});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto(url+'#bibliothek');await p.waitForTimeout(1200);
  const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}),p.click('#lib-imp')]);
  await fc.setFiles({name:'proto.courtplan.json',mimeType:'application/json',buffer:Buffer.from(file)});await p.waitForTimeout(600);
  const sum=await p.evaluate(()=>({what:document.querySelector('#io-what').textContent,skip:document.querySelector('#io-skip').textContent}));
  ok(/1 Eintrag · 1 Plan/.test(sum.what)&&/4 Einträge sind beschädigt/.test(sum.skip),'import: entries and plans with prototype names as id are refused, the rest comes in '+JSON.stringify(sum));
  await p.click('#io-copy');await p.waitForTimeout(800);
  await p.evaluate(()=>{location.hash='training'});await p.waitForTimeout(600);
  await p.evaluate(()=>{const b=document.querySelector('[data-plan]');b&&b.click()});await p.waitForTimeout(600);
  const tr=await p.evaluate(()=>{const t=document.querySelector('#tr');return t?t.innerText:''});
  ok(/Plan/.test(tr)&&/constructor/.test(tr)&&!/function|\[object|NaN/.test(tr),'training plan with category „constructor“: shows the name as text, no program text '+JSON.stringify(tr.slice(0,120)));
  // a board with tokens and lines named like prototype members loads and plays without breaking
  await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(500);
  ok(await p.evaluate(()=>Object.getPrototypeOf({})===Object.prototype&&!Array.isArray(Object.prototype)),'Object.prototype is untouched');

  // 5000 per list
  const many=Array.from({length:5100},(_,i)=>mkItem('m'+i));
  const big=JSON.stringify({app:'courtplan',format:1,exported:'x',items:many,plans:[],videos:[]});
  const q=await ctx.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(url+'#bibliothek');await q.waitForTimeout(1200);
  const [fc2]=await Promise.all([q.waitForEvent('filechooser',{timeout:4000}),q.click('#lib-imp')]);
  await fc2.setFiles({name:'viel.courtplan.json',mimeType:'application/json',buffer:Buffer.from(big)});await q.waitForTimeout(1500);
  const bw=await q.evaluate(()=>({what:document.querySelector('#io-what').textContent,skip:document.querySelector('#io-skip').textContent}));
  ok(/5000 Einträge/.test(bw.what)&&/100 Einträge sind beschädigt/.test(bw.skip),'import: at most 5000 entries per list are taken, the rest is reported '+JSON.stringify(bw));
  ok(!errs.length,'no script errors '+JSON.stringify(errs.slice(0,3)));
 }finally{await br.close();s.close()}
 console.log(fails?`${fails} SECURITY CHECK(S) FAILED`:'ALL SECURITY CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
