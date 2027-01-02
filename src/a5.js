// ---------- training planner
let curPlan=ls.get('courtplan.curPlan',null);
const planById=id=>S.plans.find(p=>p.id===id);
const blocksOf=p=>Array.isArray(p.blocks)?p.blocks:(p.blocks=[]);
const planTotal=p=>blocksOf(p).reduce((a,b)=>a+num(b.minutes),0);
const sortedPlans=()=>[...S.plans].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.updated||0)-(a.updated||0));
const blockFrom=it=>({id:uid(),itemId:it.id,title:it.title,cat:it.cat||'Spielform',minutes:num(it.minutes,10),note:''});
function touchPlan(p,delay=700){p.updated=Date.now();put('plans',p,delay)}
function addToPlan(p,it){blocksOf(p).push(blockFrom(it));touchPlan(p,0);if(view==='training'&&curPlan===p.id){renderSum();renderBlocks();renderPlanList()}}
function newPlan(blocks=[],extra={}){
 if(aboSperre('plans',1,()=>newPlan(blocks,extra)))return null;
 const p={id:uid(),title:'Training am '+fmtDate(todayStr(),{day:'2-digit',month:'2-digit'}),date:todayStr(),start:'18:00',team:'',target:90,focus:'',notes:'',blocks,updated:Date.now(),...extra};
 put('plans',p);curPlan=p.id;ls.set('courtplan.curPlan',curPlan);
 if(view!=='training')location.hash='training';else renderTraining();
 return p;
}
function fromTemplate(){
 const blocks=TEMPLATE.blocks.map(([title,minutes,cat])=>({id:uid(),itemId:null,title,cat,minutes,note:''}));
 newPlan(blocks,{title:TEMPLATE.title,team:TEMPLATE.team,focus:TEMPLATE.focus});
}
function renderTraining(){
 const el=$('#tr'),plans=sortedPlans();
 if(curPlan&&!planById(curPlan))curPlan=null;
 if(!curPlan&&plans.length)curPlan=plans[0].id;
 el.innerHTML=`<aside class="plist"><div class="ph"><h1>Training</h1><button class="btn pri" id="p-new" data-ic="plus">Neuer Plan</button></div><ul id="p-list"></ul><div class="tpl"><p>Vorlage</p><button class="btn" id="p-tpl">U14 Grundlagen · 90 Min</button></div></aside><div id="p-ed"></div>`;
 icons(el);renderPlanList();renderEditor();
}
function renderPlanList(){
 const ul=$('#p-list');if(!ul)return;const plans=sortedPlans();
 ul.innerHTML=plans.length?plans.map(p=>`<li><button class="pl" data-plan="${esc(p.id)}" aria-current="${p.id===curPlan}"><span class="pd">${esc(fmtDate(p.date))}${p.start?' · '+esc(p.start):''}</span><span class="pt">${esc(p.title||'Ohne Titel')}</span><span class="pm">${planTotal(p)} von ${num(p.target,90)} Min${p.team?' · '+esc(p.team):''}</span></button></li>`).join(''):'<li class="none">Noch keine Pläne.</li>';
}
function renderEditor(){
 const ed=$('#p-ed');if(!ed)return;const p=planById(curPlan);
 if(!p){
  ed.innerHTML=`<div class="empty"><div><h2>Noch kein Trainingsplan</h2><p>Stell dein Training aus Übungen der Bibliothek zusammen. Uhrzeiten, Gesamtdauer und Schwerpunkte rechnet Courtplan mit, in der Halle läuft der Timer.</p><div class="row"><button class="btn pri" id="p-new2" data-ic="plus">Neuer Plan</button><button class="btn" id="p-tpl2">Mit Vorlage starten</button></div></div><div class="art lart" aria-hidden="true"><svg viewBox="0 0 240 170" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="36" y="24" width="168" height="122" rx="6"/><path d="M36 54h168M36 84h168M36 114h168"/><path d="M70 24v122"/><path class="ac" d="M86 39h52M86 69h88M86 99h34M86 129h70" stroke="currentColor" stroke-width="5"/><circle class="ac" cx="186" cy="129" r="9" stroke="currentColor"/><path class="ac" d="M186 124v5l3 3" stroke="currentColor"/></svg></div></div>`;
  icons(ed);return;
 }
 ed.innerHTML=`<div class="pform"><input id="p-title" class="ttl" value="${esc(p.title)}" aria-label="Titel des Trainings" placeholder="Titel des Trainings" autocomplete="off">
  <div class="pf"><label>Datum<input type="date" id="p-date" value="${esc(p.date)}"></label><label>Beginn<input type="time" id="p-start" value="${esc(p.start||'18:00')}"></label><label>Ziel in Minuten<input type="number" id="p-target" min="10" max="300" step="5" inputmode="numeric" value="${num(p.target,90)}"></label><label>Mannschaft<input id="p-team" value="${esc(p.team)}" placeholder="z. B. U14 weiblich" autocomplete="off"></label><label>Schwerpunkt<input id="p-focus" value="${esc(p.focus)}" placeholder="z. B. Pick & Roll" autocomplete="off"></label></div></div>
  <div class="psum" id="p-sum"></div>
  <ol class="blocks" id="p-blocks"></ol>
  <div class="padd"><button class="btn pri" id="p-addlib" data-ic="plus">Übung aus Bibliothek</button>${QUICK.map((q,i)=>`<button class="chip" data-quick="${i}">${esc(q.title)} · ${q.minutes} Min</button>`).join('')}</div>
  <label class="notes">Notizen<textarea id="p-notes" rows="3" placeholder="Material, Hallenzeit, wer fehlt …">${esc(p.notes)}</textarea></label>
  <div class="pact"><button class="btn" id="p-copytxt" data-ic="copy">Als Text kopieren</button><button class="btn" id="p-share" data-ic="share">Als Datei teilen</button><button class="btn" id="p-dup">Duplizieren</button><button class="btn ghost danger" id="p-del" data-ic="trash">Plan löschen</button></div>`;
 icons(ed);renderSum();renderBlocks();
}
let sumWas={p:null,n:0};
function renderSum(){
 const el=$('#p-sum'),p=planById(curPlan);if(!el||!p)return;
 const bl=blocksOf(p),tot=planTotal(p),tg=Math.max(1,num(p.target,90)),max=Math.max(tot,tg),st0=toMin(p.start);
 let acc=0;
 const segs=bl.map((b,i)=>{const m=num(b.minutes),s=st0+acc;acc+=m;return `<i style="width:${(m/max*100).toFixed(2)}%" class="${i%2?'z':''}${acc>tg?' ov':''}" title="${hm(s)} ${esc(b.title)} · ${m} Min"></i>`}).join('');
 const rest=tot<tg?`<i class="rest" style="width:${((tg-tot)/max*100).toFixed(2)}%" title="Noch ${tg-tot} Min frei"></i>`:'';
 const cats={};bl.forEach(b=>{const c=b.cat||'Sonstiges';cats[c]=(cats[c]||0)+num(b.minutes)});
 const cmax=Math.max(1,...Object.values(cats)),diff=tot-tg;
 const crow=Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,m])=>`<div class="crow"><span>${esc(c)}</span><span class="bar"><i style="width:${(m/cmax*100).toFixed(1)}%"></i></span><b>${m} Min</b></div>`).join('');
 el.innerHTML=`<div class="sumtop"><div class="big"><b>${tot}</b><span>von ${tg} Min geplant<br>${hm(st0)}–${hm(st0+tot)} Uhr · ${diff>0?`<em>${diff} Min zu lang</em>`:diff<0?`noch ${-diff} Min frei`:'passt genau'}</span></div><button class="btn go" id="p-live" data-ic="play"${bl.length?'':' disabled'}>Training starten</button></div>
 <div class="tl" role="img" aria-label="Ablauf mit ${bl.length} Blöcken, ${tot} von ${tg} Minuten">${segs}${rest}</div>${crow?`<div class="cats" aria-label="Minuten je Kategorie">${crow}</div>`:''}`;
 icons(el);
 // the total rolls up or down when it changes
 if(sumWas.p===p.id&&sumWas.n!==tot)mo($('.big b',el),[{opacity:.2,transform:`translateY(${tot>sumWas.n?'45%':'-45%'})`},{opacity:1,transform:'none'}],260);sumWas={p:p.id,n:tot};
}
function renderBlocks(){
 const ol=$('#p-blocks'),p=planById(curPlan);if(!ol||!p)return;
 const bl=blocksOf(p),st0=toMin(p.start);let acc=0;
 ol.innerHTML=bl.length?bl.map((b,i)=>{const s=st0+acc;acc+=num(b.minutes);const it=b.itemId?findItem(b.itemId):null;
  return `<li class="blk" data-b="${esc(b.id)}"><div class="bts"><div class="bt"><b>${hm(s)}</b><span>bis ${hm(s+num(b.minutes))}</span></div>${bl.length>1?`<span class="bgrip" title="Ziehen zum Verschieben" aria-hidden="true">${ic('grip',18)}</span>`:''}</div>
  <div class="bth">${it?`<button class="thb" data-view="${esc(it.id)}" aria-label="${esc(it.title)} ansehen">${thumbHTML(it)}</button>`:`<span class="cat0">${esc(b.cat||'')}</span>`}</div>
  <div class="bm"><input class="bti" data-f="title" value="${esc(b.title)}" aria-label="Titel des Blocks" autocomplete="off"><div class="bsub"><select data-f="cat" aria-label="Kategorie">${[...CATS,...ACATS,...VCATS].map(c=>`<option${c===b.cat?' selected':''}>${esc(c)}</option>`).join('')}</select>${b.itemId?`<input data-f="note" value="${esc(b.note)}" placeholder="Notiz: Gruppen, Material …" aria-label="Notiz" autocomplete="off">`:''}</div>${b.itemId?'':noteEditor(b)}<div class="bx"><div class="rls">${rulesHTML(b)}</div><div class="sbs">${subsHTML(b)}</div></div></div>
  <div class="bc"><div class="bn"><button class="btn icon" data-act="dec" aria-label="Eine Minute weniger">−</button><input type="number" data-f="minutes" value="${num(b.minutes)}" min="1" max="240" inputmode="numeric" aria-label="Minuten"><button class="btn icon" data-act="inc" aria-label="Eine Minute mehr">+</button></div>
  <div class="bo"><button class="btn icon ghost" data-act="up" aria-label="Nach oben"${i?'':' disabled'}>${ic('up',18)}</button><button class="btn icon ghost" data-act="down" aria-label="Nach unten"${i<bl.length-1?'':' disabled'}>${ic('down',18)}</button><button class="btn icon ghost danger" data-act="del" aria-label="Block entfernen">${ic('x',18)}</button></div></div></li>`}).join('')
  :'<li class="bempty">Noch keine Blöcke. Füge Übungen aus der Bibliothek oder eigene Blöcke hinzu.</li>';
 $$('.nlt',ol).forEach(noteSize);
}
function patchTimes(){
 const p=planById(curPlan);if(!p)return;let acc=0;const st0=toMin(p.start);
 for(const b of blocksOf(p)){const el=$(`.blk[data-b="${CSS.escape(b.id)}"] .bt`);if(el)el.innerHTML=`<b>${hm(st0+acc)}</b><span>bis ${hm(st0+acc+num(b.minutes))}</span>`;acc+=num(b.minutes)}
}
function addBlock(b){
 const p=planById(curPlan);if(!p)return;const nb={id:uid(),itemId:null,title:b.title,cat:b.cat||'Spielform',minutes:num(b.minutes,10),note:''};
 blocksOf(p).push(nb);touchPlan(p,0);renderSum();flip(()=>$('#p-blocks'),'.blk','b',renderBlocks);renderPlanList();
 const inp=$(`.blk[data-b="${CSS.escape(nb.id)}"] .bti`);if(inp){inp.scrollIntoView({block:'center'});if(b.title==='Eigener Block')inp.select()}
}
function blockAct(id,act){
 const p=planById(curPlan);if(!p)return;const bl=blocksOf(p),i=bl.findIndex(b=>b.id===id);if(i<0)return;const b=bl[i];
 if(act==='inc'||act==='dec'){b.minutes=Math.max(1,num(b.minutes)+(act==='inc'?1:-1));const inp=$(`.blk[data-b="${CSS.escape(id)}"] input[data-f=minutes]`);if(inp)inp.value=b.minutes;subInfo(b);touchPlan(p);renderSum();patchTimes();renderPlanList();return}
 if(act==='up'&&i>0)[bl[i-1],bl[i]]=[bl[i],bl[i-1]];
 if(act==='down'&&i<bl.length-1)[bl[i+1],bl[i]]=[bl[i],bl[i+1]];
 if(act==='del'){bl.splice(i,1);toast(`„${b.title}“ entfernt`,{label:'Rückgängig',fn:()=>{const q=planById(p.id);if(!q)return;blocksOf(q).splice(i,0,b);touchPlan(q,0);if(curPlan===q.id){renderSum();flip(()=>$('#p-blocks'),'.blk','b',renderBlocks);renderPlanList()}}})}
 touchPlan(p,0);renderSum();flip(()=>$('#p-blocks'),'.blk','b',renderBlocks);renderPlanList();
 if(act==='up'||act==='down'){const btn=$(`.blk[data-b="${CSS.escape(id)}"] [data-act="${act}"]`);(btn&&!btn.disabled?btn:$(`.blk[data-b="${CSS.escape(id)}"] .bti`)).focus()}
}
// ---------- sub-timers: a block split into parts that run one after the other
const subBox=id=>$(`.blk[data-b="${CSS.escape(id)}"] .sbs`);
function subInfoText(b){
 const d=Math.round(num(b.minutes)*60)-subsSum(subsOf(b));
 return d>0?`noch ${mmss(d)} frei`:d<0?`<em>${mmss(-d)} länger als der Block</em>`:'füllt den Block genau';
}
function subsHTML(b){
 const L=subsOf(b);if(!L.length)return '<button type="button" class="nb" data-sact="split">In Untertimer aufteilen</button>';
 return `<ol class="sbl" aria-label="Untertimer">${L.map((s,i)=>`<li data-si="${i}"><input data-sf="title" value="${esc(s.title)}" maxlength="100" placeholder="Teil ${i+1}" aria-label="Name von Untertimer ${i+1}" autocomplete="off"><span class="sbt"><input type="number" data-sf="m" min="0" max="240" inputmode="numeric" value="${Math.floor(s.sec/60)}" aria-label="Minuten von Untertimer ${i+1}"><b>:</b><input type="number" data-sf="s" min="0" max="59" step="5" inputmode="numeric" value="${pad(s.sec%60)}" aria-label="Sekunden von Untertimer ${i+1}"></span><button type="button" class="btn icon ghost danger" data-sact="del" aria-label="Untertimer ${i+1} entfernen">${ic('x',18)}</button></li>`).join('')}</ol>
 <div class="sbf"><button type="button" class="nb" data-sact="add"${L.length<30?'':' disabled'}>+ Untertimer</button><button type="button" class="nb" data-sact="even">Gleich lang</button><span class="sbi" role="status">${subInfoText(b)}</span></div>`;
}
function subInfo(b){const el=$('.sbi',subBox(b.id)||document.createElement('i'));if(el)el.innerHTML=subInfoText(b)}
// a block is never shorter than its sub-timers once an entry is finished
function subFit(b){
 const m=Math.min(240,Math.ceil(subsSum(subsOf(b))/60));if(m<=num(b.minutes))return;
 b.minutes=m;const inp=$(`.blk[data-b="${CSS.escape(b.id)}"] input[data-f=minutes]`);if(inp)inp.value=m;
}
const subEven=(n,tot)=>Array.from({length:n},(_,i)=>Math.floor(tot*(i+1)/n)-Math.floor(tot*i/n));
function subDone(p,b){touchPlan(p);renderSum();patchTimes();renderPlanList();subInfo(b)}
function subAct(id,act,i){
 const p=planById(curPlan),b=p&&blocksOf(p).find(x=>x.id===id);if(!b)return;
 const L=subsOf(b),tot=Math.max(1,Math.round(num(b.minutes)))*60;let foc=null;
 if(act==='split'){subEven(2,tot).forEach(sec=>L.push({title:'',sec}));foc=0}
 if(act==='add'){const free=tot-subsSum(L);L.push({title:'',sec:free>0?free:L.length?L[L.length-1].sec||60:60});foc=L.length-1}
 if(act==='even')subEven(L.length,tot).forEach((sec,j)=>{L[j].sec=sec});
 if(act==='del'){L.splice(i,1);foc=Math.min(i,L.length-1)}
 if(L.length)b.subs=L;else delete b.subs;
 if(act==='add')subFit(b);
 const box=subBox(id);if(box){flip(()=>$('#p-blocks'),'.blk','b',()=>{box.innerHTML=subsHTML(b)});
  if(act==='add'||act==='split')mo($('.sbl li:last-child',box),[{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none'}],260);
  const f=act==='del'&&foc>=0?$(`[data-si="${foc}"] [data-sact=del]`,box):foc!=null&&foc>=0?$(`[data-si="${foc}"] [data-sf=title]`,box):$(act==='even'?'[data-sact=even]':'[data-sact=split]',box);if(f)f.focus()}
 subDone(p,b);
}
function subInput(t,done){
 const p=planById(curPlan),li=t.closest('.blk'),b=p&&li&&blocksOf(p).find(x=>x.id===li.dataset.b);if(!b)return;
 const row=t.closest('[data-si]'),L=subsOf(b),s=L[+row.dataset.si];if(!s)return;
 if(t.dataset.sf==='title')s.title=t.value.slice(0,100);
 else{const v=k=>Math.max(0,Math.round(num($(`[data-sf=${k}]`,row).value)));s.sec=Math.min(14400,Math.min(240,v('m'))*60+Math.min(59,v('s')))}
 b.subs=L;
 if(done&&t.dataset.sf!=='title'){$('[data-sf=m]',row).value=Math.floor(s.sec/60);$('[data-sf=s]',row).value=pad(s.sec%60);subFit(b)}
 subDone(p,b);
}
const ruleIndent=b=>normRules(b.rules).map(r=>`\n              Constraint: ${r.title}${r.text?' – '+r.text:''}`).join('');
const subIndent=b=>subsOf(b).map((s,i)=>`\n              ${mmss(s.sec)}  ${s.title||'Teil '+(i+1)}`).join('');
function planText(p){
 const st0=toMin(p.start);let acc=0;
 const rows=blocksOf(p).map(b=>{const s=st0+acc;acc+=num(b.minutes);const it=b.itemId?findItem(b.itemId):null,pts=it?ptsArr(it.points).slice(0,2):[];
  return `${hm(s)}–${hm(s+num(b.minutes))}  ${b.title} (${num(b.minutes)} Min)${b.itemId&&b.note?' – '+b.note:''}${b.itemId?'':noteIndent(b)}${ruleIndent(b)}${subIndent(b)}${pts.length?'\n              '+pts.join(' · '):''}${isVid(it)&&it.vid.src==='link'?'\n              Video: '+it.vid.url:''}`});
 const head=[p.title||'Training',[fmtDate(p.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),`${hm(st0)}–${hm(st0+acc)} Uhr`,p.team].filter(Boolean).join(' · ')];
 if(p.focus)head.push('Schwerpunkt: '+p.focus);
 const out=[...head,'',...rows,'',`Gesamt: ${acc} Min`];
 if(p.notes)out.push('','Notizen: '+p.notes);
 return out.join('\n');
}
function copyPlan(){
 const p=planById(curPlan);if(!p)return;const text=planText(p);
 try{navigator.clipboard.writeText(text).then(()=>toast('Plan als Text kopiert'),()=>showCopyFallback(text))}catch(e){showCopyFallback(text)}
}
function sharePlan(){const p=planById(curPlan);if(p)expSave(expData({plans:[p.id]}),p.title||'Training')}
function dupPlan(){const p=planById(curPlan);if(!p||aboSperre('plans',1,dupPlan))return;const cp={...clone(p),id:uid(),title:(p.title||'Training')+' (Kopie)',date:todayStr(),updated:Date.now()};cp.blocks=blocksOf(cp).map(b=>({...b,id:uid()}));put('plans',cp);curPlan=cp.id;ls.set('courtplan.curPlan',curPlan);renderTraining();toast('Plan dupliziert')}
function delPlan(){const p=planById(curPlan);if(!p)return;drop('plans',p.id);curPlan=null;renderTraining();toast(`„${p.title||'Plan'}“ gelöscht`,{label:'Rückgängig',fn:()=>{put('plans',p);curPlan=p.id;if(view==='training')renderTraining()}})}
let edDirty=false;
function refresh(col){
 if(col==='videos'){vRefresh();return}
 if(view==='system')syRefresh();
 if(col==='systems')return;
 if(col==='items'){if(view==='bibliothek')renderLib();renderBoardInfo();if(view==='training'){const ed=$('#p-ed');if(ed&&!ed.contains(document.activeElement))renderBlocks()}return}
 if(view!=='training')return;
 if(curPlan&&!planById(curPlan)){renderTraining();return}
 renderPlanList();const ed=$('#p-ed');
 if(ed&&ed.contains(document.activeElement)&&document.activeElement!==document.body)edDirty=true;else{edDirty=false;renderEditor()}
}

// ---------- free notes in an own block (logic of Apple Notes, see linesHTML in a1.js)
const NOTE_BAR=[['h','Überschrift'],['s','Zwischenüberschrift'],['t','Text'],['ul','• Liste'],['ol','1. Liste'],['cl','Checkliste']];
const noteIndent=b=>{const t=linesText(noteLines(b)).join('\n              ');return t?'\n              '+t:''};
function noteEditor(b){
 return `<div class="nt" data-nb="${esc(b.id)}"><div class="nbody">${linesHTML(noteLines(b),true)}</div>
 <div class="nbar" role="toolbar" aria-label="Formatierung">${NOTE_BAR.map(([k,n])=>`<button type="button" class="nb" data-nk="${k}">${n}</button>`).join('')}<button type="button" class="nb" data-nind="-1" aria-label="Ausrücken">←</button><button type="button" class="nb" data-nind="1" aria-label="Einrücken">→</button></div></div>`;
}
let noteCur={b:null,i:0};
const noteOf=id=>{const p=planById(curPlan);return p?blocksOf(p).find(x=>x.id===id):null};
// the lines of an own block as data we may change (an old note moves in as lines)
function noteData(b){
 if(!Array.isArray(b.lines)||!b.lines.length){b.lines=noteLines(b);b.note=''}
 else b.lines=normLines(b.lines);
 if(!b.lines.length)b.lines=[{k:'t',x:''}];
 return b.lines;
}
const noteSize=ta=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+2+'px'};
function noteDraw(id,i,pos){
 const b=noteOf(id),nt=$(`.nt[data-nb="${CSS.escape(id)}"] .nbody`);if(!b||!nt)return;
 nt.innerHTML=linesHTML(noteData(b),true);$$('.nlt',nt).forEach(noteSize);
 if(i!=null){const ta=$(`.nlt[data-i="${i}"]`,nt);if(ta){ta.focus();const q=pos==null?ta.value.length:Math.min(pos,ta.value.length);ta.setSelectionRange(q,q)}}
}
function noteSave(){const p=planById(curPlan);if(p)touchPlan(p)}
// the kind of a line; text and headings take no indent and no tick
function noteKind(l,k){l.k=k;if(!NL_LIST.has(k))delete l.i;if(k!=='cl')delete l.d}
// Markdown-like shortcuts at the start of a plain line turn it into a heading or a list
function noteShort(l){
 if(l.k!=='t')return false;const m=l.x.match(/^(#{1,2}|[-*•]|\d+[.)]|\[\s?\])\s/);if(!m)return false;
 const t=m[1];noteKind(l,t==='#'?'h':t==='##'?'s':/^\d/.test(t)?'ol':t[0]==='['?'cl':'ul');l.x=l.x.slice(m[0].length);return true;
}
function noteInput(ta){
 const li=ta.closest('.nt'),b=li&&noteOf(li.dataset.nb);if(!b)return;const L=noteData(b),i=+ta.dataset.i,l=L[i];if(!l)return;
 l.x=ta.value.replace(/[\r\n]+/g,' ').slice(0,1000);
 if(noteShort(l)){noteSave();noteDraw(b.id,i,0);return}
 noteSize(ta);noteSave();
}
// Enter: split the line; Enter in an empty list item ends the list; after a heading comes text
function noteEnter(ta){
 const b=noteOf(ta.closest('.nt').dataset.nb),L=noteData(b),i=+ta.dataset.i,l=L[i],at=ta.selectionStart,x=l.x;
 if(NL_LIST.has(l.k)&&!x){if(l.i>0)l.i--;else noteKind(l,'t');noteSave();noteDraw(b.id,i,0);return}
 const nl={k:NL_LIST.has(l.k)?l.k:'t',x:x.slice(at)};if(NL_LIST.has(l.k)&&l.i)nl.i=l.i;
 l.x=x.slice(0,at);L.splice(i+1,0,nl);noteSave();noteDraw(b.id,i+1,0);
}
// Backspace at the start: a list or heading becomes text (a list first steps out), text joins the line above
function noteBack(ta,ev){
 if(ta.selectionStart||ta.selectionEnd)return;
 const b=noteOf(ta.closest('.nt').dataset.nb),L=noteData(b),i=+ta.dataset.i,l=L[i];
 if(l.k!=='t'){ev.preventDefault();if(l.i>0)l.i--;else noteKind(l,'t');noteSave();noteDraw(b.id,i,0);return}
 if(i>0){ev.preventDefault();const q=L[i-1].x.length;L[i-1].x=(L[i-1].x+l.x).slice(0,1000);L.splice(i,1);noteSave();noteDraw(b.id,i-1,q)}
}
// the key right of the cursor at the end of a line joins the next line
function noteForward(ta,ev){
 const b=noteOf(ta.closest('.nt').dataset.nb),L=noteData(b),i=+ta.dataset.i;
 if(ta.selectionStart!==ta.value.length||ta.selectionEnd!==ta.value.length||i>=L.length-1)return;
 ev.preventDefault();const q=L[i].x.length;L[i].x=(L[i].x+L[i+1].x).slice(0,1000);L.splice(i+1,1);noteSave();noteDraw(b.id,i,q);
}
function noteFmt(kind,ind){
 const b=noteOf(noteCur.b);if(!b)return;const L=noteData(b),i=Math.min(noteCur.i,L.length-1),l=L[i];
 if(kind)noteKind(l,l.k===kind&&kind!=='t'?'t':kind);
 if(ind&&NL_LIST.has(l.k))l.i=Math.max(0,Math.min(2,(l.i||0)+ind));
 if(!l.i)delete l.i;
 noteSave();noteDraw(b.id,i);
}
function noteTick(box){
 const b=noteOf(box.closest('.nt').dataset.nb),L=noteData(b),l=L[+box.dataset.ck];if(!l||l.k!=='cl')return;
 const ae=document.activeElement,had=ae&&ae.classList&&ae.classList.contains('nlt')&&ae.closest('.nt')===box.closest('.nt');
 if(l.d)delete l.d;else l.d=true;noteSave();noteDraw(b.id,had?+ae.dataset.i:undefined,had?ae.selectionStart:undefined);
}
function notePaste(ta,ev){
 const t=(ev.clipboardData||window.clipboardData)?.getData('text')||'';if(!/[\r\n]/.test(t))return;
 ev.preventDefault();
 const b=noteOf(ta.closest('.nt').dataset.nb),L=noteData(b),i=+ta.dataset.i,l=L[i],a=ta.selectionStart,e=ta.selectionEnd;
 const parts=t.replace(/\r/g,'').split('\n').slice(0,200),tail=l.x.slice(e);
 l.x=(l.x.slice(0,a)+parts[0]).slice(0,1000);
 const add=parts.slice(1).map(x=>{const n={k:NL_LIST.has(l.k)?l.k:'t',x:x.slice(0,1000)};if(NL_LIST.has(l.k)&&l.i)n.i=l.i;return n});
 if(!add.length){l.x=(l.x+tail).slice(0,1000);noteSave();noteDraw(b.id,i,l.x.length-tail.length);return}
 const last=add[add.length-1],q=last.x.length;last.x=(last.x+tail).slice(0,1000);
 L.splice(i+1,0,...add);noteSave();noteDraw(b.id,i+add.length,q);
}
{
 const tr=$('#tr'),isNlt=t=>!!(t&&t.classList&&t.classList.contains('nlt'));
 tr.addEventListener('input',e=>{if(isNlt(e.target))noteInput(e.target)});
 tr.addEventListener('beforeinput',e=>{if(isNlt(e.target)&&(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak')){e.preventDefault();noteEnter(e.target)}});
 tr.addEventListener('keydown',e=>{const t=e.target;if(!isNlt(t)||e.isComposing)return;
  if(e.key==='Backspace')noteBack(t,e);else if(e.key==='Delete')noteForward(t,e);
  else if(e.key==='Tab'){const b=noteOf(t.closest('.nt').dataset.nb),l=b&&noteData(b)[+t.dataset.i];if(l&&NL_LIST.has(l.k)){e.preventDefault();noteCur={b:b.id,i:+t.dataset.i};noteFmt(null,e.shiftKey?-1:1)}}
  else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!e.shiftKey&&t.selectionStart===t.selectionEnd){
   const up=e.key==='ArrowUp',edge=up?t.selectionStart===0:t.selectionStart===t.value.length,nx=$(`.nlt[data-i="${+t.dataset.i+(up?-1:1)}"]`,t.closest('.nbody'));
   if(edge&&nx){e.preventDefault();nx.focus();const q=up?nx.value.length:0;nx.setSelectionRange(q,q)}}});
 tr.addEventListener('paste',e=>{if(isNlt(e.target))notePaste(e.target,e)});
 tr.addEventListener('focusin',e=>{if(isNlt(e.target))noteCur={b:e.target.closest('.nt').dataset.nb,i:+e.target.dataset.i}});
 // the format buttons and the ticks keep the focus where it is
 tr.addEventListener('mousedown',e=>{if(e.target.closest('.nbar,.ck'))e.preventDefault()});
 tr.addEventListener('click',e=>{const b=e.target.closest('.nb,.ck');if(!b||!b.closest('.nt'))return;
  if(b.classList.contains('ck'))noteTick(b);else noteFmt(b.dataset.nk||null,b.dataset.nind?+b.dataset.nind:0)});
}
