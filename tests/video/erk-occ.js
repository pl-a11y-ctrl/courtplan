// screenshot for the report: "Anpassen" where the near sideline is hidden by a bench: computed, dashed, with its band
const {chromium}=require('playwright');const SP='/tmp/claude-0/s/247551307860/scratchpad',APP='file://'+SP+'/t/index.html',OUT='/home/user/courtplan/screenshots';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(APP+'#video');await p.setInputFiles('#v-file',SP+'/vid/occ2.webm');await p.waitForSelector('#vmain:not([hidden])');await p.waitForFunction(()=>document.querySelector('#vvid').readyState>=2);
 await p.click('#v-detect');await p.waitForTimeout(300);await p.waitForFunction(()=>document.querySelector('#vbusy').hidden,null,{timeout:180000});
 if(await p.evaluate(()=>!document.querySelector('#vask').hidden))await p.click('#vask-ok');
 await p.evaluate(()=>new Promise(r=>{const v=document.querySelector('#vvid');v.addEventListener('seeked',r,{once:true});v.currentTime=1}));await p.waitForTimeout(600);
 await p.click('#v-adjust');await p.waitForFunction(()=>__t.VS.cal&&__t.VS.cal.fd,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(400);
 const fd=await p.evaluate(()=>__t.VS.cal&&__t.VS.cal.fd);console.log('mode',await p.evaluate(()=>__t.VS.it.calib.mode),'seen',fd&&JSON.stringify(fd.seen),'derived',fd&&JSON.stringify(fd.der));
 console.log('dashed lines',await p.evaluate(()=>document.querySelectorAll('#vsvg .vcl.der').length),'bands',await p.evaluate(()=>document.querySelectorAll('#vsvg .vband').length));
 await p.locator('#vstage').screenshot({path:OUT+'/erk-hergeleitet.png'}).catch(async()=>{await p.screenshot({path:OUT+'/erk-hergeleitet.png'})});
 console.log('errors',errs.length?errs:'none');await b.close()})();
