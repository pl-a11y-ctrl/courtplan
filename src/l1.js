// ---------- video library: entries of the kind „video“ in the library, for what cannot be drawn on the board.
// An entry holds the details, a small picture (thumb: a frame of the file, or cover: a drawing from the board) and vid = {src:'file',file,name,size,dur} or {src:'link',url}.
// A cut never touches the file: from and to (seconds) are the part that plays, crop {x,y,w,h} (0 to 1) the part of the picture.
// The file itself stays in a database of its own on this device: never uploaded, never in an export.
const isVid=it=>!!it&&it.kind==='video';
const vfKey=()=>'f'+Date.now().toString(36)+'-'+uid();
const isVideoFile=f=>!!f&&(/^video\//.test(f.type)||/\.(mp4|webm|mov|m4v)$/i.test(f.name||''));
// every call resolves: {ok, v} or {ok:false, err}
const vdb={p:null,
 open(){return vdb.p||(vdb.p=new Promise(res=>{let r;setTimeout(()=>res(null),4000);
  try{r=indexedDB.open('courtplan-videos',1)}catch(e){res(null);return}
  r.onupgradeneeded=()=>{r.result.createObjectStore('files',{keyPath:'id'})};
  r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();vdb.p=null};res(d)};
  r.onerror=()=>res(null)}).then(d=>{if(!d)vdb.p=null;return d}))},
 async run(mode,fn){const d=await vdb.open();if(!d)return {ok:false,err:'none'};
  return new Promise(res=>{try{const t=d.transaction('files',mode),q=fn(t.objectStore('files'));
   t.oncomplete=()=>res({ok:true,v:q.result});t.onerror=t.onabort=()=>res({ok:false,err:(t.error||q.error||{}).name||'fail'})}catch(e){res({ok:false,err:e.name})}})},
 put:(id,blob)=>vdb.run('readwrite',s=>s.put({id,blob})),
 get:id=>vdb.run('readonly',s=>s.get(id)).then(r=>r.ok&&r.v&&r.v.blob||null),
 del:id=>vdb.run('readwrite',s=>s.delete(id)),
 keys:()=>vdb.run('readonly',s=>s.getAllKeys()).then(r=>r.ok&&r.v||[])};
const vfUsed=id=>S.items.some(i=>isVid(i)&&i.vid&&i.vid.file===id);
// a deleted entry can come back for a few seconds; its file goes only after that
function vfDropLater(it){const id=isVid(it)&&it.vid&&it.vid.file;if(id)setTimeout(()=>{if(!vfUsed(id))vdb.del(id)},9000)}
// files left behind when the app was closed within those seconds: only with the entries really read, and older than a day
async function vfClean(){if(APP_MODE!=='app'||dev.state!=='idb'||!indexedDB)return;
 for(const id of await vdb.keys()){const t=parseInt(String(id).slice(1),36);if(!vfUsed(id)&&t>0&&Date.now()-t>864e5)await vdb.del(id)}}

// a web address, also out of a text such as the share text of an app; null when there is none
function vLink(s){s=String(s||'').trim();const m=/https?:\/\/\S+/i.exec(s);if(m)s=m[0];else if(/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(s))s='https://'+s;else return null;
 try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')&&u.href.length<=2000?u.href:null}catch(e){return null}}
function vHost(url){let h='';try{h=new URL(url).hostname.replace(/^www\./,'')}catch(e){}
 const N={'youtube.com':'YouTube','youtu.be':'YouTube','tiktok.com':'TikTok','instagram.com':'Instagram','vimeo.com':'Vimeo'};
 for(const k in N)if(h===k||h.endsWith('.'+k))return N[k];return h||'Link'}
const vThumbOk=s=>typeof s==='string'&&s.length<150000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:'';
// the checks of an import: null = broken
function ioVid(o){const v=o.vid;if(!ioObj(v))return null;
 if(v.src==='link'){const url=vLink(v.url);return url?{src:'link',url}:null}
 return v.src==='file'&&ioId(v.file)?{src:'file',file:v.file,name:ioStr(v.name,300),size:Math.max(0,ioNum(v.size,0)),dur:Math.max(0,ioNum(v.dur,0)),...vCut(v)}:null}

// a cut as it may be used: only what makes sense, nothing when the whole video is meant
function vCut(v){
 const r={},f=Math.max(0,ioNum(v.from,0)),t=Math.max(0,ioNum(v.to,0)),c=v.crop;if(f)r.from=f;if(t>f)r.to=t;
 if(ioObj(c)&&['x','y','w','h'].every(k=>typeof c[k]==='number'&&Number.isFinite(c[k]))){
  const w=Math.min(1,Math.max(CROP_MIN,c.w)),h=Math.min(1,Math.max(CROP_MIN,c.h));
  if(w<1||h<1)r.crop={x:Math.min(1-w,Math.max(0,c.x)),y:Math.min(1-h,Math.max(0,c.y)),w,h}}
 return r}
const CROP_MIN=.2;
// the start and the end of what plays, in a video of this length
function vSpan(v,len){len=len||v.dur||0;const f=v.from&&(!len||v.from<len-.1)?v.from:0,t=v.to&&v.to>f?(len?Math.min(v.to,len):v.to):len;return [f,t]}
const vLen=v=>{const [f,t]=vSpan(v);return Math.max(0,t-f)};
const vTime=s=>{const n=Math.round(s*10);return Math.floor(n/600)+':'+pad(Math.floor(n/10)%60)+','+n%10};

// the small picture of any entry: the diagram, or the video's picture: drawn on the board, or a frame of the file
const thumbHTML=it=>{if(isRule(it))return ruleThumb(it);if(!isVid(it))return diagramSVG(it.diagram,0,true);const v=it.vid||{};
 return `<span class="vthm${it.cover?' vd':''}">${it.cover?diagramSVG(it.cover,0,true):it.thumb?`<img src="${esc(it.thumb)}" alt="" decoding="async">`:`<span class="vthp">${ic('film',28)}<small>${esc(v.src==='link'?vHost(v.url):'Video')}</small></span>`}<i>${ic('play',18)}</i>${vLen(v)?`<b>${mmss(Math.round(vLen(v)))}</b>`:it.cover&&v.src==='link'?`<b>${esc(vHost(v.url))}</b>`:''}</span>`};

// plays one part of a video: from the start again, or a stop at the end. The clock of the browser is too coarse for
// short parts, so it looks at every frame. o: {span:()=>[from,to], loop, tick}
function vPart(el,o){
 const P={loop:o.loop};
 const at=()=>{const [f,t]=o.span();if(el.paused||!t)return;
  if(el.currentTime<f-.15)el.currentTime=f;else if(el.currentTime>=t-.02){if(P.loop)el.currentTime=f;else el.pause()}};
 const run=()=>{if(!el.isConnected||el.paused)return;at();o.tick&&o.tick();requestAnimationFrame(run)};
 el.addEventListener('play',()=>{o.tick&&o.tick();run()});el.addEventListener('timeupdate',()=>{at();o.tick&&o.tick()});
 for(const e of ['pause','seeked','loadedmetadata'])el.addEventListener(e,()=>o.tick&&o.tick());
 el.addEventListener('ended',()=>{if(P.loop){el.currentTime=o.span()[0];el.play().catch(()=>{})}});
 P.toggle=()=>{if(!el.paused){el.pause();return}const [f,t]=o.span();if(el.currentTime<f-.05||t&&el.currentTime>=t-.05)el.currentTime=f;el.play().catch(()=>{})};
 return P}
// the picture in its box, cropped or whole
function vFrame(box,el,c){const w=el.videoWidth||16,h=el.videoHeight||9;c=c||{x:0,y:0,w:1,h:1};
 box.style.setProperty('--ar',(w*c.w/(h*c.h)).toFixed(4));Object.assign(el.style,{width:100/c.w+'%',height:100/c.h+'%',left:-c.x/c.w*100+'%',top:-c.y/c.h*100+'%'})}
const vpBtn=(b,on)=>{const k=on?'pause':'play';if(b.dataset.on!==k){b.dataset.on=k;b.innerHTML=ic(k);b.setAttribute('aria-label',on?'Pause':'Abspielen')}};

// the player: a file plays right here, a link opens at its own site. One object URL per player, given back by vpOff
function vpOff(host){const v=host&&$('video',host);if(v){v.pause();if(v._u)URL.revokeObjectURL(v._u);v._u='';v.removeAttribute('src');v.load()}}
async function vpOn(host,it,muted){
 vpOff(host);const v=it.vid||{};
 if(v.src==='link'){host.innerHTML=`<div class="vmsg">${it.cover?`<span class="vcov">${diagramSVG(it.cover,0,true)}</span>`:it.thumb?'':ic('film',34)}<p>Dieses Video liegt bei ${esc(vHost(v.url))} und braucht Internet.</p><a class="btn pri" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${ic('play')}Video öffnen</a></div>`;return false}
 host.innerHTML=`<div class="vpl"><div class="vbox"><video playsinline preload="metadata" aria-label="${esc(it.title||'Video')}"></video>${it.thumb?`<img src="${esc(it.thumb)}" alt="">`:''}</div>
  <div class="vpc"><button class="btn icon ghost" data-vp="play"></button><input type="range" min="0" max="1" step="any" value="0" aria-label="Stelle im Video"><span></span><button class="btn icon ghost" data-vp="mute"></button><button class="btn icon ghost" data-vp="full" aria-label="Vollbild">${ic('focus')}</button></div></div>`;
 const el=$('video',host),b=await vdb.get(v.file);if(!el.isConnected)return false;
 if(!b){host.innerHTML=`<div class="vmsg">${ic('film',34)}<p>Die Videodatei${v.name?` „${esc(v.name)}“`:''} liegt nicht auf diesem Gerät.</p><label class="btn vpick">${ic('upload')}Datei wählen<input type="file" class="sr" accept="video/*,.mp4,.webm,.mov,.m4v" data-refile></label></div>`;
  $('[data-refile]',host).addEventListener('change',e=>{const f=e.target.files[0];if(f)vRefile(it,f,()=>vpOn(host,findItem(it.id)||it,muted))});return false}
 const pl=$('.vpl',host),box=$('.vbox',host),bar=$('.vpc input',host),lab=$('.vpc span',host),pb=$('[data-vp=play]',host),mb=$('[data-vp=mute]',host),img=$('img',box);
 const len=()=>Number.isFinite(el.duration)?el.duration:0,span=()=>vSpan(v,len());
 const tick=()=>{const [f,t]=span(),n=Math.max(0,t-f),x=Math.min(n,Math.max(0,el.currentTime-f));vpBtn(pb,!el.paused);bar.max=n||1;if(document.activeElement!==bar||!bar._drag)bar.value=x;
  bar.setAttribute('aria-valuetext',vTime(x));lab.textContent=`${mmss(Math.floor(x))} / ${mmss(Math.round(n))}`};
 const P=vPart(el,{span,loop:true,tick});host._part=P;
 const snd=()=>{mb.innerHTML=ic(el.muted?'mute':'sound');mb.setAttribute('aria-label',el.muted?'Ton einschalten':'Ton ausschalten')};
 el.addEventListener('loadedmetadata',()=>{vFrame(box,el,v.crop);el.currentTime=span()[0]});el.addEventListener('seeked',()=>{if(img)img.remove()},{once:true});
 el.addEventListener('volumechange',snd);el.addEventListener('click',P.toggle);
 bar.addEventListener('pointerdown',()=>{bar._drag=true});for(const e of ['pointerup','pointercancel','change'])bar.addEventListener(e,()=>{bar._drag=false});
 bar.addEventListener('input',()=>{el.currentTime=span()[0]+ +bar.value});
 pl.addEventListener('click',e=>{const k=(e.target.closest('[data-vp]')||{dataset:{}}).dataset.vp;
  if(k==='play')P.toggle();else if(k==='mute')el.muted=!el.muted;
  else if(k==='full'){if(document.fullscreenElement)document.exitFullscreen();else if(pl.requestFullscreen)pl.requestFullscreen().catch(()=>{});else if(el.webkitEnterFullscreen)el.webkitEnterFullscreen()}});
 el.muted=!!muted;snd();tick();vFrame(box,el,null);el._u=URL.createObjectURL(b);el.src=el._u;return true;
}
// the file again, for example on a second device
async function vRefile(it,f,done){
 if(!isVideoFile(f)){toast('Das ist keine Videodatei');return}
 const id=vfKey(),err=await vfStore(id,f);if(err){toast(err);return}
 const old=it.vid.file,n={...clone(it),vid:{...it.vid,file:id,name:f.name,size:f.size},updated:Date.now()};put('items',n);if(!vfUsed(old))vdb.del(old);done();
}
// puts a file away; the answer is '' or what went wrong
async function vfStore(id,f){
 const full='Auf diesem Gerät ist nicht genug Platz für das Video. Kürze es, lösche ein altes Video oder nimm einen Link.';
 try{const e=await navigator.storage.estimate();if(e.quota&&e.quota-e.usage<f.size)return full}catch(e){}
 const r=await vdb.put(id,f);if(r.ok){devKeep();return ''}
 return r.err==='QuotaExceededError'?full:r.err==='none'?'Dieser Browser kann hier keine Videodateien speichern. Nimm stattdessen einen Link.':'Das Video lässt sich nicht speichern. Versuch es noch einmal.';
}

function openVideo(it){
 stopM();dlg.setAttribute('aria-label',it.title||'Video');const f=it.vid&&it.vid.src==='file';
 dlg.innerHTML=`<div class="mh"><div><p class="kick">Video · ${esc(it.cat)}</p><h2>${esc(it.title||'Ohne Titel')}</h2></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div>
 <div class="mb"><div class="mg"><div><div class="mstage vst" id="m-vid"></div>
  ${f?`<div class="mctl" id="m-vctl"><div class="seg" role="group" aria-label="Tempo">${[[.25,'¼'],[.5,'½'],[1,'Normal']].map(([r,t])=>`<button data-rate="${r}" aria-pressed="${r===1}"${r<1?` aria-label="${t} Tempo"`:''}>${t}</button>`).join('')}</div><label class="chk"><input type="checkbox" id="m-loop" checked> Wiederholen</label></div>`:''}</div>
 <div class="minfo">${itemInfo(it)}</div></div></div>
 <div class="mf">${planAdd()}<div class="row">${f?`<button class="btn" id="m-vsave">${ic('download')}Video sichern</button>`:`<button class="btn" id="m-share">${ic('share')}Als Datei teilen</button>`}<button class="btn ghost danger" id="m-del">Löschen</button><button class="btn pri" id="m-edit">Bearbeiten</button></div></div>`;
 icons(dlg);const host=$('#m-vid'),ctl=$('#m-vctl');if(ctl)ctl.hidden=true;
 vpOn(host,it).then(on=>{if(ctl)ctl.hidden=!on;const b=$('#m-vsave');if(b&&host.isConnected)b.hidden=!on});
 dlg.onclick=async e=>{const b=e.target.closest('button');if(!b||planAct(b,it))return;const v=$('video',host);
  if(b.hasAttribute('data-close'))dlg.close();
  else if(b.dataset.rate&&v){v.defaultPlaybackRate=v.playbackRate=+b.dataset.rate;$$('[data-rate]',ctl).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(b.id==='m-edit')openVForm(findItem(it.id)||it);
  else if(b.id==='m-del'){dlg.close();delItem(findItem(it.id)||it)}
  else if(b.id==='m-share')expSave(expData({items:[it.id]}),it.title||'Video');
  else if(b.id==='m-vsave'){const c=(findItem(it.id)||it).vid,x=await vdb.get(c.file);if(x)fileOut(x,c.name||ioName(it.title)+'.mp4')}};
 if(ctl)$('#m-loop').addEventListener('change',e=>{if(host._part)host._part.loop=e.target.checked});
 showDlg();
}

// ---------- add or change a video
let VF=null;
function openVForm(it,file){
 if(!it&&aboSperre('items',1,()=>openVForm(it,file)))return;
 stopM();vpOff(dlg);
 const v=it&&it.vid||{},m=it||{title:'',cat:VCATS[0],level:'U10',players:'',minutes:10,desc:'',points:[]};
 const F=VF={it,src:v.src||'file',file:null,thumb:it&&it.thumb||'',cover:it&&it.cover||null,dur:v.dur||0,cut:vCut(v),shot:null,ok:false,busy:false,dirty:false};
 dlg.setAttribute('aria-label',it?'Video bearbeiten':'Video hinzufügen');
 dlg.innerHTML=`<div class="mh"><div><h2>${it?'Video bearbeiten':'Video hinzufügen'}</h2><p class="info">Für alles, was sich nicht zeichnen lässt: Wurftechnik, Beinarbeit, Ballhandling …</p></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div>
 <div class="mb"><div class="mg vf"><div class="sv">
  <div class="seg" role="group" aria-label="Woher kommt das Video?"><button data-src="file">Eigene Datei</button><button data-src="link">Link</button></div>
  <div id="vf-file" class="sv"><div class="mstage vst" id="vf-prev"></div><div id="vf-trim" hidden></div>
   <div class="row"><label class="btn vpick">${ic('upload')}<span id="vf-pick"></span><input type="file" id="vf-in" class="sr" accept="video/*,.mp4,.webm,.mov,.m4v"></label><button class="btn" id="vf-shot" hidden>${ic('image')}Dieses Bild als Vorschau</button></div>
   <p class="info">Das Video bleibt auf diesem Gerät und läuft auch ohne Internet. Beim Zuschneiden bleibt das Original erhalten.</p></div>
  <div id="vf-link" class="sv"><label>Adresse des Videos<input id="vf-url" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(v.url||'')}"></label>
   <p class="info">Zum Beispiel von YouTube, TikTok oder Instagram. Das Video öffnet sich dort und braucht Internet.</p></div>
  <div class="vfc"><span class="vfp" id="vf-pic"></span><div><h3>Vorschaubild</h3><div class="row"><button class="btn" id="vf-draw">${ic('free')}<span></span></button><button class="btn ghost" id="vf-nodraw">Zeichnung entfernen</button></div></div></div>
 </div><div class="sv">
  <label>Titel<input id="vf-title" autocomplete="off" maxlength="200" placeholder="z. B. Einbeiniger Stopp" value="${esc(m.title)}"></label>
  <div class="two"><label>Kategorie<select id="vf-cat">${[...new Set([...catsFor('video'),m.cat])].filter(Boolean).map(c=>`<option${c===m.cat?' selected':''}>${esc(c)}</option>`).join('')}</select></label>
   <label>Ab<select id="vf-level">${LEVELS.map(c=>`<option${c===m.level?' selected':''}>${c}</option>`).join('')}</select></label>
   <label>Spieler:innen<input id="vf-players" autocomplete="off" maxlength="40" value="${esc(m.players)}"></label>
   <label>Minuten<input id="vf-min" type="number" min="1" max="120" inputmode="numeric" value="${num(m.minutes,10)}"></label></div>
  <label>Beschreibung<textarea id="vf-desc" rows="3">${esc(m.desc)}</textarea></label>
  <label>Coaching-Punkte <small>eine Zeile pro Punkt</small><textarea id="vf-points" rows="3">${esc(ptsArr(m.points).join('\n'))}</textarea></label>
 </div></div></div>
 <div class="mf"><p class="ioerr" id="vf-err" role="alert"></p><div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn pri" id="vf-save">${it?'Änderungen speichern':'Video speichern'}</button></div></div>`;
 const prev=$('#vf-prev'),err=t=>{$('#vf-err').textContent=t||''};
 const show=()=>{$$('[data-src]',dlg).forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===F.src));$('#vf-file').hidden=F.src!=='file';$('#vf-link').hidden=F.src!=='link';$('#vf-pick').textContent=F.ok?'Anderes Video wählen':'Video wählen oder aufnehmen';pic()};
 // the picture as the library will show it
 const pic=()=>{$('#vf-pic').innerHTML=thumbHTML({kind:'video',cover:F.cover,thumb:F.src==='file'?F.thumb:'',vid:{src:F.src,url:$('#vf-url').value}});$('#vf-draw span').textContent=F.cover?'Zeichnung ändern':'Auf der Tafel zeichnen';$('#vf-nodraw').hidden=!F.cover};F.pic=pic;
 const none=()=>{vpOff(prev);prev.innerHTML=`<div class="vmsg">${ic('film',34)}<p>Noch kein Video gewählt</p></div>`;$('#vf-shot').hidden=$('#vf-trim').hidden=true;F.ok=false;show()};
 // plays the file to see whether this browser can show it, and takes a picture near the start
 const load=(b,fresh)=>{
  vpOff(prev);prev.innerHTML='<div class="vpl"><div class="vbox"><video playsinline muted preload="auto" aria-label="Vorschau"></video></div></div>';const el=$('video',prev);el.muted=true;
  const bad=()=>{if(!el.isConnected||!el._u)return;F.file=null;none();err('Dieser Browser kann das Video nicht abspielen. Speichere es als MP4 und wähle es noch einmal.')};
  el.onerror=bad;
  el.onloadeddata=()=>{if(!el.videoWidth){bad();return}el.onloadeddata=null;F.ok=true;F.dur=Number.isFinite(el.duration)?el.duration:0;$('#vf-shot').hidden=false;show();vTrim(F,el,$('#vf-trim'));
   if(fresh||!F.thumb){el.onseeked=()=>{el.onseeked=null;F.thumb=vShot(el,F.cut.crop);pic()};const [f,t]=vSpan(F.cut,F.dur);el.currentTime=f+Math.min(1,(t-f)*.2||0)}else el.currentTime=vSpan(F.cut,F.dur)[0]};
  el._u=URL.createObjectURL(b);el.src=el._u;el.load()};
 const take=f=>{if(F.busy)return;err('');if(!isVideoFile(f)){err('Das ist keine Videodatei.');return}F.src='file';F.file=f;F.dirty=true;F.thumb='';F.cut={};F.shot=null;F.ok=false;show();load(f,true)};
 none();
 if(v.src==='file')vdb.get(v.file).then(b=>{if(VF===F&&!F.file&&b&&prev.isConnected)load(b,false)});
 if(file)take(file);
 $('#vf-in').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)take(f)});
 dlg.oninput=()=>{F.dirty=true;err('')};
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b||F.busy)return;
  if(b.hasAttribute('data-close'))dlg.close();
  else if(b.dataset.src){F.src=b.dataset.src;const el=$('video',prev);if(el)el.pause();err('');show()}
  else if(b.id==='vf-shot'){const el=$('video',prev);if(el){el.pause();F.shot=el.currentTime;F.thumb=vShot(el,F.cut.crop)||F.thumb;F.cover=null;F.dirty=true;pic();toast('Vorschaubild übernommen')}}
  else if(b.id==='vf-draw'){if(F.src==='file'&&F.file&&!F.ok)err('Das Video wird noch geladen. Einen Moment bitte.');else cvStart(F)}
  else if(b.id==='vf-nodraw'){F.cover=null;F.dirty=true;pic();$('#vf-draw').focus()}
  else if(b.id==='vf-save')vfSave(F,err)};
 showDlg();if(!file)$(it?'#vf-title':'[data-src=file]',dlg).focus();
}
// ---------- a picture drawn on the board: the form waits aside (its elements stay alive, with the chosen file), the board
// takes an empty drawing or the one from before, and the person's own draft there comes back untouched
const vCover=d=>({court:d.court,frames:[clone(d.frames[0])]});
function cvStart(F){
 const v=$('video',dlg),t=$('#vf-title').value.trim();if(v)v.pause();
 CV={F,back:view,label:dlg.getAttribute('aria-label'),click:dlg.onclick,input:dlg.oninput,nodes:[...dlg.childNodes],saved:{B,undo,redo,selId,tool}};
 // the draft is kept now: a write still waiting would take the drawing
 clearTimeout(dT);ls.set('courtplan.board',B);
 dlg.replaceChildren();dlg.onclick=null;dlg.close();
 B=F.cover?{...blank(),...clone(F.cover)}:blank();undo=[];redo=[];selId=null;CV.was=JSON.stringify(vCover(B));
 document.documentElement.dataset.cv='';$('#cvbar').hidden=false;$('#cv-t').textContent=t?`Vorschaubild für „${t}“`:'Vorschaubild für das Video';
 setTool('sel');location.hash='tafel';renderBoard(true);
}
// back to the form, with the drawing or without. Leaving the board another way (the back button, the navigation) keeps it too
function cvEnd(keep,left){
 const c=CV;if(!c)return;stopAnim();const f=fr(),d=vCover({court:B.court,frames:[f]}),any=f.tokens.length||f.lines.length;
 if(keep&&!any&&!left){toast('Zeichne zuerst etwas auf die Tafel');return}
 const s=c.saved,F=c.F;CV=null;B=s.B;undo=s.undo;redo=s.redo;selId=s.selId;
 delete document.documentElement.dataset.cv;$('#cvbar').hidden=true;setTool(s.tool);renderBoard(true);
 if(keep&&any&&JSON.stringify(d)!==c.was){F.cover=d;F.dirty=true}
 if(!left)location.hash=c.back;
 // the form opens once the address has changed, so the back button closes it first
 setTimeout(()=>{if(dlg.open)dlg.close();
  setTimeout(()=>{VF=F;dlg.replaceChildren(...c.nodes);dlg.setAttribute('aria-label',c.label);dlg.onclick=c.click;dlg.oninput=c.input;F.pic();showDlg();$('#vf-draw').focus()},0)},60);
}
$('#cv-ok').addEventListener('click',()=>cvEnd(true));$('#cv-no').addEventListener('click',()=>cvEnd(false));
function vShot(el,r){r=r||{x:0,y:0,w:1,h:1};try{const w=el.videoWidth*r.w,h=el.videoHeight*r.h,k=Math.min(1,480/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(el,el.videoWidth*r.x,el.videoHeight*r.y,w,h,0,0,c.width,c.height);return vThumbOk(c.toDataURL('image/jpeg',.72))}catch(e){return ''}}
// a changed cut takes a new small picture: at the moment picked by hand, else at the start of the part
function vReshoot(F){const el=$('#vf-prev video');if(!el||F.src!=='file'||!F.ok||!F.recut)return Promise.resolve();
 const [f,t]=vSpan(F.cut,F.dur),at=F.shot!=null&&F.shot>=f&&F.shot<=t?F.shot:f+Math.min(1,(t-f)*.2);el.pause();
 return new Promise(res=>{const done=()=>{clearTimeout(tm);F.thumb=vShot(el,F.cut.crop)||F.thumb;res()},tm=setTimeout(done,2000);
  if(Math.abs(el.currentTime-at)<.01&&!el.seeking)done();else{el.addEventListener('seeked',done,{once:true});el.currentTime=at}})}
// cutting: the part that plays (two handles on one line, and fine steps) and the part of the picture (a frame to drag)
function vTrim(F,el,host){
 const len=F.dur,box=el.parentNode,GAP=Math.min(.3,len/2);let [a,b]=vSpan(F.cut,len);
 host.hidden=false;
 host.innerHTML=`<div class="vtline"><button class="btn icon" id="vt-play"></button><div class="vtr"${len>.6?'':' hidden'}><i class="vsl"></i><i class="vhd"></i><input type="range" id="vt-a" min="0" max="${len}" step=".1" aria-label="Anfang"><input type="range" id="vt-b" min="0" max="${len}" step=".1" aria-label="Ende"></div></div>
  <div class="vtn"${len>.6?'':' hidden'}>${[['a','Anfang'],['b','Ende']].map(([k,n])=>`<div><small>${n}</small><button class="btn icon" data-st="${k}-" aria-label="${n}: 0,1 Sekunden früher">−</button><b id="vt-${k}t"></b><button class="btn icon" data-st="${k}+" aria-label="${n}: 0,1 Sekunden später">+</button></div>`).join('')}</div>
  <div class="row"><label class="chk"><input type="checkbox" id="vt-crop"> Bildausschnitt</label><button class="btn ghost" id="vt-reset">${ic('reset')}Alles zeigen</button></div>`;
 const A=$('#vt-a'),B=$('#vt-b'),tr=$('.vtr',host),chk=$('#vt-crop'),pos=s=>`calc(12px + (100% - 24px) * ${(len?s/len:0).toFixed(5)})`;
 const tick=()=>{vpBtn($('#vt-play'),!el.paused);$('.vhd',tr).style.left=pos(el.currentTime)};
 const P=vPart(el,{span:()=>[a,b],loop:true,tick});
 const draw=()=>{A.value=a;B.value=b;A.style.zIndex=a>len/2?3:2;const on=$('.vsl',tr);on.style.left=pos(a);on.style.right=`calc(12px + (100% - 24px) * ${(len?1-b/len:0).toFixed(5)})`;
  $('#vt-at').textContent=vTime(a);$('#vt-bt').textContent=vTime(b);A.setAttribute('aria-valuetext',vTime(a));B.setAttribute('aria-valuetext',vTime(b));
  $('#vt-reset').disabled=!(F.cut.from||F.cut.to||F.cut.crop);tick()};
 const keep=()=>{const c=F.cut.crop;F.cut={};if(a>.05)F.cut.from=+a.toFixed(2);if(b<len-.05)F.cut.to=+b.toFixed(2);if(c)F.cut.crop=c;F.recut=F.dirty=true;draw()};
 // the picture follows the handle that moves
 const set=(k,s)=>{el.pause();if(k==='a'){a=Math.max(0,Math.min(s,b-GAP));el.currentTime=a}else{b=Math.min(len,Math.max(s,a+GAP));el.currentTime=Math.max(a,b-.05)}keep()};
 A.addEventListener('input',()=>set('a',+A.value));B.addEventListener('input',()=>set('b',+B.value>=len-.1?len:+B.value));
 // a tap or a drag on the line itself moves the playing position
 const seek=e=>{const r=tr.getBoundingClientRect();el.currentTime=Math.max(a,Math.min(b-.03,(e.clientX-r.left-12)/(r.width-24)*len))};
 tr.addEventListener('pointerdown',e=>{if(e.target===A||e.target===B)return;tr.setPointerCapture(e.pointerId);el.pause();seek(e);tr.onpointermove=seek});
 for(const x of ['pointerup','pointercancel'])tr.addEventListener(x,()=>{tr.onpointermove=null});
 // the frame on the picture: drag it, or one of its corners; arrow keys move it, with Shift they change its size
 let fr=null;const place=()=>{const c=F.cut.crop;if(fr&&c)Object.assign(fr.style,{left:c.x*100+'%',top:c.y*100+'%',width:c.w*100+'%',height:c.h*100+'%'})};
 const crop=(l,t,r,m)=>{F.cut.crop={x:l,y:t,w:r-l,h:m-t};place();keep()};
 const cl=(v,x,y)=>Math.min(y,Math.max(x,v));
 const frame=on=>{if(fr){fr.remove();fr=null}if(!on)return;
  fr=document.createElement('div');fr.className='vfr';fr.tabIndex=0;fr.setAttribute('role','group');fr.setAttribute('aria-label','Bildausschnitt. Pfeiltasten verschieben, mit Umschalttaste ändern sie die Größe');fr.innerHTML='<i data-c="lt"></i><i data-c="rt"></i><i data-c="lb"></i><i data-c="rb"></i>';box.append(fr);place();
  fr.onpointerdown=e=>{e.preventDefault();fr.focus({preventScroll:true});fr.setPointerCapture(e.pointerId);const c={...F.cut.crop},R=box.getBoundingClientRect(),k=e.target.dataset.c||'',x0=e.clientX,y0=e.clientY;
   fr.onpointermove=m=>{const dx=(m.clientX-x0)/R.width,dy=(m.clientY-y0)/R.height;
    if(!k){const x=cl(c.x+dx,0,1-c.w),y=cl(c.y+dy,0,1-c.h);crop(x,y,x+c.w,y+c.h);return}
    let l=c.x,t=c.y,r=c.x+c.w,b2=c.y+c.h;if(k[0]==='l')l=cl(l+dx,0,r-CROP_MIN);else r=cl(r+dx,l+CROP_MIN,1);if(k[1]==='t')t=cl(t+dy,0,b2-CROP_MIN);else b2=cl(b2+dy,t+CROP_MIN,1);crop(l,t,r,b2)}};
  fr.onpointerup=fr.onpointercancel=()=>{fr.onpointermove=null};
  fr.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();const c=F.cut.crop,u=.02;
   if(e.shiftKey)crop(c.x,c.y,cl(c.x+c.w+d[0]*u,c.x+CROP_MIN,1),cl(c.y+c.h+d[1]*u,c.y+CROP_MIN,1));else{const x=cl(c.x+d[0]*u,0,1-c.w),y=cl(c.y+d[1]*u,0,1-c.h);crop(x,y,x+c.w,y+c.h)}}};
 chk.checked=!!F.cut.crop;chk.addEventListener('change',()=>{if(chk.checked)F.cut.crop={x:.15,y:.1,w:.7,h:.8};else delete F.cut.crop;frame(chk.checked);keep()});
 el.addEventListener('click',P.toggle);
 host.onclick=e=>{const x=e.target.closest('button');if(!x)return;
  if(x.id==='vt-play')P.toggle();
  else if(x.dataset.st){const k=x.dataset.st[0],d=x.dataset.st[1]==='+'?.1:-.1;set(k,(k==='a'?a:b)+d)}
  else if(x.id==='vt-reset'){a=0;b=len;delete F.cut.crop;chk.checked=false;frame(false);el.pause();el.currentTime=0;keep()}};
 vFrame(box,el,null);frame(chk.checked);draw();
}
async function vfSave(F,err){
 const it=F.it,old=it&&it.vid||{},val=k=>$('#vf-'+k).value.trim(),stop=(t,k)=>{err(t);const el=$(k);if(el)el.focus()};
 const url=F.src==='link'?vLink(val('url')):null;
 if(F.src==='link'&&!url){stop('Bitte die Adresse des Videos einfügen.','#vf-url');return}
 if(F.src==='file'&&F.file&&!F.ok){stop('Das Video wird noch geladen. Einen Moment bitte.');return}
 if(F.src==='file'&&!F.file&&old.src!=='file'){stop('Bitte zuerst ein Video wählen.','#vf-in');return}
 if(!val('title')){stop('Bitte einen Titel eingeben.','#vf-title');return}
 await vReshoot(F);if(VF!==F)return;
 const n={id:it?it.id:uid(),kind:'video',title:val('title'),cat:val('cat'),level:val('level'),players:val('players'),minutes:Math.max(1,num(val('min'),10)),desc:$('#vf-desc').value,points:ptsArr($('#vf-points').value),thumb:F.src==='file'?F.thumb:'',...(F.cover?{cover:F.cover}:{}),updated:Date.now()};
 if(F.src==='link')n.vid={src:'link',url};
 else if(!F.file){const {from,to,crop,...o}=old;n.vid={...o,dur:F.dur||old.dur||0,...F.cut}}
 else{const b=$('#vf-save'),t=b.textContent,id=vfKey();F.busy=true;b.disabled=true;b.textContent='Speichert …';
  const bad=await vfStore(id,F.file);F.busy=false;if(b.isConnected){b.disabled=false;b.textContent=t}
  if(VF!==F||!dlg.open){if(!bad)vdb.del(id);return}
  if(bad){err(bad);return}
  n.vid={src:'file',file:id,name:F.file.name||'Video',size:F.file.size,dur:F.dur,...F.cut}}
 if(JSON.stringify(n).length>240000){err('Beschreibung und Coaching-Punkte sind zu lang, oder die Zeichnung ist zu groß.');return}
 put('items',n);if(old.file&&!vfUsed(old.file))vdb.del(old.file);
 F.dirty=false;dlg.close();
 if(LF.kind!=='all'&&LF.kind!=='video')libKind('video');
 if(view==='bibliothek')renderLib();else if(view==='training')renderBlocks();
 toast(it?'Änderungen gespeichert':'Video in deiner Bibliothek gespeichert',{label:'Ansehen',fn:()=>openItem(n.id)});
}
