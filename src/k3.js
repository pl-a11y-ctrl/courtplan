// ---------- the pages for account and subscription (only in a build with KONTO): the introduction, signing in, choosing a
// subscription, the account. One window over everything (#kto) that shows one page at a time; the approved design is
// „B Karten“ (entwuerfe/konto). Styles: src/konto.html.
const KT={art:'alle',frei:false,seite:'',weg:[],o:{},ohne:false,mail:'',bis:0,wahl:null,tick:0,zurueck:null},KTM='courtplan.konto.intro';
const ktDone='<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>';
const ktB=(a,t,c='',x='')=>`<button type="button" class="btn ${c}" data-kt="${a}" ${x}>${t}</button>`;
const ktDay=(t,y)=>new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',...(y?{year:'numeric'}:{})}).format(new Date(t));
const ktN=(n,a,b)=>`${n} ${n===1?a:b}`;
const ktWeb=p=>`<a href="recht/${p}.html"${NATIVE?'':' target="_blank" rel="noopener"'}>`;
const ktLegal=buy=>`<p class="kt-legal">${ktWeb('nutzungsbedingungen')}Nutzungsbedingungen</a>${ktWeb('datenschutz')}Datenschutz</a>${buy?'<button type="button" data-kt="holen">Käufe wiederherstellen</button>':ktWeb('impressum')+'Impressum</a>'}</p>`;
const ktEur=(n,w)=>new Intl.NumberFormat('de-DE',{style:'currency',currency:w||'EUR'}).format(n).replace(/\s/g,'\u00a0');
const ktRow=(h,t,b)=>`<li><span><b>${h}</b>${t}</span>${b||''}</li>`;
// where choosing a subscription starts: with the question, if there is something to choose
const aboStart=()=>{KT.art='alle';return lokGeht()?'wahl':'abo'};
const ktP=(art,plan)=>(KT.preise||[]).find(p=>p.art===art&&p.plan===plan);
const ktAbMonat=art=>{const L=(KT.preise||[]).filter(p=>p.art===art&&p.betrag),m=Math.min(...L.map(p=>p.plan==='jahr'?p.betrag/12:p.betrag));return L.length?`ab ${ktEur(m,L[0].waehrung)} im Monat`:''};
// the state of syncing in words
function ktAb(){const s=AB.st,n=abOffen(),o=n?` ${ktN(n,'Änderung','Änderungen')} noch nicht oben.`:'';
 if(lokAktiv()&&!aboAktiv()&&!(KO.s&&AB.st==='fremd'))return ['Nur auf diesem Gerät','Nichts geht auf den Server. Zum Sichern exportierst du eine Datei.',''];
 if(!KO.s)return ['Nur auf diesem Gerät','Melde dich an, um mehr zu speichern.',''];
 if(KO.s.ende||s==='anmelden')return ['Bitte neu anmelden','Deine Einträge sind auf dem Gerät.'+o,'warn'];
 if(dev.state!=='idb')return ['Abgleich nicht möglich','Dieser Browser lässt Courtplan nicht dauerhaft speichern.','warn'];
 if(s==='fremd')return ['Angehalten','Auf dem Gerät liegen Einträge eines anderen Kontos.','warn'];
 if(s==='pause'||!aboAktiv())return ['Pause','Der Abgleich gehört zum Abo „Auf allen Geräten“. Deine Einträge bleiben auf dem Gerät.',''];
 if(s==='wartet')return ['Wartet auf Internet','Auf dem Gerät ist alles gespeichert.'+o,'warn'];
 if(s==='fehler')return ['Abgleich hat nicht geklappt','Auf dem Gerät ist alles gespeichert.'+o,'bad'];
 if(s==='laeuft')return ['Gleicht ab …',AB.zuletzt?'Zuletzt '+ktAgo(AB.zuletzt):'Einen Moment',''];
 return ['Abgeglichen',(AB.zuletzt?ktAgo(AB.zuletzt)+', ':'')+ktN(COLS.reduce((n,c)=>n+S[c].length,0),'Eintrag','Einträge'),'ok'];
}
const ktAgo=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'Gerade eben':m<60?`Vor ${ktN(m,'Minute','Minuten')}`:'Am '+new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(t))};
function ktStatus(){const el=$('#status');if(!el||st.mode!=='device')return;const [t,,k]=ktAb(),w=!KO.s||AB.st==='pause'?STXT.device:t;el.firstChild.textContent=w;el.title=w+'. Konto öffnen';el.dataset.ab=KO.s?k:''}
// what the subscription is, in one line
function ktAboText(){const a=KO.s&&KO.s.abo;if(lokAktiv()&&!aboAktiv())return ['Nur auf diesem Gerät',LO.s.weiter===false?'Gekündigt. Läuft noch bis zum Ende der bezahlten Zeit.':'Unbegrenzt Einträge und Spielsysteme'];
 if(!a)return ['Kostenlos',`${Math.min(aboZahl(),FREI)} von ${FREI} eigenen Einträgen`];
 const n=a.plan==='jahr'?'Jahresabo':'Monatsabo';
 if(!aboAktiv())return a.status==='pausiert'?[n+' pausiert','Die Zahlung fehlt. Prüfe sie bei Google Play.']:[n+' beendet','Alles bleibt lesbar und lässt sich exportieren.'];
 if(a.status==='gekuendigt')return [n+' gekündigt','Läuft noch bis '+ktDay(a.bis,true)];
 if(a.status==='zahlung_offen')return [n,'Die Zahlung hat nicht geklappt. Prüfe sie bei Google Play.'];
 return a.probe?[n+', Probezeit','Kostenlos bis '+ktDay(a.bis,true)+', danach kostenpflichtig']:[n,'Verlängert sich am '+ktDay(a.bis,true)];
}
const KTP={
 start:()=>({h:'Willkommen bei Courtplan',t:'Taktiktafel, Übungen und Trainingsplan für Basketball.',art:introArt('logo'),foot:ktB('weiter','Los geht’s','pri')+ktB('zu','Gleich zur Tafel')}),
 rund:()=>({h:'Das findest du in Courtplan',b:`<ul class="kt-areas">${[['Taktiktafel','Spielzüge zeichnen und Schritt für Schritt abspielen.'],['Bibliothek','Deine Übungen, Spielzüge und Videos an einem Ort. Dazu der Austausch mit anderen Trainer:innen.'],['Training','Aus Übungen wird ein Plan mit Zeiten und großer Uhr.'],['Spielsystem','Was ihr spielt, auf einem Blatt für die Bank. Gehört zum Abo.']].map(([a,b])=>`<li><b>${a}</b>${b}</li>`).join('')}</ul>`,foot:ktB('weiter','Weiter','pri')}),
 mail:()=>{const g=KT.o.grund,n=aboZahl()+S.systems.length,need=g==='speichern'||g==='system';return {h:g==='speichern'?'Zum Speichern brauchst du ein Konto':g==='teilen'?'Zum Teilen brauchst du ein Konto':'Konto anlegen oder anmelden',
  t:'Wir schicken dir einen Code. Ein Passwort gibt es nicht.'+(n?` ${n===1?'Dein Eintrag kommt':`Deine ${n} Einträge kommen`} mit.`:''),
  b:`<label class="kt-f" for="kt-mail">E-Mail-Adresse</label><input class="kt-in" id="kt-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" value="${esc(KT.mail)}" aria-describedby="kt-err"><p class="kt-tip" id="kt-tip" hidden></p>${KONTO.intern?'<p class="kt-vor">Vorschau: Es geht keine E-Mail raus. Der Code ist 123456.</p>':''}`,
  foot:ktB('code','Code schicken','pri')+(need&&lokGeht()&&!lokAktiv()?ktB('lokal','Ohne Konto, mit Abo für dieses Gerät'):'')+(KT.flow?ktB('weiter2','Später'):ktB('zu',need?'Noch nicht':'Abbrechen'))+ktLegal()}},
 code:()=>({h:'Code eingeben',t:`Er ging an <b>${esc(KT.mail)}</b> und gilt zehn Minuten. Schau auch in den Spam-Ordner.`,
  b:`<label class="sr" for="kt-code">Code aus der E-Mail, sechs Ziffern</label><div class="kt-code"><input id="kt-code" inputmode="numeric" autocomplete="one-time-code" aria-describedby="kt-err"><span aria-hidden="true">${'<i></i>'.repeat(6)}</span></div><div class="kt-links">${ktB('zurueck','Adresse ändern','ghost')}<button type="button" class="btn ghost" data-kt="neu" id="kt-neu"></button></div>`,
  foot:ktB('login','Anmelden','pri')}),
 fremd:()=>({h:'Hier liegen Einträge eines anderen Kontos',t:`Du bist jetzt mit <b>${esc(KO.s.email)}</b> angemeldet. Was soll mit den ${ktN(aboZahl()+S.systems.length,'Eintrag','Einträgen')} auf diesem Gerät passieren?`,
  b:'<p class="kt-note">Im Zweifel exportierst du sie vorher. Was beim anderen Konto schon oben ist, bleibt dort.</p>'+ktB('export','Alles exportieren'),
  foot:ktB('fremd-mit','In dieses Konto übernehmen','pri')+ktB('fremd-weg','Von diesem Gerät entfernen')+ktB('ab-bleibt','Abmelden')}),
 wahl:()=>{const g=KT.o.grund,z=aboZahl(),opt=(a,n,t,x)=>`<label class="kt-wahl${KT.art===a?' main':''}"><input type="radio" name="kt-art" value="${a}"${KT.art===a?' checked':''}><span><b>${n}</b><span>${t}</span><span>${x}</span><b class="kt-ab">${ktAbMonat(a)}</b></span></label>`;
  return {cls:'abo',h:g==='voll'?'Deine 10 kostenlosen Einträge sind voll':g==='system'?'Spielsysteme gehören zum Abo':'Wo sollen deine Einträge liegen?',
   t:(g==='voll'&&KT.o.n>1?`Dafür braucht es ${KT.o.n} neue Plätze, ${Math.max(0,FREI-z)} sind frei. `:'')+(g?'Wo sollen deine Einträge liegen?':''),
   b:`<div class="kt-wahlen" role="radiogroup" aria-labelledby="kt-h">${opt('lokal','Nur auf diesem Gerät','Unbegrenzt Einträge und Spielsysteme. Kein Konto, nichts geht auf den Server.','Ohne Abgleich und ohne Austausch.')}${opt('alle','Auf allen Geräten','Unbegrenzt Einträge und Spielsysteme, auf Handy und Tablet immer gleich.','Im Austausch Übungen übernehmen und eigene hochladen.')}</div><p class="kt-note">Du kannst später wechseln.</p>`,
   foot:ktB('gewaehlt','Weiter','pri')+ktB('frei',g?'Kostenlos bleiben':KO.s&&!KT.flow?'Zurück':`Kostenlos weiter mit bis zu ${FREI} Einträgen`)+ktLegal(true)}},
 abo:()=>{const lok=KT.art==='lokal',g=KT.weg.includes('wahl')&&KT.o.grund!=='teilen'?'':KT.o.grund,P=KT.preise,J=P&&ktP(KT.art,'jahr'),M=P&&ktP(KT.art,'monat'),z=aboZahl(),wechsel=lok?aboAktiv():lokAktiv();
  const spar=J&&M&&J.betrag&&M.betrag?Math.round(100-J.betrag/M.betrag/12*100):0;
  const card=(p,n,x,b,c)=>`<div class="kt-plan ${c}"><h3>${n}</h3><strong>${esc(p.preis)}</strong>${x}${ktB('kauf',b,c?'pri':'',`data-plan="${p.plan}"`)}</div>`;
  const day=J&&J.probe?ktDay(Date.now()+J.probe*864e5,true):'';
  return {cls:'abo',h:lok?'Nur auf diesem Gerät':g==='voll'?'Deine 10 kostenlosen Einträge sind voll':g==='system'?'Spielsysteme gehören zum Abo':g==='teilen'?'Eigene Übungen teilen gehört zum Abo':'Alle Geräte, alle Einträge',
   t:lok?'Unbegrenzt Einträge und Spielsysteme, ganz ohne Konto. Zum Sichern exportierst du eine Datei.':g==='voll'?(KT.o.n>1?`Dafür braucht es ${KT.o.n} neue Plätze, ${Math.max(0,FREI-z)} sind frei. `:'')+'Mit Abo legst du unbegrenzt an und hast alles auf Handy und Tablet.':g==='system'?'Dazu legst du unbegrenzt Einträge an und hast alles auf Handy und Tablet.':g==='teilen'?'Dazu legst du unbegrenzt an, baust Spielsysteme und hast alles auf Handy und Tablet. Übungen anderer übernehmen geht auch kostenlos.':'Mit Abo legst du unbegrenzt an, baust Spielsysteme, hast alles auf Handy und Tablet und teilst eigene Übungen im Austausch.',
   b:P===undefined?'<p class="kt-note" role="status">Preise werden geladen …</p>':P&&(J||M)?`<div class="kt-two">${J?card(J,'Jahr',`<p>${J.betrag?ktEur(J.betrag/12,J.waehrung)+' im Monat':''}</p><p class="save">${spar>0?`Spare rund ${spar}\u00a0%`:''}</p>`,J.probe?`${J.probe} Tage testen`:'Jahr wählen','main'):''}${M?card(M,'Monat','<p>Monatlich kündbar</p><p></p>','Monat wählen',''):''}</div><p class="kt-note">${J&&J.probe?`<b>Jahr: ${J.probe} Tage kostenlos. Erste Abbuchung am ${day}: ${esc(J.preis)}.</b> `:''}Verlängert sich, bis du kündigst. Das geht jederzeit bei Google Play.${wechsel?' Dein jetziges Abo endet beim Wechsel, Google Play rechnet die restliche Zeit an.':''}</p>${lok&&KO.s?'<p class="kt-note">Dein Konto bleibt bestehen, und was schon auf dem Server liegt, auch. Löschen kannst du beides unter „Konto“.</p>':''}${lok?`<div class="kt-zeile"><span>Doch auf allen Geräten?</span>${ktB('aendern','Ändern')}</div>`:''}`
    :NATIVE?'<p class="kt-note" role="alert">Google Play ist gerade nicht erreichbar. Prüfe dein Internet.</p>'+ktB('preise','Noch einmal versuchen'):'<p class="kt-note">Das Abo schließt du in der Android-App ab. Danach gilt es überall, wo du angemeldet bist.</p>',
   foot:ktB('frei',KT.o.grund?'Kostenlos bleiben':(KO.s||aboVoll())&&!KT.flow?'Zurück':`Kostenlos weiter mit bis zu ${FREI} Einträgen`)+ktLegal(true)}},
 konto:()=>{const s=KO.s,[h,t,k]=ktAb(),[ah,at]=ktAboText(),act=aboAktiv(),lok=!act&&lokAktiv();return {cls:'konto',titel:'Konto',h:'',
  b:(s?`<div class="kt-who"><span aria-hidden="true">${esc((s.email[0]||'?').toUpperCase())}</span><b>${esc(s.email)}</b></div>`:`<div class="kt-who"><b>Nicht angemeldet</b>${ktB('anmelden','Anmelden','pri')}</div>`)
   +`<h3>Abgleich</h3><ul class="kt-set" id="kt-ab">${ktRow(h,t,k==='ok'?`<span class="kt-ok">${ktDone}</span>`:s&&(s.ende||AB.st==='anmelden')?ktB('anmelden','Anmelden'):AB.st==='fremd'?ktB('fremd','Klären'):s&&act?ktB('sync','Jetzt abgleichen'):'')}</ul>`
   +`<h3>Abo</h3><ul class="kt-set">${ktRow(ah,at,act||lok||s&&s.abo&&s.abo.status==='pausiert'?`<a class="btn" href="https://play.google.com/store/account/subscriptions?sku=courtplan_${lok?'lokal':'plus'}&amp;package=app.courtplan" target="_blank" rel="noopener">Verwalten</a>`:ktB('abo','Abo ansehen'))}${lok?ktRow('Auf allen Geräten arbeiten','Mit Abgleich und Austausch',ktB('zu-alle','Ansehen')):act&&lokGeht()?ktRow('Nur auf diesem Gerät arbeiten','Ohne Abgleich, günstiger',ktB('zu-lokal','Ansehen')):''}</ul>`
   +`<h3>Deine Daten</h3><ul class="kt-set">${ktRow('Alles exportieren','',ktB('export','Exportieren'))}${ktRow('Speicher und Import','',ktB('speicher','Öffnen'))}${s?ktRow('Auf diesem Gerät abmelden','',ktB('abmelden','Abmelden'))+ktRow('Konto und Inhalte löschen','',ktB('loeschen','Löschen','kt-bad')):''}</ul>`,foot:ktLegal()}},
 ab:()=>{const n=abOffen();return {h:'Abmelden',t:'Sollen deine Einträge auf diesem Gerät bleiben?',b:n?`<p class="kt-note"><b>${ktN(n,'Änderung ist','Änderungen sind')} noch nicht im Konto.</b> Entfernst du die Einträge jetzt, sind diese Änderungen weg.</p>`:'',
  foot:ktB('ab-bleibt','Abmelden, Einträge behalten','pri')+ktB('ab-weg','Abmelden und hier entfernen',n?'kt-bad':'')+ktB('zurueck','Abbrechen')}},
 weg:()=>({h:'Konto löschen',t:'Dein Konto und alle Inhalte auf dem Server werden endgültig gelöscht, auch für deine anderen Geräte und im Austausch.',
  b:`${aboVoll()?'<p class="kt-note"><b>Dein Abo endet dadurch nicht.</b> Kündige es zuerst bei Google Play.</p>':''}<label class="kt-chk"><input type="checkbox" id="kt-behalten" checked><span>Einträge auf diesem Gerät behalten</span></label><label class="kt-chk"><input type="checkbox" id="kt-sicher"><span>Ja, mein Konto endgültig löschen</span></label>`,
  foot:ktB('weg','Konto löschen','kt-bad')+ktB('zurueck','Abbrechen','pri')})
};
function ktDraw(err){
 const d=$('#kto'),p=KTP[KT.seite](),f=KT.flow,dots=f?f.filter(s=>s!=='abo'||!f.includes('mail')):[],i=f?dots.indexOf(['code','fremd','abo'].includes(KT.seite)&&dots.includes('mail')?'mail':KT.seite):-1,back=KT.weg.length&&KT.seite!=='fremd';
 auStop();d.dataset.s=p.cls||KT.seite;
 $('.kt-page',d).innerHTML=`<header>${back?`<button type="button" class="btn icon ghost" data-kt="zurueck" aria-label="Zurück">${ic('prev',22)}</button>`:'<span></span>'}${dots.length>1?`<span class="kt-dots" role="img" aria-label="Schritt ${i+1} von ${dots.length}">${dots.map((_,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</span>`:`<b>${p.titel||''}</b>`}${KT.seite==='fremd'?'<span></span>':f?ktB(KT.seite==='start'||KT.seite==='rund'?'zu':'weiter2','Überspringen','ghost'):`<button type="button" class="btn icon ghost" data-kt="zu" aria-label="Schließen">${ic('x',22)}</button>`}</header>
 <main>${p.art?`<div class="kt-art" aria-hidden="true">${p.art}</div>`:''}<h2 id="kt-h" tabindex="-1"${p.h?'':' class="sr"'}>${p.h||p.titel}</h2>${p.t?`<p>${p.t}</p>`:''}${p.b||''}<p class="kt-err" id="kt-err" role="alert">${err||''}</p></main><div class="kt-foot">${p.foot}</div>`;if(p.nach)p.nach();
 clearInterval(KT.tick);if(KT.seite==='code'){ktTick();KT.tick=setInterval(ktTick,1000)}
}
function ktShow(s,back=true){if(back&&KT.seite&&KT.seite!==s)KT.weg.push(KT.seite);KT.seite=s;if((s==='abo'||s==='wahl')&&!KT.preise){KT.preise=undefined;ktPreise()}ktDraw();const e=s==='mail'?$('#kt-mail'):s==='code'?$('#kt-code'):null;
 (e&&!(s==='mail'&&KT.flow)?e:$('#kt-h')).focus({preventScroll:true});$('.kt-page').scrollTop=0}
async function ktPreise(){const p=await aboPreise();KT.preise=p||null;if(KT.seite==='wahl'&&p&&!p.some(x=>x.art==='lokal')){ktShow('abo',false);return}   // not for sale: nothing to choose
 if(KT.seite==='abo'||KT.seite==='wahl'){const a=document.activeElement&&document.activeElement.id;ktDraw();if(a)$('#kt-h').focus({preventScroll:true})}}
const ktErr=(e,f)=>{const el=$('#kt-err');if(el)el.textContent=KOM[e]||e||'';if(f&&$(f)){$(f).setAttribute('aria-invalid','true');$(f).focus()}};
// o: {grund, weiter} – why it opens, and what goes on afterwards
function ktOpen(s,o={}){
 const d=$('#kto');KT.o=o;KT.flow=o.flow||null;KT.weg=[];KT.seite='';KT.frei=false;KT.art='alle';KT.preise=undefined;KT.mail=KT.mail||(KO.s&&KO.s.email)||'';
 if(!d.open){KT.zurueck=document.activeElement;d.showModal()}ktShow(s);
 if(s==='konto'&&KO.s)koStand().then(()=>{if(KT.seite==='konto')ktDraw()});
}
function ktClose(){const d=$('#kto');if(d.open)d.close()}
// the next page of the introduction, or the end of it; signed in and subscribed steps fall away
function ktNext(){
 const f=KT.flow;if(!f)return ktFertig();let i=f.indexOf(KT.seite==='code'||KT.seite==='fremd'?'mail':KT.seite)+1;
 while(i<f.length&&((f[i]==='mail'&&KO.s&&!KO.s.ende)||(f[i]==='wahl'&&aboVoll())||(f[i]==='abo'&&(KT.frei||aboVoll()))))i++;
 if(i<f.length)ktShow(f[i]);else ktFertig();
}
function ktFertig(){const w=KT.o.weiter;KT.o={};ktClose();if(w)setTimeout(w,60)}
function ktIntro(again){ktOpen('start',{flow:['start','rund',...(aboVoll()||!lokGeht()?[]:['wahl']),...(KO.s&&!KO.s.ende||lokAktiv()?[]:['mail']),...(aboVoll()?[]:['abo'])]});if(!again){introMark('1');ls.set(KTM,1)}}
// the very first start: everything. Someone who knows Courtplan: only what is new. Without a network the account can wait
function ktMaybe(){
 const v=introGet('l'),neu=v===null&&introGet('s')!=='1',known=(LS_FOUND||[]).some(k=>k!==INTRO_KEY&&k!==KTM)||S.items.some(o=>!o.sample)||S.plans.length>0||S.videos.length>0||S.systems.length>0;
 setTimeout(()=>{if(IN.shown||document.querySelector('dialog[open]'))return;if(IN.file){if(neu)introMark('0');return}
  if((neu&&!known)||v==='0'){IN.shown=true;ktIntro(false);return}
  if(!ls.get(KTM,0)&&!KO.s&&!lokAktiv()){IN.shown=true;introMark('1');ls.set(KTM,1);const f=lokGeht()?['wahl','mail','abo']:['mail','abo'];KT.art='alle';ktOpen(f[0],{flow:f})}
  else if(AB.st==='fremd')ktOpen('fremd')},300);
}
function ktTick(){const b=$('#kt-neu');if(!b)return;const s=Math.ceil((KT.bis-Date.now())/1000);b.disabled=s>0;b.textContent=s>0?`Neuer Code in 0:${String(s).padStart(2,'0')}`:'Neuen Code schicken'}
function ktBoxes(){const e=$('#kt-code');if(!e)return '';const z=koZiffern(e.value),t=z||e.value.replace(/\D/g,'').slice(0,6);if(e.value!==t)e.value=t;$$('.kt-code i').forEach((b,i)=>{b.textContent=t[i]||'';b.classList.toggle('on',i===Math.min(t.length,5))});return t}
async function ktBusy(b,f){if(b.disabled)return;const t=b.textContent;b.disabled=true;b.setAttribute('aria-busy','true');ktErr('');try{return await f()}finally{if(b.isConnected){b.disabled=false;b.removeAttribute('aria-busy');b.textContent=t}}}
const KTA={
 zu:()=>{KT.o={};ktClose()},weiter:ktNext,
 // „Später“ and „Überspringen“: the next step, and past choosing a subscription the board
 weiter2:()=>{if(KT.seite==='code')KT.seite='mail';if(KT.seite==='wahl')KT.frei=true;ktNext()},
 // the answer to the question: with „Nur auf diesem Gerät“ straight to the price, no account is asked for
 gewaehlt:()=>{KT.frei=false;if(KT.art==='lokal'||!KT.flow)ktShow('abo');else ktNext()},
 lokal:()=>{KT.art='lokal';ktShow('abo')},aendern:()=>{KT.art='alle';if(KT.flow&&!KO.s){KT.seite='wahl';KT.weg=KT.weg.filter(s=>s!=='wahl').concat('wahl');ktNext()}else ktShow('abo',false)},
 'zu-alle':()=>{KT.art='alle';ktShow('abo')},'zu-lokal':()=>{KT.art='lokal';ktShow('abo')},
 zurueck:()=>{const s=KT.weg.pop();if(s){KT.seite='';ktShow(s)}else ktClose()},
 anmelden:()=>ktShow('mail'),abo:()=>ktShow(aboStart()),abmelden:()=>ktShow('ab'),loeschen:()=>ktShow('weg'),fremd:()=>ktShow('fremd'),
 export:()=>expAll(),speicher:()=>{ktClose();ioOpen('status')},preise:()=>{KT.preise=undefined;ktDraw();ktPreise()},
 frei:()=>{const g=KT.o.grund;KT.frei=true;if(KT.flow)ktNext();else if(KT.weg.length&&!g)KTA.zurueck();else KTA.zu()},
 sync:b=>ktBusy(b,async()=>{await koStand();await abSync()}),
 tipp:b=>{$('#kt-mail').value=b.dataset.m;$('#kt-tip').hidden=true;$('#kt-mail').focus()},
 async code(b){const m=$('#kt-mail').value;KT.mail=koMail(m)||m;
  const t=koTipp(m);if(t&&KT.egal!==m){KT.egal=m;const el=$('#kt-tip');el.innerHTML='Meintest du '+ktB('tipp',esc(t),'ghost',`data-m="${esc(t)}"`).replace(esc(t)+'</button>',esc(t)+'?</button>');el.hidden=false;ktErr(koMailOk(koMail(m))?'':'mail');return}
  await ktBusy(b,async()=>{const e=await koCode(m);
   if(e==='netz'&&KT.o.grund==='speichern'){ktErr('Keine Verbindung. Du kannst jetzt trotzdem speichern und dich später anmelden.');if(!$('[data-kt=ohne]'))b.insertAdjacentHTML('afterend',ktB('ohne','Auf diesem Gerät speichern'));return}
   if(e==='oft'&&KT.bis>Date.now()){ktShow('code');return}
   if(e){ktErr(e,e==='mail'?'#kt-mail':null);return}KT.bis=Date.now()+60000;ktShow('code')})},
 ohne:()=>{KT.ohne=true;ktFertig()},
 neu:b=>ktBusy(b,async()=>{const e=await koCode(KT.mail);if(e&&e!=='oft')ktErr(e);else{KT.bis=Date.now()+60000;const c=$('#kt-code');c.value='';ktBoxes();c.focus()}}),
 login:b=>ktBusy(b,async()=>{const e=await koLogin(KT.mail,$('#kt-code').value);if(e){ktErr(e,'#kt-code');return}
  const ab=abLogin();await Promise.race([ab,new Promise(r=>setTimeout(r,4000))]);toast('Angemeldet');
  if(AB.st==='fremd'){ktShow('fremd',false);KT.weg=[];return}ktNachLogin()}),
 'fremd-mit':b=>ktBusy(b,async()=>{await abFremd(true);ktNachLogin()}),
 'fremd-weg':b=>ktBusy(b,async()=>{await abFremd(false);ktNachLogin()}),
 'ab-bleibt':b=>ktBusy(b,async()=>{await koLogout(true);ktClose();toast('Abgemeldet')}),
 'ab-weg':b=>ktBusy(b,async()=>{await koLogout(false);ktClose();toast('Abgemeldet, die Einträge sind von diesem Gerät entfernt')}),
 weg:b=>{if(!$('#kt-sicher').checked){ktErr('Setz zuerst das Häkchen, damit nichts aus Versehen gelöscht wird.');$('#kt-sicher').focus();return}
  return ktBusy(b,async()=>{const e=await koDelete($('#kt-behalten').checked);if(e){ktErr(e);return}ktClose();toast('Dein Konto ist gelöscht')})},
 kauf:b=>{const plan=b.dataset.plan,lok=KT.art==='lokal';KT.wahl=lok?null:plan;if(!lok&&(!KO.s||KO.s.ende)){ktShow('mail');ktErr('Für das Abo brauchst du ein Konto.');return}
  return ktBusy(b,async()=>{const e=await aboKaufen(plan,KT.art);if(e==='zu')return;
   if(e==='offen'){ktErr('Google Play wartet noch auf die Zahlung. Das Abo startet von selbst, sobald sie da ist.');return}
   if(e){ktErr(e==='server'?'Der Kauf hat nicht geklappt. Es wurde nichts freigeschaltet.':e);return}
   toast((lok?plan==='jahr'&&num((ktP('lokal','jahr')||{}).probe):KO.s.abo&&KO.s.abo.probe)?'Probezeit gestartet':'Abo aktiv');if(KT.flow)ktNext();else ktFertig()})},
 holen:b=>ktBusy(b,async()=>{if(await lokPruefen()||aboAktiv()){toast('Abo gefunden');ktFertig();return}if(!KO.s){ktErr(lokGeht()?'Auf diesem Gerät ist kein Abo ohne Konto. Hattest du „Auf allen Geräten“? Dann melde dich zuerst an.':'Melde dich zuerst an.');return}if(!aboDa()){await koStand();if(aboAktiv()){toast('Abo gefunden');ktFertig()}else ktErr('kein_kauf');return}
  const e=await aboHolen();if(e)ktErr(e);else{toast('Abo gefunden');ktFertig()}})
};
// signed in: on with the introduction, the purchase, or what was interrupted
function ktNachLogin(){KT.preise=undefined;   // free days depend on the account
 if(KT.flow){ktNext();if(KT.seite){KT.weg=KT.weg.filter(s=>s==='start'||s==='rund'||s==='wahl');ktDraw();$('#kt-h').focus({preventScroll:true})}}else if(KT.wahl&&!aboAktiv()){KT.wahl=null;KT.weg=[];ktShow('abo',false)}else if(KT.o.weiter)ktFertig();else{KT.weg=[];KT.o={};ktShow('konto',false)}}
if(KONTO){
 const d=document.createElement('dialog');d.id='kto';d.setAttribute('aria-labelledby','kt-h');d.innerHTML='<div class="kt-page"></div>';document.body.append(d);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-kt]');if(b&&!b.disabled)KTA[b.dataset.kt](b)});
 d.addEventListener('change',e=>{if(e.target.name==='kt-art'){KT.art=e.target.value;$$('.kt-wahl').forEach(l=>l.classList.toggle('main',l.contains(e.target)))}});
 if(NATIVE){lokPruefen();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-LO.t>60000)lokPruefen()})}
 d.addEventListener('input',e=>{ktErr('');e.target.removeAttribute('aria-invalid');if(e.target.id==='kt-mail')$('#kt-tip').hidden=true;
  if(e.target.id==='kt-code'&&ktBoxes().length===6)$('[data-kt=login]').click()});
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('#kt-mail,#kt-code')){e.preventDefault();$(e.target.id==='kt-mail'?'[data-kt=code]':'[data-kt=login]').click()}});
 d.addEventListener('close',()=>{clearInterval(KT.tick);KT.seite='';KT.flow=null;KT.wahl=null;const r=KT.zurueck;KT.zurueck=null;if(r&&r.isConnected&&r!==document.body)try{r.focus({preventScroll:true})}catch(e){}});
 let was='';KO.on.add(()=>{ktStatus();const k=AB.st+aboVoll();if(KT.seite==='konto'){const a=document.activeElement&&document.activeElement.dataset.kt;ktDraw();if(a){const b=$(`#kto [data-kt="${a}"]`);b&&b.focus({preventScroll:true})}}
  if(k!==was){was=k;if(view==='system'&&!S.systems.length)renderSystem()}});
 // the privacy note says what this version does
 $('#dsdlg .ds').innerHTML=`<section><h3>Auf deinem Gerät</h3><p>Alles, was du anlegst, liegt zuerst auf diesem Gerät. Ohne Konto bleibt es dort.</p></section><section><h3>Mit Konto und Abo</h3><p>Deine Einträge und deine Ansicht liegen zusätzlich auf unserem Server, damit du sie auf allen Geräten hast. Gespeichert sind dazu deine E-Mail-Adresse und dein Abo. Videodateien werden nie hochgeladen, nur die Zeichnungen und ein kleines Vorschaubild.</p></section><section><h3>Im Austausch</h3><p>Teilst du eine Übung, sehen alle mit einem Konto die Zeichnung, die Texte und den Namen, den du dafür wählst. Deine E-Mail-Adresse sehen sie nicht. Zurücknehmen geht jederzeit, schon übernommene Kopien bleiben.</p></section><section><h3>Keine Werbung, keine Statistik</h3><p>Courtplan wertet nicht aus, was du zeichnest, und verkauft keine Daten.</p></section><section><h3>Im Verein</h3><p>Nimm für Spieler:innen lieber Vornamen, Nummern oder Positionen und schreib keine Gesundheitsangaben in Notizen.</p></section><section>${ktLegal()}</section>`;
}
