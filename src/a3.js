// ---------- storage: in Claude the private account space when available, the browser otherwise;
// the app keeps everything on the device: IndexedDB, or localStorage where there is none
const S={items:[],plans:[],videos:[],systems:[]};
const LSK='courtplan.data.v1',COLS=['items','plans','videos','systems'];
const asS=d=>Object.fromEntries(COLS.map(c=>[c,Array.isArray(d&&d[c])?d[c]:[]]));
Object.assign(S,asS(ls.get(LSK,{})));
const st={mode:'connecting',cols:null,over:new Map(),chains:{},timers:{}};
const STXT={connecting:'Verbinde…',cloud:'In deinem Konto gespeichert',local:'Nur in diesem Browser gespeichert',slow:'Konto gerade nicht erreichbar',error:'Speichern im Konto nicht möglich',device:'Auf diesem Gerät gespeichert'};
// IndexedDB „courtplan“: one store per list (key id) and „meta“ (migrated: the old localStorage data has moved in).
// Every call resolves, never throws: false or null when it did not work.
const idb={db:null,
 open(){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;clearTimeout(tm);res(v)}else if(v&&idb.db){idb.db.close();idb.db=null}};
  const tm=setTimeout(()=>fin(false),3000);
  const go=ver=>{let r;try{r=ver?indexedDB.open('courtplan',ver):indexedDB.open('courtplan')}catch(e){fin(false);return}
   r.onupgradeneeded=()=>{const d=r.result;for(const c of COLS)if(!d.objectStoreNames.contains(c))d.createObjectStore(c,{keyPath:'id'});if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta')};
   r.onsuccess=()=>{const d=r.result;
    if([...COLS,'meta'].every(c=>d.objectStoreNames.contains(c))){idb.db=d;d.onversionchange=()=>{d.close();if(idb.db===d)idb.db=null};fin(true)}
    else{const v=d.version+1;d.close();if(ver)fin(false);else go(v)}};   // a database without the stores: add them once
   r.onerror=()=>fin(false)};
  try{if(!window.indexedDB){fin(false);return}}catch(e){fin(false);return}
  go(0)})},
 tx(cols,mode,fn){return new Promise(res=>{let t;
  try{t=idb.db.transaction(cols,mode);fn(t);t.oncomplete=()=>res(true);t.onerror=t.onabort=()=>res(false)}
  catch(e){try{t&&t.abort()}catch(_){}res(false)}})},
 async all(){const o={};return await idb.tx(COLS,'readonly',t=>{for(const c of COLS){const q=t.objectStore(c).getAll();q.onsuccess=()=>{o[c]=q.result}}})?asS(o):null},
 put:(c,obj)=>idb.tx([c],'readwrite',t=>{t.objectStore(c).put(obj)}),
 del:(c,id)=>idb.tx([c],'readwrite',t=>{t.objectStore(c).delete(id)}),
 replace:data=>idb.tx(COLS,'readwrite',t=>{for(const c of COLS){const s=t.objectStore(c);s.clear();for(const o of data[c])s.put(o)}}),
 async meta(k,v){if(v!==undefined)return idb.tx(['meta'],'readwrite',t=>{t.objectStore('meta').put(v,k)});
  let r;return await idb.tx(['meta'],'readonly',t=>{const q=t.objectStore('meta').get(k);q.onsuccess=()=>{r=q.result}})?r:undefined}
};
// where the app writes: 'opening' (changes wait in q), 'idb', or 'ls'
const dev={state:'opening',q:[],asked:false,pend:new Set(),ready:null};
const saveLocal=()=>ls.set(LSK,S);
function saveFail(){toast('Speichern auf diesem Gerät fehlgeschlagen. Bitte exportieren',{label:'Exportieren',fn:expAll})}
function devSave(col,id,obj,del){
 if(dev.state==='opening'){dev.q.push({col,id,obj,del});return}
 if(dev.state==='idb'){const pr=(abAn()?abSave(col,id,obj,del):del?idb.del(col,id):idb.put(col,obj)).then(ok=>{if(ok)devKeep();else saveFail()});dev.pend.add(pr);pr.finally(()=>dev.pend.delete(pr))}
 else if(saveLocal())devKeep();else saveFail();
}
// every write that has started is finished (the app waits for this before it reloads itself)
function devFlush(){return Promise.resolve(dev.ready).then(()=>Promise.all([...dev.pend])).then(()=>{},()=>{})}
// after the first save the app asks the browser to keep its storage (so it is not cleared when space runs short)
function devKeep(){if(dev.asked)return;dev.asked=true;try{const p=navigator.storage&&navigator.storage.persist&&navigator.storage.persist();p&&p.catch&&p.catch(()=>{})}catch(e){}}
// the app's start: IndexedDB when it opens; the first time, the localStorage data moves in (the old copy stays)
async function deviceStore(){
 const okId=o=>o&&(typeof o.id==='string'&&o.id||typeof o.id==='number');
 let to='ls';
 if(await idb.open()){
  if(await idb.meta('migrated')===true){const d=await idb.all();if(d){Object.assign(S,d);to='idb'}}
  else{for(const c of COLS)S[c]=S[c].filter(o=>o&&typeof o==='object').map(o=>okId(o)?o:{...o,id:uid()});
   const ids=c=>S[c].map(o=>String(o.id)).sort().join('\n');
   if(await idb.replace(S)){const d=await idb.all();
    if(d&&COLS.every(c=>d[c].map(o=>String(o.id)).sort().join('\n')===ids(c))&&await idb.meta('migrated',true))to='idb'}}
 }
 dev.state=to;
 const q=dev.q.splice(0);
 for(const e of q){if(e.del)S[e.col]=S[e.col].filter(x=>x.id!==e.id);else upsert(S[e.col],clone(e.obj));devSave(e.col,e.id,e.obj,e.del)}
}
function setStatus(m){st.mode=m;const el=$('#status');el.dataset.m=m;el.title=STXT[m];el.firstChild.textContent=STXT[m]}
function upsert(arr,o){const i=arr.findIndex(x=>x.id===o.id);if(i<0)arr.unshift(o);else arr[i]=o}
function put(col,obj,delay=0){upsert(S[col],obj);commitDoc(col,obj.id,clone(obj),false,delay)}
function drop(col,id){S[col]=S[col].filter(x=>x.id!==id);commitDoc(col,id,null,true,0)}
function commitDoc(col,id,obj,del,delay){
 if(APP_MODE==='app'){devSave(col,id,obj,del);return}
 saveLocal();
 if(st.mode==='local')return;
 const k=col+'/'+id;st.over.set(k,{col,id,obj,del,tries:0});
 if(st.cols)schedule(k,delay);
}
function schedule(k,delay){
 clearTimeout(st.timers[k]);
 st.timers[k]=setTimeout(()=>{
  st.chains[k]=(st.chains[k]||Promise.resolve()).then(async()=>{
   const e=st.over.get(k);if(!e)return;
   try{const ref=st.cols[e.col].doc(e.id);if(e.del)await ref.delete();else await ref.set(e.obj);if(st.over.get(k)===e)st.over.delete(k)}
   catch(err){const code=err&&err.code;
    if(code==='unavailable'&&e.tries++<2){schedule(k,1500+Math.random()*1500);return}
    toast(code==='quota_exceeded'?'Speicher voll. Bitte alte Einträge löschen':'Speichern im Konto fehlgeschlagen. Die Änderung bleibt in diesem Browser')}
  });
 },delay);
}
async function connect(){
 for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,150));
 const C=window.claude;
 if(!C||!C.use){setStatus('local');return}
 let db=null,user=null,id=null;
 try{[db,user]=await Promise.all([C.use('db'),C.use('user')])}catch(e){}
 try{id=user?await user.id():null}catch(e){}
 if(!db||!id){setStatus('local');return}
 let cols;
 try{const base='data/users/'+id+'/lists/';cols={items:db.collection(base+'items'),plans:db.collection(base+'plans'),videos:db.collection(base+'videos'),systems:db.collection(base+'systems')};hudConnect(db.collection(base+'prefs'))}catch(e){setStatus('local');return}
 const got={};
 const timer=setTimeout(()=>{if(!(got.items&&got.plans))setStatus('slow')},10000);
 for(const col of COLS){
  cols[col].onSnapshot(snap=>{
   const list=snap.docs.map(d=>{const o=clone(d.data()||{});o.id=d.id;return o});
   for(const e of st.over.values())if(e.col===col){const i=list.findIndex(x=>x.id===e.id);
    if(e.del){if(i>=0)list.splice(i,1)}else if(i>=0)list[i]=clone(e.obj);else list.unshift(clone(e.obj))}
   S[col]=list;saveLocal();refresh(col);
   if(!snap.metadata.fromCache&&!got[col]){got[col]=true;if(got.items&&got.plans){clearTimeout(timer);setStatus('cloud')}}
  },()=>{if(col==='videos'||col==='systems')return;clearTimeout(timer);setStatus('error')});
 }
 st.cols=cols;
 for(const k of st.over.keys())schedule(k,0);
}
// ---------- export and import: one JSON file with the own entries, plans, video drawings and playing systems
// (never the video files, never the examples older versions had)
const IOF=1,IO_MAX=20*1024*1024;
const ioName=t=>String(t||'').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'-').replace(/\s+/g,' ').trim().slice(0,80)||'courtplan';
function expData(sel){
 const pick=c=>{const w=sel?(sel[c]||[]):null;return S[c].filter(o=>o&&!o.sample&&(!w||w.includes(o.id))).map(o=>clone(o))};
 const items=pick('items'),plans=pick('plans'),videos=pick('videos'),systems=pick('systems');
 if(sel){// a plan or a system takes along the own entries it uses
  const need=new Set([...plans.flatMap(p=>(Array.isArray(p.blocks)?p.blocks:[]).map(b=>b&&b.itemId)),...systems.flatMap(syItems)]);
  for(const o of S.items)if(o&&!o.sample&&need.has(o.id)&&!items.some(i=>i.id===o.id))items.push(clone(o))}
 return {app:'courtplan',format:IOF,exported:new Date().toISOString(),items,plans,videos,systems};
}
// a file leaves the app: on phones and tablets through the share menu when it takes files, else as a download.
// Throws {code:'declined'} when the person closes the share menu.
async function appSave(blob,filename){
 if(NATIVE)return natSave(blob,filename);
 let file=null;try{file=new File([blob],filename,{type:blob.type||'application/octet-stream'})}catch(e){}
 if(file&&matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.share){
  let can=false;try{can=navigator.canShare({files:[file]})}catch(e){}
  if(can){try{await navigator.share({files:[file],title:filename});return}
   catch(e){if(e&&e.name==='AbortError'){const x=new Error('declined');x.code='declined';throw x}}}}
 const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=filename;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
// in Claude through Claude's downloads; true when the file went out
async function fileOut(blob,filename){
 if(APP_MODE==='app')return appSave(blob,filename).then(()=>true,e=>{if(!(e&&e.code==='declined'))toast('Speichern nicht möglich');return false});
 const d=await dlGet();
 if(!d){toast('Speichern ist hier nicht möglich: Diese Ansicht erlaubt keine Downloads. Öffne Courtplan in claude.ai.');return false}
 try{await d.save({filename,data:blob});return true}catch(e){vDlErr(e);return false}
}
async function expSave(obj,name){
 const ok=await fileOut(new Blob([JSON.stringify(obj)],{type:'application/json'}),ioName(name)+'.courtplan.json');
 if(ok){ls.set('courtplan.lastExport',Date.now());if($('#iodlg').open&&IO.mode==='status')ioStat()}
 return ok;
}
function expAll(){return expSave(expData(),'courtplan-'+todayStr())}

// reading a file: every list goes through checks like the app's own; unknown fields drop, broken entries are counted
const ioObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const ioStr=(v,n)=>typeof v==='string'?v.slice(0,n):typeof v==='number'&&Number.isFinite(v)?String(v):'';
const ioId=v=>typeof v==='string'&&v.length>0&&v.length<=120?v:null;
const ioNum=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const ioUpd=o=>ioNum(o.updated,0)||ioNum(o.updatedAt,0);
// an entry: null = broken, false = a sample (dropped without a word)
function ioItem(o){
 if(!ioObj(o)||!ioId(o.id))return null;
 if(o.sample)return false;
 const film=o.kind==='video',rule=o.kind==='rule',vid=film?ioVid(o):null;if(film?!vid:!rule&&!ioObj(o.diagram))return null;
 let dg;if(!film&&!rule)try{dg=clone(normDiagram(clone(o.diagram)))}catch(e){return null}
 const cov={};if(film&&ioObj(o.cover))try{cov.cover=vCover(normDiagram(clone(o.cover)))}catch(e){}
 const it={id:o.id,kind:normKind(o.kind),title:ioStr(o.title,200),cat:ioStr(o.cat,80),level:ioStr(o.level,40),players:ioStr(o.players,40),minutes:Math.max(1,num(o.minutes,10)),desc:ioStr(o.desc,20000),
  points:ptsArr(Array.isArray(o.points)?o.points.map(x=>ioStr(x,500)):ioStr(o.points,20000)),...(film?{thumb:vThumbOk(o.thumb),...cov,vid}:rule?{}:{diagram:dg}),...(ioStr(o.von,40)?{von:ioStr(o.von,40),...(ioId(o.vonId)?{vonId:o.vonId}:{})}:{}),updated:ioNum(o.updated,0)};
 return JSON.stringify(it).length>240000?null:it;
}
function ioPlan(o){
 if(!ioObj(o)||!ioId(o.id))return null;
 const bl=Array.isArray(o.blocks)?o.blocks:[];if(bl.length>300)return null;
 return {id:o.id,title:ioStr(o.title,200),date:/^\d{4}-\d{2}-\d{2}$/.test(o.date)?o.date:todayStr(),start:/^\d{2}:\d{2}$/.test(o.start)?o.start:'18:00',team:ioStr(o.team,120),
  target:Math.min(300,Math.max(10,num(o.target,90))),focus:ioStr(o.focus,200),notes:ioStr(o.notes,20000),
  blocks:bl.filter(ioObj).map(b=>({id:ioId(b.id)||uid(),itemId:ioId(b.itemId),title:ioStr(b.title,200),cat:ioStr(b.cat,80)||'Spielform',minutes:Math.max(0,Math.min(600,num(b.minutes,10))),note:ioStr(b.note,2000),lines:normLines(b.lines),subs:normSubs(b.subs),rules:normRules(b.rules)})).map(b=>{if(!b.rules.length)delete b.rules;if(!b.lines.length)delete b.lines;if(!b.subs.length)delete b.subs;return b}),
  updated:ioNum(o.updated,0)};
}
function ioVideo(o){
 if(!ioObj(o)||!ioId(o.id)||o.kind!=='video'||!ioObj(o.media))return null;
 const m=o.media,c=ioObj(o.calib)?clone(o.calib):{};
 const v={id:o.id,kind:'video',title:ioStr(o.title,200)||'Video',createdAt:ioNum(o.createdAt,0),updatedAt:ioNum(o.updatedAt,0),court:o.court==='full'?'full':'half',standard:ioStr(o.standard,20)||'fiba',side:o.side==='links'?'links':'rechts',
  media:{name:ioStr(m.name,300),size:ioNum(m.size,0),duration:ioNum(m.duration,0),lastModified:ioNum(m.lastModified,0),w:ioNum(m.w,0),h:ioNum(m.h,0),fp:ioStr(m.fp,200)},
  calib:{...c,lens:c.lens==='wide'?'wide':'normal',k1:ioNum(c.k1,0),mode:ioStr(c.mode,20)||'static',keys:Array.isArray(c.keys)?c.keys.filter(ioObj):[]},
  scenes:Array.isArray(o.scenes)?o.scenes.filter(ioObj):[],style:ioObj(o.style)?clone(o.style):{w:'M'}};
 return JSON.stringify(v).length>240000?null:v;
}
function impParse(text){
 let d;try{d=JSON.parse(text)}catch(e){return {ok:false,msg:'Die Datei lässt sich nicht lesen: Sie ist keine Courtplan-Datei oder beschädigt.',skipped:0}}
 if(!ioObj(d)||d.app!=='courtplan')return {ok:false,msg:'Das ist keine Courtplan-Datei.',skipped:0};
 if(typeof d.format!=='number'||!(d.format>=1))return {ok:false,msg:'Die Datei ist beschädigt: Die Angabe zum Format fehlt.',skipped:0};
 if(d.format>IOF)return {ok:false,msg:'Diese Datei stammt aus einer neueren Courtplan-Version. Bitte Courtplan aktualisieren und dann noch einmal importieren.',skipped:0};
 const fix={items:ioItem,plans:ioPlan,videos:ioVideo,systems:ioSystem},data=asS();let skipped=0;
 for(const c of COLS){const L=d[c];if(L===undefined)continue;if(!Array.isArray(L)){skipped++;continue}
  for(const o of L){const r=fix[c](o);if(r===false)continue;if(!r){skipped++;continue}
   const i=data[c].findIndex(x=>x.id===r.id);if(i<0)data[c].push(r);else if(ioUpd(r)>ioUpd(data[c][i]))data[c][i]=r}}
 if(!COLS.some(c=>data[c].length))return {ok:false,msg:skipped?`Die Datei enthält keine lesbaren Einträge (${skipped} beschädigt).`:'Die Datei enthält keine Einträge.',skipped};
 return {ok:true,data,skipped};
}
// what an import would do: new, the same, newer or older in the file
function impPlan(data){
 const r={neu:0,gleich:0,neuer:0,aelter:0};
 for(const c of COLS)for(const o of data[c]){const ex=S[c].find(x=>x.id===o.id);
  if(!ex)r.neu++;else if(JSON.stringify(ex)===JSON.stringify(o))r.gleich++;else if(ioUpd(o)>ioUpd(ex))r.neuer++;else r.aelter++}
 return r;
}
// merge: new ones come in, for the same id the newer state wins; copy: everything as new entries.
// The message offers „Rückgängig“, which puts back every touched entry as it was.
function impApply(data,mode){
 {const neu=c=>mode==='copy'?data[c].length:data[c].filter(o=>!S[c].some(x=>x.id===o.id)).length,sy=neu('systems'),n=neu('items')+neu('plans')+neu('videos');
  if((sy&&aboSperre('systems',sy,()=>impApply(data,mode)))||(n&&aboSperre('items',n,()=>impApply(data,mode))))return}
 const before={},touched=[],now=Date.now(),map={};
 for(const c of COLS)before[c]=new Map(S[c].map(o=>[o.id,clone(o)]));
 const ttl=(c,o)=>before[c].has(o.id)?(o.title||'')+' (Kopie)':o.title;
 if(mode==='copy'){
  for(const o of data.items){const n=uid();map[o.id]=n;put('items',{...clone(o),id:n,title:ttl('items',o),updated:now});touched.push(['items',n])}
  for(const p of data.plans){const n=uid();put('plans',{...clone(p),id:n,title:ttl('plans',p),updated:now,blocks:p.blocks.map(b=>({...b,id:uid(),itemId:b.itemId&&map[b.itemId]||b.itemId}))});touched.push(['plans',n])}
  for(const v of data.videos){const n='v'+uid();put('videos',{...clone(v),id:n,title:ttl('videos',v),updatedAt:now});touched.push(['videos',n])}
  for(const y of data.systems){const n=uid();put('systems',{...syRemap(clone(y),map),id:n,title:ttl('systems',y),active:0,updated:now});touched.push(['systems',n])}
 }else for(const c of COLS)for(const o of data[c]){const ex=before[c].get(o.id);if(!ex||ioUpd(o)>ioUpd(ex)){const n=clone(o);
  // a system that comes in does not take the place of the current one
  if(c==='systems'&&before[c].size)n.active=ex?ex.active:0;
  put(c,n);touched.push([c,o.id])}}
 for(const c of COLS)refresh(c);
 const n=touched.length;
 if(!n){toast('Nichts zu übernehmen, alles ist schon da');return}
 toast(`${n} ${n===1?'Eintrag':'Einträge'} übernommen`,{label:'Rückgängig',fn:()=>{
  for(const [c,id] of touched){const o=before[c].get(id);if(o)put(c,o);else drop(c,id)}
  for(const c of COLS)refresh(c);toast('Import rückgängig gemacht')}});
}
async function impFile(f){
 if(!f)return;
 if(f.size>IO_MAX){ioOpen('error','Die Datei ist zu groß: Courtplan liest Dateien bis 20 MB.');return}
 let text;try{text=await f.text()}catch(e){ioOpen('error','Die Datei lässt sich nicht lesen.');return}
 const r=impParse(text);
 if(!r.ok)ioOpen('error',r.msg);else ioOpen('preview',r);
}
function impPick(){const i=$('#imp-file');i.value='';i.click()}

// the storage window: where the data is, how much it takes, the last export; import preview and messages
const IO={mode:'status',data:null};
const ioDlg=$('#iodlg');
const fmtBytes=b=>b<1e6?Math.max(1,Math.round(b/1e3))+' KB':b<1e9?(b/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':(b/1e9).toLocaleString('de-DE',{maximumFractionDigits:1})+' GB';
const ioCount=d=>{const f=d.items.filter(isVid).length,n=d.items.length-f,p=d.plans.length,v=d.videos.length,y=d.systems.length;return `${n} ${n===1?'Eintrag':'Einträge'} · ${p} ${p===1?'Plan':'Pläne'} · ${f} ${f===1?'Video':'Videos'}`+(v?` · ${v} Video-${v===1?'Zeichnung':'Zeichnungen'}`:'')+(y?` · ${y} ${y===1?'Spielsystem':'Spielsysteme'}`:'')};
function ioStat(){
 $('#io-count').textContent=ioCount({...S,items:S.items.filter(o=>!o.sample)});
 const t=ls.get('courtplan.lastExport',0);
 $('#io-last').textContent=t?new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'}).format(new Date(t)):'Noch nie';
 const u=$('#io-used');u.textContent='–';
 try{navigator.storage.estimate().then(e=>{if(e&&typeof e.usage==='number')u.textContent=fmtBytes(e.usage)+(e.quota?' von etwa '+fmtBytes(e.quota):'')},()=>{})}catch(e){}
}
function ioOpen(mode,x){
 IO.mode=mode;IO.data=mode==='preview'?x.data:null;
 $('#io-h').textContent=mode==='status'?'Speicher':'Importieren';
 $('#io-where').textContent=mode==='status'?STXT[st.mode]||'':mode==='preview'?'Vorschau: Noch ist nichts geändert':'';
 $('#io-stat').hidden=mode!=='status';$('#io-prev').hidden=mode!=='preview';$('#io-fp').hidden=mode!=='preview';$('#io-fs').hidden=mode==='preview';
 const m=$('#io-msg');m.hidden=mode!=='error';m.textContent=mode==='error'?x:'';
 if(mode==='status')ioStat();
 if(mode==='preview'){const c=impPlan(x.data),da=c.gleich+c.neuer+c.aelter;
  $('#io-sum').textContent=`${c.neu} neu`+(da?` · ${da} schon da`+(c.neuer?` (${c.neuer} davon in der Datei neuer)`:''):'');
  $('#io-what').textContent='In der Datei: '+ioCount(x.data);
  const k=$('#io-skip');k.hidden=!x.skipped;k.textContent=x.skipped?`${x.skipped} ${x.skipped===1?'Eintrag ist':'Einträge sind'} beschädigt und ${x.skipped===1?'wird':'werden'} übersprungen.`:''}
 if(!ioDlg.open)ioDlg.showModal();
 ($(mode==='preview'?'#io-ok':mode==='status'?'#io-exp':'#io-imp')||ioDlg).focus();
}
ioDlg.addEventListener('click',e=>{if(e.target===ioDlg){ioDlg.close();return}const b=e.target.closest('button');if(!b)return;
 if(b.id==='io-x'||b.id==='io-cancel')ioDlg.close();
 else if(b.id==='io-ds')$('#dsdlg').showModal();
 else if(b.id==='io-exp')expAll();
 else if(b.id==='io-imp')impPick();
 else if((b.id==='io-ok'||b.id==='io-copy')&&IO.data){const d=IO.data;IO.data=null;ioDlg.close();impApply(d,b.id==='io-copy'?'copy':'merge')}});
ioDlg.addEventListener('close',()=>{IO.data=null});
// the privacy notice: opened from the storage window, which stays open beneath it; one text for each build
{const d=$('#dsdlg');d.addEventListener('click',e=>{if(e.target===d||e.target.closest('#ds-x,[data-close-ds]'))d.close()});
 $$('[data-only]',d).forEach(el=>{el.hidden=!el.dataset.only.split(' ').includes(NATIVE?'native':APP_MODE)})}
$('#imp-file').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';impFile(f)});
{const s=$('#status');const open=()=>KONTO?ktOpen('konto'):ioOpen('status');s.addEventListener('click',open);s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})}
// a file dropped on the library is imported; a JSON file dropped anywhere else that nobody takes is imported as well,
// any other file dropped outside a drop area is ignored instead of replacing the app in the window
{const hasF=e=>!!(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files'));
 const lib=$('#v-bibliothek');
 lib.addEventListener('dragover',e=>{if(!hasF(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';lib.classList.add('drop')});
 lib.addEventListener('dragleave',e=>{if(!lib.contains(e.relatedTarget))lib.classList.remove('drop')});
 lib.addEventListener('drop',e=>{lib.classList.remove('drop');const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();if(isVideoFile(f))openVForm(null,f);else impFile(f)});
 addEventListener('dragover',e=>{if(hasF(e)&&!e.defaultPrevented)e.preventDefault()});
 addEventListener('drop',e=>{if(e.defaultPrevented||!hasF(e))return;e.preventDefault();const f=e.dataTransfer.files[0];if(f&&/\.json$/i.test(f.name))impFile(f)});
}
const findItem=id=>S.items.find(i=>i.id===id);
const ptsArr=p=>(Array.isArray(p)?p:String(p||'').split('\n')).map(s=>String(s).trim()).filter(Boolean);

// ---------- board
const TOOLS=[['sel','Auswählen','v'],['o','Angreifer:in','a'],['d','Verteidiger:in','d'],['b','Ball','b'],['k','Hütchen','h'],['c','Trainer:in','t'],['s','Shotclock','c'],'|',['move','Laufweg','l'],['dribble','Dribbling','r'],['pass','Pass','p'],['screen','Block','s'],['handoff','Übergabe','u'],['shot','Wurf','w'],['free','Freihand','f']];
const HINT={sel:'Figuren ziehen, Linien antippen. Am + in der Mitte ziehen biegt die Linie, Doppeltipp auf einen Punkt nimmt ihn wieder weg.',o:'Aufs Feld tippen: Angreifer:innen 1 bis 5 setzen.',d:'Aufs Feld tippen: Verteidiger:innen X1 bis X5 setzen.',b:'Aufs Feld oder an eine Figur tippen, um einen Ball zu setzen.',k:'Aufs Feld tippen, um ein Hütchen zu setzen.',c:'Aufs Feld tippen, um die Trainerin zu setzen.',s:'Aufs Feld tippen, um die Shotclock zu setzen. Die Sekunden stellst du danach bei der Auswahl ein.',
 move:'Von einer Spielerin zum Zielpunkt ziehen. Gerade gezogen wird der Pfeil gerade, im Bogen gezogen ein leichter Bogen. Danach antippen und am + fein anpassen.',dribble:'Von der Ballführerin aus ziehen. Der Ball geht mit.',pass:'Von der Passgeberin zur Mitspielerin oder ans Ende ihres Laufwegs ziehen.',screen:'Von der Blockstellerin zur Blockposition ziehen, gern bis an die Verteidigerin.',handoff:'Von der Ballführerin zur Mitspielerin ziehen: Sie holt sich den Ball ab. Auf ihrem Laufweg rastet die Übergabe ein, dort bekommt sie den Ball im Vorbeilaufen.',shot:'Von der Werferin Richtung Korb ziehen. Das Ende rastet am Korb ein.',free:'Frei zeichnen, zum Beispiel Räume oder Notizen. Am Ende kurz still halten: Der Strich wird gerade.'};
const TOKEN_T=new Set(['o','d','b','k','c','s']);
const META0=()=>({title:'',kind:'play',cat:'Angriff Mann-Mann',level:'U14',players:'5',minutes:10,desc:'',points:''});
const blank=(court='half')=>({court,frames:[{tokens:[],lines:[]}],cur:0,editId:null,link:null,meta:META0()});
function boardFromItem(it,own){
 const n=normDiagram(it.diagram);
 return {court:n.court,frames:clone(n.frames),cur:0,editId:own?it.id:null,
  meta:{title:it.title||'',kind:normKind(it.kind),cat:catsFor(normKind(it.kind)).includes(it.cat)?it.cat:catsFor(normKind(it.kind))[0],level:LEVELS.includes(it.level)?it.level:'U12',players:it.players||'',minutes:num(it.minutes,10),desc:it.desc||'',points:ptsArr(it.points).join('\n')}};
}
function validBoard(b){
 if(!b||!Array.isArray(b.frames)||!b.frames.length||!b.frames.every(f=>f&&Array.isArray(f.tokens)&&Array.isArray(f.lines)))return null;
 return {court:b.court==='full'?'full':'half',frames:b.frames.map(normFrame),cur:Math.max(0,Math.min(num(b.cur),b.frames.length-1)),editId:b.editId||null,link:b.link||null,meta:{...META0(),...(b.meta||{})}};
}
let B=blank(),tool='sel',selId=null,undo=[],redo=[],drag=null,draft=null,stopPlay=null,playing=false,view='tafel';
// the video area borrows this editor: while VX is set, B holds the video's scenes and drawing goes to the video
let VX=null;
// the same for a video's picture drawn on the board (src/l1.js): while CV is set, B holds that drawing
let CV=null;
const svg=$('#board'),gC=$('#court'),gL=$('#layer');
const fr=()=>B.frames[B.cur];
const tokMap=f=>new Map(f.tokens.map(t=>[t.id,t]));
const snap=full=>JSON.stringify(full?B:{court:B.court,frames:B.frames,cur:B.cur});
function syncUndo(){$$('#b-undo,#v-undo').forEach(b=>b.disabled=!undo.length);$$('#b-redo,#v-redo').forEach(b=>b.disabled=!redo.length)}
function pushUndo(s){undo.push(s);if(undo.length>80)undo.shift();redo=[];followBall(s);syncUndo()}
// a pass drawn, changed or removed in a step changes who has the ball at its end: the next step follows, where that
// player is in it and the ball there was still where the step used to leave it (a ball placed there by hand stays)
function ballOut(f){const o={};if(!f||!(f.tokens||[]).some(t=>t.t==='b'))return o;const h=simulate(f).hold;for(const t of f.tokens)if(t.t==='b')o[t.id]=h[t.id]??null;return o}
function followBall(prev){
 if(VX||!prev)return;let P;try{P=JSON.parse(prev)}catch(e){return}
 const i=B.cur,f=B.frames[i],g=B.frames[i+1];
 if(!f||!g||!P||!Array.isArray(P.frames)||P.frames.length!==B.frames.length||P.cur!==i)return;
 const was=ballOut(P.frames[i]),now=ballOut(f),said=[];
 for(const id in now){
  if(now[id]===was[id]||!(id in was))continue;
  const ball=g.tokens.find(t=>t.id===id&&t.t==='b'),h=now[id],r=h&&g.tokens.find(t=>t.id===h&&PEOPLE(t));
  if(!ball||!r||(ball.holder??null)!==was[id])continue;
  ball.holder=r.id;ball.x=R(r.x+BOFF[0]);ball.y=R(r.y+BOFF[1]);said.push(r.t==='c'?'Trainer:in':`${TNAME[r.t]} ${r.n}`);
 }
 if(said.length)toast(`Im nächsten Schritt hat jetzt ${said.join(' und ')} den Ball`);
}
function restore(s){const o=JSON.parse(s),full='meta' in o;Object.assign(B,o);B.cur=Math.min(B.cur,B.frames.length-1);selId=null;renderBoard(full)}
function doUndo(){if(!undo.length)return;stopAnim();const s=undo.pop();redo.push(snap('meta' in JSON.parse(s)));restore(s);syncUndo()}
function doRedo(){if(!redo.length)return;stopAnim();const s=redo.pop();undo.push(snap('meta' in JSON.parse(s)));restore(s);syncUndo()}
function mutate(fn,full){const s=snap(full);fn();pushUndo(s);renderBoard(full)}
let dT=0;function saveDraft(){if(VX){vSaveSoon();return}if(CV)return;clearTimeout(dT);dT=setTimeout(()=>ls.set('courtplan.board',B),300)}
const boardB=()=>CV?CV.saved.B:VX?VX.saved.B:B;

function drawCourt(){svg.setAttribute('viewBox',vb(B.court));gC.innerHTML=courtMarkup(B.court);$$('[data-court]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.court===B.court))}
// size of one court unit on screen, so handles stay finger-sized on phones
const ctmPpu=el=>{const m=el.getScreenCTM();return m?Math.hypot(m.a,m.b)||4:4};
// where pointer input comes from: the board, or in the video area the mini board and the video picture.
// pt(e) gives board units (null where there is no floor), ppu(p) screen pixels per unit, snap(p) the smallest catch radius
function ctmPt(el,e){const p=el.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=el.getScreenCTM();if(!m)return null;const q=p.matrixTransform(m.inverse());return [q.x,q.y]}
const BSURF={el:svg,pt:e=>ctmPt(svg,e),ppu:()=>ctmPpu(svg)};
let surf=BSURF;const SURFS=new Map();
function ppu(p){return surf.ppu(p)}
const sr=(r,p)=>surf.snap?Math.max(r,surf.snap(p)):r;
const bendable=l=>!(l.k==='handoff'||l.k==='shot'||l.k==='free');
const isCurved=l=>l.pts.length>2&&(l.k!=='pass'||!!l.curved);
// where the handles of a line sit (board units): point handles H [index, point] and "+" handles A [segment, point, hit radius]
function handleSpots(l,g,hit){
 const n=l.pts.length,curved=isCurved(l);
 const H=[[0,g.d[0]],[n-1,lastPt(g.d)]];if(bendable(l)&&curved)for(let i=1;i<n-1;i++)H.push([i,l.pts[i]]);
 // "+" in the middle of each piece: pull it to bend the line there
 const A=[];if(bendable(l)){const dd=curved?dense(l.pts):null;
  for(let i=0;i<n-1;i++){const len=dist(l.pts[i],l.pts[i+1]);if(n>2&&len<8)continue;
   const p=dd?dd[i*8+4]:[(l.pts[i][0]+l.pts[i+1][0])/2,(l.pts[i][1]+l.pts[i+1][1])/2];A.push([i,p,len>=hit*2.6?hit:Math.max(2.5,len/4)])}}
 return {H,A};
}
function handleMarkup(l,T,k=ctmPpu(svg)){
 const g=lineGeom(l,T);if(!g)return '';
 const hit=Math.max(3.2,22/k),vis=Math.max(1.4,6/k),n=l.pts.length,{H,A}=handleSpots(l,g,hit);
 // a "+" with room keeps the full finger size and lies under the point handles; a cramped one is smaller and on top
 const v2=R(vis*.55),add=([i,p,r])=>`<g class="hd add" data-a="${i}" transform="translate(${R(p[0])} ${R(p[1])})"><circle r="${R(r)}" class="hh"/><circle r="${R(vis)}" class="hv"/><path d="M${-v2} 0H${v2}M0 ${-v2}V${v2}" class="hp"/></g>`;
 return `<g class="hds">${A.filter(a=>a[2]===hit).map(add).join('')}${H.map(([i,p])=>`<g class="hd${i>0&&i<n-1?' mid':''}" data-h="${i}" transform="translate(${R(p[0])} ${R(p[1])})"><circle r="${R(hit)}" class="hh"/><circle r="${R(vis)}" class="hv"/></g>`).join('')}`
  +A.filter(a=>a[2]!==hit).map(add).join('')+'</g>';
}
function drawLayer(pos,alpha){
 if(VX){vDraw(pos,alpha);return}
 prSend(pos,alpha);
 const f=fr(),T=tokMap(f);
 let h=layerMarkup(f,{sel:selId,pos,alpha,badges:!playing,court:B.court,handle:!playing&&tool==='sel'});
 if(draft&&draft.pts.length>1){const pp=previewPts(draft);h+=lineMarkup({...draft,pts:pp,curved:pp.length>2},false,T)}
 if(draft&&draft.tg)h+=`<circle class="snapr" cx="${R(draft.tg.pos[0])}" cy="${R(draft.tg.pos[1])}" r="${draft.tg.basket?4:draft.tg.run?2.6:6.6}"/>`;
 if(!playing&&tool==='sel'){const l=f.lines.find(x=>x.id===selId);if(l)h+=handleMarkup(l,T)}
 gL.innerHTML=h;if(drag&&drag.t&&drag.m)dragSwing(drag.t);
}
let rafId=0;function reqDraw(){if(!rafId)rafId=requestAnimationFrame(()=>{rafId=0;drawLayer()})}
function renderBoard(full){if(VX){vRender(full);return}drawCourt();drawLayer();renderFrames();renderSel();renderGuides();renderBoardInfo();if(full)fillForm();syncUndo();saveDraft()}
// ---------- the hint for the chosen tool: over the court for a few seconds, only when the tool changes
const HINT_MS=4000;
function hintFlash(el,html){
 if(!el)return;if(html!=null)el.innerHTML=html;
 const st=el.closest('.stage'),an=st&&st.querySelector(el.id==='vhint'?'#vstage':'#board');
 const a=an&&an.getBoundingClientRect(),sr=st&&st.getBoundingClientRect();
 if(a&&a.width){el.style.top=Math.round(a.top-sr.top+8)+'px';el.style.left=Math.round(a.left-sr.left+a.width/2)+'px';el.style.maxWidth=Math.round(Math.max(180,Math.min(560,a.width-24)))+'px'}
 clearTimeout(el._ht);el.classList.add('on');
 const end=()=>{if(hintOver(el)){el._ht=setTimeout(end,500);return}el.classList.remove('on')};
 el._ht=setTimeout(end,HINT_MS);
}
function hintHide(){for(const h of $$('#hint,#vhint')){clearTimeout(h._ht);h.classList.remove('on')}}
// the hint lets every touch and click through to the court; a mouse resting on it keeps it open
let hintXY=null;document.addEventListener('pointermove',e=>{hintXY=e.pointerType==='mouse'?[e.clientX,e.clientY]:null},{passive:true,capture:true});
function hintOver(el){if(!hintXY)return false;const r=el.getBoundingClientRect();return hintXY[0]>=r.left&&hintXY[0]<=r.right&&hintXY[1]>=r.top&&hintXY[1]<=r.bottom}
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#board,#vstage'))hintHide()},true);
// quiet: chosen by the program (start, view change, after moving a line), not by the person: no hint
function setTool(t,quiet){const T=TOOLS.find(x=>x[0]===t)||VTOOLS.find(x=>x[0]===t);if(!T)return;const was=tool,go=quiet||t===was?[]:$$('.tools').map(b=>glide(b));tool=t;$$('#board,#vboard,#vsvg').forEach(el=>el.dataset.tool=t);$$('.tools [data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));const txt=`<b>${T[1]}:</b> ${(VX&&VHINT[t])||HINT[t]||''}`;$$('#hint,#vhint').forEach(h=>h.innerHTML=txt);
 if(!quiet&&t!==was&&HUDREADY&&HUD.board.hint&&!hudFocusOn())hintFlash($(view==='video'?'#vhint':'#hint'));else if(t!==was)hintHide();
 if(t!==was&&(t==="sel"||was==="sel")&&typeof drawLayer==="function"&&!playing)drawLayer();
 hudTool(t);go.forEach(f=>f())}

function renderFrames(){
 if(VX){vFrames();return}
 $('#fstrip').innerHTML=B.frames.map((f,i)=>`<button class="fth${stepNote(f)?' nt':''}" data-fi="${i}" aria-current="${i===B.cur}" aria-label="Schritt ${i+1}${stepNote(f)?', mit Notiz':''}"><span>${i+1}</span>${diagramSVG({court:B.court,frames:[f]},0,true)}</button>`).join('')+`<button class="fth add" id="f-add" title="Neuer Schritt: Alle Aktionen werden ausgeführt, der Ball wechselt den Besitz">${ic('plus',24)}<em>Schritt</em></button>`;
 markFrame();
}
function markFrame(){
 $$('.fth[data-fi]').forEach(b=>b.setAttribute('aria-current',+b.dataset.fi===B.cur));
 $('#f-count').innerHTML=`<span class="fcw">Schritt </span>${B.cur+1} von ${B.frames.length}`;
 renderGuides();renderNote();$('#f-del').disabled=B.frames.length<2;$('#f-prev').disabled=B.cur<1;$('#f-next').disabled=B.cur>=B.frames.length-1;$('#f-play').disabled=B.frames.length<2&&!stopPlay;
}
// the guides of the shown step in the side panel; "Für alle Schritte übernehmen" only while the steps differ
function renderGuides(){
 const f=fr();if(!f)return;const g=guidesOf(f),k=g.join();
 $$('#guides [data-g]').forEach(x=>{const on=g.includes(x.dataset.g);if(x.checked!==on)x.checked=on});
 $('#g-all').disabled=B.frames.length<2||B.frames.every(x=>guidesOf(x).join()===k);
}
// the note of the shown step in the side panel; its step carries a dot in the strip
function renderNote(){
 const f=fr(),el=$('#f-note');if(!f)return;const v=typeof f.note==='string'?f.note:'';if(el.value!==v)el.value=v;
 $('#n-l').textContent='Zu Schritt '+(B.cur+1);
}
// typing is one thing to undo, until the field is left, the step changes or something else happens on the board
let noteAt=null;
function stepNoteInput(v){
 const f=fr();if(!f)return;if(noteAt==null||noteAt!==undo[undo.length-1]){noteAt=snap();pushUndo(noteAt)}
 if(v.trim())f.note=v;else delete f.note;
 const b=$(`.fth[data-fi="${B.cur}"]`),on=!!stepNote(f);if(b){b.classList.toggle('nt',on);b.setAttribute('aria-label',`Schritt ${B.cur+1}${on?', mit Notiz':''}`)}
 saveDraft();prSend();
}
function setGuides(f,g){if(g.length)f.guides=GUIDES.map(x=>x[0]).filter(id=>g.includes(id));else delete f.guides}
// a copy of the shown step right behind it, with its lines and its note („+ Schritt“ goes on from where the actions end)
function dupStep(){stopAnim();const i=B.cur;mutate(()=>{B.frames.splice(i+1,0,clone(fr()));B.cur++;selId=null});
 const b=$('.fth[aria-current=true]');if(b)b.scrollIntoView({block:'nearest',inline:'nearest'});
 mo(b,[{opacity:0,transform:'translate(-10px,8px) scale(.7)'},{opacity:1,transform:'none'}],320,EASE_BACK);toast(`Schritt ${i+1} dupliziert`,{label:'Rückgängig',fn:doUndo})}
// step i gets place j and is the one shown
function moveStep(i,j){
 if(i===j||!B.frames[i]||!B.frames[j])return;stopAnim();
 mutate(()=>{const [f]=B.frames.splice(i,1);B.frames.splice(j,0,f);B.cur=j;selId=null});
 const b=$('.fth[aria-current=true]');if(b)b.scrollIntoView({block:'nearest',inline:'nearest'});
 toast(`Schritt ${i+1} ist jetzt Schritt ${j+1}`,{label:'Rückgängig',fn:doUndo});
}
function resetPlayBtn(){setPP($('#f-play'),false,'Abspielen')}
function gotoFrame(i){if(i<0||i>=B.frames.length)return;stopAnim();B.cur=i;selId=null;drawLayer();markFrame();renderSel();saveDraft()}
function playBoard(){
 if(stopPlay){stopAnim();return}
 if(B.frames.length<2)return;
 selId=null;renderSel();setPP($('#f-play'),true,'Stopp');playing=true;
 stopPlay=animate({court:B.court,frames:B.frames},B.cur,(fi,pos,alpha)=>{B.cur=fi;drawLayer(pos,alpha);markFrame()},()=>{stopPlay=null;playing=false;resetPlayBtn();drawLayer();markFrame()});
}
function stopAnim(){if(stopPlay){stopPlay();stopPlay=null;playing=false;resetPlayBtn();drawLayer();markFrame()}}

const tokName=t=>!t?'':t.t==='c'?'Trainer:in':t.t==='b'?'Ball':String(t.n||TNAME[t.t]||'');
function renderSel(){
 if(!fr()){$('#selbox').hidden=true;return}
 const f=fr(),t=f.tokens.find(x=>x.id===selId),l=!t&&f.lines.find(x=>x.id===selId),box=$('#selbox'),body=$('#selbody');
 if(!t&&!l){box.hidden=true;return}
 box.hidden=false;
 if(t){
  const named=PEOPLE(t),has=named&&f.tokens.some(b=>b.t==='b'&&b.holder===t.id),hb=t.t==='b'?f.tokens.find(x=>x.id===t.holder):null;
  body.innerHTML=`<p class="selt">${esc(TNAME[t.t]||'Figur')}</p>`
   +(named?`<label>Beschriftung<input id="s-label" maxlength="3" value="${esc(t.n)}" autocomplete="off"></label><label class="chk"><input type="checkbox" id="s-ball"${has?' checked':''}> Hat den Ball</label>`:'')
   +(t.t==='b'?`<p class="info">${hb?`Bei ${esc(tokName(hb))}: Der Ball geht mit ihr mit.`:'Frei. Auf eine Figur ziehen, um den Ballbesitz zu setzen.'}</p>`:'')
   +(t.t==='s'?clockSel(t):'')
   +((t.t==='o'||t.t==='d')&&!VX?colSel(t):'')
   +((t.t==='o'||t.t==='d')&&hasFace(t)?`<button class="btn" id="s-face">Blickrichtung automatisch</button>`:'')
   +layerSeg(t,false)
   +`<button class="btn ghost danger" id="s-del" data-ic="trash">Entfernen</button>`;
 }else{
  const ft=f.tokens.find(x=>x.id===l.from),tt=f.tokens.find(x=>x.id===l.to),act=ACT.has(l.k);
  const maxO=Math.max(1,...f.lines.filter(x=>ACT.has(x.k)).map(ordOf)),o=ordOf(l);
  const cols=l.k==='free'?[['f','Blau'],['s','Schwarz'],['d','Rot']]:[['o','Schwarz'],['d','Rot'],['f','Blau']];
  const cv=l.k==='free'?(l.c==='d'?'d':l.c==='s'?'s':'f'):(l.c==='d'?'d':l.c==='f'?'f':'o');
  body.innerHTML=`<label>Linienart<select id="s-kind">${LK.map(([k,n])=>`<option value="${k}"${k===l.k?' selected':''}>${n}</option>`).join('')}</select></label>`
   +(act?`<p class="info">${ft?`Von ${esc(tokName(ft))}`:'Nicht mit einer Figur verbunden'}${tt?` zu ${esc(tokName(tt))}`:''}</p><label>Reihenfolge im Ablauf <small>gleiche Zahl = gleichzeitig</small><select id="s-order">${Array.from({length:Math.min(20,Math.max(maxO,o)+1)},(_,i)=>`<option value="${i+1}"${i+1===o?' selected':''}>${i+1}</option>`).join('')}</select></label>`:'')
   +stealSeg(f,l)
   +(bendable(l)?`<div class="seg" role="group" aria-label="Form der Linie"><button id="s-straight" aria-pressed="${!isCurved(l)}">Gerade</button><button id="s-curve" aria-pressed="${isCurved(l)}">Bogen</button></div>`:'')
   +(!ft||l.k==='free'?`<label>Farbe<select id="s-col">${cols.map(([v,n])=>`<option value="${v}"${v===cv?' selected':''}>${n}</option>`).join('')}</select></label>`:'')
   +layerSeg(l,true)
   +`<div class="row">${l.k!=='shot'&&l.k!=='free'?'<button class="btn" id="s-rev">Richtung umkehren</button>':''}<button class="btn ghost danger" id="s-del" data-ic="trash">Entfernen</button></div>`;
 }
 if(VX)vSel(body,l,t);
 icons(body);
}
// a player's colour: the usual one of her team or one of eight; it goes with her through all steps
const teamName=t=>t.t==='d'?'Verteidigung':'Angriff';
function colSel(t){const c=pCol(t),all=B.frames.every(f=>f.tokens.every(x=>x.t!==t.t||pCol(x)===c));
 return `<div class="lay"><span class="cap" id="s-coll">Farbe</span><div class="pcs" role="group" aria-labelledby="s-coll">`
  +[['','Standard'],...Object.entries(PCOL)].map(([k,n])=>`<button data-pc="${k}" class="${k?'pc-'+k:'pc-0 '+t.t}" aria-pressed="${k===c}" aria-label="${n}" title="${n}">${k===c?ic('ok',18):k?'':ic('reset',16)}</button>`).join('')
  +`</div><button class="btn" id="s-coll-all"${all?' disabled':''}>Für ${t.t==='d'?'die ganze Verteidigung':'den ganzen Angriff'}</button></div>`}
function setCol(t,c,team){
 mutate(()=>{for(const f of B.frames)for(const x of f.tokens)if(x.t===t.t&&(team||x.id===t.id)){if(c)x.col=c;else delete x.col}});
 if(team)toast(`${teamName(t)}: ${c?PCOL[c]:'Standardfarbe'}`,{label:'Rückgängig',fn:doUndo});
}
// a new player wears the colour of her team when the whole team wears one; one who comes back keeps her own
function dress(t,had){
 const own=(had||[]).find(x=>x.id===t.id&&x.t===t.t),team=(had||fr().tokens).filter(x=>x.t===t.t&&x!==t),c=own?pCol(own):team.length&&team.every(x=>pCol(x)===pCol(team[0]))?pCol(team[0]):'';
 if(c)t.col=c;return t}
// the shot clock's seconds: typed, or one of the usual ones
const CLOCKS=[24,14,8,4];
function clockSel(t){const v=clockSec(t.n);return `<label>Sekunden<input id="s-sec" type="text" inputmode="numeric" maxlength="2" value="${v}" autocomplete="off"></label><div class="lay"><div class="seg" role="group" aria-label="Übliche Zeiten">${CLOCKS.map(c=>`<button data-sec="${c}" aria-pressed="${c===v}" aria-label="${c} Sekunden">${c}</button>`).join('')}</div></div><p class="info">Steht im nächsten Schritt weniger, läuft die Uhr beim Abspielen herunter.</p>`}
// the choice "Steal" for a defender's run through a pass: yes, the ball goes to her there and moves with her
function stealSeg(f,l){const m=stealPass(f,l);if(!m)return '';const on=l.steal===true;
 return `<div class="lay"><span class="cap" id="s-stl">Steal</span><div class="seg" role="group" aria-labelledby="s-stl" aria-label="Steal"><button id="s-steal1" aria-pressed="${on}" title="Der Laufweg fängt den Pass ab: Ab dort geht der Ball mit der Verteidigung mit">Ja</button><button id="s-steal0" aria-pressed="${!on}" title="Der Pass kommt an">Nein</button></div>`
  +(on&&ordOf(m)!==ordOf(l)?`<p class="info">Pass und Laufweg laufen nicht gleichzeitig. Für den Steal beide auf dieselbe Zahl in der Reihenfolge stellen.</p>`:'')+`</div>`}
function setSteal(l,on){if((l.steal===true)===on)return;mutate(()=>{if(on)l.steal=true;else delete l.steal})}
// the choice "Ebene" for a figure or a line: in the back or in the front of the others
function layerSeg(o,line){const z=layerOf(o,line);
 return `<div class="lay"><span class="cap" id="s-layl">Ebene</span><div class="seg" role="group" aria-labelledby="s-layl" aria-label="Ebene"><button id="s-back" aria-pressed="${z==='b'}" title="Wird hinter den Dingen im Vordergrund gezeichnet">Hintergrund</button><button id="s-front" aria-pressed="${z==='f'}" title="Wird vor den Dingen im Hintergrund gezeichnet">Vordergrund</button></div></div>`}
function setLayer(o,z){
 const line=fr().lines.includes(o);if(layerOf(o,line)===z)return;
 mutate(()=>{if(z===layerOf({},line))delete o.z;else o.z=z});
}
function removeSel(){
 if(!selId)return;const f=fr(),t=f.tokens.find(x=>x.id===selId);
 mutate(()=>{
  if(t){f.tokens=f.tokens.filter(x=>x!==t);for(const l of f.lines){if(l.from===t.id)delete l.from;if(l.to===t.id)delete l.to}for(const b of f.tokens)if(b.holder===t.id)b.holder=null}
  else f.lines=f.lines.filter(l=>l.id!==selId);
  selId=null});
 if(t)toast(`${TNAME[t.t]||'Figur'} entfernt`,{label:'Rückgängig',fn:doUndo});
}
// line editing
function setKind(l,v){mutate(()=>{
 l.k=v;if(v!=='move')delete l.steal;
 if(v==='pass'){if(l.pts.length>2)l.curved=true}else delete l.curved;
 if(v==='shot'){const e=lastPt(l.pts);let b=BASKETS[B.court][0];for(const x of BASKETS[B.court])if(dist(x,e)<dist(b,e))b=x;l.pts[l.pts.length-1]=b.slice();delete l.to}
 const ft=fr().tokens.find(x=>x.id===l.from);
 if(v==='free')l.c=l.c==='d'?'d':'f';else if(l.c==='f'||l.c==='s')l.c=ft&&ft.t==='d'?'d':'o';
})}
function setCurve(l,on){mutate(()=>{const rs=riders(l);
 if(on){if(l.pts.length<3){const a=l.pts[0],b=lastPt(l.pts),L=dist(a,b)||1,k=L*.14;l.pts=[a,[R((a[0]+b[0])/2-(b[1]-a[1])/L*k),R((a[1]+b[1])/2+(b[0]-a[0])/L*k)],b]}if(l.k==='pass')l.curved=true}
 else{l.pts=[l.pts[0],lastPt(l.pts)];delete l.curved}
 reride(rs)})}
function reverseLine(l){if(l.k==='shot'||l.k==='free')return;mutate(()=>{
 l.pts.reverse();const a=l.from,b=l.to;delete l.from;delete l.to;if(b!=null)l.from=b;if(a!=null)l.to=a;
 const ft=fr().tokens.find(x=>x.id===l.from);if(ft)l.c=ft.t==='d'?'d':'o'})}
function insertPoint(l,p){
 if(l.k==='handoff'||l.k==='shot'){toast('Übergabe und Wurf bleiben gerade Linien');return}
 if(l.k==='free')return;
 let bi=0,bd=Infinity;for(let i=0;i<l.pts.length-1;i++){const dd=segDist(p,l.pts[i],l.pts[i+1]);if(dd<bd){bd=dd;bi=i}}
 mutate(()=>{const rs=riders(l);l.pts.splice(bi+1,0,[R(p[0]),R(p[1])]);if(l.k==='pass')l.curved=true;reride(rs)});
 lastTap={t:performance.now(),k:'ins',p};   // the next tap grabs the new handle, it does not remove it
 toast('Knickpunkt eingefügt. Doppeltipp auf den Griff entfernt ihn.');
}
function removePoint(l,i){mutate(()=>{const rs=riders(l);l.pts.splice(i,1);if(l.k==='pass'&&l.pts.length<3)delete l.curved;reride(rs)})}
function setBall(t,on){const f=fr();mutate(()=>{
 const mine=f.tokens.filter(b=>b.t==='b'&&b.holder===t.id);
 if(!on){mine.forEach(b=>{b.holder=null;b.x=R(b.x+2);b.y=R(b.y-2)});return}
 if(mine.length)return;
 let b=f.tokens.filter(x=>x.t==='b').sort((a,c)=>(a.holder?1:0)-(c.holder?1:0)||dist(tokPos(a),tokPos(t))-dist(tokPos(c),tokPos(t)))[0];
 if(!b){b={id:f.tokens.some(x=>x.id==='b')?'b'+uid():'b',t:'b',n:''};f.tokens.push(b)}
 b.holder=t.id;b.x=R(t.x+BOFF[0]);b.y=R(t.y+BOFF[1])})}
function renderBoardInfo(){
 const own=B.editId&&S.items.some(i=>i.id===B.editId);
 $('#ed-info').textContent=B.editId?'Eigener Eintrag: „Änderungen speichern“ überschreibt ihn.':syLinkOf(B)?'Nach dem Speichern steht der Spielzug im Spielsystem.':'Neuer Entwurf: Titel eingeben und speichern.';
 $('#f-save').textContent=B.editId?'Änderungen speichern':'In Bibliothek speichern';
 $('#f-copy').hidden=!(B.editId&&own);
}
const FMAP={'f-title':'title','f-kind':'kind','f-cat':'cat','f-level':'level','f-players':'players','f-min':'minutes','f-desc':'desc','f-points':'points'};
// the categories that go with the type in the save form
function fillCats(){const el=$('#f-cat'),L=catsFor(B.meta.kind);if(el.dataset.k===B.meta.kind)return;el.dataset.k=B.meta.kind;el.innerHTML=L.map(c=>`<option>${esc(c)}</option>`).join('')}
function fillForm(){fillCats();for(const [id,k] of Object.entries(FMAP)){const el=$('#'+id);if(el&&document.activeElement!==el)el.value=B.meta[k]??''}}
function saveItem(copy){
 const m=B.meta,title=String(m.title||'').trim();
 if(!title){toast('Bitte zuerst einen Titel eingeben');$('#f-title').focus();return false}
 if((copy||!B.editId)&&aboSperre('items',1,()=>{if(saveItem(copy))closeSave(true)}))return false;
 const id=B.editId&&!copy?B.editId:uid();
 const it={id,kind:normKind(m.kind),title:copy?title+' (Kopie)':title,cat:m.cat,level:m.level,players:m.players,minutes:Math.max(1,num(m.minutes,10)),desc:m.desc,points:ptsArr(m.points),diagram:{court:B.court,frames:clone(B.frames)},updated:Date.now()};
 {const o=B.editId&&findItem(B.editId);if(o&&o.von){it.von=o.von;if(o.vonId)it.vonId=o.vonId}}   // from another coach: the name stays, also when changed
 if(JSON.stringify(it).length>240000){toast('Das Diagramm ist zu groß. Bitte Freihand-Linien reduzieren');return false}
 put('items',it);B.editId=id;
 if(copy){B.meta.title=it.title;fillForm()}
 const sy=sySaved(it);renderBoardInfo();saveDraft();
 if(sy)toast(`Gespeichert und im Spielsystem unter „${sy}“ eingetragen`,{label:'Zum Spielsystem',fn:()=>{location.hash='system'}});else toast(copy?'Als Kopie gespeichert':'In deiner Bibliothek gespeichert',{label:'Ansehen',fn:()=>{location.hash='bibliothek';setTimeout(()=>openItem(id),50)}});
 return true;
}
// the save window: title, type and category first, the rest folded away
function openSave(){const d=$('#savedlg');fillForm();if(!d.open)d.showModal();$('#f-title').focus()}
function closeSave(back){const d=$('#savedlg');if(d.open)d.close();if(back)$('#b-save').focus()}
function newBoard(){const c=B.court;mutate(()=>{Object.assign(B,blank(c));selId=null},true);toast('Neue leere Tafel',{label:'Rückgängig',fn:doUndo})}
function loadToBoard(it){const s=snap(true);B=boardFromItem(it,!it.sample);selId=null;pushUndo(s);location.hash='tafel';renderBoard(true)}

// presets (half-court coordinates, attacking the top basket)
const OFF={'5-Out':[[75,96],[128,62],[22,62],[140,16],[10,16]],'4-Out 1-In':[[75,96],[128,62],[22,62],[140,16],[54,28]],'Horns':[[75,95],[8,14],[142,14],[52,60],[98,60]],'1-3-1':[[75,96],[24,62],[126,62],[75,58],[120,16]],'Box (Einwurf)':[[104,-4],[52,28],[98,28],[52,58],[98,58]]};
const DEF={'Mann-Mann':null,'2-3-Zone':[[58,74],[92,74],[32,38],[118,38],[75,26]],'1-3-1-Zone':[[75,86],[30,58],[120,58],[75,24],[75,52]],'1-2-2-Zone':[[75,84],[44,70],[106,70],[46,32],[104,32]]};
const toCourt=p=>B.court==='full'?[280-p[1],p[0]]:p;
// what the board shows on the very first start: five players and the ball, nothing drawn yet
const boardStart=()=>{const b=blank();b.frames[0].tokens=[...OFF['5-Out'].map(([x,y],i)=>O(i+1,x,y)),BL(75,96,'o1')];return b};
function applyOff(name){const Pp=OFF[name];if(!Pp)return;mutate(()=>{const f=fr(),had=f.tokens;f.tokens=f.tokens.filter(t=>t.t!=='o'&&t.t!=='b');
 Pp.forEach((p,i)=>{const q=toCourt(p);f.tokens.push({id:'o'+(i+1),t:'o',n:String(i+1),x:q[0],y:q[1]})});
 const box=name.startsWith('Box'),q=toCourt([Pp[0][0]+(box?-5.5:3.6),Pp[0][1]+(box?0:-3.6)]);f.tokens.push({id:'b',t:'b',n:'',x:R(q[0]),y:R(q[1]),holder:'o1'});
 for(const t of f.tokens)if(t.t==='o')dress(t,had)})}
function applyDef(name){if(!(name in DEF))return;mutate(()=>{const f=fr(),had=f.tokens;f.tokens=f.tokens.filter(t=>t.t!=='d');
 if(name==='Mann-Mann'){const ids=new Set();f.tokens.filter(t=>t.t==='o').forEach(o=>{const bk=B.court==='full'?(o.x>140?[264.25,75]:[15.75,75]):[75,15.75];
  const L=dist([o.x,o.y],bk)||1,k=Math.min(9,L*.5);let id='d'+o.n;if(ids.has(id))id='d'+uid();ids.add(id);
  f.tokens.push({id,t:'d',n:'X'+String(o.n).slice(0,2),x:R(o.x+(bk[0]-o.x)/L*k),y:R(o.y+(bk[1]-o.y)/L*k)})})}
 else DEF[name].forEach((p,i)=>{const q=toCourt(p);f.tokens.push({id:'d'+(i+1),t:'d',n:'X'+(i+1),x:q[0],y:q[1]})});
 for(const t of f.tokens)if(t.t==='d')dress(t,had)})}
function setCourt(c){if(c===B.court)return;mutate(()=>{
 const m=c==='full'?([x,y])=>[280-y,x]:([X,Y])=>[Y,Math.min(146,280-X)];
 for(const f of B.frames){f.tokens.forEach(t=>{const q=m([t.x,t.y]);t.x=R(q[0]);t.y=R(q[1])});f.lines.forEach(l=>{l.pts=l.pts.map(p=>m(p).map(R))})}
 B.court=c})}

// pointer input
function svgPt(e){return surf.pt(e)}
function clampP(p){const {w,h}=COURT[B.court];return [Math.max(-6,Math.min(w+6,p[0])),Math.max(-6,Math.min(h+6,p[1]))]}
function nearestTok(p,r,fl){let best=null,bd=sr(r,p);for(const t of fr().tokens){if(!fl(t))continue;const dd=dist([t.x,t.y],p);if(dd<=bd){bd=dd;best=t}}return best}
const personAt=(p,r,ex)=>nearestTok(p,r,t=>PEOPLE(t)&&t.id!==ex);
// end of another player's line: a second action can start there
function chainAt(p,r,ex){let best=null,bd=sr(r,p);for(const m of fr().lines){if(m.id===ex||!MOVERS.has(m.k)||m.from==null)continue;const dd=dist(lastPt(m.pts),p);if(dd<=bd){bd=dd;best=m}}return best}
function runEndAt(p,r,ex){let best=null,bd=sr(r,p);for(const m of fr().lines){if(!RUNS.has(m.k)||m.from==null||m.from===ex)continue;const dd=dist(lastPt(m.pts),p);if(dd<=bd){bd=dd;best=m}}return best}
// the point of a run (Laufweg) nearest to p, on the part she really runs: past her figure, and short of a figure she runs to
function runPoint(m,p,T=tokMap(fr())){
 const d=rawPath(m),w=walker(d),a=along(d,p),tk=T.get(m.from),tt=m.to!=null?T.get(m.to):null;
 const lo=tk&&atTok(m.pts[0],tk)?TRAD(tk)+GAP:0,hi=PEOPLE(tt)?w.L-Math.min(BESIDE,w.L-.5):w.L;if(hi<=lo)return null;
 const q=w.at(Math.max(lo,Math.min(hi,a.s))).slice(0,2).map(R);return {pos:q,dd:dist(q,p)};
}
// a team mate's run near p: a hand-off placed there snaps onto it
function runAt(p,r,ex){
 const f=fr(),T=tokMap(f),g=T.get(ex);let best=null,bd=sr(r,p);
 for(const m of f.lines){if(m.k!=='move'||m.from==null||m.from===ex)continue;const tk=T.get(m.from);if(!PEOPLE(tk)||(g&&tk.t!==g.t))continue;
  const q=runPoint(m,p,T);if(q&&q.dd<=bd){bd=q.dd;best={l:m,tok:tk,...q}}}
 return best;
}
// hand-offs placed on a run stay on it while the run changes: at the point of the run nearest to where they were
function riders(m){
 if(!m||m.k!=='move'||m.from==null)return [];const T=tokMap(fr());
 return fr().lines.filter(l=>l.k==='handoff'&&l.to===m.from&&!atTok(lastPt(l.pts),T.get(m.from))&&dist(lastPt(l.pts),m.pts[0])>.6&&along(rawPath(m),lastPt(l.pts)).dd<.6)
  .map(l=>({l,m,e:lastPt(l.pts).slice()}));
}
function reride(rs){const T=tokMap(fr());for(const x of rs){const q=runPoint(x.m,x.e,T);if(q)x.l.pts[x.l.pts.length-1]=q.pos}}
// what the end of a line would dock to
function endTarget(k,p,from){
 if(k==='free')return null;
 if(k==='shot'){let b=BASKETS[B.court][0];for(const x of BASKETS[B.court])if(dist(x,p)<dist(b,p))b=x;return {pos:b.slice(),basket:true}}
 const t=personAt(p,k==='pass'||k==='handoff'?7:4.5,from);
 if(k==='pass'){const m=runEndAt(p,7,from);if(m&&(!t||dist(lastPt(m.pts),p)<dist(tokPos(t),p))){const tk=fr().tokens.find(x=>x.id===m.from);if(tk)return {tok:tk,pos:lastPt(m.pts).slice(),lead:true}}}
 // a hand-off on a team mate's run snaps onto it (on the figure itself it stays a hand-off to her)
 if(k==='handoff'){const m=runAt(p,7,from),td=t?dist(tokPos(t),p):Infinity;if(m&&(!t||td>TRAD(t)+GAP)&&m.dd<td)return {tok:m.tok,pos:m.pos,run:m.l}}
 return t?{tok:t,pos:tokPos(t)}:null;
}
function setStart(l,p){
 const q=[R(p[0]),R(p[1])];if(l.k==='free'){l.pts[0]=q;return}
 const t=personAt(p,6,l.to),c=chainAt(p,4,l.id);
 if(c&&c.from!==l.to&&(!t||dist(lastPt(c.pts),p)<dist(tokPos(t),p))){l.from=c.from;l.pts[0]=lastPt(c.pts).slice()}
 else if(t){l.from=t.id;l.pts[0]=tokPos(t)}
 else{delete l.from;l.pts[0]=q}
 const ft=fr().tokens.find(x=>x.id===l.from);if(ft)l.c=ft.t==='d'?'d':'o';
}
function setEnd(l,p){
 const n=l.pts.length-1,q=[R(p[0]),R(p[1])];if(l.k==='free'){l.pts[n]=q;return}
 const tg=endTarget(l.k,p,l.from);
 if(tg&&tg.tok){l.to=tg.tok.id;l.pts[n]=tg.pos.slice();if(tg.run)l.order=ordOf(tg.run)}
 else{delete l.to;l.pts[n]=tg&&tg.basket?tg.pos.slice():q}
}
function addToken(t,p){
 const f=fr();let n='',id=t;
 if(t==='o'||t==='d'){const used=new Set(f.tokens.filter(x=>x.t===t).map(x=>String(x.n).replace(/^X/,'')));let i=1;while(used.has(String(i)))i++;n=t==='o'?String(i):'X'+i;id=t+i}
 else if(t==='c')n='T';else if(t==='s')n=24;
 if(f.tokens.some(x=>x.id===id))id=t+uid();
 const o={id,t,n,x:R(p[0]),y:R(p[1])};
 if(t==='b'){const pp=personAt(p,7);o.holder=pp?pp.id:null;if(pp){const q=ballSpot(pp,p);o.x=q[0];o.y=q[1]}}
 if(t==='o'||t==='d')dress(o);
 f.tokens.push(o);return id;
}
// lines, balls and ends that travel with a figure while it is dragged
function attachInfo(t,f=fr()){
 const ls=[],bs=[];
 for(const l of f.lines){if(l.k==='free')continue;
  const s=l.from===t.id&&atTok(l.pts[0],t),e=l.to===t.id&&atTok(lastPt(l.pts),t);if(!s&&!e)continue;
  const cum=[0];for(let i=1;i<l.pts.length;i++)cum.push(cum[i-1]+dist(l.pts[i],l.pts[i-1]));const L=cum[cum.length-1]||1;
  ls.push({l,o:clone(l.pts),w:cum.map(c=>(s?1-c/L:0)+(e?c/L:0))})}
 if(PEOPLE(t))for(const b of f.tokens)if(b.t==='b'&&b.holder===t.id)bs.push({b,o:[b.x,b.y]});
 return {ls,bs,p0:[t.x,t.y],rd:ls.flatMap(x=>riders(x.l))};
}
// the stroke as drawn, with its start moved onto the figure or line end it began at
const draftPts=d=>d.anchor?[d.anchor,...d.pts.slice(1)]:d.pts;
// arrows go from the start point to the end point: straight, or one gentle bow when the stroke is drawn in a bow.
// Only freehand keeps the drawn path. A finger wobbles about 10 px, whatever the zoom.
const wobble=p=>Math.max(3,10/ppu(p)),canBow=k=>k!=='free'&&k!=='handoff'&&k!=='shot';
function previewPts(d){const p=draftPts(d);if(d.k==='free')return p;const a=p[0],e=lastPt(p);
 return canBow(d.k)?bowPts(a,e,bowOf(d.pts,wobble(d.pts[0]))):[a,e]}
// freehand: held still for a moment, the stroke becomes a straight line from its start to the finger, and until it is
// lifted that line follows the finger. "Still" allows the wobble of a resting finger (8 px, whatever the zoom).
const HOLD_MS=500,stillR=p=>8/(ppu(p)||1);
function holdArm(d,q){clearTimeout(d.tm);d.at=q;d.tm=setTimeout(()=>{
 if(draft!==d||d.straight||plen(d.pts)<4)return;
 d.straight=true;d.pts=[d.pts[0],d.cur||lastPt(d.pts)];
 try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}
 drawLayer()},HOLD_MS)}
function finishLine(d){
 clearTimeout(d.tm);let raw=d.pts;const a=d.anchor||raw[0],end=lastPt(raw);
 if(raw.length<2||(d.k==='free'?plen(draftPts(d)):dist(a,end))<4||(d.from!=null&&dist(end,a)<5.5)){drawLayer();return}
 // an arrow goes from start to end, straight or as one gentle bow; fine-tuning comes afterwards at the "+"
 const pts=d.k==='free'?rdp(raw,.6).slice():[raw[0],end];if(d.anchor)pts[0]=a;
 const l={id:d.id,k:d.k,pts:pts.map(q=>[R(q[0]),R(q[1])])};
 if(d.from!=null)l.from=d.from;
 setEnd(l,lastPt(raw));
 // the bow is laid over the final chord, after the end has docked
 const bow=canBow(d.k)&&bowOf(raw,wobble(raw[0]));
 if(bow){l.pts=bowPts(l.pts[0],lastPt(l.pts),bow).map(q=>[R(q[0]),R(q[1])]);if(d.k==='pass')l.curved=true}
 const ft=l.from!=null&&fr().tokens.find(x=>x.id===l.from);
 l.c=d.k==='free'?'f':ft&&ft.t==='d'?'d':'o';
 l.order=d.k==='free'?1:autoOrder(fr().lines,l,d.chain);
 mutate(()=>{fr().lines.push(l);selId=null});
}
let lastTap={t:0,k:'',p:[0,0]};
function dbl(k,p){const now=performance.now(),d=now-lastTap.t<400&&lastTap.k===k&&dist(p,lastTap.p)<6;lastTap=d?{t:0,k:'',p:[0,0]}:{t:now,k,p};return d}
// a pen that draws owns the surface: a second contact (the palm) starts nothing and moves nothing
let penId=null;
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{if(e.pointerId===penId)setTimeout(()=>{if(e.pointerId===penId)penId=null})},true);
const palm=e=>penId!=null&&e.pointerId!==penId;
function onDown(e){
 if(e.button>0)return;
 if(e.pointerType==='pen')penId=e.pointerId;else if(palm(e))return;
 stopAnim();
 surf=SURFS.get(e.currentTarget)||BSURF;if(surf.down&&surf.down(e)===false)return;
 const p=svgPt(e);if(!p)return;const f=fr(),tk=e.target.closest('[data-tk]'),ln=e.target.closest('[data-ln]'),hd=e.target.closest('[data-h]');
 const ga=e.target.closest('[data-a]'),rh=e.target.closest('[data-rot]');
 if(tool==='sel'&&rh){const t=f.tokens.find(x=>x.id===rh.closest('[data-tk]')?.dataset.tk);if(t&&(t.t==='o'||t.t==='d')){
  selId=t.id;if(dbl('r'+t.id,p)){if(hasFace(t))mutate(()=>{delete t.a});e.preventDefault();return}
  drag={r:t,s:snap(),m:false};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();drawLayer();renderSel();return}}
 if(tool==='sel'&&ga){const l=f.lines.find(x=>x.id===selId);if(l){
  const i=+ga.dataset.a;
  if(dbl('a'+l.id+i,p)){insertPoint(l,p);e.preventDefault();return}
  const s=snap(),rd=riders(l);l.pts.splice(i+1,0,clampP(p).map(R));if(l.k==='pass')l.curved=true;
  drag={h:i+1,l,s,m:false,kids:[],leads:[],rd,added:true};
  e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();drawLayer();return}}
 if(tool==='sel'&&hd){const l=f.lines.find(x=>x.id===selId);if(l){
  const i=+hd.dataset.h,n=l.pts.length-1;
  if(lastTap.k==='ins'&&performance.now()-lastTap.t<600)lastTap={t:0,k:'',p:[0,0]};
  else if(i>0&&i<n&&dbl('h'+l.id+i,p)){removePoint(l,i);e.preventDefault();return}
  const end=lastPt(l.pts);
  drag={h:i,l,s:snap(),m:false,
   kids:i===n&&l.from!=null?f.lines.filter(m=>m!==l&&m.from===l.from&&dist(m.pts[0],end)<.6):[],
   leads:i===n&&RUNS.has(l.k)&&l.from!=null?f.lines.filter(m=>m.k==='pass'&&m.to===l.from&&dist(lastPt(m.pts),end)<.6):[],rd:riders(l)};
  e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();return}}
 if(tool==='sel'||TOKEN_T.has(tool)){
  if(tk){const t=f.tokens.find(x=>x.id===tk.dataset.tk);
   // the ball tool on a figure without a ball: the ball goes to her, to the rim where it was tapped
   if(t&&tool==='b'&&PEOPLE(t)&&!f.tokens.some(x=>x.t==='b'&&x.holder===t.id)){mutate(()=>{selId=addToken('b',clampP(p))});e.preventDefault();return}
   if(t){selId=t.id;drag={t,o:[p[0]-t.x,p[1]-t.y],s:snap(),m:false,att:attachInfo(t)}}}
  else if(ln&&tool==='sel'){const l=f.lines.find(x=>x.id===ln.dataset.ln);if(l){
   if(dbl('l'+l.id,p)&&selId===l.id){insertPoint(l,p);e.preventDefault();return}
   selId=l.id;const T=tokMap(f);
   const fixed=(l.from!=null&&atTok(l.pts[0],T.get(l.from)))||(l.to!=null&&atTok(lastPt(l.pts),T.get(l.to)));
   if(!fixed)drag={l,p0:p,orig:clone(l.pts),s:snap(),m:false,rd:riders(l)}}}
  else if(tool==='sel')selId=null;
  else{mutate(()=>{selId=addToken(tool,clampP(p))});e.preventDefault();return}
  if(drag)e.currentTarget.setPointerCapture(e.pointerId);
  drawLayer();renderSel();e.preventDefault();return;
 }
 // line tools: start at the figure under the finger, at the end of another line, or at the nearest figure
 draft={id:'l'+uid(),k:tool,pts:[clampP(p)]};
 if(tool==='free')holdArm(draft,draft.pts[0]);
 else{
  const under=tk&&f.tokens.find(x=>x.id===tk.dataset.tk);let from=null,chain=null;
  if(under&&PEOPLE(under))from=under;
  else if(under&&under.t==='b'&&under.holder)from=f.tokens.find(x=>x.id===under.holder)||null;
  if(!from){const t=personAt(p,6),c=chainAt(p,4);
   if(c&&(!t||dist(lastPt(c.pts),p)<dist(tokPos(t),p)))chain=c;
   else if(t)from=t;
   else if(BALLK.has(tool)){const b=nearestTok(p,6,x=>x.t==='b'&&!!x.holder);if(b)from=f.tokens.find(x=>x.id===b.holder)||null}}
  if(from){draft.from=from.id;draft.anchor=tokPos(from)}
  else if(chain){draft.from=chain.from;draft.chain=chain.id;draft.anchor=lastPt(chain.pts).slice()}
 }
 e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();drawLayer();
}
function onMove(e){
 if(!drag&&!draft||palm(e))return;
 const p=svgPt(e);if(!p)return;
 if(drag&&drag.r){const t=drag.r,d=Math.atan2(p[1]-t.y,p[0]-t.x)*180/Math.PI;t.a=R(normA(Math.round(d/5)*5));drag.m=true;reqDraw()}
 else if(drag&&drag.t){const q=clampP([p[0]-drag.o[0],p[1]-drag.o[1]]),a=drag.att;drag.t.x=R(q[0]);drag.t.y=R(q[1]);
  const dx=drag.t.x-a.p0[0],dy=drag.t.y-a.p0[1];
  for(const x of a.ls)x.l.pts=x.o.map((pt,i)=>[R(pt[0]+dx*x.w[i]),R(pt[1]+dy*x.w[i])]);
  for(const x of a.bs){x.b.x=R(x.o[0]+dx);x.b.y=R(x.o[1]+dy)}
  reride(a.rd);drag.m=true;reqDraw()}
 else if(drag&&drag.h!=null){const q=clampP(p).map(R);drag.l.pts[drag.h]=q;for(const m of drag.kids)m.pts[0]=q.slice();for(const m of drag.leads)m.pts[m.pts.length-1]=q.slice();reride(drag.rd);drag.m=true;reqDraw()}
 else if(drag&&drag.l){const dx=p[0]-drag.p0[0],dy=p[1]-drag.p0[1];drag.l.pts=drag.orig.map(q=>[R(q[0]+dx),R(q[1]+dy)]);reride(drag.rd);drag.m=true;reqDraw()}
 else if(draft){const q=clampP(p);
  if(draft.k==='free'){if(draft.straight){draft.pts[1]=q;reqDraw();return}
   draft.cur=q;if(dist(q,draft.at)>stillR(q))holdArm(draft,q)}
  if(dist(q,lastPt(draft.pts))<1.2)return;
  draft.pts.push(q);
  draft.tg=endTarget(draft.k,q,draft.from);
  reqDraw()}
}
function endPtr(e){
 if(e&&palm(e))return;
 if(drag){const d=drag;drag=null;
  if(d.added&&!d.m){d.l.pts.splice(d.h,1);if(d.l.k==='pass'&&d.l.pts.length<3)delete d.l.curved;drawLayer();renderSel();return}
  if(d.m){
   if(d.t&&d.t.t==='b'){const pp=personAt(tokPos(d.t),7);if(pp){d.t.holder=pp.id;const q=ballSpot(pp,tokPos(d.t));d.t.x=q[0];d.t.y=q[1]}else d.t.holder=null}
   if(d.h!=null){const l=d.l,n=l.pts.length-1;
    if(d.h===0)setStart(l,l.pts[0]);
    else if(d.h===n){setEnd(l,l.pts[n]);for(const m of d.kids)m.pts[0]=lastPt(l.pts).slice();for(const m of d.leads)m.pts[m.pts.length-1]=lastPt(l.pts).slice()}}
   if(d.l&&d.h==null){setStart(d.l,d.l.pts[0]);setEnd(d.l,lastPt(d.l.pts))}
   if(d.rd)reride(d.rd);else if(d.att)reride(d.att.rd);
   pushUndo(d.s);renderFrames();saveDraft()}
  drawLayer();renderSel();if(d.t&&d.m&&!VX)dragLand(d.t);return}
 if(draft){const d=draft;draft=null;finishLine(d)}
}
function addSurface(s){SURFS.set(s.el,s);s.el.addEventListener('pointerdown',onDown);s.el.addEventListener('pointermove',onMove);s.el.addEventListener('pointerup',endPtr);s.el.addEventListener('pointercancel',endPtr)}
addSurface(BSURF);
// a long press on the court, the video or a tool bar opens no menu of the browser
for(const s of ['#board','#vstage','#tools','#vtools'])$(s).addEventListener('contextmenu',e=>e.preventDefault());
