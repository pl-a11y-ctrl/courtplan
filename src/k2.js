// ---------- syncing: every change is on the device first. Each write notes in the same step that it still has to go up (ab:out:…),
// so nothing is forgotten when the app closes. Then: fetch what is new (each entry has a number, ab:rev:…), sort out what was
// changed on both sides, send the own changes. Changed twice: the newer one wins, the other stays as a copy. Deleting
// loses against a change made elsewhere at the same time, so nothing disappears. Video files never take part.
const AB={st:'aus',cur:0,rev:new Map(),out:new Map(),run:null,t:0,fehl:0,zuletzt:0,voll:false,kaputt:0};
const abAn=()=>!!(KONTO&&KO.s);
const abFix={items:ioItem,plans:ioPlan,videos:ioVideo,systems:ioSystem},abKey=(c,id)=>c+'/'+id;
// fremd: another account than before, see abFremd · aus: not signed in · ok · laeuft · wartet: no connection · pause: no subscription · anmelden · fehler
function abState(st){if(AB.st===st)return;AB.st=st;koTell()}
const abOffen=()=>AB.out.size;
function abMark(k,del){const e={at:Date.now(),n:uid(),...(del?{del:true}:{})};AB.out.set(k,e);if(AB.neu)AB.neu.set(k,e);return e}
function abSave(col,id,obj,del){const k=abKey(col,id),e=abMark(k,del);abSoon();
 return idb.tx([col,'meta'],'readwrite',t=>{const s=t.objectStore(col);if(del)s.delete(id);else s.put(obj);t.objectStore('meta').put(e,'ab:out:'+k)})}
// the view settings travel as one entry
function abHud(){if(!abAn()||dev.state!=='idb')return;const k='prefs/hud',e=abMark(k);idb.tx(['meta'],'readwrite',t=>{t.objectStore('meta').put(e,'ab:out:'+k)});abSoon()}
async function abLoad(){const m=new Map(),neu=AB.neu=new Map();   // neu: changes made while this reads
 const ok=await idb.tx(['meta'],'readonly',t=>{const q=t.objectStore('meta').openCursor(IDBKeyRange.bound('ab:','ab;'));q.onsuccess=()=>{const c=q.result;if(c){m.set(c.key,c.value);c.continue()}}});AB.neu=null;if(!ok)return false;
 AB.uid=m.get('ab:uid')||null;AB.cur=num(m.get('ab:cur'));AB.rev=new Map();AB.out=new Map();
 for(const [k,v] of m)if(k.startsWith('ab:rev:'))AB.rev.set(k.slice(7),v);else if(k.startsWith('ab:out:'))AB.out.set(k.slice(7),v);
 for(const [k,e] of neu)AB.out.set(k,e);return true}
const abWipe=t=>t.objectStore('meta').delete(IDBKeyRange.bound('ab:','ab;'));
// signed in for the first time on this device, or with another account: everything here counts as new for the account
async function abAdopt(){
 const u=KO.s.uid;AB.cur=0;AB.rev=new Map();AB.out=new Map();AB.uid=u;
 for(const c of COLS)for(const o of S[c])if(o&&!o.sample)AB.out.set(abKey(c,o.id),{at:ioUpd(o),n:uid()});
 if(num(HUD.at))AB.out.set('prefs/hud',{at:num(HUD.at),n:uid()});
 return idb.tx(['meta'],'readwrite',t=>{abWipe(t);const m=t.objectStore('meta');m.put(u,'ab:uid');for(const [k,e] of AB.out)m.put(e,'ab:out:'+k)})}
// mit: the entries here come along into this account · sonst: they leave this device (what the other account has up there stays)
async function abFremd(mit){if(AB.st!=='fremd')return;if(mit){if(!await abAdopt())return;}
 else{await abLeave(false);if(!await abAdopt())return}
 return abSync()}
async function abLeave(keep){
 clearTimeout(AB.t);AB.weg=true;try{await AB.run}catch(e){}await devFlush();
 const ok=dev.state!=='idb'||await idb.tx([...COLS,'meta'],'readwrite',t=>{abWipe(t);if(!keep)for(const c of COLS)t.objectStore(c).clear()});
 AB.rev=new Map();AB.out=new Map();AB.cur=0;AB.uid=null;AB.weg=false;AB.zuletzt=0;abState('aus');
 if(!keep&&ok){for(const c of COLS)S[c]=[];ls.set(LSK,{});for(const c of COLS)refresh(c);vfClean()}
}
// the same content? (the time of the change alone is no difference)
const abCanon=v=>v&&typeof v==='object'?Array.isArray(v)?'['+v.map(abCanon).join()+']':'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+abCanon(v[k])).join()+'}':JSON.stringify(v===undefined?null:v);
const abGleich=(c,a,b)=>{const f=o=>{const x=clone(o);delete x.updated;delete x.updatedAt;delete x.active;return abCanon(x)};const n=abFix[c](clone(a));return !!n&&f(n)===f(b)};
// takes over what the server sent, all in one step with the new counter
async function abTake(list,cur){
 const all=await idb.all();if(!all)return false;
 const ops=[],seen=new Set();let hud=null;
 const own=(c,id)=>S[c].find(o=>o.id===id)||all[c].find(o=>o.id===id);
 const out=(k,e)=>{if(e){AB.out.set(k,e);ops.push(t=>t.objectStore('meta').put(e,'ab:out:'+k))}else if(AB.out.delete(k))ops.push(t=>t.objectStore('meta').delete('ab:out:'+k))};
 const write=(c,o)=>{upsert(S[c],o);const x=clone(o);ops.push(t=>t.objectStore(c).put(x));seen.add(c)};
 for(const r of Array.isArray(list)?list:[]){
  if(!ioObj(r)||!ioId(r.id)||!(r.col==='prefs'||COLS.includes(r.col)))continue;
  const c=r.col,k=abKey(c,r.id),e=AB.out.get(k),rev=num(r.rev);
  if(rev<=num(AB.rev.get(k)))continue;   // known: an own change coming back
  const num1=()=>{AB.rev.set(k,rev);ops.push(t=>t.objectStore('meta').put(rev,'ab:rev:'+k))};
  if(c==='prefs'){num1();const d=r.data;if(r.id==='hud'&&ioObj(d)&&num(d.at)>num(HUD.at)){hud=d;out(k)}continue}
  const n=r.del?null:abFix[c](r.data);
  if(!r.del&&(!n||n.id!==r.id)){num1();AB.kaputt++;console.warn('Courtplan: Eintrag vom Server nicht lesbar',k);continue}
  const mine=own(c,r.id);num1();
  if(!e||(e.del&&r.del)){   // untouched here
   if(r.del){if(mine){S[c]=S[c].filter(o=>o.id!==r.id);const id=r.id;ops.push(t=>t.objectStore(c).delete(id));seen.add(c)}}
   else if(!mine||!abGleich(c,mine,n)||ioUpd(mine)!==ioUpd(n))write(c,n);
   out(k);continue}
  if(r.del){if(!mine)out(k);continue}   // deleted there, changed here: stays and goes up again
  if(e.del||!mine){write(c,n);out(k);continue}   // deleted here, changed there: comes back
  if(abGleich(c,mine,n)){write(c,n);out(k);continue}
  const win=e.at>num(r.at),lose=clone(win?n:mine),id=(c==='videos'?'v':'')+uid(),now=Date.now();
  Object.assign(lose,{id,title:((lose.title||'').slice(0,190)+' (Kopie)').trim(),...(c==='videos'?{updatedAt:now}:{updated:now}),...(c==='systems'?{active:0}:{})});
  if(!win){write(c,n);out(k)}
  write(c,lose);out(abKey(c,id),{at:now,n:uid()});AB.kopien=num(AB.kopien)+1;
 }
 if(cur!==undefined){AB.cur=cur;ops.push(t=>t.objectStore('meta').put(cur,'ab:cur'))}
 const ok=!ops.length||await idb.tx([...COLS,'meta'],'readwrite',t=>{for(const f of ops)f(t)});
 if(!ok)await abLoad();   // not written: the counter on the device still knows what is missing
 if(hud)hudTake(hud);for(const c of seen)refresh(c);
 return ok;
}
async function abPush(){
 const abo=aboAktiv(),todo=[...AB.out].filter(([,e])=>!e.fehler&&(abo||e.del));if(!todo.length)return {n:0};
 const all=await idb.all();if(!all)return {st:'fehler'};
 const list=[],was=[];let size=0;
 for(const [k,e] of todo){const i=k.indexOf('/'),col=k.slice(0,i),id=k.slice(i+1),d=e.del?null:col==='prefs'?{hud:clone(HUD),at:num(HUD.at)}:all[col].find(o=>o.id===id);
  if(!e.del&&!d){AB.out.delete(k);idb.tx(['meta'],'readwrite',t=>{t.objectStore('meta').delete('ab:out:'+k)});continue}
  const a={col,id,rev:num(AB.rev.get(k)),at:e.at,...(e.del?{del:true}:{data:d})},len=JSON.stringify(a).length;
  if(list.length&&(size+len>800000||list.length>=50))break;size+=len;list.push(a);was.push([k,e])}
 if(!list.length)return {n:0};
 const r=await koCall('/rest/v1/rpc/sync_push',{aenderungen:list},{ms:60000});
 if(!r.ok||!r.d||!Array.isArray(r.d.ergebnis))return {st:abWhy(r)};
 const ops=[],konf=[];let n=0,pause=false;
 r.d.ergebnis.forEach((x,i)=>{const w=was[i];if(!w||!ioObj(x))return;const [k,e]=w;
  if(ioObj(x.konflikt)){konf.push(x.konflikt);n++;return}
  if(x.fehler==='abo'){pause=true;return}
  const cur=AB.out.get(k);
  if(x.fehler){if(cur===e){e.fehler=String(x.fehler);ops.push(t=>t.objectStore('meta').put(e,'ab:out:'+k))}return}
  n++;if(num(x.rev)){const v=num(x.rev);AB.rev.set(k,v);ops.push(t=>t.objectStore('meta').put(v,'ab:rev:'+k))}
  if(cur===e){AB.out.delete(k);ops.push(t=>t.objectStore('meta').delete('ab:out:'+k))}});   // changed again meanwhile: stays
 if(ops.length&&!await idb.tx(['meta'],'readwrite',t=>{for(const f of ops)f(t)}))return {st:'fehler'};
 if(konf.length&&!await abTake(konf))return {st:'fehler'};
 if(pause){await koStand();return {st:'pause'}}
 return {n};
}
const abWhy=r=>!r.st?'wartet':r.st===401?'anmelden':r.st===429||r.st>=500?'wartet':'fehler';
async function abWork(){
 const u=KO.s.uid;await devFlush();if(!await abLoad())return 'fehler';
 // what is here belongs to another account (signed in again with a different address): nothing moves before the person decides
 if(AB.uid&&AB.uid!==u)return 'fremd';
 if(AB.uid!==u&&!await abAdopt())return 'fehler';
 if(!KO.s.gefragt||Date.now()-KO.s.gefragt>36e5||!aboAktiv())await koStand();
 for(let round=0;round<200;round++){
  if(AB.weg||!KO.s||KO.s.uid!==u)return 'aus';
  for(;;){const r=await koCall('/rest/v1/rpc/sync_pull',{seit:AB.cur,anzahl:200},{ms:60000});if(!r.ok||!r.d)return abWhy(r);
   if(AB.weg||!KO.s||KO.s.uid!==u)return 'aus';
   const to=num(r.d.stand);if(!await abTake(r.d.eintraege,Math.max(to,AB.cur)))return 'fehler';if(r.d.mehr!==true)break}
  const p=await abPush();if(p.st)return p.st;if(!p.n)break;
 }
 return [...AB.out.values()].some(e=>e.fehler)?'fehler':aboAktiv()?'ok':'pause';
}
// one run at a time, also across tabs
function abSync(){
 if(!abAn()||dev.state!=='idb')return Promise.resolve();if(AB.run){AB.noch=true;return AB.run}
 clearTimeout(AB.t);AB.t=0;abState('laeuft');
 const go=async()=>{let st;try{st=await abWork()}catch(e){console.error(e);st='fehler'}return st};
 AB.run=(navigator.locks?navigator.locks.request('courtplan-abgleich',go):go()).then(st=>{AB.run=null;if(!abAn())st='aus';
  if(st==='ok'||st==='pause'||st==='fremd'){AB.fehl=0;AB.zuletzt=Date.now()}else AB.fehl++;abState(st);
  if(AB.noch){AB.noch=false;abSoon(50)}else if(st==='wartet')abSoon(Math.min(300000,4000*2**Math.min(AB.fehl,7)))});
 return AB.run;
}
function abSoon(ms=2500){if(!abAn())return;if(AB.run){AB.noch=true;return}clearTimeout(AB.t);AB.t=setTimeout(abSync,ms)}
// signed in: first connection of this device
async function abLogin(){await abSync();return AB.st}
function abStart(){
 if(!KONTO)return;
 addEventListener('online',()=>abSoon(300));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-AB.zuletzt>15000)abSoon(300)});
 setInterval(()=>{if(!document.hidden)abSoon(0)},90000);
 // another window signed in, renewed its ticket, or signed out: then this one starts afresh, it may show what is gone by now
 addEventListener('storage',e=>{if(e.key!==KO.key&&e.key!==null)return;const was=KO.s&&KO.s.uid;KO.s=ls.get(KO.key,null);koTell();if(was&&(!KO.s||KO.s.uid!==was))location.reload();else abSoon(500)});
 hudRef={set(){abHud();return Promise.resolve()}};
 abLoad().then(()=>{if(abAn())abSync()});
}
// the checks and the practice server reach in here; a build for a real server has no such door
if(KONTO&&KONTO.uebung)window.courtplanUebung={KO,AB,S,koMail,koTipp,koZiffern,abFremd,HUD:()=>HUD,put,drop,koCode,koLogin,koLogout,koDelete,koStand,aboAktiv,aboZahl,aboFrei,aboVoll,aboMelden,LO,lokAktiv,lokPruefen,aboPreise,aboKaufen,aboHolen,abSync,abLogin,abOffen,ktOpen,ktIntro,hudSet:f=>{f(HUD);hudChanged()}};
