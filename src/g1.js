// ---------- playing system: what a team plays, when it plays it and how it defends. A system is one entry of the list
// „systems“: {id,title,team,level,notes,principles[],roles[5]{o,d},entries[],trig{o[],d[]},active,updated}
//  entry:   {id,side:'o'|'d',grp,itemId|null,title,call,note,stat:0|1|2,trig[]}   itemId links a library entry, null is a rule in words
//  trigger: {id,w,t,ref}   „Wenn w, dann t“; ref 'e:ID' points to an entry of the system, 'i:ID' to one of the library
// The current system is the one with the highest „active“ (a time), so choosing one writes only that one.
const SYG={o:{mann:'Gegen Mann-Mann',zone:'Gegen Zone',fast:'Schnellangriff',press:'Gegen Presse',base:'Einwurf Grundlinie',side:'Einwurf Seite',end:'Spielende'},
 d:{form:'Grundformation',pnr:'Pick & Roll',off:'Blöcke ohne Ball',help:'Hilfe und Rotation',post:'Post',press:'Presse',back:'Rückzug',inb:'Einwürfe'}};
const SYN={o:'Angriff',d:'Verteidigung'},SYT={o:'Angriff',d:'Verteidigung',t:'Trigger',g:'Grundlagen'},SYST=['Geplant','Im Aufbau','Sitzt'];
// library categories that go with a group come first in the picker
const SYC={mann:'Angriff Mann-Mann',zone:'Angriff Zone',fast:'Schnellangriff',base:'Einwurf',side:'Einwurf',inb:'Einwurf',form:'Verteidigung',help:'Verteidigung',back:'Verteidigung',pnr:'Pick & Roll'};
const SYW={o:['Verteidigung wechselt','zwei gehen auf den Ball','Pass wird verhindert','Gegner spielt Zone','Ballgewinn','letzter Angriff'],
 d:['Block am Ball','Ball in der Zone','Ball in der Ecke','Wurf geht weg','Gegner überlädt eine Seite','letzter Angriff']};
const SYMAX=200,SYTMAX=30;
const SY={cur:null,tab:'o',edit:null,sheet:'o',dirty:false};
const syTr=L=>(Array.isArray(L)?L:[]).filter(ioObj).slice(0,SYTMAX).map(t=>({id:ioId(t.id)||uid(),w:ioStr(t.w,300),t:ioStr(t.t,300),ref:/^[ei]:./.test(t.ref)&&t.ref.length<=122?t.ref:''}));
// the shape of a system, whatever comes in (a file, the account)
function sySafe(o){
 const roles=Array.isArray(o.roles)?o.roles:[],tr=ioObj(o.trig)?o.trig:{},ids=new Set();
 return {id:o.id,title:ioStr(o.title,200),team:ioStr(o.team,120),level:LEVELS.includes(o.level)?o.level:'',notes:ioStr(o.notes,20000),
  principles:(Array.isArray(o.principles)?o.principles:[]).map(x=>ioStr(x,300)).filter(x=>x.trim()).slice(0,12),
  roles:[0,1,2,3,4].map(i=>({o:ioStr(ioObj(roles[i])?roles[i].o:'',300),d:ioStr(ioObj(roles[i])?roles[i].d:'',300)})),
  entries:(Array.isArray(o.entries)?o.entries:[]).filter(e=>ioObj(e)&&SYG[e.side]&&Object.hasOwn(SYG,e.side)&&Object.hasOwn(SYG[e.side],e.grp)).slice(0,SYMAX).map(e=>{let id=ioId(e.id);if(!id||ids.has(id))id=uid();ids.add(id);
   return {id,side:e.side,grp:e.grp,itemId:ioId(e.itemId),title:ioStr(e.title,300),call:ioStr(e.call,60),note:ioStr(e.note,2000),stat:[0,1,2].includes(e.stat)?e.stat:0,trig:syTr(e.trig)}}),
  trig:{o:syTr(tr.o),d:syTr(tr.d)},active:ioNum(o.active,0),updated:ioNum(o.updated,0)};
}
function ioSystem(o){
 if(!ioObj(o)||!ioId(o.id)||(Array.isArray(o.entries)&&o.entries.length>SYMAX))return null;
 const y=sySafe(o);return JSON.stringify(y).length>240000?null:y;
}
const syTrigs=y=>[...y.entries.flatMap(e=>e.trig),...y.trig.o,...y.trig.d];
// the library entries a system uses, and the same system with other ids for them (an import as copies)
const syItems=o=>{const y=sySafe(o);return [...y.entries.map(e=>e.itemId),...syTrigs(y).map(t=>t.ref.startsWith('i:')?t.ref.slice(2):null)].filter(Boolean)};
function syRemap(o,map){
 const y=sySafe(o);for(const e of y.entries)if(map[e.itemId])e.itemId=map[e.itemId];
 for(const t of syTrigs(y)){const n=t.ref.startsWith('i:')&&map[t.ref.slice(2)];if(n)t.ref='i:'+n}
 return y;
}

// ---------- the list and the changes
const syRaw=id=>S.systems.findIndex(y=>y.id===id);
// what comes from the storage gets its full shape once, in place
function syGet(id){const i=syRaw(id);if(i<0)return null;const y=S.systems[i];if(!SYSEEN.has(y)){const z=sySafe(y);S.systems[i]=z;SYSEEN.add(z);return z}return y}
const SYSEEN=new WeakSet();
const syList=()=>S.systems.map(y=>syGet(y.id)).sort((a,b)=>b.active-a.active||b.updated-a.updated);
const syCur=()=>SY.cur?syGet(SY.cur):null;
const syTitle=e=>{const it=e.itemId&&findItem(e.itemId);return it?it.title||'Ohne Titel':e.title||SYOLD[e.itemId]||''};
// the examples older versions had: a system that used them keeps their names
const SYOLD={'s-horns':'Horns – Pick & Roll','s-5out':'5-Out Pass und Schnitt','s-zone':'Gegen die 2-3-Zone: Hoch-Tief','s-box':'Box – Einwurf von der Grundlinie','a-drag':'Drag Screen – Block im Übergang'};
function touchSys(y,delay=700){
 for(const e of y.entries)if(e.itemId)e.title=syTitle(e);
 y.updated=Date.now();if(JSON.stringify(y).length>240000){toast('Das Spielsystem ist zu groß. Bitte Texte kürzen');return}
 SYSEEN.add(y);put('systems',y,delay);
}
const sySystem=(x={})=>sySafe({id:uid(),title:'Spielsystem '+new Date().getFullYear(),active:S.systems.length?0:Date.now(),...x});
function newSystem(x){if(aboSperre('systems',1,()=>newSystem(x)))return null;const y=sySystem(x);touchSys(y,0);SY.cur=y.id;SY.tab=x?'o':'g';renderSystem();if(!x){const t=$('#sy-title');t.focus();t.select()}return y}
function sampleSystem(){
 if(aboSperre('systems',1,sampleSystem))return;
 const e=(side,grp,itemId,title,call,stat,trig=[],note='')=>({id:uid(),side,grp,itemId,title,call,stat,note,trig:trig.map(([w,t,ref])=>({id:uid(),w,t,ref:ref?'i:'+ref:''}))});
 const y=newSystem({title:'Beispiel: U14',team:'U14',level:'U14',principles:['Tempo nach jedem Ballgewinn','Erst Zone, dann Dreier','Ball nicht länger als 2 Sekunden halten'],
  roles:[['Aufbau, sagt an','Druck auf den Ball'],['Ecke, Schnitte zum Korb','nimmt den Flügel'],['Ecke, Schnitte zum Korb','nimmt den Flügel'],['Block und Kurzpass','Hilfe von der ballfernen Seite'],['Block und Abrollen','schützt den Korb']].map(([o,d])=>({o,d})),
  entries:[e('o','mann',null,'Horns: Pick & Roll an der Spitze','Horns',2,[['Verteidigung wechselt','Slip, früh zum Korb'],['zwei gehen auf den Ball','Short Roll zur Freiwurflinie'],['Pass zur Großen ist zu','Hand-off auf dem Flügel']]),
   e('o','mann',null,'Alle fünf außen: passen und schneiden','Fünf',1,[['Pass wird verhindert','Backdoor']]),e('o','zone',null,'Gegen die Zone: Ball in die Mitte','Zwei-Drei',0,[['Mitte ist offen','Wurf von der Freiwurflinie']]),
   e('o','fast',null,'Früher Block im Schnellangriff','Schnell',1,[['kein schneller Abschluss','in Horns aufstellen']]),e('o','base',null,'Einwurf von der Grundlinie aus der Box','Box',2),
   e('d','form',null,'Mann-Mann ab der Mittellinie','Mann',2,[],'Druck auf den Ball, ein Pass entfernt im Passweg.'),
   e('d','pnr',null,'Seitlicher Pick & Roll: nach außen drängen','Außen',1,[['Block am Ball in der Mitte','kurz heraustreten und zurück']],'Nicht in die Mitte lassen.'),
   e('d','help',null,'Hilfe kommt von der ballfernen Seite','Hilfe',1,[['Ball in der Zone','unterste Helferin stoppt, alle rücken nach']]),e('d','back',null,'Erst Korb, dann Ball','Zurück',2,[['Wurf geht weg','zwei laufen sofort zurück']])],
  trig:{o:[{w:'Ballgewinn',t:'zuerst Schnellangriff'}],d:[]}});
 toast(`„${y.title}“ angelegt. Alles lässt sich ändern`);
}
function dupSystem(){const y=syCur();if(!y)return;if(newSystem({...clone(y),id:uid(),title:(y.title||'Spielsystem')+' (Kopie)',active:0}))toast('Spielsystem dupliziert')}
function delSystem(){
 const y=syCur();if(!y)return;const was=syList()[0]===y;drop('systems',y.id);SY.cur=null;
 const n=syList()[0];if(was&&n){n.active=Date.now();touchSys(n,0)}
 renderSystem();toast(`„${y.title||'Spielsystem'}“ gelöscht`,{label:'Rückgängig',fn:()=>{if(was)y.active=Date.now();put('systems',y);SY.cur=y.id;syRefresh()}});
}
function syEntry(y,side,grp,itemId,title=''){
 if(y.entries.length>=SYMAX){toast(`Mehr als ${SYMAX} Einträge passen nicht in ein System`);return null}
 const e={id:uid(),side,grp,itemId,title,call:'',note:'',stat:0,trig:[]};y.entries.push(e);touchSys(y,0);return e;
}
function syDrop(y,e){
 const i=y.entries.indexOf(e);if(i<0)return;y.entries.splice(i,1);touchSys(y,0);
 toast(`„${syTitle(e)||'Regel'}“ aus dem System entfernt`,{label:'Rückgängig',fn:()=>{const q=syGet(y.id);if(!q)return;q.entries.splice(i,0,e);touchSys(q,0);syRefresh()}});
}
const syGrp=(y,side,grp)=>y.entries.filter(e=>e.side===side&&e.grp===grp);
// one group in a new order: the entries of the others keep their places
function syOrder(y,L){const s=new Set(L);let i=0;y.entries=y.entries.map(e=>s.has(e)?L[i++]:e);touchSys(y,0)}
function syMove(y,e,d){const L=syGrp(y,e.side,e.grp),i=L.indexOf(e),j=i+d;if(j<0||j>=L.length)return false;[L[i],L[j]]=[L[j],L[i]];syOrder(y,L);return true}

// a play drawn for a group: the board remembers where it belongs until it is saved
const syLinkOf=b=>{const l=b&&b.link,y=l&&syGet(l.sys);return y&&SYG[l.side]&&SYG[l.side][l.grp]?y:null};
function syDraw(side,grp){
 const y=syCur();if(!y)return;if(dlg.open)dlg.close();location.hash='tafel';newBoard();
 B.link={sys:y.id,side,grp};const c=SYC[grp];if(c&&CATS.includes(c))B.meta.cat=c;if(y.level)B.meta.level=y.level;fillForm();renderBoardInfo();saveDraft();
}
function sySaved(it){const y=syLinkOf(B);if(!y){B.link=null;return ''}const {side,grp}=B.link;B.link=null;return syEntry(y,side,grp,it.id,it.title)?SYG[side][grp]:''}

// when the linked entries stand in training plans
function syPlanned(){
 const m=new Map(),now=todayStr();
 for(const p of S.plans)for(const b of Array.isArray(p.blocks)?p.blocks:[])if(b&&b.itemId&&p.date){const r=m.get(b.itemId)||{};if(p.date<=now){if(!r.last||p.date>r.last)r.last=p.date}else if(!r.next||p.date<r.next)r.next=p.date;m.set(b.itemId,r)}
 const f=d=>fmtDate(d,{day:'2-digit',month:'2-digit',...(d.slice(0,4)===now.slice(0,4)?{}:{year:'numeric'})});
 return id=>{const r=m.get(id);return !r?'Noch in keinem Plan':[r.last?'Zuletzt eingeplant: '+f(r.last):'',r.next?'Eingeplant für: '+f(r.next):''].filter(Boolean).join(' · ')};
}

// ---------- the area
const syDot=n=>`<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="${n===2?'currentColor':'none'}" stroke="currentColor" stroke-width="1.5"/>${n===1?'<path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/>':''}</svg>`;
const syRef=(y,t)=>{const id=t.ref.slice(2);return t.ref.startsWith('e:')?y.entries.find(e=>e.id===id):t.ref?findItem(id):null};
// „Wenn … Dann …“; a linked answer can be tapped
const syWD=(y,L,tap=true)=>L.filter(t=>t.w||t.t).map(t=>{const r=syRef(y,t),x=esc(t.t||(r&&(t.ref[0]==='e'?syTitle(r):r.title))||'–');
 return `<div class="sywd"><b>Wenn</b><span>${esc(t.w||'–')}</span><b>Dann</b><span>${r&&tap?`<button class="sylk" data-ref="${esc(t.ref)}" data-k="r${esc(t.id)}">${x}</button>`:x}</span></div>`}).join('');
function syRow(y,e,pl,many){
 const it=e.itemId?findItem(e.itemId):null,t=syTitle(e)||'Regel ohne Text',id=esc(e.id);
 return `<li class="sye${it?'':' txt'}" data-e="${id}">${it?`<button class="thb" data-view="${esc(it.id)}" data-k="t${id}" aria-label="${esc(t)} ansehen">${thumbHTML(it)}</button>`:''}
 <div class="sytx"><div class="syh"><h3>${esc(t)}</h3>${e.call?`<span class="sycall"><span class="sr">Ansage: </span>${esc(e.call)}</span>`:''}</div>${e.itemId&&!it?'<p class="sysm">Nicht mehr in der Bibliothek</p>':''}${e.note?`<p class="synote">${esc(e.note)}</p>`:''}${syWD(y,e.trig)}${it?`<p class="sysm">${pl(it.id)}</p>`:''}</div>
 <div class="syax"><label class="systat">${syDot(e.stat)}<span aria-hidden="true">${SYST[e.stat]}</span><select data-stat data-k="s${id}" aria-label="Stand: ${esc(t)}">${SYST.map((s,i)=>`<option value="${i}"${i===e.stat?' selected':''}>${s}</option>`).join('')}</select></label>${many?`<button class="bgrip" data-k="g${id}" aria-label="${esc(t)} verschieben, auch mit Pfeil hoch und runter" title="Ziehen zum Verschieben">${ic('grip',18)}</button>`:''}<button class="btn icon ghost" data-edit="${id}" data-k="m${id}" aria-label="${esc(t)} bearbeiten">${ic('more')}</button></div></li>`;
}
function sySide(y,s){
 const pl=syPlanned(),G=Object.entries(SYG[s]),free=G.filter(([g])=>!syGrp(y,s,g).length);
 return G.map(([g,n])=>{const L=syGrp(y,s,g);return L.length?`<section class="sypane" aria-label="${esc(n)}"><header><h2>${esc(n)}</h2><button class="btn ghost" data-add="${g}" data-k="a${g}" data-ic="plus"><span class="syw">Spielzug</span><span class="syn">Eintrag</span></button><button class="btn ghost syw" data-rule="${g}" data-k="u${g}" data-ic="plus">Regel</button></header><ul>${L.map(e=>syRow(y,e,pl,L.length>1)).join('')}</ul></section>`:''}).join('')
  +(free.length?`<div class="syfree"><h2>${free.length===G.length?'Womit fängst du an?':'Noch offen'}</h2><div>${free.map(([g,n])=>`<button class="chip" data-add="${g}" data-k="a${g}" data-ic="plus">${esc(n)}</button>`).join('')}</div></div>`:'');
}
const syTabT=y=>['o','d'].map(s=>{const E=y.entries.filter(e=>e.side===s&&e.trig.some(t=>t.w||t.t)),G=y.trig[s];
 return `<section class="sypane" aria-label="${SYN[s]}"><header><h2>${SYN[s]}</h2><button class="btn ghost" data-gen="${s}" data-k="n${s}"${G.length?'':' data-ic="plus"'}>${G.length?'Bearbeiten':'Für das ganze System'}</button></header><ul>${G.length?`<li class="sye txt"><div class="sytx"><h3>Gilt immer</h3>${syWD(y,G)}</div></li>`:''}
 ${E.map(e=>`<li class="sye txt tr1"><div class="sytx"><div class="syh"><h3>${esc(syTitle(e)||'Regel ohne Text')}</h3>${e.call?`<span class="sycall">${esc(e.call)}</span>`:''}</div>${syWD(y,e.trig)}</div><div class="syax"><button class="btn icon ghost" data-edit="${esc(e.id)}" data-k="m${esc(e.id)}" aria-label="${esc(syTitle(e))} bearbeiten">${ic('more')}</button></div></li>`).join('')}${E.length||G.length?'':'<li class="sye txt"><p class="sysm">Noch keine Trigger. Zu einem Eintrag gehören sie in sein Fenster, hier stehen dann alle zusammen.</p></li>'}</ul></section>`}).join('');
const syTabG=y=>`<section class="sypane syform"><div class="pf"><label>Mannschaft<input data-yf="team" data-k="team" maxlength="120" value="${esc(y.team)}" autocomplete="off"></label><label>Altersstufe<select data-yf="level" data-k="level"><option value="">Keine Angabe</option>${LEVELS.map(l=>`<option${l===y.level?' selected':''}>${l}</option>`).join('')}</select></label></div>
 <label>Prinzipien, eines pro Zeile<textarea data-yf="principles" data-k="principles" rows="5" placeholder="Drei bis fünf Sätze, die immer gelten">${esc(y.principles.join('\n'))}</textarea></label>
 <label>Notizen<textarea data-yf="notes" data-k="notes" rows="3" maxlength="20000">${esc(y.notes)}</textarea></label></section>
 <section class="sypane syform"><h2>Rollen</h2><p class="sysm">Nur die Positionen, ohne Namen von Spieler:innen.</p>${y.roles.map((r,i)=>`<div class="syrole" role="group" aria-label="Position ${i+1}"><b aria-hidden="true">${i+1}</b><label>Im Angriff<input data-role="${i}" data-s="o" data-k="o${i}" maxlength="300" value="${esc(r.o)}" autocomplete="off"></label><label>In der Verteidigung<input data-role="${i}" data-s="d" data-k="d${i}" maxlength="300" value="${esc(r.d)}" autocomplete="off"></label></div>`).join('')}</section>`;
const syPrin=y=>y.principles.map(p=>`<li>${esc(p)}</li>`).join('');
const syCount=y=>{const n=y.entries.length,t=syTrigs(y).filter(t=>t.w||t.t).length;return `${n} ${n===1?'Eintrag':'Einträge'} · ${t} Trigger`};
const syItem=(y,i)=>`<li><button class="pl" data-sys="${esc(y.id)}" data-k="y${esc(y.id)}" aria-current="${y.id===SY.cur}"><span class="pd">${i?'Weiteres System':'Aktuell'}</span><span class="pt">${esc(y.title||'Ohne Titel')}</span><span class="pm">${syCount(y)}</span></button></li>`;
function renderSystem(){
 const el=$('#sy'),L=syList();SY.dirty=false;if(!syCur())SY.cur=L.length?L[0].id:null;const y=syCur();
 if(!y&&!$('#sysheet').hidden)syBlatt(false);
 const a=document.activeElement,k=a&&el.contains(a)?a.dataset.k||'#'+a.id:null;
 el.innerHTML=`<aside class="plist"><div class="ph"><h1>Spielsystem</h1><button class="btn pri" id="sy-new" data-ic="plus">Neu</button></div>${y?`<ul class="sylist">${L.map(syItem).join('')}</ul>`:''}</aside>`+(y?`<div class="syed"><div class="sytop"><input id="sy-title" class="ttl" data-yf="title" maxlength="200" value="${esc(y.title)}" aria-label="Name des Systems" placeholder="Name des Systems" autocomplete="off"><button class="btn pri" id="sy-sheet" data-ic="present">Spielblatt</button></div>
  <ul class="syprin" aria-label="Prinzipien">${syPrin(y)}</ul><div class="seg sytabs" role="group" aria-label="Teile des Systems">${Object.entries(SYT).map(([t,n])=>`<button data-tab="${t}" data-k="b${t}" aria-pressed="${t===SY.tab}">${n}</button>`).join('')}</div>
  ${SY.tab==='t'?syTabT(y):SY.tab==='g'?syTabG(y):sySide(y,SY.tab)}
  <div class="pact">${L[0]===y?'':'<button class="btn" id="sy-act">Als aktuelles System</button>'}<button class="btn" id="sy-copy" data-ic="copy">Als Text kopieren</button><button class="btn" id="sy-share" data-ic="share">Als Datei teilen</button><button class="btn" id="sy-dup">Duplizieren</button><button class="btn ghost danger" id="sy-del" data-ic="trash">System löschen</button></div></div>`
  :`<div class="empty"><div><h2>Noch kein Spielsystem</h2><p>Sammle an einem Ort, was deine Mannschaft spielt: Spielzüge aus der Bibliothek, Ansagen, Trigger und Regeln für die Verteidigung. Für die Bank gibt es daraus ein Spielblatt.</p>${KONTO&&!aboFrei(1,'systems')?'<p><b>Ein Spielsystem anlegen gehört zum Abo.</b></p>':''}<div class="row"><button class="btn pri" id="sy-new2" data-ic="plus">Neues System</button><button class="btn" id="sy-smp">Beispiel ansehen</button></div></div></div>`);
 icons(el);
 if(k){const f=k[0]==='#'?k.length>1&&$(k):$(`[data-k="${CSS.escape(k)}"]`,el);if(f)f.focus({preventScroll:true})}
}
// something changed elsewhere: draw again, but not under the hands of someone who is typing
function syRefresh(){
 if(view!=='system')return;const a=document.activeElement;
 if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&$('#sy').contains(a)&&syCur()){SY.dirty=true;return}
 renderSystem();if(!$('#sysheet').hidden)drawBlatt();
}
const syFlip=()=>flip(()=>$('#sy'),'.sye[data-e]','e',renderSystem);

// ---------- the window of an entry, and of the triggers for the whole system (SY.edit = {y,e} or {y,s})
const syEd=()=>{const x=SY.edit,y=x&&syGet(x.y);if(!y)return null;if(x.s)return {y,L:y.trig[x.s],s:x.s};const e=y.entries.find(z=>z.id===x.e);return e?{y,e,L:e.trig,s:e.side}:null};
function syTrigRows(x){
 const own=x.y.entries.filter(e=>e!==x.e&&(e.title||e.itemId)),lib=S.items.filter(i=>i.kind!=='drill'&&!isRule(i));
 return x.L.map((t,i)=>{const op=(v,n)=>`<option value="${esc(v)}"${v===t.ref?' selected':''}>${esc(n)}</option>`,lost=t.ref&&![...own.map(e=>'e:'+e.id),...lib.map(l=>'i:'+l.id)].includes(t.ref),r=lost&&syRef(x.y,t);
  return `<li data-t="${i}" role="group" aria-label="Trigger ${i+1}"><label>Wenn<input data-tf="w" maxlength="300" value="${esc(t.w)}" autocomplete="off"></label><label>Dann<input data-tf="t" maxlength="300" value="${esc(t.t)}" autocomplete="off"></label><label>Dazu öffnen<select data-tf="ref"><option value="">Nichts</option>${lost?op(t.ref,r?r.title:'Nicht mehr vorhanden'):''}${own.length?`<optgroup label="Aus diesem System">${own.map(e=>op('e:'+e.id,syTitle(e))).join('')}</optgroup>`:''}<optgroup label="Aus der Bibliothek">${lib.map(l=>op('i:'+l.id,l.title||'Ohne Titel')).join('')}</optgroup></select></label><button class="btn icon ghost danger" data-tdel="${i}" aria-label="Trigger ${i+1} entfernen">${ic('x',18)}</button></li>`}).join('');
}
function syTrigDraw(){const x=syEd(),ol=$('#sy-tl');if(!x||!ol)return;ol.innerHTML=syTrigRows(x);$('#sy-tadd').disabled=x.L.length>=SYTMAX}
function syOpen(ref){
 SY.edit=ref;const x=syEd();if(!x){SY.edit=null;return}stopM();VF=null;vpOff(dlg);
 const e=x.e,it=e&&e.itemId?findItem(e.itemId):null,h=!e?'Trigger für das ganze System':e.itemId?syTitle(e):'Regel';
 dlg.setAttribute('aria-label',h);
 dlg.innerHTML=`<div class="mh"><div><p class="kick" id="sy-kick">${esc(e?SYN[e.side]+' · '+SYG[e.side][e.grp]:SYN[x.s])}</p><h2>${esc(h)}</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div>
 <div class="mb syform">${e?`${e.itemId?'':`<label>Regel<input id="sy-et" data-ef="title" maxlength="300" value="${esc(e.title)}" placeholder="Zum Beispiel: nach außen drängen" autocomplete="off"></label>`}
  <div class="pf"><label>Ansage<input data-ef="call" maxlength="60" value="${esc(e.call)}" placeholder="Wort oder Handzeichen" autocomplete="off"></label><label>Stand<select data-ef="stat">${SYST.map((s,i)=>`<option value="${i}"${i===e.stat?' selected':''}>${s}</option>`).join('')}</select></label>
  <label>Gehört zu<select data-ef="grp">${['o','d'].map(s=>`<optgroup label="${SYN[s]}">${Object.entries(SYG[s]).map(([g,n])=>`<option value="${s}:${g}"${s===e.side&&g===e.grp?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
  <label>Notiz<textarea data-ef="note" rows="2" maxlength="2000">${esc(e.note)}</textarea></label><h3>Trigger</h3>`:''}
  <ol class="sytl" id="sy-tl"></ol><div><button class="btn" id="sy-tadd">${ic('plus')}Trigger</button></div>
  <div class="sysug" role="group" aria-label="Vorschläge für „Wenn“"><span class="sysm">Vorschläge für „Wenn“</span><div>${SYW[x.s].map(w=>`<button class="chip" data-sug="${esc(w)}">${esc(w)}</button>`).join('')}</div></div></div>
 <div class="mf">${e?`<div class="row"><button class="btn ghost danger" id="sy-edel">${ic('trash')}Entfernen</button><button class="btn icon ghost" data-mv="-1" aria-label="Nach oben">${ic('up')}</button><button class="btn icon ghost" data-mv="1" aria-label="Nach unten">${ic('down')}</button></div>`:'<span></span>'}<div class="row">${it?'<button class="btn" id="sy-eview">Ansehen</button>':''}<button class="btn pri" data-close>Fertig</button></div></div>`;
 syTrigDraw();syMvBtns();dlg.onclick=syDlgClick;dlg.oninput=syDlgInput;showDlg();
 if(e&&!e.itemId&&!e.title)$('#sy-et').focus();
}
function syMvBtns(){const x=syEd();if(!x||!x.e)return;const L=syGrp(x.y,x.e.side,x.e.grp),i=L.indexOf(x.e);$$('[data-mv]',dlg).forEach(b=>{b.disabled=b.dataset.mv==='1'?i>=L.length-1:i<1})}
function syTrigAdd(w=''){const x=syEd();if(!x||x.L.length>=SYTMAX)return;x.L.push({id:uid(),w,t:'',ref:''});touchSys(x.y);syTrigDraw();$(`#sy-tl li:last-child [data-tf=${w?'t':'w'}]`).focus()}
function syDlgClick(ev){
 const b=ev.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){dlg.close();return}
 const x=syEd();if(!x){dlg.close();return}
 if(b.id==='sy-tadd')syTrigAdd();
 // a suggestion goes into the first empty „Wenn“, else into a new trigger
 else if(b.dataset.sug){const i=x.L.findIndex(t=>!t.w);if(i<0)syTrigAdd(b.dataset.sug);else{x.L[i].w=b.dataset.sug;touchSys(x.y);syTrigDraw();$(`#sy-tl [data-t="${i}"] [data-tf=t]`).focus()}}
 else if(b.dataset.tdel){x.L.splice(+b.dataset.tdel,1);touchSys(x.y);syTrigDraw();$('#sy-tadd').focus()}
 else if(b.dataset.mv){syMove(x.y,x.e,+b.dataset.mv);syMvBtns();if(b.disabled){const o=$('[data-mv]:not(:disabled)',dlg);if(o)o.focus()}}
 else if(b.id==='sy-eview'){SY.edit=null;openItem(x.e.itemId)}
 else if(b.id==='sy-edel'){SY.edit=null;dlg.close();syDrop(x.y,x.e)}
}
function syDlgInput(ev){
 const t=ev.target,x=syEd();if(!x)return;
 if(t.dataset.tf){const r=x.L[+t.closest('[data-t]').dataset.t];if(!r)return;r[t.dataset.tf]=t.value;
  // a link without words of its own brings its title along
  if(t.dataset.tf==='ref'&&t.value&&!r.t){const q=syRef(x.y,r);r.t=q?(t.value[0]==='e'?syTitle(q):q.title)||'':'';$('[data-tf=t]',t.closest('[data-t]')).value=r.t}}
 else if(t.dataset.ef==='stat')x.e.stat=+t.value;
 else if(t.dataset.ef==='grp'){const [s,g]=t.value.split(':'),E=x.y.entries;x.e.side=s;x.e.grp=g;E.push(E.splice(E.indexOf(x.e),1)[0]);$('#sy-kick').textContent=SYN[s]+' · '+SYG[s][g];syMvBtns()}
 else if(t.dataset.ef)x.e[t.dataset.ef]=t.value;else return;
 touchSys(x.y);
}
// the window closes: empty triggers and a rule without a word go, and the area shows what is new
dlg.addEventListener('close',()=>{
 const x=syEd();SY.edit=null;
 if(x){const n=x.L.length,keep=x.L.filter(t=>t.w.trim()||t.t.trim()||t.ref);if(keep.length<n)x.L.splice(0,n,...keep);
  const e=x.e,void0=e&&!e.itemId&&![e.title,e.call,e.note].some(s=>s.trim())&&!keep.length;if(void0)x.y.entries.splice(x.y.entries.indexOf(e),1);
  if(void0||keep.length<n)touchSys(x.y,0)}
 if(view==='system')syRefresh();
});
// the library, to choose from: what goes with the group first
function syPick(side,grp){
 const y=syCur();if(!y)return;stopM();VF=null;vpOff(dlg);SY.edit=null;
 const cat=SYC[grp],rank=i=>i.cat===cat?0:1,all=[...[...S.items].sort((a,b)=>(b.updated||0)-(a.updated||0))].filter(i=>i.kind!=='drill'&&!isRule(i)).sort((a,b)=>rank(a)-rank(b));
 dlg.setAttribute('aria-label','Zum Spielsystem hinzufügen');
 dlg.innerHTML=`<div class="mh"><div><p class="kick">${SYN[side]}</p><h2>${esc(SYG[side][grp])}</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div><div class="mb"><div class="row sypk"><button class="btn" id="sy-prule">${ic('plus')}Regel in Worten</button><button class="btn" id="sy-pdraw">${ic('plus')}Neu zeichnen</button></div><input type="search" id="pk-q" placeholder="Suchen: Titel oder Kategorie" aria-label="Spielzüge durchsuchen"><ul class="pick" id="pk-list"></ul></div>`;
 const list=()=>{const q=$('#pk-q').value.trim().toLowerCase();$('#pk-list').innerHTML=all.filter(i=>!q||(i.title+' '+i.cat+' '+KIND[i.kind]).toLowerCase().includes(q)).map(pickRow).join('')||`<li>${all.length?'Keine Treffer.':'Noch keine eigenen Spielzüge. Zeichne einen neuen oder schreib eine Regel.'}</li>`};
 list();dlg.oninput=e=>{if(e.target.id==='pk-q')list()};
 dlg.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){dlg.close();return}
  if(b.id==='sy-pdraw'){syDraw(side,grp);return}if(b.id==='sy-prule'){syRule(side,grp);return}
  const it=b.dataset.add&&findItem(b.dataset.add),q=syGet(y.id);if(it&&q&&syEntry(q,side,grp,it.id,it.title)){b.textContent='Hinzugefügt';setTimeout(()=>{b.textContent='Noch einmal'},1200)}};
 showDlg();$('#pk-q').focus();
}
function syRule(side,grp){const y=syCur(),e=y&&syEntry(y,side,grp,null);if(e)syOpen({y:y.id,e:e.id})}

// ---------- the sheet for the bench: only to read, to print or to copy
function syText(y){
 const tr=(L,p)=>L.filter(t=>t.w||t.t).map(t=>{const r=syRef(y,t);return `${p}Wenn ${t.w||'–'} → ${t.t||(r&&(t.ref[0]==='e'?syTitle(r):r.title))||'–'}`}),out=[y.title||'Spielsystem',[y.team,y.level&&'ab '+y.level].filter(Boolean).join(' · ')].filter(Boolean);
 if(y.principles.length)out.push('',...y.principles.map(p=>'• '+p));
 for(const s of ['o','d']){const G=Object.entries(SYG[s]).filter(([g])=>syGrp(y,s,g).length),all=tr(y.trig[s],'  ');if(!G.length&&!all.length)continue;
  out.push('',SYN[s].toUpperCase());if(all.length)out.push('Gilt immer',...all);
  for(const [g,n] of G){out.push(n);for(const e of syGrp(y,s,g)){out.push(`  ${e.call?e.call+': ':''}${syTitle(e)} (${SYST[e.stat]})`);if(e.note)out.push('    '+e.note.replace(/\n/g,'\n    '));out.push(...tr(e.trig,'    '))}}}
 const R=y.roles.map((r,i)=>[r.o&&'Angriff: '+r.o,r.d&&'Verteidigung: '+r.d].filter(Boolean).join(' · ')&&`${i+1}  `+[r.o&&'Angriff: '+r.o,r.d&&'Verteidigung: '+r.d].filter(Boolean).join(' · ')).filter(Boolean);
 if(R.length)out.push('','ROLLEN',...R);if(y.notes)out.push('','Notizen: '+y.notes);
 return out.join('\n');
}
function copySystem(){const y=syCur();if(!y)return;const t=syText(y),no=()=>showCopyFallback(t,'Spielsystem als Text');try{navigator.clipboard.writeText(t).then(()=>toast('Spielsystem als Text kopiert'),no)}catch(e){no()}}
function drawBlatt(){
 const y=syCur();if(!y)return;
 const col=s=>{const E=Object.keys(SYG[s]).flatMap(g=>syGrp(y,s,g)),G=syWD(y,y.trig[s],false);
  return `<section class="${s===SY.sheet?'':'sypo'}"><h2>${SYN[s]}</h2>${G?`<div class="syb txt"><div><b class="sybig">Gilt immer</b>${G}</div></div>`:''}${E.map(e=>{const it=e.itemId&&findItem(e.itemId),t=syTitle(e);return `<div class="syb${it?'':' txt'}"><div><b class="sybig">${esc(e.call||t)}</b>${e.call&&t!==e.call?`<span>${esc(t)}</span>`:''}${syWD(y,e.trig.filter(t=>t.w||t.t).slice(0,3),false)}</div>${it?`<span class="pth">${thumbHTML(it)}</span>`:''}</div>`}).join('')}${E.length||G?'':'<p class="sysm">Noch keine Einträge</p>'}</section>`};
 $('#sysheet').innerHTML=`<div class="sytop"><div><h1>${esc(y.title||'Spielblatt')}</h1><p class="sysm">Spielblatt${y.team?' · '+esc(y.team):''}</p></div><div class="row syno"><button class="btn" id="sb-copy" data-ic="copy">Als Text kopieren</button>${APP_MODE==='app'?'<button class="btn" id="sb-print">Drucken</button>':''}<button class="btn icon ghost" id="sb-x" data-ic="x" aria-label="Spielblatt schließen"></button></div></div>
 <div class="seg sybt syno" role="group" aria-label="Seite">${['o','d'].map(s=>`<button data-sb="${s}" aria-pressed="${s===SY.sheet}">${SYN[s]}</button>`).join('')}</div>${y.principles.length?`<ul class="syprin">${syPrin(y)}</ul>`:''}<div class="sybs">${col('o')}${col('d')}</div>`;
 icons($('#sysheet'));
}
function syBlatt(on){
 const s=$('#sysheet');if(s.hidden===!on)return;if(on)drawBlatt();else s.innerHTML='';
 s.hidden=!on;$('#sy').hidden=on;if(view!=='system')return;scrollTo(0,0);const f=$(on?'#sb-x':'#sy-sheet');if(f)f.focus({preventScroll:true});
}
$('#sysheet').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='sb-x')syBlatt(false);else if(b.id==='sb-copy')copySystem();else if(b.id==='sb-print')NATIVE?nat('drucken',{name:(syCur()||{}).title||'Spielblatt'}).catch(()=>toast('Drucken ist auf diesem Gerät nicht möglich')):window.print();
 else if(b.dataset.sb){SY.sheet=b.dataset.sb;drawBlatt();$(`[data-sb=${SY.sheet}]`).focus()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&view==='system'&&!$('#sysheet').hidden&&!$('dialog[open]')&&$('#hud').hidden)syBlatt(false)});

// ---------- taps and typing
$('#sy').addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;const d=b.dataset,y=syCur();
 const A={'sy-new':()=>newSystem(),'sy-new2':()=>newSystem(),'sy-smp':sampleSystem,'sy-sheet':()=>syBlatt(true),'sy-copy':copySystem,'sy-dup':dupSystem,'sy-del':delSystem,
  'sy-share':()=>expSave(expData({systems:[y.id]}),y.title||'Spielsystem'),'sy-act':()=>{y.active=Date.now();touchSys(y,0);renderSystem();toast(`„${y.title||'Ohne Titel'}“ ist jetzt das aktuelle System`)}};
 if(A[b.id])A[b.id]();
 else if(d.sys){SY.cur=d.sys;renderSystem()}
 else if(d.tab){SY.tab=d.tab;renderSystem()}
 else if(d.add)syPick(SY.tab,d.add);else if(d.rule)syRule(SY.tab,d.rule);
 else if(d.view)openItem(d.view);
 else if(d.edit)syOpen({y:y.id,e:d.edit});else if(d.gen)syOpen({y:y.id,s:d.gen});
 else if(d.ref){const r=syRef(y,{ref:d.ref});if(!r)return;if(d.ref[0]==='i')openItem(r.id);else if(r.itemId&&findItem(r.itemId))openItem(r.itemId);else syOpen({y:y.id,e:r.id})}
});
$('#sy').addEventListener('input',ev=>{
 const t=ev.target,d=t.dataset,y=syCur();if(!y)return;
 if(d.stat!==undefined){const e=y.entries.find(x=>x.id===t.closest('.sye').dataset.e);if(e){e.stat=+t.value;touchSys(y,0);renderSystem()}return}
 if(d.role)y.roles[+d.role][d.s]=t.value;
 else if(d.yf==='principles'){y.principles=t.value.split('\n').map(s=>s.trim().slice(0,300)).filter(Boolean).slice(0,12);$('.syprin').innerHTML=syPrin(y)}
 else if(d.yf)y[d.yf]=t.value;else return;
 touchSys(y);$('.sylist').innerHTML=syList().map(syItem).join('');
});
$('#sy').addEventListener('focusout',()=>setTimeout(()=>{if(SY.dirty&&view==='system')syRefresh()},0));
// the grip: dragged, or moved with the arrow keys
$('#sy').addEventListener('keydown',ev=>{
 const g=ev.target.closest('.bgrip'),dn=ev.key==='ArrowDown';if(!g||!(dn||ev.key==='ArrowUp'))return;ev.preventDefault();
 const y=syCur(),e=y&&y.entries.find(x=>x.id===g.closest('.sye').dataset.e);if(e&&syMove(y,e,dn?1:-1)){syFlip();const f=document.activeElement;if(f)f.scrollIntoView({block:'nearest'})}
});
gripSort('#sy','.sye','e',id=>{const y=syCur(),e=y&&y.entries.find(x=>x.id===id);return e?syGrp(y,e.side,e.grp):[]},L=>{syOrder(syCur(),L);renderSystem()});
