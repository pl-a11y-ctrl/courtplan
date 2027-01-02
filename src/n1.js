// ---------- the store app (mobil/): the same page inside an Android app, whose web view cannot save, share or print and keep
// the screen on by itself. The native side is mobil/android/…/Geraet.java; in every browser this file does nothing.
const NATIVE=APP_MODE==='app'&&!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const nat=(method,o={},plugin='Geraet')=>Capacitor.nativePromise(plugin,method,o);
// a file goes over piece by piece (a video can be large), then the app asks: save it on the device, or share it
async function natSave(blob,filename){
 const {id}=await nat('dateiStart',{name:filename,typ:(blob.type||'application/octet-stream').split(';')[0]}),N=3*256*1024;
 for(let i=0;i<blob.size;i+=N){
  const u=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob.slice(i,i+N))});
  await nat('dateiTeil',{id,daten:u.slice(u.indexOf(',')+1)})}
 if(!(await nat('dateiFertig',{id})).ok){const x=new Error('declined');x.code='declined';throw x}
}
if(NATIVE){
 // the clock in the gym and the presentation keep the screen on
 let wach=0;const lock=async()=>{if(!wach++)await nat('wach',{an:true});let on=true;return {release:async()=>{if(!on)return;on=false;if(!--wach)await nat('wach',{an:false})}}};
 Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:lock}});
 // the whole page in full screen (presenting): it fills the app already, so only Android's bars go away
 const R=document.documentElement,fse=Object.getOwnPropertyDescriptor(Document.prototype,'fullscreenElement').get,exit=document.exitFullscreen.bind(document);let voll=false;
 const full=async an=>{await nat('vollbild',{an});if(voll===an)return;voll=an;document.dispatchEvent(new Event('fullscreenchange'))};
 R.requestFullscreen=()=>full(true);document.exitFullscreen=()=>voll?full(false):exit();
 Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>voll?R:fse.call(document)});
 // clock and battery at the top of the screen: light on dark, dark on light; the running training is always dark
 // an open web view does not notice when the device turns dark or light: the app says so, and the question for it is answered here
 const mm=window.matchMedia.bind(window),Q='(prefers-color-scheme: dark)',mq=new EventTarget();mq.media=Q;mq.matches=mm(Q).matches;let was=null;
 const dark=d=>{if(mq.matches===d)return;mq.matches=d;R.dataset.sys=d?'dark':'light';mq.dispatchEvent(Object.assign(new Event('change'),{matches:d}))};
 mm(Q).addEventListener('change',e=>dark(e.matches));addEventListener('geraetDunkel',e=>dark(!!e.dunkel));
 window.matchMedia=q=>q===Q?mq:mm(q);
 const bars=()=>{const t=document.documentElement.dataset.theme,d=t?t==='dark':mq.matches,k=d+' '+!$('#live').hidden;if(k===was)return;was=k;
  nat('farbe',{dunkel:d,leiste:d||!$('#live').hidden}).catch(()=>{})};
 mq.addEventListener('change',bars);new MutationObserver(bars).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 new MutationObserver(bars).observe($('#live'),{attributes:true,attributeFilter:['hidden']});bars();
}
