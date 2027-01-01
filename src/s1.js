// ---------- loading screen: plain background from the first paint; if the app takes longer, a faint outline of the logo breathes
// (plain CSS). Once the app stands behind it, thin lines draw the logo, it fills with grey, its parts light up one after the
// other and it flies to its place in the header. A tap or a key skips it.
// Should the app never get this far, the CSS takes the screen away after four seconds.
const SP={el:$('.splash'),an:[],end:null};
function splashOff(){
 const r=document.documentElement,b=$('.brand svg');delete r.dataset.splash;SP.an.forEach(a=>a.cancel());SP.an=[];if(b)b.style.visibility='';
 if(SP.el){SP.el.remove();SP.el=null}
 for(const e of ['pointerdown','keydown'])removeEventListener(e,splashOff,true);
 if(SP.end){SP.end();SP.end=null}
}
if('splash' in document.documentElement.dataset)for(const e of ['pointerdown','keydown'])addEventListener(e,splashOff,true);
else splashOff();
// resolves when the loading screen is gone
function splashRun(){
 const o=SP.el;if(!o)return Promise.resolve();
 if($('dialog[open]')){splashOff();return Promise.resolve()}
 const done=new Promise(res=>{SP.end=res}),D=800,q=s=>$(s,o);
 const an=(el,kf,duration,delay=0,easing='ease-out')=>{const a=el.animate(kf,{duration,delay,easing,fill:'both'});SP.an.push(a);return a};
 document.documentElement.dataset.splash='go';setTimeout(()=>{if(SP.el===o)splashOff()},6000);
 if(rmo1()){an(o,[{opacity:1},{opacity:0}],300,800).onfinish=splashOff;return done}
 const fly=()=>{
  const lg=q('.splg'),h=$('.brand svg'),r=h&&h.getBoundingClientRect(),m=lg.getBoundingClientRect(),to=r&&r.width>0;
  an(q('.spnm'),[{opacity:1},{opacity:0}],180);an(q('.spbg'),[{opacity:1},{opacity:0}],560,90,'ease-in-out');
  if(to)h.style.visibility='hidden';
  an(lg,to?[{transform:'none'},{transform:`translate(${r.left-m.left}px,${r.top-m.top}px) scale(${r.width/m.width})`}]
   :[{transform:'none',opacity:1},{transform:'none',opacity:0}],680,0,'cubic-bezier(.55,0,.15,1)').onfinish=splashOff};
 // two frames, so that what the app has just drawn is through before anything moves
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(SP.el!==o)return;
  $$('.spol path',o).forEach(p=>an(p,[{strokeDashoffset:1},{strokeDashoffset:0}],540,0,'cubic-bezier(.45,0,.3,1)'));
  an(q('.spol'),[{opacity:.6},{opacity:.6,offset:.7},{opacity:0}],D,0,'linear');an(q('.spof'),[{opacity:0},{opacity:.18}],300,500,'linear');
  an(q('.spdr'),[{strokeDashoffset:1},{strokeDashoffset:0}],500,D,'cubic-bezier(.4,0,.4,1)');
  $$('.sppc',o).forEach((p,i)=>an(p,[{opacity:0},{opacity:1}],260,D+430+i*90));
  an(q('.spnm'),[{opacity:0},{opacity:1}],360,D+420);
  an(q('.spgl'),[{opacity:0},{opacity:.9,offset:.55},{opacity:0}],800,D+640,'ease-in-out').onfinish=fly}));
 return done;
}
