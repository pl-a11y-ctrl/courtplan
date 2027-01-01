// Entwürfe „Spielsystem“: läuft in der fertigen Seite der App (siehe README.md) und benutzt ihre Bausteine
function systemDraft(V){
 const rg=(d,t)=>`<span class="stat"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/>${d}</svg>${t}</span>`;
 const ST=[rg('','Geplant'),rg('<path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/>','Im Aufbau'),rg('<circle cx="8" cy="8" r="6.5" fill="currentColor"/>','Sitzt')];
 const it=id=>findItem(id),th=id=>`<span class="pth">${thumbHTML(it(id))}</span>`;
 const OFF=[
  {g:'Gegen Mann-Mann',e:[
   {id:'s-horns',t:'Horns mit Pick & Roll',c:'Horns',s:2,l:'Zuletzt eingeplant: 29.12.',tr:[['Verteidigung wechselt','Slip, früh zum Korb','a-slip'],['zwei gehen auf den Ball','Short Roll zur Freiwurflinie','a-shortroll'],['Pass zur Großen ist zu','Hand-off auf dem Flügel','a-handoff']]},
   {id:'s-5out',t:'5-Out Pass und Schnitt',c:'Fünf',s:1,l:'Zuletzt eingeplant: 18.12.',tr:[['Pass wird verhindert','Backdoor','a-backdoor']]}]},
  {g:'Gegen Zone',e:[{id:'s-zone',t:'Hoch-Tief gegen 2-3',c:'Zwei-Drei',s:0,l:'Noch in keinem Plan',tr:[['Mitte fällt ab','Wurf von der Freiwurflinie']]}]},
  {g:'Schnellangriff',e:[{id:'a-drag',t:'Drag Screen',c:'Schnell',s:1,l:'Zuletzt eingeplant: 22.12.',tr:[['kein Korbleger nach 3 Pässen','in Horns aufstellen','s-horns']]}]},
  {g:'Einwurf Grundlinie',e:[{id:'s-box',t:'Einwurf aus der Box',c:'Box',s:2,l:'Zuletzt eingeplant: 29.12.',tr:[]}]}];
 const DEF=[
  {g:'Grundformation',e:[{t:'Mann-Mann ab der Mittellinie',c:'Mann',s:2,n:'Druck auf den Ball, ein Pass entfernt im Passweg.',tr:[]}]},
  {g:'Pick & Roll',e:[{t:'Seitlich: nach außen drängen',c:'Außen',s:1,n:'Nie in die Mitte lassen. Die Große bleibt tief.',tr:[['der Block kommt in der Mitte','kurz heraustreten und zurück']]}]},
  {g:'Hilfe und Rotation',e:[{t:'Hilfe kommt von der ballfernen Seite',c:'Hilfe',s:1,n:'',tr:[['Ball in der Zone','unterste Helferin stoppt, alle rücken nach']]}]},
  {g:'Rückzug',e:[{t:'Erst Korb, dann Ball',c:'Zurück',s:2,n:'',tr:[['Wurf geht weg','zwei laufen sofort zurück']]}]}];
 const oOff=['Gegen Presse','Einwurf Seite','Spielende'],oDef=['Blöcke ohne Ball','Post','Presse','Einwürfe'];
 const PR=['Tempo nach jedem Ballgewinn','Erst Zone, dann Dreier','Ball nicht länger als 2 Sekunden halten'];
 const e=s=>esc(s),b=(t,i,c='')=>`<button class="btn ${c}">${i?ic(i):''}${t}</button>`;
 const wd=t=>`<div class="wd"><b>Wenn</b><span>${e(t[0])}</span><b>Dann</b><span>${t[2]?`<button class="lk">${e(t[1])}</button>`:e(t[1])}</span></div>`;
 const open=L=>`<div class="open"><span class="sm">Noch offen:</span>${L.map(x=>`<button class="chip">${ic('plus')} ${x}</button>`).join('')}</div>`;
 const prin=`<ul class="prin" aria-label="Prinzipien">${PR.map(p=>`<li>${p}</li>`).join('')}</ul>`;
 const segs=(L,c='')=>`<div class="seg ${c}">${L.map((x,i)=>`<button aria-pressed="${!i}">${x}</button>`).join('')}</div>`;
 let h='';
 if(V==='A'){
  const ent=x=>`<div class="ent${x.id?'':' txt'}">${x.id?th(x.id):''}<div class="tx"><div class="rowx"><h3>${e(x.t)}</h3><span class="call">${e(x.c)}</span></div>${x.n?`<p class="mu">${e(x.n)}</p>`:''}${x.tr.length?`<div class="trg">${x.tr.map(wd).join('')}</div>`:''}${x.l?`<span class="sm">${x.l}</span>`:''}</div><div class="ax rowx">${ST[x.s]}<button class="btn icon ghost" aria-label="Mehr">${ic('more')}</button></div></div>`;
  h=`<div class="wrap"><div class="tr"><aside class="plist"><div class="ph"><h1>Spielsystem</h1>${b('Neu','plus','pri')}</div><ul id="p-list"><li><button class="pl" aria-current="true"><span class="pd">Aktuell</span><span class="pt">U14 Saison 26/27</span><span class="pm">9 Einträge · 9 Trigger</span></button></li><li class="hidep"><button class="pl"><span class="pd">Archiv</span><span class="pt">U12 Saison 25/26</span><span class="pm">6 Einträge · 2 Trigger</span></button></li></ul></aside>
  <div class="stack"><div class="hd1"><h1>U14 Saison 26/27</h1>${b('Spielblatt','present','pri')}</div>${prin}${segs(['Angriff','Verteidigung','Trigger','Rollen'])}
  ${OFF.map(g=>`<section class="pane grp"><header><h3>${g.g}</h3>${b('Spielzug','plus','ghost')}<span class="hidep">${b('Regel','plus','ghost')}</span></header>${g.e.map(ent).join('')}</section>`).join('')}${open(oOff)}</div></div></div>`}
 if(V==='B'){
  const tile=(g,x,on)=>`<button class="pane tile" aria-pressed="${!!on}"><span class="sm">${g}</span>${x.id?th(x.id):''}<b>${e(x.t)}</b><span class="rowx"><span class="call">${e(x.c)}</span>${ST[x.s]}</span></button>`;
  const ho=OFF[0].e[0];
  h=`<div class="wrap"><div class="hd1"><div><h1>U14 Saison 26/27</h1></div><div class="sysbar"><span class="hidep">${b('System wechseln','chev')}</span>${b('Spielblatt','present','pri')}</div></div>${prin}<div class="onlyp">${segs(['Angriff','Verteidigung'])}</div>
  <div class="ov"><section><div class="hd1"><h2>Angriff</h2>${b('Spielzug','plus','ghost')}</div><div class="tiles">${OFF.flatMap(g=>g.e.map((x,i)=>tile(g.g,x,x===ho))).join('')}<button class="pane tile nil"><b>3 Lagen offen</b><span class="sm">${oOff.join(', ')}</span></button></div></section>
  <section class="far"><div class="hd1"><h2>Verteidigung</h2>${b('Regel','plus','ghost')}</div>${DEF.flatMap(g=>g.e.map(x=>tile(g.g,x))).join('')}<button class="pane tile nil"><b>4 Lagen offen</b><span class="sm">${oDef.join(', ')}</span></button></section>
  <aside class="pane stack far"><div><span class="sm">Gegen Mann-Mann</span><h2>${e(ho.t)}</h2></div>${th(ho.id)}<div class="rowx"><span class="call">${ho.c}</span>${ST[ho.s]}</div><h3>Trigger</h3><div class="trg">${ho.tr.map(wd).join('')}</div>${b('Trigger','plus')}<span class="sm">${ho.l}</span><div class="rowx">${b('Abspielen','play','pri')}${b('Zum Plan','plus')}</div></aside></div></div>`}
 if(V==='C'){
  const ho=OFF[0].e[0],rl=(g,n,on)=>`<button aria-current="${!!on}"><span>${g}</span><span>${n||'offen'}</span></button>`;
  h=`<div class="wrap"><div class="hd1"><h1>U14 Saison 26/27</h1><div class="sysbar"><span class="hidep">${b('System wechseln','chev')}</span>${b('Spielblatt','present','pri')}</div></div>
  <div class="fl3"><nav class="rail" aria-label="Spiellagen"><div class="onlyp stack">${segs(['Ballbesitz','Verteidigung'])}<label class="sm">Lage<select style="width:100%"><option>Gegen Mann-Mann</option></select></label></div><div class="full rail"><h3>Wir haben den Ball</h3>${OFF.map((g,i)=>rl(g.g,g.e.length,!i)).join('')}${oOff.map(x=>rl(x,0)).join('')}<h3>Der Gegner hat den Ball</h3>${DEF.map(g=>rl(g.g,g.e.length)).join('')}${oDef.map(x=>rl(x,0)).join('')}</div></nav>
  <div class="stack"><div class="hd1"><h2 class="hidep">Gegen Mann-Mann</h2>${segs(['Horns','Fünf'])}<button class="btn icon ghost" aria-label="Spielzug hinzufügen">${ic('plus')}</button></div>
  <div class="tree"><div class="pane root">${th(ho.id)}<div class="rowx"><span class="call">${ho.c}</span>${ST[ho.s]}</div><h3>${e(ho.t)}</h3><span class="sm">${ho.l}</span><div class="rowx">${b('Abspielen','play','pri')}${b('Zum Plan','plus')}</div></div>
  <ol class="brs">${ho.tr.map(t=>`<li class="pane"><div><p class="w">Wenn <b>${e(t[0])}</b></p><p class="d">${e(t[1])}</p></div>${th(t[2])}</li>`).join('')}<li class="pane tile nil"><b>Weiterer Trigger</b><span></span></li></ol></div>
  <section class="pane stack hidep"><h3>Gilt immer im Angriff</h3>${prin}</section></div></div></div>`}
 if(V==='S'){
  const row=x=>`<div class="she${x.id?'':' txt'}"><div class="tx"><span class="big">${e(x.c)}</span><span>${e(x.t)}</span>${x.tr.slice(0,2).map(wd).join('')}</div>${x.id?th(x.id):''}</div>`;
  h=`<div class="wrap sheet"><div class="hd1"><h1>Spielblatt</h1><span class="hidep">${b('Als Text kopieren','copy')}</span>${b('Drucken','')}<button class="btn icon ghost" aria-label="Schließen">${ic('x')}</button></div><span class="mu">U14 Saison 26/27</span><div class="onlyp">${segs(['Angriff','Verteidigung'])}</div>
  <div class="shg"><section><h2>Angriff</h2>${OFF.flatMap(g=>g.e).map(row).join('')}</section><section class="hidep"><h2>Verteidigung</h2>${DEF.flatMap(g=>g.e).map(row).join('')}</section></div></div>`}
 if(!$('#v-system')){$('main').insertAdjacentHTML('beforeend','<section id="v-system" class="view"></section>');$('.nav').insertAdjacentHTML('beforeend','<a href="#system">Spielsystem</a>')}
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-system'));$$('.nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#system'?'page':'false'));
 $('#v-system').innerHTML=h;scrollTo(0,0);
}
