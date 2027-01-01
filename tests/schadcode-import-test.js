// node tests/schadcode-import-test.js – does HTML in an imported file ever run? (security concept, measure M3)
// A file with HTML and script in every text field is imported into dist/ and then opened in every view that shows
// text from it: import preview, library, entry, board, training plan, item picker, live mode and video list.
// The page runs with its Content-Security-Policy switched off, so this checks the escaping on its own: the policy
// is a second wall, not the first. Ends with ALL IMPORT CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),http=require('http'),fs=require('fs'),path=require('path');
const DIST=path.join(__dirname,'..','dist');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

// every payload leaves a mark if it runs (window.__x) or turns into an element (data-xss)
const X=k=>`"'><img src=x data-xss onerror="window.__x=(window.__x||[]).concat('${k}')"><svg data-xss onload="window.__x=(window.__x||[]).concat('${k}s')"></svg><b data-xss>${k}</b>`;
const dg={court:'half',frames:[{tokens:[{id:'o1',t:'o',n:X('tok'),x:40,y:40},{id:'b1',t:'b',x:44,y:36,holder:'o1'}],lines:[{id:'l1',k:'move',c:'o',from:'o1',pts:[[40,40],[90,60]],order:1}]},{tokens:[{id:'o1',t:'o',n:'2',x:90,y:60}],lines:[]}]};
const item={id:'xss1',kind:'play',title:X('title'),cat:X('cat'),level:X('level'),players:X('players'),minutes:10,desc:X('desc'),points:[X('point')],diagram:dg,updated:Date.now()};
const plan={id:'xp1',title:X('ptitle'),date:'2026-12-18',start:'18:00',team:X('team'),target:90,focus:X('focus'),notes:X('notes'),blocks:[{id:'b0',itemId:'xss1',title:X('btitle'),cat:X('bcat'),minutes:10,note:X('bnote')}],updated:Date.now()};
const video={id:'xv1',kind:'video',title:X('vtitle'),createdAt:1,updatedAt:Date.now(),court:'half',standard:'fiba',side:'rechts',scenes:[],lines:[],media:{name:X('vname'),size:1,duration:10,w:640,h:360}};
const system={id:'xy1',title:X('ytitle'),team:X('yteam'),level:X('ylevel'),notes:X('ynotes'),principles:[X('yprin')],roles:[{o:X('yro'),d:X('yrd')}],entries:[{id:X('yid'),side:'o',grp:'mann',itemId:'xss1',title:X('yet'),call:X('ycall'),note:X('ynote'),stat:1,trig:[{id:X('ytid'),w:X('yw'),t:X('yt'),ref:'i:'+X('yref')}]},{id:'y2',side:'o',grp:'mann',itemId:X('yitem'),title:X('ylost'),trig:[{id:'t2',w:X('yw2'),t:'',ref:'e:'+X('yid')}]}],trig:{o:[{id:'t3',w:X('yg'),t:X('ygt'),ref:''}],d:[]},active:1,updated:Date.now()};
const FILE=JSON.stringify({app:'courtplan',format:1,exported:new Date().toISOString(),items:[item],plans:[plan],videos:[video],systems:[system]});

const srv=http.createServer((q,r)=>{const f=path.join(DIST,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
 if(!f.startsWith(DIST)){r.writeHead(403);r.end();return}
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})});

srv.listen(0,'127.0.0.1',async()=>{
 const URL='http://127.0.0.1:'+srv.address().port+'/';
 const br=introSeen(await chromium.launch()),ctx=await br.newContext({viewport:{width:1280,height:900},bypassCSP:true,serviceWorkers:'block'}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 const go=async h=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(500)};
 // nothing ran, no element came from the file, and the view shows the payload as text
 // (the import preview shows only counts, and the board cuts a player's label to its first three characters)
 const check=async(name,sel,needle='onerror=')=>{
  const r=await p.evaluate(([sel,needle])=>{const el=sel&&document.querySelector(sel);
   return {ran:window.__x||[],made:document.querySelectorAll('[data-xss]').length,
    shown:!sel||!!(el&&el.getClientRects().length&&el.textContent.includes(needle))}},[sel,needle]);
  ok(!r.ran.length&&!r.made&&r.shown,`${name}: shown as text, nothing runs `+JSON.stringify(r));
 };
 try{
  await p.goto(URL+'#bibliothek');await p.waitForTimeout(1200);
  const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}),p.click('#lib-imp')]);
  await fc.setFiles({name:'boese.courtplan.json',mimeType:'application/json',buffer:Buffer.from(FILE)});await p.waitForTimeout(600);
  await check('import preview',null);
  await p.click('#io-ok');await p.waitForTimeout(800);
  await go('bibliothek');await check('library card','.card[data-open="xss1"]');
  await p.click('.card[data-open="xss1"]');await p.waitForTimeout(600);await check('entry','#dlg[open]');
  await p.click('#m-board');await p.waitForTimeout(700);
  await go('tafel');await check('board','#v-tafel',`"'>`);
  await go('training');await p.click('[data-plan="xp1"]');await p.waitForTimeout(600);await check('training plan','#tr');
  await p.click('#p-addlib');await p.waitForTimeout(500);await check('item picker','#pk-list');
  await p.click('#dlg [data-close]');await p.waitForTimeout(300);
  await p.evaluate(()=>startLive());await p.waitForTimeout(600);await check('live mode','#live');
  await p.click('#l-close');await p.waitForTimeout(400);
  await go('system');await check('playing system','#sy');
  for(const t of ['t','g']){await p.click(`#sy [data-tab=${t}]`);await check('playing system, part '+t,'#sy')}
  await p.click('#sy [data-tab=o]');await p.locator('#sy [data-edit]').first().click();await p.waitForTimeout(300);await check('system entry','#dlg[open]');
  await p.click('#dlg [data-close]');await p.waitForTimeout(300);await p.click('#sy-sheet');await p.waitForTimeout(300);await check('bench sheet','#sysheet');
  await go('video');await check('video list','#v-video');
 }catch(e){ok(false,'run: '+e.message.split('\n')[0])}
 ok(!errs.length,'no page errors '+errs.join(' | '));
 await br.close();srv.close();
 console.log(fails?`${fails} IMPORT CHECKS FAILED`:'ALL IMPORT CHECKS PASSED');process.exit(fails?1:0);
});
