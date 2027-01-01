// ---------- motion: short movements that show what has just happened. Nothing waits for them: the state is always set first,
// the movement only follows. With „Bewegung reduzieren“ on the device none of it runs.
const rmo1=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT='cubic-bezier(.16,1,.3,1)',EASE_BACK='cubic-bezier(.34,1.56,.64,1)';
function mo(el,kf,ms=260,easing=EASE_OUT,more={}){if(!el||!el.animate||rmo1())return null;try{return el.animate(kf,{duration:ms,easing,...more})}catch(e){return null}}
// a list is drawn again: rows that stay glide from the old place to the new one, new ones come in one after the other
function flip(box,sel,key,draw){
 const seen=()=>[...(box()?box().querySelectorAll(sel):[])];if(rmo1())return draw();
 const old=new Map(seen().map(e=>[e.dataset[key],e.getBoundingClientRect()]));const res=draw();let fresh=0;
 for(const e of seen()){
  const a=old.get(e.dataset[key]),b=e.getBoundingClientRect(),H=innerHeight;if(!b.width)continue;
  if(a&&a.width){const dx=a.left-b.left,dy=a.top-b.top;if((Math.abs(dx)>1||Math.abs(dy)>1)&&(b.top<H&&b.bottom>0||a.top<H&&a.bottom>0))mo(e,[{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],320)}
  else if(b.top<H&&b.bottom>0)mo(e,[{opacity:0,transform:'translateY(12px) scale(.98)'},{opacity:1,transform:'none'}],280,EASE_OUT,{delay:Math.min(fresh++,10)*22,fill:'backwards'})}
 return res;
}
// play and pause turn into each other: two halves of the triangle become the two bars
const PP={play:['M7 4.5L13 8.25L13 15.75L7 19.5Z','M13 8.25L19 12L19 12L13 15.75Z'],pause:['M7.4 5L8.6 5L8.6 19L7.4 19Z','M15.4 5L16.6 5L16.6 19L15.4 19Z']};
function setPP(b,on,label=''){
 const to=on?'pause':'play',was=b.dataset.pp||'play',mv=was!==to&&!rmo1();b.dataset.pp=to;
 b.innerHTML=`<svg class="ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${PP[to].map((d,i)=>`<path d="${d}" fill="currentColor">${mv?`<animate attributeName="d" from="${PP[was][i]}" to="${d}" dur=".24s" begin="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .2 1"/>`:''}</path>`).join('')}</svg>${esc(label)}`;
 if(mv)$$('animate',b).forEach(a=>{try{a.beginElement()}catch(e){}});
}
// folding parts: the panel grows and shrinks, the arrow turns over (CSS)
document.addEventListener('click',e=>{
 const s=e.target.closest&&e.target.closest('summary'),d=s&&s.parentNode;if(!d||d.tagName!=='DETAILS'||e.defaultPrevented||e.target.closest('a,button,input')||rmo1())return;
 e.preventDefault();const h0=d.offsetHeight;d.open=!d.open;const h1=d.offsetHeight;
 if(h0!==h1)mo(d,[{height:h0+'px',overflow:'clip'},{height:h1+'px',overflow:'clip'}],Math.min(340,180+Math.abs(h1-h0)*.4));
});
// the marking of what is active (the arc of light) glides from the old place to the new one: the edge in front runs ahead, the
// one behind follows, so it stretches on the way like a drop. Top bar, tools, switches, tabs and the choices in the settings.
// It is the ::before of the active element. glide(box) remembers where it stands, also in the middle of a movement; the
// function it gives back is called after the change, with the new box if the row was drawn again.
function glide(box){
 const on=b=>b&&$('[aria-pressed=true],[aria-current=page],[aria-selected=true],.more.on,input:checked+span',b);
 const spot=(b,e)=>{const r=e.getBoundingClientRect(),q=b.getBoundingClientRect();if(!r.width)return null;
  const c=getComputedStyle(e,'::before'),[l,t,x,y]=['left','top','right','bottom'].map(k=>parseFloat(c[k])||0),L=r.left-q.left+b.scrollLeft,T=r.top-q.top+b.scrollTop;
  return {in:{left:l,top:t,right:x,bottom:y},left:L+l,top:T+t,right:L+r.width-x,bottom:T+r.height-y}};
 const o=rmo1()?null:on(box),a=o&&spot(box,o);
 return (b=box)=>{const e=a&&on(b);if(!e||e===o)return;
  e.getAnimations({subtree:true}).forEach(x=>{if(x.effect.pseudoElement==='::before')x.cancel()});
  const n=spot(b,e);if(!n)return;
  for(const [s,z] of [['left','right'],['top','bottom']]){
   const ds=a[s]-n[s],dz=a[z]-n[z],fwd=ds+dz<0;if(Math.abs(ds)<1&&Math.abs(dz)<1)continue;
   for(const [k,d,lead] of [[s,ds,!fwd],[z,-dz,fwd]])
    mo(e,[{[k]:n.in[k]+d+'px'},{[k]:n.in[k]+'px'}],lead?280:440,lead?'cubic-bezier(.2,.9,.3,1)':'cubic-bezier(.35,.1,.15,1)',{pseudoElement:'::before'})}};
}
// switches and tabs: a click changes them, and some are drawn again by it
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('.seg button,.htabs button');if(!b)return;
 const g=b.parentNode,nm=g.getAttribute('aria-label'),go=glide(g);
 requestAnimationFrame(()=>go(g.isConnected?g:nm&&$(`:is(.seg,.htabs)[aria-label="${CSS.escape(nm)}"]`)));
},true);
// the choices in the settings are radio buttons: at „change“ they have changed already, so the place is taken before
let glR=null;
for(const t of ['pointerdown','keydown'])document.addEventListener(t,e=>{const g=e.target.closest&&e.target.closest('.hseg');glR=g?glide(g):null},true);
document.addEventListener('change',e=>{
 const g=e.target.closest&&e.target.closest('.hseg'),go=glR,nm=e.target.name;if(!g||!go)return;glR=null;
 requestAnimationFrame(()=>{const i=g.isConnected?null:$(`.hseg input[name="${CSS.escape(nm)}"]`);go(i?i.closest('.hseg'):g)});
},true);
// a figure on the board hangs a little behind the finger and swings into place when it is let go
const SW={x:null,a:0,id:null};
function dragSwing(t){
 if(rmo1())return;if(SW.id!==t.id){SW.id=t.id;SW.x=t.x;SW.a=0}
 SW.a+=(Math.max(-14,Math.min(14,(t.x-SW.x)*7))-SW.a)*.3;SW.x=t.x;
 const g=$(`[data-tk="${CSS.escape(t.id)}"] .tki`,gL);if(g)g.style.transform=`rotate(${SW.a.toFixed(1)}deg) scale(1.12)`;
}
function dragLand(t){
 const a=SW.id===t.id?SW.a:0;SW.id=null;
 mo($(`[data-tk="${CSS.escape(t.id)}"] .tki`,gL),[{transform:`rotate(${a.toFixed(1)}deg) scale(1.12)`},{transform:`rotate(${(-a*.45).toFixed(1)}deg) scale(.97)`,offset:.45},{transform:'none'}],340,'ease-out');
}
// steps are moved in the strip: with the mouse at once, with the finger after a short hold (before that the strip scrolls).
// The menu beside the strip does the same without dragging
$('#fstrip').addEventListener('pointerdown',e=>{
 const th=e.target.closest('.fth[data-fi]'),box=$('#fstrip');if(!th||e.button||B.frames.length<2)return;
 const all=$$('.fth[data-fi]',box),i=+th.dataset.fi,touch=e.pointerType!=='mouse',x0=e.clientX,s0=box.scrollLeft,y0=e.clientY;
 let cx=x0,on=false,j=i,raf=0,hold=0,mid,w;
 const start=()=>{on=true;stopAnim();tipHide();const q=all.map(r=>r.getBoundingClientRect());mid=q.map(r=>r.left+r.width/2);w=q.length>1?Math.abs(q[1].left-q[0].left):q[0].width;
  th.classList.add('drag');try{th.setPointerCapture(e.pointerId)}catch(err){}raf=requestAnimationFrame(step)};
 const step=()=>{
  const r=box.getBoundingClientRect(),edge=cx<r.left+30?cx-r.left-30:cx>r.right-30?cx-r.right+30:0;if(edge)box.scrollLeft+=Math.max(-10,Math.min(10,edge*.3));
  const dx=Math.max(mid[0]-mid[i]-w/3,Math.min(mid[mid.length-1]-mid[i]+w/3,cx-x0+box.scrollLeft-s0)),m=mid[i]+dx;th.style.transform=`translateX(${dx}px) scale(1.06)`;j=i;
  for(let k=0;k<i;k++)if(m<mid[k]+w*.1){j=k;break}
  for(let k=all.length-1;k>i;k--)if(m>mid[k]-w*.1){j=k;break}
  all.forEach((b,k)=>{if(b!==th)b.style.transform=j!==i&&k>=Math.min(i,j)&&k<=Math.max(i,j)?`translateX(${j>i?-w:w}px)`:''});
  raf=requestAnimationFrame(step)};
 const mv=ev=>{if(ev.pointerId!==e.pointerId)return;cx=ev.clientX;if(on)return;if(Math.hypot(cx-x0,ev.clientY-y0)>6){if(touch)end(ev);else start()}},
  still=ev=>{if(on)ev.preventDefault()},
  end=ev=>{
   if(ev.pointerId!==e.pointerId)return;clearTimeout(hold);cancelAnimationFrame(raf);
   for(const [t,f] of [['pointermove',mv],['pointerup',end],['pointercancel',end]])document.removeEventListener(t,f);box.removeEventListener('touchmove',still);
   if(!on)return;const was=th.getBoundingClientRect().left;th.classList.remove('drag');all.forEach(b=>{b.style.transform=''});
   // the click that follows the drag must not choose the step that is there now
   const eat=c=>{c.stopPropagation();c.preventDefault()};window.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>window.removeEventListener('click',eat,true),60);
   if(!th.isConnected)return;if(ev.type==='pointerup'&&j!==i)moveStep(i,j);
   const n=$(`.fth[data-fi="${ev.type==='pointerup'?j:i}"]`,box);if(n)mo(n,[{transform:`translateX(${was-n.getBoundingClientRect().left}px) scale(1.06)`},{transform:'none'}],260)};
 if(touch)hold=setTimeout(start,320);
 document.addEventListener('pointermove',mv);document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);box.addEventListener('touchmove',still,{passive:false});
});
// rows are moved by the grip (the keyboard has its own way): root listens, sel and key name the rows and their data-…,
// list() gives the array behind them and done() saves it and draws it again
function gripSort(root,sel,key,list,done){$(root).addEventListener('pointerdown',e=>{
 const g=e.target.closest('.bgrip');if(!g||e.button)return;const li=g.closest(sel),par=li.parentNode,rows=[...par.children].filter(r=>r.matches(sel)),i=rows.indexOf(li),id=li.dataset[key];if(rows.length<2)return;
 e.preventDefault();try{g.setPointerCapture(e.pointerId)}catch(err){}
 const ae=document.activeElement;if(ae&&par.contains(ae))ae.blur();
 const q=rows.map(r=>r.getBoundingClientRect()),mid=q.map(r=>r.top+scrollY+r.height/2),h=q[i].height,y0=e.clientY+scrollY,calm=rmo1();
 let cy=e.clientY,j=i,last=null,tilt=0,raf=0;li.classList.add('drag');
 const step=()=>{
  const edge=cy<90?cy-90:cy>innerHeight-90?cy-innerHeight+90:0;if(edge)window.scrollBy(0,Math.max(-14,Math.min(14,edge*.2)));
  const dy=cy+scrollY-y0,m=mid[i]+dy;if(last!=null&&!calm)tilt+=(Math.max(-3,Math.min(3,(dy-last)*.22))-tilt)*.2;last=dy;
  li.style.transform=`translateY(${dy}px) rotate(${tilt.toFixed(2)}deg)`;j=i;
  for(let k=0;k<i;k++)if(m<mid[k]){j=k;break}
  for(let k=rows.length-1;k>i;k--)if(m>mid[k]){j=k;break}
  rows.forEach((r,k)=>{if(r!==li)r.style.transform=j!==i&&k>=Math.min(i,j)&&k<=Math.max(i,j)?`translateY(${j>i?-h:h}px)`:''});
  raf=requestAnimationFrame(step)};
 const mv=ev=>{cy=ev.clientY},up=ev=>{
  cancelAnimationFrame(raf);g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);
  const bl=list(id),at=bl.findIndex(b=>b.id===id),go=ev.type==='pointerup'&&j!==i&&at>=0&&bl.length===rows.length;
  if(!li.isConnected)return;
  flip(()=>$(root),sel,key,()=>{
   rows.forEach(r=>{r.style.transition='none';r.style.transform=''});li.classList.remove('drag');
   if(go){const [b]=bl.splice(at,1);bl.splice(j,0,b);done(bl,id)}});
  requestAnimationFrame(()=>rows.forEach(r=>{r.style.transition=''}))};
 g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);raf=requestAnimationFrame(step);
})}
// the blocks of a training
gripSort('#tr','.blk','b',()=>{const p=planById(curPlan);return p?blocksOf(p):[]},()=>{const p=planById(curPlan);touchPlan(p,0);renderSum();renderBlocks()});
