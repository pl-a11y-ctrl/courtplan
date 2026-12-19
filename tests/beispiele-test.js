// node tests/beispiele-test.js – the built-in examples (sample exercises, plays and actions) can be switched off for good:
// „Ansicht anpassen“ → „Bibliothek“ → „Beispiele anzeigen“. Off: the library, the exercise picker of a training plan and the
// play list of the video area show only the own entries; the choice stays after a reload; a plan that uses an example still
// opens it; the empty library says why and offers a button to show them again. Presets keep the choice, „Auf Standard
// zurücksetzen“ shows the examples again. Old settings without the field show them. Runs against dist/ (the app) and
// index.html (the Claude build). Build first with ./build.sh. Ends with ALL SAMPLE CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),path=require('path');
const ROOT=path.join(__dirname,'..'),APP='file://'+path.join(ROOT,'dist','index.html'),CLAUDE='file://'+path.join(ROOT,'index.html');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};

let br;
async function open(url,{init,hash='#bibliothek',wait=900}={}){
 const ctx=await br.newContext({viewport:{width:1366,height:860}});if(init)await ctx.addInitScript(init);
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(url+hash);await p.waitForTimeout(wait);return {ctx,p,errs};
}
const cards=p=>p.evaluate(()=>document.querySelectorAll('#lib-grid .card').length);
const titles=p=>p.evaluate(()=>[...document.querySelectorAll('#lib-grid .card .h')].map(e=>e.textContent));
const opts=p=>p.evaluate(()=>[...document.querySelectorAll('#vl-item option')].map(o=>o.value).filter(Boolean));
const stored=p=>p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('courtplan.hud'))}catch(e){return null}});
const OWN=`put('items',{id:'own1',kind:'drill',title:'Eigene Übung',cat:'Dribbling',level:'U10',minutes:5,diagram:{court:'half',frames:[{tokens:[],lines:[]}]},updated:Date.now()});renderLib()`;
// Reload and wait. Under load Chromium sometimes drops a localStorage value written just before a reload of a file:// page
// (the app never removes it). If the value is gone afterwards, put it back and reload once more, so the check still shows
// that the app starts from the stored choice.
const reloadKeep=async(p,st)=>{for(let i=0;i<3;i++){await p.reload();await p.waitForTimeout(900);if(await stored(p))return;await p.evaluate(v=>localStorage.setItem('courtplan.hud',JSON.stringify(v)),st)}};
const panel=async p=>{if(await p.evaluate(()=>document.querySelector('#hud').hidden)){await p.click('#hud-open');await p.waitForTimeout(300)}};
const unpanel=async p=>{if(!await p.evaluate(()=>document.querySelector('#hud').hidden)){await p.click('#hud .hph [data-hact="close"]');await p.waitForTimeout(300)}};
const flip=async p=>{await panel(p);await p.click('#hud label:has([data-k="lib.samples"])');await p.waitForTimeout(350)};
const swState=p=>p.evaluate(()=>{const i=document.querySelector('#hud [data-k="lib.samples"]');return i?{on:i.checked,role:i.getAttribute('role'),label:i.closest('label').textContent.trim(),sec:i.closest('section').querySelector('h3').textContent,inMore:!!i.closest('#hud-more')}:null});

(async()=>{
 br=introSeen(await chromium.launch());
 try{
  // 1. the app: shown at first, then switched off
  {let {ctx,p,errs}=await open(APP);
   const n0=await cards(p);ok(n0>10,'default: the examples are in the library ('+n0+' cards)');
   await panel(p);const s0=await swState(p);
   ok(s0&&s0.on&&s0.role==='switch'&&/Beispiele anzeigen/.test(s0.label),'panel: a switch „Beispiele anzeigen“, on by default '+JSON.stringify(s0&&s0.label));
   ok(s0&&s0.sec==='Bibliothek'&&!s0.inMore,'panel: in its own section „Bibliothek“, not hidden under „Weitere Einstellungen“');
   await flip(p);
   ok(await cards(p)===0,'off: no example card is left in the library, without a reload');
   const nores=await p.evaluate(()=>{const e=document.querySelector('#lib-grid .nores');return e?e.textContent:''});
   ok(/Noch keine eigenen Einträge/.test(nores)&&/Beispiele sind ausgeblendet/.test(nores),'off: the empty library says why '+JSON.stringify(nores));
   ok(await p.evaluate(()=>!!document.querySelector('#lf-samples')),'off: a button to show them again');
   ok(await p.evaluate(()=>document.querySelector('#lf-mine').closest('label').hidden),'off: „Nur meine“ is hidden (everything is mine)');
   ok(/Aktiv: Standard/.test(await p.textContent('#hud-state')),'off: the preset still reads „Aktiv: Standard“');
   const st=await stored(p);ok(st&&st.lib&&st.lib.samples===false,'off: the choice is stored '+JSON.stringify(st&&st.lib));
   await unpanel(p);await reloadKeep(p,st);
   ok(await cards(p)===0,'off: still off after a reload');
   await p.evaluate(OWN);await p.waitForTimeout(200);
   ok(await cards(p)===1&&(await titles(p))[0]==='Eigene Übung','off: an own entry shows, and only that');
   ok(/Beispiele ausgeblendet/.test(await p.textContent('#lib-sub')),'off: the line under „Bibliothek“ says the examples are hidden '+JSON.stringify(await p.textContent('#lib-sub')));
   await p.fill('#lf-q','Mikan');await p.waitForTimeout(250);
   ok(await cards(p)===0&&/Keine Treffer/.test(await p.textContent('#lib-grid')),'off: searching for an example finds nothing');
   await p.fill('#lf-q','');await p.waitForTimeout(250);
   // the exercise picker of a training plan
   await p.evaluate(()=>fromTemplate());await p.waitForTimeout(500);
   ok(await p.evaluate(()=>document.querySelectorAll('#p-blocks .blk').length)>=3,'off: a plan from the template still has its blocks');
   await p.click('#p-blocks .thb >> nth=0');await p.waitForTimeout(400);
   ok(await p.evaluate(()=>{const d=document.querySelector('#dlg');return d.open&&/Beispiel/.test(d.textContent)}),'off: an example used by a plan still opens');
   await p.keyboard.press('Escape');await p.waitForTimeout(500);
   await p.click('#p-addlib');await p.waitForTimeout(400);
   const pk=await p.evaluate(()=>[...document.querySelectorAll('#pk-list li .pi b')].map(e=>e.textContent));
   ok(pk.length===1&&pk[0]==='Eigene Übung','off: the picker lists the own entries only '+JSON.stringify(pk));
   await p.keyboard.press('Escape');await p.waitForTimeout(500);
   // the play list of the video area
   await p.evaluate(()=>{location.hash='video'});await p.waitForTimeout(600);
   const v=await opts(p);ok(v.length===1&&v[0]==='own1','off: the video area offers the own plays only '+JSON.stringify(v));
   // presets keep the choice, „Auf Standard zurücksetzen“ shows the examples again
   await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(500);
   await panel(p);await p.click('#hud label:has([data-preset="minimal"])');await p.waitForTimeout(400);
   const st2=await stored(p);ok(st2&&st2.lib&&st2.lib.samples===false,'preset „Minimal“: the examples stay hidden');
   await p.click('#hud label:has([data-preset="standard"])');await p.waitForTimeout(300);
   ok((await stored(p)).lib.samples===false,'preset „Standard“: the examples stay hidden');
   await p.click('#hud [data-hact="reset"]');await p.waitForTimeout(400);
   ok((await stored(p)).lib.samples===true&&(await swState(p)).on,'„Auf Standard zurücksetzen“: the examples are shown again');
   ok((await opts(p)).length>10,'on again: the video area offers the examples again ('+(await opts(p)).length+')');
   await flip(p);ok(!(await swState(p)).on,'off again');
   await unpanel(p);
   // the button in the empty library
   await p.evaluate(()=>{location.hash='bibliothek'});await p.waitForTimeout(400);
   await p.evaluate(()=>{drop('items','own1');renderLib()});await p.waitForTimeout(300);
   ok(await p.evaluate(()=>!!document.querySelector('#lf-samples')),'no own entry: the empty library offers „Beispiele anzeigen“');
   await p.click('#lf-samples');await p.waitForTimeout(400);
   ok(await cards(p)>10&&(await stored(p)).lib.samples===true,'the button shows the examples again and stores it');
   ok(errs.length===0,'app: no page errors '+errs.join(' | '));await ctx.close()}

  // 2. old settings without the field, wrong values, and a stored „off“ at the first load
  for(const [name,hud,expect] of [
   ['old settings without the field',{v:1,theme:'dark'},true],
   ['a wrong value',{v:1,lib:{samples:'nein'}},true],
   ['stored off',{v:1,lib:{samples:false}},false]]){
   const init=`if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');localStorage.setItem('courtplan.hud',${JSON.stringify(JSON.stringify(hud))})}`;
   const {ctx,p,errs}=await open(APP,{init});
   const n=await cards(p);ok(expect?n>10:n===0,name+': examples '+(expect?'shown':'hidden')+' ('+n+' cards)');
   ok(errs.length===0,name+': no page errors '+errs.join(' | '));await ctx.close()}

  // 3. the Claude build has the switch too
  {const {ctx,p,errs}=await open(CLAUDE,{init:()=>{window.claude={use:async()=>null}},wait:3800});
   const n0=await cards(p);ok(n0>10,'Claude build: examples shown ('+n0+' cards)');
   await flip(p);ok(await cards(p)===0,'Claude build: the switch hides them');
   ok(errs.length===0,'Claude build: no page errors '+errs.join(' | '));await ctx.close()}
 }catch(e){ok(false,'run: '+(e&&e.stack||e))}
 finally{await br.close()}
 console.log(fails?fails+' SAMPLE CHECKS FAILED':'ALL SAMPLE CHECKS PASSED');process.exit(fails?1:0);
})();
