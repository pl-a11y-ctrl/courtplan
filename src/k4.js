// ---------- the exchange: sharing own drills with other coaches and taking theirs (only with KONTO; server: austausch_…).
// Every function gives {ok:true, …} or {ok:false, msg}. Only drawings and words go up, never a video, a picture or the e-mail
// address. What comes down goes through the same checks as an imported file.
const AUM={netz:KOM.netz,server:KOM.server,ende:'Für den Austausch brauchst du ein Konto.',abo:'Hochladen gehört zum Abo „Auf allen Geräten“.',regeln:'Bitte stimme zuerst den Regeln für den Austausch zu.',
 name:'Nimm einen Namen mit 2 bis 40 Zeichen, ohne E-Mail-Adresse, Link oder Telefonnummer.',ungueltig:'Diese Übung braucht einen Titel und eine Zeichnung.',gross:'Die Zeichnung ist zu groß zum Teilen. Nimm weniger Schritte oder weniger Freihand-Linien.',
 viele:'Für heute reicht es: Du kannst am Tag 20 Übungen teilen.',gesperrt:'Diese Übung können wir nicht veröffentlichen.',weg:'Diese Übung gibt es im Austausch nicht mehr.',video:'Videos lassen sich nicht teilen, nur Zeichnungen.',leer:'Zeichne zuerst etwas: Auf der Tafel ist noch nichts zu sehen.'};
const AUG={kopiert:'Aus einem Buch, Video oder von jemand anderem kopiert',person:'Nennt oder zeigt eine Person',unpassend:'Beleidigend oder unpassend',falsch:'Gefährlich oder fachlich falsch',anderes:'Etwas anderes'};
async function auCall(f,p){
 const r=await koCall('/rest/v1/rpc/austausch_'+f,{p:p||{}}),no=k=>({ok:false,art:k,msg:AUM[k]||AUM.server});
 if(!r.ok)return no(!r.st?'netz':r.st===401?'ende':'server');if(!ioObj(r.d))return no('server');return r.d.fehler?no(r.d.fehler):{ok:true,...r.d};
}
// a drill of another coach, cleaned; null when nothing usable is left
function auDrill(d){
 if(!ioObj(d)||!ioId(d.id)||!ioObj(d.daten))return null;const it=ioItem({...d.daten,id:d.id,sample:false});if(!it||isVid(it)||isRule(it)||!String(it.title).trim())return null;
 return {id:d.id,name:ioStr(d.name,40)||'Unbekannt',mein:d.mein===true,geholt:num(d.geholt),am:num(d.am),stand:['neu','offen','gesperrt'].includes(d.stand)?d.stand:'',quelle:ioId(d.quelle),it};
}
const auList=L=>(Array.isArray(L)?L:[]).map(auDrill).filter(Boolean);
// f: {suche, art, kat, stufe, sort, ab, anzahl}
async function auListe(f){const r=await auCall('liste',f);return r.ok?{ok:true,drills:auList(r.drills),mehr:r.mehr===true}:r}
async function auAnsehen(id){const r=await auCall('holen',{id});if(!r.ok)return r;const d=auDrill(r.drill);return d?{ok:true,drill:d}:{ok:false,art:'weg',msg:AUM.weg}}
// into the own library, as an entry of its own that says who it is from. The limit of the free version counts
const auNehmen=id=>koOnce('au'+id,async()=>{
 if(!aboFrei(1))return {ok:false,art:'voll',msg:''};const r=await auCall('holen',{id,nehmen:true});if(!r.ok)return r;const d=auDrill(r.drill);if(!d)return {ok:false,art:'weg',msg:AUM.weg};
 const it={...d.it,id:uid(),von:d.name,vonId:d.id,updated:Date.now()};put('items',it);refresh('items');return {ok:true,it}});
// what would go up, for the page that shows it before; else why not
function auPruefen(it){
 if(!it||isVid(it)||isRule(it))return {ok:false,art:'video',msg:AUM.video};if(it.von)return {ok:false,art:'fremd',msg:`Diese Übung ist von ${it.von}. Teile nur, was du selbst gezeichnet hast.`};if(!String(it.title||'').trim())return {ok:false,art:'ungueltig',msg:AUM.ungueltig};
 const g=clone(normDiagram(clone(it.diagram)));if(!g.frames.some(f=>f.tokens.length||f.lines.length))return {ok:false,art:'leer',msg:AUM.leer};
 return {ok:true,daten:{kind:normKind(it.kind),title:it.title,cat:it.cat||'',level:it.level||'',players:it.players||'',minutes:num(it.minutes,10),desc:it.desc||'',points:ptsArr(it.points),diagram:g}};
}
const auTeilen=(it,name,regeln)=>koOnce('teil'+(it&&it.id),async()=>{const c=auPruefen(it);return c.ok?auCall('teilen',{quelle:it.id,name,regeln:regeln===true,daten:c.daten}):c});
async function auMeine(){const r=await auCall('meine');return r.ok?{ok:true,name:ioStr(r.name,40),regeln:r.regeln===true,drills:auList(r.drills)}:r}
const auZurueck=id=>auCall('weg',{id}),auMelden=(id,grund,text)=>auCall('melden',{id,grund,text:text||''}),auAusblenden=id=>auCall('ausblenden',{id}),auAlle=()=>auCall('ausblenden',{alle:true});
if(KONTO&&KONTO.uebung)Object.assign(window.courtplanUebung,{AUM,auCall,auListe,auAnsehen,auNehmen,auPruefen,auTeilen,auMeine,auZurueck,auMelden,auAusblenden,auAlle});

// ---------- its pages (approved design „A Reiter in der Bibliothek“): the library gets a second side next to „Meine“; looking,
// sharing and reporting are pages of the account window (KTP/KTA in k3.js). The filters of the library work on both sides.
const AU={an:false,sort:'neu',L:[],mehr:false,was:null,lade:false,err:'',nr:0,t:0,stop:null,d:null,dg:null,it:null,meine:null};
const auAn=()=>AU.an;
const AUS={neu:['Wird noch angesehen','Sobald sie freigegeben ist, sehen sie alle.'],offen:['Für alle sichtbar',''],gesperrt:['Nicht veröffentlicht','Sie passt nicht zu den Regeln für den Austausch.']};
const auMal=n=>n?`${n}-mal übernommen`:'Neu';
const auRegeln=t=>`<a href="recht/nutzungsbedingungen.html#austausch"${NATIVE?'':' target="_blank" rel="noopener"'}>${t}</a>`;
const auHier=id=>S.items.find(i=>i.vonId===id);
const auCard=d=>`<button class="card" data-open="au-${esc(d.id)}" data-au="${esc(d.id)}"><span class="th">${thumbHTML(d.it)}</span><span class="cb"><span class="k">${esc(KIND[d.it.kind]||'Übung')} · ${esc(d.it.cat)}</span><span class="h">${esc(d.it.title)}</span><span class="au-von"><span>${d.mein?'Von dir':esc(d.name)}</span><span>${auMal(d.geholt)}</span></span></span></button>`;
function auSeite(an){
 if(AU.an===an)return;AU.an=an;AU.was=null;$('#v-bibliothek').classList.toggle('au',an);$$('#lf-wo button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.wo==='au')===an));
 const q=$('#lf-q');AU.q0=AU.q0||q.placeholder;q.placeholder=an?'Suchen: Übung, Kategorie, Name':AU.q0;q.setAttribute('aria-label',an?'Austausch durchsuchen':'Bibliothek durchsuchen');
 if(an&&(LF.kind==='video'||LF.kind==='rule'))libKind('all');else fillLibCats();renderLib();
}
const auF=ab=>({suche:LF.q,art:LF.kind==='all'?'':LF.kind,kat:LF.cat,...(LF.level?{stufen:['',...LEVELS.slice(0,LEVELS.indexOf(LF.level)+1)]}:{}),sort:AU.sort,ab,anzahl:24});
// called by drawLib: shows what is there, and asks the server when the filters have changed
function auDraw(){
 const g=$('#lib-grid'),box=(t,b='')=>`<div class="nores"><p>${t}</p>${b}</div>`;$('#lib-sub').textContent='Übungen von anderen Trainerinnen und Trainern';
 if(!KO.s||KO.s.ende){AU.L=[];AU.was=null;AU.nr++;g.innerHTML=box('Im Austausch findest du Übungen und Spielzüge anderer Trainerinnen und Trainer. Dafür brauchst du ein kostenloses Konto.','<button class="btn pri" id="au-login">Anmelden</button>');return}
 const k=JSON.stringify(auF(0));if(k!==AU.was){const neu=AU.was===null;AU.was=k;AU.err='';AU.lade=true;clearTimeout(AU.t);AU.t=setTimeout(()=>auLade(0),neu?0:300)}
 const leer=!LF.q&&LF.kind==='all'&&!LF.cat&&!LF.level;
 g.innerHTML=AU.L.map(auCard).join('')+(AU.err?box(esc(AU.err),'<button class="btn" id="au-nochmal">Noch einmal versuchen</button>'):AU.lade?(AU.L.length?'':box('<span role="status">Übungen werden geladen …</span>'))
  :!AU.L.length?(leer?box('Hier ist noch nichts. Teile die erste Übung: Öffne sie unter „Meine“ und tippe auf „Im Austausch teilen“.'):box('Keine Treffer für diese Filter.','<button class="btn" id="lf-reset">Filter zurücksetzen</button>')):AU.mehr?'<div class="au-mehr"><button class="btn" id="au-mehr">Mehr laden</button></div>':'');
}
async function auLade(ab){
 const n=++AU.nr;AU.lade=true;AU.err='';const r=await auListe(auF(ab));if(n!==AU.nr)return;AU.lade=false;
 if(r.ok){const da=new Set(ab?AU.L.map(d=>d.id):[]);AU.L=ab?[...AU.L,...r.drills.filter(d=>!da.has(d.id))]:r.drills;AU.mehr=r.mehr}else{AU.err=r.msg;if(!ab)AU.L=[]}
 if(AU.an&&view==='bibliothek')renderLib();
}
const auNeu=()=>{AU.was=null;if(AU.an&&view==='bibliothek')renderLib()};
// ---- looking at one
const auStop=()=>{if(AU.stop){AU.stop();AU.stop=null}};
function auBuehne(){
 const sv=$('#au-svg');if(!sv||!AU.dg)return;const dg=AU.dg,n=dg.frames.length,c=dg.court,court=courtMarkup(c),b=$('#kto [data-kt=au-spiel]');
 AU.zeig=(i,pos,alpha)=>{AU.fi=i;sv.innerHTML=court+layerMarkup(dg.frames[i]||{tokens:[],lines:[]},{pos,alpha,court:c});if(!b)return;$('#au-fi').textContent=`Schritt ${i+1} von ${n}`;const t=stepNote(dg.frames[i]),e=$('#au-note');if(e.textContent!==t)e.textContent=t;e.hidden=!t;$('#kto [data-kt=au-vor]').disabled=i>=n-1;$('#kto [data-kt=au-rueck]').disabled=i<1};
 AU.zeig(0);
}
const auBild=(it,alle)=>{AU.dg=normDiagram(clone(it.diagram));const n=alle?AU.dg.frames.length:1;
 return `<div class="au-bild mstage"><svg id="au-svg" class="dg" viewBox="${vb(AU.dg.court)}" role="img" aria-label="Zeichnung: ${esc(it.title)}"></svg></div>${n>1?`<div class="au-ctl"><button type="button" class="btn icon" data-kt="au-rueck" aria-label="Vorheriger Schritt">${ic('prev')}</button><span id="au-fi"></span><button type="button" class="btn icon" data-kt="au-vor" aria-label="Nächster Schritt">${ic('next')}</button><button type="button" class="btn" data-kt="au-spiel">${ic('play')}Abspielen</button></div><p class="au-note" id="au-note" hidden></p>`:''}`};
function auOeffne(d){AU.d=d;AU.voll=false;const o={};if($('#kto').open)ktShow('ansehen');else ktOpen('ansehen',o);
 auAnsehen(d.id).then(r=>{if(AU.d!==d||KT.seite!=='ansehen')return;if(r.ok){AU.d=r.drill;AU.voll=true;ktDraw()}else{ktErr(r.msg);if(r.art==='weg')auNeu()}})}
async function auNimm(id){const r=await auNehmen(id);if(r.ok){ktClose();toast('In deiner Bibliothek',{label:'Ansehen',fn:()=>{auSeite(false);openItem(r.it.id)}});auNeu()}else if(r.art==='voll')aboSperre('items',1,()=>auNimm(id));else if($('#kto').open)ktErr(r.msg);else toast(r.msg)}
// ---- sharing: first what is missing (account, subscription), then the page
function auStart(it){
 const c=auPruefen(it);if(!c.ok){toast(c.msg);return}
 if(!KO.s||KO.s.ende){ktOpen('mail',{grund:'teilen',weiter:()=>auStart(it)});return}
 if(!aboAktiv()){ktOpen('abo',{grund:'teilen',weiter:()=>auStart(it)});return}
 AU.it=it;AU.meine=null;AU.name=AU.name||'';ktOpen('teilen');
 auMeine().then(r=>{if(KT.seite!=='teilen'||AU.it!==it)return;if(r.ok){AU.meine=r;const e=$('#au-name');AU.name=e&&e.value.trim()||r.name;const h=$('#au-haken').checked;ktDraw();$('#au-haken').checked=h}else ktErr(r.msg)});
}
Object.assign(KTP,{
 ansehen:()=>{const d=AU.d,i=d.it,w=auHier(d.id),pts=ptsArr(i.points),s=d.mein&&AUS[d.stand];return {cls:'tausch',titel:'Austausch',h:'',nach:auBuehne,
  b:auBild(i,AU.voll)+`<h2>${esc(i.title)}</h2><p>${d.mein?'<b>Von dir</b>':`Von <b>${esc(d.name)}</b>`}, <span class="au-nb">${d.geholt?auMal(d.geholt):'neu im Austausch'}</span></p>${s&&d.stand!=='offen'?`<p class="kt-note"><b>${s[0]}.</b> ${s[1]}</p>`:''}<p>${[i.cat,i.level&&'ab '+i.level,i.players&&i.players+(/^[\d\s–-]+$/.test(i.players)?' Spieler:innen':''),num(i.minutes)+' Minuten'].filter(Boolean).map(esc).join(', ')}</p>${AU.voll?(i.desc?`<p class="au-text">${esc(i.desc)}</p>`:'')+(pts.length?`<ul class="au-li">${pts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''):'<p role="status">Wird geladen …</p>'}`,
  foot:d.mein?(S.items.some(x=>x.id===d.quelle)?ktB('au-eigene','In meiner Bibliothek öffnen','pri'):'')+ktB('au-zurueck','Aus dem Austausch nehmen','kt-bad'):(w?ktB('au-da','In meiner Bibliothek öffnen','pri'):ktB('au-nimm','In meine Bibliothek','pri'))+`<p class="kt-legal"><button type="button" data-kt="au-melden">Melden</button><button type="button" data-kt="au-aus">Nichts mehr von ${esc(d.name)}</button></p>`}},
 melden:()=>({cls:'tausch',titel:'Übung melden',h:'Was stimmt nicht?',b:`<p>„${esc(AU.d.it.title)}“ von ${esc(AU.d.name)}. Wir sehen uns das an. ${esc(AU.d.name)} erfährt nicht, wer gemeldet hat.</p><div role="radiogroup" aria-labelledby="kt-h">${Object.entries(AUG).map(([k,t])=>`<label class="kt-chk"><input type="radio" name="au-grund" value="${k}"><span>${t}</span></label>`).join('')}</div><label class="kt-f" for="au-mtext">Magst du etwas dazu schreiben?</label><textarea class="kt-in" id="au-mtext" rows="3" maxlength="1000"></textarea>`,foot:ktB('au-meld','Melden','pri')}),
 teilen:()=>{const it=AU.it,M=AU.meine,da=M&&M.drills.find(d=>d.quelle===it.id),erst=M&&!M.drills.some(d=>d.stand==='offen');return {cls:'tausch',titel:'Übung teilen',h:'',nach:auBuehne,
  b:auBild(it,false)+`<h2>${esc(it.title)}</h2><label class="kt-f" for="au-name">Dein Name im Austausch</label><input class="kt-in" id="au-name" maxlength="40" autocomplete="nickname" value="${esc(AU.name)}" aria-describedby="au-nh kt-err"><p class="kt-note" id="au-nh">Andere sehen diesen Namen, nie deine E-Mail-Adresse.</p><label class="kt-chk"><input type="checkbox" id="au-haken"><span>Ich habe die Übung selbst gezeichnet, und es stehen keine Namen von Spieler:innen darin.</span></label><p class="kt-note">${da?'<b>Diese Übung ist schon im Austausch.</b> Teilst du sie noch einmal, ersetzt sie die alte Fassung.':erst?'<b>Deine erste Übung sehen wir uns kurz an.</b> Danach sind neue sofort sichtbar. Zurücknehmen geht jederzeit.':'Zurücknehmen geht jederzeit. Wer sie schon übernommen hat, behält seine Kopie.'}</p>`,
  foot:ktB('au-teil',da?'Neue Fassung teilen':'Teilen','pri')+`<p class="kt-legal">${auRegeln('Regeln für den Austausch')}</p>`}},
 geteilt:()=>{const M=AU.meine;return {cls:'tausch',titel:'Von dir geteilt',h:'',b:!M?'<p role="status">Wird geladen …</p>':M.drills.length?`<ul class="kt-set">${M.drills.map(d=>ktRow(esc(d.it.title),`${AUS[d.stand||'neu'][0]}${d.geholt?', '+auMal(d.geholt):''}`,`<button type="button" class="btn" data-kt="au-mein" data-id="${esc(d.id)}" aria-label="${esc(d.it.title)} ansehen">Ansehen</button>`)).join('')}</ul>`:'<p>Noch nichts. Öffne eine Übung unter „Meine“ und tippe auf „Im Austausch teilen“.</p>',
  foot:ktB('au-alle','Ausgeblendete wieder zeigen')+`<p class="kt-legal">${auRegeln('Regeln für den Austausch')}</p>`}}
});
const auGo=(b,f)=>ktBusy(b,async()=>{const r=await f();if(r&&!r.ok)ktErr(r.msg);return r});
Object.assign(KTA,{
 'au-vor':()=>{auStop();AU.zeig(Math.min(AU.dg.frames.length-1,AU.fi+1))},'au-rueck':()=>{auStop();AU.zeig(Math.max(0,AU.fi-1))},
 'au-spiel':b=>{if(AU.stop){auStop();setPP(b,false,'Abspielen');return}setPP(b,true,'Stopp');AU.stop=animate(AU.dg,AU.fi,AU.zeig,()=>{AU.stop=null;setPP(b,false,'Abspielen')})},
 'au-nimm':b=>ktBusy(b,()=>auNimm(AU.d.id)),'au-da':()=>{const w=auHier(AU.d.id);ktClose();if(w){auSeite(false);openItem(w.id)}},'au-eigene':()=>{const q=AU.d.quelle;ktClose();auSeite(false);openItem(q)},
 'au-melden':()=>ktShow('melden'),
 'au-meld':b=>{const g=$('#kto [name=au-grund]:checked');if(!g){ktErr('Wähle zuerst einen Grund.');return}return auGo(b,async()=>{const r=await auMelden(AU.d.id,g.value,$('#au-mtext').value.trim());if(r.ok){ktClose();toast('Danke. Wir sehen uns die Übung an.')}return r})},
 'au-aus':b=>auGo(b,async()=>{const d=AU.d,r=await auAusblenden(d.id);if(r.ok){ktClose();auNeu();toast(`Von ${d.name} siehst du nichts mehr`,{label:'Rückgängig',fn:async()=>{const z=await auCall('ausblenden',{id:d.id,zurueck:true});if(!z.ok)toast(z.msg);auNeu()}})}return r}),
 'au-alle':b=>auGo(b,async()=>{const r=await auAlle();if(r.ok){ktClose();auNeu();toast('Du siehst wieder alle')}return r}),
 'au-teil':b=>{const e=$('#au-name'),n=e.value.trim();AU.name=n;if(!n){ktErr('Trag einen Namen ein, zum Beispiel deinen Spitznamen.','#au-name');return}if(!$('#au-haken').checked){ktErr('Setz zuerst das Häkchen, dass die Übung von dir ist.');$('#au-haken').focus();return}
  return ktBusy(b,async()=>{const r=await auTeilen(AU.it,n,true);if(!r.ok){ktErr(r.msg,r.art==='name'?'#au-name':null);return}ktClose();auNeu();toast(r.stand==='offen'?'Geteilt. Alle können sie jetzt sehen.':'Geteilt. Wir sehen sie uns kurz an, dann ist sie sichtbar.')})},
 'au-mein':b=>{const d=AU.meine.drills.find(x=>x.id===b.dataset.id);if(d)auOeffne(d)},
 'au-zurueck':b=>auGo(b,async()=>{const d=AU.d,r=await auZurueck(d.id);if(r.ok){ktClose();auNeu();toast(`„${d.it.title}“ ist nicht mehr im Austausch`)}return r})
});
if(KONTO){
 $('#v-bibliothek .lhead').insertAdjacentHTML('beforeend','<div class="seg au-tab" id="lf-wo" role="group" aria-label="Meine Bibliothek oder Austausch"><button type="button" data-wo="ich" aria-pressed="true">Meine</button><button type="button" data-wo="au" aria-pressed="false">Austausch</button></div>');
 $('#lib-grid').insertAdjacentHTML('beforebegin','<div class="au-kopf"><select id="au-sort" aria-label="Reihenfolge"><option value="neu">Neueste zuerst</option><option value="beliebt">Oft übernommen</option></select><button type="button" class="btn" id="au-meine">Von dir geteilt</button></div>');
 $('#lf-wo').addEventListener('click',e=>{const b=e.target.closest('button');if(b)auSeite(b.dataset.wo==='au')});
 $('#au-sort').addEventListener('change',e=>{AU.sort=e.target.value;renderLib()});
 const meine=()=>{if(!KO.s||KO.s.ende){ktOpen('mail',{weiter:meine});return}AU.meine=null;ktOpen('geteilt');auMeine().then(r=>{if(KT.seite!=='geteilt')return;if(r.ok){AU.meine=r;ktDraw()}else{AU.meine={drills:[]};$('#kto main [role=status]').remove();ktErr(r.msg)}})};
 $('#au-meine').addEventListener('click',meine);
 $('#lib-grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!AU.an)return;if(b.dataset.au){const d=AU.L.find(x=>x.id===b.dataset.au);if(d)auOeffne(d)}else if(b.id==='au-login')ktOpen('mail',{weiter:auNeu});else if(b.id==='au-nochmal')auNeu();else if(b.id==='au-mehr'){b.disabled=true;auLade(AU.L.length)}});
 $('#kto').addEventListener('close',auStop);
 let wer=KO.s&&KO.s.uid;KO.on.add(()=>{const u=KO.s&&!KO.s.ende&&KO.s.uid||null;if(u!==wer){wer=u;AU.L=[];AU.name='';auNeu()}});
}
