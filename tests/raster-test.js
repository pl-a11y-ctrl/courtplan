// node tests/raster-test.js : every gap, padding and margin takes its value from the fixed row of distances (--s2 … --s55),
// and the timer keeps the bar of the whole training in view on computers (build first: sh build.sh).
// Left out: calc() that is tied to another measure, 44px (tap size) and more than 60px (room for a bar over the page).
// Ends with ALL SPACING CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen');
const R=path.join(__dirname,'..');let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const noCalc=t=>{let o='';for(let i=0;i<t.length;i++){if(!t.startsWith('calc(',i)){o+=t[i];continue}let d=0;do{d+=(t[i]==='(')-(t[i]===')');i++}while(d||t[i-1]!==')');i--}return o};
(async()=>{
 const css=fs.readFileSync(path.join(R,'src/head.html'),'utf8').replace(/\/\*[\s\S]*?\*\//g,''),row=[...css.matchAll(/--s(\d+):(\d+)px/g)].map(m=>[+m[1],+m[2]]);
 ok(row.map(r=>r[1]).join()==='2,3,5,8,13,21,34,55'&&row.every(r=>r[0]===r[1]),'the row: 2, 3, 5, 8, 13, 21, 34, 55');
 const src=['head.html','body.html',...fs.readdirSync(path.join(R,'src')).filter(f=>f.endsWith('.js'))],bad=[];let n=0;
 for(const f of src){const t=f==='head.html'?css:[...fs.readFileSync(path.join(R,'src',f),'utf8').matchAll(/style="([^"]*)"/g)].map(m=>m[1]).join(';');
  for(const m of t.matchAll(/(?<![\w-])((?:row-|column-)?gap|(?:padding|margin)(?:-\w+)*):([^;}]+)/g)){n++;
   for(const v of noCalc(m[2]).matchAll(/(?<![\w.])(\d*\.?\d+)px/g))if(![0,1,44].includes(+v[1])&&+v[1]<=60)bad.push(f+' '+m[0])}}
 ok(n>300&&!bad.length,`all ${n} distances come from the row ${bad.slice(0,5).join(' | ')}`);
 const br=introSeen(await chromium.launch()),p=await br.newPage();
 for(const [w,h] of [[1024,768],[1180,820],[1280,720],[1280,860],[1366,768],[1920,1080]]){await p.setViewportSize({width:w,height:h});await p.goto('file://'+path.join(R,'index.html')+'#training');await p.reload();await p.waitForTimeout(250);
  await p.evaluate(()=>{fromTemplate();startLive()});await p.waitForTimeout(250);
  const q=await p.evaluate(()=>{const r=document.querySelector('#l-steps').getBoundingClientRect();return [Math.round(r.height),Math.round(innerHeight-r.bottom)]});ok(q[0]>=6&&q[1]>=0,`timer ${w}×${h}: the bar at the bottom is in view (${q})`)}
 await br.close();console.log(fails?fails+' FAILED':'ALL SPACING CHECKS PASSED');process.exit(fails?1:0);
})();
