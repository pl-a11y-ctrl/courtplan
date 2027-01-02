// ---------- account and subscription (only in a build with KONTO, see server/README.md; without it nothing here ever asks the
// network). Signing in takes an e-mail address and a code of six digits. What the account may do is decided by the server; the
// app remembers the last answer, so it works in the gym without a network. The screens are not in here.
const KO={key:'courtplan.konto',s:null,busy:null,on:new Set()},FREI=10;
if(KONTO)KO.s=ls.get(KO.key,null);
function koSet(s){KO.s=s;if(s)ls.set(KO.key,s);else try{localStorage.removeItem(KO.key)}catch(e){}koTell()}
function koTell(){for(const f of KO.on)try{f()}catch(e){console.error(e)}}
// one question to the server: {ok,st,d}; st 0 means no connection
async function koAsk(path,body,o={}){
 if(KONTO.intern)return ktUebung(path,body||{},o.token);   // the version to try out: the server is part of the page
 const c=new AbortController(),t=setTimeout(()=>c.abort(),o.ms||20000);
 try{const h={apikey:KONTO.key,'Content-Type':'application/json'};if(o.token)h.Authorization='Bearer '+o.token;
  const r=await fetch(KONTO.url+path,{method:'POST',headers:h,body:JSON.stringify(body||{}),signal:c.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  let d=null;try{d=await r.json()}catch(e){if(r.ok&&r.status!==204)return {ok:false,st:0,d:null}}return {ok:r.ok,st:r.status,d}}
 catch(e){return {ok:false,st:0,d:null}}finally{clearTimeout(t)}
}
const koSess=(d,old)=>({at:String(d.access_token),rt:String(d.refresh_token),exp:Date.now()+num(d.expires_in,3600)*1000,uid:String(d.user.id),email:String(d.user.email||''),abo:null,...(old&&old.uid===d.user.id?{abo:old.abo,gefragt:old.gefragt}:{})});
const koSessOk=d=>!!(d&&typeof d.access_token==='string'&&typeof d.refresh_token==='string'&&d.user&&typeof d.user.id==='string');
// a valid ticket; renewed once for everybody who asks meanwhile (also in another tab). null: no connection, false: sign in again
function koToken(force){
 const s=KO.s;if(!s||s.ende)return Promise.resolve(false);if(!force&&s.exp-Date.now()>60000)return Promise.resolve(s.at);
 const go=async()=>{const now=ls.get(KO.key,null);if(now&&now.uid===s.uid&&now.at!==s.at&&now.exp-Date.now()>60000){KO.s=now;return now.at}
  const r=await koAsk('/auth/v1/token?grant_type=refresh_token',{refresh_token:(now&&now.uid===s.uid?now:s).rt});
  if(!KO.s||KO.s.uid!==s.uid)return false;
  if(r.ok&&koSessOk(r.d)){koSet(koSess(r.d,KO.s));return KO.s.at}
  if(r.st===400||r.st===401||r.st===403){koSet({...KO.s,ende:true});return false}
  return null};
 return KO.busy||(KO.busy=(navigator.locks?navigator.locks.request('courtplan-konto',go):go()).finally(()=>{KO.busy=null}));
}
// a question in the name of the account
async function koCall(path,body,o){
 let t=await koToken();if(t===null)return {ok:false,st:0,d:null};if(!t)return {ok:false,st:401,d:null};
 let r=await koAsk(path,body,{...o,token:t});
 if(r.st===401){t=await koToken(true);if(t===null)return {ok:false,st:0,d:null};if(!t)return r;r=await koAsk(path,body,{...o,token:t})}
 return r;
}
// what the screens say when something did not work
const KOM={netz:'Keine Verbindung. Prüfe dein Internet und versuch es noch einmal.',mail:'Diese E-Mail-Adresse stimmt nicht ganz. Schau noch einmal drauf.',oft:'Gerade wurde schon ein Code verschickt. Warte eine Minute.',
 code:'Der Code stimmt nicht oder ist abgelaufen.',server:'Das hat nicht geklappt. Versuch es gleich noch einmal.',ende:'Bitte melde dich noch einmal an.',
 vergeben:'Dieser Kauf gehört schon zu einem anderen Courtplan-Konto.',kein_kauf:'Google Play hat zu diesem Kauf nichts gefunden.'};
// what people really type or paste: capitals, blanks, „mailto:“, a name around it, a comma or a dot at the end
const koMail=e=>{let s=String(e||'').normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g,'').toLowerCase();const m=/<([^<>]+)>/.exec(s);if(m)s=m[1];return s.replace(/^mailto:/,'').replace(/[.,;]+$/,'')};
const koMailOk=s=>s.length<=254&&/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(s);
// a likely slip: the address that was probably meant, else ''. Only asked, never changed: the odd address may be right.
const KODOM=['gmail.com','googlemail.com','gmx.de','gmx.net','gmx.at','gmx.ch','web.de','t-online.de','outlook.com','outlook.de','hotmail.com','hotmail.de','icloud.com','yahoo.com','yahoo.de','freenet.de','posteo.de','mail.de','live.de','ymail.com','mail.com','gmx.com','aol.com','email.de'];
function koTipp(e){
 const s=koMail(e).replace(/,/g,'.').replace(/@{2,}/,'@').replace(/\.{2,}/g,'.'),i=s.lastIndexOf('@');if(i<1)return '';
 const d=s.slice(i+1),far=(a,b)=>{const M=Array.from({length:a.length+1},(_,x)=>[x]);for(let y=0;y<=b.length;y++)M[0][y]=y;
  for(let x=1;x<=a.length;x++)for(let y=1;y<=b.length;y++){M[x][y]=Math.min(M[x-1][y]+1,M[x][y-1]+1,M[x-1][y-1]+(a[x-1]!==b[y-1]));if(x>1&&y>1&&a[x-1]===b[y-2]&&a[x-2]===b[y-1])M[x][y]=Math.min(M[x][y],M[x-2][y-2]+1)}return M[a.length][b.length]};
 // short names like gmx.de are one letter away from many real ones: there only a changed order or a missing dot counts
 const near=KODOM.includes(d)?d:KODOM.find(k=>far(d,k)===1&&(k.length>7||d.length===k.length-1&&!d.includes('.')||[...d].sort().join()===[...k].sort().join()));
 const t=s.slice(0,i+1)+(near||d);return t!==koMail(e)&&koMailOk(t)?t:'';
}
// the six digits out of whatever was pasted: with blanks, with the whole mail around them, an O for a 0
function koZiffern(c){const s=String(c||'').normalize('NFKC'),m=s.match(/(?<!\d)\d{3}[ -]?\d{3}(?!\d)/);if(m)return m[0].replace(/\D/g,'');
 const t=s.replace(/[\s.-]/g,'').replace(/o/gi,'0').replace(/[il|]/gi,'1');return /^\d{6}$/.test(t)?t:''}
// tapped twice: the second tap waits for the first and gets the same answer
const koEin={};
const koOnce=(k,f)=>koEin[k]||(koEin[k]=f().finally(()=>{delete koEin[k]}));
const koCode=email=>koOnce('code'+koMail(email),()=>koCode1(email)),koLogin=(email,code)=>koOnce('login',()=>koLogin1(email,code)),koDelete=keep=>koOnce('weg',()=>koDelete1(keep)),
 koLogout=keep=>koOnce('ab',()=>koLogout1(keep)),aboKaufen=(plan,art)=>koOnce('kauf',()=>art==='lokal'?lokKaufen1(plan):aboKaufen1(plan));
async function koCode1(email){
 email=koMail(email);if(!koMailOk(email))return 'mail';
 const r=await koAsk('/auth/v1/otp',{email,create_user:true});return r.ok?'':!r.st?'netz':r.st===429?'oft':r.st===422||r.st===400?'mail':'server';
}
async function koLogin1(email,code){
 code=koZiffern(code);if(!code)return 'code';
 const r=await koAsk('/auth/v1/verify',{type:'email',email:koMail(email),token:code});
 if(!r.ok)return !r.st?'netz':r.st>=500?'server':'code';if(!koSessOk(r.d))return 'server';
 koSet(koSess(r.d,KO.s||ls.get(KO.key,null)));await koStand();return '';
}
// what the server says about the subscription
async function koStand(){
 const u=KO.s&&KO.s.uid,r=await koCall('/rest/v1/rpc/konto_stand');if(!r.ok||!r.d||!KO.s||KO.s.uid!==u)return false;
 const a=ioObj(r.d.abo)?r.d.abo:null,bis=a?Date.now()+(num(a.bis)-num(r.d.zeit,Date.now())):0;   // by the clock of this device
 koSet({...KO.s,gefragt:Date.now(),abo:a?{aktiv:a.aktiv===true,plan:a.plan==='monat'?'monat':'jahr',status:String(a.status),bis,probe:a.probe===true}:null});return true;
}
// runs until the end the server named; without a network for at most 30 days after the last answer
const aboAktiv=()=>{const s=KO.s,a=s&&s.abo;return !!(a&&a.aktiv&&a.bis>Date.now()&&Date.now()-num(s.gefragt)<30*864e5)};
// „Nur auf diesem Gerät“: a subscription without an account. No server knows of it: Google Play says on the device whether it
// runs, and the app remembers that for at most 30 days without a network. Nothing is uploaded, so there is no syncing either
const LO={key:'courtplan.lokal',s:null,t:0};if(KONTO)LO.s=ls.get(LO.key,null);
const lokGeht=()=>!!KONTO&&(NATIVE||!!KONTO.uebung||!!KONTO.intern);   // elsewhere there is no way to buy it
const lokAktiv=()=>{const s=LO.s;return !!(KONTO&&s&&num(s.am)>0&&Math.abs(Date.now()-num(s.am))<30*864e5)};
function lokSet(s){LO.s=s;if(s)ls.set(LO.key,s);else try{localStorage.removeItem(LO.key)}catch(e){}koTell()}
async function lokKaufen1(plan){
 if(!NATIVE){if(!lokGeht())return 'server';lokSet({am:Date.now(),weiter:true});return ''}
 let r;try{r=await nat('kaufen',{plan,art:'lokal'},'Abo')}catch(e){return 'server'}
 if(r.stand!=='gekauft')return r.stand==='zu'?'zu':r.stand==='offen'?'offen':'server';
 lokSet({am:Date.now(),weiter:true});if(KO.s)koStand();return ''}
// what Google Play knows: at the start, when the app comes back to the front, and for „Käufe wiederherstellen“. Also finds a
// purchase „Auf allen Geräten“ that has not reached the server yet (paid later, or the connection broke off)
const lokPruefen=()=>koOnce('lok',async()=>{
 if(!aboDa())return lokAktiv();LO.t=Date.now();let r;try{r=await nat('kaeufe',{},'Abo')}catch(e){return lokAktiv()}
 const t=Array.isArray(r&&r.token)?r.token:[];
 if(r&&ioObj(r.lokal))lokSet({am:Date.now(),weiter:r.lokal.weiter!==false});else if(r&&LO.s&&(!t.length||aboAktiv()))lokSet(null);
 if(t.length&&KO.s&&!KO.s.ende&&!aboAktiv())for(const x of t)if(!await aboMelden(x))break;
 return lokAktiv()});
// either of the two: no limit on this device. Syncing and sharing ask for aboAktiv
const aboVoll=()=>aboAktiv()||lokAktiv();
// own entries; the playing systems (only with a subscription) do not count
const aboZahl=()=>COLS.reduce((n,c)=>n+(c==='systems'?0:S[c].filter(o=>o&&!o.sample).length),0);
const aboFrei=(n=1,col='items')=>!KONTO||aboVoll()||(col!=='systems'&&aboZahl()+n<=FREI);
// before something new is made: true = stop, the right page opens and „weiter“ goes on once that is settled
function aboSperre(col,n,weiter){
 if(!KONTO||aboVoll())return false;
 if(!KO.s&&!KT.ohne&&!(col==='systems'&&lokGeht())){ktOpen('mail',{grund:col==='systems'?'system':'speichern',weiter});return true}
 if(aboFrei(n,col))return false;
 ktOpen(aboStart(),{grund:col==='systems'?'system':'voll',weiter,n});return true;
}
// a purchase of the Android app goes to the server, which asks Google
async function aboMelden(token){const r=await koCall('/functions/v1/abo-pruefen',{token},{ms:40000});
 if(!r.ok)return !r.st?'netz':r.st===401?'ende':KOM[r.d&&r.d.fehler]?r.d.fehler:'server';await koStand();abSoon(0);return ''}
// prices, buying and finding earlier purchases: only where Google Play is there (mobil/…/Abo.java). Google shows its own window.
const aboDa=()=>!!KONTO&&!KONTO.intern&&NATIVE;
async function koHash(t){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function aboPreise(){if(KONTO.uebung&&!NATIVE||KONTO.intern)return [['alle','jahr',119.99,KO.s&&KO.s.abo?0:14],['alle','monat',11.99,0],['lokal','jahr',59.99,LO.s?0:14],['lokal','monat',5.99,0]].map(([art,plan,betrag,probe])=>({art,plan,betrag,probe,waehrung:'EUR',preis:String(betrag).replace('.',',')+' €'}));if(!aboDa())return null;try{const r=await nat('preise',{},'Abo');return Array.isArray(r.plaene)?r.plaene.filter(p=>p.plan==='monat'||p.plan==='jahr').map(p=>({...p,art:p.art==='lokal'?'lokal':'alle'})):null}catch(e){return null}}
// '' done, 'zu' closed by the person, 'offen' paid later (the purchase reports itself), else a message
async function aboKaufen1(plan){if(KONTO.intern&&KO.s)return aboMelden(`uebung-${plan==='jahr'&&!KO.s.abo?'probe':plan}-${uid()}`);if(!aboDa()||!KO.s)return 'server';let r;try{r=await nat('kaufen',{plan,art:'alle',konto:await koHash(KO.s.uid)},'Abo')}catch(e){return 'server'}
 return r.stand==='gekauft'?aboMelden(r.token):r.stand==='zu'?'zu':r.stand==='offen'?'offen':'server'}
async function aboHolen(){if(!aboDa()||!KO.s)return 'kein_kauf';let r;try{r=await nat('kaeufe',{},'Abo')}catch(e){return 'server'}
 let e='kein_kauf';for(const t of r.token||[]){e=await aboMelden(t);if(!e)return ''}return e}
// keep: the entries stay on this device; else it is empty afterwards
async function koLogout1(keep){const s=KO.s;if(s&&!s.ende){const t=await koToken();if(t)await koAsk('/auth/v1/logout?scope=local',{},{token:t,ms:5000})}await abLeave(keep);koSet(null)}
async function koDelete1(keep){const r=await koCall('/functions/v1/konto-loeschen',{sicher:true},{ms:40000});if(!r.ok)return !r.st?'netz':r.st===401?'ende':'server';await abLeave(keep);koSet(null);return ''}
