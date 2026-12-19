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
 const p={id:uid(),title:'Training am '+fmtDate(todayStr(),{day:'2-digit',month:'2-digit'}),date:todayStr(),start:'18:00',team:'',target:90,focus:'',notes:'',blocks,updated:Date.now(),...extra};
 put('plans',p);curPlan=p.id;ls.set('courtplan.curPlan',curPlan);
 if(view!=='training')location.hash='training';else renderTraining();
 return p;
}
function fromTemplate(){
 const blocks=TEMPLATE.blocks.map(([k,m,cat])=>{const it=SAMPLES.find(s=>s.id===k);return it?{...blockFrom(it),minutes:m}:{id:uid(),itemId:null,title:k,cat:cat||'Spielform',minutes:m,note:''}});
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
}
function renderBlocks(){
 const ol=$('#p-blocks'),p=planById(curPlan);if(!ol||!p)return;
 const bl=blocksOf(p),st0=toMin(p.start);let acc=0;
 ol.innerHTML=bl.length?bl.map((b,i)=>{const s=st0+acc;acc+=num(b.minutes);const it=b.itemId?findItem(b.itemId):null;
  return `<li class="blk" data-b="${esc(b.id)}"><div class="bt" style="--m:${num(b.minutes)}"><b>${hm(s)}</b><span>bis ${hm(s+num(b.minutes))}</span></div>
  <div class="bth">${it?`<button class="thb" data-view="${esc(it.id)}" aria-label="${esc(it.title)} ansehen">${diagramSVG(it.diagram,0,true)}</button>`:`<span class="cat0">${esc(b.cat||'')}</span>`}</div>
  <div class="bm"><input class="bti" data-f="title" value="${esc(b.title)}" aria-label="Titel des Blocks" autocomplete="off"><div class="bsub"><select data-f="cat" aria-label="Kategorie">${[...CATS,...ACATS].map(c=>`<option${c===b.cat?' selected':''}>${esc(c)}</option>`).join('')}</select><input data-f="note" value="${esc(b.note)}" placeholder="Notiz: Gruppen, Material …" aria-label="Notiz" autocomplete="off"></div></div>
  <div class="bc"><div class="bn"><button class="btn icon" data-act="dec" aria-label="Eine Minute weniger">−</button><input type="number" data-f="minutes" value="${num(b.minutes)}" min="1" max="240" inputmode="numeric" aria-label="Minuten"><button class="btn icon" data-act="inc" aria-label="Eine Minute mehr">+</button></div>
  <div class="bo"><button class="btn icon ghost" data-act="up" aria-label="Nach oben"${i?'':' disabled'}>${ic('up',18)}</button><button class="btn icon ghost" data-act="down" aria-label="Nach unten"${i<bl.length-1?'':' disabled'}>${ic('down',18)}</button><button class="btn icon ghost danger" data-act="del" aria-label="Block entfernen">${ic('x',18)}</button></div></div></li>`}).join('')
  :'<li class="bempty">Noch keine Blöcke. Füge Übungen aus der Bibliothek oder eigene Blöcke hinzu.</li>';
}
function patchTimes(){
 const p=planById(curPlan);if(!p)return;let acc=0;const st0=toMin(p.start);
 for(const b of blocksOf(p)){const el=$(`.blk[data-b="${CSS.escape(b.id)}"] .bt`);if(el){el.innerHTML=`<b>${hm(st0+acc)}</b><span>bis ${hm(st0+acc+num(b.minutes))}</span>`;el.style.setProperty('--m',num(b.minutes))}acc+=num(b.minutes)}
}
function addBlock(b){
 const p=planById(curPlan);if(!p)return;const nb={id:uid(),itemId:null,title:b.title,cat:b.cat||'Spielform',minutes:num(b.minutes,10),note:''};
 blocksOf(p).push(nb);touchPlan(p,0);renderSum();renderBlocks();renderPlanList();
 const inp=$(`.blk[data-b="${CSS.escape(nb.id)}"] .bti`);if(inp){inp.scrollIntoView({block:'center'});if(b.title==='Eigener Block')inp.select()}
}
function blockAct(id,act){
 const p=planById(curPlan);if(!p)return;const bl=blocksOf(p),i=bl.findIndex(b=>b.id===id);if(i<0)return;const b=bl[i];
 if(act==='inc'||act==='dec'){b.minutes=Math.max(1,num(b.minutes)+(act==='inc'?1:-1));const inp=$(`.blk[data-b="${CSS.escape(id)}"] input[data-f=minutes]`);if(inp)inp.value=b.minutes;touchPlan(p);renderSum();patchTimes();renderPlanList();return}
 if(act==='up'&&i>0)[bl[i-1],bl[i]]=[bl[i],bl[i-1]];
 if(act==='down'&&i<bl.length-1)[bl[i+1],bl[i]]=[bl[i],bl[i+1]];
 if(act==='del'){bl.splice(i,1);toast(`„${b.title}“ entfernt`,{label:'Rückgängig',fn:()=>{const q=planById(p.id);if(!q)return;blocksOf(q).splice(i,0,b);touchPlan(q,0);if(curPlan===q.id){renderSum();renderBlocks();renderPlanList()}}})}
 touchPlan(p,0);renderSum();renderBlocks();renderPlanList();
 if(act==='up'||act==='down'){const btn=$(`.blk[data-b="${CSS.escape(id)}"] [data-act="${act}"]`);(btn&&!btn.disabled?btn:$(`.blk[data-b="${CSS.escape(id)}"] .bti`)).focus()}
}
function planText(p){
 const st0=toMin(p.start);let acc=0;
 const rows=blocksOf(p).map(b=>{const s=st0+acc;acc+=num(b.minutes);const it=b.itemId?findItem(b.itemId):null,pts=it?ptsArr(it.points).slice(0,2):[];
  return `${hm(s)}–${hm(s+num(b.minutes))}  ${b.title} (${num(b.minutes)} Min)${b.note?' – '+b.note:''}${pts.length?'\n              '+pts.join(' · '):''}`});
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
function dupPlan(){const p=planById(curPlan);if(!p)return;const cp={...clone(p),id:uid(),title:(p.title||'Training')+' (Kopie)',date:todayStr(),updated:Date.now()};cp.blocks=blocksOf(cp).map(b=>({...b,id:uid()}));put('plans',cp);curPlan=cp.id;ls.set('courtplan.curPlan',curPlan);renderTraining();toast('Plan dupliziert')}
function delPlan(){const p=planById(curPlan);if(!p)return;drop('plans',p.id);curPlan=null;renderTraining();toast(`„${p.title||'Plan'}“ gelöscht`,{label:'Rückgängig',fn:()=>{put('plans',p);curPlan=p.id;if(view==='training')renderTraining()}})}
let edDirty=false;
function refresh(col){
 if(col==='videos'){vRefresh();return}
 if(col==='items'){if(view==='bibliothek')renderLib();renderBoardInfo();if(view==='training'){const ed=$('#p-ed');if(ed&&!ed.contains(document.activeElement))renderBlocks()}return}
 if(view!=='training')return;
 if(curPlan&&!planById(curPlan)){renderTraining();return}
 renderPlanList();const ed=$('#p-ed');
 if(ed&&ed.contains(document.activeElement)&&document.activeElement!==document.body)edDirty=true;else{edDirty=false;renderEditor()}
}
