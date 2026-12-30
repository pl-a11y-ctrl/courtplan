// ---------- court designs: colours of the floor, its surroundings, the markings and the symbols on it
// A colour is '#rrggbb', or [light, dark] for a design that follows the colour scheme. paint and t3 may be null: no fill.
// lw: line width d(ünn) n(ormal) k(räftig); pk: planks 0 off, 1 subtle, 2 clear. The view only: plays keep no design.
const CD_KEYS=['floor','oob','paint','t3','lines','ink','def','free'];
const CD_MAX=12;
const COURTS=[
 // the standard: smoked glass, almost without colour, so that players, ball and lines stand out. In the page the floor lets
 // the light through and the three-point area glows towards its line (stylesheet, data-court-style=glas); these are its solid colours
 ['glas','Glas','Rauchglas, der Dreierbogen leuchtet',{floor:['#e9edf1','#1b1f24'],oob:['#d9dfe5','#111418'],paint:['#cfd7df','#2b3138'],t3:['#e1e6eb','#22272d'],lines:['#6f7a86','#a3aeba'],ink:['#14181d','#f3f5f7'],def:['#c0262f','#ff9b8f'],free:['#1546c8','#9cc7ff'],lw:'n',pk:0}],
 ['wood','Holz','Parkett, Zone petrol',{floor:['#e3c49b','#3b332c'],oob:['#cfae86','#29241f'],paint:['#2f6b7d','#25434d'],t3:null,lines:['#fdfaf3','#f3ede2'],ink:['#16161a','#f6f3ee'],def:['#cf2530','#ff9d8f'],free:['#1546c8','#9cc7ff'],lw:'n',pk:1}],
 ['ahorn','Ahorn hell','Helles Parkett, dunkle Linien',{floor:'#f2e3c8',oob:'#e2cba6',paint:'#dcc195',t3:null,lines:'#2b2a28',ink:'#16161a',def:'#c0262f',free:'#1546c8',lw:'d',pk:1}],
 ['blau','Blaue Zone','Parkett, Zone und Rand blau, Dreierbereich getönt',{floor:['#e4c99e','#6a543e'],oob:['#1f4e8c','#1a3d6b'],paint:['#1f4e8c','#1d467c'],t3:['#d6b687','#5d4936'],lines:'#ffffff',ink:['#16161a','#f6f3ee'],def:['#cf2530','#ff9d8f'],free:['#1546c8','#9cc7ff'],lw:'n',pk:1}],
 ['dunkel','Dunkles Holz','Dunkles Parkett, helle Figuren',{floor:'#6b4a31',oob:'#4a3222',paint:'#2c3136',t3:null,lines:'#f1e9dc',ink:'#f6f3ee',def:'#ff8a7a',free:'#8fc1ff',lw:'n',pk:2}],
 ['flat','Flach','Ruhig, ohne Dielen',{floor:['#f1efea','#34393f'],oob:['#e2dfd8','#2a2e33'],paint:['#dbe2e5','#3f4a52'],t3:null,lines:['#7d8187','#9aa1a8'],ink:['#16161a','#eef1f4'],def:['#cf2530','#ff7b72'],free:['#1546c8','#7fb0f5'],lw:'n',pk:0}],
 ['weiss','Whiteboard','Weiß, graue Linien',{floor:'#ffffff',oob:'#e6e9ed',paint:'#eef1f4',t3:null,lines:'#3b4148',ink:'#16161a',def:'#cf2530',free:'#1546c8',lw:'n',pk:0}],
 ['papier','Papier','Zum Drucken: keine Flächen, kräftige Linien',{floor:'#fbf8f1',oob:'#fbf8f1',paint:null,t3:null,lines:'#35393f',ink:'#16161a',def:'#c0262f',free:'#1546c8',lw:'k',pk:0}],
 ['kreide','Kreidetafel','Tafelgrün, Kreidefarben',{floor:'#2e4a3f',oob:'#5a3f2b',paint:'#365548',t3:null,lines:'#e9efe9',ink:'#f5f3ec',def:'#ff9b8f',free:'#ffd96a',lw:'n',pk:0}],
 ['blaupause','Blaupause','Blau mit hellen Linien',{floor:'#1f4f8a',oob:'#173f70',paint:'#2a5c9c',t3:null,lines:'#dfeaf8',ink:'#ffffff',def:'#ffb199',free:'#ffe07a',lw:'d',pk:0}],
 ['street','Streetball','Asphalt, rote Zone',{floor:'#4b5057',oob:'#3a3e44',paint:'#a9452b',t3:null,lines:'#f4f4f2',ink:'#ffffff',def:'#ffb0a3',free:'#8fd3ff',lw:'k',pk:0}],
 ['outdoor','Outdoor','Grüner Belag, roter Rand',{floor:'#2f7a55',oob:'#a9493a',paint:'#2a5c8a',t3:null,lines:'#f7f7f2',ink:'#ffffff',def:'#ffc7bd',free:'#ffe07a',lw:'n',pk:0}],
 ['nacht','Nacht','Dunkel und ruhig',{floor:'#24282e',oob:'#1a1d21',paint:'#2f3640',t3:null,lines:'#8e97a2',ink:'#eef1f4',def:'#ff7b72',free:'#7fb0f5',lw:'n',pk:0}]];
const CD_IDS=COURTS.map(c=>c[0]);
const cdHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
const cdLum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const cdCR=(a,b)=>{const x=cdLum(a),y=cdLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
// text and outline on a token of this colour: white or near-black, whichever reads better
const cdOn=h=>cdCR(h,'#ffffff')>=cdCR(h,'#16161a')?'#ffffff':'#16161a';
const cdDark=()=>HUD.theme==='dark'||(HUD.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
const cdNow=v=>Array.isArray(v)?v[cdDark()?1:0]:v;
const cdv=(v,f=x=>x)=>v==null?'transparent':Array.isArray(v)?`light-dark(${f(v[0])},${f(v[1])})`:f(v);
function cdVars(d){
 const light=f=>cdLum(f)>.75;
 return {'--floor':cdv(d.floor),'--wood':cdv(d.oob),'--paint':cdv(d.paint),'--t3':cdv(d.t3),'--cl':cdv(d.lines),'--ln':cdv(d.ink),'--def':cdv(d.def),'--free':cdv(d.free),
  '--ln-t':cdv(d.ink,cdOn),'--def-t':cdv(d.def,cdOn),
  // the selection ring and the glow under a chosen line: white, on very light floors the accent
  '--ring':cdv(d.floor,f=>light(f)?'var(--acc-l)':'#fff'),'--halo':cdv(d.floor,f=>light(f)?'color-mix(in srgb,var(--acc-l) 35%,transparent)':'#fff'),
  '--plank':cdv(d.floor,f=>d.pk?`rgb(0 0 0/${(d.pk*(cdLum(f)<.2?.13:.07)).toFixed(2)})`:'transparent'),
  '--clw':({d:.4,n:.55,k:.8})[d.lw]||.55};
}
function cdGet(id){
 const b=COURTS.find(c=>c[0]===id);if(b)return {id,name:b[1],info:b[2],own:false,...b[3]};
 const m=HUD.board.mine.find(x=>x.id===id);return m?{...m,own:true}:null;
}
const cdCur=()=>cdGet(HUD.board.court)||cdGet('glas');
const cdAll=()=>[...CD_IDS.map(cdGet),...HUD.board.mine.map(m=>({...m,own:true}))];
function cdApply(){const R=document.documentElement,v=cdVars(cdCur());for(const k in v)R.style.setProperty(k,String(v[k]));R.dataset.courtStyle=HUD.board.court}
// own designs from stored data: unknown fields are dropped, a wrong colour falls back to the design it came from
function cdValidMine(a){
 if(!Array.isArray(a))return [];const out=[],ids=new Set();
 for(const r of a){
  if(out.length>=CD_MAX)break;if(!r||typeof r!=='object'||Array.isArray(r))continue;
  if(typeof r.id!=='string'||!/^my[a-z0-9]{1,16}$/.test(r.id)||ids.has(r.id))continue;ids.add(r.id);
  const base=CD_IDS.includes(r.base)?r.base:'wood',B=COURTS.find(c=>c[0]===base)[3];
  const d={id:r.id,base,name:typeof r.name==='string'&&r.name.trim()?r.name.trim().slice(0,30):'Eigenes Design'};
  for(const k of CD_KEYS){const fb=Array.isArray(B[k])?B[k][0]:B[k];d[k]=(k==='paint'||k==='t3')&&r[k]===null?null:cdHex(r[k])||fb}
  d.lw=['d','n','k'].includes(r.lw)?r.lw:'n';d.pk=[0,1,2].includes(r.pk)?r.pk:1;out.push(d);
 }
 return out;
}
// an own design made from another one, with the colours it shows now
function cdCopy(d){
 const names=new Set(HUD.board.mine.map(m=>m.name));let n=1;while(names.has('Eigenes Design '+n))n++;
 const m={id:'my'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),base:d.own?d.base:d.id,name:d.own?(d.name.slice(0,22)+' (Kopie)'):'Eigenes Design '+n};
 for(const k of CD_KEYS)m[k]=d[k]==null?null:cdNow(d[k]);m.lw=d.lw;m.pk=d.pk;
 HUD.board.mine.push(m);HUD.board.court=m.id;return m;
}

// ---------- in the panel: tiles to choose, and an editor for colours and lines
let cdEdOpen=false;
function cdTile(d){
 const st=Object.entries(cdVars(d)).map(([k,x])=>k+':'+x).join(';'),pid='pkp-'+d.id;
 // a pattern takes its colours from where it is defined: each tile has its own planks
 return `<svg viewBox="8 -7 134 80" style="${esc(st)}" aria-hidden="true"><defs><pattern id="${pid}" width="6" height="44" patternUnits="userSpaceOnUse"><path class="pkl" d="M0 0V44M3 0V44M0 14H3M3 33H6" stroke-width=".4" fill="none"/></pattern></defs>`
  +courtMarkup('half').replace('url(#pk-half)',`url(#${pid})`)
  +`<g class="ln" style="color:var(--ln)"><path d="M114 56Q97 67 85 51" stroke-width="1.7"/><path class="ah" d="M0 0L-5.6-2.8L-5.6 2.8Z" transform="translate(85 51) rotate(-127)"/></g>`
  +`<g class="tk o" transform="translate(114 56)"><circle r="7" class="bd"/><text y="2.7" font-size="7.8">1</text></g><g transform="translate(60 36) scale(1.63)">${tokenMarkup({id:'cd',t:'d',n:'X1',x:0,y:0},false,defRot('half',[60,36])).replace(/ data-tk="[^"]*"/,'')}</g></svg>`;
}
const cdTileHtml=d=>`<label title="${esc(d.name+(d.info?' – '+d.info:''))}" data-cdt="${d.id}"><input type="radio" name="h-court" value="${d.id}"${d.id===HUD.board.court?' checked':''}>${cdTile(d)}<span>${esc(d.name)}</span></label>`;
const cdTiles=()=>cdAll().map(cdTileHtml).join('');
const cdNum=n=>n.toFixed(1).replace('.',',');
function cdWarn(d){
 if(!d.own)return '';
 const f=cdNow(d.floor),w=[],c=k=>cdNow(d[k]);
 for(const [k,n,min] of [['lines','Linien',1.5],['ink','Angriff und Pfeile',3],['def','Verteidigung',3],['free','Freihand',3]]){const r=cdCR(c(k),f);if(r<min)w.push(`${n} auf der Spielfläche (${cdNum(r)} : 1)`)}
 if(d.paint)for(const [k,n] of [['ink','Pfeile'],['def','Verteidigung']]){const r=cdCR(c(k),c('paint'));if(r<2)w.push(`${n} in der Zone (${cdNum(r)} : 1)`)}
 return w.length?'Schwer zu erkennen: '+w.join(', ')+'.':'';
}
function cdEditor(){
 const d=cdCur(),fb=cdNow(d.floor);
 const col=(k,label,opt)=>{const on=d[k]!=null,hex=on?cdNow(d[k]):(k==='t3'?fb:fb);
  return `<div class="hcol"><label class="hcolr"><input type="color" data-cd="${k}" value="${hex}"${on?'':' disabled'}><span>${label}</span></label>`
   +(opt?`<label class="hsw"><span class="sr">${opt}</span><input type="checkbox" role="switch" data-cd="${k}-on" aria-label="${opt}" title="${opt}"${on?' checked':''}></label>`:'')+`</div>`};
 const seg=(k,label,opts)=>`<div class="hfield" role="radiogroup" aria-labelledby="hl-cd-${k}"><span class="hl" id="hl-cd-${k}">${label}</span><div class="hseg">${opts.map(([v,t])=>`<label><input type="radio" name="h-cd-${k}" data-cd="${k}" value="${v}"${String(d[k])===String(v)?' checked':''}><span>${t}</span></label>`).join('')}</div></div>`;
 return (d.own?`<label class="hfield"><span class="hl">Name</span><input type="text" data-cd="name" maxlength="30" value="${esc(d.name)}"></label>`
   :`<p class="info">„${esc(d.name)}“ ist eine Vorlage. Sobald du etwas änderst, legt Courtplan ein eigenes Design an; die Vorlage bleibt.</p>`)
  +`<div class="hcols" role="group" aria-label="Farben">${col('floor','Spielfläche')}${col('oob','Rand')}${col('paint','Zone','Zone füllen')}${col('t3','Dreier&shy;bereich','Dreierbereich eigene Farbe')}${col('lines','Linien')}${col('ink','Angriff und Pfeile')}${col('def','Verteidigung')}${col('free','Freihand')}</div>`
  +seg('lw','Linienstärke',[['d','Dünn'],['n','Normal'],['k','Kräftig']])
  +seg('pk','Dielen',[[0,'Aus'],[1,'Dezent'],[2,'Deutlich']])
  +`<p class="hwarn" id="cd-warn" aria-live="polite">${cdWarn(d)}</p>`
  +`<div class="row"><button class="btn" data-hact="cd-copy">${ic('copy',18)}Als neues Design kopieren</button>${d.own?`<button class="btn ghost danger" data-hact="cd-del">${ic('trash',18)}Löschen</button>`:''}</div>`;
}
function cdPanel(){
 return `<div class="hfield" role="radiogroup" aria-labelledby="hl-court"><span class="hl" id="hl-court">Design <small>– gilt für Tafel, Bibliothek, Training und Mini-Tafel im Video</small></span><div class="hpre hcd" id="cd-tiles">${cdTiles()}</div></div>`
  +`<details class="hcde" id="cd-ed"${cdEdOpen?' open':''}><summary>Farben und Linien anpassen</summary><div class="hcdb" id="cd-edb">${cdEditor()}</div></details>`;
}
function cdRefresh(full){
 const d=cdCur(),t=$(`#cd-tiles [data-cdt="${CSS.escape(d.id)}"]`);
 if(full||!t){const T=$('#cd-tiles');if(T)T.innerHTML=cdTiles()}else{t.outerHTML=cdTileHtml(d)}
 const w=$('#cd-warn');if(w)w.textContent=cdWarn(d);
}
function cdEditorAgain(){
 const b=$('#cd-edb');if(!b)return;const a=document.activeElement,f=b.contains(a)?(a.dataset.cd?`[data-cd="${a.dataset.cd}"]${a.type==='radio'?`[value="${CSS.escape(a.value)}"]`:''}`:a.dataset.hact?`[data-hact="${a.dataset.hact}"]`:null):null;
 b.innerHTML=cdEditor();const n=f&&b.querySelector(f);if(n)n.focus({preventScroll:true});
}
function cdPick(id){
 if(!cdGet(id))return;HUD.board.court=id;cdApply();hudSave();cdEditorAgain();$('#cd-warn')&&($('#cd-warn').textContent=cdWarn(cdCur()));
 hudSay(`Spielfeld: ${cdCur().name}`);
}
// every change to a template first makes an own copy of it; colours change live while the picker is open, and are saved when it closes
function cdInput(t,commit){
 const k=t.dataset.cd;let d=cdCur(),made=false;
 if(!d.own){
  if(HUD.board.mine.length>=CD_MAX){toast(`Höchstens ${CD_MAX} eigene Designs – lösche eines, um ein neues anzulegen`);cdEditorAgain();return}
  d={...cdCopy(d),own:true};made=true;
 }
 const m=HUD.board.mine.find(x=>x.id===d.id);
 if(k==='name'){m.name=t.value.trim().slice(0,30)||'Eigenes Design';const s=$(`#cd-tiles [data-cdt="${CSS.escape(m.id)}"] span`);if(s)s.textContent=m.name;if(commit)hudSave();return}
 if(k.endsWith('-on')){const c=k.slice(0,-3),inp=t.closest('.hcol').querySelector('input[type=color]');m[c]=t.checked?cdHex(inp.value):null;inp.disabled=!t.checked}
 else if(k==='lw')m.lw=t.value;else if(k==='pk')m.pk=Number(t.value);else if(CD_KEYS.includes(k))m[k]=cdHex(t.value)||m[k];
 cdApply();cdRefresh(made);
 if(made&&!commit)cdMade=true;
 if(commit){hudSave();if(made||cdMade){cdMade=false;cdEditorAgain();hudSay(`${m.name} angelegt`)}}
}
let cdMade=false;
function cdCopyNow(){
 if(HUD.board.mine.length>=CD_MAX){toast(`Höchstens ${CD_MAX} eigene Designs – lösche eines, um ein neues anzulegen`);return}
 const m=cdCopy(cdCur());cdEdOpen=true;cdApply();hudSave();hudPanel();const n=$('#cd-edb [data-cd="name"]');if(n){n.focus();n.select()}hudSay(`${m.name} angelegt`);
}
function cdDel(){
 const d=cdCur();if(!d.own)return;const i=HUD.board.mine.findIndex(m=>m.id===d.id),m=HUD.board.mine[i];
 HUD.board.mine.splice(i,1);HUD.board.court=m.base;cdApply();hudSave();hudPanel();
 const r=$(`#cd-tiles input[value="${m.base}"]`);if(r)r.focus();
 toast(`„${m.name}“ gelöscht`,{label:'Rückgängig',fn:()=>{HUD.board.mine.splice(Math.min(i,HUD.board.mine.length),0,m);HUD.board.court=m.id;cdApply();hudSave();if(!$('#hud').hidden)hudPanel()}});
}
