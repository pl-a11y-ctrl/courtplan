// node tests/recht-test.js – the legal pages (recht/): gaps stand out and stop a Google Play build, complete data passes, the
// secret key never gets into a page or the app, and the page to delete an account works without the app. Ends with ALL LEGAL
// PAGE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),{spawnSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),serve=require('./serve'),uebung=require('../server/uebung');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const root=path.join(__dirname,'..'),T=fs.mkdtempSync(path.join(os.tmpdir(),'cp-recht-')),run=(a,e={})=>spawnSync('node',a,{cwd:root,encoding:'utf8',env:{...process.env,...e}}),rd=f=>fs.readFileSync(path.join(T,f),'utf8');
(async()=>{
 const A=JSON.parse(fs.readFileSync(root+'/recht/angaben.json','utf8')),w=(n,o)=>{fs.writeFileSync(path.join(T,n),JSON.stringify(o));return path.join(T,n)};
 const full=w('voll.json',Object.fromEntries(Object.keys(A).map(k=>[k,'Wert <b>'+k]))),leer=w('leer.json',{...JSON.parse(fs.readFileSync(full)),TELEFON:''});
 let r=run(['recht/bauen.js','--pruefen'],{ANGABEN:full});ok(r.status===0,'complete: a Google Play build may start');
 r=run(['recht/bauen.js','--pruefen'],{ANGABEN:leer});ok(r.status===1&&/- TELEFON\n?$/.test(r.stderr.trim()),'one gap stops it and is named');
 ok(/dependsOn 'rechtPruefen'/.test(fs.readFileSync(root+'/mobil/android/app/build.gradle','utf8')),'the Android build asks before every release');
 const U=await uebung({code:'123456'});w('s.json',{url:U.url,key:'oeffentlich'});
 run(['recht/bauen.js',path.join(T,'a'),path.join(T,'s.json')],{ANGABEN:leer});run(['recht/bauen.js',path.join(T,'b')],{ANGABEN:full});
 ok(/<mark>\[TELEFON FEHLT\]<\/mark>/.test(rd('a/impressum.html')),'a gap stands out in the page');
 ok(fs.readdirSync(path.join(T,'b')).length===4&&fs.readdirSync(path.join(T,'b')).every(f=>!/FEHLT|\{\{|\[[A-ZÄÖÜ]{3}/.test(rd('b/'+f)))&&rd('b/impressum.html').includes('Wert &lt;b>NAME'),'four pages without gaps, entries are text and not code');
 for(const [k,m] of [['sb_secret_abcdef','the new secret key'],['x.'+Buffer.from('{"role":"service_role"}').toString('base64url')+'.y','the old secret key']]){r=run(['server/angaben.js',w('g.json',{url:'https://a.supabase.co',key:k})]);ok(r.status===1&&!r.stdout,m+' is refused')}
 r=run(['server/angaben.js',w('g.json',{url:"https://a.supabase.co'; script-src *",key:'abcdefg'})]);ok(r.status===1,'an address that would open the protection is refused');
 // deleting without the app
 const srv=await serve(T),br=await chromium.launch(),p=await br.newPage({viewport:{width:390,height:844}}),errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&!/403/.test(m.text())&&errs.push(m.text()));
 const ask=(u,b,t)=>fetch(U.url+u,{method:'POST',headers:t?{authorization:'Bearer '+t}:{},body:JSON.stringify(b)}).then(r=>r.json());
 await ask('/auth/v1/otp',{email:'weg@x.de'});await ask('/auth/v1/verify',{email:'weg@x.de',token:'123456'});ok(U.users.has('weg@x.de'),'there is an account');
 await p.goto(srv.url+'a/konto-loeschen.html');await p.fill('#m','weg@x.de');await p.click('#f1 button');await p.waitForSelector('#c');
 await p.fill('#c','999999');await p.check('#s');await p.click('#f2 button');await p.waitForFunction(()=>/stimmt nicht/.test(document.querySelector('#e').textContent));ok(U.users.has('weg@x.de'),'a wrong code deletes nothing');
 await p.fill('#c','123456');await p.uncheck('#s');await p.click('#f2 button');await p.waitForTimeout(200);ok(U.users.has('weg@x.de'),'not without the tick');
 await p.check('#s');await p.click('#f2 button');await p.waitForFunction(()=>/ist gelöscht/.test(document.querySelector('#e').textContent));ok(!U.users.has('weg@x.de'),'deleted without the app');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing sticks out on a phone');
 for(const f of fs.readdirSync(path.join(T,'a')))for(const h of await(await p.goto(srv.url+'a/'+f),p.$$eval('a[href]',a=>a.map(x=>x.getAttribute('href')))))if(!fs.existsSync(path.join(T,'a',h)))ok(false,'dead link '+h+' in '+f);
 ok(!errs.length,'no errors '+errs.join(' | '));
 await br.close();srv.close();U.close();fs.rmSync(T,{recursive:true,force:true});console.log(fails?fails+' LEGAL PAGE CHECKS FAILED':'ALL LEGAL PAGE CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
