// node server/test/regeln-test.js – the rules of the server: an account sees only its own entries, nothing gets lost when two
// devices change the same entry, no upload without a subscription, one purchase for one account, deleting takes all.
// The same cases run against a real Postgres (started here in an own folder, needs PostgreSQL 14 or newer) and against
// the practice server's memory (server/kern.js). Ends with ALL SERVER RULE CHECKS PASSED, or exit 1.
const {execFileSync,spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),{Kern,canon}=require('../kern');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const A='00000000-0000-4000-8000-00000000000a',B='00000000-0000-4000-8000-00000000000b',C='00000000-0000-4000-8000-00000000000c',E='00000000-0000-4000-8000-00000000000e',DAY=864e5;
const bins=()=>{try{const r='/usr/lib/postgresql';return path.join(r,fs.readdirSync(r).sort((a,b)=>b-a)[0],'bin')}catch(e){return ''}};
function pg(){
 const bin=bins(),root=process.getuid&&process.getuid()===0,dir=fs.mkdtempSync(path.join(os.tmpdir(),'cp-pg-')),port=String(20000+process.pid%20000);
 const as=(c,a,o={})=>root?execFileSync('runuser',['-u','postgres','--',c,...a],{encoding:'utf8',stdio:['pipe','pipe','pipe'],...o}):execFileSync(c,a,{encoding:'utf8',stdio:['pipe','pipe','pipe'],...o});
 if(root)execFileSync('chown',['postgres',dir]);
 as(path.join(bin,'initdb'),['-D',dir+'/d','-A','trust','-U','postgres','--no-sync'],{cwd:'/'});
 as(path.join(bin,'pg_ctl'),['-D',dir+'/d','-w','-l',dir+'/log','-o',`-p ${port} -k ${dir} -c listen_addresses='' -c fsync=off`,'start'],{stdio:'ignore',cwd:'/'});
 const sql=(q)=>as(path.join(bin,'psql'),['-h',dir,'-p',port,'-U','postgres','-XqAt','-v','ON_ERROR_STOP=1','-f','-'],{input:q,cwd:'/'}).trim();
 // what Supabase brings along
 sql(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; grant usage on schema auth,public to anon,authenticated,service_role;
  create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$; grant execute on function auth.uid() to public;
  alter default privileges in schema public grant all on tables to anon,authenticated,service_role; alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;`);
 for(const f of fs.readdirSync(path.join(__dirname,'../supabase/migrations')).sort())sql(fs.readFileSync(path.join(__dirname,'../supabase/migrations',f),'utf8'));
 sql(`insert into auth.users values ('${A}'),('${B}'),('${C}'),('${E}')`);
 const q=v=>"'"+String(v).replace(/'/g,"''")+"'",me=(u,s)=>sql(`set role authenticated; set request.uid='${u||''}'; ${s}`);
 const bg=s=>new Promise(r=>{const a=['-h',dir,'-p',port,'-U','postgres','-XqAt','-f','-'],c=root?spawn('runuser',['-u','postgres','--',path.join(bin,'psql'),...a],{cwd:'/'}):spawn(path.join(bin,'psql'),a);c.on('close',r);c.stdin.end(s)});
 return {name:'Postgres',sql,me,bg,
  pull:(u,s,n=200)=>JSON.parse(me(u,`select public.sync_pull(${s},${n})`)),push:(u,l)=>JSON.parse(me(u,`select public.sync_push(${q(JSON.stringify(l))}::jsonb)`)),stand:u=>JSON.parse(me(u,'select public.konto_stand()')),
  abo:(u,p,s,b,pr,h)=>sql(`set role service_role; select public.abo_setzen(${u?q(u):'null'},${q(p)},${q(s)},to_timestamp(${b/1000}),${pr},${q(h)},${q('GPA.'+h)})`),rpc:(f,u,p)=>JSON.parse(me(u,`select public.austausch_${f}(${q(JSON.stringify(p))}::jsonb)`)),frei:(id,f,a)=>sql(`set role service_role; select public.austausch_entscheiden('${id}',${f},${!!a})`),weg:u=>sql(`delete from auth.users where id='${u}'; insert into auth.users values ('${u}')`),
  stop:()=>{try{as(path.join(bin,'pg_ctl'),['-D',dir+'/d','-m','immediate','stop'],{stdio:'ignore',cwd:'/'})}catch(e){}fs.rmSync(dir,{recursive:true,force:true})}};
}
const mem=()=>{const K=new Kern();return {name:'Übungsserver',pull:(u,s,n)=>K.pull(u,s,n),push:(u,l)=>JSON.parse(JSON.stringify(K.push(u,l))),stand:u=>K.stand(u),abo:(...a)=>K.abo(...a),rpc:(f,u,p)=>JSON.parse(JSON.stringify(K['austausch_'+f](u,p))),frei:(...a)=>K.entscheiden(...a),weg:u=>K.weg(u),stop(){}}};
function cases(D){
 const t=(c,m)=>ok(c,D.name+': '+m),it=(id,rev,data,x={})=>({col:'items',id,rev,at:1000,data,...x}),now=Date.now();
 let r=D.push(A,[it('x',0,{t:1})]);t(r.ergebnis[0].fehler==='abo'&&!D.pull(A,0).eintraege.length,'without a subscription nothing is uploaded');
 t(D.stand(A).abo===null,'no subscription yet');
 t(D.abo(A,'jahr','aktiv',now+DAY,true,'h1')==='ok'&&D.stand(A).abo.aktiv===true&&D.stand(A).abo.probe===true,'a purchase unlocks');
 t(D.abo(B,'jahr','aktiv',now+DAY,false,'h1')==='vergeben'&&D.stand(B).abo===null,'the same purchase does not unlock a second account');
 t(D.abo(null,'jahr','aktiv',now+DAY,false,'nie')==='unbekannt','a message about an unknown purchase changes nothing');
 r=D.push(A,[it('x',0,{t:1}),it('y',0,{t:'ä"\'✓'}),{col:'plans',id:'p',rev:0,at:5,data:{b:[1,{c:null}]}}]);t(r.ergebnis.map(e=>e.rev).join()==='1,2,3'&&r.stand===3,'three new entries are numbered');
 r=D.pull(A,0);t(r.eintraege.length===3&&r.eintraege[1].data.t==='ä"\'✓'&&canon(r.eintraege[2].data)==='{"b":[1,{"c":null}]}'&&r.stand===3&&r.mehr===false,'they come back unchanged');
 t(D.pull(B,0).eintraege.length===0,'another account sees nothing of it');
 D.abo(B,'monat','aktiv',now+DAY,false,'h2');r=D.push(B,[it('x',0,{t:'B'})]);t(r.ergebnis[0].rev===1&&D.pull(A,0).eintraege.find(e=>e.id==='x').data.t===1,'the same id in another account is another entry');
 r=D.push(A,[it('x',1,{t:2})]);t(r.ergebnis[0].rev===4,'a change gets the next number');
 r=D.push(A,[it('x',1,{t:2})]);t(r.ergebnis[0].rev===4&&r.stand===4,'the same change once more (answer lost) is no conflict');
 r=D.push(A,[it('x',1,{t:3})]);t(r.ergebnis[0].konflikt&&r.ergebnis[0].konflikt.data.t===2&&r.ergebnis[0].konflikt.rev===4&&D.pull(A,0).eintraege.find(e=>e.id==='x').data.t===2,'a change on an older state is given back, nothing is overwritten');
 r=D.pull(A,3);t(r.eintraege.length===1&&r.eintraege[0].id==='x','only what is new since the last time');
 r=D.pull(A,0,2);t(r.eintraege.length===2&&r.mehr===true&&D.pull(A,r.stand,2).eintraege.length===1,'many entries come in parts');
 r=D.push(A,[{col:'items',id:'y',rev:2,at:9,del:true}]);const y=D.pull(A,4).eintraege[0];t(r.ergebnis[0].rev===5&&y.del===true&&y.data===null&&D.stand(A).eintraege===2,'deleting leaves a mark without content');
 r=D.push(A,[{col:'items',id:'nie',rev:0,at:9,del:true}]);t(r.ergebnis[0].rev===0&&r.stand===5,'deleting what the server never had is fine');
 r=D.push(A,[it('y',5,{t:'wieder'})]);t(r.ergebnis[0].rev===6,'an entry can come back');
 r=D.push(A,[{col:'fremd',id:'a',rev:0,data:{}},it('',0,{}),it('z',0,[1]),it('g',0,{t:'x'.repeat(1000100)}),it('ok',0,{})]);t(r.ergebnis.map(e=>e.fehler||'ok').join()==='ungueltig,ungueltig,ungueltig,gross,ok','broken and far too large entries are refused, the others go through '+r.ergebnis.map(e=>e.fehler||'ok'));
 r=D.push(A,[it('zeit',0,{},{at:now+9*DAY})]);t(D.pull(A,r.stand-1).eintraege[0].at<now+DAY,'a clock far ahead is held back');
 let e='';try{D.push(A,Array.from({length:101},(_,i)=>it('n'+i,0,{})))}catch(x){e='no'}t(e,'not more than 100 at once');
 D.abo(null,'jahr','gekuendigt',now+DAY,false,'h1');t(D.stand(A).abo.aktiv===true,'cancelled: runs until its end');
 D.abo(null,'jahr','pausiert',now+DAY,false,'h1');t(D.stand(A).abo.aktiv===false,'payment missing for long: paused');
 D.abo(null,'jahr','abgelaufen',now-DAY,false,'h1');r=D.push(A,[it('neu',0,{}),{col:'items',id:'ok',rev:D.pull(A,0).eintraege.find(x=>x.id==='ok').rev,at:1,del:true}]);
 t(r.ergebnis[0].fehler==='abo'&&r.ergebnis[1].rev>0&&D.pull(A,0).eintraege.length>3,'after the end: reading and deleting still work, uploading does not');
 t(D.abo(A,'monat','aktiv',now+DAY,false,'h3')==='ok'&&D.stand(A).abo.plan==='monat'&&D.abo(null,'jahr','abgelaufen',now-DAY,false,'h1')==='unbekannt'&&D.stand(A).abo.aktiv===true,'a change of plan: the old purchase can no longer switch off the new one');
 D.abo(A,'jahr','abgelaufen',now-2*DAY,false,'h0');t(D.stand(A).abo.plan==='monat','an old purchase found again does not replace the running one');
 D.weg(A);t(D.pull(A,0).eintraege.length===0&&D.stand(A).abo===null&&D.pull(B,0).eintraege.length===1,'a deleted account leaves nothing, others stay');
}
// the exchange
function tausch(D){
 const t=(c,m)=>ok(c,D.name+' Austausch: '+m),now=Date.now(),dr=(title,x={})=>({kind:'drill',title,cat:'Wurf',level:'U14',players:'6',minutes:12,desc:'Aus der Ecke',points:['Ellbogen'],diagram:{court:'half',frames:[{tokens:[],lines:[],note:'1'},{tokens:[],lines:[],note:'2'}]},...x});
 const teil=(u,q,d,x={})=>D.rpc('teilen',u,{quelle:q,name:'Coach Ada',regeln:true,daten:d,...x}),L=(u,p={})=>D.rpc('liste',u,p).drills,ti=l=>l.map(d=>d.daten.title).join();
 D.weg(A);D.weg(B);
 t(teil(A,'q1',dr('Würfe')).fehler==='abo','sharing needs a subscription');D.abo(A,'jahr','aktiv',now+DAY,false,'t1');
 t(teil(A,'q1',dr('Würfe'),{regeln:false}).fehler==='regeln','… and the rules accepted');
 t(['a','ich@web.de','www.bla.de','0171234567','x'.repeat(41)].every(n=>teil(A,'q1',dr('W'),{name:n}).fehler==='name'),'no address, link or phone number as a name');
 t([null,[],dr(' '),dr('v',{kind:'video'}),dr('v',{diagram:{frames:[]}}),dr('v',{diagram:null})].every(d=>teil(A,'q1',d).fehler==='ungueltig')&&teil(A,'q1',dr('g',{points:['x'.repeat(130000)]})).fehler==='gross','broken, empty, video or far too large: refused');
 let r=teil(A,'q1',dr('Würfe aus der Ecke',{vid:{src:'link'},thumb:'data:x',geheim:'ja',id:'q1'}));t(r.stand==='neu'&&!L(B).length,'the first one waits until somebody has looked at it');const id=r.id;
 t(D.rpc('holen',B,{id}).fehler==='weg'&&D.rpc('holen',A,{id}).drill.stand==='neu','… only its coach can open it');
 t(D.frei(id,true)==='ok'&&L(B).length===1,'let through: others see it, without a subscription too');
 const k=L(B)[0];t(k.name==='Coach Ada'&&k.mein===false&&!('quelle' in k)&&!('stand' in k)&&k.daten.diagram.frames.length===1&&!('desc' in k.daten),'the list has the name and the first picture, nothing about the account');
 const g=D.rpc('holen',B,{id,nehmen:true}).drill;t(g.daten.diagram.frames.length===2&&g.daten.points[0]==='Ellbogen'&&g.geholt===1&&!('vid' in g.daten)&&!('thumb' in g.daten)&&!('geheim' in g.daten)&&!('id' in g.daten),'taken: the whole drill, no video, no picture, nothing foreign');
 D.rpc('holen',B,{id});D.rpc('holen',A,{id,nehmen:true});t(L(B)[0].geholt===1,'looking and the own one do not count');
 t(teil(A,'q2',dr('Pick & Roll lesen',{kind:'play',cat:'Angriff Mann-Mann',level:'U16'})).stand==='offen','a coach who was let through once: visible at once');
 t(['wuerfe','WÜRFE ecke','ada wurf'].every(s=>ti(L(B,{suche:s}))==='Würfe aus der Ecke')&&['pick and roll','pick-roll','roll  pick'].every(s=>ti(L(B,{suche:s}))==='Pick & Roll lesen')&&!L(B,{suche:'zone'}).length,'search forgives spelling and order');
 t(ti(L(B,{art:'play'}))==='Pick & Roll lesen'&&ti(L(B,{stufen:['','U12','U14']}))==='Würfe aus der Ecke'&&ti(L(B,{kat:'Wurf'}))==='Würfe aus der Ecke','filters by type, age and category');
 t(ti(L(B,{sort:'beliebt'})).startsWith('Würfe')&&ti(L(B,{sort:'neu'})).startsWith('Pick'),'newest or most taken first');
 r=D.rpc('liste',B,{anzahl:1});t(r.drills.length===1&&r.mehr===true&&D.rpc('liste',B,{anzahl:1,ab:1}).mehr===false,'in parts');
 t(teil(A,'q1',dr('Würfe neu')).id===id&&L(B).length===2&&L(B,{suche:'neu'}).length===1,'sharing again updates, no second one');
 t(D.rpc('melden',B,{id,grund:'quatsch'}).fehler==='ungueltig'&&D.rpc('melden',A,{id,grund:'person'}).fehler==='weg','a report needs a reason, nobody reports himself');
 D.rpc('melden',B,{id,grund:'kopiert',text:'aus einem Buch'});D.rpc('melden',B,{id,grund:'person'});D.rpc('melden',C,{id,grund:'kopiert'});t(L(B).length===2,'two reports (the same person twice counts once): still visible');
 D.rpc('melden',E,{id,grund:'kopiert'});t(L(B).length===1&&D.rpc('meine',A,{}).drills.find(d=>d.id===id).stand==='neu','the third one hides it until it is looked at');
 t(teil(A,'q1',dr('Würfe wieder')).stand==='neu','changing it does not bring it back by itself');
 D.frei(id,true);t(L(B).length===2,'looked at and let through: back');D.rpc('melden',B,{id,grund:'kopiert'});t(L(B).length===2,'… the old reports are settled');
 D.rpc('ausblenden',B,{id});t(!L(B).length&&L(C).length===2,'a coach hidden: gone for this person, not for others');D.rpc('ausblenden',B,{id,zurueck:true});t(L(B).length===2,'… taken back');D.rpc('ausblenden',B,{id});D.rpc('ausblenden',B,{alle:true});t(L(B).length===2,'… and back again');
 D.frei(id,false);t(L(B).length===1&&teil(A,'q1',dr('nochmal')).fehler==='gesperrt','blocked: gone, the same one cannot come again');D.rpc('weg',A,{id});t(teil(A,'q1',dr('nochmal')).fehler==='gesperrt','… not after deleting either');
 t(teil(A,'q3',dr('Drei')).stand==='neu','after a blocked one new drills are looked at again');
 const q2=D.rpc('meine',A,{}).drills.find(d=>d.quelle==='q2').id;D.rpc('weg',B,{id:q2});t(L(B).length===1,'nobody takes back what belongs to another');
 D.abo(null,'jahr','abgelaufen',now-DAY,false,'t1');t(teil(A,'q4',dr('Vier')).fehler==='abo'&&L(A).length===1,'subscription over: what is shared stays, nothing new');D.rpc('weg',A,{id:q2});t(!L(B).length,'… taking back still works');
 D.abo(B,'jahr','aktiv',now+DAY,false,'t2');const b1=teil(B,'z',dr('B'),{name:'Coach B'});D.frei(b1.id,true);for(let i=0;i<19;i++)teil(B,'z'+i,dr('B'+i),{name:'Coach B'});t(teil(B,'zz',dr('zu viel'),{name:'Coach B'}).fehler==='viele'&&L(A).length===20,'twenty new ones a day');
 D.frei(b1.id,false,true);t(!L(A).length&&teil(B,'z1',dr('x')).fehler==='gesperrt','a coach blocked: everything is hidden');
 D.weg(B);t(!D.rpc('meine',B,{}).drills.length,'account deleted: the shared drills are gone');D.weg(A);
}
(async()=>{
 cases(mem());tausch(mem());let P;
 if(!bins()){ok(false,'PostgreSQL is missing (apt-get install postgresql)')}
 else try{P=pg();cases(P);const receipts=P.sql("select count(*)||'/'||count(user_id) from public.kaufbeleg");
  const no=(r,s,m)=>{let e='';try{P.sql(`set role ${r}; set request.uid='${B}'; ${s}`)}catch(x){e=String(x.stderr||x)}ok(/permission denied/.test(e),'Postgres: '+m+(e?'':' – allowed!'))};
  for(const r of ['anon','authenticated'])for(const tb of ['konto','eintrag','abo','kaufbeleg','drill','drill_meldung','drill_ausgeblendet']){no(r,`select * from public.${tb}`,`${r} cannot read the table ${tb}`);no(r,`delete from public.${tb}`,`${r} cannot write the table ${tb}`)}
  no('authenticated',`select public.abo_setzen('${B}','jahr','aktiv',now()+'9 years',false,'x','y')`,'nobody gives himself a subscription');no('authenticated',`select public.abo_aktiv('${A}')`,'nobody asks about the subscription of another account');
  for(const f of ['sync_pull(0)',"sync_push('[]')",'konto_stand()'])no('anon','select public.'+f,'not signed in: no '+f);
  let e='';try{P.me('','select public.sync_pull(0)')}catch(x){e=String(x.stderr)}ok(/anmelden/.test(e),'Postgres: signed in as nobody is refused');
  ok(receipts==='4/1','Postgres: receipts stay after deleting, without the person '+receipts);
  // two devices at the very same time: every number is used once, nothing is missing
  P.abo(B,'jahr','aktiv',Date.now()+DAY,false,'h2');
  const ch=i=>P.bg(`set role authenticated; set request.uid='${B}'; begin; select public.sync_push('${JSON.stringify(Array.from({length:20},(_,n)=>({col:'plans',id:`g${i}-${n}`,rev:0,at:1,data:{n}})))}'::jsonb); select pg_sleep(.3); commit;`);
  await Promise.all([0,1,2].map(ch));const L=P.pull(B,0,500).eintraege;ok(L.length===61&&new Set(L.map(x=>x.rev)).size===61,'Postgres: pushes one after the other, every number once');
  for(const f of ['liste','holen','teilen','meine','weg','melden','ausblenden'])no('anon',`select public.austausch_${f}('{}')`,'not signed in: no exchange '+f);
  no('authenticated','select * from public.austausch_wartet()','nobody sees what waits');no('authenticated',`select public.austausch_entscheiden('${A}',true)`,'nobody lets a drill through himself');
  tausch(P);const g=P.sql("set role service_role; select count(*) from public.austausch_wartet()");ok(/^\d+$/.test(g),'Postgres: the operator gets the list of what waits');
 }finally{P&&P.stop()}
 console.log(fails?fails+' SERVER RULE CHECKS FAILED':'ALL SERVER RULE CHECKS PASSED');process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL',e.stderr||e);process.exit(1)});
