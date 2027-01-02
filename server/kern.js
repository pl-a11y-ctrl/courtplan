// What the database functions do (supabase/migrations), again in memory: for the practice server. server/test/regeln-test.js runs
// the same cases against this and against a real Postgres, so the two cannot drift apart.
const COLS=['items','plans','videos','systems','prefs'];
const same=(a,b)=>canon(a)===canon(b);
const canon=v=>v&&typeof v==='object'?Array.isArray(v)?'['+v.map(canon).join()+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join()+'}':JSON.stringify(v===undefined?null:v);
const pub=e=>({col:e.col,id:e.id,rev:e.rev,at:e.at,del:e.del,data:e.data});
const suchText=t=>String(t||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/&/g,' ').replace(/ and /g,' ').replace(/[^a-z0-9]+/g,' ').trim();
class Kern{
 constructor(){this.k=new Map();this.a=new Map();this.d=[];this.p=new Map();this.m=[];this.b=[]}   // entries, subscriptions, drills, coaches, reports, hidden coaches
 konto(u){if(!this.k.has(u))this.k.set(u,{stand:0,e:new Map()});return this.k.get(u)}
 aktiv(u){const a=this.a.get(u);return !!a&&a.bis>Date.now()&&['aktiv','gekuendigt','zahlung_offen'].includes(a.status)}
 pull(u,seit,anzahl=200){const K=this.konto(u),s=Math.max(0,+seit||0),n=Math.min(500,Math.max(1,anzahl)),L=[...K.e.values()].filter(e=>e.rev>s).sort((a,b)=>a.rev-b.rev).slice(0,n),l=L.length?L[L.length-1].rev:null;
  return {eintraege:L.map(pub),stand:l??s,mehr:(l??K.stand)<K.stand}}
 push(u,list){
  if(!Array.isArray(list)||list.length>100)throw new Error('ungueltig');
  const K=this.konto(u),darf=this.aktiv(u),out=[];
  for(const a of list){const r={col:a.col??null,id:a.id??null},weg=!!a.del,add=o=>out.push({...r,...o});
   if(!COLS.includes(a.col)||typeof a.id!=='string'||!a.id||a.id.length>120||(!weg&&(!a.data||typeof a.data!=='object'||Array.isArray(a.data)))){add({fehler:'ungueltig'});continue}
   const k=a.col+'/'+a.id,old=K.e.get(k);
   if(old&&old.del===weg&&(weg||same(old.data,a.data))){add({rev:old.rev});continue}
   if(!old&&weg){add({rev:0});continue}
   if(!weg&&!darf){add({fehler:'abo'});continue}
   if(old&&old.rev!==(a.rev||0)){add({konflikt:pub(old)});continue}
   if(!weg&&new TextEncoder().encode(JSON.stringify(a.data)).length>1e6){add({fehler:'gross'});continue}
   if(!weg&&(!old||old.del)&&[...K.e.values()].filter(e=>!e.del).length>=5000){add({fehler:'voll'});continue}
   K.e.set(k,{col:a.col,id:a.id,rev:++K.stand,at:Math.min(Math.max(a.at||0,0),Date.now()+3e5),del:weg,data:weg?null:a.data});add({rev:K.stand})}
  return {ergebnis:out,stand:K.stand}}
 stand(u){const a=this.a.get(u),K=this.konto(u);return {zeit:Date.now(),eintraege:[...K.e.values()].filter(e=>!e.del&&e.col!=='prefs').length,abo:a?{aktiv:this.aktiv(u),plan:a.plan,status:a.status,bis:a.bis,probe:!!a.probe}:null}}
 abo(u,plan,status,bis,probe,hash){
  const own=[...this.a].find(([,a])=>a.hash===hash);if(!u&&!own)return 'unbekannt';if(u&&own&&own[0]!==u)return 'vergeben';u=u||own[0];
  const old=this.a.get(u);if(!old||old.hash===hash||bis>=old.bis)this.a.set(u,{plan,status,bis,probe,hash});return 'ok'}
 weg(u){this.k.delete(u);this.a.delete(u);this.p.delete(u);const D=this.d.filter(d=>d.u===u).map(d=>d.id);this.d=this.d.filter(d=>d.u!==u);this.m=this.m.filter(m=>m.u!==u&&!D.includes(m.d));this.b=this.b.filter(b=>b.u!==u&&b.a!==u)}
 // the exchange (20270102010000_austausch.sql)
 prof(u){if(!this.p.has(u))this.p.set(u,{name:null,regeln:false,vertraut:false,gesperrt:false});return this.p.get(u)}
 karte(d,u,ganz){const {desc,points,diagram,...r}=d.daten,own=d.u===u;return {id:d.id,name:this.prof(d.u).name,mein:own,geholt:d.geholt,am:d.am,daten:ganz?d.daten:{...r,diagram:{court:diagram?diagram.court:null,frames:[diagram?diagram.frames[0]:null]}},...(own?{stand:d.stand,quelle:d.quelle}:{})}}
 austausch_liste(u,p){const n=Math.min(50,Math.max(1,p.anzahl??24)),ab=Math.max(0,p.ab||0),W=suchText(String(p.suche||'').slice(0,200)).split(' ').filter(Boolean);
  const L=this.d.filter(d=>d.stand==='offen'&&(!p.art||d.daten.kind===p.art)&&(!p.kat||d.daten.cat===p.kat)&&(!Array.isArray(p.stufen)||p.stufen.includes(d.daten.level))&&!this.b.some(b=>b.u===u&&b.a===d.u)&&W.every(w=>d.suche.includes(w)))
   .sort((a,b)=>(p.sort==='beliebt'?b.geholt-a.geholt:0)||b.am-a.am||(a.id<b.id?-1:1));return {drills:L.slice(ab,ab+n).map(d=>this.karte(d,u)),mehr:L.length>ab+n}}
 austausch_holen(u,p){const d=this.d.find(d=>d.id===p.id&&(d.stand==='offen'||d.u===u));if(!d)return {fehler:'weg'};if(p.nehmen&&d.u!==u)d.geholt++;return {drill:this.karte(d,u,true)}}
 austausch_teilen(u,p){if(!this.aktiv(u))return {fehler:'abo'};const k=this.prof(u),x=p.daten,nm=String(p.name||'').replace(/\s+/g,' ').trim(),q=p.quelle,s=(v,n)=>String(v??'').slice(0,n);
  if(k.gesperrt)return {fehler:'gesperrt'};if(p.regeln!==true&&!k.regeln)return {fehler:'regeln'};if(nm.length<2||nm.length>40||/@|https?:|www\.|[0-9]{5}/i.test(nm))return {fehler:'name'};
  if(!x||typeof x!=='object'||Array.isArray(x)||typeof q!=='string'||!q||q.length>120||!s(x.title,999).trim()||!['drill','play','action'].includes(x.kind)||!x.diagram||!Array.isArray(x.diagram.frames)||!x.diagram.frames.length)return {fehler:'ungueltig'};
  const r={kind:x.kind,title:s(x.title,1e4).trim().slice(0,120),cat:s(x.cat,80),level:s(x.level,40),players:s(x.players,40),minutes:typeof x.minutes==='number'?x.minutes:10,desc:s(x.desc,4000),points:Array.isArray(x.points)?x.points:[],diagram:x.diagram};
  if(new TextEncoder().encode(JSON.stringify(r)).length>120000)return {fehler:'gross'};
  let d=this.d.find(d=>d.u===u&&d.quelle===q);const own=this.d.filter(d=>d.u===u);if(d&&d.stand==='gesperrt')return {fehler:'gesperrt'};if(!d&&(own.length>=500||own.filter(d=>d.am>Date.now()-864e5).length>=20))return {fehler:'viele'};
  k.name=nm;k.regeln=true;const stand=this.frei||(k.vertraut&&(!d||d.stand==='offen'))?'offen':'neu';
  if(!d)this.d.push(d={id:crypto.randomUUID(),u,quelle:q,geholt:0,am:Date.now()});Object.assign(d,{stand,daten:r,suche:suchText([r.title,r.cat,r.desc,nm].join(' '))});return {id:d.id,stand}}
 austausch_meine(u){const k=this.prof(u);return {name:k.name,regeln:k.regeln,drills:this.d.filter(d=>d.u===u).sort((a,b)=>b.am-a.am||(a.id<b.id?-1:1)).map(d=>this.karte(d,u))}}
 austausch_weg(u,p){const d=this.d.find(d=>d.u===u&&d.id===p.id);if(d&&d.stand==='gesperrt'){d.daten={};d.suche=''}else if(d){this.d=this.d.filter(x=>x!==d);this.m=this.m.filter(m=>m.d!==d.id)}return {ok:true}}
 austausch_melden(u,p){if(!['kopiert','person','unpassend','falsch','anderes'].includes(p.grund))return {fehler:'ungueltig'};const d=this.d.find(d=>d.id===p.id&&d.u!==u);if(!d)return {fehler:'weg'};
  if(!this.m.some(m=>m.d===d.id&&m.u===u))this.m.push({d:d.id,u,grund:p.grund,text:String(p.text||'').slice(0,1000),ok:false});if(d.stand==='offen'&&this.m.filter(m=>m.d===d.id&&!m.ok).length>=3)d.stand='neu';return {ok:true}}
 austausch_ausblenden(u,p){if(p.alle){this.b=this.b.filter(b=>b.u!==u);return {ok:true}}const d=this.d.find(d=>d.id===p.id&&d.u!==u);if(!d)return {fehler:'weg'};if(p.zurueck){this.b=this.b.filter(b=>b.u!==u||b.a!==d.u);return {ok:true}}if(!this.b.some(b=>b.u===u&&b.a===d.u))this.b.push({u,a:d.u});return {ok:true}}
 entscheiden(id,frei,autor){const d=this.d.find(d=>d.id===id);if(!d)return 'unbekannt';d.stand=frei?'offen':'gesperrt';for(const m of this.m)if(m.d===id)m.ok=true;const k=this.prof(d.u);k.vertraut=!!frei;if(autor){k.gesperrt=true;for(const x of this.d)if(x.u===d.u)x.stand='gesperrt'}return 'ok'}
}
if(typeof module!=='undefined')module.exports={Kern,canon};
