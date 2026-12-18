// the new field controls on a phone (390 px): reachable, at least 44 px; a running analysis can be cancelled
const {chromium,devices}=require('playwright');const SP='/tmp/claude-0/s/247551307860/scratchpad',APP='file://'+SP+'/t/index.html',OUT='/home/user/courtplan/screenshots';
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13'],viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(APP+'#video');await p.setInputFiles('#v-file',SP+'/vid/shots4.webm');await p.waitForSelector('#vmain:not([hidden])');await p.waitForFunction(()=>document.querySelector('#vvid').readyState>=2);
 for(const id of ['#v-detect','#v-detect1','#v-track']){const e=p.locator(id);await e.scrollIntoViewIfNeeded();const bb=await e.boundingBox();ok(bb&&bb.height>=44&&bb.x>=0&&bb.x+bb.width<=390,`${id}: in reach, ${bb&&Math.round(bb.width)}×${bb&&Math.round(bb.height)} px`)}
 // cancel: start the whole video, stop it at once
 await p.locator('#v-track').click();await p.waitForSelector('#vbusy:not([hidden])',{timeout:5000});await p.waitForTimeout(1200);
 const x=await p.locator('#vbusy-x').boundingBox();ok(x&&x.height>=44,`cancel button ${x&&Math.round(x.width)}×${x&&Math.round(x.height)} px`);
 await p.screenshot({path:OUT+'/erk-handy.png'});
 await p.locator('#vbusy-x').click();await p.waitForFunction(()=>document.querySelector('#vbusy').hidden,null,{timeout:15000});
 const t=await p.textContent('#toast');ok(/Abgebrochen|abgebrochen/.test(t),`cancelled: "${t.trim().slice(0,80)}"`);
 ok(await p.evaluate(()=>!__t.VS.trk),'no pass left running');
 ok(!errs.length,'errors '+(errs.length?errs.join(' | '):'none'));
 console.log(fails?fails+' FAILED':'PHONE FIELD CHECKS PASSED');await b.close()})();
