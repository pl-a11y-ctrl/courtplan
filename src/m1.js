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
// a choice of two or three: the marking slides to the new one
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('.seg button');if(!b||rmo1())return;
 const g=b.closest('.seg'),o=$('[aria-pressed=true]',g);if(!o||o===b)return;const a=o.getBoundingClientRect(),nm=g.getAttribute('aria-label');
 requestAnimationFrame(()=>{const q=g.isConnected?g:nm&&$(`.seg[aria-label="${CSS.escape(nm)}"]`),n=q&&$('[aria-pressed=true]',q);if(!n||n===o)return;
  const r=n.getBoundingClientRect();if(!r.width||Math.abs(a.top-r.top)>4||Math.abs(a.left-r.left)<2)return;
  mo(n,[{transform:`translateX(${a.left-r.left}px) scaleX(${a.width/r.width})`},{transform:'none'}],340,'cubic-bezier(.3,1.35,.5,1)',{pseudoElement:'::before'})});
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
// blocks of a training are moved by the grip (the arrow buttons do the same from the keyboard)
$('#tr').addEventListener('pointerdown',e=>{
 const g=e.target.closest('.bgrip');if(!g||e.button)return;const li=g.closest('.blk'),rows=$$('.blk',li.parentNode),i=rows.indexOf(li),id=li.dataset.b;if(rows.length<2)return;
 e.preventDefault();try{g.setPointerCapture(e.pointerId)}catch(err){}
 const ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#p-blocks'))ae.blur();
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
  const p=planById(curPlan),bl=p?blocksOf(p):[],at=bl.findIndex(b=>b.id===id),go=ev.type==='pointerup'&&j!==i&&at>=0&&bl.length===rows.length;
  if(!li.isConnected)return;
  flip(()=>$('#p-blocks'),'.blk','b',()=>{
   rows.forEach(r=>{r.style.transition='none';r.style.transform=''});li.classList.remove('drag');
   if(go){const [b]=bl.splice(at,1);bl.splice(j,0,b);touchPlan(p,0);renderSum();renderBlocks()}});
  requestAnimationFrame(()=>rows.forEach(r=>{r.style.transition=''}))};
 g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);raf=requestAnimationFrame(step);
});
