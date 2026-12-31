// ---------- the court: colours of the floor, its surroundings, the markings and the symbols on it
// A colour is [light, dark], or '#rrggbb' for both. paint and t3 may be null: no fill.
// lw: line width d(ünn) n(ormal) k(räftig); pk: planks 0 off, 1 subtle, 2 clear. The view only: plays keep no colours.
const CD_KEYS=['floor','oob','paint','t3','lines','ink','def','free'];
const CD_MAX=12;
// smoked glass, almost without colour, so that players, ball and lines stand out. In the page the floor lets the light
// through and the three-point area glows towards its line (stylesheet, data-court-style=glas); these are its solid colours
const GLAS={floor:['#e9edf1','#1b1f24'],oob:['#d9dfe5','#111418'],paint:['#cfd7df','#2b3138'],t3:['#e1e6eb','#22272d'],lines:['#6f7a86','#a3aeba'],ink:['#14181d','#f3f5f7'],def:['#c0262f','#ff9b8f'],free:['#1546c8','#9cc7ff'],lw:'n',pk:0};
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
// own colours: board.court names the set in use, 'glas' is the court as it comes
function cdGet(id){const m=HUD.board.mine.find(x=>x.id===id);return m?{...m,own:true}:id==='glas'?{id,own:false,...GLAS}:null}
const cdCur=()=>cdGet(HUD.board.court)||cdGet('glas');
const cdPair=v=>Array.isArray(v)?[...v]:[v,v];
// the court stays glass until one of its surfaces gets another colour in the scheme that shows
const cdGlass=d=>['floor','oob','paint','t3'].every(k=>cdNow(d[k])===cdNow(GLAS[k]))&&!d.pk;
function cdApply(){const R=document.documentElement,d=cdCur(),v=cdVars(d);for(const k in v)R.style.setProperty(k,String(v[k]));R.dataset.courtStyle=cdGlass(d)?'glas':'eigen'}
// own colours from stored data: unknown fields are dropped, a wrong colour falls back to the standard
function cdValidMine(a){
 if(!Array.isArray(a))return [];const out=[],ids=new Set(),col=v=>Array.isArray(v)?(v.length===2&&v.every(cdHex)?v.map(cdHex):null):cdHex(v);
 for(const r of a){
  if(out.length>=CD_MAX)break;if(!r||typeof r!=='object'||Array.isArray(r))continue;
  if(typeof r.id!=='string'||!/^my[a-z0-9]{1,16}$/.test(r.id)||ids.has(r.id))continue;ids.add(r.id);
  const d={id:r.id};
  for(const k of CD_KEYS)d[k]=(k==='paint'||k==='t3')&&r[k]===null?null:col(r[k])||[...GLAS[k]];
  d.lw=['d','n','k'].includes(r.lw)?r.lw:'n';d.pk=[0,1,2].includes(r.pk)?r.pk:0;out.push(d);
 }
 return out;
}

// ---------- in the panel: light or dark as pictures of the court, and an editor for colours and lines
let cdEdOpen=false;
function cdTile(d,mode='light',id=mode){
 const st=Object.entries(cdVars(d)).map(([k,x])=>k+':'+x).join(';')+';color-scheme:'+mode,pid='pkp-'+id;
 // a pattern takes its colours from where it is defined: each picture has its own planks
 return `<svg viewBox="8 -7 134 80" style="${esc(st)}" aria-hidden="true"><defs><pattern id="${pid}" width="6" height="44" patternUnits="userSpaceOnUse"><path class="pkl" d="M0 0V44M3 0V44M0 14H3M3 33H6" stroke-width=".4" fill="none"/></pattern></defs>`
  +courtMarkup('half').replace('url(#pk-half)',`url(#${pid})`)
  +`<g class="ln" style="color:var(--ln)"><path d="M114 56Q97 67 85 51" stroke-width="1.7"/><path class="ah" d="M0 0L-5.6-2.8L-5.6 2.8Z" transform="translate(85 51) rotate(-127)"/></g>`
  +`<g class="tk o" transform="translate(114 56)"><circle r="7" class="bd"/><text y="2.7" font-size="7.8">1</text></g><g transform="translate(60 36) scale(1.63)">${tokenMarkup({id:'cd',t:'d',n:'X1',x:0,y:0},false,defRot('half',[60,36])).replace(/ data-tk="[^"]*"/,'')}</g></svg>`;
}
const cdTiles=()=>{const d=cdCur();return [['light','Hell'],['dark','Dunkel'],['system','Wie System']].map(([v,n])=>`<label><input type="radio" name="h-theme" data-k="theme" value="${v}"${HUD.theme===v?' checked':''}><span class="hth">${v==='system'?cdTile(d,'light','sl')+cdTile(d,'dark','sd'):cdTile(d,v)}</span><span>${n}</span></label>`).join('')};
const cdNum=n=>n.toFixed(1).replace('.',',');
function cdWarn(d){
 if(!d.own)return '';
 const f=cdNow(d.floor),w=[],c=k=>cdNow(d[k]);
 for(const [k,n,min] of [['lines','Linien',1.5],['ink','Angriff und Pfeile',3],['def','Verteidigung',3],['free','Freihand',3]]){const r=cdCR(c(k),f);if(r<min)w.push(`${n} auf der Spielfläche (${cdNum(r)} : 1)`)}
 if(d.paint)for(const [k,n] of [['ink','Pfeile'],['def','Verteidigung']]){const r=cdCR(c(k),c('paint'));if(r<2)w.push(`${n} in der Zone (${cdNum(r)} : 1)`)}
 return w.length?'Schwer zu erkennen: '+w.join(', ')+'.':'';
}
function cdEditor(){
 const d=cdCur(),fb=cdNow(d.floor),[now,oth]=cdDark()?['dunkle','helle']:['helle','dunkle'];
 const col=(k,label,opt)=>{const on=d[k]!=null,hex=on?cdNow(d[k]):fb;
  return `<div class="hcol"><label class="hcolr"><input type="color" data-cd="${k}" value="${hex}"${on?'':' disabled'}><span>${label}</span></label>`
   +(opt?`<label class="hsw"><span class="sr">${opt}</span><input type="checkbox" role="switch" data-cd="${k}-on" aria-label="${opt}" title="${opt}"${on?' checked':''}></label>`:'')+`</div>`};
 const seg=(k,label,opts)=>`<div class="hfield" role="radiogroup" aria-labelledby="hl-cd-${k}"><span class="hl" id="hl-cd-${k}">${label}</span><div class="hseg">${opts.map(([v,t])=>`<label><input type="radio" name="h-cd-${k}" data-cd="${k}" value="${v}"${String(d[k])===String(v)?' checked':''}><span>${t}</span></label>`).join('')}</div></div>`;
 return `<p class="info">Du änderst die Farben für die <b>${now}</b> Ansicht. Die ${oth} Ansicht behält ihre eigenen. Alles gilt für Tafel, Bibliothek, Training und Video.</p>`
  +`<div class="hcols" role="group" aria-label="Farben">${col('floor','Spielfläche')}${col('oob','Rand')}${col('paint','Zone','Zone füllen')}${col('t3','Dreier&shy;bereich','Dreierbereich eigene Farbe')}${col('lines','Linien')}${col('ink','Angriff und Pfeile')}${col('def','Verteidigung')}${col('free','Freihand')}</div>`
  +seg('lw','Linienstärke',[['d','Dünn'],['n','Normal'],['k','Kräftig']])
  +seg('pk','Dielen',[[0,'Aus'],[1,'Dezent'],[2,'Deutlich']])
  +`<p class="hwarn" id="cd-warn" aria-live="polite">${cdWarn(d)}</p>`
  +(d.own?`<div class="row"><button class="btn" data-hact="cd-reset">Farben und Linien zurücksetzen</button></div>`:'');
}
function cdPanel(){
 return `<div class="hfield" role="radiogroup" aria-labelledby="hl-theme"><span class="hl" id="hl-theme">Hell oder dunkel</span><div class="hpre hcd" id="cd-tiles">${cdTiles()}</div></div>`
  +`<details class="hcde" id="cd-ed"${cdEdOpen?' open':''}><summary>Farben und Linien anpassen</summary><div class="hcdb" id="cd-edb">${cdEditor()}</div></details>`;
}
function cdRefresh(){
 const T=$('#cd-tiles');if(T&&!T.contains(document.activeElement))T.innerHTML=cdTiles();
 const w=$('#cd-warn');if(w)w.textContent=cdWarn(cdCur());
}
function cdEditorAgain(){
 const b=$('#cd-edb');if(!b)return;const a=document.activeElement,f=b.contains(a)&&a.dataset.cd?`[data-cd="${a.dataset.cd}"]${a.type==='radio'?`[value="${CSS.escape(a.value)}"]`:''}`:null;
 b.innerHTML=cdEditor();const n=f&&b.querySelector(f);if(n)n.focus({preventScroll:true});
}
// the first change makes a set of own colours; a colour changes for the scheme that shows, line width and planks for both.
// Colours change live while the picker is open, and are saved when it closes
function cdInput(t,commit){
 const k=t.dataset.cd;let m=HUD.board.mine.find(x=>x.id===HUD.board.court);
 if(!m){m={id:'my'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),...clone(GLAS)};if(HUD.board.mine.length>=CD_MAX)HUD.board.mine.shift();HUD.board.mine.push(m);HUD.board.court=m.id}
 if(k.endsWith('-on')){const c=k.slice(0,-3);m[c]=t.checked?[...GLAS[c]]:null}
 else if(k==='lw')m.lw=t.value;else if(k==='pk')m.pk=Number(t.value);
 else if(CD_KEYS.includes(k)){const v=cdPair(m[k]??GLAS[k]);v[cdDark()?1:0]=cdHex(t.value)||cdNow(v);m[k]=v}
 cdApply();cdRefresh();
 if(commit){hudSave();cdEditorAgain()}
}
function cdReset(){
 const i=HUD.board.mine.findIndex(m=>m.id===HUD.board.court);if(i<0)return;const m=HUD.board.mine[i],show=()=>{cdApply();hudSave();if(!$('#hud').hidden)hudPanel()};
 HUD.board.mine.splice(i,1);HUD.board.court='glas';show();const s=$('#cd-ed>summary');if(s)s.focus();
 toast('Farben und Linien zurückgesetzt',{label:'Rückgängig',fn:()=>{HUD.board.mine.push(m);HUD.board.court=m.id;show()}});
}
// „Wie System“: the device changes between light and dark
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(HUD.theme!=='system')return;cdApply();cdRefresh();cdEditorAgain()});
