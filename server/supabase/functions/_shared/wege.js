// The three jobs that need the server's own rights. Each takes the request and the surroundings (env, fetch) and answers.
import {sha,zugang,kauf,bestaetigen,vonGoogle} from './google.js';
const json=(o,status=200,h={})=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json',...h}});
// only the app and the own web pages may ask from a browser
const cors=(q,env)=>{const o=q.headers.get('Origin')||'',ok=['https://localhost',...String(env.ERLAUBTE_HERKUNFT||'').split(',').map(s=>s.trim())].includes(o);
 return ok?{'Access-Control-Allow-Origin':o,Vary:'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}:{}};
const admin=(env,x={})=>({apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',...x});
// who is asking: the sign-in service decides, not the app
async function werFragt(q,env,f){
 const a=q.headers.get('Authorization');if(!a)return null;
 const r=await f(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:a}});if(!r.ok)return null;
 const u=await r.json();return u&&typeof u.id==='string'?u.id:null;
}
async function setzen(env,f,wer,k,token){
 const r=await f(env.SUPABASE_URL+'/rest/v1/rpc/abo_setzen',{method:'POST',headers:admin(env),body:JSON.stringify({wer,p_plan:k.plan,p_status:k.status,p_bis:k.bis,p_probe:k.probe,p_hash:await sha(token),p_bestellnr:k.bestellnr})});
 if(!r.ok)throw new Error('abo_setzen '+r.status);return r.json();
}
const rahmen=fn=>async(q,env,f=fetch)=>{
 const c=cors(q,env);if(q.method==='OPTIONS')return new Response(null,{status:204,headers:c});
 if(q.method!=='POST')return json({fehler:'methode'},405,c);
 // what went wrong goes to the log without the token or the person
 try{const [o,s]=await fn(q,env,f);return json(o,s||200,c)}catch(e){console.error(String(e&&e.message).slice(0,200));return json({fehler:'server'},500,c)}};

// the app has bought (or found an older purchase again): ask Google, then unlock
export const aboPruefen=rahmen(async(q,env,f)=>{
 const wer=await werFragt(q,env,f);if(!wer)return [{fehler:'anmelden'},401];
 const b=await q.json().catch(()=>null),token=b&&b.token;if(typeof token!=='string'||token.length<10||token.length>2000)return [{fehler:'ungueltig'},400];
 const zug=await zugang(JSON.parse(env.GOOGLE_DIENSTKONTO),f),k=await kauf(env.PAKET,env.PRODUKT,token,zug,f);
 if(!k)return [{fehler:'kein_kauf'},404];
 if(k.konto&&k.konto!==await sha(wer))return [{fehler:'vergeben'},409];
 const r=await setzen(env,f,wer,k,token);if(r==='vergeben')return [{fehler:'vergeben'},409];
 if(k.bestaetigen)await bestaetigen(env.PAKET,env.PRODUKT,token,zug,f);
 return [{ok:true,status:k.status,plan:k.plan,bis:Date.parse(k.bis)}];
});
// Google reports a renewal, an end, a failed payment: the message only says which purchase, the truth is asked for
export const aboGoogle=rahmen(async(q,env,f)=>{
 if(!await vonGoogle(q.headers.get('Authorization'),{fuer:env.GOOGLE_MELDUNG_FUER,absender:env.GOOGLE_MELDUNG_VON},f))return [{fehler:'absender'},401];
 const m=await q.json().catch(()=>null);let d;try{d=JSON.parse(atob(m.message.data))}catch(e){return [{ok:true}]}
 const n=d.subscriptionNotification;if(!n||d.packageName!==env.PAKET||typeof n.purchaseToken!=='string')return [{ok:true}];
 const k=await kauf(env.PAKET,env.PRODUKT,n.purchaseToken,await zugang(JSON.parse(env.GOOGLE_DIENSTKONTO),f),f);
 if(k)await setzen(env,f,null,k,n.purchaseToken);return [{ok:true}];
});
// the account and everything in it; the database removes the entries with it
export const kontoLoeschen=rahmen(async(q,env,f)=>{
 const wer=await werFragt(q,env,f);if(!wer)return [{fehler:'anmelden'},401];
 const b=await q.json().catch(()=>null);if(!b||b.sicher!==true)return [{fehler:'ungueltig'},400];
 const r=await f(env.SUPABASE_URL+'/auth/v1/admin/users/'+wer,{method:'DELETE',headers:admin(env),body:JSON.stringify({should_soft_delete:false})});
 if(!r.ok&&r.status!==404)throw new Error('loeschen '+r.status);return [{ok:true}];
});
