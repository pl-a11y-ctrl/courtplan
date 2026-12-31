// ---------- video library: entries of the kind „video“ in the library, for what cannot be drawn on the board.
// An entry holds the details, a small picture and vid = {src:'file',file,name,size,dur} or {src:'link',url}.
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
 return v.src==='file'&&ioId(v.file)?{src:'file',file:v.file,name:ioStr(v.name,300),size:Math.max(0,ioNum(v.size,0)),dur:Math.max(0,ioNum(v.dur,0))}:null}

// the small picture of any entry: the diagram, or the video's picture
const thumbHTML=it=>{if(!isVid(it))return diagramSVG(it.diagram,0,true);const v=it.vid||{};
 return `<span class="vth">${it.thumb?`<img src="${esc(it.thumb)}" alt="" decoding="async">`:`<span class="vph">${ic('film',28)}<small>${esc(v.src==='link'?vHost(v.url):'Video')}</small></span>`}<i>${ic('play',18)}</i>${v.dur?`<b>${mmss(Math.round(v.dur))}</b>`:''}</span>`};

// the player: a file plays right here, a link opens at its own site. One object URL per player, given back by vpOff
function vpOff(host){const v=host&&$('video',host);if(v){v.pause();if(v._u)URL.revokeObjectURL(v._u);v._u='';v.removeAttribute('src');v.load()}}
async function vpOn(host,it,muted){
 vpOff(host);const v=it.vid||{};
 if(v.src==='link'){host.innerHTML=`<div class="vmsg">${it.thumb?'':ic('film',34)}<p>Dieses Video liegt bei ${esc(vHost(v.url))} und braucht Internet.</p><a class="btn pri" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${ic('play')}Video öffnen</a></div>`;return false}
 host.innerHTML=`<video controls playsinline loop preload="metadata" aria-label="${esc(it.title||'Video')}"${it.thumb?` poster="${esc(it.thumb)}"`:''}></video>`;
 const el=$('video',host),b=await vdb.get(v.file);if(!el.isConnected)return false;
 if(!b){host.innerHTML=`<div class="vmsg">${ic('film',34)}<p>Die Videodatei${v.name?` „${esc(v.name)}“`:''} liegt nicht auf diesem Gerät.</p><label class="btn vpick">${ic('upload')}Datei wählen<input type="file" class="sr" accept="video/*,.mp4,.webm,.mov,.m4v" data-refile></label></div>`;
  $('[data-refile]',host).addEventListener('change',e=>{const f=e.target.files[0];if(f)vRefile(it,f,()=>vpOn(host,findItem(it.id)||it,muted))});return false}
 el.muted=!!muted;el._u=URL.createObjectURL(b);el.src=el._u;return true;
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
 if(ctl)$('#m-loop').addEventListener('change',e=>{const v=$('video',host);if(v)v.loop=e.target.checked});
 showDlg();
}

// ---------- add or change a video
let VF=null;
function openVForm(it,file){
 stopM();vpOff(dlg);
 const v=it&&it.vid||{},m=it||{title:'',cat:VCATS[0],level:'U10',players:'',minutes:10,desc:'',points:[]};
 const F=VF={it,src:v.src||'file',file:null,thumb:it&&it.thumb||'',dur:v.dur||0,ok:false,busy:false,dirty:false};
 dlg.setAttribute('aria-label',it?'Video bearbeiten':'Video hinzufügen');
 dlg.innerHTML=`<div class="mh"><div><h2>${it?'Video bearbeiten':'Video hinzufügen'}</h2><p class="info">Für alles, was sich nicht zeichnen lässt: Wurftechnik, Beinarbeit, Ballhandling …</p></div><button class="btn icon ghost" data-close aria-label="Schließen">${ic('x')}</button></div>
 <div class="mb"><div class="mg vf"><div class="sv">
  <div class="seg" role="group" aria-label="Woher kommt das Video?"><button data-src="file">Eigene Datei</button><button data-src="link">Link</button></div>
  <div id="vf-file" class="sv"><div class="mstage vst" id="vf-prev"></div>
   <div class="row"><label class="btn vpick">${ic('upload')}<span id="vf-pick"></span><input type="file" id="vf-in" class="sr" accept="video/*,.mp4,.webm,.mov,.m4v"></label><button class="btn" id="vf-shot" hidden>${ic('image')}Dieses Bild als Vorschau</button></div>
   <p class="info">Das Video bleibt auf diesem Gerät und läuft auch ohne Internet.</p></div>
  <div id="vf-link" class="sv"><label>Adresse des Videos<input id="vf-url" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(v.url||'')}"></label>
   <p class="info">Zum Beispiel von YouTube, TikTok oder Instagram. Das Video öffnet sich dort und braucht Internet.</p></div>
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
 const show=()=>{$$('[data-src]',dlg).forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===F.src));$('#vf-file').hidden=F.src!=='file';$('#vf-link').hidden=F.src!=='link';$('#vf-pick').textContent=F.ok?'Anderes Video wählen':'Video wählen oder aufnehmen'};
 const none=()=>{vpOff(prev);prev.innerHTML=`<div class="vmsg">${ic('film',34)}<p>Noch kein Video gewählt</p></div>`;$('#vf-shot').hidden=true;F.ok=false;show()};
 // plays the file to see whether this browser can show it, and takes a picture near the start
 const load=(b,fresh)=>{
  vpOff(prev);prev.innerHTML='<video controls playsinline muted preload="auto" aria-label="Vorschau"></video>';const el=$('video',prev);el.muted=true;
  const bad=()=>{if(!el.isConnected||!el._u)return;F.file=null;none();err('Dieser Browser kann das Video nicht abspielen. Speichere es als MP4 und wähle es noch einmal.')};
  el.onerror=bad;
  el.onloadeddata=()=>{if(!el.videoWidth){bad();return}el.onloadeddata=null;F.ok=true;F.dur=Number.isFinite(el.duration)?el.duration:0;$('#vf-shot').hidden=false;show();
   if(fresh||!F.thumb){el.onseeked=()=>{el.onseeked=null;F.thumb=vShot(el)};el.currentTime=Math.min(1,F.dur*.2||0)}};
  el._u=URL.createObjectURL(b);el.src=el._u;el.load()};
 const take=f=>{if(F.busy)return;err('');if(!isVideoFile(f)){err('Das ist keine Videodatei.');return}F.src='file';F.file=f;F.dirty=true;F.thumb='';F.ok=false;show();load(f,true)};
 none();
 if(v.src==='file')vdb.get(v.file).then(b=>{if(VF===F&&!F.file&&b&&prev.isConnected)load(b,false)});
 if(file)take(file);
 $('#vf-in').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)take(f)});
 dlg.oninput=()=>{F.dirty=true;err('')};
 dlg.onclick=e=>{const b=e.target.closest('button');if(!b||F.busy)return;
  if(b.hasAttribute('data-close'))dlg.close();
  else if(b.dataset.src){F.src=b.dataset.src;const el=$('video',prev);if(el)el.pause();err('');show()}
  else if(b.id==='vf-shot'){const el=$('video',prev);if(el){el.pause();F.thumb=vShot(el)||F.thumb;F.dirty=true;toast('Vorschaubild übernommen')}}
  else if(b.id==='vf-save')vfSave(F,err)};
 showDlg();if(!file)$(it?'#vf-title':'[data-src=file]',dlg).focus();
}
function vShot(el){try{const k=Math.min(1,480/Math.max(el.videoWidth,el.videoHeight)),c=document.createElement('canvas');c.width=Math.round(el.videoWidth*k);c.height=Math.round(el.videoHeight*k);c.getContext('2d').drawImage(el,0,0,c.width,c.height);return vThumbOk(c.toDataURL('image/jpeg',.72))}catch(e){return ''}}
async function vfSave(F,err){
 const it=F.it,old=it&&it.vid||{},val=k=>$('#vf-'+k).value.trim(),stop=(t,k)=>{err(t);const el=$(k);if(el)el.focus()};
 const url=F.src==='link'?vLink(val('url')):null;
 if(F.src==='link'&&!url){stop('Bitte die Adresse des Videos einfügen.','#vf-url');return}
 if(F.src==='file'&&F.file&&!F.ok){stop('Das Video wird noch geladen. Einen Moment bitte.');return}
 if(F.src==='file'&&!F.file&&old.src!=='file'){stop('Bitte zuerst ein Video wählen.','#vf-in');return}
 if(!val('title')){stop('Bitte einen Titel eingeben.','#vf-title');return}
 const n={id:it?it.id:uid(),kind:'video',title:val('title'),cat:val('cat'),level:val('level'),players:val('players'),minutes:Math.max(1,num(val('min'),10)),desc:$('#vf-desc').value,points:ptsArr($('#vf-points').value),thumb:F.src==='file'?F.thumb:'',updated:Date.now()};
 if(F.src==='link')n.vid={src:'link',url};
 else if(!F.file)n.vid={...old,dur:F.dur||old.dur||0};
 else{const b=$('#vf-save'),t=b.textContent,id=vfKey();F.busy=true;b.disabled=true;b.textContent='Speichert …';
  const bad=await vfStore(id,F.file);F.busy=false;if(b.isConnected){b.disabled=false;b.textContent=t}
  if(VF!==F||!dlg.open){if(!bad)vdb.del(id);return}
  if(bad){err(bad);return}
  n.vid={src:'file',file:id,name:F.file.name||'Video',size:F.file.size,dur:F.dur}}
 if(JSON.stringify(n).length>240000){err('Beschreibung und Coaching-Punkte sind zu lang.');return}
 put('items',n);if(old.file&&!vfUsed(old.file))vdb.del(old.file);
 F.dirty=false;dlg.close();
 if(LF.kind!=='all'&&LF.kind!=='video')libKind('video');
 if(view==='bibliothek')renderLib();else if(view==='training')renderBlocks();
 toast(it?'Änderungen gespeichert':'Video in deiner Bibliothek gespeichert',{label:'Ansehen',fn:()=>openItem(n.id)});
}
