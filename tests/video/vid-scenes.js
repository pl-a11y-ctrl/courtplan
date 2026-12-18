// the scene analysis end to end on a video of four shots (cuts at 2.0, 3.6, 5.6 s): place 1 panning, place 2 on the
// zone only, place 1 again, a hand-held camera. Checks cuts, places, accuracy per shot, scene status, a key by hand
// that is followed again, and the background analysis of a new scene.
const {chromium}=require('playwright');const SP='/tmp/claude-0/s/247551307860/scratchpad',APP='file://'+SP+'/t/index.html';
const T=require(SP+'/vid/shots4/truth.json');let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const q=(a,p)=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:null};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:950}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const load=async()=>{await p.goto(APP+'#video');await p.setInputFiles('#v-file',SP+'/vid/shots4.webm');await p.waitForSelector('#vmain:not([hidden])');await p.waitForFunction(()=>document.querySelector('#vvid').readyState>=2)};
 // per frame: largest distance (in % of the width) between the true and the found court, over court points in the picture
 const errs1=()=>p.evaluate(T=>{const {vCal,VM}=__t,out=[];for(let i=0;i<T.H.length;i++){const C=vCal(i/T.fps+.02);if(!C){out.push(null);continue}let mx=0;
  for(let x=0;x<=150;x+=10)for(let y=0;y<=140;y+=10){const a=VM.toImage({H:T.H[i],k1:0,A:T.W/T.Hh},[x,y]);if(!a||a[0]<0||a[0]>1||a[1]<0||a[1]>1)continue;const c=VM.toImage(C,[x,y]);mx=Math.max(mx,c?Math.hypot(a[0]-c[0],(a[1]-c[1])*T.Hh/T.W)*100:999)}out.push(+mx.toFixed(2))}return out},T);
 await load();
 // 1. "Feld erkennen" without scenes: the whole video
 let t0=Date.now();await p.click('#v-detect');await p.waitForTimeout(200);await p.waitForFunction(()=>document.querySelector('#vbusy').hidden,null,{timeout:180000});const ms=Date.now()-t0;
 if(await p.evaluate(()=>!document.querySelector('#vask').hidden))await p.click('#vask-ok');
 const c=await p.evaluate(()=>{const c=__t.VS.it.calib;return {mode:c.mode,n:c.keys.length,cuts:c.keys.filter(k=>k.cut!=null).map(k=>k.cut),shots:c.shots,places:c.places,st:document.querySelector('#v-calst').textContent}});
 console.log('analysis',ms,'ms for',T.H.length/T.fps,'s of video;',c.n,'keys;',c.st);console.log('shots',JSON.stringify(c.shots));console.log('places',JSON.stringify(c.places));
 ok(c.mode==='scenes','mode scenes');
 ok(T.cuts.every(x=>c.cuts.some(y=>Math.abs(x-y)<.05))&&c.cuts.length===T.cuts.length,`cuts found: ${c.cuts.join(', ')} (true ${T.cuts.join(', ')})`);
 const sh=c.shots;ok(sh.length===4&&sh[0].pl&&sh[0].pl===sh[2].pl,`place 1 found again after the cut (${sh.map(s=>s.pl).join(' ')})`);
 ok(new Set(sh.map(s=>s.pl)).size===3,'three camera places');
 const E=await errs1(),per=[[0,2],[2,3.6],[3.6,5.6],[5.6,7]].map(([a,bb])=>E.filter((e,i)=>i/T.fps>=a&&i/T.fps<bb));
 per.forEach((A,k)=>console.log(`shot ${k+1}: median ${q(A,.5)} %  p90 ${q(A,.9)} %  missing ${A.filter(x=>x==null).length}/${A.length}`));
 ok(per.every(A=>q(A,.5)!=null&&q(A,.5)<.5),'every shot: median error under 0.5 % of the width');
 ok(per.every(A=>A.filter(x=>x==null||x>2).length<=A.length*.1),'every shot: at most 10 % of frames over 2 % or missing');
 console.log('per frame %:',E.map((e,i)=>i%5?null:`${i}:${e}`).filter(Boolean).join(' '));
 // 2. scenes and their status strip
 await p.evaluate(()=>{const {mutate,B,vFrames}=__t;mutate(()=>{B.frames.push({...JSON.parse(JSON.stringify(B.frames[0]||{})),id:'sA',t0:.5,t1:1.5,lines:[],tokens:[],freeze:0},{id:'sB',t0:2.4,t1:3.2,lines:[],tokens:[],freeze:0})});vFrames()});
 const st=await p.evaluate(()=>[...document.querySelectorAll('.vclip')].map(b=>({cls:b.querySelector('.vst')&&b.querySelector('.vst').className,title:b.title})));
 console.log('status',JSON.stringify(st));ok(st.length===2&&st.every(x=>/s-(ok|der)/.test(x.cls||'')),'scene status strip: sure or derived');
 ok(st[1]&&/s-der/.test(st[1].cls)||/s-ok/.test(st[1].cls),'zone scene has a status');
 await p.locator('#vtl').screenshot({path:SP+'/t/vs-status.png'});
 // 3. a key by hand: neighbours made wrong, the true picture set by hand at 1.0 s, the pass follows again from there
 const bad=await p.evaluate(T=>{const {VS,VM}=__t,c=VS.it.calib,sh=H=>VM.mul(H,[1,0,6,0,1,4,0,0,1]);c.keys.forEach(k=>{if(k.t>.55&&k.t<1.45&&Math.abs(k.t-1)>.05)k.H=sh(k.H)});
  const i=Math.round(1*T.fps);c.keys=c.keys.filter(k=>Math.abs(k.t-1)>=.05).concat([{t:1,H:T.H[i],conf:.95,src:'hand'}]).sort((a,b)=>a.t-b.t);VS.cC=null;
  return c.keys.filter(k=>k.t>.55&&k.t<1.45).length},T);
 const Eb=await errs1();await p.evaluate(()=>__t.vFieldFrom(1));await p.waitForFunction(()=>!__t.VS.trk,null,{timeout:60000});const Ea=await errs1();
 const win=(A)=>A.filter((e,i)=>i/T.fps>.6&&i/T.fps<1.4);console.log('around the hand key: before',q(win(Eb),.5),'after',q(win(Ea),.5),'keys',bad);
 ok(q(win(Ea),.5)<.5&&q(win(Eb),.5)>1,'keys around a hand key are followed again');
 ok(await p.evaluate(()=>__t.VS.it.calib.keys.some(k=>k.src==='hand'&&k.t===1)),'the hand key stays');
 // 4. a new scene outside the analysed part is analysed in the background
 await load();
 await p.evaluate(()=>{const c=__t.VS.it.calib;c.keys=[];c.mode='static';c.places=[];c.shots=[];__t.VS.cC=null;__t.B.frames.length=0;__t.vFrames()});
 await p.evaluate(()=>{const {mutate,B,vFrames}=__t;mutate(()=>{B.frames.push({id:'s1',t0:.4,t1:1.2,lines:[],tokens:[],freeze:0})});vFrames()});
 await p.click('#v-detect');await p.waitForTimeout(200);await p.waitForFunction(()=>document.querySelector('#vbusy').hidden,null,{timeout:120000});
 if(await p.evaluate(()=>!document.querySelector('#vask').hidden))await p.click('#vask-ok');
 const r1=await p.evaluate(()=>{const K=__t.VS.it.calib.keys;return [K[0].t,K[K.length-1].t]});console.log('first pass keys from',r1[0],'to',r1[1]);
 ok(r1[1]<3,'only the scene (with a second around it) was analysed');
 await p.evaluate(()=>{const {mutate,B,vFrames}=__t;mutate(()=>{B.frames.push({id:'s2',t0:4.4,t1:5.2,lines:[],tokens:[],freeze:0})});vFrames()});
 let seen=false;for(let i=0;i<60;i++){await p.waitForTimeout(250);if(await p.evaluate(()=>!document.querySelector('#v-bgst').hidden)){seen=true;break}}
 if(seen)await p.locator('#side-video').screenshot({path:SP+'/t/vs-bg.png'});
 await p.waitForFunction(()=>!__t.VS.trk&&document.querySelector('#v-bgst').hidden,null,{timeout:120000});
 const r2=await p.evaluate(()=>__t.VS.it.calib.keys.filter(k=>k.t>4.3&&k.t<5.3).length);
 ok(seen&&r2>=2,`background analysis of the new scene (shown ${seen}, ${r2} keys)`);
 const E2=await errs1(),w2=E2.filter((e,i)=>i/T.fps>4.4&&i/T.fps<5.2);ok(q(w2,.5)!=null&&q(w2,.5)<.5,'new scene accurate: median '+q(w2,.5)+' %');
 console.log('errors',errs.length?errs:'none');console.log(fails?fails+' FAILED':'SCENE CHECKS PASSED');await b.close()})();
