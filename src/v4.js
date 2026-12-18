// ---------- the pipette: the floor's and the lines' colours picked in the video. The detection then takes as line
// pixels only what lies between these colours (thin, with floor beside it), and the colours are followed through the
// video: every picture adapts them to its light, and after each sure fit they are measured where the court says
// floor and line (a painted zone of its own colour is added on the way).
let vColCv=null;
const vRgb=c=>`rgb(${c.map(v=>Math.round(v)).join(' ')})`;
// in the form the worker takes: floor colours (picked, then those added on the way), line colour, tolerance
function vPalOpts(p){if(p===undefined)p=VS.it&&VS.it.calib.pal;return p&&p.f&&p.f.length&&p.l?{f:p.f.concat(p.fa||[]).slice(0,4).map(c=>c.slice()),l:p.l.slice(),t:p.t||1}:null}
function vPalValid(p){
 const col=c=>Array.isArray(c)&&c.length===3&&c.every(v=>Number.isFinite(+v))?c.map(v=>clampN(Math.round(+v),0,255)):null;
 if(!p||typeof p!=='object')return null;const f=(Array.isArray(p.f)?p.f:[]).map(col).filter(Boolean).slice(0,3),l=col(p.l);if(!f.length||!l)return null;
 const fa=(Array.isArray(p.fa)?p.fa:[]).map(col).filter(Boolean).slice(0,4-f.length);
 return {f,l,t:clampN(+p.t||1,.6,1.8),...(fa.length?{fa}:{})};
}
const vPalName=(p,i)=>i?`Bodenfarbe ${i+1}`:'Bodenfarbe';
function vSwatches(p){
 if(!p)return '';
 return p.f.map((c,i)=>`<i class="vsw" style="--c:${vRgb(c)}" title="${vPalName(p,i)}"></i>`).join('')
  +(p.fa||[]).map(c=>`<i class="vsw auto" style="--c:${vRgb(c)}" title="Bodenfarbe, automatisch ergänzt (z. B. die Zone)"></i>`).join('')
  +`<i class="vsw ln" style="--c:${vRgb(p.l)}" title="Linienfarbe"></i>`;
}
function vPalShow(){
 const p=VS.it&&VS.it.calib.pal,s=$('#v-sws');if(!s)return;
 s.innerHTML=vSwatches(p);s.hidden=!p;s.setAttribute('aria-label',p?`Gewählte Farben: ${p.f.length+(p.fa||[]).length} Boden, 1 Linie`:'');
 $('#v-palx').hidden=!p;const b=$('#v-pip');b.lastChild.textContent=p?'Farben ändern':'Farben wählen';
}

// --- picking
function vColStart(){
 if(!VS.it||!(vv.readyState>=2)){toast('Das Video lädt noch');return}
 vPause();vCalCancel(true);
 // on small screens the side panel lies over the video: close it, the taps go into the picture
 const sd=$('#side-video');if(sd.classList.contains('open')&&getComputedStyle(sd).position==='fixed'){sd.classList.remove('open');$('#vside-tog').setAttribute('aria-expanded','false')}
 const old=VS.it.calib.pal?clone(VS.it.calib.pal):null;
 VS.mode='col';VS.col={at:old?null:'f0',pal:old?clone(old):null,old,pts:[],view:null,busy:false,warn:'',gen:0,hover:null};
 $('#vask').hidden=true;vsv.classList.add('pip');vColBar();vDraw();if(old)vColView();
 // the picture and the bar below it in view (on a phone the button sits far below the video)
 const st=$('#vstage').getBoundingClientRect(),hb=$('.top').getBoundingClientRect().bottom;if(st.top<hb||st.bottom>innerHeight)scrollBy({top:st.top-hb-8,behavior:rmo()?'auto':'smooth'});
 else $('#vcol').scrollIntoView({block:'nearest',behavior:rmo()?'auto':'smooth'});
}
function vColBar(){
 const c=VS.col,bar=$('#vcol');bar.hidden=VS.mode!=='col'||!c;if(bar.hidden)return;const p=c.pal,done=!!(p&&p.l);
 $('#vcol-t').textContent=c.at==='f0'?(done?'Tippe auf eine freie Stelle des Hallenbodens.':'Pipette, Schritt 1 von 2: Tippe auf den Hallenboden – eine freie Stelle ohne Linien und Spieler.')
  :c.at==='l'?(done?'Tippe genau auf eine Feldlinie.':'Schritt 2 von 2: Tippe jetzt genau auf eine Feldlinie, am besten dort, wo sie breit zu sehen ist.')
  :c.at?'Tippe auf die weitere Bodenfarbe, zum Beispiel die Zone.'
  :c.busy?'Vorschau wird berechnet…'
  :c.warn||`Pink: Hier sieht die Erkennung Feldlinien. Fehlen welche, die Toleranz erhöhen oder eine weitere Bodenfarbe wählen (z. B. die Zone). Eine Farbe oben antippen wählt sie neu.`;
 const sw=(k,col,lab,ln)=>`<button class="vsw${ln?' ln':''}${c.at===k?' on':''}" data-vci="${k}" style="--c:${col?vRgb(col):'transparent'}" aria-label="${lab} neu wählen" aria-pressed="${c.at===k}" title="${lab} – antippen, um sie neu zu wählen"></button>`;
 $('#vcol-sws').innerHTML=p?p.f.map((col,i)=>sw('f'+i,col,vPalName(p,i))).join('')+(p.l?sw('l',p.l,'Linienfarbe',true):''):'';
 $('#vcol-tolw').hidden=!done;$('#vcol-tol').value=p&&p.t||1;$('#vcol-tolv').textContent=Math.round((p&&p.t||1)*100)+' %';
 const more=done&&c.at==='f'+p.f.length,mb=$('#vcol-more');mb.hidden=!done||p.f.length>=3||!!c.at&&!more;mb.setAttribute('aria-pressed',more);
 $('#vcol-ok').disabled=!done||!!c.at;
}
// the pixels around q (video pixels) as a small picture, and the pipette's colour there
function vColPick(q,kind,r){
 const x0=Math.round(q[0]*VS.vw),y0=Math.round(q[1]*VS.vh),sx=clampN(x0-r,0,VS.vw-1),sy=clampN(y0-r,0,VS.vh-1),sw=Math.min(VS.vw,x0+r+1)-sx,sh=Math.min(VS.vh,y0+r+1)-sy;
 if(sw<1||sh<1)return null;const cv=vColCv||(vColCv=document.createElement('canvas'));cv.width=sw;cv.height=sh;const x=cv.getContext('2d',{willReadFrequently:true});
 try{x.drawImage(vv,sx,sy,sw,sh,0,0,sw,sh);const d=x.getImageData(0,0,sw,sh);return vLocal().palPick({data:d.data,width:sw,height:sh},x0-sx,y0-sy,kind,kind==='line'?VS.col.pal.f:null,r)}catch(e){return null}
}
const vColR=line=>Math.max(3,Math.round((line?6:4)*Math.max(VS.vw,VS.vh)/640));
function vColAt(){const c=VS.col;return c.at||(c.pal&&c.pal.f.length&&!c.pal.l?'l':null)}
function vColDown(e){
 const uv=vEvtUV(e);if(!uv||uv[0]<0||uv[1]<0||uv[0]>1||uv[1]>1)return;
 if(!vColAt()){toast('Zum neu Wählen oben eine Farbe antippen oder „Weitere Bodenfarbe“');return}
 VS.drag={k:'col',el:vsv};vsv.setPointerCapture(e.pointerId);e.preventDefault();vColMove(e);
}
function vColMove(e){const uv=vEvtUV(e);if(!uv||!VS.col)return;const q=[clampN(uv[0],0,1),clampN(uv[1],0,1)];VS.col.hover=q;vColLoupe(e,q)}
// the loupe: the pixels big, the pipette's circle, and the colour that a tap here takes
function vColLoupe(e,q){
 const c=VS.col,at=vColAt();if(!at){$('#vloupe').hidden=true;return}
 const L=$('#vloupe'),st=$('#vstage').getBoundingClientRect(),x=L.getContext('2d'),S=180,line=at==='l',r=vColR(line),z=clampN(S*.36/r,2,9),src=S/z;
 L.hidden=false;x.imageSmoothingEnabled=false;x.fillStyle='#000';x.fillRect(0,0,S,S);
 try{x.drawImage(vv,q[0]*VS.vw-src/2,q[1]*VS.vh-src/2,src,src,0,0,S,S)}catch(_){}
 x.strokeStyle='rgb(255 255 255/.9)';x.lineWidth=1.5;x.beginPath();x.arc(S/2,S/2,r*z,0,2*Math.PI);x.stroke();
 x.strokeStyle='#ffd400';x.lineWidth=2;x.beginPath();x.moveTo(S/2-10,S/2);x.lineTo(S/2+10,S/2);x.moveTo(S/2,S/2-10);x.lineTo(S/2,S/2+10);x.stroke();
 const pk=vColPick(q,line?'line':'floor',r);
 if(pk){x.fillStyle=vRgb(pk.c);x.fillRect(S/2-26,S-44,52,26);x.strokeStyle='#fff';x.lineWidth=3;x.strokeRect(S/2-26,S-44,52,26)}
 let lx=e.clientX-st.left-75,ly=e.clientY-st.top-190;if(ly<4)ly=e.clientY-st.top+40;L.style.left=clampN(lx,4,st.width-154)+'px';L.style.top=clampN(ly,4,Math.max(4,st.height-154))+'px';
}
function vColUp(){
 const c=VS.col,q=c&&c.hover;$('#vloupe').hidden=true;if(!c||!q)return;c.hover=null;
 const at=vColAt();if(!at)return;const line=at==='l',pk=vColPick(q,line?'line':'floor',vColR(line));
 if(!pk){toast('Die Farbe ließ sich hier nicht lesen');return}
 const p=c.pal||(c.pal={f:[],l:null,t:1}),gd=(a,b)=>vLocal().gdist(a,b);
 if(line){
  if(pk.contrast<35){toast('Hier hebt sich kaum eine Linie vom Boden ab – bitte genau auf eine Feldlinie tippen');return}
  p.l=pk.c;
 }else{
  const i=+at.slice(1);
  if(p.l&&gd(p.l,pk.c)<35){toast('Diese Farbe ist kaum von der Linienfarbe zu unterscheiden – bitte eine freie Bodenstelle antippen');return}
  p.f[i]=pk.c;
 }
 c.pts=c.pts.filter(x=>x.at!==at).concat([{at,q}]);c.at=p.l?null:'l';
 c.warn=!line&&pk.spread>18?'Die Stelle war unruhig (Linie oder Spieler in der Nähe?). Wenn die Vorschau Lücken hat: eine freie Bodenfläche antippen.':'';
 vColBar();vDraw();if(p.l)vColView();
}
// preview: the detection's line pixels with these colours, on the current picture
function vColView(){
 const c=VS.col;if(!c||!c.pal||!c.pal.l||!(vv.readyState>=2))return;const gen=++c.gen,it=VS.it,warn=c.warn;c.busy=true;vColBar();
 vWork('palView',vGrab(),{pal:vPalOpts(c.pal)}).then(r=>{
  if(VS.col!==c||c.gen!==gen||VS.it!==it)return;c.busy=false;
  if(!r||r.error||!r.mask){c.view=null;vColBar();vDraw();return}
  const cv=document.createElement('canvas');cv.width=r.w;cv.height=r.h;const x=cv.getContext('2d'),im=x.createImageData(r.w,r.h),d=im.data;
  for(let i=0;i<r.mask.length;i++)if(r.mask[i]){const j=i*4;d[j]=255;d[j+1]=46;d[j+2]=214;d[j+3]=255}
  x.putImageData(im,0,0);c.view={url:cv.toDataURL(),n:r.n,floor:r.floor};
  c.warn=r.floor<.12?'Diese Bodenfarbe ist im Bild kaum zu finden. Bitte auf eine größere freie Bodenfläche tippen.'
   :r.n<120?'Mit diesen Farben finden sich kaum Linien. Toleranz erhöhen oder die Linie noch einmal genau antippen.':warn;
  vColBar();vDraw();
 },()=>{if(VS.col===c&&c.gen===gen){c.busy=false;vColBar()}});
}
function vColSvg(k){
 const c=VS.col;if(!c)return '';let s='';
 if(c.view&&!c.at)s+=`<image class="vpv" href="${c.view.url}" x="0" y="0" width="${VS.vw}" height="${VS.vh}" preserveAspectRatio="none"/>`;
 for(const p of c.pts){const col=p.at==='l'?c.pal.l:c.pal.f[+p.at.slice(1)];if(!col)continue;s+=`<circle class="vpp" cx="${(p.q[0]*VS.vw).toFixed(1)}" cy="${(p.q[1]*VS.vh).toFixed(1)}" r="${(8/k).toFixed(1)}" fill="${vRgb(col)}"/>`}
 return s;
}
function vColEnd(save){
 const c=VS.col;if(VS.mode!=='col'||!c)return false;VS.mode=null;VS.col=null;$('#vcol').hidden=true;$('#vloupe').hidden=true;vsv.classList.remove('pip');
 let ok=false;
 if(save&&c.pal&&c.pal.l&&c.pal.f.length){const o=c.old,keep=o&&o.fa&&JSON.stringify(o.f)===JSON.stringify(c.pal.f);
  VS.it.calib.pal=vPalValid({f:c.pal.f,l:c.pal.l,t:+(c.pal.t||1).toFixed(2),...(keep?{fa:o.fa}:{})});VS.lc=null;vSaveSoon();ok=true}
 vPalShow();vDraw();return ok;
}
// following the colours: measured colours of a sure fit pull the current ones a third of the way; colours far from
// what was picked (more than about ×2.8 on a channel) are not taken (a wrong fit, a player in front)
function vPalMix(cur,m,base,fr){
 if(!cur||!m)return cur;const f=fr||.35,mix=(a,b)=>a.map((v,j)=>v+(b[j]-v)*f),near=(c,b0)=>c.every((v,j)=>{const q=(v+8)/(b0[j]+8);return q>.36&&q<2.8});
 const F=cur.f.map((c,k)=>m.f&&m.f[k]&&near(m.f[k],base.f[k]||c)?mix(c,m.f[k]):c);
 for(const a of m.add||[])if(F.length<4&&!F.some(c=>vLocal().gdist(a,c)<24))F.push(a.slice());
 return {...cur,f:F,l:m.l&&near(m.l,base.l)?mix(cur.l,m.l):cur.l};
}
function vBusyCols(p){const e=$('#vbusy-c');if(!e)return;e.hidden=!p;e.innerHTML=p?vSwatches({f:p.f,l:p.l}):''}

$('#v-pip').addEventListener('click',vColStart);
$('#v-palx').addEventListener('click',()=>{const it=VS.it;if(!it||!it.calib.pal)return;const old=it.calib.pal;it.calib.pal=null;vSaveSoon();vPalShow();
 toast('Farben entfernt – die Erkennung sucht die Linien wieder selbst',{label:'Rückgängig',fn:()=>{if(VS.it===it){it.calib.pal=old;vSaveSoon();vPalShow()}}})});
$('#vcol-sws').addEventListener('click',e=>{const b=e.target.closest('[data-vci]'),c=VS.col;if(!b||!c)return;c.at=c.at===b.dataset.vci?null:b.dataset.vci;vColBar();vDraw()});
$('#vcol-more').addEventListener('click',()=>{const c=VS.col;if(!c||!c.pal||c.pal.f.length>=3)return;const k='f'+c.pal.f.length;c.at=c.at===k?null:k;vColBar();vDraw()});
let vTolT=0;$('#vcol-tol').addEventListener('input',e=>{const c=VS.col;if(!c||!c.pal)return;c.pal.t=+e.target.value;$('#vcol-tolv').textContent=Math.round(c.pal.t*100)+' %';clearTimeout(vTolT);vTolT=setTimeout(vColView,180)});
$('#vcol-ok').addEventListener('click',()=>{if(vColEnd(true))vDetect()});
$('#vcol-x').addEventListener('click',()=>{vColEnd(false);toast('Farbwahl abgebrochen')});
vv.addEventListener('seeked',()=>{if(VS.mode==='col'&&VS.col&&VS.col.pal&&VS.col.pal.l)vColView()});
vsv.addEventListener('pointerleave',()=>{if(VS.mode==='col'&&!VS.drag)$('#vloupe').hidden=true});
