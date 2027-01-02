// node tests/konto-test.js – account, subscription and syncing (src/k1.js, src/k2.js) in the app with an account (dist-konto/)
// against the practice server (server/uebung.js): signing in, taking over what is there, two devices that change, delete and lose
// their connection, a second account, the end of the subscription, signing out and deleting. And the app of today (dist/) asks
// no server at all. Builds dist-konto/ itself when it is missing. Ends with ALL ACCOUNT CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),serve=require('./serve'),introSeen=require('./intro-seen'),uebung=require('../server/uebung');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const root=path.join(__dirname,'..'),DAY=864e5,NET='http://localhost:8787';
if(!fs.existsSync(root+'/dist-konto/index.html'))execFileSync('sh',['build.sh'],{cwd:root,env:{...process.env,KONTO_DATEI:'server/uebung.json'},stdio:'inherit'});
(async()=>{
 const srv=await serve(),U=await uebung({code:'123456'}),br=introSeen(await chromium.launch()),errs=[];
 const device=async(o={})=>{const c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.route(NET+'/**',r=>r.continue({url:r.request().url().replace(NET,U.url)}));
  if(o.data)await c.addInitScript(d=>{if(!localStorage.getItem('courtplan.data.v1'))localStorage.setItem('courtplan.data.v1',JSON.stringify(d))},o.data);
  if(o.init)await c.addInitScript(o.init);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));const load=async()=>{await p.goto(srv.url+'dist-konto/index.html#bibliothek');await p.waitForFunction(()=>window.courtplanUebung&&document.querySelector('#status').dataset.m==='device');await p.waitForTimeout(250)};await load();
  const D={c,p,load,ev:(f,a)=>p.evaluate(f,a),
   login:async m=>{const a=await p.evaluate(m=>courtplanUebung.koCode(m),m),b=await p.evaluate(m=>courtplanUebung.koLogin(m,'123 456'),m);await D.sync();return a+b},
   sync:()=>p.evaluate(async()=>{const X=courtplanUebung;for(let i=0;i<5;i++){await X.abSync();if(X.AB.st!=='laeuft')break}return X.AB.st}),
   add:(id,t,x={})=>p.evaluate(([id,t,x])=>courtplanUebung.put('items',{id,kind:'drill',title:t,cat:'Passen',level:'U12',players:'6',minutes:10,desc:'',points:['a'],updated:Date.now(),diagram:{court:'half',frames:[{tokens:[],lines:[]}]},...x}),[id,t,x]),
   del:id=>p.evaluate(id=>courtplanUebung.drop('items',id),id),
   titles:()=>p.evaluate(()=>courtplanUebung.S.items.map(i=>i.title).sort().join('|')),
   stored:()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('courtplan');q.onsuccess=()=>{const d=q.result,g=d.transaction('items').objectStore('items').getAll();g.onsuccess=()=>{r(g.result.map(i=>i.title).sort().join('|'));d.close()}}})),
   off:b=>c.setOffline(b)};return D};
 const uid=m=>U.users.get(m).id,abo=(m,st='aktiv',d=DAY,plan='jahr')=>U.K.abo(uid(m),plan,st,Date.now()+d,false,'h-'+m),srvT=m=>U.K.pull(uid(m),0,500).eintraege.filter(e=>e.col==='items'&&!e.del).map(e=>e.data.title).sort().join('|');
 const settle=async()=>{for(let i=0;i<3;i++){await A.sync();await B.sync()}};
 const ex=(id,t)=>({id,kind:'drill',title:t,cat:'Passen',level:'U12',players:'6',minutes:10,desc:'',points:['a'],updated:5,diagram:{court:'half',frames:[{tokens:[],lines:[]}]}});
 // signing in
 const A=await device({data:{items:[ex('alt1','Alt 1'),ex('alt2','Alt 2')],plans:[{id:'pl',title:'Plan',date:'2027-01-02',start:'18:00',team:'',target:90,focus:'',notes:'',blocks:[],updated:7}],videos:[],systems:[]}});
 ok(Object.keys(U.X.zaehler).length===0,'without an account the app asks nothing');
 ok(await A.ev(()=>courtplanUebung.koCode('keine-adresse'))==='mail','a mistyped address is noticed');
 await A.ev(()=>courtplanUebung.koCode('a@x.de'));ok(await A.ev(()=>courtplanUebung.koLogin('a@x.de','000000'))==='code'&&await A.ev(()=>courtplanUebung.KO.s===null),'a wrong code does not sign in');
 ok(await A.login('a@x.de')==='','e-mail and code sign in');
 ok(await A.ev(()=>courtplanUebung.AB.st)==='pause'&&srvT('a@x.de')===''&&await A.ev(()=>courtplanUebung.abOffen())>=3,'without a subscription nothing goes up, it is noted');
 ok(await A.ev(()=>[courtplanUebung.aboZahl(),courtplanUebung.aboFrei(7),courtplanUebung.aboFrei(8)].join())==='3,true,false','ten own entries are free, the eleventh is not');
 ok(await A.ev(()=>courtplanUebung.aboMelden('uebung-probe-1'))===''&&await A.ev(()=>courtplanUebung.aboAktiv()&&courtplanUebung.KO.s.abo.probe&&courtplanUebung.aboFrei(500)),'the trial unlocks at once');await A.sync();
 ok(srvT('a@x.de')==='Alt 1|Alt 2'&&await A.ev(()=>courtplanUebung.AB.st==='ok'&&courtplanUebung.abOffen()===0),'what was there before comes into the account');
 ok(await A.ev(()=>courtplanUebung.aboMelden('erfunden-123'))==='kein_kauf','an invented purchase is refused');
 // a second device
 const B=await device({data:{items:[ex('tab','Vom Tablet')],plans:[],videos:[],systems:[]}});await B.login(' A@x.de ');await settle();
 ok(await B.titles()==='Alt 1|Alt 2|Vom Tablet'&&await A.titles()==='Alt 1|Alt 2|Vom Tablet'&&await B.ev(()=>courtplanUebung.S.plans.length)===1,'both devices have everything');
 ok(await B.stored()==='Alt 1|Alt 2|Vom Tablet'&&/Vom Tablet/.test(await A.p.textContent('#v-bibliothek')),'… stored on the device and shown in the library');
 const n=U.K.konto(uid('a@x.de')).stand;await settle();ok(U.K.konto(uid('a@x.de')).stand===n,'syncing again changes nothing');
 await A.add('neu','Neu');await A.p.waitForTimeout(3600);ok(/Neu/.test(srvT('a@x.de')),'a change goes up by itself');
 // offline and at the same time
 await A.off(true);await B.off(true);await A.add('alt1','Alt 1 vom Handy');await B.p.waitForTimeout(30);await B.add('alt1','Alt 1 vom Tablet');
 ok(await A.sync()==='wartet'&&await A.titles().then(t=>/vom Handy/.test(t)),'offline: the change is there and waits');
 await A.load();ok(/vom Handy/.test(await A.titles())&&await A.ev(()=>courtplanUebung.abOffen())===1,'… also after closing and opening without the server');
 await A.off(false);await B.off(false);await settle();
 let t=await A.titles();ok(t===await B.titles()&&/Alt 1 vom Tablet\|/.test(t)&&/Alt 1 vom Handy \(Kopie\)/.test(t)&&t.split('|').length===5,'changed on both: the newer wins, the other stays as a copy ('+t+')');
 await A.off(true);await A.add('alt2','Alt 2 neuer');await B.del('alt2');await B.sync();await A.off(false);await settle();ok(/Alt 2 neuer/.test(await B.titles())&&await A.titles()===await B.titles(),'deleted there, changed here: the change survives');
 await B.off(true);await B.del('alt2');await A.add('alt2','Alt 2 wieder');await A.sync();await B.off(false);await settle();ok(/Alt 2 wieder/.test(await B.titles())&&await A.titles()===await B.titles(),'… and the other way round');
 await A.del('alt2');await settle();ok(!/Alt 2/.test(await B.titles())&&!/Alt 2/.test(await B.stored()),'deleting applies on the other device');
 await A.add('gleich','Gleich',{updated:1});await B.add('gleich','Gleich',{updated:2});await settle();ok((await A.titles()).split('|').filter(x=>/Gleich/.test(x)).length===1,'the same change on both makes no copy');
 // the answer gets lost on the way
 U.X.verlieren=1;await A.add('verl','Verloren');await A.sync();await settle();ok((await B.titles()).split('|').filter(x=>/Verloren/.test(x)).length===1&&await A.ev(()=>courtplanUebung.abOffen())===0,'the answer got lost: sent once more, no double entry');
 // view settings
 await A.ev(()=>courtplanUebung.hudSet(h=>{h.tools.labels=!h.tools.labels}));await A.p.waitForTimeout(1000);await settle();ok(await B.ev(()=>courtplanUebung.HUD().tools.labels)===await A.ev(()=>courtplanUebung.HUD().tools.labels)&&await B.ev(()=>courtplanUebung.HUD().at)===await A.ev(()=>courtplanUebung.HUD().at),'the settings go along');
 // plans, systems and video drawings, many entries, and edits while it runs
 await A.ev(()=>{const X=courtplanUebung;X.put('videos',{id:'v1',kind:'video',title:'Video',createdAt:1,updatedAt:2,court:'half',standard:'fiba',side:'rechts',media:{name:'a.mp4',size:5,duration:3,lastModified:1,w:10,h:10,fp:'f'},calib:{lens:'normal',k1:0,mode:'static',keys:[]},scenes:[],style:{w:'M'}});for(let i=0;i<230;i++)X.put('plans',{id:'m'+i,title:'M'+i,date:'2027-01-02',start:'18:00',team:'',target:90,focus:'',notes:'',blocks:[],updated:i+1})});
 const run=A.sync();await A.add('mitten','Mittendrin');await run;await settle();ok(await B.ev(()=>courtplanUebung.S.plans.length+','+courtplanUebung.S.videos.length)==='231,1'&&/Mittendrin/.test(await B.titles()),'230 plans, a video drawing and a change in between arrive '+await B.ev(()=>courtplanUebung.S.plans.length+','+courtplanUebung.S.videos.length));
 // the server is away, slow tickets, damaged data
 U.X.weg=true;await A.add('aus','Server weg');ok(await A.sync()==='wartet','server unreachable: waits');U.X.weg=false;await settle();ok(/Server weg/.test(await B.titles()),'… and catches up');
 for(const a of U.acc.values())a.bis=0;await A.add('abgel','Ticket alt');ok(await A.sync()==='ok'&&/Ticket alt/.test(srvT('a@x.de')),'an expired ticket is renewed without asking');
 U.K.konto(uid('a@x.de')).e.set('items/kaputt',{col:'items',id:'kaputt',rev:++U.K.konto(uid('a@x.de')).stand,at:1,del:false,data:{id:'kaputt',title:'<img src=x onerror=alert(1)>',diagram:5}});await A.add('danach','Danach');await settle();
 ok(!/onerror/.test(await B.titles())&&/Danach/.test(await B.titles())&&await B.ev(()=>courtplanUebung.AB.st)==='ok','damaged data from the server is left out, the rest goes on');
 // another account
 const C=await device();await C.login('c@x.de');ok(await C.titles()===''&&srvT('c@x.de')==='','another account sees nothing');
 // the end of the subscription
 abo('a@x.de','abgelaufen',-DAY);U.K.a.get(uid('a@x.de')).status='abgelaufen';U.K.a.get(uid('a@x.de')).bis=Date.now()-DAY;
 await A.ev(()=>courtplanUebung.koStand());await A.add('nach','Nach dem Ende');ok(await A.sync()==='pause'&&!/Nach dem Ende/.test(srvT('a@x.de'))&&/Nach dem Ende/.test(await A.titles())&&/Danach/.test(await A.titles()),'subscription over: everything stays, syncing pauses');
 ok(await A.ev(()=>courtplanUebung.aboFrei())===false,'… and new entries over the limit too');
 await A.ev(()=>courtplanUebung.aboMelden('uebung-monat-2'));await settle();ok(/Nach dem Ende/.test(srvT('a@x.de'))&&await A.ev(()=>courtplanUebung.KO.s.abo.plan)==='monat','bought again: it catches up');
 abo('a@x.de','gekuendigt',DAY,'monat');
 // signing out
 const all=await B.titles();await B.ev(()=>courtplanUebung.koLogout(true));await B.load();ok(await B.titles()===all&&await B.ev(()=>courtplanUebung.KO.s===null&&courtplanUebung.AB.st==='aus'),'signed out, the entries stay on the device');
 const q=JSON.stringify(U.X.zaehler);await B.add('x1','Nur hier');await B.p.waitForTimeout(3000);ok(JSON.stringify(U.X.zaehler)===q,'… and nothing is sent any more');
 ok(await A.sync()==='ok','the other device stays signed in');
 await B.login('a@x.de');await settle();ok(/Nur hier/.test(await A.titles())&&!/Kopie\) \(Kopie|Danach \(Kopie/.test(await A.titles()),'signed in again: new entries come along, no copies');
 await B.ev(()=>courtplanUebung.koLogout(false));await B.load();ok(await B.titles()===''&&await B.stored()===''&&!!srvT('a@x.de'),'signed out and cleared: the device is empty, the account is not');
 // deleting the account
 await B.login('a@x.de');const before=await B.titles(),id=uid('a@x.de');ok(await A.ev(()=>courtplanUebung.koDelete(true))===''&&!U.users.has('a@x.de')&&!U.K.k.has(id)&&await A.titles()===before&&await A.ev(()=>courtplanUebung.KO.s===null),'deleted: gone on the server, kept on this device when wished');
 ok(await B.sync()==='anmelden'&&await B.titles()===before,'the other device notices it and keeps its entries');
 // buying through the Android app
 const N=await device({init:()=>{window.__k=[];window.__stand='gekauft';window.Capacitor={isNativePlatform:()=>true,nativePromise:async(p,m,o)=>{if(p!=='Abo')return {};__k.push([m,o]);return m==='preise'?{plaene:[{plan:'jahr',preis:'119,99 €',probe:14},{plan:'x'}]}:m==='kaufen'?{stand:__stand,token:'uebung-jahr-9'}:{token:['uebung-jahr-9']}}}}});
 await N.login('n@x.de');ok(await N.ev(async()=>(await courtplanUebung.aboPreise()).length)===1,'prices come from Google Play');
 await N.ev(()=>{__stand='zu'});ok(await N.ev(()=>courtplanUebung.aboKaufen('jahr'))==='zu'&&!await N.ev(()=>courtplanUebung.aboAktiv()),'purchase closed: nothing is unlocked');
 await N.ev(()=>{__stand='offen'});ok(await N.ev(()=>courtplanUebung.aboKaufen('jahr'))==='offen'&&!await N.ev(()=>courtplanUebung.aboAktiv()),'payment still open: not yet');
 await N.ev(()=>{__stand='fehler'});ok(await N.ev(()=>courtplanUebung.aboKaufen('jahr'))==='server','payment failed: says so');
 await N.ev(()=>{__stand='gekauft'});ok(await N.ev(()=>courtplanUebung.aboKaufen('jahr'))===''&&await N.ev(()=>courtplanUebung.aboAktiv()&&!__k.some(x=>JSON.stringify(x).includes(courtplanUebung.KO.s.uid)||JSON.stringify(x).includes('@'))),'bought: unlocked; Google gets neither the e-mail nor the account number');
 const M=await device({init:()=>{window.Capacitor={isNativePlatform:()=>true,nativePromise:async(p,m)=>p==='Abo'&&m==='kaeufe'?{token:['uebung-jahr-9']}:{}}}});await M.login('m@x.de');ok(await M.ev(()=>courtplanUebung.aboHolen())==='vergeben'&&!await M.ev(()=>courtplanUebung.aboAktiv()),'a purchase belongs to one account only');
 // the app of today
 const c=await br.newContext(),p=await c.newPage(),out=[];p.on('request',r=>{if(!r.url().startsWith(srv.url)&&!/^(data|blob)/.test(r.url()))out.push(r.url())});await p.goto(srv.url+'dist/index.html#bibliothek');await p.waitForTimeout(1500);
 ok(!out.length&&await p.evaluate(()=>window.courtplanUebung===undefined&&localStorage.getItem('courtplan.konto')===null),'the app of today has no account and asks nobody '+out.join());
 ok(!errs.length,'no errors '+errs.slice(0,3).join(' | '));
 await br.close();srv.close();U.close();console.log(fails?fails+' ACCOUNT CHECKS FAILED':'ALL ACCOUNT CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
