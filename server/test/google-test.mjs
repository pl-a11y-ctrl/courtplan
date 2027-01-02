// node server/test/google-test.mjs – the server's own functions with a stand-in for Google and Supabase: buying, confirming, foreign
// and false purchases, messages from Google with a real signature, deleting. Ends with ALL GOOGLE CHECKS PASSED, or exit 1.
import {aboPruefen,aboGoogle,kontoLoeschen} from '../supabase/functions/_shared/wege.js';
import {lesen,sha} from '../supabase/functions/_shared/google.js';
import {generateKeyPairSync,createSign} from 'node:crypto';
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048}),pem=privateKey.export({type:'pkcs8',format:'pem'}),jwk={...publicKey.export({format:'jwk'}),kid:'k1'};
const U='00000000-0000-4000-8000-00000000000a',T='kauf-token-123456';
const env={SUPABASE_URL:'http://s',SUPABASE_ANON_KEY:'an',SUPABASE_SERVICE_ROLE_KEY:'GEHEIM',PAKET:'app.courtplan',PRODUKT:'courtplan_plus',GOOGLE_DIENSTKONTO:JSON.stringify({client_email:'d@x',private_key:pem}),GOOGLE_MELDUNG_FUER:'https://s/abo-google',GOOGLE_MELDUNG_VON:'melder@x',ERLAUBTE_HERKUNFT:'https://courtplan.example'};
const sub=async(x={})=>({subscriptionState:'SUBSCRIPTION_STATE_ACTIVE',acknowledgementState:'ACKNOWLEDGEMENT_STATE_PENDING',latestOrderId:'GPA.1',externalAccountIdentifiers:{obfuscatedExternalAccountId:await sha(U)},lineItems:[{productId:'courtplan_plus',expiryTime:'2030-01-01T00:00:00Z',offerDetails:{basePlanId:'jahr',offerId:'probe14'},offerPhase:{freeTrial:{}}}],...x});
let G,log,rpc;const reset=async x=>{G=x===null?null:await sub(x);log=[];rpc='ok'};
const f=async(u,o={})=>{u=String(u);log.push([o.method||'GET',u,o.body&&String(o.body),o.headers]);const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s});
 if(u.endsWith('/auth/v1/user'))return o.headers.Authorization==='Bearer gut'?J({id:U}):J({},401);
 if(u.includes('oauth2.googleapis.com'))return J({access_token:'zug'});if(u.includes('oauth2/v3/certs'))return J({keys:[jwk]});
 if(u.includes('subscriptionsv2'))return G?J(G):J({},404);if(u.includes(':acknowledge'))return J({});if(u.includes('abo_setzen'))return J(rpc);if(u.includes('/admin/users/'))return J({});return J({},500)};
const q=(b,h={Authorization:'Bearer gut'},m='POST')=>new Request('https://s/x',{method:m,headers:h,body:m==='POST'?JSON.stringify(b):undefined}),did=s=>log.find(l=>l[1].includes(s));
await reset();let r=await aboPruefen(q({token:T}),env,f),b=await r.json();const s=JSON.parse(did('abo_setzen')[2]);
ok(r.status===200&&b.plan==='jahr'&&s.wer===U&&s.p_probe===true&&s.p_status==='aktiv'&&s.p_hash===await sha(T)&&!did('abo_setzen')[2].includes(T),'a purchase is asked at Google and unlocked, only its fingerprint is stored');
ok(!!did(':acknowledge')&&log.findIndex(l=>l[1].includes('abo_setzen'))<log.findIndex(l=>l[1].includes(':acknowledge')),'first unlocked, then confirmed at Google');
await reset({acknowledgementState:'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'});await aboPruefen(q({token:T}),env,f);ok(!did(':acknowledge'),'not confirmed twice');
await reset(null);r=await aboPruefen(q({token:T}),env,f);ok(r.status===404&&!did('abo_setzen'),'an invented purchase unlocks nothing');
await reset({externalAccountIdentifiers:{obfuscatedExternalAccountId:'fremd'}});r=await aboPruefen(q({token:T}),env,f);ok(r.status===409&&!did('abo_setzen'),'the purchase of another account unlocks nothing');
await reset();rpc='vergeben';r=await aboPruefen(q({token:T}),env,f);ok(r.status===409&&!did(':acknowledge'),'a purchase already used elsewhere unlocks nothing');
await reset({subscriptionState:'SUBSCRIPTION_STATE_PENDING'});r=await aboPruefen(q({token:T}),env,f);ok(r.status===404,'a payment still open unlocks nothing');
await reset();r=await aboPruefen(q({token:T},{Authorization:'Bearer falsch'}),env,f);ok(r.status===401&&!did('google'),'not signed in: refused before asking Google');
r=await aboPruefen(q({token:5}),env,f);ok(r.status===400,'a broken request is refused');
ok(lesen(await sub({lineItems:[{productId:'anderes',expiryTime:'2030-01-01T00:00:00Z',offerDetails:{basePlanId:'jahr'}}]}),'courtplan_plus')===null,'another product unlocks nothing');
for(const [g,w] of [['CANCELED','gekuendigt'],['IN_GRACE_PERIOD','zahlung_offen'],['ON_HOLD','pausiert'],['EXPIRED','abgelaufen']])ok(lesen(await sub({subscriptionState:'SUBSCRIPTION_STATE_'+g}),'courtplan_plus').status===w,g+' → '+w);
// messages
const b6=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),jwt=(x={},key=pem)=>{const h=b6({alg:'RS256',kid:'k1'})+'.'+b6({iss:'https://accounts.google.com',aud:env.GOOGLE_MELDUNG_FUER,email:'melder@x',email_verified:true,exp:Date.now()/1000+600,...x});return 'Bearer '+h+'.'+createSign('RSA-SHA256').update(h).sign(key,'base64url')};
const msg=(x={})=>({message:{data:Buffer.from(JSON.stringify({packageName:'app.courtplan',subscriptionNotification:{purchaseToken:T,notificationType:2},...x})).toString('base64')}});
await reset();r=await aboGoogle(q(msg(),{Authorization:jwt()}),env,f);ok(r.status===200&&JSON.parse(did('abo_setzen')[2]).wer===null,'a message from Google renews the known purchase');
const other=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'});
for(const [h,m] of [[undefined,'no ticket'],[jwt({},other),'a forged signature'],[jwt({aud:'https://andere'}),'a ticket for another address'],[jwt({email:'x@y'}),'another sender'],[jwt({exp:1}),'an old ticket'],['Bearer a.b.c','nonsense']]){await reset();r=await aboGoogle(q(msg(),h?{Authorization:h}:{}),env,f);ok(r.status===401&&!did('abo_setzen'),'a message with '+m+' is refused')}
await reset();r=await aboGoogle(q(msg({packageName:'anderes'}),{Authorization:jwt()}),env,f);ok(r.status===200&&!did('abo_setzen'),'a message about another app is ignored');
r=await aboGoogle(q(msg(),{Authorization:jwt()}),{...env,GOOGLE_MELDUNG_FUER:'',GOOGLE_MELDUNG_VON:''},f);ok(r.status===401,'not set up yet: every message is refused');
await reset({lineItems:[{productId:'courtplan_lokal',expiryTime:'2030-01-01T00:00:00Z',offerDetails:{basePlanId:'jahr'}}]});r=await aboGoogle(q(msg(),{Authorization:jwt()}),env,f);ok(r.status===200&&!did('abo_setzen'),'a message about the subscription without an account: nothing is stored');r=await aboPruefen(q({token:T}),env,f);ok(r.status===404&&!did('abo_setzen'),'… and it unlocks nothing on the server');
// deleting
await reset();r=await kontoLoeschen(q({sicher:true}),env,f);const d=did('/admin/users/');ok(r.status===200&&d[0]==='DELETE'&&d[1].endsWith(U)&&JSON.parse(d[2]).should_soft_delete===false,'deletes the own account, for good');
await reset();r=await kontoLoeschen(q({}),env,f);ok(r.status===400&&!did('/admin/'),'not without the confirmation');
r=await kontoLoeschen(q({sicher:true,id:'andere'},{Authorization:'Bearer falsch'}),env,f);ok(r.status===401,'not without signing in');
const o=h=>aboPruefen(q(null,{Origin:h},'OPTIONS'),env,f).then(r=>r.headers.get('Access-Control-Allow-Origin'));ok(await o('https://localhost')==='https://localhost'&&await o('https://courtplan.example')==='https://courtplan.example'&&await o('https://boese.example')===null,'only the app and the own pages may ask');
const e=console.error;let out='';console.error=x=>{out+=x};r=await aboPruefen(q({token:T}),env,async u=>{if(String(u).endsWith('/auth/v1/user'))return new Response(JSON.stringify({id:U}));throw new Error('netz')});console.error=e;ok(r.status===500&&!/GEHEIM|kauf-token/.test(out+await r.text()),'a failure tells nothing secret');
console.log(fails?fails+' GOOGLE CHECKS FAILED':'ALL GOOGLE CHECKS PASSED');process.exit(fails?1:0);
