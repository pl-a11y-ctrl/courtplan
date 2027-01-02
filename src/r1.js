// ---------- constraints: rules that change an exercise (at most two dribbles, 3 on 2, a smaller court). Own ones are entries
// of the library (kind „rule“, no drawing); a block of a training keeps a copy: b.rules=[{title,cat,text}], so a plan from
// last week stays as it was when the entry changes.
const RL_ICON={Regeln:'<path d="M6 21V4M6 4.5h12l-3 4 3 4H6"/>',Wertung:'<path d="M4 4.5h16v9H4z"/><path d="M8 13.5h8l-1.5 7h-5z"/>','Feld & Raum':'<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M12 5v14" stroke-dasharray="2.5 2.5"/>',
 Zeit:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',Spielerzahl:'<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="16.5" r="3"/>',Material:'<path d="M12 4l5 14H7zM4 20.5h16M9.4 11.5h5.2"/>'};
const rlIcon=(cat,s=18)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RL_ICON[cat]||RL_ICON.Regeln}</svg>`;
const ruleThumb=it=>`<svg class="rlth" viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="translate(20 12)">${RL_ICON[it.cat]||RL_ICON.Regeln}</g></svg>`;
// ideas to start with: always there in the choice, never stored as entries
const RL_IDEAS=[
 ['Regeln','Höchstens 2 Dribblings','Pro Ballbesitz einer Spielerin oder eines Spielers.'],
 ['Regeln','Ohne Dribbling','Nur passen, schneiden und freilaufen.'],
 ['Regeln','Erst nach 4 Pässen abschließen',''],
 ['Regeln','Nur mit der schwachen Hand','Dribbeln und abschließen.'],
 ['Regeln','Nach jedem Pass schneiden','Wer stehen bleibt, gibt den Ball ab.'],
 ['Wertung','Korb zählt nur nach Pass in die Zone',''],
 ['Wertung','Offensivrebound zählt 2 Punkte extra',''],
 ['Wertung','Freier Wurf zählt auch ohne Treffer','Belohnt die Entscheidung, nicht nur das Ergebnis.'],
 ['Wertung','Die Verteidigung punktet bei jedem Stopp',''],
 ['Feld & Raum','Nur eine Spielfeldhälfte längs','Die Korb-Korb-Linie ist die Grenze.'],
 ['Feld & Raum','Die Zone bleibt frei','Niemand steht länger als eine Sekunde darin.'],
 ['Feld & Raum','Alle hinter der Dreierlinie starten',''],
 ['Zeit','Abschluss in 8 Sekunden',''],
 ['Zeit','Höchstens 1 Sekunde am Ball','Fangen, entscheiden, handeln.'],
 ['Spielerzahl','Überzahl 3 gegen 2',''],
 ['Spielerzahl','Ein Joker spielt immer im Angriff',''],
 ['Spielerzahl','Die Verteidigung startet einen Schritt später',''],
 ['Material','Mit zwei Bällen spielen','']].map(([cat,title,text])=>({cat,title,text}));
const rlOf=it=>({title:it.title||'Ohne Titel',cat:it.cat,text:it.desc||''});
const rlBlock=id=>{const p=planById(curPlan),b=p&&blocksOf(p).find(x=>x.id===id);return b?[p,b]:null};
const rlSame=(a,b)=>a.title.trim().toLowerCase()===b.title.trim().toLowerCase();
function rulesHTML(b){
 const L=normRules(b.rules);
 return (L.length?`<ul class="rll" aria-label="Constraints">${L.map((r,i)=>`<li>${rlIcon(r.cat,20)}<span><b>${esc(r.title)}</b>${r.text?`<small>${esc(r.text)}</small>`:''}</span><button type="button" class="btn icon ghost danger" data-rdel="${i}" aria-label="Constraint „${esc(r.title)}“ entfernen">${ic('x',18)}</button></li>`).join('')}</ul>`:'')
  +`<button type="button" class="nb" data-radd>+ Constraint</button>`;
}
function rlShow(id){const x=rlBlock(id),el=x&&$(`.blk[data-b="${CSS.escape(id)}"] .rls`);if(el)el.innerHTML=rulesHTML(x[1])}
function rlSet(p,b,L){if(L.length)b.rules=L;else delete b.rules;touchPlan(p,0);if(view==='training'&&curPlan===p.id)rlShow(b.id)}
function rlAdd(p,b,r){const L=normRules(b.rules);if(L.length>=RULES_MAX){toast(`Mehr als ${RULES_MAX} Constraints passen nicht in einen Block`);return false}if(!L.some(x=>rlSame(x,r)))rlSet(p,b,normRules([...L,r]));return true}
function rlDel(id,i){
 const x=rlBlock(id);if(!x)return;const [p,b]=x,L=normRules(b.rules),[r]=L.splice(i,1);if(!r)return;rlSet(p,b,L);
 const box=$(`.blk[data-b="${CSS.escape(id)}"] .rls`);if(box){const f=$(`[data-rdel="${Math.min(i,L.length-1)}"]`,box)||$('[data-radd]',box);f.focus()}
 toast(`„${r.title}“ entfernt`,{label:'Rückgängig',fn:()=>{const q=planById(p.id),c=q&&blocksOf(q).find(y=>y.id===id);if(!c)return;const M=normRules(c.rules);M.splice(i,0,r);rlSet(q,c,M)}});
}
const rlClose=`<button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button>`;
// choosing for a block: own constraints first, then the ideas; what is typed can go in as it is
function openRulePick(id,q0=''){
 const x=rlBlock(id);if(!x)return;stopM();VF=null;dlg.oninput=null;vpOff(dlg);
 const own=S.items.filter(isRule).sort((a,b)=>(b.updated||0)-(a.updated||0)).map(rlOf);let shown=[];
 dlg.setAttribute('aria-label','Constraints wählen');
 dlg.innerHTML=`<div class="mh"><div><p class="kick">${esc(x[1].title||'Block')}</p><h2>Constraints wählen</h2></div>${rlClose}</div>
 <div class="mb"><input type="search" id="rl-q" maxlength="200" value="${esc(q0)}" placeholder="Suchen oder eigene Regel schreiben" aria-label="Constraints durchsuchen oder eigene Regel schreiben" autocomplete="off"><div id="rl-free"></div><div id="rl-list"></div></div>
 <div class="mf"><button class="btn" id="rl-new">${ic('plus')}Neuer Constraint</button><button class="btn pri" data-close>Fertig</button></div>`;
 const cur=()=>{const y=rlBlock(id);return y?normRules(y[1].rules):[]};
 const row=r=>{const n=shown.push(r)-1,on=cur().some(y=>rlSame(y,r));return `<li><span class="rli">${rlIcon(r.cat,22)}</span><span class="pi"><b>${esc(r.title)}</b><small>${esc(r.cat)}${r.text?' · '+esc(r.text):''}</small></span><button class="btn" data-rt="${n}" aria-pressed="${on}" aria-label="${esc(r.title)} ${on?'entfernen':'hinzufügen'}">${on?ic('ok',18)+'Gewählt':'Hinzufügen'}</button></li>`};
 const draw=()=>{const t=$('#rl-q').value.trim(),q=t.toLowerCase(),hit=r=>!q||(r.title+' '+r.cat+' '+r.text).toLowerCase().includes(q);shown=[];
  const A=own.filter(hit),B=RL_IDEAS.filter(r=>hit(r)&&!own.some(o=>rlSame(o,r)));
  $('#rl-free').innerHTML=t&&![...own,...RL_IDEAS,...cur()].some(r=>rlSame(r,{title:t}))?`<button class="btn rlf" id="rl-take">${ic('plus')}<span>„${esc(t)}“ hinzufügen</span></button>`:'';
  const C=cur().filter(r=>hit(r)&&![...own,...RL_IDEAS].some(o=>rlSame(o,r)));
  $('#rl-list').innerHTML=(C.length?`<h3>Nur in diesem Block</h3><ul class="pick rlp">${C.map(row).join('')}</ul>`:'')+(A.length?`<h3>Eigene</h3><ul class="pick rlp">${A.map(row).join('')}</ul>`:'')+(B.length?`<h3>Vorschläge</h3><ul class="pick rlp">${B.map(row).join('')}</ul>`:'')};
 draw();$('#rl-q').addEventListener('input',draw);
 const take=()=>{const y=rlBlock(id),t=$('#rl-q').value.trim();if(!y||!t||!$('#rl-take'))return;if(rlAdd(...y,{title:t,cat:'Regeln',text:''})){$('#rl-q').value='';draw();$('#rl-q').focus()}};
 $('#rl-q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();take()}});
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){dlg.close();return}
  if(b.id==='rl-take')take();
  else if(b.id==='rl-new')openRuleForm(null,{block:id,title:$('#rl-q').value.trim()});
  else if(b.dataset.rt){const y=rlBlock(id),n=b.dataset.rt,r=shown[+n];if(!y){dlg.close();return}
   const L=cur(),i=L.findIndex(z=>rlSame(z,r));if(i<0)rlAdd(...y,r);else{L.splice(i,1);rlSet(...y,L)}draw();const m=shown.findIndex(z=>rlSame(z,r)),f=m<0?$('#rl-q'):$(`[data-rt="${m}"]`,dlg);f.focus()}};
 showDlg();$('#rl-q').focus();
}
// writing an own one for the library; from a block it goes into that block as well
function openRuleForm(it,o={}){
 if(!it&&aboSperre('items',1,()=>openRuleForm(it,o)))return;
 stopM();vpOff(dlg);const F=VF={dirty:false,busy:false},m=it||{title:o.title||'',cat:RCATS[0],desc:''};
 dlg.setAttribute('aria-label',it?'Constraint bearbeiten':'Neuer Constraint');
 dlg.innerHTML=`<div class="mh"><div><h2>${it?'Constraint bearbeiten':'Neuer Constraint'}</h2><p class="info">Eine Regel, die eine Übung verändert: weniger Dribblings, ein kleineres Feld, Überzahl …</p></div>${rlClose}</div>
 <div class="mb sv"><label>Regel<input id="rl-t" maxlength="200" value="${esc(m.title)}" placeholder="z. B. Höchstens 2 Dribblings" autocomplete="off"></label>
  <label>Kategorie<select id="rl-c">${[...new Set([...RCATS,m.cat])].filter(Boolean).map(c=>`<option${c===m.cat?' selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>Erklärung<textarea id="rl-d" rows="3" maxlength="${RULE_TEXT}" placeholder="Was soll dadurch passieren? Was gilt bei einem Verstoß?">${esc(m.desc)}</textarea></label></div>
 <div class="mf"><p class="ioerr" id="rl-err" role="alert"></p><div class="row"><button class="btn" id="rl-back">${o.block?'Zurück':'Abbrechen'}</button><button class="btn pri" id="rl-save">${it?'Änderungen speichern':o.block?'Speichern und hinzufügen':'Constraint speichern'}</button></div></div>`;
 dlg.oninput=()=>{F.dirty=true;$('#rl-err').textContent=''};
 const back=()=>{if(o.block&&rlBlock(o.block))openRulePick(o.block);else if(it)openRule(it);else dlg.close()};
 const save=()=>{const title=$('#rl-t').value.trim();if(!title){$('#rl-err').textContent='Schreib zuerst die Regel auf.';$('#rl-t').focus();return}
  const n={...(it||{id:uid(),kind:'rule',level:'',players:'',minutes:10,points:[]}),title,cat:$('#rl-c').value,desc:$('#rl-d').value.trim(),updated:Date.now()};
  put('items',n);if(!o.block&&LF.kind!=='all'&&LF.kind!=='rule')libKind('rule');refresh('items');
  const y=o.block&&rlBlock(o.block);if(y){rlAdd(...y,rlOf(n));openRulePick(o.block)}
  else{if(it)openRule(n);else dlg.close();toast(it?'Änderungen gespeichert':`„${title}“ gespeichert`)}};
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close'))dlg.close();else if(b.id==='rl-back')back();else if(b.id==='rl-save')save()};
 $('#rl-t').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save()}});
 showDlg();$('#rl-t').focus();
}
// an entry of the library: read, change, put into a block of one of the last plans
function openRule(it){
 stopM();VF=null;dlg.oninput=null;vpOff(dlg);
 const P=sortedPlans().filter(p=>blocksOf(p).length).slice(0,12);
 dlg.setAttribute('aria-label',it.title||'Details');
 dlg.innerHTML=`<div class="mh"><div><p class="kick">${KIND.rule} · ${esc(it.cat)}</p><h2>${esc(it.title||'Ohne Titel')}</h2></div>${rlClose}</div>
 <div class="mb minfo"><p>${esc(it.desc||'Ohne Erklärung.')}</p></div>
 <div class="mf"><div class="addto">${P.length?`<select id="rl-b" aria-label="Block im Training wählen">${P.map(p=>`<optgroup label="${esc(fmtDate(p.date)+' · '+(p.title||'Ohne Titel'))}">${blocksOf(p).map(b=>`<option value="${esc(p.id+'|'+b.id)}">${esc(b.title||'Block')}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn" id="rl-in">${ic('plus')}Zum Block</button>`:'<p class="info">Sobald ein Training Blöcke hat, kannst du ihn hier hinzufügen.</p>'}</div>
  <div class="row"><button class="btn" id="rl-sh">${ic('share')}Als Datei teilen</button><button class="btn" id="rl-dup">Duplizieren</button><button class="btn ghost danger" id="rl-rm">Löschen</button><button class="btn pri" id="rl-ed">Bearbeiten</button></div></div>`;
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close'))dlg.close();
  else if(b.id==='rl-in'){const [pi,bi]=$('#rl-b').value.split('|'),p=planById(pi),k=p&&blocksOf(p).find(y=>y.id===bi);
   if(k&&rlAdd(p,k,rlOf(it))){dlg.close();toast(`Zu „${k.title||'Block'}“ hinzugefügt`,{label:'Zum Plan',fn:()=>{curPlan=p.id;ls.set('courtplan.curPlan',curPlan);if(view==='training')renderTraining();else location.hash='training'}})}}
  else if(b.id==='rl-dup'){if(aboSperre('items',1,()=>b.click()))return;const cp=dupItem(it);refresh('items');openRule(cp);toast('Kopie angelegt')}
  else if(b.id==='rl-sh')expSave(expData({items:[it.id]}),it.title||'Constraint');
  else if(b.id==='rl-rm'){dlg.close();delItem(it)}
  else if(b.id==='rl-ed')openRuleForm(it)};
 showDlg();
}
