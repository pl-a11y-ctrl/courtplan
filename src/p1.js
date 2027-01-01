// ---------- presenting: a second window (projector, TV) shows nothing but the court, as large as it can be, and the note of the
// step; this window stays the board with everything to edit it. The second window is the same page opened with ?ausgabe=<id>:
// src/early.js marks it (data-out), OUT in a1.js keeps it from ever writing to the storage both windows share, and instead of
// the app only ovStart runs. The two talk over a BroadcastChannel, so nothing leaves the device. What goes over is data (court,
// step, note, positions while playing), never markup; the output checks it like stored data and draws it itself.
const PR={id:'',on:false,win:null,ch:null,notes:true,hold:false,fs:true,solo:false,pos:null,alpha:null,last:null,lastP:null,raf:0,watch:0,bye:0},PR_KEY='courtplan.ausgabe';
// a second window needs a computer: phones and tablets have no other screen to put it on, they show the court themselves
const prTwo=()=>!(/iPhone|iPad|iPod|Android/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1))&&'BroadcastChannel' in window;
// ---------- this window: what it sends
function prState(){
 const b=boardB(),f=b.frames[b.cur]||{},d=b===B&&draft&&draft.pts.length>1?draft:null,pp=d&&previewPts(d);
 return {v:1,t:'s',court:b.court,cur:b.cur,f,d:d&&{k:d.k,c:d.c,from:d.from,pts:pp,curved:pp.length>2},play:playing,notes:PR.notes,
  // while it plays the room for the notes stays the same, so all of them go along
  all:playing?b.frames.map(stepNote):[stepNote(f)],hud:{v:1,theme:HUD.theme,contrast:HUD.contrast,board:HUD.board}};
}
function prOut(m){if(PR.solo)ovMsg(m);if(PR.ch&&PR.on)try{PR.ch.postMessage(m)}catch(e){}}
// called with everything the board draws; at most one message a frame
function prSend(pos,alpha){
 if(!PR.on&&!PR.solo)return;PR.pos=pos||null;PR.alpha=alpha||null;
 if(document.hidden){cancelAnimationFrame(PR.raf);prPost()}else if(!PR.raf)PR.raf=requestAnimationFrame(prPost);
}
function prPost(){
 PR.raf=0;if(VX||CV||PR.hold||!(PR.on||PR.solo))return;
 // positions follow the step they belong to
 if(!PR.pos||!PR.last||!PR.last.play||PR.last.cur!==B.cur){PR.last=clone(prState());PR.lastP=null;prOut(PR.last)}
 if(PR.pos){PR.lastP={v:1,t:'p',cur:B.cur,pos:PR.pos,alpha:PR.alpha||{}};prOut(PR.lastP)}
}
// the picture as the output last had it (it was reloaded, or the board shows something else by now)
function prAgain(){if(!PR.last)PR.last=clone(prState());prOut(PR.last);if(PR.lastP)prOut(PR.lastP)}
function prUI(){
 const b=$('#pr-open');b.hidden=APP_MODE!=='app'||view!=='tafel';b.setAttribute('aria-pressed',PR.on);
 $('#prbar').hidden=!PR.on;$('#pr-notes').setAttribute('aria-pressed',PR.notes);$('#pr-hold').setAttribute('aria-pressed',PR.hold);$('#pr-full').hidden=PR.fs;
 hudFit();
}
function prKeep(){try{if(PR.on)sessionStorage.setItem(PR_KEY,JSON.stringify({id:PR.id,notes:PR.notes}));else sessionStorage.removeItem(PR_KEY)}catch(e){}}
// ---------- this window: opening, watching, ending
function prListen(){
 if(PR.ch)PR.ch.close();PR.ch=new BroadcastChannel('courtplan-ausgabe-'+PR.id);
 PR.ch.onmessage=e=>{const m=e.data;if(!m||typeof m!=='object'||m.v!==1)return;
  if(m.t==='hi'){clearTimeout(PR.bye);PR.fs=m.fs===true;const fresh=!PR.on;PR.on=true;if(fresh)prKeep();prAgain();prUI()}
  else if(m.t==='fs'&&PR.on){PR.fs=m.fs===true;prUI()}
  // closed or only reloaded: a reloaded output says hello again at once
  else if(m.t==='bye'&&PR.on){clearTimeout(PR.bye);PR.bye=setTimeout(()=>prEnd(true),PR.win&&PR.win.closed?0:2500)}};
}
async function prOpen(){
 if(PR.on){if(PR.win&&!PR.win.closed)PR.win.focus();else toast('Die Ausgabe läuft schon in ihrem eigenen Fenster');return}
 if(!prTwo()){prSolo(true);return}
 // with a second screen the window opens there in full screen, where the browser can do that (it asks once)
 let feat='popup,width=1280,height=720',scr=null;
 if(window.getScreenDetails&&screen.isExtended){try{const d=await getScreenDetails();scr=d.screens.find(s=>s!==d.currentScreen)||null}catch(e){}
  if(scr)feat=`popup,left=${scr.availLeft},top=${scr.availTop},width=${scr.availWidth},height=${scr.availHeight},fullscreen`;
  // the question took longer than the browser lets a click count
  if(navigator.userActivation&&!navigator.userActivation.isActive){toast('Bereit für den zweiten Bildschirm',{label:'Ausgabe öffnen',fn:prOpen});return}}
 if(!PR.id)PR.id=uid();
 PR.last=PR.lastP=null;PR.hold=false;prListen();
 let w=null;try{w=window.open(location.href.split(/[?#]/)[0]+'?ausgabe='+PR.id,'courtplan-ausgabe-'+PR.id,feat)}catch(e){}
 if(!w){PR.ch.close();PR.ch=null;toast('Der Browser hat das Ausgabefenster blockiert. Erlaube Pop-ups für diese Seite und klicke noch einmal.',{label:'Hier zeigen',fn:()=>prSolo(true)});return}
 PR.win=w;PR.on=true;PR.fs=true;prKeep();prUI();
 clearInterval(PR.watch);PR.watch=setInterval(()=>{if(PR.win&&PR.win.closed)prEnd(true)},1000);
 setTimeout(()=>{if(PR.on&&!PR.fs)toast('Auf den zweiten Bildschirm ziehen und doppelklicken für Vollbild')},1200);
}
function prEnd(gone){
 if(!PR.on)return;clearTimeout(PR.bye);clearInterval(PR.watch);
 try{PR.ch.postMessage({v:1,t:'end'})}catch(e){}
 if(PR.win&&!PR.win.closed)try{PR.win.close()}catch(e){}
 const ch=PR.ch;setTimeout(()=>ch.close(),200);PR.ch=PR.win=null;PR.on=PR.hold=false;PR.last=PR.lastP=null;PR.id='';
 const had=$('#prbar').contains(document.activeElement);prKeep();prUI();if(had&&!$('#pr-open').hidden)$('#pr-open').focus();
 toast(gone?'Das Ausgabefenster ist zu, die Präsentation ist beendet':'Präsentation beendet');
}
// after a reload of this window the output is still there and goes on
function prInit(){
 if(APP_MODE!=='app')return;
 $('#pr-open').addEventListener('click',prOpen);$('#pr-end').addEventListener('click',()=>prEnd());
 $('#pr-notes').addEventListener('click',()=>{PR.notes=!PR.notes;if(PR.last)PR.last.notes=PR.notes;prKeep();prAgain();prUI()});
 $('#pr-hold').addEventListener('click',()=>{PR.hold=!PR.hold;prUI();if(!PR.hold)prSend(PR.pos,PR.alpha);toast(PR.hold?'Standbild: Die Ausgabe zeigt deine Änderungen erst danach':'Die Ausgabe läuft wieder mit')});
 // this click lets the other window go to full screen (Chrome, Edge); elsewhere it takes a double click over there
 $('#pr-full').addEventListener('click',()=>{const say=()=>{if(PR.on&&!PR.fs)toast('Doppelklicke in das Ausgabefenster für Vollbild')};
  try{PR.win.postMessage({v:1,t:'full'},{targetOrigin:location.origin,delegate:'fullscreen'});setTimeout(say,900)}catch(e){say()}});
 let k=null;try{k=JSON.parse(sessionStorage.getItem(PR_KEY)||'null')}catch(e){}
 const nav=performance.getEntriesByType('navigation')[0];
 if(k&&typeof k.id==='string'&&/^\w+$/.test(k.id)&&nav&&nav.type==='reload'&&prTwo()){PR.id=k.id;PR.notes=k.notes!==false;prListen();PR.ch.postMessage({v:1,t:'ask'})}
}
// ---------- without a second window: the same picture in this one. Swiping changes the step, a tap shows the buttons for a moment
let prTap=0;
function prSolo(on){
 if(on===PR.solo)return;const o=$('#out');
 if(on){stopAnim();selId=null;renderSel();drawLayer()}
 PR.solo=on;o.hidden=!on;o.classList.toggle('solo',on);$$('body>header,body>main').forEach(e=>{e.inert=on});
 if(on){
  OV.key=OV.look=OV.court='';OV.s=null;PR.hold=false;PR.last=null;ovWake();o.focus({preventScroll:true});
  const R=document.documentElement;if(R.requestFullscreen)R.requestFullscreen().catch(()=>{});
  prPost();prCtl();toast('Kein zweites Fenster möglich: Feld und Notiz stehen hier. Wischen wechselt den Schritt.');
 }else{stopAnim();if(OV.wl){OV.wl.release().catch(()=>{});OV.wl=null}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});if(!$('#pr-open').hidden)$('#pr-open').focus()}
}
function prCtl(){const c=$('#out-ctl');c.classList.add('on');clearTimeout(prTap);prTap=setTimeout(()=>{if(!c.matches(':focus-within:has(:focus-visible)'))c.classList.remove('on')},3500);
 $('#out-n').textContent=`${B.cur+1} / ${B.frames.length}`;$('#out-prev').disabled=!B.cur;$('#out-next').disabled=B.cur>=B.frames.length-1;$('#out-play').hidden=B.frames.length<2;setPP($('#out-play'),playing);$('#out-play').setAttribute('aria-label',playing?'Stopp':'Abspielen')}
function prKeyS(e){const k=e.key;if(k==='Escape')prSolo(false);else if(k==='ArrowRight'||k==='PageDown')gotoFrame(B.cur+1);else if(k==='ArrowLeft'||k==='PageUp')gotoFrame(B.cur-1);else if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();playBoard()}else return;if(PR.solo)prCtl()}
{const o=$('#out');let x0=null;
 o.addEventListener('pointerdown',e=>{if(PR.solo&&!e.target.closest('button'))x0=[e.clientX,e.clientY]});
 o.addEventListener('pointerup',e=>{if(!x0)return;const dx=e.clientX-x0[0],dy=e.clientY-x0[1];x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)gotoFrame(B.cur+(dx<0?1:-1));prCtl()});
 o.addEventListener('pointercancel',()=>{x0=null});
 for(const [s,fn] of [['#out-prev',()=>gotoFrame(B.cur-1)],['#out-next',()=>gotoFrame(B.cur+1)],['#out-play',playBoard],['#out-end',()=>prSolo(false)]])$(s).addEventListener('click',()=>{fn();if(PR.solo)prCtl()});
 document.addEventListener('fullscreenchange',()=>{if(PR.solo&&!document.fullscreenElement)prSolo(false)});
}
// ---------- the output: what arrives is checked, then drawn
const OV={s:null,p:null,raf:0,key:'',look:'',court:'',cur:-1,was:false,wl:null,ch:null};
const ovTxt=x=>typeof x==='string'?x.slice(0,NOTE_MAX).replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim():'';
function ovMsg(m){
 if(!m||typeof m!=='object'||m.v!==1)return;
 try{
  if(m.t==='s'){
   const f=m.f&&typeof m.f==='object'?m.f:{},d=m.d&&typeof m.d==='object'?m.d:null,n=normDiagram({court:m.court,frames:[{...f,lines:[...(Array.isArray(f.lines)?f.lines:[]),...(d?[{...d,id:'draft',order:1}]:[])]}]}),F=n.frames[0],L=F.lines;
   const all=(Array.isArray(m.all)?m.all:[]).slice(0,500).map(ovTxt).filter(Boolean);
   OV.s={court:n.court,cur:num(m.cur),f:F,d:d&&L.length&&L[L.length-1].id==='draft'?L.pop():null,note:m.notes===false?'':ovTxt(f.note),all:m.notes===false?[]:all,play:m.play===true,hud:m.hud};OV.p=null;
  }else if(m.t==='p'&&OV.s&&m.cur===OV.s.cur&&m.pos&&typeof m.pos==='object'){
   const fin=x=>typeof x==='number'&&isFinite(x),pos={},al={};
   for(const [k,p] of Object.entries(m.pos))if(Array.isArray(p)&&fin(p[0])&&fin(p[1]))pos[k]=p.slice(0,5).map(x=>fin(x)?x:undefined);
   for(const [k,a] of Object.entries(m.alpha||{}))if(fin(a))al[k]=Math.min(1,Math.max(0,a));
   OV.p={pos,al};
  }else return;
 }catch(e){return}
 if(!OV.raf)OV.raf=requestAnimationFrame(ovDraw);
}
function ovDraw(){
 OV.raf=0;const s=OV.s,p=OV.p;if(!s)return;
 // the look of the sending window: light or dark, contrast, court colours, size of the figures
 const lk=OUT?JSON.stringify(s.hud):'';if(lk!==OV.look){OV.look=lk;HUD=hudValid(s.hud);const ds=document.documentElement.dataset;
  if(HUD.theme==='system')delete ds.theme;else ds.theme=HUD.theme;if(HUD.contrast)ds.contrast='high';else delete ds.contrast;
  HUDV.numbers=HUD.board.numbers;document.documentElement.style.setProperty('--tok',HUD.board.tokenScale);cdApply()}
 if(OV.court!==s.court){OV.court=s.court;$('#out-svg').setAttribute('viewBox',vb(s.court));$('#out-c').innerHTML=courtMarkup(s.court)}
 const key=JSON.stringify([s.court,s.note,s.all]);if(key!==OV.key){OV.key=key;ovFit(true)}
 let h=layerMarkup(s.f,{court:s.court,badges:!s.play,pos:p&&p.pos,alpha:p&&p.al});
 if(s.d)h+=lineMarkup(s.d,false,new Map(s.f.tokens.map(t=>[t.id,t])));
 $('#out-l').innerHTML=h;
 // another step comes in softly; while it plays the figures walk there themselves
 if(OV.cur!==s.cur&&!s.play&&!OV.was)mo($('#out-l'),[{opacity:.15},{opacity:1}],260);
 OV.cur=s.cur;OV.was=s.play;
}
// the court takes all the room there is. A note stands beside it, or under it on an upright screen: in the strip the court
// leaves free, which gets wider only if the text would otherwise be too small to read from the back of the hall
function ovFit(soft){
 const s=OV.s,o=$('#out'),el=$('#out-note'),sv=$('#out-svg');if(!s||o.hidden)return;
 const cs=getComputedStyle(o),W=o.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),H=o.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);if(W<50||H<50)return;
 const c=COURT[s.court],r=(c.w+16)/(c.h+16),wide=W>=H,g=Math.round(Math.min(W,H)*.03),T=[...new Set(s.all)],a=soft&&sv.getBoundingClientRect();
 const lo=Math.max(14,Math.min(W,H)*.026),hi=Math.max(lo,Math.min(W,H)*.052);
 o.classList.toggle('up',!wide);el.hidden=!T.length;let cw=W,ch=H;
 if(T.length){
  const all=wide?W:H,free=wide?W-H*r-g:H-W/r-g,ok=(t,f)=>{el.style.fontSize=f+'px';el.textContent=t;return el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1};
  const box=n=>{el.style.width=(wide?n:W)+'px';el.style.height=(wide?H:n)+'px'};
  let n=Math.max(free,all*(wide?.24:.16)),end=Math.max(n,all*.5);box(n);
  while(n<end&&!T.every(t=>ok(t,lo))){n=Math.min(end,n+all*.03);box(n)}
  if(wide)cw=W-n-g;else ch=H-n-g;
  // the largest size at which this text fits. Very many short lines run on in one text; only then, rather than be cut,
  // may it get smaller than the limit
  const t=ok(s.note,lo)?s.note:s.note.replace(/\s*\n\s*/g,' · ');let f=hi;while(s.note&&!ok(t,f)&&f>7)f=f>lo?Math.max(lo,f*.96):f*.96;el.style.fontSize=f+'px';el.textContent=t;
 }else el.textContent='';
 const w=Math.min(cw,ch*r);sv.style.width=w+'px';sv.style.height=w/r+'px';o.style.gap=T.length?g+'px':'0';
 if(a&&a.width){const b=sv.getBoundingClientRect();if(Math.abs(a.width-b.width)>1||Math.abs(a.left-b.left)>1||Math.abs(a.top-b.top)>1)mo(sv,[{transformOrigin:'0 0',transform:`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width})`},{transformOrigin:'0 0',transform:'none'}],320)}
}
function ovWake(){try{if((OUT||PR.solo)&&!document.hidden&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(OUT||PR.solo)OV.wl=w;else w.release()},()=>{})}catch(e){}}
new ResizeObserver(()=>{if(OUT||PR.solo)ovFit()}).observe($('#out'));
document.addEventListener('visibilitychange',ovWake);
// the second window starts here instead of in start()
function ovStart(){
 const o=$('#out'),id=new URLSearchParams(location.search).get('ausgabe')||'';o.hidden=false;document.title='Courtplan Ausgabe';
 const isFs=()=>!!document.fullscreenElement||(innerWidth>=screen.width-1&&innerHeight>=screen.height-1);
 const say=(t,x)=>{if(OV.ch)OV.ch.postMessage({v:1,t,fs:isFs(),...x})};
 const full=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(o.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{})};
 const lost=()=>{if(!OV.s){const e=$('#out-note');e.hidden=false;e.textContent='Keine Verbindung zur Taktiktafel. Öffne die Ausgabe in Courtplan über „Präsentieren“.';e.style.fontSize='24px'}};
 if(/^\w+$/.test(id)&&'BroadcastChannel' in window){
  OV.ch=new BroadcastChannel('courtplan-ausgabe-'+id);
  OV.ch.onmessage=e=>{const m=e.data;if(m&&m.v===1&&m.t==='end'){window.close();return}if(m&&m.v===1&&m.t==='ask'){say('hi');return}ovMsg(m)};
  // only Courtplan itself may ask for full screen
  addEventListener('message',e=>{if(e.origin===location.origin&&e.source===window.opener&&e.data&&e.data.t==='full'&&!document.fullscreenElement)full()});
  addEventListener('pagehide',()=>say('bye'));addEventListener('pageshow',e=>{if(e.persisted)say('hi')});
  say('hi');
 }
 setTimeout(lost,2500);ovWake();
 let fsT=0;new ResizeObserver(()=>{clearTimeout(fsT);fsT=setTimeout(()=>say('fs'),150)}).observe(o);document.addEventListener('fullscreenchange',()=>say('fs'));
 o.addEventListener('dblclick',full);
 let t=0;const idle=()=>{o.classList.remove('idle');clearTimeout(t);t=setTimeout(()=>o.classList.add('idle'),2000)};o.addEventListener('pointermove',idle);idle();
}
