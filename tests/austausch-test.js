// node tests/austausch-test.js – the exchange in the app (src/k4.js) against the practice server: sharing, looking, taking,
// reporting, hiding, offline, hostile content, double taps, the limits. Needs dist-konto/ (built here when missing).
// Ends with ALL EXCHANGE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),serve=require('./serve'),uebung=require('../server/uebung');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};const root=path.join(__dirname,'..'),NET='http://localhost:8787';
if(!fs.existsSync(root+'/dist-konto/index.html'))execFileSync('sh',['build.sh'],{cwd:root,env:{...process.env,KONTO_DATEI:'server/uebung.json'},stdio:'inherit'});
(async()=>{
 const srv=await serve(),U=await uebung({code:'123456'}),br=require('./intro-seen')(await chromium.launch()),errs=[];
 const open=async mail=>{const c=await br.newContext({serviceWorkers:'block'});await c.route(NET+'/**',r=>r.continue({url:r.request().url().replace(NET,U.url)}));await c.addInitScript(()=>localStorage.setItem('courtplan.konto.intro','1'));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));await p.goto(srv.url+'dist-konto/index.html#bibliothek');await p.waitForFunction(()=>window.courtplanUebung&&document.querySelector('#status').dataset.m==='device');
  if(mail)await p.evaluate(async m=>{await courtplanUebung.koCode(m);await courtplanUebung.koLogin(m,'123456')},mail);
  return {c,p,do:(f,...a)=>p.evaluate(([f,a])=>courtplanUebung[f](...a),[f,a]),items:()=>p.evaluate(()=>courtplanUebung.S.items)}};
 const ex=require('./uebungen')()[1],G=await open(''),A=await open('ada@verein.de'),B=await open('ben@verein.de');
 let r=await G.do('auListe',{});ok(!r.ok&&r.art==='ende'&&/Konto/.test(r.msg),'without an account: says that it needs one');
 r=await A.do('auTeilen',ex,'Coach Ada',true);ok(r.art==='abo'&&/Abo/.test(r.msg),'sharing without the subscription: says so');
 await A.do('aboMelden','uebung-jahr-1');
 r=await A.do('auTeilen',ex,'Coach Ada',false);ok(r.art==='regeln','the rules come first');r=await A.do('auTeilen',ex,'ada@verein.de',true);ok(r.art==='name'&&/E-Mail/.test(r.msg),'the e-mail address as a name is refused');
 r=await A.do('auPruefen',{...ex,diagram:{court:'half',frames:[{tokens:[],lines:[]}]}});ok(r.art==='leer','an empty board is not shared');r=await A.do('auPruefen',{id:'v',kind:'video',title:'V',vid:{src:'file'}});ok(r.art==='video','a video is not shared');
 const two=await A.p.evaluate(e=>Promise.all([courtplanUebung.auTeilen(e,'Coach Ada',true),courtplanUebung.auTeilen(e,'Coach Ada',true)]),{...ex,thumb:'data:x',note:'geheim'});ok(two[0].ok&&two[0].id===two[1].id&&U.K.d.length===1,'two taps, one drill');
 const sent=JSON.stringify(U.K.d);ok(!/ada@|geheim|data:x|thumb/.test(sent),'no address, picture or foreign field goes up');const id=two[0].id;
 r=await B.do('auListe',{});ok(r.ok&&!r.drills.length,'the first drill waits');r=await A.do('auMeine');ok(r.drills[0].stand==='neu'&&r.name==='Coach Ada','its coach sees that it waits');
 U.K.entscheiden(id,true);r=await B.do('auListe',{suche:'PASSEN test'});ok(r.drills.length===1&&r.drills[0].name==='Coach Ada'&&!r.drills[0].mein,'let through: found by another coach');
 r=await B.do('auAnsehen',id);ok(r.drill.it.diagram.frames.length===3&&(await B.items()).length===0,'looking takes nothing');
 const t=await B.p.evaluate(i=>Promise.all([courtplanUebung.auNehmen(i),courtplanUebung.auNehmen(i)]),id);let L=await B.items();ok(t[0].ok&&L.length===1&&L[0].von==='Coach Ada'&&L[0].id!==id&&L[0].diagram.frames.length===3,'taken once, as an own entry with the name of its coach');
 r=await B.do('auPruefen',L[0]);ok(r.art==='fremd'&&/Coach Ada/.test(r.msg),'what another coach drew cannot be shared as an own one');
 await B.p.click('#lib-grid .card');await B.p.click('#m-board');await B.p.waitForTimeout(200);await B.p.keyboard.press('Control+s');await B.p.fill('#f-title','Umbenannt');await B.p.click('#f-save');await B.p.waitForTimeout(200);L=await B.items();ok(L.length===1&&L[0].title==='Umbenannt'&&L[0].von==='Coach Ada','… not after changing it either');
 await B.p.evaluate(()=>{for(let i=0;i<9;i++)courtplanUebung.put('items',{...courtplanUebung.S.items[0],id:'n'+i})});r=await B.do('auNehmen',id);ok(r.art==='voll'&&(await B.items()).length===10,'the eleventh entry of the free version is stopped');
 // hostile content straight into the store of the server
 U.K.d.push({...U.K.d[0],id:'boes',quelle:'b',am:Date.now()+9,daten:{kind:'drill',title:'<img src=x onerror="window.xss=1">',cat:'"><script>',level:{},players:[],minutes:'x',desc:5,points:[{a:1}],diagram:{court:'zz',frames:[{tokens:[{id:'"><b>',t:'o',n:'<i>',x:'a',y:1e9}],lines:[{k:'nope',pts:'x'}]},null]}}},{...U.K.d[0],id:'leer',quelle:'c',daten:{}},{...U.K.d[0],id:'kaputt',quelle:'d',daten:{kind:'drill',title:'x',diagram:null}});
 r=await A.do('auListe',{});ok(r.ok&&r.drills.every(d=>typeof d.it.title==='string')&&!r.drills.some(d=>d.id==='leer')&&(await A.do('auAnsehen','kaputt')).art==='weg','broken drills drop out, the list still comes');
 const C=await open('cem@verein.de');r=await C.do('auNehmen','boes');await C.p.waitForTimeout(300);ok(!await C.p.evaluate(()=>window.xss)&&!await C.p.evaluate(()=>document.querySelector('img[src=x]')),'hostile content stays text');
 r=await B.do('auMelden',id,'kopiert','Seite 12');ok(r.ok&&U.K.m.length===1,'a report arrives');r=await A.do('auMelden',id,'kopiert','');ok(!r.ok,'not for the own one');
 r=await B.do('auAusblenden',id);ok(r.ok&&!(await B.do('auListe',{})).drills.length,'the coach is hidden');await B.do('auAlle');ok((await B.do('auListe',{})).drills.length>0,'… and shown again');
 await B.c.setOffline(true);U.X.weg=true;r=await B.do('auListe',{});ok(r.art==='netz'&&/Verbindung/.test(r.msg),'offline: says so');U.X.weg=false;await B.c.setOffline(false);
 r=await A.do('auZurueck',id);ok(r.ok&&(await B.do('auAnsehen',id)).art==='weg'&&(await B.items()).some(i=>i.von==='Coach Ada'),'taken back: gone from the exchange, copies stay with the others');
 await A.do('koDelete',true);ok(!U.K.d.some(d=>d.quelle===ex.id),'account deleted: nothing of it is left');
 ok(!errs.length,'no errors '+errs.slice(0,3).join(' | '));await br.close();srv.close();U.close();console.log(fails?fails+' EXCHANGE CHECKS FAILED':'ALL EXCHANGE CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
