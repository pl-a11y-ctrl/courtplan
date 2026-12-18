// screenshots for the report: status strip under the scenes, "Anpassen" with measured (solid) and computed (dashed) lines
const {chromium}=require('playwright');const SP='/tmp/claude-0/s/247551307860/scratchpad',APP='file://'+SP+'/t/index.html',OUT='/home/user/courtplan/screenshots';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(APP+'#video');await p.setInputFiles('#v-file',SP+'/vid/shots4.webm');await p.waitForSelector('#vmain:not([hidden])');await p.waitForFunction(()=>document.querySelector('#vvid').readyState>=2);
 await p.evaluate(()=>{const {mutate,B,vFrames}=__t;mutate(()=>{B.frames.push({id:'a',t0:.4,t1:1.6,lines:[],tokens:[],freeze:0},{id:'b',t0:2.3,t1:3.3,lines:[],tokens:[],freeze:0},{id:'c',t0:3.9,t1:5.2,lines:[],tokens:[],freeze:0},{id:'d',t0:5.8,t1:6.8,lines:[],tokens:[],freeze:0})});vFrames()});
 await p.click('#v-detect');await p.waitForTimeout(300);await p.waitForSelector('#vbusy:not([hidden])').catch(()=>{});await p.screenshot({path:OUT+'/erk-fortschritt.png'});
 await p.waitForFunction(()=>document.querySelector('#vbusy').hidden,null,{timeout:180000});
 if(await p.evaluate(()=>!document.querySelector('#vask').hidden))await p.click('#vask-ok');
 // one scene made unsure for the picture of the strip: its keys lose confidence
 await p.evaluate(()=>{const c=__t.VS.it.calib;c.keys.forEach(k=>{if(k.t>5.85&&k.t<6.3)k.conf=.55});__t.vFrames()});
 await p.locator('#vtl').screenshot({path:OUT+'/erk-status.png'});
 const tips=await p.evaluate(()=>[...document.querySelectorAll('.vclip')].map(b=>b.title));console.log(tips.join('\n'));
 await p.hover('.vclip[data-si="1"]');await p.waitForTimeout(900);
 // Anpassen in the zone shot: computed lines dashed with their band
 await p.evaluate(()=>new Promise(r=>{const v=document.querySelector('#vvid');v.addEventListener('seeked',r,{once:true});v.currentTime=+(window.SHOT_T||2.8)}));await p.waitForTimeout(600);
 await p.click('#v-adjust');await p.waitForFunction(()=>__t.VS.cal&&__t.VS.cal.fd,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(400);
 const fd=await p.evaluate(()=>__t.VS.cal&&__t.VS.cal.fd);console.log('seen',fd&&fd.seen.length,'derived',fd&&JSON.stringify(fd.der));
 await p.locator('#vstage').screenshot({path:OUT+'/erk-anpassen.png'}).catch(async()=>{await p.screenshot({path:OUT+'/erk-anpassen.png'})});
 await p.screenshot({path:OUT+'/erk-ganz.png'});
 console.log('errors',errs.length?errs:'none');await b.close()})();
