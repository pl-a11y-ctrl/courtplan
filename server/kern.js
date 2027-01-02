// What the database functions do (supabase/migrations), again in memory: for the practice server. server/test/regeln-test.js runs
// the same cases against this and against a real Postgres, so the two cannot drift apart.
const COLS=['items','plans','videos','systems','prefs'];
const same=(a,b)=>canon(a)===canon(b);
const canon=v=>v&&typeof v==='object'?Array.isArray(v)?'['+v.map(canon).join()+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join()+'}':JSON.stringify(v===undefined?null:v);
const pub=e=>({col:e.col,id:e.id,rev:e.rev,at:e.at,del:e.del,data:e.data});
class Kern{
 constructor(){this.k=new Map();this.a=new Map()}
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
 weg(u){this.k.delete(u);this.a.delete(u)}
}
if(typeof module!=='undefined')module.exports={Kern,canon};
