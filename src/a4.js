// ---------- library
const LF={q:'',kind:'all',cat:'',level:''};
// the category filter offers what goes with the type; a category of another type is dropped
function fillLibCats(){const el=$('#lf-cat'),base=CATS.filter(c=>c!=='Pause'),L=LF.kind==='action'?ACATS:LF.kind==='video'||LF.kind==='rule'?catsFor(LF.kind):LF.kind==='all'?[...base,...ACATS,...(auAn()?[]:[...VCATS,...RCATS])]:base;
 if(!L.includes(LF.cat))LF.cat='';el.innerHTML='<option value="">Alle Kategorien</option>'+L.map(c=>`<option>${esc(c)}</option>`).join('');el.value=LF.cat}
const cardHTML=it=>`<button class="card" data-open="${esc(it.id)}"><span class="th">${thumbHTML(it)}</span><span class="cb"><span class="k">${esc(KIND[it.kind]||'Übung')} · ${esc(it.cat)}</span><span class="h">${esc(it.title||'Ohne Titel')}</span><span class="meta">${isRule(it)?esc(it.desc):`${num(it.minutes)} Min`}${it.players?' · '+esc(it.players):''}${it.level?' · ab '+esc(it.level):''}</span><span class="tag${it.sample?'':' own'}">${it.sample?'Beispiel':it.von?'Von '+esc(it.von):'Eigene'}</span></span></button>`;
function libKind(k){LF.kind=k;$$('#lf-kind [data-k]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k===k));fillLibCats()}
function renderLib(){flip(()=>$('#lib-grid'),'.card','open',drawLib)}
function drawLib(){
 if(auAn())return auDraw();
 const q=LF.q.trim().toLowerCase(),li=LEVELS.indexOf(LF.level);
 const own=[...S.items].sort((a,b)=>(b.updated||0)-(a.updated||0));
 const list=own.filter(it=>(LF.kind==='all'||it.kind===LF.kind)&&(!LF.cat||it.cat===LF.cat)&&(li<0||LEVELS.indexOf(it.level)<=li)
  &&(!q||[it.title,it.desc,it.cat,...ptsArr(it.points)].join(' ').toLowerCase().includes(q)));
 $('#lib-sub').textContent=own.length?`${list.length} von ${own.length} ${own.length===1?'Eintrag':'Einträgen'}`:'Hier sammelst du deine Übungen, Spielzüge und Videos.';
 $('#lib-grid').innerHTML=list.length?list.map(cardHTML).join(''):LF.kind==='video'&&!S.items.some(isVid)?`<div class="nores"><p>Noch keine Videos. Hier sammelst du, was sich nicht zeichnen lässt: Wurftechnik, Beinarbeit, Ballhandling …</p><button class="btn" id="lf-vid">${ic('plus')}Video hinzufügen</button></div>`:LF.kind==='rule'&&!S.items.some(isRule)?`<div class="nores"><p>Noch keine eigenen Constraints. Das sind Regeln, die eine Übung verändern: höchstens zwei Dribblings, ein kleineres Feld, Überzahl … Im Training hängst du sie an einen Block, dort findest du auch fertige Vorschläge.</p><button class="btn" id="lf-rule">${ic('plus')}Constraint erstellen</button></div>`:!own.length?`<div class="nores"><p>Noch nichts in der Bibliothek. Zeichne auf der Taktiktafel und speichere dort, oder füge ein Video hinzu.</p><div class="row"><button class="btn pri" id="lf-board">Zur Taktiktafel</button><button class="btn" id="lf-vid">${ic('plus')}Video hinzufügen</button></div></div>`
  :'<div class="nores"><p>Keine Treffer für diese Filter.</p><button class="btn" id="lf-reset">Filter zurücksetzen</button></div>';
}
function dupItem(it){const cp={...clone(it),id:uid(),title:(it.title||'')+' (Kopie)',points:ptsArr(it.points),updated:Date.now()};delete cp.sample;put('items',cp);return cp}
function delItem(it){
 drop('items',it.id);vfDropLater(it);if(B.editId===it.id){B.editId=null;renderBoardInfo()}
 refresh('items');
 toast(`„${it.title}“ gelöscht`,{label:'Rückgängig',fn:()=>{put('items',it);refresh('items')}});
}

// ---------- dialog
const dlg=$('#dlg');let mStop=null;
// the details and the way into a plan, the same for drawings and videos
const itemInfo=it=>{const pts=ptsArr(it.points);return `<dl class="facts"><div><dt>Dauer</dt><dd>${num(it.minutes)} Min</dd></div><div><dt>Spieler:innen</dt><dd>${esc(it.players||'–')}</dd></div><div><dt>Ab</dt><dd>${esc(it.level||'–')}</dd></div></dl>
  ${it.desc?`<p>${esc(it.desc)}</p>`:''}${pts.length?`<h3>Coaching-Punkte</h3><ul class="cps">${pts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}`};
const planAdd=()=>{const plans=sortedPlans();return `<div class="addto">${plans.length?`<select id="m-plan" aria-label="Trainingsplan wählen">${plans.map(p=>`<option value="${esc(p.id)}"${p.id===curPlan?' selected':''}>${esc(fmtDate(p.date))} · ${esc(p.title||'Ohne Titel')}</option>`).join('')}</select><button class="btn" id="m-add" data-ic="plus">Zum Plan</button>`:`<button class="btn" id="m-newplan" data-ic="plus">Neuen Trainingsplan damit anlegen</button>`}</div>`};
function planAct(b,it){
 if(b.id==='m-add'){const p=planById($('#m-plan').value);if(p){addToPlan(p,it);curPlan=p.id;ls.set('courtplan.curPlan',curPlan);toast(`Zu „${p.title||'Plan'}“ hinzugefügt`,{label:'Zum Plan',fn:()=>{dlg.close();location.hash='training'}})}return true}
 if(b.id==='m-newplan'){dlg.close();newPlan([blockFrom(it)]);return true}
 return false}
function stopM(){if(mStop){mStop();mStop=null;const b=$('#m-play');if(b)setPP(b,false,'Abspielen')}}
function showDlg(){if(!dlg.open)dlg.showModal()}
dlg.addEventListener('close',()=>{stopM();vpOff(dlg);VF=null;dlg.oninput=null});
// a tap beside the window closes it, except over a video form with something in it
dlg.addEventListener('click',e=>{if(e.target===dlg&&!(VF&&(VF.dirty||VF.busy)))dlg.close()});
function openItem(id){
 const it=findItem(id);if(!it)return;VF=null;dlg.oninput=null;vpOff(dlg);if(isVid(it)){openVideo(it);return}if(isRule(it)){openRule(it);return}stopM();
 const own=!it.sample,dg=normDiagram(it.diagram);
 const n=dg.frames.length,c=dg.court;let fi=0;
 dlg.setAttribute('aria-label',it.title||'Details');
 dlg.innerHTML=`<div class="mh"><div><p class="kick">${esc(KIND[it.kind]||'Übung')} · ${esc(it.cat)}${it.von?' · von '+esc(it.von):''}</p><h2>${esc(it.title||'Ohne Titel')}</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div>
 <div class="mb"><div class="mg"><div><div class="mstage"><svg id="m-svg" class="dg" viewBox="${vb(c)}"></svg></div>
  <div class="mctl"><button class="btn icon" id="m-prev" aria-label="Vorheriger Schritt">${ic('prev')}</button><span id="m-fi"></span><button class="btn icon" id="m-next" aria-label="Nächster Schritt">${ic('next')}</button><button class="btn pri" id="m-play"${n<2?' disabled':''}>${ic('play')}Abspielen</button></div>${dg.frames.some(stepNote)?'<p class="snote" id="m-note"></p>':''}</div>
 <div class="minfo">${itemInfo(it)}</div></div></div>
 <div class="mf">${planAdd()}
  <div class="row">${own?`<button class="btn" id="m-share">${ic('share')}Als Datei teilen</button>${KONTO&&!it.von?`<button class="btn" id="m-au">${ic('upload')}Im Austausch teilen</button>`:''}`:''}<button class="btn" id="m-dup">Duplizieren</button>${own?'<button class="btn ghost danger" id="m-del">Löschen</button>':''}<button class="btn pri" id="m-board">${own?'Auf der Tafel bearbeiten':'Auf der Tafel öffnen'}</button></div></div>`;
 icons(dlg);
 const sv=$('#m-svg'),court=courtMarkup(c);
 const draw=(i,pos,alpha)=>{fi=i;sv.innerHTML=court+layerMarkup(dg.frames[i]||{tokens:[],lines:[]},{pos,alpha,court:c});$('#m-fi').textContent=`Schritt ${i+1} von ${n}`;const nt=$('#m-note'),tx=stepNote(dg.frames[i]);if(nt&&nt.textContent!==tx)nt.textContent=tx;$('#m-prev').disabled=i<1;$('#m-next').disabled=i>=n-1};
 draw(0);
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b||planAct(b,it))return;
  if(b.hasAttribute('data-close'))dlg.close();
  else if(b.id==='m-prev'){stopM();draw(Math.max(0,fi-1))}
  else if(b.id==='m-next'){stopM();draw(Math.min(n-1,fi+1))}
  else if(b.id==='m-play'){if(mStop){stopM();return}setPP(b,true,'Stopp');mStop=animate(dg,fi,draw,()=>{mStop=null;setPP(b,false,'Abspielen')})}
  else if(b.id==='m-board'){dlg.close();loadToBoard(it)}
  else if(b.id==='m-dup'){if(aboSperre('items',1,()=>b.click()))return;const cp=dupItem(it);if(view==='bibliothek')renderLib();openItem(cp.id);toast('Kopie angelegt, jetzt bearbeitbar')}
  else if(b.id==='m-au'){dlg.close();auStart(it)}
  else if(b.id==='m-del'){dlg.close();delItem(it)}
  else if(b.id==='m-share')expSave(expData({items:[it.id]}),it.title||'Eintrag');
 };
 showDlg();
}
const pickRow=it=>`<li><span class="pth">${thumbHTML(it)}</span><span class="pi"><b>${esc(it.title)}</b><small>${esc(KIND[it.kind]||'Übung')} · ${esc(it.cat)} · ${num(it.minutes)} Min</small></span><button class="btn" data-add="${esc(it.id)}">Hinzufügen</button></li>`;
function openPicker(){
 const p=planById(curPlan);if(!p)return;stopM();
 dlg.setAttribute('aria-label','Übung hinzufügen');
 dlg.innerHTML=`<div class="mh"><div><p class="kick">${esc(p.title||'Trainingsplan')}</p><h2>Übung hinzufügen</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div><div class="mb"><input type="search" id="pk-q" placeholder="Suchen: Titel oder Kategorie" aria-label="Übungen durchsuchen"><ul class="pick" id="pk-list"></ul></div>`;
 const all=S.items.filter(i=>!isRule(i)).sort((a,b)=>(b.updated||0)-(a.updated||0));
 const list=()=>{const q=$('#pk-q').value.trim().toLowerCase();$('#pk-list').innerHTML=all.filter(it=>!q||(it.title+' '+it.cat+' '+(KIND[it.kind]||'')).toLowerCase().includes(q)).map(pickRow).join('')||`<li>${all.length?'Keine Treffer.':'Noch nichts in der Bibliothek. Zeichne auf der Taktiktafel und speichere dort.'}</li>`};
 list();$('#pk-q').addEventListener('input',list);
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){dlg.close();return}
  if(b.dataset.add){const it=findItem(b.dataset.add),pl=planById(curPlan);if(it&&pl){addToPlan(pl,it);b.textContent='Hinzugefügt';setTimeout(()=>{b.textContent='Noch einmal'},1200)}}};
 showDlg();$('#pk-q').focus();
}
function showCopyFallback(text,what='Plan als Text'){
 stopM();dlg.setAttribute('aria-label',what);
 dlg.innerHTML=`<div class="mh"><div><p class="kick">Kopieren war nicht möglich</p><h2>${what}</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div><div class="mb"><p>Text markieren und kopieren:</p><textarea id="cp-t" rows="14" readonly></textarea></div>`;
 $('#cp-t').value=text;dlg.onclick=e=>{const b=e.target.closest('button');if(b&&b.hasAttribute('data-close'))dlg.close()};
 showDlg();$('#cp-t').select();
}
