// ---------- HUD: what the workspaces show and how the app looks. A setting of this device (localStorage), synced to
// the account when it can be, never part of plays, plans or videos: shared content looks the way the viewer's own
// HUD says. Everything is applied as attributes and variables on <html> (see the stylesheet); only the toolbars and
// the order of the side sections are rendered again.
var HUDREADY=false;
const HUD_KEY='courtplan.hud';
const HAREA={tafel:{name:'Taktiktafel',tools:TOOLS,bar:'#tools',side:'#side-tafel'},video:{name:'Video',tools:VTOOLS,bar:'#vtools',side:'#side-video'}};
const HSECS={tafel:[['legend','Legende'],['aufstellung','Aufstellung'],['hilfslinien','Hilfslinien'],['notiz','Notizen']],
 video:[['feld','Feld'],['szene','Szene'],['darstellung','Darstellung'],['spielzug','Spielzug und Tafel'],['export','Speichern'],['video','Video']]};
// id, name, light, dark, text on light, text on dark: each pair checked for 4.5:1 text and 3:1 against the surfaces
const FBAR=[['tool','Werkzeug'],['undo','Rückgängig und Wiederholen'],['step','Schritt vor und zurück'],['play','Abspielen']];
const tIds=a=>HAREA[a].tools.map(t=>t==='|'?'|':t[0]);
const tDef=(a,id)=>HAREA[a].tools.find(t=>Array.isArray(t)&&t[0]===id);
function hudDefault(){return {v:1,preset:'standard',base:'standard',theme:'system',density:'normal',font:100,contrast:false,
 tools:{tafel:{order:tIds('tafel'),hidden:[]},video:{order:tIds('video'),hidden:[]},pos:'left',size:48,labels:false,keys:false},
 side:{pos:'right',width:330,tafel:{order:HSECS.tafel.map(s=>s[0]),hidden:[],closed:['legend']},video:{order:HSECS.video.map(s=>s[0]),hidden:[],closed:[]}},
 board:{court:'glas',mine:[],numbers:'auto',tokenScale:1,hint:true},
 lib:{samples:true},
 steps:{strip:'thumbs',speed:1},
 video:{thumbs:true,bars:true,ctl:{rate:true,loop:true,scene:true,zoom:true},tl:'normal',hundredths:true},
 focus:{bar:FBAR.map(f=>f[0])},at:0}}
const PRESETS={
 standard:['Standard','Alltag: alles sichtbar',h=>h],
 minimal:['Minimal','Kernwerkzeuge, kompakt, Abschnitte zu',h=>{h.density='compact';h.tools.size=40;h.board.hint=false;
  h.tools.tafel.hidden=['b','k','c','s','handoff','free'];h.tools.video.hidden=['c','handoff','free','grp'];
  h.side.tafel.closed=['legend','aufstellung'];h.side.video.closed=['darstellung','spielzug','export','video'];return h}],
 praesentation:['Präsentation','Kabine, Beamer: groß, freie Sicht',h=>{h.font=115;h.side.pos='hidden';h.tools.size=40;h.board.numbers='always';h.board.tokenScale=1.2;h.board.hint=false;h.video.bars=false;return h}],
 rand:['Spielfeldrand','Tablet in der Halle: große Knöpfe',h=>{h.density='large';h.font=115;h.contrast=true;h.tools.size=56;h.tools.pos='bottom';h.board.tokenScale=1.2;h.board.hint=false;
  h.tools.tafel.hidden=['k','c','s','handoff','free'];h.tools.video.hidden=['c','handoff','free','zone','grp'];return h}]};
const PSK={standard:'<rect class="p" x="1" y="1" width="62" height="5" rx="1"/><rect class="p" x="1" y="8" width="6" height="31" rx="1"/><rect class="f" x="9" y="8" width="36" height="31" rx="1"/><rect class="p" x="47" y="8" width="16" height="31" rx="1"/><rect class="a" x="2" y="10" width="4" height="4" rx="1"/>',
 minimal:'<rect class="p" x="1" y="1" width="62" height="5" rx="1"/><rect class="p" x="1" y="8" width="5" height="18" rx="1"/><rect class="f" x="8" y="8" width="42" height="31" rx="1"/><rect class="p" x="52" y="8" width="11" height="10" rx="1"/><rect class="p" x="52" y="20" width="11" height="4" rx="1"/><rect class="a" x="2" y="10" width="3" height="3" rx="1"/>',
 praesentation:'<rect class="p" x="1" y="1" width="62" height="5" rx="1"/><rect class="p" x="1" y="8" width="5" height="15" rx="1"/><rect class="f" x="8" y="8" width="55" height="31" rx="1"/><rect class="a" x="2" y="10" width="3" height="3" rx="1"/>',
 rand:'<rect class="p" x="1" y="1" width="62" height="5" rx="1"/><rect class="f" x="1" y="8" width="62" height="22" rx="1"/><rect class="p" x="10" y="32" width="44" height="7" rx="2"/><rect class="a" x="12" y="33.5" width="7" height="4" rx="1"/>'};

// ---------- model: defaults, checks, presets
function hudToolCfg(a,c){
 const def=tIds(a),known=new Set(def.filter(x=>x!=='|'));
 if(!Array.isArray(c.order))return {order:def,hidden:[]};
 const seen=new Set(),ord=[];
 for(const x of c.order){if(x==='|'){if(ord.length&&ord[ord.length-1]!=='|')ord.push('|');continue}if(typeof x==='string'&&known.has(x)&&!seen.has(x)){seen.add(x);ord.push(x)}}
 // a tool the saved list does not know yet (added in a later version) joins its group: after the tool before it
 def.forEach((x,i)=>{if(x==='|'||seen.has(x))return;let crossed=false,j=-1;
  for(let k=i-1;k>=0;k--){const p=def[k];if(p==='|'){crossed=true;continue}if(seen.has(p)){j=ord.indexOf(p);break}}
  if(j>=0&&crossed){if(ord[j+1]==='|')j++;else{ord.splice(j+1,0,'|');j++}}
  ord.splice(j+1,0,x);seen.add(x)});
 while(ord[0]==='|')ord.shift();while(ord[ord.length-1]==='|')ord.pop();
 const hidden=Array.isArray(c.hidden)?[...new Set(c.hidden.filter(x=>known.has(x)&&x!=='sel'))]:[];
 return {order:ord,hidden};
}
function hudSecCfg(a,c){
 const def=HSECS[a].map(s=>s[0]),ok=new Set(def),f=k=>Array.isArray(c[k])?[...new Set(c[k].filter(x=>ok.has(x)))]:null;
 const ord=f('order')||[];
 def.forEach((x,i)=>{if(ord.includes(x))return;const p=def.slice(0,i).reverse().find(y=>ord.includes(y));ord.splice(p?ord.indexOf(p)+1:0,0,x)});
 return {order:ord,hidden:f('hidden')||[],closed:f('closed')||(a==='tafel'?['legend']:[])};
}
function hudValid(r){
 const d=hudDefault();if(!r||typeof r!=='object'||Array.isArray(r)||r.v!==1)return d;
 const o=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},one=(v,l,df)=>l.includes(v)?v:df,bo=(v,df)=>typeof v==='boolean'?v:df,
  nu=(v,l,df)=>(typeof v==='number'||typeof v==='string')&&l.includes(Number(v))?Number(v):df;
 const h=d,t=o(r.tools),s=o(r.side),b=o(r.board),st=o(r.steps),vi=o(r.video),fo=o(r.focus),li=o(r.lib);
 h.theme=one(r.theme,['system','light','dark'],'system');
 h.density=one(r.density,['compact','normal','large'],'normal');h.font=nu(r.font,[90,100,115,130],100);h.contrast=bo(r.contrast,false);
 h.tools.pos=one(t.pos,['left','right','bottom'],'left');h.tools.size=nu(t.size,[40,48,56],48);h.tools.labels=bo(t.labels,false);h.tools.keys=bo(t.keys,false);
 for(const a of ['tafel','video']){h.tools[a]=hudToolCfg(a,o(t[a]));h.side[a]=hudSecCfg(a,o(s[a]))}
 h.side.pos=one(s.pos,['left','right','hidden'],'right');h.side.width=nu(s.width,[280,330,400],330);
 h.board.mine=cdValidMine(b.mine);h.board.court=h.board.mine.some(m=>m.id===b.court)?b.court:'glas';
 h.board.numbers=one(b.numbers,['auto','always','never'],'auto');h.board.tokenScale=nu(b.tokenScale,[.9,1,1.2],1);h.board.hint=bo(b.hint,true);
 h.lib.samples=bo(li.samples,true);
 h.steps.strip=one(st.strip,['thumbs','numbers','hidden'],'thumbs');h.steps.speed=nu(st.speed,[.75,1,1.5],1);
 h.video.thumbs=bo(vi.thumbs,true);h.video.bars=bo(vi.bars,true);h.video.tl=one(vi.tl,['compact','normal'],'normal');h.video.hundredths=bo(vi.hundredths,true);
 const c=o(vi.ctl);for(const k of ['rate','loop','scene','zoom'])h.video.ctl[k]=bo(c[k],true);
 if(Array.isArray(fo.bar))h.focus.bar=FBAR.map(f=>f[0]).filter(k=>fo.bar.includes(k));
 h.preset=one(r.preset,[...Object.keys(PRESETS),'eigen'],'standard');h.base=one(r.base,Object.keys(PRESETS),'standard');h.at=Math.max(0,num(r.at));
 return h;
}
// presets set layout and sizes; colour scheme, court colours, the examples in the library and which sections are open stay as they are
function hudPreset(k,from){const h=PRESETS[k][2](hudDefault());if(from){h.theme=from.theme;h.board.court=from.board.court;h.board.mine=clone(from.board.mine);h.lib=clone(from.lib)}h.preset=h.base=k;return h}
function hudKey(h){const c=clone(h);for(const k of ['at','preset','base','theme','lib'])delete c[k];delete c.board.court;delete c.board.mine;
 for(const a of ['tafel','video']){delete c.side[a].closed;c.side[a].hidden.sort();c.tools[a].hidden.sort()}return JSON.stringify(c)}
function hudMatch(h){const k=hudKey(h);return Object.keys(PRESETS).find(p=>hudKey(hudPreset(p))===k)||null}
let HUD=hudValid(ls.get(HUD_KEY,null));
const gp=(o,k)=>k.split('.').reduce((a,x)=>a==null?a:a[x],o);
const sp=(o,k,v)=>{const p=k.split('.'),l=p.pop();p.reduce((a,x)=>a[x],o)[l]=v};
const hudFocusOn=()=>'focus' in document.documentElement.dataset;

// ---------- apply
function hudApply(o={}){
 const h=HUD,R=document.documentElement,ds=R.dataset,st=(k,v)=>R.style.setProperty(k,String(v)),flag=(k,on,val='')=>{if(on)ds[k]=val;else delete ds[k]};
 flag('theme',h.theme!=='system',h.theme);
 flag('density',h.density!=='normal',h.density);st('--fsc',h.font/100);flag('contrast',h.contrast,'high');
 st('--tool',h.tools.size+'px');ds.tools=h.tools.pos;flag('labels',h.tools.labels);flag('keys',h.tools.keys);
 ds.side=h.side.pos;ds.sideAt='right';st('--side-w',h.side.width+'px');
 // the grid of the two workspaces: wide (side panel beside the stage) and medium (side panel under it)
 // with the tool bar at the bottom it gets its own row under the stage
 const tl=h.tools.pos,sd=h.side.pos,wa=[],wc=[],r1=[],r2=[],mc=[],add=(a,c)=>{wa.push(a);wc.push(c)};
 if(sd==='left')add('side','var(--side-w)');
 if(tl==='left'){add('tools','var(--tool-col)');r1.push('tools');r2.push('.');mc.push('var(--tool-col)')}
 add('stage','minmax(0,1fr)');r1.push('stage');r2.push('side');mc.push('minmax(0,1fr)');
 if(tl==='right'){add('tools','var(--tool-col)');r1.push('tools');r2.push('.');mc.push('var(--tool-col)')}
 if(sd==='right')add('side','var(--side-w)');
 const row=a=>`"${a.join(' ')}"`,wide=tl==='bottom'?row(wa)+' '+row(wa.map(x=>x==='stage'?'tools':x)):row(wa),
  mid=row(r1)+(tl==='bottom'?' "tools"':'')+(sd==='hidden'?'':' '+row(r2));
 st('--ta',wide);st('--tc',wc.join(' '));st('--ta2',mid);st('--tc2',mc.join(' '));
 // phone on its side: the tools always at a side (left, unless set to the right), the side panel under the stage
 const cs=tl==='right'?['stage','tools']:['tools','stage'];
 st('--ta3',row(cs)+(sd==='hidden'?'':' '+row(cs.map(x=>x==='stage'?'side':'.'))));st('--tc3',cs.map(x=>x==='tools'?'var(--tool-col)':'minmax(0,1fr)').join(' '));
 // tablet or small window: the side panel is a sheet, so the grid has the tools and the stage only
 const ta=wa.filter(x=>x!=='side');
 st('--ta4',tl==='bottom'?row(ta)+' '+row(ta.map(x=>x==='stage'?'tools':x)):row(ta));st('--tc4',wc.filter((c,i)=>wa[i]!=='side').join(' '));
 cdApply();st('--tok',h.board.tokenScale);flag('hint',!h.board.hint,'off');
 ds.strip=h.steps.strip;
 flag('vthumbs',!h.video.thumbs,'off');flag('vbars',!h.video.bars,'off');flag('tl',h.video.tl==='compact','compact');flag('hundredths',h.video.hundredths);
 for(const k in h.video.ctl)flag('vctl'+k[0].toUpperCase()+k.slice(1),!h.video.ctl[k],'off');
 const smp=HUDV.samples;
 Object.assign(HUDV,{numbers:h.board.numbers,speed:h.steps.speed,hund:h.video.hundredths,lane:h.video.tl==='compact'?38:48,samples:h.lib.samples});
 if(o.redraw&&smp!==HUDV.samples){if(view==='bibliothek')renderLib();vFillLib()}
 hudBar('tafel');hudBar('video');hudFit();hudSecs(!!o.closed);
 if(o.redraw){if(view==='tafel'&&!VX)drawLayer();else if(view==='video'&&VS.it){vRender(false);vHead()}}
 hudFB();if(o.redraw)prSend();
}
// ---------- layout by space, never by the name of the device: the first rule that fits wins
function layOf(w,h){return h<=500?'phone-l':w<=720?'phone':w<1180?'tab':'pc'}
// the room the notch, the camera hole and the home bar leave (the CSS variables --safe-t|r|b|l, measured by a probe)
function safeIns(){const p=$('#safe-probe');if(!p)return {t:0,r:0,b:0,l:0};const r=p.getBoundingClientRect();return {t:r.top,l:r.left,r:innerWidth-r.right,b:innerHeight-r.bottom}}
// the on-screen keyboard: windows and sheets stay above it (--kb) and no higher than what is left (--vvh)
function hudVV(){const v=window.visualViewport,R=document.documentElement;if(!v)return;const z=v.scale>1.01;
 R.style.setProperty('--vvh',Math.round(z?innerHeight:v.height)+'px');R.style.setProperty('--kb',(z?0:Math.max(0,Math.round(innerHeight-v.height-v.offsetTop)))+'px')}
if(window.visualViewport){visualViewport.addEventListener('resize',hudVV);visualViewport.addEventListener('scroll',hudVV)}
// a field that gets the focus in a window or a sheet scrolls into view once the keyboard is up
document.addEventListener('focusin',e=>{const t=e.target;if(!t.matches||!t.matches('input:not([type=range]):not([type=checkbox]):not([type=radio]),textarea'))return;
 if(t.closest('dialog,.side,.hudp'))setTimeout(()=>{if(document.activeElement===t)t.scrollIntoView({block:'nearest'})},350)});
// a vertical bar that does not fit the window's height goes to two columns instead of scrolling
let hudFitR=0,hudLayO='';
function hudFit(){
 const R=document.documentElement,ds=R.dataset,W=innerWidth,H=innerHeight,lay=layOf(W,H),o=lay+(W>H?'-q':'-h');
 ds.lay=lay;
 // phones and upright tablets: the tool bar is fixed at the bottom, whatever the setting says (the setting stays)
 if(lay==='phone'||(lay==='tab'&&H>W))ds.tbar='fix';else delete ds.tbar;
 // turned or resized into another layout: open menus and names close, the sheet only lives on tablets
 if(hudLayO&&o!==hudLayO){tmClose();tipHide();if(lay!=='tab')sideSheet(false)}
 hudLayO=o;hudVV();
 // a computer with little room: the side panel gets narrower so that the court keeps its size
 R.style.setProperty('--side-w',(lay==='pc'&&W<1300?Math.min(280,HUD.side.width):HUD.side.width)+'px');
 const el=$(HAREA[view==='video'?'video':'tafel'].bar),sb=v=>R.style.setProperty('--tool-sb',v+'px');
 delete ds.toolsTwo;delete ds.toolsSnug;sb(0);hudOverflow(view==='video'?'video':'tafel');boardFit();
 if(!el||!el.getClientRects().length||'tbar' in ds||lay==='phone-l'||HUD.tools.pos==='bottom')return;
 const over=()=>el.scrollHeight>el.clientHeight+1;
 if(!over())return;
 // a little too long: the buttons move together to 44 px first; a second column would take room from the court
 ds.toolsSnug='';if(!over())return;delete ds.toolsSnug;
 if(!HUD.tools.labels){R.dataset.toolsTwo='';
  // a scrollbar left from the one-column layout would leave room for one button a row: let the browser decide afresh
  el.style.overflowY='hidden';void el.offsetHeight;el.style.overflowY=''}
 // still too long: it scrolls, and the column grows by the scrollbar so that no button is cut
 if(over()){const cs=getComputedStyle(el);sb(Math.max(0,el.offsetWidth-el.clientWidth-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth)))}
}
addEventListener('resize',()=>{cancelAnimationFrame(hudFitR);hudFitR=requestAnimationFrame(hudFit)});
// phones and upright tablets: the court gives up height on short screens so that the step controls stay above the tool bar
function boardFit(){
 const R=document.documentElement,b=$('#board');R.style.removeProperty('--board-max');
 if(!('tbar' in R.dataset)||view!=='tafel'||hudFocusOn()||!b.getClientRects().length)return;
 const sr=b.closest('.stage').getBoundingClientRect(),h=b.getBoundingClientRect().height,bar=$('#tools').getBoundingClientRect();
 R.style.setProperty('--board-max',Math.max(220,Math.floor((bar.height?bar.top:innerHeight)-8-(sr.top+scrollY)-(sr.height-h)))+'px');
}
addEventListener('hashchange',()=>requestAnimationFrame(boardFit));
// a bar at the bottom shows what fits in one row, the bar at the side of a phone on its side what fits in one column;
// the rest goes to „⋯ Weitere“. The view settings stay as they are.
// Which tools stay: the ones needed to draw first (HPRIO), shown in the person's order.
const HOVF={tafel:[],video:[]},hudOff=(a,id)=>HUD.tools[a].hidden.includes(id)||HOVF[a].includes(id);
const HPRIO=['sel','move','pass','dribble','o','d','screen','b','shot','handoff','zone','grp','c','k','s','free'];
function hudOverflow(a){
 const el=$(HAREA[a].bar);if(!el)return;
 if(HOVF[a].length){HOVF[a]=[];hudBar(a)}
 if(!el.getClientRects().length)return;
 const cs=getComputedStyle(el),row=cs.flexDirection==='row',col=document.documentElement.dataset.lay==='phone-l'&&!row;
 const over=()=>row?el.scrollWidth>el.clientWidth+1:el.scrollHeight>el.clientHeight+1;
 if(!(row||col)||!over())return;
 el.scrollLeft=0;el.scrollTop=0;const box=el.getBoundingClientRect(),btn=el.querySelector('[data-tool]');if(!btn)return;
 const gap=parseFloat(row?cs.columnGap:cs.rowGap)||0,limit=row?box.left+el.clientLeft+el.clientWidth-parseFloat(cs.paddingRight)-btn.offsetWidth-8-2*gap:box.top+el.clientTop+el.clientHeight-parseFloat(cs.paddingBottom)-btn.offsetHeight-8-2*gap;
 const vis=[...el.querySelectorAll(':scope>[data-tool]')].map(b=>b.dataset.tool),rank=id=>{const i=HPRIO.indexOf(id);return i<0?99:i};
 const byPrio=[...vis].sort((x,y)=>rank(x)-rank(y)||vis.indexOf(x)-vis.indexOf(y));
 let n=[...el.querySelectorAll(':scope>[data-tool]')].filter(b=>{const r=b.getBoundingClientRect();return (row?r.right:r.bottom)<=limit}).length;
 for(;n>=1;n--){const keep=new Set(byPrio.slice(0,n));HOVF[a]=vis.filter(id=>!keep.has(id));hudBar(a);if(!over())break}
}
function hudBar(a){
 const el=$(HAREA[a].bar);if(!el)return;const c=HUD.tools[a];let h='',sep=true;
 for(const id of c.order){if(id==='|'){if(!sep){h+='<hr>';sep=true}continue}
  if(hudOff(a,id))continue;const t=tDef(a,id);if(!t)continue;
  h+=`<button data-tool="${t[0]}" aria-pressed="${tool===t[0]}" aria-keyshortcuts="${t[2].toUpperCase()}">${toolIcon(t[0],24)}<span class="tn">${t[1]}</span><kbd class="tkey" aria-hidden="true">${t[2]}</kbd></button>`;sep=false}
 h=h.replace(/<hr>$/,'');
 if(c.hidden.length||HOVF[a].length)h+=`<hr><button class="more" data-more="${a}" aria-haspopup="menu" aria-expanded="false" aria-label="Weitere Werkzeuge" data-tip="Weitere Werkzeuge">${ic('more',24)}<span class="tn">Weitere</span></button>`;
 el.innerHTML=h;hudTool(tool);
}
// called by setTool: a chosen tool that is not in the bar shows on the "more" button
function hudTool(t){
 if(!HUDREADY)return;
 for(const a of ['tafel','video']){const m=$(HAREA[a].bar+' .more');if(!m)continue;const T=hudOff(a,t)&&tDef(a,t);
  m.classList.toggle('on',!!T);m.innerHTML=(T?toolIcon(t,24):ic('more',24))+`<span class="tn">${T?T[1]:'Weitere'}</span>`;m.dataset.tip=T?`Weitere Werkzeuge, gewählt: ${T[1]}`:'Weitere Werkzeuge'}
 $$('#tmore [data-tool]').forEach(b=>b.setAttribute('aria-checked',b.dataset.tool===t));
 const fb=$('#hudfb [data-fb=tool]');if(fb){const T=tDef(view==='video'?'video':'tafel',t);fb.innerHTML=toolIcon(T?t:'sel',22);fb.title=`Werkzeug: ${T?T[1]:''}`;fb.setAttribute('aria-label',`Werkzeug wählen, gewählt: ${T?T[1]:''}`)}
}
function hudSecs(applyClosed){
 for(const a of ['tafel','video']){
  const side=$(HAREA[a].side);if(!side)continue;const c=HUD.side[a],cur=[...side.children].map(x=>x.dataset.sec).filter(Boolean);
  if(cur.join()!==c.order.join())for(const id of c.order){const el=side.querySelector(`:scope>[data-sec="${id}"]`);if(el)side.appendChild(el)}
  const sb=$('#selbox');if(sb&&sb.parentNode===side&&side.firstElementChild!==sb)side.prepend(sb);
  for(const [id] of HSECS[a]){const el=side.querySelector(`:scope>[data-sec="${id}"]`);if(!el)continue;el.classList.toggle('hud-off',HUD.side[a].hidden.includes(id));if(applyClosed)el.open=!c.closed.includes(id)}
 }
}

// ---------- saving: this device, and the account when connected (newer wins)
let hudRef=null;
function hudSave(){HUD.at=Date.now();ls.set(HUD_KEY,HUD);hudPush()}
function hudPush(){if(!hudRef)return;clearTimeout(hudPush.t);hudPush.t=setTimeout(()=>{try{hudRef.set({hud:clone(HUD),at:HUD.at}).catch(()=>{})}catch(e){}},800)}
function hudConnect(col){
 try{const ref=col.doc('hud');hudRef=ref;
  ref.onSnapshot(s=>{const d=s.exists?s.data():null;
   if(d&&num(d.at)>num(HUD.at)){HUD=hudValid(clone(d.hud||{}));HUD.at=num(d.at);ls.set(HUD_KEY,HUD);hudApply({redraw:true,closed:true});if(!$('#hud').hidden)hudPanel()}
   else if(!s.metadata.fromCache&&num(HUD.at)>num(d&&d.at))hudPush()},()=>{hudRef=null})}
 catch(e){hudRef=null}
}

// ---------- more tools, and the tool picker of the focus bar
let tmA=null;
function tmOpen(btn,a,all){
 const m=$('#tmore'),c=HUD.tools[a],ids=c.order.filter(x=>x!=='|'&&(all||hudOff(a,x)));
 m.innerHTML=`<p>${all?'Werkzeug':'Weitere Werkzeuge'}</p>`+ids.map(id=>{const t=tDef(a,id);return `<button role="menuitemradio" aria-checked="${tool===id}" data-tool="${id}">${toolIcon(id,20)}<span>${t[1]}</span><kbd>${t[2]}</kbd></button>`}).join('');
 tmPlace(btn,all?'Werkzeug':'Weitere Werkzeuge');
}
// what can be done with the shown step: the same menu, at the step bar
function stepMenu(btn){
 const n=B.frames.length,c=B.cur;
 $('#tmore').innerHTML=`<p>Schritt ${c+1}</p>`+[['dup','copy','Duplizieren',false],['left','prev','Nach vorn verschieben',c<1],['right','next','Nach hinten verschieben',c>=n-1],['del','trash','Löschen',n<2]].map(([k,i,t,off])=>`<button role="menuitem" data-step="${k}"${off?' disabled':''}>${ic(i,20)}<span>${t}</span></button>`).join('');
 tmPlace(btn,'Schritt '+(c+1));
}
function tmPlace(btn,label){
 const m=$('#tmore');m.setAttribute('aria-label',label);
 m.hidden=false;const r=btn.getBoundingClientRect(),mw=m.offsetWidth,mh=m.offsetHeight,W=innerWidth,H=innerHeight;let x,y;
 if(r.top>H*.55){x=Math.min(Math.max(8,r.left+r.width/2-mw/2),W-mw-8);y=r.top-mh-8}
 else if(r.right+8+mw<=W){x=r.right+8;y=Math.min(r.top,H-mh-8)}
 else{x=Math.max(8,r.left-mw-8);y=Math.min(r.top,H-mh-8)}
 const S=safeIns();m.style.left=Math.min(Math.max(S.l+8,x),W-S.r-mw-8)+'px';m.style.top=Math.min(Math.max(S.t+8,y),H-S.b-mh-8)+'px';
 if(tmA&&tmA!==btn)tmA.setAttribute('aria-expanded','false');tmA=btn;btn.setAttribute('aria-expanded','true');
 (m.querySelector('[aria-checked=true]')||m.querySelector('button:not(:disabled)')).focus();
}
// ---------- the name of a tool beside its button: after pointing for a moment (mouse), or on a long press (touch)
const TIP_MOUSE=300,TIP_TOUCH=500;let tipT=0,tipC=null;
function tipShow(btn){
 const t=$('#tip');if(!t||!btn||!btn.isConnected)return;
 const n=btn.querySelector('.tn'),k=btn.getAttribute('aria-keyshortcuts');
 t.textContent=(btn.dataset.tip||(n&&n.textContent)||'')+(k?' · '+k:'');t.hidden=false;
 const r=btn.getBoundingClientRect(),bar=btn.closest('.tools'),tw=t.offsetWidth,th=t.offsetHeight,W=innerWidth,H=innerHeight,g=8;let x,y;
 if(bar&&bar.offsetHeight>bar.offsetWidth){x=r.right+g+tw<=W-g?r.right+g:r.left-g-tw;y=r.top+r.height/2-th/2}
 else{x=r.left+r.width/2-tw/2;y=r.top-g-th;if(y<g)y=r.bottom+g}
 const S=safeIns();t.style.left=Math.round(Math.min(Math.max(S.l+g,x),W-S.r-tw-g))+'px';t.style.top=Math.round(Math.min(Math.max(S.t+g,y),H-S.b-th-g))+'px';
}
function tipHide(){clearTimeout(tipT);tipT=0;tipC=null;const t=$('#tip');if(t)t.hidden=true}
{const tb=e=>e.target&&e.target.closest?e.target.closest('.tools button,button[data-tip]'):null,later=(b,ms)=>{tipHide();tipC=b;tipT=setTimeout(()=>tipShow(b),ms)};
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=tb(e);if(b&&b!==tipC)later(b,TIP_MOUSE);else if(!b&&tipC)tipHide()});
 document.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const b=tb(e);if(b&&!b.contains(e.relatedTarget))tipHide()});
 document.addEventListener('pointerdown',e=>{const b=tb(e);if((e.pointerType==='touch'||e.pointerType==='pen')&&b)later(b,TIP_TOUCH);else tipHide()},true);
 for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{if(e.pointerType==='touch'||e.pointerType==='pen')tipHide()},true);
 for(const ev of ['click','scroll','keydown','wheel'])document.addEventListener(ev,()=>{if(tipC||!$('#tip').hidden)tipHide()},true);
 document.addEventListener('focusin',e=>{const b=tb(e);if(b&&b.matches(':focus-visible')){tipHide();tipC=b;tipShow(b)}});
 document.addEventListener('focusout',e=>{if(tb(e)&&tb(e)===tipC)tipHide()});
}
function tmClose(back){const m=$('#tmore');if(m.hidden)return;m.hidden=true;if(tmA){tmA.setAttribute('aria-expanded','false');if(back)tmA.focus()}tmA=null}
function hudPick(id){setTool(id);if(id!=='sel'){selId=null;if(view==='video')vDraw();else drawLayer();renderSel()}}

// ---------- focus mode: only the court or the video, and a small floating bar
function hudFocus(on,quiet){
 const ds=document.documentElement.dataset;if(on&&!(view==='tafel'||(view==='video'&&VS.it)))on=false;
 if(on===hudFocusOn())return;
 if(on)ds.focus='';else delete ds.focus;
 $('#hud-focus').setAttribute('aria-pressed',on);tmClose();hudFB();
 const sw=$('#hud [data-k="_focus"]');if(sw)sw.checked=on;
 dispatchEvent(new Event('resize'));
 if(!quiet)toast(on?'Fokus-Modus: Esc oder Umschalt+F beendet ihn':'Fokus-Modus beendet');
}
function hudFB(){
 const el=$('#hudfb');if(!el)return;if(!hudFocusOn()){el.innerHTML='';return}
 const v=view==='video',bar=HUD.focus.bar,p=[],b=(k,i,l,x='')=>`<button class="btn icon ghost" data-fb="${k}" aria-label="${l}" title="${l}"${x}>${ic(i,22)}</button>`;
 if(bar.includes('tool'))p.push(b('tool','sel','Werkzeug wählen',' aria-haspopup="menu" aria-expanded="false"'));
 if(bar.includes('undo'))p.push(b('undo','undo','Rückgängig')+b('redo','redo','Wiederholen'));
 if(bar.includes('step'))p.push(v?b('back','prev','Ein Bild zurück')+b('fwd','next','Ein Bild vor'):b('prev','prev','Vorheriger Schritt')+'<span class="fbc" id="fb-count"></span>'+b('next','next','Nächster Schritt'));
 if(bar.includes('play'))p.push('<button class="btn pri" data-fb="play"></button>');
 p.push(`<button class="btn" data-fb="exit">${ic('x',18)}Fokus beenden</button>`);
 el.innerHTML=p.join('<span class="fsep" aria-hidden="true"></span>');hudFBSync();hudTool(tool);
}
function hudFBSync(){
 if(!hudFocusOn())return;const v=view==='video';
 const c=$('#fb-count');if(c)c.textContent=$('#f-count').textContent.replace('Schritt ','').replace(' von ',' / ');
 const p=$('#hudfb [data-fb=play]');if(p){const s=$(v?'#vp-play':'#f-play');p.innerHTML=s.innerHTML;p.className=v?'btn icon pri':'btn pri';const l=s.getAttribute('aria-label');if(l)p.setAttribute('aria-label',l);else p.removeAttribute('aria-label')}
 for(const [k,src] of [['undo',v?'#v-undo':'#b-undo'],['redo',v?'#v-redo':'#b-redo']]){const x=$(`#hudfb [data-fb=${k}]`);if(x)x.disabled=$(src).disabled}
}

// ---------- the panel
let hTab='tafel';
const hR=(k,label,opts)=>{const v=String(gp(HUD,k)),id='hl-'+k.replace(/\W/g,'-');return `<div class="hfield" role="radiogroup" aria-labelledby="${id}"><span class="hl" id="${id}">${label}</span><div class="hseg">${opts.map(([val,t])=>`<label><input type="radio" name="h-${k}" data-k="${k}" value="${val}"${v===String(val)?' checked':''}><span>${t}</span></label>`).join('')}</div></div>`};
const hS=(k,label,on)=>`<label class="hsw"><span>${label}</span><input type="checkbox" role="switch" data-k="${k}"${(on===undefined?gp(HUD,k):on)?' checked':''}></label>`;
const hTabs=()=>`<div class="htabs" role="tablist" aria-label="Bereich">${['tafel','video'].map(a=>`<button role="tab" data-tab="${a}" aria-selected="${hTab===a}" tabindex="${hTab===a?0:-1}">${HAREA[a].name}</button>`).join('')}</div>`;
function hudRowBtns(nm,i,n){return `<button class="hb" data-act="up" aria-label="${nm} nach oben" title="Nach oben"${i===0?' disabled':''}>${ic('up',18)}</button><button class="hb" data-act="down" aria-label="${nm} nach unten" title="Nach unten"${i===n-1?' disabled':''}>${ic('down',18)}</button>`}
const hGrip=`<button class="hg" data-act="grip" tabindex="-1" aria-hidden="true" title="Ziehen zum Verschieben">${ic('grip',18)}</button>`;
function hudToolRows(){
 const a=hTab,c=HUD.tools[a],n=c.order.length;
 return c.order.map((id,i)=>{
  if(id==='|')return `<li class="sep" data-i="${i}">${hGrip}<span class="hn">Trennlinie</span><button class="hb" data-act="del" aria-label="Trennlinie an Position ${i+1} entfernen" title="Entfernen">${ic('x',16)}</button>${hudRowBtns('Trennlinie',i,n)}</li>`;
  const t=tDef(a,id),off=c.hidden.includes(id);
  return `<li data-i="${i}" class="${off?'off':''}">${hGrip}<span class="hi">${toolIcon(id,20)}</span><span class="hn">${t[1]}<small>${t[2].toUpperCase()}</small></span>${id==='sel'?'<span class="lock">immer</span>':`<label class="hsw"><span class="sr">${t[1]} in der Leiste zeigen</span><input type="checkbox" role="switch" data-act="vis"${off?'':' checked'}></label>`}${hudRowBtns(t[1],i,n)}</li>`}).join('');
}
function hudSecRows(){
 const a=hTab,c=HUD.side[a],n=c.order.length,N=Object.fromEntries(HSECS[a]);
 return c.order.map((id,i)=>{const nm=N[id],off=c.hidden.includes(id),cl=c.closed.includes(id);
  return `<li data-i="${i}" class="${off?'off':''}">${hGrip}<span class="hn">${nm}</span><button class="hb" data-act="zu" aria-pressed="${cl}" aria-label="${nm} zugeklappt" title="${cl?'Zugeklappt':'Aufgeklappt'}, umschalten">${ic(cl?'next':'chev',16)}</button><label class="hsw"><span class="sr">${nm} zeigen</span><input type="checkbox" role="switch" data-act="vis"${off?'':' checked'}></label>${hudRowBtns(nm,i,n)}</li>`}).join('');
}
function hudList(kind){const ol=$('#hl-'+kind);if(ol)ol.innerHTML=kind==='tools'?hudToolRows():hudSecRows()}
function hudFid(el){if(!el)return null;if(el.name)return `input[name="${CSS.escape(el.name)}"][value="${CSS.escape(el.value)}"]`;
 for(const k of ['hact','tab','k','preset','cd'])if(el.dataset&&el.dataset[k]!=null)return `[data-${k}="${CSS.escape(el.dataset[k])}"]`;return null}
// whether „Weitere Einstellungen“ is unfolded: kept while the panel redraws, not stored
let HMORE=false;
$('#hud').addEventListener('toggle',e=>{if(e.target.id==='hud-more')HMORE=e.target.open},true);
// ---------- „App installieren“ (only the app): with the browser's install event, on iPhone and iPad a short guide;
// gone when the app already runs installed
let instEv=null;
function instStandalone(){try{return NATIVE||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function instIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function instOK(){let fr=true;try{fr=window.top!==window}catch(e){}return APP_MODE==='app'&&!fr&&!instStandalone()&&(!!instEv||instIOS())}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(!$('#hud').hidden)hudPanel()});
addEventListener('appinstalled',()=>{instEv=null;if(!$('#hud').hidden)hudPanel()});
async function appInstall(){
 if(instEv){const e=instEv;instEv=null;try{await e.prompt();await e.userChoice}catch(x){}if(!$('#hud').hidden)hudPanel();return}
 if(instIOS()){const d=$('#instdlg');if(!d.open)d.showModal()}
}
$('#instdlg').addEventListener('click',e=>{if(e.target===e.currentTarget||e.target.closest('[data-close-inst]'))e.currentTarget.close()});

// ---------- the introduction on the very first start (the app only, never in Claude): cards over the app, which is
// already drawn behind them. Shown once: the mark is set as soon as it shows. Someone who used the app before (other keys
// of the app as the page found them, own entries, plans or videos) never sees it and gets the mark. A file the app was
// opened with comes first: the mark becomes '0' and the next start shows it. Without storage it shows once per page.
const INTRO_KEY='courtplan.intro',IN={i:0,cards:[],shown:false,file:false,stop:null,t:0,ret:null,x:null};
// the part of half a court around the basket: 1 passes to 2 while 3 cuts to the basket, then 2 passes to 3
const inLn=(id,k,pts,o)=>({id,k,c:'o',pts,order:1,...o}),INTRO_VB='4 8 142 84';
const INTRO_DG={court:'half',frames:[
 F([O(1,75,83),BL(75,83,'o1'),O(2,18,60),O(3,132,60)],[inLn('i1','pass',[[75,83],[21,62]],{from:'o1',to:'o2'}),inLn('i2','move',[[132,60],[110,44],[88,22]],{from:'o3'})]),
 F([O(1,75,83),BL(18,60,'o2'),O(2,18,60),O(3,88,22)],[inLn('i3','pass',[[18,60],[85,24]],{from:'o2',to:'o3'})])]};
function introGet(k){try{return (k==='s'?sessionStorage:localStorage).getItem(INTRO_KEY)}catch(e){return null}}
function introMark(v){try{localStorage.setItem(INTRO_KEY,v)}catch(e){}try{sessionStorage.setItem(INTRO_KEY,v)}catch(e){}}
function introCards(){
 const c=[
  {h:'Willkommen bei Courtplan',t:'Taktiktafel, Übungsbibliothek und Trainingsplan für Basketball. In einer Minute weißt du, wo alles ist.',art:'logo'},
  {h:'Spielzüge zeichnen',t:'Spieler:innen ziehen, Laufwege und Pässe einzeichnen, in Schritte teilen und abspielen.',art:'board'},
  {h:'Sammeln und planen',t:'Spielzüge und Übungen speichern, zu einem Trainingsplan zusammenstellen und in der Halle im Live-Modus zeigen.',art:'stack'},
  {h:'Deine Daten bleiben hier',t:'Alles wird nur auf diesem Gerät gespeichert. Mit einer Export-Datei bringst du es auf andere Geräte und sicherst es.',art:'shield',ds:true}];
 if(instOK())c.push({h:'Als App installieren',t:'Eigenes Symbol auf dem Startbildschirm, eigenes Fenster, läuft ohne Internet.',art:'download',inst:true});
 return c;
}
function introArt(a){
 if(a==='logo')return '<svg class="in-logo" viewBox="7 7 50 50"><path d="M30.5 8.05A24 24 0 0 0 30.5 55.95V49.44A17.5 17.5 0 0 1 30.5 14.56z" fill="currentColor"/><path d="M30.5 25H26a7 7 0 0 0 0 14H30.5zM33.5 8.05A24 24 0 0 1 47.33 13.54C45.32 18.43 44.24 24.42 44.09 30.5H33.5zM49.64 15.73A24 24 0 0 1 55.95 30.5H46.95C47.09 25.25 47.99 20.07 49.64 15.73zM33.5 55.95A24 24 0 0 0 47.33 50.46C45.32 45.57 44.24 39.58 44.09 33.5H33.5zM49.64 48.27A24 24 0 0 0 55.95 33.5H46.95C47.09 38.75 47.99 43.93 49.64 48.27z" fill="var(--acc)"/></svg>';
 if(a==='board'){const dg=normDiagram(INTRO_DG);return `<svg class="dg sm" viewBox="${INTRO_VB}" preserveAspectRatio="xMidYMid meet">${courtMarkup(dg.court)}${layerMarkup(dg.frames[0])}</svg>`}
 if(a==='stack')return `<div class="in-stack">${['zone','grp','play'].map(n=>`<span>${ic(n,18)}<b></b><b></b></span>`).join('')}</div>`;
 return `<span class="in-ico">${ic(a,44)}</span>`;
}
// at the start, once the device storage is open and the first view is drawn
function introMaybe(){
 if(APP_MODE!=='app'||IN.shown)return;
 const v=introGet('l');if(v==='1'||introGet('s')==='1')return;
 const used=(LS_FOUND||[]).some(k=>k!==INTRO_KEY)||S.items.some(o=>!o.sample)||S.plans.length>0||S.videos.length>0||S.systems.length>0;
 if(used&&v!=='0'){introMark('1');return}
 setTimeout(()=>{
  if(IN.shown)return;
  if(IN.file||document.querySelector('dialog[open]')){introMark('0');return}
  introOpen(false);
 },300);
}
function introOpen(again){
 const d=$('#intro');if(d.open)return;
 IN.cards=introCards();IN.shown=true;IN.ret=document.activeElement;
 if(!again)introMark('1');
 $('#in-cards').innerHTML=IN.cards.map((c,i)=>`<section class="in-card"><div class="in-art" aria-hidden="true">${introArt(c.art)}</div><div class="in-txt"><h2 id="in-h${i}" tabindex="-1">${esc(c.h)}</h2><p>${esc(c.t)}</p>${c.ds?'<button class="btn ghost in-link" id="in-ds">Datenschutz</button>':''}</div></section>`).join('');
 $('.in-dots',d).innerHTML=IN.cards.map(()=>'<i></i>').join('');
 IN.i=-1;d.showModal();introGo(0);
}
function introGo(i){
 const d=$('#intro'),cs=$$('.in-card',d),n=cs.length;i=Math.max(0,Math.min(n-1,i));
 const moved=i!==IN.i;IN.i=i;
 cs.forEach((c,k)=>{c.classList.toggle('on',k===i);c.classList.toggle('past',k<i);c.inert=k!==i});
 d.setAttribute('aria-labelledby','in-h'+i);
 $$('.in-dots i',d).forEach((e,k)=>e.classList.toggle('on',k===i));
 const c=IN.cards[i],last=i===n-1;
 $('#in-skip').hidden=last;$('#in-back').hidden=i===0||!!c.inst;$('#in-later').hidden=!c.inst;
 $('#in-next').textContent=c.inst?'Installieren':last?'Loslegen':'Weiter';
 if(moved){$('#in-live').textContent=`Schritt ${i+1} von ${n}`;introStop();if(c.art==='board')introPlay(cs[i])}
 $('#in-h'+i).focus({preventScroll:true});
}
// the small board plays, rests 1.5 s and starts again; with reduced motion it shows the first step with its lines
function introPlay(card){
 const sv=$('.in-art svg',card),dg=normDiagram(INTRO_DG),court=courtMarkup(dg.court);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){sv.innerHTML=court+layerMarkup(dg.frames[0]);return}
 const run=()=>{IN.stop=animate(dg,0,(i,pos,alpha)=>{sv.innerHTML=court+layerMarkup(dg.frames[i],{pos,alpha})},()=>{IN.stop=null;IN.t=setTimeout(run,1500)})};
 run();
}
function introStop(){if(IN.stop){IN.stop();IN.stop=null}clearTimeout(IN.t)}
function introClose(){const d=$('#intro');if(d.open)d.close()}
{const d=$('#intro');
 d.addEventListener('close',()=>{introStop();IN.i=-1;const r=IN.ret;IN.ret=null;if(r&&r.isConnected&&r!==document.body)try{r.focus({preventScroll:true})}catch(e){}});
 d.addEventListener('click',e=>{
  if(e.target.closest('#in-ds')){$('#dsdlg').showModal();return}
  if(e.target.closest('#in-skip,#in-later')){introClose();return}
  if(e.target.closest('#in-back')){introGo(IN.i-1);return}
  if(e.target.closest('#in-next')){const c=IN.cards[IN.i];if(c.inst){introClose();appInstall()}else if(IN.i>=IN.cards.length-1)introClose();else introGo(IN.i+1);return}
  // a click beside the window closes it, but not on a phone, where that happens by mistake
  const r=d.getBoundingClientRect(),out=e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  if(e.target===d&&out&&!/^phone/.test(document.documentElement.dataset.lay||''))introClose();
 });
 document.addEventListener('keydown',e=>{
  if(!d.open||$('#dsdlg').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'){e.preventDefault();if(IN.i<IN.cards.length-1)introGo(IN.i+1)}
  else if(e.key==='ArrowLeft'){e.preventDefault();if(IN.i>0)introGo(IN.i-1)}
 });
 // swiping: at least 40 px across, and more across than up or down
 const cards=$('#in-cards');
 cards.addEventListener('touchstart',e=>{const t=e.touches[0];IN.x=e.touches.length===1?[t.clientX,t.clientY]:null},{passive:true});
 cards.addEventListener('touchend',e=>{const t=e.changedTouches[0],s=IN.x;IN.x=null;if(!s||!t)return;const dx=t.clientX-s[0],dy=t.clientY-s[1];
  if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)){if(dx<0&&IN.i<IN.cards.length-1)introGo(IN.i+1);else if(dx>0&&IN.i>0)introGo(IN.i-1)}},{passive:true});
 cards.addEventListener('touchcancel',()=>{IN.x=null},{passive:true});
}
function hudPanel(){
 const P=$('#hud'),old=P.querySelector('.hpb'),sc=old?old.scrollTop:0,fid=P.contains(document.activeElement)?hudFid(document.activeElement):null,h=HUD,m=hudMatch(h),fo=hudFocusOn();
 P.innerHTML=`<div class="hph"><h2 id="hud-h" tabindex="-1">Ansicht anpassen</h2><button class="btn icon ghost" data-hact="close" aria-label="Schließen" title="Schließen (Esc)">${ic('x',20)}</button></div>
<div class="hpb">
 ${instOK()?`<section class="hpg hinst" aria-labelledby="hg-inst"><h3 id="hg-inst">App</h3><button class="btn pri" data-hact="install">${ic('download',18)}App installieren</button><p class="info">${instIOS()?'Auf iPhone und iPad in Safari: „Teilen“ → „Zum Home-Bildschirm“.':'Eigenes Symbol, eigenes Fenster, startet auch ohne Internet.'}</p></section>`:''}
 <section class="hpg" aria-labelledby="hg-pre"><h3 id="hg-pre">Voreinstellung</h3>
  <div class="hpre" role="radiogroup" aria-labelledby="hg-pre">${Object.entries(PRESETS).map(([k,[n,d]])=>`<label><input type="radio" name="h-preset" data-preset="${k}" value="${k}"${m===k?' checked':''}><svg viewBox="0 0 64 40" aria-hidden="true">${PSK[k]}</svg><span>${n}</span><small>${d}</small></label>`).join('')}</div>
  <p class="hstate" id="hud-state"></p></section>
 <section class="hpg" aria-labelledby="hg-look"><h3 id="hg-look">Erscheinungsbild</h3>
  ${cdPanel()}
  ${hR('density','Dichte',[['compact','Kompakt'],['normal','Normal'],['large','Groß']])}
  ${hR('font','Schriftgröße',[[90,'90 %'],[100,'100 %'],[115,'115 %'],[130,'130 %']])}
 </section>
 <section class="hpg" aria-labelledby="hg-place"><h3 id="hg-place">Anordnung</h3>
  ${hR('tools.pos','Werkzeugleiste <small>– auf dem Handy immer unten</small>',[['left','Links'],['right','Rechts'],['bottom','Unten']])}
  ${hR('side.pos','Seitenleiste',[['right','Rechts'],['left','Links'],['hidden','Ausgeblendet']])}
  <p class="info">Ausgeblendet: Der Knopf mit dem Seiten-Symbol über dem Feld öffnet die Seitenleiste als schwebendes Panel.</p>
 </section>
 <section class="hpg" aria-labelledby="hg-lib"><h3 id="hg-lib">Bibliothek</h3>
  ${hS('lib.samples','Beispiele anzeigen <small>– mitgelieferte Übungen, Spielzüge und Actions</small>')}
  <p class="info">Ausgeblendet zeigen Bibliothek, Übungsauswahl und Video nur deine eigenen Einträge. Ein Plan, der ein Beispiel nutzt, öffnet es weiterhin.</p>
 </section>
 <details class="hmore" id="hud-more"${HMORE?' open':''}><summary>Weitere Einstellungen<small>Kontrast, Werkzeuge, Seitenleiste, Spielfeld, Schritte, Video, Fokus-Modus</small></summary>
 <section class="hpg" aria-labelledby="hg-read"><h3 id="hg-read">Lesbarkeit</h3>
  ${hS('contrast','Kontrast erhöhen')}
 </section>
 <section class="hpg" aria-labelledby="hg-tools"><h3 id="hg-tools">Werkzeugleiste</h3>
  ${hR('tools.size','Größe',[[40,'Klein'],[48,'Normal'],[56,'Groß']])}
  ${hR('tools.labels','Beschriftung',[[false,'Nur Symbole'],[true,'Symbol und Name']])}
  ${hS('tools.keys','Tastenkürzel an den Symbolen')}
  <div class="hfield"><span class="hl" id="hl-tl">Werkzeuge und Reihenfolge</span>${hTabs()}
   <p class="info">Ausgeblendete Werkzeuge erreichst du über „Weitere“ (⋯) am Ende der Leiste und über ihr Tastenkürzel. Verschieben: am Griff ziehen oder mit den Pfeilen.</p>
   <ol class="hlist" id="hl-tools" aria-labelledby="hl-tl">${hudToolRows()}</ol>
   <div class="row"><button class="btn" data-hact="sep">${ic('plus',18)}Trennlinie einfügen</button></div></div>
 </section>
 <section class="hpg" aria-labelledby="hg-side"><h3 id="hg-side">Seitenleiste</h3>
  ${hR('side.width','Breite',[[280,'Schmal'],[330,'Normal'],[400,'Breit']])}
  <div class="hfield"><span class="hl" id="hl-sl">Abschnitte</span>${hTabs()}
   <ol class="hlist" id="hl-secs" aria-labelledby="hl-sl">${hudSecRows()}</ol>
   <p class="info">„Auswahl“ steht immer oben und erscheint, sobald du etwas auswählst. Auf- und zuklappen merkt sich Courtplan auch direkt in der Seitenleiste.</p></div>
 </section>
 <section class="hpg" aria-labelledby="hg-board"><h3 id="hg-board">Spielfeld</h3>
  ${hR('board.numbers','Nummern an den Linien',[['auto','Automatisch'],['always','Immer'],['never','Nie']])}
  <p class="info">Automatisch: nur wenn Aktionen nacheinander laufen, und an der gewählten Linie.</p>
  ${hR('board.tokenScale','Figurengröße',[[.9,'90 %'],[1,'100 %'],[1.2,'120 %']])}
  ${hS('board.hint','Hinweis beim Werkzeugwechsel <small>– blendet sich nach ein paar Sekunden aus</small>')}
  ${hS('_legend','Legende in der Seitenleiste',!h.side.tafel.hidden.includes('legend'))}
 </section>
 <section class="hpg" aria-labelledby="hg-steps"><h3 id="hg-steps">Schritte (Taktiktafel)</h3>
  ${hR('steps.strip','Schrittleiste',[['thumbs','Vorschaubilder'],['numbers','Nur Nummern'],['hidden','Aus']])}
  ${hR('steps.speed','Abspieltempo',[[.75,'0,75×'],[1,'1×'],[1.5,'1,5×']])}
 </section>
 <section class="hpg" aria-labelledby="hg-video"><h3 id="hg-video">Video</h3>
  ${hS('video.thumbs','Vorschaubilder in der Zeitleiste')}
  ${hS('video.bars','Pfeil-Balken unter der Zeitleiste')}
  ${hR('video.tl','Zeitleiste',[['compact','Kompakt'],['normal','Normal']])}
  ${hS('video.hundredths','Zeit mit Hundertstelsekunden')}
  <div class="hfield" role="group" aria-labelledby="hl-vctl"><span class="hl" id="hl-vctl">Knöpfe der Steuerleiste</span>${hS('video.ctl.rate','Geschwindigkeit')}${hS('video.ctl.loop','Schleife')}${hS('video.ctl.scene','Neue Szene')}${hS('video.ctl.zoom','Zoom der Zeitleiste')}</div>
 </section>
 <section class="hpg" aria-labelledby="hg-focus"><h3 id="hg-focus">Fokus-Modus</h3>
  <label class="hsw"><span>Fokus-Modus <small>(Umschalt+F, beenden mit Esc)</small></span><input type="checkbox" role="switch" data-k="_focus"${fo?' checked':''}${view==='tafel'||(view==='video'&&VS.it)?'':' disabled'}></label>
  <p class="info">Blendet alles außer Feld bzw. Video aus. Diese Knöpfe bleiben in einer kleinen Leiste:</p>
  <div class="hfield" role="group" aria-label="Knöpfe im Fokus-Modus">${FBAR.map(([k,n])=>hS('_fb.'+k,n,h.focus.bar.includes(k))).join('')}</div>
 </section>
 </details>
 ${APP_MODE==='app'?'<section class="hpg" aria-labelledby="hg-help"><h3 id="hg-help">Hilfe</h3><button class="btn" data-hact="intro">Einführung ansehen</button></section>':''}
</div>
<div class="hpf"><button class="btn ghost" data-hact="reset">${ic('reset',18)}Auf Standard zurücksetzen</button><button class="btn pri" data-hact="close">Fertig</button></div>`;
 hudState();const nb=P.querySelector('.hpb');nb.scrollTop=sc;
 const f=fid&&P.querySelector(fid);if(f)f.focus({preventScroll:true});
}
function hudState(){
 const m=hudMatch(HUD);if(m){HUD.preset=HUD.base=m}else HUD.preset='eigen';
 const s=$('#hud-state');if(s)s.textContent=m?`Aktiv: ${PRESETS[m][0]}`:`Eigene Einstellung (aus ${PRESETS[HUD.base][0]})`;
 $$('#hud [data-preset]').forEach(i=>{i.checked=i.value===m});
}
function hudSay(t){const el=$('#hud-live');el.textContent=t;clearTimeout(hudSay.t);hudSay.t=setTimeout(()=>{el.textContent=''},3000)}
function hudChanged(o={}){hudState();hudApply({redraw:true,...o});hudSave()}
function hudOpen(){hTab=view==='video'?'video':'tafel';hudPanel();$('#hud').hidden=false;$('#hud-open').setAttribute('aria-expanded','true');$('#hud-h').focus()}
function hudClose(){if($('#hud').hidden)return;$('#hud').hidden=true;$('#hud-open').setAttribute('aria-expanded','false');$('#hud-open').focus()}
function hudSetPreset(k){HUD=hudPreset(k,HUD);hudChanged({closed:true});hudPanel();hudSay(`Voreinstellung ${PRESETS[k][0]} aktiv`)}
function hudReset(){
 const prev=clone(HUD);HUD=hudDefault();HUD.board.mine=clone(prev.board.mine);hudChanged({closed:true});hudPanel();
 toast('Ansicht auf Standard zurückgesetzt',{label:'Rückgängig',fn:()=>{HUD=hudValid(prev);hudChanged({closed:true});if(!$('#hud').hidden)hudPanel()}});
}
function hudMove(kind,i,j,act){
 const arr=kind==='tools'?HUD.tools[hTab].order:HUD.side[hTab].order;if(j<0||j>=arr.length||i===j)return;
 const [x]=arr.splice(i,1);arr.splice(j,0,x);hudList(kind);hudChanged();
 const nm=kind==='tools'?(x==='|'?'Trennlinie':tDef(hTab,x)[1]):Object.fromEntries(HSECS[hTab])[x];
 hudSay(`${nm} jetzt an Position ${j+1} von ${arr.length}`);
 if(act){const row=$(`#hl-${kind} li[data-i="${j}"]`),b=row&&row.querySelector(`[data-act="${act}"]`),o=row&&row.querySelector(`[data-act="${act==='up'?'down':'up'}"]`);(b&&!b.disabled?b:o)&&(b&&!b.disabled?b:o).focus()}
}

// ---------- wiring
$('#hud-open').addEventListener('click',()=>$('#hud').hidden?hudOpen():hudClose());
$('#hud-focus').addEventListener('click',()=>hudFocus(!hudFocusOn()));
for(const a of ['tafel','video']){
 $(HAREA[a].bar).addEventListener('click',e=>{const b=e.target.closest('[data-more]');if(!b)return;if(tmA===b)tmClose(true);else tmOpen(b,a,false)});
 $(HAREA[a].side).addEventListener('toggle',e=>{const d=e.target;if(!d.dataset||!d.dataset.sec)return;const c=HUD.side[a].closed,id=d.dataset.sec,i=c.indexOf(id);
  if(d.open&&i>=0)c.splice(i,1);else if(!d.open&&i<0)c.push(id);else return;hudSave();if(!$('#hud').hidden&&hTab===a)hudList('secs')},true);
}
for(const [b,s] of [['#side-tog','#side-tafel'],['#vside-tog','#side-video']])$(b).addEventListener('click',()=>{const sd=$(s),on=!sd.classList.contains('open');sd.classList.toggle('open',on);$(b).setAttribute('aria-expanded',on);$(b).title=on?'Seitenleiste schließen':'Seitenleiste zeigen'});
new MutationObserver(()=>{$$('.sidetog').forEach(b=>b.classList.toggle('has',!$('#selbox').hidden));sideLbl()}).observe($('#selbox'),{attributes:true,attributeFilter:['hidden']});
// ---------- tablets and small windows: the side panel as a sheet from the right, opened by „Seitenleiste“ above the court.
// With something selected the button says „Auswahl“ and opens the sheet there; it never opens by itself.
const SHEETS=[['#side-tafel','#b-side'],['#side-video','#vb-side']];
function sideLbl(){for(const [s,b] of SHEETS){const has=!$('#selbox').hidden&&$(s).contains($('#selbox')),l=$(b+' .bl');if(l)l.textContent=has?'Auswahl':'Seitenleiste';$(b).classList.toggle('has',has)}}
const sheetOpen=()=>SHEETS.some(([s])=>$(s).dataset.sheet==='open');
function sideSheet(open,sec){
 const a=view==='video'?'video':'tafel',[S,B]=SHEETS[a==='video'?1:0];
 for(const [s,b] of SHEETS)if((!open||s!==S)&&$(s).dataset.sheet==='open'){$(s).dataset.sheet='';$(b).setAttribute('aria-expanded','false')}
 if(!open||document.documentElement.dataset.lay!=='tab')return;
 const sd=$(S),x=sd.querySelector('.shx'),w=Math.min(340,innerWidth-48);
 // the selection stays in view: when it lies under the sheet at the right, the sheet opens at the left
 const el=selId&&document.querySelector(`${a==='video'?'#vsvg':'#layer'} :is([data-tk="${selId}"],[data-ln="${selId}"])`);
 let left=false;if(el){const r=el.getBoundingClientRect();left=r.width+r.height>0&&(r.left+r.right)/2>innerWidth-w-12}
 if(left)sd.dataset.sheetAt='left';else delete sd.dataset.sheetAt;
 if(x&&sd.firstElementChild!==x)sd.prepend(x);
 sd.dataset.sheet='open';$(B).setAttribute('aria-expanded','true');
 const t=sec&&sd.querySelector(sec);sd.scrollTop=t?Math.max(0,t.offsetTop-(x?x.offsetHeight:0)):0;
}
for(const [s,b] of SHEETS){const sd=$(s);let sw=null;
 $(b).addEventListener('click',()=>{const has=$(b).classList.contains('has');sideSheet(sd.dataset.sheet!=='open',has?'#selbox':null)});
 sd.querySelector('[data-sheet-x]').addEventListener('click',()=>{sideSheet(false);$(b).focus()});
 // a swipe outwards closes it (not on a slider, a field or a drawing surface)
 sd.addEventListener('pointerdown',e=>{sw=e.pointerType==='mouse'||e.target.closest('input,select,textarea,svg,canvas')?null:{x:e.clientX,y:e.clientY,id:e.pointerId}},{passive:true});
 sd.addEventListener('pointermove',e=>{if(!sw||e.pointerId!==sw.id||sd.dataset.sheet!=='open')return;const dx=(e.clientX-sw.x)*(sd.dataset.sheetAt==='left'?-1:1),dy=e.clientY-sw.y;
  if(dx>70&&Math.abs(dy)<dx*.6){sw=null;sideSheet(false)}},{passive:true});
 for(const ev of ['pointerup','pointercancel'])sd.addEventListener(ev,()=>{sw=null});
}
$('#tmore').addEventListener('click',e=>{const s=e.target.closest('[data-step]');if(s){const k=s.dataset.step;tmClose(true);if(k==='dup')dupStep();else if(k==='del')delStep();else moveStep(B.cur,B.cur+(k==='left'?-1:1));return}
 const b=e.target.closest('[data-tool]');if(!b)return;hudPick(b.dataset.tool);tmClose(true)});
$('#tmore').addEventListener('keydown',e=>{const items=$$('#tmore button:not(:disabled)'),i=items.indexOf(document.activeElement);
 if(e.key==='Escape'){e.preventDefault();tmClose(true)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
 else if(e.key==='Home'||e.key==='End'){e.preventDefault();items[e.key==='Home'?0:items.length-1].focus()}else if(e.key==='Tab')tmClose(false)});
document.addEventListener('pointerdown',e=>{if(!$('#tmore').hidden&&!e.target.closest('#tmore,[data-more],[data-fb=tool],#f-more'))tmClose(false)},true);
$('#hudfb').addEventListener('click',e=>{const b=e.target.closest('[data-fb]');if(!b)return;const k=b.dataset.fb,v=view==='video';
 if(k==='tool'){if(tmA===b)tmClose(true);else tmOpen(b,v?'video':'tafel',true);return}
 const M={undo:()=>$(v?'#v-undo':'#b-undo').click(),redo:()=>$(v?'#v-redo':'#b-redo').click(),prev:()=>gotoFrame(B.cur-1),next:()=>gotoFrame(B.cur+1),
  back:()=>$('#vp-back').click(),fwd:()=>$('#vp-fwd').click(),play:()=>$(v?'#vp-play':'#f-play').click(),exit:()=>hudFocus(false)};
 if(M[k]){M[k]();hudFBSync()}});
{const mo=new MutationObserver(()=>hudFBSync());for(const s of ['#f-count','#f-play','#vp-play','#b-undo','#b-redo','#v-undo','#v-redo'])mo.observe($(s),{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['disabled','aria-label']})}
{const P=$('#hud');
 P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  const ha=b.dataset.hact;if(ha==='close'){hudClose();return}if(ha==='install'){appInstall();return}if(ha==='intro'){hudClose();introOpen(true);return}if(ha==='reset'){hudReset();return}if(ha==='cd-reset'){cdReset();return}
  if(ha==='sep'){HUD.tools[hTab].order.push('|');hudList('tools');hudChanged();hudSay('Trennlinie am Ende eingefügt');return}
  if(b.dataset.tab){hTab=b.dataset.tab;$$('#hud [data-tab]').forEach(t=>{const on=t.dataset.tab===hTab;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});hudList('tools');hudList('secs');return}
  const li=b.closest('.hlist li'),act=b.dataset.act;if(!li||!act||act==='grip')return;
  const kind=li.parentNode.id==='hl-tools'?'tools':'secs',i=+li.dataset.i;
  if(act==='up'||act==='down'){hudMove(kind,i,i+(act==='up'?-1:1),act);return}
  if(act==='del'){HUD.tools[hTab].order.splice(i,1);hudList('tools');hudChanged();hudSay('Trennlinie entfernt');const n=$(`#hl-tools li[data-i="${Math.min(i,HUD.tools[hTab].order.length-1)}"] [data-act=down]`)||$('#hl-tools [data-act=up]');n&&n.focus();return}
  if(act==='zu'){const c=HUD.side[hTab].closed,id=HUD.side[hTab].order[i],k=c.indexOf(id);if(k>=0)c.splice(k,1);else c.push(id);hudList('secs');hudChanged({closed:true});const nb=$(`#hl-secs li[data-i="${i}"] [data-act=zu]`);nb&&nb.focus()}});
 P.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.cd!=null){cdInput(t,true);return}
  if(t.dataset.preset){hudSetPreset(t.dataset.preset);return}
  if(t.dataset.act==='vis'){const li=t.closest('li'),i=+li.dataset.i,kind=li.parentNode.id==='hl-tools'?'tools':'secs',cfg=kind==='tools'?HUD.tools[hTab]:HUD.side[hTab],id=cfg.order[i],k=cfg.hidden.indexOf(id);
   if(t.checked&&k>=0)cfg.hidden.splice(k,1);else if(!t.checked&&k<0)cfg.hidden.push(id);li.classList.toggle('off',!t.checked);hudChanged();
   if(kind==='secs'&&hTab==='tafel'&&id==='legend'){const l=$('#hud [data-k="_legend"]');if(l)l.checked=t.checked}return}
  const k=t.dataset.k;if(!k)return;
  if(k==='_focus'){hudFocus(t.checked);return}
  if(k==='_legend'){const hd=HUD.side.tafel.hidden,i=hd.indexOf('legend');if(t.checked&&i>=0)hd.splice(i,1);else if(!t.checked&&i<0)hd.push('legend');hudChanged();if(hTab==='tafel')hudList('secs');return}
  if(k.startsWith('_fb.')){const f=k.slice(4),bar=new Set(HUD.focus.bar);t.checked?bar.add(f):bar.delete(f);HUD.focus.bar=FBAR.map(x=>x[0]).filter(x=>bar.has(x));hudChanged();return}
  const cur=gp(HUD,k);let v=t.type==='checkbox'?t.checked:t.value;if(typeof cur==='number')v=Number(v);else if(typeof cur==='boolean'&&t.type!=='checkbox')v=v==='true';
  sp(HUD,k,v);hudChanged();if(k==='theme')cdEditorAgain()});
 P.addEventListener('input',e=>{const t=e.target;if(t.dataset.cd!=null&&t.type==='color')cdInput(t,false)});
 P.addEventListener('toggle',e=>{if(e.target.id==='cd-ed')cdEdOpen=e.target.open},true);
 P.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#tmore').hidden){e.preventDefault();hudClose();return}
  const tb=e.target.closest('[role=tab]');if(tb&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const o=tb.parentNode.querySelector(`[data-tab="${tb.dataset.tab==='tafel'?'video':'tafel'}"]`);o.click();o.focus()}});
 // reorder by dragging the grip (keyboard users have the arrow buttons)
 P.addEventListener('pointerdown',e=>{
  const g=e.target.closest('.hg');if(!g)return;const li=g.closest('li'),ol=li.parentNode,rows=[...ol.children],i=+li.dataset.i,y0=e.clientY,hgt=li.offsetHeight,
   mids=rows.map(r=>{const q=r.getBoundingClientRect();return q.top+q.height/2});let j=i;
  e.preventDefault();try{g.setPointerCapture(e.pointerId)}catch(err){}li.classList.add('drag');
  const mv=ev=>{const dy=ev.clientY-y0,y=mids[i]+dy;li.style.transform=`translateY(${dy}px)`;j=i;
   for(let k=0;k<i;k++)if(y<mids[k]){j=k;break}
   for(let k=rows.length-1;k>i;k--)if(y>mids[k]){j=k;break}
   rows.forEach((r,k)=>{if(r!==li)r.style.transform=j!==i&&k>=Math.min(i,j)&&k<=Math.max(i,j)?`translateY(${j>i?-hgt:hgt}px)`:''})};
  const up=()=>{g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);rows.forEach(r=>{r.style.transform=''});li.classList.remove('drag');
   if(j!==i)hudMove(ol.id==='hl-tools'?'tools':'secs',i,j,null)};
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up)});
}
function hudRoute(){
 const ok=view==='tafel'||view==='video';$('#hud-focus').hidden=!ok;tmClose();
 if(hudFocusOn()&&!(view==='tafel'||(view==='video'&&VS.it)))hudFocus(false,true);else hudFB();
 const sw=$('#hud [data-k="_focus"]');if(sw)sw.disabled=!(view==='tafel'||(view==='video'&&VS.it));
 prUI();
}
HUDREADY=true;hudApply({closed:true});
