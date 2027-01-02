// ---------- live mode
const LV={p:null,i:0,run:false,t0:0,acc:0,beeped:false,iv:0,seg:-1,ac:null,stop:null,wl:null,st:null};
// the clock is drawn like the one in the hall: seven segments per digit, those that are off shimmer through. Every place
// stays in the page (from the right: seconds, colon, minutes, the plus of the overtime), so a change only switches lamps.
// The time as text is there too, for screen readers.
function clockShow(t){
 const e=$('#l-time');if(e.dataset.t===t)return;e.dataset.t=t;
 if(!e.firstChild){const svg=(c,w,d)=>`<svg class="${c}" viewBox="0 0 ${w} 100" preserveAspectRatio="xMaxYMid slice"><g transform="skewX(-6) translate(5)">${d.map(x=>`<path d="${x}"/>`).join('')}</g></svg>`,n=svg('n',60,SEG7);
  e.innerHTML='<span class="sr"></span><div class="cd" aria-hidden="true">'+svg('p',34,['M13 34h8v12h12v8H21v12h-8V54H1v-8h12z'])+n+n+n+svg('c',16,['M2 25h12v12H2z','M2 63h12v12H2z'])+n+n+'</div>'}
 e.firstChild.textContent=t;const cd=e.lastChild,dg=t.replace(/\D/g,'').slice(-5);cd.classList.toggle('long',t.length>5);
 cd.querySelector('.p').classList.toggle('off',t[0]!=='+');
 cd.querySelectorAll('.n').forEach((s,i)=>{const x=dg[dg.length-5+i],on=x===undefined?'':SEG7ON[x];s.classList.toggle('off',!on);
  if(on)s.querySelectorAll('path').forEach((q,j)=>q.classList.toggle('on',on.includes('abcdefg'[j])))});
}
const liveEl=()=>LV.acc+(LV.run?Date.now()-LV.t0:0);
function startLive(){
 const p=planById(curPlan);if(!p||!blocksOf(p).length)return;
 Object.assign(LV,{p:p.id,i:0,run:false,acc:0,beeped:false,st:null});
 $('#live').hidden=false;document.body.classList.add('noscroll');renderLive();clearInterval(LV.iv);LV.iv=setInterval(tickLive,250);$('#l-toggle').focus();
}
function closeLive(){clearInterval(LV.iv);lvStop();lvVidOff();LV.st=null;LV.run=false;$('#live').hidden=true;document.body.classList.remove('noscroll');try{LV.wl&&LV.wl.release()}catch(e){}LV.wl=null;const b=$('#p-live');if(b)b.focus()}
function tickLive(){
 const p=planById(LV.p);if(!p){closeLive();return}const b=blocksOf(p)[LV.i];if(!b)return;
 const sg=subSegs(b),el=liveEl(),tot=sg.length?subsSum(sg)*1000:num(b.minutes)*60000,rem=tot-el;
 // with sub-timers the big clock and the bar show the running part, the line below what is left of the block
 let i=0,from=0;while(i<sg.length-1&&el>=from+sg[i].sec*1000){from+=sg[i].sec*1000;i++}
 const ptot=sg.length?sg[i].sec*1000:tot,prem=from+ptot-el,secs=prem>=0?Math.ceil(prem/1000):Math.floor(-prem/1000);
 clockShow((prem<0?'+':'')+mmss(secs));
 if(sg.length){
  $('#l-rem').textContent=rem>=0?`Block noch ${mmss(Math.ceil(rem/1000))}`:'Block ist vorbei';
  if(i!==LV.seg){if(LV.run&&LV.seg>=0&&i>LV.seg)beep(1);const was=LV.seg;LV.seg=i;
   $('#l-sub').textContent=sg[i].title;if(was>=0)for(const x of ['#l-sub','#l-time'])mo($(x),[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],360);
   $$('#l-subs button').forEach((x,j)=>{x.className=j<i?'done':j===i?'cur':'';if(j===i)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current')});
   const c=$('#l-subs .cur');if(c)c.scrollIntoView({block:'nearest'})}
 }
 $('#live').classList.toggle('over',rem<0);
 $('#l-prog').style.width=Math.min(100,ptot?(el-from)/ptot*100:100).toFixed(1)+'%';
 if(rem<=0&&LV.run&&!LV.beeped){LV.beeped=true;beep()}
}
function renderLive(){
 const p=planById(LV.p);if(!p){closeLive();return}const bl=blocksOf(p),b=bl[LV.i],nx=bl[LV.i+1],it=b.itemId?findItem(b.itemId):null;
 const st0=toMin(p.start)+bl.slice(0,LV.i).reduce((a,x)=>a+num(x.minutes),0);
 $('#l-plan').textContent=`${p.title||'Training'} · Block ${LV.i+1} von ${bl.length} · geplant ab ${hm(st0)} Uhr`;
 $('#l-title').textContent=b.title||'Block';$('#l-note').innerHTML=b.itemId?esc(b.note||''):linesHTML(noteLines(b),false);
 $('#l-rules').innerHTML=normRules(b.rules).map(r=>`<li>${rlIcon(r.cat,20)}<span><b>${esc(r.title)}</b>${r.text?`<small>${esc(r.text)}</small>`:''}</span></li>`).join('');$('#l-rules').hidden=!normRules(b.rules).length;
 $('#l-next').textContent=nx?`Danach: ${nx.title} · ${num(nx.minutes)} Min`:'Letzter Block';
 setPP($('#l-toggle'),LV.run,LV.run?'Pause':'Start');
 $('#l-prev').disabled=LV.i<1;$('#l-skip').textContent=nx?'Weiter':'Fertig';
 const sg=subSegs(b);LV.seg=-1;$('#l-sub').hidden=$('#l-rem').hidden=$('#l-subs').hidden=!sg.length;
 $('#l-subs').innerHTML=sg.map((s,i)=>`<li><button type="button" data-lseg="${i}"><span>${esc(s.title)}</span><b>${mmss(s.sec)}</b></button></li>`).join('');
 const box=$('#l-diag');box.hidden=!it;
 if(it){if(isVid(it))lvVideo(p,b,it);else lvDiagram(p,b,it);$('#l-pts').innerHTML=ptsArr(it.points).map(x=>`<li>${esc(x)}</li>`).join('')}
 else{lvStop();lvVidOff();LV.st=null}
 $('#l-steps').innerHTML=bl.map((x,i)=>`<i class="${i<LV.i?'done':i===LV.i?'cur':''}" style="flex:${Math.max(1,num(x.minutes))}" title="${esc(x.title)}"></i>`).join('');
 tickLive();
}
// the exercise piece by piece: every action (all lines with the same number) of every step is one piece
function drillPieces(dg){
 const pc=[],F=dg.frames,ids=f=>f.tokens.map(t=>t.id).sort().join();
 F.forEach((f,fi)=>{
  const nx=F[fi+1],tr=transition(f,nx),G=tr.groups;
  G.forEach((g,i)=>pc.push({fi,tr,t0:g.t0,t1:nx&&i===G.length-1?tr.end:g.t1,ids:g.ids}));
  if(!G.length&&nx)pc.push({fi,tr,t0:0,t1:tr.end,ids:[]});
  // a last step without actions is where the one before ends; it is a piece of its own only if it shows or says something new
  if(!G.length&&!nx&&fi&&(f.lines.length||stepNote(f)||ids(f)!==ids(F[fi-1])))pc.push({fi,tr,t0:0,t1:0,ids:[]});
 });
 return pc;
}
// st.k = how many pieces have been shown (0: the start with all lines). Start, pause and ticks draw the timer view again:
// as long as it is the same block and drawing, the piece on show stays
function lvDiagram(p,b,it){
 lvVidOff();
 const key=[p.id,b.id,it.id,it.updated||0].join('|');if(LV.st&&LV.st.key===key)return;
 lvStop();const dg=normDiagram(it.diagram),pc=drillPieces(dg);
 LV.st={key,dg,pc,k:0,all:false,court:courtMarkup(dg.court)};
 $('#l-svg').setAttribute('viewBox',vb(dg.court));
 $('#l-svg').parentNode.hidden=!dg.frames.some(f=>f.tokens.length||f.lines.length);
 $('#l-dctl').hidden=!pc.length;$('#l-dplay').hidden=pc.length<2;
 lvShow(0);
}
// a video of the library plays in place of the drawing, without sound; start, pause and ticks leave it alone
function lvVideo(p,b,it){
 const key=[p.id,b.id,it.id,it.updated||0].join('|');if(LV.vk===key)return;
 lvStop();LV.st=null;LV.vk=key;$('#l-snote').hidden=true;$('#l-svg').parentNode.hidden=true;$('#l-dctl').hidden=true;$('#l-vid').hidden=false;vpOn($('#l-vid'),it,true);
}
function lvVidOff(){const h=$('#l-vid');vpOff(h);h.innerHTML='';h.hidden=true;LV.vk=null}
function lvStop(){if(LV.stop){LV.stop();LV.stop=null}if(LV.st)LV.st.all=false}
function lvDraw(k,t){
 const st=LV.st,q=st.pc[k-1],f=st.dg.frames[q?q.fi:0],o={court:st.dg.court};
 if(q){o.pos=q.tr.at(t);o.alpha={};for(const l of f.lines)if(ACT.has(l.k)&&!q.ids.includes(l.id))o.alpha[l.id]=.2}
 $('#l-svg').innerHTML=st.court+layerMarkup(f,o);
}
function lvLabel(){
 const st=LV.st,n=st.pc.length,q=st.pc[st.k-1],pv=$('#l-dprev'),nx=$('#l-dnext'),had=document.activeElement;
 const what=q?[...new Set(st.dg.frames[q.fi].lines.filter(l=>q.ids.includes(l.id)).map(l=>LKN[l.k]))].join(' + ')||(q.t1?'Neue Aufstellung':'Endstellung'):'Ausgangsstellung',note=stepNote(st.dg.frames[q?q.fi:0]),sn=$('#l-snote');
 sn.hidden=!note;if(sn.textContent!==note)sn.textContent=note;
 $('#l-dn').textContent=st.k?`Aktion ${st.k} von ${n}`:n===1?'1 Aktion':n+' Aktionen';$('#l-dwhat').textContent=what;
 pv.disabled=st.k<1;nx.disabled=st.k>=n;$('#l-dagain').disabled=st.k<1;
 // a button that has just been switched off hands the focus on, so the arrow keys keep working
 if(had===pv&&pv.disabled)nx.focus();else if(had===nx&&nx.disabled)pv.focus();
 setPP($('#l-dplay'),st.all,st.all?'Stopp':'Ablauf abspielen');
}
function lvShow(k){const st=LV.st;st.k=k;lvDraw(k,k?st.pc[k-1].t1:0);lvLabel()}
// piece k moves; all: then the ones after it too
function lvRun(k,all){
 lvStop();const st=LV.st,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;let t0=null,raf=0;
 st.k=k;st.all=all;lvLabel();lvDraw(k,rm?st.pc[k-1].t1:st.pc[k-1].t0);
 const step=ts=>{
  if(t0==null)t0=ts;const q=st.pc[st.k-1],el=(ts-t0)*(HUDV.speed||1),len=rm?0:q.t1-q.t0;
  if(!rm)lvDraw(st.k,q.t0+Math.min(el,len+(st.all&&st.k<st.pc.length&&q.t1===q.tr.end?TURN:0)));
  if(el>=len&&(!st.all||st.k>=st.pc.length)){LV.stop=null;st.all=false;lvShow(st.k);return}
  if(el>=len+(rm?1100:450)){st.k++;t0=ts;lvLabel();const n=st.pc[st.k-1];lvDraw(st.k,rm?n.t1:n.t0)}
  raf=requestAnimationFrame(step);
 };
 raf=requestAnimationFrame(step);LV.stop=()=>cancelAnimationFrame(raf);
}
function lvStep(d){const st=LV.st;if(!st)return;const k=st.k+d;if(k<0||k>st.pc.length)return;if(d>0)lvRun(k,false);else{lvStop();lvShow(k)}}
function liveGo(d){const p=planById(LV.p);if(!p)return;const n=blocksOf(p).length,i=LV.i+d;if(i<0)return;if(i>=n){closeLive();toast('Training beendet. Gute Arbeit!');return}LV.i=i;LV.acc=0;LV.t0=Date.now();LV.beeped=false;renderLive();for(const x of ['#l-title','#l-time'])mo($(x),[{opacity:0,transform:`translateX(${d>0?28:-28}px)`},{opacity:1,transform:'none'}],320)}
function liveToggle(){
 if(LV.run){LV.acc+=Date.now()-LV.t0;LV.run=false}
 else{LV.t0=Date.now();LV.run=true;try{LV.ac=LV.ac||new (window.AudioContext||window.webkitAudioContext)();LV.ac.resume&&LV.ac.resume()}catch(e){}
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{LV.wl=w},()=>{})}catch(e){}}
 renderLive();
}
// n tones: one when a sub-timer changes, three at the end of the block
function beep(n=3){try{const ac=LV.ac;if(!ac)return;const t=ac.currentTime;[0,.35,.7].slice(0,n).forEach(d=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.3,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.25);o.connect(g);g.connect(ac.destination);o.start(t+d);o.stop(t+d+.3)})}catch(e){}}
$('#l-note').addEventListener('click',e=>{const k=e.target.closest('.ck');if(!k)return;
 const p=planById(LV.p),b=p&&blocksOf(p)[LV.i];if(!b||b.itemId)return;const L=noteData(b),l=L[+k.dataset.ck];if(!l||l.k!=='cl')return;
 if(l.d)delete l.d;else l.d=true;touchPlan(p);$('#l-note').innerHTML=linesHTML(L,false)});
// a tap on a sub-timer jumps to its start
$('#l-subs').addEventListener('click',e=>{const x=e.target.closest('[data-lseg]');if(!x)return;
 const p=planById(LV.p),b=p&&blocksOf(p)[LV.i];if(!b)return;
 LV.acc=subsSum(subSegs(b).slice(0,+x.dataset.lseg))*1000;LV.t0=Date.now();LV.beeped=false;LV.seg=-1;tickLive()});
$('#l-toggle').addEventListener('click',liveToggle);
$('#l-skip').addEventListener('click',()=>liveGo(1));
$('#l-prev').addEventListener('click',()=>liveGo(-1));
$('#l-close').addEventListener('click',closeLive);
$('#l-dprev').addEventListener('click',()=>lvStep(-1));
$('#l-dnext').addEventListener('click',()=>lvStep(1));
$('#l-dagain').addEventListener('click',()=>{const st=LV.st;if(st&&st.k)lvRun(st.k,false)});
$('#l-dplay').addEventListener('click',()=>{const st=LV.st;if(!st)return;
 if(LV.stop&&st.all){lvStop();lvShow(st.k);return}
 lvStop();lvRun(st.k>=st.pc.length?1:st.k+1,true)});

// ---------- wiring
$('#tools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b){setTool(b.dataset.tool);if(b.dataset.tool!=='sel'){selId=null;drawLayer();renderSel()}}});
$$('[data-court]').forEach(b=>b.addEventListener('click',()=>setCourt(b.dataset.court)));
$('#b-undo').addEventListener('click',doUndo);$('#b-redo').addEventListener('click',doRedo);
$('#b-clear').addEventListener('click',()=>{if(!fr().lines.length){toast('In diesem Schritt gibt es keine Linien');return}mutate(()=>{fr().lines=[];selId=null});toast('Linien gelöscht',{label:'Rückgängig',fn:doUndo})});
$('#fstrip').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='f-add'){stopAnim();mutate(()=>{B.frames.splice(B.cur+1,0,nextFrame(fr()));B.cur++;selId=null});mo($('.fth[aria-current=true]'),[{opacity:0,transform:'translate(-10px,8px) scale(.7)'},{opacity:1,transform:'none'}],320,EASE_BACK);const a=$('#f-add');a&&a.scrollIntoView({block:'nearest',inline:'nearest'});return}if(b.dataset.fi!=null)gotoFrame(+b.dataset.fi)});
$('#f-prev').addEventListener('click',()=>gotoFrame(B.cur-1));$('#f-next').addEventListener('click',()=>gotoFrame(B.cur+1));
$('#f-more').addEventListener('click',e=>{const b=e.currentTarget;if(tmA===b)tmClose(true);else{stopAnim();stepMenu(b)}});
$('#f-play').addEventListener('click',playBoard);
$('#f-del').addEventListener('click',delStep);
function delStep(){if(B.frames.length<2)return;stopAnim();mutate(()=>{B.frames.splice(B.cur,1);B.cur=Math.max(0,B.cur-1);selId=null});toast('Schritt gelöscht',{label:'Rückgängig',fn:doUndo})}
$('#savedlg').addEventListener('input',e=>{const k=FMAP[e.target.id];if(k){B.meta[k]=k==='minutes'?num(e.target.value,10):e.target.value;if(k==='kind'){fillCats();if(!catsFor(B.meta.kind).includes(B.meta.cat))B.meta.cat=catsFor(B.meta.kind)[0];$('#f-cat').value=B.meta.cat}saveDraft()}});
$('#f-save').addEventListener('click',()=>{if(saveItem(false))closeSave(true)});$('#f-copy').addEventListener('click',()=>{if(saveItem(true))closeSave(true)});$('#f-new').addEventListener('click',()=>{closeSave(true);newBoard()});
$('#b-save').addEventListener('click',openSave);$('#save-x').addEventListener('click',()=>closeSave(true));
$('#savedlg').addEventListener('cancel',e=>{e.preventDefault();closeSave(true)});$('#savedlg').addEventListener('click',e=>{if(e.target===e.currentTarget)closeSave(true)});
$('#pre-o').insertAdjacentHTML('beforeend',Object.keys(OFF).map(k=>`<option>${k}</option>`).join(''));
$('#pre-d').insertAdjacentHTML('beforeend',Object.keys(DEF).map(k=>`<option>${k}</option>`).join(''));
$('#pre-o').addEventListener('change',e=>{applyOff(e.target.value);e.target.value=''});
$('#pre-d').addEventListener('change',e=>{applyDef(e.target.value);e.target.value=''});
$('#guides').insertAdjacentHTML('beforeend',GUIDES.map(([id,n])=>`<label class="chk"><input type="checkbox" data-g="${id}"> ${n}</label>`).join(''));
$('#guides').addEventListener('change',e=>{const id=e.target.dataset.g;if(!id)return;const on=e.target.checked;stopAnim();
 mutate(()=>{const f=fr(),g=guidesOf(f).filter(x=>x!==id);if(on)g.push(id);setGuides(f,g)});
 if(id==='bk'&&on&&!fr().tokens.some(t=>t.t==='b'))toast('Die Ball-Korb-Linie erscheint, sobald ein Ball auf dem Feld liegt')});
{const n=$('#f-note');n.addEventListener('focus',()=>{stopAnim();noteAt=null});n.addEventListener('input',()=>stepNoteInput(n.value));n.addEventListener('blur',()=>{noteAt=null})}
$('#g-all').addEventListener('click',()=>{const g=guidesOf(fr());stopAnim();mutate(()=>{for(const f of B.frames)setGuides(f,g)});
 toast(g.length?'Hilfslinien in allen Schritten wie hier':'Hilfslinien in allen Schritten aus',{label:'Rückgängig',fn:doUndo})});
fillCats();
$('#f-level').innerHTML=LEVELS.map(c=>`<option>${c}</option>`).join('');
{const sb=$('#selbody');let before=null;
 sb.addEventListener('focusin',e=>{if(e.target.id==='s-label'||e.target.id==='s-sec')before=snap()});
 sb.addEventListener('input',e=>{if(e.target.id==='s-label'){const t=fr().tokens.find(x=>x.id===selId);if(t){t.n=e.target.value.slice(0,3);drawLayer()}}
  if(e.target.id==='s-sec'){const t=fr().tokens.find(x=>x.id===selId),d=e.target.value.replace(/\D/g,'');if(t&&t.t==='s'&&d){t.n=clockSec(d);drawLayer();$$('[data-sec]',sb).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sec===t.n))}}});
 sb.addEventListener('change',e=>{
  if(e.target.id==='s-label'){if(before)pushUndo(before);before=snap();renderFrames();saveDraft()}
  const l=fr().lines.find(x=>x.id===selId),t=fr().tokens.find(x=>x.id===selId),v=e.target.value;
  if(e.target.id==='s-sec'&&t){e.target.value=clockSec(t.n);if(before&&before!==snap())pushUndo(before);before=snap();renderFrames();saveDraft()}
  if(e.target.id==='s-kind'&&l&&LKN[v])setKind(l,v);
  if(e.target.id==='s-order'&&l)mutate(()=>{l.order=Math.max(1,Math.round(num(v,1)))});
  if(e.target.id==='s-col'&&l)mutate(()=>{l.c=v});
  if(e.target.id==='s-ball'&&t)setBall(t,e.target.checked)});
 sb.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const l=fr().lines.find(x=>x.id===selId);
  if(b.id==='s-back'||b.id==='s-front'){const o=l||fr().tokens.find(x=>x.id===selId);if(o)setLayer(o,b.id==='s-front'?'f':'b');return}
  if(b.id==='s-steal1'||b.id==='s-steal0'){if(l)setSteal(l,b.id==='s-steal1');return}
  if(b.dataset.pc!=null||b.id==='s-coll-all'){const t=fr().tokens.find(x=>x.id===selId);if(!t)return;
   if(b.id==='s-coll-all'){setCol(t,pCol(t),true);return}
   if(pCol(t)!==b.dataset.pc)setCol(t,b.dataset.pc);const n=$(`[data-pc="${b.dataset.pc}"]`,sb);if(n)n.focus({preventScroll:true});return}
  if(b.dataset.sec){const t=fr().tokens.find(x=>x.id===selId),v=+b.dataset.sec;if(t&&t.n!==v){mutate(()=>{t.n=v});const n=$(`[data-sec="${v}"]`,sb);if(n)n.focus({preventScroll:true})}return}
  if(b.id==='s-face'){const t=fr().tokens.find(x=>x.id===selId);if(t)mutate(()=>{delete t.a});return}
  if(b.id==='s-del')removeSel();else if(!l)return;else if(b.id==='s-rev')reverseLine(l);else if(b.id==='s-straight')setCurve(l,false);else if(b.id==='s-curve')setCurve(l,true)});}
$('#legbody').innerHTML=legendHTML();
// library
fillLibCats();
$('#lf-level').insertAdjacentHTML('beforeend',LEVELS.map(c=>`<option value="${c}">Geeignet für ${c}</option>`).join(''));
$('#lf-q').addEventListener('input',e=>{LF.q=e.target.value;renderLib()});
$('#lf-cat').addEventListener('change',e=>{LF.cat=e.target.value;renderLib()});
$('#lf-level').addEventListener('change',e=>{LF.level=e.target.value;renderLib()});
$('#lf-kind').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;libKind(b.dataset.k);renderLib()});
$('#lib-grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.open)openItem(b.dataset.open);else if(b.id==='lf-vid')openVForm();else if(b.id==='lf-rule')openRuleForm(null);else if(b.id==='lf-board'){location.hash='tafel'}else if(b.id==='lf-reset'){Object.assign(LF,{q:'',kind:'all',cat:'',level:''});$('#lf-q').value='';$('#lf-cat').value='';$('#lf-level').value='';$$('#lf-kind [data-k]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k==='all'));fillLibCats();renderLib()}});
$('#lib-new').addEventListener('click',()=>{location.hash='tafel';newBoard()});
$('#lib-vid').addEventListener('click',()=>openVForm());
$('#lib-rule').addEventListener('click',()=>openRuleForm(null));
$('#lib-exp').addEventListener('click',expAll);$('#lib-imp').addEventListener('click',impPick);
// training
const PF={'p-title':'title','p-date':'date','p-start':'start','p-target':'target','p-team':'team','p-focus':'focus','p-notes':'notes'};
$('#tr').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.plan){curPlan=b.dataset.plan;ls.set('courtplan.curPlan',curPlan);renderPlanList();renderEditor();return}
 const A={'p-share':sharePlan,'p-new':()=>newPlan(),'p-new2':()=>newPlan(),'p-tpl':fromTemplate,'p-tpl2':fromTemplate,'p-addlib':openPicker,'p-copytxt':copyPlan,'p-dup':dupPlan,'p-del':delPlan,'p-live':startLive};
 if(A[b.id]){A[b.id]();return}
 if(b.dataset.quick!=null){addBlock(QUICK[+b.dataset.quick]);return}
 if(b.dataset.view){openItem(b.dataset.view);return}
 const li=b.closest('.blk');if(li&&b.dataset.sact){const r=b.closest('[data-si]');subAct(li.dataset.b,b.dataset.sact,r?+r.dataset.si:-1);return}
 if(li&&b.hasAttribute('data-radd')){openRulePick(li.dataset.b);return}
 if(li&&b.dataset.rdel){rlDel(li.dataset.b,+b.dataset.rdel);return}
 if(li&&b.dataset.act)blockAct(li.dataset.b,b.dataset.act);
});
$('#tr').addEventListener('input',e=>{
 const p=planById(curPlan);if(!p)return;const t=e.target,li=t.closest('.blk');
 if(t.dataset.sf){subInput(t,false);return}
 if(li&&t.dataset.f){const b=blocksOf(p).find(x=>x.id===li.dataset.b);if(!b)return;b[t.dataset.f]=t.dataset.f==='minutes'?Math.max(0,Math.min(240,Math.round(num(t.value)))):t.value;if(t.dataset.f==='minutes')subInfo(b)}
 else{const f=PF[t.id];if(!f)return;p[f]=f==='target'?num(t.value,90):t.value;if(f==='start')patchTimes()}
 touchPlan(p);renderSum();patchTimes();renderPlanList();
});
$('#tr').addEventListener('change',e=>{if(e.target.dataset.sf)subInput(e.target,true)});
$('#tr').addEventListener('focusout',()=>{setTimeout(()=>{const ed=$('#p-ed');if(edDirty&&ed&&!ed.contains(document.activeElement)){edDirty=false;renderEditor()}},0)});
// keyboard
document.addEventListener('keydown',e=>{
 if($('#intro').open||(KONTO&&$('#kto').open))return;
 if(PR.solo){prKeyS(e);return}
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key===','){e.preventDefault();$('#hud').hidden?hudOpen():hudClose();return}
 if(!$('#hud').hidden&&$('#hud').contains(e.target))return;
 if(!$('#tmore').hidden&&$('#tmore').contains(e.target))return;
 if(!$('#live').hidden){if(e.key==='Escape')closeLive();else if(e.key===' '&&!/^(BUTTON|VIDEO|A|INPUT)$/.test(e.target.tagName)){e.preventDefault();liveToggle()}else if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&e.target.tagName!=='INPUT'){const d=e.key==='ArrowRight'?1:-1;$('#l-diag').contains(e.target)?lvStep(d):liveGo(d)}return}
 // Ctrl/Cmd+S on the board: the save window (the video area saves in its own panel)
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'&&view==='tafel'&&!dlg.open){e.preventDefault();CV?cvEnd(true):openSave();return}
 if($('#savedlg').open)return;
 if((view!=='tafel'&&view!=='video')||dlg.open)return;
 if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 const k=e.key.toLowerCase();
 if(k==='escape'&&sheetOpen()){e.preventDefault();sideSheet(false);return}
 if(k==='f'&&e.shiftKey&&!(e.ctrlKey||e.metaKey||e.altKey)){hudFocus(!hudFocusOn());return}
 if(view==='video'&&!(e.ctrlKey||e.metaKey||e.altKey)&&vKey(e,k))return;
 if(k==='escape'&&hudFocusOn()){hudFocus(false);return}
 if(view==='video'&&!VS.it)return;
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo();return}
 if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();doRedo();return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if((k==='delete'||k==='backspace')&&selId){e.preventDefault();removeSel();return}
 if(k==='escape'){selId=null;setTool('sel');drawLayer();renderSel();return}
 if(k==='arrowright'&&!/BUTTON/.test(e.target.tagName)&&view==='tafel'){gotoFrame(B.cur+1);return}
 if(k==='arrowleft'&&!/BUTTON/.test(e.target.tagName)&&view==='tafel'){gotoFrame(B.cur-1);return}
 const t=(view==='video'?VTOOLS:TOOLS).find(x=>Array.isArray(x)&&x[2]===k);if(t)setTool(t[0]);
});

// ---------- routing & boot
function route(){
 const h=location.hash.slice(1),prev=view;view=['tafel','bibliothek','training','system','video'].includes(h)?h:'tafel';
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
 const go=glide($('.nav'));$$('.nav a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+view?'page':'false'));go();
 if(view!=='tafel')stopAnim();
 if(CV&&view!=='tafel')cvEnd(true,true);
 if(view!=='system')syBlatt(false);
 if(view==='video')vEnter();else vLeave();
 if(view==='bibliothek')renderLib();else if(view==='training')renderTraining();else if(view==='system')renderSystem();else if(view==='video')vRender(true);else renderBoard(true);
 if(prev!==view)window.scrollTo(0,0);
 hudRoute();
}
// ---------- the installed app (never in Claude): service worker, the update message, the back button, files opened with the app
const inFrame=(()=>{try{return window.top!==window}catch(e){return true}})();
function swInit(){
 if(NATIVE||inFrame||!('serviceWorker' in navigator))return;
 if(!(location.protocol==='https:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)))return;
 navigator.serviceWorker.register('sw.js').then(reg=>{
  const watch=w=>{if(!w)return;const f=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)updShow(w)};w.addEventListener('statechange',f);f()};
  if(reg.waiting&&navigator.serviceWorker.controller)updShow(reg.waiting);
  watch(reg.installing);reg.addEventListener('updatefound',()=>watch(reg.installing));
  // look for a new version when the app comes back to the front, at most every half hour
  let last=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-last>18e5){last=Date.now();reg.update().catch(()=>{})}});
 }).catch(()=>{});
}
// a new version is ready: a message with „Neu laden“; the app never reloads by itself in the middle of work
let updW=null;
function updShow(w){updW=w;$('#upd').hidden=false}
async function updGo(){
 const w=updW;if(!w)return;$('#upd-go').disabled=true;
 // first keep everything: the board draft, a video's drawings, every write that has started
 try{clearTimeout(dT);ls.set('courtplan.board',boardB());if(VX)vSaveNow()}catch(e){}
 await devFlush();
 let done=false;const go=()=>{if(!done){done=true;location.reload()}};
 navigator.serviceWorker.addEventListener('controllerchange',go,{once:true});
 w.postMessage('skip');setTimeout(go,4000);
}
$('#upd-go').addEventListener('click',updGo);
$('#upd-x').addEventListener('click',()=>{$('#upd').hidden=true});
// the back button (Android, browser): opening a window, a sheet, a menu or the settings adds a history entry with the same
// address (state.cpLayer = how many are open); Zurück closes the top one first. Closed on screen, the entry is taken back.
const KTL=KONTO?['#kto']:[],LAY=[],LAYDEF=[...['#dlg','#savedlg','#iodlg','#instdlg','#dsdlg','#intro',...KTL].map(s=>({k:s,open:()=>$(s).open,close:()=>$(s).close()})),
 {k:'sheet',open:()=>sheetOpen(),close:()=>sideSheet(false)},{k:'tmore',open:()=>!$('#tmore').hidden,close:()=>tmClose()},
 {k:'hud',open:()=>!$('#hud').hidden,close:()=>hudClose()},{k:'live',open:()=>!$('#live').hidden,close:()=>closeLive()},{k:'sysheet',open:()=>!$('#sysheet').hidden,close:()=>syBlatt(false)},
 {k:'solo',open:()=>PR.solo,close:()=>prSolo(false)}];
let laySkip=0;
function laySync(){
 for(const d of LAYDEF){const o=d.open(),i=LAY.indexOf(d.k);
  if(o&&i<0){LAY.push(d.k);history.pushState({...(history.state||{}),cpLayer:LAY.length},'')}
  else if(!o&&i>=0){LAY.splice(i,1);setTimeout(()=>{const s=history.state;if(s&&s.cpLayer>LAY.length){laySkip++;history.back()}},0)}}
}
function layInit(){
 if(inFrame)return;
 // the layers step through history in place: the browser must not scroll back to a position it kept for the entry
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 const mo=new MutationObserver(laySync);
 for(const s of ['#dlg','#savedlg','#iodlg','#instdlg','#dsdlg','#intro',...KTL])mo.observe($(s),{attributes:true,attributeFilter:['open']});
 for(const s of ['#side-tafel','#side-video'])mo.observe($(s),{attributes:true,attributeFilter:['data-sheet']});
 for(const s of ['#tmore','#hud','#live','#out','#sysheet'])mo.observe($(s),{attributes:true,attributeFilter:['hidden']});
 addEventListener('popstate',e=>{
  if(laySkip){laySkip--;return}
  const d=(e.state&&e.state.cpLayer)||0;
  while(LAY.length>d){const k=LAY.pop(),def=LAYDEF.find(x=>x.k===k);try{def.close()}catch(x){}}
 });
}
// a .json file opened with the installed app (Chrome and Edge on computers) goes to the import preview
function fileLaunch(){
 if(!('launchQueue' in window))return;
 launchQueue.setConsumer(async p=>{const h=p&&p.files&&p.files[0];if(!h)return;IN.file=true;
  // the introduction gives way; its layer leaves the history before the address changes
  if($('#intro').open){introClose();await new Promise(r=>setTimeout(r,60))}
  try{const f=await h.getFile();location.hash='bibliothek';impFile(f)}catch(e){}});
}
function start(data){
 B=validBoard(data&&data.board)||validBoard(ls.get('courtplan.board',null))||boardStart();
 icons();setTool('sel',true);resetPlayBtn();
 const go=()=>{addEventListener('hashchange',route);route()};
 // the app draws its pages once the device storage is open (a few milliseconds), so no old list flashes up
 if(APP_MODE==='app'){setStatus('device');dev.ready=deviceStore();dev.ready.then(go,go).then(()=>{prInit();swInit();layInit();fileLaunch();vfClean();abStart();splashRun().then(introMaybe)});return}
 setStatus('connecting');go();splashRun();
 try{const H=window.claude&&window.claude.hot;H&&H.snapshot&&H.snapshot(()=>({board:boardB()}))}catch(e){}
 connect();
}
if(OUT)ovStart();
else{const H=window.claude&&window.claude.hot;if(H&&H.ready)H.ready(start);else start((H&&H.data)||{})}
