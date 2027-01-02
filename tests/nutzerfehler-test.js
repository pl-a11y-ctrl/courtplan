// node tests/nutzerfehler-test.js – slips that really happen around the account: mistyped and oddly pasted addresses and codes,
// tapping twice, the wrong account on a device, closing in the middle, two windows, a wrong clock, a tap too many on delete.
// Needs dist-konto/ (built here when missing). Ends with ALL USER SLIP CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),serve=require('./serve'),introSeen=require('./intro-seen'),uebung=require('../server/uebung');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const root=path.join(__dirname,'..'),NET='http://localhost:8787';
if(!fs.existsSync(root+'/dist-konto/index.html'))execFileSync('sh',['build.sh'],{cwd:root,env:{...process.env,KONTO_DATEI:'server/uebung.json'},stdio:'inherit'});
(async()=>{
 const srv=await serve(),U=await uebung({code:'123456'}),br=introSeen(await chromium.launch()),errs=[];
 const ctx=async init=>{const c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.route(NET+'/**',r=>r.continue({url:r.request().url().replace(NET,U.url)}));if(init)await c.addInitScript(init);return c};
 const tab=async c=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));await p.goto(srv.url+'dist-konto/index.html#bibliothek');await p.waitForFunction(()=>window.courtplanUebung&&document.querySelector('#status').dataset.m==='device');await p.waitForTimeout(200);return p};
 const X=(p,f,...a)=>p.evaluate(([f,a])=>courtplanUebung[f](...a),[f,a]),st=p=>p.evaluate(()=>courtplanUebung.AB.st);
 const sync=async p=>{for(let i=0;i<5;i++){await X(p,'abSync');if(await st(p)!=='laeuft')break}return st(p)};
 const login=async(p,m,c='123456')=>{await X(p,'koCode',m);return X(p,'koLogin',m,c)};
 const add=(p,id,t)=>p.evaluate(([id,t])=>courtplanUebung.put('items',{id,kind:'drill',title:t,cat:'Passen',level:'U12',players:'6',minutes:10,desc:'',points:['a'],updated:Date.now(),diagram:{court:'half',frames:[{tokens:[],lines:[]}]}}),[id,t]);
 const titles=p=>p.evaluate(()=>courtplanUebung.S.items.map(i=>i.title).sort().join('|'));
 const up=m=>U.users.has(m)?U.K.pull(U.users.get(m).id,0,500).eintraege.filter(e=>e.col==='items'&&!e.del).map(e=>e.data.title).sort().join('|'):'-';
 const c=await ctx(),p=await tab(c);
 // the address
 const same=['Trainer@Verein.DE','  trainer@verein.de  ','trainer @verein.de','trainer@verein.de.','trainer@verein.de,','mailto:trainer@verein.de','Max Muster <Trainer@Verein.de>','trainer@verein.de\n','trainer\u200b@verein.de','ｔrainer@verein.de'];
 let bad=[];for(const m of same)if(await X(p,'koMail',m)!=='trainer@verein.de'||await X(p,'koCode',m)!=='')bad.push(m);ok(!bad.length,`${same.length} ways to write one address are the same address `+bad.join(' / '));
 bad=[];for(const m of ['','   ','trainer','trainer.verein.de','trainer@','@verein.de','trainer@verein','trainer@verein,de','trainer@@verein.de','trainer@verein..de','.trainer@verein.de','träiner@verein.de','trainer@verein.d','a@b.de, c@d.de','trainer@-verein.de','x'.repeat(260)+'@verein.de'])if(await X(p,'koCode',m)!=='mail')bad.push(m);ok(!bad.length,'addresses that cannot work are noticed before anything is sent '+bad.join(' / '));
 const tip={'a@gmial.com':'a@gmail.com','a@gmail.con':'a@gmail.com','a@gmai.com':'a@gmail.com','a@gmail,com':'a@gmail.com','A@Gmail.co':'a@gmail.com','a@@web.de':'a@web.de','a@wbe.de':'a@web.de','a@gmx,de':'a@gmx.de','a@gmxde':'a@gmx.de','a@t-onlin.de':'a@t-online.de','a@outlok.de':'a@outlook.de','a@hotnail.com':'a@hotmail.com','a@gmail.com':'','a@gmx.de':'','a@gmx.at':'','a@gmx.net':'','a@weg.de':'','a@max.de':'','a@verein.de':'','a@ymail.com':'','unsinn':''};
 bad=[];for(const [m,t] of Object.entries(tip)){const r=await X(p,'koTipp',m);if(r!==t)bad.push(m+' → '+r)}ok(!bad.length,'„Meintest du …?“ for likely slips, and not for right addresses '+bad.join(' / '));
 // the code
 for(const [k,m] of [['123 456','with a blank'],['123-456','with a dash'],[' 123456\n','with blanks around'],['Dein Code für Courtplan:\n123456\nEr gilt 10 Minuten.','the whole mail pasted'],['１２３４５６','in wide digits']])ok(await X(p,'koZiffern',k)==='123456','code '+m);
 ok(await X(p,'koZiffern','12O4l6')==='120416','code with the letters O and l');
 bad=[];for(const k of ['','12345','1234567','abcdef','12345x','0176 1234567'])if(await X(p,'koZiffern',k)!=='')bad.push(k);ok(!bad.length,'too short, too long, a phone number: no code '+bad);
 const z=()=>U.X.zaehler['/auth/v1/verify']||0,z0=z();await X(p,'koLogin','trainer@verein.de','12345');ok(z()===z0,'half a code is not sent, no attempt is lost');
 await X(p,'koCode','trainer@verein.de');ok(await X(p,'koLogin','trainer@verein.de','654321')==='code'&&await X(p,'koLogin','trainer@verein.de','123456')==='','mistyped once: the same code still works');
 ok(await p.evaluate(()=>courtplanUebung.KO.s.email)==='trainer@verein.de'&&U.users.size===1,'all spellings lead to one account');
 const q=await tab(await ctx());await X(q,'koCode','falsch@verein.de');ok(await X(q,'koLogin','trainer@verein.de','123456')==='code','the code of one address does not open another');
 await X(q,'koCode','oft@verein.de');for(let i=0;i<6;i++)await X(q,'koLogin','oft@verein.de','00000'+i);ok(await X(q,'koLogin','oft@verein.de','123456')==='code','guessing ends after a few attempts');
 ok(await login(q,'oft@verein.de')==='','… a new code helps');await X(q,'koLogout',false);
 // twice
 await X(q,'koCode','doppelt@verein.de');const n1=z();ok((await q.evaluate(()=>Promise.all([1,2,3].map(()=>courtplanUebung.koLogin('doppelt@verein.de','123456'))))).join('')===''&&z()===n1+1,'„Anmelden“ tapped three times: one sign-in, no wrong message');
 const o=()=>U.X.zaehler['/auth/v1/otp'],o0=o();await q.evaluate(()=>Promise.all([1,2].map(()=>courtplanUebung.koCode('doppelt@verein.de'))));ok(o()===o0+1,'„Code schicken“ tapped twice: one mail');
 ok((await q.evaluate(()=>Promise.all([1,2].map(()=>courtplanUebung.koDelete(true))))).join('')===''&&!U.users.has('doppelt@verein.de'),'„Löschen“ tapped twice: no error');
 // the wrong account on a device
 await X(p,'aboMelden','uebung-jahr-a');await add(p,'e1','Vom Trainer');await sync(p);ok(up('trainer@verein.de')==='Vom Trainer','the trainer has an entry up there');
 await p.evaluate(()=>{const s={...courtplanUebung.KO.s,ende:true};courtplanUebung.KO.s=s;localStorage.setItem('courtplan.konto',JSON.stringify(s))});
 await login(p,'anderer@verein.de');await X(p,'aboMelden','uebung-jahr-b');ok(await sync(p)==='fremd'&&up('anderer@verein.de')===''&&await titles(p)==='Vom Trainer','signed in again with another address: nothing mixes, the app asks first');
 await add(p,'e2','Danach');ok(await sync(p)==='fremd'&&up('anderer@verein.de')==='','… also not with the next change');
 await X(p,'koLogout',true);await login(p,'trainer@verein.de');await sync(p);ok(up('trainer@verein.de')==='Danach|Vom Trainer'&&up('anderer@verein.de')==='','back to the right account: everything is there, the other stays empty');
 await p.evaluate(()=>{const s={...courtplanUebung.KO.s,ende:true};courtplanUebung.KO.s=s});await login(p,'anderer@verein.de');await sync(p);await X(p,'abFremd',false);ok(await sync(p)==='ok'&&await titles(p)===''&&up('trainer@verein.de')==='Danach|Vom Trainer','„hier leeren“: the device shows the other account, the first keeps everything');
 await p.evaluate(()=>{const s={...courtplanUebung.KO.s,ende:true};courtplanUebung.KO.s=s});await add(p,'e3','Mitnehmen');await login(p,'dritter@verein.de');await X(p,'aboMelden','uebung-jahr-c');await sync(p);await X(p,'abFremd',true);await sync(p);ok(up('dritter@verein.de')==='Mitnehmen','„mitnehmen“: they come along');
 // closed in the middle
 const c3=await ctx();let r=await tab(c3);await X(r,'koCode','mitte@verein.de');await r.close();r=await tab(c3);ok(await X(r,'koLogin','mitte@verein.de','123456')==='','the app was closed to look for the mail: the code still works');
 await X(r,'aboMelden','uebung-jahr-d');await sync(r);U.X.langsam=250;await r.evaluate(()=>{for(let i=0;i<120;i++)courtplanUebung.put('plans',{id:'p'+i,title:'P'+i,date:'2027-01-02',start:'18:00',team:'',target:90,focus:'',notes:'',blocks:[],updated:i+1})});await r.waitForTimeout(500);
 const t0=Date.now(),pu=()=>U.X.zaehler['/rest/v1/rpc/sync_push']||0,pu0=pu();await r.evaluate(()=>{courtplanUebung.abSync()});while(pu()===pu0&&Date.now()-t0<9000)await new Promise(f=>setTimeout(f,20));await r.close();U.X.langsam=0;r=await tab(c3);await sync(r);
 ok(U.K.pull(U.users.get('mitte@verein.de').id,0,500).eintraege.filter(e=>e.col==='plans').length===120&&await r.evaluate(()=>courtplanUebung.S.plans.length)===120,'closed while it was syncing: nothing is missing, nothing is double');
 // two windows
 const r2=await tab(c3);await Promise.all([add(r,'w1','Fenster 1'),add(r2,'w2','Fenster 2')]);await Promise.all([sync(r),sync(r2)]);await sync(r);ok(up('mitte@verein.de')==='Fenster 1|Fenster 2','two open windows do not get in each other’s way '+up('mitte@verein.de'));
 await X(r,'koLogout',true);await r2.waitForTimeout(1200);await r2.waitForFunction(()=>window.courtplanUebung&&document.querySelector('#status').dataset.m==='device');await add(r2,'w3','Nach dem Abmelden');await r2.waitForTimeout(200);await X(r2,'abSync');ok(!/Abmelden/.test(up('mitte@verein.de'))&&await r2.evaluate(()=>courtplanUebung.KO.s===null),'signed out in one window: the other one is signed out too');
 // a wrong clock
 for(const [d,m] of [[-400,'over a year behind'],[400,'over a year ahead']]){const cc=await ctx(`{const N=Date.now.bind(Date),d=${d}*864e5;Date.now=()=>N()+d}`),w=await tab(cc),mail=`uhr${d+500}@verein.de`;await login(w,mail);await X(w,'aboMelden','uebung-monat-'+(d+500));await add(w,'u','Uhr');ok(await sync(w)==='ok'&&await X(w,'aboAktiv')&&up(mail)==='Uhr','the clock is '+m+': signed in, unlocked, synced');
  const other=await tab(await ctx());await login(other,mail);await sync(other);await add(other,'u','Uhr neuer');await sync(other);await sync(w);ok(await titles(w)==='Uhr neuer','… and changes of the other device arrive');await cc.close()}
 // the page that deletes an account
 const T=fs.mkdtempSync(path.join(os.tmpdir(),'cp-fehler-'));fs.writeFileSync(T+'/s.json',JSON.stringify({url:U.url,key:'oeffentlich'}));execFileSync('node',[root+'/recht/bauen.js',T,T+'/s.json']);const s2=await serve(T),l=await br.newPage();
 await l.goto(s2.url+'konto-loeschen.html');await l.fill('#m','keine-adresse');await l.click('#f1 button');ok(await l.evaluate(()=>document.querySelector('#f2').hidden),'delete page: no code for a broken address');
 await l.fill('#m','  Dritter@Verein.DE ');await l.click('#f1 button');await l.waitForSelector('#c');await l.fill('#c','123 456');await l.check('#s');await l.dblclick('#f2 button');await l.waitForFunction(()=>/ist gelöscht/.test(document.querySelector('#e').textContent));ok(!U.users.has('dritter@verein.de'),'delete page: capitals, blanks and a double tap are fine');
 fs.rmSync(T,{recursive:true,force:true});s2.close();
 ok(!errs.length,'no errors '+errs.slice(0,3).join(' | '));
 await br.close();srv.close();U.close();console.log(fails?fails+' USER SLIP CHECKS FAILED':'ALL USER SLIP CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
